// Cypher Vision · 16d-wuensche (classic script, part of the broadcast). Viewers' wishes from the chat (tools/wuensche.py → /wuensche):
// each starts on the next bar line and lives about 16 bars (colours 32), at most three at once, in any world. All of them are one
// light layer in one full-screen pass before the flash guard; the pass is switched off while nothing is wished. No chat text in the picture.
{
  const FX = ['stars', 'rain', 'snow', 'fog', 'lanterns', 'birds', 'waves'], TINT = { gold: 0xffb23c, blue: 0x3d7cff, red: 0xff3a30, green: 0x38ee80 };
  const TI = FX.length, CALM = TI + 1, N = CALM + 1, wishes = [];
  const isColour = was => Object.hasOwn(TINT, was);
  const channel = was => isColour(was) ? TI : was === 'calm' ? CALM : FX.indexOf(was);

  const los = was => {
    if (channel(was) < 0 || !window.STREAM) return false;
    const start = Math.floor(STREAM.bar()) + 1, end = start + (isColour(was) ? 32 : 16), cut = w => { w.end = Math.min(w.end, start); };
    let same = null;
    for (const w of wishes) {
      if (w.was === was && w.end > start) same = w;
      else if (was === 'calm' || w.was === 'calm' || isColour(was) && isColour(w.was)) cut(w);   // calm ends the rest and the next wish ends calm; one colour at a time
    }
    if (same) { same.end = Math.max(same.end, end); return true; }
    const live = wishes.filter(w => w.end > start).sort((a, b) => a.start - b.start);
    while (live.length > 2) cut(live.shift());
    wishes.push({ was, start, end });
    return true;
  };

  const FS = `
  uniform sampler2D t; uniform float uA[${N}], uB[${TI}], uS[${TI}], uAsp, uPx, uPulse, uTintB; uniform vec3 uTint; varying vec2 vUv;
  float h1(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
  vec2 h2(vec2 p){ vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h2(i).x, h2(i + vec2(1, 0)).x, f.x), mix(h2(i + vec2(0, 1)).x, h2(i + vec2(1, 1)).x, f.x), f.y); }
  vec3 light(vec3 c, vec3 l){ return c + clamp(l, 0., 1.) * (1. - clamp(c, 0., 1.)); }   // screen blend: never burns out
  // one soft dot per grid cell: distance from it in picture heights, and two random numbers for it
  vec3 cell(vec2 p, float n, float seed){ vec2 g = p * n, i = floor(g), r = h2(i + seed), o = .25 + .5 * h2(i + seed + 17.3); return vec3(length(g - i - o) / n, r); }

  void main(){
    vec3 c = texture2D(t, vUv).rgb; vec2 p = vec2(vUv.x * uAsp, vUv.y); float y = vUv.y;
    if (uA[${CALM}] > 0.) { float a = uA[${CALM}], v = smoothstep(.25, 1.05, length(vUv - .5) * 1.4);
      c = mix(c, vec3(dot(c, vec3(.3, .59, .11))) * vec3(.9, .97, 1.08), .45 * a); c *= 1. - a * (.14 + .28 * v); }
    if (uA[${TI}] > 0.) { float a = uA[${TI}], l = dot(c, vec3(.3, .59, .11)), edge = smoothstep(.2, .95, length(vUv - .5) * 1.35);
      c = mix(c, uTint * (l * 1.3 + .035), .6 * a);
      c = light(c, uTint * a * edge * (.2 + .07 * uPulse));
      for (int k = 0; k < 2; k++) { float n = 6. + 5. * float(k); vec3 d = cell(p - vec2(sin(uTintB * .09 + float(k)) * .04, uTintB * (.012 + .006 * float(k))), n, 3. + float(k));
        if (d.y > .5) c = light(c, mix(uTint, vec3(1), .3) * a * .32 * smoothstep(.022, .002, d.x) * (.4 + .6 * d.z)); } }
    if (uA[3] > 0.) { float a = uA[3], b = uB[3]; vec2 q = p * vec2(1.6, 3.2) + uS[3];
      float f = noise(q + vec2(b * .045, 0)) * .5 + noise(q * 2.1 - vec2(b * .07, b * .01)) * .3 + noise(q * 4.3 + vec2(b * .11, 0)) * .2;
      float d = smoothstep(.22, .8, f) * (1. - .75 * smoothstep(.15, .95, y)) + .22 * (1. - y);
      c = mix(c, vec3(.56, .63, .74) + .03 * uPulse, clamp(d * a * .8, 0., .72)); }
    if (uA[0] > 0.) { float a = uA[0], b = uB[0], sky = smoothstep(.12, .7, y); c *= 1. - .3 * a * sky; vec3 l = vec3(0);
      for (int k = 0; k < 3; k++) { float fk = float(k), n = 9. + 11. * fk; vec3 d = cell(p + vec2(b * .0007 * (3. - fk), 0), n, uS[0] + fk * 7.);
        if (d.y > .45) { float tw = .72 + .28 * sin(b * (.5 + d.z) + d.y * 40.), r = (.0042 - .001 * fk) * (.5 + d.z);
          l += mix(vec3(.65, .78, 1.), vec3(1., .87, .66), d.z) * tw * (smoothstep(r, r * .2, d.x) + .35 * exp(-d.x / (r * 2.2))); } }
      // a few larger stars with soft rays, breathing on the pulse
      vec2 g = p * 4.2, i = floor(g), r = h2(i + uS[0]), q = (g - i - .25 - .5 * h2(i + uS[0] + 5.)) / 4.2;
      if (r.x > .62) l += vec3(.85, .9, 1.) * (.7 + .3 * uPulse) * (exp(-length(q) * 480.) + .55 * exp(-abs(q.x) * 1100. - abs(q.y) * 110.) + .55 * exp(-abs(q.y) * 1100. - abs(q.x) * 110.));
      c = light(c, l * a * (.25 + .75 * sky)); }
    if (uA[6] > 0.) { float a = uA[6], b = uB[6]; vec3 l = vec3(0);
      for (int k = 0; k < 5; k++) { float fk = float(k);
        float w = .09 + .07 * fk + (.026 + .008 * uPulse) * sin(p.x * (2.3 + .5 * fk) - b * .39 + fk * 1.7 + uS[6]) + .016 * sin(p.x * (6.1 - fk * .6) + b * .26 + fk);
        float d = y - w, s = .55 + .45 * sin(p.x * 1.7 + fk * 2.1 - b * .2);
        l += mix(vec3(.1, .85, .9), vec3(.55, .35, 1.), fk / 4.) * s * (.9 * exp(-abs(d) * 220.) + .26 * exp(-abs(d) * 30.)); }
      c = light(c, l * a * (.85 + .2 * uPulse)); }
    if (uA[4] > 0.) { float a = uA[4], b = uB[4];
      for (int k = 0; k < 18; k++) { float fk = float(k) + uS[4], z = h1(fk + 2.), sz = .013 + .023 * z * z;
        float up = fract(h1(fk) + b * (.006 + .008 * z)), x = (float(k) + .15 + .7 * h1(fk + 1.)) / 18. * uAsp + .025 * sin(b * .2 + fk);
        vec2 q = p - vec2(x, up * 1.3 - .15);
        if (abs(q.x) > sz * 6. || abs(q.y) > sz * 6.) continue;
        vec2 s = q / sz; s.y /= 1.32;
        float wid = 1. - .34 * smoothstep(.35, -.9, s.y), r = pow(pow(abs(s.x) / wid, 2.6) + pow(abs(s.y), 2.6), 1. / 2.6);   // round paper top, narrow mouth
        float body = smoothstep(1.08, .84, r) * smoothstep(-.9, -.72, s.y);
        float glow = .4 * exp(-length(q) / (sz * 1.6)) * (.85 + .15 * uPulse), flame = exp(-dot(s - vec2(0, -.62), s - vec2(0, -.62)) * 1.8);
        vec3 paper = mix(vec3(.92, .34, .09), vec3(1., .68, .28), smoothstep(.7, -.7, s.y)) * (.86 + .14 * cos(s.x * 7.)) * (1. - .22 * r * r) + vec3(.35, .3, .16) * flame;
        float fade = a * smoothstep(0., .08, up) * smoothstep(1., .88, up);
        c = light(c, vec3(1., .5, .17) * glow * fade); c = mix(c, paper, body * fade * .9); } }
    if (uA[5] > 0.) { float a = uA[5], b = uB[5];
      for (int f = 0; f < 2; f++) { float ff = float(f), run = b / 34. + ff * .55, way = fract(run), dir = mod(floor(run) + ff, 2.) < .5 ? 1. : -1.;
        vec2 lead = vec2(uAsp * .5 + dir * (way - .5) * (uAsp + .8), .74 - .2 * ff + .05 * sin(way * 5. + uS[5] + ff));
        if (abs(p.y - lead.y) > .2) continue;
        for (int k = 0; k < 9; k++) { float fk = float(k), row = floor((fk + 1.) * .5), side = mod(fk, 2.) < .5 ? 1. : -1., j = h1(fk + uS[5] + ff * 20.);
          vec2 q = p - lead + vec2(dir * row * (.052 + .008 * j), -side * row * .027 - .012 * j);
          float sz = (.027 - .007 * ff) * (.8 + .35 * j), x = abs(q.x) / sz;
          if (x > 1.25 || abs(q.y) > sz * 1.3) continue;
          float flap = sin(b * 3.14159 + j * 6.283), wing = sz * (flap * .55 * x + .28 * sin(x * 3.14159) - .2 * flap * x * x);
          float th = sz * .13 * (1. - x * .85) + uPx, d = x < 1. ? abs(q.y - wing) - th : 1.;
          d = min(d, (length(q * vec2(.6, 1.5)) - sz * .17));                        // the body
          c = mix(c, c * .6, a * .6 * smoothstep(sz * .4, 0., d));                   // a soft shade keeps it readable on bright skies
          c = mix(c, vec3(.97, .95, .9), a * smoothstep(uPx, -uPx, d)); } } }
    if (uA[1] > 0.) { float a = uA[1], b = uB[1]; vec3 l = vec3(0); c = mix(c, c * vec3(.72, .8, .95), .5 * a);
      for (int k = 0; k < 3; k++) { float fk = float(k), n = 38. + 34. * fk, x = (p.x + p.y * .14) * n, col = floor(x), r = h1(col + fk * 57. + uS[1]);
        float len = 3.6 + fk * 1.6, v = fract(p.y * len + b * (.92 - .2 * fk) * (.85 + .3 * r) * len * .72 + r * 13.);
        float fx = (fract(x) - .2 - .6 * h1(col + 3.)) / n;
        if (r > .25) l += vec3(.62, .74, .95) * (.62 - .15 * fk) * smoothstep(.0016 - .0003 * fk, 0., abs(fx)) * smoothstep(0., .03, v) * smoothstep(.34, .03, v); }
      c = light(c, l * a * (.9 + .15 * uPulse)); }
    if (uA[2] > 0.) { float a = uA[2], b = uB[2]; float l = 0.;
      for (int k = 0; k < 4; k++) { float fk = float(k), n = 6. + 6. * fk;
        vec2 q = p + vec2(.018 * sin(p.y * 7. + b * .45 + fk * 2.) + b * .004, b * (.050 - .009 * fk));
        vec3 d = cell(q, n, uS[2] + fk * 11.); float r = (.011 - .0023 * fk) * (.55 + .7 * d.z);
        if (d.y > .3) l += smoothstep(r, r * .15, d.x) * (.92 - .13 * fk); }
      c = light(c, vec3(.9, .94, 1.) * l * a); }
    gl_FragColor = vec4(c, 1.);
  }`;

  const u = { t: { value: null }, uA: { value: new Array(N).fill(0) }, uB: { value: new Array(TI).fill(0) }, uS: { value: new Array(TI).fill(0) },
    uAsp: { value: 16 / 9 }, uPx: { value: 1 / 1080 }, uPulse: { value: 0 }, uTint: { value: new THREE.Color(TINT.gold) }, uTintB: { value: 0 } };
  class Layer extends Pass {
    constructor() {
      super();
      this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FS }));
    }
    setSize(w, h) { u.uAsp.value = w / h; u.uPx.value = 1 / h; }
    render(r, write, read) { u.t.value = read.texture; r.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(r); }
  }
  const pass = new Layer();
  composer.addPass(pass);   // the flash guard (16z) is added after this part, so it stays the last pass

  const amt = u.uA.value, born = new Array(TI).fill(0), want = new Array(N).fill(0), tint = new THREE.Color(TINT.gold), tintWant = new THREE.Color();
  let tintStart = 0, tintBeat = 0, warm = true;   // one first frame with everything at zero compiles the shader before the first wish
  updaters.push((_, dt) => {
    const S = window.STREAM, bar = S.bar(), beat = S.beat(), bars = dt * S.bpm / 240;
    want.fill(0); tintStart = -Infinity;
    for (let i = wishes.length - 1; i >= 0; i--) {
      const w = wishes[i];
      if (bar >= w.end || w.start - bar > 4) { wishes.splice(i, 1); continue; }   // over, or the studio clock was set back
      if (bar < w.start || bar >= w.end - 1.5) continue;
      const k = channel(w.was); want[k] = 1;
      if (k === TI && w.start > tintStart) { tintStart = w.start; tintWant.setHex(TINT[w.was]); }
    }
    const ease = 1 - Math.exp(-bars / .4);
    let any = false;
    for (let k = 0; k < N; k++) {
      if (k < TI && !amt[k] && want[k]) { born[k] = Math.floor(bar) * 4 - 4; u.uS.value[k] = Math.random() * 90; }
      if (k === TI && !amt[k] && want[k]) { tint.copy(tintWant); tintBeat = beat; }
      amt[k] += (want[k] - amt[k]) * ease;
      if (!want[k] && amt[k] < .006) amt[k] = 0;
      if (amt[k]) any = true;
    }
    for (let k = 0; k < TI; k++) u.uB.value[k] = beat - born[k];
    if (want[TI]) tint.lerp(tintWant, ease);
    u.uTint.value.copy(tint).convertLinearToSRGB();   // the layer works on the finished (sRGB) picture
    u.uTintB.value = beat - tintBeat;
    u.uPulse.value += (S.puls - u.uPulse.value) * (1 - Math.exp(-dt * 14));
    pass.enabled = any || warm; warm = false;
  });

  // the daemon's file: every new number is a wish; old ones (page reload, a daemon that was away) are left alone
  let seen = 0, busy = false, joined = false;   // joined: tools/wishes.py sits in the configured channel
  setInterval(async () => {
    if (busy) return; busy = true;
    try {
      const d = await (await fetch('/wuensche')).json();
      joined = d.verbunden === true;
      if (d.nr < seen) seen = 0;                       // the file was started anew
      for (const x of d.letzte || []) if (x.nr > seen && Date.now() / 1000 - x.zeit < 15) los(x.was);
      seen = d.nr || seen;
    } catch (e) { joined = false; } finally { busy = false; }
  }, 2000);

  // the chat commands are only announced while somebody listens to the chat
  window.WUENSCHE = { get hinweis() { return joined ? 'Type !stars, !rain, !gold ... in chat to change the picture' : ''; }, los, pass, liste: wishes };
}
