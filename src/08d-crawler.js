// Cypher Vision · 08d-crawler (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ Crawler: the crawler crawls one cell per eighth note, screen mode 11
const CRAWL = (() => {
  const W = 1024, H = 576, C = 32, COLS = 32, ROWS = 18, ZONE = 13;   // player zone: rows 13..17
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let mush, segs, shots, booms, spider, player, score = 0, best = 0, wave = 1, alive = true, stepT = 0;
  const api = { tex, onDeath: null };
  const key = (c, r) => r * COLS + c;

  function newCrawler() {
    segs = [];
    const n = 10 + Math.min(wave, 4);
    for (let i = 0; i < n; i++) segs.push({ c: 15 - i, r: 0, dir: 1, head: i === 0, pc: 15 - i, pr: 0, down: 1 });
  }
  function reset() {
    mush = new Map();
    for (let i = 0; i < 46; i++) { const c = Math.floor(rnd(0, COLS)), r = Math.floor(rnd(1, ZONE)); mush.set(key(c, r), { c, r, hp: 4 }); }
    newCrawler();
    shots = []; booms = []; score = 0; wave = 1; alive = true;
    player = { x: W / 2, y: H - C * 1.5 };
    spider = { x: -40, y: H - C * 3, vx: 160, vy: 120, on: false, t: rnd(4, 8) };
  }
  function boom(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(40, 200); booms.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .7), col }); } }

  // one step of the classic movement: sideways until blocked, then down a row and turn
  function crawl() {
    for (const s of segs) {
      s.pc = s.c; s.pr = s.r;
      const nc = s.c + s.dir;
      if (nc < 0 || nc >= COLS || mush.has(key(nc, s.r))) {
        let nr = s.r + s.down;
        if (nr >= ROWS) { s.down = -1; nr = ROWS - 2; }
        if (nr < ZONE && s.down < 0) { s.down = 1; nr = s.r + 1; }
        s.r = nr; s.dir = -s.dir;
      } else s.c = nc;
    }
  }
  function step(dt) {
    for (const b of booms) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
    booms = booms.filter(b => b.life > 0);
    if (!alive) return;
    if (A.eighthTick) { crawl(); stepT = 0; }
    stepT += dt;
    // spider: zigzags through the player zone now and then
    spider.t -= dt;
    if (!spider.on && spider.t <= 0) { spider.on = true; spider.x = Math.random() < .5 ? -20 : W + 20; spider.vx = (spider.x < 0 ? 1 : -1) * rnd(120, 200); spider.y = H - C * rnd(2, 4); }
    if (spider.on) {
      spider.x += spider.vx * dt; spider.y += spider.vy * dt;
      if (spider.y < H - C * 5 || spider.y > H - C * .7) spider.vy *= -1;
      if (spider.x < -60 || spider.x > W + 60) { spider.on = false; spider.t = rnd(5, 9); }
    }
    // player: stay under the nearest head, keep away from the spider and from segments in the zone
    const heads = segs.filter(s => s.head);
    const target = heads.sort((a, b) => b.r - a.r)[0];
    let want = target ? target.c * C + C / 2 + target.dir * C * 1.5 : W / 2;
    let wantY = H - C * 1.5;
    if (spider.on && Math.hypot(spider.x - player.x, spider.y - player.y) < 150) want = player.x + (player.x > spider.x ? 160 : -160);
    for (const s of segs) if (s.r >= ZONE - 1 && Math.abs(s.c * C + C / 2 - player.x) < C * 2.5 && Math.abs(s.r * C + C / 2 - player.y) < C * 2) want = player.x + (player.x > s.c * C ? 120 : -120);
    want = Math.max(C, Math.min(W - C, want));
    player.x += Math.sign(want - player.x) * Math.min(Math.abs(want - player.x), 300 * dt);
    player.y += (wantY - player.y) * Math.min(1, dt * 4);
    // fire on every eighth, and in between when the shot is gone
    if ((A.eighthTick || stepT > .12) && shots.length < 1) shots.push({ x: player.x, y: player.y - 14 });
    for (const s of shots) s.y -= 1100 * dt;
    // hits: mushrooms, segments, spider
    for (const s of shots) {
      const c = Math.floor(s.x / C), r = Math.floor(s.y / C), m = mush.get(key(c, r));
      if (m) { s.done = true; if (--m.hp <= 0) { mush.delete(key(c, r)); score += 1; } continue; }
      const hit = segs.find(sg => sg.c === c && sg.r === r);
      if (hit) {
        s.done = true; score += hit.head ? 100 : 10;
        boom(c * C + C / 2, r * C + C / 2, 16, hit.head ? '#ffd23a' : '#33ff88');
        if (r < ROWS - 1) mush.set(key(c, r), { c, r, hp: 4 });       // a hit segment leaves a mushroom
        const i = segs.indexOf(hit);
        if (segs[i + 1]) segs[i + 1].head = true;                      // the chain splits
        segs.splice(i, 1);
        continue;
      }
      if (spider.on && Math.abs(s.x - spider.x) < 22 && Math.abs(s.y - spider.y) < 16) { s.done = true; spider.on = false; spider.t = rnd(4, 8); score += 600; boom(spider.x, spider.y, 24, '#ff3322'); }
    }
    shots = shots.filter(s => !s.done && s.y > -10);
    if (!segs.length) { wave++; newCrawler(); }
    // death
    const touched = segs.some(s => Math.abs(s.c * C + C / 2 - player.x) < C * .8 && Math.abs(s.r * C + C / 2 - player.y) < C * .8)
      || (spider.on && Math.abs(spider.x - player.x) < 26 && Math.abs(spider.y - player.y) < 22);
    if (touched) { alive = false; boom(player.x, player.y, 60, '#ffffff'); boom(player.x, player.y, 40, '#2f7dff'); if (api.onDeath) setTimeout(api.onDeath, 1000); }
    best = Math.max(best, score);
  }
  function draw() {
    g.fillStyle = '#02030a'; g.fillRect(0, 0, W, H);
    g.fillStyle = `rgba(47,125,255,${.06 + A.beat * .06})`; g.fillRect(0, ZONE * C, W, H - ZONE * C);
    // mushrooms pulse on the beat
    for (const m of mush.values()) {
      const x = m.c * C + C / 2, y = m.r * C + C / 2, k = m.hp / 4;
      g.fillStyle = `hsl(${(m.r * 23 + Math.floor(A.beatCount / 4) * 40) % 360}, 90%, ${45 + A.beat * 15}%)`;
      g.beginPath(); g.arc(x, y - 3, 12 * k + 3, Math.PI, 0); g.fill();
      g.fillStyle = '#ffd23a'; g.fillRect(x - 4, y - 3, 8, 11 * k);
    }
    // crawler, interpolated between its steps
    const per = A.bpm ? 30 / A.bpm : .25, f = Math.min(1, stepT / (per * .6));
    for (const s of segs) {
      const x = (s.pc + (s.c - s.pc) * f) * C + C / 2, y = (s.pr + (s.r - s.pr) * f) * C + C / 2;
      g.fillStyle = s.head ? '#ffd23a' : '#33ff88';
      g.beginPath(); g.arc(x, y, 13 + (s.head ? A.beat * 2 : 0), 0, 7); g.fill();
      g.fillStyle = s.head ? '#ff3322' : '#2f7dff';
      g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
      if (s.head) { g.fillStyle = '#ffffff'; g.fillRect(x + s.dir * 6 - 2, y - 7, 4, 4); g.fillRect(x + s.dir * 6 - 2, y + 3, 4, 4); }
    }
    if (spider.on) {
      g.strokeStyle = '#ff3322'; g.lineWidth = 3;
      for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(spider.x, spider.y); g.lineTo(spider.x + sx * 22, spider.y + k * 9 - 6 + Math.sin(performance.now() / 60 + k) * 3); g.stroke(); }
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(spider.x, spider.y, 13, 9, 0, 0, 7); g.fill();
    }
    if (alive) {
      g.fillStyle = '#2f7dff'; g.beginPath(); g.moveTo(player.x, player.y - 14); g.lineTo(player.x + 11, player.y + 10); g.lineTo(player.x - 11, player.y + 10); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(player.x - 2, player.y - 18, 4, 8);
    }
    g.fillStyle = '#ffffff'; for (const s of shots) g.fillRect(s.x - 1.5, s.y - 10, 3, 14);
    for (const b of booms) { g.fillStyle = b.col; g.globalAlpha = Math.max(0, b.life * 1.6); g.fillRect(b.x - 2, b.y - 2, 4, 4); }
    g.globalAlpha = 1;
    g.font = 'bold 22px monospace'; g.fillStyle = '#ff3322'; g.fillText(String(score).padStart(6, '0'), 14, 24);
    g.fillStyle = '#ffffff'; g.fillText(`HI ${String(best).padStart(6, '0')}`, W - 190, 24);
    tex.needsUpdate = true;
  }
  api.step = dt => { step(dt); draw(); }; api.reset = reset;
  reset();
  Object.defineProperties(api, { alive: { get: () => alive }, score: { get: () => score } });   // live getters, not copies
  return api;
})();
updaters.push((t, dt) => { if (boothGame === 11) CRAWL.step(dt); });
window.__crawl = CRAWL;
