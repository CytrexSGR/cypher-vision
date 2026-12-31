// Cypher Vision · 16l-club-raum (classic script, after 16l-club-teile): the rest of the room: bar, back wall with mural and fan, posters and
// stickers, the doors under the way-out signs, the broken rim and the things on the floor, the city far off, the corner under the gallery.
{
  const T = window.CLUBTEILE, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2;
  let seed = 97; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);
  const std = o => new THREE.MeshStandardMaterial(o), Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cy = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const bild = (file, done) => { const i = new Image(); i.onload = () => done(i); i.src = 'media/' + file; };          // missing: the painted one stays
  const cellPlane = (w, h, u0, v0, du, dv) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, u0 + uv.getX(k) * du, v0 + uv.getY(k) * dv); return g; };

  // ================================================================ the bar
  // six bottle shapes: [radius, height] rings; liquid up to the fill level, pale glass above
  const FORMEN = [
    [[0, 0], [.17, 0], [.18, .55], [.07, .76], [.055, 1], [.075, 1.04], [0, 1.04]],
    [[0, 0], [.21, 0], [.22, .42], [.2, .52], [.07, .62], [.065, .84], [.085, .9], [0, .9]],
    [[0, 0], [.12, 0], [.13, .72], [.05, 1], [.045, 1.2], [.065, 1.22], [0, 1.22]],
    [[0, 0], [.1, 0], [.26, .12], [.27, .34], [.12, .56], [.05, .66], [.05, .86], [0, .88]],
    [[0, 0], [.16, 0], [.16, .7], [.15, .74], [.08, .78], [.08, .9], [0, .9]],
    [[0, 0], [.14, 0], [.2, .3], [.12, .55], [.17, .7], [.05, .84], [.05, 1.06], [0, 1.08]],
  ];
  const rundung = form => { const o = [form[0], form[1]]; for (let i = 1; i < form.length - 2; i++) { const p = form[i], q = form[i + 1]; o.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); }
    o.push(form[form.length - 2], form[form.length - 1]); return o; };                      // one round of corner cutting: soft shoulders and heels
  const faerbe = (g, fn) => { const pos = g.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const c = fn(pos.getY(i), i); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const dreh = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n).toNonIndexed();
  function flasche(form, fill, liquid, kappe) {
    const rund = rundung(form), top = form[form.length - 1][1], yf = top * fill, pts = [];
    rund.forEach((p, i) => { const q = rund[i - 1]; if (q && q[1] < yf && p[1] > yf) { const f = (yf - q[1]) / (p[1] - q[1]), r = q[0] + (p[0] - q[0]) * f; pts.push([r, yf - .016], [r * 1.004, yf - .006], [r * 1.004, yf + .006], [r, yf + .008]); } pts.push(p); });
    const a = C(liquid), glas = a.clone().lerp(C(0x7c9c98), .75).multiplyScalar(.34), rand = a.clone().lerp(C(0xfff0d0), .55), k = C(kappe), hals = form[form.length - 2][0];
    const g = faerbe(dreh(pts, 16), y => y > yf + .012 ? glas : y > yf - .012 ? rand : a);
    const cap = dreh([[hals * 1.05, top - .1], [hals * 1.28, top - .095], [hals * 1.28, top + .02], [hals * 1.15, top + .035], [0, top + .035]], 12); faerbe(cap, () => k);
    return [g, cap];
  }
  const zus = (list, names) => { const out = new THREE.BufferGeometry(); for (const [n, size] of names) { const a = new Float32Array(list.reduce((s, g) => s + g.attributes.position.count, 0) * size); let o = 0; for (const g of list) { a.set(g.attributes[n].array, o); o += g.attributes[n].array.length; } out.setAttribute(n, new THREE.BufferAttribute(a, size)); } return out; };
  const LQ = [0x7a4a10, 0x2f6b3a, 0xb06a18, 0x9cc4d0, 0x6a1a20, 0x23406a, 0xc8a040, 0x3a5a2a], KAPPEN = [0x8a6a30, 0x9a9ea4, 0x7a1c1c, 0x141418, 0x1f4a3a];
  const lager = K => K.lager || (K.lager = { flaschen: [], etiketten: [], schale: [], saft: [] });
  // a bottle standing with its foot at x, y, z
  function stell(K, x, y, z, s = 1, breit = s) {
    const L = lager(K), f = rnd(0, 6) | 0, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ry = -Math.PI / 2 + rnd(-.5, .5), h = s * rnd(.9, 1.08);
    M4.compose(V(x, y, z), Q.setFromEuler(E.set(0, rnd(0, TAU), 0)), V(breit, h, breit)); for (const g of flasche(FORMEN[f], rnd(.3, .72), LQ[rnd(0, LQ.length) | 0], KAPPEN[rnd(0, KAPPEN.length) | 0])) { g.applyMatrix4(M4); L.flaschen.push(g); }
    if (rnd() < .85) { const r = [.182, .222, .132, .262, .163, .18][f] * breit + .003, lh = (f === 3 ? .2 : .28) * h, ly = (f === 3 ? .24 : .3) * h, i = rnd(0, 8) | 0;
      const c = new THREE.CylinderGeometry(r, r, lh, 14, 1, true, -1, 2).toNonIndexed(), uv = c.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + .02 + uv.getX(k) * .96) / 8);
      M4.compose(V(x, y + ly, z), Q.setFromEuler(E.set(0, ry, 0)), V(1, 1, 1)); c.applyMatrix4(M4); L.etiketten.push(c); }
  }
  // a glass with its drink: art 0 tumbler, 1 long drink, 2 beer with foam, 3 coupe. The shell only adds light (rim, bottom, streaks), so it reads clear.
  function glas(K, x, y, z, art) {
    const { put, rod, M } = K, L = lager(K), hell = (g, f) => faerbe(g, () => C(f, f, f));
    const at = (g, list) => { g.translate(x, y, z); list.push(g); };
    const ring = (r, h, f, d = .007) => at(hell(new THREE.TorusGeometry(r, d, 5, 22).rotateX(Math.PI / 2).translate(0, h, 0).toNonIndexed(), f), L.schale);
    const fuellen = (r0, r1, y0, y1, farbe) => { at(faerbe(dreh([[0, y0], [r0, y0], [r1, y1], [0, y1]], 18), h => C(farbe).multiplyScalar(.75 + .5 * (h - y0) / (y1 - y0))), L.saft); };
    const eis = (r, h, n) => { for (let i = 0; i < n; i++) put(M.leucht(0x9fc4d4), Bx(.075, .075, .075), x + rnd(-r, r), y + h + rnd(-.03, .025), z + rnd(-r, r), rnd(0, 3), rnd(0, 3), 0); };
    const scheibe = (r, h) => { const a = rnd(0, TAU), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; put(M.leucht(0xb89018), new THREE.TorusGeometry(.065, .014, 4, 14), px, y + h, pz, 0, -a, 0); put(M.leucht(0xe0c860), new THREE.CircleGeometry(.062, 14), px, y + h, pz, 0, -a, 0); };
    const halm = (h, farbe) => rod(M.bunt(farbe), V(x - .04, y + .08, z), V(x + .08, y + h + .2, z + .05), .012, 5);
    const farbe = [[0x9a4a0c, 0x7a1420, 0xa86a10], [0xc0306a, 0x1c8a70, 0xd86a18, 0x2a58b0], [0xc88a10], [0xb02860, 0x58a030, 0x8a30a0]][art], f = farbe[rnd(0, farbe.length) | 0];
    if (art === 0) { at(hell(dreh([[0, .004], [.12, .004], [.128, .03], [.15, .3]], 22), 0), L.schale); ring(.15, .3, 1); ring(.125, .012, .7, .012); ring(.128, .075, .45); fuellen(.12, .133, .078, .17, f); eis(.05, .17, 3); }
    else if (art === 1) { at(hell(dreh([[0, .004], [.1, .004], [.108, .03], [.118, .5]], 22), 0), L.schale); ring(.118, .5, 1); ring(.105, .012, .7, .012); ring(.108, .065, .45); fuellen(.1, .108, .068, .38, f); eis(.04, .38, 3); scheibe(.118, .5); halm(.5, [0x202024, 0xd8d4c8, 0xb02a2a][rnd(0, 3) | 0]); }
    else if (art === 2) { at(hell(dreh([[0, .004], [.095, .004], [.1, .03], [.112, .22], [.148, .46], [.142, .54]], 22), 0), L.schale); ring(.142, .54, 1); ring(.1, .012, .7, .012); fuellen(.092, .132, .06, .42, f); fuellen(.132, .136, .42, .5, 0xd8d0b8);
      for (let i = 0; i < 9; i++) put(M.leucht(0xd8d2bc), new THREE.SphereGeometry(rnd(.03, .055), 6, 4), x + rnd(-.09, .09), y + .5, z + rnd(-.09, .09)); }
    else { at(hell(new THREE.CylinderGeometry(.1, .105, .012, 20).translate(0, .006, 0).toNonIndexed(), .35), L.schale); ring(.105, .012, .7); at(hell(new THREE.CylinderGeometry(.012, .016, .22, 8).translate(0, .12, 0).toNonIndexed(), .8), L.schale);
      at(hell(dreh([[0, .23], [.08, .245], [.15, .29], [.18, .37]], 24), 0), L.schale); ring(.18, .37, 1); fuellen(.04, .158, .25, .33, f); scheibe(.17, .37); }
  }
  // everything bottled and poured, one mesh each
  function fertig(K) {
    const L = lager(K), g = K.gruppe();
    const gl = std({ vertexColors: true, roughness: .06, metalness: .3 });
    gl.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float nv = abs(dot(normal, normalize(vViewPosition))), f = pow(1. - nv, 2.5);                       // light from behind: glows through the middle, bright rims, a streak
        totalEmissiveRadiance += diffuseColor.rgb*(.16 + .38*nv*nv + .8*f) + vec3(.09, .085, .075)*f + vec3(.22, .2, .17)*smoothstep(.07, .0, abs(normal.x - .45)); }`); };
    g.add(new THREE.Mesh(zus(L.flaschen, [['position', 3], ['normal', 3], ['color', 3]]), gl));
    const et = etikettTex(); g.add(new THREE.Mesh(zus(L.etiketten, [['position', 3], ['normal', 3], ['uv', 2]]), std({ map: et, emissiveMap: et, emissive: 0xffffff, emissiveIntensity: .12, roughness: .7 })));
    const saft = new THREE.Mesh(zus(L.saft, [['position', 3], ['normal', 3], ['color', 3]]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .84, depthWrite: false })); saft.renderOrder = 4; g.add(saft);
    const schale = new THREE.Mesh(zus(L.schale, [['position', 3], ['normal', 3], ['color', 3]]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
      vertexShader: 'attribute vec3 color; varying vec3 vN, vV; varying float vK; void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.); vN = normalMatrix*normal; vV = -mv.xyz; vK = color.r; gl_Position = projectionMatrix*mv; }',
      fragmentShader: `varying vec3 vN, vV; varying float vK;
        void main(){ vec3 n = normalize(vN); float nv = abs(dot(n, normalize(vV))), f = pow(1. - nv, 2.2), x = n.x*sign(n.z + .001);
          float glanz = smoothstep(.1, 0., abs(x - .55)) + .5*smoothstep(.06, 0., abs(x + .7));
          gl_FragColor = vec4(vec3(.75, .86, 1.)*(.012 + .42*f + .28*glanz) + vec3(1., .82, .55)*vK*(.3 + .3*f), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); schale.renderOrder = 5; g.add(schale);
  }

  const etikettTex = () => tex(canvas(512, 128, g => { const farben = [['#e8dfc8', '#7a2a30'], ['#14222e', '#d9b25a'], ['#c9503a', '#f3e6c8'], ['#2c4a34', '#e8dfc8'], ['#d8c28a', '#1c1a1e'], ['#3b2a52', '#e39ab4'], ['#e8e4da', '#1f5f6a'], ['#171518', '#c9c4b8']];
    farben.forEach(([a, b], i) => { g.save(); g.translate(i * 64, 0); g.beginPath(); g.rect(0, 0, 64, 128); g.clip(); g.fillStyle = a; g.fillRect(0, 0, 64, 128); g.strokeStyle = g.fillStyle = b; g.lineWidth = 4;
      if (i % 4 === 0) for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(32, 62, 8 + k * 9, 0, TAU); g.stroke(); }
      else if (i % 4 === 1) for (let y = 30; y < 100; y += 13) { g.beginPath(); for (let x = 0; x <= 64; x += 4) g.lineTo(x, y + Math.sin(x * .2 + i) * 6); g.stroke(); }
      else if (i % 4 === 2) { g.beginPath(); g.moveTo(32, 28); g.lineTo(56, 82); g.lineTo(8, 82); g.closePath(); g.fill(); g.fillRect(10, 94, 44, 5); }
      else for (let k = 0; k < 14; k++) g.fillRect(rnd(4, 52), rnd(20, 100), rnd(4, 14), rnd(4, 14));
      g.fillRect(0, 6, 64, 4); g.fillRect(0, 116, 64, 4); g.restore(); }); }));
  function bar(K) {
    const { put, slab, rod, M, eigen, gruppe, root } = K, BX = 21.3;
    // counter: walnut top with a brass edge and foot rail, ribbed front
    slab(M.tresen, 1.6, 3, 10, BX, 1.5, -3); slab(M.tresen, 2.2, .2, 10.5, BX - .12, 3.12, -3); slab(M.messing, .09, .14, 10.5, BX - 1.25, 3.14, -3);
    slab(M.glut, .08, .12, 10, BX - .82, 2.85, -3); slab(M.glut, .08, .08, 10, BX - .82, .25, -3); rod(M.messing, V(BX - 1.15, .75, -8), V(BX - 1.15, .75, 2), .07, 8);
    for (let z = -7.8; z <= 2; z += 1.4) rod(M.messing, V(BX - 1.15, .75, z), V(BX - .82, .9, z), .045, 5);
    for (let z = -7.6; z < 2; z += .5) slab(M.schwarz, .1, 2.3, .3, BX - .83, 1.5, z);
    for (let i = 0; i < 16; i++) put(M.decal, T.quad(14, .5, .5), BX - rnd(-.3, .8), 3.228, rnd(-7.6, 1.6), -Math.PI / 2, 0, 0);       // water rings
    // back: cabinet, mirror, shelves
    slab(M.schwarz, .5, 7.4, 10.4, 25.1, 3.7, -3); put(M.spiegel, new THREE.PlaneGeometry(10, 4.3), 24.84, 5.3, -3, 0, -Math.PI / 2, 0);
    for (const z of [-8, -4.7, -1.4, 1.95]) slab(M.messing, .08, 4.4, .09, 24.8, 5.3, z);
    for (const y of [3.2, 4.7, 6.2]) { slab(M.zink, .8, .08, 9.8, 24.55, y, -3); slab(M.glut, .1, .06, 9.8, 24.8, y + .09, -3); }
    slab(M.schwarz, 4.6, .25, 10.8, 23.2, 7.7, -3); for (const z of [-8.2, 2.2]) rod(M.stahl, V(21.2, 3.1, z), V(21.2, 7.6, z), .1, 6);
    // bottles: every one its own shape, colour, fill and label
    for (const y of [3.24, 4.74, 6.24]) for (let z = -7.6; z < 1.8; z += rnd(.34, .5)) if (rnd() > .06) stell(K, 24.48 + rnd(-.12, .1), y, z);
    for (let z = .9; z < 1.8; z += .38) stell(K, 21.5, 3.22, z, .8);
    T.modell(root, 'bottles', [[-6.6, 3.24], [-4.5, 4.74], [-1.2, 3.24], [.6, 4.74]].map(([z, y]) => ({ x: 24.4, y, z, h: 1.2, ry: -Math.PI / 2 })), 40000, null);
    // taps: a brass tower with four pulls, drip tray
    const hahn = gruppe(); eigen(hahn, () => { slab(M.messing, .3, 1.1, .3, BX, 3.75, -3.5); put(M.messing, Cy(.14, .14, 2.2, 10), BX, 4.35, -3.5, Math.PI / 2);
      for (let i = 0; i < 4; i++) { const z = -4.4 + i * .6; rod(M.messing, V(BX - .1, 4.3, z), V(BX - .45, 4.15, z), .06, 6); rod(M.messing, V(BX - .45, 4.15, z), V(BX - .45, 3.9, z), .045, 6);
        put(M.bunt(T0[i]), Cy(.1, .06, .55, 8), BX - .06, 4.72, z, 0, 0, .25); put(M.messing, new THREE.SphereGeometry(.07, 8, 6), BX - .13, 5, z); }
      slab(M.zink, .8, .06, 2.6, BX - .45, 3.25, -3.5); });
    T.modell(root, 'taps', [{ x: BX, y: 3.22, z: -3.5, h: 1.9, ry: -Math.PI / 2 }], 30000, hahn);
    // ice bucket, lemons, a board and a knife
    put(M.zink, new THREE.CylinderGeometry(.42, .32, .6, 14, 1, true), BX - .1, 3.52, -.3); put(M.zink, new THREE.TorusGeometry(.42, .035, 6, 18), BX - .1, 3.82, -.3, Math.PI / 2);
    for (let i = 0; i < 16; i++) put(M.leucht(0x8fb4c4), Bx(.14, .14, .14), BX - .1 + rnd(-.25, .25), 3.7 + rnd(0, .16), -.3 + rnd(-.25, .25), rnd(0, 3), rnd(0, 3), 0);
    stell(K, BX - .1, 3.6, -.35, .8);
    slab(M.tresen, .9, .08, 1.2, BX - .2, 3.26, -6.4); for (const [x, z, a] of [[0, -.05, .4], [.17, .22, 2.1], [-.2, .2, 1.2], [-.08, -.33, -.5]]) { put(M.bunt(0xc8a016), new THREE.SphereGeometry(.1, 12, 8).scale(1, .92, 1.38), BX - .2 + x, 3.39, -6.4 + z, 0, a, 0); for (const k of [-1, 1]) put(M.bunt(0xa88410), new THREE.SphereGeometry(.028, 6, 4), BX - .2 + x + Math.sin(a) * k * .136, 3.39, -6.4 + z + Math.cos(a) * k * .136); }
    put(M.bunt(0xe0d060), new THREE.CylinderGeometry(.095, .095, .03, 14), BX + .05, 3.315, -6.75); put(M.zink, Bx(.06, .012, .4), BX + .14, 3.31, -6.25, 0, .5, 0);
    // bar stools
    const hocker = gruppe(), sitze = [-7, -4.9, -2.6, -.4, 1.5];
    eigen(hocker, () => { for (const z of sitze) { const x = 19.55; put({ mat: M.polster, hex: 0x4a2414 }, Cy(.46, .5, .2, 16), x, 2.24, z); put({ mat: M.polster, hex: 0x5a3018 }, new THREE.SphereGeometry(.47, 16, 6, 0, TAU, 0, 1.2).scale(1, .24, 1), x, 2.32, z); put(M.messing, new THREE.TorusGeometry(.5, .03, 5, 18), x, 2.15, z, Math.PI / 2);
      put(M.messing, new THREE.TorusGeometry(.4, .03, 5, 16), x, .8, z, Math.PI / 2); for (let a = 0; a < 4; a++) { const u = a * Math.PI / 2 + .78; rod(M.zink, V(x + Math.cos(u) * .52, .06, z + Math.sin(u) * .52), V(x + Math.cos(u) * .25, 2.15, z + Math.sin(u) * .25), .05, 6); } } });
    T.modell(root, 'barstool', sitze.map(z => ({ x: 19.55, y: 0, z, h: 2.4 })), 60000, hocker);
    // fridge with a lit glass door at the end of the counter
    const kuehl = gruppe(); eigen(kuehl, () => { const x = 23, z = 6.6; /* clear of the front pillar (z 2.9..5.1) */ slab(M.schwarz, 1.5, .5, 2.2, x, .25, z); slab(M.schwarz, 1.5, .5, 2.2, x, 4.4, z); slab(M.schwarz, .2, 3.7, 2.2, x + .65, 2.35, z); for (const k of [-1.03, 1.03]) slab(M.schwarz, 1.5, 3.7, .14, x, 2.35, z + k);
      put(M.leucht(0x1c343c), new THREE.PlaneGeometry(1.92, 3.65), x + .53, 2.34, z, 0, -Math.PI / 2, 0);
      for (let r = 0; r < 4; r++) { slab(M.zink, 1, .05, 1.9, x, .55 + r * .9, z); slab(M.glut, .04, .03, 1.9, x - .5, .55 + r * .9, z); for (let i = 0; i < 6; i++) stell(K, x - .1, .575 + r * .9, z - .75 + i * .3, .62); }
      slab(M.zink, .07, 2.2, .09, x - .76, 2.4, z - .8); slab(M.glut, .03, .1, 1.8, x - .76, 4.4, z); });
    T.modell(root, 'fridge', [{ x: 23, y: 0, z: 6.6, h: 4.65, ry: -Math.PI / 2 }], 40000, kuehl);
    // neon over the counter: a record and a wave, on a dark frame
    slab(M.stahl, .12, 1.9, 6.6, 21.05, 8.78, -3);
    for (const r of [.75, .55, .18]) put(M.leucht(r > .6 ? 0xff5da8 : 0x7a5cff), new THREE.TorusGeometry(r, .035, 5, 40), 20.94, 8.85, -5.2, 0, Math.PI / 2, 0);
    for (const [dy, f] of [[.3, 0x3ee6d0], [-.25, 0xff5da8]]) put(M.leucht(f), T.tube(Array.from({ length: 17 }, (_, i) => V(20.94, 8.85 + dy + Math.sin(i * .9) * .3 * Math.sin(i / 16 * Math.PI), -4 + i * .25)), .035, 64, 5));
    // worn front edge, drip grate under the taps, bar mats, shakers, glasses with drinks, puddles
    for (let z = -8.2; z < 2.2;) { const l = rnd(.15, .9); if (rnd() < .65) put(M.bunt([0x6a4a2a, 0x54381f, 0x7a5a36][rnd(0, 3) | 0]), Bx(rnd(.05, .13), .012, l), BX - 1.17, 3.223, z + l / 2); z += l + rnd(.02, .25); }
    for (const k of [-1, 1]) slab(M.zink, .06, .05, 2.6, BX - .45 + k * .4, 3.29, -3.5); for (let z = -4.75; z <= -2.25; z += .11) slab(M.zink, .78, .025, .035, BX - .45, 3.3, z);
    for (const [z, l] of [[-1.55, 1.7], [-5.2, 1.3]]) { slab(M.schwarz, .55, .03, l, BX + .25, 3.235, z); for (let q = z - l / 2 + .1; q < z + l / 2; q += .14) for (const d of [-.16, 0, .16]) slab(M.schwarz2, .06, .02, .06, BX + .25 + d, 3.258, q); }
    for (const [x, y, z, liegt] of [[BX + .2, 3.25, -1.9, 0], [BX + .35, 3.25, -5.6, 0]]) { put(M.zink, Cy(.15, .115, .42, 18), x, y + .21, z); put(M.messing, Cy(.152, .152, .03, 18), x, y + .42, z); put(M.zink, Cy(.085, .148, .16, 18), x, y + .515, z); put(M.zink, Cy(.07, .08, .07, 14), x, y + .63, z); put(M.messing, new THREE.SphereGeometry(.072, 12, 6, 0, TAU, 0, 1.57), x, y + .665, z); }
    for (const [dx, z, art] of [[-.75, -1, 1], [-.5, -1.35, 3], [-.85, -1.75, 0], [-.3, -2.2, 2], [-.7, -2.55, 1], [.3, -1, 0], [-.8, -4.9, 2], [-.45, -5.3, 2], [-.75, -5.7, 3], [.25, -4.6, 1], [-.9, -.3, 0], [-.6, .35, 1], [-.85, .8, 3], [-.7, -6.9, 1], [-.35, -7.4, 0]]) { glas(K, BX + dx, 3.25, z, art);
      put(M.decal, T.quad(14, .42, .42), BX + dx + rnd(-.2, .2), 3.229, z + rnd(-.25, .25), -Math.PI / 2, 0, 0); }
    for (let i = 0; i < 7; i++) put(M.decal, T.quad(6, rnd(.5, 1), rnd(.4, .9)), BX - rnd(-.3, .8), 3.226, rnd(-7.6, 1.6), -Math.PI / 2, 0, rnd(0, 6));
    // the slatted platform the barkeeper stands on
    for (let x = 22.35; x < 24.6; x += .22) slab(M.schwarz, .16, .08, 9, x, .51, -3); for (let z = -7.4; z <= 1.4; z += 1.45) slab(M.schwarz2, 2.4, .46, .14, 23.45, .23, z);
    // chalk board on the front post
    slab(M.tresen, .12, 2.5, 1.9, 21.1, 5.4, 2.2); put(M.plakat, cellPlane(1.7, 2.3, .75, 0, .25, .5), 21.0, 5.4, 2.2, 0, -Math.PI / 2, 0);
  }
  const T0 = [0xb02a2a, 0x1c1c22, 0xd8b41c, 0x1f6a5a];

  // ================================================================ the gallery: depth under the grating, beams, cables, a light strip, tables
  function empore(K) {
    const { put, slab, rod, M, stein } = K, GY = 8.2, T_ = window.CLUBTEILE;
    for (let x = -26.1; x <= -21.1; x += .3) for (const [a, b] of x > -24.8 && x < -22.4 ? [[-14, -12.2], [-9.8, 2.9]] : [[-14, 2.9]]) slab(M.stahl, .035, .14, b - a, x, GY + .045, (a + b) / 2);                               // bearer bars: the grating has depth
    for (let z = -14; z <= 3; z += 1.7) { for (const k of [-.17, .0]) for (const [a, b] of z > -12.4 && z < -9.6 ? [[-26.25, -24.8], [-22.4, -20.95]] : [[-26.25, -20.95]]) slab(M.stahl, b - a, .035, .2, (a + b) / 2, GY - .08 + k, z); for (const x of [-25.9, -21.3]) slab(M.zink, .3, .26, .03, x, GY - .16, z + .11); }
    for (let c = 0; c < 4; c++) { const x = [-21.6, -22.05, -25.05, -25.5][c], pts = []; for (let i = 0; i <= 20; i++) pts.push(V(x + rnd(-.08, .08), GY - .32 - (i % 2) * rnd(.1, .42), -14 + i * .84)); put(c === 2 ? M.bunt(0x8a5a10) : M.schwarz, T_.tube(pts, .045, 60, 4)); }
    slab(M.blech, .7, .05, 16.6, -25.25, GY - .45, -5.7); for (let z = -13; z < 3; z += 3.4) { rod(M.stahl, V(-25.55, GY - .45, z), V(-25.55, GY - .1, z), .03, 4); rod(M.stahl, V(-24.85, GY - .45, z), V(-24.85, GY - .1, z), .03, 4); }
    for (const z of [-8.4, -4.6, .2]) { slab(M.schwarz, .5, .14, .8, -23.3, GY - .33, z); put(M.leucht(0xb8743a), new THREE.PlaneGeometry(.38, .66), -23.3, GY - .405, z, Math.PI / 2); }
    // light strips along the edge: warm above, magenta under it
    slab(M.schwarz, .12, .22, 15.4, -20.9, GY - .12, -6.3); slab(M.leucht(0xd88a3a), .03, .05, 15.3, -20.83, GY - .06, -6.3); slab(M.leucht(0x9a2a68), .03, .04, 15.3, -20.83, GY - .18, -6.3);
    // stickers round the posts, paint rubbed off the kick plate
    const f = [0xc2352f, 0xd8b41c, 0x2a9a8a, 0xc8c4b8, 0x6a3a8a, 0x1c4a8a];
    for (let i = 0; i <= 10; i++) for (let k = rnd(0, 3) | 0; k > 0; k--) put(M.bunt(f[rnd(0, 6) | 0]), new THREE.CylinderGeometry(.041, .041, rnd(.09, .26), 8, 1, true, rnd(0, 6), rnd(2, 4.5)), -21, GY + rnd(.3, 1.8), -14 + i * 1.54);
    for (let z = -13.6; z < 1.3; z += rnd(.2, .8)) put(M.bunt(rnd() < .7 ? 0x9a9690 : f[rnd(0, 6) | 0]), Bx(.012, rnd(.02, .12), rnd(.03, .3)), -20.962, GY + rnd(.17, .4), z);
    for (const z of [-12.6, -9, -6.2, -2, .8]) put(M.plakat, haufen(rnd(.34, .5)), -20.955, GY + .29, z + rnd(-.4, .4), 0, Math.PI / 2, rnd(-.3, .3));
    // standing tables at the back with drinks and bottles
    for (const z of [-7.8, -4, 0]) { const x = -25.2, y = GY + .15; put(M.stahl, Cy(.45, .5, .08, 18), x, y + .04, z); rod(M.zink, V(x, y, z), V(x, y + 2.1, z), .075, 10); put(M.tresen, Cy(.66, .66, .1, 24), x, y + 2.15, z); put(M.messing, new THREE.TorusGeometry(.66, .025, 5, 30), x, y + 2.19, z, Math.PI / 2);
      glas(K, x + .3, y + 2.2, z - .2, rnd(0, 4) | 0); glas(K, x - .1, y + 2.2, z + .32, rnd(0, 4) | 0); glas(K, x + .12, y + 2.2, z + .02, 1); stell(K, x - .3, y + 2.2, z - .18, .8); }
    // two small cabinets on stands at the ends
    for (const z of [-13, 2.2]) { const x = -25.5, y = GY + .15; rod(M.stahl, V(x, y, z), V(x, y + 1.7, z), .08, 8); for (const a of [0, 2.1, 4.2]) rod(M.stahl, V(x, y + .55, z), V(x + Math.cos(a) * .6, y + .02, z + Math.sin(a) * .6), .045, 5);
      slab(M.schwarz, .9, 1.7, 1.1, x, y + 2.5, z); for (const [dy, r] of [[-.33, .38], [.45, .2]]) { put(M.schwarz2, new THREE.CircleGeometry(r, 22), x + .456, y + 2.5 + dy, z, 0, Math.PI / 2, 0); put(M.zink, new THREE.TorusGeometry(r, .03, 6, 24), x + .46, y + 2.5 + dy, z, 0, Math.PI / 2, 0); put(M.stahl, new THREE.SphereGeometry(r * .3, 12, 8).scale(.5, 1, 1), x + .46, y + 2.5 + dy, z); }
      put(M.leucht(0x3aa060), new THREE.CircleGeometry(.04, 8), x + .46, y + 3.2, z + .4, 0, Math.PI / 2, 0); }
  }

  // ================================================================ paint: mural, posters, chalk
  // four walls' worth of paint, 2 x 2 cells of 1024 x 512 (mural(i, ...) cuts one out): media/tx_club_mural_1..4, painted by hand until they are there
  function muralTex() {
    const c = canvas(2048, 1024, g => { const W = 2048, H = 640; g.save(); g.scale(1, 1.6);
      // old layers, stepped on top of each other
      for (let i = 0; i < 70; i++) { g.fillStyle = ['#4a3f52', '#2e3a46', '#5a3830', '#46483a', '#6a5a46', '#33283a'][i % 6]; g.globalAlpha = rnd(.25, .75); g.fillRect(rnd(-60, W), rnd(20, H), rnd(70, 380), rnd(40, 200)); }
      g.globalAlpha = 1;
      const bg = g.createLinearGradient(0, 0, W, 0); bg.addColorStop(0, '#24184a'); bg.addColorStop(.5, '#5a1e58'); bg.addColorStop(1, '#14315a');
      g.fillStyle = bg; g.beginPath(); g.moveTo(60, H); for (let x = 60; x <= W - 60; x += 80) g.lineTo(x, 90 + Math.sin(x * .011) * 34 + rnd(-18, 18)); g.lineTo(W - 60, H); g.fill();
      // sun, a huge record, rolling waves, shards
      for (let r = 250; r > 20; r -= 26) { g.fillStyle = ['#ff6a4a', '#ffb23f', '#d8367a'][(r / 26 | 0) % 3]; g.beginPath(); g.arc(560, 420, r, Math.PI, TAU); g.fill(); }
      g.fillStyle = '#0c0a14'; g.beginPath(); g.arc(1430, 330, 235, 0, TAU); g.fill(); for (let r = 220; r > 80; r -= 14) { g.strokeStyle = `rgba(150,140,190,${r % 28 ? .2 : .42})`; g.lineWidth = 3; g.beginPath(); g.arc(1430, 330, r, 0, TAU); g.stroke(); }
      g.fillStyle = '#3ee6c1'; g.beginPath(); g.arc(1430, 330, 72, 0, TAU); g.fill(); g.fillStyle = '#0c0a14'; g.beginPath(); g.arc(1430, 330, 12, 0, TAU); g.fill();
      for (let k = 0; k < 6; k++) { g.strokeStyle = ['#3ee6c1', '#e8e4da', '#ff4d8d', '#7a5cff', '#ffd23f', '#38a8e8'][k]; g.lineWidth = 34 - k * 3; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let x = 90; x < W - 80; x += 20) g.lineTo(x, 380 + k * 40 + Math.sin(x * .0085 + k * .55) * (95 - k * 9) * Math.sin(x / W * Math.PI)); g.stroke(); }
      for (let i = 0; i < 18; i++) { const x = rnd(150, W - 150), y = rnd(110, 320), s = rnd(14, 60); g.fillStyle = ['#ffd23f', '#3ee6c1', '#ff4d8d', '#e8e4da'][i % 4]; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * .35, y + s * .2); g.lineTo(x - s * .5, y + s * .4); g.fill(); }
      g.lineWidth = 9; g.strokeStyle = '#0c0a14'; g.beginPath(); for (let x = 60; x <= W - 60; x += 80) g.lineTo(x, 88 + Math.sin(x * .011) * 34); g.stroke();
      // drips
      for (let i = 0; i < 90; i++) { g.fillStyle = ['#3ee6c1', '#ff4d8d', '#ffd23f', '#24184a'][i % 4]; const x = rnd(80, W - 80), y = rnd(300, 560); g.fillRect(x, y, 5, rnd(20, 110)); }
      g.restore();
    });
    const t = tex(c), g = c.getContext('2d');
    // wear over whatever is painted: flaking, ragged ends, grime at the foot
    const altern = (x0, y0) => { g.save(); g.beginPath(); g.rect(x0, y0, 1024, 512); g.clip(); g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 420; i++) { g.globalAlpha = rnd(.2, .7); g.fillRect(x0 + rnd(0, 1024), y0 + rnd(0, 512), rnd(2, 8), rnd(2, 6)); }
      g.globalAlpha = .95; for (let i = 0; i < 34; i++) { const side = i % 4, x = x0 + (side < 2 ? rnd(0, 1024) : side === 2 ? 0 : 1024), y = y0 + (side < 2 ? side * 512 : rnd(0, 512)); g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(x + Math.cos(k * .785) * rnd(6, 30), y + Math.sin(k * .785) * rnd(5, 22)); g.fill(); }
      g.restore();
      g.save(); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, y0 + 390, 0, y0 + 512); gr.addColorStop(0, 'rgba(10,8,6,0)'); gr.addColorStop(1, 'rgba(10,8,6,.7)'); g.fillStyle = gr; g.fillRect(x0, y0 + 390, 1024, 122); g.restore(); t.needsUpdate = true; };
    for (let i = 0; i < 4; i++) altern(i % 2 * 1024, (i >> 1) * 512);
    for (let i = 0; i < 4; i++) bild(`tx_club_mural_${i + 1}.jpg`, im => { const x = i % 2 * 1024, y = (i >> 1) * 512; g.clearRect(x, y, 1024, 512); g.drawImage(im, x, y, 1024, 512); altern(x, y); });
    return t;
  }
  const mural = (i, w, h) => cellPlane(w, h, i % 2 * .5, i < 2 ? .5 : 0, .5, .5);
  // 2048 x 1024: six posters (3 x 2 cells of 512) and the chalk board on the right quarter's lower half; the upper half holds sticker piles
  function plakatTex() {
    const c = canvas(2048, 1024, g => {
      const F = [['#e8d9b8', '#c2352f', '#1d1a20'], ['#14121c', '#ff4d8d', '#3ee6c1'], ['#1f4a5a', '#f2e9d0', '#ffb23f'], ['#d8a02a', '#181418', '#e8e4da'], ['#3a1f4e', '#ffd23f', '#e39ab4'], ['#c9c4b4', '#1c4a8a', '#c2352f']];
      F.forEach(([bg, a, b], i) => { g.save(); g.translate(i % 3 * 512, (i / 3 | 0) * 512); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.translate(76, 6); plakat(g, i, bg, a, b); g.restore(); });
      // sticker pile
      g.save(); g.translate(1536, 0); for (let i = 0; i < 90; i++) { const x = 256 + rnd(-1, 1) * rnd(0, 220), y = 256 + rnd(-1, 1) * rnd(0, 210), s = rnd(22, 62); g.save(); g.translate(x, y); g.rotate(rnd(-.8, .8)); g.fillStyle = F[i % 6][i % 3]; if (i % 3) g.fillRect(-s / 2, -s / 3, s, s * .66); else { g.beginPath(); g.arc(0, 0, s / 2, 0, TAU); g.fill(); }
        g.strokeStyle = F[(i + 2) % 6][(i + 1) % 3]; g.lineWidth = 5; g.beginPath(); if (i % 2) g.arc(0, 0, s * .22, 0, rnd(3, 6)); else { g.moveTo(-s * .35, 0); for (let k = 0; k < 6; k++) g.lineTo(-s * .35 + k * s * .14, (k % 2 ? 1 : -1) * s * .12); } g.stroke(); g.restore(); } g.restore();
      // chalk board
      g.save(); g.translate(1536, 512); g.fillStyle = '#1c2422'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(232,236,226,.8)'; g.lineWidth = 6; g.lineCap = 'round';
      for (let r = 0; r < 6; r++) { const y = 70 + r * 66; g.beginPath(); for (let x = 46; x < 300 + rnd(-60, 30); x += 14) g.lineTo(x, y + rnd(-12, 12)); g.stroke(); g.beginPath(); g.arc(420, y, 17, 0, rnd(4, 6.2)); g.stroke(); g.fillStyle = 'rgba(232,236,226,.6)'; for (let x = 320; x < 390; x += 18) g.fillRect(x, y + 6, 6, 6); }
      g.strokeStyle = 'rgba(255,190,120,.85)'; g.beginPath(); for (let x = 60; x < 450; x += 10) g.lineTo(x, 472 + Math.sin(x * .05) * 14); g.stroke(); g.restore();
    });
    function plakat(g, i, bg, a, b) {   // 360 x 500 inside the cell
      g.fillStyle = bg; g.fillRect(0, 0, 360, 500); g.strokeStyle = g.fillStyle = a;
      if (i % 3 === 0) for (let k = 0; k < 9; k++) { g.lineWidth = 13; g.beginPath(); g.arc(180, 190, 16 + k * 19, 0, TAU); g.stroke(); }
      else if (i % 3 === 1) for (let y = 70; y < 330; y += 34) { g.lineWidth = 15; g.beginPath(); for (let x = -10; x <= 370; x += 10) g.lineTo(x, y + Math.sin(x * .025 + y * .03) * 28); g.stroke(); }
      else for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(180, 40 + k * 40); g.lineTo(340 - k * 22, 320); g.lineTo(20 + k * 22, 320); g.closePath(); g.fillStyle = k % 2 ? bg : a; g.fill(); }
      g.fillStyle = b; g.fillRect(24, 364, 312, 46); g.fillRect(24, 428, 210, 18); g.fillRect(24, 460, 150, 12); g.beginPath(); g.arc(300, 448, 24, 0, TAU); g.fill();
      // torn: corners and edges ripped off, a strip of the old paper showing
      g.globalCompositeOperation = 'destination-out'; const riss = (x, y, r) => { g.beginPath(); for (let k = 0; k < 14; k++) { const u = k / 14 * TAU, q = r * rnd(.35, 1); g.lineTo(x + Math.cos(u) * q, y + Math.sin(u) * q); } g.fill(); };
      riss(i % 2 ? 0 : 360, i % 3 ? 500 : 0, rnd(80, 130)); riss(rnd(0, 360), i % 2 ? 0 : 500, rnd(40, 70)); for (let k = 0; k < 40; k++) riss(k % 2 ? rnd(0, 360) : (k % 4 ? 0 : 360), k % 2 ? (k % 4 === 1 ? 0 : 500) : rnd(0, 500), rnd(5, 16));
      g.globalCompositeOperation = 'source-over';
    }
    // pasted: the glue shows as a pale seam along the edges, the paper has wrinkled while drying
    function kleben(g) { g.strokeStyle = 'rgba(232,222,196,.45)'; g.lineWidth = 14; g.strokeRect(5, 5, 350, 490); g.strokeStyle = 'rgba(60,44,20,.3)'; g.lineWidth = 2; g.strokeRect(13, 13, 334, 474);
      for (let k = 0; k < 11; k++) { let x = rnd(0, 360), y = rnd(0, 500); const dx = rnd(-22, 22), dy = rnd(-9, 9); for (const [o, col] of [[0, 'rgba(255,250,235,.22)'], [3, 'rgba(0,0,0,.22)']]) { g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y + o); for (let j = 1; j < 6; j++) g.lineTo(x + dx * j, y + o + dy * j + Math.sin(j * 2 + k) * 7); g.stroke(); } } }
    const t = tex(c), g = c.getContext('2d');
    for (let i = 0; i < 6; i++) bild(`tx_club_poster_${i + 1}.jpg`, im => { const x = i % 3 * 512, y = (i / 3 | 0) * 512; g.save(); g.clearRect(x, y, 512, 512); g.translate(x + 76, y + 6); g.beginPath(); g.rect(0, 0, 360, 500); g.clip(); g.drawImage(im, 0, 0, 360, 500); kleben(g);
      g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 46; k++) { const px = k % 2 ? rnd(0, 360) : (k % 4 ? 0 : 360), py = k % 2 ? (k % 4 === 1 ? 0 : 500) : rnd(0, 500), r = k < 3 ? rnd(60, 100) : rnd(5, 17); g.beginPath(); for (let j = 0; j < 12; j++) g.lineTo(px + Math.cos(j * .52) * r * rnd(.4, 1), py + Math.sin(j * .52) * r * rnd(.4, 1)); g.fill(); } g.restore(); t.needsUpdate = true; });
    return t;
  }
  const poster = (i, w, h) => cellPlane(w, h, i % 3 * .25 + 76 / 2048, (i < 3 ? .5 : 0) + 6 / 1024, 360 / 2048, 500 / 1024);
  const haufen = s => cellPlane(s, s, .75, .5, .25, .5);

  // ================================================================ the back wall, the doors, posters and stickers
  function waende(K) {
    const { put, slab, rod, M, eigen, gruppe, root, stein, bunt } = K, F = -22.88;
    // the wall behind the stage: higher, stepped; the LED wall far behind stays free in the middle
    stein(14, 6.8, 1.2, 0, 3.4, -23.5, 8); stein(6.2, 9.6, 1.2, -10, 4.8, -23.52, 8); stein(6.2, 8.2, 1.2, 10, 4.1, -23.52, 6);
    for (const [x, w, y] of [[-4.7, 4.6, 6.95], [0, 4.7, 6.95], [4.7, 4.6, 6.95], [-11.5, 3.1, 9.75], [-8.4, 3, 9.75], [10, 6.3, 8.35]]) stein(w, .4, 1.55, x, y, -23.5, 2);
    // two big paintings on old brick behind the stage, a third high up on the right, a fourth on the wall under the gallery
    put(M.ziegel, new THREE.PlaneGeometry(16.9, 4.7), .85, 2.55, F + .004);
    put(M.mural, mural(0, 7.9, 3.95), -3.2, 2.6, F + .012); put(M.mural, mural(1, 7.9, 3.95), 4.9, 2.6, F + .012);
    put(M.mural, mural(3, 4.6, 2.3), 10.2, 6.95, F + .012);
    put(M.mural, mural(2, 8.6, 4.2), -26.33, 2.2, -8.1, 0, Math.PI / 2);
    // steel door with a porthole, the way-out sign above it
    const tuer = (x, z) => { for (const k of [-1.5, 1.5]) slab(M.stahl, .24, 4.3, .24, x + k, 2.15, z); slab(M.stahl, 3.24, .26, .26, x, 4.35, z); slab(M.zink, 2.76, 4.2, .12, x, 2.1, z - .02);
      for (const y of [.5, 3.75]) slab(M.stahl, 2.6, .2, .06, x, y, z + .06); put(M.zink, new THREE.TorusGeometry(.52, .1, 8, 28), x, 3, z + .08); put(M.leucht(0x5a3a22), new THREE.CircleGeometry(.5, 24), x, 3, z + .06);
      slab(M.stahl, .04, 1, .04, x, 3, z + .09); for (let a = 0; a < 8; a++) put(M.stahl, new THREE.SphereGeometry(.05, 6, 4), x + Math.cos(a / 8 * TAU) * .68, 3 + Math.sin(a / 8 * TAU) * .68, z + .07);
      slab(M.stahl, .12, .5, .1, x + .95, 2, z + .1); rod(M.zink, V(x + .95, 2.15, z + .18), V(x + .45, 2.15, z + .18), .05, 6); put(M.decal, T.quad(13, 2.6, 1.2), x, .65, z + .07); put(M.decal, T.quad(2, .8, 2), x - .7, 1.6, z + .075); };
    tuer(10.6, -22.8);
    // the arch on the left: filled up to the lintel, a door in it, the sign mounted above
    stein(5.4, 5.9, 1.1, -18, 2.95, -18.1, 6); slab(M.stahl, 5.5, .3, 1.2, -18, 6.05, -18.1); tuer(-18, -17.45); slab(M.schwarz, 2, 1.05, .2, -18, 5.25, -17.5);
    // the big fan with light behind it
    const fx = -10, fy = 6.4, fz = F + .12, luefter = gruppe();
    put(M.leucht(0x6a3450), new THREE.CircleGeometry(2.25, 40), fx, fy, F + .01); put(M.leucht(0xb8784a), new THREE.CircleGeometry(1.05, 32), fx - .25, fy + .2, F + .02);
    for (const [r, d] of [[2.34, .18], [2.6, .07]]) put(M.stahl, new THREE.TorusGeometry(r, d, 8, 48), fx, fy, fz + .25);
    for (let a = 0; a < 16; a++) put(M.stahl, new THREE.SphereGeometry(.08, 6, 4), fx + Math.cos(a / 16 * TAU) * 2.6, fy + Math.sin(a / 16 * TAU) * 2.6, fz + .3);
    const rotor = K.rotor = new THREE.Group(); rotor.position.set(fx, fy, fz + .2); luefter.add(rotor);
    eigen(rotor, () => { for (let a = 0; a < 6; a++) { const g = new THREE.CircleGeometry(2.1, 8, 0, .62); g.rotateY(.12); g.rotateZ(a / 6 * TAU); put(M.schwarz2, g, 0, 0, 0); } put(M.stahl, Cy(.42, .42, .35, 20), 0, 0, .05, Math.PI / 2); });
    for (const r of [.8, 1.5]) put(M.zink, new THREE.TorusGeometry(r, .025, 4, 40), fx, fy, fz + .42); for (let a = 0; a < 4; a++) rod(M.zink, V(fx - Math.cos(a * .785) * 2.3, fy - Math.sin(a * .785) * 2.3, fz + .42), V(fx + Math.cos(a * .785) * 2.3, fy + Math.sin(a * .785) * 2.3, fz + .42), .03, 4);
    T.modell(root, 'fan', [{ x: fx, y: fy - 2.6, z: fz, h: 5.2 }], 40000, luefter);
    // pipes, valves, a switch cabinet with its conduits
    const lauf = (pts, r, m) => { for (let i = 1; i < pts.length; i++) rod(m, V(...pts[i - 1]), V(...pts[i]), r, 10); for (const p of pts) put(m, new THREE.SphereGeometry(r * 1.08, 8, 6), ...p); };
    lauf([[-13, 8.9, F + .4], [-7, 8.9, F + .4], [-6.6, 5.9, F + .4], [6, 5.9, F + .4], [6.3, 7.4, F + .4], [7.4, 7.4, F + .4], [7.4, 8.8, F + .4]], .2, M.zink);   // up and over the wall, clear of the third painting
    lauf([[-13, 2.7, F + .25], [-12.3, 2.7, F + .25], [-12.3, .1, F + .25]], .16, M.stahl); lauf([[13, 6.7, F + .2], [12.6, 6.7, F + .2], [12.6, .1, F + .2]], .11, M.messing);
    for (let x = -12; x <= 7; x += 2.6) slab(M.stahl, .12, .55, .12, x, x < -6.8 ? 8.9 : x > 6.3 ? 7.4 : 5.9, F + .28);
    for (const [x, y] of [[-12.3, 1.9], [12.6, 2.4]]) { put(M.bunt(0x8a2018), new THREE.TorusGeometry(.34, .05, 6, 18), x, y, F + .55); rod(M.stahl, V(x, y, F + .25), V(x, y, F + .55), .05, 5); }
    slab(M.zink, 1.5, 2, .4, -8.1, 2.1, F + .2); slab(M.stahl, .04, 1.9, .03, -8.1, 2.1, F + .42); put(M.decal, T.quad(12, .7, .55), -8.45, 2.55, F + .415); slab(M.schwarz, .18, .34, .1, -7.55, 2.1, F + .45);
    for (let i = 0; i < 3; i++) { put(M.leucht(i ? 0x2a1c10 : 0x3aa060), new THREE.CircleGeometry(.06, 10), -8.6 + i * .2, 1.6, F + .42); lauf([[-8.5 + i * .4, 3.1, F + .12], [-8.5 + i * .4, 4.2 + i * .25, F + .12], [-12.9, 4.2 + i * .25, F + .12]], .045, M.stahl); }
    for (const x of [-12.4, -7.4, 5.4, 11.9]) { put(M.decal, T.quad(2, .7, 3.2), x, 4.6, F + .012); put(M.decal, T.quad(6, 2.4, 2.4), x, 1.4, F + .014); }
    put(M.decal, T.quad(7, 1.5, 1.5), 12, 3.4, F + .016); put(M.decal, T.quad(9, 1.6, 1.6), -11, 1.5, F + .018);
    for (let x = -12.5; x <= 12.5; x += 2.1) put(M.decal, T.quad(13, 2.4, 1), x, .5, F + .03);
    // posters on the legs of the portals, pasted over each other
    for (const s of [-1, 1]) for (const [cx, n] of [[14.3, 0], [21.7, 1]]) for (let i = 0; i < 4; i++) { const k = (i + n * 2 + (s > 0 ? 3 : 0)) % 6; put(M.plakat, poster(k, 1.15, 1.6), s * cx + (i % 2 ? .48 : -.48) + rnd(-.08, .08), 3.9 + (i >> 1) * 1.45 + rnd(-.2, .2), -17.0 + i * .004, 0, 0, rnd(-.09, .09)); }
    // posters pasted over each other: under the gallery beside the painting, and on the concrete left of the fan's cabinet
    for (let i = 0; i < 5; i++) put(M.plakat, poster((i * 5) % 6, 1.3, 1.8), -26.3 + i * .005, 2.3 + (i % 2) * .4, -2.4 + i * .85 + rnd(-.15, .15), 0, Math.PI / 2, rnd(-.11, .11));
    for (let i = 0; i < 6; i++) put(M.plakat, poster((i + 1) % 6, 1.15, 1.6), -12.1 + (i % 3) * .95 + rnd(-.1, .1), 1.3 + (i / 3 | 0) * 1.3 + rnd(-.15, .15), F + .04 + i * .005, 0, 0, rnd(-.12, .12));
    // sticker piles on the pillars and the cases' side of the doors
    for (const s of [-1, 1]) for (const z of [-11, 4]) { put(M.plakat, haufen(rnd(1.3, 1.9)), s * 22.475, rnd(2.6, 3.8), z + rnd(-.3, .3), 0, -s * Math.PI / 2, rnd(-.3, .3)); put(M.plakat, haufen(rnd(1, 1.5)), s * 23.6 + rnd(-.3, .3), rnd(2.8, 4), z + 1.125, 0, 0, rnd(-.4, .4)); }
    put(M.plakat, haufen(1.5), 12.1, 2.4, F + .02); put(M.plakat, haufen(1.1), -16.4, 2, -17.36);
  }

  // ================================================================ the rim of the plate and what lies on the floor
  async function boden(K) {
    const { put, slab, rod, M, stein, bunt } = K, R = 29.75;
    for (let a = 0; a < TAU; a += .052) { const r = R + rnd(-.1, .55), x = Math.sin(a) * r, z = Math.cos(a) * r, w = rnd(.8, 1.75);
      put(M.beton, T.block(w, rnd(.35, .8), rnd(.6, 1.3), 1), x, -.28 - rnd(0, .25), z, rnd(-.13, .13), a + rnd(-.2, .2), rnd(-.14, .14));
      if (rnd() < .35) put(M.beton, new THREE.DodecahedronGeometry(rnd(.18, .55), 0), x * rnd(.99, 1.025), rnd(-1.3, -.5), z * rnd(.99, 1.025), rnd(0, 3), rnd(0, 3), 0); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rnd(-.15, .15), dx = Math.sin(a), dz = Math.cos(a); for (let k = 0; k < 4; k++) { const off = (k - 1.5) * .28, p = V(dx * R + dz * off, -.3 - rnd(0, .3), dz * R - dx * off), m = p.clone().add(V(dx * rnd(.5, .9), rnd(-.1, .1), dz * rnd(.5, .9))), e = m.clone().add(V(dx * rnd(0, .5) + rnd(-.3, .3), -rnd(.2, .9), dz * rnd(0, .5) + rnd(-.3, .3))); put(M.bunt(0x6a3418), T.tube([p, m, e], .04, 8, 4)); } }
    await K.tick();
    // pieces of railing that survived, along the sides
    for (const [a0, n] of [[1.05, 5], [1.95, 3], [-1.55, 4], [-2.45, 5], [2.7, 3]]) for (let i = 0; i < n; i++) { const a = a0 + i * .075, b = a + .075, p = V(Math.sin(a) * 29.2, 0, Math.cos(a) * 29.2), q = V(Math.sin(b) * 29.2, 0, Math.cos(b) * 29.2), lean = i === n - 1 ? .35 : 0;
      rod(M.zink, p, V(p.x, 2, p.z), .055, 6); for (const h of [1.1, 2]) rod(M.zink, V(p.x, h, p.z), V(q.x * (1 + lean * .03), h - lean * h, q.z * (1 + lean * .03)), h > 1.5 ? .055 : .032, 6); slab(M.stahl, .3, .06, .3, p.x, .08, p.z); }
    // drains, cable ramps with yellow edges, tape marks, cups, confetti
    for (const [x, z] of [[-8, 16.5], [9, 21], [-17, 8], [16.5, -8], [5, -17]]) { put(M.stahl, new THREE.TorusGeometry(.75, .07, 4, 28), x, .075, z, Math.PI / 2); put(M.leucht(0x040404), new THREE.CircleGeometry(.72, 24), x, .07, z, -Math.PI / 2); for (let i = -3; i <= 3; i++) slab(M.zink, .08, .04, 2 * Math.sqrt(.5 - i * i * .04), x + i * .19, .09, z); }
    const rampe = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.round(L / 1.5); for (let i = 0; i < n; i++) { const f = (i + .5) / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
        slab(M.blech, .62, .16, L / n - .05, x, .12, z, 0, 0, a, 0); for (const k of [-1, 1]) put(M.bunt(0x9a7a10), Bx(.34, .05, L / n - .05), x + Math.cos(a) * k * .45, .11, z - Math.sin(a) * k * .45, 0, a, -k * .26); } };
    rampe(13.6, 2.6, 22.2, 4.2); rampe(-13.6, 2.6, -22.2, 4.2); rampe(-9, -13, 8, -12.6);
    await K.tick();
    const tape = [0xc8c4b0, 0xb89018, 0x2a9a8a, 0xa03060];
    for (let i = 0; i < 34; i++) { const a = rnd(-2.4, 2.4), r = rnd(13.2, 26), x = Math.sin(a) * r, z = Math.cos(a) * r, ry = rnd(0, 3), c = tape[i % 4]; for (let k = 0; k < (i % 3 ? 2 : 1); k++) put(M.bunt(c), Bx(rnd(.6, 1.2), .008, .13), x, .062 + k * .002, z, 0, ry + k * Math.PI / 2, 0); }
    for (let i = 0; i < 46; i++) { const a = rnd(-2.6, 2.6), r = i < 14 ? rnd(12.9, 13.6) : rnd(14, 27), x = Math.sin(a) * r, z = Math.cos(a) * r, lie = rnd() < .6;
      put(M.bunt(i % 5 ? 0xb8bcc0 : 0xa8322a), new THREE.CylinderGeometry(.14, .1, .34, 8, 1, true), x, lie ? .18 : .23, z, lie ? Math.PI / 2 : 0, rnd(0, TAU), 0); }
    const conf = [0xff4d8d, 0x3ee6c1, 0xffd23f, 0x7a5cff, 0xe8e4da];
    for (let i = 0; i < 520; i++) { const a = rnd(-3, 3), r = 12.8 + rnd(0, 1) * rnd(0, 15), x = Math.sin(a) * r, z = Math.cos(a) * r; put(M.bunt(conf[i % 5]), new THREE.PlaneGeometry(.12, .07), x, .066 + rnd(0, .004), z, -Math.PI / 2, 0, rnd(0, 3)); }
  }

  // ================================================================ under the gallery: the old sofa, a crate, a lamp, the coats; the generator
  async function ecke(K) {
    const { put, slab, rod, M, eigen, gruppe, root, bunt } = K;
    // an old chesterfield-ish three-seater, upholstery built by hand: rounded cushions with sit hollows, tufting, creases, piping, steel legs
    const sofa = gruppe(); { const teile = [], lege = (...a) => teile.push(a), x = -24.9, z = -6, P = M.polster, naht = hex => ({ mat: P, hex });
      // top face = +y. o: crown, mulde [x, z, depth], knopf [[x, z]], falten strength
      const kissen = (w, h, d, r, o = {}) => { const g = new THREE.BoxGeometry(w, h, d, 20, 6, 20), p = g.attributes.position, col = new Float32Array(p.count * 3), v = V(), k = V();
        const basis = C(0x3a1c11), abrieb = C(0x6e452a), tief = C(0x1e0d07), c = new THREE.Color(), ph = rnd(0, 9);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); k.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r)); v.sub(k).setLength(r).add(k);
          const top = THREE.MathUtils.clamp(v.y / (h / 2), 0, 1), u = 2 * v.x / w, q = 2 * v.z / d, innen = Math.max(0, 1 - u * u) * Math.max(0, 1 - q * q);
          let dy = (o.crown || 0) * innen, licht = 0, dunkel = 0;
          if (o.mulde) { const [mx, mz, t] = o.mulde, e = Math.hypot(v.x - mx, (v.z - mz) * .85), m = Math.exp(-e * e / .16); dy -= t * m;
            const a = Math.atan2(v.z - mz, v.x - mx), ring = Math.exp(-((e - .5) ** 2) / .05), f = Math.sin(a * 11 + ph + Math.sin(a * 3) * 2); dy += f * ring * .028; licht += m * .8; dunkel += Math.max(0, -f) * ring * .6; }
          for (const [bx, bz] of o.knopf || []) { const e = Math.hypot(v.x - bx, v.z - bz), a = Math.atan2(v.z - bz, v.x - bx), f = Math.abs(Math.sin(a * 3 + bx * 7)) ** .4, zug = Math.exp(-e / .17); dy -= .15 * Math.exp(-e * e / .012) + (1 - f) * zug * .07; dunkel += Math.exp(-e * e / .016) + (1 - f) * zug * .8; }
          if (o.falten) { const f = Math.sin(v.z * 9 + Math.sin(v.x * 4 + ph) * 2.4) * Math.sin(v.x * 3.1 + ph); dy += f * o.falten * (1 - innen * .7); dunkel += Math.max(0, -f) * .25; }
          p.setXYZ(i, v.x, v.y + dy * top, v.z);
          licht += Math.pow(Math.max(Math.abs(u), Math.abs(q)), 8) * .7 + innen * top * .25 + Math.max(0, Math.sin(v.x * 5.3 + ph) * Math.sin(v.z * 4.1 + ph * 2)) * .35;       // worn edges and patches
          c.copy(basis).lerp(abrieb, Math.min(1, licht * (.35 + .65 * top))).lerp(tief, Math.min(1, dunkel * top)); col.set([c.r, c.g, c.b], i * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
      // piping round the top (and bottom) edge
      const keder = (w, h, d, r, m, unten) => { for (const s of unten ? [1, -1] : [1]) { const a = w / 2 - r * .28, b = d / 2 - r * .28, y = s * (h / 2 - r * .28), pts = [], e = r * .7;
          for (const [cx, cz, w0] of [[a - e, b - e, 0], [-a + e, b - e, 1], [-a + e, -b + e, 2], [a - e, -b + e, 3]]) for (let i = 0; i <= 3; i++) { const u = (w0 + i / 3) * Math.PI / 2; pts.push(V(cx + Math.cos(u) * e, y, cz + Math.sin(u) * e)); }
          pts.push(pts[0].clone()); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .05), 90, .022, 4); g.applyMatrix4(m); lege(naht(0x2a1209), g, 0, 0, 0); } };
      const setz = (w, h, d, r, o, px, py, pz, rx = 0, ry = 0, rz = 0, unten) => { const m = new THREE.Matrix4().compose(V(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)), g = kissen(w, h, d, r, o); g.applyMatrix4(m); lege(P, g, 0, 0, 0); keder(w, h, d, r, m, unten);
        for (const [bx, bz] of o.knopf || []) { const b = new THREE.SphereGeometry(.07, 8, 5).scale(1, .5, 1); b.translate(bx, h / 2 + (o.crown || 0) * Math.max(0, 1 - (2 * bx / w) ** 2) * Math.max(0, 1 - (2 * bz / d) ** 2) - .12, bz); b.applyMatrix4(m); lege(naht(0x35180c), b, 0, 0, 0); } };
      setz(2, .55, 5.7, .14, { falten: .006 }, x, .68, z, 0, 0, 0, true);                                                                    // frame
      setz(1.75, .62, 5.7, .26, { crown: .05, falten: .018 }, x - .82, 1.72, z, 0, 0, -Math.PI / 2 + .13);                                   // back shell
      await K.tick();
      for (const [k, t] of [[-1.62, .11], [0, .17], [1.62, .06]]) { await K.tick();
        setz(1.62, .46, 1.6, .17, { crown: .09, mulde: [.12, rnd(-.12, .12), t], falten: .012 }, x + .2, 1.16, z + k, rnd(-.015, .015), rnd(-.02, .02), rnd(-.02, .02), true);
        setz(1.3, .46, 1.58, .2, { crown: .13, falten: .014, knopf: [[.22, -.38], [.22, .38], [-.2, 0], [-.2, -.72], [-.2, .72]] }, x - .42, 1.98, z + k, rnd(-.02, .02), 0, -Math.PI / 2 + .24); }
      await K.tick();
      for (const s of [-1, 1]) { const az = z + s * 2.72;
        setz(2.05, 1.05, .56, .2, { falten: .016 }, x + .02, 1.2, az);
        const rolle = new THREE.CylinderGeometry(.36, .36, 2.05, 20, 14, true).rotateZ(-Math.PI / 2), p = rolle.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
        for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), f = 1 + .025 * Math.sin(px * 13 + Math.atan2(py, pz) * 3) * Math.max(0, Math.sin(px * 2.3 + s)); p.setXYZ(i, px, py * f, pz * f);
          c.setHex(0x4a2414).lerp(C(0x94603a), Math.max(0, py / .36) ** 3 * (.55 + .45 * Math.sin(px * 3.7 + s * 2))); col.set([c.r, c.g, c.b], i * 3); }
        rolle.setAttribute('color', new THREE.BufferAttribute(col, 3)); rolle.computeVertexNormals(); lege(P, rolle, x + .02, 1.72, az + s * .1);
        for (const e of [-1, 1]) { lege(naht(0x3c1d10), new THREE.CircleGeometry(.36, 20), x + .02 + e * 1.025, 1.72, az + s * .1, 0, e * Math.PI / 2, 0); lege(naht(0x2a1209), new THREE.TorusGeometry(.35, .024, 5, 28), x + .02 + e * 1.03, 1.72, az + s * .1, 0, Math.PI / 2, 0); }
        for (let i = 0; i < 14; i++) { const u = i / 14 * TAU; lege(M.messing, new THREE.SphereGeometry(.035, 6, 4), x + 1.075, 1.72 + Math.sin(u) * .28, az + s * .1 + Math.cos(u) * .28); }        // nail heads
      }
      // a throw cushion and a blanket over the arm
      // the pillow: pinched edges, pointed ears, a welt round the seam; it stands on the seat, leaning into the corner
      const W = .95, kp = (u, v, side) => V(u * W / 2 * (1 - .09 * (1 - v * v)), side * .19 * Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), .55) * (1 - .25 * Math.exp(-(u * u + v * v) / .12)) + .008 * Math.sin(u * 9 + v * 4) * (1 - u * u) * (1 - v * v) * side, v * W / 2 * (1 - .09 * (1 - u * u)));
      const km = new THREE.Matrix4().compose(V(x + .2, 1.825, z - 1.98), new THREE.Quaternion().setFromEuler(new THREE.Euler(.06, .22, -1.22)), V(1, 1, 1));
      for (const side of [1, -1]) { const g = new THREE.PlaneGeometry(2, 2, 18, 18), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
        for (let i = 0; i < p.count; i++) { const u = p.getX(i) * side, v = p.getY(i), q = kp(u, v, side); p.setXYZ(i, q.x, q.y, q.z);
          const streif = Math.abs(((u + 2) * 3.5) % 1 - .5) < .16; c.setHex(streif ? 0x8a5a2a : 0x4a1424).multiplyScalar(.8 + .3 * (1 - u * u) * (1 - v * v)); col.set([c.r, c.g, c.b], i * 3); }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.applyMatrix4(km); lege(P, g, 0, 0, 0); }
      { const pts = []; for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < 10; i++) pts.push(kp(a + (c - a) * i / 10, b + (d - b) * i / 10, 0));
        const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .2), 96, .017, 5); g.applyMatrix4(km); lege(naht(0x8a5a2a), g, 0, 0, 0); }
      const decke = new THREE.PlaneGeometry(1.5, 1.9, 24, 30), dp = decke.attributes.position; for (let i = 0; i < dp.count; i++) { const u = dp.getX(i), t = dp.getY(i), a = t / .4, f = Math.sin(u * 11) * .03 + Math.sin(u * 23 + t * 5) * .012;
        if (Math.abs(t) < .4 * 1.57) dp.setXYZ(i, u, Math.cos(a) * (.4 + f), Math.sin(a) * (.4 + f)); else { const s = Math.sign(t), rest = Math.abs(t) - .4 * 1.57; dp.setXYZ(i, u, -rest, s * (.4 + f + rest * .06)); } }
      decke.scale(-1, 1, 1); decke.computeVertexNormals(); lege(naht(0x1f4a48), decke, x + .05, 1.73, z + 2.82, 0, .06, 0);
          await K.tick();
      eigen(sofa, () => { for (const a of teile) put(...a);
  for (const a of [-.82, .82]) for (const b of [-2.65, 2.65]) { rod(M.zink, V(x + a * 1.12, .02, z + b * 1.03), V(x + a, .46, z + b), .06, 8); put(M.stahl, Cy(.11, .11, .1, 10), x + a, .45, z + b); put(M.zink, Cy(.085, .085, .03, 10), x + a * 1.12, .065, z + b * 1.03); }
      });
    }
    // behind it a rough wall, so the posters and the lamp have something to lean on
    K.stein(.4, 4.4, 9.8, -26.55, 2.2, -8.1, 5); K.stein(.4, 3.9, 4.8, -26.55, 1.95, -.8, 3);
    // a crate as a table, with bottles and a candle
    for (let i = 0; i < 4; i++) { for (const [w, d, x, z] of [[1.3, .08, -22.5, -7], [1.3, .08, -22.5, -5.2], [.08, 1.8, -23.11, -6.1], [.08, 1.8, -21.89, -6.1]]) put(M.bunt(i % 2 ? 0x46301a : 0x3a2614), Bx(w, .24, d), x, .2 + i * .33, z); }
    put(M.bunt(0x33200f), Bx(1.5, .1, 2), -22.5, 1.36, -6.1);
    for (const a of [-.6, .6]) for (const b of [-.88, .88]) put(M.bunt(0x2a1a0c), Bx(.12, 1.26, .12), -22.5 + a, .69, -6.1 + b);       
    for (const [dx, dz] of [[.2, -.4], [-.25, .3], [.3, .55]]) stell(K, -22.5 + dx, 1.41, -6.1 + dz, .85);
    glas(K, -22.2, 1.41, -6.3, 0); glas(K, -22.7, 1.41, -6.55, 2);
    put(M.bunt(0xd8cfb0), Cy(.09, .09, .22, 8), -22.6, 1.52, -5.9); put(M.leucht(0xffb050), new THREE.SphereGeometry(.05, 6, 5).scale(1, 2, 1), -22.6, 1.74, -5.9);
    // floor lamp and coat stand
    put(M.stahl, Cy(.55, .65, .12, 16), -24.9, .1, -1.8); rod(M.messing, V(-24.9, .1, -1.8), V(-24.9, 4.3, -1.8), .06, 8); put(M.leucht(0xc88a4a), new THREE.CylinderGeometry(.5, .85, .95, 20, 1, true), -24.9, 4.6, -1.8); put(M.leucht(0xffd8a0), new THREE.CircleGeometry(.5, 16), -24.9, 4.3, -1.8, Math.PI / 2);
    put(M.decal2, new THREE.CircleGeometry(2.4, 24), -24.4, .075, -2.2, -Math.PI / 2);
    put(M.stahl, Cy(.5, .6, .1, 12), -25, .08, -13.2); rod(M.stahl, V(-25, .1, -13.2), V(-25, 4.6, -13.2), .08, 8);
    for (let a = 0; a < 6; a++) { const u = a / 6 * TAU; rod(M.messing, V(-25, 4.4, -13.2), V(-25 + Math.cos(u) * .6, 4.7, -13.2 + Math.sin(u) * .6), .04, 5); }
    [[0x2a3a5a, .2], [0x5a2a1e, 2.3], [0x1c1c20, 4.2]].forEach(([c, u]) => { const x = -25 + Math.cos(u) * .55, z = -13.2 + Math.sin(u) * .55; put(M.bunt(c), new THREE.CylinderGeometry(.22, .5, 1.9, 9).scale(1, 1, .55), x, 3.55, z, 0, -u + 1.57, 0); put(M.bunt(c), new THREE.SphereGeometry(.26, 8, 6), x, 4.45, z);
      for (const k of [-1, 1]) put(M.bunt(c), Cy(.11, .09, 1.5, 6), x - Math.sin(u) * k * .42, 3.6, z + Math.cos(u) * k * .42, 0, 0, k * .08); });
    // a generator behind the wall's left end
    const gen = gruppe(); eigen(gen, () => { const x = -16.5, z = -21; slab(M.bunt(0x6e5210), 3.4, 1.8, 1.8, x, 1.25, z); slab(M.schwarz, 3.6, .3, 2, x, .2, z); for (let i = 0; i < 9; i++) slab(M.schwarz, .12, 1.2, .06, x - 1.3 + i * .18, 1.3, z + .92);
      slab(M.zink, .9, .9, .08, x + 1, 1.45, z + .92); put(M.leucht(0x40c070), new THREE.CircleGeometry(.07, 10), x + .75, 1.7, z + .97); rod(M.stahl, V(x - 1.2, 2.1, z), V(x - 1.2, 3.4, z), .14, 10); for (const k of [-1.8, 1.8]) { rod(M.zink, V(x + k, .2, z + 1.05), V(x + k, 2.4, z + 1.05), .06, 6); } rod(M.zink, V(x - 1.8, 2.4, z + 1.05), V(x + 1.8, 2.4, z + 1.05), .06, 6); });
    T.modell(root, 'generator', [{ x: -16.5, y: 0, z: -21, h: 3 }], 40000, gen);
  }

  // ================================================================ the city far off: silhouettes with warm windows, two cranes
  function stadt(root) {
    const g = new THREE.Group(); root.add(g);
    const uL = { value: 0 }, uT = { value: 0 };
    const mat = new THREE.ShaderMaterial({ uniforms: { uL }, fog: false,
      vertexShader: `varying vec3 vP, vS; varying float vId; varying vec3 vN; void main(){ vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vP = position*vS; vN = normal; vId = instanceMatrix[3].x*7.31 + instanceMatrix[3].z*3.17;
          gl_Position = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position, 1.); }`,
      fragmentShader: `uniform float uL; varying vec3 vP, vS, vN; varying float vId;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
        void main(){
          vec3 c = mix(vec3(.022, .013, .022), vec3(.006, .007, .014), clamp((vP.y + vS.y*.5)/60., 0., 1.));
          if (abs(vN.y) < .5) { vec2 q = vec2((abs(vN.x) > .5 ? vP.z : vP.x)/2.6, vP.y/3.4), z = floor(q), f = fract(q);
            float an = step(.86, h(z + vId + floor(z.y*.13)*3.)) * step(.35, h(vec2(z.y, vId))), win = step(.22, f.x)*step(f.x, .74)*step(.3, f.y)*step(f.y, .72);
            float weit = clamp(1.5 - fwidth(q.x)*1.6, 0., 1.);                        // smaller than a pixel: the mean, not a sparkle
            c += mix(vec3(.05, .025, .01)*step(.35, h(vec2(z.y, vId))), vec3(.62, .34, .13)*an*win*(.45 + .55*h(z + 5.)), weit) * uL; }
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const n = 190, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), base = -46;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.03, .03), r = rnd(430, 540), cluster = .5 + .5 * Math.sin(a * 5 + 1) * Math.sin(a * 2.3), h = rnd(28, 50) + cluster * rnd(8, 48) * (rnd() < .75 ? 1 : 1.5), w = rnd(9, 24);
      M4.compose(V(Math.sin(a) * r, base + h / 2, Math.cos(a) * r), Q.setFromEuler(E.set(0, a + rnd(-.4, .4), 0)), V(w, h, rnd(9, 20))); im.setMatrixAt(i, M4); }
    im.frustumCulled = false; im.userData.weit = true; g.add(im);
    const stahl = new THREE.MeshBasicMaterial({ color: 0x0b080e, fog: false }), lampen = [], parts = [];
    const kasten = (w, h, d, x, y, z, ry) => parts.push(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z));
    for (const [a, hoch, dreh] of [[2.72, 96, .5], [-2.45, 82, -.9]]) { const x = Math.sin(a) * 400, z = Math.cos(a) * 400, top = base + hoch, ry = a + 1.57 + dreh, dx = Math.cos(ry), dz = -Math.sin(ry);
      kasten(2.4, hoch, 2.4, x, base + hoch / 2, z, 0); kasten(62, 1.6, 1.6, x + dx * 19, top, z + dz * 19, ry); kasten(18, 1.6, 1.6, x - dx * 10, top, z - dz * 10, ry); kasten(6, 4, 3, x - dx * 17, top - 2, z - dz * 17, ry); kasten(1.4, 12, 1.4, x, top + 6, z, 0);
      kasten(.5, 22, .5, x + dx * 40, top - 11, z + dz * 40, 0);
      const l = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false })); l.position.set(x, top + 13, z); g.add(l); lampen.push(l); }
    const merged = new THREE.BufferGeometry(), pos = []; for (const p of parts) pos.push(...p.toNonIndexed().attributes.position.array); merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const kran = new THREE.Mesh(merged, stahl); kran.frustumCulled = false; g.add(kran);
    return (t, k) => { g.visible = k > .02; g.position.y = (1 - k) * -60; uL.value = k; lampen.forEach((l, i) => l.material.color.setRGB(1, .03, .02).multiplyScalar((.55 + .45 * Math.sin(t * .7 + i * 2.4)) * 1.6 * k)); };
  }

  Object.assign(T, { empore, fertig, bar, muralTex, plakatTex, waende, boden, ecke, stadt });
}
