#!/usr/bin/env node
// test_ereignis.mjs: runs src/16b-ereignis.js with stubbed world parts, without a browser: node tools/test_ereignis.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import path from 'node:path';
const SRC = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src');
class V3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { return this.set(v.x, v.y, v.z); }
}
function welt(extra = {}) {
  let bar = 10; const on = {};
  const ctx = { WELT: 'insel', console, Math, THREE: { Vector3: V3 }, island: { localToWorld: v => { v.y += 1; return v; } },
    STREAM: { bpm: 120, st: { drop: 41, break: 25 }, art: 'lauf', bar: () => bar, on: (n, f) => (on[n] ||= []).push(f) }, ...extra };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(SRC + '/16b-ereignis.js', 'utf8'), ctx);
  return { ctx, E: ctx.EREIGNIS, set bar(b) { bar = b; }, fire: (n, x) => (on[n] || []).forEach(f => f(x)) };
}
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); };
const namen = l => Array.from(l, e => e.name);

test('announced events come back in order, with the place resolved, and leave when over', () => {
  const w = welt();
  w.E.melden({ name: 'a', ort: new V3(1, 2, 3), radius: 4, beginn: 20, ende: 28, wichtigkeit: 3 });
  w.E.melden({ name: 'b', ort: v => v.set(7, 7, 7), beginn: 12, ende: 14, wichtigkeit: 5 });
  const l = w.E.liste(32).filter(e => e.name === 'a' || e.name === 'b');
  assert.deepEqual(namen(l), ['b', 'a']); assert.equal(l[0].ort.x, 7); assert.equal(l[1].ort.z, 3);
  w.bar = 15; assert.ok(!namen(w.E.liste(32)).includes('b'));
  assert.ok(!namen(w.E.liste(2)).includes('a'), 'beyond the horizon');
});
test('drop and break come from the programme; a moved drop leaves no ghost', () => {
  const w = welt(); let l = w.E.liste(64);
  assert.equal(l.find(e => e.name === 'drop').beginn, 41); assert.equal(l.find(e => e.name === 'break').beginn, 25);
  w.ctx.STREAM.st = { drop: 57 }; l = w.E.liste(64);
  assert.deepEqual(namen(l), ['drop']); assert.equal(l[0].beginn, 57);
});
test('a sky creature keeps its end while it is there and goes with it', () => {
  const a = { name: 'drache', pos: new V3(5, 30, -20), age: 10, dur: 40 }, w = welt({ WESEN: { auftritt: a } });
  const e = w.E.liste().find(e => e.name === 'drache');
  assert.equal(e.beginn, 5); assert.equal(e.ende, 25); assert.equal(e.ort.y, 30);   // 120 BPM: 2 s a bar
  a.pos.x = 9; assert.equal(w.E.liste().find(e => e.name === 'drache').ort.x, 9);
  w.ctx.WESEN.auftritt = null; assert.ok(!namen(w.E.liste()).includes('drache'));
});
test('the whale is announced before it comes', () => {
  const w = welt({ HIMMEL: { whale: { on: false, in: 40, pos: new V3() } } });
  const e = w.E.liste(32).find(e => e.name === 'wal'); assert.equal(e.beginn, 30);
});
test('a whale that is there stays announced for the length of its pass', () => {
  const w = welt({ HIMMEL: { whale: { on: true, in: 0, pos: new V3() } } });
  assert.equal(w.E.liste().find(e => e.name === 'wal').ende, 50); w.bar = 30; assert.equal(w.E.liste().find(e => e.name === 'wal').ende, 50);
});
test('a crowd group action is found where its people stand (island coordinates)', () => {
  const leute = [{ x: 2, y: 0, z: 10 }, { x: 4, y: 0, z: 14 }];
  const w = welt({ PUBLIKUM: { liste: () => [{ gruppe: 'wiese', aktion: 'kreis (lauf)' }, { gruppe: 'rand', aktion: '' }], gruppe: () => ({ leute }) } });
  const l = w.E.liste(); const e = l.find(e => e.name === 'publikum:wiese');
  assert.deepEqual([e.ort.x, e.ort.y, e.ort.z], [3, 1, 12]); assert.ok(e.radius >= 2); assert.ok(!namen(l).includes('publikum:rand'));
});
test('a new chapter and a new level of the set are events of 8 bars', () => {
  const w = welt({ UMBAU: { jetzt: 'dachgarten', stufe: 1, sets: {} } });
  w.fire('kapitel'); assert.equal(w.E.liste().find(e => e.name === 'umbau').ende, 18);
  w.E.liste(); w.ctx.UMBAU.stufe = 2; assert.ok(namen(w.E.liste()).includes('stufe'));
});
test('a hero is an event while she dances, not in the break', () => {
  const mesh = { getWorldPosition: v => v.set(0, 1, 13) }, g = { visible: true, parent: null };
  const w = welt({ UMBAU: { jetzt: 'trommeln', stufe: 1, sets: {} }, HELDEN: { stufen: [{ set: 'trommeln', group: g, helden: [{ name: 'juno', mesh }] }, { set: 'dachgarten', group: g, helden: [{ name: 'x', mesh }] }] } });
  const e = w.E.liste().find(e => e.name === 'held:juno'); assert.equal(e.ort.z, 13); assert.ok(e.ende > 12); assert.ok(!namen(w.E.liste()).includes('held:x'));
  w.ctx.STREAM.art = 'break'; assert.ok(!namen(w.E.liste()).includes('held:juno'));
});
console.log(ok, 'tests');
