// Cypher Vision · 16t-baeume (classic script, island broadcast, right after 16f-umbau): grown trees and real lamps for all sets.
// window.BAEUME:   baum(art, height) -> Group (2 draw calls) · proxy (invisible crowns for the director's line of sight) · drop() (birds fly off)
//                  arten: kirsche, ahorn, olive, birke, kiefer, kahl; a trailing '_m' adds moss and hanging lichen.
//                  The island's own grove follows the running set (WAHL below), so a set need not plant anything itself.
// window.LATERNEN: lampe(typ) -> Group with .setze(level) · typ 'eisen' | 'holz' | 'stein' · papierGeo, papierTex (ribbed paper lantern)
//                  kette(parent, strands: [[Vector3, ...bulb places], ...]) -> { setze(strand, level, colorFn, reveal) }  string lights with sockets and cable
//                  stufe(row 0..1) -> level by daylight and build (off or faint by day, warm from dusk), breathing only softly with the beat
// The island's lamps stand at the rim and light their surroundings (four real lights of 16c, the rest is baked glow on ground and leaves).
if (WELT === 'insel') {
  const TAU = Math.PI * 2, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
  let seed = 1; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const M = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), P = V(), S = V(), COL = C(0);
  const put = (im, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => im.setMatrixAt(i, M.compose(P.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz)), S.set(sx, sy, sz)));
  const inst = (geo, mat, n, parent) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; parent.add(m); return m; };

  // ---------------------------------------------------------------- wind, sunlight through leaves, lamp glow on bark and leaves
  const LAMPS = 10;
  const WU = { uT: { value: 0 }, uWind: { value: .5 }, uSun: { value: V(0, .3, -1).normalize() }, uDay: { value: 1 },
    uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 0)) }, uLampC: { value: C(0xffa04a) } };
  const living = (leafy, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: leafy ? .7 : .95, side: leafy ? THREE.DoubleSide : THREE.FrontSide, ...o });
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, WU);
      sh.vertexShader = 'attribute vec3 aSway; uniform float uT, uWind; varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
        #else
          vec3 ip = modelMatrix[3].xyz;
        #endif
        float ph = aSway.z + ip.x*.3 + ip.z*.2, fx = aSway.x;                        // limbs move slowly, leaves lightly
        transformed.x += (sin(uT*.8 + ph)*.17 + sin(uT*.31 + ip.x)*.1) * fx * uWind;
        transformed.z += cos(uT*.6 + ph*1.3) * .13 * fx * uWind;
        transformed.y += sin(uT*.9 + ph*.7) * .06 * fx * uWind;
        transformed += objectNormal * sin(uT*3.1 + position.x*5.1 + position.z*4.3 + ph) * .045 * aSway.y * uWind;
        vec4 wp = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        vWp = (modelMatrix * wp).xyz;`);
      sh.fragmentShader = `uniform vec3 uSun, uLampC; uniform float uDay; uniform vec4 uLamp[${LAMPS}]; varying vec3 vWp;\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float glow = 0.; for (int i = 0; i < ${LAMPS}; i++) { vec3 d = uLamp[i].xyz - vWp; glow += uLamp[i].w * exp(-dot(d,d)*.035); }
        float thru = pow(max(dot(normalize(vWp - cameraPosition), uSun), 0.), 3.) * uDay;
        totalEmissiveRadiance += diffuseColor.rgb * (${leafy ? '.09 + thru*.8 + .07*uDay' : '.05'}) + diffuseColor.rgb * uLampC * min(glow, 1.6) * 1.3;`); };
    m.customProgramCacheKey = () => 'living' + leafy;
    return m;
  };
  const barkTex = tex(128, 512, (g, w, h) => { g.fillStyle = '#d8d0c8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { const x = rnd(0, w), y = rnd(0, h), l = rnd(14, 70); g.strokeStyle = `rgba(${rnd() < .7 ? '40,26,18' : '255,248,236'},${rnd(.25, .7)})`; g.lineWidth = rnd(1, 4.5);
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd(-7, 7), y + l * .3, x + rnd(-7, 7), y + l * .7, x + rnd(-4, 4), y + l); g.stroke(); } });
  const woodMat = living(false, { map: barkTex, bumpMap: barkTex, bumpScale: 2.2 }), leafMat = living(true);
  window.STOFF?.auf(woodMat, 'rinde', { meter: 2.2, farbe: .25, normal: 1.6, mischung: .4 });

  // ---------------------------------------------------------------- geometry collector
  const bag = () => ({ pos: [], uv: [], col: [], sway: [], idx: [], n: 0 });
  const geo = b => { const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(b.sway, 3));
    g.setIndex(b.idx); g.computeVertexNormals(); return g; };
  // a bent, tapering limb with bark relief; flex goes from f0 at the foot to f1 at the tip, so twigs stay on their limbs
  function limb(b, pts, r0, r1, sides, f0, f1, ph, paint, roots = 0) {
    const curve = new THREE.CatmullRomCurve3(pts), rings = Math.max(3, Math.round(sides * 1.3)), fr = curve.computeFrenetFrames(rings, false), base = b.n;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings, p = curve.getPointAt(t), flare = roots ? Math.pow(Math.max(0, 1 - t * 7), 2) : 0;
      for (let j = 0; j <= sides; j++) {
        const a = j / sides * TAU, rel = 1 + .13 * Math.sin(a * 5 + t * 9 + ph) + .07 * Math.sin(a * 11 - t * 23) + flare * (.7 + .9 * Math.max(0, Math.sin(a * roots + ph)));
        const r = lerp(r0, r1, t) * rel, n = fr.normals[i], bn = fr.binormals[i];
        b.pos.push(p.x + (n.x * Math.cos(a) + bn.x * Math.sin(a)) * r, p.y + (n.y * Math.cos(a) + bn.y * Math.sin(a)) * r, p.z + (n.z * Math.cos(a) + bn.z * Math.sin(a)) * r);
        b.uv.push(j / sides * 2, t * curve.getLength() * .35);
        paint(COL, t, p, a, rel); b.col.push(COL.r, COL.g, COL.b); b.sway.push(lerp(f0, f1, t * t), 0, ph); b.n++;
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = base + i * (sides + 1) + j, c = a + sides + 1; b.idx.push(a, c, a + 1, c, c + 1, a + 1); }
    return curve;
  }

  // ---------------------------------------------------------------- leaf shapes, folded along the midrib so they have thickness
  const shape = (v, f, shade) => ({ v, f, shade });
  const BLADE = (w, fold) => shape([[0, 0, 0], [.35, w, fold], [.75, w * .8, fold * .8], [1, 0, 0], [.75, -w * .8, fold * .8], [.35, -w, fold], [.55, 0, -.03]],
    [[0, 1, 6], [1, 2, 6], [2, 3, 6], [3, 4, 6], [4, 5, 6], [5, 0, 6]], [1, .86, .9, 1.05, .9, .86, 1.3]);
  const star = (n, inner, cup) => { const v = [[0, 0, -.04]], f = [], sh = [1.25];
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? inner : .55; v.push([Math.cos(a) * r, Math.sin(a) * r, cup * (i % 2 ? .4 : 1)]); sh.push(i % 2 ? .85 : 1); f.push([0, 1 + i, 1 + (i + 1) % (n * 2)]); }
    return shape(v, f, sh); };
  const NEEDLES = (() => { const v = [], f = [], sh = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = Math.cos(a) * .7, y = Math.sin(a) * .7, k = v.length;
      v.push([-y * .05, x * .05, 0], [y * .05, -x * .05, 0], [x, y, .45 + (i % 3) * .15]); sh.push(.6, .6, 1.25); f.push([k, k + 1, k + 2]); } return shape(v, f, sh); })();
  const LEAF = { oval: BLADE(.3, .14), narrow: BLADE(.14, .07), round: BLADE(.42, .12), maple: star(5, .24, .12), blossom: star(5, .34, .16), needle: NEEDLES,
    lichen: shape([[0, .05, 0], [0, -.05, 0], [.35, .09, .03], [.6, -.07, -.02], [1, .01, 0]], [[0, 1, 2], [1, 3, 2], [2, 3, 4]], [1, 1, .9, .85, .7]) };
  const eA = V(), tmp = V(), QL = new THREE.Quaternion(), XA = V(1, 0, 0);
  function leaf(b, sh, at, dir, roll, size, col, flex, ph, flutter) {
    QL.setFromUnitVectors(XA, eA.copy(dir).normalize()); QT.setFromAxisAngle(eA, roll); QL.premultiply(QT);
    const base = b.n;
    for (let i = 0; i < sh.v.length; i++) { const q = sh.v[i]; tmp.set(q[0], q[1], q[2]).multiplyScalar(size).applyQuaternion(QL).add(at);
      b.pos.push(tmp.x, tmp.y, tmp.z); b.uv.push(0, 0); const k = sh.shade[i]; b.col.push(col.r * k, col.g * k, col.b * k); b.sway.push(flex, flutter, ph); b.n++; }
    for (const f of sh.f) b.idx.push(base + f[0], base + f[1], base + f[2]);
  }

  // ---------------------------------------------------------------- species: each its own silhouette (grown 10 high)
  const SP = {
    kirsche:    { bark: 0x6a4038, th: 3.2, r: .55, lean: .5, prim: 6, len: 3.9, rise: [.2, .9], droop: -.6, sec: 4, leaves: 34, leaf: 'blossom', size: [.34, .52], tint: [0xffc4da, 0xf79cbc, 0xffdfe8, 0xf080a8, 0xfff2f4], mix: ['oval', 0x6f9a3c, .16] },
    ahorn:      { bark: 0x6e5844, th: 3.0, r: .55, lean: .25, prim: 7, len: 3.6, rise: [.35, 1.4], droop: -.2, sec: 4, leaves: 30, leaf: 'maple', size: [.55, .85], tint: [0x5f9a34, 0x78ae3a, 0x4c8630, 0x9cb83e, 0x6aa436, 0xd0502c, 0xe58a2a] },
    olive:      { bark: 0x8d7c64, th: 2.3, r: .85, lean: 1.0, prim: 6, len: 3.5, rise: [.3, 1.2], droop: -.35, sec: 4, leaves: 40, leaf: 'narrow', size: [.45, .7], tint: [0x8a9c72, 0x72885c, 0xaab89a, 0x647a4c], twin: true },
    birke:      { bark: 0xece6da, th: 5.6, r: .34, lean: .35, prim: 8, len: 2.6, rise: [.5, 1.3], droop: -1.5, sec: 4, leaves: 26, leaf: 'round', size: [.26, .42], tint: [0x9cc44c, 0xb4d058, 0x86b040, 0xd8d060], birch: true },
    kiefer:     { bark: 0x8a5238, th: 5.0, r: .55, lean: 1.3, prim: 6, len: 3.8, rise: [.05, .35], droop: .5, sec: 4, leaves: 22, leaf: 'needle', size: [.45, .65], tint: [0x2f5c3a, 0x3d6c42, 0x27503a, 0x54804a], flat: .25, stubs: 4 },
    kahl:       { bark: 0x8a8078, th: 3.4, r: .6, lean: .8, prim: 6, len: 3.8, rise: [.3, 1.3], droop: .1, sec: 4, leaves: 4, leaf: 'oval', size: [.4, .6], tint: [0xc8743c, 0xd8955a, 0x9a5a30, 0x5a9a80], stubs: 6 },
  };
  const cache = {}, tall = {};
  function grow(art, lod) {
    const key = art + lod; if (cache[key]) return cache[key];
    const moss = art.endsWith('_m'), sp = SP[moss ? art.slice(0, -2) : art];
    seed = 1000 + [...art].reduce((n, c) => n + c.charCodeAt(0), 0);              // both distance levels grow the same tree
    const wood = bag(), foil = bag(), barkC = C(sp.bark), mossC = C(0x6a8438), dark = C(0x2a211c), sides = lod ? 5 : 11;
    const paint = (col, t, p, a, rel) => { col.copy(barkC).multiplyScalar(.8 + (rel - 1) * 1.2 + rnd(-.05, .05));
      if (sp.birch && (Math.sin(p.y * 9 + Math.sin(a * 3 + p.y) * 2) > .72 || p.y < .9)) col.lerp(dark, .8);
      if (moss && p.y < 3.5 + Math.sin(a * 3) && Math.sin(a * 2 + p.y * 3) > -.2) col.lerp(mossC, .75); };
    const along = V(), side = V(), at = V(), dir = V(), col = C(0);
    let count = 0;
    const tuft = (p, flex, ph, tint, spread, n) => {
      for (let i = 0; i < n * 1.3; i++) {
        const a = rnd(0, TAU), e = Math.asin(rnd(-1, 1)), d = Math.pow(rnd(), .5) * spread;
        at.set(p.x + Math.cos(a) * Math.cos(e) * d, p.y + Math.sin(e) * d * (sp.flat ? sp.flat : .75), p.z + Math.sin(a) * Math.cos(e) * d);
        const other = sp.mix && rnd() < sp.mix[2];
        dir.set(Math.cos(a), sp.leaf === 'needle' || sp.leaf === 'blossom' ? rnd(.3, 1.4) : rnd(-.8, .4), Math.sin(a));
        const size = rnd(...sp.size) * (lod ? 1.3 : 1), roll = rnd(0, TAU), shade = rnd(.82, 1.14);
        col.set(other ? sp.mix[1] : tint).multiplyScalar(shade * (.86 + clamp(Math.sin(e) * .28, -.14, .22)));
        const starLike = !other && (sp.leaf === 'blossom' || sp.leaf === 'needle');          // flowers and needle tufts face up and out
        if (starLike) dir.set(rnd(-.6, .6), rnd(-.6, .6), rnd(-.6, .6)).add(V(1, 0, 0));
        if (!lod || count % 2 === 0) leaf(foil, LEAF[other ? 'oval' : sp.leaf], at, dir, roll, size, col, flex, ph, 1);
        count++;
      }
    };
    const up = V(0, 1, 0);
    // roots and trunk
    const lean = sp.lean, top = V(lean * .6, sp.th, rnd(-.4, .4)), mid = V(-lean * .2, sp.th * .52, rnd(-.3, .3));
    limb(wood, [V(0, -.15, 0), V(lean * .05, sp.th * .2, 0), mid, top], sp.r, sp.r * .55, sides + 3, 0, .12, 0, paint, 5);
    if (!lod) for (let i = 0; i < 6; i++) { const a = i * 1.07 + rnd(0, .5), d = sp.r * rnd(2.2, 3.4);
      limb(wood, [V(Math.cos(a) * sp.r * .4, sp.r * 1.1, Math.sin(a) * sp.r * .4), V(Math.cos(a) * d * .65, sp.r * .25, Math.sin(a) * d * .65), V(Math.cos(a) * d, -.1, Math.sin(a) * d)], sp.r * .42, .05, 5, 0, 0, 0, paint); }
    if (sp.twin) limb(wood, [V(.3, 0, .2), V(-1.1, 1.3, .6), V(-1.3, 2.9, .3)], sp.r * .75, sp.r * .3, sides, 0, .15, 0, paint);
    {
      for (let i = 0; i < sp.prim; i++) {
        const a = i / sp.prim * TAU + rnd(-.35, .35), ph = rnd(0, TAU), tt = i === 0 ? 1 : rnd(.55, 1);
        const from = V().lerpVectors(mid, top, clamp((tt - .5) * 2, 0, 1)), rise = i === 0 ? 2.2 : rnd(...sp.rise), L = sp.len * rnd(.75, 1.15) * (sp.birch ? 1 - (tt - .75) * .5 : 1);
        dir.set(Math.cos(a), rise, Math.sin(a)).normalize();
        if (sp.birch || sp.flat) from.y = sp.th * (sp.flat ? .62 : .55) + i / sp.prim * (sp.flat ? sp.th * .55 : 3.6);
        if (sp.birch) from.x = lerp(mid.x, top.x, clamp((from.y - mid.y) / (top.y - mid.y), 0, 1));
        const p1 = from.clone().addScaledVector(dir, L * .5).add(V(rnd(-.5, .5), rnd(-.2, .5), rnd(-.5, .5))), p2 = from.clone().addScaledVector(dir, L).add(V(rnd(-.6, .6), sp.droop * .7 + rnd(-.3, .5), rnd(-.6, .6)));
        const c1 = limb(wood, [from, p1, p2], sp.r * .44, sp.r * .12, lod ? 4 : 7, .1, .55, ph, paint);
        const tint = sp.tint[(rnd(0, 997) | 0) % sp.tint.length];
        for (let j = 0; j < sp.sec; j++) {
          const u = j === sp.sec - 1 ? 1 : .32 + j / sp.sec * .7, q = c1.getPointAt(u), a2 = a + (j % 2 ? 1 : -1) * rnd(.6, 1.4);
          dir.set(Math.cos(a2), rnd(-.1, .9) * (sp.flat ? .3 : 1), Math.sin(a2)).normalize();
          const l2 = L * rnd(.32, .55), e = q.clone().addScaledVector(dir, l2).add(V(0, sp.droop * .8, 0)), f0 = lerp(.1, .55, u * u);
          const c2 = limb(wood, [q, q.clone().addScaledVector(dir, l2 * .55).add(V(rnd(-.3, .3), rnd(0, .45), rnd(-.3, .3))), e], sp.r * .16, sp.r * .045, lod ? 3 : 5, f0, f0 + .4, ph, paint);
          const t2 = rnd() < .65 ? tint : sp.tint[(rnd(0, 997) | 0) % sp.tint.length];
          if (!lod) for (let k = 0; k < 2; k++) { const w = c2.getPointAt(.45 + k * .3), a3 = rnd(0, TAU);                       // third order: fine twigs
            limb(wood, [w, w.clone().add(V(Math.cos(a3) * .45, rnd(-.1, .5) + sp.droop * .15, Math.sin(a3) * .45)), w.clone().add(V(Math.cos(a3) * .85, rnd(-.2, .6) + sp.droop * .5, Math.sin(a3) * .85))], sp.r * .05, .012, 3, f0 + .2, f0 + .55, ph, paint); }
          if (sp.birch) for (let k = 1; k <= 3; k++) tuft(V(e.x + rnd(-.2, .2), e.y - k * .45, e.z + rnd(-.2, .2)), f0 + .4 + k * .2, ph, t2, .42, Math.round(sp.leaves * .3));
          tuft(e, f0 + .4, ph, t2, sp.flat ? 1.25 : .95, sp.leaves);
          tuft(c2.getPointAt(.55), f0 + .2, ph, t2, sp.flat ? .9 : .7, Math.round(sp.leaves * .55));
          if (moss && !lod) for (let k = 0; k < 9; k++) { const w = c2.getPointAt(rnd(0, 1)); col.set(0xa8bc96).multiplyScalar(rnd(.75, 1.1)); dir.set(rnd(-.12, .12), -1, rnd(-.12, .12)); leaf(foil, LEAF.lichen, w, dir, rnd(0, TAU), rnd(.2, .65), col, f0 + .5, ph, .8); }
        }
      }
      for (let i = 0; i < (sp.stubs || 0); i++) { const a = rnd(0, TAU), y = rnd(sp.th * .35, sp.th * .9), x = lerp(0, top.x, y / sp.th), l = rnd(.5, 1.4);
        limb(wood, [V(x, y, 0), V(x + Math.cos(a) * l * .6, y + rnd(0, .25), Math.sin(a) * l * .6), V(x + Math.cos(a) * l, y + rnd(-.3, .3), Math.sin(a) * l)], sp.r * .14, .04, 5, 0, .1, 0, paint); }
    }
    const g = { wood: geo(wood), foil: geo(foil) };
    if (!tall[art]) { let y = 0; for (let i = 1; i < foil.pos.length; i += 3) y = Math.max(y, foil.pos[i]); for (let i = 1; i < wood.pos.length; i += 3) y = Math.max(y, wood.pos[i]); tall[art] = 10 / y; }
    for (const m of [g.wood, g.foil]) m.scale(tall[art], tall[art], tall[art]);              // every species stands exactly 10 high
    return cache[key] = g;
  }

  // ---------------------------------------------------------------- the island's grove: the running set chooses the species and places
  const RING = [[-23, -11, 12.5], [23, -13, 11], [-27, 5, 8], [27, 3, 8.5], [-17, -22, 9.5], [17, -22, 9], [-8, -27.5, 6.5], [9, -27.5, 7]];
  const mixOf = a => RING.map(([x, z, h], i) => [a[i % a.length], x, z, h]);
  const WAHL = {
    dachgarten: [['kirsche', -22, -13, 12], ['ahorn', 22, -14, 12], ['olive', -25, 10, 8.5], ['ahorn', 25, 11, 9], ['olive', -12, -23, 7.5], ['kirsche', 13, -23, 8]],
    trommeln: mixOf(['kiefer_m', 'birke_m', 'birke_m', 'kiefer_m']), maschinen: mixOf(['kahl']),
    '': mixOf(['ahorn', 'kiefer', 'olive']),
  };
  const FALL = { kirsche: [0xffc8dc, 0xfff0f4], ahorn: [0xd0502c, 0xe58a2a, 0x9cb83e], olive: [0x8a9c72], birke_m: [0xd8d060], birke: [0xd8d060], kahl: [0xc8743c], kiefer: [0x8a6a3a], kiefer_m: [0x8a6a3a] };
  const grove = new THREE.Group(); grove.name = 'hain'; island.add(grove);
  const proxy = new THREE.Group(); proxy.name = 'hain-proxy'; island.add(proxy);
  const proxyMat = new THREE.MeshBasicMaterial(), pc = new THREE.IcosahedronGeometry(1, 0), pt = new THREE.CylinderGeometry(.5, .7, 1, 6); pt.translate(0, .5, 0);
  const shadeTex = tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.8)'); r.addColorStop(.6, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-PI / 2);
  const shades = inst(flat, new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false, opacity: .65 }), 32, grove);
  let layout = null, name = null, kinds = [], grown = 0;
  function plant(n) {
    name = n;
    for (const k of kinds) { grove.remove(k.wood, k.foil); k.wood.dispose(); k.foil.dispose(); }
    proxy.clear(); layout = WAHL[n] || WAHL[''];
    const by = {}; for (const t of layout) (by[t[0]] = by[t[0]] || []).push(t);
    kinds = Object.entries(by).map(([art, list]) => {
      const g = grow(art, 0), wood = inst(g.wood, woodMat, list.length, grove), foil = inst(g.foil, leafMat, list.length, grove);
      wood.castShadow = true; wood.receiveShadow = true;
      return { art, list, wood, foil, lod: 0 };
    });
    for (const [art, x, z, h] of layout) {
      const c = new THREE.Mesh(pc, proxyMat); c.position.set(x, h * .72, z); c.scale.set(h * .34, h * .26, h * .34);
      const t = new THREE.Mesh(pt, proxyMat); t.position.set(x, 0, z); t.scale.set(h * .08, h * .6, h * .08);
      for (const m of [c, t]) { m.layers.set(2); proxy.add(m); }              // never drawn, only the director's line of sight sees it
    }
    let i = 0; for (const [art, x, z, h] of layout) put(shades, i++, x, .085, z, h * .85, 1, h * .85); shades.count = i; shades.instanceMatrix.needsUpdate = true;
    perch();
  }

  // ---------------------------------------------------------------- birds in the crowns, falling petals and leaves, a swing, a wind chime
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, emissive: 0x141008 });
  const paintGeo = (g, hex) => { const n = g.attributes.position.count, c = C(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  // many small parts, one mesh: [geometry, colour, x,y,z, rx,ry,rz, sx,sy,sz]
  const bake = list => {
    const out = { position: [], normal: [], color: [] };
    for (const [g0, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx] of list) {
      const g = paintGeo(g0.index ? g0.toNonIndexed() : g0.clone(), hex).applyMatrix4(M.compose(P.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz)), S.set(sx, sy, sz)));
      for (const k in out) for (let i = 0; i < g.attributes[k].array.length; i++) out[k].push(g.attributes[k].array[i]);
    }
    const r = new THREE.BufferGeometry(); for (const k in out) r.setAttribute(k, new THREE.Float32BufferAttribute(out[k], 3)); return r;
  };
  const cyl = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s), ball = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .14, 0, 0, -.14, .55, .02, -.12], 3)); wing.computeVertexNormals();
  const birdGeo = bake([[ball(.2), 0x3a7ac0, 0, 0, 0, 0, 0, 0, 1, .95, 1.45], [ball(.13), 0x4a90d8, 0, .16, .24], [new THREE.ConeGeometry(.05, .16, 6), 0xf0b040, 0, .15, .4, PI / 2],
    [ball(.028, 6, 4), 0x101010, .09, .2, .31], [ball(.028, 6, 4), 0x101010, -.09, .2, .31], [ball(.14), 0xf4e8d0, 0, -.05, .08], [box(.14, .03, .36), 0x2a5a90, 0, .03, -.38, -.2],
    [wing, 0x2c66a8, .14, .05, 0], [wing, 0x2c66a8, -.14, .05, 0, 0, 0, PI]]);
  const birdMat = solid.clone(), flap = { value: 0 }; birdMat.side = THREE.DoubleSide;
  birdMat.onBeforeCompile = sh => { sh.uniforms.uFly = flap; sh.uniforms.uT = WU.uT; sh.vertexShader = 'uniform float uFly, uT;\n' + sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n float o = max(abs(position.x) - .15, 0.); transformed.y += o * (uFly * sin(uT*14. + instanceMatrix[3].x) * 1.6 - (1. - uFly) * .5);\n transformed.x *= mix(.45 + .55*step(abs(position.x), .2), 1., uFly);'); };
  const NBIRD = 12, birds = inst(birdGeo, birdMat, NBIRD, grove), perches = [];
  function perch() {
    perches.length = 0;
    for (let i = 0; i < NBIRD; i++) { const [art, x, z, h] = layout[i % layout.length], a = i * 2.4, d = h * .24;
      perches.push({ x: x + Math.cos(a) * d, y: h * (.8 + (i % 3) * .06), z: z + Math.sin(a) * d, a, n: art === 'kahl' && i % 2 }); }
  }
  let flight = -1e9;
  const NFALL = 70, falls = inst(paintGeo(bake([[box(.2, .015, .13), 0xffffff]]), 0xffffff), new THREE.MeshStandardMaterial({ roughness: .8, emissive: 0x2a2020 }), NFALL, grove);
  // swing on the left tree, wind chime on the right one (garden)
  const swing = new THREE.Mesh(bake([[cyl(.05, .05, 5.4, 6), 0xc9a26a, -.8, -2.7, 0], [cyl(.05, .05, 5.4, 6), 0xc9a26a, .8, -2.7, 0], [box(2.1, .16, .8), 0xa86a38, 0, -5.45, 0],
    [box(2.1, .05, .12), 0x7a4a24, 0, -5.34, .22], [ball(.11), 0xc9a26a, -.8, -5.34, 0], [ball(.11), 0xc9a26a, .8, -5.34, 0]]), solid);
  swing.position.set(-24.2, 6.4, 12.6); grove.add(swing);
  const chime = new THREE.Mesh(bake([[cyl(.015, .015, 1.6, 4), 0xd8d0c0, 0, -.8, 0], [cyl(.55, .55, .09, 16), 0x8a5a34, 0, -1.6, 0], [new THREE.ConeGeometry(.3, .25, 12), 0xc89a48, 0, -1.45, 0],
    ...[0, 1, 2, 3, 4, 5].flatMap(i => { const a = i / 6 * TAU, l = .8 + i * .17, x = Math.cos(a) * .42, z = Math.sin(a) * .42;
      return [[cyl(.008, .008, .3, 3), 0xd8d0c0, x, -1.77, z], [cyl(.06, .06, l, 8), 0xd8c070, x, -1.92 - l / 2, z]]; }),
    [cyl(.008, .008, 2.3, 3), 0xd8d0c0, 0, -2.75, 0], [ball(.14), 0x8a5a34, 0, -2.6, 0], [box(.42, .55, .03), 0xd8603c, 0, -4.1, 0]]), solid);
  chime.position.set(22.6, 8.6, 12.5); grove.add(chime);

  // ---------------------------------------------------------------- lamps: ribbed paper, glass with a flame inside, stone
  const paneTex = tex(384, 192, (g, w, h) => {
    for (let i = 0; i < 6; i++) { const x = i * 64;
      const r = g.createRadialGradient(x + 32, 112, 4, x + 32, 104, 92); r.addColorStop(0, '#fff2c8'); r.addColorStop(.35, '#f0a850'); r.addColorStop(1, '#7a4418'); g.fillStyle = r; g.fillRect(x, 0, 64, h);
      g.fillStyle = '#fffdf0'; g.beginPath(); g.moveTo(x + 32, 66); g.bezierCurveTo(x + 50, 108, x + 44, 138, x + 32, 138); g.bezierCurveTo(x + 20, 138, x + 14, 108, x + 32, 66); g.fill();
      g.fillStyle = '#ffd060'; g.beginPath(); g.ellipse(x + 32, 124, 5, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#4a2a14'; g.fillRect(x + 30, 138, 4, 26); g.fillRect(x + 18, 164, 28, 9);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 10, 26); g.lineTo(x + 22, 8); g.moveTo(x + 10, 44); g.lineTo(x + 34, 10); g.stroke();
      g.fillStyle = '#17120e'; g.fillRect(x, 0, 5, h); g.fillRect(x + 59, 0, 5, h); } g.fillStyle = '#17120e'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); });
  const papierTex = tex(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(128, 156, 8, 128, 128, 175); r.addColorStop(0, '#fff8dc'); r.addColorStop(.45, '#f4c478'); r.addColorStop(1, '#a86c3c'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '255,250,230' : '110,60,20'},${rnd(.05, .18)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(2, 9), 1); }           // fibres
    for (const x of [64, 192]) { g.fillStyle = 'rgba(120,60,20,.28)'; g.beginPath(); g.moveTo(x, 96); g.bezierCurveTo(x + 30, 160, x + 18, 186, x, 186); g.bezierCurveTo(x - 18, 186, x - 30, 160, x, 96); g.fill();   // the flame's shadow
      g.fillStyle = 'rgba(255,252,225,.85)'; g.beginPath(); g.ellipse(x, 164, 7, 17, 0, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(110,62,24,.55)'; g.lineWidth = 2.5; for (let y = 10; y < h; y += 21) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.lineWidth = 1.5; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
  const papierGeo = (() => { const pts = []; for (let i = 0; i <= 28; i++) { const u = i / 28, y = (u - .5) * 1.6; pts.push(new THREE.Vector2(.3 + .52 * Math.pow(Math.sin(u * PI), .7) + (i % 2 ? 0 : .025), y)); }
    const g = new THREE.LatheGeometry(pts, 24); return g; })();
  const iron = 0x262024, brass = 0x8a6a34, wood = 0x6a4226, woodD = 0x4a2c1a, stone = 0x8e877c, moss = 0x5a7438;
  const TYP = {
    // wrought iron: stepped foot, collared shaft, a curled arm, the hexagonal lantern hanging from it
    eisen: { at: [1.15, 3.35, 0], pane: (() => { const g = cyl(.34, .25, .68, 6).clone(); g.translate(1.15, 3.35, 0); return g; })(), map: paneTex, frame: () => [
      [cyl(.34, .42, .22), iron, 0, .11, 0], [cyl(.2, .3, .3), iron, 0, .36, 0], [cyl(.075, .11, 4.1), iron, 0, 2.45, 0],
      ...[.6, 1.7, 3.2, 4.4].map(y => [new THREE.TorusGeometry(.13, .045, 6, 14), brass, 0, y, 0, PI / 2]),
      [new THREE.TorusGeometry(.6, .045, 6, 24, PI), iron, .6, 4.45, 0], [new THREE.TorusGeometry(.22, .035, 6, 18, PI * 1.6), iron, .36, 4.3, 0, 0, 0, -.6], [ball(.1), brass, 0, 4.58, 0],
      [cyl(.014, .014, .4, 4), iron, 1.2, 4.25, 0], [new THREE.TorusGeometry(.09, .022, 5, 10), iron, 1.18, 4.0, 0],
      [new THREE.ConeGeometry(.52, .36, 6), iron, 1.15, 3.88, 0], [ball(.07), brass, 1.15, 4.08, 0], [cyl(.4, .38, .07, 6), brass, 1.15, 3.7, 0],
      [cyl(.29, .29, .07, 6), brass, 1.15, 2.99, 0], [cyl(.2, .05, .2, 6), iron, 1.15, 2.86, 0], [ball(.055), brass, 1.15, 2.74, 0]] },
    // wooden post with a pegged cross beam and brace, the paper lantern on a cord
    holz: { at: [1.3, 2.9, 0], pane: (() => { const g = papierGeo.clone(); g.scale(.72, .72, .72); g.translate(1.3, 2.9, 0); return g; })(), map: papierTex, frame: () => [
      [box(.62, .3, .62), stone, 0, .15, 0], [box(.3, 4.3, .3), wood, 0, 2.3, 0], [box(2.0, .2, .2), wood, .7, 4.1, 0], [box(.15, 1.25, .15), woodD, .45, 3.65, 0, 0, 0, -.78],
      [box(.4, .14, .4), woodD, 0, 4.52, 0], [cyl(.05, .05, .42, 6), woodD, 0, 4.1, 0, PI / 2], [cyl(.05, .05, .3, 6), woodD, 1.55, 4.1, 0, PI / 2],
      [cyl(.014, .014, .5, 4), 0xc9a26a, 1.3, 3.75, 0], [cyl(.24, .24, .09, 16), woodD, 1.3, 3.5, 0], [cyl(.24, .24, .09, 16), woodD, 1.3, 2.3, 0],
      [cyl(.012, .012, .4, 4), 0xd8483c, 1.3, 2.05, 0], [cyl(.09, .14, .26, 8), 0xd8483c, 1.3, 1.82, 0]] },
    // stone lantern with a little moss
    stein: { at: [0, 1.72, 0], pane: (() => { const g = cyl(.36, .36, .52, 6).clone(); g.translate(0, 1.72, 0); return g; })(), map: paneTex, frame: () => [
      [cyl(.62, .72, .26, 6), stone, 0, .13, 0], [cyl(.26, .34, .9, 10), stone, 0, .72, 0], [new THREE.TorusGeometry(.3, .07, 6, 14), stone, 0, .75, 0, PI / 2], [cyl(.6, .36, .24, 6), stone, 0, 1.3, 0],
      ...[0, 1, 2, 3, 4, 5].map(i => [box(.09, .56, .09), stone, Math.cos(i * TAU / 6) * .41, 1.72, -Math.sin(i * TAU / 6) * .41]),
      [new THREE.ConeGeometry(.86, .48, 6), stone, 0, 2.23, 0], [cyl(.84, .86, .07, 6), 0x776f66, 0, 2.02, 0], [ball(.14), stone, 0, 2.58, 0],
      [ball(.3), moss, .3, 2.24, .2, 0, 0, 0, 1.2, .4, 1], [ball(.25), moss, -.45, .24, .25, 0, 0, 0, 1.3, .5, 1]] },
  };
  const frameGeo = {}; const frameOf = k => frameGeo[k] || (frameGeo[k] = bake(TYP[k].frame()));
  const glowMat = k => new THREE.MeshBasicMaterial({ map: TYP[k].map });
  const WARM = C(0xffffff), DIM = C(0x3a2e26);
  const lit = (out, lv) => out.copy(DIM).lerp(WARM, clamp(lv, 0, 1)).multiplyScalar(1 + clamp(lv, 0, 1.2) * .35);

  // level by daylight and build: off or faint by day, warm from dusk; in the build one row after the other; the beat only makes it breathe
  let prog = 2, breathe = 1;
  const stufe = row => { const H = window.HIMMEL, d = H ? H.dusk : 1; return (.08 + .92 * d) * clamp((prog - row) * 6 + 1, .06, 1) * breathe; };

  // the island's own lamps: at the rim, never between a camera and the booth
  const PLACES = [['eisen', -11, 26, 0], ['eisen', 11, 26, PI], ['holz', -28, -2, .25], ['holz', 28, -3, PI - .25], ['eisen', -20, 19.5, -.75], ['eisen', 20, 19.5, PI + .75],
    ['holz', -20, -17.5, .7], ['holz', 20, -18, PI - .7], ['stein', -8.6, 15.5, 0], ['stein', 8.6, 15.5, 0], ['stein', -27.5, 13, 0], ['stein', 27.5, 14, 0], ['eisen', -4.5, -28.5, 0], ['eisen', 4.5, -28.5, PI]];
  const zMin = -29, zMax = 26, LS = 1.22, lamps = [];
  const lampGroup = new THREE.Group(); lampGroup.name = 'laternen'; island.add(lampGroup);
  const sets = Object.keys(TYP).map(k => {
    const list = PLACES.filter(p => p[0] === k), frame = inst(frameOf(k), solid, list.length, lampGroup), pane = inst(TYP[k].pane, glowMat(k), list.length, lampGroup);
    frame.receiveShadow = true;
    list.forEach(([, x, z, ry], i) => { put(frame, i, x, 0, z, LS, LS, LS, ry); put(pane, i, x, 0, z, LS, LS, LS, ry); const a = TYP[k].at;
      lamps.push({ x: x + Math.cos(ry) * a[0] * LS, y: a[1] * LS, z: z - Math.sin(ry) * a[0] * LS, px: x, pz: z, row: (z - zMin) / (zMax - zMin), pane, i, ph: lamps.length * 1.7 }); });
    return pane;
  });
  const points = (n, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); if (o.vertexColors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, transparent: true, depthWrite: false, ...o })); p.frustumCulled = false; return p; };
  const halos = points(lamps.length, { size: 4.6, vertexColors: true, blending: THREE.AdditiveBlending, opacity: .5 }); lampGroup.add(halos);
  lamps.forEach((l, i) => halos.geometry.attributes.position.setXYZ(i, l.x, l.y, l.z));
  const poolTex = tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, '#ffffff'); r.addColorStop(.35, '#777777'); r.addColorStop(1, '#000000'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const pools = inst(flat, new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), lamps.length, lampGroup);
  lamps.forEach((l, i) => { put(pools, i, l.x, .13, l.z, 9, 1, 9); pools.setColorAt(i, C(0)); });
  const NMOTH = lamps.length * 4, moths = points(NMOTH, { size: .28, color: 0xfff0d0, opacity: 0 }); lampGroup.add(moths);

  // ---------------------------------------------------------------- string lights with sockets, cable and sag
  function kette(parent, strands, size = .27) {
    const n = strands.reduce((a, s) => a + s.length, 0);
    const sockets = inst(bake([[cyl(.13, .15, .24, 10), 0x2a2420, 0, .33, 0], [cyl(.05, .05, .14, 6), 0x2a2420, 0, .5, 0], [new THREE.TorusGeometry(.14, .025, 5, 12), brass, 0, .24, 0, PI / 2]]), solid, n, parent);
    const bulbGeo = new THREE.LatheGeometry([[0, -.34], [.17, -.3], [.27, -.12], [.25, .06], [.13, .19], [.12, .24]].map(p => new THREE.Vector2(p[0], p[1])), 14);
    const bulbs = inst(bulbGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), n, parent);
    const cables = strands.map(s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...s.map(p => p.clone().add(V(0, .56, 0)))]), s.length * 4, .045, 4));
    const merged = bake(cables.map(g => [g, 0x2a2420])), cable = new THREE.Mesh(merged, solid); parent.add(cable);
    const halo = points(n, { size: 2.6, vertexColors: true, blending: THREE.AdditiveBlending, opacity: .42 }); parent.add(halo);
    const first = []; let j = 0;
    for (const s of strands) { first.push(j); for (const p of s) { put(sockets, j, p.x, p.y, p.z); put(bulbs, j, p.x, p.y, p.z, size / .27); halo.geometry.attributes.position.setXYZ(j, p.x, p.y - .05, p.z); bulbs.setColorAt(j, COL.set(0x6a5a48)); j++; } }
    const hc = halo.geometry.attributes.color, glass = C(0x8a7a66), warm = C(0);
    return { sockets, bulbs, cable, halo,
      // level of one strand; tint(color, i) may recolour a bulb
      setze(k, level, tint) {
        for (let i = 0, a = first[k]; i < strands[k].length; i++, a++) {
          warm.setRGB(1, .66, .28); tint?.(warm, i);
          bulbs.setColorAt(a, COL.copy(glass).multiplyScalar(.55).lerp(warm, clamp(level, 0, 1)).multiplyScalar(1 + clamp(level, 0, 1.2) * .5));
          const h = Math.max(0, level - .12); hc.setXYZ(a, warm.r * h, warm.g * h, warm.b * h);
        }
        bulbs.instanceColor.needsUpdate = hc.needsUpdate = true;
      },
    };
  }

  // ---------------------------------------------------------------- the API for the sets
  const baum = (art, h = 10) => { const g = grow(art, 0), t = new THREE.Group(), w = new THREE.Mesh(g.wood, woodMat), f = new THREE.Mesh(g.foil, leafMat); w.castShadow = true; t.add(w, f); t.scale.setScalar(h / 10); return t; };
  const lampe = typ => { const g = new THREE.Group(), pane = new THREE.Mesh(TYP[typ].pane, glowMat(typ)); g.add(new THREE.Mesh(frameOf(typ), solid), pane); g.setze = lv => lit(pane.material.color, lv); g.setze(stufe(0)); return g; };
  window.BAEUME = { baum, proxy, WAHL, drop: () => { flight = WU.uT.value; }, arten: Object.keys(SP) };
  window.LATERNEN = { lampe, kette, stufe, lit, papierGeo, papierTex };

  STREAM.on('drop', () => { flight = WU.uT.value; });
  plant(window.UMBAU?.jetzt || '');
  const fallColors = () => { for (let i = 0; i < NFALL; i++) { const a = layout[i % layout.length][0], c = FALL[a] || [0x8a9c72]; falls.setColorAt(i, COL.set(c[i % c.length])); } falls.instanceColor.needsUpdate = true; };
  fallColors();
  let clock = 0, painted = -9;
  updaters.push((t, dt) => {
    const H = window.HIMMEL, art = STREAM.art || 'lauf', dusk = H ? H.dusk : 1, night = H ? H.night : 1;
    WU.uT.value = t;
    WU.uWind.value += ((art === 'break' ? 1.3 : art === 'aufbau' ? 1 : .55) - WU.uWind.value) * (1 - Math.exp(-dt * .7));
    clock += dt * (.5 + WU.uWind.value);
    if (H) { WU.uSun.value.copy(H.sunDir); WU.uDay.value = clamp(1 - H.night, 0, 1) * (H.alt > -2 ? 1 : .2); }
    prog = art === 'aufbau' ? clamp(1 - STREAM.toDrop() / 8, 0, 1) * 1.15 : 2;
    breathe = (.96 + .04 * Math.sin(STREAM.beat() * PI / 8)) * (art === 'break' ? .8 : 1 + .06 * STREAM.puls);
    // a change of set: the old grove sinks back, the new one grows in
    const want = window.UMBAU?.jetzt || '', wantKey = want === 'flut' || want === 'club' ? (WAHL[name] ? name : '') : WAHL[want] ? want : '';   // under water the old grove stays planted
    const haveKey = WAHL[name] ? name : '';
    grown = clamp(grown + (wantKey === haveKey ? dt / 6 : -dt / 4), 0, 1);
    if (wantKey !== haveKey && grown === 0) { plant(want); fallColors(); }
    const fk = Math.max(window.UMBAU?.sets.flut?.k || 0, window.UMBAU?.sets.club?.k || 0), land = 1 - fk * fk * (3 - 2 * fk);   // the sea has no trees and no land lamps
    const g = grown * grown * (3 - 2 * grown) * land;
    grove.visible = lampGroup.visible = land > .001; proxy.visible = land > .5; lampGroup.position.y = (land - 1) * 6;
    for (const k of kinds) {
      let near = 1e9; for (const [, x, z] of k.list) near = Math.min(near, Math.hypot(camera.position.x - x, camera.position.z - z));
      const lod = near > (k.lod ? 62 : 68) ? 1 : 0;                              // distance levels, with a little slack so they do not switch back and forth
      if (lod !== k.lod) { k.lod = lod; const gg = grow(k.art, lod); k.wood.geometry = gg.wood; k.foil.geometry = gg.foil; }
      k.list.forEach(([, x, z, h], i) => { const s = h / 10 * clamp(g * 1.3 - (i % 4) * .1, .001, 1), turn = x * 1.7 + z;
        put(k.wood, i, x, 0, z, s, s, s, turn); put(k.foil, i, x, 0, z, s, s, s, turn); });
      k.wood.instanceMatrix.needsUpdate = k.foil.instanceMatrix.needsUpdate = true;
    }
    // birds: at rest they sit and look about, a drop sends them up in a wide circle
    const age = t - flight, fly = age < 16 ? Math.sin(clamp(age / 16, 0, 1) * PI) : 0;
    flap.value = clamp(fly * 4, 0, 1);
    perches.forEach((p, i) => {
      const a = p.a + age * .45, R = 9 * fly, s = (p.n ? 0 : 1.5) * g;
      put(birds, i, p.x + Math.cos(a) * R, p.y * g + fly * (9 + (i % 4) * 2) + Math.sin(t * 2 + i) * .03, p.z + Math.sin(a) * R, s, s, s, fly > .05 ? -a : p.a + Math.sin(t * .3 + i) * .8, 0, 0);
    });
    birds.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NFALL; i++) {
      const [, x, z, h] = layout[i % layout.length], u = (clock * .045 + i * .618) % 1, s = Math.min(1, Math.sin(u * PI) * 3) * g;
      put(falls, i, x + Math.sin(i * 7.1) * h * .28 + u * 3 * WU.uWind.value + Math.sin(u * 14 + i) * .5, h * .78 * (1 - u) + .2, z + Math.cos(i * 4.3) * h * .28 + Math.cos(u * 11 + i) * .5, s, s, s, u * 9 + i, Math.sin(u * 17 + i), u * 6);
    }
    falls.instanceMatrix.needsUpdate = true;
    const garden = name === 'dachgarten'; swing.visible = chime.visible = garden && g > .9;
    swing.rotation.x = Math.sin(t * 1.1) * .09 * WU.uWind.value; chime.rotation.z = Math.sin(clock * 1.3) * .08; chime.rotation.x = Math.cos(clock * .9) * .06;

    // lamps
    if (window.UMBAU) WU.uLampC.value.set(0xffa04a).lerp(UMBAU.farben.a, .25);
    const hp = halos.geometry.attributes.position, hc = halos.geometry.attributes.color;
    lamps.forEach((l, i) => {
      const lv = stufe(l.row) * land, warm = lv * dusk;
      lit(COL, lv); l.pane.setColorAt(l.i, COL);
      hc.setXYZ(i, warm, warm * .6, warm * .25); COL.copy(WU.uLampC.value).multiplyScalar(warm * .42); pools.setColorAt(i, COL);
      if (i < LAMPS) WU.uLamp.value[i].set(l.x, l.y, l.z, warm);
    });
    for (const p of sets) p.instanceColor.needsUpdate = true;
    hc.needsUpdate = pools.instanceColor.needsUpdate = true;
    moths.visible = night > .2 && land > .5; moths.material.opacity = night * .8;
    if (moths.visible) { const mp = moths.geometry.attributes.position;
      for (let i = 0; i < NMOTH; i++) { const l = lamps[i % lamps.length], a = t * (1.1 + (i % 5) * .27) + i * 2.1, r = .55 + .35 * Math.sin(t * .7 + i);
        mp.setXYZ(i, l.x + Math.cos(a) * r, l.y + Math.sin(a * 1.7 + i) * .4, l.z + Math.sin(a * 1.3) * r); }
      mp.needsUpdate = true; }
    const real = H?.lampLights;                                                  // the four real lights of 16c stand in the front and rear lamps
    if (real) [0, 1, 6, 7].forEach((n, i) => { const l = real[i], p = lamps[n]; if (!l || !p) return; l.position.set(p.x, p.y, p.z); l.color.copy(WU.uLampC.value); l.intensity = dusk * stufe(p.row) * land * 46; });
  });
}
