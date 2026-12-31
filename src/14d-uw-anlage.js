// Cypher Vision · 14d-uw-anlage (classic script, loaded after 14c by boot.js when the page runs with ?welt=unterwasser)
// ---------------------------------------------------------------- The sound system, the booth and the floating lights, rebuilt
// Speakers, booth and hanging spots rebuilt 2026-10-18: better textures, and pressure waves in the water on the beat.
// 1 line arrays: two hangs of eight cabinets in a J-curve on a bumper, perforated steel grilles. No cables: nothing should hang on
// chains here, so small jets hold the cabinets (this also suits space later): four nozzles on the bumper push down, two on the bottom
// cabinet trim the curve
// 2 subwoofers: flown, a column of three behind each main (first on the floor; they spoiled the holo floor), cones open, pumping on the kick
// 3 pressure waves: every kick sends a ring of bent water out of the subs (and weaker out of the arrays): a post pass after the
//   underwater pass, the rings projected from their 3D source, radius growing at 28 m/s, a lens profile that bends what is behind
// 4 the booth: gunmetal brushed body, an aluminium bezel round the LED front, perforated end wings lit from inside, satin decks
// 5 the floating lights: three box trusses on orange buoyancy tanks with thrusters, twelve moving heads with soft beams
// 07's monoliths, its truss arch and its shockwave rings are hidden; 14c no longer dresses the booth (the 'panel' set is gone there).
// Textures from a bought library, not part of the download: a perforated mask and a brushed bump map → media/unterwasser-tex/wm_*. Without them the metal is plain.
// window.__anlage holds the handles.
{
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const AN = { arrays: [], subs: [], heads: [], rings: [], bars: [] };
  const TEXL = new THREE.TextureLoader(), DIR = 'media/unterwasser-tex/';
  const tex = (f, rx, ry, srgb) => { const t = TEXL.load(DIR + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

  // ---- an environment for the metals only: dark water, light from above, two soft panels (without it metal renders black)
  const env = (() => {
    const es = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec3 vP; void main(){ float y = normalize(vP).y;
        vec3 c = mix(vec3(.01, .03, .05), vec3(.05, .2, .26), smoothstep(-.3, .2, y)) + vec3(.5, .8, .9) * pow(max(y, 0.), 6.) * 1.6;
        gl_FragColor = vec4(c, 1.); }` }));
    es.add(sky);
    for (const [x, z, c] of [[30, 20, 0x66ccff], [-30, 10, 0xffaa66]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      p.position.set(x, 8, z); p.lookAt(0, 0, 0); es.add(p);
    }
    const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(es, .04).texture; pm.dispose(); return t;
  })();
  const std = o => new THREE.MeshStandardMaterial(Object.assign({ envMap: env, envMapIntensity: 1 }, o));

  const BRUSH = f => tex('wm_brushed_bump.jpg', f, f);
  const PERF = (rx, ry) => tex('wm_perf_mask.jpg', rx, ry);
  const alu = std({ color: 0xb8bcc4, metalness: .9, roughness: .32, bumpMap: BRUSH(3), bumpScale: .4 });
  const paint = std({ color: 0x24272d, metalness: .25, roughness: .72, bumpMap: BRUSH(1.5), bumpScale: .25 });
  const rubber = std({ color: 0x0b0c0e, metalness: 0, roughness: .95 });
  // no bumpMap from the hole mask: its hard edges gave NaN normals at grazing angles, which the bloom blew up into black flickering
  // boxes (black flickering boxes in the foreground; found on the booth wings during the DJ orbit)
  const grille = (rx, ry) => std({ color: 0x4a4f58, map: PERF(rx, ry), metalness: .6, roughness: .45 });

  // 07's monoliths, truss arch and shockwave rings are not built in this world at all (boot.js WELT_SKIP)
  if (booth.userData.edges) booth.userData.edges.visible = false;

  // ================================================================ 1 line arrays
  const CAB_W = 4, CAB_H = 1.1, CAB_D = 2, SPLAY = [0, 1, 2, 3, 4.5, 6, 8, 10.5].map(d => d * Math.PI / 180);
  const cabGeo = (() => {                                        // a trapezoid in side view: the back is lower than the front
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(CAB_D, .14); s.lineTo(CAB_D, CAB_H - .14); s.lineTo(0, CAB_H); s.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: CAB_W, bevelEnabled: false }); g.translate(-CAB_D, -CAB_H, -CAB_W / 2); g.rotateY(-Math.PI / 2);
    return g;                                                    // origin at the top front edge, front facing +z
  })();
  const arrGrille = grille(CAB_W / 3, CAB_H / 3);
  const ledBlue = new THREE.MeshBasicMaterial({ color: 0x2277ff });
  // a station-keeping nozzle: a short bell, a glowing throat and a soft jet along -y of the group it sits in
  const jetMat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uK: { value: .6 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime, uK; varying vec2 vUv;
      void main(){ float y = vUv.y, fl = .75 + .25 * sin(uTime * 37. + vUv.x * 6.283) * sin(uTime * 23.);
        gl_FragColor = vec4(vec3(.3, .75, 1.) * pow(max(y, 0.), 2.5) * uK * fl, 1.); }   // max: an interpolated y a hair below 0 gave NaN` });
  const jetGeo = new THREE.CylinderGeometry(.09, .3, 1.6, 16, 1, true); jetGeo.translate(0, -.8, 0);
  const throatMat = new THREE.MeshBasicMaterial({ color: 0x66ccff });
  const nozzle = (parent, x, y, z, rx = 0, rz = 0) => {
    const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.set(rx, 0, rz); parent.add(n);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(.09, .17, .28, 14, 1, true), alu); bell.position.y = -.14; n.add(bell);
    const th = new THREE.Mesh(new THREE.CircleGeometry(.1, 12), throatMat); th.rotation.x = Math.PI / 2; th.position.y = -.05; n.add(th);
    const jet = new THREE.Mesh(jetGeo, jetMat); jet.position.y = -.28; n.add(jet);
    return n;
  };
  // one hang: n cabinets (the splay table scaled to n), a bumper with four nozzles, the bottom cabinet trimmed sideways; s scales it all
  const hangArray = (pos, rotY, n, s, wave) => {
    const hang = new THREE.Group(); hang.position.copy(pos); hang.rotation.y = rotY; hang.scale.setScalar(s); stage.add(hang);
    // the bumper with its four nozzles at the corners (pods outboard of the cabinets, the jets angled a little outwards)
    const bump = new THREE.Mesh(new THREE.BoxGeometry(CAB_W + .4, .22, CAB_D + .2), alu); bump.position.set(0, .2, -CAB_D / 2); hang.add(bump);
    for (const cx of [-1, 1]) for (const cz of [.1, -CAB_D - .1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(.36, .3, .36), paint); pod.position.set(cx * (CAB_W / 2 + .38), .2, cz); hang.add(pod);
      nozzle(hang, cx * (CAB_W / 2 + .38), .05, cz, 0, cx * .25);
    }
    const spl = k => SPLAY[Math.round(k * (SPLAY.length - 1) / Math.max(1, n - 1))];
    let node = hang, topCab = null;
    for (let k = 0; k < n; k++) {
      const cab = new THREE.Group(); node.add(cab); if (k === 0) topCab = cab;
      if (k > 0) cab.position.y = -CAB_H;                        // hung from the front top edge of the one above
      cab.rotation.x = spl(k) - (k > 0 ? spl(k - 1) : 0) + (k === 0 ? .04 : 0);
      cab.add(new THREE.Mesh(cabGeo, paint));
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(CAB_W - .12, CAB_H - .1), arrGrille); gr.position.set(0, -CAB_H / 2, .012); cab.add(gr);
      for (const ex of [-1, 1]) {                                // rigging plates on the sides
        const pl = new THREE.Mesh(new THREE.BoxGeometry(.05, CAB_H * .9, .5), alu); pl.position.set(ex * (CAB_W / 2 + .025), -CAB_H / 2, -.35); cab.add(pl);
      }
      const led = new THREE.Mesh(new THREE.CircleGeometry(.03, 8), ledBlue); led.position.set(CAB_W / 2 - .2, -CAB_H + .1, .02); cab.add(led);
      if (k === n - 1) for (const ex of [-1, 1]) nozzle(cab, ex * (CAB_W / 2 + .12), -CAB_H * .5, -CAB_D * .7, 0, ex * Math.PI / 2);   // sideways trim
      node = cab;
    }
    AN.arrays.push({ hang, top: topCab, src: V(0, -CAB_H * n / 2, .5), wave, y0: pos.y, ph: Math.random() * 6.3 });   // the wave leaves the middle of the hang
  };
  // more line arrays in the air, none on the floor where they disturb the holo surface: mains (8), outfills (6, turned out)
  for (const sx of [-1, 1]) {
    // speakers kept covering the screen, so they are larger and beside it: // beside the wall (its edge at x ±70.6, z −70), five times
    // the size, a little in front of its plane and turned to the stage
    hangArray(V(sx * 86, 84, -66), -sx * .2, 8, 5, .45);                  // mains: 20 m wide, ~45 m of J-curve
    hangArray(V(sx * 110, 80, -60), -sx * .45, 6, 3.6, .3);               // outfills, further out
    // the four small delays (front x ±20, side x ±38) came out again the same day: they were not needed
  }

  // ================================================================ 2 subwoofers, flown: a column of three behind each main, cones to the front
  const SUB_W = 3.2, SUB_H = 2.6, SUB_D = 2.8;
  const coneGeo = new THREE.ConeGeometry(1.05, .5, 40, 1, true); coneGeo.rotateX(-Math.PI / 2);   // apex towards the back
  const coneMat = std({ color: 0x17181c, metalness: .05, roughness: .85, side: THREE.DoubleSide });
  const capMat = std({ color: 0x2a2c31, metalness: .4, roughness: .45 });
  const subFront = std({ color: 0x0d0e10, metalness: .1, roughness: .9 });
  for (const sx of [-1, 1]) {
    const st = new THREE.Group(); st.position.set(sx * 86, 33, -61); st.rotation.y = -sx * .2; st.scale.setScalar(4); stage.add(st);   // under the mains, beside the wall
    const bump = new THREE.Mesh(new THREE.BoxGeometry(SUB_W + .4, .22, SUB_D + .2), alu); bump.position.set(0, .11, -SUB_D / 2); st.add(bump);
    for (const cx of [-1, 1]) for (const cz of [.1, -SUB_D - .1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(.36, .3, .36), paint); pod.position.set(cx * (SUB_W / 2 + .38), .1, cz); st.add(pod);
      nozzle(st, cx * (SUB_W / 2 + .38), -.05, cz, 0, cx * .25);
    }
    const cones = [];
    for (let j = 0; j < 3; j++) {
      const c = new THREE.Group(); c.position.set(0, -(j + 1) * (SUB_H + .05), 0); st.add(c);
      const box = new THREE.Mesh(new THREE.BoxGeometry(SUB_W, SUB_H, SUB_D), paint); box.position.set(0, SUB_H / 2, -SUB_D / 2); c.add(box);
      const baffle = new THREE.Mesh(new THREE.PlaneGeometry(SUB_W - .3, SUB_H - .3), subFront); baffle.position.set(0, SUB_H / 2, .006); c.add(baffle);
      for (const [w, h, px, py] of [[SUB_W, .12, 0, SUB_H - .06], [SUB_W, .12, 0, .06], [.12, SUB_H, -SUB_W / 2 + .06, SUB_H / 2], [.12, SUB_H, SUB_W / 2 - .06, SUB_H / 2]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), alu); b.position.set(px, py, .03); c.add(b);   // aluminium edge round the front
      }
      const sur = new THREE.Mesh(new THREE.TorusGeometry(1.08, .09, 10, 48), rubber); sur.position.set(0, SUB_H / 2, .06); c.add(sur);
      const cone = new THREE.Group(); cone.position.set(0, SUB_H / 2, .3); c.add(cone);
      cone.add(new THREE.Mesh(coneGeo, coneMat));
      const cap = new THREE.Mesh(new THREE.SphereGeometry(.32, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), capMat); cap.rotation.x = Math.PI / 2; cap.position.z = -.12; cone.add(cap);
      const led = new THREE.Mesh(new THREE.CircleGeometry(.035, 8), ledBlue); led.position.set(SUB_W / 2 - .25, .25, .07); c.add(led);
      cones.push(cone);
    }
    nozzle(st, -SUB_W / 2 - .12, -3 * (SUB_H + .05) + .4, -SUB_D * .6, 0, -Math.PI / 2); nozzle(st, SUB_W / 2 + .12, -3 * (SUB_H + .05) + .4, -SUB_D * .6, 0, Math.PI / 2);
    AN.subs.push({ st, cones, src: V(0, -1.5 * (SUB_H + .05), .5), y0: st.position.y, ph: sx * 2.3 });   // the wave leaves the middle cabinet
  }

  // ================================================================ 3 pressure waves in the water
  const NR = 32;                                                   // 10 sources × ~3 kicks alive at 122 BPM
  const RIP = { list: [], speed: 28, life: 1.5 };
  const ripMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uR: { value: Array.from({ length: NR }, () => new THREE.Vector4(0, 0, 0, 0)) }, uAsp: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec4 uR[${NR}]; uniform float uAsp; varying vec2 vUv;
      void main(){
        vec2 off = vec2(0.); float lit = 0.;
        for (int i = 0; i < ${NR}; i++) {
          vec4 r = uR[i]; if (r.w <= 0.) continue;
          vec2 d = (vUv - r.xy) * vec2(uAsp, 1.); float dl = length(d) + 1e-5;
          float w = max(.008, r.z * .2), x = (dl - r.z) / w;
          float g = exp(-x * x);
          off += d / dl * x * g * r.w * .03 / vec2(uAsp, 1.);    // the lens: pushed out ahead of the front, pulled in behind it
          lit += g * r.w;
        }
        vec3 c = texture2D(tDiffuse, vUv - off).rgb;
        c += vec3(.12, .35, .45) * lit * .1 + c * lit * .25;   // a faint seam of light, and what is behind the front a little brighter
        gl_FragColor = vec4(c, 1.);
      }`,
    depthTest: false, depthWrite: false });
  class RipplePass extends Pass {
    constructor() { super(); this.needsSwap = true; this.quad = new FullScreenQuad(ripMat); }
    setSize(w, h) { ripMat.uniforms.uAsp.value = w / Math.max(1, h); }
    render(r, writeBuffer, readBuffer) {
      ripMat.uniforms.tDiffuse.value = readBuffer.texture;
      r.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(r);
    }
  }
  const ripPass = new RipplePass();
  {
    const after = composer.passes.findIndex(p => p === (window.__unterwasser && window.__unterwasser.POST && window.__unterwasser.POST.pass));
    const out = composer.passes.findIndex(p => p instanceof OutputPass);
    composer.insertPass(ripPass, after >= 0 ? after + 1 : out < 0 ? composer.passes.length : out);
    ripPass.setSize(innerWidth, innerHeight);
  }
  const ripple = (o, local, k) => { const c = o.localToWorld(local.clone()); RIP.list.push({ c, t0: clock.elapsedTime, k }); if (RIP.list.length > NR) RIP.list.shift(); };
  const _p = V(0, 0, 0), _q = V(0, 0, 0);

  // ================================================================ 4 the booth
  {
    const body = booth.children.find(o => o.isMesh && o.geometry.type === 'ExtrudeGeometry');
    const W = 6.6, D = 2.4, H = BOOTH_H;
    if (body) body.material = std({ color: 0x2c3036, metalness: .75, roughness: .38, bumpMap: BRUSH(2), bumpScale: .35 });
    // satin black deck and mixer plinths (06's shared 'dark')
    const satin = std({ color: 0x15161a, metalness: .5, roughness: .42, bumpMap: BRUSH(4), bumpScale: .2 });
    booth.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.material.color && o.material.color.getHex() === 0x15171d) o.material = satin; });
    // aluminium bezel round the LED front (same plane, same lean)
    const led = booth.children.find(o => o.isMesh && o.material === booth.userData.ledMat);
    if (led) {
      const bz = new THREE.Group(); bz.position.copy(led.position); bz.rotation.copy(led.rotation); booth.add(bz);
      const lw = W - .3, lh = H - .7, t = .09;
      for (const [w, h, px, py] of [[lw + 2 * t, t, 0, lh / 2 + t / 2], [lw + 2 * t, t, 0, -lh / 2 - t / 2], [t, lh, lw / 2 + t / 2, 0], [t, lh, -lw / 2 - t / 2, 0]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), alu); b.position.set(px, py, .02); bz.add(b);
      }
    }
    // end wings: perforated steel, lit blue from inside (the holes glow, brighter on the kick)
    const wingGlow = new THREE.MeshBasicMaterial({ color: 0x1a66ff });
    AN.wingGlow = wingGlow;
    for (const sx of [-1, 1]) {
      const wg = new THREE.Group(); wg.position.set(sx * (W / 2 + .3), 0, 0); booth.add(wg);
      const back = new THREE.Mesh(new THREE.BoxGeometry(.5, H + .3, D + .2), wingGlow); back.position.y = (H + .3) / 2; wg.add(back);
      const pt = PERF((D + .24) / 2, (H + .32) / 2);                // one tile per 2 m on the big side faces
      const skin = new THREE.Mesh(new THREE.BoxGeometry(.54, H + .32, D + .24), std({ color: 0x3a3e46, metalness: .65, roughness: .4, alphaMap: pt, alphaTest: .5 }));
      skin.position.y = (H + .3) / 2; wg.add(skin);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(.62, .08, D + .32), alu); cap.position.y = H + .34; wg.add(cap);
    }
    // a blue line along the foot
    const foot = new THREE.Mesh(new THREE.BoxGeometry(W + .2, .06, .06), new THREE.MeshBasicMaterial({ color: 0x2a88ff })); foot.position.set(0, .1, D / 2 + .02); booth.add(foot);
    AN.foot = foot;
  }

  // ================================================================ 5 the floating lights
  const beamMat = () => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x33ddff) }, uI: { value: .5 }, uTime: U.uTime },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying float vY; varying vec3 vN, vV, vW;
      void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -mv.xyz; vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: GLSL_NOISE + `uniform vec3 uColor; uniform float uI, uTime; varying float vY; varying vec3 vN, vV, vW;
      void main(){
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);          // soft sides: the cone is a volume, not a shell
        float dust = .55 + .45 * noise(vW.xz * .35 + vec2(0., uTime * .3)) + .45 * noise(vW.xy * .3 - vec2(uTime * .2, uTime * .35));   // particles in the water
        gl_FragColor = vec4(uColor * pow(max(vY, 0.), 1.8) * edge * dust * uI, 1.); }` });
  const beamGeo = new THREE.ConeGeometry(2.4, 34, 32, 1, true); beamGeo.translate(0, -17, 0);
  const headBody = std({ color: 0x1c1e23, metalness: .55, roughness: .4, bumpMap: BRUSH(1), bumpScale: .2 });
  const tankMat = std({ color: 0xd8641c, metalness: .1, roughness: .55 });
  const thrGlow = new THREE.MeshBasicMaterial({ color: 0x55ccff, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false });
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const bar = (pos, L, n, pan0, rotY = 0, tilt0 = 0, sc = 1) => {
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = rotY; g.scale.setScalar(sc); stage.add(g);
    const tw = .6, hl = L / 2;
    for (const [y, z] of [[0, -tw / 2], [0, tw / 2], [tw, -tw / 2], [tw, tw / 2]]) rod(g, V(-hl, y, z), V(hl, y, z), .06, alu);   // four chords
    const seg = Math.round(L / tw);
    for (let k = 0; k <= seg; k++) {                               // diagonals on all four sides, a frame at every node
      const x0 = -hl + k * L / seg, x1 = -hl + (k + 1) * L / seg;
      for (const [a, b] of [[[0, -tw / 2], [tw, -tw / 2]], [[0, tw / 2], [tw, tw / 2]], [[0, -tw / 2], [0, tw / 2]], [[tw, -tw / 2], [tw, tw / 2]]]) {
        rod(g, V(x0, a[0], a[1]), V(x0, b[0], b[1]), .03, alu);
        if (k < seg) rod(g, V(x0, a[0], a[1]), V(x1, b[0], b[1]), .03, alu);
      }
    }
    const thr = [];
    for (const ex of [-1, 1]) {                                  // buoyancy tanks at the ends, a thruster under each
      const tk = new THREE.Mesh(new THREE.CapsuleGeometry(.6, 1.6, 6, 20), tankMat); tk.rotation.z = Math.PI / 2; tk.position.set(ex * (hl + 1.5), tw / 2, 0); g.add(tk);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(.63, .63, .14, 20), alu); band.rotation.z = Math.PI / 2; band.position.copy(tk.position); g.add(band);
      const nz = new THREE.Mesh(new THREE.CylinderGeometry(.28, .22, .5, 16, 1, true), headBody); nz.position.set(ex * (hl + 1.5), -.35, 0); g.add(nz);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(.22, 16), thrGlow); gl.rotation.x = Math.PI / 2; gl.position.set(ex * (hl + 1.5), -.61, 0); g.add(gl);
      thr.push(gl);
    }
    for (let i = 0; i < n; i++) {
      const hx = -hl + (i + .5) * L / n;
      const base = box(1, .45, .8, headBody); base.position.set(hx, -.25, 0); g.add(base);
      const yoke = new THREE.Group(); yoke.position.set(hx, -.5, 0); g.add(yoke);
      const top = box(1.1, .12, .3, headBody); top.position.y = -.06; yoke.add(top);
      for (const ex of [-1, 1]) { const arm = box(.12, 1, .3, headBody); arm.position.set(ex * .55, -.55, 0); yoke.add(arm); }
      const head = new THREE.Group(); head.position.y = -.85; yoke.add(head);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(.42, .36, 1.1, 24), headBody); head.add(can);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.4, .04, 8, 32), alu); ring.rotation.x = Math.PI / 2; ring.position.y = -.55; head.add(ring);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(.34, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); lens.rotation.x = Math.PI / 2; lens.position.y = -.56; head.add(lens);
      const beam = new THREE.Mesh(beamGeo, beamMat()); beam.position.y = -.56; head.add(beam);
      AN.heads.push({ yoke, head, lens, beam, i: AN.heads.length, pan0, tilt0 });
    }
    AN.bars.push({ g, y0: pos.y, thr, ph: Math.random() * 6.3 });
  };
  // lights more from the side: no middle truss; two trusses a side at x ±46, turned to the stage, 1.5× the size, six heads
  // each, tilted a further ~40° so the beams cross the deck at a slant instead of falling from above
  for (const sx of [-1, 1]) for (const z of [-14, 14]) bar(V(sx * 46, 22, z), 14, 6, 0, -sx * Math.PI / 2, .7, 1.5);

  // ================================================================ the clock
  let lastPing = 99, HT = 0;
  updaters.push((t, dt) => {
    const BU = window.__buehne, on = !BU || BU.on;
    const F = BU && BU.FLOOR, pulse = F ? F.pulse : A.beat;
    // a kick (14b's floor pings: every kick, or the one of a bar without kick): the subs push a wave, the arrays a weaker one
    // the Drehbuch (14e) sets how strong subs and arrays answer (UW.rip): none in the bassless part, subs only in the deep end
    const RK = window.__unterwasser?.UW?.rip, UWo = window.__unterwasser?.UW;
    if (F && F.pings[0] < lastPing && on) {
      const k = .55 + A.bass * .6, ks = RK ? RK.sub : 1, ka = RK ? RK.arr : 1;
      if (ks > 0) for (const S of AN.subs) ripple(S.st, S.src, k * ks);
      if (ka > 0) for (const R of AN.arrays) ripple(R.top, R.src, k * R.wave * ka);
    }
    if (F) lastPing = F.pings[0];
    for (const R of [...AN.arrays.map(a => ({ g: a.hang, y0: a.y0, ph: a.ph })), ...AN.subs.map(s => ({ g: s.st, y0: s.y0, ph: s.ph }))]) { R.g.position.y = R.y0 + Math.sin(t * .5 + R.ph) * .12; R.g.rotation.z = Math.sin(t * .37 + R.ph) * .006; }
    jetMat.uniforms.uK.value = .45 + pulse * .35;
    for (const S of AN.subs) S.cones.forEach((c, i) => { c.position.z = .3 + pulse * (.22 + A.bass * .12) - .05 + Math.sin(t * 40 + i) * A.bass * .015; });
    // project the rings: world radius → screen radius (in units of the screen height)
    const P11 = camera.projectionMatrix.elements[5];
    for (let i = 0; i < NR; i++) {
      const v = ripMat.uniforms.uR.value[i], R = RIP.list[i];
      if (!R) { v.w = 0; continue; }
      const age = t - R.t0;
      if (age > RIP.life || age < 0) { v.w = 0; continue; }
      _p.copy(R.c).applyMatrix4(camera.matrixWorldInverse);
      const depth = -_p.z;
      if (depth < 1) { v.w = 0; continue; }
      _q.copy(R.c).project(camera);
      const rad = age * RIP.speed;
      v.set(_q.x * .5 + .5, _q.y * .5 + .5, rad * P11 / depth * .5, R.k * (1 - age / RIP.life) * Math.min(1, age * 8));
    }
    for (let i = RIP.list.length - 1; i >= 0; i--) if (t - RIP.list[i].t0 > RIP.life) RIP.list.splice(i, 1);
    ripPass.enabled = on;

    // the booth
    if (AN.wingGlow) AN.wingGlow.color.setRGB(.03, .12, .5).multiplyScalar(.6 + pulse * 1.4 + A.mid * .5);
    if (AN.foot) AN.foot.material.color.setRGB(.08, .4, 1).multiplyScalar(.5 + pulse);

    // the floating lights: three patterns, every 16 beats the next; slow in the break, fast in the build
    for (const B of AN.bars) {
      B.g.position.y = B.y0 + Math.sin(t * .6 + B.ph) * .4; B.g.rotation.z = Math.sin(t * .45 + B.ph) * .02;
      for (const g of B.thr) g.material.opacity = .45 + .4 * Math.sin(t * 9 + B.ph) * .5 + pulse * .3;
    }
    const pat = Math.floor(A.beatCount / 16) % 3;
    HT += dt * (UWo?.lightBlue ? .35 : 1) * (A.section === 'build' ? 1 + A.intensity * 3 : A.section === 'break' ? .4 : A.section === 'drop' ? 1.6 : 1);
    for (const h of AN.heads) {
      const ph = HT * .8 + h.i * (pat === 1 ? .9 : .35);
      const sweep = pat === 2 ? Math.sin(HT * 2 + (h.i % 2) * Math.PI) * .5 : Math.sin(ph) * .55;
      h.yoke.rotation.y = h.pan0 + sweep * .9;
      h.head.rotation.x = -(.45 + h.tilt0 + Math.cos(ph * .7) * (h.tilt0 ? .18 : .3));   // tilted from straight down towards the front
      const u = h.beam.material.uniforms;
      u.uI.value = (.14 + A.high * .55 + pulse * .35) * sectionGain() * (UWo?.lightK ?? 1);
      if (UWo?.lightBlue) u.uColor.value.setHSL(.57 + Math.sin(HT * .3 + h.i) * .03, 1, .5);       // the bassless part: blue and slow
      else if (A.beat > .95) u.uColor.value.setHSL(PALETTE[(A.beatCount + h.i) % PALETTE.length], 1, .55);
      h.lens.material.color.copy(u.uColor.value).multiplyScalar(1.4);
    }
  });

  Object.assign(AN, { RIP, ripPass, ripple, env });
  window.__anlage = AN;
}
