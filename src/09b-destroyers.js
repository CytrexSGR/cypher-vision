// Cypher Vision · 09b-destroyers (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ Star destroyers under attack
// Two wedge-shaped capital ships drift on wide arcs around the island. While DESTROYERS.attack is on, small fighters
// swarm them: red bolts at the hull, green bolts back from the turrets, flashes on the hull, now and then a fighter
// bursts and comes back later. DESTROYERS.on fades the ships in and out (the director sets both).
const DESTROYERS = { on: 0, attack: 0, fade: 0, ships: [] };
{
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x8c93a0, emissive: 0x1c2636, metalness: .55, roughness: .45, flatShading: true, transparent: true, side: THREE.DoubleSide });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x3a3f4a, metalness: .6, roughness: .5, flatShading: true, transparent: true });
  // the wedge: a long flat dagger, ridge along the top, flat belly; nose at +z
  function wedge(L, W, H) {
    const v = [ 0, 0, L / 2,   -W / 2, 0, -L / 2,   W / 2, 0, -L / 2,   0, H, -L / 2 + L * .18,   0, -H * .25, -L / 2 + L * .1 ];
    const idx = [ 0, 3, 1,  0, 2, 3,  1, 3, 2,  0, 1, 4,  0, 4, 2,  1, 2, 4 ];   // top left, top right, stern, belly
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function makeShip() {
    const L = 150, W = 86, H = 16;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(wedge(L, W, H), hullMat));
    // stepped superstructure towards the stern, bridge tower with two shield domes
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(34 - i * 7, 4, 22 - i * 3), i % 2 ? darkMat : hullMat);
      s.position.set(0, H * .55 + i * 3.6, -L / 2 + 34 - i * 4); g.add(s);
    }
    const neck = new THREE.Mesh(new THREE.BoxGeometry(5, 9, 6), darkMat); neck.position.set(0, H * .55 + 18, -L / 2 + 20); g.add(neck);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(26, 4, 7), hullMat); bridge.position.set(0, H * .55 + 23, -L / 2 + 20); g.add(bridge);
    for (const x of [-9, 9]) { const d = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10), hullMat); d.position.set(x, H * .55 + 27, -L / 2 + 20); g.add(d); }
    // windows: a scatter of tiny lights on the hull
    const wp = [];
    for (let i = 0; i < 700; i++) { const z = rnd(-L / 2 + 8, L / 2 - 25), half = W / 2 * (L / 2 - z) / L; const x = rnd(-half, half) * .9;
      wp.push(x, H * (1 - Math.abs(x) / (W / 2)) * .55 * Math.max(0, (L / 2 - z) / L) + .4, z); }
    const win = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)),
      new THREE.PointsMaterial({ color: 0xcfe6ff, size: .7, transparent: true, opacity: .8, depthWrite: false }));
    g.add(win);
    // engines: three blue glows at the stern
    const eng = [];
    for (const [x, r] of [[-14, 4.5], [0, 6], [14, 4.5]]) {
      const e = new THREE.Mesh(new THREE.CircleGeometry(r, 24), glowMat(0x66b8ff, .95)); e.position.set(x, 5, -L / 2 - .3); e.rotation.y = Math.PI; g.add(e); eng.push(e);
    }
    // turret points along the edges (the ship fires back from here)
    const guns = [];
    for (let i = 0; i < 10; i++) { const z = rnd(-L / 2 + 15, L / 2 - 30), side = i % 2 ? 1 : -1; guns.push(new THREE.Vector3(side * W / 2 * (L / 2 - z) / L * .8, 2.5, z)); }
    scene.add(g);
    return { g, win, eng, guns, L, W };
  }
  // fighters: a small cross of wings around a body
  const fMat = new THREE.MeshStandardMaterial({ color: 0xd8d8d0, metalness: .3, roughness: .6, flatShading: true });
  function makeFighter() {
    const f = new THREE.Group();
    f.add(new THREE.Mesh(new THREE.BoxGeometry(.5, .5, 3.2), fMat));
    for (const a of [.45, -.45, Math.PI - .45, Math.PI + .45]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.6, .08, 1), fMat); w.position.set(Math.cos(a) * 1.3, Math.sin(a) * 1.3 * .55, -.6); w.rotation.z = a; f.add(w); }
    const eng = new THREE.Mesh(new THREE.SphereGeometry(.25, 8, 6), glowMat(0xff8855)); eng.position.z = -1.7; f.add(eng);
    f.scale.setScalar(1.6); scene.add(f);
    return f;
  }
  // pools: bolts and flashes
  const boltGeo = new THREE.CylinderGeometry(.18, .18, 6, 6); boltGeo.rotateX(Math.PI / 2);
  const boltMat = { r: glowMat(0xff3322), g: glowMat(0x33ff66) };
  const bolts = [], flashes = [];
  for (let i = 0; i < 90; i++) { const b = new THREE.Mesh(boltGeo, boltMat.r); b.visible = false; scene.add(b); bolts.push({ m: b, v: new THREE.Vector3(), life: 0 }); }
  const flashGeo = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(flashGeo, glowMat(0xffaa44, .9)); m.material = m.material.clone(); m.visible = false; scene.add(m); flashes.push({ m, life: 0, size: 1 }); }
  const fire = (from, dir, kind, speed) => { const b = bolts.find(x => x.life <= 0); if (!b) return;
    b.m.material = boltMat[kind]; b.m.position.copy(from); b.v.copy(dir).normalize().multiplyScalar(speed); b.m.lookAt(from.clone().add(b.v)); b.life = 1.6; b.m.visible = true; };
  const boom = (pos, size, color = 0xffaa44) => { const f = flashes.find(x => x.life <= 0); if (!f) return;
    f.m.position.copy(pos); f.size = size; f.life = 1; f.m.material.color.setHex(color); f.m.visible = true; };

  // two ships on slow arcs (radius, height, start angle, speed, direction)
  // in the show (pass): ship 1 left of the wall, ship 2 right of it and higher, both coming closer bar by bar
  const PATHS = [{ R: 380, h: 95, a: .4, w: .012, dir: 1, pass: { sx: -.6, sy: .26, far: 1400, near: 330 } },
                 { R: 470, h: 140, a: 2.9, w: .009, dir: -1, pass: { sx: .56, sy: .34, far: 1700, near: 430 } }];
  for (const p of PATHS) {
    const s = makeShip(); s.path = p; s.fighters = [];
    for (let i = 0; i < 7; i++) s.fighters.push({ m: makeFighter(), ph: rnd(0, 6.28), r: rnd(60, 110), h: rnd(-25, 35), sp: rnd(.35, .6) * (i % 2 ? 1 : -1), cool: rnd(0, 1), dead: 0 });
    DESTROYERS.ships.push(s);
  }
  // the end of ship 1 (show only): hull fires from bar 155, at bar 157 it bursts, a shock ring runs out, the wreck tumbles away
  const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64), glowMat(0xffd9a0, .9)); ring.material = ring.material.clone();
  ring.material.side = THREE.DoubleSide; ring.visible = false; scene.add(ring);
  const KILL = { at: 157, warn: 155 };
  const hullPoint = (s, out) => s.g.localToWorld(out.set(rnd(-.4, .4) * s.W, rnd(0, 20), rnd(-.45, .45) * s.L));
  const tmp = new THREE.Vector3(), tgt = new THREE.Vector3();
  updaters.push((t, dt) => {
    DESTROYERS.fade += ((DESTROYERS.on ? 1 : 0) - DESTROYERS.fade) * (1 - Math.exp(-dt * .8));
    const vis = DESTROYERS.fade > .01, op = Math.min(1, DESTROYERS.fade * 1.2);
    hullMat.opacity = darkMat.opacity = op; hullMat.depthWrite = darkMat.depthWrite = op > .98;
    for (const s of DESTROYERS.ships) {
      s.g.visible = vis;
      const p = s.path;
      if (typeof REGIE !== 'undefined' && REGIE.timer && p.pass) {
        // in the show: each ship comes in out of the deep beside the wall, along a ray from the stage, so it holds its
        // place in the frame and grows; the approach speeds up in the attacks. Timed to the bar, the same in every take.
        const bar = A.el.currentTime * REGIE.bpm / 240 + 1, P = p.pass;
        const ov = (b, lo, hi) => Math.max(0, Math.min(b, hi) - lo);
        const W = b => b + 2 * ov(b, 89, 110) + 2 * ov(b, 145, 157);
        const u = Math.min(1, Math.max(0, (W(bar) - W(49)) / (W(157) - W(49))));
        const d = P.far * Math.pow(P.near / P.far, u);
        s.g.position.set(P.sx * d, 10 + P.sy * d + Math.sin(bar * .4 + P.sy * 9) * d * .006, 25 - d);
        tmp.set(-P.sx * .5 + Math.sign(P.sx) * .6, -P.sy * .3, 1).add(s.g.position); s.g.lookAt(tmp); s.g.rotateZ(-.05 * Math.sign(P.sx));
      } else {
        p.a += p.w * p.dir * dt;
        s.g.position.set(Math.sin(p.a) * p.R, p.h + Math.sin(t * .05 + p.R) * 6, Math.cos(p.a) * p.R - 120);
        // nose along the direction of travel, a slight bank
        tmp.set(Math.cos(p.a) * p.dir, 0, -Math.sin(p.a) * p.dir).add(s.g.position); s.g.lookAt(tmp); s.g.rotateZ(.08 * p.dir);
      }
      s.win.material.opacity = .8 * op;
      for (const e of s.eng) e.material.opacity = (.7 + A.bass * .3) * op;
      if (s === DESTROYERS.ships[0] && typeof REGIE !== 'undefined' && REGIE.timer) {
        const bar = A.el.currentTime * REGIE.bpm / 240 + 1;
        if (bar < KILL.warn) { s.blown = false; s.blowT = 0; }
        else if (!s.blown && bar < KILL.at) {                                    // the hull starts to burn
          if (Math.random() < (bar - KILL.warn) / 2 * dt * 14) boom(hullPoint(s, tmp), rnd(8, 18) * s.L / 150, Math.random() < .5 ? 0xffaa44 : 0xff6633);
        } else if (!s.blown && bar < KILL.at + 1.5) {                            // it bursts
          s.blown = true; s.blowT = 0;
          for (let i = 0; i < 14; i++) boom(hullPoint(s, tmp), rnd(40, 110) * s.L / 150, i % 3 ? 0xffcc66 : 0xffffff);
          ring.position.copy(s.g.position); ring.lookAt(camera.position); ring.userData.t = 0; ring.visible = true;
          if (typeof flash === 'function') flash(.85);
        }
        if (s.blown) {
          s.blowT += dt;
          if (s.blowT < 1.6 && Math.random() < dt * 10) boom(hullPoint(s, tmp), rnd(20, 60) * s.L / 150, 0xff8844);
          s.g.position.y -= s.blowT * s.blowT * 12; s.g.rotateZ(s.blowT * .5); s.g.rotateX(s.blowT * .18);
          s.g.visible = vis && s.blowT < .45;                                    // the fireball hides the moment it goes
        }
      }
      if (ring.visible) { const r = ring.userData.t += dt; ring.scale.setScalar(20 + r * 260); ring.material.opacity = Math.max(0, .9 - r * .6); ring.lookAt(camera.position); if (r > 1.5) ring.visible = false; }
      for (const f of s.fighters) {
        f.m.visible = vis && DESTROYERS.attack > 0 && f.dead <= 0 && !s.blown;
        if (f.dead > 0) { f.dead -= dt; continue; }
        if (!f.m.visible) continue;
        f.ph += f.sp * dt;
        const k = Math.sin(f.ph * 2.3) * .5 + .5;
        tmp.set(Math.sin(f.ph) * f.r, f.h + Math.sin(f.ph * 1.7) * 14, Math.cos(f.ph) * f.r * .7 + (k - .5) * 60);
        s.g.localToWorld(tgt.copy(tmp));
        const prev = f.m.position.clone(); f.m.position.copy(tgt);
        if (prev.distanceToSquared(tgt) > 1e-4) f.m.lookAt(tgt.clone().add(tgt.clone().sub(prev)));
        // fighters fire on the eighths, the ship answers
        f.cool -= dt;
        if (f.cool <= 0 && (A.eighthTick || Math.random() < dt * .8)) {
          f.cool = rnd(.25, .7) / Math.max(.3, DESTROYERS.attack);
          s.g.localToWorld(tmp.set(rnd(-25, 25), 4, rnd(-50, 40)));
          fire(f.m.position, tmp.clone().sub(f.m.position), 'r', 140);
          if (Math.random() < .35) boom(tmp, rnd(1.2, 2.6));                     // a hit on the hull
          if (Math.random() < .3) { const gp = s.guns[(Math.random() * s.guns.length) | 0]; s.g.localToWorld(tmp.copy(gp)); fire(tmp, f.m.position.clone().sub(tmp).add(new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8))), 'g', 110); }
          if (Math.random() < .02 * DESTROYERS.attack) { boom(f.m.position, 5, 0xffdd88); f.dead = rnd(3, 7); }   // a fighter bursts
        }
      }
    }
    for (const b of bolts) { if (b.life <= 0) continue; b.life -= dt; b.m.position.addScaledVector(b.v, dt); if (b.life <= 0 || !vis) { b.m.visible = false; b.life = 0; } }
    for (const f of flashes) { if (f.life <= 0) continue; f.life -= dt * 2.2; const s = f.size * (1.4 - f.life * .6);
      f.m.scale.setScalar(Math.max(.01, s)); f.m.material.opacity = Math.max(0, f.life) * .9; if (f.life <= 0) f.m.visible = false; }
  });
}
