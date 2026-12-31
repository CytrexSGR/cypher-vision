// Cypher Vision · 13-welt-hoehle (classic script, loaded last by boot.js when the page runs with ?welt=hoehle)
// ---------------------------------------------------------------- World: the cave (track: Cave Drip, 129 BPM)
// The island becomes a rock platform in an underground lake. Space goes away (sky, stars, rift, neighbour islands,
// planet, rift particles, ships, skirmishes); stage, DJ, booth, screen and the light rig stay.
// Music → cave: kick → glowing stalactite tips, highs → drips that fall and ring the water, mids → crystals,
// break → the glowworms on the ceiling take over, drop → the crystals flash on the beat.
{
  // ---- hide what belongs to space
  const hide = o => { o.visible = false; };
  for (const p of ['03-sky', '07-world', '08-asteroids', '09-skirmish', '09b-destroyers']) PART_ADDED[p]?.scene.forEach(hide);
  const islandParts = PART_ADDED['05-island'].island;               // under, top, rim, veins…, beam
  islandParts.forEach(o => { if (o !== island.userData.rim && o.geometry?.type !== 'CylinderGeometry') hide(o); });
  island.userData.beam.visible = false;
  for (const o of SAT_GROUPS) o.g.visible = false;
  // no ships and no skirmishes in here, whoever asks for them
  Object.defineProperty(window, '__skirmish', { get: () => null, set: () => {}, configurable: true });
  Object.defineProperty(window, '__game3d', { get: () => false, set: () => {}, configurable: true });

  scene.fog = new THREE.FogExp2(0x03090c, 0.0028);
  scene.environmentIntensity = 0.2;
  scene.add(new THREE.HemisphereLight(0x2a6a78, 0x0a1a10, .9));   // cold bounce light off the water
  riftLight.color.set(0x3a6f7a); riftLight.intensity = .35; riftLight.position.set(0, 140, 40);

  const CAVE = { cx: 0, cy: 30, cz: -70, rx: 270, ry: 125, rz: 320, water: -3 };   // a hall: back wall at z -390, front at z 250
  const caveR = (dir) => {   // distance from the cave centre to the wall along a unit direction
    const k = Math.sqrt((dir.x / CAVE.rx) ** 2 + (dir.y / CAVE.ry) ** 2 + (dir.z / CAVE.rz) ** 2);
    return 1 / k;
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const LIVE = new URLSearchParams(location.search).has('stream');   // live the cave is a drum circle (16h-hoehle-live)

  // ---- the cave shell: a squashed sphere seen from inside, the rock pushed in and out
  {
    const geo = new THREE.SphereGeometry(1, 160, 90);
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const a = Math.atan2(v.z, v.x), e = Math.asin(THREE.MathUtils.clamp(v.y, -1, 1));
      const bump = 1 + .07 * Math.sin(a * 7 + e * 5) + .05 * Math.sin(a * 17 - e * 11) + .035 * Math.sin(a * 41 + e * 29) + rnd(-.02, .02);
      p.setXYZ(i, v.x * CAVE.rx * bump, v.y * CAVE.ry * bump, v.z * CAVE.rz * bump);
    }
    geo.computeVertexNormals();
    const rock = new THREE.MeshStandardMaterial({ color: 0x2c3c44, emissive: 0x06141a, roughness: .95, flatShading: true, side: THREE.BackSide });
    const shell = new THREE.Mesh(geo, rock); shell.position.set(CAVE.cx, CAVE.cy, CAVE.cz);
    scene.add(shell);
  }

  // ---- the lake: a mirror under a dark, moving skin
  const WATER_Y = CAVE.water;
  {
    const mirror = new Reflector(new THREE.CircleGeometry(440, 72), { textureWidth: 1024, textureHeight: 1024, color: 0x4f6670 });
    mirror.rotation.x = -Math.PI / 2; mirror.position.y = WATER_Y; scene.add(mirror);
  }
  const RIPPLES = { uRip: { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, -100, 0)) } };
  let ripI = 0;
  const ripple = (x, z, s = 1) => { RIPPLES.uRip.value[ripI].set(x, z, U.uTime.value, s); ripI = (ripI + 1) % 24; };
  {
    const skin = new THREE.Mesh(new THREE.CircleGeometry(440, 72), new THREE.ShaderMaterial({
      uniforms: { ...U, ...RIPPLES }, transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: GLSL_NOISE + `
        uniform float uTime, uBass, uBeat; uniform vec4 uRip[24]; varying vec3 vW;
        void main(){
          vec2 p = vW.xz;
          float n = fbm(p*.03 + vec2(uTime*.02, -uTime*.015));
          float ring = 0.;
          for (int i = 0; i < 24; i++) {
            float age = uTime - uRip[i].z; if (age < 0. || age > 3.) continue;
            float d = length(p - uRip[i].xy), r = age * 7. * uRip[i].w;
            ring += exp(-abs(d - r) * 2.2) * (1. - age / 3.) * uRip[i].w;
          }
          vec3 c = vec3(.02,.07,.09) * (.6 + n) + vec3(.35,.85,.95) * ring * .55 + vec3(.05,.2,.25) * uBass * .25;
          float dist = length(p);
          gl_FragColor = vec4(c, .55 * smoothstep(440., 200., dist));
        }`
    }));
    skin.rotation.x = -Math.PI / 2; skin.position.y = WATER_Y + .05; scene.add(skin);
  }

  // ---- the platform stands on a rock pillar out of the water
  {
    const geo = new THREE.CylinderGeometry(27, 36, -WATER_Y + 14, 48, 6, true);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + rnd(-.08, .08); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
    geo.computeVertexNormals();
    const pillar = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x1d262b, roughness: .9, flatShading: true }));
    pillar.position.y = (WATER_Y - 14) / 2 - .8; scene.add(pillar);
  }

  // ---- stalactites from the ceiling, stalagmites around the shore; the tips glow on the kick
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xffaa33 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3a4a52, emissive: 0x0e242a, roughness: .8, flatShading: true });
  const DRIP_FROM = [];
  {
    const dir = new THREE.Vector3(), o = new THREE.Object3D();
    const down = new THREE.ConeGeometry(1, 1, 7, 3); down.rotateX(Math.PI); down.translate(0, -.5, 0);
    const up = new THREE.ConeGeometry(1, 1, 7, 3); up.translate(0, .5, 0);
    const tites = new THREE.InstancedMesh(down, stoneMat, 280), tips = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), tipMat, 280);
    const mites = new THREE.InstancedMesh(up, stoneMat, 110);
    const put = (im, x, y, z, sx, sy) => { o.position.set(x, y, z); o.scale.set(sx, sy, sx); o.updateMatrix(); im.setMatrixAt(im.count++, o.matrix); };
    tites.count = tips.count = mites.count = 0;
    for (let i = 0; i < 280; i++) {
      // a point on the ceiling, not right above the stage
      let x, z; do { x = rnd(-.9, .9) * CAVE.rx; z = CAVE.cz + rnd(-.9, .9) * CAVE.rz; } while (Math.hypot(x, z + 5) < 38);
      dir.set(x - CAVE.cx, 200, z - CAVE.cz).normalize();
      const top = new THREE.Vector3(CAVE.cx, CAVE.cy, CAVE.cz).addScaledVector(dir, caveR(dir) * .97);
      if (top.y < 45) continue;
      const len = rnd(6, 30) * (top.y > 90 ? 1.3 : 1), r = len * rnd(.09, .16);
      put(tites, top.x, top.y, top.z, r, len);
      put(tips, top.x, top.y - len, top.z, r * .16, r * .16);
      DRIP_FROM.push(new THREE.Vector3(top.x, top.y - len, top.z));
    }
    for (let i = 0; i < 110; i++) {
      const a = rnd(0, Math.PI * 2);
      dir.set(Math.cos(a), 0, Math.sin(a));
      const R = rnd(.55, .93) * caveR(dir);
      const len = rnd(5, 22), r = len * rnd(.14, .22);
      const x = CAVE.cx + dir.x * R, z = CAVE.cz + dir.z * R;
      if (Math.hypot(x, z) < 90) continue;   // keep the camera's orbit clear
      put(mites, x, WATER_Y - 2, z, r, len);
    }
    scene.add(tites, tips, mites);
  }

  // ---- crystal clusters on the shore and on the walls; they breathe with the mids and flash on the drop
  const CRYSTALS = [];
  {
    const cols = [0x33ddff, 0x33ff88, 0x33aaff, 0xddff33];
    const dir = new THREE.Vector3(), shardGeo = new THREE.OctahedronGeometry(1, 0);
    for (let c = 0; c < 26; c++) {
      const a = rnd(0, Math.PI * 2), shore = c % 2 === 0;
      dir.set(Math.cos(a), shore ? 0 : rnd(.05, .45), Math.sin(a)).normalize();
      const base = new THREE.Vector3(CAVE.cx, CAVE.cy, CAVE.cz).addScaledVector(dir, caveR(dir) * (shore ? rnd(.6, .85) : rnd(.8, .92)));
      if (shore) { base.y = WATER_Y - 1; const h = Math.hypot(base.x, base.z); if (h < 95) { base.x *= 95 / h; base.z *= 95 / h; } }
      base.y = Math.max(base.y, WATER_Y - 1);
      const col = cols[c % cols.length];
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1, roughness: .2, metalness: .1, transparent: true, opacity: .85 });
      const g = new THREE.Group(); g.position.copy(base);
      if (shore) g.lookAt(base.x, base.y + 10, base.z); else g.lookAt(CAVE.cx, CAVE.cy, CAVE.cz);
      const n = 5 + Math.floor(rnd(0, 6)), s = shore ? rnd(3, 6) : rnd(2.5, 5);
      const shards = new THREE.InstancedMesh(shardGeo, mat, n), one = new THREE.Object3D();
      for (let k = 0; k < n; k++) {
        const h = s * rnd(1.4, 3.4);
        one.rotation.set(rnd(-.6, .6) + Math.PI / 2, rnd(-.6, .6), rnd(-.6, .6));
        one.position.set(rnd(-s, s) * .5, rnd(-s, s) * .5, h * .4); one.scale.set(s * .28, h, s * .28);
        one.updateMatrix(); shards.setMatrixAt(k, one.matrix);
      }
      g.add(shards);
      scene.add(g);
      const light = c % 3 === 0 ? new THREE.PointLight(col, 30, 70, 1.6) : null;
      if (light) { light.position.copy(base).lerp(new THREE.Vector3(CAVE.cx, CAVE.cy, CAVE.cz), .06); scene.add(light); }
      CRYSTALS.push({ mat, light, ph: rnd(0, 6) });
    }
  }

  // ---- glowworms: a starry sky made of light threads on the ceiling
  const worms = (() => {
    const n = 5000, pos = new Float32Array(n * 3), dir = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      dir.set(rnd(-1, 1), rnd(.25, 1), rnd(-1, 1)).normalize();
      const v = new THREE.Vector3(CAVE.cx, CAVE.cy, CAVE.cz).addScaledVector(dir, caveR(dir) * .95);
      pos.set([v.x, v.y, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, color: 0x66ffcc, size: 2.2, transparent: true, opacity: .6, fog: false, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(pts); return pts;
  })();

  // ---- a crack in the ceiling: a cold shaft of light that opens in the breakdown
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(6, 22, 130, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x88ccff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  shaft.position.set(-30, 62, -60); shaft.rotation.z = .12; scene.add(shaft);

  // ---- drops: fall from the stalactite tips, ring the water where they land
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(.35, 6, 4), dropMat = new THREE.MeshBasicMaterial({ color: 0xaaeeff });
  for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; scene.add(m); drops.push({ m, v: 0, on: false }); }
  const drip = () => {
    const d = drops.find(o => !o.on); if (!d || !DRIP_FROM.length) return;
    d.m.position.copy(DRIP_FROM[Math.floor(Math.random() * DRIP_FROM.length)]); d.v = 0; d.on = true; d.m.visible = true;
  };

  // ---- shadow dancers: fires on the shore throw shadows of dancers onto the rock. The dancers are drawn in the shader
  // (capsule figures, posed from the beat count), no footage of people. uPhase = beats, uGather draws them together, uRaise lifts the arms.
  const SHADOWS = [];
  {
    const SPOTS = [[-.8, .16], [.8, .16], [1.3, .22]];
    if (LIVE) SPOTS.push([0, .2]);                           // the back wall, where the screen stands in the track version
    const dir = new THREE.Vector3(), centre = new THREE.Vector3(CAVE.cx, CAVE.cy, CAVE.cz);
    const flameGeo = new THREE.BufferGeometry(), NF = 70;
    flameGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NF * 3), 3));
    SPOTS.forEach(([a, e], n) => {
      const u = { uTime: U.uTime, uFlick: { value: 1 }, uPhase: { value: 0 }, uGather: { value: .2 }, uRaise: { value: .2 }, uGlow: { value: 1 }, uSeed: { value: n * 2.4 + .7 } };
      const mat = new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, fog: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: GLSL_NOISE + `
          uniform float uTime, uFlick, uPhase, uGather, uRaise, uGlow, uSeed; varying vec2 vUv;
          float seg(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - mix(ra, rb, h); }
          // one dancer in his own space: feet at y 0, about 1 high
          float dancer(vec2 p, float ph, float seed){
            float w = sin(3.14159 * ph + seed), b = abs(sin(3.14159 * ph)), sw = .07 * w;
            vec2 hip = vec2(sw, .43 - .05 * (1. - b)), chest = vec2(sw * 1.6 + .03 * sin(1.5708 * ph + seed), hip.y + .26);
            float d = seg(p, hip, chest, .055, .085);
            d = min(d, length(p - chest - vec2(.025 * w, .14)) - .067);
            for (int i = 0; i < 2; i++) {
              float s = float(i) * 2. - 1.;
              float lift = max(0., s * w);                                   // one foot after the other leaves the ground
              vec2 knee = vec2(s * .11 + sw * .5, .23 + lift * .07), foot = vec2(s * .13 + s * lift * .04, .02 + lift * .09);
              d = min(d, min(seg(p, hip + vec2(s * .035, 0.), knee, .05, .032), seg(p, knee, foot, .032, .022)));
              float q = mix(-.9 + 1.0 * sin(3.14159 * ph + seed * 2. + s), 1.15 + .35 * w * s, uRaise);   // upper arm angle from level
              vec2 sh = chest + vec2(s * .085, .02), el = sh + vec2(s * cos(q), sin(q)) * .17;
              float q2 = q + .9 + .6 * sin(6.28318 * ph + seed + s * 2.);
              vec2 hand = el + vec2(s * cos(q2), sin(q2)) * .16;
              d = min(d, min(seg(p, sh, el, .033, .024), seg(p, el, hand, .024, .017)));
              d = min(d, length(p - hand) - .025);
            }
            return d;
          }
          void main(){
            vec2 d0 = (vUv - vec2(.5, .42)) * vec2(1., .9);
            float glow = smoothstep(.5, .05, length(d0) + (fbm(vUv * 3.5 + vec2(0., -uTime * .6)) - .5) * .18) * uFlick;   // the edge flickers like firelight
            float sh = 0.;
            vec2 q = vUv + vec2(sin(vUv.y * 9. + uTime * 3.) * .004, 0.);
            for (int k = 0; k < 3; k++) {
              float f = float(k) - 1.;
              float x = .5 + f * mix(.27, .13, uGather), h = (.52 + .1 * fract(uSeed * .37 + float(k) * .61)) * (1. + .22 * uGather);
              vec2 p = (q - vec2(x, .09 - .02 * abs(f))) / h;
              sh = max(sh, (1. - smoothstep(-.008, .014, dancer(p, uPhase + float(k) * .5 * step(.5, fract(uSeed)), uSeed + float(k) * 2.1))) * (k == 1 ? .96 : .8));
            }
            sh = max(sh, 1. - smoothstep(.06, .11, q.y + .015 * sin(q.x * 23.)));   // the ground they stand on
            vec3 fire = mix(vec3(.9, .28, .05), vec3(1., .62, .2), glow);
            gl_FragColor = vec4(fire * glow * (1. - sh * .94) * uGlow, glow * .95);
          }`
      });
      const W = LIVE ? 140 : 95, H = W;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
      dir.set(Math.sin(a), e, -Math.cos(a)).normalize();
      m.position.copy(centre).addScaledVector(dir, caveR(dir) * .8);    // in front of the bumps of the rock
      m.position.y = Math.max(m.position.y, WATER_Y + H * .5 - 8);
      m.lookAt(centre.x, m.position.y, centre.z);
      scene.add(m);
      // the fire: between the stage and the wall, on the shore under the shadow
      const fp = m.position.clone().lerp(new THREE.Vector3(0, WATER_Y, -5), .35); fp.y = WATER_Y;
      const stones = new THREE.Mesh(new THREE.TorusGeometry(3, 1, 6, 10), stoneMat); stones.rotation.x = Math.PI / 2; stones.position.copy(fp).setY(WATER_Y + .5); scene.add(stones);
      const fire = new THREE.Points(flameGeo.clone(), new THREE.PointsMaterial({ map: DOT, alphaTest: .01, size: 3.2, color: 0xff8a2a, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }));
      fire.position.copy(fp); scene.add(fire);
      const light = new THREE.PointLight(0xff7a2a, 60, 90, 1.5); light.position.copy(fp).setY(WATER_Y + 5); scene.add(light);
      const parts = Array.from({ length: NF }, () => ({ x: rnd(-1.5, 1.5), y: rnd(0, 8), z: rnd(-1.5, 1.5), v: rnd(4, 9) }));
      SHADOWS.push({ u, panel: m, fire, light, parts });
    });
  }

  // ---- bats: they sleep in a side tunnel, pour out once the track has found its groove, circle the stage, and go home in the break
  const BATS = { n: 140, list: [] };
  {
    const tdir = new THREE.Vector3(-1, .08, .15).normalize(), TUNNEL = new THREE.Vector3(CAVE.cx, CAVE.cy, CAVE.cz).addScaledVector(tdir, caveR(tdir) * .86);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(16, 24), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false }));
    hole.position.copy(TUNNEL); hole.lookAt(CAVE.cx, TUNNEL.y, CAVE.cz); scene.add(hole);
    BATS.home = TUNNEL.clone().add(new THREE.Vector3(-20, 0, 0));
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.35, 0, 0, .45, 1.6, 0, .1, 1.6, 0, .1, 0, 0, .45, 1.1, 0, .65], 3));
    wing.computeVertexNormals();
    const batMat = new THREE.MeshBasicMaterial({ color: 0x0b1114, side: THREE.DoubleSide });
    BATS.L = new THREE.InstancedMesh(wing, batMat, BATS.n); BATS.R = new THREE.InstancedMesh(wing, batMat, BATS.n);
    BATS.body = new THREE.InstancedMesh(new THREE.SphereGeometry(.28, 6, 4).scale(1, .8, 1.8), batMat, BATS.n);
    for (const im of [BATS.L, BATS.R, BATS.body]) { im.frustumCulled = false; scene.add(im); }
    for (let i = 0; i < BATS.n; i++) BATS.list.push({
      p: BATS.home.clone().add(new THREE.Vector3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6))), v: new THREE.Vector3(),
      r: rnd(22, 55), h: rnd(10, 42), w: rnd(.25, .5) * (Math.random() < .5 ? -1 : 1), ph: rnd(0, Math.PI * 2), flap: rnd(9, 13), delay: rnd(0, 6),
    });
    BATS.out = 0; BATS.since = 0;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qw = new THREE.Quaternion(), Qf = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), Z = new THREE.Vector3(),
          fwd = new THREE.Vector3(0, 0, 1), goal = new THREE.Vector3(), steer = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
    BATS.update = (t, dt, sec) => {
      const want = sec !== 'break' && A.beatCount >= 32 ? 1 : 0;           // the first 32 beats they sleep
      if (want !== BATS.out) { BATS.out = want; BATS.since = t; }
      const drop = sec === 'drop', speedMax = drop ? 34 : 22;
      BATS.list.forEach((b, i) => {
        const go = BATS.out && t - BATS.since > b.delay * (BATS.out ? 1 : .3);
        if (go || (!BATS.out && t - BATS.since < b.delay * .3)) {
          const a = b.ph + t * b.w * (drop ? 1.8 : 1), r = b.r * (drop ? .7 : 1);
          goal.set(Math.cos(a) * r, b.h + Math.sin(t * 1.3 + b.ph) * 4 + (drop ? A.beat * 3 : 0), Math.sin(a) * r - 5);
        } else goal.copy(BATS.home).add(Z.set(Math.sin(b.ph) * 5, Math.cos(b.ph * 3) * 5, Math.cos(b.ph) * 5));
        steer.subVectors(goal, b.p).multiplyScalar(drop ? 2.4 : 1.6).sub(b.v);
        b.v.addScaledVector(steer, dt * 2.2);
        b.v.add(Z.set(Math.sin(t * 3 + i), Math.cos(t * 2.3 + i * .7), Math.sin(t * 2.7 + i * 1.3)).multiplyScalar(dt * 18));   // flutter
        if (b.v.length() > speedMax) b.v.setLength(speedMax);
        b.p.addScaledVector(b.v, dt);
        const atHome = b.p.distanceTo(BATS.home) < 12;
        Q.setFromUnitVectors(fwd, Z.copy(b.v).normalize().lengthSq() > .5 ? Z : fwd);
        const fl = atHome ? 0 : Math.sin(t * b.flap + b.ph) * .9;
        S.setScalar(atHome ? 0 : 1.6);
        M.compose(b.p, Q, S); BATS.body.setMatrixAt(i, M);
        Qw.setFromAxisAngle(fwd, fl); M.compose(b.p, Qf.copy(Q).multiply(Qw), S); BATS.R.setMatrixAt(i, M);
        Qw.setFromAxisAngle(fwd, Math.PI - fl); M.compose(b.p, Qf.copy(Q).multiply(Qw), S); BATS.L.setMatrixAt(i, M);
      });
      BATS.L.instanceMatrix.needsUpdate = BATS.R.instanceMatrix.needsUpdate = BATS.body.instanceMatrix.needsUpdate = true;
    };
  }

  // ---- the wall's director: the Midjourney clips (media/hoehle/) chosen by the song section, cut on the beat,
  // running slow in the break and fast in the drop; the wall's light colours the cave in the colour of its clip.
  const WALL = { pools: {
      intro: ['tropfen', 'gluehwuermchen'],
      normal: ['malerei', 'kristalle', 'gluehwuermchen', 'tropfen'],
      break: ['gluehwuermchen', 'tropfen'],
      build: ['malerei', 'kristalle'],
      drop: ['lava', 'fraktal', 'kristalle'] },
    every: { intro: 16, normal: 16, break: 16, build: 8, drop: 4 },
    rate: { intro: .7, normal: .85, break: .6, build: 1, drop: 1.3 },
    colours: { lava: 0xff5a1a, fraktal: 0x3a6aff, kristalle: 0x33ccff, gluehwuermchen: 0x33ff99, tropfen: 0x66bbdd, malerei: 0xd2691e, haende: 0xc0502a, feuer: 0xff7a2a },
    phase: '', last: -1, lastCut: 0, cur: null, tint: new THREE.Color(0x3388ff) };
  mediaAuto = false; modeLock = true; PROG.phase = 'hold';          // the island's programme stays out
  WALL.colOf = m => new THREE.Color(m ? WALL.colours[WALL.kind(m)] ?? 0x3388ff : 0x3388ff);
  WALL.kind = m => m.name.replace(/^hoehle\//, '').replace(/_\d+\.mp4$/, '');
  // the sequence (picture colour, fractal colour, next picture colour):
  // clip → it pixelates into a live fractal in the clip's colour → inside the fractal the colour wanders to the next
  // clip's → the next clip comes back out of the pixels. Fractal length in beats per section:
  WALL.fracLen = { intro: 8, normal: 8, break: 8, build: 4, drop: 2 };
  WALL.state = 'clip'; WALL.next = null; WALL.fracT = 0; WALL.fracStart = 0;
  WALL.pick = phase => {
    const own = media.filter(m => m.name.startsWith('hoehle/') && !/feuer_|haende_/.test(m.name));
    const pool = own.filter(m => WALL.pools[phase].includes(WALL.kind(m)) && m !== WALL.cur);
    return (pool.length ? pool : own)[Math.floor(Math.random() * (pool.length || own.length))];
  };
  WALL.show = m => { showMedia(media.indexOf(m)); WALL.cur = m; WALL.lastCut = A.beatCount; screenUniforms.uFlash.value = 0; };
  WALL.toFrac = phase => {                                  // start the fractal, the next clip is chosen now so its colour is known
    WALL.next = WALL.pick(phase); if (!WALL.next) return;
    screenUniforms.uTintA.value.copy(WALL.colOf(WALL.cur)); screenUniforms.uTintB.value.copy(WALL.colOf(WALL.next));
    screenUniforms.uFracMix.value = 0; screenUniforms.uFracZoom.value = 0;
    WALL.state = 'frac'; WALL.fracT = 0; WALL.fracStart = A.beatCount;
    WALL.next.video?.play().catch(() => {});                 // decode the next clip already, so it does not come up black
  };
  WALL.cut = phase => { if (WALL.state === 'clip') WALL.toFrac(phase); };   // a section change starts the fractal at once
  WALL.update = (dt, beatNew) => {
    const phase = A.beatCount < 32 && A.section === 'normal' ? 'intro' : A.section;
    if (!WALL.cur) { const m = WALL.pick(phase); if (m) WALL.show(m); return; }
    if (phase !== WALL.phase) { WALL.phase = phase; WALL.cut(phase); if (phase === 'drop') { screenUniforms.uFlash.value = 1; screenUniforms.uInvert.value = 1; } }
    else if (beatNew && WALL.state === 'clip' && A.beatCount - WALL.lastCut >= WALL.every[phase]) WALL.toFrac(phase);
    const beatLen = 60 / (A.bpm || 125), fl = WALL.fracLen[phase] * beatLen;
    if (WALL.state === 'frac') {
      WALL.fracT += dt;
      // the colour wanders from the old clip's to the new one's over the middle of the fractal
      screenUniforms.uFracMix.value = THREE.MathUtils.smoothstep(WALL.fracT / fl, .25, .75);
      screenUniforms.uFrac.value = Math.min(1, screenUniforms.uFrac.value + dt / Math.min(beatLen * 1.5, fl * .3));
      if (WALL.fracT >= fl * .8 && WALL.next && WALL.cur !== WALL.next) WALL.show(WALL.next);   // swap under the fractal, unseen
      if (WALL.fracT >= fl) { WALL.state = 'clip'; WALL.lastCut = A.beatCount; }
    } else screenUniforms.uFrac.value = Math.max(0, screenUniforms.uFrac.value - dt / Math.min(beatLen * 1.5, fl * .3));
    mediaTarget = WALL.cur ? 1 : 0;                           // no clip yet: no black wall
    if (beatNew && phase === 'drop') screenUniforms.uFlash.value = Math.max(screenUniforms.uFlash.value, .35);
    if (beatNew && phase === 'build' && A.beatCount % 2 === 0) screenUniforms.uFlash.value = Math.max(screenUniforms.uFlash.value, .15 + A.intensity * .3);
    screenUniforms.uTrans.value = 1;
    if (screenUniforms.uFrac.value > 0) screenUniforms.uFracZoom.value += dt * (phase === 'build' ? .5 : phase === 'drop' ? .8 : .15) * (1 + A.bass);
    const v = WALL.cur?.video;
    if (v) v.playbackRate += (WALL.rate[phase] - v.playbackRate) * (1 - Math.exp(-dt * 2));
    // the cave takes the colour of what the wall shows
    const want = WALL.state === 'frac' ? screenUniforms.uTintA.value.clone().lerp(screenUniforms.uTintB.value, screenUniforms.uFracMix.value) : WALL.colOf(WALL.cur);
    WALL.tint.lerp(want, 1 - Math.exp(-dt * 1.5));
    screenGlow.color.copy(WALL.tint); screenGlow.intensity = 60 + A.level * 160;
  };
  screenGlow.distance = 260; screenGlow.position.set(0, 40, -110);

  // ---- places to look at in the hall: a waterfall out of a ceiling crack, a crystal grotto, a lava crack at the back,
  // a rock arch over the lake. Each has its own light, the camera director below visits them.
  const ceilingAt = (x, z) => { const d = new THREE.Vector3(x - CAVE.cx, 260, z - CAVE.cz).normalize(); return new THREE.Vector3(CAVE.cx, CAVE.cy, CAVE.cz).addScaledVector(d, caveR(d) * .97); };
  const POI = { wf: new THREE.Vector3(-175, WATER_Y, -230), grotto: new THREE.Vector3(215, WATER_Y, -175), lava: new THREE.Vector3(60, WATER_Y, -320), dj: new THREE.Vector3(0, 6.5, 0) };
  const WF = {};
  {
    // the waterfall: three crossed sheets of falling streaks, mist at the foot, rings on the water
    const top = ceilingAt(POI.wf.x, POI.wf.z), h = top.y - WATER_Y;
    WF.mat = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uBass: U.uBass, uFlow: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: GLSL_NOISE + `
        uniform float uTime, uBass, uFlow; varying vec2 vUv;
        void main(){
          float x = vUv.x, y = vUv.y;
          float streak = fbm(vec2(x * 14., y * 2. + uTime * 1.6 * uFlow)) * fbm(vec2(x * 31. + 3., y * 4. + uTime * 2.3 * uFlow));
          float edge = smoothstep(0., .25, x) * smoothstep(1., .75, x) * (.6 + .4 * smoothstep(0., .15, 1. - y));
          float a = smoothstep(.12, .45, streak) * edge;
          vec3 c = mix(vec3(.25, .65, .75), vec3(.9, 1., 1.), streak) * (1. + uBass * .4);
          gl_FragColor = vec4(c * a * .9, a);
        }`
    });
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(14 + i * 3, h), WF.mat);
      m.position.set(POI.wf.x, WATER_Y + h / 2, POI.wf.z); m.rotation.y = i * Math.PI / 3; scene.add(m);
    }
    const n = 260, pos = new Float32Array(n * 3);
    WF.mist = Array.from({ length: n }, () => ({ x: rnd(-6, 6), y: rnd(0, 18), z: rnd(-6, 6), v: rnd(2, 6), a: rnd(0, 6.3) }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    WF.pts = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, size: 4, color: 0xaaddee, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
    WF.pts.position.copy(POI.wf); scene.add(WF.pts);
    const light = new THREE.PointLight(0x66ccdd, 70, 160, 1.4); light.position.copy(POI.wf).add(new THREE.Vector3(0, 12, 20)); scene.add(light); WF.light = light;
    // the light shaft from the crack falls with the water
    shaft.position.set(POI.wf.x, WATER_Y + h / 2, POI.wf.z); shaft.rotation.z = 0; shaft.scale.set(1.6, h / 130, 1.6);
  }
  const GROTTO = { mats: [], lights: [] };
  {
    // giant crystals leaning out of the rock, a few lights inside
    for (let i = 0; i < 11; i++) {
      const hgt = rnd(18, 58), r = rnd(2.5, 7);
      const col = [0x33ddff, 0x33ff99, 0x3399ff][i % 3];
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .8, roughness: .15, metalness: .1, transparent: true, opacity: .88 });
      const geo = new THREE.CylinderGeometry(0, r, hgt, 6, 1); geo.translate(0, hgt / 2, 0);
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(POI.grotto).add(new THREE.Vector3(rnd(-28, 28), -2, rnd(-28, 28)));
      m.rotation.set(rnd(-.45, .45), rnd(0, 6), rnd(-.45, .45));
      scene.add(m); GROTTO.mats.push(mat);
    }
    for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0x33ccff, 90, 150, 1.4); l.position.copy(POI.grotto).add(new THREE.Vector3(i ? 15 : -15, 20, 10)); scene.add(l); GROTTO.lights.push(l); }
  }
  const LAVA = {};
  {
    // a rock shelf at the back with a glowing crack that flows and swells with the bass, embers rising
    const shelf = new THREE.Mesh(new THREE.CylinderGeometry(70, 80, 6, 24), new THREE.MeshStandardMaterial({ color: 0x1a1714, roughness: .95, flatShading: true }));
    shelf.position.copy(POI.lava).setY(WATER_Y + 1); scene.add(shelf);
    LAVA.mat = new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uBass: U.uBass, uBeat: U.uBeat }, transparent: true, depthWrite: false, fog: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: GLSL_NOISE + `
        uniform float uTime, uBass, uBeat; varying vec2 vUv;
        void main(){
          vec2 p = vUv - .5;
          float path = .06 * sin(p.x * 13.) + .03 * sin(p.x * 31. + 1.) + .05 * (fbm(vec2(p.x * 6., 1.)) - .5);
          float w = .018 + .03 * fbm(vec2(p.x * 9., 3.)) + uBass * .02;
          float crack = smoothstep(w, w * .2, abs(p.y - path)) * smoothstep(.5, .4, abs(p.x));
          float flow = fbm(vec2(p.x * 20. - uTime * .8, p.y * 30.));
          vec3 c = mix(vec3(.9, .15, .02), vec3(1., .75, .25), flow) * (1.4 + uBass * 1.5 + uBeat * .5);
          float glow = exp(-abs(p.y - path) * 22.) * .35 * smoothstep(.5, .3, abs(p.x));
          gl_FragColor = vec4(c * (crack + glow), crack + glow);
        }`
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), LAVA.mat);
    plate.rotation.x = -Math.PI / 2; plate.position.copy(POI.lava).setY(WATER_Y + 4.1); scene.add(plate);
    const n = 160, pos = new Float32Array(n * 3);
    LAVA.embers = Array.from({ length: n }, () => ({ x: rnd(-50, 50), y: rnd(0, 40), z: rnd(-8, 8), v: rnd(3, 9) }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    LAVA.pts = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, size: 1.6, color: 0xff7a2a, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending }));
    LAVA.pts.position.copy(POI.lava).setY(WATER_Y + 4); scene.add(LAVA.pts);
    LAVA.light = new THREE.PointLight(0xff5a1a, 140, 220, 1.3); LAVA.light.position.copy(POI.lava).setY(WATER_Y + 14); scene.add(LAVA.light);
  }
  {
    // a natural rock arch over the lake in front of the stage; the camera flies through underneath
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-85, WATER_Y - 4, 78), new THREE.Vector3(0, 92, 70), new THREE.Vector3(85, WATER_Y - 4, 62));
    const geo = new THREE.TubeGeometry(curve, 60, 7, 10);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + rnd(-.12, .12); p.setXYZ(i, p.getX(i) + rnd(-1, 1), p.getY(i) * (1 + rnd(-.02, .02)), p.getZ(i) + rnd(-1, 1)); }
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, stoneMat));
  }
  const updatePOI = (t, dt, sec) => {
    WF.mat.uniforms.uFlow.value = sec === 'break' ? .6 : 1;
    const mp = WF.pts.geometry.attributes.position;
    WF.mist.forEach((q, i) => { q.y += q.v * dt; q.a += dt * .3; if (q.y > 20) { q.y = 0; q.x = rnd(-6, 6); q.z = rnd(-6, 6); } mp.setXYZ(i, q.x * (1 + q.y * .25) + Math.sin(q.a) * 2, q.y, q.z * (1 + q.y * .25)); });
    mp.needsUpdate = true;
    if (Math.random() < dt * 6) ripple(POI.wf.x + rnd(-8, 8), POI.wf.z + rnd(-8, 8), 1.3);
    const k = (sec === 'break' ? .4 : .8) + A.mid * 1.5 + flash * 2;
    for (const m of GROTTO.mats) m.emissiveIntensity = k;
    for (const l of GROTTO.lights) l.intensity = 40 + k * 60;
    LAVA.light.intensity = 80 + A.bass * 220 + A.beat * 60;
    const ep = LAVA.pts.geometry.attributes.position;
    LAVA.embers.forEach((q, i) => { q.y += q.v * dt * (1 + A.bass * 1.5); if (q.y > 45) { q.y = 0; q.x = rnd(-50, 50); } ep.setXYZ(i, q.x + Math.sin(t + i) * 1.5, q.y, q.z); });
    ep.needsUpdate = true;
  };

  // ---- the camera director: a shot per stretch of music, cut on the bar, the shot list depends on the section
  const CAM = { shot: null, start: 0, startT: 0, len: 16, a0: 0 };
  {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = k => k * k * (3 - 2 * k);
    const batsCentre = () => { const c = V(0, 0, 0); let n = 0; for (const b of BATS.list) if (b.p.distanceTo(BATS.home) > 12) { c.add(b.p); n++; } return n ? c.divideScalar(n) : POI.dj.clone().add(V(0, 20, 0)); };
    const shadowAt = i => SHADOWS[i] ? scene.children.filter(o => o.material?.uniforms?.uFlick)[i].position : POI.dj;
    CAM.shots = {
      wide:      (s, k, p, l) => { p.lerpVectors(V(-30, 70, 235), V(40, 55, 205), ease(k)); l.set(0, 25, -110); },
      orbitDJ:   (s, k, p, l) => { const a = CAM.a0 + s * .22, R = 30 - k * 8; p.set(Math.sin(a) * R, 10 + Math.sin(s * .5) * 2, Math.cos(a) * R); l.copy(POI.dj); },
      orbitFast: (s, k, p, l) => { const a = CAM.a0 + s * .7, R = 22 + Math.sin(s * 1.3) * 4; p.set(Math.sin(a) * R, 7 + Math.sin(s * 2) * 3, Math.cos(a) * R); l.copy(POI.dj); },
      crane:     (s, k, p, l) => { p.set(28, 2 + ease(k) * 80, 48 - k * 12); l.lerpVectors(POI.dj, V(0, 0, -80), ease(k)); },
      waterSkim: (s, k, p, l) => { p.lerpVectors(V(70, 1.4, 245), V(18, 2.2, 42), ease(k)); l.set(0, 9, -30); },
      // crystals stays in front of the wall's plane (z -125): its back is black
      crystals:  (s, k, p, l) => { p.lerpVectors(POI.grotto.clone().add(V(-95, 14, 105)), POI.grotto.clone().add(V(-75, 28, 62)), ease(k)); l.lerpVectors(POI.grotto.clone().add(V(0, 22, 0)), POI.dj, THREE.MathUtils.smoothstep(k, .65, 1)); },
      waterfall: (s, k, p, l) => { p.lerpVectors(POI.wf.clone().add(V(100, 10, 130)), POI.wf.clone().add(V(48, 16, 62)), ease(k)); l.copy(POI.wf).add(V(0, 35 + k * 15, 0)); },
      lava:      (s, k, p, l) => { p.lerpVectors(POI.lava.clone().add(V(-60, 12, -40)), POI.lava.clone().add(V(55, 16, -30)), ease(k)); l.lerpVectors(POI.lava, POI.grotto.clone().setY(25), THREE.MathUtils.smoothstep(k, .35, 1)); },   // not towards the stage: from back here the wall shows its black back
      arch:      (s, k, p, l) => { p.lerpVectors(V(0, 16, 175), V(0, 11, 26), ease(k)); l.copy(POI.dj); },
      ceiling:   (s, k, p, l) => { const a = s * .05; p.set(Math.sin(a) * 45, 22, Math.cos(a) * 45 + 20); l.set(p.x + Math.sin(s * .08) * 40, 140, p.z - 50); },
      shadows:   (s, k, p, l) => { p.set(-18 + k * 36, 16, 34); l.lerpVectors(shadowAt(0), shadowAt(1), ease(k)); },
      bats:      (s, k, p, l) => { const c = batsCentre(); p.copy(c).add(V(Math.sin(s * .35) * 28, 9, Math.cos(s * .35) * 28)); l.copy(c); },
    };
    CAM.pools = {
      intro:  ['wide', 'ceiling', 'waterSkim'],
      normal: ['orbitDJ', 'crystals', 'waterfall', 'shadows', 'lava', 'arch', 'crane', 'wide'],
      break:  ['ceiling', 'waterfall', 'waterSkim', 'wide'],
      build:  ['crane', 'arch', 'orbitDJ'],
      drop:   ['orbitFast', 'bats', 'crystals', 'lava', 'arch'] };
    CAM.lens = { intro: 16, normal: 16, break: 16, build: 8, drop: 8 };
    CAM.cut = (phase, t) => {
      const pool = CAM.pools[phase].filter(n => n !== CAM.name && (n !== 'bats' || BATS.out));
      CAM.name = pool[Math.floor(Math.random() * pool.length)];
      CAM.shot = CAM.shots[CAM.name]; CAM.start = A.beatCount; CAM.startT = t; CAM.len = CAM.lens[phase]; CAM.a0 = Math.random() * 6.3;
      REGIE.camCut = true;
    };
    const shake = new THREE.Vector3();
    REGIE.camFn = (p, l) => {
      if (!CAM.shot) return;
      const t = clock.elapsedTime, s = t - CAM.startT, k = Math.min(1, s / (CAM.len * 60 / (A.bpm || 125)));
      CAM.shot(s, k, p, l);
      if (A.section === 'drop') p.add(shake.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(A.bass * .9));   // the kick shakes the camera
    };
    CAM.update = (t, phase, beatNew) => {
      if (camMode === 'auto') { camMode = 'shot'; controls.enabled = false; }   // the cave runs its own camera; C still frees it
      if (camMode !== 'shot') return;
      if (!CAM.shot || phase !== CAM.phase) { CAM.phase = phase; CAM.cut(phase, t); return; }
      if (beatNew && A.beatCount % 4 === 0 && A.beatCount - CAM.start >= CAM.len) CAM.cut(phase, t);
    };
  }

  window.__cave = { CAM, POI, WALL, SHADOWS, CRYSTALS, BATS, worms };   // for the console, testing and the live stage (16h)
  island.position.y = 0;
  let lastBeat = -1, hiAvg = 0, dripAcc = 0, flash = 0, worm = .6;
  updaters.push((t, dt) => {
    island.position.y = 0; island.rotation.y = 0;            // the platform stands on its pillar, it does not float
    const sec = A.section, beatNew = A.beatCount !== lastBeat; lastBeat = A.beatCount;
    // kick → the stalactite tips
    tipMat.color.setHSL(.08, 1, .08 + A.bass * .35 + A.beat * .15);
    // highs above their running average → drops
    hiAvg += (A.high - hiAvg) * (1 - Math.exp(-dt * 1.5));
    dripAcc += dt * (sec === 'break' ? 1.2 : 2 + Math.max(0, A.high - hiAvg) * 60);
    while (dripAcc > 1) { drip(); dripAcc -= 1; }
    if (beatNew && A.beatCount % 2 === 1) drip();            // one on every offbeat as well
    for (const d of drops) {
      if (!d.on) continue;
      d.v += 60 * dt; d.m.position.y -= d.v * dt;
      if (d.m.position.y <= WATER_Y) {
        d.on = false; d.m.visible = false;
        ripple(d.m.position.x, d.m.position.z, .6 + Math.random() * .6);
      }
    }
    // the beat rings the water around the platform in the drop
    if (beatNew && sec === 'drop') ripple(rnd(-20, 20), rnd(-20, 20), 2.2);
    // crystals: mids, and a flash on every beat of the drop
    if (beatNew && sec === 'drop') flash = 1;
    flash *= Math.exp(-dt * 6);
    for (const c of CRYSTALS) {
      const k = (sec === 'break' ? .12 : .3) + A.mid * .8 + flash * 1.4 + Math.sin(t * .7 + c.ph) * .08;
      c.mat.emissiveIntensity = k;
      if (c.light) c.light.intensity = 10 + k * 30;
    }
    // glowworms take over in the break, the shaft opens
    const wWant = sec === 'break' ? 1 : sec === 'build' ? .7 : .45;
    worm += (wWant - worm) * (1 - Math.exp(-dt * .8));
    worms.material.opacity = worm * (.85 + A.high * .4);
    // the fires flicker with the bass, the shadow dancers run at the track's tempo
    for (const sh of SHADOWS) {
      const f = .8 + .15 * Math.sin(t * 11 + sh.u.uSeed.value * 3) * Math.sin(t * 7.3) + A.bass * .35 + (sec === 'break' ? .15 : 0);
      sh.u.uFlick.value = f; sh.light.intensity = 40 + f * 50;
      const pos = sh.fire.geometry.attributes.position;
      sh.parts.forEach((q, i) => { q.y += q.v * dt * (1 + A.bass); if (q.y > 9) { q.y = 0; q.x = rnd(-1.5, 1.5); q.z = rnd(-1.5, 1.5); }
        const k = 1 - q.y / 9; pos.setXYZ(i, q.x * k, q.y + 1, q.z * k); });
      pos.needsUpdate = true;
      sh.u.uPhase.value = A.beatCount + Math.min(1, Math.max(0, A.phase || 0));
      sh.u.uRaise.value = sec === 'drop' ? .85 : sec === 'build' ? A.intensity * .7 : .15;
      sh.u.uGather.value = sec === 'drop' || sec === 'build' ? A.intensity : .15;
    }
    BATS.update(t, dt, sec);
    WALL.update(dt, beatNew);
    updatePOI(t, dt, sec);
    CAM.update(t, A.beatCount < 32 && sec === 'normal' ? 'intro' : sec, beatNew);
    shaft.material.opacity += ((sec === 'break' ? .18 : .02) - shaft.material.opacity) * (1 - Math.exp(-dt * .7));
  });
}
