// Cypher Vision · 16g-dachgarten (classic script). Island set "dachgarten": a garden party in the sky.
// stufe 1: lawn, trees, pots, water tower, masts with string lights, laundry, a few balloons and kites
// stufe 2: small neighbour islands with a tiny city (windows = a slow spectrum analyser), rope bridges, a cable car once per phrase
// stufe 3: more balloons, lanterns drifting far out, and a giant gardener robot looks over the edge
// Calm on purpose: only the hanging paper lanterns carry the beat, the rest sways with the wind and breathes over bars.
// Free: x -7..7 in front of the booth, and the view onto the LED wall. ?stufe=1..3 forces a step (tests).
{
  const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
  const FORCE = +new URLSearchParams(location.search).get('stufe') || 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), SC = new THREE.Vector3(), COL = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
  const put = (im, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) =>
    im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.set(sx, sy, sz)));
  const pop = (k, at, dur = .3) => { const x = clamp((k - at) / dur, 0, 1); return x <= 0 ? 0 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; };   // grows past, settles

  const W = { uWindT: { value: 0 }, uWind: { value: .4 }, uGlow: { value: 0 }, uBuild: { value: 0 } };
  const NB = 32, eq = new Uint8Array(NB), eqS = new Float32Array(NB), eqTex = new THREE.DataTexture(eq, NB, 1, THREE.RedFormat);
  eqTex.needsUpdate = true;

  const tex = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
  };
  // one leaf with a pointed tip, a midrib and side veins
  const leaf = (g, x, y, a, len, hue, light) => {
    g.save(); g.translate(x, y); g.rotate(a);
    const gr = g.createLinearGradient(0, -len * .3, 0, len * .3); gr.addColorStop(0, `hsl(${hue},55%,${light + 9}%)`); gr.addColorStop(1, `hsl(${hue + 8},60%,${light - 7}%)`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * .25, -len * .38, len * .72, -len * .3, len, 0); g.bezierCurveTo(len * .72, len * .3, len * .25, len * .38, 0, 0); g.fill();
    g.strokeStyle = `hsla(${hue - 10},60%,${light + 24}%,.75)`; g.lineWidth = len * .025; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * .92, 0);
    for (let k = 1; k < 4; k++) for (const s of [-1, 1]) { g.moveTo(len * k * .2, 0); g.lineTo(len * (k * .2 + .17), s * len * .17); }
    g.stroke(); g.restore();
  };
  const twig = (hue, light, blossom) => tex(256, 256, g => {
    g.strokeStyle = '#4a2f1c'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 250); g.quadraticCurveTo(110, 150, 134, 60); g.stroke();
    for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), r = rnd(0, 62); leaf(g, 128 + Math.cos(a) * r, 126 + Math.sin(a) * r, a + rnd(-.7, .7), rnd(44, 62), hue + rnd(-10, 10), light + rnd(-8, 8)); }
    if (blossom) for (let i = 0; i < 12; i++) { const x = rnd(50, 206), y = rnd(50, 200);
      for (let k = 0; k < 5; k++) { g.fillStyle = `hsl(${blossom + rnd(-6, 6)},85%,${rnd(74, 86)}%)`; g.beginPath(); g.ellipse(x + Math.cos(k * 1.257) * 8, y + Math.sin(k * 1.257) * 8, 8, 5.5, k * 1.257, 0, TAU); g.fill(); }
      g.fillStyle = '#f6c640'; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill(); }
  });
  const grain = (hue, planks) => (g, w, h) => {
    for (let i = 0; i < planks; i++) {
      const y = i * h / planks, ph = h / planks, l = rnd(30, 42);
      g.fillStyle = `hsl(${hue + rnd(-4, 4)},45%,${l}%)`; g.fillRect(0, y, w, ph);
      for (let k = 0; k < 14; k++) { const yy = y + rnd(3, ph - 3), a = rnd(1, 6); g.strokeStyle = `hsla(${hue - 6},50%,${l - rnd(8, 16)}%,${rnd(.3, .7)})`; g.lineWidth = rnd(.7, 2.2);
        g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * .3, yy + a, w * .65, yy - a, w, yy); g.stroke(); }
      const kx = rnd(20, w - 20), ky = y + ph / 2;
      for (let r = 9; r > 1; r -= 2.5) { g.strokeStyle = `hsla(${hue - 8},55%,18%,.55)`; g.beginPath(); g.ellipse(kx, ky, r * 1.8, r * .7, 0, 0, TAU); g.stroke(); }
      g.fillStyle = 'rgba(20,8,0,.55)'; g.fillRect(0, y, w, 2.5); g.fillRect(rnd(0, w), y, 3, ph);
    }
  };
  const lawn = (g, w, h) => { g.fillStyle = '#3f6a2e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) { const x = rnd(0, w), y = rnd(0, h); g.strokeStyle = `hsl(${rnd(80, 120)},${rnd(35, 55)}%,${rnd(20, 42)}%)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-4, 4), y - rnd(4, 11)); g.stroke(); }
    for (let i = 0; i < 90; i++) { g.fillStyle = ['#f4f0e0', '#f3d35a', '#e9a0b8'][i % 3]; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(1.2, 2.4), 0, TAU); g.fill(); } };
  // laundry: cut out on transparent ground, with seams and stripes
  const cloth = (kind, hue, sat, light) => tex(256, 256, g => {
    g.fillStyle = `hsl(${hue},${sat}%,${light}%)`; g.beginPath();
    const pts = kind === 'shirt' ? [[78, 0], [104, 0], [128, 22], [152, 0], [178, 0], [256, 46], [228, 100], [196, 84], [200, 250], [56, 250], [60, 84], [28, 100], [0, 46]]
      : kind === 'sock' ? [[84, 0], [160, 0], [158, 150], [228, 196], [200, 250], [86, 196]] : [[8, 0], [248, 0], [252, 248], [4, 248]];
    pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.clip();
    if (kind !== 'shirt') { g.fillStyle = `hsla(${hue + 30},70%,${light > 60 ? 45 : 82}%,.85)`; for (const y of [30, 52, 196, 218]) g.fillRect(0, y, 256, y % 52 ? 9 : 14); }
    else { g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 3; g.strokeRect(146, 80, 38, 40); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.07)'; g.fillRect(rnd(0, 256), rnd(0, 256), 3, 1); }
    g.setLineDash([7, 5]); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 236); g.lineTo(256, 236); g.stroke();
  });

  // the still pieces of one node that look alike become one mesh: a tenth of the draw calls, and every node keeps its own motion
  const merge = root => {
    const nodes = []; root.traverse(o => { if (o.children.length > 1) nodes.push(o); });
    for (const node of nodes) {
      const by = new Map();
      for (const m of node.children) {
        const a = m.material;
        if (!m.isMesh || m.isInstancedMesh || m.children.length || m.userData.live || Object.prototype.hasOwnProperty.call(a, 'onBeforeCompile')) continue;
        const key = [a.type, a.color.getHex(), a.emissive?.getHex(), a.emissiveIntensity, a.roughness, a.metalness, a.map?.uuid, a.flatShading, a.side, a.transparent, a.opacity, a.alphaTest].join();
        by.get(key)?.push(m) || by.set(key, [m]);
      }
      for (const list of by.values()) {
        if (list.length < 2) continue;
        const parts = list.map(m => { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return g.applyMatrix4(m.matrix); });
        const all = new THREE.BufferGeometry();
        for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
          const arr = new Float32Array(parts.reduce((n, g) => n + g.attributes.position.count * size, 0)); let at = 0;
          for (const g of parts) { if (g.attributes[name]) arr.set(g.attributes[name].array, at); at += g.attributes.position.count * size; }
          all.setAttribute(name, new THREE.BufferAttribute(arr, size));
        }
        for (const g of parts) g.dispose();
        for (const m of list) node.remove(m);
        node.add(new THREE.Mesh(all, list[0].material));
      }
    }
  };

  let halo, G, items = [], trees = [], hanging = [], butterflies = [], cat, strands, bulbs, leaves, flowers, lanterns, isles = [], bridges = [], car, cable, robot, waveArm, robotHead;
  const PER = 16, STRANDS = [], NLOW = 12, NLAN = 46, pets = [];
  let g2 = 0, g3 = 0, windT = 0, dropEnv = 0, painted = -1, built = false;
  // targets of the music graph (16g-graph); all zero = the garden as before
  const LAMP = new Float64Array(8), BEET = new Float64Array(6), GV = { kette: 0, funken: 0, ruhig: 0 }, BETTEN = [];
  let funken = null;
  window.GRAPH?.ziel('dachgarten.lanterns', { art: 'licht', stellen: 8, name: 'Lanterns', setze: (v, i) => { LAMP[i] = v; } });
  window.GRAPH?.ziel('dachgarten.blossoms', { art: 'licht', stellen: 6, name: 'Blossoms', setze: (v, i) => { BEET[i] = v; } });
  window.GRAPH?.ziel('dachgarten.strings', { art: 'licht', name: 'String lights', setze: v => { GV.kette = v; } });
  window.GRAPH?.ziel('dachgarten.fireflies', { art: 'licht', name: 'Fireflies', setze: v => { GV.funken = v; } });
  window.GRAPH?.ziel('dachgarten.calm', { art: 'bewegung', name: 'Calm', setze: v => { GV.ruhig = v; } });

  const bau = group => {
    G = group;
    // own light in the colours, so everything reads at night too
    const std = (color, glow = .14, o = {}) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: .75, ...o });
    const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
    const BOX = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(1, 14, 10), CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
    const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = G) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    const box = (mat, x, y, z, w, h, d, parent) => { const m = mesh(BOX, mat, x, y, z, parent); m.scale.set(w, h, d); return m; };
    const cyl = (mat, x, y, z, r, h, parent) => { const m = mesh(CYL, mat, x, y, z, parent); m.scale.set(r, h, r); return m; };
    const inst = (geo, mat, n, parent = G) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; parent.add(im); return im; };
    const lines = (n, color, parent = G) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
      const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color })); l.frustumCulled = false; parent.add(l); return l; };
    const part = (x, y, z, at) => { const g = new THREE.Group(); g.position.set(x, y, z); G.add(g); items.push({ g, at }); return g; };
    const wood = new THREE.MeshStandardMaterial({ map: tex(512, 512, grain(28, 8)), roughness: .75, emissive: 0x180c05 }), dark = std(0x5a3a26), iron = std(0x4a4650, .1), stone = std(0xc4ad94, .08);
    const sway = (mat, code) => { mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uWindT: W.uWindT, uWind: W.uWind });
      sh.vertexShader = 'uniform float uWindT, uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code); }; mat.customProgramCacheKey = () => code; return mat; };

    const ropeMat = new THREE.MeshStandardMaterial({ map: tex(64, 64, g => { g.fillStyle = '#c9a26a'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#7a5a30'; g.lineWidth = 7; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 40, 64); g.stroke(); } }, 30, 1), roughness: 1, emissive: 0x140c04 });
    // ---- soft contact shadows
    const shTex = tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(.55, 'rgba(0,0,0,.4)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const shMat = new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: .75 }), shGeo = new THREE.PlaneGeometry(1, 1);
    const shadow = (x, z, w, d = 1, y = .1, parent = G) => { const m = mesh(shGeo, shMat, x, y, z, parent); m.rotation.x = -PI / 2; m.scale.set(w, w * (d > .2 ? d * 1.6 : 1), 1); return m; };

    let deckMat, crate, stavesMat, clayMat, rock, lawnRing, cushion, pebbleMat;

    // ---- the island turns into a garden: lawn ring, a plank path to the front, wooden decks at the sides
    {
      const floor = part(0, 0, 0, 0);
      const lawnMat = new THREE.MeshStandardMaterial({ map: tex(512, 512, lawn, 9, 9), roughness: 1, emissive: 0x0a1606 });
      lawnRing = lawnMat;
      const ring = mesh(new THREE.RingGeometry(11.5, 29.6, 96, 2), lawnMat, 0, .06, 0, floor); ring.rotation.x = -PI / 2;
      deckMat = new THREE.MeshStandardMaterial({ map: tex(512, 512, grain(26, 12), 1, 1), roughness: .75, emissive: 0x180c05 });
      box(deckMat, 0, .1, 20.2, 10, .12, 18.6, floor);
      for (const s of [-1, 1]) box(deckMat, s * 17.5, .1, 7, 9, .14, 10, floor).rotation.y = s * .45;
      // moss cushions and pebbles along the rim
      const moss = inst(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ map: tex(128, 128, lawn, 2, 2), roughness: 1, emissive: 0x081204 }), 90, floor);
      const pebble = inst(new THREE.IcosahedronGeometry(1, 0), std(0xb9ab98, .08, { flatShading: true }), 70, floor);
      cushion = moss.material; pebbleMat = pebble.material;
      for (let i = 0; i < 90; i++) { let a; do a = rnd(0, TAU); while (Math.abs(Math.sin(a) * 29) < 7 && Math.cos(a) > 0);
        const r = rnd(26, 29.6), s = rnd(.4, 1.5); put(moss, i, Math.sin(a) * r, .05, Math.cos(a) * r, s, s * .42, s * rnd(.7, 1.2), rnd(0, 3)); }
      for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1, s = rnd(.18, .5); put(pebble, i, side * rnd(5.2, 6.1), .12, rnd(10.5, 29), s, s * .5, s, rnd(0, 3)); }
    }

    // ---- big trees: thousands of real leaves on crossed cards, lit a little from behind
    const bark = tex(128, 256, (g, w, h) => { g.fillStyle = '#5c3b26'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = `hsla(${rnd(18, 30)},40%,${rnd(10, 40)}%,.8)`; g.lineWidth = rnd(1, 4); const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd(-6, 6), y + 20, x + rnd(-4, 4), y + rnd(20, 55)); g.stroke(); } }, 2, 2);
    const barkMat = new THREE.MeshStandardMaterial({ map: bark, roughness: .95, emissive: 0x1a0e08 });
    const card = new THREE.PlaneGeometry(1, 1), card2 = card.clone(); card2.rotateY(PI / 2);
    const cardGeo = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'uv']) { const a = card.attributes[n], b = card2.attributes[n], arr = new Float32Array(a.array.length + b.array.length); arr.set(a.array); arr.set(b.array, a.array.length); cardGeo.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize)); }
    cardGeo.setIndex([...card.index.array, ...[...card2.index.array].map(i => i + 4)]);
    const leafCard = map => sway(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0x565a40, alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }),
      'transformed.x += sin(uWindT * 1.7 + instanceMatrix[3].x * .9 + instanceMatrix[3].y) * uWind * .09 * (uv.y + .2); transformed.z += cos(uWindT * 1.3 + instanceMatrix[3].y) * uWind * .06 * uv.y;');
    const cards = [leafCard(twig(100, 36)), leafCard(twig(78, 40)), leafCard(twig(122, 30)), leafCard(twig(105, 34, 340))];
    [[-22, -13], [22, -14], [-25, 10], [25, 11]].forEach(([x, z]) => shadow(x, z, 5, .5, .12));

    // ---- beds with leaves and flowers round the back and the sides
    const beds = [[-19, -20, 8, 3, .6], [19, -20, 8, 3, -.6], [-27, -2, 3, 9, 0], [27, -2, 3, 9, 0], [-19, 20, 8, 3, -.7], [19, 20, 8, 3, .7]];
    const leafMat = sway(std(0xffffff, 0, { emissive: 0x0c2008, emissiveIntensity: 1 }), 'transformed.x += sin(uWindT * 2. + instanceMatrix[3].x + instanceMatrix[3].z) * uWind * .6 * (position.y + .7);');
    const blade = new THREE.SphereGeometry(.5, 6, 5); blade.scale(.55, 1.5, .2);
    beds.forEach(([x, z, w, d, ry], b) => {
      const g = part(x, 0, z, .12 + b * .04); g.rotation.y = ry;
      box(wood, 0, .8, 0, w, 1.6, d, g);
      const lv = inst(blade, leafMat, 60, g), fl = inst(BALL, basic(0xffffff), 12, g);
      for (let i = 0; i < 60; i++) { const h = rnd(.8, 2.4); put(lv, i, rnd(-.45, .45) * w, 1.6 + h * .6, rnd(-.45, .45) * d, h * .8, h, h * .8, rnd(0, PI), rnd(-.4, .4), rnd(-.4, .4));
        lv.setColorAt(i, COL.setHSL(rnd(.23, .38), rnd(.45, .65), rnd(.25, .42))); }
      const bl = []; BETTEN.push({ fl, bl, v: 0 });
      for (let i = 0; i < 12; i++) { const p = [rnd(-.45, .45) * w, rnd(2.4, 3.8), rnd(-.45, .45) * d, rnd(.18, .32)]; put(fl, i, ...p);
        fl.setColorAt(i, COL.setHSL([.02, .09, .92, .13][i % 4], .85, .55)); bl.push([...p, COL.clone()]); }
    });

    // ---- terracotta pots with herbs, succulents and flowers along the path and the decks
    {
      const profile = [[0, 0], [.55, 0], [.62, .1], [.82, 1.25], [.98, 1.28], [.98, 1.52], [.84, 1.54], [.78, 1.4], [0, 1.38]].map(([x, y]) => new THREE.Vector2(x, y));
      const clay = tex(128, 128, (g, w, h) => { g.fillStyle = '#c4683f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `hsla(${rnd(12, 30)},${rnd(30, 60)}%,${rnd(30, 70)}%,.35)`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 4)); } }, 3, 1);
      const spots = [[-7.6, 12, 1.2], [7.6, 13.5, 1], [-8.4, 14.5, .7], [-7.4, 19, .9], [7.4, 19.5, 1.3], [8.6, 18, .7], [-13, 13.5, 1.1], [13, 14, .9], [-15, -12, 1.3], [15.5, -11, 1], [-19, 14, .8], [23, 1, 1.1], [-23, 2, .9], [7.8, 25, .8], [-7.8, 25.5, 1]];
      const pots = part(0, 0, 0, .14), im = inst(new THREE.LatheGeometry(profile, 20), clayMat = new THREE.MeshStandardMaterial({ map: clay, roughness: .85, emissive: 0x200c06 }), spots.length, pots);
      const herb = inst(card, sway(new THREE.MeshStandardMaterial({ map: twig(95, 40), alphaTest: .45, side: THREE.DoubleSide, emissive: 0x141a0a }), 'transformed.x += sin(uWindT * 2. + instanceMatrix[3].x * 3.) * uWind * .1 * (uv.y);'), spots.length * 6, pots);
      const bloom = inst(new THREE.ConeGeometry(.16, .32, 6, 1, true), basic(0xffffff, { side: THREE.DoubleSide }), spots.length * 5, pots);
      spots.forEach(([x, z, s], i) => {
        put(im, i, x, .1, z, s, s, s, rnd(0, 6)); shadow(x, z, s * 3.6, 0, .19, pots);
        for (let k = 0; k < 6; k++) put(herb, i * 6 + k, x + rnd(-.25, .25) * s, .1 + s * 2.1 + rnd(-.2, .2), z + rnd(-.25, .25) * s, s * 1.7, s * 1.7, 1, k * PI / 6 + rnd(0, 1), 0, rnd(-.3, .3));
        for (let k = 0; k < 5; k++) { put(bloom, i * 5 + k, x + rnd(-.6, .6) * s, .1 + s * rnd(2.2, 2.9), z + rnd(-.6, .6) * s, s, s, s, 0, PI + rnd(-.4, .4), rnd(-.4, .4));
          bloom.setColorAt(i * 5 + k, COL.setHSL([.02, .12, .93, .75][i % 4], .8, .55)); }
      });
    }

    // ---- small finds for people who look for minutes
    {
      const f = part(0, 0, 0, .42);
      const porcelain = std(0xf1ead8, .12, { roughness: .25 }), red = std(0xc8453a), yellow = std(0xf0bc3c);
      // tea on a crate, on the left deck
      crate = new THREE.MeshStandardMaterial({ map: tex(256, 256, grain(30, 5)), roughness: .8, emissive: 0x160b04 });
      box(crate, -16, 1.1, 8, 3.4, 1.9, 2.6, f); shadow(-16, 8, 5.4, 0, .2, f);
      mesh(BALL, porcelain, -16.4, 2.75, 8, f).scale.set(.75, .62, .75); mesh(BALL, red, -16.4, 3.42, 8, f).scale.setScalar(.14);
      const spout = mesh(new THREE.CylinderGeometry(.08, .16, .9, 8), porcelain, -15.6, 2.95, 8, f); spout.rotation.z = -.85;
      mesh(new THREE.TorusGeometry(.38, .09, 8, 18), porcelain, -17.15, 2.8, 8, f);
      for (const [x, z] of [[-15.3, 8.9], [-15, 7.3]]) { cyl(porcelain, x, 2.3, z, .26, .45, f); mesh(new THREE.TorusGeometry(.17, .05, 6, 12), porcelain, x + .3, 2.3, z, f); cyl(std(0x8a4a20), x, 2.54, z, .22, .02, f); }
      // a stack of books and a little radio
      [0x3d6e8a, 0xc8553f, 0xd9b44a, 0x5a7a48].forEach((c, i) => { box(std(c), -17.2 + rnd(-.1, .1), .35 + i * .3, 10.4, 1.7, .28, 1.2, f).rotation.y = rnd(-.3, .3); });
      box(std(0x6fae9c), 16.5, .95, 10, 2.2, 1.5, .9, f); cyl(iron, 16, .95, 10.47, .48, .08, f).rotation.x = PI / 2; cyl(yellow, 17.1, 1.2, 10.47, .2, .14, f).rotation.x = PI / 2;
      box(iron, 16.9, 2.4, 10, .05, 1.6, .05, f).rotation.z = -.35; shadow(16.5, 10, 3.6, 0, .2, f);
      // toadstools at the roots
      for (const [x, z, n] of [[-20.6, -10.8, 4], [23.2, -12, 3], [-23.6, 12.2, 3]]) for (let i = 0; i < n; i++) {
        const px = x + rnd(-1, 1), pz = z + rnd(-1, 1), h = rnd(.45, 1);
        cyl(porcelain, px, h / 2, pz, .13, h, f); mesh(new THREE.SphereGeometry(h * .5, 14, 8, 0, TAU, 0, PI / 2), red, px, h * .9, pz, f);
        for (let k = 0; k < 5; k++) mesh(BALL, porcelain, px + Math.cos(k * 1.26) * h * .3, h * .9 + h * .39, pz + Math.sin(k * 1.26) * h * .3, f).scale.setScalar(.055);
      }
      // a bird house on the left tree, its bird looks out now and then
      box(crate, -21.3, 7.2, -11.9, 1.3, 1.6, 1.2, f); const rf = mesh(new THREE.ConeGeometry(1.2, .8, 4), red, -21.3, 8.4, -11.9, f); rf.rotation.y = PI / 4;
      mesh(BALL, basic(0x140a04), -21.3, 7.3, -11.3, f).scale.set(.32, .32, .05);
      const bird = new THREE.Group(); bird.position.set(-21.3, 7.25, -11.4); f.add(bird);
      mesh(BALL, std(0x3a8ac8), 0, 0, 0, bird).scale.setScalar(.27); mesh(new THREE.ConeGeometry(.07, .22, 6), yellow, 0, 0, .34, bird).rotation.x = PI / 2;
      for (const s of [-1, 1]) mesh(BALL, iron, s * .11, .07, .23, bird).scale.setScalar(.045);
      // a snail on its way along the path, and a watering can
      cat = { bird };
      const snail = new THREE.Group(); f.add(snail); mesh(new THREE.CapsuleGeometry(.14, .6, 4, 8), std(0xd9b890), 0, .3, 0, snail).rotation.z = PI / 2;
      mesh(new THREE.TorusGeometry(.24, .17, 8, 18), std(0xa8643a), -.1, .62, 0, snail);
      for (const s of [-1, 1]) { box(std(0xd9b890), .45, .58, s * .08, .04, .34, .04, snail).rotation.z = -.3; }
      cat.snail = snail;
      const can = new THREE.Group(); can.position.set(13.6, 0, 17); can.rotation.y = 2.4; f.add(can);
      cyl(std(0x4f9ab0, .2, { metalness: .5, roughness: .35 }), 0, .9, 0, .75, 1.5, can); const sp = cyl(iron, 1.15, 1.25, 0, .1, 1.6, can); sp.rotation.z = -.9;
      mesh(new THREE.TorusGeometry(.6, .09, 8, 20, PI), iron, 0, 1.65, 0, can); shadow(13.6, 17, 3, 0, .2, f);
    }

    // ---- a few butterflies over the beds
    {
      const wing = tex(128, 128, g => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(74, 42, 52, 34, -.35, 0, TAU); g.ellipse(52, 90, 34, 28, .4, 0, TAU); g.fill();
        g.fillStyle = '#333'; g.beginPath(); g.arc(94, 34, 11, 0, TAU); g.arc(58, 94, 8, 0, TAU); g.fill(); });
      const wg = new THREE.PlaneGeometry(.8, .9); wg.translate(.4, 0, 0); wg.rotateX(-PI / 2);
      [[-18, -17, 0xffa040], [19, -17, 0x70c8ff], [-10, 17, 0xffe060], [21, 17, 0xff80b0]].forEach(([x, z, c], i) => {
        const g = part(0, 0, 0, .6), b = new THREE.Group(); g.add(b);
        const m = new THREE.MeshStandardMaterial({ map: wing, color: c, emissive: c, emissiveIntensity: .25, alphaTest: .5, side: THREE.DoubleSide });
        const a = mesh(wg, m, 0, 0, 0, b), a2 = mesh(wg, m, 0, 0, 0, b); a2.scale.x = -1; a.userData.live = a2.userData.live = true;
        butterflies.push({ b, a, a2, x, z, ph: i * 2.1 });
      });
    }

    // ---- the water tower, high above the left side
    {
      const t = part(-21, 0, -5, .2);
      for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) box(iron, x, 7.5, z, .5, 15, .5, t);
      for (const s of [-1, 1]) { box(iron, 0, 7.5, s * 3, .2, 16, .2, t).rotation.z = .38 * s; box(iron, s * 3, 7.5, 0, .2, 16, .2, t).rotation.x = .38 * s; }
      box(dark, 0, 15, 0, 8, .6, 8, t);
      const staves = tex(512, 256, (g, w, h) => { g.save(); g.translate(w, 0); g.rotate(PI / 2); grain(24, 26)(g, h, w); g.restore(); });
      mesh(new THREE.CylinderGeometry(3.9, 4.2, 7, 28), stavesMat = new THREE.MeshStandardMaterial({ map: staves, roughness: .8, emissive: 0x241006 }), 0, 18.8, 0, t);
      shadow(-21, -5, 13, 0, .11);
      for (const y of [16.4, 21.2]) mesh(new THREE.TorusGeometry(4.15, .14, 6, 36), iron, 0, y, 0, t).rotation.x = PI / 2;
            mesh(new THREE.ConeGeometry(4.7, 3.6, 18), std(0x8a3f34), 0, 24.1, 0, t);
    }
    // ---- couch corner and laundry on the right
    {
      const c = part(20, 0, 6, .3); c.rotation.y = -1.2;
      pets.push(SITZECKE.bau(c).katze);                                       // sofa, pouf, rug, pallet table and the sleeping cat: 16g-sofa
      const l = part(23, 0, -5, .35); l.rotation.y = 1.3;
      for (const x of [-7, 7]) { box(wood, x, 5, 0, .4, 10, .4, l); shadow(x, 0, 2.4, 0, .15, l); }
      const rope = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-7, 9.8, 0), new THREE.Vector3(0, 8.6, 0), new THREE.Vector3(7, 9.8, 0));
      mesh(new THREE.TubeGeometry(rope, 30, .06, 5), ropeMat, 0, 0, 0, l);
      // folds run from the pegs downwards and the hem swings most
      const flap = 'float hang = .5 - position.y; transformed.z += sin(position.x * 17.) * .09 * (.3 + hang) + sin(position.x * 3. + uWindT * 2.6 + modelMatrix[3].x) * hang * hang * uWind * .8; transformed.y += hang * hang * uWind * .12;';
      [['shirt', 355, 62, 52, 2.6], ['towel', 42, 80, 86, 3.6], ['sock', 195, 55, 50, 1.3], ['sock', 195, 55, 50, 1.3], ['shirt', 205, 40, 88, 2.4], ['towel', 172, 45, 42, 3]].forEach(([kind, hu, sa, li, h], i) => {
        const x = [-5.2, -2.4, -.3, .7, 2.7, 5.2][i], w = kind === 'sock' ? .8 : kind === 'towel' ? 2 : 2.5, top = rope.getPoint((x + 7) / 14).y;
        const map = cloth(kind, hu, sa, li), m = mesh(new THREE.PlaneGeometry(1, 1, 24, 14), sway(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0x3a3a3a, alphaTest: .5, side: THREE.DoubleSide, roughness: .95 }), flap), x, top - h / 2, 0, l);
        m.scale.set(w, h, 1);
        for (const s of [-.3, .3]) box(wood, x + s * w, top, 0, .12, .5, .2, l);
      });
    }

    // ---- masts and string lights: a canopy along the sides, one low garland at the back
    const posts = [[-25, -19, 20], [-12, -27, 9], [12, -27, 9], [25, -19, 20], [-28, 1, 22], [28, 1, 22], [-20, 21, 14], [20, 21, 14], [-8, 1, 0], [8, 1, 0]];
    posts.slice(0, 8).forEach(([x, z, h], i) => { const m = part(x, 0, z, .05 + i * .03); cyl(wood, 0, h / 2, 0, .34, h, m); mesh(BALL, stone, 0, h, 0, m).scale.setScalar(.55); shadow(x, z, 2.6, 0, .12);
      for (const y of [1.4, h - 1.2]) for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(.38, .07, 6, 16), ropeMat, 0, y + k * .14, 0, m).rotation.x = PI / 2; });
    const runs = [[1, 2, 2], [0, 1, 1], [2, 3, 1], [4, 0, 3], [5, 3, 3], [6, 4, 4], [7, 5, 4]];
    bulbs = inst(new THREE.SphereGeometry(.27, 10, 8), basic(0xffffff), runs.length * PER);
    {  // a soft warm halo around every bulb
      const g = new THREE.BufferGeometry(); for (const n of ['position', 'color']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(runs.length * PER * 3), 3));
      halo = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT, size: 3.2, vertexColors: true, transparent: true, opacity: .32, blending: THREE.AdditiveBlending, depthWrite: false }));
      halo.frustumCulled = false; G.add(halo);
    }
    const wire = lines(runs.length * (PER + 1), 0x3a2618);
    const wp = wire.geometry.attributes.position; let w = 0;
    runs.forEach(([a, b, sag], s) => {
      const [ax, az, ah] = posts[a], [bx, bz, bh] = posts[b], pts = []; let px, py, pz;
      for (let i = 0; i <= PER + 1; i++) {
        const k = i / (PER + 1), x = lerp(ax, bx, k), z = lerp(az, bz, k), y = lerp(ah, bh, k) - Math.sin(k * PI) * sag;
        if (i) { wp.setXYZ(w++, px, py, pz); wp.setXYZ(w++, x, y, z); } px = x; py = y; pz = z;
        if (i && i <= PER) pts.push(x, y - .4, z);
      }
      STRANDS.push({ pts, on: 1 });
      for (let i = 0; i < PER; i++) bulbs.setColorAt(s * PER + i, WHITE);
    });
    items.push({ wire });

    // balloons and kites in this sky are built by 17a
    // ---- paper lanterns: ribbed paper with a warm core. A few hang in the trees, in stufe 3 more drift far out
    const paper = tex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 70, 6, 64, 64, 84); r.addColorStop(0, '#fff6d8'); r.addColorStop(1, '#c98a50'); g.fillStyle = r; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(90,40,10,.45)'; g.lineWidth = 2; for (let y = 8; y < h; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
    const lProfile = [[.3, -.75], [.62, -.55], [.78, 0], [.62, .55], [.3, .75]].map(([x, y]) => new THREE.Vector2(x, y));
    lanterns = { im: inst(new THREE.LatheGeometry(lProfile, 20), basic(0xffffff, { map: paper, side: THREE.DoubleSide }), NLAN), list: [] };
    const caps = inst(CYL, dark, NLOW * 2), cords = lines(NLOW, 0x3a2618);
    for (let i = 0; i < NLAN; i++) {
      const low = i < NLOW, t = [[-22, -13, 8.6], [22, -14, 10], [-25, 10, 6.4], [25, 11, 7]][i % 4];
      let x, z, y;
      if (low) { x = t[0] + (i % 8 < 4 ? -2.6 : 2.6) + rnd(-.8, .8); z = t[1] + 3.2 + rnd(-.8, .8); y = t[2] + rnd(-2, .2); hanging.push({ x, y, z, top: t[2] + 2.6 });
        const cp = cords.geometry.attributes.position; cp.setXYZ(i * 2, x, t[2] + 2.6, z); cp.setXYZ(i * 2 + 1, x, y + .9, z);
        put(caps, i * 2, x, y + .85, z, .34, .2, .34); put(caps, i * 2 + 1, x, y - .85, z, .34, .2, .34); }
      else do { x = rnd(-85, 85); z = rnd(-75, 30); y = rnd(-18, 42); } while (Math.abs(x) < 36);
      lanterns.list.push({ x, z, y, v: rnd(.4, .9), ph: rnd(0, 6), low });
    }
    for (const o of [caps, cords]) { const g = part(0, 0, 0, .5); g.add(o); }

    // ---- stufe 2: neighbour islands with a tiny city
    [[-58, -7, -10, 13, 0], [58, -3, -22, 14, 1], [-47, -18, 30, 9, 2], [48, -20, 28, 9, 3]].forEach(([x, y, z, r, i]) => {
      const g = new THREE.Group(); g.position.set(x, y, z); G.add(g);
      (window.NEBEN_WARTEN ||= []).push([g, i]);   // rock, village and all: src/16i-nebeninseln.js
      isles.push({ g, x, y, z, r, ph: i * 1.9 });
    });
    // rope bridges to the two big ones: they roll out from the main island
    for (const s of isles.slice(0, 2)) {
      const dx = s.x, dz = s.z, d = Math.hypot(dx, dz), x0 = dx / d * 29.5, z0 = dz / d * 29.5;
      const len = d - 29.5 - s.r * .9, g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = -Math.atan2(dz, dx); G.add(g);
      const N = 24, planks = inst(BOX, wood, N, g), posts2 = inst(BOX, dark, N, g), rope = lines(N * 2, 0x6a4a2a, g), rp = rope.geometry.attributes.position;
      const yy = k => s.y * k - Math.sin(k * PI) * 2.4;
      for (let j = 0; j < N; j++) {
        const k = (j + .5) / N, side = j % 2 ? 1.6 : -1.6;
        put(planks, j, k * len, yy(k), 0, len / N * .75, .25, 3.2);
        put(posts2, j, k * len, yy(k) + .9, side, .16, 1.8, .16);
        [-1.6, 1.6].forEach((z, m) => { const a = j / N, b = (j + 1) / N; rp.setXYZ((j * 2 + m) * 2, a * len, yy(a) + 1.8, z); rp.setXYZ((j * 2 + m) * 2 + 1, b * len, yy(b) + 1.8, z); });
      }
      bridges.push(g);
    }
    // cable car from the left island to the right one, passing low behind the stage (under the LED wall in the view)
    {
      const A0 = new THREE.Vector3(-58, 9, -18), B0 = new THREE.Vector3(58, 12, -30), MID = new THREE.Vector3(0, 0, -46);
      const curve = new THREE.QuadraticBezierCurve3(A0, MID, B0);
      cable = new THREE.Group(); G.add(cable);
      mesh(new THREE.TubeGeometry(curve, 60, .12, 5), iron, 0, 0, 0, cable);
      for (const [p, base] of [[A0, -7], [B0, -3]]) box(iron, p.x, (p.y + base) / 2, p.z, .7, p.y - base, .7, cable);
      car = new THREE.Group(); cable.add(car); car.userData.curve = curve;
      box(iron, 0, -1, 0, .25, 2, .25, car); box(std(0xf0503c, .35), 0, -3.4, 0, 5, 3, 3, car); box(std(0xf8ead0, .3), 0, -1.7, 0, 5.4, .5, 3.4, car);
      for (let i = -1; i <= 1; i++) box(basic(0xffe0a0), i * 1.5, -3, 0, 1, 1.2, 3.1, car);
    }

    // ---- stufe 3 surprise: a giant gardener robot looks over the left rear edge and waters the trees
    {
      robot = new THREE.Group(); robot.position.set(-44, -60, -30); robot.rotation.y = .6; G.add(robot);
      window.DACH = { bahn: car, roboter: robot };   // read by 16b-ereignis
      const skin = std(0x78c0b0, .22, { roughness: .45, metalness: .2 }), cream = std(0xf4ead2, .2), eye = basic(0xfff2c0);
      mesh(new THREE.CapsuleGeometry(8, 10, 8, 20), skin, 0, 8, 0, robot);
      robotHead = new THREE.Group(); robotHead.position.y = 28; robot.add(robotHead);
      mesh(BALL, cream, 0, 0, 0, robotHead).scale.set(7, 6, 6);
      box(iron, 0, .4, 5.2, 8.6, 3.6, 1.8, robotHead);
      for (const s of [-1, 1]) mesh(BALL, eye, s * 2.1, .5, 6.3, robotHead).scale.set(1, 1.15, .4);
      for (const s of [-1, 1]) mesh(BALL, std(0xf09a8a, .4), s * 4.6, -2.2, 4, robotHead).scale.set(1.2, .8, .8);      // rosy cheeks
      mesh(new THREE.TorusGeometry(1.8, .28, 8, 20, PI), iron, 0, -2.6, 5.7, robotHead).rotation.z = PI;                 // smile
      for (let j = 0; j < 5; j++) mesh(BALL, std(0xfff4e8, .3), 5.4 + Math.cos(j * 1.26) * 1.1, 7 + Math.sin(j * 1.26) * 1.1, 3.6, robotHead).scale.setScalar(.75);   // a flower on the hat
      mesh(BALL, std(0xf6c640, .4), 5.4, 7, 3.9, robotHead).scale.setScalar(.7);
      mesh(new THREE.TorusGeometry(4.55, .5, 8, 28), cream, 0, 8, 0, robot).rotation.x = PI / 2;
      const apron = std(0x5a7a48, .25); mesh(new THREE.CylinderGeometry(8.3, 8.5, 9, 24, 1, true, -.9, 1.8), new THREE.MeshStandardMaterial({ color: 0x5a7a48, emissive: 0x1a2a14, roughness: .9, side: THREE.DoubleSide }), 0, 6.5, 0, robot);
      box(apron, 0, 5, 8.7, 6, 3.4, .5, robot); box(std(0xf4ead2, .2), -1.5, 7.3, 8.7, .5, 2.6, .5, robot); box(std(0xe8743f, .3), 1.2, 7.2, 8.7, 1.4, 2, .4, robot);   // pocket with tools
      cyl(std(0xe8c060, .25), 0, 5.6, 0, 9, .7, robotHead); cyl(std(0xe8c060, .25), 0, 7.2, 0, 4.5, 3, robotHead);   // straw hat
      const arm = s => { const a = new THREE.Group(); a.position.set(s * 8.6, 15, 0); robot.add(a); box(skin, s * 1, -6, 0, 2.4, 12, 2.4, a); mesh(BALL, cream, s * 1, -12.5, 0, a).scale.setScalar(2); return a; };
      waveArm = arm(-1);
      const can = arm(1); can.rotation.set(-1.1, 0, .3);
      cyl(std(0xe8743f, .25), 1, -15, 0, 3, 4, can); box(iron, 1, -15, 4, .8, .8, 5, can);
    }
    merge(G);
    window.STOFF?.satz('dachgarten', { wood, deck: deckMat, crate, staves: stavesMat, clay: clayMat, stone, rock, lawn: lawnRing, cushion, pebble: pebbleMat });
    funken = window.GRAPH?.punkte(group, 60, { color: 0xd8ff7a, size: .38 });
    built = true;
  };

  const AMBER = new THREE.Color(1, .62, .26);
  const paint = () => {      // chapter colours for the lanterns
    const F = UMBAU.farben, pal = [F.a, F.b, F.c];
    for (let i = 0; i < NLAN; i++) lanterns.im.setColorAt(i, COL.copy(pal[i % 3]).lerp(AMBER, .5));
    lanterns.im.instanceColor.needsUpdate = true;
  };

  const update = (t, dt, k, stufe) => {
    if (!built) return;
    const S = window.STREAM, st = FORCE || stufe, art = S.art || 'lauf', to = x => 1 - Math.exp(-dt * x);
    const rate = dt / (6 * 240 / S.bpm);
    g2 = clamp(g2 + (st >= 2 ? rate : -rate), 0, 1); g3 = clamp(g3 + (st >= 3 ? rate : -rate), 0, 1);
    dropEnv = art === 'lauf' ? Math.max(0, dropEnv - dt / 30) : 0;
    const drop = Math.min(1, dropEnv * 2);
    W.uGlow.value += (drop - W.uGlow.value) * to(2);
    const build = art === 'aufbau' ? clamp(1 - S.toDrop() / 8, 0, 1) : 0;
    W.uWind.value += ((art === 'break' ? 1.2 : art === 'aufbau' ? .8 : .35 + .35 * drop) * (1 - .65 * GV.ruhig) - W.uWind.value) * to(.8);
    windT += dt * (.5 + W.uWind.value * 1.2); W.uWindT.value = windT;
    const wind = W.uWind.value, beat = S.beat(), swing = Math.sin(beat * PI / 2), glow = W.uGlow.value;
    if (t - painted > 1) { painted = t; paint(); }

    // equaliser for the little city: quick up, slow down
    for (let i = 0; i < NB; i++) {
      const lo = 2 + Math.floor(Math.pow(i / NB, 1.4) * 320), v = clamp(Math.pow((audioData[lo] + audioData[lo + 2] + audioData[lo + 5]) / 765, 1.4) * (1 + i / NB * .9), 0, 1);
      eqS[i] += (v - eqS[i]) * to(v > eqS[i] ? 1.6 : .6); eq[i] = 30 + eqS[i] * 225;
    }
    eqTex.needsUpdate = true;

    for (const it of items) if (it.g) { const s = pop(k, it.at); it.g.scale.setScalar(Math.max(.001, s)); it.g.visible = s > 0; }
    for (const tr of trees) { tr.crown.rotation.z = Math.sin(windT * .8 + tr.ph) * .025 * wind + swing * .025 * drop; tr.crown.rotation.x = Math.cos(windT * .6 + tr.ph) * .02 * wind; }
    const up = pop(k, .3, .5);
    for (const it of items) if (it.wire) it.wire.scale.y = Math.max(.001, up);

    // string lights: steady, breathing over two bars; in the build they go out and return row by row, back to front
    const breathe = .92 + .08 * Math.sin(beat * PI / 4);
    STRANDS.forEach((s, n) => {
      const want = art === 'aufbau' ? (build * 1.15 > (n + 1) / STRANDS.length ? 1 : .08) : art === 'break' ? .6 : 1;
      s.on += (want - s.on) * to(1.5);
      for (let i = 0; i < PER; i++) {
        const j = n * PER + i;
        put(bulbs, j, s.pts[i * 3] + Math.sin(windT * .7 + n) * .35 * wind * Math.sin((i + .5) / PER * PI), s.pts[i * 3 + 1] * up, s.pts[i * 3 + 2], up * .9);
        COL.setRGB(1, .68, .3); if (i % 8 === 1) COL.lerp(UMBAU.farben.a, .6); else if (i % 8 === 5) COL.lerp(UMBAU.farben.b, .6);
        bulbs.setColorAt(j, COL.multiplyScalar(s.on * breathe * (1.1 + .35 * glow) * (1 + .5 * GV.kette) * (1 - .4 * GV.ruhig) + .22));
        bulbs.getMatrixAt(j, M); halo.geometry.attributes.position.setXYZ(j, M.elements[12], M.elements[13], M.elements[14]); halo.geometry.attributes.color.setXYZ(j, COL.r * s.on, COL.g * s.on, COL.b * s.on);
      }
    });
    bulbs.instanceMatrix.needsUpdate = bulbs.instanceColor.needsUpdate = halo.geometry.attributes.position.needsUpdate = halo.geometry.attributes.color.needsUpdate = true;
    // the small life
    const peek = clamp(Math.sin(t * .23) * 3 - 1.6, 0, 1);
    cat.bird.position.z = -11.55 + peek * .45; cat.bird.rotation.y = Math.sin(t * .9) * .5 * peek;
    cat.snail.position.set(-7.7 - Math.sin(t * .004) * .3, 0, 11 + (t * .03) % 17); cat.snail.rotation.y = -PI / 2;
    for (const p of pets) p.scale.y = 1 + .05 * Math.sin(t * 1.4);
    for (const b of butterflies) {
      const a = t * .25 + b.ph; b.b.position.set(b.x + Math.sin(a) * 3.5 + Math.sin(a * 2.7), 4 + Math.sin(a * 1.9) * 1.5, b.z + Math.cos(a * 1.3) * 2.5); b.b.rotation.y = a * 1.2;
      const f = .25 + Math.abs(Math.sin(t * 5 + b.ph)) * .9; b.a.rotation.z = f; b.a2.rotation.z = -f;
    }

    // the one thing that carries the beat: the hanging lanterns dip softly with it
    const dip = art === 'break' ? 0 : Math.pow(.5 + .5 * Math.cos((beat % 1) * TAU), 2) * .28;
    lanterns.list.forEach((l, i) => {
      if (l.low) { const s = pop(k, .5 + (i % 4) * .04); lanterns.im.setColorAt(i, COL.copy(i % 3 === 0 ? UMBAU.farben.a : i % 3 === 1 ? UMBAU.farben.b : UMBAU.farben.c).lerp(AMBER, .5).multiplyScalar((1 + 1.7 * LAMP[i % 8]) * (1 - .35 * GV.ruhig))); put(lanterns.im, i, l.x, l.y - dip, l.z, s, s, s, 0, 0, Math.sin(windT * .8 + l.ph) * .08 * wind); return; }
      l.y += l.v * dt; if (l.y > 46) l.y = -20;
      const s = pop(g3 * k, (i % 9) * .07) * clamp(Math.min(l.y + 20, 46 - l.y) / 6, 0, 1) * 1.25;
      put(lanterns.im, i, l.x + Math.sin(windT * .3 + l.ph) * 3 * wind, l.y, l.z, s);
    });
    lanterns.im.instanceMatrix.needsUpdate = lanterns.im.instanceColor.needsUpdate = true;
    // blossoms open with their place in the wave; fireflies over the path and under the trees
    BETTEN.forEach((b, n) => {
      const v = BEET[n]; if (Math.abs(v - b.v) < .004 && (v > 0 || !b.v)) return; b.v = v;
      b.bl.forEach(([x, y, z, s, c], i) => { put(b.fl, i, x, y, z, s * (1 + 1.6 * v)); b.fl.setColorAt(i, COL.copy(c).multiplyScalar(1 + v)); });
      b.fl.instanceMatrix.needsUpdate = b.fl.instanceColor.needsUpdate = true;
    });
    if (funken && funken.zeig(GV.funken)) for (let i = 0; i < funken.pos.length / 3; i++) {
      const a = i * 2.4 + t * (.2 + (i % 5) * .04), r = 15 + (i * 7 % 13);
      funken.pos[i * 3] = Math.cos(i * 1.7) * r + Math.sin(a) * 1.5; funken.pos[i * 3 + 1] = 2.5 + (i * 3 % 7) + Math.sin(a * 1.7) * .8; funken.pos[i * 3 + 2] = -Math.abs(Math.sin(i * 1.7) * r) + 7 + Math.cos(a) * 1.5;
    }

    // neighbour islands float up from below, bridges roll out, the cable car crosses once per phrase
    isles.forEach((s, i) => {
      const a = pop(g2 * k, i * .12, .6);
      s.g.visible = a > 0; s.g.position.set(s.x, lerp(-90, s.y, Math.min(1.04, a)) + Math.sin(t * .35 + s.ph) * .5 * (i > 1 ? 1 : .3), s.z);
    });
    const br = clamp((g2 * k - .65) / .35, 0, 1);
    for (const b of bridges) { b.visible = br > 0; b.scale.x = Math.max(.001, br); }
    const cs = pop(g2 * k, .65, .35);
    cable.visible = cs > 0; cable.position.y = (1 - Math.min(1, cs)) * -45;
    const ph = ((beat / 32) % 1 + 1) % 1, back = Math.floor(beat / 32) % 2, u = back ? 1 - ph : ph;
    car.userData.curve.getPoint(u, car.position); car.rotation.z = Math.sin(windT * 1.4) * .05 * wind;
    // the gardener
    const rb = pop(g3 * k, .25, .75);
    robot.visible = rb > 0; robot.position.y = lerp(-70, -20, Math.min(1.03, rb)) + Math.sin(beat * PI / 8) * .7;
    waveArm.rotation.z = -2.3 + Math.sin(beat * PI / 4) * .3; robotHead.rotation.z = Math.sin(beat * PI / 8) * .08; robotHead.rotation.y = Math.sin(t * .2) * .25;
  };

  UMBAU.reg('dachgarten', { bau, update,
    drop: () => { dropEnv = 1; },
    ende: () => { g2 = g3 = 0; } });
}
