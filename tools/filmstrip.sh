#!/bin/bash
# filmstrip.sh "<query, e.g. welt=insel&stream=1&sim=1>" <out dir> [audience|hero|wide]: probes this checkout (probe.sh) and
# writes <out dir>/strip.jpg, a sheet of frames taken at beat positions, to judge movement. Default: audience.
TOOLS=$(dirname "$(readlink -f "$0")"); MODE=${3:-audience}
case $MODE in audience|hero|wide) ;; *) MODE= ;; esac
[ $# -ge 2 ] && [ -n "$MODE" ] || { echo "usage: filmstrip.sh \"<query>\" <out dir> [audience|hero|wide]" >&2; exit 2; }
mkdir -p "$2"; js=$(mktemp --suffix=.js); trap 'rm -f "$js"' EXIT
sed "s/__MODE__/$MODE/" "$TOOLS/filmstrip.js" > "$js"
"$TOOLS/probe.sh" "$1" "$2" 5 "$js" > "$2/probe.log" 2>&1 || { tail -5 "$2/probe.log" >&2; exit 1; }
python3 -B - "$2" <<'PY'
import base64, json, re, sys
out = sys.argv[1]
r = json.load(open(out + '/bericht.json'))
s = str(r.get('js'))
m = re.search(r'base64,([A-Za-z0-9+/=]+)\|?', s)
print('errors:', r.get('errors'), '| frames per second:', r.get('fps'))
if not m:
    sys.exit('no picture: ' + s[:300])
open(out + '/strip.jpg', 'wb').write(base64.b64decode(m[1]))
print(out + '/strip.jpg', s[m.end():][:300])
PY
