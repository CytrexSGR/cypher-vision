// Cypher Vision · 16u-unterwasser-live (classic script, ?welt=unterwasser&stream=1): the under-water world played live, the home of dub.
// It runs after every other updater and takes over depth and light, the camera director and the wall.
//   bass → the water bends, the kelp heaves, a soft pressure wave on the one       echo throw → a ring of light goes out and comes back weaker
//   break → down into the deep (dark, plankton light, giant silhouettes)          build → up towards the light      drop → a swarm bursts open
// Chapters bring their own water colour, visitor, wall programmes and burst shape; the real time of day sets how much light is above.
{
  const UWX = window.__unterwasser, L = UWX?._L, S = window.STREAM;
  if (!UWX || !S) { console.warn('uw-live: world or stream missing'); }
  else {
  const { CAM, WALL, UW, WU, KELP, POST, POI, pressure } = UWX;
  const { V, hemi, SEABED, CORALS } = L;
  const SU = screenUniforms, B122 = 60 / 122;                      // CAM.set counts its length in beats of the old track's tempo
  const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const fade = (dt, k) => 1 - Math.exp(-dt * k);

  UW.scripted = true;                                              // 13d's own visitors stay out: the sections call them
  if (typeof LOGO !== 'undefined') LOGO.on = 0;                    // no lettering in the picture
  window.__buehne?.applyMode();                                    // 14h is loaded now: the platforms show wireframe animals

  // ---- the chapters: water (deep, shallow), glow (plankton, rings, swarm), wall programmes, visitor
  const PALS = [
    { deep: 0x04202c, high: 0x0e5a70, glow: 0x35f0d0, pal: [0x0a4f6a, 0x30c0d0, 0x80f0e0, 0xd0fff8], wall: [17, 20, 3], guest: 'manta' },
    { deep: 0x070f30, high: 0x153f7c, glow: 0x6a9cff, pal: [0x10307a, 0x3060e0, 0x6a50d0, 0xa0c0ff], wall: [19, 1, 17], guest: 'wal' },
    { deep: 0x140a2c, high: 0x2c3a72, glow: 0xc080ff, pal: [0x3a2a80, 0x6a4ad0, 0x30c0e0, 0xc0a0ff], wall: [20, 4, 19], guest: 'quallenshow' },
    { deep: 0x041f18, high: 0x1a6450, glow: 0x70ffa0, pal: [0x0d5a40, 0x30c080, 0x90f0a0, 0xe0ffd0], wall: [18, 3, 20], guest: 'delfine' },
    { deep: 0x10121f, high: 0x10606a, glow: 0xffa860, pal: [0x108a90, 0xff6a5a, 0xffb050, 0x40d0e0], wall: [17, 2, 20], guest: 'uboot' },
  ];
  let chapter = 0, C = PALS[0];
  const deepCol = new THREE.Color(C.deep), highCol = new THREE.Color(C.high), glowCol = new THREE.Color(C.glow);
  const palNow = C.pal.map(c => new THREE.Color(c)), tc = new THREE.Color(), fogCol = new THREE.Color();

  // ================================================================ echo rings: out, back weaker, out once more, gone
  const ringGeo = new THREE.PlaneGeometry(2, 2); ringGeo.rotateX(-Math.PI / 2);
  const RINGS = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({
      uniforms: { uR: { value: 0 }, uA: { value: 0 }, uDir: { value: 1 }, uCol: { value: new THREE.Color() } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uR, uA, uDir; uniform vec3 uCol; varying vec2 vP;
        void main(){
          float r = length(vP) * 190., a = 0.;
          for (int i = 0; i < 3; i++) {                                   // the front and two fainter repeats behind it
            float x = (r - uR + uDir * float(i) * 9.) / (1.1 + float(i) * .7);
            a += exp(-x * x) * pow(.45, float(i));
          }
          a += exp(-abs(r - uR) / 9.) * .12;
          a *= uA * smoothstep(3., 14., r);
          if (a < .004) discard;
          gl_FragColor = vec4(uCol * a, a);
        }` }));
    m.scale.set(190, 1, 190); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    return { m, t0: -99, dur: 1, k: 1 };
  });
  let ringI = 0, lastEcho = -99;
  const echo = (t, k = 1) => {
    const R = RINGS[ringI++ % RINGS.length];
    R.t0 = t; R.k = k; R.dur = 16 * 60 / S.bpm; R.m.visible = true; R.m.position.set(0, 4 + (ringI % 3) * 4, 0);
    R.m.material.uniforms.uCol.value.copy(glowCol);
    lastEcho = t;
  };
  const ringUpdate = t => {
    for (const R of RINGS) {
      if (!R.m.visible) continue;
      const k = (t - R.t0) / R.dur; if (k >= 1) { R.m.visible = false; continue; }
      const leg = k < .4 ? 0 : k < .75 ? 1 : 2, x = leg === 0 ? k / .4 : leg === 1 ? (k - .4) / .35 : (k - .75) / .25;
      const u = R.m.material.uniforms;
      u.uR.value = leg === 0 ? 6 + 150 * x : leg === 1 ? 156 - 140 * x : 16 + 80 * x;
      u.uDir.value = leg === 1 ? -1 : 1;
      u.uA.value = R.k * [1, .55, .28][leg] * smooth(x, 0, .08) * (leg === 2 ? 1 - x : 1 - x * .25);
    }
  };

  // ================================================================ plankton light: thousands of slow sparks, only in the dark
  const bio = (() => {
    const n = 3200, p = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * 190; p.set([Math.cos(a) * r, rnd(SEABED, 90), Math.sin(a) * r], i * 3); ph[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uBass: { value: 0 }, uCol: { value: glowCol } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float aPh; uniform float uT, uBass, uA; varying float vA;
        void main(){
          vec3 p = position;
          p.x += sin(uT * .17 + aPh * 40.) * 3.; p.y += sin(uT * .11 + aPh * 17.) * 2.5; p.z += cos(uT * .13 + aPh * 29.) * 3.;
          p.xz *= 1. + uBass * .03 * sin(length(p.xz) * .12 - uT * 2.);       // the bass rolls through the cloud
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          vA = uA * (.25 + .75 * pow(.5 + .5 * sin(uT * (.35 + aPh * .5) + aPh * 80.), 3.)) * exp(mv.z / 260.);
          gl_PointSize = min(14., (1.5 + 3.5 * fract(aPh * 7.)) * 110. / -mv.z); gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = vA * smoothstep(1., 0., d); if (a < .01) discard; gl_FragColor = vec4(uCol * a, a); }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
    return { pts, u: m.uniforms };
  })();

  // ================================================================ giants of the deep: dark bodies with a rim of light dots
  const GIANTS = (() => {
    const shapes = [
      // whale, side view, head towards +x
      [[50, 0], [46, 6], [34, 10], [14, 11], [-8, 8], [-28, 3], [-40, 2], [-52, 11], [-48, 1], [-53, -9], [-40, -1], [-24, -5], [-4, -9], [6, -17], [12, -10], [30, -9], [44, -5]],
      // manta, seen from below
      [[22, 0], [20, 6], [8, 10], [-2, 30], [-10, 36], [-8, 14], [-18, 4], [-50, .6], [-50, -.6], [-18, -4], [-8, -14], [-10, -36], [-2, -30], [8, -10], [20, -6]],
      // a long ribbon of a fish
      [[48, 0], [40, 5], [20, 4], [0, 5], [-20, 3], [-42, 2], [-60, 8], [-55, 0], [-60, -6], [-40, -2], [-20, -3], [0, -4], [20, -5], [42, -4]],
    ];
    const uT = { value: 0 }, uA = { value: 0 }, uFog = { value: fogCol };
    const WAVE = 'uniform float uTime; float bend(vec3 p){ return sin(p.x * .07 - uTime * .9) * (1. + max(0., -p.x) * .11) + sin(uTime * .7) * abs(p.z) * .1; }';
    return shapes.map((pts, i) => {
      const flat = i === 1, sh = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1])));
      const g = new THREE.ShapeGeometry(sh);
      const outline = sh.getSpacedPoints(220), op = new Float32Array(outline.length * 3);
      outline.forEach((q, j) => op.set([q.x, q.y, 0], j * 3));
      const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.BufferAttribute(op, 3));
      if (flat) { g.rotateX(Math.PI / 2); og.rotateX(Math.PI / 2); }
      const u = { uTime: uT, uA, uFog, uCol: { value: glowCol } };
      const body = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
        vertexShader: WAVE + 'void main(){ vec3 p = position; p.y += bend(p); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
        fragmentShader: 'uniform vec3 uFog; uniform float uA; void main(){ gl_FragColor = vec4(uFog * .22, uA * .94); }' }));
      const rim = new THREE.Points(og, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
        vertexShader: WAVE + `uniform float uA; varying float vA; void main(){ vec3 p = position; p.y += bend(p); vec4 mv = modelViewMatrix * vec4(p, 1.);
          vA = uA * (.35 + .65 * pow(.5 + .5 * sin(position.x * .16 - uTime * 1.3), 4.)); gl_PointSize = min(7., 620. / -mv.z); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = vA * smoothstep(1., .1, d); if (a < .01) discard; gl_FragColor = vec4(uCol * a, a); }' }));
      const grp = new THREE.Group(); body.frustumCulled = rim.frustumCulled = false; body.renderOrder = 2; rim.renderOrder = 3; grp.add(body, rim); scene.add(grp);
      return { g: grp, uT, uA, i };
    });
  })();
  const giantUpdate = (t, a) => {                                   // they cross in front of the stage side, never behind the wall
    for (const G of GIANTS) {
      G.g.visible = a > .02; if (!G.g.visible) continue;
      const w = t * .022 + G.i * 2.1, an = Math.sin(w) * 1.5, R = 150 + G.i * 25;
      G.g.position.set(Math.sin(an) * R, 30 + G.i * 14 + Math.sin(t * .05 + G.i) * 8, Math.cos(an) * R);
      const dir = Math.cos(w) >= 0 ? 1 : -1;
      G.g.rotation.set(G.i === 1 ? -.55 : 0, an + (dir > 0 ? 0 : Math.PI), 0, 'YXZ');
    }
    if (GIANTS.length) { GIANTS[0].uT.value = t; GIANTS[0].uA.value = a; }
  };

  // ================================================================ the drop: a swarm bursts open (ball, wheel or rising spiral)
  const burst = (() => {
    const n = 1600, base = new THREE.OctahedronGeometry(1, 0); base.scale(.22, .3, 1.15);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', base.getAttribute('position'));
    const d = new Float32Array(n * 3), r = new Float32Array(n * 3), v = V(0, 0, 0);
    for (let i = 0; i < n; i++) { v.randomDirection(); d.set([v.x, v.y, v.z], i * 3); r.set([Math.random(), Math.random(), Math.random()], i * 3); }
    g.setAttribute('aDir', new THREE.InstancedBufferAttribute(d, 3)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(r, 3)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uShape: { value: 0 }, uCol: { value: glowCol } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec3 aDir, aRnd; uniform float uT, uShape; varying float vK;
        vec3 at(float t){
          float open = (1. - exp(-t * (.7 + aRnd.x * .8))) * (26. + 46. * aRnd.y) + t * 1.4;
          vec3 d = aDir;
          if (uShape > .5 && uShape < 1.5) d = normalize(vec3(d.x, d.y * .12, d.z));
          float a = t * (.16 + .2 * aRnd.z) + (uShape > 1.5 ? open * .06 : 0.);
          float c = cos(a), s = sin(a); d.xz = mat2(c, -s, s, c) * d.xz;
          vec3 p = d * open;
          if (uShape > 1.5) { p.xz *= .55; p.y = abs(p.y) * .5 + t * (2. + 4. * aRnd.y); }
          p.y *= .65;
          return p + vec3(0., 16., 0.);
        }
        void main(){
          vec3 p = at(uT), f = normalize(at(uT + .08) - p), side = normalize(cross(f, vec3(0., 1., .001))), up = cross(side, f);
          vec3 q = position; q.x += sin(uT * 9. + aRnd.x * 6. + q.z * 2.2) * .18 * max(0., -q.z);
          vec3 w = p + (side * q.x + up * q.y + f * q.z) * (.7 + aRnd.z * .8);
          vK = .35 + .65 * aRnd.x + position.z * .2;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: `uniform float uA; uniform vec3 uCol; varying float vK; void main(){ gl_FragColor = vec4(uCol * vK * uA * .8, uA); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 6; scene.add(mesh);
    let t0 = -99, count = 0;
    return {
      go(t) { t0 = t; m.uniforms.uShape.value = (chapter + count++) % 3; mesh.visible = true; },
      update(t) {
        if (!mesh.visible) return;
        const k = t - t0; if (k > 22) { mesh.visible = false; return; }
        m.uniforms.uT.value = k; m.uniforms.uA.value = smooth(k, 0, .35) * (1 - smooth(k, 13, 22));
      } };
  })();

  // ================================================================ the camera: slow shots by section, cut on the bar
  const flatY = (y, lo) => Math.max(y, lo);
  Object.assign(CAM.shots, {
    l_orbit:  (s, k, p, l) => { const a = CAM.a0 + s * .055, R = 36 - k * 7; p.set(Math.sin(a) * R, 11 + Math.sin(s * .09) * 3, Math.cos(a) * R); l.set(0, 6.5, 0); },
    l_low:    (s, k, p, l) => { const a = Math.sin(CAM.a0) * .7 + (k - .5) * .5; p.set(Math.sin(a) * 48, flatY(-1 + k * 5, -1), Math.cos(a) * 48); l.set(0, 13, -10); },
    l_crane:  (s, k, p, l) => { const e = k * k * (3 - 2 * k); p.set(-34 + e * 20, 6 + e * 44, 72 - e * 12); l.set(0, 8 + e * 4, -20); },
    l_forest: (s, k, p, l) => { p.set(-92 + k * 26, 12 + k * 4, 78 - k * 22); l.set(-20, 16, 0); },
    l_deep:   (s, k, p, l) => { const G = GIANTS[Math.floor(CAM.a0) % 3].g.position; p.set(8 - k * 16, 17 + k * 5, -36); l.copy(G).multiplyScalar(.75); l.y = G.y * .75 + 6; },
    l_floor:  (s, k, p, l) => { const a = CAM.a0 + s * .025; p.set(Math.sin(a) * 88, SEABED + 9 + k * 5, Math.cos(a) * 88); l.set(0, 12, 0); },
    l_above:  (s, k, p, l) => { const a = CAM.a0 + s * .035; p.set(Math.sin(a) * 40, 78 - k * 22, Math.cos(a) * 40 + 30); l.set(0, 0, -6); },
    l_rise:   (s, k, p, l) => { const e = CAM.prog * CAM.prog; p.set(14 - e * 10, -4 + e * 40, 62 - e * 14); l.set(0, 6 + e * 46, -12); },
    l_burst:  (s, k, p, l) => { const a = Math.sin(CAM.a0) * .5 + (k - .5) * .35, R = 66 + k * 34; p.set(Math.sin(a) * R, 14 + k * 14, Math.cos(a) * R); l.set(0, 18, 0); },
  });
  CAM.prog = 0;
  const POOL = {
    groove: ['l_orbit', 'l_low', 'l_crane', 'l_forest', 'riff', 'front', 'taenzer', 'vent', 'swarm', 'seabed', 'wide', 'l_above', 'wandnah', 'kelp'],
    break:  ['l_deep', 'l_deep', 'quallen', 'l_floor', 'surface', 'l_above'],
    build:  ['l_rise'],
    drop:   ['l_burst'] };
  const recent = [];
  let shotBar = -99, shotLen = 8, shotSec = '';
  const pick = sec => {
    const pool = POOL[sec].filter(n => CAM.shots[n] && !recent.includes(n)), from = pool.length ? pool : POOL[sec];
    return from[Math.floor(Math.random() * from.length)];
  };
  const cut = (sec, t, bar, beat) => {
    const name = pick(sec);
    shotBar = bar; shotSec = sec;
    shotLen = sec === 'break' ? 16 : sec === 'drop' ? 8 : sec === 'build' ? 16 : [8, 12, 16][Math.floor(Math.random() * 3)];
    const bars = sec === 'build' ? Math.max(4, Math.min(16, S.toDrop() || 8)) : shotLen;
    CAM.set(name, t, beat, bars * 4 * (60 / S.bpm) / B122);
    recent.push(name); while (recent.length > 4) recent.shift();
  };
  CAM.timeline = () => true;                                       // the old directors stay out; cuts come from below
  REGIE.camFn = (p, l) => { if (!CAM.shot) return; const s = clock.elapsedTime - CAM.startT; CAM.shot(s, Math.min(1, s / (CAM.len * B122)), p, l); };

  // ================================================================ the wall: calm programmes in the chapter's colours
  let wallMode = 17, wallPrev = 17, wallT = -99, wallI = 0;
  const wallTo = (mode, t) => { if (mode === wallMode) return; wallPrev = wallMode; wallMode = mode; wallT = t; };
  WALL.update = () => {};
  const wallDraw = (t, dt, depth, kick) => {
    SU.uMode.value = wallMode; SU.uPrevMode.value = wallPrev; SU.uMorph.value = Math.min(1, (t - wallT) / (8 * 60 / S.bpm));
    SU.uPalOn.value = 1; for (let j = 0; j < 4; j++) SU.uPal.value[j].copy(palNow[j]);
    SU.uTintA.value.copy(glowCol); SU.uTintB.value.copy(glowCol); SU.uKick.value = kick;
    SU.uWild.value = 0; SU.uMirror.value = 0; SU.uInvert.value = 0; SU.uFlash.value = 0; SU.uFrac.value = 0; SU.uFracMix.value = 0; SU.uShape.value = 0; SU.uUnder.value = 0;
    SU.uBeatN.value = Math.floor(S.beat());
    SU.uBright.value = .85 - depth * .68;
    mediaTarget = 0;
    screenGlow.color.copy(glowCol);
  };

  // ================================================================ the sections call the old cues
  const cue = n => CUE.fire(n);
  const guest = () => {
    if (C.guest === 'uboot') UWX.SUBS.spawn({ near: true }); else cue(C.guest);
  };
  let phraseN = 0;
  S.on('kapitel', st => {
    let h = 0; for (const c of st.kapitel.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    chapter = h % PALS.length; if (PALS[chapter] === C) chapter = (chapter + 1) % PALS.length;
    C = PALS[chapter]; phraseN = 0; wallI = 0; wallTo(C.wall[0], clock.elapsedTime); guest();
  });
  S.on('phrase', () => {
    phraseN++;
    if (phraseN % 2 === 0) wallTo(C.wall[++wallI % C.wall.length], clock.elapsedTime);
    if (sec === 'groove') { cue(['schwarm', 'licht', 'korallen', 'blasen', 'fischzug'][(phraseN + chapter) % 5]); if (phraseN % 6 === 3) guest(); }
  });
  S.on('label', text => { if (/echo|delay|throw|hall/i.test(text)) echo(clock.elapsedTime); });
  S.on('drop', () => {
    const t = clock.elapsedTime;
    burst.go(t); echo(t, 1.2); cue('druckwelle'); cue('blasen'); cue('schwarm'); cue('korallen');
    if ((chapter + phraseN) % 2) cue('quallen'); else cue('manta');
  });

  // ================================================================ every frame, after the world's own updaters
  let sec = 'groove', depth = .35, bassS = 0, midAvg = 0, lastBar = 0, buildD = 8, groove = 1;
  updaters.push((t, dt) => {
    const st = S.st; if (!st?.kapitel) return;
    UW.forced = true; UW.forcedAt = 0; UW.scripted = true; UW.shake = 0;
    const d = S.toDrop(), beat = S.beat(), bar = Math.floor(beat / 4) + 1;
    const was = sec;
    sec = !st.kick ? (st.art === 'break' && d > 4 ? 'break' : d <= 8 ? 'build' : 'break') : A.section === 'drop' ? 'drop' : 'groove';
    if (sec === 'build' && was !== 'build') { buildD = Math.max(1, Math.min(8, d)); cue('licht'); }
    if (sec === 'break' && was !== 'break') { cue('ruhe'); cue(chapter % 2 ? 'wal' : 'quallen'); }
    const prog = sec === 'build' ? clamp(1 - d / buildD, 0, 1) : 0;
    CAM.prog += ((sec === 'build' ? prog : 0) - CAM.prog) * fade(dt, 2);

    bassS += (A.bass - bassS) * fade(dt, A.bass > bassS ? 9 : 2.5);
    const barNew = bar !== lastBar; lastBar = bar;
    if (camMode !== 'free') {
      if (camMode !== 'shot') { camMode = 'shot'; controls.enabled = false; }
      if (!shotSec || (barNew && (sec !== shotSec || bar - shotBar >= shotLen || bar < shotBar))) cut(sec, t, bar, A.beatCount);
    }
    if (barNew) {
      if ((sec === 'groove' || sec === 'drop') && bassS > .3 && bar % 2 === 0) pressure(.16 + bassS * .22, 2.4);
      if (sec === 'build') { cue('blasen'); if (bar % 2 === 0) echo(t, .35 + prog * .45); }
    }
    // an echo throw: a stab in the mids that stands out of what ran before
    midAvg += (A.mid - midAvg) * fade(dt, 1.1);
    if (A.mid - midAvg > .11 && t - lastEcho > 16 * 60 / S.bpm) echo(t, .8);

    // ---- depth: 0 just under the light, 1 the abyss
    const want = sec === 'break' ? 1 : sec === 'build' ? .9 - prog * .8 : sec === 'drop' ? .05 : .34 + Math.sin(beat / 64 * Math.PI) * .08;
    depth += (want - depth) * fade(dt, sec === 'drop' ? 2.2 : sec === 'break' ? .7 : .9);
    const now = new Date(), hour = now.getHours() + now.getMinutes() / 60, day = .5 - .5 * Math.cos((hour - 2) / 24 * 2 * Math.PI);
    const lit = 1 - depth;
    const k = fade(dt, .5);
    deepCol.lerp(tc.set(C.deep), k); highCol.lerp(tc.set(C.high), k); glowCol.lerp(tc.set(C.glow), k);
    for (let j = 0; j < 4; j++) palNow[j].lerp(tc.set(C.pal[j]), k);
    fogCol.copy(deepCol).lerp(highCol, lit * (.45 + .55 * day));
    if (hour > 5 && hour < 9 || hour > 17 && hour < 21) fogCol.r *= 1.35;           // low sun: a little warmth in the water
    WU.uFogCol.value.copy(fogCol); scene.fog.color.copy(fogCol); scene.background.copy(fogCol);
    WU.uFogD.value = scene.fog.density = .0026 + depth * .0017;
    WU.uDawn.value = lit * (.35 + .65 * day);
    hemi.intensity = .14 + lit * (.8 + day * .5);
    riftLight.intensity = .08 + lit * .75;
    scene.environmentIntensity = .04 + lit * .12;
    const rays = lit * (.5 + day * .4) + bassS * .2 * lit + UW.rayBoost * .5;
    WU.uRays.value = rays;
    if (POST.fin) POST.fin.uniforms.uRayK.value = lit * (.28 + bassS * .12);
    UW.lightK = .15 + lit * .85; UW.lightBlue = depth > .6;
    UW.rip = UW.rip || { sub: 1, arr: .4 }; UW.rip.sub = sec === 'break' ? .35 : 1; UW.rip.arr = sec === 'break' ? 0 : .45;

    // ---- the bass moves water and plants
    groove += ((sec === 'break' ? 0 : 1) - groove) * fade(dt, .8);
    WU.uGroove.value = groove; WU.uBeatPos.value = beat;
    WU.uHeave.value = bassS * groove;
    if (POST.grade) POST.grade.uniforms.uDist.value = .0005 + bassS * .0017;

    // corals glow of their own in the dark
    const ck = .35 + A.mid * .9 + UW.coralFlash * 1.6 + depth * 1.3 + S.puls * .25 * groove;
    for (const c of CORALS.mats) c.mat.emissiveIntensity = c.k * ck + c.f * UW.coralFlash * .5;

    ringUpdate(t);
    bio.u.uT.value = t; bio.u.uA.value = smooth(depth, .2, .95) + burst_glow(dt); bio.u.uBass.value = bassS; bio.pts.visible = bio.u.uA.value > .02;
    giantUpdate(t, smooth(depth, .45, .9));
    burst.update(t);
    wallDraw(t, dt, depth, S.puls * groove);
  });
  // a little plankton light stays after a drop
  let glowK = 0;
  function burst_glow(dt) { glowK = sec === 'drop' ? .25 : glowK * Math.exp(-dt * .2); return glowK; }

  UWX.LIVE = { get sec() { return sec; }, get depth() { return depth; }, get shot() { return CAM.name; }, echo: () => echo(clock.elapsedTime), shots: Object.values(POOL).flat() };
  }
}
