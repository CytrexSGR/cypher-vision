// Cypher Vision · 08b-hopper (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ Hopper: the frog hops on the beat, screen mode 10
const FROG = (() => {
  const W = 1024, H = 576, COLS = 16, ROWS = 13, CW = W / COLS, RH = H / ROWS;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  // lanes: row index from the top (0 = homes, 12 = start)
  const LANES = [
    { row: 1, kind: 'log',    speed:  70, len: 4, gap: 3 },
    { row: 2, kind: 'turtle', speed: -90, len: 3, gap: 2 },
    { row: 3, kind: 'log',    speed: 110, len: 5, gap: 4 },
    { row: 4, kind: 'log',    speed:  55, len: 3, gap: 3 },
    { row: 5, kind: 'turtle', speed: -75, len: 2, gap: 2 },
    { row: 7, kind: 'truck',  speed: -80, len: 2, gap: 5 },
    { row: 8, kind: 'car',    speed: 140, len: 1, gap: 4 },
    { row: 9, kind: 'car',    speed: -110, len: 1, gap: 3 },
    { row: 10, kind: 'car',   speed: 90,  len: 1, gap: 3 },
    { row: 11, kind: 'car',   speed: -60, len: 1, gap: 2 },
  ];
  const CAR_COLORS = ['#ff3b30', '#ffcc00', '#34c7ff', '#ff7a1a', '#c6ff3a'];
  for (const l of LANES) {                       // place objects along a loop of the lane
    l.items = []; l.loop = W + 6 * CW;
    let x = Math.random() * CW * 2;
    while (x < l.loop) { l.items.push({ x, w: l.len * CW, c: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)] }); x += (l.len + l.gap + Math.floor(Math.random() * 2)) * CW; }
  }
  const laneAt = row => LANES.find(l => l.row === row);
  const homes = [1, 4, 7, 10, 13].map(c => ({ col: c + .5, full: false }));   // bay centres in columns
  const frog = { col: 7.5, row: 12, x: 7.5 * CW, hop: 0, fromX: 0, fromRow: 12, dir: -Math.PI / 2, dead: 0, splash: false };
  let score = 0, best = 0, level = 1, lastBeat = -1, period = .5, speedMul = 1;

  // where is an item at time offset dt (seconds from now)
  const itemX = (l, it, dt) => { const v = l.speed * speedMul; return ((it.x + v * dt) % l.loop + l.loop) % l.loop - 3 * CW; };
  // is x (frog centre) covered by an item of this lane, dt seconds from now
  function covered(l, x, dt, margin) {
    for (const it of l.items) { const ix = itemX(l, it, dt); if (x > ix + margin && x < ix + it.w - margin) return true; }
    return false;
  }
  // a landing spot is safe if it stays safe until the next hop
  function safe(row, x) {
    if (x < CW * .4 || x > W - CW * .4) return false;
    const l = laneAt(row);
    if (row === 0) return homes.some(h => !h.full && Math.abs(h.col * CW - x) < CW * .45);
    if (!l) return true;                                         // grass rows
    for (let k = 0; k <= 4; k++) {
      const dt = period * k / 4;
      if (l.kind === 'car' || l.kind === 'truck') { if (covered(l, x, dt, -CW * .35)) return false; }
      else {
        const drift = l.speed * speedMul * dt;
        if (!covered(l, x, dt, CW * .15) || x + drift < CW * .3 || x + drift > W - CW * .3) return false;
      }
    }
    return true;
  }
  function decide() {
    const x = frog.x, r = frog.row;
    if (r < 12 && Math.random() < .07) return [x, r - 1];        // now and then a careless hop forward
    const moves = [[0, -1], [-1, 0], [1, 0], [0, 0], [0, 1]];
    for (const [dc, dr] of moves) {
      const nr = r + dr; if (nr < 0 || nr > 12) continue;
      let nx = x + dc * CW;
      if (nr === 0) { const h = homes.filter(h => !h.full).sort((a, b) => Math.abs(a.col * CW - x) - Math.abs(b.col * CW - x))[0]; if (h && Math.abs(h.col * CW - x) < CW * .6) nx = h.col * CW; }
      if (safe(nr, nx)) return [nx, nr];
    }
    return Math.random() < .5 ? [x, r - 1] : [x, r];             // nothing safe: a brave (often fatal) jump
  }
  function die(splash) { frog.dead = 1.1; frog.splash = splash; if (api.onDeath) setTimeout(api.onDeath, 700); }   // let the splat show, then hand back
  function respawn() { Object.assign(frog, { col: 7.5, row: 12, x: 7.5 * CW, hop: 0, dead: 0 }); }

  function step(dt) {
    period = A.bpm ? 60 / A.bpm : .5;
    // hop on every beat
    if (A.beatCount !== lastBeat) {
      lastBeat = A.beatCount;
      if (frog.dead <= 0) {
        const [nx, nr] = decide();
        frog.fromX = frog.x; frog.fromRow = frog.row;
        frog.dir = Math.atan2(nr - frog.row, nx - frog.x || 1e-6);
        if (nr !== frog.row || nx !== frog.x) frog.hop = 1;
        frog.x = nx; frog.row = nr;
        if (nr < frog.fromRow) { score += 10; }
      }
    }
    frog.hop = Math.max(0, frog.hop - dt / Math.min(.16, period * .4));
    for (const l of LANES) for (const it of l.items) it.x += l.speed * speedMul * dt;
    if (frog.dead > 0) { frog.dead -= dt; if (frog.dead <= 0) respawn(); return; }
    if (frog.hop > 0) return;                                   // in the air
    const l = laneAt(frog.row);
    if (frog.row === 0) {
      const h = homes.find(h => !h.full && Math.abs(h.col * CW - frog.x) < CW * .5);
      if (h) { h.full = true; score += 50; respawn(); if (homes.every(h => h.full)) { homes.forEach(h => h.full = false); level++; speedMul = 1 + (level - 1) * .12; score += 200; } }
      else die(true);
    } else if (l && (l.kind === 'car' || l.kind === 'truck')) {
      if (covered(l, frog.x, 0, -CW * .3)) die(false);
    } else if (l) {
      if (!covered(l, frog.x, 0, CW * .05)) die(true);
      else { frog.x += l.speed * speedMul * dt; if (frog.x < CW * .3 || frog.x > W - CW * .3) die(true); }
    }
    best = Math.max(best, score);
  }

  function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
  function draw() {
    const pulse = A.beat;
    // background bands
    g.fillStyle = '#061226'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#0b3b8c'; g.fillRect(0, RH, W, RH * 5);                      // river
    g.strokeStyle = `rgba(120,200,255,${.25 + pulse * .3})`; g.lineWidth = 2;
    for (let r = 1; r <= 5; r++) for (let x = (performance.now() / 20 * (r % 2 ? 1 : -1)) % 48 - 48; x < W; x += 48) { g.beginPath(); g.moveTo(x, r * RH + RH * .5); g.quadraticCurveTo(x + 12, r * RH + RH * .35, x + 24, r * RH + RH * .5); g.stroke(); }
    g.fillStyle = '#0d3a2a'; g.fillRect(0, RH * 6, W, RH); g.fillRect(0, RH * 12, W, RH);   // safe strips
    g.fillStyle = `rgba(80,255,160,${.15 + pulse * .25})`; g.fillRect(0, RH * 6, W, 3); g.fillRect(0, RH * 12, W, 3);
    g.fillStyle = '#15171f'; g.fillRect(0, RH * 7, W, RH * 5);                   // road
    g.fillStyle = '#ffdd55';
    for (let r = 8; r <= 11; r++) for (let x = 0; x < W; x += 64) g.fillRect(x + 8, r * RH - 2, 30, 3);
    // home row with bays
    g.fillStyle = '#0d4d2a'; g.fillRect(0, 0, W, RH);
    for (const h of homes) {
      g.fillStyle = '#0b3b8c'; g.fillRect(h.col * CW - CW * .55, 6, CW * 1.1, RH - 6);
      if (h.full) drawFrog(h.col * CW, RH * .55, -Math.PI / 2, 1, '#7dff6a');
    }
    // lanes
    for (const l of LANES) for (const it of l.items) {
      const x = itemX(l, it, 0), y = l.row * RH;
      if (l.kind === 'log') {
        g.fillStyle = '#7a4a22'; rr(x + 2, y + 6, it.w - 4, RH - 12, 14);
        g.fillStyle = '#9c6431'; for (let k = 12; k < it.w - 10; k += 34) rr(x + k, y + RH * .35, 20, 5, 2);
      } else if (l.kind === 'turtle') {
        for (let k = 0; k < l.len; k++) { const cx = x + k * CW + CW / 2, cy = y + RH / 2;
          g.fillStyle = '#1f9e4a'; g.beginPath(); g.arc(cx, cy, RH * .36, 0, 7); g.fill();
          g.fillStyle = '#7dffa0'; g.beginPath(); g.arc(cx, cy, RH * .2 + pulse * 3, 0, 7); g.fill(); }
      } else {
        const bounce = pulse * 2;
        g.fillStyle = it.c; rr(x + 4, y + 7 - bounce, it.w - 8, RH - 14, 7);
        g.fillStyle = '#0a0a14'; rr(x + it.w * (l.speed > 0 ? .55 : .15), y + 11 - bounce, it.w * .3, RH - 22, 4);
        g.fillStyle = '#fff6b0'; const fx = l.speed > 0 ? x + it.w - 8 : x + 4;
        g.fillRect(fx, y + 10 - bounce, 4, 5); g.fillRect(fx, y + RH - 15 - bounce, 4, 5);
      }
    }
    // frog
    const k = frog.hop, fx = frog.fromX + (frog.x - frog.fromX) * (1 - k), fy = (frog.fromRow + (frog.row - frog.fromRow) * (1 - k)) * RH + RH / 2;
    if (frog.dead > 0) {
      g.fillStyle = frog.splash ? '#7fd6ff' : '#ff3b30';
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, d = (1.1 - frog.dead) * 40; g.beginPath(); g.arc(fx + Math.cos(a) * d, fy + Math.sin(a) * d, 5, 0, 7); g.fill(); }
    } else drawFrog(fx, fy, frog.dir, 1 + Math.sin(k * Math.PI) * .45, '#5dff4a');
    // text
    // score line in the middle strip, out of the way of the bays
    g.font = 'bold 22px monospace'; g.fillStyle = '#ffffff';
    const ty = RH * 6 + RH * .68;
    g.fillText(`1UP ${String(score).padStart(5, '0')}`, 16, ty);
    g.fillText(`HI ${String(best).padStart(5, '0')}`, W - 170, ty);
    g.fillStyle = '#ffcc00'; g.fillText(`LV ${level}`, W / 2 - 30, ty);
    tex.needsUpdate = true;
  }
  function drawFrog(x, y, dir, s, col) {
    g.save(); g.translate(x, y); g.rotate(dir + Math.PI / 2); g.scale(s, s);
    g.fillStyle = col;
    g.beginPath(); g.ellipse(0, 0, 14, 17, 0, 0, 7); g.fill();
    for (const sx of [-1, 1]) { g.fillRect(sx * 14 - 4, -14, 8, 8); g.fillRect(sx * 14 - 4, 8, 8, 9); }
    g.fillStyle = '#ffffff'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 7, -12, 5, 0, 7); g.fill(); }
    g.fillStyle = '#000000'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 7, -13, 2.5, 0, 7); g.fill(); }
    g.restore();
  }
  const api = { tex, step(dt) { step(dt); draw(); }, get score() { return score; }, frog, onDeath: null,
    get alive() { return frog.dead <= 0; },
    reset() { score = 0; respawn(); lastBeat = A.beatCount; } };
  return api;
})();
// runs only while it is on the screen
updaters.push((t, dt) => { if (boothGame === 9) FROG.step(dt); });
window.__frog = FROG;
