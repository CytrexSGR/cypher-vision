// Cypher Vision · 13b-uw-leben (classic script, part of the under-water world: loaded after 13a-uw-wrack)
// Corals, bubble cracks, marine snow, the pressure wave, the fish schools, seahorses and jellyfish. Shares the world's handles through window.__unterwasser._L.
{
  const L = window.__unterwasser._L;
  const {
    BAR, GLSL_WAVE, POI, rnd, rockMat, SEABED, SURFACE, UW, V, WRECK, WU
  } = L;

  // ---- glowing corals: branches and tips, instanced per colour; mids → glow, the corals cue flashes them
  const CORALS = { mats: [], lights: [] };
  {
    // corals looked one-sided in shape and colour: before, one kind (a
    // stick with a ball) in four flat colours. Now the kinds below, every piece its own colour from a reef palette, darker at the base;
    // the glow (mids, stabs, the corals cue) lights each in its own colour
    const glowCols = [0xff3399, 0xff7a33, 0x33ffd5, 0xaa55ff];
    const spots = [];
    for (let i = 0; i < 60; i++) { const a = rnd(0, 6.3), r = rnd(34, 58); spots.push(V(Math.cos(a) * r, SEABED + Math.max(0, 62 - r) * .55 + 1, Math.sin(a) * r)); }   // on the reef shoulder
    spots.push(...WRECK.coralSpots);                                // on the wreck: deck edges, coamings, at its foot
    for (const v of POI.vents) for (let i = 0; i < 3; i++) spots.push(v.clone().add(V(rnd(-14, 14), 0, rnd(-14, -5))));   // behind the crack, out of the vent shot
    for (let i = spots.length - 1; i >= 0; i--) if (WRECK.onPath(spots[i].x, spots[i].z, 9)) spots.splice(i, 1);    // not in the wreck shot's face
    for (let i = 0; i < 8; i++) spots.push(POI.kelp.clone().add(V(rnd(-60, 60), 0, rnd(-60, 60))));
    // the kinds after a reference photo (2026-10-18, five or six basic kinds): soft-coral trees (thick pale stems,
    // the ends crowded with polyp knobs), finger leather (blunt fingers from a cushion), toadstool leather (a wavy cap on a short stem, a
    // fuzzy top), gorgonian fans, lettuce coral (upright wavy leaves), feather coral (fine swaying strands), fine branching stony coral,
    // and a few brain corals and tube sponges. Every spot is a patch of several kinds packed together, as on a real reef.
    const PAL = {
      tree:   [0xf2a0c0, 0xe0607a, 0xc070d8, 0xff9a6a, 0xf8d8e8, 0xd84a6a, 0xffc070],
      finger: [0xf08a3a, 0xe8b070, 0xd8705a, 0xc8a080, 0xe86a8a],
      stool:  [0xc8786a, 0xb08a58, 0xd0607a, 0x98a860, 0xa87048],
      fan:    [0x7a3a7a, 0xa84438, 0xb8862a, 0x9a4a6a, 0x5a4a8a],
      leaf:   [0xc8d040, 0x9ab040, 0xb88a3a, 0x7aa868, 0xd8b848],
      feather:[0xf0e8d8, 0xe8d8f0, 0xd8f0e8, 0xf8e0c8],
      branch: [0x5e7fd0, 0xd8573e, 0x7fb3c8, 0xe39a3b, 0xf0e6d6, 0x9c4fb0],
      brain:  [0x8fae4a, 0xc79a4c, 0xd07a8a, 0x6fa88a],
      tube:   [0xe0782e, 0x8a4ab8, 0xe8c040, 0x4a8ad0] };
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const tint = (hex, l = 0) => new THREE.Color(hex).offsetHSL(rnd(-.03, .03), rnd(-.1, .05), rnd(-.08, .06) + l);
    // the material: white base, the instance colour carries hue and glow. grad: base darker (geometry y 0 → 1, lo = how dark);
    // sway: the top bends with the current (world space); polyp: a fuzz of small polyps over the surface; brain: meandering grooves;
    // tube: dark inside
    const coralMat = (o = {}) => {
      const mat = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .1, roughness: .8 }, o.m || {}));
      mat.onBeforeCompile = sh => {
        sh.uniforms.uTime = U.uTime;
        sh.vertexShader = 'uniform float uTime; varying float vGrad; varying vec3 vBW;\n' + sh.vertexShader
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n vGrad = clamp(position.y, 0., 1.);')
          .replace('#include <project_vertex>', `
            vec4 mvPosition = vec4(transformed, 1.);
            #ifdef USE_INSTANCING
              mvPosition = instanceMatrix * mvPosition;
            #endif
            ${o.sway ? `{ float sw = vGrad * vGrad * ${o.sway.toFixed(2)}; vec3 b = instanceMatrix[3].xyz;
              mvPosition.x += sin(uTime * 1.1 + b.x * .37 + b.z * .21) * sw; mvPosition.z += cos(uTime * .9 + b.z * .33) * sw * .7; }` : ''}
            vBW = (modelMatrix * mvPosition).xyz;
            mvPosition = modelViewMatrix * mvPosition;
            gl_Position = projectionMatrix * mvPosition;`);
        sh.fragmentShader = 'varying float vGrad; varying vec3 vBW;\n' + sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
            ${o.grad ? `diffuseColor.rgb *= mix(${(o.lo ?? .45).toFixed(2)}, 1.15, smoothstep(0., 1., vGrad));` : ''}
            ${o.polyp ? `{ vec3 q = vBW * ${(o.polyp).toFixed(1)}; vec3 f = fract(q) - .5; vec3 i = floor(q);
              float h = fract(sin(dot(i, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
              float dot1 = smoothstep(.42, .18, length(f + (h - .5) * .3));
              diffuseColor.rgb *= mix(.72, 1.18, dot1); }` : ''}
            ${o.brain ? `{ vec2 q = vBW.xz * 1.6 + vBW.y * .7; q += vec2(sin(q.y * 1.7), cos(q.x * 1.5)) * .7;
              float v = sin(q.x * 3. + sin(q.y * 2.3) * 2.2); diffuseColor.rgb *= mix(.4, 1.12, smoothstep(-.35, .5, v)); }` : ''}
            ${o.tube ? 'if (!gl_FrontFacing) diffuseColor.rgb *= .22;' : ''}`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;');
      };
      const key = 'uw-coral-' + JSON.stringify({ ...o, m: o.m ? Object.keys(o.m) : 0 });
      mat.customProgramCacheKey = () => key;
      return mat;
    };
    // the fan: a lattice drawn once, white on transparent, used as alpha
    const fanTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
      g.strokeStyle = '#fff'; g.lineCap = 'round';
      const tips = [];
      const grow = (x, y, a, l, w, d) => {
        const x2 = x + Math.cos(a) * l, y2 = y - Math.sin(a) * l;
        g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        if (d === 0) { tips.push([x2, y2]); return; }
        for (const s of [-1, 1]) grow(x2, y2, a + s * rnd(.25, .5), l * rnd(.72, .86), w * .72, d - 1);
      };
      grow(256, 510, Math.PI / 2, 110, 14, 7);
      g.lineWidth = 1.6;                                            // the net between the branches
      for (let i = 0; i < 2500; i++) { const [ax, ay] = pick(tips), [bx, by] = pick(tips); if (Math.hypot(ax - bx, ay - by) < 45) { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'destination-in';                // only inside the fan's outline
      const gr = g.createRadialGradient(256, 512, 40, 256, 512, 470); gr.addColorStop(.85, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
    })();
    const up = V(0, 1, 0);
    const geo = {
      stem:   (() => { const g = new THREE.CylinderGeometry(.6, 1, 1, 7, 2); g.translate(0, .5, 0); return g; })(),     // tree stems and stony branches
      knob:   new THREE.SphereGeometry(1, 8, 6),                                                                         // polyp knobs, finger and branch tips
      mound:  new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2),                                       // cushions, brain corals
      finger: (() => { const g = new THREE.CylinderGeometry(.85, 1, 1, 9, 3); g.translate(0, .5, 0); return g; })(),
      cap:    (() => {                                                // toadstool: a dome with a wavy, slightly drooping rim
        const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, r = t; pts.push(new THREE.Vector2(r, .3 * Math.cos(t * 1.4) - .08 * t * t * t)); }
        const g = new THREE.LatheGeometry(pts, 48), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
          p.setY(i, p.getY(i) + Math.sin(a * 7) * .1 * Math.max(0, r - .55) / .45 + Math.sin(a * 3 + 1) * .05 * r); }
        g.computeVertexNormals(); return g; })(),
      leaf:   (() => {                                                // lettuce: a sheet that widens upwards, wavy along its edge, curled
        const g = new THREE.PlaneGeometry(1, 1, 18, 10); g.translate(0, .5, 0); const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i);
          p.setXYZ(i, x * (.35 + .9 * y), y, Math.sin(x * 9 + y * 2) * .09 * y + (x * x) * .5 * y + y * y * .15); }
        g.computeVertexNormals(); return g; })(),
      fan:    (() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, .5, 0); return g; })(),
      strand: (() => { const g = new THREE.CylinderGeometry(.35, 1, 1, 5, 5); g.translate(0, .5, 0); return g; })(),
      tube:   (() => { const g = new THREE.CylinderGeometry(.42, .34, 1, 14, 1, true); g.translate(0, .5, 0); return g; })() };
    const mats = {
      stem: coralMat({ grad: true, lo: .6 }), knob: coralMat({ m: { roughness: .65 } }), mound: coralMat({ polyp: 9 }),
      brain: coralMat({ brain: true, m: { roughness: .9 } }), finger: coralMat({ grad: true, lo: .7, polyp: 11 }),
      cap: coralMat({ polyp: 14, m: { side: THREE.DoubleSide, roughness: .9 } }), leaf: coralMat({ grad: true, lo: .5, m: { side: THREE.DoubleSide, roughness: .6 } }),
      fan: coralMat({ grad: true, m: { alphaMap: fanTex, alphaTest: .35, side: THREE.DoubleSide } }),
      strand: coralMat({ grad: true, lo: .7, sway: .45, m: { roughness: .6 } }), puff: coralMat({ sway: .45, m: { roughness: .6 } }),
      tube: coralMat({ grad: true, tube: true, m: { side: THREE.DoubleSide } }),
      rubK: coralMat({ m: { roughness: .95, emissiveIntensity: 0 } }), rubS: coralMat({ m: { roughness: .95, emissiveIntensity: 0 } }) };   // dead rubble: no glow
    const meshOf = { stem: 'stem', knob: 'knob', mound: 'mound', brain: 'mound', finger: 'finger', cap: 'cap', leaf: 'leaf', fan: 'fan', strand: 'strand', puff: 'knob', tube: 'tube', rubK: 'knob', rubS: 'stem' };
    const B = Object.fromEntries(Object.keys(mats).map(k => [k, { m: [], c: [] }]));
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ax = V();
    const put = (k, pos, q, sc, col) => { B[k].m.push(M.clone().compose(pos, q, sc)); B[k].c.push(col); };
    const qUp = d => new THREE.Quaternion().setFromUnitVectors(up, d);
    const qYaw = (tilt = .1) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-tilt, tilt), rnd(0, 6.3), rnd(-tilt, tilt)));
    const spread = (dir, a0, a1, lift = .25) => { ax.set(rnd(-1, 1), 0, rnd(-1, 1)).cross(dir).normalize(); const d = dir.clone().applyAxisAngle(ax, rnd(a0, a1)); d.y += lift; return d.normalize(); };
    // stony branching: thin, many forks, rounded ends
    const branch = (pos, dir, len, rad, depth, col) => {
      put('stem', pos, qUp(dir), V(rad, len, rad), col);
      const end = pos.clone().addScaledVector(dir, len);
      if (depth === 0) { put('knob', end, qUp(dir), V(rad * .62, rad * .8, rad * .62), col.clone().offsetHSL(0, -.1, .12)); return; }
      for (let i = 0, n = 2 + Math.floor(rnd(0, 2.2)); i < n; i++) branch(end.clone().addScaledVector(dir, -len * .04), spread(dir, .35, .75), len * rnd(.6, .8), rad * .66, depth - 1, col);
    };
    // soft-coral tree: pale fleshy stems, the ends (and a little along) crowded with saturated polyp knobs
    const tree = (pos, sc) => {
      const col = tint(pick(PAL.tree)), stemCol = col.clone().lerp(new THREE.Color(0xf4ece8), .55);
      const knobs = (at, r, n) => { for (let i = 0; i < n; i++) { const s = rnd(.09, .17) * sc; put('knob', at.clone().add(V(rnd(-r, r), rnd(-r * .4, r), rnd(-r, r))), Q, V(s, s, s), col.clone().offsetHSL(rnd(-.02, .02), 0, rnd(-.08, .08))); } };
      const grow = (p, dir, len, rad, d) => {
        put('stem', p, qUp(dir), V(rad, len, rad), stemCol);
        const end = p.clone().addScaledVector(dir, len);
        knobs(p.clone().addScaledVector(dir, len * .6), rad * 1.5, d === 0 ? 2 : 1);
        if (d === 0) { knobs(end, .35 * sc, 10 + Math.floor(rnd(0, 6))); return; }
        for (let i = 0, n = 2 + Math.floor(rnd(0, 2)); i < n; i++) grow(end, spread(dir, .4, .85, .35), len * rnd(.55, .75), rad * .62, d - 1);
      };
      grow(pos, V(rnd(-.2, .2), 1, rnd(-.2, .2)).normalize(), rnd(1, 1.5) * sc, .32 * sc, 3);
    };
    const KINDS = { tree: 3, finger: 2, stool: 2, fan: 2, leaf: 2, feather: 2, branch: 2, brain: 1, tube: 1 };
    const BAG = Object.entries(KINDS).flatMap(([k, n]) => Array(n).fill(k));
    const place = (kind, base, sc) => {
      if (kind === 'tree') tree(base, sc);
      else if (kind === 'branch') branch(base, V(rnd(-.25, .25), 1, rnd(-.25, .25)).normalize(), rnd(.9, 1.3) * sc, .13 * sc, 4, tint(pick(PAL.branch)));
      else if (kind === 'finger') {                                 // a cushion with blunt fingers, some forked once
        const col = tint(pick(PAL.finger)), r = rnd(.9, 1.5) * sc;
        put('mound', base.clone().add(V(0, -.15, 0)), qYaw(), V(r, r * .45, r), col.clone().offsetHSL(0, 0, -.06));
        for (let i = 0, n = 12 + Math.floor(rnd(0, 12)); i < n; i++) {
          const a = rnd(0, 6.3), o = Math.sqrt(rnd(0, 1)) * r * .8, d = V(Math.cos(a) * o * .5, 1, Math.sin(a) * o * .5).normalize();
          const p = base.clone().add(V(Math.cos(a) * o, r * .25, Math.sin(a) * o)), l = rnd(.6, 1.6) * sc, w = rnd(.16, .26) * sc;
          put('finger', p, qUp(d), V(w, l, w), col); put('knob', p.clone().addScaledVector(d, l), Q, V(w * .85, w * .85, w * .85), col);
          if (Math.random() < .3) { const d2 = spread(d, .3, .6, .2), p2 = p.clone().addScaledVector(d, l * .6), l2 = l * .55;
            put('finger', p2, qUp(d2), V(w * .8, l2, w * .8), col); put('knob', p2.clone().addScaledVector(d2, l2), Q, V(w * .7, w * .7, w * .7), col); }
        }
      } else if (kind === 'stool') {                                // toadstool leather: a short stem, a big wavy cap
        const col = tint(pick(PAL.stool), -.05), r = rnd(.8, 1.6) * sc, h = rnd(.5, .9) * sc, q = qYaw(.25);
        put('stem', base.clone(), q, V(r * .32, h, r * .32), col.clone().offsetHSL(0, -.1, .05));
        put('cap', base.clone().add(V(0, h * .95, 0)), q, V(r, r * 1.1, r), col);
      } else if (kind === 'fan') {
        for (let k = 0, n = 1 + Math.floor(rnd(0, 2.5)); k < n; k++) { const h = rnd(2.5, 5) * sc;
          put('fan', base.clone().add(V(rnd(-1, 1), -.2, rnd(-1, 1))), qYaw(.12), V(h * rnd(.9, 1.2), h, 1), tint(pick(PAL.fan))); }
      } else if (kind === 'leaf') {                                 // lettuce: upright leaves turned every way, overlapping
        const col = tint(pick(PAL.leaf));
        for (let k = 0, n = 5 + Math.floor(rnd(0, 6)); k < n; k++) { const s = rnd(.8, 1.7) * sc;
          put('leaf', base.clone().add(V(rnd(-.9, .9), -.1, rnd(-.9, .9))), qYaw(.45), V(s * rnd(.9, 1.3), s, s), col.clone().offsetHSL(rnd(-.02, .02), 0, rnd(-.07, .07))); }
      } else if (kind === 'feather') {                              // feather coral: a tuft of fine strands with pale puffs, swaying
        const col = tint(pick(PAL.feather));
        for (let k = 0, n = 40 + Math.floor(rnd(0, 30)); k < n; k++) {
          const a = rnd(0, 6.3), o = rnd(0, 1), d = V(Math.cos(a) * o * 1.3, 1, Math.sin(a) * o * 1.3).normalize(), l = rnd(.7, 1.7) * sc;
          const p = base.clone().add(V(Math.cos(a) * o * .6, -.1, Math.sin(a) * o * .6));
          put('strand', p, qUp(d), V(.045 * sc, l, .045 * sc), col);
          if (k % 2 === 0) put('puff', p.clone().addScaledVector(d, l), Q, V(.1 * sc, .14 * sc, .1 * sc), col.clone().offsetHSL(0, 0, .05));
        }
      } else if (kind === 'brain') { const r = rnd(1, 2) * sc;
        put('brain', base.clone().add(V(0, -.25 * r, 0)), qYaw(.05), V(r, r * rnd(.55, .75), r), tint(pick(PAL.brain)));
      } else {
        const col = tint(pick(PAL.tube));
        for (let k = 0, n = 3 + Math.floor(rnd(0, 4)); k < n; k++) { const h = rnd(1, 3.2) * sc, r = rnd(.5, .9) * sc;
          put('tube', base.clone().add(V(rnd(-1, 1), -.2, rnd(-1, 1))), qUp(V(rnd(-.25, .25), 1, rnd(-.25, .25)).normalize()), V(r, h, r), col.clone().offsetHSL(0, 0, rnd(-.06, .06))); }
      }
    };
    // a patch per spot: six to ten kinds packed round the spot (1.5–6.5 m), each set on the ground where it stands
    {
      const ground = []; scene.traverse(o => { if (o.isMesh && (o.material === rockMat || o.material === L.SAND_MAT)) ground.push(o); });
      const rc = new THREE.Raycaster(), down = V(0, -1, 0), wreckSet = new Set(WRECK.coralSpots);
      let hitSand = false;                                         // what the last yAt landed on
      const yAt = (x, z, y0) => { rc.set(V(x, SURFACE + 20, z), down); const h = rc.intersectObjects(ground, false)[0]; hitSand = !!h && h.object.material === L.SAND_MAT; return h ? h.point.y : y0; };
      // 2026-10-18: on the photo no bare rock is left and the floor is pale coral rubble.
      // So round every patch: low encrusting cushions and small leaves between the kinds, and a skirt of rubble (pale broken pieces)
      const RUB = [0xe8e0d0, 0xd8cdb8, 0xf0e8e0, 0xc8b8a8, 0xe8d0c8];
      // rubble lies on sand only (on the rock it read as litter, seen 2026-10-18), small and in the sand's own dim tone
      const rubble = (x, z) => {
        const y = yAt(x, z, 0); if (!hitSand) return;
        { const s = rnd(.06, .2), col = tint(pick(RUB)).multiplyScalar(.6);
          if (Math.random() < .5) put('rubK', V(x, y, z), qYaw(1.5), V(s * rnd(.8, 1.6), s * .6, s), col);
          else put('rubS', V(x, y + s * .2, z), qUp(V(rnd(-1, 1), rnd(-.2, .2), rnd(-1, 1)).normalize()), V(s * .35, s * rnd(2, 4), s * .35), col);
        }
      };
      const skirt = (sp, n, R) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), o = Math.sqrt(rnd(0, 1)) * R; rubble(sp.x + Math.cos(a) * o, sp.z + Math.sin(a) * o); } };
      const fill = (sp, n, R) => {
        for (let i = 0; i < n; i++) {
          const a = rnd(0, 6.3), o = rnd(1, R), x = sp.x + Math.cos(a) * o, z = sp.z + Math.sin(a) * o, y = yAt(x, z, sp.y);
          if (Math.random() < .6) { const r = rnd(.6, 1.4); put('mound', V(x, y - .12 * r, z), qYaw(.25), V(r, r * rnd(.18, .3), r * rnd(.6, 1)), tint(pick([...PAL.finger, ...PAL.leaf]), -.15).offsetHSL(0, -.25, 0)); }   // flat crusts, not balls
          else { const s = rnd(.5, .9); put('leaf', V(x, y - .05, z), qYaw(.5), V(s, s * .7, s), tint(pick(PAL.leaf))); }
        }
      };
      spots.forEach(sp => {
        if (!wreckSet.has(sp)) fill(sp, 6 + Math.floor(rnd(0, 6)), 6);   // no rubble: it looked like a field of debris (2026-10-18)
        const onWreck = wreckSet.has(sp), n = onWreck ? 1 + Math.floor(rnd(0, 2)) : 6 + Math.floor(rnd(0, 5));
        for (let i = 0; i < n; i++) {
          const a = rnd(0, 6.3), o = i === 0 ? 0 : onWreck ? rnd(.5, 1.8) : rnd(1.5, 6.5), x = sp.x + Math.cos(a) * o, z = sp.z + Math.sin(a) * o;
          place(pick(BAG), V(x, onWreck ? sp.y : yAt(x, z, sp.y), z), rnd(.85, 1.6));
        }
      });
    }
    for (const [k, b] of Object.entries(B)) {
      if (!b.m.length) continue;
      const IM = new THREE.InstancedMesh(geo[meshOf[k]], mats[k], b.m.length);
      b.m.forEach((m, i) => { IM.setMatrixAt(i, m); IM.setColorAt(i, b.c[i]); });
      IM.computeBoundingSphere(); scene.add(IM);
      const bright = k === 'knob' || k === 'puff';
      if (k !== 'rubK' && k !== 'rubS') CORALS.mats.push({ mat: mats[k], k: bright ? .28 : .12, f: bright ? 1.6 : .8 });
    }
    CORALS.counts = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.m.length]));
    CORALS.mats.push(...WRECK.coralMats);                             // the anemones on the wreck flash with them
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + .4, l = new THREE.PointLight(glowCols[i], 10, 70, 1.6);
      l.position.set(Math.cos(a) * 46, SEABED + 18, Math.sin(a) * 46); scene.add(l); CORALS.lights.push(l);
    }
  }

  // ---- the bubble cracks: dark slits in the floor with a faint glow, bubbles rise out of them
  const BUB = { n: 1400, list: [], next: 0 };
  {
    const crackMat = new THREE.MeshBasicMaterial({ color: 0x010304 }), seamMat = new THREE.MeshBasicMaterial({ color: 0x1a6a7a, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const v of POI.vents) {
      const a = rnd(0, 3.14);
      const mound = new THREE.Mesh(new THREE.ConeGeometry(9, 4, 9, 1, true), rockMat); mound.position.copy(v).add(V(0, 1, 0)); scene.add(mound);
      const crack = new THREE.Mesh(new THREE.BoxGeometry(9, .6, 1.4), crackMat); crack.position.copy(v).add(V(0, 3, 0)); crack.rotation.y = a; scene.add(crack);
      const seam = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.4), seamMat); seam.rotation.set(-Math.PI / 2, 0, a); seam.position.copy(v).add(V(0, 3.35, 0)); scene.add(seam);
    }
    // a ring sprite: a bubble is bright at its rim
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 10, 32, 32, 31);
    gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(.75, 'rgba(255,255,255,.35)'); gr.addColorStop(.92, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const ring = new THREE.CanvasTexture(c);
    const pos = new Float32Array(BUB.n * 3).fill(-9999);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    BUB.pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: ring, size: 1.3, color: 0xbfefff, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending }));
    BUB.pts.frustumCulled = false; scene.add(BUB.pts);
    for (let i = 0; i < BUB.n; i++) BUB.list.push({ on: false, p: V(), v: 0, ph: 0, w: 0, d: V(), top: 0 });
    BUB.emit = (vent, n = 1, fast = 1) => {
      for (let k = 0; k < n; k++) {
        const b = BUB.list[BUB.next]; BUB.next = (BUB.next + 1) % BUB.n;
        b.on = true; b.p.copy(POI.vents[vent]).add(V(rnd(-3.5, 3.5), 3.5, rnd(-1, 1)));
        b.v = rnd(6, 11) * fast; b.ph = rnd(0, 6.3); b.w = rnd(.6, 1.6); b.d.set(0, 0, 0); b.top = SEABED + 170;
      }
    };
    // bubbles anywhere (torpedo wake, muzzle, detonation): spread round a point, thrown outwards, slowing down
    BUB.emitAt = (p, n = 1, spread = 1, fast = 1, out = 0) => {
      for (let k = 0; k < n; k++) {
        const b = BUB.list[BUB.next]; BUB.next = (BUB.next + 1) % BUB.n;
        b.on = true; b.p.copy(p).add(V(rnd(-spread, spread), rnd(-spread, spread), rnd(-spread, spread)));
        b.v = rnd(3, 8) * fast; b.ph = rnd(0, 6.3); b.w = rnd(.6, 1.6); b.d.set(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).setLength(rnd(0, out));
        b.top = Math.min(SURFACE - 5, p.y + 140);
      }
    };
    BUB.update = (t, dt, wave) => {
      const pa = BUB.pts.geometry.attributes.position;
      BUB.list.forEach((b, i) => {
        if (!b.on) return;
        b.v = Math.min(b.v + dt * 2, 22);
        b.p.y += b.v * dt; b.p.x += Math.sin(t * 3 * b.w + b.ph) * dt * 2.2; b.p.z += Math.cos(t * 2.6 * b.w + b.ph) * dt * 2.2;
        if (b.d.lengthSq() > .01) { b.p.addScaledVector(b.d, dt); b.d.multiplyScalar(Math.exp(-dt * 1.8)); }
        if (wave) b.p.add(wave(b.p, dt));
        if (VORT.s > .001) b.p.add(vortexCPU(b.p, dt, 4));
        if (b.p.y > b.top) { b.on = false; pa.setXYZ(i, 0, -9999, 0); return; }
        pa.setXYZ(i, b.p.x, b.p.y, b.p.z);
      });
      pa.needsUpdate = true;
    };
  }

  // ---- marine snow: drifting specks in a box that travels with the camera (all in the shader)
  {
    const n = 6000, pos = new Float32Array(n * 3), rs = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos.set([rnd(0, 360), rnd(0, 200), rnd(0, 360)], i * 3); rs[i] = Math.random(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aR', new THREE.BufferAttribute(rs, 1));
    const snow = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU, map: { value: DOT } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: GLSL_WAVE + `
        uniform float uTime, uFogD, uVortSpin; uniform vec3 uCam; uniform vec4 uVort; attribute float aR; varying float vA;
        void main(){
          vec3 box = vec3(360., 200., 360.);
          vec3 drift = vec3(sin(uTime * .05 + aR * 6.) * 3. + uTime * .6, -uTime * (.4 + aR * .6), cos(uTime * .04 + aR * 9.) * 3.);
          vec3 w = mod(position + drift - uCam + box * .5, box) - box * .5 + uCam;
          w += wavePush(w, 9.);
          {                                                                  // the vortex: the water turns round its axis, faster near it
            vec3 rel = w - uVort.xyz; float rr = length(rel.xz);
            float ang = uVortSpin * (1. + 34. / (rr + 7.)) * exp(-rr / 55.);
            float cs = cos(ang), sn = sin(ang);
            rel.xz = mat2(cs, -sn, sn, cs) * rel.xz * (1. - uVort.w * .3 * exp(-rr / 40.));
            rel.y += uVort.w * 14. * exp(-rr / 35.);
            w = uVort.xyz + rel;
          }
          vec4 mv = viewMatrix * vec4(w, 1.);
          float d = -mv.z;
          gl_PointSize = clamp((.35 + aR * .6) * 170. / max(d, 1.), 1., 5.);           // fine specks, a few near ones a little larger
          vA = exp(-uFogD * uFogD * d * d * 2.) * (.2 + aR * .3) * smoothstep(1.5, 6., d);  // fade out far away and right at the lens
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform sampler2D map; varying float vA;
        void main(){ float a = texture2D(map, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(.7,.85,.95) * a, a); }`
    }));
    snow.frustumCulled = false; scene.add(snow);
  }

  // ---- the pressure wave: a faint glassy shell out of the DJ and a light that runs with it
  const WAVE = {};
  {
    WAVE.mat = new THREE.ShaderMaterial({
      uniforms: { uS: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `varying vec3 vN, vV; void main(){ vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uS; varying vec3 vN, vV;
        void main(){ float f = pow(1. - abs(dot(vN, vV)), 3.); float a = f * uS * .55; gl_FragColor = vec4(vec3(.5,.9,1.) * a, a); }`
    });
    WAVE.shell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), WAVE.mat); WAVE.shell.visible = false; scene.add(WAVE.shell);
    WAVE.light = new THREE.PointLight(0x66ddff, 0, 160, 1.3); scene.add(WAVE.light);
  }
  const pressure = (strength = 1, len = 1.8, at = POI.dj) => { UW.wave.t0 = clock.elapsedTime; UW.wave.k = strength; UW.wave.len = len; UW.wave.c.copy(at); };
  // the wave's push on things moved on the CPU (fish, bubbles): velocity outwards where the front passes
  const tmpW = V();
  const wavePushCPU = (p, dt) => {
    const s = WU.uWaveS.value; if (s <= 0) return tmpW.set(0, 0, 0);
    tmpW.subVectors(p, UW.wave.c); const d = tmpW.length() || 1;
    return tmpW.multiplyScalar(s * Math.exp(-Math.abs(d - WU.uWave.value.w) / 9) * 70 * dt / d);
  };

  // ---- sea life
  // the bodies below are lofted from measured profiles, with patterns and motion in the shaders; the species with a picture
  //   (media/unterwasser-modelle/, not in git: media/ is ignored) swap to a body built from it once it loads, see "species from pictures"
  const SUNV = { value: V(0, 1, 0) };                                  // the light direction in view space (glints), set every frame
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), FM = new THREE.Matrix4(), FQ = new THREE.Quaternion(), FS = V();
  // a body lofted along z (tail -0.5 … snout +0.5, length 1): elliptic rings sized by a height profile, fins as flat triangles
  const fishGeo = o => {
    const H = o.h, W = o.w, RS = 18, AS = 14, pos = [], fin = [], idx = [];
    const curve = new THREE.SplineCurve(o.prof.map(([s, h]) => new THREE.Vector2(s, h)));
    const rings = [];
    for (let i = 0; i < RS; i++) {
      const q = curve.getPoint(i / (RS - 1)), z = q.x - .5, h = Math.max(q.y, .006);
      rings.push([z, h]);
      for (let k = 0; k <= AS; k++) {
        const a = k / AS * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        pos.push(ca * W * .5 * h * (1 - (o.lens ?? .3) * sa * sa), sa * H * .5 * h * (sa < 0 ? o.belly ?? 1 : 1) + H * h * (o.camber ?? 0), z); fin.push(0);
      }
    }
    for (let i = 0; i < RS - 1; i++) for (let k = 0; k < AS; k++) { const a = i * (AS + 1) + k, b = a + 1, c = a + AS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const hz = z => { for (let i = 0; i < RS - 1; i++) if (z <= rings[i + 1][0]) { const k = (z - rings[i][0]) / (rings[i + 1][0] - rings[i][0] || 1); return rings[i][1] + (rings[i + 1][1] - rings[i][1]) * k; } return 0; };
    const top = z => H * .5 * hz(z) + H * hz(z) * (o.camber ?? 0), bot = z => -H * .5 * hz(z) * (o.belly ?? 1) + H * hz(z) * (o.camber ?? 0);
    const tri = (a, b, c, f = 1) => { const n = pos.length / 3; pos.push(...a, ...b, ...c); fin.push(f, f, f); idx.push(n, n + 1, n + 2); };
    const T = o.tail ?? .22, F = o.fan ?? .55, z0 = -.47;
    if (o.flukes) {                                                    // whales and dolphins: the tail fin lies flat
      const r = [0, 0, z0], n = [0, 0, -.5 - T * (o.notch ?? .55)];
      for (const sg of [1, -1]) { const lead = [sg * F * .45, -.01, -.5 - T * .15], tip = [sg * F, -.03, -.5 - T], trail = [sg * F * .5, -.02, -.5 - T * .8];
        tri(r, lead, tip); tri(r, tip, trail); tri(r, trail, n); }
    } else {
      const ht = Math.max(top(z0), .01), r1 = [0, ht, z0], r2 = [0, -ht, z0], t1 = [0, H * F * .5, -.5 - T], nn = [0, 0, -.5 - T * (o.notch ?? .6)], t2 = [0, -H * F * .5, -.5 - T];
      tri(r1, t1, nn); tri(r1, nn, r2); tri(r2, nn, t2);
    }
    if (o.dorsal) { const [a, b, hgt, back] = o.dorsal, za = a - .5, zb = b - .5, zp = za + (zb - za) * (back ?? .35); tri([0, top(za) * .9, za], [0, top(zb) * .9, zb], [0, Math.max(top(za), top(zb)) + H * hgt, zp - (back ? .06 : 0)]); }
    if (o.anal) { const [a, b, hgt] = o.anal, za = a - .5, zb = b - .5; tri([0, bot(za) * .9, za], [0, bot(zb) * .9, zb], [0, Math.min(bot(za), bot(zb)) - H * hgt, za + (zb - za) * .4]); }
    if (o.pect) {                                                      // pectoral fins: out, down and back
      const [s, len, wid] = o.pect, z = s - .5, x = W * .5 * hz(z) * .8, y = bot(z) * .35;
      for (const sg of [1, -1]) { const r1 = [sg * x, y, z], r2 = [sg * x, y, z - wid], tip = [sg * (x + len * .8), y - len * .45, z - len * .55], mid = [sg * (x + len * .45), y - len * .25, z - len * .3 - wid * .9];
        tri(r1, tip, mid, 2); tri(r1, mid, r2, 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // the eye, a dark disc with a small highlight, on both flanks
  const EYE = (z, y, r) => `{ float e = length(vec2(lp.z - ${z}, lp.y - ${y})); float on = (1. - step(.5, vFin));
    fc = mix(fc, vec3(.012), smoothstep(${r}, ${r} * .72, e) * on);
    fc = mix(fc, vec3(.85), smoothstep(${r} * .3, ${r} * .1, length(vec2(lp.z - ${z} - ${r} * .3, lp.y - ${y} - ${r} * .3))) * on); }`;
  // a standard material with the swimming motion in the vertex shader and the pattern of the species in the fragment shader
  const fishMat = (key, o) => {
    const u = { uBeatF: { value: o.f }, uBeatA: { value: o.a }, uGlow: { value: 0 } };
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: o.metal ?? .25, roughness: o.rough ?? .55, side: THREE.DoubleSide, map: o.map ?? null, normalMap: o.normalMap ?? null, alphaTest: o.alphaTest ?? 0 });
    const swim = o.swim ?? `transformed.x += sin(bph - position.z * 6.5) * uBeatA * bend + sin(bph) * uBeatA * .12 * (1. - bend);`;
    if (o.belly) Object.assign(u, { uBelly: { value: o.belly }, uBellyK: { value: o.bellyK ?? 1 } });
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u, { uTime: U.uTime, uSunV: SUNV });
      if (o.belly) sh.fragmentShader = 'uniform sampler2D uBelly; uniform float uBellyK;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        vec4 sampledDiffuseColor = texture2D(map, vMapUv);
        if (!gl_FrontFacing) {                                            // the underside: its own picture, the outline stays the back's
          vec2 bu = vec2(vMapUv.x, 1. - (1. - vMapUv.y) * uBellyK); vec4 b = texture2D(uBelly, bu);
          sampledDiffuseColor.rgb = mix(vec3(.78,.79,.78), b.rgb, step(.5, b.a) * step(0., bu.y));
        }
        diffuseColor *= sampledDiffuseColor;`);
      sh.vertexShader = 'uniform float uTime, uBeatF, uBeatA; attribute float aFin; varying vec3 vLoc; varying float vFin, vIid;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float iid = float(gl_InstanceID), bend = smoothstep(${o.bendFrom ?? '.2'}, -.55, position.z);
        float bph = uTime * uBeatF * (.85 + fract(iid * .618) * .3) + iid * 1.7;
        ${swim}
        vLoc = position; vFin = aFin; vIid = iid;`);
      sh.fragmentShader = 'uniform float uTime, uGlow; uniform vec3 uSunV; varying vec3 vLoc; varying float vFin, vIid;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 lp = vLoc; vec3 fc = vec3(1.); ${o.pattern ?? ''} diffuseColor.rgb *= fc; }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 lp = vLoc; vec3 Rv = reflect(-normalize(vViewPosition), normal);
            totalEmissiveRadiance += vec3(.55,.75,.85) * pow(max(dot(Rv, uSunV), 0.), 9.) * ${(o.glint ?? 0).toFixed(2)} * (1. - step(.5, vFin));
            ${o.emis ?? ''} }`);
    };
    mat.customProgramCacheKey = () => 'uw-fish-' + key;
    mat.userData.u = u;
    return mat;
  };
  const SPECIES = {
    silver: { geo: { h: .22, w: .11, prof: [[0, .1], [.12, .2], [.3, .72], [.55, 1], [.78, .86], [.92, .52], [1, .06]], tail: .2, fan: .7, dorsal: [.45, .6, .28], anal: [.22, .3, .15] },
      mat: { f: 15, a: .07, metal: .75, rough: .3, glint: 1.4, pattern: `
        fc = mix(vec3(.78,.82,.85), vec3(.08,.15,.24), smoothstep(-.012, .03, lp.y));
        fc *= 1. - .32 * smoothstep(.007, .0, abs(lp.y - .012)) * step(-.42, lp.z);
        fc = mix(fc, vec3(.5,.56,.6), step(.5, vFin) * .8);` + EYE(.405, .018, .024) } },
    reef: { geo: { h: .32, w: .12, prof: [[0, .1], [.1, .18], [.28, .75], [.5, 1], [.75, .9], [.9, .55], [1, .08]], belly: 1.05, tail: .22, fan: .7, notch: .7, dorsal: [.3, .72, .2, .5], anal: [.2, .35, .2] },
      mat: { f: 11, a: .06, metal: .3, rough: .45, glint: .5, pattern: `
        fc = vec3(.93,.72,.16);
        float st = abs(fract(lp.y * 27. + .5) - .5);
        fc = mix(fc, vec3(.32,.6,.95), smoothstep(.15, .07, st) * step(-.035, lp.y) * step(lp.z, .43) * step(-.43, lp.z) * (1. - step(.5, vFin)));
        fc = mix(fc, vec3(.96,.93,.86), smoothstep(-.035, -.09, lp.y) * (1. - step(.5, vFin)));
        fc = mix(fc, vec3(.98,.8,.22), step(.5, vFin));` + EYE(.37, .03, .03) } },
    butterfly: { geo: { h: .66, w: .1, prof: [[0, .12], [.1, .22], [.25, .8], [.5, 1], [.72, .86], [.88, .45], [1, .05]], camber: .03, tail: .14, fan: .5, notch: .05, dorsal: [.22, .72, .2, .62], anal: [.2, .5, .17] },
      mat: { f: 7, a: .035, metal: .15, rough: .5, glint: .25, pattern: `
        fc = vec3(.94,.93,.88);
        fc = mix(fc, vec3(.04), smoothstep(.04, .025, abs(lp.z - .3 + lp.y * .15)));
        fc = mix(fc, vec3(.04), smoothstep(.085, .065, abs(lp.z + .03 + lp.y * .5)) * step(-.3, lp.y));
        fc = mix(fc, vec3(.98,.8,.1), clamp(smoothstep(-.14, -.3, lp.z) + step(.5, vFin) * .85, 0., 1.));` + EYE(.32, .06, .035) } },
    glow: { geo: { h: .21, w: .1, prof: [[0, .12], [.12, .22], [.3, .78], [.55, 1], [.8, .92], [.94, .6], [1, .1]], tail: .2, fan: .6, dorsal: [.45, .58, .2], anal: [.25, .38, .14] },
      mat: { f: 12, a: .06, metal: .55, rough: .35, glint: .5, pattern: `
        fc = mix(vec3(.25,.27,.29), vec3(.07,.075,.085), smoothstep(-.05, .02, lp.y));` + EYE(.4, .022, .045),
        emis: `
          float row = min(abs(lp.y + .052), abs(lp.y + .078));
          float dots = smoothstep(.011, .004, length(vec2((fract(lp.z * 15.) - .5) / 15., row))) * step(abs(lp.z), .37) * (1. - step(.5, vFin));
          float eg = smoothstep(.03, .012, length(vec2(lp.z - .4, lp.y - .022)));
          totalEmissiveRadiance += vec3(.25,.75,1.) * (dots * 5. + eg * .8) * uGlow * (.7 + .3 * sin(uTime * 3. + vIid));` } },
    grouper: { geo: { h: .3, w: .17, prof: [[0, .14], [.12, .3], [.32, .85], [.55, 1], [.78, .9], [.93, .6], [1, .12]], belly: 1.1, tail: .16, fan: .5, notch: .95, dorsal: [.3, .7, .14, .5], anal: [.22, .35, .14], pect: [.68, .12, .06] },
      mat: { f: 3.2, a: .045, metal: .1, rough: .7, glint: .2, pattern: `
        float m = sin(lp.z * 70. + sin(lp.y * 40.) * 2.) * sin(lp.y * 60. + lp.z * 25.);
        fc = mix(vec3(.45,.38,.28), vec3(.2,.17,.12), smoothstep(-.2, .45, m));
        fc = mix(fc, vec3(.72,.66,.56), smoothstep(-.04, -.12, lp.y));` + EYE(.39, .04, .025) } },
    dolphin: { geo: { h: .25, w: .23, lens: .05, prof: [[0, .1], [.05, .16], [.09, .3], [.14, .58], [.32, .9], [.5, 1], [.72, .86], [.86, .55], [.93, .34], [1, .2]], flukes: true, tail: .12, fan: .24, notch: .65, dorsal: [.45, .58, .5, .75], pect: [.73, .13, .05] },
      mat: { f: 2.2, a: .05, metal: .1, rough: .38, glint: .45, bendFrom: '.15',
        swim: `transformed.y += sin(bph - position.z * 4.) * uBeatA * bend;`, pattern: `
        float sw = lp.y + sin(lp.z * 7. + 1.) * .018 - .004;
        fc = mix(vec3(.6,.62,.63), vec3(.24,.27,.31), smoothstep(-.03, .01, sw));
        fc = mix(fc, vec3(.13,.15,.18), smoothstep(.02, .05, lp.y) * (1. - step(.5, vFin)));
        fc = mix(fc, vec3(.3,.33,.37), step(.5, vFin));` + EYE(.37, .006, .012) } },
    whale: { geo: { h: .24, w: .23, lens: .1, belly: 1.15, prof: [[0, .06], [.1, .16], [.3, .62], [.55, 1], [.78, .95], [.92, .72], [1, .3]], flukes: true, tail: .12, fan: .3, notch: .62, dorsal: [.32, .37, .2, .7], pect: [.68, .3, .1] },
      mat: { f: .45, a: .045, metal: .05, rough: .55, glint: .35, bendFrom: '.1',
        swim: `transformed.y += sin(bph - position.z * 3.) * uBeatA * bend; if (aFin > 1.5) transformed.y += sin(bph * .7) * .04 * abs(position.x);`, pattern: `
        fc = mix(vec3(.42,.43,.43), vec3(.07,.08,.09), smoothstep(-.06, -.01, lp.y + sin(lp.z * 9.) * .012));
        fc *= 1. - .35 * smoothstep(.35, .5, abs(fract(lp.x * 110.) - .5)) * smoothstep(-.035, -.07, lp.y) * step(.0, lp.z);   // throat grooves
        fc = mix(fc, vec3(.78,.78,.74), step(1.5, vFin) * smoothstep(-.02, -.06, lp.y));
        fc = mix(fc, vec3(.12,.13,.14), step(.5, vFin) * (1. - step(1.5, vFin)));` + EYE(.4, -.02, .008) } },
  };
  // the eagle rays: a swept wing disc, dark with white spots on top and white underneath, a long thin tail
  const rayGeo = (() => {
    const NX = 22, NZ = 16, pos = [], fin = [], idx = [];
    // half width along the body: a narrow rounded head in front, the leading edge out to the wing tip, then back to the tail
    const wOf = z => z > .3 ? .17 * Math.sqrt(Math.max(0, 1 - ((z - .3) / .2) ** 2)) : z > -.05 ? 1 - (z + .05) / .35 * .82 : Math.max(0, (z + .5) / .45);
    for (let j = 0; j <= NZ; j++) {
      const z = .5 - j / NZ;
      for (let i = 0; i <= NX; i++) {
        const u = i / NX * 2 - 1, x = u * Math.pow(wOf(z), .85);
        const body = Math.exp(-((x / .2) ** 2)) * Math.max(0, 1 - Math.abs(z - .05) * 1.9);    // the thick body down the middle
        pos.push(x, .13 * body + .025 * (1 - u * u), z - .3 * x * x); fin.push(0);
      }
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const n0 = pos.length / 3;
    for (let k = 0; k <= 10; k++) { const z = -.48 - k * .15, w = .014 * (1 - k / 11); pos.push(-w, .01, z, w, .01, z); fin.push(1, 1); }
    for (let k = 0; k < 10; k++) { const a = n0 + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  SPECIES.ray = { mat: { f: 1.15, a: .32, metal: .1, rough: .5, glint: .15, swim: `
      float ax = abs(position.x);
      transformed.y += sin(uTime * uBeatF + iid * 2.1 - ax * 1.4) * uBeatA * pow(ax, 1.5);
      if (position.z < -.5) transformed.x += sin(uTime * 2.2 + position.z * 3. + iid) * .05 * (-.5 - position.z);`, pattern: `
      vec2 g = lp.xz * 15. + vec2(sin(lp.z * 21.) * .25, sin(lp.x * 17.) * .25); vec2 id = floor(g), fr = fract(g) - .5;
      float hh = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(hh * 13.7);
      float rad = .07 + .11 * h2;                                                     // spots of different sizes, off the grid, soft
      float spot = smoothstep(rad, rad * .55, length((fr + (vec2(hh, fract(hh * 7.)) - .5) * .55) * vec2(1., .8 + .4 * h2))) * step(.22, hh);
      vec3 back = mix(vec3(.035,.05,.07), vec3(.1,.12,.15), smoothstep(.05, .5, abs(lp.x)));
      fc = gl_FrontFacing ? mix(back, vec3(.62,.66,.7), spot * .85) : mix(vec3(.82,.83,.82), vec3(.55,.57,.58), smoothstep(.6, 1., abs(lp.x)));` } };

  const FISH = { schools: [
      { kind: 'silver', n: 520, R: 78, y: 22, w: .16, spread: 1, ph: 0, dir: 1, size: [1.05, 1.5], o: 20 },
      { kind: 'reef', n: 210, R: 118, y: 6, w: -.11, spread: 1, ph: 2, dir: 1, size: [1.5, 2.2], o: 17 } ],
    loiter: [], cruise: [], mats: {}, list: [] };
  const tmpV = V(), goal = V(), steer = V(), dv = V();
  // which way a fish points: yaw and pitch from its velocity, a little bank into turns (no flips at 180°)
  const orient = (f, dt, bankK = 0) => {
    const sp = f.v.length(); if (sp < .05) return FQ.setFromEuler(E.set(f.pitch || 0, f.yaw || 0, f.roll || 0));
    const yaw = Math.atan2(f.v.x, f.v.z); let dy = yaw - (f.yaw ?? yaw); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    f.yaw = yaw; f.pitch = THREE.MathUtils.clamp(-Math.asin(f.v.y / sp), -.7, .7);
    f.roll = (f.roll || 0) + ((-dy / Math.max(dt, .001)) * bankK - (f.roll || 0)) * (1 - Math.exp(-dt * 2));
    return FQ.setFromEuler(E.set(f.pitch, f.yaw, THREE.MathUtils.clamp(f.roll, -.6, .6)));
  };
  // the vortex cue's pull on things moved on the CPU (fish, bubbles): round the axis, a little inwards and up
  const VORT = { t0: -99, len: 6 * BAR, c: V(), s: 0, spin: 0 };
  const vortexCPU = (p, dt, k = 1) => {
    if (VORT.s <= .001) return tmpV.set(0, 0, 0);
    const rx = p.x - VORT.c.x, rz = p.z - VORT.c.z, rr = Math.hypot(rx, rz) + 2, fall = Math.exp(-rr / 42) * VORT.s * k * dt;
    return tmpV.set((-rz / rr * 26 - rx / rr * 5) * fall, 9 * fall, (rx / rr * 26 - rz / rr * 5) * fall);
  };
  {
    const mk = (kind, n, geo) => {
      const mat = FISH.mats[kind] = fishMat(kind, SPECIES[kind].mat);
      const mesh = new THREE.InstancedMesh(geo ?? fishGeo(SPECIES[kind].geo), mat, n); mesh.frustumCulled = false; scene.add(mesh); return mesh;
    };
    const vary = new THREE.Color();
    FISH.schools.forEach((s, si) => {
      s.mesh = mk(s.kind, s.n); s.c = V(); s.fish = [];
      for (let i = 0; i < s.n; i++) {
        const o = V(rnd(-1, 1), rnd(-1, 1) * .45, rnd(-1, 1)); if (o.length() > 1) o.setLength(rnd(.2, 1));
        s.fish.push({ o: o.multiplyScalar(s.o), p: V(rnd(-80, 80), s.y, rnd(-80, 80)), v: V(), sc: rnd(...s.size) });
        s.mesh.setColorAt(i, vary.setHSL(0, 0, rnd(.82, 1.08)));
      }
    });
    // loiterers: butterflyfish in small groups over the reef shoulder, lanternfish in the dark round the wreck, the cracks and the kelp
    const homes = (n, f) => Array.from({ length: n }, f);
    const reefHome = () => { const a = rnd(0, 6.3), r = rnd(36, 56); return V(Math.cos(a) * r, SEABED + Math.max(0, 62 - r) * .55 + rnd(3, 6), Math.sin(a) * r); };
    const glowHomes = [WRECK.holeOut, WRECK.toWorld(-66, 8, 20), ...POI.vents.map(v => v.clone().add(V(0, 9, 0))), POI.kelp.clone().add(V(0, 14, 0)), V(-40, SEABED + 8, -150), V(120, SEABED + 12, 130)];
    for (const [kind, n, hs, r, ry, vmax, size] of [
        ['butterfly', 96, homes(12, reefHome), 6, 2, 4.5, [1.3, 1.8]],
        ['glow', 210, glowHomes, 16, 6, 7, [1.1, 1.55]]]) {
      const g = { kind, mesh: mk(kind, n), r, ry, vmax, fish: [] };
      for (let i = 0; i < n; i++) {
        const h = hs[i % hs.length];
        g.fish.push({ home: h, p: h.clone().add(V(rnd(-r, r), rnd(-ry, ry), rnd(-r, r))), v: V(), ph: rnd(0, 6.3), w: rnd(.15, .35), sc: rnd(...size) });
        g.mesh.setColorAt(i, vary.setHSL(0, 0, rnd(.85, 1.08)));
      }
      FISH.loiter.push(g);
    }
    // cruisers: big fish and rays on wide lazy loops; the fischzug cue sends one close past the lens
    const big = mk('grouper', 6), rays = mk('ray', 3, rayGeo);
    for (let i = 0; i < 6; i++) FISH.cruise.push({ mesh: big, i, kind: 'big', c: V(rnd(-60, 60), 0, rnd(-60, 40)), R: rnd(55, 130), a: rnd(0, 6.3), w: rnd(.04, .07) * (Math.random() < .5 ? -1 : 1),
      y: SEABED + rnd(9, 32), p: V(rnd(-100, 100), 10, rnd(-100, 100)), v: V(), sc: rnd(6, 8.5), vmax: 6, bank: .25 });
    for (let i = 0; i < 3; i++) FISH.cruise.push({ mesh: rays, i, kind: 'ray', c: V(0, 0, -10), R: rnd(70, 150), a: i * 2.1, w: rnd(.035, .05) * (i % 2 ? -1 : 1),
      y: SEABED + rnd(6, 22), p: V(rnd(-100, 100), 0, rnd(-100, 100)), v: V(), sc: rnd(6, 8), vmax: 7, bank: .6 });
    FISH.big = big; FISH.rays = rays;
  }
  // a small school that swims in through the hole, along the hold, out through a hatch and round again
  {
    const H = WRECK, path = new THREE.CatmullRomCurve3([[8, 9.5, 30], [8, 9.5, 12], [12, 8.5, 2], [24, 9, -2], [35, 10, -1], [38, 17, 0], [36, 26, 3],
      [22, 27, 12], [10, 22, 26], [4, 14, 34]].map(q => H.toWorld(...q)), true, 'centripetal');
    H.school = { path, len: path.getLength(), mesh: new THREE.InstancedMesh(fishGeo(SPECIES.silver.geo), FISH.mats.silver, 46), fish: [] };
    const vary = new THREE.Color();
    for (let i = 0; i < 46; i++) { H.school.fish.push({ k: i / 46 * .55 + rnd(0, .02), o: V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(1.6), v: V(), p: V(), sc: rnd(1, 1.35), sp: rnd(.95, 1.08) });
      H.school.mesh.setColorAt(i, vary.setHSL(0, 0, rnd(.85, 1.08))); }
    H.school.mesh.frustumCulled = false; scene.add(H.school.mesh);
    const P = V(), T = V();
    H.school.update = (t, dt, calm) => {
      const sp = (calm ? 4.5 : 7 + A.bass * 3) / H.school.len;
      H.school.fish.forEach((f, i) => {
        f.k = (f.k + dt * sp * f.sp) % 1;
        path.getPointAt(f.k, P); path.getTangentAt(f.k, T);
        P.add(dv.set(f.o.x + Math.sin(t * .8 + i) * .5, f.o.y + Math.sin(t * 1.1 + i * 2) * .4, f.o.z));
        f.v.subVectors(P, f.p).divideScalar(Math.max(dt, .001)); if (f.v.lengthSq() > 900) f.v.copy(T).multiplyScalar(7);
        f.p.copy(P);
        H.school.mesh.setMatrixAt(i, FM.compose(f.p, orient(f, dt, .3), FS.setScalar(f.sc)));
      });
      H.school.mesh.instanceMatrix.needsUpdate = true;
    };
  }
  // ---- species from pictures: media/unterwasser-modelle/fisch_<art>_mj.png (Midjourney on chroma green, cut out in PhotoCraft
  //   with the magic wand from the corners, docs/welt-unterwasser.md). The body comes from the silhouette: its thickness from each
  //   point's distance to the outline (fins thin, the body round), the picture projected onto both flanks, the outline cut by
  //   alphaTest. Same instances and swimming shaders as before; until a picture has loaded (or if it is missing) the lofted body stays.
  const TXL = new THREE.TextureLoader();
  const outline = (img, GW) => {                                      // alpha mask on a coarse grid, each cell's distance to the edge (chamfer 3-4)
    const GH = Math.max(4, Math.round(GW * img.height / img.width)), c = document.createElement('canvas'); c.width = GW; c.height = GH;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, GW, GH);
    const a = g.getImageData(0, 0, GW, GH).data, d = new Float32Array(GW * GH);
    for (let i = 0; i < GW * GH; i++) d[i] = a[i * 4 + 3] > 127 ? 1e9 : 0;
    const at = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH ? 0 : d[y * GW + x];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x; if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4); }
    for (let y = GH - 1; y >= 0; y--) for (let x = GW - 1; x >= 0; x--) { const i = y * GW + x; if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4); }
    let max = 1; for (let i = 0; i < d.length; i++) { d[i] /= 3; max = Math.max(max, d[i]); }
    const th = (i, k, p) => d[i] <= 1 ? 0 : k * Math.pow((d[i] - 1) / Math.max(max - 1, 1), p);   // zero on the outline itself, so the flanks close
    return { GW, GH, d, max, th, asp: GH / GW };
  };
  const finish = (pos, uv, fin, idx) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aFin', new THREE.Float32BufferAttribute(fin, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  // a fish seen from the side, snout left in the picture: tail -0.5 … snout +0.5 along z, height y, the flanks at ±x
  const sideGeo = (img, o) => {
    const { GW, GH, d, max, th, asp } = outline(img, o.res), pos = [], uv = [], fin = [], idx = [], half = o.w * asp * .5;
    for (const sg of [1, -1]) {
      const base = pos.length / 3;
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const i = y * GW + x, u = x / (GW - 1), v = 1 - y / (GH - 1);
        pos.push(sg * th(i, half, o.pow ?? .55), (v - .5) * asp, .5 - u); uv.push(u, v); fin.push(d[i] / max < .2 ? 1 : 0);
      }
      for (let y = 0; y < GH - 1; y++) for (let x = 0; x < GW - 1; x++) {
        const i = y * GW + x; if (!(d[i] || d[i + 1] || d[i + GW] || d[i + GW + 1])) continue;
        const a = base + i, b = a + 1, c = a + GW, e = c + 1;
        if (sg > 0) idx.push(a, c, b, b, c, e); else idx.push(a, b, c, b, e, c);
      }
    }
    if (o.flukes) {                                                    // whales and dolphins: the side view shows the flukes edge-on, so they are added flat
      let sy = 0, n = 0; for (let y = 0; y < GH; y++) if (d[y * GW + GW - 3]) { sy += y; n++; }
      const vc = 1 - (n ? sy / n : GH / 2) / (GH - 1), yc = (vc - .5) * asp, F = o.fan;
      const put = p => { pos.push(...p); uv.push(.95, vc); fin.push(1); return pos.length / 3 - 1; };
      const r = put([0, yc, -.38]), nn = put([0, yc, -.47]);
      for (const sg of [1, -1]) { const l = put([sg * F * .45, yc, -.42]), t = put([sg * F, yc, -.53]), tr = put([sg * F * .5, yc, -.49]); idx.push(r, l, t, r, t, tr, r, tr, nn); }
    }
    return finish(pos, uv, fin, idx);
  };
  // a ray seen from above, head up in the picture: the wing span x -1 … 1, a single sheet with a bump for the body, the belly on its back face
  const topGeo = (img, o) => {
    const { GW, GH, d, th, asp } = outline(img, o.res), pos = [], uv = [], fin = [], idx = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = y * GW + x, u = x / (GW - 1), v = 1 - y / (GH - 1);
      pos.push((u - .5) * 2, th(i, o.h, o.pow ?? .7), (v - .5) * 2 * asp + (o.dz ?? 0)); uv.push(u, v); fin.push(0);
    }
    for (let y = 0; y < GH - 1; y++) for (let x = 0; x < GW - 1; x++) {
      const i = y * GW + x; if (!(d[i] || d[i + 1] || d[i + GW] || d[i + GW + 1])) continue;
      const a = i, b = a + 1, c = a + GW, e = c + 1; idx.push(a, b, c, b, e, c);
    }
    return finish(pos, uv, fin, idx);
  };
  const SKIN = { done: [], missing: [] };
  const loadTex = (file, ok, bad) => TXL.load('media/unterwasser-modelle/' + file, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, bad);
  // swap a species' body and material on its meshes once the picture is there; FISH.mats[kind] follows, the per-frame uniforms with it
  const skin = (kind, file, geoOf, o, meshes, extra = {}) => loadTex(file, tex => {
    const ex = { ...extra }; if (ex.bellyAsp) ex.bellyK = (tex.image.height / tex.image.width) / ex.bellyAsp;   // the belly picture keeps its own proportions
    const mat = fishMat(kind + '-bild', { ...SPECIES[kind].mat, pattern: '', emis: '', ...o.mat, ...ex, map: tex, alphaTest: .5 });
    const geo = geoOf(tex.image, o.geo);
    for (const m of meshes()) { m.geometry = geo; m.material = mat; }
    FISH.mats[kind] = mat; SKIN.done.push(kind);
  }, () => SKIN.missing.push(kind));
  const meshesOf = kind => () => [...FISH.schools.filter(s => s.kind === kind).map(s => s.mesh), ...FISH.loiter.filter(g => g.kind === kind).map(g => g.mesh),
    ...(kind === 'silver' ? [WRECK.school.mesh] : []), ...(kind === 'grouper' ? [FISH.big] : [])];
  skin('silver', 'fisch_sardine_mj.png', sideGeo, { geo: { res: 40, w: .55 }, mat: { metal: .55, rough: .35, glint: 1 } }, meshesOf('silver'));
  skin('reef', 'fisch_kaiserfisch_mj.png', sideGeo, { geo: { res: 44, w: .3 }, mat: { metal: .2, glint: .35 } }, meshesOf('reef'));
  skin('butterfly', 'fisch_falter_frei.png', sideGeo, { geo: { res: 64, w: .22 }, mat: { glint: .2 } }, meshesOf('butterfly'));
  skin('glow', 'fisch_laternenfisch_mj.png', sideGeo, { geo: { res: 48, w: .45 }, mat: { metal: .5, glint: .4, emis: `
      float bl = smoothstep(.06, .25, diffuseColor.b - max(diffuseColor.r, diffuseColor.g));   // the photophores: the blue dots in the picture
      totalEmissiveRadiance += vec3(.25,.75,1.) * bl * 4. * uGlow * (.7 + .3 * sin(uTime * 3. + vIid));` } }, meshesOf('glow'));
  skin('grouper', 'fisch_zackenbarsch_mj.png', sideGeo, { geo: { res: 128, w: .5 }, mat: { glint: .2 } }, meshesOf('grouper'));
  loadTex('fisch_manta_mj.png', belly => skin('ray', 'fisch_manta_rueckseite_mj.png', topGeo, { geo: { res: 128, h: .1 } }, () => [FISH.rays],
    { belly, bellyAsp: belly.image.height / belly.image.width }), () => SKIN.missing.push('ray-bauch'));
  FISH.skin = SKIN;
  FISH.centre = (s, t) => { const a = s.ph; return s.c.set(Math.cos(a) * s.R, s.y + Math.sin(a * 2) * 9 + Math.sin(t * .2) * 4, Math.sin(a) * s.R * .8 - 12); };
  FISH.pass = () => {                                                  // the fischzug cue: a ray or a big fish glides close past the camera
    FISH.passN = (FISH.passN || 0) + 1;
    const pool = FISH.cruise.filter(f => (FISH.passN % 2 ? f.kind === 'ray' : f.kind === 'big'));
    const f = pool[Math.floor(Math.random() * pool.length)];
    const fwd = camera.getWorldDirection(V()), right = V().crossVectors(fwd, V(0, 1, 0)).normalize(), side = Math.random() < .5 ? -1 : 1;
    const D = f.kind === 'ray' ? 15 : 13, P0 = camera.position.clone().addScaledVector(fwd, D * 1.15).addScaledVector(right, -side * 55).add(V(0, rnd(-3, -1), 0));
    const P1 = camera.position.clone().addScaledVector(fwd, D * .8).addScaledVector(right, side * 60).add(V(0, rnd(0, 2), 0));
    for (const P of [P0, P1]) P.y = Math.max(P.y, SEABED + 3);
    f.pass = { p0: P0, p1: P1, t0: clock.elapsedTime, dur: f.kind === 'ray' ? 7.5 : 6.5 };
  };
  // the manta cue (2026-10-18, instead of the whale in the bassless part T65–80): the three
  // rays in a loose V, high over the stage against the light from above, slow, sixteen bars from behind left to front right
  FISH.mantas = () => {
    const rays = FISH.cruise.filter(f => f.kind === 'ray'), dur = 16 * BAR;
    const P0 = V(-105, SEABED + 54, -70), P1 = V(105, SEABED + 52, 80);   // y 32/30: clear of the flown subs (top y 22.5)
    const dir = V().subVectors(P1, P0).normalize(), side = V().crossVectors(dir, V(0, 1, 0)).normalize();
    rays.forEach((f, i) => {
      const o = i === 0 ? V() : V().addScaledVector(side, (i === 1 ? -1 : 1) * 11).addScaledVector(dir, -12).add(V(0, 1.5, 0));
      f.pass = { p0: P0.clone().add(o), p1: P1.clone().add(o), t0: clock.elapsedTime + i * .4, dur };
      if (!f.scKeep) { f.scKeep = f.sc; f.sc *= 1.7; }   // giant mantas for the flyover, back to size after it
    });
  };
  FISH.update = (t, dt, calm) => {
    const turning = t - UW.turn.t0 < 2.6, tk = turning ? 1 - (t - UW.turn.t0) / 2.6 : 0;
    for (const s of FISH.schools) {
      s.ph += s.w * s.dir * dt * (calm ? .55 : 1 + A.bass * .6 + (turning ? 1.5 * tk : 0));
      s.spread += ((turning ? .3 : calm ? 1.25 : 1) - s.spread) * (1 - Math.exp(-dt * (turning ? 6 : 1.2)));   // the turn draws the school tight
      FISH.centre(s, t);
      const vmax = calm ? 11 : turning ? 40 : 20 + A.bass * 8;
      s.fish.forEach((f, i) => {
        goal.copy(s.c).addScaledVector(f.o, s.spread).add(dv.set(Math.sin(t * .7 + i) * 3, Math.sin(t * .9 + i * 2) * 2, Math.cos(t * .6 + i) * 3));
        steer.subVectors(goal, f.p).multiplyScalar(turning ? 3.2 : 1.4).sub(f.v);
        f.v.addScaledVector(steer, dt * (turning ? 4 : 1.8));
        f.v.add(wavePushCPU(f.p, dt * 3)).add(vortexCPU(f.p, dt, 3));
        if (f.v.length() > vmax) f.v.setLength(vmax);
        f.p.addScaledVector(f.v, dt);
        if (f.p.y < SEABED + 3) f.p.y = SEABED + 3;
        s.mesh.setMatrixAt(i, FM.compose(f.p, orient(f, dt), FS.setScalar(f.sc)));
      });
      s.mesh.instanceMatrix.needsUpdate = true;
      FISH.mats[s.kind].userData.u.uBeatF.value = (s.kind === 'silver' ? 15 : 11) * (turning ? 1.8 : calm ? .7 : 1 + A.bass * .3);
    }
    for (const g of FISH.loiter) {
      g.fish.forEach((f, i) => {
        goal.copy(f.home).add(dv.set(Math.sin(t * f.w + f.ph) * g.r, Math.sin(t * f.w * .7 + f.ph * 2) * g.ry, Math.cos(t * f.w * .8 + f.ph) * g.r));
        steer.subVectors(goal, f.p).multiplyScalar(.6).sub(f.v);
        f.v.addScaledVector(steer, dt * 1.2).add(wavePushCPU(f.p, dt * 3)).add(vortexCPU(f.p, dt, 3));
        if (f.v.length() > g.vmax * (turning ? 3 : 1)) f.v.setLength(g.vmax * (turning ? 3 : 1));
        f.p.addScaledVector(f.v, dt); if (f.p.y < SEABED + 2) f.p.y = SEABED + 2;
        g.mesh.setMatrixAt(i, FM.compose(f.p, orient(f, dt), FS.setScalar(f.sc)));
      });
      g.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const f of FISH.cruise) {
      if (f.pass) {
        const k = (t - f.pass.t0) / f.pass.dur;
        if (k >= 1) { f.pass = null; if (f.scKeep) { f.sc = f.scKeep; f.scKeep = 0; } }
        else { f.v.subVectors(f.pass.p1, f.pass.p0).divideScalar(f.pass.dur); f.p.lerpVectors(f.pass.p0, f.pass.p1, k); }
      }
      if (!f.pass) {
        f.a += f.w * dt * (calm ? .6 : 1);
        goal.set(f.c.x + Math.cos(f.a) * f.R, f.y + Math.sin(f.a * 2) * 4, f.c.z + Math.sin(f.a) * f.R * .8);
        { const r = Math.hypot(goal.x, goal.z); if (r < 70) { const k = 70 / Math.max(r, 1); goal.x *= k; goal.z *= k; } }   // round the reef, not through the stage
        { const r = Math.hypot(f.p.x, f.p.z); if (r < 62 && f.p.y > SEABED + 4) f.v.x += f.p.x / Math.max(r, 1) * dt * 6, f.v.z += f.p.z / Math.max(r, 1) * dt * 6; }
        steer.subVectors(goal, f.p).multiplyScalar(.5).sub(f.v);
        f.v.addScaledVector(steer, dt * .6).add(wavePushCPU(f.p, dt));
        if (f.v.length() > f.vmax) f.v.multiplyScalar(1 - Math.min(1, dt * 1.5) * (1 - f.vmax / f.v.length()));
        f.p.addScaledVector(f.v, dt); if (f.p.y < SEABED + 4) f.p.y = SEABED + 4;
      }
      f.mesh.setMatrixAt(f.i, FM.compose(f.p, orient(f, dt, f.bank), FS.setScalar(f.sc)));
      f.mesh.instanceMatrix.needsUpdate = true;
    }
  };

  // ---- seahorses on the reef shoulder, upright, tails curled, bobbing a little
  const SEAH = { list: [] };
  {
    const tube = (pts, radAt, segs, rs = 10, colAt = () => 1) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0))), fr = curve.computeFrenetFrames(segs, false);
      const pos = [], col = [], idx = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, c = curve.getPointAt(u), r = radAt(u), cc = colAt(u);
        for (let k = 0; k <= rs; k++) {
          const a = k / rs * 6.2832, n = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
          pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); col.push(cc, cc, cc);
        }
      }
      for (let i = 0; i < segs; i++) for (let k = 0; k < rs; k++) { const a = i * (rs + 1) + k, b = a + 1, c = a + rs + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx); g.computeVertexNormals(); return g.toNonIndexed();
    };
    const ridge = u => 1 + .13 * Math.pow(Math.abs(Math.sin(u * 95)), 6);
    const sm = (a, b, k) => a + (b - a) * k * k * (3 - 2 * k);
    const body = tube([[.1, -.95], [.2, -1.03], [.31, -.96], [.29, -.84], [.17, -.82], [.08, -.72], [.02, -.5], [0, -.25], [.06, 0], [.13, .22], [.12, .42], [.05, .58], [.07, .72], [.13, .83]],
      u => ridge(u) * (u < .45 ? sm(.012, .06, u / .45) : u < .7 ? sm(.06, .165, (u - .45) / .25) : u < .86 ? sm(.165, .07, (u - .7) / .16) : sm(.07, .1, (u - .86) / .14)),
      90, 10, u => .62 + .38 * Math.pow(Math.abs(Math.cos(u * 95)), 2));
    const snout = tube([[.15, .8], [.3, .77], [.44, .73], [.53, .715]], u => u < .8 ? sm(.075, .03, u / .8) : sm(.03, .042, (u - .8) / .2), 12, 8);
    const crown = new THREE.ConeGeometry(.045, .12, 6).toNonIndexed(); crown.translate(.1, .9, 0);
    crown.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(crown.attributes.position.count * 3).fill(.8), 3));
    const eyes = [1, -1].map(sg => { const e = new THREE.SphereGeometry(.03, 8, 6).toNonIndexed(); e.translate(.19, .82, sg * .085);
      e.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(e.attributes.position.count * 3).fill(.04), 3)); e.deleteAttribute('uv'); return e; });
    crown.deleteAttribute('uv');
    const parts = [body, snout, crown, ...eyes], merged = new THREE.BufferGeometry();
    for (const a of ['position', 'normal', 'color']) {
      const arr = new Float32Array(parts.reduce((n, g) => n + g.attributes[a].array.length, 0)); let o = 0;
      for (const g of parts) { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; }
      merged.setAttribute(a, new THREE.BufferAttribute(arr, 3));
    }
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .62, metalness: .05, emissive: 0x100804 });
    const cols = [0xd99a3a, 0xc8b048, 0x8a5a36, 0xd8c9a0, 0xb85a2a, 0x9a8a5a, 0xd07a40];
    SEAH.mesh = new THREE.InstancedMesh(merged, mat, cols.length); SEAH.mesh.frustumCulled = false; scene.add(SEAH.mesh);
    cols.forEach((c, i) => {
      const a = i / cols.length * 6.283 + rnd(-.3, .3), r = rnd(37, 50);
      SEAH.list.push({ p: V(Math.cos(a) * r, SEABED + Math.max(0, 62 - r) * .55 + 3.6, Math.sin(a) * r), yaw: rnd(0, 6.3), ph: rnd(0, 6.3), sc: rnd(2.6, 3.4) });
      SEAH.mesh.setColorAt(i, new THREE.Color(c));
    });
    SEAH.update = t => {
      SEAH.list.forEach((h, i) => {
        FS.copy(h.p); FS.y += Math.sin(t * .9 + h.ph) * .25;
        FQ.setFromEuler(E.set(Math.sin(t * .7 + h.ph) * .06, h.yaw + Math.sin(t * .23 + h.ph) * .4, Math.sin(t * .8 + h.ph * 2) * .08));
        SEAH.mesh.setMatrixAt(i, FM.compose(FS, FQ, tmpV.setScalar(h.sc)));
      });
      SEAH.mesh.instanceMatrix.needsUpdate = true;
    };
  }

  // ---- jellyfish: a translucent pulsing bell (moon jelly: four rings inside, radial canals, a bright margin) and trailing tentacles
  // more colour in the jellyfish and lights coming out of them, a small show: each jelly has its species' colour
  // (moon jelly blue-violet, red Atolla, magenta, amber sea nettle, cyan comb, green glow), a light cone hangs under every bell, and
  // JEL.showGo(bars) gathers them into a ring over the stage: they pulse on the beat in a chase round the ring, the colours turn on
  // every bar, the cones sweep, on the one of each bar all flash
  const JEL = { n: 16, list: [], glow: .5, flash: 0, show: { on: false, t0: 0, until: 0, k: 0 } };
  JEL.PAL = [[.45, .62, 1], [1, .14, .1], [1, .25, .75], [1, .62, .18], [.2, .95, 1], [.4, 1, .45], [.7, .4, 1], [1, .3, .3]];
  {
    const pts = [[.001, 1], [.3, .97], [.55, .88], [.75, .72], [.9, .5], [.98, .27], [1, .1], [.97, 0], [.9, -.03]].map(([r, y]) => new THREE.Vector2(r, y));
    const bell = new THREE.LatheGeometry(pts, 40);
    // the pulse: free per jelly, or (in the show) locked on the beat, a chase round the ring once every four beats
    const PULSE = `float rate = .5 + fract(IID * .37) * .35, jph = IID * 2.3; float pc = pow(.5 + .5 * sin(uTime * rate * 6.2832 + jph), 4.);
      float bt = fract(uBeatPos - IID * .25); pc = mix(pc, pow(max(1. - bt, 0.), 3.), uShow);`;
    JEL.uJC = { value: Array.from({ length: JEL.n }, (_, j) => new THREE.Color(...JEL.PAL[j % JEL.PAL.length])) };
    JEL.uShow = { value: 0 }; JEL.uBeam = { value: .25 };
    JEL.bellMat = new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU, uJelGlow: { value: .5 }, uJC: JEL.uJC, uShow: JEL.uShow }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `uniform float uTime, uBeatPos, uShow; varying vec3 vN, vW, vL; varying float vPulse, vI;
        void main(){
          float IID = float(gl_InstanceID); ${PULSE}
          vec3 p = position; float rim = smoothstep(.95, .1, p.y);
          p.xz *= 1. - .2 * pc * rim; p.y *= 1. + .1 * pc;
          vL = position; vPulse = pc; vI = IID;
          vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vW = w.xyz;
          vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `uniform float uTime, uJelGlow, uFogD, uShow; uniform vec3 uCam, uJC[${JEL.n}]; varying vec3 vN, vW, vL; varying float vPulse, vI;
        void main(){
          vec3 V = normalize(uCam - vW), N = normalize(vN);
          float fr = pow(max(1. - abs(dot(N, V)), 0.), 2.2);   // max: |dot| a hair over 1 at the rim gave NaN (a black box in the bloom)
          float ang = atan(vL.z, vL.x), rr = length(vL.xz);
          float g = 0.;
          for (int k = 0; k < 4; k++) { float a = float(k) * 1.5708 + .785; vec2 q = vL.xz - vec2(cos(a), sin(a)) * .27; float d = length(q * vec2(1.3, 1.)); g = max(g, (smoothstep(.17, .09, d) - .6 * smoothstep(.08, .02, d)) * smoothstep(.45, .7, vL.y)); }   // four soft horseshoes
          float canals = smoothstep(.96, 1., cos(ang * 8.)) * smoothstep(.15, .7, rr) * .6;
          float margin = smoothstep(.22, .0, vL.y);
          vec3 hue = uJC[int(vI + .5)], inner = mix(vec3(1.), hue.gbr, .5);                    // the species' colour, the gonads in its complement
          vec3 c = hue * (fr * .9 + .06 + canals * .35 + margin * .55) + inner * g * .3;
          c *= (.3 + uJelGlow * 1.1) * (1. + vPulse * (.45 + uShow * 1.4));
          float d = distance(vW, uCam);
          gl_FragColor = vec4(c * exp(-uFogD * uFogD * d * d * 1.2), 1.);
        }`
    });
    JEL.bells = new THREE.InstancedMesh(bell, JEL.bellMat, JEL.n); JEL.bells.frustumCulled = false; JEL.bells.renderOrder = 3; scene.add(JEL.bells);
    // tentacles and oral arms as line strips: one geometry for all, the bells' positions as a uniform array
    const T = 22, ARMS = 4, S = 18, pos = [], at = [];
    for (let j = 0; j < JEL.n; j++) {
      for (let i = 0; i < T + ARMS; i++) {
        const kind = i < T ? 0 : 1, a = kind ? (i - T) * 1.5708 + .4 : i / T * 6.2832;
        for (let k = 0; k < S; k++) for (const kk of [k, k + 1]) { pos.push(0, 0, 0); at.push(j, a, kk / S, kind); }
      }
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('aT', new THREE.Float32BufferAttribute(at, 4));
    JEL.uJ = { value: Array.from({ length: JEL.n }, () => new THREE.Vector4()) };
    JEL.tentMat = new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU, uJ: JEL.uJ, uJelGlow: JEL.bellMat.uniforms.uJelGlow, uJC: JEL.uJC, uShow: JEL.uShow }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uTime, uFogD, uBeatPos, uShow; uniform vec3 uCam; uniform vec4 uJ[${JEL.n}]; attribute vec4 aT; varying float vA; varying float vK, vKind, vI;
        void main(){
          int j = int(aT.x + .5); vec4 J = uJ[j]; float IID = aT.x; ${PULSE}
          float a = aT.y, k = aT.z, kind = aT.w;
          float r0 = kind < .5 ? .93 * (1. - .2 * pc) : .12;
          float len = kind < .5 ? 1.1 + fract(a * 3.7) * .9 : 1.5;
          float lag = sin(uTime * rate * 6.2832 + jph - k * 3.2);
          vec3 p = vec3(cos(a) * r0, kind < .5 ? .0 : .3, sin(a) * r0);
          p.xz += vec2(cos(a), sin(a)) * k * (kind < .5 ? .3 * (1. + .35 * lag) : .1);
          p.y -= k * len * (1. - .08 * lag);
          p.x += sin(uTime * .7 + k * 5. + a * 3. + IID) * k * k * .55;
          p.z += cos(uTime * .6 + k * 4. + a * 2. + IID) * k * k * .55;
          if (kind > .5) p.xz += vec2(cos(a + k * 7.), sin(a + k * 7.)) * .16 * k;
          vec3 w = J.xyz + p * J.w;
          vec4 mv = viewMatrix * vec4(w, 1.); float d = -mv.z;
          vA = (1. - k) * (kind < .5 ? .5 : .8) * exp(-uFogD * uFogD * d * d * 1.2) * step(.01, J.w);
          vK = k; vKind = kind; vI = IID;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform float uJelGlow; uniform vec3 uJC[${JEL.n}]; varying float vA, vK, vKind, vI;
        void main(){ vec3 hue = uJC[int(vI + .5)]; hue = mix(hue, vec3(1.,.85,.92), vKind * .4);
          float a = vA * (.3 + uJelGlow * 1.1); gl_FragColor = vec4(hue * a, a); }`
    });
    JEL.tent = new THREE.LineSegments(tg, JEL.tentMat); JEL.tent.frustumCulled = false; JEL.tent.renderOrder = 3; scene.add(JEL.tent);
    // the light cones: one open cone per bell, 9 bell-sizes long, in the jelly's colour, brighter on its pulse
    const coneG = new THREE.CylinderGeometry(.25, 3.2, 9, 20, 1, true); coneG.translate(0, -4.5 - .1, 0);
    JEL.beamMat = new THREE.ShaderMaterial({
      uniforms: { ...U, ...WU, uJC: JEL.uJC, uShow: JEL.uShow, uBeam: JEL.uBeam }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: `uniform float uTime, uBeatPos, uShow; varying vec2 vUv; varying vec3 vN, vV; varying float vI, vPulse, vD;
        void main(){ float IID = float(gl_InstanceID); ${PULSE}
          vUv = uv; vI = IID; vPulse = pc;
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
          vD = distance(w.xyz, cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uBeam, uFogD, uTime; uniform vec3 uJC[${JEL.n}]; varying vec2 vUv; varying vec3 vN, vV; varying float vI, vPulse, vD;
        void main(){
          float face = pow(max(abs(dot(normalize(vN), normalize(vV))), 0.), 1.4);
          float along = pow(max(vUv.y, 0.), 1.8) * smoothstep(1., .97, vUv.y);
          float a = face * along * uBeam * (.25 + vPulse * .9) * exp(-uFogD * uFogD * vD * vD * .8);
          gl_FragColor = vec4(uJC[int(vI + .5)] * a, a); }`
    });
    JEL.beams = new THREE.InstancedMesh(coneG, JEL.beamMat, JEL.n); JEL.beams.frustumCulled = false; JEL.beams.renderOrder = 4; scene.add(JEL.beams);
    const BQ = new THREE.Quaternion(), BE = new THREE.Euler(), goal = V(), PALC = JEL.PAL.map(c => new THREE.Color(...c));
    JEL.showGo = bars => { JEL.show.on = true; JEL.show.t0 = clock.elapsedTime; JEL.show.until = clock.elapsedTime + bars * BAR; };
    for (let j = 0; j < JEL.n; j++) {
      const a = rnd(0, 6.3), r = rnd(38, 190);
      JEL.list.push({ p: V(Math.cos(a) * r, rnd(4, 70), Math.sin(a) * r - 20), d: V(rnd(-1, 1), 0, rnd(-1, 1)).setLength(rnd(.3, .9)), sc: rnd(1.8, 4.6), top: rnd(55, 95) });
    }
    JEL.update = (t, dt, phase, dawn) => {
      JEL.flash *= Math.exp(-dt * .5);
      const want = .4 + (1 - dawn) * .25 + (phase === 'break' ? .75 : phase === 'outro' ? .3 : 0) + A.high * .3;
      JEL.glow += (want - JEL.glow) * (1 - Math.exp(-dt * 1.2));
      JEL.bellMat.uniforms.uJelGlow.value = JEL.glow + JEL.flash;
      const S = JEL.show; if (S.on && t > S.until) S.on = false;
      S.k += ((S.on ? 1 : 0) - S.k) * (1 - Math.exp(-dt * (S.on ? .6 : .4)));
      JEL.uShow.value = S.k; JEL.uBeam.value = .22 + S.k * 1.8 + JEL.flash * .4;
      const bar = Math.floor(WU.uBeatPos.value / 4), one = 1 - (WU.uBeatPos.value / 4 - bar);
      if (S.on) JEL.bellMat.uniforms.uJelGlow.value += Math.pow(one, 6) * 1.2;                // the one of each bar: all flash
      JEL.list.forEach((f, j) => {
        // the colours: the species' own, in the show they turn one step round the palette every bar
        const c = JEL.uJC.value[j], want = PALC[(j + (S.on ? bar : 0)) % PALC.length];
        c.lerp(want, 1 - Math.exp(-dt * (S.on ? 4 : 1)));
        if (S.k > .01) {                                                                  // the ring over the stage
          const a = j / JEL.n * 6.2832 + (t - S.t0) * .06, R = 34 + Math.sin(t * .3 + j) * 3;
          goal.set(Math.cos(a) * R, 28 + (j % 2) * 9 + Math.sin(t * .5 + j * .7) * 2, Math.sin(a) * R - 6);
          f.p.lerp(goal, 1 - Math.exp(-dt * .35 * S.k));
        }
        const rate = .5 + ((j * .37) % 1) * .35, pc = Math.pow(.5 + .5 * Math.sin(t * rate * 6.2832 + j * 2.3), 4);
        f.p.y += ((f.p.y > f.top ? .1 : 1) * pc * 2.4 - .45) * dt * f.sc * .5 * (1 - S.k);
        if (f.p.y < SEABED + 10) f.p.y = SEABED + 10;
        f.p.addScaledVector(f.d, dt).add(wavePushCPU(f.p, dt * .5)).add(vortexCPU(f.p, dt, .6));
        if (Math.hypot(f.p.x, f.p.z + 20) > 220) f.d.set(-f.p.x, 0, -f.p.z).setLength(f.d.length());
        JEL.bells.setMatrixAt(j, FM.compose(f.p, FQ.identity(), tmpV.set(f.sc, f.sc * .6, f.sc)));   // a flat saucer, not a dome
        JEL.uJ.value[j].set(f.p.x, f.p.y, f.p.z, f.sc);
        // the cone: straight down, in the show it sweeps (a slow circle, each jelly a little behind the one before)
        BE.set(Math.sin(t * .7 + j * .4) * .5 * S.k, 0, Math.cos(t * .7 + j * .4) * .5 * S.k); BQ.setFromEuler(BE);
        JEL.beams.setMatrixAt(j, FM.compose(f.p, BQ, tmpV.set(f.sc, f.sc, f.sc)));
      });
      JEL.bells.instanceMatrix.needsUpdate = true; JEL.beams.instanceMatrix.needsUpdate = true;
    };
  }

  Object.assign(L, {
    BUB, CORALS, FISH, fishGeo, fishMat, FM, FS, JEL, orient, pressure, SEAH, sideGeo, skin, SPECIES, SUNV, tmpV, VORT, WAVE, wavePushCPU
  });                                                     // for the files after this one
}
