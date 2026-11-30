#!/bin/bash

set -euo pipefail

DIR=$(dirname $BASH_SOURCE)
source $DIR/utils.sh

DAYS=1

usage() {
	echo "Usage: $0 [--days <n>] [--yes]"
	echo "  Stops challenge containers and recycles workspaces for teams whose"
	echo "  end_time falls within the last <n> days (default: 1)."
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

prompt_user "Recycle workspaces for teams that ended in the last $DAYS day(s)?" && {
  ctfd_exec $CTFD_CONTAINER "PYTHONPATH=/opt/CTFd/ SCRIPT=true python3 /opt/CTFd/CTFd/plugins/ng/scripts/recycle_workspaces.py --days $DAYS"
}
