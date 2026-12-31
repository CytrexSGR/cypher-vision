// Cypher Vision · 16u-livecode (classic script, every broadcast): shows that the music is written and played here, not mixed from finished tracks.
// When a pattern of the studio changes, a panel fades in at the lower right for about half a minute: the real Strudel text types itself in, the note that sounds
// right now lights up in it, and below every voice runs as a row of sixteen steps with the playhead. Nothing is invented: /muster (texts) and /schritte (step map).
// Calm: it only fades, the lights decay softly. window.LIVECODE = { an, muster, karte, zeig(strom), aktiv(text, cycle), stimmen(cycle), zeilen(text), klang, name, farbe } for parts that show the same in the world. ?livecode=1 keeps it up.
{
  const W = 800, H = 560, PAD = 26, MONO = '"JetBrains Mono","DejaVu Sans Mono",ui-monospace,monospace', FEST = new URLSearchParams(location.search).has('livecode');
  const FARBE = { 1: '#ff8a5c', 2: '#ffd166', 3: '#5ce1a5', 5: '#6cc6ff', 6: '#c79bff', 7: '#ff8fc7', 9: '#8df0e6', 10: '#f2c14e' };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  cv.style.cssText = `position:absolute;left:auto;right:40px;bottom:36px;width:${W * .88}px;height:${H * .88}px;opacity:0;transition:opacity 1.4s ease;visibility:visible;display:none`;
  (document.getElementById('ansage') || document.body).append(cv);

  // ---- mini-notation: the leaves of a quoted text with their place in the bar -> [{ a, b, von, bis }] (a, b = character range)
  const blaetter = (t, off, cyc) => {
    let i = 0; const out = [];
    const teil = () => {                                                  // one step: leaf, [..], <..>, then its modifiers
      const a = i; let n;
      if (t[i] === '[' || t[i] === '<') { const zu = t[i] === '[' ? ']' : '>', art = t[i++]; n = { art, l: folge(zu) }; i++; }
      else { while (i < t.length && !/[\s\[\]<>,*@!()?]/.test(t[i])) i++; if (i === a) { i++; return null; } n = { art: 'x', a, b: i, still: /^[~\-_.]$/.test(t.slice(a, i)) }; }
      n.w = 1; n.m = 1; n.r = 1;
      for (;;) { const z = /^([*@!])([\d.]+)|^\(\d+,\d+(,\d+)?\)|^\?[\d.]*/.exec(t.slice(i)); if (!z) break; i += z[0].length; if (z[1] === '*') n.m = +z[2]; if (z[1] === '@') n.w = +z[2]; if (z[1] === '!') n.r = +z[2]; }
      return n;
    };
    const folge = zu => { const st = [[]]; while (i < t.length && t[i] !== zu) { if (/\s/.test(t[i])) i++; else if (t[i] === ',') { st.push([]); i++; } else { const n = teil(); if (n) for (let k = 0; k < n.r; k++) st.at(-1).push(n); } } return st; };
    const leg = (st, von, bis, c) => { for (const l of st) { const s = l.reduce((x, n) => x + n.w, 0); let p = von; for (const n of l) { const d = (bis - von) * n.w / s; setz(n, p, p + d, c); p += d; } } };
    const setz = (n, von, bis, c) => { const k = Math.max(1, Math.min(32, Math.round(n.m))), d = (bis - von) / k;
      for (let q = 0; q < k; q++) { const u = von + q * d, v = u + d;
        if (n.art === 'x') { if (!n.still) out.push({ a: off + n.a, b: off + n.b, von: u, bis: v }); }
        else if (n.art === '[') leg(n.l, u, v, c);
        else for (const l of n.l) if (l.length) setz({ ...l[((c % l.length) + l.length) % l.length], m: 1 }, u, v, Math.floor(c / l.length)); } };
    leg(folge('\0'), 0, 1, cyc); return out;
  };
  const aktiv = (text, cyc) => { const r = []; for (const m of text.matchAll(/\b(note|s|n)\("([^"]*)"\)/g)) try { r.push(...blaetter(m[2], m.index + m[1].length + 2, cyc)); } catch (e) {} return r; };

  // ---- the text as lines: one part of a stack per line, long texts wrapped, velocity curves cut short. A line = [{ t, at }] with the place in the original
  const zeilen = text => {
    const st = []; let tiefe = 0, inQ = false, a = 0;
    for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '"') inQ = !inQ; if (inQ) continue; if (c === '(') tiefe++; if (c === ')') tiefe--;
      if (c === ',' && tiefe === 1 && text.startsWith('stack(')) { st.push([a, i + 1]); a = i + 2; } else if (c === '.' && tiefe === 0 && /^\.(velocity|clip|gain|scale)/.test(text.slice(i)) && i - a > 46) { st.push([a, i]); a = i; } }
    st.push([a, text.length]); const N = 58, out = [];
    for (let [x, y] of st) { const t = text.slice(x, y), z = t.indexOf('.velocity("'); let ende = y, rest = '';
      if (z >= 0 && y - (x + z) > 34) { ende = x + z + 26; rest = ' …")'; }
      for (let first = true; x < ende; first = false) { let e = Math.min(ende, x + N - (first ? 0 : 2)); if (e < ende) { const sp = text.lastIndexOf(' ', e); if (sp > x + 20) e = sp + 1; } out.push({ x, e, ein: first ? 0 : 2, rest: e >= ende ? rest : '' }); x = e; } }
    if (out.length > 5) { out.length = 5; out[4].rest = " …"; } return out;
  };

  const NAMEN = { bd: 'kick', sd: 'snare', hh: 'hat', oh: 'open hat', rd: 'ride', sh: 'shaker', cp: 'clap', rim: 'rim', cr: 'crash', lt: 'low tom', mt: 'mid tom', ht: 'high tom', cb: 'cowbell', tb: 'tambourine' };
  const rufname = n => NAMEN[n] || (/^tk-/.test(n) ? 'groove box' : n.replace(/[-_]/g, ' ')).slice(0, 17);
  const holKarte = cyc => { if (kartenTakt !== cyc) { kartenTakt = cyc; fetch('/schritte').then(r => r.json()).then(k => { if (k.stroeme) L.karte = k; }).catch(() => {}); } };
  const L = window.LIVECODE = { an: false, muster: [], karte: null, aktiv, zeilen, name: rufname, farbe: FARBE, zeig: s => { jetzt = null; reihe = [s]; naechste(true); } };
  let jetzt = null, reihe = [], bis = 0, seit = 0, zuletzt = -60, alt = null, glut = new Map(), blatt = [], blattC = -1, kartenTakt = -1;
  const T = () => performance.now() / 1000, MONOBREITE = () => (g.font = `600 21px ${MONO}`, g.measureText('0').width);
  const hoer = n => { const a = window.STREAM?.st?.an; return !a || a.includes(n); };
  const klang = n => { const v = L.karte?.stroeme?.find(s => s.strom === n)?.stimmen || [], hz = Math.min(...v.map(x => x.hz || 1e4));
    return n === 1 ? 'drums' : /^tk-/.test(v[0]?.name || '') ? 'groove box' : hz < 120 ? 'bass' : hz < 1e4 ? 'synth' : 'part'; };
  // the rows of one bar, read from the texts themselves (the studio's own step map leaves swung notes out): one per drum sound, one per tuned stream
  let reihen = null, reihenC = -1;
  const stimmen = cyc => { const out = []; for (const m of L.muster) { if (!hoer(m.strom)) continue; const by = new Map();
      for (const b of aktiv(m.text, cyc)) { const drum = m.strom === 1, n = drum ? m.text.slice(b.a, b.b).split(':')[0] : L.karte?.stroeme?.find(s => s.strom === m.strom)?.stimmen[0]?.name || 'synth'; if (!by.has(n)) by.set(n, Array(16).fill('.')); by.get(n)[Math.min(15, Math.floor(b.von * 16 + .01))] = 'x'; }
      for (const [name, l] of by) out.push({ strom: m.strom, name, raster: l.join('') }); }
    return out.length > 10 ? out.filter(v => v.strom !== 1).slice(0, 6).concat(out.filter(v => v.strom === 1).slice(0, 5)).sort((a, b) => a.strom - b.strom) : out; };
  L.klang = klang; L.stimmen = cyc => (holKarte(cyc), stimmen(cyc));
  const naechste = sofort => {
    const n = reihe.shift(), m = L.muster.find(x => x.strom === n); if (!m) { if (reihe.length) return naechste(sofort); return; }
    jetzt = { ...m, z: zeilen(m.text) }; seit = T() + (L.an ? 0 : .8); bis = seit + 17; blattC = -1; glut = new Map();
    if (!L.an) { L.an = true; cv.style.display = ''; cv.offsetWidth; cv.style.opacity = 1; } };
  const weg = () => { L.an = false; zuletzt = T(); cv.style.opacity = 0; setTimeout(() => { if (!L.an) { cv.style.display = 'none'; jetzt = null; } }, 1500); };

  setInterval(async () => { try {
    const r = await (await fetch('/muster')).json(); if (!Array.isArray(r)) return; L.muster = r.filter(m => /\b(note|s|n)\("/.test(m.text)); reihen = null;
    const neu = new Map(r.map(m => [m.strom, m.text])), anders = alt ? r.filter(m => alt.get(m.strom) !== m.text && hoer(m.strom) && /\b(note|s|n)\("/.test(m.text)).map(m => m.strom) : FEST ? [3, 1, 6] : []; alt = neu;
    // tuned parts first: a changed bass or synth line tells more than a hat
    for (const s of anders.sort((a, b) => (a === 1) - (b === 1) || (a === 2 || a === 10) - (b === 2 || b === 10))) if (!reihe.includes(s)) reihe.push(s);
    reihe = reihe.slice(0, 2);
    const ruhig = (STREAM.st?.kapitel_takt ?? 99) > 10 && !window.NOTEN?.voll;                   // not over the title card of a new chapter
    if (!L.an && reihe.length && ruhig && (FEST || T() - zuletzt > 45)) naechste(); else if (!L.an && T() - zuletzt <= 45) reihe = [];
    if (FEST && !L.an && !reihe.length) reihe = [3, 1, 6];
  } catch (e) {} }, 2000);

  const rund = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const mal = () => {
    const beat = STREAM.beat(), cyc = Math.floor(beat / 4), im = beat / 4 - cyc, now = T(), F = FARBE[jetzt.strom] || '#fff', cw = MONOBREITE();
    if (blattC !== cyc) { blattC = cyc; blatt = aktiv(jetzt.text, cyc); }
    holKarte(cyc);
    for (const b of blatt) if (im >= b.von && im < b.bis) glut.set(b.a, [now, b.b]);
    if (!reihen || reihenC !== cyc) { reihen = stimmen(cyc); reihenC = cyc; } const voices = reihen;
    const hZeile = 30, hKopf = 66, hRaster = voices.length * 17 + (voices.length ? 26 : 0), hoch = hKopf + jetzt.z.length * hZeile + 14 + hRaster + 14, y0 = H - hoch;
    g.clearRect(0, 0, W, H); rund(0, y0, W, hoch, 14); g.fillStyle = 'rgba(12,11,20,.82)'; g.fill(); g.strokeStyle = 'rgba(255,250,242,.16)'; g.lineWidth = 1; g.stroke();
    g.textBaseline = 'middle'; g.fillStyle = F; g.beginPath(); g.arc(PAD + 6, y0 + 33, 6, 0, 7); g.fill();
    g.font = '700 23px Ansage, sans-serif'; g.fillStyle = '#fffaf2'; g.fillText('Written and played live', PAD + 24, y0 + 34); const b = g.measureText('Written and played live').width;
    g.font = '500 20px Ansage, sans-serif'; g.fillStyle = F; g.fillText(klang(jetzt.strom), PAD + 24 + b + 16, y0 + 35);
    g.textAlign = 'right'; g.fillStyle = 'rgba(255,250,242,.6)'; g.fillText('Strudel code, no finished tracks', W - PAD, y0 + 35); g.textAlign = 'left';
    let frei = Math.max(0, (now - seit) * 95), cur = null; g.font = `600 21px ${MONO}`;
    jetzt.z.forEach((z, i) => { const y = y0 + hKopf + i * hZeile + hZeile / 2, t = jetzt.text.slice(z.x, z.e), n = Math.min(t.length, Math.floor(frei)); if (n <= 0 && frei <= 0) return; frei -= t.length; const X = PAD + z.ein * cw;
      for (const [a, [wann, e]] of glut) if (a >= z.x && a < z.x + n) { const k = Math.exp(-(now - wann) * 5); if (k > .03) { g.globalAlpha = k * .55; g.fillStyle = F; rund(X + (a - z.x) * cw - 3, y - 13, (e - a) * cw + 6, 26, 5); g.fill(); g.globalAlpha = 1; } }
      // three quiet tones: words of the language, notes, rests and signs
      for (const m of t.slice(0, n).matchAll(/[a-z]+(?=\()|~(@\d+)?|[a-z]+[#b]?-?\d?(:\d+)?|[\d.]+|\s+|./gi)) { if (/^\s/.test(m[0])) continue; const wort = t[m.index + m[0].length] === '('; g.fillStyle = wort ? '#fffaf2' : /^[a-z]/i.test(m[0]) ? F : 'rgba(255,250,242,.48)'; g.fillText(m[0], X + m.index * cw, y); }
      if (n >= t.length && z.rest) { g.fillStyle = 'rgba(255,250,242,.48)'; g.fillText(z.rest, X + t.length * cw, y); }
      if (frei <= 0) cur = cur || [X + n * cw, y]; });
    if (cur) { g.fillStyle = F; g.fillRect(cur[0] + 2, cur[1] - 12, 11, 24); }
    // every voice of this bar: sixteen steps, the sounding one glows and fades
    const yr = y0 + hKopf + jetzt.z.length * hZeile + 20, x0 = PAD + 128, bw = (W - PAD - x0) / 16, s = im * 16;
    voices.forEach((v, r) => { const y = yr + r * 17, c = FARBE[v.strom] || '#fff', len = v.raster.length, own = v.strom === jetzt.strom; g.font = `${own ? 700 : 500} 14px Ansage, sans-serif`; g.fillStyle = own ? '#fffaf2' : 'rgba(255,250,242,.62)';
      g.fillText(rufname(v.name), PAD, y + 6);
      for (let i = 0; i < 16; i++) { const on = v.raster[Math.floor(i * len / 16)] === 'x', d = s - i, k = on && d >= 0 ? Math.exp(-d * .9) : 0; g.fillStyle = on ? c : 'rgba(255,250,242,.09)'; g.globalAlpha = on ? .5 + .5 * k : 1; rund(x0 + i * bw + 2, y, bw - 4, 11, 3); g.fill(); g.globalAlpha = 1; } });
    if (voices.length) { g.fillStyle = 'rgba(255,250,242,.55)'; g.fillRect(x0 + im * (W - PAD - x0), yr - 5, 2, voices.length * 17 + 4); }
  };
  let letzt = 0;
  updaters.push(() => { if (!jetzt || cv.style.display === 'none') return; const n = performance.now(); if (n - letzt < 30) return; letzt = n;
    if (L.an && window.NOTEN?.voll) weg();                              // a note picture fills the screen and shows the notes itself
    if (L.an && T() > bis) { if (reihe.length) naechste(); else if (FEST) reihe = [3, 1, 6]; else weg(); }
    if (jetzt) mal(); });
}
