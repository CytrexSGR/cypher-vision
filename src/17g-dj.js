// Cypher Vision · 17g-dj (classic script, after 17f-helden): the artist figure behind the desk instead of the robot.
// One textured GLB (A-pose, no rig), rigged at load time with the hero rig of 17f (17 bones + springs for the coat tails and two
// finger bones). He plays the live desk of 16q-pult-modern: every 4 or 8 bars another job (pads, step keys, a knob, typing, the
// small mixer), taps follow the real steps of the bar (window.LIVECODE, from the studio's code and /schritte), the filter opens
// through a build and one hand goes up on the drop. Under water (set flut) and whenever the model does not load, the robot stays.
// ?dj=robot. window.DJFIG: {ms, aufgabe (force a job), messen(), foto(...), pruefe(jobs, beats, wechsel): joint angles and fingertip error, run dry}.
if (window.HELDEN?.rig && window.GLTFLoader && new URLSearchParams(location.search).get('dj') !== 'robot') {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), PI = Math.PI;
  const { clamp, smoothstep: smooth } = THREE.MathUtils;
  const { haut, reifer, gereift, ik } = HELDEN.rig;
  const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
  const S = 3.2, STAND = -1.72;          // booth units per unit of the figure (the desk was built for this size) and where he stands, behind the case
  // he stands on a low riser so that the desk is just below his elbows: forearms level, the wrists stay straight (measured over all jobs:
  // mean wrist bend 6.7 degrees at .24 against 14 on the floor; standing further back only puts the controls out of reach)
  const HOCH = .24;

  // ---------------------------------------------------------------- the figure: joints in the normalised mesh (y up, feet 0, facing +z, x+ = his left)
  const CFG = { hoehe: 1.86, kinn: 1.575,
    mitte: [[0, .98, 0], [0, 1.14, 0], [0, 1.30, -.01], [0, 1.52, -.02], [0, 1.62, 0]],            // hips, belly, chest, neck, head
    links: [[.19, 1.45, -.02], [.345, 1.23, -.02], [.50, 1.01, .04], [.09, .96, 0], [.11, .53, 0], [.128, .11, -.02]],   // shoulder, elbow, wrist, hip, knee, ankle
    spitze: [.595, .87, .13], kopfmitte: [0, 1.70, 0], bund: 1.02, saum: .19, hose: .082, brille: { y: 1.678, x: .095, ry: .032, z: .06 } };
  const mirror = p => [-p[0], p[1], p[2]];
  const J0 = [...CFG.mitte, ...CFG.links.slice(0, 3), ...CFG.links.slice(0, 3).map(mirror), ...CFG.links.slice(3), ...CFG.links.slice(3).map(mirror)].map(p => V(...p));
  // coat: everything below the waist that is not a trouser leg hangs on the hips and swings on four springs
  const beinAchse = (p, side) => {
    const [h, k, f] = CFG.links.slice(3), a = p.y > k[1] ? h : k, b = p.y > k[1] ? k : f, t = clamp((a[1] - p.y) / (a[1] - b[1]), 0, 1);
    return Math.hypot(p.x - side * (a[0] + (b[0] - a[0]) * t), p.z - (a[2] + (b[2] - a[2]) * t));
  };
  const mantel = p => p.y < CFG.bund && p.y > CFG.saum - .03 && Math.abs(p.x) < .4 ? smooth(Math.min(beinAchse(p, 1), beinAchse(p, -1)), CFG.hose, CFG.hose + .025) : 0;
  const bahnen = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) bahnen.push({ bone: 0, a: [sx * .12, CFG.bund - .02, sz * .09 + CFG.mitte[0][2]], b: [sx * .21, CFG.saum + .12, sz * .15 + CFG.mitte[0][2]], k: 55, d: 7, max: .11,
    w: p => mantel(p) * smooth(sx * p.x, -.03, .03) * smooth(sz * (p.z - CFG.mitte[0][2]), -.03, .03) * smooth(CFG.bund - p.y, 0, .14) });
  // hands: the generated ones are big and splayed like paws. Shrunk from the wrist on (length, width and thickness, the cuff stays),
  // then five finger bones each. Tips of the mesh as it comes, his left side: thumb, little, ring, middle, index.
  const TIPS = [[.503, .937, .215], [.578, .896, .083], [.587, .873, .131], [.588, .876, .172], [.578, .896, .204]];
  const hand = side => { const W = V(...CFG.links[2]), T = V(...CFG.spitze); W.x *= side; T.x *= side; const d = T.sub(W).normalize();
    const quer = V(TIPS[4][0] * side, TIPS[4][1], TIPS[4][2]).sub(V(TIPS[1][0] * side, TIPS[1][1], TIPS[1][2])); quer.addScaledVector(d, -quer.dot(d)).normalize();
    return { side, W, d, quer, dick: V().crossVectors(d, quer) }; };
  const HAENDE = [hand(1), hand(-1)];
  const schrumpf = (p, H) => {   // in place; only what lies beyond the wrist
    const x = p.x - H.W.x, y = p.y - H.W.y, z = p.z - H.W.z, t = x * H.d.x + y * H.d.y + z * H.d.z, b = smooth(t, -.012, .06);
    if (b <= 0 || H.side * p.x < .40 || p.y > 1.09 || p.y < .78) return p;
    const q = x * H.quer.x + y * H.quer.y + z * H.quer.z, n = x * H.dick.x + y * H.dick.y + z * H.dick.z;
    return p.addScaledVector(H.d, -t * .34 * b).addScaledVector(H.quer, -q * .41 * b).addScaledVector(H.dick, -n * .34 * b);   // the size of the heroes' hands
  };
  const finger = [];
  for (const H of HAENDE) TIPS.forEach((tip, i) => {
    const T = schrumpf(V(tip[0] * H.side, tip[1], tip[2]), H), K = T.clone().lerp(H.W, i ? .46 : .55), dir = T.clone().sub(K), len = dir.length(); dir.normalize();
    finger.push({ bone: H.side > 0 ? 7 : 10, a: K.toArray(), b: T.toArray(), k: 0, d: 0, max: 0, finger: true, side: H.side, nr: i, dir, len, K, T });
  });
  // a vertex belongs to the nearest finger of its hand, from the knuckle on
  const abstand = (p, f) => { const x = p.x - f.K.x, y = p.y - f.K.y, z = p.z - f.K.z, t = clamp(x * f.dir.x + y * f.dir.y + z * f.dir.z, 0, f.len); return Math.hypot(x - f.dir.x * t, y - f.dir.y * t, z - f.dir.z * t); };
  for (const f of finger) f.w = p => {
    if (f.side * p.x < .40 || p.y > 1.04 || p.y < .78) return 0;
    const t = (p.x - f.K.x) * f.dir.x + (p.y - f.K.y) * f.dir.y + (p.z - f.K.z) * f.dir.z, a = abstand(p, f);
    if (t < -.008 || a > .022 || finger.some(g => g !== f && g.side === f.side && abstand(p, g) < a)) return 0;
    return smooth(t, -.008, .016);
  };
  const roh = { hoehe: CFG.hoehe, kinn: CFG.kinn, glatt: 14, breit: 0, spur: .1, rumpf: [.17, .14], dick: [.06, .055], schopf: { m: CFG.kopfmitte, r: .12 },
    rad: { hip: .16, bauch: .16, brust: .18, hals: .055, kopf: .14, oberarm: .07, unterarm: .06, hand: .05, ober: .09, unter: .085, fuss: .09 }, J: J0, augen: null,
    federn: [...bahnen, ...finger] };

  // ---------------------------------------------------------------- the look: black stays readable by a cool edge light, a faint green code line in the glasses
  const U9 = { uRim: { value: new THREE.Color(0x9fb8ff) }, uEmi: { value: .15 }, uDa: { value: 0 }, uZeit: { value: 0 } };
  function material(src) {
    // no normal map: the baked one only crumples hair and collar
    const m = new THREE.MeshStandardMaterial({ map: src.map, roughness: .68, metalness: 0, emissive: 0xffffff, emissiveMap: src.map, envMapIntensity: .6 });
    if (m.map) m.map.anisotropy = 16;
    const B = CFG.brille;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U9, { uBrille: { value: new THREE.Vector4(B.y, B.x, B.ry, B.z) } });
      sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position;');
      sh.fragmentShader = 'uniform vec3 uRim; uniform float uEmi, uDa, uZeit; uniform vec4 uBrille; varying vec3 vRest;\n' + sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (uDa < 1. && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= uDa) discard;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance *= uEmi;
          float dunkel = 1. - smoothstep(.015, .12, dot(diffuseColor.rgb, vec3(.3, .6, .1)));
          // the glasses: a few green characters drifting down, barely there
          if (vRest.z > uBrille.w && abs(vRest.y - uBrille.x) < uBrille.z && abs(vRest.x) < uBrille.y) {
            vec2 g = vec2(vRest.x, vRest.y) * 260.; g.y += uZeit * (1.5 + fract(floor(g.x) * .37) * 2.);
            vec2 c = floor(g); float z = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
            totalEmissiveRadiance += vec3(.015, .16, .055) * step(.88, z) * step(.5, fract(floor(g.x) * .5)) * dunkel * .45;
          }`)
        .replace('#include <opaque_fragment>', `float kante = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
          float haar = 1. - .7 * smoothstep(1.74, 1.77, vRest.y) - .5 * (1. - smoothstep(.02, .09, abs(vRest.y - 1.56))) * step(abs(vRest.x), .14);
          outgoingLight += haar * uRim * (pow(kante, 3.) * mix(.12, .30, dunkel) + pow(kante, 7.) * .3);
          // a narrow light from behind, on the shoulders, the collar and the hair
          outgoingLight += haar * uRim * pow(kante, 2.) * smoothstep(.25, .8, dot(normal, normalize((viewMatrix * vec4(0., .75, -.66, 0.)).xyz))) * .35;
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'dj-figur';
    return m;
  }

  // ---------------------------------------------------------------- the desk, in booth coordinates (16q-pult-modern, written there as the DJ sees it)
  const RI = 3.70, DZ = -.08, pt = (x, y, z) => V(-x, RI + y, -z + 2 * DZ);
  const PDX = 1.72, SQ = -1.92, MX = 2.66;
  const PAD = (c, r) => pt(PDX - .225 + c * .15, .16, .02 + r * .15);
  const STEP = (i, r) => pt(SQ - .68 + i * .088 + Math.floor(i / 4) * .012, .156, .13 + r * .13);
  const KNOPF = i => pt(SQ - .6 + i * .15, .235, -.08);
  const TASTE = (x, r) => pt(x, .072, .37 + r * .085);
  const FADER = (i, z) => pt(MX - .3 + i * .12 - .022, .225, z);

  // ---------------------------------------------------------------- state
  const API = window.DJFIG = { ms: 0, aufgabe: null, fertig: false };
  let h = null;
  new GLTFLoader().load('media/m3d_dj_artist.glb', gltf => { try { h = bauen(gltf); } catch (e) { console.warn('dj figure', e.message || e); } }, undefined, e => console.warn('dj figure: model missing, the robot stays', e.message || ''));

  // the riser in the manner of the desk's: aluminium frame, black top, a dimly lit edge; wide enough for every place he steps to
  function bauPodest() {
    const g = new THREE.Group(), x0 = -2.25, x1 = 1.65, w = x1 - x0, d = 1.0, z = STAND + .1;
    const std = o => new THREE.MeshStandardMaterial({ envMap: scene.environment, envMapIntensity: .8, ...o });
    const schwarz = std({ color: 0x17181b, roughness: .72, metalness: .15 }), alu = std({ color: 0xb4b8be, roughness: .5, metalness: 1 }), licht = new THREE.MeshBasicMaterial({ color: 0x223344 });
    const teil = (mat, bw, bh, bd, x, y, zz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); m.position.set((x0 + x1) / 2 + x, y, z + zz); m.receiveShadow = true; m.userData.frei = true; g.add(m); };
    teil(schwarz, w - .06, HOCH - .012, d - .06, 0, (HOCH - .012) / 2, 0);
    teil(schwarz, w - .05, .012, d - .05, 0, HOCH - .006, 0);
    for (const s of [-1, 1]) { teil(alu, w, .03, .04, 0, HOCH - .016, s * (d / 2 - .02)); teil(alu, .04, .03, d - .08, s * (w / 2 - .02), HOCH - .016, 0); teil(alu, w, .03, .04, 0, .015, s * (d / 2 - .02));
      for (const x of [-w / 2 + .02, -w / 6, w / 6, w / 2 - .02]) teil(alu, .04, HOCH - .03, .04, x, HOCH / 2, s * (d / 2 - .02)); }
    teil(licht, w - .12, .012, .012, 0, HOCH - .045, d / 2 - .022);
    g.userData.frei = true; g.visible = false; booth.add(g); return g;
  }

  function bauen(gltf) {
    const cfg = gereift(roh); let quell = null; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.isMesh && !quell) quell = o; });
    const geo = quell.geometry.clone(); geo.applyMatrix4(quell.matrixWorld); geo.computeBoundingBox();
    const bb = geo.boundingBox, s = CFG.hoehe / (bb.max.y - bb.min.y);
    geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(s, s, s);
    const J = J0.map(v => v.clone()), roh0 = geo.attributes.position.clone();
    { const a = geo.attributes.position, p = V(); for (let v = 0; v < a.count; v++) { p.fromBufferAttribute(a, v); for (const H of HAENDE) schrumpf(p, H); a.setXYZ(v, p.x, p.y, p.z); roh0.setXYZ(v, p.x, p.y, p.z); } }
    reifer(geo, roh, J); haut(geo, cfg, J, roh0); geo.computeVertexNormals();
    const mesh = new THREE.SkinnedMesh(geo, material(quell.material)), bones = [], inv = [];
    for (const p of [...J, ...roh.federn.map(f => V(...f.a))]) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrix.makeTranslation(p.x, p.y, p.z); mesh.add(b); bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); }
    mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(V(0, 1, 0), 1.8); mesh.scale.setScalar(S); mesh.position.set(0, HOCH, STAND); mesh.name = 'dj-figur';
    mesh.userData.frei = true; mesh.castShadow = true; mesh.receiveShadow = false;   // the shadow map is far too coarse for a face and fingers: hard blotches
    mesh.visible = false; booth.add(mesh);
    const podest = bauPodest();
    // contact shadows under the two feet
    const schatten = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(0., 0., 0., .5 * (1. - smoothstep(.1, 1., d))); }' }), 2);
    schatten.frustumCulled = false; schatten.userData.frei = true; booth.add(schatten);

    // hands: rest frame (along the fingers d, out of the palm n) and a few hundred vertices to feel the desk with
    const pos = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
    const haende = HAENDE.map((F, i) => {
      const u = F.side > 0 ? 5 : 8, w = u + 2, W = J[w], mine = [], erst = 17 + 4 + i * 5, meins = b => b === w || (b >= erst && b < erst + 5);
      for (let v = 0; v < pos.count; v++) { let g = 0; for (let k = 0; k < 4; k++) if (meins(SI.getComponent(v, k))) g += SW.getComponent(v, k); if (g > .9) mine.push(V().fromBufferAttribute(pos, v)); }
      const f = F, c = mine.reduce((a, p) => a.add(p), V()).divideScalar(mine.length || 1), d = c.clone().sub(W).normalize();
      // palm normal: the direction across the hand with the least spread
      let e1 = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), e2 = V().crossVectors(d, e1), a = 0, b2 = 0, cc = 0;
      for (const p of mine) { const q = p.clone().sub(c), x = q.dot(e1), y = q.dot(e2); a += x * x; b2 += x * y; cc += y * y; }
      const th = .5 * Math.atan2(2 * b2, a - cc) + PI / 2, n = e1.clone().multiplyScalar(Math.cos(th)).addScaledVector(e2, Math.sin(th)).normalize();
      if (n.dot(V(-f.side, 0, -.35)) < 0) n.negate();
      const idx = []; { let n2 = 0; for (let v = 0; v < pos.count; v++) { let g = 0; for (let k = 0; k < 4; k++) if (meins(SI.getComponent(v, k))) g += SW.getComponent(v, k); if (g > .9 && n2++ % Math.max(1, Math.floor(mine.length / 90)) === 0) idx.push(v); } }
      // the hand's axis runs along the middle metacarpal (wrist to middle knuckle), that is what lines up with the forearm
      const fs = finger.filter(g => g.side === F.side), a0 = fs[3].K.clone().sub(W).normalize(), m0 = n.clone().addScaledVector(a0, -n.dot(a0)).normalize();
      const glieder = fs.map((g, j) => {
        // the contact point of a finger: the furthest vertex of its own bone
        let spitze = -1, weit = -1e9; for (let v = 0; v < pos.count; v++) { let w8 = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(v, k) === erst + j) w8 += SW.getComponent(v, k);
          if (w8 > .85) { const t = V().fromBufferAttribute(pos, v).sub(g.K).dot(g.dir); if (t > weit) { weit = t; spitze = v; } } }
        const tip = spitze < 0 ? g.T.clone() : V().fromBufferAttribute(pos, spitze);
        return { bone: erst + j, K: g.K, T: tip, spitze, dir: g.dir, achse: V().crossVectors(g.dir, m0).normalize(), ruhe: Math.atan2(g.dir.dot(m0), g.dir.dot(a0)), krumm: 0, q: Q() };
      });
      const restInv0 = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a0, m0, V().crossVectors(a0, m0))).invert();
      return { side: f.side, u, w, erst, glieder, d, n, a0, m0, restInv: restInv0, idx,
        ist: V(), rot: Q(), nh: V(0, -1, 0), pole: V(), fa: V(0, 0, 1), paar: [4], halt: [0, 0, 0, 0, 1], zange: 0, frei: 0, gesetzt: false, soll: 0, unten: 0 };
    });
    return { mesh, schatten, podest, J, bones, haende, geo, ruheJ: [...J, ...roh.federn.map(d => V(...d.a))],
      Qw: bones.map(Q), P: bones.map(() => V()), L1: J[11].distanceTo(J[12]), L2: J[12].distanceTo(J[13]), A1: J[5].distanceTo(J[6]), A2: J[6].distanceTo(J[7]),
      federn: roh.federn.slice(0, 4).map(f => ({ ...f, rest: V(...f.b).sub(V(...f.a)), ruhe: V(...f.a).sub(J[0]), tip: null, v: V() })),
      x: 0, fuss: [1, -1].map(s => ({ x: s * J[13].x * S, von: 0, nach: 0, t: 1, side: s })), lean: .12, dreh: 0, kopf: V(0, 0, 0), ein: 0, job: 'code', jobAb: -1e9, jobBis: 0, blick: { y: 0, x: 0 }, inv: new THREE.Matrix4() };
  }

  // ---------------------------------------------------------------- what he does: a job for 4 or 8 bars, the music overrules it
  const JOBS = ['pads', 'seq', 'code', 'ohr', 'pads', 'mixer', 'knopf', 'schau'];
  const STEHT = { ohr: .5, pads: -.55, seq: .62, code: 0, knopf: .9, mixer: -1.5, schau: .1, filter: .9, hoch: -.5 };
  let drop = -1e9, zaehl = 0, tipp = -99, muster = '', filterAb = 0, reihen = [], reihenC = -1;
  STREAM.on('drop', () => { drop = STREAM.beat(); });
  function job(beat) {
    if (API.aufgabe) return API.aufgabe;
    const art = STREAM.art || 'lauf';
    if (beat - drop >= 0 && beat - drop < 6) return 'hoch';
    if (art === 'aufbau') return 'filter';
    if (beat >= h.jobBis || beat < h.jobAb) { zaehl++; const takte = (zaehl * 7) % 3 ? 4 : 8; h.jobAb = beat; h.jobBis = (Math.floor(beat / 4) + takte) * 4; h.job = JOBS[(zaehl * 3 + 1) % JOBS.length]; }
    // somebody rewrote a pattern just now: hands to the keyboard
    if (performance.now() / 1000 - tipp < 4) return 'code';
    return art === 'break' && (h.job === 'pads' || h.job === 'seq') ? 'knopf' : h.job;
  }
  function takt(beat) {
    const L = window.LIVECODE; if (!L) return;
    const cyc = Math.floor(beat / 4);
    if (cyc !== reihenC) { reihenC = cyc; const v = L.stimmen(cyc), d = v.filter(x => x.strom === 1);
      reihen = [d.find(x => x.name === 'bd') || d[0], d.find(x => /^(sd|cp|rim)$/.test(x.name)), d.find(x => /^(hh|oh|sh|rd)$/.test(x.name)), v.find(x => x.strom !== 1)]; }
    const m = L.muster.map(x => x.text).join('|'); if (m !== muster) { if (muster) tipp = performance.now() / 1000; muster = m; }
  }
  // the stroke of the last step that sounds in this voice, 0..1
  const schlag = (row, beat) => { if (!row) return 0; const s = (((beat * 4) % 16) + 16) % 16, i = Math.floor(s); return row.raster[i] === 'x' && s - i < .8 ? Math.sin((s - i) / .8 * PI) : 0; };

  // where each hand wants to be: fingertip point on the desk (booth coordinates), lift above it, curl of the fingers, turn of the wrist
  const W = { R: { p: V(), hub: 0, griff: 'ruhe', roll: 0, frei: false }, L: { p: V(), hub: 0, griff: 'ruhe', roll: 0, frei: false } };
  function griff(art, beat, time) {
    const R = W.R, L = W.L, b8 = Math.floor(beat * 2), bar = beat / 4;
    R.hub = L.hub = 0; R.griff = L.griff = 'ruhe'; R.roll = L.roll = 0; R.frei = L.frei = false; R.ohr = L.ohr = false;
    const tippen = (o, side, v) => { const k = Math.floor(time * v + (side > 0 ? .5 : 0)), f = time * v + (side > 0 ? .5 : 0) - k;
      o.p.copy(TASTE(-side * (.18 + ((k * 7 + side + 14) % 5) * .065), 1 + (k * 3 + 6) % 2)); o.griff = 'tippen'; o.hub = .05 * (1 - Math.sin(f * PI)); };
    const ruhe = (o, side) => { o.p.copy(TASTE(-side * .42, 2)); o.hub = .004 * (1 + Math.sin(time * 1.3 + side)); };
    const pads = o => { const s = schlag(reihen[0], beat), t = schlag(reihen[1], beat), u = schlag(reihen[2], beat);
      o.p.copy(PAD(t > s ? 2 : (b8 >> 2) % 2 ? 1 : 0, t > s ? 2 : 3)); o.griff = 'zwei'; o.hub = .11 * (1 - Math.max(s, t, u * .6)); };
    const stepp = o => { const hit = schlag(reihen[2] || reihen[0], beat); o.p.copy(STEP(9 + (Math.floor(bar) * 3) % 6, 2 + Math.floor(bar) % 2)); o.griff = 'druck'; o.hub = .09 * (1 - hit); };
    const knopf = (o, i, amt) => { o.p.copy(KNOPF(i)); o.griff = 'knopf'; o.roll = amt; };
    if (art === 'pads') { pads(R); ruhe(L, 1); if (bar % 4 < 2) stepp(L); }
    else if (art === 'seq') { stepp(L); if (bar % 4 < 2) tippen(R, -1, 3.2); else ruhe(R, -1); }
    else if (art === 'knopf') { knopf(L, 4, .5 * Math.sin(beat * PI / 4)); ruhe(R, -1); }
    else if (art === 'filter') {   // the filter opens through the build: one long turn, the other hand holds the desk
      knopf(L, 5, -.6 + 1.2 * clamp((beat - filterAb) / 32, 0, 1)); ruhe(R, -1); }
    else if (art === 'ohr') {   // one hand at the ear for two bars, the other on the keyboard (his side of it: no reaching across); then back
      tippen(R, -1, 2.2);
      if (bar % 4 < 2.5 || API.aufgabe === 'ohr') { L.frei = L.ohr = true; L.griff = 'ohr'; L.p.copy(h.P[4]).add(t3.set(.135, .075, .035).applyQuaternion(h.Qw[4])).multiplyScalar(S).add(h.mesh.position); }
      else stepp(L); }
    else if (art === 'code') { tippen(R, -1, 5); tippen(L, 1, 5); }
    else if (art === 'mixer') { const z = .3 + .09 * Math.sin(beat * PI / 8); R.p.copy(FADER(0, z)); R.griff = 'knopf'; pads(L); L.p.copy(PAD(3, 3)); }
    else if (art === 'hoch') { if (API.aufgabe === 'hoch' && beat - drop > 3) drop = beat - 1; const s = beat - drop, k = smooth(s, 0, .7) * (1 - smooth(s, 4.5, 6));
      pads(R); const oben = V(h.x - 1.35, 6.35 + .12 * Math.pow(Math.max(0, Math.cos(s * PI * 2)), 2), STAND + .5); R.p.lerp(oben, k); R.hub *= 1 - k; R.frei = k > .05; if (R.frei) R.griff = 'hoch'; ruhe(L, 1); }
    else { ruhe(R, -1); ruhe(L, 1); }
  }

  // ---------------------------------------------------------------- the grips: how far every finger is bent (degrees; thumb, little, ring, middle, index),
  // which finger tips touch the control (`paar`), and whether the thumb closes against the index
  const GRIFFE = {
    ruhe:   { beuge: [16, 17, 18, 19, 25], paar: [4] },
    tippen: { beuge: [16, 17, 18, 19, 26], paar: [4] },
    druck:  { beuge: [16, 20, 20, 19, 29], paar: [4] },
    zwei:   { beuge: [16, 17, 18, 29, 29], paar: [4, 3] },
    knopf:  { beuge: [20, 24, 23, 22, 30], paar: [4, 0], zange: 1 },
    ohr:    { beuge: [18, 28, 26, 22, 18], paar: [3] },
    hoch:   { beuge: [15, 18, 16, 15, 15], paar: [3] },
  };

  // ---------------------------------------------------------------- the pose
  const q1 = Q(), q2 = Q(), q3 = Q(), t1 = V(), t2 = V(), t3 = V(), X = V(1, 0, 0), Y = V(0, 1, 0), EINS = V(1, 1, 1);
  const lage = b => { const p = PARENT[b]; h.P[b].subVectors(h.J[b], h.J[p]).applyQuaternion(h.Qw[p]).add(h.P[p]); };
  const zeige = (b, c, von) => h.Qw[b].setFromUnitVectors(t1.subVectors(h.J[c], h.J[b]).applyQuaternion(von).normalize(), t2.subVectors(h.P[c], h.P[b]).normalize()).multiply(von);
  // booth point -> figure coordinates
  const figur = (v, out) => out.subVectors(v, h.mesh.position).divideScalar(S);

  // The wrist follows from the fingertip, not the other way round: the hand is set onto the forearm with a small bend (never more than
  // BEUGE degrees, no sideways kink), the forearm takes the whole turn, and the wrist goes wherever that puts the chosen fingertip on
  // the control. Forearm and wrist depend on each other, a few rounds settle it. Only inputs are smoothed, so the limits hold in every frame.
  const BEUGE = 20 * PI / 180, GRAD1 = PI / 180;
  const Mb = new THREE.Matrix4(), von = V(), nach = V();
  function fingerStellen(H, o, G, time, dt) {
    const k = 1 - Math.exp(-dt * 14), side = H.side;
    H.zange += ((G.zange || 0) - H.zange) * k;
    for (let j = 0; j < 5; j++) H.halt[j] += ((G.paar.includes(j) ? 1 / G.paar.length : 0) - H.halt[j]) * k;
    H.glieder.forEach((g, i) => {
      const soll = (G.beuge[i] + 1.5 * Math.sin(time * 1.7 + i * 1.9 + side)) * GRAD1;
      g.krumm += (soll - g.krumm) * (1 - Math.exp(-dt * 18));
      // typing moves the fingers one after the other, on top of the hand's pose (the hand itself stays still)
      const tipp = o.griff === 'tippen' && i ? 9 * GRAD1 * Math.pow(Math.max(0, Math.sin(time * 9 + i * 2.6 + (side > 0 ? 1.3 : 0))), 3) * (i === 4 ? 0 : 1) : 0;
      g.q.setFromAxisAngle(g.achse, i ? g.krumm + tipp - g.ruhe : 0);
      if (!i) g.q.setFromAxisAngle(g.achse, g.krumm * .6);   // the thumb bends from where the mesh holds it
    });
    // the thumb comes over to meet the index finger
    if (H.zange > .001) { const t = H.glieder[0], z = H.glieder[4];
      nach.subVectors(z.T, z.K).applyQuaternion(z.q).add(z.K).sub(t.K).normalize(); von.subVectors(t.T, t.K).normalize();
      t.q.slerp(q1.setFromUnitVectors(von, nach), H.zange); }
  }
  function arm(H, o, dt, time) {
    const { P, Qw, J } = h, u = H.u, e = u + 1, w = u + 2, side = H.side, G = GRIFFE[o.griff];
    lage(u);
    const neu = !H.gesetzt; if (neu) dt = 9;
    // the hand moves towards its goal and lifts over the knobs on the way
    if (neu) { H.ist.copy(o.p); H.gesetzt = true; }
    const weit = Math.hypot(o.p.x - H.ist.x, o.p.z - H.ist.z);
    H.ist.lerp(o.p, 1 - Math.exp(-dt * (o.frei ? 9 : o.griff === 'tippen' ? 22 : o.hub < .06 ? 32 : 10)));
    const bogen = clamp((weit - .038) * 3, 0, .22);   // on the way the finger is in the air, it never drags
    fingerStellen(H, o, G, time, dt);
    H.frei += ((o.frei ? 1 : 0) - H.frei) * (1 - Math.exp(-dt * 7));
    const tip = figur(t3.copy(H.ist), V()); tip.y += (o.hub + bogen) / S;
    // where the palm faces: down with the thumb side a little up (as on a split keyboard), turned about the forearm for a knob
    const n = o.ohr ? V(-side, 0, .25) : o.frei ? V(0, -.2, 1) : V(-side * .22, -1, 0);
    H.nh.lerp(n.normalize(), 1 - Math.exp(-dt * 8)).normalize();
    H.roll = neu ? o.roll : H.roll + (o.roll - H.roll) * (1 - Math.exp(-dt * 8));
    // the elbow hangs out and low
    const pole = V(side * (o.ohr ? 1 : .8), o.ohr ? -.8 : -.75, o.ohr ? .15 : -.45);
    if (neu) H.pole.copy(pole); else H.pole.lerp(pole, 1 - Math.exp(-dt * 7));
    // contact point of the fingers, seen from the wrist, in the rest pose
    const off = V(); H.glieder.forEach((g, j) => { if (H.halt[j] > .001) off.addScaledVector(t1.subVectors(g.T, g.K).applyQuaternion(g.q).add(g.K).sub(J[w]), H.halt[j]); });
    // Elbow to fingertip is one rigid stick for a given forearm direction (forearm plus bent hand): the elbow is where that stick and
    // the upper arm meet, then the forearm turns until the stick ends on the control. Settles in a few rounds, also with a folded elbow.
    const fa = H.fa, wrist = V(), ell = V(), m = V(), a1 = V(), m1 = V(), stab = V(), ende = V();
    if (neu) fa.subVectors(tip, P[u]).normalize();
    const hand = () => {
      // palm side across the forearm
      m.copy(H.nh).applyAxisAngle(fa, H.roll * side); m.addScaledVector(fa, -m.dot(fa)).normalize();
      // bend: the hand points slightly down towards the desk, as far as the wrist allows; raised hands stay straight
      const th = clamp(Math.asin(clamp(fa.y, -1, 1)) + .2, -BEUGE, BEUGE) * (1 - H.frei);
      a1.copy(fa).multiplyScalar(Math.cos(th)).addScaledVector(m, Math.sin(th)); m1.copy(m).multiplyScalar(Math.cos(th)).addScaledVector(fa, -Math.sin(th));
      H.rot.setFromRotationMatrix(Mb.makeBasis(a1, m1, V().crossVectors(a1, m1))).multiply(H.restInv);
      stab.copy(off).applyQuaternion(H.rot).addScaledVector(fa, h.A2);
    };
    for (let i = 0; i < 12; i++) {
      hand();
      ik(P[u], ende.copy(tip), h.A1, stab.length(), t2.copy(H.pole), ell);
      fa.applyQuaternion(q1.setFromUnitVectors(stab.normalize(), t1.subVectors(ende, ell).normalize())).normalize();
    }
    hand(); ik(P[u], ende.copy(tip), h.A1, stab.length(), t2.copy(H.pole), ell);
    wrist.copy(ell).addScaledVector(fa, h.A2);
    P[e].copy(ell); zeige(u, e, Qw[2]); P[w].copy(wrist); zeige(e, w, Qw[u]);
    // the turn of the hand goes into the arm, none of it stays in the wrist: the forearm takes it, a third of it already the upper arm
    const achse = V().subVectors(wrist, ell).normalize();
    const drehung = () => { const rel = q1.copy(H.rot).multiply(q2.copy(Qw[e]).invert()), dreh = rel.x * achse.x + rel.y * achse.y + rel.z * achse.z; const x = 2 * Math.atan2(dreh, rel.w); return Math.atan2(Math.sin(x), Math.cos(x)); };
    const oben = V().subVectors(ell, P[u]).normalize(); Qw[u].premultiply(q3.setFromAxisAngle(oben, drehung() * .3)); zeige(e, w, Qw[u]);
    Qw[e].premultiply(q3.setFromAxisAngle(achse, drehung()));
    Qw[w].copy(H.rot);
    for (const g of H.glieder) { P[g.bone].subVectors(g.K, J[w]).applyQuaternion(Qw[w]).add(P[w]); Qw[g.bone].copy(Qw[w]).multiply(g.q); }
    H.paar = G.paar; (H.soll_ || (H.soll_ = V())).set(H.ist.x, H.ist.y + o.hub + bogen, H.ist.z);
  }
  // lowest point of a hand in booth height (the same skinning the card does)
  function unterkante(H) {
    const pos = h.geo.attributes.position, SI = h.geo.attributes.skinIndex, SW = h.geo.attributes.skinWeight; let tief = 1e9;
    for (const v of H.idx) { let y = 0; for (let k = 0; k < 4; k++) { const g = SW.getComponent(v, k); if (!g) continue; const b = SI.getComponent(v, k), R = b < 17 ? h.J[b] : null;
        t1.fromBufferAttribute(pos, v).sub(R || h.ruheJ[b]).applyQuaternion(h.Qw[b]).add(h.P[b]); y += t1.y * g; }
      tief = Math.min(tief, y); }
    return tief * S + h.mesh.position.y;
  }

  function schritt(F, soll, dt) {
    if (F.t >= 1 && Math.abs(soll - F.x) > .2 && h.fuss.every(o => o.t >= 1 || o === F)) { F.von = F.x; F.nach = soll; F.t = 0; }
    if (F.t < 1) { F.t = Math.min(1, F.t + dt / .42); F.x = F.von + (F.nach - F.von) * smooth(F.t, 0, 1); }
  }

  function posen(dt, beat, time, art) {
    const { P, Qw, J } = h, mitte = STEHT[art] ?? 0;
    h.x += (mitte - h.x) * (1 - Math.exp(-dt * 2.2));
    h.mesh.position.x = h.x;
    for (const F of h.fuss) schritt(F, mitte + F.side * (J[13].x + .012) * S, dt);
    griff(art, beat, time);
    // weight from foot to foot over two bars, a soft bounce on the beat
    const gewicht = Math.sin(beat * PI / 4), puls = Math.pow(.5 + .5 * Math.cos(beat * PI * 2), 3), laut = STREAM.st?.kick === false ? .3 : 1;
    // he leans in and turns towards the hands
    const mx = ((W.R.p.x + W.L.p.x) / 2 - h.x) / 2.5, weit = Math.max(Math.abs(W.R.p.x - h.x + .64), Math.abs(W.L.p.x - h.x - .64));
    const K = 1 - Math.exp(-dt * 3);
    h.lean += ((art === 'schau' ? .06 : art === 'hoch' ? .03 : .14 + clamp(weit - .7, 0, 1) * .12) - h.lean) * K;
    h.dreh += (clamp(mx * .5, -.3, .3) - h.dreh) * K;
    P[0].set(J[0].x + gewicht * .022, J[0].y - .016 - .01 * puls * laut, J[0].z);
    const rot = (b, x, y, z) => Qw[b].setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
    rot(0, .02, h.dreh * .35, -gewicht * .02);
    rot(1, h.lean * .45 + .012 * puls * laut, h.dreh * .7, gewicht * .008);
    rot(2, h.lean + .018 * puls * laut, h.dreh, gewicht * .012);
    lage(1); lage(2); lage(3);
    // head: nods on the beat, looks down at the hands or out at the crowd
    const unten = art === 'schau' || art === 'hoch' || art === 'ohr' ? false : art === 'code' || art === 'knopf' || Math.floor(beat / 8) % 3 !== 2;
    let gier = 0, nick = .08;
    if (unten) { const z = art === 'mixer' || art === 'pads' ? W.R.p : W.L.p; gier = clamp(Math.atan2(z.x - h.x, z.z - STAND) * .55, -.6, .6); nick = .24; }
    else { t3.copy(camera.position); booth.worldToLocal(t3); gier = clamp(Math.atan2(t3.x - h.x, t3.z - STAND), -.55, .55); if (Math.abs(Math.atan2(t3.x - h.x, t3.z - STAND)) > 2) gier = .25 * Math.sin(time * .3); nick = -.01; }
    h.blick.y += (gier - h.blick.y) * K; h.blick.x += (nick - h.blick.x) * K;
    const nicken = .085 * Math.pow(.5 + .5 * Math.cos((beat - .08) * PI * 2), 2) * laut;
    rot(3, h.lean * .4 + h.blick.x * .4 + nicken * .4, h.dreh * .5 + h.blick.y * .45, 0);
    rot(4, h.blick.x * .9 + .02 + nicken, h.blick.y, -gewicht * .015);
    lage(4);
    // legs: feet stay where they stand
    for (const [i, t, side] of [[0, 11, 1], [1, 14, -1]]) {
      const k = t + 1, f = t + 2, F = h.fuss[i];
      lage(t);
      const ziel = V((F.x - h.x) / S, J[f].y + Math.sin(PI * Math.min(1, F.t)) * .035, J[f].z + side * .012), knie = V();
      ik(P[t], ziel, h.L1, h.L2, V(side * .12, 0, 1), knie);
      P[k].copy(knie); zeige(t, k, Qw[0]); P[f].copy(ziel); zeige(k, f, Qw[t]); Qw[f].identity();
    }
    arm(h.haende[0], W.L, dt, time); arm(h.haende[1], W.R, dt, time);
  }
  function schwingen(dt, time) {
    const mw = h.mesh.matrixWorld; h.inv.copy(mw).invert();
    h.federn.forEach((f, k) => {
      const b = 17 + k, root = h.P[b].copy(f.ruhe).applyQuaternion(h.Qw[0]).add(h.P[0]);
      h.Qw[b].copy(h.Qw[0]);
      const soll = V().copy(f.rest).applyQuaternion(h.Qw[b]).add(root); soll.x += .006 * Math.sin(time * 1.1 + k * 1.7); soll.z += .006 * Math.sin(time * .83 + k);
      const ws = soll.clone().applyMatrix4(mw);
      if (!f.tip || f.tip.distanceTo(ws) > 2) { f.tip = ws.clone(); f.v.set(0, 0, 0); }
      const n = Math.max(1, Math.ceil(dt / .016)), st = Math.min(dt, .1) / n;
      for (let i = 0; i < n; i++) { f.v.addScaledVector(t1.subVectors(ws, f.tip), f.k * st).multiplyScalar(Math.exp(-f.d * st)); f.tip.addScaledVector(f.v, st); }
      const ist = f.tip.clone().applyMatrix4(h.inv).sub(root).normalize(), will = V().copy(f.rest).applyQuaternion(h.Qw[0]).normalize();
      q1.setFromUnitVectors(will, ist); const ang = 2 * Math.acos(clamp(Math.abs(q1.w), 0, 1)); if (ang > f.max) q1.slerp(q2.identity(), 1 - f.max / ang);
      h.Qw[b].premultiply(q1);
    });
  }
  const M4 = new THREE.Matrix4();
  const setzen = () => h.bones.forEach((b, i) => { b.matrix.compose(h.P[i], h.Qw[i], EINS); b.matrixWorldNeedsUpdate = true; });

  let zuvor = '';
  updaters.push((t, dt) => {
    if (!h || !STREAM.st?.kapitel) return;
    const t0 = performance.now(); dt = Math.min(dt, .1);
    // under water the robot stays; the change is a short dissolve while the water rises
    const nass = window.UMBAU?.jetzt === 'flut' && (window.UMBAU.sets.flut?.k ?? 1) > .35;
    h.ein = clamp(h.ein + (nass ? -dt : dt) / 1.2, 0, 1); U9.uDa.value = h.ein;
    h.mesh.visible = h.schatten.visible = h.podest.visible = h.ein > 0;
    if (DJ.model) DJ.model.visible = h.ein < .5;
    if (!API.fertig && DJ.model) API.fertig = true;
    if (!h.mesh.visible) return;
    const beat = STREAM.beat(), art = (takt(beat), job(beat));
    if (art === 'filter' && zuvor !== 'filter') filterAb = beat; zuvor = art;
    h.mesh.updateWorldMatrix(true, false);
    if (!API.halt) { posen(dt, beat, t, art); h.mesh.updateWorldMatrix(true, false); schwingen(dt, t); setzen(); }
    for (let i = 0; i < 2; i++) { const F = h.fuss[i], hoch = Math.sin(PI * Math.min(1, F.t)); h.schatten.setMatrixAt(i, M4.makeScale(1.0 - .4 * hoch, 1, 1.35 - .4 * hoch).setPosition(F.x, HOCH + .006, STAND + (h.J[13].z + .04) * S)); }
    h.schatten.instanceMatrix.needsUpdate = true;
    // light: at night he keeps a little of his own colour, the edge takes on the chapter's light
    const H = window.HIMMEL, tag = smooth(H?.alt ?? -10, -5, 16); U9.uEmi.value = .17 - .11 * tag; U9.uZeit.value = t;
    U9.uRim.value.set(0x9fb8ff); if (window.UMBAU?.farben) U9.uRim.value.lerp(UMBAU.farben.a, .3); U9.uRim.value.multiplyScalar(1 - .3 * tag);
    API.art = art; API.ms += (performance.now() - t0 - API.ms) * .02;
  });

  // ---------------------------------------------------------------- test hook: joint angles and fingertip error, the pose run dry (no drawing)
  const GRAD = 180 / PI, winkelUm = (q, achse) => { let w = 2 * Math.atan2(q.x * achse.x + q.y * achse.y + q.z * achse.z, q.w); return Math.atan2(Math.sin(w), Math.cos(w)) * GRAD; };
  function haut1(v, out) {   // one vertex skinned like the card does it, booth coordinates
    const pos = h.geo.attributes.position, SI = h.geo.attributes.skinIndex, SW = h.geo.attributes.skinWeight, p = V(); out.set(0, 0, 0);
    for (let k = 0; k < 4; k++) { const g = SW.getComponent(v, k); if (!g) continue; const b = SI.getComponent(v, k);
      p.fromBufferAttribute(pos, v).sub(b < 17 ? h.J[b] : h.ruheJ[b]).applyQuaternion(h.Qw[b]).add(h.P[b]); out.addScaledVector(p, g); }
    return out.multiplyScalar(S).add(h.mesh.position);
  }
  function mass(H) {
    if (H.mass) return H.mass;
    const pos = h.geo.attributes.position, SI = h.geo.attributes.skinIndex, SW = h.geo.attributes.skinWeight, p = V();
    const fs = finger.filter(f => f.side === H.side), W0 = h.J[H.w];
    const a = fs[3].K.clone().sub(W0).normalize(), m = H.n.clone().addScaledVector(a, -H.n.dot(a)).normalize();
    const spitzen = fs.map((f, j) => { let best = -1, t = -1e9; for (let v = 0; v < pos.count; v++) { let g = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(v, k) === H.erst + j) g += SW.getComponent(v, k);
      if (g > .85) { const x = p.fromBufferAttribute(pos, v).sub(f.K).dot(f.dir); if (x > t) { t = x; best = v; } } } return best; });
    return H.mass = { a, m, fs, spitzen };
  }
  function werte(H) {
    const { P, Qw } = h, u = H.u, e = u + 1, w = u + 2, M = mass(H), R = Qw[w];
    const fa = P[w].clone().sub(P[e]).normalize(), a = M.a.clone().applyQuaternion(R), m = M.m.clone().applyQuaternion(R), s = V().crossVectors(a, m);
    const finger_ = M.fs.map((f, j) => { const d = f.dir.clone().applyQuaternion(Qw[H.erst + j]); return Math.atan2(d.dot(m), d.dot(a)) * GRAD; });
    return { beuge: Math.atan2(-fa.dot(m), fa.dot(a)) * GRAD, seit: Math.asin(clamp(fa.dot(s), -1, 1)) * GRAD,
      dreh: winkelUm(Qw[w].clone().multiply(Qw[e].clone().invert()), fa), ellDreh: winkelUm(Qw[e].clone().multiply(Qw[u].clone().invert()), fa),
      ellb: P[e].y * S + h.mesh.position.y - RI, finger: finger_ };
  }
  API.pruefe = (arten, beats = 64, wechsel = 0) => {
    const zuerst = API.aufgabe, halt = API.halt, aus = {}, merke = [drop, filterAb, h.jobAb, h.jobBis]; API.halt = true;
    for (const art0 of arten) {
      const dt = 1 / 60, proBeat = 60 / 128 / dt, r = { beugeMax: 0, streckMax: 0, seit: 0, dreh: 0, ellDreh: 0, ellbMin: 9, ellbMax: -9, fMin: [99, 99, 99, 99, 99], fMax: [-99, -99, -99, -99, -99], tipMax: 0, tipMittel: 0, keyMax: 0, tief: 0 };
      let n = 0; const b0 = 640;
      for (let f = -240; f < beats * proBeat; f++) {
        const beat = b0 + f / proBeat, time = 100 + f * dt, art = wechsel ? arten[Math.floor(Math.max(0, f) / proBeat / wechsel) % arten.length] : art0;
        API.aufgabe = art; takt(beat); if (art === 'filter') filterAb = b0; posen(dt, beat, time, art);
        if (f < 0) continue;
        h.haende.forEach((H, i) => {
          const o = i ? W.R : W.L, v = werte(H), M = mass(H);
          r.beugeMax = Math.max(r.beugeMax, v.beuge); r.streckMax = Math.max(r.streckMax, -v.beuge); r.seit = Math.max(r.seit, Math.abs(v.seit)); r.dreh = Math.max(r.dreh, Math.abs(v.dreh)); r.ellDreh = Math.max(r.ellDreh, Math.abs(v.ellDreh));
          r.ellbMin = Math.min(r.ellbMin, v.ellb); r.ellbMax = Math.max(r.ellbMax, v.ellb);
          v.finger.forEach((c, j) => { r.fMin[j] = Math.min(r.fMin[j], c); r.fMax[j] = Math.max(r.fMax[j], c); });
          if (o.griff === 'knopf') r.zange = Math.max(r.zange || 0, haut1(M.spitzen[0], V()).distanceTo(haut1(M.spitzen[4], V())) * 31);
          if (o.frei) return;
          // the contact point against where the hand is meant to be, and (when it is down) against the control itself
          const paar = H.paar || [4], p = V(); for (const j of paar) p.add(haut1(M.spitzen[j], V())); p.divideScalar(paar.length);
          const soll = H.soll_ ? H.soll_ : V(H.ist.x, H.ist.y + o.hub, H.ist.z), d = p.distanceTo(soll) * 31;
          r.tipMax = Math.max(r.tipMax, d); r.tipMittel += d; n++;
          if (o.hub < .012 && p.y - o.p.y < .032) r.keyMax = Math.max(r.keyMax, p.distanceTo(o.p) * 31);
          r.tief = Math.max(r.tief, (o.p.y - unterkante(H)) * 31);
        });
      }
      r.tipMittel /= n || 1;
      for (const k in r) r[k] = Array.isArray(r[k]) ? r[k].map(x => Math.round(x)) : +r[k].toFixed(2);
      aus[wechsel ? 'wechsel' : art0] = r; if (wechsel) break;
    }
    API.aufgabe = zuerst; API.halt = halt; [drop, filterAb, h.jobAb, h.jobBis] = merke; h.haende.forEach(H => H.gesetzt = false); return aus;
  };

  // tests: height of the contact fingertips against where they should be, in booth units (1 ≈ 31 cm)
  API.messen = () => h && { job: API.art, x: +h.x.toFixed(2), ms: +API.ms.toFixed(3), haende: h.haende.map(H => { const p = V(), M = mass(H); for (const j of H.paar) p.add(haut1(M.spitzen[j], V())); p.divideScalar(H.paar.length); return { seite: H.side > 0 ? 'L' : 'R', soll: +(H.soll_?.y ?? 0).toFixed(3), unten: +p.y.toFixed(3), tip: H.ist.toArray().map(v => +v.toFixed(2)) }; }) };
  // close-up: camera at booth point `von` looking at `nach`, returns a canvas
  API.foto = (von, nach, fov = 30, w = 640, hh = 640) => {
    booth.updateWorldMatrix(true, true);
    const cam = new THREE.PerspectiveCamera(fov, w / hh, .05, 600); cam.position.copy(booth.localToWorld(V(...von))); cam.lookAt(booth.localToWorld(V(...nach)));
    const rt = new THREE.WebGLRenderTarget(w, hh, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
    const alt = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam);
    const px = new Uint8Array(w * hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, hh, px); renderer.setRenderTarget(alt); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; const g = cv.getContext('2d'), img = g.createImageData(w, hh);
    for (let y = 0; y < hh; y++) img.data.set(px.subarray((hh - 1 - y) * w * 4, (hh - y) * w * 4), y * w * 4);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
    g.putImageData(img, 0, 0); return cv;
  };
}
