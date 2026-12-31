// Cypher Vision · 13-welt-dach (classic script, loaded after the stage parts with ?welt=dach)
// ---------------------------------------------------------------- World: the rooftop
// A small party of machines on a roof above an invented city. The city plays along: facades are the spectrum analyser,
// single windows answer onsets, a train crosses once per phrase, traffic lights breathe with the bass, cranes turn with
// the bar. The light follows the real time in Germany in late December (?uhr=13.5 tests an hour).
{
  const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
  const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), ease = p => p * p * (3 - 2 * p), ORIGIN_Y = -90;
  const C = c => new THREE.Color(c), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(0, 0, 0), SC = V(1, 1, 1), COL = C(0);
  const put = (im, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) =>
    im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.set(sx, sy, sz)));
  const inst = (geo, mat, n, parent = scene) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; parent.add(im); return im; };
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: .05, ...o });
  const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
  const BOX = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(1, 14, 10), CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
  const box = (mat, x, y, z, w, h, d, parent) => { const m = mesh(BOX, mat, x, y, z, parent); m.scale.set(w, h, d); return m; };
  const cyl = (mat, x, y, z, r, h, parent) => { const m = mesh(CYL, mat, x, y, z, parent); m.scale.set(r, h, r); return m; };

  // ---- hide the island show: keep only the booth, the DJ and his spot light
  for (const [part, added] of Object.entries(PART_ADDED)) for (const o of added.scene) if (o !== island && o !== camera) o.visible = false;
  for (const o of island.children) if (o !== stage) o.visible = false;
  for (const o of stage.children) if (o !== booth && o !== djSpot && o !== djSpot.target) o.visible = false;
  riftLight.visible = screenGlow.visible = false;
  djSpot.color.set(0xffd9a8);
  mediaAuto = false; modeLock = true; PROG.phase = 'hold'; window.__game3d = false;
  Object.defineProperty(window, '__skirmish', { get: () => null, set: () => {}, configurable: true });

  // ---- shared uniforms: the hour, the wind, the music
  const W = { uTime: U.uTime, uWindT: { value: 0 }, uWind: { value: .5 }, uNight: { value: 0 }, uSunDir: { value: V(0, .2, -1) }, uSunCol: { value: C(1, 1, 1) },
    uAmb: { value: C(.4, .4, .5) }, uZen: { value: C(.1, .2, .5) }, uHor: { value: C(.8, .6, .5) }, uAcc: { value: C(1, .55, .25) }, uAcc2: { value: C(.3, .8, .75) },
    uBuild: { value: 0 }, uDrop: { value: 0 }, uCalm: { value: 0 }, uCloud: { value: .35 } };

  // ---- textures with their own fallbacks
  const canvasTex = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
  };
  const loader = new THREE.TextureLoader();
  const fromDisk = (file, mat, rx, ry) => loader.load('media/' + file, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; mat.map?.dispose(); mat.map = t; mat.needsUpdate = true;
  }, undefined, () => {});
  const gravel = (g, w, h) => { g.fillStyle = '#76695f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const l = 30 + Math.random() * 40; g.fillStyle = `hsl(${20 + Math.random() * 20},12%,${l}%)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(1, 4), rnd(1, 3), rnd(0, 3), 0, TAU); g.fill(); } };
  const bricks = (g, w, h) => { g.fillStyle = '#b9a392'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { g.fillStyle = `hsl(${rnd(8, 20)},${rnd(42, 58)}%,${rnd(30, 44)}%)`; g.fillRect(c * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } };
  const planks = (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(${rnd(22, 30)},${rnd(38, 50)}%,${rnd(28, 40)}%)`; g.fillRect(0, i * h / 16, w, h / 16);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * h / 16, w, 3); g.fillRect(rnd(0, w), i * h / 16, 3, h / 16);
      g.strokeStyle = 'rgba(60,30,10,.25)'; for (let k = 0; k < 5; k++) { const y = i * h / 16 + rnd(6, h / 16 - 4); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w / 3, y + rnd(-4, 4), 2 * w / 3, y + rnd(-4, 4), w, y); g.stroke(); } } };
  const gravelMat = std(0xffffff, { map: canvasTex(512, 512, gravel, 7, 6) }), brickMat = std(0xffffff, { map: canvasTex(512, 512, bricks, 6, 1) });
  const brickTall = std(0xffffff, { map: canvasTex(512, 512, bricks, 1.4, 1.4) }), woodMat = std(0xffffff, { map: canvasTex(512, 512, planks, 2, 2), roughness: .7 });
  fromDisk('tex_dach_gravel.jpg', gravelMat, 7, 6); fromDisk('tex_dach_brick.jpg', brickMat, 6, 1); fromDisk('tex_dach_brick.jpg', brickTall, 1.4, 1.4);
  const darkWood = std(0x4a3020), stone = std(0xb7a694), metalMat = std(0x8d9499, { metalness: .7, roughness: .45 }), ironMat = std(0x34302e, { metalness: .5, roughness: .6 });

  // ---- sky: gradient, sun, moon, stars, drifting clouds, optional panorama
  const skyU = { ...W, uPano: { value: null }, uPanoMix: { value: 0 } };
  const sky = mesh(new THREE.SphereGeometry(1800, 48, 32), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: GLSL_NOISE + `
      uniform vec3 uZen, uHor, uSunDir, uSunCol, uAcc; uniform float uNight, uWindT, uCloud, uPanoMix, uTime; uniform sampler2D uPano; varying vec3 vD;
      void main(){
        vec3 d = normalize(vD);
        float h = max(d.y, 0.);
        vec3 c = mix(uHor, uZen, pow(h, .45));
        float s = max(dot(d, uSunDir), 0.), up = smoothstep(-.12, .03, uSunDir.y);
        c += uSunCol * up * (pow(s, 8.) * .22 + pow(s, 90.) * .35 + smoothstep(.99935, .9996, s) * 1.5);
        vec3 md = normalize(vec3(.45, .42, -.79)); float m = dot(d, md);
        c += vec3(.75,.8,.95) * uNight * (smoothstep(.9996, .99975, m) * .9 + pow(max(m,0.), 300.) * .12);
        vec2 sp = vec2(atan(d.z, d.x) * 260., d.y * 420.); vec2 id = floor(sp);
        float st = step(.985, hash(id)) * smoothstep(.45, .1, length(fract(sp) - .5));
        c += vec3(.8,.85,1.) * st * uNight * smoothstep(.04, .3, d.y) * (.35 + .25 * sin(uTime * .7 + hash(id + 3.) * 6.));
        c += vec3(.16,.08,.05) * uNight * exp(-h * 9.);                                  // the city's own glow
        if (uPanoMix > .001) c = mix(c, texture2D(uPano, vec2(atan(d.x, -d.z) / 6.2831 + .5, asin(clamp(d.y,-1.,1.)) / 3.14159 + .5)).rgb, uPanoMix * smoothstep(-.02, .05, d.y));
        vec2 q = d.xz / (d.y + .16);
        float n = fbm(q * 1.1 + vec2(uWindT * .06, 0.)) + .5 * fbm(q * 3.1 + vec2(uWindT * .11, 3.));
        float cl = smoothstep(1.02 - uCloud * .55, 1.3 - uCloud * .4, n) * smoothstep(.0, .14, d.y);
        vec3 lit = mix(uHor * .9 + uSunCol * up * (.12 + .4 * pow(s, 4.)), uZen * .6 + vec3(.04,.03,.05), uNight);
        c = mix(c, lit, cl * .75);
        gl_FragColor = vec4(c, 1.);
      }` }));
  sky.renderOrder = -10;

  // ---- the city: one instanced block of houses; the windows are the spectrum analyser
  const NB = 32, eq = new Uint8Array(NB), eqTex = new THREE.DataTexture(eq, NB, 1, THREE.RedFormat);
  eqTex.magFilter = eqTex.minFilter = THREE.NearestFilter; eqTex.needsUpdate = true;
  const sparks = new Uint8Array(64 * 64), sparkTex = new THREE.DataTexture(sparks, 64, 64, THREE.RedFormat);
  sparkTex.magFilter = sparkTex.minFilter = THREE.NearestFilter; sparkTex.needsUpdate = true;
  const cityMat = new THREE.ShaderMaterial({
    uniforms: { ...W, uEq: { value: eqTex }, uSpark: { value: sparkTex } },
    vertexShader: `attribute vec4 aSize; attribute vec3 aTint; varying vec3 vL, vN, vW, vTint; varying vec4 vS;
      void main(){ vL = position * aSize.xyz; vN = normal; vS = aSize; vTint = aTint;
        vec4 w = modelMatrix * instanceMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLSL_NOISE + `
      uniform sampler2D uEq, uSpark; uniform vec3 uSunDir, uSunCol, uAmb, uHor, uAcc, uAcc2; uniform float uNight, uBuild, uDrop, uCalm, uTime;
      varying vec3 vL, vN, vW, vTint; varying vec4 vS;
      void main(){
        vec3 n = normalize(vN);
        vec3 light = uAmb + uSunCol * max(dot(n, uSunDir), 0.);
        vec3 c;
        float seed = hash(vec2(vS.w * 91.7, vS.x + vS.y));
        if (n.y > .5) c = vTint * .55 * light;
        else {
          float u = (abs(n.x) > .5 ? vL.z : vL.x) + (abs(n.x) > .5 ? vS.z : vS.x) * .5;
          float v = vL.y + vS.y * .5;
          vec2 g = vec2(u / 3.4, v / 3.8), id = floor(g), f = fract(g);
          vec2 aa = fwidth(g) * .8;
          float win = smoothstep(.2 - aa.x, .2 + aa.x, f.x) * smoothstep(.8 + aa.x, .8 - aa.x, f.x) * smoothstep(.22 - aa.y, .22 + aa.y, f.y) * smoothstep(.78 + aa.y, .78 - aa.y, f.y);
          float top = ${ORIGIN_Y}. + vS.y, y = ${ORIGIN_Y}. + (id.y + .5) * 3.8;
          win *= step(y, top - 2.);
          float wh = hash(id + seed * 57. + abs(n.x) * 13.);
          vec3 wall = vTint * light * (.92 + .08 * step(.5, fract(g.y)));
          vec3 glass = mix(uHor, vec3(.05,.07,.1), .55 + .3 * wh) * (1. - .6 * uNight);
          // equaliser: the column of this house rises with its band
          float lvl = texture2D(uEq, vec2(vS.w, .5)).r;
          float y0 = -34., reach = y0 + lvl * (max(top, y0 + 14.) - y0);
          float bar = smoothstep(reach + 2., reach - 2., y) * step(y0, y);
          float cap = bar * smoothstep(reach - 7., reach - 3., y);
          vec3 eqc = mix(uAcc, uAcc2, clamp((y - y0) / 80., 0., 1.));
          // windows that are simply lit, and the ones an onset switched on
          float home = step(1. - (.06 + .2 * uNight), fract(wh * 7.31 + floor(uTime / 47. + wh * 9.) * .137));
          float spark = texture2D(uSpark, (vec2(mod(floor(wh * 4096.), 64.), floor(floor(wh * 4096.) / 64.)) + .5) / 64.).r;
          float row = smoothstep(0., .08, uBuild * 1.1 - clamp((y - y0) / 110., 0., 1.)) * step(.45, wh) * step(y0, y);
          vec3 warm = mix(vec3(1.,.55,.22), vec3(1.,.82,.5), fract(wh * 3.7));
          float glow = .25 + .75 * uNight;
          vec3 pane = glass + warm * (home * uNight * .8 + spark * (.25 + .8 * glow) + row * .7 * glow)
                    + eqc * bar * (.3 + .55 * glow + .5 * cap) * (1. - .55 * uCalm) * (1. + .35 * uDrop);
          c = mix(wall, pane, win);
        }
        float dist = length(vW - cameraPosition), fog = 1. - exp(-pow(dist * .00145, 1.5));
        c = mix(c, uHor * (1. - .35 * uNight), clamp(fog, 0., .88));
        gl_FragColor = vec4(c, 1.);
      }` });
  const roofSpots = [];                  // neighbour roofs that get their own party lights
  {
    const list = [], tints = [0xb5654a, 0xd9a07a, 0x8d7b86, 0xc9b59b, 0x6f8288, 0xa9746a, 0xe0c7a8, 0x76665c];
    for (let gx = -13; gx <= 13; gx++) for (let gz = -13; gz <= 13; gz++) {
      const x = gx * 50, z = gz * 50, d = Math.hypot(x, z);
      if (d < 80 || d > 660) continue;
      let top = d < 165 ? rnd(-55, -26) : d < 260 ? rnd(-32, 6) : d < 400 ? rnd(-8, 42) : rnd(8, 72);
      if (d > 260 && Math.random() < .09) top += rnd(20, 55);
      const w = rnd(22, 34), dp = rnd(22, 34), h = top - ORIGIN_Y;
      const band = clamp(Math.abs(Math.atan2(x, -z)) / PI + rnd(-.03, .03), 0, .99);       // bass ahead, highs to the sides and behind
      list.push({ x, z, w, h, dp, band, tint: tints[Math.floor(Math.random() * tints.length)] });
      if (d < 260 && z < 60 && Math.random() < .4) roofSpots.push(V(x, top, z));
    }
    list.push({ x: 0, z: 4, w: 82, h: -1 - ORIGIN_Y, dp: 70, band: .2, tint: 0xa9664c });     // our own house
    const geo = new THREE.BoxGeometry(1, 1, 1), size = new Float32Array(list.length * 4), tint = new Float32Array(list.length * 3);
    const city = new THREE.InstancedMesh(geo, cityMat, list.length); city.frustumCulled = false;
    list.forEach((b, i) => {
      put(city, i, b.x, ORIGIN_Y + b.h / 2, b.z, b.w, b.h, b.dp);
      size.set([b.w, b.h, b.dp, b.band], i * 4); COL.set(b.tint).toArray(tint, i * 3);
    });
    geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 4)); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
    scene.add(city);
    // little roof houses and tanks on the neighbours
    const hut = inst(BOX, std(0x7a6458), list.length - 1);
    list.slice(0, -1).forEach((b, i) => put(hut, i, b.x + rnd(-6, 6), ORIGIN_Y + b.h + 1.6, b.z + rnd(-6, 6), rnd(4, 10), 3.2, rnd(4, 9)));
  }

  // ---- the street far below, cars and traffic lights
  const ground = mesh(new THREE.PlaneGeometry(1600, 1600), std(0x2a2830), 0, ORIGIN_Y - .1, 0); ground.rotation.x = -PI / 2;
  const CARS = 240, cars = [], carBody = inst(BOX, basic(0xffffff), CARS), carLamp = inst(BOX, basic(0xffffff), CARS);
  for (let i = 0; i < CARS; i++) {
    const along = Math.random() < .5, dir = Math.random() < .5 ? 1 : -1, line = 25 + 50 * Math.floor(rnd(-7, 7));
    cars.push({ along, dir, line: line + dir * 3.2, p: rnd(-600, 600), v: rnd(10, 22) * dir });
    carBody.setColorAt(i, COL.setHSL(Math.random(), .45, .25));
    carLamp.setColorAt(i, dir > 0 ? COL.setRGB(1.6, 1.3, .8) : COL.setRGB(1.3, .12, .08));
  }
  const TL = [], lampGlow = new Float32Array(3 * 100), lampGeo = new THREE.BufferGeometry();
  for (let i = 0; i < 100; i++) { const x = -225 + 50 * (i % 10), z = -225 + 50 * Math.floor(i / 10); TL.push({ x: x + 8, z: z + 8, ph: (i * 7) % 3 });
    lampGlow.set([x + 8, ORIGIN_Y + 8, z + 8], i * 3); }
  lampGeo.setAttribute('position', new THREE.BufferAttribute(lampGlow, 3));
  lampGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(300), 3));
  const lamps = new THREE.Points(lampGeo, new THREE.PointsMaterial({ map: DOT, size: 13, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  lamps.frustumCulled = false; scene.add(lamps);
  const lampMast = inst(BOX, ironMat, 100); TL.forEach((l, i) => put(lampMast, i, l.x, ORIGIN_Y + 4, l.z, .5, 8, .5));

  // ---- the viaduct and the train that crosses once per phrase
  const RAIL_Y = -9, RAIL_Z = -175;
  box(stone, 0, RAIL_Y - 1.5, RAIL_Z, 1400, 3, 10);
  { const piers = inst(BOX, stone, 40); for (let i = 0; i < 40; i++) put(piers, i, -700 + i * 36, (RAIL_Y - 3 + ORIGIN_Y) / 2, RAIL_Z, 4, RAIL_Y - 3 - ORIGIN_Y, 8); }
  const train = new THREE.Group(); scene.add(train);
  const trainWin = basic(0xffe2a8), trainMat = std(0xd9603f, { roughness: .5 });
  {
    const bodies = inst(BOX, trainMat, 6, train), roofs = inst(BOX, std(0xf1e3cd), 6, train), wins = inst(BOX, trainWin, 6 * 8, train);
    for (let c = 0; c < 6; c++) {
      put(bodies, c, -c * 27, 3.6, 0, 25, 6, 6); put(roofs, c, -c * 27, 7, 0, 24, .9, 5.4);
      for (let k = 0; k < 8; k++) put(wins, c * 8 + k, -c * 27 - 10.5 + k * 3, 4.5, 0, 2, 2.1, 6.2);
    }
  }

  // ---- cranes: the jibs turn a step with every bar
  const cranes = [[-240, -310, 78, .4], [215, -365, 98, 2.6], [-330, 70, 66, 1.4], [330, 130, 70, 4]].map(([x, z, top, a], i) => {
    const yellow = std(i % 2 ? 0xd9573a : 0xe8b23a, { roughness: .6 });
    box(yellow, x, (top + ORIGIN_Y) / 2, z, 3, top - ORIGIN_Y, 3);
    const jib = new THREE.Group(); jib.position.set(x, top, z); scene.add(jib);
    box(yellow, 30, 1.5, 0, 78, 2, 2, jib); box(ironMat, -14, 0, 0, 9, 5, 5, jib); box(yellow, 0, 6, 0, 2, 10, 2, jib);
    box(ironMat, 48, -11, 0, .4, 24, .4, jib); box(stone, 48, -24, 0, 6, 3, 4, jib);
    const lamp = mesh(BALL, basic(0xff6040), 68, 3.4, 0, jib); lamp.scale.setScalar(1.3);
    return { jib, a, goal: a, dir: i % 2 ? -1 : 1, lamp };
  });

  // ---- the roof itself
  const roof = new THREE.Group(); scene.add(roof);
  const top = mesh(new THREE.PlaneGeometry(82, 70), gravelMat, 0, -.05, 4, roof); top.rotation.x = -PI / 2;
  for (const [x, z, w, d] of [[0, -30.5, 82, 1.4], [0, 38.5, 82, 1.4], [-40.5, 4, 1.4, 70], [40.5, 4, 1.4, 70]]) {
    const long = w > d;
    const wall = box(brickMat, x, 1.1, z, w, 2.4, d, roof); if (!long) { wall.rotation.y = PI / 2; wall.scale.set(d, 2.4, w); }
    box(stone, x, 2.5, z, w + .5, .4, d + .5, roof);
  }
  // wooden dance deck under the decks, and a rug
  box(woodMat, 0, .38, 1, 30, .8, 20, roof);
  box(darkWood, 0, .2, 11.6, 30.6, .42, 1.4, roof);
  const rugMat = std(0x9b4a3c); box(rugMat, 0, .83, 8.2, 13, .06, 5.5, roof);
  // the booth gets a wooden face instead of the neon console
  booth.userData.edges.visible = booth.userData.strip.visible = booth.userData.glow.visible = false;
  booth.children.forEach(o => {
    if (o.material === booth.userData.ledMat) o.visible = false;
    else if (o.geometry?.type === 'ExtrudeGeometry') o.material = woodMat;
    else if (o.isMesh && o.geometry?.type === 'PlaneGeometry' && o.material.uniforms?.uDisp) o.visible = false;   // floating holograms
  });
  // a crate of records and a lamp beside the booth
  for (let i = 0; i < 2; i++) { const x = i ? 6.2 : -6.2; box(darkWood, x, 1.9, .6, 2.6, 2.2, 2.6, roof);
    for (let k = 0; k < 9; k++) box(std(new THREE.Color().setHSL(rnd(0, 1), .45, .45)), x - 1 + k * .25, 3.2, .6, .14, 1.4 + rnd(0, .4), 2.2, roof).rotation.z = rnd(-.08, .08); }

  // a model from the DGX replaces the own geometry as soon as the file exists
  const gltf = new GLTFLoader();
  const model = (file, fallback, x, z, height, ry = 0, y = 0) => gltf.load('media/' + file, g => {
    const m = g.scene, bb = new THREE.Box3().setFromObject(m), s = height / Math.max(1e-3, bb.max.y - bb.min.y);
    m.scale.setScalar(s); m.position.set(x, y - bb.min.y * s, z); m.rotation.y = ry; roof.add(m); fallback.visible = false;
  }, undefined, () => {});

  // water tower
  {
    const t = new THREE.Group(); t.position.set(-30, 0, -20); roof.add(t);
    const staves = std(0xffffff, { map: canvasTex(512, 256, (g, w, h) => { for (let i = 0; i < 32; i++) { g.fillStyle = `hsl(24,${rnd(30, 45)}%,${rnd(28, 40)}%)`; g.fillRect(i * w / 32, 0, w / 32 - 2, h); } }) });
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) box(ironMat, x, 5, z, .6, 10, .6, t);
    for (const s of [-1, 1]) { box(ironMat, 0, 5, s * 4, .25, 12.6, .25, t).rotation.z = .72 * s; box(ironMat, s * 4, 5, 0, .25, 12.6, .25, t).rotation.x = .72; }
    box(darkWood, 0, 10, 0, 10, .6, 10, t);
    mesh(new THREE.CylinderGeometry(5.2, 5.6, 9, 24), staves, 0, 14.8, 0, t);
    for (const y of [11.6, 14.8, 18]) mesh(new THREE.TorusGeometry(5.5 - (y - 11.6) * .045, .14, 6, 40), ironMat, 0, y, 0, t).rotation.x = PI / 2;
    mesh(new THREE.ConeGeometry(6, 4, 24), std(0x5c3a34), 0, 21.3, 0, t);
    model('m3d_dach_watertower.glb', t, -30, -20, 23);
  }
  // air units with turning fans, and vents that breathe steam
  const fans = [];
  {
    const a = new THREE.Group(); a.position.set(29, 0, -22); roof.add(a);
    for (const [x, w] of [[-6, 6], [1.5, 7]]) {
      box(metalMat, x, 2.2, 0, w, 4.4, 5, a); box(ironMat, x, .2, 0, w + .6, .4, 5.6, a);
      const fan = new THREE.Group(); fan.position.set(x, 2.3, 2.56); a.add(fan);
      mesh(new THREE.TorusGeometry(1.8, .16, 6, 28), ironMat, x, 2.3, 2.56, a);
      for (let k = 0; k < 4; k++) box(ironMat, 0, 0, 0, 3.3, .5, .08, fan).rotation.z = k * PI / 4;
      fans.push(fan);
    }
    box(metalMat, -2, 5.2, -1, 14, 1, 1.2, a);
    model('m3d_dach_ac.glb', a, 29, -22, 6.5);
  }
  // stairwell hut with a warm window
  const hutLight = basic(0xffc070);
  box(brickTall, 33, 5.5, 2, 11, 11, 12, roof); box(stone, 33, 11.3, 2, 12, .7, 13, roof);
  box(darkWood, 27.4, 3.6, 0, .3, 7, 3.6, roof); box(hutLight, 27.4, 6, 4.8, .2, 2.4, 2.6, roof);
  for (const x of [-18, 17, 36]) { cyl(metalMat, x, 1.5, -26, .7, 3, roof); cyl(ironMat, x, 3.2, -26, 1.1, .4, roof); }

  // plants: raised beds whose leaves move in the wind
  const windy = (mat, code) => { mat.onBeforeCompile = sh => { sh.uniforms.uWindT = W.uWindT; sh.uniforms.uWind = W.uWind;
    sh.vertexShader = 'uniform float uWindT, uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code); }; mat.customProgramCacheKey = () => code; return mat; };
  const leafMat = windy(std(0xffffff, { side: THREE.DoubleSide, roughness: .7 }),
    'transformed.x += sin(uWindT * 2.1 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z) * uWind * .5 * (position.y + .5);');
  const leafGeo = new THREE.SphereGeometry(.5, 7, 5); leafGeo.scale(.55, 1.5, .16);
  const beds = [[-29, 6, 3, 11], [-29, 21, 3, 9], [-15, -26, 11, 3], [9, -27, 8, 3], [33, 22, 3, 12]];
  const leaves = inst(leafGeo, leafMat, beds.length * 110, roof), flowers = inst(BALL, basic(0xffffff), beds.length * 12, roof);
  {
    const green = new THREE.Group(); roof.add(green);
    beds.forEach(([x, z, w, d], b) => {
      box(woodMat, x, .9, z, w, 1.8, d, green);
      for (let i = 0; i < 110; i++) { const h = rnd(.8, 2.6) * (i % 11 ? 1 : 1.9);
        put(leaves, b * 110 + i, x + rnd(-.45, .45) * w, 1.8 + h * .6, z + rnd(-.45, .45) * d, h * .8, h, h * .8, rnd(0, PI), rnd(-.45, .45), rnd(-.45, .45));
        leaves.setColorAt(b * 110 + i, COL.setHSL(rnd(.22, .38), rnd(.35, .6), rnd(.18, .34))); }
      for (let i = 0; i < 12; i++) { put(flowers, b * 12 + i, x + rnd(-.45, .45) * w, rnd(2.6, 4), z + rnd(-.45, .45) * d, rnd(.14, .26));
        flowers.setColorAt(b * 12 + i, COL.setHSL([.02, .09, .92, .13][i % 4], .8, .6)); }
    });
    const tall = new THREE.Group(); roof.add(tall); model('m3d_dach_garden.glb', tall, -30, -4, 6, PI / 2);
  }
  // the lounge: couch, crates, cushions, a low table with cups
  const cushion = std(0xd8743f), cushion2 = std(0x3f8f86);
  {
    const c = new THREE.Group(); c.position.set(19, 0, 7); c.rotation.y = -1.05; roof.add(c);
    box(std(0x7c4a55), 0, 1.2, 0, 11, 1.4, 4, c); box(std(0x7c4a55), 0, 2.9, -1.6, 11, 2.6, 1, c);
    for (const s of [-1, 1]) box(std(0x6a3c48), s * 5.8, 2, 0, .9, 2.2, 4.2, c);
    for (let i = -1; i <= 1; i++) box(i ? cushion : cushion2, i * 3.4, 2.5, -.7, 2.4, 2, .8, c).rotation.z = rnd(-.2, .2);
    model('m3d_dach_couch.glb', c, 19, 7, 4.2, -1.05);
    box(woodMat, 13.5, 1, 11.5, 4, 2, 3.4, roof);
    for (let i = 0; i < 4; i++) cyl(i % 2 ? cushion : cushion2, 12.4 + i * .75, 2.4, 11.2 + (i % 2) * .8, .24, .75, roof);
    for (let i = 0; i < 5; i++) { const m = mesh(BALL, i % 2 ? cushion : cushion2, -17 + rnd(-4, 4), .7, 13 + rnd(-4, 5), roof); m.scale.set(1.8, .75, 1.8); }
  }

  // ---- the party: small friendly machines
  const bots = [];
  {
    const spots = [[-9, 7.5, .83, .5, 1.15], [-12.5, 2, .83, 1, .95], [9.5, 8.5, .83, -.6, 1], [12, 1.5, .83, -1, 1.2], [-5, 9.6, .83, .2, .8],
      [-16, 13, .9, 1.4, .9], [17.6, 6.4, 1.4, -1.05, .9], [-22, -12, 0, .5, 1.05], [5, 9.8, .83, -.2, .75]];
    const skins = [0xf2e6d0, 0xe2795a, 0x76b0a6, 0xe6b84c, 0xa99ac4, 0xd9d3c8];
    spots.forEach(([x, z, y, ry, s], i) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry + PI; g.scale.setScalar(s); roof.add(g);
      const skin = std(skins[i % skins.length], { roughness: .45, metalness: .25 }), eyes = basic(0xfff0c0);
      for (const sx of [-1, 1]) cyl(ironMat, sx * .55, .55, 0, .26, 1.1, g);
      const body = new THREE.Group(); body.position.y = 1.1; g.add(body);
      mesh(new THREE.CapsuleGeometry(.95, .9, 6, 14), skin, 0, 1.2, 0, body);
      const head = new THREE.Group(); head.position.y = 3.35; body.add(head);
      if (i % 3 === 1) box(skin, 0, 0, 0, 1.8, 1.3, 1.5, head); else mesh(BALL, skin, 0, 0, 0, head).scale.set(.95, .8, .9);
      box(ironMat, 0, .05, .74, 1.3, .55, .34, head);
      for (const sx of [-1, 1]) mesh(BALL, eyes, sx * .3, .06, .92, head).scale.set(.15, .17, .08);
      cyl(ironMat, 0, 1, 0, .05, .7, head); const tip = basic(0xff9a50); mesh(BALL, tip, 0, 1.4, 0, head).scale.setScalar(.17);
      const arms = [-1, 1].map(sx => { const a = new THREE.Group(); a.position.set(sx * 1.05, 1.85, 0); body.add(a); box(skin, sx * .1, -.75, 0, .36, 1.6, .36, a); mesh(BALL, ironMat, sx * .1, -1.6, 0, a).scale.setScalar(.3); return a; });
      bots.push({ body, head, arms, tip, ph: i * .37, style: i % 3, sit: y > 1 });
    });
  }

  // ---- string lights: poles, sagging wires, bulbs that come on strand by strand
  const STRANDS = [], PER = 26;
  {
    const posts = [[-24, -18], [24, -18], [-25, 17], [25, 17], [0, -28], [-39, 4], [39, 18]];
    for (const [x, z] of posts) box(darkWood, x, 7, z, .5, 14, .5, roof);
    const runs = [[0, 4, 13.6], [4, 1, 13.6], [0, 2, 14], [1, 3, 14], [2, 5, 13], [3, 6, 13], [0, 1, 12.4], [2, 3, 11.4], [5, 0, 13]];
    const bulbs = inst(new THREE.SphereGeometry(.24, 8, 6), basic(0xffffff), runs.length * PER, roof), wire = [];
    runs.forEach(([a, b, y], s) => {
      const [ax, az] = posts[a], [bx, bz] = posts[b]; let px, py, pz;
      for (let i = 0; i <= PER + 1; i++) {
        const k = i / (PER + 1), x = lerp(ax, bx, k), z = lerp(az, bz, k), yy = y - Math.sin(k * PI) * 2.8;
        if (i) wire.push(px, py, pz, x, yy, z); px = x; py = yy; pz = z;
        if (i && i <= PER) { put(bulbs, s * PER + i - 1, x, yy - .3, z); bulbs.setColorAt(s * PER + i - 1, COL.setRGB(1, .7, .35)); }
      }
      STRANDS.push({ on: 1 });
    });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    roof.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x241a16 })));
    STRANDS.bulbs = bulbs;
  }
  // and on the neighbours' roofs, lit when the whole city joins in
  const farBulbs = new THREE.PointsMaterial({ map: DOT, color: 0xffb060, size: 4.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  {
    const pos = [];
    for (const r of roofSpots) { const w = rnd(9, 13), d = rnd(-9, 9); for (let i = 0; i < 12; i++) { const k = i / 11; pos.push(r.x - w + 2 * w * k, r.y + 6 - Math.sin(k * PI) * 2, r.z + d); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, farBulbs));
  }

  // ---- laundry between two poles
  {
    for (const x of [-37, -21]) box(darkWood, x, 4.5, 27, .35, 9, .35, roof);
    box(ironMat, -29, 8.6, 27, 16, .07, .07, roof);
    const flap = 'float hang = .5 - position.y; transformed.z += sin(position.x * 4. + uWindT * 4. + modelMatrix[3].x) * hang * uWind * .7; transformed.y += hang * hang * uWind * .12;';
    [0xf0e8da, 0xd8743f, 0x5f9fb0, 0xf0e8da, 0xc9506a].forEach((col, i) => {
      const m = mesh(new THREE.PlaneGeometry(1, 1, 10, 8), windy(std(col, { side: THREE.DoubleSide }), flap), -34.6 + i * 2.8, 6.9, 27, roof);
      m.scale.set(2.2, i % 2 ? 3.6 : 2.8, 1); m.position.y = 8.6 - m.scale.y / 2;
    });
  }

  // ---- steam from the vents
  const STEAM = 90, steamPos = new Float32Array(STEAM * 3), steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  const steamMat = new THREE.PointsMaterial({ map: DOT, size: 4.2, color: 0xd8d0d0, transparent: true, opacity: .13, depthWrite: false });
  { const p = new THREE.Points(steamGeo, steamMat); p.frustumCulled = false; roof.add(p); }

  // ---- pigeons on the parapet
  const PIG = 16, pigeons = [], pigBody = inst(BALL, std(0x8b8f9c), PIG, roof), pigHead = inst(BALL, std(0x596a78, { metalness: .3 }), PIG, roof), pigWing = inst(BOX, std(0x9ca0ac), PIG * 2, roof);
  for (let i = 0; i < PIG; i++) pigeons.push({ x: i < 11 ? rnd(-22, 22) : -40.5, z: i < 11 ? -30.5 : rnd(-20, 12), ry: rnd(0, TAU), ph: rnd(0, 6), r: rnd(6, 16) });

  // ---- birds that pass in the break: a flock in a loose V
  const flockMat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uZen: W.uZen }, side: THREE.DoubleSide, fog: false,
    vertexShader: `uniform float uTime; void main(){ vec3 p = position; p.y += abs(p.x) * sin(uTime * 8. + instanceMatrix[3].x * .9 + instanceMatrix[3].z) * .7;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform vec3 uZen; void main(){ gl_FragColor = vec4(uZen * .12 + .015, 1.); }` });
  const BIRDS = 46, birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.5, 0, 0, .5, -2, 0, .4, 0, 0, .5, 0, 0, -.5, 2, 0, .4], 3));
  const flock = inst(birdGeo, flockMat, BIRDS); flock.visible = false;
  let flockT = 99;

  // ---- what the drop brings: balloons, kites or paper lanterns
  const N_NEW = 110, newcomers = [];
  {
    const balloon = new THREE.SphereGeometry(1, 12, 10); balloon.scale(1, 1.2, 1);
    const kite = new THREE.BufferGeometry();
    kite.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.4, 0, -1, 0, 0, 1, 0, 0, -1, 0, 0, 0, -1.8, 0, 1, 0, 0], 3)); kite.computeVertexNormals();
    const lantern = new THREE.CylinderGeometry(.75, .55, 1.5, 10);
    for (const [geo, mat, size, count] of [[balloon, std(0xffffff, { roughness: .35, emissive: 0x221008 }), 2.6, N_NEW], [kite, basic(0xffffff, { side: THREE.DoubleSide }), 4.2, 36], [lantern, basic(0xffffff), 1.7, N_NEW]]) {
      const im = inst(geo, mat, count); im.visible = false;
      const list = Array.from({ length: count }, () => ({ x: rnd(-190, 190), z: rnd(-260, -45) + (Math.random() < .2 ? 330 : 0), y: rnd(-60, -20), v: rnd(2.2, 5), h: rnd(12, 70), ph: rnd(0, 6), s: rnd(.7, 1.15) }));
      const tails = new THREE.BufferGeometry(); tails.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 2 * 6 * 3), 3));
      const line = new THREE.LineSegments(tails, new THREE.LineBasicMaterial({ color: 0xd8c8b8, transparent: true, opacity: .5 })); line.frustumCulled = false; line.visible = false; scene.add(line);
      newcomers.push({ im, list, size, line, tails: tails.attributes.position, t: -1 });
    }
  }
  const dropColours = () => newcomers.forEach((n, k) => {
    n.list.forEach((b, i) => {
      if (k === 2) n.im.setColorAt(i, COL.setHSL(.04 + Math.random() * .09, .9, .55).multiplyScalar(1.15));
      else n.im.setColorAt(i, COL.copy(i % 3 === 0 ? W.uAcc.value : i % 3 === 1 ? W.uAcc2.value : COL.setHSL(Math.random(), .7, .6)));
    });
    n.im.instanceColor.needsUpdate = true;
  });

  // ---- one own detail per chapter
  const details = [];
  { // a cat that strolls along the parapet
    const g = new THREE.Group(); roof.add(g); const fur = std(0xd9853f);
    mesh(BALL, fur, 0, .7, 0, g).scale.set(1.3, .7, .6); mesh(BALL, fur, 1.35, 1.35, 0, g).scale.setScalar(.55);
    for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(.18, .4, 4), fur, 1.4, 1.9, s * .28, g);
    const tail = box(fur, -1.45, 1.5, 0, .2, 1.6, .2, g); tail.rotation.z = .5;
    const legs = [[.8, .3], [.8, -.3], [-.8, .3], [-.8, -.3]].map(([x, z]) => box(fur, x, .25, z, .22, .7, .22, g));
    details.push({ g, run: (t) => { const k = (t * .025) % 2, x = -18 + 36 * (k < 1 ? k : 2 - k); g.position.set(x, 2.7, -30.3); g.rotation.y = k < 1 ? 0 : PI;
      tail.rotation.x = Math.sin(t * 2) * .35; legs.forEach((l, i) => l.rotation.z = Math.sin(t * 4 + (i % 3 ? PI : 0)) * .3); } });
  }
  { // paper windmills that turn with the bass
    const g = new THREE.Group(); roof.add(g); const rotors = [], blade = new THREE.BufferGeometry();
    blade.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1.1, 0, 0, .7, .7, 0], 3)); blade.computeVertexNormals();
    for (let i = 0; i < 7; i++) {
      const x = -13 + i * 4.3, h = 3.6 + (i % 3) * .7; box(darkWood, x, h / 2, -23, .14, h, .14, g);
      const r = new THREE.Group(); r.position.set(x, h, -22.8); g.add(r);
      for (let k = 0; k < 4; k++) mesh(blade, std(new THREE.Color().setHSL(i / 7, .7, .6), { side: THREE.DoubleSide }), 0, 0, 0, r).rotation.z = k * PI / 2;
      rotors.push(r);
    }
    details.push({ g, run: (t, dt) => rotors.forEach((r, i) => r.rotation.z -= dt * (1.2 + A.bass * 3 + i * .1)) });
  }
  { // a hot air balloon drifting over the city
    const g = new THREE.Group(); scene.add(g);
    const env = mesh(new THREE.SphereGeometry(16, 24, 18), std(0xffffff, { map: canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f0c060' : '#d0553f'; c.fillRect(i * w / 16, 0, w / 16, h); } }), emissive: 0x301408 }), 0, 0, 0, g); env.scale.y = 1.15;
    box(darkWood, 0, -25, 0, 5, 4, 5, g); for (const s of [-1, 1]) box(ironMat, s * 3.5, -19, 0, .2, 11, .2, g).rotation.z = -s * .2;
    details.push({ g, run: t => g.position.set(-190 + ((t * 2.2 + 150) % 420), 58 + Math.sin(t * .08) * 8, -300) });
  }
  { // a fire bowl the machines gather round
    const g = new THREE.Group(); g.position.set(-17, 0, 9); roof.add(g);
    mesh(new THREE.CylinderGeometry(2.1, 1.1, 1.2, 18), ironMat, 0, 1.6, 0, g); cyl(ironMat, 0, .5, 0, .3, 1, g);
    const flames = [0xff7a22, 0xffb030, 0xffe070].map((c, i) => mesh(new THREE.ConeGeometry(1.3 - i * .35, 2.6 - i * .5, 10), basic(c, { transparent: true, opacity: .65, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 3, 0, g));
    details.push({ g, run: t => flames.forEach((f, i) => { f.scale.y = 1 + .14 * Math.sin(t * (5 + i) + i) + A.bass * .2; f.position.y = 2.2 + f.scale.y * (1.3 - i * .25); }) });
  }

  // ---- lights
  const hemi = new THREE.HemisphereLight(0x8899cc, 0x403028, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffcc88, 1); scene.add(sun);
  const warmA = new THREE.PointLight(0xffa858, 100, 75, 1.4); warmA.position.set(-13, 10, 6); scene.add(warmA);
  const warmB = new THREE.PointLight(0xffb870, 100, 75, 1.4); warmB.position.set(14, 10, 2); scene.add(warmB);
  const glowA = new THREE.PointLight(0xff8a50, 40, 40, 1.5); glowA.position.set(0, 2.5, 7); scene.add(glowA);
  scene.fog = new THREE.FogExp2(0x202840, .0016);

  // ---- the real hour in Germany decides the light (late December: up 8:20, down 16:20, the noon sun stays low)
  const RISE = 8.33, SET = 16.33, UHR = new URLSearchParams(location.search).get('uhr');
  const berlin = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const hourNow = () => { if (UHR !== null) return +UHR; const [h, m, s] = berlin.format(new Date()).split(':').map(Number); return h + m / 60 + s / 3600; };
  //            elevation  zenith    horizon   sun       sunI  ambSky    ambGround ambI  night expo
  const KEYS = [[-18, 0x050a22, 0x1d2448, 0x8899cc, .25, 0x4a5a9a, 0x2a2028, .8, 1, 1.0],
    [-7, 0x122358, 0x6a5c92, 0x8a90d0, .3, 0x6a78b8, 0x32242c, 1.0, .85, 1.0],
    [-1, 0x2c4a8c, 0xe8825a, 0xff8a50, .9, 0x9a8ab0, 0x4a3028, 1.1, .5, .95],
    [4, 0x4470b4, 0xf0a868, 0xffa658, 2.1, 0xc0a8a8, 0x60402c, 1.1, .12, .9],
    [15, 0x3f7cc8, 0xd9c4ac, 0xffd39a, 2.3, 0xb8c8e0, 0x6a5040, 1.2, 0, .85]].map(k => ({ el: k[0], zen: C(k[1]), hor: C(k[2]), sun: C(k[3]), sunI: k[4], sky: C(k[5]), gnd: C(k[6]), ambI: k[7], night: k[8], expo: k[9] }));
  let expo = 1, hourT = -9, panoName = '';
  const setHour = () => {
    const h = hourNow(), day = h > RISE && h < SET;
    const el = day ? 15.5 * Math.sin(PI * (h - RISE) / (SET - RISE)) : -Math.min(45, 9 * Math.min(Math.abs(h - RISE), Math.abs(h - SET), Math.abs(h + 24 - SET)));
    let i = 0; while (i < KEYS.length - 2 && el > KEYS[i + 1].el) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = clamp((el - a.el) / (b.el - a.el), 0, 1);
    W.uZen.value.lerpColors(a.zen, b.zen, k); W.uHor.value.lerpColors(a.hor, b.hor, k);
    sun.color.lerpColors(a.sun, b.sun, k); sun.intensity = lerp(a.sunI, b.sunI, k);
    hemi.color.lerpColors(a.sky, b.sky, k); hemi.groundColor.lerpColors(a.gnd, b.gnd, k); hemi.intensity = lerp(a.ambI, b.ambI, k);
    W.uNight.value = lerp(a.night, b.night, k); expo = lerp(a.expo, b.expo, k);
    const az = day ? (h - 12.33) * 15 * PI / 180 : .5, e = Math.max(-12, el) * PI / 180;
    W.uSunDir.value.set(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)).normalize();
    // the light on the scene comes a bit from the side, so faces that look at the camera are not black against the low sun
    sun.position.set(Math.sin(az) * 60 - 35, 20 + Math.max(0, el) * 3, el > -2 ? 15 : 40);
    W.uSunCol.value.copy(sun.color).multiplyScalar(el > -3 ? sun.intensity * .42 : .05);
    W.uAmb.value.copy(hemi.color).multiplyScalar(hemi.intensity * .36);
    scene.fog.color.copy(W.uHor.value).multiplyScalar(1 - .35 * W.uNight.value);
    const name = Math.abs(h - RISE) < 1.5 ? 'morning' : Math.abs(h - SET) < 1.3 ? 'sunset' : day ? 'noon' : 'night';
    if (name !== panoName) {
      panoName = name;
      loader.load(`media/pano_dach_${name}.jpg`, tx => { tx.colorSpace = THREE.SRGBColorSpace; skyU.uPano.value?.dispose(); skyU.uPano.value = tx; skyU.uPanoMix.value = .85; }, undefined, () => { skyU.uPanoMix.value = 0; });
    }
  };
  setHour();

  // ---- chapters: own colours and one own detail
  const SCHEMES = [[0xff8a3d, 0x3fc9b8], [0xff5f7a, 0xffc54d], [0x9b7bff, 0xff9a62], [0x4fd28a, 0xf4d35e], [0x4aa8ff, 0xff7ab0], [0xffb347, 0xe8505b]];
  let kap = null, kapN = Math.floor(Math.random() * 12);
  const newChapter = id => {
    let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    kapN++; const s = SCHEMES[(h + kapN) % SCHEMES.length];
    W.uAcc.value.set(s[0]); W.uAcc2.value.set(s[1]);
    details.forEach((d, i) => d.g.visible = i === kapN % details.length);
    cushion.color.set(s[0]).multiplyScalar(.8); cushion2.color.set(s[1]).multiplyScalar(.7); rugMat.color.set(s[0]).multiplyScalar(.35);
    trainMat.color.set(s[h % 2]);
    dropColours();
  };
  newChapter('start');

  // ---- camera: shots as paths, cut on bar lines only. p = 0..1 through the shot, t = seconds
  const SHOTS = {
    wide:     (p, t, c, l) => { c.set(lerp(-14, 14, p), 15, 44); l.set(0, 8, -20); },
    djClose:  (p, t, c, l) => { c.set(lerp(-7, -3, p), 7.6, lerp(13, 11, p)); l.set(.2, 5.4, -.7); },
    shoulder: (p, t, c, l) => { c.set(lerp(7, 4, p), 10, -11); l.set(-1, 3.5, 12); },
    lounge:   (p, t, c, l) => { c.set(lerp(30, 24, p), 8.5, lerp(22, 26, p)); l.set(6, 4, 0); },
    deck:     (p, t, c, l) => { c.set(lerp(-17, -8, p), 3.4, lerp(19, 17, p)); l.set(0, 5.5, -6); },
    tower:    (p, t, c, l) => { c.set(lerp(2, -8, p), lerp(6, 9, p), 26); l.set(-20, 11, -30); },
    street:   (p, t, c, l) => { c.set(lerp(-52, -46, p), 20, lerp(-6, -34, p)); l.set(-90, -55, -95); },
    trainSee: (p, t, c, l) => { c.set(lerp(-6, 10, p), 16, -24); l.set(lerp(-60, 60, p), -10, RAIL_Z); },
    cranes:   (p, t, c, l) => { c.set(0, 12, 20); l.set(lerp(-90, 80, p), 30, -260); },
    garland:  (p, t, c, l) => { c.set(lerp(-22, 4, p), 11.5, lerp(17, 20, p)); l.set(lerp(2, 12, p), 9, -16); },
    machines: (p, t, c, l) => { c.set(lerp(-3, 3, p) - 16, 6, 19); l.set(-8, 3.4, 4); },
    high:     (p, t, c, l) => { c.set(Math.sin(p * .9 - .45) * 90, lerp(38, 55, p), Math.cos(p * .9 - .45) * 95); l.set(0, 2, -50); },
    clouds:   (p, t, c, l) => { c.set(lerp(-8, 8, p), 5, 30); l.set(lerp(-10, 10, p), lerp(22, 34, p), -50); },
    drift:    (p, t, c, l) => { c.set(lerp(60, 40, p), lerp(26, 34, p), lerp(30, 66, p)); l.set(-20, 6, -60); },
    push:     (p, t, c, l) => { c.set(0, lerp(26, 8.5, ease(p)), lerp(70, 17, ease(p))); l.set(0, lerp(8, 5.6, p), lerp(-40, -2, p)); },
    rows:     (p, t, c, l) => { c.set(lerp(20, 8, p), 13, lerp(34, 28, p)); l.set(-4, lerp(6, 14, p), -40); },
    hero:     (p, t, c, l) => { c.set(lerp(-3, 3, p), 4.6, lerp(20, 24, p)); l.set(0, lerp(8, 12, p), -12); },
    reveal:   (p, t, c, l) => { const k = ease(Math.min(1, p * 1.4)); c.set(lerp(0, -16, k), lerp(9, 30, k), lerp(22, 58, k)); l.set(0, lerp(6, 14, k), lerp(-5, -80, k)); },
    orbit:    (p, t, c, l) => { const a = lerp(-.75, .75, p); c.set(Math.sin(a) * 36, 13, Math.cos(a) * 36); l.set(0, 8, -6); },
  };
  const POOL = { lauf: ['wide', 'djClose', 'lounge', 'trainSee', 'deck', 'garland', 'tower', 'shoulder', 'machines', 'street', 'orbit', 'cranes'],
    break: ['high', 'clouds', 'drift'], aufbau: ['rows', 'push'], drop: ['hero', 'reveal', 'orbit'] };
  const count = { lauf: 0, break: 0, aufbau: 0, drop: 0 };
  const cam = { fn: SHOTS.wide, name: 'wide', start: 0, bars: 8, sec: 'lauf', cutBar: -1 };
  const beatNow = () => window.STREAM ? STREAM.beat() : A.beatCount;
  const cut = (sec, bar, name) => {
    const pool = POOL[sec]; name = name || pool[count[sec]++ % pool.length];
    if (name === cam.name) name = pool[count[sec]++ % pool.length];
    const d = window.STREAM ? STREAM.toDrop() : Infinity;
    cam.name = name; cam.fn = SHOTS[name]; cam.sec = sec; cam.start = (bar - 1) * 4; cam.cutBar = bar;
    cam.bars = sec === 'break' ? 12 : sec === 'aufbau' ? (name === 'push' ? Math.max(4, Math.round(d)) : 4) : sec === 'drop' ? 8 : [8, 4, 8, 12, 8][count.lauf % 5];
    REGIE.camCut = true;
  };
  REGIE.camFn = (c, l) => { cam.fn(clamp((beatNow() - cam.start) / (cam.bars * 4), 0, 1), U.uTime.value, c, l); };
  camMode = 'shot'; REGIE.camCut = true; controls.enabled = false;

  // ---- the music
  let drops = 0, lastDropBar = -99, dropEnv = 0;
  const goDrop = bar => {
    if (bar - lastDropBar < 3) return;
    lastDropBar = bar; dropEnv = 1;
    const n = newcomers[drops % newcomers.length]; n.t = 0; n.im.visible = n.line.visible = true; drops++;
    n.list.forEach(b => b.y = rnd(-45, -5));
    cut('drop', bar, drops === 1 ? 'reveal' : null);
  };
  const onBar = bar => {
    for (const c of cranes) c.goal += c.dir * .09;
    const S = window.STREAM, st = S?.st, d = S ? S.toDrop() : Infinity;
    if (st && !st.kick && d < .5) return goDrop(bar);
    const sec = S?.art || 'lauf', age = bar - cam.cutBar;
    const family = cam.sec === 'drop' && sec === 'lauf' ? 'drop' : sec;                // a drop shot runs out its bars
    if (family !== cam.sec || age >= cam.bars) cut(sec, bar);
    if (sec === 'break' && flockT > 40) flockT = 0;
  };
  let hooked = false;
  const hook = () => {
    hooked = true;
    STREAM.on('takt', onBar);
    STREAM.on('drop', bar => goDrop(bar));
    STREAM.on('break', () => { flockT = 0; });
  };

  // ---- every frame
  const eqS = new Float32Array(NB);
  let avg = 0, lastOnset = 0, lastBeat = -1, lastBar = 0, bassS = 0, windT = 0, dressed = false;
  const spark = n => { for (let i = 0; i < n; i++) sparks[Math.floor(Math.random() * sparks.length)] = 255; };
  updaters.push((t, dt) => {
    const S = window.STREAM;
    if (S && !hooked) hook();
    if (!S) { const bar = Math.floor(A.beatCount / 4) + 1; if (bar !== lastBar) { lastBar = bar; onBar(bar); } }
    if (t - hourT > 1) { hourT = t; setHour(); }
    if (S?.st?.kapitel && S.st.kapitel.id !== kap) { kap = S.st.kapitel.id; newChapter(kap); }
    camMode = 'shot';
    island.position.y = 0; island.rotation.y = 0;

    const art = S?.art || (A.section === 'break' ? 'break' : A.section === 'build' ? 'aufbau' : 'lauf'), energy = S ? S.energie : .75, puls = S ? S.puls : A.beat;
    const k = r => 1 - Math.exp(-dt * r);
    W.uCalm.value += ((art === 'break' ? 1 : 0) - W.uCalm.value) * k(.8);
    const buildGoal = art === 'aufbau' ? clamp(1 - (S ? S.toDrop() : 4) / 8, 0, 1) : art === 'lauf' && dropEnv > .25 ? 1 : 0;
    W.uBuild.value += (buildGoal - W.uBuild.value) * k(buildGoal > W.uBuild.value ? 3 : .35);
    dropEnv = Math.max(0, dropEnv - dt / 45);
    W.uDrop.value += (Math.min(1, dropEnv * 2.5) - W.uDrop.value) * k(2);
    W.uWind.value += ((art === 'break' ? 1.15 : art === 'aufbau' ? .8 : .4) - W.uWind.value) * k(.6);
    windT += dt * (.5 + W.uWind.value * 1.3); W.uWindT.value = windT;
    W.uCloud.value += ((art === 'break' ? .85 : .35) - W.uCloud.value) * k(.25);
    bassS += (A.bass - bassS) * k(6);
    const night = W.uNight.value, lift = smooth(0, 1, energy);

    // equaliser: quick up, slow down
    for (let i = 0; i < NB; i++) {
      const lo = 2 + Math.floor(Math.pow(i / NB, 1.4) * 330);
      const v = clamp(Math.pow((audioData[lo] + audioData[lo + 2] + audioData[lo + 5]) / 765, 1.5) * (1.1 + i / NB * .8) * (.55 + .6 * lift), 0, 1);
      eqS[i] += (v - eqS[i]) * k(v > eqS[i] ? 9 : 1.8); eq[i] = eqS[i] * 255;
    }
    eqTex.needsUpdate = true;
    // single windows answer the onsets and the beat
    const hit = A.mid + A.high; avg += (hit - avg) * k(5);
    const bt = Math.floor(beatNow());
    if (hit - avg > .05 && t - lastOnset > .14) { lastOnset = t; spark(art === 'break' ? 6 : 22); }
    if (bt !== lastBeat) { lastBeat = bt; if (art !== 'break') spark(18 + Math.round(W.uDrop.value * 60)); }
    const fade = Math.pow(.35, dt); for (let i = 0; i < sparks.length; i++) sparks[i] *= fade;
    sparkTex.needsUpdate = true;

    // light
    renderer.toneMappingExposure = expo * (1 - .1 * W.uCalm.value);
    scene.environmentIntensity = .16 + .12 * (1 - night);
    bloom.strength = .22 + .3 * night + .1 * W.uDrop.value; bloom.threshold = .9 - .18 * night;
    const warm = (.25 + .75 * night) * (.45 + .55 * lift);
    warmA.intensity = 140 * warm * (1 + .1 * puls); warmB.intensity = 140 * warm * (1 + .1 * puls); glowA.intensity = (12 + 45 * night) * (.6 + .4 * puls);
    djSpot.intensity = 30 + 70 * night + 20 * puls;
    hutLight.color.setRGB(1, .72, .4).multiplyScalar(.3 + .9 * night);
    trainWin.color.setRGB(1, .84, .55).multiplyScalar(.35 + .9 * night);

    // string lights: in the build they go out and come back strand by strand
    STRANDS.forEach((s, i) => {
      const want = art === 'aufbau' ? (W.uBuild.value * 1.15 > (i + 1) / STRANDS.length ? 1 : .08) : art === 'break' ? .45 : 1;
      s.on += (want - s.on) * k(2.5);
      const chase = .82 + .18 * puls * (((i + bt) % 3) === 0 ? 1 : .35);
      for (let j = 0; j < PER; j++) STRANDS.bulbs.setColorAt(i * PER + j, COL.setRGB(1, .66, .3).lerp(j % 5 === 2 ? W.uAcc.value : j % 5 === 4 ? W.uAcc2.value : COL, .7).multiplyScalar(s.on * (.75 + .85 * night) * chase));
    });
    STRANDS.bulbs.instanceColor.needsUpdate = true;
    farBulbs.opacity = clamp(W.uDrop.value + W.uBuild.value * .5 + .2 * night, 0, 1) * (.5 + .5 * night);

    // the machines dance
    const beat = beatNow(), move = art === 'break' ? .2 : art === 'aufbau' ? .5 : 1;
    for (const b of bots) {
      const ph = (beat + (b.style === 2 ? .5 : 0)) % 1, hop = Math.pow(Math.sin(ph * PI), 2) * move;
      b.body.position.y = 1.1 + (b.sit ? 0 : hop * .32);
      b.body.rotation.z = Math.sin(beat * PI / 2 + b.ph) * .1 * move;
      b.head.rotation.x = hop * .16; b.head.rotation.y = Math.sin(beat * PI / 8 + b.ph * 5) * .45;
      const up = W.uDrop.value * move * (b.style === 0 ? 1 : .4);
      b.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (.2 + up * 2.3 + (b.style === 1 ? hop * .5 : 0)); a.rotation.x = Math.sin(beat * PI + i * PI + b.ph) * .5 * move; });
      b.tip.color.setRGB(1, .55, .25).multiplyScalar(.6 + puls);
    }
    if (DJ.dress && !dressed) {      // the robot swaps the club outfit of the island for a warm visor and copper accents
      dressed = true; DJ.dress.coat.visible = DJ.dress.yoke.visible = DJ.dress.shirt.visible = false;
      DJ.model.traverse(o => { if (!o.isMesh) return; if (o.material.isShaderMaterial) o.material = std(0x2a1608, { emissive: 0xff9a40, emissiveIntensity: .7, roughness: .25 });
        else if (o.material.name === 'Glow_Cyan') { o.material.color.set(0xffa050); o.material.emissive.set(0xff8030); } });
    }

    // train: one crossing per phrase of eight bars
    const phrase = ((beat / 32) % 1 + 1) % 1, way = Math.floor(beat / 32) % 2 ? -1 : 1;
    train.position.set(way * (-430 + phrase * 1000), RAIL_Y, RAIL_Z); train.scale.x = way;
    // cranes
    for (const c of cranes) { c.a += (c.goal - c.a) * k(2.5); c.jib.rotation.y = c.a; c.lamp.scale.setScalar(1 + .5 * puls); }
    // traffic
    cars.forEach((c, i) => {
      c.p += c.v * dt; if (c.p > 600) c.p -= 1200; else if (c.p < -600) c.p += 1200;
      const x = c.along ? c.p : c.line, z = c.along ? c.line : c.p, ry = c.along ? 0 : PI / 2;
      put(carBody, i, x, ORIGIN_Y + 1, z, 5, 1.6, 2.4, ry);
      put(carLamp, i, x + (c.along ? c.dir * 2.6 : 0), ORIGIN_Y + 1.2, z + (c.along ? 0 : c.dir * 2.6), .7, .9, 2.2, ry);
    });
    carBody.instanceMatrix.needsUpdate = carLamp.instanceMatrix.needsUpdate = true;
    const lc = lampGeo.attributes.color, lv = (.3 + 1.3 * bassS) * (.45 + .55 * night);
    const phaseBar = Math.floor(beat / 8);
    TL.forEach((l, i) => { const s = (phaseBar + l.ph) % 3; lc.setXYZ(i, (s === 2 ? .15 : 1) * lv, (s === 0 ? .15 : s === 1 ? .6 : .9) * lv, .1 * lv); });
    lc.needsUpdate = true;
    // fans, steam
    for (const f of fans) f.rotation.z -= dt * (4 + bassS * 3);
    for (let i = 0; i < STEAM; i++) {
      const v = i % 3, age = (t * .22 + i * .1137) % 1;
      steamPos[i * 3] = [-18, 17, 36][v] + age * age * W.uWind.value * 9 + Math.sin(i * 7 + t) * age;
      steamPos[i * 3 + 1] = 3.4 + age * 9;
      steamPos[i * 3 + 2] = -26 + Math.cos(i * 3 + t * .7) * age * 1.6;
    }
    steamGeo.attributes.position.needsUpdate = true;
    steamMat.opacity = .09 + .08 * bassS;

    // pigeons: they peck, and lift off for a round when the drop lands
    const fly = Math.sin(PI * clamp((1 - dropEnv) * 45 / 9, 0, 1)) * (dropEnv > 0 ? 1 : 0);
    pigeons.forEach((p, i) => {
      const a = p.ph + t * 1.1, x = p.x + Math.cos(a) * p.r * fly, y = 3.25 + fly * (6 + p.r * .4) + Math.sin(a * 2) * fly, z = p.z + Math.sin(a) * p.r * fly;
      const ry = fly > .05 ? -a - PI / 2 : p.ry + Math.sin(t * .2 + p.ph) * .8, fx = Math.cos(ry), fz = -Math.sin(ry);
      const peck = fly > .05 ? 0 : Math.pow(Math.max(0, Math.sin(t * 2.3 + p.ph * 3)), 8) * .5;
      put(pigBody, i, x, y, z, .72, .45, .42, ry);
      put(pigHead, i, x + fx * .6, y + .48 - peck, z + fz * .6, .25, .25, .25, ry);
      const flap = fly > .05 ? Math.sin(t * 17 + p.ph) * .9 : 0;
      for (const s of [-1, 1]) { const out = fly > .05 ? .75 : .36;
        put(pigWing, i * 2 + (s + 1) / 2, x + Math.sin(ry) * s * out, y + .12 + Math.sin(flap) * .35, z + Math.cos(ry) * s * out, .8, .08, fly > .05 ? 1 : .12, ry, -s * flap); }
    });
    pigBody.instanceMatrix.needsUpdate = pigHead.instanceMatrix.needsUpdate = pigWing.instanceMatrix.needsUpdate = true;
    // the flock of the break
    flockT += dt;
    flock.visible = flockT < 32;
    if (flock.visible) {
      for (let i = 0; i < BIRDS; i++) {
        const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
        put(flock, i, -190 + flockT * 12 - row * 3.4 + Math.sin(i * 9) * 2, 34 + flockT * .7 + Math.sin(t * .9 + i) * 1.6, -95 + side * row * 2.9, 1.5, 1.5, 1.5, -PI / 2);
      }
      flock.instanceMatrix.needsUpdate = true;
    }
    // balloons, kites, lanterns
    newcomers.forEach((n, kind) => {
      if (n.t < 0) return;
      n.t += dt;
      const grow = smooth(0, 1.2, n.t) * (1 - smooth(70, 90, n.t));
      if (n.t > 90) { n.t = -1; n.im.visible = n.line.visible = false; return; }
      n.list.forEach((b, i) => {
        if (kind === 1) b.y += (b.h - b.y) * k(.5); else b.y += b.v * dt * (n.t < 8 ? 2.4 : .7);
        const x = b.x + Math.sin(t * .4 + b.ph) * 4 + (kind === 1 ? Math.sin(t * 1.1 + b.ph) * 3 : 0), y = b.y + Math.sin(t * .9 + b.ph) * 1.5, z = b.z;
        const s = n.size * b.s * grow, tilt = Math.sin(t * 1.3 + b.ph) * (kind === 1 ? .35 : .08);
        put(n.im, i, x, y, z, s, s, s, 0, 0, tilt);
        let px = x, py = y - s * (kind === 1 ? 1.8 : 1.1), pz = z;
        for (let j = 0; j < 6; j++) {      // string or tail
          const len = kind === 2 ? 0 : kind === 0 ? .8 : 2;
          const qx = x + Math.sin(j * 1.4 + t * 3 + b.ph) * (kind === 1 ? 1.1 : .25) * grow, qy = py - len * grow;
          n.tails.setXYZ(i * 12 + j * 2, px, py, pz); n.tails.setXYZ(i * 12 + j * 2 + 1, qx, qy, z); px = qx; py = qy; pz = z;
        }
      });
      n.im.instanceMatrix.needsUpdate = n.tails.needsUpdate = true;
    });
    for (const d of details) if (d.g.visible) d.run(t, dt);
  });
}
