// Cypher Vision · 13-welt-halle (classic script, loaded after the island parts when the page runs with ?welt=halle)
// ---------------------------------------------------------------- World: the machine hall (hypnotic techno, hardgroove, schranz)
// An old factory at night that plays the music. Kick → presses, 16ths → piston row, bar → crankshaft, spectrum → gauges,
// phrase → gantry crane, build → turbine spins up and machines start one by one. Break: everything stops, steam, drips,
// one swinging lamp, moonlight through the roof. Drop: all together plus a gear crown from the roof or molten floor channels.
{
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep, TAU = Math.PI * 2;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-dt * rate));
  const frac = x => x - Math.floor(x);

  // ---- everything the island parts built goes into a hidden attic; only the DJ booth and the robot stay
  const attic = new THREE.Group(); attic.visible = false; scene.add(attic);
  for (const part of Object.values(PART_ADDED)) for (const o of part.scene) if (o !== island && o !== camera && o.parent === scene) attic.add(o);
  for (const o of [...island.children]) if (o !== stage) attic.add(o);
  for (const o of [...stage.children]) if (o !== booth && o !== djSpot && o !== djSpot.target && o !== DJ.model) attic.add(o);
  Object.defineProperty(window, '__skirmish', { get: () => null, set: () => {}, configurable: true });
  Object.defineProperty(window, '__game3d', { get: () => false, set: () => {}, configurable: true });
  mediaAuto = false; modeLock = true; PROG.phase = 'hold';

  const hall = new THREE.Group(); scene.add(hall);
  scene.fog = new THREE.FogExp2(0x0a1116, .0032);
  scene.background = C(0x05080b);
  scene.environmentIntensity = .28;

  // ---------------------------------------------------------------- textures (own procedural ones, files replace them)
  const canvasTex = (size, draw) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const speckle = (g, s, n, cols, r0, r1) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(rnd(0, s), rnd(0, s), rnd(r0, r1), 0, TAU); g.fill(); } };
  const concreteTex = canvasTex(1024, (g, s) => {
    g.fillStyle = '#7b7872'; g.fillRect(0, 0, s, s);
    speckle(g, s, 140, ['rgba(40,38,34,.10)', 'rgba(150,145,135,.10)', 'rgba(70,55,40,.10)'], 20, 120);
    speckle(g, s, 9000, ['rgba(30,30,30,.3)', 'rgba(200,195,185,.22)'], .5, 2.5);
    g.strokeStyle = 'rgba(25,22,20,.55)'; g.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) { let x = rnd(0, s), y = rnd(0, s); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 12; k++) { x += rnd(-30, 30); y += rnd(-10, 40); g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(20,20,20,.6)'; g.fillRect(0, 0, s, 5); g.fillRect(0, 0, 5, s);
  });
  const steelTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#8b9093'; g.fillRect(0, 0, s, s);
    speckle(g, s, 90, ['rgba(120,62,25,.28)', 'rgba(60,30,15,.25)', 'rgba(40,45,50,.22)', 'rgba(190,200,205,.14)'], 8, 55);
    speckle(g, s, 2500, ['rgba(140,70,25,.55)', 'rgba(30,25,20,.4)'], .5, 2.4);
    for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(215,220,225,.12)'; g.beginPath(); const x = rnd(0, s), y = rnd(0, s); g.moveTo(x, y); g.lineTo(x + rnd(-60, 60), y + rnd(-6, 6)); g.stroke(); }
    g.fillStyle = 'rgba(25,22,20,.7)'; g.fillRect(0, 0, s, 4); g.fillRect(0, 0, 4, s);
    for (let i = 20; i < s; i += 60) for (const [x, y] of [[i, 18], [18, i]]) {
      g.fillStyle = 'rgba(30,20,12,.8)'; g.beginPath(); g.arc(x + 2, y + 2, 7, 0, TAU); g.fill();
      g.fillStyle = '#a3a6a6'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill();
    }
  });
  const brickTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#2a2422'; g.fillRect(0, 0, s, s);
    for (let row = 0; row < 16; row++) for (let i = -1; i < 8; i++) {
      const k = rnd(.7, 1.15);
      g.fillStyle = `rgb(${112 * k | 0},${66 * k | 0},${50 * k | 0})`;
      g.fillRect(i * 64 + (row % 2) * 32 + 2, row * 32 + 2, 60, 28);
    }
    speckle(g, s, 60, ['rgba(15,15,18,.3)', 'rgba(120,130,120,.12)'], 15, 70);
  });

  // ---------------------------------------------------------------- materials
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    steel: std({ map: steelTex, color: 0x8d979c, metalness: .72, roughness: .46 }),
    dark: std({ map: steelTex, color: 0x3c444b, metalness: .65, roughness: .55 }),
    rust: std({ map: steelTex, color: 0xa8603a, metalness: .45, roughness: .7 }),
    paint: std({ map: steelTex, color: 0x4f8580, metalness: .35, roughness: .55 }),       // old teal machine paint
    ochre: std({ map: steelTex, color: 0xd59a2c, metalness: .35, roughness: .55 }),
    chrome: std({ color: 0xc9d2d8, metalness: .95, roughness: .2 }),
    brass: std({ color: 0xb58a45, metalness: .9, roughness: .34 }),
    brick: std({ map: brickTex, color: 0x8b8684, roughness: .95 }),
    concrete: std({ map: concreteTex, color: 0x77777a, roughness: .85 }),
    black: std({ color: 0x0b0c0e, roughness: .9 }),
  };
  const loader = new THREE.TextureLoader();
  const fileTex = (file, use) => loader.load('media/' + file, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; use(t); }, undefined, () => {});

  // ---------------------------------------------------------------- merge static geometry per material (few draw calls)
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = V(), tmpS = V();
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), tmpS.set(sx, sy, sz));
  class Kit {
    constructor() { this.b = new Map(); }
    add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(mat4(x, y, z, rx, ry, rz));
      if (!this.b.has(mat)) this.b.set(mat, []);
      this.b.get(mat).push(g); return this;
    }
    box(mat, w, h, d, x, y, z, rx, ry, rz) { return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
    cyl(mat, r0, r1, h, x, y, z, rx, ry, rz, seg = 16) { return this.add(mat, new THREE.CylinderGeometry(r0, r1, h, seg), x, y, z, rx, ry, rz); }
    // a beam between two points
    beam(mat, a, b, t) {
      const d = b.clone().sub(a), g = new THREE.BoxGeometry(t, d.length(), t);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
      return this.add(mat, g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    }
    static merge(list) {   // uv from the position (box projection), so every surface has the same texel size
      let n = 0; for (const g of list) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      let o = 0;
      for (const g of list) {
        const p = g.attributes.position, q = g.attributes.normal;
        for (let i = 0; i < p.count; i++, o++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(q.getX(i)), ay = Math.abs(q.getY(i)), az = Math.abs(q.getZ(i));
          pos.set([x, y, z], o * 3); nor.set([q.getX(i), q.getY(i), q.getZ(i)], o * 3);
          uv.set(ax >= ay && ax >= az ? [z / 14, y / 14] : ay >= az ? [x / 14, z / 14] : [x / 14, y / 14], o * 2);
        }
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      return out;
    }
    build(parent = hall) {
      const g = new THREE.Group();
      for (const [mat, list] of this.b) g.add(new THREE.Mesh(Kit.merge(list), mat));
      this.b.clear(); parent.add(g); return g;
    }
    // one instanced mesh per material, for n copies of the same machine
    instanced(n, parent = hall) {
      const out = [];
      for (const [mat, list] of this.b) { const im = new THREE.InstancedMesh(Kit.merge(list), mat, n); im.frustumCulled = false; parent.add(im); out.push(im); }
      this.b.clear(); return out;
    }
  }
  const put = (ims, i, x, y, z, rx, ry, rz, sx, sy, sz) => { mat4(x, y, z, rx, ry, rz, sx, sy, sz); for (const im of ims) im.setMatrixAt(i, tmpM); };
  const dirty = ims => { for (const im of ims) im.instanceMatrix.needsUpdate = true; };
  const gearGeo = (r, teeth, depth, tooth = .1, hole = .72) => {
    const s = new THREE.Shape();
    for (let i = 0; i <= teeth * 4; i++) {
      const a = i / (teeth * 4) * TAU, rr = r * (i % 4 < 2 ? 1 + tooth : 1);
      i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    s.holes.push(new THREE.Path().absarc(0, 0, r * hole, 0, TAU, true));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 40 }); g.translate(0, 0, -depth / 2); return g;
  };

  // ---------------------------------------------------------------- the building: x ±90, z -220…100, eaves 92, ridge 114
  const W = 90, ZB = -220, ZF = 100, EAVE = 92, RIDGE = 114;
  const K = new Kit();
  // side walls: a plinth, piers and a lintel; between them the tall windows
  for (const sx of [-1, 1]) {
    const x = sx * (W + 1), len = ZF - ZB, zc = (ZF + ZB) / 2;
    K.box(M.brick, 2, 34, len, x, 17, zc).box(M.brick, 2, 10, len, x, 87, zc);
    for (let z = ZB; z <= ZF; z += 32) {
      K.box(M.brick, 3, 50, 12, x, 57, z);
      K.box(M.rust, 3.2, EAVE, 3.2, sx * (W - 2), EAVE / 2, z);                                   // steel columns
      K.box(M.dark, 6, 2, 5, sx * (W - 3), 60.5, z);                                              // crane corbels
    }
    for (let z = ZB + 16; z < ZF; z += 32) {
      for (let y = 34; y <= 82; y += 8) K.box(M.dark, .6, .5, 20, sx * W, y, z);
      for (let dz = -10; dz <= 10; dz += 5) K.box(M.dark, .6, 48, .5, sx * W, 58, z + dz);
    }
    K.box(M.rust, 2.4, 3, len, sx * (W - 5), 62, zc);                                             // crane rail
    for (const [y, r, m] of [[9, 1.6, M.paint], [15, .9, M.rust], [27, 2.3, M.dark]]) K.cyl(m, r, r, len, sx * (W - 2.5 - r), y, zc, Math.PI / 2);
    for (let z = ZB + 20; z < ZF; z += 48) K.cyl(M.dark, 2.9, 2.9, 1.2, sx * (W - 4.8), 27, z, Math.PI / 2);
  }
  // back wall with one great window (x ±46, y 40…96)
  K.box(M.brick, 2 * W, 40, 3, 0, 20, ZB).box(M.brick, W - 46, 56, 3, -(W + 46) / 2, 68, ZB).box(M.brick, W - 46, 56, 3, (W + 46) / 2, 68, ZB);
  K.box(M.brick, 2 * W, 20, 3, 0, 106, ZB);
  for (let x = -46; x <= 46; x += 11.5) K.box(M.dark, 1.1, 56, 1.2, x, 68, ZB + 1);
  for (let y = 40; y <= 96; y += 11.2) K.box(M.dark, 92, .9, 1.2, 0, y, ZB + 1);
  K.add(M.dark, new THREE.TorusGeometry(24, .8, 6, 48), 0, 68, ZB + 1.4);
  // roof trusses
  for (let z = ZB + 16; z < ZF; z += 32) {
    K.box(M.dark, 2 * W, 1.6, 1.4, 0, EAVE, z);
    K.beam(M.dark, V(-W, EAVE, z), V(0, RIDGE, z), 1.5).beam(M.dark, V(W, EAVE, z), V(0, RIDGE, z), 1.5);
    for (let i = -5; i <= 5; i++) {
      const x = i * 15, h = RIDGE - Math.abs(x) / W * (RIDGE - EAVE);
      K.box(M.dark, .7, h - EAVE, .7, x, (h + EAVE) / 2, z);
      if (i < 5) K.beam(M.dark, V(x, EAVE, z), V(x + 15, RIDGE - Math.abs(x + 15) / W * (RIDGE - EAVE), z), .6);
    }
  }
  // roof sheets in strips, one is missing above the hole where the moon comes in
  const HOLE = V(10, 108, -28);
  const slope = Math.atan2(RIDGE - EAVE, W);
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) for (let z = ZB; z < ZF; z += 32) {
    const x = sx * (i + .5) * 15;
    if (sx > 0 && i === 0 && z <= HOLE.z && z + 32 > HOLE.z) continue;
    K.box(M.black, 15.6, .6, 32, x, RIDGE - Math.abs(x) / W * (RIDGE - EAVE) + .8, z + 16, 0, 0, -sx * slope);
  }
  K.build();

  // ---------------------------------------------------------------- outside: night sky and weather behind the openings
  const SKY = { uTime: U.uTime, uTop: { value: C(0x04101f) }, uBot: { value: C(0x123c4a) }, uW: { value: new THREE.Vector4(0, 0, .3, 0) }, uMoon: { value: 1 } };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: SKY, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL_NOISE + `
      uniform float uTime, uMoon; uniform vec3 uTop, uBot; uniform vec4 uW; varying vec3 vW;
      void main(){
        vec2 p = vec2(vW.x + vW.z, vW.y);
        float h = clamp((vW.y - 25.) / 80., 0., 1.);
        vec3 c = mix(uBot, uTop, h);
        float cl = fbm(p * vec2(.022, .045) + vec2(uTime * .012, 0.));
        c += mix(uBot, vec3(.12,.15,.2), .5) * smoothstep(.42, .8, cl) * uW.z * 1.4;
        float st = step(.996, hash(floor(p * .9))) * smoothstep(.5, .1, length(fract(p * .9) - .5));
        c += st * (1. - uW.z) * (1. - uW.w) * .8;
        float md = length(vec2(vW.x - 27., vW.y - 80.));
        float back = step(vW.z, -200.);
        c += vec3(.8,.9,1.) * (smoothstep(7.2, 6.6, md) * (.75 + .35 * fbm(p * .3)) + exp(-md * .11) * .22) * back * uMoon * (1. - .7 * uW.w);
        // silhouettes of chimneys and roofs far outside
        float roof = 40. + 16. * step(.55, hash(vec2(floor(p.x / 9.), 3.))) * hash(vec2(floor(p.x / 9.), 7.)) + 30. * step(.93, hash(vec2(floor(p.x / 4.), 11.)));
        float city = smoothstep(roof + .5, roof - .5, vW.y);
        float lit = step(.985, hash(floor(p * .5))) * city;
        c = mix(c, uTop * .35, city * .85) + vec3(1.,.55,.2) * lit * .5;
        // rain streaks and snow
        vec2 rp = vec2(p.x * 1.6 + p.y * .18, p.y * .12 + uTime * 3.2);
        c += vec3(.35,.5,.6) * step(.93, noise(vec2(floor(rp.x), rp.y * 2.))) * smoothstep(.5, .1, abs(fract(rp.x) - .5)) * uW.x * .6;
        vec2 sp = p * .55 + vec2(sin(uTime * .4 + p.y * .1), uTime * .8);
        c += vec3(.7,.8,.9) * step(.9, hash(floor(sp))) * smoothstep(.28, .08, length(fract(sp) - .5)) * uW.y;
        c = mix(c, uBot * 1.5, uW.w * (.55 + .3 * fbm(p * .03 - uTime * .02)));
        gl_FragColor = vec4(c, 1.);
      }`
  });
  {
    const sky = (w, h, x, y, z, ry, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), skyMat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); hall.add(m); };
    for (const sx of [-1, 1]) sky(ZF - ZB, 90, sx * (W + 4), 60, (ZF + ZB) / 2, sx * -Math.PI / 2);
    sky(110, 70, 0, 68, ZB - 3, 0);
    sky(60, 70, HOLE.x, 128, HOLE.z, 0, Math.PI / 2);
  }

  // ---------------------------------------------------------------- light
  const hemi = new THREE.HemisphereLight(0x3d7a8c, 0x2a1a10, .75); hall.add(hemi);
  const moon = new THREE.DirectionalLight(0x8fc4ff, .7); moon.position.set(60, 90, -20); hall.add(moon);
  const point = (col, i, dist, x, y, z, decay = 1.3) => { const l = new THREE.PointLight(col, i, dist, decay); l.position.set(x, y, z); hall.add(l); return l; };
  const lampL = point(0xff9a3c, 300, 130, -34, 40, -20), lampR = point(0xff9a3c, 300, 130, 34, 40, -90);
  const coldL = point(0x3aa8c8, 260, 150, 0, 55, -185);
  const pressL = point(0xff6a20, 0, 80, -28, 12, -72), pressR = point(0xff6a20, 0, 80, 28, 12, -72);
  const newL = point(0xff7a25, 0, 150, 0, 14, -70);
  djSpot.color.set(0xffc890);

  // hanging lamps: enamel shade, warm bulb and a cone of dusty light; one of them swings
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffb055 });
  const coneMat = (col, op) => new THREE.ShaderMaterial({
    uniforms: { uCol: { value: C(col) }, uOp: { value: op }, uTime: U.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV, vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz;
      vec4 mv = viewMatrix*w; vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: GLSL_NOISE + `uniform vec3 uCol; uniform float uOp, uTime; varying vec2 vUv; varying vec3 vN, vV, vW;
      void main(){ float edge = pow(abs(dot(vN, vV)), 2.2);
        float dust = .65 + .55 * fbm(vW.xy * .07 + vec2(uTime * .03, -uTime * .05) + vW.z * .02);
        float a = edge * smoothstep(0., .9, vUv.y) * dust * uOp * smoothstep(8., 40., length(cameraPosition - vW));
        gl_FragColor = vec4(uCol * a, a); }`
  });
  const lampCone = coneMat(0xff9038, .3);
  const coneGeo = (r0, r1, h) => { const g = new THREE.CylinderGeometry(r0, r1, h, 32, 1, true); g.translate(0, -h / 2, 0); return g; };
  const LAMPS = [[-34, -20], [34, -90], [-55, -120], [55, -30], [-20, -150], [22, -160], [-60, -55], [62, -140]];
  {
    const k = new Kit(), shade = new THREE.ConeGeometry(3.4, 2.6, 20, 1, true), bulb = new THREE.SphereGeometry(.9, 12, 8), cone = coneGeo(2.6, 15, 40);
    const bulbs = new Kit(), cones = new Kit();
    for (const [x, z] of LAMPS) {
      k.add(M.paint, shade, x, 41.3, z).cyl(M.black, .12, .12, EAVE - 42, x, (EAVE + 42) / 2, z);
      bulbs.add(bulbMat, bulb, x, 40, z); cones.add(lampCone, cone, x, 40, z);
    }
    k.build(); bulbs.build(); cones.build();
  }
  const swing = new THREE.Group(); swing.position.set(4, 60, -34); hall.add(swing);
  const swingCone = coneMat(0xffa44a, .1);
  const swingBulb = new THREE.MeshBasicMaterial({ color: 0xffc070 });
  {
    const k = new Kit();
    k.cyl(M.black, .12, .12, 34, 0, -17, 0).add(M.paint, new THREE.ConeGeometry(3.2, 2.4, 20, 1, true), 0, -34.5, 0).build(swing);
    const b = new THREE.Mesh(new THREE.SphereGeometry(.85, 12, 8), swingBulb); b.position.y = -35.6; swing.add(b);
    const c = new THREE.Mesh(coneGeo(2.4, 12, 26), swingCone); c.position.y = -35; swing.add(c);
  }
  const swingL = point(0xffa04a, 40, 70, 4, 24, -34);

  // volumetric shafts: from the high windows on the right, and through the hole in the roof
  const shaftMat = coneMat(0x6fb8e8, .1), holeMat = coneMat(0xa8d4ff, .04);
  {
    const k = new Kit();
    const quad = (a, b, c, d) => {   // a, b at the window (top), c, d on the floor
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...b, ...d, ...c], 3));
      g.computeVertexNormals(); return g;
    };
    const meshes = [];
    for (let z = ZB + 48; z < ZF - 40; z += 64) for (let j = 0; j < 3; j++) {
      const y = 80 - j * 13, x = W - 1, fx = 26 - j * 12;
      meshes.push(quad([x, y, z - 9], [x, y - 4, z + 9], [fx, 0, z + 4], [fx - 9, 0, z + 26]));
    }
    for (const g of meshes) {   // uv.y = 1 at the window, 0 on the floor
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0], 2));
      const m = new THREE.Mesh(g, shaftMat); hall.add(m);
    }
  }
  const moonShaft = new THREE.Mesh(coneGeo(6, 17, 108), holeMat); moonShaft.position.set(HOLE.x, HOLE.y, HOLE.z); hall.add(moonShaft);

  // ---------------------------------------------------------------- the floor: wet concrete with puddles, mirror and light pools
  const FL = {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uMap: { value: concreteTex }, uTime: U.uTime,
    uLamp: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uCol: { value: Array.from({ length: 10 }, () => C(0xff9a3c)) },
    uAmb: { value: C(0x14252c) }, uFog: { value: C(0x0a1116) }, uFogD: { value: .0032 },
    uRip: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -100, 0)) },
  };
  const floor = new Reflector(new THREE.PlaneGeometry(2 * W, ZF - ZB), {
    textureWidth: 960, textureHeight: 540, multisample: 2,
    shader: {
      name: 'WetConcrete', uniforms: FL,
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main(){ vUv = textureMatrix * vec4(position,1.); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: GLSL_NOISE + `
        uniform sampler2D tDiffuse, uMap; uniform float uTime, uFogD; uniform vec4 uLamp[10], uRip[12]; uniform vec3 uCol[10], uAmb, uFog;
        varying vec4 vUv; varying vec3 vW;
        void main(){
          vec2 p = vW.xz;
          vec3 base = texture2D(uMap, p / 34.).rgb * (.7 + .5 * fbm(p * .021));
          float wet = smoothstep(.40, .58, fbm(p * .045 + 7.));
          vec3 light = uAmb;
          for (int i = 0; i < 10; i++) { vec2 d = (p - uLamp[i].xy) / uLamp[i].z; light += uCol[i] * uLamp[i].w / (1. + dot(d, d) * dot(d, d)); }
          vec2 rip = vec2(0.);
          for (int i = 0; i < 12; i++) {
            float age = uTime - uRip[i].z; if (age < 0. || age > 2.5) continue;
            vec2 d = p - uRip[i].xy; float r = length(d) + .001;
            rip += d / r * sin((r - age * 5.) * 4.) * exp(-abs(r - age * 5.) * 1.4) * (1. - age / 2.5);
          }
          vec2 wob = (vec2(noise(p * .7), noise(p * .7 + 31.)) - .5) * mix(1.6, .18, wet) + rip * 1.2;
          vec4 uvw = vUv; uvw.xy += wob * .012 * uvw.w;
          float blur = mix(.009, .0012, wet) * uvw.w;
          vec3 r = texture2DProj(tDiffuse, uvw).rgb * .4;
          for (int i = 0; i < 6; i++) { float a = float(i) * 1.047; r += texture2DProj(tDiffuse, uvw + vec4(cos(a), sin(a) * 2.2, 0., 0.) * blur).rgb * .1; }
          vec3 v = normalize(cameraPosition - vW);
          float fr = .22 + .78 * pow(1. - max(v.y, 0.), 3.);
          vec3 c = base * light * mix(1., .45, wet) + r * fr * mix(.28, 1., wet);
          // worn walkway lines
          float line = step(abs(abs(p.x) - 10.5), .45) * step(.35, noise(p * .6));
          c += vec3(.55,.36,.04) * line * light * .8;
          float d = length(cameraPosition - vW);
          c = mix(c, uFog, 1. - exp(-uFogD * uFogD * d * d));
          gl_FragColor = vec4(c, 1.);
        }`
    }
  });
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (ZF + ZB) / 2); hall.add(floor);
  const fu = floor.material.uniforms;
  fileTex('tex_halle_concrete.jpg', t => { fu.uMap.value = t; M.concrete.map = t; });
  fileTex('tex_halle_steel.jpg', t => { for (const k of ['steel', 'dark', 'rust', 'paint', 'ochre']) M[k].map = t; });
  const lampSet = (i, x, z, r, w, col) => { fu.uLamp.value[i].set(x, z, r, w); if (col) fu.uCol.value[i].copy(col); };
  let ripI = 0;
  const ripple = (x, z) => { fu.uRip.value[ripI].set(x, z, U.uTime.value, 1); ripI = (ripI + 1) % 12; };

  // ---------------------------------------------------------------- particles: sparks, dust, steam, motes, drips
  const PX = { value: 1000 };
  const particles = (n, color, additive, soft) => {
    const pos = new Float32Array(n * 3).fill(-999), size = new Float32Array(n), alpha = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    for (const [name, arr, k] of [['position', pos, 3], ['aSize', size, 1], ['aAlpha', alpha, 1]]) g.setAttribute(name, new THREE.BufferAttribute(arr, k).setUsage(THREE.DynamicDrawUsage));
    const col = C(color);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uCol: { value: col }, uPx: PX, uSoft: { value: soft } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute float aSize, aAlpha; uniform float uPx; varying float vA;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vA = aAlpha * smoothstep(2., 14., -mv.z); gl_PointSize = min(420., aSize * uPx / -mv.z); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uSoft; varying float vA;
        void main(){ float a = smoothstep(.5, .5 - uSoft, length(gl_PointCoord - .5)) * vA; if (a < .004) discard; gl_FragColor = vec4(uCol, a); }`
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; hall.add(pts);
    const P = Array.from({ length: n }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, age: 9, life: 1, s: 1, a: 1 }));
    let next = 0;
    return {
      col,
      emit(x, y, z, vx, vy, vz, life, s, a = 1) { const p = P[next]; next = (next + 1) % n; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = life; p.age = 0; p.s = s; p.a = a; },
      step(dt, grav, drag, grow, land) {
        const k = Math.exp(-dt * drag);
        for (let i = 0; i < n; i++) {
          const p = P[i];
          if (p.age >= p.life) { alpha[i] = 0; continue; }
          p.age += dt; p.vy -= grav * dt; p.vx *= k; p.vy *= k; p.vz *= k;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.y < .15 && grav > 0) { if (land) { land(p); p.age = p.life; } else { p.y = .15; p.vy *= -.35; p.vx *= .7; p.vz *= .7; } }
          const q = Math.min(1, p.age / p.life);
          pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
          size[i] = p.s * (1 + grow * q); alpha[i] = p.a * Math.min(1, q * 8) * (1 - q);
        }
        g.attributes.position.needsUpdate = g.attributes.aSize.needsUpdate = g.attributes.aAlpha.needsUpdate = true;
      }
    };
  };
  const sparks = particles(700, 0xff8a1e, true, .25); sparks.col.multiplyScalar(2.2);
  const dust = particles(420, 0x6d5c4a, false, .48);
  const steam = particles(420, 0x8fa6ae, false, .48);
  const drips = particles(60, 0x9fd8ee, true, .3);
  const motes = particles(900, 0xffc88a, true, .4);
  for (let i = 0; i < 900; i++) motes.emit(rnd(-70, 70), rnd(1, 60), rnd(-170, 50), rnd(-.3, .3), rnd(-.1, .3), rnd(-.3, .3), 1e9, rnd(.12, .34), .5);

  // ---------------------------------------------------------------- 1 · presses: six of them, they stamp on the kick
  const PRESS = [];
  for (const sx of [-1, 1]) for (const z of [-30, -74, -118]) PRESS.push({ x: sx * 38, z, sx });
  let rams, billets;
  {
    const bed = new Kit();
    bed.box(M.paint, 14, 6, 17, 0, 3, 0).box(M.dark, 15.5, 1.4, 18.5, 0, .7, 0).box(M.steel, 10, 1.4, 9, 0, 6.7, 0)
       .box(M.paint, 6, 30, 3.4, 0, 21, -7).box(M.paint, 6, 30, 3.4, 0, 21, 7)
       .box(M.paint, 14, 9, 18, 0, 34, 0).box(M.dark, 15, 1.2, 19, 0, 39, 0)
       .cyl(M.rust, 4, 4, 8, 0, 43.5, 0).cyl(M.dark, 4.6, 4.6, 1.2, 0, 47.8, 0).cyl(M.brass, .7, .7, 9, 0, 50, 5.5, .5);
    for (const zz of [-7, 7]) for (const xx of [-3.3, 3.3]) bed.box(M.ochre, .5, 24, .5, xx, 19, zz);
    for (const xx of [-7.1, 7.1]) for (let i = -3; i <= 3; i++) bed.cyl(M.steel, .45, .45, .5, xx, 34, i * 2.5, 0, 0, Math.PI / 2, 8);
    const frames = bed.instanced(6);
    PRESS.forEach((p, i) => put(frames, i, p.x, 0, p.z)); dirty(frames);
    const ram = new Kit();
    ram.box(M.ochre, 9.4, 4.4, 8.4, 0, 2.2, 0).box(M.steel, 8, 1, 7, 0, -.4, 0).box(M.dark, 10, .7, 9, 0, 4.7, 0)
       .cyl(M.chrome, 1.9, 1.9, 20, 0, 14, 0).cyl(M.chrome, .6, .6, 20, -3.6, 14, 0).cyl(M.chrome, .6, .6, 20, 3.6, 14, 0);
    rams = ram.instanced(6);
    billets = new THREE.InstancedMesh(new THREE.BoxGeometry(5.6, .9, 4.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 6);
    PRESS.forEach((p, i) => { put([billets], i, p.x, 7.85, p.z); billets.setColorAt(i, C(0x401000)); });
    billets.frustumCulled = false; hall.add(billets);
  }

  // ---------------------------------------------------------------- 2 · the piston row: sixteen, one per sixteenth
  const PIST = { n: 16, x: i => (i - 7.5) * 4.3, z: -132 };
  let sleeves, rods, caps;
  {
    const base = new Kit();
    base.box(M.dark, 72, 4, 9, 0, 2, PIST.z).box(M.ochre, 72.4, .5, 9.4, 0, 4.1, PIST.z).cyl(M.rust, 1.5, 1.5, 76, 0, 2.5, PIST.z + 5.5, 0, 0, Math.PI / 2);
    for (let i = 0; i < 16; i++) base.cyl(M.paint, 1.8, 1.8, 7, PIST.x(i), 7.5, PIST.z).cyl(M.brass, 2.05, 2.05, .6, PIST.x(i), 11, PIST.z);
    base.build();
    const rod = new Kit(); rod.cyl(M.chrome, .85, .85, 10, 0, -5, 0).cyl(M.steel, 1.6, 1.6, 1.8, 0, .6, 0);
    rods = rod.instanced(16);
    caps = new THREE.InstancedMesh(new THREE.TorusGeometry(1.62, .22, 6, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), 16);
    for (let i = 0; i < 16; i++) caps.setColorAt(i, C(0x200a02));
    caps.frustumCulled = false; hall.add(caps);
  }

  // ---------------------------------------------------------------- 3 · crankshaft with two flywheels: one turn per bar
  const CR = { y: 11, z: -100, throws: 8, x: i => (i - 3.5) * 5.4, r: 3.4 };
  const shaft = new THREE.Group(); shaft.position.set(0, CR.y, CR.z); hall.add(shaft);
  let conrods, cross;
  {
    const k = new Kit();
    k.cyl(M.chrome, .9, .9, 56, 0, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < CR.throws; i++) {
      const a = i * Math.PI / 4, y = Math.cos(a) * CR.r, z = Math.sin(a) * CR.r;
      for (const dx of [-1.3, 1.3]) k.box(M.rust, .8, CR.r + 2.4, 2.4, CR.x(i) + dx, y / 2, z / 2, a);
      k.cyl(M.chrome, .8, .8, 3.4, CR.x(i), y, z, 0, 0, Math.PI / 2);
    }
    for (const sx of [-1, 1]) {
      k.add(M.ochre, gearGeo(8.6, 36, 2.2, .07, .82), sx * 28.6, 0, 0, 0, Math.PI / 2);
      for (let s = 0; s < 3; s++) k.box(M.dark, 1.2, 14.6, 1.3, sx * 28.6, 0, 0, s * Math.PI / 3);
      k.cyl(M.brass, 2, 2, 3.2, sx * 28.6, 0, 0, 0, 0, Math.PI / 2);
    }
    k.build(shaft);
    const base = new Kit();
    for (let i = 0; i <= CR.throws; i++) base.box(M.dark, 1.2, CR.y, 3.6, CR.x(i) - 2.7, CR.y / 2 - .4, CR.z).box(M.brass, 1.5, 2.6, 4, CR.x(i) - 2.7, CR.y, CR.z);
    base.box(M.concrete, 62, 1.6, 12, 0, .8, CR.z).box(M.paint, 48, 3, 5, 0, 26, CR.z);
    for (const sx of [-1, 1]) base.box(M.paint, 2, 26, 2, sx * 25, 13, CR.z - 4.5).box(M.paint, 2, 2, 5, sx * 25, 26, CR.z - 2.5);
    base.build();
    const rod = new Kit(); rod.box(M.steel, .9, 1, 1.1, 0, .5, 0); conrods = rod.instanced(CR.throws);
    const cr = new Kit(); cr.cyl(M.brass, 1.5, 1.5, 3, 0, 0, 0).cyl(M.chrome, .55, .55, 7, 0, 3, 0); cross = cr.instanced(CR.throws);
  }

  // ---------------------------------------------------------------- 4 · two conveyor belts with hot ingots and crates
  const BELT = { x: 17, z0: 46, z1: -88, y: 3.6, gap: 11.2, n: 12 };
  let ingots, crates, rollers;
  const beltTex = canvasTex(128, (g, s) => { g.fillStyle = '#17191b'; g.fillRect(0, 0, s, s); g.fillStyle = '#34383b'; g.fillRect(0, 0, s, 22); g.fillStyle = '#0b0c0d'; g.fillRect(0, 22, s, 8); });
  {
    const len = BELT.z0 - BELT.z1, zc = (BELT.z0 + BELT.z1) / 2;
    beltTex.repeat.set(1, len / 4);
    const mat = std({ map: beltTex, roughness: .6, metalness: .2 });
    const k = new Kit();
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6, len).rotateX(-Math.PI / 2), mat); m.position.set(sx * BELT.x, BELT.y, zc); hall.add(m);
      for (const e of [-3.4, 3.4]) k.box(M.ochre, .5, .9, len, sx * BELT.x + e, BELT.y, zc);
      for (let z = BELT.z1; z <= BELT.z0; z += 11) for (const e of [-3.2, 3.2]) k.box(M.dark, .7, BELT.y, .7, sx * BELT.x + e, BELT.y / 2, z);
      for (const z of [BELT.z0, BELT.z1]) k.box(M.paint, 8, 4.4, 5, sx * BELT.x, 2.2, z + (z === BELT.z0 ? 2.4 : -2.4));
    }
    k.build();
    const rl = new Kit(); rl.cyl(M.chrome, .55, .55, 7.6, 0, 0, 0, 0, 0, Math.PI / 2, 10).box(M.dark, 7.8, .25, .25, 0, 0, 0); rollers = rl.instanced(2 * 16);
    ingots = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 1.5, 4.2), new THREE.MeshBasicMaterial({ color: 0xffffff }), BELT.n);
    for (let i = 0; i < BELT.n; i++) ingots.setColorAt(i, C(0xc04000));
    ingots.frustumCulled = false; hall.add(ingots);
    const cr = new Kit(); cr.box(M.rust, 4, 3, 4, 0, 1.5, 0).box(M.dark, 4.3, .4, 4.3, 0, 3, 0).box(M.dark, 4.3, .4, 4.3, 0, .2, 0); crates = cr.instanced(BELT.n);
  }

  // ---------------------------------------------------------------- 5 · gauge station: eight dials and a tube spectrum
  const GA = V(33, 0, -6);
  const gauges = new THREE.Group(); gauges.position.copy(GA); gauges.rotation.y = -.55; hall.add(gauges);
  let needles;
  {
    const k = new Kit();
    k.box(M.paint, 22, 17, 1.2, 0, 15.5, 0).box(M.ochre, 23, .8, 1.8, 0, 24.4, 0).box(M.ochre, 23, .8, 1.8, 0, 6.8, 0)
     .box(M.dark, 1.2, 7, 1.2, -9, 3.5, 0).box(M.dark, 1.2, 7, 1.2, 9, 3.5, 0).cyl(M.rust, .6, .6, 22, 0, 26, 0, 0, 0, Math.PI / 2);
    const face = canvasTex(256, (g, s) => {
      g.fillStyle = '#d8c9a4'; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
      g.strokeStyle = '#1b1712'; g.lineWidth = 5;
      for (let i = 0; i <= 20; i++) { const a = Math.PI * (.75 + i / 20 * 1.5), r = i % 5 ? 100 : 88; g.beginPath(); g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114); g.stroke(); }
      g.strokeStyle = '#b02a12'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 107, Math.PI * 1.95, Math.PI * 2.25); g.stroke();
      speckle(g, s, 30, ['rgba(110,70,30,.18)'], 4, 26);
    });
    const faceMat = std({ map: face, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: .28, roughness: .5 });
    for (let i = 0; i < 8; i++) {
      const x = (i % 4 - 1.5) * 5.2, y = i < 4 ? 21 : 15.8;
      const m = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), faceMat); m.position.set(x, y, .75); gauges.add(m);
      k.add(M.brass, new THREE.TorusGeometry(2.35, .28, 8, 32), x, y, .75).cyl(M.brass, .3, .3, .5, x, y, 1, Math.PI / 2);
    }
    k.build(gauges);
    needles = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, 1.9, .1).translate(0, .75, 0), new THREE.MeshBasicMaterial({ color: 0x3a0a04 }), 8);
    needles.frustumCulled = false; gauges.add(needles);
    const tubes = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.6), new THREE.ShaderMaterial({
      uniforms: { uAudio: U.uAudio },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D uAudio; varying vec2 vUv;
        void main(){ float x = floor(vUv.x * 32.) / 32., fx = fract(vUv.x * 32.) - .5;
          float f = texture2D(uAudio, vec2(x * x * .6 + x * .1, .25)).r;
          float tube = smoothstep(.36, .26, abs(fx)), on = smoothstep(f + .02, f - .02, vUv.y - .04);
          vec3 c = vec3(.015,.02,.022) + tube * mix(vec3(.03,.05,.06), mix(vec3(1.,.32,.04), vec3(1.,.72,.2), vUv.y) * (1.1 + .5 * (1. - abs(fx) * 3.)), on);
          c += tube * smoothstep(.2, .3, fx) * .08;
          gl_FragColor = vec4(c, 1.); }`
    }));
    tubes.position.set(0, 10.2, .75); gauges.add(tubes);
  }

  // ---------------------------------------------------------------- 6 · the gallery of the robot DJ
  const GAL = V(-29, 13, -4);
  const gallery = new THREE.Group(); gallery.position.copy(GAL); gallery.rotation.y = .5; hall.add(gallery);
  {
    const k = new Kit();
    k.box(M.dark, 20, .8, 13, 0, -.4, 0).box(M.ochre, 20.3, .45, .4, 0, -.4, 6.6);
    for (const x of [-9.3, 9.3]) for (const z of [-5.8, 5.8]) k.box(M.rust, 1.1, GAL.y, 1.1, x, -GAL.y / 2, z);
    for (const x of [-9.3, 9.3]) k.beam(M.rust, V(x, -GAL.y, -5.8), V(x, -1, 5.8), .5).beam(M.rust, V(x, -GAL.y, 5.8), V(x, -1, -5.8), .5);
    const rail = (x0, z0, x1, z1) => {
      for (const y of [2, 3.6]) k.beam(M.ochre, V(x0, y, z0), V(x1, y, z1), .24);
      for (let i = 0; i <= 6; i++) k.box(M.ochre, .24, 3.6, .24, x0 + (x1 - x0) * i / 6, 1.8, z0 + (z1 - z0) * i / 6);
    };
    rail(-10, -6.5, 10, -6.5); rail(-10, -6.5, -10, 6.5); rail(10, -6.5, 10, 2);
    for (let i = 0; i < 12; i++) k.box(M.dark, 3.4, .3, 1.5, 12, -GAL.y * (i + 1) / 13, -5 + i * 1.2);
    k.beam(M.ochre, V(13.8, 3.4, -5.6), V(13.8, -GAL.y + 4, 9), .24);
    k.build(gallery);
  }
  gallery.add(stage); stage.position.set(0, -.6, 0); stage.updateMatrixWorld(true);

  // ---------------------------------------------------------------- 7 · gantry crane: rides through the hall once per phrase
  const crane = new THREE.Group(), load = new THREE.Group(); hall.add(crane);
  {
    const k = new Kit();
    for (const z of [-3, 3]) {
      k.box(M.ochre, 2 * W - 8, 1, 1.4, 0, 68, z).box(M.ochre, 2 * W - 8, 1, 1.4, 0, 63.5, z);
      for (let x = -W + 6; x < W - 10; x += 9) k.beam(M.ochre, V(x, 63.5, z), V(x + 4.5, 68, z), .6).beam(M.ochre, V(x + 4.5, 68, z), V(x + 9, 63.5, z), .6);
    }
    for (const sx of [-1, 1]) k.box(M.dark, 6, 4, 11, sx * (W - 5), 64.5, 0);
    k.build(crane);
    crane.add(load);
    const t = new Kit();
    t.box(M.paint, 9, 3.4, 8, 0, 61.5, 0);
    for (const x of [-2.4, 2.4]) t.cyl(M.black, .16, .16, 24, x, 48, 0);
    t.box(M.dark, 7, 1.6, 2, 0, 35.4, 0).add(M.ochre, new THREE.TorusGeometry(1.4, .4, 8, 16, Math.PI * 1.5), 0, 33.4, 0, 0, 0, -.3)
     .cyl(M.rust, 3.4, 2.8, 6, 0, 28, 0, 0, 0, 0, 20).add(M.dark, new THREE.TorusGeometry(3.45, .3, 6, 24), 0, 31, 0, Math.PI / 2);
    for (const x of [-3, 3]) t.beam(M.black, V(x, 30.5, 0), V(0, 33, 0), .2);
    t.build(load);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(3.1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(0xff6a12).multiplyScalar(1.6) }));
    glow.position.y = 31.05; load.add(glow);
  }

  // ---------------------------------------------------------------- 8 · the turbine under the great window
  const TU = V(0, 29, -188);
  const turbine = new THREE.Group(); turbine.position.copy(TU); hall.add(turbine);
  const rotor = new THREE.Group(); turbine.add(rotor);
  const tuGlow = new THREE.MeshBasicMaterial({ color: 0x0 });
  const blurMat = new THREE.MeshBasicMaterial({ color: 0x5ab8c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  {
    const k = new Kit();
    k.add(M.paint, new THREE.TorusGeometry(24, 3.2, 14, 64), 0, 0, 0).add(M.dark, new THREE.TorusGeometry(27, 1, 8, 64), 0, 0, 1.6)
     .add(M.brass, new THREE.TorusGeometry(20.8, .6, 8, 64), 0, 0, 3)
     .box(M.concrete, 40, 8, 18, 0, -25, -2).box(M.paint, 9, 12, 10, -19, -18, -2).box(M.paint, 9, 12, 10, 19, -18, -2)
     .cyl(M.rust, 5, 5, 26, -36, -10, -4, 0, 0, Math.PI / 2).cyl(M.rust, 5, 5, 26, 36, -10, -4, 0, 0, Math.PI / 2)
     .cyl(M.dark, 3, 3, 26, -49, -16, -4).cyl(M.dark, 3, 3, 26, 49, -16, -4);
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; k.cyl(M.steel, .8, .8, 1.4, Math.cos(a) * 24, Math.sin(a) * 24, 3.4, Math.PI / 2, 0, 0, 8); }
    k.build(turbine);
    const r = new Kit();
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU, g = new THREE.BoxGeometry(5, 14, .7);
      g.rotateY(.6); g.translate(0, 13, 0); g.rotateZ(a); r.add(M.steel, g);
    }
    r.cyl(M.brass, 6, 7, 5, 0, 0, 0, Math.PI / 2, 0, 0, 24).add(M.dark, new THREE.ConeGeometry(4, 6, 24), 0, 0, 5, Math.PI / 2)
     .add(M.dark, new THREE.TorusGeometry(19.8, .5, 6, 64), 0, 0, 0);
    r.build(rotor);
    turbine.add(new THREE.Mesh(new THREE.TorusGeometry(8, .5, 8, 48).translate(0, 0, 2.8), tuGlow));
    turbine.add(new THREE.Mesh(new THREE.RingGeometry(7, 20, 64).translate(0, 0, 1), blurMat));
  }

  // ---------------------------------------------------------------- 9 · models (files from the DGX, own geometry until they exist)
  const gltf = new GLTFLoader();
  const model = (file, height, fallbacks, spots) => gltf.load('media/' + file, g => {
    const box = new THREE.Box3().setFromObject(g.scene), k = height / Math.max(.01, box.max.y - box.min.y);
    spots.forEach(([x, y, z, ry], i) => {
      const m = g.scene.clone(true), holder = fallbacks[i];
      m.scale.setScalar(k); m.position.y = -box.min.y * k;
      for (const c of [...holder.children]) holder.remove(c);
      holder.add(m);
    });
  }, undefined, () => {});
  const holder = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; hall.add(g); return g; };

  // the great old presses at the far end (breathe with the kick)
  const BIG = [[-66, 0, -196, .35], [66, 0, -196, -.35]].map(s => {
    const h = holder(...s), k = new Kit();
    k.box(M.rust, 22, 9, 16, 0, 4.5, 0).box(M.rust, 5, 34, 12, -9, 24, 0).box(M.rust, 5, 34, 12, 9, 24, 0).box(M.paint, 26, 11, 16, 0, 44, 0)
     .cyl(M.dark, 4.5, 4.5, 10, 0, 54, 0).box(M.steel, 12, 9, 10, 0, 28, 0).cyl(M.chrome, 2, 2, 12, 0, 36, 0).box(M.dark, 14, 3, 11, 0, 10.5, 0)
     .add(M.ochre, gearGeo(6.5, 20, 2), -12.6, 40, 0, 0, Math.PI / 2);
    k.build(h); return h;
  });
  model('m3d_halle_press.glb', 56, BIG, [[-66, 0, -196], [66, 0, -196]]);
  // generators beside the main turbine
  const GEN = [[-62, 0, -163, .5], [62, 0, -163, -.5]].map(s => {
    const h = holder(...s), k = new Kit();
    k.box(M.concrete, 20, 3, 14, 0, 1.5, 0).cyl(M.paint, 8, 8, 16, 0, 11, 0, 0, 0, Math.PI / 2, 32);
    for (let x = -6; x <= 6; x += 3) k.add(M.dark, new THREE.TorusGeometry(8.2, .45, 6, 32), x, 11, 0, 0, Math.PI / 2);
    k.cyl(M.brass, 2.4, 2.4, 20, 0, 11, 0, 0, 0, Math.PI / 2).add(M.ochre, gearGeo(5, 18, 1.6), 10.4, 11, 0, 0, Math.PI / 2);
    k.build(h); return h;
  });
  model('m3d_halle_turbine.glb', 22, GEN, [[-62, 0, -163], [62, 0, -163]]);
  // riveted boilers along the walls, their valves let off steam
  const VENTS = [];
  const BOIL = [[-72, 0, -66], [72, 0, -52], [-72, 0, -100], [72, 0, -112]].map(([x, y, z]) => {
    const h = holder(x, y, z), k = new Kit();
    k.cyl(M.rust, 9, 9, 24, 0, 16, 0, 0, 0, 0, 28).add(M.rust, new THREE.SphereGeometry(9, 28, 10, 0, TAU, 0, Math.PI / 2), 0, 28, 0).box(M.concrete, 20, 4, 20, 0, 2, 0);
    for (const yy of [7, 16, 25]) k.add(M.dark, new THREE.TorusGeometry(9.15, .4, 6, 40), 0, yy, 0, Math.PI / 2);
    k.cyl(M.dark, 1.2, 1.2, 30, 0, 50, 0).cyl(M.brass, .7, .7, 30, -Math.sign(x) * 9.6, 18, 3);
    for (const zz of [-3, 3]) k.cyl(M.brass, 1.7, 1.7, .8, -Math.sign(x) * 9.4, 20, zz, 0, 0, Math.PI / 2);
    k.build(h); VENTS.push(V(x - Math.sign(x) * 9, 28, z + 4)); return h;
  });
  model('m3d_halle_boiler.glb', 37, BOIL, [[-72, 0, -66], [72, 0, -52], [-72, 0, -100], [72, 0, -112]]);
  VENTS.push(V(-18, 6, -126), V(20, 6, -126), V(-33, 39, -30), V(33, 39, -74));
  // two robot arms that serve the belts
  const ARMS = [-1, 1].map(sx => {
    const h = holder(sx * 26, 0, -52), base = new THREE.Group(), sh = new THREE.Group(), el = new THREE.Group(), wr = new THREE.Group();
    const part = (g, f) => { const k = new Kit(); f(k); k.build(g); };
    part(base, k => k.cyl(M.dark, 3.2, 3.8, 3, 0, 1.5, 0).cyl(M.ochre, 2.2, 2.6, 4, 0, 5, 0));
    sh.position.y = 7; el.position.y = 10; wr.position.y = 8;
    part(sh, k => k.cyl(M.dark, 1.8, 1.8, 3.6, 0, 0, 0, Math.PI / 2).box(M.ochre, 2.2, 10, 2, 0, 5, 0));
    part(el, k => k.cyl(M.dark, 1.5, 1.5, 3, 0, 0, 0, Math.PI / 2).box(M.ochre, 1.8, 8, 1.6, 0, 4, 0));
    part(wr, k => k.cyl(M.dark, 1, 1, 2.2, 0, 0, 0, Math.PI / 2).box(M.steel, .5, 3, .7, -.8, 1.6, 0).box(M.steel, .5, 3, .7, .8, 1.6, 0));
    el.add(wr); sh.add(el); base.add(sh); h.add(base);
    return { sx, h, base, sh, el, wr };
  });
  model('m3d_halle_arm.glb', 20, ARMS.map(a => a.h), [[-26, 0, -52], [26, 0, -52]]);

  // ---------------------------------------------------------------- the chapter's own detail: grinder, chain curtain or wall fans
  const DETAIL = [];
  {   // 0 · a grinding wheel throwing a fan of sparks
    const g = new THREE.Group(); g.position.set(27, 0, 12); hall.add(g);
    const k = new Kit(); k.box(M.paint, 4, 6, 4, 0, 3, 0).box(M.dark, 6, .8, 6, 0, .4, 0).build(g);
    const wheel = new THREE.Group(); wheel.position.set(0, 8, 0); g.add(wheel);
    const w = new Kit(); w.cyl(M.brass, 2.6, 2.6, 1.2, 0, 0, 0, 0, 0, Math.PI / 2, 28).box(M.dark, 1.4, 4.6, .5, 0, 0, 0).build(wheel);
    DETAIL.push({ g, update: (dt, run) => { wheel.rotation.x += dt * run * 4; if (Math.random() < dt * 60 * run) sparks.emit(27, 6, 13, rnd(-8, -3), rnd(1, 7), rnd(2, 9), rnd(.3, .8), .28); } });
  }
  {   // 1 · a curtain of chains with hooks, swaying
    const g = new THREE.Group(); hall.add(g);
    const k = new Kit();
    for (let y = 0; y < 26; y++) k.add(M.steel, new THREE.TorusGeometry(.62, .17, 5, 10), 0, -y * 1.05, 0, 0, y % 2 ? Math.PI / 2 : 0);
    k.add(M.rust, new THREE.TorusGeometry(1.3, .36, 6, 14, Math.PI * 1.5), 0, -28.4, 0, 0, 0, -.3);
    const ims = k.instanced(14, g);
    DETAIL.push({ g, update: (dt, run, t) => {
      for (let i = 0; i < 14; i++) { const sx = i % 2 ? 1 : -1, j = i >> 1; put(ims, i, sx * (24 + (j % 3) * 7), 62 - (j % 4) * 3, -6 - j * 13, Math.sin(t * .8 + i) * .05 * (.4 + run), 0, Math.sin(t * .63 + i * 2) * .06 * (.4 + run)); }
      dirty(ims);
    } });
  }
  {   // 2 · big extractor fans high in the back wall
    const g = new THREE.Group(); hall.add(g);
    const fans = [-68, 68].map(x => {
      const k = new Kit(); k.add(M.ochre, new THREE.TorusGeometry(12, 1.2, 8, 40), x, 68, ZB + 4).cyl(M.black, 12, 12, .5, x, 68, ZB + 2.4, Math.PI / 2, 0, 0, 32).build(g);
      const r = new THREE.Group(); r.position.set(x, 68, ZB + 4); g.add(r);
      const b = new Kit(); for (let i = 0; i < 5; i++) { const q = new THREE.BoxGeometry(4.4, 9, .4); q.rotateY(.5); q.translate(0, 6, 0); q.rotateZ(i / 5 * TAU); b.add(M.steel, q); } b.cyl(M.brass, 2.4, 2.4, 2, 0, 0, 0, Math.PI / 2).build(r);
      return r;
    });
    DETAIL.push({ g, update: (dt, run) => { for (const r of fans) r.rotation.z += dt * run * 1.3; } });
  }

  // ---------------------------------------------------------------- the drop's newcomers: a gear crown, or molten channels
  const crown = new THREE.Group(); crown.position.set(0, 130, -72); hall.add(crown); crown.visible = false;
  const crownGlow = new THREE.MeshBasicMaterial({ color: C(0xff7a1a).multiplyScalar(1.5) });
  const RINGS = [[30, 64, .09], [21, 44, -.14], [12, 28, .22]].map(([r, teeth, sp], i) => {
    const g = new THREE.Group(); g.position.y = i * 3.5; crown.add(g);
    const k = new Kit();
    k.add(M.brass, gearGeo(r, teeth, 2.6, .07, .84), 0, 0, 0, Math.PI / 2);
    k.add(crownGlow, new THREE.TorusGeometry(r * .86, .32, 6, 80), 0, -1.2, 0, Math.PI / 2);
    for (let s = 0; s < 4; s++) k.box(M.dark, r * 1.7, .9, 1.1, 0, .6, 0, 0, s * Math.PI / 4);
    k.build(g); return { g, sp };
  });
  { const k = new Kit(); for (const [x, z] of [[-18, 0], [18, 0], [0, -18], [0, 18]]) k.cyl(M.black, .25, .25, 70, x, 36, z); k.build(crown); }
  const MOLT = { uTime: U.uTime, uFill: { value: 0 }, uHeat: { value: 0 }, uBass: U.uBass };
  const molten = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    uniforms: MOLT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vW = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `uniform float uTime, uFill, uHeat, uBass; varying vec2 vUv; varying vec3 vW;
      void main(){ float along = (vW.z + 126.) / 166.; if (along > uFill * 1.05) discard;
        float n = fbm(vW.xz * .28 + vec2(0., -uTime * 1.1)), crust = smoothstep(.45, .7, fbm(vW.xz * .5 + vec2(3., -uTime * .5)));
        float edge = smoothstep(0., .25, vUv.x) * smoothstep(1., .75, vUv.x);
        vec3 c = mix(vec3(.9,.12,.01), vec3(2.4,.85,.12), n * n * 1.6) * (1. - crust * .7) * (.9 + uBass * .4);
        gl_FragColor = vec4(c, uHeat * edge * smoothstep(uFill * 1.05, uFill * 1.05 - .08, along)); }`
  }));
  {
    const list = [];
    const strip = (x, z, w, d, turn) => {
      const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
      if (turn) g.attributes.uv.array.set([1, 0, 1, 1, 0, 0, 0, 1]);
      g.translate(x, .12, z); list.push(g);
    };
    for (const x of [-6.5, 6.5]) strip(x, -28, 2.6, 130);
    for (const x of [-25, 25]) strip(x, -50, 2.2, 150);
    for (const z of [-84, -44, -6]) strip(0, z, 50, 2.2, true);
    const pos = [], uv = [];
    for (const g of list) { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); uv.push(...n.attributes.uv.array); }
    molten.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    molten.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  molten.visible = false; molten.frustumCulled = false; hall.add(molten);

  // ---------------------------------------------------------------- chapters: colours, weather, machines, detail
  const LOOKS = [
    { warm: 0xff9a3c, cold: 0x2f93ad, fog: 0x0b1318, top: 0x04101f, bot: 0x145060, w: [0, 0, .25, 0], run: [1, 1, 1, 1, 1], alt: false, detail: 0 },
    { warm: 0xff7a28, cold: 0x4a78d0, fog: 0x0c0f1a, top: 0x070a1e, bot: 0x24366a, w: [1, 0, .9, 0], run: [1, 1, 1, .15, 1], alt: true, detail: 2 },
    { warm: 0xffb24a, cold: 0x1fa08a, fog: 0x0a1512, top: 0x041614, bot: 0x18584c, w: [0, 0, .35, .75], run: [1, .2, 1, 1, 1], alt: false, detail: 1 },
    { warm: 0xff6a35, cold: 0x7a5cc0, fog: 0x120e18, top: 0x100a22, bot: 0x56305e, w: [0, 1, .6, 0], run: [1, 1, .2, 1, .6], alt: true, detail: 1 },
    { warm: 0xffa030, cold: 0x3fb0c8, fog: 0x0c1014, top: 0x02070f, bot: 0x0e2c44, w: [.35, 0, 1, .15], run: [1, 1, 1, 1, .3], alt: false, detail: 0 },
  ];   // run = presses, pistons, crank, belts+arms, turbine+detail
  let look = LOOKS[0], kapKey = '', kapN = 0;
  const cWarm = C(look.warm), cCold = C(look.cold), cFog = C(look.fog), cT = C(0);

  // ---------------------------------------------------------------- camera: shots on bar lines, chosen by the section
  let shotT = 0, build = 0;
  const lerp3 = (v, ax, ay, az, bx, by, bz, k) => v.set(ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k);
  const eased = len => smooth(clamp(shotT / len, 0, 1), 0, 1) * .5 + clamp(shotT / len, 0, 1) * .5;
  let mirror = 1;
  // [fov, fn(pos, look, k)] – k runs 0..1 over the shot
  const SHOTS = {
    aisle:   [56, (p, l, k) => { lerp3(p, 6 * mirror, 22, 78, -4 * mirror, 17, 40, k); l.set(0, 19, -90); }],
    press:   [48, (p, l, k) => { lerp3(p, mirror * 6, 9, -44, mirror * 12, 14, -58, k); l.set(mirror * 38, 14, -76); }],
    pistons: [44, (p, l, k) => { lerp3(p, -30 * mirror, 16, -76, 24 * mirror, 19, -80, k); l.set(p.x * .55, 9, -132); }],
    crank:   [46, (p, l, k) => { lerp3(p, 44 * mirror, 20, -64, 24 * mirror, 14, -72, k); l.set(-4 * mirror, 10, -100); }],
    turbine: [50, (p, l, k) => { lerp3(p, -14 * mirror, 12, -50, 5 * mirror, 24, -112, k); l.set(0, 30, -188); }],
    gallery: [46, (p, l, k) => { lerp3(p, -10, 21, 30, -22, 22, 24, k); l.set(-29, 16.5, -6); }],
    djwide:  [52, (p, l, k) => { lerp3(p, -52, 25, 12, -40, 30, 26, k); l.set(-6, 14, -60); }],
    gauges:  [42, (p, l, k) => { lerp3(p, 12, 17, 18, 20, 15, 22, k); l.set(33, 15, -7); }],
    crane:   [60, (p, l, k) => { const z = crane.position.z; p.set(mirror * (52 - k * 22), 78, z + 30); l.set(0, 20, z - 36); }],
    belt:    [58, (p, l, k) => { lerp3(p, mirror * 22, 9, 52, mirror * 20, 8, 20, k); l.set(mirror * 11, 7, -60); }],
    roof:    [62, (p, l, k) => { lerp3(p, -70 * mirror, 76, 44, -46 * mirror, 70, 58, k); l.set(10 * mirror, 6, -88); }],
    floor:   [56, (p, l, k) => { lerp3(p, -8 * mirror, 3.2, 44, 7 * mirror, 4.4, 24, k); l.set(0, 17, -110); }],
    arm:     [44, (p, l, k) => { lerp3(p, mirror * 4, 17, -26, mirror * 10, 12, -34, k); l.set(mirror * 27, 11, -54); }],
    lamp:    [50, (p, l, k) => { lerp3(p, -20 * mirror, 14, 14, -6 * mirror, 20, 8, k); l.set(5, 25, -36); }],
    window:  [58, (p, l, k) => { lerp3(p, -34 * mirror, 7, -82, -20 * mirror, 9, -112, k); l.set(10 * mirror, 56, -200); }],
    deep:    [66, (p, l, k) => { lerp3(p, 20 * mirror, 40, 86, -10 * mirror, 52, 92, k); l.set(0, 28, -110); }],
    crownS:  [66, (p, l, k) => { lerp3(p, -12 * mirror, 7, 34, 8 * mirror, 12, 14, k); l.set(0, 33, -76); }],
    molt:    [58, (p, l, k) => { lerp3(p, 16 * mirror, 30, 56, -10 * mirror, 20, 34, k); l.set(0, 6, -60); }],
  };
  const POOLS = {
    normal: ['aisle', 'press', 'pistons', 'gallery', 'crank', 'belt', 'gauges', 'crane', 'turbine', 'roof', 'floor', 'arm', 'djwide'],
    break: ['lamp', 'window', 'deep', 'floor'],
    build: ['turbine', 'pistons', 'press', 'crank', 'gauges', 'gallery'],
    after: ['roof', 'aisle', 'djwide', 'crane', 'press', 'floor'],
  };
  const DUR = { normal: [8, 8, 4, 12], break: [8, 12], build: [2, 4], drop: [8] };
  let shot = SHOTS.aisle, shotName = 'aisle', shotBar = 0, shotLen = 8, shotSec = '', seq = 0, buildN = 0;
  const camFn = (p, l) => shot[1](p, l, eased(shotLen * 4 * 60 / (A.bpm || 135)));
  const cut = (name, len) => {
    shotName = name; shot = SHOTS[name]; shotLen = len; shotT = 0; REGIE.camCut = true;
    camera.fov = shot[0]; camera.updateProjectionMatrix();
  };
  const direct = (sec, bar) => {
    if (sec === shotSec && bar - shotBar < shotLen) return;
    const changed = sec !== shotSec;
    shotSec = sec; shotBar = bar; seq++; mirror = seq % 3 === 0 ? -1 : 1;
    if (sec === 'drop' && changed) { mirror = 1; cut(dropKind ? 'molt' : 'crownS', 8); return; }
    const pool = POOLS[sec === 'drop' ? 'after' : sec];
    let i = (seq * 5 + kapN * 3 + (bar >> 3)) % pool.length;
    if (sec === 'break' && changed) i = 0;
    if (sec === 'build') i = buildN++ % pool.length;
    if (pool[i] === shotName) i = (i + 1) % pool.length;
    const d = DUR[sec];
    cut(pool[i], d[(seq + kapN) % d.length]);
  };

  // ---------------------------------------------------------------- the score
  const run = [1, 1, 1, 1, 1];                    // how fast each machine group runs right now
  const acc = { piston: 0, belt: 0, turb: 0, crane: 0 };
  let freeBeat = 0, lastBeatI = -1, sec = 'normal', prevSec = 'normal', dropKind = 0, drops_ = 0, newOn = 0, buildSpan = 4;
  let pulse = 0, hit = 0, dripT = 0, crownA = 0;
  const heat = [0, 0, 0, 0, 0, 0], needleV = new Float32Array(8), pistonH = new Float32Array(16);
  // press stroke: slams down into the beat, rests, climbs back
  const stroke = ph => ph < .12 ? 0 : ph < .72 ? smooth(ph, .12, .72) : ph < .84 ? 1 : 1 - Math.pow((ph - .84) / .16, 3);
  const sz = new THREE.Vector2();

  updaters.push((t, dt) => {
    if (camMode === 'auto') camMode = 'shot';
    REGIE.camFn = camFn;
    const S = window.STREAM, st = S?.st;
    freeBeat += dt * (A.bpm || 135) / 60;
    const beat = S ? S.beat() : freeBeat, bar = Math.floor(beat / 4) + 1;
    // ---- which section
    const toDrop = S ? S.toDrop() : Infinity;
    if (st?.kapitel) sec = !st.kick ? (st.art === 'aufbau' || toDrop <= 4 ? 'build' : 'break') : A.section === 'drop' ? 'drop' : 'normal';
    else sec = A.section in DUR ? A.section : 'normal';
    if (sec !== prevSec) {
      if (sec === 'build') buildSpan = isFinite(toDrop) ? Math.max(1, toDrop) : 8;
      if (sec === 'drop') { dropKind = drops_++ % 2; for (const v of VENTS) for (let i = 0; i < 12; i++) steam.emit(v.x, v.y, v.z, rnd(-4, 4), rnd(3, 11), rnd(-4, 4), rnd(1.5, 3), rnd(3, 6), .28); }
      prevSec = sec;
    }
    build = sec === 'build' ? (isFinite(toDrop) ? clamp(1 - toDrop / buildSpan, 0, 1) : A.intensity) : 0;
    // ---- chapter
    const key = st?.kapitel ? st.kapitel.id + st.kapitel.name : 'free' + Math.floor(beat / 512);
    if (key !== kapKey) { if (kapKey) kapN++; else { let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 997; kapN = h; } kapKey = key; look = LOOKS[kapN % LOOKS.length]; }
    const k1 = 1 - Math.exp(-dt * .5);
    // the real hour shifts the night a little: warmer towards dawn and dusk
    const hour = (Date.now() / 3600000 + 1) % 24, dusk = Math.max(0, 1 - Math.abs(hour - 7) / 2.5, 1 - Math.abs(hour - 18) / 2.5);
    cWarm.lerp(cT.set(look.warm), k1); cCold.lerp(cT.set(look.cold), k1); cFog.lerp(cT.set(look.fog), k1);
    SKY.uTop.value.lerp(cT.set(look.top), k1); SKY.uBot.value.lerp(cT.set(look.bot).lerp(C_DUSK, dusk * .45), k1);
    const w = SKY.uW.value; w.x += (look.w[0] - w.x) * k1; w.y += (look.w[1] - w.y) * k1; w.z += (look.w[2] - w.z) * k1; w.w += (look.w[3] - w.w) * k1;
    // ---- machines start and stop
    for (let g = 0; g < 5; g++) {
      let want = look.run[g];
      if (sec === 'break') want = 0;
      else if (sec === 'build') want = build > [.55, .3, .12, .42, 0][g] ? 1 : 0;
      else if (sec === 'drop') want = 1;
      run[g] = damp(run[g], want, want > run[g] ? 5 : 1.6, dt);
    }
    const all = (run[0] + run[1] + run[2] + run[3] + run[4]) / 5;
    const half = (A.bpm && S && S.bpm >= 150) ? 2 : 1;
    pulse = damp(pulse, S ? S.puls : A.beat, 18, dt);
    const ph = frac(beat), beatI = Math.floor(beat);

    // ---- presses
    hit = damp(hit, 0, 5, dt);
    const newBeat = beatI !== lastBeatI;
    const down = [stroke(look.alt ? frac((beat) / 2) : ph), stroke(look.alt ? frac((beat + 1) / 2) : ph)];
    for (let i = 0; i < 6; i++) {
      const p = PRESS[i], grp = p.sx < 0 ? 0 : 1, lift = 1 - (1 - (look.alt ? Math.min(1, down[grp] * 2) : down[grp])) * run[0];
      const rest = 1 - run[0];                                                           // a stopped press hangs half open
      const y = 8.9 + 13 * (lift * (1 - rest) + .65 * rest);
      put(rams, i, p.x, y, p.z);
      if (newBeat && run[0] > .5 && (!look.alt || (beatI & 1) === grp)) {
        heat[i] = 1; hit = 1;
        const big = sec === 'drop' ? 1.5 : 1;
        for (let n = 0; n < 16 * big; n++) { const a = rnd(0, TAU), v = rnd(8, 24) * big; sparks.emit(p.x + Math.cos(a) * 3, 8.6, p.z + Math.sin(a) * 2.5, Math.cos(a) * v, rnd(3, 16), Math.sin(a) * v, rnd(.35, 1.1), rnd(.18, .42)); }
        for (let n = 0; n < 7; n++) { const a = rnd(0, TAU); dust.emit(p.x + Math.cos(a) * 7, rnd(.5, 3), p.z + Math.sin(a) * 8, Math.cos(a) * rnd(4, 11), rnd(.5, 2.5), Math.sin(a) * rnd(4, 11), rnd(1, 2.2), rnd(2, 4.5), .3); }
      }
      heat[i] = damp(heat[i], run[0] * .25, 2.2, dt);
      billets.setColorAt(i, cT.setRGB(.12 + 1.9 * heat[i], .03 + .55 * heat[i] * heat[i], .01 + .06 * heat[i]));
    }
    dirty(rams); billets.instanceColor.needsUpdate = true;
    pressL.intensity = pressR.intensity = run[0] * (60 + 260 * pulse);
    pressL.color.copy(cWarm); pressR.color.copy(cWarm);

    // ---- pistons on the sixteenths
    const s16 = beat * 4, step = ((Math.floor(s16) % 16) + 16) % 16;
    for (let i = 0; i < 16; i++) {
      const since = frac((s16 - i) / 16) * 16;                                          // sixteenths since this piston fired
      const want = since < 1 ? smooth(since, 0, .6) : Math.exp(-(since - 1) * .42);
      pistonH[i] = damp(pistonH[i], want * run[1], 30, dt);
      const y = 12 + pistonH[i] * 9;
      put(rods, i, PIST.x(i), y, PIST.z); put([caps], i, PIST.x(i), y + 1.6, PIST.z);
      const g = pistonH[i] * pistonH[i] * run[1];
      caps.setColorAt(i, cT.copy(cWarm).multiplyScalar(.08 + 1.7 * g));
    }
    dirty(rods); caps.instanceMatrix.needsUpdate = true; caps.instanceColor.needsUpdate = true;

    // ---- crankshaft: once per bar
    if (run[2] > .02) { const goal = beat / 4 * TAU, d = Math.atan2(Math.sin(goal - shaft.rotation.x), Math.cos(goal - shaft.rotation.x)); shaft.rotation.x += d * Math.min(1, dt * 14 * run[2] * run[2]); }
    for (let i = 0; i < CR.throws; i++) {
      const a = shaft.rotation.x + i * Math.PI / 4, py = CR.y + Math.cos(a) * CR.r, pz = CR.z + Math.sin(a) * CR.r;
      const L = 9.5, dz = pz - CR.z, hy = py + Math.sqrt(L * L - dz * dz);
      put(conrods, i, CR.x(i), py, pz, Math.atan2(-dz, hy - py), 0, 0, 1, L, 1);
      put(cross, i, CR.x(i), hy, CR.z);
    }
    dirty(conrods); dirty(cross);

    // ---- belts, ingots, rollers, arms
    acc.belt += dt * run[3] * (A.bpm || 135) / 60 * (.3 + 1.4 * Math.pow(1 - ph, 2));   // jerks forward with the beat
    const blen = BELT.z0 - BELT.z1;
    beltTex.offset.y = frac(acc.belt * 3.2 / 4);
    for (let i = 0; i < BELT.n; i++) {
      const sx = i % 2 ? 1 : -1, z = BELT.z1 + ((acc.belt * 3.2 + (i >> 1) * blen / 6 + (i % 2) * 7) % blen);
      const crate = sx > 0 && (kapN % 2 === 0 || i % 3 === 0);
      put([ingots], i, sx * BELT.x, crate ? -20 : BELT.y + .8, z);
      put(crates, i, sx * BELT.x, crate ? BELT.y : -20, z, 0, (i % 5) * .12);
      ingots.setColorAt(i, cT.setRGB(1.3 - (BELT.z0 - z) / blen * .9, .32 - (BELT.z0 - z) / blen * .2, .03));
    }
    ingots.instanceMatrix.needsUpdate = true; ingots.instanceColor.needsUpdate = true; dirty(crates);
    for (let i = 0; i < 32; i++) put(rollers, i, (i < 16 ? -1 : 1) * BELT.x, BELT.y - .7, BELT.z1 + (i % 16) * blen / 15, acc.belt * 5);
    dirty(rollers);
    for (const a of ARMS) {
      const q = beat / 8 * TAU + (a.sx > 0 ? Math.PI : 0), snap = Math.sin(q) * run[3], nod = smooth(frac(beat / 2), 0, .25) * run[3];
      a.base.rotation.y = damp(a.base.rotation.y, a.sx * (-Math.PI / 2) + snap * 1.1, 8, dt);
      a.sh.rotation.z = damp(a.sh.rotation.z, .35 + Math.cos(q * 2) * .3 * run[3], 8, dt);
      a.el.rotation.z = damp(a.el.rotation.z, 1.1 + (Math.floor(beat / 2) % 2 ? nod : 1 - nod) * .55, 10, dt);
      a.wr.rotation.z = .7 + Math.sin(q * 3) * .3 * run[3];
    }

    // ---- gauges: the real spectrum in eight bands
    const EDGE = [1, 4, 9, 18, 34, 64, 120, 230, 420];
    for (let i = 0; i < 8; i++) {
      let s = 0; for (let j = EDGE[i]; j < EDGE[i + 1]; j++) s += freq[j];
      needleV[i] = damp(needleV[i], clamp(s / (EDGE[i + 1] - EDGE[i]) / 235, 0, 1), 12, dt);
      put([needles], i, (i % 4 - 1.5) * 5.2, i < 4 ? 21 : 15.8, .95, 0, 0, 2.35 - needleV[i] * 4.7);
    }
    needles.instanceMatrix.needsUpdate = true;

    // ---- crane: one crossing per phrase
    const phr = (beat / 32), pk = smooth(frac(phr), .02, .98), dir = Math.floor(phr) % 2;
    const cz = sec === 'break' ? crane.position.z : -185 + 200 * (dir ? 1 - pk : pk);
    crane.position.z = damp(crane.position.z, cz, 2.5, dt);
    load.position.x = damp(load.position.x, ((Math.floor(phr) * 37) % 5 - 2) * 16, .6, dt);
    load.rotation.z = Math.sin(t * .9) * .012; load.rotation.x = Math.sin(t * .7) * .015;

    // ---- turbine: idles, spins up through the build
    const tsp = sec === 'break' ? 0 : sec === 'build' ? .15 + build * build * 2.2 : sec === 'drop' ? 2.2 : .5 * run[4];
    acc.turb = damp(acc.turb, tsp, sec === 'break' ? .7 : 1.8, dt);
    rotor.rotation.z -= dt * acc.turb;
    blurMat.opacity = .2 * smooth(acc.turb, .6, 2.2); blurMat.color.copy(cCold);
    tuGlow.color.copy(cCold).multiplyScalar(.15 + acc.turb * .75);
    coldL.intensity = 150 + acc.turb * 150; coldL.color.copy(cCold);
    for (const h of GEN) h.scale.y = 1 + .008 * pulse * run[4];
    for (const h of BIG) h.scale.y = 1 - .025 * pulse * run[0];

    // ---- the chapter's detail
    DETAIL.forEach((d, i) => { d.g.visible = i === look.detail; if (d.g.visible) d.update(dt, run[4], t); });

    // ---- the drop's newcomer: comes on the one, stays through the drop, leaves slowly
    if (sec === 'drop') newOn = Math.min(1, newOn + dt * 3);
    else if (sec === 'break' || sec === 'build') newOn = Math.max(0, newOn - dt * .8);
    else newOn = Math.max(0, newOn - dt / 24);
    const nk = smooth(newOn, 0, 1);
    crown.visible = !dropKind && newOn > 0;
    if (crown.visible) {
      crown.position.y = 130 - 80 * (1 - Math.pow(1 - nk, 3)) + (sec === 'drop' ? pulse * .8 : 0);
      crownA += dt * (.4 + all);
      for (const r of RINGS) r.g.rotation.y = crownA * r.sp * 4;
    }
    molten.visible = !!dropKind && newOn > 0;
    MOLT.uFill.value = dropKind ? Math.min(1, MOLT.uFill.value * (newOn > 0 ? 1 : 0) + dt * .9 * (newOn > 0)) : 0;
    MOLT.uHeat.value = dropKind ? nk : 0;
    newL.intensity = nk * (dropKind ? 420 : 330); newL.position.y = dropKind ? 8 : crown.position.y - 8;
    if (molten.visible && Math.random() < dt * 30 * nk) sparks.emit((Math.random() < .5 ? -6.5 : 6.5) + rnd(-1, 1), .5, rnd(-90, 34), rnd(-2, 2), rnd(6, 14), rnd(-2, 2), rnd(.6, 1.4), .25);

    // ---- break: steam, dripping, the lamp swings, the moon comes through the roof
    const quiet = 1 - all;
    for (let i = 0; i < VENTS.length; i++) {
      const v = VENTS[i];
      if (Math.random() < dt * (2 + quiet * 7 + build * 6)) steam.emit(v.x + rnd(-.5, .5), v.y, v.z + rnd(-.5, .5), rnd(-.8, .8), rnd(2, 5), rnd(-.3, 1.5), rnd(2.5, 4.5), rnd(1.6, 3), .16 + quiet * .1);
    }
    dripT -= dt;
    if (dripT <= 0) { dripT = sec === 'break' ? rnd(.12, .5) : rnd(.7, 2.2); const near = Math.random() < .6; drips.emit(near ? HOLE.x + rnd(-10, 10) : rnd(-40, 40), rnd(45, 65), near ? HOLE.z + rnd(-10, 12) : rnd(-90, 20), 0, -8, 0, 4, .45); }
    const amp = .035 + quiet * .26;
    swing.rotation.z = Math.sin(t * 1.55) * amp; swing.rotation.x = Math.sin(t * .93 + 1) * amp * .35;
    swingL.position.set(swing.position.x + Math.sin(swing.rotation.z) * 37, 60 - Math.cos(swing.rotation.z) * 37, swing.position.z - Math.sin(swing.rotation.x) * 37);
    swingL.intensity = 40 + quiet * 190; swingCone.uniforms.uOp.value = .07 + quiet * .28;
    holeMat.uniforms.uOp.value = .025 + quiet * .17; shaftMat.uniforms.uOp.value = .055 + quiet * .075;
    moon.intensity = .55 + quiet * .9; SKY.uMoon.value = .7 + quiet * .5;

    // ---- the lamps and the air
    const lampW = .25 + .75 * Math.max(all, 0);
    lampL.intensity = lampR.intensity = 90 + 260 * lampW + 70 * pulse * run[0];
    lampL.color.copy(cWarm); lampR.color.copy(cWarm);
    bulbMat.color.copy(cWarm).multiplyScalar(.2 + 1.5 * lampW); lampCone.uniforms.uCol.value.copy(cWarm); lampCone.uniforms.uOp.value = .03 + .17 * lampW;
    swingBulb.color.copy(cWarm).multiplyScalar(1.5);
    shaftMat.uniforms.uCol.value.copy(cCold); hemi.color.copy(cCold);
    hemi.intensity = .8 + .25 * quiet + (sec === 'drop' ? .15 : 0);
    scene.fog.color.copy(cFog); scene.background.copy(cFog); scene.fog.density = .0030 + .0012 * quiet + .0014 * w.w;
    fu.uFog.value.copy(cFog); fu.uFogD.value = scene.fog.density; fu.uAmb.value.copy(cCold).multiplyScalar(.2);
    for (let i = 0; i < 4; i++) lampSet(i, LAMPS[i][0], LAMPS[i][1], 17, .9 * lampW, cWarm);
    lampSet(4, swingL.position.x, swingL.position.z, 9, .4 + quiet * 1.2, cWarm);
    lampSet(5, HOLE.x, HOLE.z, 13, .15 + quiet * .9, C_MOON);
    lampSet(6, -36, -74, 20, run[0] * (.2 + .7 * pulse), cWarm);
    lampSet(7, 36, -74, 20, run[0] * (.2 + .7 * pulse), cWarm);
    lampSet(8, 0, -180, 40, .25 + acc.turb * .3, cCold);
    lampSet(9, 0, -55, 34, nk * (dropKind ? 1.1 : .7), C_MOLT);

    // ---- particles
    renderer.getDrawingBufferSize(sz); PX.value = sz.y / (2 * Math.tan(camera.fov * Math.PI / 360));
    sparks.step(dt, 34, .7, -.5);
    dust.step(dt, 0, 2.2, 2.2);
    steam.step(dt, -.6, .45, 3);
    drips.step(dt, 30, 0, 0, p => ripple(p.x, p.z));
    motes.step(dt, 0, 0, 0);
    motes.col.copy(cWarm);

    bloom.strength = .5 + (sec === 'drop' ? .12 : 0) + .05 * pulse; bloom.radius = .45; bloom.threshold = .78;
    renderer.toneMappingExposure = 1.05;
    // ---- camera
    shotT += dt;
    direct(sec, bar);
    lastBeatI = beatI;
  });
  const C_DUSK = C(0x7a3c38), C_MOON = C(0x7fb0e0), C_MOLT = C(0xff5a10);
  window.HALLE = { shot: (n, len = 64) => { cut(n, len); shotBar = 1e9; shotSec = sec; }, free: () => { shotBar = 0; shotSec = ''; }, run, state: () => ({ sec, shot: shotName, kap: kapN % LOOKS.length, newOn, run: run.map(x => +x.toFixed(2)), calls: renderer.info.render.calls }), drop: k => { drops_ = k; } };
}
