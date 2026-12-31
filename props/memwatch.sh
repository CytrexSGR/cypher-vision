#!/bin/sh
# Keep a machine that shares its memory between programs and models from freezing:
# when less than MIN_GB of memory is available, cancel every job on the given ComfyUI servers,
# unload their models and exit with status 1. Linux only (reads /proc/meminfo).
#
#   memwatch.sh [http://localhost:8188 ...]
#   MIN_GB=15 MAX_SECONDS=28800 memwatch.sh     the defaults
MIN_GB=${MIN_GB:-15}
MAX_SECONDS=${MAX_SECONDS:-28800}
MEMINFO=${MEMINFO:-/proc/meminfo}
[ $# -gt 0 ] || set -- http://localhost:8188
command -v curl >/dev/null || { echo "memwatch.sh needs curl" >&2; exit 2; }
[ -r "$MEMINFO" ] || { echo "cannot read $MEMINFO" >&2; exit 2; }

post() { curl -s -m5 -X POST "$1" -H "Content-Type: application/json" -d "$2" || echo "no answer from $1"; }

min=999999
end=$(( $(date +%s) + MAX_SECONDS ))
while [ "$(date +%s)" -lt "$end" ]; do
  a=$(awk '/MemAvailable/{print int($2/1048576)}' "$MEMINFO")
  [ "$a" -lt "$min" ] && { min=$a; echo "$(date +%T) minimum $a GB"; }
  if [ "$a" -lt "$MIN_GB" ]; then
    echo "$(date +%T) STOP, $a GB available"
    for url; do
      post "$url/queue" '{"clear":true}'
      post "$url/interrupt" '{}'
      post "$url/free" '{"unload_models":true,"free_memory":true}'
    done
    exit 1
  fi
  sleep 2
done
