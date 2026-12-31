// Cypher Vision · 16s-dinge (classic script): the small things on the island. Books, cups and a teapot, pots with real plants, watering can, radio,
// cushions, blanket, basket, tools, a kite spool; in the water world a few sunken finds instead. Every factory takes a seed, so no two are alike.
// It hides the older stand-ins by material (booth) and by position (garden set) instead of editing their files. Units: 1 ≈ 31 cm.
{
  const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3;
  const rng = seed => { let a = (seed * 2654435761) >>> 0; const f = (lo = 0, hi = 1) => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return lo + ((t ^ t >>> 14) >>> 0) / 4294967296 * (hi - lo); };
    f.pick = l => l[Math.floor(f() * l.length) % l.length]; return f; };
  const noise = (x, y) => Math.sin(x * 1.7 + Math.sin(y * 2.3) * 1.9) * .5 + Math.sin(y * 3.1 + x * 4.3) * .3 + Math.sin(x * 9.7 - y * 7.9) * .2;   // cheap, -1..1
  const C = hex => new THREE.Color(hex), mix = (a, b, k) => a.clone().lerp(b, Math.max(0, Math.min(1, k)));

  // ================================================================ textures
  const tex = (w, h, paint, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const tr = rng(7);
  const weaveT = tex(256, 256, (g, w) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < w; i += 4) { g.fillStyle = `rgba(0,0,0,${tr(.03, .13)})`; g.fillRect(i, 0, 2, w); g.fillStyle = `rgba(255,255,255,${tr(.05, .3)})`; g.fillRect(0, i, w, 2); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${tr() > .5 ? '255,255,255' : '0,0,0'},${tr(.05, .18)})`; g.fillRect(tr(0, w), tr(0, w), tr(1, 3), tr(1, 3)); } });
  const speckT = tex(256, 256, (g, w) => { g.fillStyle = '#efefef'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(40,25,15,${tr(.1, .5)})`; g.beginPath(); g.arc(tr(0, w), tr(0, w), tr(.3, 1.3), 0, TAU); g.fill(); } });
  const roughT = tex(256, 256, (g, w) => { g.fillStyle = '#909090'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${tr() > .5 ? '255,255,255' : '0,0,0'},${tr(.04, .14)})`; g.beginPath(); g.arc(tr(0, w), tr(0, w), tr(3, 22), 0, TAU); g.fill(); } }, false);
  const veinT = tex(256, 512, (g, w, h) => { g.fillStyle = '#dedede'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${tr() > .5 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(tr(0, w), tr(0, h), 3, 3); }
    g.strokeStyle = '#f8f8f8'; g.lineCap = 'round';
    g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 6); g.stroke();
    for (let y = h - 40; y > 40; y -= 46) for (const s of [-1, 1]) { g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * w * .2, y - 14, w / 2 + s * w * .47, y - 58); g.stroke(); } });
  // left half: a page with drawings and ruled strokes (no letters); right half: the edges of a page block
  const pageT = tex(1024, 512, (g) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = '#4a3c2c'; g.lineWidth = 3; g.lineCap = 'round';
    for (let y = 270; y < 480; y += 22) { let x = 44; while (x < 450) { const l = tr(14, 60); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + tr(-5, 5), Math.min(468, x + l), y); g.stroke(); x += l + 12; } }
    g.beginPath(); g.arc(360, 110, 46, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(40, 230); g.lineTo(150, 80); g.lineTo(215, 165); g.lineTo(270, 105); g.lineTo(390, 230); g.stroke();
    g.fillStyle = 'rgba(200,110,60,.35)'; g.beginPath(); g.arc(360, 110, 44, 0, TAU); g.fill(); g.fillStyle = 'rgba(70,120,90,.3)'; g.fillRect(40, 222, 420, 16);
    for (let i = 0; i < 6; i++) { g.beginPath(); const x = tr(60, 250), y = tr(40, 90); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 10, x + 16, y); g.quadraticCurveTo(x + 24, y - 10, x + 32, y); g.stroke(); }
    g.fillStyle = '#e6dabc'; g.fillRect(512, 0, 512, 512);
    for (let y = 0; y < 512; y += 6) { g.fillStyle = `rgba(90,66,36,${tr(.15, .55)})`; g.fillRect(512, y + tr(-1, 1), 512, tr(1, 2.6)); } });

  // ================================================================ materials: all colour comes from the vertices
  const uT = { value: 0 }, uGlow = { value: 0 }, uNight = { value: 0 }, uTrans = { value: 0 }, uSunV = { value: new V3(0, 0, 1) };
  const boardT = tex(256, 256, (g, w) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 520; i++) { const y = tr(0, w), x = tr(-60, w), l = tr(30, 200); g.strokeStyle = `rgba(${tr() > .6 ? '255,255,255' : '50,30,12'},${tr(.05, .3)})`; g.lineWidth = tr(.6, 2.6); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + tr(-4, 4), x + l * .6, y + tr(-4, 4), x + l, y); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,22,8,.45)'; g.beginPath(); g.ellipse(tr(0, w), tr(0, w), tr(5, 11), tr(2, 5), 0, 0, TAU); g.fill(); } });
  const lit = (m, key, sway) => { m.onBeforeCompile = sh => { sh.uniforms.uGlow = uGlow; sh.uniforms.uT = uT; sh.uniforms.uNight = uNight; sh.uniforms.uTrans = uTrans; sh.uniforms.uSunV = uSunV;
    sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uGlow;');
    // leaves let the low sun through from behind
    if (sway) sh.fragmentShader = 'uniform float uTrans; uniform vec3 uSunV;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.25, 1.35, .5) * uTrans * (.12 + max(0., dot(-normalize(vViewPosition), -uSunV)));');
    if (sway) sh.vertexShader = 'uniform float uT, uNight; attribute float aSway; attribute vec3 aClose;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed += aClose * uNight;\n float ph = position.x * 1.3 + position.z * 1.7; transformed.x += sin(uT * 1.6 + ph + position.y * 2.) * .045 * aSway; transformed.z += sin(uT * 1.2 + ph * 1.4) * .035 * aSway;'); };
    m.customProgramCacheKey = () => key; return m; };
  const env = () => ({ vertexColors: true, envMap: scene.environment, envMapIntensity: .8 });
  const M = {
    matte: lit(new THREE.MeshStandardMaterial({ ...env(), map: weaveT, bumpMap: weaveT, bumpScale: 1.2, roughness: .88, side: THREE.DoubleSide }), 'dinge-m'),
    glaze: lit(new THREE.MeshPhysicalMaterial({ ...env(), map: speckT, roughnessMap: roughT, roughness: .42, clearcoat: .8, clearcoatRoughness: .08, envMapIntensity: 1, side: THREE.DoubleSide }), 'dinge-g'),
    metal: lit(new THREE.MeshStandardMaterial({ ...env(), roughnessMap: roughT, roughness: .7, metalness: .85, envMapIntensity: 1.2, side: THREE.DoubleSide }), 'dinge-t'),
    leaf: lit(new THREE.MeshStandardMaterial({ ...env(), map: veinT, bumpMap: veinT, bumpScale: -1, roughness: .55, side: THREE.DoubleSide }), 'dinge-l', true),
    paper: lit(new THREE.MeshStandardMaterial({ ...env(), map: pageT, roughness: .92, side: THREE.DoubleSide }), 'dinge-p'),
    terra: lit(new THREE.MeshStandardMaterial({ ...env(), map: speckT, roughness: .86, envMapIntensity: .55, side: THREE.DoubleSide }), 'dinge-c'),
    wood: lit(new THREE.MeshStandardMaterial({ ...env(), map: boardT, bumpMap: boardT, bumpScale: 2, roughness: .8, envMapIntensity: .55 }), 'dinge-w'),
    stone: lit(new THREE.MeshStandardMaterial({ ...env(), map: speckT, bumpMap: roughT, bumpScale: 3, roughness: .93, envMapIntensity: .5, side: THREE.DoubleSide }), 'dinge-s'),
  };
  // the real material scans, laid on from all three sides once they have arrived
  window.STOFF?.auf(M.terra, 'terrakotta', { meter: 1.5, farbe: .4, staerke: .7, normal: .8, px: 512 });
  window.STOFF?.auf(M.wood, 'nussbaum', { detail: true, meter: 2.4, farbe: .1, staerke: .6, normal: .8, px: 512 });
  window.STOFF?.auf(M.stone, 'beton', { meter: 2.2, farbe: .25, normal: .9, px: 512 });
  window.STOFF?.auf(M.glaze, 'glazed_ceramic', { detail: true, meter: 1.4, farbe: 0, staerke: .8, normal: .6, px: 512 });   // running glaze, tinted by the vertex colours

  // ================================================================ geometry helpers. A "thing" is a list of { m: material key, g: geometry }
  const paint = (g, c, sway = 0) => { if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, n = P.count, a = new Float32Array(n * 3), s = new Float32Array(n);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (let i = 0; i < n; i++) { const col = typeof c === 'function' ? c(P.getX(i), P.getY(i), P.getZ(i)) : c; a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; s[i] = typeof sway === 'function' ? sway(P.getY(i)) : sway; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(s, 1)); g.setAttribute('aClose', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return g; };
  const part = (out, m, g, c, sway) => { out.push({ m, g: paint(g, c, sway) }); return out; };
  const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
  let LOD = 1;                                                                // far things get coarser leaves and stalks
  const tube = (pts, r, n = 16, seg = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), Math.max(1, Math.round(n * Math.max(.4, LOD))), r, seg);
  const ball = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b), cyl = (rt, rb, h, n = 18) => new THREE.CylinderGeometry(rt, rb, h, n), torus = (r, t, a = 32, b = 8, arc = TAU) => new THREE.TorusGeometry(r, t, b, a, arc);
  // a turned shape, not quite round: wobble bends radius and height by angle
  const lathe = (profile, seg = 36, wob = null, phi = TAU) => { const g = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg, 0, phi), p = g.attributes.position;
    if (wob) { for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), [k, dy] = wob(a, y); p.setXYZ(i, x * k, y + dy, z * k); } g.computeVertexNormals(); } return g; };
  const soft = (w, h, d, r, s = 4, puff = 0) => { const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, half = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = new V3();
    for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)];
      for (let a = 0; a < 3; a++) { const k = Math.round((c[a] + .5) * n); v[a] = k <= s ? -half[a] + r * (1 - Math.cos(k / s * PI / 2)) : half[a] - r * (1 - Math.cos((n - k) / s * PI / 2)); }
      const inner = v.map((x, a) => Math.max(-half[a] + r, Math.min(half[a] - r, x))); q.set(v[0] - inner[0], v[1] - inner[1], v[2] - inner[2]).normalize();
      const pz = 1 + puff * Math.max(0, 1 - (c[0] * c[0] + c[1] * c[1]) * 3.4);
      p.setXYZ(i, inner[0] + q.x * r, inner[1] + q.y * r, (inner[2] + q.z * r) * pz); nn.setXYZ(i, q.x, q.y, q.z); }
    if (puff) g.computeVertexNormals(); return g; };
  // a flat thing with thickness: a grid seen from both sides that closes at its rim. f(u, v) gives the middle surface, u -1..1, v 0..1
  const blade = (nu, nv, f, th) => { const pos = [], uv = [], idx = [], q = new V3();
    for (const side of th ? [1, -1] : [1]) { const base = pos.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv; f(u, v, q); pos.push(q.x, q.y + side * th * (1 - u * u) * Math.sin(PI * (v * .9 + .05)), q.z); uv.push(.5 + u * .5, v); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (side > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  // a leaf from a base point, pointing along yaw, rising by lift and drooping towards the tip
  const leafAt = (out, x, y, z, yaw, len, wid, lift, droop, col, o = {}) => {
    const { nu = 6, nv = 9, cup = .22, th = .012, shape = v => Math.pow(Math.sin(PI * Math.min(1, v * .92 + .04)), .8), slit = 0, tip = null, sway = 1 } = o, s = Math.sin(yaw), c = Math.cos(yaw);
    const g = blade(Math.max(2, Math.round(nu * LOD)), Math.max(3, Math.round(nv * LOD)), (u, v, q) => { let k = u; if (slit && Math.abs(u) > .5 && Math.sin(v * 24 + (u > 0 ? 1.7 : 0)) > 1 - slit) k = Math.sign(u) * .5;
      const w = wid * .5 * shape(v), f = len * v * Math.cos(lift * (1 - v * .4)), h = len * v * Math.sin(lift) - droop * len * v * v + Math.abs(k) * w * cup, side = k * w;
      q.set(x + s * f + c * side, y + h, z + c * f - s * side); }, th < .03 ? 0 : th);     // thin leaves are one sheet, seen from both sides
    const dark = col.clone().multiplyScalar(.78);
    return part(out, 'leaf', g, (px, py, pz) => { const d = Math.min(1, Math.hypot(px - x, pz - z, py - y) / len), base = mix(dark, col, .35 + d); return tip ? mix(base, tip, (d - .7) * 3.3) : base; }, sway);
  };

  // ================================================================ books
  const CLOTH = [0x2f5d73, 0x9c3b2c, 0xc99a34, 0x4d6b3c, 0x5b3a5e, 0x2b2b33, 0xb4643a, 0x1f6b66, 0x7a2438];
  const pagesUV = (g, edge) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (edge ? .5 : 0) + uv.getX(i) * .5, uv.getY(i)); return g; };
  // closed, lying flat, spine at -x
  const buch = (seed, o = {}) => { const r = rng(seed), out = [], w = o.w ?? r(.9, 1.15), d = o.d ?? r(1.25, 1.55), h = o.h ?? r(.18, .34), t = .045, col = C(o.farbe ?? r.pick(CLOTH)), worn = col.clone().offsetHSL(0, -.1, .16);
    const cloth = (x, y, z) => mix(col, worn, (Math.abs(z) / d * 2 - .86) * 6 + noise(x * 7 + seed, z * 7) * .25);
    for (const y of [t / 2, h - t / 2]) part(out, 'matte', at(soft(w, t, d, .018, 2), 0, y, 0), cloth);
    part(out, 'matte', at(new THREE.CylinderGeometry(h / 2, h / 2, d, 12, 1, true, PI, PI).rotateX(PI / 2).scale(.55, 1, 1), -w / 2 + .01, h / 2, 0), cloth);
    for (const z of [-d * .32, -d * .26, d * .3]) part(out, 'metal', at(torus(h / 2 + .002, .008, 14, 4, PI).rotateZ(PI / 2).scale(.55, 1, 1), -w / 2 + .01, h / 2, z), C(0xcaa35a));
    part(out, 'paper', at(pagesUV(new THREE.BoxGeometry(w - .07, h - 2 * t, d - .09), true), -.01, h / 2, 0), C(0xffffff));
    part(out, 'matte', tube([[0, h - t, d * .42], [r(-.1, .1), h * .55, d / 2 + .02], [r(-.14, .14), .015, d / 2 + r(.1, .24)]], .018, 10, 4), C(r.pick([0xb02a30, 0xd9a526, 0x2a7a6a])));
    return out; };
  const stapel = (seed, n = 4) => { const r = rng(seed), out = []; let y = 0;
    for (let i = 0; i < n; i++) { const h = r(.18, .34), w = 1.25 - i * .08 + r(-.08, .08); for (const p of buch(seed * 31 + i, { h, w, d: w * r(1.2, 1.4), farbe: CLOTH[(seed + i * 2) % CLOTH.length] })) out.push({ m: p.m, g: at(p.g, r(-.08, .08), y, r(-.08, .08), 0, r(-.35, .35)) }); y += h + .002; }
    return out; };
  // open book: two swelling page halves on their cover; the turning leaf is a separate live mesh (see blatt below)
  const offen = (seed) => { const out = [], col = C(rng(seed).pick(CLOTH));
    part(out, 'matte', at(soft(2.1, .05, 1.45, .02, 2), 0, .025, 0), col);
    for (const s of [-1, 1]) { const top = blade(10, 4, (u, v, q) => { const x = (u * .5 + .5) * .98; q.set(s * (x + .012), .075 + Math.sin(x * PI * .8 + .25) * .075 * (1 - x * .35), (v - .5) * 1.33); }, .045);
      part(out, 'paper', pagesUV(top, false), C(0xffffff)); }
    part(out, 'matte', tube([[0, .15, -.6], [.02, .17, .2], [.06, .1, .72], [.14, .02, .95]], .016, 12, 4), C(0xb02a30));
    return out; };

  // ================================================================ cups, teapot, porcelain
  const GLAZE = [0x2f6f7a, 0xc8552f, 0xe8e0cc, 0x33507e, 0x6b8f52, 0xd9a234, 0x7a3b52];
  const glazeCol = (seed, col, clayC, low, runs) => (x, y, z) => { const a = Math.atan2(x, z), drip = low + Math.max(0, noise(a * 2 + seed, seed)) * runs;
    if (y < drip) return mix(clayC, clayC.clone().multiplyScalar(.7), noise(x * 40, z * 40)); return mix(col, col.clone().multiplyScalar(.55), (drip + .05 - y) * 14 + noise(a * 3, y * 9 + seed) * .22); };
  const tasse = (seed, o = {}) => { const r = rng(seed), out = [], col = C(o.farbe ?? r.pick(GLAZE)), clayC = C(0xb9865c);
    const wob = (a, y) => [1 + .014 * Math.sin(a * 3 + seed) + .009 * Math.sin(a * 7), y > .28 ? .007 * Math.sin(a * 2 + seed * 2) + .004 * Math.sin(a * 5) : 0];
    const paintG = glazeCol(seed, col, clayC, .07, .07), inner = col.clone().lerp(C(0xf1ecdf), .7);
    part(out, 'glaze', lathe([[0, .022], [.1, .022], [.11, 0], [.135, 0], [.142, .035], [.175, .09], [.19, .2], [.186, .32], [.195, .345], [.183, .362], [.168, .352]], 40, wob), paintG);
    part(out, 'glaze', lathe([[.168, .352], [.163, .2], [.14, .08], [0, .06]], 40, wob), inner);
    part(out, 'glaze', tube([[.175, .29, 0], [.27, .3, 0], [.31, .22, 0], [.27, .12, 0], [.165, .09, 0]], .027, 20, 8), col);
    const crema = C(0xb97f45), black = C(0x2a1206);
    part(out, 'glaze', at(new THREE.RingGeometry(.001, .165, 40, 6).rotateX(-PI / 2), 0, .315, 0), (x, y, z) => { const d = Math.hypot(x, z) / .165, a = Math.atan2(x, z); return mix(black, crema, (d - .55) * 2 + Math.sin(a * 2 + d * 11 + seed) * .45 + .2); });
    return out; };
  const untertasse = (seed, o = {}) => { const r = rng(seed + 5), col = C(o.farbe ?? r.pick(GLAZE)), out = [];
    part(out, 'glaze', lathe([[0, .012], [.17, .012], [.18, 0], [.2, 0], [.3, .035], [.335, .058], [.325, .07], [.29, .052], [.2, .03], [0, .03]], 40, (a, y) => [1 + .012 * Math.sin(a * 3 + seed), y > .04 ? .006 * Math.sin(a * 4) : 0]),
      glazeCol(seed, col, C(0xb9865c), .006, 0));
    return out; };
  const loeffel = seed => { const out = [], c = C(0xd8d2c4);
    part(out, 'metal', at(new THREE.SphereGeometry(.07, 16, 6, 0, TAU, PI * .55, PI * .45).scale(.75, .55, 1.15), 0, .045, 0), c);
    part(out, 'metal', tube([[0, .016, .07], [0, .035, .16], [0, .02, .3], [0, .016, .4]], .012, 14, 6), c);
    part(out, 'metal', at(ball(.024).scale(1, .5, 1.5), 0, .016, .41), c);
    return out; };
  const kanne = (seed, o = {}) => { const r = rng(seed), out = [], col = C(o.farbe ?? r.pick(GLAZE)), clayC = C(0xa87650), g = glazeCol(seed, col, clayC, .12, .14);
    const wob = (a, y) => [1 + .013 * Math.sin(a * 3 + seed), y > .7 ? .006 * Math.sin(a * 3) : 0];
    part(out, 'glaze', lathe([[0, .04], [.24, .04], [.26, 0], [.32, 0], [.34, .06], [.47, .2], [.52, .4], [.46, .6], [.3, .72], [.27, .76], [.29, .79], [.25, .8]], 48, wob), g);
    part(out, 'glaze', lathe([[.27, .785], [.24, .83], [.13, .875], [.05, .885], [.045, .92], [.085, .945], [.09, .985], [.05, 1.015], [0, 1.02]], 36), col);
    const spout = tube([[.42, .3, 0], [.62, .42, 0], [.68, .62, 0], [.82, .76, 0]], .075, 20, 10), P = spout.attributes.position, curve = new THREE.CatmullRomCurve3([[.42, .3, 0], [.62, .42, 0], [.68, .62, 0], [.82, .76, 0]].map(p => new V3(...p))), c = new V3(), uv = spout.attributes.uv;
    for (let i = 0; i < P.count; i++) { curve.getPointAt(uv.getX(i), c); const k = 1.2 - .65 * uv.getX(i); P.setXYZ(i, c.x + (P.getX(i) - c.x) * k, c.y + (P.getY(i) - c.y) * k, c.z + (P.getZ(i) - c.z) * k); }
    part(out, 'glaze', spout, col);
    part(out, 'glaze', tube([[-.4, .62, 0], [-.66, .66, 0], [-.74, .46, 0], [-.62, .27, 0], [-.45, .25, 0]], .05, 24, 9), col);
    return out; };

  // ================================================================ pots and plants
  const GREEN = [0x3f7a32, 0x2f6a35, 0x5c8f35, 0x4a8a4a, 0x6f9a3a];
  const PLANT = {
    monstera: (out, r, y) => { for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(0, .5), h = r(.35, 1.25), d = r(.18, .5), x = Math.sin(a) * d, z = Math.cos(a) * d, len = r(.55, .95) * (i < 3 ? .75 : 1), col = C(r.pick(GREEN.slice(0, 2))).offsetHSL(r(-.02, .02), 0, r(-.03, .05));
        part(out, 'leaf', tube([[0, y, 0], [x * .4, y + h * .7, z * .4], [x, y + h, z]], .024, 10, 5), C(0x4c7a2c), v => (v - y) * .6);
        leafAt(out, x, y + h, z, a, len, len * .92, r(.1, .7), r(.35, .8), col, { nu: 10, nv: 16, slit: .45, cup: .18, th: .01, shape: v => Math.pow(Math.sin(PI * Math.min(1, v * .8 + .16)), .65) * (v > .85 ? 1 - (v - .85) * 4 : 1) }); } },
    farn: (out, r, y) => { for (let i = 0; i < 14; i++) { const a = i * 2.4 + r(0, .6), lift = r(.5, 1.35), len = r(.8, 1.35), droop = r(.45, .8), col = C(r.pick([0x5a9436, 0x4a8630, 0x6ea53e]));
        const P = v => { const f = len * v * Math.cos(lift * (1 - v * .4)); return [Math.sin(a) * f, y + len * v * Math.sin(lift) - droop * len * v * v, Math.cos(a) * f]; };
        part(out, 'leaf', tube([P(0), P(.33), P(.66), P(1)], .011, 10, 4), C(0x55772a), v => Math.max(0, v - y) * .5);
        for (let k = 1; k < 11; k++) { const v = k / 11.5, p = P(v), l = .24 * Math.sin(PI * (v * .82 + .12)); for (const s of [-1, 1]) leafAt(out, ...p, a + s * r(1.15, 1.45), l, l * .34, .15, .35, col, { nu: 2, nv: 4, th: .004 }); } } },
    sukkulente: (out, r, y) => { const col = C(r.pick([0x6f9c8a, 0x87a878, 0x7d93a0])), tip = C(r.pick([0xb8516a, 0xc97a44]));
      const rosette = (x, z, s, yy) => { for (let i = 0; i < 30; i++) { const t = i / 30, l = (.16 + .42 * (1 - t)) * s; leafAt(out, x, yy + t * .14 * s, z, i * 2.4, l, l * .46, .12 + t * 1.25, -.12, col, { nu: 4, nv: 6, th: .045 * s, cup: .1, tip, sway: 0, shape: v => Math.pow(Math.sin(PI * Math.min(1, v * .75 + .14)), .9) }); } };
      rosette(0, 0, 1.05, y + .04); for (let k = 0; k < 3; k++) { const a = r(0, TAU); rosette(Math.sin(a) * .38, Math.cos(a) * .38, r(.3, .5), y + .02); } },
    lavendel: (out, r, y) => { const grey = C(0x7d9a72), bloom = C(r.pick([0x7c5cc4, 0x9270cf, 0x6a58b0]));
      for (let i = 0; i < Math.round(20 + 22 * LOD); i++) { const a = r(0, TAU), d = Math.sqrt(r()), h = r(.6, 1.15), x = Math.sin(a) * d * .5, z = Math.cos(a) * d * .5;
        part(out, 'leaf', tube([[x * .4, y, z * .4], [x * .8, y + h * .6, z * .8], [x, y + h, z]], .008, 6, 3), grey, v => (v - y) * .7);
        for (let k = 0; k < 5; k++) part(out, 'leaf', at(new THREE.OctahedronGeometry(.046 - k * .004, 0).scale(1, 1.5, 1), x + r(-.02, .02), y + h + k * .062, z + r(-.02, .02)), mix(bloom, C(0xc9b4f0), r(0, .6)), (h + k * .04) * .7);
        if (i % 2) leafAt(out, x * .6, y + r(.05, .3), z * .6, r(0, TAU), r(.25, .4), .045, r(.6, 1.3), .2, grey, { nu: 2, nv: 4, th: .006 }); } },
    kraut: (out, r, y) => { for (let i = 0; i < 17; i++) { const a = r(0, TAU), d = Math.sqrt(r()) * .45, h = r(.3, .85), x = Math.sin(a) * d, z = Math.cos(a) * d, col = C(r.pick(GREEN)).offsetHSL(r(-.03, .02), r(-.05, .1), r(-.03, .06));
        part(out, 'leaf', tube([[x * .3, y, z * .3], [x * .8, y + h * .65, z * .8], [x, y + h, z]], .012, 7, 4), C(0x5d8236), v => (v - y) * .7);
        for (let k = 1; k <= 4; k++) { const v = k / 4, l = r(.14, .24) * (1.15 - v * .3); for (const s of [0, PI]) leafAt(out, x * v, y + h * v, z * v, k * 1.6 + s + i, l, l * .68, r(.1, .6), .3, col, { nu: 4, nv: 5, th: .008 }); } } },
  };
  // a ring of petals that folds up at night: the shader walks each vertex from the open to the closed shape
  const bluete = (out, x, y, z, len, col, n = 5, wid = .8, open = .3) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + x * 3, petal = lift => blade(2, 2, (u, v, q) => { const f = len * v * Math.cos(lift), k = u * len * wid * .5 * Math.sin(PI * Math.min(1, v * .75 + .12));
        q.set(x + Math.sin(a) * f + Math.cos(a) * k, y + len * v * Math.sin(lift) + Math.abs(u) * len * .08, z + Math.cos(a) * f - Math.sin(a) * k); }, 0);
      const g0 = petal(open).toNonIndexed(), g1 = petal(1.42).toNonIndexed(); part(out, 'leaf', g0, (px, py, pz) => mix(col.clone().offsetHSL(0, 0, .14), col, Math.hypot(px - x, pz - z) / len), .5);
      const g = out[out.length - 1].g, A = g.attributes.aClose.array, P0 = g.attributes.position.array, P1 = g1.attributes.position.array; for (let k = 0; k < A.length; k++) A[k] = P1[k] - P0[k]; } };
  // a round leaf (geranium, nasturtium): a dished disc, scalloped, with veins running out from the stalk
  const rund = (out, x, y, z, rad, col, o = {}) => { const { seg = 11, zone = 0, yaw = 0, tilt = .3 } = o, n = Math.max(7, Math.round(seg * LOD)), pos = [], uv = [], cols = [], pale = col.clone().offsetHSL(-.03, 0, .2), ring = col.clone().offsetHSL(-.05, 0, -.13);
    const pt = (a, f) => { const k = f * rad * (1 + .08 * Math.sin(a * 7) * f), px = Math.sin(a) * k, pz = Math.cos(a) * k; return [x + px, y + f * f * rad * .22 + pz * Math.sin(tilt) * Math.cos(yaw) + px * Math.sin(tilt) * Math.sin(yaw), z + pz]; };
    const tri = (a, ca, b, cb, c, cc) => { pos.push(...a, ...b, ...c); for (const q of [ca, cb, cc]) { cols.push(q); uv.push(.5, .5); } };
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, mid = zone ? ring : col, c0 = pt(0, 0);
      tri(c0, pale, pt(a, .6), mid, pt(m, .6), mid); tri(c0, pale, pt(m, .6), mid, pt(b, .6), mid);
      for (const [p, q] of [[a, m], [m, b]]) { tri(pt(p, .6), mid, pt(p, 1), p === a ? pale : col, pt(q, 1), q === b ? pale : col); tri(pt(p, .6), mid, pt(q, 1), q === b ? pale : col, pt(q, .6), mid); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    let i = 0; return part(out, 'leaf', g, () => cols[i++], 1); };
  Object.assign(PLANT, {
    geranie: (out, r, y) => { const col = C(r.pick([0x4f8a36, 0x5c9438])), bloom = C(r.pick([0xd8262c, 0xe8487a, 0xf06a50, 0xf2e8e0]));
      for (let i = 0; i < 22; i++) { const a = i * 2.4, d = Math.sqrt(r()) * .55, h = r(.12, .55) * (1 - d * .5), x = Math.sin(a) * d, z = Math.cos(a) * d;
        part(out, 'leaf', tube([[x * .3, y, z * .3], [x * .8, y + h * .8, z * .8], [x, y + h, z]], .012, 3, 3), C(0x5d8236), .3);
        rund(out, x, y + h, z, r(.13, .22), col.clone().offsetHSL(r(-.02, .02), 0, r(-.05, .05)), { zone: 1, yaw: a, tilt: r(.1, .7) }); }
      for (let k = 0; k < 5; k++) { const a = k * 2.4 + r(0, 1), d = r(.1, .42), h = r(.65, .95), x = Math.sin(a) * d, z = Math.cos(a) * d;
        part(out, 'leaf', tube([[x * .3, y, z * .3], [x * .8, y + h * .7, z * .8], [x, y + h, z]], .014, 5, 3), C(0x6a8a3c), v => (v - y) * .6);
        for (let i = 0; i < 7; i++) { const q = i * 2.4, e = Math.sqrt(i / 7) * .12; bluete(out, x + Math.sin(q) * e, y + h + .08 - e * e * 3, z + Math.cos(q) * e, .072, bloom.clone().offsetHSL(0, 0, r(-.06, .06)), 4, 1.3); } } },
    kresse: (out, r, y) => { const col = C(0x74a83c), orange = [C(0xf28a18), C(0xf2bc20), C(0xd8481c)];
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r(0, .5), out1 = r(.55, 1), drop = r(.1, .9), s = Math.sin(a), c = Math.cos(a);
        const P = [[0, y, 0], [s * out1 * .55, y + r(.15, .4), c * out1 * .55], [s * out1 * .85, y + .08, c * out1 * .85], [s * out1, y - drop, c * out1]];
        part(out, 'leaf', tube(P, .012, 7, 3), C(0x8aaa50), v => Math.max(0, v - y + .5) * .3);
        for (let i = 1; i < 4; i++) { const p = P[i], q = P[i - 1], f = r(.4, .9); rund(out, q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f + r(.06, .16), q[2] + (p[2] - q[2]) * f, r(.1, .17), col.clone().offsetHSL(r(-.03, .02), 0, r(-.05, .06)), { yaw: a, tilt: r(0, .6) }); }
        if (k % 2 === 0) bluete(out, P[2][0], P[2][1] + .2, P[2][2], r(.12, .17), r.pick(orange), 5, 1); } },
    efeu: (out, r, y) => { for (let k = 0; k < 9; k++) { const a = r(-1.3, 1.3) + (k % 4 === 3 ? PI : 0), s = Math.sin(a), c = Math.cos(a), L = r(.55, y * .95), col = C(r.pick([0x2f5e30, 0x3d7036, 0x517e34]));
        const P = [[s * .2, y, c * .2], [s * .68, y + .08, c * .68], [s * .82, y - L * .4, c * .82], [s * r(.75, 1), y - L, c * r(.75, 1)]], curve = new THREE.CatmullRomCurve3(P.map(p => new V3(...p))), q = new V3();
        part(out, 'leaf', tube(P, .011, 10, 3), C(0x5a6a2c), .15);
        for (let i = 1; i < 11; i++) { curve.getPointAt(i / 10.5, q); const l = r(.13, .22) * (1.1 - i / 26); leafAt(out, q.x, q.y, q.z, a + (i % 2 ? 1 : -1) * r(.4, 1.5), l, l * 1.05, r(-.5, .2), .3, col, { nu: 4, nv: 5, th: .005, sway: .35, shape: v => Math.sin(PI * Math.min(1, v * .85 + .1)) ** .6 * (1 - .3 * Math.max(0, Math.sin(v * 9 - 1))) }); } }
      for (let i = 0; i < 18; i++) { const a = r(0, TAU), d = r(0, .5); leafAt(out, Math.sin(a) * d, y + r(0, .18), Math.cos(a) * d, a, .2, .2, r(.1, .7), .3, C(0x3d7036), { nu: 4, nv: 5, th: .005, sway: .4 }); } },
    tomate: (out, r, y) => { const green = C(0x4a7e2e), h = r(1.35, 1.75);
      part(out, 'wood', tube([[.06, y, 0], [.08, y + h + .2, .02]], .025, 1, 5), C(0xb08a58));
      part(out, 'leaf', tube([[0, y, 0], [-.04, y + h * .4, .05], [.05, y + h * .7, -.04], [0, y + h, 0]], .024, 10, 4), C(0x5d8236), v => (v - y) * .25);
      for (let k = 0; k < 9; k++) { const v = .18 + k * .095, a = k * 2.4, s = Math.sin(a), c = Math.cos(a), L = r(.35, .55) * (1 - v * .35), bx = s * L, bz = c * L, by = y + h * v;
        part(out, 'leaf', tube([[0, by, 0], [bx * .6, by + .12, bz * .6], [bx, by + .06, bz]], .01, 4, 3), green, .3);
        for (let i = 1; i <= 3; i++) for (const side of i === 3 ? [0] : [-1, 1]) leafAt(out, bx * i / 3, by + .1, bz * i / 3, a + side * 1.25, r(.15, .24), r(.09, .12), r(-.1, .3), .4, green.clone().offsetHSL(r(-.02, .02), 0, r(-.04, .06)), { nu: 4, nv: 5, th: .005 }); }
      for (let k = 0; k < 4; k++) { const a = k * 1.9 + .6, v = r(.3, .72), x = Math.sin(a) * .2, z = Math.cos(a) * .2, red = k < 3;
        for (let i = 0; i < 4; i++) { const rad = r(.055, .085); part(out, 'glaze', at(ball(rad, 10, 7), x + r(-.08, .08), y + h * v - i * .07, z + r(-.08, .08)), C(red && i < 3 ? r.pick([0xd8301c, 0xe85a20]) : 0x8aa838)); } } },
  });
  // eight kinds of pot; height about 1, mouth radius about .65, on a saucer with a little water
  const FORMEN = ['klassisch', 'bauch', 'hoch', 'schale', 'glasur', 'zink', 'beton', 'kanne'];
  const fein = (pts, step = .07) => { const l = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / step)); for (let k = 1; k <= n; k++) l.push([a + (c - a) * k / n, b + (d - b) * k / n]); } return l; };
  const topf = (seed, o = {}) => { const r = rng(seed), out = [], art = o.art ?? r.pick(FORMEN), flare = r(.4, .5), rim = r(.62, .7);
    const PROF = {
      klassisch: [[0, .05], [flare, .05], [flare + .03, .09], [rim - .03, .8], [rim + .06, .81], [rim + .08, .99], [rim + .04, 1.03], [rim - .06, 1.01], [rim - .08, .84]],
      bauch: [[0, .05], [.36, .05], [.4, .08], [.64, .24], [.77, .46], [.72, .68], [.54, .86], [.5, .94], [.6, 1], [.61, 1.05], [.52, 1.05], [.45, .92]],
      hoch: [[0, .05], [.34, .05], [.37, .1], [.45, .8], [.52, 1.45], [.6, 1.48], [.61, 1.6], [.54, 1.62], [.48, 1.42]],
      schale: [[0, .05], [.5, .05], [.56, .09], [.82, .3], [.92, .46], [.95, .5], [.92, .53], [.85, .5], [.8, .4]],
      glasur: [[0, .05], [.45, .05], [.52, .1], [.6, .35], [.62, .75], [.58, .95], [.66, 1.08], [.65, 1.13], [.56, 1.1], [.52, .96]],
      zink: [[0, .05], [.45, .05], [.47, .08], [.55, .45], [.59, .48], [.57, .52], [.66, .96], [.7, .98], [.7, 1.03], [.63, 1.02], [.6, .86]],
    };
    const top = art === 'beton' ? 1 : art === 'kanne' ? .8 : Math.max(...PROF[art].map(p => p[1])), mouth = art === 'beton' ? .56 : art === 'kanne' ? .27 : PROF[art].at(-1)[0], sy = art === 'beton' ? .9 : art === 'kanne' ? .72 : PROF[art].at(-1)[1];
    const clay = C(r.pick([0xc0603a, 0xaa5034, 0xcc7a48, 0xb56a46, 0xc9895e])), lime = C(0xe4dac6), moss = C(0x4f6a2a), chip = r(-PI, PI), wet = r(-PI, PI), glazeC = C(r.pick(GLAZE));
    const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const terra = (x, y, z) => { const a = Math.atan2(x, z); let c = mix(clay, clay.clone().multiplyScalar(.74), noise(a * 2.2 + seed, y * 3.1) * .9 + .1);
      c = mix(c, clay.clone().multiplyScalar(.52), (1.25 - near(a, wet) * 1.8 - y / top) * 1.6);                                   // a water stain climbing from the foot
      c = mix(c, lime, (1 - Math.abs(y / top - .74 - .05 * noise(a * 3, seed)) * 9) * (.45 + .55 * noise(a * 9, y * 13 + seed)));      // lime line under the rim
      c = mix(c, moss, (.3 + .16 * noise(a * 5 + seed, 3) - y / top + .1 * noise(a * 23, y * 31)) * 4);
      return near(a, chip) < .2 && y > top - .09 ? C(0xe0a274) : c; };                                                             // fresh break at the chip
    const wob = (a, y) => [1 + .007 * Math.sin(a * 3 + seed) + .005 * noise(a * 3, y * 8 + seed), y > top - .1 && near(a, chip) < .26 ? -.09 * (1 - near(a, chip) / .26) * (1 + .4 * Math.sin(a * 37)) : .006 * Math.sin(a * 2 + seed) * y];
    if (art === 'beton') { const grey = (x, y, z) => { let c = mix(C(0xa8a59c), C(0x77746c), noise(x * 3 + seed, y * 4 + z * 3) * .9); c = mix(c, moss, (.22 - y + .12 * noise(x * 11, z * 11)) * 4); return mix(c, C(0x55524a), (noise(x * 13, y * 13 + z * 13) - .72) * 5); };
      for (const s of [-1, 1]) { part(out, 'stone', at(soft(1.3, .96, .15, .035, 3), 0, .52, s * .575), grey); part(out, 'stone', at(soft(.15, .96, 1.02, .035, 3), s * .575, .52, 0), grey); }
      part(out, 'stone', at(soft(1.05, .1, 1.05, .03, 1), 0, .1, 0), grey); }
    else if (art === 'kanne') { const enamel = C(r.pick([0xe8e2d4, 0x5a7ea8, 0xc8503c])), rusty = (x, y, z) => mix(enamel, C(0x6a3418), (noise(x * 9 + seed, y * 9 + z * 7) - .42) * 3.5);
      part(out, 'glaze', lathe(fein([[0, .05], [.3, .03], [.36, .08], [.5, .22], [.55, .44], [.48, .64], [.3, .76], [.28, .8], [.25, .76]]), 40, (a, y) => [1 + .012 * Math.sin(a * 3 + seed), 0]), rusty);
      part(out, 'glaze', tube([[.45, .32, 0], [.66, .45, 0], [.72, .66, 0], [.88, .82, 0]], .07, 16, 8), rusty);
      part(out, 'metal', tube([[-.42, .66, 0], [-.72, .68, 0], [-.79, .45, 0], [-.66, .27, 0], [-.48, .28, 0]], .045, 20, 8), C(0x3a3430)); }
    else { const m = art === 'glasur' ? 'glaze' : art === 'zink' ? 'metal' : art === 'bauch' && seed % 3 === 0 ? 'glaze' : 'terra', zinc = C(r.pick([0x9ba3a6, 0x8d979c, 0xa8aaa2]));
      const col = m === 'glaze' ? glazeCol(seed, glazeC, C(0xb07450), .2, .42) : m === 'metal' ? (x, y, z) => mix(mix(zinc, C(0xd5d9d6), noise(Math.atan2(x, z) * 6, y * 5 + seed) * .7), C(0x6a5c4c), (.3 - y + noise(x * 9, z * 9) * .2) * 2) : terra;
      part(out, m, lathe(fein(PROF[art], .09), 30, wob), col);
      if (art === 'zink') { part(out, 'metal', tube([[-.69, .92, 0], [-.6, 1.3, .06], [0, 1.45, .1], [.6, 1.3, .06], [.69, .92, 0]], .018, 24, 5), C(0x7a7c7c)); part(out, 'wood', at(cyl(.045, .045, .34, 8), 0, 1.45, .1, 0, 0, PI / 2), C(0x9a6a3a)); }
      // a hairline crack wandering down from the rim
      if (m === 'terra' && seed % 2 === 0) { const prof = PROF[art].slice(1, -3), a0 = chip + 2, pts = []; for (let i = 0; i < 7; i++) { const y = top * .9 - i * top * .085; let k = prof.findIndex(p => p[1] >= y); if (k < 1) k = 1; const [x0, y0] = prof[k - 1], [x1, y1] = prof[k], R = x0 + (x1 - x0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0 || 1))) + .008, a = a0 + r(-.07, .07) + i * .02; pts.push([Math.sin(a) * R, y, Math.cos(a) * R]); }
        part(out, 'matte', tube(pts, .0065, 18, 3), C(0x2e160c)); } }
    // saucer with a skin of water, the drain hole at the foot
    if (art !== 'kanne' && art !== 'zink') { const R = art === 'beton' ? .82 : art === 'schale' ? .72 : .66;
      part(out, art === 'glasur' ? 'glaze' : 'terra', lathe([[0, 0], [R - .06, 0], [R + .03, .09], [R, .12], [R - .07, .055], [0, .055]], 28), art === 'glasur' ? glazeC.clone().multiplyScalar(.7) : terra);
      part(out, 'glaze', at(new THREE.RingGeometry(.2, R - .055, 28, 1).rotateX(-PI / 2), 0, .068, 0), C(0x23302c));
      part(out, 'matte', at(new THREE.CircleGeometry(.045, 10), 0, .11, art === 'beton' ? .655 : art === 'hoch' ? .385 : art === 'bauch' ? .46 : art === 'schale' ? .6 : .52), C(0x140c08)); }
    erde(out, r, mouth - .01, sy, art === 'beton' ? mouth : 0);
    if (seed % 3 === 1) { const x = -mouth * .55; part(out, 'wood', at(soft(.035, .34, .02, .006, 1), x, sy + .17, .12, 0, 0, .12), C(0xd8c49a)); part(out, 'wood', at(soft(.24, .14, .025, .01, 1), x - .03, sy + .36, .12, 0, r(-.5, .5), .12), C(0xe8dab4)); }   // a plant tag
    if (seed % 5 === 2) { part(out, 'metal', at(blade(3, 5, (u, v, q) => q.set(u * .09 * Math.sin(PI * Math.min(1, v * .6 + .4)), v * .3, u * u * .04), .005), mouth * .5, sy - .1, .2, 0, 0, -.4), C(0xa8aeb2)); part(out, 'wood', tube([[mouth * .5 + .1, sy + .2, .2], [mouth * .5 + .24, sy + .5, .2]], .045, 1, 8), C(0x9a6a3a)); }
    PLANT[o.pflanze ?? r.pick(Object.keys(PLANT))](out, r, sy);
    return out; };
  // crumbly soil with a few pebbles; square > 0 fills a square mouth of that half width
  const erde = (out, r, sr, sy, square = 0, zz = 0) => { const earth = C(0x3a291c), disc = square ? new THREE.PlaneGeometry(square * 2, (zz || square) * 2, 14, 8).rotateX(-PI / 2) : new THREE.RingGeometry(.001, sr, 24, 5).rotateX(-PI / 2), P = disc.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, sy + .035 * noise(P.getX(i) * 11 + r(0, .1), P.getZ(i) * 11));
    disc.computeVertexNormals(); part(out, 'stone', disc, (x, y, z) => mix(earth, C(0x6a4a2e), noise(x * 17, z * 17) * .9));
    for (let i = 0; i < (square ? 34 : 22); i++) { const a = r(0, TAU), d = Math.sqrt(r()) * (sr - .05), x = square ? r(-square, square) * .93 : Math.sin(a) * d, z = square ? r(-(zz || square), zz || square) * .9 : Math.cos(a) * d;
      part(out, 'stone', at(new THREE.OctahedronGeometry(r(.018, .05), 0).scale(1, .65, 1), x, sy + .025, z, 0, r(0, 3)), mix(earth, C(0xc8b89a), r() * r())); } };

  // ================================================================ flower boxes, long side along x, plants hanging over the edge
  let DICHT = 1;                                                               // fewer plants in the boxes far from any camera
  const MIX = ['geranie', 'kresse', 'lavendel', 'kraut', 'farn', 'geranie', 'tomate'];
  const brett = (out, r, w, h, d, x, y, z, col, m = 'wood') => { const k = r(.82, 1.12), grey = r(.1, .55), base = col.clone().multiplyScalar(k);
    part(out, m, at(soft(w, h, d, .025, 1), x, y, z, 0, 0, r(-.006, .006)), (px, py, pz) => { let c = mix(base, C(0x8a8478), (noise(px * 1.3 + z, py * 9) + grey - .65) * 1.3); c = mix(c, C(0x2c1c10), (.55 - py + noise(px * 5, pz * 5) * .25) * 1.2); return mix(c, C(0x4f6a2a), (noise(px * 2.1 + 5, pz * 3 + py * 4) - .6) * 2 * Math.max(0, 1 - py)); }); };
  const schraube = (out, x, y, z, ry = 0) => part(out, 'metal', at(at(cyl(.045, .045, .03, 5), 0, 0, 0, PI / 2), x, y, z, 0, ry), C(0x6a5a46));
  // a crate body from x0 to x1: slats with gaps on all four sides, corner posts, angles and screws
  const kiste = (out, r, cx, w, d, h, col, rows, y0 = .1) => { const rh = (h - y0) / rows;
    for (let i = 0; i < rows; i++) { const y = y0 + rh * (i + .5);
      for (const s of [-1, 1]) { brett(out, r, w, rh - .05, .11, cx, y, s * d / 2, col); brett(out, r, .11, rh - .05, d - .1, cx + s * w / 2, y, 0, col);
        for (const e of [-1, 1]) schraube(out, cx + e * (w / 2 - .12), y, s * (d / 2 + .065)); } }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { brett(out, r, .2, h, .2, cx + sx * (w / 2 - .09), h / 2, sz * (d / 2 - .09), col.clone().multiplyScalar(.72));
      for (const y of [y0 + .1, h - .1]) { part(out, 'metal', at(soft(.3, .09, .02, .008, 1), cx + sx * (w / 2 - .13), y, sz * (d / 2 + .062)), C(0x4a4038)); part(out, 'metal', at(soft(.02, .09, .3, .008, 1), cx + sx * (w / 2 + .062), y, sz * (d / 2 - .13)), C(0x4a4038)); } }
    brett(out, r, w - .1, .08, d - .1, cx, y0 + .05, 0, col); };
  const bepflanze = (out, r, cx, w, d, h, size) => { erde(out, r, .1, h - .12, w / 2 - .09, d / 2 - .09);
    for (const p of out.splice(out.length - 35)) out.push({ m: p.m, g: p.g.translate(cx, 0, 0) });
    const n = Math.max(2, Math.round(w / 1.15 * DICHT));
    for (let i = 0; i < n; i++) { const x = cx - w / 2 + (i + .5) * w / n + r(-.12, .12), z = (i % 2 ? 1 : -1) * d * .14 + r(-.1, .1), kind = r.pick(MIX), list = [], s = size * r(.85, 1.15);
      PLANT[kind](list, r, 0); for (const p of list) { p.g.scale(s, s, s).rotateY(r(0, TAU)).translate(x, h - .14, z); scaleClose(p.g, s); out.push(p); } }
    // ivy and nasturtium spill over both long sides
    for (let i = 0; i < Math.round(w / 2.2 * DICHT); i++) for (const side of [1, -1]) { if (side < 0 && i % 2) continue; const list = [], x = cx - w / 2 + (i + .5) * 2.2 + r(-.4, .4), s = r(.9, 1.15);
      PLANT[r.pick(['efeu', 'efeu', 'kresse'])](list, r, (h - .1) / s); for (const p of list) { p.g.scale(s, s, s).rotateY(side > 0 ? 0 : PI).translate(x, 0, side * (d / 2 - .55 * s)); scaleClose(p.g, s); out.push(p); } } };
  const scaleClose = (g, s) => { const A = g.attributes.aClose?.array; if (A) for (let i = 0; i < A.length; i++) A[i] *= s; };     // (the folding is small: turning it does not matter)
  const kasten = (seed, o = {}) => { const r = rng(seed), out = [], art = o.art ?? r.pick(['bretter', 'bank', 'wein']), W = o.w ?? 8, D = o.d ?? 2.6, H = o.h ?? 1.5;
    if (art === 'bretter') { kiste(out, r, 0, W, D, H, C(r.pick([0xa8743e, 0x8c5c34, 0x6e8a80])), 3); for (const x of [-W / 2 + .3, W / 2 - .3, 0]) brett(out, r, .3, .14, D - .1, x, .05, 0, C(0x5a3c24)); bepflanze(out, r, 0, W, D, H, 1.15); }
    else if (art === 'bank') { const col = C(0x9a6436), ew = W * .26;
      for (const s of [-1, 1]) { const x = s * (W - ew) / 2; kiste(out, r, x, ew, D, H, col, 3); bepflanze(out, r, x, ew, D, H, 1.15); }
      for (let i = 0; i < 4; i++) brett(out, r, W - ew * 2 + .1, .14, D * .21, 0, .98, -D * .34 + i * D * .227, C(0xc08a4e));
      for (const x of [-W * .1, W * .1]) { brett(out, r, .16, .9, D * .8, x, .46, 0, col); for (let i = 0; i < 4; i++) schraube(out, x, 1.06, -D * .34 + i * D * .227); } }
    else { const col = C(0xd0a66a), a = W * .46, h2 = H * .62;
      kiste(out, r, -W / 2 + a / 2, a, D, H * .8, col, 3); bepflanze(out, r, -W / 2 + a / 2, a, D, H * .8, 1.05);
      kiste(out, r, W / 2 - a / 2, a, D * .92, H, col, 4); bepflanze(out, r, W / 2 - a / 2, a, D * .92, H, 1.1);
      const mid = []; kiste(mid, r, 0, W - a * 2 - .15, D * .8, h2, col.clone().multiplyScalar(.85), 2); bepflanze(mid, r, 0, W - a * 2 - .15, D * .8, h2, .8); out.push(...mid);
      for (const x of [-W / 2 + a / 2, W / 2 - a / 2]) { const y = x < 0 ? H * .45 : H * .55, z = (x < 0 ? D : D * .92) / 2 + .065; part(out, 'matte', at(torus(.26, .022, 32, 5), x, y, z), C(0x4a2c14)); part(out, 'matte', at(torus(.17, .012, 28, 4), x, y, z), C(0x4a2c14));   // a burnt-in ring, no lettering
        part(out, 'matte', tube([[x - .55, y + .3, z], [x - .4, y - .02, z + .14], [x + .4, y - .02, z + .14], [x + .55, y + .3, z]].map(p => [p[0], p[1] + .02, p[2]]), .035, 20, 6), C(0xc9a870)); } }
    return out; };
  // a weathered stone trough for the stone circle
  const trog = seed => { const r = rng(seed), out = [], stone = (x, y, z) => { let c = mix(C(0x9a9488), C(0x66625a), noise(x * 2 + seed, y * 3 + z * 2)); return mix(c, C(0x55702c), (noise(x * 3.3, z * 4.1 + y * 2) - .15) * 1.6); }, W = 4.4, D = 2, H = 1.15;
    for (const s of [-1, 1]) { part(out, 'stone', at(soft(W, H, .34, .12, 4), 0, H / 2, s * (D / 2 - .17)), stone); part(out, 'stone', at(soft(.36, H, D - .6, .12, 4), s * (W / 2 - .18), H / 2, 0), stone); }
    const inner = []; erde(inner, r, .1, H - .16, W / 2 - .34, D / 2 - .32); out.push(...inner);
    for (let i = 0; i < 4; i++) { const list = []; PLANT[r.pick(['farn', 'lavendel', 'sukkulente', 'kraut'])](list, r, 0); for (const p of list) { p.g.translate(-W / 2 + .8 + i * .95, H - .18, r(-.15, .15)); out.push(p); } }
    for (let i = 0; i < 2; i++) { const list = []; PLANT.efeu(list, r, H - .1); for (const p of list) { p.g.translate(r(-1.4, 1.4), 0, D / 2 - .55); out.push(p); } }
    return out; };

  // ================================================================ garden things
  const giesskanne = (seed, o = {}) => { const r = rng(seed), out = [], col = C(o.farbe ?? r.pick([0x3f8a96, 0x9aa4a6, 0x6e8c4a])), brass = C(0xc99d4e);
    const body = (x, y, z) => mix(mix(col, col.clone().multiplyScalar(.7), noise(x * 4 + seed, y * 4) * .7), C(0x7a4a28), (noise(x * 7, z * 7 + y * 5) - .55) * 2.6 + (.14 - y) * 2);
    part(out, 'metal', lathe([[0, 0], [.7, 0], [.75, .06], [.72, .1], [.68, 1.3], [.72, 1.33], [.72, 1.4], [.66, 1.42], [.5, 1.46], [.34, 1.44], [.34, 1.4]], 44), body);
    for (const y of [.16, 1.22]) part(out, 'metal', at(torus(.7, .022, 44, 6), 0, y, 0, PI / 2), brass);
    part(out, 'metal', tube([[.6, .3, 0], [1.05, .72, 0], [1.45, 1.2, 0], [1.74, 1.5, 0]], .085, 18, 10), body);
    part(out, 'metal', tube([[.68, 1.05, 0], [1.22, .93, 0]], .025, 4, 6), brass);
    const rose = lathe([[0, 0], [.09, 0], [.2, .2], [.21, .25], [0, .28]], 24); part(out, 'metal', at(rose, 1.72, 1.48, 0, 0, 0, -.85), brass);
    for (let i = 0; i < 19; i++) { const a = i * 2.4, d = Math.sqrt(i / 19) * .16; part(out, 'matte', at(at(ball(.013, 6, 4), Math.sin(a) * d, .272, Math.cos(a) * d), 1.72, 1.48, 0, 0, 0, -.85), C(0x17120c)); }
    part(out, 'metal', tube([[-.55, 1.38, 0], [-.3, 1.98, 0], [.2, 2.02, 0], [.45, 1.42, 0]], .06, 24, 9), brass);
    part(out, 'metal', tube([[-.68, 1.15, 0], [-1.08, 1.05, 0], [-1.05, .45, 0], [-.7, .32, 0]], .055, 20, 8), body);
    return out; };
  const radio = (seed) => { const r = rng(seed), out = [], col = C(r.pick([0x5f9e8c, 0xc4553a, 0x7a4a28])), brass = C(0xd2a65a), cream = C(0xe9dfc4), w = 2.2, h = 1.4, d = .85;
    part(out, 'glaze', at(soft(w, h, d, .24, 5), 0, h / 2 + .1, 0), col);
    for (const s of [-1, 1]) part(out, 'metal', at(cyl(.07, .05, .12, 12), s * .75, .06, 0), brass);
    part(out, 'matte', at(soft(1.12, .96, .06, .02, 2), -.45, .8, d / 2), C(0x8a7452));
    for (let i = 0; i < 8; i++) part(out, 'metal', at(soft(1.16, .035, .045, .016, 2), -.45, .42 + i * .11, d / 2 + .05), brass);
    part(out, 'glaze', at(cyl(.36, .36, .07, 32), .6, 1.02, d / 2, PI / 2), cream);
    part(out, 'metal', at(torus(.37, .04, 36, 8), .6, 1.02, d / 2 + .04), brass);
    for (let i = 0; i < 11; i++) { const a = -2 + i * .4; part(out, 'matte', at(soft(.018, i % 5 ? .05 : .09, .012, .004, 1), 0, .27, 0, 0, 0, a).translate(.6, 1.02, d / 2 + .05), C(0x2a2018)); }
    part(out, 'matte', at(soft(.025, .3, .012, .006, 1), 0, .1, 0, 0, 0, r(-1.2, 1.2)).translate(.6, 1.02, d / 2 + .055), C(0xb52a20));
    for (const x of [.34, .86]) { part(out, 'metal', at(cyl(.13, .15, .14, 24), x, .42, d / 2 + .04, PI / 2), brass); part(out, 'matte', at(soft(.025, .11, .02, .008, 1), x, .46, d / 2 + .12), C(0x251c12)); }
    part(out, 'matte', tube([[-.7, h + .08, 0], [-.55, h + .42, 0], [.55, h + .42, 0], [.7, h + .08, 0]], .065, 24, 9), C(0x6e3d22));
    for (const x of [-.7, .7]) part(out, 'metal', at(cyl(.09, .09, .1, 14), x, h + .11, 0), brass);
    part(out, 'metal', tube([[.85, h, -.2], [1.25, h + 1.05, -.24], [1.55, h + 1.8, -.28]], .018, 12, 6), C(0xd8d8d4));
    part(out, 'metal', at(ball(.045), 1.55, h + 1.8, -.28), C(0xd8d8d4));
    return out; };
  // a plump cushion standing upright, with piping
  const kissen = (seed, o = {}) => { const r = rng(seed), out = [], col = C(o.farbe ?? r.pick([0xf2b840, 0x3fae9c, 0xd9663c])), w = o.w ?? 1.75, h = o.h ?? 1.5, alt = col.clone().offsetHSL(r(.02, .08), 0, -.17), pat = r.pick([0, 1, 2]);
    part(out, 'matte', soft(w, h, .34, .16, 7, 1.1), (x, y) => (pat === 0 ? Math.sin(x * 14) > .5 : pat === 1 ? Math.sin(x * 9) * Math.sin(y * 9) > .35 : Math.sin((x + y) * 10) > .7) ? alt : col);
    const x = w / 2 - .05, y = h / 2 - .05;
    part(out, 'matte', tube([[-x, -y, 0], [0, -y * .97, 0], [x, -y, 0], [x * .97, 0, 0], [x, y, 0], [0, y * .97, 0], [-x, y, 0], [-x * .97, 0, 0], [-x, -y, 0]], .032, 80, 6), alt);
    part(out, 'metal', at(ball(.075, 12, 8).scale(1, 1, .45), 0, 0, .35), C(0xb98a48));
    return out; };
  // a plaid thrown over an edge: along u across the width, v runs over the top and hangs down on both sides
  const decke = seed => { const r = rng(seed), out = [], a = C(r.pick([0xb0492e, 0x2f5d73, 0x6b7a3a])), b = C(0xe8d9b4), c = a.clone().multiplyScalar(.55), W = 2.2, HT = .55, L = 3.4;
    const g = blade(30, 40, (u, v, q) => { const s = (v - .48) * L, fold = Math.sin(u * 9 + seed) * .07 + Math.sin(u * 4 - v * 5) * .05, x = u * W / 2 + Math.sin(v * 7 + u) * .05;
      if (Math.abs(s) < HT) q.set(x, .04 + fold * .5, s); else { const sg = Math.sign(s), e = Math.abs(s) - HT; q.set(x, .04 - e + Math.max(0, .1 - e) * .3, sg * (HT + Math.min(.09, e) + fold * Math.min(1, e * 2))); } }, .03);
    const uv = g.attributes.uv, P = g.attributes.position, col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const sx = (uv.getX(i) * 7) % 1, sy = (uv.getY(i) * 10) % 1; const k = (sx < .34 ? 1 : 0) + (sy < .34 ? 1 : 0); (k === 2 ? c : k === 1 ? a : b).toArray(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(P.count), 1)); g.setAttribute('aClose', new THREE.BufferAttribute(new Float32Array(P.count * 3), 3)); uv.array.forEach((v, i) => uv.array[i] = v * 3);
    out.push({ m: 'matte', g: g.toNonIndexed() });
    for (let i = 0; i < 40; i++) { const x = -W / 2 + (i + .5) * W / 40, y = .04 - (L * .52 - HT); part(out, 'matte', tube([[x, y, HT + .1], [x + r(-.03, .03), y - r(.12, .2), HT + .1 + r(-.04, .04)]], .012, 2, 3), i % 6 < 3 ? a : b); }
    return out; };
  const korb = seed => { const r = rng(seed), out = [], straw = C(0xb98c4e), dark = C(0x7d5a2e);
    for (let k = 0; k < 12; k++) { const y = .05 + k * .075, R = .55 + k * .022, g = new THREE.TorusGeometry(R, .042, 6, 72), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getY(i), P.getX(i)), f = 1 + .045 * Math.sin(a * 14 + k * PI); P.setXY(i, P.getX(i) * f, P.getY(i) * f); }
      g.computeVertexNormals(); part(out, 'matte', at(g, 0, y, 0, PI / 2), mix(straw, dark, r(0, .5))); }
    part(out, 'matte', at(cyl(.56, .54, .08, 32), 0, .04, 0), dark); part(out, 'matte', at(torus(.82, .075, 56, 9), 0, .93, 0, PI / 2), dark);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; part(out, 'matte', tube([[Math.sin(a) * .56, 0, Math.cos(a) * .56], [Math.sin(a) * .8, .93, Math.cos(a) * .8]], .028, 2, 6), dark); }
    part(out, 'matte', tube([[-.8, .93, 0], [-.55, 1.55, 0], [0, 1.78, 0], [.55, 1.55, 0], [.8, .93, 0]], .055, 30, 8), straw);
    // balls of yarn inside
    for (let i = 0; i < 4; i++) { const x = r(-.35, .35), z = r(-.35, .35), col = C(r.pick([0xc0486a, 0x3fae9c, 0xf2b840, 0xe8e0cc])); part(out, 'matte', at(ball(.27, 14, 10), x, .82, z), col);
      for (let k = 0; k < 7; k++) part(out, 'matte', at(torus(.27, .016, 24, 4), x, .82, z, r(0, PI), r(0, PI)), col.clone().multiplyScalar(r(.75, 1.15))); }
    return out; };
  const werkzeug = seed => { const out = [], steel = C(0xaab0b4), wood = C(0x9a6a3a), rot = C(0xb8442e);
    part(out, 'metal', at(blade(8, 10, (u, v, q) => q.set(u * .2 * Math.sin(PI * Math.min(1, v * .6 + .4)), u * u * .09, v * .62), .006), -.45, .02, 0, 0, .3), steel);
    part(out, 'metal', tube([[-.45, .03, 0], [-.48, .09, -.08], [-.51, .09, -.16]], .025, 6, 6), steel);
    part(out, 'matte', tube([[-.51, .09, -.16], [-.62, .08, -.55]], .07, 3, 10), wood);
    for (const s of [-1, 1]) { part(out, 'metal', at(blade(4, 8, (u, v, q) => q.set(u * .055 * (1 - v), 0, v * .5), .012), .35, .04 + s * .012, .05, 0, s * .28), steel);
      part(out, 'glaze', tube([[.35, .05, .05], [.35 + s * .14, .05, -.22], [.35 + s * .2, .05, -.48], [.35 + s * .08, .05, -.52]], .032, 14, 7), rot); }
    part(out, 'metal', at(cyl(.035, .035, .07, 10), .35, .05, .05), C(0xc99d4e));
    return out; };
  const spule = seed => { const r = rng(seed), out = [], wood = C(0xa97a44), cord = C(0xe8e0cc);
    part(out, 'matte', at(cyl(.09, .09, .62, 14), 0, .26, 0, 0, 0, PI / 2), wood);
    for (const s of [-1, 1]) { part(out, 'matte', at(cyl(.26, .26, .05, 28), s * .24, .26, 0, 0, 0, PI / 2), wood); part(out, 'matte', at(cyl(.06, .06, .16, 10), s * .38, .26, 0, 0, 0, PI / 2), C(r.pick([0xb8442e, 0x2f5d73]))); }
    for (let i = 0; i < 26; i++) part(out, 'matte', at(torus(.13 + r(0, .025), .012, 24, 4), -.19 + i * .015, .26, 0, 0, PI / 2 + r(-.05, .05)), cord);
    part(out, 'matte', tube([[0, .4, .02], [.5, .03, .4], [1.3, .02, .1], [1.9, .02, -.6]], .009, 40, 3), cord);
    return out; };

  // ================================================================ sunken finds
  const sea = C(0x4f8a70), rust = C(0x8a4a26);
  const crust = (base, amt = 1) => (x, y, z) => mix(mix(base, sea, noise(x * 4, z * 4 + y * 3) * amt), rust, (noise(x * 9 + 3, y * 9 + z * 5) - .55) * 1.8 * amt);
  const barnacles = (out, r, n, radius, y) => { for (let i = 0; i < n; i++) { const a = r(0, TAU), s = r(.05, .11); part(out, 'matte', at(lathe([[s, 0], [s * .65, s * .7], [s * .3, s * .85], [s * .22, s * .5]], 9), Math.sin(a) * radius, y + r(-.1, .1), Math.cos(a) * radius), C(0xd9d2bc)); } };
  const flasche = seed => { const r = rng(seed), out = [], green = C(0x1f5a3c);
    part(out, 'glaze', lathe([[0, .1], [.28, 0], [.38, .06], [.38, .95], [.3, 1.15], [.13, 1.32], [.12, 1.66], [.15, 1.68], [.15, 1.74], [.1, 1.75]], 32), (x, y, z) => mix(green, C(0x8ab89a), noise(x * 6 + seed, y * 5) * .55));
    part(out, 'matte', at(cyl(.105, .09, .18, 14), 0, 1.8, 0), C(0xb99260)); part(out, 'matte', at(cyl(.385, .385, .42, 32), 0, .5, 0), C(0xd8c89c)); barnacles(out, r, 9, .37, .22);
    return out; };
  const truhe = seed => { const r = rng(seed), out = [], wood = C(0x6a4226), brass = C(0xc99d4e), w = 2.4, d = 1.4, h = 1;
    const plank = (x, y, z) => mix(wood.clone().multiplyScalar(.8 + .35 * Math.abs(noise(Math.floor(y * 4.2) * 3.1, seed))), sea, noise(x * 3, z * 3 + y) * .5);
    part(out, 'matte', at(soft(w, h, d, .06, 2), 0, h / 2, 0), plank);
    const lid = []; part(lid, 'matte', at(new THREE.CylinderGeometry(d / 2, d / 2, w, 22, 1, false, 0, PI).rotateZ(PI / 2).scale(1, .72, 1), 0, 0, d / 2), plank);
    for (const x of [-.85, 0, .85]) part(lid, 'metal', at(torus(d / 2 + .012, .06, 28, 6, PI).rotateY(PI / 2).scale(1, .72, 1), x, 0, d / 2), crust(brass, .7));
    for (const p of lid) out.push({ m: p.m, g: at(p.g, 0, h + .02, -d / 2, -.62) });
    for (const x of [-.85, 0, .85]) part(out, 'metal', at(soft(.13, h + .04, d + .05, .03, 2), x, h / 2, 0), crust(brass, .7));
    part(out, 'metal', at(soft(.3, .34, .08, .03, 2), 0, h - .16, d / 2 + .02), crust(brass, .4));
    for (let i = 0; i < 90; i++) { const x = r(-1.05, 1.05), z = r(-.55, .55); part(out, 'metal', at(cyl(.11, .11, .03, 12), x, h + .02 + r(0, .16) * (1 - Math.abs(x)), z, r(-.5, .5), 0, r(-.5, .5)), C(0xf0c352)); }
    for (let i = 0; i < 14; i++) part(out, 'metal', at(cyl(.11, .11, .03, 12), r(-1.5, 1.5), r(.02, .05), d / 2 + r(.15, .9), r(-.2, .2), 0, r(-.2, .2)), C(0xf0c352));
    barnacles(out, r, 14, 1.2, .14);
    return out; };
  const porzellan = seed => { const r = rng(seed), out = [], white = C(0xeee9dc), blue = C(0x2c4f8c);
    const deco = (x, y, z) => mix(white, blue, (Math.sin(Math.atan2(x, z) * 9) * Math.sin(y * 16) - .25) * 3 + (Math.abs(y - .66) < .04 ? 1 : 0));
    const vase = []; part(vase, 'glaze', lathe([[0, .03], [.26, 0], [.3, .04], [.46, .32], [.44, .55], [.2, .78], [.18, .95], [.27, 1.05], [.23, 1.06]], 40, (a, y) => [1, y > .9 ? .09 * noise(a * 5, seed) : 0], TAU * .82), deco);
    for (const p of vase) out.push({ m: p.m, g: at(p.g, -.5, .06, 0, .28, r(0, TAU), .5) });
    for (let i = 0; i < 2; i++) { const plate = lathe([[0, .02], [.3, 0], [.55, .1], [.57, .13], [.52, .12], [.3, .04], [0, .045]], 40); part(out, 'glaze', at(plate, .5 + i * .15, .02 + i * .1, .15 * i, r(-.12, .12), 0, r(-.12, .12)), (x, y, z) => mix(white, blue, Math.hypot(x - .5 - i * .15, z - .15 * i) > .42 ? 1 : 0)); }
    for (let i = 0; i < 5; i++) part(out, 'glaze', at(lathe([[.3, 0], [.4, .14], [.41, .24]], 6, null, r(.6, 1.1)), r(-1, 1), r(0, .05), r(-.2, 1), r(-1.4, -1), r(0, TAU)), deco);
    return out; };
  const helm = seed => { const r = rng(seed), out = [], copper = C(0xc07440), brass = C(0xc9a050);
    part(out, 'metal', at(ball(.72, 36, 24), 0, 1.15, 0), crust(copper, 1));
    part(out, 'metal', lathe([[0, 0], [1, 0], [1.02, .1], [.86, .28], [.56, .52], [.52, .62]], 36), crust(brass, 1));
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; part(out, 'metal', at(ball(.055), Math.sin(a) * .93, .18, Math.cos(a) * .93), brass); }
    for (const [yaw, R] of [[0, .3], [-1.45, .2], [1.45, .2]]) { const s = Math.sin(yaw), c = Math.cos(yaw);
      part(out, 'metal', at(torus(R, .085, 32, 10), s * .7, 1.18, c * .7, 0, yaw), crust(brass, .5)); part(out, 'glaze', at(new THREE.CircleGeometry(R, 32), s * .72, 1.18, c * .72, 0, yaw), C(0x0c1c20));
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; part(out, 'metal', at(ball(.035, 8, 6), Math.cos(a) * (R + .03), Math.sin(a) * (R + .03), .07).rotateY(yaw).translate(s * .7, 1.18, c * .7), brass); } }
    part(out, 'metal', at(cyl(.12, .14, .18, 14), 0, 1.92, 0), brass); barnacles(out, r, 10, .86, .34);
    return out; };

  const gruppe = parts => { const g = new THREE.Group(); for (const p of parts) { const m = new THREE.Mesh(p.g, M[p.m]); m.castShadow = m.receiveShadow = true; g.add(m); } return g; };
  window.DINGE = { kasten, trog, bluete, buch, stapel, offen, tasse, untertasse, loeffel, kanne, topf, giesskanne, radio, kissen, decke, korb, werkzeug, spule, flasche, truhe, porzellan, helm, gruppe };

  // ================================================================ set them out
  const shadowT = tex(128, 128, g => { const s = g.createRadialGradient(64, 64, 4, 64, 64, 64); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(.6, 'rgba(0,0,0,.28)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 128); }, false);
  const shadowM = new THREE.MeshBasicMaterial({ map: shadowT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const zone = () => ({ lists: {}, blobs: [] });
  const put = (z, parts, x, y, zz, ry = 0, s = 1, blob = 0) => { for (const p of parts) (z.lists[p.m] || (z.lists[p.m] = [])).push(p.g.scale(s, s, s).rotateY(ry).translate(x, y, zz));
    if (blob) z.blobs.push(new THREE.PlaneGeometry(blob, blob).rotateX(-PI / 2).translate(x, y + .012, zz)); };
  const concat = (list, keys) => { const out = new THREE.BufferGeometry(); for (const [name, size] of keys) { const a = new Float32Array(list.reduce((n, g) => n + g.attributes.position.count, 0) * size); let o = 0;
    for (const g of list) { a.set(g.attributes[name].array, o); o += g.attributes.position.count * size; } out.setAttribute(name, new THREE.BufferAttribute(a, size)); } return out; };
  const build = (z, parent, name) => { const g = new THREE.Group(); g.name = 'dinge-' + name; parent.add(g);
    for (const k in z.lists) { const m = new THREE.Mesh(concat(z.lists[k], [['position', 3], ['normal', 3], ['uv', 2], ['color', 3], ['aSway', 1], ['aClose', 3]]), M[k]); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (z.blobs.length) g.add(new THREE.Mesh(concat(z.blobs.map(b => b.toNonIndexed()), [['position', 3], ['uv', 2]]), shadowM));
    return g; };

  // beside the booth (booth coordinates; the table tops are at 3.23)
  const B = zone(), TOP = 3.23;
  put(B, topf(11, { art: 'glasur', pflanze: 'kraut' }), -4.55, TOP, -.45, .4, .58, .95);
  put(B, topf(23, { art: 'klassisch', pflanze: 'monstera' }), 5.4, 0, .9, 1.9, .92, 1.9);
  put(B, topf(37, { art: 'zink', pflanze: 'geranie' }), -5.5, 0, -1.2, .7, .8, 1.7);
  put(B, untertasse(3, { farbe: 0x2f6f7a }), -3.85, TOP, .35, 0, 1.05, .8);
  put(B, tasse(3, { farbe: 0x2f6f7a }), -3.85, TOP + .032, .35, -.5, 1.05);
  put(B, loeffel(1), -3.62, TOP + .045, .42, .5, .9);
  put(B, stapel(5, 2), -3.95, TOP, -.45, .5, .5, .8);

  // the garden set (set coordinates)
  const G = zone();
  const SPOTS = [[-7.6, 12, 1.2], [7.6, 13.5, 1], [-10.4, 14.2, .7], [-7.4, 19, .9], [7.4, 19.5, 1.3], [8.6, 18, .7], [-13, 13.5, 1.1], [13, 14, .9], [-15, -12, 1.3], [15.5, -11, 1], [-19, 14, .8], [23, 1, 1.1], [-23, 2, .9], [7.8, 25, .8], [-7.8, 25.5, 1]];
  const KIND = ['geranie', 'lavendel', 'sukkulente', 'kraut', 'farn', 'kresse', 'tomate', 'efeu', 'monstera', 'geranie', 'kraut', 'kresse', 'farn', 'geranie', 'lavendel'];
  const FORM = ['klassisch', 'bauch', 'schale', 'beton', 'hoch', 'zink', 'glasur', 'klassisch', 'bauch', 'kanne', 'schale', 'klassisch', 'hoch', 'glasur', 'beton'];
  SPOTS.forEach(([x, z, s], i) => { LOD = z > 8 && Math.abs(x) < 16 ? .65 : .4;
    const art = FORM[i], pflanze = art === 'schale' ? (i % 4 === 2 ? 'sukkulente' : 'kresse') : art === 'hoch' ? (i % 8 === 4 ? 'efeu' : 'geranie') : KIND[i];
    put(G, topf(101 + i * 7, { art, pflanze }), x, .14, z, i % 3 === 0 ? i * 2.4 : (i % 5 - 2) * .4, s * (art === 'hoch' ? 1.15 : 1.35), s * 3.4); });
  // flower boxes where the old beds stood (moved off the lamps): [x, z, turn, kind, lights]
  const BEDS = [[-19, -20, .6, 'bretter'], [19, -20, -.6, 'wein'], [-26.2, 3.2, PI / 2, 'bank'], [26.4, 3.8, -PI / 2, 'bretter'], [-16, 23.5, -.7, 'wein', 1], [16, 23.5, .7, 'bank', 1]];
  const bulbs = [];
  BEDS.forEach(([x, z, ry, art, lights], i) => { LOD = z > 8 ? .45 : .35; DICHT = z > 8 ? 1 : .65; put(G, kasten(300 + i * 13, { art }), x, .1, z, ry, 1, 0);
    G.blobs.push(new THREE.PlaneGeometry(9.6, 4).rotateX(-PI / 2).rotateY(ry).translate(x, .17, z));
    if (!lights) return;
    // a string of small lamps round the rim, sagging between its pegs
    const c = Math.cos(ry), sn = Math.sin(ry), W = (lx, ly, lz) => [x + c * lx + sn * lz, ly, z - sn * lx + c * lz], corners = [[-4.15, 1.45], [-1.4, 1.5], [1.4, 1.5], [4.15, 1.45], [4.15, -1.45], [1.4, -1.5], [-1.4, -1.5], [-4.15, -1.45], [-4.15, 1.45]], wire = [];
    for (let k = 0; k < corners.length - 1; k++) { const [ax, az] = corners[k], [bx, bz] = corners[k + 1]; for (let j = 0; j < 6; j++) { const f = j / 6, p = W(ax + (bx - ax) * f, 1.72 - Math.sin(PI * f) * .32, az + (bz - az) * f); wire.push(p); if (j % 2) bulbs.push(new THREE.IcosahedronGeometry(.075, 1).scale(1, 1.3, 1).translate(p[0], p[1] - .1, p[2])); } }
    wire.push(wire[0]); put(G, part([], 'metal', tube(wire, .012, 150, 3), C(0x2a2620)), 0, 0, 0);
  });
  LOD = 1; DICHT = 1;
  // two stone troughs beside the stone circle
  const T = zone(); LOD = .6;
  put(T, trog(5), -11.2, .05, 21.5, .75, 1, 6); put(T, trog(9), 11.2, .05, 21.5, -.75, 1, 6);
  LOD = 1;
  // tea on the crate (top at 2.05)
  put(G, kanne(8, { farbe: 0xe8e0cc }), -16.5, 2.05, 7.9, -.3, 1.05, 1.4);
  [[-15.25, 8.75, 0xc8552f, .6], [-15.05, 7.35, 0x33507e, -2.2]].forEach(([x, z, f, a], i) => { put(G, untertasse(40 + i, { farbe: f }), x, 2.05, z, 0, 1.4, 1.1); put(G, tasse(40 + i, { farbe: f }), x, 2.09, z, a, 1.4); put(G, loeffel(2), x + .38, 2.11, z + .12, a * .3, 1.2); });
  const OPEN = { x: -16.6, y: 2.05, z: 8.9, ry: .25, s: .62 };
  put(G, offen(4), OPEN.x, OPEN.y, OPEN.z, OPEN.ry, OPEN.s);
  put(G, stapel(9, 5), -17.2, .14, 10.4, .3, 1.25, 2.8);
  put(G, radio(2), 16.32, .92, 6.47, -1.15, .72, 1.6);                                                           // on the pallet table of the sitting corner (16g-sofa)
  put(G, giesskanne(6), 13.6, .14, 17, 2.4, 1.05, 2.6);
  put(G, korb(12), 11.6, .14, 11.2, .8, 1.15, 2.4);
  put(G, werkzeug(3), 9, .2, 15.6, -.9, 1.5, 1.4);
  put(G, spule(5), -10.5, .14, 17.5, .6, 1.5, 1.4);
  // on the sofa (its own frame: at 20, 0, 6 turned by -1.2)
  const sofa = (parts, lx, ly, lz, ry = 0, s = 1) => { for (const p of parts) p.g.scale(s, s, s).rotateY(ry).translate(lx, ly, lz).rotateY(-1.2).translate(20, 0, 6); put(G, parts, 0, 0, 0); };
  sofa(kissen(61, { farbe: 0xf2b840 }).map(p => ({ m: p.m, g: p.g.rotateX(-.2).rotateZ(.07) })), -2.1, 2.45, -.48);
  sofa(kissen(62, { farbe: 0x3fae9c }).map(p => ({ m: p.m, g: p.g.rotateX(-.17).rotateZ(-.1) })), 2.15, 2.42, -.46);
  sofa(decke(14), -4.39, 2.84, 0, PI / 2, .9);
  sofa(buch(77, { farbe: 0x9c3b2c }), -.7, 1.76, .55, .5, .75);

  // the sunken finds (island coordinates, on the sand around the stage)
  const S = zone();
  put(S, truhe(3), -12.6, .05, 8.4, .75, 1.1, 4.2);
  { const f = flasche(4).map(p => ({ m: p.m, g: p.g.translate(0, -.8, 0).rotateZ(1.33).translate(0, .42, 0) })); put(S, f, 9.2, .05, 12.2, -.6, 1.2, 2.6); }
  put(S, porzellan(5), -8.6, .05, 12.8, .4, 1.15, 3);
  put(S, helm(6).map(p => ({ m: p.m, g: p.g.rotateZ(.22).rotateX(-.08) })), 12.6, 0, 7.6, -.75, 1.15, 3.2);

  const zB = build(B, booth, 'booth'), zG = build(G, island, 'garden'), zS = build(S, island, 'sea'), zT = build(T, island, 'troughs');
  zG.visible = zS.visible = zT.visible = false;
  const lampM = new THREE.MeshBasicMaterial({ color: 0x554433 }), lampG = concat(bulbs.map(b => b.index ? b.toNonIndexed() : b), [['position', 3]]); zG.add(new THREE.Mesh(lampG, lampM));

  // the turning leaf of the open book, lifted by the wind every few seconds
  const NX = 10, blattG = new THREE.PlaneGeometry(.96, 1.3, NX, 1); blattG.rotateX(-PI / 2).translate(.48, 0, 0);
  { const uv = blattG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * .5); paint(blattG, C(0xffffff)); }
  const bg = new THREE.BufferGeometry(); for (const [n, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) bg.setAttribute(n, new THREE.BufferAttribute(new Float32Array(blattG.getIndex().count * s), s));
  const flatB = blattG.toNonIndexed(); for (const n of ['position', 'normal', 'uv']) bg.attributes[n].array.set(flatB.attributes[n].array); bg.attributes.color.array.fill(1);
  const base = Float32Array.from(flatB.attributes.position.array), blatt = new THREE.Mesh(bg, M.paper);
  blatt.position.set(OPEN.x, OPEN.y, OPEN.z); blatt.rotation.y = OPEN.ry; blatt.scale.setScalar(OPEN.s); blatt.frustumCulled = false; zG.add(blatt);
  const turn = t => { const u = (t % 9) / 2.2, k = u < 1 ? u * u * (3 - 2 * u) : 0, P = bg.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = base[i * 3], a = k * PI - Math.sin(k * PI) * .9 * (x / .96 - .5), y0 = .16 - x * .05; P.setXYZ(i, Math.cos(a) * x, y0 + Math.sin(a) * x + Math.sin(x * 9 + t * 3) * .006, base[i * 3 + 2]); }
    P.needsUpdate = true; bg.computeVertexNormals(); };

  // steam: the booth cup, the two garden cups, the spout
  const STEAM = [[booth, -3.85, TOP + .4, .35], [zG, -15.25, 2.62, 8.75], [zG, -15.05, 2.62, 7.35], [zG, -15.68, 2.86, 8.15]], NS = 7;
  const puffT = tex(64, 64, g => { const s = g.createRadialGradient(32, 32, 2, 32, 32, 32); s.addColorStop(0, 'rgba(255,255,255,.9)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); });
  const puffs = (parent, list) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.length * NS * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: puffT, color: 0xfff4e8, size: .24, transparent: true, opacity: .11, depthWrite: false })); p.frustumCulled = false; parent.add(p);
    return t => { const a = g.attributes.position; let k = 0; for (const [, x, y, z] of list) for (let i = 0; i < NS; i++, k++) { const u = (t * .16 + i / NS) % 1; a.setXYZ(k, x + Math.sin(u * 6 + i + x) * .09 * u, y + u * .8, z + Math.cos(u * 4 + i) * .05 * u); } a.needsUpdate = true; }; };
  const steamB = puffs(zB, STEAM.slice(0, 1)), steamG = puffs(zG, STEAM.slice(1));

  // ---------------------------------------------------------------- put the old stand-ins away
  const OLD = new Set([0xb05c38, 0x4f7d32, 0xe8e0d0, 0x2a1408, 0x4a3c2c]);                // 16c: clay, leaf, china, coffee, soil
  let boothDone = false, gardenDone = false;
  const clearBooth = () => { let n = 0; for (const o of booth.children) { if (o.isMesh && o.material?.color && !o.material.map && OLD.has(o.material.color.getHex())) { o.layers.disableAll(); n++; }
      if (o.isSprite && Math.abs(o.position.x + 3.85) < .4) { o.layers.disableAll(); n++; } } return n > 4; };
  // [x0, x1, y0, y1, z0, z1] in set coordinates; a triangle goes only if all three corners lie inside
  const BOXES = [[-17.8, -14.4, 2.06, 3.8, 6.8, 9.4], [-18.4, -16, .12, 1.7, 9.5, 11.3], [15.2, 17.8, .12, 3.5, 9.3, 10.8], [11.7, 15.5, .12, 2.5, 15.1, 18.9]];
  const SOFA = [[-3.05, -.95, 1.55, 3.25, -.82, -.18], [.95, 3.05, 1.55, 3.25, -.82, -.18]];
  const clearGarden = set => {
    set.updateWorldMatrix(true, true);
    const inv = set.matrixWorld.clone().invert(), m = new THREE.Matrix4(), unSofa = new THREE.Matrix4().makeRotationY(1.2).multiply(new THREE.Matrix4().makeTranslation(-20, 0, -6)), v = [new V3(), new V3(), new V3()], q = new V3();
    const inBox = (p, b) => p.x >= b[0] && p.x <= b[1] && p.y >= b[2] && p.y <= b[3] && p.z >= b[4] && p.z <= b[5];
    let pots = null;
    set.traverse(o => { if (o.isInstancedMesh && o.geometry.type === 'LatheGeometry' && o.count === SPOTS.length) pots = o.parent; });   // the lanterns are turned too
    if (pots) for (const o of pots.children) if (o.isInstancedMesh) o.layers.disableAll();
    const beds = []; set.traverse(o => { if (o.isInstancedMesh && o.count === 60 && o.geometry.type === 'SphereGeometry') beds.push(o.parent); });
    for (const b of beds) for (const o of b.children) o.layers.disableAll();
    set.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.live || o.parent === zG || !o.layers.mask) return; const g = o.geometry, P = g.attributes.position, idx = g.index; if (!P) return;
      // the groups still pop in with their own scale, so read them at rest
      m.identity(); for (let n = o; n && n !== set; n = n.parent) { n.updateMatrix(); m.premultiply(n.matrix); }
      const count = idx ? idx.count : P.count, keep = [];
      for (let i = 0; i < count; i += 3) { const id = [0, 1, 2].map(k => idx ? idx.getX(i + k) : i + k); id.forEach((n, k) => v[k].fromBufferAttribute(P, n).applyMatrix4(m));
        const gone = BOXES.some(b => v.every(p => inBox(p, b))) || SOFA.some(b => v.every(p => inBox(q.copy(p).applyMatrix4(unSofa), b)));
        if (!gone) keep.push(...id); }
      if (keep.length === count) return;
      o.geometry = g.clone(); o.geometry.setIndex(keep); });
  };

  let frame = 0, envMap = scene.environment;
  updaters.push((t, dt) => {
    uT.value = t; uGlow.value = .025 + (window.HIMMEL ? HIMMEL.night * .09 : 0);
    if (scene.environment !== envMap) { envMap = scene.environment; for (const k in M) M[k].envMap = envMap; }
    const sets = window.UMBAU?.sets, flut = sets?.flut?.k || 0, garden = sets?.dachgarten;
    zB.visible = flut < .5 && !((sets?.club?.k || 0) >= .5); zS.visible = flut >= .5;
    const stones = sets?.trommeln;
    zT.visible = !!(stones?.fertig && stones.k > .45);
    // the garden hangs in the set's own group, so that 16w can dissolve what stands right in front of the lens
    if (garden?.fertig && zG.parent !== garden.g) garden.g.add(zG);
    const H = window.HIMMEL, night = H ? H.night : 0, dusk = H ? H.dusk : 0;
    uNight.value = Math.min(1, night + dusk * .6); uTrans.value = .22 * (1 - night);
    if (H) uSunV.value.copy(H.lightDir).transformDirection(camera.matrixWorldInverse);
    lampM.color.setRGB(1, .27, .035).multiplyScalar(.6 + Math.max(dusk, night, H ? Math.min(1, Math.max(0, (18 - H.alt) / 12)) : 0) * 1.4);   // glows from the golden hour on
    zG.visible = !!(garden?.fertig && garden.k > .45);                        // a real boolean: three only skips `false`
    if (!boothDone && (++frame % 20) === 0) boothDone = clearBooth();
    // after the pop-in has settled, so that the group matrices are final
    if (!gardenDone && garden?.fertig && garden.k > .99) { gardenDone = true; clearGarden(garden.g); }
    if (zB.visible) steamB(t);
    if (zG.visible) { steamG(t); turn(t); }
  });
}
