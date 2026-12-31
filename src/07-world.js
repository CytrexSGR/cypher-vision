// Cypher Vision · 07-world (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ World detail: the space scenery of the island (07-basis holds the shared helpers)

// ---- truss arch with moving heads
{
  const g = add(stage, new THREE.Group());
  const H = 16, X = 26, Z = -1;
  for (const sx of [-1, 1]) {                                 // floating beams on thrusters
    truss(g, new THREE.Vector3(sx * X - 2.6, H, Z), new THREE.Vector3(sx * X + 2.6, H, Z), .6);
    const s = add(g, new THREE.Mesh(new THREE.BoxGeometry(5, .1, .1), glowMat(0xff3322)));
    s.position.set(sx * X, H + .4, Z + .35); g.userData['strip' + sx] = s;
    for (const ox of [-2.1, 2.1]) { const th = thruster(.55); th.position.set(sx * X + ox, H - 1.1, Z); g.add(th); }
  }
  g.userData.hover = true;
  // beam: open cone, fades along its length
  const beamMat = c => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(c) }, uI: { value: .5 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uI; varying float vY; void main(){ gl_FragColor = vec4(uColor * pow(vY, 2.2) * uI, 1.); }`
  });
  const heads = [];
  for (let i = 0; i < 6; i++) {
    const sx = i < 3 ? -1 : 1;
    const hd = add(g, new THREE.Group());
    hd.position.set(sx * X + ((i % 3) - 1) * 1.6, H - .55, Z + .2);
    hd.userData.baseZ = -sx * .78;
    add(hd, new THREE.Mesh(new THREE.BoxGeometry(.6, .4, .5), metal)).position.y = .25;
    const yoke = add(hd, new THREE.Group());
    add(yoke, new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, .55, 16), metal));
    const lens = add(yoke, new THREE.Mesh(new THREE.CircleGeometry(.22, 16), glowMat(0xffffff)));
    lens.rotation.x = Math.PI / 2; lens.position.y = -.28;
    const geo = new THREE.ConeGeometry(2.6, 34, 24, 1, true); geo.translate(0, -17, 0);
    const beam = add(yoke, new THREE.Mesh(geo, beamMat(i % 2 ? 0xff3322 : 0x33ddff)));
    heads.push({ yoke, beam, lens, i, base: hd.userData.baseZ });
  }
  updaters.push((t, dt) => {
    const pat = Math.floor(A.beatCount / 16) % 3;           // pattern changes every 16 beats
    g.position.y = Math.sin(t * .7) * .35;
    heads.T = (heads.T || 0) + dt * (A.section === 'build' ? 1 + A.intensity * 3 : A.section === 'break' ? .4 : A.section === 'drop' ? 1.6 : 1);
    const T = heads.T;
    for (const h of heads) {
      const ph = T * .8 + h.i * (pat === 1 ? .9 : .35);
      const sweep = pat === 2 ? Math.sin(T * 2 + (h.i % 2) * Math.PI) * .5 : Math.sin(ph) * .55;
      h.yoke.rotation.set(-.25 + Math.cos(ph * .7) * .25, 0, h.base + sweep * .7);
      h.beam.material.uniforms.uI.value = (.18 + A.high * .7 + A.beat * .5) * sectionGain();
      if (A.beat > .95) h.beam.material.uniforms.uColor.value.setHSL(PALETTE[(A.beatCount + h.i) % PALETTE.length], 1, .55);
      h.lens.material.color.copy(h.beam.material.uniforms.uColor.value);
    }
    for (const sx of [-1, 1]) g.userData['strip' + sx].material.color.setHSL(.1 - A.mid * .1, 1, .3 + A.beat * .4);
  });
}

// ---- floating sound monoliths with shockwave rings
{
  const mons = [], waves = [];
  const shell = new THREE.MeshStandardMaterial({ color: 0x0e1118, metalness: .9, roughness: .25 });
  for (const sx of [-1, 1]) {
    const m = add(stage, new THREE.Group());
    m.position.set(sx * 11.5, 7.5, 3); m.rotation.y = -sx * .35;
    const body = add(m, new THREE.Mesh(new THREE.CapsuleGeometry(1.7, 5.5, 8, 24), shell)); body.scale.z = .7;
    add(m, new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CapsuleGeometry(1.72, 5.5, 4, 12), 30), new THREE.LineBasicMaterial({ color: 0x3388ff, transparent: true, opacity: .5 })));
    const drivers = [];
    for (const [y, r] of [[2.1, .55], [.2, 1.25], [-2.2, 1.25]]) {
      const cone = add(m, new THREE.Mesh(new THREE.ConeGeometry(r * .9, .5, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x20242e, metalness: .4, roughness: .6, side: THREE.DoubleSide })));
      cone.rotation.x = -Math.PI / 2; cone.position.set(0, y, 1.05);
      const ring = add(m, new THREE.Mesh(new THREE.TorusGeometry(r, .07, 8, 48), glowMat(0x33ddff))); ring.position.set(0, y, 1.2);
      const dust = add(m, new THREE.Mesh(new THREE.CircleGeometry(r * .3, 24), glowMat(0xffffff))); dust.position.set(0, y, 1.35);
      drivers.push({ cone, ring, dust, big: r > 1 });
    }
    // halo ring around the monolith
    const halo = add(m, new THREE.Mesh(new THREE.TorusGeometry(2.6, .04, 6, 96), glowMat(0xff3322, .8)));
    for (const oy of [-4.2, 4.2]) { const th = thruster(.6); th.position.set(0, oy < 0 ? -4.6 : 4.4, 0); if (oy > 0) th.visible = false; m.add(th); }
    mons.push({ m, drivers, halo, sx, ph: sx > 0 ? 0 : Math.PI });
  }
  const waveGeo = new THREE.TorusGeometry(1, .05, 6, 64);
  let lastBeat = 0;
  updaters.push((t, dt) => {
    for (const mo of mons) {
      mo.m.position.y = 7.5 + Math.sin(t * .6 + mo.ph) * .5;
      mo.halo.rotation.x = t * .4; mo.halo.rotation.y = t * .3 * mo.sx;
      mo.halo.material.opacity = .3 + A.beat * .6;
      for (const d of mo.drivers) {
        const p = d.big ? A.bass : A.high;
        d.cone.position.z = 1.05 + p * .35; d.dust.position.z = 1.35 + p * .4;
        d.ring.material.color.setHSL(d.big ? .58 - A.bass * .55 : .14, 1, .35 + p * .45);
      }
    }
    // a shockwave ring from every big driver on the beat
    if (A.lastBeat !== lastBeat && A.section !== 'break' && (A.section === 'drop' || A.beatCount % 2 === 0)) {   // every beat in the drop, every second otherwise, none in the break
      lastBeat = A.lastBeat;
      for (const mo of mons) for (const d of mo.drivers) if (d.big) {
        const w = add(scene, new THREE.Mesh(waveGeo, glowMat(0x66ccff, .9)));
        d.ring.getWorldPosition(w.position); d.ring.getWorldQuaternion(w.quaternion);
        const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(w.quaternion);
        waves.push({ w, dir, life: 1 });
      }
    }
    for (const wv of waves) {
      wv.life -= dt * 1.6; wv.w.position.addScaledVector(wv.dir, dt * 26);
      wv.w.scale.setScalar(1.2 + (1 - wv.life) * 3.2); wv.w.material.opacity = Math.max(0, wv.life) * .45;
    }
    for (let i = waves.length - 1; i >= 0; i--) if (waves[i].life <= 0) { scene.remove(waves[i].w); waves[i].w.material.dispose(); waves.splice(i, 1); }
  });
}

// ---- holo rings: a small gyroscope over the DJ, big rings along the island edge
{
  function holoRing(parent, radius, thick, color, ticks, tickSize) {
    const r = add(parent, new THREE.Mesh(new THREE.TorusGeometry(radius, thick, 6, Math.max(64, Math.round(radius * 12))), glowMat(color, .85)));
    for (let k = 0; k < ticks; k++) {
      const s = add(r, new THREE.Mesh(new THREE.BoxGeometry(tickSize, thick * 2, thick * 2), glowMat(0xffffff, .8)));
      const a = k / ticks * Math.PI * 2; s.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0); s.rotation.z = a + Math.PI / 2;
    }
    return r;
  }
  // gyroscope: three nested rings, each spinning on its own axis
  const gyro = add(stage, new THREE.Group()); gyro.position.set(0, 9.6, -0.7);
  const small = [[1.3, 0x33ddff], [1.75, 0xff3322], [2.2, 0xffcc22]].map(([rad, c]) => holoRing(gyro, rad, .035, c, 12, .22));
  const core = add(gyro, new THREE.Mesh(new THREE.IcosahedronGeometry(.28, 1), glowMat(0xffffff)));
  // outer rings: spectrum crown, data band, comets
  const SPEC_N = 96, specBars = [];
  const crown = add(island, new THREE.Group());
  for (let i = 0; i < SPEC_N; i++) {
    const a = i / SPEC_N * Math.PI * 2;
    const b = add(crown, new THREE.Mesh(new THREE.BoxGeometry(.7, 1, .25), glowMat(0xffffff, .9)));
    b.position.set(Math.cos(a) * 33.5, 0, Math.sin(a) * 33.5); b.rotation.y = -a + Math.PI / 2;
    specBars.push(b);
  }
  const bandPivot = add(island, new THREE.Group()); bandPivot.position.y = -3;
  const band = add(bandPivot, new THREE.Mesh(new THREE.RingGeometry(37, 40, 256, 1), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `uniform float uTime, uBass, uMid, uHigh, uBeat; varying vec2 vP;
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x)/6.2831 + .5;
        float lane = floor((r - 37.)/.6);                                   // five lanes
        float dir = mod(lane, 2.) < .5 ? 1. : -1.;
        float x = a*220. + dir*uTime*(6. + lane*2.) * (1. + uMid*2.);
        float cell = floor(x);
        float on = step(.55 - uHigh*.3, hash(vec2(cell, lane)));
        float dash = on * smoothstep(.5, .35, abs(fract(x) - .5));
        float edge = exp(-abs(r - 37.)*8.) + exp(-abs(r - 40.)*8.);
        vec3 col = lane < 1. ? vec3(.2,.5,1.) : lane < 2. ? vec3(.2,1.,.5) : lane < 3. ? vec3(1.,.85,.2) : lane < 4. ? vec3(1.,.25,.1) : vec3(.3,.8,1.);
        vec3 c = col * dash * (.5 + uBeat) + vec3(.4,.7,1.) * edge * (.25 + uBass*.8);
        gl_FragColor = vec4(c, 1.);
      }`
  })));
  band.rotation.x = -Math.PI / 2;
  const comets = [];
  for (let i = 0; i < 6; i++) {
    const col = [0x3388ff, 0x33ff88, 0xffcc22, 0xff3322, 0x33ddff, 0xffffff][i];
    const head = add(island, new THREE.Mesh(new THREE.SphereGeometry(.45, 16, 12), glowMat(col)));
    const N = 40, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const cols = new Float32Array(N * 3), c = new THREE.Color(col);
    for (let k = 0; k < N; k++) { const f = 1 - k / N; cols.set([c.r * f, c.g * f, c.b * f], k * 3); }
    tg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const trail = add(island, new THREE.Line(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending })));
    comets.push({ head, trail, N, a: i / 6 * Math.PI * 2, tilt: (Math.random() - .5) * .5, r: 43 + Math.random() * 5, sp: .25 + Math.random() * .2, hist: [] });
  }
  const p4 = t => { const h = [.6, .37, .13, .02][Math.floor(((t % 1) + 1) % 1 * 4)]; return h; };
  updaters.push((t, dt) => {
    const sp = dt * (.6 + A.mid * 2.5) * (A.section === 'build' ? 1 + A.intensity * 4 : A.section === 'break' ? .35 : 1);
    small[0].rotation.x += sp * 1.3; small[0].rotation.y += sp * .4;
    small[1].rotation.y += sp * 1.1; small[1].rotation.z += sp * .5;
    small[2].rotation.z += sp * .9; small[2].rotation.x -= sp * .7;
    small.forEach(r => r.material.opacity = .45 + A.beat * .55);
    core.scale.setScalar(1 + A.bass * 1.2);
    gyro.position.y = 9.6 + Math.sin(t * .9) * .15;
    specBars.forEach((b, i) => {
      const k = Math.abs(i / SPEC_N * 2 - 1);                               // mirrored spectrum
      const v = audioData[Math.floor(k * 300) + 1] / 255;
      b.scale.y = .3 + v * 9; b.position.y = b.scale.y / 2 + .1;
      b.material.color.setHSL(p4(k * .9), 1, .3 + v * .4);
    });
    band.rotation.z += dt * .02;
    // slow wobble on two axes, a little more with the bass
    const wob = .07 + A.bass * .05;
    crown.rotation.x = Math.sin(t * .23) * wob;       crown.rotation.z = Math.cos(t * .19) * wob;
    bandPivot.rotation.x = Math.sin(t * .17 + 2) * wob * 1.4; bandPivot.rotation.z = Math.cos(t * .21 + 1) * wob * 1.4;
    for (const c of comets) {
      c.a += dt * c.sp * (1 + A.bass);
      const p = new THREE.Vector3(Math.cos(c.a) * c.r, Math.sin(c.a * 2 + c.tilt * 5) * 6 + 2, Math.sin(c.a) * c.r);
      p.applyAxisAngle(new THREE.Vector3(1, 0, 0), c.tilt);
      c.head.position.copy(p); c.head.scale.setScalar(1 + A.beat * .8);
      c.hist.unshift(p.clone()); if (c.hist.length > c.N) c.hist.pop();
      const arr = c.trail.geometry.attributes.position;
      for (let k = 0; k < c.N; k++) { const q = c.hist[Math.min(k, c.hist.length - 1)]; arr.setXYZ(k, q.x, q.y, q.z); }
      arr.needsUpdate = true;
    }
  });
}

// ---- glowing alien vegetation: grass field, trees with light canopies, hanging vines
const floraMats = [0x33aaff, 0xff3322, 0xddff33, 0x33ff88].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .8, roughness: .4 }));
const barkMat = new THREE.MeshStandardMaterial({ color: 0x141a22, roughness: .8, metalness: .2 });
const trees = [];
function glowTree(parent, pos, scale = 1) {
  const g = add(parent, new THREE.Group()); g.position.copy(pos);
  const lean = new THREE.Vector3((Math.random() - .5) * 2, 0, (Math.random() - .5) * 2);
  const pts = [0, .35, .7, 1].map(k => new THREE.Vector3(lean.x * k * k, k * 7, lean.z * k * k).multiplyScalar(scale));
  add(g, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .28 * scale, 6), barkMat));
  const crown = add(g, new THREE.Group()); crown.position.copy(pts[3]);
  const band = Math.floor(Math.random() * floraMats.length);
  for (let i = 0; i < 9; i++) {
    const b = add(crown, new THREE.Mesh(new THREE.SphereGeometry((.35 + Math.random() * .5) * scale, 12, 8), floraMats[(band + (i % 2)) % floraMats.length]));
    b.position.set((Math.random() - .5) * 3.2, (Math.random() - .3) * 1.6, (Math.random() - .5) * 3.2).multiplyScalar(scale);
    // thin stalk to each light
    rod(crown, new THREE.Vector3(), b.position.clone(), .05 * scale, barkMat);
  }
  trees.push({ g, crown, ph: Math.random() * 6 });
  return g;
}
updaters.push((t) => {
  floraMats.forEach((m, i) => m.emissiveIntensity = .4 + [A.bass, A.mid, A.high, A.mid][i] * 1.8 + A.beat * .3);
  for (const tr of trees) { tr.crown.rotation.y = Math.sin(t * .4 + tr.ph) * .15; tr.g.rotation.z = Math.sin(t * .6 + tr.ph) * .03 * (1 + A.bass); }
});

// island floor visualizer: spectrum rays from the stage edge, a ring wave per beat, hex grid on the bass
{
  const floorViz = new THREE.Mesh(new THREE.CircleGeometry(29.8, 160), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `
      uniform sampler2D uAudio; uniform float uTime, uBass, uMid, uHigh, uBeat, uHue; varying vec2 vP;
      #define PI 3.14159265
      float fft(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .25)).r; }
      vec3 p4(float t){                                        // blue, green, yellow, red: no purple
        t = fract(t); t = (t < .5 ? t * 2. : 2. - t * 2.) * 3.;
        vec3 c0 = vec3(.15,.45,1.), c1 = vec3(.15,1.,.45), c2 = vec3(1.,.85,.15), c3 = vec3(1.,.2,.1);
        return t < 1. ? mix(c0,c1,t) : t < 2. ? mix(c1,c2,t-1.) : t < 3. ? mix(c2,c3,t-2.) : mix(c3,c0,t-3.);
      }
      void main(){
        float r = length(vP), a = atan(vP.y, vP.x);
        float inner = 11.;
        float k = abs(a)/PI;                                   // mirrored around the front
        float seg = floor(k*48.)/48.;
        float f = fft(seg*.65);
        float ray = step(inner, r) * step(r, inner + pow(f,.6)*19.) * smoothstep(.5, .2, abs(fract(k*48.)-.5));
        vec3 c = p4(seg*.9 + uHue) * ray * (.6 + f) * (1. - (r-inner)/21.);
        float wave = exp(-abs(r - (inner + (1.-uBeat)*19.))*1.4) * uBeat;
        c += vec3(.4,.85,1.) * wave * 2.5;
        // hex grid
        vec2 q = vP*.45; q.y *= 1.1547; q.x += mod(floor(q.y), 2.)*.5;
        vec2 h = abs(fract(q)-.5);
        float hex = exp(-min(h.x, h.y)*40.);
        c += vec3(.1,.45,.6) * hex * (.12 + uBass*.6) * step(inner, r);
        c *= smoothstep(29.8, 28.5, r) * step(10.6, r);
        gl_FragColor = vec4(c + vec3(.012,.02,.03), 1.);
      }`
  }));
  floorViz.rotation.x = -Math.PI / 2; floorViz.position.y = .02;
  island.add(floorViz);
}

// hanging vines with glowing tips under the island
{
  const vineMat = new THREE.LineBasicMaterial({ color: 0x1e3a3a });
  const tips = [];
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, h0 = 1 + Math.random() * 14, r = 29 * (1 - h0 / 40) * .97;
    const len = 6 + Math.random() * 14, pts = [];
    for (let k = 0; k <= 10; k++) pts.push(new THREE.Vector3(Math.cos(a) * r + Math.sin(k * .7 + i) * .4, -h0 - k / 10 * len, Math.sin(a) * r + Math.cos(k * .6 + i) * .4));
    island.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), vineMat));
    const tip = add(island, new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), floraMats[i % floraMats.length]));
    tip.position.copy(pts[10]); tips.push({ tip, y: pts[10].y, ph: Math.random() * 6 });
  }
  updaters.push(t => tips.forEach(v => v.tip.position.y = v.y + Math.sin(t * .8 + v.ph) * .3));
}

// ---- light waterfall pouring off the rim
{
  const N = 2500, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  const A0 = -2.3;                                            // angle of the fall
  const reset = i => {
    const a = A0 + (Math.random() - .5) * .35, r = 30.2;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * .3; pos[i * 3 + 2] = Math.sin(a) * r;
    vel[i * 3] = Math.cos(a) * (1 + Math.random()); vel[i * 3 + 1] = -Math.random() * 2; vel[i * 3 + 2] = Math.sin(a) * (1 + Math.random());
  };
  for (let i = 0; i < N; i++) { reset(i); pos[i * 3 + 1] = -Math.random() * 60; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = add(island, new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, color: 0x88eeff, size: .35, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })));
  updaters.push((t, dt) => {
    for (let i = 0; i < N; i++) {
      vel[i * 3 + 1] -= 9 * dt;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (pos[i * 3 + 1] < -90) reset(i);
    }
    g.attributes.position.needsUpdate = true;
    pts.material.color.setHSL(.52 + A.mid * .2, 1, .55 + A.beat * .2);
  });
}

// ---- neighbour islands, linked by energy lines
{
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2c3442, emissive: 0x050a14, roughness: .9, flatShading: true });
  const spots = [[-105, -10, -50, 9], [115, 6, -80, 11], [-80, 24, -190, 13], [95, -22, 55, 7], [-140, 32, 45, 6], [60, 40, -260, 10]];
  const sats = [];
  for (const [x, y, z, s] of spots) {
    const g = add(scene, new THREE.Group()); g.position.set(x, y, z);
    const geo = new THREE.ConeGeometry(s, s * 1.8, 9, 3); geo.rotateX(Math.PI); geo.translate(0, -s * .9, 0);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + (Math.random() - .5) * .35; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
    geo.computeVertexNormals();
    add(g, new THREE.Mesh(geo, rockMat));
    const top = add(g, new THREE.Mesh(new THREE.CylinderGeometry(s * 1.03, s, .5, 9), rockMat)); top.position.y = -.25;
    // landing pad with blinking corner lights
    const pad = add(g, new THREE.Mesh(new THREE.CylinderGeometry(s * .5, s * .55, .25, 6), new THREE.MeshStandardMaterial({ color: 0x1a1e28, metalness: .8, roughness: .35 })));
    pad.position.y = .12;
    const padRing = add(g, new THREE.Mesh(new THREE.TorusGeometry(s * .5, .05, 6, 6), glowMat(0x33ddff))); padRing.rotation.x = Math.PI / 2; padRing.position.y = .27;
    const blinks = [];
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const b = add(g, new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), glowMat(0xff3322))); b.position.set(Math.cos(a) * s * .5, .32, Math.sin(a) * s * .5); blinks.push(b); }
    g.userData.blinks = blinks; g.userData.padY = .27; g.userData.s = s;
    // beat floor around the pad: spectrum wreath, a ring wave per beat, hex grid on the bass
    const fl = add(g, new THREE.Mesh(new THREE.CircleGeometry(s * 1.0, 96), new THREE.ShaderMaterial({
      uniforms: { ...U, uR: { value: s } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: GLSL_NOISE + `uniform sampler2D uAudio; uniform float uTime, uBass, uBeat, uR; varying vec2 vP;
        float fft(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .25)).r; }
        vec3 p4(float t){ t = fract(t); t = (t < .5 ? t * 2. : 2. - t * 2.) * 3.; vec3 a=vec3(.15,.45,1.), b=vec3(.15,1.,.45), c=vec3(1.,.85,.15), d=vec3(1.,.2,.1);
          return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):mix(d,a,t-3.); }
        void main(){
          float r = length(vP) / uR, a = atan(vP.y, vP.x);
          float k = abs(a) / 3.14159, seg = floor(k * 32.) / 32.;
          float f = fft(seg * .6);
          float ray = step(.56, r) * step(r, .56 + f * .4) * smoothstep(.5, .25, abs(fract(k * 32.) - .5));
          vec3 c = p4(seg + uTime * .03) * ray * (.5 + f);
          c += vec3(.4,.85,1.) * exp(-abs(r - (.55 + (1. - uBeat) * .45)) * 30.) * uBeat * 1.6;
          vec2 q = vP * 1.1; q.y *= 1.1547; q.x += mod(floor(q.y), 2.) * .5;
          vec2 h = abs(fract(q) - .5);
          c += vec3(.1,.45,.6) * exp(-min(h.x, h.y) * 30.) * (.08 + uBass * .55) * step(.55, r);
          c *= smoothstep(1., .94, r);
          gl_FragColor = vec4(c + vec3(.01,.015,.025), 1.);
        }`
    })));
    fl.rotation.x = -Math.PI / 2; fl.position.y = .02;
    const ring = add(g, new THREE.Mesh(new THREE.TorusGeometry(s * 1.02, .06, 6, 48), glowMat(0xffaa22))); ring.rotation.x = Math.PI / 2;
    // energy line to the main island
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const line = add(scene, new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x3388ff, transparent: true, opacity: .4, blending: THREE.AdditiveBlending })));
    sats.push({ g, y, line, ph: Math.random() * 6 }); SAT_GROUPS.push({ g, r: s * 2.2 + 8 });
  }
  updaters.push((t) => {
    for (const s of sats) {
      s.g.position.y = s.y + Math.sin(t * .3 + s.ph) * 1.5;
      s.g.rotation.y += .0008;
      const p = s.line.geometry.attributes.position;
      p.setXYZ(0, s.g.position.x, s.g.position.y - 3, s.g.position.z);
      p.setXYZ(1, 0, island.position.y - 6, 0); p.needsUpdate = true;
      s.line.material.opacity = .1 + A.beat * .5;
    }
  });
}

// ---- ringed planet
{
  const g = add(scene, new THREE.Group()); g.position.set(-650, 220, -1050);
  const pm = new THREE.ShaderMaterial({
    uniforms: U, fog: false,
    vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix*normal); vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `uniform float uTime; varying vec3 vN; varying vec3 vP;
      void main(){
        float b = vP.y/160.;
        float bands = fbm(vec2(b*9., uTime*.01 + vP.x*.004));
        vec3 c = mix(vec3(.04,.1,.22), vec3(.75,.55,.22), bands);
        c = mix(c, vec3(.1,.5,.75), smoothstep(.55,.8,fbm(vec2(b*25., vP.z*.01))));
        float light = clamp(dot(vN, normalize(vec3(.8,.2,.6))), 0., 1.);
        float rim = pow(1.-abs(vN.z), 3.);
        gl_FragColor = vec4(c*(.08+light*.9) + vec3(.4,.6,1.)*rim*.6, 1.);
      }`
  });
  add(g, new THREE.Mesh(new THREE.SphereGeometry(160, 64, 48), pm));
  const rm = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `varying vec2 vP; void main(){
      float r = length(vP)/160.;
      float band = noise(vec2(r*40., 1.)) * smoothstep(1.3,1.45,r) * smoothstep(2.6,2.2,r);
      gl_FragColor = vec4(vec3(.95,.82,.6)*band, band*.7);
    }`
  });
  const ring = add(g, new THREE.Mesh(new THREE.RingGeometry(200, 420, 128, 1), rm));
  ring.rotation.set(1.25, .3, 0);
}

// ---- particles streaming out of the rift + lightning
{
  const N = 1800, pos = new Float32Array(N * 3), spd = new Float32Array(N);
  const src = new THREE.Vector3(40, 120, -640);
  const reset = i => {
    pos[i * 3] = src.x + (Math.random() - .5) * 60; pos[i * 3 + 1] = src.y + (Math.random() - .5) * 700; pos[i * 3 + 2] = src.z;
    spd[i] = 30 + Math.random() * 90;
  };
  for (let i = 0; i < N; i++) { reset(i); pos[i * 3 + 2] = src.z + Math.random() * 700; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = add(scene, new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, color: 0xbbddff, size: 3, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  const bolt = add(scene, new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 24 }, () => new THREE.Vector3())),
    new THREE.LineBasicMaterial({ color: 0xeeddff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, fog: false })));
  let boltLife = 0;
  updaters.push((t, dt) => {
    const k = 1 + A.bass * 2;
    for (let i = 0; i < N; i++) {
      pos[i * 3 + 2] += spd[i] * dt * k;
      pos[i * 3] += (pos[i * 3] - src.x) * dt * .15; pos[i * 3 + 1] += (pos[i * 3 + 1] - src.y) * dt * .05;
      if (pos[i * 3 + 2] > 80) reset(i);
    }
    g.attributes.position.needsUpdate = true;
    if (A.beat > .97 && Math.random() < .35) {             // a bolt across the rift
      const p = bolt.geometry.attributes.position, y0 = src.y + (Math.random() - .5) * 600;
      let x = src.x - 140 - Math.random() * 60, y = y0;
      for (let i = 0; i < 24; i++) { p.setXYZ(i, x, y, src.z + 20); x += 12 + Math.random() * 6; y += (Math.random() - .5) * 40; }
      p.needsUpdate = true; boltLife = 1;
    }
    boltLife *= Math.exp(-dt * 7); bolt.material.opacity = boltLife;
  });
}
