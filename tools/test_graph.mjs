#!/usr/bin/env node
// test_graph.mjs: runs src/16g-graph.js (with the mini-notation reader of 16u-livecode) without a browser: node tools/test_graph.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import path from 'node:path';
const SRC = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src');
function welt({ muster = [], bpm = 120 } = {}) {
  let beat = 0; const updaters = [], graphen = {}, timer = [];
  const ctx = { updaters, console: { warn() {}, error() {}, log() {} }, performance, URLSearchParams, Math, location: { search: '?stream=1' }, WELT: 'insel',
    setInterval: f => timer.push(f), setTimeout: () => {}, fetch: async u => ({ ok: true, text: async () => graphen[u] ?? 'null', json: async () => ({ kanaele: {} }) }),
    STREAM: { st: { an: [1, 2, 3, 5, 6], kapitel: { tonart: 'E dorian', welt: 'insel:probe' } }, energie: .5, art: 'lauf', bpm, beat: () => beat, bar: () => beat / 4 + 1, toDrop: () => Infinity } };
  ctx.window = ctx; ctx.LIVECODE = { muster };
  vm.createContext(ctx);
  const lc = fs.readFileSync(SRC + '/16u-livecode.js', 'utf8');   // only the reader of the mini-notation, taken from the real part
  const von = lc.indexOf('const blaetter'), bis = lc.indexOf('// ---- the text as lines');
  vm.runInContext('{' + lc.slice(von, bis) + 'window.LIVECODE.aktiv = aktiv; }', ctx);
  vm.runInContext(fs.readFileSync(SRC + '/16g-graph.js', 'utf8'), ctx);
  const w = { ctx, G: ctx.GRAPH, set beat(b) { beat = b; }, get beat() { return beat; },
    lauf(sek, fps = 60, je) { for (let i = 0; i < Math.round(sek * fps); i++) { beat += bpm / 60 / fps; for (const f of updaters) f(beat * 60 / bpm, 1 / fps); je?.(beat); } } };
  return w;
}
const g = (knoten, kanten) => ({ format: 'buehne/1', name: 't', knoten, kanten: kanten.map(([von, nach]) => ({ von, nach })) });
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); };

