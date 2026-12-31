// Cypher Vision · 17b-publikum (classic script, load before the sets): a dancing crowd any set can put up.
// window.PUBLIKUM.auf(group, places, {licht, rim, amb, sicht, himmel, glut, sommer, spiegel, budget}) -> {update(dt, {beat, art, drop, grow, gal}), setze(on)}
//   places: [{x, y, z, h (size, 1 = adult), ry, up (1 = comes with `gal`), weg: {x, z} (walks there and back),
//     g: name of the small group (3 to 8 people) it belongs to
//     hinten: a built figure far back, only with ?gaeste=voll · (curated crowds, o.kuratiert) stufe: 2 = comes after the drop ·
//     menge: 0 always, 1 from ?gaeste=normal · von: {x, z} where they walk in from and leave to · gast, farbe: model and colour (17h)
//     pose: 'sofa' | 'zurueck' (on a high sofa, feet on the floor at y) | 'sitz' (on a seat whose top is at y) | 'boden' (sits on the ground) | 'lehnt' (leans on a rail)}], in the group's space
//   himmel: light from the sky (window.HIMMEL) plus `glut` at night · sommer: summer clothes · spiegel: false = no wet floor · budget: triangles
// Near (2,500 triangles) goes to whoever is closest inside the picture, decided anew at every camera cut.
// Skinned people on their own 17-bone skeleton; own loops of eight beats and longer captured ones are baked into a matrix texture, the vertex shader reads it
// and blends between frames and between loops. Feet are solved onto the floor (two-bone IK), so nobody floats. Two levels of detail,
// contact shadows and a reflection in the wet floor: four draw calls.
{
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), PI = Math.PI, TAU = PI * 2;
  const { clamp, smoothstep: smooth, lerp } = THREE.MathUtils;
  const SIZE = 2.12, FRAMES = 128, BEATS = 8, MAXC = 40, STEP = .17;   // STEP: half the stride of the walk, one step a beat

  // ---------------------------------------------------------------- skeleton (1.75 tall, seven and a half heads)
  // 0 hips 1 spine 2 chest 3 neck 4 head · 5/6/7 left arm (x+) · 8/9/10 right arm · 11/12/13 left leg · 14/15/16 right leg
  const J = [[0, .95, 0], [0, 1.08, 0], [0, 1.24, 0], [0, 1.46, 0], [0, 1.52, 0]];
  for (const s of [1, -1]) J.push([s * .2, 1.41, 0], [s * .235, 1.13, 0], [s * .255, .87, .01]);
  for (const s of [1, -1]) J.push([s * .095, .93, 0], [s * .105, .505, 0], [s * .11, .085, 0]);
  const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15], NB = J.length;
  const JV = J.map(p => V(...p)), L1 = JV[11].distanceTo(JV[12]), L2 = JV[12].distanceTo(JV[13]);

  // ---------------------------------------------------------------- the dances: eight beats each; 2 and 4 are beats 1, 3, 5, 7
  const off = x => Math.pow(.5 + .5 * Math.cos(PI * (x - 1)), 3), on = x => .5 + .5 * Math.cos(TAU * x), wave = (x, per, ph = 0) => Math.sin(TAU * (x / per + ph));
  const rest = () => ({ hx: 0, hy: -.02, hz: 0, yaw: 0, roll: 0, spine: [.04, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
    a: [[.05, .12, .2], [.05, .12, .2]], f: [[.03, 0, 0], [.03, 0, 0]] });
  const CLIPS = [
    x => { const p = rest(), b = off(x); p.hy = -.02 - .05 * b; p.head = [.28 * b, 0, .05 * wave(x, 8)]; p.chest = [.07 * b, .06 * wave(x, 4), 0];   // 0 nod, drink in hand
      p.a[1] = [.2 + .08 * b, .12, 1.4]; p.a[0] = [.1 + .06 * b, .14, .3]; return p; },
    x => { const p = rest(), s = wave(x, 4), b = off(x); p.hx = .11 * s; p.hy = -.04 - .05 * b; p.roll = -.05 * s; p.chest = [.05, .12 * s, .04 * s]; p.head = [.18 * b, -.1 * s, 0];   // 1 two step
      for (const i of [0, 1]) { const d = i ? -1 : 1, ph = wave(x, 4, d * .25 - .25); p.f[i] = [.03 + .09 * Math.max(0, d * s), .07 * Math.max(0, d * wave(x, 4, .25)) , .02]; p.a[i] = [.08 + .28 * d * wave(x, 4), .17, .75 + .25 * b]; } return p; },
    x => { const p = rest(), s = wave(x, 2), b = off(x); p.hy = -.05 - .045 * on(x); p.chest = [.08, .3 * s, .12 * s]; p.spine = [.08, .08 * s, -.04 * s]; p.head = [.15 * b, -.2 * s, -.08 * s];   // 2 shoulders
      p.a[0] = [.05 + .22 * s, .2, .85]; p.a[1] = [.05 - .22 * s, .2, .85]; p.f = [[.08, 0, .05], [.08, 0, -.05]]; return p; },
    x => { const p = rest(), s = wave(x, 4), b = off(x); p.hx = .14 * s; p.hy = -.05 - .03 * b; p.roll = -.13 * s; p.spine = [.02, 0, .1 * s]; p.chest = [0, .15 * wave(x, 8), .07 * s]; p.head = [.1 * b, .2 * wave(x, 8), -.1 * s];   // 3 hips
      p.a[0] = [.12 + .2 * s, .34, .8]; p.a[1] = [.12 - .2 * s, .34, .8]; p.f = [[.07, 0, 0], [.07, 0, 0]]; return p; },
    x => { const p = rest(), b = off(x); p.hy = -.03 - .07 * b; p.chest = [.1 * b - .06, .1, 0]; p.head = [-.1 + .25 * b, 0, 0];                    // 4 one arm up in half time
      p.a[1] = [2.45 + .45 * b, .2, .75 - .55 * b]; p.a[0] = [.2, .2, 1.2]; p.f = [[.07, 0, .12], [.07, 0, -.1]]; return p; },
    x => { const p = rest(), s = wave(x, 2), k = on(x); p.hy = -.07 - .05 * k; p.spine = [.2, .1 * s, 0]; p.chest = [.12, .22 * s, 0]; p.head = [-.1 + .16 * off(x), -.1 * s, 0];   // 5 skank
      for (const i of [0, 1]) { const d = i ? -1 : 1, lift = Math.pow(Math.max(0, d * wave(x, 2)), 1.5); p.f[i] = [.07, .24 * lift, .2 * lift]; p.a[i] = [.15 - .45 * d * s, .24, 1.05]; } return p; },
    x => { const p = rest(), b = off(x), t = x / 8; p.yaw = TAU * smooth(t, .5, 1); p.hy = -.04 - .045 * b; p.head = [.14 * b, 0, 0];                // 6 nod, then a turn
      p.a[0] = [.1, .3 + .3 * Math.sin(PI * smooth(t, .5, 1)), .7]; p.a[1] = [.1, .3, .7]; p.f = [[.06, .05 * Math.max(0, wave(x, 2)) * (t > .5), 0], [.06, .05 * Math.max(0, -wave(x, 2)) * (t > .5), 0]]; return p; },
    x => { const p = rest(), f = (x % 2) / 2, air = Math.pow(Math.sin(PI * f), .9), land = Math.pow(on(x / 2), 6);                                   // 7 jump in half time
      p.hy = .3 * air - .13 * land; p.f = [[.07, .27 * air, 0], [.07, .27 * air, -.02]]; p.head = [-.15 * air + .15 * land, 0, 0]; p.chest = [.14 * land - .08 * air, 0, 0];
      p.a[0] = [2.5 + .4 * air, .35, .45]; p.a[1] = [2.45 + .45 * air, .35, .4]; return p; },
    x => { const p = rest(), s = wave(x, 8), c = wave(x, 4); p.hx = .07 * s; p.roll = -.05 * s; p.hy = -.02 - .012 * on(x / 2); p.spine = [0, 0, .06 * s]; p.head = [-.14, .12 * s, .08 * s];   // 8 break: phone light up
      p.a[1] = [2.75, .12 + .24 * c, .3]; p.a[0] = [.1, .13, .35]; return p; },
    x => { const p = rest(), k = on(x), h = on(x * 2); p.hy = -.09 - .04 * k; p.spine = [.18, 0, 0]; p.chest = [.1 + .05 * h, .08 * wave(x, 2), 0]; p.head = [.05 + .18 * k, 0, 0];   // 9 build: tight and quick
      p.a[0] = [.65 + .12 * k, .14, 2.05]; p.a[1] = [.65 + .12 * on(x + .5), .14, 2.05]; p.f = [[.09, 0, .08], [.09, 0, -.08]]; return p; },
    x => { const p = rest(); p.hy = -.035 - .02 * on(x); p.spine = [.08, 0, 0]; p.chest = [0, .08 * wave(x, 4), 0];                                  // 10 slow walk
      for (const i of [0, 1]) { const d = i ? -1 : 1, z = d * wave(x, 4); p.f[i] = [0, .09 * Math.max(0, d * wave(x, 4, .25)), .22 * z]; p.a[i] = [-.3 * z, .1, .25]; } return p; },
    x => { const p = rest(), b = off(x); p.sit = true; p.hy = -.4; p.spine = [-.07, 0, .03 * wave(x, 8)]; p.chest = [.08 + .05 * b, .1 * wave(x, 8), 0]; p.head = [.18 * b, .25 * wave(x, 8), 0];   // 11 on a seat
      p.f = [[.02, 0, .36], [.04, .02 * on(x / 2), .4]]; p.a[0] = [.3, .14, .95]; p.a[1] = [.35 + .08 * b, .12, 1.4]; return p; },
    x => { const p = rest(), b = off(x); p.sit = true; p.hy = -.78; p.spine = [-.16, 0, .04 * wave(x, 8)]; p.chest = [.14 + .05 * b, .12 * wave(x, 8), 0]; p.head = [.12 * b, .3 * wave(x, 8), 0];   // 12 on the ground
      p.f = [[.05, 0, .5], [.12, 0, .42]]; p.a[0] = [-.55, .3, .15]; p.a[1] = [.45 + .08 * b, .14, 1.3]; return p; },
    x => { const p = rest(), s = wave(x, 8), b = off(x); p.hx = .03 * s; p.spine = [.2, 0, 0]; p.chest = [.12, .06 * s, 0]; p.head = [-.14 + .12 * b, .3 * s, 0]; p.hy = -.035 - .012 * b;   // 13 leaning on a rail
      p.a[0] = [.5, .14, 1.05]; p.a[1] = [.5, .14, 1.1]; p.f = [[.02, 0, -.1], [.05, 0, .02]]; return p; },
    x => { const p = rest(), k = Math.pow(.5 + .5 * Math.cos(PI * (x - 1)), 6), s = wave(x, 4); p.hx = .05 * s; p.hy = -.03 - .04 * off(x); p.chest = [.06, .08 * s, 0]; p.head = [.14 * off(x), .1 * s, 0];   // 14 clapping on 2 and 4
      for (const i of [0, 1]) p.a[i] = [.75, .3 - .42 * k, 1.35]; return p; },
    x => { const p = rest(); p.hy = -.045 - .02 * on(x + .5); p.spine = [.07, 0, 0]; p.chest = [0, .09 * wave(x, 2), 0];                                  // 15 step, the planted foot at walking speed
      for (const i of [0, 1]) { const u = ((x + i) / 2) % 1, sw = u < .5 ? 0 : (u - .5) * 2, z = u < .5 ? STEP * (1 - 4 * u) : STEP * (-1 + 2 * smooth(sw, 0, 1));
        p.f[i] = [0, u < .5 ? 0 : .085 * Math.sin(PI * sw), z]; p.a[i] = [-1.6 * z, .11, .3]; } return p; },
    x => { const p = rest(), b = off(x), turn = smooth(x, 6, 8), u = x < 6 ? x : 0, s = x < 6 ? wave(u, 4) : 0; p.yaw = TAU * turn; p.hx = .2 * s; p.hy = -.045 - .05 * on(x); p.roll = -.04 * s;   // 16 side, together, side, turn
      p.chest = [.06, .1 * s, .03 * s]; p.head = [.14 * b, 0, 0]; for (const i of [0, 1]) { const d = i ? -1 : 1; p.f[i] = [.04 + .2 * s * d, .1 * Math.max(0, d * wave(x, 2, .25)), 0]; p.a[i] = [.15 + .35 * b, .2 + .15 * Math.sin(PI * turn), 1.1]; } return p; },
    x => { const p = rest(), up = x < 3 ? Math.pow(Math.sin(PI * x / 3), 2) : 0, b = off(x); p.hy = -.04 - .04 * b - .14 * (x > 6.5 ? smooth(x, 6.5, 8) : 1 - smooth(x, 0, 1.2)); p.chest = [-.1 * up + .08 * b, 0, 0];   // 17 the wave: down, then up with both arms
      p.head = [-.18 * up + .1 * b, 0, 0]; for (const i of [0, 1]) p.a[i] = [.15 + 2.6 * up, .2 + .2 * up, 1 - .8 * up]; p.f = [[.07, 0, .05], [.07, 0, -.05]]; return p; },
    // 18, 19: on a high sofa, feet on the floor: upright and nodding, or leaning back
    x => { const p = rest(), b = off(x); p.sit = true; p.hy = -.27; p.spine = [-.06, 0, .03 * wave(x, 8)]; p.chest = [.07 + .05 * b, .1 * wave(x, 8), 0]; p.head = [.18 * b, .25 * wave(x, 8), 0];
      p.f = [[.03, 0, .4], [.05, .02 * on(x / 2), .44]]; p.a[0] = [.3, .14, .95]; p.a[1] = [.35 + .08 * b, .12, 1.4]; return p; },
    x => { const p = rest(), b = off(x); p.sit = true; p.hy = -.29; p.spine = [-.36, 0, 0]; p.chest = [-.1 + .03 * b, .07 * wave(x, 8), 0]; p.head = [.3 + .1 * b, .2 * wave(x, 8), 0];
      p.f = [[.07, 0, .46], [.02, 0, .36]]; p.a[0] = [-.15, .55, .5]; p.a[1] = [-.05, .45, .7]; return p; },
  ];
  const NAMES = ['nicken', 'twostep', 'schultern', 'huefte', 'arm', 'skank', 'drehung', 'springen', 'licht', 'aufbau', 'gehen', 'sitz', 'boden', 'lehnt', 'klatschen', 'schritt', 'folge', 'welle', 'sofa', 'sofa-zurueck'];
  const DOWN = V(0, -1, 0), M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), ONE = V(1, 1, 1);
  const world = J.map(() => new THREE.Matrix4()), hip = V(), ank = V(), knee = V(), dir = V(), axis = V(), fwd = V(), pos = V();
  const about = (out, at, q, from) => out.compose(at, q, ONE).multiply(T.makeTranslation(-from.x, -from.y, -from.z));
  const rot = (b, rx, ry, rz) => { Q.setFromEuler(E.set(rx, ry, rz)); about(M, JV[b], Q, JV[b]); world[b].multiplyMatrices(world[PARENT[b]], M); };
  // what every own loop gets on top: the weight moves from leg to leg, the shoulders turn against the hips, the head follows
  // a third of a beat late, the hands never stop
  function alive(c, x) {
    const p = CLIPS[c](x), late = CLIPS[c]((x + BEATS - .3) % BEATS);
    p.head = late.head.slice(); p.chest = p.chest.slice();
    if (c !== 10 && c !== 15) {
      if (!p.sit) { const s = wave(x, 4); p.hx += .02 * s; p.roll -= .022 * s; }
      p.chest[1] -= 1.1 * p.hx - .03 * wave(x, 4, -.1); p.chest[2] -= .8 * p.roll; p.chest[0] += .012 * wave(x, 8 / 3);
      p.head[1] += .05 * wave(x, 8, -.12); p.head[2] += .5 * p.roll + .03 * wave(x, 4, -.2);
    }
    p.w = [0, 1].map(i => [.2 * wave(x, 4, i * .37) + .08 * wave(x, 1, i * .5), .14 * wave(x, 2, .2 + i * .41)]);
    return p;
  }
  // arms never through the body: how deep the forearm and hand of side i sit inside hips, waist or chest (model units)
  const TORSO = [[0, .88, 1.05, .185, .125], [1, 1.05, 1.2, .15, .108], [2, 1.2, 1.42, .2, .128]];   // bone, from, to, half width, half depth
  const probe = V(), inv = [0, 1, 2].map(() => new THREE.Matrix4());
  function depth(i) {
    const b = i ? 8 : 5, s = i ? -1 : 1; let most = 0;
    for (let k = 0; k < 3; k++) inv[k].copy(world[k]).invert();
    for (const [bone, x, y, z, r] of [[b + 1, s * .235, 1.13, 0, .034], [b + 1, s * .245, 1.0, .005, .03], [b + 2, s * .255, .87, .01, .022], [b + 2, s * .256, .81, .012, .016]])
      for (const [t, lo, hi, rx, rz] of TORSO) { probe.set(x, y, z).applyMatrix4(world[bone]).applyMatrix4(inv[t]); if (probe.y < lo || probe.y > hi) continue;
        const d = (1 - Math.hypot(probe.x / (rx + r), probe.z / (rz + r))) * Math.min(rx + r, rz + r); if (d > most) most = d; }
    return most;
  }
  // loop c at frame f, with the upper arms opened by out[0], out[1]
  const frame = (c, f, out) => { if (c < CLIPS.length) solve(alive(c, f / FRAMES * BEATS), out); else pose(mocap[c - CLIPS.length], f, out); };
  // rows of a loop in the texture and its length in beats: the own loops have 128 rows for 8 beats, a captured one its own frames
  const rowsOf = c => c < CLIPS.length ? FRAMES : mocap[c - CLIPS.length].frames, beatsOf = c => c < CLIPS.length ? BEATS : mocap[c - CLIPS.length].beats || BEATS;
  const opened = new Map(), keyOf = c => c < CLIPS.length ? NAMES[c] : mocap[c - CLIPS.length].name + mocap[c - CLIPS.length].quat[5];
  // for tests: per loop the deepest an arm sits in the body over all frames, without and with the correction
  const measure = () => Object.fromEntries(Array.from({ length: CLIPS.length + mocap.length }, (_, c) => { const res = arms(c); let before = 0, after = 0;
    for (let f = 0; f < rowsOf(c); f++) { frame(c, f, [0, 0]); before = Math.max(before, depth(0), depth(1)); frame(c, f, [res[0][f], res[1][f]]); after = Math.max(after, depth(0), depth(1)); }
    return [c < CLIPS.length ? NAMES[c] : mocap[c - CLIPS.length].name, [+before.toFixed(3), +after.toFixed(3)]]; }));
  // per frame the smallest extra angle that frees each arm, widened and smoothed over neighbouring frames so nothing jerks
  function solve(p, out = [0, 0]) {
    if (p.hy < 0 && !p.sit) p.hy *= .45;
    Q.setFromEuler(E.set(0, p.yaw, p.roll, 'YXZ')); about(world[0], pos.set(p.hx, JV[0].y + p.hy, p.hz), Q, JV[0]);
    rot(1, ...p.spine); rot(2, ...p.chest); rot(3, p.head[0] * .4, p.head[1] * .4, p.head[2] * .4); rot(4, p.head[0] * .6, p.head[1] * .6, p.head[2] * .6);
    for (const [i, b, s] of [[0, 5, 1], [1, 8, -1]]) { const [f, side, el] = p.a[i], w = p.w?.[i] || [0, 0];
      rot(b, -f, 0, s * (side + out[i])); rot(b + 1, -el * .92, 0, -s * el * .12); rot(b + 2, -el * .08 + w[0], 0, s * w[1]); }
    for (const [i, b, s] of [[0, 11, 1], [1, 14, -1]]) {
      const [dx, dy, dz] = p.f[i], c = Math.cos(p.yaw), sn = Math.sin(p.yaw), lx = s * (.11 + dx);
      ank.set(lx * c + dz * sn, JV[b + 2].y + dy, -lx * sn + dz * c);
      hip.copy(JV[b]).applyMatrix4(world[0]); dir.subVectors(ank, hip); const l = clamp(dir.length(), .3, L1 + L2 - .002); dir.normalize(); ank.copy(hip).addScaledVector(dir, l);
      fwd.set(sn, 0, c); axis.crossVectors(dir, fwd).normalize();
      dir.applyAxisAngle(axis, Math.acos(clamp((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1))); knee.copy(hip).addScaledVector(dir, L1);
      Q2.setFromAxisAngle(V(0, 1, 0), p.yaw);
      Q.setFromUnitVectors(DOWN, dir).multiply(Q2); about(world[b], hip, Q, JV[b]);
      dir.subVectors(ank, knee).normalize(); Q.setFromUnitVectors(DOWN, dir).multiply(Q2); about(world[b + 1], knee, Q, JV[b + 1]);
      about(world[b + 2], ank, Q2, JV[b + 2]);
    }
  }
  // mocap: media/tanz_skelett.json (local quaternions and the hip per frame, eight beats a loop, feet already solved), see tag/mocap/FORMAT.md
  let mocap = [];
  // One choreography for everybody: the heroes in front lead, middle and wings dance the same
  // step at the same time. The steps are short figures, two or four beats and the same mirrored (tag/mocap/schritte.py), so they read as a loop.
  // The plan: long dances (tag/mocap/lang.py, `beats` per loop), each for at least 128 studio beats in whole runs, a change only on a phrase
  // (32 beats) with four beats of crossfade, each starting at its own beat 0. Without the long file the eight-beat steps of tanz_schritte.json.
  // Every reader (17d, 17f, 16e-koerper) takes loops, the current slot and the dance's time from here.
  const ggT = (a, b) => b ? ggT(b, a % b) : a;
  const TANZPLAN = window.TANZPLAN = { datei: 'media/tanz_lang.json', ersatz: 'media/tanz_schritte.json', MIN: 128, BLENDE: 4, laengen: {},
    kurz: ['px_14_2', 'tb_1_4', 'px_1_4', 'px_12_2', 'takilmaca_4', 'px_14_4', 'tb_1_2', 'px_22_4'], folge: [], plan: null,
    // whole runs at full and at half tempo, ending on a phrase
    dauer(name) { const L = 2 * (this.laengen[name] || 8), v = L / ggT(L, 32) * 32; return Math.ceil(this.MIN / v) * v; },
    setze(loops, lang) { this.laengen = Object.fromEntries(loops.map(l => [l.name, l.beats || 8])); this.folge = this.plan || (lang ? loops.map(l => l.name) : this.kurz); this.lang = lang; },
    stand(beat) {
      const f = this.folge.length ? this.folge : this.kurz, n = f.length, D = f.map(x => this.dauer(x)), ganz = D.reduce((s, v) => s + v, 0);
      let pos = ((beat % ganz) + ganz) % ganz, start = beat - pos, i = 0; while (pos >= D[i]) { pos -= D[i]; start += D[i]; i++; }
      const j = (i - 1 + n) % n; return { name: f[i], start, dauer: D[i], vor: f[j], vorStart: start - D[j] };
    },
    name(beat) { return this.stand(beat).name; },
    // beats of the dance itself at studio beat `beat` (rate .5 = half time): from its slot's start; a dance outside the plan runs with the song
    zeit(name, beat, rate = 1, s = this.stand(beat)) { return (beat - (name === s.name ? s.start : name === s.vor ? s.vorStart : 0)) * rate; },
    // when a change of dance began: on the phrase while the crossfade still runs, else now
    seit(beat) { const s = this.stand(beat); return beat - s.start < this.BLENDE ? s.start : beat; },
    // the loops of the plan's file, fetched once a minute at most and parsed only when the text changed
    hole() {
      if (this.holt && performance.now() - this.geholt < 60000) return this.holt;
      this.geholt = performance.now();
      const lies = async (url, lang) => { try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) return null; const text = await r.text();
          if (text === this.text) return this.daten;
          const d = JSON.parse(text), ok = (d.loops || []).filter(l => l.frames > 1 && l.hip?.length === l.frames && l.quat?.length === l.frames * 17 * 4);
          if (!ok.length || d.knochen !== 17) return null;
          this.text = text; this.daten = { ...d, loops: ok }; this.setze(ok, lang); return this.daten; } catch (e) { console.warn('tanzplan', url, e.message); return null; } };
      return this.holt = lies(this.datei, true).then(d => d || lies(this.ersatz, false));
    } };
  // somebody else's own figures: media/figures.json (figures/README.md) names the step order (here) and the heroes (17f); without it the values in the code apply
  window.FIGURLISTE = fetch('media/figures.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  window.FIGURLISTE.then(l => { if (Array.isArray(l.plan) && l.plan.length && l.plan.every(n => typeof n === 'string')) { TANZPLAN.kurz = TANZPLAN.plan = l.plan; if (TANZPLAN.folge.length) TANZPLAN.folge = l.plan; } });
  const FWD = V(0, 0, 1);
  function pose(l, f, out) {
    const i = f % l.frames;
    for (let b = 0; b < NB; b++) {
      Q.fromArray(l.quat, (i * 17 + b) * 4);
      if (!b) about(world[0], pos.fromArray(l.hip[i]), Q, JV[0]);
      else { if (out && (b === 5 || b === 8)) Q.premultiply(Q2.setFromAxisAngle(FWD, b === 5 ? out[0] : -out[1]));
        about(M, JV[b], Q, JV[b]); world[b].multiplyMatrices(world[PARENT[b]], M); }
    }
  }
  // a loop whose chest looks away from where the hips go is broken (the retargeting can do that): leave it out
  const straight = l => { const dots = []; for (let f = 0; f < l.frames; f += 8) { pose(l, f); const at = b => V().copy(JV[b]).applyMatrix4(world[b]), a = at(5).sub(at(8)), h = at(11).sub(at(14)); dots.push(a.x * h.x + a.z * h.z); } return dots.sort((a, b) => a - b)[dots.length >> 1] > 0; };
  // baking runs as a generator that yields between frames, so nobody ever waits more than a few milliseconds for it
  function* freeArms(c) {
    const key = keyOf(c);
    if (opened.has(key)) return opened.get(key);
    const n = rowsOf(c), need = [new Float32Array(n), new Float32Array(n)], out = [0, 0];
    for (let f = 0; f < n; f++) { frame(c, f, [0, 0]); const deep = [depth(0), depth(1)];
      for (const i of [0, 1]) if (deep[i] > .006) { out[0] = out[1] = 0; do { out[i] += .06; frame(c, f, out); } while (depth(i) > .006 && out[i] < .9); need[i][f] = out[i]; }
      yield; }
    const R = Math.max(2, Math.round(5 * n / beatsOf(c) / 16)), spread = (a, fn) => a.map((_, f) => fn(Array.from({ length: 2 * R + 1 }, (_, j) => a[(f + j - R + n) % n])));
    const res = [];
    for (const a of need) { res.push(spread(spread(a, w => Math.max(...w)), w => w.reduce((s, v) => s + v, 0) / w.length)); yield; }
    opened.set(key, res); return res;
  }
  const arms = c => { const g = freeArms(c); let r; do r = g.next(); while (!r.done); return r.value; };   // at once, for tests
  // returns the texture straight away (empty rows show nobody); ready(t) once every loop is in; the freed arms follow loop by loop
  let baked = 0;
  function bake(ready) {
    const t0 = performance.now(), mine = ++baked, W = NB * 3, n = CLIPS.length + mocap.length;
    const lay = []; let H = 0; for (let c = 0; c < n; c++) { lay.push({ base: H, rows: rowsOf(c), beats: beatsOf(c) }); H += rowsOf(c); }
    const data = new Float32Array(W * H * 4), none = new Float32Array(Math.max(...lay.map(l => l.rows)));
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
    t.userData = { lay, loops: mocap };
    const write = (c, f, open) => { frame(c, f, [open[0][f], open[1][f]]);
      for (let b = 0; b < NB; b++) { const e = world[b].elements, o = ((lay[c].base + f) * W + b * 3) * 4; data.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], o); } };
    function* job() {
      const todo = [];
      for (let c = 0; c < n; c++) { const open = opened.get(keyOf(c)); if (!open) todo.push(c); for (let f = 0; f < lay[c].rows; f++) { write(c, f, open || [none, none]); yield; } }
      t.needsUpdate = true; window.PUBLIKUM.backzeit = Math.round(performance.now() - t0); ready?.(t);
      for (const c of todo) { const open = yield* freeArms(c); for (let f = 0; f < lay[c].rows; f++) { write(c, f, open); yield; } t.needsUpdate = true; }
      window.PUBLIKUM.backfertig = Math.round(performance.now() - t0);
    }
    const gen = job(), step = () => { if (mine !== baked) return;   // newer dances have arrived: this bake is over
      const t1 = performance.now(); let r; do r = gen.next(); while (!r.done && performance.now() - t1 < 5);
      window.PUBLIKUM.backteil = Math.max(window.PUBLIKUM.backteil || 0, Math.round(performance.now() - t1));
      if (!r.done) setTimeout(step, 16); };
    setTimeout(step, 0);
    return t;
  }

  // ---------------------------------------------------------------- the far body (the close ones: 17a-figur), weighted to two bones where it bends
  // tint: 0 top 1 skin 2 hair 3 trousers 4 shoe 5 sole 6 second colour 7 glow 8 dark 9 sleeve (skin on a tank top) 10 shin
  // mask (who wears it): bits below; 0 = everyone
  const F = window.FIGUR.F;
  function farBody() {
    const P = [], N = [], S = [], TM = [], I = [];
    const push = (g, tint, mask, skin) => { const p = g.attributes.position, n = g.attributes.normal, first = P.length / 3;
      if (g.index) for (const i of g.index.array) I.push(first + i); else for (let i = 0; i < p.count; i++) I.push(first + i);
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), sk = skin(y), k = 1 - window.FIGUR.HEAD * ((sk[0] === 4 ? 1 - sk[2] : 0) + (sk[1] === 4 ? sk[2] : 0));
        P.push(p.getX(i) * k, 1.52 + (y - 1.52) * k, p.getZ(i) * k); N.push(n.getX(i), n.getY(i), n.getZ(i)); TM.push(tint, mask, 0); S.push(...sk); } };
    const one = b => () => [b, b, 0];
    const join = (b0, b1, y, soft) => yy => [b0, b1, smooth(yy, y - soft, y + soft)];     // b0 below y, b1 above
    // a four-sided tube between two rings [y, cx, cz, rx, rz]
    const loft = (a, b, tint, mask, skin) => { const pts = [], idx = [];
      for (const [y, cx, cz, rx, rz] of [a, b]) for (let i = 0; i < 4; i++) { const w = i / 4 * TAU; pts.push(cx + Math.sin(w) * rx, y, cz + Math.cos(w) * rz); }
      for (let i = 0; i < 4; i++) { const u = i, v = (i + 1) % 4, c = u + 4, d = v + 4; if (b[0] > a[0]) idx.push(u, v, c, v, d, c); else idx.push(u, c, v, v, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.computeVertexNormals(); push(g, tint, mask, skin); };
    const egg = (x, y, z, rx, ry, rz, tint, mask, bone, ...part) => { const g = new THREE.SphereGeometry(1, 4, 3, ...part); const n = g.attributes.normal;
      g.scale(rx, ry, rz); for (let i = 0; i < n.count; i++) { const a = n.getX(i) / rx, b = n.getY(i) / ry, c = n.getZ(i) / rz, l = Math.hypot(a, b, c) || 1; n.setXYZ(i, a / l, b / l, c / l); } g.translate(x, y, z); push(g, tint, mask, one(bone)); };
    const block = (x, y, z, w, h, d, tint, mask, bone) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); push(g, tint, mask, one(bone)); };
    loft([.89, 0, 0, .15, .1], [1.5, 0, 0, .06, .055], 0, 0, y => y < 1.17 ? [0, 1, smooth(y, .98, 1.14)] : [1, 2, smooth(y, 1.17, 1.32)]);
    loft([1.08, 0, 0, .14, .095], [1.4, 0, 0, .21, .11], 0, 0, y => [1, 2, smooth(y, 1.1, 1.35)]);
    for (const [s, a, t] of [[1, 5, 11], [-1, 8, 14]]) {
      loft([1.455, s * .185, 0, .03, .035], [1.19, s * .232, 0, .042, .042], 9, 0, join(a, 2, 1.44, .035));
      loft([1.19, s * .232, 0, .042, .042], [.89, s * .253, .01, .027, .025], 9, 0, join(a + 1, a, 1.135, .05));
      loft([.96, s * .085, 0, .085, .095], [.505, s * .105, .004, .052, .057], 3, 0, join(t, 0, .93, .07));
      loft([.505, s * .105, .004, .052, .057], [.1, s * .11, 0, .036, .038], 10, 0, join(t + 1, t, .505, .06));
      loft([.032, s * .11, .045, .062, .132], [.125, s * .11, .004, .044, .062], 4, 0, one(t + 2));
    }
    loft([1.47, 0, 0, .052, .05], [1.56, 0, .008, .046, .048], 1, F.human | F.alien, join(3, 2, 1.49, .03));
    egg(0, 1.63, .005, .092, .12, .105, 1, F.human, 4);
    egg(0, 1.66, -.012, .103, .103, .118, 2, F.long | F.bun | F.cap, 4, 0, TAU, 0, PI * .56);
    egg(0, 1.69, -.002, .106, .082, .12, 6, F.cap, 4, 0, TAU, 0, PI * .52); block(0, 1.7, .135, .13, .016, .09, 6, F.cap, 4);
    egg(0, 1.645, -.022, .125, .148, .135, 0, F.hood, 4, PI * .82, PI * 1.36);
    loft([1.38, 0, -.03, .2, .13], [1.55, 0, -.05, .095, .09], 0, F.hood, one(2));
    loft([1.36, 0, -.075, .115, .045], [1.71, 0, -.015, .092, .1], 2, F.long, y => [2, 4, smooth(y, 1.42, 1.56)]);
    egg(0, 1.775, -.05, .06, .055, .06, 2, F.bun, 4);
    egg(0, 1.72, -.022, .158, .142, .152, 2, F.afro, 4);
    loft([1.54, 0, 0, .07, .065], [1.755, 0, 0, .07, .065], 6, F.robot, one(4));
    block(0, 1.655, .1, .15, .045, .02, 7, F.robot, 4);
    egg(0, 1.665, 0, .125, .13, .115, 1, F.alien, 4);
    for (const s of [1, -1]) egg(s * .048, 1.66, .104, .034, .022, .014, 8, F.alien, 4);
    loft([.66, 0, 0, .235, .17], [1.02, 0, 0, .145, .103], 6, F.skirt, one(0));
    block(.262, .9, .06, .018, .24, .018, 7, F.stick, 7);
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(I);
    for (const [name, v, size] of [['position', P, 3], ['normal', N, 3], ['aSkin', S, 3], ['aTM', TM, 3], ['aM1', P.map(() => 0), 3], ['aM2', P.map(() => 0), 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(v, size));
    return g;
  }

  // ---------------------------------------------------------------- shaders
  // never between a camera and the booth, never on the lens
  const SKIN = `uniform highp sampler2D uAnim; uniform float uBeat, uRate, uSommer; uniform vec4 uClip[${MAXC}]; attribute vec3 aSkin, aNow, aTM, aM1, aM2; attribute vec4 aDance, aLook; attribute float aFeat;
    // a mirrored loop: left and right bones trade places and each matrix is flipped, so it stays a rotation and blends cleanly with an unmirrored one
    void bone(int b, int row, float m, inout vec4 r0, inout vec4 r1, inout vec4 r2, float w){
      if (m < 0.) b = b >= 14 ? b - 3 : b >= 11 ? b + 3 : b >= 8 ? b - 3 : b >= 5 ? b + 3 : b;
      r0 += w * vec4(1., m, m, m) * texelFetch(uAnim, ivec2(b * 3, row), 0); r1 += w * vec4(m, 1., 1., 1.) * texelFetch(uAnim, ivec2(b * 3 + 1, row), 0); r2 += w * vec4(m, 1., 1., 1.) * texelFetch(uAnim, ivec2(b * 3 + 2, row), 0); }
    void clip(float c, float w, float delay, float m, inout vec4 r0, inout vec4 r1, inout vec4 r2){
      if (w <= .001) return;
      // uRate .5 = half time (drum and bass); what already counts in halves (jump 7, build 9) and the walks (10, 15) keep the beat
      float r = abs(c - 7.) < .5 || abs(c - 9.) < .5 || abs(c - 10.) < .5 || abs(c - 15.) < .5 ? 1. : uRate;
      // uClip: first row, rows, beats and, for a captured loop, the dance's own time (the plan starts every dance at its beat 0)
      vec4 K = uClip[int(c + .5)];
      float f = mod((c < ${CLIPS.length}.0 - .5 ? uBeat * r : K.w) - delay, K.z) * (K.y / K.z);
      int rows = int(K.y), base = int(K.x), a = int(f) % rows, b = (a + 1) % rows; float k = fract(f);
      int b0 = int(aSkin.x + .5), b1 = int(aSkin.y + .5); float s = aSkin.z;
      bone(b0, base + a, m, r0, r1, r2, w * (1. - k) * (1. - s)); bone(b0, base + b, m, r0, r1, r2, w * k * (1. - s));
      if (s > .001) { bone(b1, base + a, m, r0, r1, r2, w * (1. - k) * s); bone(b1, base + b, m, r0, r1, r2, w * k * s); }
    }
    void pose(inout vec3 p, inout vec3 n){
      bool worn = int(aTM.y) == 0 || (int(aTM.y) & int(aFeat)) != 0;
      if (!worn) { p = vec3(0.); return; }
      // aDance: loop before, loop now, delay before (beats), strength (negative = mirrored before) · aNow: fade, delay now, mirrored now
      // three body types, and the eyes close for a moment every eight beats
      float kind = floor(fract(aLook.y * 3.71) * 3.); p += kind == 1. ? aM1 : kind == 2. ? aM2 : vec3(0.);
      int t = int(aTM.x + .5);
      if ((t == 11 || t == 14) && mod(uBeat + aLook.x * 41., 8.) < .2) p.y = 1.632 + (p.y - 1.632) * .12;
      vec4 r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.);
      clip(aDance.x, 1. - aNow.x, aDance.z, sign(aDance.w), r0, r1, r2); clip(aDance.y, aNow.x, aNow.y, aNow.z, r0, r1, r2);
      float st = abs(aDance.w);
      r0 = mix(vec4(1., 0., 0., 0.), r0, st); r1 = mix(vec4(0., 1., 0., 0.), r1, st); r2 = mix(vec4(0., 0., 1., 0.), r2, st);
      vec4 q = vec4(p, 1.); p = vec3(dot(r0, q), dot(r1, q), dot(r2, q)); n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n));
      p.x *= aLook.w;
      p.y = p.y < .95 ? p.y * 1.06 : p.y + .057;   // longer legs than the skeleton's, so they read as grown-ups
      // hair and skirts swing after the body
      if (aTM.z > 0.) { float ph = uBeat * uRate * 3.14159265 - aTM.z * 1.7 + aLook.x * 6.; p.x += sin(ph) * .032 * aTM.z; p.z += cos(ph * 2.) * .022 * aTM.z; }
    }`;
  const VS = `${SKIN}
    attribute float aVis; varying float vShow;
    uniform vec3 uPal[8];
    varying vec3 vN, vW, vC, vC2, vB, vNb; varying float vH, vGlow; flat varying int vStoff, vMuster, vOffen;
    void main(){
      vec3 p = position, n = normal, root = instanceMatrix[3].xyz; pose(p, n);
      vShow = aVis;   // the figure keeps its size; it dissolves in the fragment shader
      vec4 w = modelMatrix * instanceMatrix * vec4(p * step(.001, aVis), 1.);
      vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n); vW = w.xyz; vH = p.y; vB = position; vNb = normal;
      int t = int(aTM.x + .5), feat = int(aFeat), mask = int(aTM.y);
      float c1 = aLook.x, c2 = fract(aLook.x * 7.31), c3 = fract(aLook.y * 5.17), c4 = fract(aLook.x * 13.7 + aLook.y);
      // six quiet colours of the world, one in six wears one of its two accents
      vec3 top = c1 < .84 ? uPal[int(c1 / .84 * 6.)] : uPal[c1 < .92 ? 6 : 7], second = uPal[int(fract(c4 * 3.3) * 6.)];
      vec3 skin = c3 < .22 ? vec3(.6,.36,.25) : c3 < .44 ? vec3(.45,.24,.14) : c3 < .64 ? vec3(.3,.18,.095) : c3 < .82 ? vec3(.17,.082,.043) : vec3(.075,.037,.024);
      if ((feat & ${F.alien}) != 0) skin = c3 > .5 ? vec3(.12,.36,.22) : vec3(.22,.2,.46);
      if ((feat & ${F.robot}) != 0) { skin = vec3(.2,.22,.25); second = vec3(.3,.31,.33); }
      vec3 hair = c2 < .34 ? vec3(.014,.011,.012) : c2 < .56 ? vec3(.05,.026,.013) : c2 < .7 ? vec3(.13,.07,.028) : c2 < .8 ? vec3(.16,.04,.016) : c2 < .95 ? vec3(.3,.19,.07) : uPal[c2 < .975 ? 6 : 7] * .35;
      vec3 legs = c4 < .36 ? vec3(.06,.11,.22) : c4 < .62 ? vec3(.042,.042,.052) : c4 < .82 ? vec3(.19,.13,.07) : vec3(.12,.13,.15);
      int cloth = c4 < .36 ? 1 : c4 < .62 ? 0 : c4 < .82 ? 2 : 0, coat = fract(c1 * 9.7) < .45 ? 3 : 2;
      bool jacket = (feat & ${F.vest}) != 0;
      vStoff = 0;
      if (t == 0) vC = top;
      else if (t == 1) { vC = skin; vStoff = 5; }
      else if (t == 2) { vC = hair; vStoff = 4; }
      else if (t == 3) { vC = legs; vStoff = cloth; }
      else if (t == 4) vC = c3 > .66 ? vec3(.34,.33,.3) : c3 > .5 ? uPal[6] * .8 : vec3(.028,.022,.022);
      else if (t == 5) vC = vec3(.34,.33,.3);
      else if (t == 6) { vC = second; if (mask == ${F.vest}) vStoff = coat; }
      else if (t == 7) vC = c2 < .5 ? vec3(.1,.9,.8) : vec3(.95,.2,.6);
      else if (t == 8) vC = vec3(.01);
      else if (t == 9) { vC = jacket ? second : c3 > (uSommer > .5 ? .3 : .7) ? skin : top; vStoff = jacket ? coat : vC == skin ? 5 : 0; }
      else if (t == 10) { bool bare = uSommer > .5 && c2 < .7 && (feat & ${F.wide}) == 0; vC = bare ? skin : legs; vStoff = bare ? 5 : cloth; }
      else if (t == 11) { vC = vec3(.62,.6,.57); vStoff = 5; }
      else if (t == 12) { vC = skin * vec3(.72,.4,.42); vStoff = 5; }
      else if (t == 13) vC = (mask == ${F.vest} ? second : mask == ${F.wide} ? legs : top) * .5;
      else { vC = vec3(.012,.008,.008); vStoff = 5; }
      // half of the tops have a pattern in a second colour: 1 stripes, 2 a block across the chest, 3 other sleeves, 4 checks
      vC2 = second; vMuster = 0;
      if (t == 0) { int m = int(fract(c1 * 23.) * 8.); if (m >= 1 && m <= 4) vMuster = m; }
      if (t == 9 && !jacket && int(fract(c1 * 23.) * 8.) == 3 && vC != skin) vC = second;
      if (t == 9 && !jacket && int(fract(c1 * 23.) * 8.) == 1 && vC != skin) vMuster = 1;
      vGlow = t == 7 ? 1. : 0.;
      vOffen = (mask & (${F.hood} | ${F.skirt} | ${F.vest})) != 0 ? 1 : 0;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const FS = `uniform vec3 uLight, uRim, uAmb; uniform float uEdge; uniform sampler2D uCord, uLeather;
    varying vec3 vN, vW, vC, vC2, vB, vNb; varying float vH, vGlow; flat varying int vStoff, vMuster, vOffen;
    float hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    float bend(float y, float at, float w){ float d = (y - at) / w; return exp(-d * d); }
    float grain(sampler2D m, vec2 uv){ return texture(m, uv).g / max(textureLod(m, uv, 12.).g, .03); }
    varying float vShow;
    void main(){
      if (vShow < .999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= vShow) discard;   // coming and going: it dissolves
      vec3 n = normalize(vN), v = normalize(cameraPosition - vW), L = normalize(vec3(-vW.x * .3, 9., -12.) - vec3(0., vW.y, vW.z * .5));
      if (!gl_FrontFacing) n = -n;
      float near = 1. - smoothstep(9., 30., distance(cameraPosition, vW)), tone = 1., height = 0.;
      vec2 uv = abs(vNb.x) > abs(vNb.z) ? vB.zy : vB.xy;
      if (vStoff == 4) {          // hair in strands
        float a = atan(vB.x, vB.z + .012), s = sin(a * 26. + sin(vB.y * 40.) * 1.4) * .65 + sin(a * 53. + vB.y * 22.) * .35;
        tone = 1. + .24 * s * near; height = .0009 * s;
      } else if (vStoff != 5) {   // cloth: its weave, and folds where the body bends
        if (vStoff == 1) tone = 1. + near * (.2 * sin((vB.x + vB.y + vB.z) * 520.) + .25 * (hh(floor(vB * 260.)) - .5)) + .3 * bend(vH, .72, .12) * clamp(vN.z + .5, 0., 1.);
        else if (vStoff == 2) tone = mix(1., grain(uCord, uv * 4.), .9);
        else if (vStoff == 3) tone = mix(1., grain(uLeather, uv * 3.), .8);
        else tone = 1. + near * (.18 * (hh(floor(vB * 190.)) - .5) + .08 * sin(vB.y * 420.) * sin((vB.x + vB.z) * 420.));
        float w = bend(vB.y, .14, .05) + .8 * bend(vB.y, .5, .05) + bend(vB.y, 1.04, .06) + .8 * bend(vB.y, 1.14, .04);
        // a few soft creases, each running its own slant
        height = .0017 * w * sin(vB.y * 88. + sin(vB.x * 23. + vB.z * 17.) * 3.4 + vB.x * 31.) * (.5 + .5 * sin(vB.x * 41. - vB.z * 37. + vB.y * 9.));
      }
      height *= near * 2.;
      if (height != 0.) { vec3 sx = dFdx(vW), sy = dFdy(vW), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1);
        n = normalize(abs(det) * n - sign(det) * (dFdx(height) * r1 + dFdy(height) * r2)); }
      float nv = clamp(dot(n, v), 0., 1.), up = smoothstep(0., 1.5, vH), wrap = clamp(dot(n, L) * .6 + .4, 0., 1.);
      vec3 col = vC;
      if (vMuster == 1) col = mix(col, vC2, step(.55, fract(vB.y * 13.)));
      else if (vMuster == 2) col = mix(col, vC2, step(1.2, vB.y) * step(vB.y, 1.34));
      else if (vMuster == 4) col = mix(col, vC2, .5 * (step(.5, fract(vB.y * 11.)) + step(.5, fract((vB.x + vB.z) * 11.))));
      vec3 base = col * max(tone, .2), c = base * (uAmb * (.55 + .5 * n.y + .55 * nv) + uLight * (wrap * wrap * 1.15 + .08) + .06) * (.55 + .45 * up);
      if (vStoff == 3 || vStoff == 4) c += (uLight + uRim) * (vStoff == 3 ? .08 : .05) * pow(clamp(dot(reflect(-v, n), L), 0., 1.), 8.) * max(tone, 0.);
      // edge light out of the stage: warm from one side, cool from the other, so nobody is a black cut-out from behind
      vec3 toStage = normalize(vec3(-vW.x, 4., -vW.z)), side = normalize(cross(v, vec3(0., 1., 0.)));
      float edge = pow(1. - nv, 2.3), lit = .55 + .45 * smoothstep(-.6, .6, dot(n, toStage)), s = dot(n, side);
      vec3 warm = uRim * 1.2 + vec3(.13, .075, .085) * uEdge, cool = uRim * .3 + vec3(.07, .22, .42) * uEdge;
      c += (warm * smoothstep(-.25, .55, s) + cool * smoothstep(-.25, .55, -s)) * edge * lit * (.4 + .6 * up) * (.8 + 1.2 * sqrt(base + .01)) * (1. - .5 * smoothstep(1.5, 1.62, vH));
      c += warm * pow(max(n.y, 0.), 3.) * smoothstep(1.2, 1.5, vH) * (1. - .7 * smoothstep(1.55, 1.66, vH)) * .09;
      if (vOffen == 1 && !gl_FrontFacing) c *= .4;
      c = mix(c, vC * 1.25, vGlow);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  // the reflection: the mirrored body, laid onto the floor along the line of sight (so whatever stands in front still hides it)
  const RVS = `${SKIN}
    attribute float aVis;
    uniform float uFloor; varying float vA;
    void main(){
      vec3 p = position, n = normal, root = instanceMatrix[3].xyz; pose(p, n);
      float show = step(.001, aVis) * (1. - step(.5, root.y));
      vec4 w = modelMatrix * instanceMatrix * vec4(p * show, 1.);
      float h = w.y - uFloor; vec3 m = vec3(w.x, uFloor - h, w.z), C = cameraPosition;
      vec3 q = C + (m - C) * clamp((C.y - uFloor) / max(C.y - m.y, .001), 0., 1.); q.y = uFloor + .012;
      vA = show > .01 ? aVis * (1. - smoothstep(0., 3., h)) : 0.;
      gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
    }`;

  let cache = null;   // bodies and dances are the same for every set
  // the colours of a world: six quiet ones and two accents (linear)
  const PAL = { nacht: [0x34427a, 0x4a4c58, 0x7a2e3a, 0x2f6354, 0x67748c, 0x8a8478, 0xe09a2a, 0x22a89c], sommer: [0xd9c6a0, 0xece4d2, 0x6f7d4a, 0x5a7391, 0xa4553a, 0x34495a, 0xe2604a, 0xe9b53a] };
  // cloth grain from the real textures; grey until they are there (and if they never come)
  const stoff = name => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; const u = { value: t };
    new THREE.TextureLoader().load(`media/tx_${name}_color.jpg`, map => { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4; u.value = map; }); return u; };
  const CORD = stoff('corduroy'), LEATHER = stoff('leather_worn');
  // the five guest dancers of 17f stand in front of the booth: these places stay free (set group coordinates)
  const HELDEN = { club: [[0, .05, 16.6], [3.7, .05, 16.4], [-3.7, .05, 16.4], [-21.4, 8.34, -4.6], [-5.9, 0, 13.3], [5.9, 0, 13.3]],
    trommeln: [[0, .17, 12.9], [3.7, .1, 12.6], [-2.7, .1, 10.6], [2.7, .1, 10.6]], dachgarten: [[0, .17, 12.9], [3.7, .1, 12.6], [-2.7, .1, 10.6], [2.7, .1, 10.6]], flut: [[0, .17, 12.9]] };
  const heldenplaetze = set => (HELDEN[set] || []).map(([x, y, z]) => ({ x, y, z, ry: Math.atan2(-x, 1 - z), h: 1 }));
  const nahHeld = (set, x, z, r) => (HELDEN[set] || []).some(h => Math.hypot(h[0] - x, h[2] - z) < r);
  // round a hero: [x, z, y, radius, wedge]. On the floor a half ring, open towards the audience axis (+z): nobody within the radius or in the wedge before her
  const KREIS = { flut: [[0, 12.9, 0, 3.3, 1]], trommeln: [[0, 12.9, 0, 3.3, 1], [3.7, 12.6, 0, 2.8, 1]], dachgarten: [[0, 12.9, 0, 3.3, 1], [3.7, 12.6, 0, 2.8, 1]], maschinen: [[0, 12.9, 0, 3.3, 1], [3.7, 12.6, 0, 2.8, 1]], club: [[0, 16.6, 0, 3.3, 1], [3.7, 16.4, 0, 2.8, 1], [-3.7, 16.4, 0, 2.8, 1], [-21.4, -4.6, 8.34, 2.1, 0]] };
  const gesperrt = (set, x, z, y = 0) => (KREIS[set] || []).some(([hx, hz, hy, r, keil]) => Math.abs(y - hy) < 1 && (Math.hypot(x - hx, z - hz) < r || (keil && z > hz && Math.abs(x - hx) < 1.8 + .6 * (z - hz))));
  const crowds = [];
  // how many guests: ?gaeste=wenig|normal|voll, at run time PUBLIKUM.menge; only curated crowds (o.kuratiert) follow it
  const QS = new URLSearchParams(location.search), MENGE = { wenig: 0, normal: 1, voll: 2 };

  // ---------------------------------------------------------------- groups: the place's `g`, everyone else by who stands together (3 to 8)
  function grouped(people) {
    const G = new Map(), add = (name, q) => { q.g = name; (G.get(name) || G.set(name, []).get(name)).push(q); };
    for (const q of people) if (q.g) add(q.g, q);
    const rest = people.filter(q => !q.g && !q.p.pose && !q.p.weg); let n = 0;
    while (rest.length >= 3) { const a = rest.shift(), near = rest.map(q => [Math.hypot(q.x - a.x, q.z - a.z) + 20 * Math.abs(q.y - a.y), q]).sort((u, v) => u[0] - v[0]).filter(u => u[0] < 4).slice(0, 5);
      if (near.length < 2) continue; const name = 'gruppe-' + ++n; add(name, a); for (const [, q] of near) { add(name, q); rest.splice(rest.indexOf(q), 1); } }
    return G;
  }
  const gebacken = () => cache?.anim.userData.loops || [];
  const dancers = m => m.filter(q => !q.p.pose && !q.p.weg && !q.p.up);
  const clipId = name => { if (typeof name === 'number') return name; const i = NAMES.indexOf(name); if (i >= 0) return i;
    const mocap = gebacken(), j = mocap.findIndex(l => l.name === name || String(l.stil).toLowerCase().includes(String(name).toLowerCase())); if (j >= 0) return CLIPS.length + j;
    return name === 'shuffle' ? 5 : -1; };
  const nextBar = (beat, ab) => typeof ab === 'number' ? (ab - 1) * 4 : ab === 'jetzt' ? Math.ceil(beat * 2) / 2 : ab === 'phrase' ? Math.ceil((beat + .5) / 32) * 32 : Math.ceil((beat + .5) / 4) * 4;

  // where the members of a formation stand, or null: inside the free floor, away from everyone else, and the way there too
  function room(c, m, make) {
    const others = c.people.filter(q => !m.includes(q) && Math.abs(q.y - m[0].y) < .4), y = m[0].y;
    const cx = m.reduce((a, q) => a + q.p.x, 0) / m.length, cz = m.reduce((a, q) => a + q.p.z, 0) / m.length;
    const free = (x, z) => (!c.frei || c.frei(x, z, y)) && !nahHeld(c.set, x, z, 1.2) && !gesperrt(c.set, x, z, y) && others.every(q => Math.hypot(q.x - x, q.z - z) > .85);
    for (const off of [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4], [1, 1], [-1, 1]]) {
      const spots = make(cx + off[0], cz + off[1]);
      // who goes where: the smallest sum of squared ways, so that nobody crosses anybody
      let best = null, least = 1e18; const used = [], pick = [];
      const go = (i, sum) => { if (sum >= least) return; if (i === m.length) { least = sum; best = pick.slice(); return; }
        for (let k = 0; k < spots.length; k++) if (!used[k]) { used[k] = true; pick[i] = k; go(i + 1, sum + (m[i].p.x - spots[k].x) ** 2 + (m[i].p.z - spots[k].z) ** 2); used[k] = false; } };
      go(0, 0);
      const to = best.map(k => spots[k]);
      if (to.every((t, i) => [.25, .5, .75, 1].every(f => free(lerp(m[i].p.x, t.x, f), lerp(m[i].p.z, t.z, f))))) return to;
    }
    return null;
  }
  const facing = (c, x, z) => Math.atan2(c.DJ.x - x, c.DJ.z - z);
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  // start an action for one group (or two): {kind, m: members, start beat, beats, ...}
  function start(c, name, kind, o = {}) {
    const m = dancers(c.groups.get(name) || []).slice(0, 8), other = o.partner ? dancers(c.groups.get(o.partner) || []).slice(0, 8) : [];
    if (m.length < 2) return `keine Tänzer in ${name}`;
    if (o.partner && !other.length) return `keine Tänzer in ${o.partner}`;
    if (c.action) stop(c, true);
    const t0 = nextBar(c.beat, o.ab), beats = Math.max(1, o.takte || 8) * 4, all = m.concat(other);
    const A = { kind, name, m, other, all, t0, beats, o, state: 'wait' };
    if (kind === 'kreis' || kind === 'reihe') {
      const n = m.length;
      const make = kind === 'reihe' ? (cx, cz) => { const ry = facing(c, cx, cz), dx = Math.cos(ry), dz = -Math.sin(ry), gap = o.abstand || 1.15; return m.map((_, i) => ({ x: cx + dx * gap * (i - (n - 1) / 2), z: cz + dz * gap * (i - (n - 1) / 2), ry })); }
        : (cx, cz) => { const R = o.radius || clamp(.25 * n + .35, 1.15, 2.2); return m.map((_, i) => { if (!i) return { x: cx, z: cz, ry: facing(c, cx, cz), mitte: true }; const a = (i - 1) / (n - 1) * TAU; return { x: cx + Math.sin(a) * R, z: cz + Math.cos(a) * R, ry: a + PI }; }); };
      A.to = room(c, m, make);
      if (!A.to) return `kein Platz für ${kind} bei ${name}`;
      // walking time in even beats, so the planted foot keeps the beat
      A.walk = Math.max(2, 2 * Math.ceil(Math.max(...m.map((q, i) => Math.hypot(A.to[i].x - q.p.x, A.to[i].z - q.p.z) / (2 * STEP * q.h))) / 2));
    }
    c.action = A; for (const q of all) q.act = A;
    return `${kind} ${name}${o.partner ? ' / ' + o.partner : ''} ab Takt ${Math.floor(t0 / 4) + 1}, ${beats / 4} Takte`;
  }
  function stop(c, now) {
    const A = c.action; if (!A) return;
    for (const q of A.all) { q.act = null; q.st = 1; q.x = q.p.x; q.z = q.p.z; q.ry = q.p.ry; c.give(q, c.clipFor(q, c.mode), now ? c.beat : A.t0, 1); }
    c.action = null;
  }
  // walk every member from a to b between beats t and t + walk: facing the way they go, the stride as long as their way asks for
  function walk(c, A, t, back) {
    const u = clamp((c.beat - t) / A.walk, 0, 1);
    A.m.forEach((q, i) => { const to = A.to[i], ax = back ? to.x : q.p.x, az = back ? to.z : q.p.z, bx = back ? q.p.x : to.x, bz = back ? q.p.z : to.z, d = Math.hypot(bx - ax, bz - az);
      q.x = lerp(ax, bx, u); q.z = lerp(az, bz, u); q.ry = turn(q.ry, d > .25 ? Math.atan2(bx - ax, bz - az) : back ? q.p.ry : to.ry, .2);
      q.st = 1; q.stride = d > .25 ? clamp(d / (A.walk * 2 * STEP * q.h), .25, 1) : 0; });
    return u >= 1;
  }
  const show = (c, A) => {   // the dance itself begins
    const id = clipId(A.o.tanz);
    A.m.forEach((q, i) => {
      const v = A.o.versatz || 0;
      if (A.kind === 'tanz') c.give(q, id >= 0 ? id : 1, c.beat, 1, v * i, 1);
      else if (A.kind === 'welle') c.give(q, id >= 0 ? id : 17, c.beat, 1, (A.o.versatz ?? .25) * A.order[i], 1);
      else if (A.kind === 'reihe') c.give(q, id >= 0 ? id : 16, c.beat, 1, v * i, 1);
      else if (A.kind === 'kreis') c.give(q, A.to[i].mitte ? (id >= 0 ? id : 6) : 14, c.beat, 1, 0, 1);
    });
    for (const q of A.all) { q.st = 1; q.stride = 0; }
  };
  function step(c) {
    const A = c.action, b = c.beat; if (!A) return;
    if (A.state === 'wait') {
      if (b < A.t0) return;
      if (A.kind === 'welle') { const by = A.m.map((q, i) => [q.p.x, i]).sort((u, v) => u[0] - v[0]); A.order = []; by.forEach(([, i], k) => A.order[i] = k); }
      if (A.to) { A.state = 'hin'; for (const q of A.m) c.give(q, 15, b, .5, 0, 1); }
      else { A.state = 'tanz'; A.t1 = A.t0; show(c, A); A.turn = -1; }
    }
    if (A.state === 'hin') { const done = walk(c, A, A.t0, false); for (const q of A.m) q.st = q.stride || 1;
      if (done) { A.state = 'tanz'; A.t1 = A.t0 + A.walk; show(c, A); } }
    if (A.state === 'tanz') {
      if (A.to) A.m.forEach((q, i) => { q.ry = turn(q.ry, A.to[i].ry, .12); });
      if (A.kind === 'antwort') { const bar = Math.floor((b - A.t0) / 4); if (bar !== A.turn) { A.turn = bar; const id = clipId(A.o.tanz), call = bar % 2 ? A.other : A.m, answer = bar % 2 ? A.m : A.other;
        for (const q of call) c.give(q, id >= 0 ? id : bar % 4 < 2 ? 5 : 2, b, .5, 0, 1); for (const q of answer) c.give(q, 14, b, .5, 0, 1); } }
      if (b >= A.t1 + A.beats) {
        if (A.to) { A.state = 'heim'; A.t2 = Math.ceil(b / 2) * 2; for (const q of A.m) c.give(q, 15, A.t2, .5, 0, 1); }
        else { for (const q of A.all) { q.act = null; c.give(q, c.clipFor(q, c.mode), c.beat, 1.5); } c.action = null; }
      }
    }
    if (A.state === 'heim' && c.beat >= A.t2) { const done = walk(c, A, A.t2, true); for (const q of A.m) q.st = q.stride || 1;
      if (done) { for (const q of A.all) { q.act = null; q.st = 1; q.ry = q.p.ry; c.give(q, c.clipFor(q, c.mode), c.beat, 1.5); } c.action = null; } }
  }

  // ---------------------------------------------------------------- direction: at most one group action every 16 to 32 bars, the rest dance freely
  let auto = true;
  const stil = () => String(window.STREAM?.st?.kapitel?.stil || '').toLowerCase(), halftime = s => /drum ?(&|and|n|'n') ?bass|dnb|jungle/.test(s);
  // which captured loops fit the chapter: shuffle and T-step for techno and tech house, psy and amapiano steps only where they belong
  const passt = (l, s) => { const n = String(l.stil).toLowerCase();
    if (/psy/.test(n)) return /psy|goa|trance/.test(s);
    if (/amapiano/.test(n)) return /amapiano|afro/.test(s);
    if (halftime(s)) return true;
    return /house|tribal/.test(s) && !/techno/.test(s) ? /shuffle|t-step/.test(n) : /techno|psy|goa|trance/.test(s) ? /shuffle|t-step|techno/.test(n) : true; };
  const styleDances = () => { const s = stil();
    return halftime(s) ? ['folge', 'shuffle', 'skank'] : /techno|house|tribal/.test(s) ? ['shuffle', 't-step', 'folge'] : /amapiano|disco/.test(s) ? ['twostep', 'huefte', 'schultern'] : ['folge', 'skank', 'twostep']; };
  function conduct(c) {
    step(c);
    const b = c.beat; if (!c.next || c.next - b > 160) c.next = Math.ceil(b / 32) * 32 + 32;
    if (!auto || b < c.next - 4) return;
    if (c.action || c.mode === 'drop' || c.mode === 'aufbau') { c.next += 32; return; }
    const names = [...c.groups.keys()].filter(n => dancers(c.groups.get(n)).length >= 3); c.next += 64 + 32 * (Math.random() * 3 | 0);
    if (!names.length) return;
    const pick = a => a[Math.random() * a.length | 0], name = pick(names), style = styleDances();
    const kinds = c.mode === 'break' ? ['welle', 'kreis', 'welle'] : ['tanz', 'tanz', 'welle', 'antwort', 'reihe', 'kreis'];
    let kind = pick(kinds); const o = { takte: 8, ab: 'phrase' };
    if (kind === 'tanz') { o.tanz = pick(style); o.versatz = 0; }
    if (kind === 'antwort') { o.partner = pick(names.filter(n => n !== name)); if (!o.partner) kind = 'welle'; }
    if (/^kein/.test(start(c, name, kind, o))) start(c, name, 'welle', { takte: 4, ab: 'phrase' });
  }

  // ---------------------------------------------------------------- the console: PUBLIKUM.liste(), PUBLIKUM.gruppe('wiese-links').tanz('shuffle', {ab: 'takt', takte: 8})
  const seen = () => crowds.filter(c => c.visible());
  const api = {
    heldenplaetze,
    durchdringung: measure,
    taenze: () => [...NAMES, ...gebacken().map(l => l.name)],
    liste: () => seen().flatMap(c => [...c.groups].map(([name, m]) => ({ gruppe: name, leute: m.length, tanzen: dancers(m).length, aktion: c.action && (c.action.name === name || c.action.o.partner === name) ? c.action.kind + ' (' + c.action.state + ')' : '' }))),
    regie: v => (auto = v !== false),
    menge: MENGE[QS.get('gaeste')] !== undefined ? QS.get('gaeste') : 'wenig',
    leute: () => seen().flatMap(c => c.people.filter(q => q.state !== 'weg')),   // where everybody stands (x, y, z of the set), for the camera's view onto the heroes
    gruppe(name) {
      const c = seen().find(c => c.groups.has(name)); if (!c) { console.warn('keine Gruppe ' + name + ': ' + api.liste().map(g => g.gruppe).join(', ')); return null; }
      const run = (kind, o) => start(c, name, kind, o);
      return { name, leute: c.groups.get(name),
        tanz: (tanz, o = {}) => clipId(tanz) < 0 ? `unbekannt: ${tanz} (${api.taenze().join(', ')})` : run('tanz', { ...o, tanz }),
        welle: (o = {}) => run('welle', o), kreis: (o = {}) => run('kreis', o), reihe: (o = {}) => run('reihe', o),
        antwort: (partner, o = {}) => run('antwort', { ...o, partner }),
        frei: () => { if (c.action?.name === name) stop(c, true); return 'frei'; } };
    },
  };

  // captured loops: looked for at the start and every two minutes (the file grows during the day); without it the own loops carry everything
  let have = '';
  const fetchMocap = async () => {
    try {
      const d = await TANZPLAN.hole(); if (!d) return;
      let zeilen = CLIPS.length * FRAMES; const max = renderer.capabilities.maxTextureSize;
      const ok = d.loops.filter(straight).slice(0, MAXC - CLIPS.length).filter(l => (zeilen += l.frames) <= max), key = ok.map(l => l.name + l.frames + l.quat[5]).join();
      if (d.loops.length > ok.length) console.info(`mocap: ${d.loops.length - ok.length} of ${d.loops.length} loops left out (torso twisted or texture full)`);
      if (!ok.length) return;
      TANZPLAN.setze(ok, TANZPLAN.lang);
      if (key === have) return;
      have = key; mocap = ok;
      // the old texture stays on screen until the new one is full
      if (cache) bake(t => { const old = cache.anim; cache.anim = t; old.dispose(); for (const c of crowds) c.stale = true; });
    } catch (e) { console.warn('mocap', e.message); }
  };
  fetchMocap(); setInterval(fetchMocap, 120000);
  // the three bodies take some 30 ms together: a set that loads in slices has them built one by one beforehand
  const teile = { near: () => FIGUR.bau(0), mid: () => FIGUR.bau(1), far: () => farBody() }, fertige = {};
  const koerper = k => fertige[k] ||= teile[k]();
  async function vorbau(tick) { for (const k in teile) { koerper(k); await tick(); } }
  function auf(group, places, o = {}) {
    places = places.filter(p => p.weg || p.up || p.pose || !nahHeld(o.set, p.x, p.z, 1.5));
    places = places.filter(p => p.weg || !gesperrt(o.set, p.x, p.z, p.y));
    const N = places.length, wet = o.spiegel !== false;
    let seed = 71; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
    cache ||= { near: koerper('near'), mid: koerper('mid'), far: koerper('far'), anim: bake() };
    const gNear = cache.near, gMid = cache.mid, gFar = cache.far, tri = g => g.index.count / 3, MIR = wet ? Math.min(N, 60) : 0;
    // at most twelve close-up figures, then as many middle ones as the budget still carries, the rest far
    const budget = o.budget || 248000, base = (N + MIR) * tri(gFar) + 2 * N;
    // a curated crowd is few and all of them close-up figures (the modelled guests of 17h); built ones only far back
    const kur = !!o.kuratiert, HINTEN = kur ? places.filter(p => p.hinten).length : 0;
    const NEAR = kur ? N - HINTEN : clamp(Math.floor((budget - base) / (tri(gNear) - tri(gFar))), 0, Math.min(12, N));
    const MID = kur ? 0 : clamp(Math.floor((budget - base - NEAR * (tri(gNear) - tri(gFar))) / (tri(gMid) - tri(gFar))), 0, N - NEAR), FERN = N - NEAR - MID;
    const U = { uAnim: { value: cache.anim }, uBeat: { value: 0 }, uRate: { value: 1 }, uGrow: { value: 0 }, uGal: { value: 0 }, uPos: { value: V() }, uSicht: { value: o.sicht || V(0, 3.6, 1) },
      uLight: o.licht || { value: C(0x886644) }, uRim: o.rim || { value: C(0xffaa55) }, uAmb: o.amb || { value: C(0x554030) }, uFloor: { value: .06 }, uSommer: { value: o.sommer ? 1 : 0 },
      uClip: { value: Array.from({ length: MAXC }, () => new THREE.Vector4(0, 1, 1, 0)) }, uPal: { value: PAL[o.sommer ? 'sommer' : 'nacht'].map(h => C(h)) }, uEdge: { value: o.himmel ? .3 : 1 }, uCord: CORD, uLeather: LEATHER };
    // who is who
    const people = places.map((p, i) => {
      const r = rnd(), type = i % 41 === 7 ? F.robot : i % 53 === 19 ? F.alien : [F.cap, F.cap, F.hood, F.hood, F.long, F.long, F.bun, F.afro][(rnd(0, 8) | 0) % 8], kind = o.sommer && type === F.hood ? F.cap : type, human = type !== F.robot && type !== F.alien;
      let feat = kind | (human ? F.human : 0) | (rnd() < (o.sommer ? .15 : .6) ? F.wide : F.slim);
      if (kind !== F.hood && rnd() < (o.sommer ? .1 : .4)) feat |= F.vest; else if (kind !== F.hood && human && rnd() < (o.sommer ? .35 : .14) && !p.pose) feat |= F.skirt;
      const g = rnd(); feat |= g < (o.sommer ? .35 : .14) ? F.cup : g < (o.sommer ? .35 : .24) ? F.stick : 0; if (human && kind !== F.hood && kind !== F.afro && rnd() < .08) feat |= F.phones; if (rnd() < (o.sommer ? .08 : .22) && !p.pose) feat |= F.pack;
      const h = Math.max(p.h, .9) * SIZE * rnd(.96, 1.04), y = p.pose === 'sitz' ? p.y - .5 * h : p.y;     // adults only; a sitter's hips rest on the seat
      return { p, g: p.g || '', feat, y, delay: rnd(0, .06) * 2.9, str: rnd(.9, 1), mir: rnd() < .5 ? -1 : 1, pick2: rnd(), pick3: rnd(), wide: rnd(.94, 1.1), seed: rnd(), seed2: rnd(), r, pick: rnd(), h,
        from: 0, to: 0, dFrom: 0, dTo: 0, mFrom: 1, mTo: 1, at: -1e9, len: 1, st: 1, act: null, x: p.x, z: p.z, ry: p.ry, d: 0, nah: false,
        gast: p.gast, farbe: p.farbe || 0, state: '', u: 0, wann: 0 };
    });
    const POSE = { sitz: 11, boden: 12, lehnt: 13, sofa: 18, zurueck: 19 };
    const gentle = (q, mode) => mode === 'break' ? (q.pick < .5 ? 0 : 3) : q.pick < (mode === 'drop' ? .2 : .08) ? 4 : [1, 3, 2, 1, 5, 3, 1, 6, 2][(q.pick * 97 | 0) % 9];
    // in the groove at most every fifth has an arm up; arms go up together only in the build and the drop
    const clipFor = (q, mode) => {
      if (q.p.weg) return 10; if (q.p.pose) return POSE[q.p.pose];
      const own = o.sanft ? gentle(q, mode) : mode === 'drop' ? (q.pick < .82 ? 7 : 4) : mode === 'aufbau' ? (q.pick < .8 ? 9 : 5) : mode === 'break' ? (q.pick < .3 ? 8 : q.pick < .65 ? 0 : 3)
        : q.feat & F.cup ? 0 : q.pick < .14 ? 4 : [1, 2, 3, 1, 2, 3, 1, 5, 6, 2][((q.pick - .14) / .86 * 10) | 0];
      // about half of them dance a captured loop, where one fits the section (in an unrestrained drop most keep jumping)
      const s = stil();
      if (q.pick2 > (mode === 'drop' && !o.sanft ? .3 : /techno|tech house/.test(s) ? .65 : .55) || q.feat & F.cup) return own;
      const fit = gebacken().map((l, i) => [l, i]).filter(([l]) => l.geeignet?.includes(mode) && passt(l, s) && (!o.sanft || !(l.energie > .75)));
      return fit.length ? CLIPS.length + fit[q.pick3 * fit.length | 0][1] : own;
    };
    // change a figure's loop at beat `at`, fading over `len` beats; delay and mirroring belong to the loop
    const give = (q, clip, at, len = 1, delay = q.delay, mir = q.mir) => {
      if (beat >= q.at) { q.from = q.to; q.dFrom = q.dTo; q.mFrom = q.mTo; }
      q.to = clip; q.dTo = delay; q.mTo = mir; q.at = at; q.len = len;
    };
    let mode = 'lauf', beat = 0;
    // Separate steps looked fidgety and unsorted, so everybody dances the step of the plan, the two wings
    // mirrored left and right, a new step every 16 bars. The beat reaches the back rows a touch later, a ripple and not a jumble; one in sixteen does as they like.
    const dj = o.dj || { x: 0, z: 1 };
    const schritt = () => { const n = TANZPLAN.name(beat), l = gebacken().findIndex(m => m.name === n); return l < 0 ? 1 : CLIPS.length + l; };
    // curated: exactly together, nobody mirrored; at the drop every second one jumps with both hands up
    for (const q of people) { const x = q.p.x - dj.x, z = q.p.z - dj.z; q.fluegel = !kur && !q.p.up && Math.abs(x) > 7; q.jit = kur ? 0 : q.delay * .25 + Math.min(.22, Math.hypot(x, z) * .012); if (!q.p.pose) q.mir = q.fluegel && x > 0 ? -1 : 1; }
    let phrase = '';
    const spread = () => {
      const plan = schritt();
      for (const q of people) {
        q.delay = q.jit; q.clip = clipFor(q, mode);
        if (kur && q.p.bar) { q.clip = 0; continue; }
        if (q.p.weg || q.p.pose || !kur && (q.feat & F.cup || q.pick > .94)) continue;
        q.clip = mode === 'drop' ? (!o.sanft && q.fluegel || kur && q.pick < .5 ? 7 : plan) : mode === 'break' ? (!o.sanft && q.pick < .22 ? 8 : 3) : plan;
      }
    };
    spread();
    for (const q of people) { q.from = q.to = q.clip; q.dFrom = q.dTo = q.delay; q.mFrom = q.mTo = q.mir; }
    const groups = grouped(people);

    const mesh = (geo, count, vs, fs, extra = {}) => {
      const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.index); for (const k of ['position', 'normal', 'aSkin', 'aTM', 'aM1', 'aM2']) g.setAttribute(k, geo.attributes[k]);
      for (const [name, size] of [['aDance', 4], ['aNow', 3], ['aLook', 4], ['aFeat', 1], ['aVis', 1]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }
      const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide, ...extra }), count);
      m.frustumCulled = false; m.userData.frei = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m;
    };
    const near = NEAR ? mesh(gNear, NEAR, VS, FS) : null, mid = MID ? mesh(gMid, MID, VS, FS) : null, far = FERN ? mesh(gFar, FERN, VS, FS) : null;
    const mirror = MIR ? mesh(gFar, MIR, RVS, 'uniform vec3 uAmb, uRim; varying float vA; void main(){ gl_FragColor = vec4((uAmb * .035 + uRim * .025) * vA, 1.); }', { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }) : null;
    const disc = new THREE.PlaneGeometry(1.5, 1.2); disc.rotateX(-PI / 2);
    const dVis = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); dVis.setUsage(THREE.DynamicDrawUsage); disc.setAttribute('aVis', dVis);
    const shade = new THREE.InstancedMesh(disc, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: `attribute float aVis; varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = aVis; float s = step(.001, aVis);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * s, 1.); }`,
      fragmentShader: 'varying vec2 vUv; varying float vA; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(0., 0., 0., .62 * vA * (1. - smoothstep(.15, 1., d))); }' }), N);
    shade.frustumCulled = false; shade.userData.frei = true; shade.renderOrder = 1; if (mirror) mirror.renderOrder = 2; group.add(shade);
    const meshes = [near, mid, far, mirror, shade].filter(Boolean);
    const reihe = window.REIHE?.fuer(group, U, SKIN, people, [NEAR, MID]);   // 17h: modelled guests in place of the built ones up close

    const order = people.slice(), M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), P = V(), S = V(), Y = V(0, 1, 0), cam = V(), last = V(), dir = V(), lastDir = V();
    const day = C(0), night = C(0);
    let sorted = 0, clock = 0, on = true;
    const write = (m, i, q) => { m.setMatrixAt(i, M4.compose(P.set(q.x, q.y, q.z), QT.setFromAxisAngle(Y, q.ry), S.set(q.h, q.h, q.h)));
      const g = m.geometry.attributes; g.aDance.setXYZW(i, q.from, q.to, q.dFrom, q.str * q.st * q.mFrom); g.aNow.setXYZ(i, clamp((beat - q.at) / q.len, 0, 1), q.dTo, q.mTo);
      g.aLook.setXYZW(i, q.seed, q.seed2, q.p.up || 0, q.wide); g.aFeat.setX(i, mode === 'break' && q.to === 8 ? q.feat | F.stick : q.feat); g.aVis.setX(i, q.vis); };
    const flush = m => { m.instanceMatrix.needsUpdate = true; for (const k of ['aDance', 'aNow', 'aLook', 'aFeat', 'aVis']) m.geometry.attributes[k].needsUpdate = true; };
    // who may be seen: not before it has grown in, never between the camera and the booth, never on the lens. A figure always
    // has its full size; q.vis follows over half a second (at once on a cut) and the shader dissolves it by that much
    const sichtbar = q => { const u = U.uPos.value, z = U.uSicht.value;
      let s = U.uGrow.value; if (q.p.up) s *= lerp(1, smooth(U.uGal.value, q.seed * .7, q.seed * .7 + .3), q.p.up);
      const bx = z.x - u.x, bz = z.z - u.z, t = clamp(((q.x - u.x) * bx + (q.z - u.z) * bz) / Math.max(bx * bx + bz * bz, 1), 0, 1);
      if (t > .02 && t < .92) s *= 1 - (1 - smooth(Math.hypot(u.x + bx * t - q.x, u.z + bz * t - q.z), 2.6, 4.2)) * smooth(q.y + 3.7 - (u.y + (z.y - u.y) * t), -.35, .5);
      return s > .2 + .6 * q.seed && Math.hypot(q.x - u.x, q.y + 3 - u.y, q.z - u.z) > 3.2 ? 1 : 0; };
    // who is near: closest inside the picture first. On a cut decided from scratch, during a shot the near ones keep their place (no popping)
    const rank = cut => {
      camera.updateMatrixWorld(); const ty = Math.tan(camera.fov * PI / 360) / camera.zoom, tx = ty * camera.aspect;
      for (const q of people) {
        group.localToWorld(P.set(q.x, q.y + q.h, q.z)); const d = P.distanceTo(camera.position); P.applyMatrix4(camera.matrixWorldInverse);
        const seen = P.z < 2 && Math.abs(P.x) < -P.z * tx + 3 && Math.abs(P.y) < -P.z * ty + 3, hidden = q.p.up && U.uGal.value < .05;
        q.d = d * (!cut && q.nah ? .8 : 1) + (seen ? 0 : 1000) + (hidden ? 2000 : 0); }
      order.sort((a, b) => a.d - b.d); for (let i = 0; i < N; i++) order[i].nah = i < NEAR + MID;
    };
    // outdoors the light comes from the sky
    const sky = () => {
      const H = window.HIMMEL, d = smooth(H?.alt ?? -10, -5, 16), dusk = H?.dusk ?? 0, g = o.glut || C(0xffa860);
      U.uAmb.value.copy(night.set(0x3a3450)).lerp(day.set(0x8f939c), d);
      U.uLight.value.copy(night.copy(g).multiplyScalar(.55)).lerp(day.set(0xfff0d8).multiplyScalar(.85), d);
      U.uRim.value.copy(night.copy(g).multiplyScalar(.45)).lerp(day.set(0xff9a5a).multiplyScalar(.6), dusk);
    };
    const tris = () => NEAR * tri(gNear) + MID * tri(gMid) + (FERN + MIR) * tri(gFar) + N * 2;
    (window.PUBLIKUM.alle ||= []).push({ leute: N, nah: NEAR, mitte: MID, tri_nah: tri(gNear), tri_mitte: tri(gMid), tri_fern: tri(gFar), dreiecke: tris(), figuren: people });
    window.PUBLIKUM.stand = window.PUBLIKUM.alle.at(-1);
    // a curated crowd grows and shrinks: whoever comes walks in from p.von, whoever leaves walks back there, one after the other
    let letzter = null;
    const gehen = (level, st) => {
      const d = letzter === null ? 0 : clamp(beat - letzter, 0, 1), erst = letzter === null; letzter = beat;
      for (const q of people) {
        const soll = st >= (q.p.menge || 0) && level >= (q.p.stufe || 1) && (!q.p.hinten || st === 2), v = q.p.von || q.p;
        if (erst) { q.state = soll ? 'da' : 'weg'; continue; }
        if (soll ? q.state === 'da' || q.state === 'kommt' : q.state === 'weg' || q.state === 'geht') { q.wann = 0; }
        else { q.wann ||= beat + 1 + q.seed * 24;
          if (beat >= q.wann || Math.abs(q.wann - beat) > 64) { q.wann = 0;
            if (q.state === 'weg') { q.u = 0; q.x = v.x; q.z = v.z; q.ry = Math.atan2(q.p.x - v.x, q.p.z - v.z); q.vis = 0; }
            else if (q.state === 'da') q.u = 1;
            q.state = soll ? 'kommt' : 'geht'; give(q, 15, beat, .5, 0, 1); } }
        if (q.state !== 'kommt' && q.state !== 'geht') { if (q.state === 'da') q.ry = turn(q.ry, q.p.ry, .08); continue; }
        const weg = Math.hypot(q.p.x - v.x, q.p.z - v.z), hin = q.state === 'kommt';
        q.u = clamp(q.u + (hin ? 1 : -1) * d * 2 * STEP * q.h / Math.max(weg, .01), 0, 1); q.x = lerp(v.x, q.p.x, q.u); q.z = lerp(v.z, q.p.z, q.u);
        if (weg > .1) q.ry = turn(q.ry, Math.atan2(q.p.x - v.x, q.p.z - v.z) + (hin ? 0 : PI), .25);
        if (q.u === (hin ? 1 : 0)) { q.state = hin ? 'da' : 'weg'; if (hin) give(q, q.clip, beat, 1.5); }
      }
    };
    const crowd = { people, groups, give, clipFor, spread, stil: stil(), set: o.set, frei: o.frei, DJ: o.dj || { x: 0, z: 1 }, seen: -1e9, action: null, next: 0, get beat() { return beat; }, get mode() { return mode; },
      visible: () => performance.now() - crowd.seen < 500 };
    crowds.push(crowd);
    return {
      meshes, people, setze(v) { on = v; for (const m of meshes) m.visible = v; reihe?.zeigen(v); },
      update(dt, s) {
        if (!on) return;
        clock += dt; beat = s.beat; crowd.seen = performance.now(); U.uAnim.value = cache.anim;
        const want = s.drop ? 'drop' : s.art === 'break' || s.art === 'aufbau' ? s.art : 'lauf';
        const kind = stil(); if (kind !== crowd.stil) { crowd.stil = kind; crowd.stale = true; }
        U.uRate.value = halftime(kind) || (window.STREAM?.bpm || 0) >= 148 ? .5 : 1;   // steps at 150 a minute look like fidgeting
        const plan = TANZPLAN.stand(s.beat), wechsel = phrase !== '' && plan.name !== phrase; if (plan.name !== phrase) { phrase = plan.name; crowd.stale = true; }
        // a change of dance starts on the phrase and crossfades over four beats
        if (want !== mode || crowd.stale) { mode = want; crowd.stale = false; spread(); for (const q of people) if (!q.act && q.state !== 'kommt' && q.state !== 'geht') give(q, q.clip, wechsel ? TANZPLAN.seit(beat) : beat, wechsel ? TANZPLAN.BLENDE : mode === 'drop' ? 1 : 3); }
        // where every loop sits in the texture, and the captured ones' own time
        const { lay, loops } = cache.anim.userData;
        lay.forEach((l, c) => { const t = c < CLIPS.length ? 0 : TANZPLAN.zeit(loops[c - CLIPS.length].name, s.beat, U.uRate.value, plan);
          U.uClip.value[c].set(l.base, l.rows, l.beats, ((t % l.beats) + l.beats) % l.beats); });
        if (!kur) conduct(crowd);
        else { const stufe = +QS.get('stufe') || window.UMBAU?.stufe || 1; gehen(stufe >= 2 ? 2 : 1, MENGE[window.PUBLIKUM.menge] ?? 0); }
        U.uBeat.value = ((s.beat % 64) + 64) % 64; U.uGrow.value = s.grow ?? 1; U.uGal.value = s.gal ?? 1;
        if (o.himmel) sky();
        group.updateWorldMatrix(true, false); group.worldToLocal(U.uPos.value.copy(camera.position)); U.uFloor.value = group.localToWorld(P.set(0, .055, 0)).y;
        for (const q of people) if (q.p.weg) {                                     // to the bar and back, a round a minute
          const w = q.p.weg, t = (clock / 60 + q.seed) % 1, k = smooth(t < .5 ? t * 2 : 2 - t * 2, .1, .9);
          q.x = lerp(q.p.x, w.x, k); q.z = lerp(q.p.z, w.z, k); q.ry = Math.atan2(w.x - q.p.x, w.z - q.p.z) + (t < .5 ? 0 : PI); }
        cam.copy(camera.position); camera.getWorldDirection(dir);
        const cut = cam.distanceToSquared(last) > 6 || dir.dot(lastDir) < .97; last.copy(cam); lastDir.copy(dir);
        const schritt = Math.min(dt, .1) / .5;
        for (let i = 0; i < N; i++) { const q = people[i], w = q.state === 'weg' ? 0 : sichtbar(q); q.vis = cut || q.vis === undefined ? w : q.vis + clamp(w - q.vis, -schritt, schritt); dVis.setX(i, q.vis); }
        dVis.needsUpdate = true;
        if (cut || clock > sorted) { sorted = clock + .5; rank(cut); }
        let nb = 0, nm = 0;
        let nf = 0;
        for (let i = 0; i < N; i++) { const q = order[i]; if (q.state === 'weg') continue;
          const lod = kur ? (q.p.hinten ? 2 : 0) : i < NEAR ? 0 : i < NEAR + MID ? 1 : 2, z = lod < 2 && reihe?.platz(lod, q);
          if (z) write(z.m, z.i, q);
          else if (kur && !lod && reihe && !reihe.fertig()) continue;   // the guests are still loading: nobody rather than a swap
          else if (!lod) write(near, nb++, q); else if (lod === 1) write(mid, nm++, q); else write(far, nf++, q); }
        if (near) near.count = nb; if (mid) mid.count = nm; if (far) far.count = nf; reihe?.ende();
        let m = 0; for (let i = 0; i < N && m < MIR; i++) if (order[i].y < .4 && !order[i].p.up && order[i].state !== 'weg') write(mirror, m++, order[i]);
        for (let i = 0; i < N; i++) { const u = people[i], z = u.state === 'weg' || ['sitz', 'sofa', 'zurueck'].includes(u.p.pose) ? 0 : u.h; shade.setMatrixAt(i, M4.compose(P.set(u.x, u.y + .065, u.z), QT.setFromAxisAngle(Y, u.ry), S.set(z * .5, 1, z * .5))); }
        for (const x of meshes) if (x !== shade) flush(x); if (mirror) mirror.count = m; shade.instanceMatrix.needsUpdate = true;
      },
    };
  }
  window.PUBLIKUM = { auf, vorbau, ...api };
}
