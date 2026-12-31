// Cypher Vision · 13c-uw-boote (classic script, part of the under-water world: loaded after 13b-uw-leben)
// Whales and dolphins, submarines and torpedoes, the vortex. Shares the world's handles through window.__unterwasser._L.
{
  const L = window.__unterwasser._L;
  const {
    BAR, BUB, fishGeo, fishMat, FM, FS, orient, POI, pressure, rnd, SEABED, sideGeo, skin, SPECIES, tmpV, UW, V, VORT, WU
  } = L;

  // ---- whales and dolphins: a humpback high over the stage, a dark shape against the bright surface; a pod of dolphins in fast arcs
  const CET = {};
  {
    const wMat = fishMat('whale', SPECIES.whale.mat), dMat = fishMat('dolphin', SPECIES.dolphin.mat);
    CET.whale = new THREE.InstancedMesh(fishGeo(SPECIES.whale.geo), wMat, 1); CET.whale.frustumCulled = false; CET.whale.visible = false; scene.add(CET.whale);
    CET.pod = new THREE.InstancedMesh(fishGeo(SPECIES.dolphin.geo), dMat, 4); CET.pod.frustumCulled = false; CET.pod.visible = false; scene.add(CET.pod);
    skin('whale', 'fisch_buckelwal_mj.png', sideGeo, { geo: { res: 160, w: .85, pow: .45, flukes: true, fan: .17 } }, () => [CET.whale]);   // the pictures (13b), the lofted bodies until they load
    skin('dolphin', 'fisch_delfin_mj.png', sideGeo, { geo: { res: 128, w: .8, pow: .45, flukes: true, fan: .13 } }, () => [CET.pod]);
    CET.w = { on: false, p: V(), v: V(), dir: V(), t0: 0, len: 0, start: V(), sc: 72 };
    CET.d = { on: false, t0: 0, dur: 0, p0: V(), dir: V(), list: Array.from({ length: 4 }, (_, i) => ({ off: V(rnd(-5, 5), rnd(-3, 3), i * -7 + rnd(-2, 2)), p: V(), v: V(), ph: i * .9, sc: rnd(9, 11) })) };
    CET.nextDol = 0; CET.nextWhale = 0;
    CET.whaleGo = (near) => {
      const w = CET.w, sg = Math.random() < .5 ? -1 : 1;
      w.dir.set(sg, 0, rnd(-.2, .2)).normalize(); w.start.set(0, rnd(128, 150), rnd(-70, 20)).addScaledVector(w.dir, near ? -230 : -330);
      w.len = near ? 480 : 660; w.t0 = clock.elapsedTime; w.on = true; CET.whale.visible = true;
    };
    CET.podGo = () => {
      const d = CET.d, fwd = camera.getWorldDirection(V()); fwd.y = 0; fwd.normalize();
      const right = V().crossVectors(fwd, V(0, 1, 0)), side = Math.random() < .5 ? -1 : 1, D = rnd(50, 80);
      d.p0.copy(camera.position).addScaledVector(fwd, D).addScaledVector(right, -side * 170); d.p0.y = Math.max(camera.position.y + rnd(0, 18), SEABED + 22);
      d.dir.copy(right).multiplyScalar(side).addScaledVector(fwd, rnd(-.25, .1)).normalize();
      d.t0 = clock.elapsedTime; d.dur = 340 / 27; d.on = true; CET.pod.visible = true;
    };
    CET.update = (t, dt) => {
      const w = CET.w;
      if (w.on) {
        const age = t - w.t0, s = age * 8.5;
        if (s > w.len) { w.on = false; CET.whale.visible = false; WU.uWhale.value.w = 0; }
        else {
          w.p.copy(w.start).addScaledVector(w.dir, s); w.p.y += Math.sin(age * .25) * 3;
          w.v.copy(w.dir).multiplyScalar(8.5); w.v.y = Math.cos(age * .25) * .75;
          CET.whale.setMatrixAt(0, FM.compose(w.p, orient(w, dt, .4), FS.setScalar(w.sc))); CET.whale.instanceMatrix.needsUpdate = true;
          WU.uWhale.value.set(w.p.x, w.p.z, 38, Math.min(1, s / 60, (w.len - s) / 60));
        }
      }
      const d = CET.d;
      if (d.on) {
        const age = t - d.t0;
        if (age > d.dur) { d.on = false; CET.pod.visible = false; }
        else d.list.forEach((f, i) => {
          const q = age * 27 + f.off.z;
          const prev = tmpV.copy(f.p);
          f.p.copy(d.p0).addScaledVector(d.dir, q);
          f.p.x += f.off.x * d.dir.z; f.p.z -= f.off.x * d.dir.x;
          f.p.y += f.off.y + Math.sin(age * 2.1 + f.ph) * 7;
          f.v.subVectors(f.p, prev).divideScalar(Math.max(dt, .001)); if (age < .05) f.v.copy(d.dir).multiplyScalar(27);
          CET.pod.setMatrixAt(i, FM.compose(f.p, orient(f, dt, .3), FS.setScalar(f.sc)));
        });
        CET.pod.instanceMatrix.needsUpdate = true;
      }
    };
  }

  // ---- submarines: a hull with sail, planes and a turning screw, a searchlight cone in the water, navigation lights; torpedoes
  const SUBS = { list: [], nextAuto: 0, torps: [], fx: [],
    lanes: [{ p: V(0, 72, -240), d: V(1, 0, 0) }, { p: V(0, 66, 150), d: V(1, 0, 0) }, { p: V(0, 98, -30), d: V(1, 0, .28).normalize() }, { p: V(0, 34, -270), d: V(1, 0, -.12).normalize() }] };
  {
    const L = 46, R = 3.4;
    const prof = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, r = t < .32 ? R * (.1 + .9 * Math.pow(Math.sin(t / .32 * Math.PI / 2), .9)) : t > .86 ? R * Math.sqrt(Math.max(0, 1 - ((t - .86) / .14) ** 2)) : R;
      prof.push(new THREE.Vector2(Math.max(r, .001), -L / 2 + t * L));
    }
    const hullGeo = new THREE.LatheGeometry(prof, 36); hullGeo.rotateX(Math.PI / 2);    // the bow towards +z
    // the sail in plan view: a rounded nose, a long tapering back (a teardrop, not a box)
    const sh = new THREE.Shape(); sh.moveTo(0, 2.6);
    sh.bezierCurveTo(.95, 2.6, 1.0, 1.4, .95, .4); sh.bezierCurveTo(.85, -1.6, .35, -3.4, 0, -3.6);
    sh.bezierCurveTo(-.35, -3.4, -.85, -1.6, -.95, .4); sh.bezierCurveTo(-1.0, 1.4, -.95, 2.6, 0, 2.6);
    const sailGeo = new THREE.ExtrudeGeometry(sh, { depth: 4.4, bevelEnabled: true, bevelSize: .25, bevelThickness: .25, bevelSegments: 3, curveSegments: 24 }); sailGeo.rotateX(-Math.PI / 2); sailGeo.rotateY(Math.PI);   // the rounded nose forward
    // the hull skin (textures and detail for the submarines): drawn once on a canvas
    // in the lathe's uv (u round, v along; 21 × 46 m): anechoic rubber tiles ~.6 m, each its own shade, a few missing (bare steel
    // under them), plate seams every 7.5 m, limber holes in a band low on both flanks, streaks of rust and growth running aft.
    // The normal map comes from a blurred height (no binary bump: that made NaN normals and black boxes, 14d 2026-10-18)
    const skinTex = (() => {
      const W = 1024, H = 2048, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const c = cv.getContext('2d'), hc = document.createElement('canvas'); hc.width = W; hc.height = H; const h = hc.getContext('2d');
      c.fillStyle = '#2c3438'; c.fillRect(0, 0, W, H); h.fillStyle = '#000'; h.fillRect(0, 0, W, H);
      const tw = W / 36, th = H / 77;
      for (let j = 0; j < 77; j++) for (let i = 0; i < 36; i++) {
        const x = i * tw + (j % 2) * tw * .5, y = j * th, miss = Math.random() < .025;
        const l = miss ? 58 + Math.random() * 16 : 40 + Math.random() * 12;
        c.fillStyle = miss ? `rgb(${l + 6},${l},${l - 8})` : `rgb(${l - 3},${l + 2},${l + 4})`;
        c.fillRect(x + 1.5, y + 1.5, tw - 3, th - 3); if (x + tw > W) c.fillRect(x - W + 1.5, y + 1.5, tw - 3, th - 3);
        h.fillStyle = miss ? '#202020' : '#b0b0b0'; h.fillRect(x + 2, y + 2, tw - 4, th - 4); if (x + tw > W) h.fillRect(x - W + 2, y + 2, tw - 4, th - 4);
      }
      for (let z = 7.5; z < 46; z += 7.5) { const y = H * z / 46; c.fillStyle = '#15191b'; c.fillRect(0, y - 3, W, 6); h.fillStyle = '#000'; h.fillRect(0, y - 4, W, 8); }
      for (const u0 of [.36, .64]) for (let y = H * .14; y < H * .8; y += 22) {             // limber holes: dark slots low on the flanks
        c.fillStyle = '#07090a'; c.fillRect(W * u0 - 5, y, 10, 13); h.fillStyle = '#000'; h.fillRect(W * u0 - 6, y - 1, 12, 15);
      }
      for (let k = 0; k < 90; k++) {                                                          // streaks running aft (towards v 0)
        const x = Math.random() * W, y = Math.random() * H, len = 60 + Math.random() * 380, rust = Math.random() < .55;
        const g = c.createLinearGradient(x, y, x, y - len);
        g.addColorStop(0, rust ? 'rgba(120,70,40,.35)' : 'rgba(70,90,60,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x - 2 - Math.random() * 6, y - len, 4 + Math.random() * 10, len);
      }
      h.filter = 'blur(1.5px)'; h.drawImage(hc, 0, 0); h.filter = 'none';
      const hd = h.getImageData(0, 0, W, H).data, nd = new ImageData(W, H), n = nd.data, at = (x, y) => hd[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const dx = (at(x + 1, y) - at(x - 1, y)) * 1.6, dy = (at(x, y + 1) - at(x, y - 1)) * 1.6, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
        n[o] = (-dx / l * .5 + .5) * 255; n[o + 1] = (dy / l * .5 + .5) * 255; n[o + 2] = (1 / l * .5 + .5) * 255; n[o + 3] = 255;
      }
      const ncv = document.createElement('canvas'); ncv.width = W; ncv.height = H; ncv.getContext('2d').putImageData(nd, 0, 0);
      const d = new THREE.CanvasTexture(cv), nm = new THREE.CanvasTexture(ncv);
      d.colorSpace = THREE.SRGBColorSpace; for (const t of [d, nm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
      return { d, nm };
    })();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: skinTex.d, normalMap: skinTex.nm, normalScale: new THREE.Vector2(.9, .9), metalness: .25, roughness: .55, emissive: 0x0b1a20, emissiveIntensity: .6 });   // a faint own glow: the tiles read in the night water
    hullMat.onBeforeCompile = shd => {
      shd.vertexShader = 'varying vec3 vSL;\n' + shd.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSL = position;');
      shd.fragmentShader = 'varying vec3 vSL;\n' + shd.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        {                                                                       // growth along the keel (tiles and seams: the canvas skin)
          float keel = smoothstep(-1., -3.2, vSL.y);
          float streak = .5 + .5 * sin(vSL.z * 2.3 + sin(vSL.z * .7) * 3.);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24,.26,.2), keel * (.4 + .3 * streak)); }`);
    };
    hullMat.customProgramCacheKey = () => 'uw-subhull';
    const sailD = skinTex.d.clone(), sailN = skinTex.nm.clone(); for (const t of [sailD, sailN]) { t.repeat.set(1 / 21, 1 / 46); t.needsUpdate = true; }
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: sailD, normalMap: sailN, normalScale: new THREE.Vector2(.9, .9), metalness: .25, roughness: .62 });
    const finMat = new THREE.MeshStandardMaterial({ color: 0x2c3236, metalness: .4, roughness: .55, map: sailD, normalMap: sailN });
    // details: masts on the sail, a hatch, a shroud round the screw, portholes and an LED band on both flanks (they pulse on the
    // kick, the band in the stage's cyan), the boat's mark on the sail
    const glowMatS = new THREE.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: 1, fog: false, toneMapped: false });
    const portMat = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, fog: false, toneMapped: false });
    const mastGeo = new THREE.CylinderGeometry(.13, .16, 1, 8), portGeo = new THREE.CircleGeometry(.24, 14);
    const markTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
      c.font = 'bold 84px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(220,230,235,.85)'; c.fillText('CV', 128, 66);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    Object.assign(SUBS, { glowMatS, portMat });
    const markMat = new THREE.MeshBasicMaterial({ map: markTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const coneGeo = new THREE.CylinderGeometry(.45, 15, 80, 24, 1, true); coneGeo.translate(0, -40, 0);
    const torpGeo = new THREE.LatheGeometry([[.001, -2.8], [.12, -2.75], [.27, -2.3], [.27, 2.1], [.22, 2.55], [.1, 2.78], [.001, 2.8]].map(([r, y]) => new THREE.Vector2(r, y)), 14); torpGeo.rotateX(Math.PI / 2);
    const torpMat = new THREE.MeshStandardMaterial({ color: 0x4a5258, metalness: .6, roughness: .4 });
    const sprite = (col, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); sp.scale.setScalar(s); return sp; };
    for (let n = 0; n < 3; n++) {
      const g = new THREE.Group(); g.visible = false; g.rotation.order = 'YXZ';
      g.add(new THREE.Mesh(hullGeo, hullMat));
      const sail = new THREE.Mesh(sailGeo, sailMat); sail.position.set(0, R * .75, L * .17); g.add(sail);
      const sp = new THREE.Mesh(new THREE.BoxGeometry(7.2, .16, 1.5), finMat); sp.position.set(0, R + 2.4, L * .17 + .9); g.add(sp);
      const hp = new THREE.Mesh(new THREE.BoxGeometry(10, .2, 2.4), finMat); hp.position.set(0, 0, -L / 2 + 4.5); g.add(hp);
      const vp = new THREE.Mesh(new THREE.BoxGeometry(.2, 9, 2.4), finMat); vp.position.copy(hp.position); g.add(vp);
      const prop = new THREE.Group(); prop.position.set(0, 0, -L / 2 - .3); g.add(prop);
      const shroud = new THREE.Mesh(new THREE.TorusGeometry(2.25, .32, 10, 32), finMat); shroud.position.copy(prop.position); g.add(shroud);
      for (const [x, hgt, z] of [[0, 3.2, L * .17 + 1.2], [.55, 2.4, L * .17 - .1], [-.5, 1.7, L * .17 - .9]]) {   // periscope, masts
        const m = new THREE.Mesh(mastGeo, finMat); m.scale.y = hgt; m.position.set(x, R * .75 + 4.5 + hgt / 2, z); g.add(m);   // from inside the sail roof (its top is at R·.75 + 4.65), not floating over it
      }
      const hatch = new THREE.Mesh(new THREE.CylinderGeometry(.7, .75, .18, 16), finMat); hatch.position.set(0, R + .02, L * .17 - 7); g.add(hatch);
      const leds = [], ports = [];
      for (const sx of [-1, 1]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(.07, .09, L * .62), glowMatS); band.position.set(sx * (R + .02), -.35, -1.5); g.add(band); leds.push(band);
        for (let k = 0; k < 9; k++) {
          const pm = new THREE.Mesh(portGeo, portMat); pm.position.set(sx * (Math.sqrt(R * R - .81) + .04), .9, L * .3 - k * 3.1);
          pm.rotation.y = sx * Math.PI / 2; pm.rotation.x = 0; g.add(pm); ports.push(pm);
        }
        const mk = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), markMat); mk.position.set(sx * 1.25, R + 2.3, L * .17 - .4); mk.rotation.y = sx * Math.PI / 2; g.add(mk);
      }
      for (let b = 0; b < 7; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(.18, 1.9, .6), finMat); bl.position.y = 1; bl.rotation.y = .5; const arm = new THREE.Group(); arm.rotation.z = b / 7 * 6.283; arm.add(bl); prop.add(arm); }
      const coneMat = new THREE.ShaderMaterial({
        uniforms: { ...U, ...WU, uI: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
        vertexShader: `varying vec2 vUv; varying vec3 vN, vV, vW;
          void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: GLSL_NOISE + `uniform float uTime, uI, uFogD; uniform vec3 uCam; varying vec2 vUv; varying vec3 vN, vV, vW;
          void main(){
            float face = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
            float v = vUv.y, along = pow(v, 2.2) * smoothstep(1., .965, v);
            float flow = .55 + .45 * fbm(vec2(vUv.x * 9. + uTime * .08, v * 5. - uTime * .35));
            float d = distance(vW, uCam);
            float a = face * along * flow * uI * .5 * exp(-uFogD * uFogD * d * d * .6);
            gl_FragColor = vec4(vec3(.78,.9,1.) * a, a);
          }`
      });
      const lamps = [];
      for (const sx of [-1.3, 1.3]) {
        const c = new THREE.Mesh(coneGeo, coneMat); c.position.set(sx * .75, -R * .55, L / 2 - 1.3);
        c.quaternion.setFromUnitVectors(V(0, -1, 0), V(sx * .04, -.2, 1).normalize()); g.add(c);
        const gl = sprite(0xd8ecff, 2.6); gl.position.copy(c.position).add(V(0, -.2, .5)); g.add(gl); lamps.push(gl);
      }
      const navR = sprite(0xff2a1a, 1.3), navG = sprite(0x22ff66, 1.3), strobe = sprite(0xffffff, 2.2);
      navR.position.set(-1.05, R + 3.4, L * .17 + .5); navG.position.set(1.05, R + 3.4, L * .17 + .5); strobe.position.set(0, R + 4.6, L * .17 - 1.6); g.add(navR, navG, strobe);
      const tubeFlash = sprite(0xcfe8ff, 12); tubeFlash.position.set(0, -R * .45, L / 2 + 1); tubeFlash.material.opacity = 0; g.add(tubeFlash);
      scene.add(g);
      const spot = new THREE.SpotLight(0xcfe6ff, 0, 170, .36, .6, 1.3); scene.add(spot, spot.target);   // outside the hidden group: the light count never changes
      SUBS.list.push({ g, n, on: false, prop, leds, ports, coneMat, lamps, navR, navG, strobe, spot, tubeFlash, fwd: V(), side: V(), start: V(), dir: V(), age: 0, len: 0, speed: 13, fireAt: 0, autoFire: false, lane: -1, lastFire: -99 });
    }
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(torpGeo, torpMat); m.visible = false; scene.add(m); SUBS.torps.push({ m, on: false, p: V(), dir: V(), v: 0, age: 0, acc: 0 }); }
    for (let i = 0; i < 5; i++) { const s = sprite(0xffffff, 1); s.visible = false; scene.add(s); SUBS.fx.push({ s, on: false, t0: 0, dur: 1, s0: 1, k: 1, col: new THREE.Color() }); }
    SUBS.boomLight = new THREE.PointLight(0xcfe8ff, 0, 420, 1.15); scene.add(SUBS.boomLight); SUBS.boom = { t0: -99, k: 0, dur: 1 };
    // a soft cloud of bubbles and stirred water after a detonation: big round sprites, rising and spreading (all in the shader)
    const CN = 260, cp = new Float32Array(CN * 3).fill(-9999), cd = new Float32Array(CN * 3), cb = new Float32Array(CN).fill(-99);
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('aD', new THREE.BufferAttribute(cd, 3)); cg.setAttribute('aB', new THREE.BufferAttribute(cb, 1));
    SUBS.cloud = new THREE.Points(cg, new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU, map: { value: DOT } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `uniform float uTime, uFogD; attribute vec3 aD; attribute float aB; varying float vA;
        void main(){
          float age = uTime - aB;
          if (age < 0. || age > 10.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vA = 0.; return; }
          vec3 w = position + aD * (1. - exp(-age * 1.3)) * 24. + vec3(0., age * age * .5 + age * 2.5, 0.);
          vec4 mv = viewMatrix * vec4(w, 1.); float d = -mv.z;
          gl_PointSize = clamp((9. + age * 4.5) * 1300. / max(d, 1.), 1., 320.);
          vA = pow(1. - age / 10., 1.5) * smoothstep(0., .2, age) * exp(-uFogD * uFogD * d * d * .35) * .42;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform sampler2D map; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(.75,.88,.95) * a, a); }`
    }));
    SUBS.cloud.frustumCulled = false; scene.add(SUBS.cloud); SUBS.cloudI = 0;
    SUBS.puff = (p, n) => {
      const a = SUBS.cloud.geometry.attributes;
      for (let i = 0; i < n; i++) {
        const k = SUBS.cloudI; SUBS.cloudI = (k + 1) % CN;
        a.position.setXYZ(k, p.x + rnd(-3, 3), p.y + rnd(-3, 3), p.z + rnd(-3, 3));
        const d = V(rnd(-1, 1), rnd(-.6, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(.3, 1.2)); a.aD.setXYZ(k, d.x, d.y, d.z); a.aB.setX(k, U.uTime.value + rnd(0, .25));
      }
      a.position.needsUpdate = a.aD.needsUpdate = a.aB.needsUpdate = true;
    };
    // a torpedo's wake: fine bubbles that read as a soft white streak, rising and spreading, gone after four seconds
    const WN = 1800, wp = new Float32Array(WN * 3).fill(-9999), wb = new Float32Array(WN).fill(-99), wr = new Float32Array(WN);
    for (let i = 0; i < WN; i++) wr[i] = Math.random();
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('aB', new THREE.BufferAttribute(wb, 1)); wg.setAttribute('aR', new THREE.BufferAttribute(wr, 1));
    SUBS.wakePts = new THREE.Points(wg, new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU, map: { value: DOT } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `uniform float uTime, uFogD; attribute float aB, aR; varying float vA;
        void main(){
          float age = uTime - aB;
          if (age < 0. || age > 4.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vA = 0.; return; }
          vec3 w = position + vec3(sin(aR * 40. + age * 2.) * (.2 + age * .35), age * (.5 + aR * 1.4), cos(aR * 31. + age * 1.7) * (.2 + age * .35));
          vec4 mv = viewMatrix * vec4(w, 1.); float d = -mv.z;
          gl_PointSize = clamp((.3 + aR * .4) * (1. + age * .5) * 1300. / max(d, 1.), 1., 48.);
          vA = pow(1. - age / 4., 1.5) * (.9 + aR * .7) * exp(-uFogD * uFogD * d * d * .5);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform sampler2D map; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(.85,.95,1.) * a, a); }`
    }));
    SUBS.wakePts.frustumCulled = false; scene.add(SUBS.wakePts); SUBS.wakeI = 0;
    SUBS.wake = (from, to, n, spread) => {
      const a = SUBS.wakePts.geometry.attributes;
      for (let i = 0; i < n; i++) {
        const k = SUBS.wakeI, f = Math.random(); SUBS.wakeI = (k + 1) % WN;
        a.position.setXYZ(k, from.x + (to.x - from.x) * f + rnd(-spread, spread), from.y + (to.y - from.y) * f + rnd(-spread, spread), from.z + (to.z - from.z) * f + rnd(-spread, spread));
        a.aB.setX(k, U.uTime.value - rnd(0, .03));
      }
      a.position.needsUpdate = a.aB.needsUpdate = true;
    };
    SUBS.flashAt = (p, s0, dur, col, k = 1) => {
      const f = SUBS.fx.find(x => !x.on) || SUBS.fx[0];
      f.on = true; f.t0 = clock.elapsedTime; f.dur = dur; f.s0 = s0; f.k = k; f.s.position.copy(p); f.s.material.color.set(col); f.s.visible = true;
    };
    SUBS.lightAt = (p, k, dur) => { SUBS.boomLight.position.copy(p); SUBS.boom = { t0: clock.elapsedTime, k, dur }; };
  }
  SUBS.active = () => SUBS.list.filter(s => s.on);
  SUBS.spawn = (o = {}) => {
    const s = SUBS.list.find(x => !x.on); if (!s) return null;
    const used = SUBS.active().map(x => x.lane);
    const free = SUBS.lanes.map((l, i) => i).filter(i => !used.includes(i));
    const li = free[Math.floor(Math.random() * free.length)] ?? 0, lane = SUBS.lanes[li], sg = Math.random() < .5 ? -1 : 1;
    s.lane = li; s.dir.copy(lane.d).multiplyScalar(sg);
    const back = o.near ? 250 : 380;
    s.start.copy(lane.p).addScaledVector(s.dir, -back); s.len = back * 2; s.age = 0; s.on = true; s.g.visible = true;
    s.fireAt = o.fireAfter ? o.fireAfter : 0; s.autoFire = !!o.auto && Math.random() < .15; s.lastFire = -99;
    return s;
  };
  // the sub the camera or the torpedo cue should care about: the one nearest to the middle of the frame
  SUBS.focus = () => {
    const fwd = camera.getWorldDirection(V()); let best = null, bs = -9;
    for (const s of SUBS.active()) { const d = V().subVectors(s.g.position, camera.position); const sc = fwd.dot(d.clone().normalize()) - d.length() / 900; if (sc > bs) { bs = sc; best = s; } }
    return best;
  };
  SUBS.fire = s => {
    const tp = SUBS.torps.find(x => !x.on); if (!tp) return;
    s.lastFire = clock.elapsedTime;
    tp.on = true; tp.m.visible = true; tp.age = 0; tp.v = 6; tp.acc = 0;
    tp.dir.copy(s.fwd); tp.p.copy(s.g.position).addScaledVector(s.fwd, 25).addScaledVector(s.g.up.clone().applyQuaternion(s.g.quaternion), -1.6);
    s.tubeFlash.material.opacity = 1;
    SUBS.flashAt(tp.p, 9, .35, 0xd8f0ff, .9); SUBS.lightAt(tp.p, 900, .5);
    BUB.emitAt(tp.p, 40, 1.5, 1, 7); SUBS.wake(tp.p, tp.p, 160, 1.6);
  };
  SUBS.detonate = p => {
    SUBS.flashAt(p, 95, 2.6, 0xcfe8ff, 1); SUBS.flashAt(p, 40, .6, 0xffffff, 1);
    SUBS.lightAt(p, 14000, 2.2);
    pressure(.85, 2.4, p);
    SUBS.puff(p, 180); BUB.emitAt(p, 380, 8, 1.4, 16);
    UW.rayFlick = Math.max(UW.rayFlick, .6); UW.shake = 1; flash(.05);
  };
  SUBS.update = (t, dt) => {
    for (const s of SUBS.list) {
      const i = s.n, sp = WU.uSubP.value[i];
      if (!s.on) { s.spot.intensity = 0; sp.w = 0; continue; }
      s.age += dt; const d = s.age * s.speed;
      if (d > s.len) { s.on = false; s.g.visible = false; s.spot.intensity = 0; sp.w = 0; continue; }
      s.g.position.copy(s.start).addScaledVector(s.dir, d); s.g.position.y += Math.sin(s.age * .3) * 1.2;
      s.g.rotation.set(Math.sin(s.age * .25) * .02, Math.atan2(s.dir.x, s.dir.z), Math.sin(s.age * .2) * .015);
      s.g.updateMatrixWorld();
      s.fwd.set(0, 0, 1).applyQuaternion(s.g.quaternion); s.side.set(1, 0, 0).applyQuaternion(s.g.quaternion);
      s.prop.rotation.z += dt * 3.5;
      const fade = Math.min(1, d / 40, (s.len - d) / 40);
      s.coneMat.uniforms.uI.value = fade;
      const bow = tmpV.copy(s.g.position).addScaledVector(s.fwd, 21).add(V(0, -1.8, 0));
      s.spot.position.copy(bow); s.spot.target.position.copy(bow).addScaledVector(s.fwd, 50).add(V(0, -12, 0)); s.spot.target.updateMatrixWorld();
      s.spot.intensity = 5200 * fade;
      sp.set(bow.x, bow.y, bow.z, fade); WU.uSubD.value[i].copy(s.spot.target.position).sub(bow).normalize();
      const dist = camera.position.distanceTo(s.g.position), fk = Math.exp(-((WU.uFogD.value * dist) ** 2) * .45) * fade;
      s.lamps.forEach(l => { l.material.opacity = fk; });
      const kick = window.__buehne ? window.__buehne.FLOOR.pulse : A.beat;
      SUBS.glowMatS.opacity = fk * (.35 + kick * .65); SUBS.portMat.opacity = fk * (.7 + .3 * Math.sin(t * 1.3 + s.n));
      s.navR.material.opacity = s.navG.material.opacity = fk * .9;
      s.strobe.material.opacity = fk * (((t * .8 + s.n * .3) % 1) < .08 ? 1 : 0);
      s.tubeFlash.material.opacity *= Math.exp(-dt * 9);
      if (s.fireAt && s.age >= s.fireAt) { s.fireAt = 0; SUBS.fire(s); }
      if (s.autoFire && d > s.len * .45) { s.autoFire = false; SUBS.fire(s); }
    }
    for (const tp of SUBS.torps) {
      if (!tp.on) continue;
      tp.age += dt; tp.v = Math.min(48, tp.v + dt * 16);
      const was = V().copy(tp.p).addScaledVector(tp.dir, -3);
      tp.p.addScaledVector(tp.dir, tp.v * dt);
      tp.m.position.copy(tp.p); tp.m.quaternion.setFromUnitVectors(V(0, 0, 1), tp.dir);
      SUBS.wake(was, tmpV.copy(tp.p).addScaledVector(tp.dir, -3), Math.ceil(dt * 700), .4);
      tp.acc += dt * 14; while (tp.acc > 1) { BUB.emitAt(was, 1, .6, .3, 1); tp.acc -= 1; }   // a few larger bubbles in it
      const far = Math.hypot(tp.p.x, tp.p.z) > 110 && camera.position.distanceTo(tp.p) > 70;
      if ((tp.age > 4.2 && far) || tp.age > 9) { tp.on = false; tp.m.visible = false; SUBS.detonate(tp.p.clone()); }
    }
    for (const f of SUBS.fx) {
      if (!f.on) continue;
      const k = (t - f.t0) / f.dur; if (k >= 1) { f.on = false; f.s.visible = false; continue; }
      const dist = camera.position.distanceTo(f.s.position);
      f.s.material.opacity = Math.pow(1 - k, 1.6) * f.k * Math.exp(-((WU.uFogD.value * dist) ** 2) * .3); f.s.scale.setScalar(f.s0 * (1 + k * .6));
    }
    const b = SUBS.boom, bk = (t - b.t0) / b.dur;
    SUBS.boomLight.intensity = bk < 1 ? b.k * (1 - bk) ** 2 : 0;
  };

  // ---- the vortex: the water turns round an axis for a few bars (snow, bubbles, small fish, jellyfish go with it), sand is
  // lifted off the floor in a spiral, the image twists a little round it (in the post pass); it winds down on its own
  {
    const N = 3200, ap = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) ap.set([rnd(0, 6.283), Math.pow(Math.random(), .7), Math.random(), Math.random()], i * 4);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(ap, 4));
    VORT.dust = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU, map: { value: DOT } }, transparent: true, depthWrite: false, fog: false,
      vertexShader: `uniform float uTime, uFogD, uVortSpin; uniform vec4 uVort; attribute vec4 aP; varying float vA;
        void main(){
          float s = uVort.w; if (s < .002) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vA = 0.; return; }
          float h = fract(aP.z + uTime * (.05 + aP.w * .06));
          float r = mix(1.5, 16., aP.y * aP.y) * (1. + h * h * 2.2) * (1. - .2 * s);   // a funnel: tight at the floor, wide on top
          float ang = aP.x + uVortSpin * (1. + 34. / (r + 7.)) * exp(-r / 55.);
          vec3 w = vec3(uVort.x + cos(ang) * r, ${SEABED.toFixed(1)} + .5 + h * h * 80. * s, uVort.z + sin(ang) * r);
          vec4 mv = viewMatrix * vec4(w, 1.); float d = -mv.z;
          gl_PointSize = clamp((.9 + aP.w * 2.2) * 420. / max(d, 1.), 1.5, 18.);
          vA = s * (1. - h * .8) * (.45 + aP.w * .5) * exp(-uFogD * uFogD * d * d * .6) * smoothstep(1., 5., d);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform sampler2D map; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(.78,.74,.62), a); }`
    }));
    VORT.dust.frustumCulled = false; scene.add(VORT.dust);
    VORT.go = (bars = 6) => {
      const look = L.POST.l.lengthSq() > 0 ? L.POST.l : POI.dj;
      // in open water between the camera and what it looks at, never inside the stage rock (it would hide the funnel)
      const flat = V(look.x - camera.position.x, 0, look.z - camera.position.z), d = flat.length();
      if (d < .01) flat.set(0, 0, -1);
      flat.setLength(THREE.MathUtils.clamp(d * .55, 30, 95));
      VORT.c.set(camera.position.x + flat.x, SEABED, camera.position.z + flat.z);
      const r = Math.hypot(VORT.c.x, VORT.c.z);
      if (r < 62) { if (r > .01) VORT.c.multiplyScalar(62 / r); else VORT.c.set(0, SEABED, 62); VORT.c.y = SEABED; }
      VORT.t0 = clock.elapsedTime; VORT.len = bars * BAR;
      BUB.emitAt(V(VORT.c.x, SEABED + 3, VORT.c.z), 240, 18, .5, 3);
    };
    VORT.update = (t, dt) => {
      const age = t - VORT.t0, k = age / VORT.len;
      VORT.s = k < 0 || k > 1 ? 0 : THREE.MathUtils.smoothstep(age, 0, 2.5) * (1 - THREE.MathUtils.smoothstep(k, .55, 1));
      VORT.spin += dt * VORT.s * 1.15;
      WU.uVort.value.set(VORT.c.x, VORT.c.y, VORT.c.z, VORT.s); WU.uVortSpin.value = VORT.spin;
    };
  }

  Object.assign(L, {
    CET, SUBS
  });                                                     // for the files after this one
}
