#!/usr/bin/env bash
# caption.sh "<text>": shows one line on the stage.
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
[ -n "${1:-}" ] || die 'usage: caption.sh "<text>"'
python3 -B -c 'import json,os,sys,time
f = os.path.join(sys.argv[1], "note.json")
with open(f + ".new", "w") as o: json.dump({"nr": int(time.time()), "text": sys.argv[2]}, o, ensure_ascii=False)
os.replace(f + ".new", f)' "$CV_DATA" "$1"
