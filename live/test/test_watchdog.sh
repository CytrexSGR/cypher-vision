#!/usr/bin/env bash
# test_watchdog.sh: runs the watchdog against stubbed commands; no platform, no studio, no units.
here=$(cd "$(dirname "$0")/.." && pwd); t=$(mktemp -d); trap 'rm -rf "$t"' EXIT; bad=0
ok() { if [ "$2" = "$3" ]; then echo "ok   $1 ($2)"; else echo "FAIL $1: got '$2', want '$3'"; bad=1; fi; }
# run <name> <seconds> <check command> <alive command>: restarts are counted in $t/<name>/restarts
run() {
    local d=$t/$1; mkdir -p "$d"; printf '{"paths":{"data":"%s"}}' "$d" > "$d/config.json"
    CYPHER_VISION_CONFIG=$d/config.json CV_WATCH_INTERVAL=0.05 CV_CHECK_EVERY=0 CV_CHECK_GRACE=0 CV_CHECK_CMD=$3 CV_ALIVE_CMD=$4 \
        CV_RESTART_CMD="echo r >> $d/restarts" CV_STAGE_CHECK=0 CV_PLAYER=0 timeout "$2" bash "$here/watchdog.sh" >/dev/null 2>&1
}
count() { if [ -f "$t/$1/restarts" ]; then wc -l < "$t/$1/restarts"; else echo 0; fi; }
seq_check() { echo "n=\$(cat $t/$1.n 2>/dev/null || echo 0); n=\$((n+1)); echo \$n > $t/$1.n; $2"; }

run failing 3 "false" "true";                     ok "playback keeps failing: at most two restarts an hour" "$(count failing)" 2
ok "the limit is logged" "$(grep -c 'limit' "$t/failing/logs/watchdog.log" | sed 's/^[1-9][0-9]*$/yes/')" yes
run twice 2 "$(seq_check twice '[ $((n%3)) = 0 ]')" "true";   ok "two failures, then fine: no restart" "$(count twice)" 0
run three 2 "$(seq_check three '[ $n -gt 3 ]')" "true";       ok "three failures in a row: one restart" "$(count three)" 1
run cannot 2 "exit 2" "true";                     ok "check cannot judge: no restart" "$(count cannot)" 0
run nocheck 2 "" "true";                          ok "no check configured: no restart" "$(count nocheck)" 0
run dead 3 "true" "false";                        ok "transmission dead: restarts, at most six an hour" "$(count dead)" 6
mkdir -p "$t/off"; touch "$t/off/OFF"; run off 2 "false" "false"; rc=$?; ok "OFF file ends the watchdog" "$rc/$(count off)" "0/0"
exit $bad
