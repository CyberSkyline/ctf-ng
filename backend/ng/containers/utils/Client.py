import base64
import logging
import re
from datetime import UTC, datetime

import boto3
import docker
from CTFd.utils import get_app_config
from ..tasks import pull_image_celery

from ..constants import DOCKER_RUNNING

logger = logging.getLogger(__name__)

class Client(docker.DockerClient):
    def get_running(self, ctr):
        ctr = self.containers.get(ctr)
        if ctr.status != DOCKER_RUNNING:
            ctr.start()
        return ctr

    def get_network_by_name(self, network_name: str):
        # swarm networks and local networks get filtered differently
        # Have to patch the util function to properly get a network by name
        matches = self.networks.list(names=[f"{network_name}"])
        for match in matches:
            if match.name == network_name:
                return match

    def list_images(self) -> dict[str, dict]:
        """
        Return every repo:tag and repo@digest on this host, mapped to that image's id, created time and size.
        Images tagged latest are also listed without the tag, since docker treats an untagged name as :latest.
        """
        refs = {}
        for image in self.api.images():
            details = {
                "id": image.get("Id"),
                "created": datetime.fromtimestamp(image["Created"], UTC).isoformat() if image.get("Created") else None,
                "size": image.get("Size"),
            }
            for ref in (image.get("RepoTags") or []) + (image.get("RepoDigests") or []):
                refs[ref] = details
                refs[ref.removesuffix(":latest")] = details
        return refs

    def get_ecr_credentials(self):
        """Get AWS ECR login credentials using boto3"""
        # Get AWS credentials from app config
        aws_access_key = get_app_config("CONTAINER_REGISTRY_USER")
        aws_secret_key = get_app_config("CONTAINER_REGISTRY_PASSWORD")
        region = get_app_config("AWS_REGION", "us-east-1")  # Default to us-east-1 if not set

        # Create a boto3 ECR client with the credentials
        ecr_client = boto3.client(
            "ecr", region_name=region, aws_access_key_id=aws_access_key, aws_secret_access_key=aws_secret_key
        )

        # Get authorization token (valid for 12 hours)
        response = ecr_client.get_authorization_token()

        # The response includes authorization data
        auth_data = response["authorizationData"][0]

        # The token comes base64-encoded
        token = base64.b64decode(auth_data["authorizationToken"]).decode("utf-8")
        username, password = token.split(":")

        # Return the Docker-compatible auth dict
        return {
            "username": username,  # Typically "AWS"
            "password": password,  # The actual token
            "registry": auth_data["proxyEndpoint"],
        }

    def pull_image(self, image, user_id, blueprint_id):
        auth_repo = get_app_config("CONTAINER_REGISTRY")
        host = get_app_config("DOCKER_HOST")

        #  Auth repo will default to blank str not none
        if auth_repo != "" and re.search(auth_repo, image):
            try:
                # First try to get ECR credentials
                auth = self.get_ecr_credentials()
                logger.info("Using ECR authentication")
            except Exception as err:
                # Fall back to regular registry auth if ECR auth fails
                logger.warning(
                    "ECR authentication failed, falling back to standard registry authentication: %s: %s",
                    type(err).__name__,
                    err,
                )
                auth = {
                    "username": get_app_config("CONTAINER_REGISTRY_USER"),
                    "password": get_app_config("CONTAINER_REGISTRY_PASSWORD"),
                }
            host = get_app_config("DOCKER_HOST")
            pull_image_celery.delay(host, image, user_id, blueprint_id, auth_conf=auth)
        else:
            pull_image_celery.delay(host, image, user_id, blueprint_id)
