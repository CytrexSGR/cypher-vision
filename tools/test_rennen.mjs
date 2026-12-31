// The race rules against the real town plan of 16m-maschinen-teile: no machine ever inside a footprint or another wall.
//   node tools/test_rennen.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const stub = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : stub(), apply: stub, construct: stub });
const ctx = vm.createContext({ console, Math, Float32Array, Float64Array, Uint8Array, Int8Array, THREE: stub(), C: stub, V: stub, TAU: Math.PI * 2, rnd: () => 0, WELT: 'test', location: { search: '' } });
ctx.window = ctx;
const teile = fs.readFileSync(new URL('../src/16m-maschinen-teile.js', import.meta.url), 'utf8');
const von = teile.indexOf('  function distrikt('), bis = teile.indexOf('  window.MASCH_TEILE =', von);
vm.runInContext('window.MASCH_TEILE = {};\n' + teile.slice(von, bis) + '\ndistrikt({ part: () => ({ add() {} }), steam: {} });', ctx);
vm.runInContext(fs.readFileSync(new URL('../src/16m-rennen.js', import.meta.url), 'utf8'), ctx);
const plan = ctx.MASCH_TEILE.plan, RL = ctx.RENNLOGIK;
assert.ok(plan.length > 60, 'plan ' + plan.length);
let saat = 11; const zufall = () => (saat = saat * 16807 % 2147483647) / 2147483647;
const R = RL.neu(plan, zufall), p = { x: 0, z: 0 };
console.log('plan', plan.length, 'footprints; free cells', [...R.fest].filter(v => !v).length, 'of', RL.NX * RL.NZ);
assert.ok(R.reihe(1), 'a start line for the drop');
const line = R.fahrer.map(f => [f.i, f.j, f.d]);
assert.equal(new Set(line.map(l => l[2])).size, 1, 'all the same way');
console.log('drop start line', JSON.stringify(line));
let nah = Infinity, samples = 0, leben = 0, tote = 0, wandTreffer = 0, zellen = 0;
for (let t = 1; t < 1001; t++) {
  const ruhig = t % 64 > 48; R.takt(t, ruhig ? 3 : 6, ruhig); tote += R.splitter.splice(0).length;
  for (let s = 0; s < 40; s++) {
    const u = t + s / 40, orte = [];
    for (const f of R.fahrer) if (f.lebt) {
      R.ort(f, u, p); samples++; orte.push([p.x, p.z, f.id]);
      for (const [x0, z0, x1, z1] of plan) nah = Math.min(nah, Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)));
      // no visible wall of anyone else where this machine is
      for (const g of R.fahrer) if (g !== f) for (const w of g.spur) {
        if (w.weg !== undefined) continue; const a = R.anteil(u - w.t0, w.sanft); if (a <= 0 || u - (w.t0 + a) >= RL.LEBEN) continue;
        const dx = w.x1 - w.x0, dz = w.z1 - w.z0, l2 = dx * dx + dz * dz || 1, q = Math.max(0, Math.min(a, ((p.x - w.x0) * dx + (p.z - w.z0) * dz) / l2));
        const alt = (u - (w.t0 + q)) / RL.LEBEN; if (alt < .97 && Math.hypot(w.x0 + dx * q - p.x, w.z0 + dz * q - p.z) < 1.5) wandTreffer++;
      }
    }
    for (let a = 0; a < orte.length; a++) for (let b = a + 1; b < orte.length; b++) if (Math.hypot(orte[a][0] - orte[b][0], orte[a][1] - orte[b][1]) < 1.5) zellen++;
  }
  leben += R.fahrer.filter(f => f.lebt).length;
}
console.log('1000 bars:', tote, 'crashes, mean alive', (leben / 1000).toFixed(2), '| nearest footprint', nah.toFixed(2), '| samples in a wall', wandTreffer, '| machine on machine', zellen, '| samples', samples);
assert.ok(nah >= 2, 'clear of every footprint');
assert.equal(wandTreffer, 0); assert.equal(zellen, 0);
assert.ok(leben / 1000 > 3, 'most of the time most machines drive');
const dauer = leben / Math.max(1, tote); console.log('mean life', dauer.toFixed(1), 'bars'); assert.ok(dauer >= 8 && dauer < 60);
// after a drop the start line fans out: never three of them break up within the first bars
let schlimm = 0, frueh = 0;
for (let v = 0; v < 200; v++) { const Q = RL.neu(plan, zufall); Q.reihe(1); let weg = 0; for (let t = 1; t <= 10; t++) { Q.takt(t, 6, false); weg += Q.splitter.splice(0).length; } frueh += weg; schlimm += weg >= 3; }
console.log('200 drops: crashes in the first 10 bars', (frueh / 200).toFixed(2), 'per drop, three or more in', schlimm);
assert.ok(frueh / 200 < 1.2); assert.equal(schlimm, 0);
// a held way: the machine of the near ride never breaks up, also through a break
let ritte = 0, abbruch = 0, kurz = 0;
const H = RL.neu(plan, zufall); H.reihe(1);
for (let t = 1; t < 2000; t++) {
  H.takt(t, t % 64 > 48 ? 3 : 6, t % 64 > 48); H.splitter.splice(0);
  const f = H.fahrer[0];
  if (t % 40 === 5 && f.lebt && !f.stirbt) { for (const q of H.fahrer) q.plan.length = 0; const seg = H.suche(f, t + 1, 6, 12); if (seg.length < 12) kurz++; H.reserviere(f, t + 1, seg); ritte++;
    for (let s = 1; s <= 10; s++) { H.takt(++t, 6, false); H.splitter.splice(0); if (!f.lebt || f.stirbt) { abbruch++; break; } } }
}
console.log('near rides', ritte, '| broke off', abbruch, '| planned way shorter than 12 bars', kurz);
assert.ok(ritte > 20); assert.equal(abbruch, 0);

// the near ride shows a race: the rival drives two to four cells beside the leader
let paar = 0, takteR = 0, weit = [];
const P = RL.neu(plan, zufall); P.reihe(1);
for (let t = 1; t < 2000; t++) {
  P.takt(t, 6, false); P.splitter.splice(0);
  if (t % 40 !== 5) continue;
  const f = P.fahrer.find(q => q.lebt && !q.stirbt); if (!f) continue;
  const g = P.fahrer.filter(q => q !== f).sort((a, b) => Math.hypot(a.i - f.i, a.j - f.j) - Math.hypot(b.i - f.i, b.j - f.j))[0];
  for (const q of P.fahrer) q.plan.length = 0;
  P.neben(f, g, t + 1); P.halte(f, g, t + 1);
  for (let s = 1; s <= 8; s++) { P.takt(++t, 6, false); P.splitter.splice(0); P.halte(f, g, t + 1);
    assert.ok(f.lebt, 'leader broke up'); const d = Math.hypot(g.i - f.i, g.j - f.j); takteR++; weit.push(d); if (g.lebt && d >= 1.4 && d <= 5) paar++; }
}
weit.sort((a, b) => a - b);
console.log('rival within reach', (paar / takteR).toFixed(2), '| median distance in cells', weit[weit.length >> 1].toFixed(1));
assert.ok(paar / takteR > .8); assert.ok(weit[weit.length >> 1] <= 4);
