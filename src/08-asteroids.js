// Cypher Vision · 08-asteroids (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ Asteroids: a self-playing vector game in the sky
const GAME = (() => {
  const W = 1024, H = 576;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ship = { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0, cool: 0, dead: 0, flame: 0 };
  let rocks = [], shots = [], debris = [], score = 0, wave = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function rock(x, y, size) {
    const n = 10, pts = [];
    for (let i = 0; i < n; i++) pts.push(rnd(.7, 1.15));
    const sp = (3.4 - size) * rnd(18, 34), dir = rnd(0, Math.PI * 2);
    return { x, y, size, r: [0, 12, 24, 44][size], vx: Math.cos(dir) * sp, vy: Math.sin(dir) * sp, rot: 0, vr: rnd(-1, 1), pts };
  }
  function newWave() {
    wave++;
    for (let i = 0; i < 3 + Math.min(wave, 5); i++) {
      let x, y; do { x = rnd(0, W); y = rnd(0, H); } while (Math.hypot(x - ship.x, y - ship.y) < 180);
      rocks.push(rock(x, y, 3));
    }
  }
  const wrap = o => { o.x = (o.x + W) % W; o.y = (o.y + H) % H; };
  function boom(x, y, n, sp) {
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(.3, 1) * sp; debris.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.5, 1.1) }); }
  }
  function fire() {
    if (ship.dead > 0 || ship.cool > 0) return;
    shots.push({ x: ship.x + Math.cos(ship.a) * 14, y: ship.y + Math.sin(ship.a) * 14, vx: Math.cos(ship.a) * 420 + ship.vx, vy: Math.sin(ship.a) * 420 + ship.vy, life: 1.1 });
    ship.cool = .12;
  }
  newWave();

  function update(dt) {
    // autopilot: turn towards where the nearest rock will be, shoot when lined up
    if (ship.dead > 0) { ship.dead -= dt; if (ship.dead <= 0) { Object.assign(ship, { x: W / 2, y: H / 2, vx: 0, vy: 0 }); } }
    else {
      let best = null, bd = 1e9;
      for (const r of rocks) { const d = Math.hypot(r.x - ship.x, r.y - ship.y); if (d < bd) { bd = d; best = r; } }
      if (best) {
        const t = bd / 420, tx = best.x + best.vx * t, ty = best.y + best.vy * t;
        const want = Math.atan2(ty - ship.y, tx - ship.x);
        let da = Math.atan2(Math.sin(want - ship.a), Math.cos(want - ship.a));
        ship.a += Math.sign(da) * Math.min(Math.abs(da), 4.2 * dt);
        if (Math.abs(da) < .12) fire();
        // too close: thrust away, otherwise drift back to the middle
        const away = bd < best.r + 60;
        const ax = away ? -Math.cos(want) : (W / 2 - ship.x) * .004, ay = away ? -Math.sin(want) : (H / 2 - ship.y) * .004;
        ship.flame = away ? 1 : 0;
        ship.vx += ax * 160 * dt; ship.vy += ay * 160 * dt;
      }
      ship.vx *= Math.exp(-dt * .8); ship.vy *= Math.exp(-dt * .8);
      ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship);
      ship.cool -= dt;
    }
    for (const r of rocks) { r.x += r.vx * dt * (1 + A.bass * .8); r.y += r.vy * dt * (1 + A.bass * .8); r.rot += r.vr * dt; wrap(r); }
    for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; wrap(s); }
    for (const d of debris) { d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
    // hits
    for (const s of shots) for (const r of rocks) {
      if (s.life > 0 && !r.hit && Math.hypot(s.x - r.x, s.y - r.y) < r.r) {
        s.life = 0; r.hit = true; score += [0, 100, 50, 20][r.size];
        boom(r.x, r.y, 10 + r.size * 6, 90);
        if (r.size > 1) for (let k = 0; k < 2; k++) rocks.push(rock(r.x, r.y, r.size - 1));
      }
    }
    if (ship.dead <= 0) for (const r of rocks) if (!r.hit && Math.hypot(ship.x - r.x, ship.y - r.y) < r.r + 8) {
      ship.dead = 2; boom(ship.x, ship.y, 30, 140); r.hit = true;
      if (r.size > 1) for (let k = 0; k < 2; k++) rocks.push(rock(r.x, r.y, r.size - 1));
    }
    rocks = rocks.filter(r => !r.hit); shots = shots.filter(s => s.life > 0); debris = debris.filter(d => d.life > 0);
    if (!rocks.length) newWave();
  }
  function poly(pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); }
  function draw() {
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H);         // slight phosphor trail
    g.lineWidth = 4; g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = `hsl(${190 + A.high * 40}, 100%, ${70 + A.beat * 25}%)`;
    g.shadowColor = g.strokeStyle; g.shadowBlur = 14;
    for (const r of rocks) poly(r.pts.map((k, i) => { const a = r.rot + i / r.pts.length * 6.283; return [r.x + Math.cos(a) * r.r * k, r.y + Math.sin(a) * r.r * k]; }));
    if (ship.dead <= 0) {
      const p = (d, o) => [ship.x + Math.cos(ship.a + o) * d, ship.y + Math.sin(ship.a + o) * d];
      poly([p(16, 0), p(12, 2.5), p(6, Math.PI), p(12, -2.5)]);
      if (ship.flame && Math.random() < .7) poly([p(8, 2.8), p(18 + Math.random() * 6, Math.PI), p(8, -2.8)]);
    }
    for (const s of shots) g.fillRect(s.x - 3, s.y - 3, 6, 6);
    for (const d of debris) { g.globalAlpha = Math.max(0, d.life); g.fillRect(d.x - 1.5, d.y - 1.5, 3, 3); }
    g.globalAlpha = 1; g.shadowBlur = 0;
    g.font = '28px monospace'; g.fillText(String(score).padStart(6, '0'), 24, 40);
    tex.needsUpdate = true;
  }
  return { tex, step(dt) { update(dt); draw(); } };
})();
// the 2D game only feeds screen mode 9; the real game happens in space
updaters.push((t, dt) => { if (boothGame === 8) GAME.step(dt); });
screenUniforms.uGame.value = GAME.tex;

