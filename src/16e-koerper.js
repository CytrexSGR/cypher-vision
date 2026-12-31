// Cypher Vision · 16e-koerper (classic script, after 16e-taenzer): the dancers on the platforms as real bodies. Mesh and 17-bone rig of a hero (17f-helden),
// driven by the captured dances on the beat, all of them the same step (one rig poses every body). What is seen are some two thousand pieces that sit on
// the body and go with it (skinned in the vertex shader) over a dark core, as glowing tiles (brass plates in the machine
// hall, pearls in the water). All figures together are two draw calls (one instanced mesh, the place of each figure is a uniform).
// It takes the places of the filmed figures on the islands (TAENZER.inseln); wall and giant stay as they are.
//   KOERPER.an (false: the filmed mosaic again, ?koerper=0; ?koerper=kacheln|perlen holds a make)   KOERPER.art   KOERPER.figs   KOERPER.ms
if (WELT === 'insel') {
  const Qs = new URLSearchParams(location.search), NB = 18, NF = 8, ARTEN = ['kacheln', 'perlen'], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const API = window.KOERPER = { an: Qs.get('koerper') !== '0', ms: 0, kacheln: 0, art: null, figs: 0, yaw: 0, orte: [] };
  const col = { uA: { value: new THREE.Color(0x33ccff) }, uB: { value: new THREE.Color(0xff44bb) }, uC: { value: new THREE.Color(0xffd166) },
    uBeat: { value: 0 }, uFill: { value: 0 },
    uBone: { value: Array.from({ length: NB }, () => new THREE.Matrix4()) }, uFig: { value: Array.from({ length: NF }, () => new THREE.Matrix4()) },
    uPres: { value: new Array(NF).fill(0) }, uN: { value: 1 }, uSize: { value: .02 }, uMetal: { value: 0 } };

  // per set: the body's deep tone, its light tone (arms, a step brighter than the trunk) and one accent (forearms, feet)
  const PALETTE = { club: [0x0a5f6e, 0x35d6e8, 0xffa32b], maschinen: [0xa4571f, 0xffc870, 0x55e0d8], dachgarten: [0x24567e, 0x96dcec, 0xff8a5c],
    trommeln: [0x34501a, 0x93b348, 0xff8a22], flut: [0x4d6f86, 0xc4dedb, 0xff6a5a] };

  // ---------------------------------------------------------------- the shader: a tile (or the core) bent by the bones
  const SKIN = `uniform mat4 uBone[${NB}]; attribute vec4 aSI, aSW;
    mat4 skin(){ return uBone[int(aSI.x)] * aSW.x + uBone[int(aSI.y)] * aSW.y + uBone[int(aSI.z)] * aSW.z + uBone[int(aSI.w)] * aSW.w; }`;
  const FIG = `uniform mat4 uFig[${NF}]; uniform float uPres[${NF}]; uniform int uN;`;
  const pieceMat = art => new THREE.ShaderMaterial({ uniforms: col, fog: false, defines: { ART: art },
    vertexShader: SKIN + FIG + `uniform float uBeat, uFill, uSize; uniform vec3 uA, uB, uC;
      attribute vec3 aAt, aN, aT; attribute vec4 aWho;        // aWho: part (0 trunk, 1 arm, 2 leg, 3 head), way along it, distance from the middle, chance
      varying vec3 vN, vV, vCol; varying float vGlow;
      void main(){
        int f = gl_InstanceID % uN; float pres = uPres[f];
        mat4 M = skin(), place = modelMatrix * uFig[f];
        vec3 t = aT, b = cross(aN, t);      // aT: rows run round the limb
        float h = aWho.w, part = aWho.x, s = aWho.y;
        // the beat runs from the middle of the body outwards, softly
        float pulse = pow(.5 + .5 * cos(6.28318 * (uBeat - aWho.z * .55)), 3.);
        float come = clamp((pres * 1.6 - aAt.y / 1.9 * .8 - h * .4) * 2.5, 0., 1.);
        float size = uSize * come * (1. + .16 * pulse);
        // fills: a few tiles leave the body for a moment and come back
        float loose = uFill * step(.86, h) * (.5 + h * .5) + (1. - come) * .5 * h;
        vec3 p = aAt + aN * loose * .22 + (t * position.x + b * position.y) * size + aN * position.z * size;
        vec4 world = place * (M * vec4(p, 1.));
        vec3 face = t * normal.x + b * normal.y + aN * normal.z;
        vN = normalize(mat3(place) * (mat3(M) * mix(face, aN, .35))); vV = cameraPosition - world.xyz;
        // two tones and an accent, graded by brightness: trunk deep, legs deeper towards the feet, arms light; forearms and feet in the accent
        vec3 mid = mix(uA, uB, .45);
        vCol = part < .5 ? mix(uA, mid, smoothstep(0., 1., s)) : part < 1.5 ? mix(uB, uC, smoothstep(.42, .58, s))
             : part < 2.5 ? mix(uC, mix(uA * 1.35, uA * 1.8, s), smoothstep(.09, .15, s)) : mix(uA, uB, .65);
        // a few pieces glow up softly on the kick
        vCol *= (.9 + .2 * fract(h * 7.13)) * (1. + .55 * step(.9, fract(h * 13.7)) * pow(.5 + .5 * cos(6.28318 * uBeat), 2.));
        vGlow = pulse;
        gl_Position = projectionMatrix * viewMatrix * world; }`,
    fragmentShader: `uniform float uMetal; varying vec3 vN, vV, vCol; varying float vGlow;
      void main(){
        vec3 n = normalize(vN), v = normalize(vV); float facing = max(dot(n, v), 0.);
        vec3 l = normalize(v + vec3(-.55, .75, 0.)); float key = max(dot(n, l), 0.), rim = pow(1. - facing, 2.5);
      #if ART == 0
        vec3 c = vCol * (.22 + .62 * key * key + .05 * vGlow) + vCol * rim * .5;                                  // light on the edge: an arm stands off the trunk
        // brass plates: darker where they turn away, a warm glint where they catch the lamp
        float glint = pow(max(dot(n, normalize(l + v)), 0.), 22.);
        c = mix(c, vCol * (.14 + .5 * key * key + .05 * vGlow + .35 * rim) + mix(vCol, vec3(1., .85, .55), .45) * glint * .75, uMetal);
      #else
        // pearls: deep colour, a soft sheen at the edge, one small glint
        vec3 c = vCol * (.2 + .45 * key * key + .08 * vGlow) + mix(vCol, vCol.gbr, .3) * rim * .6 + mix(vCol, vec3(1.), .5) * pow(max(dot(n, normalize(l + v)), 0.), 40.) * .6;
      #endif
        gl_FragColor = vec4(c, 1.); }` });
  const coreMat = () => new THREE.ShaderMaterial({ uniforms: col, fog: false,
    vertexShader: SKIN + FIG + `varying float vP; void main(){ int f = gl_InstanceID % uN; vP = uPres[f]; gl_Position = projectionMatrix * viewMatrix * (modelMatrix * uFig[f] * (skin() * vec4(position - normal * .006, 1.))); }`,
    fragmentShader: `uniform vec3 uA; varying float vP; void main(){ if (vP < .99) discard; gl_FragColor = vec4(uA * .14 + .004, 1.); }` });

  // ---------------------------------------------------------------- the pieces: spread once over the mesh at even distances
  const PART = [0, 0, 0, 3, 3, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3];
  function verteilen(geo, J, want) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    const ix = geo.index ? geo.index.array : [...Array(pos.count).keys()], a = V(), b = V(), c = V(), e = V(), f = V(), area = [];
    let sum = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(pos, ix[i]); e.fromBufferAttribute(pos, ix[i + 1]).sub(a); f.fromBufferAttribute(pos, ix[i + 2]).sub(a); area.push(sum += e.cross(f).length() / 2); }
    // candidates by area, then keep those that have no neighbour closer than r; r is tightened until the count fits
    const cand = [];
    for (let k = 0; k < want * 14; k++) { const x = rnd() * sum; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < x) lo = m + 1; else hi = m; }
      let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const i0 = ix[lo * 3], i1 = ix[lo * 3 + 1], i2 = ix[lo * 3 + 2];
      a.fromBufferAttribute(pos, i0).multiplyScalar(1 - u - v).addScaledVector(b.fromBufferAttribute(pos, i1), u).addScaledVector(c.fromBufferAttribute(pos, i2), v);
      const n = V().fromBufferAttribute(nor, i0).multiplyScalar(1 - u - v).addScaledVector(e.fromBufferAttribute(nor, i1), u).addScaledVector(f.fromBufferAttribute(nor, i2), v).normalize();
      cand.push({ p: a.clone(), n, i: 1 - u - v > Math.max(u, v) ? i0 : u > v ? i1 : i2 }); }
    let r = Math.sqrt(sum / want) * .8, out = [];
    for (let it = 0; it < 6; it++) {
      const grid = new Map(); out = [];
      for (const q of cand) { const gx = Math.floor(q.p.x / r), gy = Math.floor(q.p.y / r), gz = Math.floor(q.p.z / r); let free = true;
        for (let x = gx - 1; x <= gx + 1 && free; x++) for (let y = gy - 1; y <= gy + 1 && free; y++) for (let z = gz - 1; z <= gz + 1 && free; z++)
          for (const o of grid.get(x + ',' + y + ',' + z) || []) if (o.p.distanceToSquared(q.p) < r * r && o.n.dot(q.n) > -.2) { free = false; break; }
        if (!free) continue; const k = gx + ',' + gy + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(q); out.push(q); }
      if (out.length > want * .9 && out.length < want * 1.1) break;
      r *= Math.sqrt(out.length / want);
    }
    const N = out.length, at = new Float32Array(N * 3), an = new Float32Array(N * 3), ai = new Float32Array(N * 4), aw = new Float32Array(N * 4), who = new Float32Array(N * 4), at2 = new Float32Array(N * 3);
    out.forEach((q, k) => {
      at.set(q.p.toArray(), k * 3); an.set(q.n.toArray(), k * 3);
      let top = 0; for (let j = 0; j < 4; j++) { ai[k * 4 + j] = si.getComponent(q.i, j); aw[k * 4 + j] = sw.getComponent(q.i, j); if (aw[k * 4 + j] > aw[k * 4 + top]) top = j; }
      const bone = ai[k * 4 + top], part = PART[bone];
      const s = part === 1 ? Math.min(1, Math.max(0, (J[5].y - q.p.y) / (J[5].y - J[7].y))) : part === 2 ? Math.min(1, Math.max(0, q.p.y / J[11].y)) : Math.min(1, Math.max(0, (q.p.y - J[0].y) / (J[3].y - J[0].y)));
      who.set([part, s, q.p.distanceTo(J[1]), rnd()], k * 4);
      const axis = part === 1 ? V().subVectors(J[bone < 8 ? 7 : 10], J[bone < 8 ? 5 : 8]).normalize() : V(0, 1, 0);
      if (Math.abs(axis.dot(q.n)) > .93) axis.set(0, 0, 1);
      at2.set(axis.cross(q.n).normalize().toArray(), k * 3); });
    return { N, size: r * 1.02, data: [['aAt', at, 3], ['aN', an, 3], ['aT', at2, 3], ['aSI', ai, 4], ['aSW', aw, 4], ['aWho', who, 4]] };
  }

  // the hero wears wide trousers and a big afro; drawn in tiles a dancer reads better slimmer: legs towards their bones, the head towards its middle
  function schlank(geo, J) {
    const pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, p = V(), q = V(), ab = V(), kopf = V(J[4].x, J[4].y + .13, J[4].z);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      let leg = 0, head = 0, bone = -1, most = 0;
      for (let j = 0; j < 4; j++) { const b = si.getComponent(i, j), w = sw.getComponent(i, j); if (PART[b] === 2) { leg += w; if (w > most) { most = w; bone = b; } } if (b === 4 || b === 17) head += w; }
      if (bone >= 0 && bone !== 13 && bone !== 16) { const a = J[bone]; ab.subVectors(J[bone + 1], a); const k = Math.max(0, Math.min(1, q.subVectors(p, a).dot(ab) / ab.lengthSq()));
        q.copy(a).addScaledVector(ab, k); p.lerp(q, (bone === 12 || bone === 15 ? .45 : .32) * leg); }      // trousers narrower towards the hem
      p.lerp(kopf, .24 * head);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
  }

  // ---------------------------------------------------------------- the makes, for n figures (each piece is drawn n times running: one copy per figure)
  const formen = [() => new THREE.BoxGeometry(1, 1, .34), () => new THREE.IcosahedronGeometry(.56, 1)];
  const cache = {};
  function stuecke(art, n) {
    return cache[art + '/' + n] ||= (() => { const base = formen[art](), g = new THREE.InstancedBufferGeometry();
      if (base.index) g.index = base.index;
      g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal);
      for (const [name, arr, size] of vorlage.T.data) g.setAttribute(name, new THREE.InstancedBufferAttribute(arr, size, false, n));
      g.instanceCount = vorlage.T.N * n; return g; })();
  }

  // ---------------------------------------------------------------- bodies
  let vorlage = null, asked = false;
  const laden = () => { const K = window.HELDEN?.kit; if (!K || asked) return; asked = true;
    K.laden('juno').then(gltf => { const h = K.bauen('juno', gltf), geo = h.mesh.geometry; schlank(geo, h.J); geo.computeVertexNormals();
      const T = verteilen(geo, h.J, 2100);
      const core = new THREE.BufferGeometry(); core.index = geo.index;
      for (const [to, from] of [['position', 'position'], ['normal', 'normal'], ['aSI', 'skinIndex'], ['aSW', 'skinWeight']]) core.setAttribute(to, geo.attributes[from]);
      const rest = [...h.J, ...h.federn.map(f => V().addVectors(h.J[f.bone], f.ruhe))].map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
      h.mesh.material.dispose();
      col.uSize.value = T.size;
      const inner = new THREE.InstancedBufferGeometry(); inner.index = core.index; for (const n in core.attributes) inner.setAttribute(n, core.attributes[n]);
      vorlage = { h, T, core: inner, rest }; API.kacheln = T.N;
    }).catch(e => console.warn('koerper', e.message || e)); };

  const stageG = new THREE.Group(); scene.add(stageG);
  const mats = [], inner = new THREE.Mesh(new THREE.BufferGeometry(), coreMat()), outer = new THREE.Mesh(new THREE.BufferGeometry(), pieceMat(0));
  for (const m of [inner, outer]) { m.frustumCulled = false; m.visible = false; stageG.add(m); }
  mats[0] = outer.material;
  const slots = [];      // per island: where, and how far it has come in
  const wunsch = () => { const q = ARTEN.indexOf(Qs.get('koerper')); return q >= 0 ? q : window.UMBAU?.jetzt === 'flut' ? 1 : 0; };     // tiles, pearls in the water
  let art = -1;
  const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), P = V(), S = V(), UP = V(0, 1, 0);
  const EINS = V(1, 1, 1), halb = () => /drum ?(&|and|n|'n') ?bass|dnb|jungle/.test(String(window.STREAM?.st?.kapitel?.stil || '').toLowerCase()) || (window.STREAM?.bpm || 0) >= 148;
  // one dance for all, a new one every 16 bars like the crowd (and one for the drop)
  function waehle(mocap, mode, phrase) {
    const plan = mode !== 'break' && mocap.find(l => l.name === window.TANZPLAN?.name(STREAM.beat())); if (plan) return plan;   // the same step as the heroes and the crowd (17b)
    const gut = mocap.filter(l => !/^(px_22|px_10|psy_1)$/.test(l.name)), m = mode === 'break' ? 'aufbau' : mode;
    let fit = gut.filter(l => l.geeignet?.includes(m)); if (fit.length < 2) fit = gut;
    return fit[(((phrase * 5) % fit.length) + fit.length) % fit.length] || null;
  }
  const dance = { zu: undefined, von: null, ab: -1e9, a: null, b: null };
  function tanzen(dt, beat, mode) {
    const K = window.HELDEN.kit, { h, rest } = vorlage, D = dance;
    const rate = halb() ? .5 : 1, P0 = window.TANZPLAN, plan = P0.stand(beat);    // fast music: half time, else it fidgets
    const zeit = l => l ? P0.zeit(l.name, beat, rate, plan) : beat * rate;
    const l = waehle(K.mocap, mode, mode === 'drop' ? Math.floor(drop / 32) : Math.floor(beat / 64));
    if (!D.a) { D.a = K.neu(); D.b = K.neu(); }
    if (l !== D.zu) { const wechsel = l && D.zu && l.name === plan.name && D.zu.name === plan.vor; D.von = D.zu; D.zu = l; D.ab = wechsel ? P0.seit(beat) : beat; D.dauer = wechsel ? P0.BLENDE : 2; }
    const k = THREE.MathUtils.smoothstep((beat - D.ab) / D.dauer, 0, 1);
    API.takt = zeit(l);
    K.quelle(D.a, D.zu, zeit(D.zu), false);
    if (k < 1 && D.von !== undefined) { K.quelle(D.b, D.von, zeit(D.von), false); K.mische(D.b, D.a, k); K.posen(h, D.b, dt, null); }
    else K.posen(h, D.a, dt, null);
    h.federn.forEach((f, n) => { h.Qw[17 + n].copy(h.Qw[f.bone]); h.P[17 + n].copy(f.ruhe).applyQuaternion(h.Qw[f.bone]).add(h.P[f.bone]); });
    const M = col.uBone.value;
    for (let i = 0; i < h.P.length; i++) M[i].compose(h.P[i], h.Qw[i], EINS).multiply(rest[i]);
  }

  // ---------------------------------------------------------------- every frame: after 16e-taenzer has set its islands
  let filmed = [], scan = 0, hidden = false, drop = -1e9;
  STREAM.on('drop', () => { drop = STREAM.beat(); });
  updaters.push((t, dt) => {
    if (!API.an) { if (hidden) inner.visible = outer.visible = false; hidden = false; return; }
    laden();
    const t0 = performance.now(), K = window.HELDEN?.kit, inseln = window.TAENZER?.inseln || [];
    const ready = vorlage && K?.mocap.length;
    if (ready) {
      // the filmed figures on the islands give way (they hang below a group of the stage, wall and giant do not)
      if ((scan -= dt) < 0) { scan = .5; filmed = []; scene.traverse(o => { if (o.material?.uniforms?.uGhost && o.parent !== scene) filmed.push(o); }); }
      for (const m of filmed) m.visible = false; hidden = true;
      if (island) { stageG.position.copy(island.position); stageG.rotation.y = island.rotation.y; stageG.updateMatrixWorld(); }
      const beat = STREAM.beat(), mode = STREAM.art === 'break' || STREAM.art === 'aufbau' ? STREAM.art : beat - drop < 32 ? 'drop' : 'lauf';
      col.uBeat.value = (beat % 1 + 1) % 1;
      const P3 = PALETTE[window.UMBAU?.jetzt] || PALETTE.club; col.uMetal.value = window.UMBAU?.jetzt === 'maschinen' ? 1 : 0; col.uA.value.setHex(P3[0]); col.uB.value.setHex(P3[1]); col.uC.value.setHex(P3[2]);
      const im = ((beat % 32) + 32) % 32; col.uFill.value = im > 30 ? Math.sin(Math.PI * (im - 30) / 2) : 0;
      const cam = stageG.worldToLocal(camera.position.clone());
      // all face the same way: towards the camera, but never further round than a dancer would turn to the crowd
      const yaw = API.yaw = Math.max(-.6, Math.min(.6, Math.atan2(cam.x, cam.z))); QQ.setFromAxisAngle(UP, yaw);
      tanzen(dt, beat, mode);
      // a new make comes in after the old one has left
      const w = wunsch(); if (art < 0 || (w !== art && slots.every(s => s.pres <= 0))) { art = w; API.art = ARTEN[art]; }
      let n = 0;
      for (let i = 0; i < Math.min(NF, Math.max(inseln.length, slots.length)); i++) {
        const q = inseln[i], B = slots[i] ||= { pres: 0, at: null };
        if (q) B.at = q;
        B.pres = Math.max(0, Math.min(1, B.pres + (q && q.sv > 0 && w === art ? dt : -dt) / 1.2));
        if (!(B.pres > 0 && B.at)) continue;
        const { x, y, z, h: H } = B.at, s = H / vorlage.h.cfg.hoehe;
        col.uFig.value[n].compose(P.set(x, y + .02 * s, z), QQ, S.set(s, s, s));
        col.uPres.value[n] = Math.min(B.pres, q ? q.sv : B.pres);
        API.orte[n] = [x, y, z, H]; n++;
      }
      API.figs = API.orte.length = n; inner.visible = outer.visible = n > 0;
      if (n) { col.uN.value = n; inner.geometry = vorlage.core; vorlage.core.instanceCount = n;
        outer.material = mats[art] ||= pieceMat(art); outer.geometry = stuecke(art, n); }
    }
    API.ms = performance.now() - t0;
  });
}
