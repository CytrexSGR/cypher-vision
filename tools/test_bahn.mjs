// node tools/test_bahn.mjs: the groove boxes in the note score (16v-noten): rows, order, pattern change on a bar line, swing, mute, outage, row limit; and no invented beat in 16m-rennen
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const src = fs.readFileSync(new URL('../src/16v-noten.js', import.meta.url), 'utf8');
const bis = src.indexOf('// ================================================================ tools for the visuals');
let beat = 64, antwort = [], status = 200, muster = [];
const NAMEN = { bd: 'kick', hh: 'hat', oh: 'open hat', lt: 'low tom' };
const ctx = vm.createContext({ console, URLSearchParams, location: { search: '' }, updaters: [], setInterval: () => 0,
  fetch: async () => { if (status === 0) throw new Error('down'); return { ok: status === 200, json: async () => JSON.parse(JSON.stringify(antwort)) }; },
  THREE: { Color: class { offsetHSL() { return this; } getHexString() { return 'ffffff'; } } } });
ctx.window = ctx;
ctx.STREAM = { st: { an: [] }, beat: () => beat, bpm: 140 };
ctx.LIVECODE = { get muster() { return muster; }, stimmen: () => [], farbe: {}, name: n => NAMEN[n] || n, klang: () => 'synth', aktiv: () => [], karte: null };
vm.runInContext(src.slice(0, bis) + '}', ctx);
const N = ctx.NOTEN, sc = N.score;
const lauf = (muster, ab, bis, laenge, n, extra = {}) => ({ muster, ab, bis, laenge, by_beat: 0, einlauf: 0, schleife: [0], passe: [{ n }], ...extra });
const spur = (platz, nr, rolle, ...laeufe) => ({ platz, spur: nr, rolle, fill: 0, swing: 58, laeufe });
const vier = d => [0, 1, 2, 3].map(b => [b, .1, 1, d]);
const holen = async () => { await N.holen(); N.tick(); };
const zeilen = () => Array.from(sc.rows, r => r.label);
const ons = (label, a = -1e9, b = 1e9) => { const i = zeilen().indexOf(label); return Array.from({ length: sc.n }, (_, k) => k).filter(k => sc.row[k] === i && sc.on[k] >= a && sc.on[k] < b).map(k => +sc.on[k].toFixed(3)); };

// rows: drums first per drum name, then the bass with its pitch
antwort = [spur(1, 2, 'bass', lauf(3, 64, null, 4, [[.5, .5, .8, 33]])), spur(1, 1, 'drums', lauf(3, 64, null, 4, [...vier('bd'), [.54, .06, .5, 'hh'], [3.5, .2, 1, 'lt']])), spur(8, 1, 'tom', lauf(1, 64, null, 2, [[1, .5, 1, 'tom']]))];
await holen();
assert.deepEqual(zeilen(), ['kick', 'hat', 'low tom', 'tom', 'bass']);
assert.equal(sc.pit[[...Array(sc.n).keys()].find(k => sc.rows[sc.row[k]].label === 'bass')], 33);
assert.deepEqual(ons('kick', 64, 68), [64, 65, 66, 67]);
assert.deepEqual(ons('tom', 64, 68), [65, 67]);
// swing: the swung beat of the studio is kept, not shifted a second time
assert.deepEqual(ons('hat', 64, 72), [64.54, 68.54]);

