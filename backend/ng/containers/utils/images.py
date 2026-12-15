"""
Container image helpers shared by the admin images page and scripts/event_images.py.

Everything here works on a list of docker hosts so that multi-host support only needs
get_docker_hosts() to change.
"""

import logging
from datetime import UTC, datetime

from CTFd.models import db
from CTFd.utils import get_app_config

from ...challenge.models.ContainerBlueprint import ContainerBlueprint
from ..constants import (
    IMAGE_STATUS_MISMATCH,
    IMAGE_STATUS_MISSING,
    IMAGE_STATUS_SYNCED,
    IMAGE_STATUS_UNKNOWN,
)
from .get_client import get_client

logger = logging.getLogger(__name__)


def get_docker_hosts() -> list[str]:
    # The app only supports a single docker host right now.
    # This should be the only place that needs to change when we bring back multihost.
    host = (get_app_config("DOCKER_HOST") or "").strip()
    return [host] if host else []


def get_host_images(hosts: list[str]) -> dict[str, dict[str, dict] | None]:
    """
    Map each host to its images: every repo:tag and repo@digest -> that image's id, created time and size.
    Images tagged latest are also listed without the tag, since docker treats an untagged name as :latest.
    Hosts that can't be reached map to None.
    """
    host_images = {}
    for host in hosts:
        try:
            images = get_client(host).api.images()
        except Exception as err:
            logger.warning("Could not list images on %s: %s: %s", host, type(err).__name__, err)
            host_images[host] = None
            continue

        refs = {}
        for image in images:
            details = {
                "id": image.get("Id"),
                "created": datetime.fromtimestamp(image["Created"], UTC).isoformat() if image.get("Created") else None,
                "size": image.get("Size"),
            }
            for ref in (image.get("RepoTags") or []) + (image.get("RepoDigests") or []):
                refs[ref] = details
                refs[ref.removesuffix(":latest")] = details
        host_images[host] = refs
    return host_images


def get_workspace_image() -> str | None:
    return get_app_config("NOVNC_CONTAINER")


def image_status(image: str, hosts: list[str], host_images: dict) -> str:
    reachable = [host for host in hosts if host_images[host] is not None]
    if not reachable:
        return IMAGE_STATUS_UNKNOWN
    if any(image not in host_images[host] for host in reachable):
        return IMAGE_STATUS_MISSING
    if len({host_images[host][image]["id"] for host in reachable}) > 1:
        return IMAGE_STATUS_MISMATCH
    return IMAGE_STATUS_SYNCED


def get_image_listing() -> dict:
    """Every challenge image plus the workspace image, with its state on each docker host."""
    images = ContainerBlueprint.collect_images()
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
    if image == get_workspace_image():
        return True
    return db.session.query(ContainerBlueprint.query.filter_by(image=image).exists()).scalar()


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
