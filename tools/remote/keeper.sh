#!/bin/bash
# keeper.sh: runs inside "runner-slot run cv-probe" and holds the slot as long as any probe holds users.lock shared.
cd ~/cv-probe
echo "$PPID $(date +%s)" > slot.ready
while :; do
    sleep 1
    exec 7>join.lock; flock 7
    if flock -n -x users.lock true; then rm -f slot.ready; exit 0; fi
    exec 7>&-
done