test('note times with swing and velocity match the studio evaluation', () => {
  const w = welt();   // oracle: djk/generator/muster_schritte.mjs on the same texts (beats from the bar line)
  const sh = w.G.noten([{ strom: 1, text: 's("sh*16").swingBy(0.14,8)' }], 0).hat;
  assert.deepEqual(Array.from(sh, e => +e.beat.toFixed(3)).slice(0, 5), [0, .285, .5, .785, 1]);
  const n = w.G.noten([{ strom: 3, text: 'note("c2 [e2 g2] ~@2 a2").velocity("0.3 0.9").swingBy(0.14,8)' }], 0).bass;
  assert.deepEqual(Array.from(n, e => [+e.beat.toFixed(3), e.midi, e.vel]), [[0, 36, .3], [.835, 40, .3], [1.2, 43, .3], [3.2, 45, .9]]);
});
test('a stack: each drum keeps its own velocity, a chord is one note, numbers are the groove box', () => {
  const w = welt();
  const v = w.G.noten([{ strom: 1, text: 'stack(s("<[bd:0 ~ bd:0 ~]>").velocity(0.95), s("[~ sd]").velocity("0 0.4"))' },
    { strom: 5, text: 'note("<[~ [g3,b3,d4]]>").velocity(0.5)' }, { strom: 2, text: 'note("0 1 2 3")' }], 0);
  assert.equal(v.kick.length, 2); assert.equal(v.snare.length, 1); assert.equal(v.snare[0].vel, .4);
  assert.equal(v.chord.length, 1); assert.equal(v.synth.length, 1); assert.equal(v.chord[0].midi, 62); assert.equal(v.box.length, 4);
});
test('a target moves within 30 ms of the note and rests without a graph', () => {
  const w = welt({ muster: [{ strom: 1, text: 's("bd*4").velocity(0.9)' }] }); let v = -1;
  w.G.ziel('t.a', { min: 0, max: 1, ruhe: .2, art: 'bewegung', setze: x => { v = x; } });
  w.lauf(1); assert.equal(v, .2);
  w.G.lade(g([{ id: 'k', art: 'stimme', stimme: 'kick' }, { id: 'h', art: 'huellkurve', attack: .01, decay: .2 }, { id: 'z', art: 'ziel', ziel: 't.a' }], [['k.trig', 'h.trig'], ['h.aus', 'z.x']]));
  w.lauf(4);
  const err = []; let prev = v;
  w.lauf(4, 60, b => { if (v - prev > .2) err.push((b - Math.round(b)) * 500); prev = v; });   // 120 BPM: 500 ms per beat
  assert.ok(err.length >= 7, 'rises ' + err.length); assert.ok(err.every(e => Math.abs(e) < 30), err.join(' '));
});
test('light targets cannot flicker: full swings stay under 3 per second', () => {
  const w = welt({ muster: [{ strom: 1, text: 's("hh*32")' }] }); const werte = [];
  w.G.ziel('t.l', { min: 0, max: 1, ruhe: 0, art: 'licht', setze: x => werte.push(x) });
  w.G.lade(g([{ id: 'k', art: 'stimme', stimme: 'hat' }, { id: 'h', art: 'huellkurve', attack: 0, decay: .02 }, { id: 'z', art: 'ziel', ziel: 't.l' }], [['k.trig', 'h.trig'], ['h.aus', 'z.x']]));
  w.lauf(5);
  for (let i = 1; i < werte.length; i++) assert.ok(werte[i] - werte[i - 1] <= 8 / 60 + 1e-9 && werte[i - 1] - werte[i] <= 2.5 / 60 + 1e-9);
});
test('rewiring fades, a broken graph leaves the old one, a failing target only silences itself', () => {
  const w = welt(); let a = 0, b = 0;
  w.G.ziel('t.a', { min: 0, max: 10, ruhe: 1, setze: x => { a = x; } });
  w.G.ziel('t.b', { min: 0, max: 1, ruhe: 0, setze: () => { b++; throw new Error('boom'); } });
  const k = wert => g([{ id: 'c', art: 'konst', wert }, { id: 'z', art: 'ziel', ziel: 't.a' }, { id: 'y', art: 'ziel', ziel: 't.b' }], [['c.aus', 'z.x'], ['c.aus', 'y.x']]);
  w.G.lade(k(1)); w.lauf(4); assert.ok(Math.abs(a - 10) < .01); assert.equal(b, 1);
  w.G.lade(k(0)); w.lauf(.5); assert.ok(a > 2 && a < 9.9, 'mid fade ' + a); w.lauf(3); assert.ok(a < .01);
  assert.equal(w.G.lade(g([{ id: 'q', art: 'nonsense' }], [])), false); w.lauf(1); assert.ok(a < .01);
  assert.equal(w.G.lade(g([{ id: 'p', art: 'glaetten' }, { id: 'q', art: 'glaetten' }], [['p.aus', 'q.x'], ['q.aus', 'p.x']])), false);
  w.G.lade(null); w.lauf(4); assert.equal(a, 1);
});
test('keyboard and wave fill slots; divider, lead, random are repeatable', () => {
  const muster = [{ strom: 6, text: 'note("e3 f#3 g3 a3").velocity(0.7)' }];
  const run = () => { const w = welt({ muster }); const s = [0, 0, 0, 0, 0, 0, 0, 0], z = [], vor = [];
    w.G.ziel('t.k', { min: 0, max: 1, ruhe: 0, stellen: 8, setze: (x, i) => { s[i] = Math.max(s[i], x); } });
    w.G.ziel('t.z', { min: 0, max: 1, ruhe: 0, setze: x => z.push(+x.toFixed(3)) });
    w.G.ziel('t.v', { min: 0, max: 1, ruhe: 0, setze: x => vor.push(x) });
    w.G.lade(g([{ id: 'm', art: 'stimme', stimme: 'synth' }, { id: 'k', art: 'klaviatur', n: 8 }, { id: 't', art: 'teiler', n: 2 }, { id: 'r', art: 'zufall' }, { id: 'v', art: 'vorlauf', stimme: 'synth', schlaege: .5 },
      { id: 'a', art: 'ziel', ziel: 't.k' }, { id: 'b', art: 'ziel', ziel: 't.z' }, { id: 'c', art: 'ziel', ziel: 't.v' }],
      [['m.trig', 'k.trig'], ['m.midi', 'k.ton'], ['k.feld', 'a.feld'], ['m.trig', 't.trig'], ['t.trig', 'r.trig'], ['r.aus', 'b.x'], ['v.aus', 'c.x']]));
    w.lauf(6); return { s, z, vor }; };
  const x = run(), y = run();
  assert.equal(x.s.map(v => v > .5 ? 1 : 0).join(''), '00001111', 'e f# g a in E dorian are four neighbouring keys (octave 3 starts at key 4 of 8)');
  assert.deepEqual(x.z.slice(200), y.z.slice(200)); assert.ok(new Set(x.z).size > 3); assert.ok(x.vor.some(v => v > .3 && v < .7));
});
test('60 nodes cost under 0.3 ms per frame', () => {
  const w = welt({ muster: [{ strom: 1, text: 's("bd*4 hh*16")' }] }); const kn = [{ id: 'k', art: 'stimme', stimme: 'kick' }], ka = [];
  for (let i = 0; i < 29; i++) { w.G.ziel('p.' + i, { min: 0, max: 1, ruhe: 0, art: 'licht', setze() {} }); kn.push({ id: 'h' + i, art: 'huellkurve', decay: .3 }, { id: 'z' + i, art: 'ziel', ziel: 'p.' + i }); ka.push(['k.trig', `h${i}.trig`], [`h${i}.aus`, `z${i}.x`]); }
  w.G.lade(g(kn, ka)); w.lauf(2); const a = performance.now(); w.lauf(20); const ms = (performance.now() - a) / 1200; console.log('   ', ms.toFixed(4), 'ms per frame'); assert.ok(ms < .3);
});

