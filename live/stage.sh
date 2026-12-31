#!/usr/bin/env bash
# stage.sh up|down|screen|server|browser|wait|url
# The stage is a browser in kiosk mode on a hidden screen (Xvfb), served by tools/stream_server.py.
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"; CV_LOG_NAME=stage
W=$CV_OUTPUT_WIDTH; H=$CV_OUTPUT_HEIGHT; PORT=$CV_STAGE_PORT; DEVTOOLS=${CV_DEVTOOLS_PORT:-$((PORT + 1000))}
BASE=http://127.0.0.1:$PORT

answers() { curl -s -o /dev/null --max-time 2 "$1"; }

screen_up() {
    unit_active screen && return 0
    local n=${CV_LIVE_DISPLAY#:}; n=${n%%.*}
    # never grab a screen that is not ours: it could be somebody's desktop
    [ -e "/tmp/.X11-unix/X$n" ] && die "display $CV_LIVE_DISPLAY is in use: set live.display to a free number"
    unit_start screen -- Xvfb "$CV_LIVE_DISPLAY" -screen 0 "${W}x${H}x24" -nolisten tcp
    local i; for i in $(seq 40); do [ -e "/tmp/.X11-unix/X$n" ] && return 0; sleep .25; done
    die "the hidden screen did not start"
}

server_up() {
    answers "$BASE/" && return 0
    unit_start server -p MemoryMax=1G -- python3 -B "$CV_ROOT/tools/stream_server.py" "$PORT"
    local i; for i in $(seq 40); do answers "$BASE/" && return 0; sleep .25; done
    die "the stage server did not start on port $PORT"
}

stage_url() {
    if [ "$(curl -s -o /dev/null --max-time 2 -w '%{http_code}' "$BASE/stage")" != 404 ] && answers "$BASE/stage"; then
        echo "$BASE/stage"; return
    fi
    local crowd fx=$CV_STAGE_EFFECTS q
    case $CV_STAGE_CROWD in none) crowd=aus ;; few) crowd=wenig ;; full) crowd=voll ;; *) crowd=normal ;; esac
    q="welt=$CV_STAGE_WORLD&fx=$fx&gaeste=$crowd"
    [ "$CV_STAGE_SHOW_CODE" = 1 ] || q+="&code=0"
    [ "$CV_STAGE_SHOW_TITLES" = 1 ] || q+="&titles=0"
    case $CV_SOUND_SOURCE in studio) q+="&stream=1" ;; *) q+="&ui=0" ;; esac
    echo "$BASE/?$q&listen=cypher"
}

# the page listens to a virtual input that carries the studio's master
listen_to_studio() {
    [ "$CV_SOUND_SOURCE" = studio ] && [ -n "$CV_SOUND_PORTS" ] && command -v pactl >/dev/null && command -v pw-link >/dev/null || return 0
    pactl list short sources | grep -q cypher_vision_in || pactl load-module module-null-sink media.class=Audio/Source/Virtual \
        sink_name=cypher_vision_in channel_map=front-left,front-right sink_properties=device.description=Cypher-Vision-Input >/dev/null
    sleep .5
    local left right; IFS=, read -r left right <<< "$CV_SOUND_PORTS"
    pw-link "$left" cypher_vision_in:input_FL 2>/dev/null; pw-link "${right:-$left}" cypher_vision_in:input_FR 2>/dev/null; true
}

browser_path() {
    local b
    for b in "$CV_LIVE_BROWSER" google-chrome chromium chromium-browser; do
        [ -n "$b" ] && command -v "$b" && return 0
    done
    die "no Chrome or Chromium found (live.browser)"
}

browser_up() {
    local bin profile url; bin=$(browser_path) || exit 1
    profile=$CV_DATA/browser-$CV_P; mkdir -p "$profile/Default"
    [ -s "$profile/Default/Preferences" ] || echo '{"translate":{"enabled":false}}' > "$profile/Default/Preferences"
    listen_to_studio
    url=$(stage_url); echo "$DEVTOOLS" > "$CV_DATA/stage.devtools"
    unit_start stage -p CPUWeight=1500 -p MemoryMax=6G --setenv=DISPLAY="$CV_LIVE_DISPLAY" -- "$bin" \
        --user-data-dir="$profile" --password-store=basic --no-first-run --no-default-browser-check --kiosk --mute-audio \
        --window-position=0,0 --window-size="$W,$H" --force-device-scale-factor=1 --ignore-gpu-blocklist --enable-gpu \
        --disable-gpu-watchdog --use-angle=vulkan --enable-features=Vulkan --disable-gpu-compositing --disable-features=Translate \
        --use-fake-ui-for-media-stream --autoplay-policy=no-user-gesture-required --remote-debugging-address=127.0.0.1 \
        --remote-debugging-port="$DEVTOOLS" --remote-allow-origins='*' --disable-background-timer-throttling \
        --disable-renderer-backgrounding --disable-backgrounding-occluded-windows "$url"
    log "stage: $url"
}

# waits until the page says it has loaded its parts
wait_ready() {
    local i
    for i in $(seq 60); do
        timeout 6 python3 -B "$CV_LIVE/page.py" 'window.PARTS_DONE===true&&!window.__blende?.isConnected' 2>/dev/null | grep -q true && return 0
        sleep 1
    done
    return 1
}

case ${1:-} in
    up) screen_up && server_up && browser_up ;;
    down) unit_stop stage; unit_stop server; unit_stop screen ;;
    screen) screen_up ;;
    server) server_up ;;
    browser) browser_up ;;
    wait) wait_ready ;;
    url) stage_url ;;
    *) echo "usage: stage.sh up|down|screen|server|browser|wait|url" >&2; exit 2 ;;
esac
