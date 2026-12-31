// Cypher Vision · 16l-club-teile (classic script, loaded right before 16l-club): the details of the club. Every part gets the kit of the set
// (put/slab/rod merge one mesh per material and group) and builds with own geometry; ordered models (media/m3d_club_*.glb) replace theirs
// as soon as the file is there. A missing file is no error.
window.CLUBTEILE = (() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2;
  let seed = 41; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const tube = (pts, r, n = 24, seg = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, seg);
  const std = o => new THREE.MeshStandardMaterial(o);

  // ---------------------------------------------------------------- decals: one atlas of 4 x 4 cells on transparent ground
  // 0,1 cracks · 2,3 rust trails · 4 spalled patch · 5 tie hole · 6 damp stain · 7..9 stencils · 10 fragile · 11 round sticker · 12 striped sticker · 13 grime
  function atlas() {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    const cell = (i, f) => { g.save(); g.translate(i % 4 * 256, (i >> 2) * 256); g.beginPath(); g.rect(2, 2, 252, 252); g.clip(); f(); g.restore(); };
    const soft = (x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    const riss = (x, y, dir, w, n) => { for (let i = 0; i < n && w > .4; i++) { const nx = x + Math.sin(dir) * 12, ny = y + Math.cos(dir) * 12; g.lineWidth = w; g.strokeStyle = 'rgba(12,11,10,.85)'; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      g.lineWidth = 1; g.strokeStyle = 'rgba(215,208,196,.3)'; g.beginPath(); g.moveTo(x + w, y); g.lineTo(nx + w, ny); g.stroke(); x = nx; y = ny; dir += rnd(-.7, .7); w *= .94; if (rnd() < .09) riss(x, y, dir + (rnd() < .5 ? -1 : 1), w * .6, 7); } };
    for (const i of [0, 1]) cell(i, () => riss(rnd(70, 180), 6, rnd(-.3, .3), 3.6, 24));
    for (const i of [2, 3]) cell(i, () => { for (let k = 0; k < 34; k++) { const x = 128 + rnd(-30, 30) * rnd(.3, 1.4), l = rnd(40, 230) * (1 - Math.abs(x - 128) / 90), gr = g.createLinearGradient(0, 16, 0, 16 + l); gr.addColorStop(0, `rgba(176,96,40,${rnd(.12, .32)})`); gr.addColorStop(1, 'rgba(150,90,45,0)'); g.fillStyle = gr; g.fillRect(x, 16, rnd(5, 18), l); } soft(128, 20, 34, '150,76,30', .75); g.fillStyle = 'rgba(64,44,30,.9)'; g.fillRect(116, 14, 24, 7); });
    cell(4, () => { const poly = (r, col) => { g.beginPath(); for (let k = 0; k < 13; k++) { const a = k / 13 * TAU, q = r * (.6 + .4 * ((k * 7919) % 11) / 10); g[k ? 'lineTo' : 'moveTo'](128 + Math.sin(a) * q, 128 + Math.cos(a) * q * .75); } g.closePath(); g.fillStyle = col; g.fill(); };
      poly(122, 'rgba(188,178,160,.65)'); poly(108, 'rgba(46,41,36,.95)'); for (let k = 0; k < 420; k++) { g.fillStyle = k % 3 ? 'rgba(12,10,9,.6)' : 'rgba(150,138,118,.55)'; g.fillRect(128 + rnd(-75, 75), 128 + rnd(-55, 55), rnd(3, 9), rnd(3, 9)); }
      for (const x of [96, 150]) { g.fillStyle = '#6e3a1c'; g.fillRect(x, 62, 9, 132); g.fillStyle = 'rgba(230,150,90,.5)'; g.fillRect(x, 62, 2, 132); } });
    cell(5, () => { soft(128, 140, 90, '20,18,15', .45); g.beginPath(); g.arc(128, 128, 52, 0, TAU); g.fillStyle = 'rgba(30,27,24,.95)'; g.fill(); g.lineWidth = 14; g.strokeStyle = 'rgba(180,172,158,.55)'; g.stroke(); });
    cell(6, () => { for (let k = 0; k < 26; k++) soft(128 + rnd(-80, 80), 150 + rnd(-50, 60), rnd(20, 55), '14,13,11', .42); });
    const stencil = (i, lines, px) => cell(i, () => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(224,220,205,.82)'; g.font = `900 ${px}px "Arial Narrow", Arial, sans-serif`; lines.forEach((l, k) => g.fillText(l, 128, 128 + (k - (lines.length - 1) / 2) * px * 1.05, 236));
      g.globalCompositeOperation = 'destination-out'; for (let x = 30; x < 240; x += 34) g.fillRect(x, 0, 4, 256); for (let k = 0; k < 260; k++) g.fillRect(rnd(0, 256), rnd(0, 256), rnd(2, 6), rnd(2, 6)); });
    stencil(7, ['FOH', '03'], 92); stencil(8, ['LX ▲', '12'], 88); stencil(9, ['SUB/2', 'CABLE'], 64);
    cell(10, () => { g.fillStyle = 'rgba(196,58,42,.95)'; g.fillRect(34, 34, 188, 188); g.strokeStyle = g.fillStyle = '#f0e8d8'; g.lineWidth = 10; g.beginPath(); g.moveTo(88, 62); g.lineTo(168, 62); g.quadraticCurveTo(164, 126, 128, 130); g.quadraticCurveTo(92, 126, 88, 62); g.moveTo(128, 130); g.lineTo(128, 190); g.moveTo(92, 192); g.lineTo(164, 192); g.stroke(); });
    cell(11, () => { g.fillStyle = '#d8d2c2'; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.fill(); for (let k = 0; k < 5; k++) { g.strokeStyle = k % 2 ? '#c8467a' : '#2a2430'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 94 - k * 18, k, k + 4.6); g.stroke(); } });
    cell(12, () => { g.fillStyle = '#e0b43a'; g.fillRect(8, 60, 240, 136); g.fillStyle = '#1c1a1e'; for (let x = -100; x < 280; x += 58) { g.beginPath(); g.moveTo(x, 196); g.lineTo(x + 30, 196); g.lineTo(x + 110, 60); g.lineTo(x + 80, 60); g.fill(); } });
    cell(13, () => { for (let k = 0; k < 60; k++) soft(rnd(30, 226), rnd(150, 235), rnd(14, 44), '16,12,8', rnd(.2, .45)); });
    cell(14, () => { g.strokeStyle = 'rgba(205,222,235,.3)'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 84, .4, 5.8); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(150, 118, 62, 2, 5); g.stroke(); soft(128, 128, 84, '190,210,230', .1); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  // a quad showing one cell of the atlas
  const quad = (i, w, h) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (i % 4 + .006 + uv.getX(k) * .988) / 4, (3 - (i >> 2) + .006 + uv.getY(k) * .988) / 4); return g; };

  // ---------------------------------------------------------------- concrete: a sharp block, pieces broken out of its upright edges here and there
  function block(w, h, d, chips = 0) {
    const sy = chips ? Math.max(4, Math.round(h / .45)) : 1, sx = chips ? 5 : 1;
    const g0 = new THREE.BoxGeometry(w, h, d, sx, sy, sx), p = g0.attributes.position, n = g0.attributes.normal, uv = g0.attributes.uv;
    for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, uv.getX(i) * (nx > .5 ? d : w) / 8, uv.getY(i) * (ny > .5 ? d : h) / 8); }
    for (let c = 0; c < chips; c++) { const ex = rnd() < .5 ? -1 : 1, ez = rnd() < .5 ? -1 : 1, cy = rnd(-h / 2 + .2, h / 2 - .2), len = rnd(.3, .9), deep = rnd(.1, .26);
      for (let i = 0; i < p.count; i++) { if (Math.abs(p.getX(i) - ex * w / 2) > .3 || Math.abs(p.getZ(i) - ez * d / 2) > .3) continue; const f = 1 - Math.abs(p.getY(i) - cy) / len; if (f <= 0) continue;
        const j = .7 + .3 * Math.abs(Math.sin(p.getY(i) * 91.7 + c)); p.setX(i, p.getX(i) - ex * deep * Math.min(1, f * 1.6) * j); p.setZ(i, p.getZ(i) - ez * deep * Math.min(1, f * 1.6) * j); } }
    const g = g0.toNonIndexed(); if (chips) g.computeVertexNormals(); return g;
  }

  // bent reinforcement steel sticking out of a broken spot
  function bewehrung(K, x, y, z, dx, dy, dz, n = 4, len = 1) {
    for (let i = 0; i < n; i++) { const a = V(x + rnd(-.35, .35), y + rnd(-.2, .2), z + rnd(-.2, .2)), l = len * rnd(.5, 1.2);
      const m = a.clone().add(V(dx, dy, dz).multiplyScalar(l * .6)), e = m.clone().add(V(dx + rnd(-.8, .8), dy - rnd(0, 1), dz + rnd(-.8, .8)).multiplyScalar(l * .45));
      K.bunt(0x6a3418, tube([a, m, e], .035, 8, 4)); }
  }

  // ---------------------------------------------------------------- wear on the concrete: cracks, rust, spalls, tie holes, damp foot, shoes
  function betonDetails(K) {
    const { put, slab, rod, M } = K, D = M.decal;
    const d = (i, w, h, x, y, z, ry = 0, rz = 0) => put(D, quad(i, w, h), x, y, z, 0, ry, rz);
    for (const s of [-1, 1]) for (const z of [-11, 4]) {
      const inner = s * 22.49, ry = -s * Math.PI / 2, front = z + 1.11;
      d(s > 0 ? 0 : 1, 1.6, 4.6, s * 23.6 - s * .2, rnd(6, 15), front);
      d(2, .7, 4, s * 23.6 + s * .55, rnd(9, 18), front); d(3, .9, 3.4, inner, rnd(8, 17), z + rnd(-.4, .4), ry);
      d(1, 1.5, 3.4, inner, rnd(3, 6), z, ry);
      for (const y of [4.6, 9.4, 14.2, 19]) for (const o of [-.62, .62]) { d(5, .2, .2, s * 23.6 + o, y, front); d(5, .2, .2, inner, y, z + o, ry); }
      d(6, 2.2, 2.8, s * 23.6, 2.2, front + .004); d(6, 2.2, 2.6, inner - s * .004, 2.1, z, ry); d(13, 2.6, 1, s * 23.6, 1.35, z + 1.5); d(13, 2.6, 1, s * 22.09, 1.35, z, ry);
      // steel shoe: collar, plate and bolts on the plinth
      for (const [w, dp, ox, oz] of [[2.34, .09, 0, 1.13], [2.34, .09, 0, -1.13], [.09, 2.34, 1.13, 0], [.09, 2.34, -1.13, 0]]) slab(M.profil, w, .5, dp, s * 23.6 + ox, 1.2, z + oz);
      for (const bx of [-.8, 0, .8]) { slab(M.zink, .13, .13, .08, s * 23.6 + bx, 1.2, z + 1.2); slab(M.zink, .08, .13, .13, s * 22.42, 1.2, z + bx); }
    }
    for (const s of [-1, 1]) {
      const f = -17.02;                                                                    // the front of the portal
      d(s > 0 ? 1 : 0, 1.4, 4.4, s * 13.9, 9.4, f); d(2, .8, 4.6, s * 22.2, 14, f); d(3, .7, 3, s * 14.6, 17.6, f);
      for (const x of [14.3, 21.7]) { d(6, 2.1, 2.8, s * x, 1.5, f + .003); d(13, 2.3, 1.1, s * x, .6, f + .006); }
      for (const y of [3.4, 8.4, 13.4]) for (const x of [13.7, 14.9, 21.1, 22.3]) d(5, .18, .18, s * x, y, f + .002);
      for (let i = 0; i < 5; i++) { const x = s * rnd(20.8, 22.6), y = rnd(1, 19); d(4, rnd(.5, 1), rnd(.4, .8), x, y, f + .008, 0, rnd(-1, 1)); }
    }
    d(4, 1.9, 1.5, 21.75, 11.6, -17.0); bewehrung(K, 21.75, 11.6, -17.1, -.1, -.15, 1, 4, .9);
    d(4, 1.4, 1.2, -23.6, 16.4, 5.12); bewehrung(K, -23.6, 16.4, 5.0, 0, -.2, 1, 3, .8);
    // the back wall: broken corners with bare steel, rubble at its foot
    for (const s of [-1, 1]) { const y = s < 0 ? 8.5 : 7.1; d(4, 2.2, 1.6, s * 12, y, -22.87, 0, s * .4); bewehrung(K, s * 13.1, y + .7, -23.4, s, .5, .2, 5, 1.1);
      for (let i = 0; i < 6; i++) { const r = rnd(.15, .5); put(M.beton, new THREE.DodecahedronGeometry(r, 0), s * rnd(11.6, 13.6), r * .75, rnd(-22.6, -21.8), rnd(0, 3), rnd(0, 3), 0); } }
    d(0, 1, 3, -6.6, 4.6, -22.875); d(1, 1, 3, 5.6, 4.9, -22.874);
  }

  // ---------------------------------------------------------------- crowd barriers: galvanised tube frames with feet, couplers, stickers, a dent
  function gitter(K) {
    const { rod, slab, put, M } = K;
    for (let i = 0; i < 11; i++) { const a = -1.15 + i * .23, r = 12.4, x = Math.sin(a) * r, z = Math.cos(a) * r, ux = Math.cos(a) * 1.25, uz = -Math.sin(a) * 1.25, nx = Math.sin(a), nz = Math.cos(a);
      const at = (k, y, o = 0) => V(x + ux * k + nx * o, y, z + uz * k + nz * o);
      for (const k of [-.96, .96]) rod(M.zink, at(k, .12), at(k, 1.96), .055, 8);
      rod(M.zink, at(-.9, 2.02), at(.9, 2.02), .055, 8); rod(M.zink, at(-.96, .42), at(.96, .42), .04, 6); rod(M.zink, at(-.96, 1.82), at(.96, 1.82), .028, 5);
      for (const k of [-1, 1]) rod(M.zink, at(k * .96, 1.94), at(k * .88, 2.02), .055, 8);
      const delle = i % 4 === 1 ? Math.round(rnd(-4, 4)) : 99;
      for (let k = -6; k <= 6; k++) { const q = k / 7.4; if (k === delle) { const m = at(q, rnd(.9, 1.3), .14); rod(M.zink, at(q, .42), m, .022, 5); rod(M.zink, m, at(q, 1.82), .022, 5); } else rod(M.zink, at(q, .42), at(q, 1.82), .022, 5); }
      for (const k of [-.82, .82]) { slab(M.zink, .2, .05, 1.35, x + ux * k, .08, z + uz * k, 0, 0, a, 0); rod(M.zink, at(k, .1), at(k, .42), .045, 6); for (const o of [-.66, .66]) slab(M.schwarz, .24, .07, .12, x + ux * k + nx * o, .06, z + uz * k + nz * o, 0, 0, a, 0); }
      for (const y of [.75, 1.6]) { const p = at(1.04, y); slab(M.stahl, .16, .14, .13, p.x, p.y, p.z, 0, 0, a, 0); }
      if (i % 2 === 0) { const p = at(rnd(-.6, .6), 1.82, .05); put(M.decal, quad(i % 4 ? 11 : 12, .38, .32), p.x, p.y, p.z, 0, a, rnd(-.3, .3)); }
      if (i % 3 === 1) { const p = at(rnd(-.6, .6), 2.02); slab(M.bunt2, .34, .15, .13, p.x, p.y, p.z, 0, 0, a, 0); }
    }
  }

  // ---------------------------------------------------------------- gallery and stair: grating, kick plates, thin rails, treads with a yellow nose
  // the rear pillar (x -23.6, z -11) goes up through the gallery floor: a hole with an edge plate round it
  const LOCH = { x0: -24.8, x1: -22.4, z0: -12.2, z1: -9.8 };
  function galerie(K) {
    const { rod, slab, put, M } = K, GY = 8.2, Z1 = 2.9, L = LOCH;                 // the front pillar begins at z 2.9
    const boden = (x0, x1, z0, z1) => put(M.rostgitter, new THREE.PlaneGeometry(x1 - x0, z1 - z0), (x0 + x1) / 2, GY + .13, (z0 + z1) / 2, -Math.PI / 2);
    boden(-26.3, -20.9, -14, L.z0); boden(-26.3, L.x0, L.z0, L.z1); boden(L.x1, -20.9, L.z0, L.z1); boden(-26.3, -20.9, L.z1, Z1);
    const holm = (x, z0, z1) => slab(M.stahl, .12, .32, z1 - z0, x, GY - .06, (z0 + z1) / 2);
    for (const x of [-26.25, -24.5, -22.7, -20.95]) if (x > L.x0 && x < L.x1) { holm(x, -14, L.z0); holm(x, L.z1, Z1); } else holm(x, -14, Z1);
    const quer = (x0, x1, z) => slab(M.stahl, x1 - x0, .1, .1, (x0 + x1) / 2, GY + .02, z);
    for (let z = -14; z <= Z1; z += 1.7) if (z > L.z0 && z < L.z1) { quer(-26.25, L.x0, z); quer(L.x1, -20.95, z); } else quer(-26.25, -20.95, z);
    for (const z of [L.z0, L.z1]) slab(M.blech, L.x1 - L.x0 + .08, .42, .08, (L.x0 + L.x1) / 2, GY + .17, z);
    for (const x of [L.x0, L.x1]) slab(M.blech, .08, .42, L.z1 - L.z0, x, GY + .17, (L.z0 + L.z1) / 2);
    slab(M.zink, .06, .3, 15.4, -21, GY + .28, -6.3);                              // kick plate, open where the landing begins
    const fuss = (x, z) => { slab(M.profil, .7, .1, .7, x, .1, z); for (const a of [-.25, .25]) for (const b of [-.25, .25]) slab(M.zink, .09, .1, .09, x + a, .18, z + b); slab(M.stahl, .42, .28, .42, x, GY - .55, z); };
    for (const z of [-13.5, -8, -2.5, 1.5]) { rod(M.stahl, V(-21.1, 0, z), V(-21.1, GY - .2, z), .15, 10); rod(M.stahl, V(-21.1, GY - 2.4, z), V(-23.4, GY - .2, z), .07, 6); fuss(-21.1, z); }
    rod(M.stahl, V(-19.75, 0, 1.55), V(-19.75, GY - .2, 1.55), .12, 10); fuss(-19.75, 1.55);
    const rail = (a, b, n) => { for (const h of [2, 1.1]) rod(h > 1.5 ? M.schwarz : M.zink, V(a.x, a.y + h, a.z), V(b.x, b.y + h, b.z), h > 1.5 ? .065 : .033, 9);
      for (let i = 0; i < n * 2; i++) { const f = (i + rnd(.1, .8)) / (n * 2), g = f + rnd(.002, .012); if (rnd() < .5) rod(M.stahl, a.clone().lerp(b, f).add(V(0, 2, 0)), a.clone().lerp(b, Math.min(1, g)).add(V(0, 2, 0)), .0665, 9); }     // the paint is rubbed off where hands go
      for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); rod(M.zink, p, V(p.x, p.y + 2, p.z), .036, 5); slab(M.stahl, .13, .14, .13, p.x, p.y + 2, p.z); slab(M.stahl, .18, .05, .18, p.x, p.y + .03, p.z); } };
    rail(V(-21, GY, -14), V(-21, GY, 1.4), 10); rail(V(-21, GY, -14), V(-26, GY, -13.4), 3);
    rail(V(-26.2, GY, 2.85), V(-24.75, GY, 2.85), 1); rail(V(-22.45, GY, 2.85), V(-21.95, GY, 2.85), 1);      // front end, either side of the pillar
    // the landing at the head of the stair
    boden(-21, -19.6, 1.4, 3.05);
    for (const z of [1.45, 3]) slab(M.stahl, 2.4, .3, .1, -20.8, GY - .06, z);
    for (const x of [-21.95, -19.65]) slab(M.stahl, .1, .3, 1.65, x, GY - .06, 2.22);
    rail(V(-21, GY, 1.4), V(-19.65, GY, 1.4), 1); rail(V(-19.65, GY, 1.4), V(-19.65, GY, 3), 1);
    for (const z of [-11.4, -4.1, .9]) put(M.decal, quad(z < -5 ? 12 : 11, .5, .4), -20.93, GY + 1.1, z, 0, Math.PI / 2, rnd(-.2, .2));
    const MX = -20.8;
    for (let i = 0; i < 18; i++) { const y = GY - (i + 1) * GY / 19, z = 3.3 + i * .52; slab(M.blech, 2.3, .07, .56, MX, y + .04, z); for (const k of [-.14, 0, .14]) slab(M.zink, 2.1, .016, .035, MX, y + .08, z + k);
      slab(M.gelb, 2.3, .07, .08, MX, y + .045, z + .3); slab(M.stahl, 2.3, .1, .06, MX, y, z - .28); }
    for (const x of [MX - 1.15, MX + 1.15]) { rod(M.stahl, V(x, GY - .25, 3), V(x, 0, 12.8), .1, 6); slab(M.stahl, .1, .42, 12.6, x, GY / 2 - .1, 7.9, 0, Math.atan2(GY, 9.8), 0, 0); rail(V(x, GY, 3), V(x, 0, 12.8), 6); slab(M.profil, .5, .1, .6, x, .1, 12.9); }
  }

  // ---------------------------------------------------------------- flight cases
  const KISTEN = [[-10, 0, -14, 3.4, 2, 2, .3], [-10.2, 2.08, -14, 2.2, 1.4, 1.6, .5], [-6.6, 0, -15.5, 2.4, 1.6, 1.8, -.2], [9.4, 0, -14.5, 3, 2.4, 2, -.35], [13, 0, -12, 2, 1.5, 1.6, .7], [-18.5, 0, -13, 2.6, 2.2, 2, .1], [18, 0, 9.5, 3, 1.6, 1.8, -.7]];
  const OFFEN = 6;
  function kisten(K, offen) {
    const { put, rod, M } = K;
    KISTEN.forEach(([x, y0, z, w, h, d, ry], n) => {
      if ((n === OFFEN) !== offen) return;
      const c = Math.cos(ry), s = Math.sin(ry), lift = y0 < 1 ? .26 : 0, y = y0 + lift;     // only cases on the floor stand on castors
      const at = (lx, ly, lz) => V(x + lx * c + lz * s, y + ly, z - lx * s + lz * c);
      const b = (mat, bw, bh, bd, lx, ly, lz, rx = 0, rz = 0) => { const p = at(lx, ly, lz), g = new THREE.BoxGeometry(bw, bh, bd); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); put(mat, g, p.x, p.y, p.z); };
      const H = h - lift;
      if (!offen) b(M.schwarz, w, H, d, 0, H / 2, 0);
      else { b(M.schwarz, w, .08, d, 0, .04, 0); for (const k of [-1, 1]) { b(M.schwarz, w, H, .09, 0, H / 2, k * (d / 2 - .045)); b(M.schwarz, .09, H, d, k * (w / 2 - .045), H / 2, 0); }
        // the lid leans against the back, cables lie in the foam
        b(M.schwarz, w, d, .14, 0, H + d * .46, -d / 2 - .3, -.3); for (const k of [-1, 1]) b(M.alu, .08, d, .18, k * w / 2, H + d * .46, -d / 2 - .3, -.3);
        b(M.alu, w, .08, .18, 0, H + d * .94, -d / 2 - .57, -.3);
        for (let i = 0; i < 6; i++) { const g = new THREE.TorusGeometry(rnd(.24, .42), .045, 5, 18); g.rotateX(Math.PI / 2 + rnd(-.3, .3)); const p = at(rnd(-w * .28, w * .28), H * .55 + i * .08, rnd(-d * .22, d * .22)); K.bunt([0x101014, 0x101014, 0xa03a28, 0x23407a, 0x101014, 0xb88a20][i], g, p.x, p.y, p.z); }
        K.bunt(0x101014, tube([at(.2, H * .9, .1), at(.5, H + .3, d / 2), at(.7, .5, d / 2 + .35), at(1.3, -.22, d / 2 + .9)], .05, 20, 5)); }
      for (const lx of [-w / 2, w / 2]) for (const lz of [-d / 2, d / 2]) b(M.alu, .09, H, .09, lx, H / 2, lz);
      for (const ly of offen ? [.03, H] : [.03, H * .68, H]) { for (const lz of [-d / 2, d / 2]) b(M.alu, w, .08, .08, 0, ly, lz); for (const lx of [-w / 2, w / 2]) b(M.alu, .08, .08, d, lx, ly, 0); }
      for (const lx of [-w / 2, w / 2]) for (const lz of [-d / 2, d / 2]) for (const ly of [.03, H]) { const p = at(lx, ly, lz); put(M.zink, new THREE.SphereGeometry(.11, 8, 6), p.x, p.y, p.z); }
      for (const lx of [-w * .28, w * .28]) { b(M.zink, .34, .34, .05, lx, H * .68, d / 2 + .025); b(M.schwarz, .2, .16, .04, lx, H * .68, d / 2 + .055); b(M.zink, .14, .05, .04, lx, H * .68, d / 2 + .085); }
      for (const k of [-1, 1]) { b(M.zink, .05, .34, .62, k * (w / 2 + .02), H * .42, 0); b(M.schwarz, .04, .2, .48, k * (w / 2 + .045), H * .42, 0); const a = at(k * (w / 2 + .09), H * .42, -.2), e = at(k * (w / 2 + .09), H * .42, .2); rod(M.zink, a, e, .035, 6); }
      if (y0 < 1) for (const lx of [-w / 2 + .28, w / 2 - .28]) for (const lz of [-d / 2 + .25, d / 2 - .25]) { b(M.zink, .34, .04, .34, lx, -.02, lz); b(M.zink, .03, .2, .2, lx - .11, -.1, lz); b(M.zink, .03, .2, .2, lx + .11, -.1, lz);
        const g = new THREE.CylinderGeometry(.13, .13, .16, 10); g.rotateZ(Math.PI / 2); g.rotateY(ry + rnd(-.8, .8)); const p = at(lx, -.13, lz); put(M.schwarz, g, p.x, p.y, p.z); }
      const front = (cell, qw, qh, lx, ly, rz = 0) => { const p = at(lx, ly, d / 2 + .02); put(M.decal, quad(cell, qw, qh), p.x, p.y, p.z, 0, ry, rz); };
      front(7 + n % 3, Math.min(1.1, w * .4), Math.min(1, H * .55), (n % 2 ? .12 : -.08) * w, H * .34);
      if (n % 2 === 0) front(10, .45, .45, w * .3, H * .3, rnd(-.15, .15)); if (n % 3 === 0) front(11, .42, .42, -w * .33, H * .4);
      b(M.bunt2, rnd(.6, 1.1), .17, .015, rnd(-.2, .2) * w, H * .86, d / 2 + .03, 0, rnd(-.1, .1));
    });
  }

  // ---------------------------------------------------------------- the LED rods get a body: profile, end caps, clamps, cable
  function staebe(K, rods) {
    const { slab, M } = K;
    for (const r of rods) { if (r.kind === 2) continue;
      const up = r.h > r.w, L = up ? r.h : r.w, t = up ? r.w : r.h, back = r.kind === 1 ? -1 : 1, z = r.z - back * (r.d / 2 + .05);
      const mat = M.profil, P = r.kind === 1 ? K.lift : null;
      const b = (m, w, h, d, x, y, zz) => P ? P(m, w, h, d, x, y, zz) : slab(m, w, h, d, x, y, zz);
      b(mat, up ? t + .14 : L, up ? L : t + .12, .1, r.x, r.y, z);
      for (const e of [-1, 1]) { b(M.schwarz, up ? t + .18 : .2, up ? .2 : t + .16, r.d + .2, r.x + (up ? 0 : e * (L / 2 + .08)), r.y + (up ? e * (L / 2 + .08) : 0), r.z - back * .03);
        for (const q of up ? [.3, .78] : [.34]) b(M.zink, up ? t + .26 : .09, up ? .12 : t + .24, r.d + .1, r.x + (up ? 0 : e * L * q), r.y + (up ? e * L * q : 0), r.z - back * .05); }
      if (up) { const y0 = r.y - L / 2; K.bunt(0x08080a, tube([V(r.x, y0 - .15, r.z), V(r.x + .3, y0 - .7, r.z - .02), V(r.x + .24, Math.max(.1, y0 - 2.4), z), V(r.x + .5, .12, r.z + .1)], .045, 16, 4)); }
    }
  }
  // the diffuser: brighter along its middle, soft towards the caps (MeshBasic, one instanced mesh)
  function diffusor(m) {
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 vD;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); bool up = s.y > s.x;
          float a = 2.*(up ? (abs(normal.x) > .5 ? position.z : position.x) : (abs(normal.y) > .5 ? position.z : position.y));
          vD = vec3(a, up ? position.y*s.y : position.x*s.x, up ? s.y : s.x); }`);
      sh.fragmentShader = 'varying vec3 vD;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= (.5 + .62*(1. - vD.x*vD.x*.85)) * (.95 + .05*sin(vD.y*15.)) * (.55 + .45*smoothstep(0., .9, vD.z*.5 - abs(vD.y)));`);
    };
  }
  // a faint halo around every rod: one instanced draw that shares matrices and colours with the rods
  function halo(led) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
      vertexShader: `varying vec3 vC; varying vec2 vP;
        void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); bool up = s.y > s.x;
          vec3 A = mat3(modelMatrix)*(up ? instanceMatrix[1].xyz : instanceMatrix[0].xyz), c = (modelMatrix*vec4(instanceMatrix[3].xyz, 1.)).xyz, e = normalize(cameraPosition - c);
          vec3 side = normalize(cross(A, e)); float L = max(length(A), .001);
          vec3 w = c + A*position.y*(1. + .8/L) + side*position.x*1.3 + e*.3;
          vP = position.xy*2.; vC = instanceColor*smoothstep(3., 9., distance(cameraPosition, w)); gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }`,
      fragmentShader: `varying vec3 vC; varying vec2 vP;
        void main(){ float a = (exp(-vP.x*vP.x*5.) - .0067)*smoothstep(1., .65, abs(vP.y)); gl_FragColor = vec4(vC*a*.11, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const h = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, led.count); h.instanceMatrix = led.instanceMatrix; h.instanceColor = led.instanceColor; h.frustumCulled = false; h.renderOrder = 3; h.name = 'halo';
    return h;
  }

  // ---------------------------------------------------------------- under the roof: moving heads, barn-door lamps, dimmers, hoists, cables, mirror ball
  const HEADS = [[-16.5, 4], [-7.2, 4], [7.2, 4], [16.5, 4], [-12.8, -11], [-3.6, -11], [3.6, -11], [12.8, -11]].map(([x, z]) => ({ x, y: 20.15, z, front: z > 0 }));
  const BALL = V(-9.5, 17.2, -3);
  function decke(K) {
    const { put, slab, rod, truss, chain, M } = K;
    for (const h of HEADS) { slab(M.schwarz, 1.25, .45, 1, h.x, 21.45, h.z); slab(M.stahl, 1.5, .12, .3, h.x, 21.74, h.z); for (const k of [-.5, .5]) rod(M.zink, V(h.x + k, 21.7, h.z - .7), V(h.x + k, 21.9, h.z + .7), .07, 6);
      K.bunt(0x0c0c10, tube([V(h.x + .5, 21.5, h.z), V(h.x + 1.3, 20.6, h.z - .2), V(h.x + 1.9, 21.9, h.z - .6)], .06, 14, 5)); }
    // lamps with barn doors on the truss ends and above the gallery
    for (const [x, z, ry, rx] of [[-21, 4, .5, .75], [-12, 4, .2, .85], [12, 4, -.2, .85], [21, 4, -.5, .75], [-20, -11, .7, .6], [20, -11, -.7, .6], [-8.5, -11, .1, .9], [8.5, -11, -.1, .9]]) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), at = V(x, 20.9, z);
      const part = (g, lx, ly, lz, m = M.schwarz) => { g.translate(lx, ly, lz); g.applyQuaternion(q); put(m, g, at.x, at.y, at.z); };
      const body = new THREE.CylinderGeometry(.42, .34, .8, 12); body.rotateX(Math.PI / 2); part(body, 0, 0, 0);
      part(new THREE.CircleGeometry(.36, 12), 0, 0, .41, M.linse);
      for (const [dx, dy, ax, az] of [[0, .52, -.55, 0], [0, -.52, .55, 0], [.52, 0, 0, .55], [-.52, 0, 0, -.55]]) { const f = new THREE.BoxGeometry(dy ? .72 : .04, dy ? .04 : .72, .42); f.rotateX(dy ? ax : 0); f.rotateY(dx ? az : 0); part(f, dx, dy, .62); }
      rod(M.stahl, V(x - .48, 20.9, z), V(x - .48, 21.9, z), .04, 4); rod(M.stahl, V(x + .48, 20.9, z), V(x + .48, 21.9, z), .04, 4); slab(M.stahl, 1, .08, .1, x, 21.9, z);
    }
    // dimmer racks on the cable trays, their fat bundles hanging to the pillars
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const z = -8 + i * 3.4; slab(M.schwarz, .9, 1.25, 1.7, s * 22.2, 22.15, z); slab(M.zink, .06, .1, 1.6, s * 21.73, 22.7, z);
          for (let k = 0; k < 6; k++) slab(k === i ? M.glut : M.zink, .03, .12, .12, s * 21.73, 22.3, z - .6 + k * .24); for (let k = 0; k < 4; k++) slab(M.stahl, .03, .05, 1.3, s * 21.73, 21.75 + k * .13, z); }
      for (let c = 0; c < 4; c++) K.bunt([0x0c0c10, 0x0c0c10, 0x6a1e18, 0x14203c][c], tube([V(s * (21.6 - c * .1), 21.9, -8 + c), V(s * (20.4 - c * .25), 20.2 - c * .45, -3.5 + c * .3), V(s * (21.8 - c * .1), 21.5, 2.5)], .075, 28, 5));
      for (let c = 0; c < 3; c++) K.bunt(0x0c0c10, tube([V(s * 22.3, 21.5, -11 + c * .2), V(s * 22.25 - s * c * .12, 17, -9.9 + c * .15), V(s * 22.2, 10, -10 - c * .15), V(s * 22.2, 1.6, -10 - c * .2), V(s * 21.6, .12, -9.6 + c * .35)], .07, 40, 5));
    }
    for (const z of [4, -11]) for (let c = 0; c < 2; c++) { const pts = []; for (let i = 0; i <= 14; i++) pts.push(V(-21 + i * 3, (i % 2 ? 21.55 - c * .3 : 21.95), z - .5 - c * .18)); K.bunt(0x0c0c10, tube(pts, .06, 70, 4)); }
    // chain hoists: motor, chain, hook
    for (const [x, z, y] of [[-18.5, -11, 17.4], [-11, 4, 18.6], [11, 4, 17.8], [18.5, -11, 18.2]]) { slab(M.gelbdunkel, .85, .75, .6, x, 21.25, z); slab(M.schwarz, .95, .12, .7, x, 21.68, z);
      chain(M.zink, x, y, 20.9, z); slab(M.gelbdunkel, .3, .45, .24, x, y - .15, z); put(M.zink, new THREE.TorusGeometry(.24, .07, 6, 12, 4.4), x, y - .6, z, 0, 0, 2.3); }
    // a short truss along z carries the mirror ball
    { const x = BALL.x, y = 22.5; for (const dx of [-.4, .4]) for (const dy of [-.4, .4]) rod(M.stahl, V(x + dx, y + dy, -11), V(x + dx, y + dy, 4), .07, 5);
      for (let i = 0; i < 18; i++) { const a = -11 + i * 15 / 18, b = a + 15 / 18, u = i % 2 ? .4 : -.4; for (const dx of [-.4, .4]) rod(M.stahl, V(x + dx, y + u, a), V(x + dx, y - u, b), .035, 4); }
      chain(M.zink, x, BALL.y + 1.6, 22, BALL.z); slab(M.schwarz, .5, .4, .5, x, BALL.y + 1.55, BALL.z); }
  }
  // yoke and head of the moving heads (own shape; pivot = tilt axis), one instanced mesh each
  function headParts() {
    const merge = list => { const out = new THREE.BufferGeometry(); for (const name of ['position', 'normal']) { const a = []; for (const g of list) a.push(...(g.index ? g.toNonIndexed() : g).attributes[name].array); out.setAttribute(name, new THREE.Float32BufferAttribute(a, 3)); } return out; };
    const bx = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), cy = (a, b, h, y, n = 16) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y, 0);
    const yoke = merge([cy(.34, .34, .22, 1.02), bx(1.36, .2, .34, 0, .86, 0), bx(.16, 1, .34, -.64, .42, 0), bx(.16, 1, .34, .64, .42, 0), cy(.14, .14, 1.46, 0, 8).rotateZ(Math.PI / 2)]);
    // the head looks down -y
    const head = merge([cy(.44, .52, .7, -.18), cy(.3, .44, .36, .34), cy(.56, .56, .14, -.56), new THREE.TorusGeometry(.5, .05, 6, 20).rotateX(Math.PI / 2).translate(0, -.64, 0), ...[-.12, 0, .12].map(y => cy(.475, .475, .035, y, 16))]);
    const lens = new THREE.CircleGeometry(.44, 20).rotateX(Math.PI / 2).translate(0, -.635, 0);
    return { yoke, head, lens };
  }

  // a cone of light in the haze: soft flanks, slow structure, fading out long before its end
  function kegel(count) {
    const g = new THREE.CylinderGeometry(.09, 1, 1, 28, 1, true); g.translate(0, -.5, 0);
    const uT = { value: 0 };
    const m = new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN, vE, vC, vL; varying float vT; void main(){ vT = -position.y; vL = position; vC = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
          mat3 im = mat3(instanceMatrix); vN = normalize(mat3(modelMatrix) * (im * (normal / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]))))); vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uT; varying vec3 vN, vE, vC, vL; varying float vT;
        void main(){ float e = abs(dot(normalize(vN), normalize(vE))), a = atan(vL.z, vL.x);
          float dunst = .72 + .28 * sin(a * 3. + uT * .13 + sin(vT * 9. - uT * .21) * 1.6) * sin(vT * 13. - uT * .17 + a * 2.);
          float fall = pow(1. - smoothstep(.0, 1., vT), 1.5) * smoothstep(0., .06, vT);
          gl_FragColor = vec4(vC * pow(e, 3.2) * fall * dunst * smoothstep(2., 9., length(vE)) * 2.4, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const cones = new THREE.InstancedMesh(g, m, count); cones.frustumCulled = false; cones.renderOrder = 3; cones.name = 'kegel';
    for (let i = 0; i < count; i++) cones.setColorAt(i, C(0));
    cones.userData.uT = uT; return cones;
  }

  // ---------------------------------------------------------------- floor grating (alpha tested) and the ordered models
  function gitterTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fff'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 9, 128); for (let y = 0; y < 128; y += 64) g.fillRect(0, y, 128, 8);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }

  // media/m3d_club_<name>.glb replaces a fallback: one instanced mesh per mesh of the file. at = [{ x, y, z, ry, h (wanted height), flip }]
  // max = triangles all copies may have together; a heavier file is left out. Returns through done(list of InstancedMesh, matrices(i, ry))
  function modell(root, name, at, max, fallback, done) {
    new GLTFLoader().load(`media/m3d_club_${name}.glb`, async file => {
      try {
        const sc = file.scene; sc.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(sc), size = box.getSize(V()), mid = box.getCenter(V()), meshes = [];
        sc.traverse(o => { if (o.isMesh) meshes.push(o); });
        const tris = meshes.reduce((n, o) => n + (o.geometry.index || o.geometry.attributes.position).count / 3, 0);
        if (!meshes.length || tris * at.length > max) { console.log('club model too heavy', name, tris, at.length); return; }
        const group = new THREE.Group(), list = meshes.map(o => {
          const g = o.geometry.clone().applyMatrix4(o.matrixWorld).translate(-mid.x, -box.min.y, -mid.z).scale(1 / size.y, 1 / size.y, 1 / size.y), n = g.attributes.normal;
          if (n) for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > .5)) n.setXYZ(i, 0, 1, 0);   // a zero normal is a NaN pixel, and the bloom blows it up
          const im = new THREE.InstancedMesh(g, o.material, at.length); im.frustumCulled = false; group.add(im); return im; });
        const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
        const set = (i, ry) => { const a = at[i]; M4.compose(V(a.x, a.y, a.z), Q.setFromEuler(E.set(a.flip ? Math.PI : 0, ry ?? a.ry ?? 0, 0, 'YXZ')), V(a.h, a.h, a.h)); for (const im of list) { im.setMatrixAt(i, M4); im.instanceMatrix.needsUpdate = true; } };
        at.forEach((_, i) => set(i));
        for (const o of meshes) for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap']) if (o.material[k]) renderer.initTexture(o.material[k]);
        const prev = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer); const fertig = renderer.compileAsync(group, camera, scene); renderer.setRenderTarget(prev); await fertig;
        root.add(group); if (fallback) fallback.visible = false; done?.(list, set);
      } catch (e) { console.warn('club model', name, e.message); }
    }, undefined, () => {});
  }

  return { atlas, quad, block, bewehrung, betonDetails, gitter, galerie, kisten, KISTEN, OFFEN, staebe, diffusor, halo, HEADS, BALL, decke, headParts, kegel, gitterTex, modell, tube };
})();