// a pattern change on the bar line: announced ahead, the old one up to the line, the new one from it
antwort = [spur(1, 1, 'drums', lauf(3, 64, 72, 4, vier('bd'), { passe: [{ n: vier('bd'), l: [[0, .1, 1, 'bd'], [3.75, .1, 1, 'bd']] }] }), lauf(4, 72, null, 8, [[0, .1, 1, 'bd'], [.5, .1, 1, 'bd']]))];
await holen();
assert.deepEqual(ons('kick', 68, 76), [68, 71.75, 72, 72.5], 'the last pass before the change plays its own list');
// after the change the studio only reports the new pattern: what was played before stays
beat = 73; antwort = [spur(1, 1, 'drums', lauf(4, 72, null, 8, [[0, .1, 1, 'bd'], [.5, .1, 1, 'bd']]))];
await holen();
assert.deepEqual(ons('kick', 68, 76), [68, 71.75, 72, 72.5]);
// passes: the first after the launch, then the loop; by song position for a living pattern
beat = 64;
antwort = [spur(1, 1, 'drums', lauf(5, 64, null, 4, [], { einlauf: 0, schleife: [1, 2], passe: [{ n: [[0, .1, 1, 'bd']] }, { n: [[1, .1, 1, 'bd']] }, { n: [[2, .1, 1, 'bd']] }] }))];
N.leeren(); await holen();
assert.deepEqual(ons('kick', 64, 80), [64, 69, 74, 77]);
antwort[0].laeufe[0].by_beat = 1; N.leeren(); await holen();                                // floor(64 / 4) = 16, even -> list 0 of the loop
assert.deepEqual(ons('kick', 64, 80), [65, 70, 73, 78]);

// muted box: the server leaves it out, its row goes at once
antwort = [spur(1, 1, 'drums', lauf(3, 64, null, 4, vier('bd'))), spur(8, 1, 'tom', lauf(1, 64, null, 2, [[1, .5, 1, 'tom']]))]; N.leeren(); await holen();
antwort = antwort.slice(0, 1); await holen();
assert.deepEqual(zeilen(), ['kick']);
// outage: a failing read keeps the last answer for a moment; a server without the path (404) means no machine rows, no error
status = 0; await holen(); assert.deepEqual(ons('kick', 64, 68), [64, 65, 66, 67]);
status = 404; await holen(); assert.equal(sc.n, 0); assert.deepEqual(zeilen(), []);
status = 200;

// more than 14 rows: hats merge, kick and bass stay
const viel = ['bd', 'sd', 'cp', 'rim', 'hh', 'oh', 'rd', 'cr', 'lt', 'mt', 'ht', 'tom', 'perc', 'sh'];
antwort = [spur(1, 1, 'drums', lauf(3, 64, null, 4, viel.map((d, i) => [i / 8, .1, 1, d]))), spur(1, 2, 'bass', lauf(3, 64, null, 4, [[.5, .5, .8, 33]]))];
N.leeren(); await holen();
assert.equal(sc.rows.length, 14); assert.equal(zeilen()[0], 'kick'); assert.ok(zeilen().includes('bass')); assert.ok(zeilen().includes('hats'));
assert.equal(ons('hats', 64, 68).length, 2);

// rows for the race: the real kick and bass of the boxes
antwort = [spur(1, 1, 'drums', lauf(3, 64, null, 4, [[0, .1, 1, 'bd'], [1.5, .1, 1, 'bd']]))]; N.leeren(); await holen();
assert.equal(JSON.stringify(N.zeilenMaschinen(16)), JSON.stringify([{ name: 'bd', raster: 'x.....x.........' }]));

// 16m-rennen: no invented four on the floor
const r = fs.readFileSync(new URL('../src/16m-rennen.js', import.meta.url), 'utf8'), a = r.indexOf('  let reihen = null'), e = r.indexOf('  const M = new THREE.Matrix4()', a);
const lage = (stimmen, masch) => { const env = [0, 0, 0, 0], c = vm.createContext({ Math, performance, env, window: { RENNEN: {}, LIVECODE: { stimmen: () => stimmen }, NOTEN: masch && { zeilenMaschinen: () => masch } } });
  vm.runInContext(r.slice(a, e) + '\nfor (let s = 0; s < 16; s++) noten(5 + s / 16);', c); return env; };
assert.deepEqual(lage([], []), [0, 0, 0, 0], 'nothing known, nothing lights');
assert.deepEqual(lage(undefined, undefined), [0, 0, 0, 0]);
assert.deepEqual(lage([], [{ name: 'bd', raster: 'x...............' }]), [1, 0, 0, 0]);
assert.deepEqual(lage([{ name: 'hh', raster: 'x...............' }], [{ name: 'bass', raster: '..x.............' }]), [0, 1, 1, 0]);
console.log('note highway with the groove boxes: ok');
