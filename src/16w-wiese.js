// Cypher Vision · 16w-wiese (classic script, island broadcast, after 16c-himmel): the meadow one zooms into. Curved blades in clumps, flowers
// with real petals in patches, ferns, mushrooms, moss, pebbles, fallen leaves, and small finds: a bumble bee, butterflies, a snail, dew, fireflies.
// Another planting with every set; the old one sinks, the new one sprouts. Distance levels live in the vertex shader (blades thin out and widen
// with the distance, nothing pops). window.WIESE = { patch {x, z}, stats }. ?umbau=<set> picks the planting like the set itself.
if (WELT === 'insel') {
  const H = window.HIMMEL, TAU = Math.PI * 2, Q = new URLSearchParams(location.search);
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp;
  let seed = 11; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const pickOf = l => l[Math.floor(rnd(0, l.length)) % l.length];
  const W = { uTime: { value: 0 }, uKick: { value: 0 }, uGrow: { value: 0 }, uNight: { value: 0 }, uSunV: { value: V() }, uSunC: { value: C(0) } };

  // ---------------------------------------------------------------- where nothing grows: paths, the stage, speakers, whatever a set stands there
  const N = 128, HALF = 32, taken = new Uint8Array(N * N);
  const cell = (x, z) => { const i = Math.floor((x + HALF) * 2), k = Math.floor((z + HALF) * 2); return i < 0 || k < 0 || i >= N || k >= N ? -1 : i + N * k; };
  const pathPts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u; pathPts.push([-12 * u * v - 15 * u * u, 12 * v * v + 40 * u * v + 26 * u * u]); }
  const pathDist = (x, z) => { let d = Math.abs(Math.hypot(x, z) - 12.2) - .25; for (const [px, pz] of pathPts) d = Math.min(d, Math.hypot(x - px, z - pz)); return d; };
  const free = (x, z) => {
    const r = Math.hypot(x, z); if (r < 11.2 || pathDist(x, z) < 1.35 || Math.hypot(Math.abs(x) - 11.5, z - 3) < 3.6) return false;
    const c = cell(x, z); return (c < 0 || !taken[c]) && (!zone || tread(x, z) > 0);
  };
  // What a set lays flat on the ground, and where people dance. tread(x, z): 0 nothing grows, below 1 short and trodden flat.
  let zone = '';
  const box = (x, z, cx, cz, hx, hz, turn = 0) => { const c = Math.cos(turn), n = Math.sin(turn), dx = x - cx, dz = z - cz, u = Math.abs(dx * c - dz * n) - hx, v = Math.abs(dx * n + dz * c) - hz;
    return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0); };
  const FIRES = [62, 118, 242, 298].map(d => [Math.sin(d * Math.PI / 180) * 17, Math.cos(d * Math.PI / 180) * 17]);       // 17c: dancers round the bowls
  const SOFA = { c: Math.cos(-1.2), s: Math.sin(-1.2) };                                                                   // 16g-sofa: frame 20, 0, 6 turned by -1.2
  const tread = (x, z) => {
    let f = 1;
    if (zone === 'dachgarten') {
      const dx = x - 20, dz = z - 6, lx = dx * SOFA.c - dz * SOFA.s, lz = dx * SOFA.s + dz * SOFA.c;
      const d = Math.min(box(x, z, 0, 20.2, 5, 9.3), box(x, z, -17.5, 7, 4.5, 5, -.45), box(x, z, 17.5, 7, 4.5, 5, .45),     // plank path and side decks
        box(lx, lz, 0, 1.55, 5, 3.45), Math.hypot(lx - 4.5, lz - 3.3) - 1.35,                                              // sofa, rug, pallet table, pouf
        box(x, z, -12, 19, 3.5, 2.75, .3));                                                                                // the picnic blanket
      if (d < .3) return 0;
      f = .2 + .8 * smooth(d, .3, 1.8);
    }
    if (zone === 'dachgarten' || zone === 'trommeln') f = Math.min(f, .28 + .72 * smooth(Math.hypot(Math.abs(x) - 4.9, z - 12) - 2.4, 0, 1.4));
    if (zone === 'trommeln') for (const [fx, fz] of FIRES) f = Math.min(f, .28 + .72 * smooth(Math.abs(Math.hypot(x - fx, z - fz) - 4.4) - 1, 0, 1.2));
    return f;
  };
  const A0 = V(), B0 = V(), C0 = V(), M = new THREE.Matrix4(), Mi = new THREE.Matrix4(), IP = new THREE.Matrix4();
  const stamp = (o) => {                                                            // the low triangles of a set, seen from above
    const turf = o.geometry?.parameters?.outerRadius > 25;                            // the ground itself (lawn, stone circle): plants grow on it
    if (o.isMesh && o.visible && !turf) {
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = (ix ? ix.count : p?.count) || 0;
      for (let q = 0; q < (o.isInstancedMesh ? Math.min(o.count, 400) : 1); q++) {
        M.copy(IP).multiply(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(q, Mi); M.multiply(Mi); }
        for (let t = 0; t + 2 < n; t += 3) {
          A0.fromBufferAttribute(p, ix ? ix.getX(t) : t).applyMatrix4(M); B0.fromBufferAttribute(p, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(M); C0.fromBufferAttribute(p, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(M);
          if (Math.min(A0.y, B0.y, C0.y) > 1.3 || Math.max(A0.y, B0.y, C0.y) < -.05) continue;
          const span = Math.max(A0.distanceTo(B0), A0.distanceTo(C0)); if (span > 40) continue;
          const m = Math.min(40, Math.ceil(span / .4) || 1);
          for (let u = 0; u <= m; u++) for (let v = 0; u + v <= m; v++) { const a = u / m, b = v / m, w = 1 - a - b, c = cell(A0.x * w + B0.x * a + C0.x * b, A0.z * w + B0.z * a + C0.z * b); if (c >= 0) taken[c] = 1; }
        }
      }
    }
    for (const c of o.children) stamp(c);
  };

  // ---------------------------------------------------------------- the one plant material: waves of wind, night closing, light through the leaf
  const plantMat = (grass) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, W);
      sh.vertexShader = `uniform float uTime, uKick, uGrow, uNight; attribute vec4 aW; ${grass ? '' : 'attribute vec3 aRoot, aHead;'} varying float vH;\n` +
        sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        ${grass ? `vec3 root = instanceMatrix[3].xyz;
        float d = distance((modelMatrix*vec4(root,1.)).xyz, cameraPosition);
        float keep = smoothstep(0., .18, 1.18 - smoothstep(24., 95., d)*.68 - aW.z);        // far off every other blade goes, the rest grow wider
        transformed.xz = aW.xy + (transformed.xz - aW.xy) * keep * (1. + smoothstep(20., 90., d)*1.7); transformed.y *= keep;
        float h = aW.w;` : `vec3 root = aRoot; float h = aW.x;
        if (aW.y > .5) { vec3 q = transformed - aHead; float shut = uNight*.85; transformed = aHead + vec3(q.x*(1.-shut*.7), q.y + length(q.xz)*shut*.8, q.z*(1.-shut*.7)); }`}
        transformed = ${grass ? 'transformed*uGrow' : 'root + (transformed - root)*uGrow'};
        float wave = sin(root.x*.21 + root.z*.13 - uTime*1.15), gust = .5 + .5*sin(root.x*.07 - root.z*.05 - uTime*.37);
        float bend = h*h*(.10 + .30*wave*gust + .05*sin(uTime*2.6 + root.x*1.7 + root.z*2.3) + uKick*.09);
        ${grass ? `vec2 dir = normalize(vec2(instanceMatrix[0].x, -instanceMatrix[0].z)); float isc = max(length(instanceMatrix[1].xyz), .001);
        vec2 wd = vec2(.86, .5); transformed.x += bend*dot(wd, dir)/1.; transformed.z += bend*dot(wd, vec2(-dir.y, dir.x)); transformed.y -= bend*bend*.3;` : `transformed.x += bend*.86; transformed.z += bend*.5;`}
        vH = h;`);
      sh.fragmentShader = 'uniform vec3 uSunV, uSunC; varying float vH;\n' + sh.fragmentShader
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n vec3 upV = (viewMatrix*vec4(0.,1.,0.,0.)).xyz; normal = dot(vNormal,vNormal) > 1e-6 ? normalize(mix(normalize(vNormal), upV, .65)) : upV;\n diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.));'
        ).replace('#include <opaque_fragment>', 'if (!(outgoingLight.r + outgoingLight.g + outgoingLight.b >= 0.)) outgoingLight = vec3(0.);\n outgoingLight = min(max(outgoingLight, vec3(0.)), vec3(8.));\n#include <opaque_fragment>')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float thru = pow(max(dot(normalize(-vViewPosition), uSunV), 0.), 4.);
        totalEmissiveRadiance += diffuseColor.rgb * (uSunC * min(thru, 1.) * 1.1 * smoothstep(.1, .9, clamp(vH, 0., 1.)) + .035);`);
    };
    m.customProgramCacheKey = () => grass ? 'wiese-gras' : 'wiese-flor';
    return m;
  };

  // ---------------------------------------------------------------- grass: a clump of curved, tapered blades
  const col = C(0), col2 = C(0);
  const clump = (blades, o, segs = 3) => {
    const pos = [], nor = [], clr = [], aw = [], idx = [];
    const vert = (p, n, c, rank, bx, bz, h) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); clr.push(c.r, c.g, c.b); aw.push(bx, bz, rank, h); return pos.length / 3 - 1; };
    for (let b = 0; b < blades; b++) {
      const a = rnd(0, TAU), rr = rnd(0, o.spread), bx = Math.cos(a) * rr, bz = Math.sin(a) * rr, face = a + rnd(-1.2, 1.2), dx = Math.cos(face), dz = Math.sin(face);
      const h = rnd(o.h0, o.h1), lean = rnd(.12, o.lean), w = rnd(.7, 1.2) * o.w, rank = b / blades, n = V(-dx * .2, .9, -dz * .2).normalize();
      const tip = pickOf(o.tips), base = o.base;
      let prev = null;
      for (let s = 0; s <= segs; s++) {
        const u = s / segs, c = col.set(base).lerp(col2.set(tip), smooth(u, .15, 1)).multiplyScalar(.28 + .72 * smooth(u, 0, .55));
        const cx = bx + dx * lean * h * u * u, cy = h * (u - .22 * u * u * lean), cz = bz + dz * lean * h * u * u, ww = w * (1 - u * u) * .5 + (s === segs ? 0 : .004);
        const cur = s === segs ? [vert(V(cx, cy, cz), n, c, rank, bx, bz, u)] : [vert(V(cx - dz * ww, cy, cz + dx * ww), n, c, rank, bx, bz, u), vert(V(cx + dz * ww, cy, cz - dx * ww), n, c, rank, bx, bz, u)];
        if (prev) { idx.push(prev[0], prev[1], cur[0]); if (cur[1] !== undefined) idx.push(prev[1], cur[1], cur[0]); }
        prev = cur;
        if (s === segs && o.seeds && b % 4 === 0) for (let k = 0; k < (segs < 3 ? 3 : 5); k++) {       // a seed head: small grains up the stalk
          const sy = cy - k * .065, sx = cx + (k % 2 ? .035 : -.035), sc = col.set(k % 2 ? 0xd9bc78 : 0xc3a05c);
          const q = [vert(V(sx, sy + .06, cz), n, sc, rank, bx, bz, 1), vert(V(sx - .025, sy, cz), n, sc, rank, bx, bz, 1), vert(V(sx + .025, sy, cz), n, sc, rank, bx, bz, 1), vert(V(sx, sy - .05, cz + .02), n, sc, rank, bx, bz, 1)];
          idx.push(q[0], q[1], q[2], q[1], q[3], q[2]); }
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, arr, size] of [['position', pos, 3], ['normal', nor, 3], ['color', clr, 3], ['aW', aw, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
    g.setIndex(idx); return g;
  };
  const grassMat = plantMat(true);
  // Each kind twice from the same seed: close to the camera every blade with three bends, farther off a tuft of the first
  // blades only, broader and with two. lod() sorts the clumps into the two whenever the camera has moved.
  const meadows = [
    { n: 3200, blades: 18, far: 11, o: { spread: .34, h0: .35, h1: .95, lean: .75, w: .078, base: 0x3f6a22, tips: [0x9cc63e, 0x86b838, 0xd6cf58, 0x72a834] }, kind: 'fresh' },
    { n: 750, blades: 11, far: 7, o: { spread: .25, h0: .8, h1: 1.55, lean: .4, w: .047, base: 0x6a6428, tips: [0xd8bc6a, 0xc7a24e, 0xe4d294], seeds: true }, kind: 'dry' },
    { n: 600, blades: 13, far: 8, o: { spread: .3, h0: .7, h1: 1.7, lean: 1.5, w: .085, base: 0x35581e, tips: [0x7ca636, 0x98b442, 0xc2b45a] }, kind: 'edge' },
  ];
  const lodMesh = (geo, n) => { const m = new THREE.InstancedMesh(geo, grassMat, n); m.frustumCulled = false; m.receiveShadow = true; m.name = 'wiese';
    m.setColorAt(0, C(0xffffff)); m.count = 0; island.add(m); return m; };
  for (const g of meadows) {
    const at = seed; g.near = lodMesh(clump(g.blades, g.o), g.n); const after = seed; seed = at;
    g.away = lodMesh(clump(g.far, { ...g.o, w: g.o.w * 1.45 }, 2), g.n); seed = after;
    g.mat = new Float32Array(g.n * 16); g.tint = new Float32Array(g.n * 3); g.used = 0;
  }
  const LOD = 14, eye = V(1e9, 0, 0), now = V();
  const lod = (force) => {
    island.worldToLocal(now.copy(camera.position));
    if (!force && now.distanceToSquared(eye) < 1.4) return;
    eye.copy(now); let tris = 0;
    for (const g of meadows) {
      let a = 0, b = 0;
      for (let i = 0; i < g.used; i++) {
        const o = i * 16, dx = g.mat[o + 12] - eye.x, dy = g.mat[o + 13] - eye.y, dz = g.mat[o + 14] - eye.z, close = dx * dx + dy * dy + dz * dz < LOD * LOD;
        const m = close ? g.near : g.away, k = close ? a++ : b++, M16 = m.instanceMatrix.array, T3 = m.instanceColor.array;
        for (let j = 0; j < 16; j++) M16[k * 16 + j] = g.mat[o + j];
        for (let j = 0; j < 3; j++) T3[k * 3 + j] = g.tint[i * 3 + j];
      }
      g.near.count = a; g.away.count = b;
      for (const m of [g.near, g.away]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
      tris += a * g.near.geometry.index.count / 3 + b * g.away.geometry.index.count / 3;
    }
    stats.grass = tris;
  };

  const plates = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b8b0a8'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? `rgba(120,60,24,${rnd(.05, .3)})` : `rgba(40,36,34,${rnd(.08, .35)})`; g.beginPath(); g.arc(rnd(0, 256), rnd(0, 256), rnd(1, 9), 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(255,240,220,.35)'; g.lineWidth = 3; for (let y = 30; y < 240; y += 26) for (let x = 30; x < 240; x += 26) { g.beginPath(); g.moveTo(x - 7, y + ((x + y) % 52 ? 7 : -7)); g.lineTo(x + 7, y + ((x + y) % 52 ? -7 : 7)); g.stroke(); }
    for (const x of [12, 128, 244]) for (const y of [12, 244]) { g.fillStyle = '#e0d8cc'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.strokeStyle = '#30241c'; g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(2.76, .06, 2.76), new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2, metalness: .55, roughness: .55 }), 220);
    window.STOFF?.auf(m.material, 'riffel', { detail: true, meter: 2.2, farbe: .2, normal: 1.2, rost: true });
    m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.name = 'wiese'; island.add(m); return m;
  })();

  // ---------------------------------------------------------------- flowers and the rest of the floor, merged into one mesh
  let buf;
  const reset = () => buf = { pos: [], nor: [], clr: [], aw: [], root: [], head: [], idx: [] };
  const T = new THREE.Matrix4(), Qt = new THREE.Quaternion(), E = new THREE.Euler(), P = V(), S = V(), p3 = V(), n3 = V(), NM = new THREE.Matrix3();
  let ROOT = V(), HEAD = V(), SIZE = 1;
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(P.set(x, y, z), Qt.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz));
  // one vertex in plant space (metres of the stage, root at 0)
  const v = (x, y, z, nx, ny, nz, c, petal = 0) => {
    buf.pos.push(ROOT.x + x * SIZE, ROOT.y + y * SIZE, ROOT.z + z * SIZE); buf.nor.push(nx, ny, nz); buf.clr.push(c.r, c.g, c.b);
    buf.aw.push(clamp(y * .7, 0, 1.1), petal, 0, 0); buf.root.push(ROOT.x, ROOT.y, ROOT.z); buf.head.push(ROOT.x + HEAD.x * SIZE, ROOT.y + HEAD.y * SIZE, ROOT.z + HEAD.z * SIZE);
    return buf.pos.length / 3 - 1;
  };
  const part = (geo, m, colour, petal = 0) => {                                     // a three.js geometry as part of the plant
    const p = geo.attributes.position, nn = geo.attributes.normal, base = buf.pos.length / 3; NM.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { p3.fromBufferAttribute(p, i).applyMatrix4(m); n3.fromBufferAttribute(nn, i).applyMatrix3(NM).normalize(); v(p3.x, p3.y, p3.z, n3.x, n3.y, n3.z, colour, petal); }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) buf.idx.push(base + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) buf.idx.push(base + i);
  };
  // a petal or leaf from the point o: out along azimuth a, lifted by 'up', cupped and curled
  const petal = (o, a, up, len, wid, curl, c0, c1, flag = 1, tipW = .25) => {
    const dx = Math.cos(a), dz = Math.sin(a), rows = [[0, .25, 0], [.6, 1, .55], [1, tipW, 1]], small = len < .14;   // small petals: two edges, no midrib
    let prev = null;
    for (const [u, w, t] of rows) {
      const reach = len * u, rise = Math.sin(up) * reach + curl * len * t * t, far = Math.cos(up) * reach, hw = wid * w * .5, c = col.set(c0).lerp(col2.set(c1), u);
      const x = o.x + dx * far, y = o.y + rise, z = o.z + dz * far, nx = -dx * Math.sin(up + curl * 2 * t), ny = Math.cos(up), nz = -dz * Math.sin(up + curl * 2 * t);
      const cur = [v(x - dz * hw, y + hw * .35, z + dx * hw, nx, ny, nz, c, flag)]; if (!small) cur.push(v(x, y, z, nx, ny, nz, c, flag)); cur.push(v(x + dz * hw, y + hw * .35, z - dx * hw, nx, ny, nz, c, flag));
      if (prev) for (let i = 0; i + 1 < cur.length; i++) buf.idx.push(prev[i], prev[i + 1], cur[i], prev[i + 1], cur[i + 1], cur[i]);
      prev = cur;
    }
  };
  const ball = new THREE.IcosahedronGeometry(1, 1), grain = new THREE.OctahedronGeometry(1, 0), bell = new THREE.LatheGeometry([[0, 0], [.55, -.12], [.6, -.55], [.95, -1], ].map(p => new THREE.Vector2(p[0], p[1])), 6),
    capG = new THREE.LatheGeometry([[1, 0], [.82, .38], [.45, .64], [0, .72]].map(p => new THREE.Vector2(p[0], p[1])), 8), under = new THREE.CircleGeometry(1, 8), rod = new THREE.CylinderGeometry(.6, 1, 1, 3, 1, true), pebbleG = new THREE.IcosahedronGeometry(1, 0);
  under.rotateX(Math.PI / 2);
  const GREEN = 0x4f7c2a;
  const stem = (a, b, r, c = GREEN) => { const d = V().subVectors(b, a), l = d.length(), m = new THREE.Matrix4().compose(V().copy(a).addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(r, l, r)); part(rod, m, col.set(c).clone()); };
  const stalk = (h, lean, r, leaves = 2, c = GREEN) => { const a = rnd(0, TAU), mid = V(Math.cos(a) * lean * h * .4, h * .55, Math.sin(a) * lean * h * .4), top = V(Math.cos(a) * lean * h, h, Math.sin(a) * lean * h);
    stem(V(0, 0, 0), mid, r, c); stem(mid, top, r * .75, c); HEAD.copy(top);
    for (let i = 0; i < leaves; i++) petal(V(mid.x * .5, h * (.12 + .2 * i), mid.z * .5), a + 2.4 * i + 1, rnd(.3, .8), h * .34, h * .09, -.35, 0x355e1e, 0x6f9a38, 0, .05); return top; };
  const ring = (o, n, up, len, wid, curl, c0, c1, tipW, off = 0) => { for (let i = 0; i < n; i++) petal(o, off + i / n * TAU + rnd(-.1, .1), up + rnd(-.1, .1), len * rnd(.9, 1.08), wid, curl, c0, c1, 1, tipW); };
  const dot = (o, rx, ry, c, flag = 0, g = grain) => part(g, mat4(o.x, o.y, o.z, 0, rnd(0, 6), 0, rx, ry, rx), col.set(c).clone(), flag);
  // state 0 open, 1 bud, 2 withered
  const tone = (state, a, b) => state === 2 ? [0x6a4a26, 0x97743e] : [a, b];
  const lift = (state, up) => state === 1 ? 1.35 : state === 2 ? -.8 : up, sz = (state, l) => state === 1 ? l * .55 : state === 2 ? l * .75 : l;
  const SPECIES = {
    poppy(s) { const t = stalk(rnd(.8, 1.3), .18, .022, 2); ring(t, 5, lift(s, .55), sz(s, .3), sz(s, .36), .28, ...tone(s, 0x5a0d06, 0xe8321c), .7); dot(t, .065, .06, s === 1 ? GREEN : 0x1a1210); },
    cornflower(s) { const t = stalk(rnd(.75, 1.15), .15, .017, 2, 0x6a8a5a); ring(t, 9, lift(s, .45), sz(s, .24), .085, .1, ...tone(s, 0x2a2f9a, 0x5a8cf0), 1.1); ring(t, 7, lift(s, 1), sz(s, .13), .055, 0, ...tone(s, 0x3a1a70, 0x8a5ad8), .9, .3); dot(V(t.x, t.y - .04, t.z), .06, .075, 0x5a6a30); },
    daisy(s) { for (let k = 0; k < 2; k++) { const t = stalk(rnd(.38, .72), .25, .014, 1); ring(t, 17, lift(s, .14), sz(s, .19), .05, -.05, ...tone(s, 0xd8d0c0, 0xfffaf0), .55); dot(V(t.x, t.y + .02, t.z), sz(s, .065), .045, s === 2 ? 0x5a4020 : 0xf2b51e); } },
    lavender(s) { for (let k = 0; k < 4; k++) { const t = stalk(rnd(.65, 1.15), .28, .011, 1, 0x7a8a62); for (let i = 0; i < 16; i++) { const a = i * 2.4; dot(V(t.x + Math.cos(a) * .035, t.y - i * .022, t.z + Math.sin(a) * .035), .026, .04, s === 2 ? 0x8a7a5a : [0x6a4ab8, 0x8a68d8, 0x55409a][i % 3], 0, grain); } } },
    foxglove(s) { const h = rnd(1.5, 2.1), t = stalk(h, .08, .034, 3); for (let i = 0; i < 12; i++) { const u = i / 12, a = i * 2.2, y = h * (.5 + u * .5), r = .11 * (1 - u * .7), x = t.x * (.55 + u * .45) + Math.cos(a) * r, z = t.z * (.55 + u * .45) + Math.sin(a) * r;
        part(bell, mat4(x, y, z, Math.sin(a) * .5, 0, -Math.cos(a) * .5, .085 * (1 - u * .55), .17 * (1 - u * .55), .085 * (1 - u * .55)), col.set(s === 2 ? 0x8a6a4a : u > .8 || s === 1 ? 0xb8c870 : [0xd8589a, 0xe884b8, 0xc0408a][i % 3]).clone()); } },
    sunflower(s) { const h = rnd(1.8, 2.5), a = rnd(-.35, .35); stem(V(0, 0, 0), V(0, h, 0), .06); HEAD.set(0, h, .12);
      for (let i = 0; i < 4; i++) petal(V(0, h * (.2 + i * .16), 0), i * 2.4, .35, .55, .34, -.45, 0x3a601c, 0x6c9830, 0, .08);
      const face = mat4(0, h, .08, 1.25, a, 0), o = V(0, h, .1), pc = tone(s, 0xe08a0c, 0xffd834);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const an = (i + k * .5) / 16 * TAU, ux = V(1, 0, 0).applyEuler(E.set(-.3, a, 0, 'YXZ')), uy = V(0, 1, 0).applyEuler(E), d = V().addScaledVector(ux, Math.cos(an)).addScaledVector(uy, Math.sin(an)), L = sz(s, .42 - k * .08);
        const side = V().crossVectors(d, V(0, 0, 1)).normalize(), rows = [[.16, .03], [.16 + L * .5, .1], [.16 + L, .006]]; let prev = null;
        for (const [r, w] of rows) { const c = col.set(pc[0]).lerp(col2.set(pc[1]), (r - .16) / L), x = o.x + d.x * r, y = o.y + d.y * r - (s === 2 ? r * r * .9 : 0), z = o.z + d.z * r + k * -.03 + r * .08;
          const cur = [v(x - side.x * w, y - side.y * w, z, 0, .5, .9, c, 0), v(x + side.x * w, y + side.y * w, z, 0, .5, .9, c, 0)]; if (prev) buf.idx.push(prev[0], prev[1], cur[0], prev[1], cur[1], cur[0]); prev = cur; } }
      part(ball, mat4(0, h, .11, -.3, a, 0, .2, .2, .08), col.set(0x3a2410).clone()); for (let i = 0; i < 26; i++) { const r = .175 * Math.sqrt(i / 26), an = i * 2.4; dot(V(Math.cos(an) * r, h + Math.sin(an) * r, .185 - r * r * 1.4), .022, .022, i % 3 ? 0x6a3c14 : 0xa06a20, 0, grain); } },
    bluebell(s) { const h = rnd(.55, .85), t = stalk(h, .45, .014, 2); for (let i = 0; i < 6; i++) { const u = i / 6, x = t.x * (.6 + u * .55), z = t.z * (.6 + u * .55), y = h - u * u * .18 + .02 - (1 - u) * .12; part(bell, mat4(x, y - .03, z, 0, 0, rnd(-.3, .3), .062, .12, .062), col.set(s === 2 ? 0x7a7090 : s === 1 ? 0x8aa070 : [0x4a5ae0, 0x6a7af4, 0x8a8af8][i % 3]).clone()); } },
    clover(s) { for (let k = 0; k < 3; k++) { HEAD.set(rnd(-.2, .2), rnd(.2, .42), rnd(-.2, .2)); const t = HEAD.clone(); stem(V(0, 0, 0), t, .01);
        for (let i = 0; i < 3; i++) petal(V(t.x * .6, t.y * .55, t.z * .6), i / 3 * TAU + k, .12, .13, .15, .08, 0x2c5a1c, 0x78aa3c, 0, .85);
        for (let i = 0; i < 16; i++) petal(t, i * 2.4, -.2 + i * .1, sz(s, .1), .032, .1, ...tone(s, 0xf4e8ec, 0xd86a9a), 1, .15); } },
    thistle(s) { const h = rnd(1, 1.6), t = stalk(h, .1, .03, 0, 0x6a7a58); for (let i = 0; i < 6; i++) petal(V(0, h * (.1 + i * .11), 0), i * 2.4, .35, .42, .09, -.3, 0x44603a, 0x9aaa7a, 0, .02); dot(t, .1, .12, 0x5c7048); for (let i = 0; i < 30; i++) petal(V(t.x, t.y + .08, t.z), i * 2.4, .7 + (i % 5) * .2, sz(s, .19), .022, 0, ...tone(s, 0x6a2a7a, 0xd878e0), 1, .2); for (let i = 0; i < 14; i++) petal(t, i * 2.4, -.1 + (i % 3) * .3, .15, .025, 0, 0x55703a, 0xc8c890, 0, .02); },
    fern() { const n = 7; for (let k = 0; k < n; k++) { const a = k / n * TAU + rnd(-.3, .3), L = rnd(.8, 1.35), pt = u => V(Math.cos(a) * L * u * .95, L * (1.15 * u - .85 * u * u), Math.sin(a) * L * u * .95); HEAD.set(0, .3, 0);
        for (let i = 0; i < 4; i++) stem(pt(i / 4), pt((i + 1) / 4), .012 * (1 - i * .18), 0x55702a);
        for (let i = 1; i < 8; i++) { const u = i / 8, o = pt(u), l = L * .26 * (1 - u * .75); for (const sd of [-1, 1]) petal(o, a + sd * 1.15, .05 - u * .4, l, l * .46, -.15, 0x2e5a1e, 0x72a83a, 0, .05); } } },
    mushroom() { const red = rnd() > .45; for (let k = 0; k < 4; k++) { const x = rnd(-.35, .35), z = rnd(-.35, .35), h = rnd(.1, .38) * (k ? 1 : 1.4), r = h * rnd(.45, .65); HEAD.set(x, h, z); stem(V(x, 0, z), V(x, h, z), r * .26, 0xe8dcc0);
        part(capG, mat4(x, h - r * .15, z, rnd(-.2, .2), 0, rnd(-.2, .2), r, r, r), col.set(red ? 0xc8341c : 0xa8703c).clone()); part(under, mat4(x, h - r * .15, z, 0, 0, 0, r * .98), col.set(0xd8c8a0).clone());
        if (red) for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .25 + (i % 3) * .27; dot(V(x + Math.cos(a) * r * q, h - r * .15 + r * .72 * (1 - q * q * .75), z + Math.sin(a) * r * q), r * .09, r * .045, 0xf6efdc, 0, grain); } } },
    moss() { const r = rnd(.3, .8); dot(V(0, -.04, 0), r, r * .34, pickOf([0x4c6c24, 0x5e8030, 0x3e5e28]), 0, ball); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = Math.sqrt(i / 34) * r * .95; dot(V(Math.cos(a) * q, r * .34 * Math.sqrt(Math.max(0, 1 - q * q / r / r)) - .05, Math.sin(a) * q), .045, .035, pickOf([0x6a9032, 0x84a83c, 0x567a2a]), 0, grain); } },
    pebble() { for (let k = 0; k < 5; k++) { const s = rnd(.05, .2); part(pebbleG, mat4(rnd(-.5, .5), s * .3, rnd(-.5, .5), rnd(0, 3), rnd(0, 6), 0, s, s * .55, s * .8), col.set(pickOf([0x6e604a, 0x55493a, 0x7a684c, 0x4a4438])).clone()); } },
    leaf() { for (let k = 0; k < 4; k++) petal(V(rnd(-.6, .6), rnd(.03, .1), rnd(-.6, .6)), rnd(0, TAU), rnd(-.05, .2), rnd(.16, .3), rnd(.09, .16), rnd(0, .25), pickOf([0x8a3414, 0xb8741c, 0x6a4a1a]), pickOf([0xd8581c, 0xe8a824, 0x9a6a28]), 0, .08); },
  };

  // ---------------------------------------------------------------- the plantings: patches of one kind, as in nature
  // no planting for flut: while the sea set stands, no land plant at all (16u builds the sea floor)
  const PLANT = {
    //            fresh dry  grass tint   flowers: [species, patches, plants per patch]                         ferns mushr moss pebb leaf
    wiese:      { fresh: 1,   dry: .7, tint: 0xffffff, f: [['poppy', 7, 9], ['cornflower', 5, 9], ['daisy', 8, 10], ['lavender', 4, 7], ['foxglove', 4, 5], ['sunflower', 2, 5], ['bluebell', 5, 8], ['clover', 7, 8]], r: [['fern', 22], ['mushroom', 16], ['moss', 40], ['pebble', 34], ['leaf', 40]] },
    dachgarten: { fresh: 1,   dry: .3, tint: 0xf4fff0, f: [['poppy', 7, 14], ['cornflower', 6, 14], ['daisy', 8, 13], ['lavender', 7, 11], ['foxglove', 6, 8], ['sunflower', 4, 7], ['bluebell', 6, 10], ['clover', 7, 9]], r: [['fern', 12], ['mushroom', 8], ['moss', 24], ['pebble', 20], ['leaf', 20]] },
    trommeln:   { fresh: .75, dry: .45, tint: 0xd8ecd0, f: [['daisy', 6, 8], ['bluebell', 8, 9], ['clover', 7, 9], ['foxglove', 6, 6], ['poppy', 2, 5]], r: [['fern', 80], ['mushroom', 50], ['moss', 130], ['pebble', 40], ['leaf', 60]] },
    maschinen:  { fresh: 0,   dry: .4, tint: 0xd8cca0, joints: true, f: [['thistle', 6, 5], ['poppy', 4, 5]], r: [['moss', 22], ['pebble', 230], ['leaf', 30]] },   // iron plates and gravel, grass in the joints
  };
  const flora = new THREE.Mesh(new THREE.BufferGeometry(), plantMat(false)); flora.frustumCulled = false; flora.receiveShadow = true; flora.name = 'wiese'; island.add(flora);
  let heads = [], patch = { x: 7, z: 20 };
  let joints = false;
  const snap = (x, z) => { if (!joints) return [x, z]; return rnd() < .5 ? [Math.round(x / 3) * 3 + rnd(-.09, .09), z] : [x, Math.round(z / 3) * 3 + rnd(-.09, .09)]; };
  const spot = (rMin, rMax) => { for (let i = 0; i < 30; i++) { const a = rnd(0, TAU), r = Math.sqrt(rnd(rMin * rMin, rMax * rMax)), x = Math.cos(a) * r, z = Math.sin(a) * r; if (free(x, z)) return [x, z]; } return null; };
  const plant = (name) => {
    const L = PLANT[name] || PLANT.wiese; seed = 500 + Object.keys(PLANT).indexOf(name) * 91; zone = name;
    reset(); heads = []; joints = !!L.joints;
    const one = (kind, x, z, size, state = 0) => { if (Math.abs(x - patch.x) < 3.4 && z > patch.z + 2.1 && z < patch.z + 7 && !['moss', 'pebble', 'leaf'].includes(kind)) return;   // the lens of the close shot rides here
      if (tread(x, z) < (['moss', 'pebble', 'leaf'].includes(kind) ? .2 : .75)) return;
      ROOT.set(x, .03, z); SIZE = size; HEAD.set(0, .5, 0); const before = buf.pos.length; SPECIES[kind](state);
      if (buf.pos.length > before && state === 0 && !['fern', 'mushroom', 'moss', 'pebble', 'leaf', 'sunflower'].includes(kind)) heads.push(V(x + HEAD.x * size, .03 + HEAD.y * size, z + HEAD.z * size)); };
    let hero = null;
    for (const [kind, patches, per] of L.f) for (let k = 0; k < patches; k++) {
      const tall = kind === 'sunflower' || kind === 'foxglove';
      // the first patch of the first two kinds lies in front, where the close shot rides
      const c = !hero ? [7.5, 20] : spot(tall ? 21 : 13.8, 28.2); if (!c) continue; if (!hero) hero = c;
      const R = rnd(1.1, 2.4);
      for (let i = 0; i < per; i++) { const a = rnd(0, TAU), d = Math.sqrt(rnd()) * R, x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d; if (!free(x, z)) continue;
        const st = rnd(); one(kind, ...snap(x, z), rnd(.75, 1.2), st < .14 ? 1 : st < .2 ? 2 : 0); }
    }
    if (hero) { patch = { x: hero[0], z: hero[1] };                              // the close patch: a few of everything this planting has
      for (let i = 0; i < 26; i++) { const x = hero[0] + rnd(-3.2, 3.2), z = hero[1] + rnd(-1.6, 1.6); if (free(x, z)) one(L.f[i % Math.min(4, L.f.length)][0], x, z, rnd(.7, 1.05), i % 9 === 4 ? 1 : 0); }
      for (const [kind, n] of [['mushroom', 2], ['moss', 3], ['pebble', 2], ['leaf', 3]]) for (let i = 0; i < n; i++) { const x = hero[0] + rnd(-3, 3), z = hero[1] + rnd(.3, 2.4); if (free(x, z)) one(kind, x, z, rnd(.8, 1.1)); } }
    for (const [kind, n] of L.r) for (let i = 0; i < n; i++) { const c = spot(12.8, 29.3); if (c) one(kind, c[0], c[1], rnd(.7, 1.3)); }
    const g = new THREE.BufferGeometry();
    for (const [key, arr, size] of [['position', buf.pos, 3], ['normal', buf.nor, 3], ['color', buf.clr, 3], ['aW', buf.aw, 4], ['aRoot', buf.root, 3], ['aHead', buf.head, 3]]) g.setAttribute(key, new THREE.Float32BufferAttribute(arr, size));
    g.setIndex(buf.idx); flora.geometry.dispose(); flora.geometry = g;
    stats.flora = buf.idx.length / 3; buf = null;

    // grass: lower and denser beside the paths, long at the rim and hanging over it
    const tint = C(L.tint), c = C(0);
    for (const m of meadows) {
      const share = m.kind === 'fresh' ? L.fresh : m.kind === 'dry' ? L.dry : 1, n = Math.round(m.n * share);
      let used = 0;
      for (let i = 0; i < n; i++) {
        let s;
        if (m.kind === 'edge') { const a = rnd(0, TAU), r = rnd(28.4, 30), x = Math.cos(a) * r, z = Math.sin(a) * r; s = free(x, z) ? [x, z] : null; }
        else if (m.kind === 'fresh' && i < n * .2) { const a = rnd(0, TAU), r = rnd(13.9, 15.5), x = Math.cos(a) * r, z = Math.sin(a) * r; s = free(x, z) ? [x, z] : null; }
        else if (m.kind === 'dry') { const cl = spot(14, 29); s = cl; }
        else s = spot(12.8, 29.4);
        if (!s) continue;
        if (m.kind !== 'edge') s = snap(...s);
        const [x, z] = s, f = tread(x, z), near = smooth(pathDist(x, z), 1.3, 4), r = Math.hypot(x, z), out = m.kind === 'edge';
        if (f <= 0 || (f < .75 && m.kind !== 'fresh')) continue;                              // only the low grass survives under feet
        const close = Math.hypot(x - patch.x, (z - patch.z) * 1.6) < 3.5 ? .5 : 1;           // the flowers of the close patch stay visible
        const hh = (out ? rnd(.8, 1.15) : (.5 + .55 * near) * rnd(.65, 1.2)) * close * f * (joints ? .6 : 1), wide = rnd(.8, 1.3) * (joints ? .6 : 1) * (f < .6 ? 1.3 : 1), flat = f < .6 ? rnd(-.7, .7) : 0;
        // the rim grass turns its lean outwards and dips over the edge
        M.compose(P.set(x, out ? -.12 : .02, z), Qt.setFromEuler(E.set(out ? (z / r) * .55 : flat, rnd(0, TAU), out ? (-x / r) * .55 : flat * .6, 'XZY')), S.set(wide, hh, wide));
        M.toArray(m.mat, used * 16); c.copy(tint).multiplyScalar(rnd(.82, 1.18)).toArray(m.tint, used * 3); used++;
      }
      m.used = used;
    }
    lod(true); placeFinds();
    // iron plates for the machines, laid between the joints
    let np = 0;
    if (L.joints) for (let i = -10; i < 10; i++) for (let k = -10; k < 10; k++) { const x = i * 3 + 1.5, z = k * 3 + 1.5, r = Math.hypot(x, z);
      if (r < 14 || r > 27.8 || ![[0, 0], [-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].every(([a, b]) => free(x + a, z + b)) || np >= plates.instanceMatrix.count) continue;
      M.compose(P.set(x, .045, z), Qt.setFromEuler(E.set(0, rnd(-.012, .012), 0)), S.set(1, 1, 1)); plates.setMatrixAt(np, M); plates.setColorAt(np, c.set(pickOf([0x6a625a, 0x58524e, 0x74604c, 0x625c58])).multiplyScalar(rnd(.85, 1.15))); np++; }
    plates.count = np; plates.instanceMatrix.needsUpdate = true; if (plates.instanceColor) plates.instanceColor.needsUpdate = true;
  };
  const stats = { grass: 0, flora: 0 };

  // ---------------------------------------------------------------- finds: bee, butterflies, snail, dew, fireflies
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...o });
  const bee = new THREE.Group(), wings = new THREE.Group();
  {
    reset(); ROOT.set(0, 0, 0); SIZE = 1; HEAD.set(0, 0, 0);
    for (const [x, r, c] of [[.1, .075, 0x1a140c], [.02, .1, 0xf0b416], [-.06, .105, 0x1a140c], [-.14, .095, 0xf0b416], [-.21, .065, 0xf4ecd8]]) part(ball, mat4(x, 0, 0, 0, 0, 0, r * .75, r, r), col.set(c).clone());
    part(ball, mat4(.18, -.005, 0, 0, 0, 0, .062), col.set(0x120e08).clone());
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stem(V(.07 - i * .08, -.05, s * .06), V(.1 - i * .1, -.16, s * .12), .008, 0x120e08);
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', buf.pos, 3], ['normal', buf.nor, 3], ['color', buf.clr, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(buf.idx); buf = null;
    bee.add(new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: .9 })));
    const w = new THREE.CircleGeometry(.09, 10); w.scale(.6, 1.3, 1); w.rotateX(Math.PI / 2); w.translate(0, 0, .12);
    const w2 = w.clone(); w2.scale(1, 1, -1);
    const wm = new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false });
    wings.add(new THREE.Mesh(w, wm), new THREE.Mesh(w2, wm)); wings.position.y = .09; bee.add(wings); bee.userData.fund = 1; island.add(bee);
  }
  // butterflies sit on flower heads and open and close their wings slowly
  const BF = 9, bfGeo = new THREE.BufferGeometry();
  {
    const shape = [[0, .06], [.16, .2], [.3, .16], [.24, .02], [.2, -.1], [.08, -.15], [0, -.05]], pos = [], clr = [], aw = [];
    const tri = (a, b, c, side) => { for (const [x, z, k] of [a, b, c]) { pos.push(x * side, 0, -z); const d = k ?? Math.hypot(x, z) / .32; clr.push(...col.set(0xffffff).multiplyScalar(d > .72 ? .12 : .55 + d * .6).toArray()); aw.push(Math.abs(x)); } };
    for (const s of [-1, 1]) for (let i = 1; i < shape.length - 1; i++) tri([0, 0, 0], shape[i - 1 === 0 ? 0 : i], shape[i + 1], s);
    for (const s of [-1, 1]) tri([0, 0, 0], shape[0], shape[1], s);
    bfGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bfGeo.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); bfGeo.setAttribute('aX', new THREE.Float32BufferAttribute(aw, 1)); bfGeo.computeVertexNormals();
  }
  const bfMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .6, emissive: 0x1a1008 });
  bfMat.onBeforeCompile = sh => { sh.uniforms.uTime = W.uTime; sh.vertexShader = 'uniform float uTime; attribute float aX;\n' + sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n float fl = .25 + 1.05 * pow(max(.5 + .5*sin(uTime*1.4 + instanceMatrix[3].x*3.), 0.), 3.);\n transformed.x = position.x * cos(fl); transformed.y += aX * sin(fl);'); };
  const flies = new THREE.InstancedMesh(bfGeo, bfMat, BF); flies.frustumCulled = false; island.add(flies);
  // a snail with a spiral shell
  const snail = new THREE.Group();
  {
    reset(); ROOT.set(0, 0, 0); SIZE = 1; HEAD.set(0, 0, 0);
    part(ball, mat4(.05, .06, 0, 0, 0, 0, .3, .06, .09), col.set(0xc0a070).clone()); part(ball, mat4(.3, .14, 0, 0, 0, .7, .1, .07, .07), col.set(0xc0a070).clone());
    for (const s of [-1, 1]) { stem(V(.34, .18, s * .03), V(.45, .34, s * .08), .012, 0xc0a070); dot(V(.45, .345, s * .08), .022, .022, 0x2a1c10); }
    for (let i = 0; i < 26; i++) { const u = i / 26, a = u * TAU * 2.6, rr = .15 * (1 - u * .85); dot(V(-.07 + Math.cos(a) * rr, .24 + Math.sin(a) * rr, u * .05), .085 * (1 - u * .72), .085 * (1 - u * .72), i % 3 ? 0xb06a30 : 0x6a3414); }
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', buf.pos, 3], ['normal', buf.nor, 3], ['color', buf.clr, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(buf.idx); buf = null;
    snail.add(new THREE.Mesh(g, std(0xffffff, { vertexColors: true, roughness: .35 }))); snail.scale.setScalar(1.3); snail.userData.fund = 1; island.add(snail);
  }
  const disc = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const points = (n, size, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ map: disc, size, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; island.add(p); return p; };
  const dew = points(700, .075, 0xdff0ff), glow = points(130, .26, 0xd8ff70), gp = [];
  for (let i = 0; i < 130; i++) { const a = rnd(0, TAU), r = rnd(13, 29); gp.push([Math.cos(a) * r, rnd(.5, 2.6), Math.sin(a) * r, rnd(0, TAU), rnd(.3, .8)]); }
  const placeFinds = () => {
    const d = dew.geometry.attributes.position;
    for (let i = 0; i < d.count; i++) { const near = i < 260, x = near ? patch.x + rnd(-4, 4) : rnd(-28, 28), z = near ? patch.z + rnd(-2.5, 3) : rnd(-28, 28); d.setXYZ(i, x, free(x, z) && Math.hypot(x, z) < 29.5 ? rnd(.2, .75) : -50, z); }
    d.needsUpdate = true;
    const close = heads.filter(h => Math.hypot(h.x - patch.x, h.z - patch.z) < 4);
    bfHeads = []; for (let i = 0; i < BF; i++) { const l = i < 3 && close.length ? close : heads; if (l.length) bfHeads.push(l[(i * 37 + 5) % l.length]); }
    beeHeads = close.length > 3 ? close : heads;
    flies.count = bfHeads.length;
    bfHeads.forEach((h, i) => { M.compose(P.set(h.x, h.y + .06, h.z), Qt.setFromEuler(E.set(0, i * 2.2, 0)), S.setScalar(1.1)); flies.setMatrixAt(i, M); flies.setColorAt(i, col.set([0xff8a1c, 0x58a8ff, 0xf4e040, 0xffffff, 0xe0582c][i % 5])); });
    flies.instanceMatrix.needsUpdate = true; if (flies.instanceColor) flies.instanceColor.needsUpdate = true;
    snail.position.set(patch.x - 1.6, .04, patch.z + 2.2); snail.rotation.y = .3;
  };
  let bfHeads = [], beeHeads = [];

  // ---------------------------------------------------------------- what stands right in front of the lens dissolves (dithered, never transparent)
  const NEAR_SETS = ['dachgarten'], neared = new Set(), tried = new Set(), bb = new THREE.Box3();
  function nearFade(o) {
    if (o.isMesh) {
      bb.setFromObject(o);
      if (bb.max.y > .8) for (const mat of [].concat(o.material)) {               // floors and planks stay whole
        if (neared.has(mat) || !(mat.isMeshStandardMaterial || mat.isMeshBasicMaterial)) continue;
        neared.add(mat);
        const before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
        mat.onBeforeCompile = (sh, r) => { before.call(mat, sh, r);
          sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
            { float near = length(vViewPosition); if (near < 3.0 && fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > smoothstep(2.3, 3.0, near)) discard; }`);
          if (mat.isMeshBasicMaterial) { sh.vertexShader = 'varying vec3 vViewPosition;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vViewPosition = -mvPosition.xyz;'); sh.fragmentShader = 'varying vec3 vViewPosition;\n' + sh.fragmentShader; } };
        mat.customProgramCacheKey = () => key + '|near'; mat.needsUpdate = true;
      }
    }
    for (const c of o.children) nearFade(c);
  }
  updaters.push(() => { for (const n of NEAR_SETS) { const s = window.UMBAU?.sets?.[n]; if (s?.fertig && s.k >= .99 && !tried.has(n)) { tried.add(n); island.updateWorldMatrix(true, true); nearFade(s.g); } } });

  // ---------------------------------------------------------------- every frame
  const setName = () => { const n = Q.get('umbau') || String(STREAM.st?.kapitel?.welt || '').split(':')[1] || ''; return PLANT[n] ? n : 'wiese'; };
  const C0c = C(0xb09478);
  let want = '', have = '', solid = false;
  const rebuild = (name) => {
    taken.fill(0);
    const set = window.UMBAU?.sets?.[name];
    if (set?.g.visible) { island.updateWorldMatrix(true, true); IP.copy(island.matrixWorld).invert(); stamp(set.g); }
    plant(name); have = name; solid = !set || set.k >= .99;
    stats.draws = meadows.length * 2 + 2;
  };
  window.WIESE = { get patch() { return patch; }, stats, lod };
  updaters.push((t, dt) => {
    W.uTime.value = t; want = setName(); if (have) lod();
    // flut and club: no land plant at all
    const sets = window.UMBAU?.sets, wet = Math.max(0, ...[sets?.flut, sets?.club].map(s => s?.g.visible ? clamp(s.k, 0, 1) : 0)), land = 1 - wet;
    if (want === 'flut' || want === 'club') want = have || 'wiese';
    const set = window.UMBAU?.sets?.[want], stale = want !== have || (!solid && set?.k >= .99);
    // sink, replant, sprout: a second and a half each way
    const down = stale && have !== '' && W.uGrow.value > .02;
    if (stale && !down) rebuild(want);
    W.uGrow.value = Math.min(land, clamp(W.uGrow.value + (down ? -dt / 1.5 : dt / 2.5), 0, 1));
    for (const o of island.children) if (o.name === 'wiese') o.visible = wet < .98;
    for (const [o, y, deep] of H.landPlants) { o.visible = wet < .98; if (deep) o.position.y = y - wet * deep; else o.scale.setScalar(Math.max(.001, land)); }
    const iron = window.UMBAU?.sets?.maschinen; if (H.ground) H.ground.material.color.setRGB(1, 1, 1).lerp(C0c, iron?.g.visible ? iron.k : 0);
    W.uNight.value = H.night;
    W.uKick.value += ((STREAM.art === 'break' ? 0 : STREAM.puls) - W.uKick.value) * (1 - Math.exp(-dt * 5));
    W.uSunV.value.copy(H.sunDir).transformDirection(camera.matrixWorldInverse);
    W.uSunC.value.copy(H.sky.sun).multiplyScalar((1 - H.night) * (1 - (H.snow || 0) * .7));

    // the bee: rests two seconds on a flower, then flies on to another
    if (beeHeads.length > 1) {
      const step = t / 4.2, i = Math.floor(step), u = smooth(step - i, .45, 1), a = beeHeads[(i * 7) % beeHeads.length], b = beeHeads[((i + 1) * 7) % beeHeads.length];
      bee.position.lerpVectors(a, b, u); bee.position.y += .14 + Math.sin(u * Math.PI) * .55 + Math.sin(t * 9) * .012 * u;
      if (u > 0 && u < 1) bee.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
      wings.scale.y = 1; wings.rotation.x = u > 0 ? Math.sin(t * 90) * .5 : .1;
    }
    bee.visible = H.night < .5 && beeHeads.length > 1 && wet < .02; flies.visible = H.night < .8 && wet < .02; snail.visible = wet < .02;
    snail.position.x += dt * .012; if (snail.position.x > patch.x + 2.5) snail.position.x = patch.x - 2.5;
    const morning = smooth(H.hour, 6.5, 8.5) * (1 - smooth(H.hour, 10.5, 12));
    dew.visible = morning > .02 && wet < .02; dew.material.opacity = morning * (.55 + .2 * Math.sin(t * .7)) * W.uGrow.value;
    const nf = smooth(H.night, .2, .8); glow.visible = nf > .02 && wet < .5;
    if (glow.visible) {
      const p = glow.geometry.attributes.position;
      for (let i = 0; i < 130; i++) { const [x, y, z, ph, s] = gp[i]; p.setXYZ(i, x + Math.sin(t * s * .5 + ph) * 1.6, y + Math.sin(t * s + ph * 2) * .5, z + Math.cos(t * s * .4 + ph) * 1.6); }
      p.needsUpdate = true; glow.material.opacity = nf * (.75 + .25 * Math.sin(t * 1.1));
    }
  });
}
