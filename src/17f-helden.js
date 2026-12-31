// Cypher Vision · 17f-helden (classic script, after 17c-gaeste): a few hand-made heroes dancing in front of the booth.
// Each is one textured GLB (A-pose, no rig). The rig is built here: the 17 bones of media/tanz_skelett.json plus spring bones
// (hair, hems), skin weights from the mesh itself. The captured loops drive them on the beat; legs are solved with two-bone IK
// onto the ankles of the source figure, so feet stay planted whatever the proportions. One draw call per hero plus one for all
// contact shadows. window.HELDEN: {list, ms, foto(name, beat, az, dist, hoehe), set(name, {...})}.
if (window.UMBAU && window.PUBLIKUM && window.GLTFLoader) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), PI = Math.PI, TAU = PI * 2;
  const { clamp, smoothstep: smooth } = THREE.MathUtils;
  const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
  const SJ = [V(0, .95, 0), V(0, 1.08, 0), V(0, 1.24, 0), V(0, 1.46, 0), V(0, 1.52, 0)];
  for (const s of [1, -1]) SJ.push(V(s * .2, 1.41, 0), V(s * .235, 1.13, 0), V(s * .255, .87, .01));
  for (const s of [1, -1]) SJ.push(V(s * .095, .93, 0), V(s * .105, .505, 0), V(s * .11, .085, 0));
  const SWAP = [0, 1, 2, 3, 4, 8, 9, 10, 5, 6, 7, 14, 15, 16, 11, 12, 13];
  const CHILD = [1, 2, 3, 4, -1, 6, 7, -1, 9, 10, -1, 12, 13, -1, 15, 16, -1];
  const SCALE = 2.2;   // scene units per unit of the figure (the crowd stands at 2.12)

  // ---------------------------------------------------------------- who: joints in the normalised mesh (y up, feet at 0, facing +z, x+ = her left)
  // hoehe: height of the normalised mesh · rad: capsule radius per body part · federn: spring bones {bone, a, b, r, w}
  const HELDEN = {};
  // left side only, the right side is mirrored: [shoulder, elbow, wrist, hip, knee, ankle], plus the spine [hips, spine, chest, neck, head]
  const joints = (mitte, l, r) => { const m = p => [-p[0], p[1], p[2]]; r ||= l.map(m);
    return [...mitte, ...l.slice(0, 3), ...r.slice(0, 3), ...l.slice(3), ...r.slice(3)].map(p => V(...p)); };

  HELDEN.juno = { datei: 'media/m3d_held_juno.glb', hoehe: 1.85, hand: { L: .132, ab: .02, d: [.29, -.86, .41], uv: [.2654, .4855], verjuengen: true }, kinn: 1.45, kopf: .9, beine: 1.11, glatt: 14, breit: .05, spur: .135, rumpf: [.19, .15], dick: [.075, .065], schopf: { m: [0, 1.65, -.04], r: .23 },
    rad: { hip: .2, bauch: .17, brust: .19, hals: .07, kopf: .22, oberarm: .085, unterarm: .072, hand: .055, ober: .14, unter: .14, fuss: .09 },
    J: joints([[0, .93, -.02], [0, 1.05, -.02], [0, 1.17, -.03], [0, 1.39, -.03], [0, 1.47, -.02]], [[.19, 1.3, -.03], [.34, 1.1, -.045], [.43, .935, 0], [.1, .9, -.01], [.145, .5, -.005], [.182, .14, -.01]]),
    augen: { x: .047, y: 1.543, rx: .031, ry: .027, z: .03, haut: 0x8c4a38 },
    // the afro sways behind the head
    federn: [{ bone: 4, a: [0, 1.55, -.03], b: [0, 1.76, -.09], k: 140, d: 9, max: .22, w: p => p.y > 1.45 ? .85 * smooth(Math.hypot(p.x, p.y - 1.55, (p.z - .01) * 1.15), .15, .27) : 0 }] };

  HELDEN.moss = { datei: 'media/m3d_held_moss.glb', hoehe: 1.9, mitteZ: .09, hand: { L: .146, ab: -.004, d: [.5, -.86, .12], uv: [.0125, .8884] }, kinn: 1.6, glatt: 14, breit: .03, spur: .14, rumpf: [.2, .15], dick: [.075, .065], schopf: { m: [0, 1.8, 0], r: .15 },
    rad: { hip: .18, bauch: .18, brust: .19, hals: .06, kopf: .17, oberarm: .08, unterarm: .07, hand: .05, ober: .12, unter: .12, fuss: .1 },
    J: joints([[0, .97, 0], [0, 1.09, 0], [0, 1.26, -.01], [0, 1.53, -.02], [0, 1.62, 0]], [[.2, 1.45, -.01], [.33, 1.23, -.01], [.455, .985, .03], [.1, .93, 0], [.135, .53, -.005], [.155, .14, -.01]]),
    augen: { x: .036, y: 1.719, rx: .018, ry: .012, z: .06, haut: 0xc4886c }, matt: true, federn: [] };   // matte: its gloss map makes the trousers shine like silk

  HELDEN.koi = { datei: 'media/m3d_held_koi.glb', hoehe: 1.85, hand: { L: .15, ab: .048, d: [.37, -.89, .26], uv: [.5427, .2285] }, kinn: 1.54, glatt: 14, breit: .04, spur: .13, rumpf: [.19, .15], dick: [.085, .07], schopf: { m: [0, 1.71, -.03], r: .16 },
    rad: { hip: .2, bauch: .19, brust: .2, hals: .06, kopf: .17, oberarm: .11, unterarm: .1, hand: .05, ober: .12, unter: .12, fuss: .1 },   // wide jacket sleeves: fat arm capsules
    J: joints([[0, .95, -.01], [0, 1.07, -.01], [0, 1.22, -.02], [0, 1.45, -.02], [0, 1.54, -.01]], [[.18, 1.38, -.03], [.31, 1.18, -.03], [.445, .955, 0], [.095, .93, -.01], [.11, .52, -.01], [.108, .13, -.02]]),
    augen: { x: .043, y: 1.647, rx: .02, ry: .011, z: .04, haut: 0xc08b71 }, matt: true, federn: [] };

  // ---------------------------------------------------------------- where, per set: in front of the booth, room around each
  const PLAETZE = {   // the spots 17b-publikum keeps free in these sets (KREIS)
  flut: [['koi', 0, .17, 12.9, 0]],   // the sea set: hers alone
  dachgarten: [['juno', 0, .17, 12.9, 0], ['moss', 3.7, .16, 12.6, -.12]],
  trommeln: [['juno', 0, .17, 12.9, 0], ['moss', 3.7, .12, 12.6, -.12]],
  maschinen: [['juno', 0, .14, 12.9, 0], ['moss', 3.7, .14, 12.6, -.12]],
  club: [['juno', 0, .05, 16.6, 0], ['moss', 3.7, .05, 16.4, -.12], ['koi', -3.7, .05, 16.4, .12]],   // PUBLIKUM.heldenplaetze('club'): the dance floor, facing the crowd and the lens
};

  // ---------------------------------------------------------------- own figures from media/figures.json
  // l.heroes: {name: any field of a HELDEN entry, at least datei and hoehe; `spine` (5 points) and `side` (shoulder, elbow, wrist, hip,
  // knee, ankle of the left side) replace the joints}. l.places: {set: [[name, x, y, z, turn]]}, replaces all places above.
  // Returns the sets that had none before (those still need their stage).
  // figures-list:start
  function figurListe(l, HELDEN, PLAETZE) {
    for (const [name, h] of Object.entries(l.heroes || {})) {
      if (!h.datei || !(h.hoehe > 0)) { console.warn('figures.json: hero ' + name + ' needs datei and hoehe'); continue; }
      const k = h.hoehe / 1.76, p = a => a.map(v => v * k);
      const spine = h.spine || [[0, .95, 0], [0, 1.08, 0], [0, 1.24, 0], [0, 1.46, 0], [0, 1.52, 0]].map(p);
      const side = h.side || [[.2, 1.41, 0], [.235, 1.13, 0], [.255, .87, .01], [.095, .93, 0], [.105, .505, 0], [.11, .085, 0]].map(p);
      HELDEN[name] = { hand: 1, kinn: h.hoehe * .83, glatt: 14, breit: .03, spur: .135, rumpf: [.2, .15], dick: [.075, .065], schopf: { m: [0, h.hoehe * .93, 0], r: .15 }, federn: [],
        rad: { hip: .18, bauch: .18, brust: .19, hals: .06, kopf: .17, oberarm: .08, unterarm: .07, hand: .05, ober: .12, unter: .12, fuss: .1 }, ...h, J: joints(spine, side) };
    }
    const neue = [];
    if (l.places) {
      for (const a of Object.values(PLAETZE)) a.length = 0;
      for (const [set, a] of Object.entries(l.places)) { if (!PLAETZE[set]) { PLAETZE[set] = []; neue.push(set); } PLAETZE[set].push(...a); }
    }
    return neue;
  }
  // figures-list:end

  // ---------------------------------------------------------------- the dances
  let mocap = [];
  window.TANZPLAN?.hole().then(d => { if (d) mocap = d.loops; });
  const neu = () => ({ q: Array.from({ length: 17 }, Q), hip: V(0, .95, 0), ank: [V(), V()], knie: [V(), V()] });
  const qb = Q();
  // the source figure at beat b of loop l (null = stand and breathe): local rotations and the hip
  function quelle(out, l, b, mir) {
    if (!l) {   // break and fallback: weight from foot to foot over four beats, breathing over eight
      const s = Math.sin(b * PI / 2), a = Math.sin(b * PI / 4), k = Math.pow(.5 + .5 * Math.cos(b * TAU), 2);
      for (const q of out.q) q.identity();
      out.hip.set(.045 * s, .932 - .012 * k + .006 * a, 0);
      const e = (i, x, y, z) => out.q[i].setFromEuler(new THREE.Euler(x, y, z));
      e(0, 0, .05 * a, -.035 * s); e(1, .02, 0, .03 * s); e(2, .025 * a, .05 * s, .025 * s); e(3, .05 * k, 0, -.03 * s); e(4, .03 * k - .04 * a, .08 * a, -.05 * s);
      e(5, .03 * a, 0, .06 + .02 * a); e(6, -.18, 0, 0); e(8, -.03 * a, 0, -.06 - .02 * a); e(9, -.18, 0, 0);
    } else {
      const n = l.frames, per = l.beats || 8, t = (((b % per) + per) % per) / per * n, i = Math.floor(t) % n, j = (i + 1) % n, k = t - Math.floor(t);
      for (let o = 0; o < 17; o++) { const s = mir ? SWAP[o] : o; out.q[o].fromArray(l.quat, (i * 17 + s) * 4).slerp(qb.fromArray(l.quat, (j * 17 + s) * 4), k);
        if (mir) { out.q[o].y *= -1; out.q[o].z *= -1; } }
      const a = l.hip[i], c = l.hip[j]; out.hip.set((a[0] + (c[0] - a[0]) * k) * (mir ? -1 : 1), a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k);
    }
    // where the source's knees and ankles are
    const w0 = out.q[0];
    for (const [i, t, s] of [[0, 11, 12], [1, 14, 15]]) {
      const hp = V().copy(SJ[t]).sub(SJ[0]).applyQuaternion(w0).add(out.hip), wt = Q().multiplyQuaternions(w0, out.q[t]);
      out.knie[i].copy(SJ[s]).sub(SJ[t]).applyQuaternion(wt).add(hp);
      out.ank[i].copy(SJ[s + 1]).sub(SJ[s]).applyQuaternion(wt.multiply(out.q[s])).add(out.knie[i]);
    }
    return out;
  }
  const mische = (a, b, k) => { for (let i = 0; i < 17; i++) a.q[i].slerp(b.q[i], k); a.hip.lerp(b.hip, k); for (const i of [0, 1]) { a.ank[i].lerp(b.ank[i], k); a.knie[i].lerp(b.knie[i], k); } };

  // ---------------------------------------------------------------- rig: skin weights from the mesh
  function segDist(p, a, b) { const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz || 1), 0, 1);
    return Math.hypot(p.x - a.x - abx * t, p.y - a.y - aby * t, p.z - a.z - abz * t); }
  function haut(geo, cfg, J, roh0p) {
    const pos = geo.attributes.position, n = pos.count, nb = 17 + cfg.federn.length;
    // weld by position: the texture seams must not tear the weight graph apart
    const map = new Map(), id = new Int32Array(n), pts = [];
    for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) * 2e3) + ',' + Math.round(pos.getY(i) * 2e3) + ',' + Math.round(pos.getZ(i) * 2e3);
      let v = map.get(k); if (v === undefined) { v = pts.length; map.set(k, v); pts.push(V().fromBufferAttribute(pos, i)); } id[i] = v; }
    const m = pts.length, roh0 = []; for (let i = 0; i < n; i++) roh0[id[i]] ||= V().fromBufferAttribute(roh0p, i);
    const nach = Array.from({ length: m }, () => new Set()), ix = geo.index ? geo.index.array : [...Array(n).keys()];
    for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) { const a = id[ix[i + k]], b = id[ix[i + (k + 1) % 3]]; if (a !== b) { nach[a].add(b); nach[b].add(a); } }
    const R = cfg.rad, rad = [R.hip, R.bauch, R.brust, R.hals, R.kopf, R.oberarm, R.unterarm, R.hand, R.oberarm, R.unterarm, R.hand, R.ober, R.unter, R.fuss, R.ober, R.unter, R.fuss];
    const ende = b => CHILD[b] >= 0 ? J[CHILD[b]] : b === 4 ? V(J[4].x, cfg.hoehe - rad[4] * .6, J[4].z) : b === 7 || b === 10 ? V().subVectors(J[b], J[b - 1]).multiplyScalar(.6).add(J[b]) : V(J[b].x, .03, J[b].z + .14);
    const enden = J.map((_, b) => ende(b));
    let W = new Float32Array(m * 17);
    const fest = new Int8Array(m).fill(-1);   // head and hands and feet are rigid, whatever the smoothing says
    for (let v = 0; v < m; v++) { const p = pts[v]; let best = 0, least = 1e9;
      for (let b = 0; b < 17; b++) {
        if (b >= 11 && (p.y > J[11].y + .03 || (b < 14 ? p.x < -.012 : p.x > .012))) continue;   // legs: own side, below the hips
        if (b >= 5 && b <= 10 && (b < 8 ? p.x < J[0].x + .04 : p.x > J[0].x - .04)) continue;
        const d = segDist(p, J[b], enden[b]) / rad[b]; if (d < least) { least = d; best = b; } }
      if (p.y > cfg.kinn) best = 4;
      if (p.y < J[13].y - .035) { best = p.x > 0 ? 13 : 16; fest[v] = best; }
      W[v * 17 + best] = 1;
      if (p.y > cfg.kinn + .04) fest[v] = 4; }
    let X = new Float32Array(W.length);
    for (let it = 0; it < cfg.glatt; it++) {
      for (let v = 0; v < m; v++) { const o = v * 17; if (fest[v] >= 0 || !nach[v].size) { for (let b = 0; b < 17; b++) X[o + b] = W[o + b]; continue; }
        const k = .6 / nach[v].size; for (let b = 0; b < 17; b++) X[o + b] = W[o + b] * .4; for (const u of nach[v]) for (let b = 0; b < 17; b++) X[o + b] += W[u * 17 + b] * k; }
      [W, X] = [X, W]; }
    const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), w = new Float32Array(nb);
    for (let i = 0; i < n; i++) { const v = id[i], p = pts[v]; w.fill(0); for (let b = 0; b < 17; b++) w[b] = W[v * 17 + b];
      cfg.federn.forEach((f, k) => { const s = f.w(roh0[v]); if (s > 0) { for (let b = 0; b < 17 + k; b++) w[b] *= 1 - s; w[17 + k] = s; } });
      let sum = 0; const top = [0, 0, 0, 0].map(() => { let j = 0; for (let b = 1; b < nb; b++) if (w[b] > w[j]) j = b; const x = w[j]; w[j] = -1; sum += Math.max(0, x); return [j, Math.max(0, x)]; });
      top.forEach(([j, x], k) => { SI[i * 4 + k] = j; SW[i * 4 + k] = x / (sum || 1); }); }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  }

  // ---------------------------------------------------------------- grown-up proportions: longer legs (cfg.beine), smaller head (cfg.kopf)
  // done on mesh and joints alike; the config stays in the coordinates of the raw model, returns are in the new ones
  function form(cfg) {
    const ya = cfg.J[13].y, yh = cfg.J[11].y, kl = cfg.beine || 1, ks = cfg.kopf || 1, hals = cfg.J[3].y;
    const bein = y => y < ya ? y : y < yh ? ya + (y - ya) * kl : y + (yh - ya) * (kl - 1);
    return p => { const k = 1 + (ks - 1) * smooth(p.y, hals - .02, hals + .08), y = p.y; p.x *= k; p.z = cfg.J[3].z + (p.z - cfg.J[3].z) * k; p.y = bein(y > hals ? hals + (y - hals) * k : y); return p; };
  }
  // the image model draws hands as thick paws with fingers stuck together. Each figure that has `hand` gets them replaced by built ones with true
  // proportions (length L to the face, width .46 L, thickness .25 L, a slim wrist, five slightly bent fingers), appended to the same mesh.
  // hand: { L, ab: wrist crease along d from the wrist joint, d: finger direction of the left hand, uv: a skin texel, verjuengen: taper a bare forearm }
  function haende(geo, cfg) {
    const H = cfg.hand; if (!H) return;
    const pos = geo.attributes.position, p = V(), L = H.L, B = .46 * L, rw = .31 * B * 2, teile = [];   // wrist width .62 B
    for (const side of [1, -1]) {
      const W = cfg.J[side > 0 ? 7 : 10], d = V(H.d[0] * side, H.d[1], H.d[2]).normalize();
      const s = V(0, 0, 1).addScaledVector(d, -d.z).normalize();                       // across the palm, the thumb side looks forward
      const n = V().crossVectors(d, s); if (n.dot(V(-side, 0, -.35)) < 0) n.negate();   // out of the palm, towards the body
      const O = W.clone().addScaledVector(d, H.ab);
      // fold the old hand into a stump inside the wrist (the surface stays closed, no hole at the cuff)
      let r0 = 0; const rel = V(), radial = V();
      for (let i = 0; i < pos.count; i++) { rel.fromBufferAttribute(pos, i).sub(O); const t = rel.dot(d), r = radial.copy(rel).addScaledVector(d, -t).length();
        if (side * (O.x + rel.x) > .3 && Math.abs(t) < .008 && r < .09) r0 = Math.max(r0, r); }
      for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); rel.subVectors(p, O); const t = rel.dot(d); radial.copy(rel).addScaledVector(d, -t); const r = radial.length();
        if (side * p.x < .3 || t > .3) continue;
        if (t > 0 && r < Math.min(.14, .065 + .9 * t)) { radial.setLength(Math.min(r, rw * .46)); p.copy(O).add(radial).addScaledVector(d, Math.min(.012, t * .2)); pos.setXYZ(i, p.x, p.y, p.z); }
        else if (H.verjuengen && t <= 0 && t > -.13 && r < .1 && r0 > rw * .5) { radial.multiplyScalar(1 + (rw * .52 / r0 - 1) * smooth(t, -.13, 0)); p.copy(O).add(radial).addScaledVector(d, t); pos.setXYZ(i, p.x, p.y, p.z); } }
      // lofted tubes with elliptic cross sections: [centre, half width, half thickness, across axis]
      const schlauch = (ringe, eck = 1) => { const N = 9, v = [], uv = [], ix = [];
        ringe.forEach(([c, a, b, q], k) => { const vor = ringe[Math.min(k + 1, ringe.length - 1)][0], zur = ringe[Math.max(k - 1, 0)][0], t = V().subVectors(vor, zur).normalize(), x = q.clone().addScaledVector(t, -q.dot(t)).normalize(), y = V().crossVectors(t, x);
          for (let i = 0; i < N; i++) { const w = i / N * TAU, cs = Math.cos(w), sn = Math.sin(w), e = c.clone().addScaledVector(x, Math.sign(cs) * Math.abs(cs) ** eck * a).addScaledVector(y, Math.sign(sn) * Math.abs(sn) ** eck * b);
            v.push(e.x, e.y, e.z); uv.push(H.uv[0] + .0018 * cs, H.uv[1] + .0018 * (k / ringe.length - .5) + .0006 * sn); } });
        for (let k = 0; k + 1 < ringe.length; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N, c = a + N, e = b + N; ix.push(a, b, c, b, e, c); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); teile.push({ g, bone: side > 0 ? 7 : 10 }); };
      const at = (t, q = 0, m = 0) => O.clone().addScaledVector(d, t * L).addScaledVector(s, q * B).addScaledVector(n, m * L);
      // wrist and palm in one piece
      schlauch([[at(-.2), rw * .5, L * .11, s], [at(-.06), rw * .5, L * .105, s], [at(.04), rw * .5, L * .11, s], [at(.16), B * .43, L * .125, s], [at(.32), B * .5, L * .115, s], [at(.5), B * .49, L * .085, s], [at(.56, 0, .006), B * .44, L * .045, s], [at(.57, 0, .008), 1e-4, 1e-4, s]], .75);
      // fingers: from inside the palm, three joints, each bending a little more towards the palm
      const finger = (start, dir, len, r, krumm, quer) => { const ringe = [], c = start.clone(), t = dir.clone().normalize(), achse = V().crossVectors(t, n).normalize(), stufen = [[0, 1], [.2, 1.03], [.38, .93], [.55, .98], [.72, .86], [.88, .86], [.96, .66], [1, .08]];
        let u = 0, w = 0; for (const [a, k] of stufen) { c.addScaledVector(t, (a - u) * len); u = a; const soll = a < .15 ? 0 : a < .5 ? krumm * .6 : a < .8 ? krumm * 1.3 : krumm * 1.8; t.applyQuaternion(Q().setFromAxisAngle(achse, soll - w)); w = soll;
          ringe.push([c.clone(), r * k, r * k * .94, quer]); }
        schlauch(ringe); };
      [[.37, .44, .20], [.125, .48, .23], [-.12, .455, .27], [-.355, .36, .32]].forEach(([q, l, k], i) =>   // index, middle, ring, little
        finger(at(.47, q), d.clone().addScaledVector(s, q * .11), l * L * 1.02, B * (i === 3 ? .105 : .12), k, s));
      finger(at(.12, .34, .03), d.clone().addScaledVector(s, .66).addScaledVector(n, .22), L * .4, B * .15, .2, s);   // thumb
    }
    // append to the figure's own mesh (no extra draw call); skin weights are found later like for the rest
    const alt = pos.count, n0 = alt + teile.reduce((a, t) => a + t.g.attributes.position.count, 0), index = geo.index ? Array.from(geo.index.array) : Array.from({ length: alt }, (_, i) => i);
    for (const name of Object.keys(geo.attributes)) { const a = geo.attributes[name], k = a.itemSize, out = new Float32Array(n0 * k);
      for (let i = 0; i < alt; i++) for (let c = 0; c < k; c++) out[i * k + c] = a.getComponent(i, c);
      let i = alt; for (const { g } of teile) { const q = g.attributes[name]; for (let v = 0; v < g.attributes.position.count; v++, i++) if (q) for (let c = 0; c < k; c++) out[i * k + c] = q.getComponent(v, c); }
      geo.setAttribute(name, new THREE.BufferAttribute(out, k)); }
    let o = alt; for (const { g } of teile) { for (const i of g.index.array) index.push(o + i); o += g.attributes.position.count; g.dispose(); }
    geo.setIndex(index);
  }
  function reifer(geo, cfg, J) {
    haende(geo, cfg);
    const f = form(cfg), pos = geo.attributes.position, p = V();
    for (let i = 0; i < pos.count; i++) { f(p.fromBufferAttribute(pos, i)); pos.setXYZ(i, p.x, p.y, p.z); }
    J.forEach(f);
  }
  // the config with every height and point moved the same way
  function gereift(cfg) {
    const f = form(cfg), y = v => f(V(0, v, 0)).y, pt = a => f(V(...a)).toArray(), A = cfg.augen, au = A && f(V(A.x, A.y, A.z));
    return { ...cfg, kinn: y(cfg.kinn), hoehe: y(cfg.hoehe), schopf: { m: pt(cfg.schopf.m), r: cfg.schopf.r * (cfg.kopf || 1) }, augen: A && { ...A, x: au.x, y: au.y, z: au.z, rx: A.rx * (cfg.kopf || 1), ry: A.ry * (cfg.kopf || 1) },
      federn: cfg.federn.map(d => ({ ...d, a: pt(d.a), b: pt(d.b) })) };
  }

  // ---------------------------------------------------------------- one hero
  const licht = { uRim: { value: new THREE.Color(0xffa860) }, uEmi: { value: .25 } };
  function material(src, cfg, lid) {
    const m = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, roughness: src.roughnessMap ? 1 : .85, metalness: 0, emissive: 0xffffff, emissiveMap: src.map });
    if (m.map) m.map.anisotropy = 8;
    if (cfg.matt) { m.normalMap = m.roughnessMap = null; m.roughness = .95; }   // its relief and gloss maps glint where thin layers cross
    const A = cfg.augen || { x: 0, y: -9, z: 0, rx: 1, ry: 1, haut: 0 };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, licht, { uLid: lid, uAuge: { value: new THREE.Vector4(A.x, A.y, A.rx, A.ry) }, uAugeZ: { value: A.z }, uHaut: { value: new THREE.Color(A.haut) } });
      sh.vertexShader = 'attribute float brille; varying float vBrille; varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vBrille = brille;');
      sh.fragmentShader = 'uniform vec3 uRim, uHaut; uniform float uEmi, uLid, uAugeZ; uniform vec4 uAuge; varying vec3 vRest; varying float vBrille;\n' + sh.fragmentShader
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if (vBrille > 1.5) { diffuseColor.rgb = vBrille > 2.5 ? vec3(.035, .018, .01) : vec3(.62, .57, .52); totalEmissiveRadiance = diffuseColor.rgb; }
          // blinking: the lid comes down over the painted eye, with a lash line at its edge
          { vec2 e = vec2((abs(vRest.x) - uAuge.x) / uAuge.z, (vRest.y - uAuge.y) / uAuge.w);
            float r = length(e);
            if (uLid > .02 && r < 1. && vRest.z > uAugeZ) { float kante = 1. - 2. * uLid;
              float zu = smoothstep(kante - .15, kante + .15, e.y) * (1. - smoothstep(.75, 1., r));
              vec3 lid = mix(uHaut, uHaut * .25, smoothstep(.3, 0., e.y - kante));
              diffuseColor.rgb = mix(diffuseColor.rgb, lid, zu); totalEmissiveRadiance = mix(totalEmissiveRadiance, lid, zu); } }
          if (vBrille > .5 && vBrille < 1.5) { diffuseColor.rgb = vec3(.045, .032, .022); totalEmissiveRadiance = diffuseColor.rgb; }
          totalEmissiveRadiance *= uEmi;`)
        .replace('#include <opaque_fragment>', 'outgoingLight += uRim * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 4.) * .35;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'held';
    return m;
  }
  // round glasses as thin rings on the head bone, appended to the figure's own mesh (no extra draw call). The image model's thin
  // frames melt in the 3D generator, so they are built here. b: { x, y, r, d } in the normalised mesh, z is read off the face
  function brille(geo, b) {
    const pos = geo.attributes.position, p = V(); let z = -1e9;
    for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); if (Math.abs(Math.abs(p.x) - b.x) < .02 && Math.abs(p.y - b.y) < .025) z = Math.max(z, p.z); }
    const haut0 = z; z += b.d ?? .008;
    const d = .0028, teile = [-1, 1].map(s => new THREE.TorusGeometry(b.r, d, 5, 24).translate(s * b.x, b.y, z)), art = [1, 1];
    for (const s of [-1, 1]) { teile.push(new THREE.CircleGeometry(1, 14).scale(.0125, .0075, 1).translate(s * b.x, b.y, haut0 + .0025)); teile.push(new THREE.CircleGeometry(.0058, 10).translate(s * b.x * .97, b.y, haut0 + .0033)); art.push(2, 3); }
    teile.push(new THREE.CylinderGeometry(d, d, 2 * (b.x - b.r), 5).rotateZ(PI / 2).translate(0, b.y + b.r * .25, z));
    for (const s of [-1, 1]) teile.push(new THREE.CylinderGeometry(d, d, .1, 5).rotateX(PI / 2).translate(s * (b.x + b.r), b.y, z - .05));
    const dazu = teile.reduce((n, t) => n + t.attributes.position.count, 0), alt = pos.count, n = alt + dazu;
    for (const [name, a] of Object.entries(geo.attributes)) {
      const k = a.itemSize, out = new (name === 'skinIndex' ? Uint16Array : Float32Array)(n * k);
      for (let i = 0; i < alt; i++) for (let c = 0; c < k; c++) out[i * k + c] = a.getComponent(i, c);
      let i = alt; for (const t of teile) for (let v = 0; v < t.attributes.position.count; v++, i++) {
        if (name === 'skinIndex') out[i * k] = 4; else if (name === 'skinWeight') out[i * k] = 1;
        else if (t.attributes[name]) for (let c = 0; c < k; c++) out[i * k + c] = t.attributes[name].getComponent(v, c);
      }
      geo.setAttribute(name, new THREE.BufferAttribute(out, k));
    }
    const index = geo.index ? Array.from(geo.index.array) : Array.from({ length: alt }, (_, i) => i);
    let o = alt; for (const t of teile) { for (const i of t.index.array) index.push(o + i); o += t.userData.n = t.attributes.position.count; t.dispose(); }
    geo.setIndex(index);
    const marke = new Float32Array(n); let m = alt; teile.forEach((t, i) => { const c = t.userData.n; marke.fill(art[i] ?? 1, m, m + c); m += c; }); geo.setAttribute('brille', new THREE.BufferAttribute(marke, 1));
  }
  function bauen(name, gltf) {
    const roh = HELDEN[name], cfg = gereift(roh); let quell = null; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.isMesh && !quell) quell = o; });
    const geo = quell.geometry.clone(); geo.applyMatrix4(quell.matrixWorld);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    // stand it up, turn it to +z, feet on the floor, centred, at its own height
    geo.applyQuaternion(Q().setFromEuler(new THREE.Euler(...(cfg.dreh || [0, 0, 0]), 'YXZ'))); geo.computeBoundingBox();
    const bb = geo.boundingBox, s = roh.hoehe / (bb.max.y - bb.min.y);
    geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(s, s, s);
    if (cfg.mitteZ) geo.translate(0, 0, cfg.mitteZ);
    const J = roh.J.map(v => v.clone());
    const roh0 = geo.attributes.position.clone();
    reifer(geo, roh, J);
    haut(geo, cfg, J, roh0);
    if (cfg.brille) brille(geo, cfg.brille);
    const lid = { value: 0 }, mesh = new THREE.SkinnedMesh(geo, material(quell.material, cfg, lid));
    const bones = [], inv = [], rest = [...J, ...cfg.federn.map(f => V(...f.a))];
    for (const p of rest) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrix.makeTranslation(p.x, p.y, p.z); mesh.add(b); bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); }
    mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    mesh.boundingSphere = new THREE.Sphere(V(0, 1, 0), 1.7); mesh.scale.setScalar(SCALE); mesh.userData.frei = true; mesh.name = 'held-' + name;
    // align: turns a rest bone of this figure onto the source's rest bone
    const align = J.map(Q), down = i => V().subVectors(SJ[CHILD[i]], SJ[i]).normalize(), eigen = i => V().subVectors(J[CHILD[i]], J[i]).normalize();
    for (const i of [5, 6, 8, 9, 11, 12, 14, 15]) align[i].setFromUnitVectors(eigen(i), down(i));
    align[7].copy(align[6]); align[10].copy(align[9]);
    const L1 = J[11].distanceTo(J[12]), L2 = J[12].distanceTo(J[13]), sohle = J[13].y, mass = (J[11].y - sohle) / (.93 - .085), breit = cfg.breit;
    const federn = cfg.federn.map(f => ({ ...f, rest: V(...f.b).sub(V(...f.a)), ruhe: V(...f.a).sub(J[f.bone]), tip: null, v: V() }));
    return { name, cfg, mesh, bones, J, align, L1, L2, sohle, mass, breit, lid, federn,
      Qw: rest.map(Q), P: rest.map(() => V()), a: neu(), b: neu(), von: null, zu: null, mir: false, mirVon: false, ab: -1e9, dauer: 2,
      blick: { y: 0, x: 0, ziel: 0, bis: 0 }, blink: 2, seed: name.length * 7.13 % 1 };
  }

  const t1 = V(), t2 = V(), t3 = V(), t4 = V(), q1 = Q(), q2 = Q();
  // two-bone reach: root R, target T, lengths, the bend goes towards pole; returns the middle joint in `mid`, T is clamped to the reach
  function ik(R, T, l1, l2, pole, mid) {
    const d = t1.subVectors(T, R), l = clamp(d.length(), Math.abs(l1 - l2) + .01, (l1 + l2) * .9985); d.normalize(); T.copy(R).addScaledVector(d, l);
    const cos = clamp((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), p = t2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    mid.copy(R).addScaledVector(d, l1 * cos).addScaledVector(p, l1 * Math.sqrt(1 - cos * cos));
  }
  // turn bone b (and nothing else) so that the point `was` moves towards `soll`, seen from the bone's joint
  const richte = (h, b, was, soll) => { q1.setFromUnitVectors(t3.subVectors(was, h.P[b]).normalize(), t4.subVectors(soll, h.P[b]).normalize()); h.Qw[b].premultiply(q1); };
  const lage = (h, b) => { const p = PARENT[b]; h.P[b].subVectors(h.J[b], h.J[p]).applyQuaternion(h.Qw[p]).add(h.P[p]); };

  function posen(h, s, dt, blickZiel) {
    const { P, Qw, J, cfg } = h;
    // world rotations of the source, then this figure's rest pose turned onto it
    for (let b = 0; b < 17; b++) { if (b) Qw[b].multiplyQuaternions(Qw[PARENT[b]], s.q[b]); else Qw[0].copy(s.q[0]); }
    for (let b = 0; b < 17; b++) Qw[b].multiply(h.align[b]);
    P[0].set(s.hip.x * h.mass, h.sohle + (s.hip.y - .085) * h.mass, s.hip.z * h.mass);
    for (let b = 1; b < 17; b++) lage(h, b);
    // legs: onto the source's ankles
    for (const [i, t, sign] of [[0, 11, 1], [1, 14, -1]]) {
      const k = t + 1, f = t + 2, soll = V(s.ank[i].x * h.mass + sign * h.breit, h.sohle + Math.max(0, s.ank[i].y - .085) * h.mass, s.ank[i].z * h.mass);
      if (sign * soll.x < cfg.spur) soll.x = sign * cfg.spur;   // wide trousers: the legs never run through each other
      const pole = V(0, 0, 1).applyQuaternion(s.q[0]), bend = V().copy(s.knie[i]).sub(t1.copy(s.ank[i]).add(t2.copy(SJ[t]).sub(SJ[0]).applyQuaternion(s.q[0]).add(s.hip)).multiplyScalar(.5));
      pole.multiplyScalar(.03).add(bend);
      const knee = V(); ik(P[t], soll, h.L1, h.L2, pole, knee);
      richte(h, t, P[k], knee); P[k].copy(knee); P[f].subVectors(J[f], J[k]).applyQuaternion(Qw[k]).add(P[k]); richte(h, k, P[f], soll); P[f].copy(soll);
    }
    // arms: keep hands and elbows outside the body and the head
    const chest = q2.copy(Qw[2]), cinv = Q().copy(chest).invert();
    const raus = (p, plus) => {
      const l = V().subVectors(p, P[2]).applyQuaternion(cinv);
      if (l.y < .26 && l.y > -.55) { const rx = cfg.rumpf[0] + plus, rz = cfg.rumpf[1] + plus, k = Math.hypot(l.x / rx, l.z / rz); if (k < 1) { const side = l.x >= 0 ? 1 : -1; l.x = side * rx * Math.sqrt(Math.max(0, 1 - (l.z / rz) ** 2)); p.copy(l.applyQuaternion(chest)).add(P[2]); } }
      const c = V(...cfg.schopf.m).sub(J[4]).applyQuaternion(Qw[4]).add(P[4]), r = cfg.schopf.r + plus, d = p.distanceTo(c); if (d < r && d > 1e-4) p.sub(c).multiplyScalar(r / d).add(c);
    };
    for (const [u, sign] of [[5, 1], [8, -1]]) {
      const e = u + 1, w = u + 2, ellbogen = P[e].clone(); raus(ellbogen, cfg.dick[0]);
      if (ellbogen.distanceToSquared(P[e]) > 1e-7) { richte(h, u, P[e], ellbogen); lage(h, e); Qw[e].premultiply(q1); Qw[w].premultiply(q1); lage(h, w); }
      const hand = P[w].clone(); raus(hand, cfg.dick[1]);
      if (hand.distanceToSquared(P[w]) > 1e-7) { richte(h, e, P[w], hand); Qw[w].premultiply(q1); lage(h, w); }
    }
    // head and neck look at the target
    if (blickZiel) {
      const vorn = t1.set(0, 0, 1).applyQuaternion(Qw[4]), d = t2.subVectors(blickZiel, P[4]).normalize();
      let gier = Math.atan2(d.x, d.z) - Math.atan2(vorn.x, vorn.z); gier = Math.atan2(Math.sin(gier), Math.cos(gier));
      const nick = Math.asin(clamp(d.y, -1, 1)) - Math.asin(clamp(vorn.y, -1, 1));
      const K = 1 - Math.exp(-dt * 3.5), weg = Math.abs(gier) > 2.1;
      h.blick.y += ((weg ? 0 : clamp(gier, -.85, .85)) - h.blick.y) * K; h.blick.x += ((weg ? 0 : clamp(nick, -.3, .35)) - h.blick.x) * K;
    }
    for (const [b, k] of [[3, .4], [4, .6]]) Qw[b].premultiply(q1.setFromEuler(new THREE.Euler(0, h.blick.y * k, 0))).premultiply(q1.setFromAxisAngle(t1.set(1, 0, 0).applyQuaternion(Qw[b]), -h.blick.x * k));
    lage(h, 4);
  }
  function schwingen(h, dt) {
    const mw = h.mesh.matrixWorld;
    h.federn.forEach((f, k) => {
      const b = 17 + k, root = h.P[b].copy(f.ruhe).applyQuaternion(h.Qw[f.bone]).add(h.P[f.bone]);
      h.Qw[b].copy(h.Qw[f.bone]);
      const soll = V().copy(f.rest).applyQuaternion(h.Qw[b]).add(root), ws = soll.clone().applyMatrix4(mw), wr = root.clone().applyMatrix4(mw);
      if (!f.tip || f.tip.distanceTo(ws) > 2) { f.tip = ws.clone(); f.v.set(0, 0, 0); }
      const n = Math.max(1, Math.ceil(dt / .016)), step = Math.min(dt, .1) / n;
      for (let i = 0; i < n; i++) { f.v.addScaledVector(t1.subVectors(ws, f.tip), f.k * step).multiplyScalar(Math.exp(-f.d * step)); f.tip.addScaledVector(f.v, step); }
      const ist = f.tip.clone().applyMatrix4(h.inv).sub(root), will = soll.sub(root);
      q1.setFromUnitVectors(will.normalize(), ist.normalize()); const ang = 2 * Math.acos(clamp(Math.abs(q1.w), 0, 1)); if (ang > f.max) q1.slerp(q2.identity(), 1 - f.max / ang);
      h.Qw[b].premultiply(q1);
    });
  }
  const M = new THREE.Matrix4(), EINS = V(1, 1, 1);
  const setzen = h => { h.bones.forEach((b, i) => { b.matrix.compose(h.P[i], h.Qw[i], EINS); b.matrixWorldNeedsUpdate = true; }); };

  // ---------------------------------------------------------------- which dance
  const stil = () => String(window.STREAM?.st?.kapitel?.stil || '').toLowerCase(), halb = s => /drum ?(&|and|n|'n') ?bass|dnb|jungle/.test(s);
  const passt = (l, s) => { const n = String(l.stil).toLowerCase();
    if (/psy/.test(n)) return /psy|goa|trance/.test(s); if (/amapiano/.test(n)) return /amapiano|afro/.test(s); if (halb(s)) return true;
    return /house|tribal/.test(s) && !/techno/.test(s) ? !/techno/.test(n) : /techno|trance/.test(s) ? /shuffle|t-step|techno|footwork|popping|hip hop/.test(n) : true; };
  function waehle(mode, phrase, beat) {
    if (mode === 'break') return null;
    const plan = mocap.find(l => l.name === window.TANZPLAN?.name(beat)); if (plan) return plan;   // the crowd dances the same step (17b)
    const s = stil(); // (px_22, px_10, psy_1 barely touch the floor, measured in tag/mocap/messung.json)
    const gut = mocap.filter(l => !/^(px_22|px_10|psy_1)$/.test(l.name));
    let fit = gut.filter(l => l.geeignet?.includes(mode) && passt(l, s));
    if (fit.length < 2) fit = gut.filter(l => l.geeignet?.includes(mode === 'aufbau' ? 'aufbau' : 'lauf'));
    if (!fit.length) return null;
    const n = phrase * 5;   // the heroes of a set dance the same loop on the same beat
    return fit[((n % fit.length) + fit.length) % fit.length];
  }

  // ---------------------------------------------------------------- on stage
  const stufen = [];
  const schattenMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(0., 0., 0., .5 * (1. - smoothstep(.1, 1., d))); }' });
  const scheibe = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
  let drop = -1e9; STREAM.on('drop', () => { drop = STREAM.beat(); });
  const API = window.HELDEN = { list: [], ms: 0, cfg: HELDEN, stufen, fertig: false };
  API.rig = { haut, reifer, gereift, ik };   // 17g-dj builds the figure behind the desk with the same rig
  const loader = new GLTFLoader(), geladen = {};
  const laden = name => geladen[name] ||= loader.loadAsync(HELDEN[name].datei);
  // rig and dances for other bodies (16e-koerper)
  API.kit = { bauen, laden, quelle, mische, neu, posen, get mocap() { return mocap; } };

  function tanzen(st, dt, beat, mode) {
    const s = stil(), rate = halb(s) || (window.STREAM?.bpm || 0) >= 148 ? .5 : 1, phrase = Math.floor(beat / 32), seit = beat - drop;
    st.group.updateWorldMatrix(true, false);
    const cam = st.group.worldToLocal(t3.copy(camera.position)).clone(), pult = V(0, 3.2, 1);
    const plan = window.TANZPLAN.stand(beat), zeit = l => l ? window.TANZPLAN.zeit(l.name, beat, rate, plan) : beat;
    st.helden.forEach((h, i) => {
            const l = waehle(mode, phrase, beat), mir = false;   // the steps are symmetrical, all heroes in unison
      if (l !== h.zu || mir !== h.mir) { const wechsel = l && h.zu && l.name === plan.name && h.zu.name === plan.vor;   // the plan moves on: on the phrase, four beats
        h.von = h.zu; h.mirVon = h.mir; h.zu = l; h.mir = mir; h.ab = wechsel ? window.TANZPLAN.seit(beat) : beat; h.dauer = wechsel ? window.TANZPLAN.BLENDE : mode === 'drop' ? 1 : 2; }
      const k = smooth((beat - h.ab) / h.dauer, 0, 1);
      quelle(h.a, h.zu, zeit(h.zu), h.mir);
      if (k < 1) { quelle(h.b, h.von, zeit(h.von), h.mirVon); mische(h.b, h.a, k); }
      const src = k < 1 ? h.b : h.a;
      h.mesh.updateWorldMatrix(false, false);   // the group is current
      h.inv.copy(h.mesh.matrixWorld).invert();
      // where to look: booth, the neighbour, the camera: a new choice every 8 to 16 beats
      if (beat > h.blick.bis || beat < h.blick.bis - 40) { h.blick.bis = beat + 8 + 8 * Math.random(); const r = Math.random(); h.blick.ziel = r < .5 ? 'kamera' : r < .75 || st.helden.length < 2 ? 'pult' : 'nachbar'; }
      const z = h.blick.ziel === 'kamera' ? cam.clone() : h.blick.ziel === 'pult' ? pult.clone() : st.helden[(i + 1) % st.helden.length].kopf.clone();
      z.sub(h.mesh.position).applyQuaternion(q2.copy(h.mesh.quaternion).invert()).divideScalar(h.mesh.scale.x);
      posen(h, src, dt, z);
      h.kopf.copy(h.P[4]).multiplyScalar(h.mesh.scale.x).applyQuaternion(h.mesh.quaternion).add(h.mesh.position);
      schwingen(h, dt); setzen(h);
      // blink every few seconds, 140 ms
      h.blink -= dt; if (h.blink < -.14) h.blink = 1.5 + Math.random() * 3.5; h.lid.value = h.blink < 0 ? Math.sin(PI * -h.blink / .14) : 0;
      // contact shadows: one under the body, one under each foot (fading as it lifts)
      const at = (n, p, gx, gz) => { t1.copy(p).multiplyScalar(h.mesh.scale.x).applyQuaternion(h.mesh.quaternion).add(h.mesh.position); t1.y = h.mesh.position.y + .03 + n * .001;
        st.schatten.setMatrixAt(i * 3 + n, M.compose(t1, h.mesh.quaternion, t2.set(gx * h.mesh.scale.x, 1, gz * h.mesh.scale.x))); };
      at(0, h.P[0], 1.1, .9);
      for (const [n, f] of [[1, 13], [2, 16]]) { const hoch = clamp((h.P[f].y - h.sohle) / .2, 0, 1); at(n, t4.copy(h.P[f]).add(V(0, 0, .05)), .36 * (1 - hoch * .6), .5 * (1 - hoch * .6)); }
    });
    st.schatten.instanceMatrix.needsUpdate = true;
  }

  // the sky's light: at night the figures keep a little of their own colour and a warm rim
  const himmel = () => { const H = window.HIMMEL, d = smooth(H?.alt ?? -10, -5, 16); licht.uEmi.value = .34 - .22 * d; licht.uRim.value.set(0xff9444).lerp(q1c.set(0xffe2bc), d).multiplyScalar(.6 - .35 * d); };
  const q1c = new THREE.Color();

  let bereit = false;   // nobody is loaded before media/figures.json has been looked for
  const buehne = set => {
    const plaetze = PLAETZE[set], S = UMBAU.sets[set]; if (!S) return;
    const st = { set, group: new THREE.Group(), helden: [], plaetze, schatten: null };
    st.group.name = 'helden-' + set; stufen.push(st);
    const update = S.update; let asked = false;
    S.update = (t, dt, k, stufe) => { update?.call(S, t, dt, k, stufe);   // the sea set keeps its parts on itself
      const wer = plaetze.filter(p => HELDEN[p[0]]);
      if (!bereit || !wer.length) return;
      if (!asked) { asked = true; S.g.add(st.group);
        Promise.all(wer.map(([name, x, y, z, ry]) => laden(name).then(g => { const h = bauen(name, g); h.mesh.position.set(x, y, z); h.mesh.rotation.y = ry; h.inv = new THREE.Matrix4(); h.kopf = V(x, y + 3.4, z); st.group.add(h.mesh); return h; })))
          .then(list => { st.helden = list; st.schatten = new THREE.InstancedMesh(scheibe, schattenMat, list.length * 3); st.schatten.frustumCulled = false; st.schatten.userData.frei = true; st.schatten.renderOrder = 1; st.group.add(st.schatten); API.list = list; API.fertig = true; })
          .catch(e => console.warn('helden', e.message || e));
      }
      if (!st.helden.length || API.halt) return;
      const t0 = performance.now(), art = STREAM.art || 'lauf', beat = STREAM.beat();
      st.group.visible = k > .5;
      if (st.group.visible) API.list = st.helden;   // the camera's `held` ride follows the heroes of the set on screen
      himmel();
      tanzen(st, Math.min(dt, .1), beat, art === 'lauf' && beat - drop >= 0 && beat - drop < 32 ? 'drop' : art === 'break' || art === 'aufbau' ? art : 'lauf');
      API.ms += (performance.now() - t0 - API.ms) * .02;
    };
  };
  Object.keys(PLAETZE).forEach(buehne);
  (window.FIGURLISTE || Promise.resolve({})).then(l => { figurListe(l, HELDEN, PLAETZE).forEach(buehne); }).catch(e => console.warn('figures.json', e.message || e)).then(() => { bereit = true; });

  // the crowd keeps a half ring free round the hero: 17b-publikum (KREIS), it has to sit there because a set's crowd can be built before this file is here

  // close-ups for checking: hero `name` frozen at beat `beat` in loop `loop` (name or null), camera at azimuth az (0 = front), returns a canvas
  API.foto = (name, beat, loop, az = 0, dist = 6.5, hoch = 2, w = 480, hh = 720, ziel) => {
    const st = stufen.find(s => s.helden.some(h => h.name === name)), h = st.helden.find(h => h.name === name); API.halt = true;
    const l = mocap.find(m => m.name === loop) || null;
    quelle(h.a, l, beat, false); st.group.updateWorldMatrix(true, true); h.inv.copy(h.mesh.matrixWorld).invert(); h.blick.y = h.blick.x = 0; h.lid.value = 0; posen(h, h.a, .1, null);
    if (API.frisch !== name + loop) { for (const f of h.federn) f.tip = null; API.frisch = name + loop; }
    schwingen(h, .115); setzen(h);
    const cam = new THREE.PerspectiveCamera(32, w / hh, .1, 500), m = h.mesh.getWorldPosition(V()), q = h.mesh.getWorldQuaternion(Q());
    cam.position.set(Math.sin(az) * dist, hoch + .3, Math.cos(az) * dist).applyQuaternion(q).add(m); cam.lookAt(t1.set(m.x, m.y + (ziel ?? 1.95), m.z));
    if (ziel === 'L' || ziel === 'R') {   // a close-up of one hand, seen from azimuth az
      const i = ziel === 'L' ? 7 : 10, g = h.mesh.localToWorld(V().subVectors(h.P[i], h.P[i - 1]).setLength(.07).add(h.P[i]));
      cam.position.set(Math.sin(az) * dist, hoch, Math.cos(az) * dist).applyQuaternion(q).add(g); cam.lookAt(g); }
    const rt = new THREE.WebGLRenderTarget(w, hh, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
    const alt = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam);
    const px = new Uint8Array(w * hh * 4); renderer.readRenderTargetPixels(rt, 0, 0, w, hh, px); renderer.setRenderTarget(alt); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; const g = cv.getContext('2d'), img = g.createImageData(w, hh);
    for (let y = 0; y < hh; y++) img.data.set(px.subarray((hh - 1 - y) * w * 4, (hh - y) * w * 4), y * w * 4);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
    g.putImageData(img, 0, 0); return cv;
  };
}
