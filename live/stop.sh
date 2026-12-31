#!/bin/sh
# stop.sh: end the broadcast
exec bash "$(dirname "$0")/broadcast.sh" stop
