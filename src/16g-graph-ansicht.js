// Cypher Vision · 16g-graph-ansicht (classic script, every broadcast): the running music graph made visible. GRAPH.ansicht(canvas) paints sources on
// the left, targets on the right and light running along the wires. Viewers see it rarely (every 6 to 8 minutes for 20 s), in the look of the code
// panel (16u-livecode) and never beside it: it takes the free time right after that panel has left. ?graph=1 keeps it on screen.
{
  const G = window.GRAPH, W = 800, BW = 168, BH = 30, PAD = 22, KOPF = 62, ZEILE = 40;
  const FARBE = { kick: '#ff8a5c', snare: '#ff8fc7', hat: '#f2c14e', perc: '#ffd166', bass: '#5ce1a5', chord: '#c79bff', synth: '#6cc6ff', box: '#ffd166' };
  const STIMME = { kick: 'Kick', snare: 'Snare', hat: 'Hi-hat', perc: 'Percussion', bass: 'Bass', chord: 'Chords', synth: 'Synth', box: 'Groove box' };
  const ART = { takt: 'Bar clock', beat: 'Beat clock', phrase: 'Phrase', abschnitt: 'Song sections', drop: 'Next drop', energie: 'Energy', pegel: 'Level', tonart: 'Key', farbe: 'Colour', konst: 'Constant',
    huellkurve: 'envelope', glaetten: 'smooth', bereich: 'range', kurve: 'curve', verzoegern: 'delay', vorlauf: 'look ahead', teiler: 'every nth', tor: 'gate', zufall: 'random', mischen: 'mix', halten: 'hold', begrenzen: 'limit', klaviatur: 'keyboard', welle: 'wave' };
  const titel = n => n.art === 'stimme' ? STIMME[n.stimme] : n.art === 'ziel' ? G.ZIELE.get(n.ziel)?.name || n.ziel.split('.').pop() : ART[n.art] || n.art;

  // ---- layout: columns by the longest way from a source, targets in the last one, rows ordered after what feeds them
  const lage = g => {
    const knoten = new Map(g.j.knoten.map(n => [n.id, { n, id: n.id, ein: [], sp: 0, glut: 0, farbe: n.art === 'stimme' ? FARBE[n.stimme] : null }]));
    const kanten = (g.j.kanten || []).map(e => ({ von: e.von, a: knoten.get(e.von.split('.')[0]), b: knoten.get(e.nach.split('.')[0]), alt: 0, punkte: [] }));
    for (const e of kanten) e.b.ein.push(e.a);
    for (let i = 0; i < knoten.size; i++) for (const e of kanten) if (e.b.sp < e.a.sp + 1) e.b.sp = e.a.sp + 1;
    const n = Math.max(1, ...[...knoten.values()].map(k => k.sp)) + 1, spalten = Array.from({ length: n }, () => []);
    for (const k of knoten.values()) { if (k.n.art === 'ziel') k.sp = n - 1; k.farbe ||= k.ein[0]?.farbe; spalten[k.sp].push(k); }
    const rows = Math.max(...spalten.map(s => s.length)), H = KOPF + rows * ZEILE + 14;
    spalten.forEach((s, i) => {
      if (i) s.sort((a, b) => mitte(a) - mitte(b));
      s.forEach((k, r) => { k.farbe ||= k.ein[0]?.farbe || '#ff8fc7'; k.x = PAD + i * (W - 2 * PAD - BW) / (n - 1); k.y = KOPF + (r + .5) * (H - KOPF - 14) / s.length - BH / 2; });
    });
    return { g, knoten: [...knoten.values()], kanten, H };
  };
  const mitte = k => k.ein.length ? k.ein.reduce((s, q) => s + q.y, 0) / k.ein.length : 0;

  // what a wire or a node carries right now: a single value, or the strongest place of a field
  const wert = (g, von) => { const s = g.aus.get(von); if (s) return Math.min(1, Math.abs(s.v)); const f = g.felder.get(von); let m = 0; if (f) for (let i = 0; i < f.length; i++) if (f[i] > m) m = f[i]; return m; };

  const stand = new WeakMap();
  // call it every frame (dt in seconds, else the clock is read): the wires are sampled each time, one-frame triggers included; painting 30 times a second
  G.ansicht = (cv, dt) => {
    const g = G.aktuell; if (!g) return false;
    let s = stand.get(cv); const jetzt = performance.now() / 1000;
    if (!s || s.g !== g) { s = { ...lage(g), t: jetzt, seit: 1 }; stand.set(cv, s); cv.width = W; cv.height = s.H; }
    const d = Math.min(.1, Math.max(0, dt ?? jetzt - s.t)), ab = Math.exp(-d * 4); s.t = jetzt;
    for (const k of s.knoten) k.glut *= ab;
    for (const e of s.kanten) {                                        // every rise on a wire sends a dot of light along it
      const v = wert(g, e.von); if (v > e.alt + .12 && e.punkte.length < 6) e.punkte.push({ u: 0, v }); e.alt = v;
      if (v > e.a.glut) e.a.glut = v;
      for (const p of e.punkte) p.u += d / .4;
      while (e.punkte.length && e.punkte[0].u >= 1) e.punkte.shift();
    }
    for (const k of s.knoten) if (k.n.art === 'ziel') { const z = G.ZIELE.get(k.n.ziel); if (z) for (let i = 0; i < z.n; i++) { const v = (z.v[i] - z.min) / (z.max - z.min || 1); if (v > k.glut) k.glut = Math.min(1, v); } }
    if ((s.seit += d) >= .03) { s.seit = 0; male(cv.getContext('2d'), s); }
    return true;
  };

  const male = (x, s) => {
    x.clearRect(0, 0, W, s.H); x.beginPath(); x.roundRect(0, 0, W, s.H, 14); x.fillStyle = 'rgba(12,11,20,.82)'; x.fill(); x.strokeStyle = 'rgba(255,250,242,.16)'; x.lineWidth = 1; x.stroke();
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 23px Ansage, sans-serif'; x.fillStyle = '#fffaf2'; x.fillText('The notes move this world', PAD + 4, 32);
    x.textAlign = 'right'; x.font = '500 18px Ansage, sans-serif'; x.fillStyle = 'rgba(255,250,242,.6)'; x.fillText('from the code to the stage, live', W - PAD, 33);
    for (const e of s.kanten) {
      const ax = e.a.x + BW, ay = e.a.y + BH / 2, bx = e.b.x, by = e.b.y + BH / 2, m = (ax + bx) / 2;
      x.globalAlpha = .28; x.strokeStyle = e.a.farbe; x.lineWidth = 2; x.beginPath(); x.moveTo(ax, ay); x.bezierCurveTo(m, ay, m, by, bx, by); x.stroke();
      x.fillStyle = e.a.farbe;
      for (const p of e.punkte) { const u = p.u, w = 1 - u, px = w * w * w * ax + 3 * w * w * u * m + 3 * w * u * u * m + u * u * u * bx, py = w * w * w * ay + 3 * w * w * u * ay + 3 * w * u * u * by + u * u * u * by;
        x.globalAlpha = .22 * p.v; x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill(); x.globalAlpha = .35 + .65 * p.v; x.beginPath(); x.arc(px, py, 3.5, 0, 7); x.fill(); }
    }
    x.textAlign = 'center'; x.font = '600 17px Ansage, sans-serif';
    for (const k of s.knoten) {
      x.beginPath(); x.roundRect(k.x, k.y, BW, BH, 8); x.globalAlpha = 1; x.fillStyle = 'rgb(24,22,36)'; x.fill();
      x.globalAlpha = .1 + .4 * k.glut; x.fillStyle = k.farbe; x.fill(); x.globalAlpha = .4 + .5 * k.glut; x.strokeStyle = k.farbe; x.lineWidth = 1.5; x.stroke();
      x.globalAlpha = 1; x.fillStyle = '#fffaf2'; x.fillText(titel(k.n), k.x + BW / 2, k.y + BH / 2 + 1);
    }
    x.globalAlpha = 1; x.textAlign = 'left';
  };

  // ---- the rare showing for the viewers
  const FEST = new URLSearchParams(location.search).get('graph') === '1', T = () => performance.now() / 1000;
  const cv = document.createElement('canvas'); cv.id = 'graph-ansicht';
  cv.style.cssText = 'position:absolute;right:40px;bottom:36px;width:704px;opacity:0;transition:opacity 1.4s ease;display:none';
  (document.getElementById('ansage') || document.body).append(cv);
  const pause = () => 360 + Math.random() * 120;
  let faellig = T() + pause(), an = false, bis = 0, codeWar = false, codeWeg = -1e9;
  const weg = sofort => { an = false; cv.style.opacity = 0; if (sofort) cv.style.display = 'none'; else setTimeout(() => { if (!an) cv.style.display = 'none'; }, 1500); };
  updaters.push((t, dt) => {
    const now = T(), code = !!window.LIVECODE?.an;
    if (codeWar && !code) codeWeg = now; codeWar = code;
    if (an && code) { weg(true); return; }                             // never beside the code panel
    if (an && !FEST && now > bis) { weg(); return; }
    if (!an) {
      if (code || !G.aktuell) return;
      // the code panel stays away for 45 s after it has left: that gap is ours; without one for a minute past due, go anyway
      const frei = FEST || (now >= faellig && (window.STREAM?.st?.kapitel_takt ?? 99) > 10 && (now - codeWeg > 2 && now - codeWeg < 20 || now > faellig + 90));
      if (!frei) return;
      an = true; bis = now + 20; faellig = now + pause(); cv.style.display = ''; cv.offsetWidth; cv.style.opacity = 1;
    }
    G.ansicht(cv, dt);
  });
}
