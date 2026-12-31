// Cypher Vision · 16m-rennen (classic script, after 16m-maschinen): light machines race through the streets between the halls,
// deep under the island. Set "maschinen" only. Own design: long low one-track boilers in brass and dark steel, ember in the hubs.
// The rules live in window.RENNLOGIK (no three.js, checked by tools/test_rennen.mjs): a grid of cells; every bar each machine
// takes one straight run of free cells and reserves it, so it can only turn at a right angle on the one of a bar.
//   window.RENNEN = { aktiv, fuehrer(), oben(u, k, p, l), nah(p, l), gruppe }
window.RENNLOGIK = (() => {
  const Z = 4, X0 = -128, Z0 = -56, NX = 64, NZ = 32, RAND = 1.6, LEBEN = 3;      // cell size, area, clearance, bars a wall lasts
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], N = 4;
  const mitteX = i => X0 + (i + .5) * Z, mitteZ = j => Z0 + (j + .5) * Z;
  function neu(plan, zufall = Math.random) {
    const fest = new Uint8Array(NX * NZ), bis = new Float64Array(NX * NZ), wem = new Int8Array(NX * NZ).fill(-1);
    for (const [x0, z0, x1, z1] of plan) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++)
      if (mitteX(i) + Z / 2 > x0 - RAND && mitteX(i) - Z / 2 < x1 + RAND && mitteZ(j) + Z / 2 > z0 - RAND && mitteZ(j) - Z / 2 < z1 + RAND) fest[i + NX * j] = 1;
    const frei = (i, j, t) => i >= 0 && j >= 0 && i < NX && j < NZ && !fest[i + NX * j] && bis[i + NX * j] <= t;
    const lauf = (i, j, d, t, n) => { let k = 0; while (k < n && frei(i + DIR[d][0] * (k + 1), j + DIR[d][1] * (k + 1), t)) k++; return k; };
    const fahrer = Array.from({ length: N }, (_, id) => ({ id, lebt: false, i: 0, j: 0, d: 0, von: null, t0: 0, n: 0, sanft: false, zurueck: 0, seit: 0, stirbt: false, spur: [], plan: [] }));
    let faecher = 0;                                                           // after a drop the start line fans out until this bar
    const splitter = [];                                                       // crashes: { id, x, z, t }
    const belege = (f, i, j, t) => { bis[i + NX * j] = t + LEBEN; wem[i + NX * j] = f.id; };
    function setze(f, i, j, d, t) { Object.assign(f, { lebt: true, i, j, d, von: [i, j], t0: t, n: 0, seit: t, stirbt: false }); f.spur.length = 0; f.plan.length = 0; belege(f, i, j, t); }
    // a free cell with a long way ahead
    function start(f, t, weit) {
      let best = null;
      for (let v = 0; v < 160; v++) { const i = Math.floor(zufall() * NX), j = Math.floor(zufall() * NZ), d = Math.floor(zufall() * 4); if (!frei(i, j, t)) continue;
        const w = lauf(i, j, d, t, weit) - Math.hypot(mitteX(i), mitteZ(j) - 10) / 60; if (!best || w > best[0]) best = [w, i, j, d]; }
      if (best && best[0] > 0) setze(f, best[1], best[2], best[3], t);
    }
    // the drop: all side by side, the same way, on the widest free front near the middle
    function reihe(t) {
      bis.fill(0); let best = null;
      for (let d = 0; d < 4; d++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const [dx, dz] = DIR[d], ps = []; let w = 0;
        for (let q = 0; q < NZ && ps.length < N; q++) { const a = i - dz * q, b = j + dx * q, prev = ps[ps.length - 1];
          if (prev && Math.abs(a - prev[0]) + Math.abs(b - prev[1]) < 2) continue;                  // one cell of air between them
          if (frei(a, b, t)) { const l = lauf(a, b, d, t, 8); if (l >= 3) { ps.push([a, b]); w += l; } } }
        if (ps.length < N) continue;
        const gross = Math.abs(ps[N - 1][0] - i) + Math.abs(ps[N - 1][1] - j);
        w -= gross * 1.5 + Math.hypot(mitteX(i), mitteZ(j) - 10) / 16;
        if (!best || w > best[0]) best = [w, d, ps];
      }
      if (best) { fahrer.forEach((f, n) => setze(f, best[2][n][0], best[2][n][1], best[1], t)); faecher = t + 6; }
      return !!best;
    }
    // how close this run passes to walls of the others (a near miss is worth watching)
    function knapp(f, i, j, d, n, t) { let k = 0;
      for (let s = 1; s <= n; s++) { const a = i + DIR[d][0] * s, b = j + DIR[d][1] * s;
        for (const [dx, dz] of DIR) { const c = a + dx, e = b + dz; if (c >= 0 && e >= 0 && c < NX && e < NZ && bis[c + NX * e] > t && wem[c + NX * e] !== f.id) k++; } }
      return k; }
    // how good is it to stand at (i, j) heading d, looking `tief` bars further
    function aussicht(i, j, d, t, n, tief) { let best = 0, offen = 0;
      for (const e of [d, (d + 1) & 3, (d + 3) & 3]) { const l = lauf(i, j, e, t, n); if (l === n) offen++;
        const w = l + (l === n && tief > 1 ? aussicht(i + DIR[e][0] * n, j + DIR[e][1] * n, e, t + 1, n, tief - 1) : 0); best = Math.max(best, w); }
      return best + offen; }
    // a way of `bars` bars ahead for one machine, from where its run of this bar ends (beam search, never across itself).
    // kosten(i, j, k) rates the place reached after the k-th bar, smaller is better
    function suche(f, t, n, bars, kosten) {
      let beam = [{ i: f.i, j: f.j, d: f.d, w: 0, seg: [], eigen: new Set() }], fertig = beam[0];
      for (let k = 0; k < bars && beam.length; k++) {
        const next = [];
        for (const a of beam) for (const d of [a.d, (a.d + 1) & 3, (a.d + 3) & 3]) {
          let l = 0; while (l < n) { const i = a.i + DIR[d][0] * (l + 1), j = a.j + DIR[d][1] * (l + 1); if (!frei(i, j, t + k) || a.eigen.has(i + NX * j)) break; l++; }
          if (!l) continue;
          const eigen = new Set(a.eigen), i = a.i + DIR[d][0] * l, j = a.j + DIR[d][1] * l; for (let q = 1; q <= l; q++) eigen.add(a.i + DIR[d][0] * q + NX * (a.j + DIR[d][1] * q));
          next.push({ i, j, d, eigen, seg: [...a.seg, { d, l }], w: a.w + (n - l) * 6 + (kosten ? kosten(i, j, k) : zufall() * 2) + (d === a.d ? 0 : .4) });
        }
        next.sort((a, b) => a.w - b.w);
        const da = new Set(); beam = next.filter(q => { const key = q.i + ',' + q.j + ',' + q.d; if (da.has(key)) return false; da.add(key); return true; }).slice(0, 60);
        if (beam.length) fertig = beam[0];
      }
      return fertig.seg;
    }
    // hold the way free: nobody else takes these cells, the machine cannot run into a dead end on it
    function reserviere(f, t, seg) {
      let i = f.i, j = f.j;
      seg.forEach((g, k) => { for (let q = 1; q <= g.l; q++) { const c = i + DIR[g.d][0] * q + NX * (j + DIR[g.d][1] * q); bis[c] = Math.max(bis[c], t + 2 * k + 2 + LEBEN); wem[c] = f.id; } i += DIR[g.d][0] * g.l; j += DIR[g.d][1] * g.l; });
      f.plan = seg.map(g => ({ ...g }));
    }
    // the near ride: put the rival two to four cells beside the leader, heading the same way, with a piece of wall behind it
    // (only when the camera cuts to the ride, so nobody sees it jump)
    function neben(f, g, t) {
      const d0 = Math.hypot(g.i - f.i, g.j - f.j); if (g.lebt && !g.stirbt && d0 >= 1.9 && d0 <= 4.1) return true;
      const [dx, dz] = DIR[f.d];
      for (const q of [2, -2, 3, -3, 4, -4]) for (const v of [1, 0, 2, -1, 3]) {
        const i = f.i - dz * q + dx * v, j = f.j + dx * q + dz * v; if (!frei(i, j, t) || lauf(i, j, f.d, t, 6) < 2) continue;
        for (let c = 0; c < bis.length; c++) if (wem[c] === g.id) bis[c] = 0;
        let k = 0; while (k < 4 && frei(i - dx * (k + 1), j - dz * (k + 1), t)) k++;
        setze(g, i, j, f.d, t); g.seit = t - 2; g.zurueck = 0;
        for (let b = 1; b <= k; b++) belege(g, i - dx * b, j - dz * b, t - b / k);
        if (k) g.spur.push({ x0: mitteX(i - dx * k), z0: mitteZ(j - dz * k), x1: mitteX(i), z1: mitteZ(j), t0: t - 1, t1: t, sanft: false });
        return true;
      }
      return false;
    }
    // both ways searched together, bar by bar: never across each other, two to four cells apart, the rival a little ahead
    function suchePaar(f, g, t, n, bars) {
      const zuege = (p, eigen, k) => { const out = [];
        for (const d of [p.d, (p.d + 1) & 3, (p.d + 3) & 3]) {
          let max = 0; while (max < n) { const i = p.i + DIR[d][0] * (max + 1), j = p.j + DIR[d][1] * (max + 1); if (!frei(i, j, t + k) || eigen.has(i + NX * j)) break; max++; }
          for (const l of max > 2 ? [max, (max + 1) >> 1] : max ? [max] : []) out.push({ i: p.i + DIR[d][0] * l, j: p.j + DIR[d][1] * l, d, l, von: p });
        }
        return out; };
      const fahr = (set, z) => { for (let q = 1; q <= z.l; q++) set.add(z.von.i + DIR[z.d][0] * q + NX * (z.von.j + DIR[z.d][1] * q)); };
      let beam = [{ a: f, b: g, w: 0, sa: [], sb: [], eigen: new Set([f.i + NX * f.j, g.i + NX * g.j]) }], fertig = beam[0];
      for (let k = 0; k < bars && beam.length; k++) {
        const next = [];
        for (const s of beam) for (const x of zuege(s.a, s.eigen, k)) {
          const mit = new Set(s.eigen); fahr(mit, x);
          for (const y of zuege(s.b, mit, k)) {
            const eigen = new Set(mit); fahr(eigen, y);
            const vorn = (y.i - x.i) * DIR[x.d][0] + (y.j - x.j) * DIR[x.d][1];
            next.push({ a: x, b: y, eigen, sa: [...s.sa, { d: x.d, l: x.l }], sb: [...s.sb, { d: y.d, l: y.l }],
              w: s.w + (2 * n - x.l - y.l) * 3 + 10 * Math.abs(Math.hypot(x.i - y.i, x.j - y.j) - 2.6) + (vorn < 0 ? 4 : 0) });
          }
        }
        next.sort((p, q) => p.w - q.w);
        const da = new Set(); beam = next.filter(q => { const key = [q.a.i, q.a.j, q.a.d, q.b.i, q.b.j, q.b.d].join(); if (da.has(key)) return false; da.add(key); return true; }).slice(0, 40);
        if (beam.length) fertig = beam[0];
      }
      return fertig;
    }
    // hold the leader's way `vor` bars ahead, together with the rival's beside it
    function halte(f, g, t, n = 6, vor = 12) {
      if (!f.lebt) return;
      const mit = g?.lebt && g !== f;
      if (f.plan.length > 6 && (!mit || g.plan.length > 1)) return;
      const alt = f.plan.map(q => ({ ...q })); frei_(f); if (mit) { frei_(g); g.stirbt = false; }
      if (mit) { const p = suchePaar(f, g, t, n, vor); if (p.sa.length >= Math.max(8, alt.length)) { reserviere(f, t, p.sa); reserviere(g, t, p.sb); return; } }
      // no way for both: the leader goes first, his old way stays if it is the longer one
      let i = f.i, j = f.j, d = f.d; for (const q of alt) { d = q.d; i += DIR[d][0] * q.l; j += DIR[d][1] * q.l; }
      reserviere(f, t, alt); const weiter = suche({ i, j, d }, t + alt.length, n, vor - alt.length); frei_(f); reserviere(f, t, alt.concat(weiter));
      if (mit) reserviere(g, t, suche(g, t, n, f.plan.length));
    }
    // give up a held way that is not driven yet
    function frei_(f) {
      let i = f.i, j = f.j;
      for (const g of f.plan) for (let q = 0; q < g.l; q++) { i += DIR[g.d][0]; j += DIR[g.d][1]; if (wem[i + NX * j] === f.id) bis[i + NX * j] = 0; }
      f.plan.length = 0;
    }
    function fahre(f, t, d, l, sanft) {
      f.d = d; f.n = l;
      for (let q = 1; q <= l; q++) belege(f, f.i + DIR[d][0] * q, f.j + DIR[d][1] * q, t + q / l);
      f.i += DIR[d][0] * l; f.j += DIR[d][1] * l;
      f.spur.push({ x0: mitteX(f.von[0]), z0: mitteZ(f.von[1]), x1: mitteX(f.i), z1: mitteZ(f.j), t0: t, t1: t + 1, sanft });
    }
    // one bar begins at time t: up to n cells per machine
    function takt(t, n, sanft = false) {
      for (const f of fahrer) {
        if (f.lebt && f.stirbt) { f.lebt = false; f.zurueck = t + 1; f.plan.length = 0; splitter.push({ id: f.id, x: mitteX(f.i), z: mitteZ(f.j), t }); for (let c = 0; c < bis.length; c++) if (wem[c] === f.id) bis[c] = Math.min(bis[c], t + .5); }
        for (const s of f.spur) if (!f.lebt && s.weg === undefined) s.weg = t;
        f.spur = f.spur.filter(s => t - s.t1 < LEBEN && (s.weg === undefined || t - s.weg < .5));
      }
      for (const f of fahrer) { if (!f.lebt && t >= f.zurueck) start(f, t, n * 3); }
      const folge = fahrer.filter(f => f.lebt).sort(() => zufall() - .5);
      for (const f of folge) {
        f.von = [f.i, f.j]; f.t0 = t; f.sanft = sanft;
        if (f.plan.length) { const g = f.plan[0], l = Math.min(n, g.l); g.l -= l; if (!g.l) f.plan.shift(); fahre(f, t, g.d, l, sanft); continue; }
        let best = null;
        for (const d of [f.d, (f.d + 1) & 3, (f.d + 3) & 3]) {
          const l = lauf(f.i, f.j, d, t, n); if (!l) continue;
          const i = f.i + DIR[d][0] * l, j = f.j + DIR[d][1] * l;
          let w = l * 12 + aussicht(i, j, d, t + 1, n, 3) * 6 + Math.min(8, knapp(f, f.i, f.j, d, l, t)) * 1.5 + (d === f.d ? 1.5 : 0) + zufall() * 3;
          if (t < faecher) w += Math.min(8, Math.min(...fahrer.filter(q => q !== f && q.lebt).map(q => Math.hypot(q.i - i, q.j - j)))) * 9;
          if (!best || w > best[0]) best = [w, d, l];
        }
        // a short run is no crash, it turns on the next one; boxed in to a single cell it breaks up (rare, so it counts)
        if (!best) { f.n = 0; f.stirbt = true; continue; }
        fahre(f, t, best[1], best[2], sanft); if (best[2] < Math.min(n, 2) && t >= faecher) f.stirbt = true;
      }
    }
    const dicht = (x, z) => { const i = Math.floor((x - X0) / Z), j = Math.floor((z - Z0) / Z); return i < 0 || j < 0 || i >= NX || j >= NZ || !!fest[i + NX * j]; };
    // share of the bar that is driven at time u (0..1); in the break it glides out
    const anteil = (u, sanft) => { u = Math.min(1, Math.max(0, u)); return sanft ? u + u * (1 - u) * .7 : u; };
    function ort(f, t, out) { const a = anteil(t - f.t0, f.sanft); out.x = mitteX(f.von[0]) + (mitteX(f.i) - mitteX(f.von[0])) * a; out.z = mitteZ(f.von[1]) + (mitteZ(f.j) - mitteZ(f.von[1])) * a; return out; }
    return { fahrer, splitter, fest, bis, takt, reihe, ort, anteil, frei, suche, reserviere, dicht, neben, halte };
  }
  return { neu, Z, X0, Z0, NX, NZ, RAND, LEBEN, DIR, N, mitteX, mitteZ };
})();

