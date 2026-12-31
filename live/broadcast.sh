#!/usr/bin/env bash
# broadcast.sh start | stop | status | test [seconds] | retransmit | second start|stop <platform> | player start|stop
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"; CV_LOG_NAME=broadcast

send_up() { unit_start send -p CPUWeight=2000 -p MemoryMax=2G -- bash "$CV_LIVE/transmit.sh" live; }

start() {
    [ "$CV_OUTPUT_MODE" = direct ] || die "output.mode is '$CV_OUTPUT_MODE': set it to 'direct' to send with these tools"
    local problems; problems=$(python3 -B "$CV_ROOT/tools/config.py" check) || die "not ready: $problems"
    pick_encoder >/dev/null || die "no working video encoder"
    rm -f "$CV_DATA/OFF" "$CV_DATA/STOP_PLAYER" "$CV_DATA/RELOAD"
    unit_active send && { echo "already sending"; return 0; }
    bash "$CV_LIVE/stage.sh" up || exit 1
    send_up
    sleep "${CV_START_WAIT:-4}"
    unit_active send || die "the transmission ended right away: journalctl --user -u $CV_P-send"
    unit_start watch -p MemoryMax=1G -- bash "$CV_LIVE/watchdog.sh"
    [ -e "$CV_DATA/programme.json" ] && player_start
    log "start"; echo "sending; the recording is in $CV_RECORD_FOLDER"
}

stop() {
    touch "$CV_DATA/OFF"
    unit_stop watch; unit_stop send; unit_stop send2; unit_stop player
    bash "$CV_LIVE/stage.sh" down
    log "stop"
}

player_start() {
    rm -f "$CV_DATA/STOP_PLAYER"
    unit_start player -p Restart=on-failure -p RestartSec=2 -p MemoryMax=1G -- python3 -B "$CV_ROOT/programme/player.py" run
}

case ${1:-} in
    start) start ;;
    stop) stop ;;
    retransmit) send_up ;;
    status)
        for u in screen server stage send send2 watch player; do
            printf '%-7s %s\n' "$u" "$(systemctl --user is-active "$CV_P-$u")"
        done ;;
    test)
        unit_active send && die "a broadcast is running"
        bash "$CV_LIVE/stage.sh" up || exit 1
        bash "$CV_LIVE/stage.sh" wait || log "the stage did not report ready"
        bash "$CV_LIVE/transmit.sh" test "${2:-10}"; r=$?
        bash "$CV_LIVE/stage.sh" down
        exit $r ;;
    second)
        case ${2:-} in
            start) [ -n "${3:-}" ] || die "usage: broadcast.sh second start <platform>"
                   unit_active stage || die "start the broadcast first"
                   unit_start send2 -p CPUWeight=1000 -p MemoryMax=2G --setenv=CV_NO_RECORD=1 --setenv=CV_SECOND=2 -- bash "$CV_LIVE/transmit.sh" live "$3" ;;
            stop) unit_stop send2 ;;
            *) die "usage: broadcast.sh second start <platform> | second stop" ;;
        esac ;;
    player)
        case ${2:-} in
            start) player_start ;;
            stop) touch "$CV_DATA/STOP_PLAYER"; unit_stop player ;;
            *) die "usage: broadcast.sh player start|stop" ;;
        esac ;;
    *) echo "usage: broadcast.sh start|stop|status|test [s]|retransmit|second ...|player ..." >&2; exit 2 ;;
esac
