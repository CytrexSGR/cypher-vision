// Cypher Vision · 16h-hoehle-live (classic script, ?welt=hoehle&stream=1): the cave as the home of the drum circle.
// A fire in the middle of the rock platform, 16 standing stones around it (one per 16th of the bar), 8 log drums and toms with
// drummers that pass the figure from drum to drum, shadows of dancers on the rock (13-welt-hoehle).
// groove: stones run with the bar, the fire breathes with the bass · break: embers, crystals, mushrooms, drips ·
// build: the shadows gather, the stones fill up · drop: the whole circle burns.
{
  const C = window.__cave, S = window.STREAM;
  // the island stage, the DJ, the screen and the truss are not part of a drum circle
  for (const p of ['04-screen', '06-stage-dj', '07-world', '08e-dance', '09c-logo']) for (const o of [...(PART_ADDED[p]?.scene || []), ...(PART_ADDED[p]?.island || [])]) o.visible = false;
  island.userData.rim.visible = false;
  C.WALL.update = () => {};

  const N = 16, ND = 8, RS = 12.5, RD = 19, TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;
  const root = new THREE.Group(); scene.add(root);
  const o = new THREE.Object3D(), tc = new THREE.Color();
  const inst = (geo, mat, n, colour) => {
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; root.add(m);
    if (colour) for (let i = 0; i < n; i++) m.setColorAt(i, tc.set(0x000000));
    return m;
  };
  const put = (m, i, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  };
  // angle 0 = front (towards +z), the bar runs clockwise seen from above
  const angS = i => Math.PI + i / N * TAU, angD = i => Math.PI + (i + .5) / ND * TAU;

  // ---- colours of a chapter: low hits, mid hits, high hits, stone light of the cave, mushrooms
  const PALS = [
    [0xff6a1a, 0xffb02a, 0x66ffd8, 0x33ddff, 0x44ffbb], [0xff3b1a, 0xff8a3a, 0xc8ff5a, 0x33ff88, 0x99ff44],
    [0xff7a22, 0xff3d7a, 0x8ab4ff, 0x7a66ff, 0xc277ff], [0xffaa22, 0xe85a20, 0xffffcc, 0x2fd0c0, 0xff9a55],
    [0xff5522, 0x3affb0, 0x66ccff, 0x3388ff, 0x33ddff]].map(p => p.map(c => new THREE.Color(c)));
  const pal = PALS[0].map(c => c.clone());
  let palGoal = PALS[0], detail = 0, turn = 1;

  // ---- floor: earth, the light of the fire, a pool of light before every stone and drum, a painted spiral in one kind of chapter
  const floorU = { uTime: U.uTime, uLv: { value: new Float32Array(N) }, uCol: { value: Array.from({ length: N }, () => new THREE.Color()) },
    uDr: { value: new Float32Array(ND) }, uFire: { value: .6 }, uBurn: { value: 0 }, uSpiral: { value: 0 }, uMid: { value: new THREE.Color() } };
  {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(29.5, 96), new THREE.ShaderMaterial({
      uniforms: floorU,
      vertexShader: `varying vec2 vP; void main(){ vP = vec2(position.x, -position.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: GLSL_NOISE + `
        uniform float uTime, uLv[16], uDr[8], uFire, uBurn, uSpiral; uniform vec3 uCol[16], uMid; varying vec2 vP;
        void main(){
          float r = length(vP), a = atan(vP.x, vP.y);
          float n = fbm(vP * .35), crack = smoothstep(.03, 0., abs(fbm(vP * .16 + 4.) - .5));
          vec3 base = vec3(.055, .038, .03) * (.5 + n) * (1. - crack * .6);
          vec3 c = base * (.7 + uFire * 7. * exp(-r * .09));
          c += vec3(1., .36, .08) * uFire * .22 * exp(-r * .2);
          for (int i = 0; i < 16; i++) {
            float an = 3.14159265 + float(i) / 16. * 6.2831853;
            vec2 q = vP - vec2(sin(an), cos(an)) * 10.6;
            c += uCol[i] * uLv[i] * exp(-dot(q, q) * .42) * (.45 + n * .5);
            vec2 dir = vec2(sin(an), cos(an)); float along = dot(vP, dir), side = abs(dot(vP, vec2(dir.y, -dir.x)));
            c += uCol[i] * uLv[i] * smoothstep(.16, .03, side) * smoothstep(4.5, 7., along) * smoothstep(10.6, 8., along) * .5;   // a ray from the fire to the stone
          }
          for (int i = 0; i < 8; i++) {
            float an = 3.14159265 + (float(i) + .5) / 8. * 6.2831853;
            float d = length(vP - vec2(sin(an), cos(an)) * 19.);
            c += uMid * uDr[i] * (exp(-d * d * .14) * .22 + exp(-abs(d - 2.6 - (1. - uDr[i]) * 2.6) * 3.) * .3);
          }
          float ring = exp(-abs(r - 15.8) * 4.) + exp(-abs(r - 24.6) * 3.);
          c += vec3(1., .4, .08) * ring * (.03 + uBurn * (.35 + .45 * fbm(vec2(a * 6., r - uTime * 2.))));
          float sp = smoothstep(.12, 0., abs(fract(r * .22 - a / 6.2831853 * 3.) - .5) - .02) * smoothstep(3.5, 6., r) * smoothstep(28., 22., r);
          c += uMid * sp * uSpiral * (.05 + uFire * .07) * (.4 + n);
          gl_FragColor = vec4(c, 1.);
        }`
    }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = .04; root.add(floor);
  }

  // ---- 16 standing stones with painted signs on the inner face
  const stones = inst((() => {
    const g = new THREE.DodecahedronGeometry(1, 1), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .13 * Math.sin(v.x * 7 + v.y * 4) + .1 * Math.sin(v.z * 9 - v.y * 6);
      p.setXYZ(i, v.x * k * (1 - .25 * v.y), v.y * k, v.z * k); }
    g.computeVertexNormals(); return g;
  })(), new THREE.MeshStandardMaterial({ color: 0x4a423e, roughness: .95, flatShading: true }), N);
  const STROKES = 5, runes = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), N * STROKES, true);
  const stoneH = [];
  for (let i = 0; i < N; i++) {
    const a = angS(i), big = i % 4 === 0, h = big ? 2.9 : 1.9 + (i % 2 ? 0 : .35), w = big ? 1.35 : 1;
    stoneH.push(h * 2 - .3);
    put(stones, i, Math.sin(a) * RS, h - .25, Math.cos(a) * RS, a, w, h, .75);
    for (let k = 0; k < STROKES; k++) {   // a sign of its own for every stone: one spine, four strokes across
      const lx = k ? rnd(-.3, .3) * w : 0, ly = k ? h * (.55 + k * .24) : h * 1.05, R = RS - .93;
      put(runes, i * STROKES + k, Math.sin(a) * R + Math.cos(a) * lx, ly, Math.cos(a) * R - Math.sin(a) * lx, a,
        k ? rnd(.35, .8) * w : .11, k ? .11 : h * .9, .1, 0, k ? rnd(-.8, .8) : 0);
    }
  }
  const caps = inst(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), N, true);
  for (let i = 0; i < N; i++) { const a = angS(i); put(caps, i, Math.sin(a) * RS, stoneH[i] + .05, Math.cos(a) * RS, a, .32, .14, .32); }

  // ---- 8 drums (four toms standing, four log drums lying) and their drummers as dark figures
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a2f14, roughness: .7, flatShading: true });
  const toms = inst(new THREE.LatheGeometry([[0, 0], [1.3, 0], [1.75, 1], [2, 2.3], [1.85, 3.1], [0, 3.1]].map(p => new THREE.Vector2(...p)), 16), wood, ND / 2);
  const logs = inst(new THREE.CylinderGeometry(1.25, 1.25, 4.6, 14).rotateZ(Math.PI / 2), wood, ND / 2);
  const heads = inst(new THREE.CylinderGeometry(1, 1, .12, 32), new THREE.MeshBasicMaterial({ toneMapped: false }), ND, true);
  const rims = inst(new THREE.TorusGeometry(1, .09, 8, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb08a5a, roughness: .6 }), ND);
  const skin = new THREE.MeshStandardMaterial({ color: 0x0b0706, roughness: 1 });
  const limb = new THREE.CapsuleGeometry(1, 1, 3, 8);                       // unit capsule: height 3, radius 1
  const bodies = inst(limb, skin, ND), skulls = inst(new THREE.SphereGeometry(1, 12, 10), skin, ND), arms = inst(limb, skin, ND * 4);
  const drumHit = new Float32Array(ND);
  const A0 = new THREE.Vector3(), A1 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3();
  const bone = (i, r) => {   // a capsule from A0 to A1
    const len = AX.subVectors(A1, A0).length(); o.position.copy(A0).addScaledVector(AX, .5); o.quaternion.setFromUnitVectors(Y, AX.divideScalar(len)); o.scale.set(r, len / 2, r);
    o.updateMatrix(); arms.setMatrixAt(i, o.matrix);
  };
  const local = (v, a, r, x, y) => v.set(Math.sin(a) * r + Math.cos(a) * x, y, Math.cos(a) * r - Math.sin(a) * x);
  for (let i = 0; i < ND; i++) {
    const a = angD(i), x = Math.sin(a) * RD, z = Math.cos(a) * RD;
    if (i % 2) put(logs, i >> 1, x, 1.2, z, a); else put(toms, i >> 1, x, 0, z, a);
    put(rims, i, x, i % 2 ? 2.46 : 3.1, z, a, i % 2 ? 1.25 : 1.85);
  }
  const drummers = (t, beat) => {
    for (let i = 0; i < ND; i++) {
      const a = angD(i), h = drumHit[i], top = i % 2 ? 2.5 : 3.16, x = Math.sin(a) * RD, z = Math.cos(a) * RD, bob = Math.sin(beat * Math.PI + i) * .1;
      put(heads, i, x, top - h * .12, z, a, i % 2 ? 1.2 : 1.8, 1, i % 2 ? 1.2 : 1.8);
      put(bodies, i, Math.sin(a) * (RD + 3.1), 2.3 + bob, Math.cos(a) * (RD + 3.1), a, .85, 1.05, .65, -.22 - h * .08);
      put(skulls, i, Math.sin(a) * (RD + 2.65), 4.55 + bob - h * .15, Math.cos(a) * (RD + 2.65), a, .62);
      for (let s = 0; s < 2; s++) {
        const sx = s ? 1 : -1, up = clamp((1 - h) * (.5 + .5 * Math.sin(beat * Math.PI * 2 + s * Math.PI + i)), 0, 1);
        local(A0, a, RD + 2.8, sx * .8, 3.4 + bob); local(A1, a, RD + 2.1, sx * 1.5, 2.9 + up * .9); bone(i * 4 + s * 2, .24);
        A0.copy(A1); local(A1, a, RD + .8, sx * .8, top + .25 + up * 2); bone(i * 4 + s * 2 + 1, .18);
      }
    }
    heads.instanceMatrix.needsUpdate = bodies.instanceMatrix.needsUpdate = skulls.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true;
  };

  // ---- flames: one instanced billboard shader for the fire (0..4), the stones (5..20) and the drums (21..28)
  const NF = 5 + N + ND, flameSize = new Float32Array(NF * 2), flameAttr = new THREE.InstancedBufferAttribute(flameSize, 2).setUsage(THREE.DynamicDrawUsage);
  const flames = (() => {
    const g = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
    g.setAttribute('aSize', flameAttr);
    const m = inst(g, new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec2 aSize; uniform float uTime; varying vec2 vUv; varying float vS, vK;
        void main(){ vUv = uv; vS = float(gl_InstanceID) * 3.7; vK = clamp(aSize.y * .7, 0., 1.);
          vec4 c = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
          vec3 up = normalize((modelViewMatrix * vec4(0., 1., 0., 0.)).xyz);
          vec3 right = normalize(cross(up, vec3(0., 0., 1.)) + vec3(1e-4, 0., 0.));
          gl_Position = projectionMatrix * vec4(c.xyz + right * position.x * aSize.x + up * position.y * aSize.y + vec3(0., 0., .3), 1.); }`,
      fragmentShader: GLSL_NOISE + `uniform float uTime; varying vec2 vUv; varying float vS, vK;
        void main(){
          float y = vUv.y, n = fbm(vec2(vUv.x * 3.2 + vS, y * 2.6 - uTime * 2.2)), m = fbm(vec2(vUv.x * 7. + vS, y * 5. - uTime * 3.6));
          float x = vUv.x - .5 + (n - .5) * .34 * y + (m - .5) * .12;
          float w = .42 * sqrt(smoothstep(0., .16, y)) * pow(max(0., 1. - y), .7);
          float f = smoothstep(w, w * .25, abs(x)) * smoothstep(.0, .5, n + .55 - y);
          vec3 c = mix(vec3(.75, .09, .01), vec3(1., .5, .07), smoothstep(.1, .75, f * (1. - y * .6)));
          c = mix(c, vec3(1., .8, .4), smoothstep(.72, 1., f * (1. - y)));
          gl_FragColor = vec4(c, f * vK * .8);
        }`
    }), NF);
    for (let i = 0; i < NF; i++) {
      if (i < 5) { const a = i / 4 * TAU; put(m, i, i ? Math.sin(a) * 1.5 : 0, .5, i ? Math.cos(a) * 1.5 : 0); }
      else if (i < 5 + N) { const k = i - 5, a = angS(k); put(m, i, Math.sin(a) * RS, stoneH[k], Math.cos(a) * RS); }
      else { const a = angD(i - 5 - N) + TAU / ND / 2; put(m, i, Math.sin(a) * 25.5, .1, Math.cos(a) * 25.5); }
    }
    return m;
  })();
  // the fire bed: a ring of stones, crossed logs, glowing coals
  const coals = inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), 40, true);
  const coalK = Array.from({ length: 40 }, () => rnd(.35, 1));
  for (let i = 0; i < 40; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 2.6; put(coals, i, Math.sin(a) * r, .3 + (2.6 - r) * .2, Math.cos(a) * r, a, rnd(.2, .55), rnd(.15, .35)); }
  const pit = inst(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x3a302b, roughness: 1, flatShading: true }), 14);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; put(pit, i, Math.sin(a) * 3.6, .35, Math.cos(a) * 3.6, a * 3, .85, rnd(.5, .75), .65); }
  const sticks = inst(new THREE.CylinderGeometry(.28, .34, 5, 7).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x241208, emissive: 0x3a1002, roughness: 1 }), 5);
  for (let i = 0; i < 5; i++) put(sticks, i, 0, .8, 0, i / 5 * Math.PI, 1, 1, 1, 0, .2);
  const fireLight = new THREE.PointLight(0xff7a2a, 200, 90, 1.4); fireLight.position.set(0, 6, 0); root.add(fireLight);

  // ---- sparks and embers
  const NE = 500, ePos = new Float32Array(NE * 3), eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3).setUsage(THREE.DynamicDrawUsage));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, size: .42, color: 0xff9a3a, transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending }));
  embers.frustumCulled = false; root.add(embers);
  const eP = Array.from({ length: NE }, () => ({ a: rnd(0, TAU), r: rnd(0, 2.4), y: rnd(0, 30), v: rnd(.4, 1), w: rnd(-1, 1) }));

  // ---- mushrooms at the edge of the platform: they wake in the break
  const NM = 70, stems = inst(new THREE.CylinderGeometry(.6, 1, 1, 7).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0x8a8272, roughness: .9 }), NM);
  const hats = inst(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI * .55), new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide }), NM, true);
  const mush = [], CLUSTERS = [.4, 1.35, 2.3, 3.6, 4.55, 5.6, 2.9];
  for (let i = 0; i < NM; i++) {
    const c = CLUSTERS[i % CLUSTERS.length], a = c + rnd(-.13, .13), r = rnd(25.6, 28.8), h = rnd(.5, i < 7 ? 4 : 2.2), w = h * rnd(.35, .6);
    const x = Math.sin(a) * r, z = Math.cos(a) * r, lean = rnd(-.15, .15);
    put(stems, i, x, 0, z, a, w * .22, h, w * .22, 0, lean);
    put(hats, i, x - Math.sin(lean) * h * Math.cos(a), h - w * .25, z + Math.sin(lean) * h * Math.sin(a), a, w, w * .7, w, 0, lean);
    mush.push({ k: rnd(.5, 1), ph: rnd(0, TAU) });
  }

  // ---- drips of water onto the platform, each rings where it lands
  const NW = 28, wet = inst(new THREE.SphereGeometry(.14, 6, 5).scale(1, 2.6, 1), new THREE.MeshBasicMaterial({ color: 0xbfefff }), NW);
  const ripples = inst(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), NW, true);
  const water = Array.from({ length: NW }, () => ({ x: 0, y: -1, z: 0, v: 0, age: 9 }));
  let dripAcc = 0;

  // ---- the shaft of light from a hole in the ceiling: its colour follows the real time of day
  const SKY = [[0, 0x3355aa], [5, 0x445a9a], [7, 0xff9a77], [10, 0xffe2b0], [16, 0xffe2b0], [19, 0xff6a33], [21, 0x4a4aa8], [24, 0x3355aa]].map(([h, c]) => [h, new THREE.Color(c)]);
  const skyCol = new THREE.Color();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 15, 120, 40, 1, true), new THREE.ShaderMaterial({
    uniforms: { uCol: { value: skyCol }, uA: { value: 0 }, uTime: U.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 w = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = -w.xyz; gl_Position = projectionMatrix*w; }`,
    fragmentShader: GLSL_NOISE + `uniform vec3 uCol; uniform float uA, uTime; varying vec2 vUv; varying vec3 vN, vV;
      void main(){ float soft = pow(abs(dot(normalize(vN), normalize(vV))), 2.);
        float a = uA * soft * smoothstep(1., .5, vUv.y) * smoothstep(0., .25, vUv.y) * (.6 + .7 * noise(vec2(vUv.x * 30. + uTime * .08, 1.)));
        gl_FragColor = vec4(uCol, a); }`
  }));
  beam.position.set(0, 56, -6); root.add(beam);
  const hemi = scene.children.find(c => c.isHemisphereLight);

  // ---- fireflies circling the drummers (one kind of chapter)
  const NL = 120, lPos = new Float32Array(NL * 3), lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3).setUsage(THREE.DynamicDrawUsage));
  const flies = new THREE.Points(lGeo, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, size: .7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  flies.frustumCulled = false; root.add(flies);
  const bats = C.BATS.update;
  C.BATS.update = (t, dt, sec) => bats(t, dt, detail === 2 ? sec : 'break');   // bats only in their own kind of chapter

  // ---- onsets: the rise of the spectrum in three bands (texture row of 01-audio: low to 170 Hz, mid to 2 kHz, high above)
  const BANDS = [[1, 40], [40, 170], [170, 440]], prev = new Float32Array(440), peak = [.02, .02, .02], on = [0, 0, 0], quiet = [0, 0, 0];
  const onsets = dt => {
    for (let b = 0; b < 3; b++) {
      const [from, to] = BANDS[b]; let f = 0;
      for (let i = from; i < to; i++) { const v = audioData[i] / 255; if (v > prev[i]) f += v - prev[i]; prev[i] = v; }
      f /= to - from;
      peak[b] = Math.max(.015, f, peak[b] * Math.exp(-dt * .35)); quiet[b] += dt;
      on[b] = f / peak[b] > .45 && quiet[b] > .09 ? f / peak[b] : 0;
      if (on[b]) quiet[b] = 0;
    }
  };

  // ---- the state of the picture
  const lv = new Float32Array(N), pat = new Float32Array(N), kind = new Uint8Array(N);
  let bass = 0, mid = 0, brk = 0, build = 0, burn = .15, gather = .2, raise = .15, dropBar = -99, lastStep = -1, holder = 0, sinceMid = 0;
  const stepHit = (s, v, band) => { lv[s] = Math.min(1, Math.max(lv[s], v)); kind[s] = band; };
  const passOn = v => { holder = (holder + turn + ND) % ND; drumHit[holder] = Math.max(drumHit[holder], v); sinceMid = 0; };

  const chapter = st => {
    const id = st.kapitel.id + st.kapitel.name; let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    palGoal = PALS[h % PALS.length]; detail = (h >>> 3) % 3;
    C.CRYSTALS.forEach((c, i) => { const col = i % 3 === 0 ? palGoal[4] : palGoal[3]; c.mat.color.copy(col); c.mat.emissive.copy(col); c.light?.color.copy(col); });
  };
  S.on('kapitel', chapter);
  S.on('phrase', bar => { turn = (bar >> 3) % 2 ? 1 : -1; });
  S.on('drop', bar => { dropBar = bar; drumHit.fill(1); lv.fill(1); });

  // ---- camera: its own director, cuts on bar lines only
  const CAM = { name: '', sec: '', from: 0, len: 8, seed: 0, t0: 0, bar: -1 };
  {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), q = V(0, 0, 0), ease = k => k * k * (3 - 2 * k);
    const around = (p, a, r, y) => p.set(Math.sin(a) * r, y, Math.cos(a) * r);
    const shadow = (i, p, l, k) => { const w = C.SHADOWS[i].panel.position; q.copy(w).setY(0).normalize();
      p.copy(q).multiplyScalar(-34 + k * 6); p.x += q.z * (7 - k * 14); p.z -= q.x * (7 - k * 14); p.y = 9 + k * 4; l.set(w.x, w.y * .55, w.z); };
    const SHOTS = {
      circle:   (s, k, p, l) => { around(p, CAM.seed + s * .06 * turn, 43 - k * 5, 21 - k * 4); l.set(0, 1, 0); },
      overhead: (s, k, p, l) => { around(p, CAM.seed + s * .08 * turn, 9, 52 - k * 9); l.set(0, 0, 0); },
      drum:     (s, k, p, l) => { const a = angD(Math.floor(CAM.seed * 1.27) % ND); around(p, a + .22 - k * .3, 31 - k * 2.5, 7.5); around(l, a, 8, 3.2); },
      ringLow:  (s, k, p, l) => { around(p, CAM.seed + s * .11 * turn, 17.5, 4.2 + k * 2); l.set(0, 3.6, 0); },
      stoneRun: (s, k, p, l) => { const a = CAM.seed + s * .24 * turn; around(p, a, 4.6, 8.5); around(l, a + .35 * turn, RS, 2.2); },
      wall:     (s, k, p, l) => { p.set(-9 + k * 18, 9 + k * 3, 40 - k * 6); l.set(0, 30, -220); },
      shadowL:  (s, k, p, l) => shadow(0, p, l, ease(k)),
      shadowR:  (s, k, p, l) => shadow(1, p, l, ease(k)),
      fire:     (s, k, p, l) => { around(p, CAM.seed + s * .1, 11 - k * 2, 2.6 + k * 2); l.set(0, 5.5, 0); },
      crane:    (s, k, p, l) => { const e = ease(k); p.set(14 - e * 10, 4 + e * 30, 32 + e * 14); l.set(0, 4 + e * 14, -e * 90); },
      lake:     (s, k, p, l) => { const e = ease(k); p.set(42 - e * 20, 2 + e * 9, 98 - e * 42); l.set(0, 6, -20); },
      cavern:   (s, k, p, l) => { around(p, -.5 + s * .025, 40, 7 + k * 9); l.set(0, 26 + k * 10, -60); },
      mushroom: (s, k, p, l) => { const c = CLUSTERS[Math.floor(CAM.seed) % 3]; around(p, c + .32 - k * .3, 36 - k * 3, 4.5); around(l, c - .05, 22, 2); },
      burning:  (s, k, p, l) => { p.set(-6 + k * 12, 6 + k * 7, 37 + k * 12); l.set(0, 11, -30); },
      blaze:    (s, k, p, l) => { around(p, CAM.seed + s * .17 * turn, 31, 24 - k * 6); l.set(0, 3, 0); },
    };
    const POOLS = {
      lauf:   ['circle', 'ringLow', 'drum', 'wall', 'stoneRun', 'shadowL', 'overhead', 'fire', 'shadowR', 'lake'],
      break:  ['cavern', 'mushroom', 'fire', 'lake'],
      aufbau: ['shadowL', 'shadowR', 'wall', 'crane', 'drum'],
      drop:   ['burning', 'blaze', 'overhead', 'ringLow'] };
    const LEN = { lauf: [8, 8, 4, 16], break: [16, 12], aufbau: [4], drop: [8] };
    const used = [];
    const cut = (sec, bar) => {
      const pool = POOLS[sec];
      let pick = pool.filter(n => n !== CAM.name && !used.includes(n));
      if (!pick.length) pick = pool.filter(n => n !== CAM.name);
      CAM.name = sec === 'drop' && CAM.sec !== 'drop' ? 'burning' : pick[Math.floor(Math.random() * pick.length)];   // the drop opens with the whole circle
      used.push(CAM.name); if (used.length > 5) used.shift();
      CAM.sec = sec; CAM.from = bar; CAM.len = LEN[sec][Math.floor(Math.random() * LEN[sec].length)]; CAM.seed = rnd(0, TAU); CAM.t0 = clock.elapsedTime;
      REGIE.camCut = true;
    };
    CAM.run = (sec, bar) => { if (bar === CAM.bar && CAM.name) return; CAM.bar = bar; if (!CAM.name || sec !== CAM.sec || bar - CAM.from >= CAM.len) cut(sec, bar); };
    REGIE.camFn = (p, l) => {
      if (!CAM.name) return;
      const s = clock.elapsedTime - CAM.t0;
      SHOTS[CAM.name](s, Math.min(1, s / (CAM.len * 240 / S.bpm)), p, l);
    };
    C.CAM.update = () => { if (camMode === 'auto') { camMode = 'shot'; controls.enabled = false; } };
  }
  C.live = { CAM, state: () => ({ shot: CAM.name, sec: CAM.sec, burn, build, brk, detail, calls: renderer.info.render.calls }) };

  // ---- every frame (after 13 and 16-stream have run)
  updaters.push((t, dt) => {
    const beat = S.beat(), bar = Math.floor(beat / 4) + 1, step = ((Math.floor(beat * 4) % N) + N) % N;
    const art = S.art || 'lauf', k = r => 1 - Math.exp(-dt * r);
    const prog = art === 'aufbau' ? clamp(1 - S.toDrop() / 8, 0, 1) : 0, since = bar - dropBar, dropping = art === 'lauf' && since < 16;
    bass += (A.bass - bass) * k(9); mid += (A.mid - mid) * k(6);
    brk += ((art === 'break' ? 1 : 0) - brk) * k(1.4);
    build += (prog - build) * k(3);
    burn += ((dropping ? 1 : art === 'aufbau' ? .1 + prog * .2 : art === 'break' ? 0 : .14) - burn) * k(dropping ? 5 : 1.1);
    gather += ((dropping ? .9 : art === 'aufbau' ? prog : art === 'break' ? 0 : .2) - gather) * k(1.2);
    raise += ((dropping ? .9 : art === 'aufbau' ? prog * .8 : art === 'break' ? .05 : .15) - raise) * k(1.5);
    for (let i = 0; i < 5; i++) pal[i].lerp(palGoal[i], k(.8));
    const puls = S.puls * (1 - brk);

    // the figure: onsets light the stone of the running 16th and hand the drum on
    onsets(dt); sinceMid += dt;
    const live = 1 - brk;
    for (let i = 0; i < N; i++) lv[i] *= Math.exp(-dt * 5.5);
    for (let i = 0; i < ND; i++) drumHit[i] *= Math.exp(-dt * 6);
    if (step !== lastStep) {
      lastStep = step;
      pat[step] *= .6;
      stepHit(step, (step % 4 ? .28 : .55) * live, step % 4 ? 1 : 0);
      if (art === 'aufbau' && step < prog * N) stepHit(step, .9, 1);
      if (sinceMid > 60 / S.bpm * 1.6 && live > .5) passOn(.6);            // no toms heard: the figure still travels
    }
    for (let b = 0; b < 3; b++) if (on[b]) { const v = (.35 + .65 * Math.min(1, on[b])) * (live * .9 + .1); pat[step] = Math.max(pat[step], v); stepHit(step, v, b); }
    if (on[1] && live > .4) passOn(1);

    // stones: signs, caps, light on the floor
    for (let i = 0; i < N; i++) {
      const fill = art === 'aufbau' && i < prog * N ? .35 + .3 * prog : 0;
      const v = Math.max(lv[i], pat[i] * .14 * live, fill);
      floorU.uCol.value[i].copy(pal[kind[i]]).lerp(pal[0], burn * .5);
      tc.copy(floorU.uCol.value[i]).multiplyScalar(.05 + v * 1.25 + burn * .35 + brk * .02);
      for (let j = 0; j < STROKES; j++) runes.setColorAt(i * STROKES + j, tc);
      caps.setColorAt(i, tc.multiplyScalar(.8));
      flameSize[(5 + i) * 2] = 2.1 + burn * 1.1; flameSize[(5 + i) * 2 + 1] = burn * burn * (4.2 + lv[i] * 2.2 + bass) + (burn > .5 ? 0 : lv[i] * 1.1 * live);
      floorU.uLv.value[i] = v;
    }
    runes.instanceColor.needsUpdate = caps.instanceColor.needsUpdate = true;
    for (let i = 0; i < ND; i++) {
      heads.setColorAt(i, tc.copy(pal[1]).multiplyScalar(.035 + drumHit[i] * .85 + burn * .12));
      floorU.uDr.value[i] = drumHit[i];
      flameSize[(5 + N + i) * 2] = 3.4; flameSize[(5 + N + i) * 2 + 1] = burn > .3 ? (burn - .3) * (8 + bass * 3 + drumHit[i] * 2) : 0;
    }
    heads.instanceColor.needsUpdate = true;
    drummers(t, beat);

    // the fire breathes with the bass; embers in the break, narrow and tall in the build, wide in the drop
    const size = (1 - brk * .93) * (.8 + bass * .55 + burn * .65 + build * .25);
    for (let i = 0; i < 5; i++) {
      flameSize[i * 2] = (i ? 3.4 : 5.2) * (.4 + size * .6) * (1 - build * .3);
      flameSize[i * 2 + 1] = (i ? 5 + Math.sin(t * 1.7 + i * 2) : 9) * size * (1 + build * .4);
    }
    flameAttr.needsUpdate = true;
    fireLight.intensity = 30 + 190 * size + puls * 25;
    floorU.uFire.value = .1 + size * .55; floorU.uBurn.value = burn; floorU.uMid.value.copy(pal[1]);
    floorU.uSpiral.value += ((detail === 1 ? 1 : 0) - floorU.uSpiral.value) * k(.6);
    for (let i = 0; i < 40; i++) coals.setColorAt(i, tc.setRGB(1, .27, .03).multiplyScalar(coalK[i] * (.45 + bass * .8 + burn * .4 + .12 * Math.sin(t * 1.4 + i))));
    coals.instanceColor.needsUpdate = true;

    const rising = Math.floor(NE * clamp(.12 + bass * .15 + build * .5 + burn * .9, 0, 1));
    for (let i = 0; i < NE; i++) {
      const q = eP[i];
      q.y += dt * q.v * (brk > .5 ? 1.2 : 4 + bass * 5 + build * 8 + burn * 14);
      q.a += dt * (q.w * .5 + build * 2.2);
      if (q.y > 6 + burn * 40 + build * 12 + q.v * 8) { q.y = 0; q.r = rnd(0, 2.4 + burn * 3); }
      const r = q.r + q.y * (.14 + q.w * .06) * (1 - build * .7), vis = i < rising;
      ePos[i * 3] = Math.sin(q.a) * r; ePos[i * 3 + 1] = vis ? 1 + q.y : -20; ePos[i * 3 + 2] = Math.cos(q.a) * r;
    }
    eGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < NM; i++) hats.setColorAt(i, tc.copy(pal[4]).multiplyScalar(mush[i].k * (.07 + brk * (.8 + .2 * Math.sin(t * .9 + mush[i].ph)) + mid * .12)));
    hats.instanceColor.needsUpdate = true;

    dripAcc += dt * (.3 + brk * 5);
    while (dripAcc > 1) { dripAcc -= 1; const d = water.find(w => w.y < 0 && w.age > 1.6); if (d) { const a = rnd(0, TAU), r = rnd(4.5, 25); d.x = Math.sin(a) * r; d.z = Math.cos(a) * r; d.y = rnd(22, 34); d.v = 0; } }
    for (let i = 0; i < NW; i++) {
      const d = water[i];
      if (d.y >= 0) { d.v += 45 * dt; d.y -= d.v * dt; if (d.y < 0) d.age = 0; } else d.age += dt;
      put(wet, i, d.x, d.y >= 0 ? d.y : -20, d.z);
      const ring = d.age < 1.6 ? 1 - d.age / 1.6 : 0;
      put(ripples, i, d.x, ring ? .12 : -20, d.z, 0, .3 + d.age * 2.2, 1, .3 + d.age * 2.2);
      ripples.setColorAt(i, tc.setRGB(.35, .75, .95).multiplyScalar(ring * ring * (.3 + brk * .7)));
    }
    wet.instanceMatrix.needsUpdate = ripples.instanceMatrix.needsUpdate = ripples.instanceColor.needsUpdate = true;

    const now = new Date(), hour = now.getHours() + now.getMinutes() / 60;
    let j = 1; while (j < SKY.length - 1 && SKY[j][0] < hour) j++;
    skyCol.lerpColors(SKY[j - 1][1], SKY[j][1], clamp((hour - SKY[j - 1][0]) / (SKY[j][0] - SKY[j - 1][0]), 0, 1));
    beam.material.uniforms.uA.value = .05 + brk * .2;
    if (hemi) { hemi.intensity = .75 - brk * .35 + burn * .25; hemi.color.copy(skyCol).lerp(tc.set(0x2a6a78), .6); }

    flies.visible = detail === 0;
    if (flies.visible) {
      flies.material.color.copy(pal[2]).multiplyScalar(.5 + mid * .6);
      for (let i = 0; i < NL; i++) { const a = i * 2.4 + t * (.08 + (i % 7) * .015) * turn, r = 21 + Math.sin(i * 1.7 + t * .4) * 6;
        lPos[i * 3] = Math.sin(a) * r; lPos[i * 3 + 1] = 5 + Math.sin(i + t * .7) * 3 + (i % 5) + build * 6; lPos[i * 3 + 2] = Math.cos(a) * r; }
      lGeo.attributes.position.needsUpdate = true;
    }

    // the cave around the circle: shadows, fires on the shore, crystals, glowworms
    for (let i = 0; i < C.SHADOWS.length; i++) {
      const sh = C.SHADOWS[i];
      sh.u.uPhase.value = beat; sh.u.uGather.value = gather; sh.u.uRaise.value = raise;
      sh.u.uGlow.value = .62 + burn * .45 + build * .15 - brk * .45;
      sh.u.uFlick.value = .88 + bass * .2 + .05 * Math.sin(t * 3.1 + i * 2);
      sh.light.intensity = (25 + bass * 30 + burn * 40) * (1 - brk * .75);
      sh.fire.material.opacity = .9 - brk * .65;
    }
    for (let i = 0; i < C.CRYSTALS.length; i++) {
      const c = C.CRYSTALS[i], v = .22 + mid * .55 + burn * .45 + brk * (.6 + .3 * Math.sin(t * .8 + c.ph)) + puls * .1;
      c.mat.emissiveIntensity = v; if (c.light) c.light.intensity = 8 + v * 28;
    }
    C.worms.material.opacity = .25 + brk * .75;
    screenGlow.color.copy(pal[1]); screenGlow.intensity = 30 + burn * 120;
    bloom.strength = .5 + burn * .12 + bass * .12;
    CAM.run(dropping && since < 8 ? 'drop' : art, bar);
  });
}
