#!/bin/sh
# Un volume Railway arrive en propriété de root : on le rend à « node », puis on abandonne les privilèges.
set -e
for d in /data "${CANON_INBOX_DIR:-}"; do
	if [ -n "$d" ] && [ -d "$d" ]; then chown -R node:node "$d" 2>/dev/null || true; fi
done
exec setpriv --reuid=node --regid=node --init-groups "$@"
