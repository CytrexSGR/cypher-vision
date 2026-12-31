// Cypher Vision · 08c-armada (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ Armada: formation sways on the beat, ship fires in eighths, screen mode 10
const ARMADA = (() => {
  const W = 1024, H = 576, FX = 192, FW = 640;            // playfield in the middle, HUD left and right
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // 11x8 pixel sprites, two colours each
  const SPR = {
    bee:  ['...1.1...', '..11111..', '.1122211.', '112222211', '1.22222.1', '..1.2.1..', '.1.....1.'],
    fly:  ['..1...1..', '...111...', '.1122211.', '112212211', '11.222.11', '1..1.1..1', '...1.1...'],
    boss: ['...111...', '..12221..', '.1222221.', '112212211', '1.11111.1', '1.1...1.1', '..1...1..'],
    ship: ['....1....', '....1....', '...121...', '.1.121.1.', '1111211111'.slice(0, 9), '11.111.11', '1...1...1'],
  };
  const COL = { bee: ['#2f7dff', '#ffd23a'], fly: ['#ff3322', '#ffffff'], boss: ['#33ff88', '#2f7dff'], ship: ['#ffffff', '#ff3322'] };
  function sprite(kind, x, y, s, flap, hurt) {
    const rows = SPR[kind], [c1, c2] = hurt ? ['#2f7dff', '#ff3322'] : COL[kind];
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c]; if (ch === '.') continue;
      g.fillStyle = ch === '1' ? c1 : c2;
      const dx = (c - 4) * s * (flap && (c === 0 || c === 8) ? .7 : 1);
      g.fillRect(x + dx - s / 2, y + (r - 3) * s - s / 2, s, s);
    }
  }
  const stars = Array.from({ length: 90 }, () => ({ x: rnd(FX, FX + FW), y: rnd(0, H), v: rnd(30, 120), c: ['#ffffff', '#ffd23a', '#2f7dff', '#ff3322'][Math.floor(rnd(0, 4))] }));
  let enemies = [], shots = [], bombs = [], booms = [], ship, score = 0, best = 0, stage = 1, lastBeat = -1, dead = 0;
  const api = { tex, onDeath: null };

  function newWave() {
    enemies = [];
    const rows = [['boss', 4], ['fly', 8], ['fly', 8], ['bee', 10], ['bee', 10]];
    rows.forEach(([kind, n], r) => {
      for (let i = 0; i < n; i++) enemies.push({ kind, slotX: (i - (n - 1) / 2) * 50, slotY: 70 + r * 40, x: 0, y: -40 - r * 30, state: 'enter', t: rnd(0, 1.2) + r * .25, hp: kind === 'boss' ? 2 : 1, cool: rnd(.5, 2) });
    });
  }
  function reset() { score = 0; stage = 1; ship = { x: FX + FW / 2, alive: true }; shots = []; bombs = []; booms = []; dead = 0; newWave(); lastBeat = A.beatCount; }
  function boom(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(40, 220); booms.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .8), col }); } }
  function slotPos(e) {
    const sway = Math.sin(A.beatCount * Math.PI / 4 + (A.phase || 0) * Math.PI / 4) * 30;      // a full sway every 8 beats
    const breathe = 1 + A.beat * .07;
    return [FX + FW / 2 + e.slotX * breathe + sway, e.slotY * (1 + A.beat * .02)];
  }

  function step(dt) {
    for (const s of stars) { s.y += s.v * dt; if (s.y > H) { s.y = 0; s.x = rnd(FX, FX + FW); } }
    for (const b of booms) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
    booms = booms.filter(b => b.life > 0);
    if (!ship.alive) { dead -= dt; return; }
    // beat events: divers leave the formation every second bar
    if (A.beatCount !== lastBeat) {
      lastBeat = A.beatCount;
      if (A.beatCount % 8 === 0) {
        const idle = enemies.filter(e => e.state === 'slot');
        for (let k = 0; k < Math.min(idle.length, 1 + Math.floor(stage / 2)); k++) {
          const e = idle[Math.floor(Math.random() * idle.length)];
          if (e && e.state === 'slot') { e.state = 'dive'; e.t = 0; e.dir = e.x < FX + FW / 2 ? 1 : -1; e.x0 = e.x; e.y0 = e.y; e.tx = ship.x; }
        }
      }
    }
    for (const e of enemies) {
      const [sx, sy] = slotPos(e);
      if (e.state === 'enter') {
        e.t -= dt; if (e.t > 0) continue;
        e.x += (sx - e.x) * Math.min(1, dt * 3); e.y += (sy - e.y) * Math.min(1, dt * 3);
        if (Math.hypot(sx - e.x, sy - e.y) < 3) e.state = 'slot';
        if (e.x === 0) e.x = sx + rnd(-200, 200);
      } else if (e.state === 'slot') { e.x = sx; e.y = sy; }
      else if (e.state === 'dive') {
        e.t += dt;
        // loop out to the side, then swoop down towards where the ship was
        const k = e.t / 2.6;
        e.x = e.x0 + e.dir * Math.sin(Math.min(k, .35) / .35 * Math.PI) * 80 + (e.tx - e.x0) * Math.max(0, (k - .2) / .8);
        e.y = e.y0 - Math.sin(Math.min(k, .2) / .2 * Math.PI) * 40 + Math.max(0, k - .15) * (H + 80);
        e.cool -= dt;
        if (e.cool <= 0 && e.y < H - 150 && e.y > 100) { e.cool = rnd(.6, 1.4); bombs.push({ x: e.x, y: e.y + 10, vx: (ship.x - e.x) * .25, vy: 260 }); }
        if (e.y > H + 30) { e.state = 'enter'; e.t = 0; e.x = sx; e.y = -30; }
      }
    }
    // ship: line up under a target, dodge bombs and divers
    const danger = [...bombs.map(b => ({ x: b.x, y: b.y })), ...enemies.filter(e => e.state === 'dive').map(e => ({ x: e.x, y: e.y }))]
      .filter(d => d.y > H - 220 && Math.abs(d.x - ship.x) < 60);
    let want;
    if (danger.length) { const d = danger.sort((a, b) => b.y - a.y)[0]; want = ship.x + (ship.x >= d.x ? 120 : -120); }
    else {
      const tgt = enemies.filter(e => e.state !== 'enter').sort((a, b) => Math.abs(a.x - ship.x) - Math.abs(b.x - ship.x))[0];
      want = tgt ? tgt.x : FX + FW / 2;
    }
    want = Math.max(FX + 24, Math.min(FX + FW - 24, want));
    ship.x += Math.sign(want - ship.x) * Math.min(Math.abs(want - ship.x), 330 * dt);
    if (A.eighthTick && shots.length < 2) shots.push({ x: ship.x, y: H - 60 });
    for (const s of shots) s.y -= 720 * dt;
    for (const b of bombs) { b.x += b.vx * dt; b.y += b.vy * dt; }
    shots = shots.filter(s => s.y > -10); bombs = bombs.filter(b => b.y < H + 10);
    // hits
    for (const s of shots) for (const e of enemies) if (!s.done && !e.dead && Math.abs(s.x - e.x) < 18 && Math.abs(s.y - e.y) < 16) {
      s.done = true;
      if (--e.hp <= 0) { e.dead = true; score += { bee: 50, fly: 80, boss: 150 }[e.kind] * (e.state === 'dive' ? 2 : 1); boom(e.x, e.y, 22, COL[e.kind][0]); }
      else e.hurt = true;                                         // bosses change colour after the first hit
    }
    shots = shots.filter(s => !s.done); enemies = enemies.filter(e => !e.dead);
    const hitBy = bombs.find(b => Math.abs(b.x - ship.x) < 14 && Math.abs(b.y - (H - 45)) < 16) || enemies.find(e => Math.abs(e.x - ship.x) < 22 && Math.abs(e.y - (H - 45)) < 20);
    if (hitBy) { ship.alive = false; dead = 1.2; boom(ship.x, H - 45, 60, '#ffffff'); boom(ship.x, H - 45, 40, '#ff3322'); if (api.onDeath) setTimeout(api.onDeath, 1000); }
    if (!enemies.length) { stage++; newWave(); }
    best = Math.max(best, score);
  }
  function draw() {
    g.fillStyle = '#000006'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#050a18'; g.fillRect(FX, 0, FW, H);
    for (const s of stars) { g.fillStyle = s.c; g.globalAlpha = .4 + A.beat * .5; g.fillRect(s.x, s.y, 2, 2); }
    g.globalAlpha = 1;
    const flap = Math.floor(A.beatCount) % 2 === 0;
    for (const e of enemies) sprite(e.kind, e.x, e.y, 4, flap, e.hurt);
    if (ship.alive) sprite('ship', ship.x, H - 45, 4, false);
    g.fillStyle = '#ffffff'; for (const s of shots) g.fillRect(s.x - 1.5, s.y - 8, 3, 14);
    g.fillStyle = '#ff3322'; for (const b of bombs) g.fillRect(b.x - 2, b.y - 5, 4, 10);
    for (const b of booms) { g.fillStyle = b.col; g.globalAlpha = Math.max(0, b.life * 1.5); g.fillRect(b.x - 2, b.y - 2, 4, 4); }
    g.globalAlpha = 1;
    // HUD on the sides
    g.font = 'bold 24px monospace'; g.fillStyle = '#ff3322'; g.fillText('1UP', 40, 60);
    g.fillStyle = '#ffffff'; g.fillText(String(score).padStart(6, '0'), 30, 92);
    g.fillStyle = '#ff3322'; g.fillText('HIGH', W - 150, 60); g.fillStyle = '#ffffff'; g.fillText(String(best).padStart(6, '0'), W - 160, 92);
    g.fillStyle = '#ffd23a'; g.fillText(`STAGE ${stage}`, W - 165, H - 40);
    g.strokeStyle = `rgba(80,160,255,${.25 + A.beat * .4})`; g.lineWidth = 2; g.strokeRect(FX, 1, FW, H - 2);
    tex.needsUpdate = true;
  }
  api.step = dt => { step(dt); draw(); }; api.reset = reset;
  reset();
  Object.defineProperties(api, { alive: { get: () => ship.alive }, score: { get: () => score } });   // live getters, not copies
  return api;
})();
updaters.push((t, dt) => { if (boothGame === 10) ARMADA.step(dt); });
window.__armada = ARMADA;
