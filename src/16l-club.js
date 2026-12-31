// Cypher Vision · 16l-club (classic script). Set 'club' (see 16f-umbau.js): a raw concrete club grows out of the island, open to the sky and
// to the front. A scene for drum and bass and club music. ONE light idea at a time, all of it on the LED rods:
// groove = a soft run in quarters · break = almost dark, only the backlight and the bar · build = the rods fill bar by bar · drop = the room
// opens (all rods, four slow cones). Above 150 BPM everything that moves runs at half time. stufe 2: a second truss comes down on its chains
// and the gallery fills · stufe 3: a row of tall tubes rises behind the stage. ?stufe=3 shows a later step at once.
if (window.UMBAU) {
  // targets of the music graph (16g-graph); all zero = the club as before
  const DECKE = new Float64Array(8), WAND = new Float64Array(6), GV = { pfeiler: 0, truss: 0 };
  window.GRAPH?.ziel('club.pillars', { art: 'licht', name: 'Pillars', setze: v => { GV.pfeiler = v; } });
  window.GRAPH?.ziel('club.ceiling', { art: 'licht', stellen: 8, name: 'Ceiling lines', setze: (v, i) => { DECKE[i] = v; } });
  window.GRAPH?.ziel('club.backwall', { art: 'licht', stellen: 6, name: 'Back wall', setze: (v, i) => { WAND[i] = v; } });
  window.GRAPH?.ziel('club.truss', { art: 'licht', name: 'Truss', setze: v => { GV.truss = v; } });
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2;
  const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
  let seed = 29; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-dt * rate));
  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), P = V(), S = V(), DOWN = V(0, -1, 0);
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => M4.compose(P.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz)), S.set(sx, sy, sz));
  const Q = new URLSearchParams(location.search), FORCE = +Q.get('stufe') || 0;

  // the two real lights of the set hang on the island from the start (a light that appears later would recompile every material)
  const back = new THREE.PointLight(0xffffff, 0, 70, 1.5); back.position.set(0, 11, -13); island.add(back);
  const warm = new THREE.PointLight(0xffb474, 0, 60, 1.3); warm.position.set(6, 17, 11); island.add(warm);

  let update = () => {}, dropBeat = -1e9;

  // ---------------------------------------------------------------- textures
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = (c, color = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const blot = (g, x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const normalFrom = (src, strength) => { const w = src.width, h = src.height, s = src.getContext('2d').getImageData(0, 0, w, h).data;
    return canvas(w, h, g => { const out = g.createImageData(w, h), d = out.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
        const dx = (s[(y * w + (x + 1) % w) * 4] - s[(y * w + (x + w - 1) % w) * 4]) / 255 * strength, dy = (s[(((y + 1) % h) * w + x) * 4] - s[(((y + h - 1) % h) * w + x) * 4]) / 255 * strength, n = 1 / Math.hypot(dx, dy, 1);
        d[i] = (-dx * n * .5 + .5) * 255; d[i + 1] = (dy * n * .5 + .5) * 255; d[i + 2] = (n * .5 + .5) * 255; d[i + 3] = 255; }
      g.putImageData(out, 0, 0); }); };
  // poured concrete, one tile = 8 units: seams of the formwork and soft weathering; the grain comes from media/tx_concrete_raw (16o-stoff),
  // cracks, rust, spalls and tie holes are decals at chosen places (16l-club-teile)
  function concrete() {
    const col = canvas(512, 512, (g, w) => { g.fillStyle = '#77746f'; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 70; i++) blot(g, rnd(0, w), rnd(0, w), rnd(20, 90), ['rgba(40,38,36,.13)', 'rgba(175,170,160,.09)', 'rgba(90,78,62,.11)'][i % 3]);
      for (let i = 0; i < 700; i++) { g.fillStyle = i % 3 ? 'rgba(20,18,16,.45)' : 'rgba(215,210,200,.3)'; g.fillRect(rnd(0, w), rnd(0, w), rnd(1, 2), rnd(1, 2)); }
    });
    const hgt = canvas(512, 512, (g, w) => { g.fillStyle = '#909090'; g.fillRect(0, 0, w, w); });
    for (const c of [col, hgt]) { const g = c.getContext('2d'), h = c === hgt;
      g.fillStyle = h ? '#555' : 'rgba(18,17,15,.5)'; g.fillRect(0, 0, 2, 512); g.fillRect(0, 0, 512, 2); g.fillRect(0, 307, 512, 1);
      g.fillStyle = h ? '#b8b8b8' : 'rgba(200,195,185,.22)'; g.fillRect(2, 0, 2, 512); g.fillRect(0, 2, 512, 2); }
    return new THREE.MeshStandardMaterial({ map: tex(col), normalMap: tex(normalFrom(hgt, 2), false), roughness: .86, metalness: .02, color: 0x9a9894 });
  }

  // ---------------------------------------------------------------- geometry kit: one mesh per material
  let bins = new Map();
  const put = (mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(mat4(x, y, z, rx, ry, rz));
    if (mat.hex !== undefined) { const c = C(mat.hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); mat = mat.mat; } if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(g); };
  const flush = parent => { for (const [mat, list] of bins) { const out = new THREE.BufferGeometry();
      for (const [name, size] of mat.vertexColors ? [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] : [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(list.reduce((n, g) => n + g.attributes.position.count, 0) * size); let o = 0;
        for (const g of list) { a.set(g.attributes[name].array, o); o += g.attributes.position.count * size; } out.setAttribute(name, new THREE.BufferAttribute(a, size)); }
      const m = new THREE.Mesh(out, mat); m.receiveShadow = true; parent.add(m); } bins.clear(); };
  const eigen = (parent, fn) => { const alt = bins; bins = new Map(); fn(); flush(parent); bins = alt; };   // parts with a mesh of their own
  // a box whose texture keeps its size (8 units a tile); chip > 0 breaks pieces out of its upright edges
  const box = (w, h, d, chip = 0) => { const g = new THREE.BoxGeometry(w, h, d, 1, chip ? Math.max(2, Math.round(h / 1.1)) : 1, 1), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, uv.getX(i) * (nx > .5 ? d : w) / 8, uv.getY(i) * (ny > .5 ? d : h) / 8);
      if (chip) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = Math.sin(x * 37.1 + y * 11.7 + z * 53.3) * 43758.5, f = s - Math.floor(s); if (f > .66 && Math.abs(y) < h / 2 - .1) p.setXYZ(i, x - Math.sign(x) * chip * (f - .5), y, z - Math.sign(z) * chip * (f - .5)); } }
    return g; };
  const slab = (mat, w, h, d, x, y, z, chip, rx, ry, rz) => put(mat, box(w, h, d, chip), x, y, z, rx, ry, rz);
  const rod = (mat, a, b, r, seg = 6) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, seg, 1, true); g.applyQuaternion(QT.setFromUnitVectors(V(0, 1, 0), d.normalize())); put(mat, g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  // a truss along x: four chords and a zigzag
  const truss = (mat, len, y, z, s = 1) => { const h = s / 2; for (const dy of [-h, h]) for (const dz of [-h, h]) rod(mat, V(-len / 2, y + dy, z + dz), V(len / 2, y + dy, z + dz), .09);
    const n = Math.round(len / s); for (let i = 0; i < n; i++) { const a = -len / 2 + i * len / n, b = a + len / n, u = i % 2 ? h : -h;
      for (const dz of [-h, h]) rod(mat, V(a, y + u, z + dz), V(b, y - u, z + dz), .045, 4); for (const dy of [-h, h]) rod(mat, V(a, y + dy, z + u), V(b, y + dy, z - u), .045, 4); } };
  const chain = (mat, x, y0, y1, z) => { const g = new THREE.TorusGeometry(.13, .035, 4, 8); for (let y = y0, i = 0; y < y1; y += .22, i++) put(mat, g, x, y, z, 0, i % 2 * Math.PI / 2, 0); };

  const tick = () => new Promise(r => setTimeout(r, 0));

  const bau = async root => {
    const std = o => new THREE.MeshStandardMaterial(o), basic = o => new THREE.MeshBasicMaterial(o);
    const M = { beton: concrete() };
    // the upright rods, shared by the wet floor (mirror image) and the concrete (their wash)
    const FU = { uR: { value: 0 }, uRod: { value: [] }, uLi: { value: [] }, uSky: { value: C(0) }, uPool: { value: C(0) }, uAmb: { value: C(0) }, uBall: { value: C(0) }, uSpin: { value: 0 }, uSpec: { value: C(0) }, uRing: { value: 0 } };
    // the mirror ball: round dots on a sphere around it, turning slowly (only in a break, very faint)
    const BP = CLUBTEILE.BALL, dots = `vec3 kugel(vec3 p){ vec3 d = p - vec3(${BP.x}, ${BP.y}, ${BP.z}); float l = length(d); d /= l; float el = acos(clamp(d.y, -1., 1.)) * 4.4, r = floor(el), n = max(4., floor(sin((r + .5) / 4.4) * 17.));
      vec2 g = vec2(fract((atan(d.z, d.x) / 6.2831853 + uSpin) * n + r * .37), fract(el)) - .5; g.x *= 6.2831853 * sin(el / 4.4) / n * 4.4;
      return uBall * smoothstep(.24, .08, length(g)) * smoothstep(34., 8., l); }`;
    const washed = [], wash = (m, s = 1, damp = 0) => { washed.push(m); m.customProgramCacheKey = () => 'club-wash' + FU.uRod.value.length;   // compiled before the rods exist: again once they do
      m.onBeforeCompile = sh => { const n = FU.uRod.value.length; Object.assign(sh.uniforms, FU, { uWs: { value: s }, uDamp: { value: damp } });
      sh.vertexShader = 'varying vec3 vC, vCn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = position; vCn = normal;');
      sh.fragmentShader = `uniform vec4 uRod[${n || 1}]; uniform vec3 uLi[${n || 1}]; uniform vec3 uAmb, uBall; uniform float uWs, uDamp, uSpin; varying vec3 vC, vCn;\n${dots}\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float wet = uDamp * smoothstep(3.6, .2, vC.y + .5 * sin(vC.x * 2.3 + vC.z * 1.7) + .3 * sin(vC.x * 6.1 - vC.z * 4.3)); diffuseColor.rgb *= mix(vec3(1.), vec3(.42, .42, .36), wet);
          vec3 nn = normalize(vCn), acc = uAmb * (1. - .55 * clamp(vC.y / 24., 0., 1.)) * (.75 + .25 * nn.z + .2 * max(nn.y, 0.));
          for (int i = 0; i < ${n}; i++) { vec3 d = vec3(uRod[i].x - vC.x, clamp(vC.y, uRod[i].z, uRod[i].w) - vC.y, uRod[i].y - vC.z); float q = dot(d, d);
            acc += uLi[i] * clamp(dot(nn, d) * inversesqrt(q + .01) * .75 + .35, 0., 1.) / (1. + q * .22); }
          totalEmissiveRadiance += diffuseColor.rgb * acc * 1.6 * uWs + kugel(vC) * (.25 + diffuseColor.rgb); }`); }; };
    wash(M.beton, 1, 1);
    window.STOFF?.auf(M.beton, 'beton', { detail: true, meter: 5.5, farbe: .45, normal: 1.3, mischung: .55, rau: .95 });
    await tick();
    const murals = CLUBTEILE.muralTex(); await tick();
    const plakate = CLUBTEILE.plakatTex(); await tick();
    const spuren = CLUBTEILE.atlas(); await tick();
    Object.assign(M, {
      stahl: std({ color: 0x3a4048, metalness: .75, roughness: .42 }), zink: std({ color: 0x737a80, metalness: .85, roughness: .46 }),
      schwarz: std({ color: 0x14151a, metalness: .2, roughness: .62 }), schwarz2: std({ color: 0x101116, metalness: .4, roughness: .5, side: THREE.DoubleSide }),
      tresen: std({ color: 0x2e1d12, roughness: .35, metalness: .1 }), messing: std({ color: 0x8a6a30, metalness: .9, roughness: .34 }),
      blech: std({ color: 0x565c62, metalness: .65, roughness: .45 }), polster: std({ vertexColors: true, roughness: .46, metalness: .08 }),
      vc: std({ vertexColors: true, roughness: .62, metalness: .1 }), hell: basic({ vertexColors: true }),
      spiegel: std({ color: 0x4a4440, metalness: 1, roughness: .07 }), ziegel: std({ color: 0x2a1a17, roughness: .88 }),
      mural: std({ color: 0x77737c, map: murals, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .8 }),
      plakat: std({ color: 0xb4b0a8, map: plakate, alphaTest: .4, roughness: .75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
      rostgitter: std({ color: 0x5a6066, metalness: .8, roughness: .42, alphaMap: CLUBTEILE.gitterTex(), alphaTest: .5, side: THREE.DoubleSide }),
      decal: std({ map: spuren, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, roughness: .75 }),
      decal2: basic({ color: 0x1c0d04, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }),
    });
    // the grating repeats every 1.1 units, whatever the plate
    M.rostgitter.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vAlphaMapUv = vec2(position.x, position.z) / 1.1;'); };

    for (const k of ['stahl', 'schwarz', 'schwarz2', 'tresen', 'blech', 'polster', 'vc', 'decal', 'mural', 'plakat', 'ziegel']) wash(M[k]);
    for (const k of ['zink', 'messing']) wash(M[k], .3);
    for (const [k, rolle, o] of [['zink', 'stahl', { meter: 2.2, farbe: 0, staerke: .8, normal: .6 }], ['polster', 'leather_worn', { detail: true, meter: 1.6, farbe: 0, staerke: .8, normal: 1.1 }], ['ziegel', 'backstein', { meter: 3.6, farbe: .8, normal: 1.2 }], ['stahl', 'stahl', { detail: true, meter: 3, farbe: 0, staerke: .6 }],
      ['blech', 'riffel', { meter: 1.6, farbe: .2 }], ['tresen', 'nussbaum', { meter: 2.4, farbe: .7 }]]) window.STOFF?.auf(M[k], rolle, o);

    // ---- aliases: one colour each inside the two shared meshes (vc = lit, hell = glowing)
    const vc = hex => ({ mat: M.vc, hex }), hell = hex => ({ mat: M.hell, hex });
    Object.assign(M, { alu: M.zink, profil: M.stahl, rost: M.stahl, gelb: vc(0x9a7414), gelbdunkel: vc(0x6e5210), bunt2: vc(0x5e5a50), bunt: vc, leucht: hell, linse: hell(0x2a2430), glut: hell(C(0xff9a3c).multiplyScalar(1.25)) });
    const bunt = (hex, g, x, y, z, rx, ry, rz) => put(vc(hex), g, x, y, z, rx, ry, rz);
    const liftParts = [];
    const K = { M, put, slab, rod, truss, chain, bunt, root, lift: (m, w, h, d, x, y, z) => liftParts.push([m, w, h, d, x, y, z]) };
    const T = CLUBTEILE, gruppe = () => { const g = new THREE.Group(); root.add(g); return g; };
    const stein = (w, h, d, x, y, z, chips) => put(M.beton, T.block(w, h, d, chips), x, y, z);
    Object.assign(K, { eigen, gruppe, stein, tick });

    // ------------------------------------------------ frames of concrete: side pillars, arched portals behind the stage, a parapet with posters
    const pillar = (x, z, h, w = 2.2) => { stein(w, h, w, x, h / 2, z, 14); stein(w + .8, .9, w + .8, x, .45, z, 4); stein(w + .5, .7, w + .5, x, h - .35, z, 3); };
    for (const s of [-1, 1]) {
      for (const z of [-11, 4]) pillar(s * 23.6, z, 23);
      stein(1.6, 1.3, 17.4, s * 23.6, 23.6, -3.5, 5);                                   // lintel along the side
      // the portal: two legs and an arched head, x 13.2..22.8
      const sh = new THREE.Shape(); sh.moveTo(13.2, 0); sh.lineTo(15.4, 0); sh.lineTo(15.4, 13); sh.quadraticCurveTo(15.6, 17.4, 18, 17.6); sh.quadraticCurveTo(20.4, 17.4, 20.6, 13); sh.lineTo(20.6, 0); sh.lineTo(22.8, 0); sh.lineTo(22.8, 20.5); sh.lineTo(13.2, 20.5); sh.closePath();
      for (const [z, sc, dx] of [[-18, 1, 0], [-25, .74, -1.2]]) { const g = new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 1, curveSegments: 8 });
        const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 8, p.getY(i) / 8);
        g.scale(s * sc, sc, 1); if (s < 0) { const a = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < a.count; i += 3) for (const t of [a, n, u]) for (let k = 0; k < t.itemSize; k++) { const q = t.array[(i + 1) * t.itemSize + k]; t.array[(i + 1) * t.itemSize + k] = t.array[(i + 2) * t.itemSize + k]; t.array[(i + 2) * t.itemSize + k] = q; } }
        put(M.beton, g, s * dx, 0, z - .9); }
      for (let i = 0; i < 9; i++) { const g = new THREE.DodecahedronGeometry(rnd(.2, .7), 0); put(M.beton, g, s * rnd(13, 24), .15, rnd(-19, -13), rnd(0, 3), rnd(0, 3), 0); }   // broken off bits
    }
    T.waende(K); await tick();
    T.betonDetails(K);
    await tick();

    // ------------------------------------------------ steel: trusses over the stage, chain hoists, cable trays, air duct
    for (const z of [4, -11]) truss(M.stahl, 46, 22.5, z, 1.3);
    for (const x of [-16, -8, 8, 16]) { slab(M.schwarz, .9, 1.1, .7, x, 21.2, 4); chain(M.alu, x, 19.4, 20.8, 4); }
    for (const s of [-1, 1]) {                                                              // cable trays along the lintels, with sagging cables
      slab(M.blech, 1.1, .12, 16.5, s * 22.3, 21.4, -3.5); for (const dx of [-.55, .55]) slab(M.blech, .08, .4, 16.5, s * 22.3 + dx, 21.55, -3.5);
      for (let c = 0; c < 3; c++) { const pts = []; for (let i = 0; i <= 8; i++) pts.push(V(s * (22.6 - c * .3), 21.6 - (i % 2) * rnd(.05, .15), -11.5 + i * 2)); put(M.schwarz, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, .09, 5)); }
      for (let c = 0; c < 2; c++) put(M.schwarz, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * (14 + c * 2), 22, 4), V(s * (18 + c), 19 - c, 4.3), V(s * 22.4, 21.4, 3)]), 20, .08, 5));
    }
    { const y = 18.6, x = 22.2; put(M.blech, new THREE.CylinderGeometry(.85, .85, 17, 14, 1, true), x, y, -4.5, Math.PI / 2);
      for (let z = -13; z <= 4; z += 2.1) { put(M.alu, new THREE.TorusGeometry(.88, .07, 5, 16), x, y, z); rod(M.stahl, V(x, y + .8, z), V(23, 21.4, z), .05, 4); }
      put(M.blech, new THREE.TorusGeometry(1.2, .85, 10, 8, Math.PI / 2), x - 1.2, y, 4, Math.PI / 2, 0, 0); slab(M.schwarz, 1.1, 1.1, .2, x - 1.2, y, 5.2); }
    await tick();

    // ------------------------------------------------ gallery on the left with a steel stair and railings; under the roof everything that hangs
    T.galerie(K); await tick();
    T.decke(K); await tick();

    // ------------------------------------------------ the bar on the right; the rim and floor; the corner under the gallery
    const BX = 21.3;
    T.bar(K); await tick();
    await T.boden(K); await tick();
    await T.ecke(K); await tick();
    T.empore(K); await tick();
    T.fertig(K); await tick();
    const city = T.stadt(root);
    await tick();

    // ------------------------------------------------ crowd barriers in front of the stage, flight cases
    T.gitter(K); await tick();
    const kisten = gruppe(); eigen(kisten, () => T.kisten(K, false));
    T.kisten(K, true);
    // delivered gear (unit height, +Z front): two wedges on the stage facing the booth, hazers and cable ramps in the pit
    // between stage and barriers, two cable reels behind the stage
    const pit = (a, r, h, ry = a) => ({ x: Math.sin(a) * r, y: 0, z: Math.cos(a) * r, h, ry });
    T.modell(root, 'monitor', [-.5, .5].map(a => { const x = Math.sin(a) * 8, z = Math.cos(a) * 8; return { x, y: .8, z, h: .9, ry: Math.atan2(-x, 1 - z) }; }), 8000, null);
    T.modell(root, 'fogmachine', [pit(-.26, 11.4, .8), pit(.26, 11.4, .8)], 8000, null);
    T.modell(root, 'cableramp', [pit(-.78, 11.5, .25), pit(.78, 11.5, .25)], 8000, null);
    T.modell(root, 'cablereel', [{ x: -3.6, y: 0, z: -15.8, h: .95, ry: .6 }, { x: 7.2, y: 0, z: -15.6, h: .95, ry: -.4 }], 8000, null);
    await tick();

    // ------------------------------------------------ the way out: the signs sit above their doors
    {
      const ex = canvas(128, 64, g => { g.fillStyle = '#0a9e52'; g.fillRect(0, 0, 128, 64); g.fillStyle = g.strokeStyle = '#eafff2'; g.fillRect(84, 8, 34, 48); g.fillStyle = '#0a9e52'; g.fillRect(90, 14, 22, 42);
        g.fillStyle = '#eafff2'; g.beginPath(); g.arc(54, 14, 6, 0, TAU); g.fill(); g.lineWidth = 7; g.lineCap = 'round'; for (const l of [[52, 24, 46, 40], [46, 40, 58, 46, 56, 58], [46, 40, 36, 52, 22, 52], [52, 26, 66, 34, 76, 30], [52, 26, 40, 28, 34, 36]]) { g.beginPath(); g.moveTo(l[0], l[1]); for (let k = 2; k < l.length; k += 2) g.lineTo(l[k], l[k + 1]); g.stroke(); } });
      const exm = basic({ map: tex(ex) }); put(exm, new THREE.PlaneGeometry(2, 1), 10.6, 5.15, -22.76); slab(M.schwarz, 2.2, 1.15, .16, 10.6, 5.15, -22.86);
      put(exm, new THREE.PlaneGeometry(1.8, .9), -18, 5.25, -17.39); }
    await tick();

    // ------------------------------------------------ the second truss: hoisted tight under the first, comes down at stufe 2
    const lift = new THREE.Group(); root.add(lift);
    eigen(lift, () => { truss(M.stahl, 30, 0, 0, 1); for (const x of [-13, -4.5, 4.5, 13]) { chain(M.zink, x, .6, 6, 0); slab(M.schwarz, .5, .5, .5, x, .75, 0); } });
    lift.position.set(0, 21, 2.6);

    // ------------------------------------------------ the LED rods: one instanced mesh, brightness set from here every frame
    const rods = [];                                                                       // kind 0 pillars and trusses, 1 the lowered truss, 2 the tubes of stufe 3
    const R = (kind, x, y, z, w, h, d) => rods.push({ kind, x, y, z, w, h, d, b: 0 });
    for (const s of [-1, 1]) { for (const z of [-11, 4]) R(0, s * 23.6, 11.5, z + 1.25, .22, 17, .16); R(0, s * 14.3, 8, -16.95, .22, 12, .16); R(0, s * 21.7, 8.5, -16.95, .22, 13, .16); R(0, s * 14.2 * 1 , 5.5, -23.95, .18, 8, .14); }
    for (let i = 0; i < 10; i++) R(0, -20.25 + i * 4.5, 21.65, 4.75, 3.6, .2, .14);
    for (let i = 0; i < 8; i++) R(0, -19.25 + i * 5.5, 21.65, -10.25, 3.8, .2, .14);
    for (let i = 0; i < 7; i++) R(1, -12.6 + i * 4.2, -.75, .55, 3.3, .22, .14);
    for (let i = 0; i < 12; i++) R(2, -11 + i * 2, 7.1, -23.4, .2, 1, .2);
    rods.filter(r => r.kind === 0 && r.h < 1).forEach((r, i) => { r.nr = i < 10 ? i : i - 10; });                  // ceiling lines count along x
    rods.filter(r => r.kind === 0 && r.h >= 1 && r.z < -16).sort((a, b) => a.x - b.x).forEach((r, i) => { r.nr = i; });   // and so do the ones at the back wall
    const ledMat = basic({ color: 0xffffff }); T.diffusor(ledMat);
    const led = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ledMat, rods.length), col = C(0);
    led.frustumCulled = false; root.add(led);
    rods.forEach((r, i) => { led.setMatrixAt(i, mat4(r.x, r.y, r.z, 0, 0, 0, r.w, r.h, r.d)); led.setColorAt(i, col.setRGB(0, 0, 0)); });
    root.add(T.halo(led));
    T.staebe(K, rods); flush(root);
    eigen(lift, () => { for (const [m, w, h, d, x, y, z] of liftParts) slab(m, w, h, d, x, y, z); });
    await tick();
    const mirrored = rods.filter(r => r.kind === 0 && r.h > 2);                            // the upright ones show in the wet floor

    // ------------------------------------------------ the floor: dark wet concrete, puddles that mirror the rods; it flows in from the rim
    const NM = mirrored.length; FU.uRod.value = mirrored.map(r => new THREE.Vector4(r.x, r.z, r.y - r.h / 2, r.y + r.h / 2)); FU.uLi.value = mirrored.map(() => C(0)); for (const m of washed) m.needsUpdate = true;
    { const wet = canvas(512, 512, (g, w) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, w); for (let i = 0; i < 70; i++) { const x = rnd(0, w), y = rnd(0, w), r = rnd(8, 52); for (let k = 0; k < 5; k++) blot(g, x + rnd(-r, r), y + rnd(-r, r), r * rnd(.4, 1), 'rgba(0,0,0,.8)'); } });
      const c2 = canvas(512, 512, (g, w) => { g.fillStyle = '#4a4844'; g.fillRect(0, 0, w, w); for (let i = 0; i < 160; i++) blot(g, rnd(0, w), rnd(0, w), rnd(10, 60), ['rgba(12,11,10,.4)', 'rgba(130,124,114,.18)', 'rgba(50,40,30,.3)'][i % 3]);
        for (let i = 0; i < 4200; i++) { g.fillStyle = i % 3 ? 'rgba(8,8,8,.6)' : 'rgba(180,175,165,.35)'; g.fillRect(rnd(0, w), rnd(0, w), rnd(1, 2.4), rnd(1, 2.4)); }
        g.strokeStyle = 'rgba(8,8,8,.8)'; g.lineWidth = 2; for (const p of [2, 256]) { g.strokeRect(p, -4, 0, 520); g.strokeRect(-4, p, 520, 0); }
        for (let i = 0; i < 6; i++) { let x = rnd(0, w), y = rnd(0, w); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) g.lineTo(x += rnd(-18, 18), y += rnd(2, 18)); g.stroke(); } });
      await tick();
      const map = tex(c2); map.repeat.set(5, 5); const nm = tex(normalFrom(c2, 1.4), false); nm.repeat.set(5, 5); FU.uWet = { value: tex(wet, false) };
      const fm = std({ map, normalMap: nm, roughness: .72, metalness: .05, color: 0x8c8a88 });
      fm.onBeforeCompile = sh => { Object.assign(sh.uniforms, FU);
        sh.vertexShader = 'varying vec3 vG, vCam;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vG = vec3(position.x, 0., -position.y); vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; vCam = vec3(vCam.x, vCam.z, -vCam.y);`);
        sh.fragmentShader = `uniform float uR; uniform vec4 uRod[${NM}]; uniform vec3 uLi[${NM}]; uniform vec3 uSky, uPool, uAmb, uBall, uSpec; uniform float uSpin, uRing; uniform sampler2D uWet; varying vec3 vG, vCam;\nfloat gWet, gRing = 0.;\n${dots}\n` + sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
            float rr = length(vG.xz); if (rr < 29.85 * (1. - uR) - .01) discard;
            gWet = 1. - smoothstep(.25, .75, texture2D(uWet, vG.xz / 34. + .5).r);
            diffuseColor.rgb *= 1. - gWet * .62;
            { vec2 c = floor(vG.xz / 4.4), o = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); float d = length(vG.xz - (c + .25 + .5 * o) * 4.4), u = fract(uRing * .5 + o.x);
              gRing = gWet * exp(-pow((d - u * 1.5) * 11., 2.)) * (1. - u) * (1. - u); }`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .07, gWet);')
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            { vec3 v = normalize(vG - vCam), r = vec3(v.x, -v.y, v.z);
              r.xz += (texture2D(uWet, vG.xz / 3.1).r - .5) * .025;
              float hl = max(dot(r.xz, r.xz), 1e-4), fr = .25 + .75 * pow(1. - clamp(-v.y, 0., 1.), 3.), soft = mix(1.1, .28, gWet);
              vec3 acc = vec3(0.), spill = vec3(0.);
              for (int i = 0; i < ${NM}; i++) { vec2 d = uRod[i].xy - vG.xz; spill += uLi[i] / (1. + dot(d, d) * .35) * step(uRod[i].z, 7.); float t = dot(d, r.xz) / hl; if (t <= 0.) continue;
                float off = length(d - r.xz * t), y = r.y * t;
                acc += uLi[i] * exp(-off * off / (soft * soft)) * smoothstep(uRod[i].z - 1.5, uRod[i].z + .5, y) * smoothstep(uRod[i].w + 1.5, uRod[i].w - .5, y); }
              totalEmissiveRadiance += acc * fr * (.12 + gWet * .75) + spill * diffuseColor.rgb * .8 + kugel(vec3(vG.x, .05, vG.z)) * .35 + uAmb * gRing * .16;
              totalEmissiveRadiance += diffuseColor.rgb * uAmb * .9;
              totalEmissiveRadiance += uSky * gWet * pow(1. - clamp(-v.y, 0., 1.), 4.);
              totalEmissiveRadiance += uPool * exp(-dot(vG.xz - vec2(0., -9.), vG.xz - vec2(0., -9.)) / 130.) * (.3 + gWet);
            }`)
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
            reflectedLight.directSpecular *= uSpec; reflectedLight.indirectSpecular *= uSpec;                 // the moon and the sky glinted cold white in the puddles`); };
      const floor = new THREE.Mesh(new THREE.CircleGeometry(29.85, 96), fm); floor.rotation.x = -Math.PI / 2; floor.position.y = .052; floor.receiveShadow = true; floor.name = 'clubboden'; island.add(floor);
      floor.visible = false; M.floor = floor; }
    await tick();

    // ------------------------------------------------ moving heads and their cones (0..7), two soft beams of backlight from behind (8, 9)
    const hp = T.headParts(), nH = T.HEADS.length;
    const headMat = std({ color: 0x1a1c22, metalness: .55, roughness: .4 }); wash(headMat, .5);
    const yoke = new THREE.InstancedMesh(hp.yoke, headMat, nH), kopf = new THREE.InstancedMesh(hp.head, headMat, nH), lens = new THREE.InstancedMesh(hp.lens, basic({ color: 0xffffff, side: THREE.DoubleSide }), nH);
    const heads = gruppe(); heads.add(yoke, kopf, lens); lens.instanceMatrix = kopf.instanceMatrix;
    for (const m of [yoke, kopf, lens]) m.frustumCulled = false;
    for (let i = 0; i < nH; i++) lens.setColorAt(i, C(0));
    let glbHeads = null; T.modell(root, 'movinghead', T.HEADS.map(h => ({ x: h.x, y: h.y + 1.15, z: h.z, h: 1.9, flip: true })), 60000, null, (list, set) => { glbHeads = set; yoke.visible = kopf.visible = lens.visible = false; });
    const cones = T.kegel(nH + 2); root.add(cones);
    // the mirror ball
    const spiegel = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 3), std({ color: 0xaab2bc, metalness: 1, roughness: .16, flatShading: true })); spiegel.position.copy(T.BALL); root.add(spiegel);
    T.modell(root, 'discoball', [{ x: T.BALL.x, y: T.BALL.y - 1.15, z: T.BALL.z, h: 2.3 }], 30000, spiegel);
    await tick();

    // ------------------------------------------------ the crowd (17b-publikum): little groups with gaps, a dense row at the barriers, a few on their way to the bar
    // what stands in the room: nobody inside it (cases, pillars, portal legs, gallery posts, the stair, the bar, the parapet, the dancers' podests)
    const boxes = [[-23.6, -11, 1.5, 1.5], [23.6, -11, 1.5, 1.5], [-23.6, 4, 1.5, 1.5], [23.6, 4, 1.5, 1.5], [-14.3, -18, 1.1, 1], [14.3, -18, 1.1, 1], [-21.7, -18, 1.1, 1], [21.7, -18, 1.1, 1],
      [-21.1, -13.5, .3, .3], [-21.1, -8, .3, .3], [-21.1, -2.5, .3, .3], [-21.1, 3, .3, .3], [-23.4, 8, 1.6, 5], [22.9, -3, 2.7, 5.6], [0, -23.5, 12.4, .8],
      ...[-7, -4.9, -2.6, -.4, 1.5].map(z => [19.55, z, .5, .5])];   // the bar stools (16l-club-raum)
    const hit = (x, z, pad = .6) => boxes.some(([bx, bz, w, d]) => Math.abs(x - bx) < w + pad && Math.abs(z - bz) < d + pad)
      || CLUBTEILE.KISTEN.some(([kx, , kz, w, , d]) => Math.hypot(x - kx, z - kz) < Math.hypot(w, d) / 2 + pad) || Math.hypot(Math.abs(x) - 15, z - 5) < 4 + pad || Math.hypot(Math.abs(x) - 11.5, z - 3) < 3.2 + pad;
    // Few guests, each good enough for a close shot, set in small groups with free floor between them (?gaeste, see 17b). gast = model of 17h,
    // farbe = its colour variant: no two of a kind in one group. stufe 2 = walks in after the drop, menge 1 = only from ?gaeste=normal.
    const spots = [], free = (x, z, d) => spots.every(p => p.y > 1 || (p.x - x) ** 2 + (p.z - z) ** 2 > d * d);
    const toDJ = (x, z) => Math.atan2(-x, 1 - z) + rnd(-.22, .22);
    // the way in: from the nearest entrance at the rim whose straight line crosses no set piece and neither hero's ring
    const clear = (x, z, bx, bz) => Array.from({ length: 41 }, (_, i) => [x + (bx - x) * i / 40, z + (bz - z) * i / 40]).every(([px, pz]) => Math.hypot(px, pz) > 12.8 && Math.hypot(px, pz - 16.6) > 3.3 && Math.hypot(px - 3.7, pz - 16.4) > 2.8 && !hit(px, pz, .4));
    const TUEREN = [[-23, 15], [23, 14], [-19, 20], [19, 20], [-12, 25], [12, 25], [-24, 9], [18, 9], [-5, 27], [7, 27]];
    const eingang = (x, z) => { const t = TUEREN.filter(([a, b]) => clear(x, z, a, b)).sort((u, v) => Math.hypot(u[0] - x, u[1] - z) - Math.hypot(v[0] - x, v[1] - z))[0]; return t && { x: t[0], z: t[1] }; };
    const clique = (g, opt, liste) => { const cx = liste.reduce((a, q) => a + q[0], 0) / liste.length, cz = liste.reduce((a, q) => a + q[1], 0) / liste.length;
      liste.forEach(([x, z, gast, farbe = 0], i) => spots.push({ x, y: 0, z, h: rnd(.95, 1.05), ry: i % 3 === 2 ? Math.atan2(cx - x, cz - z) : toDJ(x, z), up: 0, g, gast, farbe, von: eingang(x, z), ...opt })); };
    // 8 from the start: a loose half ring round the heroine, a trio on the left, two at the bar
    clique('vorne', {}, [[-4.4, 16, 0], [6.9, 17.6, 2], [7.5, 14.7, 3]]);
    clique('seite', {}, [[-10.6, 15.6, 2, 1], [-12.1, 17.3, 3, 1], [-9.9, 18, 0, 2]]);
    const theke = (z, ry, opt) => spots.push({ x: 18.75, y: 0, z, h: rnd(.95, 1.04), ry, up: 0, g: 'theke', gast: 0, bar: 1, von: { x: 18, z: 9 }, ...opt });
    theke(-3.75, .5 * Math.PI - .5); theke(-1.5, .5 * Math.PI + .7);
    // 10 more after the drop (which model and colour each one wears, 17h shares out: no two alike side by side)
    const spaet = { stufe: 2 };
    theke(1.9, .5 * Math.PI - .3, spaet);
    clique('vorne', spaet, [[-5.9, 19.1, 1], [-3.2, 13.5, 3]]);
    clique('rechts', spaet, [[10.6, 16.2, 1, 2]]);
    clique('hinten-links', spaet, [[-16.2, 18.6, 0], [-17.5, 16.8, 2], [-15.4, 16.4, 3]]);
    clique('mitte-rechts', spaet, [[9.1, 11.9, 0]]);
    for (const [z, gast] of [[-8.4, 2], [.6, 3]]) spots.push({ x: -21.9, y: 8.34, z, h: rnd(.95, 1.04), ry: Math.PI / 2 + rnd(-.4, .4), up: 1, g: 'galerie', gast, stufe: 2, von: { x: -21.6, z: -12.6 } });
    // ?gaeste=normal: a few more; voll: also built figures, far back only
    clique('mehr', { menge: 1 }, [[-8.2, 21.4, 3, 2], [-9.8, 22.4, 1, 2], [6.4, 22.4, 0, 2], [8, 23.2, 2, 1]]);
    clique('mehr-spaet', { menge: 1, stufe: 2 }, [[-14, 22, 4, 0], [-15.8, 21.4, 0, 1], [13.8, 21.8, 1, 1], [15.4, 20.8, 3, 2]]);
    for (let tries = 0, n = 0; n < 60 && tries < 4000; tries++) { const a = rnd(-2.2, 2.2), r = rnd(24, 27.6), x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (!hit(x, z, .7) && !(x < -19) && !(x > 19) && free(x, z, 1.3)) { push(x, z); n++; } }
    function push(x, z) { spots.push({ x, y: 0, z, h: rnd(.9, 1.06), ry: toDJ(x, z), up: 0, menge: 2, hinten: 1, von: eingang(x, z) }); }
    await PUBLIKUM.vorbau(tick);
    const PL = { set: 'club', kuratiert: true, licht: { value: C(0) }, rim: { value: C(0) }, amb: FU.uAmb, frei: (x, z) => Math.hypot(x, z) > 13 && !hit(x, z, .5) }, crowd = PUBLIKUM.auf(root, spots, PL);
    await tick();

    // ------------------------------------------------ haze between the pillars, lit in the chapter's colour: still sheets with soft edges
    const HU = { uCol: { value: C(0) }, uT: { value: 0 } };
    { const hm = new THREE.ShaderMaterial({ uniforms: HU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform vec3 uCol; uniform float uT; varying vec2 vUv; varying vec3 vW;
          void main(){ float a = smoothstep(0., .3, vUv.x) * smoothstep(1., .7, vUv.x) * smoothstep(0., .12, vUv.y) * pow(1. - vUv.y, 1.4);
            a *= .8 + .2 * sin(vUv.x * 17. + uT * .11 + sin(vUv.y * 7. - uT * .07) * 2.);
            gl_FragColor = vec4(uCol * a * 1.6 * smoothstep(2., 10., distance(cameraPosition, vW)), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }` });
      const sheet = (w, h, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), hm); m.name = 'dunst'; m.position.set(x, h / 2, z); m.rotation.y = ry; m.renderOrder = 2; root.add(m); };
      sheet(50, 20, 0, -21.5, 0); sheet(38, 12, 0, -14, 0); for (const s of [-1, 1]) sheet(24, 17, s * 22.6, -5, Math.PI / 2); }
    // the light veins and the hanging vines under the island: looked up once, when the set has mostly grown
    let under = null;
    const findUnder = () => { const bb = new THREE.Box3(), out = []; island.updateWorldMatrix(true, true);
      island.traverse(o => { if (o.isMesh && (o.material === island.userData.veinMat || o.material?.uniforms?.uI)) out.push(o);
        else if (o.isLine && !o.material.vertexColors) { bb.setFromObject(o); if (bb.min.y < -6 && bb.max.y < .6) out.push(o); } });
      return out; };

    // ================================================================ one show, on the clock of the stream
    const colA = C(0), colB = C(0), dim = C(0), goal = C(0), hsl = {}; let first = true;
    const tone = c => { const h = c.getHSL(hsl).h; return h < .2 ? .04 : h < .42 ? .075 : h < .72 ? .64 : h < .96 ? .87 : .99; };
    let groove = 1, brk = 0, build = 0, open = 0, sStufe = 0, tubes = 0;
    update = (t, dt, k, stufe) => {
      const st = FORCE || stufe, art = Q.get('art') || STREAM.art || 'lauf',   // ?art=break for test pictures (the sim never makes a break)
            beat = STREAM.beat(), half = STREAM.bpm > 150 ? 2 : 1, toDrop = STREAM.toDrop();
      const since = (beat - dropBeat) / 4;                                                  // bars since the drop
      const isDrop = art === 'lauf' && since >= 0 && since < 8;
      brk = damp(brk, art === 'break' ? 1 : 0, 2.2, dt); build = damp(build, art === 'aufbau' ? 1 : 0, 2.6, dt);
      open = damp(open, isDrop ? 1 - smooth(since, 6, 8) : 0, 3.2, dt); groove = clamp(1 - brk - build - open, 0, 1);
      const fill = clamp(1 - (toDrop - .25) / 8, 0, 1);                                     // 16-stream calls the last eight bars before the drop 'aufbau'
      const ha = tone(UMBAU.farben.a); let hb = tone(UMBAU.farben.b); if (hb === ha) hb = ha < .5 ? .64 : .05;
      const fade = first ? 1 : 1 - Math.exp(-dt * .5); first = false;
      colA.lerp(goal.setHSL(ha, 1, ha < .5 ? .5 : .56), fade); colB.lerp(goal.setHSL(hb, .95, .55), fade);
      sStufe = damp(sStufe, st >= 2 ? 1 : 0, .45, dt); tubes = damp(tubes, st >= 3 ? 1 : 0, .5, dt);
      lift.position.y = 20.9 - 4 * smooth(sStufe, 0, 1);

      // the run: one step a quarter (a half note at DnB tempo, so it lands on 1 and 3), gliding across the room
      const q = beat / half, qs = Math.floor(q) + smooth(q - Math.floor(q), .35, 1), head = -27 + (qs % 10) * 6;
      for (let i = 0; i < rods.length; i++) {
        const r = rods[i], u = (r.x + 24) / 48;
        const run = Math.exp(-((r.x - head) ** 2) / 22), filled = smooth(fill * 1.15 - u, 0, .15);
        let a = groove * (.3 + .6 * run) + build * (.14 + filled * (.3 + .45 * fill)) + open * .72 + brk * .11;
        const mixB = groove * run * run * .5;
        if (r.kind === 1) a *= smooth(sStufe, .15, .9);
        if (r.kind === 2) { a *= tubes; const h = .2 + 5 * smooth(tubes, 0, 1); led.setMatrixAt(i, mat4(r.x, 7.1 + h / 2, r.z, 0, 0, 0, r.w, h, r.d)); }
        if (r.kind === 1) led.setMatrixAt(i, mat4(r.x, lift.position.y + r.y, lift.position.z + r.z, 0, 0, 0, r.w, r.h, r.d));
        // the music graph plays single groups of lines: pillars, ceiling keys, the back wall, the lowered truss
        a += (r.kind === 1 ? GV.truss : r.kind === 2 ? DECKE[i % 8] : r.h < 1 ? DECKE[r.nr % 8] : r.z < -16 ? WAND[r.nr] : GV.pfeiler) * .6 * (1 - brk) * (r.kind === 1 ? smooth(sStufe, .15, .9) : r.kind === 2 ? tubes : 1);
        r.b = damp(r.b, a, 16, dt);
        col.copy(colA).lerp(colB, mixB).multiplyScalar(r.b * 1.7); dim.setRGB(.012, .013, .016); led.setColorAt(i, col.add(dim));
      }
      led.instanceMatrix.needsUpdate = led.instanceColor.needsUpdate = true;
      for (let i = 0; i < NM; i++) FU.uLi.value[i].copy(colA).multiplyScalar(mirrored[i].b * k * 1.1);
      FU.uR.value = Math.min(1, k * 1.5); M.floor.visible = k > .001;
      FU.uSky.value.setRGB(.06, .036, .045); FU.uAmb.value.copy(colA).multiplyScalar(.16 + open * .1).add(dim.setRGB(.44, .31, .22)).multiplyScalar(k * (1 - brk * .5));
      HU.uCol.value.copy(colA).multiplyScalar((.085 + open * .04 - brk * .04) * k); HU.uT.value = t;
      if (!under && k > .5) under = findUnder();
      if (under) for (const o of under) o.visible = k < .5; FU.uPool.value.copy(colA).multiplyScalar((brk * .09 + open * .06) * k);

      // moving heads: one slow figure for all, mirrored left and right; the cones follow their lenses
      const slow = beat / (16 * half), sway = Math.sin(slow * Math.PI), nod = Math.cos(slow * Math.PI * .5);
      for (let i = 0; i < nH; i++) {
        const h = T.HEADS[i], side = Math.sign(h.x), tx = h.x * (.55 + .25 * open) + side * sway * 5, tz = h.front ? -5 + nod * 6 : -1 + nod * 5;
        const dx = tx - h.x, dz = tz - h.z, pan = Math.atan2(dx, dz), tilt = Math.atan2(Math.hypot(dx, dz), h.y);
        QT.setFromEuler(EU.set(0, pan, 0)); yoke.setMatrixAt(i, M4.compose(S.set(h.x, h.y, h.z), QT, P.set(1, 1, 1)));
        QT.setFromEuler(EU.set(-tilt, pan, 0, 'YXZ')); kopf.setMatrixAt(i, M4.compose(S.set(h.x, h.y, h.z), QT, P.set(1, 1, 1))); EU.order = 'XYZ';
        glbHeads?.(i, pan);
        const d = P.set(0, -1, 0).applyQuaternion(QT), len = (h.y - .1) / Math.max(.35, -d.y), ox = h.x + d.x * .65, oy = h.y + d.y * .65, oz = h.z + d.z * .65;
        const a = open * .3 + groove * .045 + build * .1 * fill, w = a * k > .006 ? 2.4 : 0;            // a dark cone must not cost fill rate
        cones.setMatrixAt(i, M4.compose(S.set(ox, oy, oz), QT, P.set(w, w ? len : 0, w)));
        cones.setColorAt(i, col.copy(i % 2 ? colB : colA).multiplyScalar(a * k));
        lens.setColorAt(i, col.copy(i % 2 ? colB : colA).multiplyScalar(.12 + a * 3.2 * k));
      }
      for (let j = 0; j < 2; j++) { const x = j ? 7 : -7, tx = x * 1.7 + Math.sin(slow * Math.PI + j * 3) * 3, d = P.set(tx - x, -15, 32), len = d.length(); d.divideScalar(len); QT.setFromUnitVectors(DOWN, d);
        const w = brk > .03 ? 3.4 : 0; cones.setMatrixAt(nH + j, M4.compose(S.set(x, 15, -20), QT, P.set(w, w ? len : 0, w))); cones.setColorAt(nH + j, col.copy(colA).multiplyScalar(brk * .24 * k)); }
      for (const m of [yoke, kopf, cones]) m.instanceMatrix.needsUpdate = true;
      lens.instanceColor.needsUpdate = cones.instanceColor.needsUpdate = true; cones.userData.uT.value = t;
      cones.visible = k > .02;
      city(t, k); FU.uRing.value = beat / (2 * half);
      const rotor = K.rotor; if (rotor) rotor.rotation.z = -t * .55;
      spiegel.rotation.y = t * .11; FU.uSpin.value = t * .11 / TAU; FU.uBall.value.copy(colA).lerp(goal.setRGB(1, .92, .85), .5).multiplyScalar(brk * .11 * k);
      FU.uSpec.value.copy(colA).multiplyScalar(.3).addScalar(.07);

      // lights and people
      back.color.copy(colA); back.userData.i = 90 + brk * 420 + open * 160 - build * 50; warm.userData.i = 150 * (1 - brk * .55);
      PL.rim.value.copy(colA).lerp(colB, open * .5).multiplyScalar(.5 + open * .25);
      PL.licht.value.copy(colA).multiplyScalar(.6 + open * .35 - brk * .2);
      crowd.update(dt, { beat, art, drop: isDrop, grow: smooth(k, .35, 1), gal: sStufe });
      root.scale.y = Math.max(.001, smooth(k, 0, 1));
    };
    update.floor = M.floor;
    { const prev = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer); const fertig = renderer.compileAsync(root, camera, scene); renderer.setRenderTarget(prev); await fertig; }
  };

  UMBAU.reg('club', { bau,
    update: (t, dt, k, stufe) => { update(t, dt, k, stufe); back.intensity = (back.userData.i || 0) * k; warm.intensity = (warm.userData.i || 0) * k; },
    drop: () => { dropBeat = STREAM.beat(); },
    ende: () => { back.intensity = warm.intensity = 0; if (update.floor) update.floor.visible = false; },
  });
}
