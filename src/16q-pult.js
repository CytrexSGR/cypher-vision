// Cypher Vision · 16q-pult (classic script, island broadcast). The DJ's two turntables and mixer on the booth, hand-built like the
// speakers (finish follows BOXEN.variante). Deck A plays the running chapter, deck B holds the next one; at the chapter change B starts,
// the other arm lifts and returns. The mixer's meters show the studio's real levels (/pegel). Units: booth-local, 1 ≈ 31 cm.
// Everything hangs in one group named set-pult, so 16y-tempo leaves it alone. window.PULT.nadel(v) = world position of the playing needle.
{
  const V3 = THREE.Vector3, V2 = THREE.Vector2, M4 = THREE.Matrix4, PI = Math.PI;

  // ---------------------------------------------------------------- the old desk goes: out of the booth and out of the lists others animate
  for (const d of decks) booth.remove(d.parent);
  booth.remove(boothFx.xfader.parent);
  decks.length = 0; mixerLeds.length = 0; boothFx.knobs.length = 0; boothFx.faders.length = 0;

  // ---------------------------------------------------------------- measures
  const TOP = 3.61, PLH = .34;                         // table top, top of a plinth above it (adjust for the DJ's hands)
  const DX = 2.14, DZ = -.08;                          // deck centres
  const S = TOP + PLH;                                 // deck surface
  const REC = S + .128;                                // record surface
  const CX = -.22, PX = .74, PZ = -.6, ARM = 1.14;     // platter centre x, arm pivot, effective length (deck-local)
  const R0 = .72, R1 = .35, RL = .29;                  // needle start and end radius, label radius
  const RPM = 100 / 3 / 60 * PI * 2;

  // ---------------------------------------------------------------- textures
  let seed = 23; const rnd = (a = 0, b = 1) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
  const canvas = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; };
  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const speckle = (g, w, h, n, a, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd(0, a)})`; g.fillRect(rnd(0, w), rnd(0, h), size, size); } };
  const grain = (base, dark) => canvas(1024, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = dark;
    for (let i = 0; i < 90; i++) { const y = rnd(0, h), a = rnd(2, 14), p = rnd(0, 6.3); g.globalAlpha = rnd(.1, .55); g.lineWidth = .6 + rnd() * rnd() * 8;
      g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / w * 2 * PI * 2 + p) * a + Math.sin(x / w * 2 * PI * 7 + p) * 1.5); g.stroke(); }
    g.globalAlpha = .35; g.fillStyle = dark; for (let i = 0; i < 6000; i++) g.fillRect(rnd(0, w), rnd(0, h), rnd(2, 9), 1); g.globalAlpha = 1; });
  const flat = col => canvas(512, 512, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); speckle(g, w, h, 14000, .06); });
  const brushed = col => canvas(512, 512, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 4200; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd(0, .09)})`; g.fillRect(rnd(-100, w), rnd(0, h), rnd(30, 220), 1); } });
  // roughness: a mean value, rubbed patches, hairline scratches
  const wear = (() => { const c = canvas(512, 512, (g, w, h) => { g.fillStyle = '#bbb'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(15, 80), v = rnd() > .5 ? 255 : 120, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},.35)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let i = 0; i < 320; i++) { const x = rnd(0, w), y = rnd(0, h), a = rnd(0, 6.3), l = 4 + rnd() * rnd() * 60; g.strokeStyle = `rgba(${rnd() > .4 ? '255,255,255' : '60,60,60'},${rnd(.15, .5)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .35); g.stroke(); } });
    return tex(c, false); })();

  // ---------------------------------------------------------------- materials; a finish per speaker design
  const std = o => new THREE.MeshStandardMaterial({ envMap: scene.environment, envMapIntensity: .8, ...o });
  const body = std({ roughnessMap: wear }), plate = std({ roughnessMap: wear }), metal = std({ roughnessMap: wear, metalness: 1, envMapIntensity: 1.3 });
  const brass = std({ color: 0xd9aa55, roughnessMap: wear, roughness: .42, metalness: 1, envMapIntensity: 1.3 });
  const black = std({ color: 0x0e0d0d, roughness: .55, envMapIntensity: .5 });
  const F = {};
  const finish = n => F[n] || (F[n] = {
    sound:    () => ({ body: [tex(grain('#7c431f', '#2e1306')), .5, 0, 0xffffff], plate: [tex(flat('#1d1612')), .6, .2, 0xffffff], metal: [0xd9aa55, .36] }),
    studio:   () => ({ body: [tex(grain('#4a2c1c', '#150a05')), .55, 0, 0xffffff], plate: [tex(flat('#a5a29a')), .75, 0, 0xffffff], metal: [0xaeb1b5, .42] }),
    maschine: () => ({ body: [tex(brushed('#6d7074')), .5, .8, 0xffffff], plate: [tex(brushed('#2a2c30')), .55, .6, 0xffffff], metal: [0x9aa0a8, .36] }) }[n]());
  let cur = '';
  const dress = n => { cur = n; const f = finish(n);
    for (const [m, [map, rough, met, col]] of [[body, f.body], [plate, f.plate]]) { m.map = map; m.roughness = Math.min(1, rough * 1.35); m.metalness = met; m.color.set(col); m.needsUpdate = true; }
    metal.color.set(f.metal[0]); metal.roughness = f.metal[1] * 1.3; };
  dress('sound');

  // ---------------------------------------------------------------- geometry helpers
  const xf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
  const rbox = (w, h, d, r = .04, s = 3) => {                      // box with truly rounded edges
    const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, half = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = new V3();
    for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)];
      for (let a = 0; a < 3; a++) { const k = Math.round((c[a] + .5) * n); v[a] = k <= s ? -half[a] + r * (1 - Math.cos(k / s * PI / 2)) : half[a] - r * (1 - Math.cos((n - k) / s * PI / 2)); }
      const inner = v.map((x, a) => Math.max(-half[a] + r, Math.min(half[a] - r, x))); q.set(v[0] - inner[0], v[1] - inner[1], v[2] - inner[2]).normalize();
      p.setXYZ(i, inner[0] + q.x * r, inner[1] + q.y * r, inner[2] + q.z * r); nn.setXYZ(i, q.x, q.y, q.z); }
    return g;
  };
  const cyl = (r, l, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n);
  const torus = (r, t, a = 48, b = 10, arc = PI * 2) => new THREE.TorusGeometry(r, t, b, a, arc).rotateX(PI / 2);
  const tube = (pts, r, n = 40, k = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n, r, k);
  const boxUV = g => { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;       // grain along x, same size everywhere
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const [u, v] = ax > ay && ax > az ? [p.getZ(i), p.getY(i)] : ay > az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]; uv.setXY(i, u / 2.6, v / 1.3); } return g; };
  const merge = list => { const gs = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry();
    for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { if (!gs[0].attributes[k]) continue;
      const a = new Float32Array(gs.reduce((s, g) => s + g.attributes.position.count * size, 0)); let o = 0;
      for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes.position.count * size; } out.setAttribute(k, new THREE.BufferAttribute(a, size)); }
    return out; };
  const tint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

  const group = new THREE.Group(); group.name = 'set-pult'; booth.add(group);
  // Decks and mixer are written as their player sees them (+z = towards him); the DJ stands on the far side, so all of it is turned round here:
  // `desk` holds what moves, put() turns what is baked. Crate, headphones and cables stay in booth coordinates (turned = false).
  const desk = new THREE.Group(); desk.rotation.y = PI; desk.position.z = 2 * DZ; group.add(desk); let turned = true;
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); (turned ? desk : group).add(m); return m; };
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; (turned ? desk : group).add(m); return m; };
  const bins = { body: [], plate: [], metal: [], brass: [], black: [] };
  const put = (role, g) => { if (role === 'body' || role === 'plate') boxUV(g); if (turned) g.rotateY(PI).translate(0, 0, 2 * DZ); bins[role].push(g); return g; };
  const m4 = new M4(), mm = new M4(), col = new THREE.Color();
  const screw = (x, y, z) => { put('metal', xf(cyl(.028, .012, 12), x, y, z)); put('black', xf(new THREE.BoxGeometry(.04, .006, .008), x, y + .007, z, 0, rnd(0, 3))); };

  // ---------------------------------------------------------------- the two plinths
  const decksX = [-DX, DX];
  for (const x of decksX) {
    for (const fx of [-.93, .93]) for (const fz of [-.78, .76]) {                 // feet: rubber pad, brass collar
      put('black', xf(cyl(.11, .035, 20), x + fx, TOP + .018, DZ + fz)); put('brass', xf(cyl(.13, .07, 24, .105), x + fx, TOP + .07, DZ + fz)); }
    put('body', xf(rbox(2.2, .17, 1.9, .055, 4), x, TOP + .19, DZ));
    put('metal', xf(rbox(2.13, .018, 1.83, .008, 2), x, TOP + .282, DZ));         // the fine line between wood and top plate
    put('plate', xf(rbox(2.14, .05, 1.84, .022), x, S - .025, DZ));
    for (const sx of [-1.01, 1.01]) for (const sz of [-.86, .86]) screw(x + sx, S + .004, DZ + sz);
    // platter bearing and strobe lamp
    put('metal', xf(torus(.815, .014, 72, 8), x + CX, S + .006, DZ));
    put('metal', xf(cyl(.09, .12, 20), x - .93, S + .06, DZ + .42)); put('black', xf(cyl(.062, .02, 20), x - .93, S + .128, DZ + .42));
    // start button: brass ring, black cap
    put('brass', xf(torus(.13, .022, 36, 10), x - .9, S + .012, DZ + .72)); put('black', xf(cyl(.108, .05, 32), x - .9, S + .024, DZ + .72));
    put('metal', xf(cyl(.035, .022, 16), x - .66, S + .01, DZ + .84)); put('metal', xf(cyl(.035, .022, 16), x - .54, S + .01, DZ + .84));   // speed keys
    // single adapter on its peg
    put('brass', xf(cyl(.1, .06, 32), x - .9, S + .03, DZ - .72)); put('black', xf(cyl(.022, .065, 12), x - .9, S + .033, DZ - .72));
    // pitch: slot with ticks
    put('black', xf(rbox(.2, .014, .7, .006, 2), x + .97, S + .004, DZ + .46)); put('black', xf(new THREE.BoxGeometry(.018, .006, .6), x + .97, S + .012, DZ + .46));
    for (let i = 0; i <= 10; i++) put('metal', xf(new THREE.BoxGeometry(i === 5 ? .075 : .045, .005, .008), x + .855, S + .004, DZ + .18 + i * .056));
    // arm base: stepped turret, anti-skate dial, rest with clip
    put('metal', xf(cyl(.19, .045, 36), x + PX, S + .022, DZ + PZ)); put('black', xf(cyl(.14, .05, 32), x + PX, S + .065, DZ + PZ));
    put('metal', xf(cyl(.085, .14, 24), x + PX, S + .12, DZ + PZ)); put('brass', xf(cyl(.055, .04, 20), x + PX + .21, S + .035, DZ + PZ + .06));
    put('metal', xf(cyl(.022, .17, 10), x + .72, S + .085, DZ + .1)); put('black', xf(rbox(.1, .03, .05, .012, 2), x + .72, S + .185, DZ + .1));
    // needle lamp: a little gooseneck
    put('brass', xf(cyl(.06, .03, 20), x + .46, S + .015, DZ - .8)); put('brass', tube([[x + .46, S, DZ - .8], [x + .47, S + .3, DZ - .79], [x + .45, S + .42, DZ - .66], [x + .42, S + .39, DZ - .52]], .016, 24, 8));
    put('brass', xf(cyl(.035, .11, 16, .02), x + .41, S + .37, DZ - .48, -1.15));
    // cable out of the back into the mixer
    put('black', tube([[x - Math.sign(x) * .7, TOP + .18, DZ - .93], [x - Math.sign(x) * 1.0, TOP + .06, DZ - 1.1], [Math.sign(x) * .72, TOP + .06, DZ - 1.1], [Math.sign(x) * .55, TOP + .17, DZ - .96]], .026, 36, 6));
  }

  // ---------------------------------------------------------------- the mixer: seven strips (streams 1 2 3 5 6 9 10) and the master
  const STROM = [1, 2, 3, 5, 6, 9, 10], MW = 1.68, MH = .37, MS = TOP + MH, mxz = -.08;
  const chX = i => -.69 + i * .23;
  for (const fx of [-.7, .7]) for (const fz of [-.8, .76]) put('black', xf(cyl(.09, .07, 16), fx, TOP + .035, mxz + fz));
  put('plate', xf(rbox(MW - .1, MH - .07, 1.9, .04), 0, TOP + .06 + (MH - .07) / 2, mxz));
  put('metal', xf(rbox(MW - .06, .02, 1.94, .009, 2), 0, MS - .01, mxz));
  for (const s of [-1, 1]) put('body', xf(rbox(.075, MH - .02, 1.98, .034, 4), s * (MW / 2 - .02), TOP + .05 + (MH - .02) / 2, mxz));   // wood cheeks
  // meter bridge, leaning towards the DJ and the camera
  const BT = .95, BY = MS + .075, BZ = mxz - .84, vuN = [];
  put('body', xf(rbox(MW - .08, .38, .11, .04), 0, MS + .075, mxz - .84, -BT));
  for (const s of [-1, 1]) {
    const M = new M4().makeTranslation(s * .39, BY, BZ).multiply(new M4().makeRotationX(-BT));
    put('brass', xf(rbox(.66, .31, .04, .018), 0, 0, .065).applyMatrix4(M));
    vuN.push(M.clone().multiply(new M4().makeTranslation(0, -.1, .1)));
    put('black', xf(cyl(.035, .012, 16), 0, -.1, .095, PI / 2).applyMatrix4(M));
  }
  const vuFace = canvas(256, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h, 8, w / 2, h * .8, w * .6); gr.addColorStop(0, '#f3dca6'); gr.addColorStop(1, '#b98a45'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2a1608'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h * 1.02, h * .74, -PI * .76, -PI * .24); g.stroke();
    for (let i = 0; i <= 14; i++) { const a = -PI * .76 + i / 14 * PI * .52, r = i % 7 ? .84 : .9; g.strokeStyle = i > 10 ? '#a81808' : '#2a1608'; g.lineWidth = i % 7 ? 2 : 4; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * h * .74, h * 1.02 + Math.sin(a) * h * .74); g.lineTo(w / 2 + Math.cos(a) * h * r, h * 1.02 + Math.sin(a) * h * r); g.stroke(); }
    g.strokeStyle = '#a81808'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h * 1.02, h * .78, -PI * .39, -PI * .24); g.stroke(); });
  mesh(merge([-1, 1].map(s => xf(new THREE.PlaneGeometry(.6, .26), 0, 0, .0875).applyMatrix4(new M4().makeTranslation(s * .39, BY, BZ).multiply(new M4().makeRotationX(-BT))))),
    new THREE.MeshBasicMaterial({ map: tex(vuFace), color: 0xc4c4c4 }));
  // engraved top: lines only, no words
  const PW = MW - .12, PD = 1.5, pz0 = mxz - .66;
  const panel = canvas(768, 768, (g, w, h) => { const X = x => (x / PW + .5) * w, Z = z => (z - pz0) / PD * h;
    g.fillStyle = '#17130f'; g.fillRect(0, 0, w, h); speckle(g, w, h, 16000, .06);
    g.strokeStyle = 'rgba(232,196,128,.75)'; g.lineWidth = 2; g.strokeRect(10, 10, w - 20, h - 20);
    for (let i = 0; i < 7; i++) { const x = X(chX(i)); g.strokeStyle = 'rgba(232,196,128,.6)';
      g.beginPath(); g.arc(x, Z(mxz - .46), 46, PI * .75, PI * 2.25); g.stroke();
      for (let k = 0; k <= 8; k++) { const z = Z(mxz + .2 + k * .058); g.beginPath(); g.moveTo(x - (k % 4 ? 26 : 36), z); g.lineTo(x - 14, z); g.stroke(); }
      g.fillStyle = '#050403'; g.fillRect(x - 5, Z(mxz + .18), 10, Z(mxz + .68) - Z(mxz + .18));
      for (let k = 0; k <= i; k++) { g.fillStyle = 'rgba(232,196,128,.8)'; g.fillRect(x - i * 5 + k * 10 - 2, Z(mxz + .72), 4, 14); }   // strip number as tally marks
      g.strokeStyle = 'rgba(232,196,128,.25)'; if (i) { g.beginPath(); g.moveTo((x + X(chX(i - 1))) / 2, 20); g.lineTo((x + X(chX(i - 1))) / 2, Z(mxz + .76)); g.stroke(); } } });
  mesh(xf(new THREE.PlaneGeometry(PW, PD), 0, MS + .002, pz0 + PD / 2, -PI / 2), std({ map: tex(panel), roughness: .5, metalness: .3 }));
  for (const sx of [-1, 1]) for (const z of [-.68, .82]) screw(sx * .74, MS + .006, mxz + z);
  // front: master knob (moves) and two fixed small ones, phones socket
  for (const x of [-.45, .45]) { put('brass', xf(cyl(.075, .07, 32, .065), x, MS + .035, mxz + .83)); put('black', xf(new THREE.BoxGeometry(.012, .006, .06), x, MS + .072, mxz + .81)); }
  put('brass', xf(torus(.045, .012, 24, 8), .7, TOP + .2, mxz + .955, PI / 2));
  // knobs: brass, knurled, a black line
  const knobGeo = (() => { const g = [tint(cyl(.072, .03, 28), 0x1a1612).translate(0, .015, 0), tint(cyl(.062, .085, 18, .054), 0xd9aa55).translate(0, .07, 0), tint(cyl(.04, .012, 18), 0xf0cc80).translate(0, .116, 0), tint(new THREE.BoxGeometry(.012, .008, .055), 0x0a0806).translate(0, .124, -.028)];
    return merge(g); })();
  const knobMat = std({ vertexColors: true, metalness: .9, roughness: .34, envMapIntensity: 1.3 });
  const knobs = inst(knobGeo, knobMat, 8);                         // 7 gains + master
  const capGeo = merge([tint(rbox(.11, .05, .065, .016, 2), 0x141210).translate(0, .065, 0), tint(rbox(.114, .014, .014, .004, 1), 0xf0cc80).translate(0, .09, 0), tint(new THREE.BoxGeometry(.016, .06, .036), 0x8a8a8a).translate(0, .02, 0)]);
  const caps = inst(capGeo, knobMat, 9);                           // 7 faders + 2 pitch
  const NL = 8, leds = inst(rbox(.07, .022, .03, .007, 1), new THREE.MeshBasicMaterial(), 7 * NL + 4);   // ladders + 2 start + 2 strobe lamps
  for (let i = 0; i < 7; i++) { put('black', xf(rbox(.1, .012, NL * .048 + .03, .005, 1), chX(i), MS + .006, mxz - .07));
    for (let k = 0; k < NL; k++) leds.setMatrixAt(i * NL + k, m4.makeTranslation(chX(i), MS + .014, mxz + .1 - k * .048)); }
  decksX.forEach((x, d) => {
    leds.setMatrixAt(56 + d, m4.makeTranslation(x - .9, S + .046, DZ + .72).multiply(mm.makeScale(.9, .6, .6)));
    leds.setMatrixAt(58 + d, m4.makeTranslation(x - .93, S + .14, DZ + .42).multiply(mm.makeScale(.8, .7, 1.4))); });
  const nGeo = new THREE.BoxGeometry(.009, .2, .005).translate(0, .1, 0);
  const needles = inst(nGeo, new THREE.MeshBasicMaterial({ color: 0x140a04 }), 2);

  // patch cables: out of the mixer's back (audience side), through the gap beside it, down behind the table to the amp racks
  turned = false; const back = 2 * DZ - mxz + .97;
  for (const s of [-1, 1]) for (const [o, r] of [[0, .034], [.14, .028]]) {
    put('black', tube([[s * (.45 + o), TOP + .2, back], [s * (.72 + o), TOP + .09, back + .12], [s * (.9 + o * .45), TOP + .05, back - .2], [s * (.9 + o * .45), TOP + .05, -.7], [s * (1.05 + o), TOP + .05, -1.25], [s * (2.2 + o), 2.2 - o * 3, -1.55], [s * (3.6 + o), .09, -1.35], [s * (4.4 + o), .09, -.6], [s * (4.35 + o), .8 + o * 3, .08]], r, 90, 7));
    put('brass', xf(cyl(.05, .14, 14), s * (.45 + o), TOP + .2, back - .01, PI / 2)); }
  // headphones on the side table (they cover the old pair) with a coiled lead along the DJ's edge
  for (const [x, z] of [[3.54, .42], [4.3, 0]]) { put('brass', xf(cyl(.235, .09, 36), x, 3.36, z, 0, .5)); put('body', xf(cyl(.17, .025, 32), x, 3.418, z)); put('black', xf(torus(.19, .06, 36, 12), x, 3.3, z)); }
  put('black', tube([[3.55, 3.37, .42], [3.4, 3.46, -.3], [3.28, 3.66, -1.12], [2.2, 3.65, -1.2], [.4, 3.65, -1.2], [-.55, 3.72, -1.2], [-.7, TOP + .2, 2 * DZ - mxz - .97]], .016, 60, 6));
  { const pts = []; for (let i = 0; i <= 200; i++) { const u = i / 200; pts.push([3.2 - u * 1.9 + Math.cos(u * 140) * .035, 3.66 + Math.sin(u * 140) * .035, -1.2]); } put('black', tube(pts, .012, 400, 5)); }
  // a record brush with walnut back, next to the cup
  put('body', xf(rbox(.46, .09, .15, .04), -4.5, 3.32, .5, 0, .35)); put('black', xf(rbox(.42, .05, .11, .012, 1), -4.5, 3.255, .5, 0, .35)); put('brass', xf(cyl(.02, .006, 12), -4.5, 3.368, .5));

  turned = true;
  // worn front edges: the finish rubbed through where hands and sleeves pass
  const worn = canvas(1024, 64, (g, w, h) => { for (const c of [260, 700, 860]) for (let i = 0; i < 260; i++) { const x = c + rnd(-1, 1) * rnd(0, 120); g.fillStyle = `rgba(226,178,122,${rnd(.08, .5)})`; g.fillRect(x, h / 2 + rnd(-1, 1) * rnd(0, 22), rnd(3, 22), rnd(1, 3)); } });
  mesh(merge([...decksX.map(x => [x, 2.04, TOP + .26, DZ + .936]), [0, 1.4, TOP + .37, mxz + .974]].map(([x, w, y, z]) => xf(new THREE.PlaneGeometry(w, .05), x, y, z, -.75))),
    new THREE.MeshBasicMaterial({ map: tex(worn), color: 0x8a8a8a, transparent: true, depthWrite: false }));

  // ---------------------------------------------------------------- platters, mats, records, labels
  const dots = canvas(2048, 64, (g, w, h) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#77777a'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 4, w, 4);
    for (const [n, y] of [[180, 14], [172, 30], [164, 46]]) for (let i = 0; i < n; i++) { const x = (i + .5) / n * w; g.fillStyle = '#26221e'; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - 1, y - 1, 1.5, 0, 7); g.fill(); } });
  const rimMat = std({ map: tex(dots), metalness: .9, roughness: .3, envMapIntensity: 1.4 });
  const rimGeo = merge([new THREE.CylinderGeometry(.79, .8, .085, 96, 1, true).translate(0, S + .064, 0)]);
  const rims = inst(rimGeo, rimMat, 2);
  const tops = inst(merge([new THREE.RingGeometry(.755, .79, 96).rotateX(-PI / 2).translate(0, S + .1065, 0), torus(.792, .008, 96, 6).translate(0, S + .105, 0)]), metal, 2);
  const felt = canvas(512, 512, (g, w) => { g.fillStyle = '#4a1f16'; g.fillRect(0, 0, w, w); speckle(g, w, w, 26000, .12); g.strokeStyle = 'rgba(235,200,140,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.stroke();
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; g.beginPath(); g.moveTo(256 + Math.cos(a) * 250, 256 + Math.sin(a) * 250); g.lineTo(256 + Math.cos(a) * (i % 4 ? 244 : 238), 256 + Math.sin(a) * (i % 4 ? 244 : 238)); g.stroke(); } });
  const mats = inst(new THREE.CircleGeometry(.768, 96).rotateX(-PI / 2).translate(0, S + .112, 0), std({ map: tex(felt), roughness: .95, envMapIntensity: .25 }), 2);
  // the record: grooves in the shader; the highlight depends only on where a point is, so it stands still while the disc turns
  const lamp = new V3(.5, .7, .5).normalize(), lampCol = new THREE.Color(1, .9, .75);
  const recMat = new THREE.ShaderMaterial({
    uniforms: { uL1: { value: new V3(-.55, .62, -.55).normalize() }, uL2: { value: lamp }, uC1: { value: new THREE.Color(.9, .95, 1) }, uC2: { value: lampCol } },
    vertexShader: `varying vec3 vW, vRad; varying vec2 vP;
      void main(){ vec4 p = instanceMatrix * vec4(position, 1.), w = modelMatrix * p; vW = w.xyz; vRad = mat3(modelMatrix) * (p.xyz - instanceMatrix[3].xyz);
        vP = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uL1, uL2, uC1, uC2; varying vec3 vW, vRad; varying vec2 vP;
      float h(float n){ return fract(sin(n * 91.73) * 4375.85); }
      void main(){
        float r = length(vP), fw = fwidth(r);
        vec3 rad = normalize(vec3(vRad.x, 0., vRad.z)), T = normalize(cross(vec3(0., 1., 0.), rad)), N = vec3(0., 1., 0.);
        // fine grooves fade out before they alias; track gaps stay
        float g = sin(r * 900.) * clamp(1. - fw * 900. / 2.2, 0., 1.);
        float band = .72 + .28 * h(floor(r * 46.)) * clamp(1. - fw * 46., 0., 1.);
        float gap = 0.; for (int i = 0; i < 3; i++) { float rr = .405 + float(i) * .093 + .012 * h(float(i)); gap = max(gap, 1. - smoothstep(.004, .004 + fw * 1.5, abs(r - rr))); }
        float groove = step(.32, r) * step(r, .722);
        vec3 V = normalize(cameraPosition - vW), Tg = normalize(T + rad * g * .12);
        vec3 c = vec3(.0065, .006, .0065);
        for (int i = 0; i < 2; i++) {
          vec3 L = i == 0 ? uL1 : uL2, lc = i == 0 ? uC1 : uC2, H = normalize(L + V);
          float th = dot(Tg, H), s = sqrt(max(0., 1. - th * th));
          float an = (pow(s, 160.) * .22 + pow(s, 24.) * .035) * band * groove * (1. - gap) * (1. + g * .45);
          float iso = pow(max(dot(N, H), 0.), 220.) * (.10 + .5 * gap);               // smooth lead-in, gaps, run-out
          c += lc * (an + iso * (1. - groove * .8 + gap));
        }
        c += vec3(.05, .055, .065) * pow(max(0., 1. - dot(N, V)), 3.);
        c += vec3(.02) * smoothstep(.732, .74, r);                                   // rolled edge
        float a = atan(vP.y, vP.x); c += vec3(.035) * step(.985, h(floor(r * 120.) * 7. + floor(a * 30.))) * groove;    // dust that turns with it
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const recGeo = merge([new THREE.RingGeometry(.02, .74, 128, 1).rotateX(-PI / 2).translate(0, REC, 0), new THREE.CylinderGeometry(.74, .74, .016, 128, 1, true).translate(0, REC - .008, 0)]);
  const records = inst(recGeo, recMat, 2);
  const labelCv = [0, 1].map(() => canvas(512, 512, () => {})), labelTex = labelCv.map(c => tex(c));
  const labels = labelTex.map(t => mesh(new THREE.CircleGeometry(RL, 64).rotateX(-PI / 2), std({ map: t, roughness: .7, envMapIntensity: .35 })));
  for (const x of decksX) { put('metal', xf(cyl(.017, .07, 16), x + CX, REC + .03, DZ)); put('metal', xf(new THREE.SphereGeometry(.017, 12, 8), x + CX, REC + .065, DZ)); }

  // covers and labels: one palette and pattern per chapter name
  const hash = s => { let h = 7; for (const c of s || '') h = (h * 31 + c.charCodeAt(0)) % 100003; return h; };
  const PAPER = [['#e9d9b4', '#b2442a', '#2a1c14'], ['#d8e0d2', '#1f6a62', '#10221f'], ['#efd9a0', '#c57a18', '#3a2408'], ['#e6d2cc', '#7a2c48', '#251018'], ['#cfd9e6', '#2c4a7c', '#101a30'], ['#e4e0d4', '#3c3a36', '#181614']];
  const fit = (g, text, max, size, weight) => { do g.font = `${weight} ${size}px "Inter","DejaVu Sans",sans-serif`; while (g.measureText(text).width > max && --size > 14); g.fillText(text, 256, fit.y); };
  const at = (g, y, text, max, size, weight = 700) => { fit.y = y; fit(g, text, max, size, weight); };
  function paintLabel(i, k) {
    const g = labelCv[i].getContext('2d'), name = k?.name || 'White Label', [paper, ink, dark] = PAPER[hash(name) % PAPER.length];
    seed = hash(name) + 1;
    g.fillStyle = paper; g.fillRect(0, 0, 512, 512); speckle(g, 512, 512, 9000, .09);
    g.fillStyle = ink; g.beginPath(); g.arc(256, 256, 256, PI, PI * 2); g.arc(256, 256, 0, 0, 0); g.fill();
    g.fillStyle = paper; for (let r = 150; r > 40; r -= 34) { g.beginPath(); g.arc(256, 256, r, PI, PI * 2); g.lineTo(256 + r - 14, 256); g.arc(256, 256, r - 14, PI * 2, PI, true); g.fill(); }
    g.strokeStyle = dark; g.lineWidth = 5; g.beginPath(); g.arc(256, 256, 238, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(256, 256, 226, 0, 7); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = dark;
    g.fillStyle = paper; g.fillRect(30, 232, 452, 74); g.fillStyle = dark; at(g, 270, name, 420, 66, 800);
    at(g, 362, `${Math.round(k?.bpm || STREAM.bpm)} BPM`, 340, 58, 800);
    at(g, 416, [k?.stil, k?.tonart].filter(Boolean).join('  ·  '), 300, 26, 500);
    g.fillStyle = dark; g.beginPath(); g.arc(256, 256, 15, 0, 7); g.fill(); g.fillStyle = '#c9a86a'; g.beginPath(); g.arc(256, 256, 8, 0, 7); g.fill();
    labelTex[i].needsUpdate = true;
  }

  // ---------------------------------------------------------------- tonearms (local: pivot at 0, +x towards the stylus)
  const AY = REC + .1, AL = ARM;
  const armMetal = merge([
    tube([[0, 0, 0], [.24, .004, 0], [.46, .006, .075], [.68, .004, .02], [.84, 0, -.045], [AL - .17, -.002, -.02]], .021, 72, 12),
    xf(cyl(.03, .06, 16), AL - .175, -.002, -.02, 0, 0, PI / 2),
    xf(rbox(.19, .026, .085, .011, 2), AL - .07, -.008, -.008, 0, .22),
    tube([[AL - .03, -.002, .03], [AL - .02, .008, .075], [AL + .025, .03, .095]], .006, 10, 6),            // finger lift
    xf(cyl(.02, .3, 12), -.12, 0, 0, 0, 0, PI / 2), xf(cyl(.078, .14, 36), -.25, 0, 0, 0, 0, PI / 2),       // counterweight
    xf(new THREE.SphereGeometry(.052, 20, 14), 0, 0, 0)]);
  const armDark = merge([
    xf(cyl(.081, .03, 36), -.205, 0, 0, 0, 0, PI / 2), xf(rbox(.1, .048, .066, .012, 2), AL - .055, -.043, 0, 0, .22),
    xf(cyl(.007, .05, 8, .004), AL - .016, -.076, 0, 0, 0, .75), xf(new THREE.ConeGeometry(.008, .022, 8), AL, -.089, 0, PI), xf(torus(.065, .012, 24, 8), 0, 0, 0, PI / 2)]);
  const armA = inst(armMetal, metal, 2), armB = inst(armDark, black, 2);
  const pivot = d => new V3(decksX[d] + PX, AY, DZ + PZ);
  const C_A = Math.atan2(-PZ, CX - PX), DPC = Math.hypot(CX - PX, PZ);
  const angleAt = r => C_A - Math.acos(Math.max(-1, Math.min(1, (DPC * DPC + AL * AL - r * r) / (2 * DPC * AL))));   // in the x-z plane, from the pivot
  const REST = Math.atan2(.1 - PZ, .72 - PX);

  // needle light: a warm spot on the groove, steady
  const spotT = tex(canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,214,150,.9)'); r.addColorStop(.4, 'rgba(255,190,110,.3)'); r.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
  const spot = mesh(new THREE.PlaneGeometry(.34, .34).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: spotT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 }));

  // ---------------------------------------------------------------- the crate beside the booth and the sleeves of the day
  turned = false; const KX = -4.15, KZ = 3.05;
  for (const [w, h, d, x, y, z] of [[1.42, .09, 1.02, 0, .12, 0], [.08, .66, 1.08, -.72, .43, 0], [.08, .66, 1.08, .72, .43, 0], [1.36, .26, .07, 0, .26, .52], [1.36, .26, .07, 0, .26, -.52], [1.36, .13, .07, 0, .62, -.52], [1.36, .13, .07, 0, .56, .52]])
    put('body', xf(rbox(w, h, d, .025, 2), KX + x, y, KZ + z));
  for (const sx of [-.72, .72]) for (const sz of [-.5, .5]) { put('brass', xf(rbox(.12, .1, .12, .02, 1), KX + sx, .74, KZ + sz)); put('black', xf(cyl(.08, .08, 12), KX + sx, .04, KZ + sz)); }
  const atlas = canvas(1024, 1024, (g, w) => { g.fillStyle = '#6a5a48'; g.fillRect(0, 0, w, w); }), atlasT = tex(atlas);
  const covers = [];                                                // names drawn so far today, newest first
  function paintCover(slot, k) {
    const g = atlas.getContext('2d'), x = (slot % 4) * 256, y = (slot >> 2) * 256, name = k.name || '', [paper, ink, dark] = PAPER[hash(name) % PAPER.length];
    seed = hash(name) + 3; const kind = hash(name + k.stil) % 4;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
    g.fillStyle = kind % 2 ? ink : paper; g.fillRect(0, 0, 256, 256); const a = kind % 2 ? paper : ink;
    g.fillStyle = a; g.strokeStyle = a;
    if (kind === 0) { for (let i = 0; i < 9; i++) { g.lineWidth = 4 + i; g.beginPath(); g.arc(128, 190, 14 + i * 17, PI, PI * 2); g.stroke(); } }
    else if (kind === 1) { for (let i = 0; i < 11; i++) { g.lineWidth = 3; g.beginPath(); for (let u = 0; u <= 256; u += 8) g.lineTo(u, 30 + i * 17 + Math.sin(u * .03 + i * .6) * 12 * Math.sin(u / 256 * PI)); g.stroke(); } }
    else if (kind === 2) { g.beginPath(); g.arc(rnd(90, 170), rnd(80, 130), rnd(55, 80), 0, 7); g.fill(); g.fillStyle = dark; for (let i = 0; i < 5; i++) g.fillRect(0, 150 + i * 15, 256, 3 + i * 1.5); }
    else for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (rnd() > .35) { g.beginPath(); const s = 40; if (rnd() > .5) g.arc(28 + i * 50, 24 + j * 38, rnd(8, 19), 0, 7); else { g.moveTo(8 + i * 50, 6 + j * 38 + s); g.lineTo(28 + i * 50, 6 + j * 38); g.lineTo(48 + i * 50, 6 + j * 38 + s); } g.fill(); }
    g.fillStyle = dark; g.fillRect(0, 204, 256, 52); g.fillStyle = paper; g.textAlign = 'left'; g.textBaseline = 'middle';
    let size = 30; do g.font = `800 ${size}px "Inter","DejaVu Sans",sans-serif`; while (g.measureText(name).width > 232 && --size > 12); g.fillText(name, 12, 231);
    speckle(g, 256, 256, 2200, .1);
    g.strokeStyle = 'rgba(255,245,225,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();   // ring wear of the disc inside
    g.restore(); atlasT.needsUpdate = true;
  }
  { const pool = ['Low Tide', 'Night Bus', 'Copper Sun', 'Salt Air', 'Second Floor', 'Long Grass', 'Paper Moon', 'Slow Train', 'Harbour', 'Amber', 'Open Window', 'Gravel', 'North Light', 'Dry Season', 'Lantern', 'Ferry'];
    pool.forEach((name, i) => paintCover(i, { name })); }
  const sleeve = (slot, m) => { const g = new THREE.BoxGeometry(1.02, 1.02, .016), uv = g.attributes.uv, u0 = (slot % 4) / 4, v0 = 1 - ((slot >> 2) + 1) / 4;
    for (let i = 0; i < uv.count; i++) { const front = i >= 16; uv.setXY(i, u0 + (front ? uv.getX(i) : .02) / 4, v0 + (front ? uv.getY(i) : .02) / 4); } return g.applyMatrix4(m); };
  const lean = (x, y, z, rx, ry = 0, rz = 0) => new M4().makeTranslation(x, y, z).multiply(new M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')));
  const sleeves = [];
  for (let i = 0; i < 9; i++) sleeves.push(sleeve(3 + i, lean(KX + rnd(-.09, .09), .68 + rnd(-.02, .07), KZ - .38 + i * .095, -.2 + rnd(-.05, .05), 0, rnd(-.03, .03))));
  sleeves.push(sleeve(0, lean(KX - .1, .56, KZ + .66, -.2, .06)), sleeve(1, lean(KX - 1.1, .52, KZ + .2, -.28, .45)), sleeve(2, lean(KX + .03, .78, KZ + .47, -.18, -.02)));
  mesh(merge(sleeves), std({ map: atlasT, roughness: .62, envMapIntensity: .4 }));
  const blob = tex(canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.7)'); r.addColorStop(.6, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
  mesh(merge([[0, TOP + .004, mxz, 2.3, 2.6], [-DX, TOP + .005, DZ, 2.8, 2.5], [DX, TOP + .005, DZ, 2.8, 2.5], [KX, .02, KZ + .15, 2.8, 2.2]].map(([x, y, z, w, d]) => xf(new THREE.PlaneGeometry(w, d), x, y, z, -PI / 2))),
    new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));

  for (const [role, mat] of [['body', body], ['plate', plate], ['metal', metal], ['brass', brass], ['black', black]]) mesh(merge(bins[role]), mat);

  // ---------------------------------------------------------------- levels: the studio's meters, five times a second
  let meters = null;                                                // null: no answer, fall back to the stage's own ear
  const poll = async () => { try { const d = await (await fetch('/pegel')).json(); meters = d.kanaele?.master ? d.kanaele : null; } catch (e) { meters = null; } setTimeout(poll, 200); };
  poll();
  const lvl = db => db == null ? 0 : Math.max(0, Math.min(1, (db + 42) / 40));

  // ---------------------------------------------------------------- the handover and all motion
  const D = [0, 1].map(d => ({ ang: REST, lift: 0, spin: 0, turn: d * 1.3, swap: 9, next: null, disc: 0 }));
  let play = 0, kap = '', since = 99, nextId = '', prog = 0;
  const ch = STROM.map(() => ({ v: 0, f: .08, g: 0 })), vu = [0, 0], mst = { v: .7 };
  const go = (v, x, up, down, dt) => v + (x - v) * (1 - Math.exp(-dt * (x > v ? up : down)));
  const step = (v, x, d) => v < x ? Math.min(x, v + d) : Math.max(x, v - d);
  const key = k => k ? k.name + '|' + Math.round(k.bpm || 0) + '|' + (k.stil || '') : '';
  let cover = '';
  function chapters(st) {
    if (st.kapitel.id !== kap) {
      const first = !kap; kap = st.kapitel.id;
      if (!first) { play = 1 - play; since = 0; }
      paintLabel(play, st.kapitel);
      if (first) { D[play].spin = 1; D[play].ang = angleAt(R0 + (R1 - R0) * st.kapitel_takt / (st.kapitel.takte || 64)); paintLabel(1 - play, st.danach); nextId = key(st.danach); }
      else nextId = '';
      prog = Math.max(0, Math.min(1, st.kapitel_takt / (st.kapitel.takte || 64)));
      paintCover(0, st.kapitel); if (st.danach) paintCover(1, st.danach);
      if (covers[0]) paintCover(2, covers[0]);
      if (covers[1]) paintCover(3 + covers.length % 9, covers[1]);
      covers.unshift(st.kapitel); covers.length = Math.min(covers.length, 2); cover = key(st.danach);
    }
    // the waiting deck gets the next record once its arm is home and it stands
    const w = D[1 - play], k = key(st.danach);
    if (st.danach && k !== cover) { cover = k; paintCover(1, st.danach); }
    if (st.danach && k !== nextId && since > 14 && w.spin < .02 && w.swap >= 5) { nextId = k; w.next = st.danach; w.swap = 0; }
  }

  // ---------------------------------------------------------------- the DJ's hands: a two-bone reach laid over his clip. One hand rests at
  // the back of the playing record, the other works the knobs. Applied inside the mixer's update, taken back before the next one.
  const hands = [['Right', -1, 1], ['Left', 1, 0]].map(([n, side, deck]) => ({ n, side, deck, goal: new V3(side * .4, TOP + .7, -.55), bones: null }));
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qp = new THREE.Quaternion();
  const a = new V3(), b = new V3(), c = new V3(), t3 = new V3(), u = new V3(), pole = new V3(), elbow = new V3(), v1 = new V3(), v2 = new V3(), want = new V3();
  function aim(bone, from, now, to) {                               // turn a bone in the world so that the point `now` moves towards `to`
    qa.setFromUnitVectors(v1.subVectors(now, from).normalize(), v2.subVectors(to, from).normalize());
    bone.getWorldQuaternion(qb); bone.parent.getWorldQuaternion(qp);
    bone.quaternion.copy(qp.invert().multiply(qa.multiply(qb))); bone.updateWorldMatrix(false, true);
  }
  function reach(h, time, dt) {
    const [arm, fore, hand] = h.bones, d = h.deck;
    const desk = window.PULT.griff?.(h.n, time, want);                  // the live or the club desk stands (16q-pult-modern): how fast the hand follows
    if (desk) ;
    else if (d === play) want.set(-(decksX[d] + CX) + (d ? .3 : -.3), REC + .24, DZ - .62 + Math.sin(time * .9) * .05);   // fingers on the record
    else want.set(h.side * (.36 + .2 * Math.sin(time * .23 + d)), TOP + .72, -.55 + .14 * Math.sin(time * .31 + d * 2));       // on the knobs
    h.goal.lerp(want, 1 - Math.exp(-dt * (desk || 1.6)));
    arm.updateWorldMatrix(true, true);
    a.setFromMatrixPosition(arm.matrixWorld); b.setFromMatrixPosition(fore.matrixWorld); c.setFromMatrixPosition(hand.matrixWorld);
    t3.copy(h.goal); if (desk) t3.y -= window.PULT.hieb?.[h.n] || 0;
    booth.localToWorld(t3); t3.lerpVectors(c, t3, desk ? .95 : .88);    // a little of the dance stays
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), dist = Math.max(Math.abs(l1 - l2) + .02, Math.min(l1 + l2 - .02, u.subVectors(t3, a).length()));
    u.normalize(); pole.set(h.side, -.5, -.2); pole.addScaledVector(u, -pole.dot(u)).normalize();   // elbows out and down
    const cos = Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
    elbow.copy(a).addScaledVector(u, cos * l1).addScaledVector(pole, Math.sqrt(1 - cos * cos) * l1);
    aim(arm, a, b, elbow);
    b.setFromMatrixPosition(fore.matrixWorld); c.setFromMatrixPosition(hand.matrixWorld);
    aim(fore, b, c, t3.copy(a).addScaledVector(u, dist));
  }
  // the head turns to the screens on top of the clip's own movement
  const look = [0, 1], qk = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'); let head = null, headKeep = null, nick = 0, yaw = 0;
  function gaze(time, dt) {
    window.PULT.blick?.(time, look); const k = 1 - Math.exp(-dt * 2.5); nick += (look[0] * .34 - nick) * k; yaw += (look[0] * look[1] * .24 - yaw) * k;
    headKeep.copy(head.quaternion); if (nick < .002) return;
    head.updateWorldMatrix(true, false); head.getWorldQuaternion(qb); head.parent.getWorldQuaternion(qp);
    head.quaternion.copy(qp.invert().multiply(qk.setFromEuler(eu.set(nick, yaw, 0)).multiply(qb)));
  }
  let hooked = false, clock = 0;
  function hookHands() {
    if (hooked || !DJ.mixer || !DJ.model) return; hooked = true;
    for (const h of hands) { const bones = ['Arm', 'ForeArm', 'Hand'].map(k => DJ.model.getObjectByName(h.n + k)); if (bones.every(Boolean)) { h.bones = bones; h.keep = [new THREE.Quaternion(), new THREE.Quaternion()]; } }
    head = DJ.model.getObjectByName('Head'); if (head) headKeep = new THREE.Quaternion();
    const own = DJ.mixer.update.bind(DJ.mixer); let posed = false;
    DJ.mixer.update = dt => {
      if (posed) for (const h of hands) if (h.bones) { h.bones[0].quaternion.copy(h.keep[0]); h.bones[1].quaternion.copy(h.keep[1]); }
      if (posed && head) head.quaternion.copy(headKeep);
      own(dt); clock += dt;
      if (head) gaze(clock, dt);
      for (const h of hands) if (h.bones) { h.keep[0].copy(h.bones[0].quaternion); h.keep[1].copy(h.bones[1].quaternion); reach(h, clock, dt); }
      posed = true;
    };
  }

  let env = scene.environment;
  updaters.push((t, dt) => {
    hookHands();
    if (!group.visible) return;                                        // the club desk stands: nothing here to move
    const st = STREAM.st, v = window.BOXEN?.variante;
    if (v && v !== cur) dress(v);
    if (scene.environment !== env) { env = scene.environment; for (const m of [body, plate, metal, brass, black, rimMat, knobMat]) m.envMap = env; }
    if (window.HIMMEL) { lamp.set(.5, .7, .45).normalize(); recMat.uniforms.uL1.value.copy(HIMMEL.lightDir).normalize(); lampCol.setRGB(1, .78, .5).multiplyScalar(.5 + HIMMEL.dusk * .6); }
    if (!st?.kapitel) return;
    chapters(st); since += dt;
    const bpm = STREAM.bpm || 130, pitch = Math.max(-.08, Math.min(.08, (bpm - 132) / 500));
    const goal = Math.max(0, Math.min(1, (st.kapitel_takt || 0) / (st.kapitel.takte || 64)));
    prog += (goal - prog) * (1 - Math.exp(-dt * 1.5));

    for (let d = 0; d < 2; d++) {
      const k = D[d], on = d === play, x = decksX[d];
      // platter: the new record starts at once, the old one keeps turning until its arm is home
      const run = on || k.ang > REST + .03;
      k.spin = step(k.spin, run ? 1 : 0, dt / (run ? 1.1 : 2.4));
      k.turn = (k.turn + dt * RPM * (1 + pitch) * k.spin) % (PI * 2);
      // arm: lift, swing, lower. The old arm waits a moment so the new one is seen to start
      const wantAng = on ? angleAt(R0 + (R1 - R0) * prog) : since > 3 ? REST : k.ang;
      const away = Math.abs(wantAng - k.ang) > .03, up = away && (on || since > 3);
      if (!on || since > 1) {
        k.lift = step(k.lift, up ? 1 : 0, dt / 1.1);
        if (k.lift > .9 || !away) k.ang = step(k.ang, wantAng, dt * (away ? .22 : .05));
      }
      // a record change: the disc is lifted, the label is new, it settles again
      let hop = 0;
      if (k.swap < 5) { const was = k.swap; k.swap += dt; hop = Math.sin(Math.min(1, k.swap / 5) * PI); if (was < 2.5 && k.swap >= 2.5) paintLabel(d, k.next); }
      const cx = x + CX, rot = -k.turn;
      m4.makeTranslation(cx, 0, DZ).multiply(mm.makeRotationY(rot)); rims.setMatrixAt(d, m4); tops.setMatrixAt(d, m4); mats.setMatrixAt(d, m4);
      m4.elements[13] = hop * hop * .5; records.setMatrixAt(d, m4);
      labels[d].position.set(cx, REC + .0016 + hop * hop * .5, DZ); labels[d].rotation.y = rot;
      const p = pivot(d);
      m4.makeTranslation(p.x, p.y, p.z).multiply(mm.makeRotationY(-k.ang)).multiply(mm.makeRotationZ(k.lift * .085));
      armA.setMatrixAt(d, m4); armB.setMatrixAt(d, m4);
      // pitch fader, start lamp, strobe lamp
      caps.setMatrixAt(7 + d, m4.makeTranslation(x + .97, S + .002, DZ + .46 + pitch * 3.2).multiply(mm.makeScale(1.3, 1, 1)));
      leds.setColorAt(56 + d, col.setRGB(1, .55, .16).multiplyScalar(.08 + k.spin * .9));
      leds.setColorAt(58 + d, col.setRGB(1, .4, .1).multiplyScalar(.15 + k.spin * .55));
    }
    const a = D[play];
    spot.position.set(pivot(play).x + Math.cos(a.ang) * AL, REC + .004, pivot(play).z + Math.sin(a.ang) * AL);
    spot.material.opacity = .45 * (1 - a.lift * .6);

    // mixer
    for (let i = 0; i < 7; i++) {
      const c = ch[i], m = meters?.['strom/' + STROM[i]], listed = st.an?.includes(STROM[i]);
      const level = meters ? lvl(m?.max_db) * .55 + lvl(m?.median_db) * .45 : listed ? Math.min(1, A.level * (1.3 - i * .08)) : 0;
      c.v = go(c.v, level, 14, 4, dt);
      const on = listed || level > .3;
      c.f = go(c.f, on ? .62 + (i * 37 % 7) * .045 : .06, 1.6, 1.3, dt);
      c.g = go(c.g, on ? .3 + (i * 53 % 5) * .22 : -2.1, 1.3, 1.1, dt);
      caps.setMatrixAt(i, m4.makeTranslation(chX(i), MS, mxz + .66 - c.f * .46));
      knobs.setMatrixAt(i, m4.makeTranslation(chX(i), MS, mxz - .46).multiply(mm.makeRotationY(-c.g)));
      for (let n = 0; n < NL; n++) { const lit = Math.max(0, Math.min(1, c.v * NL - n));
        leds.setColorAt(i * NL + n, col.setRGB(n > 6 ? 1 : n > 4 ? 1 : .45, n > 6 ? .15 : n > 4 ? .62 : .9, n > 4 ? .08 : .3).multiplyScalar(.055 + lit * .9)); }
    }
    const master = meters?.master, m0 = meters ? lvl(master.median_db + 3) : Math.min(1, A.level * 1.4), m1 = meters ? lvl(master.max_db - 1) : Math.min(1, A.level * 1.7);
    [m0, m1].forEach((x, i) => { vu[i] = go(vu[i], x, 9, 5, dt); needles.setMatrixAt(i, m4.copy(vuN[i]).multiply(mm.makeRotationZ(.8 - 1.55 * vu[i]))); });
    mst.v = go(mst.v, st.kick === false ? -.4 : .7, .8, .8, dt);
    knobs.setMatrixAt(7, m4.makeTranslation(0, MS, mxz + .83).multiply(mm.makeRotationY(-mst.v)).multiply(mm.makeScale(1.55, 1.15, 1.55)));
    for (const m of [rims, tops, mats, records, armA, armB, caps, knobs, needles]) m.instanceMatrix.needsUpdate = true;
    leds.instanceColor.needsUpdate = true;
  });

  // tests: ?pultcam=x,y,z,lookx,looky,lookz holds the camera (stage coordinates)
  const pc = new URLSearchParams(location.search).get('pultcam')?.split(',').map(Number);
  if (pc) updaters.push(() => { camMode = 'shot'; REGIE.camFn = (p, l) => { p.set(pc[0], pc[1], pc[2]); l.set(pc[3], pc[4], pc[5]); }; });
  window.PULT = {
    nadel: (v = new V3()) => desk.localToWorld(v.copy(spot.position)),
    get stand() { return { variante: cur, spielt: play, pegel: !!meters, arme: D.map(d => [+d.ang.toFixed(3), +d.lift.toFixed(2), +d.spin.toFixed(2)]) }; }
  };
}
