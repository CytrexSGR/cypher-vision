// Cypher Vision · 08e-dance (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ Twist contest: two silhouettes dance on the beat, screen mode 16
// An homage in poster style (no film material): him in a black suit with slicked hair, her with a black bob and a white shirt.
const DANCE = (() => {
  const W = 1024, H = 576, GROUND = 500;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const MOVES = ['twist', 'twist', 'vee', 'swim', 'twist', 'vee', 'swim', 'point'];   // one move per bar
  const BG = ['#ffcc33', '#ff3b2a', '#2f7dff', '#33d17a'];
  const P = (x, y) => ({ x, y });
  const add = (a, b) => P(a.x + b.x, a.y + b.y);
  const pol = (len, ang) => P(Math.cos(ang) * len, Math.sin(ang) * len);

  // joint positions of one dancer; dir = +1 faces right, -1 faces left; b = beat position (float)
  function pose(x, dir, b, move, who) {
    const ph = b * Math.PI;                                       // half a twist per beat
    const tw = Math.sin(ph), bounce = Math.abs(Math.sin(ph)) * 10;
    const legL = 150, thigh = 78, shin = 76, torso = 120, upper = 52, fore = 50;
    const hip = P(x + tw * 14 * dir, GROUND - legL + bounce);
    const feet = [P(x - 24, GROUND), P(x + 24, GROUND)];
    const knees = feet.map((f, i) => {                            // knees swing together: the twist
      const mid = P((hip.x + f.x) / 2, (hip.y + f.y) / 2);
      return add(mid, P(tw * 26 + (i ? 6 : -6), -4 + bounce * .3));
    });
    const lean = tw * .12 * dir + (move === 'point' ? -.1 * dir : 0);
    const neck = add(hip, pol(torso, -Math.PI / 2 + lean));
    const head = add(neck, pol(30, -Math.PI / 2 + lean * 1.4));
    const sh = [add(neck, P(-14, 6)), add(neck, P(14, 6))];
    let hands, elbows;
    if (move === 'twist') {                                       // elbows out, fists swinging against the hips
      hands = sh.map((s, i) => add(s, P((i ? 1 : -1) * 30 - tw * 34, 58 + (i ? tw : -tw) * 10)));
    } else if (move === 'vee') {                                  // the V sliding across the eyes, other hand on the hip
      const k = (b % 2) / 2, front = dir > 0 ? 1 : 0;
      hands = sh.map((s, i) => i === front ? add(head, P(dir * (-34 + k * 68), 2)) : add(hip, P(-dir * 24, -6)));
    } else if (move === 'swim') {                                 // alternating strokes
      hands = sh.map((s, i) => add(s, pol(upper + fore - 20, ph * 2 + (i ? Math.PI : 0) + (dir > 0 ? 0 : Math.PI))));
    } else {                                                      // point up, point down, on the beat
      const up = Math.floor(b) % 2 === 0;
      hands = sh.map((s, i) => i === (dir > 0 ? 1 : 0) ? add(s, pol(upper + fore, up ? -Math.PI / 2 - .5 * dir : Math.PI / 2 + .6 * dir)) : add(hip, P(-dir * 20, -4)));
    }
    elbows = hands.map((h, i) => {
      const s = sh[i], mid = P((s.x + h.x) / 2, (s.y + h.y) / 2);
      const d = Math.max(0, (upper + fore) / 2 - Math.hypot(h.x - s.x, h.y - s.y) / 2);
      return add(mid, P((i ? 1 : -1) * d * .9, d * .5));
    });
    return { hip, feet, knees, neck, head, sh, hands, elbows, who, dir, move, b };
  }
  function limb(pts, w, col) {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0].x, pts[0].y); for (const p of pts.slice(1)) g.lineTo(p.x, p.y); g.stroke();
  }
  function drawDancer(q) {
    const ink = '#050505';
    // legs and trousers
    for (let i = 0; i < 2; i++) limb([q.hip, q.knees[i], q.feet[i]], q.who === 'him' ? 24 : 20, ink);
    // shoes / bare feet
    for (const f of q.feet) { g.fillStyle = ink; g.beginPath(); g.ellipse(f.x + q.dir * 8, f.y + 2, q.who === 'him' ? 18 : 13, 6, 0, 0, 7); g.fill(); }
    // torso
    limb([q.hip, q.neck], 46, ink);
    if (q.who === 'her') limb([add(q.hip, P(0, -12)), add(q.neck, P(0, 10))], 36, '#f4f4f0');          // white shirt
    else { g.fillStyle = '#f4f4f0'; g.beginPath(); const n = q.neck; g.moveTo(n.x - 9, n.y + 2); g.lineTo(n.x + 9, n.y + 2); g.lineTo(n.x, n.y + 34); g.fill();   // shirt V and tie
      limb([add(n, P(0, 6)), add(n, P(0, 32))], 4, ink); }
    // arms
    for (let i = 0; i < 2; i++) {
      limb([q.sh[i], q.elbows[i], q.hands[i]], 15, q.who === 'her' ? '#f4f4f0' : ink);
      if (q.who === 'her') limb([q.sh[i], q.elbows[i], q.hands[i]], 15, '#f4f4f0');
      g.fillStyle = ink; g.beginPath(); g.arc(q.hands[i].x, q.hands[i].y, 7, 0, 7); g.fill();
      if (q.move === 'vee') {                                     // the two fingers of the V
        const h = q.hands[i]; if (Math.hypot(h.x - q.head.x, h.y - q.head.y) < 60) { limb([h, add(h, P(-5, -16))], 4, ink); limb([h, add(h, P(5, -16))], 4, ink); }
      }
    }
    // head and hair
    const h = q.head;
    g.fillStyle = ink; g.beginPath(); g.arc(h.x, h.y, 22, 0, 7); g.fill();
    if (q.who === 'her') {                                        // black bob with a straight fringe
      g.beginPath(); g.moveTo(h.x - 30, h.y + 18); g.lineTo(h.x - 30, h.y - 8); g.quadraticCurveTo(h.x, h.y - 40, h.x + 30, h.y - 8); g.lineTo(h.x + 30, h.y + 18); g.closePath(); g.fill();
      g.fillRect(h.x - 26, h.y - 14, 52, 8);
    } else {                                                      // slicked back, ponytail behind
      g.beginPath(); g.ellipse(h.x - q.dir * 6, h.y - 8, 26, 18, 0, Math.PI, 0); g.fill();
      limb([add(h, P(-q.dir * 22, 4)), add(h, P(-q.dir * 30, 22))], 7, ink);
    }
  }
  function step() {
    const b = A.beatCount + (A.phase || 0);
    const move = MOVES[Math.floor(A.beatCount / 4) % MOVES.length];
    const bar = Math.floor(A.beatCount / 4);
    // poster background: flat colour per bar, spotlight, a stage line
    g.fillStyle = BG[bar % BG.length]; g.fillRect(0, 0, W, H);
    const gr = g.createRadialGradient(W / 2, H * .45, 40, W / 2, H * .45, W * .6);
    gr.addColorStop(0, `rgba(255,255,255,${.35 + A.beat * .35})`); gr.addColorStop(1, 'rgba(0,0,0,.25)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(W / 2, GROUND + 6, 300, 22, 0, 0, 7); g.fill();
    drawDancer(pose(W / 2 - 150, 1, b, move, 'him'));
    drawDancer(pose(W / 2 + 150, -1, b + .5, move, 'her'));
    g.fillStyle = '#050505'; g.font = '900 34px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('TWIST CONTEST', W / 2, 62);
    g.font = '700 18px system-ui, sans-serif'; g.fillText(move.toUpperCase(), W / 2, 92);
    tex.needsUpdate = true;
  }
  return { tex, step };
})();
updaters.push(() => { if (screenUniforms.uMode.value === 16) DANCE.step(); });
window.__dance = DANCE;
