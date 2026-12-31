// Cypher Vision · 16x-boxen (classic script, island broadcast). A hand-built club stack on each side of the booth: two bass bins with
// moving cones behind a grille, an open curved horn, a tweeter box with a slat lens, amp rack with VU needles, cables. Replaces the
// floating monoliths of 07-world. Four designs (sound · studio · maschine · riff for the sea) follow UMBAU.jetzt; a change is a stage lift: the stacks go
// down through the deck and come up again in the new design. ?boxen=<name> forces one, BOXEN.zeig(name). Units: 1 ≈ 31 cm.
{
  // ---- the old monoliths, their halos and the shockwave rings they spawn
  for (const o of stage.children) if (o.isGroup && Math.abs(Math.abs(o.position.x) - 11.5) < .01) o.visible = false;
  updaters.push(() => { for (const o of scene.children) { const p = o.geometry?.parameters; if (p && p.radius === 1 && p.tube === .05) o.visible = false; } });

  const V3 = THREE.Vector3, M4 = THREE.Matrix4, FL = .81, PI = Math.PI;
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // ================================================================ textures: colour, roughness and normal from one painted height
  const canvas = (s, paint) => { const c = document.createElement('canvas'); c.width = c.height = s; paint(c.getContext('2d'), s); return c; };
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const normalFrom = (c, k) => tex(canvas(c.width, (g, s) => {
    const h = c.getContext('2d').getImageData(0, 0, s, s).data, o = g.createImageData(s, s), H = (x, y) => h[(((y + s) % s) * s + (x + s) % s) * 4] / 255;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const dx = (H(x - 1, y) - H(x + 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * s + x) * 4;
      o.data[i] = 128 + 127 * dx / l; o.data[i + 1] = 128 + 127 * dy / l; o.data[i + 2] = 128 + 127 / l; o.data[i + 3] = 255; }
    g.putImageData(o, 0, 0);
  }));
  const speckle = (g, s, n, a, size) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * a})`; g.fillRect(rnd() * s, rnd() * s, size, size); } };
  const scratches = (g, s, n, col) => { g.lineWidth = 1; for (let i = 0; i < n; i++) { const x = rnd() * s, y = rnd() * s, a = rnd() * 6.3, l = 4 + rnd() * rnd() * 60; g.strokeStyle = col(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .35); g.stroke(); } };
  // veneer running along x: tonal bands, wavy annual rings, ray flecks, knots, pores; seams = staves of a glued horn
  const grain = (base, dark, rings = 46, seams = 0) => canvas(1024, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 26; i++) { const y = rnd() * s, h = 20 + rnd() * 120, gr = g.createLinearGradient(0, y - h, 0, y + h), c = rnd() > .5 ? '255,205,140' : '30,8,0';
      gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(.5, `rgba(${c},${.05 + rnd() * .14})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, y - h, s, h * 2); }
    g.strokeStyle = dark; const knots = [[rnd() * s, rnd() * s], [rnd() * s, rnd() * s]];
    for (let i = 0; i < rings * 1.6; i++) { const y = rnd() * s, a = 4 + rnd() * 26, f = 1 + (rnd() * 2 | 0), p = rnd() * 6.3; g.globalAlpha = .08 + rnd() * rnd() * .6; g.lineWidth = .8 + rnd() * rnd() * 11;
      for (const oy of [-s, 0, s]) { g.beginPath(); for (let x = 0; x <= s; x += 8) { let yy = y + oy + Math.sin(x / s * 2 * PI * f + p) * a + Math.sin(x / s * 2 * PI * 7 + p) * 2.5;
          for (const [kx, ky] of knots) { const dx = (x - kx) / 70, dy = yy - ky; yy += Math.sign(dy) * 24 * Math.exp(-dx * dx - dy * dy / 2400); } g.lineTo(x, yy); } g.stroke(); } }
    for (const [x, y] of knots) for (let r = 2; r < 17; r += 3) { g.globalAlpha = .75 - r * .035; g.lineWidth = 2.4; g.beginPath(); g.ellipse(x, y, r * 2.1, r, 0, 0, 7); g.stroke(); }
    g.globalAlpha = .4; g.fillStyle = dark; for (let i = 0; i < 9000; i++) g.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 10, 1);
    g.globalAlpha = .12; g.fillStyle = '#ffe2b0'; for (let i = 0; i < 1400; i++) g.fillRect(rnd() * s, rnd() * s, 1.5, 4 + rnd() * 9);
    g.globalAlpha = .8; if (seams) for (let i = 0; i < seams; i++) { g.fillStyle = dark; g.fillRect(0, i * s / seams, s, 3); }
    g.globalAlpha = 1;
  });
  const endGrain = (a, dark) => canvas(512, (g, s) => { g.fillStyle = a; g.fillRect(0, 0, s, s); g.strokeStyle = dark; for (let r = 20; r < s * 1.5; r += 9 + rnd() * 16) { g.globalAlpha = .3 + rnd() * .5; g.lineWidth = 2 + rnd() * 6; g.beginPath(); g.arc(-s * .2, s * 1.15, r, 0, 7); g.stroke(); }
    g.globalAlpha = 1; speckle(g, s, 9000, .25, 2); });
  // metal that has lived: tarnish clouds, rubbed bright spots, pits
  const patina = (base, spots, n = 150) => canvas(512, (g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) { const x = rnd() * s, y = rnd() * s, r = 4 + rnd() * rnd() * 55, c = spots[i % spots.length], gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${c},${.2 + rnd() * .6})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    speckle(g, s, 6000, .3, 1.5); });
  const flat = (col, a = .05) => canvas(512, (g, s) => { g.fillStyle = col; g.fillRect(0, 0, s, s); speckle(g, s, 9000, a, 2); });
  // roughness (green channel): a mean value, rubbed patches and hairline scratches
  const worn = {}, wear = (r, patch = .16) => worn[r + '/' + patch] || (worn[r + '/' + patch] = tex(canvas(512, (g, s) => { const v = x => `rgb(${x * 255},${x * 255},${x * 255})`; g.fillStyle = v(r); g.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { const x = rnd() * s, y = rnd() * s, rad = 15 + rnd() * 70, gr = g.createRadialGradient(x, y, 0, x, y, rad), t = Math.max(0, Math.min(1, r + (rnd() - .55) * patch * 2)) * 255 | 0;
      gr.addColorStop(0, `rgba(${t},${t},${t},.6)`); gr.addColorStop(1, `rgba(${t},${t},${t},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    speckle(g, s, 5000, .2, 2); scratches(g, s, 260, () => `rgba(${rnd() > .4 ? '255,255,255' : '0,0,0'},${.15 + rnd() * .3})`); })));
  const peel = canvas(512, (g, s) => { g.fillStyle = '#808080'; g.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},.09)`; g.beginPath(); g.arc(rnd() * s, rnd() * s, 1 + rnd() * 2.6, 0, 7); g.fill(); } });
  const nPeel = normalFrom(peel, 1.6);
  // plywood edge: layers across v
  const plies = (a, b, line) => canvas(256, (g, s) => { const n = 7; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, i * s / n, s, s / n + 1); g.fillStyle = line; g.fillRect(0, i * s / n, s, 3); }
    speckle(g, s, 3500, .16, 2); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(60,30,10,${rnd() * .3})`; g.fillRect(rnd() * s, rnd() * s, 3 + rnd() * 12, 1.5); } });
  const ribs = canvas(256, (g, s) => { for (let y = 0; y < s; y++) { const v = 128 + Math.sin(y / s * 2 * PI * 14) * 40; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, s, 1); } speckle(g, s, 2500, .2, 2); });
  const nRibs = normalFrom(ribs, 1.4);

  // ================================================================ materials, one set per design (roles are the same everywhere)
  const uGap = { value: 0 }, clip = new THREE.Plane(new V3(0, 1, 0), 0);
  renderer.localClippingEnabled = true;
  const lifted = m => { m.clippingPlanes = [clip]; m.onBeforeCompile = sh => { sh.uniforms.uGap = uGap;
    sh.vertexShader = 'uniform float uGap; attribute float aModul;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += uGap * aModul;'); };
    m.customProgramCacheKey = () => 'boxen-gap'; return m; };
  const std = o => new THREE.MeshStandardMaterial({ envMap: scene.environment, envMapIntensity: .8, ...o });
  const phys = o => new THREE.MeshPhysicalMaterial({ envMap: scene.environment, envMapIntensity: .9, ...o });
  const wood = (col, dark, rough, n = 46, seams = 0, coat = .7) => { const c = grain(col, dark, n, seams); return { map: tex(c, true), normalMap: normalFrom(c, 1.1), normalScale: new THREE.Vector2(.4, .4), roughnessMap: wear(rough + .12), roughness: 1, metalness: 0, clearcoat: coat, clearcoatRoughness: .16 }; };
  const lack = (col, rough, metal = 0, coat = 0) => ({ map: tex(flat(col), true), normalMap: nPeel, normalScale: new THREE.Vector2(.35, .35), roughnessMap: wear(rough), roughness: 1, metalness: metal, ...(coat ? { clearcoat: coat, clearcoatRoughness: .12, clearcoatRoughnessMap: wear(.3) } : {}) });
  const metall = (col, rough, spots, n) => ({ map: tex(patina(col, spots, n), true), roughnessMap: wear(rough, .26), roughness: 1, metalness: .92, envMapIntensity: 1.5 });
  const steel = () => { const c = canvas(512, (g, s) => { g.fillStyle = '#8b8e90'; g.fillRect(0, 0, s, s); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * .07})`; g.fillRect(rnd() * s, rnd() * s, 30 + rnd() * 160, 1); }
      for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${rnd() > .4 ? '96,56,32' : '30,36,46'},${rnd() * .22})`; g.beginPath(); g.ellipse(rnd() * s, rnd() * s, 6 + rnd() * 50, 4 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); } });
    return { map: tex(c, true), normalMap: normalFrom(c, .7), roughnessMap: wear(.42, .25), roughness: 1, metalness: .85, envMapIntensity: 1.3 }; };
  const leatherC = canvas(512, (g, s) => { g.fillStyle = '#6e3d22'; g.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '190,120,70' : '20,8,2'},${rnd() * .25})`; g.beginPath(); g.arc(rnd() * s, rnd() * s, 2 + rnd() * 7, 0, 7); g.fill(); }
    for (const y of [s * .13, s * .87]) { g.fillStyle = 'rgba(20,8,0,.6)'; g.fillRect(0, y - 9, s, 18); g.strokeStyle = '#e8d2a6'; g.lineWidth = 9; g.lineCap = 'round'; for (let x = 8; x < s; x += 42) { g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + 24, y - 4); g.stroke(); } } });
  const leather = () => ({ map: tex(leatherC, true), normalMap: normalFrom(leatherC, 2), roughness: .55 });
  const GOLD = ['70,42,12', '46,28,10', '255,236,170', '74,96,70'], VERD = ['58,150,128', '96,178,150', '40,60,40', '230,190,110'];
  const DESIGNS = {
    sound: () => ({   // warm wood and brass
      body: wood('#8a4a22', '#2e1205', .26), ply: { map: tex(plies('#d8ab6c', '#b27f46', '#4d2e14'), true), roughness: .45, clearcoat: .5 }, end: { map: tex(endGrain('#b9854c', '#5a3416'), true), roughness: .6 },
      baffle: lack('#1b140f', .6), horn: wood('#b06c30', '#3c1906', .22, 60, 8, 1), hornOut: wood('#6e3416', '#220b02', .24, 50, 8, 1),
      metal: metall('#d3a352', .27, GOLD), grille: metall('#a87f3e', .38, GOLD), leather: leather(), cone: { color: 0x54412f, roughness: .82 }, face: lack('#2b211a', .4, .3, .6) }),
    studio: () => ({  // matt white and dark walnut (kept below clipping under the stage lights)
      body: lack('#a39f95', .55, 0, .35), ply: wood('#4a2a19', '#100502', .3), end: { map: tex(endGrain('#5a3824', '#1a0a03'), true), roughness: .55 }, baffle: wood('#3c2214', '#0c0402', .38, 60),
      horn: wood('#6d4328', '#1a0a03', .24, 70, 8, 1), hornOut: lack('#a8a49a', .42, 0, .8),
      metal: metall('#a9a9a6', .34, ['60,56,50', '235,235,228'], 90), grille: wood('#60391f', '#150802', .32, 30), leather: leather(), cone: { color: 0x6e695f, roughness: .85 }, face: lack('#98958d', .5, .2) }),
    maschine: () => ({ // raw steel
      body: steel(), ply: { ...steel(), color: 0x6c7076 }, end: { ...steel(), color: 0x50545a }, baffle: lack('#1b1d20', .5, .5), horn: { ...steel(), color: 0xb6bcc4 }, hornOut: { ...steel(), color: 0x787d84 },
      metal: metall('#8f959d', .3, ['96,56,32', '30,34,44', '220,226,232']), grille: metall('#595e66', .4, ['110,62,30', '20,24,30']), leather: { ...leather(), color: 0x55555a }, cone: { color: 0x70757d, roughness: .42, metalness: .8 }, face: steel() }),
    riff: () => ({ // the sea: ship timber and brass gone green
      body: wood('#4a4632', '#14160c', .42, 46, 6, .5), ply: metall('#8a7440', .45, VERD, 260), end: metall('#6e6238', .5, VERD, 260), baffle: lack('#0f2224', .6), horn: metall('#b08c48', .28, VERD, 120), hornOut: metall('#7c6a3a', .42, VERD, 300),
      metal: metall('#a88a48', .36, VERD, 240), grille: metall('#8c7640', .42, VERD, 240), leather: { ...leather(), color: 0x6a7a5a }, cone: { color: 0x27463f, roughness: .7 }, face: metall('#6a5c34', .45, VERD, 200) }) };
  const built = {}, PHYS = { body: 1, ply: 1, horn: 1, hornOut: 1, face: 1 };
  const design = n => built[n] || (built[n] = (() => { const d = DESIGNS[n](), m = {};
    for (const k in d) { const o = { vertexColors: true, ...(k === 'cone' ? { normalMap: nRibs, normalScale: new THREE.Vector2(.5, .5), side: THREE.DoubleSide } : /^horn/.test(k) ? { side: THREE.DoubleSide } : {}), ...d[k] };
      m[k] = lifted(PHYS[k] || o.clearcoat ? phys(o) : std(o)); }
    return m; })());
  const rubber = lifted(std({ vertexColors: true, color: 0x0d0d0e, roughness: .72, roughnessMap: wear(.9), envMapIntensity: .5 }));

  // ================================================================ geometry helpers
  const xf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
  const rbox = (w, h, d, r = .06, s = 3) => {                      // box with truly rounded edges
    const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, half = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = new V3();
    for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)];
      for (let a = 0; a < 3; a++) { const k = Math.round((c[a] + .5) * n); v[a] = k <= s ? -half[a] + r * (1 - Math.cos(k / s * PI / 2)) : half[a] - r * (1 - Math.cos((n - k) / s * PI / 2)); }
      const inner = v.map((x, a) => Math.max(-half[a] + r, Math.min(half[a] - r, x))); q.set(v[0] - inner[0], v[1] - inner[1], v[2] - inner[2]).normalize();
      p.setXYZ(i, inner[0] + q.x * r, inner[1] + q.y * r, inner[2] + q.z * r); nn.setXYZ(i, q.x, q.y, q.z); }
    return g;
  };
  const cyl = (r, l, n = 20, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n);
  const torus = (r, t, a = 64, b = 12, arc = PI * 2) => new THREE.TorusGeometry(r, t, b, a, arc);
  // same grain size everywhere; every piece gets its own cut of the veneer, running along its longest edge
  const boxUV = g => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; g.computeBoundingBox();
    const b = g.boundingBox, tall = b.max.y - b.min.y > 1.15 * Math.max(b.max.x - b.min.x, b.max.z - b.min.z), ou = rnd(), ov = rnd();
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      let [u, v] = ax > ay && ax > az ? [p.getZ(i), p.getY(i)] : ay > az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
      if (tall && !(ay > ax && ay > az)) [u, v] = [v, u]; uv.setXY(i, u / 3.4 + ou, v / 3.4 + ov); } return g; };
  const plyUV = (g, along, mid, th) => { const p = g.attributes.position, uv = g.attributes.uv;            // layers follow the panel edge
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, (along === 'y' ? y : x) / 1.5, ((along === 'y' ? x : y) - mid) / th + .5); } return g; };
  // merged by material; the vertex colour carries what hand work leaves: every piece its own shade, grime low down and underneath
  const merge = list => { const gs = list.map(([g, mod]) => { const o = g.index ? g.toNonIndexed() : g, P = o.attributes.position, N = o.attributes.normal, n = P.count;
      o.setAttribute('aModul', new THREE.BufferAttribute(new Float32Array(n).fill(mod), 1));
      if (!o.attributes.color) { const c = new Float32Array(n * 3), t = .86 + rnd() * .2, tg = .97 + rnd() * .05, tb = .94 + rnd() * .08;
        for (let i = 0; i < n; i++) { const low = Math.max(0, 1 - (P.getY(i) - FL) / 1.3), k = t * (1 - .3 * low * low) * (N.getY(i) < -.5 ? .7 : 1); c[i * 3] = k; c[i * 3 + 1] = k * tg; c[i * 3 + 2] = k * tb; }
        o.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      return o; });
    const out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv', 'color', 'aModul']) { const size = gs[0].attributes[k].itemSize, a = new Float32Array(gs.reduce((s, g) => s + g.attributes[k].count * size, 0)); let o = 0; for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, size)); }
    return out; };
  const paint = (g, r, gr, b) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([r, gr, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };

  // ================================================================ the stack
  const bins = {}, grilles = { sound: [], studio: [], maschine: [], riff: [] }, cones = [], needles = [], cables = [], shadows = [], faces = [];
  const extra = { grime: [], stencil: [], glass: [], glow: [], halo: [], sea: [] };
  const deco = (kind, g) => extra[kind].push([g.applyMatrix4(M), mod]);
  let M = new M4(), mod = 0;
  const put = (role, g, noUV) => { if (!noUV) boxUV(g); (bins[role] = bins[role] || []).push([g.applyMatrix4(M), mod]); return g; };
  const screw = (x, y, z, rx = PI / 2, ry = 0, r = .055) => { const a = rnd() * 3;
    put('metal', xf(new THREE.SphereGeometry(r, 12, 6, 0, PI * 2, 0, PI / 2).scale(1, .55, 1), x, y, z, rx, ry));
    put('rubber', xf(xf(new THREE.BoxGeometry(r * 1.5, .016, r * .28), 0, r * .55, 0, 0, a), x, y, z, rx, ry)); };
  const W = 3.3, H = 3.0, D = 2.6, T = .18;

  const weave = (list, w, h, x, y, z, sp, r, turn) => {
    for (let d = 0; d < 2; d++) { const a = turn + d * PI / 2, ux = Math.cos(a), uy = Math.sin(a), R = Math.hypot(w, h) / 2, K = Math.ceil(R / sp);
      for (let k = -K; k <= K; k++) { const pts = [], off = (k + .5 * d) * sp;
        for (let t = -R; t <= R; t += sp / 3) { const px = ux * t - uy * off, py = uy * t + ux * off; if (Math.abs(px) <= w / 2 && Math.abs(py) <= h / 2) pts.push(new V3(x + px, y + py, z + Math.cos(t / sp * PI + (k + d) * PI) * r * 1.1 * (d ? -1 : 1))); }
        if (pts.length > 2) list.push([boxUV(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length - 1, r, 5)).applyMatrix4(M), mod]); } }
  };
  const slat = (w, h, d, bow) => { const g = new THREE.BoxGeometry(w, h, d, 24, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getX(i) / w * 2; p.setZ(i, p.getZ(i) + bow * (1 - k * k)); } g.computeVertexNormals(); return g; };
  const bassBin = y0 => {
    const zf = D / 2, cy = y0 + H / 2, iw = W - 2 * T, ih = H - 2 * T;
    for (const s of [-1, 1]) {
      put('body', xf(rbox(T, H, D - .12, .05), s * (W - T) / 2, cy, -.06));
      put('body', xf(rbox(iw + .04, T, D - .12, .04), 0, cy + s * (H - T) / 2, -.06));
      put('ply', plyUV(xf(rbox(T, H, .16, .04), s * (W - T) / 2, cy, zf - .08), 'y', s * (W - T) / 2, T), true);
      put('ply', plyUV(xf(rbox(iw, T, .16, .04), 0, cy + s * (H - T) / 2, zf - .08), 'x', cy + s * (H - T) / 2, T), true);
      // handle: dark dish, stitched leather strap with slack, two brass keepers
      put('rubber', xf(rbox(.05, .5, 1.1, .02), s * (W / 2 + .005), cy + .35, 0));
      const strap = new THREE.BoxGeometry(.9, .045, .2, 28, 1, 1), sp = strap.attributes.position, belly = .15 + rnd() * .05, sag = .05 + rnd() * .09;
      for (let i = 0; i < sp.count; i++) { const u = sp.getX(i) / .9 + .5, k = Math.sin(PI * u), w = sp.getZ(i); sp.setXYZ(i, s * (W / 2 + .05 + belly * k - sp.getY(i) * s * s), cy + .45 - sag * k + w, -.45 + .9 * u); }
      strap.computeVertexNormals(); { const uv = strap.attributes.uv, nn = strap.attributes.normal; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.4, Math.abs(nn.getX(i)) > .5 ? uv.getY(i) : .5); }
      if (s < 0) { const q = strap.index.array; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]]; strap.computeVertexNormals(); }
      put('leather', strap, true);
      for (const oz of [-.46, .46]) { put('metal', xf(rbox(.07, .28, .14, .025), s * (W / 2 + .045), cy + .45, oz)); for (const oy of [-.08, .08]) put('metal', xf(new THREE.SphereGeometry(.028, 8, 6), s * (W / 2 + .085), cy + .45 + oy, oz)); }
    }
    put('body', xf(rbox(iw + .04, ih + .04, T, .03), 0, cy, -zf + .16));
    // baffle with the driver hole
    const sh = new THREE.Shape(); sh.moveTo(-iw / 2, -ih / 2); sh.lineTo(iw / 2, -ih / 2); sh.lineTo(iw / 2, ih / 2); sh.lineTo(-iw / 2, ih / 2); sh.closePath();
    sh.holes.push(new THREE.Path().absarc(0, 0, 1.17, 0, PI * 2, true));
    put('baffle', xf(new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 48 }), 0, cy, zf - .5));
    const zb = zf - .375;
    put('metal', xf(torus(1.19, .055, 72), 0, cy, zb));
    put('rubber', xf(torus(1.05, .1, 72), 0, cy, zb - .03));
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * PI * 2; screw(Math.cos(a) * 1.29, cy + Math.sin(a) * 1.22, zb + .01); }
    cones.push({ m: M.clone().multiply(new M4().makeTranslation(0, cy, zb - .02)), r: 1, mod, band: 'bass' });
    for (const s of [-1, 1]) for (const t of [-1, 1]) put('end', xf(rbox(T - .02, .03, .15, .008, 1), s * (W - T) / 2, cy + t * (H / 2 + .004), zf - .08));
    deco('grime', xf(new THREE.PlaneGeometry(iw, ih), 0, cy, zf - .372));
    for (const s of [-1, 1]) deco('grime', xf(new THREE.PlaneGeometry(D - .14, H - .06), s * (W / 2 + .002), cy, -.06, 0, s * PI / 2));
    // corner irons: three folded plates per front corner, two screws each face
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const x = sx * W / 2, y = cy + sy * H / 2;
      put('metal', xf(rbox(.34, .34, .035, .015, 2), x - sx * .15, y - sy * .15, zf + .008));
      put('metal', xf(rbox(.035, .34, .34, .015, 2), x + sx * .008, y - sy * .15, zf - .15));
      put('metal', xf(rbox(.34, .035, .34, .015, 2), x - sx * .15, y + sy * .008, zf - .15));
      put('metal', xf(new THREE.SphereGeometry(.07, 10, 8), x - sx * .02, y - sy * .02, zf - .02));
      screw(x - sx * .24, y - sy * .09, zf + .028); screw(x - sx * .09, y - sy * .24, zf + .028);
    }
    for (const sx of [-1, 1]) for (const oy of [-.55, .55]) screw(sx * (W - T) / 2, cy + oy, zf + .002);
    for (const sy of [-1, 1]) for (const ox of [-.62, .62]) screw(ox, cy + sy * (H - T) / 2, zf + .002);
    // grilles, one per design, standing in front of the cone inside the frame
    const zg = zf - .12, wire = (list, len, r, x, y, a, z = zg) => list.push([boxUV(xf(cyl(r, len, 8), x, y, z, 0, 0, a)).applyMatrix4(M), mod]);
    weave(grilles.sound, iw, ih, 0, cy, zg, .25, .0105, PI / 4);                                      // sound: woven brass, on the bias
    weave(grilles.maschine, iw, ih, 0, cy, zg, .23, .019, 0);                                         // maschine: heavy woven steel
    for (let y = -ih / 2 + .06; y < ih / 2 - .09;) { const h = .045 + rnd() * .05;                    // studio: bowed walnut slats, cut by hand
      grilles.studio.push([boxUV(xf(slat(iw, h, .075, .09), 0, cy + y + h / 2, zg - .03)).applyMatrix4(M), mod]); y += h + .09 + rnd() * .1; }
    const port = g => grilles.riff.push([boxUV(g).applyMatrix4(M), mod]), zr = zf - .1;                // riff: a porthole with its bolts and bars
    port(xf(torus(1.24, .14, 72, 14), 0, cy, zr)); port(xf(torus(1.4, .045, 72, 8), 0, cy, zr - .04));
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; port(xf(new THREE.SphereGeometry(.072, 10, 8), Math.cos(a) * 1.25, cy + Math.sin(a) * 1.25, zr + .12)); }
    for (const x of [-.4, .4]) wire(grilles.riff, 2.25, .028, x, cy, 0, zr); wire(grilles.riff, 2.4, .028, 0, cy, PI / 2, zr);
    for (const t of [-.5, .5]) port(xf(rbox(.3, .2, .12, .04), -1.38, cy + t, zr));
  };

  // open horn: a flaring superellipse, rounded rectangle at the mouth, circle at the throat
  const hornAt = (t, a, hw, hh, depth, th) => { const k = Math.pow(1 - t, 2.4), e = 2 / (2 + 3 * (1 - t)), c = Math.cos(a), s = Math.sin(a);
    return new V3(Math.sign(c) * Math.pow(Math.abs(c), e) * (th + (hw - th) * k), Math.sign(s) * Math.pow(Math.abs(s), e) * (th + (hh - th) * k), -t * depth); };
  const hornGeo = (hw, hh, depth, th) => { const A_ = 72, B = 28, g = new THREE.PlaneGeometry(1, 1, A_, B), p = g.attributes.position, uv = g.attributes.uv;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A_; i++) { const v = hornAt(j / B, i / A_ * PI * 2, hw, hh, depth, th), k = j * (A_ + 1) + i; p.setXYZ(k, v.x, v.y, v.z); uv.setXY(k, j / B * .8, i / A_ * 3); }
    g.computeVertexNormals(); return g; };
  const lip = (hw, hh, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => hornAt(0, i / 48 * PI * 2, hw, hh, 1, .3)), true), 120, r, 10, true);

  const midHorn = y0 => {
    const hw = 1.6, hh = 1.02, depth = 1.75, th = .34, zm = 1.15, cy = y0 + 1.2;
    put('body', xf(rbox(3.3, .16, 2.3, .05), 0, y0 + .08, -.1));
    put('horn', xf(hornGeo(hw, hh, depth, th), 0, cy, zm), true);
    put('hornOut', xf(hornGeo(hw + .05, hh + .05, depth, th + .05), 0, cy, zm), true);
    put('horn', xf(lip(hw, hh, .085), 0, cy, zm));
    put('metal', xf(lip(hw * .985, hh * .975, .022), 0, cy, zm + .08));
    for (let i = 0; i < 14; i++) { const v = hornAt(0, (i + .5) / 14 * PI * 2, hw, hh, 1, th); screw(v.x, cy + v.y, zm + .08); }
    const zt = zm - depth;
    const bullet = []; for (let i = 0; i <= 16; i++) { const k = i / 16; bullet.push(new THREE.Vector2(.17 * Math.sqrt(Math.max(0, 1 - k * k)) * (1 - .25 * k) + .001, k * .62)); }
    put('metal', xf(new THREE.LatheGeometry(bullet, 32), 0, cy, zt + .14, PI / 2));
    for (let i = 0; i < 3; i++) put('metal', xf(xf(new THREE.BoxGeometry(.022, th + .06, .1), 0, (th + .06) / 2, 0), 0, cy, zt + .24, 0, 0, i * PI * 2 / 3 + .5));
    put('metal', xf(torus(.5, .022, 48, 8), 0, cy, zm - .78));
    put('metal', xf(torus(th + .03, .05, 40), 0, cy, zt));
    put('metal', xf(cyl(.5, .5, 32), 0, cy, zt - .3, PI / 2)); put('rubber', xf(cyl(.56, .16, 32), 0, cy, zt - .42, PI / 2)); put('metal', xf(cyl(.2, .14, 20), 0, cy, zt - .6, PI / 2));
    cones.push({ m: M.clone().multiply(new M4().makeTranslation(0, cy, zt + .1)), r: .33, mod, band: 'mid' });
    for (const s of [-1, 1]) {                                     // curved ply cradles carry the horn
      const c = new THREE.Shape(); c.moveTo(-1.0, 0); c.lineTo(1.05, 0); c.quadraticCurveTo(.95, .5, .5, .42); c.quadraticCurveTo(-.1, .3, -.55, .75); c.quadraticCurveTo(-.9, .9, -1.0, .6); c.closePath();
      put('ply', xf(new THREE.ExtrudeGeometry(c, { depth: .12, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2, curveSegments: 16 }), +.06, 0, 0, 0, -PI / 2).translate(s * .68, y0 + .16, -.05), false);
      screw(s * .68, y0 + .162, 1.02, 0, 0);
    }
  };

  const topBox = y0 => {
    const w = 2.5, h = 1.15, d = 1.3, cy = y0 + h / 2 + .06;
    put('ply', xf(rbox(2.7, .1, 1.45, .035), 0, y0 - .07, -.17));       // a shelf on four posts carries it over the horn
    for (const s of [-1, 1]) for (const z of [.3, -.7]) { put('metal', xf(cyl(.05, y0 - 6.54, 12), s * 1.18, (y0 + 6.42) / 2, z)); put('metal', xf(cyl(.1, .06, 16), s * 1.18, 6.57, z)); screw(s * 1.18, y0 - .02, z, 0, 0); }
    for (const s of [-1, 1]) { put('rubber', xf(cyl(.14, .1, 14), s * .9, y0 + .03, .2)); put('rubber', xf(cyl(.14, .1, 14), s * .9, y0 + .03, -.55)); }
    put('body', xf(rbox(w, h, d, .16, 5), 0, cy, -.15));
    put('baffle', xf(rbox(w - .3, h - .3, .08, .03), 0, cy, d / 2 - .14));
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .5;
      put('metal', xf(torus(.19, .03, 32, 8), x, cy, d / 2 - .09)); put('metal', xf(new THREE.SphereGeometry(.09, 20, 10, 0, PI * 2, 0, PI / 2), x, cy, d / 2 - .1, PI / 2)); put('rubber', xf(torus(.12, .035, 24, 8), x, cy, d / 2 - .1)); }
    for (let k = 0; k < 4; k++) {                                  // acoustic lens: bowed blades
      const c = new THREE.Shape(); c.moveTo(-1.06, 0); c.quadraticCurveTo(0, .72, 1.06, 0); c.lineTo(1.02, -.04); c.quadraticCurveTo(0, .34, -1.02, -.04); c.closePath();
      put('metal', xf(new THREE.ExtrudeGeometry(c, { depth: .028, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 28 }), 0, 0, 0, PI / 2).translate(0, cy - .3 + k * .2, d / 2 - .08));
    }
    for (const s of [-1, 1]) for (const o of [-.38, .38]) screw(s * (w / 2 - .14), cy + o, d / 2 - .15 + .012);
  };

  const rack = () => {
    const w = 1.7, h = 2.2, d = 1.4;
    for (const s of [-1, 1]) { put('body', xf(rbox(.14, h, d, .05), s * (w / 2 - .07), h / 2 + .14, 0));
      for (const z of [-.55, .55]) put('rubber', xf(cyl(.1, .14, 12), s * .65, .07, z));
      for (let k = 0; k < 6; k++) screw(s * (w / 2 - .22), .42 + k * .35, d / 2 - .02); }
    put('body', xf(rbox(w - .2, .12, d, .03), 0, h + .08, 0)); put('body', xf(rbox(w - .2, .12, d, .03), 0, .2, 0));
    put('rubber', xf(rbox(w - .28, h - .1, d - .25, .03), 0, h / 2 + .14, -.08));
    for (const [y, uh] of [[.62, .62], [1.96, .82]]) { put('face', xf(rbox(w - .28, uh - .05, .1, .025), 0, y, d / 2 - .12));
      for (const s of [-1, 1]) { screw(s * .62, y + uh / 2 - .11, d / 2 - .06, PI / 2, 0, .035); screw(s * .62, y - uh / 2 + .11, d / 2 - .06, PI / 2, 0, .035); } }
    // open tube stage: glass, warm filaments, a brass shelf
    put('metal', xf(rbox(w - .3, .07, .34, .015), 0, .99, d / 2 - .19));
    for (let k = 0; k < 4; k++) { const x = -.45 + k * .3, z = d / 2 - .11, h = .26 + rnd() * .06;
      put('metal', xf(cyl(.085, .08, 16), x, 1.06, z)); deco('glass', xf(new THREE.CapsuleGeometry(.075, h - .1, 6, 14), x, 1.1 + h / 2, z));
      deco('glow', xf(new THREE.CapsuleGeometry(.014, h * .5, 3, 8), x, 1.09 + h / 2, z)); put('metal', xf(cyl(.04, .03, 10), x, 1.1 + h * .28, z));
      deco('halo', xf(new THREE.PlaneGeometry(.34, h + .2), x, 1.1 + h / 2, z - .075)); }
    for (const y of [.62]) for (let k = 0; k < 4; k++) { const x = -.42 + k * .28;
      put('metal', xf(cyl(.09, .11, 20), x, y, d / 2 - .03, PI / 2)); put('rubber', xf(new THREE.BoxGeometry(.018, .09, .016), 0, .035, 0, 0, 0, (rnd() - .5) * 2.4).translate(x, y, d / 2 + .033)); }
    for (const s of [-1, 1]) {                                     // two VU meters in the top unit
      const x = s * .35, y = 1.96;
      put('metal', xf(rbox(.64, .54, .06, .025), x, y, d / 2 - .055));
      faces.push([xf(new THREE.PlaneGeometry(.56, .46), x, y, d / 2 - .022).applyMatrix4(M), mod]);
      needles.push({ m: M.clone().multiply(new M4().makeTranslation(x, y - .17, d / 2 - .008)), mod, ch: s });
      put('rubber', xf(rbox(.2, .09, .04, .015), x, y - .2, d / 2));
    }
  };

  const shadow = (x, z, w, d, ry) => shadows.push([xf(new THREE.PlaneGeometry(w, d), 0, 0, 0, -PI / 2, ry).translate(x, FL + .012, z), 0]);
  for (const sx of [-1, 1]) {
    M = new M4().makeTranslation(sx * 7.05, FL, .1).multiply(new M4().makeRotationY(-sx * .2)); mod = 1;
    for (const x of [-1.35, 1.35]) for (const z of [-.95, .95]) {   // spike on a disc
      put('metal', xf(cyl(.17, .045, 24), x, .025, z)); put('metal', xf(new THREE.ConeGeometry(.1, .2, 20), x, .145, z, PI)); put('metal', xf(cyl(.13, .07, 6), x, .275, z)); }
    bassBin(.3);
    for (const x of [-1.3, 1.3]) for (const z of [-.9, .9]) put('rubber', xf(cyl(.13, .08, 14), x, 3.33, z));
    mod = 2; bassBin(3.36); mod = 3; midHorn(6.38); mod = 4; topBox(8.72);
    mod = 1; { const g = new THREE.PlaneGeometry(.66, .2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * .5 + (sx < 0 ? .5 : 0));
      deco('stencil', xf(g, sx * .98, .3 + .33, D / 2 - .366)); }
    // connector plates on the inner side
    mod = 1; for (const y of [.95, 4.0]) { put('metal', xf(rbox(.05, .42, .42, .02), -sx * (W / 2 + .012), y, -.7)); put('rubber', xf(cyl(.11, .2, 14), -sx * (W / 2 + .1), y, -.7, 0, 0, PI / 2)); }
    const at = (x, y, z) => new V3(x, y, z).applyMatrix4(M), i = -sx;
    const c1 = at(i * (W / 2 + .18), .95, -.7), c2 = at(i * (W / 2 + .18), 4.0, -.7);
    mod = 0; M = new M4().makeTranslation(sx * 4.45, FL, 2.0).multiply(new M4().makeRotationY(-sx * .16));
    rack();
    const y = FL + .075, run = (pts, r = .065) => { const c = new THREE.CatmullRomCurve3(pts.map((p, i) => p.isVector3 ? p : new V3(sx * p[0] + (rnd() - .5) * .35, p[1], p[2] + (rnd() - .5) * .35)));
      cables.push([new THREE.TubeGeometry(c, 120, r, 10), 0]);
      for (const [t, d] of [[0, 1], [1, -1]]) { const a = c.getPointAt(t), dir = c.getTangentAt(t).multiplyScalar(d), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir), m0 = M; M = new M4(); mod = 0;
        const at = (role, g, off) => put(role, g.applyQuaternion(q).translate(a.x + dir.x * off, a.y + dir.y * off, a.z + dir.z * off));
        at('rubber', cyl(r * 1.75, .24, 14, r * 1.35), .13); at('metal', cyl(r * 1.9, .07, 16), .03); at('metal', torus(r * 1.55, .014, 20, 6).rotateX(PI / 2), .2); M = m0; } };
    run([c1, [5.25, 1.4, -.5], [5.1, y, .5], [5.5, y, 1.9], [5.6, y, 3.1], [4.9, y, 3.3], [4.3, y, 2.9], [4.4, 1.3, 1.3]]);
    run([c2, [5.0, 3.2, -.8], [4.9, 1.1, -.4], [5.15, y, .9], [4.9, y, 3.6], [3.9, y, 3.7], [3.6, y, 2.7], [3.3, y, 2.0], [2.9, 1.0, 1.5]], .06);
    run([[4.2, 1.6, 1.3], [4.0, y, .6], [3.5, y, .2], [3.3, y, .9], [2.9, 1.2, 1.0]], .05);
    run([[5.3, 1.1, 1.6], [5.5, y, 2.4], [4.9, y, 3.9], [5.5, y + .03, 4.4], [6.0, y + .08, 3.8], [5.3, y + .14, 3.5], [4.4, y, 4.1], [3.5, y, 3.5], [3.2, 1.0, 2.3]], .045);
    shadow(sx * 7.05, .1, 5.0, 4.4, -sx * .2); shadow(sx * 4.45, 2.0, 2.8, 2.4, -sx * .16);
  }

  // ---- what the sea leaves on them: barnacles in clusters, corals, one starfish
  const volcano = [[1, 0], [.78, .42], [.46, .72], [.3, .74], [.2, .46], [.001, .42]].map(([x, y]) => new THREE.Vector2(x, y));
  const coral = (base, dir, len, r, depth, col) => { const mid = base.clone().addScaledVector(dir, len * .55).add(new V3((rnd() - .5) * len * .35, len * .08, (rnd() - .5) * len * .25)), end = base.clone().addScaledVector(dir, len);
    extra.sea.push([paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([base, mid, end]), 6, r, 6), ...col), 1]);
    extra.sea.push([paint(new THREE.SphereGeometry(r * 1.2, 7, 5).translate(end.x, end.y, end.z), col[0] * 1.3, col[1] * 1.3, col[2] * 1.3), 1]);
    if (depth) for (let i = 0; i < 2; i++) coral(i ? mid : end, dir.clone().add(new V3(rnd() - .5, rnd() * .5, rnd() - .5).multiplyScalar(1.5)).normalize(), len * .72, r * .72, depth - 1, col); };
  for (const sx of [-1, 1]) {
    const S = new M4().makeTranslation(sx * 7.05, FL, .1).multiply(new M4().makeRotationY(-sx * .2)), at = (x, y, z) => new V3(x, y, z).applyMatrix4(S), R = new THREE.Matrix3().setFromMatrix4(S);
    const barnacle = (p, n) => { const r = .035 + rnd() * rnd() * .1, g = new THREE.LatheGeometry(volcano, 9); g.scale(r, r * (.7 + rnd() * .6), r);
      const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), n.clone().applyMatrix3(R).normalize()); g.applyQuaternion(q); const k = .35 + rnd() * .4; extra.sea.push([paint(g.translate(p.x, p.y, p.z), k, k * .96, k * .82), 1]); };
    for (let c = 0; c < 26; c++) { const face = c % 3, u = rnd(), y = .4 + rnd() * rnd() * 7;
      for (let i = 0; i < 4 + rnd() * 9; i++) { const du = (rnd() - .5) * .4, dy = (rnd() - .5) * .4;
        if (face === 0) barnacle(at(sx * (1.65 - T / 2) * (c % 2 ? 1 : -1) + du * .25, Math.max(.35, y + dy), D / 2 + .01), new V3(0, 0, 1));
        else if (y < 6.2) barnacle(at((face === 1 ? 1 : -1) * (W / 2 + .01), Math.max(.35, y + dy), (u - .5) * 2 + du), new V3(face === 1 ? 1 : -1, 0, 0)); } }
    const spots = [[sx * 1.2, 10.0, -.2, .55, [.85, .2, .22]], [-sx * .9, 10.0, -.4, .4, [.95, .45, .12]], [sx * 1.55, 6.5, .9, .6, [.9, .28, .4]], [-sx * 1.6, 3.4, 1.25, .38, [.15, .62, .55]], [sx * 1.8, .1, 1.2, .75, [.95, .5, .2]], [sx * 1.85, .1, .2, .5, [.5, .25, .7]]];
    for (const [x, y, z, len, col] of spots) for (let i = 0; i < 4; i++) coral(at(x + (rnd() - .5) * .35, y, z + (rnd() - .5) * .3), new V3((rnd() - .5) * 1.1 + Math.sign(x) * .25, 1, (rnd() - .3) * .7).normalize(), len * (.6 + rnd() * .5), .055, 2, col);
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + .3, r = i % 2 ? .13 : .42 + rnd() * .06; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(star, { depth: .03, bevelEnabled: true, bevelSize: .045, bevelThickness: .05, bevelSegments: 3 }); sg.applyMatrix4(S.clone().multiply(new M4().makeTranslation(sx * 1.2, sx > 0 ? 6.2 : 3.45, D / 2 + .03)));
    extra.sea.push([paint(sg, .9, .32, .08), 1]);
  }

  // ================================================================ meshes
  const root = add(stage, new THREE.Group()); root.name = 'boxen';
  const hub = add(root, new THREE.Group());
  const first = 'sound', meshes = {};
  for (const role in bins) meshes[role] = add(hub, new THREE.Mesh(merge(bins[role]), role === 'rubber' ? rubber : design(first)[role]));
  const gm = {}; for (const n in grilles) { gm[n] = add(hub, new THREE.Mesh(merge(grilles[n]), design(first).grille)); gm[n].visible = false; }
  const decal = map => lifted(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  const grime = canvas(512, (g, s) => { for (const [x0, y0, x1, y1] of [[0, 0, .16, 0], [1, 0, .84, 0], [0, 0, 0, .1], [0, 1, 0, .76]]) { const gr = g.createLinearGradient(x0 * s, y0 * s, x1 * s, y1 * s); gr.addColorStop(0, 'rgba(14,8,4,.7)'); gr.addColorStop(1, 'rgba(14,8,4,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }
    for (let i = 0; i < 2600; i++) { const e = rnd() * rnd() * rnd() * s * .4, x = rnd() > .5 ? e : s - e, y = s - rnd() * rnd() * s * .9; g.fillStyle = `rgba(${rnd() > .7 ? '190,170,140' : '20,12,6'},${rnd() * .3})`; g.fillRect(rnd() > .5 ? x : rnd() * s, rnd() > .5 ? y : s - e, 1 + rnd() * 3, 1 + rnd() * 2); } });
  const stencil = canvas(512, (g, s) => { g.font = 'bold 150px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(232,220,190,.88)';
    g.fillText('CY·0147', s / 2, s * .25, s * .94); g.fillText('CY·0152', s / 2, s * .75, s * .94); g.globalCompositeOperation = 'destination-out'; for (let x = 44; x < s; x += 63) g.fillRect(x, 0, 6, s); speckle(g, s, 2500, 1, 3); });
  const halo = canvas(64, (g, s) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,140,40,.75)'); gr.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  add(hub, new THREE.Mesh(merge(extra.grime), decal(tex(grime, true))));
  add(hub, new THREE.Mesh(merge(extra.stencil), decal(tex(stencil, true))));
  add(hub, new THREE.Mesh(merge(extra.glow), lifted(new THREE.MeshBasicMaterial({ color: 0xffa348 }))));
  add(hub, new THREE.Mesh(merge(extra.halo), lifted(new THREE.MeshBasicMaterial({ map: tex(halo, true), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))));
  add(hub, new THREE.Mesh(merge(extra.glass), lifted(std({ color: 0x9fb0b8, roughness: .04, metalness: .4, transparent: true, opacity: .26, depthWrite: false, envMapIntensity: 2 }))));
  const seaMesh = add(hub, new THREE.Mesh(merge(extra.sea), lifted(std({ vertexColors: true, roughness: .7, envMapIntensity: .5 })))); seaMesh.visible = false;
  add(root, new THREE.Mesh(merge(cables), std({ color: 0x0b0b0d, roughness: .5, envMapIntensity: .7 })));
  const sc = canvas(256, (g, s) => { g.filter = 'blur(18px)'; g.fillStyle = 'rgba(0,0,0,.9)'; g.fillRect(s * .18, s * .18, s * .64, s * .64); });
  const shadowMat = new THREE.MeshBasicMaterial({ map: tex(sc, true), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  add(root, new THREE.Mesh(merge(shadows), shadowMat));
  // VU faces: warm lamp, steady
  const vu = canvas(256, (g, s) => { const gr = g.createRadialGradient(s / 2, s * .8, 10, s / 2, s * .6, s * .75); gr.addColorStop(0, '#ffe2a0'); gr.addColorStop(1, '#a86a24'); g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#2a1608'; g.lineWidth = 4; g.beginPath(); g.arc(s / 2, s * .86, s * .56, -PI * .75, -PI * .25); g.stroke();
    for (let i = 0; i <= 12; i++) { const a = -PI * .75 + i / 12 * PI * .5; g.strokeStyle = i > 8 ? '#b01808' : '#2a1608'; g.lineWidth = i % 4 ? 3 : 6; g.beginPath(); g.moveTo(s / 2 + Math.cos(a) * s * .56, s * .86 + Math.sin(a) * s * .56); g.lineTo(s / 2 + Math.cos(a) * s * (i % 4 ? .62 : .66), s * .86 + Math.sin(a) * s * (i % 4 ? .62 : .66)); g.stroke(); } });
  add(hub, new THREE.Mesh(merge(faces), lifted(new THREE.MeshBasicMaterial({ map: tex(vu, true), color: 0xcfcfcf }))));
  const nGeo = new THREE.BoxGeometry(.012, .31, .006); nGeo.translate(0, .155, 0); nGeo.setAttribute('aModul', new THREE.BufferAttribute(new Float32Array(nGeo.attributes.position.count), 1));
  const needleIM = add(hub, new THREE.InstancedMesh(nGeo, new THREE.MeshBasicMaterial({ color: 0x140a04, clippingPlanes: [clip] }), needles.length));
  // cone with dust cap, axis along z, rim at z = 0
  const prof = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI / 2; prof.push(new THREE.Vector2(Math.sin(a) * .34 + .001, -.42 + Math.cos(a) * .17)); }
  for (let i = 1; i <= 12; i++) { const k = i / 12; prof.push(new THREE.Vector2(.34 + .68 * k, -.42 + .43 * Math.pow(k, 1.25))); }
  const coneGeo = new THREE.LatheGeometry(prof, 56); coneGeo.rotateX(PI / 2); coneGeo.computeVertexNormals();
  { const p = coneGeo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), k = r < .35 ? .5 : r > .94 ? 1.35 : .82 + r * .25 + Math.sin(Math.atan2(p.getY(i), p.getX(i)) * 3 + r * 9) * .07; c.set([k, k, k], i * 3); }
    coneGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  coneGeo.setAttribute('aModul', new THREE.BufferAttribute(new Float32Array(coneGeo.attributes.position.count), 1));
  const coneIM = add(hub, new THREE.InstancedMesh(coneGeo, design(first).cone, cones.length));
  needleIM.frustumCulled = coneIM.frustumCulled = false;

  // dust that jumps off the bass bins at a drop
  const ND = 160, dPos = new Float32Array(ND * 3), dVel = new Float32Array(ND * 3), dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dot = canvas(64, (g, s) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
  const dust = add(root, new THREE.Points(dGeo, new THREE.PointsMaterial({ map: tex(dot, true), color: 0xd8c2a2, size: .14, transparent: true, depthWrite: false }))); dust.visible = false; dust.frustumCulled = false;
  let dustT = 9;
  const puff = () => { dustT = 0; dust.visible = true;
    for (let i = 0; i < ND; i++) { const c = cones.filter(c => c.band === 'bass')[i % 4], a = rnd() * PI * 2, r = .4 + rnd() * .9, p = new V3(Math.cos(a) * r, rnd() < .7 ? -1.25 + rnd() * .2 : Math.sin(a) * r, .35 + rnd() * .2).applyMatrix4(c.m), dir = new V3(0, 0, 1).transformDirection(c.m);
      p.toArray(dPos, i * 3); dVel[i * 3] = dir.x * (.4 + rnd() * 1.6) + (rnd() - .5) * .5; dVel[i * 3 + 1] = .2 + rnd() * 1.1; dVel[i * 3 + 2] = dir.z * (.4 + rnd() * 1.6); } };
  STREAM.on('drop', () => { if (lift === 0) puff(); });

  // ================================================================ designs, stage lift, motion
  const Q = new URLSearchParams(location.search), FOR = { maschinen: 'maschine', trommeln: 'sound', dachgarten: 'studio', flut: 'riff', club: 'maschine' };
  let cur = '', want = '', forced = DESIGNS[Q.get('boxen')] ? Q.get('boxen') : '', lift = 0, dir = 0;
  const apply = n => { cur = n; const d = design(n);
    for (const role in meshes) if (role !== 'rubber') meshes[role].material = d[role];
    for (const g in gm) { gm[g].visible = g === n; gm[g].material = d.grille; } coneIM.material = d.cone; seaMesh.visible = n === 'riff'; };
  // variante speaks the three finishes the desk (16q) knows; the reef counts as warm brass there
  window.BOXEN = { get variante() { return cur === 'riff' ? 'sound' : cur; }, get name() { return cur; }, zeig(n) { if (DESIGNS[n]) forced = n; else forced = ''; } };
  const pick = () => { if (forced) return forced; const set = window.UMBAU?.jetzt; if (FOR[set]) return FOR[set];
    let h = 0; for (const c of STREAM.st?.kapitel?.id || '') h = (h * 31 + c.charCodeAt(0)) % 997; return ['sound', 'studio', 'maschine'][h % 3]; };

  const m4 = new M4(), mm = new M4(), ease = x => x * x * (3 - 2 * x), LIFT_S = 6;
  let bass = 0, mid = 0, lvl = 0, clock = 0;
  const follow = (v, x, up, down, dt) => v + (x - v) * (1 - Math.exp(-dt * (x > v ? up : down)));
  updaters.push((t, dt) => {
    clock += dt;
    // design change: down, swap while the deck hides them, up again (the modules settle one onto the other)
    want = pick();
    if (!cur) { if (STREAM.st?.kapitel || forced) apply(want); }
    else if (want !== cur && dir === 0) dir = 1;
    if (dir) { lift = Math.min(1, Math.max(0, lift + dir * dt / LIFT_S)); if (dir > 0 && lift === 1) { apply(want); dir = -1; } else if (dir < 0 && lift === 0) dir = 0; }
    const down = ease(lift);
    hub.position.y = -down * 12.5; uGap.value = Math.sin(Math.min(1, lift * 1.6) * PI / 2) * .75 * (dir < 0 ? 1 : ease(Math.min(1, lift * 3)));
    shadowMat.opacity = .85 * (1 - down);
    clip.constant = -(island.position.y + FL - .005);
    // cones: the bass pushes a few centimetres, with the tremble of the membrane on top
    bass = follow(bass, A.bass, 40, 11, dt); mid = follow(mid, A.mid, 45, 16, dt); lvl = follow(lvl, Math.min(1, A.level * 1.6), 9, 4, dt);
    for (let i = 0; i < cones.length; i++) { const c = cones[i], low = c.band === 'bass', v = low ? bass : mid;
      const z = v * v * (low ? .15 : .06) + Math.sin(clock * (low ? 71 : 103) + i) * v * (low ? .035 : .015);
      m4.copy(c.m).multiply(mm.makeTranslation(0, 0, z));
      m4.multiply(mm.makeScale(c.r, c.r, c.r > .9 ? 1 : c.r)); m4.elements[13] += uGap.value * c.mod; coneIM.setMatrixAt(i, m4); }
    coneIM.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < needles.length; i++) { const n = needles[i];
      m4.copy(n.m).multiply(mm.makeRotationZ(.72 - 1.4 * Math.min(1, lvl * (n.ch > 0 ? 1 : .93)))); needleIM.setMatrixAt(i, m4); }
    needleIM.instanceMatrix.needsUpdate = true;
    if (dustT < 3) { dustT += dt;
      for (let i = 0; i < ND; i++) { const k = i * 3; dVel[k + 1] -= dt * 1.1; const drag = 1 - dt * 1.4; dVel[k] *= drag; dVel[k + 2] *= drag;
        dPos[k] += dVel[k] * dt; dPos[k + 1] = Math.max(FL + .04, dPos[k + 1] + dVel[k + 1] * dt); dPos[k + 2] += dVel[k + 2] * dt; }
      dGeo.attributes.position.needsUpdate = true; dust.material.opacity = .65 * Math.max(0, 1 - dustT / 3); dust.visible = dustT < 3; }
  });
}
