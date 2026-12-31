// Cypher Vision · 16q-pult-modern (classic script, island broadcast, right after 16q-pult). The desk of a live coder, the standard in every
// world: a computer with two screens (code, step grid: the texture of 16q-pult-front) and its keyboard, a step sequencer lit by the real steps,
// pads, a small mixer, synth; two side wings (drum machine, pads, keys, bass synth, modular case, laptop). The finish follows the world.
// window.PULT.art('live'|'modern'|'vinyl') switches by hand (?pult=): 'modern' = four club players and a club mixer on the same riser,
// 'vinyl' = the turntables of 16q-pult. The old desk sinks into the table, the new one comes up. Own design, no brands.
// Screens run with STREAM.bar(), the mixer's meters follow the studio (/pegel) or the stage's own ear. Units: booth-local, 1 ≈ 31 cm.
// Written as the DJ sees it (+x his right, +z towards him), turned round into the booth like the vinyl desk.
{
  const V3 = THREE.Vector3, V2 = THREE.Vector2, M4 = THREE.Matrix4, PI = Math.PI;
  const TOP = 3.61, DZ = -.08, RI = TOP + .09, B = RI + .19;                  // table, top of the riser, top of the devices
  const PW = 1.14, PD = 1.56, PX = [-2.47, -1.27, 1.27, 2.47];                // players
  let seed = 71; const rnd = (a = 0, b = 1) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);

  // ---------------------------------------------------------------- textures
  const canvas = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint?.(c.getContext('2d'), w, h); return c; };
  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  // moulded plastic: fine grain for the bumps
  const grainT = tex(canvas(512, 512, (g, w) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); for (let i = 0; i < 60000; i++) { g.fillStyle = rnd() > .5 ? '#b0b0b0' : '#505050'; g.fillRect(rnd(0, w), rnd(0, w), 2, 2); } }), false);
  // roughness: fingerprints and dust, seen only where the light grazes
  const printsT = tex(canvas(1024, 1024, (g, w) => { g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 70; i++) { const x = rnd(0, w), y = rnd(0, w), a = rnd(0, 3.1), v = rnd() > .3 ? 60 : 240; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = `rgba(${v},${v},${v},.34)`; g.lineWidth = 2;
      for (let r = 4; r < 30; r += 4.5) { g.beginPath(); g.ellipse(rnd(-1, 1), rnd(-1, 1), r, r * 1.35, 0, rnd(0, 2), rnd(4, 6.3)); g.stroke(); } g.restore(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${rnd(.2, .8)})`; g.fillRect(rnd(0, w), rnd(0, w), rnd(1, 2.5), rnd(1, 2.5)); } }), false);

  // ---------------------------------------------------------------- materials
  const std = o => new THREE.MeshStandardMaterial({ envMap: scene.environment, envMapIntensity: .8, ...o });
  const M = {
    black: std({ color: 0x17181b, roughness: .72, roughnessMap: printsT, bumpMap: grainT, bumpScale: .5, metalness: .15 }),
    dark: std({ color: 0x2b2d32, roughness: .55, roughnessMap: printsT, metalness: .65, envMapIntensity: 1 }),
    metal: std({ color: 0xb4b8be, roughness: .68, roughnessMap: printsT, metalness: 1, envMapIntensity: 1 }),
    paint: std({ vertexColors: true, roughness: .5, envMapIntensity: .6 }),
    wood: std({ color: 0x7a5236, roughness: .45 }),
    leather: std({ color: 0x2a201c, roughness: .65 }),
  };
  window.STOFF?.auf(M.metal, 'stahl', { meter: 1.6, farbe: 0, staerke: .45, normal: .35 });
  window.STOFF?.auf(M.wood, 'nussbaum', { meter: 1.8, farbe: .35, staerke: .8, normal: .5 });
  window.STOFF?.auf(M.leather, 'leather_worn', { meter: 1, farbe: .2, staerke: .8, normal: 1 });

  // ---------------------------------------------------------------- geometry
  const xf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
  const rbox = (w, h, d, r = .025, s = 2) => {
    const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, half = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = new V3();
    for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)];
      for (let a = 0; a < 3; a++) { const k = Math.round((c[a] + .5) * n); v[a] = k <= s ? -half[a] + r * (1 - Math.cos(k / s * PI / 2)) : half[a] - r * (1 - Math.cos((n - k) / s * PI / 2)); }
      const inner = v.map((x, a) => Math.max(-half[a] + r, Math.min(half[a] - r, x))); q.set(v[0] - inner[0], v[1] - inner[1], v[2] - inner[2]).normalize();
      p.setXYZ(i, inner[0] + q.x * r, inner[1] + q.y * r, inner[2] + q.z * r); nn.setXYZ(i, q.x, q.y, q.z); }
    return g;
  };
  const cyl = (r, l, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n);
  const torus = (r, t, a = 48, b = 8, arc = PI * 2) => new THREE.TorusGeometry(r, t, b, a, arc).rotateX(PI / 2);
  const tube = (pts, r, n = 40, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n, r, k);
  const merge = list => { const gs = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry();
    for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { if (!gs[0].attributes[k]) continue;
      const a = new Float32Array(gs.reduce((s, g) => s + g.attributes.position.count * size, 0)); let o = 0;
      for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes.position.count * size; } out.setAttribute(k, new THREE.BufferAttribute(a, size)); }
    return out; };
  const tint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

  const group = new THREE.Group(); group.name = 'set-pult-modern'; group.visible = false; booth.add(group);
  const desk = new THREE.Group(); desk.rotation.y = PI; desk.position.z = 2 * DZ; group.add(desk);
  const ROLLEN = ['black', 'dark', 'metal', 'paint', 'wood', 'leather'];
  const zone = () => Object.fromEntries(ROLLEN.map(r => [r, []])), BINS = { m: zone(), c: zone(), l: zone() };    // club desk, both, live desk
  let Z = 'c';
  let W = new M4();                                                  // where the thing being built stands (the side wings turn)
  const put = (role, g, hex) => { if (hex !== undefined) tint(g, hex); BINS[Z][role].push(g.applyMatrix4(W)); return g; };
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); desk.add(m); return m; };
  const inst = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; list.forEach((x, i) => m.setMatrixAt(i, x)); desk.add(m); return m; };
  const at = (x, y, z, sx = 1, sy = sx, sz = sx) => W.clone().multiply(new M4().makeTranslation(x, y, z)).multiply(new M4().makeScale(sx, sy, sz));
  const screw = (x, y, z) => { put('metal', xf(cyl(.016, .008, 8), x, y, z)); };

  // ---------------------------------------------------------------- printed words: one sheet, every word a small transparent plane
  const printC = canvas(1024, 512), printG = printC.getContext('2d'), printed = { m: [], c: [], l: [] }, words = new Map(); let wx = 4, wy = 0;
  const word = (text, x, y, z, h = .045, color = '#c9ccd2', ry = 0) => {
    const key = text + color; let r = words.get(key);
    if (!r) { printG.font = '700 38px "Inter","DejaVu Sans",sans-serif'; const w = Math.ceil(printG.measureText(text).width) + 8; if (wx + w > 1020) { wx = 4; wy += 52; }
      printG.fillStyle = color; printG.textBaseline = 'middle'; printG.fillText(text, wx + 4, wy + 27); words.set(key, r = [wx, wy, w]); wx += w + 6; }
    const [u, v, w] = r, g = new THREE.PlaneGeometry(h * w / 50, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (u + uv.getX(i) * w) / 1024, 1 - (v + 2 + (1 - uv.getY(i)) * 50) / 512);
    printed[Z].push(xf(xf(g, 0, 0, 0, -PI / 2), x, y, z, 0, ry).applyMatrix4(W));
  };

  // ---------------------------------------------------------------- riser: aluminium frame, perforated black sheet, a lit edge
  const RW = 6.5, RD = 1.78, rz = DZ;
  const perfT = tex(canvas(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#000'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 9.5, 0, 7); g.fill(); } }), false);
  perfT.repeat.set(22, .42);
  put('black', xf(rbox(RW - .1, .018, RD - .1, .008, 1), 0, RI - .009, rz));
  for (const s of [-1, 1]) { put('metal', xf(rbox(RW, .026, .06, .01), 0, RI - .006, rz + s * (RD / 2 - .02))); put('metal', xf(rbox(RW, .022, .05, .009), 0, TOP + .011, rz + s * (RD / 2 - .02)));
    for (const x of [-RW / 2 + .025, -1.9, 0, 1.9, RW / 2 - .025]) put('metal', xf(rbox(.05, .08, .05, .012, 1), x, TOP + .045, rz + s * (RD / 2 - .02))); }
  const perf = std({ color: 0x23252a, metalness: .7, roughness: .5, alphaMap: perfT, alphaTest: .5, side: THREE.DoubleSide });
  mesh(merge([xf(new THREE.PlaneGeometry(RW, .085), 0, TOP + .045, rz - RD / 2 + .01, 0, PI), xf(new THREE.PlaneGeometry(RW, .085), 0, TOP + .045, rz + RD / 2 - .01)]), perf);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0x223344 });
  mesh(merge([-1, 1].map(s => xf(rbox(RW - .12, .012, .014, .004, 1), 0, RI - .026, rz + s * (RD / 2 - .012)))), edgeMat);

  // ---------------------------------------------------------------- the players
  const JR = .4, JX = .04, JZ = .28, SW = .9, SH = .5, TILT = .62, SCZ = -.53;
  const screenAt = (x, d = 0) => new M4().makeTranslation(x, B + .17, SCZ).multiply(new M4().makeRotationX(-PI / 2 + TILT)).multiply(new M4().makeTranslation(0, 0, d));
  const rings = [], btns = [], caps = [], knobs = [], leds = [], screens = [], jogTops = [], shadows = [];
  const led = (x, y, z, w, d, h = .014) => leds.push(at(x, y, z, w, h, d)) - 1;
  const PADHUE = ['#ff3d6e', '#ff8a1f', '#ffd21f', '#7ee83a', '#2fd6c4', '#2f9bff', '#8a63ff', '#ff5ad1'].map(c => new THREE.Color(c));
  const padLed = [], tempoCap = [], playBtn = [];
  Z = 'm';
  PX.forEach((x, p) => {
    put('black', xf(rbox(PW, .19, PD, .04, 3), x, RI + .095, 0));
    put('metal', xf(rbox(PW - .02, .008, PD - .02, .004, 1), x, B - .016, 0));
    put('dark', xf(rbox(PW - .035, .02, PD - .035, .009), x, B - .008, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) screw(x + sx * (PW / 2 - .05), B + .004, sz * (PD / 2 - .05));
    // the screen's housing: a slanted hump at the far end
    put('black', xf(rbox(SW + .12, .05, SH + .1, .022), 0, 0, 0, TILT).translate(x, B + .137, SCZ - .018));
    for (const sx of [-1, 1]) put('black', xf(rbox(.05, .17, .34, .02), x + sx * (SW / 2 + .035), B + .075, SCZ - .07));
    put('black', xf(rbox(SW + .1, .28, .05, .02), x, B + .11, SCZ - .24));
    screens.push({ m: screenAt(x, .012).multiply(new M4().makeScale(SW, SH, 1)), kind: 0, deck: p });
    // jog wheel: knurled metal side, rounded metal rim, dimpled top, a dial in the middle
    const jx = x + JX;
    put('dark', xf(cyl(JR + .035, .012, 64), jx, B + .004, JZ));
    for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2; put('metal', xf(new THREE.BoxGeometry(.012, .046, .018), 0, 0, JR - .002, 0, a).translate(jx, B + .035, JZ)); }
    put('metal', xf(new THREE.CylinderGeometry(JR - .006, JR - .006, .05, 80, 1, true), jx, B + .034, JZ));
    put('metal', xf(torus(JR - .022, .022, 80, 10), jx, B + .058, JZ));
    jogTops.push(xf(new THREE.RingGeometry(.145, JR - .03, 72, 4).rotateX(-PI / 2), jx, B + .066, JZ));
    put('metal', xf(torus(.148, .013, 56, 8), jx, B + .07, JZ)); put('black', xf(cyl(.142, .068, 48), jx, B + .036, JZ));
    screens.push({ m: at(jx, B + .0715, JZ).multiply(new M4().makeRotationX(-PI / 2)).multiply(new M4().makeScale(.27, .27, 1)), kind: 1, deck: p });
    rings.push(at(jx, B + .012, JZ, JR + .018));
    // eight hot cue pads
    for (let i = 0; i < 8; i++) { const px = x - .455 + i * .13; put('black', xf(rbox(.116, .014, .095, .006, 1), px, B + .005, -.205)); padLed.push(led(px, B + .015, -.205, .098, .076)); }
    word('HOT CUE', x - .41, B + .004, -.135, .036);
    // cue and play
    for (const [z, label] of [[.5, 'CUE'], [.685, 'PLAY']]) { put('metal', xf(torus(.078, .011, 36, 8), x - .46, B + .008, z)); put('dark', xf(cyl(.064, .034, 32), x - .46, B + .016, z));
      word(label, x - .46, B + .0345, z, .033); btns.push(at(x - .46, B + .02, z, .078)); playBtn.push(label); }
    // loop and beat keys, search
    for (const [bx, label] of [[-.47, 'IN'], [-.36, 'OUT'], [-.25, 'LOOP']]) { put('black', xf(rbox(.085, .022, .042, .009), x + bx, B + .008, -.075)); word(label, x + bx, B + .003, -.033, .028); }
    for (const bz of [.1, .2]) put('black', xf(rbox(.075, .022, .06, .012), x - .5, B + .008, bz));
    // tempo fader with its scale
    put('black', xf(rbox(.03, .006, .5, .003, 1), x + .515, B + .003, .39));
    for (let i = 0; i <= 12; i++) put('metal', xf(new THREE.BoxGeometry(i === 6 ? .045 : .024, .003, .005), x + .475, B + .002, .15 + i * .04));
    tempoCap.push(caps.push(at(x + .515, B, .39)) - 1);
    word('TEMPO', x + .49, B + .004, .69, .03);
    // USB slot with its stick
    put('metal', xf(rbox(.03, .05, .1, .008, 1), x - PW / 2 - .006, B - .07, -.55)); put('paint', xf(rbox(.11, .032, .07, .012), x - PW / 2 - .07, B - .07, -.55), [0xd8dade, 0xc22c4a, 0x1d8f86, 0xd8a21f][p]);
    word(String(p + 1), x + .43, B + .004, -.205 + .13, .06); word('CYPHER', x + .3, B + .004, .735, .038, '#8d929b');
    shadows.push([x, PW + .25, PD + .2, null, 'm']);
  });

  // ---------------------------------------------------------------- the mixer: six channels, effects, microphone, phones
  const MW = 1.34, STROM = [1, 2, 3, 5, 6, 9], chX = i => -.55 + i * .168;
  put('black', xf(rbox(MW, .2, PD, .035, 3), 0, RI + .1, 0));
  put('dark', xf(rbox(MW - .1, .022, PD - .03, .01), 0, B - .002, 0));
  for (const s of [-1, 1]) put('wood', xf(rbox(.05, .235, PD + .02, .02), s * (MW / 2 - .02), RI + .118, 0));
  const MY = B + .009;
  const meters = [];
  for (let i = 0; i < 6; i++) { const x = chX(i);
    for (const [z, label] of [[-.66, 'TRIM'], [-.5, 'HI'], [-.355, 'MID'], [-.21, 'LOW']]) { knobs.push({ x, z, ch: i, band: label }); if (!i) word(label, -.64, MY + .003, z, .028); put('black', xf(torus(.048, .004, 24, 4), x, MY + .002, z)); }
    put('black', xf(rbox(.022, .006, .42, .003, 1), x - .02, MY, .24));
    for (let k = 0; k <= 8; k++) put('metal', xf(new THREE.BoxGeometry(.02, .003, .004), x - .064, MY + .001, .06 + k * .045));
    meters.push(Array.from({ length: 12 }, (_, k) => led(x + .048, MY + .006, .43 - k * .034, .03, .022)));
    put('black', xf(rbox(.07, .02, .05, .012, 1), x - .01, MY + .006, -.03)); word('CUE', x - .01, MY + .0175, -.03, .022);
    word(String(i + 1), x - .02, MY + .003, .495, .04);
    caps.push(at(x - .02, B + .008, .2));
  }
  // crossfader
  put('black', xf(rbox(.46, .006, .024, .003, 1), -.13, MY, .63)); const xCap = caps.push(at(-.13, B + .008, .63).multiply(new M4().makeRotationY(PI / 2))) - 1;
  word('CROSSFADER', -.13, MY + .003, .72, .028);
  // effects with their little display, master meters
  screens.push({ m: at(.53, MY + .016, -.56).multiply(new M4().makeRotationX(-PI / 2)).multiply(new M4().makeScale(.22, .17, 1)), kind: 2, deck: 0 });
  put('black', xf(rbox(.25, .03, .2, .012), .53, MY, -.56));
  word('BEAT FX', .53, MY + .003, -.43, .032);
  for (const [z, x] of [[-.34, .53], [-.19, .47], [-.19, .59]]) { knobs.push({ x, z, ch: -1, band: 'FX' }); }
  for (let i = 0; i < 4; i++) { put('black', xf(rbox(.05, .02, .045, .01, 1), .455 + i * .05, MY + .004, -.07)); }
  const master = [0, 1].map(s => Array.from({ length: 12 }, (_, k) => led(.5 + s * .06, MY + .006, .43 - k * .034, .036, .022)));
  word('MASTER', .53, MY + .003, .495, .034); knobs.push({ x: .53, z: .62, ch: -1, band: 'MASTER' });
  word('CYPHER', -.47, MY + .003, .72, .042, '#8d929b');
  // phones socket, a plug and its coiled lead to the headphones on the riser edge
  put('metal', xf(cyl(.03, .02, 16), .36, RI + .1, PD / 2 + .008, PI / 2)); put('black', xf(cyl(.022, .09, 12), .36, RI + .1, PD / 2 + .06, PI / 2));
  // microphone on its gooseneck
  put('metal', xf(cyl(.045, .03, 20), -.62, B + .016, -.7)); put('metal', tube([[-.62, B, -.7], [-.66, B + .35, -.72], [-.7, B + .62, -.6], [-.66, B + .72, -.36]], .014, 40, 8));
  put('black', xf(cyl(.045, .14, 20, .038), -.655, B + .715, -.29, 1.83)); put('dark', xf(new THREE.SphereGeometry(.048, 16, 12), -.65, B + .7, -.21));
  shadows.push([0, MW + .3, PD + .2, null, 'm']);
  // cables out of the back of every device into a slot of the riser (the booth's front stays clear)
  put('black', xf(rbox(RW - .5, .008, .05, .003, 1), 0, RI + .002, -.86));
  for (const x of [...PX, 0]) for (const [o, c] of [[-.2, 0x16171a], [.05, 0x16171a], [.24, x ? 0x2a5bd8 : 0xc0392b]])
    put('paint', tube([[x + o, B - .1, -PD / 2 + .01], [x + o * 1.05, B - .09, -PD / 2 - .06], [x + o * 1.15, RI + .07, -.87], [x + o * 1.2, RI - .03, -.86]], .016, 14, 5), c);

  const NM = { led: leds.length, knob: knobs.length, cap: caps.length, screen: screens.length };     // everything before this belongs to the club desk
  Z = 'c';

  // ---------------------------------------------------------------- the side wings: aluminium stands with the groove gear, left and right of the DJ
  const GY = 3.42, steps = [], gpads = [], notes = [], aled = [];
  const knobAt = (x, y, z, s = 1) => knobs.push({ m: at(x, y, z, s).multiply(new M4().makeRotationY(rnd(-2.2, 2.2))), ch: -2 });
  const box = (role, w, h, d, x, y, z, hex, r = .02) => put(role, xf(rbox(w, h, d, Math.min(r, h * .45, w * .45, d * .45), 1), x, y, z), hex);
  const phones = (x, y, z, ry) => { const parts = [['black', torus(.2, .022, 28, 8, PI).rotateX(-PI / 2).translate(0, .06, 0)]];
    for (const s of [-1, 1]) parts.push(['dark', xf(cyl(.095, .07, 24), s * .2, .06, 0, 0, 0, PI / 2)], ['leather', xf(torus(.062, .03, 24, 8).rotateZ(PI / 2), s * .15, .06, 0)]);
    for (const [role, g] of parts) put(role, g.rotateY(ry).translate(x, y, z)); };
  for (const side of [1, -1]) {
    W = new M4().makeTranslation(side * 4.3, 0, 1.86).multiply(new M4().makeRotationY(-side * PI / 2));      // its near edge (+z) towards the DJ
    // the stand: four profiles, a frame, two braces, a perforated plate
    for (const x of [-1.02, 1.02]) { for (const z of [-.66, .66]) { box('metal', .08, GY - .05, .08, x, (GY - .05) / 2, z); box('black', .13, .05, .13, x, .025, z); }
      box('metal', .06, .06, 1.36, x, .5, 0); box('metal', .08, .07, 1.4, x, GY - .035, 0); }
    for (const z of [-.66, .66]) { box('metal', 2.06, .07, .08, 0, GY - .035, z); box('metal', 2.0, .05, .05, 0, .5, z); }
    box('dark', 2.02, .02, 1.3, 0, GY - .01, 0);
    put('paint', tube([[-.9, GY - .02, -.66], [-1.0, 2.2, -.8], [-.7, .2, -.9], [.2, .05, -1.1]], .022, 30, 5), 0x141517);
    if (side > 0) {
      // drum machine: sixteen lit keys in fours, twelve knobs, a little readout
      box('black', 1.34, .13, .8, -.3, GY + .065, .18, undefined, .035); box('metal', 1.3, .012, .76, -.3, GY + .132, .18);
      box('dark', 1.28, .012, .74, -.3, GY + .138, .18);
      for (let i = 0; i < 16; i++) { const x = -.885 + i * .0765 + Math.floor(i / 4) * .012; box('black', .068, .02, .12, x, GY + .148, .43); steps.push(led(x, GY + .164, .43, .052, .098, .018)); }
      for (let i = 0; i < 8; i++) knobAt(-.82 + i * .13, GY + .144, -.02, .95);
      for (let i = 0; i < 4; i++) knobAt(-.82 + i * .13, GY + .144, .17, .8);
      box('black', .26, .02, .14, .14, GY + .148, .17); aled.push(led(.14, GY + .161, .17, .21, .09, .006));
      word('RHYTHM', -.7, GY + .147, -.15, .05); word('CYPHER', .14, GY + .147, -.15, .036, '#8d929b'); word('STEP', -.82, GY + .147, .32, .034); word('PLAY', -.25, GY + .147, .25, .03);
      // pad box, four by four
      box('black', .62, .12, .78, .7, GY + .06, .18, undefined, .035); box('metal', .58, .014, .74, .7, GY + .122, .18);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = .505 + c * .13, z = .08 + r * .13; box('black', .118, .022, .118, x, GY + .136, z); gpads.push(led(x, GY + .153, z, .1, .1, .018)); }
      for (let i = 0; i < 3; i++) knobAt(.52 + i * .17, GY + .128, -.1, .85);
      // audio interface, tape, a drink, headphones
      box('dark', .66, .17, .32, -.6, GY + .085, -.42, undefined, .03); for (let i = 0; i < 4; i++) { knobAt(-.82 + i * .13, GY + .16, -.42, .7); aled.push(led(-.82 + i * .13, GY + .172, -.34, .026, .026, .008)); }
      put('paint', xf(torus(.1, .034, 28, 8), -.05, GY + .034, -.44), 0x9a9da3); put('paint', xf(torus(.085, .03, 28, 8), .0, GY + .09, -.45), 0x1b1c1f);
      put('paint', xf(cyl(.085, .3, 24, .1), .3, GY + .15, -.45), 0x9fb8c2); put('paint', xf(cyl(.09, .16, 24, .096), .3, GY + .09, -.45), 0xb8561c); put('metal', xf(torus(.1, .008, 28, 6), .3, GY + .3, -.45));
      phones(.74, GY, -.44, .5);
      for (const [a, b] of [[[-.6, -.57], [-.9, -.66]], [[.2, -.22], [-.3, -.6]], [[.7, -.22], [.9, -.66]]]) put('paint', tube([[a[0], GY + .07, a[1]], [(a[0] + b[0]) / 2, GY + .02, a[1] - .1], [b[0], GY + .02, b[1]], [b[0], GY - .25, b[1] - .08]], .014, 22, 5), 0x17181b);
    } else {
      // small keyboard: fifteen white keys
      box('black', 1.36, .09, .42, -.25, GY + .045, .42, undefined, .03);
      for (let i = 0; i < 15; i++) { const x = -.87 + i * .085; box('paint', .079, .03, .24, x, GY + .098, .48, 0xe6e4de, .008); if (![2, 6].includes(i % 7) && i < 14) box('paint', .048, .032, .14, x + .042, GY + .122, .42, 0x151518, .008); notes.push(led(x, GY + .116, .575, .04, .02, .006)); }
      for (let i = 0; i < 6; i++) knobAt(-.8 + i * .14, GY + .09, .27, .65);
      word('KEYS', .2, GY + .092, .27, .035, '#8d929b');
      // bass synth: brushed face, knobs in two rows, a row of keys
      box('black', .86, .14, .56, .6, GY + .07, -.08, undefined, .03); box('metal', .82, .012, .52, .6, GY + .145, -.08);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) knobAt(.27 + i * .132, GY + .15, -.24 + r * .14, r ? .85 : 1.05);
      for (let i = 0; i < 13; i++) { const x = .24 + i * .06; box('paint', .048, .024, .1, x, GY + .162, .11, [1, 3, 6, 8, 10].includes(i) ? 0x151518 : 0xd9d7d0, .006); aled.push(led(x, GY + .156, .04, .018, .018, .012)); }
      word('BASS LINE', .6, GY + .153, -.325, .04, '#17181b');
      // modular case leaning back, modules with sockets and patch cables
      const tilt = new M4().makeTranslation(.5, GY + .06, -.5).multiply(new M4().makeRotationX(-.42)), keep = W; W = W.clone().multiply(tilt);
      for (const x of [-.53, .53]) box('wood', .05, .56, .14, x, .27, 0);
      box('wood', 1.1, .05, .15, 0, .02, 0); box('black', 1.02, .52, .05, 0, .29, -.02);
      for (let i = 0; i < 6; i++) { const x = -.425 + i * .17; box(i % 2 ? 'metal' : 'dark', .162, .5, .014, x, .29, .012, undefined, .004);
        knobs.push({ m: W.clone().multiply(new M4().makeTranslation(x, .44, .02)).multiply(new M4().makeRotationX(PI / 2)).multiply(new M4().makeRotationY(rnd(-2, 2))).multiply(new M4().makeScale(.8, .7, .8)), ch: -2 });
        if (i % 3 === 0) knobs.push({ m: W.clone().multiply(new M4().makeTranslation(x, .32, .02)).multiply(new M4().makeRotationX(PI / 2)).multiply(new M4().makeScale(.62, .6, .62)), ch: -2 });
        for (let j = 0; j < 4; j++) put('metal', xf(torus(.016, .006, 10, 5), x + (j % 2 ? .035 : -.035), .09 + Math.floor(j / 2) * .08, .022, PI / 2));
        aled.push(leds.push(W.clone().multiply(new M4().makeTranslation(x + .05, .515, .024)).multiply(new M4().makeScale(.02, .02, .012))) - 1); }
      for (const [a, b, c] of [[[-.46, .09], [-.05, .17], 0xd8342c], [[-.22, .17], [.29, .09], 0xe8a91c], [[.12, .32], [.46, .17], 0x2a6fd8], [[-.39, .32], [.2, .32], 0x2fae5a], [[-.12, .09], [.39, .09], 0xe8e6e0]])
        put('paint', tube([[a[0], a[1], .02], [a[0], a[1] - .01, .09], [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - .09, .13], [b[0], b[1] - .01, .09], [b[0], b[1], .02]], .011, 28, 5), c);
      W = keep;
      // laptop on its stand
      for (const x of [-.88, -.36]) { put('metal', tube([[x, GY, -.14], [x, GY + .3, -.34], [x, GY + .26, -.6], [x, GY, -.62]], .022, 24, 6)); box('metal', .05, .03, .5, x, GY + .32, -.34); }
      box('metal', .7, .03, .46, -.62, GY + .345, -.34, undefined, .012); box('black', .62, .006, .24, -.62, GY + .362, -.4); box('dark', .2, .005, .11, -.62, GY + .362, -.19);
      const lid = new M4().makeTranslation(-.62, GY + .36, -.56).multiply(new M4().makeRotationX(-.25));
      put('metal', xf(rbox(.7, .46, .022, .01, 1), 0, .23, -.008).applyMatrix4(lid));
      screens.push({ m: W.clone().multiply(lid).multiply(new M4().makeTranslation(0, .235, .006)).multiply(new M4().makeScale(.66, .41, 1)), kind: 3, deck: 0 });
      put('paint', tube([[-.3, GY + .34, -.45], [-.1, GY + .03, -.55], [.0, GY + .02, -.66], [.0, GY - .3, -.75]], .012, 26, 5), 0x8d9097);
    }
    shadows.push([0, 2.5, 1.8, W.clone(), 'c']);
    W = new M4();
  }
  const NC = { led: leds.length, knob: knobs.length, cap: caps.length };

  // ---------------------------------------------------------------- the live desk: computer, keyboard, sequencer, pads, a small mixer, a synth
  Z = 'l';
  const SX = 1.36, SHH = .54, NEIG = .3, schirme = [], keys = [], seq = [], lpads = [], lmeter = [], lfader = [], rueck = [];
  box('black', .92, .09, .44, 0, RI + .045, -.52, undefined, .03); box('metal', .88, .012, .4, 0, RI + .092, -.52);
  word('CYPHER', 0, RI + .1, -.4, .05, '#8d929b');
  for (const s of [-1, 1]) {
    const stand = new M4().makeTranslation(s * .73, RI + .4, -.68).multiply(new M4().makeRotationY(-s * .2)).multiply(new M4().makeRotationX(-NEIG));
    put('black', xf(rbox(SX + .09, SHH + .09, .05, .022), 0, 0, -.032).applyMatrix4(stand)); put('metal', xf(rbox(SX + .02, .016, .02, .006, 1), 0, -SHH / 2 - .055, -.02).applyMatrix4(stand));
    put('metal', tube([[s * .22, RI + .09, -.55], [s * .45, RI + .12, -.76], [s * .7, RI + .36, -.76]], .032, 16, 8));
    rueck.push(led(0, 0, 0, .1, .1)); leds[leds.length - 1] = stand.clone().multiply(new M4().makeTranslation(0, -.12, -.064)).multiply(new M4().makeScale(.5, .018, .006));
    // left: the code line, wrapped once; right: the grid. Both cut from the one texture of 16q-pult-front.
    const teile = s < 0 ? [[0, 524 / 1024, 228 / 320, 1, SHH / 4, SHH / 2], [524 / 1024, 1, 228 / 320, 1, -SHH / 4, SHH / 2]] : [[0, 1, 0, 228 / 320, 0, SHH]];
    for (const [u0, u1, v0, v1, y, h] of teile) { const g = new THREE.PlaneGeometry(SX, h), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
      schirme.push(g.translate(0, y, 0).applyMatrix4(stand)); }
  }
  // typing keyboard
  box('black', 1.24, .05, .44, 0, RI + .025, .5, undefined, .02); box('dark', 1.2, .01, .4, 0, RI + .05, .5);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) keys.push(led(-.54 + i * .09 + (r % 2) * .012, RI + .062, .37 + r * .085, .072, .066, .016));
  // step sequencer: four rows of sixteen
  const SQ = -1.92;
  box('black', 1.56, .12, .82, SQ, RI + .06, .24, undefined, .035); box('metal', 1.52, .012, .78, SQ, RI + .122, .24); box('dark', 1.5, .01, .76, SQ, RI + .128, .24);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) { const x = SQ - .68 + i * .088 + Math.floor(i / 4) * .012, z = .13 + r * .13; box('black', .078, .016, .11, x, RI + .134, z); seq.push(led(x, RI + .147, z, .062, .092, .014)); }
  for (let i = 0; i < 6; i++) knobAt(SQ - .6 + i * .15, RI + .13, -.08, .9);
  word('STEP SEQUENCER', SQ + .42, RI + .135, -.07, .04);
  // a small synth behind it
  box('wood', 1.3, .17, .36, SQ, RI + .085, -.6, undefined, .025); box('metal', 1.24, .012, .32, SQ, RI + .172, -.6);
  for (let i = 0; i < 8; i++) knobAt(SQ - .5 + i * .143, RI + .178, -.64, 1);
  for (let i = 0; i < 12; i++) box('paint', .075, .02, .09, SQ - .5 + i * .091, RI + .185, -.5, [1, 3, 6, 8, 10].includes(i) ? 0x151518 : 0xd9d7d0, .006);
  // pads, four by four
  const PDX = 1.72;
  box('black', .7, .12, .72, PDX, RI + .06, .24, undefined, .035); box('metal', .66, .012, .68, PDX, RI + .122, .24);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = PDX - .225 + c * .15, z = .02 + r * .15; box('black', .134, .02, .134, x, RI + .132, z); lpads.push(led(x, RI + .149, z, .115, .115, .018)); }
  box('dark', .66, .15, .3, PDX, RI + .075, -.55, undefined, .03); for (let i = 0; i < 4; i++) knobAt(PDX - .2 + i * .13, RI + .15, -.55, .8);
  // the small mixer: six channels
  const MX = 2.66, lch = i => MX - .3 + i * .12;
  box('black', .82, .13, 1.34, MX, RI + .065, -.06, undefined, .035); box('dark', .76, .012, 1.28, MX, RI + .132, -.06);
  for (const x of [-.42, .42]) box('wood', .05, .16, 1.36, MX + x, RI + .08, -.06, undefined, .012);
  for (let i = 0; i < 6; i++) { const x = lch(i);
    for (const z of [-.58, -.44]) knobs.push({ x, y: RI + .138, z, ch: i, band: z < -.5 ? 'HI' : 'LOW' });
    put('black', xf(rbox(.018, .006, .34, .003, 1), x - .022, RI + .14, .3));
    lmeter.push(Array.from({ length: 8 }, (_, k) => led(x + .03, RI + .141, .12 - k * .045, .026, .03, .008)));
    lfader.push(caps.push(at(x - .022, RI + .14, .3)) - 1); word(String(i + 1), x, RI + .14, .53, .036); }
  phones(-2.95, RI, .25, 1.4);
  for (const [a, b] of [[[SQ, -.2], [-.5, -.66]], [[PDX, -.14], [.5, -.66]], [[MX, -.72], [.4, -.8]], [[0, .28], [0, -.3]]])
    put('paint', tube([[a[0], RI + .04, a[1]], [(a[0] + b[0]) / 2, RI + .02, Math.min(a[1], b[1]) - .08], [b[0], RI + .03, b[1]]], .013, 20, 5), 0x17181b);
  for (const x of [SQ, 0, PDX, MX]) shadows.push([x, x ? 1.7 : 1.4, 1.2, null, 'l']);
  Z = 'c';

  // ---------------------------------------------------------------- jog tops: concentric grip, a ring of hollows
  const jogC = canvas(1024, 1024, (g, w) => { const c = w / 2; g.fillStyle = '#2e3035'; g.fillRect(0, 0, w, w);
    for (let r = 180; r < 512; r += 6) { g.strokeStyle = `rgba(${r % 12 ? '0,0,0' : '255,255,255'},.14)`; g.lineWidth = 3; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, x = c + Math.cos(a) * 385, y = c + Math.sin(a) * 385, gr = g.createLinearGradient(x, y - 36, x, y + 36); gr.addColorStop(0, '#08090a'); gr.addColorStop(.65, '#1c1d21'); gr.addColorStop(1, '#8b8f97');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill(); }
    for (let i = 0; i < 40000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd(0, .1)})`; g.fillRect(rnd(0, w), rnd(0, w), 2, 2); } });
  const jogT = tex(jogC), jogMat = std({ map: jogT, bumpMap: jogT, bumpScale: 2.5, roughness: .52, roughnessMap: printsT, metalness: .55, envMapIntensity: 1.1 });
  const jogTop = mesh(merge(jogTops.map((g, i) => { const p = g.attributes.position, uv = g.attributes.uv, x = PX[i] + JX;           // same picture on every wheel
    for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getX(k) - x) / (2 * JR) + .5, .5 - (p.getZ(k) - JZ) / (2 * JR)); return g; })), jogMat);

  // ---------------------------------------------------------------- screens: a painted sheet for what changes with the chapter, the rest in the shader
  const atlas = canvas(2048, 1600), ag = atlas.getContext('2d'), atlasT = tex(atlas); atlasT.wrapS = atlasT.wrapT = THREE.ClampToEdgeWrapping;
  const RECT = d => [(d % 2) * 1024, (d >> 1) * 640, 1024, 640], WAVE = [24, 170, 976, 240], OVER = [24, 448, 976, 62], TIME = [760, 92, 232, 62];
  const uvRect = ([x, y, w, h]) => new THREE.Vector4(x / 2048, 1 - (y + h) / 1600, w / 2048, h / 1600);
  const F = (s, w = 700) => `${w} ${s}px "Inter","DejaVu Sans",sans-serif`;
  const fit = (g, text, x, y, max, size, w) => { do g.font = F(size, w); while (g.measureText(text).width > max && --size > 16); g.fillText(text, x, y); };
  function paintScreen(d, k, state) {
    const [x, y] = RECT(d), g = ag; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 1024, 640); g.clip();
    g.fillStyle = '#05070b'; g.fillRect(0, 0, 1024, 640); g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = '#121722'; g.fillRect(0, 0, 1024, 78); g.fillStyle = state === 'PLAY' ? '#2f9bff' : '#e8892a'; g.fillRect(0, 0, 92, 78);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = F(46, 800); g.fillText(String(d + 1), 46, 41); g.textAlign = 'left';
    if (k) {
      fit(g, k.name || '', 114, 40, 640, 48, 800); g.fillStyle = '#8f98a8'; fit(g, [k.stil, k.tonart].filter(Boolean).join('  ·  '), 114, 124, 420, 32, 500);
      g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = F(52, 800); g.fillText(Math.round(k.bpm || STREAM.bpm) + '.0', 1000, 34); g.fillStyle = '#8f98a8'; g.font = F(20); g.fillText('BPM', 1000, 66);
      g.fillText('REMAIN', 744, 124); g.textAlign = 'left';
    } else { g.fillStyle = '#8f98a8'; g.font = F(44, 700); g.fillText('CYPHER', 114, 40); }
    g.strokeStyle = '#1d2533'; g.lineWidth = 3; for (const r of [WAVE, OVER]) g.strokeRect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6);
    g.fillStyle = '#8f98a8'; g.font = F(24); g.fillText('GRID  4 / 4', 26, 540); g.textAlign = 'right'; g.fillText(state || '', 998, 540); g.textAlign = 'center';
    ['HOT CUE', 'LOOP', 'BEAT JUMP', 'SLIP'].forEach((s, i) => { g.fillStyle = i ? '#151b27' : '#1c3f6b'; g.fillRect(26 + i * 246, 568, 232, 52); g.fillStyle = '#dfe5ee'; g.font = F(24, 700); g.fillText(s, 142 + i * 246, 595); });
    g.restore(); atlasT.needsUpdate = true;
  }
  // digits for the running time and the fx display
  ag.textBaseline = 'middle'; ag.textAlign = 'center'; ag.fillStyle = '#fff'; ag.font = F(62, 700);
  [...'0123456789:-'].forEach((c, i) => ag.fillText(c, i * 64 + 32, 1316));
  { ag.fillStyle = '#04060a'; ag.fillRect(0, 1360, 320, 240); ag.fillStyle = '#7fd8ff'; ag.font = F(52, 800); ag.fillText('ECHO', 160, 1412); ag.fillStyle = '#dfe5ee'; ag.font = F(70, 800); ag.fillText('1 / 2', 160, 1494); ag.font = F(28); ag.fillStyle = '#8f98a8'; ag.fillText('CH 1-6  ·  BEAT', 160, 1564); }
  for (let d = 0; d < 4; d++) paintScreen(d, null, '');
  { const g = ag, x0 = 384, y0 = 1360; g.fillStyle = '#10141c'; g.fillRect(x0, y0, 384, 240); g.fillStyle = '#1b2230'; g.fillRect(x0, y0, 384, 24); g.fillStyle = '#c9d2e0'; g.textAlign = 'left'; g.font = F(16); g.fillText('CYPHER  ·  ARRANGE', x0 + 8, y0 + 13);
    ['#ff3d6e', '#ff8a1f', '#ffd21f', '#7ee83a', '#2fd6c4', '#2f9bff', '#8a63ff'].forEach((c, i) => { let x = 64; while (x < 376) { const w = Math.round(rnd(2, 7)) * 14; if (rnd() > .25) { g.fillStyle = c; g.fillRect(x0 + x, y0 + 34 + i * 28, Math.min(w - 2, 378 - x), 22); g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 3; k < Math.min(w - 6, 372 - x); k += 6) { const a = rnd(3, 16); g.fillRect(x0 + x + k, y0 + 45 + i * 28 - a / 2, 3, a); } } x += w; }
      g.fillStyle = '#232b3b'; g.fillRect(x0 + 6, y0 + 34 + i * 28, 50, 22); g.fillStyle = c; g.fillRect(x0 + 10, y0 + 40 + i * 28, 8, 10); }); }

  const scU = { uMap: { value: atlasT }, uPos: { value: [0, 0, 0, 0] }, uRem: { value: [0, 0, 0, 0] }, uLen: { value: [64, 64, 64, 64] }, uSeed: { value: [1, 2, 3, 4] }, uOn: { value: [0, 0, 0, 0] },
    uWave: { value: new THREE.Vector4(WAVE[0] / 1024, 1 - (WAVE[1] + WAVE[3]) / 640, WAVE[2] / 1024, WAVE[3] / 640) }, uOver: { value: new THREE.Vector4(OVER[0] / 1024, 1 - (OVER[1] + OVER[3]) / 640, OVER[2] / 1024, OVER[3] / 640) },
    uTime4: { value: new THREE.Vector4(TIME[0] / 1024, 1 - (TIME[1] + TIME[3]) / 640, TIME[2] / 1024, TIME[3] / 640) } };
  const scMat = new THREE.ShaderMaterial({ uniforms: scU,
    vertexShader: `attribute vec4 aRect; attribute vec2 aKind; varying vec2 vU; varying vec4 vR; varying vec2 vK;
      void main(){ vU = uv; vR = aRect; vK = aKind; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uPos[4], uRem[4], uLen[4], uSeed[4], uOn[4]; uniform vec4 uWave, uOver, uTime4;
      varying vec2 vU; varying vec4 vR; varying vec2 vK;
      float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
      vec3 bands(float tb, float y, float s, float kick){            // bass, mid, high of the track at bar tb
        float beat = fract(tb * 4.), part = floor(tb / 8.), quiet = step(.72, h(part * 3.1 + s));
        float lo = mix(.22 + .66 * exp(-beat * 5.) * kick, .12, quiet) * (.85 + .15 * h(floor(tb * 48.) + s));
        float mi = (.12 + .42 * h(floor(tb * 32.) * 1.7 + s)) * (.55 + .45 * h(part + s));
        float hi = .05 + .26 * h(floor(tb * 96.) * 2.3 + s) * step(.5, fract(tb * 8.) + .3);
        vec3 c = vec3(0.); if (y < lo) c = vec3(.03, .22, .85); if (y < mi) c = mix(c, vec3(.9, .36, .02), .85); if (y < hi) c = vec3(.85, .9, 1.); return c; }
      bool inside(vec2 p, vec4 r, out vec2 q){ q = (p - r.xy) / r.zw; return all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.))); }
      void main(){
        int d = int(vK.y + .5); int kind = int(vK.x + .5);
        float pos = uPos[d], len = uLen[d], s = uSeed[d], on = uOn[d]; vec3 c; vec2 q;
        if (kind == 1) {                                                           // the dial in the jog
          vec2 p = vU * 2. - 1.; float r = length(p), a = atan(p.x, p.y) / 6.28318; if (r > 1.) discard;
          float turn = pos * 1.3333;                                               // 33 rpm feel, from the track position
          float diff = abs(fract(a - turn + .5) - .5);
          c = vec3(.004, .006, .01);
          if (r > .68 && r < .9) c = diff < .025 ? vec3(.9, .95, 1.) * on + vec3(.15) : vec3(.012, .02, .035);
          if (r > .93) c = vec3(.02, .16, .42) * (.3 + .7 * on);
          float prog = clamp(pos / len, 0., 1.); if (r > .52 && r < .6) c = fract(a + 1.) < prog ? vec3(.03, .22, .7) : vec3(.014);
          if (r < .42) c = vec3(.02, .03, .045) + vec3(.55, .2, .02) * step(abs(p.y + .02), .02) * step(abs(p.x), .26) * on;
        } else {
          c = texture2D(uMap, vR.xy + vU * vR.zw).rgb;
          if (kind == 0) {
            if (on > .001 && inside(vU, uWave, q)) {
              float tb = pos + (q.x - .5) * 3., y = abs(q.y - .5) * 2.;
              c = vec3(.004, .006, .012);
              if (tb > 0. && tb < len) { c += bands(tb, y, s, 1.) * (.45 + .55 * on) * (q.x < .5 ? .55 : 1.);
                float bt = fract(tb * 4.) / 4.; if (bt < .006 && y > .86) c = fract(tb) < .1 ? vec3(.8, .06, .04) : vec3(.5); }
              if (abs(q.x - .5) < .0028) c = vec3(.95, .12, .06);
            }
            if (on > .001 && inside(vU, uOver, q)) {
              float tb = q.x * len; c = vec3(.004, .006, .012) + bands(floor(q.x * 240.) / 240. * len + .1, q.y, s, .8) * (tb < pos ? .25 : .75);
              if (abs(tb - pos) < len * .0022) c = vec3(1.);
            }
            if (on > .001 && inside(vU, uTime4, q)) {                              // remaining time, -MM:SS
              float t = max(0., uRem[d]), m = floor(t / 60.), sec = floor(t - m * 60.);
              int i = int(q.x * 6.); float f = fract(q.x * 6.);
              float g = i == 0 ? 11. : i == 1 ? floor(m / 10.) : i == 2 ? mod(m, 10.) : i == 3 ? 10. : i == 4 ? floor(sec / 10.) : mod(sec, 10.);
              vec4 tx = texture2D(uMap, vec2((g * 64. + 8. + f * 48.) / 2048., 1. - (1348. - q.y * 64.) / 1600.));
              c = mix(c, vec3(.9, .93, 1.), tx.r);
            }
          }
          if (kind == 3) { float x = .17 + .81 * fract(uPos[1] / 16.); if (abs(vU.x - x) < .004 && vU.y < .9) c = vec3(.9, .95, 1.); }
          c *= .92;
        }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` });
  { const g = new THREE.PlaneGeometry(1, 1), r = [], k = [];
    for (const s of screens) { const v = s.kind === 0 ? uvRect(RECT(s.deck)) : s.kind === 2 ? uvRect([0, 1360, 320, 240]) : s.kind === 3 ? uvRect([384, 1360, 384, 240]) : new THREE.Vector4(); r.push(v.x, v.y, v.z, v.w); k.push(s.kind, s.deck); }
    g.setAttribute('aRect', new THREE.InstancedBufferAttribute(new Float32Array(r), 4)); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(k), 2));
    inst(g, scMat, screens.map(s => s.m)); }

  // ---------------------------------------------------------------- everything lit, turned or slid: one instanced mesh each
  const lit = () => new THREE.MeshBasicMaterial();
  const ledMesh = inst(rbox(1, 1, 1, .16, 1), lit(), leds);
  const jogRing = inst(torus(1, .022, 72, 6), lit(), rings);
  const btnRing = inst(torus(1, .14, 36, 8), lit(), btns);
  const knobGeo = merge([tint(cyl(.04, .022, 12), 0x9aa0a8).translate(0, .011, 0), tint(cyl(.032, .07, 12, .028), 0x191a1e).translate(0, .057, 0), tint(cyl(.025, .006, 10), 0x2c2e34).translate(0, .095, 0), tint(new THREE.BoxGeometry(.007, .006, .032), 0xf4f6fa).translate(0, .099, -.012)]);
  const knobMat = std({ vertexColors: true, roughness: .36, metalness: .55, envMapIntensity: 1.2 });
  const knobMesh = inst(knobGeo, knobMat, knobs.map(k => k.m || at(k.x, MY, k.z)));
  const capGeo = merge([tint(rbox(.075, .05, .045, .012), 0x1b1c20).translate(0, .055, 0), tint(rbox(.077, .012, .008, .003, 1), 0xf4f6fa).translate(0, .078, 0), tint(new THREE.BoxGeometry(.01, .05, .022), 0xa0a4ac).translate(0, .02, 0)]);
  const capMesh = inst(capGeo, knobMat, caps);

  const blob = tex(canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.65)'); r.addColorStop(.65, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
  const schatten = ([x, w, d, m]) => m ? xf(new THREE.PlaneGeometry(w, d), 0, .006, 0, -PI / 2).applyMatrix4(m) : xf(new THREE.PlaneGeometry(w, d), x, RI + .003, 0, -PI / 2);
  // every still mesh has two shapes, one per desk ('m' club + both, 'l' both + live): no extra draw calls, and a hidden desk is really gone
  const doppelt = [], duo = (m, c, l, mat) => { const g = { modern: m.length + c.length ? merge([...m, ...c].map(x => x.clone())) : null, live: c.length + l.length ? merge([...c, ...l].map(x => x.clone())) : null };
    const o = mesh(g.live || g.modern, mat); doppelt.push([o, g]); };
  const sh = k => shadows.filter(x => x[4] === k).map(schatten);
  duo(sh('m'), sh('c'), sh('l'), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  const printT = tex(printC);
  duo(printed.m, printed.c, printed.l, std({ map: printT, transparent: true, alphaTest: .2, roughness: .6, emissive: 0xffffff, emissiveMap: printT, emissiveIntensity: .22, polygonOffset: true, polygonOffsetFactor: -2 }));
  for (const role of ROLLEN) if (BINS.m[role].length + BINS.c[role].length + BINS.l[role].length) duo(BINS.m[role], BINS.c[role], BINS.l[role], M[role]);
  const schirmMat = new THREE.MeshBasicMaterial({ color: 0x07070d }), schirm = mesh(merge(schirme), schirmMat);

  // which instances exist on which desk (the others shrink to nothing)
  const NULL = new M4().makeScale(0, 0, 0), stand0 = new Map();
  const teil = (m, von, bis) => { let o = stand0.get(m); if (!o) stand0.set(m, o = Array.from({ length: m.count }, (_, i) => { const x = new M4(); m.getMatrixAt(i, x); return x; }));
    for (let i = von; i < bis; i++) m.setMatrixAt(i, NULL); };
  let screenMesh = null; desk.traverse(o => { if (o.isInstancedMesh && o.material === scMat) screenMesh = o; });
  function zeige(art) {
    const live = art === 'live';
    for (const [o, g] of doppelt) o.geometry = (live ? g.live : g.modern) || o.geometry;
    for (const m of [ledMesh, knobMesh, capMesh, screenMesh]) { teil(m, 0, 0); stand0.get(m).forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true; }
    if (live) { teil(ledMesh, 0, NM.led); teil(knobMesh, 0, NM.knob); teil(capMesh, 0, NM.cap); teil(screenMesh, 0, NM.screen); }
    else { teil(ledMesh, NC.led, leds.length); teil(knobMesh, NC.knob, knobs.length); teil(capMesh, NC.cap, caps.length); }
    jogRing.visible = btnRing.visible = jogTop.visible = !live; schirm.visible = live;
  }

  // ---------------------------------------------------------------- levels and motion
  let meter = null;                                                  // the studio's channels; asked only while this desk stands
  const poll = async () => { if (group.visible) try { const d = await (await fetch('/pegel')).json(); meter = d.kanaele?.master ? d.kanaele : null; } catch (e) { meter = null; } setTimeout(poll, 200); };
  poll();
  const lvl = db => db == null ? 0 : Math.max(0, Math.min(1, (db + 42) / 40));
  const go = (v, x, up, down, dt) => v + (x - v) * (1 - Math.exp(-dt * (x > v ? up : down)));
  const col = new THREE.Color(), m4 = new M4(), mm = new M4();
  const hash = s => { let h = 7; for (const c of s || '') h = (h * 31 + c.charCodeAt(0)) % 997; return h; };
  const ch = STROM.map(() => ({ v: 0, f: 0, g: 0 })), mst = [0, 0], padV = new Array(32).fill(.08), deck = [0, 1, 2, 3].map(() => ({ on: 0, key: '', k: null }));
  const gv = [];
  let play = 1, kap = '', since = 99, xf01 = 0, env = scene.environment, step = 0;

  function load(d, k, state) { const key = k ? [k.name, k.stil, k.bpm, state].join('|') : state; if (deck[d].key === key) return;
    deck[d].key = key; deck[d].k = k; scU.uSeed.value[d] = hash(k?.name) / 7; scU.uLen.value[d] = k?.takte || 64; paintScreen(d, k, state); }

  function club(t, dt, st) {
    const bar = STREAM.bar(), bpm = STREAM.bpm || 130;
    if (st.kapitel.id !== kap) { if (kap) { play = play === 1 ? 2 : 1; since = 0; load(play === 1 ? 0 : 3, deck[3 - play].k, 'CUE'); } kap = st.kapitel.id; load(play, st.kapitel, 'PLAY'); }
    since += dt;
    if (since > 14 || !deck[3 - play].k) load(3 - play, st.danach, 'CUE');
    const takte = st.kapitel.takte || 64, tb = Math.max(0, st.kapitel_takt || 0);
    const beat = Math.floor(STREAM.beat()), kickOn = st.kick !== false;
    for (let d = 0; d < 4; d++) { const k = deck[d], is = d === play, old = since < 12 && d === 3 - play;
      k.on = go(k.on, is ? 1 : old ? .6 : k.k ? .35 : 0, 1.4, .8, dt);
      scU.uOn.value[d] = k.on;
      if (is) { scU.uPos.value[d] = tb; scU.uRem.value[d] = Math.max(0, takte - tb) * 240 / bpm; }
      else if (old) scU.uPos.value[d] += dt * bpm / 240;
      else { scU.uPos.value[d] = .02; scU.uRem.value[d] = (scU.uLen.value[d] || 64) * 240 / (k.k?.bpm || bpm); }
      const run = is || old;
      jogRing.setColorAt(d, col.set(is ? 0x2f9bff : old ? 0x2f9bff : k.k ? 0xe8892a : 0x55606e).multiplyScalar(is ? .8 : run ? .45 : .22));
      btnRing.setColorAt(d * 2, col.set(0xff9a20).multiplyScalar(!run && k.k ? .85 : .14));
      btnRing.setColorAt(d * 2 + 1, col.set(0x35e06a).multiplyScalar(run ? .85 : .16));
      // hot cue pads: how many streams play decides how many are bright; a soft step walks on the beat
      for (let i = 0; i < 8; i++) { const n = d * 8 + i, set = k.k ? .14 : .035;
        const want = run && st.an?.includes([1, 2, 3, 5, 6, 7, 9, 10][i]) ? .72 + (beat % 8 === i ? .18 : 0) : set;
        padV[n] = go(padV[n], want, 9, 3.5, dt); ledMesh.setColorAt(padLed[n], col.copy(PADHUE[i]).multiplyScalar(padV[n])); }
      caps[tempoCap[d]].makeTranslation(PX[d] + .515, B, .39 + Math.max(-.2, Math.min(.2, (bpm - (k.k?.bpm || bpm)) / 100 + (bpm - 132) / 400)));
    }
    for (let i = 0; i < 6; i++) { const c = ch[i];
      meters[i].forEach((n, k) => ledMesh.setColorAt(n, col.set(k > 9 ? 0xff2a1e : k > 7 ? 0xff9a1a : 0x2fe04e).multiplyScalar(.05 + .85 * Math.max(0, Math.min(1, c.v * 12 - k)))));
      caps[4 + i].makeTranslation(chX(i) - .02, B + .008, .42 - c.f * .34);
    }
    xf01 = go(xf01, play === 1 ? -.16 : .16, .5, .5, dt); caps[xCap].makeTranslation(-.13 + xf01, B + .008, .63).multiply(mm.makeRotationY(PI / 2));
    [0, 1].forEach(s => master[s].forEach((n, k) => ledMesh.setColorAt(n, col.set(k > 9 ? 0xff2a1e : k > 7 ? 0xff9a1a : 0x2fe04e).multiplyScalar(.05 + .85 * Math.max(0, Math.min(1, mst[s] * 12 - k))))));
  }
  function pegel(dt, st) {
    const bands = [A.bass, A.mid, A.high, A.bass, A.mid, A.level];
    for (let i = 0; i < 6; i++) { const c = ch[i], m = meter?.['strom/' + STROM[i]], on = st.an?.includes(STROM[i]);
      const level = meter ? lvl(m?.max_db) * .55 + lvl(m?.median_db) * .45 : on ? Math.min(1, bands[i] * 1.25) : 0;
      c.v = go(c.v, level, 16, 5, dt); c.f = go(c.f, on || level > .3 ? .66 + (i * 37 % 7) * .045 : .08, 1.6, 1.2, dt); c.g = go(c.g, on ? (i * 53 % 5) * .18 - .2 : -.5, 1.1, 1, dt);
    }
    const mm0 = meter ? meter.master : null;
    [0, 1].forEach(s => { mst[s] = go(mst[s], mm0 ? lvl(s ? mm0.max_db - 1 : mm0.median_db + 3) : Math.min(1, A.level * (1.4 + s * .25)), 14, 4, dt); });
    const kickOn = st.kick !== false, live = shown === 'live';
    knobs.forEach((k, i) => { let a = 0;
      if (k.m || (live ? i < NC.knob : i >= NM.knob)) return;                                                 // the knobs on the side wings stand still
      if (k.ch >= 0) { const c = ch[k.ch]; a = k.band === 'TRIM' ? c.g : k.band === 'LOW' ? (kickOn ? 0 : -1.6) * (k.ch < 2 ? 1 : .3) : k.band === 'HI' ? (st.art === 'aufbau' ? .9 : 0) + c.g * .4 : c.g * .6; }
      else a = k.band === 'MASTER' ? .5 : st.art === 'break' || st.art === 'aufbau' ? .9 : -1.1;
      k.a = go(k.a ?? a, a, 1.2, 1.2, dt); knobMesh.setMatrixAt(i, m4.makeTranslation(k.x, k.y || MY, k.z).multiply(mm.makeRotationY(-k.a))); });
  }
  const leuchte = (slot, n, want, hex, dt, up = 30, down = 6) => { gv[slot] = go(gv[slot] || 0, want, up, down, dt); ledMesh.setColorAt(n, col.set(hex).multiplyScalar(gv[slot])); };
  // the steps of this bar (window.LIVECODE): drums first, so that kick, snare and hat sit in the upper rows
  let rows = [], rowsC = -1, kick = null, snare = null, hat = null, muster = null, tipp = -99, zuletzt = -99; const texte = new Map();
  function takt(t) {
    const L = window.LIVECODE; if (!L) return;
    const cyc = Math.floor(STREAM.beat() / 4);
    if (cyc !== rowsC) { rowsC = cyc; const v = L.stimmen(cyc), d = v.filter(x => x.strom === 1), u = v.filter(x => x.strom !== 1);
      kick = d.find(x => x.name === 'bd') || d[0] || null; snare = d.find(x => /^(sd|cp|rim)$/.test(x.name)) || null; hat = d.find(x => /^(hh|oh|sh|rd)$/.test(x.name)) || null;
      rows = [kick, snare, hat, ...u, ...d].filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 4); }
    if (L.muster !== muster) { muster = L.muster; for (const m of muster) { const v = texte.get(m.strom); if (v !== undefined && v !== m.text) { tipp = t; zuletzt = performance.now() / 1000; } texte.set(m.strom, m.text); } }
  }
  const trifft = (row, s) => !!row && row.raster[s] === 'x';
  function live(t, dt) {
    const L = window.LIVECODE, im = STREAM.beat() / 4 % 1, s = im * 16, s16 = Math.floor(s) % 16;
    seq.forEach((n, i) => { const r = i >> 4, k = i & 15, v = rows[r], on = trifft(v, k), here = k === s16;
      leuchte(128 + i, n, on ? (here ? 1 : .42) : here ? .34 : .1, on ? L.farbe[v.strom] : 0xaab4c8, dt, 30, 7); });
    lpads.forEach((n, i) => { const v = [kick, snare, hat, rows[3]][i % 4], hit = i >= 12 && trifft(v, s16);
      leuchte(200 + i, n, hit ? .95 : v && i < 12 && (i * 5 + 3) % 16 === s16 ? .5 : .07, v ? L.farbe[v.strom] : PADHUE[i % 8], dt, 30, 7); });
    const schreibt = t - tipp < 2.2, taste = Math.floor(t * 11);
    keys.forEach((n, i) => leuchte(220 + i, n, schreibt && (taste * 17 + 5) % 52 === i ? .95 : .2, 0x9fc4ff, dt, 40, 9));
    for (let i = 0; i < 6; i++) { const c = ch[i];
      lmeter[i].forEach((n, k) => ledMesh.setColorAt(n, col.set(k > 6 ? 0xff2a1e : k > 4 ? 0xff9a1a : 0x2fe04e).multiplyScalar(.05 + .85 * Math.max(0, Math.min(1, c.v * 8 - k)))));
      caps[lfader[i]].makeTranslation(lch(i) - .022, RI + .14, .44 - c.f * .28); }
    for (const n of rueck) ledMesh.setColorAt(n, col.copy(window.UMBAU?.farben?.a || col.set(0x6cc6ff)).multiplyScalar(.5));
  }
  function gear(t, dt, st) {
    const kickOn = st.kick !== false;
    // the groove gear: a running light in sixteenths, pads by what plays, the synth's notes walk with the beat
    const s16 = Math.floor(STREAM.beat() * 4) % 16, b8 = Math.floor(STREAM.beat() * 2);
    const glow = (slot, n, want, hex, up, down) => leuchte(slot, n, want, hex, dt, up, down);
    steps.forEach((n, i) => glow(i, n, i === s16 ? .95 : (kick ? trifft(kick, i) : i % 4 === 0 && kickOn) ? .34 : .07, i === s16 ? 0xfff1d8 : 0xff5a1e));
    gpads.forEach((n, i) => glow(16 + i, n, st.an?.includes([1, 2, 3, 5, 6, 7, 9, 10][i % 8]) ? (i === (b8 * 5) % 16 ? .9 : .4) : .06, PADHUE[(i >> 2) * 2], 9, 3.5));
    notes.forEach((n, i) => glow(32 + i, n, i === [0, 7, 3, 10, 5, 12, 7, 2][b8 % 8] ? .85 : .03, 0x2fd6c4, 14, 4));
    aled.forEach((n, i) => glow(64 + i, n, .18 + .5 * Math.min(1, [A.bass, A.mid, A.high][i % 3] * 1.2), i === 0 ? 0x2a86c8 : [0x2fe04e, 0xff9a1a, 0x2f9bff][i % 3], 8, 3));
    const F2 = window.UMBAU?.farben; if (F2) edgeMat.color.copy(F2.a).multiplyScalar(.6);
    caps.forEach((m, i) => { if (shown === 'live' ? i >= NC.cap : i < NC.cap) capMesh.setMatrixAt(i, m); });
    for (const m of [capMesh, knobMesh]) m.instanceMatrix.needsUpdate = true;
    for (const m of [ledMesh, jogRing, btnRing]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  // the finish of each world: [bodies, metal, riser sheet]
  const KLEID = { holz: [0x4a2c1a, 0xb4b8be, 0x3a2618], led: [0x17181b, 0xb4b8be, 0x23252a], stein: [0x45403a, 0xc89a50, 0x2e2a26], messing: [0x3a2a18, 0xd0a155, 0x4a3820] }, ziel = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
  function kleid(dt) {
    const set = window.UMBAU?.jetzt, k = KLEID[set === 'club' || set === 'maschinen' ? 'led' : set === 'trommeln' ? 'stein' : set === 'flut' ? 'messing' : 'holz'], a = 1 - Math.exp(-dt);
    [M.black, M.metal, perf].forEach((m, i) => m.color.lerp(ziel[i].setHex(k[i]), a));
  }

  // ---------------------------------------------------------------- which desk stands: the live desk, unless somebody asks for another
  const vinyl = booth.getObjectByName('set-pult');
  let forced = new URLSearchParams(location.search).get('pult') || '', shown = '', k = 1, verbunden = false;
  const ease = x => x * x * (3 - 2 * x);
  updaters.push((t, dt) => {
    const st = STREAM.st; if (!st?.kapitel) return;
    const want = forced === 'modern' || forced === 'vinyl' ? forced : 'live';
    if (!shown) { shown = want; zeige(shown); }
    if (shown !== want) { k = Math.max(0, k - dt / 2.5); if (!k) { shown = want; zeige(shown); } } else k = Math.min(1, k + dt / 2.5);
    group.visible = shown !== 'vinyl'; vinyl.visible = shown === 'vinyl';
    group.position.y = vinyl.position.y = -1.25 * ease(1 - k);
    if (!verbunden && window.PULT.schirm) { verbunden = true; schirmMat.map = window.PULT.schirm.tex; schirmMat.color.set(0xffffff); schirmMat.needsUpdate = true; window.PULT.schirm.sicht(schirm); }
    if (scene.environment !== env) { env = scene.environment; for (const m of [...Object.values(M), perf, jogMat, knobMat]) m.envMap = env; }
    takt(t);
    if (!group.visible) return;
    kleid(dt); pegel(dt, st);
    if (shown === 'live') live(t, dt); else club(t, dt, st);
    gear(t, dt, st);
  });

  // ---------------------------------------------------------------- what the others ask: the cameras and the DJ's hands
  const jogX = () => PX[play] + JX, vinylNadel = window.PULT.nadel;
  Object.defineProperties(window.PULT, { modern: { get: () => group.visible }, spielt: { get: () => play }, stellt: { get: () => shown } });
  Object.assign(window.PULT, {
    art: a => { forced = a === 'modern' || a === 'vinyl' ? a : 'live'; },
    nadel: (v = new V3()) => shown === 'live' ? desk.localToWorld(v.set(0, RI + .36, -.55)) : group.visible ? desk.localToWorld(v.set(jogX(), B + .08, .05)) : vinylNadel(v),   // live: the screens
    mischer: (v = new V3()) => shown === 'live' ? desk.localToWorld(v.set(SQ, RI + .15, .2)) : desk.localToWorld(v.set(0, B, 0)),                                             // live: the sequencer
    pads: (v = new V3()) => shown === 'live' ? desk.localToWorld(v.set(PDX, RI + .15, .2)) : desk.localToWorld(v.set(4.2, GY + .15, 1.86)),
    hieb: { Left: 0, Right: 0 },                                   // how far a hand is down on a key or pad right now (16q-pult takes it off the height)
    // the head: towards the screens while a pattern is rewritten and every so often in between -> [amount 0..1, side -1|1]
    blick: (time, out) => { const live = shown === 'live', liest = live && (performance.now() / 1000 - zuletzt < 6 || Math.sin(time * .23) > .35); out[0] = liest ? 1 : 0; out[1] = Math.sin(time * .37) > 0 ? 1 : -1; return out; },
    // hands (booth coordinates; the DJ's right is -x). Live desk: both type when a pattern changes; else the right one hits the pads on kick and snare
    // and the left one works the sequencer keys and knobs. Club desk: one on the playing jog, now and then on its pads, the other on the mixer.
    // Returns how fast the hand follows.
    griff: (hand, time, want) => {
      if (!group.visible) return false;
      const R = hand === 'Right', side = R ? -1 : 1;
      window.PULT.hieb[hand] = 0;
      if (shown === 'live') {
        const s = STREAM.beat() * 4, s16 = Math.floor(s) % 16, f = s - Math.floor(s), schlag = f < .6 ? Math.sin(f / .6 * PI) : 0, lz = z => 2 * DZ - z;
        if (performance.now() / 1000 - zuletzt < 3.5) {                          // typing: small quick strokes, the hands take turns
          want.set(side * .34 + Math.sin(time * 3.1 + side) * .12, RI + .36, lz(.5) - .22 + Math.sin(time * 4.3 + side * 2) * .06);
          window.PULT.hieb[hand] = .07 * Math.max(0, Math.sin(time * 17 + (R ? 0 : PI))); return 5; }
        if (R) { const spielt = Math.sin(time * .16) > -.6, treffer = trifft(kick, s16) || trifft(snare, s16);
          if (spielt) { want.set(-PDX + (trifft(snare, s16) ? -.08 : .08), RI + .46, lz(.3) - .2); window.PULT.hieb.Right = treffer ? .15 * schlag : 0; }
          else want.set(-.34, RI + .38, lz(.5) - .22); }
        else { const phase = Math.sin(time * .14);
          if (phase > 0) { const col = Math.floor(time * .35) % 8; want.set(-SQ - .3 + col * .09, RI + .42, lz(.26) - .2); window.PULT.hieb.Left = s16 % 4 === 0 ? .1 * schlag : 0; }
          else want.set(-SQ - .25 + Math.cos(time * 2.2) * .035, RI + .44 + Math.sin(time * 2.2) * .035, lz(-.08) - .22); }          // turning a knob
        return 4.5;
      }
      const own = play === 1 ? 'Left' : 'Right';
      if (hand === own) { const pads = Math.sin(time * .21) > .55; want.set(-jogX() * (pads ? 1 : .84), B + (pads ? .2 : .26), 2 * DZ - (pads ? -.16 : .6) + Math.sin(time * 1.1) * .04); }
      else { const i = Math.max(0, Math.min(5, Math.round(2.5 + 2.4 * Math.sin(time * .17)))), eq = Math.sin(time * .11) > 0; want.set(side * .12 - chX(i) * .7, B + .3, 2 * DZ - (eq ? -.3 : .22) - Math.sin(time * .8) * .04); }
      return 1.6;
    },
  });
}
