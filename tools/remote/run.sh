#!/bin/bash
# run.sh <run id> <gate port> <query> <bars>: the other computer's half of probe_remote.sh. Run directory: ~/cv-probe/runs/<id> with
# co/ (checkout), js.js (optional). Takes one of PLACES places, probes on the NVIDIA card, leaves out/ behind.
# Where the tool "runner-slot" is installed, all probes together take one of its slots. exit 75: no place or slot in time.
B=$HOME/cv-probe; ID=$1; TP=$2; QUERY=$3; BARS=$4; R=$B/runs/$ID; SLOTS=$HOME/.local/state/runner-slot
PLACES=${PLACES:-$(cat $B/places 2>/dev/null || echo 1)}   # measured on an RTX 4060 laptop: 1 probe 58-61 fps, 2 55-56, 3 47-59, 4 42-53
SLOT_TOOL=$(command -v runner-slot || ls $HOME/.local/bin/runner-slot 2>/dev/null)
PY=$B/venv/bin/python; [ -x $PY ] || PY=python3
XVFB=$B/xvfb/usr/bin/Xvfb; [ -x $XVFB ] || XVFB=Xvfb
end=$(($(date +%s)+${WAIT:-300}))
cd $B; echo $$ > $R/pid
while :; do for n in $(seq $PLACES); do exec 6>place-$n.lock; flock -n 6 && break 2; done
    [ $(date +%s) -lt $end ] || { echo "probe_remote: no free place over there" >&2; exit 75; }; sleep 1; done

if [ -n "$SLOT_TOOL" ]; then
# join the slot: one keeper holds runner-slot for all our probes; nobody new joins while somebody else waits or after 10 minutes, so it gets free
keeper_alive() { [ -f slot.ready ] && { read -r KP KT < slot.ready; } 2>/dev/null && kill -0 "$KP" 2>/dev/null; }
other_waiting() { for f in $SLOTS/waiting/*; do [ -e "$f" ] && kill -0 "${f##*/}" 2>/dev/null && ! grep -q "^cv-probe	" "$f" && return 0; done; return 1; }
while :; do
    exec 7>join.lock; flock 7
    if keeper_alive; then
        if ! other_waiting && [ $(($(date +%s)-KT)) -lt 600 ]; then exec 8>users.lock; flock -s 8; exec 7>&-; break; fi
    else
        rm -f slot.ready; exec 8>users.lock; flock -s 8
        setsid $SLOT_TOOL run cv-probe --wait $((end-$(date +%s)>1?end-$(date +%s):1))s -- bash $B/bin/keeper.sh >>keeper.log 2>&1 </dev/null 6>&- 7>&- 8>&- &
        KEEP=$!; exec 7>&-
        while ! keeper_alive; do kill -0 $KEEP 2>/dev/null || { echo "probe_remote: the runner slot stayed taken" >&2; exit 75; }; sleep .5; done
        break
    fi
    exec 7>&-; [ $(date +%s) -lt $end ] || { echo "probe_remote: the runner slot stayed taken" >&2; exit 75; }; sleep 2
done
fi

P=$((8760+n)); C=$((9390+n)); D=:$((100+n)); U=cv-remote-$n; CHR=/tmp/cv-remote-$n
echo $U > $R/unit-name
systemctl --user stop $U 2>/dev/null; systemctl --user reset-failed $U 2>/dev/null
# we hold this place's lock: a process of ours still on a port is a leftover of a cut-off run
for port in $P $C; do for x in $(ss -ltnp | grep "127.0.0.1:$port " | grep -oE 'pid=[0-9]+' | cut -d= -f2); do tr '\0' ' ' < /proc/$x/cmdline | grep -qE "cv-probe/|cv-remote-" && kill $x && sleep .5; done; done
pkill_own() { for x in $(ss -ltnp | grep "127.0.0.1:$P " | grep -oE 'pid=[0-9]+' | cut -d= -f2); do kill $x; done; }
for port in $P $C; do ss -ltn | grep -q "127.0.0.1:$port " && { echo "probe_remote: port $port is taken over there" >&2; exit 1; }; done
# the server gets its own configuration: media copied over, studio and data folder through the tunnel
mkdir -p $R/out $R/data
printf '{"sound":{"studio_url":"http://127.0.0.1:%s"},"paths":{"data":"%s","media":"%s","world_media":"%s"}}\n' $TP $R/data $B/media $B/world_media > $R/config.json
$PY $B/bin/mirror.py $TP $R/data once
$PY $B/bin/mirror.py $TP $R/data 6>&- 8>&- & SP=$!
trap 'rm -f $R/unit-name; kill $SP 2>/dev/null; systemctl --user stop $U 2>/dev/null; pkill_own; rm -rf $CHR' EXIT
cat > $R/unit.sh <<U
export VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json __NV_PRIME_RENDER_OFFLOAD=1 __VK_LAYER_NV_optimus=NVIDIA_only __GLX_VENDOR_LIBRARY_NAME=nvidia
# the user manager knows the desktop session (Wayland): without this the kiosk window opens on that computer's own screen
unset WAYLAND_DISPLAY XAUTHORITY; export XDG_SESSION_TYPE=x11
# without a session bus Chrome cannot move itself (and Xvfb, the server) into a desktop scope, outside this unit's stop and memory limit
export DBUS_SESSION_BUS_ADDRESS=disabled:
$XVFB $D -screen 0 1920x1080x24 -nolisten tcp &
CYPHER_VISION_CONFIG=$R/config.json python3 $R/co/tools/stream_server.py $P &
sleep 1; rm -rf $CHR; mkdir -p $CHR/Default; echo '{"translate":{"enabled":false}}' > $CHR/Default/Preferences
DISPLAY=$D exec google-chrome --ozone-platform=x11 --user-data-dir=$CHR --password-store=basic --no-first-run --no-default-browser-check --kiosk --window-position=0,0 --window-size=1920,1080 --force-device-scale-factor=1 --ignore-gpu-blocklist --disable-gpu-watchdog --use-angle=vulkan --enable-features=Vulkan --disable-gpu-compositing --disable-features=Translate --use-fake-ui-for-media-stream --autoplay-policy=no-user-gesture-required --mute-audio --remote-debugging-address=127.0.0.1 --remote-debugging-port=$C --remote-allow-origins='*' --disable-background-timer-throttling --disable-renderer-backgrounding about:blank
U
systemd-run --user -q --unit=$U -p MemoryMax=5G -p RuntimeMaxSec=170 bash $R/unit.sh || exit 1
cd $R/co && timeout 165 $PY tools/probe.py $C "http://127.0.0.1:$P/?listen=cypher&$QUERY" $D $R/out "$BARS" $([ -f $R/js.js ] && echo $R/js.js) >/dev/null
[ -f $R/out/bericht.json ] && $PY $B/bin/renderer.py $C $R/out/bericht.json
[ -f $R/out/bericht.json ]
