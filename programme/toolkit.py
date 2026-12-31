"""toolkit.py: building kit for chapters. `from toolkit import *` gives S, R, F, W, chop, mel, kit, the drum layers,
check(PARTS) (full offline check), probe(PARTS) (try every part in the studio, nothing plays) and run(PARTS) (command line).
A bar is a list of (step 0..15, note or tuple of notes, length in steps[, velocity]); [] = rest.
1, 2, 4, 8 or 16 bars per pattern. In a move the studio's keys are: ziel = target, ab_takt = from bar, muster = pattern,
bezeichnung = label, nach = target value, takte = ramp length in bars, von = where a machine knob stands.

M, ST, MK drive the groove machines of the studio and V lets a voice speak on stream 7. What the machine patterns contain and
which phrases the voice sets hold is read from <data>/machines.json and <data>/voices.json; where one of these files is
missing, the *.example.json next to this file is used."""
import json
import os
import random
import sys

import studio

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tools'))
import config  # noqa: E402

__all__ = ['S', 'R', 'F', 'W', 'chop', 'mel', 'kit', 'midi', 'ton', 'BARS', 'KICKS', 'REST', 'HATS', 'SHAKER', 'CLAP', 'SNARE',
           'RIDE', 'RESERVED', 'M', 'ST', 'MK', 'V', 'CLOSED', 'STRIPS', 'halves', 'machines', 'voices', 'check', 'probe', 'run']

_T = {'c': 0, 'c#': 1, 'db': 1, 'd': 2, 'd#': 3, 'eb': 3, 'e': 4, 'f': 5, 'f#': 6, 'gb': 6, 'g': 7, 'g#': 8, 'ab': 8, 'a': 9,
      'a#': 10, 'bb': 10, 'b': 11}
