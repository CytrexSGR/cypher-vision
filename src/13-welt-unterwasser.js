// Cypher Vision · 13-welt-unterwasser (classic script, loaded last by boot.js when the page runs with ?welt=unterwasser)
// ---------------------------------------------------------------- World: under water (track: Underwater Groove, 122 BPM, dub techno)
// The island becomes a reef plateau on the sea floor. Space goes away (sky, stars, rift, neighbour islands, planet,
// rift particles, ships, skirmishes); stage, DJ, booth, screen and the light rig stay.
// Around it: sand with wandering caustics, the surface far above seen from below, god rays, marine snow, a kelp forest,
// a fish school, bubbles out of cracks in the floor, glowing corals, a sunken wreck. Night turns to dawn over the track.
// Music → sea: intro (bars 1–32, no kick): a sub boom every 4 bars rolls a soft pressure wave over the floor, the chord stabs
// two bars later open the rays; from bar 33 the groove: the kelp sways on the beat, mids → corals, bass → rays and fish.
// Cues (12b-cues, set in marken.html) are accents on top: CUE.def(...) at the end of 13d-uw-regie. The world is split over 13, 13a–13d (loaded in that order, see WELT_EXTRA in boot.js).
{
  // what crosses file borders (13a–13d): one hidden bag on the console handle, filled file by file, read once at the top of each file
  const L = {};
  window.__unterwasser = {}; Object.defineProperty(window.__unterwasser, '_L', { value: L });
  // ---- hide what belongs to space
  const hide = o => { o.visible = false; };
  PART_ADDED['08-asteroids']?.scene.forEach(hide);                 // its sky screen; the game itself plays on the booth. 03, 07, 09, 09b are not built here (boot.js WELT_SKIP)
  const islandParts = PART_ADDED['05-island'].island;               // under, top, rim, veins…, beam
  islandParts.forEach(o => { if (o !== island.userData.rim && o.geometry?.type !== 'CylinderGeometry') hide(o); });
  island.userData.beam.visible = false;
  // the wall: raised and 20 % larger: 1.2 × (138 × 78 m), the lower edge 2.5 m up
  // (7.6 → 10.1 m). SCREEN is what every director and the loop read (11-loop sets screen.position.y from it each frame); the logo hangs on it
  { const K = 1.2, bottom = SCREEN.pos.y - SCREEN.h / 2 + 2.5;
    SCREEN.w *= K; SCREEN.h *= K; SCREEN.pos.y = bottom + SCREEN.h / 2; screen.scale.setScalar(K); screen.position.y = SCREEN.pos.y;
    // screen nearer, the speakers beside it much larger: 125 → 70 m behind the booth
    // (measured free: nothing in x ±74, y 8–100 at z −64…−76 but a jellyfish column high up; the seabed there is at y −22)
    SCREEN.pos.z = -70; screen.position.z = SCREEN.pos.z; }
  // no ships and no skirmishes down here, whoever asks for them
  Object.defineProperty(window, '__skirmish', { get: () => null, set: () => {}, configurable: true });
  Object.defineProperty(window, '__game3d', { get: () => false, set: () => {}, configurable: true });

  REGIE.track = 'Underwater Groove.mp3'; REGIE.bpm = 122;            // before the cues: CUE.announce names this track
  // the director's start (12-regie startRegie, also the recording's): only our track; the Drehbuch (14e) follows its time. Without this hook
  // startRegie ran the Warehouse show alongside (measured 2026-10-18 in the first full recording: its cuts and wall calls the whole way through)
  REGIE.custom = fromBar => {
    playUrl('tracks/' + encodeURIComponent(REGIE.track), REGIE.track);
    A.el.loop = false;
    if (fromBar > 1) { const at = (fromBar - 1) * 240 / REGIE.bpm; const go = () => { A.el.currentTime = at; }; if (A.el.readyState >= 1) go(); else A.el.addEventListener('loadedmetadata', go, { once: true }); }
  };

  // ---- the track's grid (measured: first downbeat 0.028 s, one bar 1.967 s) and its stretches
  const BEAT = 60 / 122, BAR = 4 * BEAT, T0 = .028;
  // the stretches on the bar (Drehbuch 2026-10-18): break T97, riser T112, back in T113, only the deep from T137
  const BREAK_AT = T0 + 96 * BAR, REENTRY_AT = T0 + 111 * BAR, GROOVE_BACK = T0 + 112 * BAR, FADE_AT = T0 + 136 * BAR, GROOVE_AT = T0 + 32 * BAR;   // 3:09, 3:38, 3:40, 4:27, 1:03
  A.grid = { track: REGIE.track, t0: T0, bpm: 122 };              // 01-audio clocks A.beat / A.beatCount from this grid while our track plays
  const TT = () => (A.el && A.mode === 'file' && A.name === REGIE.track) ? A.el.currentTime : null;   // track time, only for our track

  const SEABED = -22, SURFACE = 230;
  const NIGHT = new THREE.Color(0x020a1c), DAWN = new THREE.Color(0x0b3a58);
  scene.background = NIGHT.clone();
  scene.fog = new THREE.FogExp2(NIGHT.getHex(), 0.0046);
  scene.environmentIntensity = 0.15;
  const hemi = new THREE.HemisphereLight(0x3a7ab0, 0x081820, .9); scene.add(hemi);   // blue light from above, dark bounce off the sand
  riftLight.color.set(0x8ac8ff); riftLight.intensity = .7; riftLight.position.set(60, 300, 40);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---- shared uniforms of this world: fog, dawn, the pressure wave, groove and beat position, rays
  const UW = {
    groove: false, forced: false, forcedAt: 0, calmUntil: 0,
    wave: { t0: -99, c: V(0, 7, 0), len: 1.8, k: 1 },
    rayFlick: 0, rayBoost: 0, coralFlash: 0, glow: 0, turn: { t0: -99 }, shake: 0, lastPhase: '',
  };
  const WU = {
    uFogCol: { value: NIGHT.clone() }, uFogD: { value: .0046 }, uDawn: { value: 0 },
    uWave: { value: new THREE.Vector4(0, 7, 0, -100) }, uWaveS: { value: 0 },
    uGroove: { value: 0 }, uBeatPos: { value: 0 }, uHeave: { value: 0 }, uRays: { value: .6 }, uCam: { value: new THREE.Vector3() },
    uSun: { value: riftLight.position.clone().normalize() },          // where the light comes from: steep from above, a little to the side
    // the submarines' searchlights on the sand (position + strength, direction), the whale's shadow (x, z, radius, strength),
    // the vortex (centre + strength) and how far it has turned the water so far
    uSubP: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uSubD: { value: [0, 1, 2].map(() => V(0, -1, 0)) },
    uWhale: { value: new THREE.Vector4() }, uVort: { value: new THREE.Vector4() }, uVortSpin: { value: 0 },
  };

  // ---- photo textures (not in git, media/ is ignored): media/unterwasser-tex/
  //   mj_{fels,sand,rumpf,kelp,bronze}_diff.jpg, mj_*_nor_gl.png — Midjourney --tile, our own;
  //     Normal-Map aus Luminanz (OpenGL-Konvention). Fels → reef and rocks, Sand → floor, Rumpf → wreck, Kelp → blades,
  //     Bronze → the platform decks (14b)
  //   fallback, if an mj_ file is missing:
  //   mossy_rock_diff_1k.jpg, mossy_rock_nor_gl_1k.jpg  — Poly Haven "Mossy Rock" (Rob Tuytel), CC0, https://polyhaven.com/a/mossy_rock
  //   sand_01_diff_1k.jpg, sand_01_nor_gl_1k.jpg        — Poly Haven "Sand 01" (Rob Tuytel), CC0, https://polyhaven.com/a/sand_01
  // the files are tried in order; if none loads: a flat grey / flat normal, the world still renders.
  // t.userData.src names the file that arrived (for testing)
  const TEXL = new THREE.TextureLoader();
  const KELP_TEX = { value: 0 };
  // the Midjourney tiles are brighter and more colourful than the Poly Haven ones the grading was tuned on: per texture a
  // gain (rgb, linear) and a saturation (w), applied in the shaders only when the mj_ file arrived (the fallback keeps its old look).
  // Gains from the measured linear means (18.10.): sand mj .59/.55/.45 vs sand_01 .38/.31/.16, fels .22/.27/.25 vs mossy_rock
  // .17/.16/.10, rumpf .18/.11/.06 vs rusty_metal .11/.07/.06; the hue of the rock and the rust kept partly, not matched away
  const GRADE = { rock: { value: new THREE.Vector4(1, 1, 1, 1) }, sand: { value: new THREE.Vector4(1, 1, 1, 1) }, rust: { value: new THREE.Vector4(1, 1, 1, 1) } };
  const graded = (k, v) => f => { if (f.startsWith('mj_')) GRADE[k].value.set(...v); };                                  // the kelp has no fallback photo: its own pattern until mj_kelp arrives
  const tex = (files, srgb, ok) => {
    files = [].concat(files);
    const t = new THREE.Texture();
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    const next = i => {
      if (i >= files.length) {
        const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d');
        g.fillStyle = srgb ? '#8a8a8a' : '#8080ff'; g.fillRect(0, 0, 2, 2); t.image = c; t.userData.src = 'grey'; t.needsUpdate = true; return;
      }
      TEXL.load('media/unterwasser-tex/' + files[i], l => { t.image = l.image; t.userData.src = files[i]; t.needsUpdate = true; if (ok) ok(files[i]); }, undefined, () => next(i + 1));
    };
    next(0);
    return t;
  };
  const TX = { rockD: tex(['mj_fels_diff.jpg', 'mossy_rock_diff_1k.jpg'], true, graded('rock', [.72, .64, .58, .7])), rockN: tex(['mj_fels_nor_gl.png', 'mossy_rock_nor_gl_1k.jpg']),
               sandD: tex(['mj_sand_diff.jpg', 'sand_01_diff_1k.jpg'], true, graded('sand', [.64, .57, .4, .8])), sandN: tex(['mj_sand_nor_gl.png', 'sand_01_nor_gl_1k.jpg']),
               kelpD: tex(['mj_kelp_diff.jpg'], true, () => { KELP_TEX.value = 1; }), kelpN: tex(['mj_kelp_nor_gl.png']) };
  // a lumpy surface: a sum of slanted waves in random directions (same position → same push, so seams stay closed)
  const LUMP = [];
  for (let i = 0; i < 7; i++) LUMP.push({ d: new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), f: 1.9 ** i, ph: Math.random() * 6.3, a: .62 ** i });
  const lump = (x, y, z) => { let s = 0; for (const l of LUMP) s += l.a * Math.sin(l.f * (l.d.x * x + l.d.y * y + l.d.z * z) + l.ph); return s / 2.2; };
  // smooth normals across duplicated vertices (polyhedra and seams are not indexed)
  const smoothNormals = geo => {
    geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, acc = new Map(), key = i => `${Math.round(p.getX(i) * 200)},${Math.round(p.getY(i) * 200)},${Math.round(p.getZ(i) * 200)}`;
    for (let i = 0; i < p.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
    for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
    n.needsUpdate = true;
  };
  // colour grade of a photo texture (see GRADE) and a cheap value noise for breaking up the tiling
  const GLSL_GRADE = `vec3 grade(vec3 c, vec4 g){ return mix(vec3(dot(c, vec3(.3, .59, .11))), c, g.w) * g.rgb; }
    float tnHash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float tnNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(tnHash(i), tnHash(i + vec3(1,0,0)), f.x), mix(tnHash(i + vec3(0,1,0)), tnHash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(tnHash(i + vec3(0,0,1)), tnHash(i + vec3(1,0,1)), f.x), mix(tnHash(i + vec3(0,1,1)), tnHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
  // life on the rock: the rock looked unfriendly: one tile in grey-blue everywhere, nothing
  // growing. Now patches of algae on what faces up (moss green ↔ ochre), coralline algae and sponge crusts on the flanks (pink ↔ orange),
  // small pale polyps; the rock's own detail stays in all of it (its luminance). p in metres, n the surface normal (world or object)
  const GLSL_LIFE = `
    vec3 reefLife(vec3 c, vec3 p, vec3 n){
      float lum = dot(c, vec3(.3, .59, .11)), up = smoothstep(.25, .85, n.y);
      float pat = smoothstep(.42, .62, tnNoise(p * .16) * .65 + tnNoise(p * .55) * .35);
      vec3 alg = mix(vec3(.16, .24, .08), vec3(.34, .29, .1), smoothstep(.3, .7, tnNoise(p * .09 + 3.1)));
      vec3 cor = mix(vec3(.62, .3, .42), vec3(.7, .42, .22), smoothstep(.4, .6, tnNoise(p * .07 + 11.)));
      float side = (1. - up) * smoothstep(.55, .75, tnNoise(p * .22 + 5.));
      vec3 det = vec3(.5 + lum * 1.8);
      c = mix(c, alg * det, up * pat * .85);
      c = mix(c, cor * det, side * .8 + up * (1. - pat) * smoothstep(.6, .8, tnNoise(p * .05 + 7.3)) * .6);
      c += vec3(.5, .45, .35) * step(.985, tnHash(floor(p * 6.))) * smoothstep(.32, .12, length(fract(p * 6.) - .5)) * .3 * (.4 + up * .6);   // round, not square
      return c;
    }
`;
  window.__unterwasser.GLSL_LIFE = GLSL_GRADE + GLSL_LIFE;              // 14b's pillars take it too
  // triplanar photo texture + normal map on a standard material (rocks and the wreck have no usable UVs);
  // scale = repeats per metre; a second, rotated layer at .43× the scale is blended in by a slow noise: no tile grid in the wide shot
  const triplanar = (mat, scale, normK, life = false) => {
    mat.onBeforeCompile = sh => {
      sh.uniforms.tTD = { value: TX.rockD }; sh.uniforms.tTN = { value: TX.rockN }; sh.uniforms.uGrade = GRADE.rock;
      sh.vertexShader = 'varying vec3 vTW, vTN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vTW = (modelMatrix * vec4(transformed, 1.)).xyz; vTN = normalize(mat3(modelMatrix) * objectNormal);`);
      sh.fragmentShader = 'uniform sampler2D tTD, tTN; uniform vec4 uGrade; varying vec3 vTW, vTN;\n' + GLSL_GRADE + (life ? GLSL_LIFE : '') + sh.fragmentShader
        .replace('#include <map_fragment>', `
          vec3 tpN = normalize(vTN); vec3 tpB = pow(abs(tpN), vec3(4.)); tpB /= dot(tpB, vec3(1.));
          vec2 tuX = vTW.zy * ${scale.toFixed(4)}, tuY = vTW.xz * ${scale.toFixed(4)}, tuZ = vTW.xy * ${scale.toFixed(4)};
          const mat2 tR = mat2(.799, .602, -.602, .799);
          float tpM = smoothstep(.3, .7, tnNoise(vTW * .045));
          vec3 tpC = texture2D(tTD, tuX).rgb * tpB.x + texture2D(tTD, tuY).rgb * tpB.y + texture2D(tTD, tuZ).rgb * tpB.z;
          vec3 tpC2 = texture2D(tTD, tR * tuX * .43 + .31).rgb * tpB.x + texture2D(tTD, tR * tuY * .43 + .31).rgb * tpB.y + texture2D(tTD, tR * tuZ * .43 + .31).rgb * tpB.z;
          tpC = grade(mix(tpC, tpC2, tpM * .75), uGrade);${life ? `
          tpC = reefLife(tpC, vTW, tpN);` : ''}
          diffuseColor.rgb *= tpC * mix(.75, 1.15, smoothstep(-.2, .8, tpN.y));          // overhangs darker, tops catch the light`)
        .replace('#include <normal_fragment_maps>', `{
          vec3 gN = tpN * faceDirection;
          vec3 tX = texture2D(tTN, tuX).xyz * 2. - 1., tY = texture2D(tTN, tuY).xyz * 2. - 1., tZ = texture2D(tTN, tuZ).xyz * 2. - 1.;
          tX.xy *= ${normK.toFixed(2)}; tY.xy *= ${normK.toFixed(2)}; tZ.xy *= ${normK.toFixed(2)};
          tX = vec3(tX.xy + gN.zy, abs(tX.z) * gN.x); tY = vec3(tY.xy + gN.xz, abs(tY.z) * gN.y); tZ = vec3(tZ.xy + gN.xy, abs(tZ.z) * gN.z);
          vec3 wN = normalize(tX.zyx * tpB.x + tY.xzy * tpB.y + tZ.xyz * tpB.z);
          normal = normalize((viewMatrix * vec4(wN, 0.)).xyz); }`);
    };
    return mat;
  };
  // fog in the own shaders, the same formula as FogExp2
  const GLSL_FOG = `uniform vec3 uFogCol; uniform float uFogD;
    vec3 uwFog(vec3 c, float d){ float f = 1. - exp(-uFogD * uFogD * d * d); return mix(c, uFogCol, clamp(f, 0., 1.)); }`;
  // the water's light pattern on the floor (tileable caustic, five warped iterations)
  const GLSL_CAUSTIC = `
    float caustic(vec2 uv, float time){
      vec2 p = mod(uv * 6.28318, 6.28318) - 250.;
      vec2 i = p; float c = 1., inten = .005;
      for (int n = 0; n < 5; n++) {
        float t = time * (1. - (3.5 / float(n + 1)));
        i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
        c += 1. / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
      }
      c /= 5.; c = 1.17 - pow(c, 1.4);
      return pow(abs(c), 8.);
    }`;
  // how far the pressure wave pushes a point (world position) right now, outwards from the DJ
  const GLSL_WAVE = `uniform vec4 uWave; uniform float uWaveS;
    vec3 wavePush(vec3 w, float amount){
      vec3 d = w - uWave.xyz; float dl = length(d);
      return d / max(dl, .001) * uWaveS * exp(-abs(dl - uWave.w) / 9.) * amount;
    }`;

  // ---- the sand: dunes, the reef shoulder flattened, the caustics wander over it
  const sandY = (x, z) => {
    const r = Math.hypot(x, z), dune = Math.sin(x * .021 + z * .007) * 2.2 + Math.sin(z * .033 - x * .012) * 1.4 + Math.sin(x * .09) * Math.sin(z * .07) * .5;
    return SEABED + dune * THREE.MathUtils.smoothstep(r, 50, 120) + (r > 500 ? (r - 500) * .06 : 0);
  };
  let SAND_MAT;
  {
    const geo = new THREE.PlaneGeometry(1800, 1800, 180, 180); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setY(i, sandY(p.getX(i), p.getZ(i)));
    }
    geo.computeVertexNormals();
    const sand = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU, tSandD: { value: TX.sandD }, tSandN: { value: TX.sandN }, uGrade: GRADE.sand },
      vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normal; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: GLSL_NOISE + GLSL_FOG + GLSL_CAUSTIC + GLSL_GRADE + `
        uniform vec4 uGrade;
        uniform float uTime, uBass, uDawn, uRays; uniform vec3 uCam, uSun; uniform sampler2D tSandD, tSandN; varying vec3 vW; varying vec3 vN;
        uniform vec4 uSubP[3]; uniform vec3 uSubD[3]; uniform vec4 uWhale;
        void main(){
          vec2 p = vW.xz;
          // Meeresboden: 6 m per tile, a second layer turned by 37° at 16.7 m per tile, blended by the same slow noise that
          // bends the ripples plus a finer one: shells and starfish do not repeat in a grid
          float fr = fbm(p * .021);
          vec2 uv = p / 6., uv2 = mat2(.799, .602, -.602, .799) * p / 16.7 + .37;
          float sm = smoothstep(.3, .66, fr + (noise(p * .09) - .5) * .3);
          vec3 tex = grade(mix(texture2D(tSandD, uv).rgb, texture2D(tSandD, uv2).rgb, sm * .8), uGrade);
          vec3 tn = mix(texture2D(tSandN, uv).xyz, texture2D(tSandN, uv2).xyz, sm * .8) * 2. - 1.;
          // sand ripples: long parallel ridges, bent by a slow noise, flattened on the reef shoulder
          float rp = dot(p, vec2(.58, .22)) + fr * 9.;
          float rk = .45 * smoothstep(55., 95., length(p));
          vec2 rg = cos(rp) * vec2(.58, .22) * rk;
          vec3 N = normalize(vN + vec3(tn.x * .7 - rg.x, 0., tn.y * .7 - rg.y));
          float ndl = max(dot(N, uSun), 0.);
          float grain = noise(p * 1.7) * .2 + fbm(p * .05) * .4;
          vec3 base = tex * vec3(.48, .52, .52) * (.8 + grain * .5) * (1. + sin(rp) * rk * .12);
          float c = caustic(p / 70. + vec2(uTime * .004, -uTime * .003), uTime * .35);
          float c2 = caustic(p / 43. + vec2(-uTime * .003, uTime * .002) + 3.1, uTime * .27 + 1.3);
          float light = (.35 + .65 * uDawn) * (.55 + uRays * .6);
          vec3 col = base * (.3 + light * .55) * (.3 + .85 * ndl) + vec3(.35,.75,.95) * (c * .5 + c2 * .32) * light * (1. + uBass * .3) * (.35 + .75 * ndl);
          col *= 1. - uWhale.w * .5 * smoothstep(uWhale.z, uWhale.z * .25, length(p - uWhale.xy));          // the whale's shadow passes over
          for (int i = 0; i < 3; i++) {                                                                    // a submarine's searchlight
            vec4 sp = uSubP[i]; if (sp.w <= 0.) continue;
            vec3 L = vW - sp.xyz; float d = length(L);
            float cone = smoothstep(.9, .975, dot(L / d, uSubD[i]));
            col += vec3(.75,.88,1.) * (tex * .9 + .08) * cone * sp.w * 2600. / (d * d + 500.);
          }
          gl_FragColor = vec4(uwFog(col, distance(vW, uCam)), 1.);
        }`
    }));
    scene.add(sand); SAND_MAT = sand.material;
  }

  // ---- the surface far above, seen from below: a bright skin that ripples, brightest straight over the camera
  {
    const geo = new THREE.PlaneGeometry(3000, 3000, 1, 1); geo.rotateX(Math.PI / 2);   // faces down
    const surf = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU }, fog: false, depthWrite: false,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: GLSL_NOISE + GLSL_CAUSTIC + `
        uniform float uTime, uDawn, uRays; uniform vec3 uFogCol, uCam; varying vec3 vW;
        void main(){
          vec2 p = vW.xz;
          float n = fbm(p * .006 + vec2(uTime * .015, uTime * .01));
          float sh = caustic(p / 160. + n * .2, uTime * .5);
          float d = length(p - uCam.xz);
          float window = exp(-d / (260. + uDawn * 200.));                 // Snell's window: the sky shows straight up
          vec3 sky = mix(vec3(.08,.18,.32), vec3(.55,.80,.95), uDawn);
          vec3 c = mix(uFogCol * 1.6, sky, window) + vec3(.6,.9,1.) * sh * (.25 + .5 * window) * (.4 + uDawn * .8) * (.6 + uRays * .5);
          float fade = exp(-pow(distance(vW, uCam) * .0016, 2.));        // far away it sinks into the water
          gl_FragColor = vec4(mix(uFogCol, c, fade), 1.);
        }`
    }));
    surf.position.y = SURFACE; surf.renderOrder = -1; scene.add(surf);
  }

  // ---- god rays: long soft cones from the surface down at a slant, they sway slowly
  const RAYS = new THREE.Group(); scene.add(RAYS);
  const rayMat = new THREE.ShaderMaterial({
    uniforms: { ...U, ...WU, uFlick: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; varying vec3 vW;
      void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: GLSL_NOISE + `
      uniform float uTime, uRays, uFlick, uDawn; uniform vec3 uFogCol; varying vec2 vUv; varying vec3 vN, vV, vW;
      void main(){
        float face = pow(abs(dot(vN, vV)), 2.5);                                       // soft at the silhouette
        float along = smoothstep(0., .35, vUv.y) * smoothstep(1., .8, vUv.y);           // fades out near the floor and under the surface
        float flow = .55 + .45 * fbm(vec2(vUv.x * 6. + uTime * .05, vUv.y * 3. - uTime * .12));
        float flick = 1. + uFlick * (1.2 + sin(uTime * 37. + vUv.y * 9.) * .8);
        float a = face * along * flow * uRays * flick * .11;
        vec3 c = mix(vec3(.35,.65,.95), vec3(.75,.95,1.), uDawn) * a;
        gl_FragColor = vec4(c, a);
      }`
  });
  {
    const H = SURFACE - SEABED + 20;
    for (let i = 0; i < 13; i++) {
      const geo = new THREE.CylinderGeometry(rnd(3, 7), rnd(14, 26), H, 24, 1, true); geo.translate(0, -H / 2, 0);
      const m = new THREE.Mesh(geo, rayMat);
      m.position.set(rnd(-220, 220), SURFACE + 5, rnd(-240, 160));
      m.rotation.set(.22 + rnd(-.04, .04), 0, -.18 + rnd(-.04, .04));               // the sun stands low behind the screen, to the right
      m.userData.ph = rnd(0, 6.3); RAYS.add(m);
    }
  }

  // ---- the reef plateau the stage stands on, rocks around it
  // smooth lumpy rock with a photo texture (triplanar) instead of flat-shaded facets
  const rockMat = triplanar(new THREE.MeshStandardMaterial({ color: 0xd4d0c8, emissive: 0x05101a, roughness: .92 }), .125, 1.4, true);   // Riff-Fels: 8 m per tile
  {
    const geo = new THREE.CylinderGeometry(30, 62, -SEABED + 2, 72, 12, true);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + lump(x * .09, y * .12, z * .09) * .13;
      p.setXYZ(i, x * k, y + lump(z * .07, x * .07, y * .2) * .5, z * k);
    }
    smoothNormals(geo);
    const reef = new THREE.Mesh(geo, rockMat); reef.position.y = SEABED / 2 - 1.8; scene.add(reef);
    for (let i = 0; i < 46; i++) {
      const a = rnd(0, 6.3), r = rnd(36, 75), s = rnd(2.5, 8), o = rnd(0, 50);
      const geo = new THREE.IcosahedronGeometry(s, 3);
      const gp = geo.attributes.position;
      for (let j = 0; j < gp.count; j++) {
        const x = gp.getX(j) / s, y = gp.getY(j) / s, z = gp.getZ(j) / s, k = 1 + lump(x * 1.3 + o, y * 1.3, z * 1.3) * .32;
        gp.setXYZ(j, gp.getX(j) * k, gp.getY(j) * k, gp.getZ(j) * k);
      }
      geo.scale(1, rnd(.5, 1), 1); smoothNormals(geo);
      const m = new THREE.Mesh(geo, rockMat);
      m.position.set(Math.cos(a) * r, SEABED + s * .3 + Math.max(0, (62 - r)) * .55, Math.sin(a) * r); m.rotation.set(rnd(0, 3), rnd(0, 3), 0);
      scene.add(m);
    }
  }

  // ---- places to look at: a kelp forest to the left, the wreck to the right, the bubble cracks, the DJ
  // the wreck lies along a line from back-left to front-right, its starboard side (local +z, the torn one) toward the stage
  const WRECK = { L: 150, B: 11, D: 15, S: 1.15, c: V(138, SEABED, -8), yaw: -1.05, roll: .2, pitch: -.025, sink: 1.4 };   // S: the whole ship scaled up, 172 m
  WRECK.dir = V(Math.cos(WRECK.yaw), 0, -Math.sin(WRECK.yaw)); WRECK.side = V(Math.sin(WRECK.yaw), 0, Math.cos(WRECK.yaw));
  WRECK.M = new THREE.Matrix4().compose(V(WRECK.c.x, SEABED - WRECK.sink, WRECK.c.z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(WRECK.roll, WRECK.yaw, WRECK.pitch, 'YXZ')), V(1, 1, 1).multiplyScalar(WRECK.S));
  WRECK.toWorld = (x, y, z) => V(x, y, z).applyMatrix4(WRECK.M);
  // the old wreck shot's camera path (ship coordinates; the shot went out 2026-10-18): the kelp and the corals still keep clear of it,
  // so the hole stays open to view
  WRECK.camPts = [[92, 22, 44], [62, 19, 37], [34, 16, 30], [16, 11.5, 19], [9, 10, 7], [9.5, 10.2, 2]];
  WRECK.onPath = (x, z, m) => {
    const P = WRECK.camPts.map(q => WRECK.toWorld(...q));
    for (let i = 0; i < P.length - 1; i++) {
      const ax = P[i].x, az = P[i].z, ux = P[i + 1].x - ax, uz = P[i + 1].z - az;
      const k = THREE.MathUtils.clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1);
      if (Math.hypot(x - ax - ux * k, z - az - uz * k) < m) return true;
    }
    return false;
  };
  WRECK.near = (x, z, m) => {                                         // inside the hull's footprint (plus a margin)?
    const dx = x - WRECK.c.x, dz = z - WRECK.c.z, a = dx * WRECK.dir.x + dz * WRECK.dir.z, b = dx * WRECK.side.x + dz * WRECK.side.z;
    const S = WRECK.S; return Math.abs(a) < WRECK.L * S / 2 + 6 + m && b > -WRECK.B * S - 4 - m && b < WRECK.B * S + 12 + m;
  };
  const POI = { kelp: V(-150, SEABED, 30), wreck: WRECK.c, dj: V(0, 6.5, 0),
    vents: [V(62, SEABED, 92), V(-92, SEABED, -18), V(112, SEABED, 34), V(-38, SEABED, 128)] };

  // ---- the kelp: crossed ribbons, instanced, swaying in the shader; in the groove they swing once every two beats
  const KELP = {};
  {
    const roots = [];
    const free = (x, z) => {
      const r = Math.hypot(x, z);
      if (r < 46) return false;                                  // the camera's orbit
      if (Math.abs(x) < 72 && z < -25 && z > -135) return false; // in front of the wall
      if (Math.abs(x) < 46 && z > 30 && z < 260) return false;   // the wide shot's line of sight onto the DJ
      if (WRECK.near(x, z, 8) || WRECK.onPath(x, z, 16)) return false;
      if (POI.vents.some(v => Math.hypot(x - v.x, z - v.z) < 26)) return false;   // the bubble columns stay in the open
      // the kelp shot's dolly runs through the forest: keep a lane open along it
      const ax = POI.kelp.x - 70, az = POI.kelp.z + 70, bx = POI.kelp.x + 55, bz = POI.kelp.z - 5, ux = bx - ax, uz = bz - az;
      const k = THREE.MathUtils.clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1);
      if (Math.hypot(x - ax - ux * k, z - az - uz * k) < 13) return false;
      return true;
    };
    for (let i = 0; i < 170; i++) {                               // the forest
      const a = rnd(0, 6.3), r = Math.sqrt(Math.random()) * 70, x = POI.kelp.x + Math.cos(a) * r, z = POI.kelp.z + Math.sin(a) * r * 1.3;
      if (free(x, z)) roots.push([x, z, rnd(34, 62)]);
    }
    for (let i = 0; i < 260 && roots.length < 330; i++) {         // scattered in a wide ring
      const a = rnd(0, 6.3), r = rnd(48, 230), x = Math.cos(a) * r, z = Math.sin(a) * r - 20;
      if (free(x, z)) roots.push([x, z, rnd(18, 46)]);
    }
    const geo = new THREE.PlaneGeometry(1, 1, 1, 16); geo.translate(0, .5, 0);
    KELP.mat = new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU }, side: THREE.DoubleSide,
      vertexShader: GLSL_WAVE + `
        uniform float uTime, uBass, uGroove, uBeatPos, uHeave; varying float vH, vPh; varying vec2 vUv; varying vec3 vW;
        void main(){
          vec4 root = instanceMatrix * vec4(0., 0., 0., 1.);
          float H = length(instanceMatrix[1].xyz);
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
          float h = position.y, ph = root.x * .05 + root.z * .07;
          float slow = sin(uTime * .45 + ph + h * 2.2) * .6 + sin(uTime * .29 + ph * 1.7) * .4;
          float groove = sin(uBeatPos * 1.5708 + ph * .25 + h * 1.4);          // one full swing over four beats, the stalk lags behind the tip
          float sway = mix(slow, groove * (1. + uBass * .4), uGroove);
          float amp = h * h * H * .16;
          w.x += sway * amp + sin(uBeatPos * 1.5708 - h * 2.6) * uHeave * h * H * .07;     // the broadcast (16u): the bass heaves the stalk
          w.z += cos(uTime * .37 + ph) * amp * .35;
          w.xyz += wavePush(w.xyz, 14. * h);
          vH = h; vPh = ph; vUv = uv; vW = w.xyz;
          // the kelp photo: 9 m per tile both ways (a blade of the photo ~1.8 m wide), its veins run along the blade; each plant its own patch
          vKUv = vec2((uv.x - .5) * length(instanceMatrix[0].xyz), h * H) / 9. + vec2(fract(ph * 7.13), fract(ph * 3.31));
          vNw = normalize(mat3(modelMatrix * instanceMatrix) * vec3(0., 0., 1.) + vec3(sway * h * .5, 0., 0.));
          gl_Position = projectionMatrix * viewMatrix * w;
        }`.replace('varying vec3 vW;', 'varying vec3 vW; varying vec3 vNw; varying vec2 vKUv;'),
      // a golden-brown blade: dark at the holdfast, lighter and thinner towards the tip, a midrib, fine veins;
      // lit from above on the front, glowing through when the light is behind it; the outline is antialiased:
      // the opaque pass keeps the inside, a second blended pass draws the one-pixel fringe
      fragmentShader: GLSL_NOISE + GLSL_FOG + `
        uniform float uTime, uDawn, uRays, uFringe, uKT; uniform vec3 uCam, uSun; uniform sampler2D tKD, tKN;
        varying float vH, vPh; varying vec2 vUv, vKUv; varying vec3 vW, vNw;
        void main(){
          float edge = abs(vUv.x - .5) * 2.;
          float wid = (.35 + .65 * sin(vH * 3.14159 * .9 + .2)) * (.75 + .25 * sin(vH * 46. + vPh * 9.));   // leaves along the stalk
          float aa = fwidth(edge) * 1.3 + .002;
          float a = smoothstep(wid, wid - aa, edge);
          if (uFringe < .5) { if (a < .995) discard; } else if (a >= .995 || a < .02) discard;
          vec3 V = normalize(uCam - vW), N = normalize(vNw); if (dot(N, V) < 0.) N = -N;
          float ph = fract(vPh * 3.7);
          vec3 hi = mix(vec3(.34, .25, .06), vec3(.24, .27, .07), ph);                     // golden brown ↔ olive per plant
          // the kelp textures are used here: the blade now takes its colour from those
          // texture (blades, bladders, ribs), the plant's own hue only tints it, so each plant still differs a little
          vec3 kc = texture2D(tKD, vKUv).rgb;
          hi = mix(hi, kc * mix(vec3(.95, .9, .75), vec3(.8, .95, .7), ph) * .85, .75 * uKT);
          vec3 c = mix(vec3(.035, .028, .01), hi, smoothstep(.0, .75, vH));
          c *= 1. - smoothstep(.09, .0, edge) * .4;                                         // the midrib
          // the veins: from the kelp photo (mj_kelp) as light and relief, the colour stays the plant's own;
          // before the photo arrived (or without it) the drawn faint veins
          // high-passed against a coarse mip (bias 5): only the veins and bladders, not the dark gaps between the photo's blades
          // (they fall anywhere on ours and read as camouflage blotches)
          const vec3 LW = vec3(.3, .59, .11);
          float kl = clamp(dot(kc, LW) / max(dot(texture2D(tKD, vKUv, 5.).rgb, LW), .02), .5, 1.8);
          c *= mix(.93 + .07 * sin(edge * 22. / max(wid, .2) + vH * 5. + noise(vec2(vH * 30., vPh)) * 3.), mix(1., kl, .5), uKT);
          if (uKT > 0.) { vec2 kn = texture2D(tKN, vKUv).xy - texture2D(tKN, vKUv, 5.).xy; vec3 T = cross(vec3(0., 1., 0.), N); T = dot(T, T) > 1e-6 ? normalize(T) : vec3(1., 0., 0.);
            N = normalize(N + (T * kn.x + cross(N, T) * kn.y) * 1.2 * uKT); }
          float ndl = max(dot(N, uSun), 0.), behind = max(-dot(N, uSun), 0.);
          float toward = pow(max(dot(-V, uSun), 0.), 2.5);
          float lit = (.45 + .75 * ndl) * (.7 + uDawn * .45) * (.7 + uRays * .4);
          vec3 trans = hi * vec3(1.5, 1.35, .6) * (behind * .55 + toward * 1.1) * (.25 + .75 * vH) * (.75 + .5 * edge / max(wid, .2));
          trans *= mix(1., kl, .7 * uKT);                                                   // the light through the blade shows its veins and bladders
          c = c * lit + trans * (.4 + uRays * .5);
          c += vec3(.2,.35,.3) * pow(vH, 3.) * (.12 + uDawn * .25) * (.5 + uRays * .5) * max(0., sin(uTime * 1.3 + vPh * 5. + vH * 8.));   // caustic flicker on the tips
          gl_FragColor = vec4(uwFog(c, distance(vW, uCam)), a);
        }`
    });
    Object.assign(KELP.mat.uniforms, { uFringe: { value: 0 }, uKT: KELP_TEX, tKD: { value: TX.kelpD }, tKN: { value: TX.kelpN } });
    KELP.edge = new THREE.ShaderMaterial({ uniforms: { ...KELP.mat.uniforms, uFringe: { value: 1 } }, vertexShader: KELP.mat.vertexShader,
      fragmentShader: KELP.mat.fragmentShader, side: THREE.DoubleSide, transparent: true, depthWrite: false });
    KELP.mesh = new THREE.InstancedMesh(geo, KELP.mat, roots.length * 2);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(1, 1, 1), P = V(0, 0, 0), Y = V(0, 1, 0);
    roots.forEach(([x, z, h], i) => {
      const a = rnd(0, 3.14), w = rnd(2.2, 3.6);
      for (let k = 0; k < 2; k++) {
        Q.setFromAxisAngle(Y, a + k * Math.PI / 2); S.set(w, h, w); P.set(x, SEABED - .5, z);
        M.compose(P, Q, S); KELP.mesh.setMatrixAt(i * 2 + k, M);
      }
    });
    KELP.mesh.frustumCulled = false; scene.add(KELP.mesh);
    KELP.fringe = new THREE.InstancedMesh(geo, KELP.edge, roots.length * 2);
    KELP.fringe.instanceMatrix = KELP.mesh.instanceMatrix; KELP.fringe.frustumCulled = false; KELP.fringe.renderOrder = 2; scene.add(KELP.fringe);
  }

  Object.assign(L, {
    BAR, BEAT, BREAK_AT, DAWN, FADE_AT, GLSL_GRADE, GLSL_WAVE, GRADE, graded, GROOVE_AT, GROOVE_BACK, hemi, KELP, NIGHT, POI,
    rayMat, RAYS, REENTRY_AT, rnd, rockMat, SAND_MAT, sandY, SEABED, SURFACE, T0, tex, TT, TX, UW, V, WRECK, WU
  });                                                     // for the files after this one
}
