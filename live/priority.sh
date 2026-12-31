#!/usr/bin/env bash
# priority.sh: Chrome moves itself into a scope of its own, so the CPU weight of our unit never reaches it. This loop
# finds those scopes by their profile folder every 5 s and sets the weight there: the broadcast first, test browsers last.
# Run it next to the broadcast (Ctrl-C ends it).
. "$(dirname "${BASH_SOURCE[0]}")/lib.sh"; CV_LOG_NAME=priority
base=/sys/fs/cgroup/user.slice/user-$(id -u).slice/user@$(id -u).service/app.slice
declare -A seen
while :; do
    for d in "$base"/app-*.scope; do
        s=${d##*/}; [ -n "${seen[$s]:-}" ] && continue
        p=$(head -n 1 "$d/cgroup.procs" 2>/dev/null); [ -n "$p" ] || continue
        case "$(tr '\0' ' ' < "/proc/$p/cmdline" 2>/dev/null)" in
            *"$CV_DATA/browser-$CV_P"*) w=3000 ;;
            *cv-probe-*) w=30 ;;
            *) w= ;;
        esac
        [ -n "$w" ] && systemctl --user set-property --runtime "$s" CPUWeight=$w && log "$s $w"
        seen[$s]=1
    done
    sleep 5
done