if (WELT === 'insel' && window.THREE && typeof island !== 'undefined') {
  const RL = window.RENNLOGIK, rnd = (a, b) => a + Math.random() * (b - a), Y = -90.9, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), K = 4;
  let R = null, gruppe = null, rumpf, glut, wand, scherben, takte = -1, warAn = false, seit = 0, dropNeu = false, dropBis = 0;
  const env = [0, 0, 0, 0], teil = [], farben = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
  const warm = new THREE.Color(0xd8601c), messing = new THREE.Color(0xc89a38);
  const test = /[?&]rennen=1/.test(location.search);

  // one machine as merged triangles with vertex colours; it looks along +x, the wheels stand on y = 0
  function maschine() {
    const L = [], G = [], stahl = [.07, .065, .075], brass = [.42, .27, .08], leder = [.09, .055, .045];
    const put = (list, geo, col) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); list.push(g); };
    const stab = (list, col, ax, ay, az, bx, by, bz, r, s = 6) => { const a = V(ax, ay, az), b = V(bx, by, bz), d = b.clone().sub(a), l = d.length(); const g = new THREE.CylinderGeometry(r, r, l, s);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l))); g.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); put(list, g, col); };
    for (const x of [-2.5, 2.5]) {                                             // two wide wheels, glowing rings and hubs
      put(L, new THREE.TorusGeometry(.95, .3, 6, 16).translate(x, 1.25, 0), stahl);
      for (const z of [-.33, .33]) { put(G, new THREE.TorusGeometry(.62, .07, 4, 16).translate(x, 1.25, z), [1, 1, 1]); put(G, new THREE.CircleGeometry(.26, 10).rotateY(z < 0 ? Math.PI : 0).translate(x, 1.25, z), [1, .7, .45]); }
      for (const z of [-.45, .45]) stab(L, brass, x, 1.25, z, x * .45, 1.75, z, .13);
    }
    stab(L, brass, -1.7, 1.5, 0, 1.3, 1.55, 0, .55, 10);                        // the boiler
    put(L, new THREE.ConeGeometry(.55, 1.5, 10).rotateZ(-Math.PI / 2).translate(2.05, 1.55, 0), brass);
    for (const x of [-1.2, -.1, 1]) put(L, new THREE.TorusGeometry(.56, .07, 4, 12).rotateY(Math.PI / 2).translate(x, 1.53, 0), stahl);
    put(L, new THREE.BoxGeometry(2.6, .45, .75).translate(-.2, .85, 0), stahl);
    for (const z of [-.62, .62]) { stab(L, stahl, -3.4, 1.0, z, .4, .95, z, .15); put(G, new THREE.CircleGeometry(.14, 8).rotateY(-Math.PI / 2).translate(-3.42, 1, z), [1, .6, .3]); put(G, new THREE.BoxGeometry(2.3, .1, .05).translate(-.1, 1.55, z * .93), [1, 1, 1]); }
    // the rider, ducked far forward under a closed hood
    stab(L, leder, -1.3, 2.15, 0, .35, 2.75, 0, .36, 8);
    put(L, new THREE.SphereGeometry(.4, 10, 8).scale(1.2, .95, .95).translate(.75, 2.9, 0), stahl);
    for (const z of [-.42, .42]) { stab(L, leder, .15, 2.65, z * .8, 1.5, 2.05, z, .13); stab(L, leder, -1.25, 2.1, z * .6, -.35, 1.75, z * 1.5, .19); stab(L, leder, -.35, 1.75, z * 1.5, -1.4, 1.05, z * 1.5, .14); }
    stab(L, stahl, 1.5, 2.05, -.65, 1.5, 2.05, .65, .08);
    const fuge = list => { const out = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'color']) { const a = new Float32Array(list.reduce((n, g) => n + g.attributes.position.count * 3, 0)); let o = 0; for (const g of list) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, 3)); } return out; };
    return [fuge(L), fuge(G)];
  }

  // the race way seen from close: wet asphalt on every free cell, kerbs where it meets the plots, pipes, lanterns, gates.
  // One mesh for the asphalt, one for everything standing, with the material of the town
  let strasse = null;
  function baueStrasse() {
    const S = window.MASCH_TEILE.stadt, T = RL.neu(window.MASCH_TEILE.plan), Z = RL.Z, yb = -90.96;
    strasse = new THREE.Group(); strasse.userData.frei = true; S.add(strasse);
    const frei = (i, j) => i >= 0 && j >= 0 && i < RL.NX && j < RL.NZ && !T.fest[i + RL.NX * j];
    const boden = [], L = [], lampen = [];
    const teil = (geo, col, x, y, z) => { const g = geo.index ? geo.toNonIndexed() : geo; g.translate(x, y, z); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); L.push(g); };
    const kasten = (col, w, h, d, x, y, z) => teil(new THREE.BoxGeometry(w, h, d), col, x, y, z);
    let z_ = 5; const los = () => (z_ = z_ * 16807 % 2147483647) / 2147483647;
    for (let j = 0; j < RL.NZ; j++) for (let i = 0; i < RL.NX; i++) {
      if (!frei(i, j)) continue;
      const x = RL.mitteX(i), z = RL.mitteZ(j), h = Z / 2;
      boden.push(x - h, yb, z - h, x - h, yb, z + h, x + h, yb, z - h, x + h, yb, z - h, x - h, yb, z + h, x + h, yb, z + h);
      for (const [dx, dz] of RL.DIR) {
        if (frei(i + dx, j + dz)) continue;
        const ex = x + dx * (h - .12), ez = z + dz * (h - .12), lang = dx ? [.24, Z] : [Z, .24];
        kasten([.34, .2, .07], lang[0], .22, lang[1], ex, yb + .1, ez);                                   // the kerb
        const w = los();
        if (w < .14) { const rohr = new THREE.CylinderGeometry(.28, .28, Z, 7); if (dx) rohr.rotateX(Math.PI / 2); else rohr.rotateZ(Math.PI / 2);
          teil(rohr, [.3, .13, .05], ex + dx * .3, yb + .75, ez + dz * .3); kasten([.1, .08, .07], .2, .8, .2, ex + dx * .3, yb + .4, ez + dz * .3); }
        else if (w < .22) { kasten([.1, .075, .06], .26, 5.4, .26, ex, yb + 2.7, ez); kasten([1.05, .65, .25], .65, .5, .65, ex - dx * .3, yb + 5.5, ez - dz * .3); lampen.push([ex - dx * .3, yb + 5.5, ez - dz * .3]); kasten([.28, .17, .06], .9, .12, .9, ex - dx * .3, yb + 5.85, ez - dz * .3); }
      }
      // a gate over a narrow piece of street: two posts at the kerbs, the beam high above machine and camera
      for (const [a, b] of [[1, 0], [0, 1]]) if (!frei(i + a, j + b) && !frei(i - a, j - b) && frei(i + b, j + a) && frei(i - b, j - a) && los() < .09) {
        for (const s of [-1, 1]) kasten([.2, .09, .04], .5, 13, .5, x + a * s * 1.85, yb + 6.5, z + b * s * 1.85);
        kasten([.3, .15, .05], a ? Z + .4 : .6, .8, a ? .6 : Z + .4, x, yb + 13, z);
        for (const s of [-.9, .9]) { kasten([1.05, .65, .25], .4, .3, .4, x + a * s, yb + 12.45, z + b * s); lampen.push([x + a * s, yb + 12.45, z + b * s]); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(boden, 3));
    const haze = S.children[0].material.uniforms.uHaze;
    strasse.add(new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uHaze: haze }, fog: false, side: THREE.DoubleSide,
      vertexShader: `varying vec3 vW; varying vec2 vP; void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uHaze; varying vec3 vW; varying vec2 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
        void main(){ vec3 v = normalize(cameraPosition - vW); float nass = smoothstep(.5, .56, n(vP * .13) * .75 + n(vP * .4) * .25);
          float fres = pow(1. - clamp(v.y, 0., 1.), 4.);
          vec3 c = vec3(.007, .007, .01) * (.8 + .4 * n(vP * 2.7));
          c += uHaze * mix(.14 * fres, .1 + .9 * fres, nass);                                   // wet patches mirror the sky, the rest stays black
          gl_FragColor = vec4(mix(c, uHaze, smoothstep(150., 620., length(vW.xz - cameraPosition.xz))), 1.); }` })));
    // the lamps in the wet: one sharp streak each where the eye sees its mirror image
    const q = [], qa = [], qc = [];
    for (const [x, y, z] of lampen) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { q.push(x, y, z); qa.push(a, b); qc.push(1, .55, .2); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); sg.setAttribute('ecke', new THREE.Float32BufferAttribute(qa, 2)); sg.setAttribute('farbe', new THREE.Float32BufferAttribute(qc, 3));
    const spiegel = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, uniforms: { uBoden: { value: yb } },
      vertexShader: `uniform float uBoden; attribute vec2 ecke; attribute vec3 farbe; varying vec2 vE; varying vec3 vF;
        void main(){ vec3 l = (modelMatrix * vec4(position, 1.)).xyz; float y = (modelMatrix * vec4(0., uBoden, 0., 1.)).y; vec3 m = vec3(l.x, 2. * y - l.y, l.z);
          vec3 p = cameraPosition + (m - cameraPosition) * ((cameraPosition.y - y) / (cameraPosition.y - m.y)); vec2 r = normalize(p.xz - cameraPosition.xz + 1e-4);
          p.xz += r * ecke.y * 3.2 + vec2(-r.y, r.x) * ecke.x * .55; p.y = y + .04; vE = ecke; vF = farbe; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying vec2 vE; varying vec3 vF; void main(){ float a = pow(max(0., 1. - abs(vE.x)), 2.) * pow(max(0., 1. - abs(vE.y)), 1.5); gl_FragColor = vec4(vF * .3, a); }` }));
    spiegel.frustumCulled = false; strasse.add(spiegel);
    const out = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'color']) { const a = new Float32Array(L.reduce((n, g) => n + g.attributes.position.count * 3, 0)); let o = 0; for (const g of L) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, 3)); }
    strasse.add(new THREE.Mesh(out, S.children[0].material));
    window.RENNEN.strasse = strasse;
  }

  const QUADS = 2 * RL.N * (RL.LEBEN + 2), pos = new Float32Array(QUADS * 12), col = new Float32Array(QUADS * 16), ah = new Float32Array(QUADS * 4);
  function bau() {
    R = RL.neu(window.MASCH_TEILE.plan);
    gruppe = new THREE.Group(); gruppe.userData.frei = true; window.MASCH_TEILE.stadt.add(gruppe);
    const [a, b] = maschine();
    const mat = new THREE.ShaderMaterial({ vertexColors: true, fog: false,
      vertexShader: `varying vec3 vC, vN; void main(){ vC = color; vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 vC, vN; void main(){ vec3 n = normalize(vN); float f = .7 + .9 * max(0., n.y) + .8 * max(0., dot(n, normalize(vec3(.5, .3, .8)))); gl_FragColor = vec4(vC * f, 1.); }` });
    rumpf = new THREE.InstancedMesh(a, mat, RL.N);
    glut = new THREE.InstancedMesh(b, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), RL.N);
    const g = new THREE.BufferGeometry(), ix = [];
    for (let q = 0; q < QUADS; q++) ix.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 2, q * 4 + 1, q * 4 + 3);
    g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aH', new THREE.BufferAttribute(ah, 1).setUsage(THREE.DynamicDrawUsage));
    // one mesh for all walls and their mirror on the ground (aH: 0..1 up the wall, 2..3 across the reflection)
    wand = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec4 aCol; attribute float aH; varying vec4 vC; varying float vH; void main(){ vC = aCol; vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec4 vC; varying float vH; void main(){ float f = vH < 1.5 ? .28 + .25 * (1. - vH) + .95 * smoothstep(.82, .97, vH) : .75 * pow(1. - abs(vH - 2.5) * 2., 2.) + .25 * smoothstep(.06, 0., abs(abs(vH - 2.5) - .12)); gl_FragColor = vec4(vC.rgb, vC.a * f); }` }));
    scherben = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.45), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 96);
    for (const o of [rumpf, glut, wand, scherben]) { o.frustumCulled = false; gruppe.add(o); }
    const null_ = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 96; i++) { scherben.setMatrixAt(i, null_); scherben.setColorAt(i, warm); }
    for (let i = 0; i < RL.N; i++) glut.setColorAt(i, warm);
  }

  // which of the four voices plays on this sixteenth: kick, bass, hats, synth
  let reihen = null, reihenC = -1, schritt = -1;
  const ART = [/^bd|kick/i, /bass|sub|^b\b/i, /hh|oh|hat|^sh|ride|cym/i];
  function noten(bar) {
    const c = Math.floor(bar) - 1, s = Math.floor((bar % 1) * 16); if (s === schritt) return; schritt = s;
    if (c !== reihenC) { reihenC = c; const t0 = performance.now(); reihen = [...(window.LIVECODE?.stimmen?.(c) || []), ...(window.NOTEN?.zeilenMaschinen?.(c) || [])]; window.RENNEN.msNoten = performance.now() - t0; }
    for (const v of reihen || []) if (v.raster[s] === 'x') { const i = ART.findIndex(r => r.test(v.name)); env[i < 0 ? 3 : i] = 1; }   // nothing known, nothing lights
  }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EINS = V(1, 1, 1), NIX = V(), AUF = V(0, 1, 0), p = { x: 0, z: 0 }, tmp = new THREE.Color();
  const yaw = [0, 0, 0, 0], lead = { id: 0, p: V(0, Y, 10), dir: V(1, 0, 0), ziel: V(0, Y, 10), auge: V(0, Y + 8, -10), neu: true };
  function quad(q, x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, c, a0, a1, h0, h1, h2, h3) {
    pos.set([x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3], q * 12);
    col.set([c.r, c.g, c.b, a0, c.r, c.g, c.b, a1, c.r, c.g, c.b, a0, c.r, c.g, c.b, a1], q * 16);
    ah.set([h0, h1, h2, h3], q * 4);
  }
  function zeichne(bar, dt) {
    let q = 0;
    for (let n = 0; n < RL.N; n++) {
      const f = R.fahrer[n], c = farben[n], e = env[n];
      for (const s of f.spur) {
        if (q + 2 > QUADS) break;
        const bis = R.anteil(bar - s.t0, s.sanft); if (bis <= 0) continue;
        const dx = s.x1 - s.x0, dz = s.z1 - s.z0, x = s.x0 + dx * bis, z = s.z0 + dz * bis, l = Math.hypot(dx, dz) || 1, bx = -dz / l * 2.6, bz = dx / l * 2.6;
        const rest = s.weg === undefined ? 1 : Math.max(0, 1 - (bar - s.weg) * 2), alt = t => Math.sqrt(Math.max(0, Math.min(1, 1 - (bar - t) / RL.LEBEN))) * rest;   // long visible, then gone
        const a0 = alt(s.t0) * (.7 + .3 * e), a1 = alt(s.t0 + bis) * (.7 + .3 * e), H = 3.6 + 1.6 * e, y = Y + .05;
        quad(q++, s.x0, y, s.z0, x, y, z, s.x0, y + H, s.z0, x, y + H, z, c, a0, a1, 0, 0, 1, 1);
        quad(q++, s.x0 - bx, y, s.z0 - bz, x - bx, y, z - bz, s.x0 + bx, y, s.z0 + bz, x + bx, y, z + bz, c, a0, a1, 2, 2, 3, 3);
      }
      if (f.lebt) {
        R.ort(f, bar, p); const w = -f.d * Math.PI / 2; yaw[n] += Math.atan2(Math.sin(w - yaw[n]), Math.cos(w - yaw[n])) * Math.min(1, dt * 18);
        const da = 1.15 * Math.min(1, Math.max(0, (bar - f.seit) * 3));
        M.compose(V(p.x, Y, p.z), Q.setFromAxisAngle(AUF, yaw[n]), V(da, da, da));
      } else M.compose(NIX, Q.identity(), NIX);
      rumpf.setMatrixAt(n, M); glut.setMatrixAt(n, M); glut.setColorAt(n, tmp.copy(c).multiplyScalar(.9 + .5 * e));
    }
    pos.fill(0, q * 12);
    for (const a of Object.values(wand.geometry.attributes)) a.needsUpdate = true;
    rumpf.instanceMatrix.needsUpdate = glut.instanceMatrix.needsUpdate = glut.instanceColor.needsUpdate = true;
  }
  function funken(dt) {
    for (const s of R.splitter.splice(0)) for (let i = 0; i < 24; i++) teil.push({ id: s.id, p: V(s.x + rnd(-1, 1), Y + rnd(.5, 2.5), s.z + rnd(-1, 1)), v: V(rnd(-7, 7), rnd(3, 12), rnd(-7, 7)), a: 1 });
    if (teil.length > 96) teil.splice(0, teil.length - 96);
    if (!teil.length && !scherben.userData.an) return;                          // nothing to move
    scherben.userData.an = teil.length > 0;
    const null_ = M.makeScale(0, 0, 0);
    for (let i = 0; i < 96; i++) scherben.setMatrixAt(i, null_);
    teil.forEach((t, i) => { t.a -= dt * .6; t.v.y -= dt * 9; t.p.addScaledVector(t.v, dt); if (t.p.y < Y) { t.p.y = Y; t.v.multiplyScalar(.5); }
      const k = Math.max(0, t.a); M.compose(t.p, Q.setFromAxisAngle(AUF, t.a * 9 + i), V(k, k, k)); scherben.setMatrixAt(i, M); scherben.setColorAt(i, tmp.copy(farben[t.id]).multiplyScalar(k * 1.3)); });
    for (let i = teil.length - 1; i >= 0; i--) if (teil[i].a <= 0) teil.splice(i, 1);
    scherben.instanceMatrix.needsUpdate = scherben.instanceColor.needsUpdate = true;
  }
  // the near ride: it picks its machine when it begins, holds a way free for it (it cannot break up under the camera)
  // and a second one that drives just ahead of it with its wall
  const fahrt = { seit: -1e9, id: 0, gegner: -1, quer: 2.6, hoch: 8.5 };
  const reitet = () => performance.now() - fahrt.seit < 600;
  const VOR = 12;                                                              // bars planned ahead
  const sichere = bar => R.halte(R.fahrer[fahrt.id], R.fahrer[fahrt.gegner], Math.floor(bar) + 1, 6, VOR);
  function beginne(bar) {
    let best = null;
    for (const f of R.fahrer) { if (!f.lebt || f.stirbt) continue;
      const lang = R.suche(f, Math.floor(bar) + 1, 6, VOR).reduce((a, s) => a + s.l, 0), nah = Math.min(...R.fahrer.filter(q => q !== f && q.lebt).map(q => Math.hypot(q.i - f.i, q.j - f.j)), 40);
      const w = lang - nah * .8 + Math.min(4, f.spur.length) * 8;
      if (!best || w > best[0]) best = [w, f]; }
    if (!best) return;
    const f = best[1];
    fahrt.id = lead.id = f.id;
    fahrt.gegner = R.fahrer.filter(q => q !== f && q.lebt && !q.stirbt).sort((a, b) => Math.hypot(a.i - f.i, a.j - f.j) - Math.hypot(b.i - f.i, b.j - f.j))[0]?.id ?? -1;
    for (const q of R.fahrer) q.plan.length = 0;
    if (fahrt.gegner < 0) fahrt.gegner = (f.id + 1) % RL.N;
    R.neben(f, R.fahrer[fahrt.gegner], Math.floor(bar)); sichere(bar); lead.neu = true;
  }
  // the point `weit` units back along the leader's own way (free of halls by construction)
  function zurueck(f, x, z, weit, out) {
    let rest = weit;
    for (let i = f.spur.length - 1; i >= 0 && rest > 0; i--) { const s = f.spur[i], dx = s.x0 - x, dz = s.z0 - z, l = Math.hypot(dx, dz); if (!l) continue; const t = Math.min(1, rest / l); x += dx * t; z += dz * t; rest -= l * t; }
    if (rest > 0) { const bx = x - RL.DIR[f.d][0] * rest, bz = z - RL.DIR[f.d][1] * rest; if (!R.dicht(bx, bz)) { x = bx; z = bz; } }
    return out.set(x, 0, z);
  }
  const frei = (ax, az, bx, bz) => { for (let t = 0; t <= 1; t += .1) if (R.dicht(ax + (bx - ax) * t, az + (bz - az) * t)) return false; return true; };
  const h1 = V(), h2 = V(), h3 = V(), hin = V(), sollA = V(), sollZ = V(), g2 = { x: 0, z: 0 };
  function fuehrung(bar, dt) {
    let f = R.fahrer[lead.id];
    if (!f.lebt) { const l = R.fahrer.filter(q => q.lebt).sort((a, b) => a.seit - b.seit)[0]; if (!l) return; f = l; lead.id = l.id; }
    R.ort(f, bar, p); lead.p.set(p.x, Y, p.z);
    // behind the way it drives now, so the camera swings round with the corner; where a hall stands there, back along its own way
    zurueck(f, p.x, p.z, 8, h1); zurueck(f, p.x, p.z, 11, h2); h1.add(h2).multiplyScalar(.5);
    // the held way tells the next corner: start turning just before the one
    const vor = bar - f.t0 > .5 && f.plan.length ? f.plan[0].d : f.d;
    hin.set(RL.DIR[vor][0], 0, RL.DIR[vor][1]);
    const k = lead.neu ? 1 : 1 - Math.exp(-dt * 3.5);
    lead.dir.lerp(hin, lead.neu ? 1 : 1 - Math.exp(-dt * 4)).normalize();
    h2.set(p.x - lead.dir.x * 13, 0, p.z - lead.dir.z * 13); if (!R.dicht(h2.x, h2.z) && frei(h2.x, h2.z, p.x, p.z)) h1.copy(h2);
    // a little to the side, so the wall shows its face; only as far as the way there and the line of sight are open
    let quer = 0; for (const q of [3.4, -3.4, 2.4, -2.4, 1.4, -1.4]) { const x = h1.x - lead.dir.z * q, z = h1.z + lead.dir.x * q; if (!R.dicht(x, z) && frei(x, z, p.x, p.z)) { quer = q; break; } }
    const hoch = quer || frei(h1.x, h1.z, p.x, p.z) ? 8.5 : 13;
    fahrt.quer += (quer - fahrt.quer) * (lead.neu ? 1 : 1 - Math.exp(-dt * 2)); fahrt.hoch += (hoch - fahrt.hoch) * k;
    sollA.set(h1.x - lead.dir.z * fahrt.quer, Y + fahrt.hoch, h1.z + lead.dir.x * fahrt.quer);
    if (R.dicht(sollA.x, sollA.z)) sollA.set(h1.x, Y + fahrt.hoch, h1.z);
    sollZ.set(p.x + lead.dir.x * 4, Y + 1.8, p.z + lead.dir.z * 4);
    const g = R.fahrer[fahrt.gegner];
    if (g?.lebt && g !== f) { R.ort(g, bar, g2); const dx = g2.x - p.x, dz = g2.z - p.z, d = Math.hypot(dx, dz); if (d < 34 && dx * lead.dir.x + dz * lead.dir.z > -6) sollZ.lerp(h2.set(g2.x, Y + 1.5, g2.z), .3); }
    lead.auge.lerp(sollA, k); if (R.dicht(lead.auge.x, lead.auge.z)) lead.auge.copy(sollA);
    lead.ziel.lerp(sollZ, lead.neu ? 1 : 1 - Math.exp(-dt * 5)); lead.neu = false;
  }
  const ganzeWelt = v => { gruppe.updateWorldMatrix(true, false); return gruppe.localToWorld(v); };

  window.RENNEN = { aktiv: false, gruppe: null, fuehrer: () => lead.p,
    // from over the rim of the island down to the race
    oben(u, k, q, l) { const e = u * u * (3 - 2 * u), h = e * e, z = lead.ziel;          // down first, then across: never through the island
      ganzeWelt(q.set(k * 20 + (z.x + k * 18 - k * 20) * h, 15 + (Y + 30 - 15) * e, 52 + (Math.max(40, z.z + 34) - 52) * h)); ganzeWelt(l.copy(z)); },
    // low and close behind the leader
    nah(q, l) { if (!reitet() && R) { beginne(STREAM.bar()); fuehrung(STREAM.bar(), 0); } fahrt.seit = performance.now(); ganzeWelt(q.copy(lead.auge)); ganzeWelt(l.copy(lead.ziel)); } };

  STREAM.on('drop', () => { dropNeu = true; dropBis = STREAM.bar() + 16; });
  updaters.push((t, dt) => {
    const da = window.UMBAU?.jetzt === 'maschinen' && !!window.MASCH_TEILE?.stadt;
    const bar = STREAM.bar(), art = STREAM.art;
    const an = da && (test || reitet() || bar < dropBis || art === 'break' || (Math.floor(bar) % 48) < 32);       // now and then: 32 of 48 bars
    if (da && !strasse) baueStrasse();
    if (an && !R) bau();
    if (gruppe) gruppe.visible = an;
    if (!an) { if (warAn) { window.EREIGNIS?.weg('rennen'); window.RENNEN.aktiv = false; warAn = false; takte = -1; } return; }
    const jetzt = Math.floor(bar), ruhig = art === 'break', F = window.UMBAU.farben;
    farben[0].copy(F.a).multiplyScalar(.95); farben[1].copy(F.b).multiplyScalar(.95); farben[2].copy(warm); farben[3].copy(messing);
    if (!warAn) { warAn = true; seit = jetzt; window.RENNEN.aktiv = true; window.RENNEN.gruppe = gruppe; }
    if (jetzt !== takte || dropNeu) {
      if (takte < 0 || dropNeu || jetzt < takte || jetzt - takte > 1) { for (const f of R.fahrer) { f.lebt = false; f.spur.length = 0; f.zurueck = 0; } R.bis.fill(0); R.reihe(jetzt); lead.neu = true; }
      takte = jetzt; dropNeu = false;
      R.takt(jetzt, ruhig ? 3 : 6, ruhig);
      if (reitet()) sichere(bar);
      window.EREIGNIS?.melden({ name: 'rennen', ort: v => ganzeWelt(v.copy(lead.p)), radius: 20, beginn: seit, ende: jetzt + 12, wichtigkeit: 8 });
    }
    noten(bar); const t0 = performance.now();
    for (let i = 0; i < K; i++) env[i] *= Math.exp(-dt * (i === 2 ? 9 : 5));
    fuehrung(bar, dt); zeichne(bar, dt); funken(dt);
    window.RENNEN.ms = (window.RENNEN.ms || 0) * .98 + (performance.now() - t0) * .02;
  });
}
