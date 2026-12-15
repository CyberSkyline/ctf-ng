#!/usr/bin/env python3
import argparse
from datetime import timedelta
from CTFd import create_app, CTFdFlask
from CTFd.plugins.ng.team.models.Team import Team
from CTFd.plugins.ng.challenge.models.Challenge import Challenge
from CTFd.plugins.ng.containers.models.ContainerInstance import ContainerInstance
from CTFd.plugins.ng.containers.models.IndvidualContainer import IndvidualContainer
from CTFd.plugins.ng.core.utils import utc_now
import docker  # must come after CTFd so gevent monkey-patches ssl first

parser = argparse.ArgumentParser(
    prog="recycle_workspaces",
    description="Recycles workspaces for exhausted teams"
)

parser.add_argument("-d", "--days", action="store", default=1, type=int, help="Specifies how many days back to look for exhausted teams")
parser.add_argument("-a", "--all", action="store_true", help="Ignore --days and include every team, including active teams and teams with no end_time")

args = parser.parse_args()

app: CTFdFlask = create_app()


now = utc_now()
delta = timedelta(days=args.days)
query_end_date_start = now - delta

with app.app_context():
    if args.all:
        res = Team.query.all()
    else:
        res = Team.query.filter(Team.end_time >= query_end_date_start, Team.end_time < now).all()
    for team in res:
        challenges = Challenge.query.filter(Challenge.event == team.event).all()
        for challenge in challenges:
            ContainerInstance.stop_instance_group(challenge.id, team.id)

        for member in team.members:
            workspace_ctr = IndvidualContainer.get_user_indvidual_container(member.user_id)
            if workspace_ctr is None:
                continue
            try:
                workspace_ctr.disconnect_from_networks()
            except docker.errors.APIError:
                # 404: container already gone. 500: network removed/detached mid-run. delete() still cleans up.
                pass
            workspace_ctr.delete()
