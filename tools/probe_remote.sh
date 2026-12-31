#!/bin/bash
# probe_remote.sh "<query>" <out dir> [bars] [js file]: like probe.sh (same arguments, same pictures, same bericht.json and output),
# but the browser and the stage server run on probe.host's NVIDIA card, so this machine keeps its frame rate. The studio and the data
# folder stay here and are read through a read-only gate (remote/gate.py) in an ssh tunnel. The report gets one more field, "renderer".
# The other computer needs ssh without a password, Chrome, Xvfb and Python with websockets; everything else lives in ~/cv-probe there.
# CO=<checkout> probes another checkout, PLACES=<n> probes at once over there (default: ~/cv-probe/places there, else 1).
# exit 75: the other computer could not take the probe (nothing was probed).
HERE=$(dirname "$(readlink -f "$0")"); ROOT=$(readlink -f "${CO:-$HERE/..}")
conf() { python3 -B "$HERE/config.py" env; }
eval "$(conf)" || exit 2
HOST=$CV_PROBE_HOST; [ -n "$HOST" ] || { echo "probe_remote: probe.host is not set" >&2; exit 75; }
mkdir -p "$2"; OUT=$(readlink -f "$2"); JS=${4:+$(readlink -f "$4")}; BARS=${3:-5 10 15 17 24}
NAME=$(basename "$ROOT")-$(printf %s "$ROOT" | md5sum | cut -c1-6); ID=$NAME-$$-$(date +%s)
T=$(mktemp -d /tmp/cv-remote.XXXXXX); S=$T/ssh; GATE=
SSH="ssh -S $S -o BatchMode=yes"
# a probe cut off from here is ended there too (only while its run still owns the unit), then its run directory goes
cleanup() { $SSH $HOST "cd cv-probe/runs/$ID 2>/dev/null && [ -f unit-name ] && { kill \$(cat pid); systemctl --user stop \$(cat unit-name); }; rm -rf ~/cv-probe/runs/$ID" >/dev/null 2>&1; ssh -S $S -O exit $HOST 2>/dev/null; [ -n "$GATE" ] && kill $GATE 2>/dev/null; rm -rf "$T"; }
trap cleanup EXIT
ssh -M -S $S -f -N -o BatchMode=yes -o ConnectTimeout=3 -o ServerAliveInterval=5 -o ServerAliveCountMax=4 $HOST || { echo "probe_remote: $HOST not reachable" >&2; exit 75; }

python3 "$HERE/remote/gate.py" > $T/port & GATE=$!
for i in $(seq 50); do [ -s $T/port ] && break; sleep .1; done
TP=$(ssh -S $S -O forward -R 127.0.0.1:0:127.0.0.1:$(cat $T/port) $HOST) || { echo "probe_remote: no tunnel" >&2; exit 75; }

# one transfer at a time and never the whole line: the broadcast leaves through it
R="rsync -a --bwlimit=15000 -e"
{
    flock 5
    $SSH $HOST "mkdir -p cv-probe/bin cv-probe/co/$NAME cv-probe/runs/$ID cv-probe/media cv-probe/world_media; find cv-probe/runs -mindepth 1 -maxdepth 1 -mmin +90 -exec rm -rf {} +" &&
    $R "$SSH" "$HERE/remote/" $HOST:cv-probe/bin/ &&
    $R "$SSH" --delete --exclude=.git --exclude=/media --exclude=/tracks --exclude=/work --exclude=.giphy --exclude=__pycache__ "$ROOT/" $HOST:cv-probe/co/$NAME/ &&
    # media: only the kinds the server hands out, top level (no subfolders), and the worlds' own folders
    $R "$SSH" --include='*.mp4' --include='*.webm' --include='*.glb' --include='*.jpg' --include='*.png' --include='*.webp' --include='*.json' --include='*.mp3' --exclude='*' \
        "$CV_PATHS_MEDIA/" $HOST:cv-probe/media/ &&
    (cd "$CV_PATHS_WORLD_MEDIA" && for d in unterwasser-modelle unterwasser-tex hoehle-welt hoehle; do [ ! -d "$d" ] || $R "$SSH" -R "$d" $HOST:cv-probe/world_media/ || exit 1; done) &&
    $SSH $HOST "cp -al cv-probe/co/$NAME cv-probe/runs/$ID/co"
} 5>/tmp/cv-remote-sync.lock || { echo "probe_remote: transfer to the other computer failed" >&2; exit 75; }
[ -z "$JS" ] || $R "$SSH" "$JS" $HOST:cv-probe/runs/$ID/js.js || exit 75

$SSH $HOST "$(printf 'PLACES=%q WAIT=%q bash cv-probe/bin/run.sh %q %q %q %q' "$PLACES" "${WAIT:-300}" "$ID" "$TP" "$1" "$BARS")"; rc=$?
[ $rc = 75 ] && exit 75
$R "$SSH" $HOST:cv-probe/runs/$ID/out/ "$OUT/" 2>/dev/null
[ $rc = 0 ] && [ -f "$OUT/bericht.json" ] || { echo "probe_remote: the probe over there left no report (exit $rc)" >&2; exit 1; }
# the report names the pictures where they are now
python3 - "$OUT" "cv-probe/runs/$ID/out" <<'PY'
import sys,json,os
out,there=sys.argv[1:3]; f=out+'/bericht.json'; r=json.load(open(f))
r['bilder']=[out+'/'+os.path.basename(x) for x in r['bilder']]; json.dump(r,open(f,'w'),indent=1,ensure_ascii=False); print(json.dumps(r,indent=1,ensure_ascii=False))
PY
