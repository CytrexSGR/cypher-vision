#!/usr/bin/env bash
# reload_stage.sh: new stage while on air (new code, another world, fresh memory). The viewers see an interlude meanwhile
# (live/interlude.html, or the page in CV_INTERLUDE_URL); the sound goes on. Cuts fall on 8-bar lines of the studio clock.
# To change the world: tools/config.py set stage.world <name>; then reload_stage.sh
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"; CV_LOG_NAME=stage
unit_active screen || die "the stage is not running"

# waits for the next 8-bar line; without a studio clock it does not wait
eight_bar_line() {
    python3 -B - "$CV_SOUND_STUDIO_URL" <<'PY'
import json, sys, time, urllib.request
try:
    u = json.load(urllib.request.urlopen(sys.argv[1] + '/lage', timeout=2))['uhr']
    bar = u['beat'] / 4
    time.sleep(min(40, (8 - bar % 8) % 8 * 240 / u['bpm']))
except Exception:
    pass
PY
}

touch "$CV_DATA/RELOAD"; raiser=
trap '[ -n "$raiser" ] && kill $raiser 2>/dev/null; rm -f "$CV_DATA/RELOAD"; unit_stop interlude' EXIT
bin=$(command -v "${CV_LIVE_BROWSER:-google-chrome}" || command -v chromium || command -v chromium-browser) || die "no browser found"
eight_bar_line
unit_start interlude -p MemoryMax=1G --setenv=DISPLAY="$CV_LIVE_DISPLAY" -- "$bin" --user-data-dir="$CV_DATA/browser-$CV_P-interlude" \
    --password-store=basic --no-first-run --no-default-browser-check --kiosk --mute-audio --window-position=0,0 \
    --window-size="$CV_OUTPUT_WIDTH,$CV_OUTPUT_HEIGHT" "${CV_INTERLUDE_URL:-file://$CV_LIVE/interlude.html}"
if command -v xdotool >/dev/null; then
    ( while sleep .1; do DISPLAY=$CV_LIVE_DISPLAY xdotool search --name 'cypher-vision interlude' windowraise 2>/dev/null; done ) & raiser=$!
fi
sleep 2
unit_stop stage
# restart our own server too (new code); a server that somebody else started stays
unit_active server && unit_stop server
bash "$CV_LIVE/stage.sh" server && bash "$CV_LIVE/stage.sh" browser || die "the new stage did not start"
bash "$CV_LIVE/stage.sh" wait || log "the new stage did not report ready"
eight_bar_line
log "stage reloaded"
