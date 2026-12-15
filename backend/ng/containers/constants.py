import re

DOCKER_RUNNING = "running"
DOCKER_BRIDGE = "bridge"
CHALLENGER_NET_NAME = "competitor_net"
DOCKER_MEM_REGEX = re.compile(r"([1-9][0-9]*)([bkmg]?)")
DOCKER_QUOTA_CONST = 100000

# State of an image across the docker hosts, shown on the admin images page
IMAGE_STATUS_SYNCED = "synced"
IMAGE_STATUS_MISSING = "missing"
IMAGE_STATUS_MISMATCH = "mismatch"
IMAGE_STATUS_UNKNOWN = "unknown"
