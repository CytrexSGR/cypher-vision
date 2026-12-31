// Cypher Vision · 16y-orbit (classic script, island broadcast). The set of the space world: a lived-in deck at the edge of the rift.
// UMBAU.reg('orbit'). Stage 1: the deck of hexagon plates with hatches lit from below, railing, cable runs, fans, cargo, a plant under glass;
// two docking arms where a ship ties up; behind it all the station with its turning ring, asteroids in depth, the slow nebula of the rift,
// the ringed planet with its shadow on the rings and the sun low behind. A break cuts the thrust and things lift a little; the drop brings them down on the beat.
// Kept free for the arcade machines (16y-arcade): |x| 9..20 with z -6..10, and the air above the booth from y 14.
if (window.UMBAU) {
  const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (x, a, b) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  let seed = 4242; const rnd = (a = 0, b = 1) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
  const tick = () => new Promise(r => setTimeout(r, 30));
  const DECK = .08, RAIL = 29.3, DOCKS = [Math.PI * .72, -Math.PI * .72];          // angles from the front (+z); the arms leave the deck at the back
  const SUN = V(.62, .2, -.76).normalize();
  const O = { uT: { value: 0 }, uA: { value: 0 }, uSun: { value: SUN } };

  // ---------------------------------------------------------------- kit: everything of one material in one mesh
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));
  const merge = list => { const pos = [], nor = [], uv = [], col = [];
    for (const [geo, m, color] of list) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); const c = C(color ?? 0xffffff), n = g.attributes.position.count;
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...(g.attributes.uv?.array || new Float32Array(n * 2))); for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b); }
    const out = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) out.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return out; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 16, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
  const torus = (r, t, n = 8, m = 64, arc = TAU) => new THREE.TorusGeometry(r, t, n, m, arc), ball = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
  const tube = (pts, r, seg = 40, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, rad, false);
  const canvas = (w, h, paint, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const at = (a, r, y = 0) => V(Math.sin(a) * r, y, Math.cos(a) * r);
  const atm = (a, r, y, ry = a, rx = 0, rz = 0) => M(Math.sin(a) * r, y, Math.cos(a) * r, rx, ry, rz);
  let metal, paint, lamp, glass;
  const solid = (g, list, mat = paint) => { const m = new THREE.Mesh(merge(list), mat); g.add(m); return m; };

  // ---------------------------------------------------------------- the deck: hexagon plates, seams, bolts, tread plate, wear, lit hatches
  function deckMaps() {
    const S = 2048, px = S / 60, R = 2.6, col = document.createElement('canvas'), hgt = document.createElement('canvas'), rgh = document.createElement('canvas'), emi = document.createElement('canvas');
    for (const c of [col, hgt, rgh, emi]) c.width = c.height = S;
    const [a, h, r, e] = [col, hgt, rgh, emi].map(c => c.getContext('2d'));
    a.fillStyle = '#20232a'; a.fillRect(0, 0, S, S); h.fillStyle = '#404040'; h.fillRect(0, 0, S, S); r.fillStyle = '#8c8c8c'; r.fillRect(0, 0, S, S); e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
    const hex = (g, x, y, rad) => { g.beginPath(); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * rad, y + Math.sin(q) * rad); } g.closePath(); };
    const w = R * Math.sqrt(3); let n = 0;
    for (let row = -9; row <= 9; row++) for (let q = -9; q <= 9; q++) {
      const X = q * w + (row & 1) * w / 2, Z = row * R * 1.5; if (Math.hypot(X, Z) > 32) continue; n++;
      const x = S / 2 + X * px, y = S / 2 + Z * px, rad = R * px, kind = (n * 7 + row * 3 + 100) % 11, tone = rnd(-9, 12);
      a.fillStyle = `rgb(${66 + tone},${71 + tone},${80 + tone})`; hex(a, x, y, rad - 3); a.fill();
      a.lineWidth = 3.5; for (const [w0, f] of [[0, 'rgba(255,205,150,.5)'], [3, 'rgba(0,0,0,.45)']]) { a.strokeStyle = f; a.beginPath(); for (let i = 0; i < 4; i++) { const q = (i + (w0 ? 3 : 0)) / 6 * TAU + Math.PI / 6; a[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * (rad - 6), y + Math.sin(q) * (rad - 6)); } a.stroke(); }
      h.fillStyle = '#9a9a9a'; hex(h, x, y, rad - 5); h.fill(); h.strokeStyle = '#b4b4b4'; h.lineWidth = 4; hex(h, x, y, rad - 11); h.stroke();
      const s = 158 + rnd(-20, 30) | 0; r.fillStyle = `rgb(${s},${s},${s})`; hex(r, x, y, rad - 3); r.fill();
      if (kind === 2 || kind === 6) {                                           // tread plate
        for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const tx = x + i * rad * .14, ty = y + j * rad * .14; if (Math.hypot(tx - x, ty - y) > rad * .7) continue; const rot = (i + j) & 1 ? .78 : -.78;
          for (const [g, f] of [[h, '#e8e8e8'], [a, '#8b919c'], [r, '#5a5a5a']]) { g.save(); g.translate(tx, ty); g.rotate(rot); g.fillStyle = f; g.fillRect(-rad * .05, -rad * .012, rad * .1, rad * .024); g.restore(); } } }
      else if (kind === 4 && Math.hypot(X, Z) > 6) {                            // a hatch with light from below: slats in a frame
        const warm = (row + q) & 1, glow = warm ? '#ff9a3c' : '#38c8ff';
        for (let i = -4; i <= 4; i++) { const yy = y + i * rad * .115, ww = rad * (.95 - Math.abs(i) * .07);
          a.fillStyle = '#0c0e12'; a.fillRect(x - ww / 2, yy - rad * .032, ww, rad * .064); h.fillStyle = '#202020'; h.fillRect(x - ww / 2, yy - rad * .032, ww, rad * .064);
          e.fillStyle = glow; e.globalAlpha = .9 - Math.abs(i) * .12; e.fillRect(x - ww / 2 + 3, yy - rad * .018, ww - 6, rad * .036); e.globalAlpha = 1; }
        h.strokeStyle = '#d8d8d8'; h.lineWidth = 7; hex(h, x, y, rad * .68); h.stroke(); a.strokeStyle = '#9098a6'; a.lineWidth = 5; hex(a, x, y, rad * .68); a.stroke(); }
      else if (kind === 9) { for (const g of [a, h]) { g.strokeStyle = g === a ? '#14161b' : '#303030'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, rad * .42, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x - rad * .42, y); g.lineTo(x + rad * .42, y); g.stroke(); } }
      for (let i = 0; i < 6; i++) { const qa = i / 6 * TAU + Math.PI / 6, bx = x + Math.cos(qa) * rad * .84, by = y + Math.sin(qa) * rad * .84;
        for (const [g, f, s2] of [[h, '#f0f0f0', 6], [a, '#1a1c22', 7], [a, '#9aa0ac', 4]]) { g.fillStyle = f; g.beginPath(); g.arc(bx, by, s2, 0, TAU); g.fill(); } }
    }
    // wear: scratches, polished walkways, dirt in the corners
    for (let i = 0; i < 2600; i++) { const x = rnd(0, S), y = rnd(0, S), l = rnd(8, 70), q = rnd(0, TAU); for (const [g, f] of [[a, `rgba(190,198,212,${rnd(.04, .2)})`], [r, `rgba(30,30,30,${rnd(.15, .5)})`]]) { g.strokeStyle = f; g.lineWidth = rnd(.6, 2); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(q) * l * .5 + 4, y + Math.sin(q) * l * .5, x + Math.cos(q) * l, y + Math.sin(q) * l); g.stroke(); } }
    for (let i = 0; i < 260; i++) { const x = rnd(0, S), y = rnd(0, S), rr = rnd(12, 80), gr = a.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${i % 3 ? '8,8,10' : '70,42,20'},${rnd(.15, .45)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); a.fillStyle = gr; a.fillRect(x - rr, y - rr, rr * 2, rr * 2);
      const g2 = r.createRadialGradient(x, y, 0, x, y, rr); g2.addColorStop(0, 'rgba(230,230,230,.4)'); g2.addColorStop(1, 'rgba(230,230,230,0)'); r.fillStyle = g2; r.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    // painted marks: a yellow and black band round the booth and before the arms
    for (let i = 0; i < 72; i++) { a.strokeStyle = i % 2 ? '#c99a1e' : '#15161a'; a.lineWidth = .45 * px; a.beginPath(); a.arc(S / 2, S / 2, 8.4 * px, i / 72 * TAU, (i + 1) / 72 * TAU); a.stroke(); }
    for (const q of DOCKS) for (let i = -5; i <= 5; i++) { a.save(); a.translate(S / 2 + Math.sin(q) * 25.5 * px, S / 2 + Math.cos(q) * 25.5 * px); a.rotate(-q); a.fillStyle = i & 1 ? '#c99a1e' : '#15161a'; a.fillRect(i * .5 * px, -.5 * px, .5 * px, px); a.restore(); }
    // height -> normals
    const d = h.getImageData(0, 0, S, S).data, nc = document.createElement('canvas'); nc.width = nc.height = S; const ng = nc.getContext('2d'), out = ng.createImageData(S, S), o = out.data;
    const H = (x, y) => d[(clamp(y, 0, S - 1) * S + clamp(x, 0, S - 1)) * 4];
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) { const nx = (H(x - 1, y) - H(x + 1, y)) / 90, ny = (H(x, y + 1) - H(x, y - 1)) / 90, l = Math.hypot(nx, ny, 1);
      o[i] = (nx / l * .5 + .5) * 255; o[i + 1] = (ny / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255; }
    ng.putImageData(out, 0, 0);
    const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    return { map: T(col, true), normalMap: T(nc), roughnessMap: T(rgh), emissiveMap: T(emi, true) };
  }

  let deckMat;
  function buildDeck(g) {
    deckMat = new THREE.MeshStandardMaterial({ ...deckMaps(), metalness: .6, roughness: 1, emissive: 0xffffff, emissiveIntensity: 1.6, envMapIntensity: 1.1 });
    deckMat.color.setScalar(1.5);                                                     // the plates must not drop away behind the lit machines
    const d = new THREE.Mesh(new THREE.CircleGeometry(29.8, 120), deckMat); d.rotation.x = -Math.PI / 2; d.position.y = DECK; d.name = 'orbitdeck'; d.receiveShadow = true; g.add(d);
    // the edge: a thick plated rim with ribs, pipes below it, the railing on top
    const P = [], N = 96;
    P.push([cyl(30.25, 30.25, .9, 120, true), M(0, -.35, 0), 0x3a404c], [torus(30.2, .16, 8, 160), M(0, .12, 0, Math.PI / 2), 0x8a92a2], [torus(30.3, .28, 8, 160), M(0, -.85, 0, Math.PI / 2), 0x2a2e38], [torus(30.6, .1, 6, 160), M(0, -.45, 0, Math.PI / 2), 0x9a6a3a]);
    for (let i = 0; i < 48; i++) P.push([box(.5, 1.2, .35), atm(i / 48 * TAU, 30.35, -.4), i % 4 ? 0x4a5160 : 0xc99a1e]);
    const gap = a => DOCKS.some(d => Math.abs(Math.atan2(Math.sin(a - d), Math.cos(a - d))) < .075);
    for (let i = 0; i < N; i++) { const a = i / N * TAU; if (gap(a)) continue;
      P.push([cyl(.09, .11, 1.7, 8), atm(a, RAIL, .93), 0x8a92a2], [box(.34, .12, .34), atm(a, RAIL, .16), 0x3a404c]);
      if (!gap(a + TAU / N)) { const m = a + Math.PI / N, l = 2 * RAIL * Math.sin(Math.PI / N) + .02; for (const [y, t] of [[1.8, .09], [1.2, .04], [.66, .04]]) P.push([cyl(t, t, l, 6, true), atm(m, RAIL * Math.cos(Math.PI / N), y, m, 0, Math.PI / 2), y > 1.5 ? 0xb8c0d0 : 0x6a7282]); } }
    solid(g, P, metal);
    const L = []; for (let i = 0; i < N; i += 4) { const a = (i + .5) / N * TAU; if (!gap(a)) L.push([box(.7, .07, .1), atm(a, RAIL, 1.68), i % 8 ? 0x38c8ff : 0xff9a3c]); }
    solid(g, L, lamp);
  }

  // ---------------------------------------------------------------- what stands and lies on it
  const floaters = [];                                              // [object, base y, lift, phase]: up a little when the thrust is off
  const floater = (o, lift) => { floaters.push([o, o.position.y, lift, rnd(0, TAU)]); return o; };
  const fans = [];
  function buildProps(g) {
    // cable runs from under the booth to the back, in bundles with clamps; they lie on the deck
    const P = [], cab = [0x14151a, 0x8c2f24, 0x14151a, 0x1f4a7a, 0xb8862a];
    for (const [a, far] of [[Math.PI * .86, 27], [-Math.PI * .86, 27], [Math.PI * .6, 26], [-Math.PI * .55, 26], [Math.PI, 27.5]]) {
      for (let k = -2; k <= 2; k++) { const s = V(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(k * .17), pts = [];
        for (let i = 0; i <= 6; i++) { const r = 7.2 + (far - 7.2) * i / 6, w = Math.sin(i * 1.9 + a * 3 + k * .3) * (i && i < 6 ? .55 : 0); const p = at(a + w / r, r).add(s); pts.push([p.x, DECK + .07, p.z]); }
        P.push([tube(pts, .065, 48, 5), null, cab[k + 2]]); }
      for (let r = 9; r < far; r += 4.2) P.push([box(1.05, .12, .28), atm(a + Math.sin((r - 7.2) / (far - 7.2) * 6 * 1.9 + a * 3) * .55 / r, r, DECK + .1), 0x6a7282]); }
    solid(g, P, paint);
    // fans: a ring in the floor, a grille, blades turning below it
    const blade = []; for (let i = 0; i < 7; i++) blade.push([box(1.25, .04, .42), M(0, 0, 0, 0, i / 7 * TAU).multiply(M(.72, 0, 0, .5)), 0x8a92a2]); blade.push([cyl(.3, .34, .14, 16), null, 0xc99a1e]);
    const bg = merge(blade);
    for (const [x, z] of [[-23, 12], [23, 12], [-6, -23], [6, -23]]) {
      solid(g, [[torus(1.6, .16, 8, 40), M(x, DECK + .1, z, Math.PI / 2), 0x8a92a2], [new THREE.CircleGeometry(1.55, 32), M(x, DECK + .015, z, -Math.PI / 2), 0x08090c]], metal);
      const f = new THREE.Mesh(bg, metal); f.position.set(x, DECK + .09, z); g.add(f); fans.push(f);
      const gr = []; for (let i = -4; i <= 4; i++) gr.push([box(Math.sqrt(1.5 * 1.5 - (i * .33) ** 2) * 2, .05, .06), M(x, DECK + .2, z + i * .33), 0x2a2e38]); solid(g, gr, metal); }
    // cargo: ribbed containers and crates in stacks, strapped
    const skin = canvas(512, 512, (c, w, h) => { c.fillStyle = '#c9ccd2'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 46) { c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, 26, 14, h - 52); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 14, 26, 4, h - 52); }
      c.strokeStyle = '#3a3d44'; c.lineWidth = 26; c.strokeRect(13, 13, w - 26, h - 26); c.fillStyle = '#23262c'; for (const [x, y] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) { c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(20,20,24,.85)'; c.font = 'bold 54px monospace'; c.fillText('CV-07', 60, h - 70); c.fillStyle = '#c99a1e'; for (let i = 0; i < 6; i++) c.fillRect(300 + i * 30, 56, 16, 40);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 4 ? '40,30,20' : '150,80,30'},${rnd(.05, .3)})`; c.fillRect(rnd(0, w), rnd(0, h), rnd(2, 14), rnd(1, 7)); } });
    const cargo = new THREE.MeshStandardMaterial({ vertexColors: true, map: skin, roughness: .55, metalness: .35, emissive: 0xffffff, emissiveMap: skin, emissiveIntensity: .05 });
    const tint = [0xc8603a, 0x3a7a8c, 0xd8b04a, 0x7a8a5a, 0xb8bec8];
    // two groups behind the machines' wings, the deck between them stays open
    const stacks = [[-19.5, -15, .25, 2], [-15, -19, -.15, 1], [-21.8, -8.5, .5, 0], [18.5, -15.5, -.35, 2], [21.9, -8.4, .2, 0], [14.5, -20, -.6, 1]];
    stacks.forEach(([x, z, ry, n], i) => {
      const s = new THREE.Group(); s.position.set(x, DECK, z); s.rotation.y = ry; const low = [];
      low.push([box(3.6, 2.2, 2.4), M(0, 1.1, 0), tint[i % 5]]); if (n === 1) low.push([box(1.6, 1.5, 1.6), M(2.7, .75, .3, 0, .4), tint[(i + 2) % 5]]);
      solid(s, low, cargo); g.add(s);
      if (n > 0) { const top = new THREE.Group(); top.position.set(x, DECK + 2.21, z); top.rotation.y = ry + .12; solid(top, [[box(2.3, 1.5, 1.9), M(0, .75, 0), tint[(i + 1) % 5]]], cargo); g.add(floater(top, .9 + n * .4)); }
      if (n > 1) { const k = new THREE.Group(), p = V(-2.7, 0, .8).applyAxisAngle(V(0, 1, 0), ry); k.position.set(x + p.x, DECK, z + p.z); solid(k, [[cyl(.62, .62, 1.5, 18), M(0, .75, 0), tint[(i + 3) % 5]], [torus(.63, .05, 6, 24), M(0, .4, 0, Math.PI / 2), 0x3a3d44], [torus(.63, .05, 6, 24), M(0, 1.15, 0, Math.PI / 2), 0x3a3d44]], cargo); g.add(floater(k, 1.3)); }
    });
    // consoles with lit screens, a coffee corner of people who work here: stool, mug, a blanket roll
    const Q = [], S2 = [];
    for (const [a, r] of [[Math.PI * .93, 26.6], [-Math.PI * .93, 26.6], [Math.PI * .5, 26.8], [-Math.PI * .43, 26.8]]) {
      const base = atm(a, r, DECK); const put = (geo, m, c, list = Q) => list.push([geo, base.clone().multiply(m), c]);
      put(box(3, 1.2, 1), M(0, .6, 0), 0x3a404c); put(box(3.2, .16, 1.3), M(0, 1.26, -.1, -.28), 0x8a92a2); put(box(2.7, 1.1, .16), M(0, 2.15, .35, -.1), 0x23262c);
      put(box(2.45, .88, .05), M(0, 2.15, .25, -.1), 0x1d6f8a, S2); for (let i = 0; i < 9; i++) put(box(.16, .07, .16), M(-1.1 + i * .27, 1.4, -.35, -.28), [0xff9a3c, 0x38c8ff, 0x8cff66][i % 3], S2);
      put(cyl(.34, .34, .12, 16), M(1.9, .85, -.7), 0x8c2f24); put(cyl(.06, .09, .8, 8), M(1.9, .42, -.7), 0x8a92a2); put(cyl(.13, .11, .28, 12), M(-1.3, 1.45, -.2), 0xe8e4da); put(cyl(.3, .3, 1.2, 12), M(-2.1, .3, 0, 0, 0, Math.PI / 2), 0x4a6a54); }
    solid(g, Q, paint); solid(g, S2, lamp);
    // antennas and floodlight masts at the back
    const A = [], AL = [];
    for (const [a, h] of [[Math.PI * .8, 9], [-Math.PI * .8, 11], [Math.PI * .62, 7], [-Math.PI * .63, 6]]) { const p = at(a, 28.2);
      A.push([cyl(.14, .26, h, 8), M(p.x, h / 2, p.z), 0x6a7282], [box(1.6, .5, .5), M(p.x, h, p.z, 0, a + Math.PI), 0x3a404c], [torus(.55, .05, 6, 20), M(p.x, h * .62, p.z, Math.PI / 2), 0x8a92a2]);
      for (let i = 1; i < 5; i++) A.push([box(.9 - i * .12, .05, .05), M(p.x, h * .55 + i * h * .09, p.z, 0, a), 0x8a92a2]);
      const q = at(a, 27.9); AL.push([box(1.35, .3, .1), M(q.x, h, q.z, 0, a + Math.PI), 0xfff0d0], [ball(.14, 8, 6), M(p.x, h + .5, p.z), 0xff5a40]); }
    solid(g, A, metal); solid(g, AL, lamp);
    // the plant under its glass dome: somebody waters it
    const dome = new THREE.Group(); dome.position.set(-25.4, DECK, -4.5); g.add(dome);
    const B = [[cyl(2.7, 3, .7, 32), M(0, .35, 0), 0x6a7282], [torus(2.72, .14, 8, 48), M(0, .72, 0, Math.PI / 2), 0xc99a4a], [cyl(2.45, 2.45, .1, 32), M(0, .7, 0), 0x2a1c12], [cyl(.17, .3, 2.1, 8), M(.2, 1.7, 0, 0, 0, -.1), 0x6a4a2a]];
    for (let i = 0; i < 4; i++) { const a = i * 1.7; B.push([tube([[.25, 2 + i * .2, 0], [.25 + Math.cos(a) * .6, 2.6 + i * .2, Math.sin(a) * .6], [.25 + Math.cos(a) * 1.2, 2.9 + i * .15, Math.sin(a) * 1.2]], .06, 8, 5), null, 0x6a4a2a]); }
    for (let i = 0; i < 260; i++) { const a = rnd(0, TAU), u = rnd(-1, 1), r = Math.cbrt(rnd()) * 1.55, k = Math.sqrt(1 - u * u); B.push([ball(rnd(.11, .24), 6, 4), M(.25 + Math.cos(a) * k * r, 3.15 + u * r * .62, Math.sin(a) * k * r, 0, a, 0, 1, .45, 1), [0x3f8a44, 0x5aa84e, 0x2f6e3c, 0x86c25a][i % 4]]); }
    for (let i = 0; i < 70; i++) { const a = rnd(0, TAU), r = Math.sqrt(rnd()) * 2.2; B.push([cyl(.01, .07, rnd(.3, .8), 5), M(Math.cos(a) * r, .95, Math.sin(a) * r, rnd(-.4, .4), 0, rnd(-.4, .4)), 0x6aa84a]); if (i % 7 === 0) B.push([ball(.13, 8, 6), M(Math.cos(a) * r, 1.3, Math.sin(a) * r), 0xffb04a]); }
    solid(dome, B, paint);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(2.7, 48, 24, 0, TAU, 0, Math.PI / 2), glass); gl.position.y = .72; gl.scale.y = 1.75; gl.renderOrder = 4; dome.add(gl);
    const ribs = []; for (let i = 0; i < 4; i++) ribs.push([torus(2.72, .045, 5, 40, Math.PI), M(0, .72, 0, 0, i / 4 * Math.PI, 0, 1, 1.75, 1), 0xc99a4a]); solid(dome, ribs, metal);
    solid(dome, [[torus(2.1, .06, 6, 40), M(0, .78, 0, Math.PI / 2), 0xffd9a0]], lamp);
  }

  // a little service robot drives round the outer ledge, looks over the plates and moves on: rounded shell, treaded wheels, jointed arm, a lens that looks about
  let robot, roboHead, roboA = 2.6;
  const roboArm = [], roboWheels = [];
  function buildRobot(g) {
    const worn = canvas(512, 512, (c, w, h) => { c.fillStyle = '#e8e8e8'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 22; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(8, 44), gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${i % 3 ? '40,34,28' : '140,70,30'},${rnd(.12, .32)})`); gr.addColorStop(1, 'rgba(60,40,30,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let i = 0; i < 110; i++) { c.strokeStyle = i % 2 ? `rgba(255,255,255,${rnd(.4, .9)})` : `rgba(30,26,22,${rnd(.3, .8)})`; c.lineWidth = rnd(1, 3); const x = rnd(0, w), y = rnd(0, h); c.beginPath(); c.moveTo(x, y); c.lineTo(x + rnd(-40, 40), y + rnd(-14, 14)); c.stroke(); }
      for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(80,44,22,.6)'; c.fillRect(rnd(0, w), rnd(0, h), rnd(3, 16), rnd(2, 8)); } });
    const shell = new THREE.MeshStandardMaterial({ vertexColors: true, map: worn, roughness: .46, metalness: .4, emissive: 0xffffff, emissiveMap: worn, emissiveIntensity: .12 });
    const round = (w, h, d, r = .12) => { const q = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; q.moveTo(-x, -h / 2 + r * .2); q.lineTo(x, -h / 2 + r * .2); q.absarc(x, -y, r * .8, -Math.PI / 2, 0); q.absarc(x, y, r * .8, 0, Math.PI / 2); q.absarc(-x, y, r * .8, Math.PI / 2, Math.PI); q.absarc(-x, -y, r * .8, Math.PI, Math.PI * 1.5);
      const e = new THREE.ExtrudeGeometry(q, { depth: d - 2 * r, bevelThickness: r, bevelSize: r * .2, bevelSegments: 3, curveSegments: 8 }); e.translate(0, 0, -(d - 2 * r) / 2); return e; };
    robot = new THREE.Group(); robot.name = 'orbitbot'; g.add(robot);
    const B = [[round(1.55, .55, .92), M(0, .66, 0), 0xd8a020], [round(1.0, .34, .78, .1), M(-.14, 1.08, 0), 0xdcd8ce], [round(.36, .2, .5, .06), M(-.62, 1.3, 0), 0xc8603a]];
    const P = [[box(1.2, .14, .5), M(0, .34, 0), 0x2a2e36], [cyl(.16, .2, .16, 16), M(.34, 1.3, 0), 0x6a7282], [cyl(.06, .06, .3, 8), M(.34, 1.45, 0), 0xb8c0d0], [cyl(.17, .19, .14, 16), M(-.2, 1.3, .14), 0x8a92a2]];
    for (let i = 0; i < 5; i++) P.push([box(.05, .24, .04), M(-.45 + i * .11, .68, .47), 0x1a1c22]);
    for (const x of [-.66, .66]) for (const y of [.5, .84]) for (const z of [-.47, .47]) P.push([ball(.035, 6, 4), M(x, y, z), 0x8a92a2]);
    for (let i = 0; i < 6; i++) P.push([box(.09, .07, .02), M(.18 + i * .09, .46, .47, 0, 0, -.7), i & 1 ? 0x15161a : 0xf0c030]);
    P.push([tube([[-.6, 1.2, -.3], [-.9, 1.05, -.42], [-.85, .65, -.5], [-.5, .5, -.48]], .035, 16, 5), null, 0x15161a], [tube([[-.3, 1.27, .3], [0, 1.5, .42], [.25, 1.28, .28]], .03, 14, 5), null, 0x8c2f24]);
    solid(robot, B, shell); solid(robot, P, metal);
    solid(robot, [[ball(.075, 10, 8), M(-.62, 1.5, 0), 0xff9a3c], [box(.02, .09, .2), M(.79, .7, .22), 0xfff0c8], [box(.02, .09, .2), M(.79, .7, -.22), 0xfff0c8], [box(.02, .06, .24), M(-.79, .66, 0), 0xff4a30]], lamp);
    // wheels: rubber with a tread, hub and nuts
    const W = [[cyl(.25, .25, .2, 24), M(0, 0, 0, Math.PI / 2), 0x17181c], [torus(.25, .035, 6, 24), M(0, 0, .09), 0x17181c], [torus(.25, .035, 6, 24), M(0, 0, -.09), 0x17181c]];
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; W.push([box(.075, .07, .25), M(Math.cos(a) * .285, Math.sin(a) * .285, 0, 0, 0, a - Math.PI / 2 + .25), 0x23252b]); }
    for (const z of [-.11, .11]) { W.push([cyl(.14, .14, .04, 18), M(0, 0, z, Math.PI / 2), 0x8a92a2], [cyl(.055, .055, .09, 8), M(0, 0, z * 1.1, Math.PI / 2), 0xd8a020]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; W.push([ball(.02, 5, 3), M(Math.cos(a) * .1, Math.sin(a) * .1, z * 1.25), 0x2a2e36]); } }
    const wg = merge(W);
    for (const x of [-.55, .55]) for (const z of [-.55, .55]) { const m = new THREE.Mesh(wg, metal); m.position.set(x, .32, z); robot.add(m); roboWheels.push(m); }
    // head with the lens
    roboHead = new THREE.Group(); roboHead.position.set(.34, 1.68, 0); robot.add(roboHead);
    solid(roboHead, [[round(.46, .36, .48, .08), M(), 0xdcd8ce], [round(.3, .07, .52, .025), M(.03, .2, 0), 0xd8a020]], shell);
    solid(roboHead, [[cyl(.15, .17, .14, 24), M(.27, 0, 0, 0, 0, -Math.PI / 2), 0x3a404c], [torus(.14, .028, 8, 24), M(.345, 0, 0, 0, Math.PI / 2), 0xb8c0d0], [ball(.11, 20, 14), M(.31, 0, 0, 0, 0, 0, .55, 1, 1), 0x0a1420], [cyl(.045, .045, .09, 10), M(.24, -.09, .19, 0, 0, -Math.PI / 2), 0x2a2e36]], metal);
    solid(roboHead, [[torus(.075, .012, 6, 24), M(.372, 0, 0, 0, Math.PI / 2), 0x58d8ff], [ball(.022, 8, 6), M(.376, .035, .035), 0xe8ffff], [ball(.028, 6, 4), M(.29, -.09, .19), 0x8cff66]], lamp);
    // arm: shoulder, elbow, wrist with two fingers
    const limb = (parent, at0, len) => { const j = new THREE.Group(); j.position.copy(at0); parent.add(j);
      solid(j, [[cyl(.1, .1, .2, 14), M(0, 0, 0, Math.PI / 2), 0xd8a020], [cyl(.035, .035, .23, 8), M(0, 0, 0, Math.PI / 2), 0x2a2e36], [box(len, .09, .1), M(len / 2, 0, 0), 0x8a92a2], [cyl(.028, .028, len * .6, 8), M(len * .5, .085, 0, 0, 0, Math.PI / 2), 0xd8e0ea]], metal); roboArm.push(j); return j; };
    const sh = limb(robot, V(-.2, 1.4, .14), .62), el = limb(sh, V(.62, 0, 0), .55), wr = limb(el, V(.55, 0, 0), .16);
    solid(wr, [[box(.05, .24, .12), M(.17, 0, 0), 0x3a404c], [box(.2, .035, .09), M(.27, .1, 0, 0, 0, -.2), 0xb8c0d0], [box(.2, .035, .09), M(.27, -.1, 0, 0, 0, .2), 0xb8c0d0]], metal);
    robot.scale.setScalar(1.15);
  }
  function drive(t, dt) {
    const work = smooth(Math.sin(t * .17), .55, .8), go = dt * .03 * (1 - work); roboA += go;
    robot.position.copy(at(roboA, 30.15, .12)); robot.rotation.y = roboA;
    for (const w of roboWheels) w.rotation.z -= go * 30.15 / (.32 * 1.15);
    const [sh, el, wr] = roboArm, dab = work * Math.sin(t * 2.2);                 // folded while driving, down to the plates at work
    sh.rotation.z = 1.25 - .75 * work + .08 * dab; el.rotation.z = -2.35 + 1.1 * work; wr.rotation.z = .9 - 1.9 * work + .25 * dab; wr.rotation.x = work * Math.sin(t * .8);
    roboHead.rotation.set(0, Math.sin(t * .43) * .7 * (1 - work), -.4 * work);
  }

  // ---------------------------------------------------------------- two docking arms, a ship ties up at each
  const ships = [];
  function buildDocks(g) {
    DOCKS.forEach((a, i) => {
      const P = [], L = [], base = atm(a, 0, 0);
      const put = (geo, m, c, list = P) => list.push([geo, base.clone().multiply(m), c]);
      put(box(3, .35, 15), M(0, -.15, 37), 0x4a5160);                                      // the walkway, outward from the rim
      for (const x of [-1.45, 1.45]) { put(cyl(.16, .16, 15, 8), M(x, -1.5, 37, Math.PI / 2), 0x8a92a2); put(cyl(.05, .05, 15, 6), M(x, 1.05, 37, Math.PI / 2), 0xb8c0d0);
        for (let z = 30; z <= 44; z += 2) { put(box(.1, 1.2, .1), M(x, .5, z), 0x6a7282); put(cyl(.07, .07, 1.95, 6), M(x, -.82, z + 1, .82), 0x6a7282); put(box(.18, .09, .5), M(x, .08, z), i ? 0xff9a3c : 0x38c8ff, L); } }
      put(torus(3, .5, 10, 40), M(0, 1.2, 45.4), 0x8a92a2); put(torus(3, .12, 6, 40), M(0, 1.2, 44.9), i ? 0xff9a3c : 0x38c8ff, L);
      for (let k = 0; k < 3; k++) { const q = k * TAU / 3 + .5; put(box(.5, 1.5, 1.4), M(Math.cos(q) * 3, 1.2 + Math.sin(q) * 3, 45.6, 0, 0, q - Math.PI / 2), 0xc99a1e); }
      solid(g, P, metal); solid(g, L, lamp);
      // the ship: nose to the clamp, comes from far out as the set arrives
      const s = new THREE.Group(), H = [], HL = [], c = i ? 0xc8603a : 0x3a7a8c;
      H.push([cyl(2.2, 2.6, 9, 20), M(0, 0, 0, Math.PI / 2), 0xb8bec8], [cyl(.9, 2.2, 3, 20), M(0, 0, -6, -Math.PI / 2), c], [cyl(1.2, 1.2, 1.4, 16), M(0, 0, -8, Math.PI / 2), 0x8a92a2], [ball(1.3), M(0, 1.7, -2.6, 0, 0, 0, 1, .7, 1.6), 0x14303c],
        [box(13, .25, 3.2), M(0, -.4, 1.6), c], [box(.25, 3.2, 2.6), M(0, 2.6, 3.2, .3), c]);
      for (const x of [-6.2, 6.2]) H.push([cyl(.8, .9, 4.6, 14), M(x, -.4, 1.8, Math.PI / 2), 0x6a7282]);
      for (let z = -3; z <= 3; z += 2) H.push([torus(2.45, .1, 6, 28), M(0, 0, z), 0x4a5160]);
      for (let z = -3.4; z <= 2.6; z += 1.1) for (const x of [-2.4, 2.4]) HL.push([box(.08, .34, .5), M(x, .35, z), 0xffd890]);
      solid(s, H, metal); solid(s, HL, lamp);
      const fm = new THREE.MeshBasicMaterial({ color: 0x63c8ff, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false });
      s.add(new THREE.Mesh(merge([-6.2, 6.2, 0].map(x => [new THREE.ConeGeometry(x ? .65 : 1.5, x ? 3.4 : 4.6, 16, 1, true), M(x, x ? -.4 : 0, x ? 5.8 : 7, Math.PI / 2)])), fm));
      s.rotation.y = a; g.add(s); ships.push({ s, fm, a, ph: i * 2.3 });
    });
  }

  // ---------------------------------------------------------------- the keel: what holds the deck up, with its engines (they rest in a break)
  const thrust = [];
  function buildKeel(g) {
    const P = [], L = [];
    P.push([cyl(29.6, 21, 4, 72, true), M(0, -2.8, 0), 0x3a4252], [torus(21, .7, 8, 96), M(0, -4.8, 0, Math.PI / 2), 0x6a7282], [cyl(21, 11, 4.5, 48, true), M(0, -7.05, 0), 0x2c323e], [cyl(11, 7, 4, 32), M(0, -11.3, 0), 0x4a5262], [torus(11, .5, 8, 64), M(0, -9.3, 0, Math.PI / 2), 0x9a6a3a]);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; P.push([box(.6, 5.6, .8), atm(a, 25.2, -2.9, a, -1.13), i % 3 ? 0x5a6274 : 0xc99a1e]); L.push([box(1.6, .28, .12), atm(a + TAU / 48, 25.7, -2.7, a + TAU / 48, -1.13), i % 2 ? 0xffd28a : 0x38c8ff]); }
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; L.push([box(.9, .35, .12), atm(a, 16.3, -7, a, -.84), i % 5 ? 0xffd28a : 0xff5a40]); }
    solid(g, P, metal); solid(g, L, lamp);
    const glow = (color, o) => { const m = new THREE.ShaderMaterial({ uniforms: { uO: { value: 0 }, uC: { value: C(color) }, uT: O.uT }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vN, vV; varying vec2 vU; void main(){ vU = uv; vec4 p = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = -p.xyz; gl_Position = projectionMatrix*p; }',
        fragmentShader: `uniform float uO, uT; uniform vec3 uC; varying vec3 vN, vV; varying vec2 vU;
          void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 2.5)*pow(vU.y, 2.2)*(.9 + .1*sin(vU.y*14. + uT*5.));
            gl_FragColor = vec4(uC, a*uO);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` }); thrust.push({ m, o }); return m; };
    const flame = glow(0x3a9cff, .75), core = glow(0xc8ecff, .8);
    const N = [], F = [], K = [];
    for (let i = 0; i < 7; i++) { const a = i / 6 * TAU, r = i < 6 ? 14.5 : 0, y = i < 6 ? -8.6 : -13.6, R = i < 6 ? 2 : 3.4, x = Math.sin(a) * r, z = Math.cos(a) * r;
      N.push([cyl(R * .75, R, 2.4, 24, true), M(x, y, z), 0x8a92a2], [torus(R, .18, 6, 32), M(x, y - 1.2, z, Math.PI / 2), 0x6a7282], [new THREE.CircleGeometry(R * .7, 24), M(x, y, z, Math.PI / 2), 0x123048]);
      F.push([cyl(R * .9, R * .25, R * 4.6, 24, true), M(x, y - 1.2 - R * 2.3, z)]); K.push([cyl(R * .5, R * .1, R * 2.4, 16, true), M(x, y - 1.2 - R * 1.2, z)]);
      const sm = new THREE.SpriteMaterial({ map: DOT, color: 0x4ab4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), sp = new THREE.Sprite(sm); sp.position.set(x, y - 1.8, z); sp.scale.setScalar(R * 3.4); g.add(sp); thrust.push({ sm, o: .55 }); }
    solid(g, N, metal); g.add(new THREE.Mesh(merge(F), flame), new THREE.Mesh(merge(K), core));
  }

  // ---------------------------------------------------------------- the sky of this set: nebula and stars on a dome, the sun, the planet, the station, rocks
  const NOISE = `float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y), f.z); }
    float fbm(vec3 p){ float v = 0., a = .5; for(int i = 0; i < 5; i++){ v += a*n3(p); p = p*2.03 + 7.1; a *= .5; } return v; }`;
  const END = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>`;
  let sky, planet, station, ring, sunSpr, sunLight, rocks = [], planetRing;
  function buildSky(g) {
    sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ uniforms: O, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: NOISE + `uniform float uT, uA; uniform vec3 uSun; varying vec3 vD;
        void main(){ vec3 d = normalize(vD);
          vec3 c = mix(vec3(.004,.006,.018), vec3(.012,.022,.055), smoothstep(-.6,.7,d.y));
          // the rift: a long torn band of cloud, leaning, drawing slowly past
          vec3 q = d*3.2 + vec3(uT*.006, uT*.002, 0.); float w = fbm(q*1.3); float n = fbm(q*2.1 + w*2.2);
          float axis = d.x - .22*d.y - .18 + (fbm(d*2.4 + 3.)-.5)*.55; float band = exp(-axis*axis*9.) * smoothstep(.1, .6, -d.z + .35);
          c += mix(vec3(.05,.2,.42), vec3(.45,.13,.3), smoothstep(.35,.7,w)) * pow(n, 2.2) * (band*2.2 + .22);
          c += vec3(.9,.55,.25) * pow(max(fbm(q*4. + n*2.)-.42, 0.), 1.5) * band * 2.4;
          c *= 1. - .6*smoothstep(.45,.75, fbm(q*3.4+11.))*band;                             // dark dust lanes
          // stars, two sizes, standing still
          for(int k = 0; k < 2; k++){ float sc = k == 0 ? 190. : 90.; vec3 p = d*sc, i = floor(p), f = fract(p) - .5; float h = h3(i);
            float on = step(k == 0 ? .982 : .993, h); c += on * smoothstep(k == 0 ? .32 : .28, 0., length(f)) * mix(vec3(.7,.8,1.), vec3(1.,.86,.66), h3(i+3.)) * (k == 0 ? .55 : 1.3); }
          float s = max(dot(d, uSun), 0.); c += vec3(1.,.72,.42) * (pow(s, 900.)*1.6 + pow(s, 60.)*.22 + pow(s, 8.)*.05);
          gl_FragColor = vec4(c, uA); ${END} }` }));
    sky.renderOrder = -20; sky.frustumCulled = false; g.add(sky);
    // the ringed planet: lit from the low sun, the rings throw their shadow on it and it throws its own on the rings
    const PR = 74, PU = { ...O, uC: { value: V() }, uN: { value: V(0, 1, 0) } };
    planet = new THREE.Group(); planet.position.set(-310, 96, -520); g.add(planet);
    const tilt = new THREE.Euler(-1.28, .34, 0), N = V(0, 0, 1).applyEuler(tilt);
    const body = new THREE.Mesh(new THREE.SphereGeometry(PR, 72, 48), new THREE.ShaderMaterial({ uniforms: PU, fog: false, transparent: true,
      vertexShader: `varying vec3 vN, vW, vO, vView; void main(){ vO = position; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vView = cameraPosition - w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: NOISE + `uniform float uT, uA; uniform vec3 uSun, uC, uN; varying vec3 vN, vW, vO, vView;
        void main(){ vec3 n = normalize(vN), v = normalize(vView); float lat = dot(n, uN);
          float warp = fbm(vO*.035 + vec3(uT*.004,0.,0.)); float b = fbm(vec3(lat*9. + warp*1.6, warp, 2.));
          vec3 c = mix(vec3(.13,.09,.16), vec3(.72,.5,.3), smoothstep(.3,.68,b)); c = mix(c, vec3(.86,.78,.66), smoothstep(.55,.72,fbm(vec3(lat*22.+warp*2., 5., warp*3.))));
          c = mix(c, vec3(.2,.42,.55), smoothstep(.55,.9,abs(lat))); c *= .85 + .3*fbm(vO*.14);
          float d = dot(n, uSun); float light = smoothstep(-.12,.6,d);
          float t = dot(uC - vW, uN) / dot(uSun, uN); float sh = 1.; if(t > 0.){ float r = length(vW + uSun*t - uC)/${PR}.; sh = 1. - .72*smoothstep(1.34,1.4,r)*smoothstep(2.35,2.25,r)*(.6+.4*sin(r*38.)); }
          float rim = pow(1. - max(dot(n,v),0.), 3.);
          vec3 o = c*(.035 + light*1.05*sh) + vec3(.35,.55,1.)*rim*(.12 + light*.7) + vec3(1.,.45,.2)*exp(-d*d*30.)*.12;
          gl_FragColor = vec4(o, uA); ${END} }` }));
    body.renderOrder = -12; planet.add(body);
    planetRing = new THREE.Mesh(new THREE.RingGeometry(PR * 1.32, PR * 2.38, 160, 1), new THREE.ShaderMaterial({ uniforms: PU, fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vP; varying vec3 vW; void main(){ vP = position.xy; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: NOISE + `uniform float uA; uniform vec3 uSun, uC; varying vec2 vP; varying vec3 vW;
        void main(){ float r = length(vP)/${PR}.; float band = n3(vec3(r*26.,1.,1.))*.6 + n3(vec3(r*90.,4.,2.))*.4; float gap = 1. - smoothstep(.035,.015,abs(r-1.93));
          float a = smoothstep(1.32,1.4,r)*smoothstep(2.38,2.24,r)*(.25 + .85*band)*gap;
          vec3 oc = uC - vW; float t = dot(oc, uSun); float miss = length(oc - uSun*t)/${PR}.; float sh = t > 0. ? smoothstep(.96, 1.04, miss) : 1.;
          vec3 c = mix(vec3(.5,.36,.26), vec3(.95,.86,.7), band) * (.07 + .98*sh);
          gl_FragColor = vec4(c, a*.9*uA); ${END} }` }));
    planetRing.rotation.copy(tilt); planetRing.renderOrder = -11; planet.add(planetRing);
    PU.uC.value.copy(planet.position); PU.uN.value.copy(N); planet.userData.U = PU;
  }

  function buildStation(g) {
    station = new THREE.Group(); station.position.set(128, 34, -150); station.rotation.set(.1, -.5, .12); g.add(station);
    const hull = canvas(512, 256, (c, w, h) => { c.fillStyle = '#9aa0ac'; c.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { const v = rnd(110, 190) | 0; c.fillStyle = `rgb(${v},${v + 4},${v + 12})`; c.fillRect(rnd(0, w), rnd(0, h), rnd(10, 60), rnd(6, 30)); }
      c.strokeStyle = 'rgba(20,24,32,.6)'; for (let x = 0; x < w; x += 32) c.strokeRect(x, 0, 32, h); c.strokeRect(0, h / 2 - 20, w, 40); });
    const win = canvas(1024, 64, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let x = 4; x < w; x += 14) for (const y of [18, 38]) if (rnd() < .62) { c.fillStyle = rnd() < .75 ? '#ffd28a' : '#8ad8ff'; c.fillRect(x, y, 8, 9); } });
    const sm = new THREE.MeshStandardMaterial({ vertexColors: true, map: hull, metalness: .65, roughness: .42, emissive: 0x0a0e18, fog: false });
    const wm = new THREE.MeshBasicMaterial({ map: win, color: 0xffffff, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    ring = new THREE.Group(); station.add(ring);
    const R = [[torus(34, 3.6, 14, 96), null, 0xffffff], [torus(34, 4.0, 6, 24), M(0, 0, 0, 0, 0, 0, 1, 1, .25), 0x8a7a5a], [torus(27, .8, 8, 72), null, 0x8a92a2]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; R.push([cyl(1.1, 1.1, 30, 10), M(Math.cos(a) * 17, Math.sin(a) * 17, 0, 0, 0, a - Math.PI / 2), 0xb8bec8], [box(7, 5.5, 9.5), M(Math.cos(a) * 34, Math.sin(a) * 34, 0, 0, 0, a), i % 2 ? 0xc8603a : 0xd8dce4]); }
    solid(ring, R, sm);
    ring.add(new THREE.Mesh(cyl(37.65, 37.65, 2.6, 96, true).rotateX(Math.PI / 2), wm));
    for (const z of [-3.66, 3.66]) { const f = new THREE.Mesh(new THREE.RingGeometry(32.6, 35.4, 96), wm); f.position.z = z; ring.add(f); }
    const H = [[cyl(6, 6, 26, 24), M(0, 0, 0, Math.PI / 2), 0xffffff], [cyl(3, 6, 7, 24), M(0, 0, 16, Math.PI / 2), 0x8a92a2], [cyl(6, 3.5, 6, 24), M(0, 0, -16, Math.PI / 2), 0x8a92a2], [ball(3.6), M(0, 0, 21), 0xd8dce4], [cyl(.5, .5, 30, 8), M(0, 0, -34, Math.PI / 2), 0x8a92a2], [ball(6, 24, 16), M(0, 0, -33, 0, 0, 0, 1, 1, .5), 0xc99a4a]];
    solid(station, H, sm);
    const cells = canvas(256, 128, (c, w, h) => { c.fillStyle = '#c9a04a'; c.fillRect(0, 0, w, h); for (let x = 3; x < w; x += 32) for (let y = 3; y < h; y += 21) { c.fillStyle = `rgb(20,${34 + rnd(0, 26) | 0},${80 + rnd(0, 50) | 0})`; c.fillRect(x, y, 28, 17); } });
    const pm = new THREE.MeshStandardMaterial({ map: cells, metalness: .8, roughness: .25, emissive: 0x0a1430, side: THREE.DoubleSide, fog: false });
    for (const s of [-1, 1]) { for (const x of [13, 27]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(12, 22), pm); p.position.set(s * x, 0, -23); p.rotation.x = -.5; station.add(p); }
      solid(station, [[cyl(.5, .5, 30, 8), M(s * 18, 0, -23, 0, 0, Math.PI / 2), 0x8a92a2]], sm); }
    ring.userData.win = wm;
  }

  function buildRocks(g) {
    const rockTex = canvas(512, 512, (c, w, h) => { c.fillStyle = '#6a625a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = rnd(50, 140) | 0; c.fillStyle = `rgba(${v + 10},${v},${v - 8},${rnd(.2, .7)})`; c.beginPath(); c.arc(rnd(0, w), rnd(0, h), rnd(1, 14), 0, TAU); c.fill(); }
      for (let i = 0; i < 90; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(5, 30); c.fillStyle = 'rgba(20,16,14,.55)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(190,175,155,.45)'; c.lineWidth = r * .18; c.beginPath(); c.arc(x, y, r, .2, 2.6); c.stroke(); } });
    const mat = new THREE.MeshStandardMaterial({ map: rockTex, bumpMap: rockTex, bumpScale: 2.5, roughness: .95, metalness: .05, color: 0xc4c8d8, fog: false, emissive: 0x2a3050, emissiveMap: rockTex });
    const shape = k => { const geo = new THREE.IcosahedronGeometry(1, 4), p = geo.attributes.position, v = V(), f = [rnd(1.3, 2.4), rnd(1.3, 2.4), rnd(3, 4.5)];
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * f[0] + k) * Math.cos(v.y * f[1] - k) * .28 + Math.sin(v.z * f[2] + v.x * 2) * .14 + Math.sin(v.y * 7.3 + v.z * 5.1 + k) * .05 - Math.max(0, Math.sin(v.x * 4.1 + k) * Math.sin(v.y * 3.7) * Math.sin(v.z * 4.6)) * .3; v.multiplyScalar(1 + n); p.setXYZ(i, v.x * 1.25, v.y * .8, v.z); }
      geo.computeVertexNormals(); return geo; };
    for (let k = 0; k < 3; k++) {
      const im = new THREE.InstancedMesh(shape(k * 2.1), mat, 40), list = [];
      for (let i = 0; i < 40; i++) { const depth = i < 6 ? 0 : i < 20 ? 1 : 2, a = rnd(.3, TAU - .3), r = [rnd(46, 70), rnd(90, 190), rnd(240, 520)][depth];
        const x = Math.sin(a) * r, z = Math.cos(a) * r, y = depth ? rnd(-90, 80) : rnd(-34, -6);
        const q = V(x, y, z > 20 ? -z : z); if (q.y > -8 && q.z < 20 && q.z > -230 && Math.abs(q.x) < 95) q.x = (q.x < 0 ? -1 : 1) * (95 + Math.abs(q.x) * .6);
        list.push({ p: q, s: [rnd(1.2, 4.5), rnd(1.6, 6), rnd(2, 10)][depth], e: new THREE.Euler(rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)), w: rnd(-.09, .09), ph: rnd(0, TAU) }); }
      im.frustumCulled = false; g.add(im); rocks.push({ im, list });
    }
  }

  // ---------------------------------------------------------------- stage 2: two loading cranes reach out from the rim, satellites unfold their sails
  const cranes = [], sats = [];
  let s2 = 0, s3 = 0;
  function buildStage2(near, far) {
    for (const side of [-1, 1]) {
      const root = new THREE.Group(); root.position.copy(at(side * Math.PI * .66, 28.6, DECK)); root.rotation.y = side * Math.PI * .66; root.scale.setScalar(1.55); near.add(root);
      solid(root, [[cyl(1.1, 1.4, 1.1, 20), M(0, .55, 0), 0x4a5160], [torus(1.15, .12, 6, 28), M(0, 1.1, 0, Math.PI / 2), 0xc99a1e]], metal);
      const seg = (parent, len, r, c) => { const j = new THREE.Group(); parent.add(j); solid(j, [[ball(r * 1.7), M(0, 0, 0), 0xc99a1e], [cyl(r, r, len, 12), M(0, len / 2, 0), c], [cyl(r * .35, r * .35, len * .8, 8), M(r * 1.5, len / 2, 0), 0xb8c0d0]], metal);
        const l = []; for (let y = 1; y < len; y += 1.6) l.push([torus(r * 1.06, .05, 4, 16), M(0, y, 0, Math.PI / 2), 0xffd28a]); solid(j, l, lamp); return j; };
      const a = seg(root, 7, .42, 0x8a92a2); a.position.y = 1.2;
      const b = seg(a, 6.5, .32, 0xb8bec8); b.position.y = 7;
      const hand = new THREE.Group(); hand.position.y = 6.5; b.add(hand);
      solid(hand, [[ball(.5), null, 0xc99a1e], [box(2.2, .2, .5), M(0, .5, 0), 0x6a7282], [box(.18, 1.3, .4), M(-1, 1.1, 0), 0x6a7282], [box(.18, 1.3, .4), M(1, 1.1, 0), 0x6a7282]], metal);
      solid(hand, [[box(1.7, 1.2, 1.4), M(0, 1.3, 0), side < 0 ? 0x3a7a8c : 0xc8603a]], paint);
      cranes.push({ a, b, hand, side });
    }
    const cells = canvas(256, 128, (c, w, h) => { c.fillStyle = '#c9a04a'; c.fillRect(0, 0, w, h); for (let x = 3; x < w; x += 25) for (let y = 3; y < h; y += 31) { c.fillStyle = `rgb(18,${40 + rnd(0, 30) | 0},${96 + rnd(0, 60) | 0})`; c.fillRect(x, y, 21, 27); } });
    const sm = new THREE.MeshStandardMaterial({ map: cells, metalness: .7, roughness: .28, emissive: 0xffffff, emissiveMap: cells, emissiveIntensity: .35, side: THREE.DoubleSide, fog: false });
    for (const [x, y, z, sc] of [[-92, 40, -55, 1.4], [96, 12, -25, 1.1], [-108, 74, -120, 2], [104, 72, -90, 1.6]]) {
      const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(sc); far.add(g);
      solid(g, [[box(2, 2, 2.6), M(), 0xc99a4a], [cyl(.12, .12, 3, 6), M(0, 2, 0), 0xb8c0d0], [new THREE.SphereGeometry(1.1, 20, 8, 0, TAU, 0, .9), M(0, 3.6, 0, Math.PI), 0xe8e4da]], metal);
      const sails = [-1, 1].map(side => { const h = new THREE.Group(); h.position.x = side * 1.1; g.add(h); const parts = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), sm); h.add(m); return m; });
        solid(h, [[cyl(.07, .07, 1, 6), M(side * .5, 0, 0, 0, 0, Math.PI / 2), 0xb8c0d0]], metal); return { side, parts }; });
      sats.push({ g, sails, ph: rnd(0, TAU), y });
    }
  }
  function stage2(t, k) {
    for (const c of cranes) { const u = smooth(s2, 0, 1), w = Math.sin(t * .23 + c.side) * .12 * u;          // folded flat along the rim, then up and out over the edge
      c.a.rotation.set(-.15 + u * .75 + w, 0, c.side * (1.45 * (1 - u) + .12)); c.b.rotation.set(u * .9 - w, 0, c.side * 2.75 * (1 - u)); c.hand.rotation.y = t * .2 * u; }
    for (const q of sats) { const u = smooth(s2, 0, 1); q.g.rotation.set(.35, t * .05 + q.ph, .1); q.g.position.y = q.y + Math.sin(t * .13 + q.ph) * 1.2;
      for (const S of q.sails) S.parts.forEach((m, i) => { const open = smooth(u, i * .22, .55 + i * .22); m.position.set(S.side * (1.6 + i * 2.7 * open), 0, i * .06); m.rotation.y = (1 - open) * (i & 1 ? 1.45 : -1.45); }); }
  }

  // ---------------------------------------------------------------- stage 3: the station lights up and swarms of little gliders come out
  let halo, gliders, trails; const swarm = [];
  function buildStage3(far) {
    halo = new THREE.Group(); ring.add(halo);
    const hm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const P = [[torus(39.4, .28, 6, 128), null, 0x58c8ff], [torus(27, 1.0, 6, 96), null, 0xffa050]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P.push([box(26, .5, 2.6), M(Math.cos(a) * 17, Math.sin(a) * 17, 0, 0, 0, a), i % 2 ? 0xffd28a : 0x8ad8ff]); }
    halo.add(new THREE.Mesh(merge(P), hm)); halo.userData.m = hm;
    const body = merge([[new THREE.ConeGeometry(.32, 1.9, 8), M(0, 0, .3, Math.PI / 2), 0xd8dce4], [box(2.1, .07, .55), M(0, 0, -.35), 0xc8603a], [box(.07, .6, .45), M(0, .3, -.45), 0x3a7a8c]]);
    const tail = merge([[new THREE.ConeGeometry(.2, 3.4, 8, 1, true), M(0, 0, -2.3, -Math.PI / 2), 0x58b8ff]]);
    gliders = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .6, roughness: .35, emissive: 0x1a2438, fog: false }), 48);
    trails = new THREE.InstancedMesh(tail, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 48);
    for (const m of [gliders, trails]) { m.frustumCulled = false; m.visible = false; far.add(m); }
    const path = [{ c: V(128, 34, -150), r: 52, h: 12, w: .17, sc: 3.4 }, { c: V(0, 66, -30), r: 46, h: 5, w: -.13, sc: 1.8 }, { c: V(-70, 30, -90), r: 40, h: 16, w: .15, sc: 2.3 }];
    for (let i = 0; i < 48; i++) swarm.push({ p: path[i % 3], a: (i / 3 | 0) * .075 + rnd(-.02, .02), dr: rnd(-4, 4), dy: rnd(-3, 3), ph: rnd(0, TAU) });
  }
  const P0 = V(), P1 = V();
  function stage3(t, k) {
    const u = smooth(s3, 0, 1) * k, wm = ring.userData.win; wm.opacity = .75 + .25 * u; wm.color.setScalar(1 + 1.1 * u);
    halo.userData.m.opacity = .7 * u; halo.visible = u > .001;
    gliders.visible = trails.visible = u > .001; if (u <= .001) return;
    swarm.forEach((q, i) => { const pos = (s, out) => { const a = q.a + s * q.p.w + q.ph * .02; return out.set(q.p.c.x + Math.cos(a) * (q.p.r + q.dr), q.p.c.y + Math.sin(a * 2 + q.p.r) * q.p.h + q.dy + Math.sin(s * .9 + q.ph) * .8, q.p.c.z + Math.sin(a) * (q.p.r + q.dr) * .7); };
      pos(t, P0); pos(t + .1, P1); dummy.position.copy(P0); dummy.lookAt(P1); dummy.scale.setScalar(q.p.sc * smooth(u, i / 120, i / 120 + .55)); dummy.updateMatrix(); gliders.setMatrixAt(i, dummy.matrix); trails.setMatrixAt(i, dummy.matrix); });
    gliders.instanceMatrix.needsUpdate = trails.instanceMatrix.needsUpdate = true;
  }

  // ---------------------------------------------------------------- the island's own things step aside while the set is up (all of it eases, nothing pops)
  let others = null;
  const gather = () => { others = { rocks: [], lines: [] }; for (const o of PART_ADDED['07-world']?.scene || []) { if (o.userData.blinks) others.rocks.push(o); else if (o.isLine) others.lines.push(o); } };

  let visit = 99, turn = 0;
  STREAM.on('kapitel', () => { if (UMBAU.sets.orbit?.k > .9) { visit = 0; turn++; } });
  let hemi, graze, calm = 0, lift = 0, dummy = new THREE.Object3D();
  let G;                                                           // the set's group: update may be wrapped by others and lose `this`
  async function bau(g) {
    G = g;
    metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .82, roughness: .34, envMapIntensity: 1.6 });
    paint = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .6 });
    lamp = new THREE.MeshBasicMaterial({ vertexColors: true });
    glass = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, metalness: .9, roughness: .05, transparent: true, opacity: .16, envMapIntensity: 2.5, depthWrite: false, side: THREE.DoubleSide });
    const near = g.userData.near = new THREE.Group(), far = g.userData.far = new THREE.Group(); g.add(near, far);
    buildSky(far); await tick(); buildStation(far); await tick(); buildRocks(far); await tick();
    buildDeck(near); await tick(); buildProps(near); await tick(); buildDocks(near); await tick(); buildKeel(near); buildRobot(near); await tick(); buildStage2(near, far); await tick(); buildStage3(far); await tick();
    hemi = new THREE.HemisphereLight(0x7a9cf0, 0x241a30, 0); g.add(hemi);
    sunLight = new THREE.DirectionalLight(0xffc890, 0); sunLight.position.set(55, 75, -55); g.add(sunLight);
    graze = new THREE.DirectionalLight(0xffa860, 0); graze.position.set(-90, 17, 45); g.add(graze);
    gather();
    try { const rt = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer); const job = renderer.compileAsync(g, camera, scene); renderer.setRenderTarget(rt); await job; } catch (e) { console.warn('orbit compile', e); }
  }

  function update(t, dt, k, stufe) {
    const g = G, near = g.userData.near, far = g.userData.far, art = STREAM.art;
    O.uT.value = t; O.uA.value = smooth(k, 0, .8);
    // the deck rises into place, the arms and ships with it; far things fade in with the sky
    near.position.y = (k - 1) * 3.2; near.visible = k > .03;
    far.visible = k > .01;
    planet.scale.setScalar(.6 + .4 * k); station.position.y = 34 - (1 - k) * 90; for (const r of rocks) r.im.visible = k > .4;
    ring.rotation.z = t * .045;
    const step = dt / 7; s2 = clamp(s2 + (stufe >= 2 ? step : -step), 0, 1); s3 = clamp(s3 + (stufe >= 3 ? step : -step), 0, 1); stage2(t, k); stage3(t, k);
    // break: the thrust goes, things drift up a little; the drop: on the next beat they come down and settle
    calm += ((art === 'break' || art === 'aufbau' ? 1 : 0) - calm) * (1 - Math.exp(-dt * (art === 'lauf' ? 7 : .7)));
    const target = art === 'break' || art === 'aufbau' ? 1 : 0;
    if (target) lift += (1 - lift) * (1 - Math.exp(-dt * .55)); else lift = Math.max(0, lift - dt * (.6 + lift * 3.2));
    for (const [o, y, h, ph] of floaters) { o.position.y = y + lift * h * (1 + .12 * Math.sin(t * .9 + ph)); o.rotation.z = lift * .09 * Math.sin(t * .45 + ph); o.rotation.x = lift * .07 * Math.sin(t * .37 + ph * 2); }
    drive(t, dt);
    for (const f of fans) f.rotation.y += dt * (2.6 - calm * 2.2);
    const come = smooth(k, .25, 1);
    visit += dt; const trip = visit < 30 ? Math.sin(Math.PI * visit / 30) ** 2 : 0;
    for (const s of ships) { const out = Math.max(1 - come, s === ships[turn % 2] ? trip : 0), r = 52.6 + out * 190, sway = Math.sin(t * .31 + s.ph) * .22; s.s.position.copy(at(s.a, r, 1.2 + sway + out * 40 + lift * .7)); s.s.visible = come > 0;
      s.fm.opacity = (.18 + .6 * Math.max(0, Math.sin(Math.PI * clamp(1 - out, 0, 1))) ** .5) * (1 - calm); }
    for (const R of rocks) { R.list.forEach((q, i) => { dummy.position.copy(q.p); dummy.position.y += Math.sin(t * .11 + q.ph) * 1.4; dummy.rotation.set(q.e.x + t * q.w, q.e.y + t * q.w * .7, q.e.z); dummy.scale.setScalar(q.s); dummy.updateMatrix(); R.im.setMatrixAt(i, dummy.matrix); }); R.im.instanceMatrix.needsUpdate = true; }
    deckMat.emissiveIntensity = 1.15 + .9 * STREAM.puls * (1 - calm) - calm * .5;
    hemi.intensity = 1.9 * k; for (const f of thrust) { const v = f.o * k * (1 - calm * .93); if (f.sm) f.sm.opacity = v; else f.m.uniforms.uO.value = v; }
    sunLight.intensity = .6 * k; graze.intensity = .85 * k;
    if (others) for (const o of others.rocks) { o.scale.setScalar(Math.max(.001, 1 - smooth(k, 0, .7))); o.visible = k < .7; }
  }
  // runs after the parts loaded later than this one, so it has the last word: the garden things of the island shrink away, the light turns to space light.
  // Every value keeps the last one its owner wrote as its base, so it all comes back when the set leaves.
  const over = (o, key, f) => { const u = o.userData, w = 'w_' + key, b = 'b_' + key; if (o[key] !== u[w]) u[b] = o[key]; o[key] = u[w] = f(u[b]); };
  const tint = (o, key, c, k) => { const u = o.userData || (o.userData = {}), col = o[key], h = col.getHex(); if (h !== u['w_' + key]) u['b_' + key] = col.clone(); col.copy(u['b_' + key]).lerp(c, k); u['w_' + key] = col.getHex(); };
  const GONE = ['16t-baeume', '16w-wiese', '16c-himmel', '16s-dinge', '16g-sofa', '16k-kulisse', '16i-nebeninseln', '16p-boden'];
  const HEMI = C(0x6a8cd8), GROUND = C(0x1a1420), KEY = C(0xffd2a0), FILL = C(0x4aa8ff), FOG = C(0x0a1024);
  updaters.push(() => { const s = UMBAU.sets.orbit; if (!s || !s.fertig) return; const k = s.k;
    if (k <= 0 && !s.was) return; s.was = k > 0;
    const land = Math.max(.001, 1 - smooth(k, 0, .6)), lamps = 1 - .85 * smooth(k, 0, .8);
    for (const part of GONE) { const a = PART_ADDED[part]; if (!a) continue;
      for (const o of [...a.island, ...a.scene]) {
        if (o.isLight) { if (o.isPointLight) over(o, 'intensity', v => v * lamps); continue; }
        if (part === '16c-himmel' && a.scene.includes(o) && !o.isPoints) continue;            // the sky sphere of 16c stays
        if (o.userData.sy === undefined) o.userData.sy = o.scale.y; o.scale.y = o.userData.sy * land; over(o, 'visible', v => v && k <= .6); } }
    if (others) for (const o of others.lines) o.material.opacity *= 1 - smooth(k, 0, .5);
    let dirs = 0;
    for (const o of scene.children) { if (o.isHemisphereLight) { tint(o, 'color', HEMI, k); tint(o, 'groundColor', GROUND, k); }
      else if (o.isDirectionalLight) tint(o, 'color', dirs++ % 2 ? FILL : KEY, k); over(o, 'intensity', v => v * (1 - .5 * k)); }
    if (scene.fog) tint(scene.fog, 'color', FOG, k);
  });

  UMBAU.reg('orbit', { bau, update });
}
