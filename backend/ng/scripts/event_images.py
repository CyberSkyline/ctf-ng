#!/usr/bin/env python3

import argparse
import contextlib
import io
import logging
import os
import re
import sys
import time
import warnings
from concurrent.futures import ThreadPoolExecutor

from CTFd import create_app
from CTFd.models import db

if "SCRIPT" not in os.environ:
    raise OSError("This should only be run from a script. DO NOT run this manually.")

parser = argparse.ArgumentParser(description="Check which docker hosts have the container images for an event and pull any that are missing.")
event_arg = parser.add_mutually_exclusive_group(required=True)
event_arg.add_argument("--event-id", type=int, help="ID of the event")
event_arg.add_argument("--name", help="Name of the event (case-insensitive, partial match allowed)")
parser.add_argument("--pull", action="store_true", help="Pull the missing images (without this the script only reports)")
args = parser.parse_args()

PRESENT = "present"
MISSING = "missing"
UNREACHABLE = "unreachable"


def normalize_image(image):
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


def print_table(images, hosts, host_images):
    image_width = max(len("Image"), *(len(image) for image in images))
    widths = [max(len(host), len(UNREACHABLE)) for host in hosts]

    header = "  ".join(["Image".ljust(image_width), *(host.ljust(width) for host, width in zip(hosts, widths, strict=True))]).rstrip()
    print(header)
    print("-" * len(header))

    for image in sorted(images):
        cells = []
        for host, width in zip(hosts, widths, strict=True):
            if host_images[host] is None:
                status = UNREACHABLE
            else:
                status = PRESENT if image in host_images[host] else MISSING
            cells.append(status.ljust(width))
        print("  ".join([image.ljust(image_width), *cells]).rstrip())


def get_missing(images, hosts, host_images):
    return [
        (image, host)
        for image in sorted(images)
        for host in hosts
        if host_images[host] is not None and image not in host_images[host]
    ]


def print_missing(images, missing):
    if not missing:
        return
    print("\nMissing:")
    for image, host in missing:
        print(f"  {image} on {host} (used by: {', '.join(sorted(images[image]))})")


warnings.filterwarnings("ignore")
logging.disable(logging.WARNING)
with contextlib.redirect_stdout(io.StringIO()):
    app = create_app()

