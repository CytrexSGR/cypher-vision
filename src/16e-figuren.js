// Cypher Vision · 16e-figuren (classic script, before 16e-taenzer): how a filmed dancer looks. Nobody can be recognised: every look is drawn from the same
// coarse grid of brightness (82 x 46) and an outline at twice that (164 x 92), never from the clip itself.
//   FIGUREN.buf() buffers of one playing clip   update(s, dt) once a frame per clip   figur(parent, order) a place a dancer can stand in
//   zeigen(fig, s, dim, sicht)   boden(fig, s, y, r, sicht) contact shadow and reflection on a platform   leer() hide the floors
//   ?look=glas|faden|papier fixes the look
if (WELT === 'insel') {
  const Q = new URLSearchParams(location.search), NX = 164, NY = 92, CX = 82, CY = 46;
  const col = { uA: { value: new THREE.Color(0x33ccff) }, uB: { value: new THREE.Color(0xff44bb) }, uC: { value: new THREE.Color(0xffd166) }, uBeat: { value: 0 } };
  const clock = { value: 0 };

  // ---------------------------------------------------------------- the grid and the field made of it
  const rt = () => new THREE.WebGLRenderTarget(NX, NY, { depthBuffer: false });
  const PASS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: PASS, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  // r = how much of the cell the figure covers, g = its brightness (times r)
  const gridMat = pass({ uMap: { value: null } }, `uniform sampler2D uMap; varying vec2 vUv;
    void main(){ vec2 s = vec2(0.), N = vec2(${NX}., ${NY}.);
      for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) { vec3 c = texture2D(uMap, vUv + (vec2(float(x), float(y)) - 1.) / 3. / N).rgb;
        float k = smoothstep(.003, .015, max(c.r, max(c.g, c.b))); s += vec2(1., dot(c, vec3(.299, .587, .114))) * k; }
      gl_FragColor = vec4(s / 9., 0., 1.); }`);
  // r = coverage, softened, g = brightness, b = how deep inside the body (the bulge), a = where the figure has just been; each follows the newest picture
  // over a few frames, so a clip of 30 pictures a second moves evenly
  const fieldMat = pass({ uGrid: { value: null }, uOld: { value: null }, uK: { value: 1 }, uFade: { value: 0 } }, `uniform sampler2D uGrid, uOld; uniform float uK, uFade; varying vec2 vUv;
    void main(){ vec2 px = 1. / vec2(${NX}., ${NY}.); float c = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(uGrid, vUv + vec2(x, y) * px).r * (2. - abs(float(x))) * (2. - abs(float(y))) / 16.;
      float cov = mix(texture2D(uGrid, vUv).r, c, .55);
      // brightness only as coarse as it may be known: one value for each cell of 82 x 46 (its neighbours' where nothing is covered)
      vec2 cell = floor(vUv * vec2(${CX}., ${CY}.)); vec2 sum = vec2(0.);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float near = x == 0 && y == 0 ? 8. : 1.;
        for (int k = 0; k < 4; k++) sum += texture2D(uGrid, (cell + vec2(x, y) + vec2(k % 2, k / 2) * .5 + .25) / vec2(${CX}., ${CY}.)).rg * near; }
      float lum = sum.g / max(sum.r, .001);
      float deep = 0., w = 0.;
      for (int i = 0; i < 32; i++) { float f = (float(i) + .5) / 32., a = float(i) * 2.39996, r = sqrt(f) * 11.; float g = 1. - f * .5;
        deep += texture2D(uGrid, vUv + vec2(cos(a), sin(a)) * r * px).r * g; w += g; }
      vec4 old = texture2D(uOld, vUv); vec3 now = mix(old.rgb, vec3(cov, lum, deep / w * smoothstep(.0, .6, cov)), uK);
      gl_FragColor = vec4(now, max(now.r, old.a - uFade)); }`);
  // where the dancer's floor is in the picture (share of its height): at once down to the lowest cell, only slowly up, so a jump stays a jump and a
  // dancer who wanders up in his clip does not float over the deck
  const floorPass = pass({ uField: { value: null }, uOld: { value: null }, uUp: { value: 0 }, uNew: { value: 1 } }, `uniform sampler2D uField, uOld; uniform float uUp, uNew; varying vec2 vUv;
    void main(){ float low = -1.;
      for (int y = 0; y < ${NY}; y++) { float most = 0.; for (int x = 0; x < ${NX}; x += 2) most = max(most, texture2D(uField, (vec2(x, y) + .5) / vec2(${NX}., ${NY}.)).r);
        if (most > .45) { low = float(y) + .5; break; } }
      float old = texture2D(uOld, vec2(.5)).r;
      if (low >= 0.) low /= ${NY}.; else low = old;
      gl_FragColor = vec4(uNew > .5 ? low : min(low, old + uUp), 0., 0., 1.); }`);
  const quad = new FullScreenQuad(gridMat);
  const one = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType });
  const buf = () => ({ grid: rt(), a: rt(), b: rt(), fa: one(), fb: one() });
  function update(s, dt) {
    const g = s.g, was = renderer.getRenderTarget();
    gridMat.uniforms.uMap.value = s.tex; quad.material = gridMat; renderer.setRenderTarget(g.grid); quad.render(renderer);
    const u = fieldMat.uniforms; u.uGrid.value = g.grid.texture; u.uOld.value = g.a.texture; u.uK.value = s.fresh ? 1 : 1 - Math.exp(-dt * 30); u.uFade.value = s.fresh ? 1 : dt * 2.2;
    quad.material = fieldMat; renderer.setRenderTarget(g.b); quad.render(renderer);
    const v = floorPass.uniforms; v.uField.value = g.b.texture; v.uOld.value = g.fa.texture; v.uUp.value = dt * .05; v.uNew.value = s.fresh ? 1 : 0; s.fresh = false;
    quad.material = floorPass; renderer.setRenderTarget(g.fb); quad.render(renderer); [g.fa, g.fb] = [g.fb, g.fa];
    renderer.setRenderTarget(was); [g.a, g.b] = [g.b, g.a];
  }

  // shared by the looks: fade out by dither (no sorting, depth stays right), what comes too close to the lens dissolves
  const COMMON = `uniform vec3 uA, uB, uC; uniform float uBeat;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    vec3 calm(vec3 c, float g){ return mix(c, vec3(dot(c, vec3(.299, .587, .114))), g); }
    void dither(float k){ if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= k) discard; }
    vec3 rich(vec3 c){ c = mix(c / max(.35, max(c.r, max(c.g, c.b))), vec3(1., .2, .08), .3); return c / max(c.r, max(c.g, c.b)); }
    // warm colour up the body (0 feet, 1 head): the chapter's second colour, orange at the hips, gold at head and shoulders
    vec3 ramp(float up){ vec3 g = mix(rich(uB), mix(vec3(1., .27, .025), rich(uA), .14), smoothstep(.0, .45, up));
      return mix(g, mix(vec3(1., .62, .17), rich(uC), .3), smoothstep(.45, .95, up)); }`;
  const uni = () => ({ ...col, uField: { value: null }, uFloor: { value: null }, uFuss: { value: .07 }, uPres: { value: 0 }, uDim: { value: 1 }, uSicht: { value: 1 } });

  // ---------------------------------------------------------------- glass: a fine mosaic of small glazed stones on the relief of the body, cut clean along its outline
  const reliefGeo = new THREE.PlaneGeometry(1, 1, CX, CY);
  // the sheet bulges with the body and comes down with its floor
  const RELIEF = `uniform sampler2D uField, uFloor; uniform float uFuss; varying vec2 vUv; varying float vNah; varying vec3 vP, vF, vR, vU;
    void main(){ vUv = uv; vec4 f = texture2D(uField, uv); float W = length(modelMatrix[0].xyz), H = length(modelMatrix[1].xyz);
      vR = modelMatrix[0].xyz / W; vU = modelMatrix[1].xyz / H; vF = normalize(modelMatrix[2].xyz);
      vec4 world = modelMatrix * vec4(position - vec3(0., texture2D(uFloor, vec2(.5)).r - uFuss, 0.), 1.);
      world.xyz += vF * (pow(f.b, .8) * .03 + f.g * .005) * H;
      vP = world.xyz; vec4 q = viewMatrix * world; vNah = length(q.xyz); gl_Position = projectionMatrix * q; }`;
  const glas = () => new THREE.ShaderMaterial({ uniforms: uni(), side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, fog: false, vertexShader: RELIEF,
    fragmentShader: COMMON + `uniform sampler2D uField, uFloor; uniform float uPres, uDim, uSicht, uFuss; varying vec2 vUv; varying float vNah; varying vec3 vP, vF, vR, vU;
      void main(){
        vec2 N = vec2(${NX}., ${NY}.), p = vUv * N, id = floor(p), q = fract(p) - .5;
        vec4 f = texture2D(uField, vUv);
        // the outline
        float d = f.r - .46, w = max(fwidth(d), .02), a = smoothstep(-w, w, d);
        float ring = smoothstep(-.34, -.12, d) * .6;                        // a dark line around the body parts it from a busy set
        if (max(a, ring) < .02) discard;
        // coming and going: stone by stone from the feet upward
        float h = hash(id), t = clamp((uPres * 1.5 - vUv.y * .75 - h * .5) * 3., 0., 1.);
        if (max(abs(q.x), abs(q.y)) > .5 * t + step(.999, t)) discard;
        dither(uSicht * smoothstep(3., 6., vNah));
        float fine = smoothstep(2.5, 7., 1. / max(fwidth(p.x), 1e-4));      // far away: no joints and no bevel, so nothing flickers
        vec2 px = 1. / N;
        // the body's curve and the stone's own tilt and bevel
        vec2 dome = vec2(texture2D(uField, vUv - vec2(px.x * 4., 0.)).b - texture2D(uField, vUv + vec2(px.x * 4., 0.)).b,
                         texture2D(uField, vUv - vec2(0., px.y * 4.)).b - texture2D(uField, vUv + vec2(0., px.y * 4.)).b);
        vec2 bevel = sign(q) * smoothstep(vec2(.24), vec2(.48), abs(q)) * .9 * fine;
        vec3 nl = normalize(vec3(dome * 2.2 + bevel + (vec2(h, hash(id + 17.)) - .5) * .45 * fine, 1.));
        vec3 n = normalize(vR * nl.x + vU * nl.y + vF * nl.z); if (!gl_FrontFacing) n = -n;
        vec3 v = normalize(cameraPosition - vP), r = reflect(-v, n);
        float sole = texture2D(uFloor, vec2(.5)).r;
        vec3 grad = ramp(clamp((vUv.y - sole) / .85, 0., 1.));
        float l = clamp((f.g - .1) * 1.6, 0., 1.), core = smoothstep(.35, .9, f.b);
        vec3 ivory = vec3(1., .86, .62);
        vec3 base = mix(grad, ivory, .12 * smoothstep(.6, .95, l)) * (.4 + .3 * l + .2 * (h - .5) * fine);
        // depth in the picture: where the brightness jumps a limb lies in front of the body; it throws a shadow and has a dark seam
        float above = texture2D(uField, vUv + vec2(-.7, 1.2) * px).g, shadow = smoothstep(.14, .3, above - f.g);
        float seam = smoothstep(.17, .32, length(vec2(texture2D(uField, vUv + vec2(px.x * 1.5, 0.)).g - texture2D(uField, vUv - vec2(px.x * 1.5, 0.)).g,
          texture2D(uField, vUv + vec2(0., px.y * 1.5)).g - texture2D(uField, vUv - vec2(0., px.y * 1.5)).g)));
        vec3 key = normalize(vU * .7 + vF * .7 - vR * .35);
        vec3 c = base * (.55 + .6 * max(dot(n, key), 0.));
        c += grad * core * (.08 + .04 * uBeat);                             // a glow from inside
        float inner = smoothstep(.35, .65, f.b);                            // at the outline there is nothing behind to shade
        c *= 1. - .22 * shadow * inner; c *= 1. - .4 * seam * inner;
        float spec = pow(max(dot(r, key), 0.), 40.);
        c += ivory * spec * .55 * fine;
        // the edge catches the light
        float rim = 1. - smoothstep(.04, .3, d);
        c = mix(c, mix(grad, ivory, .32) * (.92 + .08 * uBeat), rim * .9);
        float joint = smoothstep(.38, .5, max(abs(q.x), abs(q.y))) * fine;
        c *= 1. - .6 * joint * (1. - rim);
        gl_FragColor = vec4(c * uDim * a, a + ring * (1. - a)); }` });
  // where the body has just been: one fine line of light, brief (hands and feet draw it, a standing body draws none)
  const trail = () => new THREE.ShaderMaterial({ uniforms: uni(), side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false, vertexShader: RELIEF,
    fragmentShader: COMMON + `uniform sampler2D uField; uniform float uPres, uDim, uSicht; varying vec2 vUv; varying float vNah;
      void main(){ vec4 f = texture2D(uField, vUv); float age = f.a, w = max(fwidth(age), .025);
        // only where a limb swung far: nothing of the body close by
        vec2 o = vec2(5. / ${NX}., 5. / ${NY}.);
        float near = max(max(texture2D(uField, vUv + vec2(o.x, 0.)).r, texture2D(uField, vUv - vec2(o.x, 0.)).r), max(texture2D(uField, vUv + vec2(0., o.y)).r, texture2D(uField, vUv - vec2(0., o.y)).r));
        float line = (1. - smoothstep(0., w * 1.4, abs(age - .5))) * (1. - smoothstep(.05, .3, f.r)) * (1. - smoothstep(.05, .4, near));
        float k = line * .5 * uSicht * smoothstep(3., 6., vNah) * step(.99, uPres); if (k < .02) discard;
        gl_FragColor = vec4(vec3(1., .66, .24) * k * uDim, k * .25); }` });

  // ---------------------------------------------------------------- threads: a few hundred lines of light draped over the body, trailing where it has just been
  const threadGeo = (() => { const SEG = 90, A = 210, B = 110, pos = [], idx = [], line = [];
    for (let i = 0; i <= SEG; i++) pos.push(i / SEG, -1, 0, i / SEG, 1, 0);
    for (let i = 0; i < SEG; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    for (let i = 0; i < A; i++) line.push((i + .5) / A, 0);      // lying threads
    for (let i = 0; i < B; i++) line.push((i + .5) / B, 1);      // hanging ones, fewer: together they read as cloth
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aLine', new THREE.InstancedBufferAttribute(new Float32Array(line), 2)); g.instanceCount = A + B; return g; })();
  const threads = () => new THREE.ShaderMaterial({ uniforms: { ...uni(), uTime: clock }, side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false,
    vertexShader: `uniform sampler2D uField, uFloor; uniform float uPres, uFuss, uTime; attribute vec2 aLine; varying float vA, vL, vSide, vNah, vTrail, vS, vK, vUp;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      vec2 way(float s, float h){       // the thread's course through the picture, before the body bends it
        float wave = sin(s * 9. + h * 40. + uTime * .7) * .012 + sin(s * 23. + h * 17.) * .006;
        return aLine.y < .5 ? vec2(s, aLine.x + (h - .5) * .05 * (s - .5) * 8. + wave) : vec2(aLine.x + wave * .7, s); }
      void main(){
        float h = hash(aLine * 57.), h2 = hash(aLine * 91. + 3.), s = position.x;
        float W = length(modelMatrix[0].xyz), H = length(modelMatrix[1].xyz), drop = texture2D(uFloor, vec2(.5)).r - uFuss;
        vec2 p = way(s, h); vec4 f = texture2D(uField, p); vUp = clamp((p.y - drop - uFuss) / .85, 0., 1.);
        float cov = smoothstep(.2, .62, f.r), trail = max(0., f.a - f.r);
        // over the body the lines lift and bow like threads laid on a form
        float bend = (f.b - .45) * .06; vec2 at = p + (aLine.y < .5 ? vec2(0., bend) : vec2(bend * (p.x < .5 ? -.35 : .35), 0.));
        // what the body has left behind drifts off and rises
        at += vec2(sin(uTime * 2. + h * 30. + s * 20.) * .012, .03) * trail;
        float t = clamp((uPres * 1.5 - p.y * .7 - h * .5) * 2.6, 0., 1.);
        at += vec2((h2 - .5) * .35, (h - .3) * .2) * (1. - t) * (1. - t);
        vec3 centre = modelMatrix[3].xyz; float far = max(1., length(cameraPosition - centre));
        float thin = H * .0022 * (.6 + h2 * .9), width = max(thin, far * .0008);      // never thinner than a pixel, so nothing flickers
        vec2 across = aLine.y < .5 ? vec2(0., 1.) : vec2(1., 0.);
        float z = pow(f.b, .8) * H * .14 + (h - .5) * H * .018 + trail * H * .05 * (h2 - .3);
        vec3 local = vec3((at.x - .5) * W, (at.y - .5 - drop) * H, z) + vec3(across * position.y * width, 0.);
        vec4 world = vec4(centre + modelMatrix[0].xyz / W * local.x + modelMatrix[1].xyz / H * local.y + normalize(modelMatrix[2].xyz) * local.z, 1.);
        vA = max(cov, trail * .5) * t * (thin / width * .5 + .5); vL = f.g; vSide = position.y; vTrail = trail; vS = s * (aLine.y < .5 ? 3. : 1.7) + h * 9.; vK = h2;
        vec4 q = viewMatrix * world; vNah = length(q.xyz); gl_Position = projectionMatrix * q; }`,
    fragmentShader: COMMON + `uniform float uDim, uSicht, uTime; varying float vA, vL, vSide, vNah, vTrail, vS, vK, vUp;
      void main(){ if (vA < .01) discard;
        float soft = 1. - vSide * vSide, l = clamp((vL - .12) * 1.5, 0., 1.);
        vec3 ivory = vec3(1., .86, .62), c = mix(ramp(vUp), ivory, .45 * smoothstep(.55, .95, l) + .12 * vK);
        float glint = pow(.5 + .5 * sin(vS * 2.2 - uTime * 2.4), 12.);        // light running along the thread
        c = c * (.55 + .35 * l + .4 * glint) + ivory * glint * .2;
        float a = vA * soft * uSicht * smoothstep(3., 6., vNah) * (1. - .5 * step(.001, vTrail) * min(vTrail * 2., 1.));
        gl_FragColor = vec4(c * a * uDim * (.95 + .1 * uBeat), a * .62); }` });
  // a dark veil behind the threads, so they read against a bright set
  const veil = () => new THREE.ShaderMaterial({ uniforms: uni(), side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false,
    vertexShader: `uniform sampler2D uFloor; uniform float uFuss; varying vec2 vUv; varying float vNah;
      void main(){ vUv = uv; vec4 q = modelViewMatrix * vec4(position - vec3(0., texture2D(uFloor, vec2(.5)).r - uFuss, 0.), 1.); vNah = length(q.xyz); gl_Position = projectionMatrix * q; }`,
    fragmentShader: COMMON + `uniform sampler2D uField, uFloor; uniform float uPres, uDim, uSicht; varying vec2 vUv; varying float vNah;
      void main(){ vec4 f = texture2D(uField, vUv); float k = smoothstep(0., .9, uPres) * uSicht * smoothstep(3., 6., vNah);
        float d = f.r - .44, w = max(fwidth(d), .02), a = smoothstep(-.3, .3, d) * .72, line = 1. - smoothstep(w * .7, w * 2.2, abs(d));
        if (max(a, line) * k < .01) discard;
        vec3 g = ramp(clamp((vUv.y - texture2D(uFloor, vec2(.5)).r) / .85, 0., 1.));
        vec3 c = g * .07 * a * (1. - line) + mix(g, vec3(1., .86, .62), .3) * (.85 + .1 * uBeat) * line;
        gl_FragColor = vec4(c * uDim * k, max(a, line) * k); }` });

  // ---------------------------------------------------------------- paper: four cut sheets one behind the other, each throwing its shadow on the one below
  const sheetGeo = new THREE.PlaneGeometry(1, 1);
  const sheet = k => new THREE.ShaderMaterial({ uniforms: { ...uni(), uK: { value: k } }, side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false,
    vertexShader: `uniform sampler2D uFloor; uniform float uFuss, uK; varying vec2 vUv; varying float vNah;
      void main(){ vUv = uv; float H = length(modelMatrix[1].xyz);
        vec4 world = modelMatrix * vec4(position - vec3(0., texture2D(uFloor, vec2(.5)).r - uFuss, 0.), 1.); world.xyz += normalize(modelMatrix[2].xyz) * uK * H * .028;
        vec4 q = viewMatrix * world; vNah = length(q.xyz); gl_Position = projectionMatrix * q; }`,
    fragmentShader: COMMON + `uniform sampler2D uField, uFloor; uniform float uPres, uDim, uSicht, uK; varying vec2 vUv; varying float vNah;
      // cubic sampling of the small field: round contours, no stair steps
      vec4 smooth4(vec2 uv){ vec2 N = vec2(${NX}., ${NY}.), p = uv * N - .5, i = floor(p), f = p - i, f2 = f * f, f3 = f2 * f;
        vec2 w0 = (1. - 3. * f + 3. * f2 - f3) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3;
        vec2 a = (i - .5 + w1 / g0) / N, b = (i + 1.5 + w3 / g1) / N;
        return texture2D(uField, a) * g0.x * g0.y + texture2D(uField, vec2(b.x, a.y)) * g1.x * g0.y + texture2D(uField, vec2(a.x, b.y)) * g0.x * g1.y + texture2D(uField, b) * g1.x * g1.y; }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
      // how far inside sheet n a point is (> 0 inside): back sheet the widest outline, then the figure, then its depth, then its light
      float inside(float n, vec4 f){ return n < .5 ? f.r - .24 : n < 1.5 ? f.r - .48 : n < 2.5 ? min(f.b - .66, f.r - .62) : min(f.g * .8 + f.b * .45 - .9, f.r - .7); }
      float cut(float n, vec2 uv){ vec4 f = smooth4(uv); if (n > 2.5) f.g = (f.g + smooth4(uv + vec2(.016, 0.)).g + smooth4(uv - vec2(.016, 0.)).g + smooth4(uv + vec2(0., .028)).g + smooth4(uv - vec2(0., .028)).g) / 5.;
        return inside(n, f) + (noise(uv * vec2(120., 68.) + n * 7.) - .5) * .05; }
      void main(){
        // coming and going in scraps, from the feet upward
        vec2 piece = floor(vUv * vec2(34., 19.) + uK * .37); float h = hash(piece + uK), t = clamp((uPres * 1.5 - vUv.y * .7 - h * .5) * 3., 0., 1.);
        if (t <= 0.) discard;
        vec2 uv = vUv - vec2(hash(piece + 5.) - .5, hash(piece + 9.) - .2) * .12 * (1. - t) * (1. - t);
        float d = cut(uK, uv), w = max(fwidth(d), .004), a = smoothstep(-w, w, d);
        float below = uK < .5 ? 0. : smoothstep(-.02, .02, cut(uK - 1., uv));
        float sh = smoothstep(-.1, .06, inside(uK, smooth4(uv + vec2(-.011, .022)))) * .55 * (uK < .5 ? .0 : below) * (1. - a);
        float k = uSicht * smoothstep(3., 6., vNah) * t;
        if ((a + sh) * k < .01) discard;
        vec3 g = ramp(clamp((vUv.y - texture2D(uFloor, vec2(.5)).r) / .85, 0., 1.)), ivory = vec3(1., .86, .62);
        vec3 col = uK < .5 ? g * .06 + .004 : uK < 1.5 ? g * .5 : uK < 2.5 ? mix(g, ivory, .25) * .6 : mix(g, ivory, .7) * .6;
        // paper: grain and fibres, light from above, a bright cut edge on the lit side
        float grain = noise(uv * vec2(900., 520.)) * .5 + noise(uv * vec2(260., 40.) + 11.) * .3 + noise(uv * vec2(30., 190.)) * .2;
        float edge = a * (1. - smoothstep(-w, w * 3., cut(uK, uv + vec2(-.0025, .005))));
        col *= (.82 + .36 * grain) * (.8 + .35 * uv.y) * (1. + .1 * (noise(uv * 9. + uK) - .5));
        col = mix(col, col * 1.6 + .03, edge);
        gl_FragColor = vec4(col * uDim * a * k, (a + sh) * k); }` });

    const layer = (geo, mat, n) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = n * .1; return m; };
  const LOOKS = { glas: () => [layer(reliefGeo, glas(), 0), layer(reliefGeo, trail(), 1)],
    faden: () => [layer(sheetGeo, veil(), 0), layer(threadGeo, threads(), 1)],
    papier: () => [0, 1, 2, 3].map(k => layer(sheetGeo, sheet(k), k)) };
  const NAMES = Object.keys(LOOKS);
  let chapter = null, turn = -1;
  const look = () => LOOKS[Q.get('look')] ? Q.get('look') : NAMES[Math.max(0, turn) % NAMES.length];

  // ---------------------------------------------------------------- the floor under a standing figure: contact shadow where the feet are, a faint reflection in front
  const floorGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const floorMat = () => new THREE.ShaderMaterial({ uniforms: { ...uni(), uH: { value: 8 }, uR: { value: 3 } }, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 vAt; uniform float uR; void main(){ vAt = position.xz * 2. * uR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: COMMON + `uniform sampler2D uField, uFloor; uniform float uPres, uDim, uSicht, uH, uR; varying vec2 vAt;
      void main(){
        float disc = smoothstep(.96, .7, length(vAt) / uR); if (disc <= 0.) discard;
        float x = vAt.x / (uH * 1.7778) + .5, z = vAt.y;      // metres from the feet towards the front
        // feet: what the figure covers just above the sole
        float sole = texture2D(uFloor, vec2(.5)).r;
        float foot = 0.; for (int i = -2; i <= 2; i++) foot += texture2D(uField, vec2(x + float(i) * .007, sole + .025)).r + .6 * texture2D(uField, vec2(x + float(i) * .012, sole + .08)).r;
        foot = clamp(foot / 5., 0., 1.);
        float near = foot * exp(-pow(z / (.035 * uH), 2.)), soft = exp(-(vAt.x * vAt.x / pow(.2 * uH, 2.) + z * z / pow(.11 * uH, 2.)));
        float shade = clamp(near * 1.1 + soft * .55, 0., .93) * uPres;
        vec3 light = vec3(0.);
        if (z > 0.) { float up = z / uH * 1.5; vec2 at = vec2(x + sin(z * 7. + x * 40.) * .002, sole + up);
          vec4 f = texture2D(uField, at); float a = smoothstep(.2, .7, f.r) * smoothstep(.55, 0., up) * uPres;
          light = mix(calm(uA, .55), mix(vec3(.7, .65, .55), uC, .3), smoothstep(.4, .8, f.g)) * a * .2; }
        gl_FragColor = vec4(light * uDim, shade) * disc * uSicht; }` });

  // ---------------------------------------------------------------- places
  const floors = [];
  function figur(parent, order) {
    const g = new THREE.Group(); g.visible = false; g.userData = { order, parts: {}, floor: null }; parent.add(g); return g;
  }
  function zeigen(g, s, dim, sicht) {
    const name = s.look ??= look(), d = g.userData; 
    if (!d.parts[name]) { d.parts[name] = LOOKS[name](); for (const m of d.parts[name]) { m.frustumCulled = false; m.renderOrder += d.order; g.add(m); } }
    for (const [k, list] of Object.entries(d.parts)) for (const m of list) { m.visible = k === name; if (k !== name) continue;
      const u = m.material.uniforms; u.uField.value = s.g.a.texture; u.uFloor.value = s.g.fa.texture; u.uFuss.value = s.clip.fuss ?? .07; u.uPres.value = s.pres; u.uDim.value = dim; u.uSicht.value = sicht; }
    g.visible = true;
  }
  // y = height of the deck, r = radius of the platform
  function boden(g, s, y, r, sicht) {
    let f = g.userData.floor;
    if (!f) { f = g.userData.floor = new THREE.Mesh(floorGeo, floorMat()); f.renderOrder = 15; g.parent.add(f); floors.push(f); }
    const u = f.material.uniforms; u.uField.value = s.g.a.texture; u.uPres.value = s.pres; u.uSicht.value = sicht; u.uFloor.value = s.g.fa.texture; u.uH.value = g.scale.y; u.uR.value = r;
    f.position.set(g.position.x, y, g.position.z); f.rotation.y = g.rotation.y; f.scale.set(2 * r, 1, 2 * r); f.visible = true;
  }
  const leer = () => floors.forEach(f => f.visible = false);

  updaters.push(t => {
    clock.value = t;
    const kap = STREAM.st?.kapitel?.id; if (kap !== chapter) { chapter = kap; turn++; }
    const F = window.UMBAU?.farben; if (F) { col.uA.value.copy(F.a); col.uB.value.copy(F.b); if (F.c) col.uC.value.copy(F.c); }
    col.uBeat.value = Math.pow(1 - (STREAM.beat() % 1 + 1) % 1, 2);
  });
  window.FIGUREN = { buf, update, figur, zeigen, boden, leer, get look() { return look(); }, LOOKS, NAMES, COMMON, uni };
}
