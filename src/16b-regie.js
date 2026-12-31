// Cypher Vision · 16b-regie (classic script): the director of the island. Camera shots by section, cuts on bar lines, never the same
// shot twice in a row, and the LED wall: shader visuals and loops by mood. Loads after 16c-himmel (window.HIMMEL).
if (WELT === 'insel') {
  const H = window.HIMMEL, ease = x => x * x * (3 - 2 * x), lerp = THREE.MathUtils.lerp, V = () => new THREE.Vector3();
  modeLock = true;
  screen.userData.edge.visible = false;
  const su = screenUniforms;

  // ---------------------------------------------------------------- shots: f(u 0..1 over the shot, seconds, side ±1, pos, look)
  const set = (v, x, y, z) => v.set(x, y, z), gate = H.anchors.gate, tmp = V();
  const orbit = (p, a, r, y) => p.set(Math.sin(a) * r, y, Math.cos(a) * r);
  const SHOTS = {
    orbit:    (u, s, k, p, l) => { orbit(p, k * (-.9 + u * 1.3) + s * .004, 60, 18 + u * 4); set(l, 0, 7, -10); },
    crane:    (u, s, k, p, l) => { const e = ease(u); set(p, k * lerp(5, 20, e), lerp(2.6, 31, e), lerp(27, 46, e)); set(l, 0, lerp(8, 4, e), lerp(-4, -12, e)); },
    speakers: (u, s, k, p, l) => { set(p, k * lerp(-23, -7, u), 2.6 + u, lerp(17, 14, u)); set(l, k * lerp(0, 5, u), 8, -6); },
    shoulder: (u, s, k, p, l) => { set(p, k * lerp(4.2, 2.4, u), lerp(9.4, 8.4, u), lerp(-10, -7.5, u)); set(l, k * -1.5, 4.5, 14); },
    clouds:   (u, s, k, p, l) => { orbit(p, k * (.5 + u * .5), lerp(118, 96, u), lerp(-44, -16, u)); set(l, 0, -6, 0); },
    gate:     (u, s, k, p, l) => { const a = H.anchors.gateYaw + k * lerp(.45, .1, ease(u)), d = lerp(9.5, 8, u); set(p, gate.x + Math.sin(a) * d, lerp(2.4, 6, ease(u)), gate.z + Math.cos(a) * d); set(l, gate.x, lerp(4, 5.2, u), gate.z); },   // a close look at the set's arch
    tor:      (u, s, k, p, l) => { const a = H.anchors.gateYaw, dx = Math.sin(a), dz = Math.cos(a), d = lerp(8, -4, ease(u)); set(p, gate.x + dx * d, lerp(2.7, 3.6, u), gate.z + dz * d); set(l, gate.x - dx * 12, 3.6, gate.z - dz * 12); },   // once per chapter: through the set's arch
    wall:     (u, s, k, p, l) => { set(p, k * lerp(9, -5, u), lerp(14, 24, u), lerp(-18, -52, ease(u))); set(l, 0, 37, -125); },
    // for the sets: the whole silhouette from far off, a flight through the set past the booth, a close round through it
    totale:   (u, s, k, p, l) => { orbit(p, k * (-.55 + u * .7), lerp(104, 88, u), lerp(9, 24, u)); set(l, 0, 9, 0); },
    totale2:  (u, s, k, p, l) => { set(p, k * lerp(70, 56, u), lerp(40, 30, u), lerp(68, 76, u)); set(l, 0, 6, -4); },
    durch:    (u, s, k, p, l) => { const e = ease(u); set(p, k * lerp(17, 6.5, Math.sin(e * Math.PI)), lerp(5, 9, e), lerp(32, -20, e)); set(l, k * lerp(1, -3, e), lerp(7, 9, e), lerp(2, -34, e)); },
    kreisel:  (u, s, k, p, l) => { orbit(p, k * (1.9 - u * 1.5), 23, 6 + u * 7); set(l, 0, 6.5, 0); },
    sunward:  (u, s, k, p, l) => { const d = H.sunDir, n = Math.hypot(d.x, d.z) || 1, x = d.x / n, z = d.z / n;
                set(p, -x * lerp(56, 44, u) + z * k * 14, lerp(8, 14, u), -z * lerp(56, 44, u) - x * k * 14); set(l, x * 40, lerp(11, 14, u), z * 40); },
    meadow:   (u, s, k, p, l) => { orbit(p, k * (-.55 + u * .75), 27, 2.3 + u * 1.2); orbit(l, k * (.1 + u * .5), 11, 4.5); },
    top:      (u, s, k, p, l) => { orbit(p, k * u * .9, 30, lerp(62, 54, u)); set(l, 0, 0, -2); },
    side:     (u, s, k, p, l) => { set(p, k * lerp(112, 96, u), lerp(2, 14, u), lerp(34, -6, u)); set(l, 0, -4, -8); },
    tree:     (u, s, k, p, l) => { set(p, lerp(-6, -1, u), lerp(3, 8, u), lerp(15, 9, u)); set(l, -19, lerp(6, 9, u), -10); },
    whale:    (u, s, k, p, l) => { const w = H.whale.pos; set(p, w.x * .35 + k * 6, lerp(22, 26, u), 46); l.set(w.x, w.y - 2, w.z); },
    // close to the beautiful things: the record under the lamp, the grass at the edge, the roots underneath
    platte:   (u, s, k, p, l) => { const e = ease(u); set(p, k * lerp(6.2, 3.4, e), lerp(7.6, 6.7, e), lerp(7.4, 5.6, e)); set(l, k * lerp(2.6, 1.8, e), 4.3, .9); },
    moos:     (u, s, k, p, l) => { const a = k * (.35 + u * .3); orbit(p, a, 40, lerp(4.5, 6, u)); orbit(l, a + k * .18, 25, -.5); },
    wurzeln:  (u, s, k, p, l) => { orbit(p, k * (-.4 + u * .5), lerp(56, 50, u), lerp(-17, -7, u)); set(l, 0, -6, 0); },
    push:     (u, s, k, p, l) => { const e = u * u; set(p, k * lerp(16, 0, e), lerp(16, 6.4, e), lerp(46, 14, e)); set(l, 0, lerp(8, 6, e), -6); },
    // the strongest: low in front of the booth on the one, then away and up so the whole island, the sky and the lanterns open
    drop:     (u, s, k, p, l) => { const e = ease(Math.min(1, s / 11)), a = k * s * .012;
                orbit(p, a, lerp(15, 74, e), lerp(3, 25, e)); set(l, 0, lerp(5.5, 12, e), lerp(0, -8, e)); },
  };
  // the race under the island (16m-rennen, set maschinen): from over the rim down to it, and low behind the leader
  SHOTS.rennoben = (u, s, k, p, l) => { if (!window.RENNEN?.aktiv) return SHOTS.totale(u, s, k, p, l); window.RENNEN.oben(u, k, p, l); };
  SHOTS.rennnah = (u, s, k, p, l) => { if (!window.RENNEN?.aktiv) return SHOTS.totale(u, s, k, p, l); window.RENNEN.nah(p, l); };
  const tief = name => name === 'rennoben' || name === 'rennnah';
  // an appearance in the sky (17a): from the far side of the island, so it stands above it in the upper third; 'himmelnah' goes close
  const sky = V(), skyA = V(); let skyId = 0, skySeen = 0, skyNear = 0;
  const follow = () => { const a = window.WESEN?.auftritt; if (!a) return; if (a.id !== skyId) { skyId = a.id; sky.copy(a.pos); } else sky.lerp(a.pos, .04); skyA.copy(a.name === 'drache' ? a.head : a.pos); };
  SHOTS.himmel = (u, s, k, p, l) => { follow();
    if (window.WESEN?.auftritt && window.WESEN.auftritt.name !== 'drache') {          // a ship over the stage: from the front, past the booth
      set(p, k * lerp(40, 28, u), lerp(10, 13, u), lerp(60, 54, u)); set(l, sky.x * .6, 4 + Math.min(sky.y, 70) * .5, sky.z * .6); return; }
    const n = Math.hypot(sky.x, sky.z), x = n > 1 ? sky.x / n : 0, z = n > 1 ? sky.z / n : -1, d = lerp(82, 72, u), y = lerp(5, 9, u);
    set(p, -x * d + z * k * 10, y, -z * d - x * k * 10);
    const r = Math.min(n, 90), low = Math.atan2(2 - y, d), high = Math.atan2(Math.max(-5, sky.y) - y, d + r), pitch = low * .4 + high * .6 - .07;
    set(l, p.x + x * 100, p.y + Math.tan(pitch) * 100, p.z + z * 100); };
  SHOTS.himmelnah = (u, s, k, p, l) => { follow(); const a = window.WESEN?.auftritt;
    if (a?.name === 'drache') { const d = a.dir; l.copy(skyA).addScaledVector(d, -5); set(p, skyA.x + d.x * lerp(17, 12, u) - d.z * k * 17, skyA.y + lerp(-3, 4, u), skyA.z + d.z * lerp(17, 12, u) + d.x * k * 17); }
    else if (a?.name === 'qualle') { set(p, sky.x + k * lerp(14, 6, u), sky.y + lerp(8, 13, u), sky.z + lerp(42, 36, u)); set(l, sky.x, sky.y + 5, sky.z); }   // the pilot sits high on the cap
    else { set(p, sky.x + k * lerp(12, 3, u), sky.y + lerp(1, 6, u), sky.z + lerp(27, 22, u)); set(l, sky.x, sky.y + .5, sky.z); } };
  // both booth and wall in one picture
  SHOTS.buehne = (u, s, k, p, l) => { set(p, k * lerp(12, 4, u), lerp(7, 10, u), lerp(38, 31, u)); set(l, 0, 13, -30); };
  SHOTS.hoch = (u, s, k, p, l) => { orbit(p, k * (-.3 + u * .4), lerp(70, 62, u), lerp(24, 18, u)); set(l, 0, 12, -25); };
  // details: the floor motif from above, a speaker, the dancers, a piece of the running set
  SHOTS.boden = (u, s, k, p, l) => { orbit(p, k * (-.2 + u * .5), 19, lerp(36, 31, u)); set(l, 0, 0, 5); };
  SHOTS.boxen = (u, s, k, p, l) => { set(p, k * lerp(3.5, 6, u), lerp(5, 8.5, u), lerp(20, 16.5, u)); set(l, k * 11.5, 7.8, 3); };
  SHOTS.tanz = (u, s, k, p, l) => {
    const T = window.TAENZER, q = T.plaetze[k > 0 ? 1 : 0] || T.plaetze[0];
    if (T.form === 'wand') SHOTS.wall(u, s, k, p, l);
    else if (T.form === 'riese' || !q) { set(p, k * lerp(14, 6, u), lerp(9, 14, u), lerp(46, 40, u)); set(l, 0, 14, -60); }
    else { set(p, q.pos.x * .45 + k * lerp(2, -1, u), q.pos.y + q.h * .75, q.pos.z + q.h * lerp(2.3, 1.9, u)); set(l, q.pos.x * .85, q.pos.y + q.h * .5, q.pos.z); }
  };
  const thing = { at: V(), r: 5 };
  SHOTS.stueck = (u, s, k, p, l) => { const c = thing.at, d = thing.r * lerp(2.6, 2.1, u) + 4, a = Math.atan2(-c.x * .6, 14) + k * (u - .5) * .5;
    set(p, c.x + Math.sin(a) * d, c.y + thing.r * .4 + 2.5, c.z + Math.cos(a) * d); l.copy(c); };
  // low through the grass with the booth behind, and a slow macro ride along a flower patch (16w-wiese)
  SHOTS.halm = (u, s, k, p, l) => { set(p, k * lerp(9, 4, u), lerp(1.5, 2.1, u), lerp(27.5, 23, u)); set(l, 0, lerp(3.2, 4, u), 0); };
  SHOTS.blume = (u, s, k, p, l) => { const c = window.WIESE?.patch || { x: 7.5, z: 20 }, x = c.x + k * lerp(-2.4, 2.4, u); set(p, x, lerp(2.3, 2.05, u), c.z + 5); set(l, x - k * .5, .7, c.z); };
  const WIDE = { lauf: ['totale', 'buehne', 'speakers', 'totale2', 'crane', 'hoch', 'kreisel'], break: ['totale', 'hoch', 'totale2', 'buehne'], aufbau: ['buehne', 'crane', 'kreisel'] };
  const NEAR = { lauf: ['stueck', 'blume', 'platte', 'halm', 'boxen', 'boden', 'blume', 'moos', 'stueck', 'halm', 'meadow', 'gate', 'tor', 'wurzeln', 'tree'], break: ['blume', 'platte', 'halm', 'stueck', 'clouds', 'boden', 'platte'], aufbau: ['boxen', 'platte', 'stueck'] };

  // >>> club (16l-club): inside the room, not above it. A wide picture only every sixth cut.
  const CLUB = ['menge', 'theke', 'galerie', 'nass', 'turm', 'schulter'];
  SHOTS.menge = (u, s, k, p, l) => { set(p, k * lerp(5.5, 3, u), lerp(5.3, 5.7, u), lerp(25, 21, u)); set(l, 0, 5, 0); };
  SHOTS.theke = (u, s, k, p, l) => { set(p, lerp(17.6, 18.4, u), lerp(5.6, 5, u), lerp(9.5, 4, u)); set(l, 22, 3.2, lerp(-6, -8, u)); };
  SHOTS.galerie = (u, s, k, p, l) => { set(p, -20.3, lerp(13, 12.2, u), lerp(-10, -1, u)); set(l, lerp(0, 3, u), 2.5, lerp(7, 11, u)); };
  SHOTS.nass = (u, s, k, p, l) => { set(p, k * lerp(10, 6.5, u), lerp(1.3, 1.6, u), lerp(-8.6, -10, u)); set(l, k * -8, 3.2, -20); };
  SHOTS.turm = (u, s, k, p, l) => { set(p, k * lerp(17.5, 16, u), lerp(6.5, 8, u), lerp(16, 10.5, u)); set(l, k * 4, 5.5, -3); };
  SHOTS.schulter = (u, s, k, p, l) => { set(p, k * lerp(3.6, 2.6, u), lerp(9.6, 9, u), lerp(-7.5, -6, u)); set(l, k * -1, 3.8, 15); };
  SHOTS.anlauf = (u, s, k, p, l) => { const e = u * u; set(p, k * lerp(9, 0, e), lerp(9, 6, e), lerp(28, 13, e)); set(l, 0, lerp(6, 5.5, e), -6); };
  SHOTS.knall = (u, s, k, p, l) => { const e = ease(Math.min(1, s / 11)), a = k * s * .01; orbit(p, a, lerp(14, 30, e), lerp(3, 14, e)); set(l, 0, lerp(5.5, 7, e), lerp(0, -6, e)); };
  const CLUBNEAR = ['menge', 'nadel', 'theke', 'galerie', 'nass', 'boxen', 'turm', 'pult', 'schulter', 'durch', 'menge', 'stueck'];
  const CLUBWIDE = ['buehne', 'kreisel', 'totale'];
  const inClub = () => window.UMBAU?.jetzt === 'club';
  // <<< club

  // >>> decks (16q-pult): needle macro and the view over the DJ's shoulder across both decks to the meadow
  const pin = V();
  SHOTS.nadel = (u, s, k, p, l) => { window.PULT.nadel(pin);
    if (window.PULT.modern) { const o = pin.x < 0 ? -1 : 1; set(p, pin.x + o * lerp(1.15, .8, u), pin.y + lerp(1.75, 1.4, u), pin.z - lerp(.95, .7, u)); set(l, pin.x, pin.y, pin.z + .1); }   // jog wheel and display, from the DJ's side
    else { set(p, pin.x + lerp(1.15, .85, u), pin.y + lerp(.8, .58, u), pin.z + lerp(1.0, .75, u)); set(l, pin.x - .05, pin.y, pin.z + .04); } };
  // the club mixer from above, from the audience side: the DJ's arms stay behind it
  SHOTS.mischer = (u, s, k, p, l) => { if (!window.PULT.modern) return SHOTS.nadel(u, s, k, p, l); window.PULT.mischer(pin); set(p, pin.x + k * lerp(1.3, .7, u), pin.y + lerp(2.6, 2.2, u), pin.z + lerp(1.7, 1.3, u)); set(l, pin.x, pin.y, pin.z - .05); };
  SHOTS.pult = (u, s, k, p, l) => { set(p, k * lerp(2.8, 1.5, u), lerp(11.2, 10.4, u), lerp(-4.2, -3.3, u)); set(l, 0, 4.3, 2.7); };
  // drum machine and pads on the side wing: running light and pads from above, from the front
  SHOTS.pads = (u, s, k, p, l) => { if (!window.PULT.modern) return SHOTS.nadel(u, s, k, p, l); window.PULT.pads(pin); set(p, pin.x + lerp(1.6, 1.1, u), pin.y + lerp(2.3, 1.9, u), pin.z + lerp(1.7, 1.3, u)); set(l, pin.x, pin.y, pin.z); };
  if (window.PULT) { NEAR.lauf.splice(1, 0, 'nadel'); NEAR.lauf.splice(6, 0, 'pult'); NEAR.break.splice(1, 0, 'nadel'); NEAR.aufbau.push('pult'); NEAR.lauf.splice(10, 0, 'mischer'); CLUBNEAR.splice(4, 0, 'mischer'); NEAR.lauf.splice(13, 0, 'pads'); CLUBNEAR.splice(8, 0, 'pads'); }
  // <<< decks

  // >>> flut (16u): under water the camera swims. Long takes that drift and arc, no hard cuts
  const wet = () => window.UMBAU?.jetzt === 'flut';
  const ray = V(), ahead = V();
  SHOTS.treib = (u, s, k, p, l) => { orbit(p, k * (-.5 + u * .9), lerp(56, 46, u), 15 + 4 * Math.sin(u * 3.14)); set(l, 0, 10, -10); };
  SHOTS.sand = (u, s, k, p, l) => { orbit(p, k * (-.55 + u * 1.05), lerp(31, 28, u), lerp(2.6, 4.2, u)); set(l, 0, 7, -5); };
  SHOTS.rochen = (u, s, k, p, l) => { if (!window.FLUT) return SHOTS.treib(u, s, k, p, l); window.FLUT.manta(ray, ahead); const dx = ahead.x - ray.x, dz = ahead.z - ray.z, n = Math.hypot(dx, dz) || 1;       // under and behind the manta
    set(p, ray.x - dx / n * lerp(14, 11, u), Math.max(4, ray.y - lerp(8, 6, u)), ray.z - dz / n * lerp(14, 11, u)); l.copy(ahead).multiplyScalar(.85); l.y = ray.y - 2; };
  SHOTS.hinauf = (u, s, k, p, l) => { set(p, k * lerp(14, 3, u), lerp(2.4, 3.4, u), lerp(38, 31, u)); set(l, 0, lerp(16, 21, u), -30); };
  SHOTS.mit = (u, s, k, p, l) => { const a = k > 0 ? lerp(.45, 2.1, u) : lerp(2.7, 1.05, u); set(p, Math.cos(a) * 33, lerp(13, 11, u), Math.sin(a) * 28 + 3);      // along with the great shoal
    set(l, Math.cos(a + k * .8) * 13, 10, Math.sin(a + k * .8) * 13 - 4); };
  SHOTS.tang = (u, s, k, p, l) => { const a = lerp(-.3, .5, u); set(p, k * Math.cos(a) * 35, lerp(5, 8, u), Math.sin(a) * 35); set(l, 0, 7, -4); };          // through the kelp
  SHOTS.blick = (u, s, k, p, l) => { orbit(p, k * (-.2 + u * .5), lerp(46, 40, u), lerp(36, 30, u)); set(l, 0, 3, -3); };
  // <<< flut

  // ---------------------------------------------------------------- rides added for the plan: crowd, booth, a sweep, a pass by a neighbour island, and three that follow an event
  SHOTS.zurmenge = (u, s, k, p, l) => { const e = ease(u); set(p, k * lerp(10, 3, e), lerp(8, 5.4, e), lerp(40, 18, e)); set(l, 0, lerp(8, 7, e), -20); };   // out of the crowd's back towards the booth
  SHOTS.herpult = (u, s, k, p, l) => { const e = ease(u); set(p, k * lerp(7.5, 2, e), lerp(10.5, 13, e), lerp(-12, 9, e)); set(l, 0, lerp(4.5, 2, e), lerp(3, 24, e)); };   // from behind the booth over the gear into the crowd
  SHOTS.bogen = (u, s, k, p, l) => { const e = ease(u); orbit(p, k * lerp(1.35, .45, e), lerp(54, 44, e), lerp(6, 25, e)); set(l, 0, 8, -14); };
  const nb = { c: V(), r: 8 };
  SHOTS.vorbei = (u, s, k, p, l) => { const e = ease(u), n = Math.hypot(nb.c.x, nb.c.z) || 1, x = nb.c.x / n, z = nb.c.z / n, out = nb.r * 1.8 + 11, along = k * lerp(-2.4, 2.4, e) * nb.r;
    set(p, nb.c.x + x * out - z * along, nb.c.y + nb.r * .5 + lerp(3, 7, e), nb.c.z + z * out + x * along); l.copy(nb.c).multiplyScalar(1 - lerp(.3, .75, e)); l.y += 5 * lerp(.3, .75, e); };
  const ev = { name: '', at: V(), ziel: V(), r: 8 };                        // the event a ride follows, its place smoothed
  SHOTS.blickfang = (u, s, k, p, l) => { const a = ev.at; let x = a.x, z = a.z, n = Math.hypot(x, z);
    if (n < 4) { x = 0; z = -1; n = 1; } x /= n; z /= n;                      // booth in front, the event behind it
    const d = lerp(46, 37, u) + ev.r * .3, o = k * lerp(17, 9, u);
    set(p, -x * d - z * o, lerp(8, 13, u) + Math.max(0, z) * 8, -z * d + x * o); set(l, a.x * .6, Math.min(30, 2 + a.y * .6), a.z * .6); };
  SHOTS.gruppe = (u, s, k, p, l) => { const a = ev.at; set(p, a.x + k * lerp(9, 3.5, u), a.y + lerp(6.5, 5, u), a.z + lerp(14, 10, u)); set(l, a.x * .85, a.y + 1.8, a.z - 3); };
  SHOTS.begleit = (u, s, k, p, l) => { const a = ev.at, n = Math.hypot(a.x, a.z + 40) || 1, x = a.x / n, z = (a.z + 40) / n, d = lerp(38, 31, u) + Math.max(0, ev.r - 17), o = k * lerp(20, -8, u);
    set(p, a.x + x * d - z * o, Math.max(4, a.y + lerp(1, 9, u)), a.z + z * d + x * o); set(l, a.x * .8, a.y * .8 + 1.5, a.z * .8); };

  // ---- round a hero (17f): a quiet half circle with the whole figure at about two thirds of the picture, and a closer one on chest and face
  const hz = { c: V(), h: 4, ry: 0, az: 0, bogen: .7, hoch: 2.6, mitte: 2, r: 6 }, HELD = ['held', 'heldnah'];
  const rund = (p, l, a, r) => { p.set(hz.c.x + Math.sin(a) * r, hz.c.y + hz.hoch, hz.c.z + Math.cos(a) * r); l.set(hz.c.x, hz.c.y + hz.mitte, hz.c.z); };
  SHOTS.held = SHOTS.heldnah = (u, s, k, p, l) => rund(p, l, hz.ry + hz.az + k * (ease(u) - .5) * hz.bogen, hz.r * lerp(1.03, .97, u));
  const helden = () => STREAM.art === 'break' ? [] : (window.HELDEN?.stufen || []).filter(q => q.set === window.UMBAU?.jetzt && q.group.visible).flatMap(q => q.helden);
  // guests who stand between the lens and the figure
  const G0 = V(), G1 = V();
  function gaeste(eye, at) {
    const l = window.PUBLIKUM?.leute?.(); if (!l) return 0;
    G0.copy(eye); G1.copy(at); if (typeof island !== 'undefined' && island) { island.worldToLocal(G0); island.worldToLocal(G1); }
    const dx = G1.x - G0.x, dz = G1.z - G0.z, d2 = dx * dx + dz * dz || 1; let n = 0;
    for (const q of l) { const t = ((q.x - G0.x) * dx + (q.z - G0.z) * dz) / d2;
      if (t > .05 && t < 1 - 1.2 / Math.sqrt(d2) && Math.hypot(G0.x + dx * t - q.x, G0.z + dz * t - q.z) < 1 && G0.y + (G1.y - G0.y) * t < q.y + 1.8 * (q.h || 2.1)) n++; }
    return n;
  }
  // from the front if it is free, else further round or higher: the first way without a guest and without a set piece in front
  function stelle(h, nahe) {
    h.mesh.getWorldPosition(hz.c); h.mesh.getWorldDirection(G0); hz.ry = Math.atan2(G0.x, G0.z);
    const H = (window.HELDEN.cfg[h.name]?.hoehe || 1.85) * h.mesh.getWorldScale(G1).x, tv = 2 * Math.tan(camera.fov * Math.PI / 360);
    hz.h = H; // nearer than 3 units a surface is dithered away (16w): the closer view keeps its distance
    hz.r = H * (nahe ? .62 : 1) / (.66 * tv); hz.mitte = H * (nahe ? .76 : .5);
    const p = V(), l = V(), at = V(); let best = null;
    // the guests are as tall as she is, so no looking over them: a gap to look through, as near the front as there is one, and
    // a shorter arc if the gap is narrow
    let fertig = false;
    for (const bogen of [.7, .36]) { for (const hoch of nahe ? [.84, 1.05] : [.66, 1]) { for (const az of [0, -.25, .25, -.5, .5, -.75, .75, -1, 1, -1.25, 1.25, -1.5, 1.5]) {
      hz.hoch = H * hoch; let w = 0;
      for (const o of [-.5, 0, .5]) { rund(p, l, hz.ry + az + o * bogen, hz.r); at.copy(hz.c); for (const y of nahe ? [.75] : [.15, .45, .75]) { at.y = hz.c.y + H * y; w += gaeste(p, at); }
        if (!best || w < best[0] - .5) w += 20 * Math.max(0, (window.WEG?.verdeckt(p, l) || 0) - .1); }   // set pieces: only asked where the guests leave a chance (dear)
      if (!best || w < best[0] - .5) best = [w, az, hz.hoch, bogen];
      if (w < .5) { fertig = true; break; }
    } if (fertig) break; } if (fertig) break; }
    [, hz.az, hz.hoch, hz.bogen] = best;
  }

  // every change of picture that is not a cut is one continuous way: round the island's axis, never through the middle
  const from = { p: V(), l: V(), v: V(), lv: V(), t: -1, d: 0, turn: 0, hop: 0 }, last = { p: V(), l: V(), v: V(), lv: V(), t: -1 }, P0 = V(), L0 = V(), PP = V(), PL = V(); let seen = false;
  function fahr() { if (!seen) return; from.p.copy(last.p); from.l.copy(last.l); from.v.copy(last.v); from.lv.copy(last.lv); from.t = now; from.d = 0; }
  function glide(pos, look, at = now, peek = false) {
    if (from.t < 0) return;
    const s = Math.max(0, at - from.t), k = 1.1 * (1 - Math.exp(-s / 1.1));      // the old movement runs out softly
    P0.copy(from.p).addScaledVector(from.v, k); L0.copy(from.l).addScaledVector(from.lv, k);
    const a0 = Math.atan2(P0.x, P0.z), a1 = Math.atan2(pos.x, pos.z), r0 = Math.hypot(P0.x, P0.z), r1 = Math.hypot(pos.x, pos.z);
    let da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
    // outwards first and then round, inwards last: never a swing close around the booth
    const nah = y => { const c = Math.min(1, Math.max(0, y)); return c * c * c * (c * (c * 6 - 15) + 10); };
    const punkt = (x, turn, hop, p, l) => { const e = nah(x), a = a0 + turn * e, r = lerp(r0, r1, nah(r1 > r0 ? x * 1.5 : x * 1.5 - .5));
      p.set(Math.sin(a) * r, lerp(P0.y, pos.y, e) + Math.sin(Math.PI * e) * hop, Math.cos(a) * r); l.lerpVectors(L0, look, e); };
    if (!from.d) {
      // far out, the way round goes past the front and not between the island and the wall
      if (Math.max(r0, r1) > 55 && Math.abs(Math.atan2(Math.sin(a0 + da / 2), Math.cos(a0 + da / 2))) > 2.3) da -= Math.sign(da) * Math.PI * 2;
      const arc = Math.abs(da) * (r0 + r1) / 2 + Math.abs(r1 - r0) + Math.abs(pos.y - P0.y);
      from.d = THREE.MathUtils.clamp(arc / 7.5, 6, 18); from.turn = da; from.hop = P0.y < 14 && pos.y < 14 ? Math.min(10, arc * .08) : 0;
      // looked over once: would set pieces stand before the lens on the way? then higher, and if nothing opens, a cut on the phrase line
      if (window.WEG && !inClub()) { let best = 9; const h0 = from.hop;
        for (const plus of [0, 4, 9]) { let w = 0;
          for (const x of [.12, .25, .38, .5, .62, .75, .88]) { punkt(x, da, h0 + plus, PP, PL); w = Math.max(w, window.WEG.verdeckt(PP, PL)); }
          if (w < best - .05) { best = w; from.hop = h0 + plus; }
          if (w <= .12) break; }
        if (best > .3 && !peek && (STREAM.bar() - 1) % 8 < 1) { from.t = -1; from.d = 0; REGIE.camCut = true; return; }
      }
    }
    const da2 = from.turn + Math.atan2(Math.sin(da - from.turn), Math.cos(da - from.turn));   // the same way round as begun
    const x = Math.min(1, s / from.d);
    if (x >= 1) { if (!peek) from.t = -1; return; }
    punkt(x, da2, from.hop, PP, PL); pos.copy(PP); look.copy(PL);
  }
  // <<< flut

  // ---------------------------------------------------------------- line of sight: nothing thick close in front of the lens
  const eye = V(), aim = V(), dir = V(), box = new THREE.Box3(), size = V();
  const T3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // what stands on the island, as cells of .6 (rays against the triangles themselves cost up to 870 ms per cut, the cells under 1 ms)
  const C = .6, NX = 140, NY = 56, NZ = 140, grid = new Uint8Array(NX * NY * NZ), at = (x, y, z) => {
    const i = Math.floor(x / C) + NX / 2, j = Math.floor(y / C), k = Math.floor(z / C) + NZ / 2;
    return i < 0 || j < 1 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : i + NX * (k + NZ * j); };
  const A0 = V(), B0 = V(), C0 = V(), M = new THREE.Matrix4(), Mi = new THREE.Matrix4();
  function fill(o) {
    if (!o.visible || o.userData.frei) return;
    if (o.isMesh && o.material.opacity !== 0 && o.material.blending !== THREE.AdditiveBlending) {
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = (ix ? ix.count : p?.count) || 0;
      for (let q = 0; q < (o.isInstancedMesh ? Math.min(o.count, 600) : 1); q++) {
        M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(q, Mi); M.multiply(Mi); }
        for (let t = 0; t + 2 < n; t += 3) {
          A0.fromBufferAttribute(p, ix ? ix.getX(t) : t).applyMatrix4(M); B0.fromBufferAttribute(p, ix ? ix.getX(t + 1) : t + 1).applyMatrix4(M); C0.fromBufferAttribute(p, ix ? ix.getX(t + 2) : t + 2).applyMatrix4(M);
          const m = Math.min(24, Math.ceil(Math.max(A0.distanceTo(B0), A0.distanceTo(C0), B0.distanceTo(C0)) / C) || 1);
          for (let u = 0; u <= m; u++) for (let v = 0; u + v <= m; v++) { const a = u / m, b = v / m, w = 1 - a - b;
            const c = at(A0.x * w + B0.x * a + C0.x * b, A0.y * w + B0.y * a + C0.y * b, A0.z * w + B0.z * a + C0.z * b); if (c >= 0) grid[c] = 1; }
        }
      }
    }
    for (const c of o.children) fill(c);
  }
  let filled = '';
  function collect() {
    const U = window.UMBAU, set = U?.sets?.[U.jetzt], key = [U?.jetzt, set?.k === 1, U?.stufe, H.props?.length, H.arch?.id].join();
    if (key === filled) return; filled = key; grid.fill(0);
    for (const o of [...(H.props || []), ...(set?.g.visible ? [set.g] : [])]) { o.updateWorldMatrix(true, true); fill(o); }
  }
  // is anything on the way from the eye, up to far?
  const hits = (from, d, far) => { for (let l = .5; l < far; l += C * .7) { const c = at(from.x + d.x * l, from.y + d.y * l, from.z + d.z * l); if (c >= 0 && grid[c]) return true; } return false; };
  const toward = (from, to, far) => { dir.subVectors(to, from); const d = dir.length(); return hits(from, dir.divideScalar(d), Math.min(far, d - 2.5)); };
  const BOOTH_P = [T3(0, 4.6, 1), T3(-3, 3, 2.3), T3(3, 3, 2.3), T3(-2.5, 5, 1), T3(2.5, 5, 1)], WALL_P = [T3(0, 40, -125), T3(-32, 30, -125), T3(32, 30, -125), T3(0, 18, -125)], BOX_P = [T3(-11.5, 8, 3.5), T3(11.5, 8, 3.5)];
  const LENS = [[0, 0], [-.45, -.1], [.45, -.1], [0, -.45], [0, .4], [-.22, .15], [.22, .15]];
  function blocked(name, k, yaw, up, wide) {
    let score = 0;
    for (const u of [.1, .55, .95]) {
      SHOTS[name](u, u * len * 1.7, k, eye, aim);
      turn(eye, aim, yaw, up);
      if (eye.y > 0 && Math.hypot(Math.abs(eye.x) - 11.5, eye.z - 3) < 5 && eye.y < 14) score += 20;       // inside a speaker
      for (const [x, y] of LENS) { dir.subVectors(aim, eye).normalize(); size.crossVectors(dir, camera.up).normalize(); box.min.crossVectors(size, dir);
        dir.addScaledVector(size, x).addScaledVector(box.min, y).normalize();
        if (hits(eye, dir, Math.min(11, eye.distanceTo(aim) * .55))) score += x || y ? 2 : 5; }
      if (wide) { for (const q of BOOTH_P) if (toward(eye, q, 60)) score += 3; for (const q of WALL_P) if (toward(eye, q, 70)) score += 2; for (const q of BOX_P) if (toward(eye, q, 45)) score += 1; }
    }
    return score;
  }
  const turn = (p, l, yaw, up) => { if (yaw) { const x = p.x - l.x, z = p.z - l.z, c = Math.cos(yaw), s = Math.sin(yaw); p.x = l.x + x * c + z * s; p.z = l.z - x * s + z * c; } p.y += up; };
  const WAYS = [[1, 0, 0], [-1, 0, 0], [1, .28, 0], [1, -.28, 0], [-1, .28, 2], [-1, -.28, 2], [1, 0, 5], [-1, .55, 4], [1, -.55, 4]];
  window.REGIE_FEST = (x, y, z) => { const c = at(x, y, z); return c >= 0 && grid[c] === 1; };   // for the camera's way (16b-weg)
  // a piece of the set worth a close look: something of middle size standing on the island
  function findThing() {
    const U = window.UMBAU, g = U?.sets?.[U.jetzt]?.g, list = [];
    g?.visible && g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.visible) return; box.setFromObject(o); box.getSize(size); const m = Math.max(size.x, size.y, size.z);
      if (m > 1.5 && m < 9 && box.max.y > 1 && box.min.y < 8) { const c = box.getCenter(V()); if (Math.hypot(c.x, c.z) < 32) list.push([c, m / 2]); } });
    if (!list.length) return false;
    const [c, r] = list[(n * 7 + 3) % list.length]; thing.at.copy(c); thing.r = r; return true;
  }

  // ---------------------------------------------------------------- the wall: its pictures are built in 16v-wand; without it, simple shader visuals
  const VIS = { ruhig: [23, 17, 18, 19], lauf: [0, 2, 20, 1, 4, 3], aufbau: [1, 0, 5], drop: [20, 2, 4] };
  let visN = 0, wallBars = 0;
  function wall(art, drop) {
    const name = drop ? 'drop' : art === 'break' ? 'ruhig' : art;
    if (window.WAND) { window.WAND.szene(name); return; }
    const list = VIS[name]; visN++; mediaTarget = 0; setMode(list[visN % list.length]); su.uFlash.value = 0;
  }

  // ---------------------------------------------------------------- the plan: rides of 8 and 16 bars from the music and from what happens in the world (16b-ereignis).
  // A change of picture is a continuous way; a hard cut only on the drop and, rarely, onto a close detail on a phrase line
  let cur = null, curArt = '', since = 0, len = 8, side = 1, yaw = 0, lift = 0, n = 0, t0 = 0, now = 0, neu = false, checkAt = 0, cutBar = -99, zuletztEreignis = false;
  const log = window.REGIE_LOG = [], used = {}, gezeigt = {};
  const held = new URLSearchParams(location.search).get('shot');   // ?shot=platte holds one (tests)
  const LIB = {
    lauf: ['bogen', 'herpult', 'zurmenge', 'stueck', 'vorbei', 'pult', 'totale', 'crane', 'blume', 'nadel', 'durch', 'buehne', 'halm', 'mischer', 'totale2', 'platte', 'kreisel', 'pads', 'gate', 'speakers', 'meadow', 'boxen', 'wurzeln', 'hoch', 'tree', 'boden', 'moos', 'tor'],
    break: ['totale', 'platte', 'bogen', 'blume', 'nadel', 'hoch', 'vorbei', 'halm', 'clouds', 'totale2', 'stueck', 'herpult'],
    aufbau: ['herpult', 'crane', 'pult', 'kreisel', 'zurmenge', 'buehne', 'boxen'],
  };
  const FLUT_LIB = ['treib', 'rochen', 'herpult', 'sand', 'buehne', 'mit', 'pult', 'blick', 'tang', 'hinauf', 'nadel', 'zurmenge'];
  const CLUB_LIB = ['menge', 'nadel', 'theke', 'galerie', 'buehne', 'nass', 'boxen', 'turm', 'pult', 'schulter', 'durch', 'mischer', 'kreisel', 'stueck', 'pads'];
  const FAMILIE = { totale: 'weit', totale2: 'weit', hoch: 'weit', orbit: 'weit', side: 'weit', kreisel: 'weit', treib: 'weit', blick: 'weit', bogen: 'weit',
    pult: 'pult', nadel: 'pult', mischer: 'pult', pads: 'pult', herpult: 'pult', schulter: 'pult', buehne: 'pult', zurmenge: 'pult', menge: 'pult',
    stueck: 'detail', blume: 'detail', halm: 'detail', platte: 'detail', boxen: 'detail', boden: 'detail', moos: 'detail', meadow: 'detail', gate: 'detail', tor: 'detail', tree: 'detail', wurzeln: 'detail' };
  const AMPULT = ['pult', 'nadel', 'mischer', 'pads', 'herpult', 'buehne', 'zurmenge', 'menge', 'schulter'], NAHSCHNITT = ['nadel', 'mischer', 'pads', 'platte'];
  const da = name => {
    if (['nadel', 'pult', 'mischer', 'pads'].includes(name)) return !!window.PULT;
    if (name === 'gate' || name === 'tor') return !!H.anchors.gateOn;
    if (name === 'stueck') return findThing();
    if (name === 'vorbei') { const l = (window.NEBEN?.isles || []).filter(q => q.on); if (!l.length) return false; const q = l[(n * 3 + 1) % l.length]; nb.c.copy(q.spot); nb.r = q.r; return true; }
    return true;
  };
  // the way of a picture that is covered least: mirrored, a little turned or higher
  function sichten(name, wide, hart) {
    if (wet()) return [0, last.p.x < 0 ? -1 : 1, 0, 0];
    collect();
    const ms = performance.now(), own = CLUB.includes(name) || name.startsWith('himmel'), first = !hart && seen ? (last.p.x < 0 ? -1 : 1) : n % 4 < 2 ? 1 : -1;
    let best = null;
    for (const [k, y, up] of own ? WAYS.slice(0, 4) : WAYS) {
      const sc = blocked(name, k * first, y, up, wide);
      if (!best || sc < best[0]) best = [sc, k * first, y, up];
      if (sc <= 2) break;
    }
    (window.REGIE_MS ||= []).push(name + ' ' + best[0] + ' ' + Math.round(performance.now() - ms));
    if (window.REGIE_MS.length > 200) window.REGIE_MS.shift();
    if (own) best[0] = Math.min(best[0], 8);
    return best;
  }
  function nimm(name, way, takte, hart) {
    [, side, yaw, lift] = way; n++; hart ||= tief(name) || tief(cur);           // to and from the race only by cut
    cur = name; since = 0; t0 = now; len = takte; aside.t = -1; used[name] = STREAM.bar();
    if (hart || !seen || SHOTS[held]) { REGIE.camCut = true; from.t = -1; cutBar = STREAM.bar(); } else fahr();
    log.push(name); if (log.length > 80) log.shift();
  }
  function cut(name, wide = false, takte = 16, hart = false) { if (SHOTS[held]) name = held; nimm(name, sichten(name, wide, hart), takte, hart); }

  // the heroes: every 32 to 48 bars, the one longest unseen; whole figure and closer view in turn
  let heldBar = -99, heldN = 0, weit = false; const heldWann = {};
  const faellig = () => { const bar = STREAM.bar(); if (bar < heldBar) heldBar = bar - 99; return bar - heldBar; };
  function zeigeHeld(hart = false) {
    const l = helden(), h = l.slice().sort((a, b) => (heldWann[a.name] ?? -1e9) - (heldWann[b.name] ?? -1e9))[0]; if (!h) return false;
    const nahe = heldN % 2 === 1 && !hart, bar = STREAM.bar();
    stelle(h, nahe); heldN++; heldBar = heldWann[h.name] = bar; zuletztEreignis = true; ev.name = '';
    // always a cut: a way there from across the island would outlast the ride and lead through the guests
    nimm(nahe ? 'heldnah' : 'held', [0, heldN % 4 < 2 ? 1 : -1, 0, 0], nahe ? 4 : 8, true);
    return true;
  }

  // events: which pictures show them, and how soon again
  const HIMMELS = ['drache', 'ufo', 'uralt', 'luftschiff', 'qualle', 'boombox'];
  const bilder = name => {
    if (name === 'wal') return ['begleit', 'whale'];
    if (HIMMELS.includes(name)) return ['himmel', 'begleit', 'himmelnah'];
    if (name.startsWith('publikum:') || name.startsWith('oktopus:')) return ['gruppe'];
    return { 'taenzer:ring': ['totale', 'hoch'], 'taenzer:riese': ['zurmenge', 'totale'], 'taenzer:wand': ['wall', 'buehne'], 'taenzer:crew': ['tanz', 'blickfang'], 'taenzer:holo': ['tanz', 'blickfang'],
      seilbahn: ['blickfang'], roboter: ['blickfang'], umbau: ['bogen', 'totale2'], stufe: ['bogen', 'totale2'], manta: ['rochen'], rennen: ['rennoben', 'rennnah'] }[name];
  };
  const lebt = name => name === 'wal' ? H.whale.on && H.whale.pos : HIMMELS.includes(name) ? window.WESEN?.auftritt?.pos : null;
  let welt = [];                                                                       // the register, read once a bar
  function ereignis(bar) {
    let best = null;
    for (const e of welt) {
      if (!bilder(e.name) || e.beginn > bar + 4 || e.ende < bar + 4) continue;
      const tier = e.name === 'wal' || HIMMELS.includes(e.name);
      if (tier && (!lebt(e.name) || inClub() || (e.name === 'wal' && Math.abs(H.whale.pos.x) > 95))) continue;
      if (inClub() && !e.name.startsWith('taenzer')) continue;
      const g = gezeigt[e.name], ruhe = tier ? 48 : e.name === 'rennen' ? 24 : 96;
      if (g && bar >= g.bar && bar - g.bar < ruhe && !(tier && g.k < 2 && bar - g.bar >= 8)) continue;
      if (!best || e.wichtigkeit > best.wichtigkeit) best = e;
    }
    return best;
  }
  function zeige(e) {
    const bar = STREAM.bar(), g = gezeigt[e.name], k = g && (bar - g.bar < 48 || e.name === 'rennen') ? g.k : 0, list = bilder(e.name);
    ev.name = e.name; ev.r = e.radius; ev.ziel.copy(lebt(e.name) || e.ort); ev.at.copy(ev.ziel);
    let name = list[k % list.length];
    if (name === cur) name = list[(k + 1) % list.length];
    if (name === cur) return void (zuletztEreignis = false);
    if (e.name === 'rennen') { gezeigt[e.name] = { bar, k: k + 1 }; zuletztEreignis = true; return void nimm(name, [0, k % 4 < 2 ? 1 : -1, 0, 0], 8, true); }   // far below: nothing of the island to look past
    let way = sichten(name, false, false);
    if (way[0] > 8 && list.length > 1) { name = list[(k + 1) % list.length]; way = sichten(name, false, false); }
    gezeigt[e.name] = { bar, k: k + 1 }; zuletztEreignis = true;
    nimm(name, way, 16, false);
  }
  // the next picture from the library of this section: the one longest unseen, another family than now
  function pick(art) {
    const bar = STREAM.bar(), kap = STREAM.st?.kapitel?.start || 0;
    if (art !== 'aufbau' && faellig() >= 32 && !HELD.includes(cur) && zeigeHeld()) return;
    const e = !zuletztEreignis && art !== 'aufbau' && ereignis(bar);
    if (e) return zeige(e);
    const club = inClub(), lib = wet() ? FLUT_LIB : club ? CLUB_LIB : LIB[art] || LIB.lauf;
    const takte = art === 'aufbau' ? 8 : art === 'break' || wet() ? 16 : [16, 8, 16, 16, 8, 16][n % 6];
    const alt = (name, i) => (used[name] ?? -1e6 + (i * 7 + kap + n * 3) % lib.length);
    let list = lib.map((name, i) => [name, alt(name, i)]).filter(([name]) => name !== cur && (!FAMILIE[cur] || FAMILIE[name] !== FAMILIE[cur])).sort((a, b) => a[1] - b[1]).map(q => q[0]);
    if (zuletztEreignis) { const p = list.filter(q => AMPULT.includes(q)); if (p.length) list = p; }   // and back to what happens at the booth
    zuletztEreignis = false;
    let best = null, tries = 0;
    for (const name of list) {
      if (!da(name)) continue;
      const wide = WIDE.lauf.includes(name), hart = NAHSCHNITT.includes(name) && bar % 8 < 2 && bar - cutBar >= 32, way = sichten(name, wide, hart);
      if (!best || way[0] < best[1][0]) best = [name, way, hart];
      if (way[0] <= 8 || ++tries >= 4) break;
      used[name] = bar - 4;                                                    // covered from every side: not again soon
    }
    if (!best) return cut(club ? 'menge' : 'hoch', !club);
    nimm(best[0], best[1], takte, best[2]);
  }
  function drop() {
    curArt = 'lauf'; zuletztEreignis = false;
    if (wet()) { H.burst(); wall('lauf', true); wallBars = 0; return; }         // the stream passes where the camera is
    // every other drop that finds a hero due shows her, from the front with booth and wall behind
    if (!(weit && faellig() >= 32 && zeigeHeld(true))) { cut(inClub() ? 'knall' : 'drop', false, 8, true); weit = true; } else weit = false;
    H.burst(); wall('lauf', true); wallBars = 0;
  }
  const kapitel = () => { neu = true; };                                       // a new set grows in: show the whole island
  function takt(bar) {
    since++; wallBars++;
    const art = STREAM.art || 'lauf', toDrop = STREAM.toDrop();
    if (bar % 8 === 6) collect();                              // ready before the next ride
    welt = window.EREIGNIS?.liste(16) || [];
    const e = welt.find(q => q.name === ev.name); if (e && !lebt(e.name)) ev.ziel.copy(e.ort);
    if (wallBars >= 8 && bar % 8 === 1) { wall(art); wallBars = 0; }
    if (neu && bar % 8 === 1) { neu = false; curArt = art; zuletztEreignis = true; if (wet()) pick(art); else inClub() ? cut('menge') : cut('totale', true); wall(art); wallBars = 0; return; }
    if (art === 'aufbau' && toDrop > 3 && toDrop <= 8.5 && since >= 4 && curArt !== 'aufbau') { curArt = art; zuletztEreignis = false; return cut(wet() ? (cur === 'buehne' ? 'hinauf' : 'buehne') : inClub() ? 'anlauf' : 'push', false, 8, inClub()); }   // the hall: a cut, the way over to anlauf went through the set
    if (art === 'aufbau' && curArt === 'aufbau' && toDrop <= 8.5) return;       // on the way to the drop
    if (HELD.includes(cur)) {                                  // her ride is played to its end
      if (since < len || bar % 4 !== 1) return;
      curArt = art; return pick(art);
    }
    if (art !== 'aufbau' && toDrop > 9 && since >= 6 && bar % 4 === 1 && faellig() >= 40) { curArt = art; if (zeigeHeld()) return; }
    // something big has just appeared: set off at once, the way there is slow anyway
    const gross = art !== 'aufbau' && toDrop > 9 && since >= 6 && bar % 4 === 1 && ereignis(bar);
    if (gross && (gross.wichtigkeit >= 9 || gross.wichtigkeit >= 8 && !zuletztEreignis)) { curArt = art; return zeige(gross); }
    const fort = ev.name && cur && (cur === 'begleit' || cur.startsWith('himmel') || cur === 'gruppe') && !welt.some(q => q.name === ev.name);
    if (fort && since >= 4 && bar % 4 === 1) { ev.name = ''; curArt = art; return pick(art); }
    if (bar % 8 !== 1 || since < 4) return;
    if (art !== curArt || since >= len - 4) { curArt = art; pick(art); }
  }
  STREAM.on('drop', drop);
  STREAM.on('kapitel', kapitel);
  STREAM.on('takt', takt);

  const aside = { y: 0, up: 0, t: -1 };
  let tAlt = 0, leseseite = 0;
  function tick(t) {
    const dt = Math.min(.1, Math.max(0, t - tAlt)); tAlt = t; now = t;
    if (!cur) { curArt = 'lauf'; pick('lauf'); wall('lauf'); }
    const q = lebt(ev.name); if (q) ev.ziel.copy(q);
    ev.at.lerp(ev.ziel, 1 - Math.exp(-dt * .8));
    leseseite += ((window.LIVECODE?.an ? 1 : 0) - leseseite) * (1 - Math.exp(-dt / 1.5));
    // a set that has grown into the picture since it began: move aside, once
    if (!wet() && checkAt !== cur + n && t - t0 > 7 && !CLUB.includes(cur) && !cur.startsWith('himmel') && !HELD.includes(cur) && !tief(cur)) { checkAt = cur + n; collect(); const wide = WIDE.lauf.includes(cur);
      if (blocked(cur, side, yaw, lift, wide) > 8) { for (const [, y, up] of WAYS.slice(2)) if (blocked(cur, side, y, up, wide) <= 4) { aside.y = y; aside.up = up; aside.t = t; break; } } }
  }
  updaters.push(t => {
    tick(t);
    if (camMode !== 'free' && camMode !== 'shot') camMode = 'shot';
    if (!window.WAND) { su.uKick.value = STREAM.puls; su.uBright.value = .72 + H.dusk * .18; }
  });
  window.REGIE_PRUEF = { takt, tick, drop, kapitel, gaeste, helden,
    // one ride as a still, for the look over the rides: sets it up without a way and returns a camera function frozen at u
    stell(name, u, event) { if (HELD.includes(name)) { const h = helden()[0]; if (!h) return false; stelle(h, name === 'heldnah'); } else if (event) { const e = window.EREIGNIS.liste(64).find(q => q.name.startsWith(event)); if (!e) return false; ev.name = e.name; ev.r = e.radius; ev.ziel.copy(e.ort); ev.at.copy(e.ort); }
      if (name === 'vorbei' && !da(name)) return false;
      nimm(name, sichten(name, WIDE.lauf.includes(name), true), 8, true); t0 = now - u * len * 240 / (STREAM.bpm || 140); return true; } };       // for tools/kamera_pruef.js: the director without the clock
  const quer = V(), UP = new THREE.Vector3(0, 1, 0), vNeu = V();
  // whatever the way above does at a change of picture: the camera never takes more than 22 units/s2 and never turns faster than 34 degrees/s
  const aus = V(), av = V(), gv = V(), gAlt = V(), blickAlt = V(), bn = V(), acc = V(); let tW = null;
  function weich(pos, look) {
    const dt = tW === null ? -1 : now - tW; tW = now;
    bn.subVectors(look, pos); const weite = bn.length(); bn.divideScalar(weite || 1);
    if (REGIE.camCut || dt < 0 || dt > .25) { aus.copy(pos); gAlt.copy(pos); av.set(0, 0, 0); gv.set(0, 0, 0); blickAlt.copy(bn); return; }
    if (dt > 0) {
      gv.lerp(acc.subVectors(pos, gAlt).divideScalar(dt).clampLength(0, 30), 1 - Math.exp(-dt / .1)); gAlt.copy(pos);
      acc.subVectors(gv, av).multiplyScalar(12).addScaledVector(vNeu.subVectors(pos, aus), 36).clampLength(0, 22);
      av.addScaledVector(acc, dt); aus.addScaledVector(av, dt);
      const w = blickAlt.angleTo(bn), max = .6 * dt; if (w > max) bn.lerpVectors(blickAlt, bn, max / w).normalize();
      blickAlt.copy(bn);
    } else bn.copy(blickAlt);
    pos.copy(aus); window.WEG?.boden(pos); look.copy(pos).addScaledVector(bn, weite);
  }
  REGIE.camFn = (pos, look) => {
    const s = Math.max(0, now - t0), dur = len * 240 / (STREAM.bpm || 140);
    // ?shot=tour (tests): one club picture every two bars from bar 6
    const tour = held === 'tour' ? [...CLUB, 'totale'][Math.max(0, Math.floor((STREAM.bar() - 5) / 2)) % 7] : null;
    const name = tour || cur || 'orbit';
    // the finished way of the running shot, sec seconds after its start
    const bahn = (sec, p, l, peek) => {
      SHOTS[name](tour ? .5 : Math.min(1, sec / dur), sec, tour ? 1 : side, p, l);
      if (tour) return;
      // slid aside slowly, over 4 s, never a jump
      if (!wet() && !HELD.includes(name) && !tief(name)) { const m = aside.t > t0 ? ease(Math.min(1, (t0 + sec - aside.t) / 4)) : 0; turn(p, l, yaw + (aside.y - yaw) * m, lift + (aside.up - lift) * m); }
      glide(p, l, t0 + sec, peek);
    };
    bahn(s, pos, look, false);
    if (tour) return;
    // how fast the way runs, so the next one can start out of this movement
    const dt = now - last.t;
    if (REGIE.camCut || !seen || dt > .25) { last.v.set(0, 0, 0); last.lv.set(0, 0, 0); }
    else if (dt > .004) { const k = 1 - Math.exp(-dt * 5);
      last.v.lerp(vNeu.subVectors(pos, last.p).divideScalar(dt).clampLength(0, 12), k); last.lv.lerp(vNeu.subVectors(look, last.l).divideScalar(dt).clampLength(0, 12), k); }
    if (!seen || REGIE.camCut || dt > .004) { last.p.copy(pos); last.l.copy(look); last.t = now; seen = true; }
    if (!tief(name)) window.WEG?.weg(pos, look, { name, cut: REGIE.camCut, t: now, voraus: (tau, p, l) => bahn(s + tau, p, l, true) });
    // with the code panel in the lower right corner the motif stands left and up
    if (leseseite > .001) { const d = pos.distanceTo(look) * leseseite; quer.subVectors(look, pos).cross(UP).normalize(); look.addScaledVector(quer, d * .09); look.y -= d * .05; }
    if (inClub() || tief(name)) tW = null; else weich(pos, look);   // in the tight hall a lagging camera ends up behind things
  };
  camMode = 'shot'; REGIE.camCut = true;
}
