// Cypher Vision · 16i-nebeninseln (classic script, island broadcast, after 16c-himmel): the small floating islands around the stage as real rock
// (2026-12-29: the islands round the main one needed better texture and shape). Eight shapes from one generator, rock, moss and
// earth projected from three sides, grass and roots over the edge, thin waterfalls into mist, and something of its own per set on every island.
// Draw calls per set: rock, nature, set dressing, its lights, water. Two levels of detail by distance.
// 16g-dachgarten hands over its neighbour islands in window.NEBEN_WARTEN. window.NEBEN: hoehe(i, x, z) · detail(eye) · stats
if (WELT === 'insel' && window.STREAM) {
  const TAU = Math.PI * 2, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;
  let seed = 7; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const reseed = s => { seed = 1 + (s * 7919 + 13) % 2147483646; rnd(); rnd(); };
  const pick = l => l[Math.floor(rnd(0, l.length)) % l.length];
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y = 0, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = t => t * t * (3 - 2 * t), a = e(x - i), b = e(y - j), c = e(z - k);
    const l = (dj, dk) => lerp(hash(i, j + dj, k + dk), hash(i + 1, j + dj, k + dk), a); return lerp(lerp(l(0, 0), l(1, 0), b), lerp(l(0, 1), l(1, 1), b), c); };
  const fbm = (x, y, z) => noise(x, y, z) * .6 + noise(x * 2.7, y * 2.7, z * 2.7) * .28 + noise(x * 6.1, y * 6.1, z * 6.1) * .12;

  // ================================================================ rock: indexed, flat shaded; aK = (earth, fissure, wet or vein)
  const bagR = () => ({ p: [], k: [], i: [] });
  const geoR = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(b.k, 3)); g.setIndex(b.i); g.computeBoundingSphere(); return g; };
  const grid = (b, nu, nv, f, flip) => { const base = b.p.length / 3;
    for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const [p, k] = f(u % nu, v, u / nu, v / nv); b.p.push(p.x, p.y, p.z); b.k.push(...k); }
    for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = base + v * (nu + 1) + u, c = a + nu + 1; flip ? b.i.push(a, c, a + 1, a + 1, c, c + 1) : b.i.push(a, a + 1, c, a + 1, c + 1, c); } };

  // one mass of rock. o: x y z (centre of its top) · r · xs zs (stretch) · deep (× r) · p q (profile) · bands, step (strata) · waist · cracks [angle]
  // hills (× r) · flat [{x, z, r, y}] (building ground) · flatRim [angle] (bridge heads) · rough · caves [{a, d, r}] · lim (hard outer radius)
  function body(b, o, lod = 1) {
    const r = o.r, nA = o.nA || Math.round(56 * lod + 8), nT = Math.max(3, Math.round((o.nT || 9) * lod)), nS = Math.max(6, Math.round((o.nS || 26) * lod));
    const x0 = o.x || 0, y0 = o.y || 0, z0 = o.z || 0, sd = o.sd || 1, xs = o.xs || 1, zs = o.zs || 1, deep = (o.deep ?? 1.3) * r, hills = (o.hills ?? .13) * r;
    const bands = o.bands || 6, step = o.step ?? .3, cracks = o.cracks || [], rough = o.rough ?? .26;
    const da = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
    const notch = a => { let n = 0; for (const c of cracks) n = Math.max(n, Math.exp(-Math.pow(da(a, c) / (o.crackW || .09), 2))); return n; };
    const rimR = a => { let k = 1 + (noise(Math.cos(a) * 1.9 + sd, Math.sin(a) * 1.9, sd) - .5) * (o.outline ?? .55) + (noise(Math.cos(a) * 6 + sd, Math.sin(a) * 6, 3) - .5) * .16;
      for (const c of o.flatRim || []) k = lerp(k, 1.02, Math.exp(-Math.pow(da(a, c) / .35, 2)));
      return r * k * (1 - .24 * notch(a)); };
    const top = (x, z, u) => { let h = (fbm(x * 2.6 / r + sd, z * 2.6 / r, sd * .7) - .42) * 2.2 * hills * (1 - Math.pow(u, 3));
      h += (noise(x * .9 + sd, z * .9, 2) - .5) * Math.min(.6, r * .05);
      for (const f of o.flat || []) { const w = smooth(Math.hypot(x - f.x, z - f.z), f.r, f.r * 1.8); h = lerp(f.y || 0, h, w); }
      for (const c of o.flatRim || []) h *= 1 - Math.exp(-Math.pow(da(Math.atan2(z / zs, x / xs), c) / .35, 2)) * smooth(u, .5, .9);
      return h - Math.pow(u, 9) * r * .025; };
    const clip = p => { if (o.lim) { const l = Math.hypot(p.x, p.z); if (l > o.lim) { p.x *= o.lim / l; p.z *= o.lim / l; } } return p; };
    if (!o.noTop) grid(b, nA, nT, (i, j, _, v) => { const a = i / nA * TAU, u = v, R = rimR(a) * u, x = Math.cos(a) * R * xs, z = Math.sin(a) * R * zs;
      return [V(x0 + x, y0 + top(x, z, u), z0 + z), [1 - smooth(u + (noise(x * .5, z * .5, 9) - .5) * .5, .55, .9), notch(a) * u * .8, 0]]; }, false);
    const side = (a, v) => {
      const rim = o.lock ? lerp(r, rimR(a), smooth(v, 0, .12)) : rimR(a), ca = Math.cos(a), sa = Math.sin(a), lock = o.lock ? smooth(v, .02, .14) : 1;
      // strata: the bands are tilted a little and each sticks out by its own amount, so ledges and overhangs stand against the sky
      const bt = v * bands + (noise(ca * 1.3 + sd, sa * 1.3, 5) - .5) * 1.6, bi = Math.floor(bt), bf = bt - bi;
      const ledge = 1 + (hash(bi, sd, 1) - .5) * step * 2 * lock * (v > .02 ? 1 : 0) + bf * step * .25 * lock;
      let prof = Math.pow(Math.max(0, 1 - Math.pow(v, o.p || 1.5)), o.q || .85);
      if (o.waist) prof *= 1 - o.waist * Math.exp(-Math.pow((v - .28) / .15, 2));
      const x2 = ca * rim * prof * xs, z2 = sa * rim * prof * zs, depth = deep * (1 + (noise(ca * 2.4 + sd, sa * 2.4, 8) - .5) * .8 * lock);
      const y = -v * depth - (o.lock ? smooth(v, 0, .03) * .5 : 0);
      let k = ledge * (1 + (fbm(x2 * .23 + sd, y * .31, z2 * .23) - .5) * 2 * rough * lock * (v > 0 ? 1 : 0) - .16 * notch(a) * v);
      let cave = 0; for (const c of o.caves || []) cave = Math.max(cave, Math.exp(-(Math.pow(da(a, c.a) / c.r, 2) + Math.pow((v - c.d) / (c.r * .7), 2)) * 2));
      k *= 1 - cave * .42;
      const p = clip(V(x0 + x2 * k, y0 + (v === 0 ? top(ca * rim * xs, sa * rim * zs, 1) : y + (v < 1 ? (noise(x2 * .4, y * .4, z2 * .4) - .5) * r * .09 * lock : 0)), z0 + z2 * k));
      if (v >= 1) { p.x = x0; p.z = z0; }
      const fis = clamp(notch(a) + cave * 1.3 + (bf < .12 ? .45 : 0) + (ledge < .9 ? .25 : 0), 0, 1);
      return [p, [0, v > .03 ? fis : 0, o.vein ? smooth(v, .45, .75) : clamp((noise(a * 3 + sd, v * 3, 4) - .55) * 4, 0, 1)]];
    };
    grid(b, nA, nS, (i, j, _, v) => side(i / nA * TAU, v), false);
    return { at: (a, v) => side(a, v)[0], top: (x, z) => top(x - x0, z - z0, clamp(Math.hypot((x - x0) / xs, (z - z0) / zs) / Math.max(.01, rimR(Math.atan2((z - z0) / zs, (x - x0) / xs))), 0, 1)) + y0,
      rim: a => { const R = rimR(a), x = Math.cos(a) * R * xs, z = Math.sin(a) * R * zs; return V(x0 + x, y0 + top(x, z, 1), z0 + z); } };
  }

  // a piece of rock along a path (arches, natural bridges, stalactites): radius(u) with its own roughness
  function stone(b, pts, radius, sides = 8, segs = 14, k = [0, 0, 0], sd = 1) {
    const curve = new THREE.CatmullRomCurve3(pts), fr = curve.computeFrenetFrames(segs, false);
    grid(b, sides, segs, (i, j, _, v) => { const a = i / sides * TAU, p = curve.getPointAt(v), n = fr.normals[j], m = fr.binormals[j];
      const rr = radius(v) * (1 + (noise(p.x * .6 + i * 1.7 + sd, p.y * .6, p.z * .6) - .5) * .85);
      return [p.clone().addScaledVector(n, Math.cos(a) * rr).addScaledVector(m, Math.sin(a) * rr), [k[0], k[1] + (noise(i * 2.1, j * .9, sd) > .7 ? .4 : 0), k[2]]]; }, false);
  }
  const spike = (b, x, y, z, len, rad, lod, sd) => stone(b, [V(x, y + rad * .6, z), V(x + rnd(-.1, .1) * len, y - len * .5, z + rnd(-.1, .1) * len), V(x + rnd(-.2, .2) * len, y - len, z + rnd(-.2, .2) * len)],
    u => Math.max(.02, rad * Math.pow(1 - u, .8)), lod > .6 ? 7 : 5, lod > .6 ? 8 : 4, [0, .1, 0], sd);

  // a floating fragment, three kinds; scaled per instance
  function fragment(kind) {
    reseed(900 + kind); const b = bagR();
    body(b, { r: 1, sd: 20 + kind * 3, deep: [1.5, 1, 2][kind], hills: .5, bands: 3, step: .45, rough: .45, outline: .8, nA: 11, nT: 3, nS: 7 });
    return geoR(b);
  }

  // ================================================================ the eight shapes. Every island: its mass, extra pieces, the ground to build on
  const FORM = {
    platte: (b, o, lod) => { const m = body(b, { ...o, deep: 1.25, waist: .55, bands: 7, step: .22, p: 2.2, q: .7, hills: .1 }, lod);
      for (let i = 0; i < 5; i++) { const a = rnd(0, TAU), d = rnd(.45, .75) * o.r; spike(b, Math.cos(a) * d, -rnd(.12, .25) * o.r, Math.sin(a) * d, rnd(.3, .7) * o.r, o.r * rnd(.07, .13), lod, i); } return m; },
    schichten: (b, o, lod) => { const m = body(b, { ...o, deep: 1.35, bands: 9, step: .42, rough: .16, q: .7, cracks: [rnd(0, TAU), rnd(0, TAU)] }, lod);
      body(b, { r: o.r * .34, x: o.r * .72, y: -o.r * .55, z: o.r * .35, sd: o.sd + 5, deep: .8, bands: 4, step: .4, nA: Math.round(26 * lod + 6) }, lod * .7); return m; },
    zacken: (b, o, lod) => { const m = body(b, { ...o, deep: .75, bands: 4, step: .3, rough: .4, hills: .16, cracks: [rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)] }, lod);
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + rnd(-.3, .3), d = Math.sqrt((i + .2) / 9) * .62 * o.r; spike(b, Math.cos(a) * d, -rnd(.3, .5) * o.r, Math.sin(a) * d, rnd(.55, 1.4) * o.r * (1 - d / o.r * .5), o.r * rnd(.1, .2), lod, i); }
      for (let i = 0; i < 4; i++) { const a = PI * (1.1 + i * .27), p = m.rim(a).multiplyScalar(.84), h = rnd(.3, .62) * o.r;       // crags at the back
        stone(b, [V(p.x, -1, p.z), V(p.x * 1.03, h * .55, p.z * 1.03), V(p.x * .97 + rnd(-.5, .5), h, p.z * 1.06)], u => o.r * .13 * Math.pow(1 - u, .7) + .03, 7, 8, [0, .1, 0], i + 3); }
      return m; },
    nadel: (b, o, lod) => { const m = body(b, { ...o, deep: 2.1, p: 1.1, q: 1.1, bands: 10, step: .24, hills: .08 }, lod);
      const bx = -o.r * .42, bz = -o.r * .42, H = o.r * 1.9;                                             // the tall needle and a small one beside it
      for (const [x, z, h, w] of [[bx, bz, H, .26], [bx + o.r * .34, bz - o.r * .08, H * .48, .15]])
        stone(b, [V(x, -1.5, z), V(x + .04 * o.r, h * .35, z), V(x - .07 * o.r, h * .68, z + .04 * o.r), V(x + .02 * o.r, h, z)], u => o.r * w * (1 - u * .82) * (1 + .22 * Math.sin(u * 23)), lod > .6 ? 10 : 6, lod > .6 ? 26 : 10, [0, .05, 0], h);
      return m; },
    bogen: (b, o, lod) => { const m = body(b, { ...o, deep: .95, bands: 5, step: .34 }, lod), r = o.r;
      // a great natural arch below one flank and a small one standing on top: sky shows through both
      stone(b, [V(-r * .8, -r * .25, r * .2), V(-r * 1.02, -r * 1.05, r * .3), V(-r * .45, -r * 1.6, r * .25), V(r * .1, -r * 1.15, r * .12), V(r * .12, -r * .5, 0)], u => r * (.19 - .07 * Math.sin(u * PI)), lod > .6 ? 10 : 6, lod > .6 ? 30 : 12, [0, .1, 0], 4);
      stone(b, [V(r * .2, -1, -r * .62), V(r * .24, r * .42, -r * .6), V(r * .48, r * .6, -r * .5), V(r * .72, r * .4, -r * .36), V(r * .76, -1, -r * .3)], u => r * (.13 - .055 * Math.sin(u * PI)), lod > .6 ? 9 : 6, lod > .6 ? 24 : 10, [0, .05, 0], 9);
      return m; },
    doppel: (b, o, lod) => { const r = o.r, A = body(b, { ...o, r: r * .66, x: -r * .42, deep: 1.5, bands: 6, flat: o.flat, sd: o.sd }, lod);
      const B = body(b, { r: r * .43, x: r * .72, y: r * .16, z: -r * .2, sd: o.sd + 7, deep: 1.6, bands: 5, step: .4, nA: Math.round(36 * lod + 8) }, lod * .8);
      stone(b, [V(0, -r * .12, -r * .05), V(r * .24, -r * .02, -r * .12), V(r * .46, r * .1, -r * .16)], u => r * (.085 - .035 * Math.sin(u * PI)), 8, 12, [0, .05, 0], 2);
      return { top: (x, z) => x > r * .35 ? B.top(x, z) : A.top(x, z), rim: a => Math.cos(a) > .5 ? B.rim(a) : A.rim(a) }; },
    lang: (b, o, lod) => { const m = body(b, { ...o, xs: 1.45, zs: .58, deep: .62, bands: 4, step: .36, q: .6, p: 2, hills: .1, cracks: [rnd(1.2, 1.9), rnd(4.3, 5)] }, lod);
      for (let i = 0; i < 7; i++) { const x = (-.9 + i * .3 + rnd(-.08, .08)) * o.r; spike(b, x, -rnd(.18, .34) * o.r, rnd(-.18, .18) * o.r, rnd(.25, .75) * o.r, o.r * rnd(.07, .14), lod, i); } return m; },
    bruch: (b, o, lod) => { const c = rnd(.3, .9), m = body(b, { ...o, deep: 1.4, cracks: [c, c + PI + rnd(-.4, .4)], crackW: .2, bands: 6, step: .36, rough: .34 }, lod), r = o.r;
      body(b, { r: r * .36, x: Math.cos(c + 1.2) * r * 1.12, y: -r * .38, z: Math.sin(c + 1.2) * r * 1.12, sd: o.sd + 9, deep: 1.3, hills: .2, bands: 4, step: .45, rough: .4, nA: Math.round(24 * lod + 6) }, lod * .7); return m; },
  };

  // ================================================================ where they float: six of 07-world (all sets), four of the roof garden
  // bridge = angle towards the main island (the rope bridges of 16g end there), posts = the pylons of its cable car
  const SATS = (PART_ADDED['07-world']?.scene || []).filter(o => o.userData.blinks);
  const ISLES = [
    { form: 'bogen', r: 9.5 }, { form: 'schichten', r: 11.5 }, { form: 'lang', r: 13 }, { form: 'nadel', r: 7 }, { form: 'bruch', r: 6.5 }, { form: 'zacken', r: 10 },
    { form: 'platte', r: 13.5, at: [-58, -7, -10], post: [0, -8] }, { form: 'schichten', r: 14, at: [58, -3, -22], post: [0, -8] }, { form: 'doppel', r: 11.5, at: [-47, -18, 30] }, { form: 'bruch', r: 9.5, at: [48, -20, 28] },
  ];
  SATS.forEach((g, i) => { if (ISLES[i]) ISLES[i].host = g; for (const c of g.children) c.visible = false; });
  ISLES.forEach((s, i) => { s.i = i; s.sd = i * 3.7 + 1.3; s.ph = i * 1.9; s.spot = V(); s.on = false;
    // building ground: the middle, behind it at the post, and before a bridge head
    s.flat = s.at ? [{ x: 0, z: 0, r: s.r * .2 }] : [{ x: 0, z: 0, r: s.r * .16 }];
    if (s.post) s.flat.push({ x: s.post[0], z: s.post[1], r: 1.2 });
    if (s.at && Math.abs(s.at[2]) < 25) { s.bridge = Math.atan2(-s.at[2], -s.at[0]); } });

  // ---------------------------------------------------------------- the rock of all islands, both levels
  const rockGeos = ISLES.map(s => [1, .45].map(lod => { reseed(s.i + 1); const b = bagR();
    const m = FORM[s.form](b, { r: s.r, sd: s.sd, flat: s.flat, flatRim: s.bridge !== undefined ? [s.bridge] : [] }, lod); if (lod === 1) s.land = m; return geoR(b); }));
  const fragGeos = [0, 1, 2].map(fragment);
  const FRAGS = [];
  ISLES.forEach(s => { reseed(s.i + 70); const n = s.form === 'bruch' ? 5 : 2 + s.i % 3;
    for (let j = 0; j < n; j++) { const a = rnd(0, TAU), d = s.r * rnd(1.15, 1.45), z = Math.sin(a) * d * (s.form === 'lang' ? .6 : 1);
      FRAGS.push({ s, kind: (s.i + j) % 3, p: V(Math.cos(a) * d * (s.form === 'lang' ? 1.3 : 1), -s.r * rnd(.25, 1.2), z), k: s.r * rnd(.07, .17) * (j ? 1 : 1.5),
        axis: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), v: rnd(.015, .045) * (j % 2 ? -1 : 1), ph: rnd(0, 6) }); } });

  // ---------------------------------------------------------------- the material: rock, moss and earth of the set's textures, from three sides
  const dummy = ['fels', 'moos', 'erde'].map(rolle => { const m = new THREE.MeshStandardMaterial(); m.userData.dummy = rolle; window.STOFF?.auf(m, rolle); return m; });
  const white = new THREE.DataTexture(new Uint8Array([160, 160, 160, 255]), 1, 1); white.needsUpdate = true;
  const flatN = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); flatN.needsUpdate = true;
  const U = { cR: { value: white }, nR: { value: flatN }, cM: { value: white }, nM: { value: flatN }, cS: { value: white }, nS: { value: flatN },
    mR: { value: V(.63, .63, .63) }, mM: { value: V(.63, .63, .63) }, mS: { value: V(.63, .63, .63) },
    uTint: { value: C(0x8c7d6e) }, uMoss: { value: C(0x55702a) }, uEarth: { value: C(0x5a4128) }, uVein: { value: 0 }, uVeinC: { value: C(0x58e0d0) }, uT: { value: 0 } };
  const UNDER = { ...U, uVein: { value: .001 } };
  const VEIN_WARM = C(0xc86a24);
  const hook = uni => sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = 'attribute vec3 aK; varying vec3 vP, vK; varying mat3 vM;\n' + sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec3 p = position; mat3 m = mat3(modelViewMatrix);
      #ifdef USE_BATCHING
        mat3 bm = mat3(batchingMatrix); p *= vec3(length(bm[0]), length(bm[1]), length(bm[2])); m = m*bm;
      #endif
      vP = p; vK = aK; vM = mat3(normalize(m[0]), normalize(m[1]), normalize(m[2])); }`);
    sh.fragmentShader = `varying vec3 vP, vK; varying mat3 vM; uniform sampler2D cR, nR, cM, nM, cS, nS; uniform vec3 mR, mM, mS, uTint, uMoss, uEarth, uVeinC; uniform float uVein, uT;
      const vec3 sL = vec3(.2126, .7152, .0722);
      vec3 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t, p.zy).rgb*w.x + texture2D(t, p.xz).rgb*w.y + texture2D(t, p.xy).rgb*w.z; }
      vec3 bump(sampler2D t, vec3 p, vec3 w){ vec2 a = texture2D(t, p.zy).xy*2. - 1., b = texture2D(t, p.xz).xy*2. - 1., c = texture2D(t, p.xy).xy*2. - 1.;
        return vec3(0., a.y, a.x)*w.x + vec3(b.x, 0., b.y)*w.y + vec3(c.x, c.y, 0.)*w.z; }
      float h3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f *= f*(3. - 2.*f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 gn = normalize(cross(dFdx(vP), dFdy(vP))), w = pow(abs(gn), vec3(5.)); w /= w.x + w.y + w.z;
      float wet = 0., mossK = 0., earthK = 0., vein = 0.; vec3 nb;
      {
        vec3 rc = tri(cR, vP/5.5, w), far = tri(cR, vP.zxy/21. + .37, w.zxy);       // two scales: grain close up, broad patches from far off
        float lr = dot(rc, sL)/max(.02, dot(mR, sL)), lf = dot(far, sL)/max(.02, dot(mR, sL));
        float n = n3(vP*.55), n2 = n3(vP*.17 + 7.);
        vec3 rock = uTint*mix(vec3(1.), rc/max(mR, vec3(.02)), .45)*mix(1., lr, .55)*clamp(mix(1., lf, .75), .5, 1.6);
        rock *= mix(vec3(1.1, .96, .84), vec3(.86, .93, 1.06), smoothstep(.3, .7, n3(vec3(vP.x*.05, vP.y*.55, vP.z*.05))));   // warm and cool strata
        vec3 ms = tri(cM, vP/2.6, w), so = tri(cS, vP/4.2, w);
        mossK = smoothstep(.52, .74, gn.y + (n - .5)*.7 + (n2 - .5)*.9) ;
        mossK = max(mossK, smoothstep(.72, .92, n2 + (n - .5)*.35)*smoothstep(-.35, .15, gn.y)*.85);            // tufts clinging to the walls
        earthK = smoothstep(.35, .65, vK.x + (n - .5)*.8)*max(smoothstep(.55, .8, gn.y), smoothstep(.75, 1.2, vK.x + (n2 - .5)*.6));
        vec3 moss = uMoss*mix(vec3(1.), ms/max(mM, vec3(.02)), .8)*mix(.75, 1.25, n2);
        vec3 earth = uEarth*(so/max(mS, vec3(.02)));
        nb = mix(bump(nR, vP/5.5, w)*1.2 + bump(nR, vP.zxy/21. + .37, w.zxy).yzx*.6, bump(nM, vP/2.6, w), mossK);
        nb = mix(nb, bump(nS, vP/4.2, w), earthK);
        vec3 c = mix(mix(rock, earth, earthK), moss, mossK*(1. - earthK*.55));
        wet = clamp(vK.z, 0., 1.)*(1. - mossK)*(1. - step(.001, uVein))*smoothstep(.4, .7, n3(vec3(vP.x*.7, vP.y*.09, vP.z*.7)));    // dark runs down the walls
        c *= mix(1., .5, wet)*mix(1., .34, clamp(vK.y, 0., 1.));
        diffuseColor.rgb = c;
        if (uVein > .001) { float q = abs(n3(vP*.21 + n3(vP*.6)*.8) - .5); vein = smoothstep(.014 + fwidth(q), .002, q)*vK.z*uVein; }
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.95, .42, wet);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + vM*(nb - gn*dot(nb, gn))*1.1);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += uVeinC*vein*.85 + diffuseColor.rgb*.07;`);
  };
  const stoneMat = uni => { const m = new THREE.MeshStandardMaterial({ roughness: .93, flatShading: true }); m.onBeforeCompile = hook(uni); return m; };
  const rockMat = stoneMat(U), underMat = stoneMat(UNDER);
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const mean = tex => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(tex.image, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, s = V();
    for (let i = 0; i < d.length; i += 4) s.add(V(lin(d[i] / 255), lin(d[i + 1] / 255), lin(d[i + 2] / 255)).divideScalar(256)); return s; };
  const texDone = [false, false, false];
  const takeTextures = () => ['R', 'M', 'S'].forEach((k, i) => { const u = dummy[i].userData.stoff?.U; if (texDone[i] || !u) return; texDone[i] = true;
    U['c' + k].value = u.stC.value; U['n' + k].value = u.stN.value; U['m' + k].value.copy(mean(u.stC.value)); });

  // ================================================================ things on the islands: flat shaded, vertex colours, aS = how much the wind takes it
  const bag = () => ({ p: [], c: [], s: [] });
  const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(b.s, 1)); g.computeBoundingSphere(); return g; };
  const COL = C(0);
  const vert = (b, v, c, s) => { b.p.push(v.x, v.y, v.z); b.c.push(c.r, c.g, c.b); b.s.push(s); };
  const tri = (b, p, q, r, col, sp = 0, sq = sp, sr = sp) => { const c = col.isColor ? col : COL.set(col); vert(b, p, c, sp); vert(b, q, c, sq); vert(b, r, c, sr); };
  const quad = (b, p, q, r, s, col, sw = 0) => { tri(b, p, q, r, col, sw); tri(b, p, r, s, col, sw); };
  const EU = new THREE.Euler(), M4 = new THREE.Matrix4();
  const shade = (col, k) => C(col).multiplyScalar(k);
  // a box, turned about its own centre
  function box(b, x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) {
    M4.makeRotationFromEuler(EU.set(rx, ry, rz)).setPosition(x, y, z);
    const P = i => V((i & 1 ? .5 : -.5) * w, (i & 2 ? .5 : -.5) * h, (i & 4 ? .5 : -.5) * d).applyMatrix4(M4);
    for (const [a, c, e, f] of [[0, 1, 3, 2], [5, 4, 6, 7], [4, 0, 2, 6], [1, 5, 7, 3], [2, 3, 7, 6], [4, 5, 1, 0]]) quad(b, P(a), P(c), P(e), P(f), col);
  }
  function rod(b, p, q, r0, r1, col, sides = 6, s0 = 0, s1 = s0, cap = true) {
    const d = q.clone().sub(p).normalize(), n = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), u = n.cross(d).normalize(), w = d.clone().cross(u), c = col.isColor ? col.clone() : C(col);
    const at = (o, r, i) => o.clone().addScaledVector(u, Math.cos(i / sides * TAU) * r).addScaledVector(w, Math.sin(i / sides * TAU) * r);
    for (let i = 0; i < sides; i++) { const a = at(p, r0, i), e = at(p, r0, i + 1), f = at(q, r1, i + 1), g = at(q, r1, i); tri(b, a, e, f, c, s0, s0, s1); tri(b, a, f, g, c, s0, s1, s1);
      if (cap) tri(b, g, f, q, c, s1); }
  }
  const path = (b, pts, r0, r1, col, sides = 4, s0 = 0, s1 = 0) => { for (let i = 0; i + 1 < pts.length; i++) { const k = i / (pts.length - 1), k1 = (i + 1) / (pts.length - 1);
    rod(b, pts[i], pts[i + 1], lerp(r0, r1, k), lerp(r0, r1, k1), col, sides, lerp(s0, s1, k), lerp(s0, s1, k1), false); } };
  const leaf = (b, p, size, col, sw) => { const a = rnd(0, TAU), e = rnd(-.6, .6), u = V(Math.cos(a), Math.sin(e), Math.sin(a)).multiplyScalar(size), w = V(-u.z, rnd(-.3, .3) * size, u.x).multiplyScalar(.55);
    tri(b, p.clone().sub(u), p.clone().add(w), p.clone().add(u), col, sw); tri(b, p.clone().sub(u), p.clone().add(u), p.clone().sub(w), col, sw); };
  // a lumpy ball: bushes, moss cushions, pebbles
  const ICO = [new THREE.IcosahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 1)].map(g => g.attributes.position);
  function lump(b, x, y, z, sx, sy, sz, col, fine = 0, rough = .35, sw = 0) {
    const a = ICO[fine], v = [V(), V(), V()], c = C(col);
    for (let i = 0; i < a.count; i += 3) { for (let j = 0; j < 3; j++) { v[j].fromBufferAttribute(a, i + j); const k = 1 + (noise(v[j].x * 2 + x, v[j].y * 2 + y, v[j].z * 2 + z) - .5) * rough * 2; v[j].multiplyScalar(k); v[j].set(x + v[j].x * sx, y + v[j].y * sy, z + v[j].z * sz); }
      tri(b, v[0], v[1], v[2], c.clone().multiplyScalar(.86 + hash(i, x, z) * .28), sw); }
  }
  const GREENS = [0x5f8a2c, 0x7aa23a, 0x4a7428, 0x8aa844, 0x3d6a2e];
  function tuft(b, p, h, out, col) { for (let i = 0; i < 5; i++) { const a = rnd(0, TAU), r = rnd(0, .25), base = V(p.x + Math.cos(a) * r, p.y - .05, p.z + Math.sin(a) * r), w = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(.09);
    const mid = base.clone().add(V(Math.cos(a) * h * .2 + out.x * h * .5, h * rnd(.6, 1), Math.sin(a) * h * .2 + out.z * h * .5)), tip = mid.clone().add(V(out.x * h * .8, -h * rnd(.05, .6), out.z * h * .8));
    const c = shade(col, rnd(.85, 1.2)); tri(b, base.clone().add(w), base.clone().sub(w), mid, c, 0, 0, .12); tri(b, base.clone().add(w).lerp(mid, .7), tip, base.clone().sub(w).lerp(mid, .7), c, .1, .3, .1); } }
  function bush(b, x, y, z, s, col = pick(GREENS)) { for (let i = 0; i < 3; i++) lump(b, x + rnd(-.5, .5) * s, y + s * .35, z + rnd(-.5, .5) * s, s * .55, s * .45, s * .55, col, 0, .4, .03);
    for (let i = 0; i < 15; i++) { const a = rnd(0, TAU), e = rnd(-.1, 1.4); leaf(b, V(x + Math.cos(a) * Math.cos(e) * s, y + s * .3 + Math.sin(e) * s * .75, z + Math.sin(a) * Math.cos(e) * s), s * .21, shade(col, rnd(.9, 1.5)), .12); } }
  function tree(b, x, y, z, h, kind = 'laub') {
    const lean = V(rnd(-.15, .15) * h, 0, rnd(-.15, .15) * h), bark = shade(0x5a3f2c, rnd(.8, 1.2)), top = V(x, y + h * .72, z).add(lean), mid = V(x, y + h * .4, z).addScaledVector(lean, .25);
    path(b, [V(x, y - .3, z), mid, top], h * .065, h * .025, bark, 5);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(0, 1); rod(b, V(x, y, z), V(x + Math.cos(a) * h * .16, y - .35, z + Math.sin(a) * h * .16), h * .03, h * .008, bark, 4); }
    if (kind === 'kiefer') { for (let j = 0; j < 4; j++) { const yy = y + h * (.45 + j * .17), rr = h * (.3 - j * .055); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + j, c = shade(0x2f5a30, rnd(.8, 1.35));
          tri(b, V(x + lean.x * .6, yy + h * .14, z + lean.z * .6), V(x + lean.x * .6 + Math.cos(a) * rr, yy - h * .03, z + lean.z * .6 + Math.sin(a) * rr), V(x + lean.x * .6 + Math.cos(a + .62) * rr * .8, yy + rnd(-.04, .02) * h, z + lean.z * .6 + Math.sin(a + .62) * rr * .8), c, 0, .08, .08); } } return; }
    const col = kind === 'kirsche' ? pick([0xf0a8b8, 0xf7c4cc]) : pick(GREENS), heads = [top.clone().add(V(0, h * .1, 0))];
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + rnd(0, .8), e = top.clone().add(V(Math.cos(a) * h * .28, rnd(-.14, .08) * h, Math.sin(a) * h * .28)); path(b, [mid, mid.clone().lerp(e, .5).add(V(0, h * .08, 0)), e], h * .025, h * .008, bark, 4); heads.push(e); }
    for (const p of heads) { lump(b, p.x, p.y, p.z, h * .09, h * .07, h * .09, shade(col, .72).getHex(), 0, .45, .05);
      for (let i = 0; i < 21; i++) { const a = rnd(0, TAU), e = rnd(-.8, 1.45), d = h * .2 * rnd(.6, 1.05); leaf(b, V(p.x + Math.cos(a) * Math.cos(e) * d, p.y + Math.sin(e) * d * .8, p.z + Math.sin(a) * Math.cos(e) * d), h * .053, shade(col, rnd(.85, 1.3)), .2); } }
  }
  function bird(b, x, y, z, ry, col = pick([0xf4f0e8, 0x2c3040, 0xc86a40, 0x4a78b0])) {
    const F = V(Math.sin(ry), 0, Math.cos(ry)), at = (f, u, s = 0) => V(x, y + u, z).addScaledVector(F, f).add(V(F.z * s, 0, -F.x * s));
    lump(b, x, y + .24, z, .2, .2, .2, col, 0, .1); lump(b, at(.2, .46).x, y + .46, at(.2, .46).z, .12, .12, .12, col, 0, .05);
    tri(b, at(.3, .47, .05), at(.46, .44), at(.3, .47, -.05), 0xe8a030);
    tri(b, at(-.1, .3, .1), at(-.5, .34), at(-.1, .3, -.1), shade(col, .75));
    for (const s of [-1, 1]) { tri(b, at(.1, .32, s * .18), at(-.34, .2, s * .24), at(-.1, .2, s * .17), shade(col, .6)); rod(b, at(0, .1, s * .07), at(.02, -.02, s * .07), .018, .018, 0xd89040, 3); }
  }
  // a root or a vine hanging from p, outward along out
  function hang(b, p, out, len, thick, col, leaves = 0) {
    const pts = [p.clone().addScaledVector(out, -.4).add(V(0, .1, 0)), p.clone().addScaledVector(out, .35).add(V(0, -.2, 0))];
    for (let i = 1; i <= 5; i++) { const k = i / 5; pts.push(p.clone().addScaledVector(out, .45 - k * .4 + Math.sin(k * 5 + p.x) * .18).add(V(rnd(-.12, .12), -len * k, rnd(-.12, .12)))); }
    path(b, pts, thick, thick * .2, col, 3, 0, leaves ? .5 : .15);
    for (let i = 0; i < leaves; i++) { const k = rnd(.05, .98) * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), q = pts[j].clone().lerp(pts[j + 1], k - j).add(V(rnd(-.18, .18), 0, rnd(-.18, .18)));
      leaf(b, q, rnd(.12, .24), shade(pick(GREENS), rnd(.9, 1.4)), .15 + k / pts.length * .5); }
  }

  // ---------------------------------------------------------------- lights (windows, lamps, runes, mushrooms): colour × how bright the night lets them
  const glow = bag();
  const G = { tri: (b, p, q, r, col) => tri(b, p, q, r, col) };

  // ---------------------------------------------------------------- water: falling ribbons and soft puffs of mist (or smoke)
  const bagW = () => ({ p: [], uv: [], w: [] });
  const geoW = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(b.w, 4)); g.computeBoundingSphere(); return g; };
  const wv = (b, p, u, v, w) => { b.p.push(p.x, p.y, p.z); b.uv.push(u, v); b.w.push(...w); };
  function fall(b, from, out, len, width) {                                 // w = (0, phase, 0, 0)
    const side = V(-out.z, 0, out.x), n = 12, ph = rnd(0, 9);
    const at = k => from.clone().addScaledVector(out, Math.sqrt(k) * len * .09).add(V(0, -len * k, 0));
    for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, wa = width * (.45 + a * 1.4), wc = width * (.45 + c * 1.4), P = at(a), Q = at(c);
      const A = P.clone().addScaledVector(side, -wa / 2), B = P.clone().addScaledVector(side, wa / 2), D = Q.clone().addScaledVector(side, -wc / 2), E = Q.clone().addScaledVector(side, wc / 2);
      for (const [p, u, v] of [[A, 0, a], [B, 1, a], [E, 1, c], [A, 0, a], [E, 1, c], [D, 0, c]]) wv(b, p, u, v, [0, ph, 0, 0]); }
    for (let i = 0; i < 9; i++) puff(b, at(rnd(.72, 1.08)).add(V(rnd(-1, 1) * width * 2, 0, rnd(-1, 1) * width * 2)), width * rnd(2.2, 4.5), 1);
  }
  function puff(b, p, size, kind) {                                          // w = (kind 1 mist · 2 smoke, phase, size, 0)
    const ph = rnd(0, 9);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) wv(b, p, u, v, [kind, ph, size, 0]);
  }
  const WU = { uT: { value: 0 }, uLight: { value: C(0xffffff) } };
  const waterMat = new THREE.ShaderMaterial({ uniforms: WU, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `#include <batching_pars_vertex>
      attribute vec4 aW; uniform float uT; varying vec2 vUv; varying vec4 vW; varying float vFar;
      void main(){
        #include <batching_vertex>
        mat4 mm = modelViewMatrix;
        #ifdef USE_BATCHING
          mm = mm*batchingMatrix;
        #endif
        vec3 p = position; float size = aW.z;
        if (aW.x > 1.5) { float a = fract(uT*.045 + aW.y); p.y += a*9.; p.x += a*a*4.; size *= .5 + a*1.8; }          // smoke climbs and drifts
        vec4 v = mm*vec4(p, 1.);
        if (aW.x > .5) v.xy += (uv - .5)*size*(1. + .12*sin(uT*.4 + aW.y));
        vUv = uv; vW = aW; vFar = -v.z; gl_Position = projectionMatrix*v; }`,
    fragmentShader: `uniform float uT; uniform vec3 uLight; varying vec2 vUv; varying vec4 vW; varying float vFar;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){
        float a; vec3 c = uLight;
        if (vW.x < .5) { float s = n(vec2(vUv.x*7. + vW.y, vUv.y*9. - uT*1.6))*.65 + n(vec2(vUv.x*17., vUv.y*26. - uT*3.3))*.35;
          a = smoothstep(.25, .85, s)*smoothstep(0., .25, vUv.x)*smoothstep(1., .75, vUv.x)*(1. - smoothstep(.45, 1., vUv.y))*.95 + .2*(1. - vUv.y)*smoothstep(0., .4, vUv.x)*smoothstep(1., .6, vUv.x); }
        else { float r = length(vUv - .5)*2.; a = smoothstep(1., .1, r)*(.55 + .45*n(vUv*4. + vW.y + uT*.12))*.2;
          if (vW.x > 1.5) { float q = fract(uT*.045 + vW.y); c = mix(vec3(.05, .045, .045), uLight*.35, q); a *= 2.6*smoothstep(0., .1, q)*(1. - q); } }
        gl_FragColor = vec4(c, a*(1. - smoothstep(230., 420., vFar)*.7));
        #include <colorspace_fragment>
      }` });

  const NU = { uT: { value: 0 } };
  const thingMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .86, side: THREE.DoubleSide });
  thingMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, NU);
    sh.vertexShader = 'attribute float aS; uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = position.x*.71 + position.z*.53;
      #ifdef USE_BATCHING
        ph += batchingMatrix[3].x*.3;
      #endif
      transformed.x += sin(uT*1.1 + ph)*.22*aS; transformed.z += cos(uT*.8 + ph*1.3)*.17*aS; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*.1;'); };
  const lightU = { uL: { value: 1 } };
  const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  lightMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, lightU); sh.fragmentShader = 'uniform float uL;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= uL;'); };

  // ================================================================ what every island carries: grass over the edge, roots, vines, a few trees, birds, water
  const out = p => V(p.x, 0, p.z).normalize();
  const spots = (s, n, lo, hi, avoid = []) => {                              // free places on top, not too close to each other
    const got = [];
    for (let t = 0; t < n * 30 && got.length < n; t++) { const a = rnd(0, TAU), rim = s.land.rim(a), k = Math.sqrt(rnd(lo * lo, hi * hi)), x = rim.x * k, z = rim.z * k;
      if (got.some(q => Math.hypot(q.x - x, q.z - z) < 1.6) || avoid.some(q => Math.hypot(q.x - x, q.z - z) < (q.r || 1.5))) continue;
      got.push({ x, z, y: s.land.top(x, z), a }); }
    return got;
  };
  function nature(s, what) {
    reseed(s.i + 200);
    const b = bag(), f = bag(), w = bagW(), r = s.r, bare = what === 'bare';   // f: the fine things, only near
    const n = Math.round(r * (bare ? 6 : 13));
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.05, .05); if (noise(a * 3, s.sd) < .28) continue;
      const p = s.land.rim(a).multiplyScalar(rnd(.9, 1)); p.y = s.land.top(p.x, p.z); tuft(i % 3 ? f : b, p, rnd(.45, 1.1), out(p), pick(GREENS)); }
    for (let i = 0; i < r * 1.5; i++) { const a = rnd(0, TAU), p = s.land.rim(a); hang(i % 2 ? f : b, p, out(p), rnd(.2, i % 7 ? .6 : 1.25) * r, rnd(.09, .22), shade(0x5a4632, rnd(.7, 1.25))); }
    for (let i = 0; i < r; i++) { const a = rnd(0, TAU), p = s.land.rim(a); hang(f, p, out(p), rnd(.2, .9) * r, .045, C(0x46602a), Math.round(rnd(14, 34))); }
    for (const p of spots(s, Math.round(r * 1.3), .5, .92)) rnd() < .5 ? bush(b, p.x, p.y - .15, p.z, rnd(.45, 1.1)) : lump(b, p.x, p.y, p.z, rnd(.3, 1), rnd(.2, .55), rnd(.3, 1), pick([0x6a6258, 0x80766a, 0x567030]), 0, .45);
    for (let i = 0; i < 3 + r / 4; i++) { const a = rnd(0, TAU), p = s.land.rim(a).multiplyScalar(.97); bird(b, p.x, s.land.top(p.x, p.z) + .05, p.z, a + rnd(-.8, .8)); }
    if (s.i % 4 !== 3) { const a = [1.9, 1.1, 2.4, 1.4][s.i % 4] + (s.i > 6 ? .5 : 0), p = s.land.rim(a).multiplyScalar(.95); p.y = s.land.top(p.x, p.z) - .1;
      const q = p.clone().addScaledVector(out(p), r * .12); fall(w, q, out(p), r * rnd(2.1, 2.9), r * .12);
      // the spring: a small pool and the stream to the edge
      const pool = p.clone().multiplyScalar(.55); pool.y = s.land.top(pool.x, pool.z) + .12; lump(b, pool.x, pool.y, pool.z, r * .09, .08, r * .09, 0x3f8ca0, 1, .2);
      const way = [0, .25, .5, .75, 1].map(k => { const v = pool.clone().lerp(p, k); v.y = s.land.top(v.x, v.z) + .14; return v; }); way.push(q.clone());
      const side = V(-out(p).z, 0, out(p).x).multiplyScalar(r * .025);
      for (let i = 0; i + 1 < way.length; i++) quad(b, way[i].clone().add(side), way[i].clone().sub(side), way[i + 1].clone().sub(side), way[i + 1].clone().add(side), 0x5fb0c0); }
    return { things: geo(b), fine: geo(f), water: w.p.length ? geoW(w) : null };
  }

  // ================================================================ per set
  // a little house with its own garden: stone footing, walls, timber, pitched roof with eaves, chimney, door, lit windows with frames and flower boxes
  function house(b, l, x, y, z, ry, w, d, h, wall, roof) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), P = (u, v, q) => V(u, v, q).applyMatrix4(m), B = (bb, u, v, q, sx, sy, sz, col, rz = 0) => { const c = P(u, v, q); box(bb, c.x, c.y, c.z, sx, sy, sz, col, ry, 0, rz); };
    B(b, 0, -.15, 0, w + .35, .9, d + .35, 0x8a8076);
    B(b, 0, .3 + h / 2, 0, w, h, d, wall);
    const top = .3 + h, ridge = top + d * .45, e = d / 2 + .4, ex = w / 2 + .35, rc = shade(roof, rnd(.85, 1.1));
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const k0 = i / 4, k1 = (i + 1) / 4 + .04, yy = k => lerp(top - .2, ridge, k) + (i % 2) * .03, zz = k => s * lerp(e, 0, Math.min(1, k));
          quad(b, P(-ex, yy(k0), zz(k0)), P(ex, yy(k0), zz(k0)), P(ex, yy(k1) + .09, zz(k1)), P(-ex, yy(k1) + .09, zz(k1)), shade(rc.getHex(), i % 2 ? .86 : 1.08)); }
      tri(b, P(s * w / 2, top, -d / 2), P(s * w / 2, ridge - .12, 0), P(s * w / 2, top, d / 2), wall); }
    B(b, 0, ridge + .08, 0, w + .75, .16, .22, shade(roof, .6).getHex());
    B(b, w * .26, ridge, -d * .2, .42, 1.1, .42, 0x8a5a48); B(b, w * .26, ridge + .6, -d * .2, .54, .14, .54, 0x4a3830);
    for (const s of [-1, 1]) { B(b, s * (w / 2 - .06), .3 + h / 2, d / 2 + .02, .14, h, .08, 0x5a3c28); } B(b, 0, top - .08, d / 2 + .02, w, .14, .08, 0x5a3c28);
    B(b, -w * .2, .3 + .65, d / 2 + .04, .75, 1.3, .1, pick([0x7a3c28, 0x2f5a66, 0x56703a])); B(b, -w * .2, .15, d / 2 + .5, 1.1, .2, .7, 0xa09484);
    const win = (u, v, q, side) => { const sx = side ? .08 : .72, sz = side ? .72 : .08, o = side ? [Math.sign(u) * .03, 0] : [0, Math.sign(q) * .03];
      B(b, u, v, q, side ? .06 : .9, .9, side ? .9 : .06, 0xf0e4cc); B(l, u + o[0], v, q + o[1], sx, .72, sz, rnd() < .8 ? 0xffc468 : 0xffe2a8);
      B(b, u + o[0] * 2.2, v, q + o[1] * 2.2, side ? .05 : .08, .74, side ? .08 : .05, 0x6a4a30); B(b, u + o[0] * 2.2, v, q + o[1] * 2.2, side ? .05 : .74, .07, side ? .74 : .05, 0x6a4a30);
      B(b, u + o[0] * 4, v - .55, q + o[1] * 4, side ? .26 : .95, .18, side ? .95 : .26, 0x8a5a38);
      for (let i = 0; i < 6; i++) { const t = -.35 + i * .14, p = P(u + o[0] * 4.5 + (side ? 0 : t), v - .4, q + o[1] * 4.5 + (side ? t : 0)); lump(b, p.x, p.y, p.z, .09, .09, .09, i % 2 ? pick([0xe0486a, 0xf0b030, 0xf4f0ff]) : 0x4a7428, 0, .2); } };
    win(w * .24, .3 + h * .42, d / 2 + .04); for (const s of [-1, 1]) win(s * (w / 2 + .03), .3 + h * .5, .1, true); win(0, .3 + h * .5, -d / 2 - .04);
    if (h > 2.6) win(-w * .22, .3 + h * .78, d / 2 + .04);
  }
  function lampPost(b, l, x, y, z, h = 1.9) { rod(b, V(x, y - .2, z), V(x, y + h, z), .09, .07, 0x3c3430, 5); box(l, x, y + h + .18, z, .3, .36, .3, 0xffd088); box(b, x, y + h + .45, z, .52, .12, .52, 0x3c3430); }
  const fence = (b, pts) => { for (let i = 0; i < pts.length; i++) { const p = pts[i]; box(b, p.x, p.y + .35, p.z, .12, .8, .12, 0xc8b490);
    if (i) for (const h of [.35, .62]) rod(b, pts[i - 1].clone().add(V(0, h, 0)), p.clone().add(V(0, h, 0)), .045, .045, 0xd8c4a0, 4); } };

  const THEMES = {
    dachgarten(s, b, l) {
      const r = s.r, avoid = s.post ? [{ x: s.post[0], z: s.post[1], r: 2.4 }] : [], homes = [];
      const free = (x, z, rr) => !homes.some(q => Math.hypot(q.x - x, q.z - z) < rr) && !avoid.some(q => Math.hypot(q.x - x, q.z - z) < q.r);
      const walls = [0xe8c8a0, 0xf0dcc0, 0xd89870, 0xa8c0c0, 0xc8a8c0, 0xf4ead4], roofs = [0xb0483a, 0x8a3c34, 0x4a6a78, 0x6a5a40, 0xc0603c];
      // houses round a small square, doors turned to it
      const want = Math.round(r * .5);
      for (let t = 0; t < 200 && homes.length < want; t++) { const a = t * 2.4 + s.i, d = r * (.22 + (t % 7) / 7 * .5), x = Math.cos(a) * d, z = Math.sin(a) * d * (s.form === 'lang' ? .5 : 1);
        const rim = s.land.rim(Math.atan2(z, x)); if (Math.hypot(x, z) > Math.hypot(rim.x, rim.z) - 2.1 || !free(x, z, 3.9)) continue;
        const w = rnd(2.4, 3.4), dp = rnd(2.1, 2.7), h = rnd(1.8, 2.5) + (homes.length % 4 === 1 ? 1.6 : 0), y = s.land.top(x, z), ry = Math.atan2(-x, -z) + rnd(-.35, .35);
        house(b, l, x, y, z, ry, w, dp, h, pick(walls), pick(roofs)); homes.push({ x, z, y, ry, d: dp }); }
      // paths from every door to the square, lamps beside them
      homes.forEach((hm, i) => { const n = Math.max(3, Math.round(Math.hypot(hm.x, hm.z) / .65)); for (let k = 0; k < n; k++) { const u = k / n, x = hm.x * u + Math.sin(u * 5 + i) * .35, z = hm.z * u + Math.cos(u * 4 + i) * .25;
          if (free(x, z, 1.7) || k < n - 3) lump(b, x, s.land.top(x, z) + .03, z, rnd(.28, .45), .09, rnd(.28, .45), pick([0xc8bca8, 0xb0a490, 0xd8ccb4]), 0, .25); }
        if (i % 2 === 0) { const x = hm.x * .55 + 1, z = hm.z * .55; if (free(x, z, 1.6)) lampPost(b, l, x, s.land.top(x, z), z); } });
      lampPost(b, l, 0, s.land.top(0, 0), 0, 2.4);
      // gardens: beds in rows, fences; a washing line; trees at the rim
      const beds = spots(s, Math.round(r / 4) + 1, .35, .75, homes.map(h => ({ x: h.x, z: h.z, r: 3 })).concat(avoid));
      for (const g of beds) { const a = rnd(0, TAU), c = Math.cos(a), sn = Math.sin(a), at = (u, v) => V(g.x + c * u - sn * v, 0, g.z + sn * u + c * v);
        for (let row = -1; row <= 1; row++) { const p = at(0, row * .5); box(b, p.x, g.y + .08, p.z, 2, .22, .3, 0x5a3c26, -a); for (let i = 0; i < 7; i++) { const q = at(-.85 + i * .28, row * .5); lump(b, q.x, g.y + .28, q.z, .12, .14, .12, pick([0x6a9a30, 0x88b040, row ? 0x6a9a30 : 0xe86838]), 0, .3); } }
        const F = [[-1.3, -.85], [-.4, -.95], [.5, -.95], [1.3, -.85], [1.35, 0], [1.3, .85], [.4, .95]].map(([u, v]) => { const p = at(u, v); p.y = s.land.top(p.x, p.z); return p; }); fence(b, F); }
      const wash = spots(s, 1, .45, .65, homes.map(h => ({ x: h.x, z: h.z, r: 2.8 })).concat(avoid))[0];
      if (wash) { const a = wash.a + PI / 2, A = V(wash.x - Math.cos(a) * 1.9, wash.y, wash.z - Math.sin(a) * 1.9), B = V(wash.x + Math.cos(a) * 1.9, wash.y, wash.z + Math.sin(a) * 1.9);
        for (const p of [A, B]) rod(b, p.clone().add(V(0, -.4, 0)), p.clone().add(V(0, 2, 0)), .08, .06, 0x8a6a44, 5);
        rod(b, A.clone().add(V(0, 1.95, 0)), B.clone().add(V(0, 1.95, 0)), .02, .02, 0xd8d0c0, 3);
        for (let i = 0; i < 5; i++) { const k = .12 + i * .17, p = A.clone().lerp(B, k), q = A.clone().lerp(B, k + .12), c = pick([0xf4f4f0, 0xd84850, 0x4878b8, 0xf0c040, 0x58a878]), hh = rnd(.55, .95);
          p.y += 1.94; q.y += 1.94; tri(b, p, q, q.clone().add(V(0, -hh, 0)), c, 0, 0, .25); tri(b, p, q.clone().add(V(0, -hh, 0)), p.clone().add(V(0, -hh, 0)), c, 0, .25, .25); } }
      for (const p of spots(s, Math.round(r * .55), .55, .9, homes.map(h => ({ x: h.x, z: h.z, r: 2.8 })).concat(avoid))) tree(b, p.x, p.y, p.z, rnd(2.8, 5), pick(['laub', 'laub', 'kirsche', 'kiefer']));
      for (const p of spots(s, Math.round(r * 2), .2, .93, homes.map(h => ({ x: h.x, z: h.z, r: 1.9 })))) lump(b, p.x, p.y + .12, p.z, .13, .13, .13, pick([0xf06080, 0xffd050, 0xf4f0ff, 0xb080e0]), 0, .3);
      // the landing of the rope bridge
      if (s.bridge !== undefined) { const p = s.land.rim(s.bridge).multiplyScalar(.9), o = out(p); box(b, p.x, s.land.top(p.x, p.z) + .06, p.z, 2.6, .2, 3.4, 0x9a6a40, -Math.atan2(o.z, o.x));
        for (const sd of [-1, 1]) lampPost(b, l, p.x + o.x * .6 - o.z * sd * 1.9, s.land.top(p.x, p.z), p.z + o.z * .6 + o.x * sd * 1.9, 1.5); }
    },
    trommeln(s, b, l) {
      const r = s.r;
      // a ring of standing stones with carved signs that glow, moss on their heads
      const n = 4 + s.i % 3;
      for (let i = 0; i < n; i++) { const a = i / n * TAU + s.i, d = r * (s.form === 'doppel' ? .24 : .46), cx = s.form === 'doppel' ? -r * .42 : 0, x = cx + Math.cos(a) * d, z = Math.sin(a) * d * (s.form === 'lang' ? .55 : 1), y = s.land.top(x, z);
        const h = r * rnd(.24, .44), w = r * rnd(.09, .13), ry = Math.atan2(cx - x, -z) + rnd(-.25, .25), tilt = rnd(-.08, .08), F = V(Math.sin(ry), 0, Math.cos(ry)), S = V(F.z, 0, -F.x);
        const col = pick([0x8a8478, 0x767268, 0x9a9282]), corner = (u, k) => V(x, y - .5, z).addScaledVector(S, u * w * (1 - k * .35)).add(V(tilt * h * k, (h + .5) * k, 0));
        const ring = [[-1, .34], [1, .34], [1, -.34], [-1, -.34]], P = (j, k) => corner(ring[j][0], k).addScaledVector(F, ring[j][1] * w);
        for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const g = q => q === 4 ? 1 : q / 4; quad(b, P(j, g(k)), P((j + 1) % 4, g(k)), P((j + 1) % 4, g(k + 1)), P(j, g(k + 1)), shade(col, rnd(.82, 1.15))); }
        const tip = corner(rnd(-.4, .4), 1.1); for (let j = 0; j < 4; j++) tri(b, P(j, 1), P((j + 1) % 4, 1), tip, shade(col, 1.1));
        lump(b, tip.x, tip.y - h * .08, tip.z, w * .8, w * .35, w * .5, 0x4f6e2a, 0, .5);
        // the rune: a stave with a few twigs, cut into the face towards the middle
        const at = (u, v) => V(x, y, z).addScaledVector(S, u * w).add(V(tilt * h * v, h * v, 0)).addScaledVector(F, w * .39), col2 = pick([0x6ff0e0, 0x9affc8, 0xffc060]);
        const cut = (u0, v0, u1, v1) => { const p = at(u0, v0), q = at(u1, v1), e = q.clone().sub(p).cross(F).normalize().multiplyScalar(w * .07); quad(l, p.clone().add(e), p.clone().sub(e), q.clone().sub(e), q.clone().add(e), col2); };
        const u = rnd(-.15, .15); cut(u, .2, u, .76); for (let j = 0; j < 3; j++) { const v = .3 + j * .16 + rnd(-.03, .03), sd = rnd() < .5 ? -1 : 1; cut(u, v, u + sd * rnd(.3, .5), v + rnd(-.04, .12)); if (rnd() < .4) cut(u, v + .06, u - sd * .3, v + .12); }
        lump(b, x, y, z, w * 1.5, w * .4, w * 1.1, 0x52702c, 0, .5); }
      // glowing mushrooms in clusters, moss cushions, a few dark pines, a small fire bowl in the middle
      for (const p of spots(s, Math.round(r * .9), .3, .93)) { const c = pick([0x58e8d0, 0x80c8ff, 0xc890ff, 0xffb060]);
        for (let i = 0; i < 4; i++) { const x = p.x + rnd(-.7, .7), z = p.z + rnd(-.7, .7), y = s.land.top(x, z), h = rnd(.25, .9) * (i ? .7 : 1.3), cr = h * rnd(.35, .6);
          rod(b, V(x, y - .1, z), V(x, y + h, z), h * .09, h * .07, 0xe8e0cc, 4);
          for (let j = 0; j < 7; j++) { const a0 = j / 7 * TAU, a1 = (j + 1) / 7 * TAU, rimP = a => V(x + Math.cos(a) * cr, y + h - cr * .12, z + Math.sin(a) * cr);
            tri(l, rimP(a0), V(x, y + h + cr * .5, z), rimP(a1), shade(c, .8)); tri(b, rimP(a1), V(x, y + h, z), rimP(a0), 0xd8d0bc); } } }
      for (const p of spots(s, Math.round(r * 2.4), .15, .95)) lump(b, p.x, p.y - .05, p.z, rnd(.4, 1.1), rnd(.15, .4), rnd(.4, 1.1), pick([0x4a6c24, 0x5c7e2c, 0x6a8a30]), 1, .35);
      for (const p of spots(s, Math.round(r * .3), .65, .9)) tree(b, p.x, p.y, p.z, rnd(3, 5.5), 'kiefer');
      const cx = s.form === 'doppel' ? -r * .42 : 0, y = s.land.top(cx, 0); rod(b, V(cx, y - .2, 0), V(cx, y + .6, 0), r * .05, r * .085, 0x6a625a, 8);
      for (let i = 0; i < 6; i++) { const a = i * 1.05, d = r * .035; tri(l, V(cx + Math.cos(a) * d, y + .6, Math.sin(a) * d), V(cx, y + .9 + rnd(.3, 1), 0), V(cx + Math.cos(a + 1.4) * d, y + .6, Math.sin(a + 1.4) * d), pick([0xff7a20, 0xffb040])); }
      for (let i = 0; i < r * .8; i++) { const a = rnd(0, TAU), p = s.land.rim(a); hang(b, p, out(p), rnd(.6, 1.6) * r, rnd(.12, .26), shade(0x4a3624, rnd(.8, 1.2))); }
    },
    maschinen(s, b, l, w) {
      const r = s.r, rust = () => pick([0x8a4a2a, 0x74402a, 0x9a5c30, 0x5e4a40]), steel = 0x4a4a50;
      // smokestacks with bands and a red lamp, smoke drifting off
      const stacks = spots(s, 1 + Math.round(r / 6), .1, .6);
      stacks.forEach((p, i) => { const h = r * rnd(.7, 1.25) * (i ? .7 : 1), w0 = r * .09;
        rod(b, V(p.x, p.y - .5, p.z), V(p.x, p.y + h, p.z), w0, w0 * .7, pick([0x8a4a38, 0x6a3a30, 0x5a5050]), 10);
        for (const k of [.25, .55, .9, 1]) rod(b, V(p.x, p.y + h * k, p.z), V(p.x, p.y + h * k + .25, p.z), w0 * (1.12 - k * .3), w0 * (1.12 - k * .3), steel, 10);
        box(l, p.x, p.y + h + .4, p.z, .22, .22, .22, 0xff3020);
        for (let j = 0; j < 7; j++) puff(w, V(p.x, p.y + h + .4, p.z), r * .16, 2); });
      // sheds with lit windows
      for (const p of spots(s, Math.round(r / 4), .25, .7, stacks.map(q => ({ x: q.x, z: q.z, r: 2.6 })))) { const ry = rnd(0, TAU), bw = rnd(2.2, 3.6), bh = rnd(1.2, 2.2);
        box(b, p.x, p.y + bh / 2 - .2, p.z, bw, bh + .4, 2, pick([0x6a5a50, 0x7a6658, 0x505860]), ry); box(b, p.x, p.y + bh + .08, p.z, bw + .3, .16, 2.3, rust(), ry);
        for (const k of [-.28, .12]) box(l, p.x + Math.cos(ry) * k * bw + Math.sin(ry) * 1.03, p.y + bh * .55, p.z - Math.sin(ry) * k * bw + Math.cos(ry) * 1.03, .5, .45, .05, 0xffa040, ry); }
      // pipes running across and dropping over the edge, with flanges and valve wheels
      for (let i = 0; i < 4; i++) { const a = rnd(0, TAU), e = s.land.rim(a), o = out(e), from = V(rnd(-.2, .2) * r, 0, rnd(-.2, .2) * r); from.y = s.land.top(from.x, from.z);
        const rr = rnd(.14, .3), col = rust(), pts = [from, from.clone().add(V(0, .7, 0)), from.clone().lerp(e, .55).setY(s.land.top(from.x * .45 + e.x * .55, from.z * .45 + e.z * .55) + .75), e.clone().addScaledVector(o, .5).add(V(0, .5, 0)), e.clone().addScaledVector(o, .7).add(V(0, -r * rnd(.3, .8), 0))];
        for (let j = 0; j + 1 < pts.length; j++) { rod(b, pts[j], pts[j + 1], rr, rr, col, 7); lump(b, pts[j + 1].x, pts[j + 1].y, pts[j + 1].z, rr * 1.45, rr * 1.45, rr * 1.45, steel, 0, 0); }
        const m = pts[2].clone().add(V(0, rr + .3, 0)); for (let k = 0; k < 8; k++) { const a0 = k / 8 * TAU, a1 = (k + 1) / 8 * TAU; rod(b, m.clone().add(V(Math.cos(a0) * .4, 0, Math.sin(a0) * .4)), m.clone().add(V(Math.cos(a1) * .4, 0, Math.sin(a1) * .4)), .05, .05, 0xc03828, 4); }
        rod(b, pts[2], m, .06, .06, steel, 4); }
      // what is left of a crane: a lattice mast, the broken jib, a hook on its cable
      const c = spots(s, 1, .5, .72)[0]; if (c) { const H = r * .95, d = out(V(c.x, 0, c.z)), Y = 0xc89030;
        const leg = (k, h) => V(c.x + (k & 1 ? .45 : -.45), c.y - .3 + h, c.z + (k & 2 ? .45 : -.45));
        for (let k = 0; k < 4; k++) rod(b, leg(k, 0), leg(k, H), .09, .09, Y, 4);
        for (let j = 0; j < 7; j++) for (const [u, v] of [[0, 1], [1, 3], [3, 2], [2, 0]]) rod(b, leg(u, j * H / 7), leg(v, (j + 1) * H / 7), .045, .045, Y, 3);
        const top = V(c.x, c.y + H, c.z), tip = top.clone().addScaledVector(d, r * .62).add(V(0, r * .06, 0));
        for (const o of [-.35, .35]) rod(b, top.clone().add(V(o, 0, -o)), tip, .08, .05, Y, 4); rod(b, top.clone().add(V(0, 1.2, 0)), tip, .02, .02, 0x202020, 3); rod(b, top, top.clone().add(V(0, 1.2, 0)), .08, .08, Y, 4);
        const hook = tip.clone().add(V(0, -r * .55, 0)); rod(b, tip, hook, .025, .025, 0x202020, 3, 0, .3); box(b, hook.x, hook.y - .3, hook.z, .5, .6, .5, rust());
        box(l, tip.x, tip.y + .2, tip.z, .2, .2, .2, 0xffc040); }
      // a rusty platform jutting over the void on struts, with a railing
      const a = rnd(0, TAU), e = s.land.rim(a), o = out(e), t = V(-o.z, 0, o.x), y = s.land.top(e.x, e.z) + .1, c0 = e.clone().addScaledVector(o, 1).setY(y);
      box(b, c0.x, y, c0.z, 3.4, .18, 3, rust(), -Math.atan2(o.z, o.x));
      for (const k of [-1, 1]) { const q = c0.clone().addScaledVector(t, k * 1.4).addScaledVector(o, 1.4); rod(b, q, e.clone().addScaledVector(o, -1).addScaledVector(t, k * 1.2).add(V(0, -2.6, 0)), .1, .1, steel, 4);
        for (const u of [-1.4, 0, 1.4]) { const p = c0.clone().addScaledVector(t, k * 1.45).addScaledVector(o, u); rod(b, p, p.clone().add(V(0, 1, 0)), .04, .04, steel, 3); }
        rod(b, c0.clone().addScaledVector(t, k * 1.45).addScaledVector(o, -1.4).add(V(0, 1, 0)), c0.clone().addScaledVector(t, k * 1.45).addScaledVector(o, 1.4).add(V(0, 1, 0)), .05, .05, 0xc89030, 4); }
      for (const p of spots(s, Math.round(r), .2, .9)) rnd() < .5 ? rod(b, V(p.x, p.y - .1, p.z), V(p.x, p.y + .9, p.z), .4, .4, pick([0xa04030, 0x3a6070, 0xb08830]), 9) : lump(b, p.x, p.y, p.z, rnd(.4, .9), rnd(.2, .45), rnd(.4, .9), rust(), 0, .7);
    },
    club(s, b, l) {
      const r = s.r, NEON = [0xff3ca0, 0x30e0ff, 0x9a60ff, 0xffb030];
      const blocks = spots(s, Math.round(r / 3.2), .1, .66);
      blocks.forEach((p, i) => { const bw = rnd(2.4, 3.8), bd = rnd(2.2, 3.2), bh = rnd(1.4, 3.6), ry = Math.round(rnd(0, 3)) * PI / 2 + .3, col = pick([0x565660, 0x66606a, 0x4a4e5a, 0x70686a]), neon = NEON[(s.i + i) % 4];
        const m = new THREE.Matrix4().makeRotationY(ry).setPosition(p.x, p.y, p.z), P = (u, v, q) => V(u, v, q).applyMatrix4(m), B = (bb, u, v, q, sx, sy, sz, c) => { const o = P(u, v, q); box(bb, o.x, o.y, o.z, sx, sy, sz, c, ry); };
        B(b, 0, bh / 2 - .4, 0, bw, bh + .8, bd, col);
        for (const k of [-1, 1]) { B(b, 0, bh + .14, k * (bd / 2 - .08), bw + .12, .3, .2, 0x38343c); B(b, k * (bw / 2 - .08), bh + .14, 0, .2, .3, bd - .2, 0x38343c); }
        for (let y = .5; y + .5 < bh; y += .85) for (let u = -bw / 2 + .5; u < bw / 2 - .3; u += .75) for (const k of [-1, 1]) if (rnd() < .5) B(l, u, y, k * (bd / 2 + .02), .38, .46, .04, pick([0xffd090, 0x80c8ff, 0xffa860]));
        if (i % 2 === 0) { const t = .09; for (const k of [-1, 1]) { B(l, 0, bh + .32, k * (bd / 2 - .02), bw, t, t, neon); B(l, k * (bw / 2 - .02), bh + .32, 0, t, t, bd, neon); } }
        if (i === 0) {                                                        // the water tank on its stilts
          for (const u of [-.7, .7]) for (const q of [-.7, .7]) rod(b, P(u, bh, q), P(u * .8, bh + 1.3, q * .8), .08, .08, 0x34302c, 4);
          rod(b, P(0, bh + 1.3, 0), P(0, bh + 3, 0), .95, .95, 0x8a5a38, 12); for (const y of [1.55, 2.2, 2.8]) rod(b, P(0, bh + y, 0), P(0, bh + y + .09, 0), 1, 1, 0x34302c, 12); rod(b, P(0, bh + 3, 0), P(0, bh + 3.75, 0), 1.12, .05, 0x4a3a34, 12); }
        else { for (let j = 0; j < 2; j++) B(b, rnd(-.3, .3) * bw, bh + .3, rnd(-.25, .25) * bd, .7, .55, .6, 0x9a9ca4);
          const top = P(bw * .3, bh + rnd(1.6, 3.4), bd * .2); rod(b, P(bw * .3, bh, bd * .2), top, .05, .025, 0xb0b4bc, 4); for (let j = 1; j < 4; j++) B(b, bw * .3, bh + j * .55, bd * .2, .8 - j * .15, .03, .03, 0xb0b4bc); box(l, top.x, top.y, top.z, .14, .14, .14, 0xff3020); } });
      // neon frames standing free, without lettering
      for (const p of spots(s, 2, .55, .85, blocks.map(q => ({ x: q.x, z: q.z, r: 2.8 })))) { const a = Math.atan2(p.x, p.z), t = V(Math.cos(a), 0, -Math.sin(a)), col = pick(NEON), h = rnd(2.2, 3.6), hw = rnd(.8, 1.4);
        const c = (u, v) => V(p.x, p.y + v, p.z).addScaledVector(t, u); for (const k of [-1, 1]) { rod(b, c(k * hw, -.3), c(k * hw, h), .09, .09, 0x2a2830, 5); rod(l, c(k * (hw - .18), .7), c(k * (hw - .18), h - .2), .05, .05, col, 4); }
        for (const v of [.7, h - .2]) rod(l, c(-hw + .18, v), c(hw - .18, v), .05, .05, col, 4); rod(b, c(-hw, h), c(hw, h), .07, .07, 0x2a2830, 5); }
      // concrete slabs and rebar at the broken edge
      for (let i = 0; i < 6; i++) { const a = rnd(0, TAU), e = s.land.rim(a), o = out(e); box(b, e.x * .95, s.land.top(e.x * .95, e.z * .95), e.z * .95, rnd(1.4, 2.6), .35, rnd(1.2, 2), 0x7a7680, -a, rnd(-.12, .12), rnd(-.12, .12));
        for (let j = 0; j < 3; j++) { const p = e.clone().add(V(rnd(-.6, .6), rnd(-.5, 0), rnd(-.6, .6))); path(b, [p, p.clone().addScaledVector(o, .7), p.clone().addScaledVector(o, 1.1).add(V(rnd(-.2, .2), -rnd(.4, 1.4), rnd(-.2, .2)))], .04, .035, 0x6a3a24, 3); } }
    },
  };
  const NATURE = { maschinen: 'bare', club: 'bare' };

  // ================================================================ batches: one per layer and set, two levels for the rock
  const root = new THREE.Group(); root.name = 'nebeninseln'; scene.add(root);
  function batch(geos, mat, instances, name) {
    let nv = 0, ni = 0, indexed = false; for (const g of geos) { nv += g.attributes.position.count; if (g.index) { ni += g.index.count; indexed = true; } }
    const m = new THREE.BatchedMesh(instances, nv, indexed ? ni : 0, mat); m.name = name; m.frustumCulled = false; m.perObjectFrustumCulled = true; m.sortObjects = mat.transparent; root.add(m);
    return { m, ids: new Map(geos.map(g => [g, m.addGeometry(g)])), add(g) { return m.addInstance(this.ids.get(g)); } };
  }
  const rock = batch([...rockGeos.flat(), ...fragGeos], rockMat, ISLES.length + FRAGS.length, 'felsen');
  ISLES.forEach((s, i) => { s.rock = rock.add(rockGeos[i][0]); s.lod = 0; });
  FRAGS.forEach(f => { f.id = rock.add(fragGeos[f.kind]); });

  // what hangs on the islands for one set (name '' = only nature)
  const sets = {};
  function build(name) {
    const kind = NATURE[name] === 'bare' ? 'bare' : 'gruen', parts = [];
    if (!sets[kind]) { const n = ISLES.map(s => nature(s, kind));
      sets[kind] = { things: batch([...n.map(x => x.things), ...n.map(x => x.fine)], thingMat, ISLES.length * 2, 'natur'), water: batch(n.filter(x => x.water).map(x => x.water), waterMat, ISLES.length, 'wasser'), ids: [] };
      ISLES.forEach((s, i) => { const S = sets[kind]; S.ids[i] = [S.things.add(n[i].things), n[i].water ? S.water.add(n[i].water) : -1, S.things.add(n[i].fine)]; }); }
    if (!THEMES[name]) return;
    const made = ISLES.map(s => { reseed(s.i + 500); const b = bag(), l = bag(), w = bagW(); THEMES[name](s, b, l, w); return [geo(b), l.p.length ? geo(l) : null, w.p.length ? geoW(w) : null]; });
    const S = sets[name] = { things: batch(made.map(x => x[0]), thingMat, ISLES.length, 'set-' + name), light: batch(made.map(x => x[1]).filter(Boolean), lightMat, ISLES.length, 'licht-' + name), ids: [] };
    const smoke = made.map(x => x[2]).filter(Boolean); if (smoke.length) S.water = batch(smoke, waterMat, ISLES.length, 'rauch-' + name);
    ISLES.forEach((s, i) => { S.ids[i] = [S.things.add(made[i][0]), made[i][1] ? S.light.add(made[i][1]) : -1, made[i][2] ? S.water.add(made[i][2]) : -1]; });
  }

  // ================================================================ under the main island: a real mass of rock in place of the smooth cone of 05
  // The underside of the main island shares these textures. Top ring = the island's rim;
  // stays within r 30.8 (16u-flut builds its sand slope from r 30.35 outward)
  const gone = [];
  for (const o of PART_ADDED['05-island']?.island || []) if (o.isMesh && (o.geometry.type === 'ConeGeometry' || o.material === island.userData.veinMat)) gone.push(o);
  for (const o of PART_ADDED['16c-himmel']?.island || []) if (o.isInstancedMesh && (o.count === 420 || o.count === 120)) gone.push(o);   // its boulders and moss balls
  for (const [o, , deep] of window.HIMMEL?.landPlants || []) if (deep === 20) gone.push(o);                                             // and its ring of roots
  for (const o of PART_ADDED['07-world']?.island || []) if (o.isLine && o.material.blending === THREE.NormalBlending && !o.material.vertexColors) gone.push(o);                                                    // and the old vines
  for (const o of PART_ADDED['07-world']?.island || []) if (o.geometry?.type === 'SphereGeometry' && o.geometry.parameters.radius === .22) gone.push(o);   // the glowing tips of those vines
  for (const o of gone) island.remove(o);

  const R0 = 29.5, LIM = 30.8;
  const under = new THREE.Group(); under.name = 'unterseite'; island.add(under);
  const mesh = (g, mat, parent = under) => { const m = new THREE.Mesh(g, mat); parent.add(m); return m; };
  const clampR = o => { for (let i = 0; i < o.p.length; i += 3) { const d = Math.hypot(o.p[i], o.p[i + 2]); if (d > LIM) { o.p[i] *= LIM / d; o.p[i + 2] *= LIM / d; } } return o; };
  let MAIN, fallW, falls;
  {
    reseed(311); const b = bagR();
    const caves = Array.from({ length: 7 }, (_, i) => ({ a: -PI + i * .92 + rnd(-.2, .2), d: rnd(.14, .55), r: rnd(.13, .24) }));
    MAIN = body(b, { r: R0, y: -.75, sd: 41.3, deep: 1.34, p: 1.05, q: .9, bands: 9, step: .2, rough: .22, cracks: [.35, 1.5, 2.4, 3.9, 5.1], crackW: .06, caves, lock: true, lim: LIM, noTop: true, vein: true, nA: 132, nS: 52 });
    for (let i = 0; i < b.p.length / 3; i++) b.k[i * 3] = 2 * (1 - smooth(-b.p[i * 3 + 1], 2, 6));                   // earth at the top
    for (let i = 0; i < 30; i++) { const a = i * 2.4 + rnd(-.3, .3), v = .12 + (i % 10) * .065 + rnd(0, .03), p = MAIN.at(a, v).multiplyScalar(1); p.x *= .9; p.z *= .9;
      spike(b, p.x, p.y, p.z, rnd(2.5, 8) * (1 - v * .4), rnd(.7, 2.1) * (1 - v * .5), 1, i + 40); }                   // hanging pegs
    for (let i = 0; i < 12; i++) { const a = i * 2.1 + rnd(-.3, .3), y = -rnd(12, 34), d = rnd(.86, 1) * (R0 * Math.pow(1 + y / 40, .9) + 5), k = rnd(.5, 1.7); // loose pieces beside
      body(b, { r: k, x: Math.cos(a) * Math.min(d, 34), y, z: Math.sin(a) * Math.min(d, 34), sd: 60 + i, deep: 1.4, hills: .4, bands: 3, step: .45, rough: .45, outline: .8, nA: 11, nT: 3, nS: 7 }); }
    mesh(geoR(b), underMat).name = 'unterfels';
  }
  const surf = (a, v) => { const p = MAIN.at(a, v); return { p, o: out(p) }; };
  function fern(b, p, o, size) {
    for (let i = 0; i < 7; i++) { const a = i * .9 + rnd(0, .5), d = o.clone().multiplyScalar(.7).add(V(Math.cos(a) * .8, rnd(.1, .8), Math.sin(a) * .8)).normalize(), side = V(-d.z, 0, d.x).normalize();
      const at = k => p.clone().addScaledVector(d, size * k).add(V(0, -size * k * k * .75, 0)), col = shade(pick(GREENS), rnd(1, 1.35));
      for (let j = 0; j < 6; j++) { const k = j / 6, q = at(k), n = at(k + .2), ww = size * .17 * (1 - k); tri(b, q.clone().addScaledVector(side, ww), n, q.clone().addScaledVector(side, -ww), col, k * .3, k * .4, k * .3); } }
  }
  function lantern(b, l, p, len) {
    const end = p.clone().add(V(0, -len, 0));
    for (let y = 0; y < len; y += .36) box(b, p.x, p.y - y, p.z, .16, .3, .07, 0x2c2824, (y / .36 % 2) * PI / 2);
    box(b, end.x, end.y, end.z, 1.2, .18, 1.2, 0x3a2c20); box(l, end.x, end.y - .45, end.z, .8, .72, .8, pick([0xffc060, 0xff9840, 0x80f0d8])); box(b, end.x, end.y - .86, end.z, 1, .14, 1, 0x3a2c20);
    for (const x of [-.44, .44]) for (const z of [-.44, .44]) rod(b, V(end.x + x, end.y, end.z + z), V(end.x + x, end.y - .85, end.z + z), .035, .035, 0x3a2c20, 3);
  }
  {
    reseed(523); const b = bag(), l = bag(), w = bagW();
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + rnd(-.04, .04), { p, o } = surf(a, rnd(.01, .1)); hang(b, p, o, rnd(2, i % 6 ? 7 : 15), rnd(.09, .3), shade(0x6a5038, rnd(.7, 1.2))); }
    for (let i = 0; i < 48; i++) { const { p, o } = surf(rnd(0, TAU), rnd(.02, .3)); hang(b, p, o, rnd(2, 9), .06, C(0x4a6a2c), Math.round(rnd(25, 60))); }
    for (let i = 0; i < 80; i++) { const { p, o } = surf(rnd(0, TAU), rnd(.06, .6)); fern(b, p, o, rnd(.8, 2.2)); }
    for (let i = 0; i < 240; i++) { const { p, o } = surf(rnd(0, TAU), Math.pow(rnd(), 2) * .5 + .01); lump(b, p.x, p.y, p.z, rnd(.25, .9), rnd(.15, .5), rnd(.25, .9), pick([0x4a6c24, 0x5c7e2c, 0x728a34]), 0, .5); }
    for (let i = 0; i < 6; i++) { const a = i * 1.1 + .5, { p, o } = surf(a, .1 + (i % 3) * .09), q = p.clone().addScaledVector(o, .5);
      for (let j = 0; j < 44; j++) { const t = rnd(0, TAU), d = V(-Math.sin(t), rnd(-.3, .3), Math.cos(t)).multiplyScalar(.7), c = q.clone().add(V(Math.cos(t) * .8, rnd(-.15, .25), Math.sin(t) * .8)); rod(b, c.clone().sub(d), c.clone().add(d), .04, .03, shade(0x8a6c44, rnd(.7, 1.3)), 3); }
      lump(b, q.x, q.y - .2, q.z, .8, .2, .8, 0x5a4430, 0, .3); for (let j = 0; j < 3; j++) lump(b, q.x + Math.cos(j * 2.1) * .28, q.y + .08, q.z + Math.sin(j * 2.1) * .28, .18, .24, .18, 0xd8ecf0, 0, 0); bird(b, q.x + .7, q.y + .2, q.z, rnd(0, 6)); }
    for (let i = 0; i < 6; i++) { const { p, o } = surf(i * 1.05 + .2, rnd(.05, .16)), q = p.clone().addScaledVector(o, .35); fall(w, q, o.multiplyScalar(.2), rnd(10, 24), rnd(.25, .55)); }
    for (let i = 0; i < 9; i++) { const { p, o } = surf(i / 9 * TAU + .15, .12 + (i % 3) * .11), q = p.clone().addScaledVector(o, .9); rod(b, p.clone().addScaledVector(o, -.6), q, .12, .1, 0x5a4430, 5); lantern(b, l, q, rnd(1.6, 4)); }
    mesh(geo(clampR(b)), thingMat).name = 'unternatur'; mesh(geo(clampR(l)), lightMat).name = 'unterlicht'; fallW = w; falls = mesh(geoW(w), waterMat); falls.name = 'unterwasserfall';
  }

  // what each set fastens into the rock
  function corals(b, l, p, o, size) {
    const col = pick([0xe0486a, 0xf08030, 0x9a58c8, 0xf0c048, 0x40c0b0, 0xf090b0]), kind = pick([0, 0, 0, 1, 2]);
    if (kind === 0) { const twig = (a, d, len, th, depth) => { const e = a.clone().addScaledVector(d, len); rod(b, a, e, th, th * .65, col, 4, 0, .04);
          if (depth) for (let i = 0; i < 2 + (rnd() < .5); i++) twig(e, d.clone().add(V(rnd(-.8, .8), rnd(-.2, .9), rnd(-.8, .8))).normalize(), len * .75, th * .65, depth - 1); else box(l, e.x, e.y, e.z, th * 1.6, th * 1.6, th * 1.6, shade(col, .8)); };
        twig(p, o.clone().add(V(0, .9, 0)).normalize(), size * .5, size * .11, 2); }
    else if (kind === 1) { for (let i = 0; i < 4; i++) { const a = p.clone().addScaledVector(o, .1).add(V(rnd(-.5, .5) * size * .5, rnd(-.3, .1), rnd(-.5, .5) * size * .5)), h = size * rnd(.35, .95), lean = o.clone().multiplyScalar(h * .5).add(V(rnd(-.2, .2) * h, h * .75, rnd(-.2, .2) * h));
          const at = k => a.clone().addScaledVector(lean, k).add(V(0, k * k * h * .25, 0)), R = k => size * (.05 + .08 * Math.sin(k * PI * .8)) * (1 + .18 * Math.sin(k * 19));
          for (let j = 0; j < 4; j++) rod(b, at(j / 4), at((j + 1) / 4), R(j / 4), R((j + 1) / 4), shade(col, .8 + j * .13), 7, 0, 0, false);
          lump(b, at(1).x, at(1).y, at(1).z, R(1) * .7, R(1) * .35, R(1) * .7, shade(col, .35).getHex(), 0, .15); } }
    else { for (let i = 0; i < 3; i++) { const c = p.clone().addScaledVector(o, size * (.35 + i * .1)).add(V(0, i * size * .28, 0)), t = V(-o.z, 0, o.x);
          for (let j = 0; j < 9; j++) { const at = k => { const a = -1.7 + k * .38; return c.clone().addScaledVector(o, Math.cos(a) * size * .7).addScaledVector(t, Math.sin(a) * size * .7).add(V(0, Math.sin(k * 2.3) * .12, 0)); }; tri(b, c.clone().addScaledVector(o, -size * .4), at(j), at(j + 1), shade(col, j % 2 ? .85 : 1.05)); } } }
  }
  function kelp(b, p, len, width) {
    const col = shade(pick([0x4a7a30, 0x6a8a28, 0x2f6a48]), rnd(.9, 1.4)), ph = rnd(0, 6), n = 14;
    const at = k => p.clone().add(V(Math.sin(k * 7 + ph) * .7, -len * k, Math.cos(k * 5 + ph) * .7));
    for (let i = 0; i < n; i++) { const a = at(i / n), c = at((i + 1) / n), s0 = i / n * 1.6, s1 = (i + 1) / n * 1.6, dx = V(width * Math.cos(ph + i * .5), 0, width * Math.sin(ph + i * .5));
      tri(b, a.clone().add(dx), a.clone().sub(dx), c, col, s0, s0, s1);
      if (i % 2) tri(b, a, a.clone().add(dx.clone().multiplyScalar(3.2)).add(V(0, -.7, 0)), c, col, s0, s0 + .2, s1); }
  }
  // trommeln: crystal druses in a stone socket, six-sided with growth bands, muted colours; only the edges and tips glimmer
  function druse(b, l, p, o, size, col, glow) {
    lump(b, p.x, p.y, p.z, size * .26, size * .2, size * .26, 0x8a8076, 1, .8);
    for (let i = 0; i < 7; i++) {
      const axis = o.clone().add(V(rnd(-.8, .8), rnd(-1.1, .25), rnd(-.8, .8))).normalize(), len = size * (i ? rnd(.35, .75) : 1.15), th = len * rnd(.09, .13);
      const u = V(-axis.z, 0, axis.x).normalize(), w = axis.clone().cross(u), base = p.clone().addScaledVector(o, size * .12);
      const at = (j, k, r) => base.clone().addScaledVector(axis, len * k).addScaledVector(u, Math.cos(j * TAU / 6) * th * r).addScaledVector(w, Math.sin(j * TAU / 6) * th * r);
      const rings = [[0, .8], [.3, 1], [.34, .86], [.62, 1.05], [.66, .9], [.8, .92]], tip = base.clone().addScaledVector(axis, len);
      for (let j = 0; j < 6; j++) { const face = shade(col, [.62, .9, 1.2, .78, 1.05, .7][(j + i) % 6]);
        for (let n = 0; n + 1 < rings.length; n++) { const [k0, r0] = rings[n], [k1, r1] = rings[n + 1];
          quad(b, at(j, k0, r0), at(j + 1, k0, r0), at(j + 1, k1, r1), at(j, k1, r1), shade(face.getHex(), .65 + k1 * .55 + hash(n, j, i) * .2)); }
        tri(b, at(j, .8, .92), at(j + 1, .8, .92), tip, shade(face.getHex(), 1.35));
        if (j % 3 === i % 3) { const a0 = at(j, .34, 1.07), a1 = at(j, .8, .98), side = u.clone().multiplyScalar(th * .16);
          quad(l, a0.clone().add(side), a0.clone().sub(side), a1.clone().sub(side), a1.clone().add(side), shade(glow, .75));
          tri(l, a1.clone().add(side), a1.clone().sub(side), tip, shade(glow, .8)); } }
    }
  }
  // a mushroom out of the rock: fibrous stem with a skirt, ringed and warted cap with a wavy rim, gills below with a faint glimmer
  function mushroom(b, l, p, o, h, col, glow) {
    const w = h * rnd(.48, .66), foot = p.clone().addScaledVector(o, -.3), knee = p.clone().addScaledVector(o, h * .7).add(V(0, h * .05, 0));
    const head = p.clone().addScaledVector(o, h * .95).add(V(rnd(-.15, .15) * h, h * .7, rnd(-.15, .15) * h));
    const pts = [foot, p.clone().addScaledVector(o, h * .35), knee, knee.clone().lerp(head, .6).addScaledVector(o, h * .06), head];
    const up = head.clone().sub(pts[3]).normalize(), u = V(-o.z, 0, o.x), v = up.clone().cross(u).normalize(), N = 16, ph = rnd(0, 6);
    const ring = (c, a, r, y) => c.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r).addScaledVector(up, y);
    for (let n = 0; n + 1 < pts.length; n++) { const d = pts[n + 1].clone().sub(pts[n]).normalize(), s = V(-d.z, 0, d.x).normalize(), t = d.clone().cross(s), r = k => w * (.24 - k * .1 / 4);
      for (let j = 0; j < 9; j++) { const P = (q, jj, k) => q.clone().addScaledVector(s, Math.cos(jj * TAU / 9) * r(k)).addScaledVector(t, Math.sin(jj * TAU / 9) * r(k));
        quad(b, P(pts[n], j, n), P(pts[n], j + 1, n), P(pts[n + 1], j + 1, n + 1), P(pts[n + 1], j, n + 1), shade(0xa89c80, (j % 2 ? .72 : 1) * rnd(.85, 1.1))); } }
    const prof = [[1, -.02], [.9, .2], [.66, .38], [.36, .49], [0, .53]], tone = [.7, 1.05, .82, 1.15], wave = a => 1 + Math.sin(a * 3 + ph) * .09 + Math.sin(a * 7 - ph) * .05;
    const cap = (j, n) => { const a = j % N * TAU / N, [r, y] = prof[n]; return ring(head, a, w * r * wave(a), w * y + (n ? 0 : Math.sin(a * 5 + ph) * w * .06)); };
    for (let j = 0; j < N; j++) {
      for (let n = 0; n + 1 < prof.length; n++) quad(b, cap(j, n), cap(j + 1, n), cap(j + 1, n + 1), cap(j, n + 1), shade(col, tone[n] * (.9 + hash(j, n, h) * .2)));
      const a0 = j * TAU / N, a1 = (j + .5) * TAU / N, a2 = (j + 1) * TAU / N, inner = a => ring(head, a, w * .2, w * .14);
      tri(b, cap(j, 0), ring(head, a1, w * .96, -w * .05), inner(a0), shade(0xbcae8e, .9));
      tri(b, ring(head, a1, w * .96, -w * .05), cap(j + 1, 0), inner(a2), shade(0x6e5e4a, .8));
      tri(l, ring(head, a1 - .04, w * .9, -w * .065), ring(head, a1 + .04, w * .9, -w * .065), inner(a1).addScaledVector(up, -w * .03), shade(glow, .65));
      tri(b, ring(knee.clone().lerp(head, .55), a0, w * .2, 0), ring(knee.clone().lerp(head, .55), a2, w * .2, 0), ring(knee.clone().lerp(head, .55), a1, w * .36, -w * .16), shade(0xc4b696, j % 2 ? .8 : 1));
    }
    for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), n = 1 + i % 3, [r, y] = prof[n], q = ring(head, a, w * r * wave(a), w * y + w * .02), s = w * rnd(.045, .085);
      lump(i % 3 ? b : l, q.x, q.y, q.z, s, s * .6, s, i % 3 ? 0xb8ac90 : shade(glow, .7).getHex(), 0, .5); }
  }
  const DOWN = {
    dachgarten(b, l) {                                                        // earth and roots are there already: a flowering edge
      for (let i = 0; i < 900; i++) { const a = rnd(0, TAU), { p, o } = surf(a, Math.pow(rnd(), 1.6) * .14), q = p.addScaledVector(o, .3); if (i % 3) { leaf(b, q, rnd(.25, .5), shade(pick(GREENS), rnd(1, 1.3)), .15); }
        else { const c = pick([0xf06080, 0xffd050, 0xf4f0ff, 0xb080e0, 0xff8040]); for (let j = 0; j < 4; j++) leaf(b, q.clone().add(V(rnd(-.2, .2), rnd(-.2, .2), rnd(-.2, .2))), .2, c, .15); } }
      for (let i = 0; i < 24; i++) { const { p, o } = surf(i / 24 * TAU, rnd(.02, .08)); hang(b, p, o, rnd(2, 6), .07, C(0x55782e), 46); }
    },
    trommeln(b, l) {                                                          // a mesh of roots and great carved signs that glow
      for (let i = 0; i < 34; i++) { let a = i / 34 * TAU, v = .02; const pts = [], dir = i % 2 ? 1 : -1; for (let j = 0; j < 9; j++) { const { p, o } = surf(a, v); pts.push(p.addScaledVector(o, .45)); a += dir * rnd(.04, .14); v += rnd(.03, .075); }
        path(b, pts, rnd(.35, .6), .08, shade(0x5a4230, rnd(.8, 1.2)), 5); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .11, v = .13 + (i % 3) * .1, h = rnd(2.2, 3.6), col = pick([0x6ff0e0, 0x9affc8, 0xffc060]);
        const P = (x, y) => { const { p, o } = surf(a + x * h * .022, v - y * h * .027); return p.addScaledVector(o, .55); };
        const cut = (x0, y0, x1, y1) => { const p = P(x0, y0), q = P(x1, y1), e = q.clone().sub(p).cross(out(p)).normalize().multiplyScalar(.14); quad(l, p.clone().add(e), p.clone().sub(e), q.clone().sub(e), q.clone().add(e), col); };
        cut(0, -.5, 0, .5); for (let j = 0; j < 3; j++) { const y = -.35 + j * .3 + rnd(-.08, .08), sd = rnd() < .5 ? -1 : 1; cut(0, y, sd * rnd(.3, .5), y + rnd(-.1, .25)); } }
      for (let i = 0; i < 9; i++) { const { p, o } = surf(i * TAU / 9 + .25, .13 + (i % 3) * .13 + rnd(0, .04));
        druse(b, l, p.addScaledVector(o, 1), o, rnd(2.6, 4.2) * (i % 4 ? 1 : 1.35), [0x76506a, 0x45706c, 0x8a6c46][i % 3], [0xd890c0, 0x70d8c8, 0xe8b060][i % 3]); }
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 - .05, v = .07 + (i % 3) * .08;
        for (let j = 0; j < 3; j++) { const { p, o } = surf(a + (j - 1) * rnd(.05, .09), v + j * .03 + rnd(0, .02));
          mushroom(b, l, p.addScaledVector(o, .7), o, rnd(1.5, 2.3) * (j === 1 ? 1.7 : 1), [0x8e5c3a, 0x84484e, 0x6c6a40][(i + j) % 3], [0xe8b870, 0x80d8c0][i % 2]); } }
    },
    maschinen(b, l, w) {
      const rust = () => pick([0x8a4a2a, 0x74402a, 0x9a5c30, 0x5e4a40]), steel = 0x55555c;
      for (const [v, rr, col] of [[.07, .55, 0x8a4a2a], [.3, .38, 0x6a6a72], [.52, .5, 0x9a5c30]]) { let last = null; for (let i = 0; i <= 56; i++) { const a = i / 56 * TAU, { p, o } = surf(a, v + Math.sin(a * 3) * .02); p.addScaledVector(o, rr + .5);
            if (last) rod(b, last, p, rr, rr, col, 8); if (i % 4 === 0) { lump(b, p.x, p.y, p.z, rr * 1.35, rr * 1.35, rr * 1.35, steel, 0, 0); rod(b, p, p.clone().addScaledVector(o, -2.4), .12, .12, steel, 4); } last = p; } }
      const gear = (c, o, R) => { const t = V(-o.z, 0, o.x), Y = V(0, 1, 0), n = Math.round(R * 7), col = rust(), P = (a, r, d = 0) => c.clone().addScaledVector(t, Math.cos(a) * r).addScaledVector(Y, Math.sin(a) * r).addScaledVector(o, d);
        for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + .5) / n * TAU, a2 = (i + 1) / n * TAU; quad(b, P(a0, R, .3), P(a2, R, .3), P(a2, R * .7, .3), P(a0, R * .7, .3), col);
          quad(b, P(a0, R, .3), P(a0, R * 1.2, .3), P(a1, R * 1.2, .3), P(a1, R, .3), shade(col, 1.2)); quad(b, P(a0, R * 1.2, .3), P(a1, R * 1.2, .3), P(a1, R * 1.2, -.3), P(a0, R * 1.2, -.3), shade(col, .7)); }
        for (let i = 0; i < 5; i++) rod(b, c.clone().addScaledVector(o, .2), P(i / 5 * TAU, R * .75, .2), R * .09, R * .09, col, 4); rod(b, c.clone().addScaledVector(o, -2), c.clone().addScaledVector(o, .7), R * .17, R * .17, steel, 8); };
      for (let i = 0; i < 9; i++) { const { p, o } = surf(i * .72 + .3, .1 + (i % 4) * .09), R = rnd(1.5, 3.2); gear(p.addScaledVector(o, .7), o, R); }
      for (let i = 0; i < 12; i++) { const { p, o } = surf(i / 12 * TAU + .2, .16 + (i % 2) * .24), e = p.clone().addScaledVector(o, 2.4), t = V(-o.z, 0, o.x);     // girders out of the rock
        for (const y of [0, -.9]) box(b, (p.x + e.x) / 2, p.y + y, (p.z + e.z) / 2, 4.6, .16, .7, 0xa06030, -Math.atan2(o.z, o.x));
        box(b, (p.x + e.x) / 2, p.y - .45, (p.z + e.z) / 2, 4.6, .75, .12, 0x804a28, -Math.atan2(o.z, o.x));
        rod(b, e, e.clone().add(V(0, -rnd(2, 6), 0)), .05, .05, 0x202020, 3, 0, .4); if (i % 3 === 0) box(l, e.x, e.y + .25, e.z, .3, .3, .3, 0xffa030); }
      for (let i = 0; i < 7; i++) { const { p, o } = surf(i * .9, .2 + (i % 3) * .1), e = p.clone().addScaledVector(o, 1.6); rod(b, p, e, .35, .35, steel, 8); rod(b, e, e.clone().addScaledVector(o, .2), .55, .55, 0xc03828, 10); for (let j = 0; j < 6; j++) puff(w, e, 1.3, 2); }
    },
    club(b, l) {
      const NEON = [0xff3ca0, 0x30e0ff, 0x9a60ff];
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, { p, o } = surf(a, .055), h = rnd(2.6, 6), ry = -Math.atan2(o.z, o.x); p.addScaledVector(o, -.3);                    // the concrete foundation
        const t = V(-o.z, 0, o.x), tone = pick([0x8a8684, 0x7c7874, 0x96908a]), P = (u, y, d) => p.clone().addScaledVector(t, u).addScaledVector(o, d).setY(y), W = rnd(3, 4.6);
        const low = Array.from({ length: 7 }, (_, j) => -1.2 - h * rnd(.6, 1.15));
        for (let j = 0; j < 6; j++) { const u0 = -W / 2 + j * W / 6, u1 = u0 + W / 6, rows = 4;
          for (let k = 0; k < rows; k++) { const y = (e, q) => lerp(-1.2, low[e], q / rows), c = shade(tone, .72 + hash(j, k, i) * .4);
            quad(b, P(u0, y(j, k), .9), P(u1, y(j + 1, k), .9), P(u1, y(j + 1, k + 1) + .07, .9), P(u0, y(j, k + 1) + .07, .9), c);
            if (k < rows - 1 && j % 2 === 0) box(b, ...P(u0 + W / 12, (y(j, k) + y(j, k + 1)) / 2, .93).toArray(), .12, .12, .08, 0x26242a, ry); }
          quad(b, P(u0, low[j], .9), P(u1, low[j + 1], .9), P(u1, low[j + 1] + .5, -.6), P(u0, low[j] + .5, -.6), shade(tone, .45)); }
        for (const u of [-W / 2, W / 2]) { const e = u < 0 ? 0 : 6; quad(b, P(u, -1.2, .9), P(u, -1.2, -.8), P(u, low[e] + .5, -.8), P(u, low[e], .9), shade(tone, .55)); }
        for (let j = 0; j < 4; j++) { const q = p.clone().add(V(rnd(-1.6, 1.6), -.9 - h - p.y, rnd(-1.6, 1.6))); path(b, [q, q.clone().add(V(rnd(-.4, .4), -rnd(.5, 1.6), rnd(-.4, .4))), q.clone().add(V(rnd(-1.2, 1.2), -rnd(1.4, 3.2), rnd(-1.2, 1.2)))], .07, .05, 0x7a4226, 3); } }
      for (const [v, col, off] of [[.035, 0xff3ca0, 1.1], [.2, 0x30e0ff, .7], [.42, 0x9a60ff, .7]]) { let last = null; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, { p, o } = surf(a, v); p.addScaledVector(o, off);
            if (last && (i % 12) > 1) rod(l, last, p, .11, .11, col, 4); last = p; } }
      for (let i = 0; i < 14; i++) { let a = i / 14 * TAU; const col = pick([0x18161c, 0x2a2430, 0x6a2030]); for (let j = 0; j < 4; j++) { const A = surf(a + j * .03, .06), B = surf(a + .28 + j * .03, .09 + (i % 3) * .05), m = A.p.clone().lerp(B.p, .5);
          m.y -= 4 + i % 4 + j * .4; const k = 30.5 / Math.max(1, Math.hypot(m.x, m.z)); if (k < 1) { m.x *= k; m.z *= k; } path(b, [A.p.addScaledVector(A.o, .7), m, B.p.addScaledVector(B.o, .7)], .11, .11, col, 4, 0, 0); } }
      for (let i = 0; i < 8; i++) { const { p, o } = surf(i * .8 + .4, .16 + (i % 3) * .11), e = p.clone().addScaledVector(o, 1.7), ry = -Math.atan2(o.z, o.x);                 // vent shafts
        box(b, (p.x + e.x) / 2, p.y, (p.z + e.z) / 2, 3.4, 1.5, 1.8, 0x9a9ca4, ry); for (let j = 0; j < 4; j++) box(b, e.x, e.y - .5 + j * .33, e.z, .2, .1, 1.5, 0x34343a, ry); box(l, e.x, e.y + 1, e.z, .2, .2, .2, NEON[i % 3]); }
    },
    flut(b, l) {                                                              // the reef wall: corals, sponges, weed falling into the deep
      for (let i = 0; i < 230; i++) { const { p, o } = surf(rnd(0, TAU), Math.pow(rnd(), 1.4) * .62 + .015); corals(b, l, p.addScaledVector(o, .2), o, rnd(.7, 2)); }
      for (let i = 0; i < 90; i++) { const { p, o } = surf(rnd(0, TAU), rnd(.03, .5)); kelp(b, p.addScaledVector(o, .9), rnd(5, 20), rnd(.12, .28)); }
    },
  };
  const downs = {};
  function buildDown(name) {
    reseed(900 + name.length * 13); const b = bag(), l = bag(), w = bagW(); DOWN[name](b, l, w);
    const g = new THREE.Group(); g.name = 'unter-' + name; under.add(g); mesh(geo(clampR(b)), thingMat, g);
    if (l.p.length) mesh(geo(clampR(l)), lightMat, g);
    g.userData.falls = w.p.length ? geoW({ p: fallW.p.concat(w.p), uv: fallW.uv.concat(w.uv), w: fallW.w.concat(w.w) }) : null;   // steam shares the draw of the trickles
    downs[name] = g;
  }

  // ---------------------------------------------------------------- flut: no floating islands, reef pillars rising from the deep where the six were
  let reef = null;
  function buildReef() {
    reseed(1234); const rk = bagR(), b = bag(), l = bag();
    SATS.slice(0, 6).forEach((g, i) => {
      const x = g.position.x, z = g.position.z, top = Math.min(6, g.position.y - 4), r = ISLES[i].r * .62, deep = 120;
      const pts = [0, .25, .5, .72, .9, 1].map(k => V(x + (k < 1 ? rnd(-.35, .35) * r : 0), lerp(top - deep, top, k), z + rnd(-.35, .35) * r));
      stone(rk, pts, u => r * (1.5 - u * .85 + .28 * Math.sin(u * 21 + i)), 14, 34, [0, 0, 0], i + 2);
      body(rk, { r: r * 1.15, x, y: top + .5, z, sd: 80 + i, deep: 1.1, hills: .3, bands: 5, step: .4, rough: .35, nA: 30, nS: 9, nT: 4 }, 1);
      for (let j = 0; j < 4; j++) { const a = j * 1.7 + i, y = top - 7 - j * 9; body(rk, { r: r * rnd(.55, .85), x: x + Math.cos(a) * r * .8, y, z: z + Math.sin(a) * r * .8, sd: 90 + i * 4 + j, deep: .9, hills: .25, bands: 3, step: .4, nA: 20, nS: 6, nT: 3 }, 1);
        for (let k = 0; k < 7; k++) { const t = rnd(0, TAU), o = V(Math.cos(t), 0, Math.sin(t)); corals(b, l, V(x + Math.cos(a) * r * .8 + o.x * r * .5, y, z + Math.sin(a) * r * .8 + o.z * r * .5), o, rnd(1.2, 2.8)); } }
      for (let k = 0; k < 28; k++) { const t = rnd(0, TAU), d = Math.sqrt(rnd()) * r, o = V(Math.cos(t), 0, Math.sin(t)); corals(b, l, V(x + o.x * d, top + .4, z + o.z * d), o, rnd(1.4, 3.4)); }
      for (let k = 0; k < 16; k++) { const t = rnd(0, TAU); kelp(b, V(x + Math.cos(t) * r * 1.1, top + .2, z + Math.sin(t) * r * 1.1), rnd(10, 34), rnd(.25, .5)); }
    });
    reef = new THREE.Group(); reef.name = 'riffsaeulen'; root.add(reef);
    mesh(geoR(rk), rockMat, reef); mesh(geo(b), thingMat, reef); mesh(geo(l), lightMat, reef);
  }

  // ================================================================ every frame: follow the hosts, levels of detail, the set, light and time
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = V(1, 1, 1), P = V(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), Q0 = new THREE.Quaternion();
  const built = new Set();
  const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const TINT = { '': 0x8c7a68, dachgarten: 0x948070, trommeln: 0x77746a, maschinen: 0x6e5a4e, club: 0x6a6870, flut: 0x8a7a68 };
  const set3 = (b, id, m, on) => { if (id < 0) return; b.m.setVisibleAt(id, on); if (on) b.m.setMatrixAt(id, m); };
  const tmpC = C(0);
  let queued = null;
  // two levels of detail, with a margin so it does not flip
  function detail(s, eye) {
    const d = eye.distanceTo(s.spot) / s.r, lod = d > (s.lod ? 8.5 : 10) ? 1 : 0;
    if (lod !== s.lod) { s.lod = lod; rock.m.setGeometryIdAt(s.rock, rock.ids.get(rockGeos[s.i][lod])); }
  }
  updaters.push((t, dt) => {
    takeTextures();
    for (const [host, i] of window.NEBEN_WARTEN?.splice(0) || []) if (ISLES[6 + i]) ISLES[6 + i].host = host;
    const U0 = window.UMBAU, cur = U0?.jetzt || '', H = window.HIMMEL, night = H?.night ?? 0, dusk = H?.dusk ?? 0, bar = STREAM.bar();
    NU.uT.value = WU.uT.value = U.uT.value = t;
    U.uTint.value.lerp(tmpC.set(TINT[cur] ?? TINT['']), 1 - Math.exp(-dt * .5));
    lightU.uL.value = (.22 + .95 * Math.max(night, dusk * .85)) * (.93 + .07 * Math.sin(bar / 8 * TAU));
    WU.uLight.value.setRGB(.86, .92, 1).multiplyScalar(lerp(1, .22, night)).lerp(tmpC.copy(scene.fog.color), .25);
    // build what this set needs, one set per frame
    const need = THEMES[cur] ? cur : '';
    if (!built.has(need)) { build(need); built.add(need); }
    if (DOWN[cur] && !downs[cur]) buildDown(cur);
    falls.userData.own ??= falls.geometry; falls.geometry = downs[cur]?.userData.falls || falls.userData.own;
    if (cur === 'flut' && !reef) buildReef();
    // presence of each dressing: the running set grows in, the old one leaves
    const k = n => { const s = U0?.sets[n]; return s?.fertig ? s.k * s.k * (3 - 2 * s.k) : 0; };
    const themes = Object.keys(THEMES).filter(n => sets[n]), K = themes.map(k);
    const bare = k('maschinen') + k('club') > .5, sea = k('flut') > .5;
    if (reef) reef.visible = sea;
    for (const n in downs) { const a = k(n); downs[n].visible = a > .02; downs[n].position.y = (a - 1) * 9; }
    // in the machine hall the veins are faint embers, not turquoise cables
    UNDER.uVein.value = Math.max(.001, night * (.65 + .35 * Math.sin(bar / 8 * TAU)) * (1 - .82 * k('maschinen')));
    U.uVeinC.value.set(0x58e0d0).lerp(VEIN_WARM, k('maschinen'));
    ISLES.forEach(s => {
      s.on = !sea && !!s.host && seen(s.host);
      if (s.on) s.host.getWorldPosition(s.spot);
      M.compose(s.spot, Q0, S1);
      set3(rock, s.rock, M, s.on);
      detail(s, camera.position);
      for (const n of ['gruen', 'bare']) { const S = sets[n]; if (!S) continue; const on = s.on && (n === 'bare') === (bare && !!sets.bare); set3(S.things, S.ids[s.i][0], M, on); set3(S.water, S.ids[s.i][1], M, on); set3(S.things, S.ids[s.i][2], M, on && !s.lod); }
      themes.forEach((n, j) => { const S = sets[n], a = K[j], on = s.on && a > .001; if (on) M.compose(s.spot, Q0, P.setScalar(a)); set3(S.things, S.ids[s.i][0], M, on); set3(S.light, S.ids[s.i][1], M, on); if (S.water) set3(S.water, S.ids[s.i][2], M, on); });
    });
    for (const n in sets) { const S = sets[n]; const any = n === 'gruen' ? !(bare && sets.bare) : n === 'bare' ? bare : K[themes.indexOf(n)] > .001; S.things.m.visible = any; if (S.water) S.water.m.visible = any; if (S.light) S.light.m.visible = any; }
    // the loose pieces turn so slowly one hardly sees it
    for (const f of FRAGS) { if (!f.s.on) { rock.m.setVisibleAt(f.id, false); continue; }
      P.copy(f.p).add(f.s.spot); P.y += Math.sin(t * .21 + f.ph) * .5; Q.setFromAxisAngle(f.axis, t * f.v + f.ph);
      rock.m.setVisibleAt(f.id, true); rock.m.setMatrixAt(f.id, M.compose(P, Q, S1.setScalar(f.k))); S1.setScalar(1); }
  });

  window.NEBEN = {
    hoehe: (i, x, z) => ISLES[i]?.land?.top(x, z) ?? 0,
    isles: ISLES, root, detail: eye => ISLES.forEach(s => detail(s, eye)),
    removed: () => gone.length,
    stats() { const tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3; return { felsHi: rockGeos.reduce((n, g) => n + tris(g[0]), 0), felsLo: rockGeos.reduce((n, g) => n + tris(g[1]), 0), batches: root.children.map(c => [c.name, c.visible]), tex: texDone, gone: gone.length, under: under.children.map(c => [c.name, c.visible]), reef: !!reef }; },
  };
}
