// Cypher Vision · 16y-arcade (classic script, island broadcast, set 'orbit'): two worn arcade machines at the ends of the wings, each running its
// own game, and the song plays it: kick = shot, snare = hit (the shot of the kick arrives exactly on the next snare), hats = steps,
// bass = movement (its real pitches), other notes = pickups. Every picture is a function of the beat and the notes (window.NOTEN.score,
// read from the Strudel texts), so nothing drifts. All screens are one instanced draw of little blocks into one atlas, 30 times a second.
// Own games, own shapes, own titles. ?umbau=orbit shows it; window.ARCADE: cabs, mess (ms per picture), cam(i) for test pictures.
if (window.UMBAU && window.NOTEN) {
  const S = window.STREAM, N = window.NOTEN, sc = N.score;
  const GW = 96, GH = 120, PX = 4, TW = GW * PX, TH = GH * PX, SP = 3, AW = TW * SP, AH = TH * 2, MAXR = 9000;
  const group = new THREE.Group(); group.name = 'set-arcade'; group.visible = false; island.add(group);
  const A8 = window.ARCADE = { cabs: [], mess: { ms: [], rects: 0 }, k: 0 };

  // ---------------------------------------------------------------- the atlas: blocks only
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const rect = new THREE.InstancedBufferAttribute(new Float32Array(MAXR * 4), 4), col = new THREE.InstancedBufferAttribute(new Float32Array(MAXR * 4), 4);
  rect.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aRect', rect); geo.setAttribute('aCol', col);
  const atlasMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aRect; attribute vec4 aCol; varying vec4 vC; void main(){ vC = aCol; vec2 p = aRect.xy + position.xy * aRect.zw; gl_Position = vec4(p.x / ${AW}. * 2. - 1., 1. - p.y / ${AH}. * 2., 0., 1.); }`,
    fragmentShader: 'varying vec4 vC; void main(){ gl_FragColor = vC; }' });
  const atlas = new THREE.WebGLRenderTarget(AW, AH, { depthBuffer: false, type: THREE.HalfFloatType });
  atlas.texture.generateMipmaps = true; atlas.texture.minFilter = THREE.LinearMipmapLinearFilter; atlas.texture.anisotropy = 4;
  const aScene = new THREE.Scene(), aCam = new THREE.Camera(), aMesh = new THREE.Mesh(geo, atlasMat); aMesh.frustumCulled = false; aScene.add(aMesh);
  let nr = 0, ox = 0, oy = 0;
  // one block in the grid of the running tile, cut at its edges
  const px = (x, y, w, h, c, a = 1) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0) { w += x; x = 0; } if (y < 0) { h += y; y = 0; } if (x + w > GW) w = GW - x; if (y + h > GH) h = GH - y;
    if (w <= 0 || h <= 0 || a <= .01 || nr >= MAXR) return;
    const i = nr++ * 4; rect.array[i] = ox + x * PX; rect.array[i + 1] = oy + y * PX; rect.array[i + 2] = w * PX; rect.array[i + 3] = h * PX;
    col.array[i] = c.r; col.array[i + 1] = c.g; col.array[i + 2] = c.b; col.array[i + 3] = a;
  };
  const sprite = rows => { const out = []; rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') out.push([x - (r.length >> 1), y - (rows.length >> 1), r[x] === 'o' ? 1 : 0]); }); return out; };
  const put = (s, x, y, c, c2 = c, a = 1, k = 1) => { for (const p of s) px(x + p[0] * k, y + p[1] * k, k, k, p[2] ? c2 : c, a); };
  // own 3x5 letters
  const ABC = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71222', 8: '75757', 9: '75716' };
  const schrift = (t, x, y, c, k = 1, a = 1) => { for (let i = 0; i < t.length; i++) { const g = ABC[t[i]]; if (!g) continue; for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (+g[r] & (4 >> q)) px(x + (i * 4 + q) * k, y + r * k, k, k, c, a); } };

  // ---------------------------------------------------------------- the song: onsets by role, from the score of the real texts
  const spur = () => ({ n: 0, on: new Float64Array(512), pit: new Float32Array(512), lo: 0, hi: 1 });
  const KI = spur(), SN = spur(), HH = spur(), BA = spur(), ME = spur(), ALLE = [KI, SN, HH, BA, ME];
  let ver = -1, ersatz = -1e9;
  const lege = (s, on, pit) => { if (s.n >= 512 || (s.n && on - s.on[s.n - 1] < .01)) return; s.on[s.n] = on; s.pit[s.n++] = pit; };
  const lies = beat => {
    if (sc.n) {
      if (ver === sc.ver) return; ver = sc.ver; for (const s of ALLE) s.n = 0;
      for (let i = 0; i < sc.n; i++) { const r = sc.rows[sc.row[i]]; if (!r) continue;
        const s = r.drum ? (r.name === 'bd' ? KI : /^(sd|cp|rim)$/.test(r.name) ? SN : HH) : /bass/.test(r.label) ? BA : ME;
        lege(s, sc.on[i], sc.pit[i]); }
    } else {
      // no code to read: the clock of the broadcast carries the games
      const b = Math.floor(beat); if (ersatz === b) return; ersatz = b; ver = -1; for (const s of ALLE) s.n = 0;
      for (let q = b - 8; q < b + 12; q++) { if (S.st?.kick !== false) lege(KI, q, -1); if (q & 1) lege(SN, q, -1); lege(HH, q + .5, -1); lege(BA, q, 36 + ((q >> 1) * 5 % 7)); }
    }
    for (const s of [BA, ME]) { let lo = 999, hi = -999; for (let i = 0; i < s.n; i++) { const p = s.pit[i]; if (p < 0) continue; if (p < lo) lo = p; if (p > hi) hi = p; } s.lo = lo < 999 ? lo : 0; s.hi = Math.max(s.lo + 7, hi); }
  };
  // index of the last onset at or before b (-1: none)
  const bei = (s, b) => { let a = 0, z = s.n; while (a < z) { const m = (a + z) >> 1; if (s.on[m] <= b + 1e-4) a = m + 1; else z = m; } return a - 1; };
  const seit = (s, b) => { const i = bei(s, b); return i < 0 ? 99 : b - s.on[i]; };
  const zufall = (a, b = 0) => { const v = Math.sin(a * 91.73 + b * 47.11) * 43758.5453; return v - Math.floor(v); };
  // where the player stands: 0..1 from the pitches of the bass (or melody), gliding from note to note
  const lage = (beat, salz) => {
    const s = BA.n ? BA : ME, i = bei(s, beat); if (i < 0) return .5 + .35 * Math.sin(beat * .4 + salz);
    const q = j => { const p = s.pit[j]; return p < 0 ? zufall(s.on[j], salz) : (p - s.lo) / (s.hi - s.lo); };
    const t = Math.min(1, (beat - s.on[i]) / .4), e = t * t * (3 - 2 * t), a = i ? q(i - 1) : q(i), b = q(i), w = .5 + .5 * Math.sin(beat * .23 + salz * 7) * .3;
    return Math.min(1, Math.max(0, (a + (b - a) * e) * .75 + .25 * w));
  };
  // shots and hits: every kick fires, the shot of the kick before a snare arrives exactly on it
  const schuesse = (beat, fn) => {
    for (let i = bei(KI, beat); i >= 0 && beat - KI.on[i] < 2; i--) {
      const on = KI.on[i], j = bei(SN, on + .05) + 1, ziel = j < SN.n && SN.on[j] - on <= 2.01 ? SN.on[j] : null, dauer = ziel ? ziel - on : 1, t = (beat - on) / dauer;
      if (t <= 1) fn(t, on, ziel);
    }
  };
  const treffer = (beat, fn) => { for (let i = bei(SN, beat); i >= 0 && beat - SN.on[i] < 3; i--) fn(beat - SN.on[i], SN.on[i]); };
  const splitter = (x, y, d, c, saat) => { if (d > 1.1) return; const r = 2 + d * 13, a = Math.max(0, 1 - d / 1.1);
    for (let i = 0; i < 11; i++) { const w = i * .571 + zufall(saat, i) * .5, q = r * (.55 + zufall(saat, i + 20) * .6); px(x + Math.cos(w) * q, y + Math.sin(w) * q, d < .25 ? 3 : 2, d < .25 ? 3 : 2, c, a); } };

  // ---------------------------------------------------------------- six games of our own
  const C = h => new THREE.Color(h);
  const WEISS = C('#f4f1e6'), GRAU = C('#565b78');
  const SHIP = sprite(['....o....', '...###...', '...#o#...', '.#.###.#.', '##########'.slice(1), '#..#.#..#']);
  const KITE = sprite(['..o..', '.oo#.', 'oo###', '.o##.', '..#..']), KITE2 = sprite(['.o#..', 'oo##.', '.o###', '..##.', '...#.']);
  const RUN1 = sprite(['..##..', '..#o..', '.####.', '#.##.#', '..##..', '.#..#.', '#....#']), RUN2 = sprite(['..##..', '..#o..', '.###..', '.###..', '..##..', '..##..', '..#.#.']);
  const DRILL = sprite(['.#####.', '##ooo##', '#######', '.#.#.#.', '..###..', '...#...']);
  const DRONE = sprite(['#...#', '.###.', '.#o#.', '.###.', '#...#']), DRONE2 = sprite(['..#..', '.###.', '##o##', '.###.', '..#..']);
  const CAR = sprite(['..###..', '#.#o#.#', '###o###', '..###..', '#.###.#', '#######', '#..#..#']);
  const ROCK = sprite(['.####.', '######', '##o###', '######', '.####.']);
  const GEM = sprite(['.o.', 'ooo', '.#.']);
  const noten = (beat, c, y0, y1, fall) => { for (let i = bei(ME, beat); i >= 0 && beat - ME.on[i] < 2; i--) { const d = beat - ME.on[i], p = ME.pit[i], x = 6 + (p < 0 ? zufall(ME.on[i]) : (p - ME.lo) / (ME.hi - ME.lo)) * 84; put(GEM, x, y0 + (y1 - y0) * zufall(ME.on[i], 3) + d * fall, c, WEISS, 1 - d / 2); } };

  const SPIELE = [
    { titel: 'GLASS COMET', farben: ['#35e0c8', '#ff5d8f', '#ffd166'], seite: '#1d4d57', male(beat, G) {
      const [a, b, c] = G.c, hn = bei(HH, beat), step = ((hn % 16) + 16) % 16, dx = (step < 8 ? step : 16 - step) * 1.4 - 5.6, x = 9 + lage(beat, G.i) * 78;
      for (let i = 0; i < 26; i++) px(zufall(i, 1) * GW, 14 + (zufall(i, 2) * 92 + beat * (i % 3 + 1) * 2.2) % 92, 1, 1, GRAU, .8);
      const platz = k => { const w = beat * .11 * (k % 2 ? 1 : -1) + zufall(k, 31) * 6.28; return [12 + (k % 4) * 21 + zufall(k, 33) * 10 + Math.cos(w) * 5 + dx * (k % 3 - 1) * .5, 21 + (k / 4 | 0) * 17 + zufall(k, 34) * 9 + Math.sin(w) * 4]; }, weg = new Set();
      treffer(beat, (d, on) => { const k = Math.floor(zufall(on) * 12), [tx, ty] = platz(k); weg.add(k); splitter(tx, ty, d, k % 2 ? b : c, on); });
      for (let k = 0; k < 12; k++) if (!weg.has(k)) { const [tx, ty] = platz(k); put((step + k) & 1 ? KITE : KITE2, tx, ty, k % 3 === 0 ? b : k % 3 === 1 ? c : a, WEISS, .9, 2); }
      schuesse(beat, (t, on, ziel) => { const vx = 9 + lage(on, G.i) * 78, [tx, ty] = ziel ? platz(Math.floor(zufall(ziel) * 12)) : [vx, 16]; const X = vx + (tx - vx) * t, Y = 86 + (ty - 86) * t; px(X - 1, Y, 3, 8, WEISS); px(X - 1, Y + 8, 3, 7, a, .5); });
      noten(beat, c, 60, 80, 6);
      put(SHIP, x, 96, a, WEISS, 1, 2);
    } },
    { titel: 'LANTERN RUN', farben: ['#ffb347', '#8be04e', '#ff6b5d'], seite: '#6a2f1c', male(beat, G) {
      const [a, b, c] = G.c, hn = bei(HH, beat), lauf = beat * 9, y = 92 - lage(beat, G.i) * 30;
      for (let i = 0; i < 9; i++) { const x = ((i * 23 - lauf * .25) % 110 + 110) % 110 - 8, h = 14 + zufall(i) * 26; px(x, 100 - h, 11, h, GRAU, .28); for (let q = 3; q < h - 3; q += 6) px(x + 3, 100 - h + q, 2, 2, a, .35); }
      px(0, 101, GW, 2, b); for (let i = 0; i < 14; i++) px(((i * 8 - hn * 3) % 112 + 112) % 112 - 8, 105, 4, 2, b, .55);
      treffer(beat, (d, on) => splitter(78, 56 + zufall(on) * 36, d, c, on));
      for (let j = bei(SN, beat) + 1; j < SN.n && SN.on[j] - beat < 3; j++) { const t = SN.on[j] - beat; put(ROCK, 78 + t * 17, 56 + zufall(SN.on[j]) * 36, c, WEISS, 1, 2); }
      schuesse(beat, (t, on, ziel) => { const vy = 92 - lage(on, G.i) * 30, ty = ziel ? 56 + zufall(ziel) * 36 : vy, X = 22 + (ziel ? 56 : 80) * t, Y = vy + (ty - vy) * t; px(X, Y - 1, 4, 3, WEISS); px(X - 5, Y, 5, 1, a, .7); });
      noten(beat, a, 30, 55, -5);
      put(hn & 1 ? RUN1 : RUN2, 17, y, a, WEISS, 1, 2);
      if (y < 88) px(11, y + 9, 12, 1, a, .35);
    } },
    { titel: 'ORE DIVER', farben: ['#f2a93b', '#7ad7f0', '#c983ff'], seite: '#3b2a5c', male(beat, G) {
      const [a, b, c] = G.c, hn = bei(HH, beat), tief = (((hn * 2) % 16) + 16) % 16, x = 12 + lage(beat, G.i) * 72;
      for (let r = 0; r < 7; r++) for (let k = 0; k < 8; k++) { const z = r + Math.floor(hn / 8), v = zufall(k, z), Y = 52 + r * 9 - tief * 9 / 16; if (v < .3) continue; px(k * 12 + 1, Y, 10, 7, v > .93 ? b : v > .86 ? c : a, v > .86 ? .85 : .16 + v * .18); }
      treffer(beat, (d, on) => splitter(12 + zufall(on) * 72, 74 + zufall(on, 2) * 24, d, b, on));
      for (let j = bei(SN, beat) + 1; j < SN.n && SN.on[j] - beat < 2.5; j++) { const t = SN.on[j] - beat; put(ROCK, 12 + zufall(SN.on[j]) * 72, 74 + zufall(SN.on[j], 2) * 22, b, WEISS, Math.min(1, (2.5 - t)), 2); }
      schuesse(beat, (t, on, ziel) => { const vx = 12 + lage(on, G.i) * 72, tx = ziel ? 12 + zufall(ziel) * 72 : vx, ty = ziel ? 74 + zufall(ziel, 2) * 24 : 108; px(vx + (tx - vx) * t - 1, 42 + (ty - 42) * t, 3, 4, WEISS); });
      noten(beat, c, 18, 30, 5);
      px(x, 14, 1, 20, GRAU); put(DRILL, x, 37, a, WEISS, 1, 2);
    } },
    { titel: 'HIVE GATE', farben: ['#b58cff', '#54f0a0', '#ff8f4d'], seite: '#173f36', male(beat, G) {
      const [a, b, c] = G.c, hn = bei(HH, beat), cx = 48, cy = 62, w0 = (lage(beat, G.i) - .5) * 6.2;
      for (let i = 0; i < 60; i++) { const w = i / 60 * 6.283; px(cx + Math.cos(w) * 38, cy + Math.sin(w) * 38, 1, 1, GRAU); }
      const platz = k => { const w = k / 12 * 6.283 + hn * .13; return [cx + Math.cos(w) * 33, cy + Math.sin(w) * 33, w]; }, weg = new Set();
      treffer(beat, (d, on) => { const k = Math.floor(zufall(on) * 12), [x, y] = platz(k); weg.add(k); splitter(x, y, d, c, on); });
      for (let k = 0; k < 12; k++) if (!weg.has(k)) { const [x, y] = platz(k); put(hn & 1 ? DRONE : DRONE2, x, y, k % 3 ? b : c, WEISS, 1, 2); }
      let zielw = w0;
      schuesse(beat, (t, on, ziel) => { const p = ziel ? platz(Math.floor(zufall(ziel) * 12)) : null, w = p ? p[2] : (lage(on, G.i) - .5) * 6.2, r = 9 + t * 24; if (ziel) zielw = w; px(cx + Math.cos(w) * r - 1, cy + Math.sin(w) * r - 1, 3, 3, WEISS); px(cx + Math.cos(w) * (r - 4), cy + Math.sin(w) * (r - 4), 2, 2, a, .6); });
      const k = seit(KI, beat); for (let i = 0; i < 24; i++) { const w = i / 24 * 6.283; px(cx + Math.cos(w) * 8, cy + Math.sin(w) * 8, 2, 2, a, .55 + .45 * Math.exp(-k * 3)); }
      for (let q = 0; q < 9; q++) px(cx + Math.cos(zielw) * q - 1, cy + Math.sin(zielw) * q - 1, 3, 3, WEISS, .9);
      noten(beat, b, 16, 100, 0);
    } },
    { titel: 'NIGHT COURIER', farben: ['#4fc3ff', '#ffd23f', '#ff4f6d'], seite: '#1c2f66', male(beat, G) {
      const [a, b, c] = G.c, hn = bei(HH, beat), bahn = i => 24 + i * 16, x = bahn(lage(beat, G.i) * 3);
      px(14, 12, 2, 100, a); px(80, 12, 2, 100, a);
      for (let l = 1; l < 4; l++) for (let i = 0; i < 8; i++) px(16 + l * 16 - 1, 12 + ((i * 13 + hn * 6) % 104), 1, 6, GRAU);
      for (let i = 0; i < 10; i++) { const Y = 12 + ((i * 19 + hn * 6) % 100); px(4 + zufall(i) * 5, Y, 3, 3, b, .4); px(86 + zufall(i, 5) * 5, Y, 3, 3, b, .4); }
      const hin = on => [bahn(Math.floor(zufall(on) * 4)), 34 + zufall(on, 4) * 22];
      treffer(beat, (d, on) => { const [tx, ty] = hin(on); splitter(tx, ty, d, c, on); });
      for (let j = bei(SN, beat) + 1; j < SN.n && SN.on[j] - beat < 2.5; j++) { const [tx, ty] = hin(SN.on[j]), t = SN.on[j] - beat; if (ty - t * 24 < 12) continue; px(tx - 6, ty - t * 24 - 3, 13, 5, c); px(tx - 4, ty - t * 24 - 2, 3, 3, WEISS); px(tx + 2, ty - t * 24 - 2, 3, 3, WEISS); }
      schuesse(beat, (t, on, ziel) => { const vx = bahn(lage(on, G.i) * 3), [tx, ty] = ziel ? hin(ziel) : [vx, 16]; px(vx + (tx - vx) * t - 1, 92 + (ty - 92) * t, 3, 6, WEISS); });
      noten(beat, b, 30, 70, 8);
      put(CAR, x, 99, b, WEISS, 1, 2); px(x - 4, 107, 2, 3 + Math.exp(-seit(KI, beat) * 4) * 4, c, .8); px(x + 3, 107, 2, 3 + Math.exp(-seit(KI, beat) * 4) * 4, c, .8);
    } },
    { titel: 'STAR WELL', farben: ['#ff6ad5', '#6ee7ff', '#fff08a'], seite: '#5a1546', male(beat, G) {
      const [a, b, c] = G.c, hn = bei(HH, beat), cx = 48, cy = 61, w = (lage(beat, G.i) - .5) * 6.2 + 1.57;
      for (let q = 0; q < 5; q++) { const t = ((q + (((hn % 4) + 4) % 4) / 4) / 5), r = 5 + t * t * 44; const m = 10 + q * 7; for (let i = 0; i < m; i++) { const v = i / m * 6.283 + q * .9 + beat * .06 * (q % 2 ? 1 : -1); px(cx + Math.cos(v) * r, cy + Math.sin(v) * r, t > .55 ? 2 : 1, t > .55 ? 2 : 1, a, .15 + t * .6); } }
      const wink = on => Math.floor(zufall(on) * 8) / 8 * 6.283 + .79;
      treffer(beat, (d, on) => splitter(cx + Math.cos(wink(on)) * 17, cy + Math.sin(wink(on)) * 17, d, c, on));
      for (let j = bei(SN, beat) + 1; j < SN.n && SN.on[j] - beat < 2.5; j++) { const t = SN.on[j] - beat, v = wink(SN.on[j]), r = Math.max(5, 17 - t * 6); put(t > 1 ? DRONE2 : DRONE, cx + Math.cos(v) * r, cy + Math.sin(v) * r, b, WEISS, 1, 2); }
      schuesse(beat, (t, on, ziel) => { const v = ziel ? wink(ziel) : (lage(on, G.i) - .5) * 6.2 + 1.57, r = 36 - t * (ziel ? 19 : 30); px(cx + Math.cos(v) * r - 1, cy + Math.sin(v) * r - 1, 3, 3, WEISS); });
      noten(beat, c, 16, 100, 0);
      put(SHIP, cx + Math.cos(w) * 36, cy + Math.sin(w) * 36, c, WEISS, 1, 2);
    } },
  ];

  // frame of every screen: title, score, and below what of the song is playing the game
  const rahmen = (G, beat) => {
    const z = String(Math.floor(G.punkte)).padStart(6, '0'); schrift(z, 25, 3, WEISS, 2, .9);
    const spalten = [['KICK', KI, 2], ['SNARE', SN, 24], ['HATS', HH, 51], ['BASS', BA, 74]];
    for (const [t, s, x] of spalten) { const e = Math.exp(-seit(s, beat) * 3); px(x, 109, t.length * 4 - 1, 2, G.c[1], .2 + .8 * e); schrift(t, x, 112, e > .3 ? WEISS : GRAU); }
  };

  // ---------------------------------------------------------------- the machines
  const canvas = (w, h, mal) => { const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // worn paint: the body colour, scuffs, scratches, rubbed edges and the machine's own stripes
  const lack = (farbe, streif, i) => canvas(256, 512, (g, w, h) => {
    g.fillStyle = farbe; g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    for (let k = 0; k < 3; k++) { g.strokeStyle = streif[k]; g.lineWidth = 18 - k * 5; g.globalAlpha = .85; g.beginPath(); if (i % 2) { g.moveTo(-10, 330 + k * 34); g.bezierCurveTo(90, 300 + k * 34, 120, 120 + k * 34, 270, 90 + k * 34); } else { g.moveTo(-10, 420 - k * 34); g.lineTo(140, 270 - k * 34); g.lineTo(140, 190 - k * 34); g.lineTo(270, 60 - k * 34); } g.stroke(); }
    g.globalAlpha = 1;
    for (let k = 0; k < 2200; k++) { g.fillStyle = k % 3 ? `rgba(0,0,0,${zufall(k, i) * .22})` : `rgba(255,240,220,${zufall(k, i + 1) * .1})`; g.fillRect(zufall(k, 2) * w, zufall(k, 3 + i) * h, 1 + zufall(k, 4) * 3, 1 + zufall(k, 5) * 2); }
    for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(225,215,200,${.08 + zufall(k, 6) * .22})`; g.lineWidth = .7; const x = zufall(k, 7 + i) * w, y = zufall(k, 8 + i) * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (zufall(k, 9) - .5) * 46, y + (zufall(k, 10) - .3) * 30); g.stroke(); }
    for (let k = 0; k < 260; k++) { const rand = k % 4, t = zufall(k, 11 + i), tief = zufall(k, 12) ** 3 * 14; g.fillStyle = `rgba(190,170,150,${.25 + zufall(k, 13) * .5})`; const x = rand === 0 ? tief : rand === 1 ? w - tief : t * w, y = rand === 2 ? h - tief : rand === 3 ? h - tief * 4 : t * h; g.fillRect(x, y, 2 + zufall(k, 14) * 4, 2 + zufall(k, 15) * 5); }
    const grad = g.createLinearGradient(0, h * .7, 0, h); grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
  const weich = canvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const metall = new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: .42, metalness: .85 }), schwarz = new THREE.MeshStandardMaterial({ color: 0x0d0d10, roughness: .55, metalness: .25 });
  const W2 = 1.45;                                                                        // half width of a machine
  // side profile (z towards the player, y up), drawn once and pushed through
  const profil = (dicke) => { const s = new THREE.Shape(); [[-1.35, 0], [1.05, 0], [1.05, 2.5], [1.6, 2.82], [1.5, 3.05], [.75, 3.35], [.42, 5.75], [1.02, 6.05], [1.02, 6.85], [.5, 7.05], [-1.35, 6.6]].forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y));
    const g = new THREE.ExtrudeGeometry(s, { depth: dicke, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 });
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + 1.4) / 3.1, p.getY(i) / 7.1);
    g.rotateY(-Math.PI / 2); return g; };
  const seitenGeo = profil(.16);
  const screenGeo = new THREE.PlaneGeometry(2.5, 3.1, 24, 30);
  { const p = screenGeo.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 1.25, v = p.getY(i) / 1.55; p.setZ(i, .13 * (1 - u * u * .8) * (1 - v * v * .8)); } screenGeo.computeVertexNormals(); }
  const screenMat = i => new THREE.ShaderMaterial({ uniforms: { t: { value: atlas.texture }, o: { value: new THREE.Vector2((i % SP) / SP, i < SP ? .5 : 0) }, k: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 o; uniform float k; varying vec2 vUv;
      void main(){ vec2 c = vUv * 2. - 1.; vec2 u = (c * (1. + .045 * dot(c.yx * c.yx, vec2(1.)))) * .5 + .5;
        float rand = step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.);
        vec2 a = o + clamp(u, .002, .998) * vec2(1. / ${SP}., .5);
        vec3 col = texture2D(t, a).rgb;
        vec3 hof = textureLod(t, a, 3.5).rgb;
        float zeilen = u.y * ${GH}., nah = 1. - smoothstep(.18, .42, fwidth(zeilen));
        col *= 1. - nah * .34 * (.5 + .5 * cos(zeilen * 6.2832));
        float vig = 1. - .38 * pow(length(c) / 1.414, 3.);
        gl_FragColor = vec4((col * .95 + hof * .28 + vec3(.006, .009, .016)) * vig * rand * k, 1.); }` });
  const teil = (g, geom, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geom, mat); m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const kugel = new THREE.SphereGeometry(.17, 20, 14), stab = new THREE.CylinderGeometry(.045, .045, .42, 10), knopf = new THREE.CylinderGeometry(.13, .14, .12, 20), ring = new THREE.TorusGeometry(.16, .035, 8, 24);
  const PLAETZE = [[-10.6, 5.6], [-14.9, 2.8], [-19, -.4], [10.6, 5.6], [14.9, 2.8], [19, -.4]], ORDNUNG = [0, 2, 4, 1, 3, 5];
  A8.cabs = PLAETZE.map(([x, z], n) => {
    const sp = SPIELE[ORDNUNG[n]], c = sp.farben.map(C), g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, 34 - z) * 1.15 + (zufall(n, 8) - .5) * .16; g.scale.setScalar(1.12); group.add(g);
    const paint = new THREE.MeshStandardMaterial({ map: lack(sp.seite, sp.farben, n), roughness: .5, metalness: .22 });
    teil(g, seitenGeo, paint, -W2 + .16, 0, 0); teil(g, seitenGeo, paint, W2, 0, 0);
    const front = new THREE.MeshStandardMaterial({ map: lack(sp.seite, ['#141418', '#141418', '#141418'], n + 7), roughness: .6, metalness: .2 });
    const IW = W2 * 2 - .3;
    teil(g, box(IW, 2.5, .2), front, 0, 1.25, .9); teil(g, box(IW, 6.6, .15), schwarz, 0, 3.3, -1.25); teil(g, box(IW, .15, 1.9), front, 0, 6.82, -.35);
    // screen in a black frame, leaning back
    const sw = new THREE.Group(); sw.position.set(0, 4.55, .5); sw.rotation.x = -.135; g.add(sw);
    teil(sw, box(IW, 3.5, .1), schwarz, 0, 0, -.12);
    const sm = screenMat(n); teil(sw, screenGeo, sm, 0, 0, -.02);
    for (const s of [-1, 1]) teil(sw, box(.13, 3.45, .2), schwarz, s * 1.34, 0, 0);
    teil(sw, box(IW, .15, .2), schwarz, 0, 1.66, 0); teil(sw, box(IW, .15, .2), schwarz, 0, -1.66, 0);
    // lit head sign with the title
    const schild = canvas(512, 128, (h, w, hh) => { const gr = h.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#16101f'); gr.addColorStop(1, sp.seite); h.fillStyle = gr; h.fillRect(0, 0, w, hh);
      h.font = '700 62px Ansage, sans-serif'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.lineWidth = 10; h.strokeStyle = sp.farben[1]; h.strokeText(sp.titel, w / 2, hh / 2 + 3, w - 40); h.fillStyle = '#fff6e4'; h.fillText(sp.titel, w / 2, hh / 2 + 3, w - 40);
      for (let k = 0; k < 500; k++) { h.fillStyle = `rgba(0,0,0,${zufall(k, n) * .3})`; h.fillRect(zufall(k, 1) * w, zufall(k, 2) * hh, 2, 2); } });
    const sg = new THREE.MeshBasicMaterial({ map: schild }); teil(g, new THREE.PlaneGeometry(IW, .74), sg, 0, 6.45, 1.04);
    teil(g, box(IW, .8, .1), schwarz, 0, 6.45, .96);
    // control panel: stick and three buttons
    const pult = new THREE.Group(); pult.position.set(0, 2.66, 1.2); pult.rotation.x = .3; g.add(pult);
    teil(pult, box(IW, .16, .95), schwarz, 0, 0, 0);
    teil(pult, new THREE.CylinderGeometry(.26, .3, .06, 24), metall, -.72, .11, 0);
    const knueppel = new THREE.Group(); knueppel.position.set(-.72, .1, 0); pult.add(knueppel);
    teil(knueppel, stab, metall, 0, .21, 0); teil(knueppel, kugel, new THREE.MeshPhysicalMaterial({ color: c[1], roughness: .22, clearcoat: 1 }), 0, .46, 0);
    const knoepfe = [0, 1, 2].map(k => { const mat = new THREE.MeshStandardMaterial({ color: c[k], roughness: .35, emissive: c[k], emissiveIntensity: .1 }); teil(pult, ring, metall, .18 + k * .42, .09, .12 - k * .12, Math.PI / 2); return teil(pult, knopf, mat, .18 + k * .42, .13, .12 - k * .12); });
    // coin door with two slots, a kick plate and feet
    teil(g, box(1.25, 1.35, .08), metall, 0, 1.25, 1.02);
    for (const s of [-1, 1]) { teil(g, box(.42, .62, .05), schwarz, s * .29, 1.38, 1.07); teil(g, box(.06, .3, .03), new THREE.MeshBasicMaterial({ color: 0xffa23a }), s * .29, 1.44, 1.105); teil(g, box(.24, .12, .06), metall, s * .29, 1.12, 1.1); }
    teil(g, new THREE.CylinderGeometry(.07, .07, .06, 16), metall, 0, .76, 1.08, Math.PI / 2);
    teil(g, box(IW + .1, .34, .24), metall, 0, .17, .95);
    for (const s of [-1, 1]) teil(g, box(.07, 6.9, .07), new THREE.MeshBasicMaterial({ color: c[0].clone().multiplyScalar(.55) }), s * (W2 + .03), 3.45, -1.3);
    // the screen's light on the panel and on the floor
    const licht = (w, h, o) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: weich, color: c[0], transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }));
    const boden = licht(8, 9, .3); boden.rotation.x = -Math.PI / 2; boden.position.set(0, .03, 3.3); g.add(boden);
    const schein = licht(3.6, 1.8, .2); schein.position.set(0, .12, .02); schein.rotation.x = -Math.PI / 2; pult.add(schein);
    const unter = licht(3.2, 1.6, .14); unter.position.set(0, 3.25, 1.05); unter.rotation.x = -1.1; g.add(unter);
    return { g, i: n, sp, c, sm, knueppel, knoepfe, lichter: [boden, schein, unter], punkte: 1200 + Math.floor(zufall(n, 20) * 90) * 50, x0: .5, neig: 0 };
  });
  // Two machines are enough (more take a lot away from the stage): the outermost of each wing stays, a little smaller and further
  // back. The other games live on inside those two: their blocks and ships leave from and return to the machine that is still there.
  A8.cabs[2].g.position.set(-19.4, 0, -3.4); A8.cabs[5].g.position.set(19.4, 0, -3.4);
  for (const i of [2, 5]) A8.cabs[i].g.scale.setScalar(.96);
  for (const i of [0, 1, 3, 4]) { const a = A8.cabs[i].g, b = A8.cabs[i < 3 ? 2 : 5].g; a.visible = false; a.position.copy(b.position); a.rotation.copy(b.rotation); a.scale.copy(b.scale); }

  // ---------------------------------------------------------------- the big moment, once a chapter: in the build-up one machine after the other
  // turns to the same game; on the drop it leaves the screens: the ships fly as blocks over the stage, 16 bars of battle on the beat, then back
  const VOR = 32, KAMPF = 64, WUERFEL = 1600, KANTE = .39;
  const M = A8.lage = { drop: null, kap: '', war: new Set(), n: 0 };
  const flug = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), WUERFEL);
  flug.instanceMatrix.setUsage(THREE.DynamicDrawUsage); flug.frustumCulled = false; flug.visible = false; group.add(flug);
  { const c = new THREE.Color(); for (let i = 0; i < WUERFEL; i++) flug.setColorAt(i, c); }
  const O = new THREE.Object3D(), FA = new THREE.Color(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
  let nw = 0;
  const wuerfel = (x, y, z, k, c, hell = 1, hoch = k, dreh = 0) => { k *= da; hoch *= da; if (nw >= WUERFEL || k <= .01) return; O.position.set(x, y, z); O.scale.set(k, hoch, k); O.rotation.set(0, dreh, 0); O.updateMatrix(); flug.setMatrixAt(nw, O.matrix); flug.setColorAt(nw++, FA.copy(c).multiplyScalar(hell)); };
  const gestalt = (s, p, k, c, c2, hell, dreh = 0) => { const cs = Math.cos(dreh), sn = Math.sin(dreh); for (const q of s) wuerfel(p.x + q[0] * k * cs, p.y - q[1] * k, p.z - q[0] * k * sn, k * .92, q[2] ? c2 : c, hell, k * .92, dreh); };
  const moment = beat => {
    const st = S.st; if (!st?.kapitel) return;
    if (M.drop != null && (beat > M.drop + KAMPF + 2 || (beat < M.drop && st.kapitel.id !== M.kap))) M.drop = null;   // a battle that has begun is played to its end
    if (M.drop == null && window.UMBAU.jetzt === 'orbit' && st.drop && !M.war.has(st.kapitel.id)) {
      const B = (st.drop - 1) * 4, rest = B - beat, ende = st.kapitel.start - 1 + st.kapitel.takte;
      if (rest <= VOR && rest > 8 && st.drop - 1 + KAMPF / 4 <= ende) { M.drop = B; M.kap = st.kapitel.id; M.war.add(M.kap); }
    }
  };
  // test pictures: the drop comes in so many beats
  A8.moment = in_ => { M.drop = Math.ceil((S.beat() + in_) / 4) * 4; M.kap = S.st?.kapitel?.id; };
  // where a point of a machine's screen is, seen from the group
  const ausgang = (m, out) => out.set(0, 4.55 * 1.12, .9).applyAxisAngle(O.up, m.g.rotation.y).add(m.g.position);
  const weich01 = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  // on the way from the screen to the station (q 0 → 1): first straight out towards the players, then up
  const weg = (m, ziel, q, out) => { ausgang(m, V3); const u = 1 - q, ax = V3.x * .9, ay = V3.y + 1.5, az = V3.z + 9; return out.set(u * u * V3.x + 2 * u * q * ax + q * q * ziel.x, u * u * V3.y + 2 * u * q * ay + q * q * ziel.y, u * u * V3.z + 2 * u * q * az + q * q * ziel.z); };
  const PLATZ = new THREE.Vector3();
  // leaving: away into the depth, smaller and smaller, until nothing is left to see
  const abflug = (p, f) => { p.x *= 1 + f * .5; p.y += f * f * 22; p.z -= f * f * 55; return p; };
  const jaegerAn = (i, beat) => { const d = beat - M.drop; return PLATZ.set(-11.5 + i * 4.6 + (lage(beat, i) - .5) * 3 + Math.sin(d * Math.PI / 16 + i) * 1.6, 15.2 + Math.sin(d * Math.PI / 8 + i * 1.7) * .9 + (i % 2) * 1.1, 5.5 + Math.cos(d * Math.PI / 16 + i * 2) * 2); };
  const SPLT = new THREE.Vector3(), scherbeAn = (k, beat) => { const d = beat - M.drop, w = d * Math.PI / 24 * (k % 2 ? 1 : -1) + zufall(k, 41) * 6.28; return SPLT.set(-12 + (k % 6) * 4.8 + Math.cos(w) * 2.2, 20 + (k / 6 | 0) * 2.6 + Math.sin(w * 1.3) * .8, -1 + Math.sin(w) * 3); };
  const gefecht = beat => {
    nw = 0; const d = M.drop == null ? -1 : beat - M.drop;
    flug.visible = d >= 0 && d < KAMPF;
    if (!flug.visible) { flug.count = 0; return; }
    const fort = weich01((d - (KAMPF - 10)) / 9.5), gross = .22 + .78 * weich01(d / 8), kick = Math.exp(-seit(KI, beat) * 4);
    // the shards: burst on the snare, grow back after a bar
    const fehlt = new Map(); for (let i = bei(SN, beat); i >= 0 && beat - SN.on[i] < 4 && SN.on[i] >= M.drop; i--) { const k = Math.floor(zufall(SN.on[i]) * 12); if (!fehlt.has(k)) fehlt.set(k, SN.on[i]); }
    for (let k = 0; k < 12; k++) {
      const m = A8.cabs[k % 6], q = weich01((d - .5 - k * .2) / 6), c = m.c[k % 3], p = abflug(weg(m, scherbeAn(k, beat), q, V1), fort), groesse = KANTE * 1.15 * gross * (1 - fort);
      if (q <= .01) continue;
      const weg_ = fehlt.get(k);
      const neu = weg_ === undefined ? 1 : weich01((beat - weg_ - 2.5) / 1.5);
      if (neu > 0) gestalt((bei(HH, beat) + k) & 1 ? KITE : KITE2, p, groesse * neu, c, WEISS, .85, Math.sin(beat * .4 + k) * .5);
      if (weg_ !== undefined) { const t = beat - weg_; if (t < 1.6) { const s = KITE, weit = 1 + t * 5; for (let j = 0; j < s.length; j++) wuerfel(p.x + s[j][0] * groesse * weit + (zufall(j, k) - .5) * t * 3, p.y - s[j][1] * groesse * weit - t * t * 1.4, p.z + (zufall(j, k + 7) - .5) * t * 4, groesse * (1 - t / 1.6), c, 1.5 - t * .6, groesse * (1 - t / 1.6), t * 3 + j); } }
    }
    // the ships, one out of every machine, and their shots: fired on the kick, there on the snare
    for (let i = 0; i < 6; i++) {
      const m = A8.cabs[i], q = weich01((d - i * .25) / 6); if (q <= .01) continue;
      gestalt(SHIP, abflug(weg(m, jaegerAn(i, beat), q, V1), fort), KANTE * gross * (1 - fort), m.c[0], WEISS, .9 + .35 * kick);
      if (d < 6 || d > KAMPF - 10) continue;
      schuesse(beat, (t, on, ziel) => {
        if (on < M.drop + 6 || on > M.drop + KAMPF - 11) return;
        const start = jaegerAn(i, on); V1.copy(start); const k = ziel ? (Math.floor(zufall(ziel) * 12) + i * 2) % 12 : (i * 2) % 12, z = ziel && i === 0 ? Math.floor(zufall(ziel) * 12) : k;
        V2.copy(scherbeAn(z, ziel || on + 1));
        for (let j = 0; j < 3; j++) { const u = Math.max(0, t - j * .07), a = (1 - j * .3); wuerfel(V1.x + (V2.x - V1.x) * u, V1.y + 1 + (V2.y - V1.y - 1) * u, V1.z + (V2.z - V1.z) * u, KANTE * a, j ? m.c[0] : WEISS, j ? 1.1 : 1.5, KANTE * 2.2 * a); }
      });
    }
    flug.count = nw; flug.instanceMatrix.needsUpdate = true; flug.instanceColor.needsUpdate = true;
  };
  // what a screen shows around the moment
  const gemeinsam = { c: SPIELE[0].farben.map(C), i: 0, sp: SPIELE[0], punkte: 0 };
  const schirm = (m, beat) => {
    const rest = M.drop == null ? 1e9 : M.drop - beat;
    if (rest > VOR - m.i * 4 || rest < -KAMPF) { m.sp.male(beat, m); rahmen(m, beat); if (rest < -KAMPF && rest > -KAMPF - 1.5) px(0, (-KAMPF - rest) / 1.5 * GH, GW, 3, WEISS, .6 * (1 - (-KAMPF - rest) / 1.5)); return; }
    gemeinsam.punkte = m.punkte;
    if (rest > 0) { gemeinsam.sp.male(beat, gemeinsam); rahmen(gemeinsam, beat); const q = (VOR - m.i * 4 - rest) / 1.5; if (q < 1) px(0, q * GH, GW, 3, WEISS, .6 * (1 - q)); return; }
    // the game has left: an empty field until it comes home
    for (let i = 0; i < 30; i++) px(zufall(i, 1) * GW, 14 + (zufall(i, 2) * 92 + beat * (i % 3 + 1) * 4) % 92, 1, 1 + (i % 3), GRAU, .8);
    for (let i = 0; i < 2; i++) { const r = ((beat * .5 + i * .5) % 1) * 30; for (let k = 0; k < 24; k++) px(48 + Math.cos(k / 24 * 6.283) * r, 58 + Math.sin(k / 24 * 6.283) * r, 1, 1, m.c[0], 1 - r / 30); }
    rahmen(m, beat);
  };

  // ---------------------------------------------------------------- running
  let due = 0, vorher = -1e9, kk = 0;
  // test pictures: ARCADE.cam(-1) half near on both wings, cam(i) close on machine i, cam(null) back to the programme
  let blick = null;
  A8.cam = i => { blick = i; };
  const P = new THREE.Vector3(), Z = new THREE.Vector3();
  const halte = () => { if (blick == null) return; if (blick < 0) { P.set(blick === -2 ? -7 : 0, blick === -3 ? 12 : 10, blick === -2 ? 24 : blick === -3 ? 38 : 29); Z.set(blick === -2 ? -13.5 : 0, blick === -3 ? 11 : 3.8, 0); } else { const g = A8.cabs[blick].g; g.updateWorldMatrix(true, false); P.set(1.6, 6.6, 10.5).applyMatrix4(g.matrixWorld); Z.set(0, 4.1, 0).applyMatrix4(g.matrixWorld); } camera.position.copy(P); camera.lookAt(Z); camera.updateMatrixWorld(); };
  let war, da = 1;                                                                       // was the set wanted last frame; size of the block ships while it leaves
  updaters.push((t, dt) => {
    const set = window.UMBAU.sets.orbit, will = window.UMBAU.jetzt === 'orbit';
    A8.k = set?.fertig ? set.k : Math.min(1, Math.max(0, A8.k + (will ? 1 : -1) * dt / (8 * 240 / S.bpm)));
    const k = A8.k * A8.k * (3 - 2 * A8.k); group.visible = k > 0;
    if (war !== undefined && will !== war) window.TAENZER?.weg();                         // their podiums belong to the set that goes
    war = will; da = will ? 1 : Math.min(1, Math.max(0, k * 2 - 1));                      // a running battle shrinks away before the group is hidden
    if (!group.visible) { M.drop = null; return; }
    // the booth front keeps the code here: no games on it
    if (typeof boothGame !== 'undefined') { if (boothGame >= 0) endBoothGame(); BOOTH.start = A.beatCount; }
    group.position.y = .08 - (1 - k) * 9;                                              // they rise out of the deck and stand on its plates (y .08)
    flug.position.y = (1 - k) * 9;                                                        // the ships stay in the air while the machines sink
    const beat = S.beat();
    lies(beat); moment(beat); gefecht(beat + .01 * S.bpm / 60);
    // the moment belongs to the stage: no full screen picture over it
    if (M.drop != null && beat > M.drop - VOR && beat < M.drop + KAMPF && window.ZWISCHEN?.jetzt) window.ZWISCHEN.weg();
    for (const m of A8.cabs) {
      // stick and buttons follow the game
      const x = lage(beat, m.i), v = Math.max(-1, Math.min(1, (x - m.x0) / Math.max(.001, dt) * .8)); m.x0 = x; m.neig += (v - m.neig) * (1 - Math.exp(-dt * 12));
      m.knueppel.rotation.z = -m.neig * .42; m.knueppel.rotation.x = (bei(HH, beat) & 1 ? .08 : -.08);
      const e = [Math.exp(-seit(KI, beat) * 7), Math.exp(-seit(SN, beat) * 7), Math.exp(-seit(HH, beat) * 9)];
      for (let j = 0; j < 3; j++) { const b = m.knoepfe[j]; b.position.y = .13 - .07 * e[j]; b.material.emissiveIntensity = .08 + .5 * e[j]; }
      const p = Math.exp(-seit(KI, beat) * 3);
      m.lichter[0].material.opacity = (.24 + .1 * p) * k; m.lichter[1].material.opacity = .16 + .08 * p; m.lichter[2].material.opacity = .12 + .05 * p;
    }
    // the score grows with every hit, faster when the song has more energy
    if (beat > vorher && beat - vorher < 4) for (let i = bei(SN, beat); i >= 0 && SN.on[i] > vorher; i--) for (const m of A8.cabs) m.punkte += 50 + 10 * Math.round(S.energie * 20);
    vorher = beat;
    const now = performance.now(); if (now < due - 6) return; due = Math.max(due + 1000 / 30, now + 12);
    const t0 = performance.now(), b = beat + .02 * S.bpm / 60;                            // half a picture ahead of the sound
    nr = 0;
    for (const m of A8.cabs) { ox = (m.i % SP) * TW; oy = (m.i / SP | 0) * TH; px(0, 0, GW, GH, GRAU, .045); schirm(m, b); }
    geo.instanceCount = nr; rect.clearUpdateRanges(); col.clearUpdateRanges(); rect.addUpdateRange(0, nr * 4); col.addUpdateRange(0, nr * 4); rect.needsUpdate = col.needsUpdate = true;
    const old = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(atlas); renderer.setClearColor(0x000000, 1); renderer.render(aScene, aCam); renderer.setRenderTarget(old); renderer.autoClear = auto;
    A8.mess.rects = nr; A8.mess.ms.push(performance.now() - t0); if (A8.mess.ms.length > 600) A8.mess.ms.shift();
  });
  // the test camera has the last word over the programme's camera
  requestAnimationFrame(function f() { updaters.push(halte); });
}