test('every shipped graph compiles and only drives targets a part registers', () => {
  const parts = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');
  const names = new Set([...parts.matchAll(/GRAPH\?\.ziel\('([a-z]+\.[a-z.]*[a-z])'/g)].map(m => m[1]));
  for (const s of ['kick', 'snare', 'hat', 'bass', 'synth', 'box']) names.add('maschinen.gauge.' + s);
  const dir = path.join(SRC, '..', 'graphen'), files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
  assert.equal(files.length, 5);
  for (const f of files) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), { G } = welt();
    assert.equal(G.lade(j), true, f + ': ' + G.fehler);
    for (const n of j.knoten) if (n.art === 'ziel') assert.ok(names.has(n.ziel), f + ': unknown target ' + n.ziel);
  }
});

test('the view names sources and targets, sends light along the wires, and never shows beside the code panel', () => {
  const w = welt({ muster: [{ strom: 1, text: 's("bd*4")', ab_beat: 0 }] }), c = w.ctx, texte = [], punkte = [];
  const stift = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'fillText' ? s => texte.push(s) : k === 'arc' ? (...a) => punkte.push(a) : k === 'measureText' ? s => ({ width: s.length * 10 }) : () => {} });
  const flaeche = () => ({ width: 0, height: 0, style: {}, getContext: () => stift });
  let cv; c.document = { createElement: () => (cv = flaeche()), getElementById: () => null, body: { append() {} } };
  c.location.search = '?stream=1&graph=1';
  c.GRAPH.ziel('probe.blossoms', { art: 'licht', name: 'Blossoms', setze() {} });
  c.GRAPH.lade(g([{ id: 'kick', art: 'stimme', stimme: 'kick' }, { id: 'env', art: 'huellkurve' }, { id: 'z', art: 'ziel', ziel: 'probe.blossoms' }], [['kick.trig', 'env.trig'], ['env.aus', 'z.x']]));
  vm.runInContext(fs.readFileSync(SRC + '/16g-graph-ansicht.js', 'utf8'), c);
  w.lauf(1.2);
  for (const t of ['The notes move this world', 'Kick', 'envelope', 'Blossoms']) assert.ok(texte.includes(t), 'missing ' + t + ' in ' + [...new Set(texte)]);
  assert.ok(punkte.length > 0, 'light dots'); assert.equal(cv.style.display, ''); assert.equal(cv.style.opacity, 1);
  c.LIVECODE.an = true; w.lauf(.1); assert.equal(cv.style.display, 'none', 'gone at once when the code panel comes');
});

console.log(ok + ' tests passed');
