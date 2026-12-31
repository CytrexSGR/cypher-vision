// Cypher Vision · 16g-sofa (classic script, before 16g-dachgarten): the sitting corner of the garden. A worn corduroy sofa with a sleeping cat, a
// pouf, a fringed rug and a pallet table.  SITZECKE.bau(group, { farbe, pouf, kissen }) builds it into the group's own frame (sofa faces +z,
// seat at y 1.75, back at z -1.2) and returns { katze } for the set's pets. 7 draw calls, 8 with the shadow.
{
  const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), clamp = THREE.MathUtils.clamp;
  const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
  let seed = 7; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);

  // ---------------------------------------------------------------- parts are collected into one geometry per material
  const bag = () => ({ position: [], normal: [], uv: [], color: [] });
  // colour: a THREE.Color or (position) => Color; uv: planar by the leading normal, in island units, so the ribs keep one size everywhere
  const dazu = (b, g0, color, m) => {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m);
    const P = g.attributes.position, N = g.attributes.normal, p = V();
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); const c = typeof color === 'function' ? color(p) : color, ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
      b.position.push(p.x, p.y, p.z); b.normal.push(N.getX(i), N.getY(i), N.getZ(i)); b.color.push(c.r, c.g, c.b);
      if (ay >= ax && ay >= az) b.uv.push(p.x, p.z); else if (ax >= az) b.uv.push(p.z, p.y); else b.uv.push(p.x, p.y);
    }
  };
  const geo = b => { const g = new THREE.BufferGeometry(); for (const [n, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(b[n], s)); return g; };
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
  // normals averaged over shared places, so faces meet without a crease
  const smooth = g => { g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, sum = new Map(), key = i => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`;
    for (let i = 0; i < P.count; i++) { const k = key(i), s = sum.get(k) || sum.set(k, V()).get(k); s.x += N.getX(i); s.y += N.getY(i); s.z += N.getZ(i); }
    for (let i = 0; i < P.count; i++) { const s = sum.get(key(i)); const l = s.length() || 1; N.setXYZ(i, s.x / l, s.y / l, s.z / l); } return g; };

  // an upholstered block: a rounded box (half sizes h, edge radius r); shape(p) bulges, dips and tufts it, piping follows the same shape
  function polster(h, r, seg, centre, shape) {
    const map = (u, v, w) => {                                                      // u, v, w in -1..1 on the cube
      const e = t => Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.5)), p = V(e(u) * h[0], e(v) * h[1], e(w) * h[2]);
      const core = V(clamp(p.x, r - h[0], h[0] - r), clamp(p.y, r - h[1], h[1] - r), clamp(p.z, r - h[2], h[2] - r));
      p.sub(core); if (p.lengthSq() > 0) p.setLength(r); p.add(core).add(V(...centre)); shape?.(p); return p;
    };
    const g = new THREE.BoxGeometry(2, 2, 2, ...seg), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const q = map(P.getX(i), P.getY(i), P.getZ(i)); P.setXYZ(i, q.x, q.y, q.z); }
    return { g: smooth(g), map };
  }
  // a piped seam along a loop or line given in cube coordinates
  const keder = (b, map, pts, color, closed = true, rad = .035) => {
    const path = [];
    for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; for (let k = 0; k < 10; k++) path.push(map(...a.map((x, j) => x + (c[j] - x) * k / 10))); }
    if (!closed) path.push(map(...pts[pts.length - 1]));
    dazu(b, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path, closed), path.length, rad, 4, closed), color);
  };

  // ---------------------------------------------------------------- materials
  // cord and leather come from the measured textures (16o): triplanar, so the ribs stand upright on the back and run front to back on the seats;
  // one tile holds about forty ribs. detail: the vertex colours (tint, wear, creases) stay, the texture is multiplied onto them.
  const glimmen = (m, rim) => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * .09 + diffuseColor.rgb * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * ${rim.toFixed(2)};`); };
    m.customProgramCacheKey = () => 'sofa-rand' + rim; return m; };
  const stoffMat = glimmen(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .9, sheen: 1, sheenRoughness: .45, sheenColor: C(0xffc9bc) }), .55);
  window.STOFF?.auf(stoffMat, 'corduroy', { detail: true, meter: 3.4, farbe: 0, staerke: 1, normal: 1.3, mischung: .25 });
  const lederMat = glimmen(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), .2);
  window.STOFF?.auf(lederMat, 'leather_worn', { detail: true, meter: 2.2, farbe: .25, staerke: .9, normal: 1.2 });
  const holzTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8c8b4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) { g.strokeStyle = `rgba(70,40,18,${rnd(.1, .45)})`; g.lineWidth = rnd(.6, 2.6); const y = rnd(0, h); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd(-6, 6), w * .7, y + rnd(-6, 6), w, y); g.stroke(); } });
  const holzMat = glimmen(new THREE.MeshStandardMaterial({ vertexColors: true, map: holzTex, roughness: .55 }), 0);
  window.STOFF?.auf(holzMat, 'nussbaum', { detail: true, meter: 1.5, farbe: .15, staerke: .6 });
  const teppichTex = canvasTex(1024, 512, (g, w, h) => {
    const rect = (m, c) => { g.fillStyle = c; g.fillRect(m, m, w - 2 * m, h - 2 * m); };
    rect(0, '#7a2e28'); rect(18, '#e2cda0'); rect(30, '#2e5a5c'); rect(58, '#c98a3c'); rect(66, '#8e3830');
    const diamond = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.fill(); };
    for (let x = 100; x < w - 60; x += 48) for (const y of [44, h - 44]) diamond(x, y, 16, 11, '#e2cda0');
    for (const [x, s] of [[270, 1], [512, 1.45], [754, 1]]) ['#e2cda0', '#2e5a5c', '#c98a3c', '#7a2e28', '#e2cda0'].forEach((c, i) => diamond(x, h / 2, (120 - i * 24) * s, (130 - i * 26) * s, c));
    for (let i = 0; i < 26000; i++) { g.fillStyle = rnd() < .5 ? 'rgba(255,240,220,.09)' : 'rgba(30,10,10,.12)'; g.fillRect(rnd(0, w), rnd(0, h), 2, 4); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(230,210,180,.07)'; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(20, 90), rnd(12, 50), 0, 0, TAU); g.fill(); } });
  const teppichMat = glimmen(new THREE.MeshStandardMaterial({ map: teppichTex, vertexColors: true, roughness: 1 }), 0);
  const fellMat = glimmen(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .95, sheen: 1, sheenRoughness: .6, sheenColor: C(0xffd9a8) }), .5);

  function bau(ziel, o = {}) {
    seed = 7;
    const stoff = bag(), leder = bag(), holz = bag(), teppich = bag(), fell = bag(), ohr = bag();
    const base = C(o.farbe ?? 0xb0565a), dunkel = base.clone().multiplyScalar(.62), abgewetzt = base.clone().lerp(C(0xf0c4b4), .45), naht = base.clone().lerp(C(0xf4d8c0), .3);
    const tone = (shade = 1, wear) => p => { const c = base.clone().multiplyScalar(shade * (.96 + .05 * Math.sin(p.x * 2.3 + p.z * 3.1) * Math.sin(p.y * 2.7))); const w = wear ? wear(p) : 0; return w > 0 ? c.lerp(abgewetzt, Math.min(1, w)) : c; };
    const g2 = (x, y, s) => Math.exp(-(x * x + y * y) / (s * s));
    const LOOP = y => [[-.93, y, -.93], [0, y, -.95], [.93, y, -.93], [.95, y, 0], [.93, y, .93], [0, y, .95], [-.93, y, .93], [-.95, y, 0]];

    // frame and back shell
    const rumpf = polster([4.72, .34, 1.58], .2, [30, 3, 10], [0, .9, -.02]); dazu(stoff, rumpf.g, tone(.82)); keder(stoff, rumpf.map, [[-.96, .9, .97], [.96, .9, .97]], naht, false);
    const schale = polster([4.0, 1.3, .27], .25, [26, 10, 3], [0, 2.0, -1.42], p => { if (p.y > 2.6) p.y += .2 * (1 - (p.x / 4.1) ** 4); });
    dazu(stoff, schale.g, tone(.85)); keder(stoff, schale.map, [[-.97, .9, .6], [-.5, .98, .7], [.5, .98, .7], [.97, .9, .6]], naht, false, .045);
    // three seat cushions, each sat in a little: a hollow behind the middle, a full front edge
    for (const cx of [-2.62, 0, 2.62]) {
      const tief = cx === 0 ? .1 : .15;
      const sitz = polster([1.3, .3, 1.24], .24, [16, 5, 14], [cx, 1.43, .38], p => {
        const u = (p.x - cx) / 1.3, w = (p.z - .38) / 1.24;
        if (p.y > 1.43) { p.y += .09 * (1 - u * u) * (1 - w * w * .6) - tief * g2(p.x - cx, p.z - .3, .8); p.y -= .02 * Math.sin(p.x * 11) * g2(p.x - cx, p.z + .5, .5); }
        if (w > .7) p.z += .08 * (1 - u * u);
      });
      dazu(stoff, sitz.g, tone(1, p => (p.z > 1.3 && p.y > 1.45 ? .55 : 0) + .3 * g2(p.x - cx, p.z - .35, .65) * (p.y > 1.5 ? 1 : 0)));
      keder(stoff, sitz.map, LOOP(.82), naht); keder(stoff, sitz.map, LOOP(-.8), dunkel);
    }
    // tufted back: deep buttons in a diamond pattern, folds running into each
    const KNOPF = [-2.9, -1.45, 0, 1.45, 2.9].map(x => [x, 3.0]).concat([-2.18, -.73, .73, 2.18].map(x => [x, 2.42]));
    const zug = p => { let d = 0; for (const [bx, by] of KNOPF) { const dx = p.x - bx, dy = p.y - by, q = dx * dx + dy * dy; if (q < .8) { const a = Math.atan2(dy, dx); d += .27 * Math.exp(-q / .045) - .055 * Math.sin(a * 6 + bx) * Math.exp(-q / .14) * Math.min(1, q * 14); } } return d; };
    const lehne = polster([3.92, .93, .27], .25, [80, 22, 3], [0, 2.53, -1.02], p => { if (p.z > -1.02) p.z += .06 * (1 - (p.x / 4) ** 6) - zug(p); if (p.y > 3.0) p.y += .14 * (1 - (p.x / 4) ** 4); });
    dazu(stoff, lehne.g, p => { const k = KNOPF.reduce((s, [x, y]) => s + g2(p.x - x, p.y - y, .2), 0); return base.clone().multiplyScalar(1 - .42 * Math.min(1, k)).lerp(abgewetzt, p.y > 3.25 ? .3 : 0); });
    keder(stoff, lehne.map, [[-.97, .86, .9], [-.6, .93, .9], [.6, .93, .9], [.97, .86, .9]], naht, false, .045);
    const knopf = new THREE.SphereGeometry(.11, 10, 8);
    for (const [x, y] of KNOPF) { const z = -1.02 + .27 + .06 * (1 - (x / 4) ** 6) - .25; dazu(stoff, knopf, dunkel.clone().lerp(base, .35), at(x, y + (y > 2.99 ? .12 * (1 - (x / 4) ** 4) : 0), z, 0, 0, 0, 1, 1, .55)); }
    // rolled arms with a scroll of piping on their faces
    for (const s of [-1, 1]) {
      const x = s * 4.38;
      const wange = polster([.46, .72, 1.55], .22, [6, 8, 10], [x, 1.62, 0]); dazu(stoff, wange.g, tone(.9));
      const rolle = polster([.56, .5, 1.66], .44, [12, 10, 14], [x + s * .03, 2.3, 0], p => { p.y -= .03 * g2(p.z - .2, 0, 1); });
      dazu(stoff, rolle.g, tone(1.02, p => (p.y > 2.62 ? .35 : 0) + (p.z > 1.45 ? .25 : 0)));
      const spiral = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU * 1.8, r = .38 - i / 48 * .3; spiral.push(V(x + Math.cos(a) * r * s, 2.3 + Math.sin(a) * r, 1.665 + i / 48 * .04)); }
      dazu(stoff, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 60, .03, 5), naht);
      dazu(stoff, knopf, dunkel, at(x, 2.3, 1.7, 0, 0, 0, 1.2, 1.2, .6));
      keder(stoff, wange.map, [[-.9, -.95, .97], [-.9, .6, .97]], naht, false); keder(stoff, wange.map, [[.9, -.95, .97], [.9, .6, .97]], naht, false);
    }
    // a small patch of another cloth on the front of the frame, sewn on by hand
    const flick = C(0xc99a52); dazu(stoff, new THREE.PlaneGeometry(.78, .5), p => flick.clone().multiplyScalar((Math.sin(p.x * 26) > .6 || Math.sin(p.y * 26) > .6) ? .72 : 1), at(-2.3, .92, 1.575, 0, 0, -.12));
    const stich = new THREE.BoxGeometry(.11, .025, .02), hell = C(0xf6e8cc);
    for (let i = 0; i < 18; i++) { const side = i % 4, k = ((i / 4 | 0) + .5) / 5 - .5, c = Math.cos(-.12), sn = Math.sin(-.12), lx = side < 2 ? k * .8 : (side === 2 ? -.39 : .39), ly = side < 2 ? (side ? .25 : -.25) : k * .5;
      dazu(stoff, stich, hell, at(-2.3 + lx * c - ly * sn, .92 + lx * sn + ly * c, 1.59, 0, 0, (side < 2 ? PI / 2 : 0) - .12 + rnd(-.2, .2))); }
    // turned feet in walnut
    const fuss = new THREE.LatheGeometry([[0, 0], [.13, 0], [.16, .04], [.1, .09], [.11, .13], [.19, .24], [.2, .3], [.12, .37], [.17, .41], [.17, .46], [.23, .48], [.23, .56], [0, .56]].map(p => new THREE.Vector2(...p)), 14), nuss = C(0x6a3c22);
    for (const x of [-4.35, 0, 4.35]) for (const z of [-1.3, 1.28]) dazu(holz, fuss, nuss, at(x, .14, z));

    // ---- pouf: a knitted round cushion with eight seams
    if (o.pouf !== false) {
      const pc = [4.5, .66, 3.3], senf = C(o.pouffarbe ?? 0xc08a58);
      const g = new THREE.SphereGeometry(1, 48, 20), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), rib = 1 + .045 * Math.pow(Math.abs(Math.sin(a * 4)), .4) - .02, q = Math.sign(y) * Math.pow(Math.abs(y), .62), h = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(y), 3.2))), l = Math.hypot(x, z) || 1;
        P.setXYZ(i, pc[0] + x / l * h * 1.12 * rib, pc[1] + q * .5 - (y > .9 ? .1 : 0), pc[2] + z / l * h * 1.12 * rib); }
      smooth(g); dazu(leder, g, p => { const a = Math.atan2(p.z - pc[2], p.x - pc[0]); return senf.clone().multiplyScalar(1 - .35 * Math.exp(-Math.pow(Math.sin(a * 4), 2) / .02) + (p.y > pc[1] + .3 ? .12 : 0)); });
      dazu(leder, knopf, senf.clone().multiplyScalar(.6), at(pc[0], 1.06, pc[2], 0, 0, 0, 1.6, .7, 1.6));
    }

    // ---- rug with fringes, under the front of the sofa and the table
    const white = C(0xffffff), tg = new THREE.PlaneGeometry(8.6, 4.4, 40, 20); tg.rotateX(-PI / 2);
    { const P = tg.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, Math.sin(P.getX(i) * 1.7) * Math.sin(P.getZ(i) * 2.3) * .012); tg.computeVertexNormals(); }
    const RY = .19, RZ = 2.75;
    { const g = tg.toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) { teppich.position.push(P.getX(i), P.getY(i) + RY, P.getZ(i) + RZ); teppich.normal.push(N.getX(i), N.getY(i), N.getZ(i)); teppich.uv.push(U.getX(i), U.getY(i)); teppich.color.push(1, 1, 1); } }
    const franse = new THREE.PlaneGeometry(.36, .032); franse.rotateX(-PI / 2);
    for (const s of [-1, 1]) for (let i = 0; i < 56; i++) { const n = teppich.uv.length; dazu(teppich, franse, white, at(s * 4.46, RY - .005, RZ - 2.14 + i * .078, 0, rnd(-.22, .22), 0));
      for (let k = n; k < teppich.uv.length; k += 2) { teppich.uv[k] = .012; teppich.uv[k + 1] = .5; } for (let k = teppich.color.length - 18; k < teppich.color.length; k += 3) teppich.color.splice(k, 3, 2.2, 3.4, 4.2); }

    // ---- pallet table: two pallets on each other, worn boards
    const T = { x: -.5, z: 3.75 }, brett = new THREE.BoxGeometry(1, 1, 1), ton = () => C(0xd8aa78).multiplyScalar(rnd(.72, 1.05));
    for (const [y0, turn] of [[.2, 0], [.56, .05]]) {
      const m0 = at(T.x, y0, T.z, 0, turn, 0), board = (x, y, z, w, h, d) => dazu(holz, brett, ton(), m0.clone().multiply(at(x, y, z, 0, rnd(-.012, .012), 0, w, h, d)));
      for (let i = 0; i < 5; i++) board(0, .31, -.82 + i * .41, 3.1, .07, .27);
      for (const x of [-1.4, 0, 1.4]) for (const z of [-.82, 0, .82]) board(x, .17, z, .3, .2, .3);
      for (const z of [-.82, 0, .82]) board(0, .035, z, 3.1, .07, .3);
    }
    const nagel = new THREE.CylinderGeometry(.03, .03, .02, 6); for (const x of [-1.4, 0, 1.4]) for (let i = 0; i < 5; i++) dazu(holz, nagel, C(0x3a342e), at(T.x + x, .915, T.z - .8 + i * .4));

    // ---- the cat: curled up, the head on its paws, the tail drawn round
    const rot = C(0xe0903e), streif = C(0x9a5420), weiss = C(0xf6e6cc), rosa = C(0xe89a94), schwarz = C(0x3a2014);
    const zeichnung = (p, u) => { const s = Math.sin(u * 34 + Math.sin(p.y * 9) * 1.4); return rot.clone().lerp(streif, s > .45 && p.y > .2 ? .85 : 0); };
    const wurst = (pts, radius, n, color) => {                                     // a tube whose thickness follows radius(u)
      const curve = new THREE.CatmullRomCurve3(pts), seg = 36, fr = curve.computeFrenetFrames(seg, false), g = new THREE.CylinderGeometry(1, 1, 1, n, seg, true), P = g.attributes.position, U = [];
      for (let i = 0; i < P.count; i++) { const u = clamp(.5 - P.getY(i), 0, 1), k = Math.round(u * seg), a = Math.atan2(P.getZ(i), P.getX(i)), q = curve.getPointAt(u), r = radius(u) * (1 + .035 * Math.sin(a * 13 + u * 90));
        q.addScaledVector(fr.normals[k], Math.cos(a) * r).addScaledVector(fr.binormals[k], Math.sin(a) * r); P.setXYZ(i, q.x, Math.max(.02, q.y), q.z); U.push(u); }
      smooth(g); const c = new Float32Array(P.count * 3), p = V(); for (let i = 0; i < P.count; i++) color(p.fromBufferAttribute(P, i), U[i]).toArray(c, i * 3);
      const h = g.toNonIndexed(), idx = g.index.array, N = h.attributes.normal;
      for (let i = 0; i < idx.length; i++) { const j = idx[i]; fell.position.push(P.getX(j), P.getY(j), P.getZ(j)); fell.normal.push(N.getX(i), N.getY(i), N.getZ(i)); fell.uv.push(0, 0); fell.color.push(c[j * 3], c[j * 3 + 1], c[j * 3 + 2]); }
    };
    const arc = (a0, a1, R, y, n = 8) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return V(Math.cos(a) * R, y, Math.sin(a) * R); });
    // the back runs round from the haunches to the neck; angles in the plane, +z towards the room
    wurst(arc(.45 * PI, -.85 * PI, .5, .34), u => .1 + .33 * Math.pow(Math.sin(clamp(u * .86 + .1, 0, 1) * PI), .5), 24, zeichnung);
    const kugel = new THREE.SphereGeometry(1, 20, 14);
    const teil = (b, x, y, z, sx, sy, sz, col, ry = 0, rz = 0) => dazu(b, kugel, col, at(x, y, z, 0, ry, rz, sx, sy, sz));
    teil(fell, .02, .28, .02, .5, .24, .5, p => zeichnung(p, Math.atan2(p.z, p.x) * .4));
    teil(fell, .1, .37, -.3, .42, .34, .38, p => zeichnung(p, p.x));                                       // haunch
    const H = V(.3, .42, .42);
    teil(fell, H.x, H.y, H.z, .3, .26, .28, p => p.y < H.y - .06 && p.z > H.z ? weiss : rot.clone().lerp(streif, Math.sin(p.x * 26) > .6 && p.y > H.y + .1 ? .8 : 0));
    for (const s of [-1, 1]) {
      teil(fell, H.x + s * .075, H.y - .09, H.z + .23, .095, .07, .075, weiss);                            // muzzle
      dazu(fell, new THREE.TorusGeometry(.055, .011, 5, 10, PI), schwarz, at(H.x + s * .12, H.y + .045, H.z + .26, -.18, s * .35, PI));   // closed eyes
      for (let k = -1; k <= 1; k++) dazu(fell, new THREE.CylinderGeometry(.004, .004, .32, 3), weiss, at(H.x + s * .27, H.y - .08 + k * .03, H.z + .22, 0, -s * .5, PI / 2 + s * k * .16));
      teil(fell, H.x + s * .17 - .03, .11, H.z + .14, .12, .09, .2, weiss, s * .2);                        // paws
    }
    teil(fell, H.x, H.y - .045, H.z + .3, .032, .022, .02, rosa);
    const spitz = new THREE.ConeGeometry(.13, .24, 4, 1);
    const ohrTeil = (b, s, m) => { dazu(b, spitz, rot, m.clone().multiply(at(0, .1, 0, 0, PI / 4, 0, 1, 1, .6))); dazu(b, spitz, rosa, m.clone().multiply(at(0, .08, .035, 0, PI / 4, 0, .62, .72, .3))); };
    ohrTeil(fell, -1, at(H.x - .18, H.y + .17, H.z, 0, -.2, .34)); ohrTeil(ohr, 1, at(0, 0, 0, 0, .2, -.34));
    wurst([V(-.28, .3, -.5), V(-.66, .16, -.1), V(-.62, .12, .38), V(-.24, .11, .66), V(.14, .1, .7), V(.46, .12, .62)], u => u > .92 ? .09 : .125 - u * .02, 10, (p, u) => u > .86 ? weiss : rot.clone().lerp(streif, Math.sin(u * 30) > .2 ? .85 : 0));

    const mesh = (b, mat, cast, parent = ziel) => { const m = new THREE.Mesh(geo(b), mat); m.castShadow = cast; m.receiveShadow = true; m.userData.live = true; parent.add(m); return m; };   // live: nobody merges or trims it
    mesh(stoff, stoffMat, true); mesh(holz, holzMat, false); if (o.pouf !== false) mesh(leder, lederMat, false); mesh(teppich, teppichMat, false);
    const katze = new THREE.Group(); katze.position.set(1.75, 1.7, .5); katze.rotation.y = -.25; katze.scale.setScalar(1.12);
    const leib = new THREE.Group(); katze.add(leib); ziel.add(katze);
    mesh(fell, fellMat, false, leib);
    const lauscher = mesh(ohr, fellMat, false, leib); lauscher.position.set(H.x + .18, H.y + .17, H.z);
    // soft contact shadows under sofa, pouf and table (one draw call)
    const weich = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(.6, 'rgba(0,0,0,.4)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const flach = new THREE.PlaneGeometry(1, 1); flach.rotateX(-PI / 2);
    const schatten = new THREE.InstancedMesh(flach, new THREE.MeshBasicMaterial({ map: weich, transparent: true, depthWrite: false, opacity: .7 }), 3);
    [[0, .205, .1, 12, 5], [4.5, .2, 3.3, 3.4, 3.4], [T.x, .21, T.z, 4.6, 3]].forEach(([x, y, z, w, d], i) => schatten.setMatrixAt(i, at(x, y, z, 0, 0, 0, w, 1, d)));
    schatten.count = o.pouf === false ? 1 : 3; ziel.add(schatten);
    // an ear twitches now and then (the set breathes the cat itself, it is one of its pets)
    updaters.push(t => { if (!ziel.visible) return; const u = t % 7.3; lauscher.rotation.z = u < .5 ? Math.sin(u * 25) * .32 * (1 - u / .5) : 0; });
    return { katze };
  }
  window.SITZECKE = { bau };
}
