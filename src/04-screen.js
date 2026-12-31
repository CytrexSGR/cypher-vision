// Cypher Vision · 04-screen (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ---------------------------------------------------------------- Giant screen
const SCREEN = { w: 115.2, h: 64.8, pos: new THREE.Vector3(0, 40, -125) };
const screenUniforms = { ...U, uMode: { value: 0 }, uFlash: { value: 0 },
  uMedia: { value: new THREE.Texture() }, uMediaOn: { value: 0 }, uStyle: { value: 0 }, uShape: { value: 0 }, uMediaAspect: { value: 16 / 9 },
  uWild: { value: 0 }, uMirror: { value: 0 },
  // transitions between two media (a world's director drives them): uTrans 0→1 runs one, 1 = none; kind 0 pixels→fractal→morph,
  // 1 kaleidoscope, 2 glitch; uFrac lays a live Julia fractal over the wall
  uPrev: { value: new THREE.Texture() }, uTrans: { value: 1 }, uTransKind: { value: 0 }, uFrac: { value: 0 }, uFracZoom: { value: 0 }, uFracMix: { value: 0 },
  uTintA: { value: new THREE.Color(0x3388ff) }, uTintB: { value: new THREE.Color(0x3388ff) },   // colours of the old and the new clip: the fractals take theirs
  // wall layers: two dancers further back left and right, a dimmed visual underneath the footage
  uSideL: { value: new THREE.Texture() }, uSideR: { value: new THREE.Texture() }, uSideLA: { value: 16 / 9 }, uSideRA: { value: 16 / 9 },
  uSideLOn: { value: 0 }, uSideROn: { value: 0 }, uSil: { value: 0 }, uUnder: { value: 0 }, uBright: { value: 1 }, uInvert: { value: 0 }, uText: { value: null }, uGame: { value: null }, uFrog: { value: null }, uBeatN: { value: 0 },
  // program changes through a whirl (15-uw-cypher-visual): uPrevMode → uMode while uMorph runs 0 → 1; uLed: strength of the LED grid
  uPrevMode: { value: 0 }, uMorph: { value: 1 }, uLed: { value: 1 }, uKick: { value: 0 },
  // a colour scheme of four colours replaces the scene palette of hue() while uPalOn is 1 (the Cypher visual cut keeps to its schemes)
  uPal: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()] }, uPalOn: { value: 0 },
  // the stems of a track, measured offline (15-uw-cypher-visual): the last keyboard notes (x, y, age s, strength), hats, the synth's
  // pad and brightness, the FX risers, the chord as an offset into the scheme, the mandala's turn that steps on every note
  uNotes: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 99, 0)) }, uHat: { value: 0 }, uPad: { value: 0 }, uHell: { value: 0 },
  uFx: { value: 0 }, uHarm: { value: 0 }, uTurn: { value: 0 }, uStems: { value: 0 },
  // the synth's notes as rising light bubbles (x, age s, strength, seed), the snare, the bass, the picture's own slow drift (angle, zoom)
  uBubbles: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 99, 0, 0)) }, uSnare: { value: 0 }, uBassS: { value: 0 }, uDrift: { value: new THREE.Vector2(0, 1) },
  // Glacial Chase (docs/drehbuch-glacial-chase-visual.md): uFly the distance flown (the kick drives it), uGrow how far the crystal
  // has grown, uSeg the hall's kaleidoscope segments, uUp the tunnel climbing upwards; the layers: shatter on a growl (strength,
  // seed, colour), the siren ribbon (strength, height), snow, the snare roll's pull, the HUD (a canvas the director draws),
  // uNoteShape 0 round lights, 1 ice splinters; uBub 0 switches the bubbles off
  uBeatF: { value: 0 }, uFly: { value: 0 }, uGrow: { value: 0 }, uSeg: { value: 6 }, uUp: { value: 0 },
  uShatter: { value: 0 }, uShatSeed: { value: 0 }, uShatCol: { value: new THREE.Color(0xd90429) }, uSiren: { value: 0 }, uSirenY: { value: .5 },
  uSnow: { value: 0 }, uPull: { value: 0 }, uHud: { value: 0 }, uHudTex: { value: null }, uNoteShape: { value: 0 }, uBub: { value: 1 },
  // picture shape of the Cypher visual cut: uAsp = width / height of the frame the programmes are laid out for (16:9 unless the cut is recorded
  // upright, 15z sets it), uAspZ how far a programme's screen coordinate p is pulled out, uAspY how far its picture is lifted, uAspX how far it
  // is panned to the side (all three only upright)
  uAsp: { value: 16 / 9 }, uAspZ: { value: 1 }, uAspY: { value: 0 }, uAspX: { value: 0 } };