// ================================================================ Asteroids in space: ships hunt real rocks around the island
{
  const world = add(scene, new THREE.Group());
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2a303c, roughness: .9, flatShading: true });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x66ddff, transparent: true, opacity: .9 });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const SIZES = [0, 3, 6.5, 12];
  let rocks = [];
  function makeRock(pos, size, vel) {
    const geo = new THREE.IcosahedronGeometry(SIZES[size], size > 1 ? 1 : 0);
    const p = geo.attributes.position;
    // displacement from the vertex position itself, so shared corners move together and the rock stays closed
    const sd = rnd(0, 100), R0 = SIZES[size];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / R0, y = p.getY(i) / R0, z = p.getZ(i) / R0;
      const k = 1 + .22 * Math.sin(x * 3.1 + sd) * Math.cos(y * 2.7 - sd) + .12 * Math.sin(z * 4.3 + sd * 2);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    const m = add(world, new THREE.Mesh(geo, rockMat));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 1), edgeMat));
    m.position.copy(pos);
    rocks.push({ m, size, r: SIZES[size] * 1.05, vel, spin: new THREE.Vector3(rnd(-.5, .5), rnd(-.5, .5), rnd(-.5, .5)) });
  }
  function spawnBig() {
    const a = rnd(0, Math.PI * 2), R = Math.random() < .5 ? rnd(46, 90) : rnd(110, 260);
    const pos = new THREE.Vector3(Math.cos(a) * R, R < 95 ? rnd(-28, 22) : rnd(-30, 110), Math.sin(a) * R);
    const tang = new THREE.Vector3(-Math.sin(a), rnd(-.1, .1), Math.cos(a)).multiplyScalar(rnd(4, 10) * (Math.random() < .5 ? 1 : -1));
    makeRock(pos, 3, tang);
  }
  for (let i = 0; i < 20; i++) spawnBig();

  // classic arrow ship, solid dark hull with glowing outline
  function makeShip(color) {
    const v = [0, 0, 5,  -3, 0, -3,  0, 0, -1.6,  3, 0, -3,  0, 1.3, -2.2];
    const idx = [0, 1, 2, 0, 2, 3, 0, 4, 1, 0, 3, 4, 1, 4, 2, 2, 4, 3];
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const g = add(world, new THREE.Group());
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x15181f, metalness: .8, roughness: .3, flatShading: true })));
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color })); g.add(outline);
    // navigation lights on the wing tips: red port, green starboard
    const nav = [[3, 0xff2a1a], [-3, 0x33ff66]].map(([x, c]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), glowMat(c)); l.position.set(x, .1, -3); g.add(l); return l; });
    const flame = add(g, new THREE.Mesh(new THREE.ConeGeometry(.7, 3.5, 8), glowMat(0xffaa33, .9)));
    flame.rotation.x = -Math.PI / 2; flame.position.z = -3.4;
    const a = rnd(0, 6.28);
    g.position.set(Math.cos(a) * 140, 40, Math.sin(a) * 140);
    return { g, flame, color, outline, nav, navOn: 0, vel: new THREE.Vector3(), cool: 0, target: null };
  }
  const ships = [makeShip(0xffffff), makeShip(0x66ff99)];

  // lasers and debris
  const shots = [];
  const laserGeo = new THREE.CylinderGeometry(.18, .18, 7, 6); laserGeo.rotateX(Math.PI / 2);
  const DEB = 1500, dpos = new Float32Array(DEB * 3).fill(9999), dvel = new Float32Array(DEB * 3), dlife = new Float32Array(DEB);
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const debris = add(world, new THREE.Points(dgeo, new THREE.PointsMaterial({ map: DOT, color: 0xffcc88, size: 2.2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  let dNext = 0;
  const boomLight = add(world, new THREE.PointLight(0xffaa66, 0, 120, 1.5));
  function explode(pos, n, speed) {
    for (let i = 0; i < n; i++) {
      const k = dNext++ % DEB, d = new THREE.Vector3().randomDirection().multiplyScalar(rnd(.3, 1) * speed);
      dpos.set([pos.x, pos.y, pos.z], k * 3); dvel.set([d.x, d.y, d.z], k * 3); dlife[k] = rnd(.6, 1.4);
    }
    boomLight.position.copy(pos); boomLight.intensity = 600;
  }

  const tmpV = new THREE.Vector3(), fwd = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  updaters.push((t, dt) => {
    // rocks drift and tumble, kept outside the island
    for (const r of rocks) {
      r.m.position.addScaledVector(r.vel, dt * (1 + A.bass * .6));
      r.m.rotation.x += r.spin.x * dt; r.m.rotation.y += r.spin.y * dt; r.m.rotation.z += r.spin.z * dt;
      r.m.scale.setScalar(1 + A.beat * .03);                          // breathes on the kick
      const d = Math.hypot(r.m.position.x, r.m.position.z);
      // keep them circling the island: bend the velocity towards the tangent
      const sp = Math.hypot(r.vel.x, r.vel.z), dirSign = Math.sign(r.m.position.x * r.vel.z - r.m.position.z * r.vel.x) || 1;
      const tx = -r.m.position.z / d * dirSign, tz = r.m.position.x / d * dirSign;
      r.vel.x += (tx * sp - r.vel.x) * dt * .3; r.vel.z += (tz * sp - r.vel.z) * dt * .3;
      if (d < 44) r.vel.addScaledVector(tmpV.set(r.m.position.x, 0, r.m.position.z).normalize(), 10 * dt);
      if (d > 330) r.vel.addScaledVector(tmpV.set(r.m.position.x, 0, r.m.position.z).normalize(), -6 * dt);
    }
    // edges pulse on the beat, the hue walks a little further every bar
    edgeMat.color.setHSL((.52 + Math.floor(A.beatCount / 4) % 8 * .012 + A.high * .05) % 1, 1, .42 + A.beat * .35);
    edgeMat.opacity = .55 + A.beat * .45;
    // ships: pick the nearest rock, fly to a stand-off point, turn and shoot
    for (const s of ships) {
      if (!s.target || !rocks.includes(s.target)) {
        let bd = 1e9; s.target = null;
        for (const r of rocks) { const d = r.m.position.distanceTo(s.g.position); if (d < bd && !ships.some(o => o !== s && o.target === r)) { bd = d; s.target = r; } }
      }
      fwd.set(0, 0, 1).applyQuaternion(s.g.quaternion);
      if (s.target) {
        const tp = s.target.m.position, dist = tp.distanceTo(s.g.position);
        const lead = tmpV.copy(tp).addScaledVector(s.target.vel, dist / 260);
        m4.lookAt(lead, s.g.position, s.g.up); q.setFromRotationMatrix(m4);
        s.g.quaternion.rotateTowards(q, dt * 2.2);
        const want = dist > 70 ? 38 : dist < 35 ? -15 : 6;
        s.vel.lerp(fwd.clone().multiplyScalar(want), 1 - Math.exp(-dt * 1.5));
        const aim = fwd.angleTo(tmpV.copy(lead).sub(s.g.position));
        s.cool -= dt;
        if (aim < .08 && dist < 200 && s.cool <= 0 && (!A.bpm || A.eighthTick)) {
          const L = add(world, new THREE.Mesh(laserGeo, glowMat(s.color === 0xffffff ? 0xff3322 : 0x33ff88)));
          L.position.copy(s.g.position).addScaledVector(fwd, 5); L.quaternion.copy(s.g.quaternion);
          shots.push({ L, v: fwd.clone().multiplyScalar(260), life: 1.3 });
          s.cool = A.beat > .8 ? .08 : .28;
        }
      }
      // steer clear of the neighbour islands and the main island
      for (const o of [...SAT_GROUPS, { g: island, r: 48 }]) {
        const d = s.g.position.distanceTo(o.g.position);
        if (d < o.r + 20) s.vel.addScaledVector(tmpV.subVectors(s.g.position, o.g.position).normalize(), (o.r + 20 - d) * 6 * dt);
      }
      s.g.position.addScaledVector(s.vel, dt);
      s.flame.scale.set(1, (.6 + Math.random() * .4 + Math.max(0, s.vel.length() / 38)) * (1 + A.beat * .6), 1);
      if (A.eighthTick) s.navOn = 1 - s.navOn;                            // blink in eighths, port and starboard take turns
      s.nav[0].visible = s.navOn === 1; s.nav[1].visible = s.navOn === 0;
      s.outline.material.color.setHSL(s.color === 0xffffff ? 0 : .38, s.color === 0xffffff ? 0 : 1, .55 + A.beat * .4);
    }
    // lasers vs rocks
    for (const sh of shots) {
      sh.L.position.addScaledVector(sh.v, dt); sh.life -= dt;
      for (const r of rocks) if (!r.hit && sh.life > 0 && sh.L.position.distanceTo(r.m.position) < r.r) {
        sh.life = 0; r.hit = true;
        explode(r.m.position, 40 + r.size * 40, 18 + r.size * 6);
        if (r.size > 1) for (let k = 0; k < 2; k++) makeRock(r.m.position.clone(), r.size - 1, r.vel.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(rnd(6, 14))));
      }
    }
    for (const sh of shots) if (sh.life <= 0) world.remove(sh.L);
    for (let i = shots.length - 1; i >= 0; i--) if (shots[i].life <= 0) shots.splice(i, 1);
    for (const r of rocks) if (r.hit) { world.remove(r.m); r.m.geometry.dispose(); }
    rocks = rocks.filter(r => !r.hit);
    while (rocks.filter(r => r.size === 3).length < 11) spawnBig();
    // debris
    for (let k = 0; k < DEB; k++) {
      if (dlife[k] <= 0) continue;
      dlife[k] -= dt;
      dpos[k * 3] += dvel[k * 3] * dt; dpos[k * 3 + 1] += dvel[k * 3 + 1] * dt; dpos[k * 3 + 2] += dvel[k * 3 + 2] * dt;
      if (dlife[k] <= 0) dpos[k * 3 + 1] = 9999;
    }
    dgeo.attributes.position.needsUpdate = true;
    boomLight.intensity *= Math.exp(-dt * 6);
  });
  window.__game3d = { ships, get rocks() { return rocks; } };
  SPACE.boom = explode;
}
