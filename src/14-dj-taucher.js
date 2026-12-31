// Cypher Vision · 14-dj-taucher (classic script, loaded by boot.js after 13-welt-unterwasser.js when the page runs with ?welt=unterwasser)
// ---------------------------------------------------------------- The DJ as a heavy robot diver
// Coat, shirt and tie come off; the robot gets a riveted brass diving helmet on a corselet, chest and back plates, a weight
// belt, shoulder domes, forearm cuffs and lead-soled boots, two air tanks on the back with hoses to the helmet, two helmet
// lamps, an exhaust valve that bubbles harder on the kick, and status lamps on the chest that step with the beat.
// Every part is placed in world space on one pose of the clip (time 0) and then attached to its bone, as in 06-stage-dj.
// The helmet sits on the corselet like a real one (on the Chest bone) and follows only a third of the head's nodding,
// so the collar never opens a gap. DJ.suit.on(false) puts the original costume back (for comparisons).
{
  const SUIT = { parts: [], ready: false };
  const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---- worn metal: colour, roughness (G) + metalness (B), bump. Mottled base, patina blooms, grime, scratches, dents.
  function wornMetal(seed, o) {
    const S = 512, R = rngOf(seed);
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
    const cC = mk(), cR = mk(), cB = mk(), gC = cC.getContext('2d'), gR = cR.getContext('2d'), gB = cB.getContext('2d');
    const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
    const base = rgb(o.base), pat = rgb(o.patina), scr = rgb(o.scratch);
    gC.fillStyle = `rgb(${base})`; gC.fillRect(0, 0, S, S);
    gR.fillStyle = `rgb(0,${o.rough * 255 | 0},${o.metal * 255 | 0})`; gR.fillRect(0, 0, S, S);
    gB.fillStyle = 'rgb(128,128,128)'; gB.fillRect(0, 0, S, S);
    const blob = (g, x, y, r, col, a) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    // wrap blobs over the seams so the tile has none
    const wrapBlob = (g, x, y, r, col, a) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -r && x + dx < S + r && y + dy > -r && y + dy < S + r) blob(g, x + dx, y + dy, r, col, a); };
    for (let i = 0; i < 420; i++) {                                   // mottled tone of hand-beaten metal
      const k = .9 + R() * .16, x = R() * S, y = R() * S, r = 6 + R() * 50;
      wrapBlob(gC, x, y, r, base.map(v => Math.min(255, v * k | 0)), .22);
      wrapBlob(gR, x, y, r, `0,${(o.rough + (R() - .5) * .14) * 255 | 0},${o.metal * 255 | 0}`, .25);
    }
    for (let i = 0; i < o.patinaN; i++) {                             // verdigris / oxide blooms: dull, not metallic, slightly raised
      const x = R() * S, y = R() * S, r = 6 + R() ** 2 * 60, a = .12 + R() * .3;
      wrapBlob(gC, x, y, r, pat, a);
      wrapBlob(gR, x, y, r, `0,${.9 * 255 | 0},${.15 * 255 | 0}`, a);
      wrapBlob(gB, x, y, r * .7, '150,150,150', a * .6);
    }
    for (let i = 0; i < 40; i++) {                                    // grime and dents
      const x = R() * S, y = R() * S, r = 8 + R() * 40;
      wrapBlob(gC, x, y, r, '20,16,10', .18);
      wrapBlob(gB, x, y, r * .6, '95,95,95', .5);
    }
    for (const [g, col, w] of [[gC, `rgba(${scr},.22)`, 1], [gR, `rgba(0,${.16 * 255 | 0},255,.8)`, 1], [gB, 'rgba(70,70,70,.9)', 1]]) {
      const Rs = rngOf(seed * 7 + 3);                                   // the same scratches in all three maps
      g.strokeStyle = col; g.lineCap = 'round';
      for (let i = 0; i < 380; i++) {
        const x = Rs() * S, y = Rs() * S, a = Rs() * 6.283, l = 4 + Rs() ** 3 * 70, bend = (Rs() - .5) * .4;
        g.lineWidth = (.5 + Rs() * 1.1) * w;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + bend) * l * .5, y + Math.sin(a + bend) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
    }
    const tx = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
    const map = tx(cC, true), rough = tx(cR), bump = tx(cB);
    return (rep = 1) => {
      const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: map.clone(), roughnessMap: rough.clone(), metalnessMap: rough.clone(), bumpMap: bump.clone(), bumpScale: o.bump ?? .5, roughness: 1, metalness: 1 });
      for (const t of [m.map, m.roughnessMap, m.metalnessMap, m.bumpMap]) { t.repeat.set(rep, rep); t.needsUpdate = true; }
      SUIT.mats.push(m);
      return m;
    };
  }
  SUIT.mats = [];
  const brass = wornMetal(11, { base: 0x8c6a2e, patina: 0x46705c, scratch: 0xd8bb80, rough: .46, metal: 1, patinaN: 45 });
  const copper = wornMetal(23, { base: 0x7e4a2c, patina: 0x3d7466, scratch: 0xd09a74, rough: .5, metal: 1, patinaN: 50 });
  const steel = wornMetal(37, { base: 0x5c6168, patina: 0x4a3a2c, scratch: 0xc2c8d0, rough: .52, metal: .9, patinaN: 35 });
  const darkSteel = wornMetal(41, { base: 0x2c2f34, patina: 0x3a2e24, scratch: 0x8a9098, rough: .62, metal: .8, patinaN: 25 });
  const lead = wornMetal(53, { base: 0x4a4c50, patina: 0x6a6e70, scratch: 0x9a9ea2, rough: .75, metal: .35, patinaN: 40, bump: 2 });

  // ---- glass of the ports: dark interior with a warm core and a blue rim of light, two robot eyes behind it, Fresnel sheen
  const GLASS_U = { uTime: U.uTime, uBeat: U.uBeat, uGlow: { value: 0 } };
  const glassMat = (eyes) => new THREE.ShaderMaterial({
    uniforms: { ...GLASS_U, uEyes: { value: eyes ? 1 : 0 } }, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV, vT, vB;
      void main(){ vUv = uv * 2. - 1.; vec4 w = modelViewMatrix * vec4(position, 1.);
        vN = normalize(normalMatrix * normal); vT = normalize(normalMatrix * vec3(1., 0., 0.)); vB = normalize(normalMatrix * vec3(0., 1., 0.));
        vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }`,
    fragmentShader: `uniform float uTime, uBeat, uGlow, uEyes; varying vec2 vUv; varying vec3 vN, vV, vT, vB;
      void main(){
        float r = length(vUv);
        vec3 n = normalize(vN + (vT * vUv.x + vB * vUv.y) * .55);            // the glass is a shallow dome
        float ndv = max(dot(n, vV), 0.), fr = pow(1. - ndv, 3.);
        // looking in at an angle shifts the inside (fake depth)
        vec2 par = vec2(dot(vV, vT), dot(vV, vB)) * .35;
        vec2 q = vUv + par;
        float core = exp(-dot(q, q) * 4.);
        vec3 c = vec3(1., .5, .16) * core * (.08 + uGlow * .5);                // warm core
        c += vec3(.15, .45, 1.) * smoothstep(.5, 1., length(q)) * (.05 + uGlow * .22);   // blue light along the inside of the shell
        if (uEyes > .5) {
          vec2 e = q * vec2(1., 1.25) - vec2(0., .1);
          vec2 e1 = e - vec2(.28, 0.), e2 = e + vec2(.28, 0.);
          float eyes = exp(-dot(e1 * vec2(1., 3.), e1 * vec2(1., 3.)) * 260.) + exp(-dot(e2 * vec2(1., 3.), e2 * vec2(1., 3.)) * 260.);   // narrow optic slits
          c += vec3(.3, .85, 1.) * eyes * (.6 + uBeat * 1.2);
        }
        c += vec3(.4, .6, .75) * fr * .5 + vec3(.9, .95, 1.) * pow(max(dot(reflect(-vV, n), normalize(vec3(.3, .8, .5))), 0.), 40.) * .8;
        float a = .78 + fr * .2;
        gl_FragColor = vec4(c, a) * smoothstep(1., .96, r);
      }`,
    transparent: true, depthWrite: false
  });

  // ---- soft light cone of the helmet lamps (additive)
  const coneMat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 1 } }, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying float vL; varying vec3 vN, vV; void main(){ vL = 1. - uv.y; vec4 w = modelViewMatrix * vec4(position, 1.);
      vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }`,
    fragmentShader: `uniform float uK; varying float vL; varying vec3 vN, vV;
      void main(){ float edge = pow(abs(dot(normalize(vN), vV)), 2.); float along = pow(1. - vL, 2.) * smoothstep(0., .06, vL);
        gl_FragColor = vec4(vec3(1., .86, .62) * edge * along * .38 * uK, 1.); }`
  });

  // ---- rubber hose texture: corrugated stripes along its length
  const hoseMat = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 4; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, '#0d0d0e'); gr.addColorStop(.45, '#3a3a3c'); gr.addColorStop(.55, '#3a3a3c'); gr.addColorStop(1, '#0d0d0e');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 4);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 1);
    const m = new THREE.MeshStandardMaterial({ color: 0x3a3028, map: t, bumpMap: t, bumpScale: 3, roughness: .62, metalness: 0 });
    return m;
  })();

  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const Z = V3(0, 0, 1), Y = V3(0, 1, 0);
  const rivets = (mat, pts, r = .032) => {                            // pts: [[pos, normal], ...] in the parent's space
    const geo = new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI * .55);
    const im = new THREE.InstancedMesh(geo, mat, pts.length), o = new THREE.Object3D();
    pts.forEach(([p, n], i) => { o.position.copy(p); o.quaternion.setFromUnitVectors(Y, n.clone().normalize()); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    return im;
  };

  // ---- builders (local space; y up, front = +z)
  function buildHelmet(R) {
    const g = new THREE.Group();
    const cut = .8 * Math.PI, cutY = R * Math.cos(cut), cutR = R * Math.sin(cut);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 36, 0, Math.PI * 2, 0, cut), copper(2)); g.add(shell);
    // bonnet seam and the neck collar
    const seam = new THREE.Mesh(new THREE.TorusGeometry(R * Math.sqrt(1 - .62 * .62) + .01, .035, 8, 64), brass(3)); seam.rotation.x = Math.PI / 2; seam.position.y = -R * .62; seam.scale.z = 1; g.add(seam);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(cutR + .01, cutR + .05, .16, 40, 1, true), brass(2)); collar.position.y = cutY - .07; g.add(collar);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(cutR + .05, .04, 8, 48), brass(2)); lip.rotation.x = Math.PI / 2; lip.position.y = cutY - .15; g.add(lip);
    const seamPts = [];
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, y = -R * .62, rr = Math.sqrt(R * R - y * y) + .02; seamPts.push([V3(Math.sin(a) * rr, y + .045, Math.cos(a) * rr), V3(Math.sin(a), .25, Math.cos(a))]); }
    g.add(rivets(brass(4), seamPts, .028));
    // ports: frame barrel + ring + glass, rivets round the ring; side ports get a grille
    const port = (dir, r, eyes, grille) => {
      const p = new THREE.Group(); dir = dir.clone().normalize();
      p.position.copy(dir).multiplyScalar(R * Math.sqrt(1 - (r / R) ** 2) - .01); p.quaternion.setFromUnitVectors(Z, dir);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(r + .05, r + .07, .16, 40, 1, true), brass(1)); barrel.rotation.x = Math.PI / 2; barrel.position.z = .06; p.add(barrel);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r + .04, .045, 10, 48), brass(1)); ring.position.z = .14; p.add(ring);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(r + .01, 48), glassMat(eyes)); glass.position.z = .1; glass.renderOrder = 2; p.add(glass);
      const back = new THREE.Mesh(new THREE.CircleGeometry(r + .03, 32), new THREE.MeshBasicMaterial({ color: 0x020305 })); back.position.z = .02; p.add(back);
      const rp = []; const n = Math.max(6, Math.round(r * 28));
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; rp.push([V3(Math.cos(a) * (r + .1), Math.sin(a) * (r + .1), .1), V3(0, 0, 1)]); }
      p.add(rivets(brass(4), rp, .026));
      if (grille) for (const x of [-r * .45, 0, r * .45]) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 2 * Math.sqrt(r * r - x * x) + .06, 8), brass(1)); bar.position.set(x, 0, .19); p.add(bar);
      }
      g.add(p); return p;
    };
    const front = port(V3(0, -.08, 1), R * .43, true, false);
    port(V3(1, -.05, .12), R * .25, false, true); port(V3(-1, -.05, .12), R * .25, false, true);
    port(V3(0, .82, .58), R * .17, false, false);                     // small top port
    // exhaust valve (right side, behind the ear) with its spout; air inlets at the back for the hoses
    const valve = new THREE.Group(); const vd = V3(-.7, .35, -.62).normalize();
    valve.position.copy(vd).multiplyScalar(R * .97); valve.quaternion.setFromUnitVectors(Y, vd); g.add(valve);
    const vBody = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .22, 16), brass(1)); vBody.position.y = .1; valve.add(vBody);
    const vCap = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .05, 6), brass(1)); vCap.position.y = .23; valve.add(vCap);
    const spout = new THREE.Object3D(); spout.position.y = .28; valve.add(spout);
    const inlets = [];
    for (const sx of [1, -1]) {
      const d = V3(sx * .42, -.15, -.9).normalize(), inl = new THREE.Group();
      inl.position.copy(d).multiplyScalar(R * .97); inl.quaternion.setFromUnitVectors(Y, d); g.add(inl);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.07, .09, .18, 14), brass(1)); pipe.position.y = .08; inl.add(pipe);
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .07, 6), brass(1)); nut.position.y = .17; inl.add(nut);
      const end = new THREE.Object3D(); end.position.y = .2; inl.add(end); inlets.push(end);
    }
    // lamps on the brow, aimed a little down into the decks
    const lamps = [];
    for (const sx of [1, -1]) {
      const d = V3(sx * .62, .42, .66).normalize(), L = new THREE.Group();
      L.position.copy(d).multiplyScalar(R * .98); g.add(L);
      L.lookAt(L.position.clone().add(V3(sx * .08, -.32, 1)));      // +z of the lamp = where it shines (lookAt on non-cameras aims +z)
      const can = new THREE.Mesh(new THREE.CylinderGeometry(.075, .065, .22, 18), darkSteel(1)); can.rotation.x = Math.PI / 2; can.position.z = .1; L.add(can);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(.075, .02, 8, 24), brass(1)); rim.position.z = .23; L.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(.068, 24), new THREE.MeshBasicMaterial({ color: 0xffe8c0 })); lens.position.z = .215; L.add(lens);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(.08, 1.25, 5.5, 32, 1, true), coneMat);
      cone.geometry.translate(0, -2.75, 0); cone.geometry.rotateX(-Math.PI / 2); cone.position.z = .22; L.add(cone);
      const brk = new THREE.Mesh(new THREE.BoxGeometry(.06, .14, .14), brass(1)); brk.position.set(-sx * .06, -.08, .02); L.add(brk);
      lamps.push({ L, lens, cone });
    }
    const spot = new THREE.SpotLight(0xffe2b8, 0, 22, .42, .75, 1.4);
    spot.position.set(0, R * .55, R * .7); g.add(spot);
    spot.target.position.set(0, -R * 2.6, R * 6); g.add(spot.target);
    return { g, spout, inlets, lamps, spot, front, cutY };
  }

  function buildCorselet() {                                          // the breastplate the helmet is bolted to, on the shoulders
    const g = new THREE.Group();
    const prof = [[.5, .14], [.52, .06], [.62, .02], [.82, -.08], [.96, -.24], [1.0, -.33], [.97, -.38], [.9, -.36]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), copper(2)); body.material.side = THREE.DoubleSide; g.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.54, .05, 10, 48), brass(1)); ring.rotation.x = Math.PI / 2; ring.position.y = .1; g.add(ring);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(.985, .028, 8, 72), brass(2)); edge.rotation.x = Math.PI / 2; edge.position.y = -.34; g.add(edge);
    const rp = [];
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; rp.push([V3(Math.sin(a) * .93, -.29, Math.cos(a) * .93), V3(Math.sin(a) * .6, 1, Math.cos(a) * .6)]); }
    g.add(rivets(brass(4), rp, .034));
    // wing nuts that clamp the helmet: studs with a brass bar
    for (let i = 0; i < 6; i++) {
      const a = (i + .5) / 6 * Math.PI * 2, s = new THREE.Group(); s.position.set(Math.sin(a) * .74, -.04, Math.cos(a) * .74); s.rotation.y = a; g.add(s);
      const stud = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .14, 8), steel(1)); stud.position.y = .06; s.add(stud);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(.2, .05, .045), brass(1)); wing.position.y = .12; s.add(wing);
    }
    g.scale.set(.8, .9, .68);
    return g;
  }

  // a section of a vertical elliptic shell, rivet rows top and bottom (chest plate, back plate, weight belt)
  function plate(rx, rz, h, th0, th, mat, rivetMat) {
    const g = new THREE.Group();
    const geo = new THREE.CylinderGeometry(rx, rx * .94, h, 48, 1, true, th0, th); geo.scale(1, 1, rz / rx);
    const m = new THREE.Mesh(geo, mat); m.material.side = THREE.DoubleSide; g.add(m);
    const pts = [];
    for (const [yy, r] of [[h / 2 - .06, rx], [-h / 2 + .06, rx * .94]]) for (let i = 0; i <= 8; i++) {
      const a = th0 + (i + .5) / 9 * th; pts.push([V3(Math.sin(a) * r, yy, Math.cos(a) * r * rz / rx), V3(Math.sin(a), 0, Math.cos(a))]);
    }
    if (rivetMat) g.add(rivets(rivetMat, pts, .03));
    return g;
  }

  // a cylinder along the segment a→b (world), as a group with its axis on local y
  function along(a, b, rT, rB, mat, seg = 24) {
    const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, len, seg), mat);
    m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize());
    return m;
  }

  // ---- hose: a tube whose vertices are rewritten every frame along a cubic curve (no allocations)
  function makeHose(radius, segs = 28, rad = 10) {
    const n = (segs + 1) * (rad + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i <= segs; i++) for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; uv[k * 2] = i / segs; uv[k * 2 + 1] = j / rad; }
    for (let i = 0; i < segs; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, hoseMat); mesh.frustumCulled = false;
    const P = [V3(), V3(), V3(), V3()], c = V3(), tng = V3(), nrm = V3(), bin = V3(), prevT = V3(), tmp = V3();
    const bez = (t, out) => { const u = 1 - t; return out.set(0, 0, 0).addScaledVector(P[0], u * u * u).addScaledVector(P[1], 3 * u * u * t).addScaledVector(P[2], 3 * u * t * t).addScaledVector(P[3], t * t * t); };
    const dbez = (t, out) => { const u = 1 - t; return out.set(0, 0, 0).addScaledVector(P[0], -3 * u * u).addScaledVector(P[1], 3 * u * u - 6 * u * t).addScaledVector(P[2], 6 * u * t - 3 * t * t).addScaledVector(P[3], 3 * t * t).normalize(); };
    mesh.userData.set = (p0, p1, p2, p3) => {
      P[0].copy(p0); P[1].copy(p1); P[2].copy(p2); P[3].copy(p3);
      dbez(0, prevT); nrm.set(0, 1, 0); if (Math.abs(prevT.y) > .9) nrm.set(1, 0, 0);
      nrm.addScaledVector(prevT, -nrm.dot(prevT)).normalize();
      for (let i = 0; i <= segs; i++) {
        const t = i / segs; bez(t, c); dbez(t, tng);
        nrm.addScaledVector(tng, -nrm.dot(tng)).normalize();         // parallel transport of the frame
        bin.crossVectors(tng, nrm);
        for (let j = 0; j <= rad; j++) {
          const a = j / rad * Math.PI * 2, k = (i * (rad + 1) + j) * 3;
          tmp.copy(nrm).multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
          nor[k] = tmp.x; nor[k + 1] = tmp.y; nor[k + 2] = tmp.z;
          pos[k] = c.x + tmp.x * radius; pos[k + 1] = c.y + tmp.y * radius; pos[k + 2] = c.z + tmp.z * radius;
        }
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
    };
    return mesh;
  }

  // ---- bubbles out of the exhaust valve: a ring buffer of points that rise, wobble, grow and fade
  function makeBubbles(N) {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), st = new Float32Array(N * 5);   // vx, vz, age, life, phase
    for (let i = 0; i < N; i++) { pos[i * 3 + 1] = -1e4; st[i * 5 + 3] = 1; st[i * 5 + 2] = 2; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: DOT, size: .2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, alphaTest: .01 }));
    pts.frustumCulled = false;
    let head = 0;
    pts.userData.emit = (p, n) => {
      for (let e = 0; e < n; e++) {
        const i = head; head = (head + 1) % N;
        pos[i * 3] = p.x + (Math.random() - .5) * .06; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z + (Math.random() - .5) * .06;
        st[i * 5] = (Math.random() - .5) * .9; st[i * 5 + 1] = (Math.random() - .5) * .9 - .3;
        st[i * 5 + 2] = 0; st[i * 5 + 3] = 2.6 + Math.random() * 2.2; st[i * 5 + 4] = Math.random() * 6.3;
      }
    };
    pts.userData.step = (t, dt) => {
      for (let i = 0; i < N; i++) {
        const s = i * 5; if (st[s + 2] >= st[s + 3]) continue;
        const age = (st[s + 2] += dt), k = age / st[s + 3];
        const rise = 1.6 + age * 1.1, wob = Math.sin(t * 7 + st[s + 4]) * .35;
        st[s] *= Math.exp(-dt * 1.5); st[s + 1] *= Math.exp(-dt * 1.5);
        pos[i * 3] += (st[s] + wob) * dt; pos[i * 3 + 1] += rise * dt; pos[i * 3 + 2] += (st[s + 1] + Math.cos(t * 6 + st[s + 4]) * .3) * dt;
        const b = k >= 1 ? 0 : Math.min(1, age * 8) * (1 - k) * .75;
        col[i * 3] = b * .75; col[i * 3 + 1] = b * .92; col[i * 3 + 2] = b;
        if (k >= 1) pos[i * 3 + 1] = -1e4;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
    return pts;
  }

  // ---- put the suit on the model
  function dress() {
    const m = DJ.model, stage = m.parent, mx = DJ.mixer;
    const bone = n => m.getObjectByName(n);
    // measure and fit on the pose at clip time 0, then let the clip run on where it was
    const act = mx._actions?.[0], keep = act ? act.time : 0;
    if (act) { act.time = 0; mx.update(0); }
    m.updateMatrixWorld(true);
    const W = n => bone(n).getWorldPosition(V3());
    const put = (obj, bn) => { scene.add(obj); obj.updateMatrixWorld(true); bone(bn).attach(obj); SUIT.parts.push(obj); return obj; };

    // the costume off: coat, yoke, shirt (with the tie) and the code-rain visor; the robot head lives inside the helmet
    SUIT.hidden = [];
    const hide = o => { if (o && o.visible) { o.visible = false; SUIT.hidden.push(o); } };
    if (DJ.dress) for (const k of ['coat', 'yoke', 'shirt']) hide(DJ.dress[k]);
    for (const n of ['Head', 'Jaw', 'LeftEye', 'RightEye', 'HeadEnd']) bone(n)?.children.forEach(c => { if (c.isMesh) hide(c); });
    m.traverse(o => { if (o.isMesh && o.material.isShaderMaterial) hide(o); });

    const head = W('Head'), neck = W('Neck1'), chest = W('Chest'), spine = W('Spine1');
    const cx = (neck.x + chest.x) / 2;
    // helmet + corselet, both on the Chest bone; a pivot at the neck ring carries the helmet's share of the nod
    const R = .68;
    const H = buildHelmet(R);
    const neckRing = V3(cx, neck.y + .1, neck.z + .03);
    const pivot = new THREE.Group(); pivot.position.copy(neckRing); scene.add(pivot);
    const helmC = V3(head.x, head.y + .3, head.z + .16);
    H.g.position.copy(helmC).sub(neckRing);
    H.g.position.y = -H.cutY + .1;                                    // the collar lip rests on the neck ring
    pivot.add(H.g);
    put(pivot, 'Chest');
    const cors = buildCorselet(); cors.position.set(cx, neck.y + .0, neck.z + .04); put(cors, 'Chest');
    // chest plate (brass, front) and back plate (steel, carries the tanks), with the status lamps
    const torso = V3(cx, chest.y + .42, chest.z + .06);
    const fp = plate(.8, .86, .95, -1.0, 2.0, brass(1), brass(4)); fp.position.copy(torso); put(fp, 'Chest');
    const bp = plate(.8, .82, .95, Math.PI - 1.15, 2.3, steel(2), brass(4)); bp.position.copy(torso); put(bp, 'Chest');
    const lampsG = new THREE.Group(); lampsG.position.set(torso.x, torso.y + .12, torso.z + .87); lampsG.rotation.x = -.12;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(.5, .2, .05), darkSteel(1)); lampsG.add(plaque);
    SUIT.leds = [0xff3b1e, 0xffb020, 0x40ff70].map((c, i) => {
      const bez = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .04, 16), brass(1)); bez.rotation.x = Math.PI / 2; bez.position.set((i - 1) * .15, 0, .03); lampsG.add(bez);
      const led = new THREE.Mesh(new THREE.SphereGeometry(.04, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: .2, roughness: .25 }));
      led.rotation.x = Math.PI / 2; led.position.set((i - 1) * .15, 0, .05); lampsG.add(led); return led;
    });
    put(lampsG, 'Chest');
    // two tanks on the back, strapped, with valve wheels on top
    const tankTops = [];
    for (const sx of [1, -1]) {
      const tg = new THREE.Group(); tg.position.set(cx + sx * .25, chest.y + .3, chest.z - .98);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(.2, 1.05, 8, 28), copper(1)); tg.add(body);
      for (const yy of [-.3, .3]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(.212, .212, .07, 28, 1, true), darkSteel(1)); band.position.y = yy; tg.add(band); }
      const neckT = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .14, 14), brass(1)); neckT.position.y = .78; tg.add(neckT);
      const vb = new THREE.Mesh(new THREE.BoxGeometry(.13, .1, .13), brass(1)); vb.position.y = .88; tg.add(vb);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(.08, .016, 6, 20), new THREE.MeshStandardMaterial({ color: 0x8a1a12, roughness: .5, metalness: .4 })); wheel.rotation.x = Math.PI / 2; wheel.position.y = .96; tg.add(wheel);
      for (const yy of [-.3, .3]) {                                  // harness: a steel saddle from each band onto the back plate
        const sad = new THREE.Mesh(new THREE.BoxGeometry(.16, .09, .46), darkSteel(1)); sad.position.set(0, yy, .3); tg.add(sad);
      }
      const out = new THREE.Object3D(); out.position.set(0, .9, .08); tg.add(out); tankTops.push(out);
      put(tg, 'Chest');
    }
    // weight belt with lead blocks round the waist
    const belt = plate(.6, .5, .2, 0, Math.PI * 2, darkSteel(2), brass(4)); belt.position.set(cx, spine.y - .02, spine.z - .02); put(belt, 'Spine1');
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * .55, blk = new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .1), lead(1));
      blk.position.set(cx + Math.sin(a) * .62, spine.y - .06, spine.z - .02 + Math.cos(a) * .52); blk.rotation.y = a; put(blk, 'Spine1');
    }
    // shoulder domes over the arm joints (with one lame below), on the upper-arm bones
    for (const [bn, sx] of [['LeftArm', 1], ['RightArm', -1]]) {
      const p = W(bn), sg = new THREE.Group(); sg.position.set(p.x + sx * .04, p.y + .06, p.z);
      sg.quaternion.setFromUnitVectors(Y, V3(sx * .55, 1, 0).normalize());
      const cap = new THREE.Mesh(new THREE.SphereGeometry(.37, 32, 14, 0, Math.PI * 2, 0, Math.PI * .42), brass(1)); sg.add(cap);
      const lame = new THREE.Mesh(new THREE.CylinderGeometry(.36, .41, .13, 32, 1, true), steel(1)); lame.material.side = THREE.DoubleSide; lame.position.y = .04; sg.add(lame);
      const rp = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; rp.push([V3(Math.sin(a) * .39, .04, Math.cos(a) * .39), V3(Math.sin(a), 0, Math.cos(a))]); }
      sg.add(rivets(brass(4), rp, .026));
      put(sg, bn);
    }
    // forearm cuffs: a steel tube with brass rings, from 30 % to 85 % of the forearm
    for (const side of ['Left', 'Right']) {
      const a = W(side + 'ForeArm'), b = W(side + 'Hand'), p0 = a.clone().lerp(b, .3), p1 = a.clone().lerp(b, .88);
      const cg = new THREE.Group();
      cg.add(along(p0, p1, .25, .21, steel(1)));
      for (const k of [0, .5, 1]) { const rg = along(p0.clone().lerp(p1, k - .04), p0.clone().lerp(p1, k + .04), .27 - k * .04, .27 - k * .04, brass(1)); cg.add(rg); }
      put(cg, side + 'ForeArm');
    }
    // boots: lead sole, steel shell with a brass toe cap and straps on the foot bone; the shaft on the shin bone
    for (const side of ['Left', 'Right']) {
      const f = W(side + 'Foot'), toe = W(side + 'ToeEnd'), shin = W(side + 'Shin');
      const fwd = V3(toe.x - f.x, 0, toe.z - f.z).normalize(), yaw = Math.atan2(fwd.x, fwd.z);
      const bg = new THREE.Group(); bg.position.set(f.x, FLOOR_Y(m), f.z); bg.rotation.y = yaw;
      const sh = new THREE.Shape(); const L = f.distanceTo(V3(toe.x, f.y, toe.z));
      sh.moveTo(-.26, .08); sh.lineTo(L + .08, .08); sh.quadraticCurveTo(L + .16, .1, L + .14, .26); sh.quadraticCurveTo(L + .05, .42, L * .55, .44);
      sh.quadraticCurveTo(.2, .5, .12, .66); sh.lineTo(-.24, .66); sh.quadraticCurveTo(-.32, .4, -.26, .08);
      const shellGeo = new THREE.ExtrudeGeometry(sh, { depth: .44, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 3, curveSegments: 10 });
      shellGeo.translate(0, 0, -.22); shellGeo.rotateY(-Math.PI / 2);   // profile x → local +z (forward)
      const shell = new THREE.Mesh(shellGeo, steel(1.5)); shell.material.side = THREE.DoubleSide; bg.add(shell);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(.6, .1, L + .5), lead(1)); sole.position.set(0, .04, (L - .18) / 2); bg.add(sole);
      const capT = new THREE.Mesh(new THREE.SphereGeometry(.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass(1));
      capT.scale.set(1, .75, .7); capT.position.set(0, .12, L - .02); bg.add(capT);
      for (const zz of [L * .45, .02]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.56, .06, .09), brass(1)); st.position.set(0, zz > .1 ? .44 : .6, zz); bg.add(st); }
      put(bg, side + 'Foot');
      const s0 = f.clone().lerp(shin, .05), s1 = f.clone().lerp(shin, .5);
      const shaft = new THREE.Group(); shaft.add(along(s0, s1, .27, .3, steel(1)));
      shaft.add(along(s1.clone().lerp(s0, .0), s1.clone().lerp(s0, .1), .31, .31, brass(1)));
      put(shaft, side + 'Shin');
    }

    // hoses and bubbles live in the stage, rewritten each frame
    const hoses = H.inlets.map(() => { const h = makeHose(.055); stage.add(h); SUIT.parts.push(h); return h; });
    const bubbles = makeBubbles(220); stage.add(bubbles); SUIT.parts.push(bubbles);

    if (act) { act.time = keep; mx.update(0); }

    // the head's nod relative to the chest at the fitting pose: the helmet follows a third of any change of it
    const qC = new THREE.Quaternion(), qH = new THREE.Quaternion(), relRef = new THREE.Quaternion(), rel = new THREE.Quaternion(), ident = new THREE.Quaternion();
    {
      if (act) { act.time = 0; mx.update(0); m.updateMatrixWorld(true); }
      bone('Chest').getWorldQuaternion(qC); bone('Head').getWorldQuaternion(qH); relRef.copy(qC).invert().multiply(qH).invert();
      if (act) { act.time = keep; mx.update(0); }
    }
    const pivotBase = pivot.quaternion.clone();
    const a0 = V3(), a1 = V3(), a2 = V3(), a3 = V3(), back = V3(), sp = V3();
    let lastBeat = -1, emitAcc = 0;
    SUIT.update = (t, dt) => {
      if (!SUIT.isOn) return;
      // helmet nod (a share of the head's motion against the chest)
      bone('Chest').getWorldQuaternion(qC); bone('Head').getWorldQuaternion(qH);
      rel.copy(qC).invert().multiply(qH).multiply(relRef);              // change of the head against the chest since the fitting pose
      pivot.quaternion.copy(ident.identity().slerp(rel, .33)).multiply(pivotBase);   // in the chest's frame
      // light inside the helmet, lamps, LEDs
      const beat = A.beat || 0, bass = A.bass || 0;
      GLASS_U.uGlow.value += ((.35 + bass * .7 + beat * .5) - GLASS_U.uGlow.value) * (1 - Math.exp(-dt * 12));
      H.spot.intensity = 26 + beat * 10;
      coneMat.uniforms.uK.value = .8 + beat * .35;
      const bc = A.beatCount || 0;
      SUIT.leds.forEach((l, i) => { l.material.emissiveIntensity = (bc % 3 === i ? 2.2 + beat * 2 : .12) + (i === 2 ? bass * .6 : 0); });
      // hoses: from the helmet inlets back and down to the tank valves
      pivot.updateWorldMatrix(true, true);
      for (let i = 0; i < 2; i++) {
        H.inlets[i].getWorldPosition(a0); tankTops[i].updateWorldMatrix(true, false); tankTops[i].getWorldPosition(a3);
        back.set(0, 0, -1).transformDirection(H.g.matrixWorld);
        a1.copy(a0).addScaledVector(back, .55); a1.y -= .1;
        a2.copy(a3); a2.y += .55; a2.addScaledVector(back, .15);
        stage.worldToLocal(a0); stage.worldToLocal(a1); stage.worldToLocal(a2); stage.worldToLocal(a3);
        hoses[i].userData.set(a0, a1, a2, a3);
      }
      // bubbles: a steady trickle, a burst on every beat (bigger with the bass)
      H.spout.getWorldPosition(sp); stage.worldToLocal(sp);
      emitAcc += dt * 7;
      if (bc !== lastBeat) { if (lastBeat >= 0) emitAcc += 5 + bass * 9; lastBeat = bc; }
      const n = emitAcc | 0; if (n) { bubbles.userData.emit(sp, n); emitAcc -= n; }
      bubbles.userData.step(t, dt);
    };
    SUIT.on = (yes) => {
      SUIT.isOn = yes;
      for (const p of SUIT.parts) p.visible = yes;
      for (const o of SUIT.hidden) o.visible = !yes;
    };
    for (const mat of SUIT.mats) { mat.envMap = scene.environment; mat.envMapIntensity = .55; }
    SUIT.on(true);
    SUIT.ready = true;
    DJ.suit = SUIT;
  }
  // the floor under the model (its Root bone stands on it)
  const FLOOR_Y = m => m.getObjectByName('Root').getWorldPosition(V3()).y - .05;

  // the model loads on its own time, the updater list may come later too: wait for both
  (function hook() {
    if (typeof updaters === 'undefined' || !DJ.model || !DJ.mixer || !DJ.dress) return setTimeout(hook, 100);
    dress();
    updaters.push((t, dt) => SUIT.update(t, dt));
  })();
}