// lettering for the screen show
// words for the lettering visuals: the stage name and the channel name take turns
const wordTex = word => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#fff'; g.font = '900 190px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(word, 512, 138);
  return new THREE.CanvasTexture(c);
};
const WORDS = [wordTex('CYPHER'), wordTex('VISION')];
const TEXT_TEX = screenUniforms.uText.value = WORDS[0];
function setWord(i) {
  const tx = WORDS[i % WORDS.length];
  screenUniforms.uText.value = tx;
  if (typeof booth !== 'undefined' && booth.userData.ledMat) booth.userData.ledMat.uniforms.uText.value = tx;
}
const screen = (() => {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    uniforms: screenUniforms, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `
      uniform float uBeatN, uPrevMode, uMorph, uLed, uKick, uPalOn; uniform vec3 uPal[4];
      uniform vec4 uNotes[8]; uniform float uHat, uPad, uHell, uFx, uHarm, uTurn, uStems;
      uniform vec4 uBubbles[10]; uniform float uSnare, uBassS; uniform vec2 uDrift;
      uniform float uAsp, uAspZ, uAspY, uAspX; uniform float uBeatF, uFly, uGrow, uSeg, uUp, uShatter, uShatSeed, uSiren, uSirenY, uSnow, uPull, uHud, uNoteShape, uBub; uniform vec3 uShatCol; uniform sampler2D uHudTex;
      uniform sampler2D uAudio, uMedia, uText, uGame, uFrog, uSideL, uSideR; uniform float uSideLA, uSideRA, uSideLOn, uSideROn, uSil, uUnder, uBright;
      uniform float uStyle, uShape;
      uniform sampler2D uPrev; uniform float uTrans, uTransKind, uFrac, uFracZoom, uFracMix; uniform vec3 uTintA, uTintB;
      vec3 fracPal(float x){ vec3 T = mix(uTintA, uTintB, smoothstep(0., 1., uFracMix)); return mix(mix(T * .08, T, smoothstep(0., .5, x)), mix(T, vec3(1.), .4), smoothstep(.5, 1., x)); }   // one colour, wandering from the old picture's to the new one's
      vec3 tintPal(float x){ return mix(mix(uTintA * .12, uTintA, smoothstep(0., .45, x)), mix(uTintB, vec3(1.), .25), smoothstep(.45, 1., x)); }   // dark → old clip → new clip
      uniform float uTime, uBass, uMid, uHigh, uBeat, uHue, uMode, uFlash, uMediaOn, uMediaAspect, uWild, uMirror, uInvert;
      varying vec2 vUv;
      #define PI 3.14159265
      float fft(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .25)).r; }
      float wav(float x){ return texture2D(uAudio, vec2(clamp(x,0.,1.), .75)).r; }
      vec3 sideLayer(sampler2D t, float aspect, vec2 uv, vec2 at, out float a){   // a smaller dancer further back
        vec2 m = (uv - at) / .58;
        float sa = (16./9.) / aspect; if (sa > 1.) m.x *= sa; else m.y /= sa;
        m += .5;
        vec3 col = texture2D(t, m).rgb * step(0., m.x) * step(m.x, 1.) * step(0., m.y) * step(m.y, 1.);
        a = smoothstep(.003, .015, max(col.r, max(col.g, col.b)));   // cut-outs sit on exact black (0): dark clothes and hair stay visible
        return col;
      }
      vec3 hue(float t){                                     // blue, green, yellow, red: the scene palette, no purple
        t = fract(t + uHue + uHarm * uPalOn); t = (t < .5 ? t * 2. : 2. - t * 2.) * 3.;   // in a scheme the chord moves the colour
        vec3 a = vec3(.15,.45,1.), b = vec3(.15,1.,.45), c = vec3(1.,.85,.15), d = vec3(1.,.2,.1);
        if (uPalOn > .5) { a = uPal[0]; b = uPal[1]; c = uPal[2]; d = uPal[3]; }
        return t < 1. ? mix(a,b,t) : t < 2. ? mix(b,c,t-1.) : t < 3. ? mix(c,d,t-2.) : mix(d,a,t-3.);
      }

      float flashK(){
        float seed = floor(uBeatN);
        float extra = step(.9, hash(vec2(seed, floor(uTime * 14.)))) * .8;        // random flashes between beats
        return clamp(pow(uBeat, 1.4) + extra, 0., 1.);
      }
      vec3 radial(vec2 p){
        float r = length(p), a = atan(p.y,p.x);
        float idx = abs(a)/PI;
        float seg = floor(idx*72.)/72.;
        float f = fft(seg*.7);
        float inner = .32 + uBass*.12;
        float bar = step(inner, r) * step(r, inner + f*.75) * step(fract(idx*72.), .78);
        vec3 c = hue(seg*.6 + uTime*.03) * bar * (1.2 + f);
        c += hue(.6) * exp(-abs(r-inner)*60.) * (1.+uBeat*2.);
        c += vec3(1.,.9,1.) * smoothstep(inner*.7, 0., r) * (.2 + uBass*.9);
        return c;
      }
      vec3 tunnel(vec2 p){
        float r = length(p) + .001, a = atan(p.y,p.x);
        float z = .45/r + uTime*(.6 + uBass*1.2);
        float ang = a/PI*6. + uTime*.15 + .3/r;
        float chk = abs(step(.5,fract(z)) - step(.5,fract(ang)));
        float lines = exp(-abs(fract(z)-.5)*30.) + exp(-abs(fract(ang)-.5)*25.)*.5;
        vec3 c = hue(z*.05) * (chk*.35 + lines*(1.+uMid*2.));
        c *= smoothstep(0., .5, r) * (1.+uBeat*.8);
        c += hue(.1) * exp(-r*6.) * uBass*2.;
        return c;
      }
      vec3 kaleido(vec2 p){
        float r = length(p), a = atan(p.y,p.x);
        float k = PI/6.; a = mod(a, 2.*k); a = abs(a-k);
        vec2 q = vec2(cos(a),sin(a))*r;
        q *= 2.4 - uBass*.6;
        float n = fbm(q*2. + vec2(uTime*.25, -uTime*.18));
        float m = fbm(q*4. - n*2. + uTime*.1);
        vec3 c = hue(n + m*.5 + uTime*.02) * pow(m, 1.6) * (1.6 + uMid*2.5);
        c += hue(.5) * exp(-abs(r - .4 - uBass*.3)*40.) * uBeat;
        return c;
      }
      vec3 waves(vec2 uv){
        vec3 c = vec3(0.);
        for(int i=0;i<6;i++){
          float fi = float(i);
          float w = (wav(uv.x*.9 + fi*.01) - .5) * (1.6 + fi*.35);
          float y = .5 + w + (fi-2.5)*.05;
          c += hue(fi*.12 + uTime*.04) * exp(-abs(uv.y - y)*(120. - fi*12.)) * (1.2 + uBeat);
        }
        float f = fft(uv.x*.8);
        float bar = step(uv.y, f*.35) * step(fract(uv.x*96.), .7);
        c += hue(uv.x*.5 + .3) * bar * .7;
        return c;
      }
      vec3 julia(vec2 p){
        float zoom = 1.25 - uBass*.25;
        vec2 z = p*zoom;
        // c walks along the edge of the Mandelbrot cardioid: always a detailed Julia set
        float a = uTime*.12 + uMid*.4 + uHarm * 2.;
        vec2 e1 = vec2(cos(a), sin(a)), e2 = vec2(cos(2.*a), sin(2.*a));
        vec2 cc = (.5*e1 - .25*e2) * 1.01;
        float it = 0.;
        for (int i=0;i<80;i++){ z = vec2(z.x*z.x - z.y*z.y, 2.*z.x*z.y) + cc; if (dot(z,z) > 64.) break; it++; }
        float sm = it - log2(log2(max(dot(z,z), 1.0001))) + 4.;
        float f = clamp(sm/80., 0., 1.);
        float edge = pow(f, .45);
        return hue(f*3. + uTime*.05) * edge * (1.2 + uBeat*1.5) * step(it, 79.5) + vec3(.9,.95,1.)*step(79.5, it)*.05;
      }
      vec3 squares(vec2 p){
        float d = max(abs(p.x), abs(p.y)) + .0001;
        float l = log(d)*2.2 - uTime*(.8 + uBass*2.5);
        float band = floor(l);
        float ang = band*.35 + uTime*.3;
        vec2 q = mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*p;
        float dq = max(abs(q.x), abs(q.y));
        float v = fract(log(dq)*2.2 - uTime*(.8 + uBass*2.5));
        float line = exp(-abs(v-.5)*18.);
        return hue(band*.17) * line * (1.2 + uMid*2.) + hue(band*.17+.5)*.08;
      }
      vec3 glitch(vec2 uv){
        vec2 b = floor(uv*vec2(32., 18.));
        float n = hash(b + floor(uTime*(6. + uHigh*14.)));
        float on = step(.62 - fft(n*.6)*.5, n);
        vec3 c = hue(n*.7 + uTime*.1) * on * (.6 + uBass);
        c += vec3(1.) * exp(-abs(fract(uv.y*3. - uTime*2.)-.5)*60.) * .6;
        return c;
      }
      vec3 lettering(vec2 uv){
        vec3 c = vec3(0.);
        for (int i=0;i<5;i++){
          float fi = float(i);
          float s = 1. + fi*(.18 + uBass*.25);
          vec2 q = (uv-.5)*s*vec2(1., 2.4) + .5;
          q.x += (hash(vec2(floor(q.y*12.), floor(uTime*10.)))-.5) * .08 * uHigh;
          float t = texture2D(uText, q).r * step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
          c += hue(fi*.15 + uTime*.1) * t * (1.3 - fi*.22);
        }
        float n = hash(floor(uv * vec2(192., 108.)) + floor(uTime * 24.));
        return c * (.15 + flashK() * 1.8) * step(.3, n) + hue(n) * step(.75, n) * .14;
      }
      // ---- the names hide in pixel noise and flash out on the beat, somewhere else every time
      float hiddenName(vec2 uv){
        float seed = floor(uBeatN);
        vec2 off = vec2(hash(vec2(seed, 1.)) - .5, hash(vec2(seed, 2.)) - .5) * vec2(.5, .6);
        float sc = .45 + hash(vec2(seed, 3.)) * .7;
        float row = floor(uv.y * 40.);
        float slice = (hash(vec2(row, floor(uTime * 20.))) - .5) * .18 * step(.7, hash(vec2(row * 1.7, floor(uTime * 9.))));
        vec2 tq = vec2((uv.x - .5 - off.x + slice) / (.84 * sc) + .5, (uv.y - .5 - off.y) / (.37 * sc) + .5);
        if (hash(vec2(seed, 4.)) > .8) tq.x = 1. - tq.x;                            // now and then mirrored
        float inside = step(0., tq.x) * step(tq.x, 1.) * step(0., tq.y) * step(tq.y, 1.);
        return texture2D(uText, tq).r * inside;
      }
      vec3 nameNoise(vec2 uv){
        vec2 cells = vec2(192., 108.), id = floor(uv * cells);
        float n = hash(id + floor(uTime * 24.));
        vec3 noise = hue(hash(id * .37 + floor(uTime * 6.))) * step(.58, n) * (.18 + uMid * .6);
        float m = hiddenName(uv), fl = flashK();
        float pix = step(.3, n);                                                  // even the letters are made of noise
        vec3 letter = mix(hue(uTime * .1), vec3(1.), .6) * pix * (.25 + fl * 2.2);
        return mix(noise, letter, m * (.12 + fl * .88));
      }
      // the name, filled with the spectrum from below
      vec3 nameSpectrum(vec2 uv){
        vec2 tq = vec2((uv.x - .08) / .84, (uv.y - .5) / .37 + .5);
        float inside = step(0., tq.x) * step(tq.x, 1.) * step(0., tq.y) * step(tq.y, 1.);
        float m = texture2D(uText, tq).r * inside;
        float col = floor(uv.x * 72.) / 72.;
        float f = fft(abs(col - .5) * 1.3);
        float lit = step(tq.y, f * 1.25 + .05);
        float edge = (texture2D(uText, tq + vec2(.004, 0.)).r + texture2D(uText, tq - vec2(.004, 0.)).r) * .5 * inside;
        vec3 c = hue(col * .8 + uTime * .03) * m * (.18 + lit * 1.4);
        c += vec3(.6,.9,1.) * abs(edge - m) * 1.5;
        vec2 gr = abs(fract(uv * vec2(48., 27.)) - .5);
        c += vec3(.05,.15,.3) * exp(-min(gr.x, gr.y) * 40.) * (.4 + uBass);
        return c * (1. + uBeat * .4);
      }
      // the name on the walls of a tunnel, flying towards you
      vec3 nameTunnel(vec2 p){
        float r = length(p) + .001, a = atan(p.y, p.x);
        float v = .35 / r + uTime * (.35 + uBass * .9);
        vec2 tq = vec2(fract((a / 6.2831 + .5) * 3. + uTime * .03), fract(v) * 1.6 - .3);
        float m = texture2D(uText, tq).r * step(0., tq.y) * step(tq.y, 1.);
        float fl = flashK(), n = hash(floor(p * 90.) + floor(uTime * 20.));
        vec3 c = hue(floor(v) * .17) * m * (.15 + fl * 2.) * step(.3, n) * smoothstep(.05, .45, r);
        c += hue(n) * step(.8, n) * .15;
        c += hue(.55) * exp(-abs(fract(v) - .5) * 30.) * .15 * smoothstep(.05, .5, r);
        return c * (1. + uBeat * .6);
      }
      // code rain with the name standing in the middle
      vec3 codeRain(vec2 uv){
        vec2 cells = vec2(96., 54.), id = floor(uv * cells), f = fract(uv * cells);
        float sp = 4. + hash(vec2(id.x, 3.)) * 10.;
        float headY = fract(-uTime * sp / cells.y + hash(vec2(id.x, 7.)));
        float dy = fract(uv.y - headY);
        float trail = exp(-dy * 9.) * step(dy, .6);
        float glyph = step(.45, hash(id + floor(uTime * 8. + id.x)));
        vec2 px = floor(f * vec2(3., 5.));
        float bit = step(.35, hash(px + id * 3.1 + floor(uTime * 4.)));
        vec3 c = vec3(.2, 1., .55) * trail * glyph * bit * (.6 + uMid);
        c += vec3(.8, 1., .9) * exp(-dy * 120.) * glyph * bit;
        vec2 tq = vec2((uv.x - .15) / .7, (uv.y - .5) / .31 + .5);
        float inside = step(0., tq.x) * step(tq.x, 1.) * step(0., tq.y) * step(tq.y, 1.);
        float m = max(texture2D(uText, tq).r * inside * .25, hiddenName(uv));
        float scan = step(fract(uv.y * 54. + uTime * 2.), .7), fl = flashK();
        c = mix(c * .4, vec3(.75, 1., .85) * (1.2 + fl), m * scan * (.1 + fl * .9));
        return c;
      }
      // ---- four programs for the Cypher visual cut of Underwater Groove
      // the light of the surface seen from below: a caustic net that breathes with the bass, shafts, motes drifting up
      vec3 kaustik(vec2 uv, vec2 p){
        vec2 q = p * 2.2 + vec2(0., uTime * .05);
        float c1 = 0.;
        for (int i = 0; i < 3; i++) {
          float fi = float(i);
          vec2 w = q * (1.3 + fi * .7) + vec2(uTime * (.13 + fi * .05), -uTime * (.09 + fi * .03));
          float n = abs(noise(w) - noise(w * 1.7 + 3.1 + uTime * .1)) ;
          c1 += pow(1. - smoothstep(0., .09 + uBass * .03, n), 3.) * (.55 - fi * .12);
        }
        float shafts = 0.;
        for (int i = 0; i < 5; i++) { float fi = float(i), x = fract(fi * .37 + sin(uTime * .05 + fi) * .1);
          shafts += exp(-abs(uv.x + (1. - uv.y) * (.25 - fi * .1) - x) * 18.) * .12; }
        vec2 g = uv * vec2(64., 36.) + vec2(0., -uTime * 1.5); vec2 id = floor(g);
        float mote = step(.93, hash(id)) * exp(-length(fract(g) - .5) * 9.) * (.5 + .5 * sin(uTime * 3. + hash(id + 2.) * 40.));
        vec3 deep = vec3(.0, .03, .07), top = vec3(.02, .22, .32);
        vec3 c = mix(deep, top, smoothstep(0., 1., uv.y));
        vec3 lit = mix(uTintA, vec3(.7, 1., 1.), .45);
        c += lit * c1 * (.45 + .55 * uv.y) * (1. + uKick * .8 + uPad * .9 * uStems) + lit * shafts * smoothstep(0., 1., uv.y) + vec3(.6, 1., 1.) * mote * .8;
        return c;
      }
      // bioluminescent plankton on black: three layers of motes carried by a flow field; on the kick they flare and are thrown
      // outward from the centre, a ring of light runs out with them
      vec3 leuchten(vec2 uv, vec2 p){
        vec3 c = vec3(0.);
        float r = length(p);
        for (int L = 0; L < 3; L++) {
          float fl = float(L), sc = 18. + fl * 14.;
          vec2 fq = p * sc * .1;
          vec2 flow = vec2(noise(fq * .6 + uTime * .07 + fl), noise(fq * .6 - uTime * .06 + 7. + fl)) - .5;
          vec2 q = p * sc + flow * 6. + normalize(p + 1e-4) * uKick * (1.5 + fl) - vec2(0., uTime * (.4 + fl * .3));
          vec2 id = floor(q), f = fract(q) - .5;
          float h = hash(id + fl * 17.);
          vec2 o = (vec2(hash(id + 3.3), hash(id + 7.1)) - .5) * .6;
          float d = length(f - o);
          float tw = .55 + .45 * sin(uTime * (1. + h * 2.) + h * 60.);
          float on = step(.55 - uMid * .2, h);
          vec3 col = mix(vec3(.1, .9, 1.), mix(uTintA, vec3(.3, 1., .6), h), .5 + .5 * sin(h * 20.));
          c += col * on * exp(-d * (14. + fl * 6.)) * tw * (.7 + uKick * 1.6 + mix(uHigh, uHat * 1.6, uStems) * .8) / (1. + fl * .6);
        }
        c += mix(uTintA, vec3(.4, 1., 1.), .5) * exp(-abs(r - (1. - uKick) * 1.6) * 14.) * uKick * .35;
        c += vec3(.0, .02, .05) * (1. - r * .4);
        return c;
      }
      // a sonar over the sea floor: the beam sweeps, lights the contours of a noise terrain it passes and lets them fade;
      // each kick sends a ring out; the spectrum on the rim
      vec3 sonar(vec2 uv, vec2 p){
        float r = length(p), a = atan(p.y, p.x);
        float sweep = mod(a - uTime * 1.1, 2. * PI) / (2. * PI);
        float trail = pow(1. - sweep, 6.);
        float h = fbm(p * 1.6 + vec2(0., uTime * .02));
        float cont = exp(-abs(fract(h * 9.) - .5) * 22.);
        float grid = exp(-abs(fract(r * 6.) - .5) * 40.) * .25 + exp(-abs(fract(a / (2. * PI) * 24.) - .5) * 40.) * .12;
        vec3 col = mix(uTintA, vec3(.3, 1., .7), .5);
        vec3 c = vec3(.0, .015, .03) + col * (cont * (.15 + trail * 1.1) + grid * (.3 + trail));
        c += vec3(.7, 1., .9) * exp(-sweep * 120.) * smoothstep(1.9, .2, r) * .6;
        float ring = exp(-abs(r - (1. - uKick) * 2.) * 18.) * uKick;
        c += col * ring * 1.1;
        float f = fft(abs(a) / PI * .7);
        c += col * step(1.55, r) * step(r, 1.55 + f * .35) * step(fract(a / PI * 48.), .6) * .9;
        float blip = step(.985, hash(floor(p * 9.) + floor(uTime * .5))) * trail;
        c += vec3(1., .5, .3) * blip * exp(-length(fract(p * 9.) - .5) * 8.) * 2.;
        return c * smoothstep(2.15, 1.9, r);
      }
      // the coral mandala: a Julia set seen through an eight-fold mirror, coloured by an orbit trap (distance to a ring and a
      // line), which gives branches like a soft coral; it breathes on the bass and turns slowly
      vec3 mandala(vec2 p){
        float r = length(p), a = atan(p.y, p.x) + uTime * .06 + uTurn, N = 8.;
        a = abs(mod(a, 2. * PI / N) - PI / N);
        vec2 z = vec2(cos(a), sin(a)) * r * (1.15 - uBass * .2 - uKick * .08);
        float ang = uTime * .07 + uHarm * 2.5;                         // the chord gives the coral another shape
        vec2 cc = vec2(-.79 + .05 * sin(ang), .15 + .06 * cos(ang * 1.3));
        float trap = 1e3, line = 1e3, it = 0.;
        for (int i = 0; i < 48; i++) {
          z = vec2(z.x * z.x - z.y * z.y, 2. * z.x * z.y) + cc;
          trap = min(trap, abs(length(z) - .5)); line = min(line, abs(z.y));
          if (dot(z, z) > 16.) break; it++;
        }
        float t1 = exp(-trap * 9.), t2 = exp(-line * 14.);
        vec3 coral = uPalOn > .5 ? mix(uPal[3], uPal[2], t2) : mix(vec3(1., .3, .45), vec3(1., .65, .3), t2);   // in a scheme: its accent colours
        float inside = step(47.5, it);                                  // inside the set: dark, only the rim glows
        vec3 c = mix(uTintA * .2, coral, t1) * (t1 * .55 + t2 * .25) * (.7 + uMid * .6 + uKick * .45) * (1. - inside * .85);
        c += mix(uTintA, vec3(.5, 1., 1.), .5) * pow(it / 48., 3.) * .3 * (1. - inside);
        return c * smoothstep(2.2, .6, r);
      }
      // ---- five programs for Glacial Chase: ice, but digital (glass-clear facets with neon edges)
      float segD(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h); }
      float flake(vec2 q, float L){                                    // a six-armed star, distance to its lines
        float r = length(q), a = mod(atan(q.y, q.x), PI / 3.); a = abs(a - PI / 6.); q = vec2(cos(a), sin(a)) * r;
        float d = segD(q, vec2(0.), vec2(L, 0.));
        for (int i = 1; i < 4; i++) { float x = float(i) / 4. * L; d = min(d, segD(q, vec2(x, 0.), vec2(x, 0.) + vec2(.5, .866) * L * (.4 - float(i) * .08))); }
        return d;
      }
      // 21 the ice crystal, reworked: frost in the background, a drift of small crystals in three depths turning in the flight,
      // the big one with filled plates, its arms grow with uGrow, notes push spikes, every kick sends a hexagon ring out
      vec3 kristall(vec2 p){
        vec3 c = uPal[0] * (.3 + fbm(p * 2. + uTime * .03) * .4) + uPal[1] * pow(fbm(p * 6. - uTime * .02), 3.) * .25;
        for (int k = 0; k < 3; k++) {                                     // the drift of small crystals
          float fk = float(k), sc = 4. + fk * 3.;
          vec2 g = p * sc + vec2(uFly * (.3 + fk * .3), uTime * (.05 + fk * .04)); vec2 id = floor(g), lq = fract(g) - .5;
          float hh = hash(id + fk * 11.); if (hh < .86) continue;
          lq += (vec2(hash(id + 3.), hash(id + 7.)) - .5) * .5;
          float an = uTime * (hh - .5) * 2. + hh * 6.; lq = mat2(cos(an), -sin(an), sin(an), cos(an)) * lq;
          c += mix(uPal[1], uPal[2], hh) * exp(-flake(lq, .28) * (90. - fk * 20.)) * (.25 + fk * .1) * (1. + uHat * .8);
        }
        float r = length(p), a = atan(p.y, p.x) + uTime * .03 + uTurn * .3;
        a = mod(a, PI / 3.); a = abs(a - PI / 6.);
        vec2 q = vec2(cos(a), sin(a)) * r * (1.25 - uBass * .1 - uKick * .05);
        float L = .25 + uGrow * .75, d = segD(q, vec2(0.), vec2(L, 0.));
        float plate = 1e3;
        for (int i = 1; i < 7; i++) {
          float fi = float(i), x = fi / 7. * L, len = (.32 - fi * .035) * L * (.6 + .4 * sin(fi * 1.7 + uHarm * 3.));
          float dd = segD(q, vec2(x, 0.), vec2(x, 0.) + vec2(.5, .866) * len); d = min(d, dd);
          plate = min(plate, max(abs(q.y) - .02 * (1. - fi / 7.), abs(q.x - x) - .03));
        }
        float spike = 0.;
        for (int i = 0; i < 8; i++) { vec4 n = uNotes[i]; if (n.z > 1.5) continue;
          float ang = n.y * PI / 6.; vec2 tip = vec2(cos(ang), sin(ang)) * (L * .55 + (.05 + L * .1) * n.w * exp(-n.z * 3.));
          spike += exp(-segD(q, vec2(cos(ang), sin(ang)) * L * .5, tip) * 220.) * exp(-n.z * 3.) * n.w; }
        float hexR = max(abs(q.x) * .866 + abs(q.y) * .5, abs(q.y));
        float ringK = exp(-abs(hexR - uBeatF * 1.6) * 25.) * uKick * (1. - uBeatF);   // the kick's hexagon ring
        vec3 ice = mix(uPal[1], uPal[2], .4) * smoothstep(.02, 0., plate) * (.25 + fbm(q * 20.) * .4);
        c = mix(c, ice + c * .3, smoothstep(.02, 0., plate));
        c += uPal[1] * exp(-d * 50.) * 1.1 + mix(uPal[2], vec3(1.), .5) * exp(-d * 260.) * (1. + uKick * .5);
        c += uPal[3] * exp(-abs(hexR - .12 * (1. + uKick * .3)) * 120.) * .8 + mix(uPal[2], vec3(1.), .3) * ringK;
        c += mix(uPal[2], vec3(1.), .6) * spike * .8;
        return c;
      }
      // 22 the ice tunnel, reworked for detail: frosted facets with cracks, the spectrum on the edges, a ring of light rushes at
      // you on every kick, data streaks along the seams, a core that breathes with the bass; uUp turns it upwards
      vec3 eistunnel(vec2 p){
        p *= 1. + uPull * .4;
        float a = atan(p.y, p.x), r = length(p) + 1e-3, N = 8.;
        float sec = floor((a + PI) / (2. * PI / N)), am = mod(a + PI, 2. * PI / N) - PI / N;
        float rp = r * cos(am) / cos(PI / N);
        rp *= 1. + .06 * sin(a * 3. + uFly * 2.) * uBassS;
        float z = .6 / rp + uFly;
        vec2 cell = vec2(sec, floor(z * 2.)); float h = hash(cell), f = fract(z * 2.);
        vec2 lp = vec2(am / (PI / N), f * 2. - 1.);                           // where we are on the facet
        float frost = fbm(lp * 3. + cell * 7.31), crackL = exp(-abs(fbm(lp * 2.5 + cell * 3.1 + 9.) - .5) * 60.);
        float fog = smoothstep(.02, .45, rp);
        vec3 face = mix(uPal[0], uPal[1], .25 + frost * .5) * (.35 + .5 * pow(h, 2.)) * (1. + uKick * .6);
        face += mix(uPal[1], uPal[2], .5) * crackL * .35;
        float sp = fft(sec / N * .6 + .05);                                   // each seam carries a band of the spectrum
        float seam = exp(-abs(am) * r * 260.) * (.2 + sp * 1.2), rib = exp(-min(f, 1. - f) * 40.) * .6;
        float wave = exp(-abs(fract(z * .25 + uBeatF) - .5) * 14.) * uKick * 1.5;   // the kick's ring
        vec3 c = face + mix(uPal[2], vec3(1.), .3) * (seam + rib * (.5 + wave)) + uPal[2] * wave * .5;
        c += uPal[2] * step(.95, h) * (1. - f) * .45;
        float data = step(.9, hash(vec2(sec, floor(z * 8. + h * 5.)))) * exp(-abs(am) * 150. * rp) * step(.5, fract(z * 8.));
        c += vec3(.8, 1., 1.) * data * (.4 + uHat);
        c *= fog;
        c += mix(uPal[1], vec3(1.), .4) * exp(-r * (9. - uBassS * 4.)) * (.4 + uBass * .8);
        float streak = step(.98, hash(vec2(floor(a * 40.), floor(z * 3. + h)))) * exp(-fract(z * 3.) * 6.);
        return c + vec3(.9, 1., 1.) * streak * (.3 + uHat * 1.2) * fog;
      }
      vec3 sky(vec2 uv, float hor){
        vec3 c = mix(uPal[0] * .35, uPal[0] * .05, smoothstep(hor, 1., uv.y));
        vec2 mp = (uv - vec2(.5, hor + .17)) * vec2(16. / 9., 1.); float md = length(mp);
        float stripes = step(.35, fract((uv.y - hor) * 60. - uTime * .3)) + step(hor + .2, uv.y);
        c += mix(uPal[3], uPal[1], smoothstep(-.12, .12, mp.y)) * smoothstep(.15, .145, md) * stripes * (.55 + uKick * .3);
        c += uPal[1] * exp(-md * 6.) * .25;
        for (int i = 0; i < 2; i++) { float fi = float(i), y0 = hor + .3 + fi * .08 + .05 * sin(uv.x * 3. + uTime * .2 + fi * 2.);
          c += mix(uPal[1], uPal[2], fi) * smoothstep(-.005, .02, uv.y - y0) * exp(-max(uv.y - y0, 0.) * 9.) * (.5 + .5 * noise(vec2(uv.x * 50. + fi * 9., uTime * .5))) * (.12 + uPad * .35); }
        c += vec3(.8, .9, 1.) * step(.996, hash(floor(uv * vec2(400., 225.)))) * (.4 + uHat * .8);
        return c;
      }
      vec3 ranges(vec2 uv, float hor, inout float top){
        vec3 c = vec3(0.); top = hor;
        for (int i = 0; i < 3; i++) {
          float fi = float(i), sp = uFly * (.08 + fi * .12);
          float xx = uv.x + sp + fi * .37;
          float base = (.16 - fi * .04) * (abs(fbm(vec2(xx * (1.5 + fi), fi * 3.)) * 2. - .55));
          float spec = fft(fract(xx * .5) * .6) * (.06 + fi * .02) * (.4 + uBassS);   // the crest dances with the spectrum
          float hgt = hor + .015 + max(0., base) + spec;
          float inside = step(uv.y, hgt) * step(hor, uv.y);
          float cont = exp(-abs(fract((hgt - uv.y) * (40. - fi * 8.) - uFly * .5) - .5) * 30.) * inside;   // wire contours
          vec3 rc = uPal[0] * (.25 + fi * .15) + mix(uPal[1], uPal[2], fi * .5) * cont * (.25 + uKick * .4);
          c = mix(c, rc, inside);
          c += mix(uPal[1], vec3(1.), .3 + fi * .2) * exp(-abs(uv.y - hgt) * (480. - fi * 80.)) * (.22 + fi * .12 + uKick * .3) * step(hor - .005, uv.y);
          if (inside > .5) top = max(top, hgt);
        }
        return c;
      }
      // 23 the aurora, reworked: five curtains whose brightness along x is the spectrum, a range of ice with wire contours, a
      // still lake that mirrors everything, shooting stars on the snare, falling snow in front
      vec3 auroraSky(vec2 uv){
        vec3 c = mix(uPal[0] * .3, uPal[0] * .05, uv.y);
        for (int i = 0; i < 5; i++) {
          float fi = float(i);
          float y0 = .5 + fi * .06 + .07 * sin(uv.x * (2. + fi * .7) + uTime * (.12 + fi * .04) + uHarm * 2.) + .05 * fbm(vec2(uv.x * 3. + fi * 7., uTime * .1));
          float d = uv.y - y0;
          float curtain = smoothstep(-.008, .02, d) * exp(-max(d, 0.) * (3. + fi * 1.5) / (.5 + uPad));
          float rays = .45 + .55 * noise(vec2(uv.x * (50. + fi * 10.) + fi * 13., uTime * .5 + fi));
          float sp = .4 + fft(fract(uv.x * .7 + fi * .13) * .5) * 1.3;
          c += mix(uPal[1 + i % 3], vec3(1.), .1) * curtain * rays * sp * (.18 + uPad * .6) / (1. + fi * .35);
        }
        c += vec3(.8, .9, 1.) * step(.995, hash(floor(uv * vec2(400., 225.)))) * smoothstep(.45, .9, uv.y) * (.5 + uHat * .6);
        // a shooting star on the snare
        vec2 sd = uv - vec2(fract(uBeatN * .37) * .8 + .1 - uBeatF * .25, .85 - uBeatF * .12);
        c += vec3(.9, 1., 1.) * exp(-abs(sd.y + sd.x * .45) * 400.) * smoothstep(.0, -.12, sd.x) * smoothstep(-.2, -.12, sd.x) * uSnare * 2.;
        return c;
      }
      vec3 polarlicht(vec2 uv, vec2 p){
        float hor = .36, top;
        vec2 suv = uv.y > hor ? uv : vec2(uv.x + sin(uv.y * 160. + uTime * 2.) * .002 * (1. + uBassS * 3.), 2. * hor - uv.y);
        vec3 c = auroraSky(suv);
        vec3 rg = ranges(suv, hor, top); c = mix(c, rg * .8, step(1e-3, length(rg)));
        if (uv.y < hor) c *= .45 * (.8 + .2 * noise(vec2(uv.x * 90., uv.y * 500.)));
        vec2 g = uv * vec2(50., 28.) + vec2(sin(uTime * .3) * 2., uTime * 2.5); vec2 id = floor(g);
        c += vec3(.85, .95, 1.) * step(.93, hash(id)) * exp(-length(fract(g) - .5) * 9.) * .5;
        return c;
      }
      // 24 the glacier flight, reworked (the first version was too thin and its wave lines stiff): a neon
      // grid on the ice that races by with the flight, a wave of light runs out over it on every kick; three ranges of ice in
      // parallax whose crests are the track's spectrum, wire contour lines inside them; a striped moon, aurora, stars; the floor mirrors it
      vec3 gletscher(vec2 uv, vec2 p){
        float hor = .52 + uKick * .006;
        float top; vec3 rg = ranges(uv, hor, top);
        vec3 c = sky(uv, hor);
        if (uv.y > hor) { c = mix(c, rg, step(1e-3, length(rg))); return c + rg * .15; }
        float z = .2 / (hor - uv.y + 1e-3), x = (uv.x - .5) * z * 2.;
        vec2 g = vec2(x, z + uFly * 1.6);
        vec2 gl = abs(fract(g) - .5), gl2 = abs(fract(g * 4.) - .5);
        float line = exp(-min(gl.x, gl.y) * 30. / (1. + z * .15)), fine = exp(-min(gl2.x, gl2.y) * 40. / (1. + z * .1)) * .25;
        float fade = exp(-z * .06), near = smoothstep(.4, 1.5, z);
        // the kick's wave: a ring of light that runs from under the camera to the horizon over one beat
        float ring = exp(-abs(z - (.5 + pow(uBeatF, .7) * 14.)) * 1.5) * uKick * 2.;
        // the arpeggio lights single cells
        vec2 cid = floor(g); float lit = 0.;
        for (int i = 0; i < 8; i++) { vec4 n = uNotes[i]; if (n.z > 1.) continue; lit += step(.975, hash(cid + floor(n.x * 37.) + n.y * 3.)) * exp(-n.z * 3.) * n.w; }
        vec3 c2 = uPal[0] * (.18 + fbm(g * .7) * .25);
        c2 += mix(uPal[1], uPal[2], .3) * (line * (.8 + ring + uKick * .4) + fine) * fade;
        c2 += mix(uPal[2], vec3(1.), .4) * min(lit, 1.) * near * fade * (line * 1.6 + .08);
        c2 += uPal[3] * ring * line * .6 * fade;
        // the floor mirrors sky and ranges, rippled
        vec2 ruv = vec2(uv.x + sin(z * 3. - uFly * 4.) * .004 * (1. + uBassS * 2.), 2. * hor - uv.y);
        float t2; vec3 refl = sky(ruv, hor); vec3 rr = ranges(ruv, hor, t2); refl = mix(refl, rr, step(1e-3, length(rr)));
        c2 += refl * .28 * smoothstep(0., .25, hor - uv.y + .02) * (1. - smoothstep(.1, .5, hor - uv.y));
        return c2;
      }
      // 25 the crystal hall: prisms folded into uSeg segments (a kaleidoscope), edges dispersed into colours, pillars pulse on the kick
      float prism(vec2 p){
        float d = 1e3;
        for (int i = 0; i < 6; i++) {
          p = abs(p) - vec2(.32, .18) * (1. + uKick * .06);
          float a = .55 + uHarm * .4 + sin(uTime * .1) * .1; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
          d = min(d, abs(p.x) + abs(p.y) * .02);
        }
        return d;
      }
      vec3 halle(vec2 p){
        float r = length(p), a = atan(p.y, p.x) + uTime * .05, N = max(3., uSeg);
        a = abs(mod(a, 2. * PI / N) - PI / N);
        vec2 q = vec2(cos(a), sin(a)) * r * 1.4;
        vec3 c = vec3(exp(-prism(q * 1.00) * 70.), exp(-prism(q * 1.012) * 70.), exp(-prism(q * 1.024) * 70.));   // dispersion
        c = c.r * uPal[1] + c.g * mix(uPal[2], vec3(1.), .4) + c.b * uPal[3];
        c += uPal[0] * (.25 + fbm(q * 2. + uTime * .05) * .5) + uPal[1] * exp(-r * 3.) * (.25 + uPad * .6);
        vec2 g = q * 5. + vec2(0., uFly); vec2 id = floor(g), lq = fract(g) - .5;   // shards floating in the hall
        float sh = step(.8, hash(id)) * exp(-(abs(lq.x) * 3. + abs(lq.y)) * 9.);
        c += mix(uPal[2], uPal[3], hash(id + 1.)) * sh * (.4 + uHat);
        float fl = exp(-abs(fract(r * 2. - uBeatF) - .5) * 20.) * uKick;            // the kick runs out through the hall
        return c * (.55 + uKick * .35) + uPal[1] * fl * .4;
      }
      vec3 renderM(vec2 uv, float mode){
        vec2 p = ((uv - .5) * vec2(uAsp, 1.) * uAspZ + vec2(uAspX, -uAspY)) * 2.;
        if (mode > 20.5) return mode < 21.5 ? kristall(p) : mode < 22.5 ? (uUp > .5 ? eistunnel(vec2(p.x, p.y + .9) * vec2(1., .55)) : eistunnel(p)) : mode < 23.5 ? polarlicht(uv, p) : mode < 24.5 ? gletscher(uv, p) : halle(p);
        if (mode > 16.5) return mode < 17.5 ? kaustik(uv, p) : mode < 18.5 ? leuchten(uv, p) : mode < 19.5 ? sonar(uv, p) : mandala(p);
        float uMode = mode;
        if (uMode < .5) return radial(p);
        if (uMode < 1.5) return tunnel(p);
        if (uMode < 2.5) return kaleido(p);
        if (uMode < 3.5) return waves(uv);
        if (uMode < 4.5) return julia(p);
        if (uMode < 5.5) return squares(p);
        if (uMode < 6.5) return glitch(uv);
        if (uMode < 7.5) return lettering(uv);
        if (uMode > 15.5) return texture2D(uGame, uv).rgb * 1.1;          // twist contest
        if (uMode > 14.5) return nameSpectrum(uv);
        if (uMode > 13.5) return codeRain(uv);
        if (uMode > 12.5) return nameTunnel(p);
        if (uMode > 11.5) return nameNoise(uv);
        return texture2D(uGame, uv).rgb * (uMode < 8.5 ? 1.6 : 1.25);   // the arcade games: 8 asteroids, 9 hopper, 10 armada, 11 crawler
      }
      // a change of program: the old one is wound into a whirl, the new one unwinds out of it (uMorph 0 → 1)
      // what the stems add to every program: the keyboard's notes as lights drawn like a score (time in the bar to the right, the
      // tone upwards), a ring runs out of each; the hats as fine glitter; the synth's pad lets the picture breathe
      vec3 stems(vec2 uv, vec3 c){
        vec2 a = vec2(uAsp, 1.);
        vec3 nl = vec3(0.);
        for (int i = 0; i < 8; i++) {
          vec4 n = uNotes[i]; if (n.z > 3.) continue;
          vec2 dv = (uv - n.xy) * a; float d = mix(length(dv), abs(dv.x) * 2.2 + abs(dv.y) * .45, uNoteShape), e = exp(-n.z * 2.2) * n.w;   // round, or an ice splinter
          nl += mix(uPal[2], vec3(1.), .35) * (exp(-d * 38.) * 1.2 + exp(-d * 9.) * .25) * e;
          nl += uPal[1] * exp(-abs(d - n.z * .35) * 60.) * e * .5 * smoothstep(1.4, 0., n.z);
        }
        vec2 g = uv * vec2(160., 90.) * vec2(uAsp / (16. / 9.), 1.); vec2 id = floor(g);
        float sp = step(.985, hash(id + floor(uTime * 9.))) * exp(-length(fract(g) - .5) * 7.);
        // the synth: a bubble of light rises from the floor for every note, wobbling, and fades as it climbs
        for (int i = 0; i < 10; i++) {
          vec4 bb = uBubbles[i]; if (bb.y > 4. || uBub < .5) continue;
          vec2 bp = vec2(bb.x + sin(bb.y * 3. + bb.w * 6.) * .015, -.05 + bb.y * .3);
          float d = length((uv - bp) * a), rr = .012 + bb.z * .012;
          float ring = exp(-abs(d - rr) * 260.) + exp(-d * 70.) * .25;
          nl += mix(uPal[1], vec3(.85, 1., 1.), .5) * ring * bb.z * smoothstep(4., 1., bb.y) * smoothstep(0., .15, bb.y);
        }
        // the snare: a soft band of light runs across, a little higher each time
        float sy = fract(uBeatN * .37);
        nl += uPal[2] * exp(-abs(uv.y - sy) * 14.) * uSnare * .22;
        // the siren (Glacial Chase, the climax): a ribbon of light that winds through the picture, its height from the lead's pitch
        if (uSiren > .01) {
          float yy = uSirenY + .06 * sin(uv.x * 7. - uTime * 2.3) + .03 * sin(uv.x * 17. + uTime * 3.1);
          float dd = abs(uv.y - yy);
          nl += (mix(vec3(.97, .15, .52), vec3(1.), exp(-dd * 300.)) * exp(-dd * 70.) + vec3(.97, .15, .52) * exp(-dd * 12.) * .25) * uSiren;
        }
        // snow: flakes streaming out of the middle, as when flying into a storm
        if (uSnow > .01) {
          vec2 pp = (uv - .5) * a; float ra = length(pp), an = atan(pp.y, pp.x);
          vec2 sg = vec2(an * 30. / PI, log(ra + .02) * 6. - uFly * 3.); vec2 sid = floor(sg);
          float fl = step(.9, hash(sid)) * exp(-length(fract(sg) - .5) * 8.) * smoothstep(.05, .4, ra);
          nl += vec3(.85, .95, 1.) * fl * uSnow;
        }
        if (uHud > .01) nl += texture2D(uHudTex, uv).rgb * uHud;
        c *= .82 + uPad * .35;
        return c + nl + mix(uPal[3], vec3(1.), .5) * sp * uHat * .6;
      }
      vec3 renderOne(vec2 uv){
        if (uMorph > .999) return renderM(uv, uMode);
        float w = sin(PI * uMorph);
        vec2 d = uv - .5; d.x *= uAsp;
        float r = length(d), an = w * 5. * exp(-r * 2.2) * (uMorph < .5 ? 1. : -1.);
        d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d * (1. - w * .35); d.x /= uAsp;
        vec2 q = d + .5;
        float k = smoothstep(.35, .65, uMorph);
        vec3 c = k < .999 ? renderM(q, uPrevMode) * (1. - k) : vec3(0.);
        if (k > .001) c += renderM(q, uMode) * k;
        return c * (1. + w * .15);
      }
      vec3 render(vec2 uv){
        if (uStems > .5) {
          vec2 q = (uv - .5) * vec2(uAsp, 1.);
          q = mat2(cos(uDrift.x), -sin(uDrift.x), sin(uDrift.x), cos(uDrift.x)) * q / uDrift.y * (1. - uFx * .05);   // the slow drift; a riser pulls in
          q += vec2(sin(q.y * 7. + uTime * 1.3), cos(q.x * 6. - uTime * 1.1)) * .008 * uBassS;                  // the bass bends it like water
          uv = q / vec2(uAsp, 1.) + .5;
        }
        // a growl shatters the picture into Voronoi shards that slide apart and freeze back (Glacial Chase)
        float crack = 0.;
        if (uShatter > .01) {
          vec2 g = uv * vec2(9., 5.) * vec2(uAsp / (16. / 9.), 1.) + uShatSeed * 7.; vec2 gi = floor(g), gf = fract(g); float m1 = 9., m2 = 9.; vec2 best = vec2(0.);
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 o = vec2(float(i), float(j)), pt = vec2(hash(gi + o + uShatSeed), hash(gi + o + 3.1 + uShatSeed));
            float d = length(o + pt - gf); if (d < m1) { m2 = m1; m1 = d; best = gi + o; } else if (d < m2) m2 = d;
          }
          uv += (vec2(hash(best + 1.7), hash(best + 5.3)) - .5) * .05 * uShatter;
          crack = exp(-(m2 - m1) * 30.) * uShatter;
        }
        vec3 c0 = renderOne(uv) + uShatCol * crack * .75;
        return uStems > .5 ? stems(uv, c0) : c0;
      }
      void main(){
        vec2 uv = vUv;
        vec3 c;
        if (uWild > .01) {
          uv = (uv - .5) * (1. - uBeat*.12*uWild) + .5;                 // zoom punch
          if (uMirror > .5) uv.x = .5 - abs(uv.x - .5);
          if (uMirror > 1.5) uv.y = .5 - abs(uv.y - .5);
          float row = floor(uv.y*28.);
          float gl = step(.8, hash(vec2(row, floor(uTime*12.)))) * uWild * (.3 + uHigh);
          uv.x += (hash(vec2(row, floor(uTime*20.))) - .5) * .25 * gl;  // block glitch
          float s = (.006 + uBeat*.03) * uWild;                          // colour split
          c = vec3(render(uv + vec2(s, 0.)).r, render(uv).g, render(uv - vec2(s, 0.)).b);
        } else c = render(uv);
        if (uMediaOn > .001) {
          // cover-fit the image/video onto 16:9, breathe with the bass, split colours on the beat
          vec2 m = uv - .5;
          float sa = (16./9.) / uMediaAspect;
          if (sa > 1.) m.x *= sa; else m.y /= sa;                       // contain: show the whole picture
          m *= 1. - uBass*.05 - uBeat*.03;
          m += .5;
          vec2 sh = vec2(.004 + uBeat*.012, 0.);
          vec3 mc;
          if (uTrans < .999) {
            // the old picture falls apart into pixels, the pixels are pulled through a Julia set, the new picture comes out of it
            float w = sin(PI * uTrans);
            // kind 0: pixels grow (first quarter), the pixels fall into a Julia set (middle), the new picture
            // un-pixelates out of it (last quarter); kind 1 and 2 pixelate lightly over the whole blend
            float pix = uTransKind < .5 ? pow(abs(sin(2. * PI * uTrans)), .8) : w * .5;
            float cells = mix(420., 12., pix);
            vec2 q = (floor(m * cells) + .5) / cells;
            float fw = uTransKind < .5 ? smoothstep(.2, .5, uTrans) * smoothstep(.8, .5, uTrans) : 0.;
            vec2 z = (q - .5) * vec2(2.9, 1.7) / (1. + fw * .6); vec2 jc = vec2(-.745 + .06 * sin(uTime * .4), .186 + .05 * cos(uTime * .3 + uTrans * 3.));
            float n = 0.;
            for (int i = 0; i < 18; i++) { z = vec2(z.x*z.x - z.y*z.y, 2.*z.x*z.y) + jc; if (dot(z, z) > 64.) break; n++; }
            float esc = n / 18.;
            vec2 fq = fract(z * .22 + .5);
            vec2 p = q - .5; float r = length(p), an = atan(p.y, p.x), N = 8.;
            an = abs(mod(an + uTime * .25, 2. * PI / N) - PI / N);
            vec2 kq = vec2(cos(an), sin(an)) * r * (1. - w * .7) + .5;
            vec2 gq = q + vec2((hash(vec2(floor(q.y * 30.), floor(uTime * 20.))) - .5) * .35 * w, 0.);
            vec2 su = uTransKind < .5 ? mix(q, fq, fw) : uTransKind < 1.5 ? mix(q, kq, w) : gq;
            vec2 s2 = sh + vec2(w * .04 * step(1.5, uTransKind), 0.);
            vec3 ca = vec3(texture2D(uPrev, su + s2).r, texture2D(uPrev, su).g, texture2D(uPrev, su - s2).b);
            vec3 cb = vec3(texture2D(uMedia, su + s2).r, texture2D(uMedia, su).g, texture2D(uMedia, su - s2).b);
            mc = mix(ca, cb, smoothstep(.42, .58, uTrans));
            // inside the fractal: the picture shaded by escape time, the bands of the set glow in the scene palette
            mc = mix(mc, mc * (.25 + esc * 1.3) + tintPal(fract(esc * 1.4 + uTime * .05)) * (1. - esc) * (.6 + uBeat * .5), fw);
          } else if (uFrac > .001) {
            // the picture falls apart into pixels as the fractal takes over, and comes back out of the pixels as it leaves
            float cells = mix(420., 14., smoothstep(0., .85, uFrac));
            vec2 q = (floor(m * cells) + .5) / cells;
            mc = vec3(texture2D(uMedia, q + sh).r, texture2D(uMedia, q).g, texture2D(uMedia, q - sh).b);
          } else mc = vec3(texture2D(uMedia, m + sh).r, texture2D(uMedia, m).g, texture2D(uMedia, m - sh).b);
          if (uShape > .001) {
            // a dancer's mask folded into a six-fold mandala (only dancing shapes, no portrait): the radius
            // runs up the body, so the figure is gone and only its movement stays; filled with the palette, a bright rim
            vec2 p = (uv - .5) * vec2(16. / 9., 1.); float r = length(p), an = atan(p.y, p.x) + uTime * .07, N = 6.;
            an = abs(mod(an, 2. * PI / N) - PI / N);
            vec2 q = vec2(.5 + sin(an) * r * 1.7, .06 + r * 1.3);
            float k = texture2D(uMedia, q).r * step(q.y, 1.), k2 = texture2D(uMedia, vec2(1. - q.x, q.y * .7 + .2)).r;
            float edge = smoothstep(.25, .45, k) - smoothstep(.55, .8, k);
            vec3 sc = pow(tintPal(fract(r * 1.4 - uTime * .05 + k * .3)), vec3(1.6)) * k * 1.6 + tintPal(fract(r * .7 + .5)) * k2 * .35 * (1. - k)
                    + mix(uTintA, vec3(1.), .6) * edge * (.8 + uBeat * 1.2);
            mc = mix(mc, sc, uShape);
          }
          if (uFrac > .001) {
            // a live Julia set, slowly zooming, the bass bends it, the beat lights its orbits
            vec2 z = (uv - .5) * vec2(3.2, 1.8) / (1. + uFracZoom) + vec2(.08, .02);
            vec2 jc = vec2(-.8 + .156 * sin(uTime * .13), .156 + .2 * cos(uTime * .11)) + vec2(uBass * .035, uMid * .02);
            float n = 0., trap = 9.;
            for (int i = 0; i < 48; i++) { z = vec2(z.x*z.x - z.y*z.y, 2.*z.x*z.y) + jc; trap = min(trap, abs(z.y)); if (dot(z, z) > 16.) break; n++; }
            vec3 T = mix(uTintA, uTintB, smoothstep(0., 1., uFracMix));
            vec3 inner = T * (.35 + .25 * sin(trap * 40. + uTime * 2.)) + mc * .35;   // inside the set: no black hole, the colour and a trace of the picture
            vec3 fc = (n < 47. ? fracPal(fract(n / 48. * 1.5 + uTime * .03)) * pow(n / 48., .6) * 1.6 : inner) + mix(T, vec3(1.), .5) * exp(-trap * 30.) * (.6 + uBeat);
            float dz = fbm(uv * vec2(9., 5.) + uTime * .2);                 // the fractal eats through the pixels in patches
            mc = mix(mc, fc, smoothstep(dz - .12, dz + .12, uFrac * 1.25 - .12));
          }
          if (uStyle > .001) {
            // film footage made digital: coarse pixels, posterised onto the poster palette, glowing edges, glitch rows on the beat
            vec2 px = vec2(160., 90.) * (1. - uBeat*.35);
            vec2 ms = m; float row = floor(ms.y*36.);
            ms.x += (hash(vec2(row, floor(uTime*14.))) - .5) * .08 * step(.86, hash(vec2(row, floor(uTime*9.)))) * (.4 + uBeat);
            vec2 q = (floor(ms*px) + .5) / px, e = 1. / px;
            float L  = dot(texture2D(uMedia, q).rgb, vec3(.3, .59, .11));
            float Lx = dot(texture2D(uMedia, q + vec2(e.x, 0.)).rgb, vec3(.3, .59, .11));
            float Ly = dot(texture2D(uMedia, q + vec2(0., e.y)).rgb, vec3(.3, .59, .11));
            float band = floor(clamp(L*1.25, 0., .999) * 4.);
            vec3 pal = band < .5 ? vec3(.02, .01, .03) : band < 1.5 ? vec3(.62, .04, .09) : band < 2.5 ? vec3(1., .72, .08) : vec3(1., .95, .82);
            float edge = smoothstep(.05, .16, abs(Lx - L) + abs(Ly - L));
            pal = mix(pal, vec3(.15, 1., .45) * 1.2, edge * .85);                  // code-green outlines
            vec2 cell = fract(ms*px); pal *= .55 + .45 * step(.12, cell.x) * step(.12, cell.y);   // visible pixel grid
            mc = mix(mc, pal, uStyle * .88);
          }
          mc *= step(0., m.x) * step(m.x, 1.) * step(0., m.y) * step(m.y, 1.);   // black outside the picture
          float ma = smoothstep(.003, .015, max(mc.r, max(mc.g, mc.b)));   // dancers are cut out on black: black is see-through
          vec3 bg = c * uUnder;                                          // a visual dimmed underneath, if the director wants one
          if (uSideLOn + uSideROn > .001) {
            float la, ra;
            vec3 lc = sideLayer(uSideL, uSideLA, uv, vec2(.21, .56), la), rc = sideLayer(uSideR, uSideRA, uv, vec2(.79, .56), ra);
            lc = mix(lc, vec3(.1, 1., .4) * la * .7, uSil); rc = mix(rc, vec3(.1, 1., .4) * ra * .7, uSil);   // green silhouettes
            bg = mix(bg, lc * uSideLOn, la * min(1., uSideLOn * 3.));
            bg = mix(bg, rc * uSideROn, ra * min(1., uSideROn * 3.));
          }
          mc = pow(max(mc, 0.), vec3(1.7)) * 1.35;                        // contrast curve: tone mapping lifts the shadows of real footage
          mc *= .62 + uBass*.1 + uBeat*.05;                              // real footage: keep it below the bloom threshold
          bg = pow(max(bg, 0.), vec3(1.4)) * .8;
          c = mix(c, mix(bg, mc, max(ma, step(uUnder + uSideLOn + uSideROn, .001))) + c*.05, uMediaOn);
        }
        c = mix(c, vec3(1.) - clamp(c, 0., 1.), uInvert);                 // strobe invert
        // LED panel: visible when you zoom in
        vec2 g = fract(uv * vec2(384., 216.));
        float led = smoothstep(.0,.18,g.x)*smoothstep(1.,.82,g.x)*smoothstep(.0,.18,g.y)*smoothstep(1.,.82,g.y);
        c *= mix(1., .45 + .75*led, uLed);
        c += vec3(.8,.9,1.) * uFlash * step(.5, fract(uv.y*40. + uTime*30.)) * .4;
        c *= 1. - uLed * (.1 - .1*sin(uv.y*700.));
        gl_FragColor = vec4(min(c * mix(.75, .62, uMediaOn), vec3(mix(1.4, .95, uMediaOn))) * uBright, 1.);   // visuals may glow, footage must not burn out
      }`
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), mat);
  g.add(panel);
  // frame
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0b0a14, metalness: .8, roughness: .35 });
  const fw = SCREEN.w + 2.4, fh = SCREEN.h + 2.4;
  const back = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 1.2), frameMat);
  back.position.z = -0.65; g.add(back);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(fw, fh, 1.2)),
    new THREE.LineBasicMaterial({ color: 0x66e0ff }));
  edge.position.z = -0.65; g.add(edge);
  g.position.copy(SCREEN.pos);
  g.userData = { panel, edge };
  scene.add(g);
  return g;
})();
