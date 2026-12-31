// Cypher Vision · 17a-himmelswesen (classic script, island broadcast, after 16k). What lives in the sky: the dragon, the painted kites,
// the saucer and its crew, an alien on a floating rock, far traffic. Only one big appearance at a time (never with the whale), big in a break.
// window.WESEN = { auftritt: {name, pos, h, age, id} | null, zeig(name) }; the director (16b) frames it. ?wesen=drache|ufo shows one at once.
// Optional models media/m3d_sky_*.glb are used once their shape has been looked at (list LOOKED_AT): a file that just appears never reaches the broadcast.
if (WELT === 'insel' && window.STREAM) {
  const Q = new URLSearchParams(location.search), TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
  let seed = 11; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const slice = () => new Promise(r => setTimeout(r, 30));
  const root = new THREE.Group(); root.name = 'himmelswesen'; scene.add(root);
  const setName = () => window.UMBAU?.jetzt || '';
  const meer = () => window.HIMMEL?.jetzt?.meer ?? 0;             // the sky's profile (16c): 1 = under water

  // ---------------------------------------------------------------- geometry: many small parts into one mesh, with a colour and four data floats each
  const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
  function merge(parts) {                                     // [geometry, matrix | null, colour, [d0,d1,d2,d3] | fn(x,y,z)]
    const pos = [], nor = [], uv = [], col = [], dat = [], v = V(), n = V(), nm = new THREE.Matrix3();
    for (const [g0, m, c, d] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, nn = g.attributes.normal, t = g.attributes.uv, cc = C(c ?? 0xffffff);
      if (m) nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); n.fromBufferAttribute(nn, i); if (m) n.applyMatrix3(nm).normalize();
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(cc.r, cc.g, cc.b); uv.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0);
        const q = typeof d === 'function' ? d(v.x, v.y, v.z) : d || [0, 0, 0, 0]; dat.push(q[0], q[1], q[2], q[3]);
      }
    }
    const out = new THREE.BufferGeometry();
    for (const [name, a, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['aData', dat, 4]]) out.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
    return out;
  }
  // a tube along a curve whose radius follows rad(u); sq = [width, height] of the cross section
  function tube(pts, rad, seg = 16, sides = 8, sq = [1, 1]) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), f = c.computeFrenetFrames(seg, false), pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) { const u = i / seg, P = c.getPointAt(u), r = typeof rad === 'function' ? rad(u) : rad;
      for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, n = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a));
        pos.push(P.x + n.x * r * sq[0], P.y + n.y * r * sq[1], P.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(u * seg * .12, j / sides * 2); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  // flat two-sided strip along points with widths: hair, fins, ribbons
  function strip(pts, w, side, seg = 6) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), pos = [], idx = [], s = V(...side).normalize();
    for (let i = 0; i <= seg; i++) { const u = i / seg, P = c.getPoint(u), h = (typeof w === 'function' ? w(u) : w * (1 - u * .95)) / 2; pos.push(P.x - s.x * h, P.y - s.y * h, P.z - s.z * h, P.x + s.x * h, P.y + s.y * h, P.z + s.z * h); }
    for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
  }
  const canvasTex = (w, h, paint, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const texLoader = new THREE.TextureLoader();
  const tx = (name, rep, srgb) => { const t = texLoader.load(`media/tx_${name}.jpg`, undefined, undefined, () => {}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  // an ordered model replaces the built part as soon as its file exists (size = longest horizontal side)
  const glbLoader = new GLTFLoader(), LOOKED_AT = new Set(['ufo2', 'ufo3', 'cargo', 'jet', 'airship', 'alien1']);   // alien2 has no joints and boom no pumping speakers: the built ones dance, so they stay
  // add a name after checking its orientation and where the crew goes
  async function model(name, size, done) {
    if (!LOOKED_AT.has(name)) return;
    const url = `media/m3d_sky_${name}.glb`;
    try { if (!(await fetch(url, { method: 'HEAD' })).ok) return; } catch (e) { return; }
    glbLoader.load(url, g => { const m = g.scene, box = new THREE.Box3().setFromObject(m), s = box.getSize(V()), c = box.getCenter(V()), wrap = new THREE.Group();
      m.position.set(-c.x, -c.y, -c.z); wrap.add(m); wrap.scale.setScalar(size / Math.max(s.x, s.z, 1e-3));
      m.traverse(o => { const n = o.geometry?.attributes.normal; if (!n) return; for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > .5)) n.setXYZ(i, 0, 1, 0); });
      // image-to-3D models come fully metallic: at night that is a black hole in the sky
      m.traverse(o => { const q = o.material; if (!q) return; q.metalness = .3; q.envMapIntensity = 1.8; q.emissive.set(0xffffff); q.emissiveMap = q.map; q.emissiveIntensity = .3; });
      const rt = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer); renderer.compileAsync(wrap, camera, scene).catch(() => {}); renderer.setRenderTarget(rt);   // no hitch at the first sight
      done(wrap, s.clone().multiplyScalar(size / Math.max(s.x, s.z, 1e-3))); }, undefined, () => {});
  }
  const glimmer = (root, v) => root.traverse(o => { if (o.material) o.material.emissiveIntensity = v; });
  // far away a model needs a few thousand triangles, not 54 000: colours baked from its texture, vertices clustered on a grid
  async function lowPoly(root, cells = 40) {
    let since = performance.now(); const breathe = async i => { if (i % 500 === 0 && performance.now() - since > 12) { await slice(); since = performance.now(); } };   // never a long frame
    root.updateMatrixWorld(true); const size = new THREE.Box3().setFromObject(root).getSize(V()), cell = Math.max(size.x, size.y, size.z) / cells;
    const clusters = new Map(), seen = new Set(), pos = [], col = [], v = V(), c = C(0), cv = document.createElement('canvas'), W = cv.width = cv.height = 256, cx = cv.getContext('2d', { willReadFrequently: true });
    const meshes = []; root.traverse(o => { if (o.geometry) meshes.push(o); });
    for (const o of meshes) { const g = o.geometry; const p = g.attributes.position, uv = g.attributes.uv, img = o.material.map?.image;
      cx.fillStyle = '#8a8a8a'; cx.fillRect(0, 0, W, W); if (img) cx.drawImage(img, 0, 0, W, W); const px = cx.getImageData(0, 0, W, W).data, wrap = x => Math.min(W - 1, Math.floor((x - Math.floor(x)) * W));
      const of = new Array(p.count);
      for (let i = 0; i < p.count; i++) { await breathe(i); v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const key = `${Math.round(v.x / cell)},${Math.round(v.y / cell)},${Math.round(v.z / cell)}`;
        let k = clusters.get(key); if (!k) clusters.set(key, k = { id: clusters.size, n: 0, x: 0, y: 0, z: 0, r: 0, g: 0, b: 0 });
        const j = uv ? (wrap(uv.getY(i)) * W + wrap(uv.getX(i))) * 4 : 0; c.setRGB(px[j] / 255, px[j + 1] / 255, px[j + 2] / 255, THREE.SRGBColorSpace);
        k.n++; k.x += v.x; k.y += v.y; k.z += v.z; k.r += c.r; k.g += c.g; k.b += c.b; of[i] = k; }
      const idx = g.index;
      for (let i = 0, n = idx ? idx.count : p.count; i < n; i += 3) { await breathe(i / 3); const t = [0, 1, 2].map(q => of[idx ? idx.getX(i + q) : i + q]), [a, b, d] = t;
        if (a === b || b === d || a === d) continue; const id = t.map(k => k.id).sort((x, y) => x - y).join(); if (seen.has(id)) continue; seen.add(id);
        for (const k of t) { pos.push(k.x / k.n, k.y / k.n, k.z / k.n); col.push(k.r / k.n, k.g / k.n, k.b / k.n); } } }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.computeVertexNormals(); return out;
  }
  const glowPoints = (n, vert, frag, uniforms) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, () => rnd()), 4));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; return p; };

  // ================================================================ 1 · the dragon
  // Built straight (head at z = 0 looking to -z, tail at +z), bent in the vertex shader along the path its head has flown.
  const DK = 2.05, DLEN = 50, SPAN = DLEN * DK + 6, NS = 220, NECK = 3.5 * DK, SPEED = 21;
  const spine = new Float32Array(NS * 3 * 4), spineTex = new THREE.DataTexture(spine, NS, 3, THREE.RGBAFormat, THREE.FloatType);
  const path = new THREE.CatmullRomCurve3([[-210, 48, -190], [-120, 40, -95], [-74, 28, -22], [-48, 18, 40], [0, 29, 58], [48, 34, 30], [62, 19, -20], [36, 5, -56], [-14, -7, -58], [-56, -5, -20], [-60, 12, 30], [-24, 34, 52], [30, 40, 40], [58, 33, -12], [90, 50, -90], [170, 74, -190], [280, 100, -270]].map(p => V(...p)));
  path.arcLengthDivisions = 600; const PLEN = path.getLength(), D0 = 95, DRAGON_TIME = (PLEN - D0 - 20) / SPEED;
  const t0dir = path.getTangentAt(0), t1dir = path.getTangentAt(1);
  const along = (d, out) => d < 0 ? path.getPointAt(0, out).addScaledVector(t0dir, d) : d > PLEN ? path.getPointAt(1, out).addScaledVector(t1dir, d - PLEN) : path.getPointAt(d / PLEN, out);

  const DU = { uSpine: { value: spineTex }, uT: { value: 0 }, uJaw: { value: 0 }, uNoHead: { value: 0 }, uSkin: { value: C(0x1f9a6a) }, uBelly: { value: C(0xe8d9a0) }, uGold: { value: C(0xe8b23a) }, uHair: { value: C(0xffa040) }, uGlow: { value: .1 },
    // the face (flyDragon): where it looks, how far the lids are open, and the small play of brow, nostrils, lips, ears, head and neck
    uGaze: { value: V(0, 0, -1) }, uOpen: { value: .8 }, uSquint: { value: 0 }, uPupil: { value: .25 }, uNod: { value: 0 }, uSway: { value: 0 }, uBrow: { value: 0 }, uSniff: { value: 0 }, uLip: { value: 0 }, uEar: { value: 0 }, uBeatP: { value: 0 } };
  const PALETTE = { jade: [0x17875c, 0xe9d693, 0xf0b635, 0xff8a2a], kupfer: [0x9c4a22, 0xdcab78, 0x58b59a, 0xe2531e], nacht: [0x172f86, 0x8aa0e0, 0xffc340, 0xbfd4ff] };
  const dragon = { g: new THREE.Group(), head: V(), mid: V(), dir: V(), fireAt: -9, glb: null }; dragon.g.visible = false; root.add(dragon.g);
  function buildDragon() {
    const S = 0, GOLD = 1, HAIR = 2, EYE = 3, IVORY = 4, DARK = 5, MOUTH = 6, LIP = 7, HORN = 8;
    // third number of a part = what moves it: 1 lower jaw, 2 brow, 3 upper lip, 4 nostril, 5 tongue (with the jaw), 6 ear
    const P = [], add = (g, m, part, flex = 0, jaw = 0, belly = 0, head = 0) => P.push([g, m, part === HAIR ? new THREE.Color().setScalar(rnd(.15, 1)) : 0xffffff, typeof flex === 'function' ? (x, y, z) => [part, flex(x, y, z), jaw, head] : [part, flex, jaw, head]]);
    // body: a tube with its radius along the length; belly marked for its plates
    const radius = s => s < 9 ? lerp(1.12, 1.75, smooth(s, 1, 9)) - .25 * Math.sin(clamp(s / 6, 0, 1) * Math.PI) : lerp(1.75, .14, Math.pow((s - 9) / (DLEN - 9), 1.15));
    {
      const rings = 230, sides = 22, pos = [], nor = [], uv = [], idx = [], belly = [];
      for (let i = 0; i <= rings; i++) { const s = .4 + i / rings * (DLEN - .4), r = radius(s);
        for (let j = 0; j <= sides; j++) { const a = j / sides * TAU - Math.PI / 2, x = Math.cos(a), y = Math.sin(a); pos.push(x * r * .93, y * r, s); nor.push(x, y, 0); uv.push(s / 2.3, j / sides * 7); belly.push(smooth(-y, .55, .85)); } }
      for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      P.push([g, null, 0xffffff, (x, y, z) => [S, 0, 0, 0]]);
    }
    // the ridge: swept blades, each with a soft edge
    for (let s = 2.6; s < DLEN - 1.5; s += .92) { const r = radius(s), h = .35 + r * .62;
      add(strip([[0, r * .86, s - .45], [0, r + h * .65, s + .15], [0, r + h, s + 1.05]], u => .95 * (1 - u), [0, 0, 1], 4), null, GOLD, 0);
      add(strip([[0, r * .86, s + .1], [0, r + h * .35, s + .5], [0, r + h * .45, s + .95]], u => .5 * (1 - u), [0, 0, 1], 3), null, HAIR, .1); }
    // mane, side tufts, tail plume
    for (let i = 0; i < 620; i++) { const a = rnd(-.35, Math.PI + .35), s = rnd(.5, 4.6), r = radius(s) * .95, x = Math.cos(a), y = Math.sin(a), l = rnd(2.2, 5.2), o = rnd(.5, 1.5);
      add(strip([[x * r, y * r, s], [x * (r + o * .7), y * (r + o * .7) + .2, s + l * .5], [x * (r + o), y * (r + o) + rnd(-.3, .6), s + l]], rnd(.07, .24), [-y, x, 0]), null, i % 9 ? HAIR : GOLD, (px, py, pz) => clamp((pz - s) / l, 0, 1) * .8); }
    for (let i = 0; i < 150; i++) { const a = rnd(0, TAU), l = rnd(2.5, 7), o = rnd(.3, 2.1), x = Math.cos(a), y = Math.sin(a), s = rnd(DLEN - 3, DLEN - .4);
      add(strip([[x * .15, y * .15, s], [x * o * .7, y * o * .7, s + l * .55], [x * o, y * o + .5, s + l]], rnd(.3, .6), [-y, x, 0]), null, i % 3 ? HAIR : GOLD, (px, py, pz) => clamp((pz - s) / l, 0, 1) * 1.6); }
    // four legs with claws
    for (const [s, side] of [[8.5, 1], [8.5, -1], [27, 1], [27, -1]]) { const r = radius(s), X = v => v * side, k = s > 20 ? .85 : 1;
      const hip = [X(r * .7), -r * .35, s], knee = [X(r + 1.1 * k), -r - .5 * k, s + 1.3], hand = [X(r + 1.25 * k), -r - 1.6 * k, s - .1];
      add(tube([hip, [X(r + .7), -r * .8, s + .9], knee], u => (.78 - .33 * u) * k, 8, 9), null, S);
      add(tube([knee, [X(r + 1.35 * k), -r - 1.1 * k, s + .8], hand], u => (.47 - .2 * u) * k, 8, 8), null, S);
      add(new THREE.SphereGeometry(.42 * k, 10, 8), M4(hand[0], hand[1], hand[2], 0, 0, 0, 1, .7, 1.15), S);
      for (let c = -1; c <= 2; c++) { const back = c === 2, dx = back ? .1 : c * .42, dz = back ? .75 : -.9;
        const tip = [hand[0] + X(dx * 1.5), hand[1] - (back ? .25 : .72), hand[2] + dz * 1.15];
        add(tube([hand, [hand[0] + X(dx), hand[1] - .12, hand[2] + dz * .6], tip], u => .17 * (1 - u) + .06, 5, 6), null, S);
        add(tube([tip, [tip[0] + X(dx * .3), tip[1] - .18, tip[2] + dz * .3], [tip[0] + X(dx * .35), tip[1] - .55, tip[2] + dz * .25]], u => .13 * (1 - u) + .008, 8, 7), null, HORN); }
      for (let i = 0; i < 16; i++) add(strip([[knee[0], knee[1], knee[2]], [knee[0] + X(rnd(0, .6)), knee[1] + rnd(-.3, .5), knee[2] + rnd(.9, 1.5)], [knee[0] + X(rnd(-.1, .9)), knee[1] + rnd(-.3, .8), knee[2] + rnd(1.8, 3.2)]], rnd(.2, .4), [0, 1, 0]), null, HAIR, (px, py, pz) => clamp((pz - knee[2]) / 2.5, 0, 1) * .6);
    }
    // ---- the head
    const H = (g, m, part, flex = 0, jaw = 0) => add(g, m, part, flex, jaw, 0, 1);
    H(new THREE.SphereGeometry(1, 24, 18), M4(0, .28, .1, 0, 0, 0, 1.32, 1.12, 1.6), S);
    H(tube([[0, .42, -.5], [0, .34, -1.9], [0, .2, -3.0], [0, .3, -3.75]], u => u < .92 ? .92 - .3 * Math.sin(u * Math.PI) - .16 * u : .5 * (1 - u) / .08 + .12, 18, 16, [1.05, .68]), null, S);
    H(new THREE.SphereGeometry(.5, 16, 12), M4(0, .48, -3.45, 0, 0, 0, 1.35, .85, .95), S);
    H(new THREE.BoxGeometry(.95, .06, 2.9), M4(0, -.16, -2.05), MOUTH);
    for (let i = 0; i < 9; i++) H(new THREE.SphereGeometry(.2 - i * .008, 8, 6), M4(0, .95 - i * .03, -3.0 + i * .36, 0, 0, 0, 1, .7, 1.2), GOLD);
    for (const x of [-1, 1]) {
      H(new THREE.TorusGeometry(.2, .075, 8, 14), M4(x * .34, .72, -3.66, -1.1, x * .35, 0), GOLD, 0, 4);
      H(new THREE.SphereGeometry(.1, 8, 6), M4(x * .34, .72, -3.66), DARK, 0, 4);
      H(new THREE.SphereGeometry(.56, 32, 24), M4(x * 1.02, .76, -1.25), EYE);
      { const ax = V(x * .8, .1, -.6).normalize(), rim = new THREE.Matrix4().compose(V(x * 1.02, .76, -1.25).addScaledVector(ax, .2), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), ax), V(1, .94, 1));
        H(new THREE.TorusGeometry(.53, .13, 10, 30), rim, S); }                                              // the socket: the eye sits in the head
      H(tube([[x * .4, 1.0, -2.05], [x * 1.0, 1.45, -1.4], [x * 1.45, 1.36, -.5], [x * 1.95, 1.72, .3]], u => .27 * (1 - u * .85), 14, 8), null, GOLD, 0, 2);
      // lips: wet, above on the muzzle and below on the jaw
      H(tube([[x * .98, -.04, -.8], [x * .72, -.13, -2.0], [x * .55, -.06, -3.0], [x * .34, .01, -3.75], [0, .04, -4.0]], u => .14 - .05 * u, 24, 8), null, LIP, 0, 3);
      H(tube([[x * .7, -.52, -.3], [x * .6, -.55, -1.6], [x * .4, -.52, -2.6], [x * .12, -.47, -3.32]], u => .11 - .04 * u, 18, 7), null, LIP, 0, 1);
      // antlers
      H(tube([[x * .6, 1.15, .1], [x * 1.05, 2.15, .9], [x * 1.25, 2.6, 2.3], [x * 1.55, 3.3, 3.9]], u => .33 * (1 - u) + .03, 20, 9), null, HORN);
      H(tube([[x * 1.05, 2.15, .9], [x * 1.65, 2.95, 1.0], [x * 1.95, 3.85, 1.55]], u => .18 * (1 - u) + .02, 12, 7), null, HORN);
      H(tube([[x * 1.25, 2.6, 2.3], [x * 1.35, 3.45, 2.55], [x * 1.3, 4.1, 3.2]], u => .13 * (1 - u) + .015, 10, 6), null, HORN);
      H(new THREE.ConeGeometry(.42, 1.5, 10), M4(x * 1.6, .62, .8, 1.15, 0, -x * .9, 1.15, 1.2, .35), S, 0, 6);
      // cheek frills
      for (let i = 0; i < 4; i++) H(strip([[x * 1.05, .2 - i * .28, -.2], [x * (1.9 + .1 * i), .35 - i * .45, .7], [x * (2.35 + .1 * i), .55 - i * .62, 2.0]], u => .3 * (1 - u), [0, 1, .2], 5), null, i % 2 ? HAIR : GOLD, (px) => clamp(Math.abs(px / DK) - 1.1, 0, 1) * .5);
      // whiskers
      H(tube([[x * .5, .25, -3.65], [x * 1.7, .25, -3.95], [x * 2.7, -.55, -2.5], [x * 3.0, -1.25, .5], [x * 3.7, -1.15, 3.4], [x * 3.4, -.3, 5.8]], u => .075 * (1 - u) + .018, 40, 6), null, GOLD, (px, py, pz) => clamp((pz / DK + 3) / 8, 0, 1) * 1.5);
      // brow and jaw hair
      for (let i = 0; i < 22; i++) { const bz = rnd(-1.4, .2); H(strip([[x * 1.05, 1.15, bz], [x * rnd(1.4, 2), rnd(1.4, 1.9), bz + 1.1], [x * rnd(1.5, 2.4), rnd(1.3, 2.2), bz + rnd(2, 3.4)]], rnd(.12, .25), [0, 1, 0]), null, HAIR, (px, py, pz) => clamp((pz / DK - bz) / 3, 0, 1) * .6); }
      for (let i = 0; i < 5; i++) { const z = -3.2 + i * .5; H(new THREE.ConeGeometry(.085 - i * .004, i ? .34 : .75, 7), M4(x * (.45 + i * .07), i ? -.32 : -.48, z, Math.PI, 0, 0), IVORY);
        H(new THREE.ConeGeometry(.075, i ? .28 : .55, 7), M4(x * (.34 + i * .07), i ? -.43 : -.3, z + .22), IVORY, 0, 1); }
      H(tube([[x * .55, -.62, -.1], [x * .5, -.72, -1.6], [x * .22, -.68, -3.0]], u => .26 * (1 - u * .5), 12, 8), null, S, 0, 1);
    }
    H(tube([[0, -.55, .2], [0, -.78, -1.2], [0, -.74, -2.4], [0, -.6, -3.25]], u => .7 - .42 * u, 14, 14, [1.05, .46]), null, S, 0, 1);
    H(tube([[0, -.5, -.2], [0, -.55, -1.6], [0, -.36, -2.7], [0, -.3, -3.25]], u => .27 * (1 - u * .45), 20, 10, [1.4, .4]), null, MOUTH, 0, 5);
    for (const x of [-1, 1]) H(tube([[x * .06, -.31, -3.15], [x * .17, -.24, -3.55], [x * .27, -.08, -3.85]], u => .1 * (1 - u) + .015, 10, 6, [1.2, .5]), null, MOUTH, 0, 5);
    for (let i = 0; i < 70; i++) { const x = rnd(-.55, .55), z = rnd(-2.6, -.2), l = rnd(1.2, 3.2); H(strip([[x, -.85, z], [x * 1.5, -1.3 - rnd(0, .4), z + l * .55], [x * 1.9, -1.2 - rnd(0, 1), z + l]], rnd(.12, .28), [1, 0, 0]), null, HAIR, (px, py, pz) => clamp((pz / DK - z) / l, 0, 1), 1); }
    const geo = merge(P); geo.scale(DK, DK, DK);

    // skin: everything is computed per pixel from the unbent shape, so it stays sharp close up: scales in two sizes, each with its own colour,
    // mother of pearl at grazing light, belly plates, a few old scars, wet lips, horn, hair strands, and the eyes
    const mat = new THREE.MeshStandardMaterial({ roughness: .36, metalness: .42, side: THREE.DoubleSide, envMapIntensity: 1.1, fog: false });   // no weather haze: it must stay clear against the sky
    const K = DK.toFixed(2);
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, DU);
      sh.vertexShader = `attribute vec4 aData; attribute vec3 color; uniform sampler2D uSpine; uniform float uT, uJaw, uNoHead, uNod, uSway, uBrow, uSniff, uLip, uEar, uBeatP;
        varying float vPart, vBelly, vS, vTip, vTint, vHead; varying vec3 vO;
        vec3 sp(float s, int row){ float x = clamp(s / ${SPAN.toFixed(2)}, 0., 1.) * ${(NS - 1).toFixed(1)}; int i = int(floor(x)); i = min(i, ${NS - 2});
          return mix(texelFetch(uSpine, ivec2(i, row), 0).xyz, texelFetch(uSpine, ivec2(i + 1, row), 0).xyz, x - float(i)); }
        ` + sh.vertexShader.replace('#include <beginnormal_vertex>', `
        vec3 q = position, nq = normal;
        float part = aData.x, flex = aData.y * ${K}; int mv = int(aData.z + .5); float side = sign(q.x);
        if (mv == 1 || mv == 5) { vec2 h = vec2(-.45, -.2) * ${K}; float a = -uJaw * .42, c = cos(a), s = sin(a);     // the lower jaw swings on its hinge
          vec2 r = vec2(q.y - h.x, q.z - h.y); q.y = h.x + r.x*c - r.y*s; q.z = h.y + r.x*s + r.y*c; nq.yz = vec2(nq.y*c - nq.z*s, nq.y*s + nq.z*c); }
        if (mv == 5) { float w = clamp(-position.z / ${K} * .3 - .1, 0., 1.); q.y += sin(uT*2.1 + position.z*.7) * w * .2 * ${K}; q.x += sin(uT*1.3 + position.z*.5) * w * .17 * ${K}; }
        if (mv == 2) q.y += uBrow * .2 * ${K} * clamp((.6 - position.z / ${K}) * .6, .2, 1.);
        if (mv == 3) q.y += uLip * .11 * ${K} * (.6 + .4*sin(position.z * 1.1 + uT*1.1));
        if (mv == 4) { vec3 c = vec3(side*.34, .72, -3.66) * ${K}; q = c + (q - c) * (1. + uSniff*.22); }
        if (mv == 6) { vec2 c = vec2(side*1.1, .5) * ${K}; float a = uEar * side, ca = cos(a), sa = sin(a); vec2 d = q.xy - c; q.xy = c + vec2(d.x*ca - d.y*sa, d.x*sa + d.y*ca); }
        if (aData.w > .5 && position.z < -3.0 * ${K}) q.y += uSniff * .05 * ${K};
        q.x += sin(uT*2.3 - q.z*.35 + q.y*1.7) * flex * .34; q.y += sin(uT*1.9 - q.z*.42 + q.x*1.3) * flex * .26 + sin(uBeatP - 1.3 - q.z*.16) * flex * .3;   // whiskers and hair swing after the nod
        float bw = 1. - smoothstep(${(NECK * .7).toFixed(2)}, ${(NECK + 13).toFixed(2)}, position.z);             // nod and sway: all of the head, fading down the neck
        { float a = uNod * bw, c = cos(a), s = sin(a); vec2 d = vec2(q.y, q.z - ${(NECK + 5).toFixed(2)}); q.y = d.x*c + d.y*s; q.z = -d.x*s + d.y*c + ${(NECK + 5).toFixed(2)}; nq.yz = vec2(nq.y*c + nq.z*s, -nq.y*s + nq.z*c); }
        q.x += uSway * bw;
        float sc = max(q.z, ${NECK.toFixed(2)});                                                                       // head and neck move as one piece
        vec3 C0 = sp(sc, 0), T = normalize(sp(sc, 1)), U = normalize(sp(sc, 2)), B = normalize(cross(T, U)); U = cross(B, T);
        vec3 world = C0 + B*q.x + U*q.y - T*(q.z - sc);
        vec3 objectNormal = normalize(B*nq.x + U*nq.y - T*nq.z);
        vPart = part; vS = q.z; vO = position; vTip = aData.y; vTint = color.r; vHead = aData.w;
        vBelly = part < .5 && aData.w < .5 && position.z > ${K}*.3 ? smoothstep(.45, .8, -nq.y) : 0.;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`).replace('#include <begin_vertex>', `vec3 transformed = world; if (uNoHead > .5 && aData.w > .5) transformed = sp(${NECK.toFixed(2)}, 0);`);
      sh.fragmentShader = `uniform vec3 uSkin, uBelly, uGold, uHair, uGaze; uniform float uGlow, uT, uOpen, uSquint, uPupil; varying float vPart, vBelly, vS, vTip, vTint, vHead; varying vec3 vO;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        // overlapping scales, c.x runs towards the tail: height (0..1) and which scale it is
        float scales(vec2 c, out vec2 id){ float best = 0.; id = vec2(0.); float x0 = floor(c.x), y0 = floor(c.y*2.);
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 2; j++) { float col = x0 + float(i), row = y0 + float(j);
            vec2 e = vec2(c.x - col - mod(row, 2.)*.5 - .5, c.y - row*.5) / .56; float d = dot(e, e);
            if (d < 1.) { float h = .3 + .7*(e.x*.5 + .5) - .35*d*d; if (d > .8) h *= (1. - d)*5.; if (h > best) { best = h; id = vec2(col, row); } } }
          return best; }
        float claws(vec2 p){ float fade = 1. - smoothstep(.7, 1., abs(p.x) / 2.3); float l = min(min(abs(p.y - .5 - p.x*.07), abs(p.y - p.x*.02)), abs(p.y + .46 + p.x*.05)); return (1. - smoothstep(.04, .13, l)) * fade; }
        ` + sh.fragmentShader
        .replace('#include <map_fragment>', `
          int pt = int(vPart + .5);
          float ang = atan(vO.x, vO.y - (vHead > .5 ? .4 * ${K} : 0.));
          vec3 sk = uSkin * (.8 + .45*smoothstep(-1., 2.4, vO.y));                                   // darker below, lighter along the back
          sk = mix(sk, uGold*.8, smoothstep(.72, .98, sin(vS*.55)*.5 + .5) * .35);                    // faint gold bands
          float bumpH = 0., rough = roughness, metal = metalness, pearl = 0., idh = 0.; vec3 glowX = vec3(0.), base = vec3(.5);
          if (pt == 0) {
            bool big = vHead < .5 && abs(ang) < 1.05;                                                // large plates along the back, small ones on the flanks and the face
            vec2 c = vHead > .5 ? vec2(vO.z / .52, ang * 5.6) : big ? vec2(vO.z / 1.55, ang * 3.6) : vec2(vO.z / .66, ang * 8.4);
            vec2 id; float fine = 1. - smoothstep(.22, .6, max(fwidth(vO.z), fwidth(vO.y)) / (vHead > .5 ? .52 : big ? 1.5 : .66));
            float h = scales(c, id); float a1 = h21(id), a2 = h21(id + 17.3); idh = a1;
            vec3 col = sk * (.62 + .78*a1); col = mix(col, col.gbr, max(0., a2 - .62) * .75); col = mix(col, uGold*.75, step(.93, a2) * .55);
            col *= mix(.42, 1.12, smoothstep(.0, .62, h));                                            // dark in the gaps, lit at the free edge
            col += uGold * smoothstep(.78, .98, h) * .16;
            base = mix(sk, col, fine); bumpH = h * fine * (vHead > .5 ? .13 : big ? .34 : .16); pearl = .35 + .65*h;
            float pc = fract(vS*.85), plate = smoothstep(.0, .14, pc) * (.66 + .34*pc), groove = 1. - smoothstep(.0, .05, pc);
            vec3 bel = uBelly * (.86 + .28*h21(vec2(floor(vS*.85), 3.))) * plate * (1. - groove*.55) * (.92 + .08*sin(vO.x*7. + sin(vS*2.)));
            base = mix(base, bel, vBelly); bumpH = mix(bumpH, pc * .22, vBelly); pearl *= 1. - vBelly*.6;
            float scar = vHead > .5 ? claws((vec2(vO.z, ang*2.6) - vec2(-.2, 3.1)) * 2.2) * step(0., vO.x) : max(claws((vec2(vO.z, ang*3.4) - vec2(27., 4.1)) * mat2(.87, .5, -.5, .87)), claws((vec2(vO.z, ang*3.4) - vec2(46., -4.6)) * mat2(.87, -.5, .5, .87)));
            base = mix(base, vec3(.62, .34, .27) * (.8 + .3*a1), scar * .85); bumpH -= scar * .12; rough = mix(rough, .55, scar); metal *= 1. - scar*.8; metal *= 1. - vBelly*.7;
          } else if (pt == 1) { base = uGold * (.86 + .28*h21(floor(vO.xz*2.3))); rough = .26; metal = .8; }
          else if (pt == 2) { float strand = .5 + .5*sin(dot(vO, vec3(17., 23., 3.)));                // hair: every strand its own shade, dark at the root, light at the tip
            base = mix(uHair, uGold, step(.86, vTint)) * (.45 + .85*vTint) * mix(.5, 1.35, clamp(vTip*1.3, 0., 1.)) * (.82 + .18*strand); rough = .5; metal = .05; }
          else if (pt == 4) { base = vec3(.86, .8, .66); rough = .2; metal = .05; }
          else if (pt == 5) { base = vec3(.015, .008, .004); rough = .2; metal = .05; }
          else if (pt == 6) { base = vec3(.42, .035, .045) * (.85 + .3*h21(floor(vO.xz*11.))); rough = .14; metal = .05; }
          else if (pt == 7) { base = mix(vec3(.17, .035, .035), uSkin*.55, .45) * (.92 + .16*h21(floor(vO.xz*5.))); rough = .24; metal = .02; }
          else if (pt == 8) { float ring = .5 + .5*sin(vO.z*7.5 + vO.y*9. + sin(vO.x*5.)*1.5); base = mix(vec3(.3, .19, .1), vec3(.82, .68, .46), smoothstep(.2, .9, ring)) ; rough = .24; metal = .1; bumpH = ring * .06; }
          else {                                                                                       // the eye: white, iris, slit pupil, glint, and the two lids
            float sx = sign(vO.x); vec3 ec = vec3(sx*1.02, .76, -1.25) * ${K}, n = normalize(vO - ec), ax = normalize(vec3(sx*.8, .1, -.6));
            vec3 er = normalize(cross(vec3(0., 1., 0.), ax)), eu = cross(ax, er), gz = normalize(ax + uGaze*.62), ir = normalize(cross(vec3(0., 1., 0.), gz)), iu = cross(gz, ir);
            float a = acos(clamp(dot(n, gz), -1., 1.)); vec2 ip = vec2(dot(n, ir), dot(n, iu));
            vec3 col = mix(vec3(.86, .72, .46), vec3(.5, .2, .09), smoothstep(.7, 1.7, acos(clamp(dot(n, ax), -1., 1.))));
            vec3 iris = mix(vec3(1., .78, .1), vec3(.85, .25, .02), smoothstep(.25, .94, a)) * (.82 + .18*sin(atan(ip.y, ip.x)*31. + a*9.));
            iris *= 1. - .82*smoothstep(.8, .94, a);
            col = mix(iris, col, smoothstep(.93, .97, a));
            col = mix(vec3(.012, .004, .0), col, max(smoothstep(.86, 1.06, length(ip / vec2(.1 + .32*uPupil, .66 + .06*uPupil))), step(1.3, a)));
            vec3 gl = normalize(ax + eu*.4 - er*sx*.22 + gz*.6), gl2 = normalize(gz*2. - eu*.34 + er*sx*.25);
            float glint = smoothstep(.978, .992, dot(n, gl)) + .6*smoothstep(.993, .998, dot(n, gl2));
            float v = dot(n, eu), w = dot(n, er), top = mix(-.1, .8, uOpen) - .18*w*w - .14*uSquint - w*sx*uSquint*.3, bot = mix(-.1, -.84, uOpen) + .18*w*w + .34*uSquint;
            float lid = max(smoothstep(-.012, .012, v - top), smoothstep(-.012, .012, bot - v)), line = (1. - smoothstep(.02, .09, min(abs(v - top), abs(v - bot))));
            vec3 skinL = sk * (.66 + .16*h21(floor(vec2(v*13., w*13.))));
            base = mix(col * (1. - .45*smoothstep(.3, 0., top - v)), skinL, lid); base = mix(base, vec3(.02, .01, .005), line*.85);
            glowX = (col*.34 + vec3(1., .96, .88)*glint*1.2) * (1. - max(lid, line));
            rough = mix(.08, .5, lid); metal = .05;
          }
          diffuseColor.rgb = base;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
            normal = normalize(abs(det) * normal - sign(det) * (dFdx(bumpH) * r1 + dFdy(bumpH) * r2) * 1.6); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float facing = abs(dot(normalize(vViewPosition), normal)), rim = pow(1. - facing, 3.);
          totalEmissiveRadiance += diffuseColor.rgb * uGlow + mix(diffuseColor.rgb, uGold, .6) * rim * (.16 + uGlow) + glowX;
          totalEmissiveRadiance += (.5 + .5*cos(6.2832*(vec3(0., .33, .67) + facing*1.3 + idh*.3))) * pearl * pow(1. - facing, 1.6) * (.13 + uGlow*.35);`);
    };
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; dragon.g.add(mesh);
    // fire: a soft warm breath, born at the mouth over 1.3 s, never a flash
    const FU = { uO: { value: V() }, uD: { value: V(0, 0, 1) }, uAge: { value: 9 }, uPx: { value: 800 } };
    dragon.fire = glowPoints(420, `attribute vec4 aSeed; uniform vec3 uO, uD; uniform float uAge, uPx; varying float vA, vU;
      void main(){ float age = uAge - aSeed.x*1.35, u = age/.85; vU = u; vA = step(0., u)*step(u, 1.) * smoothstep(0., .15, u) * (1. - u) * smoothstep(0., .5, uAge) ;
        vec3 j = aSeed.yzw - .5; vec3 p = uO + uD*(age*30.*(1. - u*.35)) + j*(.5 + age*11.) + vec3(0., age*age*4., 0.);
        vec4 mv = modelViewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*mv; gl_PointSize = vA > 0. ? min(160., (1.1 + u*5.) * uPx / -mv.z) : 0.; }`,
      `varying float vA, vU; void main(){ float d = length(gl_PointCoord - .5)*2.; vec3 c = mix(vec3(1., .72, .28), vec3(1., .26, .03), smoothstep(0., .6, vU)); c = mix(c, vec3(.35, .06, .02), smoothstep(.6, 1., vU));
        gl_FragColor = vec4(c, vA * .34 * smoothstep(1., .1, d)); }`, FU);
    dragon.fire.visible = false; dragon.g.add(dragon.fire); dragon.FU = FU;
  }
  const up = V(), side = V(), fwd = V(), prevP = V(), neckUp = V(), gazeTo = V(), gazeD = V();
  // blinking and where it looks come from their own fixed random series, so it is never regular
  let fseed = 4711; const frnd = () => (fseed = (fseed * 16807) % 2147483647) / 2147483647;
  const face = { blink: 0, look: 0, what: 0, last: 0, wide: 0 };
  function faceDragon(t, fa, open) {
    const dt = clamp(t - face.last, 0, .1), beat = STREAM.beat(); face.last = t;
    if (t > face.blink + .34 || face.blink - t > 9) face.blink = t + 1.8 + frnd() * 4.2;
    const bl = t > face.blink ? Math.pow(Math.sin(Math.PI * clamp((t - face.blink) / .34, 0, 1)), .7) : 0;
    if (t > face.look || face.look - t > 9) { face.look = t + 1.6 + frnd() * 2.8; face.what = (face.what + 1 + Math.floor(frnd() * 3)) % 4; }
    const wd = t - (dragon.dropAt ?? -99), wide = smooth(wd, 0, .25) * (1 - smooth(wd, .65, 1.05)), squint = smooth(fa, -.55, -.1) * (1 - smooth(fa, 1.6, 2.5));
    // the eyes: the crowd, the booth, ahead, the crowd at the side
    if (face.what === 2) gazeD.copy(fwd).addScaledVector(neckUp, -.1);
    else gazeD.set(...[[0, 3, 24], [0, 4, 0], 0, [-16, 3, 12]][face.what]).sub(dragon.head);
    gazeD.normalize(); side.crossVectors(fwd, neckUp).normalize();
    gazeTo.set(gazeD.dot(side), gazeD.dot(neckUp), Math.min(-gazeD.dot(fwd), .2)).normalize();
    DU.uGaze.value.lerp(gazeTo, 1 - Math.exp(-dt * 6));
    DU.uOpen.value = clamp(.78 + .36 * wide - .2 * squint, 0, 1.14) * (1 - bl);
    DU.uSquint.value = squint * (1 - wide); DU.uPupil.value = clamp(.25 + .15 * Math.sin(t * .37) + .7 * wide - .2 * squint, 0, 1);
    DU.uBrow.value = .15 * Math.sin(t * .53) + 1.1 * wide - .9 * squint - .2 * bl;
    DU.uSniff.value = Math.sin(t * 1.5) * .35 + (Math.sin(t * .41) > .72 ? Math.sin(t * 6.4) * .65 : 0) + open * .8;
    DU.uLip.value = .25 * Math.sin(t * .83) + .15 * Math.sin(t * 2.1) + squint * .9;
    DU.uEar.value = .13 * Math.sin(t * .9) + (Math.sin(t * .29 + 2) > .85 ? .18 * Math.sin(t * 5.5) : 0) + .35 * wide - .25 * squint;
    DU.uNod.value = .075 * Math.sin(beat * Math.PI) * (1 - open) - .12 * wide + .06 * squint * (1 - open);
    DU.uSway.value = .8 * Math.sin(beat * Math.PI / 4) * (1 - open); DU.uBeatP.value = beat * Math.PI;
    // it sings along: the jaw snaps gently every second beat, over its breathing; wide open for the fire
    DU.uJaw.value = .1 + .05 * Math.sin(t * 1.3) + .2 * Math.pow(.5 - .5 * Math.cos(beat * Math.PI), 2) + wide * .25 + open * .85;
  }
  const samples = Array.from({ length: NS }, () => V());
  function flyDragon(age, bar, night, t) {
    const d = D0 + age * SPEED, wave = bar * TAU;          // one wave per bar travels down the body
    for (let i = 0; i < NS; i++) {
      const s = i / (NS - 1) * SPAN, p = along(d - s, samples[i]), a = smooth(s, NECK, 26) * 1.9;
      p.y += Math.sin(s * .27 - wave) * a; p.x += Math.sin(s * .19 - wave * .5) * a * .35;
    }
    for (let i = 0; i < NS; i++) {
      fwd.subVectors(samples[Math.max(0, i - 1)], samples[Math.min(NS - 1, i + 1)]).normalize();
      up.set(0, 1, 0).addScaledVector(fwd, -fwd.y).normalize();
      spine.set([samples[i].x, samples[i].y, samples[i].z, 1], i * 4); spine.set([fwd.x, fwd.y, fwd.z, 0], (NS + i) * 4); spine.set([up.x, up.y, up.z, 0], (NS * 2 + i) * 4);
    }
    spineTex.needsUpdate = true; DU.uT.value = t;
    const neck = Math.round(NECK / SPAN * (NS - 1));
    fwd.set(spine[(NS + neck) * 4], spine[(NS + neck) * 4 + 1], spine[(NS + neck) * 4 + 2]);
    neckUp.set(spine[(NS * 2 + neck) * 4], spine[(NS * 2 + neck) * 4 + 1], spine[(NS * 2 + neck) * 4 + 2]);
    dragon.dir.copy(fwd); dragon.head.copy(samples[neck]).addScaledVector(fwd, NECK); dragon.mid.copy(samples[Math.round(NS * .3)]);
    const set = setName(), p = PALETTE[set === 'maschinen' ? 'kupfer' : night > .5 ? 'nacht' : 'jade'];
    DU.uSkin.value.set(p[0]); DU.uBelly.value.set(p[1]); DU.uGold.value.set(p[2]); DU.uHair.value.set(p[3]); DU.uGlow.value = .08 * (1 - (window.HIMMEL?.dusk ?? 0) * (1 - night)) + night * .12;
    // the breath of fire: jaw opens, holds, closes
    const fa = t - dragon.fireAt, open = fa >= 0 && fa < 2.6 ? smooth(fa, 0, .5) * (1 - smooth(fa, 1.7, 2.6)) : 0;
    faceDragon(t, fa, open); dragon.fire.visible = fa >= 0 && fa < 2.6;
    if (dragon.fire.visible) { const U = dragon.FU; U.uAge.value = fa; U.uD.value.copy(fwd); U.uO.value.copy(dragon.head).addScaledVector(fwd, 3.2 * DK); U.uO.value.y -= .5; U.uPx.value = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360)); }
    if (dragon.glb) { dragon.glb.position.copy(dragon.head).addScaledVector(fwd, 1.2 * DK); dragon.glb.lookAt(prevP.copy(dragon.glb.position).sub(fwd)); dragon.glb.rotateY(dragon.glbTurn); }
  }

  // ================================================================ aliens: one mesh each, joints moved in the vertex shader
  function alien(skin, suit, opt = {}) {
    const P = [], add = (g, m, col, j) => P.push([g, m, col, [j, 0, 0, 0]]), ball = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
    add(new THREE.CapsuleGeometry(.42, .5, 6, 14), M4(0, 1.15, 0), suit, 0);
    add(ball(.45), M4(0, .82, 0, 0, 0, 0, 1, .72, .9), suit, 0);
    add(new THREE.TorusGeometry(.3, .07, 8, 18), M4(0, 1.66, 0, Math.PI / 2, 0, 0), 0xf2c14e, 0);
    add(new THREE.CircleGeometry(.14, 14), M4(0, 1.3, .43), 0xfff0a0, 0);
    add(ball(.72, 24, 18), M4(0, 2.42, 0, 0, 0, 0, 1.12, .95, .95), skin, 1);
    add(ball(.3), M4(0, 2.0, .18, 0, 0, 0, 1.1, .7, 1), skin, 1);
    for (const s of [-1, 1]) {
      add(ball(.24), M4(s * .32, 2.44, .6, 0, s * .42, s * .38, .92, 1.25, .55), 0x0b0b18, 1);
      add(ball(.065, 8, 6), M4(s * .27, 2.56, .75), 0xffffff, 1);
      add(tube([[s * .3, 3.0, 0], [s * .45, 3.35, .05], [s * .7, 3.5, .15]], .035, 8, 5), null, skin, 1);
      add(ball(.11, 10, 8), M4(s * .72, 3.51, .16), suit === 0xff7a59 ? 0x7ff5ff : 0xffd25a, 1);
      const j = s < 0 ? 2 : 3;
      add(tube([[s * .4, 1.52, 0], [s * .72, 1.18, .06], [s * .8, .8, .2]], u => .14 - .04 * u, 10, 7), null, suit, j);
      add(ball(.13, 10, 8), M4(s * .8, .76, .22), skin, j);
      for (let f = -1; f <= 1; f++) add(tube([[s * .8, .74, .23], [s * .8 + f * .1, .58, .3], [s * .8 + f * .15, .46, .3]], .035, 4, 5), null, skin, j);
      const l = s < 0 ? 4 : 5;
      add(tube([[s * .22, .8, 0], [s * .26, .45, .03], [s * .27, .1, 0]], u => .17 - .04 * u, 8, 8), null, suit, l);
      add(ball(.2, 12, 10), M4(s * .27, .08, .12, 0, 0, 0, 1, .55, 1.45), 0x2a2440, l);
    }
    add(new THREE.TorusGeometry(.17, .025, 6, 14, Math.PI), M4(0, 2.1, .66, 0, 0, Math.PI), 0x2a1030, 1);
    if (opt.phones) { add(new THREE.TorusGeometry(.86, .07, 8, 30, Math.PI), M4(0, 2.45, 0), 0x22222c, 1);
      for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.3, .3, .2, 18), M4(s * .86, 2.42, 0, 0, 0, Math.PI / 2), 0xe2462f, 1); add(new THREE.CylinderGeometry(.18, .18, .06, 14), M4(s * .98, 2.42, 0, 0, 0, Math.PI / 2), 0xf6e6c0, 1); } }
    const U = { uRot: { value: Array.from({ length: 6 }, () => V()) }, uPiv: { value: [V(), V(0, 1.75, 0), V(-.4, 1.52, 0), V(.4, 1.52, 0), V(-.22, .8, 0), V(.22, .8, 0)] } };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .08, emissive: 0xffffff, emissiveIntensity: 1 });
    mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
      sh.vertexShader = `attribute vec4 aData; uniform vec3 uRot[6], uPiv[6];
        mat3 jr(vec3 a){ float cx = cos(a.x), sx = sin(a.x), cz = cos(a.z), sz = sin(a.z); return mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx); }
        ` + sh.vertexShader.replace('#include <beginnormal_vertex>', `int j = int(aData.x + .5); mat3 R = jr(uRot[j]);
        #include <beginnormal_vertex>
        objectNormal = R * objectNormal;`).replace('#include <begin_vertex>', `vec3 transformed = R * (position - uPiv[j]) + uPiv[j];`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance = vColor.rgb * (.16 + .5*pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.));`); };
    const m = new THREE.Mesh(merge(P), mat); m.frustumCulled = false;
    const g = new THREE.Group(); g.add(m);
    return { g, rot: U.uRot.value, mesh: m };
  }
  // the beat as a soft dip, 1 on the beat, falling and rising without a jump
  const dipAt = beat => Math.pow(.5 + .5 * Math.cos(beat * TAU), 2);
  function dance(a, beat) {
    if (a.model) { a.model.rotation.set(0, Math.sin(beat * Math.PI / 4) * .4, Math.sin(beat * Math.PI / 2) * .08); a.model.position.y = a.base - .14 * dipAt(beat); }   // a figure from a model sways as a whole
    const r = a.rot, d = dipAt(beat), sw = Math.sin(beat * Math.PI / 2);
    r[1].set(d * .24, 0, sw * .14); r[2].set(-.3 * d, 0, -1.3 - .8 * Math.sin(beat * Math.PI / 2)); r[3].set(-.3 * d, 0, 1.3 - .8 * Math.sin(beat * Math.PI / 2));
    r[4].set(0, 0, -.12 - .1 * sw); r[5].set(0, 0, .12 - .1 * sw); a.g.children[0].position.y = -.12 * d; a.g.children[0].rotation.z = sw * .1;
  }
  function sit(a, beat, t) {
    const r = a.rot, d = dipAt(beat);
    r[1].set(d * .22, 0, Math.sin(beat * Math.PI / 4) * .08); r[2].set(-.45, 0, -.35); r[3].set(-.45, 0, .35);
    r[4].set(-1.25 + Math.sin(beat * Math.PI) * .32, 0, -.1); r[5].set(-1.25 - Math.sin(beat * Math.PI) * .32, 0, .1);
  }

  // ================================================================ 3 · the saucer
  const PROFILE = [[0, -1.9], [1.7, -1.85], [2.4, -1.35], [4.8, -1.15], [7.4, -.6], [9.0, -.15], [9.15, .2], [8.7, .42], [7.0, .75], [6.6, .7], [6.2, .95], [4.6, 1.45], [3.9, 1.75], [3.55, 1.95], [3.3, 1.8], [0, 1.75]];
  const deckY = r => { for (let i = PROFILE.length - 1; i > 0; i--) { const [a, ya] = PROFILE[i], [b, yb] = PROFILE[i - 1]; if (ya > 0 && r >= Math.min(a, b) && r <= Math.max(a, b)) return lerp(ya, yb, (r - a) / (b - a || 1)); } return .7; };
  function hullMaps(st) {
    const W = 1024, H = 512, glow = document.createElement('canvas'); glow.width = W; glow.height = H; const e = glow.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
    const map = canvasTex(W, H, g => {
      g.fillStyle = st.base; g.fillRect(0, 0, W, H);
      const band = (v0, v1, c) => { g.fillStyle = c; g.fillRect(0, H * (1 - v1), W, H * (v1 - v0)); };
      for (const [a, b, c] of st.bands) band(a, b, c);
      for (let i = 0; i < 1400; i++) { g.globalAlpha = rnd(.04, .16); g.fillStyle = i % 2 ? '#000' : '#fff'; g.fillRect(rnd(0, W), rnd(0, H), rnd(6, 70), rnd(3, 26)); } g.globalAlpha = 1;
      // plate seams with a light edge, rivets
      const seam = (x, y, w, h) => { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + (w < h ? w : 0), y + (w < h ? 0 : h), w < h ? 2 : w, w < h ? h : 2); };
      const rows = [0, .12, .24, .36, .44, .55, .68, .82, 1];
      for (let r = 0; r < rows.length - 1; r++) { seam(0, rows[r] * H, W, 3); for (let i = 0; i < 24; i++) seam((i + (r % 2) * .5) * W / 24, rows[r] * H, 3, (rows[r + 1] - rows[r]) * H); }
      for (let r = 1; r < rows.length - 1; r++) for (let i = 0; i < 192; i++) { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(i * W / 192 + 2, rows[r] * H + 8, 2.4, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(i * W / 192 + 1.3, rows[r] * H + 7.2, 1.1, 0, TAU); g.fill(); }
      st.paint?.(g, e, W, H);
    });
    const em = new THREE.CanvasTexture(glow); em.colorSpace = THREE.SRGBColorSpace; em.wrapS = THREE.RepeatWrapping; em.anisotropy = 8;
    return { map, em };
  }
  const window_ = (g, e, x, y, r, col) => { g.fillStyle = '#20242c'; g.beginPath(); g.arc(x, y, r + 4, 0, TAU); g.fill(); for (const c of [g, e]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } };
  const STYLES = {
    bunt: { base: '#d9dde6', metal: .75, rough: .3, lights: [0xff5fa2, 0xffd23f, 0x3ddbd9, 0x8cff66], cone: 0xaef2ff, bands: [[.3, .36, '#ff5d5d'], [.36, .39, '#ffd23f'], [.52, .56, '#2ec4b6'], [.86, 1, '#8a6be0']],
      paint: (g, e, W, H) => { for (let i = 0; i < 16; i++) window_(g, e, (i + .5) * W / 16, H * (1 - .62), 13, '#ffe9a0');
        for (let i = 0; i < 24; i++) { const x = (i + .5) * W / 24, y = H * (1 - .44); g.fillStyle = i % 2 ? '#fff' : '#22304a'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, r = k % 2 ? 4 : 10; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } } },
    alt: { base: '#8c7a58', metal: .55, rough: .55, lights: [0xffa13a, 0xffc86a, 0x58e0b0, 0xffa13a], cone: 0xffd9a0, bands: [[.3, .42, '#5d5142'], [.55, .66, '#6b5a3c'], [.86, 1, '#4f6b5c']],
      paint: (g, e, W, H) => { for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i % 3 ? '60,130,105' : '30,22,14'},${rnd(.1, .4)})`; g.beginPath(); g.ellipse(rnd(0, W), rnd(0, H), rnd(2, 14), rnd(2, 9), rnd(0, 3), 0, TAU); g.fill(); }
        for (const [v, n, s] of [[.36, 40, 1], [.605, 28, 1.25], [.47, 56, .7]]) for (let i = 0; i < n; i++) { const x = (i + .5) * W / n, y = H * (1 - v);
          for (const [c, col, w] of [[g, '#1c150c', 7 * s], [g, '#5fd9b0', 2.4 * s], [e, '#3fae8a', 2.4 * s]]) { let k = (i * 37 + n) % 11; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
            c.arc(x, y - 4 * s, 7 * s, k * .5, k * .5 + 4); c.moveTo(x - 8 * s, y + 9 * s); c.lineTo(x + (k % 3 - 1) * 8 * s, y - 11 * s); c.lineTo(x + 8 * s, y + (k % 4) * 3 * s); if (k % 2) { c.moveTo(x - 6 * s, y + 2 * s); c.lineTo(x + 6 * s, y + 2 * s); } c.stroke(); } }
        for (let i = 0; i < 12; i++) window_(g, e, (i + .5) * W / 12, H * (1 - .72), 9, '#ffb45a'); } },
  };
  const addCone = (parent, r, col) => {
    const CU = { uC: { value: C(col) }, uA: { value: 0 }, uT: { value: 0 } };
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.17, 1, 1, 40, 1, true).translate(0, -.5, 0), new THREE.ShaderMaterial({ uniforms: CU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN, vE; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vE = -mv.xyz; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 uC; uniform float uA, uT; varying vec3 vN, vE; varying vec2 vUv; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vE))), 2.2); float ray = .8 + .2*sin(vUv.x*75.4 + sin(uT*.4)*3.)*sin(vUv.x*31.4 - uT*.5); float a = f * ray * smoothstep(0., .5, vUv.y) * .75 + f*.05; gl_FragColor = vec4(uC, a*uA*.42); }' }));
    m.frustumCulled = false; parent.add(m);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: CU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 vUv; void main(){ float r = length(vUv - .5)*2.; gl_FragColor = vec4(uC, (smoothstep(1., .2, r)*.2 + exp(-pow((r - .82)*14., 2.))*.22) * uA); }' }));
    pool.frustumCulled = false; parent.add(pool);
    return { cone: m, pool, U: CU, r };
  };
  function buildSaucer(styleName) {
    const st = STYLES[styleName], u = { g: new THREE.Group(), body: new THREE.Group(), spin: new THREE.Group(), style: st, h: 20 };
    u.g.visible = false; u.g.add(u.body); u.body.add(u.spin); root.add(u.g);
    const { map, em } = hullMaps(st);
    const hullMat = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: .9, metalness: st.metal, roughness: st.rough, normalMap: tx('steel_brushed_normal', [6, 2]), envMapIntensity: 1.8 });
    const hull = new THREE.Mesh(new THREE.LatheGeometry(PROFILE.map(p => new THREE.Vector2(...p)), 72), hullMat); u.spin.add(hull); u.hull = hull;
    // trim: rim rail, collar, engine pods, fins, rail posts
    const trim = [], gold = styleName === 'alt' ? 0xc79a4a : 0xf2c14e, dark = styleName === 'alt' ? 0x3a3226 : 0x3a4156;
    const ring = (r, t, y, col, seg = 90) => trim.push([new THREE.TorusGeometry(r, t, 8, seg), M4(0, y, 0, Math.PI / 2, 0, 0), col]);
    ring(9.12, .16, .03, gold); ring(3.72, .2, 1.9, gold, 60); ring(6.45, .12, .84, dark); ring(2.2, .3, -1.6, dark, 40);
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; trim.push([new THREE.CylinderGeometry(.045, .045, .65, 6), M4(Math.cos(a) * 8.55, .75, Math.sin(a) * 8.55), gold]); }
    ring(8.55, .05, 1.08, gold);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; trim.push([new THREE.SphereGeometry(1.05, 20, 12), M4(Math.cos(a) * 5.2, -1.15, Math.sin(a) * 5.2, 0, 0, 0, 1, .7, 1), dark], [new THREE.TorusGeometry(.62, .12, 8, 24), M4(Math.cos(a) * 5.2, -1.82, Math.sin(a) * 5.2, Math.PI / 2, 0, 0), gold],
      [new THREE.ConeGeometry(.3, 1.6, 8), M4(Math.cos(a) * 7.6, -1.0, Math.sin(a) * 7.6, Math.PI, 0, 0), gold]); }
    const trimMesh = new THREE.Mesh(merge(trim), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .85, roughness: .3, envMapIntensity: 1.8 })); u.spin.add(trimMesh);
    // light wreath and glowing engine
    const N = 28; u.lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), N); u.lamps.frustumCulled = false; u.spin.add(u.lamps);
    const lm = new THREE.Object3D(); u.lampCol = st.lights.map(C);
    for (let i = 0; i < N; i++) { const a = i / N * TAU; lm.position.set(Math.cos(a) * 9.18, .2, Math.sin(a) * 9.18); lm.updateMatrix(); u.lamps.setMatrixAt(i, lm.matrix); u.lamps.setColorAt(i, u.lampCol[i % 4]); }
    u.eng = new THREE.MeshBasicMaterial({ color: st.cone, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
    const eg = [[new THREE.TorusGeometry(1.7, .22, 8, 48), M4(0, -1.95, 0, Math.PI / 2, 0, 0)], [new THREE.CircleGeometry(1.1, 32), M4(0, -1.93, 0, Math.PI / 2, 0, 0)]];
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; eg.push([new THREE.CircleGeometry(.48, 20), M4(Math.cos(a) * 5.2, -1.84, Math.sin(a) * 5.2, Math.PI / 2, 0, 0)]); }
    u.spin.add(new THREE.Mesh(merge(eg), u.eng));
    // cockpit: seats, console, crew under the glass
    const seat = [[new THREE.CylinderGeometry(3.3, 3.3, .2, 40), M4(0, 1.82, 0), 0x2c3350], [new THREE.BoxGeometry(3.6, .5, .8), M4(0, 2.4, 1.9), 0x44507a], [new THREE.BoxGeometry(3.0, .12, .5), M4(0, 2.72, 1.85, -.4, 0, 0), 0x66ffd0]];
    for (const x of [-1.25, 1.25]) seat.push([new THREE.BoxGeometry(1.1, 1.5, .3), M4(x, 2.7, -.75, -.15, 0, 0), 0xc24b5a]);
    u.body.add(new THREE.Mesh(merge(seat), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25, emissive: 0x101830 })));
    u.crew = [alien(0x8fe36b, 0xff7a59), alien(0x74c8ff, 0xffc93c, { phones: true })];
    u.crew.forEach((a, i) => { a.g.position.set(i ? 1.25 : -1.25, 1.65, .15); a.g.scale.setScalar(.94); a.g.rotation.y = i ? -.18 : .18; u.body.add(a.g); });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 48, 24, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, metalness: 1, roughness: .04, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: 3.5 }));
    dome.position.y = 1.88; dome.scale.y = 1.05; u.body.add(dome);
    const top = [[new THREE.TorusGeometry(3.6, .06, 6, 40, Math.PI), M4(0, 1.88, 0, 0, Math.PI / 2, 0), gold], [new THREE.CylinderGeometry(.06, .1, 1.3, 8), M4(0, 6.2, 0), gold], [new THREE.SphereGeometry(.28, 12, 10), M4(0, 6.95, 0), st.lights[1]]];
    u.body.add(new THREE.Mesh(merge(top), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .3 })));
    // one dances on the rim
    u.dancer = alien(0xd58bff, 0x2ec4b6); u.dancer.g.position.set(-4.6, deckY(6.9), 5.1); u.dancer.g.scale.setScalar(1.25); u.body.add(u.dancer.g);
    u.beam = addCone(u.g, 9, st.cone);
    if (styleName === 'alt') model('ufo2', 18.4, g => {
      for (const c of [...u.spin.children, ...u.body.children]) if (c !== u.spin && c !== u.lamps && c !== u.dancer.g && !u.crew.some(a => a.g === c)) c.visible = false;
      // where the hull really is: the widest rim for the wreath, and the ground under each pair of feet
      g.updateMatrixWorld(true); const ray = new THREE.Raycaster(), down = V(0, -1, 0); let rim = 0, ry = 0, rn = 0;
      g.traverse(o => { const q = o.geometry?.attributes.position; if (!q) return; for (let i = 0; i < q.count; i++) { gv.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); const r = Math.hypot(gv.x, gv.z); if (r > rim) rim = r; }
        for (let i = 0; i < q.count; i++) { gv.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); if (Math.hypot(gv.x, gv.z) > rim * .97) { ry += gv.y; rn++; } } });
      [u.dancer, ...u.crew].forEach((a, i) => { const w = .5 + i * TAU / 3, x = Math.sin(w) * 6, z = Math.cos(w) * 6; ray.set(V(x, 40, z), down); const hit = ray.intersectObject(g, true)[0];
        a.g.position.set(x, hit ? hit.point.y - .05 : 1.5, z); a.g.rotation.y = w; a.g.scale.setScalar(i ? 1.15 : 1.35); u.spin.add(a.g); });
      const y = ry / Math.max(1, rn), bez = [], o = new THREE.Object3D();
      for (let i = 0; i < u.lamps.count; i++) { const w = i / u.lamps.count * TAU, x = Math.cos(w), z = Math.sin(w); o.position.set(x * rim * .99, y, z * rim * .99); o.rotation.set(0, Math.atan2(x, z), 0); o.scale.set(.5, .5, .3); o.updateMatrix(); u.lamps.setMatrixAt(i, o.matrix);
        bez.push([new THREE.TorusGeometry(.2, .065, 6, 12), M4(x * (rim * .99 + .03), y, z * (rim * .99 + .03), 0, Math.atan2(x, z), 0), 0x8a6a34]); }
      u.lamps.instanceMatrix.needsUpdate = true; u.spin.add(new THREE.Mesh(merge(bez), vmat({ metalness: .8, roughness: .35 })), g); u.model = true; u.under = 6.4;
    });
    model('alien2', 1, (g, s) => { const a = u.dancer, k = 3.5 / s.y; g.scale.multiplyScalar(k); a.base = g.position.y = 1.75; glimmer(g, .45); a.mesh.visible = false; a.model = g; a.g.add(g); });
    return u;
  }
  const lampTmp = C(0);
  function lampWave(u, beat, dim) {                       // the wreath: a slow soft wave, once around three crests per bar
    const m = u.lamps, N = m.count;
    for (let i = 0; i < N; i++) { const w = .5 + .5 * Math.cos(TAU * (i / N * 3 - beat / 4)); m.setColorAt(i, lampTmp.copy(u.lampCol[Math.floor(i / 7) % 4]).multiplyScalar((.35 + 1.05 * w * w) * dim * (u.model ? .65 : 1))); }
    m.instanceColor.needsUpdate = true;
  }
  const ease = x => x * x * x * (x * (x * 6 - 15) + 10);
  const HOVER = V(9, 31, -6), FROM = V(-260, 95, -220), TO = V(250, 130, -200);
  function flySaucer(u, age, dur, beat, t, night) {
    const inn = ease(clamp(age / 9, 0, 1)), out = ease(clamp((age - (dur - 7)) / 7, 0, 1)), here = inn * (1 - out);
    u.g.position.set(0, 0, 0);
    const p = u.body.position.copy(FROM).lerp(HOVER, inn); p.y += Math.sin(inn * Math.PI) * 14 + Math.sin(t * .8) * .5 * here; p.x += Math.sin(t * .23) * 2.5 * here; p.lerp(TO, out * out);
    u.body.rotation.set(.2 + Math.sin(t * .5) * .03, 0, -.08 * here + (1 - inn) * -.3 + out * .35);
    u.body.scale.setScalar(1.15);
    u.spin.rotation.y = t * .35;
    lampWave(u, beat, .8 + night * .2);
    u.eng.opacity = .55 + .2 * night;
    u.crew.forEach((a, i) => { dance(a, beat + i * .5); if (u.model) return; a.rot[2].set(-1.1 - .25 * dipAt(beat), 0, -.2); a.rot[3].set(-1.1 - .25 * dipAt(beat + .5), 0, .2); a.rot[4].x = a.rot[5].x = -1.4; });
    dance(u.dancer, beat);
    // the cone to the meadow, only while it stands
    const a = smooth(age, 8, 11) * (1 - smooth(age, dur - 10, dur - 7.5)), B = u.beam;
    B.cone.visible = B.pool.visible = a > .01; B.U.uA.value = a * (.7 + night * .3); B.U.uT.value = t;
    const under = u.under || 2; B.cone.position.set(p.x, p.y - under, p.z); B.cone.scale.set(B.r, p.y - under - .3, B.r); B.pool.position.set(p.x, .25, p.z); B.pool.scale.setScalar(B.r);
  }

  // ================================================================ an alien with headphones on a floating rock
  const perch = { g: new THREE.Group(), at: V(-35, 17, -12) };
  function buildPerch() {
    const rock = new THREE.IcosahedronGeometry(3.4, 4), p = rock.attributes.position, v = V();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 1.7 + v.y * .9) * Math.cos(v.z * 1.3 - v.y) + .5 * Math.sin(v.x * 4 + v.z * 3.1) * Math.cos(v.y * 3.7);
      v.multiplyScalar(1 + n * .13); if (v.y > 0) v.y *= .42; else { v.y *= 1.45; const k = 1 + v.y / 7.5; v.x *= Math.max(.25, k); v.z *= Math.max(.25, k); } p.setXYZ(i, v.x, v.y, v.z); }
    rock.computeVertexNormals();
    const stone = new THREE.MeshStandardMaterial({ map: tx('rock_moss_color', [3, 2], true), normalMap: tx('rock_moss_normal', [3, 2]), roughness: .95, color: 0xd8cfc0 });
    perch.g.add(new THREE.Mesh(rock, stone));
    const deco = [];
    for (let i = 0; i < 90; i++) { const a = rnd(0, TAU), r = Math.sqrt(rnd()) * 2.9, x = Math.cos(a) * r, z = Math.sin(a) * r, h = rnd(.25, .7);
      deco.push([strip([[x, 1.05, z], [x + rnd(-.15, .15), 1.05 + h * .6, z], [x + rnd(-.35, .35), 1.05 + h, z + rnd(-.3, .3)]], .12, [Math.sin(a), 0, -Math.cos(a)], 3), null, i % 9 ? (i % 2 ? 0x5f9a3c : 0x86b84a) : 0xffd25a]); }
    for (const [x, z, s] of [[-1.7, -.6, 1], [-2.1, .4, .7]]) deco.push([new THREE.CylinderGeometry(.12 * s, .17 * s, .9 * s, 10), M4(x, 1.4 + .3 * s, z), 0xf3e9d0], [new THREE.SphereGeometry(.6 * s, 18, 10, 0, TAU, 0, Math.PI / 2), M4(x, 1.8 + .6 * s, z), 0xe05a7a]);
    for (let i = 0; i < 6; i++) { const a = rnd(0, TAU), r = rnd(.4, 1.8); deco.push([tube([[Math.cos(a) * r, -3, Math.sin(a) * r], [Math.cos(a) * r * 1.2, -4.6, Math.sin(a) * r * 1.2], [Math.cos(a) * r + rnd(-1, 1), -rnd(5.5, 8), Math.sin(a) * r]], u => .12 * (1 - u) + .02, 12, 5), null, 0x6a5038]); }
    perch.g.add(new THREE.Mesh(merge(deco), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide })));
    perch.a = alien(0x9cf0c0, 0x6a5ae0, { phones: true });
    // sits on the front edge: hips on the rock, legs over the side
    perch.a.g.position.set(.5, .72, 3.05); perch.a.g.scale.setScalar(1.6); perch.g.add(perch.a.g);
    perch.g.position.copy(perch.at); perch.g.rotation.y = .55; root.add(perch.g);
    model('alien1', 1, (g, s) => { g.scale.multiplyScalar(4.4 / s.y); glimmer(g, .45);
      const top = new THREE.Raycaster(V(0, 20, 1.7), V(0, -1, 0)).intersectObject(new THREE.Mesh(rock))[0]?.point.y ?? 1.1, seat = perch.model = new THREE.Group();
      g.position.y = 2.2; seat.position.set(0, top - .15, 1.7); seat.add(g); perch.g.add(seat); perch.a.g.visible = false; });
  }

  // ================================================================ 2 · painted kites on long lines (roof garden and drum circle only)
  const kites = { g: new THREE.Group(), list: [], k: 0 };
  function buildKites() {
    const W = 2048, H = 1024, CW = 512;                       // atlas: swallow, manta, box, disc (top row) · head, ribbon, bamboo (bottom row)
    const atlas = canvasTex(W, H, g => {
      const cell = (i, j, fn) => { g.save(); g.translate(i * CW, j * 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); fn(); g.restore(); };
      const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
      const line = (pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
      const eye = (x, y, r) => { disc(x, y, r, '#fff6e0'); disc(x, y, r * .72, '#1b1420'); disc(x - r * .22, y - r * .22, r * .24, '#fff'); };
      const stitches = () => { for (let i = 0; i < 900; i++) { const x = rnd(0, 512), y = rnd(0, 512), a = rnd(-.5, .5), l = rnd(5, 18); line([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], i % 2 ? 'rgba(255,250,235,.16)' : 'rgba(50,25,15,.13)', 1.2); }
        g.setLineDash([10, 9]); for (const y of [150, 256, 362]) line([[0, y], [512, y + 18]], 'rgba(60,30,20,.35)', 3); g.setLineDash([]); };
      cell(0, 0, () => { g.fillStyle = '#e8452c'; g.fillRect(0, 0, 512, 512);                       // swallow
        for (let r = 250; r > 40; r -= 34) for (const s of [-1, 1]) { g.strokeStyle = ['#ffd166', '#1f7a8c', '#fff1d0'][(r / 34 | 0) % 3]; g.lineWidth = 17; g.beginPath(); g.arc(256 + s * 150, 250, r * .5, 0, TAU); g.stroke(); }
        g.fillStyle = '#1b2a4a'; g.beginPath(); g.ellipse(256, 260, 56, 200, 0, 0, TAU); g.fill();
        for (let i = 0; i < 7; i++) { g.strokeStyle = '#ffd166'; g.lineWidth = 6; g.beginPath(); g.arc(256, 190 + i * 40, 36, .3, Math.PI - .3); g.stroke(); }
        eye(228, 130, 30); eye(284, 130, 30); stitches(); });
      cell(1, 0, () => { g.fillStyle = '#1f6f8c'; g.fillRect(0, 0, 512, 512);                       // manta
        for (let i = 0; i < 90; i++) { const x = rnd(20, 492), y = rnd(60, 440); disc(x, y, rnd(9, 22), '#dff6ff'); disc(x, y, rnd(4, 8), '#1f6f8c'); }
        for (let i = 1; i < 6; i++) { line([[256, 90], [256 - i * 52, 420]], '#7fe0d0', 7); line([[256, 90], [256 + i * 52, 420]], '#7fe0d0', 7); }
        line([[256, 60], [256, 480]], '#ffd166', 16); eye(190, 130, 24); eye(322, 130, 24); stitches(); });
      cell(2, 0, () => { g.fillStyle = '#f6ecd4'; g.fillRect(0, 0, 512, 512);                       // box kite cloth
        for (let i = 0; i < 4; i++) { const x = i * 128 + 64; for (let k = 0; k < 4; k++) { g.fillStyle = ['#d8462c', '#2f8f9a', '#e9b23c', '#4a3a78'][(i + k) % 4]; g.beginPath(); g.moveTo(x, 40 + k * 120); g.lineTo(x + 56, 100 + k * 120); g.lineTo(x, 160 + k * 120); g.lineTo(x - 56, 100 + k * 120); g.fill(); disc(x, 100 + k * 120, 14, '#fff6e0'); } }
        for (const y of [8, 500]) line([[0, y], [512, y]], '#7a2a20', 22); stitches(); });
      cell(3, 0, () => { disc(256, 256, 250, '#2a8f6a'); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; disc(256 + Math.cos(a) * 196, 256 + Math.sin(a) * 196, 44, i % 2 ? '#ffd166' : '#e8452c'); }
        disc(256, 256, 180, '#f6ecd4'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillStyle = i % 2 ? '#1f7a8c' : '#d8462c'; g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 160, a, a + .5); g.fill(); }
        disc(256, 256, 70, '#ffd166'); disc(256, 256, 36, '#7a2a20'); line([[10, 256], [502, 256]], '#7a5a30', 12); line([[256, 10], [256, 502]], '#7a5a30', 12); });
      cell(0, 1, () => { disc(256, 256, 250, '#e8452c'); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; line([[256 + Math.cos(a) * 170, 256 + Math.sin(a) * 170], [256 + Math.cos(a) * 250, 256 + Math.sin(a) * 250]], i % 2 ? '#ffd166' : '#fff1d0', 20); }   // the dragon-kite face
        disc(256, 270, 170, '#2a8f6a'); eye(180, 210, 56); eye(332, 210, 56); for (const s of [-1, 1]) line([[256 + s * 30, 150], [256 + s * 90, 120], [256 + s * 160, 150]], '#ffd166', 26);
        disc(230, 290, 17, '#ffd166'); disc(282, 290, 17, '#ffd166'); stitches(); });
      cell(1, 1, () => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#e8452c', '#fff1d0', '#e9b23c', '#2f8f9a'][i % 4]; g.fillRect(0, i * 64, 512, 64); } });
      cell(2, 1, () => { g.fillStyle = '#8a6434'; g.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 64) { g.fillStyle = '#5a3c1c'; g.fillRect(x, 0, 8, 512); } });
    });
    const uvRect = (g, i, j) => { const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + .02 + uv.getX(k) * .96) / 4, 1 - (j + 1) * .5 + (.02 + uv.getY(k) * .96) * .5); return g; };
    const WOOD = g => uvRect(g, 2, 1), stick = (a, b, r = .07) => WOOD(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + .02], b], r, 4, 5));
    const KU = { uT: { value: 0 }, uGlow: { value: .35 }, uRoll: { value: new THREE.Vector2() }, uChomp: { value: 0 } };
    const mat = new THREE.MeshStandardMaterial({ map: atlas, emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: 1, roughness: .75, side: THREE.DoubleSide, alphaTest: .5 });
    mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, KU, { uSun: SUN, uDay: DAY });
      sh.vertexShader = 'uniform float uT; attribute vec4 aData;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.z += sin(uT*2.1 - abs(position.x)*.75 - position.y*.3) * aData.x * position.x*position.x * .035;      // wings beat, cloth flutters
        transformed.z += sin(uT*5. + position.x*2.3 + position.y*1.9) * .06;`);
      sh.fragmentShader = `uniform float uGlow, uDay, uChomp; uniform vec3 uSun; uniform vec2 uRoll; vec4 gFace = vec4(0.);
        // the painted faces come alive: p = pixel in the 512 picture of the cell
        void kEye(vec2 p, vec2 c, float r){ float d = length(p - c); if (d > r*1.08) return; vec2 q = c + uRoll * r * .36;
          vec3 col = d > r ? vec3(.12, .06, .08) : vec3(1., .93, .75); if (length(p - q) < r*.5) col = vec3(.012, .006, .014); if (length(p - q + r*.17) < r*.15) col = vec3(1.); gFace = vec4(col, 1.); }
        void kMouth(vec2 p, vec2 c, vec2 r){ vec2 d = (p - c) / r; float l = length(d); if (l > 1.16) return; vec3 col = l > 1. ? vec3(.75, .5, .08) : vec3(.19, .006, .015);
          if (l <= 1.) { float teeth = abs(fract((p.x - c.x) / (r.x*.27)) - .5) * 2.; if (d.y < -.25 - teeth*.0 && -d.y > .98 - (1. - teeth)*.6 - abs(d.x)*abs(d.x)*.5) col = vec3(1., .92, .75); if (length((d - vec2(0., .62)) * vec2(1.3, 1.9)) < .85) col = vec3(.72, .1, .1); }
          gFace = vec4(col, 1.); }
        ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float ci = floor(vMapUv.x * 4.), cj = vMapUv.y < .5 ? 1. : 0.; vec2 p = vec2(fract(vMapUv.x * 4.) * 512., (1. - vMapUv.y) * 1024. - cj * 512.);
          if (ci == 0. && cj == 1.) { kEye(p, vec2(180., 210.), 56.); kEye(p, vec2(332., 210.), 56.); kMouth(p, vec2(256., 362.), vec2(112., 14. + 58.*uChomp)); }
          if (ci == 1. && cj == 0.) { kEye(p, vec2(190., 130.), 30.); kEye(p, vec2(322., 130.), 30.); kMouth(p, vec2(256., 190.), vec2(54., 6. + 26.*uChomp)); }
          diffuseColor.rgb = mix(diffuseColor.rgb, gFace.rgb, gFace.a); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance = mix(totalEmissiveRadiance, gFace.rgb, gFace.a); totalEmissiveRadiance *= uGlow + uDay*.55*pow(max(dot(-normalize(vViewPosition), normalize((viewMatrix*vec4(uSun, 0.)).xyz)), 0.), 3.);'); };
    mat.shadowSide = THREE.DoubleSide;
    // flat cloth cut to an outline, textured by its own bounds
    const cloth = (pts, i, j) => { const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ShapeGeometry(sh, 8);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, pa = g.attributes.position, uv = g.attributes.uv;
      // finer triangles so the wings can bend
      let tri = g.toNonIndexed().attributes.position.array, list = [];
      for (let k = 0; k < tri.length; k += 9) list.push([[tri[k], tri[k + 1]], [tri[k + 3], tri[k + 4]], [tri[k + 6], tri[k + 7]]]);
      for (let n = 0; n < 3; n++) list = list.flatMap(([a, b, c]) => { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ab = m(a, b), bc = m(b, c), ca = m(c, a); return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]; });
      const pos = [], tex = []; for (const t of list) for (const [x, y] of t) { pos.push(x, y, 0); tex.push((x - x0) / w, (y - y0) / h); }
      const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); out.computeVertexNormals(); return uvRect(out, i, j); };
    const parts = l => merge(l.map(([g, m, flap]) => [g, m || null, 0xffffff, [flap || 0, 0, 0, 0]]));
    const swallow = () => { const o = [[0, 3.4], [.8, 2.6], [.7, 1.6], [2.6, 2.6], [5.6, 2.4], [6.6, 1.2], [4.4, .4], [2.2, .1], [1, -.8], [2.4, -5], [1.5, -4.6], [0, -1.9]];
      const all = [...o, ...o.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
      return parts([[cloth(all, 0, 0), null, 1], [stick([0, 3.2, .08], [0, -1.8, .08])], [stick([-6.3, 1.3, .08], [0, 1.7, .25])], [stick([6.3, 1.3, .08], [0, 1.7, .25])], [stick([0, -1.6, .08], [2.2, -4.8, .08], .05)], [stick([0, -1.6, .08], [-2.2, -4.8, .08], .05)]]); };
    const manta = () => { const o = [[0, 2.7], [1.3, 3.3], [1.5, 2.2], [3.6, 1.6], [6.6, -.4], [3.8, -.9], [1.8, -1.7], [.35, -2.7]];
      const all = [...o, [0, -2.8], ...o.slice(1).reverse().map(([x, y]) => [-x, y])];
      return parts([[cloth(all, 1, 0), null, 1.5], [stick([0, 2.6, .08], [0, -2.7, .08])], [stick([-6.3, -.35, .08], [0, 1.1, .2])], [stick([6.3, -.35, .08], [0, 1.1, .2])]]); };
    const boxKite = () => { const l = [], R = 1.9;
      for (const y of [1.5, -2.9]) for (let i = 0; i < 4; i++) { const g = uvRect(new THREE.PlaneGeometry(R * Math.SQRT2, 1.7, 6, 2), 2, 0); l.push([g, M4(Math.sin(i * Math.PI / 2 + Math.PI / 4) * R, y + .2, Math.cos(i * Math.PI / 2 + Math.PI / 4) * R, 0, i * Math.PI / 2 + Math.PI / 4, 0).multiply(M4(0, 0, 0, 0, 0, 0, Math.SQRT1_2 * Math.SQRT2))]); }
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.sin(a) * R, z = Math.cos(a) * R; l.push([stick([x, 2.7, z], [x, -3.6, z])], [stick([0, 1.7, 0], [x, 1.7, z], .045)], [stick([0, -2.7, 0], [x, -2.7, z], .045)]); }
      return parts(l); };
    const add = (mesh, x, y, z, s, anchor, tails) => { mesh.frustumCulled = false; kites.g.add(mesh); const k = { m: mesh, x, y, z, s, anchor: V(...anchor), ph: rnd(0, TAU), tails, p: V() }; kites.list.push(k); return k; };
    add(new THREE.Mesh(swallow(), mat), -27, 24, -8, 1.15, [-22, .3, -12], [[2.2, -4.9], [-2.2, -4.9], [0, -2]]);
    add(new THREE.Mesh(manta(), mat), 30, 27, -12, 1.15, [23, .3, -12], [[0, -2.8], [6.5, -.4], [-6.5, -.4]]);
    add(new THREE.Mesh(boxKite(), mat), -34, 36, -28, 1.05, [-24, .3, -15], [[0, -3.6]]);
    // the chain kite: a painted face and a long body of discs, each with two feather tips
    const discGeo = parts([[uvRect(new THREE.CircleGeometry(1.5, 28), 3, 0)], [stick([-2.5, 0, .05], [2.5, 0, .05], .035)], ...[-1, 1].map(s => [uvRect(new THREE.CircleGeometry(.42, 10), 1, 1), M4(s * 2.6, -.2, 0, 0, 0, 0, .7, 1.5, 1)])]);
    const NDISC = 22, chain = new THREE.InstancedMesh(discGeo, mat, NDISC); chain.frustumCulled = false; kites.g.add(chain);
    const head = new THREE.Mesh(parts([[uvRect(new THREE.CircleGeometry(2.7, 40), 0, 1)], ...[-1, 1].map(s => [stick([s * 1.5, 1.9, 0], [s * 3.4, 4.2, -.3], .13)]), ...[-1, 1].map(s => [stick([s * 1.9, -.6, .1], [s * 5, -1.5, -.8], .05)])]), mat);
    add(head, 22, 36, -26, 1.1, [18, .3, -18], []); const lead = kites.list[kites.list.length - 1];
    kites.chain = chain; kites.lead = lead;
    // ribbons (one mesh) and strings with their sag (one set of lines)
    const tails = kites.list.flatMap(k => k.tails.map((o, i) => ({ k, o, ph: rnd(0, TAU), n: i })));
    const SEG = 26, rg = new THREE.BufferGeometry(), idx = [], uv = [];
    tails.forEach((r, t) => { for (let i = 0; i <= SEG; i++) uv.push((1.02 + i / SEG * .96) / 4, .03 + .44 * ((t * .25) % 1), (1.02 + i / SEG * .96) / 4, .03 + .44 * ((t * .25) % 1) + .1);
      for (let i = 0; i < SEG; i++) { const a = t * (SEG + 1) * 2 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tails.length * (SEG + 1) * 6), 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    rg.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(tails.length * (SEG + 1) * 6).map((v, i) => i % 3 === 2 ? 1 : 0), 3)); rg.setAttribute('aData', new THREE.BufferAttribute(new Float32Array(tails.length * (SEG + 1) * 8), 4)); rg.setIndex(idx);
    const ribbons = new THREE.Mesh(rg, mat); ribbons.frustumCulled = false; kites.g.add(ribbons); kites.tails = tails; kites.ribbons = ribbons; kites.SEG = SEG;
    const NL = 24, lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(kites.list.length * NL * 6), 3));
    kites.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xf0e6d0, transparent: true, opacity: .55 })); kites.lines.frustumCulled = false; kites.g.add(kites.lines); kites.NL = NL;
    kites.U = KU; kites.g.visible = false; kites.g.name = 'himmel-kites'; island.add(kites.g);
  }
  const O = new THREE.Object3D(), rp = V(), q0 = V(), q1 = V();
  function flyKites(t, dt, bar, night, dusk) {
    const want = setName() === 'dachgarten' ? 1 : 0;
    kites.k = clamp(kites.k + (want ? dt / 9 : -dt / 5), 0, 1); kites.g.visible = kites.k > 0 && meer() < .5; if (!kites.g.visible) return;
    const k = ease(kites.k), breath = .5 - .5 * Math.cos(bar / 4 * TAU);
    kites.U.uT.value = t; { const b = STREAM.beat(); kites.U.uChomp.value = Math.pow(.5 - .5 * Math.cos(b * Math.PI / 2), 1.5); kites.U.uRoll.value.set(Math.cos(t * .9 + Math.sin(t * .37) * 2), Math.sin(t * 1.15)); } kites.U.uGlow.value = .28 * (1 - dusk * .6 * (1 - night)) + night * .55;   // at night they are lit from inside
    for (const c of kites.list) {
      c.p.set(c.x + Math.sin(t * .23 + c.ph) * 4 + Math.sin(t * .61 + c.ph) * 1.2, c.y + Math.sin(t * .37 + c.ph) * 2.4 + breath * .8, c.z + Math.cos(t * .29 + c.ph) * 3);
      c.p.lerp(q0.copy(c.anchor).setY(2), 1 - k);                                // they climb up from the lines' ends
      c.m.position.copy(c.p); c.m.scale.setScalar(c.s * (.2 + .8 * k));
      c.m.rotation.set(-.12 - breath * .06, Math.sin(t * .31 + c.ph) * .45 - Math.atan2(c.p.x, 90) * .6, Math.sin(t * .43 + c.ph) * .22);
      c.m.updateMatrix();
    }
    const h = kites.lead, ch = kites.chain;
    for (let i = 0; i < ch.count; i++) { const u = i + 1;
      O.position.set(h.p.x + u * .95 * k + Math.sin(t * 1.1 - u * .33) * u * .12, h.p.y - u * .28 + Math.sin(t * 1.5 - u * .45) * (1 + u * .07), h.p.z - u * 1.15 * k + Math.cos(t * .9 - u * .3) * u * .1);
      O.rotation.set(Math.sin(t * 1.5 - u * .45) * .3, Math.sin(t * .9 - u * .3) * .35 - .25, Math.sin(t * 1.2 - u * .5) * .2); O.scale.setScalar(k * (1.05 - u * .022)); O.updateMatrix(); ch.setMatrixAt(i, O.matrix); }
    ch.instanceMatrix.needsUpdate = true;
    const pos = kites.ribbons.geometry.attributes.position, S = kites.SEG;
    kites.tails.forEach((r, ti) => {
      rp.set(r.o[0], r.o[1], 0).applyMatrix4(r.k.m.matrix);
      for (let i = 0; i <= S; i++) { const u = i / S, len = (r.n === 2 && r.k.tails.length === 3 ? 7 : 11) * r.k.s * k;
        const x = rp.x + Math.sin(t * 2.2 - u * 7 + r.ph) * u * 1.5 + u * len * .35, y = rp.y - u * len * .8 + Math.sin(t * 1.7 - u * 5 + r.ph) * u * .9, z = rp.z - u * len * .25 + Math.cos(t * 1.9 - u * 6 + r.ph) * u * 1.1, w = .36 * r.k.s * (1 - u * .7) * (Math.cos(t * 2 - u * 9 + r.ph) * .35 + .65);
        pos.setXYZ((ti * (S + 1) + i) * 2, x - w, y, z); pos.setXYZ((ti * (S + 1) + i) * 2 + 1, x + w, y, z); } });
    pos.needsUpdate = true;
    const lp = kites.lines.geometry.attributes.position, N = kites.NL; let n = 0;
    for (const c of kites.list) { const sag = c.anchor.distanceTo(c.p) * .12, at = (u, out) => out.lerpVectors(c.anchor, c.p, u).setY(lerp(c.anchor.y, c.p.y - 1, u) - Math.sin(u * Math.PI) * sag);
      for (let i = 0; i < N; i++) { at(i / N, q0); at((i + 1) / N, q1); lp.setXYZ(n++, q0.x, q0.y, q0.z); lp.setXYZ(n++, q1.x, q1.y, q1.z); } }
    lp.needsUpdate = true;
  }

  // ================================================================ 5 · chains of lights, far traffic, and the other sets' visitors
  const LU = { uT: { value: 0 }, uBeat: { value: 0 }, uA: { value: 1 }, uPx: { value: 800 } };
  const lightMat = new THREE.ShaderMaterial({ uniforms: LU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aCol; attribute vec2 aL; uniform float uBeat, uA, uPx; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
        float w = .5 + .5*cos(6.2832*(aL.y - uBeat/8.)); vC = aCol * (.45 + .55*w*w) * uA;                    // a slow wave runs along the chain
        gl_PointSize = clamp(aL.x*uPx / -mv.z, 1.6, 40.); }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5)*2.; gl_FragColor = vec4(vC, smoothstep(1., .0, d) + smoothstep(.45, .2, d)*.6); }` });
  const lights = list => {                        // [x, y, z, colour, size, phase]
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(l => l.slice(0, 3)), 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(list.flatMap(l => C(l[3]).toArray()), 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(list.flatMap(l => [l[4], l[5]]), 2));
    const p = new THREE.Points(g, lightMat); p.frustumCulled = false; return p; };
  const chain = (a, b, n, sag, col, size = .55) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag, lerp(a[2], b[2], u), col[i % col.length], size, u * 2]; });
  const WARM = [0xffd27a, 0xff9a4a, 0xfff0c0], PARTY = [0xff5fa2, 0xffd23f, 0x3ddbd9, 0x8cff66];
  const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d), cylG = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
  const vmat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .55, envMapIntensity: 1.3, side: THREE.DoubleSide, ...o });

  // freighters far out on fixed lanes, and a quick fighter now and then
  const traffic = { g: new THREE.Group(), ships: [] };
  function buildTraffic() {
    const rust = tx('rust_steel_color', [1, 1], true);
    const freighter = long => { const P = [], col = [0xc8603a, 0x3a7a8c, 0xd8b04a, 0x7a8a5a, 0x8c4a6a];
      P.push([cylG(2.2, 2.2, long, 10), M4(0, 0, 0, 0, 0, Math.PI / 2), 0x6a7080], [boxG(5, 3.4, 4.6), M4(long / 2 + 1.6, .6, 0), 0x9aa2b2], [cylG(0, 2.4, 4, 10), M4(long / 2 + 5.8, 0, 0, 0, 0, -Math.PI / 2), 0x9aa2b2], [boxG(2.6, 1.6, 3), M4(long / 2 + 1, 3, 0), 0xb8c0d0]);
      for (let i = 0; i < Math.floor(long / 3.4); i++) for (const [y, z] of [[2.4, 0], [-.2, 2.8], [-.2, -2.8], [-2.6, 0]]) if ((i * 7 + y * 3 + z) % 5 > -2) P.push([boxG(3, 2.2, 2.4), M4(-long / 2 + 2 + i * 3.4, y, z), col[(i * 3 + Math.round(y + z) + 10) % 5]]);
      for (const [y, z] of [[1.6, 1.6], [1.6, -1.6], [-1.6, 0]]) P.push([cylG(1.5, 1.1, 3.4, 14), M4(-long / 2 - 1.4, y, z, 0, 0, Math.PI / 2), 0x4a4650]);
      P.push([boxG(.3, 6, .3), M4(long / 2, 4.5, 0), 0x9aa2b2], [boxG(6, .15, 7), M4(-long / 2 + 1, 0, 0), 0x5a5e6a]);
      const g = new THREE.Group(); g.add(new THREE.Mesh(merge(P), vmat({ map: rust, emissive: 0x101018 })));
      const L = [...chain([-long / 2, 4, 0], [long / 2, 6, 0], 18, 1.2, WARM, 1.5), ...chain([-long / 2, -4, 0], [long / 2, -4, 0], 14, .6, [0x9fe8ff], 1.1)];
      for (const [y, z] of [[1.6, 1.6], [1.6, -1.6], [-1.6, 0]]) L.push([-long / 2 - 3.4, y, z, 0x63c8ff, 4.5, 0]);
      g.add(lights(L)); return g; };
    for (const [long, r, y, v, ph, s] of [[20, 250, 62, .016, 2.6, 1.15], [28, 340, 98, -.010, 4.3, 1.25], [14, 215, 34, .020, 5.9, .9]]) {
      const g = freighter(long); g.scale.setScalar(s); traffic.g.add(g); traffic.ships.push({ g, r, y, v, ph, long }); }
    // the fighter: a dart with two glowing engines
    const j = []; j.push([cylG(0, .8, 6, 10), M4(2, 0, 0, 0, 0, -Math.PI / 2), 0xd8dce8], [cylG(.8, .6, 3, 10), M4(-2.5, 0, 0, 0, 0, Math.PI / 2), 0xd8dce8], [new THREE.SphereGeometry(.6, 14, 10), M4(.8, .55, 0, 0, 0, 0, 1.8, .7, .9), 0x3ddbd9]);
    for (const z of [-1, 1]) j.push([boxG(2.6, .14, 3), M4(-2.2, -.1, z * 2, 0, z * .55, z * .1), 0xe2462f], [cylG(.45, .45, 2.6, 10), M4(-3, -.1, z * 1.2, 0, 0, Math.PI / 2), 0x4a5068], [boxG(1.2, 1.4, .12), M4(-3.4, .7, z * .6, z * .3, 0, -.4), 0xe2462f]);
    traffic.jet = new THREE.Group(); traffic.jet.add(new THREE.Mesh(merge(j), vmat()), lights([[-4.6, -.1, 1.2, 0x7fdcff, 3.2, 0], [-4.6, -.1, -1.2, 0x7fdcff, 3.2, 0], ...chain([-5, 0, 0], [-19, 0, 0], 26, 0, [0x3a8fd0], 1.1).map((l, i) => { l[4] *= 1 - i / 30; return l; })]));
    traffic.jet.visible = false; traffic.g.name = 'himmel-verkehr'; traffic.g.add(traffic.jet); root.add(traffic.g);
    { const prof = [[0, -2.2], [2.4, -1.9], [8.6, -.3], [8.6, .3], [4.2, 1.7], [3.8, 3], [2.4, 4], [0, 4.4]].map(q => new THREE.Vector2(...q)), d = traffic.disc = new THREE.Group();
      d.add(new THREE.Mesh(merge([[new THREE.LatheGeometry(prof, 28), null, 0x8c6a48], [new THREE.TorusGeometry(8.5, .25, 6, 28), M4(0, 0, 0, Math.PI / 2, 0, 0), 0x4f7a6a], [new THREE.TorusGeometry(3.9, .25, 6, 20), M4(0, 2, 0, Math.PI / 2, 0, 0), 0xc79a4a]]), vmat({ emissive: 0x1c140c })),
        lights(Array.from({ length: 20 }, (_, i) => [Math.cos(i / 20 * TAU) * 8.9, 0, Math.sin(i / 20 * TAU) * 8.9, i % 2 ? 0xffa13a : 0x58e0b0, 1.3, i / 20 * 3]))); traffic.g.add(d); }
    // the ordered models, far away as light copies (nose +Z, turned to +X); the lights sit on the hull they really have
    model('cargo', 30, async g => { const geo = (await lowPoly(g)).rotateY(Math.PI / 2), p = geo.attributes.position, mat = vmat({ metalness: .3, emissive: 0x0c0c12 }); geo.computeBoundingBox(); const bb = geo.boundingBox;
      const hull = (x, side) => { let y = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < 1.2 && Math.abs(p.getZ(i)) < 2.5) y = side > 0 ? Math.max(y, p.getY(i)) : Math.min(y, p.getY(i)); return y + side * .25; };
      const row = (n, side, col, size) => Array.from({ length: n }, (_, i) => { const x = lerp(bb.min.x + 3, bb.max.x - 3, i / (n - 1)); return [x, hull(x, side), 0, col[i % col.length], size, i * .5]; });
      const L = [...row(16, 1, WARM, 1.2), ...row(12, -1, [0x9fe8ff], .9), ...[-4.5, -1.5, 1.5, 4.5].map(z => [bb.min.x - .4, 0, z, 0x63c8ff, 3, 0])];
      for (const sh of traffic.ships) { const sub = new THREE.Group(); sub.add(new THREE.Mesh(geo, mat), lights(L)); sub.scale.setScalar((sh.long + 10) / 30); sub.position.x = 2.5; for (const c of sh.g.children) c.visible = false; sh.g.add(sub); } });
    model('jet', 9, async g => { const geo = (await lowPoly(g)).rotateY(Math.PI / 2); traffic.jet.children[0].visible = false; traffic.jet.add(new THREE.Mesh(geo, vmat({ metalness: .3, emissive: 0x101014 }))); });
  }
  function flyTraffic(t, night, dusk) {
    const set = setName(), many = set === 'maschinen' || set === 'club';
    traffic.ships.forEach((s, i) => { s.g.visible = i < (many || night > .5 ? 3 : 2); const a = s.ph + t * s.v; s.g.position.set(Math.cos(a) * s.r, s.y + Math.sin(t * .1 + i) * 3, Math.sin(a) * s.r);
      s.g.rotation.y = -a + (s.v > 0 ? -Math.PI / 2 : Math.PI / 2); });
    const D = traffic.disc;                                  // the old saucer on a wide slow round, tilting and turning
    if (D) D.visible = set !== 'flut' && set !== 'club';
    if (D) { const a = 3.9 + t * .024; D.position.set(Math.cos(a) * 190, 58 + Math.sin(t * .21) * 6, Math.sin(a) * 190); D.rotation.set(.16 + Math.sin(t * .4) * .06, t * .3, Math.sin(t * .31) * .1); }
    const u = (t % 97) / 7, J = traffic.jet; J.visible = u < 1;
    if (J.visible) { const side = Math.floor(t / 97) % 2 ? 1 : -1; J.position.set(side * (-320 + 640 * u), 66 + Math.sin(u * 3) * 14, -170 + u * 40); J.rotation.set(Math.sin(u * 6) * .5, side > 0 ? -.06 : Math.PI + .06, .05); J.scale.setScalar(1.3); }
  }

  // maschinen: a riveted airship with a gondola, turning propellers and lantern chains
  const ships = {};
  function buildAirship() {
    const u = { g: new THREE.Group(), body: new THREE.Group() }; u.g.visible = false; u.g.add(u.body); root.add(u.g);
    const cloth = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#b5894f'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#a5522e' : '#c49a5c'; g.fillRect(i * w / 16, 0, w / 16, h); g.fillStyle = 'rgba(50,26,12,.75)'; g.fillRect(i * w / 16, 0, 5, h); g.fillStyle = 'rgba(255,235,190,.4)'; g.fillRect(i * w / 16 + 5, 0, 2, h);
        for (let y = 8; y < h; y += 16) { g.fillStyle = '#e8c890'; g.fillRect(i * w / 16 + 10, y, 3, 3); } }
      for (const y of [.18, .5, .82]) { g.fillStyle = '#3f5a58'; g.fillRect(0, y * h - 9, w, 18); g.fillStyle = '#e8b85a'; for (let x = 6; x < w; x += 24) g.fillRect(x, y * h - 3, 6, 6); }
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(40,20,8,${rnd(.04, .18)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(3, 30), rnd(2, 16)); } });
    const hullPts = Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI; return new THREE.Vector2(Math.max(.01, Math.pow(Math.sin(a), .72) * 5.2), -Math.cos(a) * 13); });
    u.body.add(new THREE.Mesh(new THREE.LatheGeometry(hullPts, 48).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cloth, roughness: .62, metalness: .25, emissive: 0xffffff, emissiveMap: cloth, emissiveIntensity: .1 })));
    const P = [], brass = 0xc9973f, iron = 0x3a3430, wood = 0x6b4426;
    for (const x of [-8, -3, 3, 8]) { const r = Math.pow(Math.sin(Math.acos(-x / 13)), .72) * 5.2; P.push([new THREE.TorusGeometry(r + .05, .13, 8, 48), M4(x, 0, 0, 0, Math.PI / 2, 0), brass]); }
    for (const a of [0, 1, 2, 3]) P.push([boxG(4.4, 4, .18), M4(-10.8, Math.cos(a * Math.PI / 2) * 3.6, Math.sin(a * Math.PI / 2) * 3.6, a * Math.PI / 2, 0, 0).multiply(M4(0, 0, 0, 0, 0, .12)), 0x8c3a24]);
    P.push([cylG(.01, .6, 2.4, 10), M4(14, 0, 0, 0, 0, -Math.PI / 2), brass], [boxG(10, .5, 3.4), M4(0, -8.6, 0), wood], [boxG(9, 1.3, 3.2), M4(0, -7.8, 0), wood], [boxG(5, 1.6, 2.6), M4(-1, -6.4, 0), 0x8c3a24], [boxG(5.6, .3, 3), M4(-1, -5.5, 0), brass]);
    for (let i = 0; i < 6; i++) for (const z of [-1.33, 1.33]) P.push([new THREE.CircleGeometry(.33, 14), M4(-2.9 + i * .76, -6.4, z, 0, z < 0 ? Math.PI : 0, 0), 0xffd890]);
    for (const x of [-4.4, -1.5, 1.5, 4.4]) for (const z of [-1.5, 1.5]) P.push([tube([[x, -7.2, z], [x * 1.05, -4.5, z * 1.7]], .06, 4, 5), null, iron]);
    for (let x = -4.8; x <= 4.8; x += .8) for (const z of [-1.55, 1.55]) P.push([cylG(.04, .04, .8, 6), M4(x, -6.8, z), brass]);
    for (const z of [-1.55, 1.55]) P.push([boxG(9.6, .09, .09), M4(0, -6.4, z), brass]);
    for (const z of [-3, 3]) P.push([tube([[-3, -7.8, z * .5], [-3.4, -7.6, z]], .16, 4, 8), null, iron], [cylG(.45, .3, 1.6, 12), M4(-3.6, -7.6, z, 0, 0, Math.PI / 2), brass]);
    u.body.add(new THREE.Mesh(merge(P), vmat({ emissive: 0x140a04 })));
    u.props = [-3, 3].map(z => { const B = []; for (let i = 0; i < 4; i++) B.push([boxG(.1, 1.7, .34), M4(0, 0, 0, i * Math.PI / 2, 0, 0).multiply(M4(0, .95, 0, 0, .5, 0)), 0xd8b46a]);
      const m = new THREE.Mesh(merge(B), vmat()); m.position.set(-4.6, -7.6, z); u.body.add(m); return m; });
    u.body.add(lights([...chain([13, 0, 0], [0, -8.4, 1.9], 22, .6, WARM, .7), ...chain([0, -8.4, 1.9], [-12, -2, 0], 22, .6, WARM, .7), ...chain([-12, 5.2, 0], [13, 0, 0], 34, -5, WARM, .6), ...chain([-5, -8.9, 1.75], [5, -8.9, 1.75], 14, .5, WARM, .5)]));
    u.crew = [alien(0x8fe36b, 0x8c5a2a), alien(0xffb0d0, 0x3a6a70, { phones: true })];
    u.crew.forEach((a, i) => { a.g.position.set(i ? 2.6 : 4.1, -7.15, i ? .3 : .9); a.g.scale.setScalar(.85); u.body.add(a.g); });
    model('airship', 28, async g => {
      g.rotation.y = Math.PI / 2; g.position.y = -2; g.updateMatrixWorld(true); glimmer(g, .4);
      const ray = new THREE.Raycaster(), down = V(0, -1, 0), top = async (x, y, z) => { await slice(); ray.set(V(x, y, z), down); return ray.intersectObject(g, true)[0]; };
      const feet = [];                                                        // free deck under the envelope
      for (const x of [-2.5, -4.5, -.5, -6.5, 1.5, -8.5]) { if (feet.length > 1) break; const z = feet.length ? -.8 : .8, h = await top(x, -3.5, z); if (h && h.face.normal.y > .7 && h.point.y > -11) feet.push(h.point); }
      const back = [];
      for (let x = -9; x <= 9.1; x += 2) { const h = await top(x, 40, 0); if (h) back.push([x, h.point.y + .25, 0, WARM[back.length % 3], 1.2, back.length * .2]); }
      for (const c of u.body.children) if (c.isMesh || c.isPoints) c.visible = false; u.props.forEach(p => p.visible = false);
      u.crew.forEach((a, i) => { a.g.visible = !!feet[i]; if (feet[i]) a.g.position.copy(feet[i]); });
      u.body.add(g, lights(back)); });
    ships.air = u;
  }
  // a brass diving helmet for the pilot: a clear bowl, a collar with bolts, an air hose down the back
  function helmet() {
    const g = new THREE.Group(), y = 2.62, R = 1.3;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 24), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: .2, roughness: .05, metalness: .6, envMapIntensity: 2.5, depthWrite: false }));
    bowl.position.set(0, y, .1);
    const P = [[new THREE.TorusGeometry(.82, .2, 10, 32), M4(0, 1.62, .05, Math.PI / 2, 0, 0), 0xc89a50], [new THREE.TorusGeometry(R * .62, .07, 8, 32), M4(0, y, R * .8 + .08), 0xc89a50],
      [new THREE.TorusGeometry(R, .045, 6, 40, Math.PI), M4(0, y, .1, 0, Math.PI / 2, 0), 0xc89a50], [cylG(.22, .26, .25, 12), M4(0, y + R, .1), 0xc89a50],
      [tube([[0, y + R + .1, .1], [0, y + R + .5, -.6], [0, y, -R - .7], [0, 1.2, -.7]], .09, 20, 8), null, 0x2a2420]];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.push([new THREE.SphereGeometry(.09, 8, 6), M4(Math.cos(a) * 1.0, 1.66, .05 + Math.sin(a) * 1.0), 0xf2d28a]); }
    g.add(new THREE.Mesh(merge(P), vmat({ metalness: .8, roughness: .35 })), bowl); return g;
  }
  // flut: glass jellyfish saucers, one with a pilot
  function buildJellies() {
    const u = { g: new THREE.Group(), list: [] }; u.g.visible = false; root.add(u.g); const JU = u.U = { uT: { value: 0 }, uBeat: { value: 0 } };
    const glass = col => new THREE.ShaderMaterial({ uniforms: { ...JU, uC: { value: C(col) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform float uT, uBeat; varying vec3 vN, vE, vP; void main(){ vec3 p = position; float sq = .06*cos(uBeat*1.5708); float rim = smoothstep(2.5, 0., p.y); p.xz *= 1. + sq*rim; p.y *= 1. - sq*.6;
          vec4 mv = modelViewMatrix*vec4(p,1.); vN = normalize(normalMatrix*normal); vE = -mv.xyz; vP = position; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uC; uniform float uT; varying vec3 vN, vE, vP; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vE))), 2.); float a = atan(vP.z, vP.x);
          float rib = pow(.5 + .5*cos(a*16.), 14.) * smoothstep(5., 1., vP.y); float edge = exp(-pow((vP.y - .15)*3., 2.));
          vec3 c = uC*(.35 + f*1.1 + rib*.7 + edge*.9) + vec3(.6,.9,1.)*pow(f, 3.)*.7; gl_FragColor = vec4(c, clamp(.13 + f*.6 + rib*.3 + edge*.5, 0., .92)); }` });
    const tentMat = col => new THREE.ShaderMaterial({ uniforms: { ...JU, uC: { value: C(col) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT; varying float vY; void main(){ vec3 p = position; vY = clamp(-p.y/13., 0., 1.); p.x += sin(uT*1.4 + p.y*.6 + position.z*2.)*vY*1.6; p.z += cos(uT*1.1 + p.y*.5 + position.x*2.)*vY*1.6; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform vec3 uC; uniform float uT; varying float vY; void main(){ float bead = .6 + .4*pow(.5 + .5*sin(vY*46. - uT*2.), 6.); gl_FragColor = vec4(uC*bead, (1. - vY)*.75); }` });
    const bell = new THREE.LatheGeometry([[0, 4.6], [1.6, 4.45], [3.1, 3.8], [4.3, 2.6], [5, 1.2], [5.25, .2], [4.9, -.15], [4.5, .25], [3.6, .7], [0, 1.1]].map(p => new THREE.Vector2(...p)), 56);
    for (const [col, s, x, y, z] of [[0x3ad6e8, 1.35, 0, 0, 0], [0xc07aff, .75, -15, 7, -9]]) {
      const g = new THREE.Group(), T = [];
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 4.4 : 2.2, L = rnd(8, 13); T.push([strip([[Math.cos(a) * r, .3, Math.sin(a) * r], [Math.cos(a) * r * .9, -L * .33, Math.sin(a) * r * .9], [Math.cos(a) * r * 1.15, -L * .66, Math.sin(a) * r * 1.15], [Math.cos(a) * r * .8, -L, Math.sin(a) * r * .8]], u2 => (i % 2 ? .28 : .6) * (1 - u2 * .85), [-Math.sin(a), 0, Math.cos(a)], 20), null]); }
      const tent = new THREE.Mesh(merge(T), tentMat(col)), dome = new THREE.Mesh(bell, glass(col)); tent.frustumCulled = false; g.add(tent, dome);
      const L = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU; return [Math.cos(a) * 5.15, .15, Math.sin(a) * 5.15, i % 2 ? col : 0xffffff, .75, i / 13]; }); L.push([0, 2.4, 0, col, 5, 0]);
      g.add(lights(L)); g.scale.setScalar(s); u.g.add(g); u.list.push({ g, x, y, z, s });
    }
    u.pilot = alien(0x8ff0d8, 0x2a6fd0); u.pilot.g.position.set(0, 1.0, 0); u.pilot.g.scale.setScalar(.95); u.list[0].g.add(u.pilot.g);
    u.pilot.g.add(helmet());
    const seat = new THREE.Mesh(merge([[cylG(2.4, 1.8, .35, 30), M4(0, .9, 0), 0x2a5a80], [new THREE.TorusGeometry(2.4, .12, 8, 40), M4(0, 1.08, 0, Math.PI / 2, 0, 0), 0xf2c14e]]), vmat()); u.list[0].g.add(seat);
    model('ufo3', 13, (g, s) => { const big = u.list[0].g; big.children[1].visible = seat.visible = false; g.position.y = 1.5; big.add(g);
      g.updateMatrixWorld(true); u.pilot.g.position.set(0, 1.5 + s.y / 2 - .12, 0); u.stands = true; });
    ships.jelly = u;
  }
  // club: a flying boombox with a dancer on the handle
  function buildBoombox() {
    const u = { g: new THREE.Group(), body: new THREE.Group() }; u.g.visible = false; u.g.add(u.body); root.add(u.g);
    const P = [], chrome = 0xd8dce8, dk = 0x17171f, red = 0xc2305a;
    P.push([boxG(20, 9.6, 4.6), M4(), red], [boxG(19.2, 8.8, .3), M4(0, 0, 2.36), 0x8a8fa4], [boxG(20.4, .5, 5), M4(0, 4.9, 0), chrome], [boxG(20.4, .5, 5), M4(0, -4.9, 0), chrome]);
    for (const x of [-6, 6]) { P.push([new THREE.TorusGeometry(3.5, .34, 12, 48), M4(x, -.5, 2.6), chrome], [new THREE.CircleGeometry(3.4, 48), M4(x, -.5, 2.54), dk], [new THREE.TorusGeometry(2.1, .14, 8, 40), M4(x, -.5, 2.6), 0x3a3a4c]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.push([new THREE.SphereGeometry(.17, 8, 6), M4(x + Math.cos(a) * 3.5, -.5 + Math.sin(a) * 3.5, 2.92), dk]); } }
    P.push([boxG(4.2, 2.8, .3), M4(0, -1.4, 2.6), dk], [boxG(3.6, 1.6, .1), M4(0, -1.2, 2.77), 0xf2d9a0], [boxG(4.4, 1.2, .2), M4(0, 2.3, 2.6), 0x0c2a30]);
    for (const x of [-.9, .9]) P.push([new THREE.TorusGeometry(.4, .12, 8, 20), M4(x, -1.2, 2.85), dk]);
    for (let i = 0; i < 5; i++) P.push([boxG(.6, .4, .5), M4(-1.6 + i * .8, -3.6, 2.6), chrome]);
    for (const x of [-8, -6.4, 6.4, 8]) P.push([cylG(.55, .55, .7, 20), M4(x, 3.6, 2.6, Math.PI / 2, 0, 0), chrome]);
    P.push([tube([[-7.5, 4.9, 0], [-7.3, 7.4, 0], [-6, 8, 0], [6, 8, 0], [7.3, 7.4, 0], [7.5, 4.9, 0]], .42, 40, 10), null, chrome], [tube([[9, 4.9, -1], [13.5, 12.5, -1]], u2 => .14 - .09 * u2, 6, 8), null, chrome]);
    for (const x of [-7, 7]) P.push([cylG(1.5, .9, 2.2, 20), M4(x, -6.2, 0), 0x4a4e62], [new THREE.TorusGeometry(1.0, .2, 8, 24), M4(x, -7.3, 0, Math.PI / 2, 0, 0), 0x66e0ff]);
    u.body.add(new THREE.Mesh(merge(P), vmat({ emissive: 0x14060c, metalness: .65, roughness: .34 })));
    u.cones = [-6, 6].map(x => { const m = new THREE.Mesh(merge([[new THREE.ConeGeometry(2.0, 1.0, 40, 1, true), M4(0, 0, 0, -Math.PI / 2, 0, 0), 0x2b2b3a], [new THREE.SphereGeometry(.65, 20, 12), M4(0, 0, .15, 0, 0, 0, 1, 1, .6), 0xe8b23a]]), vmat({ emissive: 0x08060a })); m.position.set(x, -.5, 3.05); u.body.add(m); return m; });
    const L = [...chain([-10, 5.2, 2.6], [10, 5.2, 2.6], 30, 0, PARTY, .65), ...chain([-10, -5.2, 2.6], [10, -5.2, 2.6], 30, 0, PARTY, .65), ...chain([-10, -5, 2.6], [-10, 5, 2.6], 14, 0, PARTY, .65), ...chain([10, -5, 2.6], [10, 5, 2.6], 14, 0, PARTY, .65),
      ...chain([-13, -2, 0], [-10, 5, 0], 12, 1, WARM, .5), [13.5, 12.5, -1, 0xff5fa2, 2.2, 0], [-7, -7.6, 0, 0x66e0ff, 5, 0], [7, -7.6, 0, 0x66e0ff, 5, 0]];
    for (let i = 0; i < 12; i++) L.push([-1.9 + i * .35, 2.3, 2.75, i < 8 ? 0x66ff99 : 0xffaa33, .4, i / 12]);
    u.body.add(lights(L));
    u.crew = [alien(0xd58bff, 0xffc93c, { phones: true }), alien(0x8fe36b, 0xff5d8a)];
    u.crew.forEach((a, i) => { a.g.position.set(i ? 3.2 : -2.6, 8.35, 0); a.g.scale.setScalar(1.15); u.body.add(a.g); });
    model('boom', 26, async (g, s) => {
      g.updateMatrixWorld(true); glimmer(g, .4);
      const ray = new THREE.Raycaster(), front = s.z / 2 - 1.2, feet = [];
      for (const x of [-.2 * s.x, .24 * s.x]) { await slice(); ray.set(V(x, 40, front), V(0, -1, 0)); feet.push(ray.intersectObject(g, true)[0]?.point); }
      for (const c of u.body.children) if (c.isMesh || c.isPoints) c.visible = false;
      u.crew.forEach((a, i) => { a.g.visible = !!feet[i]; if (feet[i]) a.g.position.copy(feet[i]); });
      u.body.add(g, lights([...chain([-s.x * .36, s.y * .29, s.z / 2 + .15], [s.x * .36, s.y * .29, s.z / 2 + .15], 14, 0, PARTY, .6), [-s.x * .2, 0, -s.z / 2 - .4, 0x66e0ff, 5.5, 0], [s.x * .2, 0, -s.z / 2 - .4, 0x66e0ff, 5.5, 0]])); });
    ships.boom = u;
  }
  // arrive, stay, leave
  function glide(out, age, dur, from, hover, to, t) {
    const inn = ease(clamp(age / 11, 0, 1)), o = ease(clamp((age - (dur - 10)) / 10, 0, 1));
    out.copy(from).lerp(hover, inn); out.y += Math.sin(t * .55) * .8 * inn; out.x += Math.sin(t * .17) * 4 * inn * (1 - o); return out.lerp(to, o * o);
  }
  const AIR = [V(-230, 70, -120), V(-14, 39, -30), V(240, 85, -90)], JEL = [V(-90, -30, -170), V(-10, 33, -16), V(60, 150, -150)], BOOM = [V(240, 80, -170), V(4, 36, -26), V(-250, 90, -120)];

  // ================================================================ the programme: one big appearance at a time
  const SHOWS = {};                                        // name -> { dur, g(), start?(), fly(age, …), pos(out), h }
  const MIX = { dachgarten: ['drache', 'ufo'], trommeln: ['drache', 'uralt'], maschinen: ['luftschiff', 'drache'], flut: ['qualle'], club: ['boombox'], orbit: ['ufo', 'uralt'], '': ['drache', 'ufo'] };   // orbit: no dragon in space (owner)
  let ufos = {}, cur = null, count = 0, turn = 0, quietSince = 0, now = 0, forced = Q.get('wesen') || '', ready = false;
  const W = window.WESEN = { auftritt: null, zeig(name) { if (!ready || !SHOWS[name]) return false; stop(); const s = SHOWS[name]; cur = s; s.group().visible = true;
      W.auftritt = { name, pos: V(), head: V(), h: s.h, age: 0, id: ++count, dur: s.dur }; s.start?.(); return true; } };
  function stop() { if (!cur) return; cur.group().visible = false; cur = null; W.auftritt = null; quietSince = now; }
  const free = () => !cur && !window.HIMMEL?.whale.on && !((window.HIMMEL?.whale.in ?? 999) < 50) && !window.ZWISCHEN?.voll;
  function next() { const list = MIX[setName()] || MIX['']; if (!list.length) return; if (W.zeig(list[turn % list.length])) turn++; }
  SHOWS.drache = { dur: DRAGON_TIME, h: 16, group: () => dragon.g };
  SHOWS.ufo = { dur: 44, h: 20, group: () => ufos.bunt.g };
  SHOWS.uralt = { dur: 44, h: 20, group: () => ufos.alt.g };
  SHOWS.luftschiff = { dur: 48, h: 22, group: () => ships.air.g };
  SHOWS.qualle = { dur: 46, h: 22, group: () => ships.jelly.g };
  SHOWS.boombox = { dur: 44, h: 22, group: () => ships.boom.g };
  function flyShip(a, beat, t) {
    if (cur === SHOWS.luftschiff) { const u = ships.air; glide(u.body.position, a.age, cur.dur, ...AIR, t); u.body.rotation.set(Math.sin(t * .31) * .03, -.3, Math.sin(t * .23) * .025); u.body.scale.setScalar(1.05);
      u.props.forEach(p => p.rotation.x = t * 7); u.crew.forEach((c, i) => dance(c, beat / 2 + i * .5)); a.pos.copy(u.body.position).y -= 3; }
    else if (cur === SHOWS.qualle) { const u = ships.jelly; glide(a.pos, a.age, cur.dur, ...JEL, t); u.U.uT.value = t; u.U.uBeat.value = beat;
      u.list.forEach((j, i) => { j.g.position.set(a.pos.x + j.x, a.pos.y + j.y + Math.sin(beat * Math.PI / 4 + i * 2) * 1.2, a.pos.z + j.z); j.g.rotation.set(.1 + Math.sin(t * .4 + i) * .08, t * .12, Math.sin(t * .33 + i * 2) * .1); });
      u.stands ? dance(u.pilot, beat / 2) : sit(u.pilot, beat, t); }
    else { const u = ships.boom; glide(u.body.position, a.age, cur.dur, ...BOOM, t); u.body.rotation.set(.06, Math.sin(t * .2) * .22, Math.sin(beat * Math.PI / 8) * .06);
      u.cones.forEach(c => c.scale.setScalar(1 + .1 * dipAt(beat))); u.crew.forEach((c, i) => dance(c, beat + i * .5)); a.pos.copy(u.body.position).y += 2; }
    a.head.copy(a.pos);
  }
  STREAM.on('break', () => { if (ready && free() && now - quietSince > 35) next(); });
  STREAM.on('takt', bar => { if (ready && !forced && free() && bar % 4 === 1 && now - quietSince > 90) next(); });
  STREAM.on('drop', () => { if (cur === SHOWS.drache) { dragon.dropAt = now; dragon.fireAt = now + 1.1; } });   // eyes wide, then narrowed, then the fire

  // ---------------------------------------------------------------- every frame
  // ================================================================ 7 · the deep: far out under water, a small yellow submarine, a sunken ship, now and then an anglerfish
  const deep = { g: new THREE.Group() };
  function buildDeep() {
    const D = deep; D.g.name = 'himmel-tiefe'; D.g.visible = false; root.add(D.g);
    // the submarine, nose to +x, about 15 long
    const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h), Y = 0xf4c21c, B = 0xc89a50, dk = 0x2a2a30;
    const S = [[ball(3), M4(0, 0, 0, 0, 0, 0, 2.3, 1, 1), Y], [cylG(1.3, 1.7, 2.2, 20), M4(.6, 3.4, 0), Y], [new THREE.TorusGeometry(1.32, .14, 8, 24), M4(.6, 4.5, 0, Math.PI / 2, 0, 0), B],
      [cylG(.18, .18, 2.2, 8), M4(.2, 5.5, 0), B], [cylG(.18, .18, 1, 8), M4(.6, 6.5, 0, 0, 0, Math.PI / 2), B],
      [boxG(1.8, 3.4, .25), M4(-6.4, 1, 0, 0, 0, .25), Y], [boxG(1.6, .25, 5.2), M4(-6.4, 0, 0), Y], [cylG(.5, .5, 1.2, 10), M4(-7.3, 0, 0, 0, 0, Math.PI / 2), dk],
      [new THREE.TorusGeometry(.9, .2, 8, 20), M4(6.55, -.2, 0, 0, Math.PI / 2, 0), B]];
    const glow = [];
    for (const z of [-1, 1]) for (const x of [-2.6, .2, 3]) { const zz = z * 3 * Math.sqrt(1 - (x / 6.9) ** 2);
      S.push([new THREE.TorusGeometry(.72, .16, 8, 20), M4(x, .1, zz), B]); glow.push([new THREE.CircleGeometry(.62, 18), M4(x, .1, zz + z * .04, 0, z < 0 ? Math.PI : 0, 0), 0xffe6a0]); }
    glow.push([ball(.75, 14, 10), M4(6.7, -.2, 0, 0, 0, 0, .4, 1, 1), 0xfff6d8]);
    D.sub = new THREE.Group(); D.sub.add(new THREE.Mesh(merge(S), vmat({ metalness: .35, roughness: .45, emissive: 0x3a2a00 })), new THREE.Mesh(merge(glow), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    D.screw = new THREE.Mesh(merge([0, 1, 2].map(i => [boxG(.25, 1.9, .55), M4(0, Math.cos(i * TAU / 3) * .9, Math.sin(i * TAU / 3) * .9, i * TAU / 3, 0, 0), B])), vmat()); D.screw.position.x = -8; D.sub.add(D.screw);
    const beam = new THREE.CylinderGeometry(.6, 6, 34, 24, 1, true).rotateZ(Math.PI / 2).translate(17 + 6.8, -.2, 0);
    D.beam = new THREE.Mesh(beam, new THREE.ShaderMaterial({ uniforms: { uA: { value: .2 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying float vX; varying vec3 vN, vE; void main(){ vX = (position.x - 6.8)/34.; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vE = -mv.xyz; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uA; varying float vX; varying vec3 vN, vE; void main(){ float soft = pow(abs(dot(normalize(vN), normalize(vE))), 1.5); gl_FragColor = vec4(1., .93, .65, uA * soft * (1. - vX) * (1. - vX)); }` }));
    D.sub.add(D.beam, lights([[7, -.2, 0, 0xfff0c0, 5, 0], [.6, 4.9, 0, 0xff8a3c, 1.6, 0]])); D.sub.scale.setScalar(1.15); D.g.add(D.sub);
    // the wreck: only a shape in the haze, listing, its two masts broken, a few portholes still faintly green
    const dark = new THREE.MeshBasicMaterial({ color: 0x020a12 }), hull = new THREE.Shape();
    hull.moveTo(-30, 7); hull.lineTo(-24, -4); hull.lineTo(20, -5); hull.lineTo(33, 9); hull.lineTo(20, 6.5); hull.lineTo(6, 6); hull.lineTo(3, 2.5); hull.lineTo(-2, 5); hull.lineTo(-18, 5.5); hull.closePath();
    const W = [[new THREE.ExtrudeGeometry(hull, { depth: 9, bevelEnabled: false }).translate(0, 0, -4.5), null, 0xffffff], [boxG(10, 5, 7), M4(-14, 8, 0), 0xffffff], [cylG(1.3, 1.6, 6, 10), M4(-13, 13, 0, 0, 0, -.2), 0xffffff],
      [cylG(.45, .7, 24, 6), M4(11, 17, 0, 0, 0, -.22), 0xffffff], [cylG(.3, .3, 13, 6), M4(12.5, 22, 0, 0, 0, 1.35), 0xffffff], [cylG(.45, .7, 11, 6), M4(-4, 10, 0, 0, 0, .5), 0xffffff], [cylG(.25, .25, 17, 5), M4(27, 12, 0, 0, 0, -1.05), 0xffffff]];
    D.wreck = new THREE.Group(); D.wreck.add(new THREE.Mesh(merge(W), dark), lights([-22, -17, -11, 9, 16].map((x, i) => [x, 1 + i % 2, 4.8, 0x58d8a8, 1.6, i / 5])));
    D.wreck.position.set(-135, -6, -120); D.wreck.rotation.set(.06, .55, -.17); D.wreck.scale.setScalar(1.25); D.g.add(D.wreck);
    // the anglerfish, nose to +x: a dark round body, pale teeth, one lantern on a stalk
    const F = [[ball(3, 24, 18), M4(0, 0, 0, 0, 0, 0, 1.25, 1, .8), 0x2a2438], [new THREE.ConeGeometry(1.9, 3.6, 16), M4(-4.6, 0, 0, 0, 0, -Math.PI / 2, 1, 1, .25), 0x342a48],
      [tube([[1.6, 2.6, 0], [3.2, 5.2, 0], [5.4, 5, 0], [5.9, 3.6, 0]], .14, 20, 7), null, 0x342a48], [ball(1.7, 18, 10), M4(2.6, -1.1, 0, 0, 0, -.25, 1, .42, .95), 0x120c18]];
    for (const z of [-1, 1]) { F.push([ball(.62, 14, 10), M4(2.4, 1.1, z * 1.85), 0xf4f0d8], [ball(.3, 10, 8), M4(2.75, 1.15, z * 2.3), 0x101018], [new THREE.ConeGeometry(.9, 2.4, 8), M4(-.4, -.4, z * 2.6, z * 1.1, 0, -2, 1, 1, .2), 0x342a48]); }
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .27; for (const up of [1, -1]) F.push([new THREE.ConeGeometry(.16, .75, 6), M4(2.55 + Math.cos(a) * 1.25, -1.05 + up * .34 - (up < 0 ? .5 : 0), Math.sin(a) * 1.9, up > 0 ? Math.PI : 0, 0, 0), 0xf2ead0]); }
    D.fish = new THREE.Group(); D.fish.add(new THREE.Mesh(merge(F), vmat({ metalness: .2, roughness: .6, emissive: 0x0c0a18 })), lights([[5.9, 3.4, 0, 0x9fffd8, 6, 0], [5.9, 3.4, 0, 0xffffff, 2, 0]])); D.fish.scale.setScalar(1.3); D.g.add(D.fish);
  }
  function flyDeep(t, night) {
    const D = deep, k = meer(); D.g.visible = k > .5; if (!D.g.visible) return;
    D.g.position.y = -(1 - k) * 60;
    const a = t * .021 + 3.6, r = 118;                                        // one slow round in five minutes, behind the stage and past both sides
    D.sub.position.set(Math.cos(a) * r, 34 + Math.sin(t * .11) * 5, Math.sin(a) * r); D.sub.rotation.set(0, -a - Math.PI / 2, Math.sin(t * .23) * .04); D.screw.rotation.x = t * 3;
    D.beam.material.uniforms.uA.value = .14 + .2 * night;
    const u = BLICK === 'angler' ? .5 : (t % 85) / 32; D.fish.visible = u < 1;                            // every 85 s it crosses once, far behind the left side
    D.fish.position.set(-150 + 175 * u, 17 + Math.sin(u * 9) * 2.5, -78 - 22 * u); D.fish.rotation.y = .12 + Math.sin(t * .9) * .07;
  }

  // ================================================================ 8 · club: a tower crane out of the city haze and an airliner; drum circle: fireflies
  const BLICK = new URLSearchParams(location.search).get('blick');      // ?blick=angler|flugzeug holds that passage in the middle
  const stadt = { g: new THREE.Group() }, gluehen = { g: new THREE.Group() };
  const setK = n => { const s = window.UMBAU?.sets?.[n]; return s?.fertig ? clamp(s.k, 0, 1) : 0; };
  function buildStadt() {
    const S = stadt; S.g.name = 'himmel-stadt'; S.g.visible = false; root.add(S.g);
    const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .4, emissive: 0x1a1008 }), Y = 0x8a6a1c, D = 0x20222a;
    const truss = (len, w, n, col) => { const P = []; for (const a of [-1, 1]) for (const b of [-1, 1]) P.push([boxG(len, .35, .35), M4(len / 2, a * w / 2, b * w / 2), col]);
      for (let i = 0; i < n; i++) { const x = (i + .5) * len / n, d = len / n, l = Math.hypot(d, w), r = Math.atan2(w, d) * (i % 2 ? 1 : -1); for (const b of [-1, 1]) P.push([boxG(l, .2, .2), M4(x, 0, b * w / 2, 0, 0, r), col]); P.push([boxG(.2, .2, w), M4(x, -w / 2, 0), col]); }
      return merge(P); };
    const mast = new THREE.Mesh(truss(130, 3, 36, Y), steel); mast.rotation.z = Math.PI / 2; mast.position.y = -70; S.g.add(mast);
    const top = S.top = new THREE.Group(); top.position.y = 60; S.g.add(top);
    const jib = new THREE.Mesh(truss(48, 2, 20, Y), steel); jib.position.y = 2;
    const back = new THREE.Mesh(merge([[boxG(16, 1.6, 2.4), M4(-8, 1.6, 0), Y], [boxG(5, 3.4, 3), M4(-14, -.2, 0), D], [boxG(3, 3, 3), M4(1.5, -.4, 1.2), D], [boxG(.6, 11, .6), M4(0, 8, 0), Y],
      [tube([[0, 13.5, 0], [17, 8, 0], [34, 3, 0]], .12, 6, 5), null, D], [tube([[0, 13.5, 0], [-8, 8, 0], [-15, 2.5, 0]], .12, 6, 5), null, D], [boxG(.14, 26, .14), M4(34, -11.5, 0), D], [boxG(7, 1.4, 1.4), M4(34, -25, 0), 0x7a3020]]), steel);
    top.add(jib, back, lights([[1.5, -.2, 2.9, 0xffd890, 3.4, 0], [0, 14, 0, 0xff3a2a, 2.6, 0], [48, 3.2, 0, 0xff3a2a, 2.2, 0], [-16, 2, 0, 0xff3a2a, 2.2, 0]]));
    S.g.position.set(105, 0, -105);
    // the airliner: nose to +x, windows lit, lamps steady
    const W = 0x9aa2b4, P = [[new THREE.CapsuleGeometry(1.1, 13, 8, 16), M4(0, 0, 0, 0, 0, Math.PI / 2), W], [boxG(3.2, .22, 17), M4(-.6, -.2, 0), W], [boxG(1.6, .18, 6.4), M4(-6.6, .3, 0), W], [boxG(2.4, 3.2, .2), M4(-6.8, 1.9, 0, 0, 0, .45), W]];
    for (const z of [-4, 4]) P.push([cylG(.65, .55, 2.6, 12), M4(.2, -.9, z, 0, 0, Math.PI / 2), D]);
    const L = [[-.6, -.2, 8.6, 0x40ff80, 2.2, 0], [-.6, -.2, -8.6, 0xff4040, 2.2, 0], [-7.6, 3.4, 0, 0xffffff, 1.8, 0]];
    for (let i = 0; i < 12; i++) for (const z of [-1.12, 1.12]) L.push([-4.6 + i * .8, .25, z, 0xffdfa0, .55, 0]);
    S.plane = new THREE.Group(); S.plane.add(new THREE.Mesh(merge(P), steel), lights(L)); S.g.add(S.plane);
  }
  function flyStadt(t) {
    const S = stadt, k = setK('club'); S.g.visible = k > .01; if (!S.g.visible) return;
    S.g.position.y = -(1 - k) * 140; S.top.rotation.y = 2.5 + Math.sin(t * .035) * .5;
    const u = BLICK === 'flugzeug' ? .3 : (t % 70) / 55; S.plane.visible = u < 1; S.plane.position.set(-330 + 560 * u - 105, 56 + 14 * u, -110);      // one slow crossing every 70 s
    S.plane.rotation.z = .025;
  }
  const softTex = () => canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.45, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const werk = { g: new THREE.Group(), rauch: [] };
  function buildWerk() {
    const W = werk; W.g.name = 'himmel-werk'; W.g.visible = false; root.add(W.g); W.U = { uT: { value: 0 }, uHaze: { value: C(0x6a3a22) }, uDim: { value: 1 } };
    const noise = `float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1.,0.)), f.x), mix(h2(i+vec2(0.,1.)), h2(i+vec2(1.,1.)), f.x), f.y); }`;
    const vert = `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
    const plane = (y, frag, o, order) => { const m = new THREE.Mesh(new THREE.CircleGeometry(900, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: W.U, vertexShader: vert, fragmentShader: 'uniform float uT, uDim; uniform vec3 uHaze; varying vec3 vW;\n' + noise + frag, fog: false, ...o }));
      m.position.y = y; m.renderOrder = order; m.frustumCulled = false; W.g.add(m); };
    // the ground far below: blocks of dark roofs, lit windows and street lamps, two glowing furnaces per quarter
    plane(-92, `void main(){ vec2 p = vW.xz; float d = length(p - cameraPosition.xz);
        vec3 c = vec3(.035,.018,.012) * (.6 + vn(p/23.));
        vec2 cell = floor(p/6.5), f = fract(p/6.5) - .5; float h = h2(cell), town = smoothstep(.35, .7, vn(p/90.));
        c += mix(vec3(1.,.48,.12), vec3(1.,.82,.45), h2(cell+7.)) * step(1. - .42*town, h) * smoothstep(.36, .05, length(f)) * 2.8;
        vec2 s = abs(fract(p/vec2(62.,47.)) - .5); c += vec3(.9,.4,.1) * (smoothstep(.022,.0,s.x) + smoothstep(.028,.0,s.y)) * (.25 + .55*smoothstep(.55,.9,vn(p/3.)));
        c += vec3(1.,.3,.05) * pow(smoothstep(.72,.95,vn(p/34. + 11.)), 2.) * (.8 + .2*sin(uT*.5 + vn(p/34.)*9.));
        gl_FragColor = vec4(mix(c, uHaze, smoothstep(140., 620., d)), 1.); }`, {}, -6);
    for (const [y, sc, al, order] of [[-58, 120., .5, -5], [-31, 75., .36, -4]]) plane(y, `void main(){ vec2 p = vW.xz/${sc.toFixed(1)} + vec2(uT*.012, uT*.004);
        float n = vn(p) * .6 + vn(p*2.7 - uT*.02) * .28 + vn(p*7.) * .12, d = length(vW.xz - cameraPosition.xz);
        vec3 c = mix(vec3(.11,.055,.035), vec3(.52,.26,.11), smoothstep(.35,.8,n)) * uDim;
        float far = smoothstep(180., 700., d);
        gl_FragColor = vec4(mix(c, uHaze, far), max(smoothstep(.32,.75,n) * ${al.toFixed(2)}, far*.85)); }`, { transparent: true, depthWrite: false }, order);
    // chimneys out of the smog, mostly behind the stage, each with a slow plume
    const brick = new THREE.MeshBasicMaterial({ color: 0x2a1712, fog: false }), band = new THREE.MeshBasicMaterial({ color: 0x6a3a26, fog: false }), puff = softTex(), L = [];
    for (const [x, z, top, r] of [[-185, -150, 24, 5], [-160, -175, 8, 3.6], [-95, -235, 30, 5.5], [70, -260, 18, 4.6], [150, -185, 34, 5.8], [176, -160, 12, 3.8], [230, -40, 22, 5], [-240, -20, 16, 4.4], [40, 230, 14, 4.6]]) {
      const H0 = top + 92, m = new THREE.Mesh(new THREE.CylinderGeometry(r * .68, r, H0, 14), brick); m.position.set(x, top - H0 / 2, z); W.g.add(m);
      for (const dy of [1.5, 6]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r * .74, r * .74, 1.6, 14), band); b.position.set(x, top - dy, z); W.g.add(b); }
      L.push([x, top + 1, z, 0xff8a30, 6, L.length / 9]);
      for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0x8a6050, transparent: true, depthWrite: false, fog: false })); W.g.add(s); W.rauch.push({ s, x, z, top, r, ph: i / 7 + x * .013 }); }
    }
    W.g.add(lights(L));
  }
  function flyWerk(t, night) {
    const W = werk, k = setK('maschinen'); W.g.visible = k > .01; if (!W.g.visible) return;
    W.g.position.y = -(1 - k) * 160; W.U.uT.value = t; W.U.uDim.value = 1 - night * .6; const h = window.HIMMEL?.sky?.hor; if (h) W.U.uHaze.value.copy(h).multiplyScalar(.82);
    for (const p of W.rauch) { const u = (t * .028 + p.ph) % 1; p.s.position.set(p.x + u * u * 34, p.top + 3 + u * 30, p.z); p.s.scale.setScalar(p.r * (2 + u * 6)); p.s.material.opacity = Math.sin(u * Math.PI) * .7; }
  }
  function buildGluehen() {
    const N = 170, pos = new Float32Array(N * 3), ph = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = rnd(0, TAU), r = rnd(9, 31); pos.set([Math.cos(a) * r, rnd(.9, 7.5), Math.sin(a) * r], i * 3); ph[i] = rnd(0, TAU); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    gluehen.U = { uT: { value: 0 }, uK: { value: 0 }, uPx: { value: 800 } };
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: gluehen.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aPh; uniform float uT, uK, uPx; varying float vA; void main(){ vec3 p = position + vec3(sin(uT*.23 + aPh*3.)*1.8, sin(uT*.31 + aPh)*1.1, cos(uT*.19 + aPh*2.)*1.8);
          vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; vA = uK * (.55 + .45*pow(.5 + .5*sin(uT*.8 + aPh*5.), 2.)); gl_PointSize = clamp(1.0*uPx / -mv.z, 5., 30.); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5)*2.; float core = smoothstep(.34, .08, d); gl_FragColor = vec4(mix(vec3(.7,1.,.25), vec3(1.6,1.7,1.1), core), vA*(pow(max(1. - d, 0.), 1.6)*.8 + core)); }` }));
    p.frustumCulled = false; gluehen.g.add(p); gluehen.g.name = 'himmel-gluehen'; gluehen.g.visible = false; island.add(gluehen.g);
    const puff = softTex(); gluehen.nebel = [];
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + rnd(-.1, .1), r = rnd(19, 28), m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xb8c4f0, transparent: true, depthWrite: false, opacity: 0 }));
      m.scale.set(rnd(10, 17), rnd(2.6, 4.6), 1); gluehen.g.add(m); gluehen.nebel.push({ m, a, r, y: rnd(.9, 2.6), ph: rnd(0, TAU) }); }
  }
  function flyGluehen(t) {
    const k = setK('trommeln'); gluehen.g.visible = k > .01; if (!gluehen.g.visible) return;
    for (const n of gluehen.nebel) { const a = n.a + t * .006 + Math.sin(t * .05 + n.ph) * .08; n.m.position.set(Math.cos(a) * n.r, n.y + Math.sin(t * .17 + n.ph) * .35, Math.sin(a) * n.r); n.m.material.opacity = k * (.2 + .07 * Math.sin(t * .11 + n.ph)); }
    gluehen.U.uT.value = t; gluehen.U.uK.value = k; gluehen.U.uPx.value = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360));
  }

  // ================================================================ 6 · glow: lantern light on the kites, and the balloons (roof garden and drum circle)
  const GU = { uT: { value: 0 }, uBar: { value: 0 }, uA: { value: 0 }, uPx: { value: 800 } }, SUN = { value: V(0, 1, 0) }, DAY = { value: 1 }, NIGHT = { value: 0 };
  // lantern points: soft, breathing over six bars, never blinking; aFlap moves them with the wing that carries them
  const glowMat = new THREE.ShaderMaterial({ uniforms: GU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aCol; attribute vec3 aL; uniform float uT, uBar, uA, uPx; varying vec3 vC;
      void main(){ vec3 q = position; if (aL.z > 0.) q.z += sin(uT*2.1 - abs(q.x)*.75 - q.y*.3) * aL.z * q.x*q.x * .035 + .12;
        vec4 mv = modelViewMatrix*vec4(q,1.); gl_Position = projectionMatrix*mv; vC = aCol * uA * (.78 + .22*sin(6.2832*uBar/6. + aL.y));
        gl_PointSize = uA > .01 ? clamp(aL.x*uPx / -mv.z, 1.4, 34.) : 0.; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5)*2.; gl_FragColor = vec4(vC, smoothstep(1., .0, d)*.55 + smoothstep(.42, .15, d)*.55); }` });
  const glows = list => {                         // [x, y, z, colour, size, phase, flap]
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(l => l.slice(0, 3)), 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(list.flatMap(l => C(l[3]).toArray()), 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(list.flatMap(l => [l[4], l[5], l[6] || 0]), 3));
    const p = new THREE.Points(g, glowMat); p.frustumCulled = false; return p; };
  function buildKiteGlow() {
    const along = (a, b, n, col, flap) => Array.from({ length: n }, (_, i) => { const u = (i + .5) / n; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2] || 0, b[2] || 0, u) + .15, col[i % col.length], .75, i * .5, flap]; });
    const [sw, ma, box, head] = kites.list.map(k => k.m);
    sw.add(glows([...along([0, 3.2], [0, -1.8], 8, WARM, 1), ...along([-6.3, 1.3], [0, 1.7], 10, WARM, 1), ...along([6.3, 1.3], [0, 1.7], 10, WARM, 1), ...along([0, -1.6], [2.2, -4.8], 5, WARM, 1), ...along([0, -1.6], [-2.2, -4.8], 5, WARM, 1)]));
    ma.add(glows([...along([0, 2.6], [0, -2.7], 8, [0x9fe8ff, 0xfff0c0], 1.5), ...along([-6.3, -.35], [0, 1.1], 10, [0x9fe8ff, 0xfff0c0], 1.5), ...along([6.3, -.35], [0, 1.1], 10, [0x9fe8ff, 0xfff0c0], 1.5)]));
    const bl = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.sin(a) * 1.9, z = Math.cos(a) * 1.9; bl.push(...along([x, 2.7, z], [x, -3.6, z], 9, WARM, 0)); } box.add(glows(bl));
    head.add(glows(Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * TAU) * 2.75, Math.sin(i / 28 * TAU) * 2.75, .15, WARM[i % 3], .8, i / 28 * TAU])));
    // what moves by itself: the two feather tips of every disc, and a quiet shimmer up each string
    const n = kites.chain.count * 2 + kites.list.length * 12;
    kites.dyn = glows(Array.from({ length: n }, (_, i) => i < kites.chain.count * 2 ? [0, 0, 0, i % 4 < 2 ? 0xffd27a : 0xff9a4a, 1, i * .21] : [0, 0, 0, 0xffdca0, .42, i * .5]));
    kites.g.add(kites.dyn);
    // ribbons: their own cloth, lit from the root and fading softly to the tip
    const rm = kites.ribbons.material.clone(); kites.RU = { uGlow: { value: 0 } };
    rm.onBeforeCompile = sh => { Object.assign(sh.uniforms, kites.RU); sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float along_ = clamp(vEmissiveMapUv.x*4. - 1.02, 0., 1.); totalEmissiveRadiance *= uGlow * (1.25 - along_);`); };
    rm.customProgramCacheKey = () => 'wesen-ribbon';
    kites.ribbons.material = rm;
  }
  const gm = new THREE.Matrix4(), gv = V();
  function glowKites() {
    const d = kites.dyn.geometry.attributes.position, ch = kites.chain; let n = 0;
    for (let i = 0; i < ch.count; i++) { ch.getMatrixAt(i, gm); for (const x of [-2.6, 2.6]) { gv.set(x, -.2, .1).applyMatrix4(gm); d.setXYZ(n++, gv.x, gv.y, gv.z); } }
    const lp = kites.lines.geometry.attributes.position, step = kites.NL / 12;
    for (let k = 0; k < kites.list.length; k++) for (let i = 0; i < 12; i++) { const j = (k * kites.NL + i * step) * 2 + 1; d.setXYZ(n++, lp.getX(j), lp.getY(j), lp.getZ(j)); }
    d.needsUpdate = true;
  }

  // latex in bunches, a few foil shapes, and two paper hot-air balloons far off
  const bal = { g: new THREE.Group(), k: 0, list: [], far: [] };
  const BUNCH = [                                  // on the mast tops of the garden | from the ground at the drum circle
    { roof: [-25, 20, -19], drum: [-22, .3, -14], n: 7, col: [0xff6b5e, 0xffa48a, 0xffe3b8] },
    { roof: [25, 20, -19], drum: [22, .3, -14], n: 7, col: [0x1fb5a8, 0x8fe3c8, 0xfff2cf] },
    { roof: [-20, 14, 21], drum: [-19, .3, 16], n: 7, col: [0x8a6be0, 0xff7fb8, 0xffd0e4] },
    { roof: [-28, 22, 1], drum: [-25, .3, 2], n: 4, col: [0xffc23c, 0xff8a3c, 0xffefc0] },
    { roof: [28, 22, 1], drum: [24, .3, 10], n: 4, col: [0x4aa8ff, 0xa6d8ff, 0xf2fbff] }];
  function latexMat(o) {                           // glossy skin, sun through it by day, a paper lantern by night
    const m = new THREE.MeshStandardMaterial(o);
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uBar: GU.uBar, uSun: SUN, uDay: DAY, uNight: NIGHT });
      sh.vertexShader = 'uniform float uBar; varying float vPh, vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = instanceMatrix[3].xyz; vPh = 6.2832*uBar/(4. + 2.*floor(mod(float(gl_InstanceID), 3.))) + float(gl_InstanceID)*2.4; vH = position.y;`);
      sh.fragmentShader = 'uniform vec3 uSun; uniform float uDay, uNight; varying float vPh, vH;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 ev = normalize(vViewPosition); float face = abs(dot(ev, normal)), back = pow(max(dot(-ev, normalize((viewMatrix*vec4(uSun, 0.)).xyz)), 0.), 4.);
        totalEmissiveRadiance += diffuseColor.rgb * (uDay*(.06 + .7*back*face + .12*pow(1. - face, 2.)) + uNight*(.22 + .75*face*face*(1. - .25*vH)) * (.8 + .2*sin(vPh)));`); };
    m.customProgramCacheKey = () => 'wesen-latex' + (o.metalness > .5 ? 'f' : '');
    return m;
  }
  function buildBalloons() {
    const prof = [[0, -1.28], [.13, -1.27], [.07, -1.2], [.15, -1.13], [.42, -.95], [.72, -.6], [.93, -.15], [.98, .3], [.86, .75], [.58, 1.08], [.3, 1.22], [0, 1.27]].map(p => new THREE.Vector2(...p));
    const body = new THREE.LatheGeometry(prof, 24), N = BUNCH.reduce((a, b) => a + b.n, 0);
    bal.latex = new THREE.InstancedMesh(body, latexMat({ color: 0xffffff, roughness: .12, metalness: .05, envMapIntensity: 1.5 }), N);
    const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .62 : 1.3; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
    const heart = new THREE.Shape(); heart.moveTo(0, -1.15); heart.bezierCurveTo(-1.9, .1, -1.1, 1.6, 0, .65); heart.bezierCurveTo(1.1, 1.6, 1.9, .1, 0, -1.15);
    const puff = sh => new THREE.ExtrudeGeometry(sh, { depth: .1, bevelThickness: .3, bevelSize: .16, bevelSegments: 5, curveSegments: 14 }).translate(0, 0, -.05);
    const foil = latexMat({ color: 0xffffff, roughness: .16, metalness: .95, envMapIntensity: 2.4 });
    bal.foil = [new THREE.InstancedMesh(puff(star), foil, 3), new THREE.InstancedMesh(puff(heart), foil, 3)];
    for (const im of [bal.latex, ...bal.foil]) { im.frustumCulled = false; bal.g.add(im); }
    let i = 0, f = 0;
    BUNCH.forEach((b, bi) => {
      for (let k = 0; k < b.n; k++, i++) { const a = k * 2.4, r = k ? .9 + .55 * Math.sqrt(k) : 0;          // a tight cluster, no two inside each other
        bal.list.push({ im: bal.latex, i, b, dx: Math.cos(a) * r * 1.35, dy: 6.2 + (k % 3) * 1.15 - r * .35 + rnd(-.3, .3), dz: Math.sin(a) * r * 1.35, s: rnd(.95, 1.25), ph: bi * 1.7 + k }); bal.latex.setColorAt(i, C(b.col[k % b.col.length])); }
      if (bi < 3) for (let j = 0; j < 2; j++, f++) { const im = bal.foil[f % 2], n = f >> 1;
        bal.list.push({ im, i: n, b, dx: (j ? 2.6 : -2.4), dy: 8.6 + j * 1.1, dz: j ? -.6 : .8, s: .95, ph: bi * 2.3 + j }); im.setColorAt(n, C([0xffcf5a, 0xe8eef8, 0xff9ab0][f % 3])); }
    });
    bal.lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(bal.list.length * 8 * 6), 3)), new THREE.LineBasicMaterial({ color: 0xf0e6d0, transparent: true, opacity: .5 }));
    bal.lines.frustumCulled = false; bal.g.add(bal.lines);
    bal.dyn = glows(Array.from({ length: bal.list.length * 4 }, (_, i) => [0, 0, 0, 0xffdca0, .36, i * .5])); bal.g.add(bal.dyn);
    // the two far ones: painted gores, a wicker basket, a burner that breathes
    const paintAir = cols => canvasTex(512, 512, g => { for (let i = 0; i < 16; i++) { g.fillStyle = cols[i % 2]; g.fillRect(i * 32, 0, 32, 512); g.fillStyle = 'rgba(60,20,10,.55)'; g.fillRect(i * 32, 0, 2, 512); }
      for (const [y, h, c] of [[300, 46, cols[2]], [200, 14, cols[2]], [372, 12, '#fff1d0']]) { g.fillStyle = c; g.fillRect(0, y, 512, h); }
      for (let i = 0; i < 16; i++) { g.fillStyle = '#fff1d0'; g.beginPath(); g.moveTo(i * 32 + 16, 302); g.lineTo(i * 32 + 30, 323); g.lineTo(i * 32 + 16, 344); g.lineTo(i * 32 + 2, 323); g.fill(); } });
    const wicker = canvasTex(128, 128, g => { g.fillStyle = '#8a5a2c'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#b98448' : '#6a4320'; g.fillRect(x * 8, y * 8 + 1, 7, 6); } });
    const air = [[0, -9], [2.6, -8.8], [5.2, -6], [8.8, -1.5], [10.4, 2.8], [9.8, 7], [7.2, 10.2], [3.6, 11.8], [0, 12.3]].map(p => new THREE.Vector2(...p));
    for (const [cols, x, y, z, ph] of [[['#d8462c', '#f6ecd4', '#2f8f9a'], -125, 40, -130, 0], [['#4a3a78', '#e9b23c', '#d8462c'], 165, 66, -95, 3]]) {
      const tex = paintAir(cols), env = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, roughness: .7, side: THREE.DoubleSide, fog: false });
      const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.LatheGeometry(air.slice(1), 48), env));
      const l = [[boxG(3.6, 2.8, 3.6), M4(0, -15.6, 0), 0xffffff], [new THREE.TorusGeometry(2.6, .28, 6, 4), M4(0, -14.1, 0, Math.PI / 2, 0, Math.PI / 4), 0x6a4a30], [new THREE.TorusGeometry(2.6, .14, 6, 32), M4(0, -8.8, 0, Math.PI / 2, 0, 0), 0x6a4a30]];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.push([tube([[sx * 1.7, -14.1, sz * 1.7], [sx * 1.85, -11.4, sz * 1.85], [sx * 1.84, -8.8, sz * 1.84]], .07, 3, 5), null, 0x6a4a30]);
      g.add(new THREE.Mesh(merge(l), new THREE.MeshStandardMaterial({ map: wicker, vertexColors: true, roughness: .85, emissive: 0x241408, fog: false })));
      g.add(glows([[0, -11.2, 0, 0xffa640, 4.6, ph], [0, -10.2, 0, 0xffd27a, 2.6, ph + 1], ...Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * 2.6, -14, Math.sin(i / 12 * TAU) * 2.6, 0xffd27a, .9, i])]));
      bal.far.push({ g, env, x, y, z, ph }); bal.g.add(g);
    }
    bal.g.visible = false; bal.g.name = 'himmel-ballons'; island.add(bal.g);
  }
  const ba = V(), bp = V();
  function flyBalloons(t, dt, bar, night, dusk) {
    const set = setName(), want = set === 'dachgarten';
    bal.k = clamp(bal.k + (want ? dt / 8 : -dt / 5), 0, 1); bal.g.visible = bal.k > 0 && meer() < .5; if (!bal.g.visible) return;
    const k = ease(bal.k), roof = set !== 'trommeln', lp = bal.lines.geometry.attributes.position, gp = bal.dyn.geometry.attributes.position; let n = 0;
    bal.list.forEach((b, j) => {
      ba.set(...(roof ? b.b.roof : b.b.drum)); const lift = roof ? 0 : 9, side = Math.sign(ba.x);
      bp.set(ba.x + side * 1.5 + b.dx + Math.sin(t * .31 + b.b.n + ba.x) * .9 + Math.sin(t * .7 + b.ph) * .22, ba.y + b.dy + lift + Math.sin(t * .5 + b.ph) * .28, ba.z + b.dz + Math.cos(t * .27 + ba.x) * .8);
      bp.lerp(ba, 1 - k);
      O.position.copy(bp); O.rotation.set(Math.sin(t * .6 + b.ph) * .07 + b.dz * .05, b.im === bal.latex ? b.ph : Math.sin(t * .4 + b.ph) * .5, -b.dx * .06 + Math.sin(t * .8 + b.ph) * .06); O.scale.setScalar(b.s * (.25 + .75 * k)); O.updateMatrix(); b.im.setMatrixAt(b.i, O.matrix);
      // its string: from the knot down to the anchor, with a belly
      const y0 = bp.y - 1.27 * O.scale.x, at = u => [lerp(ba.x, bp.x, u), lerp(ba.y, y0, u) - Math.sin(u * Math.PI) * .7, lerp(ba.z, bp.z, u) + Math.sin(u * Math.PI) * .25 * Math.sin(b.ph)];
      for (let i = 0; i < 8; i++) { lp.setXYZ(n++, ...at(i / 8)); lp.setXYZ(n++, ...at((i + 1) / 8)); }
      for (let i = 0; i < 4; i++) gp.setXYZ(j * 4 + i, ...at((i + 1) / 5));
    });
    lp.needsUpdate = gp.needsUpdate = true; for (const im of [bal.latex, ...bal.foil]) im.instanceMatrix.needsUpdate = true;
    for (const a of bal.far) { a.g.position.set(a.x + Math.sin(t * .021 + a.ph) * 22, a.y + Math.sin(t * .09 + a.ph) * 4 - (1 - k) * 60, a.z + Math.cos(t * .017 + a.ph) * 18); a.g.rotation.y = t * .02 + a.ph;
      a.env.emissiveIntensity = .12 * (1 - night) + night * (.42 + .16 * Math.sin(TAU * bar / 8 + a.ph)) + dusk * .1; }
  }

  updaters.push((t, dt) => {
    now = t; if (!ready) return;
    const H = window.HIMMEL, night = H?.night ?? 0, dusk = H?.dusk ?? 0, bar = STREAM.bar(), beat = STREAM.beat(), set = setName();
    if (forced && !cur && STREAM.st) W.zeig(forced);
    const lantern = Math.max(night, dusk * .7), sun = H?.sunDir;
    GU.uT.value = t; GU.uBar.value = bar; GU.uA.value = .95 * lantern; GU.uPx.value = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360));
    if (sun) SUN.value.copy(sun); DAY.value = 1 - night; NIGHT.value = lantern * .85;
    flyKites(t, dt, bar, night, dusk); if (kites.g.visible) { glowKites(); kites.RU.uGlow.value = .3 * (1 - lantern) + lantern * 1.25; }
    flyBalloons(t, dt, bar, night, dusk);
    perch.g.visible = set !== 'flut' && set !== 'club' && set !== 'maschinen';
    if (perch.g.visible) { perch.g.position.y = perch.at.y + Math.sin(t * .33) * .9; perch.g.rotation.z = Math.sin(t * .21) * .03; sit(perch.a, beat, t);
      perch.model?.rotation.set(dipAt(beat) * .05, Math.sin(beat * Math.PI / 8) * .14, Math.sin(beat * Math.PI / 4) * .05); }   // nods to the music
    LU.uT.value = t; LU.uBeat.value = beat; LU.uA.value = .2 + .35 * dusk + .5 * night; LU.uPx.value = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360));
    traffic.g.visible = (window.HIMMEL?.jetzt?.verkehr ?? 1) > .5; if (traffic.g.visible) flyTraffic(t, night, dusk);
    flyDeep(t, night); flyStadt(t); flyGluehen(t); flyWerk(t, night);
    if (!cur) return;
    const a = W.auftritt; a.age += dt;
    if (a.age > cur.dur || (!forced && !(MIX[set] || MIX['']).includes(a.name))) return stop();
    if (cur === SHOWS.drache) {
      flyDragon(a.age, bar, night, t); a.pos.copy(dragon.mid).lerp(dragon.head, .4); a.head.copy(dragon.head); (a.dir ||= V()).copy(dragon.dir);
      if (forced && a.age > 9 && dragon.fireAt < t - 14 && bar % 8 < .1) dragon.fireAt = t;
    } else if (cur === SHOWS.ufo || cur === SHOWS.uralt) {
      const u = cur === SHOWS.uralt ? ufos.alt : ufos.bunt; flySaucer(u, a.age, cur.dur, beat, t, night); a.pos.copy(u.body.position); a.head.copy(a.pos).y += 2;
    } else flyShip(a, beat, t);
  });

  // built in slices, compiled before the first use
  (async () => {
    await slice(); buildDragon(); await slice(); buildKites(); buildKiteGlow(); await slice(); buildBalloons(); await slice(); buildPerch(); await slice();
    ufos.bunt = buildSaucer('bunt'); await slice(); ufos.alt = buildSaucer('alt'); await slice(); buildTraffic(); await slice(); buildAirship(); await slice(); buildJellies(); await slice(); buildBoombox(); await slice(); buildDeep(); await slice(); buildStadt(); buildGluehen(); await slice(); buildWerk(); await slice();
    try { const rt = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer);
      const jobs = [dragon.g, ufos.bunt.g, ufos.alt.g, kites.g, bal.g, perch.g, traffic.g, ships.air.g, ships.jelly.g, ships.boom.g, deep.g, stadt.g, gluehen.g, werk.g].map(o => renderer.compileAsync(o, camera, scene)); renderer.setRenderTarget(rt); await Promise.all(jobs); } catch (e) { console.warn('wesen compile', e.message); }
    ready = true;
  })();
}
