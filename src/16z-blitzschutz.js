// Cypher Vision · 16z-blitzschutz (classic script, last part of every broadcast). Flash guard for viewers with photosensitive epilepsy:
// the very last pass limits how fast the local brightness may RISE (relative luminance, on a grid of about 60 × 34 cells).
// A brighter picture is dimmed to the allowed step, a darker one passes unchanged: every flash needs a rise, so limiting the rise limits the
// flash rate. Never lift dark cells towards the old brightness: that draws grey veils around moving dark things. Strobes become pulses.
// Never remove it or put a pass behind it. BLITZ.rate = luminance rise per second (0.3 × 0.9: a rise of 10 % takes 0.37 s, at most 2.7 flashes a second).
{
  const B = window.BLITZ = { rate: .3, on: true };
  const mk = (w, h, mip) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), hw = 960, hh = 544, LOD = 4;   // the brightness pictures: 60 × 34 cells of 16 × 16, every mip step an exact 2 × 2 mean
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  const LUM = 'float lum(vec3 c){ c = clamp(c, 0., 1.); c = mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); return dot(c, vec3(.2126, .7152, .0722)); }';
  // (the mean of four samples under each of its pixels, each linearised first: an average of encoded values would read fine light-dark detail too dark)
  const mLum = mat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; ${LUM} float at(float x, float y){ return lum(texture2D(t, vUv + vec2(x, y) * px).rgb); }
    void main(){ gl_FragColor = vec4(.25 * (at(-.5, -.5) + at(.5, -.5) + at(-.5, .5) + at(.5, .5))); }`, { t: { value: null }, px: { value: new THREE.Vector2(.5 / hw, .5 / hh) } });
  const mCopy = mat('uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.); }', { t: { value: null } });
  // The limit works in linear light, where the mean of a cell scales exactly with the picture: too bright is scaled down to the allowed step.
  // Nothing of the frame before is mixed in, so moving things leave no copies of themselves
  const mOut = mat(`uniform sampler2D tN, lN, lP; uniform float uStep, uLod; varying vec2 vUv;
    vec3 toLin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
    vec3 toSrgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    void main(){ vec3 n = clamp(texture2D(tN, vUv).rgb, 0., 1.); float a = textureLod(lN, vUv, uLod).r, b = textureLod(lP, vUv, uLod).r;
      vec3 c = n; if (a > b + uStep) c = toSrgb(toLin(n) * ((b + uStep) / a));
      gl_FragColor = vec4(c, 1.); }`, { tN: { value: null }, lN: { value: null }, lP: { value: null }, uStep: { value: .01 }, uLod: { value: LOD } });
  class Guard extends Pass {
    constructor() { super(); this.q = new FullScreenQuad(mLum); this.ln = mk(hw, hh, true); this.lp = mk(hw, hh, true); this.b = mk(sz.x, sz.y, false); this.first = true; this.t = 0; }
    setSize() { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); this.b.setSize(s.x, s.y); }
    draw(r, m, to) { this.q.material = m; r.setRenderTarget(to); this.q.render(r); }
    render(r, write, read) {
      const now = performance.now(), dt = Math.min(.1, (now - this.t) / 1000 || .016); this.t = now;
      mLum.uniforms.t.value = read.texture; this.draw(r, mLum, this.ln);
      const u = mOut.uniforms; u.tN.value = read.texture; u.lN.value = this.ln.texture; u.lP.value = this.lp.texture; 
      // a camera cut may show the new picture at once (no ghost of the old one), at most one every .6 s (a second one waits), so it can never become a flicker
      const d = camera.getWorldDirection(this.d || (this.d = new THREE.Vector3())), jump = this.cp && (this.cp.distanceTo(camera.position) > 4 || this.cd.dot(d) < .94), cut = (this.offen ||= !!jump) && now - (this.tc || 0) > 600; if (cut) { this.tc = now; this.offen = false; }
      (this.cp || (this.cp = new THREE.Vector3())).copy(camera.position); (this.cd || (this.cd = new THREE.Vector3())).copy(d);
      u.uStep.value = B.on && !cut ? B.rate * dt * .9 : 9;   // a tenth is kept back for the rounding of the half-float buffers 
      this.draw(r, mOut, this.b);
      mLum.uniforms.t.value = this.b.texture; this.draw(r, mLum, this.lp);
      mCopy.uniforms.t.value = this.b.texture; this.draw(r, mCopy, this.renderToScreen ? null : write); }
  }
  composer.addPass(B.pass = new Guard());
  // a new version of the stage goes live by a reload: BLENDE.neu() dims over a bar and reloads, the new page comes up from black when it runs smoothly
  const c = window.__blende || document.createElement('div');
  window.BLENDE = { neu(bars = 1) { c.style.transition = `opacity ${bars * 240 / STREAM.bpm}s linear`; document.body.appendChild(c); c.offsetWidth; c.style.opacity = 1; setTimeout(() => location.reload(), bars * 240000 / STREAM.bpm + 80); } };
  let ok = 0, sofort = false, last = performance.now(); const auf = () => { const n = performance.now(); ok = n - last < 75 ? ok + 1 : 0; last = n;
    if (ok > 30 || sofort) { dispatchEvent(new Event('resize')); c.style.transition = 'opacity 2.5s ease'; c.style.opacity = 0; setTimeout(() => c.remove(), 2700); } else requestAnimationFrame(auf); };
  if (window.__blende) { requestAnimationFrame(auf); setTimeout(() => { sofort = true; }, 9000); }
}
