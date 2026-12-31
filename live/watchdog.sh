#!/usr/bin/env bash
# watchdog.sh: runs next to the broadcast (unit <prefix>-watch). It restarts
#  - the transmission when its process died (at most six times an hour),
#  - the transmission when the platform does not play it three checks in a row, although the sender runs
#    (at most twice an hour); "connected" is not "watchable",
#  - the stage when its page stops answering, the player when it ended.
# The file OFF in the data folder ends it. Log: <data>/logs/watchdog.log
# For tests: CV_CHECK_CMD (exit 0 playing, 1 not playing, else unknown; empty: no check), CV_ALIVE_CMD, CV_RESTART_CMD,
# CV_WATCH_INTERVAL, CV_CHECK_EVERY, CV_CHECK_GRACE (seconds), CV_STAGE_CHECK=0, CV_PLAYER=0.
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"; CV_LOG_NAME=watchdog
interval=${CV_WATCH_INTERVAL:-10}; every=${CV_CHECK_EVERY:-60}; grace=${CV_CHECK_GRACE:-60}
check=${CV_CHECK_CMD-"python3 -B '$CV_LIVE/playback_check.py'"}
alive=${CV_ALIVE_CMD:-"systemctl --user is-active -q $CV_P-send"}
restart=${CV_RESTART_CMD:-"bash '$CV_LIVE/broadcast.sh' retransmit"}

recent() { local now x; now=$(date +%s); for x in "$@"; do ((now - x < 3600)) && echo "$x"; done; }
transmission_restart() { bash -c "$restart" >> "$CV_LOGS/watchdog.log" 2>&1 || log "restart failed"; started=$(date +%s); fails=0; }

dead=(); silent=(); fails=0; hung=0; told_dead=0; checked=0; started=$(date +%s)
log "start"
while sleep "$interval"; do
    [ -e "$CV_DATA/OFF" ] && { log "end"; exit 0; }
    now=$(date +%s)
    if ! bash -c "$alive"; then
        fails=0
        mapfile -t dead < <(recent "${dead[@]}")
        if ((${#dead[@]} < 6)); then
            dead+=("$now"); told_dead=0
            log "transmission gone, restart ${#dead[@]} of this hour"
            transmission_restart
        elif ((!told_dead)); then
            told_dead=1; log "transmission gone: limit of six restarts an hour reached, waiting"
        fi
    elif [ -n "$check" ] && ((now - started >= grace && now - checked >= every)); then
        checked=$now
        timeout 60 bash -c "$check" > "$CV_LOGS/last_check.txt" 2>&1
        case $? in
            0) ((fails)) && log "playback is back"; fails=0 ;;
            1) fails=$((fails + 1)); log "playback check failed ($fails): $(tail -n 1 "$CV_LOGS/last_check.txt" | cut -c1-200)" ;;
        esac
        if ((fails >= 3)); then
            mapfile -t silent < <(recent "${silent[@]}")
            if ((${#silent[@]} < 2)); then
                silent+=("$now")
                log "not watchable although the sender runs: restarting the transmission (${#silent[@]} of this hour)"
                transmission_restart
            else
                log "not watchable: limit of two restarts an hour reached, look at the channel"; fails=0
            fi
        fi
    fi

    if [ "${CV_STAGE_CHECK:-1}" = 1 ] && [ ! -e "$CV_DATA/RELOAD" ] && unit_active stage; then
        if timeout 12 python3 -B "$CV_LIVE/page.py" 'new Promise(r=>requestAnimationFrame(()=>r(1)))' 2>/dev/null | grep -q 1; then
            hung=0
        else
            hung=$((hung + 1)); log "stage does not answer ($hung)"
            if ((hung >= 3)); then log "new stage"; bash "$CV_LIVE/stage.sh" browser >> "$CV_LOGS/watchdog.log" 2>&1; hung=0; fi
        fi
    fi
    if [ "${CV_PLAYER:-1}" = 1 ] && [ -e "$CV_DATA/programme.json" ] && [ ! -e "$CV_DATA/STOP_PLAYER" ] && ! unit_active player; then
        log "new player"; bash "$CV_LIVE/broadcast.sh" player start >> "$CV_LOGS/watchdog.log" 2>&1
    fi
done
