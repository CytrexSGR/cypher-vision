// node tools/test_maschinen.mjs: nothing in the machine hall's moving parts goes through anything else (press line, gear train, pistons)
import fs from 'node:fs';
import assert from 'node:assert';
const v3 = () => ({ set() { return this; } });
globalThis.THREE = { Color: class {}, Vector3: class { constructor() { return v3(); } }, MathUtils: { clamp: (x, a, b) => Math.min(b, Math.max(a, x)), smoothstep: (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); } } };
globalThis.window = { UMBAU: {} }; globalThis.updaters = [];
new Function(fs.readFileSync(new URL('../src/16m-maschinen-teile.js', import.meta.url), 'utf8'))();
const M = window.MASCH_TEILE.mech, TAU = Math.PI * 2;

// press: ram underside against every block, blocks against each other, the belt only moves while the ram is clear
let spalt = 1e9, luecke = 1e9, frei = 1e9, last = M.vorschub(0);
for (let i = 0; i < 4000; i++) {
  const f = i / 4000, y = M.unten(f), s = M.vorschub(f);
  const B = Array.from({ length: 4 }, (_, k) => { const h = Math.max(M.H1, Math.min(M.hoehe(k, f), y - M.BAND)), [w, , d] = M.mass(h); return { z: (k - M.DIE + s) * M.TEIL, h, w, d }; });
  for (const b of B) if (Math.abs(b.z) - b.d / 2 < 2.5) spalt = Math.min(spalt, y - (M.BAND + b.h));          // ram plate is 6 x 5
  for (let k = 1; k < 4; k++) luecke = Math.min(luecke, B[k].z - B[k - 1].z - (B[k].d + B[k - 1].d) / 2);
  if (s !== last && s < 1 && s > 0) frei = Math.min(frei, y - (M.BAND + M.H0));
  last = s;
}
console.log('press: ram to block min %s, block to block min %s, ram above raw block while the belt moves %s', spalt.toFixed(4), luecke.toFixed(3), frei.toFixed(2));
assert(spalt > -1e-9 && luecke > 0 && frei > 1);
for (const f of [0, .1, .3, .9]) { const [, , d] = M.mass(M.H1); assert(M.TEIL + d / 2 <= M.VORN + .1, 'the flat block rests on the belt'); }
assert(Math.abs(M.unten(0) - M.BAND - M.H0) < 1e-9, 'contact exactly on the beat');
assert(Math.abs(M.unten(.9999) - M.unten(0)) < .02, 'the cycle closes');

// gears: no outline ever enters its neighbour's, over two tooth pitches of the driver
const seg = (p, q, r, s) => { const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); return o(p, q, r) * o(p, q, s) < 0 && o(r, s, p) * o(r, s, q) < 0; };
let schnitte = 0, nah = 1e9;
const abstand = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
for (let i = 0; i < 400; i++) {
  const W = M.zugWinkel(i / 400 * 2 * TAU / M.ZUG[0].z);
  const P = M.ZUG.map((g, n) => M.zahnProfil(M.MODUL, g.z).map(([x, y]) => [g.x + x * Math.cos(W[n]) - y * Math.sin(W[n]), g.y + x * Math.sin(W[n]) + y * Math.cos(W[n])]));
  for (let n = 1; n < P.length; n++) {
    const A = P[n - 1], B = P[n];
    for (let a = 0; a < A.length; a++) for (let b = 0; b < B.length; b++) if (seg(A[a], A[(a + 1) % A.length], B[b], B[(b + 1) % B.length])) schnitte++;
    for (const p of A) for (let b = 0; b < B.length; b++) nah = Math.min(nah, abstand(p, B[b], B[(b + 1) % B.length]));
  }
}
console.log('gears: %d crossing edges, smallest flank distance %s', schnitte, nah.toFixed(3));
assert(schnitte === 0 && nah < M.MODUL * .5, 'they mesh and never cross');

// pistons (numbers of 16m): collar above the brass rim, rod end inside the sleeve; under the island the rod stays in its sleeve
const src = fs.readFileSync(new URL('../src/16m-maschinen.js', import.meta.url), 'utf8');
assert(src.includes('const y = 5.56 + Math.min(1, pH[i] + .55 * KOLBEN[i]) * 2.6;') && src.includes('3.4, 0, -1.7, 0)') && src.includes('21.5, 0, 1.75, 0)') && src.includes('-14 - e * 6 * run[1] - i % 3 * 2'));
for (const ph of [0, 1]) { const y = 5.56 + ph * 2.6; assert(y - .15 >= 5.375 && y - 3.4 > 2 && y - 3.4 < 5.2); }
for (let i = 0; i < 10; i++) for (const e of [0, 1]) { const y = -14 - e * 6 - i % 3 * 2, top = y + 12.5, fuss = y - 8.5; assert(top >= -13.5 + (i % 3 === 2 ? -2.6 : 0) && top <= -1.5 && fuss < -13.5); }
console.log('pistons: clear');