_N = ['c', 'db', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b']
BARS, KICKS = {}, {}                  # what mel() and kit() put into each pattern, for check()
REST = {(7, 2): -200, (6, 1): -11, (6, 2): -14, (5, 1): -12, (5, 2): -18, (1, 2): -22, (2, 1): -15, (10, 1): -17}   # resting dB of erz/N/send/1 (reverb) and /2 (echo)
RESERVED = ('strom:7',)               # streams a chapter must leave silent (stream 7 takes V(...) only); () if all are yours
STRIPS = {1: 'deck/1', 2: 'deck/2', 3: 'pad/1', 4: 'pad/2', 5: 'place/5', 6: 'place/6', 7: 'place/7', 8: 'place/8'}   # mixer strip of a machine
CLOSED = -200                         # dB of a closed fader
_SPOKEN = {}                          # pattern of V() -> the words
_USED = set()                         # voice sets of the chapter


def midi(note):
    return 12 * (int(note[-1]) + 1) + _T[note[:-1]]


def ton(number):
    return _N[number % 12] + str(number // 12 - 1)


def S(stream, bar, pattern, label=None):
    """from this bar of the part, the stream plays the pattern"""
    return {'ziel': f'strom:{stream}', 'ab_takt': bar, 'muster': pattern, **({'bezeichnung': label} if label else {})}


def R(target, bar, value, bars=0):
    """move a filter or send to a value, over some bars"""
    return {'ziel': target, 'ab_takt': bar, 'nach': value, 'takte': bars}


def F(stream, bar, value, bars=0):
    """filter of a stream: -1 (closed low-pass) .. 0 (open) .. 1 (high-pass)"""
    return R(f'erz/{stream}/filter', bar, value, bars)


def W(stream, bar, value=-7, send=2):
    """echo throw: the send is up for one bar, then back to rest"""
    return [R(f'erz/{stream}/send/{send}', bar, value), R(f'erz/{stream}/send/{send}', bar + 1, REST[stream, send])]


def chop(seed, wild=1, v=.9, bars=4, loch=()):
    """32 slices = 2 bars of a loop; every pass is thrown differently, the one and the snare mostly stay.
    loch = holes: {(bar, step), ...} left silent"""
    g = random.Random(seed)
    out = []
    for t in range(bars):
        b = [16 * (t % 2) + i for i in range(16)]
        if t % 2 or wild > 1:
            for _ in range(wild + t % 2):
                i = g.choice((2, 6, 8, 10, 14))
                q = g.choice((0, 2, 4, 8, 10, 16, 20, 24, 26))
                b[i:i + 2] = [q, q + 1]
        if t == bars - 1 and wild:
            x = g.choice((4, 12, 20))
            b[12:16] = g.choice(([x, x, x + 1, x], [x, x + 1, x, x], [x, x, x, x]))
        out.append(' '.join('~' if (t, i) in loch else str(n) for i, n in enumerate(b)))
    return f'note("<{" ".join("[" + b + "]" for b in out)}>").clip(1).velocity({v})'


def mel(bars, v=.85, clip=None):
    """a melodic pattern from bars of (step, note, length[, velocity])"""
    ns, vs = [], []

    def w(x, k):
        return x if k == 1 else f'{x}@{k}'
    for b in bars:
        n, a, p = [], [], 0
        for e in sorted(b, key=lambda e: e[0]):
            s, t, length = e[:3]
            vv = e[3] if len(e) > 3 else (v if length > 1 else v * .84)
            assert s >= p and s + length <= 16, ('overlap or beyond the bar', b, s)
            if s > p:
                n.append(w('~', s - p))
                a.append(w('0', s - p))
            n.append(w('[' + ','.join(t) + ']' if isinstance(t, tuple) else t, length))
            a.append(w(f'{vv:.2f}', length))
            p = s + length
        if p < 16:
            n.append(w('~', 16 - p))
            a.append(w('0', 16 - p))
        ns.append('[' + ' '.join(n) + ']')
        vs.append('[' + ' '.join(a) + ']')
    assert len(bars) in (1, 2, 4, 8, 16)
    m = f'note("<{" ".join(ns)}>")' + (f'.clip({clip})' if clip else '') + f'.velocity("<{" ".join(vs)}>")'
    BARS[m] = [[(e[0], x, e[2]) for e in b for x in (e[1] if isinstance(e[1], tuple) else (e[1],))] for b in bars]
    return m


def kit(kick=(0, 4, 8, 12), v=.92, *more):
    """drum pattern for stream 1: kick steps (tuple, or list of tuples = one per bar, () = none) plus any s("...") layers"""
    k = kick if isinstance(kick, list) else [kick]
    bars = ' '.join('[' + ' '.join('bd:0' if i in b else '~' for i in range(16)) + ']' for b in k)
    t = [f's("<{bars}>").velocity({v})'] if any(k) else []
    t += list(more)
    m = t[0] if len(t) == 1 else 'stack(' + ', '.join(t) + ')'
    KICKS[m] = [set(b) for b in k]
    return m


def HATS(v=.22):
    return f's("~ oh:1 ~ oh:1 ~ oh:1 ~ oh:1").velocity({v})'


def SHAKER(v=.1):
    return f's("sh:1*16").velocity("{v} {v*.4:.3f} {v*.75:.3f} {v*.4:.3f}")'


def CLAP(v=.32):
    return f's("~ cp:2 ~ cp:2").velocity({v})'


def SNARE(v=.42):
    return f's("~ sd:2 ~ sd:2").velocity({v})'


def RIDE(v=.17):
    return f's("rd:1*4").velocity({v})'


def _data(name):
    """a data file of the user, else the example next to this file"""
    own = os.path.join(config.resolved(config.load())['paths']['data'], name + '.json')
    path = own if os.path.exists(own) else os.path.join(os.path.dirname(os.path.abspath(__file__)), name + '.example.json')
    with open(path) as f:
        return json.load(f)


def machines():
    """{"<place>/<pattern>": {"kick", "drums", "bass", "melody": true|false, "bass_notes": [pitch classes 0..11]}}"""
    return _data('machines')


def voices():
    """{set: {"graph": sampler graph, "phrases": [{"note", "id", "text"}]}}; a loop holds at most 32 beats: 8 phrases a set"""
    s = _data('voices')
    for name, v in s.items():
        assert len(v['phrases']) <= 8, ('more than 8 phrases (32 beats) in voice set', name)
    return s


def M(place, bar, pattern, label=None):
    """the groove machine on a place launches a pattern on the one of this bar (1..16); 0 = stop"""
    assert pattern == 0 or f'{place}/{pattern}' in machines(), ('no such machine pattern', place, pattern)
    return {'ziel': f'maschine/{place}/muster', 'ab_takt': bar, 'nach': pattern, **({'bezeichnung': label} if label else {})}


def ST(place, bar, db, bars=1):
    """open (dB) or close (CLOSED) the strip of a machine, always as a ramp"""
    return R(f'{STRIPS[place]}/fader', bar, db, bars)


def MK(place, unit, knob, bar, value, bars=0, von=None):
    """machine knob (value 0..1). The first move on a knob needs von = where it stands; the chapter must end there."""
    assert 0 <= value <= 1 and (von is None or 0 <= von <= 1)
    move = R(f'maschine/{place}/{unit}/{knob}', bar, value, bars)
    return move if von is None else {**move, 'von': von}


def V(bar, phrases, style='whole', db=0, open_=True, close=True, voice_set=None):
    """a voice on stream 7: one phrase id of a voice set, or a list (a dialogue: one phrase every second bar, from this bar).
    style: whole | chopped | echo. open_: opens the channel a bar before. close: closes it two bars after the last phrase
    (False = the next part closes it). voice_set: default the first set that holds all phrases; one set per chapter."""
    wanted = [phrases] if isinstance(phrases, str) else list(phrases)
    assert style in ('whole', 'chopped', 'echo') and (not open_ or bar >= 2)
    sets = voices()
    voice_set = voice_set or next((k for k, v in sets.items() if set(wanted) <= {x['id'] for x in v['phrases']}), None)
    assert voice_set, ('no voice set holds all of', wanted)
    _USED.add(voice_set)
    moves = [R('erz/7/fader', bar - 1, db, 1)] if open_ else []
    for i, name in enumerate(wanted):
        phrase = next(x for x in sets[voice_set]['phrases'] if x['id'] == name)
        n, at = phrase['note'], bar + 2 * i
        pattern = (f'note("[{n} {n} {n} ~ {n} {n} ~ ~]").velocity("[.9 .75 .85 0 .9 .7 0 0]")' if style == 'chopped'
                   else f'note("<{n}>").velocity(.9)')
        _SPOKEN[pattern] = phrase['text']
        moves.append(S(7, at, pattern, 'Voice: ' + phrase['text'].rstrip('.!?')))
        if close or i < len(wanted) - 1:
            moves.append(S(7, at + 1, 'silence'))
        if style == 'echo':
            moves += W(7, at, -6)
    if close:
        moves.append(R('erz/7/fader', bar + 2 * len(wanted), CLOSED, 1))
    return moves


def halves(part, at=16):
    """lays a part with more than 40 moves as two parts, split after bar `at`: a, b = halves(part4)"""
    def a():
        return [x for x in part() if x['ab_takt'] <= at]

    def b():
        return [{**x, 'ab_takt': x['ab_takt'] - at} for x in part() if x['ab_takt'] > at]
    a.__name__, b.__name__ = part.__name__ + 'a', part.__name__ + 'b'
    return a, b


def check(PARTS, ranges=None, scale=None):
    """offline check of a chapter, PARTS = [(function, bars), ...]; scale = pitch classes (0 = C) a machine bass may use.
    Prints a summary, returns True without errors."""
    U = {3: ('d1', 'a2'), 5: ('c2', 'c5'), 6: ('e2', 'e4'), 9: ('c2', 'c6'), **(ranges or {})}
    st, we = {}, {}
    o, full = 0, 0
    fe, w, without = [], [], []
    patterns, knobs, voice_bars, MA = {}, {}, 0, machines()
    faders = [s + '/fader' for s in STRIPS.values()]
    _USED.clear()
    for f, n in PARTS:
        X = f()
        N = f.__name__

        def e(*x):
            fe.append((N,) + x)
        if len(X) > 40:
            e('more than 40 moves', len(X))
        if len({(x['ziel'], x['ab_takt']) for x in X}) < len(X):
            e('same target twice in one bar', [x for x in {(y['ziel'], y['ab_takt']) for y in X}
                                               if sum((y['ziel'], y['ab_takt']) == x for y in X) > 1])
        for x in X:
            if type(x['ab_takt']) is not int or not 1 <= x['ab_takt'] <= n or x['ab_takt'] + x.get('takte', 0) > n + 1:
                e('outside the part', x['ziel'], x['ab_takt'])
            if x['ziel'] in RESERVED and x['muster'] != 'silence' and x['muster'] not in _SPOKEN:
                e('stream is reserved (stream 7 takes only V(...))', x['ziel'])
            if 'nach' in x and not (x['ziel'].startswith('maschine/') or x['ziel'].endswith(('filter', 'send/1', 'send/2'))
                                    or x['ziel'] in faders + ['erz/7/fader']):
                e('only filter, sends, voice and machine faders', x['ziel'])
            if x['ziel'].endswith('fader') and x.get('nach', CLOSED) > CLOSED and not x.get('takte'):
                e('a strip opens as a ramp', x['ziel'], x['ab_takt'])
        for z in {x['ziel'] for x in X if 'nach' in x and 'takte' in x}:
            q = 0
            for x in sorted((x for x in X if x['ziel'] == z), key=lambda x: x['ab_takt']):
                if x['ab_takt'] < q:
                    e('ramps overlap', z, x['ab_takt'])
                q = x['ab_takt'] + x['takte']
        mx = 0
        for t in range(1, n + 1):
            for x in X:
                if x['ab_takt'] != t:
                    continue
                if 'muster' in x:
                    st[int(x['ziel'].split(':')[1])] = x['muster']
                elif x['ziel'].startswith('maschine/'):
                    z = x['ziel']
                    if z.endswith('/muster'):
                        patterns[int(z.split('/')[1])] = x['nach']
                    else:
                        if z not in knobs:
                            if 'von' not in x:
                                e(t, z, 'first knob move needs von')
                            knobs[z] = [x.get('von'), x['nach']]
                        knobs[z][1] = x['nach']
                elif x['ziel'].endswith('fader'):
                    we[x['ziel']] = x['nach']
                else:
                    we[x['ziel']] = x['nach']
                    z = x['ziel'].split('/')
                    if z[0] == 'erz' and z[2] == 'send' and x['nach'] > REST.get((int(z[1]), int(z[3])), -99):
                        w.append(o + t)
                        if st.get(int(z[1]), 'silence') == 'silence':
                            e(t, x['ziel'], 'throw into silence')
            on = [k for k, m in st.items() if m != 'silence']
            k = KICKS.get(st.get(1), [set()])
            k = k[(o + t - 1) % len(k)]
            running = [(p, MA[f'{p}/{q}']) for p, q in patterns.items() if q]
            things = len(on) + sum(v['drums'] + v['bass'] + v['melody'] for p, v in running)
            mx = max(mx, things)
            if bool(k) + sum(v['kick'] for p, v in running) > 1:
                e(t, 'two kicks at once')
            if sum(v['bass'] for p, v in running) + (st.get(3, 'silence') != 'silence') > 1:
                e(t, 'two basses at once')
            for p, v in running:
                if we.get(STRIPS[p] + '/fader', CLOSED) <= CLOSED:
                    e(t, 'machine runs into a closed strip', p)
                if v['bass'] and (scale is None or not set(v['bass_notes']) <= set(scale)):
                    e(t, 'machine bass outside the key', p, tuple(v['bass_notes']))
            if any(v['kick'] for p, v in running):
                k = {0, 4, 8, 12}
            if st.get(7, 'silence') != 'silence':
                voice_bars += 1
                if voice_bars > 2:
                    e(t, 'voice longer than 2 bars')
                if we.get('erz/7/fader', CLOSED) <= CLOSED:
                    e(t, 'voice into a closed channel')
                for q in (5, 6):
                    lead = BARS.get(st.get(q))
                    if lead and lead[(o + t - 1) % len(lead)]:
                        e(t, 'voice over a leading melody, stream', q)
                if any(v['melody'] for p, v in running):
                    e(t, 'voice over a machine melody')
            else:
                voice_bars = 0
            full += bool(k) and things >= 4
            without += [] if k else [o + t]
            for q, (lo, hi) in U.items():
                b = BARS.get(st.get(q))
                for p, tn, length in (b[(o + t - 1) % len(b)] if b else []):
                    if not midi(lo) <= midi(tn) <= midi(hi):
                        e(t, q, tn, 'out of range', lo, hi)
                    if midi(tn) < midi('c3') and k & set(range(p, p + length)):
                        e(t, q, tn, 'low note on the kick, step', p)
        if mx > 5 and (f is not PARTS[0][0] or patterns or st.get(7)):
            e('more than 5 things at once', mx)
        print(N, n, 'bars', len(X), 'moves, things at once max', mx)
        o += n
    for z, v in we.items():
        r = 0 if z.endswith('filter') else CLOSED if z.endswith('fader') else REST.get((int(z.split('/')[1]), int(z.split('/')[3])))
        if v != r:
            fe.append(('end', z, 'must rest at', r, 'is', v))
    if len(_USED) > 1:
        fe.append(('voice', 'two sets in one chapter', tuple(sorted(_USED))))
    for z, (start, last) in knobs.items():
        if start != last:
            fe.append(('end', z, 'knob not back at', start, 'is', last))
    for p, q in patterns.items():
        if q:
            fe.append(('end', 'machine still running', p))
    for k in _USED:
        print(f'voice set {k}: the programme entry needs "devices": {{"erz/7": "{voices()[k]["graph"]}:{CLOSED}"}}')
    s = []
    for t in without:
        if s and t == s[-1][1] + 1:
            s[-1][1] = t
        else:
            s.append([t, t])
    g = {}
    for x in fe:
        g.setdefault((x[0],) + tuple(y for i, y in enumerate(x[1:]) if not (i == 0 and type(y) is int)), []).append(x[1])
    f1 = [f'{k} bars {v[:6]}{"..." if len(v) > 6 else ""}' for k, v in g.items()]
    print('sum', o, 'bars | full', full * 100 // o, '% | without kick', s, '| throws', len(w), '| errors', f1[:14] or 'none', len(f1))
    return not fe


def probe(PARTS):
    """the studio tries every part; nothing plays"""
    for f, n in PARTS:
        r = studio.call('spur', name='probe-tag', ab='phrase', probe=True, fahrten=f())
        print(f.__name__, n, r.get('ok'), str(r.get('hinweise') or '')[:300] if r.get('ok') else str(r)[:600])


def run(PARTS, scale=None):
    if 'check' in sys.argv:
        ok = check(PARTS, scale=scale)
        if 'probe' not in sys.argv:
            sys.exit(0 if ok else 1)
    if 'probe' in sys.argv:
        probe(PARTS)
    if len(sys.argv) < 2:
        print('usage: python3 <chapter>.py check | probe')
