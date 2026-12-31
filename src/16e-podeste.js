// Cypher Vision · 16e-podeste (classic script, right before 16e-taenzer). The platforms the dancers stand on, one build per set of the chapter:
//   PODESTE.setze(i, x, y, z, r, up, parent) → false while the set has no platform of its own (16e-taenzer then keeps the old one) · leer() clears a frame
// Every build is made in radius units (deck at y = .009, nothing beyond r 1.02) and costs three draw calls for all dancers together:
// a = structure, b = surface, c = light/fire/steam. Vertex kinds: 1 = post that ends on the ground, 3 = its foot, 2 = rock that carries a floating one.
if (WELT === 'insel') {
  const MAX = 8, Y0 = .009, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const Q = new URLSearchParams(location.search);
  let seed = 7; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const noise = (x, z) => .5 + .25 * Math.sin(x * 9.1 + Math.sin(z * 6.3) * 2) + .25 * Math.sin(z * 13.7 - x * 4.9);
  const at = (a, r, y = 0) => V(Math.sin(a) * r, y, Math.cos(a) * r);   // a = 0 is the front

  // ---------------------------------------------------------------- geometry kit
  const bin = () => ({ pos: [], nor: [], col: [], kind: [], eck: [], fx: [] });
  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = V(1, 1, 1);
  const add = (b, geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, kind = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(M4.compose(V(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), ONE));
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = C(color);
    for (let i = 0; i < p.length; i += 3) { b.pos.push(p[i], p[i + 1], p[i + 2]); b.nor.push(n[i], n[i + 1], n[i + 2]); b.col.push(c.r, c.g, c.b); b.kind.push(kind); b.eck.push(0, 0); b.fx.push(0, 0, 0); }
  };
  const box = (b, col, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, kind = 0) => add(b, new THREE.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz, kind);
  const cyl = (b, col, r0, r1, h, seg, x, y, z, rx = 0, ry = 0, rz = 0, kind = 0, open = false) => add(b, new THREE.CylinderGeometry(r0, r1, h, seg, 1, open), col, x, y, z, rx, ry, rz, kind);
  const rod = (b, col, p, q, r, seg = 4, kind = 0) => { const d = q.clone().sub(p), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, seg, 1, true);
    g.applyQuaternion(QT.setFromUnitVectors(V(0, 1, 0), d.normalize())); add(b, g, col, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, 0, 0, 0, kind); };
  const tube = (b, col, pts, r, seg = 24, rad = 5, closed = false, kind = 0) => add(b, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, rad, closed), col, 0, 0, 0, 0, 0, 0, kind);
  const arc = (r, y, a0, a1, n) => Array.from({ length: n }, (_, i) => at(a0 + (a1 - a0) * i / (n - 1), r, y));
  const hoop = (b, col, r, y, t, seg = 48, rad = 5) => tube(b, col, arc(r, y, 0, TAU * (1 - 1 / 24), 24), t, seg, rad, true);
  // a turned profile [[r, y], ...] from outside-in or top-down; colour may depend on (angle index, profile step); wob changes the radius by angle
  const lathe = (b, prof, seg, color, wob) => { const P = (i, k) => at(i / seg * TAU, prof[k][0] * (wob ? wob(i % seg, k) : 1), prof[k][1]);
    const tri = (p, q, s, c) => { const n = q.clone().sub(p).cross(s.clone().sub(p)).normalize(); for (const v of [p, q, s]) { b.pos.push(v.x, v.y, v.z); b.nor.push(n.x, n.y, n.z); b.col.push(c.r, c.g, c.b); b.kind.push(0); b.eck.push(0, 0); b.fx.push(0, 0, 0); } };
    for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < seg; i++) { const c = C(typeof color === 'function' ? color(i, k) : color), A = P(i, k), B = P(i + 1, k), D = P(i, k + 1), E = P(i + 1, k + 1);
      if (prof[k][0] > 1e-4) tri(A, D, B, c); if (prof[k + 1][0] > 1e-4) tri(B, D, E, c); } };
  // the deck: a flat disc in rings, each corner with its own colour (wear, moss, wet)
  const deck = (b, r, y, rings, seg, color, wob) => { const P = (k, i) => { const a = (i % seg) / seg * TAU; return at(a, r * k / rings * (wob && k === rings ? wob(i % seg) : 1), y); };
    const v = p => { const c = color(p.x, p.z); b.pos.push(p.x, p.y, p.z); b.nor.push(0, 1, 0); b.col.push(c.r, c.g, c.b); b.kind.push(0); b.eck.push(0, 0); b.fx.push(0, 0, 0); };
    for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) { v(P(k, i)); v(P(k + 1, i)); v(P(k + 1, i + 1)); if (k) { v(P(k, i)); v(P(k + 1, i + 1)); v(P(k, i + 1)); } } };
  // a jagged rock that carries a platform without ground under it
  const rock = (b, col, col2, r, h, y) => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), yy = p.getY(i), z = p.getZ(i), f = .75 + .45 * Math.abs(Math.sin(x * 12.9 + yy * 78.2 + z * 37.7) * 43758.5 % 1), t = yy < 0 ? 1 - Math.min(1, -yy) * .45 : 1;
      p.setXYZ(i, x * r * f * t, (yy > 0 ? yy * .12 : yy * h * f), z * r * f * t); }
    g.computeVertexNormals(); const a = b.col.length; add(b, g, col, 0, y, 0, 0, 0, 0, 2); const c = C(col2);
    for (let i = a; i < b.col.length; i += 9) if (rnd() > .6) for (let k = 0; k < 9; k += 3) { b.col[i + k] = c.r; b.col[i + k + 1] = c.g; b.col[i + k + 2] = c.b; } };
  // c-slot sprites: mode 1 steam, mode 2 flame
  const puff = (b, col, x, y, z, size, mode, phase) => { const c = C(col); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
    b.pos.push(x, y, z); b.nor.push(0, 1, 0); b.col.push(c.r, c.g, c.b); b.kind.push(0); b.eck.push(u, v); b.fx.push(mode, phase, size); } };

  // ---------------------------------------------------------------- the builds
  const BUILD = {};
  // club: a round truss riser. Tread plate, bolted steel edge with a recessed light, truss and cables below, a piece of go-go rail at the back.
  BUILD.club = (a, b, c) => {
    const STEEL = 0x8b9096, DARK = 0x34373c, BLACK = 0x111214, ALU = 0xc4c9cf;
    const scuff = (x, z) => { const n = noise(x * 1.3, z * 1.3), wear = Math.max(0, 1 - Math.hypot(x * 1.2, z - .15) * 1.7), s = noise(x * 4.3 + 2, z * .9) > .78 ? .62 : 1;
      return C(0x80848a).multiplyScalar((.72 + .4 * n) * s * (1 - wear * .25 * n)); };
    deck(b, .86, Y0, 9, 56, scuff);
    for (let i = 0; i < 4; i++) { const g = i * TAU / 4 + TAU / 8; box(a, BLACK, .008, .002, .84, Math.sin(g) * .43, Y0 + .001, Math.cos(g) * .43, g); }   // joints between the four plates
    lathe(a, [[.86, Y0], [.875, .026], [.985, .026], [1.005, .008], [1.005, -.012], [.975, -.02], [.975, -.072], [1.005, -.08], [1.005, -.112], [.985, -.125], [.9, -.125]], 56, (i, k) => k === 5 ? BLACK : k < 2 ? ALU : STEEL);
    lathe(c, [[.979, -.028], [.979, -.064]], 56, i => i % 7 === 6 ? 0x181818 : 0xffffff);              // the light in its groove
    for (let i = 0; i < 24; i++) { const g = (i + .5) / 24 * TAU;
      for (const [r, y, col] of [[.93, .028, DARK], [1.006, -.096, ALU]]) { const p = at(g, r, y); if (y > 0) cyl(a, col, .016, .016, .008, 6, p.x, p.y, p.z); else cyl(a, col, .013, .013, .01, 6, p.x, p.y, p.z, Math.PI / 2, g); } }
    // tape: a stage mark and a few strips, worn
    const tape = (col, x, z, w, d, ry) => box(a, col, w, .002, d, x, Y0 + .003, z, ry);
    tape(0xd8d2c0, .02, .34, .26, .05, .72); tape(0xd8d2c0, .02, .34, .26, .05, -.8); tape(0xc9a227, -.62, .36, .3, .055, 1.05); tape(0xa8326e, .58, -.3, .2, .05, -.4); tape(0x222326, .5, .52, .34, .065, -.75);
    for (let i = 0; i < 26; i++) { const g = rnd(0, TAU), r = Math.sqrt(rnd()) * .75; box(a, i % 3 ? 0x26272a : 0x55585c, rnd(.03, .1), .001, rnd(.006, .014), Math.sin(g) * r, Y0 + .0015, Math.cos(g) * r, g + rnd(-.6, .6)); }   // shoe marks
    // the truss under it: two rings, posts and diagonals
    hoop(a, ALU, .9, -.15, .022); hoop(a, ALU, .9, -.36, .022);
    const N = 16; for (let i = 0; i < N; i++) { const p = at(i / N * TAU, .9, -.15), q = at(i / N * TAU, .9, -.36), n = at((i + 1) / N * TAU, .9, -.15); rod(a, ALU, p, q, .016, 5); rod(a, STEEL, q, n, .011); }
    for (let i = 0; i < 4; i++) { const g = i * TAU / 4; rod(a, STEEL, at(g, .9, -.15), at(g + Math.PI, .9, -.15), .022, 5); cyl(a, DARK, .045, .045, .07, 8, ...at(g, .9, -.36).toArray()); }
    // cables, a box with a small lamp
    tube(a, BLACK, [at(.5, .9, -.12), at(.75, .99, -.27), at(1.1, .93, -.4), at(1.5, .8, -.3), at(1.9, .93, -.18)], .016, 24);
    tube(a, BLACK, [at(-.6, .95, -.13), at(-.45, 1.0, -.3), at(-.2, .9, -.5), at(.05, .5, -.46), at(0, .15, -.6)], .02, 24);
    tube(a, 0x8a1f1f, [at(-.62, .93, -.13), at(-.75, .97, -.24), at(-1.05, .9, -.38), at(-1.4, .93, -.2)], .011, 16);
    { const p = at(-.62, .93, -.2); box(a, BLACK, .2, .11, .08, p.x, p.y, p.z, -.62); const q = at(-.62, .975, -.19); box(c, 0x5cff8a, .02, .02, .006, q.x, q.y, q.z, -.62); }
    // go-go rail: the back third
    const A0 = Math.PI - 1.05, A1 = Math.PI + 1.05;
    for (const [y, t] of [[.78, .025], [.42, .014]]) tube(a, ALU, arc(.93, y, A0, A1, 9), t, 28, 6);
    for (let i = 0; i < 5; i++) { const g = A0 + (A1 - A0) * i / 4; rod(a, ALU, at(g, .93, 0), at(g, .93, .78), .019, 8); cyl(a, DARK, .045, .05, .018, 10, ...at(g, .93, .034).toArray()); add(a, new THREE.SphereGeometry(.027, 8, 4), ALU, ...at(g, .93, .78).toArray()); }
    for (const g of [A0, A1]) tube(a, BLACK, [at(g, .93, .5), at(g, .93, .66)], .029, 1, 8);        // grips wrapped in tape
    // the mast to the ground: four chords with a zigzag, foot plate and tie-downs
    const h = .14; for (const x of [-h, h]) for (const z of [-h, h]) rod(a, ALU, V(x, -.36, z), V(x, -3.6, z), .02, 5, 1);
    for (let i = 0; i < 11; i++) { const y = -.38 - i * .3, u = i % 2 ? h : -h; for (const s of [-h, h]) { rod(a, STEEL, V(-u, y, s), V(u, y - .3, s), .01, 4, 1); rod(a, STEEL, V(s, y, -u), V(s, y - .3, u), .01, 4, 1); } }
    box(a, DARK, .62, .05, .62, 0, .025, 0, 0, 0, 0, 3); for (const x of [-.25, .25]) for (const z of [-.25, .25]) cyl(a, ALU, .03, .03, .05, 6, x, .06, z, 0, 0, 0, 3);
    rock(a, 0x55534f, 0x3c3a37, .72, .75, -.4);
  };

  // stilts or a column to the ground are kind 1, what stands on the ground kind 3
  const blob = (b, col, r, sx, sy, sz, x, y, z, kind = 0, d = 0) => { const g = new THREE.IcosahedronGeometry(r, d); g.scale(sx, sy, sz); add(b, g, col, x, y, z, 0, rnd(0, TAU), 0, kind); };
  const ball = (b, col, r, p, w = 6, h = 4, kind = 0) => add(b, new THREE.SphereGeometry(r, w, h), col, p.x, p.y, p.z, 0, 0, 0, kind);
  const line = (b, col, p, q, w, y) => box(b, col, w, .002, Math.hypot(q.x - p.x, q.z - p.z), (p.x + q.x) / 2, y, (p.z + q.z) / 2, Math.atan2(q.x - p.x, q.z - p.z));

  // roof garden: a deck of pallet boards with a rug, flowers round the edge and a chain of bulbs behind
  BUILD.dachgarten = (a, b, c) => {
    const WOOD = [0x9a6a3e, 0xb58452, 0x87593a, 0xa97a4c, 0x76512f], DARK = 0x4a3220, IRON = 0x2b2a28;
    const half = (x, r) => Math.sqrt(Math.max(0, r * r - x * x));
    for (let i = 0; i < 11; i++) { const x = -.83 + i * .166, l = 2 * half(Math.abs(x) + .05, .95), col = WOOD[(i * 3) % 5];
      const cut = rnd(-.3, .3), l0 = l / 2 + cut - .006, l1 = l / 2 - cut - .006;                 // two boards with a butt joint
      box(a, col, .152, .032, l0, x, Y0 - .016, -l / 2 + l0 / 2); box(a, WOOD[(i * 3 + 1) % 5], .152, .032, l1, x, Y0 - .016, l / 2 - l1 / 2);
      for (const z of [-l / 2 + .06, cut - .045, cut + .045, l / 2 - .06]) for (const dx of [-.04, .04]) add(a, new THREE.CircleGeometry(.008, 4), IRON, x + dx, Y0 + .001, z, -Math.PI / 2); }
    for (const z of [-.6, 0, .6]) { const w = 2 * half(Math.abs(z) + .07, .93);
      for (let k = -1; k <= 1; k++) box(a, DARK, .16, .085, .14, k * (w / 2 - .09), -.066, z);      // pallet blocks
      box(a, WOOD[2], w, .025, .15, 0, -.121, z); }
    for (const x of [-.55, 0, .55]) box(a, WOOD[4], .14, .02, 2 * half(Math.abs(x) + .07, .9), x, -.144, 0);
    // the rug with border, stripes and fringe
    const rug = (col, w, d, y) => box(b, col, w, .004, d, 0, y, .03);
    rug(0x8e2f2a, 1.02, .8, Y0 + .002); rug(0xd9b26a, .92, .7, Y0 + .004); rug(0x8e2f2a, .84, .62, Y0 + .006); rug(0x1f5a5c, .68, .46, Y0 + .008);
    for (let k = -2; k <= 2; k++) add(b, new THREE.CircleGeometry(.065, 4), k % 2 ? 0xd9b26a : 0xc8643a, k * .14, Y0 + .0115, .03, -Math.PI / 2);
    for (let i = 0; i < 24; i++) for (const s of [-1, 1]) add(b, new THREE.PlaneGeometry(.05, .008), 0xe6d3a8, s * .535, Y0 + .001, -.35 + i * .033, -Math.PI / 2, rnd(-.2, .2));
    // flowers and tufts along the edge, open to the front
    const PETAL = [0xf2618c, 0xffc233, 0xf4f1e6, 0x9a6cf0, 0xff7a45];
    for (let i = 0; i < 17; i++) { const g = .75 + i / 16 * (TAU - 1.5), p = at(g, rnd(.86, .91));
      if (i % 3 === 0) { add(b, new THREE.CylinderGeometry(.06, .045, .085, 8, 1), 0xb8653c, p.x, Y0 + .043, p.z); }
      const y0 = i % 3 === 0 ? .09 : Y0;
      for (let k = 0; k < 3; k++) blob(b, k % 2 ? 0x3f7a33 : 0x5b9a3e, .045, 1, .6, 1, p.x + rnd(-.04, .04), y0 + .02, p.z + rnd(-.04, .04));
      for (let k = 0; k < 4; k++) { const q = V(p.x + rnd(-.05, .05), y0 + rnd(.05, .13), p.z + rnd(-.05, .05)), tilt = -Math.PI / 2 + rnd(.1, .5);
        rod(b, 0x3f7a33, V(p.x, y0, p.z), q, .004, 3); add(b, new THREE.CircleGeometry(.028, 6), PETAL[(i + (k > 2)) % 5], q.x, q.y, q.z, tilt); add(b, new THREE.CircleGeometry(.01, 4), 0xffd23c, q.x, q.y + .004, q.z + .001, tilt); } }
    // the bulbs: three posts behind, a sagging wire between them and on to two low pegs at the sides
    const tops = [at(Math.PI - 1.9, .93, .34), at(Math.PI - .95, .94, .92), at(Math.PI, .94, 1.0), at(Math.PI + .95, .94, .92), at(Math.PI + 1.9, .93, .34)];
    for (const t of tops) { rod(a, DARK, V(t.x, -.02, t.z), t, .017, 6); ball(a, IRON, .024, t); }
    for (let i = 0; i < 4; i++) { const p = tops[i], q = tops[i + 1], P = u => p.clone().lerp(q, u).setY(THREE.MathUtils.lerp(p.y, q.y, u) - Math.sin(u * Math.PI) * .11);
      tube(a, IRON, [0, .25, .5, .75, 1].map(P), .004, 8, 3);
      for (let k = 1; k < 5; k++) { const v = P(k / 5); cyl(a, IRON, .011, .011, .022, 6, v.x, v.y - .013, v.z); ball(c, [0xffd9a0, 0xffb86b, 0xffe9c4][(i + k) % 3], .022, V(v.x, v.y - .042, v.z), 6, 4); } }
    // stilts to the roof below; a rock with roots where there is none
    for (const x of [-.34, .34]) for (const z of [-.34, .34]) { rod(a, DARK, V(x, -.15, z), V(x, -3.6, z), .04, 6, 1); box(a, IRON, .14, .04, .14, x, .02, z, 0, 0, 0, 3); }
    for (let i = 0; i < 6; i++) { const y = -.18 - i * .4; for (const s of [-.34, .34]) { rod(a, WOOD[2], V(-.34, y, s), V(.34, y - .4, s), .016, 4, 1); rod(a, WOOD[2], V(s, y, .34), V(s, y - .4, -.34), .016, 4, 1); } }
    rock(a, 0x55422f, 0x3c3024, .76, .8, -.16);
    for (let i = 0; i < 7; i++) { const g = i / 7 * TAU; tube(a, DARK, [at(g, .72, -.17), at(g + .2, .6, -.45), at(g + .1, .35, -.62), at(g + .4, .2, -.95)], .012, 10, 3, false, 2); }
  };

  // drums: a hewn slab with carved rings, moss in its corners and a fire bowl at the front edge
  BUILD.trommeln = (a, b, c) => {
    const STONE = 0x8d877c, CUT = 0x2c2823, IRON = 0x241f1c, FIRE = .86;
    const edge = i => .965 + .035 * Math.sin(i * 2.7) * Math.cos(i * 1.1);
    deck(a, .9, Y0, 6, 40, (x, z) => C(0x948e82).multiplyScalar(.7 + .45 * noise(x * 2.1, z * 1.7)), edge);
    lathe(a, [[.9, Y0], [.975, -.018], [.99, -.07], [.965, -.075], [.985, -.085], [.94, -.17], [.8, -.215], [0, -.23]], 40, (i, k) => k === 2 || k === 3 ? CUT : [STONE, 0x7d776d, 0x979083][(i * 7 + k) % 3], i => edge(i));
    // carved: two rings, a spiral, zigzags between, notches round the side
    const ring = (r, w) => { for (let i = 0; i < 40; i++) line(a, CUT, at(i / 40 * TAU, r), at((i + 1) / 40 * TAU, r), w, Y0 + .0015); };
    ring(.8, .02); ring(.56, .014); ring(.52, .008);
    for (let i = 0; i < 36; i++) line(a, CUT, at(i / 36 * TAU, i % 2 ? .6 : .76), at((i + 1) / 36 * TAU, i % 2 ? .76 : .6), .016, Y0 + .0015);
    for (let i = 0, p = at(0, .04); i < 48; i++) { const q = at((i + 1) * .34, .04 + (i + 1) * .0085); line(a, CUT, p, q, .018, Y0 + .0015); p = q; }
    for (let i = 0; i < 8; i++) { const g = i / 8 * TAU; line(a, CUT, at(g, .82), at(g, .88), .03, Y0 + .0015); }
    for (let i = 0; i < 40; i++) { const g = (i + .5) / 40 * TAU, p = at(g, .992 * edge(i), -.045); box(a, CUT, .022, i % 2 ? .045 : .022, .012, p.x, p.y, p.z, g); }
    for (let i = 0; i < 34; i++) { const g = rnd(0, TAU); if (Math.abs(g - FIRE) < .3) continue; const low = i % 3 === 0, p = at(g, low ? rnd(.82, .9) : rnd(.91, .97), low ? -.19 : rnd(-.03, .0));
      blob(b, [0x5f7d2e, 0x7a9438, 0x47662a][i % 3], rnd(.03, .075), 1.3, .45, 1, p.x, p.y, p.z, 0, 1); if (i % 4 === 0) rod(b, 0x5f7d2e, p, V(p.x * 1.02, p.y - rnd(.08, .2), p.z * 1.02), .007, 3); }
    // the fire bowl with coals
    const F = at(FIRE, .82);
    for (let i = 0; i < 3; i++) { const g = i / 3 * TAU; rod(a, IRON, V(F.x + Math.sin(g) * .085, Y0, F.z + Math.cos(g) * .085), V(F.x + Math.sin(g) * .04, .1, F.z + Math.cos(g) * .04), .011, 5); }
    for (const [r0, r1, h, y] of [[.125, .065, .07, .12], [.137, .125, .018, .164]]) add(a, new THREE.CylinderGeometry(r0, r1, h, 14, 1, true), IRON, F.x, y, F.z);
    add(a, new THREE.CircleGeometry(.12, 12), IRON, F.x, .14, F.z, -Math.PI / 2);
    for (let i = 0; i < 14; i++) { const x = F.x + rnd(-.075, .075), z = F.z + rnd(-.075, .075); blob(i % 2 ? c : a, i % 2 ? (i % 4 === 1 ? 0xc8481a : 0x8a2408) : 0x1a1210, .028, 1, .7, 1, x, rnd(.145, .165), z); }
    for (let i = 0; i < 16; i++) puff(c, i % 3 ? 0xff7a1e : 0xffc04a, F.x + rnd(-.05, .05), .18, F.z + rnd(-.05, .05), rnd(.045, .075), 2, i / 16);
    // a column of stacked stones down to the ground, a floating rock elsewhere
    for (let i = 0; i < 12; i++) blob(a, [0x6f695f, 0x7d776d, 0x5c574f][i % 3], .27 - (i % 3) * .03, 1.1, .7, 1, rnd(-.04, .04), -.33 - i * .27, rnd(-.04, .04), 1);
    for (let i = 0; i < 6; i++) { const p = at(i / 6 * TAU + .3, rnd(.3, .42)); blob(a, 0x6f695f, rnd(.08, .15), 1, .7, 1, p.x, .04, p.z, 3); }
    rock(a, 0x6a645a, 0x4a4640, .84, .85, -.18);
  };

  // machines: a riveted iron drum with a toothed rim, a pressure gauge and a steaming valve
  BUILD.maschinen = (a, b, c) => {
    const stud = (col, r, p, kind = 0) => add(a, new THREE.OctahedronGeometry(r * 1.15), col, p.x, p.y, p.z, 0, Math.atan2(p.x, p.z), 0, kind);   // a rivet, eight triangles
    const IRON = 0x8a7668, DARK = 0x4a3f39, BRASS = 0xd4a24a, STEEL = 0x8e8a84, RED = 0xa8301f;
    deck(b, .86, Y0, 7, 48, (x, z) => C(0x7d7670).multiplyScalar(.72 + .45 * noise(x * 1.7, z * 2.3)));
    for (let i = 0; i < 8; i++) { const g = i / 8 * TAU; line(a, 0x1c1815, at(g, .2), at(g, .84), .008, Y0 + .001); }
    for (const [r, n] of [[.2, 8], [.8, 32]]) for (let i = 0; i < n; i++) stud(IRON, .018, at((i + .5) / n * TAU, r, Y0 - .004));
    lathe(a, [[.86, Y0], [.87, .022], [.93, .022], [.93, -.05], [.88, -.06], [.88, -.17], [.93, -.18], [.93, -.21], [.3, -.23]], 48, (i, k) => k === 4 ? DARK : IRON);
    for (let i = 0; i < 36; i++) { const g = i / 36 * TAU, p = at(g, .965, -.015); box(a, STEEL, .085, .055, .085, p.x, p.y, p.z, g); const q = at(g, 1.008, -.015); box(a, STEEL, .05, .05, .03, q.x, q.y, q.z, g); }
    for (let i = 0; i < 32; i++) for (const y of [-.085, -.145]) stud(0xb09a86, .014, at((i + .5) / 32 * TAU, .885, y));
    // a second wheel under the drum, pipes around it
    add(a, new THREE.TorusGeometry(.46, .045, 6, 32), BRASS, 0, -.29, 0, Math.PI / 2);
    for (let i = 0; i < 24; i++) { const g = i / 24 * TAU, p = at(g, .53, -.29); box(a, BRASS, .045, .045, .075, p.x, p.y, p.z, g); }
    for (let i = 0; i < 6; i++) rod(a, DARK, V(0, -.29, 0), at(i / 6 * TAU, .45, -.29), .028, 6);
    tube(b, BRASS, [at(-.9, .9, -.12), at(-.4, .98, -.14), at(.3, .97, -.13), at(.9, .97, -.14), at(1.5, .9, -.12)], .026, 30, 8);
    tube(b, 0xc4703c, [at(1.6, .9, -.16), at(2.4, .99, -.2), at(3.2, .96, -.26), at(4.0, .9, -.14)], .02, 24, 6);
    // the gauge at the front left
    { const g = -.72, out = (r, y) => at(g, r, y);
      rod(b, BRASS, out(.9, -.1), out(.93, .11), .018, 8); const m = out(.93, .2);
      add(b, new THREE.CylinderGeometry(.105, .105, .06, 20), BRASS, m.x, m.y, m.z, Math.PI / 2, g);
      add(b, new THREE.TorusGeometry(.094, .014, 5, 20), BRASS, ...out(.963, .2).toArray(), 0, g);
      add(c, new THREE.CircleGeometry(.088, 20), 0x8f8a74, ...out(.962, .2).toArray(), 0, g);
      for (let i = 0; i < 9; i++) { const h = -2.2 + i * .55, p = out(.964, .2 + Math.cos(h) * .068); box(a, i > 6 ? RED : 0x14100c, .006, .022, .002, p.x + Math.cos(g) * Math.sin(h) * .068, p.y, p.z - Math.sin(g) * Math.sin(h) * .068, g, 0, -h); }
      const n = out(.968, .222); box(a, RED, .008, .08, .004, n.x + Math.cos(g) * .018, n.y, n.z - Math.sin(g) * .018, g, 0, -.7); ball(a, 0x14100c, .011, out(.968, .2)); }
    // the valve at the front right, a red hand wheel and its steam
    { const g = .8, p = at(g, .93);
      cyl(b, BRASS, .035, .045, .2, 10, p.x, -.02, p.z); cyl(b, STEEL, .058, .058, .02, 10, p.x, .08, p.z); ball(b, BRASS, .045, V(p.x, .11, p.z), 10, 6);
      rod(b, BRASS, V(p.x, .11, p.z), V(p.x, .2, p.z), .012, 6); add(a, new THREE.TorusGeometry(.075, .012, 5, 20), RED, p.x, .2, p.z, Math.PI / 2);
      for (let i = 0; i < 4; i++) rod(a, RED, V(p.x, .2, p.z), at(i / 4 * TAU, .075, .2).add(V(p.x, 0, p.z)), .007, 4);
      const n = at(g + .1, .99, .11); rod(b, BRASS, V(p.x, .11, p.z), n, .018, 8);
      for (let i = 0; i < 9; i++) puff(c, 0xb9b4ae, n.x, n.y, n.z, .045, 1, i / 9); }
    // the riveted column
    cyl(a, IRON, .2, .2, 3.4, 16, 0, -1.93, 0, 0, 0, 0, 1, true);
    for (let i = 0; i < 9; i++) { const y = -.33 - i * .38; cyl(a, DARK, .225, .225, .045, 16, 0, y, 0, 0, 0, 0, 1, true); for (let k = 0; k < 8; k++) stud(0xb09a86, .016, at(k / 8 * TAU, .23, y), 1); }
    cyl(a, DARK, .34, .4, .09, 16, 0, .045, 0, 0, 0, 0, 3); for (let k = 0; k < 8; k++) stud(STEEL, .03, at(k / 8 * TAU, .33, .095), 3);
    rock(a, 0x4c433d, 0x37302b, .7, .72, -.23);
  };

  // flood: a fluted shell full of wet sand, coral at its back, a glowing lip
  BUILD.flut = (a, b, c) => {
    const PEARL = 0xe9d3c6, ROSE = 0xd9927f, CORAL = [0xe0553f, 0xf07a5a, 0xd94a78, 0xf2a13c];
    const rib = i => .955 + .045 * Math.cos(i / 96 * TAU * 16);
    lathe(a, [[.86, Y0], [.9, .03], [.97, .035], [1.015, .012], [.95, -.07], [.76, -.2], [.5, -.3], [.24, -.36], [0, -.38]], 96, (i, k) => (i % 6 < 2 ? ROSE : k % 3 === 2 ? 0xd8b8a8 : PEARL), rib);
    lathe(c, [[.962, .042], [.985, .032]], 96, 0x8a8a8a, rib);
    deck(b, .865, Y0, 9, 48, (x, z) => { const r = Math.hypot(x + .15, z - .1), wave = Math.sin(r * 38 + noise(x * 3, z * 3) * 4); return C(0xa98f68).multiplyScalar(.72 + .14 * wave + .25 * noise(x * 2, z * 2)); });
    // pebbles, small shells and two starfish near the edge
    for (let i = 0; i < 46; i++) { const p = at(rnd(0, TAU), rnd(.68, .84)); blob(b, [0x6f6a62, 0xd8cdb8, 0x8d7a66][i % 3], rnd(.008, .022), 1.3, .6, 1, p.x, Y0 + .004, p.z); }
    for (const [g, r] of [[.9, .7], [-2.2, .68]]) { const o = at(g, r, Y0 + .006); for (let k = 0; k < 5; k++) { const h = k / 5 * TAU; add(b, new THREE.CylinderGeometry(.003, .025, .11, 5), 0xe8743a, o.x + Math.sin(h) * .05, o.y, o.z + Math.cos(h) * .05, Math.PI / 2, h); } }
    for (const [g, r] of [[-.8, .76], [2.0, .74], [.4, .8]]) { const o = at(g, r); for (let k = -3; k <= 3; k++) rod(b, 0xf0dccb, V(o.x, Y0 + .004, o.z), V(o.x + Math.sin(g + k * .3) * .07, Y0 + .014, o.z + Math.cos(g + k * .3) * .07), .009, 4); }
    // coral: branching, along the back and the sides
    const branch = (col, p, dir, len, r, depth) => { const q = p.clone().addScaledVector(dir, len); rod(a, col, p, q, r, 5);
      if (!depth) { ball(a, col, r * 1.3, q, 5, 3); if (rnd() > .55) ball(c, 0xb0a89c, r * .8, V(q.x, q.y + r, q.z), 5, 3); return; }
      for (let k = 0; k < 2; k++) branch(col, q, dir.clone().add(V(rnd(-.8, .8), rnd(-.1, .6), rnd(-.8, .8))).normalize(), len * .78, r * .7, depth - 1); };
    [1.9, 2.55, 3.14, 3.75, 4.4].forEach((g, i) => { const h = i === 2 ? .2 : .15; branch(CORAL[i % 4], at(g, .9, 0), V(0, 1, 0), h, .028, 2); for (let k = 0; k < 3; k++) { const p = at(g + rnd(-.25, .25), rnd(.86, .93), .02); blob(a, CORAL[(i + 1) % 4], rnd(.03, .05), 1, .8, 1, p.x, p.y, p.z); } });
    // a coral stalk down to the sea bed, a rock elsewhere
    cyl(a, 0x9a5f55, .13, .19, 3.4, 10, 0, -2.03, 0, 0, 0, 0, 1, true);
    for (let i = 0; i < 14; i++) { const y = -.45 - i * .22, g = i * 2.4; rod(a, CORAL[i % 4], at(g, .14, y), at(g, .3, y + .14), .03, 5, 1); ball(a, CORAL[i % 4], .04, at(g, .3, y + .14), 5, 3, 1); }
    for (let i = 0; i < 7; i++) { const p = at(i / 7 * TAU, rnd(.2, .34)); blob(a, 0x6f5a50, rnd(.09, .16), 1, .6, 1, p.x, .04, p.z, 3); }
    rock(a, 0x6f5a50, 0x8a5a58, .66, .72, -.33);
  };

  // orbit: a hovering hexagon of dark deck plates, one narrow light ring, a small thruster underneath; no post, nothing stands on the ground
  BUILD.orbit = (a, b, c) => {
    const DARK = 0x2a2f3a, EDGE = 0x6a7282, SEAM = 0x0c0e12;
    deck(b, .86, Y0, 6, 6, (x, z) => C(0x424a58).multiplyScalar(.75 + .4 * noise(x * 1.9, z * 1.7)));
    for (let i = 0; i < 6; i++) { const g = i / 6 * TAU, h = (i + 1) / 6 * TAU;
      line(a, SEAM, at(g, .12), at(g, .84), .007, Y0 + .001); line(a, SEAM, at(g, .42), at(h, .42), .007, Y0 + .0012); }
    lathe(a, [[.86, Y0], [.9, .022], [.96, .022], [1, .004], [1, -.075], [.9, -.11], [.45, -.2], [.26, -.23]], 6, (i, k) => k === 1 || k === 3 ? EDGE : DARK);
    hoop(c, 0x7fd8ff, .72, Y0 + .004, .009);
    lathe(c, [[1.004, -.01], [1.004, -.064]], 6, 0x3f9ac8);
    cyl(a, EDGE, .2, .27, .11, 12, 0, -.28, 0);
    lathe(c, [[.24, -.338], [0, -.338]], 12, 0x3a9ad0);
  };

  // ---------------------------------------------------------------- materials
  const uni = { uBeat: { value: 0 }, uTime: { value: 0 } };
  const DITHER = 'if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= vSicht) discard;';   // screen door, for the camera's soft fade
  const HOOK = `attribute float aKind, aTief, aSicht; varying float vSicht;`, MOVE = `
    vSicht = aSicht;
    if (aKind > .5) { bool fest = aTief >= 0.;
      if (aKind > 1.5 && aKind < 2.5) { if (fest) transformed = vec3(0.); }
      else if (!fest) transformed = vec3(0.);
      else if (aKind > 2.5) transformed.y -= aTief;
      else transformed.y = max(transformed.y, -aTief); }`;
  const solid = ([role, opt, rough, metal]) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => { sh.vertexShader = HOOK + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + MOVE);
      sh.fragmentShader = 'varying float vSicht;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  ' + DITHER); };
    m.customProgramCacheKey = () => 'podest';
    window.STOFF?.auf(m, role, { objekt: true, ...opt }); return m; };
  const glow = () => new THREE.ShaderMaterial({ uniforms: { ...uni, uCol: { value: C(0xffffff) } }, vertexColors: true, transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    vertexShader: `${HOOK} attribute vec2 aEck; attribute vec3 aFx; uniform float uTime; varying vec3 vC; varying vec2 vE; varying vec2 vF;
      void main(){ vec3 transformed = position; ${MOVE} float mode = aFx.x, life = 0.;
        if (mode > .5) { life = fract(uTime * (mode > 1.5 ? .55 : .16) + aFx.y);
          transformed.y += life * aFx.z * (mode > 1.5 ? 2.2 : 5.); transformed.x += sin(life * 5. + aFx.y * 20.) * aFx.z * .35; }
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(transformed, 1.);
        if (mode > .5) mv.xy += aEck * aFx.z * length(instanceMatrix[0].xyz) * (mode > 1.5 ? 1. - .6 * life : .5 + 1.4 * life);
        vC = color; vE = aEck; vF = vec2(mode, life); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vSicht; uniform vec3 uCol; uniform float uBeat; varying vec3 vC; varying vec2 vE; varying vec2 vF;
      void main(){ if (vF.x < .5) { gl_FragColor = vec4(uCol * vC * (.95 + .2 * sin(uBeat * .7854)), 1.) * vSicht; return; }
        float r = max(0., 1. - length(vE)), f = smoothstep(0., .15, vF.y) * (1. - vF.y);
        if (vF.x > 1.5) gl_FragColor = vec4(vC * r * r * f * 1.6, 0.) * vSicht;                        // flame: adds light
        else { float a = r * r * f * .5; gl_FragColor = vec4(vC * a, a) * vSicht; } }` });

  // structure, surface and light of every set; lit: does the light take the chapter's colour
  const LOOK = {
    club: { a: ['stahl', { meter: 2.2, farbe: 0, staerke: .55, normal: .5 }, .42, .55], b: ['riffel', { meter: 2.4, farbe: 0, staerke: .7, normal: 1.6 }, .48, .5], lit: true },
    dachgarten: { a: ['nussbaum', { meter: 2.2, farbe: 0, staerke: .65, normal: .9 }, .8, .03], b: ['corduroy', { meter: 1.4, farbe: 0, staerke: .45, normal: .8 }, .92, 0], lit: false },
    trommeln: { a: ['fels', { meter: 3.4, farbe: .25, staerke: .9, normal: 1.4 }, .9, .03], b: ['moos', { meter: 1.3, farbe: .4, staerke: .8, normal: 1.3 }, .95, 0], lit: false },
    maschinen: { a: ['rost', { meter: 3, farbe: .3, staerke: .8, normal: 1 }, .6, .4], b: ['stahl', { meter: 2.4, farbe: 0, staerke: .6, normal: .6 }, .42, .55], lit: false },
    flut: { a: ['glazed_ceramic', { meter: 2.6, farbe: 0, staerke: .45, normal: .7 }, .35, .08], b: ['nassbeton', { meter: 2.2, farbe: 0, staerke: .6, normal: 1 }, .45, .05], lit: true },
    orbit: { a: ['stahl', { meter: 2.2, farbe: 0, staerke: .55, normal: .5 }, .46, .55], b: ['riffel', { meter: 2.4, farbe: 0, staerke: .45, normal: 1 }, .55, .45], lit: false },
  };

  const geom = (bn, tief, sicht) => { const g = new THREE.BufferGeometry(), at3 = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    for (let i = 1; i < bn.pos.length; i += 3) bn.pos[i] *= 1.25;          // the platform is scaled .8 in height
    at3('position', bn.pos, 3); at3('normal', bn.nor, 3); at3('color', bn.col, 3); at3('aKind', bn.kind, 1); at3('aEck', bn.eck, 2); at3('aFx', bn.fx, 3); g.setAttribute('aTief', tief); g.setAttribute('aSicht', sicht); return g; };
  const made = {};
  const make = (name, parent) => {
    const L = LOOK[name], a = bin(), b = bin(), c = bin(); seed = 7; BUILD[name](a, b, c);
    const tief = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); tief.setUsage(THREE.DynamicDrawUsage);
    const sicht = new THREE.InstancedBufferAttribute(new Float32Array(MAX).fill(1), 1); sicht.setUsage(THREE.DynamicDrawUsage);
    const mats = [solid(L.a), solid(L.b), glow()];
    const meshes = [a, b, c].map((bn, k) => { const m = new THREE.InstancedMesh(geom(bn, tief, sicht), mats[k], MAX);
      m.name = 'tanzpodest'; m.count = 0; m.visible = false; m.frustumCulled = false; m.receiveShadow = k < 2; if (k === 2) m.renderOrder = 14; parent.add(m); return m; });
    return made[name] = { meshes, tief, sicht, lit: L.lit, col: mats[2].uniforms.uCol.value, n: 0, tris: (a.pos.length + b.pos.length + c.pos.length) / 9 };
  };

  // ---------------------------------------------------------------- per frame
  const slot = [], dummy = new THREE.Object3D();
  // the two places beside the booth are not free in every set: [x, z, radius, height if not the usual] per side, searched against boxes, pult, rails, stool,
  // sofa, braziers; in the machine set they stand high on their posts, above the gauge boards at the front corners
  const PLATZ = { club: [[-16, 5.25, 3.3], [15.5, 5, 3]], dachgarten: [[-15.75, 3.75, 2.7], [13, 8.25, 2.4]], trommeln: [[-20, 4.5, 3.6], [19.5, 4.25, 3.3]],
    maschinen: [[-14.5, 4.5, 3, 8.4], [14.5, 4.5, 3, 8.4]], flut: [[-16, 5.25, 3.6], [16.25, 5.25, 3.6]],
    orbit: [[-14.5, 2.5, 3, 9.6], [14.5, 2.5, 3, 9.6]] };        // they hover above the arcade machines
  // the build is chosen while the platform is still down, so nothing swaps under a dancer's feet
  const wahl = (i, up) => { const now = window.UMBAU?.jetzt, s = slot[i] ||= { name: null, seen: 0 };
    if (!s.name || up < .05 || performance.now() - s.seen > 500) s.name = LOOK[now] ? now : null;
    s.seen = performance.now(); return Q.get('podest') === '0' ? null : s.name; };
  const P = window.PODESTE = { an: false, made,
    ort(i, x, z, r, up) { const n = wahl(i, up); return n && z === 5 && Math.abs(x) === 15 ? PLATZ[n][x < 0 ? 0 : 1] : null; },
    leer() { P.an = false; for (const k in made) { const t = made[k]; t.n = 0; for (const m of t.meshes) { m.count = 0; m.visible = false; } } },
    setze(i, x, y, z, r, up, parent, sicht = 1) {
      const name = wahl(i, up); if (!name) return false;
      const t = made[name] || make(name, parent), n = t.n++; if (n >= MAX) return true;
      const sy = r * .8 * up, py = y - (1 - up) * r * 1.6, ring = Math.hypot(x, z);
      dummy.position.set(x, py, z); dummy.scale.set(r * (.3 + .7 * up), sy, r * (.3 + .7 * up));
      dummy.rotation.set(0, ring > 25 && z > -60 ? Math.atan2(-x, -z) : 0, 0); dummy.updateMatrix();     // on the circle the rail is away from the stage
      // on the island the post ends on the ground (in geometry units); beyond its rim a rock carries it
      t.tief.array[n] = ring < 29 ? Math.max(0, py) / sy : -1; t.tief.needsUpdate = true;
      t.sicht.array[n] = sicht; t.sicht.needsUpdate = true;
      for (const m of t.meshes) { m.setMatrixAt(n, dummy.matrix); m.instanceMatrix.needsUpdate = true; m.count = n + 1; m.visible = true; }
      P.an = true; return true;
    } };
  updaters.push(t => {
    uni.uTime.value = t; uni.uBeat.value = window.STREAM?.beat?.() ?? t * 2;
    const F = window.UMBAU?.farben; if (F) for (const k in made) if (made[k].lit) made[k].col.copy(F.a);
  });
}
