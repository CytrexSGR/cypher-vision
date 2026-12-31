#!/usr/bin/env bash
# finish_recording.sh [YYYY-MM-DD]: after stopping, make one file of a day's segments (default: the newest day).
# The segment that was cut off has no index: it (and any other without a duration) is rewritten with -c copy first.
# The result is <recordings>/finished/<day>.mkv. The segments themselves are never changed or deleted.
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"; CV_LOG_NAME=recording
unit_active send && [ -z "${CV_FORCE:-}" ] && die "still sending: stop first (CV_FORCE=1 to do it anyway)"
shopt -s nullglob
cd "$CV_RECORD_FOLDER" 2>/dev/null || die "no recordings folder: $CV_RECORD_FOLDER"
day=${1:-}
if [ -z "$day" ]; then
    all=([0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]_*.mkv)
    ((${#all[@]})) || die "no segments in $CV_RECORD_FOLDER"
    day=${all[-1]%%_*}
fi
segments=("$day"_*.mkv)
((${#segments[@]})) || die "no segments of $day"
mkdir -p finished; work=$(mktemp -d finished/.work.XXXXXX) || exit 1; trap 'rm -rf "$work"' EXIT
list=$work/list.txt; : > "$list"; last=${segments[-1]}
for s in "${segments[@]}"; do
    d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$s" 2>/dev/null)
    f=$PWD/$s
    if [ "$s" = "$last" ] || [ -z "$d" ] || [ "$d" = N/A ]; then
        if ffmpeg -v error -nostdin -err_detect ignore_err -i "$s" -map 0 -c copy "$work/$s"; then
            f=$PWD/$work/$s
        else
            echo "cannot read $s, left out" >&2; log "left out $s"; continue
        fi
    fi
    printf "file '%s'\n" "${f//\'/\'\\\'\'}" >> "$list"
done
[ -s "$list" ] || die "nothing readable for $day"
ffmpeg -v error -nostdin -f concat -safe 0 -i "$list" -map 0 -c copy "$work/$day.mkv" || die "joining failed (disk full?)"
mv -f "$work/$day.mkv" "finished/$day.mkv"
log "finished/$day.mkv from ${#segments[@]} segments"
echo "$CV_RECORD_FOLDER/finished/$day.mkv"
