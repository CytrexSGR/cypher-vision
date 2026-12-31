// Cypher Vision · 16h-trommeln (classic script): the island set 'trommeln' (see 16f-umbau). Few, big, beautiful: a horseshoe of carved,
// weathered, mossy standing stones resting in firelight, one soft light wandering from stone to stone (one per beat); fire bowls that
// breathe slowly; crystals and mushrooms at the rim and under the island; from stufe 2 great roped drums, each played by a small stone golem, and soft carved golem shadows of
// dancers on the stones; in stufe 3 a slow floating stone ring and a great crystal heart under the island. Nothing flashes.
// The front stays empty and everything inside the view to the LED wall stays low.
{
  const N = 16, ND = 6, NB = 4, NR = 14, NC = 32, NM = 20, NE = 180, TAU = Math.PI * 2, D2R = Math.PI / 180;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
  let G, o, tc, bowls, coals, flames, flameAttr, floor, crystals, stems, caps, embers, ePos, eP, ring, heart, halo, warm, rubble;
  const S = [], DR = [], CR = [], MU = [], flameAt = [], shadows = [];
  // targets of the music graph (16g-graph); all zero = the stones as before
  const FELL = new Float64Array(6), PILZ = new Float64Array(8), KRIS = new Float64Array(8), GV = { funken: 0, gluehen: 0 };
  let feuerfunken = null, gluehen = null;
  window.GRAPH?.ziel('trommeln.skins', { art: 'licht', stellen: 6, name: 'Drum skins', setze: (v, i) => { FELL[i] = v; } });
  window.GRAPH?.ziel('trommeln.sparks', { art: 'licht', name: 'Sparks', setze: v => { GV.funken = v; } });
  window.GRAPH?.ziel('trommeln.mushrooms', { art: 'licht', stellen: 8, name: 'Mushrooms', setze: (v, i) => { PILZ[i] = v; } });
  window.GRAPH?.ziel('trommeln.crystals', { art: 'licht', stellen: 8, name: 'Crystals', setze: (v, i) => { KRIS[i] = v; } });
  window.GRAPH?.ziel('trommeln.fireflies', { art: 'licht', name: 'Fireflies', setze: v => { GV.gluehen = v; } });
  const fire = new THREE.Color(), hot = new THREE.Color(0xff6a14);
  const shared = { uTime: null, uFire: { value: fire }, uBreath: { value: .5 } };
  const floorU = { uLv: { value: new Float32Array(N) }, uBurn: { value: 0 }, uK: { value: 0 }, uFire: { value: fire } };
  let bass = 0, brk = 0, build = 0, burn = 0, s2 = 0, s3 = 0, dropBar = -99;
  const FORCED = +new URLSearchParams(location.search).get('stufe') || 0;   // ?stufe=3 to look at a later stage

  const inst = (geo, mat, n, colour) => {
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; G.add(m);
    if (colour) for (let i = 0; i < n; i++) m.setColorAt(i, tc.set(0x000000));
    return m;
  };
  const put = (m, i, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => {
    o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  };
  const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const rough = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .92, ...extra });
  const moved = (...m) => { for (const x of m) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; } };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };

  // smooth value noise for the shape of the rock
  const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(x - i, 0, 1), v = smooth(y - j, 0, 1), w = smooth(z - k, 0, 1), L = THREE.MathUtils.lerp;
    const q = (a, b) => L(hsh(i, j + a, k + b), hsh(i + 1, j + a, k + b), u);
    return L(L(q(0, 0), q(1, 0), v), L(q(0, 1), q(1, 1), v), w);
  };
  // a standing stone: tapered, rounded, broken; base at y 0, carved face towards +z
  const stoneGeo = (w, h, d, seed) => {
    const g = new THREE.BoxGeometry(1, 1, 1, 12, 34, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * 2, t = p.getY(i) + .5, z = p.getZ(i) * 2;
      const taper = (1 - .28 * t * t) * (1 - .45 * smooth(t, .86, 1.02)), round = 1 - .16 * x * x * z * z;
      const top = t > .9 ? (vn(x * 1.7 + seed, z * 1.7, seed) - .5) * h * .09 + x * (hsh(seed, 1, 2) - .5) * h * .08 : 0;
      let X = x * w / 2 * taper * round, Y = t * h + top, Z = z * d / 2 * taper * round;
      const n = (a, f) => (vn(X * f + seed, Y * f, Z * f + a) - .5);
      X += n(1, .55) * w * .28 + n(2, 1.9) * .22; Z += n(3, .55) * d * .45 + n(4, 1.9) * .18; Y += n(5, 1.3) * .3;
      p.setXYZ(i, X, Y, Z);
    }
    g.computeVertexNormals(); return g;
  };
  // the carvings: sixteen signs (spiral, rings, chevrons, dots, sun) between two notched bands, one atlas cell each
  const carvings = () => canvas(1024, 2048, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 2048); c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = c.lineJoin = 'round'; c.shadowColor = '#fff'; c.shadowBlur = 6;
    const line = pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
    const circle = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
    const dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    for (let n = 0; n < N; n++) {
      c.save(); c.translate(n % 4 * 256 + 128, (n >> 2) * 512); c.lineWidth = 9;
      for (const y of [70, 434]) { line([[-78, y], [78, y]]); for (let x = -66; x <= 66; x += 22) line([[x, y + 14], [x + (n % 2 ? 11 : -11), y + 32]]); }
      const kind = n % 4; c.lineWidth = 12;
      if (kind === 0) line(Array.from({ length: 120 }, (_, i) => { const a = i * .17 + n, r = 4 + i * .62; return [Math.cos(a) * r, 220 + Math.sin(a) * r]; }));
      else if (kind === 1) { for (const r of [24, 50, 78]) circle(0, 220, r); dot(0, 220, 9); }
      else if (kind === 2) { for (let k = 0; k < 4; k++) line([[-70, 150 + k * 46], [0, 190 + k * 46], [70, 150 + k * 46]]); }
      else { circle(0, 220, 34); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + n; line([[Math.cos(a) * 52, 220 + Math.sin(a) * 52], [Math.cos(a) * 82, 220 + Math.sin(a) * 82]]); } }
      for (let k = 0; k <= n % 5 + 1; k++) dot((k - (n % 5 + 1) / 2) * 30, 345, 8);
      line(Array.from({ length: 9 }, (_, k) => [-64 + k * 16, 390 + (k % 2) * 16]));
      c.restore();
    }
  });
  const stoneMat = (tex, i, w, h, pale = 1) => {
    const u = { uCarve: { value: tex }, uCell: { value: new THREE.Vector2(i % 4, i >> 2) }, uSize: { value: new THREE.Vector2(w, h) }, uLit: { value: 0 }, uPale: { value: pale }, uGlow: { value: new THREE.Color() } };
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { uFire: shared.uFire, uBreath: shared.uBreath });
      s.vertexShader = 'varying vec3 vP, vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN = normal;');
      s.fragmentShader = `varying vec3 vP, vN; uniform sampler2D uCarve; uniform vec2 uCell, uSize; uniform float uLit, uBreath, uPale; uniform vec3 uGlow, uFire;
        float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
        float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
                     mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
        float carve(vec2 q){ if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.; return texture2D(uCarve, vec2((uCell.x + q.x)/4., 1. - (uCell.y + 1. - q.y)/4.)).r; }
        ` + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float big = n3(vP*.7 + uCell.x*7.), mid = n3(vP*2.3), fine = n3(vP*9.), tiny = n3(vP*23.);
          vec3 rock = mix(vec3(.065,.056,.050), vec3(.23,.20,.165), big*.7 + mid*.3) * (.72 + .56*fine) * (.85 + .3*tiny);
          rock *= 1. - .25*smoothstep(.55, .75, n3(vec3(vP.x*4., vP.y*.5, vP.z*4.)));       // rain streaks
          float crack = smoothstep(.035, .0, abs(n3(vP*vec3(1.1,.5,1.1) + mid*.6) - .5));
          rock *= 1. - .65*crack;
          rock = mix(rock, vec3(.34,.33,.25), smoothstep(.72, .86, n3(vP*3.7 + 9.)) * .5);      // pale lichen
          float t = vP.y / uSize.y;
          float moss = smoothstep(.52, .68, n3(vP*1.3 + 4.)*.7 + mid*.3 + .28*smoothstep(.25, .8, normalize(vN).y) + .22*(1. - smoothstep(.02, .3, t)));
          rock = mix(rock, mix(vec3(.035,.085,.012), vec3(.15,.23,.035), fine) * (.7 + .6*tiny), moss);
          rock = mix(rock, rock*uPale + .03*(uPale - 1.), 1. - .6*moss);
          vec2 q = vec2(vP.x / (uSize.x*.82) + .5, (vP.y - uSize.y*.2) / (uSize.y*.68));
          float face = smoothstep(.55, .85, normalize(vN).z) * step(0., vP.z), cut = carve(q) * face;
          float lip = max(0., carve(q - vec2(.0, .012)) - carve(q)) * face;                         // lit lower edge of the groove
          diffuseColor.rgb = rock * (1. - .72*cut*(1. - .6*moss)) + vec3(.14,.11,.08)*lip;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float low = exp(-t*3.2), inner = .35 + .65*smoothstep(-.1, .8, normalize(vN).z);
          totalEmissiveRadiance += diffuseColor.rgb * uFire * inner * low * (.7 + .8*uBreath);
          totalEmissiveRadiance += uGlow * uLit * (cut*1.5 + diffuseColor.rgb*.9*(.4 + .6*face));`);
    };
    m.customProgramCacheKey = () => 'cvStone';
    window.STOFF?.auf(m, 'fels', { detail: true, meter: 4.5, farbe: .25, staerke: .9, normal: 1.5 });
    return { m, u };
  };

  // a soft shadow play: firelight on a stone face, three procedural figures in front of the fire
  const shadowMat = seed => new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uPhase: { value: 0 }, uRaise: { value: .2 }, uGlow: { value: 0 }, uSeed: { value: seed }, uCol: { value: fire } },
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `
      uniform float uTime, uPhase, uRaise, uGlow, uSeed; uniform vec3 uCol; varying vec2 vUv;
      // a stone piece from a to b: a tapered block with a joint gap at both ends
      float seg(vec2 p, vec2 a, vec2 b, float ra, float rb){
        vec2 ba = b - a; float l = length(ba); vec2 u = ba / l, q = p - (a + b) * .5; q = vec2(dot(q, u), dot(q, vec2(-u.y, u.x)));
        vec2 d = abs(q) - vec2(l * .5 - .006, mix(ra, rb, clamp(q.x / l + .5, 0., 1.))) + .01;
        return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .01;
      }
      // the golem; chest and head come back for the carvings
      float dancer(vec2 p, float ph, float seed, out vec2 chest, out vec2 head){
        float w = sin(3.14159 * ph + seed), b = .5 - .5 * cos(6.28318 * ph), sw = .06 * w;
        vec2 hip = vec2(sw, .41 - .04 * (1. - b)); chest = vec2(sw * 1.6 + .03 * sin(1.5708 * ph + seed), hip.y + .25);
        head = chest + vec2(.025 * w, .17);
        float d = seg(p, hip + vec2(0., -.04), chest + vec2(0., .07), .075, .14);
        d = min(d, seg(p, head - vec2(0., .06), head + vec2(0., .055), .072, .055));
        for (int i = 0; i < 2; i++) {
          float s = float(i) * 2. - 1., lift = max(0., s * w);
          vec2 knee = vec2(s * .12 + sw * .5, .22 + lift * .07), foot = vec2(s * .15 + s * lift * .04, .02 + lift * .09);
          d = min(d, min(seg(p, hip + vec2(s * .05, -.02), knee, .045, .038), seg(p, knee, foot, .036, .055)));
          float q = mix(-.9 + sin(3.14159 * ph + seed * 2. + s), 1.15 + .35 * w * s, uRaise);
          vec2 sh = chest + vec2(s * .15, .04), el = sh + vec2(s * cos(q), sin(q)) * .16;
          float q2 = q + .9 + .5 * sin(3.14159 * ph + seed + s * 2.);
          vec2 hand = el + vec2(s * cos(q2), sin(q2)) * .17;
          d = min(d, min(seg(p, sh, el, .042, .032), seg(p, el, hand, .032, .055)));
        }
        return d;
      }
      void main(){
        float glow = smoothstep(.58, .1, length((vUv - vec2(.5, .42)) * vec2(1.15, .8)) + (fbm(vUv * 3. + vec2(0., -uTime * .2)) - .5) * .14);
        vec2 p = (vUv - vec2(.5, .14)) / .68;
        float soft = .012 + .03 * vUv.y;
        vec2 chest, head;
        float sh = 1. - smoothstep(-soft, soft * 1.6, dancer(p, uPhase, uSeed, chest, head));
        vec2 k = p - chest; float r = length(k);
        float spiral = smoothstep(.34, .12, abs(fract(r * 34. - atan(k.y, k.x) / 6.28318) - .5)) * smoothstep(.085, .065, r);
        vec2 e = abs(p - head - vec2(0., .005)); e.x = abs(e.x - .025);
        float eyes = 1. - smoothstep(0., .008, max(e.x - .014, e.y - .004));
        float carved = max(spiral * .65, eyes) * sh;
        sh = max(sh, 1. - smoothstep(.08, .17, vUv.y));
        vec3 c = mix(uCol, vec3(1., .65, .25), glow * .5) * (1. - sh * .92) + vec3(1., .72, .32) * carved;
        gl_FragColor = vec4(c, glow * uGlow);
      }`
  });

  const skinTex = () => canvas(512, 512, c => {
    const g = c.createRadialGradient(256, 256, 20, 256, 256, 256);
    for (const [at, col] of [[0, '#6e4f33'], [.22, '#8d6c49'], [.34, '#c9a878'], [.8, '#b8925f'], [.93, '#8a6238'], [1, '#4e321c']]) g.addColorStop(at, col);
    c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${i % 2 ? '60,35,15' : '245,220,180'},${rnd(.03, .11)})`; c.beginPath(); c.ellipse(rnd(0, 512), rnd(0, 512), rnd(1, 14), rnd(1, 7), rnd(0, 3), 0, TAU); c.fill(); }
    c.strokeStyle = '#f0ddb8'; c.lineWidth = 2; for (let i = 0; i < 90; i++) { const a = rnd(0, TAU); c.beginPath(); c.moveTo(256 + Math.cos(a) * 232, 256 + Math.sin(a) * 232); c.lineTo(256 + Math.cos(a) * 254, 256 + Math.sin(a) * 254); c.stroke(); }
  });
  const woodTex = () => canvas(1024, 256, c => {
    for (let s = 0; s < 24; s++) { const x = s * 1024 / 24, v = rnd(-14, 14);
      c.fillStyle = `rgb(${112 + v},${58 + v * .6},${26 + v * .3})`; c.fillRect(x, 0, 1024 / 24 + 1, 256); c.fillStyle = 'rgba(20,8,2,.6)'; c.fillRect(x, 0, 3, 256);
      for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(40,16,4,${rnd(.1, .4)})`; c.fillRect(x + rnd(3, 40), rnd(0, 200), rnd(1, 2.5), rnd(30, 180)); } }
    for (const [y, h] of [[22, 34], [200, 34]]) { c.fillStyle = '#2a1609'; c.fillRect(0, y, 1024, h); c.fillStyle = '#d9a35a';
      for (let x = 0; x < 1024; x += 42.67) { c.beginPath(); c.moveTo(x, y + h - 5); c.lineTo(x + 21, y + 5); c.lineTo(x + 42, y + h - 5); c.lineTo(x + 36, y + h - 5); c.lineTo(x + 21, y + 14); c.lineTo(x + 6, y + h - 5); c.fill(); } }
  });

  const bau = group => {
    G = group; o = new THREE.Object3D(); tc = new THREE.Color(); shared.uTime = U.uTime;

    // ---- 16 standing stones, from front right to front left; tall on the flanks, low behind the booth
    const tex = carvings();
    for (let i = 0; i < N; i++) {
      const a = (38 + i * 284 / (N - 1)) * D2R, r = 26.5, x = Math.sin(a) * r, z = Math.cos(a) * r;
      const h = z > 8 ? 8 + (i % 2) * 1.5 : 8 + 5 * smooth(Math.abs(x), 19, 26) + (i % 2);
      const w = h > 12 ? 5 : 4.2, st = stoneMat(tex, i, w, h), m = mesh(G, stoneGeo(w, h, 2.6, i * 3.7 + 1), st.m, x, 0, z);
      m.rotation.set(0, a + Math.PI, rnd(-.035, .035));
      S.push({ a, x, z, h, w, m, u: st.u });
    }
    // fallen rubble at their feet
    rubble = inst(stoneGeo(1, 1, 1, 41), rough(0x3b352e), 64);
    window.STOFF?.auf(rubble.material, 'fels', { meter: 2.5, farbe: .25, normal: 1.4 });
    for (let i = 0; i < 64; i++) { const s = S[i % N], a = s.a + rnd(-.09, .09), r = rnd(24.2, 29), k = rnd(.4, 1.3); put(rubble, i, Math.sin(a) * r, -.2, Math.cos(a) * r, rnd(0, 6), k * 1.4, k * .8, k); }

    // ---- soft dancer shadows on the four biggest stones
    [...S].sort((p, q) => q.h - p.h).slice(0, 4).forEach((s, i) => {
      const m = mesh(G, new THREE.PlaneGeometry(s.w * 1.15, s.h * .8), shadowMat(i * 2.3 + .5), Math.sin(s.a) * 24, s.h * .43, Math.cos(s.a) * 24);
      m.rotation.y = s.a + Math.PI; shadows.push(m);
    });

    // ---- fire bowls at the four corners of the stage, and a small fire on top of six stones
    bowls = inst(new THREE.LatheGeometry([[0, 0], [1.3, 0], [1.1, .25], [.45, .6], [.4, 1.9], [.8, 2.3], [1.9, 3.1], [2.15, 3.55], [2.25, 3.65], [2.1, 3.8], [1.75, 3.5], [0, 3.2]].map(p => new THREE.Vector2(...p)), 28), rough(0x7a4a26, { metalness: .75, roughness: .45, side: THREE.DoubleSide }), NB);
    window.STOFF?.auf(bowls.material, 'rost', { meter: 2.5, farbe: .4, objekt: true });
    coals = inst(new THREE.SphereGeometry(1.7, 20, 8, 0, TAU, 0, Math.PI / 2).scale(1, .3, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), NB, true);
    for (const a of [62, 118, 242, 298]) flameAt.push({ x: Math.sin(a * D2R) * 17, z: Math.cos(a * D2R) * 17, y: 3.3 });
    for (const i of [2, 4, 6, 9, 11, 13]) flameAt.push({ x: S[i].x, z: S[i].z, y: S[i].h - .2, stone: i });
    const nf = flameAt.length, flameSize = new Float32Array(nf * 2); flameAttr = new THREE.InstancedBufferAttribute(flameSize, 2).setUsage(THREE.DynamicDrawUsage);
    const fg = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0); fg.setAttribute('aSize', flameAttr);
    flames = inst(fg, new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, uCol: { value: fire } }, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,   // covers in daylight, glows at night
      vertexShader: `attribute vec2 aSize; varying vec2 vUv; varying float vS;
        void main(){ vUv = uv; vS = float(gl_InstanceID) * 3.7;
          vec4 c = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
          vec3 up = normalize((modelViewMatrix * vec4(0., 1., 0., 0.)).xyz), right = normalize(cross(up, vec3(0., 0., 1.)) + vec3(1e-4, 0., 0.));
          gl_Position = projectionMatrix * vec4(c.xyz + right * position.x * aSize.x + up * position.y * aSize.y + vec3(0., 0., 1.), 1.); }`,
      fragmentShader: GLSL_NOISE + `uniform float uTime; uniform vec3 uCol; varying vec2 vUv; varying float vS;
        void main(){
          float y = vUv.y, n = fbm(vec2(vUv.x * 3. + vS, y * 2.4 - uTime * 1.1)), m = fbm(vec2(vUv.x * 6. + vS, y * 4.5 - uTime * 1.7));
          float x = vUv.x - .5 + (n - .5) * .34 * y + (m - .5) * .1;
          float w = .42 * sqrt(smoothstep(0., .16, y)) * pow(max(0., 1. - y), .7);
          float f = smoothstep(w, w * .15, abs(x)) * smoothstep(0., .55, n + .55 - y);
          vec3 c = mix(uCol * .7, vec3(1., .5, .07), smoothstep(.15, .8, f * (1. - y * .6)));
          c = mix(c, vec3(1., .82, .4), smoothstep(.75, 1., f * (1. - y)));
          gl_FragColor = vec4(c * f, f * .75);
        }`
    }), nf);
    for (let i = 0; i < nf; i++) put(flames, i, flameAt[i].x, flameAt[i].y, flameAt[i].z);

    // ---- the floor between stage and stones: two thin carved rings, a soft ray to the lit stone, the fire ring of the drop
    floor = mesh(G, new THREE.RingGeometry(12, 29.8, 128, 1), new THREE.ShaderMaterial({
      uniforms: { uTime: U.uTime, ...floorU }, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 vP; void main(){ vP = vec2(position.x, -position.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: GLSL_NOISE + `uniform float uTime, uLv[16], uBurn, uK; uniform vec3 uFire; varying vec2 vP;
        void main(){
          float r = length(vP), a = mod(atan(vP.x, vP.y), 6.2831853), deg = degrees(a);
          float fi = (deg - 38.) / (284. / 15.), i = floor(fi + .5), on = step(-.5, fi) * step(fi, 15.5);
          float v = 0.; for (int k = 0; k < 16; k++) if (float(k) == i) v = uLv[k];
          float ray = smoothstep(.45, .05, abs(fi - i)) * smoothstep(15., 24., r) * on * v;
          float line = (smoothstep(.2, .08, abs(r - 21.)) + smoothstep(.2, .08, abs(r - 29.2))) * on;
          vec3 c = mix(uFire * .25, uFire, ray);
          float al = max(line * .5, ray * .5);
          float f = uBurn * exp(-abs(r - 28.) * .9) * smoothstep(.25, .75, fbm(vec2(a * 14., r * .8 - uTime))) * on;
          c = mix(c, mix(uFire, vec3(1., .65, .2), f), min(1., f * 1.4));
          gl_FragColor = vec4(c, max(al, f) * uK);
        }`
    }), 0, .12, 0);
    floor.rotation.x = -Math.PI / 2;

    // ---- clusters of crystals and mushrooms at the rim (those under the island: 16i-nebeninseln)
    crystals = inst(new THREE.CylinderGeometry(0, 1, 1, 6).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .15, metalness: .2, emissive: 0x222222, flatShading: true }), NC, true);
    const axis = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < NC; i++) {
      const a = (48 + (i >> 2) * 38 + rnd(-3, 3)) * D2R, r = rnd(28.6, 29.8), main = i % 4 === 0;
      axis.set(Math.sin(a) * .3, 1, Math.cos(a) * .3); axis.x += rnd(-.35, .35); axis.z += rnd(-.35, .35); axis.normalize();
      CR.push({ x: Math.sin(a) * r, y: -.3, z: Math.cos(a) * r, q: new THREE.Quaternion().setFromUnitVectors(Y, axis),
        len: rnd(1.4, 2.8) * (main ? 1.6 : 1), del: rnd(0, .35), c: (i >> 2) % 2 });
    }
    stems = inst(new THREE.CylinderGeometry(.45, .8, 1, 10, 3).translate(0, .5, 0), rough(0xc9bd9f), NM);
    caps = inst(new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, Math.PI * .52), new THREE.MeshBasicMaterial({ map: canvas(512, 128, c => {
      const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#666'); c.fillStyle = g; c.fillRect(0, 0, 512, 128);
      c.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 60; i++) { c.beginPath(); c.ellipse(rnd(0, 512), rnd(10, 100), rnd(4, 12), rnd(3, 7), 0, 0, TAU); c.fill(); }
    }), toneMapped: false, side: THREE.DoubleSide }), NM, true);
    for (let i = 0; i < NM; i++) {
      const a = (50 + (i >> 2) * 65 + rnd(-4, 4)) * D2R, r = rnd(22.6, 24.4), h = rnd(.6, 1.6) * (i % 4 ? 1 : 1.7);
      MU.push({ x: Math.sin(a) * r, y: 0, z: Math.cos(a) * r, a, h, w: h * rnd(.5, .7), del: rnd(0, .4), ph: rnd(0, TAU) });
    }

    feuerfunken = window.GRAPH?.punkte(G, NB * 16, { color: 0xffb347, size: .7 });
    gluehen = window.GRAPH?.punkte(G, 60, { color: 0xd8ff7a, size: .38 });

    // ---- embers over the fires
    ePos = new Float32Array(NE * 3); const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ePos, 3).setUsage(THREE.DynamicDrawUsage));
    embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: DOT, alphaTest: .01, size: .55, color: 0xff8a2a, transparent: true, depthWrite: false }));
    embers.frustumCulled = false; G.add(embers);
    eP = Array.from({ length: NE }, (_, i) => ({ at: i % flameAt.length, a: rnd(0, TAU), r: rnd(0, 1.2), y: rnd(0, 12), v: rnd(.4, 1) }));

    // ---- stufe 2: great drums with skin, hoops, rope lacing and pegs on rock slabs off the flanks, each with a drummer
    const skinMap = skinTex(), wood = rough(0xffffff, { map: woodTex(), roughness: .7 }), rope = rough(0xc7a46a), dark = rough(0x241208);
    // the drummers: little golems of pale mossy stone with a carved spiral each and two calm light slits
    const pale = rough(0xffffff, { map: canvas(256, 256, c => {
      c.fillStyle = '#8f897a'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1400; i++) { c.fillStyle = i % 5 === 0 ? `rgba(84,104,38,${rnd(.3, .8)})` : `rgba(${i % 2 ? '45,40,34' : '205,200,180'},${rnd(.12, .4)})`; c.beginPath(); c.ellipse(rnd(0, 256), rnd(0, 256), rnd(1, i % 5 === 0 ? 16 : 7), rnd(1, i % 5 === 0 ? 9 : 4), rnd(0, 3), 0, TAU); c.fill(); }
    }), emissive: 0x120a04, flatShading: true });
    const slit = new THREE.BoxGeometry(.55, .13, .12), slitMat = new THREE.MeshBasicMaterial({ color: 0xffc870, toneMapped: false });
    const block = stoneGeo(2, 2, 2, 53).translate(0, -1, 0), legG = stoneGeo(3.6, 6.6, 2.4, 61);
    const body = new THREE.LatheGeometry([[0, 0], [2.9, 0], [3.6, 1.2], [4.4, 3.8], [4.55, 5.6], [4.3, 7.5], [0, 7.5]].map(p => new THREE.Vector2(...p)), 40);
    const headG = new THREE.CircleGeometry(4.35, 48).rotateX(-Math.PI / 2), hoop = new THREE.TorusGeometry(1, .065, 10, 48).rotateX(Math.PI / 2);
    const cord = new THREE.CylinderGeometry(.11, .11, 1, 6), peg = new THREE.CylinderGeometry(.22, .15, 1.2, 8), slab = stoneGeo(13, 9, 12, 77), slabMat = rough(0x47403a), trunk = stoneGeo(4.4, 4.8, 2.8, 23), headG2 = stoneGeo(2.5, 2.3, 2.2, 31);
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const lacing = new THREE.InstancedMesh(cord, rope, 40);
    for (let i = 0; i < 40; i++) {
      const a0 = i / 40 * TAU, a1 = (i + 1) / 40 * TAU; va.set(Math.sin(i % 2 ? a1 : a0) * 4.55, 7.35, Math.cos(i % 2 ? a1 : a0) * 4.55); vb.set(Math.sin(i % 2 ? a0 : a1) * 4.25, 2.6, Math.cos(i % 2 ? a0 : a1) * 4.25);
      const d = vb.clone().sub(va), len = d.length(); o.position.copy(va).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(up, d.divideScalar(len)); o.scale.set(1, len, 1); o.updateMatrix(); lacing.setMatrixAt(i, o.matrix);
    }
    const pegs = new THREE.InstancedMesh(peg, dark, 10);
    for (let k = 0; k < 10; k++) { const b = k / 10 * TAU; o.position.set(Math.sin(b) * 4.7, 2.4, Math.cos(b) * 4.7); o.rotation.set(Math.cos(b) * .5, 0, -Math.sin(b) * .5); o.scale.set(1, 1, 1); o.updateMatrix(); pegs.setMatrixAt(k, o.matrix); }
    for (const deg of [68, 100, 130]) for (const side of [1, -1]) {
      const n = DR.length, a = deg * D2R * side, R = deg === 100 ? 46 : 41, g = new THREE.Group(); g.visible = false; G.add(g); g.rotation.y = a;
      mesh(g, slab, slabMat, 0, -9, 2);
      mesh(g, body, wood);
      const skin = rough(0xffffff, { map: skinMap, emissive: 0xffffff, emissiveMap: skinMap, emissiveIntensity: .1 });
      mesh(g, headG, skin, 0, 7.56);
      mesh(g, hoop, dark, 0, 7.45).scale.setScalar(4.45); mesh(g, hoop, rope, 0, 2.6).scale.setScalar(4.3);
      g.add(lacing.clone());
      g.add(pegs.clone());
      // the golem stands behind the drum (+z is outwards), its carved face turned inwards
      mesh(g, legG, pale, 0, 0, 6);
      const body2 = stoneMat(tex, (n % 4) * 4, 4.4, 4.8, 2.1), headM = stoneMat(tex, 15, 2.5, 6, 2.1);
      const torso = mesh(g, trunk, body2.m, 0, 6.2, 5.8); torso.rotation.y = Math.PI;
      const head = mesh(g, headG2, headM.m, 0, 11, 5.4); head.rotation.y = Math.PI;
      for (const sx of [-.48, .48]) mesh(g, slit, slitMat, sx, 12.25, 4.08);
      const arms = Array.from({ length: 4 }, () => mesh(g, block, pale));
      DR.push({ a, R, y: deg === 100 ? 2 : deg === 68 ? -5 : -2, g, skin, arms, u: body2.u, hit: 0 });
    }

    // ---- stufe 3: a slow floating ring and, under the island, a great crystal heart
    ring = inst(stoneGeo(2.6, 4.6, 1.6, 9).translate(0, -2.3, 0), rough(0x524a41, { emissive: 0x140b05 }), NR);
    heart = new THREE.Group(); heart.position.y = -60; G.add(heart);
    const gem = new THREE.LatheGeometry([[0, -1], [.75, -.55], [1, .5], [0, 1]].map(p => new THREE.Vector2(...p)), 6);
    const gemMat = new THREE.MeshStandardMaterial({ color: 0x3a140a, roughness: .12, metalness: .4, flatShading: true });
    heart.userData.mat = gemMat;
    mesh(heart, gem, gemMat).scale.set(3.4, 11, 3.4);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU, len = 4.5 + (i % 3) * 1.8, m = mesh(heart, gem, gemMat);
      m.scale.set(len * .24, len, len * .24); m.rotation.set(0, -a, -.55 - (i % 3) * .28, 'YXZ'); m.position.set(Math.cos(a) * len * .55, (i % 2) * 2.5 - 1.5, Math.sin(a) * len * .55);
    }
    halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); G.add(halo);

    // warm firelight on the booth; on the island itself so that the number of lights never changes while the show runs
    warm = new THREE.PointLight(0xffa04a, 0, 30, 1.6); warm.position.set(0, 6.5, 6); island.add(warm);
  };

  const A0 = new THREE.Vector3(), A1 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3();
  const bone = (m, r) => { const len = AX.subVectors(A1, A0).length(); m.position.copy(A0).addScaledVector(AX, .5); m.quaternion.setFromUnitVectors(UP, AX.divideScalar(len)); m.scale.set(r, len / 2, r); };

  const update = (t, dt, k, st) => {
    const stufe = FORCED || st;
    const beat = STREAM.beat(), bar = Math.floor(beat / 4) + 1, art = STREAM.art || 'lauf', e = r => 1 - Math.exp(-dt * r);
    const prog = art === 'aufbau' ? clamp(1 - STREAM.toDrop() / 8, 0, 1) : 0, dropping = art === 'lauf' && bar - dropBar < 16, F = UMBAU.farben;
    bass += (A.bass - bass) * e(1.2);
    brk += ((art === 'break' ? 1 : 0) - brk) * e(.8);
    build += (prog - build) * e(2);
    burn += ((dropping ? 1 : 0) - burn) * e(dropping ? 2 : .5);
    s2 = clamp(s2 + (stufe >= 2 ? dt : -dt) / 7, 0, 1); s3 = clamp(s3 + (stufe >= 3 ? dt : -dt) / 7, 0, 1);
    fire.copy(hot).lerp(F.a, .2);
    const breath = bass * .7 + .3 * (.5 + .5 * Math.sin(t * .8));
    shared.uBreath.value = breath * (1 - brk * .5) + burn * .9;

    // ---- the stones rise one after the other; one soft light wanders round, one stone per beat
    for (let i = 0; i < N; i++) {
      const s = S[i], g = smooth(k, i % 8 * .05, .6 + i % 8 * .05), d = (((beat - i) % N) + N) % N;
      let v = d < .35 ? smooth(d, 0, .35) : 1 - smooth(d, .35, 1.5);
      if (art === 'aufbau') v = smooth(prog * N - i, 0, 1) * (.5 + .4 * prog);
      else v *= 1 - brk * .5;
      v = v * (1 - burn) + burn * .45;
      s.m.position.y = -(1 - g) * (s.h + 3); s.m.visible = g > 0;
      s.u.uLit.value = v; s.u.uGlow.value.copy(F.a).lerp(hot, .45 + burn * .4);
      floorU.uLv.value[i] = v * (1 - burn);
    }
    for (let i = 0; i < shadows.length; i++) {
      const m = shadows[i], u = m.material.uniforms; m.visible = s2 > 0 && k > .9;
      u.uPhase.value = beat / 2; u.uRaise.value += ((dropping ? .9 : art === 'aufbau' ? prog * .8 : .15) - u.uRaise.value) * e(1.5);
      u.uGlow.value = s2 * (.6 + burn * .25 - brk * .35);
    }

    // ---- the fires breathe slowly; embers in the break, high flames in the drop
    const size = (1 - brk * .8) * (.65 + breath * .5 + burn * .35 + build * .3) * k;
    for (let i = 0; i < flameAt.length; i++) {
      const f = flameAt[i];
      if (i < NB) {
        const y = -(1 - k) * 6; put(bowls, i, f.x, y, f.z); put(coals, i, f.x, y + 3.25, f.z); put(flames, i, f.x, y + 3.3, f.z);
        coals.setColorAt(i, tc.copy(fire).multiplyScalar(.55 + breath * .45));
        flameAttr.array[i * 2] = 3 + size * 1.8; flameAttr.array[i * 2 + 1] = .8 + size * 5.4;
      } else {
        const h = k > .9 ? (1.6 + breath * 1.2 + burn * 4.5) * (1 - brk * .7) : 0;
        flameAttr.array[i * 2] = h ? 1.8 + burn * 1.4 : 0; flameAttr.array[i * 2 + 1] = h;
      }
    }
    flameAttr.needsUpdate = true; moved(bowls, coals, flames); rubble.position.y = -(1 - k) * 4;
    floorU.uBurn.value = burn; floorU.uK.value = k;
    warm.intensity = k * (28 + breath * 26 + burn * 20 - brk * 14);

    for (let i = 0; i < NE; i++) {
      const q = eP[i], f = flameAt[q.at];
      q.y += dt * q.v * (1.4 + build * 2.5 + burn * 3); q.a += dt * .35;
      if (q.y > 8 + burn * 8 + q.v * 6) { q.y = 0; q.r = rnd(0, 1.4); }
      const r = q.r + q.y * .14, vis = k > .9 && (q.at < NB || brk < .5);
      ePos[i * 3] = f.x + Math.sin(q.a) * r; ePos[i * 3 + 1] = vis ? f.y + q.y : -90; ePos[i * 3 + 2] = f.z + Math.cos(q.a) * r;
    }
    embers.geometry.attributes.position.needsUpdate = true;
    // a burst of sparks out of the bowls: it climbs while its light dies
    if (feuerfunken && feuerfunken.zeig(k > .9 ? GV.funken : 0)) for (let i = 0; i < NB * 16; i++) {
      const f = flameAt[i % NB], a = i * 2.4, up = (1 - GV.funken) * (3 + i % 7), r = .5 + (1 - GV.funken) * (1 + i % 3);
      feuerfunken.pos[i * 3] = f.x + Math.sin(a) * r; feuerfunken.pos[i * 3 + 1] = f.y + 1 + up; feuerfunken.pos[i * 3 + 2] = f.z + Math.cos(a) * r;
    }
    if (gluehen && gluehen.zeig(GV.gluehen * k)) for (let i = 0; i < 60; i++) {
      const a = i * 2.4 + t * (.2 + (i % 5) * .04), r = 21 + (i * 7 % 9);
      gluehen.pos[i * 3] = Math.sin(i * 1.7) * r + Math.sin(a) * 1.2; gluehen.pos[i * 3 + 1] = 1.5 + (i * 3 % 6) + Math.sin(a * 1.7) * .7; gluehen.pos[i * 3 + 2] = Math.cos(i * 1.7) * r + Math.cos(a) * 1.2;
    }

    for (let i = 0; i < NC; i++) {
      const c = CR[i], g = smooth(k, c.del, c.del + .6);
      o.position.set(c.x, c.y, c.z); o.quaternion.copy(c.q); o.scale.set(c.len * .17 * g, c.len * g, c.len * .17 * g); o.updateMatrix(); crystals.setMatrixAt(i, o.matrix);
      crystals.setColorAt(i, tc.copy(c.c ? F.b : F.c).multiplyScalar(.8 + 2.2 * KRIS[(i >> 2) % 8]));
    }
    crystals.material.emissive.copy(F.b).multiplyScalar(.16 + brk * .25 + breath * .1 + burn * .1);
    for (let i = 0; i < NM; i++) {
      const m = MU[i], g = smooth(k, m.del, m.del + .55);
      put(stems, i, m.x, m.y, m.z, m.a, m.w * .28 * g, m.h * g, m.w * .28 * g);
      put(caps, i, m.x, m.y + (m.h - m.w * .15) * g, m.z, m.a, m.w * g, m.w * .65 * g, m.w * g);
      caps.setColorAt(i, tc.copy(i % 2 ? F.c : F.b).multiplyScalar(.55 + brk * (.35 + .15 * Math.sin(t * .5 + m.ph)) + breath * .1 + 1.5 * PILZ[i % 8]));
    }
    moved(crystals, stems, caps);

    // ---- great drums: a calm figure, one stroke every two beats, passing from drum to drum
    const stroke = beat / 2, who = ((Math.floor(stroke) % ND) + ND) % ND, ph = stroke - Math.floor(stroke);
    for (let i = 0; i < ND; i++) {
      const d = DR[i], g = smooth(s2, i * .08, i * .08 + .6) * k; d.g.visible = g > 0;
      if (!d.g.visible) continue;
      d.g.position.set(Math.sin(d.a) * d.R, d.y - (1 - g) * 45 + Math.sin(t * .4 + i) * .5, Math.cos(d.a) * d.R);
      // lift during the two beats before the stroke, fall on the beat
      const hit = i === who && brk < .5 ? Math.exp(-ph * 4) : 0, lift = i === (who + 1) % ND ? smooth(ph, .1, .8) * (1 - smooth(ph, .9, 1)) : .15;
      d.hit += (hit - d.hit) * e(12);
      d.skin.emissiveIntensity = .08 + d.hit * .5 + burn * .12 + .9 * FELL[i];
      // its spiral glows softly on its own stroke
      d.u.uLit.value = .12 + d.hit * .8 + burn * .2 + .6 * FELL[i]; d.u.uGlow.value.copy(F.a).lerp(hot, .5);
      for (let n = 0; n < 2; n++) {
        const sx = n ? 1 : -1, u = lift * (n === (who >> 0) % 2 ? 1 : .6);
        A0.set(sx * 2, 10.5, 5.6); A1.set(sx * 3.8, 9.2 + u * 2.4, 3.8); bone(d.arms[n * 2], .7);
        A0.copy(A1); A1.set(sx * 2, 8.1 + u * 5, 1.2); bone(d.arms[n * 2 + 1], .8);
      }
    }

    // ---- floating ring, turning very slowly with the bars
    for (let i = 0; i < NR; i++) {
      const a = beat / 4 * TAU / 64 + i / NR * TAU, g = smooth(s3, i % 6 * .07, .55 + i % 6 * .07) * k, R = 33.5 + (1 - g) * 30, sc = g > 0 ? (i % 2 ? 1.6 : 1.1) : 0;
      put(ring, i, Math.sin(a) * R, -5 + Math.sin(a * 2 + t * .3) * 1.6 - (1 - g) * 30, Math.cos(a) * R, a, sc);
    }
    moved(ring);
    // ---- the surprise: the crystal heart under the island, breathing
    const hs = smooth(s3, .2, 1) * k; heart.visible = halo.visible = hs > 0;
    heart.scale.setScalar(Math.max(.001, hs) * (1 + breath * .05)); heart.rotation.y = t * .1;
    heart.userData.mat.emissive.copy(fire).lerp(F.c, .3).multiplyScalar(.2 + breath * .3 + burn * .2);
    halo.position.copy(heart.position); halo.scale.setScalar((38 + breath * 8 + burn * 8) * hs); halo.material.color.copy(fire); halo.material.opacity = .32 * hs;
  };

  STREAM.on('drop', bar => { dropBar = bar; });
  UMBAU.reg('trommeln', { bau, update, drop: bar => { dropBar = bar; }, ende: () => { if (warm) warm.intensity = 0; } });
}