with app.app_context():
    from CTFd.plugins.ng.containers.utils.get_client import get_client
    from CTFd.plugins.ng.event.models.Event import Event
    from CTFd.utils import get_app_config

    def get_docker_hosts():
        # this should be the only place that needs to change when we bring back multihost
        host = (get_app_config("DOCKER_HOST") or "").strip()
        return [host] if host else []

    def list_host_images(client):
        """Return every repo:tag and repo@digest reference on a host."""
        refs = set()
        for image in client.api.images():
            refs.update(image.get("RepoTags") or [])
            refs.update(image.get("RepoDigests") or [])
        return refs

    def get_host_images(clients):
        host_images = {}
        for host, client in clients.items():
            try:
                host_images[host] = list_host_images(client)
            except Exception as err:
                print(f"Warning: could not list images on {host}: {type(err).__name__}: {err}")
                host_images[host] = None
        return host_images

    registry_auth = {}

    def get_auth(client, image):
        # Same rules as Client.pull_image: only authenticate for images from CONTAINER_REGISTRY,
        # preferring ECR credentials and falling back to the plain registry user/password.
        # Fetched once and reused, ECR tokens are valid for 12 hours.
        registry = get_app_config("CONTAINER_REGISTRY")
        if not registry or not re.search(registry, image):
            return None
        if "auth" not in registry_auth:
            try:
                registry_auth["auth"] = client.get_ecr_credentials()
            except Exception as err:
                print(f"Warning: ECR authentication failed, falling back to registry credentials: {type(err).__name__}: {err}")
                registry_auth["auth"] = {
                    "username": get_app_config("CONTAINER_REGISTRY_USER"),
                    "password": get_app_config("CONTAINER_REGISTRY_PASSWORD"),
                }
        return registry_auth["auth"]

    def pull(client, image, auth):
        kwargs = {"stream": True, "decode": True}
        if auth:
            kwargs["auth_config"] = auth
        # Pull errors come back as events in the stream rather than as exceptions
        for event in client.api.pull(image, **kwargs):
            if "error" in event:
                raise RuntimeError(event["error"])

    def pull_on_host(host, client, host_missing):
        # Each host pulls one image at a time so it is never downloading several large images at once
        failures = []
        for image in host_missing:
            print(f"Pulling {image} on {host}", flush=True)
            started = time.monotonic()
            try:
                pull(client, image, get_auth(client, image))
                print(f"Pulled {image} on {host} in {time.monotonic() - started:.0f}s", flush=True)
            except Exception as err:
                print(f"Failed to pull {image} on {host}: {err}", flush=True)
                failures.append((image, host, str(err)))
        return failures

    if args.event_id is not None:
        event = db.session.get(Event, args.event_id)
        events = [event] if event else []
    else:
        events = Event.query.filter(Event.name.ilike(f"%{args.name}%")).order_by(Event.id).all()
        events = [event for event in events if event.name.lower() == args.name.lower()] or events

    if not events:
        print("Error: event not found.")
        sys.exit(1)

    if len(events) > 1:
        print("Error: more than one event matches, use --event-id instead:")
        for event in events:
            print(f"  {event.id}: {event.name}")
        sys.exit(1)

    event = events[0]
    print(f"Event: {event.name} (id {event.id})")

    # image -> names of the challenges that use it
    images = {}
    for challenge in event.challenges:
        for blueprint in challenge.blueprints:
            if blueprint.image and blueprint.image.strip():
                images.setdefault(normalize_image(blueprint.image), set()).add(challenge.name)

    if not images:
        print("No container images are used by this event.")
        sys.exit(0)

    hosts = get_docker_hosts()
    if not hosts:
        print("Error: DOCKER_HOST is not set.")
        sys.exit(1)

    print(f"Hosts: {', '.join(hosts)}\n")

    clients = {host: get_client(host) for host in hosts}
    host_images = get_host_images(clients)
    unreachable = [host for host in hosts if host_images[host] is None]

    print_table(images, hosts, host_images)
    missing = get_missing(images, hosts, host_images)
    print_missing(images, missing)

    if not missing:
        if unreachable:
            print(f"\nAll reachable hosts have all {len(images)} images, but {len(unreachable)} host(s) could not be checked.")
            sys.exit(1)
        print(f"\nAll hosts have all {len(images)} images.")
        sys.exit(0)

    missing_hosts = {host for _, host in missing}
    print(f"\n{len(missing)} image(s) missing across {len(missing_hosts)} host(s).")

    if not args.pull:
        print("Run with --pull to pull them.")
        sys.exit(0)

    print()
    missing_by_host = {}
    for image, host in missing:
        missing_by_host.setdefault(host, []).append(image)

    # Hosts pull in parallel with each other
    with ThreadPoolExecutor(max_workers=len(missing_by_host)) as pool:
        results = pool.map(lambda item: pull_on_host(item[0], clients[item[0]], item[1]), missing_by_host.items())
        failures = [failure for host_failures in results for failure in host_failures]

    if failures:
        print(f"\n{len(failures)} pull(s) failed:")
        for image, host, error in failures:
            print(f"  {image} on {host}: {error}")

    # Re-check the hosts so the final table reflects what actually landed
    print()
    host_images = get_host_images(clients)
    print_table(images, hosts, host_images)
    missing = get_missing(images, hosts, host_images)
    print_missing(images, missing)

    if missing or any(host_images[host] is None for host in hosts):
        print(f"\n{len(missing)} image(s) still missing.")
        sys.exit(1)

    print(f"\nAll hosts have all {len(images)} images.")
