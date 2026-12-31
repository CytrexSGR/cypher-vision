// Cypher Vision · 16j-fluege (classic script): flights for the interludes (ZWISCHEN.reg in 16i). Each flight is a place of its own.
// The camera stays at the origin looking down -z; the world streams towards it (uS = distance flown) and is bent in the vertex
// shader. A flight builds on first use, in slices, renders into an own half-float target and is tone mapped into the given target.
// Test: ?zwischen=<name> loops the 32 bars; ?zwischen=fschau&fp=eis:.1,laternen:.8 shows one entry per 4 bars (sim bar 65 onwards).
if (window.ZWISCHEN) {
  const QS = new URLSearchParams(location.search), TEST = QS.get('zwischen') || '';
  const V = THREE.Vector3, C = h => new THREE.Color(h), lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
  const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  const nextFrame = () => new Promise(r => requestAnimationFrame(r));
  let seed = 7; const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (seed / 2147483647) * (a - b); };

  // ---------------------------------------------------------------- noise and geometry helpers
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function vn(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
    const p = (a, b, c) => h3(i + a, j + b, k + c);
    return lerp(lerp(lerp(p(0, 0, 0), p(1, 0, 0), u), lerp(p(0, 1, 0), p(1, 1, 0), u), v), lerp(lerp(p(0, 0, 1), p(1, 0, 1), u), lerp(p(0, 1, 1), p(1, 1, 1), u), v), w); }
  // push every vertex along its normal by noise; seams stay closed because equal positions move equally on a sphere-like mesh
  function rough(g, amp, f, dirFn) { const p = g.attributes.position, n = g.attributes.normal, d = new V();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = amp * (vn(x * f, y * f, z * f) + .5 * vn(x * f * 2.7, y * f * 2.7, z * f * 2.7) - .75);
      if (dirFn) dirFn(d, x, y, z); else d.set(n.getX(i), n.getY(i), n.getZ(i)); p.setXYZ(i, x + d.x * a, y + d.y * a, z + d.z * a); }
    g.computeVertexNormals(); return g; }
  // merge [geometry, matrix, colour] into one vertex-coloured geometry
  function merge(parts) { const pos = [], nor = [], col = [], v = new V(), nm = new THREE.Matrix3();
    for (const [g0, m, c] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, cc = C(c ?? 0xffffff); if (m) nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(cc.r, cc.g, cc.b); } }
    const out = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) out.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return out; }
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(sx, sy, sz));
  const stab = (a, b, r0, r1, seg = 6) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, true);
    return [g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()), new V(1, 1, 1))]; };
  const O = new THREE.Object3D();
  function inst(w, geo, mat, n, fn) { const m = new THREE.InstancedMesh(geo, mat, n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); c.set(0xffffff); fn(i, O, c); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, c); }
    m.frustumCulled = false; w.scene.add(m); return m; }
  function points(w, mat, n, fn) { const p = new Float32Array(n * 3), c = new Float32Array(n * 3), col = new THREE.Color(), v = new V();
    for (let i = 0; i < n; i++) { col.set(0xffffff); fn(i, v, col); v.toArray(p, i * 3); col.toArray(c, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Points(g, mat); m.frustumCulled = false; w.scene.add(m); return m; }

  // ---------------------------------------------------------------- the streaming world: wrap along z, bend, widen
  const HEAD = `uniform float uS, uL, uNear, uOpen, uT, uBass, uK, uBeat, uFlare, uFlareAt; uniform vec2 uBend; varying vec3 vQ; varying float vD;
    vec2 cur(float s){ return uBend * vec2(sin(s * .021) + .45 * sin(s * .047 + 1.3), sin(s * .017 + 2.) + .3 * sin(s * .039)); }
    vec2 bend(float d){ return cur(uS + d) - cur(uS) - (cur(uS + 1.) - cur(uS - 1.)) * .5 * d * .75; }`;
  const bendJS = (w, d, out) => { const B = w.u.uBend.value, cx = s => B.x * (Math.sin(s * .021) + .45 * Math.sin(s * .047 + 1.3)), cy = s => B.y * (Math.sin(s * .017 + 2) + .3 * Math.sin(s * .039)), s = w.u.uS.value;
    return out.set(cx(s + d) - cx(s) - (cx(s + 1) - cx(s - 1)) * .375 * d, cy(s + d) - cy(s) - (cy(s + 1) - cy(s - 1)) * .375 * d, -d); };
  const PROJECT = perVertex => `
    vec4 wp = vec4(transformed, 1.), o = vec4(0., 0., 0., 1.);
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp; o = instanceMatrix * o;
    #endif
    wp = modelMatrix * wp; o = modelMatrix * o; ${perVertex ? 'o = wp;' : ''}
    vQ = wp.xyz;
    float d = mod(-o.z - uS + uNear, uL) - uNear;
    wp.z += -d - o.z; vD = -wp.z;
    float fl_ = smoothstep(uFlareAt - 25., uFlareAt + 45., vD);
    wp.xy *= 1. + uOpen * smoothstep(10., 90., vD) + uFlare * fl_ * fl_;
    wp.xy += bend(vD);
    vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`;
  const NOISE = `float h31(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + 1.), f.x), f.y), f.z); }`;
  // patch a three material into the world. o: sway (GLSL moving `transformed`), tex (GLSL changing diffuseColor), glow (GLSL adding to totalEmissiveRadiance)
  let key = 0;
  function world(w, mat, o = {}) { const k = 'flug' + (key++);
    mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, w.u);
      sh.vertexShader = HEAD + NOISE + '\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        ${o.sway || ''}`).replace('#include <project_vertex>', PROJECT(mat.isPointsMaterial));
      sh.fragmentShader = 'uniform float uLit, uT, uBass, uK, uBeat, uFlare, uFlareAt, uS; varying vec3 vQ; varying float vD;\n' + NOISE + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        ${o.tex || ''}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${o.glow || ''}`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        ${o.metal || ''}`); };
    mat.customProgramCacheKey = () => k; return mat; }
  const std = (w, p, o) => world(w, new THREE.MeshStandardMaterial(p), o);
  const flat = (w, p, o) => world(w, new THREE.MeshBasicMaterial(p), o);
  const dots = (w, size, opacity, o) => world(w, new THREE.PointsMaterial({ size, map: DOT, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }), o);

  const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const quadMat = (uniforms, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms, vertexShader: QUAD, fragmentShader, depthTest: false, depthWrite: false, ...more });
  // sky behind the world: two colours, a light with direction (screen position), stars, a moon
  function sky(w, o) {
    const u = { uTop: { value: C(o.top) }, uLow: { value: C(o.low) }, uCol: { value: C(o.light) }, uPos: { value: new THREE.Vector2(0, .1) }, uSize: { value: o.size ?? .3 }, uPow: { value: o.pow ?? 1 }, uStars: { value: o.stars ?? 0 }, uMoon: { value: o.moon ?? 0 }, uT: w.u.uT };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat(u, `uniform vec3 uTop, uLow, uCol; uniform vec2 uPos; uniform float uSize, uPow, uStars, uMoon, uT; varying vec2 vUv;
      ${NOISE}
      void main(){ vec2 p = (vUv - .5) * vec2(1.778, 1.), q = p - uPos; float r = length(q);
        vec3 c = mix(uLow, uTop, smoothstep(-.25, .5, p.y));
        c += uCol * uPow * (exp(-r * r / (uSize * uSize)) * .8 + .25 * exp(-r / (uSize * 2.)));
        vec3 s = vec3(p * 160., 0.); c += uStars * step(.985, h31(floor(s))) * smoothstep(.45, 0., length(fract(s.xy) - .5)) * (.5 + .5 * h31(floor(s) + 3.)) * smoothstep(-.1, .25, p.y);
        float disc = smoothstep(.062, .058, r); c = mix(c, vec3(1., .93, .8) * (.62 + .3 * n3(vec3(q * 55., 1.))), disc * uMoon);
        gl_FragColor = vec4(c, 1.); }`));
    m.renderOrder = -10; m.frustumCulled = false; w.scene.add(m); return u;
  }
  function lights(w, sky_, ground, hemi, sunCol, sun, dir) { w.scene.add(new THREE.HemisphereLight(sky_, ground, hemi)); const l = new THREE.DirectionalLight(sunCol, sun); l.position.set(...dir); w.scene.add(l); return l; }

  // ---------------------------------------------------------------- real surfaces: textures of 16o (loaded once, in the background)
  // echt() lays a texture over a standard material as detail (the painted colour stays). borrow() hands the maps to an own shader.
  // Without the files (or with ?stoff=0) nothing changes. Sizes are meters per tile in the flight's units.
  const echt = (w, m, name, o) => { window.STOFF?.auf(m, name, { detail: true, farbe: 0, ...o }); if (m.userData.stoff) w.stoff.push(m); return m; };
  const borrow = (w, name) => { const m = echt(w, new THREE.MeshStandardMaterial(), name, {}); return () => m.userData.stoff?.an ? m.userData.stoff.U : null; };
  const mean = U => U.stMittel.value.dot(new V(.2126, .7152, .0722));

  // ---------------------------------------------------------------- shared targets, glow and tone mapping
  let R = null;
  function targets(w_, h_) {
    if (R && R.w === w_ && R.h === h_) return R;
    const t = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
    const glow = [4, 8, 16].map(d => t(w_ / d | 0, h_ / d | 0, { depthBuffer: false }));
    const q = new FullScreenQuad(null);
    const down = quadMat({ t: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0 } }, `uniform sampler2D t; uniform vec2 px; uniform float cut; varying vec2 vUv;
      vec3 s(vec2 o){ vec3 c = texture2D(t, vUv + o * px).rgb; return c * max(0., max(c.r, max(c.g, c.b)) - cut) / max(1e-4, max(c.r, max(c.g, c.b))); }
      void main(){ gl_FragColor = vec4((s(vec2(-1.)) + s(vec2(1.)) + s(vec2(-1, 1)) + s(vec2(1, -1))) * .25, 1.); }`);
    const out = quadMat({ t: { value: null }, g1: { value: glow[0].texture }, g2: { value: glow[1].texture }, g3: { value: glow[2].texture }, uExp: { value: 1 }, uGlow: { value: 1 } },
      `uniform sampler2D t, g1, g2, g3; uniform float uExp, uGlow; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv).rgb + (texture2D(g1, vUv).rgb * .25 + texture2D(g2, vUv).rgb * .3 + texture2D(g3, vUv).rgb * .35) * uGlow;
        c *= uExp; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.) * .9;
        c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
        gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255., 1.); }`);
    return R = { w: w_, h: h_, full: t(w_, h_, { samples: 4 }), half: t(w_ * .6 | 0, h_ * .6 | 0, { depthBuffer: false }), glow, q, down, out };
  }
  const cc = new THREE.Color();
  function draw(w, renderer, target) {
    const r = targets(target.width, target.height), src = w.half ? r.half : r.full;
    const old = renderer.getRenderTarget(), auto = renderer.autoClear, alpha = renderer.getClearAlpha(); renderer.getClearColor(cc);
    renderer.autoClear = true; renderer.setClearColor(0x000000, 1);
    renderer.setRenderTarget(src); renderer.render(w.scene, w.cam);
    let from = src, fw = src.width, fh = src.height;
    for (let i = 0; i < 3; i++) { r.down.uniforms.t.value = from.texture; r.down.uniforms.px.value.set(1 / fw, 1 / fh); r.down.uniforms.cut.value = i ? 0 : .75; r.q.material = r.down;
      renderer.setRenderTarget(r.glow[i]); r.q.render(renderer); from = r.glow[i]; fw = from.width; fh = from.height; }
    r.out.uniforms.t.value = src.texture; r.out.uniforms.uExp.value = w.exp; r.out.uniforms.uGlow.value = w.glow; r.q.material = r.out;
    renderer.setRenderTarget(target); r.q.render(renderer);
    renderer.setRenderTarget(old); renderer.autoClear = auto; renderer.setClearColor(cc, alpha);
  }

  // ---------------------------------------------------------------- flight driver: music -> speed, camera move, story
  // camera moves, one per 8 bars: [x, y, roll, yaw, pitch]
  const MOVES = [[0, 0, 0, 0, 0], [-1.4, -.5, -.07, -.04, .02], [1.3, .7, .06, .05, -.03], [0, -1.1, 0, 0, .07], [.9, -.6, .1, -.03, .03]];
  const P = new V();
  function reg(name, stimmung, def) {
    let w = null, ready = null;
    const make = async () => {
      const u = { uS: { value: 0 }, uL: { value: def.len ?? 240 }, uNear: { value: 14 }, uOpen: { value: 0 }, uT: { value: 0 }, uBass: { value: 0 }, uK: { value: 0 }, uBeat: { value: 0 }, uFlare: { value: 0 }, uFlareAt: { value: 999 }, uLit: { value: 0 }, uBend: { value: new THREE.Vector2(...(def.bend ?? [6, 3])) } };
      const x = { u, scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(def.fov ?? 66, 16 / 9, .1, 900), exp: def.exp ?? 1, glow: def.glow ?? .5, half: !!def.half, s: 0, v: 1, open: 0, dropAt: -99, bass: 0, stoff: [] };
      seed = 1000 + name.length * 977;
      const took = F.took = []; let at = performance.now(); const lap = () => { took.push(Math.round(performance.now() - at)); };   // ms per slice, for test runs
      for (const step of def.build(x)) { lap(); await nextFrame(); at = performance.now(); }
      // textures first, so the programs are built once; after 5 s the flight goes on in the painted look
      for (const t0 = performance.now(); x.stoff.some(m => !m.userData.stoff.an) && performance.now() - t0 < 5000;) await nextFrame();
      // warm up one object per frame: without parallel shader compile a single compile of the whole scene blocks too long
      const size = renderer.getDrawingBufferSize(new THREE.Vector2()), r = targets(size.x, size.y), rt = x.half ? r.half : r.full;
      const all = x.scene.children.filter(o => !o.isLight), shown = all.map(o => o.visible);
      all.forEach(o => o.visible = false);
      for (const o of all) { o.visible = true; at = performance.now();
        const old = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(x.scene, x.cam); renderer.setRenderTarget(old); renderer.autoClear = auto;
        o.visible = false; lap(); await nextFrame(); }
      all.forEach((o, i) => o.visible = shown[i]);
      F.w = w = x;
    };
    const F = { name, stimmung,
      bau: () => ready ||= make(),
      start(bars) { w.s = 0; w.v = 1; w.open = 0; w.dropAt = -99; w.bars = bars > 64 ? 32 : bars; },
      drop() { if (w) w.dropAt = w.u.uBeat.value; },
      render(renderer_, target, t, dt, k, fixed) {
        const bpm = STREAM.bpm, bars = fixed != null ? fixed * 32 : t * bpm / 240;
        if (TEST === name) k = bars / 32 % 1;                                     // a test run loops the story
        if (fixed != null) k = fixed;
        const art = STREAM.art || 'lauf', d = STREAM.toDrop(), dropped = w.u.uBeat.value - w.dropAt < 32;
        const speed = art === 'break' ? .45 : art === 'aufbau' ? .8 + 1.5 * clamp(1 - d / 8, 0, 1) : dropped ? 1.35 : 1;
        w.v += (speed - w.v) * Math.min(1, dt * 1.2);
        w.open += ((art === 'break' ? .5 : dropped ? 1 : 0) - w.open) * Math.min(1, dt * (dropped ? 2.5 : .7));
        w.s += dt * bpm / 240 * (def.speed ?? 12) * w.v; if (fixed != null) w.s = fixed * 32 * (def.speed ?? 12) + t * 2;
        w.bass += (clamp(window.A?.bass || 0, 0, 1) - w.bass) * Math.min(1, dt * 7);
        const u = w.u; u.uS.value = w.s; u.uT.value = t; u.uBass.value = w.bass; u.uK.value = k; u.uBeat.value = STREAM.beat();
        const ph = bars / 8, i = Math.floor(ph), e = smooth(0, .45, ph - i), a = MOVES[i % MOVES.length], b = MOVES[Math.max(0, i - 1) % MOVES.length], m = j => lerp(b[j], a[j], e);
        const cam = w.cam; bendJS(w, 34, P);
        cam.position.set(m(0) + Math.sin(t * .23) * .25, m(1) + Math.sin(t * .31) * .18, 0);
        cam.rotation.set(Math.atan2(P.y, 34) * .6 + m(4), -Math.atan2(P.x, 34) * .6 + m(3), m(2) - P.x * .006, 'YXZ');
        const fov = (def.fov ?? 66) + w.open * 9 + (art === 'aufbau' ? -4 * clamp(1 - d / 8, 0, 1) : 0); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
        u.uOpen.value = w.open * (def.widen ?? .25);
        def.frame?.(w, k, t, dt);
        draw(w, renderer_, target);
      } };
    ZWISCHEN.reg(F); return F;
  }
  // where a point d ahead on the path shows up on screen, in the sky's coordinates
  const Q3 = new V();
  function aim(w, d, out, dx = 0, dy = 0) { bendJS(w, d, Q3); Q3.x += dx; Q3.y += dy; w.cam.updateMatrixWorld(); Q3.project(w.cam); return out.set(Q3.x * .889, Q3.y * .5); }

  // ================================================================ 1. ice: a raymarched crevasse with light behind the walls
  reg('eis', 'night', { half: true, speed: 9, glow: .55, exp: 1.05, *build(w) {
    const u = w.f = { uS: w.u.uS, uT: w.u.uT, uBass: w.u.uBass, uK: w.u.uK, uCam: { value: new THREE.Matrix3() }, uPos: { value: new V() }, uTan: { value: 1 }, uOpen: { value: 0 }, uIceC: { value: null }, uIceN: { value: null }, uIceM: { value: 1 }, uHas: { value: 0 } };
    w.ice = borrow(w, 'concrete_wet');
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat(u, `uniform sampler2D uIceC, uIceN; uniform float uIceM, uHas, uS, uT, uBass, uK, uTan, uOpen; uniform mat3 uCam; uniform vec3 uPos; varying vec2 vUv;
      ${NOISE}
      vec2 path(float z){ return vec2(sin(z * .055) * 2.6 + sin(z * .021) * 3., sin(z * .037 + 1.) * 1.4); }
      float facet(vec3 p){ // tilted planes folded into each other: hard crystalline edges
        float a = abs(fract(dot(p, vec3(.31, .17, .11))) - .5), b = abs(fract(dot(p, vec3(-.19, .29, .23)) + .37) - .5), c = abs(fract(dot(p, vec3(.07, -.23, .31)) + .71) - .5);
        return max(a, max(b, c)); }
      float wide(float z){ float exit = (1.02 - uK) * 300.; return 3.6 + uOpen * 1.2 + 1.3 * sin(z * .083) * sin(z * .031) + 16. * smoothstep(exit - 30., exit + 40., z - uS); }
      float map(vec3 p){
        vec2 q = p.xy - path(p.z); float R = wide(p.z); q.y *= .82;
        float d = R - length(q) - facet(p * .75) * 1.5 - facet(p * 2.3) * .45 - n3(p * 4.) * .08;
        float fl = q.y + 2.5 + .25 * n3(p * .8) - (R - 3.6) * -.8;                       // frozen river on the floor
        d = min(d, fl);
        vec3 c = vec3(q.x, q.y, p.z); vec2 cell = floor(vec2(c.x / 1.1, c.z / 2.3)); float h = h31(vec3(cell, 2.));   // icicles
        vec2 f = vec2(c.x - (cell.x + .5) * 1.1, c.z - (cell.y + .5) * 2.3) - (vec2(h, fract(h * 7.)) - .5) * .5;
        float len = .5 + 2.2 * fract(h * 13.), top = R - .5, y = clamp((c.y - (top - len)) / len, 0., 1.);
        float ic = length(f) - .2 * y * step(.55, h); ic = max(ic, (top - len) - c.y); if (h > .55) d = min(d, ic * .8);
        return d; }
      vec3 behind(vec3 p){ // lamps buried in the ice: cold turquoise, further on warm
        float n = n3(p * .16 + 3.), n2 = n3(p * .45);
        vec3 col = mix(vec3(.02, .42, .75), vec3(.08, .8, .62), n3(p * .07));
        col = mix(col, vec3(1., .46, .12), smoothstep(.62, .8, n3(p * .09 + 11.)) * smoothstep(.2, .6, uK));
        return col * pow(smoothstep(.42, .85, n), 2.) * (.6 + .8 * n2) * (1. + .45 * uBass); }
      vec3 skyc(vec3 r){ float h = r.y * 2.2 + .2; vec3 c = mix(vec3(.3, .22, .26), vec3(.008, .02, .07), smoothstep(0., .8, h));
        float a = n3(vec3(r.x * 5. + uT * .05, r.y * 1.2, 2.)); c += vec3(.04, .5, .3) * a * a * smoothstep(.1, .35, r.y) * smoothstep(.9, .3, r.y);
        c += vec3(.55, .32, .16) * pow(max(0., dot(r, normalize(vec3(.12, .08, 1.)))), 60.); return c; }
      void main(){
        vec2 p = (vUv * 2. - 1.) * vec2(1.778, 1.) * uTan;
        vec3 ro = vec3(path(uS) + uPos.xy, uS), r = uCam * normalize(vec3(p, -1.)); r.z = -r.z;
        float t = .1, d = 0.; bool hit = false;
        for (int i = 0; i < 90; i++) { d = map(ro + r * t); if (d < .004 * t) { hit = true; break; } t += d * .62; if (t > 120.) break; }
        if (!hit && t <= 120.) hit = true;
        vec3 fog = vec3(.012, .06, .11), col = skyc(r);
        if (hit) { vec3 q = ro + r * t, n = vec3(0.); float e = .012 + t * .001, ao = 0.;
          for (int i = 0; i < 5; i++) { vec3 k = i < 4 ? vec3(i == 0 || i == 3 ? 1. : -1., i > 1 ? 1. : -1., i == 1 || i == 3 ? 1. : -1.) : vec3(0.);
            float m = map(q + (i < 4 ? k * e : n * .7)); if (i < 4) { n += k * m; if (i == 3) n = normalize(n); } else ao = clamp(m / .7, 0., 1.); }
          float frost = 1.;
          if (uHas > 0.) {                                                                  // triplanar; the level follows the distance, so nothing shimmers
            vec3 bw = pow(abs(n), vec3(4.)); bw /= bw.x + bw.y + bw.z; float lod = log2(max(1., t * uTan * 1.3));
            vec2 ax = textureLod(uIceN, q.zy / 3.2, lod).xy * 2. - 1., ay = textureLod(uIceN, q.xz / 3.2, lod).xy * 2. - 1., az = textureLod(uIceN, q.xy / 3.2, lod).xy * 2. - 1.;
            n = normalize(n + uHas * .9 * (vec3(0., ax.y, ax.x) * bw.x + vec3(ay.x, 0., ay.y) * bw.y + vec3(az, 0.) * bw.z));
            vec3 ic = textureLod(uIceC, q.zy / 5.3, lod).rgb * bw.x + textureLod(uIceC, q.xz / 5.3, lod).rgb * bw.y + textureLod(uIceC, q.xy / 5.3, lod).rgb * bw.z;
            frost = mix(1., clamp(dot(ic, vec3(.2126, .7152, .0722)) / uIceM, .45, 1.8), uHas * .7); }
          vec3 L = normalize(vec3(.3, .8, .55)); float dif = max(0., dot(n, L)), fre = pow(1. - max(0., dot(n, -r)), 4.);
          vec3 ref = reflect(r, n);
          col = vec3(.008, .045, .085) * (.4 + ao) + vec3(.05, .17, .26) * dif * ao;
          col += (behind(q - n * 1.3) * 1.2 + behind(q + r * 3.) * .7) * (.55 + .45 * ao);
          col += fre * vec3(.18, .42, .55) * ao;
          col += pow(max(0., dot(ref, L)), 40.) * vec3(.8, .95, 1.) * .9 + pow(max(0., dot(ref, normalize(vec3(-.5, .1, 1.)))), 24.) * vec3(.2, .7, .8) * .6;
          col += smoothstep(.93, 1., n3(q * 14.)) * .35 * vec3(.7, .9, 1.) * smoothstep(14., 2., t);   // frost grains near the camera
          col *= frost;
          float exit = (1.02 - uK) * 300.; col += vec3(.9, .55, .35) * .35 * smoothstep(exit - 90., exit + 20., q.z - uS) * max(0., n.y * -.3 + .7);
          col = mix(fog + vec3(.02, .1, .14) * exp(-length(r.xy) * 3.), col, exp(-t * .022)); }
        // drifting snow
        for (int i = 0; i < 3; i++) { float z = 3. + float(i) * 4., ph = fract((uS + float(i) * 1.37) / 4.); vec2 g = p * (z - ph * 4. + 1.) * 2.2 + vec2(uT * .13 * float(i + 1), uT * .2);
          vec2 id = floor(g); float h = h31(vec3(id, float(i))); col += step(.9, h) * smoothstep(.13, 0., length(fract(g) - .5 - (vec2(h, fract(h * 9.)) - .5) * .5)) * .22 * sin(ph * 3.14) * vec3(.7, .85, 1.); }
        col *= 1. - .22 * smoothstep(.65, 1., uK);
        gl_FragColor = vec4(col, 1.); }`));
    m.frustumCulled = false; w.scene.add(m); yield;
  }, frame(w) {
    const u = w.f, c = w.cam; c.updateMatrixWorld(); u.uCam.value.setFromMatrix4(c.matrixWorld); u.uPos.value.copy(c.position).multiplyScalar(.6); u.uTan.value = Math.tan(c.fov * Math.PI / 360); u.uOpen.value = w.open;
    u.uS.value = w.s;
    const I = w.ice(); if (I) { u.uIceC.value = I.stC.value; u.uIceN.value = I.stN.value; u.uIceM.value = mean(I); u.uHas.value = I.stMix.value; }
    // the shader has its own path: look along it
    const z = w.s + 16, z0 = w.s, px = z => Math.sin(z * .055) * 2.6 + Math.sin(z * .021) * 3, py = z => Math.sin(z * .037 + 1) * 1.4;
    w.f.uCam.value.setFromMatrix4(M(0, 0, 0, c.rotation.x * .3, c.rotation.y * .3, c.rotation.z));
    const yaw = Math.atan2(px(z) - px(z0), 16) * .8, pit = Math.atan2(py(z) - py(z0), 16) * .8;
    u.uCam.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pit, -yaw, c.rotation.z, 'YXZ')));
  } });

  // ================================================================ 2. lanterns: a night canyon of paper lanterns, moon ahead
  reg('laternen', 'night', { len: 240, speed: 11, bend: [7, 1.5], exp: 1.05, glow: .6, widen: .18, *build(w) {
    const S = w.scene; S.fog = new THREE.FogExp2(C(0x140d24), .011);
    w.sk = sky(w, { top: 0x03040f, low: 0x2a1530, light: 0x6a5a88, size: .2, stars: .8, moon: 1 });
    lights(w, 0x2b3566, 0x3a1608, .9, 0x8fa4ff, .55, [-.4, .8, -.5]);
    // warm light of the lanterns on the walls, as emissive by height and rows (no real lamps needed)
    const rockGlow = `float row = .5 + .5 * sin(vQ.z * .42 + n3(vQ * .09) * 6.);
      totalEmissiveRadiance += vec3(1., .36, .09) * .14 * row * exp(-abs(vQ.y - 1.5) * .17) * (.6 + .8 * n3(vQ * .5)) * (1. + .25 * uBass) * step(abs(vQ.x), 19.)
        // with the real rock the lantern light follows its colour and relief
        * mix(1., clamp(dot(diffuseColor.rgb, vec3(.333)) * 20., .25, 2.2) * clamp(1. + 1.6 * normal.y, .3, 2.), uLit);`;
    const rock = std(w, { color: 0x4a3544, roughness: .95 }, { tex: `diffuseColor.rgb *= .55 + .55 * n3(vec3(vQ.x * .4, vQ.y * 2.6 + n3(vQ * .3) * 2., vQ.z * .4)) + .25 * n3(vQ * 3.);`, glow: rockGlow });
    echt(w, rock, 'rock_moss', { meter: 7, staerke: 1, normal: 2.4, farbe: .3, mischung: .6 });
    const slab = new THREE.BoxGeometry(12, 46, 10.6, 14, 44, 12); rough(slab, 2.6, .28, (d, x, y, z) => d.set(1, 0, 0).multiplyScalar(x > 0 ? 1 : -1)); yield;
    const face = []; inst(w, slab, rock, 48, (i, o) => { const s = i % 2 ? 1 : -1, j = i >> 1, x = 17.5 + rnd(2.5); face[i] = x - 6; o.position.set(s * x, 11 + rnd(6), -j * 10); o.rotation.y = s > 0 ? Math.PI : 0; });
    yield;
    // houses hanging in the walls: dark wood with paper windows
    const wood = std(w, { color: 0x2a140c, roughness: .8 }, { tex: `diffuseColor.rgb *= .7 + .6 * n3(vQ * vec3(9., 1.2, 9.));` });
    echt(w, wood, 'walnut', { meter: 3, staerke: .85, normal: 1 });
    const beam = (x, y, z, a, b, c) => [new THREE.BoxGeometry(a, b, c), M(x, y, z)];
    const house = merge([beam(0, 0, 0, 3.4, 3, 4.4), beam(.2, 1.75, 0, 4.8, .22, 5.6), beam(.6, -1.6, 0, 4, .18, 5), ...[-2.4, -1.2, 0, 1.2, 2.4].map(z => beam(2.5, -1, z, .1, 1.1, .1)), beam(2.5, -.45, 0, .14, .1, 5),
      ...[-2.2, 2.2].map(z => [new THREE.CylinderGeometry(.12, .12, 4, 6), M(1.6, -3.4, z, 0, 0, -.55)])]);
    const roofG = new THREE.CylinderGeometry(.2, 3.6, 1.1, 4, 1); roofG.rotateY(Math.PI / 4); roofG.scale(1.05, 1, 1.25);
    const roof = std(w, { color: 0x14101c, roughness: .6, metalness: .25 }, { tex: `diffuseColor.rgb *= .6 + .8 * step(.5, fract(vQ.z * 2.4));` });
    echt(w, roof, 'terracotta', { meter: 2.2, staerke: .8, normal: 1.4 });
    const paneG = merge([-1.3, 0, 1.3].map(z => [new THREE.PlaneGeometry(1, 1.5), M(1.72, .1, z, 0, Math.PI / 2, 0)]));
    const pane = flat(w, { color: C(0xffa648).multiplyScalar(.75) }, { tex: `diffuseColor.rgb *= (.35 + .75 * n3(floor(vQ * .7))) * step(.07, fract(vQ.z * 3.1)) * step(.07, fract(vQ.y * 2.6));` });
    const spots = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; const z = i * 9.2 + rnd(4), row = Math.round(z / 10) % 24; spots.push([s * (face[row * 2 + (s > 0 ? 1 : 0)] - .7), -1 + rnd(13), -row * 10 + rnd(3, -3), s]); }
    for (const [g, mat, dy] of [[house, wood, 0], [roofG, roof, 2.35], [paneG, pane, 0]]) inst(w, g, mat, spots.length, (i, o) => { const [x, y, z, s] = spots[i]; o.position.set(x, y + dy, z); o.rotation.y = s > 0 ? Math.PI : 0; });
    yield;
    // lanterns: ribbed paper, dark caps, a tassel; they sway and drift upwards at the end of the story
    const prof = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; prof.push(new THREE.Vector2(.28 + .5 * Math.sin(a) + .025 * (i % 2), -.72 + 1.44 * i / 14)); }
    const paperG = new THREE.LatheGeometry(prof, 20);
    const capG = merge([[new THREE.CylinderGeometry(.34, .34, .16, 12), M(0, .76, 0)], [new THREE.CylinderGeometry(.34, .34, .16, 12), M(0, -.76, 0)], [new THREE.CylinderGeometry(.02, .02, 1.1, 4), M(0, 1.35, 0)], [new THREE.ConeGeometry(.11, .7, 6), M(0, -1.2, 0)]]);
    const sway = `{ vec3 ip = instanceMatrix[3].xyz; float ph = ip.z * .7 + ip.x; transformed.x += sin(uT * .9 + ph) * .18 * (1. - transformed.y * .5); transformed.z += sin(uT * .7 + ph * 1.7) * .1;
      transformed.y += sin(uT * .6 + ph) * .12 + smoothstep(.7, 1., uK) * (uK - .7) * (30. + 30. * fract(ph * .37)) * step(.25, fract(ph * .61)) / length(instanceMatrix[1].xyz); }`;
    const paper = flat(w, {}, { sway, tex: `{ float ribs = .8 + .2 * smoothstep(.0, .5, abs(fract(atan(normalize(vec3(vQ.x, 0., 1.)).x) ) - .5));
        diffuseColor.rgb *= ribs * (.78 + .35 * n3(vQ * 6.)); }` });
    paper.map = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, '#6a3a22'); gr.addColorStop(.45, '#ffffff'); gr.addColorStop(.7, '#ffe2b0'); gr.addColorStop(1, '#7a4a2a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
      g.fillStyle = 'rgba(60,15,0,.35)'; for (let x = 0; x < 256; x += 16) g.fillRect(x, 0, 2, 128); for (let y = 6; y < 128; y += 9) g.fillRect(0, y, 256, 1.5);
      g.strokeStyle = 'rgba(70,10,0,.6)'; g.lineWidth = 4; for (const x of [40, 168]) { g.beginPath(); g.arc(x, 64, 18, 0, 7); g.moveTo(x - 12, 64); g.quadraticCurveTo(x, 44, x + 12, 66); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const cap = std(w, { color: 0x1a0d08, roughness: .5, metalness: .4 }, { sway });
    const lan = [], rows = [], cols = [0xff5a1f, 0xff8a2a, 0xe8321c, 0xffb347];
    for (let j = 0; j < 20; j++) { const z = -j * 12, y = 5.5 + rnd(4), n = 9; rows[j] = y; if (j % 4 !== 3) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * 21, sc = .75 + rnd(.2); lan.push([x, y + x * x * .0129 - 1.75 * sc, z + rnd(.2), sc, cols[(j + (i % 3 === 0)) % 4]]); } }
    for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1; lan.push([s * (5.5 + rnd(4.5)), -3.5 + rnd(6), -rnd(240), .55 + rnd(.55), cols[i % 4]]); }
    const capFree = merge([[new THREE.CylinderGeometry(.34, .34, .16, 12), M(0, .76, 0)], [new THREE.CylinderGeometry(.34, .34, .16, 12), M(0, -.76, 0)], [new THREE.ConeGeometry(.11, .7, 6), M(0, -1.2, 0)]]);
    const hung = lan.length - 50;
    for (const [g, mat, tint, from, to] of [[paperG, paper, 1, 0, lan.length], [capG, cap, 0, 0, hung], [capFree, cap, 0, hung, lan.length]]) inst(w, g, mat, to - from, (i, o, c) => { const [x, y, z, s, h] = lan[from + i]; o.position.set(x, y, z); o.scale.setScalar(s); if (tint) c.set(h).multiplyScalar(.95); });
    const rope = std(w, { color: 0x0c0806 });
    const curve = new THREE.QuadraticBezierCurve3(new V(-15, 2.9, 0), new V(0, -2.9, 0), new V(15, 2.9, 0));
    inst(w, new THREE.TubeGeometry(curve, 24, .035, 4), rope, 15, (i, o) => { const j = i + Math.floor(i / 3); o.position.set(0, rows[j], -j * 12); });
    yield;
    // water at the bottom: broken reflections of the lantern rows
    const water = flat(w, { color: 0xffffff }, { tex: `{ float rip = n3(vec3(vQ.x * .8, vQ.z * 3. + uT * .8, uT * .3)), col_ = n3(vec3(vQ.x * 1.6 + rip * 1.2, floor(vQ.z / 12.) * 3., 1.));
        vec3 base = vec3(.004, .006, .018) + vec3(.02, .012, .035) * rip;
        base += vec3(.75, .24, .05) * smoothstep(.62, .9, col_) * smoothstep(.35, .8, rip) * smoothstep(11., 6., abs(vQ.x)) * (1. + .3 * uBass);
        base += vec3(.25, .25, .42) * smoothstep(.72, .95, n3(vec3(vQ.x * 3., vQ.z * 7. - uT, 2.))) * exp(-abs(vQ.x) * .3);
        diffuseColor.rgb = base; }` });
    const wg = new THREE.PlaneGeometry(30, 12.05, 1, 12); wg.rotateX(-Math.PI / 2);
    inst(w, wg, water, 20, (i, o) => o.position.set(0, -6.5, -i * 12));
    points(w, dots(w, .22, .8, { sway: 'transformed.y += sin(uT * .4 + position.x * 3.) * .6; transformed.x += sin(uT * .3 + position.z) * .5;' }), 260, (i, p, c) => { p.set(rnd(10, -10), rnd(12, -5), -rnd(240)); c.set(0xffb060).multiplyScalar(.4 + rnd(.8)); });
  }, frame(w, k) {
    aim(w, 220, w.sk.uPos.value, 26 - 26 * smooth(.55, .95, k), 34 + 14 * smooth(.7, 1, k));
    w.sk.uSize.value = .2 + .12 * smooth(.7, 1, k);
    w.u.uLit.value = w.stoff[0]?.userData.stoff.U?.stMix.value ?? 0;
  } });

  // open tube segment seen from inside, z from -len/2 to len/2
  const tube = (r, len, radial, along) => { const g = new THREE.CylinderGeometry(r, r, len, radial, along, true); g.rotateX(Math.PI / 2); return g; };
  const inward = (d, x, y) => d.set(x, y, 0).normalize().negate();

  // ================================================================ 3. reef: a coral cave that opens into the light
  reg('riff', 'liquid', { len: 240, speed: 10, bend: [6, 2.5], exp: 1.1, glow: .55, *build(w) {
    const S = w.scene; S.fog = new THREE.FogExp2(C(0x052a3a), .018);
    w.sk = sky(w, { top: 0x0a4a66, low: 0x021520, light: 0x9ff2e0, size: .12, pow: .8 });
    lights(w, 0x4fb8d0, 0x1a0c20, 1.0, 0xbdf6ff, 1.7, [.25, 1, .3]);
    const caustic = `float ca = 1. - abs(n3(vec3(vQ.x * .7 + uT * .25, vQ.z * .7, uT * .3)) * 2. - 1.); float cb = 1. - abs(n3(vec3(vQ.x * .8 - uT * .2, vQ.z * .8 + 9., uT * .25)) * 2. - 1.);
      totalEmissiveRadiance += vec3(.12, .5, .5) * pow(ca * cb, 5.) * .55 * smoothstep(-5., 4., vQ.y);`;
    const rockM = std(w, { color: 0x7a6a70, roughness: .95, side: THREE.DoubleSide }, { glow: caustic, tex: `float p1 = n3(vQ * .55), p2 = n3(vQ * 2.3 + 4.);
      diffuseColor.rgb = mix(vec3(.07, .06, .08), vec3(.2, .15, .14), p1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .1, .2), smoothstep(.6, .75, n3(vQ * .8 + 7.)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .26, .2), smoothstep(.62, .78, n3(vQ * .45 + 21.))); diffuseColor.rgb *= .5 + p2;` });
    echt(w, rockM, 'rock_moss', { meter: 8, staerke: .85, normal: 1.8, mischung: .6 });
    // the wall is one function of angle and depth (repeating every 240), so pieces meet exactly and corals can stand on it
    const wallR = (a, z) => { z = ((z % 240) + 240) % 240; const c = Math.cos(a) * 3.6, n = Math.sin(a) * 3.6, f = z => vn(c, n, z * .32) + .5 * vn(c * 2.4, n * 2.4, z * .8) - .75;
      return 11.5 - 5 * lerp(f(z), f(z - 240), smooth(216, 240, z)); };
    for (let i = 0; i < 10; i++) { const g = tube(1, 24, 72, 16), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) { const an = Math.atan2(p.getY(j), p.getX(j)), r = wallR(an, -i * 24 - 12 + p.getZ(j)); p.setXYZ(j, Math.cos(an) * r, Math.sin(an) * r, p.getZ(j)); }
      g.computeVertexNormals(); inst(w, g, rockM, 1, (k, o) => o.position.z = -i * 24 - 12); if (i % 3 === 2) yield; }
    // corals: branching, brain, fans, tube sponges, grass
    const branch = () => { const parts = []; const grow = (a, dir, len, r, depth) => { const b = a.clone().addScaledVector(dir, len); parts.push([...stab(a, b, r, r * .7, 6), 0xffffff]);
      if (!depth) { parts.push([new THREE.SphereGeometry(r * .95, 6, 4), M(b.x, b.y, b.z), 0xffffff]); return; }
      for (let i = 0; i < 3; i++) grow(b, dir.clone().add(new V(rnd(.9, -.9), rnd(.5, -.2), rnd(.9, -.9))).normalize(), len * .75, r * .68, depth - 1); };
      grow(new V(), new V(0, 1, 0), .9, .2, 3); return merge(parts); };
    const brain = new THREE.IcosahedronGeometry(1, 5); rough(brain, .35, 1.6, (d, x, y, z) => d.set(x, y, z).normalize());
    const fan = (() => { const parts = []; const rib = (a, ang, len, depth) => { const b = a.clone().add(new V(Math.sin(ang) * len, Math.cos(ang) * len, rnd(.08, -.08))); parts.push([...stab(a, b, .035 + depth * .015, .025 + depth * .01, 4), 0xffffff]);
      if (depth) { rib(b, ang - .28 - rnd(.15), len * .82, depth - 1); rib(b, ang + .28 + rnd(.15), len * .82, depth - 1); } };
      rib(new V(), -.35, .65, 4); rib(new V(), .35, .65, 4); return merge(parts); })();
    const sponge = merge([0, 1, 2, 3, 4].flatMap(i => { const h = rnd(2, .9), x = rnd(.35, -.35), z = rnd(.35, -.35), m = M(x, h / 2, z, z * .7, 0, -x * .7);
      return [[new THREE.CylinderGeometry(.26, .14, h, 10, 1, true), m, 0xffffff], [new THREE.TorusGeometry(.25, .06, 6, 12), m.clone().multiply(M(0, h / 2, 0, Math.PI / 2)), 0xfff0c0]]; }).concat([[new THREE.IcosahedronGeometry(.9, 1), M(0, -.1, 0, 0, 0, 0, 1, .55, 1), 0x605058]]));
    const blade = merge([0, 1, 2, 3, 4, 5, 6].map(i => { const g = new THREE.ConeGeometry(.09, rnd(2.6, 1.2), 4, 6); g.translate(0, g.parameters.height / 2, 0); return [g, M(rnd(.6, -.6), 0, rnd(.6, -.6), rnd(.3, -.3), 0, rnd(.3, -.3)), 0xffffff]; }));
    yield;
    const sway = a => `{ float ph = instanceMatrix[3].x * 3. + instanceMatrix[3].z; float h = max(0., transformed.y); transformed.x += sin(uT * 1.1 + ph + h) * h * h * ${a}; transformed.z += cos(uT * .8 + ph + h * 1.3) * h * h * ${a} * .7; }`;
    const coralTex = `diffuseColor.rgb *= .65 + .7 * n3(vQ * 7.);`;
    const tipGlow = `totalEmissiveRadiance += diffuseColor.rgb * (.2 + .12 * n3(vQ * 1.7) * (1. + 1.4 * uBass));`;
    const put = (geo, mat, n, cols, smin, smax, sink = .35) => inst(w, geo, mat, n, (i, o, c) => { const a = rnd(6.283), z = -(i + rnd(.9)) * 240 / n, sc = rnd(smax, smin);
      let r = 0; for (const [da, dz] of [[0, 0], [.07, 0], [-.07, 0], [0, .8], [0, -.8]]) r = Math.max(r, wallR(a + da / 1, z + dz));   // the deepest spot under the foot
      o.position.set(Math.cos(a) * (r + sink), Math.sin(a) * (r + sink), z); o.quaternion.setFromUnitVectors(new V(0, 1, 0), new V(-Math.cos(a), -Math.sin(a), rnd(.3, -.3)).normalize()); o.rotateY(rnd(6.28)); o.scale.setScalar(sc); c.set(cols[i % cols.length]); });
    const mk = (o, s) => std(w, { vertexColors: true, roughness: .7, side: THREE.DoubleSide }, { tex: coralTex, glow: tipGlow, sway: s });   // thin and overlapping: left painted, the maps cost more than they show
    put(branch(), mk(0, sway('.012')), 120, [0xff5a6e, 0xff8c42, 0xd94f9a, 0xf2c14e], .9, 2.1); yield;
    put(brain, echt(w, std(w, { roughness: .8 }, { glow: caustic, tex: `diffuseColor.rgb *= .45 + .9 * smoothstep(.3, .6, abs(fract(n3(vQ * 2.2) * 5.) - .5) * 2.);` }), 'rock_moss', { meter: 1.6, staerke: .7, normal: 1.6, objekt: true }), 44, [0x8a9a3a, 0x4a8a78, 0xb08050, 0x7a5aa0], .6, 1.8, 0);
    put(fan, mk(0, sway('.035')), 70, [0xc03060, 0x9040c0, 0xff7040], 1, 2.2); yield;
    put(sponge, mk(0, sway('.02')), 54, [0xf0a020, 0x30b0c0, 0xe05080], .9, 1.8, .6);
    put(blade, mk(0, sway('.07')), 90, [0x2f8a4a, 0x6aa030, 0x1f7a6a], .7, 1.4); yield;
    // fish: a school that keeps a little ahead
    const fish = merge([[new THREE.SphereGeometry(.22, 10, 8), M(0, 0, 0, 0, 0, 0, .4, .8, 1.9), 0xffffff], [new THREE.ConeGeometry(.2, .35, 4), M(0, 0, .55, -Math.PI / 2, 0, 0, .15, 1, 1), 0xd0d0d0]]);
    w.fish = new THREE.InstancedMesh(fish, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .5, emissive: 0x123038 }), 70); w.fish.frustumCulled = false; S.add(w.fish);
    w.fishD = Array.from({ length: 70 }, (_, i) => { w.fish.setColorAt(i, C(i % 9 ? 0xffc23a : 0x4ad8ff)); return [rnd(2.6, -2.6), rnd(1.6, -1.6), rnd(7, -7), rnd(6.28), rnd(1.3, .7)]; });
    // bubbles and drifting plankton
    points(w, dots(w, .14, .7, { sway: 'transformed.y += sin(uT * .5 + position.x * 4.) * .5; transformed.x += sin(uT * .33 + position.z * 2.) * .4;' }), 900, (i, p, c) => { p.set(rnd(9, -9), rnd(8, -8), -rnd(240)); c.set(0x9fe8ff).multiplyScalar(.2 + rnd(.6)); });
    // light shafts through holes in the roof
    const shaft = flat(w, { color: 0x6fe8e0, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false },
      { tex: `diffuseColor.a *= smoothstep(0., .9, n3(vec3(vQ.x * 1.4, vQ.z * .5, uT * .5))) * smoothstep(-9., 9., vQ.y) * smoothstep(4., 30., vD) * smoothstep(170., 60., vD);` });
    const sg = new THREE.CylinderGeometry(.7, 3, 22, 14, 1, true);
    inst(w, sg, shaft, 8, (i, o) => { o.position.set((i % 2 ? 1 : -1) * rnd(5, 1.5), 2, -i * 30 - rnd(8)); o.rotation.z = -.35; o.scale.setScalar(rnd(1.2, .7)); });
  }, frame(w, k, t) {
    const exit = (.9 - k) * 320, out = smooth(.6, .95, k);
    w.u.uFlareAt.value = exit; w.u.uFlare.value = 5 * smooth(.55, .7, k);
    aim(w, 160, w.sk.uPos.value, 0, 8 + 30 * out); w.sk.uSize.value = .1 + .3 * out; w.sk.uPow.value = .55 + .3 * out;
    w.sk.uTop.value.set(0x0a4a66).lerp(C(0x2fb8c8), out); w.sk.uLow.value.set(0x021520).lerp(C(0x0a4a68), out); w.scene.fog.color.set(0x052a3a).lerp(C(0x12667c), out);
    const O_ = O; for (let i = 0; i < 70; i++) { const [x, y, z, ph, sc] = w.fishD[i], d = 15 + z + Math.sin(t * .13) * 5; bendJS(w, d, P); const s = Math.sin(t * .4 + ph);
      O_.position.set(P.x + x + s * 1.1 + Math.sin(t * .21) * 2.5, P.y + y + Math.cos(t * .5 + ph) * .4, -d); O_.rotation.set(0, -Math.cos(t * .4 + ph) * .45 + Math.sin(t * 9 + ph) * .1, 0); O_.scale.setScalar(sc * .8); O_.updateMatrix(); w.fish.setMatrixAt(i, O_.matrix); }
    w.fish.instanceMatrix.needsUpdate = true;
  } });

  // ================================================================ 4. instrument: through a huge wind instrument, wood, then brass, then the bell
  reg('instrument', 'sun', { len: 240, speed: 10, bend: [5, 2], exp: .66, glow: .22, widen: .12, *build(w) {
    const S = w.scene; S.fog = new THREE.FogExp2(C(0x1c0d05), .013); S.environment = scene.environment; S.environmentIntensity = .15;
    w.sk = sky(w, { top: 0x2a0f06, low: 0x120602, light: 0xffc874, size: .1, pow: .9 });
    lights(w, 0xffd9a0, 0x301408, .35, 0xfff0d0, .6, [-.5, .6, .6]);
    w.lamp = [new THREE.PointLight(0xffb060, 75, 60, 1.8), new THREE.PointLight(0xffd8a0, 100, 90, 1.8)]; w.lamp.forEach(l => S.add(l));
    w.u.uFront = { value: 100 };
    Object.assign(w.u, { uWood: { value: null }, uBrush: { value: null }, uWoodM: { value: 1 }, uBrushM: { value: 1 }, uHas: { value: 0 } }); w.wood = borrow(w, 'walnut'); w.brush = borrow(w, 'steel_brushed');
    const FRONT = 'float br = smoothstep(-.4, .4, vD - uFront + (n3(vQ * .6) - .5) * 1.5);';
    const bore = std(w, { color: 0xffffff, roughness: .4, side: THREE.BackSide }, { tex: `${FRONT}
      float a = atan(vQ.y, vQ.x); float g = n3(vec3(a * 9., vQ.z * .12, 1.)); float ring = fract(a * 9. + g * 5. + n3(vec3(a * 3., vQ.z * .5, 0.)) * 2.);
      vec3 wood = mix(vec3(.17, .06, .018), vec3(.36, .15, .045), smoothstep(.0, .5, ring) * smoothstep(1., .6, ring)) * (.6 + .5 * n3(vec3(a * 60., vQ.z * 1.5, 3.))) * (.8 + .4 * g);
      vec3 brass = vec3(.5, .31, .11) * (.75 + .5 * n3(vec3(a * 110., vQ.z * .25, 5.))) * (.8 + .35 * n3(vQ * 3.2));
      brass = mix(brass, vec3(.1, .17, .11), smoothstep(.62, .85, n3(vQ * 1.6 + 9.)) * .6);
      brass *= .72 + .28 * smoothstep(.0, .12, abs(fract(vQ.z * .5) - .5));
      brass *= .86 + .14 * smoothstep(.1, .4, abs(fract(a * 14.3239) - .5));
      if (uHas > 0.) { vec2 g0 = vec2(vQ.z / 9., a * 1.90986), gx = dFdx(g0), gy = dFdy(g0); gx.y -= 12. * floor(gx.y / 12. + .5); gy.y -= 12. * floor(gy.y / 12. + .5);   // twelve tiles round the bore, no seam
        float wl = dot(textureGrad(uWood, g0, gx, gy).rgb, vec3(.2126, .7152, .0722)) / uWoodM, bl = dot(textureGrad(uBrush, g0.yx * 2., gx.yx * 2., gy.yx * 2.).rgb, vec3(.2126, .7152, .0722)) / uBrushM;
        wood *= mix(1., clamp(wl, .35, 2.), uHas * .85); brass *= mix(1., clamp(bl, .5, 1.6), uHas * .8); }
      diffuseColor.rgb = mix(wood, brass, br);`, metal: `metalnessFactor = br; roughnessFactor = mix(.45, .46 + .25 * n3(vQ * 4.), br);` });
    inst(w, tube(9, 8.02, 64, 1), bore, 30, (i, o) => o.position.z = -i * 8);
    const u = w.u, patchFront = m => { const prev = m.onBeforeCompile; m.onBeforeCompile = sh => { prev(sh); sh.uniforms.uFront = u.uFront; sh.fragmentShader = 'uniform float uFront, uWoodM, uBrushM, uHas; uniform sampler2D uWood, uBrush;\n' + sh.fragmentShader; }; return m; };
    patchFront(bore);
    // joints: brass bands with rivets every 16 units, thin wooden-era silver rings between them
    const band = [[new THREE.TorusGeometry(8.85, .28, 10, 96), M(), 0xffffff], [new THREE.TorusGeometry(8.9, .14, 8, 96), M(0, 0, .65), 0xffffff], [new THREE.TorusGeometry(8.9, .14, 8, 96), M(0, 0, -.65), 0xffffff]];
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; band.push([new THREE.SphereGeometry(.16, 8, 6), M(Math.cos(a) * 8.6, Math.sin(a) * 8.6, 0), 0xffffff]); }
    const gold = std(w, { color: 0xd9a552, metalness: 1, roughness: .38, vertexColors: true }, { tex: `diffuseColor.rgb *= .75 + .4 * n3(vQ * 3.);` });
    echt(w, gold, 'steel_brushed', { meter: 2.4, staerke: .7, normal: .7 });
    inst(w, merge(band), gold, 15, (i, o) => o.position.z = -i * 16 - 4); yield;
    // keys: felt pad, cup, pearl button, a rod along the wall; the pads lift softly with the bass
    const lift = `{ float ph = instanceMatrix[3].z * .31 + instanceMatrix[3].x; transformed.y += (.12 + .5 * uBass) * (.5 + .5 * sin(uBeat * 1.5708 + ph)) ; }`;
    const silver = std(w, { color: 0xe8e2d4, metalness: 1, roughness: .22, vertexColors: true }, { sway: lift });
    echt(w, silver, 'steel_brushed', { meter: 2, staerke: .6, normal: .6, objekt: true });
    const cupG = merge([[new THREE.CylinderGeometry(1.15, 1.3, .35, 28), M(0, .55, 0), 0xffffff], [new THREE.SphereGeometry(1.1, 24, 8, 0, 6.283, 0, 1.2), M(0, .25, 0, 0, 0, 0, 1, .55, 1), 0xf0d090], [new THREE.CylinderGeometry(.16, .16, 2.2, 8), M(1.9, .75, 0, 0, 0, Math.PI / 2), 0xffffff]]);
    const pearlG = merge([[new THREE.SphereGeometry(.5, 16, 10), M(0, .95, 0, 0, 0, 0, 1, .4, 1), 0xffffff]]);
    const pearl = std(w, { color: 0xf4ece0, roughness: .12, metalness: .2, vertexColors: true }, { sway: lift, tex: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .75, .8), n3(vQ * 4.) * .5);` });
    const chimneyG = merge([[new THREE.TorusGeometry(1.25, .22, 10, 32), M(0, .12, 0, Math.PI / 2), 0xffffff], [new THREE.CylinderGeometry(.14, .14, 9, 8), M(2.9, .35, 0, Math.PI / 2), 0xffffff],
      [new THREE.CylinderGeometry(.3, .3, .7, 10), M(2.9, .35, 3.6, Math.PI / 2), 0xffffff], [new THREE.CylinderGeometry(.3, .3, .7, 10), M(2.9, .35, -3.6, Math.PI / 2), 0xffffff]]);
    const hole = flat(w, { color: C(0xffb45a).multiplyScalar(1.3) }, { tex: `diffuseColor.rgb *= .25 + .75 * n3(vQ * .9 + uT * .15);` });
    const holeG = new THREE.CircleGeometry(1.15, 28); holeG.rotateX(-Math.PI / 2); holeG.translate(0, .06, 0);
    const spots = Array.from({ length: 40 }, (_, i) => [[-.5, 3.7, .6, 2.6, -2.2][i % 5] + rnd(.15, -.15), -i * 6 - rnd(2), rnd(1.15, .85)]);
    for (const [g, m] of [[cupG, silver], [pearlG, pearl], [chimneyG, gold], [holeG, hole]]) inst(w, g, m, spots.length, (i, o) => { const [a, z, s] = spots[i]; o.position.set(Math.cos(a) * 8.9, Math.sin(a) * 8.9, z); o.rotation.z = a + Math.PI / 2; o.scale.setScalar(s); });
    yield;
    // valve slides: bent brass tubes crossing overhead and along the floor
    const slide = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(-9, 1, 0), new V(-6.4, 3.8, 0), new V(-2, 6.2, 0), new V(2, 6.2, 0), new V(6.4, 3.8, 0), new V(9, 1, 0)]), 60, .55, 14);
    inst(w, merge([[slide, M(), 0xffffff], [new THREE.TorusGeometry(.66, .16, 8, 20), M(0, 6.3, 0, 0, Math.PI / 2), 0xffe0a0], [new THREE.TorusGeometry(.66, .16, 8, 20), M(-4.2, 5.1, 0, -.75, Math.PI / 2), 0xffe0a0]]), gold, 7, (i, o) => { o.position.z = -i * 34 - 12; o.rotation.z = [0, 2.7, -2.4, .5, 3.14, -.6, 2][i]; });
    // dust in the breath
    points(w, dots(w, .1, .75, { sway: 'transformed.x += sin(uT * .5 + position.z) * .6; transformed.y += sin(uT * .37 + position.x * 2.) * .6;' }), 700, (i, p, c) => { p.set(rnd(7, -7), rnd(7, -7), -rnd(240)); c.set(0xffd080).multiplyScalar(.2 + rnd(.7)); });
  }, frame(w, k) {
    const W = w.wood(), B = w.brush(); if (W && B) { w.u.uWood.value = W.stC.value; w.u.uBrush.value = B.stC.value; w.u.uWoodM.value = mean(W); w.u.uBrushM.value = mean(B); w.u.uHas.value = Math.min(W.stMix.value, B.stMix.value); }
    w.u.uFront.value = (.34 - k) * 320 + 6;
    const bell = smooth(.62, .8, k); w.u.uFlareAt.value = (1.03 - k) * 320 * .7 + 22; w.u.uFlare.value = 9 * bell; w.sk.uStars.value = 1.4 * bell;
    aim(w, 200, w.sk.uPos.value); w.sk.uSize.value = .07 + .2 * smooth(.65, 1, k); w.sk.uPow.value = .6 + .2 * smooth(.7, 1, k);
    bendJS(w, 16, w.lamp[0].position).x -= 2; w.lamp[0].position.y += 3; bendJS(w, 62, w.lamp[1].position);
    w.scene.fog.color.set(0x1c0d05).lerp(C(0x6a3a18), .7 * smooth(.7, 1, k));
  } });

  // a thing that does not stream: it waits d ahead on the path
  const hold = (w, obj, d, dx = 0, dy = 0) => { bendJS(w, d, obj.position); obj.position.x += dx; obj.position.y += dy; };

  // ================================================================ 5. whale: through the ribs of a glass whale in the deep, out through its mouth
  reg('wal', 'night', { len: 240, speed: 9, bend: [6, 3.5], exp: 1.05, glow: .75, widen: .15, *build(w) {
    const S = w.scene; S.fog = new THREE.FogExp2(C(0x040b1e), .0105); S.environment = scene.environment; S.environmentIntensity = .5;
    w.sk = sky(w, { top: 0x0a1c40, low: 0x01030c, light: 0x6fb8e8, size: .1, pow: .6 });
    lights(w, 0x6090d0, 0x200a28, .55, 0xbfe0ff, 1.1, [.3, 1, .4]);
    w.heartLight = new THREE.PointLight(0xff5a6a, 300, 80, 1.7); S.add(w.heartLight);
    const glass = std(w, { color: 0xbfe4ff, roughness: .1, metalness: .35, transparent: true, opacity: .86 }, {
      tex: `float fr = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.6); diffuseColor.a = .3 + .65 * fr;`,
      glow: `totalEmissiveRadiance += vec3(.05, .22, .38) * pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2) + vec3(.02, .1, .16) * smoothstep(.55, .9, n3(vQ * 1.3));` });
    echt(w, glass, 'concrete_raw', { meter: 2.6, staerke: .75, normal: 1.5, mischung: .6 });
    // a rib: a tapered bone arching from the belly to the spine, mirrored
    const rib = s => { const c = new THREE.CatmullRomCurve3([new V(s * 1.6, -8.2, .6), new V(s * 7, -6.2, .3), new V(s * 9.6, -.5, -.4), new V(s * 8, 5.6, -.9), new V(s * 3.8, 8.6, -.3), new V(s * .7, 9, 0)]);
      const g = new THREE.TubeGeometry(c, 60, .55, 12), p = g.attributes.position, q = new V(), m = new V();
      for (let i = 0; i <= 60; i++) { c.getPointAt(i / 60, m); const f = .3 + .85 * Math.sin(Math.PI * (.12 + .84 * i / 60)); for (let j = 0; j <= 12; j++) { const k = i * 13 + j; q.fromBufferAttribute(p, k).sub(m).multiplyScalar(f).add(m); p.setXYZ(k, q.x, q.y, q.z); } }
      g.computeVertexNormals(); return g; };
    const ribs = merge([[rib(1), M()], [rib(-1), M()]]);
    inst(w, ribs, glass, 30, (i, o) => { o.position.z = -i * 8; const s = 1 + .07 * Math.sin(i / 30 * 6.283 * 2); o.scale.set(s, s, 1); }); yield;
    const vert = merge([[new THREE.CylinderGeometry(1.05, 1.05, 2.6, 16), M(0, 9.1, 0, Math.PI / 2)], [new THREE.ConeGeometry(.55, 3.4, 8), M(0, 11, .3, .45)],
      [new THREE.TorusGeometry(1.1, .22, 8, 20), M(0, 9.1, 1.3)], [new THREE.CylinderGeometry(.2, .42, 5, 8), M(0, 9.1, 0, 0, 0, Math.PI / 2)]]);
    inst(w, vert, glass, 60, (i, o) => o.position.z = -i * 4);
    // small lights along the spine, the whale's nerves
    points(w, dots(w, .8, .9, { tex: 'diffuseColor.rgb *= (.55 + .45 * sin(vQ.z * .2 - uT * 2.)) * (1. + .8 * uBass);' }), 120, (i, p, c) => { p.set(0, 7.9, -i * 2); c.set(i % 7 ? 0x3ad8ff : 0xff7ab8).multiplyScalar(.7); });
    // glass skin with faint seams, open below towards the sea floor
    const skin = flat(w, { color: 0x4aa8d8, transparent: true, opacity: .5, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending }, {
      tex: `float a = atan(vQ.y, vQ.x); float seam = smoothstep(.93, 1., abs(sin(a * 11. + n3(vQ * .2) * 3.))) + smoothstep(.95, 1., abs(sin(vQ.z * .39 + a * 2.)));
        diffuseColor.a *= (.035 + .13 * seam + .09 * smoothstep(.55, .9, n3(vQ * .35 + vec3(0., 0., uT * .15)))) * smoothstep(3., 16., vD);` });
    inst(w, tube(11, 8.02, 48, 2), skin, 30, (i, o) => o.position.z = -i * 8); yield;
    // outside: the deep, with jellyfish and the floor far below
    const bell = new THREE.SphereGeometry(1, 20, 10, 0, 6.283, 0, 1.7);
    const tent = merge([[bell, M()], ...Array.from({ length: 7 }, (_, i) => [new THREE.CylinderGeometry(.025, .005, 3.2, 4, 6, true), M(Math.cos(i) * .6, -1.7, Math.sin(i) * .6)])]);
    const jelly = flat(w, { transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }, {
      sway: `{ float ph = instanceMatrix[3].z + instanceMatrix[3].x; float p = sin(uT * 1.3 + ph); transformed.xz *= 1. + .14 * p * step(-.3, transformed.y); transformed.x += sin(uT * 1.1 + transformed.y * 2. + ph) * .18 * max(0., -transformed.y); transformed.y += p * .25; }` });
    inst(w, tent, jelly, 24, (i, o, c) => { const s = i % 2 ? 1 : -1; o.position.set(s * rnd(34, 14), rnd(14, -9), -i * 10 - rnd(8)); o.scale.setScalar(rnd(2.2, .8)); c.set([0x7a5ad8, 0x2fb0c8, 0xd86aa8][i % 3]).multiplyScalar(.6); });
    const floorG = new THREE.PlaneGeometry(130, 24, 60, 12); floorG.rotateX(-Math.PI / 2); { const p = floorG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = p.getZ(i) / 24 * 6.283; p.setY(i, 5 * (vn(x * .16, Math.cos(a) * 1.6, Math.sin(a) * 1.6) - .5) + 2 * (vn(x * .5, Math.cos(a) * 4, Math.sin(a) * 4) - .5)); } floorG.computeVertexNormals(); }
    inst(w, floorG, echt(w, std(w, { color: 0x182844, roughness: 1 }, { glow: `totalEmissiveRadiance += vec3(.03, .2, .22) * smoothstep(.78, .92, n3(vQ * .6));` }), 'rock_moss', { meter: 10, staerke: 1, normal: 1.6 }), 10, (i, o) => o.position.set(0, -22, -i * 24));
    points(w, dots(w, .18, .65, { sway: 'transformed.y += sin(uT * .3 + position.x) * .8;' }), 1300, (i, p, c) => { p.set(rnd(28, -28), rnd(16, -16), -rnd(240)); c.set(0x9ac8ff).multiplyScalar(.15 + rnd(.6)); });
    const ray = flat(w, { color: 0x9adcf0, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }, { tex: `diffuseColor.a *= smoothstep(.66, .86, uK) * smoothstep(.15, .9, n3(vec3(vQ.x * .7, vQ.z * .4, uT * .3))) * smoothstep(-14., 12., vQ.y) * smoothstep(8., 40., vD) * smoothstep(170., 70., vD);` });
    inst(w, new THREE.CylinderGeometry(.6, 4, 34, 12, 1, true), ray, 10, (i, o) => { o.position.set((i % 2 ? 1 : -1) * rnd(14, 3), 5, -i * 24 - rnd(10)); o.rotation.z = -.3; });
    // the heart, far ahead
    const hg = new THREE.IcosahedronGeometry(2.2, 4); rough(hg, .9, .7, (d, x, y, z) => d.set(x, y, z).normalize()); hg.scale(.85, 1, .8);
    w.heart = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0x501020, emissive: 0xff2a4a, emissiveIntensity: 1, roughness: .2, metalness: .3 }));
    const veins = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, c = new THREE.CatmullRomCurve3([new V(Math.cos(a), Math.sin(a), 0), new V(Math.cos(a + .5) * 4, Math.sin(a + .5) * 4, rnd(1.5, -1.5)), new V(Math.cos(a) * 11, Math.sin(a) * 11, 0)]); veins.push([new THREE.TubeGeometry(c, 20, .12, 6), M()]); }
    w.heart.add(new THREE.Mesh(merge(veins), new THREE.MeshStandardMaterial({ color: 0x6090b0, emissive: 0x38101c, roughness: .2, metalness: .4 })));
    S.add(w.heart);
  }, frame(w, k, t) {
    const near = smooth(.0, .62, k), past = smooth(.62, .72, k);                  // the heart comes closer, then slides beneath us
    const d = lerp(95, 24, near) - 20 * past;
    hold(w, w.heart, d, 0, -past * 9); hold(w, w.heartLight, d - 4, 0, -past * 6);
    const beat = Math.pow(1 - (STREAM.beat() / 2 % 1), 4); w.heart.scale.setScalar(1 + .07 * beat + .08 * w.bass); w.heart.rotation.y = t * .2; w.heart.material.emissiveIntensity = .55 + .5 * w.bass + .2 * beat; w.heartLight.intensity = (200 + 250 * w.bass) * (1 - past);
    const exit = (1.02 - k) * 290; w.u.uFlareAt.value = exit; w.u.uFlare.value = 4 * smooth(.68, .82, k);
    const out = smooth(.68, .95, k);
    aim(w, 180, w.sk.uPos.value, 0, 40 * out); w.sk.uSize.value = .08 + .22 * out; w.sk.uPow.value = .5 + .2 * out; w.exp = 1.05 - .3 * out;
    w.sk.uTop.value.set(0x0a1c40).lerp(C(0x1c5c90), out); w.scene.fog.color.set(0x040b1e).lerp(C(0x0a2c50), out);
  } });

  // ================================================================ 6. forest: a tunnel of arching trees, fireflies, moonlit mist, a clearing
  reg('wald', 'night', { len: 240, speed: 9, bend: [8, 1.6], exp: 1.15, glow: .8, widen: .2, *build(w) {
    const S = w.scene; S.fog = new THREE.FogExp2(C(0x12303a), .017);
    w.sk = sky(w, { top: 0x030a18, low: 0x12303a, light: 0x9ac8d0, size: .16, stars: .7, moon: 1, pow: .8 });
    lights(w, 0x3a6a7a, 0x0c1408, .8, 0xbfd8ff, 1.5, [.15, .7, -.7]);
    const bark = std(w, { color: 0xffffff, roughness: .95, vertexColors: true }, { tex: `{ float r = n3(vec3(atan(vQ.y, vQ.x) * 40., vQ.z * 3.5, vQ.y * .7)); r = mix(r, .55, uLit * .9); diffuseColor.rgb = mix(vec3(.028, .018, .014), vec3(.13, .09, .06), smoothstep(.35, .75, r));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .13, .045), smoothstep(.55, .75, n3(vQ * 1.1)) ); diffuseColor.rgb *= 1. + 1.3 * uLit; }`,
      glow: `totalEmissiveRadiance += diffuseColor.rgb * .22 * uLit;` });                     // with the real bark a little fill light, the moon stands behind the trunks
    echt(w, bark, 'bark_oak', { meter: 2.4, staerke: .95, normal: 2.2, farbe: .35 });
    const crowns = [], tree = v => { const parts = [], tips = []; crowns[v] = tips; const limb = (pts, r0, r1, n) => { const c = new THREE.CatmullRomCurve3(pts); let a = c.getPoint(0); for (let i = 1; i <= n; i++) { const b = c.getPoint(i / n); if (b.y > 1.5) tips.push(b); parts.push([...stab(a, b, lerp(r0, r1, (i - 1) / n), lerp(r0, r1, i / n), 9), 0xffffff]); a = b; } return c; };
      const trunk = limb([new V(9.5 + v, -6, 0), new V(8.6, -1, rnd(1, -1)), new V(8.8 - v * .5, 3.5, rnd(1.5, -1.5)), new V(5.6, 7.4 + v * .4, rnd(2, -2)), new V(1, 8.6, rnd(2.5, -2.5)), new V(-2.5, 8 + rnd(1), rnd(3, -3))], 1.05, .12, 18);
      for (let i = 0; i < 7; i++) { const a = trunk.getPoint(.3 + .65 * rnd()), b = a.clone().add(new V(rnd(1.5, -3), rnd(2.5, -1.2), rnd(3, -3))); limb([a, a.clone().lerp(b, .5).add(new V(0, .7, 0)), b], .2, .03, 5); }
      for (let i = 0; i < 6; i++) { const a = rnd(6.28); limb([new V(9.5 + v, -4.6, 0), new V(9.5 + v + Math.cos(a) * 1.3, -5.6, Math.sin(a) * 1.3), new V(9.5 + v + Math.cos(a) * 3, -6.2, Math.sin(a) * 3)], .55, .05, 5); }
      return merge(parts); };
    const stems = []; for (let v = 0; v < 3; v++) { const g = tree(v); inst(w, g, bark, 16, (i, o) => { const j = i * 3 + v, s = j % 2 ? 1 : -1; o.position.set(s * rnd(.8, -.6), 0, -j * 5 - rnd(2)); o.rotation.y = s > 0 ? 0 : Math.PI; o.scale.setScalar(rnd(1.15, .9)); o.updateMatrix(); stems.push([o.matrix.clone(), v]); }); yield; }
    // leaves: clumps of pointed blades
    const lg = new THREE.BufferGeometry(); { const q = [[0, 0], [.17, .12], [.2, .3], [0, .5], [-.2, .3], [-.17, .12]], a = []; for (let i = 1; i < 5; i++) for (const [x, y] of [q[0], q[i], q[i + 1]]) a.push(x, y, Math.abs(x) * .3); lg.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); } lg.computeVertexNormals();
    const clump = merge(Array.from({ length: 26 }, () => [lg, M(rnd(.7, -.7), rnd(.5, -.5), rnd(.7, -.7), rnd(3, -3), rnd(3, -3), rnd(3, -3), rnd(1.3, .7)), 0xffffff]));
    const leaf = std(w, { vertexColors: true, roughness: .7, side: THREE.DoubleSide }, { glow: `totalEmissiveRadiance += diffuseColor.rgb * (.14 + .3 * smoothstep(.45, .85, n3(vQ * .23)));`, sway: `{ float ph = instanceMatrix[3].x + instanceMatrix[3].z * .7; transformed.x += sin(uT * .9 + ph + transformed.y * 3.) * .09; }` });
    inst(w, clump, leaf, 1500, (i, o, c) => { const [m, v] = stems[i % stems.length], tip = crowns[v][rnd(crowns[v].length) | 0]; o.position.copy(tip).applyMatrix4(m); o.position.x += rnd(.4, -.4); o.position.y += rnd(.4, -.3); o.rotation.set(rnd(6), rnd(6), rnd(6)); o.scale.setScalar(rnd(1.5, .8)); c.set([0x2c6a48, 0x44803a, 0x1f5c58, 0x5a7c38][i % 4]); });
    yield;
    // ground, path, ferns, mushrooms
    const gg = new THREE.PlaneGeometry(60, 12.05, 60, 12); gg.rotateX(-Math.PI / 2); const gp = gg.attributes.position;
    for (let i = 0; i < gp.count; i++) { const x = gp.getX(i); gp.setY(i, Math.max(0, Math.abs(x) - 3) * .18 + .7 * vn(x * .4, 0, Math.cos(gp.getZ(i) / 12.05 * 6.283) * 2)); } gg.computeVertexNormals();
    inst(w, gg, echt(w, std(w, { roughness: .95 }, { tex: `{ float path = smoothstep(3.6, 2., abs(vQ.x + n3(vQ * .3) * 2. - 1.)); diffuseColor.rgb = mix(vec3(.015, .05, .028), vec3(.11, .085, .06), path) * (.45 + 1.1 * n3(vQ * 2.6));
      diffuseColor.rgb += path * .12 * step(.72, n3(vQ * 5.)); }` }), 'forest_floor', { meter: 4.5, staerke: .95, normal: 1.6, farbe: .2 }), 20, (i, o) => o.position.set(0, -6.2, -i * 12));
    const fern = merge(Array.from({ length: 9 }, (_, i) => { const c = new THREE.ConeGeometry(.26, 2.4, 4, 8, true); c.translate(0, 1.2, 0); c.scale(1, 1, .12); const p = c.attributes.position;
      for (let j = 0; j < p.count; j++) { const y = p.getY(j), t = y * 7 % 1; p.setX(j, p.getX(j) * (.45 + t)); p.setZ(j, p.getZ(j) + y * y * .28); } c.computeVertexNormals(); return [c, M(0, 0, 0, 0, i * .7, 0).multiply(M(0, 0, 0, .35 + rnd(.3))), 0xffffff]; }));
    inst(w, fern, leaf, 150, (i, o, c) => { const s = i % 2 ? 1 : -1; o.position.set(s * rnd(8, 3.2), -5.8, -rnd(240)); o.rotation.y = rnd(6); o.scale.setScalar(rnd(1.3, .6)); c.set(i % 3 ? 0x2f6a44 : 0x4a7a30); });
    const shroom = merge([[new THREE.CylinderGeometry(.07, .11, .6, 8), M(0, .3, 0), 0x666660], [new THREE.SphereGeometry(.3, 14, 8, 0, 6.283, 0, 1.6), M(0, .55, 0, 0, 0, 0, 1, .7, 1), 0xffffff]]);
    inst(w, shroom, flat(w, { vertexColors: true }, { tex: `diffuseColor.rgb *= (.55 + .5 * n3(vQ * 9.)) * (.8 + .5 * uBass);` }), 110, (i, o, c) => { const s = (i >> 3) % 2 ? 1 : -1, z = -(i >> 3) * 17; o.position.set(s * (3.6 + rnd(1.6)), -5.8 + rnd(.2), z - rnd(2.5)); o.scale.setScalar(rnd(1.3, .35)); c.set((i >> 3) % 3 ? 0x2ad8b0 : 0x9a7ae8).multiplyScalar(.6); });
    points(w, dots(w, .42, .95, { sway: 'transformed.x += sin(uT * .5 + position.z * 3.) * 1.1; transformed.y += sin(uT * .7 + position.x * 2.) * .7;', tex: 'diffuseColor.rgb *= .65 + .35 * sin(uT * 1.3 + vQ.z * 5.);' }), 340, (i, p, c) => { p.set(rnd(9, -9), rnd(4, -5.2), -rnd(240)); c.set(0xd8ff6a).multiplyScalar(.6 + rnd(1.2)); });
    // moonlight falling through gaps in the canopy
    const shaft = flat(w, { color: 0x8ac8d8, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }, { tex: `diffuseColor.a *= smoothstep(.2, 1., n3(vec3(vQ.x * 1.2, vQ.z * .6, uT * .2))) * smoothstep(-6., 8., vQ.y) * smoothstep(5., 30., vD) * smoothstep(160., 60., vD);` });
    inst(w, new THREE.CylinderGeometry(.5, 2.6, 17, 12, 1, true), shaft, 8, (i, o) => { o.position.set(rnd(5, -5), 2, -i * 30 - rnd(10)); o.rotation.z = -.4; });
  }, frame(w, k) {
    const out = smooth(.62, .9, k);                                              // the clearing
    w.u.uFlareAt.value = (1.0 - k) * 270; w.u.uFlare.value = 3.5 * smooth(.6, .75, k);
    aim(w, 200, w.sk.uPos.value, 30 - 30 * smooth(.3, .8, k), 26 + 24 * out); w.sk.uSize.value = .16 + .14 * out; w.sk.uPow.value = .75 + .35 * out;
    w.scene.fog.density = .017 - .008 * out; w.u.uLit.value = w.stoff[0]?.userData.stoff.U?.stMix.value ?? 0;
  } });

  // ================================================================ 7. amplifier: over the circuit board, between glowing valves and cables, to the speaker
  reg('verstaerker', 'machine', { len: 240, speed: 9, bend: [5, 1], exp: 1.05, glow: .75, widen: .1, *build(w) {
    const S = w.scene; S.fog = new THREE.FogExp2(C(0x0c0806), .012); S.environment = scene.environment; S.environmentIntensity = .35;
    w.sk = sky(w, { top: 0x050404, low: 0x140a06, light: 0xff9a4a, size: .09, pow: .5 });
    lights(w, 0x506080, 0x301004, .5, 0xffe0c0, .9, [-.5, .8, .3]);
    w.lamp = new THREE.PointLight(0xff8a30, 260, 50, 1.8); S.add(w.lamp);
    // board: green-black lacquer with copper traces that carry the signal
    const bg = new THREE.PlaneGeometry(56, 12, 1, 1); bg.rotateX(-Math.PI / 2);
    const trace = `vec2 g = vec2(vQ.x * 1.1, vQ.z * 1.0); float lane = floor(g.x); float h = h31(vec3(lane, 3., 1.)); float jog = step(.5, fract(vQ.z / 12. + h)) * step(.6, h);
      float line = smoothstep(.13, .09, abs(fract(g.x + jog * .5) - .5)) * step(.3, h); float pad = smoothstep(.3, .22, length(vec2(fract(g.x) - .5, fract(vQ.z * .5 + h) - .5))) * step(.55, h31(vec3(lane, floor(vQ.z * .5 + h), 7.)));`;
    inst(w, bg, echt(w, std(w, { roughness: .35, metalness: .3 }, { tex: `${trace} diffuseColor.rgb = mix(vec3(.006, .035, .026) * (.7 + .6 * n3(vQ * 2.)), vec3(.45, .24, .08), max(line, pad));`,
      glow: `totalEmissiveRadiance += vec3(1., .5, .12) * line * pow(.5 + .5 * sin(vQ.z * .21 + uT * 5. + h * 20.), 14.) * (.7 + 1.2 * uBass);` }), 'glazed_ceramic', { meter: 3, staerke: .6, normal: .8 }), 20, (i, o) => o.position.set(0, -6, -i * 12));
    const paint = (o) => echt(w, std(w, { vertexColors: true, roughness: .38, metalness: .25 }, o), 'steel_brushed', { meter: 1.8, staerke: .55, normal: .6 });
    // capacitors, resistors, transistors
    const cap = merge([[new THREE.CylinderGeometry(1, 1, 3, 24), M(0, 1.5, 0), 0x1c2a58], [new THREE.CylinderGeometry(.9, .9, .12, 24), M(0, 3.05, 0), 0xb8bcc4], [new THREE.TorusGeometry(.98, .06, 6, 24), M(0, .25, 0, Math.PI / 2), 0xb8bcc4],
      [new THREE.BoxGeometry(.5, 2.8, .1), M(0, 1.5, 1), 0xc8c8d0], [new THREE.BoxGeometry(1.4, .08, .1), M(0, 3.13, 0), 0x303038], [new THREE.BoxGeometry(.1, .08, 1.4), M(0, 3.13, 0), 0x303038]]);
    const res = merge([[new THREE.CapsuleGeometry(.42, 1.7, 6, 14), M(0, .65, 0, 0, 0, Math.PI / 2), 0xb89060], ...[[-.6, 0x6a2010], [-.2, 0x101010], [.2, 0xc04010], [.7, 0xb89020]].map(([x, c]) => [new THREE.CylinderGeometry(.445, .445, .16, 16), M(x, .65, 0, 0, 0, Math.PI / 2), c]),
      ...[-1.55, 1.55].map(x => [new THREE.CylinderGeometry(.07, .07, .9, 6), M(x, .25, 0), 0xc0c0c8]), [new THREE.CylinderGeometry(.07, .07, .5, 6), M(-1.35, .65, 0, 0, 0, Math.PI / 2), 0xc0c0c8], [new THREE.CylinderGeometry(.07, .07, .5, 6), M(1.35, .65, 0, 0, 0, Math.PI / 2), 0xc0c0c8]]);
    const tex = `diffuseColor.rgb *= .75 + .45 * n3(vQ * 5.);`;
    inst(w, cap, paint({ tex }), 80, (i, o, c) => { const s = i % 2 ? 1 : -1; o.position.set(s * (i % 5 ? rnd(13, 4.5) : rnd(22, 13)), -6, -(i >> 1) * 6 - rnd(3)); o.scale.setScalar(rnd(1.25, .5)); o.rotation.y = rnd(1, -1); c.set([0xffffff, 0x80c0a0, 0xd08060][i % 3]); });
    inst(w, res, paint({ tex }), 110, (i, o) => { o.position.set(rnd(12, -12), -6, -rnd(240)); o.rotation.y = rnd(3) > 1.5 ? 0 : Math.PI / 2; o.scale.setScalar(rnd(1.1, .6)); }); yield;
    // valves: glass envelope, two anode plates, a glowing filament
    const prof = [[1.5, 0], [1.55, .6], [1.5, 4.4], [1.2, 5.2], [.6, 5.75], [.16, 5.9], [.1, 6.4], [0, 6.45]].map(p => new THREE.Vector2(...p));
    const glassG = new THREE.LatheGeometry(prof, 32);
    const guts = merge([[new THREE.CylinderGeometry(1.75, 1.85, .8, 28), M(0, -.1, 0), 0x14100c], [new THREE.TorusGeometry(1.7, .1, 8, 32), M(0, .35, 0, Math.PI / 2), 0xc0a060],
      ...[-.62, .62].map(x => [new THREE.BoxGeometry(.16, 2.8, 1.3), M(x, 2.6, 0), 0x50545c]), [new THREE.CylinderGeometry(.8, .8, .07, 20), M(0, 4.15, 0), 0x8a9098], [new THREE.CylinderGeometry(.8, .8, .07, 20), M(0, 1.1, 0), 0x8a9098],
      ...[-.5, .5].map(x => [new THREE.CylinderGeometry(.035, .035, 4, 5), M(x, 2.3, .55), 0x9a9a9a]), [new THREE.TorusGeometry(.5, .09, 6, 20), M(0, 4.75, 0, Math.PI / 2), 0xb0b8c0]]);
    const coil = new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => new V(Math.cos(i * .9) * .24, 1.2 + i * .048, Math.sin(i * .9) * .24)));
    const fil = new THREE.TubeGeometry(coil, 200, .06, 5);
    const spots = Array.from({ length: 30 }, (_, i) => [(i % 2 ? 1 : -1) * (i % 6 < 2 ? rnd(12, 9) : rnd(7.5, 5)), -i * 8 - rnd(3), rnd(1.3, .85)]);
    const put = (g, m) => inst(w, g, m, spots.length, (i, o) => { const [x, z, s] = spots[i]; o.position.set(x, -5.7, z); o.scale.setScalar(s); });
    put(guts, paint({ glow: `totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .45, .12) * .6 * step(.5, diffuseColor.r);` }));
    put(fil, flat(w, { color: C(0xff7a1c).multiplyScalar(2.6) }, { tex: `diffuseColor.rgb *= .75 + .5 * uBass;` }));
    put(glassG, flat(w, { color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, {
      tex: `{ float a = atan(vQ.z, vQ.x); diffuseColor = vec4(mix(vec3(.9, .35, .08), vec3(.25, .4, .9), smoothstep(-3., .5, vQ.y)), .07 + .06 * n3(vQ * 1.5)); diffuseColor.a += .12 * pow(abs(sin(vQ.x * 1.7 + 1.)), 30.); }` })); yield;
    // cables arching over the way
    const cable = [0, 1, 2].map(v => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(-13, -6, 0), new V(-10 + v, 1 + v, 1.5 - v), new V(-3, 6.5 - v, v - 1), new V(4 - v, 5 + v * .7, 1 - v), new V(10, .5, -v), new V(13, -6, 1)]), 64, .3 + .06 * v, 10));
    cable.forEach((g, v) => inst(w, g, echt(w, std(w, { color: [0x8a1810, 0x1a3a8a, 0xa06a10][v], roughness: .3, metalness: .2 }, { tex: `diffuseColor.rgb *= .8 + .35 * step(.5, fract((vQ.x + vQ.y) * 2.2));`,
      glow: `totalEmissiveRadiance += vec3(1., .6, .2) * pow(.5 + .5 * sin(vQ.x * .33 - uT * 3. + ${v}. * 2.), 24.) * .5;` }), 'leather_worn', { meter: .9, staerke: .7, normal: 1.2 }), 8, (i, o) => { o.position.set(0, 0, -(i * 3 + v) * 10 - 4); o.rotation.y = (i % 2 ? .25 : -.2); o.scale.x = i % 2 ? -1 : 1; }));
    // the lid above: brushed chassis ribs
    const ribG = merge([[new THREE.BoxGeometry(60, .8, 1.6), M(0, 12, 0), 0x2a2420], ...[-16, -10, -4, 4, 10, 16].map(x => [new THREE.CylinderGeometry(.5, .5, .3, 12), M(x, 11.5, 0), 0x807058])]);
    inst(w, ribG, paint({ tex: `diffuseColor.rgb *= .7 + .5 * n3(vec3(vQ.x * .2, vQ.y * 9., vQ.z * 9.));` }), 15, (i, o) => o.position.z = -i * 16);
    points(w, dots(w, .09, .7, { sway: 'transformed.y += sin(uT * .3 + position.x) * .8;' }), 500, (i, p, c) => { p.set(rnd(12, -12), rnd(8, -5), -rnd(240)); c.set(0xffa050).multiplyScalar(.2 + rnd(.6)); });
    // the speaker at the end: paper cone, surround, dust cap; it breathes with the bass
    const sp = w.spk = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: 0x2a1e16, roughness: .85, side: THREE.DoubleSide, fog: false }), met = new THREE.MeshStandardMaterial({ color: 0xc8a060, metalness: 1, roughness: .3, envMap: scene.environment, fog: false });
    const cone = new THREE.LatheGeometry([[2.6, -3], [3.4, -2.4], [5.5, -1.2], [8, -.1], [9, .3]].map(p => new THREE.Vector2(...p)), 64); cone.rotateX(Math.PI / 2); sp.add(new THREE.Mesh(cone, cm));
    for (const [r, tr, z, m] of [[9.4, .55, .3, cm], [10.3, .35, .2, met], [2.6, .18, -3, met], [5.5, .06, -1.1, met], [7.2, .06, -.4, met]]) { const q = new THREE.Mesh(new THREE.TorusGeometry(r, tr, 10, 72), m); q.position.z = z; sp.add(q); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 32, 16, 0, 6.283, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9a7a50, metalness: .9, roughness: .35, emissive: 0x3a1a06, fog: false })); dome.rotation.x = Math.PI / 2; dome.scale.y = .6; dome.position.z = -3; sp.add(dome); w.dome = dome;
    S.add(sp);
  }, frame(w, k) {
    bendJS(w, 24, w.lamp.position).y += 2; w.lamp.intensity = 220 + 90 * w.bass;
    const d = lerp(150, 22, smooth(.45, 1, k)); hold(w, w.spk, d, 0, .5); w.spk.visible = k > .3; w.dome.position.z = -3 + .6 * w.bass;
    w.u.uFlareAt.value = d - 12; w.u.uFlare.value = .35 * smooth(.6, .9, k);
    aim(w, 170, w.sk.uPos.value);
  } });

  // ================================================================ 8. clockwork: a cathedral of moving wheels, up to the rose window
  reg('uhrwerk', 'hypno', { len: 240, speed: 9, bend: [4, 2], exp: 1.0, glow: .55, widen: .14, *build(w) {
    const S = w.scene; S.fog = new THREE.FogExp2(C(0x14100e), .013); S.environment = scene.environment; S.environmentIntensity = .4;
    w.sk = sky(w, { top: 0x0a0c14, low: 0x14100e, light: 0xffd8a0, size: .14, pow: .5 });
    lights(w, 0x6a7aa0, 0x201008, .6, 0xffe2b0, 1.3, [-.6, .7, .3]);
    w.lamp = new THREE.PointLight(0xffc070, 240, 60, 1.8); S.add(w.lamp);
    const gear = (r, teeth, d, spokes) => { const s = new THREE.Shape(), n = teeth * 4; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, q = r * ((i % 4) < 2 ? 1 : .9 - .02); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
      for (let k = 0; k < spokes; k++) { const a0 = k / spokes * 6.283 + .16, a1 = (k + 1) / spokes * 6.283 - .16, h = new THREE.Path(); h.absarc(0, 0, r * .74, a0, a1, false); h.absarc(0, 0, r * .27, a1, a0, true); s.holes.push(h); }
      const hole = new THREE.Path(); hole.absarc(0, 0, r * .07, 0, 6.283, true); s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g; };
    // wheels tick: a quick step on every beat, direction and pace per wheel; every other wheel creeps
    const turn = `{ vec3 ip = instanceMatrix[3].xyz; float h = fract(sin(ip.x * 12.9 + ip.z * 3.7) * 4375.5); float st = floor(uBeat) + smoothstep(0., .45, fract(uBeat));
      float a = (h > .5 ? 1. : -1.) * (h > .3 && h < .8 ? st * .1309 : uBeat * .05) + h * 6.; transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy; }`;
    const metal = (col, rough_, sw, surf = 'steel_brushed', size = 2.4) => echt(w, std(w, { color: col, metalness: .95, roughness: rough_ }, { sway: sw, tex: `diffuseColor.rgb *= .55 + .65 * n3(vQ * 2.) ; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.08, .16, .12), smoothstep(.62, .85, n3(vQ * .5 + 4.)) * .5);` }), surf, { meter: size, staerke: .8, normal: .8, objekt: true });
    const g1 = gear(3.4, 28, .5, 5), g2 = gear(1.9, 16, .7, 4), g3 = gear(6.5, 52, .6, 6); yield;
    const axles = [], wheels = (g, m, n, fn) => inst(w, g, m, n, (i, o) => { const s = i % 2 ? 1 : -1; fn(i, o, s); axles.push(o.position.clone()); });
    wheels(g1, metal(0xc8903a, .32, turn), 44, (i, o, s) => { o.position.set(s * rnd(11, 7.5), rnd(8, -6), -(i >> 1) * 10.9 - rnd(3)); o.rotation.y = -s * rnd(1.1, .4); o.scale.setScalar(rnd(1.15, .7)); });
    wheels(g2, metal(0xd0d0c8, .25, turn), 60, (i, o, s) => { o.position.set(s * rnd(10, 6.2), rnd(7, -6), -(i >> 1) * 8 - rnd(5)); o.rotation.y = -s * rnd(1.3, .2); });
    wheels(g3, metal(0x7a5228, .42, turn, 'rust_steel', 4), 24, (i, o, s) => { o.position.set(s * rnd(17, 13), rnd(9, -4), -(i >> 1) * 20 - 6 - rnd(4)); o.rotation.y = -s * rnd(.9, .5); }); yield;
    const axle = new THREE.CylinderGeometry(.16, .16, 1, 8); axle.rotateZ(Math.PI / 2);
    inst(w, axle, metal(0x605040, .5), axles.length, (i, o) => { const p = axles[i], s = Math.sign(p.x), end = Math.max(14, Math.abs(p.x) + 3); o.position.set(s * (Math.abs(p.x) + end) / 2, p.y, p.z); o.scale.x = end - Math.abs(p.x); });
    // the nave: clustered columns, pointed arches, floor wheels
    const stone = std(w, { color: 0x6a5c50, roughness: .9 }, { tex: `diffuseColor.rgb *= .5 + .5 * n3(vQ * 1.3) + .3 * n3(vQ * 6.); diffuseColor.rgb *= .75 + .25 * step(.06, fract(vQ.y * .7));` });
    echt(w, stone, 'concrete_raw', { meter: 4.5, staerke: .9, normal: 1.6, farbe: .1 });
    const half = s => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(s * 14, 3, 0), new V(s * 12.5, 8.5, 0), new V(s * 7, 13, 0), new V(0, 15.5, 0)]), 30, .55, 8);
    const bay = merge([...[-14, 14].flatMap(x => [[new THREE.CylinderGeometry(1, 1.15, 19, 10), M(x, -6.5, 0)], ...[0, 1, 2, 3].map(j => [new THREE.CylinderGeometry(.38, .38, 19, 8), M(x + Math.cos(j * 1.57) * 1.15, -6.5, Math.sin(j * 1.57) * 1.15)]),
      [new THREE.BoxGeometry(3.4, .7, 3.4), M(x, 3, 0)], [new THREE.BoxGeometry(3.4, .9, 3.4), M(x, -11, 0)]]), [half(1), M()], [half(-1), M()]]);
    inst(w, bay, stone, 12, (i, o) => o.position.z = -i * 20);
    const fg = gear(9.5, 60, .5, 8); fg.rotateX(Math.PI / 2);
    const flat_ = `{ float a = uBeat * .04 * (mod(floor(-instanceMatrix[3].z / 20.), 2.) * 2. - 1.); transformed.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xz; }`;
    inst(w, fg, metal(0x6a4820, .45, flat_), 12, (i, o) => o.position.set(i % 2 ? 2.5 : -2.5, -11.5, -i * 20 - 10)); yield;
    // pendulums swinging in the time of the music
    const pend = merge([[new THREE.CylinderGeometry(.09, .09, 11, 8), M(0, -5.5, 0)], [new THREE.CylinderGeometry(1.4, 1.4, .35, 32), M(0, -11.5, 0, Math.PI / 2)], [new THREE.TorusGeometry(1.45, .14, 8, 32), M(0, -11.5, 0)]]);
    inst(w, pend, metal(0xe0b050, .2, `{ float a = .34 * sin(uBeat * 1.5708 + instanceMatrix[3].z); transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy; }`), 8, (i, o) => o.position.set((i % 2 ? 1 : -1) * 5.6, 14, -i * 30 - 7));
    // chains and hanging lamps
    const link = new THREE.TorusGeometry(.22, .06, 6, 12);
    inst(w, link, metal(0x908070, .4), 576, (i, o) => { const c = i / 48 | 0, j = i % 48; o.position.set((c % 2 ? 1 : -1) * (3.5 + (c * 1.7) % 4), 15.7 - j * .34, -c * 20 - 3); o.rotation.y = j % 2 * 1.57; });
    inst(w, new THREE.SphereGeometry(.5, 14, 10), flat(w, { color: C(0xffb860).multiplyScalar(1.8) }), 12, (i, o) => o.position.set((i % 2 ? 1 : -1) * (3.5 + (i * 1.7) % 4), -.7, -i * 20 - 3));
    points(w, dots(w, .1, .65, { sway: 'transformed.y += sin(uT * .25 + position.x) * 1.2;' }), 600, (i, p, c) => { p.set(rnd(12, -12), rnd(12, -10), -rnd(240)); c.set(0xffd890).multiplyScalar(.15 + rnd(.6)); });
    // the rose window at the end
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); g.translate(512, 512);
    const cols = ['#1a4a9a', '#9a1a2a', '#c8881a', '#1a7a5a', '#5a2a8a'];
    g.fillStyle = '#0a0604'; g.beginPath(); g.arc(0, 0, 510, 0, 7); g.fill();
    for (const [r0, r1, n, o] of [[360, 480, 24, 0], [210, 350, 12, 2], [90, 200, 12, 1], [0, 80, 1, 3]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283, da = 6.283 / n - .035;
      for (let j = 0; j < 3; j++) { g.fillStyle = cols[(o + i + j * 2) % 5]; g.beginPath(); g.arc(0, 0, r0 + (r1 - r0) * (j + 1) / 3 - 4, a + .02, a + da); g.arc(0, 0, r0 + (r1 - r0) * j / 3 + 4, a + da, a + .02, true); g.fill(); }
      g.strokeStyle = '#0a0604'; g.lineWidth = 9; g.beginPath(); g.arc(Math.cos(a + da / 2) * (r0 + r1) / 2, Math.sin(a + da / 2) * (r0 + r1) / 2, (r1 - r0) * .22, 0, 7); g.stroke(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,235,200,${rnd(.12)})`; g.fillRect(rnd(480, -480), rnd(480, -480), rnd(14, 3), rnd(14, 3)); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const rose = w.rose = new THREE.Group(); const glassM = new THREE.MeshBasicMaterial({ map: tx, fog: false }); rose.add(new THREE.Mesh(new THREE.CircleGeometry(12, 72), glassM)); w.roseM = glassM;
    const hands = new THREE.MeshStandardMaterial({ color: 0x302010, metalness: .9, roughness: .35, fog: false });
    rose.add(new THREE.Mesh(new THREE.TorusGeometry(12.2, .5, 12, 96), hands));
    w.hands = [[.5, 9.5], [.8, 6.5]].map(([wd, l], i) => { const geo = new THREE.BoxGeometry(wd, l, .3); geo.translate(0, l / 2 - .8, 0); const m = new THREE.Mesh(geo, hands); m.position.z = .5 + i * .3; rose.add(m); return m; });
    S.add(rose);
  }, frame(w, k) {
    bendJS(w, 22, w.lamp.position).y += 4;
    const d = lerp(170, 34, smooth(.4, 1, k)); hold(w, w.rose, d, 0, 1.5 + 2 * smooth(.6, 1, k)); w.rose.scale.setScalar(1); w.roseM.color.setScalar(.45 + .5 * smooth(.3, .9, k) + .1 * w.bass);
    const st = STREAM.beat(); w.hands[0].rotation.z = -(Math.floor(st) + smooth(0, .3, st % 1)) * .1047; w.hands[1].rotation.z = -st * .0087 - 1;
    w.u.uFlareAt.value = d - 8; w.u.uFlare.value = .2 * smooth(.6, .9, k);
    aim(w, 170, w.sk.uPos.value);
  } });

  // ---------------------------------------------------------------- test window into all flights
  if (TEST === 'fschau') { const list = (QS.get('fp') || 'eis:.2').split(',').map(e => e.split(':'));
    let now = null, busy = false;
    ZWISCHEN.reg({ name: 'fschau', start() {}, render(r, target, t, dt) {
      const i = Math.max(0, Math.floor((STREAM.bar() - 65) / 4)) % list.length, [n, k] = list[i], f = ZWISCHEN.flights[n];
      if (f !== now && !busy) { busy = true; f.bau().then(() => { f.start(32); now = f; busy = false; }); }
      if (now) now.render(r, target, t, dt, +k, +k); }, drop(b) { now?.drop(b); } }); }
}
