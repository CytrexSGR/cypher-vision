// Cypher Vision · 06-stage-dj (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ---------------------------------------------------------------- Stage
const stage = new THREE.Group();
island.add(stage);
const floorMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: GLSL_NOISE + `
    uniform float uTime, uBass, uBeat, uHue; varying vec2 vUv;
    void main(){
      vec2 p = (vUv-.5)*2.; float r = length(p);
      float rings = exp(-abs(fract(r*4. - uTime*.8) - .5)*18.) * (.25 + uBass);
      float wave = exp(-abs(r - fract(uTime*.5)*1.2)*25.) * uBeat;
      float hex = abs(fract(atan(p.y,p.x)/6.2831*6.) - .5);
      vec3 c = pal(r*.4 + uHue + .55) * (rings + wave*2.) + vec3(.02,.01,.05);
      c += vec3(.2,.6,1.) * exp(-hex*40.) * .3;
      gl_FragColor = vec4(c * smoothstep(1.,.92,r), 1.);
    }`
});
{
  const base = new THREE.Mesh(new THREE.CylinderGeometry(10, 10.6, 0.8, 6), new THREE.MeshStandardMaterial({ color: 0x0f0c18, metalness: .7, roughness: .4 }));
  base.position.y = 0.4; stage.add(base);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(10, 6), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.rotation.z = Math.PI / 6; floor.position.y = 0.81; stage.add(floor);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(10, 10.6, 0.8, 6)), new THREE.LineBasicMaterial({ color: 0x66e0ff }));
  edges.position.y = 0.4; stage.add(edges);
  stage.userData.edges = edges;
}

