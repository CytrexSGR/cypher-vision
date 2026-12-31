// Cypher Vision · 16a-ansage (classic script). The broadcast's typography, a DOM layer above every world.
// One idea: the width of the letters follows the music, slowly. Groove: normal. Break: wide and light. Build: a little narrower
// bar by bar. Drop: heavy. Calm on purpose (a picture where much blinks at once is tiring): slow fades, nothing moves on the beat.
// A new chapter shows its title for 8 bars, then only the card bottom left stays. Before a drop, one short stroke per bar on each
// side of the bottom centre goes out. No boxes: soft corner shade + text shadow.
// ?erklaer (or ANSAGE.erklaer()) shows the explaining lines at once; otherwise every 15 minutes for 20 s.
{
  const css = document.createElement('style');
  css.textContent = `
  @font-face { font-family: Ansage; src: url('assets/fonts/Archivo-VF.ttf'); font-weight: 100 900; font-stretch: 62% 125%; }
  #ansage { position: fixed; left: 0; top: 0; transform-origin: 0 0; z-index: 20; pointer-events: none; overflow: hidden; visibility: hidden;
    font: 500 24px/1.25 Ansage, sans-serif; color: #fffaf2; white-space: nowrap; font-variant-numeric: tabular-nums;
    text-shadow: 0 1px 2px rgba(0,0,0,.85), 0 0 8px rgba(0,0,0,.6), 0 2px 26px rgba(0,0,0,.55); }
  #ansage div, #ansage span, #ansage i { position: absolute; font-style: normal; }
  #ansage .an-shade { z-index: -1; background: radial-gradient(closest-side, rgba(0,0,0,.62), rgba(0,0,0,.34) 55%, transparent); }
  #ansage i { box-shadow: 0 0 6px rgba(0,0,0,.75); }
  #ansage .an-card { left: 0; bottom: 0; width: 700px; height: 170px; }
  .an-name { left: 48px; bottom: 100px; font-size: 48px; line-height: 1; }
  .an-meta { left: 48px; bottom: 68px; font-size: 24px; font-stretch: 100%; letter-spacing: .02em; }
  .an-now { left: 48px; bottom: 34px; font-size: 28px; font-weight: 600; }
  .an-line { left: 48px; bottom: 20px; width: 620px; height: 3px; }
  .an-line i { left: 0; top: 0; height: 3px; }
  .an-title { left: 0; right: 0; top: 330px; height: 420px; }
  #ansage .an-big { position: relative; display: block; text-align: center; line-height: 1; height: 200px; }
  #ansage .an-big span { position: static; display: inline-block; }
  .an-sub { left: 0; right: 0; top: 232px; text-align: center; font-size: 40px; letter-spacing: .06em; word-spacing: .1em; }
  .an-rule { left: 720px; top: 312px; width: 480px; height: 5px; }
  .an-rule i { top: 0; width: 53px; height: 5px; }
  .an-live { right: 48px; top: 36px; text-align: right; font-size: 26px; font-weight: 700; }
  #ansage .an-live span { position: static; display: block; font-weight: 500; font-size: 24px; }
  .an-why { left: 48px; top: 128px; font-size: 30px; line-height: 1.4; }
  .an-count { left: 50%; bottom: 40px; width: 0; height: 28px; }
  .an-count i { left: -1.5px; top: 0; width: 3px; height: 28px; background: #fffaf2; }`;
  document.head.appendChild(css);
  const el = (parent, tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; parent.appendChild(e); return e; };
  const root = el(document.body, 'div'); root.id = 'ansage';
  // shades: no edges, only darker air behind the words
  const shade = (p, style) => { const e = el(p, 'div', 'an-shade'); e.style.cssText = style; return e; };
  const card = el(root, 'div', 'an-card');
  shade(card, 'left:-560px;bottom:-260px;width:1680px;height:640px');
  const name = el(card, 'div', 'an-name'), meta = el(card, 'div', 'an-meta'), now = el(card, 'div', 'an-now'), line = el(card, 'div', 'an-line');
  const track = el(line, 'i'), fill = el(line, 'i'), head = el(line, 'i');
  track.style.cssText = 'width:620px;background:rgba(255,250,242,.38)'; head.style.cssText = 'width:4px;height:15px;top:-6px;background:#fffaf2';
  const marks = Array.from({ length: 24 }, () => el(line, 'i'));
  const title = el(root, 'div', 'an-title');
  shade(title, 'left:-40px;right:-40px;top:-190px;height:720px');
  const big = el(title, 'div', 'an-big'), bigT = el(big, 'span'), sub = el(title, 'div', 'an-sub'), rule = el(title, 'div', 'an-rule');
  const segs = Array.from({ length: 8 }, (_, i) => { const e = el(rule, 'i'); e.style.left = i * 61 + 'px'; return e; });
  shade(root, 'right:-420px;top:-190px;width:960px;height:420px');
  const live = el(root, 'div', 'an-live'), headline = live.appendChild(document.createTextNode('')), clock = el(live, 'span');
  const why = el(root, 'div', 'an-why'); shade(why, 'left:-500px;top:-250px;width:2100px;height:660px');
  const row = () => { const e = el(why, 'div'); e.style.position = 'static'; return e; }, hint = row();   // the chat commands, below the lines
  // the words on the picture come from the configuration (stage.captions); without one they claim nothing
  let cap = { title: 'Cypher Vision', place: '', lines: [] }, minute = 0;
  const words = () => { headline.data = cap.title; minute = 0; for (const e of [...why.children]) if (e !== hint && !e.classList.contains('an-shade')) e.remove();
    for (const text of cap.lines) why.insertBefore(row(), hint).textContent = text; };
  words();
  fetch('/captions').then(r => r.json()).then(c => { if (typeof c.title !== 'string' || !Array.isArray(c.lines)) return; cap = c; words(); }).catch(() => {});
  const count = el(root, 'div', 'an-count'), strokes = Array.from({ length: 32 }, (_, i) => { const e = el(count, 'i'); e.style.transform = `translateX(${(i % 2 ? 1 : -1) * ((i >> 1) + 1) * 15}px)`; return e; });

  // fit what the screen really shows: a kiosk window with a device scale above 1 can be larger than its screen (window.screen: 04-screen.js has its own `screen`)
  const fit = () => { const vw = Math.min(innerWidth, window.screen.width || innerWidth), vh = Math.min(innerHeight, window.screen.height || innerHeight), u = Math.min(vw / 1920, vh / 1080);
    root.style.width = vw / u + 'px'; root.style.height = vh / u + 'px'; root.style.transform = `scale(${u})`; };
  fit(); addEventListener('resize', fit);

  const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  // write a style only when its rounded value changed
  const seen = new Map();
  const set = (e, key, v, fmt) => { let m = seen.get(e); if (!m) seen.set(e, m = {}); if (m[key] !== v) { m[key] = v; e.style[key] = fmt ? fmt(v) : v; } };
  const alpha = (e, a) => { a = Math.round(clamp(a) * 100) / 100; set(e, 'opacity', a); set(e, 'display', a ? '' : 'none'); };
  const alpha2 = (e, a) => set(e, 'opacity', Math.round(clamp(a) * 100) / 100);   // opacity only, keeps the layout
  const cut = (w, g) => `"wdth" ${w}, "wght" ${g}`;
  const type = (e, w, g) => set(e, 'fontVariationSettings', Math.round(w) * 1000 + Math.round(g / 10) * 10, v => cut(Math.floor(v / 1000), v % 1000));

  const S = STREAM, Q = new URLSearchParams(location.search);
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  let kap = null, accent = '', label = '', labelBar = 0, shown = '', shownBar = 0, fontReady = false;
  let w = 100, g = 650, forced = Q.has('erklaer') ? Infinity : 0, whyOn = false, whyA = 0, nMarks = 0;
  const known = new Set();
  S.on('label', text => { label = text; labelBar = S.bar(); });
  document.fonts.load('700 48px Ansage').finally(() => { fontReady = true; kap = null; });

  // largest size at which the widest cut still fits
  const fitText = (e, box, size, max) => { e.style.fontSize = size + 'px'; e.style.fontVariationSettings = cut(box, 800);
    const width = e.offsetWidth; if (width > max) e.style.fontSize = Math.floor(size * max / width) + 'px'; seen.delete(e); };

  const chapter = k => {
    kap = k.id; known.clear(); nMarks = 0; for (const m of marks) m.style.display = 'none';
    let h = 0; for (const c of k.id) h = (h * 31 + c.charCodeAt(0)) % 997;
    accent = `hsl(${h * 67 % 360} 92% 74%)`; fill.style.background = accent; for (const s of segs) s.style.background = accent;
    // only what the source delivers: a chapter without a name has no title and no chapter line
    const about = [k.stil, k.tonart, k.bpm ? `${Math.round(k.bpm * 10) / 10} BPM` : ''].filter(Boolean).join(' · ');
    name.textContent = bigT.textContent = k.name || ''; meta.textContent = sub.textContent = about; line.style.display = k.name ? '' : 'none';
    root.style.visibility = 'visible'; title.style.display = card.style.display = ''; seen.delete(title); seen.delete(card);
    fitText(name, 122, 48, 620); fitText(bigT, 112, 190, 1720);
  };

  // breaks and drops become known about 40 bars ahead; remember them for the chapter line
  const mark = (bar, drop, k) => {
    if (!bar || nMarks >= marks.length) return; const key = bar * 2 + drop; if (known.has(key)) return;
    const f = (bar - k.start) / k.takte; if (f < 0 || f > 1) return;
    known.add(key); const m = marks[nMarks++];
    m.style.cssText = drop ? `left:${f * 620 - 3}px;top:-9px;width:6px;height:12px;background:${accent}` : `left:${f * 620 - 1}px;top:3px;width:3px;height:9px;background:#fffaf2`;
  };

  updaters.push((t, dt) => {
    const st = S.st, k = st?.kapitel; if (!k || !fontReady) return;
    if (k.id !== kap) chapter(k);
    const bar = S.bar(), kt = bar - k.start, d = S.toDrop(), ms = Date.now();

    // the cut of the letters follows the music
    let wTo = 100, gTo = 650;
    if (S.art === 'break') { wTo = 122; gTo = 320; }
    else if (S.art === 'aufbau') { const p = clamp((9 - Math.ceil(d)) / 8); wTo = 104 - 42 * p; gTo = 460 + 360 * p; }
    const hit = bar * 4 - (S._dropBeat ?? -999) - 4;                       // beats since the drop
    if (hit >= 0 && hit < 32) { wTo = 108; gTo = 880; }
    const e = 1 - Math.exp(-dt * 1.2); w += (wTo - w) * e; g += (gTo - g) * e;
    type(name, w, g);

    // chapter title for 8 bars, then the card
    const tA = kt < 0 || !k.name ? 0 : Math.min(kt / .25, 8 - kt);
    alpha(title, ease(tA)); alpha(card, ease(kt - 7.4));
    if (tA > 0) {
      type(bigT, 88 + 24 * ease(kt / 8), 800);
      for (let i = 0; i < 8; i++) alpha2(segs[i], .3 + .7 * ease(kt - i));
    }

    // what is happening; in the last 32 bars it makes room for what comes next
    let want = label;
    const next = st.danach && kt >= k.takte - 32 && bar - labelBar > 4 ? st.danach.name : '';
    if (next) want = next;
    const hand = window.GRIFFE?.zeile; if (hand) want = hand;   // a knob is being turned right now (16g-griffe)
    if (want !== shown) { shown = want; shownBar = bar; now.textContent = next && !hand ? `Next: ${next} · ${st.danach.stil}` : want; fitText(now, 100, 28, 620); }
    alpha2(now, ease(bar - shownBar));

    // chapter line
    const x = Math.round(clamp(kt / k.takte) * 6200) / 10;
    set(fill, 'width', x, v => v + 'px'); set(head, 'transform', x, v => `translateX(${v - 2}px)`);
    mark(st.break, 0, k); mark(st.drop, 1, k);

    // countdown: only while the kick is away
    const counting = S.art !== 'lauf' && d > 0 && d <= 16;
    alpha(count, counting ? ease((16 - d) / 2) * .9 : 0);
    if (counting) for (let i = 0; i < 16; i++) { const on = ease(d - i); alpha2(strokes[i * 2], on * (1 - i / 22)); alpha2(strokes[i * 2 + 1], on * (1 - i / 22)); }

    // clock and the line that explains the show
    const m = Math.floor(ms / 60000); if (m !== minute) { minute = m; clock.textContent = (cap.place ? cap.place + ' ' : '') + time.format(ms); }
    const show = ms < forced || Math.floor(ms / 1000) % 900 < 20;
    if (show && !whyOn) hint.textContent = window.WUENSCHE?.hinweis || '';
    whyOn = show; const any = cap.lines.length || hint.textContent;   // no words, no shade
    whyA = clamp(whyA + (show && any ? dt : -dt) / 3); alpha(why, ease(whyA));
  });
  window.ANSAGE = { erklaer: (s = 20) => { forced = Date.now() + s * 1000; } };
}
