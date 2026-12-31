#!/usr/bin/env python3
"""radio.py <target>: keeps the studio's own web radio broadcast (cypher-dj tool "sendung") on air on the named target
and gives it the name of the current chapter as title. The file <data>/STOP_RADIO ends it and stops the broadcast."""
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, 'tools'), os.path.join(ROOT, 'programme')]
import config  # noqa: E402
import studio  # noqa: E402


def main(args):
    if len(args) != 1:
        sys.exit('usage: radio.py <target name as set up in the studio>')
    data = config.resolved(config.load())['paths']['data']
    stop, title = os.path.join(data, 'STOP_RADIO'), ''
    while not os.path.exists(stop):
        try:
            state = studio.call('sendung', aktion='stand')
            if not state.get('laeuft') and not os.path.exists(os.path.join(data, 'STOP_PLAYER')):
                print(time.strftime('%T'), 'start', studio.call('sendung', aktion='start', ziele=[args[0]]), flush=True)
                title = ''
                time.sleep(5)
            with open(os.path.join(data, 'state.json')) as f:
                k = json.load(f)['kapitel']
            new = '%s (%s, %s BPM)' % (k['name'], k['stil'], k['bpm'])
            if new != title:
                print(time.strftime('%T'), new, studio.call('sendung', aktion='titel', titel=new), flush=True)
                title = new
        except Exception as e:
            print(time.strftime('%T'), 'error', str(e)[:200], flush=True)
        time.sleep(10)
    studio.call('sendung', aktion='stopp')


if __name__ == '__main__':
    main(sys.argv[1:])
