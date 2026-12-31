#!/usr/bin/env bash
# transmit.sh live [platform] | test [seconds]
# Grabs the hidden screen and the sound, encodes once, records locally in segments and sends to the platform.
# The stream key is read from secrets/ next to the configuration (mode 0600). ffmpeg 7 and newer reads it from a
# temporary 0600 file; older ffmpeg can only take it as part of the address, so it is visible in the process list
# of this computer while sending. It is never written to a log.
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"; CV_LOG_NAME=transmit
mode=${1:-}; set +x

W=$CV_OUTPUT_WIDTH; H=$CV_OUTPUT_HEIGHT; FPS=$CV_OUTPUT_FPS; KBIT=$CV_OUTPUT_VIDEO_KBIT
[ "$mode" = live ] || [ "$mode" = test ] || die "usage: transmit.sh live [platform] | test [seconds]"
encoder=$(pick_encoder) || die "no working video encoder (output.encoder = $CV_OUTPUT_ENCODER)"

KEY=; url=
if [ "$mode" = live ]; then
    platform=${2:-$CV_OUTPUT_PLATFORM}
    url=$(python3 -B -c 'import sys; sys.path.insert(0, sys.argv[1]); import config; print(config.output_url(config.load(), sys.argv[2]))' "$CV_ROOT/tools" "$platform")
    [ -n "$url" ] || die "no server address for platform $platform (output.server)"
    keyfile=$CV_SECRETS_DIR/stream_key_$platform
    if [ -s "$keyfile" ]; then
        case $(stat -c %a "$keyfile") in 600|400) ;; *) die "$keyfile must have mode 0600" ;; esac
        KEY=$(tr -d '[:space:]' < "$keyfile")
    elif [ "$platform" != custom ]; then
        die "no stream key for $platform: set it on the setup page or with tools/config.py secret set stream_key_$platform"
    fi
fi

# replaces the key in ffmpeg's messages; it is handed over in the environment, not on a command line
redact() {
    CVK=$KEY awk '{ k = ENVIRON["CVK"]; if (k != "") while ((i = index($0, k)) > 0) $0 = substr($0, 1, i-1) "<key>" substr($0, i + length(k)); print; fflush() }'
}
reads_option_files() {
    local f r; f=$(mktemp); echo -n title=x > "$f"
    ffmpeg -v error -nostdin -f lavfi -i anullsrc -t 0.05 -/metadata "$f" -f null - >/dev/null 2>&1; r=$?
    rm -f "$f"; return $r
}

pre=(); case $encoder in
    nvenc) VENC=(-c:v h264_nvenc -preset p5 -rc cbr -pix_fmt yuv420p) ;;
    vaapi) pre=(-vaapi_device "$CV_VAAPI_DEVICE"); VENC=(-vf format=nv12,hwupload -c:v h264_vaapi) ;;
    x264)  VENC=(-c:v libx264 -preset veryfast -pix_fmt yuv420p) ;;
esac

audio_input "cv-send-$$"; key_tmp=
trap 'audio_close; [ -n "$key_tmp" ] && rm -f "$key_tmp"' EXIT
ff=(ffmpeg -hide_banner -nostdin -loglevel warning -nostats "${pre[@]}"
    -thread_queue_size 1024 -f x11grab -framerate "$FPS" -video_size "${W}x$H" -draw_mouse 0 -i "$CV_LIVE_DISPLAY"
    "${AUDIO[@]}" -map 0:v -map 1:a "${VENC[@]}" -b:v "${KBIT}k" -maxrate "${KBIT}k" -bufsize "$((KBIT * 2))k" -g $((FPS * 2))
    -af aresample=async=1000,volume=-1.5dB -c:a aac -b:a "${CV_OUTPUT_AUDIO_KBIT}k" -ar 48000)
log "$mode: encoder $encoder, ${W}x$H at $FPS, sound $CV_SOUND_SOURCE"

if [ "$mode" = test ]; then
    mkdir -p "$CV_RECORD_FOLDER"
    "${ff[@]}" -t "${2:-10}" -y "$CV_RECORD_FOLDER/test.mkv" || die "test recording failed"
    echo "$CV_RECORD_FOLDER/test.mkv"; exit 0
fi

out=(-f flv pipe:1)
if [ "$CV_RECORD_ENABLED" = 1 ] && [ -z "${CV_NO_RECORD:-}" ]; then
    mkdir -p "$CV_RECORD_FOLDER"
    # escape for the tee muxer and for strftime
    folder=$(printf %s "$CV_RECORD_FOLDER" | sed -e 's/%/%%/g' -e "s/[][\\\\|']/\\\\&/g")
    out=(-flags +global_header -f tee "[f=flv:onfail=abort]pipe:1|[f=segment:segment_time=$((CV_RECORD_SEGMENT_MIN * 60)):reset_timestamps=1:segment_format=matroska:strftime=1:onfail=ignore]$folder/%Y-%m-%d_%H-%M-%S.mkv")
fi

push() {
    local p=(ffmpeg -hide_banner -loglevel warning -nostats -progress "$CV_DATA/push${CV_SECOND:-}.progress" -stats_period 2 -f flv -i pipe:0 -c copy -f flv)
    if [ -z "$KEY" ]; then
        "${p[@]}" "$url"
    elif reads_option_files; then
        key_tmp=$(mktemp "${XDG_RUNTIME_DIR:-/tmp}/cv-key.XXXXXX"); printf %s "$KEY" > "$key_tmp"
        "${p[@]}" -/rtmp_playpath "$key_tmp" "$url"; local r=$?; rm -f "$key_tmp"; return $r
    else
        log "this ffmpeg cannot read the key from a file: it is visible in the process list while sending"
        "${p[@]}" "${url%/}/$KEY"
    fi
}

set -o pipefail
[ -n "${CV_TRANSMIT_SECONDS:-}" ] && ff+=(-t "$CV_TRANSMIT_SECONDS")
"${ff[@]}" "${out[@]}" 2> >(redact >&2) | push 2> >(redact >&2)
