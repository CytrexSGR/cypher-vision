// Cypher Vision · 17c-gaeste (classic script, after 16g, 16h and 17b): the club's people in two other sets, in small named groups. It only wraps the
// sets' update(), their files stay as they are. In both sets a loose crowd dances right in front of the booth; 'trommeln' has more round the fire
// bowls, 'dachgarten' a few on the couch, on a blanket and at a railing by the front rim. Summer clothes. In 'maschinen' the groups in front of the booth only; none in 'flut'.
if (window.UMBAU && window.PUBLIKUM) {
  const PI = Math.PI, TAU = PI * 2, D2R = PI / 180, clamp = THREE.MathUtils.clamp;
  let seed = 53; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  let dropBeat = -1e9; STREAM.on('drop', () => { dropBeat = STREAM.beat(); });
  const person = (x, y, z, ry, pose) => ({ x, y, z, ry, pose, h: rnd(.93, 1.06) }), toDJ = (x, z) => Math.atan2(-x, 1 - z);

  // built on the first frame the set shows, not in its bau(): with ?umbau= or a page loaded mid-chapter 16f builds the set before this file is here
  const join = (name, places, opts) => {
    const set = UMBAU.sets[name]; if (!set) return;
    const update = set.update; let crowd = null, asked = false;
    set.update = (t, dt, k, stufe) => { update?.(t, dt, k, stufe);
      if (!asked) { asked = true; setTimeout(() => { crowd = PUBLIKUM.auf(set.g, places(set.g), { kuratiert: true, himmel: true, sommer: true, sanft: true, spiegel: false, frei, set: name, ...opts }); }, 0); }
      const since = STREAM.beat() - dropBeat, art = STREAM.art || 'lauf';
      crowd?.update(dt, { beat: STREAM.beat(), art, drop: art === 'lauf' && since >= 0 && since < 32, grow: clamp((k - .35) / .65, 0, 1) }); };
  };
  // a loose little group: [x, z, y?], facing the booth, one in three turned to the middle of the group
  const clique = (g, y, spots) => { const cx = spots.reduce((a, q) => a + q[0], 0) / spots.length, cz = spots.reduce((a, q) => a + q[1], 0) / spots.length;
    return spots.map(([x, z], i) => ({ ...person(x, y, z, (i % 3 === 2 ? Math.atan2(cx - x, cz - z) : toDJ(x, z)) + rnd(-.3, .3)), g })); };
  // in front of the booth: two groups on the wings of the stage (top .81), two on the grass to the left and right of the heroes (17b keeps the
  // floor before them free), the left wing stays free: record crate and amplifier
  const vorne = () => [
    ...clique('wiese-weit', .1, [[-6.6, 15.4], [-7.9, 17], [-8.6, 14.8]]), ...clique('pult-rechts', .81, [[5.9, 5.9], [7.1, 5.2], [4.8, 6.5]]),
    ...clique('wiese-links', .1, [[-4.2, 11], [-6.4, 10.2], [-5.8, 13.2], [-3.9, 12.9]]), ...clique('wiese-rechts', .1, [[6.8, 10.4], [8.8, 11], [9, 14.2], [7.4, 15.4]])];

  // Few guests, set on purpose (?gaeste, see 17b): 6 to 8 from the start, 12 to 14 after the drop. gast, farbe = model and colour (17h);
  // whoever comes later walks in from the side. Everybody stands: sitting and leaning guests would be built figures.
  const stellen = (liste, frueh) => liste.map((p, i) => Object.assign(p, { gast: [0, 1, 3, 2, 4][i % 5], farbe: (i / 5 | 0) % 3, stufe: frueh(p, i) ? 1 : 2,
    von: { x: p.x + (p.x < 0 ? -5 : 5), z: p.z + 3 } }));
  // of vorne(): 0-2 grass far left, 3-5 right wing of the stage, 6-9 grass left, 10-13 grass right
  // the free floor for the group dances (x, z, floor height): the wings of the stage, the grass below them, the rings round the fire bowls
  const frei = (x, z, y) => { const ax = Math.abs(x);
    if (y > .5) return ax > 4.5 && ax < 7.8 && z > 3.9 && z < Math.min(8, 9.5 - .577 * ax);
    if (ax < 3 && z > 12.5 && z < 19.5) return true;
    if (ax > 2.4 && ax < 7.2 && z > 9.6 && z < 14.8) return Math.min(Math.hypot(ax - 7.6, z - 12), Math.hypot(ax - 7.6, z - 13.5)) > .9;
    return Math.hypot(ax - 15, z - 5) > 5 && [62, 118, 242, 298].some(d => { const r = Math.hypot(x - Math.sin(d * D2R) * 17, z - Math.cos(d * D2R) * 17); return r > 3 && r < 5.8; }); };

  // trommeln: dancers in front of the stage, the rest round the fire bowls (16h: at 62, 118, 242 and 298 degrees, radius 17), a few of them sitting
  join('trommeln', () => [...stellen(vorne().filter((_, i) => ![2, 3, 5, 9].includes(i)), (p, i) => [0, 2, 4, 5, 6, 8].includes(i)), ...[62, 118].flatMap((deg, b) => { const fx = Math.sin(deg * D2R) * 17, fz = Math.cos(deg * D2R) * 17;
    return Array.from({ length: 2 }, (_, i) => { let a = i / 5 * TAU + b + rnd(-.25, .25), x, z; const r = rnd(3.9, 4.9);
      // round the bowl, past the two pedestals of the video dancers (16e, at +-15 / 5) and the stone beside the second bowl
      for (let n = 0; n < 16; n++, a += .4) { x = fx + Math.sin(a) * r; z = fz + Math.cos(a) * r; if (Math.hypot(Math.abs(x) - 15, z - 5) > 5 && Math.hypot(x - 18.8, z + 5.7) > 1.6) break; }
      return { ...person(x, .14, z, Math.atan2(fx - x, fz - z) + rnd(-.2, .2)), g: 'feuer-' + (b + 1), gast: (b * 2 + i + 2) % 5, farbe: 1, stufe: i ? 1 : 2, von: { x: x * 1.12, z: z + 4 } }; }); })], { glut: new THREE.Color(0xff8a34), budget: 110000 });

  // maschinen: the same places in front of the booth, lit by the furnaces; group dances stay between the lamp posts
  join('maschinen', () => stellen(vorne().filter((_, i) => i !== 2 && i !== 5), (p, i) => [0, 3, 5, 7, 8, 10].includes(i)), { glut: new THREE.Color(0xff7a24), budget: 80000, frei: (x, z, y) => Math.abs(x) < 7.8 && frei(x, z, y) });

  UMBAU.sets.orbit && (UMBAU.sets.orbit.update = UMBAU.sets.orbit.update.bind(UMBAU.sets.orbit)); join('orbit', () => stellen(vorne().filter((_, i) => [0, 1, 6, 7, 10, 11].includes(i)), () => true), { budget: 80000, frei: (x, z, y) => Math.abs(x) < 7.8 && frei(x, z, y) });

  join('dachgarten', group => {
    const gaeste = stellen(vorne().filter((_, i) => i !== 2 && i !== 5), (p, i) => [0, 3, 5, 7, 8, 10].includes(i)), std = o => new THREE.MeshStandardMaterial(o);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m; };
    // a checked blanket on the lawn
    const BX = -12, BZ = 19, cv = document.createElement('canvas'); cv.width = cv.height = 256;
    { const g = cv.getContext('2d'); g.fillStyle = '#b8463f'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(245,232,205,.55)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 14, 256); g.fillRect(0, i * 32, 256, 14); } }
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(7, 5.5), std({ map, roughness: 1, emissive: 0x160806 }), BX, .12, BZ).rotation.set(-PI / 2, 0, .3);
    // a wooden railing on the front rim
    const wood = std({ color: 0x7a4a28, roughness: .75, emissive: 0x180c05 }), at = (d, r = 28) => [Math.sin(d * D2R) * r, Math.cos(d * D2R) * r], post = new THREE.CylinderGeometry(.1, .12, 2.3, 8);
    for (let d = 31; d <= 46; d += 2.5) { const [x, z] = at(d); add(post, wood, x, 1.15, z);
      if (d < 46) { const [x2, z2] = at(d + 2.5); for (const y of [1.3, 2.25]) add(new THREE.BoxGeometry(Math.hypot(x2 - x, z2 - z), .14, .18), wood, (x + x2) / 2, y, (z + z2) / 2).rotation.y = -Math.atan2(z2 - z, x2 - x); } }
    return gaeste;
  }, { budget: 95000 });
}
