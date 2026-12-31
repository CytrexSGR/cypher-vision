// Cypher Vision · 09-skirmish (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ Island skirmishes: beam-in defender vs. alien drones
{
  const rnd = (a, b) => a + Math.random() * (b - a);
  const metalD = new THREE.MeshStandardMaterial({ color: 0x8a96b0, emissive: 0x0a1a2a, metalness: .7, roughness: .3 });
  const alienM = new THREE.MeshStandardMaterial({ color: 0x220a0a, emissive: 0x330400, metalness: .6, roughness: .4, flatShading: true });
  const boltGeo = new THREE.CylinderGeometry(.09, .09, 3, 6); boltGeo.rotateX(Math.PI / 2);
  function makeDefender() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, .6, 8), metalD); base.position.y = .3; g.add(base);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.5), metalD); body.position.y = 1.25; g.add(body);
    const head = new THREE.Group(); head.position.y = 2.2; head.rotation.order = 'YXZ'; g.add(head);   // yaw, then pitch
    head.add(new THREE.Mesh(new THREE.SphereGeometry(.75, 16, 12), metalD));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), glowMat(0x33ddff)); eye.position.set(0, .15, .62); head.add(eye);
    for (const ox of [-.32, .32]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1.8, 8), metalD); b.rotation.x = Math.PI / 2; b.position.set(ox, -.1, 1.1); head.add(b);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), glowMat(0x66ddff)); tip.position.set(ox, -.1, 2); head.add(tip); }
    const hp = new THREE.Mesh(new THREE.TorusGeometry(1.7, .1, 6, 48), glowMat(0x33ff88)); hp.rotation.x = Math.PI / 2; hp.position.y = .1; g.add(hp);
    for (const y of [.8, 1.7]) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.56, .1, 1.56), glowMat(0x33ddff)); st.position.y = y; g.add(st); }
    const lamp = new THREE.PointLight(0x66ccff, 30, 18, 1.5); lamp.position.y = 4; g.add(lamp);
    g.scale.setScalar(1.6);
    return { g, head, eye, hp };
  }
  function makeDrone() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(.9, 0), alienM); g.add(core);
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(core.geometry), new THREE.LineBasicMaterial({ color: 0xff3322 })));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 8), glowMat(0xff2200)); eye.position.z = .7; g.add(eye);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.15, .9, 6), alienM); sp.position.set(x * 1.1, y * 1.1, -.2); sp.rotation.z = Math.atan2(-x, y); g.add(sp); }
    g.scale.setScalar(1.4);
    return g;
  }
  const beamMat = () => new THREE.MeshBasicMaterial({ color: 0xaaeeff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  function startEvent(isl) {
    const g = isl.g, s = g.userData.s, padY = g.userData.padY;
    const ev = { isl, g, s, t: 0, phase: 'beam', drones: [], bolts: [], fx: [], def: null, hp: 24, cam: Math.random() < .5 };
    ev.beam = add(g, new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 70, 24, 1, true), beamMat())); ev.beam.position.y = padY + 35;
    ev.def = makeDefender(); ev.def.g.position.y = padY; ev.def.g.scale.setScalar(.001); g.add(ev.def.g);
    SPACE.events.push(ev); g.userData.busy = true;
    return ev;
  }
  function bolt(ev, from, dir, color, enemy) {
    const b = add(ev.g, new THREE.Mesh(boltGeo, glowMat(color)));
    b.position.copy(from); b.lookAt(from.clone().add(dir));
    ev.bolts.push({ b, v: dir.clone().normalize().multiplyScalar(enemy ? 48 : 75), life: 1, enemy });
  }
  const wp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  // break-up: a flash ball and spinning chunks flying apart (island-local)
  const chunkGeo = new THREE.TetrahedronGeometry(.45, 0);
  function shatter(ev, pos, color, size) {
    const fl = add(ev.g, new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), glowMat(color, .9))); fl.position.copy(pos);
    ev.fx.push({ m: fl, flash: true, life: .5, size });
    for (let i = 0; i < 10 * size; i++) {
      const c = add(ev.g, new THREE.Mesh(chunkGeo, i % 3 ? alienM : glowMat(color))); c.position.copy(pos); c.scale.setScalar(size * rnd(.6, 1.3));
      ev.fx.push({ m: c, v: new THREE.Vector3().randomDirection().multiplyScalar(rnd(6, 14) * Math.sqrt(size)), spin: new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)), life: rnd(1, 1.8) });
    }
  }
  let lastBeat = -1;
  updaters.push((t, dt) => {
    // idle pads blink
    for (const o of SAT_GROUPS) o.g.userData.blinks?.forEach((b, k) => b.material.color.setHSL(0, 1, ((A.beatCount + k) % 6 === 0) ? .6 : .12));
    // start a skirmish every 24 beats on a free island (max two at once)
    if (A.beatCount !== lastBeat) {
      lastBeat = A.beatCount;
      if (A.beatCount % 24 === 12 && SPACE.events.length < 2 && A.section !== 'break') {
        const free = SAT_GROUPS.filter(o => !o.g.userData.busy);
        if (free.length) startEvent(free[Math.floor(Math.random() * free.length)]);
      }
    }
    for (const ev of SPACE.events) {
      ev.t += dt;
      const D = ev.def, padY = ev.g.userData.padY, s = ev.s;
      for (const f of ev.fx) {
        f.life -= dt;
        if (f.flash) { const k = 1 - f.life / .5; f.m.scale.setScalar(f.size * (1 + k * 5)); f.m.material.opacity = Math.max(0, f.life * 1.8); }
        else { f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.spin.x * dt; f.m.rotation.y += f.spin.y * dt; f.m.scale.multiplyScalar(Math.exp(-dt * .8)); }
      }
      for (const f of ev.fx) if (f.life <= 0) ev.g.remove(f.m);
      ev.fx = ev.fx.filter(f => f.life > 0);
      for (const dr of ev.drones) if (dr.flash) { dr.flash *= Math.exp(-dt * 10); dr.d.children[2].material.color.setHSL(0, 1, .5 + dr.flash * .5); }
      if (ev.hitFlash) { ev.hitFlash *= Math.exp(-dt * 8); D.eye.material.color.setHSL(0, 1, .5); }
      if (ev.phase === 'beam') {                                       // beam strikes, defender materialises
        const k = Math.min(1, ev.t / 1.4);
        ev.beam.material.opacity = Math.sin(k * Math.PI) * .9; ev.beam.scale.set(1 + (1 - k), 1, 1 + (1 - k));
        D.g.scale.setScalar(Math.max(.001, (k - .4) / .6) * 1.6);
        if (k >= 1) {
          ev.phase = 'fight'; ev.t = 0;
          for (let i = 0; i < 4 + Math.floor(Math.random() * 3); i++) {
            const d = makeDrone(); ev.g.add(d);
            const a = rnd(0, 6.28);
            d.position.set(Math.cos(a) * 40, rnd(8, 18), Math.sin(a) * 40);
            ev.drones.push({ d, a, r: rnd(15, 21) + s * .5, h: rnd(5, 11), hp: 4, cool: rnd(.5, 2), dive: 0 });
          }
        }
      } else if (ev.phase === 'fight') {
        // drones: fly in, circle, dive and shoot
        for (const dr of ev.drones) {
          dr.a += dt * (.9 + A.mid);
          const goal = new THREE.Vector3(Math.cos(dr.a) * dr.r, padY + dr.h + Math.sin(t * 2 + dr.a) * 1.2, Math.sin(dr.a) * dr.r);
          if (dr.dive > 0) { dr.dive -= dt; goal.multiplyScalar(.6); goal.y = padY + dr.h * .8; }   // swoop in, but not too close
          dr.d.position.lerp(goal, 1 - Math.exp(-dt * 2.5));
          // never closer than 9 to the turret
          tmp2.copy(dr.d.position).sub(wp.set(0, padY + 2.5, 0));
          if (tmp2.length() < 9) dr.d.position.copy(wp).addScaledVector(tmp2.normalize(), 9);
          dr.d.lookAt(0, padY + 2, 0); dr.d.rotateZ(t * 3);
          dr.cool -= dt;
          if (dr.cool <= 0 && ev.t > 1.5) {
            dr.cool = rnd(1.1, 2.4); if (Math.random() < .3) dr.dive = 1.4;
            bolt(ev, dr.d.position.clone(), tmp2.set(rnd(-2.5, 2.5), padY + 2.2 + rnd(-1.5, 1.5), rnd(-2.5, 2.5)).sub(dr.d.position), 0x66ff33, true);
          }
        }
        // defender: aim at the nearest drone and fire
        let tgt = null, bd = 1e9;
        for (const dr of ev.drones) { const d = dr.d.position.distanceTo(D.g.position); if (d < bd) { bd = d; tgt = dr; } }
        if (tgt) {
          tmp2.copy(tgt.d.position).sub(D.g.position).sub(D.head.position);
          const yaw = Math.atan2(tmp2.x, tmp2.z), pitch = -Math.atan2(tmp2.y, Math.hypot(tmp2.x, tmp2.z));
          D.head.rotation.y += Math.atan2(Math.sin(yaw - D.head.rotation.y), Math.cos(yaw - D.head.rotation.y)) * Math.min(1, dt * 6);
          D.head.rotation.x = pitch;
          ev.dcool = (ev.dcool ?? .5) - dt;
          const yawErr = Math.abs(Math.atan2(Math.sin(yaw - D.head.rotation.y), Math.cos(yaw - D.head.rotation.y)));
          if (ev.dcool <= 0 && ev.t > 1 && yawErr < .25) {
            ev.dcool = A.beat > .8 ? .2 : .42;
            // muzzle in island-local space, lead the target by its current velocity
            const from = D.head.localToWorld(new THREE.Vector3(0, -.1, 2.2 / 1)); ev.g.worldToLocal(from);
            const vel = tgt.prev ? tgt.d.position.clone().sub(tgt.prev).divideScalar(Math.max(dt, 1e-3)) : new THREE.Vector3();
            const tof = from.distanceTo(tgt.d.position) / 75;
            const aimAt = tgt.d.position.clone().addScaledVector(vel, tof).add(new THREE.Vector3(rnd(-2.2, 2.2), rnd(-1.6, 1.6), rnd(-2.2, 2.2)));   // spread
            bolt(ev, from, aimAt.sub(from), 0x33ddff, false); ev.shots = (ev.shots || 0) + 1;
          }
        }
        for (const dr of ev.drones) dr.prev = dr.d.position.clone();
        D.eye.material.color.setHSL(.52 * (1 - (ev.hitFlash || 0)), 1, .45 + A.beat * .3);
        // bolts
        for (const b of ev.bolts) {
          b.b.position.addScaledVector(b.v, dt); b.life -= dt;
          if (b.enemy) {
            if (b.life > 0 && b.b.position.distanceTo(tmp2.set(0, padY + 2.2, 0)) < 2.4) { b.life = 0; ev.hp -= 1; ev.hitFlash = 1; }
          } else for (const dr of ev.drones) if (b.life > 0 && dr.hp > 0 && b.b.position.distanceTo(dr.d.position) < 2.3) {
            b.life = 0; dr.hp -= 1; dr.flash = 1; ev.hits = (ev.hits || 0) + 1;
            if (dr.hp <= 0) { shatter(ev, dr.d.position.clone(), 0xff4422, 1); if (SPACE.boom) SPACE.boom(dr.d.getWorldPosition(wp), 80, 12); ev.g.remove(dr.d); }
          }
        }
        for (const b of ev.bolts) if (b.life <= 0) ev.g.remove(b.b);
        ev.bolts = ev.bolts.filter(b => b.life > 0);
        ev.drones = ev.drones.filter(dr => dr.hp > 0);
        D.hp.material.color.setHSL(Math.max(0, ev.hp / 24) * .33, 1, .5);
        if (!ev.drones.length) { ev.phase = 'win'; ev.t = 0; }
        else if (ev.hp <= 0) { ev.phase = 'lose'; ev.t = 0; shatter(ev, D.g.position.clone().add(new THREE.Vector3(0, 2.5, 0)), 0x88ccff, 2.2); if (SPACE.boom) SPACE.boom(D.g.getWorldPosition(wp), 200, 18); D.g.visible = false; }
        else if (ev.t > 18) { ev.phase = 'win'; ev.t = 0; }
      } else if (ev.phase === 'win') {                                  // defender beams out
        const k = Math.min(1, ev.t / 1.4);
        ev.beam.material.opacity = Math.sin(k * Math.PI) * .9;
        D.g.scale.setScalar(Math.max(.001, 1 - k) * 1.6); D.g.position.y = padY + k * 4;
        for (const dr of ev.drones) dr.d.position.multiplyScalar(1 + dt * 2);
        if (k >= 1) ev.done = true;
      } else if (ev.phase === 'lose') {                                 // drones leave
        for (const dr of ev.drones) { dr.d.position.multiplyScalar(1 + dt * 1.5); dr.d.position.y += dt * 6; }
        if (ev.t > 3.5) ev.done = true;
      }
    }
    for (const ev of SPACE.events) if (ev.done) {
      ev.g.remove(ev.beam, ev.def.g); ev.drones.forEach(dr => ev.g.remove(dr.d)); ev.bolts.forEach(b => ev.g.remove(b.b)); ev.fx.forEach(f => ev.g.remove(f.m));
      ev.g.userData.busy = false;
      if (camMode === 'event' && SPACE.camEvent === ev) camMode = 'auto';
    }
    SPACE.events = SPACE.events.filter(ev => !ev.done);
    // no camera cuts to the fights: they only run in the background
  });
  window.__skirmish = { SPACE, start: () => { const free = SAT_GROUPS.filter(o => !o.g.userData.busy); return startEvent(free[0]); } };
}
