#!/usr/bin/env python3
"""player.py run | dry [chapter ids]: plays the programme. Reads <data>/programme.json again and again (entries may be
appended or reordered while it plays), lays the parts of each chapter about 45 bars ahead in the studio, starts change.py for
tempo and devices and writes <data>/state.json for the stage. run: until the file <data>/STOP_PLAYER appears; where it is is
kept in <data>/run.json (delete it to start again from the first entry). dry: tries every entry in the studio, plays nothing.

Entry: {"id", "file", "name", "stil" (style), "tonart" (key), "bpm", "devices": {"erz/2": "funk:-5"}, "welt" (world of the stage),
"switch_after": 8, "switch_bars": 8, "tempo_after": bars, "external": true with "start": bar (somebody else plays it)}
"file" may be absolute, or relative to the data folder or to programme/."""
import importlib.util
import json
import os
import subprocess
import sys
import time

import studio
import toolkit

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'tools'))
import config  # noqa: E402

DATA = config.resolved(config.load())['paths']['data']


def log(*x):
    print(time.strftime('%T'), *x, flush=True)


def read(name, fallback=None):
    try:
        with open(os.path.join(DATA, name)) as f:
            return json.load(f)
    except Exception as e:
        if fallback is None:
            log('read', name, repr(e)[:120])
        return fallback


def write(name, content):
    path = os.path.join(DATA, name)
    with open(path + '.new', 'w') as f:
        json.dump(content, f, ensure_ascii=False)
    os.replace(path + '.new', path)


def chapter_file(p):
    p = os.path.expanduser(p)
    if os.path.isabs(p):
        return p
    own = os.path.join(DATA, p)
    return own if os.path.exists(own) else os.path.join(HERE, p)


def load(p):
    """the chapter module, read afresh (it may have been edited)"""
    p = chapter_file(p)
    spec = importlib.util.spec_from_file_location('chapter', p)
    m = importlib.util.module_from_spec(spec)
    sys.path.insert(0, os.path.dirname(p))
    try:
        spec.loader.exec_module(m)
    finally:
        sys.path.pop(0)
    return m


def carries(pattern):
    """does this drum pattern carry the groove? Not with about one kick a bar: that is the pulse of a break."""
    k = toolkit.KICKS.get(pattern)
    return 'bd' in pattern if not k else sum(map(len, k)) >= 1.4 * len(k)


def events(moves, a, st):
    """what is on from which bar: kick, streams, labels. st = running state {stream: [pattern, label]}; a groove machine
    is kept as "m<place>": [pattern number, ""]"""
    def launch(x):
        return x['ziel'].startswith('maschine/') and x['ziel'].endswith('/muster')
    out = []
    MA = toolkit.machines()
    for t in sorted({x['ab_takt'] for x in moves if 'muster' in x or launch(x)}):
        new = []
        for x in moves:
            if launch(x) and x['ab_takt'] == t:
                st['m' + x['ziel'].split('/')[1]] = [x['nach'], '']
        for x in moves:
            if 'muster' in x and x['ab_takt'] == t:
                k = x['ziel'].split(':')[1]
                st[k] = [x['muster'], x.get('bezeichnung') or (st.get(k) or ['', ''])[1]]
                if x.get('bezeichnung') and x['muster'] != 'silence':
                    new.append(x['bezeichnung'])
        on = {int(k) for k, v in st.items() if k[0] != 'm' and v[0] != 'silence'}
        running = [MA.get(f'{k[1:]}/{v[0]}', {}) for k, v in st.items() if k[0] == 'm' and v[0]]
        kick = any(q.get('kick') for q in running)
        if any(q.get('drums') for q in running):     # for the stage a machine counts as drums and bass
            on.add(1)
        if any(q.get('bass') for q in running):
            on.add(3)
        out.append({'takt': a + t - 1, 'kick': kick or (carries((st.get('1') or [''])[0]) and 3 in on), 'an': sorted(on), 'neu': new})
    return out


def state(L, b):
    """state.json: the names of its fields are what the stage reads (takt = bar, kapitel = chapter, art = kind, an = on)"""
    k = [x for x in L['chapters'] if x['start'] <= b]
    k = k[-1] if k else (L['chapters'] or [None])[0]
    if not k:
        return
    ev = L['events']
    past = [x for x in ev if x['takt'] <= b]
    j = past[-1] if past else {'kick': True, 'an': [1, 2, 3], 'takt': int(b), 'neu': []}
    ahead = [x for x in ev if x['takt'] > b]
    drop = next((x['takt'] for x, v in zip(ahead, [j] + ahead) if x['kick'] and not v['kick']), None)
    brk = next((x['takt'] for x, v in zip(ahead, [j] + ahead) if v['kick'] and not x['kick']), None)
    without = 0
    if not j['kick']:
        without = b - next((x['takt'] for x, v in zip(past[::-1], past[::-1][1:] + [{'kick': True}]) if v['kick']),
                           past[0]['takt'] if past else b)
    kind = 'lauf' if j['kick'] else ('aufbau' if drop and drop - b <= 8 else 'break')
    label = [y for x in past[-6:] for y in x['neu']][-1:]
    write('state.json', {'takt': round(b, 2), 'kapitel': {x: k.get(x) for x in ('id', 'name', 'stil', 'tonart', 'bpm', 'welt', 'start', 'takte')},
                         'kapitel_takt': round(b - k['start'], 1), 'art': kind, 'kick': j['kick'], 'an': j['an'],
                         'label': label[0] if label else '', 'drop': drop, 'break': brk, 'ohne_kick': round(without, 1),
                         'danach': L.get('next'), 'zeit': time.time()})


