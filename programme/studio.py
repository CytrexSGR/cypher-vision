"""studio.py: talks to the cypher-dj studio through its "hand", an MCP server on stdio. call(tool, **arguments) -> dict.
The command is `node <paths.dj>/djk/hand/hand.ts --seite <sound.studio_url>`; $CV_STUDIO_CMD replaces it.
Nothing is started before the first call."""
import json
import os
import shlex
import subprocess
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import config  # noqa: E402

_hand, _number = None, 0


def command():
    if os.environ.get('CV_STUDIO_CMD'):
        return shlex.split(os.environ['CV_STUDIO_CMD']), None
    c = config.resolved(config.load())
    dj = c['paths']['dj']
    return ['node', os.path.join(dj, 'djk', 'hand', 'hand.ts'), '--seite', c['sound']['studio_url']], dj


def _rpc(method, params):
    global _number
    _number += 1
    wanted = _number
    _hand.stdin.write(json.dumps({'jsonrpc': '2.0', 'id': wanted, 'method': method, 'params': params}) + '\n')
    _hand.stdin.flush()
    while True:
        line = _hand.stdout.readline()
        if not line:
            raise RuntimeError('the hand of the studio ended')
        try:
            answer = json.loads(line)
        except ValueError:
            continue
        if answer.get('id') == wanted:
            return answer


def _start():
    global _hand
    if _hand is not None and _hand.poll() is None:
        return
    argv, cwd = command()
    _hand = subprocess.Popen(argv, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, cwd=cwd)
    _rpc('initialize', {'protocolVersion': '2025-06-18', 'capabilities': {}, 'clientInfo': {'name': 'cypher-vision', 'version': '1'}})
    _hand.stdin.write(json.dumps({'jsonrpc': '2.0', 'method': 'notifications/initialized'}) + '\n')
    _hand.stdin.flush()


def call(tool, **arguments):
    """the tool's answer as a dict; {"raw": text} if it is not JSON"""
    _start()
    for _ in range(20):
        answer = _rpc('tools/call', {'name': tool, 'arguments': arguments})
        if 'zu_schnell' not in json.dumps(answer):      # the studio's "too fast": ask again
            break
        time.sleep(.4)
    try:
        text = answer['result']['content'][0]['text']
    except (KeyError, IndexError, TypeError):
        return {'raw': json.dumps(answer)[:300]}
    try:
        return json.loads(text)
    except ValueError:
        return {'raw': text[:300]}


def bar():
    """the bar of the studio clock, counted from 1, with its fraction"""
    return call('lage', felder=['uhr'])['uhr']['beat'] / 4 + 1
