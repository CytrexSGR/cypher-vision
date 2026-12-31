// Cypher Vision · 14h-uw-holotiere (classic script, loaded by boot.js with ?welt=unterwasser after 14b-unterwasser-buehne)
// ---------------------------------------------------------------- Under water: wireframe sea animals over the platform projectors
// The flat holograms were hard to read, hence: (1) the projectors show sea animals as a turning grid of light, real 3D, so they read from any
// camera; (2) between two animals the grid falls apart into a swarm of points that gathers into the next one.
// The animals are built here from parameter grids (tubes along a spine, sheets for fins and wings), no model files: the grid lines
// ARE the hologram. Each part is a grid of (nu+1)×(nv+1) points; lines run along both directions, the swarm samples its cells.
// Swimming is a vertex wave: every point carries a weight and a phase, each animal a direction and a speed.
// Everything hangs on the show time (track time while our track plays), so every recording and every jump shows the same picture.
// 14b decides which platform shows an animal (kind 'tier': a dancer slot while our own track plays); this file only draws.
{
  const BU = window.__buehne;
  if (!BU) { console.warn('holotiere: 14b-unterwasser-buehne not loaded'); }
  else {
  const BEAT = 60 / 122, BAR = 4 * BEAT, T0 = .028;          // the grid of Underwater Groove (same as 13 and 14b)
  const TT = () => (A.el && A.mode === 'file' && typeof REGIE !== 'undefined' && A.name === REGIE.track) ? A.el.currentTime : null;
  const PERIOD = 8, N_PTS = 1800, ENTRY = 2;                            // a new animal every 8 bars, the last bar of each is the swarm
  const PI = Math.PI;
  // a fixed random sequence: the swarm must be the same in every recording
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lerp = (a, b, u) => a + (b - a) * u;

  // ---- parts: grid(fn(u,v) → [x,y,z], weight(u,v) → [w, phase]) sampled to a Float32Array
  const grid = (nu, nv, fn, wf, opt = {}) => {
    const P = new Float32Array((nu + 1) * (nv + 1) * 3), W = new Float32Array((nu + 1) * (nv + 1) * 2);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, k = i * (nv + 1) + j, p = fn(u, v), w = wf(u, v);
      P.set(p, k * 3); W.set(w, k * 2);
    }
    return { nu, nv, P, W, su: opt.su || 1, sv: opt.sv || 1 };   // su/sv: draw every su-th line along v, every sv-th along u
  };
  // a tube round a spine of control points; r(u) → [ry, rz] the half-axes of its cross-section
  const tube = (pts, r, nu, nv, wf, opt) => {
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const fr = c.computeFrenetFrames(nu, false), pos = c.getSpacedPoints(nu);
    return grid(nu, nv, (u, v) => {
      const i = Math.round(u * nu), a = v * 2 * PI, [ry, rz] = r(u), N = fr.normals[i], B = fr.binormals[i], p = pos[i];
      return [p.x + N.x * ry * Math.cos(a) + B.x * rz * Math.sin(a), p.y + N.y * ry * Math.cos(a) + B.y * rz * Math.sin(a), p.z + N.z * ry * Math.cos(a) + B.z * rz * Math.sin(a)];
    }, wf, opt);
  };
  const tubeX = (x0, x1, r, nu, nv, wf, opt, y = () => 0) => tube(Array.from({ length: 9 }, (_, k) => [lerp(x0, x1, k / 8), y(k / 8), 0]), r, nu, nv, wf, opt);
  // a fin or wing: a quad patch from a root edge (a0 → a1) out to a tip edge (b0 → b1), bent by bend(u,v) → [dx,dy,dz]
  const fin = (a0, a1, b0, b1, nu, nv, wf, bend = () => [0, 0, 0]) => grid(nu, nv, (u, v) => {
    const r = [0, 1, 2].map(k => lerp(a0[k], a1[k], u)), t = [0, 1, 2].map(k => lerp(b0[k], b1[k], u)), d = bend(u, v);
    return [lerp(r[0], t[0], v) + d[0], lerp(r[1], t[1], v) + d[1], lerp(r[2], t[2], v) + d[2]];
  }, wf);
  const still = () => [0, 0];

  // ---- the animals. Body along x, head to +x, about 4.5 units long (the deck is scaled 1.7: ~7.5 m), centre at the origin.
  const ANIMALS = [];
  // humpback whale: a blunt body, flukes, the long pectoral fins it is named for; the tail beats up and down
  {
    const wb = (u) => [Math.pow(1 - u, 2) * .38, u * 3.2];
    const r = u => { const k = .66 * Math.pow(Math.sin(PI * Math.min(.985, u * .96 + .03)), .55) * (.3 + .7 * Math.min(1, u * 1.4)); return [k * .86, k]; };
    ANIMALS.push({ name: 'wal', col: [.25, .62, 1], dir: [0, 1, 0], speed: 1.6, parts: [
      tubeX(-2.3, 2.2, r, 30, 14, (u) => wb(u), { su: 1, sv: 1 }, u => .12 * Math.sin(PI * u) - .08 * u),
      fin([-2.25, 0, -.1], [-2.25, 0, .1], [-2.75, .02, -1.15], [-2.75, .02, 1.15], 1, 1, () => [.38, 0]),
      grid(10, 6, (u, v) => { const z = (v * 2 - 1) * 1.2, a = Math.abs(z) / 1.2, xl = -2.2 - .35 * a, xt = xl - .55 * (1 - a * a) - .05 + .12 * (1 - Math.min(1, a * 5));
        return [lerp(xl, xt, u), .02, z]; }, (u, v) => [.4 + u * .05, 0]),
      ...[-1, 1].map(s => fin([.95, -.18, .5 * s], [.55, -.18, .52 * s], [-.25, -.62, 2.25 * s], [-.4, -.6, 2.2 * s], 4, 10,
        (u, v) => [v * .12, 1.2 + v], (u, v) => [0, -.1 * Math.sin(PI * v), 0])),
    ] });
  }
  // manta: a flat diamond of wing that waves front to back, two horns, a thin tail
  {
    const W = 2.4;
    ANIMALS.push({ name: 'manta', col: [.62, .38, 1], dir: [0, 1, 0], speed: 1.25, parts: [
      grid(14, 20, (u, v) => { const z = (v * 2 - 1) * W, a = Math.abs(z) / W, xf = .95 - 1.35 * Math.pow(a, .9), xb = xf - (1.75 * Math.pow(1 - a, .8) + .06);
        return [lerp(xf, xb, u), .22 * (1 - a) * Math.sin(PI * u) - .25 * a * a, z]; }, (u, v) => { const a = Math.abs(v * 2 - 1); return [Math.pow(a, 1.6) * .75, -u * 1.4]; }),
      ...[-1, 1].map(s => fin([.95, .02, .22 * s], [.75, .02, .36 * s], [1.45, -.12, .2 * s], [1.35, -.12, .3 * s], 2, 4, still)),
      tubeX(-.75, -2.9, u => [.06 * (1 - u) + .01, .06 * (1 - u) + .01], 12, 4, u => [.08 * u, u * 2], { sv: 2 }),
    ] });
  }
  // sea turtle: a dome of shell, a head, four flippers; the front ones row
  {
    const shell = grid(9, 24, (u, v) => { const a = v * 2 * PI, r = Math.sin(u * PI / 2); return [1.15 * r * Math.cos(a), .58 * Math.cos(u * PI / 2) - .05 * r, .9 * r * Math.sin(a)]; }, still);
    const belly = grid(3, 24, (u, v) => { const a = v * 2 * PI; return [1.05 * u * Math.cos(a), -.12, .82 * u * Math.sin(a)]; }, still, { su: 1, sv: 3 });
    const fl = (s, front) => front
      ? fin([.75, -.05, .55 * s], [.35, -.05, .72 * s], [-.05, -.2, 2.15 * s], [-.25, -.2, 2.05 * s], 3, 9, (u, v) => [v * .62, 0], (u, v) => [0, .14 * Math.sin(v * PI) * (1 - u), .0])
      : fin([-.75, -.08, .45 * s], [-.95, -.08, .32 * s], [-1.45, -.12, .95 * s], [-1.6, -.12, .7 * s], 2, 5, (u, v) => [v * .18, 2.2]);
    ANIMALS.push({ name: 'schildkroete', col: [.2, 1, .62], dir: [0, 1, 0], speed: 1.1, parts: [
      shell, belly,
      tubeX(.95, 1.75, u => { const k = .22 + .06 * Math.sin(PI * Math.min(1, u * 1.3)); return [k * .85, k]; }, 8, 10, u => [u * .05, .5], {}, u => .05 + .06 * u),
      fl(1, true), fl(-1, true), fl(1, false), fl(-1, false),
    ] });
  }
  // shark: slim, a tall dorsal fin, a crescent tail, the body waves sideways
  {
    const r = u => { const k = .5 * Math.pow(Math.sin(PI * Math.min(.99, u * .97 + .02)), .7) * (.35 + .65 * Math.min(1, u * 1.6)); return [k * .9, k * .8]; };
    ANIMALS.push({ name: 'hai', col: [1, .72, .3], dir: [0, 0, 1], speed: 2.1, parts: [
      tubeX(-2.1, 2.4, r, 30, 12, u => [Math.pow(1 - u, 1.6) * .42, u * 4.2], {}, u => -.08 * Math.pow(u, 3)),
      fin([.1, .35, 0], [-.55, .32, 0], [-.35, 1.25, 0], [-.6, 1.2, 0], 3, 6, (u, v) => [.2 * Math.pow(.44, 1.6), 1.9 + v * .2]),
      grid(8, 10, (u, v) => { const y = (v * 2 - 1), up = y > 0, a = Math.abs(y), len = up ? 1.15 : .7;
        return [-2.1 - (up ? .75 : .45) * a - .22 * u * (1 - a * .5), y * len, 0]; }, (u, v) => [.42 + .08 * Math.abs(v * 2 - 1), 0]),
      ...[-1, 1].map(s => fin([.95, -.25, .3 * s], [.55, -.25, .3 * s], [.15, -.6, 1.2 * s], [.0, -.6, 1.1 * s], 3, 6, (u, v) => [.08, 3.4])),
    ] });
  }
  // a fan of rays from a root point: rays at angles a0 → a1 (in the plane given by axes ex, ey), r long; arcs across them
  const fan = (root, ex, ey, a0, a1, r, nu, nv, wf) => grid(nu, nv, (u, v) => {
    const a = lerp(a0, a1, v), rr = r * u * (.85 + .15 * Math.sin(v * PI * 7) * u);   // the rim a little scalloped between the rays
    return [0, 1, 2].map(k => root[k] + (ex[k] * Math.cos(a) + ey[k] * Math.sin(a)) * rr);
  }, wf, { su: 1, sv: 1 });
  // seahorse: upright, the belly forward (+x), the tail rolled tight under it, a big head with a crown and a long thin snout;
  // the ring lines along the body are its bony segments. It bobs, the back fin flutters fast.
  // (first build 18.10. read as a hook: short blunt snout, the tail hardly curled and sunk in the projector, a box for a fin)
  {
    const pts = [[.42, -1.45, 0], [.53, -1.53, 0], [.5, -1.67, 0], [.35, -1.74, 0], [.18, -1.62, 0], [.12, -1.38, 0], [.17, -1.1, 0],
      [.12, -.75, 0], [.08, -.4, 0], [.1, -.05, 0], [.1, .35, 0], [.02, .78, 0], [-.12, 1.13, 0], [-.06, 1.42, 0], [.16, 1.6, 0],
      [.44, 1.56, 0], [.72, 1.48, 0], [1.02, 1.38, 0]];
    const sm = (a, b, u) => THREE.MathUtils.smoothstep(u, a, b);
    const r = u => {
      let k = .04 + .15 * Math.min(1, u / .33);                                                     // the tail, thin at the tip
      k = lerp(k, .19 + .28 * Math.pow(Math.sin(PI * Math.min(1, Math.max(0, (u - .33) / .43))), .8), sm(.3, .36, u));   // belly
      k = lerp(k, .2, sm(.74, .79, u));                                                             // neck
      k = lerp(k, .31, sm(.8, .84, u));                                                             // head
      k = lerp(k, .085, sm(.88, .9, u));                                                            // snout, a thin tube
      k = lerp(k, .1, sm(.985, 1, u));                                                              // its mouth a little wider
      return [k, k * .82]; };
    const wfin = (u, v) => [.14 * u, v * 14];
    ANIMALS.push({ name: 'seepferdchen', col: [1, .4, .78], dir: [0, 1, 0], speed: 1.3, lift: 1.4, parts: [
      tube(pts, r, 60, 10, u => [.16, u * 1.5], { su: 1 }),
      fan([-.36, .25, 0], [1, 0, 0], [0, 1, 0], 2.0, 4.1, .58, 4, 12, wfin),                    // the back fin, a fan with rays
      fan([.12, 1.86, 0], [1, 0, 0], [0, 1, 0], .9, 2.3, .22, 2, 5, () => [.16, 0]),            // the crown
      ...[-1, 1].map(sz => fan([-.08, 1.3, .17 * sz], [1, 0, 0], [0, 1, 0], 2.4, 3.9, .22, 2, 6, wfin)),   // the little fins behind the head
    ] });
  }

  // ---- per animal: the line geometry (shared by all platforms) and the swarm targets
  for (const an of ANIMALS) {
    const pos = [], wp = [], cells = [];
    for (const g of an.parts) {
      const at = (i, j) => i * (g.nv + 1) + j;
      const seg = (a, b) => { pos.push(g.P[a * 3], g.P[a * 3 + 1], g.P[a * 3 + 2], g.P[b * 3], g.P[b * 3 + 1], g.P[b * 3 + 2]); wp.push(g.W[a * 2], g.W[a * 2 + 1], g.W[b * 2], g.W[b * 2 + 1]); };
      for (let i = 0; i <= g.nu; i++) if (i % g.su === 0 || i === g.nu) for (let j = 0; j < g.nv; j++) seg(at(i, j), at(i, j + 1));
      for (let j = 0; j <= g.nv; j++) if (j % g.sv === 0 || j === g.nv) for (let i = 0; i < g.nu; i++) seg(at(i, j), at(i + 1, j));
      // swarm cells, weighted by area
      for (let i = 0; i < g.nu; i++) for (let j = 0; j < g.nv; j++) {
        const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1);
        const e1 = [0, 1, 2].map(k => g.P[b * 3 + k] - g.P[a * 3 + k]), e2 = [0, 1, 2].map(k => g.P[c * 3 + k] - g.P[a * 3 + k]);
        const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        cells.push({ g, i, j, area: Math.hypot(...cr) + 1e-4 });
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aWP', new THREE.Float32BufferAttribute(wp, 2));
    an.lines = geo; an.nSeg = pos.length / 6;
    // the swarm targets: N_PTS points on the surface (bilinear in a cell picked by area)
    let tot = 0; const cum = cells.map(c => (tot += c.area));
    const P = new Float32Array(N_PTS * 3), WP = new Float32Array(N_PTS * 2);
    for (let n = 0; n < N_PTS; n++) {
      const x = rnd() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
      const { g, i, j } = cells[lo], s = rnd(), t = rnd(), nv1 = g.nv + 1;
      const ks = [i * nv1 + j, (i + 1) * nv1 + j, i * nv1 + j + 1, (i + 1) * nv1 + j + 1], wt = [(1 - s) * (1 - t), s * (1 - t), (1 - s) * t, s * t];
      for (let k = 0; k < 3; k++) P[n * 3 + k] = ks.reduce((acc, q, m) => acc + g.P[q * 3 + k] * wt[m], 0);
      for (let k = 0; k < 2; k++) WP[n * 2 + k] = ks.reduce((acc, q, m) => acc + g.W[q * 2 + k] * wt[m], 0);
    }
    an.pts = new THREE.BufferAttribute(P, 3); an.ptsWP = new THREE.BufferAttribute(WP, 2);
  }

  // ---- materials
  const DEFORM = `
    uniform float uT;
    vec3 swim(vec3 p, vec2 wp, vec3 dir, float spd){ return p + dir * wp.x * sin(uT * spd - wp.y) * .55; }`;
  const LINE_VS = DEFORM + `
    uniform vec3 uDir; uniform float uSpd; attribute vec2 aWP; varying float vY; varying float vD; varying float vX;
    void main(){ vec3 p = swim(position, aWP, uDir, uSpd); vY = p.y; vX = position.x + position.y * .35; vec4 mv = modelViewMatrix * vec4(p, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
  // grid light: the animal's own colour, cyan towards the head, scan bands running up, a flicker; on every beat a wave of light
  // runs from the nose to the tail (uPulse falls from 1 after the beat: 1 → the band at the nose, 0 → past the tail). Kept low:
  // the post pass's bloom turns anything above ~.8 into a white blob (the nautilus clip did exactly that)
  const LINE_FS = `
    uniform float uT, uA, uPulse, uFlash, uSeed; uniform vec3 uAcc, uCol; varying float vY; varying float vD; varying float vX;
    void main(){
      float wave = exp(-abs(vX - (uPulse * 6. - 3.2)) * 2.2) * uPulse;
      float band = .55 + .45 * smoothstep(.15, .5, fract(vY * 1.6 - uT * .5 + uSeed));
      float run = exp(-abs(fract(uT * .22 + uSeed) * 6. - 2. - vY) * 3.5);
      float flick = .86 + .14 * sin(uT * 31. + uSeed * 13.) * sin(uT * 7.3 + uSeed);
      vec3 base = mix(uCol, vec3(.3, .9, 1.), clamp(vX * .18 + .25, 0., .55));
      vec3 c = base * (band * (.55 + uPulse * .25) + run * .45) * flick * (1. + uFlash * 1.2) + mix(base, vec3(1.), .35) * wave * .9;
      gl_FragColor = vec4(c * uA, 1.);
    }`;
  const PT_VS = DEFORM + `
    uniform vec3 uDirA, uDirB, uColA, uColB; uniform float uSpdA, uSpdB, uM, uSize; attribute vec3 aB; attribute vec2 aWPA, aWPB; attribute vec3 aR;
    varying float vK; varying vec3 vC;
    void main(){
      vec3 a = swim(position, aWPA, uDirA, uSpdA), b = swim(aB, aWPB, uDirB, uSpdB);
      float m = smoothstep(.2, .8, uM), s = sin(uM * 3.14159);
      vec3 p = mix(a, b, m);
      // the swarm: each point goes its own way round the animal's centre and comes back, a slow turn of the whole cloud
      float ang = aR.x * 6.2832 + uT * (.6 + aR.y * .8);
      p += vec3(cos(ang), sin(aR.y * 6.2832 + uT * 1.1) * .55, sin(ang)) * (1.1 + aR.z * 1.6) * s;
      float c = cos(s * 1.2), sn = sin(s * 1.2); p.xz = mat2(c, -sn, sn, c) * p.xz;
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      vK = .35 + .65 * s; vC = mix(mix(uColA, uColB, m), vec3(.6, 1., 1.), aR.y * .5);
      gl_PointSize = uSize * (.6 + aR.z * .9) * (1. + s * .6) / max(1., -mv.z) * 60.;
      gl_Position = projectionMatrix * mv;
    }`;
  const PT_FS = `
    uniform float uT, uA, uPulse, uFlash; uniform vec3 uAcc; varying float vK; varying vec3 vC;
    void main(){
      float d = length(gl_PointCoord - .5); if (d > .5) discard;
      float k = (1. - smoothstep(.1, .5, d)) * vK * uA;
      vec3 c = vC * k * (.7 + uPulse * .5) * (1. + uFlash);
      gl_FragColor = vec4(c, 1.);
    }`;

  // ---- one hologram per platform, hung on the deck above the projector
  const U_T = { value: 0 };
  const HT = { list: [], on: true };
  const TIER_Y = 5.4, TIER_S = 1.7, ORBIT = 1.3;                          // deck units: the animal ~7.6 units long, its belly at the cone's top (~3.3)
  // (first try 18.10.: scale 1, y 3.55 — from 17 m the turtle was a third of the slab wide and lost behind the fish school)
  BU.PLAT.list.forEach((P, i) => {
    const deck = P.proj.parent;
    const g = new THREE.Group(); g.position.y = TIER_Y; g.scale.setScalar(TIER_S); g.visible = false; deck.add(g);
    const common = { uT: U_T, uPulse: P.u.uPulse, uFlash: P.u.uFlash, uAcc: P.u.uAcc, uSeed: { value: i * .173 } };
    const mkLine = () => new THREE.LineSegments(ANIMALS[0].lines, new THREE.ShaderMaterial({
      uniforms: Object.assign({ uA: { value: 1 }, uDir: { value: new THREE.Vector3() }, uSpd: { value: 1 }, uCol: { value: new THREE.Vector3() } }, common),
      vertexShader: LINE_VS, fragmentShader: LINE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const la = mkLine(), lb = mkLine(); g.add(la, lb);
    const pg = new THREE.BufferGeometry();
    const R = new Float32Array(N_PTS * 3); for (let n = 0; n < R.length; n++) R[n] = rnd();
    pg.setAttribute('aR', new THREE.BufferAttribute(R, 3));
    const pm = new THREE.ShaderMaterial({
      uniforms: Object.assign({ uA: { value: 1 }, uM: { value: 0 }, uSize: { value: 1.2 }, uDirA: { value: new THREE.Vector3() }, uDirB: { value: new THREE.Vector3() },
        uColA: { value: new THREE.Vector3() }, uColB: { value: new THREE.Vector3() }, uSpdA: { value: 1 }, uSpdB: { value: 1 } }, common),
      vertexShader: PT_VS, fragmentShader: PT_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; g.add(pts);
    la.frustumCulled = lb.frustumCulled = false;            // the vertex wave moves points outside the static bounds
    HT.list.push({ P, g, la, lb, pts, pg, pm, ka: -1, kb: -1 });
  });
  const setPair = (h, ka, kb) => {
    if (h.ka === ka && h.kb === kb) return;
    const A_ = ANIMALS[ka], B_ = ANIMALS[kb];
    h.la.geometry = A_.lines; h.lb.geometry = B_.lines;
    h.la.material.uniforms.uDir.value.set(...A_.dir); h.la.material.uniforms.uSpd.value = A_.speed;
    h.lb.material.uniforms.uDir.value.set(...B_.dir); h.lb.material.uniforms.uSpd.value = B_.speed;
    h.la.material.uniforms.uCol.value.set(...A_.col); h.lb.material.uniforms.uCol.value.set(...B_.col);
    h.pm.uniforms.uColA.value.set(...A_.col); h.pm.uniforms.uColB.value.set(...B_.col);
    h.pg.setAttribute('position', A_.pts); h.pg.setAttribute('aWPA', A_.ptsWP);
    h.pg.setAttribute('aB', B_.pts); h.pg.setAttribute('aWPB', B_.ptsWP);
    const u = h.pm.uniforms; u.uDirA.value.set(...A_.dir); u.uDirB.value.set(...B_.dir); u.uSpdA.value = A_.speed; u.uSpdB.value = B_.speed;
    h.ka = ka; h.kb = kb;
  };

  // ---- the clock: bar position → which animal, how far into the swarm
  const NA = ANIMALS.length;
  updaters.push((t, dt) => {
    const tt = TT();
    const time = tt != null ? tt : t;
    U_T.value = time;
    const bar = (time - (tt != null ? T0 : 0)) / BAR;
    HT.list.forEach((h, i) => {
      const on = HT.on && BU.on && h.P.kind === 'tier' && h.P.sg.visible;   // sg: the Drehbuch's plat 'off' (14e) hides the screens there
      h.g.visible = on; if (!on) { h.onAt = null; return; }
      if (h.onAt == null || time < h.onAt) h.onAt = time;    // switched on (or a seek back): the entry starts here
      const c = bar + i * 3 + 64;                            // staggered: the platforms change one after another; +64 keeps it positive
      const per = Math.floor(c / PERIOD), local = c - per * PERIOD;
      let ka = HT.only ?? (per + i) % NA, kb = HT.only ?? (per + 1 + i) % NA;   // HT.only = k: every platform shows animal k (looking at one)
      const e = Math.min(1, Math.max(0, ((time - h.onAt) / BAR - i * .25) / ENTRY));
      if (e < 1) kb = ka;                                    // entering: the current animal on both sides
      setPair(h, ka, kb);
      let m = Math.max(0, local - (PERIOD - 1));             // 0 → 1 over the last bar
      // the entry (18.10.): when the platform comes on, its animal gathers out of the swarm
      // over ENTRY bars, the platforms a quarter bar apart. Same pair on both sides; m runs .5 (all swarm) → 1 (formed)
      if (e < 1) m = .5 + .5 * e;
      h.la.material.uniforms.uA.value = 1 - THREE.MathUtils.smoothstep(m, 0, .4);
      h.lb.material.uniforms.uA.value = THREE.MathUtils.smoothstep(m, .6, 1);
      h.pm.uniforms.uM.value = m;
      h.pm.uniforms.uA.value = (.28 + .72 * Math.sin(m * PI)) * (e < 1 ? THREE.MathUtils.smoothstep(e, 0, .25) : 1);   // a faint shimmer of points on the grid, the full cloud in the change; on entry it fades in
      // it swims round its platform (radius ORBIT, nose along the circle, leaning into the turn), rises and sinks a little and
      // grows by a few percent on the beat (colour and pulse with the rhythm)
      const a = time * .22 + i * 1.05, pulse = h.P.u.uPulse.value;
      const lift = lerp(ANIMALS[ka].lift || 0, ANIMALS[kb].lift || 0, THREE.MathUtils.smoothstep(m, .2, .8));   // the tall ones stand higher
      h.g.position.set(Math.cos(a) * ORBIT, TIER_Y + lift + Math.sin(time * .45 + i) * .35, Math.sin(a) * ORBIT);
      h.g.rotation.set(0, -a - PI / 2, 0); h.g.rotateX(-.16 + .08 * Math.sin(time * .3 + i));   // bank into the turn: body axis is x, so roll is about x
      h.g.scale.setScalar(TIER_S * (1 + pulse * .035));
    });
  });

  window.__holotiere = Object.assign(HT, { ANIMALS, U_T });
  BU.applyMode();                                            // 14b asked for __holotiere when it built: switch the dancer slots to animals now
  }
}
