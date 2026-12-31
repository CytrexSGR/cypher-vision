#!/usr/bin/env bash
# change_stage.sh <chapter id> ["<line>"]: waits until that chapter of the programme has less than 14 bars left,
# shows the line on the stage and reloads the stage.
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"; CV_LOG_NAME=stage
[ -n "${1:-}" ] || die 'usage: change_stage.sh <chapter id> ["<line>"]'
log "waiting for the end of chapter $1"
until python3 -B -c 'import json,sys
s = json.load(open(sys.argv[1]))
k = s["kapitel"]
sys.exit(0 if k["id"] == sys.argv[2] and k["takte"] - s["kapitel_takt"] < 14 else 1)' "$CV_DATA/state.json" "$1" 2>/dev/null; do sleep 5; done
[ -n "${2:-}" ] && bash "$CV_LIVE/caption.sh" "$2"
exec bash "$CV_LIVE/reload_stage.sh"
