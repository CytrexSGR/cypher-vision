#!/usr/bin/env python3
"""page.py [--port N] <javascript expression>: evaluate it in the stage page (Chrome DevTools) and print the value.
Without --port the port is read from <data>/stage.devtools, written by stage.sh. Needs the Python package websockets."""
import asyncio
import json
import os
import sys
import urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import config  # noqa: E402


async def evaluate(url, expression):
    import websockets
    async with websockets.connect(url, max_size=None) as ws:
        await ws.send(json.dumps({'id': 1, 'method': 'Runtime.evaluate',
                                  'params': {'expression': expression, 'returnByValue': True, 'awaitPromise': True}}))
        while True:
            m = json.loads(await ws.recv())
            if m.get('id') == 1:
                return m['result']['result'].get('value', m)


def main(args):
    if args[:1] == ['--port']:
        port, args = int(args[1]), args[2:]
    else:
        with open(os.path.join(config.resolved(config.load())['paths']['data'], 'stage.devtools')) as f:
            port = int(f.read())
    tabs = json.load(urllib.request.urlopen('http://127.0.0.1:%d/json' % port, timeout=5))
    pages = [t for t in tabs if t['type'] == 'page' and not t['url'].startswith('file:')]
    print(json.dumps(asyncio.run(evaluate(pages[0]['webSocketDebuggerUrl'], args[0])), ensure_ascii=False)[:3000])


if __name__ == '__main__':
    main(sys.argv[1:])
