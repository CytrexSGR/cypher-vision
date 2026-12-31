#!/bin/bash
# probe.sh "<query, e.g. welt=halle&stream=1&sim=1>" <out dir> [bars, default "5 10 15 17 24"] [js file]: starts THIS checkout in a hidden test window,
# takes a picture at each of the given bars after loading (sim=1: 1-8 groove, 9-12 break, 13-16 build, 17 drop), writes console errors, frame rate,
# picture memory and the flash check to <out dir>/bericht.json. An optional js file is evaluated at the end, its value goes into the report.
# At most two run at once on the machine (they wait for a free place); one run ends by itself after 170 s.
# With probe.host set (docs/CONFIG.md) and that computer's NVIDIA card healthy the run happens there (probe_remote.sh, spares this
# machine); REMOTE=0 keeps it local. A computer that cannot take the probe (exit 75) falls back to local too.
# CV_PROBE_MEMORY (default 5G) and CV_PROBE_CPUS (default: all) limit the local run; CV_UNIT_PREFIX names its unit.
TOOLS=$(dirname "$(readlink -f "$0")")
H=$(python3 -B "$TOOLS/config.py" get probe.host) || exit 2
if [ "${REMOTE:-1}" != 0 ] && [ -n "$H" ] && timeout 3 ssh -o BatchMode=yes -o ConnectTimeout=3 "$H" nvidia-smi --query-gpu=temperature.gpu,pstate --format=csv,noheader 2>/dev/null | grep -qE "^[0-9]+, P[0-9]+$"; then   # a card in the "reset required" state answers with errors here
    WAIT=${WAIT:-120} "$TOOLS/probe_remote.sh" "$@"; rc=$?
    [ $rc = 75 ] || exit $rc
    echo "probe.sh: $H could not take it, running here" >&2
fi
cd "$(dirname "$0")/.."; ROOT=$PWD; mkdir -p "$2"; OUT=$(readlink -f "$2"); JS=${4:+$(readlink -f "$4")}
for i in $(seq 900); do for n in ${SLOT:-1 2}; do exec 9>/tmp/cv-probe-$n.lock; flock -n 9 && break 2; done; sleep 1; done
P=$((8760+n)); C=$((9390+n)); D=:$((83+n)); U=${CV_UNIT_PREFIX:-cv}-probe-$n
systemctl --user stop $U 2>/dev/null; systemctl --user reset-failed $U 2>/dev/null
# we hold this place's lock, so a stream_server of ours still on the port is a leftover of a run that was cut off: end it
for x in $(ss -ltnp | grep "127.0.0.1:$P " | grep -oE 'pid=[0-9]+' | cut -d= -f2); do tr '\0' ' ' < /proc/$x/cmdline | grep -q "tools/stream_server.py $P" && kill $x && sleep .5; done
ss -ltn | grep -q "127.0.0.1:$P " && { echo "port $P is taken by another process, the pictures would show a foreign checkout"; exit 1; }
# without a session bus the browser cannot move itself (and Xvfb, the server) into a desktop scope, outside this unit's
# memory and run-time limits and its stop; without the Wayland variables it cannot open its window on the real screen
systemd-run --user -q --unit=$U -p MemoryMax="${CV_PROBE_MEMORY:-5G}" -p Nice=10 -p CPUWeight=200 ${CV_PROBE_CPUS:+-p AllowedCPUs=$CV_PROBE_CPUS} --setenv=CYPHER_VISION_CONFIG="${CYPHER_VISION_CONFIG:-$HOME/.config/cypher-vision/config.json}" -p RuntimeMaxSec=170 bash -c "unset WAYLAND_DISPLAY XAUTHORITY; export XDG_SESSION_TYPE=x11 DBUS_SESSION_BUS_ADDRESS=disabled:; Xvfb $D -screen 0 1920x1080x24 -nolisten tcp & python3 $ROOT/tools/stream_server.py $P & sleep 1; rm -rf /tmp/cv-probe-$n; mkdir -p /tmp/cv-probe-$n/Default; echo '{\"translate\":{\"enabled\":false}}' > /tmp/cv-probe-$n/Default/Preferences
DISPLAY=$D exec google-chrome --ozone-platform=x11 --user-data-dir=/tmp/cv-probe-$n --password-store=basic --no-first-run --no-default-browser-check --kiosk --window-position=0,0 --window-size=1920,1080 --force-device-scale-factor=1 --ignore-gpu-blocklist --disable-gpu-watchdog --use-angle=vulkan --enable-features=Vulkan --disable-gpu-compositing --disable-features=Translate --use-fake-ui-for-media-stream --autoplay-policy=no-user-gesture-required --mute-audio --remote-debugging-address=127.0.0.1 --remote-debugging-port=$C --remote-allow-origins='*' --disable-background-timer-throttling --disable-renderer-backgrounding about:blank"
timeout 165 python3 tools/probe.py $C "http://127.0.0.1:$P/?listen=cypher&$1" $D "$OUT" "${3:-5 10 15 17 24}" $JS; systemctl --user stop $U
sleep 1; for x in $(ss -ltnp | grep "127.0.0.1:$P " | grep -oE 'pid=[0-9]+' | cut -d= -f2); do kill $x; done   # the server must not outlive the run
