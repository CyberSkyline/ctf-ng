"""
Tests for the container image helpers and the admin images routes.
Docker is faked; only the image listing and pull calls the helpers make are modeled.
"""

from types import SimpleNamespace

import pytest

from ..utils import images as images_module
from ..utils.images import (
    STATUS_MISMATCH,
    STATUS_MISSING,
    STATUS_SYNCED,
    STATUS_UNKNOWN,
    collect_images,
    image_status,
    normalize_image,
)
from .test_container_instance_model import make_blueprint
from ...challenge.models.Challenge import Challenge

HOST = "10.0.0.1"
WORKSPACE = "registry.example/workspace:latest"


class FakeClient:
    def __init__(self, images=None, error=None):
        self._images = images or []
        self._error = error
        self.pulled = []
        self.api = SimpleNamespace(images=self._list)

    def _list(self):
        if self._error:
            raise self._error
        return self._images

    def pull_image(self, image, user_id, pull_id):
        self.pulled.append((image, user_id, pull_id))


def docker_image(image_id, *repo_tags, created=1700000000, size=1024):
    return {"Id": image_id, "RepoTags": list(repo_tags), "RepoDigests": [], "Created": created, "Size": size}


@pytest.fixture
def fake_docker(monkeypatch):
    """Point the helpers at fake hosts. Returns the host -> FakeClient map to fill in."""
    clients = {}
    monkeypatch.setattr(images_module, "get_docker_hosts", lambda: list(clients))
    monkeypatch.setattr(images_module, "get_client", lambda host: clients[host])
    monkeypatch.setattr(images_module, "get_workspace_image", lambda: WORKSPACE)
    return clients


def make_challenge(db_session, event, name):
    challenge = Challenge(event_id=event.id, name=name, description="d", icon="i", summary="s")
    db_session.add(challenge)
    db_session.commit()
    return challenge


@pytest.mark.parametrize(("image", "expected"), [
    ("nginx", "nginx:latest"),
    ("nginx:1.25", "nginx:1.25"),
    ("docker.io/library/nginx:1.25", "nginx:1.25"),
    ("docker.io/someone/tool", "someone/tool:latest"),
    ("registry.example:5000/team/web", "registry.example:5000/team/web:latest"),
    ("registry.example:5000/team/web:v2", "registry.example:5000/team/web:v2"),
    ("repo@sha256:abc", "repo@sha256:abc"),
    ("  padded:1  ", "padded:1"),
])
def test_normalize_image(image, expected):
    assert normalize_image(image) == expected


def test_collect_images_groups_challenges_by_image(db_session, challenge, event_factory):
    """Blueprints sharing an image collapse into one entry listing every challenge and event that uses it."""
    other_event = event_factory(name="Other Event")
    other_challenge = make_challenge(db_session, other_event, "Other Challenge")
    make_blueprint(challenge, db_session, image="web")
    make_blueprint(other_challenge, db_session, image="web:latest")
    make_blueprint(other_challenge, db_session, image="crypto:2")
    make_blueprint(other_challenge, db_session, image="  ")

    images = collect_images()

    assert set(images) == {"web:latest", "crypto:2"}
    assert images["web:latest"]["challenges"] == {challenge.id: challenge.name, other_challenge.id: other_challenge.name}
    assert set(images["web:latest"]["events"]) == {challenge.event_id, other_event.id}


def test_collect_images_filters_by_event(db_session, challenge, event_factory):
    other_challenge = make_challenge(db_session, event_factory(name="Other Event"), "Other Challenge")
    make_blueprint(challenge, db_session, image="web")
    make_blueprint(other_challenge, db_session, image="crypto")

    assert set(collect_images(challenge.event_id)) == {"web:latest"}


@pytest.mark.parametrize(("host_images", "expected"), [
    ({"a": {"img": {"id": "1"}}, "b": {"img": {"id": "1"}}}, STATUS_SYNCED),
    ({"a": {"img": {"id": "1"}}, "b": {}}, STATUS_MISSING),
    ({"a": {"img": {"id": "1"}}, "b": {"img": {"id": "2"}}}, STATUS_MISMATCH),
    ({"a": {"img": {"id": "1"}}, "b": None}, STATUS_SYNCED),
    ({"a": None, "b": None}, STATUS_UNKNOWN),
])
def test_image_status(host_images, expected):
    assert image_status("img", list(host_images), host_images) == expected


def test_list_images(admin_client, db_session, challenge, fake_docker):
    """The listing has the workspace image first, then each challenge image with its state on every host."""
    make_blueprint(challenge, db_session, image="web:1")
    make_blueprint(challenge, db_session, image="crypto:1")
    fake_docker[HOST] = FakeClient([docker_image("sha256:aaa", "web:1", WORKSPACE)])
    fake_docker["10.0.0.2"] = FakeClient(error=ConnectionError("refused"))

    response = admin_client.get("/ng/admin/container/images")

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["hosts"] == [HOST, "10.0.0.2"]
    assert data["unreachable"] == ["10.0.0.2"]

    rows = {row["image"]: row for row in data["images"]}
    assert [row["image"] for row in data["images"]] == [WORKSPACE, "crypto:1", "web:1"]
    assert rows[WORKSPACE]["workspace"] is True
    assert rows["web:1"]["status"] == STATUS_SYNCED
    assert rows["web:1"]["hosts"][HOST]["id"] == "sha256:aaa"
    assert rows["web:1"]["hosts"]["10.0.0.2"] is None
    assert rows["web:1"]["challenges"] == [{"id": challenge.id, "name": challenge.name}]
    assert rows["crypto:1"]["status"] == STATUS_MISSING
    assert rows["crypto:1"]["hosts"][HOST] is None


def test_list_images_requires_admin(logged_in_client):
    assert logged_in_client.get("/ng/admin/container/images").status_code == 403


def test_pull_image_queues_on_every_host(admin_client, admin, db_session, challenge, fake_docker):
    """The image is normalized before pulling and used as the socket progress id."""
    make_blueprint(challenge, db_session, image="web")
    fake_docker[HOST] = FakeClient()

    response = admin_client.post("/ng/admin/container/images/pull", json={"image": "web"})

    assert response.status_code == 200
    assert response.get_json()["data"] == {"image": "web:latest", "hosts": [HOST]}
    assert len(fake_docker[HOST].pulled) == 1
    image, _, pull_id = fake_docker[HOST].pulled[0]
    assert image == pull_id == "web:latest"


def test_pull_workspace_image(admin_client, fake_docker):
    fake_docker[HOST] = FakeClient()

    response = admin_client.post("/ng/admin/container/images/pull", json={"image": WORKSPACE})

    assert response.status_code == 200
    assert fake_docker[HOST].pulled[0][0] == WORKSPACE


def test_pull_unknown_image_is_rejected(admin_client, fake_docker):
    """Only images the app uses can be pulled."""
    fake_docker[HOST] = FakeClient()

    response = admin_client.post("/ng/admin/container/images/pull", json={"image": "someone/miner"})

    assert response.status_code == 404
    assert fake_docker[HOST].pulled == []


@pytest.mark.parametrize("body", [{}, {"image": ""}, {"image": 5}])
def test_pull_requires_image(admin_client, fake_docker, body):
    assert admin_client.post("/ng/admin/container/images/pull", json=body).status_code == 400
