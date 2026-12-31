#!/usr/bin/env node
// test_griffe.mjs: the logic of src/16g-griffe.js (values on the bar clock, the two places) without a browser: node tools/test_griffe.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import path from 'node:path';
const SRC = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src');
const ctx = { Math, console }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(SRC + '/16g-griffe.js', 'utf8'), ctx);
const L = ctx.GRIFFE_LOGIK;
const g = o => ({ id: 1, label: 'LOG DRUM', knob: 'CUTOFF', art: 'knob', von: .2, nach: .8, ab_takt: 10, takte: 4, form: 'up', zurueck_takt: 18, ...o });
let ok = 0; const test = (name, f) => { f(); ok++; console.log('ok', name); };
const nah = (a, b) => assert.ok(Math.abs(a - b) < .02, `${a} != ${b}`);

test('up: from von to nach over takte, held, back at zurueck_takt', () => {
  nah(L.wert(g(), 9), .2); nah(L.wert(g(), 12), .5); nah(L.wert(g(), 14), .8); nah(L.wert(g(), 17.9), .8); nah(L.wert(g(), 19), .2);
});
test('down runs the other way, updown returns by itself, hold turns quickly and stays', () => {
  nah(L.wert(g({ form: 'down', von: .9, nach: .1 }), 12), .5);
  nah(L.wert(g({ form: 'updown' }), 12), .8); nah(L.wert(g({ form: 'updown' }), 14), .2);
  nah(L.wert(g({ form: 'hold' }), 10.5), .8); nah(L.wert(g({ form: 'hold' }), 17), .8);
});
test('no value ever jumps', () => {
  for (const form of ['up', 'down', 'updown', 'hold']) { let v = L.wert(g({ form }), 9); for (let b = 9; b < 22; b += .01) { const w = L.wert(g({ form }), b); assert.ok(Math.abs(w - v) < .05, form + ' at ' + b); v = w; } }
});
const lauf = (T, list, von, bis, f) => { for (let b = von; b < bis; b += .02) f(T.schritt(list, b), b); };
test('rises one bar ahead, folds one bar after the end, gone afterwards', () => {
  const T = L.tafel(); let first = null, last = null;
  lauf(T, [g()], 5, 25, (s, b) => { if (s.some(x => x && x.auf > 0)) { first ??= b; last = b; } });
  nah(first, 9.02); assert.ok(last > 19.2 && last < 19.8, 'last ' + last);        // end = zurueck_takt 18 (+ its ramp)
});
test('at most two at once, the third waits; opacity never jumps, also when the file empties or changes', () => {
  const T = L.tafel(), list = [g({ id: 1 }), g({ id: 2, ab_takt: 11 }), g({ id: 3, ab_takt: 12 })]; const seen = new Set(), vor = [0, 0];
  lauf(T, list, 5, 16, (s, b) => { assert.ok(s.length === 2); s.forEach((x, i) => { if (x) seen.add(x.g.id); assert.ok(Math.abs((x?.auf || 0) - vor[i]) < .12, 'jump at ' + b); vor[i] = x?.auf || 0; }); });
  assert.deepEqual([...seen], [1, 2]);
  lauf(T, [], 16, 18, (s, b) => s.forEach((x, i) => { assert.ok(Math.abs((x?.auf || 0) - vor[i]) < .12, 'jump at ' + b); vor[i] = x?.auf || 0; }));
  assert.deepEqual(vor, [0, 0]);
});
test('a late arrival (page reload) rises softly; an old or broken entry never shows', () => {
  const T = L.tafel(); assert.equal(T.schritt([g()], 12)[0].auf, 0); assert.ok(T.schritt([g()], 12.6)[0].auf > .9);
  const U = L.tafel(); assert.deepEqual(Array.from(U.schritt([g(), null, { id: 9 }], 40)), [null, null]);
});
test('the line for the HUD names the newest gesture', () => {
  const T = L.tafel(), list = [g(), g({ id: 2, label: 'DELAY', knob: 'THROW', ab_takt: 11 })];
  lauf(T, list, 9, 12, () => {}); assert.equal(T.zeile(12), 'HANDS ON: DELAY THROW'); lauf(T, list, 12, 30, () => {}); assert.equal(T.zeile(30), '');
});
console.log(ok, 'tests passed');
