// Cypher Vision · 16m-maschinen-teile (classic script, before 16m-maschinen): the hall's light and its fixtures.
// Light: warm from below (furnaces, windows, lamps), cool from behind on the edges, haze cones under the lamps, so booth, crowd and machines
// read and black stays in the corners. MASCH_TEILE.kanten(M) before STOFF takes the materials, MASCH_TEILE.licht(ctx) from the set's bau().
if (window.UMBAU) {
  const C = h => new THREE.Color(h), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;
  // shared by every material of the set: fake furnace light and the cool edge, no real lamps needed
  const LU = { uMK: { value: 0 }, uFeuer: { value: [V(), V()] }, uBoden: { value: 0 } };
  const FEUER = [[-14, 3, -9], [14, 3, -9]];

  function kanten(M) {
    for (const m of new Set(Object.values(M))) {
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, LU);
        sh.fragmentShader = 'uniform float uMK, uBoden; uniform vec3 uFeuer[2];\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
          { vec3 mV = -vViewPosition, mP = transpose(mat3(viewMatrix)) * mV + cameraPosition, mN = inverseTransformDirection(normal, viewMatrix);
            float fr = pow(1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 3.);
            outgoingLight += vec3(.10, .24, .48) * fr * uMK * (.45 + .55 * clamp(mN.y - mN.z * .7 + .4, 0., 1.));
            vec3 warm = vec3(0.);
            for (int i = 0; i < 2; i++) { vec3 d = uFeuer[i] - mP; float l = length(d); warm += vec3(2.0, .72, .2) * clamp(dot(mN, d / max(l, .01)) * .7 + .3, 0., 1.) / (1. + l * l * .012); }
            float h = mP.y - uBoden; warm += vec3(.34, .15, .05) * (1. - smoothstep(0., 16., h)) * (.6 - .4 * mN.y);
            outgoingLight += (diffuseColor.rgb * .9 + .025) * warm * uMK; }
          #include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => 'masch-licht';
    }
  }

  let key = null, gegen = null, pools = null, kegel = null, glut = null;
  // everything that only stands around is collected here and built once at the end: one draw call per material, whatever it belongs to
  let steht = null, alles = null;
  const stell = (k, x, z, ry = 0) => { const m = new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1));
    for (const [mat, list] of k.b) for (const g of list) { g.applyMatrix4(m); if (!alles.b.has(mat)) alles.b.set(mat, []); alles.b.get(mat).push(g); } k.b.clear(); };
  // flat textured pieces keep their own uvs, so Kit cannot merge them
  const flach = list => { const L = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry();
    for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(L.reduce((n, g) => n + g.attributes[name].count * k, 0)); let o = 0; for (const g of L) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, k)); }
    return out; };

  function licht({ Kit, M, part, canvasTex }) {
    steht = part(0, 0, 0, 1, .15); alles = new Kit();
    // ---- two furnaces with an open mouth, inside the presses
    const feuerTex = canvasTex(128, (g, w) => {
      const gr = g.createRadialGradient(64, 96, 6, 64, 80, 80); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(.3, '#ffa02c'); gr.addColorStop(.7, '#c23c08'); gr.addColorStop(1, '#3a0c02');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? 'rgba(30,8,2,.65)' : 'rgba(255,225,140,.8)'; g.beginPath(); g.ellipse(rnd(0, w), rnd(84, w), rnd(2, 9), rnd(2, 6), 0, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(15,10,8,.9)'; for (let x = 14; x < w; x += 20) g.fillRect(x, 0, 4, w); g.fillRect(0, 60, w, 4);
    }, false);
    glut = new THREE.MeshBasicMaterial({ map: feuerTex, toneMapped: true });
    const mund = new THREE.Shape(); mund.moveTo(-1.7, 0); mund.lineTo(1.7, 0); mund.lineTo(1.7, 1.9); mund.absarc(0, 1.9, 1.7, 0, Math.PI); mund.lineTo(-1.7, 0);
    const mundGeo = new THREE.ShapeGeometry(mund, 16), uv = mundGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.4 + .5, uv.getY(i) / 3.6);
    const muender = [], scheiben = [];
    FEUER.forEach(([x, , z]) => {
      const k = new Kit(), ry = -Math.sign(x) * .3;
      k.box(M.dark, 7.2, .7, 5.2, 0, .35, 0).box(M.brick, 6.2, 5.4, 4, 0, 3.4, 0).box(M.rust, 6.8, .45, 4.6, 0, 6.3, 0)
        .cyl(M.brick, 1.5, 2.5, 2.6, 0, 7.8, 0, 0, 0, 0, 4).cyl(M.rust, .95, .95, 6, 0, 11.8, 0).add(M.dark, new THREE.TorusGeometry(1.05, .18, 6, 20), 0, 14.8, 0, Math.PI / 2)
        .add(M.dark, new THREE.TorusGeometry(1.9, .28, 8, 24, Math.PI), 0, 2.9, 2.12).box(M.dark, .5, 2.2, .4, -1.9, 1.8, 2.12).box(M.dark, .5, 2.2, .4, 1.9, 1.8, 2.12).box(M.steel, 4.6, .3, 1, 0, .85, 2.3);
      for (const y of [1, 5.7]) k.rivets(M.steel, V(-2.8, y, 2.02), V(2.8, y, 2.02), 11, .14);
      stell(k, x, z - 2.4, ry);
      muender.push(mundGeo.clone().translate(0, 1, 2.04).rotateY(ry).translate(x, 0, z - 2.4));
    });
    steht.add(new THREE.Mesh(flach(muender), glut));

    // ---- factory window fronts in the back corners: brick piers, glazing bars, warm light behind them (the middle stays open for the wall)
    const fensterTex = canvasTex(512, (g, w) => {
      g.fillStyle = '#1c100c'; g.fillRect(0, 0, w, w);
      for (let f = 0; f < 3; f++) {
        const x0 = 22 + f * 164, bw = 140;
        const gr = g.createLinearGradient(0, 40, 0, 500); gr.addColorStop(0, '#8a5a3c'); gr.addColorStop(.55, '#d8873a'); gr.addColorStop(1, '#ffc066');
        g.save(); g.beginPath(); g.moveTo(x0, 500); g.lineTo(x0, 100); g.arc(x0 + bw / 2, 100, bw / 2, Math.PI, TAU); g.lineTo(x0 + bw, 500); g.clip();
        g.fillStyle = gr; g.fillRect(x0, 0, bw, w);
        for (let r = 0; r < 12; r++) for (let c = 0; c < 4; c++) { const v = Math.random(); g.fillStyle = v < .12 ? 'rgba(25,30,48,.85)' : v < .5 ? `rgba(40,18,8,${rnd(.1, .45)})` : `rgba(255,230,170,${rnd(0, .25)})`; g.fillRect(x0 + c * bw / 4, 30 + r * 40, bw / 4, 40); }
        g.strokeStyle = '#241510'; g.lineWidth = 7; for (let c = 1; c < 4; c++) { g.beginPath(); g.moveTo(x0 + c * bw / 4, 20); g.lineTo(x0 + c * bw / 4, 500); g.stroke(); }
        for (let y = 70; y < 500; y += 40) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + bw, y); g.stroke(); }
        g.restore();
      }
      for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(20,10,6,.3)'; g.fillRect(rnd(0, w), rnd(0, w), rnd(2, 9), rnd(2, 20)); }
    }, false);
    const fenster = new THREE.MeshBasicMaterial({ map: fensterTex });
    for (const sx of [-1, 1]) {
      const k = new Kit(), ry = -sx * .34;
      k.box(M.brick, 12.4, 1.4, 1.2, 0, .7, 0).box(M.brick, 12.6, 1.1, 1.3, 0, 15.5, 0).box(M.dark, 13, .35, 1.6, 0, 16.2, 0);
      for (const x of [-6, -2, 2, 6]) k.box(M.brick, .8, 14, 1.3, x, 8, 0).rivets(M.steel, V(x, 2, .66), V(x, 14, .66), 7, .13);
      stell(k, sx * 17.5, -26.5, ry);
      scheiben.push(new THREE.PlaneGeometry(12, 13.4).translate(0, 8.2, -.1).rotateY(ry).translate(sx * 17.5, 0, -26.5));
    }
    steht.add(new THREE.Mesh(flach(scheiben), fenster));

    // ---- work lamps on posts round the floor and at the machines: enamel shade, bulb, a cone of haze, a pool of light
    const LAMPEN = [[-9.5, 9.5, 7], [9.5, 9.5, 7], [-18, 9, 8.5], [16, 10, 11], [-9, -13, 9], [9, -13, 9], [-23.5, 6.5, 8], [23.5, 6.5, 8], [-12, 19, 6.5], [12, 19, 6.5]];
    const birne = new THREE.MeshBasicMaterial({ color: C(0xffc47a).multiplyScalar(1.5) });
    const lk = new Kit(), cones = [];
    for (const [x, z, h] of LAMPEN) {
      lk.cyl(M.dark, .12, .2, h + .6, x, (h + .6) / 2, z, 0, 0, 0, 8).cyl(M.brass, .35, .5, .5, x, .25, z).box(M.dark, 1.3, .14, .14, x + (x > 0 ? -.6 : .6), h + .55, z)
        .add(M.paint2, new THREE.ConeGeometry(.75, .65, 16, 1, true), x + (x > 0 ? -1.2 : 1.2), h + .25, z).add(birne, new THREE.SphereGeometry(.24, 10, 8), x + (x > 0 ? -1.2 : 1.2), h, z);
      cones.push([x + (x > 0 ? -1.2 : 1.2), z, h, h * .52]);
    }
    stell(lk, 0, 0);
    const merge = list => {
      let n = 0; for (const g of list) n += g.attributes.position.count;
      const out = new THREE.BufferGeometry();
      for (const [name, s] of [['position', 3], ['normal', 3], ['uv', 2], ['aF', 3]]) { const a = new Float32Array(n * s); let o = 0; for (const g of list) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, s)); }
      return out;
    };
    const farbe = (g, col, k = 1) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(col).multiplyScalar(k); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('aF', new THREE.BufferAttribute(a, 3)); return g; };
    const coneGeos = cones.map(([x, z, h, r]) => farbe(new THREE.CylinderGeometry(.35, r, h, 24, 1, true).translate(x, h / 2, z).toNonIndexed(), 0xffb46a));
    const KU = { uK: { value: 0 } };
    kegel = new THREE.Mesh(merge(coneGeos), new THREE.ShaderMaterial({
      uniforms: KU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aF; varying vec3 vF, vN, vE; varying vec2 vU; void main(){ vF = aF; vU = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vE = -mv.xyz; vN = normalMatrix*normal; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uK; varying vec3 vF, vN, vE; varying vec2 vU; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vE))), 2.);
        float a = f * (.035 + .16 * vU.y * vU.y) * smoothstep(0., .25, vU.y) * uK * smoothstep(3., 14., length(vE)); gl_FragColor = vec4(vF, a); }`,
    }));
    steht.add(kegel);
    // pools of light on the floor: under the lamps, in front of the furnaces and windows
    const poolTex = canvasTex(128, (g, w) => { const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }, false);
    const pool = (x, z, rx, rz, col, k) => farbe(new THREE.PlaneGeometry(rx * 2, rz * 2).rotateX(-Math.PI / 2).translate(x, .14, z).toNonIndexed(), col, k);
    const poolGeos = [...cones.map(([x, z, , r]) => pool(x, z, r * 1.5, r * 1.5, 0xff9a44, .55)), ...FEUER.map(([x, , z]) => pool(x - Math.sign(x) * 1.6, z + 3.4, 8, 9, 0xff6a18, .8)),
      ...[-1, 1].map(s => pool(s * 16, -21.5, 8, 6, 0xff8a30, .45)), pool(0, 12, 12, 9, 0xff7830, .22), ...[-1, 1].map(s => pool(s * 23.5, 3, 7, 6, 0xff7a20, .45))];
    pools = new THREE.Mesh(merge(poolGeos), new THREE.ShaderMaterial({
      uniforms: { ...KU, map: { value: poolTex } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3,
      vertexShader: `attribute vec3 aF; varying vec3 vF; varying vec2 vU; void main(){ vF = aF; vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uK; uniform sampler2D map; varying vec3 vF; varying vec2 vU; void main(){ gl_FragColor = vec4(vF, texture2D(map, vU).a * .42 * uK); }`,
    }));
    steht.add(pools);
    pools.userData.U = KU;

    // ---- the two real lights of this set: a warm key high over the floor, a cool counter light from behind
    key = new THREE.PointLight(0xffb070, 0, 75, 1.1); key.position.set(-11, 19, 17); island.add(key);
    gegen = new THREE.DirectionalLight(0x6a9cff, 0); gegen.position.set(-35, 30, -60); island.add(gegen);
  }

  // every frame, after the sky (16c) has set its light: the hall's own mood on top of it. 16c writes all of these anew each frame.
  const cT = C(0); let waerme = 1;
  updaters.push((t, dt) => {
    const s = UMBAU.sets.maschinen, k = s?.fertig && s.g.visible ? s.k * s.k * (3 - 2 * s.k) : 0;
    LU.uMK.value = k;
    if (key) { key.intensity = 0; gegen.intensity = 0; }
    if (!k) return;
    const H = window.HIMMEL, night = H?.night ?? 0, hell = 1 - night * .55;
    waerme += ((window.STREAM?.st?.kick === false ? .55 : 1) - waerme) * Math.min(1, dt * .8);
    island.updateMatrixWorld(); FEUER.forEach((p, i) => LU.uFeuer.value[i].set(p[0], p[1], p[2]).applyMatrix4(island.matrixWorld)); LU.uBoden.value = island.position.y;
    LU.uMK.value = k * (.55 + .45 * waerme);
    if (H?.sky) { H.sky.zen.lerp(cT.set(0x1c2c54).multiplyScalar(hell), .8 * k); H.sky.hor.lerp(cT.set(0x7a4436).multiplyScalar(hell), .8 * k);
      scene.fog.color.lerp(cT.set(0x52343c).multiplyScalar(hell), .6 * k); }
    for (const o of scene.children) {
      if (o.isHemisphereLight && o.intensity > 0) { o.color.lerp(cT.set(0x9ab8f0), .6 * k); o.groundColor.lerp(cT.set(0x9a5830), .6 * k); o.intensity *= 1 + .2 * k; }
      else if (o.isDirectionalLight && !o.castShadow && o.intensity > 0) { o.color.lerp(cT.set(0xffc48a), .7 * k); o.intensity += .3 * k * waerme; }
    }
    scene.environmentIntensity = .35 + .2 * k;
    renderer.toneMappingExposure *= 1 - .11 * k;
    if (key) { key.intensity = 280 * k * waerme; gegen.intensity = 1.6 * k; glut.color.setScalar(.9 + .5 * waerme); pools.userData.U.uK.value = k * (.5 + .5 * waerme); }
  });

  // ================================================================ the beat: press line, gear train, flywheel, valves (stage two)
  // one press cycle per beat, contact ON the beat: crush, rest, haul up, the belt indexes one pitch while the ram is high, fall
  const BAND = 5, H0 = 1.4, H1 = .5, OBEN = 10.6, TEIL = 3.2, DIE = 2, HINTEN = -5.5, VORN = 4.4, ss = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
  const unten = f => f < .1 ? BAND + H0 - (H0 - H1) * (1 - (1 - f / .1) ** 2) : f < .18 ? BAND + H1          // underside of the ram
    : f < .42 ? BAND + H1 + (OBEN - BAND - H1) * ss(f, .18, .42) : f < .75 ? OBEN : OBEN - (OBEN - BAND - H0) * ((f - .75) / .25) ** 2;
  const vorschub = f => ss(f, .42, .74);                                   // belt advance 0..1, only while the ram is clear
  // block k of 0..3 sits at (k - DIE + advance) pitches from the die: the belt brings raw ones out of the back hood, the flat one
  // tips off the front end into the plinth (nothing may stick out to the front: a dancer's podium stands there, see 16e-podeste)
  const hoehe = (k, f) => k < DIE ? H0 : k === DIE && f < .1 ? unten(f) - BAND : H1;
  const mass = h => { const q = Math.sqrt(H0 / h); return [2.2 * q, h, 1.5 * q]; };   // the squeezed metal goes sideways: width, height, depth

  // involute-like trapezoid teeth: module m, z teeth -> outline [x, y]
  function zahnProfil(m, z) {
    const r = m * z / 2, ra = r + m * .8, rf = r - m, p = TAU / z, out = [];
    for (let i = 0; i < z; i++) for (const [a, rr] of [[-.33, rf], [-.135, ra], [.135, ra], [.33, rf]]) out.push([Math.cos((i + a) * p) * rr, Math.sin((i + a) * p) * rr]);
    return out;
  }
  // the train on the right press: pitch circles touch, each next angle follows from the one before (tooth into gap)
  const MODUL = .2, ZUG = [{ z: 22, x: 3.3, y: 2.75 }, { z: 11, w: Math.PI + .12 }, { z: 17, w: Math.PI - .2 }];
  for (let i = 1; i < ZUG.length; i++) { const a = ZUG[i - 1], b = ZUG[i], d = MODUL * (a.z + b.z) / 2; b.x = a.x + Math.cos(b.w) * d; b.y = a.y + Math.sin(b.w) * d; }
  const zugWinkel = a0 => { let th = a0; const out = [th];
    for (let i = 1; i < ZUG.length; i++) { const a = ZUG[i - 1], b = ZUG[i], pa = TAU / a.z, pb = TAU / b.z, u = ((b.w - th) / pa % 1 + 1) % 1; th = b.w + Math.PI - (.5 - u) * pb; out.push(th); }
    return out; };

  function anlage({ Kit, M, part, PRESS, sparks, steam, CHIM }) {
    const hot = new THREE.MeshBasicMaterial({ color: 0xffffff }), tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const set = (im, i, x, y, z, sx, sy, sz, rz = 0) => { im.setMatrixAt(i, tmp.compose(V(x, y, z), q.setFromEuler(e.set(0, 0, rz)), V(sx, sy, sz))); im.instanceMatrix.needsUpdate = true; };
    const inst = (geo, mat, n, parent) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; parent.add(m); return m; };
    // ---- a belt through each press, from hood to hood
    const linien = PRESS.map(p => {
      const k = new Kit(), L = VORN + 7, mz = (VORN - 7) / 2;
      k.box(M.black, 4, .24, L, 0, BAND - .12, mz);
      for (const x of [-2.15, 2.15]) k.box(M.paint2, .25, .5, L, x, BAND - .2, mz);
      for (const z of [-7, VORN]) k.cyl(M.steel, .3, .3, 4.3, 0, BAND - .33, z, 0, 0, Math.PI / 2);
      for (const x of [-2.15, 2.15]) k.box(M.dark, .25, BAND - .4, .25, x, (BAND - .4) / 2, -6.6);
      // the hood at the back: raw blocks come out of it, hot
      k.box(M.dark, 3.4, .2, 1.8, 0, BAND + 1.9, -6.2).box(M.rust, .2, 2, 1.8, -1.6, BAND + .9, -6.2).box(M.rust, .2, 2, 1.8, 1.6, BAND + .9, -6.2)
        .box(M.rust, 3.4, 2, .2, 0, BAND + .9, -7.1).box(M.paint2, 3.5, .3, .2, 0, BAND + 1.75, -5.3);
      k.rivets(M.steel, V(-1.4, BAND + 1.75, -5.19), V(1.4, BAND + 1.75, -5.19), 7, .09);
      stell(k, p.x, p.z, p.g.rotation.y);
      const blocks = inst(new THREE.BoxGeometry(1, 1, 1), hot, 4, p.g), leisten = inst(new THREE.BoxGeometry(3.9, .07, .16), M.steel, 3, p.g);
      for (let i = 0; i < 4; i++) blocks.setColorAt(i, C(i < DIE ? 0x9a4a1c : 0xd0590f));
      return { p, blocks, leisten };
    });
    // ---- the gear train on the left press's plinth
    const zahn = ZUG.map((g, i) => {
      const s = new THREE.Shape(zahnProfil(MODUL, g.z).map(([x, y]) => new THREE.Vector2(x, y))), r = MODUL * g.z / 2;
      s.holes.push(new THREE.Path().absarc(0, 0, r * .62, 0, TAU, true));
      const k = new Kit(), mat = i % 2 ? M.brass : M.steel;   // one material per wheel: one draw call each
      k.add(mat, new THREE.ExtrudeGeometry(s, { depth: .4, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -.2));
      for (let j = 0; j < 4; j++) k.box(mat, r * 1.32, r * .13, .24, 0, 0, 0, 0, 0, j * Math.PI / 4);
      k.cyl(mat, r * .2, r * .2, .7, 0, 0, 0, Math.PI / 2).cyl(mat, r * .07, r * .07, .9, 0, 0, 0, Math.PI / 2, 0, 0, 8);
      const w = new THREE.Group(); w.position.set(g.x, g.y, 5.6); k.build(w); PRESS[1].g.add(w); return w;
    });
    { const k = new Kit(); for (const g of ZUG) k.cyl(M.dark, .16, .16, 1, g.x, g.y, 5, Math.PI / 2, 0, 0, 8).box(M.paint2, .5, .5, .2, g.x, g.y, 4.75);
      stell(k, PRESS[1].x, PRESS[1].z, PRESS[1].g.rotation.y); }
    // ---- the flywheel on the left press: one turn per phrase, the brass weight tells where in the phrase we are
    const rad = new THREE.Group(); rad.position.set(0, 2.9, 6); PRESS[0].g.add(rad);
    { const k = new Kit(); k.add(M.rust, new THREE.TorusGeometry(2.5, .28, 8, 48)).add(M.brass, new THREE.TorusGeometry(2.15, .07, 6, 48), 0, 0, .15);
      for (let j = 0; j < 6; j++) k.box(M.rust, .22, 2.4, .2, Math.sin(-j * TAU / 6) * 1.2, Math.cos(j * TAU / 6) * 1.2, 0, 0, 0, j * TAU / 6);
      k.box(M.brass, .7, .7, .4, 0, 2.5, .2).cyl(M.brass, .5, .5, .7, 0, 0, 0, Math.PI / 2); k.build(rad);
      const b = new Kit(); b.box(M.paint2, 1, 2.6, .5, 0, 1.3, 5).cyl(M.chrome, .2, .2, 1.4, 0, 2.9, 5.4, Math.PI / 2).box(M.brass, .18, .5, .2, 0, 5.85, 6.1);
      for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; b.rivets(M.steel, V(Math.sin(a) * .35, 2.9 + Math.cos(a) * .35, 6.4), V(0, 0, 0), 1, .08); }
      stell(b, PRESS[0].x, PRESS[0].z, PRESS[0].g.rotation.y); }
    // ---- whistles on the pipe in front of the pistons (hats) and two vent stacks by the furnaces (snare)
    const orgel = part(0, 0, -19.1, 1, .3), ventile = [-15, -10.7, -6.4, -2.1, 2.1, 6.4, 10.7, 15], pfiff = new Float32Array(8);
    { const k = new Kit(); for (const x of ventile) k.cyl(M.brass, .18, .24, 1.3, x, 2.3, 0, 0, 0, 0, 10).add(M.brass, new THREE.TorusGeometry(.26, .07, 6, 14), x, 1.8, 0, Math.PI / 2).add(M.paint2, new THREE.TorusGeometry(.34, .05, 6, 14), x + .38, 2.2, 0); stell(k, 0, -19.1); }
    const kappen = inst(new THREE.CylinderGeometry(.34, .24, .4, 12), M.chrome, 8, orgel);
    const SCHLOT = [[-10.6, -13.6], [10.6, -13.6]];
    for (const [x, z] of SCHLOT) { const k = new Kit();
      k.cyl(M.dark, .8, 1, .6, 0, .3, 0).cyl(M.rust, .42, .42, 4.6, 0, 2.6, 0).cyl(M.brass, .6, .5, .5, 0, 5, 0).add(M.paint2, new THREE.TorusGeometry(.55, .09, 6, 18), 0, 2.4, .5);
      for (let j = 0; j < 3; j++) k.box(M.paint2, 1.05, .07, .07, 0, 2.4, .5, 0, 0, j * Math.PI / 3); stell(k, x, z); }

    let f = .2, an = false, ruhe = 1, warF = .2, schlag = 0, lauf = 0, phase = 0, takt = -1, muster = null, step16 = -1, ventil = 0, zug = 0;
    const gang = () => {   // the sixteen steps of this bar from the real patterns; a plain house pattern when there are none
      const v = window.LIVECODE?.stimmen?.(takt) || [], hat = Array(16).fill(false), sn = Array(16).fill(false);
      for (const s of v) { const z = /hat|shaker|ride/.test(s.name) ? hat : /snare|clap|rim/.test(s.name) ? sn : null; if (z) [...s.raster].forEach((c, i) => { if (c === 'x') z[i] = true; }); }
      return { hat: hat.some(Boolean) ? hat : hat.map((_, i) => i % 4 === 2), sn: sn.some(Boolean) ? sn : sn.map((_, i) => i % 8 === 4) };
    };
    const stoss = (p, x, y, z) => { const c = Math.cos(p.g.rotation.y), s = Math.sin(p.g.rotation.y); return [p.x + x * c + z * s, y, p.z - x * s + z * c]; };

    function step(dt, { beat, bpm, kick, run, build, sec, k }) {
      const bf = beat - Math.floor(beat), bps = bpm / 60, will = kick && run > .6 && sec !== 'break';
      // start and stop only where ram and belt rest, so nothing jumps
      if (!an && will && bf > .1 && bf < .4) { an = true; f = bf; }
      if (an) f = bf; else if (f < .18 || f > .2) { f = (f + dt * bps) % 1; if (f >= .18 && f < .3) f = .19; }
      if (an && !will && bf > .12 && bf < .4) { an = false; }
      ruhe += ((an ? 0 : 1) - ruhe) * Math.min(1, dt * (an ? 6 : 1.2));
      const y = unten(f) + (OBEN - unten(f)) * ruhe, s = vorschub(f);
      schlag = an && f < warF - .5 ? 1 : schlag * Math.exp(-dt * 9);
      const hit = schlag === 1; warF = f;
      linien.forEach(({ p, blocks, leisten }) => {
        p.ram.position.y = y + .45;
        for (let i = 0; i < 4; i++) {
          const z = (i - DIE + s) * TEIL, [w, h, d] = mass(Math.max(H1, Math.min(hoehe(i, f), y - BAND))), fall = Math.max(0, z - TEIL) / TEIL, in_ = z > HINTEN ? 1 : 0, q = (1 - fall) * in_;
          set(blocks, i, 0, BAND + h / 2 - fall * fall * 1.6, z, w * q, h * q, d * q);
        }
        for (let i = 0; i < 3; i++) set(leisten, i, 0, BAND + .03, -5.4 + (i + s) * TEIL, 1, 1, 1);
        if (hit && k > .8) {   // out of the contact face: sparks along the four edges of the block, dust rolling off the belt
          for (let n = 0; n < 18; n++) { const a = rnd(0, TAU), cx = Math.cos(a), cz = Math.sin(a), m = Math.max(Math.abs(cx), Math.abs(cz)), v = rnd(6, 13);
            sparks.emit(...stoss(p, cx / m * 1.15, BAND + H0, cz / m * .8), cx * v, rnd(.5, 5), cz * v, rnd(.25, .65), rnd(.14, .28)); }
          for (let n = 0; n < 6; n++) { const a = n / 6 * TAU + rnd(-.3, .3); steam.emit(...stoss(p, Math.cos(a) * 1.8, BAND + .3, Math.sin(a) * 1.6), Math.cos(a) * 3, rnd(.2, 1), Math.sin(a) * 3, rnd(.6, 1.2), rnd(.8, 1.5), .24); }
        }
      });
      // hats open one whistle after the other, the snare lets both stacks off
      const bar = Math.floor(beat / 4); if (bar !== takt) { takt = bar; muster = gang(); }
      const st = Math.floor(beat * 4) % 16, los = sec !== 'break' && run > .3;
      if (st !== step16) { step16 = st;
        if (los && muster.hat[st]) { ventil = (ventil + 3) % 8; pfiff[ventil] = 1; steam.emit(ventile[ventil], 3.6, -19.1, rnd(-.3, .3), rnd(4, 6), rnd(-.2, .4), rnd(.4, .7), rnd(.6, 1), .4); }
        if (los && muster.sn[st] && kick) for (const [x, z] of SCHLOT) for (let n = 0; n < 4; n++) steam.emit(x, 5.4, z, rnd(-.8, .8), rnd(5, 9), rnd(-.8, .8), rnd(.6, 1.2), rnd(1, 2), .36);
      }
      // the build: pressure in the pipes, the caps chatter and the stacks hiss harder until the drop lets it out
      const druck = sec === 'build' ? build : 0;
      if (druck > .2) for (const [x, z] of SCHLOT) if (Math.random() < dt * 14 * druck * druck) steam.emit(x + rnd(-.3, .3), 5.3, z, rnd(-2, 2), rnd(2, 4 + 5 * druck), rnd(-1, 1), rnd(.5, 1), rnd(.6, 1.4), .3);
      for (let i = 0; i < 8; i++) { pfiff[i] *= Math.exp(-dt * 10); set(kappen, i, ventile[i], 3.15 + pfiff[i] * .3 + druck * .12 * Math.abs(Math.sin(beat * 13 + i * 2)), 0, 1, 1, 1); }
      // gears: one tooth of the driver per eighth, standing in the break
      lauf += ((will ? 1 : 0) - lauf) * Math.min(1, dt * 1.5);
      zug += dt * bps * 2 * TAU / ZUG[0].z * lauf;
      zugWinkel(zug).forEach((a, i) => { zahn[i].rotation.z = a; });
      // flywheel: coupled to the phrase while the machines run, coasting slowly in the break
      phase += dt * bps / 32 * TAU * (.15 + .85 * lauf);
      if (lauf > .5) { const soll = -(beat % 32) / 32 * TAU, d = Math.atan2(Math.sin(soll + phase), Math.cos(soll + phase)); phase -= d * Math.min(1, dt * 1.2); }
      rad.rotation.z = -phase;
      return schlag * (1 - ruhe);
    }
    const loslassen = () => { for (const [x, z] of SCHLOT) for (let n = 0; n < 16; n++) steam.emit(x, 5.4, z, rnd(-4, 4), rnd(5, 13), rnd(-3, 3), rnd(1.2, 2.6), rnd(2, 3.5), .4); };
    return { step, loslassen, zustand: () => ({ f: +f.toFixed(2), an, ruhe: +ruhe.toFixed(2) }) };
  }
  // ================================================================ things to find from close up (stage three)
  function details({ Kit, M, part, ground, canvasTex, PRESS }) {
    // ---- one atlas: eight enamel signs (two columns) and the dial of the manometers in the last row
    const SCHILD = ['DANGER · HOT METAL', 'MIND YOUR FINGERS', 'No. 1 DROP PRESS', 'No. 2 DROP PRESS', 'LIVE STEAM', 'OIL EVERY SHIFT', 'KEEP THE BEAT', 'HIGH VOLTAGE'];
    const atlas = canvasTex(512, (g) => {
      SCHILD.forEach((t, i) => {
        const x = (i % 2) * 256, y = (i >> 1) * 80, red = [0, 4, 7].includes(i);
        g.fillStyle = red ? '#8e1f14' : '#e9e0c4'; g.fillRect(x, y, 256, 80);
        g.strokeStyle = red ? '#e9e0c4' : '#1d3440'; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, 242, 66);
        g.fillStyle = red ? '#f4ead0' : '#1d3440'; g.font = '700 26px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 128, y + 41, 230);
        for (const [cx, cy] of [[16, 16], [240, 16], [16, 64], [240, 64]]) { g.fillStyle = '#4a4036'; g.beginPath(); g.arc(x + cx, y + cy, 4, 0, TAU); g.fill(); }
        for (let n = 0; n < 9; n++) { g.fillStyle = n % 3 ? 'rgba(90,45,15,.75)' : 'rgba(25,18,12,.8)'; g.beginPath(); const e = rnd(0, 1) < .5; g.arc(x + (e ? rnd(0, 256) : (rnd(0, 1) < .5 ? 3 : 253)), y + (e ? (rnd(0, 1) < .5 ? 3 : 77) : rnd(0, 80)), rnd(2, 7), 0, TAU); g.fill(); }
      });
      g.fillStyle = '#e8dcbc'; g.beginPath(); g.arc(64, 416, 64, 0, TAU); g.fill(); g.strokeStyle = '#221c14';
      for (let i = 0; i <= 20; i++) { const a = Math.PI * (.75 + i / 20 * 1.5), r = i % 5 ? 50 : 42; g.lineWidth = i % 5 ? 2 : 5; g.beginPath(); g.moveTo(64 + Math.cos(a) * r, 416 + Math.sin(a) * r); g.lineTo(64 + Math.cos(a) * 57, 416 + Math.sin(a) * 57); g.stroke(); }
      g.strokeStyle = '#a82a14'; g.lineWidth = 7; g.beginPath(); g.arc(64, 416, 60, Math.PI * 1.9, Math.PI * 2.25); g.stroke();
    }, false);
    const email = new THREE.MeshStandardMaterial({ map: atlas, roughness: .28, metalness: .15, emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: .12 });
    const lag = new THREE.MeshStandardMaterial({ color: 0xcfc3a8, roughness: .95, map: M.brick.map });
    kanten({ email, lag });
    const teil = (geo, u0, v0, u1, v1) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); return geo; };
    const schilder = [], schild = (_, i, w, x, y, z, ry = 0) => {
      const x0 = (i % 2) * .5, y1 = 1 - (i >> 1) * 80 / 512, h = w * 80 / 256;
      schilder.push({ geo: teil(new THREE.PlaneGeometry(w, h), x0, y1 - 80 / 512, x0 + .5, y1).rotateY(ry).translate(x, y, z) });
    };
    // Kit re-projects uvs, so the atlas quads are merged by hand: one mesh per parent
    const fertig = () => {
      steht.add(new THREE.Mesh(flach(schilder.map(a => a.geo)), email));
    };
    // ---- contact shadows of the standing things are one instanced mesh
    const schatten = [], amOrt = (i, w, x, y, z, px, pz, ry) => { const c = Math.cos(ry), sn = Math.sin(ry); schild(steht, i, w, px + x * c + z * sn, y, pz - x * sn + z * c, ry); };
    // ---- signs on the presses (the flywheel and gear side stay readable)
    PRESS.forEach((p, i) => { amOrt(2 + i, 8, 0, 23.4, 4.13, p.x, p.z, p.g.rotation.y); amOrt(i ? 1 : 0, 3.4, i ? -4.9 : 4.9, 9.5, 1.86, p.x, p.z, p.g.rotation.y); });
    // ---- the lagged steam main behind the pistons, on brackets, with flanges, hand wheels and manometers
    const UHR = [-15, -9, -3, 3, 9, 15], zeiger = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .62, .03).translate(0, .24, 0), M.black, UHR.length);
    { const k = new Kit();
      k.cyl(lag, .75, .75, 36, 0, 8.6, 0, 0, 0, Math.PI / 2, 16).cyl(lag, .4, .4, 36, 0, 10.4, -.4, 0, 0, Math.PI / 2, 10);
      for (let x = -18; x <= 18; x += 3) k.add(M.brass, new THREE.TorusGeometry(.77, .07, 6, 20), x, 8.6, 0, 0, Math.PI / 2);
      for (const x of [-18, -6, 6, 18]) k.box(M.dark, .45, 9.6, .45, x, 4.8, -.9).box(M.dark, .45, .3, 1.8, x, 7.8, -.2).cyl(M.rust, 1, 1, .45, x, 8.6, 0, 0, 0, Math.PI / 2, 16);
      for (const x of [-12, 0, 12]) { k.cyl(M.brass, .12, .12, 1.2, x, 9.9, .3).add(M.paint2, new THREE.TorusGeometry(.7, .09, 6, 20), x, 10.5, .3, Math.PI / 2);
        for (let j = 0; j < 3; j++) k.box(M.paint2, 1.36, .08, .08, x, 10.5, .3, 0, j * Math.PI / 3, 0); }
      for (const x of UHR) { k.cyl(M.brass, .14, .14, .9, x, 7.6, .75).cyl(M.brass, .8, .8, .35, x, 6.6, .75, Math.PI / 2, 0, 0, 24).add(M.brass, new THREE.TorusGeometry(.76, .09, 6, 28), x, 6.6, .95);
        schilder.push({ geo: teil(new THREE.CircleGeometry(.72, 24), 0, 32 / 512, .25, 160 / 512).translate(x, 6.6, -24.06) }); }
      stell(k, 0, -25); zeiger.frustumCulled = false; steht.add(zeiger);
      schild(steht, 4, 4.2, -7.5, 10.9, -24.5); schild(steht, 4, 4.2, 7.5, 10.9, -24.5); }
    // ---- switch cabinets at the back corners
    for (const sx of [-1, 1]) { const k = new Kit(), ry = -sx * .45; schatten.push([sx * 21, -15.5, 6.5, 3.5, ry]);
      k.box(M.dark, 5.2, .3, 1.9, 0, .15, 0).box(M.paint, 5, 5.6, 1.6, 0, 3.1, 0).box(M.dark, .08, 5.2, .1, 0, 3.1, .83).box(M.dark, 5.3, .25, 1.9, 0, 6, 0);
      for (const x of [-1.25, 1.25]) { k.box(M.chrome, .14, .9, .14, x + (x < 0 ? .85 : -.85), 3, .9).rivets(M.brass, V(x - .7, 5.2, .82), V(x + .7, 5.2, .82), 4, .13);
        for (let j = 0; j < 6; j++) k.box(M.black, 1.6, .09, .06, x, 1 + j * .24, .82);
        k.cyl(M.black, .32, .32, .15, x, 4.4, .85, Math.PI / 2).box(M.paint2, .1, .6, .12, x, 4.4, .97, 0, 0, x * .5).cable(M.black, [[x, 6.1, -.3], [x * 1.1, 7.4, -.6], [x * 1.6, 7.8, -2], [x * 1.8, .2, -2.6]], .12); }
      stell(k, sx * 21, -15.5, ry); amOrt(7, 2.8, 0, 2.6, .86, sx * 21, -15.5, ry); }
    // ---- tool trolleys, drums and oil cans where somebody was working
    const kanne = (k, x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a);
      k.cyl(M.brass, .34, .4, .55, x, y + .28, z).add(M.brass, new THREE.ConeGeometry(.34, .3, 14), x, y + .7, z)
        .beam(M.brass, V(x + c * .1, y + .72, z - s * .1), V(x + c * 1, y + 1.2, z - s * 1), .07).add(M.rust, new THREE.TorusGeometry(.28, .05, 5, 14, Math.PI * 1.2), x - c * .36, y + .45, z + s * .36, 0, a + Math.PI, -.6 * Math.PI); };
    for (const [x, z, ry] of [[-17.5, 12.5, .7], [16.5, -13, -.5]]) { const k = new Kit(); schatten.push([x, z, 5, 3.5, ry]);
      for (const y of [.75, 2.3]) { k.box(M.paint2, 3.4, .14, 1.7, 0, y, 0); for (const dz of [-.85, .85]) k.box(M.paint2, 3.4, .3, .08, 0, y + .15, dz); }
      for (const dx of [-1.6, 1.6]) for (const dz of [-.75, .75]) k.box(M.dark, .12, 2.6, .12, dx, 1.6, dz).add(M.black, new THREE.TorusGeometry(.24, .1, 6, 14), dx, .34, dz, 0, Math.PI / 2);
      k.cyl(M.chrome, .07, .07, 1.7, -1.95, 2.8, 0, Math.PI / 2);
      for (let j = 0; j < 4; j++) { const tx = -1.2 + j * .42, len = .9 + j * .12; k.box(M.chrome, .12, .05, len, tx, 2.42, -.1).add(M.chrome, new THREE.TorusGeometry(.13, .045, 5, 12, Math.PI * 1.5), tx, 2.42, -.1 - len / 2 - .1, Math.PI / 2, 0, 0); }
      k.box(M.rust, 1.1, .5, .8, .9, 2.62, .2).box(M.dark, 1.2, .1, .9, .9, 2.92, .2);
      for (let j = 0; j < 14; j++) k.cyl(M.steel, .09, .09, .09, rnd(-1.3, 1.3), .87, rnd(-.6, .6), 0, 0, 0, 6);
      kanne(k, -.9, .82, .2, .4); kanne(k, 2.4, 0, .9, 2.4); stell(k, x, z, ry); }
    for (const [x, z] of [[-18.5, 6.5], [17.8, 10.8], [-9.5, -16]]) { const k = new Kit(); schatten.push([x + .7, z + .25, 4.5, 4, 0]);
      for (const [dx, dz] of [[0, 0], [1.5, .5]]) { k.cyl(M.rust, .68, .68, 1.9, dx, .95, dz, 0, 0, 0, 16); for (const y of [.5, 1.4, 1.88]) k.add(M.dark, new THREE.TorusGeometry(.69, .05, 5, 20), dx, y, dz, Math.PI / 2); k.cyl(M.brass, .14, .14, .12, dx + .3, 1.95, dz, 0, 0, 0, 8); }
      kanne(k, .1, 1.91, -.1, 1.2); stell(k, x, z, 0); }
    // ---- chains with hooks from a jib on each furnace side; they swing when the press hits
    const ketten = [];
    for (const sx of [-1, 1]) { const k = new Kit();
      k.box(M.paint, .7, 13, .7, 0, 6.5, -1.6).box(M.paint, .5, .5, 4.6, 0, 13, .4).beam(M.rust, V(0, 10.4, -1.4), V(0, 13, 1.4), .25).rivets(M.steel, V(0, 2, -1.22), V(0, 12, -1.22), 12, .12); stell(k, sx * 9.8, -16.5, 0);
      const h = new THREE.Group(); h.position.set(sx * 9.8, 12.75, -14.3); steht.add(h);
      const c = new Kit(); for (let j = 0; j < 13; j++) c.add(M.steel, new THREE.TorusGeometry(.2, .055, 5, 10), 0, -.16 - j * .3, 0, 0, j % 2 * Math.PI / 2);
      c.cyl(M.dark, .24, .24, .5, 0, -4.25, 0).add(M.dark, new THREE.TorusGeometry(.42, .12, 6, 16, Math.PI * 1.45), 0, -4.9, 0, 0, 0, Math.PI * .8); c.build(h); ketten.push(h); }
    // ---- two standing signs at the front
    for (const [x, z, i, ry] of [[-10.5, 19.5, 6, .3], [10.5, 19.5, 5, -.3]]) { const k = new Kit(); schatten.push([x, z, 4, 1.6, ry]);
      k.cyl(M.dark, .1, .1, 2.2, -1.3, 1.1, -.1).cyl(M.dark, .1, .1, 2.2, 1.3, 1.1, -.1).box(M.dark, 3.5, 1.2, .12, 0, 2.3, -.08); stell(k, x, z, ry); amOrt(i, 3.3, 0, 2.3, 0, x, z, ry); }
    alles.build(steht); fertig();
    { const probe = new THREE.Group(); ground(probe, 1, 1); const b = probe.children[0], im = new THREE.InstancedMesh(b.geometry, b.material, schatten.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      schatten.forEach(([x, z, w, d, ry], i) => im.setMatrixAt(i, m.compose(V(x, .05, z), q.setFromAxisAngle(V(0, 1, 0), ry), V(w, 1, d)))); im.frustumCulled = false; steht.add(im); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1); let druck = .45, swing = 0, war = 0;
    return (dt, beat, sec, build, ruck) => {
      // the manometers: low in the break, climbing through the build, falling back on the drop
      druck += ((sec === 'break' ? .12 : sec === 'build' ? .35 + .65 * build : .55) - druck) * Math.min(1, dt * (sec === 'drop' ? 4 : 1.2));
      UHR.forEach((x, i) => { const tick = sec === 'build' ? Math.sin(beat * 17 + i) * .05 * build : Math.sin(beat / 4 + i * 2) * .03;
        zeiger.setMatrixAt(i, m.compose(V(x, 6.6, -24.01), q.setFromEuler(e.set(0, 0, 2.3 - 4.6 * (druck + tick))), one)); });
      zeiger.instanceMatrix.needsUpdate = true;
      if (ruck > war + .3) swing = .1; war = ruck; swing *= Math.exp(-dt * .9);
      ketten.forEach((h, i) => { h.rotation.z = Math.sin(beat * 1.9 + i * 2) * (.006 + swing * .5); h.rotation.x = Math.sin(beat * 1.6 + i) * swing * .25; });
    };
  }
  // ================================================================ the works far below (stage four): halls, yards, two railways with
  // freight trains, cranes, stacks. It lies just above the ground plane of 17a-himmelswesen (y -92) and fades into the same haze.
  function distrikt({ part, steam, tex }) {
    const Y = -91.5, U = { uHaze: { value: C(0x6a3a22) }, uTex: { value: tex ?? null }, uMit: { value: tex ? 1 : 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: U, vertexColors: true, fog: false,
      vertexShader: `varying vec3 vC, vW, vN; void main(){ vC = color; vec4 w = vec4(position,1.);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w; vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal;
        #else
          vN = mat3(modelMatrix) * normal;
        #endif
        w = modelMatrix * w; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      // close up (only the race's near ride gets there) the walls are brick and sheet metal with the hall's texture, and the
      // lamps are turned down (the flash guard would drag them across the picture)
      fragmentShader: `uniform vec3 uHaze; uniform sampler2D uTex; uniform float uMit; varying vec3 vC, vW, vN; void main(){ float lit = step(1.01, max(vC.r, max(vC.g, vC.b)));   // colours above one are lamps
        vec3 n = normalize(vN); float f = .55 + .75 * max(0., n.y) + .35 * max(0., dot(n, normalize(vec3(.6, .1, .4))));
        vec3 c = mix(vC * f, vC * .8, lit); float nah = 1. - smoothstep(45., 100., length(vW - cameraPosition));
        if (lit > .5) c *= mix(1., min(1., .75 / max(c.r, 1e-3)), nah);
        else if (nah > 0.) {
          vec2 uv = abs(n.y) > .6 ? vW.xz : vec2(abs(n.x) > abs(n.z) ? vW.z : vW.x, vW.y);
          float t = uMit > .5 ? clamp(texture2D(uTex, uv / 9.).r / max(textureLod(uTex, uv / 9., 12.).r, .02), .4, 1.8) : 1.;
          float m;
          if (abs(n.y) < .6 && vC.r > vC.g * 1.5) {            // brick: courses with pale mortar
            vec2 b = uv / vec2(1.5, .65); b.x += step(1., mod(b.y, 2.)) * .5; vec2 g = fract(b);
            m = (step(.07, g.x) * step(.14, g.y) > .5 ? .8 + .5 * fract(sin(dot(floor(b), vec2(12.9, 78.2))) * 43758.5) : 1.9); }
          else m = .75 + .5 * smoothstep(-.3, .3, sin(uv.x * 6.5)) - .35 * step(.96, fract(uv.y / 3.2));   // corrugated sheet
          c *= mix(1., m * mix(1., t, .7), nah);
        }
        gl_FragColor = vec4(mix(c, uHaze, smoothstep(150., 620., length(vW.xz - cameraPosition.xz)) * (1. - lit * .5)), 1.); }` });
    // a tiny vertex colour merger: add(list, geometry, colour) -> one geometry
    const add = (L, geo, col, x = 0, y = 0, z = 0, ry = 0) => { const g = geo.index ? geo.toNonIndexed() : geo; g.rotateY(ry); g.translate(x, y, z);
      const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); L.push(g); };
    const box = (L, col, w, h, d, x, y, z, ry = 0) => add(L, new THREE.BoxGeometry(w, h, d), col, x, y, z, ry);
    const bauen = L => { const out = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color']) { const a = new Float32Array(L.reduce((n, g) => n + g.attributes.position.count * 3, 0)); let o = 0; for (const g of L) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, 3)); }
      return out; };
    let saat = 7; const z_ = (a = 0, b = 1) => a + (b - a) * ((saat = saat * 16807 % 2147483647) / 2147483647);   // the same town every time
    const WAND = [[.13, .05, .035], [.09, .055, .05], [.17, .075, .03], [.07, .06, .065]], DACH = [[.075, .05, .05], [.11, .045, .03], [.055, .06, .07]];
    const FENSTER = [[1.9, 1.05, .35], [1.6, .75, .2], [1.2, 1.15, .9]], wahl = a => a[Math.floor(z_() * a.length)];
    const GLEISE = [-78, 96], L = [], SCHLOTE = [];
    const PLAN = window.MASCH_TEILE.plan = [];   // footprints [x0, z0, x1, z1] of everything solid down here, for the race (16m-rennen)
    const belegt = (x, z, w, d, ry = 0) => { const a = Math.abs(Math.cos(ry)), b = Math.abs(Math.sin(ry)), hw = (w * a + d * b) / 2, hd = (w * b + d * a) / 2; PLAN.push([x - hw, z - hd, x + hw, z + hd]); };
    for (let gx = -6; gx <= 6; gx++) for (let gz = -6; gz <= 6; gz++) {
      const x = gx * 38 + z_(-9, 9), z = gz * 34 + z_(-8, 8), r = Math.hypot(x, z);
      if (r > 240 || GLEISE.some(g => Math.abs(z - g) < 19)) continue;
      const art = z_(), ry = z_() < .5 ? 0 : Math.PI / 2 * (z_() < .5 ? 1 : .12);
      box(L, [.045, .03, .026], z_(24, 36), .5, z_(22, 32), x, Y + .25, z, ry);                       // the yard it stands in
      if (art < .56) {   // a hall: brick body, saw-tooth or gable roof, a row of lit windows on both long sides
        const w = z_(13, 27), h = z_(4, 12), d = z_(8, 17), wand = wahl(WAND), dach = wahl(DACH), c = Math.cos(ry), sn = Math.sin(ry);
        box(L, wand, w, h, d, x, Y + h / 2, z, ry); belegt(x, z, w + .8, d + .8, ry);
        const teeth = z_() < .6 ? Math.floor(w / 4.5) : 0;
        for (let i = 0; i < teeth; i++) { const t = w / teeth, u = -w / 2 + (i + .5) * t, s = new THREE.Shape([[-t / 2, 0], [t / 2, 0], [t / 2, 2.6]].map(q => new THREE.Vector2(...q)));
          add(L, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(u, 0, -d / 2), dach, x, Y + h, z, ry); }
        if (!teeth) { const s = new THREE.Shape([[-d / 2 - .4, 0], [d / 2 + .4, 0], [0, 3]].map(q => new THREE.Vector2(...q))); add(L, new THREE.ExtrudeGeometry(s, { depth: w + .6, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2 - .3, 0, 0), dach, x, Y + h, z, ry); }
        if (z_() < .7) { const col = wahl(FENSTER), n = Math.floor(w / 2.6);
          for (let i = 0; i < n; i++) for (const sd of [-1, 1]) if (z_() < .6) { const u = -w / 2 + (i + .5) * w / n, v = sd * (d / 2 + .06); box(L, col, 1.1, Math.min(2.2, h * .4), .1, x + u * c + v * sn, Y + h * .55, z - u * sn + v * c, ry); } }
      } else if (art < .7) {   // tanks
        for (let i = 0; i < 3; i++) { const R = z_(3.2, 6), H = z_(5, 11), dx = (i - 1) * 9.5, dz = z_(-6, 6); belegt(x + dx, z + dz, R * 2 + .7, R * 2 + .7);
          add(L, new THREE.CylinderGeometry(R, R, H, 14), wahl(DACH), x + dx, Y + H / 2, z + dz); add(L, new THREE.SphereGeometry(R, 14, 4, 0, TAU, 0, Math.PI / 2).scale(1, .35, 1), [.12, .07, .04], x + dx, Y + H, z + dz);
          add(L, new THREE.TorusGeometry(R + .1, .25, 4, 20).rotateX(Math.PI / 2), [.2, .1, .05], x + dx, Y + H * .7, z + dz); }
      } else if (art < .86 && r > 62) {   // a stack, every one a different height
        const H = z_(14, 70), R = z_(1.6, 3.4); belegt(x, z, R * 2, R * 2); belegt(x + 7, z + 4, 10, 8);
        add(L, new THREE.CylinderGeometry(R * .66, R, H, 10), WAND[0], x, Y + H / 2, z);
        for (const f of [.86, .94]) add(L, new THREE.CylinderGeometry(R * (1 - .34 * f) + .3, R * (1 - .34 * f) + .3, H * .03, 10, 1, true), [.32, .17, .1], x, Y + H * f, z);
        box(L, [2.2, .5, .15], .8, .8, .8, x, Y + H + .5, z); box(L, wahl(WAND), 10, 4, 8, x + 7, Y + 2, z + 4);
        SCHLOTE.push([x, Y + H + 1, z]);
      } else {   // a coal heap and a lamp mast
        const R = z_(7, 12); add(L, new THREE.ConeGeometry(R, z_(3, 6), 9), [.03, .024, .022], x, Y + 2, z); belegt(x, z, R * 2, R * 2); belegt(x + 12, z, 1.4, 1.4);
        box(L, [.1, .08, .07], .5, 11, .5, x + 12, Y + 5.5, z); box(L, [2, 1.2, .5], 1.4, .6, 1.4, x + 12, Y + 11.2, z);
      }
    }
    // ---- the railways
    for (const z of GLEISE) {
      box(L, [.05, .04, .035], 640, .5, 11, 0, Y + .3, z);
      for (let x = -318; x <= 318; x += 4) box(L, [.11, .06, .035], 1, .25, 5.4, x, Y + .7, z);
      for (const d of [-1.7, 1.7]) box(L, [.42, .36, .32], 640, .35, .35, 0, Y + 1, z + d);
      for (let x = -200; x <= 200; x += 50) { box(L, [.09, .06, .05], .5, 9, .5, x, Y + 4.5, z + 7); box(L, [2.1, 1.3, .5], 1.1, .6, 1.1, x, Y + 9.2, z + 7); }
    }
    // ---- two gantry cranes over the southern line, their trolleys move
    const g = part(0, 0, 0, 1, .5, 'unfold'); g.add(new THREE.Mesh(bauen(L), mat));
    window.MASCH_TEILE.stadt = g;                 // the race rides inside this group, so it unfolds with the town
    const KRAN = [[-72, GLEISE[0]], [66, GLEISE[1]]], K = [], T = [], gelb = [.55, .3, .05];
    for (const [x, z] of KRAN) {
      for (const dx of [-5, 5]) for (const dz of [-15, 15]) box(K, gelb, 1, 24, 1, x + dx, Y + 12, z + dz);
      for (const dx of [-5, 5]) { box(K, gelb, 1.2, 1.6, 44, x + dx, Y + 24.5, z); for (let j = -20; j < 20; j += 5) box(K, gelb, .4, .4, 6, x + dx, Y + 22.6, z + j + 2.5); }
      box(K, [2.2, 1.4, .5], 2, 1, 2, x, Y + 26, z - 22);
    }
    box(T, [.3, .1, .05], 12, 2, 5, 0, Y + 25.5, 0); for (const dx of [-2, 2]) box(T, [.08, .06, .05], .25, 13, .25, dx, Y + 18.5, 0); box(T, [.16, .07, .04], 8, 4, 4, 0, Y + 10, 0);
    g.add(new THREE.Mesh(bauen(K), mat));
    const katze = new THREE.InstancedMesh(bauen(T), mat, KRAN.length); katze.frustumCulled = false; g.add(katze);
    // ---- the trains: one locomotive and twelve wagons per line, slowly, in opposite directions
    const W = [], W2 = [];
    box(W, [.05, .035, .03], 10.6, .7, 3.6, 0, 1.9, 0); box(W, [.3, .09, .04], 10, 2.8, 3.8, 0, 3.6, 0); box(W, [.1, .05, .035], 10.3, .35, 4.1, 0, 5.1, 0);
    for (let i = -4; i <= 4; i += 2) box(W, [.14, .05, .03], .35, 2.8, 4, i, 3.6, 0);
    for (const x of [-3.6, -2, 2, 3.6]) add(W, new THREE.CylinderGeometry(.75, .75, 3.9, 10).rotateX(Math.PI / 2), [.09, .07, .06], x, 1.5, 0);
    box(W2, [.05, .035, .03], 12, .8, 3.8, 0, 1.9, 0); add(W2, new THREE.CylinderGeometry(1.8, 1.8, 7.5, 14).rotateZ(Math.PI / 2), [.11, .11, .1], 1.2, 4, 0);
    box(W2, [.28, .1, .04], 3.6, 4.6, 4, -4.2, 4.6, 0); box(W2, [1.9, 1.2, .45], .2, 1.2, 3, -2.35, 5.6, 0); box(W2, [2.4, 1.9, 1.1], .3, .7, .7, 6.1, 2.8, 0); add(W2, new THREE.CylinderGeometry(.55, .75, 2.2, 10), [.06, .05, .05], 3.8, 6.6, 0);
    for (const x of [-4.4, -2.2, 1, 3.2, 5]) add(W2, new THREE.CylinderGeometry(.9, .9, 4.1, 10).rotateX(Math.PI / 2), [.09, .07, .06], x, 1.6, 0);
    const wagen = new THREE.InstancedMesh(bauen(W), mat, 24), loks = new THREE.InstancedMesh(bauen(W2), mat, 2);
    for (const im of [wagen, loks]) { im.frustumCulled = false; g.add(im); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V(1, 1, 1), auf = V(0, 1, 0);
    let weg = 130, rauch = 0;
    return (dt, beat) => {
      const h = window.HIMMEL?.sky?.hor; if (h) U.uHaze.value.copy(h).multiplyScalar(.82);
      weg += dt * 9;
      GLEISE.forEach((z, n) => { const dir = n ? -1 : 1, kopf = ((weg + n * 260) % 640) - 320; q.setFromAxisAngle(auf, n ? Math.PI : 0);
        for (let i = 0; i < 13; i++) { let x = kopf - i * 12.2; if (x < -320) x += 640; m.compose(V(x * dir, Y + .2, z), q, one); if (i) wagen.setMatrixAt(n * 12 + i - 1, m); else { loks.setMatrixAt(n, m); rauch -= dt; if (rauch < 0) { rauch = .22; steam.emit((x + 3.8) * dir, Y + 8, z, -dir * 2, rnd(2, 4), rnd(-.5, .5), rnd(3, 4.5), rnd(3, 4.5), .3); } } } });
      wagen.instanceMatrix.needsUpdate = loks.instanceMatrix.needsUpdate = true;
      KRAN.forEach(([x, z], i) => katze.setMatrixAt(i, m.compose(V(x, 0, z + Math.sin(beat / 64 * TAU + i * 2.4) * 12), q.identity(), one)));
      katze.instanceMatrix.needsUpdate = true;
      for (const [x, y, z] of SCHLOTE) if (Math.random() < dt * .25) steam.emit(x, y, z, rnd(0, 1.5), rnd(2, 4), rnd(-.5, .5), rnd(4, 6), rnd(5, 8), .3);
    };
  }
  window.MASCH_TEILE = { kanten, licht, anlage, details, distrikt, mech: { BAND, H0, H1, OBEN, TEIL, DIE, HINTEN, VORN, unten, vorschub, hoehe, mass, zahnProfil, MODUL, ZUG, zugWinkel } };
}
