#!/bin/bash

set -euo pipefail

DIR=$(dirname $BASH_SOURCE)
source $DIR/utils.sh

DAYS=1
ALL=false

usage() {
	echo "Usage: $0 [--days <n> | --all] [--yes]"
	echo "  Stops challenge containers and recycles workspaces for teams whose"
	echo "  end_time falls within the last <n> days (default: 1)."
	echo "  --all ignores --days and includes EVERY team, including active ones."
}

while [[ $# -gt 0 ]]; do
	case "$1" in
		-d|--days)
			if [[ -z "${2:-}" || ! "$2" =~ ^[0-9]+$ ]]; then
				echo "Error: --days requires a positive integer"
				exit 1
			fi
			DAYS="$2"
			shift 2
			;;
		-a|--all)
			ALL=true
			shift
			;;
		--yes)
			ASSUME_YES=true
			shift
			;;
		-h|--help)
			usage
			exit 0
			;;
		*)
			echo "Unknown option: $1"
			usage
			exit 1
			;;
	esac
done

CTFD_CONTAINER=$(check_ctfd_running)
echo "Found CTFd container '$CTFD_CONTAINER'"

if [[ "$ALL" == "true" ]]; then
	SCOPE_MSG="ALL teams (including active teams)"
	SCRIPT_ARGS="--all"
else
	SCOPE_MSG="teams that ended in the last $DAYS day(s)"
	SCRIPT_ARGS="--days $DAYS"
fi

prompt_user "Recycle workspaces for $SCOPE_MSG?" && {
  ctfd_exec $CTFD_CONTAINER "PYTHONPATH=/opt/CTFd/ SCRIPT=true python3 /opt/CTFd/CTFd/plugins/ng/scripts/recycle_workspaces.py $SCRIPT_ARGS"
}
