// Cypher Vision · 09c-logo (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ the name above the wall
// The logo: three ribbons in blue and teal, wound into each other, here turning through each other in
// 3D with light running along them; under them the name, CYPHER white, VISION teal, with a colour split on the beat.
// It hangs on the wall's frame, so it rides with the wall. LOGO.on fades it (the director may set it; default on).
const LOGO = { on: 1, fade: 0, hero: 0, heroGoal: 0, burst: 0, g: new THREE.Group() };   // hero: the finale (bigger, brighter, faster); burst: the last flash
{
  const top = SCREEN.h / 2;
  // ---- the ribbons: flat bands (a torus pressed flat), a shader runs a light streak around each
  const ribbonMat = (c1, c2, speed, phase) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, toneMapped: false,
    uniforms: { uTime: { value: 0 }, uBass: { value: 0 }, uBeat: { value: 0 }, uHero: { value: 0 }, uFade: { value: 0 }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) } },
    vertexShader: `uniform float uTime, uBeat, uHero, uBass; varying vec2 vUv;
      void main(){
        vUv = uv;
        float a = uv.x * 6.2832;                                   // around the ring: waves run along it and swell on the beat
        float w = sin(a * 3. + uTime * 2.4 + ${phase.toFixed(2)}) * .55 + sin(a * 5. - uTime * 3.1) * .3;
        vec3 p = position + normal * w * (.25 + uBeat * 1.1 + uBass * .5 + uHero * .8);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `uniform float uTime, uBass, uFade, uHero; uniform vec3 uC1, uC2; varying vec2 vUv;
      void main(){
        float u = vUv.x;
        vec3 c = mix(uC1, uC2, .5 + .5 * sin(u * 6.2832 + ${phase.toFixed(2)}));
        float streak = pow(fract(u - uTime * ${speed.toFixed(2)}), 18.) * 1.6;              // the light running around
        float edge = smoothstep(.0, .35, abs(vUv.y - .5) * 2.);                           // brighter rims, like a ribbon edge
        vec3 col = (c * (.38 + edge * .45 + uBass * .5) + vec3(.45, .9, 1.) * streak) * (1. + uHero * .3);                                  // the finale lifts it a little, bloom does the rest
        gl_FragColor = vec4(col * uFade, (.75 + streak * .25) * uFade);
      }`
  });
  const ribbons = [
    { R: 6.6, c1: 0x1236c8, c2: 0x2aa7ff, sp: .35, ph: 0,   tilt: [.35, 0, .5],   spin: [.0, .22, .05] },
    { R: 7.4, c1: 0x0b6fa8, c2: 0x3fe0d0, sp: .27, ph: 2.1, tilt: [-.6, .4, -.3], spin: [.18, .0, .07] },
    { R: 5.6, c1: 0x2a5cff, c2: 0x7af5e6, sp: .45, ph: 4.2, tilt: [1.1, .2, .9],  spin: [.06, .15, .0] },
  ].map(r => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r.R, .9, 12, 160), ribbonMat(r.c1, r.c2, r.sp, r.ph));
    m.scale.set(1, 1, .16);                                     // pressed flat: a band, not a tube
    const holder = new THREE.Group(); holder.rotation.set(...r.tilt); holder.add(m);
    return { m, holder, spin: r.spin };
  });
  const KS = 1.55;                                               // knot size
  const knot = new THREE.Group(); knot.position.set(0, top + 21, 0);
  for (const r of ribbons) knot.add(r.holder);
  // a soft core light in the middle of the knot
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 14), new THREE.MeshBasicMaterial({ color: 0x9ff6ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  knot.add(core);
  LOGO.g.add(knot);

  // ---- the name: canvas text with glow, three copies (white, red, cyan) for the colour split
  const nameTex = (() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 400;
    const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    const line = (txt, y, size, col, spacing) => {
      g.font = `800 ${size}px system-ui, sans-serif`; g.letterSpacing = spacing + 'px';
      g.shadowColor = col; g.shadowBlur = 28; g.fillStyle = col; g.fillText(txt, 1024, y);
      g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = .55; g.fillText(txt, 1024, y); g.globalAlpha = 1;
    };
    line('CYPHER', 135, 170, '#e8f6ff', 38);
    line('VISION', 305, 118, '#3fe8d6', 52);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const W = 64, H = W * 400 / 2048;
  const mk = (col, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: nameTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    m.position.set(0, top + 6.8, z); LOGO.g.add(m); return m; };
  const nameR = mk(0xff2244, .05), nameC = mk(0x22ffee, .1), name = mk(0xffffff, .15);
  // a dark glow behind the logo, so it stands off the bright nebula
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(0,4,14,.85)'); r.addColorStop(.6, 'rgba(0,4,14,.55)'); r.addColorStop(1, 'rgba(0,4,14,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(92, 52), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.position.set(0, top + 15, -2); m.renderOrder = -1; LOGO.g.add(m); return m; })();
  LOGO.g.position.z = .6;                                       // just in front of the frame
  screen.add(LOGO.g);

  let glitch = 0;
  updaters.push((t, dt) => {
    LOGO.fade += ((LOGO.on ? 1 : 0) - LOGO.fade) * (1 - Math.exp(-dt * 1.5));
    LOGO.g.visible = LOGO.fade > .01;
    if (!LOGO.g.visible) return;
    const bass = A.bass || 0, beat = screenUniforms.uBeat ? screenUniforms.uBeat.value : 0;
    LOGO.hero += (LOGO.heroGoal - LOGO.hero) * (1 - Math.exp(-dt * 1.2));
    LOGO.burst = Math.max(0, LOGO.burst - dt * .6);
    const H = LOGO.hero, sp = 1 + bass * 2 + H * 3;
    for (const r of ribbons) {
      const u = r.m.material.uniforms; u.uTime.value = t; u.uBass.value = bass; u.uBeat.value = beat; u.uHero.value = H + LOGO.burst; u.uFade.value = LOGO.fade;
      r.holder.rotation.x += r.spin[0] * dt * sp; r.holder.rotation.y += r.spin[1] * dt * sp; r.holder.rotation.z += r.spin[2] * dt * sp;
    }
    // now and then a full turn on the beat: in the show every 8 bars (alternating axis), else every 12 s
    let k, axis;
    if (typeof REGIE !== 'undefined' && REGIE.timer) { const bar = A.el.currentTime * REGIE.bpm / 240 + 1, n = Math.floor((bar - 1) / 8); k = Math.min(1, (bar - 1) % 8); axis = n % 2; }
    else { const n = Math.floor(t / 12); k = Math.min(1, (t % 12) / 1.8); axis = n % 2; }
    const turn = (k < 1 ? (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) : 0) * Math.PI * 2;
    knot.rotation.set(axis ? turn : 0, Math.sin(t * .3) * .5 + (axis ? 0 : turn), 0);
    knot.scale.setScalar(KS * (1 + bass * .12 + beat * .1) * (1 + H * .7 + LOGO.burst * 1.5));
    core.material.opacity = Math.min(1, (.2 + bass * .3 + H * .1 + LOGO.burst) * LOGO.fade); core.scale.setScalar(1 + beat * .6 + H * .4 + LOGO.burst * 8);
    // the name: steady, a colour split that opens on the beat, now and then a short horizontal glitch
    if (Math.random() < dt * (.4 + beat * 3)) glitch = .12 + Math.random() * .12;
    glitch = Math.max(0, glitch - dt);
    const split = .15 + beat * .7 + (glitch > 0 ? .8 : 0), jx = glitch > 0 ? (Math.random() - .5) * 1.6 : 0;
    nameR.position.x = -split + jx; nameC.position.x = split + jx; name.position.x = jx * .4;
    nameR.material.opacity = nameC.material.opacity = (.35 + beat * .4) * LOGO.fade;
    name.material.opacity = LOGO.fade * (glitch > 0 && Math.random() < .3 ? .4 : 1);
    name.material.color.setScalar((1 + bass * .4) * (1 - H * .3));   // the name steps back a little in the finale, the ribbons lead
    for (const m of [name, nameR, nameC]) m.scale.setScalar(1 + H * .25 + beat * .03);
    halo.material.opacity = LOGO.fade;
  });
}
