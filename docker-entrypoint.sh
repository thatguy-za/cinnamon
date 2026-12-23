#!/bin/sh
# Docker creates a missing data folder as root, so hand it to the app's user, then drop to that user.
set -e
if [ "$(id -u)" = 0 ]; then
	find "$DATA_DIR" ! -user node -exec chown -h node:node {} + ||
		echo "Could not change the owner of $DATA_DIR. It must be writable by user id 1000." >&2
	export HOME=/home/node
	exec setpriv --reuid=node --regid=node --init-groups "$@"
fi
exec "$@"
