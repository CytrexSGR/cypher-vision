#!/usr/bin/env python3
"""Write the signal graphs in graphen/ from one short table: which voice drives which light of a set, and how.

  graphs.py            write graphen/<set>.json
  graphs.py --check    only compare, exit 1 if a file differs (hand edits would be lost by writing)"""
import argparse, json, os, sys

GRAPHEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'graphen')


def graph(welt, wege, extra_nodes=(), extra_edges=()):
    nodes, edges = {}, []
    def node(i, art, **kw):
        nodes.setdefault(i, {'id': i, 'art': art, **kw})
    for voice, how, target, p in wege:
        node(voice, 'stimme', stimme=voice)
        z = 'z_' + target.split('.', 1)[1].replace('.', '_')
        node(z, 'ziel', ziel=target)
        if how == 'keys':
            k = 'keys_' + voice; node(k, 'klaviatur', n=p.get('n', 8), decay=p.get('decay', 1.4))
            edges.extend([(voice + '.trig', k + '.trig'), (voice + '.midi', k + '.ton'), (k + '.feld', z + '.feld')])
        elif how == 'wave':
            k = 'wave_' + voice; node(k, 'welle', n=p.get('n', 8), schlaege=p.get('schlaege', 1.5), breite=p.get('breite', 1.2))
            edges.extend([(voice + '.trig', k + '.trig'), (k + '.feld', z + '.feld')])
        else:
            k = 'env_' + target.split('.', 1)[1].replace('.', '_'); node(k, 'huellkurve', attack=p.get('attack', .03), decay=p.get('decay', .4))
            edges.append((voice + '.trig', k + '.trig'))
            out = k + '.aus'
            if 'bis' in p:
                r = 'range_' + k[4:]; node(r, 'bereich', von=0, bis=p['bis']); edges.append((out, r + '.x')); out = r + '.aus'
            edges.append((out, z + '.x'))
    for n in extra_nodes:
        nodes.setdefault(n['id'], n)
    edges.extend(extra_edges)
    return {'format': 'buehne/1', 'name': welt, 'knoten': list(nodes.values()), 'kanten': [{'von': a, 'nach': b} for a, b in edges]}

GRAPHS = [
    graph('dachgarten', [
        ('synth', 'keys', 'dachgarten.lanterns', {}),
        ('bass', 'wave', 'dachgarten.blossoms', {'n': 6, 'schlaege': 1}),
        ('kick', 'env', 'dachgarten.strings', {'decay': .45}),
        ('hat', 'env', 'dachgarten.fireflies', {'attack': .08, 'decay': .9, 'bis': .9})],
        [{'id': 'sections', 'art': 'abschnitt'}, {'id': 'calm', 'art': 'glaetten', 'zeit': 1.5}, {'id': 'z_calm', 'art': 'ziel', 'ziel': 'dachgarten.calm'}],
        [('sections.break', 'calm.x'), ('calm.aus', 'z_calm.x')]),
    graph('trommeln', [
        ('kick', 'env', 'trommeln.skins', {'decay': .4}),
        ('snare', 'env', 'trommeln.sparks', {'attack': 0, 'decay': .8}),
        ('synth', 'keys', 'trommeln.mushrooms', {}),
        ('bass', 'wave', 'trommeln.crystals', {'schlaege': 1.5}),
        ('hat', 'env', 'trommeln.fireflies', {'attack': .08, 'decay': .9, 'bis': .9})]),
    graph('flut', [
        ('synth', 'keys', 'flut.jellies', {'decay': 1.6}),
        ('bass', 'wave', 'flut.corals', {'schlaege': 1.5}),
        ('kick', 'env', 'flut.kelp', {'decay': .5}),
        ('hat', 'env', 'flut.plankton', {'attack': .08, 'decay': .9, 'bis': .8})]),
    graph('maschinen', [
        ('bass', 'wave', 'maschinen.pistons', {'n': 16, 'schlaege': 1, 'breite': 1.6}),
        ('kick', 'env', 'maschinen.furnace', {'decay': .45}),
        ('snare', 'env', 'maschinen.valves', {'attack': 0, 'decay': .3})] +
        [(v, 'env', 'maschinen.gauge.' + v, {'attack': .05, 'decay': .6}) for v in ('kick', 'snare', 'hat', 'bass', 'synth', 'box')]),
    graph('club', [
        ('synth', 'keys', 'club.ceiling', {'decay': 1.0}),
        ('bass', 'wave', 'club.backwall', {'n': 6, 'schlaege': 1}),
        ('kick', 'env', 'club.pillars', {'decay': .35, 'bis': .7}),
        ('snare', 'env', 'club.truss', {'decay': .4})]),
]
def text(g):
    return '{\n  "format": "%s",\n  "name": "%s",\n  "knoten": [\n    %s\n  ],\n  "kanten": [\n    %s\n  ]\n}\n' % (
        g['format'], g['name'], ',\n    '.join(json.dumps(n) for n in g['knoten']), ',\n    '.join(json.dumps(e) for e in g['kanten']))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--out', default=GRAPHEN)
    p.add_argument('--check', action='store_true')
    a = p.parse_args()
    differ = []
    for g in GRAPHS:
        path = os.path.join(a.out, g['name'] + '.json')
        if a.check:
            if not os.path.isfile(path) or open(path).read() != text(g):
                differ.append(g['name'])
        else:
            os.makedirs(a.out, exist_ok=True)
            with open(path, 'w') as f:
                f.write(text(g))
        print(g['name'], len(g['knoten']), 'nodes', len(g['kanten']), 'edges')
    if differ:
        sys.exit('differs from the table: ' + ', '.join(differ))


if __name__ == '__main__':
    main()
