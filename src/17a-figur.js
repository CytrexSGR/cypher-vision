// Cypher Vision · 17a-figur (classic script, before 17b-publikum): the close-up body of a guest. window.FIGUR.bau(det) -> geometry,
// det 0 = closest (hands with fingers, face), 1 = a step further away (same shapes, fewer segments). Same 17-bone skeleton as 17b.
// Attributes: aSkin (bone, bone, weight) · aTM (tint, who wears it, sway) · aM1, aM2 (the offsets to the broad and the soft body type).
// tint: 0 top 1 skin 2 hair 3 trousers 4 shoe 5 sole 6 second colour 7 glow 8 dark 9 sleeve 10 shin 11 eye white 12 lip 13 trim 14 pupil (blinks)
{
  const PI = Math.PI, TAU = PI * 2, { clamp, smoothstep: smooth, lerp } = THREE.MathUtils;
  const F = { cap: 1, hood: 2, long: 4, bun: 8, afro: 16, robot: 32, alien: 64, human: 128, wide: 256, slim: 512, vest: 1024, skirt: 2048, cup: 4096, stick: 8192, phones: 16384, pack: 32768 };
  // body types: shoulders, waist, hips, limbs
  const TYPES = [{ sh: 1, wa: 1, hip: 1, lim: 1, bust: 0 }, { sh: 1.13, wa: .96, hip: .94, lim: 1.16, bust: -.004 }, { sh: .9, wa: 1.13, hip: 1.17, lim: 1.04, bust: .014 }];

  const HEAD = .11;
  function make(det, T) {
    const P = [], N = [], S = [], TM = [], I = [], fine = !det;
    const n = (hi, lo) => fine ? hi : lo;
    const push = (pts, idx, tint, mask, skin, sway) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals();
      const nr = g.attributes.normal, first = P.length / 3;
      for (const i of idx) I.push(first + i);
      for (let i = 0; i < pts.length / 3; i++) { const x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2];
        const sk = skin(y, x), k = 1 - HEAD * ((sk[0] === 4 ? 1 - sk[2] : 0) + (sk[1] === 4 ? sk[2] : 0));
        P.push(x * k, 1.52 + (y - 1.52) * k, z * k); N.push(nr.getX(i), nr.getY(i), nr.getZ(i)); TM.push(tint, mask, sway ? sway(y, x, z) : 0); S.push(...sk); }
    };
    const one = b => () => [b, b, 0];
    const join = (b0, b1, y, soft) => yy => [b0, b1, smooth(yy, y - soft, y + soft)];     // b0 below y, b1 above
    // a surface from rows of a closed or open ring: at(row, a) -> [x, y, z]; a runs from a0 to a1
    const surf = (rows, seg, at, tint, mask, skin, o = {}) => {
      const closed = o.a0 === undefined, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, m = closed ? seg : seg + 1, pts = [], idx = [];
      for (let r = 0; r < rows; r++) for (let i = 0; i < m; i++) pts.push(...at(r, a0 + (a1 - a0) * i / seg));
      for (let r = 0; r < rows - 1; r++) for (let i = 0; i < seg; i++) { const a = r * m + i, b = r * m + (i + 1) % m, c = a + m, d = b + m; if (o.flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
      for (const [r, want] of [[0, o.bottom], [rows - 1, o.top]]) if (want) { let cx = 0, cy = 0, cz = 0; for (let i = 0; i < m; i++) { cx += pts[(r * m + i) * 3]; cy += pts[(r * m + i) * 3 + 1]; cz += pts[(r * m + i) * 3 + 2]; }
        const k = pts.length / 3; pts.push(cx / m, cy / m, cz / m);
        for (let i = 0; i < seg; i++) { const a = r * m + i, b = r * m + (i + 1) % m; if ((r > 0) !== !!o.flip) idx.push(k, a, b); else idx.push(k, b, a); } }
      push(pts, idx, tint, mask, skin, o.sway);
    };
    // rings: [y, cx, cz, rx, rz], bottom to top; q > 2 squares the cross section a little; mod(a, y) scales the radius
    const loft = (rings, seg, tint, mask, skin, o = {}) => {
      const up = rings[rings.length - 1][0] > rings[0][0], R = up ? rings : rings.slice().reverse(), q = 2 / (o.q || 2), sq = v => Math.sign(v) * Math.pow(Math.abs(v), q);
      surf(R.length, seg, (r, a) => { const [y, cx, cz, rx, rz] = R[r], k = o.mod ? o.mod(a, y, r) : 1; return [cx + sq(Math.sin(a)) * rx * k, y + (o.dy ? o.dy(a, y, r) : 0), cz + sq(Math.cos(a)) * rz * k]; },
        tint, mask, skin, { a0: o.a0, a1: o.a1, sway: o.sway, top: o.top, bottom: o.bottom });
    };
    const blob = (x, y, z, rx, ry, rz, tint, mask, bone, w, h, o = {}) =>
      surf(h + 1, w, (r, a) => { const v = -PI / 2 + PI * r / h, k = o.mod ? o.mod(a, v) : 1; return [x + Math.sin(a) * Math.cos(v) * rx * k, y + Math.sin(v) * ry * k, z + Math.cos(a) * Math.cos(v) * rz * k]; },
        tint, mask, typeof bone === 'function' ? bone : one(bone), o);
    // a tube along points [x, y, z, radius]
    const tube = (pts, seg, tint, mask, skin, o = {}) => {
      const V = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), frame = V.map((p, i) => { const d = V[Math.min(i + 1, V.length - 1)].clone().sub(V[Math.max(i - 1, 0)]).normalize();
        const u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(); return [u, d.clone().cross(u)]; });
      surf(V.length, seg, (r, a) => { const [u, v] = frame[r], R = pts[r][3]; return [V[r].x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * R, V[r].y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * R, V[r].z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * R]; },
        tint, mask, skin, { flip: false, top: o.top, bottom: o.bottom, sway: o.sway });
    };
    const box = (x, y, z, w, h, d, tint, mask, bone) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); push([...g.attributes.position.array], [...g.index.array], tint, mask, one(bone)); };

    const inflate = (r, d) => r.map(([y, x, z, rx, rz]) => [y, x, z, rx + d, rz + d]);
    // ---- torso: hips, waist, ribs, shoulders, one surface from the crotch to the neck
    const spine = y => y < 1.17 ? [0, 1, smooth(y, .98, 1.14)] : [1, 2, smooth(y, 1.17, 1.32)];
    const torso = [[.905, 0, -.004, .09 * T.hip, .07], [.93, 0, -.006, .158 * T.hip, .11 * T.hip], [.97, 0, -.004, .166 * T.hip, .114 * T.hip], [1.02, 0, 0, .148 * (T.hip + T.wa) / 2, .1 * T.wa],
      [1.09, 0, 0, .128 * T.wa, .088 * T.wa], [1.16, 0, .004, .138 * T.wa, .096 * T.wa], [1.25, 0, .008, .162, .11 + T.bust], [1.32, 0, .01, .19 * T.sh, .116 + T.bust], [1.385, 0, .002, .214 * T.sh, .106],
      [1.425, 0, -.004, .2 * T.sh, .09], [1.466, 0, -.004, .132 * T.sh, .07], [1.498, 0, 0, .062, .056]];
    const thin = (r, keep) => fine ? r : r.filter((_, i) => keep.includes(i));
    loft(thin(inflate(torso.slice(1), .009), [0, 2, 3, 5, 7, 9, 10]), n(16, 9), 0, 0, spine, { q: 2.35 });
    loft(thin(torso.slice(0, 4), [0, 1, 3]), n(16, 9), 3, 0, spine, { q: 2.35, bottom: true });
    // top: a hem that stands off and a ribbed collar
    loft(inflate([torso[1]], .016).concat(inflate([[.962, ...torso[2].slice(1)]], .014)), n(16, 9), 13, 0, spine, { q: 2.35 });
    loft([[1.477, 0, 0, .082, .07], [1.508, 0, .002, .058, .055]], n(12, 7), 13, 0, one(2));

    // ---- arms: one surface from shoulder to wrist, so elbow and shoulder bend without a seam
    for (const [s, a, t] of [[1, 5, 11], [-1, 8, 14]]) {
      const sx = .2 * T.sh - .2, L = T.lim;
      const arm = [[.89, s * (.253 + sx), .01, .025 * L, .025 * L], [.95, s * (.249 + sx), .008, .031 * L, .031 * L], [1.04, s * (.242 + sx), .004, .042 * L, .043 * L], [1.095, s * (.238 + sx), .002, .04 * L, .041 * L],
        [1.13, s * (.235 + sx), 0, .037 * L, .039 * L], [1.17, s * (.233 + sx), 0, .04 * L, .041 * L], [1.25, s * (.229 + sx), 0, .046 * L, .047 * L], [1.34, s * (.214 + sx), 0, .047 * L, .051 * L],
        [1.39, s * (.193 + sx), 0, .043 * L, .05 * L], [1.425, s * (.17 + sx), 0, .03, .038], [1.445, s * (.15 + sx), 0, .01, .02]];
      const armSkin = y => y > 1.3 ? [2, a, 1 - smooth(y, 1.39, 1.47)] : [a + 1, a, smooth(y, 1.075, 1.195)];
      loft(thin(arm, [0, 2, 4, 6, 8, 10]), n(10, 6), 9, 0, armSkin, { top: true });
      loft([[.89, s * (.253 + sx), .01, .03 * L, .03 * L], [.925, s * (.251 + sx), .009, .033 * L, .033 * L]], n(10, 6), 13, 0, one(a + 1));   // cuff
      // hand: a flat palm, four fingers loosely curled towards the leg, a thumb in front
      const hx = s * (.256 + sx), hand = one(a + 2);
      loft(thin([[.797, hx - s * .003, .012, .012, .033], [.83, hx, .012, .018, .037], [.862, hx, .011, .019, .03], [.9, s * (.253 + sx), .01, .021, .022]], [0, 1, 3]), n(8, 5), 1, 0, hand, { bottom: true });
      if (fine) for (const [dz, len] of [[.025, .058], [.008, .068], [-.009, .065], [-.026, .05]])
        tube([[hx - s * .003, .802, .012 + dz, .0095], [hx - s * .007, .802 - len * .55, .012 + dz * 1.08, .0085], [hx - s * .022, .802 - len * .93, .012 + dz * 1.1, .006]], 5, 1, 0, hand, { top: true });
      else tube([[hx - s * .003, .805, .012, .024], [hx - s * .014, .755, .012, .013]], 5, 1, 0, hand, { top: true });
      tube([[hx - s * .006, .862, .032, .014], [hx - s * .014, .83, .052, .011], [hx - s * .022, .803, .058, .007]], n(6, 4), 1, 0, hand, { top: true });

      // ---- legs: slim (hip to ankle in one surface) or wide trousers
      const hp = (T.hip + L) / 2;
      const leg = [[.09, s * .11, 0, .037, .039], [.13, s * .11, 0, .037 * L, .04 * L], [.26, s * .108, -.008, .047 * L, .052 * L], [.37, s * .107, -.012, .059 * L, .063 * L], [.445, s * .106, -.004, .051 * L, .054 * L],
        [.505, s * .105, .005, .052 * L, .056 * L], [.57, s * .104, .002, .056 * L, .061 * L], [.7, s * .1, 0, .07 * hp, .077 * hp], [.84, s * .094, -.004, .084 * hp, .091 * hp], [.93, s * .087, -.006, .084 * T.hip, .096 * T.hip], [.975, s * .08, -.004, .06, .075]];
      loft(thin(leg.slice(0, 6), [0, 2, 3, 5]), n(11, 6), 10, F.slim, y => [t + 1, t, smooth(y, .445, .565)]);
      loft(thin(leg.slice(5), [0, 2, 3, 5]), n(11, 6), 3, F.slim, y => y > .8 ? [t, 0, smooth(y, .87, .98)] : [t + 1, t, smooth(y, .445, .565)], { top: true });
      const wide = inflate([[.075, s * .12, .008, .082, .097], [.1, s * .119, .006, .079, .093], [.15, s * .117, .004, .086, .101], [.25, s * .115, 0, .082, .09], [.38, s * .113, 0, .078, .084], [.505, s * .11, .004, .072, .078],
        [.62, s * .108, 0, .079, .086], [.74, s * .103, 0, .086 * hp, .095 * hp], [.86, s * .096, -.004, .092 * hp, .105 * hp], [.94, s * .087, -.006, .092 * T.hip, .106 * T.hip], [.99, s * .078, -.004, .058, .08]], .006);
      loft(thin(wide, [0, 2, 3, 5, 7, 9, 10]), n(12, 7), 3, F.wide, y => y > .8 ? [t, 0, smooth(y, .87, .98)] : [t + 1, t, smooth(y, .43, .58)], { top: true });
      loft([[.075, s * .12, .008, .087, .103], [.11, s * .119, .006, .084, .099]], n(12, 7), 13, F.wide, one(t + 1));   // turn-up

      // ---- shoe: rounded toe, ankle collar, a sole that stands out
      const sx2 = s * .11, shoe = one(t + 2), long = (r, o) => loft(r, n(12, 7), o.tint, 0, shoe, { q: 2.5, top: o.top, bottom: o.bottom });
      long(thin([[.034, sx2, .048, .064, .136], [.06, sx2, .046, .063, .132], [.088, sx2, .03, .056, .108], [.11, sx2, .006, .048, .07], [.135, sx2, 0, .044, .052]], [0, 2, 4]), { tint: 4 });
      long([[0, sx2, .05, .064, .138], [.016, sx2, .048, .07, .146], [.036, sx2, .048, .067, .141]], { tint: 5, bottom: true });
      if (fine) tube([[sx2 - .03, .105, .062, .006], [sx2, .112, .07, .006], [sx2 + .03, .105, .062, .006]], 4, 5, 0, shoe);   // laces
    }

    // ---- neck and head: chin, jaw, cheeks, brow, skull
    loft([[1.46, 0, -.004, .058, .055], [1.5, 0, 0, .046, .045], [1.57, 0, .006, .045, .047]], n(10, 7), 1, F.human | F.alien, join(3, 2, 1.49, .03));
    const head = [[1.52, 0, .042, .022, .026], [1.535, 0, .028, .048, .056], [1.56, 0, .016, .068, .08], [1.59, 0, .01, .081, .092], [1.625, 0, .004, .09, .1], [1.66, 0, 0, .093, .105], [1.695, 0, -.004, .09, .104], [1.725, 0, -.008, .078, .092], [1.748, 0, -.01, .052, .064], [1.757, 0, -.012, .015, .02]];
    loft(thin(head, [0, 2, 3, 5, 7, 9]), n(18, 9), 1, F.human, one(4), { bottom: true, top: true });
    for (const s of [1, -1]) blob(s * .093, 1.632, -.004, .012, .029, .02, 1, F.human, 4, n(8, 5), n(5, 3));   // ears
    tube([[0, 1.652, .097, .006], [0, 1.627, .106, .009], [0, 1.612, .106, .01], [0, 1.603, .097, .004]], n(7, 4), 1, F.human, one(4));   // nose
    if (fine) {   // a friendly face: eyes with a light in them, brows, a mouth that turns up
      for (const s of [1, -1]) {
        blob(s * .034, 1.645, .095, .019, .0125, .009, 11, F.human, 4, 8, 5);
        blob(s * .033, 1.645, .1035, .0095, .0105, .0045, 14, F.human, 4, 7, 4);
        blob(s * .033 + .004, 1.649, .1082, .0028, .0028, .0015, 11, F.human, 4, 5, 3);
        tube([[s * .016, 1.67, .102, .0035], [s * .034, 1.677, .103, .0048], [s * .056, 1.67, .092, .0028]], 4, 2, F.human, one(4));
      }
      tube([[-.03, 1.585, .091, .002], [-.014, 1.576, .1015, .0052], [0, 1.575, .104, .0055], [.014, 1.576, .1015, .0052], [.03, 1.585, .091, .002]], 5, 12, F.human, one(4));
    } else for (const s of [1, -1]) blob(s * .033, 1.645, .097, .012, .009, .007, 14, F.human, 4, 5, 3);

    // ---- hair: a skull cap with a hairline and strands, then what each cut adds
    const line = a => { const f = (1 + Math.cos(a)) / 2; return f > .5 ? lerp(1.625, 1.712, smooth(f, .62, .97)) : lerp(1.565, 1.625, f * 2); };   // high at the forehead, low in the neck
    const ridge = a => 1 + .035 * Math.sin(a * 17) + .025 * Math.sin(a * 7 + 1);
    const scalp = (mask, tint, grow, top, o = {}) => surf(n(6, 4), n(18, 9), (r, a) => { const u = r / (n(6, 4) - 1), lo = line(a), y = lo + (top - lo) * Math.sin(u * PI / 2), w = Math.sqrt(Math.max(0, 1 - Math.pow((y - 1.645) / (top - 1.645 + .002), 2)));
      const k = (o.smooth ? 1 : ridge(a)) * grow * (r ? 1 : .97); return [Math.sin(a) * .098 * w * k, y, -.008 + Math.cos(a) * .11 * w * k]; }, tint, mask, one(4), { top: true });
    scalp(F.long | F.bun | F.cap, 2, 1.07, 1.782);
    // cap with a peak
    scalp(F.cap, 6, 1.15, 1.795, { smooth: true });
    surf(3, n(8, 5), (r, a) => { const d = [.085, .13, .165][r], w = [.085, .08, .055][r]; return [Math.sin(a) * w, 1.712 - r * .006 + Math.cos(a) * .006, d + Math.cos(a) * .014 * (r === 2 ? 1 : 0)]; }, 6, F.cap, one(4), { a0: -PI / 2, a1: PI / 2, flip: true });
    // hood: round the head, open in front, lying on the shoulders
    surf(n(7, 5), n(16, 9), (r, a) => { const u = r / (n(7, 5) - 1), v = -.62 + u * (PI / 2 + .55), k = 1 + .04 * Math.sin(a * 6 + r * 2); return [Math.sin(a) * Math.cos(v) * .126 * k, 1.645 + Math.sin(v) * .148, -.022 + Math.cos(a) * Math.cos(v) * .138 * k]; }, 0, F.hood, one(4), { a0: .72, a1: TAU - .72 });
    loft([[1.36, 0, -.042, .2 * T.sh, .12], [1.45, 0, -.04, .155, .115], [1.56, 0, -.04, .1, .1]], n(14, 8), 0, F.hood, one(2), { a0: .9, a1: TAU - .9 });
    loft([[1.4, 0, -.09, .02, .015], [1.47, 0, -.11, .085, .05], [1.53, 0, -.085, .07, .04]], n(9, 6), 13, F.hood, one(2));   // the hood's own sack
    // long hair: locks down the back and beside the face
    const locks = fine ? [[2.0, 1.33], [2.45, 1.29], [2.85, 1.31], [PI, 1.27], [3.45, 1.31], [3.85, 1.29], [4.3, 1.33], [1.45, 1.4], [TAU - 1.45, 1.4]] : [[2.2, 1.32], [PI, 1.28], [4.1, 1.32], [1.5, 1.4], [TAU - 1.5, 1.4]];
    for (const [a, end] of locks) { const sx = Math.sin(a), cz = Math.cos(a), side = Math.abs(cz) < .3, p = (y, r, th) => [sx * r, y, -.012 + cz * r - (side ? .015 : 0), th];
      tube([p(1.735, .075, .02), p(1.66, .112, .032), p(1.55, .11, .034), p((1.55 + end) / 2, .122, .027), p(end, .108, .006)], n(7, 4), 2, F.long,
        y => [2, 4, smooth(y, 1.42, 1.56)], { sway: y => smooth(y, 1.62, end) }); }
    // bun and two braids
    blob(0, 1.775, -.06, .058, .052, .058, 2, F.bun, 4, n(12, 8), n(8, 5), { mod: (a, v) => 1 + .07 * Math.sin(a * 5 + v * 8) });
    for (const s of [1, -1]) { const k = fine ? 11 : 5; tube(Array.from({ length: k }, (_, i) => { const u = i / (k - 1); return [s * (.09 + .03 * u), 1.62 - .31 * u, -.005 + .2 * u - .04 * u * u, (.024 - .009 * u) * (i % 2 ? 1.22 : .82)]; }),
      n(6, 4), 2, F.bun, y => [2, 4, smooth(y, 1.4, 1.55)], { sway: y => smooth(y, 1.56, 1.32), top: true }); }
    // afro: a full, uneven ball
    blob(0, 1.725, -.028, .158, .14, .152, 2, F.afro, 4, n(20, 11), n(13, 7), { mod: (a, v) => 1 + .05 * Math.sin(a * 9) * Math.sin(v * 9) + .03 * Math.sin(a * 4 + v * 13) });

    // ---- the two friendly guests
    loft([[1.54, 0, 0, .07, .065], [1.575, 0, 0, .115, .105], [1.72, 0, 0, .115, .105], [1.755, 0, 0, .07, .065]], n(14, 8), 6, F.robot, one(4), { q: 3.4, top: true, bottom: true });
    box(0, 1.655, .108, .15, .045, .012, 7, F.robot, 4); box(0, 1.8, 0, .012, .09, .012, 5, F.robot, 4); blob(0, 1.855, 0, .022, .022, .022, 7, F.robot, 4, 6, 4);
    blob(0, 1.665, 0, .122, .13, .112, 1, F.alien, 4, n(16, 10), n(10, 7));
    for (const s of [1, -1]) { blob(s * .048, 1.66, .104, .034, .022, .014, 8, F.alien, 4, 8, 4); tube([[s * .05, 1.77, 0, .006], [s * .068, 1.85, 0, .004]], 4, 1, F.alien, one(4)); blob(s * .068, 1.862, 0, .018, .018, .018, 7, F.alien, 4, 6, 4); }

    // ---- clothes over the body
    // open jacket: a shell with a gap in front, lapels, a band at the hem
    const jacket = inflate(torso.slice(1, 11), .03);
    loft(thin(jacket, [0, 2, 3, 5, 7, 9]), n(15, 9), 6, F.vest, spine, { q: 2.35, a0: .42, a1: TAU - .42 });
    loft(inflate([torso[1]], .037).concat(inflate([[.965, ...torso[2].slice(1)]], .036)), n(15, 9), 13, F.vest, spine, { q: 2.35, a0: .42, a1: TAU - .42 });
    for (const s of [1, -1]) surf(4, 1, (r, a) => { const [x, y, z, w] = [[.055, 1.482, .085, .012], [.078, 1.41, .14, .042], [.072, 1.33, .155 + T.bust, .026], [.068, 1.2, .147, .004]][r]; return [s * (x + (a ? w : 0)), y, z - (a ? .008 : 0)]; }, 13, F.vest, spine, { a0: 0, a1: 1, flip: s > 0 });
    // skirt over the trousers: pleats, swinging
    loft([[.64, 0, 0, .245 * T.hip, .185 * T.hip], [.76, 0, 0, .215 * T.hip, .158 * T.hip], [.9, 0, -.004, .197 * T.hip, .146 * T.hip], [.966, 0, -.004, .166 * T.hip + .032, .114 * T.hip + .032], [1.02, 0, 0, .15 * (T.hip + T.wa) / 2 + .022, .106 * T.wa + .022]],
      n(20, 11), 6, F.skirt, one(0), { q: 2.35, mod: (a, y) => 1 + .07 * Math.sin(a * 10) * smooth(y, .98, .66), sway: y => smooth(y, .98, .64) });

    // ---- things in hands and on backs
    const cx = -.262 - (.2 * T.sh - .2);
    loft([[.79, cx, .09, .027, .027], [.9, cx, .09, .038, .038]], n(10, 7), 5, F.cup, one(10), { top: true, bottom: true });
    box(-cx, .9, .06, .018, .24, .018, 7, F.stick, 7);
    const band = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI; band.push([Math.cos(a) * .116, 1.66 + Math.sin(a) * .122, -.008, .01]); }
    tube(band, 4, 8, F.phones, one(4));
    for (const s of [1, -1]) blob(s * .112, 1.64, -.008, .03, .046, .042, 6, F.phones, 4, 9, 5);
    loft([[1.14, 0, -.15, .06, .03], [1.18, 0, -.175, .115, .068], [1.34, 0, -.18, .12, .072], [1.42, 0, -.155, .075, .045]], n(10, 7), 6, F.pack, one(2), { q: 2.8, top: true, bottom: true });
    for (const s of [1, -1]) tube([[s * .09, 1.38, -.14, .014], [s * .115, 1.475, -.02, .016], [s * .12, 1.4, .132, .016], [s * .122, 1.28, .15, .015], [s * .15, 1.17, .08, .012]], 4, 8, F.pack, one(2));
    return { P, N, S, TM, I };
  }

  function bau(det) {
    const [a, b, c] = TYPES.map(T => make(det, T)), g = new THREE.InstancedBufferGeometry();
    g.setIndex(a.I); const at = (name, v, size) => g.setAttribute(name, new THREE.Float32BufferAttribute(v, size));
    at('position', a.P, 3); at('normal', a.N, 3); at('aSkin', a.S, 3); at('aTM', a.TM, 3);
    at('aM1', b.P.map((v, i) => v - a.P[i]), 3); at('aM2', c.P.map((v, i) => v - a.P[i]), 3);
    return g;
  }
  // how many triangles one figure really shows, by what it wears
  const zahl = (g, feat) => { const tm = g.attributes.aTM, I = g.index.array; let n = 0; for (let i = 0; i < I.length; i += 3) { const m = tm.getY(I[i]); if (!m || m & feat) n++; } return n; };
  window.FIGUR = { bau, zahl, F, HEAD };
}
