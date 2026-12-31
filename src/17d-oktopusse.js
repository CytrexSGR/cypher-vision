// Cypher Vision · 17d-oktopusse (classic script, after 16u and 17b): the dancing public of the sea set 'flut'.
// An octopus has no bones: each of its eight arms is a spline of six control points, computed here and read by the vertex shader from a data
// texture (one row per animal). The dances come from the human crowd (the loops of 17b, read from its source, and the captured loops in
// media/tanz_skelett.json): two arms follow the hands, two the feet (they carry and step, the suckers hold the ground), four swing
// against them, late. Hips and chest drive the mantle. Control point i samples the dance i*LAG beats late, so every bend runs base to tip.
// window.OKTOPUSSE: liste(), taenze(), regie(on), gruppe(name) like PUBLIKUM; halt = beat freezes time, zeig(beat) writes one frame (tests).
// strict and wrapped: a block function would otherwise leak as a global and replace the loop's own `frame`
if (window.UMBAU) (() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, D2R = PI / 180, { clamp, lerp, smoothstep: smooth } = THREE.MathUtils;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const FR = 64, BEATS = 8, LAG = .09, PTS = 6, W = 56, REST_HIP = .95;

  // ---------------------------------------------------------------- the human dances, reduced to what an octopus reads
  // per frame: hip(3) hand L(3) hand R(3) foot L(3) foot R(3) yaw pitch roll = 18 numbers
  const F = 18, J = [[0, .95, 0], [0, 1.08, 0], [0, 1.24, 0], [0, 1.46, 0], [0, 1.52, 0]];
  for (const s of [1, -1]) J.push([s * .2, 1.41, 0], [s * .235, 1.13, 0], [s * .255, .87, .01]);
  for (const s of [1, -1]) J.push([s * .095, .93, 0], [s * .105, .505, 0], [s * .11, .085, 0]);
  const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
  const JP = J.map(p => V(...p)), Qw = J.map(() => new THREE.Quaternion()), Pw = J.map(() => V()), Ql = J.map(() => new THREE.Quaternion()), E = new THREE.Euler(), tv = V();
  function fk(hip) {
    Qw[0].copy(Ql[0]); Pw[0].copy(hip);
    for (let b = 1; b < 17; b++) { const p = PARENT[b]; Pw[b].copy(JP[b]).sub(JP[p]).applyQuaternion(Qw[p]).add(Pw[p]); Qw[b].copy(Qw[p]).multiply(Ql[b]); }
  }
  const out = (d, o, hands, feet) => {
    d.set([Pw[0].x, Pw[0].y, Pw[0].z], o);
    hands.forEach((h, i) => d.set([h.x, h.y, h.z], o + 3 + i * 3)); feet.forEach((f, i) => d.set([f.x, f.y, f.z], o + 9 + i * 3));
    E.setFromQuaternion(Qw[4], 'YXZ'); const hy = E.y, hx = E.x; E.setFromQuaternion(Qw[0], 'YXZ'); d.set([E.y + (hy - E.y) * .4, hx, E.z], o + 15);
  };
  const HIP = V(), FOOT = [V(), V()];
  function bakeClip(clip) {                                    // a loop of 17b: pose parameters, the same reading as its solve()
    const d = new Float32Array(FR * F);
    for (let f = 0; f < FR; f++) { const p = clip(f / FR * BEATS); if (p.hy < 0 && !p.sit) p.hy *= .45;
      const rot = (b, x, y, z) => Ql[b].setFromEuler(E.set(x, y, z, 'XYZ'));
      Ql[0].setFromEuler(E.set(0, p.yaw, p.roll, 'YXZ')); rot(1, ...p.spine); rot(2, ...p.chest); rot(3, ...p.head.map(v => v * .4)); rot(4, ...p.head.map(v => v * .6));
      for (const [i, b, s] of [[0, 5, 1], [1, 8, -1]]) { const [fw, side, el] = p.a[i]; rot(b, -fw, 0, s * side); rot(b + 1, -el * .92, 0, -s * el * .12); rot(b + 2, -el * .08, 0, 0); }
      fk(HIP.set(p.hx, REST_HIP + p.hy, p.hz));
      const c = Math.cos(p.yaw), sn = Math.sin(p.yaw);
      p.f.forEach(([dx, dy, dz], i) => { const lx = (i ? -1 : 1) * (.11 + dx); FOOT[i].set(lx * c + dz * sn, .085 + dy, -lx * sn + dz * c); });
      out(d, f * F, [Pw[7], Pw[10]], FOOT);
    }
    return { d, n: FR, per: BEATS };
  }
  function bakeMocap(l) {                                      // a captured loop: {knochen, loops} as in media/tanz_skelett.json
    const d = new Float32Array(l.frames * F);
    for (let f = 0; f < l.frames; f++) { for (let b = 0; b < 17; b++) Ql[b].fromArray(l.quat[f], b * 4);
      fk(HIP.fromArray(l.hip[f])); out(d, f * F, [Pw[7], Pw[10]], [Pw[13], Pw[16]]); }
    return { d, n: l.frames, per: l.beats || BEATS };
  }

  // loops by name; 17b keeps its clips private, so they are read from its source (one place for the choreography)
  const NAMES = { nicken: 0, twostep: 1, schultern: 2, huefte: 3, arm: 4, skank: 5, drehung: 6, sprung: 7, licht: 8, spannung: 9, gang: 10 };
  const LOOPS = {};
  const loadClips = async () => {
    try {
      const src = await (await fetch('src/17b-publikum.js')).text(), m = src.match(/const off = [\s\S]*?\n {2}\];/);
      const CLIPS = new Function('smooth', 'PI', 'TAU', 'V', m[0] + '\n return CLIPS;')(smooth, PI, TAU, V);
      for (const [name, i] of Object.entries(NAMES)) if (CLIPS[i]) LOOPS[name] = bakeClip(CLIPS[i]);
    } catch (e) { console.warn('oktopus clips', e.message); }
  };
  const mocapNames = [];
  const loadMocap = async () => {
    try { const r = await fetch('media/tanz_skelett.json'); if (!r.ok) return;
      for (const l of (await r.json()).loops || []) if (l.frames > 1 && l.quat?.length === l.frames) { if (!LOOPS[l.name]) mocapNames.push(l); LOOPS[l.name] = bakeMocap(l); }
      else if (l.frames > 1 && l.quat?.length === l.frames * 17 * 4) { if (!LOOPS[l.name]) mocapNames.push(l);
        LOOPS[l.name] = bakeMocap({ ...l, quat: Array.from({ length: l.frames }, (_, f) => l.quat.slice(f * 68, f * 68 + 68)) }); }
    } catch (e) { console.warn('oktopus mocap', e.message); }
  };
  // the crowd's shared steps (17b TANZPLAN): the same loop, the same moment, half time from 148 a minute
  let steps = null;
  const loadSteps = async () => {
    try { const d = await window.TANZPLAN?.hole(); if (!d || d === steps) return; steps = d;
      for (const l of d.loops)
        LOOPS[l.name] = { ...bakeMocap({ ...l, quat: Array.from({ length: l.frames }, (_, f) => l.quat.slice(f * 68, f * 68 + 68)) }), schritt: true };
    } catch (e) { console.warn('oktopus steps', e.message); }
  };
  let rate = 1;
  const stepName = beat => { const n = window.TANZPLAN?.name(beat); return LOOPS[n]?.schritt ? n : null; };
  const timeOf = (move, q, beat) => (LOOPS[move]?.schritt ? window.TANZPLAN.zeit(move, beat, rate) : beat) - q.delay;
  loadClips(); loadMocap(); loadSteps(); setInterval(loadMocap, 120000); setInterval(loadSteps, 120000);

  const sample = (loop, beat, o) => {
    const x = (((beat % loop.per) + loop.per) % loop.per) / loop.per * loop.n, a = x | 0, k = x - a, i = (a % loop.n) * F, j = ((a + 1) % loop.n) * F, d = loop.d;
    for (let n = 0; n < F; n++) { let u = d[i + n], v = d[j + n]; if (n === 15) { if (v - u > PI) v -= TAU; if (u - v > PI) v += TAU; } o[n] = u + (v - u) * k; }
    return o;
  };

  // an animal's arms ask for the same moments again and again: keep the last few
  const CN = 16, cL = new Array(CN), cT = new Float64Array(CN), cV = Array.from({ length: CN }, () => new Float32Array(F)); let cI = 0;
  const at = (loop, beat) => { for (let j = 0; j < CN; j++) if (cT[j] === beat && cL[j] === loop) return cV[j]; cI = (cI + 1) % CN; cL[cI] = loop; cT[cI] = beat; return sample(loop, beat, cV[cI]); };

  // ---------------------------------------------------------------- the eight arms and how a move places them (figure units, ground at 0)
  // angle round the body (0 = front, + = its left side) and role
  const ARM = [[24, 'fuss', 0], [-24, 'fuss', 1], [72, 'hand', 0], [-72, 'hand', 1], [118, 'mit', 1], [-118, 'mit', 0], [160, 'mit', 1], [-160, 'mit', 0]]
    .map(([a, role, side]) => ({ a: a * D2R, sa: Math.sin(a * D2R), ca: Math.cos(a * D2R), role, side }));
  const S = new Float32Array(F), S2 = new Float32Array(F);
  const baseY = hipY => .52 + (hipY - REST_HIP) * 2.2;                         // the bounce of the hips, larger than life
  const set3 = (p, i, x, y, z) => { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; };
  const bez = (a, b, c, d, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d; };
  // one control point of a free reaching arm: from the root along a soft curve to the hand h, the last third curls
  function reach(arm, i, root, h, droop, curl, o) {
    const { sa, ca } = arm, u = [0, .14, .36, .62, .86, 1][i];
    const bx = root[0] + sa * .42, by = root[1] - droop, bz = root[2] + ca * .42;
    const cx = lerp(root[0], h[0], .72) + sa * .2, cy = h[1] - .2 - droop * .25, cz = lerp(root[2], h[2], .72) + ca * .2;
    let x = bez(root[0], bx, cx, h[0], u), y = bez(root[1], by, cy, h[1], u), z = bez(root[2], bz, cz, h[2], u);
    if (i === 5) { x -= sa * .14 * curl; z -= ca * .14 * curl; y += .1 * curl; }
    if (i === 4) y -= .03 * curl;
    o[0] = x; o[1] = Math.max(y, .05); o[2] = z;
  }
  const root = [0, 0, 0], hnd = [0, 0, 0], pt = [0, 0, 0];
  // a human loop onto arm k, control point i
  function dance(loop, k, i, beat, o) {
    const arm = ARM[k], { sa, ca, side, role } = arm, s = side ? -1 : 1;
    const t = beat - i * LAG - (role === 'mit' ? .45 : 0), p = at(loop, t), now = at(loop, beat - (role === 'mit' ? .2 : 0));
    const hb = baseY(now[1]); root[0] = now[0] * 2.5 + sa * .16; root[1] = hb + .1; root[2] = now[2] * 1.2 + ca * .16;
    if (role === 'fuss') {                                   // carry and step: the foot is where the arm bends down, the tip lies flat behind it
      const lift = Math.max(0, p[10 + side * 3] - .085), fx = sa * .6 + (p[9 + side * 3] - s * .11) * 2.3, fz = ca * .6 + p[11 + side * 3] * 2.3, fy = .07 + lift * 1.6, up = Math.min(1, lift * 9);
      if (i === 0) set3(pt, 0, root[0], root[1], root[2]);
      else if (i === 1) set3(pt, 0, lerp(root[0], fx, .42) + sa * .12, lerp(root[1], fy, .28), lerp(root[2], fz, .42) + ca * .12);
      else if (i === 2) set3(pt, 0, lerp(root[0], fx, .85) + sa * .1, fy + .13 + lift * .15, lerp(root[2], fz, .85) + ca * .1);
      else if (i === 3) set3(pt, 0, fx + sa * .14, fy, fz + ca * .14);
      else if (i === 4) set3(pt, 0, fx + sa * .36 + ca * s * .05, .05 + lift * 1.5, fz + ca * .36 - sa * s * .05);
      else set3(pt, 0, fx + sa * .43 + ca * s * .19, .06 + lift * .6 + .07 * (1 - up), fz + ca * .43 - sa * s * .19);
      o[0] = pt[0]; o[1] = pt[1]; o[2] = pt[2];
    } else if (role === 'hand') {
      const h = 3 + side * 3, rx = p[h] - p[0] - s * .2, ry = p[h + 1] - p[1] - (.87 - REST_HIP), rz = p[h + 2] - p[2];   // from where the hand hangs
      const up = Math.max(0, ry);
      // a raised hand stays within reach and rolls its tip outwards, no spikes
      const lift = up ? .5 * Math.tanh(up * 2) : ry * 1.6, over = Math.min(1, up * 2.5);
      hnd[0] = root[0] + sa * (.72 + up * .2) + rx * 2 + s * up * .1; hnd[1] = hb + .3 + lift + Math.abs(rx) * .6; hnd[2] = root[2] + ca * .72 + rz * 2;
      reach(arm, i, root, hnd, .2 - Math.min(.3, up * .4), 1.7 + .8 * Math.sin(PI * t / 2 + k), o);
      if (over && i > 2) { const r = [.08, .26, .5][i - 3] * over; o[0] += sa * r; o[2] += ca * r * .5; o[1] -= [0, .03, .3][i - 3] * over; }
    } else {                                                 // the other four: against the hand of the other side, late and smaller
      const h = 3 + side * 3, rx = p[h] - p[0] - s * .2, ry = p[h + 1] - p[1] + .08, rz = p[h + 2] - p[2], back = Math.abs(arm.a) > 2.4;
      const sw = Math.sin(PI * t / 2 + (side ? PI : 0) + (back ? 1.6 : 0));
      hnd[0] = root[0] + sa * (.98 + .06 * sw) - rx * .5 + ca * sw * .2; hnd[1] = (back ? .16 : .3) + Math.max(0, ry) * .75 + .13 * Math.max(0, sw); hnd[2] = root[2] + ca * (.98 + .06 * sw) - rz * .7 - sa * sw * .2;
      reach(arm, i, root, hnd, .26, .9 + .35 * sw, o);
      // with the shared steps the free arms roll a wave on the beat, root to tip
      if (loop.schritt) o[1] = Math.max(.05, o[1] + i / 5 * .42 * Math.sin(PI * beat - i * 1.1 - (back ? 1.2 : 0)));
    }
  }
  // the octopus's own moves: they place the arms directly
  const OWN = {
    welle(k, i, beat, o) {                                   // a wave runs round the circle of arms, two beats a turn
      const arm = ARM[k], t = beat - i * LAG * 1.5, ph = TAU * t / 4 - arm.a, lift = Math.pow(.5 + .5 * Math.cos(ph), 2);
      root[0] = arm.sa * .16; root[1] = .62; root[2] = arm.ca * .16;
      hnd[0] = arm.sa * (1.15 - lift * .2); hnd[1] = .1 + lift * 1.25; hnd[2] = arm.ca * (1.15 - lift * .2);
      reach(arm, i, root, hnd, .25 - lift * .2, 1 - lift * .5, o);
    },
    pirouette(k, i, beat, o) {                               // the arms fly out, trailing the turn
      const arm = ARM[k], f = ((beat % 4) + 4) % 4 / 4, spin = Math.pow(Math.sin(PI * f), 2), a = arm.a - spin * i * .17, sa = Math.sin(a), ca = Math.cos(a);
      const u = i / 5, r = .16 + u * (.95 + spin * .45); o[0] = sa * r; o[2] = ca * r;
      o[1] = Math.max(.05, lerp(.62, .06 + (i === 5 ? .12 : 0), Math.sqrt(u)) + spin * (u * u * 1.25 + .2 * u));
    },
    dach(k, i, beat, o) {                                    // all arms over the head to one roof, swaying
      const arm = ARM[k], u = i / 5, sway = .2 * Math.sin(PI * (beat - i * LAG) / 2), foot = arm.role === 'fuss';
      if (foot) return dance(LOOPS.huefte || IDLE, k, i, beat, o);
      if (arm.role === 'mit' && Math.abs(arm.a) < 2.4) return OWN.welle(k, i, beat * .5, o);   // two stay low: the roof is no cage
      const r = [.16, .7, .92, .74, .4, .12][i], y = [.62, .72, 1.35, 1.95, 2.25, 2.2][i], a = Math.sign(arm.a) * (1.75 + (Math.abs(arm.a) - 1.25) * .65);   // none of them crosses the face
      o[0] = Math.sin(a) * r + sway * u * u * 2; o[1] = y + .05 * Math.sin(PI * beat + k) * u; o[2] = Math.cos(a) * r;
    },
    moonwalk(k, i, beat, o) {                                // glides back on the two front arms, the rest held high and easy
      const arm = ARM[k];
      if (arm.role !== 'fuss') { OWN.welle(k, i, beat * .5, o); o[1] = o[1] * .6 + .45 * i / 5; return; }
      const f = (((beat - i * .04 + (arm.side ? 2 : 0)) % 4) + 4) % 4 / 4, slide = f < .5 ? lerp(.45, -.4, f * 2) : lerp(-.4, .45, smooth(f, .5, 1)), lift = f < .5 ? 0 : Math.sin(PI * (f - .5) * 2);
      const s = arm.side ? -1 : 1, x = s * .34, u = i / 5;
      o[0] = lerp(s * .1, x, Math.min(1, u * 1.6)) + s * .03 * i; o[2] = .2 + slide * Math.min(1, u * 1.7) + (i > 3 ? (i - 3) * .16 : 0);
      o[1] = i === 0 ? .62 : i === 1 ? .38 : .07 + lift * (i === 2 ? .34 : .25) + (i === 2 ? .08 : 0);
    },
  };
  function kelpArm(k, i, beat, o) {
    const arm = ARM[k], u = i / 5;
    if (arm.role === 'hand') { const s = arm.side ? -1 : 1, a = u * 6.5;
      o[0] = i < 2 ? s * .25 : Math.sin(a) * .16 * s; o[2] = i < 2 ? .12 : Math.cos(a) * .16; o[1] = [.7, 1.25, 1.65, 1.82, 1.98, 2.12][i]; return; }
    const sw = Math.sin(beat * PI / 4 - i * .8 + k), r = .16 + u * (.55 + .2 * sw) * (arm.role === 'fuss' ? .8 : 1);
    o[0] = arm.sa * r + Math.sin(beat * PI / 4 - i * .5) * .22 * u; o[2] = arm.ca * r; o[1] = .65 - u * (1 + .2 * sw) + (i === 5 ? .22 : 0) + (i === 4 ? .05 : 0);
  }
  const IDLE = { d: (() => { const d = new Float32Array(F); d.set([0, .95, 0, .25, .87, 0, -.25, .87, 0, .11, .085, 0, -.11, .085, 0]); return d; })(), n: 1, per: BEATS };
  const has = name => !!(OWN[name] || LOOPS[name] || findMocap(name));
  const findMocap = name => mocapNames.find(l => l.name === name || String(l.stil).toLowerCase().includes(String(name).toLowerCase()) || (name === 'shuffle' && /shuffle/i.test(l.stil)));
  const loopOf = name => LOOPS[name] || LOOPS[findMocap(name)?.name] || (name === 'shuffle' ? LOOPS.skank : null) || IDLE;
  const armPoint = (name, k, i, beat, o) => OWN[name] ? OWN[name](k, i, beat, o) : dance(loopOf(name), k, i, beat, o);
  // what the body does in a move: x y(base) z, yaw, pitch, roll, spring (rate of the bounce)
  function bodyOf(name, beat, o) {
    if (OWN[name]) {
      const b = Math.pow(.5 + .5 * Math.cos(TAU * beat), 2), sw = Math.sin(PI * beat / 2);
      o.x = sw * .08; o.hb = .62 - b * .09; o.z = 0; o.yaw = 0; o.pitch = b * .12 - .04; o.roll = -sw * .1; o.v = -Math.sin(TAU * beat) * .1;
      if (name === 'pirouette') { const f = ((beat % 4) + 4) % 4 / 4; o.yaw = TAU * smooth(f, .1, .9); o.hb += .25 * Math.sin(PI * f); }
      if (name === 'moonwalk') { o.hb = .6 - b * .06; o.pitch = .16; o.x = 0; }
      return o;
    }
    const loop = loopOf(name), p = sample(loop, beat, S);
    o.x = p[0] * 2.5; o.hb = baseY(p[1]); o.z = p[2] * 1.2; o.yaw = p[15]; o.pitch = p[16]; o.roll = p[17];
    const y1 = p[1], x1 = p[0]; sample(loop, beat - .14, S2); o.v = (y1 - S2[1]) * 2.2; o.turn = x1 - S2[0];
    return o;
  }

  // ---------------------------------------------------------------- the body geometry (one mesh: arms, suckers, web, head, face, things)
  // aP = (part, arm, along, across) · position = the shape's own space. parts: 0 arm 1 sucker 2 web 3 head 4 eye 5 mouth 6 siphon 7 thing on head 8 thing on arm
  const ACC = { phones: 1, hat: 2, shades: 4, stick: 8, drink: 16, tamb: 32 };
  function build(lod) {
    const P = [], N = [], A = [], M = [], I = [], near = !lod;
    const vert = (p, n, a, mask = 0, col = 0) => { P.push(...p); N.push(...n); A.push(...a); M.push(mask, col); return P.length / 3 - 1; };
    const grid = (nu, nv, at) => { const o = P.length / 3; for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) vert(...at(u / nu, v / nv));
      for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = o + v * (nu + 1) + u, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } };
    const geo = (g, a, mask = 0, col = 0) => { const p = g.attributes.position, n = g.attributes.normal, o = P.length / 3;
      for (let i = 0; i < p.count; i++) vert([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], a, mask, col);
      if (g.index) for (const i of g.index.array) I.push(o + i); else for (let i = 0; i < p.count; i++) I.push(o + i); };
    for (let k = 0; k < 8; k++) {
      grid(near ? 9 : 5, near ? 22 : 9, (u, v) => [[0, 0, 0], [0, 0, 0], [0, k, v, u * TAU]]);
      // suckers, two rows when near, getting smaller towards the tip
      const cups = near ? 13 : 5;
      for (let c = 0; c < cups; c++) for (const row of near ? [-1, 1] : [0]) {
        const t = .14 + .8 * (c + (row > 0 ? .5 : 0)) / cups;
        const g = near ? new THREE.LatheGeometry([[.02, .34], [.5, .2], [.78, .55], [1, .3], [1.05, -.2]].map(q => new THREE.Vector2(...q)), 7) : new THREE.CircleGeometry(1.1, 5).rotateX(-PI / 2).translate(0, .2, 0);
        geo(g, [1, k, t, row]);
      }
      grid(near ? 6 : 3, near ? 4 : 2, (u, v) => [[0, 0, 0], [0, 0, 0], [2, k, v, u]]);          // web to the next arm round
    }
    // head: a soft bag, round on top, leaning back, narrow neck into the arms (space: origin at the neck)
    const prof = [[0, -.16], [.2, -.13], [.31, -.02], [.335, .14], [.37, .3], [.43, .47], [.45, .63], [.42, .79], [.33, .92], [.19, 1.0], [0, 1.03]];
    const curve = new THREE.SplineCurve(prof.map(q => new THREE.Vector2(...q)));
    const headAt = (u, v) => { const q = curve.getPoint(v), a = u * TAU, back = smooth(q.y, .2, 1); return [Math.sin(a) * q.x, q.y, Math.cos(a) * q.x * (1 + .06 * back) - .16 * back * back]; };
    grid(near ? 28 : 12, near ? 22 : 9, (u, v) => { const e = .002, p = headAt(u, v), du = V(...headAt(u + e, v)).sub(V(...headAt(u - e, v))), dv = V(...headAt(u, Math.min(1, v + e))).sub(V(...headAt(u, Math.max(0, v - e))));
      const n = du.cross(dv).normalize(); if (v < .01) n.set(0, -1, 0); if (v > .99) n.set(0, 1, -.3).normalize(); return [p, [n.x, n.y, n.z], [3, 0, v, u]]; });
    for (const s of [1, -1]) geo(new THREE.SphereGeometry(1, near ? 18 : 9, near ? 14 : 7), [4, 0, 0, s]);
    geo(new THREE.TorusGeometry(.075, .016, near ? 6 : 3, near ? 14 : 6, PI * .8).rotateZ(PI * 1.1), [5, 0, 0, 0]);
    { const g = new THREE.CylinderGeometry(.085, .06, .2, near ? 12 : 6, 2, true).translate(0, .1, 0).rotateZ(-1.15).rotateY(.5); geo(g.clone().translate(.29, .12, .1), [6, 0, 0, 0]);
      if (near) geo(new THREE.TorusGeometry(.085, .022, 6, 12).rotateX(PI / 2).translate(0, .2, 0).rotateZ(-1.15).rotateY(.5).translate(.29, .12, .1), [6, 0, 0, 0]); }
    // things on the head
    const s8 = near ? 14 : 6;
    geo(new THREE.TorusGeometry(.47, .03, 5, s8 + 6, PI).translate(0, .58, -.05), [7, 0, 0, 0], ACC.phones, 1);
    for (const s of [1, -1]) { geo(new THREE.SphereGeometry(1, s8, 8).scale(.11, .165, .15).translate(s * .46, .56, -.05), [7, 0, 0, 0], ACC.phones, 2); }
    { const g = new THREE.SphereGeometry(1, near ? 40 : 14, near ? 6 : 3, 0, TAU, 0, PI / 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .14 * Math.cos(Math.atan2(x, z) * 10) * (1 - y); p.setXYZ(i, x * f * .34, y * .2, z * f * .34); } g.computeVertexNormals();
      geo(g.rotateX(-.3).rotateZ(.22).translate(.08, .97, -.14), [7, 0, 0, 0], ACC.hat, 3); }
    for (const s of [1, -1]) { geo(new THREE.CircleGeometry(.125, s8).scale(1.12, .86, 1).translate(s * .175, 0, 0), [7, 1, 0, 0], ACC.shades, 4); geo(new THREE.TorusGeometry(.128, .016, 5, s8 + 4).scale(1.12, .86, 1).translate(s * .175, 0, .002), [7, 1, 0, 0], ACC.shades, 1); }
    geo(new THREE.BoxGeometry(.09, .022, .018).translate(0, .03, 0), [7, 1, 0, 0], ACC.shades, 1);
    // things held: x = across the arm, y = out of the sucker side, z = along the arm
    geo(new THREE.CylinderGeometry(.03, .03, .55, 7).translate(0, .08, 0), [8, 2, .84, 0], ACC.stick, 5);
    geo(new THREE.CylinderGeometry(.1, .075, .24, s8), [8, 3, .8, 0], ACC.drink, 6); geo(new THREE.CylinderGeometry(.012, .012, .3, 5).rotateZ(-.3).translate(.05, .2, 0), [8, 3, .8, 0], ACC.drink, 2);
    geo(new THREE.TorusGeometry(.2, .035, 6, s8 + 6).rotateX(PI / 2), [8, 3, .82, 0], ACC.tamb, 7); geo(new THREE.CircleGeometry(.19, s8).rotateX(-PI / 2), [8, 3, .82, 0], ACC.tamb, 8);
    if (near) for (let i = 0; i < 6; i++) geo(new THREE.CylinderGeometry(.045, .045, .014, 8).translate(Math.cos(i * TAU / 6) * .2, .035, Math.sin(i * TAU / 6) * .2), [8, 3, .82, 0], ACC.tamb, 9);
    const g = new THREE.BufferGeometry(); g.setIndex(I);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aP', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 2));
    return g;
  }

  // ---------------------------------------------------------------- shaders
  const VS = `uniform highp sampler2D uD; attribute vec4 aP, aColA, aColB, aForm; attribute vec2 aM;
    varying vec3 vN, vW, vB, vA, vC2; varying vec4 vI; varying vec3 vEye; varying float vSeed;
    const float TAUc=6.2831853;
    vec4 T(int i){ return texelFetch(uD, ivec2(i, int(aColA.w+.5)), 0); }
    vec3 rotq(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
    vec3 turn(vec3 v, vec3 a, vec3 b){ vec3 c=cross(a,b); float d=max(dot(a,b), -.98); return v*d + cross(c,v) + c*dot(c,v)/(1.+d); }
    float RF=0.;
    void spline(int k, float t, out vec3 p, out vec3 d){
      float x=clamp(t,0.,1.)*5.; int i=int(min(x,4.)); float u=x-float(i); int b=k*6;
      vec3 p1=T(b+i).xyz, p2=T(b+i+1).xyz;
      vec3 p0= i>0 ? T(b+i-1).xyz : 2.*p1-p2, p3= i<4 ? T(b+i+2).xyz : 2.*p2-p1;
      vec3 a=2.*p1, bb=p2-p0, c=2.*p0-5.*p1+4.*p2-p3, e=-p0+3.*p1-3.*p2+p3;
      p=.5*(a+bb*u+c*u*u+e*u*u*u); d=normalize(.5*(bb+2.*c*u+3.*e*u*u)+vec3(0.,1e-5,0.));
    }
    // frame of arm k at t: along (d), out of the sucker side (o), across (s)
    void frame(int k, float t, out vec3 p, out vec3 d, out vec3 o, out vec3 s){
      vec3 dm, pm; spline(k,t,p,d); spline(k,.45,pm,dm);
      vec3 base=T(k*6+1).xyz-T(k*6).xyz; vec3 flat0=normalize(vec3(base.x,0.,base.z)+vec3(0.,0.,1e-4));
      o=turn(turn(vec3(0.,-1.,0.), flat0, dm), dm, d); o=normalize(o-d*dot(o,d)); s=cross(d,o);
      // a raised arm rolls over: skin outwards, cups inwards
      float w=3.14159*RF*smoothstep(.05,.4,t); o=o*cos(w)+s*sin(w); s=cross(d,o);
    }
    float rad(float t){ return aForm.y*(pow(1.-t,1.25)*.9+.1)*(1.+.25*(1.-smoothstep(0.,.25,t)))*(1.-RF*(.15+.4*smoothstep(.2,.9,t))); }
    void main(){
      int part=int(aP.x+.5), k=int(aP.y+.5); float t=aP.z;
      vec3 p=vec3(0.), n=vec3(0.,1.,0.), rest=position; vI=vec4(float(part), 0., t, aM.y); vEye=vec3(0.); vSeed=aColB.w;
      bool worn = aM.x<.5 || (int(aM.x+.5) & int(aForm.x+.5))!=0;
      vec4 H=T(48), Q=T(49), L=T(50), X=T(51);
      float hs=aForm.z, sy=H.w, sx=inversesqrt(sy);
      RF=clamp((k==2||k==3||k>5 ? X.z : 0.)+(k>1 ? X.w : 0.), 0., 1.);
      if(!worn){ gl_Position=vec4(2.,2.,2.,1.); return; }
      if(part==0){ vec3 c,d,o,s; frame(k,t,c,d,o,s); float a=aP.w, r=rad(t); vec3 rn=o*cos(a)+s*sin(a); p=c+rn*r; n=normalize(rn+d*.12);
        if(t>.999) p=c+d*r*.6; vI.y=cos(a); rest=vec3(t*2.2, sin(a)*r*3., float(k)*.37+cos(a)*.1); }
      else if(part==1){ vec3 c,d,o,s; frame(k,t,c,d,o,s); float r=rad(t), a=aP.w*.62; vec3 up=o*cos(a)+s*sin(a), side=normalize(cross(up,d));
        float z=r*(aP.w==0.?.55:.4); p=c+up*r*.96+(side*position.x+up*position.y*.55+d*position.z)*z; n=normalize(side*normal.x+up*normal.y+d*normal.z); vI.y=length(position.xz); }
      else if(part==2){ float s=aP.w, tt=t*.36*(1.-.42*sin(3.14159*s)); int k2 = k==0?2 : k==1?0 : k==2?4 : k==3?1 : k==4?6 : k==5?3 : k==6?7 : 5;
        vec3 a,b,da,db; spline(k,tt,a,da); spline(k2,tt,b,db); p=mix(a,b,s); p.y-=sin(3.14159*s)*t*.05; p=mix(p, H.xyz+vec3(0.,.02,0.), sin(3.14159*s)*(1.-t)*.12);
        n=normalize(vec3(p.x-H.x, .5, p.z-H.z)); rest=vec3(t, s*.6, float(k)); vI.y=t; }
      else {
        vec3 q=position, nn=normal;
        float ex=aForm.w;
        if(part==4){ float s=aP.w; q=position*ex; q+=vec3(s*.175, .34, .285+.02*(ex-.14)); vEye=vec3(normal.x*s, normal.y, normal.z); vI.y=s; }
        if(part==5){ q.y*=1.+X.x*1.6; q+=vec3(0., .14, .345); }
        if(part==7 && k==1) q+=vec3(0., .34, .285+ex*1.06);
        if(part==8){ vec3 c,d,o,s; frame(k,t,c,d,o,s); vec3 up=vec3(0.,1.,0.);
          vec3 side=normalize(cross(up, d)+vec3(1e-4,0.,0.)), fw=cross(side,up); p=c-o*.02+(side*position.x+up*position.y+fw*position.z); n=side*normal.x+up*normal.y+fw*normal.z; }
        else {
          q*=hs; q.xz*=sx; q.y*=sy; nn.xz/=sx; nn.y/=sy;
          p=H.xyz+rotq(Q,q); n=rotq(Q,normalize(nn));
        }
      }
      vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
      vW=w.xyz; vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*n); vB=rest; vA=aColA.rgb; vC2=aColB.rgb;
      if(part==4){ vA=aColA.rgb; vB=vec3(dot(vEye,L.xyz), dot(vEye, normalize(cross(vec3(0.,1.,0.),L.xyz))), dot(vEye, cross(L.xyz, normalize(cross(vec3(0.,1.,0.),L.xyz))))); vI.z=L.w; vI.w=X.y; }
      gl_Position=projectionMatrix*viewMatrix*w;
    }`;
  const FS = `uniform vec3 uLight, uRim, uAmb, uF1, uF2; uniform float uBeat, uDay;
    varying vec3 vN, vW, vB, vA, vC2; varying vec4 vI; varying vec3 vEye; varying float vSeed;
    float hh(vec3 p){ p=fract(p*.1031); p+=dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float a=mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x), mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x), f.y), b=mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x), mix(hh(i+vec3(0,1,1)),hh(i+1.),f.x), f.y); return mix(a,b,f.z); }
    void main(){
      int part=int(vI.x+.5), col=int(vI.w+.5);
      vec3 n=normalize(vN), v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n;
      vec3 L=normalize(vec3(-.3,.75,.6));
      float nv=clamp(dot(n,v),0.,1.), wrap=clamp(dot(n,L)*.55+.45,0.,1.), thin=0., wet=1., glow=0.;
      vec3 c, skin=vA;
      // the colour wanders softly over the skin, a few bars a round
      vec3 wp=vB*(part==3?3.2:2.1)+vSeed*7.; float m=vn(wp*.8+vec3(0.,-uBeat/20.,uBeat/27.));
      skin=mix(skin, vC2, smoothstep(.42,.68,m)*.75); skin=mix(skin, mix(uF1,uF2,smoothstep(.4,.6,vn(wp*.5+3.))), smoothstep(.55,.8,vn(wp*.65+vec3(uBeat/22.,0.,-uBeat/31.)))*.4);
      vec3 pale=mix(skin, vec3(.95,.66,.55), .72);
      if(part==0||part==2||part==3||part==6){
        float f=vn(wp*4.2), fine=vn(wp*13.);
        c=skin*(1.-.3*smoothstep(.62,.78,f))*(.92+.16*fine); c=mix(c, pale*1.1, smoothstep(.7,.82,vn(wp*7.+9.))*.45);
        if(part==0){ c=mix(c, pale, smoothstep(.35,.85,vI.y)); thin=smoothstep(.45,1.,vI.z); }
        if(part==2){ c=mix(c, pale, .25); thin=.75+.25*vI.y; }
        if(part==3){ vec2 ch=vec2(abs(vB.x)-.235, vB.y-.175); if(vB.z>.1) c=mix(c, vec3(.95,.2,.24), (1.-smoothstep(.02,.095,length(ch*vec2(1.,1.5))))*.55); c*=.88+.12*smoothstep(-.1,.3,vB.y); thin=.12; }
        if(part==6) thin=.3;
      }
      else if(part==1){ c=mix(pale*.62, pale*1.25, smoothstep(.45,.75,vI.y)); wet=.6; thin=.2; }
      else if(part==4){                                                            // eye: white, iris, pupil, two glints, lids of skin
        vec3 e=vEye; float d=vB.x, lid=vI.z, squint=vI.w;
        c=vec3(.93,.92,.9); float iris=smoothstep(.77,.8,d); c=mix(c, mix(uF1,vC2,.5)*.55+vec3(.03), iris); c=mix(c, vec3(.012,.008,.02), smoothstep(.875,.895,d)); c=mix(c, vec3(.02), iris*(1.-smoothstep(.78,.815,d))*.6);
        float gl=step(.985, dot(e, normalize(vec3(.32,.42,.85))))+.8*step(.996, dot(e, normalize(vec3(-.2,-.12,.97))));
        float top=1.02-lid*1.9 - .09*e.x*e.x, bot=-1.05+squint*.85+.35*squint*(1.-e.x*e.x);
        float isLid=max(step(top,e.y), step(e.y,bot));
        float line=max(1.-smoothstep(.0,.07,abs(e.y-top)), (1.-smoothstep(0.,.05,abs(e.y-bot)))*step(.05,squint));
        c=mix(c, skin*(.95+.2*(e.y-top)), isLid); c=mix(c, skin*.3, line);
        glow=min(1.,gl)*(1.-isLid); wet=1.2-isLid*.5;
      }
      else if(part==5){ c=skin*.16; wet=.3; }
      else { c= col==1?vec3(.03,.03,.045) : col==2?mix(uF2,vec3(.05,.3,.35),.35) : col==3?vec3(.86,.72,.62) : col==4?vec3(.012,.018,.04) : col==5?mix(uF2,vec3(.7,1.,.8),.3) : col==6?vec3(.85,.42,.08) : col==7?vec3(.45,.2,.07) : col==8?vec3(.8,.72,.55) : vec3(.75,.55,.18);
        if(col==3) c*=.7+.45*abs(sin(atan(vB.x,vB.z)*9.)); if(col==5) glow=.75; if(col==4) wet=2.2; }
      vec3 o=c*(uAmb*(.62+.38*n.y+.3*nv) + uLight*(wrap*wrap*1.05+.06));
      // wet skin: a soft and a hard highlight, a sheen of the sea at the edge
      vec3 h=normalize(L+v); float nh=max(dot(n,h),0.);
      o+=(uLight*.5+uAmb*.35)*(pow(nh,110.)*.6+pow(nh,14.)*.05)*wet;
      float edge=pow(1.-nv,2.4);
      o+=uRim*edge*.55*(.4+.6*smoothstep(-.3,.5,n.y))*wet;
      // light through the thin parts
      o+=skin*vec3(1.35,.8,.75)*(uLight*.45+uRim*.55+uAmb*.2)*thin*(.25+.75*pow(1.-nv,1.2)+.5*pow(max(dot(-v,L),0.),3.));
      o+=skin*.1*(1.-uDay);
      o=mix(o, c, glow*.85); if(part==4) o+=vec3(glow*.5);
      gl_FragColor=vec4(o,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;

  // ---------------------------------------------------------------- the figures
  const set = UMBAU.sets.flut;
  const figs = [], U = { uD: { value: null }, uBeat: { value: 0 }, uDay: { value: 1 }, uLight: { value: C(0xfff0d8) }, uRim: { value: C(0x88ccdd) }, uAmb: { value: C(0x8f939c) }, uF1: { value: UMBAU.farben.a }, uF2: { value: UMBAU.farben.b } };
  let data, tex, meshes = null, group;
  const COL = [['#e0603f', '#f29a5a'], ['#8d55c9', '#e27bb0'], ['#e8922e', '#c93e55'], ['#3fa6a0', '#7b6bd1'], ['#d94f7c', '#f3a06b'], ['#7a7fd8', '#4fc4c0']];
  // type: scale, head, arm thickness, eye, things, colour pair
  const fig = (o) => ({ x: 0, y: .16, z: 0, ry: 0, size: 2.2, head: 1, arm: .125, eye: .14, acc: 0, col: 0, seed: Math.random(), g: '', move: 'huefte', prev: null, at: -1e9, len: 1, delay: 0, mir: 1,
    body: {}, body2: {}, blink: 2 + Math.random() * 4, ...o });
  const p0 = [0, 0, 0], p1 = [0, 0, 0], qa = new THREE.Quaternion(), look = V(), camL = V(), M4 = new THREE.Matrix4(), QY = new THREE.Quaternion(), ONE = V(1, 1, 1), PV = V(), SV = V(), UP = V(0, 1, 0);

  // the sea's current: 16u's shared field, or a stand-in with the same signature until it is there
  const CALM = { at: (x, y, z, bar = STREAM.beat() / 4) => { const f = Math.pow(.5 + .5 * Math.sin(bar * PI / 4 - x * .09 - z * .05), 4), v = .2 + f * .9; return { x: .94 * v, z: .34 * v, f }; } };
  const flow = (x, z, bar) => (window.STROEMUNG || CALM).at(x, 0, z, bar);

  function pose(q, row, beat, fx) {
    const o = row * W * 4, tb = timeOf(q.move, q, beat), tp = q.prev ? timeOf(q.prev, q, beat) : tb, m = q.prev ? smooth((beat - q.at) / q.len, 0, 1) : 1;
    if (m >= 1) q.prev = null;
    const B = bodyOf(q.move, tb, q.body);
    if (q.prev) { const A = bodyOf(q.prev, tp, q.body2); for (const k of ['x', 'hb', 'z', 'pitch', 'roll', 'v']) B[k] = lerp(A[k], B[k], m); let d = B.yaw - A.yaw; d -= TAU * Math.round(d / TAU); B.yaw = A.yaw + d * m; }
    if (q.mir < 0) { B.x = -B.x; B.yaw = -B.yaw; B.roll = -B.roll; }
    if (q.calm) { B.x *= .4; B.hb = lerp(.62, B.hb, .5); B.roll *= .6; }
    const curlIn = fx.build, open = q.sitz || q.haengt ? 0 : Math.max(fx.float, fx.open), hoch = q.hoch || 0, wurf = fx.wurf || 0;
    // where the current pushes, turned into the animal's own frame
    const cur = flow(q.x, q.z), th = q.ry + B.yaw, cx = cur.x * Math.cos(th) - cur.z * Math.sin(th), cz = cur.x * Math.sin(th) + cur.z * Math.cos(th);
    const drag = q.haengt ? .3 : .1 + .2 * fx.float;
    for (let k = 0; k < 8; k++) for (let i = 0; i < PTS; i++) {
      const mk = q.mir < 0 ? k ^ 1 : k, u = i / 5, a = ARM[k];
      if (q.haengt) kelpArm(mk, i, beat + q.seed * 7, p0);
      else {
        armPoint(q.move, mk, i, tb, p0);
        if (q.prev) { armPoint(q.prev, mk, i, tp, p1); for (let n = 0; n < 3; n++) p0[n] = lerp(p1[n], p0[n], m); }
      }
      if (q.mir < 0) p0[0] = -p0[0];
      // a small ripple of its own, so no arm ever stands still
      const rip = Math.sin(TAU * (tb / 2 - u * .9) + k * 1.9) * .045 * u;
      p0[0] += a.ca * rip; p0[2] -= a.sa * rip; p0[1] += rip * .5;
      if (hoch && a.role !== 'fuss') { const w = hoch * Math.min(1, u * 2), r = [.16, .6, .78, .72, .62, .66][i], sw = Math.sin(PI * (beat - i * .2) / 2) * .15 * u;
        p0[0] = lerp(p0[0], a.sa * r + sw, w); p0[2] = lerp(p0[2], a.ca * r, w); p0[1] = lerp(p0[1], [.62, .75, 1.25, 1.7, 2.02, 2.25][i], w); }
      // the throw on the drop: a wide open V with curled tips, not six spikes straight up
      if (wurf && a.role !== 'fuss') { const w = wurf * Math.min(1, u * 2), r = [.16, .62, 1.02, 1.3, 1.42, 1.28][i];
        p0[0] = lerp(p0[0], a.sa * r, w); p0[2] = lerp(p0[2], a.ca * r, w); p0[1] = lerp(p0[1], [.62, .7, 1.02, 1.36, 1.6, 1.52][i], w); }
      // the glass stays level in front, the tambourine is shaken on the off-beat
      if (q.acc & ACC.drink && k === 3 && i) { p0[0] = [0, -.44, -.7, -.82, -.86, -.9][i]; p0[2] = [0, .16, .34, .5, .62, .7][i]; p0[1] = [0, .42, .5, .78, .98, 1.14][i] + B.hb - .6 + hoch * u * .5; }
      if (q.acc & ACC.tamb && k === 3 && i) { const hit = Math.pow(.5 - .5 * Math.cos(TAU * (beat - i * .05)), 3);
        p0[0] = [0, -.5, -.82, -.92, -.9, -.82][i] - hit * .12 * u; p0[2] = [0, .14, .3, .45, .56, .62][i]; p0[1] = [0, .48, .7, 1.05, 1.3, 1.5][i] + hit * .2 * u + B.hb - .6; }
      if (open) { const sw = Math.sin(beat * .42 + k * .8 - i * .7 + q.seed * 9), r = .15 + u * (1.15 + .15 * sw);
        p0[0] = lerp(p0[0], a.sa * r + a.ca * sw * .14 * u, open); p0[2] = lerp(p0[2], a.ca * r - a.sa * sw * .14 * u, open); p0[1] = lerp(p0[1], .55 - u * .45 + u * u * (.45 + .3 * sw), open); }
      if (fx.push) { const r = 1 - .55 * fx.push * u; p0[0] *= r; p0[2] *= r; p0[1] = lerp(p0[1], .55 - u * 1.1, fx.push * .8); }
      if (curlIn) { const r = 1 - .42 * curlIn * u; p0[0] *= r; p0[2] *= r; if (i > 3) p0[1] += curlIn * .12 * (i - 3); }
      p0[0] += cx * u * u * drag; p0[2] += cz * u * u * drag;
      // on a box the arms hang over the edge
      if (q.sitz) { const over = Math.max(0, p0[2] - q.sitz[1]) + Math.max(0, Math.abs(p0[0]) - q.sitz[0]); if (over > 0) { p0[1] -= over * 1.5; p0[2] = Math.min(p0[2], q.sitz[1] + .12 + over * .25); } }
      const at = o + (k * 6 + i) * 4; data[at] = p0[0]; data[at + 1] = p0[1]; data[at + 2] = p0[2];
    }
    const sy = clamp(1 + B.v * 1.15 - (.56 - B.hb) * .28 - curlIn * .08 - fx.squash, .76, 1.24);
    data.set([B.x, B.hb, B.z, sy], o + 48 * 4);
    qa.setFromEuler(E.set(B.pitch * .9 - .03, clamp(B.yaw, -TAU, TAU), B.roll * 1.9 - B.x * .3, 'YXZ'));
    qa.toArray(data, o + 49 * 4);
    // the eyes: now at the camera, now following the dance
    camL.copy(camera.position); group.worldToLocal(camL); camL.x -= q.x; camL.z -= q.z; camL.y -= q.y + q.size * .9;
    camL.applyAxisAngle(UP, -q.ry - B.yaw).normalize();
    const drift = smooth(Math.sin(beat * .19 + q.seed * 20), -.2, .4);
    look.set(clamp(camL.x, -.55, .55) * drift + (1 - drift) * Math.sin(beat * PI / 4 + q.seed * 9) * .34, clamp(camL.y, -.3, .4) * drift + (1 - drift) * -B.v * 1.5, 1).normalize();
    const bl = ((beat * .43 + q.seed * 11) % q.blink), shut = bl < .22 ? Math.sin(bl / .22 * PI) : 0;
    const happy = smooth(Math.sin(beat * PI / 16 + q.seed * 30), .75, .98);
    data.set([look.x, look.y, look.z, Math.min(1, .1 + clamp(-B.v * .9, 0, .2) + curlIn * .2 + shut * .95)], o + 50 * 4);
    const roof = (q.move === 'dach' ? m : 0) + (q.prev === 'dach' ? 1 - m : 0);
    data.set([Math.max(happy * .5, fx.open), happy * .8, roof, Math.max(hoch, wurf)], o + 51 * 4);
    return B;
  }

  function make(list) {
    group = set.g;
    figs.push(...list);
    const N = figs.length;
    data = new Float32Array(W * N * 4); tex = new THREE.DataTexture(data, W, N, THREE.RGBAFormat, THREE.FloatType); U.uD.value = tex;
    const gn = build(0), gf = build(1), tri = g => g.index.count / 3, NEAR = clamp(Math.floor((196000 - N * tri(gf)) / (tri(gn) - tri(gf))), 1, N);
    const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
    const mesh = (geo, count) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
      for (const k of ['aColA', 'aColB', 'aForm']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
      const m = new THREE.InstancedMesh(g, mat, count); m.frustumCulled = false; m.userData.frei = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m; };
    const disc = new THREE.PlaneGeometry(3, 3).rotateX(-PI / 2);
    const shade = new THREE.InstancedMesh(disc, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; void main(){ float d=length(vUv-.5)*2.; gl_FragColor=vec4(.0,.015,.03,.6*(1.-smoothstep(.1,1.,d))); }' }), N);
    shade.frustumCulled = false; shade.userData.frei = true; shade.renderOrder = 1; group.add(shade);
    meshes = { near: mesh(gn, NEAR), far: N > NEAR ? mesh(gf, N - NEAR) : null, shade, NEAR, gn, gf };
    api.stand = { tiere: N, nah: NEAR, tri_nah: tri(gn), tri_fern: tri(gf), dreiecke: NEAR * tri(gn) + (N - NEAR) * tri(gf) + N * 2, draws: N > NEAR ? 3 : 2 };
  }

  // who gets the fine mesh: decided at a camera cut
  let order = null; const last = V(), dir = V(), lastDir = V(); let since = 0;
  function rank(dt) {
    since += dt; camera.getWorldDirection(dir);
    const cut = !order || camera.position.distanceToSquared(last) > 6 || dir.dot(lastDir) < .97; last.copy(camera.position); lastDir.copy(dir);
    if (!cut && since < 2) return cut;
    since = 0; camera.updateMatrixWorld();
    const nah = new Set(cut || !order ? [] : order.slice(0, meshes.NEAR));
    order = figs.map(q => { group.localToWorld(PV.set(q.x, q.y + q.size * .5, q.z)); const d = PV.distanceTo(camera.position) / q.size; PV.applyMatrix4(camera.matrixWorldInverse);
      q.d = d * (nah.has(q) ? .8 : 1) + (PV.z < 2 ? 0 : 1000); return q; }).sort((a, b) => a.d - b.d);
    const C1 = C(), C2 = C();
    order.forEach((q, i) => { const near = i < meshes.NEAR, m = near ? meshes.near : meshes.far, j = near ? i : i - meshes.NEAR, g = m.geometry.attributes;
      q.slot = [m, j]; C1.set(COL[q.col][0]); C2.set(COL[q.col][1]);
      g.aColA.setXYZW(j, C1.r, C1.g, C1.b, q.row); g.aColB.setXYZW(j, C2.r, C2.g, C2.b, q.seed); g.aForm.setXYZW(j, q.acc, q.arm, q.head, q.eye);
      g.aColA.needsUpdate = g.aColB.needsUpdate = g.aForm.needsUpdate = true; });
    return cut;
  }
  // never between a camera and the booth
  const camI = V(), booth = V(0, 3.6, 1);
  function inTheWay(q, x, y, z) {
    const bx = booth.x - camI.x, bz = booth.z - camI.z, t = clamp(((x - camI.x) * bx + (z - camI.z) * bz) / Math.max(bx * bx + bz * bz, 1), 0, 1);
    return t > .02 && t < .9 && Math.hypot(camI.x + bx * t - x, camI.z + bz * t - z) < q.size * 1.1 + .6 && y + q.size * 1.7 > camI.y + (booth.y - camI.y) * t + .2;
  }

  // nobody closer to the camera than about six: step aside, to whichever side is free
  const KEEP = 6, fwd = V();
  let reef = null;
  const clear = (q, x, z) => { const r = q.size * .45, rr = Math.hypot(x, z);
    if (q.y > .5) return rr < 9.6 && rr > 6;
    return rr > 9.8 && rr < 29.5 && !reef.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + r * .5) && figs.every(o => o === q || Math.abs(o.y - q.y) > .4 || Math.hypot(x - o.x - o.ax, z - o.z - o.az) > r); };
  function giveWay(q, x, y, z) {
    const R = KEEP + q.size * .3, dy = camI.y - (y + q.size * .8), vx = x - camI.x, vz = z - camI.z;
    if (Math.abs(dy) >= R) return [0, 0];
    // the lane opens a little ahead of the lens, so a gliding animal is out of the way in time
    const h = Math.sqrt(R * R - dy * dy), l = -vx * fwd.z + vz * fwd.x, f = vx * fwd.x + vz * fwd.z;
    const w = f < 0 ? Math.sqrt(Math.max(0, h * h - f * f)) : h * clamp((h + 3.5 - f) / (h + 3.5 - h * .5), 0, 1);
    if (Math.abs(l) >= w) { q.side = 0; return [0, 0]; }
    // its own side, a bit further if something stands there; never across the lens (only one near the middle may pick the other side)
    const mid = Math.abs(l) < 1.2, side = !mid ? Math.sign(l) : q.side || (q.seed < .5 ? -1 : 1), to = (s, k) => [-fwd.z * (s * w * k - l), fwd.x * (s * w * k - l)];
    for (const s of mid ? [side, -side] : [side]) for (const k of [1, 1.35, 1.8]) { const o = to(s, k); if (clear(q, x + o[0], z + o[1])) { q.side = s; return o; } }
    q.side = side; return to(side, 1);
  }
  const lens = q => Math.hypot(q.x - camI.x, q.z - camI.z);

  const FX = { float: 0, build: 0, open: 0, push: 0, squash: 0, wurf: 0 };
  let dropAt = -1e9, tick = 0;
  // the drop: all arms go up together on the one, then straight into the step
  function jump(beat) {
    const t = beat - dropAt; FX.wurf = 0;
    if (t < 0 || t > 2.4) return 0;
    FX.wurf = smooth(t, 0, .4) * (1 - smooth(t, 1.4, 2.4));
    return .16 * FX.wurf;
  }

  function frame(beat, dt) {
    const cut = rank(dt), h = jump(beat); tick++;
    camI.copy(camera.position); group.worldToLocal(camI);
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); reef ||= obstacles();
    for (const q of figs) {
      const row = q.row, [m, j] = q.slot;
      if (q.haengt) hang(q);
      // the small ones far off get new arms every other picture
      if (!q.B || m === meshes.near || (row + tick) & 1) q.B = pose(q, row, beat, FX);
      const B = q.B;
      // break: off the ground and drifting; the ones near the desk stay low
      const near = Math.abs(q.x) < 8 && q.z > 0 && q.z < 9, free = !q.sitz && !q.haengt;
      const lift = free ? FX.float * ((near ? .9 : 1.9) + q.seed * (near ? .5 : 2) + .4 * Math.sin(beat * .23 + q.seed * 11)) + h * (near ? 1.7 : 2.5) * (.85 + q.seed * .3) : h * .5;
      const cur = flow(q.x, q.z), dx = free ? FX.float * (cur.x * 1.6 + .5 * Math.sin(beat * .11 + q.seed * 20)) : 0, dz = free ? FX.float * (cur.z * 1.6 + .5 * Math.cos(beat * .09 + q.seed * 13)) : 0;
      const [tx, tz] = free ? giveWay(q, q.x + dx, q.y + lift, q.z + dz) : [0, 0];
      // at a cut it is simply already there, otherwise it glides
      const ease = cut ? 1 : 1 - Math.exp(-dt * 3.5), most = cut ? 99 : dt * 7;
      q.ax += clamp((tx - q.ax) * ease, -most, most); q.az += clamp((tz - q.az) * ease, -most, most);
      const px = q.x + dx + q.ax, pz = q.z + dz + q.az; q.pos = [px, q.y + lift, pz];
      // the roof is wide: up close it is rare
      if (cut && q.move === 'dach' && lens(q) < NAH && (!action || !action.all.includes(q)) && q.seed < .85) change(q, 'welle', 2);
      const hide = !api.alle && inTheWay(q, px, q.y + lift, pz) ? 0 : 1;
      q.see = cut ? hide : q.see + clamp(hide - q.see, -dt * 2, dt * 2);
      const sc = q.size * q.show * q.see;
      QY.setFromAxisAngle(UP, q.ry);
      m.setMatrixAt(j, M4.compose(PV.set(px, q.y + lift, pz), QY, SV.setScalar(Math.max(1e-4, sc))));
      m.instanceMatrix.needsUpdate = true;
      const sh = free ? sc * (1 - .5 * smooth(lift, 0, 4)) : 0, c = Math.cos(q.ry), sn = Math.sin(q.ry);
      meshes.shade.setMatrixAt(row, M4.compose(PV.set(px + B.x * sc * c, q.y + .03, pz - B.x * sc * sn), QY, SV.set(Math.max(1e-4, sh), 1, Math.max(1e-4, sh))));
    }
    meshes.shade.instanceMatrix.needsUpdate = true; tex.needsUpdate = true; U.uBeat.value = beat % 8192;
  }

  const sky = () => {
    const H = window.HIMMEL, d = smooth(H?.alt ?? 30, -5, 16);
    U.uDay.value = d;
    U.uAmb.value.set(0x35386a).lerp(day.set(0x7fa0ac), d);
    U.uLight.value.set(0x7f6a80).lerp(day.set(0xfff0d8).multiplyScalar(.9), d);
    U.uRim.value.copy(UMBAU.farben.a).multiplyScalar(.45).lerp(day.set(0x9fe0ee).multiplyScalar(.6), d * .7);
  };
  const day = C(0);

  // ---------------------------------------------------------------- who they are and where they stand
  // type: size in the world, head, arm thickness, eye
  const TYP = { kind: [1.15, 1.16, .14, .175], mittel: [1.75, 1, .145, .14], lang: [1.95, .9, .125, .145], bass: [2.45, 1.2, .195, .118], dame: [1.6, 1.02, .13, .16] };
  // [group, x, y, z, type, things, colour]
  const LAYOUT = [
    ['pult-links', -5.3, .81, 5.8, 'mittel', ACC.phones, 0], ['pult-links', -6.9, .81, 4.4, 'kind', 0, 4],
    ['pult-rechts', 5.3, .81, 5.8, 'dame', ACC.hat, 1], ['pult-rechts', 6.9, .81, 4.4, 'mittel', ACC.stick, 3],
    ['vorne', -3.4, .16, 11.8, 'bass', ACC.shades | ACC.phones, 1], ['vorne', .5, .16, 14.2, 'kind', 0, 2], ['vorne', 3.8, .16, 12, 'mittel', ACC.tamb, 0],
    ['wiese-links', -5.2, .16, 16.5, 'lang', ACC.drink, 3], ['wiese-links', -2.6, .16, 19.5, 'mittel', ACC.hat, 5], ['wiese-links', -6, .16, 21.5, 'kind', ACC.stick, 0],
    ['wiese-rechts', 5.2, .16, 16.5, 'mittel', ACC.phones, 2], ['wiese-rechts', 2.8, .16, 20, 'dame', ACC.drink, 4], ['wiese-rechts', 6.2, .16, 22, 'lang', 0, 5],
    ['riff-links', -12.5, .16, 10.5, 'mittel', ACC.shades, 4], ['riff-links', -15.5, .16, 12.5, 'dame', ACC.hat, 2], ['riff-links', -12, .16, 15, 'kind', ACC.phones, 5],
    ['riff-rechts', 12.5, .16, 10, 'lang', ACC.stick, 1], ['riff-rechts', 14.8, .16, 9.2, 'mittel', 0, 5], ['riff-rechts', 11.8, .16, 14.5, 'bass', ACC.drink, 3],
  ];
  // what already stands on the floor of the set, as circles [x, z, r]: read from the set's own instances
  function obstacles() {
    const out = [[-15, 5, 4.4], [15, 5, 4.4], [19.5, 13.5, 4], [-7.05, .1, 2.2], [7.05, .1, 2.2]];
    const read = (mesh, f) => { const a = mesh.geometry?.attributes?.aPos; if (!a) return; for (let i = 0; i < a.count; i++) { const y = a.getY(i), w = a.getW(i); if (y > -.3 && y < 1 && w >= 1) out.push([a.getX(i), a.getZ(i), w * f]); } };
    for (const m of set.coral?.children || []) read(m, .6);
    for (const m of set.boden?.children || []) read(m, .75);
    for (let a = .65; a <= 1.46; a += .1) out.push([Math.cos(a) * 23, Math.sin(a) * 23, 1]);   // the crab's beat
    return out;
  }
  // the nearest free spot to the wanted one: clear of the reef, of each other and of the deck's rim
  function place(x, y, z, r, blocked, taken) {
    for (let d = 0; d < 7; d += .35) for (let k = 0, n = d ? Math.ceil(d * 9) : 1; k < n; k++) {
      const a = k / n * TAU, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, rr = Math.hypot(px, pz);
      if (y > .5 ? rr > 9.2 || rr < 6.4 : rr < 10.2 || rr > 28.5) continue;
      if (y < .5 && blocked.some(([bx, bz, br]) => Math.hypot(px - bx, pz - bz) < br + r)) continue;
      if (taken.every(q => Math.hypot(px - q.x, pz - q.z) > (r + q.r) * 1.25 || Math.abs(y - q.y) > .4)) return [px, pz];
    }
    return null;
  }
  function people() {
    const blocked = obstacles(), taken = [], list = [];
    let seed = 41; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
    const add = (g, x, y, z, type, acc, col, extra = {}) => { const [size, head, arm, eye] = TYP[type];
      list.push(fig({ g, x, y, z, size, head, arm, eye, acc, col, seed: rnd(), ry: Math.atan2(-x, 3 - z) * .7 + rnd(-.3, .3), mir: rnd() < .5 ? -1 : 1, delay: [0, 0, 0, 2, 4][rnd(0, 5) | 0], home: { x, z }, typ: type, ...extra })); };
    for (const [g, x, y, z, type, acc, col] of LAYOUT) { const size = TYP[type][0], at = place(x, y, z, size * .55, blocked, taken) || place(x, y, z, size * .3, blocked, taken);
      if (!at) continue; taken.push({ x: at[0], y, z: at[1], r: size * .55 }); add(g, at[0], y, at[1], type, acc, col); }
    // one on each stack (16x: top at 10.74, its own corals left and right of the middle)
    for (const sx of [-1, 1]) { const c = Math.cos(-sx * .2), s = Math.sin(-sx * .2), lz = .2; add('boxen', sx * 7.05 + lz * s, 10.3, .1 + lz * c, 'mittel', sx < 0 ? ACC.phones : ACC.stick, sx < 0 ? 2 : 4, { sitz: [.62, .3], calm: true, ry: -sx * .2, size: 1.35, delay: 0 }); }
    // one hangs in the kelp at the side
    const a = set.kelp?.geometry.attributes.aPos; let best = -1, bd = 1e9;
    if (a) for (let i = 0; i < 100; i++) { if (a.getW(i) < 9) continue; const d = Math.hypot(a.getX(i) + 24, a.getZ(i) + 4); if (d < bd) { bd = d; best = i; } }
    if (best >= 0) add('kelp', a.getX(best), 4, a.getZ(best), 'kind', ACC.hat, 4, { haengt: best, size: 1.6, ry: Math.atan2(-a.getX(best), 8 - a.getZ(best)), mir: 1 });
    list.forEach((q, i) => { q.row = i; q.see = 1; q.show = q.ax = q.az = q.side = 0; });
    return list;
  }
  // the kelp sways in the vertex shader: the same sum here, so the hanger stays on its frond
  function hang(q) {
    const i = q.haengt, a = set.kelp.geometry.attributes, mu = set.kelp.material.uniforms, sw = mu.uSwim.value, H = a.aPos.getW(i), h = clamp(7.5 / H, .3, .75), ry = a.aRnd.getY(i), rx = a.aRnd.getX(i);
    q.x = a.aPos.getX(i) + Math.sin(sw * .55 + ry * 3 - h * 3.2) * 2 * h * h;
    q.z = a.aPos.getZ(i) + Math.sin(sw * .37 + rx * 9 - h * 2) * 1.5 * h * h;
    q.y = a.aPos.getY(i) + h * H * mu.uK.value - 1.85 * q.size;
  }

  // ---------------------------------------------------------------- free dancing
  let beatNow = 0, mode = 'lauf';
  const change = (q, move, len = 2, at = beatNow) => { if (move === q.move) return; q.prev = q.move; q.move = move; q.at = at; q.len = len; };
  const NAH = 18;
  const POOL = ['huefte', 'huefte', 'twostep', 'twostep', 'skank', 'schultern', 'arm', 'drehung', 'nicken', 'sprung', 'welle', 'pirouette', 'dach', 'moonwalk'];
  function ownMove(q) {
    if (q.haengt !== undefined) return 'huefte';
    if (q.sitz) return ['nicken', 'huefte', 'schultern', 'arm'][q.rnd(4)];
    // no free picks from the captured eight-beat loops: they read as chopped beside the long dances
    if (q.typ === 'bass') return ['huefte', 'nicken', 'twostep', 'skank'][q.rnd(4)];
    if (mode === 'drop') return ['sprung', 'skank', 'arm', 'pirouette', 'welle', 'huefte'][q.rnd(6)];
    const m = POOL[q.rnd(POOL.length)];
    return m === 'dach' && lens(q) < NAH && q.rnd(100) < 85 ? 'huefte' : m;
  }

  // one in sixteen does as they like, everybody else dances the plan's step
  const moveFor = q => mode === 'break' ? (q.sitz ? 'nicken' : 'welle') : (!q.aus && q.haengt === undefined && stepName(beatNow)) || ownMove(q);

  // ---------------------------------------------------------------- groups, the same handle as PUBLIKUM.gruppe (17b)
  let action = null, auto = true, next = 0;
  const groups = () => { const G = new Map(); for (const q of figs) (G.get(q.g) || G.set(q.g, []).get(q.g)).push(q); return G; };
  const free = q => !q.sitz && q.haengt === undefined;
  const barAfter = ab => typeof ab === 'number' ? (ab - 1) * 4 : ab === 'jetzt' ? Math.ceil(beatNow * 2) / 2 : ab === 'phrase' ? Math.ceil((beatNow + .5) / 32) * 32 : Math.ceil((beatNow + .5) / 4) * 4;
  // targets for a formation: inside the free floor, away from everyone who does not take part
  function room(m, make) {
    const blocked = obstacles(), y = m[0].y, others = figs.filter(q => !m.includes(q) && free(q) && Math.abs(q.y - y) < .4);
    const cx = m.reduce((a, q) => a + q.home.x, 0) / m.length, cz = m.reduce((a, q) => a + q.home.z, 0) / m.length;
    for (const [ox, oz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]]) {
      const spots = make(cx + ox, cz + oz);
      if (spots.every(([x, z], i) => { const rr = Math.hypot(x, z), r = m[i].size * .45; return (y > .5 ? rr < 9.6 && rr > 6 : rr > 9.8 && rr < 29) && (y > .5 || !blocked.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br + r)) && others.every(q => Math.hypot(x - q.x, z - q.z) > r + q.size * .45); })) return spots;
    }
    return null;
  }
  function stop() {
    if (!action) return;
    for (const q of action.all) { q.hoch = 0; if (action.to) { q.x = q.home.x; q.z = q.home.z; } q.ry = q.ry0 ?? q.ry; q.delay = q.jit; change(q, moveFor(q), 2); }
    action = null;
  }
  function start(name, kind, o = {}) {
    const G = groups(), m = (G.get(name) || []).filter(free);
    if (!m.length) return 'keine Tänzer in ' + name;
    stop();
    const A = { kind, name, o, m, all: m, t0: barAfter(o.ab), beats: (o.takte || 8) * 4, state: 'wait' };
    if (kind === 'antwort') { A.other = (G.get(o.partner) || []).filter(free); if (!A.other.length) return 'keine Tänzer in ' + o.partner; A.all = [...m, ...A.other]; }
    if (kind === 'kreis' || kind === 'reihe') {
      if (m.length < 3 && kind === 'kreis') return 'kein Platz für kreis bei ' + name;
      let spots = null;
      for (const f of [1, .85, .72]) { const size = Math.max(...m.map(q => q.size)), n = m.length - 1, R = (o.radius || size * 1.55) * f, gap = (o.abstand || size * 1.6) * f;
        spots = room(m, kind === 'kreis' ? (x, z) => m.map((q, i) => i ? [x + Math.sin((i - .5) / n * TAU + PI / 4) * R, z + Math.cos((i - .5) / n * TAU + PI / 4) * R] : [x, z]) : (x, z) => m.map((q, i) => [x + (i - (m.length - 1) / 2) * gap, z]));
        if (spots) break; }
      if (!spots) return 'kein Platz für ' + kind + ' bei ' + name;
      A.to = spots;
    }
    action = A;
    return `${kind} ${name}${o.partner ? ' / ' + o.partner : ''} ab Takt ${Math.floor(A.t0 / 4) + 1}, ${A.beats / 4} Takte`;
  }
  const WALK = 8;
  function step() {
    const A = action, b = beatNow; if (!A) return;
    const tanz = A.o.tanz;
    if (A.state === 'wait') {
      if (b < A.t0 - (A.to ? 0 : 1)) return;
      for (const q of A.all) q.ry0 ??= q.ry;
      if (A.to) { A.state = 'hin'; for (const q of A.m) change(q, 'gang', 1); }
      else { A.state = 'tanz'; A.t1 = A.t0; show(A); }
    }
    const walk = (t, back) => { const u = smooth((b - t) / WALK, 0, 1); A.m.forEach((q, i) => { const [tx, tz] = A.to[i]; q.x = lerp(q.home.x, tx, back ? 1 - u : u); q.z = lerp(q.home.z, tz, back ? 1 - u : u); }); return b - t >= WALK; };
    if (A.state === 'hin' && walk(A.t0, false)) { A.state = 'tanz'; A.t1 = A.t0 + WALK; show(A); }
    if (A.state === 'tanz') {
      const t = b - A.t1;
      if (A.to && A.kind === 'kreis') { const [cx, cz] = A.to[0]; A.m.forEach((q, i) => { if (i) q.ry += Math.atan2(Math.sin(Math.atan2(cx - q.x, cz - q.z) - q.ry), Math.cos(Math.atan2(cx - q.x, cz - q.z) - q.ry)) * .08; }); }
      // La-Ola: the arms go up one after the other, two bars a round
      if (A.kind === 'welle') A.order.forEach((q, i) => { const f = (((t - i * (A.o.versatz ?? .5) * 2) % 8) + 8) % 8; q.hoch = t > i * (A.o.versatz ?? .5) * 2 && f < 3 ? Math.pow(Math.sin(PI * f / 3), 2) : 0; });
      if (A.kind === 'antwort') { const bar = Math.floor(t / 4); if (bar !== A.turn) { A.turn = bar; const call = bar % 2 ? A.other : A.m, ans = bar % 2 ? A.m : A.other;
        for (const q of call) change(q, tanz || (bar % 4 < 2 ? 'skank' : 'schultern'), .5); for (const q of ans) change(q, 'nicken', .5); }
        for (const q of A.all) q.hoch = (bar % 2 ? A.other : A.m).includes(q) ? Math.pow(Math.sin(PI * clamp((t % 4 - 2) / 2, 0, 1)), 2) * .8 : 0; }
      if (t >= A.beats) {
        if (A.to) { A.state = 'heim'; A.t2 = Math.ceil(b / 2) * 2; for (const q of A.m) change(q, 'gang', 1); }
        else stop();
      }
    }
    if (A.state === 'heim' && walk(A.t2, true)) stop();
  }
  const show = A => {
    const t = A.o.tanz;
    if (A.kind === 'tanz') A.m.forEach((q, i) => { q.delay = (A.o.versatz || 0) * i; change(q, t, 1.5); });
    if (A.kind === 'welle') { A.order = A.m.slice().sort((a, b) => a.x - b.x); for (const q of A.m) change(q, t || moveFor(q), 2); }
    if (A.kind === 'reihe') A.m.forEach((q, i) => { q.delay = (A.o.versatz || 0) * i; q.ry = 0; change(q, t || 'twostep', 2); });
    if (A.kind === 'kreis') A.m.forEach((q, i) => { q.delay = 0; change(q, i ? 'welle' : t || 'pirouette', 2); });
    A.turn = -1;
  };
  // everybody stays on the shared step; the only automatic group action is a La-Ola, every 16 to 32 bars
  let plan = null;
  function conduct() {
    step();
    const now = stepName(beatNow);
    if (now !== plan) { plan = now; for (const q of figs) if (!action || !action.all.includes(q)) change(q, moveFor(q), 4, window.TANZPLAN ? window.TANZPLAN.seit(beatNow) : beatNow); }
    if (!next || next - beatNow > 160) next = Math.ceil(beatNow / 32) * 32 + 32;
    if (!auto || beatNow < next - 4) return;
    if (action || mode !== 'lauf') { next += 32; return; }
    next += 64 + 32 * (Math.random() * 3 | 0);
    const names = [...groups()].filter(([, m]) => m.filter(free).length >= 2).map(([n]) => n);
    if (names.length) start(names[Math.random() * names.length | 0], 'welle', { takte: 8, ab: 'phrase' });
  }

  const api = window.OKTOPUSSE = { figs, halt: null, alle: false, ms: 0,
    taenze: () => [...Object.keys(NAMES), ...mocapNames.map(l => l.name), ...Object.keys(OWN), 'shuffle'],
    liste: () => [...groups()].map(([name, m]) => ({ gruppe: name, leute: m.length, tanzen: m.filter(free).length, aktion: action && (action.name === name || action.o.partner === name) ? action.kind + ' (' + action.state + ')' : '' })),
    regie: v => (auto = v !== false),
    gruppe(name) {
      const m = groups().get(name); if (!m) { console.warn('keine Gruppe ' + name + ': ' + api.liste().map(g => g.gruppe).join(', ')); return null; }
      const run = (kind, o) => start(name, kind, o);
      return { name, leute: m,
        tanz: (tanz, o = {}) => !has(tanz) ? `unbekannt: ${tanz} (${api.taenze().join(', ')})` : run('tanz', { ...o, tanz }),
        welle: (o = {}) => run('welle', o), kreis: (o = {}) => run('kreis', o), reihe: (o = {}) => run('reihe', o),
        antwort: (partner, o = {}) => run('antwort', { ...o, partner }),
        frei: () => { if (action?.name === name) stop(); return 'frei'; } };
    },
    zeig(beat, fx) { if (!meshes) return false; beatNow = beat; Object.assign(FX, fx); step(); sky(); frame(beat, .1); return true; },
    drop: beat => { dropAt = beat; },
    // tests: the human figure behind a move at a beat
    mensch(name, beat) { const p = sample(loopOf(name), beat, new Float32Array(F)); return { hip: [...p.slice(0, 3)], haende: [[...p.slice(3, 6)], [...p.slice(6, 9)]], fuesse: [[...p.slice(9, 12)], [...p.slice(12, 15)]] }; },
  };

  // ---------------------------------------------------------------- the set
  if (set) {
    const update = set.update;
    STREAM.on('drop', () => { dropAt = Math.round(STREAM.beat() / 4) * 4; });
    set.update = function (t, dt, k, stufe) {
      update?.call(this, t, dt, k, stufe);
      if (!meshes) { if (!set.fertig || !LOOPS.huefte) return; make(people()); // sorted: two halves mirrored, all facing the booth, the beat reaching the back a touch later
        figs.forEach((q, i) => { q.rnd = n => Math.random() * n | 0; q.aus = i % 16 === 9; q.jit = q.delay = Math.min(.2, Math.hypot(q.x, q.z - 1) * .007);
          if (q.haengt === undefined) { q.mir = q.x > 0 ? -1 : 1; if (!q.sitz) q.ry = Math.atan2(-q.x, 3 - q.z) * .7; }
          q.move = moveFor(q); }); }
      const a = performance.now(), grow = clamp((k - .35) / .65, 0, 1);
      for (const q of figs) q.show = grow;
      beatNow = api.halt ?? STREAM.beat();
      rate = /drum ?(&|and|n|'n') ?bass|dnb|jungle/i.test(STREAM.st?.kapitel?.stil || '') || (STREAM.bpm || 0) >= 148 ? .5 : 1;
      const art = STREAM.art || 'lauf', since = beatNow - dropAt, want = art === 'lauf' && since >= 0 && since < 32 ? 'drop' : art;
      if (want !== mode) { mode = want; if (want !== 'aufbau') for (const q of figs) if (!action || !action.all.includes(q)) change(q, moveFor(q), want === 'drop' ? 1 : 3); }
      FX.float += ((want === 'break' ? 1 : 0) - FX.float) * (1 - Math.exp(-dt * (want === 'break' ? .7 : 2.5)));
      FX.build += ((want === 'aufbau' ? .35 + .65 * (A.intensity || 0) : 0) - FX.build) * (1 - Math.exp(-dt * 3));
      conduct(); sky(); frame(beatNow, dt);
      api.last = performance.now() - a; api.ms = api.ms * .98 + api.last * .02;
    };
    const ende = set.ende; set.ende = function () { ende?.call(this); if (meshes) stop(); };
  }
})();
