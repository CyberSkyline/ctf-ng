"""
Container image helpers shared by the admin images page and scripts/event_images.py.

Everything here works on a list of docker hosts so that multi-host support only needs
get_docker_hosts() to change.
"""

import logging
from datetime import UTC, datetime

from CTFd.models import db
from CTFd.utils import get_app_config

from ...challenge.models.Challenge import Challenge
from ...challenge.models.ContainerBlueprint import ContainerBlueprint
from ...event.models.Event import Event
from .get_client import get_client

logger = logging.getLogger(__name__)

STATUS_SYNCED = "synced"
STATUS_MISSING = "missing"
STATUS_MISMATCH = "mismatch"
STATUS_UNKNOWN = "unknown"


def get_docker_hosts() -> list[str]:
    # The app only supports a single docker host right now.
    # This should be the only place that needs to change when we bring back multihost.
    host = (get_app_config("DOCKER_HOST") or "").strip()
    return [host] if host else []


def normalize_image(image: str) -> str:
    """Return the reference docker reports for an image: repo:tag (tag defaults to latest) or repo@digest."""
    image = image.strip()
    for prefix in ("docker.io/library/", "docker.io/"):
        if image.startswith(prefix):
            image = image[len(prefix):]
            break

    if "@" in image:
        return image

    # A colon before the last slash is a registry port, not a tag
    if ":" not in image.rsplit("/", 1)[-1]:
        image = f"{image}:latest"
    return image


def list_host_images(client) -> dict[str, dict]:
    """Return every repo:tag and repo@digest on a host, mapped to that image's id, created time and size."""
    refs = {}
    for image in client.api.images():
        details = {
            "id": image.get("Id"),
            "created": datetime.fromtimestamp(image["Created"], UTC).isoformat() if image.get("Created") else None,
            "size": image.get("Size"),
        }
        for ref in (image.get("RepoTags") or []) + (image.get("RepoDigests") or []):
            refs[ref] = details
    return refs


def get_host_images(hosts: list[str]) -> dict[str, dict[str, dict] | None]:
    """List images on every host. Hosts that can't be reached map to None."""
    host_images = {}
    for host in hosts:
        try:
            host_images[host] = list_host_images(get_client(host))
        except Exception as err:
            logger.warning("Could not list images on %s: %s: %s", host, type(err).__name__, err)
            host_images[host] = None
    return host_images


def collect_images(event_id: int | None = None) -> dict[str, dict]:
    """
    Collect the normalized images used by challenge blueprints, optionally limited to one event.
    Returns image -> {"events": {id: name}, "challenges": {id: name}}.
    """
    query = (
        db.session.query(ContainerBlueprint.image, Challenge.id, Challenge.name, Event.id, Event.name)
        .join(Challenge, ContainerBlueprint.challenge_id == Challenge.id)
        .join(Event, Challenge.event_id == Event.id)
    )
    if event_id is not None:
        query = query.filter(Event.id == event_id)

    images = {}
    for image, challenge_id, challenge_name, event_id_, event_name in query.all():
        if not image or not image.strip():
            continue
        entry = images.setdefault(normalize_image(image), {"events": {}, "challenges": {}})
        entry["events"][event_id_] = event_name
        entry["challenges"][challenge_id] = challenge_name
    return images


def get_workspace_image() -> str | None:
    image = (get_app_config("NOVNC_CONTAINER") or "").strip()
    return normalize_image(image) if image else None


def image_status(image: str, hosts: list[str], host_images: dict) -> str:
    reachable = [host for host in hosts if host_images[host] is not None]
    if not reachable:
        return STATUS_UNKNOWN
    if any(image not in host_images[host] for host in reachable):
        return STATUS_MISSING
    if len({host_images[host][image]["id"] for host in reachable}) > 1:
        return STATUS_MISMATCH
    return STATUS_SYNCED


def get_image_listing() -> dict:
    """Every challenge image plus the workspace image, with its state on each docker host."""
    images = collect_images()
    workspace_image = get_workspace_image()

    hosts = get_docker_hosts()
    host_images = get_host_images(hosts)

    def row(image, events, challenges, workspace):
        return {
            "image": image,
            "workspace": workspace,
            "status": image_status(image, hosts, host_images),
            "events": [{"id": id_, "name": name} for id_, name in sorted(events.items())],
            "challenges": [{"id": id_, "name": name} for id_, name in sorted(challenges.items())],
            "hosts": {
                host: (host_images[host] or {}).get(image) for host in hosts
            },
        }

    rows = []
    if workspace_image:
        rows.append(row(workspace_image, {}, {}, True))
    rows.extend(
        row(image, entry["events"], entry["challenges"], False)
        for image, entry in sorted(images.items())
        if image != workspace_image
    )

    return {
        "hosts": hosts,
        "unreachable": [host for host in hosts if host_images[host] is None],
        "images": rows,
    }


def is_known_image(image: str) -> bool:
    return image == get_workspace_image() or image in collect_images()


def pull_image_on_hosts(image: str, user_id: int) -> list[str]:
    """
    Queue a pull of the image on every docker host. Progress is sent over the socket as
    pull-progress / pull-success / pull-fail events with the image as the id.
    """
    hosts = get_docker_hosts()
    for host in hosts:
        # Client.pull_image currently always targets DOCKER_HOST, which is the only host.
        # It needs to take the host explicitly when multi-host support lands.
        get_client(host).pull_image(image, user_id, image)
    return hosts
