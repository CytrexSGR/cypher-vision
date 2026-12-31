// Cypher Vision · 16b-weg (classic script, after 16b-regie): the camera's way. It never goes through solid things: every body has a hull with its own
// clearance, the director's path is checked about two seconds ahead, and the camera swings round with a damped offset (no jerk; on a cut at once).
//   WEG.weg(pos, look, { name, cut, t, voraus(tau, p, l) })  moves pos · WEG.koerper(out?) the hulls of this moment (world) · WEG.tiefe(p, skip) smallest
//   normalised distance to a hull (< 1 = inside the clearance, 1 = at it)
if (WELT === 'insel') {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), list = [], pool = [];
  let n = 0;
  // a hull is an ellipsoid: centre and radii, clearance included
  const add = (name, x, y, z, rx, ry, rz) => { const h = pool[n] || (pool[n] = { name: '', c: V(), r: V() }); n++; h.name = name; h.c.set(x, y, z); h.r.set(rx, ry ?? rx, rz ?? rx); list.push(h); return h; };
  const SKY = { drache: 17, ufo: 16, uralt: 16, luftschiff: 20, qualle: 18, boombox: 18 };
  const P = V(), Qp = V();
  function koerper() {
    n = 0; list.length = 0;
    const isl = typeof island !== 'undefined' && island;
    if (isl) isl.updateWorldMatrix(false, false);
    const local = (x, y, z) => isl ? isl.localToWorld(P.set(x, y, z)) : P.set(x, y, z);
    // booth and speaker towers
    local(0, 3, .8); add('pult', P.x, P.y, P.z, 6.2, 5.4, 4.6);
    for (const s of [-1, 1]) { local(s * 11.5, 6, 3); add('box', P.x, P.y, P.z, 4.6, 9, 4.6); }
    // the islands the dancers stand on
    for (const q of window.TAENZER?.inseln || []) if (q.sv > .05) { local(q.x, q.y + q.h * .45, q.z); add('tanzinsel', P.x, P.y, P.z, q.r + 6, q.h * .65 + 4); }
    // the small islands around the stage; under water the reef pillars stand where they were
    const reef = window.UMBAU?.jetzt === 'flut';
    (window.NEBEN?.isles || []).forEach((s, i) => {
      if (reef) { if (i < 6 && s.host) { s.host.getWorldPosition(Qp); add('riff', Qp.x, Math.min(6, Qp.y - 4) - 36, Qp.z, s.r * .9 + 3, 44); } }
      else if (s.on) add('nebeninsel', s.spot.x, s.spot.y - s.r * .15, s.spot.z, s.r * 1.25 + 2, s.r * 1.1 + 3);
    });
    // what comes through the sky
    const a = window.WESEN?.auftritt;
    if (a) { const r = SKY[a.name] || 16; add(a.name, a.pos.x, a.pos.y, a.pos.z, r, r * .75); if (a.name === 'drache' && a.head) add('drachenkopf', a.head.x, a.head.y, a.head.z, 11, 9); }
    const w = window.HIMMEL?.whale; if (w?.on) add('wal', w.pos.x, w.pos.y, w.pos.z, 19, 12);
    return list;
  }
  // inside the clearance of a hull the point is carried out along the hull's own surface, with a soft onset (continuous slope)
  const W = .22, d = V(), tmpH = V();
  // what a picture may come close to fades in and out: a change of shot never lets a hull push all at once
  const aus = {}; let zellenAus = 0;
  function schieben(p, skip) {
    for (let pass = 0; pass < 2; pass++) for (const h of list) {
      const k = 1 - (aus[h.name] || 0); if (k <= 0) continue;
      d.set((p.x - h.c.x) / h.r.x, (p.y - h.c.y) / h.r.y, (p.z - h.c.z) / h.r.z);
      let s = d.length(); if (s >= 1 + W) continue;
      // near the middle there is no good direction: go up and to the front
      if (s < .6) { d.y += (.6 - s); d.z += (.6 - s) * .5; }
      const l = d.length() || 1, to = s <= 1 - W ? 1 : 1 + (s - 1 + W) ** 2 / (4 * W);
      if (pass && s >= 1) continue;
      p.lerp(tmpH.set(h.c.x + d.x / l * to * h.r.x, h.c.y + d.y / l * to * h.r.y, h.c.z + d.z / l * to * h.r.z), k);
    }
    return p;
  }
  // ground of the island, and never near or behind the LED wall
  const boden = p => { if (p.y < 1.25 && Math.hypot(p.x, p.z) < 32) p.y = 1.25; if (p.z < -110) p.z = -110; return p; };
  // set pieces and plants (the director's cells): how far up until there is room around the lens
  const frei = (x, y, z) => { const S = window.REGIE_FEST; return !S || !(S(x, y, z) || S(x + 1.1, y, z) || S(x - 1.1, y, z) || S(x, y, z + 1.1) || S(x, y, z - 1.1) || S(x, y - .9, z)); };
  const heben = p => { if (frei(p.x, p.y, p.z)) return p; for (let u = .6; u <= 9; u += .6) if (frei(p.x, p.y + u, p.z)) { p.y += u * (1 - zellenAus); break; } return p; };
  // close work that is composed to be near things
  const NAH = { nadel: ['pult'], mischer: ['pult'], pads: ['pult', 'box'], pult: ['pult'], boxen: [] };
  const OHNE_ZELLEN = new Set(['nadel', 'mischer', 'pads', 'pult', 'blume', 'platte', 'halm', 'tor', 'menge', 'theke', 'galerie', 'nass', 'turm', 'schulter', 'anlauf', 'knall']);
  const ziel = p => { schieben(p); boden(p); if (zellenAus < 1) heben(p); return p; };
  function blende(m, dt) {
    const skip = NAH[m.name], step = m.cut ? 1 : dt / 2.5, zu = (w, t) => w + Math.max(-step, Math.min(step, t - w));
    for (const n of ['pult', 'box', ...(skip || [])]) aus[n] = zu(aus[n] || 0, skip?.includes(n) ? 1 : 0);
    zellenAus = zu(zellenAus, OHNE_ZELLEN.has(m.name) ? 1 : 0);
  }
  // covering: the share of the picture taken by set pieces close before the lens (60 rays through the director's cells; flat ground does not count)
  const F = V(), R = V(), U = V(), D = V();
  function verdeckt(p, look) {
    const S = window.REGIE_FEST; if (!S) return 0;
    F.subVectors(look, p); const dist = F.length(); F.divideScalar(dist || 1); R.set(-F.z, 0, F.x).normalize(); U.crossVectors(R, F);
    const tv = Math.tan((typeof camera !== 'undefined' ? camera.fov : 55) * Math.PI / 360), th = tv * (typeof camera !== 'undefined' ? camera.aspect : 16 / 9), bis = Math.min(10, Math.max(3, dist * .6));
    let hit = 0;
    for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) {
      const x = ((i + .5) / 5 - 1) * th, y = ((j + .5) / 3 - 1) * tv;
      D.copy(F).addScaledVector(R, x).addScaledVector(U, y).normalize();
      for (let l = .5; l < bis; l += .5) { const a = p.x + D.x * l, b = p.y + D.y * l, c = p.z + D.z * l;
        if (S(a, b, c) && (S(a, b + .65, c) || S(a, b - .65, c))) { hit++; break; } }
    }
    return hit / 60;
  }
  // too much covered: up, or to the side, whichever opens the view first; the same way is kept while it serves
  const GRENZE = .12, AUSWEG = [[0, 0], [1.6, 0], [3.2, 0], [0, 3], [0, -3], [5, 0], [2, 5], [2, -5], [7, 0]], NAHBILD = new Set(['nadel', 'mischer', 'pads', 'pult', 'platte', 'blume', 'halm', 'boxen', 'stueck', 'tor', 'gate', 'gruppe']);
  const sicht = V(), blick = [V(), V(), V(), V()], quer = V(), q = V(); let wahl = 0, pruefen = 0;
  const versetzt = (k, p, l, out) => { const [up, side] = AUSWEG[k]; quer.set(p.z - l.z, 0, l.x - p.x).normalize(); return out.copy(p).addScaledVector(quer, side).setY(p.y + up); };
  function freiblick(m) {
    if (NAHBILD.has(m.name)) { wahl = 0; return sicht.set(0, 0, 0); }
    const n = m.voraus ? 2 : 1, wert = k => { let w = 0; for (let i = 0; i < n; i++) { versetzt(k, blick[i * 2], blick[i * 2 + 1], q); w = Math.max(w, verdeckt(q, blick[i * 2 + 1])); } return w; };
    let best = 0, w = wert(0);
    if (w > GRENZE) {
      if (wahl && wert(wahl) <= GRENZE) best = wahl;
      else for (let k = 1; k < AUSWEG.length; k++) { const v = wert(k); if (v < w - .02) { w = v; best = k; } if (v <= GRENZE) break; }
    }
    wahl = best;
    return versetzt(best, blick[0], blick[1], sicht).sub(blick[0]);
  }

  const off = V(), vel = V(), sanft = V(), want = V(), probe = V(), look2 = V(), roh = V(), x = V(), tmp = V();
  const AHEAD = [[0, 1], [.7, 1], [1.4, .85], [2.1, .7]], SMOOTH = .75, VMAX = 16;
  let last = null;
  function weg(pos, look, m) {
    const dt = last === null ? 0 : Math.min(.1, Math.max(0, m.t - last)); last = m.t;
    koerper(); blende(m, dt);
    let best = -1;
    for (const [tau, k] of AHEAD) {
      if (tau && m.voraus) m.voraus(tau, probe, look2); else probe.copy(pos);
      roh.copy(probe); ziel(probe).sub(roh).multiplyScalar(k);
      const l = probe.lengthSq(); if (l > best) { best = l; want.copy(probe); }
    }
    // the view, ten times a second: now and a bit more than a second ahead
    pruefen -= dt;
    if (m.cut || pruefen <= 0) {
      pruefen = .1;
      blick[0].copy(pos).add(want); blick[1].copy(look);
      if (m.voraus) { m.voraus(1.4, blick[2], blick[3]); ziel(blick[2]); }
      freiblick(m);
    }
    want.add(sicht);
    if (m.cut) sanft.copy(want); else sanft.lerp(want, 1 - Math.exp(-dt / .4));   // a new way ahead shows up all at once: eased before the spring
    want.copy(sanft);
    if (m.cut) { off.copy(want); vel.set(0, 0, 0); }
    else if (dt > 0) {                                                        // critically damped spring
      const o = 2 / SMOOTH, k = o * dt, e = 1 / (1 + k + .48 * k * k + .235 * k * k * k);
      x.subVectors(off, want); tmp.copy(x).multiplyScalar(o).add(vel).multiplyScalar(dt);
      vel.addScaledVector(tmp, -o).multiplyScalar(e); off.copy(x.add(tmp).multiplyScalar(e)).add(want);
      if (vel.length() > VMAX) { off.addScaledVector(vel, -(1 - VMAX / vel.length()) * dt); vel.setLength(VMAX); }
    }
    return pos.add(off);
  }
  window.WEG = { weg, koerper, boden, verdeckt,
    tiefe(p, skip) { let s = 99, who = ''; for (const h of list) { if (skip?.includes(h.name)) continue; const v = Math.hypot((p.x - h.c.x) / h.r.x, (p.y - h.c.y) / h.r.y, (p.z - h.c.z) / h.r.z); if (v < s) { s = v; who = h.name; } } return { s, who }; },
    NAH };
}