// DJ booth, sized to the hands of the DJ clip (hands at 1.1-1.3 m, DJ scale 3.2)
const DJ_SCALE = 3.2, FLOOR = 0.81, BOOTH_H = 3.55;
const booth = new THREE.Group();
booth.position.set(0, FLOOR, 1.25);
stage.add(booth);
const decks = [];          // platters (rotate)
const mixerLeds = [];      // pads and level LEDs
const boothFx = { faders: [], knobs: [], xfader: null, jogMats: [] };
// small shader for displays: waveform + spectrum from the audio texture
const displayMat = (mode) => new THREE.ShaderMaterial({
  uniforms: { ...U, uDisp: { value: mode } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D uAudio; uniform float uTime, uBeat, uDisp; varying vec2 vUv;
    float fft(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .25)).r; }
    float wav(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .75)).r; }
    void main(){
      vec3 c = vec3(.01,.02,.04);
      float w = (wav(vUv.x) - .5) * 1.6;
      float line = exp(-abs(vUv.y - .5 - w*.45) * 70.);
      vec3 wc = uDisp < .5 ? vec3(.2,.7,1.) : vec3(1.,.55,.15);
      c += wc * line * 1.4;
      float f = fft(vUv.x * .7);
      c += wc * .35 * step(vUv.y, f * .9) * step(.3, fract(vUv.x * 64.));
      c += vec3(1.) * exp(-abs(vUv.x - .5) * 200.) * .6;                  // playhead
      c += vec3(.3,.6,1.) * (exp(-vUv.y*40.) + exp(-(1.-vUv.y)*40.)) * .3;
      gl_FragColor = vec4(c * (1. + uBeat * .3), 1.);
    }`
});
{
  const W = 6.6, D = 2.4;
  // body: a console with a slanted front, extruded from its side profile
  const prof = new THREE.Shape();
  prof.moveTo(-D / 2, 0); prof.lineTo(D / 2 - .5, 0); prof.lineTo(D / 2, BOOTH_H - .35); prof.lineTo(D / 2 - .1, BOOTH_H);
  prof.lineTo(-D / 2, BOOTH_H); prof.lineTo(-D / 2, 0);
  const bodyGeo = new THREE.ExtrudeGeometry(prof, { depth: W, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 });
  bodyGeo.translate(0, 0, -W / 2); bodyGeo.rotateY(-Math.PI / 2);     // profile x -> world z (front = +z)
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0c0e14, metalness: .85, roughness: .28 });
  const body = new THREE.Mesh(bodyGeo, bodyMat); booth.add(body);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeo, 25), new THREE.LineBasicMaterial({ color: 0x55ccff }));
  booth.add(edges); booth.userData.edges = edges;
  // LED matrix on the slanted front: spectrum columns with the name running through
  const ledMat = new THREE.ShaderMaterial({
    uniforms: { ...U, uText: { value: null }, uGame: { value: null }, uGameOn: { value: 0 }, uAspect: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D uAudio, uText, uGame; uniform float uTime, uBass, uBeat, uGameOn, uAspect; varying vec2 vUv;
      float fft(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .25)).r; }
      vec3 p4(float t){ t = fract(t); t = (t < .5 ? t * 2. : 2. - t * 2.) * 3.; vec3 a=vec3(.15,.45,1.), b=vec3(.15,1.,.45), c=vec3(1.,.85,.15), d=vec3(1.,.2,.1);
        return t<1.?mix(a,b,t):t<2.?mix(b,c,t-1.):t<3.?mix(c,d,t-2.):mix(d,a,t-3.); }
      void main(){
        vec2 cells = vec2(96., 26.);
        vec2 id = floor(vUv * cells), g = fract(vUv * cells);
        float dotm = smoothstep(.5, .3, length(g - .5));
        float x = id.x / cells.x, y = id.y / cells.y;
        float col = abs(x - .5) * 2.;                                   // mirrored around the middle
        float f = fft(col * .7);
        float bar = step(y, f * 1.1);
        vec3 c = p4(col * .8 + y * .3) * bar;
        // running lettering
        vec2 tq = vec2(fract(x * 1.6 - uTime * .12), (y - .25) * 2.);
        float txt = texture2D(uText, tq).r * step(0., tq.y) * step(tq.y, 1.);
        c = mix(c, vec3(1.), txt * .85);
        c *= dotm * (.7 + uBeat * .6);
        c += vec3(.01,.015,.03) * dotm;
        // the arcade game: contain-fit 16:9 into the front, on a finer LED grid
        if (uGameOn > .001) {
          vec2 q = vUv - .5; q.x *= uAspect / (16. / 9.); q += .5;
          vec2 gg = fract(q * vec2(256., 144.));
          float gd = smoothstep(.0, .2, gg.x) * smoothstep(1., .8, gg.x) * smoothstep(.0, .2, gg.y) * smoothstep(1., .8, gg.y);
          vec3 gc = texture2D(uGame, q).rgb * 1.5 * (.75 + gd * .5);
          gc *= step(0., q.x) * step(q.x, 1.);
          c = mix(c, gc, uGameOn);
        }
        gl_FragColor = vec4(c, 1.);
      }`
  });
  booth.userData.ledMat = ledMat; ledMat.uniforms.uText.value = TEXT_TEX;
  ledMat.uniforms.uAspect.value = (W - .3) / (BOOTH_H - .7);   // the LED plane is (W - .3) x (BOOTH_H - .7)
  const slant = Math.atan2(.5, BOOTH_H - .35);
  const led = new THREE.Mesh(new THREE.PlaneGeometry(W - .3, BOOTH_H - .7), ledMat);
  led.position.set(0, (BOOTH_H - .35) / 2 + .05, D / 2 - .12); led.rotation.x = slant;   // lean forward with the front, clear of the .06 bevel (before: top half buried in the body)
  booth.add(led);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(W + .1, .1, .1), new THREE.MeshBasicMaterial({ color: 0xff3322 }));
  strip.position.set(0, BOOTH_H - .18, D / 2 - .05); booth.add(strip);
  booth.userData.strip = strip;
  // underglow
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.5, D + 1.5), new THREE.MeshBasicMaterial({ color: 0x3388ff, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = .03; booth.add(glow); booth.userData.glow = glow;

  const top = BOOTH_H + .06;
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171d, metalness: .6, roughness: .4 });
  // two decks
  for (const sx of [-1, 1]) {
    const dk = new THREE.Group(); dk.position.set(sx * 2.05, top, -.15); booth.add(dk);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, .22, 2.0), dark); base.position.y = .11; dk.add(base);
    const platter = new THREE.Group(); platter.position.set(0, .26, .2); dk.add(platter);
    platter.add(new THREE.Mesh(new THREE.CylinderGeometry(.78, .78, .07, 48), new THREE.MeshStandardMaterial({ color: 0x2a2e38, metalness: .9, roughness: .2 })));
    // jog ring: segments that chase around, lit by the music
    const jogMat = new THREE.ShaderMaterial({
      uniforms: { ...U, uSide: { value: sx } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime, uBass, uBeat, uSide; varying vec2 vP;
        void main(){ float a = atan(vP.y, vP.x)/6.2831 + .5;
          float seg = step(.35, fract(a * 32.));
          float chase = pow(fract(a - uTime * .55 * uSide), 6.);
          vec3 c = (uSide > 0. ? vec3(1.,.4,.1) : vec3(.2,.6,1.)) * seg * (chase * 2. + .15 + uBass * .5) + vec3(1.) * seg * uBeat * .3;
          gl_FragColor = vec4(c, 1.); }`
    });
    const jog = new THREE.Mesh(new THREE.RingGeometry(.82, .95, 96), jogMat); jog.rotation.x = -Math.PI / 2; jog.position.set(0, .3, .2); dk.add(jog);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(.6, .02, .05), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    mark.position.set(.3, .045, 0); platter.add(mark);
    decks.push(platter);
    // display with the waveform
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .5), displayMat(sx > 0 ? 1 : 0));
    disp.position.set(0, .45, -.68); disp.rotation.x = -.55; dk.add(disp);
    // pads
    for (let i = 0; i < 4; i++) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(.32, .05, .22), new THREE.MeshBasicMaterial({ color: 0x222222 }));
      pad.position.set(-.6 + i * .4, .25, .82); dk.add(pad);
      mixerLeds.push({ led: pad, pad: true, i: i + (sx > 0 ? 4 : 0) });
    }
  }
  // mixer
  const mx = new THREE.Group(); mx.position.set(0, top, -.1); booth.add(mx);
  const mbase = new THREE.Mesh(new THREE.BoxGeometry(1.6, .2, 2.0), dark); mbase.position.y = .1; mx.add(mbase);
  for (let ch = 0; ch < 4; ch++) {
    const x = -.54 + ch * .36;
    for (let k = 0; k < 3; k++) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .1, 12), new THREE.MeshStandardMaterial({ color: 0x333844, metalness: .5, roughness: .4 }));
      knob.position.set(x, .25, -.75 + k * .28); mx.add(knob);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .07), new THREE.MeshBasicMaterial({ color: 0xffffff })); cap.position.y = .06; cap.position.z = .03; knob.add(cap);
      boothFx.knobs.push({ knob, ph: ch * 1.7 + k });
    }
    for (let st = 0; st < 6; st++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(.1, .04, .07), new THREE.MeshBasicMaterial({ color: 0x222222 }));
      l.position.set(x + .1, .22, .05 + (5 - st) * .1); mx.add(l); mixerLeds.push({ led: l, band: ch % 3, step: st });
    }
    const fader = new THREE.Mesh(new THREE.BoxGeometry(.12, .1, .08), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    fader.position.set(x - .06, .25, .45); mx.add(fader); boothFx.faders.push({ fader, ch });
  }
  const xf = new THREE.Mesh(new THREE.BoxGeometry(.08, .1, .14), new THREE.MeshBasicMaterial({ color: 0xff3322 }));
  xf.position.set(0, .25, .85); mx.add(xf); boothFx.xfader = xf;
  // holographic waveforms floating at both ends of the booth
  for (const sx of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), displayMat(sx > 0 ? 1 : 0));
    h.material.transparent = true; h.material.blending = THREE.AdditiveBlending; h.material.depthWrite = false; h.material.side = THREE.DoubleSide;
    h.position.set(sx * 4.6, BOOTH_H + 1.5, .4); h.rotation.y = -sx * .5; booth.add(h);
  }
}

// Cyber DJ: robot built in Blender on a generated DJ motion clip
const DJ = { glow: [], mixer: null, visor: null };
new GLTFLoader().load('assets/cyber_dj.glb', gltf => {
  const m = gltf.scene;
  m.scale.setScalar(DJ_SCALE);
  m.position.set(0.25, FLOOR, -0.7);   // the clip stands ~0.25 left of its origin
  m.traverse(o => {
    if (!o.isMesh) return;
    const mat = o.material;
    if (mat.name.startsWith('Glow')) {
      if (!DJ.glow.some(g => g.m === mat)) DJ.glow.push({ m: mat, base: mat.name === 'Glow_Visor' ? 0.9 : 0.6 });
      if (mat.name === 'Glow_Visor') DJ.visor = mat;
    } else mat.envMapIntensity = 1.4;
  });
  stage.add(m);
  dressDJ(m);
  DJ.mixer = new THREE.AnimationMixer(m);
  const act = DJ.mixer.clipAction(gltf.animations[0]);
  act.setLoop(THREE.LoopPingPong).play();
  DJ.model = m;
});
// The booth figure's outfit: black shades with code rain, a long leather coat, white shirt and skinny black tie.
// Parts are placed in world space (measured on the rest of the clip) and then attached to their bone, so they move with it.
const DJ_DRESS = { uTime: { value: 0 }, uFlare: { value: 0 } };
function dressDJ(m) {
  m.updateMatrixWorld(true);
  const bone = n => m.getObjectByName(n);
  // accents: cyan turns code green, red and yellow stay as poster colours
  m.traverse(o => { if (o.isMesh && o.material.name === 'Glow_Cyan') { o.material.color?.set(0x22ff55); o.material.emissive?.set(0x22ff55); } });
  // shades: the visor becomes black glass with green code falling through it
  m.traverse(o => {
    if (!o.isMesh || o.material.name !== 'Glow_Visor') return;
    o.material = new THREE.ShaderMaterial({
      uniforms: { uTime: DJ_DRESS.uTime, uBeat: U.uBeat },
      vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 w = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix*w; }`,
      fragmentShader: `uniform float uTime, uBeat; varying vec2 vUv; varying vec3 vN, vV;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        void main(){
          vec2 cells = vec2(90., 18.);
          vec2 id = floor(vUv * cells), g = fract(vUv * cells);
          float sp = .6 + h(vec2(id.x, 1.)) * 1.4;
          float head = fract(uTime * sp * .35 + h(vec2(id.x, 7.)));
          float y = 1. - (id.y + .5) / cells.y;
          float d = fract(head - y);                                          // distance behind the falling head
          float trail = exp(-d * 9.) * step(.25, h(vec2(id.x, 3.)));
          float glyph = step(.35, h(id + floor(uTime * 8. * sp)));          // glyphs flicker
          float cell = smoothstep(.0, .2, g.x) * smoothstep(1., .8, g.x) * smoothstep(.0, .15, g.y) * smoothstep(1., .85, g.y);
          vec3 c = vec3(.15, 1., .35) * trail * glyph * cell * (1. + uBeat * .6);
          c += vec3(.8, 1., .85) * step(d, .06) * glyph * cell;               // bright head
          float fr = pow(1. - max(dot(vN, vV), 0.), 3.);                      // glass rim
          gl_FragColor = vec4(c + vec3(.02, .04, .03) + fr * .35, 1.);
        }`
    });
    DJ.visor = null;
    DJ.glow = DJ.glow.filter(g => g.m.name !== 'Glow_Visor');
  });
  // long leather coat from the waist to below the knees, open at the front, flares on the bass
  const leather = new THREE.MeshPhysicalMaterial({ color: 0x060606, roughness: .38, metalness: .1, clearcoat: 1, clearcoatRoughness: .18, side: THREE.DoubleSide });
  leather.onBeforeCompile = sh => {
    sh.uniforms.uTime = DJ_DRESS.uTime; sh.uniforms.uFlare = DJ_DRESS.uFlare;
    sh.vertexShader = 'uniform float uTime, uFlare;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float down = clamp(.5 - position.y / ${COAT_H.toFixed(2)}, 0., 1.);            // 0 at the waist, 1 at the hem
      float a = atan(position.x, position.z);
      float wave = sin(a * 3. + uTime * 2.3) * .5 + .5;
      transformed.xz *= 1. + down * down * (uFlare * .35 + wave * .06);`);
  };
  const gap = .9;                                                       // open front (radians)
  const coatGeo = new THREE.CylinderGeometry(.62, 1.05, COAT_H, 48, 10, true, gap / 2, Math.PI * 2 - gap);
  coatGeo.scale(1, 1, .78);
  const coat = new THREE.Mesh(coatGeo, leather);
  coat.position.set(.13, COAT_TOP - COAT_H / 2, -.52);
  stage.add(coat); coat.updateMatrixWorld(); bone('Hips').attach(coat);
  // collar and shoulders of the coat: a short open cylinder on the chest
  const yokeGeo = new THREE.CylinderGeometry(.55, .66, .95, 48, 2, true, gap * .7, Math.PI * 2 - gap * 1.4);
  yokeGeo.scale(1, 1, .8);
  const yoke = new THREE.Mesh(yokeGeo, leather);
  yoke.position.set(.13, COAT_TOP + .4, -.55);
  stage.add(yoke); yoke.updateMatrixWorld(); bone('Chest').attach(yoke);
  // white shirt in the V of the jacket, skinny black tie on it
  const shirtShape = new THREE.Shape();
  shirtShape.moveTo(-.2, .42); shirtShape.lineTo(.2, .42); shirtShape.lineTo(.03, -.42); shirtShape.lineTo(-.03, -.42); shirtShape.closePath();
  const shirt = new THREE.Mesh(new THREE.ShapeGeometry(shirtShape), new THREE.MeshStandardMaterial({ color: 0xb8b8b2, roughness: .85, side: THREE.DoubleSide }));
  const tieShape = new THREE.Shape();
  tieShape.moveTo(-.035, .38); tieShape.lineTo(.035, .38); tieShape.lineTo(.05, -.3); tieShape.lineTo(0, -.38); tieShape.lineTo(-.05, -.3); tieShape.closePath();
  const tie = new THREE.Mesh(new THREE.ShapeGeometry(tieShape), new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: .3, clearcoat: .6, side: THREE.DoubleSide }));
  tie.position.z = .012; shirt.add(tie);
  shirt.position.set(.13, 5.12, .2); shirt.rotation.x = -.19; shirt.scale.setScalar(.8);           // the chest leans back a little
  stage.add(shirt); shirt.updateMatrixWorld(); bone('Chest').attach(shirt);
  DJ.dress = { coat, yoke, shirt };
  // a cached model can arrive before the later parts (and their updater list) are loaded: wait for it
  (function hook() {
    if (typeof updaters === 'undefined') return setTimeout(hook, 100);
    updaters.push((t, dt) => {
      DJ_DRESS.uTime.value = t;
      DJ_DRESS.uFlare.value += ((A.bass || 0) - DJ_DRESS.uFlare.value) * (1 - Math.exp(-dt * 8));
    });
  })();
}
const COAT_TOP = 4.85, COAT_H = 2.7;                                    // world y of the waist, coat length (hem at ~2.15, knees at 2.7)

const djSpot = new THREE.SpotLight(0xccddff, 80, 40, .5, .6, 1.2);
djSpot.position.set(0, 16, 10); djSpot.target.position.set(0, 4, -.7);
stage.add(djSpot, djSpot.target);

// lasers
const lasers = [];
{
  for (let i = 0; i < 8; i++) {
    const geo = new THREE.CylinderGeometry(.035, .035, 160, 6, 1, true); geo.translate(0, 80, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff3322 : 0x33ddff, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set((i - 3.5) * 2.2, 0.9, 6 + Math.abs(i - 3.5) * .3);
    m.userData.i = i;
    stage.add(m); lasers.push(m);
  }
}