def change_devices(e, a, old_bpm):
    """start change.py: tempo ramp and device swap of a new chapter"""
    new = e['bpm']
    at = a + e.get('switch_after', 8)
    items = ['%s=%s' % kv for kv in (e.get('devices') or {}).items()]
    tempo_at = a + e['tempo_after'] if 'tempo_after' in e else at
    bars = e.get('switch_bars', 8)
    if tempo_at == at:
        calls = [[at, old_bpm, new, bars if old_bpm != new else 0] + items]
    else:
        calls = [[tempo_at, old_bpm, new, bars], [at, new, new, 0] + items]
    os.makedirs(os.path.join(DATA, 'logs'), exist_ok=True)
    with open(os.path.join(DATA, 'logs', 'change.log'), 'a') as out:
        for c in calls:
            subprocess.Popen([sys.executable, '-B', os.path.join(HERE, 'change.py'), *map(str, c)], stdout=out, stderr=out, start_new_session=True)
            log('change', *c)


def step(L, b):
    """lay what is due at bar b"""
    P = read('programme.json') or []
    if L['i'] < len(P):
        e = P[L['i']]
        m = load(e['file'])
        n = sum(x[1] for x in m.PARTS)
        if e.get('external'):
            a = e['start']
            for f, length in m.PARTS:
                L['events'] += events(f(), a, L['st'])
                a += length
            L['chapters'].append({**e, 'takte': n})
            L.update(i=L['i'] + 1, part=0, a=a, bpm=e['bpm'])
            log('external', e['id'], 'until', a)
        else:
            if L['a'] is None or L['a'] < b + 1.2:
                L['a'] = int((b + 1.2 - 1) // 8 + 1) * 8 + 1
                log('next 8-bar line', L['a'])
            if L['a'] - b <= 45:
                a = L['a']
                f, length = m.PARTS[L['part']]
                moves = f()
                r = studio.call('spur', name='k%d' % a, anker_takt=a, fahrten=moves)
                if not r.get('ok'):
                    log('NOT LAID', e['id'], L['part'] + 1, str(r)[:500])
                log(e['id'], L['part'] + 1, 'from', a, bool(r.get('ok')))
                if L['part'] == 0:
                    L['chapters'].append({**e, 'start': a, 'takte': n})
                    change_devices(e, a, L['bpm'] or e['bpm'])
                    L['bpm'] = e['bpm']
                L['events'] = [x for x in L['events'] if x['takt'] > b - 300] + events(moves, a, L['st'])
                L['a'] = a + length
                L['part'] += 1
                if L['part'] >= len(m.PARTS):
                    L['i'] += 1
                    L['part'] = 0
    coming = [x for x in L['chapters'] if x['start'] > b]
    i = L['i'] + (1 if L['part'] else 0)
    q = coming[0] if coming else (P[i] if i < len(P) else None)
    L['next'] = {'name': q['name'], 'stil': q['stil'], 'bpm': q['bpm']} if q else None
    L['chapters'] = L['chapters'][-12:]


def run():
    os.makedirs(DATA, exist_ok=True)
    stop = os.path.join(DATA, 'STOP_PLAYER')
    L = read('run.json', {}) or {'i': 0, 'part': 0, 'a': None, 'chapters': [], 'events': [], 'st': {}, 'bpm': None}
    log('start', {k: L[k] for k in ('i', 'part', 'a')})
    while not os.path.exists(stop):
        try:
            b = studio.bar()
        except Exception as e:
            log('clock', repr(e)[:100])
            time.sleep(2)
            continue
        try:
            step(L, b)
            write('run.json', L)
            state(L, b)
        except Exception as x:
            log('error', repr(x)[:300])
            time.sleep(2)
        time.sleep(1)
    log('stopped (STOP_PLAYER)')


def dry(only):
    for e in read('programme.json') or []:
        if e.get('external') or (only and e['id'] not in only):
            continue
        m = load(e['file'])
        q = []
        for f, n in m.PARTS:
            r = studio.call('spur', name='probe-tag', ab='phrase', probe=True, fahrten=f())
            q.append('ok' if r.get('ok') else str(r)[:200])
        total = sum(x[1] for x in m.PARTS)
        print(e['id'], total, 'bars', round(total * 240 / e['bpm'] / 60, 1), 'min', q)


if __name__ == '__main__':
    if sys.argv[1:] == ['run']:
        run()
    elif sys.argv[1:2] == ['dry']:
        dry(sys.argv[2:])
    else:
        sys.exit(__doc__)
