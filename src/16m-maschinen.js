// Cypher Vision · 16m-maschinen (classic script). Set 'maschinen' (see 16f-umbau.js): the island turns into a machine that plays the music.
// Few, big, worked machines. ONE of them carries the beat at a time and changes with the phrase (presses on the kick, piston wave on the
// 16ths, crankshafts on the bar), the others turn slowly. Light changes over bars, nothing blinks. build → they start one by one,
// break → all stands still, steam and one lamp. stufe 1 presses/pistons/shafts/gears, 2 crane/turbine/arms, 3 the machine sun behind the wall.
if (window.UMBAU) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep, TAU = Math.PI * 2;
  // targets of the music graph (16g-graph); all zero = the hall as before
  const KOLBEN = new Float64Array(16), ZEIGER = new Float64Array(6), GV = { ofen: 0, ventil: 0 };
  window.GRAPH?.ziel('maschinen.pistons', { art: 'bewegung', stellen: 16, name: 'Pistons', setze: (v, i) => { KOLBEN[i] = v; } });
  ['kick', 'snare', 'hat', 'bass', 'synth', 'box'].forEach((s, n) => window.GRAPH?.ziel('maschinen.gauge.' + s, { art: 'bewegung', name: 'Gauge ' + s, setze: v => { ZEIGER[n] = v; } }));
  window.GRAPH?.ziel('maschinen.furnace', { art: 'licht', name: 'Furnace', setze: v => { GV.ofen = v; } });
  window.GRAPH?.ziel('maschinen.valves', { art: 'wert', name: 'Valves', setze: v => { GV.ventil = v; } });
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-dt * rate));
  const frac = x => x - Math.floor(x);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = V(), tmpS = V(), cT = C(0);
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), tmpS.set(sx, sy, sz));

  let update = () => {}, onDrop = () => {}, lamp = null;

  const bau = root => {
    // ---- materials: painted steel, light enough for daylight
    const canvasTex = (w, draw, repeat = true) => {
      const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d'), w);
      const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    const tex = canvasTex(512, (g, w) => {   // worn painted plate: mottled, chipped, rust creeping out of the seams and running down
      g.fillStyle = '#b2b4b4'; g.fillRect(0, 0, w, w);
      const blot = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
      for (let i = 0; i < 80; i++) blot(rnd(0, w), rnd(0, w), rnd(20, 80), ['rgba(60,60,55,.22)', 'rgba(225,225,215,.2)', 'rgba(110,80,45,.2)'][i % 3]);
      for (let i = 0; i < 260; i++) {   // rust along the seams
        const e = i % 2, a = rnd(0, w), d = Math.abs(rnd(-1, 1) * rnd(0, 1)) * 26;
        blot(e ? a : d, e ? d : a, rnd(3, 14), i % 3 ? 'rgba(135,62,20,.75)' : 'rgba(70,32,14,.75)');
      }
      for (let i = 0; i < 70; i++) { const x = rnd(0, w), y = rnd(0, w), l = rnd(20, 130), gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(105,52,20,.55)'); gr.addColorStop(1, 'rgba(105,52,20,0)'); g.fillStyle = gr; g.fillRect(x, y, rnd(1, 4), l); }
      for (let i = 0; i < 1500; i++) { g.fillStyle = ['rgba(80,40,18,.7)', 'rgba(30,28,26,.45)', 'rgba(240,242,245,.55)'][i % 3]; g.fillRect(rnd(0, w), rnd(0, w), rnd(1, 3), rnd(1, 3)); }
      for (let i = 0; i < 90; i++) { g.strokeStyle = 'rgba(235,240,245,.3)'; g.beginPath(); const x = rnd(0, w), y = rnd(0, w); g.moveTo(x, y); g.lineTo(x + rnd(-45, 45), y + rnd(-8, 8)); g.stroke(); }
      g.fillStyle = 'rgba(35,25,18,.75)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, w); g.fillStyle = 'rgba(245,245,240,.35)'; g.fillRect(0, 3, w, 2); g.fillRect(3, 0, 2, w);
    });
    const std = o => new THREE.MeshStandardMaterial(o);
    const M = {
      steel: std({ map: tex, color: 0x9aa4ac, metalness: .55, roughness: .42 }),
      dark: std({ map: tex, color: 0x4a535c, metalness: .5, roughness: .5 }),
      rust: std({ map: tex, color: 0xb5643a, metalness: .35, roughness: .65 }),
      paint: std({ map: tex, color: 0x2ec4b6, metalness: .25, roughness: .5 }),     // follows the chapter's main colour
      paint2: std({ map: tex, color: 0xffb347, metalness: .25, roughness: .5 }),    // and its second one
      chrome: std({ color: 0xd5dde3, metalness: .9, roughness: .2 }),
      brass: std({ color: 0xc99a4a, metalness: .85, roughness: .32 }),
      brick: std({ map: tex, color: 0x9a5340, roughness: .9 }),
      oily: std({ color: 0x17130e, metalness: .75, roughness: .14 }),
      black: std({ color: 0x14161a, roughness: .8 }),
    };
    window.MASCH_TEILE?.kanten(M);
    window.STOFF?.satz('maschinen', M);
    new THREE.TextureLoader().load('media/tex_halle_steel.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; for (const k of ['steel', 'dark', 'rust', 'paint', 'paint2']) M[k].map = t; }, undefined, () => {});
    const glowA = new THREE.MeshBasicMaterial({ color: 0xffaa33 }), hot = new THREE.MeshBasicMaterial({ color: C(0xff6a14).multiplyScalar(1.25) });
    // soft contact shadows and oil stains on the ground
    const blobTex = canvasTex(128, (g, w) => { const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(.55, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }, false);
    const stainTex = canvasTex(256, (g) => { for (let i = 0; i < 90; i++) { const a = rnd(0, TAU), d = rnd(0, 1) ** 2 * 90; g.fillStyle = 'rgba(12,9,6,.5)'; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rnd(3, 26), rnd(3, 18), rnd(0, 3), 0, TAU); g.fill(); } }, false);
    const decal = (map, opacity, rough) => new (rough === undefined ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial)({ map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, ...(rough === undefined ? {} : { roughness: rough, metalness: .7 }) });
    const shadowMat = decal(blobTex, .7), stainMat = decal(stainTex, .85, .12), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const ground = (g, w, d, x = 0, z = 0, mat = shadowMat, y = .05) => { const m = new THREE.Mesh(flat, mat); m.scale.set(w, 1, d); m.position.set(x, y, z); g.add(m); };
    const rivetGeo = new THREE.SphereGeometry(1, 7, 4, 0, TAU, 0, Math.PI / 2);

    // ---- static geometry merged per material
    class Kit {
      constructor() { this.b = new Map(); }
      add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(mat4(x, y, z, rx, ry, rz));
        if (!this.b.has(mat)) this.b.set(mat, []); this.b.get(mat).push(g); return this;
      }
      box(mat, w, h, d, x, y, z, rx, ry, rz) { return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
      cyl(mat, r0, r1, h, x, y, z, rx, ry, rz, seg = 14) { return this.add(mat, new THREE.CylinderGeometry(r0, r1, h, seg), x, y, z, rx, ry, rz); }
      // a row of domed rivets from a to b, facing 'n'
      rivets(mat, a, b, count, r, n = V(0, 0, 1)) {
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n);
        for (let i = 0; i < count; i++) { const g = rivetGeo.clone().scale(r, r, r).applyQuaternion(q), p = a.clone().lerp(b, count > 1 ? i / (count - 1) : .5); this.add(mat, g, p.x, p.y, p.z); }
        return this;
      }
      cable(mat, pts, r) { return this.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), pts.length * 8, r, 7)); }
      beam(mat, a, b, t) {
        const d = b.clone().sub(a), g = new THREE.BoxGeometry(t, d.length(), t);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
        return this.add(mat, g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      }
      static merge(list) {   // uv by box projection: the same texel size everywhere
        let n = 0; for (const g of list) n += g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
        let o = 0;
        for (const g of list) {
          const p = g.attributes.position, q = g.attributes.normal;
          for (let i = 0; i < p.count; i++, o++) {
            const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(q.getX(i)), ay = Math.abs(q.getY(i)), az = Math.abs(q.getZ(i));
            pos.set([x, y, z], o * 3); nor.set([q.getX(i), q.getY(i), q.getZ(i)], o * 3);
            uv.set(ax >= ay && ax >= az ? [z / 7, y / 7] : ay >= az ? [x / 7, z / 7] : [x / 7, y / 7], o * 2);
          }
          g.dispose();
        }
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        return out;
      }
      build(parent) { for (const [mat, list] of this.b) parent.add(new THREE.Mesh(Kit.merge(list), mat)); this.b.clear(); return parent; }
      instanced(n, parent) {
        const out = [];
        for (const [mat, list] of this.b) { const im = new THREE.InstancedMesh(Kit.merge(list), mat, n); im.frustumCulled = false; parent.add(im); out.push(im); }
        this.b.clear(); return out;
      }
    }
    const put = (ims, i, x, y, z, rx, ry, rz, sx, sy, sz) => { mat4(x, y, z, rx, ry, rz, sx, sy, sz); for (const im of ims) im.setMatrixAt(i, tmpM); };
    const dirty = ims => { for (const im of ims) im.instanceMatrix.needsUpdate = true; };
    const gearGeo = (r, teeth, depth, tooth = .12, hole = .7) => {
      const s = new THREE.Shape();
      for (let i = 0; i <= teeth * 4; i++) { const a = i / (teeth * 4) * TAU, rr = r * (i % 4 < 2 ? 1 + tooth : 1); i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      s.holes.push(new THREE.Path().absarc(0, 0, r * hole, 0, TAU, true));
      const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 32 }); g.translate(0, 0, -depth / 2); return g;
    };

    // ---- every assembly grows out of the ground: part(x, y, z, stufe, delay, how)
    const PARTS = [];
    const part = (x, y, z, stufe = 1, delay = 0, how = 'rise') => {
      const g = new THREE.Group(); g.position.set(x, y, z); root.add(g);
      PARTS.push({ g, y, stufe, delay, how, p: 0 }); return g;
    };

    // ---- particles: sparks and steam
    const PX = { value: 1000 };
    const particles = (n, color, additive, soft) => {
      const pos = new Float32Array(n * 3).fill(-999), size = new Float32Array(n), alpha = new Float32Array(n);
      const g = new THREE.BufferGeometry();
      for (const [name, arr, k] of [['position', pos, 3], ['aSize', size, 1], ['aAlpha', alpha, 1]]) g.setAttribute(name, new THREE.BufferAttribute(arr, k).setUsage(THREE.DynamicDrawUsage));
      const col = C(color);
      const mat = new THREE.ShaderMaterial({
        uniforms: { uCol: { value: col }, uPx: PX, uSoft: { value: soft } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: `attribute float aSize, aAlpha; uniform float uPx; varying float vA;
          void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vA = aAlpha * smoothstep(3., 16., -mv.z); gl_PointSize = min(300., aSize * uPx / -mv.z); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 uCol; uniform float uSoft; varying float vA;
          void main(){ float a = smoothstep(.5, .5 - uSoft, length(gl_PointCoord - .5)) * vA; if (a < .004) discard; gl_FragColor = vec4(uCol, a); }`
      });
      const pts = new THREE.Points(g, mat); pts.frustumCulled = false; root.add(pts);
      const P = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 9, life: 1, s: 1, a: 1 }));
      let next = 0;
      return {
        col,
        emit(x, y, z, vx, vy, vz, life, s, a = 1) { const p = P[next]; next = (next + 1) % n; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = life; p.age = 0; p.s = s; p.a = a; },
        step(dt, grav, drag, grow) {
          const k = Math.exp(-dt * drag);
          for (let i = 0; i < n; i++) {
            const p = P[i];
            if (p.age >= p.life) { alpha[i] = 0; continue; }
            p.age += dt; p.vy -= grav * dt; if (grav < 0) { p.vx += (1.3 + Math.sin(p.y * .21 + i) * 1.6) * dt; p.vz += Math.cos(p.y * .17 + i * 2.3) * dt; } p.vx *= k; p.vy *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            const q = Math.min(1, p.age / p.life);
            pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; size[i] = p.s * (1 + grow * q); alpha[i] = p.a * Math.min(1, q * 8) * (1 - q);
          }
          g.attributes.position.needsUpdate = g.attributes.aSize.needsUpdate = g.attributes.aAlpha.needsUpdate = true;
        }
      };
    };
    const sparks = particles(400, 0xff8a1e, true, .25); sparks.col.multiplyScalar(2.2);
    const steam = particles(480, 0xdfe6ea, false, .48);

    // ---- two great presses left and right of the stage; the middle stays free
    const PRESS = [-23.5, 23.5].map((x, i) => {
      const g = part(x, 0, -3, 1, i * .1), k = new Kit(); g.rotation.y = -Math.sign(x) * .22;
      ground(g, 19, 16); ground(g, 17, 14, -Math.sign(x) * 1.5, 1.5, stainMat, .09);
      k.box(M.dark, 12.4, .8, 10.4, 0, .4, 0).box(M.paint, 11.4, 3, 9.4, 0, 2.3, 0).box(M.steel, 7.4, .8, 6.8, 0, 4.2, 0).box(M.oily, 6.6, .12, 6, 0, 4.66, 0);
      for (const sx of [-1, 1]) {
        k.box(M.paint, 2.2, 17, 3.6, sx * 4.7, 12.3, 0).box(M.paint2, .5, 15, .7, sx * 4.7, 12, 2.1).box(M.oily, .35, 11.5, 1.2, sx * 3.5, 11, 0)
         .beam(M.paint, V(sx * 6.6, 3.8, 0), V(sx * 5.6, 14, 0), .9).rivets(M.steel, V(sx * 5.55, 4.6, 1.82), V(sx * 5.55, 20, 1.82), 14, .17).rivets(M.steel, V(sx * 3.85, 4.6, 1.82), V(sx * 3.85, 20, 1.82), 14, .17);
        k.cable(M.black, [[sx * 4.2, 23.5, -1], [sx * 7.4, 21, -2.4], [sx * 7, 10, -3.4], [sx * 5.6, 3, -4.2], [sx * 7.5, .3, -6]], .28);
        k.cyl(M.brass, .24, .24, 17, sx * 5.2, 12.3, -2.3).cyl(M.rust, .42, .42, .7, sx * 5.2, 8, -2.3).cyl(M.rust, .42, .42, .7, sx * 5.2, 16, -2.3);
      }
      k.box(M.paint, 12.6, 5.2, 8.2, 0, 23.2, 0).box(M.dark, 13.2, .7, 8.8, 0, 26.1, 0).box(M.paint2, 11, .5, .3, 0, 21.4, 4.2)
       .cyl(M.rust, 2.4, 2.4, 4.2, 0, 28.4, 0, 0, 0, 0, 24).cyl(M.dark, 2.9, 2.9, .7, 0, 30.8, 0, 0, 0, 0, 24).cyl(M.brass, .5, .5, 2.4, 0, 32.2, 0).add(M.brass, new THREE.TorusGeometry(1.1, .2, 8, 24), 0, 33.4, 0, Math.PI / 2);
      for (let j = 0; j < 10; j++) { const a = j / 10 * TAU; k.rivets(M.steel, V(Math.cos(a) * 2.45, 31.15, Math.sin(a) * 2.45), V(0, 0, 0), 1, .2, V(0, 1, 0)); }
      for (const y of [21.1, 25.2]) k.rivets(M.steel, V(-5.8, y, 4.12), V(5.8, y, 4.12), 17, .2);
      for (const y of [1.3, 3.2]) k.rivets(M.steel, V(-5.3, y, 4.72), V(5.3, y, 4.72), 13, .2);
      k.build(g);
      const ram = new THREE.Group(); g.add(ram);
      new Kit().box(M.paint2, 6.6, 2.8, 5.6, 0, 1.6, 0).box(M.steel, 6, .7, 5, 0, -.1, 0).box(M.dark, 7, .4, 6, 0, 3.2, 0)
        .cyl(M.chrome, 1.3, 1.3, 13, 0, 9.8, 0, 0, 0, 0, 24).cyl(M.brass, 1.55, 1.55, .5, 0, 3.7, 0, 0, 0, 0, 24)
        .rivets(M.steel, V(-2.7, .8, 2.82), V(2.7, .8, 2.82), 7, .2).rivets(M.steel, V(-2.7, 2.4, 2.82), V(2.7, 2.4, 2.82), 7, .2).build(ram);
      return { g, ram, x, z: -3 };
    });

    // ---- the piston row behind the stage, sixteen, one per sixteenth
    const px = i => (i - 7.5) * 2.15, PZ = -22;
    const pist = part(0, 0, PZ, 1, .15);
    {
      const k = new Kit();
      ground(pist, 43, 10); ground(pist, 36, 8, 0, 1.6, stainMat, .09);
      k.box(M.dark, 36, 2, 4.4, 0, 1, 0).box(M.paint2, 36.2, .3, 4.6, 0, 2.1, 0).cyl(M.rust, .6, .6, 37, 0, 1.2, 2.9, 0, 0, Math.PI / 2)
       .rivets(M.steel, V(-17.6, .5, 2.22), V(17.6, .5, 2.22), 40, .15).rivets(M.steel, V(-17.6, 1.6, 2.22), V(17.6, 1.6, 2.22), 40, .15);
      for (let i = 0; i < 16; i++) k.cyl(M.paint, .9, .9, 3.2, px(i), 3.6, 0).cyl(M.brass, 1.02, 1.02, .35, px(i), 5.2, 0).cyl(M.dark, .97, .97, .25, px(i), 2.7, 0).cable(M.black, [[px(i), 3, .8], [px(i), 2.6, 2], [px(i) + .5, 1.3, 2.9]], .14);
      k.build(pist);
    }
    const rods = new Kit().cyl(M.chrome, .42, .42, 3.4, 0, -1.7, 0).cyl(M.steel, .82, .82, .9, 0, .3, 0).instanced(16, pist);
    const caps = new THREE.InstancedMesh(new THREE.SphereGeometry(.74, 16, 8, 0, TAU, 0, Math.PI / 2), M.brass, 16);
    caps.frustumCulled = false; pist.add(caps);
    const pH = new Float32Array(16);

    // ---- two crankshafts along the sides, one turn per bar, with flywheels
    const SHAFTS = [-1, 1].map(sx => {
      const g = part(sx * 27.5, 0, 0, 1, .25), sh = new THREE.Group(); sh.position.y = 3.4; g.add(sh);
      ground(g, 8, 27);
      const k = new Kit(); k.cyl(M.chrome, .4, .4, 20, 0, 0, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5, z = (i - 2) * 3.4, x = Math.sin(a) * 1.3, y = Math.cos(a) * 1.3;
        for (const dz of [-.65, .65]) k.box(M.rust, 1, 2.6, .4, x / 2, y / 2, z + dz, 0, 0, -a);
        k.cyl(M.chrome, .35, .35, 1.6, x, y, z, Math.PI / 2); }
      for (const z of [-10, 10]) { k.add(M.paint2, gearGeo(3.2, 18, .9, .1, .8), 0, 0, z); for (let s = 0; s < 3; s++) k.box(M.dark, .5, 5.4, .5, 0, 0, z, 0, 0, s * Math.PI / 3); k.cyl(M.brass, .8, .8, 1.3, 0, 0, z, Math.PI / 2); }
      k.build(sh);
      const b = new Kit(); for (let i = 0; i <= 5; i++) b.box(M.dark, .8, 3.4, .7, 0, 1.7, (i - 2.5) * 3.4).box(M.brass, 1.1, 1, .9, 0, 3.4, (i - 2.5) * 3.4); b.build(g);
      const con = new Kit().box(M.steel, .35, 1, .4, 0, .5, 0).instanced(5, g);
      const head = new Kit().cyl(M.brass, .75, .75, 1.4, 0, 0, 0).cyl(M.chrome, .25, .25, 3, 0, 1.4, 0).instanced(5, g);
      return { sx, g, sh, con, head };
    });

    // ---- great gears that bite through the island's edge
    const GEARS = [[-1.0, 9], [1.0, 9], [-2.15, 12], [2.15, 12]].map(([a, r], i) => {   // angle from +z, radius
      const g = part(Math.sin(a) * 31, 0, Math.cos(a) * 31, 1, .1 + i * .05, 'unfold'); g.rotation.y = a;
      const wheel = new THREE.Group(); wheel.position.y = -r * .3; g.add(wheel);
      const k = new Kit(); k.add(i % 2 ? M.brass : M.paint, gearGeo(r, Math.round(r * 2.2), 1.8, .13, .74), 0, 0, 0);
      for (let s = 0; s < 3; s++) k.box(M.dark, r * 1.5, r * .13, 1.2, 0, 0, 0, 0, 0, s * Math.PI / 3);
      k.cyl(M.steel, r * .2, r * .2, 2.6, 0, 0, 0, Math.PI / 2);
      k.add(M.rust, new THREE.TorusGeometry(r * .86, .22, 6, 64), 0, 0, .9).add(M.brass, new THREE.TorusGeometry(r * .24, .2, 8, 32), 0, 0, 1.4);
      for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; k.rivets(M.steel, V(Math.cos(a) * r * .13, Math.sin(a) * r * .13, 1.32), V(0, 0, 0), 1, r * .028); }
      for (let s = 0; s < 6; s++) { const a = s * Math.PI / 3; k.rivets(M.steel, V(Math.cos(a) * r * .34, Math.sin(a) * r * .34, .62), V(Math.cos(a) * r * .68, Math.sin(a) * r * .68, .62), 3, r * .03); }
      k.build(wheel); ground(g, r * 1.8, 5, 0, 0);
      return { wheel, r, dir: i % 2 ? 1 : -1 };
    });

    // ---- chimneys on outriggers beyond the edge
    const CHIM = [[-37, -24, 46], [37, -24, 54], [-45, -8, 34]].map(([x, z, h], i) => {
      const g = part(x, 0, z, 1, .3 + i * .1), k = new Kit();
      k.box(M.dark, 11, 1.6, 11, 0, -.8, 0).beam(M.rust, V(0, -1.5, 0), V(-x * .4, -16, -z * .4), 1.4).beam(M.rust, V(0, -1, 0), V(-x * .35, -1, -z * .35), 1.6);
      k.cyl(M.brick, 2.6, 3.8, h, 0, h / 2, 0, 0, 0, 0, 20);
      for (const f of [.3, .62, .97]) k.add(M.dark, new THREE.TorusGeometry(3.8 - 1.2 * f + .1, .35, 6, 24), 0, h * f, 0, Math.PI / 2);
      k.add(M.rust, new THREE.TorusGeometry(2.75, .4, 8, 24), 0, h + .1, 0, Math.PI / 2).cyl(M.black, 2.4, 2.4, .2, 0, h + .05, 0);
      for (let y = 2; y < h - 2; y += 1.3) k.box(M.dark, 1.3, .16, .16, 0, y, 3.95 - 1.2 * y / h);                       // ladder rungs
      k.cable(M.black, [[0, h * .6, -3.2], [-Math.sign(x) * 3, h * .3, -4], [-Math.sign(x) * 7, 3, -1], [-Math.sign(x) * 9, -2, 2]], .35).build(g);
      return { g, x, z, h };
    });

    // ---- pistons under the island, pumping into the clouds
    const UNDER = part(0, 0, 0, 1, .2, 'unfold');
    const uSleeve = new Kit().cyl(M.dark, 2, 2, 12, 0, -6, 0).cyl(M.paint2, 2.3, 2.3, 1, 0, -12, 0).cyl(M.rust, 2.6, 2.6, 1.6, 0, -.6, 0).instanced(10, UNDER);
    const uRod = new Kit().cyl(M.chrome, 1.1, 1.1, 21.5, 0, 1.75, 0).cyl(M.steel, 2.4, 2, 3, 0, -10, 0).add(M.brass, new THREE.TorusGeometry(2.3, .25, 6, 20), 0, -11.4, 0, Math.PI / 2).instanced(10, UNDER);
    const uPos = Array.from({ length: 10 }, (_, i) => { const a = (i + .5) / 10 * TAU; return [Math.sin(a) * 27, Math.cos(a) * 27]; });
    uPos.forEach(([x, z], i) => put(uSleeve, i, x, -1.5, z)); dirty(uSleeve);

    // ---- gauges with the real spectrum, at the front corners: low, middle, high
    const faceTex = canvasTex(256, (g) => {
      g.fillStyle = '#e8dcbc'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#221c14';
      for (let i = 0; i <= 40; i++) { const a = Math.PI * (.75 + i / 40 * 1.5), r = i % 5 ? 102 : 90; g.lineWidth = i % 5 ? 2 : 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114); g.stroke(); }
      g.strokeStyle = '#a82a14'; g.lineWidth = 11; g.beginPath(); g.arc(128, 128, 120, Math.PI * 1.9, Math.PI * 2.25); g.stroke();
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(100,70,30,.16)'; g.fillRect(rnd(0, 256), rnd(0, 256), rnd(1, 7), rnd(1, 7)); }
    }, false);
    const face = new THREE.MeshStandardMaterial({ map: faceTex, emissive: 0xffd9a0, emissiveMap: faceTex, emissiveIntensity: .18, roughness: .35 });
    const needleGeo = new THREE.ExtrudeGeometry(new THREE.Shape([[-.05, -.45], [.05, -.45], [.07, 0], [.012, 1.15], [-.012, 1.15], [-.07, 0]].map(p => new THREE.Vector2(...p))), { depth: .05, bevelEnabled: false });
    const NEEDLES = [-1, 1].map(sx => {
      const g = part(sx * 19.5, 0, 16, 1, .4); g.rotation.y = -sx * .32; ground(g, 13, 5);
      const k = new Kit(); k.box(M.paint, 11.6, 5, .9, 0, 4.6, 0).box(M.dark, .8, 2.4, .8, -4.4, 1.1, 0).box(M.dark, .8, 2.4, .8, 4.4, 1.1, 0).box(M.paint2, 12.2, .5, 1.3, 0, 7.3, 0)
        .rivets(M.steel, V(-5.4, 2.5, .46), V(5.4, 2.5, .46), 16, .14).rivets(M.steel, V(-5.4, 6.7, .46), V(5.4, 6.7, .46), 16, .14)
        .cable(M.black, [[-4.8, 2.2, -.5], [-5.8, .7, -1.4], [-7, .25, -4], [-6, .25, -8]], .22).cable(M.black, [[3, 2.2, -.5], [2, .5, -2], [-1, .25, -3]], .16);
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 3.7;
        k.add(face, new THREE.CircleGeometry(1.55, 40), x, 4.6, .5).add(M.brass, new THREE.TorusGeometry(1.65, .22, 10, 48), x, 4.6, .55).cyl(M.brass, .2, .2, .4, x, 4.6, .7, Math.PI / 2);
      }
      k.build(g);
      const n = new THREE.InstancedMesh(needleGeo, new THREE.MeshStandardMaterial({ color: 0x8a1c0c, roughness: .4, metalness: .3 }), 3); n.frustumCulled = false; g.add(n);
      return n;
    });
    const needle = new Float32Array(6), EDGE = [1, 5, 14, 40, 100, 210, 420];

    // ---- stufe 2 · gantry crane along the right flank (across the back it stood in front of the LED wall)
    const crane = part(54, 0, -8, 2, 0), gantry = new THREE.Group(); gantry.rotation.y = Math.PI / 2; gantry.scale.setScalar(.82); crane.add(gantry);
    {
      const k = new Kit();
      for (const x of [-33, 33]) {
        for (const dz of [-3, 3]) k.beam(M.paint2, V(x, -2, dz * 1.6), V(x, 56, dz * .6), 1.1);
        for (let y = 4; y < 52; y += 8) k.beam(M.paint2, V(x, y, -4.6 + y * .05), V(x, y + 8, 4.2 - y * .05), .45).beam(M.paint2, V(x, y, 4.6 - y * .05), V(x, y + 8, -4.2 + y * .05), .45);
        k.box(M.dark, 7, 2, 11, x, -1, 0).beam(M.rust, V(x, -1, 0), V(x * .6, -16, -30), 1.2);
      }
      for (const dz of [-2, 2]) {
        k.box(M.paint2, 76, .9, .9, 0, 56, dz).box(M.paint2, 76, .9, .9, 0, 51.5, dz);
        for (let x = -36; x < 36; x += 6) k.beam(M.paint2, V(x, 51.5, dz), V(x + 3, 56, dz), .4).beam(M.paint2, V(x + 3, 56, dz), V(x + 6, 51.5, dz), .4);
      }
      ground(gantry, 11, 15, -33, 0); ground(gantry, 11, 15, 33, 0);
      for (const x of [-33, 33]) for (const dz of [-2, 2]) k.rivets(M.steel, V(x - 3, 53.8, dz + .5), V(x + 3, 53.8, dz + .5), 6, .25);
      k.build(gantry);
    }
    const trolley = new THREE.Group(); gantry.add(trolley);
    new Kit().box(M.paint, 6, 2.2, 5.6, 0, 50.2, 0).cyl(M.black, .12, .12, 5, -1.4, 46.6, 0).cyl(M.black, .12, .12, 5, 1.4, 46.6, 0)
      .cyl(M.rust, 2.3, 1.9, 4, 0, 42.4, 0, 0, 0, 0, 18).add(glowA, new THREE.CircleGeometry(2.05, 20), 0, 44.45, 0, -Math.PI / 2).build(trolley);

    // ---- stufe 2 · turbine on the left, boiler with its wheel on the right
    const tur = part(-47, 0, -30, 2, .2); tur.rotation.y = .45; ground(tur, 20, 15);
    const rotor = new THREE.Group(); rotor.position.y = 17; tur.add(rotor);
    {
      const k = new Kit();
      k.box(M.dark, 16, 2, 12, 0, -1, 0).box(M.paint, 6, 8, 7, -8, 4, -1).box(M.paint, 6, 8, 7, 8, 4, -1)
       .add(M.paint, new THREE.TorusGeometry(13, 1.8, 10, 48), 0, 17, 0).add(M.brass, new THREE.TorusGeometry(11.2, .35, 6, 48), 0, 17, 1.8)
       .beam(M.rust, V(0, -1.5, 0), V(20, -18, 12), 1.6);
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; k.cyl(M.steel, .45, .45, .8, Math.cos(a) * 13, 17 + Math.sin(a) * 13, 1.9, Math.PI / 2, 0, 0, 8); }
      k.build(tur);
      const r = new Kit();
      for (let i = 0; i < 14; i++) { const g = new THREE.BoxGeometry(2.8, 7.6, .35); g.rotateY(.6); g.translate(0, 6.6, 0); g.rotateZ(i / 14 * TAU); r.add(M.steel, g); }
      r.cyl(M.brass, 3, 3.6, 3, 0, 0, 0, Math.PI / 2, 0, 0, 20).add(M.paint2, new THREE.TorusGeometry(4.2, .3, 6, 40), 0, 0, 1.4).build(rotor);
    }
    const boil = part(46, 0, -20, 2, .35); ground(boil, 17, 17);
    new Kit().box(M.dark, 13, 2, 13, 0, -1, 0).cyl(M.rust, 5.5, 5.5, 16, 0, 8, 0, 0, 0, 0, 24).add(M.rust, new THREE.SphereGeometry(5.5, 24, 8, 0, TAU, 0, Math.PI / 2), 0, 16, 0)
      .add(M.paint2, new THREE.TorusGeometry(5.6, .35, 6, 32), 0, 4, 0, Math.PI / 2).add(M.paint2, new THREE.TorusGeometry(5.6, .35, 6, 32), 0, 12, 0, Math.PI / 2)
      .cyl(M.dark, .8, .8, 12, 0, 26, 0).cyl(M.brass, .5, .5, 22, -5.8, 10, 2).cable(M.black, [[-3, 17, 4], [-10, 14, 7], [-17, 3, 8], [-21, .4, 12]], .4).rivets(M.steel, V(-3, 5.2, 4.95), V(3, 5.2, 4.95), 8, .25, V(0, 0, 1)).beam(M.rust, V(0, -1.5, 0), V(-20, -18, 8), 1.6).build(boil);

    // ---- stufe 2 · two robot arms at the front sides
    const ARMS = [-1, 1].map(sx => {
      const g = part(sx * 26, 0, 13, 2, .45); ground(g, 8, 8);
      const base = new THREE.Group(), sh = new THREE.Group(), el = new THREE.Group(), wr = new THREE.Group();
      new Kit().cyl(M.dark, 1.8, 2.2, 1.6, 0, .8, 0).cyl(M.paint2, 1.2, 1.5, 2.4, 0, 2.8, 0).build(base);
      sh.position.y = 4; el.position.y = 6; wr.position.y = 5;
      new Kit().cyl(M.dark, 1, 1, 2.2, 0, 0, 0, Math.PI / 2).box(M.paint2, 1.3, 6, 1.2, 0, 3, 0).build(sh);
      new Kit().cyl(M.dark, .85, .85, 1.8, 0, 0, 0, Math.PI / 2).box(M.paint2, 1.1, 5, 1, 0, 2.5, 0).build(el);
      new Kit().cyl(M.dark, .6, .6, 1.3, 0, 0, 0, Math.PI / 2).box(M.steel, .3, 1.8, .4, -.5, 1, 0).box(M.steel, .3, 1.8, .4, .5, 1, 0).build(wr);
      el.add(wr); sh.add(el); base.add(sh); g.add(base);
      return { sx, base, sh, el, wr };
    });

    // ---- stufe 3 · the surprise: a machine sun, a giant toothed wheel rising behind the LED wall (the wall is at z -125)
    const sun = part(0, 40, -134, 3, 0, 'sun');
    const sunA = new THREE.Group(), sunB = new THREE.Group(); sun.add(sunA, sunB);
    new Kit().add(M.brass, gearGeo(72, 44, 3, .09, .9)).add(M.rust, new THREE.TorusGeometry(67, .9, 8, 128), 0, 0, 2).build(sunA);
    {
      const k = new Kit(); k.add(M.paint, gearGeo(84, 72, 1.6, .045, .955), 0, 0, -3);
      for (let i = 0; i < 16; i++) { const g = new THREE.BoxGeometry(3, 24, 1.6); g.translate(0, 77, -1); g.rotateZ(i / 16 * TAU); k.add(M.dark, g); }
      k.add(glowA, new THREE.TorusGeometry(81.5, .35, 6, 128), 0, 0, -1).build(sunB);
    }

    // ---- a few enamel lamps on the machines
    const lampBulb = new THREE.MeshBasicMaterial({ color: 0xffb860 });
    const LAMPEN = [];
    for (const [x, y, z, d] of [[-23.5, 19.6, 2.6, .05], [23.5, 19.6, 2.6, .1], [-37, 14, -19.6, .3], [37, 14, -19.6, .35]]) {
      const g = part(x, 0, z, 1, d); LAMPEN.push(g);
      new Kit().beam(M.dark, V(0, y + .9, -1.6), V(0, y + .9, 0), .22).add(M.paint2, new THREE.ConeGeometry(1.2, 1, 20, 1, true), 0, y + .4, 0).add(lampBulb, new THREE.SphereGeometry(.45, 12, 8), 0, y, 0).build(g);
    }

    // ---- the one lamp of the break, hanging from its own crooked post left of the booth
    const post = part(-12, 0, 7, 1, .5);
    new Kit().cyl(M.dark, .25, .35, 11, 0, 5.5, 0).beam(M.dark, V(0, 11, 0), V(3, 11.6, 0), .3).build(post);
    const swing = new THREE.Group(); swing.position.set(3, 11.6, 0); post.add(swing);
    new Kit().cyl(M.black, .05, .05, 2.4, 0, -1.2, 0).add(M.paint2, new THREE.ConeGeometry(1.1, .9, 16, 1, true), 0, -2.7, 0).build(swing);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc070 })); bulb.position.y = -3.1; swing.add(bulb);
    lamp = new THREE.PointLight(0xffa04a, 0, 34, 1.3); lamp.position.set(-9, 7.6, 7); island.add(lamp);

    // what stages one to three add is remembered, so a probe can count its triangles and draw calls
    const alt = new Set(); for (const o of [root, island]) o.traverse(x => alt.add(x));
    window.MASCH_TEILE?.licht({ Kit, M, part, ground, canvasTex });

    const anlage = window.MASCH_TEILE?.anlage({ Kit, M, part, PRESS, sparks, steam });

    const kleinzeug = window.MASCH_TEILE?.details({ Kit, M, part, ground, canvasTex, PRESS });

    const unten = window.MASCH_TEILE?.distrikt({ part, steam, tex: M.brick.map });
    const neu = []; for (const o of [root, island]) o.traverse(x => { if (!alt.has(x) && !x.isLight) neu.push(x); });

    // ---- the score
    const run = [0, 0, 0, 0, 0];   // presses, pistons, shafts and gears, arms, turbine and crane
    let ventilWar = 0;
    const lead = [1, 0, 0];        // who carries the beat: presses, pistons, shafts (one at a time, changes with the phrase)
    let turb = 0, gearA = 0, shaftA = 0, buildSpan = 4, prevSec = '', quietness = 0, warmth = 0, craneA = 0;
    const sz = new THREE.Vector2();
    onDrop = () => { anlage?.loslassen(); for (const h of CHIM) for (let i = 0; i < 9; i++) steam.emit(h.x, h.h, h.z, rnd(-3, 3), rnd(4, 9), rnd(-3, 3), rnd(3, 5), rnd(4, 7), .34); };

    update = (t, dt, k, stufe) => {
      const S = window.STREAM, st = S.st, beat = S.beat(), toDrop = S.toDrop();
      const sec = !st.kick ? (st.art === 'aufbau' || toDrop <= 4 ? 'build' : 'break') : A.section === 'drop' ? 'drop' : 'normal';
      if (sec !== prevSec) { if (sec === 'build') buildSpan = isFinite(toDrop) ? Math.max(1, toDrop) : 8; prevSec = sec; }
      const build = sec === 'build' ? (isFinite(toDrop) ? clamp(1 - toDrop / buildSpan, 0, 1) : A.intensity) : 0;
      for (let i = 0; i < 5; i++) {
        const want = sec === 'break' ? 0 : sec === 'build' ? (build > [.62, .4, .08, .52, .22][i] ? 1 : 0) : 1;
        run[i] = damp(run[i], want, want > run[i] ? 3 : 1.2, dt);
      }
      const all = (run[0] + run[1] + run[2] + run[3] + run[4]) / 5; quietness = 1 - all;
      const carrier = sec === 'drop' ? 0 : Math.floor(beat / 32) % 3;
      for (let i = 0; i < 3; i++) lead[i] = damp(lead[i], i === carrier ? 1 : 0, 1.4, dt);

      // chapter colours, as old paint
      const F = UMBAU.farben;
      M.paint.color.copy(F.b).lerp(cT.set(0x5d665f), .5).multiplyScalar(.85); M.paint2.color.copy(F.a).lerp(cT.set(0x6d5a48), .4).multiplyScalar(.8);
      warmth = damp(warmth, sec === 'break' ? .25 : sec === 'build' ? .35 + .5 * build : sec === 'drop' ? 1 : .7, .45, dt);
      lampBulb.color.setRGB(1, .66, .3).multiplyScalar(.25 + 1.3 * warmth);
      glowA.color.copy(F.a).multiplyScalar((.25 + .65 * warmth) * (1 + .8 * GV.ofen));

      // grow out of the ground, stage by stage
      for (const p of PARTS) {
        p.p = damp(p.p, stufe >= p.stufe ? 1 : 0, .9, dt);
        const q = clamp(k * 1.7 - p.delay * 1.2, 0, 1) * p.p, e = q * q * (3 - 2 * q);
        p.g.visible = e > .002;
        if (!p.g.visible) continue;
        if (p.how === 'unfold') p.g.scale.setScalar(e);
        else if (p.how === 'sun') { p.g.scale.setScalar(.45 + .55 * e); p.g.position.y = p.y - 150 * (1 - e); }
        else p.g.scale.set(.4 + .6 * e, e, .4 + .6 * e);
      }

      // the press line, gear train, flywheel, whistles: 16m-maschinen-teile
      const ruck = anlage?.step(dt, { beat, bpm: S.bpm, kick: st.kick !== false, run: run[0], build, sec, k }) || 0;
      kleinzeug?.(dt, beat, sec, build, ruck);
      unten?.(dt, beat);
      for (const g of LAMPEN) g.position.y = -.22 * ruck;   // the enamel lamps feel the blow

      // piston row: a long wave on the sixteenths when it carries, otherwise a slow breathing
      const s16 = beat * 4;
      for (let i = 0; i < 16; i++) {
        const since = frac((s16 - i) / 16) * 16, wave = since < 3 ? smooth(since, 0, 3) : 1 - smooth(since, 3, 11);
        const calm = .25 + .2 * Math.sin(beat / 16 * TAU + i * .4);
        pH[i] = damp(pH[i], (wave * lead[1] + calm * (1 - lead[1])) * run[1], 14, dt);
        const y = 5.56 + Math.min(1, pH[i] + .55 * KOLBEN[i]) * 2.6;
        put(rods, i, px(i), y, 0); put([caps], i, px(i), y + .72, 0);
      }
      dirty(rods); caps.instanceMatrix.needsUpdate = true;

      // crankshafts: one turn per bar, pushing with the beat, when they carry; else one turn in four bars
      const push = 1 + lead[2] * .45 * Math.cos(frac(beat) * TAU);
      shaftA += dt * S.bpm / 240 * TAU * run[2] * (.25 + .75 * lead[2]) * push;
      gearA += dt * S.bpm / 240 * TAU * run[2] * .5;
      for (const s of SHAFTS) {
        s.sh.rotation.z = -s.sx * shaftA;
        for (let i = 0; i < 5; i++) {
          const a = i * TAU / 5 - s.sh.rotation.z, x = Math.sin(a) * 1.3, y = 3.4 + Math.cos(a) * 1.3, z = (i - 2) * 3.4, L = 4.4, hy = y + Math.sqrt(L * L - x * x);
          put(s.con, i, x, y, z, 0, 0, Math.atan2(x, hy - y), 1, L, 1); put(s.head, i, 0, hy, z);
        }
        dirty(s.con); dirty(s.head);
      }
      for (const g of GEARS) g.wheel.rotation.z = g.dir * gearA * .25 * 9 / g.r;

      // the pistons under the island, one stroke in two bars
      for (let i = 0; i < 10; i++) { const x = uPos[i][0], z = uPos[i][1], e = .5 - .5 * Math.cos(beat / 8 * TAU + i * TAU / 5); put(uRod, i, x, -14 - e * 6 * run[1] - i % 3 * 2, z); }
      dirty(uRod);

      // gauges
      for (let i = 0; i < 6; i++) {
        let s = 0; for (let j = EDGE[i]; j < EDGE[i + 1]; j++) s += freq[j];
        needle[i] = damp(needle[i], clamp(s / (EDGE[i + 1] - EDGE[i]) / 235, 0, 1), 7, dt);
        put([NEEDLES[i < 3 ? 0 : 1]], i % 3, (i % 3 - 1) * 3.7, 4.6, .68, 0, 0, 2.3 - Math.min(1, needle[i] * (1 - .6 * ZEIGER[i]) + .9 * ZEIGER[i]) * 4.6);
      }
      for (const n of NEEDLES) n.instanceMatrix.needsUpdate = true;

      // crane: one slow crossing per two phrases
      craneA = damp(craneA, sec === 'break' ? 0 : 1, .8, dt);
      trolley.position.x += (Math.sin(beat / 128 * TAU) * 26 - trolley.position.x) * Math.min(1, dt * craneA);

      // turbine spins up through the build; arms move deliberately, a new pose every two bars
      turb = damp(turb, sec === 'break' ? 0 : sec === 'build' ? .1 + build * build * .9 : sec === 'drop' ? .8 : .25 * run[4], .7, dt);
      rotor.rotation.z -= dt * turb;
      for (const a of ARMS) {
        const n = Math.floor(beat / 8) + (a.sx > 0 ? 1 : 0), h = x => frac(Math.sin(x * 12.9898) * 43758.5);
        a.base.rotation.y = damp(a.base.rotation.y, a.sx * -Math.PI / 2 + (h(n) - .5) * 2.2 * run[3], 1.6, dt);
        a.sh.rotation.z = damp(a.sh.rotation.z, .15 + h(n + 7) * .5, 1.4 * run[3], dt);
        a.el.rotation.z = damp(a.el.rotation.z, .8 + h(n + 3) * .8, 1.8 * run[3], dt);
        a.wr.rotation.z = damp(a.wr.rotation.z, .4 + h(n + 5) * .7, 2.4 * run[3], dt);
      }

      // the machine sun turns a tooth on every beat
      sunA.rotation.z += dt * .04 * all;
      sunB.rotation.z -= dt * .03 * all;

      // a snare hit opens the valves at the presses
      if (GV.ventil > .3 && ventilWar <= .3 && k > .8) for (const p of PRESS) for (let n = 0; n < 6; n++) steam.emit(p.x + (n % 2 ? 6 : -6), 2.5, 1.5, (n % 2 ? 1 : -1) * rnd(2, 5), rnd(2, 5), rnd(0, 2), rnd(.8, 1.4), rnd(1.6, 2.6), .3);
      ventilWar = GV.ventil;

      // steam from the chimneys and valves, the lamp of the break
      for (const h of CHIM) if (h.g.visible && Math.random() < dt * (2.5 + 3 * build)) steam.emit(h.x + rnd(-1, 1), h.h * h.g.scale.y, h.z + rnd(-1, 1), rnd(-.5, 1.8), rnd(3, 6), rnd(-1, 1), rnd(3, 5.5), rnd(3, 5), .34);
      for (const p of PRESS) { if (Math.random() < dt * quietness * 4 * k) steam.emit(p.x, 3, p.z, rnd(-.6, .6), rnd(1.5, 3.5), rnd(-.6, .6), rnd(2, 4), rnd(1.4, 2.6), .28); }
      swing.rotation.z = Math.sin(t * 1.55) * (.03 + quietness * .2) + ruck * .05 * Math.sin(t * 23);
      lamp.intensity = k * (15 + quietness * 110);
      bulb.material.color.setRGB(1, .72, .4).multiplyScalar(.6 + quietness * 1.4);

      renderer.getDrawingBufferSize(sz); PX.value = sz.y / (2 * Math.tan(camera.fov * Math.PI / 360));
      sparks.step(dt, 30, .7, -.5); steam.step(dt, -.5, .45, 2.8);
    };
    window.MASCHINEN = { neu, state: () => ({ presse: anlage?.zustand(), carrier: lead.map(x => +x.toFixed(1)), run: run.map(x => +x.toFixed(2)), stufe: UMBAU.stufe, parts: PARTS.filter(p => p.g.visible).length }) };
  };

  // test only: ?mcam=x,y,z,lx,ly,lz;… holds the camera (the next view every 4 bars), so the set can be judged without the director
  const views = new URLSearchParams(location.search).get('mcam')?.split(';').map(v => v.split(',').map(Number));
  if (views) {
    let last = -1;
    const fn = (p, l) => { const v = views[Math.max(0, last)]; p.set(v[0], v[1], v[2]); l.set(v[3], v[4], v[5]); };
    updaters.push(() => { const i = Math.floor((STREAM.bar() - 1) / 4) % views.length; camMode = 'shot'; REGIE.camFn = fn; if (i !== last) { last = i; REGIE.camCut = true; } });
  }
  const forced = +new URLSearchParams(location.search).get('stufe');   // ?stufe=3 shows a later step at once
  UMBAU.reg('maschinen', {
    bau,
    update: (t, dt, k, stufe) => update(t, dt, k, forced || stufe),
    drop: () => onDrop(),
    ende: () => { if (lamp) lamp.intensity = 0; },
  });
}
