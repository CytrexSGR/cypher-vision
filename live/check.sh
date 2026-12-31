#!/bin/sh
# check.sh: one JSON object about the broadcast (the setup page shows it)
exec python3 -B "$(dirname "$0")/check.py" "$@"
