// Cypher Vision · 14b-unterwasser-buehne (classic script, loaded by boot.js with ?welt=unterwasser after 13-welt-unterwasser and 14-dj-taucher)
// ---------------------------------------------------------------- Under water: the stage floor and the small platforms around it
// 1 the floor (floorMat, 06-stage-dj) gets seven programs instead of the one set of rings: rings, sonar on the kick, a caustic
//   net, plankton drifting along a flow field, two interfering waves, a honeycomb that lights up on the beat, a spectrum circle.
//   The shader is swapped once; uProg (from, to) and uMix pick and blend. A new program every 16 bars in the groove, the
//   stretch of the track (intro/groove/break/build/outro) picks from its own pool, the blend takes one bar.
// 2 six small platforms in a wide ring (r 58–76) out on the sand beyond the reef foot, each in its own clearing of the kelp,
//   on rock pillars that stand on the sea floor: a patinated metal slab with a glowing edge and a screen. Half show dancers,
//   half a self-playing bubble shooter (Canvas2D) whose popped bubbles rise out of the screen as real bubbles. The dancers are
//   not shown as video: only their mask is used (not black = body), filled with water light, so the motion reads and the
//   person does not (the dancers must not be recognisable as persons).
// Cues: boden-<name> / boden-weiter, plattform-tanz / plattform-spiel / plattform-blitz.
{
  const UWX = window.__unterwasser || null;                 // the world's handles (phaseOf, CAM, UW), if it exports them
  const BEAT = 60 / 122, BAR = 4 * BEAT, T0 = .028;          // the grid of Underwater Groove (same as 13-welt-unterwasser)
  const TT = () => (A.el && A.mode === 'file' && typeof REGIE !== 'undefined' && A.name === REGIE.track) ? A.el.currentTime : null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SEABED = -22;
  const BU = { on: true, ms: 0 };                            // ms: time of this file's updater, for the measurement

  // ================================================================ 1 the floor
  // the stage floor works as a 2D holodeck: changing ground, other displays, visuals to the beat. The programs ran only on the 10 m
  // hexagon, which the booth and its plinth mostly hide; the
  // 60 m island deck carried a still plank texture. Now one picture in world coordinates (r 30 = 1) covers the hexagon and a
  // disc over the whole deck, and two calm programs join: holodeck (a grid of light on black) and glass (dark tiles, caustics).
  const PROGS = ['ringe', 'sonar', 'kaustik', 'plankton', 'interferenz', 'waben', 'spektrum', 'holodeck', 'glas'];
  const TITLES = { ringe: 'rings', sonar: 'sonar', kaustik: 'caustics', plankton: 'plankton', interferenz: 'interference', waben: 'honeycomb', spektrum: 'spectrum', holodeck: 'holodeck', glas: 'glass' };
  const FU = {
    uProg: { value: new THREE.Vector2(0, 0) }, uMix: { value: 1 },
    uPing: { value: new THREE.Vector4(99, 99, 99, 99) },     // ages of the last four kicks (s)
    uBeatN: { value: 0 }, uPulse: { value: 0 }, uFlash: { value: 0 },
    uFloorC: { value: V(0, 0, 0) },                          // the island's centre in the world: the floor picture is laid out from it
    uR: { value: 30 },                                       // metres per unit radius: holodeck and glass keep their 2.5 m grid on any disc
  };
  const FLOOR_FS = GLSL_NOISE + `
    uniform float uTime, uBass, uMid, uHigh, uBeat, uMix, uBeatN, uPulse, uFlash, uR; uniform vec2 uProg; uniform vec4 uPing;
    uniform sampler2D uAudio; varying vec2 vUv;
    const vec3 CY = vec3(.08,.78,1.), TQ = vec3(.06,1.,.72), MG = vec3(.85,.22,1.), VI = vec3(.42,.3,1.), DEEP = vec3(.004,.018,.035);
    float fft(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .25)).r; }
    float wav(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .75)).r; }
    // 0 rings: the old floor, in the colours of the sea
    vec3 pRinge(vec2 p, float r){
      float rings = exp(-abs(fract(r*4. - uTime*.8) - .5)*18.) * (.25 + uBass);
      float wave = exp(-abs(r - fract(uTime*.5)*1.2)*25.) * uPulse;
      float hex = abs(fract(atan(p.y,p.x)/6.2831*6.) - .5);
      return mix(CY, TQ, .5 + .5*sin(r*5. - uTime*.4)) * (rings + wave*2.) + CY * exp(-hex*40.) * .25;
    }
    // 1 sonar: a ring runs out from the DJ on every kick, a slow sweep, a faint range grid
    vec3 pSonar(vec2 p, float r){
      vec3 c = vec3(0.);
      for (int i = 0; i < 4; i++) {
        float a = uPing[i]; float rr = a * 1.15;
        float ring = exp(-abs(r - rr) * 38.) * exp(-a * 1.6);
        c += mix(MG, CY, clamp(a * 2.5, 0., 1.)) * ring * 2.2;
      }
      float grid = exp(-abs(fract(r * 4.) - .5) * 60.) * .12 + exp(-min(abs(p.x), abs(p.y)) * 160.) * .08;
      float ang = fract(atan(p.y, p.x) / 6.2831 - uTime * .18);
      float sweep = pow(ang, 14.) * smoothstep(1., .2, r) * .7;
      return c + CY * (grid + sweep);
    }
    // 2 caustics: the light net of the surface far above, brighter on the bass
    vec3 pKaustik(vec2 p, float r){
      vec2 q = mod(p * 6.2831 * .55, 6.2831) - 250.; vec2 i = q; float c = 1., inten = .005, t = uTime * .35 + 23.;
      for (int n = 0; n < 4; n++) {
        float tn = t * (1. - (3.5 / float(n + 1)));
        i = q + vec2(cos(tn - i.x) + sin(tn + i.y), sin(tn - i.y) + cos(tn + i.x));
        c += 1. / length(vec2(q.x / (sin(i.x + tn) / inten), q.y / (cos(i.y + tn) / inten)));
      }
      c /= 4.; c = 1.17 - pow(c, 1.4);
      float k = pow(abs(c), 7.);
      return mix(TQ, CY, .5 + .5 * sin(p.x * 2. + uTime * .2)) * k * (.55 + uBass * .9) + VI * k * k * .15;
    }
    // 3 plankton: glowing motes drift along the streamlines of a slow flow field (iso-lines of a stream function)
    vec3 pPlankton(vec2 p, float r){
      vec2 P = p * 10.;
      float psi = fbm(P * .09 + vec2(uTime * .03, -uTime * .02));
      float line = exp(-abs(fract(psi * 11.) - .5) * 26.);
      vec2 g = vec2(fbm(P * .09 + vec2(.05, 0.) + vec2(uTime * .03, -uTime * .02)) - psi, fbm(P * .09 + vec2(0., .05) + vec2(uTime * .03, -uTime * .02)) - psi);
      vec2 flow = normalize(vec2(g.y, -g.x) + 1e-5);                   // along the streamline
      float s = dot(P, flow) * 1.6 - uTime * (1.2 + uMid * 2.);
      float mote = pow(max(0., sin(s + psi * 40.)), 18.) * line;
      float sp = pow(noise(P * 2.3 + uTime * .5), 8.) * 3.;
      vec3 col = mix(TQ, MG, step(.82, hash(floor(vec2(psi * 11., s / 6.2831)))));
      return col * (line * .1 + mote * 1.6 * (.6 + uHigh * 1.5)) + CY * sp * line;
    }
    // 4 interference: two sources wander over the floor, their waves add up and cancel
    vec3 pInterferenz(vec2 p, float r){
      vec2 P = p * 10.;
      vec2 s1 = vec2(sin(uTime * .21) * 5., cos(uTime * .17) * 4.), s2 = vec2(-cos(uTime * .19) * 5., -sin(uTime * .23) * 4.);
      float w = sin(length(P - s1) * 2.1 - uTime * 3.) + sin(length(P - s2) * 2.1 - uTime * 3.);
      float k = pow(abs(w) * .5, 4.) * (.5 + uBass * 1.1);
      return mix(CY, MG, step(0., w) * .65) * k + DEEP * 3.;
    }
    // 5 honeycomb: hexagonal cells, a different handful lights up on every beat, the seams glow faintly
    vec3 pWaben(vec2 p, float r){
      vec2 P = p * 10. / 1.15;
      const vec2 s = vec2(1., 1.7320508);
      vec4 hc = floor(vec4(P, P - vec2(.5, 1.)) / s.xyxy) + .5;
      vec4 h = vec4(P - hc.xy * s, P - (hc.zw + .5) * s);
      vec4 cell = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hc.xy) : vec4(h.zw, hc.zw + 9.73);
      vec2 a = abs(cell.xy); float edge = .5 - max(dot(a, s * .5), a.x);
      float hh = hash(cell.zw + floor(uBeatN) * .618);
      float lit = step(.87 - uBass * .1, hh) * uPulse;
      vec3 col = hh > .93 ? MG : mix(CY, TQ, hash(cell.zw * 1.7));
      return col * (lit * smoothstep(.0, .12, edge) * 1.4 + exp(-edge * 40.) * (.18 + uPulse * .25));
    }
    // 6 spectrum: the bands as bars around a circle, the waveform as a ring inside, the bass fills the middle
    vec3 pSpektrum(vec2 p, float r){
      float ang = atan(p.y, p.x) / 6.2831 + .5, m = abs(fract(ang * 2.) * 2. - 1.);   // twice round, mirrored: the bass sits front and back
      float seg = floor(m * 32.) / 32.;
      float f = min(1., fft(.01 + pow(seg, 1.6) * .45) * (1. + seg * 1.5)) * .85;
      float r0 = .34, bar = step(r0, r) * step(r, r0 + f * .6) * step(.25, fract(m * 32.)) * step(.3, fract(r * 30.));
      float wr = .22 + (wav(ang) - .5) * .18;
      float wl = exp(-abs(r - wr) * 90.);
      vec3 c = mix(CY, MG, smoothstep(r0, r0 + .5, r)) * bar * 1.3 + TQ * wl * 1.2;
      return c + CY * smoothstep(.2, 0., r) * uBass * .5;
    }
    // grid lines of constant pixel width (fwidth), w in pixels
    float gridL(vec2 m, float s, float w){ vec2 q = m / s; vec2 d = abs(fract(q - .5) - .5) / max(fwidth(q), vec2(1e-4)); return 1. - min(min(d.x, d.y) / w, 1.); }
    // 7 holodeck: black, a 2.5 m grid of warm light and a 10 m main grid; the lines breathe on the kick, a ring runs out every two bars
    vec3 pHolodeck(vec2 p, float r){
      vec2 m = p * uR;
      float l = gridL(m, 2.5, 1.2), L = gridL(m, 10., 1.8);
      float run = exp(-abs(fract(uTime * .2541) * 1.15 - r) * 26.);
      vec3 AM = vec3(1., .62, .16);
      return vec3(.006, .007, .01) + AM * (l * (.22 + uPulse * .35) + L * (.5 + uPulse * .4)) + AM * (l + L) * run * 1.2 + AM * run * .05;
    }
    // 8 glass: dark tiles with faint seams, the caustics of the surface drifting over them, the seams lift a little with the bass
    vec3 pGlas(vec2 p, float r){
      vec2 m = p * uR; float seam = gridL(m, 2.5, 1.);
      vec2 id = floor(m / 2.5); float sh = hash(id) * .015;
      return vec3(.01, .02, .028) + sh + CY * seam * (.07 + uBass * .12) + pKaustik(p, r) * .22;
    }
    vec3 prog(float id, vec2 p, float r){
      if (id < .5) return pRinge(p, r);
      if (id < 1.5) return pSonar(p, r);
      if (id < 2.5) return pKaustik(p, r);
      if (id < 3.5) return pPlankton(p, r);
      if (id < 4.5) return pInterferenz(p, r);
      if (id < 5.5) return pWaben(p, r);
      if (id < 6.5) return pSpektrum(p, r);
      if (id < 7.5) return pHolodeck(p, r);
      return pGlas(p, r);
    }
    void main(){
      vec2 p = (vUv - .5) * 2.; float r = length(p);
      vec3 c = uMix < .999 ? mix(prog(uProg.x, p, r), prog(uProg.y, p, r), smoothstep(0., 1., uMix)) : prog(uProg.y, p, r);
      c += DEEP + CY * uFlash * .6;
      gl_FragColor = vec4(c * smoothstep(1., .92, r), 1.);
    }`;
  const FLOOR_OLD = { fs: floorMat.fragmentShader, vs: floorMat.vertexShader };
  const FLOOR_VS = `uniform vec3 uFloorC; varying vec2 vUv;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.); vUv = (w.xz - uFloorC.xz) / 60. + .5; gl_Position = projectionMatrix * viewMatrix * w; }`;
  // the disc over the walking deck (05: deck top at island y 0, radius 29.6 at the top edge), under the plinth (06, r 10.6)
  const deckFloor = new THREE.Mesh(new THREE.CircleGeometry(29.5, 160), floorMat);
  deckFloor.rotation.x = -Math.PI / 2; deckFloor.position.y = .02; island.add(deckFloor);
  const FLOOR = { cur: 1, from: 1, t0: -99, lastBar: -1, lastSwitch: 0, phase: '', pings: [99, 99, 99, 99], pulse: 0, flash: 0, holdBars: 0 };
  // the new uniforms go INTO the material's uniforms object (it is U itself): three keeps a compiled program's uniform
  // list, so a replaced object would go stale once the program comes back from its cache (seen when toggling)
  Object.assign(floorMat.uniforms, FU);
  const floorInstall = on => {
    floorMat.fragmentShader = on ? FLOOR_FS : FLOOR_OLD.fs; floorMat.vertexShader = on ? FLOOR_VS : FLOOR_OLD.vs;
    floorMat.needsUpdate = true; deckFloor.visible = on;
  };
  floorInstall(true);
  const POOLS = {
    intro:  ['holodeck', 'glas', 'kaustik', 'sonar', 'interferenz'],
    groove: ['sonar', 'waben', 'spektrum', 'plankton', 'interferenz', 'kaustik', 'ringe', 'holodeck'],
    build:  ['waben', 'spektrum', 'sonar'],
    break:  ['glas', 'holodeck', 'plankton', 'kaustik'],
    outro:  ['glas', 'kaustik', 'holodeck'] };
  const EVERY = { intro: 16, groove: 16, build: 4, break: 64, outro: 32 };   // bars per program
  const floorTo = (name, t) => {
    const id = typeof name === 'number' ? name : PROGS.indexOf(name);
    if (id < 0 || id === FLOOR.cur) return;
    // a blend still running: start the new one from where the eye is (the nearer of the two)
    FLOOR.from = FU.uMix.value < .5 ? FLOOR.from : FLOOR.cur;
    FLOOR.cur = id; FLOOR.t0 = t;
    FU.uProg.value.set(FLOOR.from, FLOOR.cur); FU.uMix.value = 0;
  };
  const floorPick = (phase, t) => {
    const pool = (POOLS[phase] || POOLS.groove).filter(n => PROGS.indexOf(n) !== FLOOR.cur);
    floorTo(pool[Math.floor(Math.random() * pool.length)], t);
  };
  FU.uProg.value.set(1, 1);

  // ================================================================ 2 the platforms
  const PLAT = { list: [], mode: 'mix', modeUntil: -1, flash: 0 };
  const N_PLAT = 6, SCR_W = 5.6, SCR_H = 4.2, DECK = 1.7;   // DECK scales slab and screen: 9.5 × 7.1 m, readable from the wide shot
  // where they stand (the new stages stood too close): out on the sand past the reef foot (r 62), as
  //   small stages of their own. Nominal spots: the front two at the edge of the wide shot's kelp-free lane (13-welt:
  //   |x| < 46, z > 30), far enough out not to merge with the reef in the wide shot, the back two in the kelp-free band in front of the wall (|x| < 72, −135 < z < −25),
  //   the side two among the kelp. The kelp is scattered at random on every load, so each spot is then nudged (±14°, ±6 m)
  //   to where the nearest kelp root is farthest away: a clearing round every platform, the kelp itself untouched.
  const NOMINAL = [[42, 70], [92, 68], [126, 64], [234, 64], [268, 68], [318, 70]];   // [degrees from +z, radius]
  // the reef slope: the plateau (13-welt-unterwasser) has radius ~30 at y −0.8 and ~62 at the sea floor; beyond it the sand with its dunes
  const slopeY = r => -.8 - Math.max(0, r - 30) / 32 * (-SEABED - .8);
  const sandY = (x, z) => { const r = Math.hypot(x, z), dune = Math.sin(x * .021 + z * .007) * 2.2 + Math.sin(z * .033 - x * .012) * 1.4 + Math.sin(x * .09) * Math.sin(z * .07) * .5;
    return SEABED + dune * THREE.MathUtils.smoothstep(r, 50, 120); };   // same formula as the sand mesh in 13-welt-unterwasser
  const groundY = (x, z) => Math.max(slopeY(Math.hypot(x, z)), sandY(x, z));
  const kelpRoots = (() => {
    const K = UWX && UWX.KELP && UWX.KELP.mesh, out = [];
    if (!K) return out;
    const a = K.instanceMatrix.array;
    for (let i = 0; i < K.count; i += 2) out.push([a[i * 16 + 12], a[i * 16 + 14]]);   // two crossed ribbons per root
    return out;
  })();
  const clearance = (x, z) => { let m = 1e9; for (const [kx, kz] of kelpRoots) m = Math.min(m, Math.hypot(kx - x, kz - z)); return m; };
  const SPOTS = NOMINAL.map(([d, r]) => {
    let best = null;
    for (let dd = -14; dd <= 14; dd += 2) for (let dr = -6; dr <= 6; dr += 2) {
      const a = (d + dd) * Math.PI / 180, rr = r + dr, x = Math.sin(a) * rr, z = Math.cos(a) * rr, c = clearance(x, z);
      const score = Math.min(c, 16) - .12 * Math.abs(dd) - .1 * Math.abs(dr);
      if (!best || score > best.score) best = { a, r: rr, x, z, clear: c, score };
    }
    return best;
  });
  const ANG = SPOTS.map(s => s.a);
  // ---- photo textures (media/unterwasser-tex/, not in git): Midjourney --tile, our own;
  //   Normal-Map aus Luminanz. mj_fels → the pillars and boulders, mj_bronze (hexagons, patina) → the decks, lips, posts.
  //   Missing mj_ file → the old one (Poly Haven mossy_rock / the painted patina below) → flat grey / flat normal.
  //   Both go on local-space triplanar (the decks rise and turn with their platform: the pattern stays on the metal).
  const TEXL = new THREE.TextureLoader();
  const texTry = (files, srgb, ok) => {
    const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const next = i => {
      const f = files[i];
      if (f === undefined) { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d');
        g.fillStyle = srgb ? '#8a8a8a' : '#8080ff'; g.fillRect(0, 0, 2, 2); t.image = c; t.userData.src = 'grey'; t.needsUpdate = true; return; }
      if (typeof f !== 'string') { t.image = f.image; t.userData.src = 'canvas'; t.needsUpdate = true; return; }   // a painted CanvasTexture
      TEXL.load('media/unterwasser-tex/' + f, l => { t.image = l.image; t.userData.src = f; t.needsUpdate = true; if (ok) ok(f); }, undefined, () => next(i + 1));
    };
    next(0); return t;
  };
  // patina: dark bronze with verdigris blooms and a few scratches, painted once into a canvas
  const patina = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#7d6c50'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 512, y = Math.random() * 512, r = rnd(4, 46), green = Math.random() < .55;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, green ? `rgba(${90 + rnd(0, 40)},${170 + rnd(0, 50)},${150 + rnd(0, 40)},${rnd(.15, .4)})` : `rgba(${rnd(40, 80)},${rnd(32, 60)},${rnd(22, 40)},${rnd(.1, .3)})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.strokeStyle = 'rgba(190,170,130,.10)'; g.lineWidth = 1;
    for (let i = 0; i < 70; i++) { const x = Math.random() * 512, y = Math.random() * 512, a = rnd(0, 6.3), l = rnd(10, 60); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  // gain (rgb) and saturation (w) for the mj tiles, set only when they arrived: the Midjourney rock is a bright teal (linear mean
  // .22/.27/.25 against mossy_rock .17/.16/.10), the bronze a strong verdigris
  const gradeRock = { value: new THREE.Vector4(1, 1, 1, 1) }, gradeBronze = { value: new THREE.Vector4(1, 1, 1, 1) };
  const rockD = texTry(['mj_fels_diff.jpg', 'mossy_rock_diff_1k.jpg'], true, f => { if (f.startsWith('mj_')) gradeRock.value.set(.72, .64, .58, .7); });
  const rockN = texTry(['mj_fels_nor_gl.png', 'mossy_rock_nor_gl_1k.jpg']);
  const bronzeD = texTry(['mj_bronze_diff.jpg', patina], true, f => { if (f.startsWith('mj_')) gradeBronze.value.set(.95, .9, .85, .75); });
  const bronzeN = texTry(['mj_bronze_nor_gl.png']);
  // triplanar in object space: scale = repeats per metre, nk = normal strength
  const triLocal = (mat, tD, tN, scale, nk, grade, key) => {
    const life = key === 'rock' && UWX && UWX.GLSL_LIFE;           // the rock pillars grow what the reef grows (13: reefLife)
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tLD: { value: tD }, tLN: { value: tN }, uLS: { value: scale }, uLK: { value: nk }, uLG: grade });
      sh.vertexShader = 'varying vec3 vLPo, vLNo, vAx, vAy, vAz;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vLPo = position; vLNo = normal; vAx = normalMatrix * vec3(1., 0., 0.); vAy = normalMatrix * vec3(0., 1., 0.); vAz = normalMatrix * vec3(0., 0., 1.);`);
      sh.fragmentShader = 'uniform sampler2D tLD, tLN; uniform float uLS, uLK; uniform vec4 uLG; varying vec3 vLPo, vLNo, vAx, vAy, vAz;\n' + (life || '') + sh.fragmentShader
        .replace('#include <map_fragment>', `
          vec3 lN = normalize(vLNo); vec3 lB = pow(abs(lN), vec3(4.)); lB /= dot(lB, vec3(1.));
          vec2 lX = vLPo.zy * uLS, lY = vLPo.xz * uLS, lZ = vLPo.xy * uLS;
          vec3 lC = texture2D(tLD, lX).rgb * lB.x + texture2D(tLD, lY).rgb * lB.y + texture2D(tLD, lZ).rgb * lB.z;
          lC = mix(vec3(dot(lC, vec3(.3, .59, .11))), lC, uLG.w) * uLG.rgb;${life ? `
          lC = reefLife(lC, vLPo, lN);` : ''}
          diffuseColor.rgb *= lC;`)
        .replace('#include <normal_fragment_maps>', `{
          vec3 tX = texture2D(tLN, lX).xyz * 2. - 1., tY = texture2D(tLN, lY).xyz * 2. - 1., tZ = texture2D(tLN, lZ).xyz * 2. - 1.;
          tX.xy *= uLK; tY.xy *= uLK; tZ.xy *= uLK;
          tX = vec3(tX.xy + lN.zy, abs(tX.z) * lN.x); tY = vec3(tY.xy + lN.xz, abs(tY.z) * lN.y); tZ = vec3(tZ.xy + lN.xy, abs(tZ.z) * lN.z);
          vec3 oN = normalize(tX.zyx * lB.x + tY.xzy * lB.y + tZ.xyz * lB.z);
          normal = normalize(vAx * oN.x + vAy * oN.y + vAz * oN.z) * faceDirection; }`);
    };
    mat.customProgramCacheKey = () => 'uw-trilocal-' + key;
    return mat;
  };
  // Riff-Fels on the pillars: 7 m per tile; Bronze on the decks: 2.6 m per tile (a hexagon ~.75 m across, the deck 7.4 m)
  const pillarMat = triLocal(new THREE.MeshStandardMaterial({ color: 0xc8c4bc, roughness: .95, emissive: 0x03080c }), rockD, rockN, 1 / 7, 1.2, gradeRock, 'rock');
  const darkMetal = triLocal(new THREE.MeshStandardMaterial({ color: 0xb0a690, metalness: .3, roughness: .55, emissive: 0x0e1c1c }), bronzeD, bronzeN, 1 / 2.6, 1., gradeBronze, 'bronze');
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0x4fe6ff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });

  // a lumpy rock pillar from below the reef surface up to the slab
  const pillarGeo = (top, bottom, h) => {
    const geo = new THREE.CylinderGeometry(top, bottom, h, 18, 10);
    const p = geo.attributes.position, o = rnd(0, 50);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
      const k = 1 + .13 * Math.sin(a * 3 + y * .4 + o) + .08 * Math.sin(a * 7 - y * .9 + o * 2) + .05 * Math.sin(y * 1.7 + a * 11);
      p.setXYZ(i, x * k, y, z * k);
    }
    geo.computeVertexNormals(); return geo;
  };

  // ---- the dancer screens: three video elements at most, shared by the screens that show dancers
  // cut out on black only (clipc_1/2 are not: full arena behind them, they stay off these screens)
  const CLIPS = ['jj_1.mp4', 'm2_5.mp4', 'jj_4.mp4', 'dancer2.mp4', 'jj_2.mp4', 'm2_3.mp4', 'jj_3.mp4', 'm2_4.mp4', 'm2_7.mp4', 'jj_5.mp4', 'm2_1.mp4', 'm2_6.mp4', 'm2_8.mp4', 'm2_2.mp4'];
  CLIPS.splice(2, 0, 'tb_1.mp4'); CLIPS.splice(6, 0, 'psy_1.mp4'); CLIPS.splice(10, 0, 'tb_2.mp4');   // cut out with tools/segment_pose.py
  // a later clip (dancer4_1.mp4) joins the rotation as soon as media/beats.json knows it (no probing request, no 404)
  // the dancers were too wild for the quiet track: to our own track the
  // projectors show wireframe sea animals instead (14h-uw-holotiere, kind 'tier'); to any other track the dancers stay. The
  // creature clips that stood here first were dropped the same evening (hard to read, the jellyfish looked creepy): a flat video reads only from the front.
  // the broadcast (?stream=1) shows no dance clips at all: nothing is loaded, every platform is an animal's
  const LIVE = new URLSearchParams(location.search).has('stream');
  const own = () => LIVE || !A.name || (typeof REGIE !== 'undefined' && A.name === REGIE.track);
  const pool = () => CLIPS;
  const clipsMore = () => { if (typeof CLIP_BEATS !== 'undefined' && CLIP_BEATS['dancer4_1.mp4'] && !CLIPS.includes('dancer4_1.mp4')) CLIPS.splice(3, 0, 'dancer4_1.mp4'); };
  // A clip change loads into a fresh element and swaps it in once it has a frame: changing the src of an element whose
  // texture is on screen uploads an empty video (WebGL "texImage2D: no video"). The old element stops right then, so at
  // most three decode, plus a paused one for the moment of loading.
  const BLACK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); BLACK.needsUpdate = true;
  const VIDS = [];
  let clipNext = 3;
  const setClip = (vi, clip) => {
    if (LIVE) return;
    const d = VIDS[vi], v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous', preload: 'auto' });
    v.src = 'media/' + clip; d.pending = v;
    v.addEventListener('loadeddata', () => {
      if (d.pending !== v) { v.removeAttribute('src'); v.load(); return; }   // a newer change overtook this one
      const old = d.v, oldTex = d.tex;
      const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;   // raw bytes, decoded in the shader: an sRGB upload is the slow path (measured)
      Object.assign(d, { v, tex, clip, clipBpm: 0, pending: null });
      for (const P of PLAT.list) if (P.vid === vi) P.u.map.value = tex;
      if (d.users) v.play().catch(() => {});
      old.pause(); old.removeAttribute('src'); old.load();
      if (oldTex !== BLACK) oldTex.dispose();
    }, { once: true });
  };
  for (let i = 0; i < 3; i++) { VIDS.push({ v: document.createElement('video'), tex: BLACK, clip: '', clipBpm: 0, users: 0, pending: null }); setClip(i, pool()[i]); }
  // the recording (rec.js) keeps every video paused and seeks only what it is told about: without this the platforms record black
  (window.REC_VIDEOS = window.REC_VIDEOS || []).push(() => VIDS.filter(d => d.users && d.tex !== BLACK).map(d => ({ video: d.v, tex: d.tex })));
  // the dancers as figures of water light: the clip only gives the mask (not black = body), never its colours. The raw
  // mask is thresholded low (the m2 clips wear dark blue: body pixels from sRGB ~.09 up, the black around them < .015,
  // measured 17.10.), then a 3×3 binomial blur and a second threshold close pinholes and smooth the outline. Inside: a
  // turquoise body with caustics, plankton sparks and slow blooms of the platform's accent; a soft glowing rim and halo,
  // a refracting wobble. Movement reads, face, clothes and skin do not.
  const ACCENT = [0xff3fd2, 0xb05cff, 0xff5c9a, 0xe04dff, 0xff6fe0, 0x9a6bff];
  const DANCE_FS = GLSL_NOISE + `
    uniform sampler2D map; uniform float uTime, uBass, uPulse, uFlash, uAsp, uOn, uSeed, uHolo; uniform vec3 uAcc; varying vec2 vUv;
    float raw(vec2 q){ if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.; vec3 c = texture2D(map, q).rgb; return smoothstep(.035, .075, max(c.r, max(c.g, c.b))); }
    float mask(vec2 q){                                                 // 3×3 binomial over ~2.5 px of the 720p clip
      vec2 d = vec2(.0048 / uAsp, .0048);
      float m = raw(q) * 4.
        + (raw(q + vec2(d.x, 0.)) + raw(q - vec2(d.x, 0.)) + raw(q + vec2(0., d.y)) + raw(q - vec2(0., d.y))) * 2.
        + raw(q + d) + raw(q - d) + raw(q + vec2(d.x, -d.y)) + raw(q + vec2(-d.x, d.y));
      return m / 16.;
    }
    void main(){
      // fit the clip by height into the 4:3 screen; the water bends it a little
      vec2 uv = vUv + vec2(sin(vUv.y * 24. + uTime * 2.1), cos(vUv.x * 19. - uTime * 1.7)) * .0025;
      // the projection: now and then a band of lines slips sideways
      float gl = step(.93, noise(vec2(uTime * 2.3, uSeed))) * (hash(vec2(floor(vUv.y * 36.), floor(uTime * 14.))) - .5);
      uv.x += gl * .05 * uHolo;
      uv += (vec2(noise(vUv * 7. + uTime * .5), noise(vUv * 7. - uTime * .43 + 5.)) - .5) * .008;
      vec2 q = vec2(.5 + (uv.x - .5) * (4. / 3.) / uAsp, uv.y);
      float m = mask(q);
      float b = smoothstep(.26, .5, m);                                  // low: dilates by a pixel, closes what the blur left
      float rimIn = b * (1. - smoothstep(.55, .97, m));                  // the inner edge of the outline
      float h = 0.;
      for (int i = 0; i < 8; i++) { float a = float(i) * .7854 + uTime * .35; h += raw(q + vec2(cos(a) / uAsp * 1.33, sin(a)) * .026); }
      float halo = clamp(h / 8. * 1.6 - b, 0., 1.);
      // the fill: water light in screen space, so the body is a window onto it
      vec2 w = vec2(vUv.x * 4. / 3., vUv.y) * 3. + vec2(uSeed, 0.);
      float caus = pow(min(1., noise(w * 2.6 + vec2(uTime * .35, -uTime * .22)) * noise(w * 3.9 - vec2(uTime * .27, uTime * .31)) * 1.7), 3.);   // capped: >1 blooms to white
      float bloom = pow(noise(w * 1.2 + vec2(uTime * .13, uSeed - uTime * .09)), 3.);
      vec2 sg = w * 7. + uTime * vec2(.15, .45); vec2 sid = floor(sg); float sh = hash(sid);           // plankton: round motes drifting up, a few per cell row
      float spark = step(.8, sh) * (1. - smoothstep(.04, .2, length(fract(sg) - .5 - (vec2(hash(sid + 3.1), hash(sid + 7.7)) - .5) * .5))) * (.5 + .5 * sin(uTime * 2.5 + sh * 40.));
      vec3 deep = vec3(.003, .04, .09), tq = vec3(.01, .3, .32), cy = vec3(.18, .8, 1.);
      vec3 col = mix(deep, tq, .25 + .55 * vUv.y + .2 * noise(w * .8 - uTime * .05));
      col += cy * caus * 1.1 + uAcc * bloom * .6 + vec3(.6, 1., 1.) * spark * .8;
      col *= .5 + uBass * .25 + uPulse * .25;          // kept low: the post pass's bloom turns anything brighter into a white blob
      vec3 rc = mix(cy, uAcc, .3 + .25 * sin(uTime * .6 + uSeed));
      vec2 e = min(vUv, 1. - vUv); float fr = exp(-min(e.x * (4. / 3.), e.y) * 90.) * (1. - uHolo);   // a hologram has no screen edge
      vec3 rim = rc * (rimIn * .9 + halo * .5) * (.6 + uPulse * .6) + vec3(.25, .85, 1.) * fr * (.35 + uPulse * .5);
      float a = max(b * .93, max(halo * .38, max(rimIn, fr * .6))) * uOn;
      // hologram: scan lines, a bright line running up, a flicker, the figure thinner and rising out of the projector at the feet
      float scan = .62 + .38 * smoothstep(.3, .6, fract(vUv.y * 150. - uTime * 1.5));
      float run = exp(-abs(fract(uTime * .35 + uSeed) - vUv.y) * 60.);
      float flick = .88 + .12 * noise(vec2(uTime * 9., uSeed));
      col = mix(col, col * scan + cy * run * .35 * b, uHolo);
      a = mix(a, a * (.62 + .38 * scan) * flick * smoothstep(.0, .07, vUv.y), uHolo);
      if (a < .04) discard;                                             // glass: no depth there, the water behind stays sharp
      gl_FragColor = vec4((col * b + rim) * (1. + uFlash * 1.5), a);
    }`;
  // the games on the platforms became holograms: no screen, no frame. The game's dark water background is keyed out (its brightest channel stays under sRGB .23,
  // the bubbles, the cannon and the score lie above), what is left floats over the projector with scan lines and a flicker.
  const GAME_FS = GLSL_NOISE + `
    uniform sampler2D map; uniform float uTime, uPulse, uFlash, uOn, uSeed; varying vec2 vUv;
    void main(){
      vec2 uv = vUv + vec2(sin(vUv.y * 22. + uTime * 1.9), 0.) * .0015;
      float gl = step(.94, noise(vec2(uTime * 2.1, uSeed))) * (hash(vec2(floor(vUv.y * 30.), floor(uTime * 12.))) - .5);
      uv.x += gl * .04;                                                 // now and then a band of lines slips sideways
      vec3 s = texture2D(map, uv).rgb;
      float key = smoothstep(.27, .5, max(s.r, max(s.g, s.b)));
      vec3 c = pow(s, vec3(2.2)) * 1.25 + vec3(.1, .45, .6) * key * .25;
      float scan = .6 + .4 * smoothstep(.3, .6, fract(vUv.y * 120. - uTime * 1.5));
      float run = exp(-abs(fract(uTime * .3 + uSeed) - vUv.y) * 50.);
      float flick = .88 + .12 * noise(vec2(uTime * 9., uSeed + 3.));
      vec2 e = min(vUv, 1. - vUv); float edge = smoothstep(0., .06, min(e.x, e.y));   // soft borders: the field fades into the water
      float grid = exp(-abs(fract(vUv.x * 11.) - .5) * 40.) * .05 + exp(-abs(fract(vUv.y * 8.) - .5) * 40.) * .05;   // a faint field grid
      float a = (max(key, grid) * scan * flick * edge + run * .15 * edge) * uOn * smoothstep(.0, .07, vUv.y);
      if (a < .03) discard;
      gl_FragColor = vec4((c * scan + vec3(.25, .85, 1.) * (run * .35 + grid * 2.)) * (.85 + uPulse * .3) * (1. + uFlash * 1.2), a);
    }`;
  const SCR_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

  // ---- the bubble shooter: a hex grid at the top, a cannon at the bottom that fires on the beat; matches of three pop on the kick
  const GW = 256, GH = 192, COLS = 11, BR = GW / (2 * COLS + 1), ROWH = BR * 1.732, ROWS = 8;
  const GCOL = [['#4fe6ff', '#0a6c8a'], ['#3dffc8', '#0b6e57'], ['#e05cff', '#6a1a80'], ['#8f7bff', '#2e2180'], ['#ffd889', '#7a5a1c']];
  const sprite = GCOL.map(([hi, lo]) => {                       // one glassy bubble per colour, drawn once
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const gr = g.createRadialGradient(12, 11, 1, 16, 16, 15);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(.18, hi); gr.addColorStop(.8, lo); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(16, 16, 15, 0, 6.3); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(16, 16, 14, 0, 6.3); g.stroke();
    return c;
  });
  const bgCanvas = (() => {
    const c = document.createElement('canvas'); c.width = GW; c.height = GH; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, GH); gr.addColorStop(0, '#04263a'); gr.addColorStop(1, '#010a14');
    g.fillStyle = gr; g.fillRect(0, 0, GW, GH);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {                              // soft light shafts from above
      const x = rnd(0, GW), w = rnd(14, 40), lg = g.createLinearGradient(0, 0, 0, GH);
      lg.addColorStop(0, 'rgba(80,200,230,.10)'); lg.addColorStop(1, 'rgba(80,200,230,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 2 - 20, GH); g.lineTo(x - 20, GH); g.fill();
    }
    return c;
  })();
  const makeGame = () => {
    const c = document.createElement('canvas'); c.width = GW; c.height = GH;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;   // sRGB upload of a canvas: ~2 ms GPU for three (measured); decoded in GAME_FS
    const G = { c, g: c.getContext('2d', { willReadFrequently: true }), tex,   // a CPU canvas: it is uploaded every frame it changes, never read back on the GPU
                grid: [], par: 0, shot: null, pend: null, parts: [], combo: 0, best: 0, score: 0, shots: 0, aim: 0, next: 0, popped: [], dirty: 0 };
    G.reset = () => { G.grid = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, () => r < 4 ? Math.floor(Math.random() * GCOL.length) : -1)); G.par = 0; G.combo = 0; G.next = Math.floor(Math.random() * GCOL.length); };
    G.reset();
    return G;
  };
  const odd = (G, r) => ((r + G.par) & 1) === 1;
  const ncols = (G, r) => odd(G, r) ? COLS - 1 : COLS;
  const cellXY = (G, r, k) => [BR + k * 2 * BR + (odd(G, r) ? BR : 0), BR + r * ROWH];
  const nbrs = (G, r, k) => {
    const o = odd(G, r), out = [[r, k - 1], [r, k + 1]];
    for (const dr of [-1, 1]) { if (o) out.push([r + dr, k], [r + dr, k + 1]); else out.push([r + dr, k - 1], [r + dr, k]); }
    return out.filter(([a, b]) => a >= 0 && a < ROWS && b >= 0 && b < ncols(G, a));
  };
  const cluster = (G, r, k, col) => {
    const seen = new Set([r * 32 + k]), out = [[r, k]];
    for (let i = 0; i < out.length; i++) for (const [a, b] of nbrs(G, out[i][0], out[i][1])) {
      const id = a * 32 + b; if (seen.has(id)) continue; seen.add(id);
      if (G.grid[a][b] === col) out.push([a, b]);
    }
    return out;
  };
  const floating = G => {                                       // bubbles no longer hanging from the top row
    const seen = new Set(), q = [];
    for (let k = 0; k < ncols(G, 0); k++) if (G.grid[0][k] >= 0) { seen.add(k); q.push([0, k]); }
    for (let i = 0; i < q.length; i++) for (const [a, b] of nbrs(G, q[i][0], q[i][1])) {
      const id = a * 32 + b; if (seen.has(id) || G.grid[a][b] < 0) continue; seen.add(id); q.push([a, b]);
    }
    const out = [];
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < ncols(G, r); k++) if (G.grid[r][k] >= 0 && !seen.has(r * 32 + k)) out.push([r, k]);
    return out;
  };
  // the player: the free cell (hanging from something) where the cannon's colour makes the biggest cluster; sometimes it misses on purpose
  const choose = G => {
    const cand = [];
    for (let r = 0; r < ROWS - 1; r++) for (let k = 0; k < ncols(G, r); k++) {
      if (G.grid[r][k] >= 0) continue;
      if (r > 0 && !nbrs(G, r, k).some(([a, b]) => G.grid[a][b] >= 0)) continue;
      G.grid[r][k] = G.next; const n = cluster(G, r, k, G.next).length; G.grid[r][k] = -1;
      cand.push({ r, k, n: n + Math.random() * .8 });
    }
    if (!cand.length) return null;
    cand.sort((a, b) => b.n - a.n);
    return Math.random() < .2 ? cand[Math.floor(Math.random() * Math.min(cand.length, 8))] : cand[0];
  };
  const pushRow = G => {
    if (G.grid[ROWS - 2].some(v => v >= 0)) { G.reset(); return; }   // it reached the bottom: a new board
    G.grid.pop(); G.par ^= 1;
    G.grid.unshift(Array.from({ length: COLS }, () => Math.floor(Math.random() * GCOL.length)));
    if (odd(G, 0)) G.grid[0][COLS - 1] = -1;
  };
  const gameFire = (G, beatT) => {
    if (G.shot) return;
    if (!G.grid.some(row => row.some(v => v >= 0))) G.reset();
    const tg = choose(G); if (!tg) { G.reset(); return; }
    const [x, y] = cellXY(G, tg.r, tg.k);
    G.shot = { x0: GW / 2, y0: GH - 14, x, y, r: tg.r, k: tg.k, col: G.next, t0: beatT, dur: BEAT * .45 };
    G.aim = Math.atan2(x - GW / 2, -(y - (GH - 14)));
    G.next = Math.floor(Math.random() * GCOL.length);
  };
  const gameLand = (G, P, now) => {
    const s = G.shot; G.shot = null;
    if (G.grid[s.r][s.k] >= 0) return;
    G.grid[s.r][s.k] = s.col;
    const cl = cluster(G, s.r, s.k, s.col);
    if (cl.length >= 3) G.pend = cl;                             // pops on the next kick
    else { G.combo = 0; if (++G.shots % 5 === 0) pushRow(G); }
  };
  const gamePop = (G, P) => {
    if (!G.pend) return;
    const cl = G.pend; G.pend = null;
    const colOf = new Map();
    for (const [r, k] of cl) { colOf.set(r * 32 + k, G.grid[r][k]); G.grid[r][k] = -1; }
    const fl = floating(G); for (const [r, k] of fl) { colOf.set(r * 32 + k, G.grid[r][k]); G.grid[r][k] = -1; }
    const all = cl.concat(fl);
    G.combo++; G.best = Math.max(G.best, G.combo); G.score += all.length * 10 * G.combo;
    for (const [r, k] of all) {
      const [x, y] = cellXY(G, r, k);
      for (let i = 0; i < 6; i++) { const a = rnd(0, 6.3), v = rnd(30, 90); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, col: GCOL[Math.max(0, colOf.get(r * 32 + k) ?? 0)][0] }); }
      if (P) rise3D(P, x / GW, y / GH);
    }
    if (G.parts.length > 160) G.parts.splice(0, G.parts.length - 160);
  };
  const gameDraw = (G, now, dt) => {
    const g = G.g;
    g.drawImage(bgCanvas, 0, 0);
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < ncols(G, r); k++) {
      const v = G.grid[r][k]; if (v < 0) continue;
      const [x, y] = cellXY(G, r, k);
      const wob = G.pend && G.pend.some(([a, b]) => a === r && b === k) ? 1 + Math.sin(now * 40) * .08 : 1;
      const s = BR * 2 * wob; g.drawImage(sprite[v], x - s / 2, y - s / 2, s, s);
    }
    // the cannon: a brass ring with the next bubble inside, a dotted aim line
    const cx = GW / 2, cy = GH - 14;
    g.save(); g.translate(cx, cy); g.rotate(G.aim);
    g.strokeStyle = 'rgba(120,230,255,.35)'; g.setLineDash([3, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, -70); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#6b5a3a'; g.fillRect(-4, -20, 8, 12);
    g.restore();
    g.fillStyle = '#2a2418'; g.beginPath(); g.arc(cx, cy, 12, 0, 6.3); g.fill();
    g.strokeStyle = '#b89a5c'; g.lineWidth = 2; g.stroke();
    g.drawImage(sprite[G.next], cx - BR, cy - BR, BR * 2, BR * 2);
    if (G.shot) {
      const k = Math.min(1, (now - G.shot.t0) / G.shot.dur), x = G.shot.x0 + (G.shot.x - G.shot.x0) * k, y = G.shot.y0 + (G.shot.y - G.shot.y0) * k;
      g.drawImage(sprite[G.shot.col], x - BR, y - BR, BR * 2, BR * 2);
    }
    g.globalCompositeOperation = 'lighter';
    for (const p of G.parts) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt * 1.6;
      if (p.life <= 0) continue;
      g.globalAlpha = p.life; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, 1.2 + p.life * 1.6, 0, 6.3); g.fill();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    G.parts = G.parts.filter(p => p.life > 0);
    // score and combo
    g.font = '600 11px "Inter", "Helvetica Neue", Arial, sans-serif'; g.textBaseline = 'top';
    g.fillStyle = 'rgba(160,230,255,.75)'; g.textAlign = 'left'; g.fillText(String(G.score).padStart(6, '0'), 6, GH - 16);
    if (G.combo > 1) {
      g.textAlign = 'right'; g.fillStyle = G.combo > 4 ? '#f07cff' : '#7ff0ff';
      g.font = '700 13px "Inter", "Helvetica Neue", Arial, sans-serif'; g.fillText('COMBO ×' + G.combo, GW - 6, GH - 18);
    }
    G.tex.needsUpdate = true;
  };

  // ---- real bubbles that rise out of the game screens: instanced spheres with a bright rim
  const RISE = { n: 260, list: [], next: 0 };
  {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN, vV; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vN, vV; void main(){ float f = 1. - abs(dot(normalize(vN), vV)); float spec = pow(max(dot(reflect(-vV, normalize(vN)), normalize(vec3(.3, 1., .2))), 0.), 40.);
        gl_FragColor = vec4(vec3(.55, .92, 1.) * (pow(f, 2.5) * .9 + .04) + spec * .9, 1.); }`,
    });
    RISE.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat, RISE.n);
    RISE.mesh.frustumCulled = false; RISE.mesh.count = RISE.n;
    const M = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < RISE.n; i++) { RISE.mesh.setMatrixAt(i, M); RISE.list.push({ on: false, p: V(0, 0, 0), v: 0, s: 0, ph: 0, life: 0 }); }
    scene.add(RISE.mesh);
  }
  const _w = V(0, 0, 0);
  function rise3D(P, u, v) {                                    // u, v: position on the game screen (0..1, v down)
    const b = RISE.list[RISE.next]; RISE.next = (RISE.next + 1) % RISE.n;
    _w.set((u - .5) * SCR_W, (.5 - v) * SCR_H, .15); P.screen.localToWorld(_w);
    b.on = true; b.p.copy(_w); b.v = rnd(2.2, 4); b.s = rnd(.16, .4); b.ph = rnd(0, 6.3); b.life = 0;
  }

  // ---- build the ring
  const stageWorld = V(0, 0, 0);
  // the hologram projector: a lens ring and an open cone that fans out to the figure's width, brightest at the lens, scan rings running up
  const projMat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uPulse: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime, uPulse; varying vec2 vUv;
      void main(){ float y = vUv.y, ring = exp(-abs(fract(y * 3. - uTime * .8) - .5) * 14.);
        float k = pow(1. - y, 2.2) * (.22 + uPulse * .25) + ring * (1. - y) * .12;
        gl_FragColor = vec4(vec3(.25, .85, 1.) * k, 1.); }` });
  const projGeo = new THREE.CylinderGeometry(SCR_H * .42, .7, SCR_H * .62, 32, 1, true); projGeo.translate(0, SCR_H * .31, 0);
  // the uv of an open cylinder: y runs 0 at the bottom to 1 at the top (three's CylinderGeometry), what the fade above expects
  const _cam = V(0, 0, 0), _sgW = V(0, 0, 0);
  // holo walls for the sides of the stage plinth and the platform slabs (the old metal looked shabby):
  // dark glass, a fine grid in metres (arc length round the object's axis × height), a scan line running up, the edges lit, and on each
  // kick a band of light running once round. Same kicks and pulse as the floor (FU). Object space, scale read from the model matrix
  const holoSide = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uPing: FU.uPing, uPulse: FU.uPulse, uFlash: FU.uFlash },
    vertexShader: `varying vec3 vP; varying float vS;
      void main(){ vP = position; vS = length(modelMatrix[0].xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime, uPulse, uFlash; uniform vec4 uPing; varying vec3 vP; varying float vS;
      float line(float v, float w){ float f = abs(fract(v) - .5); return smoothstep(w, 0., .5 - f); }
      void main(){
        float a = atan(vP.z, vP.x), r = length(vP.xz) * vS, u = a * r, y = vP.y * vS;           // metres round and up
        vec3 col = vec3(.25, .85, 1.);
        float g = max(line(u / .5, .04), line(y / .25, .06)) * .35;                               // the grid
        float scan = exp(-abs(fract(y * .6 - uTime * .35) - .5) * 30.) * .5;                    // a line running up
        float band = 0.;                                                                         // a kick runs once round
        for (int i = 0; i < 4; i++) { float age = uPing[i]; if (age > 1.2) continue;
          float d = abs(mod(a / 6.2832 - age * .9 + .5, 1.) - .5); band += exp(-d * 40.) * (1. - age / 1.2); }
        vec3 c = vec3(.01, .03, .05) + col * (g * (.5 + uPulse * .8) + scan * .35 + band * .9 + uFlash * .3);
        gl_FragColor = vec4(c, 1.); }` });
  const capDark = new THREE.MeshStandardMaterial({ color: 0x0a0e14, metalness: .4, roughness: .4 });
  // same uniforms as the stage floor (its program, blend, kicks), only uv-mapped on the disc and its own scale (r 3.8 × DECK)
  const platFloorMat = new THREE.ShaderMaterial({ uniforms: Object.assign({}, floorMat.uniforms, { uR: { value: 3.8 * DECK } }),
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: FLOOR_FS });
  for (let i = 0; i < N_PLAT; i++) {
    const { x, z } = SPOTS[i];
    const top = 1.4 + (i % 3) * .9;                              // slightly different heights, all above the island top (y 0)
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    // the pillar stands on the sand (or the reef foot): its lowest point under the slab, 2.5 m down into the ground
    let ground = 1e9; for (let k = 0; k < 12; k++) { const b = k * .5236; ground = Math.min(ground, groundY(x + Math.cos(b) * 8, z + Math.sin(b) * 8), groundY(x + Math.cos(b) * 4, z + Math.sin(b) * 4)); }
    ground = Math.min(ground, groundY(x, z));
    const bottom = ground - 2.5, hp = top - bottom;              // ~25 m of rock: wider at the foot than before
    const pillar = new THREE.Mesh(pillarGeo(4.2, 8.2, hp), pillarMat); pillar.position.y = bottom + hp / 2; pillar.rotation.y = rnd(0, 6.3); g.add(pillar);
    // boulders at the foot, each sitting on the ground where it lies, so the pillar grows out of the sand
    for (let k = 0; k < 5; k++) {
      const s = rnd(1.8, 3.4), bo = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), pillarMat), ba = k * 1.2566 + rnd(-.3, .3), br = rnd(7.6, 9.2);
      const bx = Math.cos(ba) * br, bz = Math.sin(ba) * br;
      bo.position.set(bx, groundY(x + bx, z + bz) + s * .1, bz); bo.rotation.set(rnd(0, 3), rnd(0, 3), 0); bo.scale.y = .65; g.add(bo);
    }
    const deck = new THREE.Group(); deck.position.y = top; deck.scale.setScalar(DECK); g.add(deck);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.4, .55, 8), [holoSide, capDark, capDark]); slab.position.y = .27; slab.rotation.y = Math.PI / 8; deck.add(slab);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, .12, 8), [holoSide, capDark, capDark]); lip.position.y = .58; lip.rotation.y = Math.PI / 8; deck.add(lip);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(3.86, .05, 5, 8), edgeMat.clone()); edge.rotation.x = Math.PI / 2; edge.rotation.z = Math.PI / 8; edge.position.y = .64; deck.add(edge);
    const edge2 = new THREE.Mesh(new THREE.TorusGeometry(3.42, .035, 5, 8), edge.material); edge2.rotation.copy(edge.rotation); edge2.position.y = -.02; deck.add(edge2);
    // the small platforms need a holo floor too: the stage floor's program on the top, laid out on the disc itself
    const holo = new THREE.Mesh(new THREE.CircleGeometry(3.8, 8), platFloorMat); holo.rotation.x = -Math.PI / 2; holo.rotation.z = Math.PI / 8; holo.position.y = .645; deck.add(holo);
    // the screen: on two posts, facing the stage, tilted back a little
    const sg = new THREE.Group(); sg.position.y = .64; deck.add(sg);
    sg.lookAt(stageWorld.set(0, top + .64 * DECK, 0));                  // local +z points at the stage
    const frame = [];
    for (const sx of [-2.1, 2.1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 1.6, 8), darkMetal); post.position.set(sx, .8, 0); sg.add(post); frame.push(post); }
    const holder = new THREE.Group(); holder.position.set(0, 1.4 + SCR_H / 2, 0); holder.rotation.x = -.08; sg.add(holder);
    const bez = .14, fz = .08;
    for (const [w, h, px, py] of [[SCR_W + 2 * bez, bez, 0, SCR_H / 2 + bez / 2], [SCR_W + 2 * bez, bez, 0, -SCR_H / 2 - bez / 2], [bez, SCR_H, SCR_W / 2 + bez / 2, 0], [bez, SCR_H, -SCR_W / 2 - bez / 2, 0]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, fz), darkMetal); b.position.set(px, py, 0); holder.add(b); frame.push(b);
    }
    // dancers as holograms instead of screens: a projector in the slab, a cone of
    // light up to the figure; the figure stands on the slab, turns to the viewer, no frame, no posts
    const proj = new THREE.Group(); proj.position.y = .66; deck.add(proj);
    const lensRing = new THREE.Mesh(new THREE.RingGeometry(.55, .78, 48), projMat); lensRing.rotation.x = -Math.PI / 2; proj.add(lensRing);
    const cone = new THREE.Mesh(projGeo, projMat); proj.add(cone);
    const u = { map: { value: VIDS[0].tex }, uTime: U.uTime, uBass: U.uBass, uPulse: { value: 0 }, uFlash: { value: 0 }, uAsp: { value: 16 / 9 }, uOn: { value: 1 },
                uAcc: { value: new THREE.Color(ACCENT[i % ACCENT.length]) }, uSeed: { value: i * 7.31 }, uHolo: { value: 0 } };
    const dance = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SCR_VS, fragmentShader: DANCE_FS, transparent: true, depthWrite: true, side: THREE.FrontSide });   // depth on the body: the post pass's fog and focus treat it as near
    const G = makeGame();
    const ug = { map: { value: G.tex }, uTime: U.uTime, uPulse: u.uPulse, uFlash: u.uFlash, uOn: { value: 1 }, uSeed: u.uSeed };
    const game = new THREE.ShaderMaterial({ uniforms: ug, vertexShader: SCR_VS, fragmentShader: GAME_FS, transparent: true, depthWrite: true });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCR_W, SCR_H), dance); holder.add(screen);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(SCR_W, SCR_H), dance); back.rotation.y = Math.PI; back.position.z = -.01; holder.add(back);   // readable from behind too
    PLAT.list.push({ g, edge, screen, back, dance, game, u, ug, G, kind: '', vid: -1, top, sg, holder, frame, proj });   // no point lights: six more lights would cost every lit material in the scene
  }

  // which screen shows what: in 'mix' even = dancers, odd = games; the dancer screens share the three videos
  const applyMode = () => {
    for (const d of VIDS) d.users = 0;
    PLAT.list.forEach((P, i) => {
      const kind = LIVE || PLAT.mode === 'tanz' ? 'tanz' : PLAT.mode === 'spiel' ? 'spiel' : (i % 2 ? 'spiel' : 'tanz');
      const tier = kind === 'tanz' && own() && !!window.__holotiere;
      P.kind = tier ? 'tier' : kind;
      P.screen.visible = P.back.visible = !tier && !LIVE;
      const mat = kind === 'tanz' ? P.dance : P.game;
      P.screen.material = P.back.material = mat;
      // dancers, animals and the game are all projected now (18.10.): no frame, no posts, the field over the projector
      P.u.uHolo.value = 1; P.proj.visible = true; for (const f of P.frame) f.visible = false;
      P.holder.position.y = SCR_H / 2 + .15; P.holder.rotation.x = 0;
      if (P.kind === 'tanz' && !LIVE) { P.vid = PLAT.mode === 'tanz' ? i % 3 : (i / 2) % 3; VIDS[P.vid].users++; P.u.map.value = VIDS[P.vid].tex; }
      else P.vid = -1;
    });
    for (const d of VIDS) { if (d.users && !LIVE) d.v.play().catch(() => {}); else d.v.pause(); }   // only what is on a screen decodes
  };
  applyMode();

  // ================================================================ the clock
  const rate = d => {
    if (!d.clipBpm && typeof CLIP_BEATS !== 'undefined' && CLIP_BEATS[d.clip]) d.clipBpm = CLIP_BEATS[d.clip].bpm;
    const bpm = TT() != null ? 122 : A.bpm;                   // our track: its measured grid, not the detector's estimate
    if (!d.clipBpm || !bpm) return 1;
    let r = bpm / d.clipBpm; while (r > 1.4) r /= 2; while (r < .7) r *= 2;    // a clip that pops at 63: half time
    return r;
  };
  const phaseNow = (t, tt) => {
    if (UWX && UWX.phaseOf) try { return UWX.phaseOf(t, tt); } catch {}
    return A.section === 'break' ? 'break' : A.section === 'build' ? 'build' : A.beatCount < 32 ? 'intro' : 'groove';
  };
  let lastBeat = -1, lastBar = -1, beatT = -99, curPhase = '', lastOwn = own();
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = V(1, 1, 1);
  updaters.push((t, dt) => {
    if (!BU.on) return;
    const t0 = performance.now();
    if (own() !== lastOwn) { lastOwn = own(); applyMode(); }    // a foreign track loaded (or ours back): animals ↔ dancers
    const tt = TT();
    const beat = tt != null ? Math.floor((tt - T0) / BEAT) : A.beatCount;
    const bar = tt != null ? Math.floor((tt - T0) / BAR) : Math.floor(A.beatCount / 4);
    const beatNew = beat !== lastBeat, barNew = bar !== lastBar;
    const phase = phaseNow(t, tt);
    const kick = phase === 'groove' || phase === 'build' || (tt == null && A.bpm > 0);   // the intro and the break have no kick
    if (beatNew) {
      lastBeat = beat;
      if (kick || (beat % 4 === 0)) {                           // a kick, or the one of the bar where there is none
        beatT = t; FLOOR.pings.unshift(0); FLOOR.pings.length = 4;
        for (const P of PLAT.list) if (P.kind === 'spiel') gamePop(P.G, P);
      }
      for (const P of PLAT.list) if (P.kind === 'spiel' && (kick || beat % 2 === 0)) gameFire(P.G, t);
    }
    for (let i = 0; i < 4; i++) FLOOR.pings[i] += dt;
    FU.uPing.value.set(...FLOOR.pings);
    FLOOR.pulse = Math.exp(-(t - beatT) * 5);
    FU.uPulse.value = FLOOR.pulse; FU.uBeatN.value = Math.max(0, beat); island.getWorldPosition(FU.uFloorC.value);
    FLOOR.flash *= Math.exp(-dt * 4); FU.uFlash.value = FLOOR.flash;

    // floor program: on the bar; a new stretch of the track switches at its first bar, else every EVERY[phase] bars
    if (barNew) {
      lastBar = bar;
      if (phase !== curPhase) { curPhase = phase; FLOOR.lastSwitch = bar; floorPick(phase, t); }
      else if (bar - FLOOR.lastSwitch >= Math.max(EVERY[phase] || 16, FLOOR.holdBars)) { FLOOR.lastSwitch = bar; FLOOR.holdBars = 0; floorPick(phase, t); }
      if (bar < FLOOR.lastSwitch) FLOOR.lastSwitch = bar;      // seek back
      // platforms: one of the dancer videos changes its clip every 8 bars; a cue's mode runs out after 16 bars
      if (bar % 8 === 0 && bar > 0) {
        clipsMore(); const vi = (bar / 8) % 3, L = pool(); setClip(vi, L[clipNext % L.length]); clipNext++;
      }
      if (PLAT.modeUntil >= 0 && (bar >= PLAT.modeUntil || bar < PLAT.modeUntil - 17)) { PLAT.modeUntil = -1; PLAT.mode = 'mix'; applyMode(); }
    }
    FU.uMix.value = Math.min(1, (t - FLOOR.t0) / BAR);

    // platforms
    PLAT.flash *= Math.exp(-dt * 3.5);
    const calm = phase === 'break' || phase === 'outro';
    for (const d of VIDS) if (d.users && !LIVE) { const r = rate(d); if (Math.abs(d.v.playbackRate - r) > .01) d.v.playbackRate = r; if (d.v.paused) d.v.play().catch(() => {}); }
    PLAT.list.forEach((P, i) => {
      const pulse = calm ? FLOOR.pulse * .4 : FLOOR.pulse;
      P.u.uPulse.value = pulse; P.u.uFlash.value = PLAT.flash;
      if (P.kind === 'tanz' && P.vid >= 0) { const v = VIDS[P.vid].v; if (v.videoWidth) P.u.uAsp.value = v.videoWidth / v.videoHeight; }
      if (P.kind !== 'tier') { P.sg.getWorldPosition(_sgW); _cam.copy(camera.position); _cam.y = _sgW.y; P.sg.lookAt(_cam); }   // the hologram faces the viewer
      P.edge.material.opacity = Math.min(1, .35 + pulse * .55 + A.mid * .4 + PLAT.flash);
      projMat.uniforms.uPulse.value = pulse;
      if (P.kind === 'spiel') {
        const G = P.G;
        if (G.shot && t - G.shot.t0 >= G.shot.dur) gameLand(G, P, t);
        // draw at ~30 fps, staggered over the screens
        G.dirty += dt; if (G.dirty > 1 / 30) { gameDraw(G, t, G.dirty); G.dirty = 0; }
      }
    });
    // the rising bubbles: wobble, grow a little, fade at the top
    let any = false;
    RISE.list.forEach((b, i) => {
      if (!b.on) return; any = true;
      b.life += dt; b.p.y += b.v * dt * (1 + A.bass * .3); b.p.x += Math.sin(t * 2.3 + b.ph) * dt * .5; b.p.z += Math.cos(t * 1.9 + b.ph) * dt * .5;
      const s = b.s * (1 + b.life * .08) * Math.min(1, b.life * 6) * (b.life > 9 ? Math.max(0, 1 - (b.life - 9)) : 1);
      if (b.life > 10) { b.on = false; M4.makeScale(0, 0, 0); RISE.mesh.setMatrixAt(i, M4); return; }
      S4.set(s, s * (1 + Math.sin(t * 9 + b.ph) * .06), s); M4.compose(b.p, Q4, S4); RISE.mesh.setMatrixAt(i, M4);
    });
    if (any || RISE.dirty) RISE.mesh.instanceMatrix.needsUpdate = true;
    RISE.dirty = any;
    BU.ms = performance.now() - t0;
  });

  // ================================================================ cues
  const now = () => clock.elapsedTime;
  const barNow = () => { const tt = TT(); return tt != null ? Math.floor((tt - T0) / BAR) : Math.floor(A.beatCount / 4); };
  if (typeof CUE === 'undefined') console.warn('unterwasser-buehne: 12b-cues not loaded, no cues');
  else {
    for (const name of PROGS) CUE.def('boden-' + name, 'Floor: ' + TITLES[name], () => { floorTo(name, now()); FLOOR.lastSwitch = barNow(); FLOOR.holdBars = 16; });
    CUE.def('boden-weiter', 'Floor: next', () => { floorPick(curPhase || 'groove', now()); FLOOR.lastSwitch = barNow(); FLOOR.holdBars = 16; });
    CUE.def('plattform-tanz', 'Platforms: dancers', () => { PLAT.mode = 'tanz'; PLAT.modeUntil = barNow() + 16; applyMode(); });
    CUE.def('plattform-spiel', 'Platforms: bubble games', () => { PLAT.mode = 'spiel'; PLAT.modeUntil = barNow() + 16; applyMode(); });
    CUE.def('plattform-blitz', 'Platforms: flash', () => { PLAT.flash = 1; FLOOR.flash = Math.max(FLOOR.flash, .5); });
  }

  // for the console and for testing: switch the whole file off and on (the floor gets its old shader back)
  BU.set = on => {
    BU.on = on; floorInstall(on);
    for (const P of PLAT.list) P.g.visible = on;
    RISE.mesh.visible = on;
    if (on) applyMode(); else for (const d of VIDS) d.v.pause();
  };
  Object.assign(BU, { groundY, holoSide, capDark, FLOOR, FU, PROGS, PLAT, VIDS, RISE, floorTo, floorPick, applyMode, ANG, SPOTS, kelpRoots: kelpRoots.length });
  window.__buehne = BU;
}
