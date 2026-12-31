# lib.sh: sourced by the scripts of live/. Reads the one configuration (tools/config.py) and offers the shared helpers.
CV_LIVE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); CV_ROOT=$(dirname "$CV_LIVE")
cv_env=$(python3 -B "$CV_ROOT/tools/config.py" env) || exit 2
eval "$cv_env"
export CYPHER_VISION_CONFIG=$CV_CONFIG_FILE
CV_P=${CV_UNIT_PREFIX:-cv}                      # prefix of the systemd units
CV_DATA=$CV_PATHS_DATA; CV_LOGS=$CV_DATA/logs; mkdir -p "$CV_LOGS"

log() { echo "$(date '+%F %T') $*" >> "$CV_LOGS/${CV_LOG_NAME:-live}.log"; }
die() { log "$*"; echo "$*" >&2; exit 1; }

unit_active() { systemctl --user is-active -q "$CV_P-$1"; }
unit_stop() { systemctl --user stop "$CV_P-$1" 2>/dev/null; systemctl --user reset-failed "$CV_P-$1" 2>/dev/null; true; }
# unit_start <name> [systemd-run options] -- <command>
unit_start() {
    local name=$1; shift; unit_stop "$name"
    systemd-run --user -q --collect --unit="$CV_P-$name" --setenv=CYPHER_VISION_CONFIG="$CV_CONFIG_FILE" \
        --setenv=CV_UNIT_PREFIX="$CV_P" --setenv=PATH="$PATH" "$@"
}

# ---- video encoder: "auto" tries nvenc, then vaapi, then x264, each with a few real frames
CV_VAAPI_DEVICE=${CV_VAAPI_DEVICE:-/dev/dri/renderD128}
encoder_works() {
    local src=(-f lavfi -i color=s=640x360:r=30 -frames:v 5)
    case $1 in
        nvenc) timeout 15 ffmpeg -v error -nostdin "${src[@]}" -c:v h264_nvenc -f null - ;;
        vaapi) timeout 15 ffmpeg -v error -nostdin -vaapi_device "$CV_VAAPI_DEVICE" "${src[@]}" -vf format=nv12,hwupload -c:v h264_vaapi -f null - ;;
        x264)  timeout 15 ffmpeg -v error -nostdin "${src[@]}" -c:v libx264 -f null - ;;
        *) false ;;
    esac >/dev/null 2>&1
}
pick_encoder() {
    local e list=$CV_OUTPUT_ENCODER
    [ "$list" = auto ] && list='nvenc vaapi x264'
    for e in $list; do encoder_works "$e" && { echo "$e"; return 0; }; done
    return 1
}

# ---- sound: audio_input <name> fills AUDIO with ffmpeg input arguments (and starts the recorder it needs)
audio_input() {
    local node=$1; AUDIO=(); AUDIO_PID=; AUDIO_FIFO=
    case $CV_SOUND_SOURCE in
        file) AUDIO=(-re -stream_loop -1 -i "$CV_SOUND_INPUT") ;;
        input) AUDIO=(-thread_queue_size 4096 -f pulse -i "${CV_SOUND_INPUT:-default}") ;;
        *)
            if [ -n "$CV_SOUND_PORTS" ] && command -v pw-record >/dev/null && command -v pw-link >/dev/null; then
                local prio=(); chrt -f 70 true 2>/dev/null && prio=(chrt -f 70)
                AUDIO_FIFO=${XDG_RUNTIME_DIR:-/tmp}/$node.pcm; rm -f "$AUDIO_FIFO"; mkfifo -m 600 "$AUDIO_FIFO"
                "${prio[@]}" pw-record -a --target 0 --rate 48000 --channels 2 --format s16 \
                    -P "{ node.name=$node node.autoconnect=false }" - > "$AUDIO_FIFO" &
                AUDIO_PID=$!
                audio_link "$node" &
                AUDIO=(-thread_queue_size 4096 -f s16le -ar 48000 -ac 2 -i "$AUDIO_FIFO")
            else
                AUDIO=(-thread_queue_size 4096 -f pulse -i @DEFAULT_MONITOR@)
            fi ;;
    esac
}
audio_link() {
    local left right i
    IFS=, read -r left right <<< "$CV_SOUND_PORTS"
    for i in $(seq 40); do pw-link -i 2>/dev/null | grep -q "^$1:" && break; sleep .25; done
    pw-link "$left" "$1:input_FL" 2>/dev/null || log "cannot link $left"
    pw-link "${right:-$left}" "$1:input_FR" 2>/dev/null || log "cannot link ${right:-$left}"
}
audio_close() { [ -n "${AUDIO_PID:-}" ] && kill "$AUDIO_PID" 2>/dev/null; [ -n "${AUDIO_FIFO:-}" ] && rm -f "$AUDIO_FIFO"; true; }
