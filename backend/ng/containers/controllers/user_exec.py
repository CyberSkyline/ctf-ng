from CTFd.utils import get_app_config
from flask import Response

from ...core.exceptions import PermissionError
from ..models.IndvidualContainer import IndvidualContainer


def user_exec(user) -> Response:
    """Tell nginx how to reach the exec service for the user's own workspace container.

    Only users with the accessibility flag enabled may open a terminal session.
    """
    if not user.accessibility:
        raise PermissionError("Terminal access is not enabled for this account")

    indv_ctr = IndvidualContainer.create_indvidual_container(user.id)

    headers = {
        "Cache-Control": "no-store",
        "Host-Ip": indv_ctr.hostip,
        "docker-id": indv_ctr.dockerid,
        "psk": get_app_config("EXEC_PSK"),
        "exec-user": get_app_config("WORKSPACE_EXEC_USER") or "root",
        "exec-cmd": get_app_config("WORKSPACE_EXEC_SHELL") or "/bin/sh",
    }

    return Response("", status=200, headers=headers)
