#!/usr/bin/env python3
"""change.py <from bar> <bpm from> <bpm to> <bars> [channel=device:fader ...]: tempo in steps, and new effect devices at the
start (the channel has to be silent). The player starts it at every chapter change.
<data>/devices.json maps the short device names to the names of your device graphs in the studio (devices.example.json);
a name that is not listed is taken as the graph's name. Listed devices also get their first switch turned on."""
import json
import os
import sys
import time

import studio

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import config  # noqa: E402


def devices():
    try:
        with open(os.path.join(config.resolved(config.load())['paths']['data'], 'devices.json')) as f:
            return json.load(f)
    except OSError:
        return {}


def wait(until):
    while (now := studio.bar()) < until:
        time.sleep(max(.15, min(4, (until - now) * 1.2)))


def main(args):
    start, old, new, bars = int(args[0]), float(args[1]), float(args[2]), int(args[3])
    known = devices()
    for item in args[4:]:
        channel, rest = item.split('=')
        device, fader = rest.split(':')
        wait(start)
        q = studio.call('graph', kanal=channel, name=known.get(device, device))
        time.sleep(.4)
        moves = [{'pfad': channel + '/fader', 'nach': float(fader)}]
        if device in known:
            moves.append({'pfad': channel + '/bk/1', 'nach': 1})
        z = studio.call('regler', griffe=moves)
        print(time.strftime('%T'), channel, device, q.get('ok') or str(q)[:200], z.get('ok') or str(z)[:200], flush=True)
    steps = bars // 2
    for i in range(steps):
        wait(start + .4 + 2 * i)
        r = studio.call('tempo', bpm=round(old + (new - old) * (i + 1) / steps, 1))
        if not r.get('ok'):
            print(str(r)[:200], flush=True)
    print(time.strftime('%T'), 'tempo', studio.call('lage', felder=['uhr']).get('uhr'), flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
