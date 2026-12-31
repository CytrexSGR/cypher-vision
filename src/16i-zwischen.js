// Cypher Vision · 16i-zwischen (classic script). Interludes: for 16 to 32 bars the stage gives way to one full picture, then it returns, best with a drop.
// Two sources in turn: films (own productions, media/film_*.mp4 and voll_*.mp4, changed on bar lines) and flights, which other parts register:
//   ZWISCHEN.reg({ name, stimmung, bau?(), start?(bars), render(renderer, target, t, dt, k), drop?(bar), ende?() })
//     render draws one frame into target (size of the picture) in display colours (sRGB, 0..1); t = seconds since the start, k = 0..1 progress
//   ZWISCHEN.zeig('film' | '<name>'[, bars])  .weg()  .jetzt ('' = stage)  .voll (true while the stage is fully covered: its scene is not drawn then)
// The pass sits before the wishes and the flash guard. ?zwischen=film|<name> shows one at once and keeps it, ?zwischen=aus switches the programme off.
{
  const Q = new URLSearchParams(location.search).get('zwischen') || '', flights = {}, keep = (() => { try { return JSON.parse(localStorage.getItem('zwischen') || '{}'); } catch (e) { return {}; } })();   // what was shown survives a reload, or every restart opens with the same strong clip
  const recent = keep.recent || [], lastF = keep.lastF || [], merk = () => { try { localStorage.setItem('zwischen', JSON.stringify({ recent, lastF, art })); } catch (e) {} };
  let list = [], cur = null, k = 0, next = 0, art = keep.art || (Math.random() < .5 ? 'film' : 'flug');
  const rp = composer.passes[0], sz = renderer.getDrawingBufferSize(new THREE.Vector2()), black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: THREE.UnsignedByteType });
  const load = async () => { try { list = (await (await fetch('media/freigabe.json')).json()).filter(c => /^(film|voll)_/.test(c.datei)); } catch (e) {} }; load(); setInterval(load, 120000);
  const Z = window.ZWISCHEN = { flights, get jetzt() { return cur ? cur.name : ''; }, voll: false, reg(f) { flights[f.name] = f; }, zeig, weg() { if (cur) cur.ende = STREAM.bar(); } };
  const u = { tS: { value: null }, tA: { value: black }, tB: { value: black }, uM: { value: 0 }, uK: { value: 0 }, uT: { value: 0 }, uAsp: { value: sz.x / sz.y }, uB: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tS, tA, tB; uniform float uM, uK, uT, uAsp, uB; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main(){ vec2 c = (vUv - .5) * vec2(uAsp, 1.); float r = length(c), w = n(c * 3. + uT * .1) * .5 + n(c * 9. - uT * .07) * .2;
      vec2 z = (vUv - .5) * (1. - .025 * uB) + .5;                                   // the picture breathes a little with the bass
      float x = smoothstep(0., 1., clamp(uM * 1.8 - w - .1 * r, 0., 1.)); vec3 v = mix(texture2D(tA, z).rgb, texture2D(tB, z).rgb, x);
      v *= 1. - .35 * smoothstep(.55, 1.15, r);
      float o = smoothstep(0., .35, uK * 1.75 - r - w * .45); gl_FragColor = vec4(mix(texture2D(tS, vUv).rgb, v, uK >= 1. ? 1. : uK <= 0. ? 0. : o), 1.); }` });
  class P extends Pass { constructor() { super(); this.q = new FullScreenQuad(mat); this.enabled = false; }
    setSize() { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); rt.setSize(s.x, s.y); u.uAsp.value = s.x / s.y; }
    render(r, write, read) { u.tS.value = read.texture; r.setRenderTarget(this.renderToScreen ? null : write); this.q.render(r); } }
  const pass = new P(); composer.addPass(pass);

  // ---- films: two players take turns, the next clip is loaded and waiting before its bar line comes
  const mk = () => { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; const x = new THREE.VideoTexture(v); x.minFilter = THREE.LinearFilter; x.generateMipmaps = false; return { v, x, c: null }; };
  const PL = [mk(), mk()]; let on = 0, mixTo = 0, change = 0;
  function pick(first) { const st = STREAM.st, want = MOOD(st), sec = b => b * 240 / STREAM.bpm;
    // clips made for one set (field set in the list) only run there and take about half of its turns, the space set shows nothing else
    const set = window.UMBAU?.jetzt || '', own = list.filter(c => c.set && c.set === set && c.datei !== recent[recent.length - 1]);
    if (own.length && (set === 'orbit' || Math.random() < .5)) { const old = c => recent.lastIndexOf(c.datei), c = own.sort((a, b) => old(a) - old(b) || Math.random() - .5)[0]; c._bars = c.dauer >= sec(8) * .8 ? 8 : c.dauer >= sec(4) * .7 ? 4 : 2; recent.push(c.datei); if (recent.length > 24) recent.shift(); merk(); return c; }
    let l = list.filter(c => !recent.includes(c.datei) && !c.set); if (first) { const long = l.filter(c => /^voll/.test(c.datei) || c.staerke >= 5); if (long.length) l = long; }
    l.forEach(c => c._s = (want.includes(c.stimmung) ? 0 : 1) + (5 - (c.staerke || 3)) * .3 + (c.art === 'tunnel' ? -.5 : 0) + (/^voll/.test(c.datei) ? -.4 : 0) + Math.random() * 1.1); const c = l.sort((a, b) => a._s - b._s)[0]; if (!c) return null;
    c._bars = c.dauer >= sec(16) * .8 ? 16 : c.dauer >= sec(8) * .8 ? 8 : c.dauer >= sec(4) * .7 ? 4 : 2; recent.push(c.datei); if (recent.length > Math.min(24, list.length * .6)) recent.shift(); merk(); return c; }
  const MOOD = st => { const s = String(st?.kapitel?.stil || '').toLowerCase(); return /dub|deep|liquid|ambient/.test(s) ? ['liquid', 'night', 'dub'] : /techno|hard|schranz|acid/.test(s) ? ['machine', 'hypno'] : /jungle|drum/.test(s) ? ['jungle', 'hypno', 'night'] : ['sun', 'hypno', 'liquid']; };
  function lade(p, c) { p.c = c; if (!c) return; p.v.src = 'media/' + c.datei; p.v.playbackRate = Math.min(1, Math.max(.7, c.dauer / (c._bars * 240 / STREAM.bpm))); p.v.play().catch(() => {}); }
  const film = { name: 'film', start() { on = 0; mixTo = 0; u.uM.value = 0; const c = pick(true); lade(PL[0], c); change = 0; lade(PL[1], pick()); },
    bereit: () => PL[0].v.readyState >= 3,
    frame(dt) { const b = STREAM.bar(); if (!change) change = Math.floor(b) + PL[0].c._bars;
      if (b >= change && PL[1 - on].v.readyState >= 3) { on = 1 - on; mixTo = on; change = Math.floor(b) + (PL[on].c?._bars || 4); const o = PL[1 - on]; setTimeout(() => { if (cur === film && mixTo === on) lade(o, pick()); }, 1500 * 240 / STREAM.bpm / 2 + 500); }
      u.uM.value += Math.sign(mixTo - u.uM.value) * Math.min(Math.abs(mixTo - u.uM.value), dt * STREAM.bpm / 240);   // one bar
      u.tA.value = PL[0].x; u.tB.value = PL[1].x; },
    stopp() { for (const p of PL) { p.v.pause(); p.v.removeAttribute('src'); p.v.load(); } } };

  // ---- the running interlude
  async function zeig(name, bars = 32) { if (cur) return false; const f = name === 'film' ? film : flights[name]; if (!f) return false;
    if (f === film) { if (list.length < 4) await load(); if (list.length < 4) return false; f.start(); } else { try { if (!f._da) { await f.bau?.(); f._da = true; } f.start?.(bars); } catch (e) { console.error('zwischen', e); return false; } u.tA.value = rt.texture; u.uM.value = 0; }
    bars = f.takte || bars; cur = f; cur.t = 0; cur.wart = 0; const b = STREAM.bar(); cur.von = b; cur.ende = b + bars;     // f.takte: a short one
    const d = STREAM.toDrop(); if (d > 12 && d < bars + 12) cur.ende = b + d;      // the stage returns with the drop
    if ((Q && Q !== 'aus') || f.fest) cur.ende = Infinity; return true; }
  STREAM.on('drop', b => cur?.drop?.(b));
  STREAM.on('phrase', b => { if (Q || cur || !STREAM.st?.kapitel) return; const st = STREAM.st, left = st.kapitel.takte - st.kapitel_takt;
    if (!next) next = b + 24; if (b < next || st.kapitel_takt < 24 || left < 40 || (window.TAENZER?.form && TAENZER.form !== '')) return;
    const names = Object.keys(flights).filter(n => !lastF.includes(n)); let w = art === 'flug' && names.length ? names[Math.random() * names.length | 0] : 'film';
    if (w !== 'film') { lastF.push(w); if (lastF.length > Object.keys(flights).length / 2) lastF.shift(); } art = art === 'film' ? 'flug' : 'film'; merk();
    zeig(w, 24 + 8 * (Math.random() * 2 | 0)); next = b + 96 + 8 * (Math.random() * 4 | 0); });
  if (Q && Q !== 'aus') { const i = setInterval(async () => { if (STREAM.st && (Q === 'film' || flights[Q]) && await zeig(Q, 9999)) clearInterval(i); }, 500); }
  updaters.push((t, dt) => {
    if (!cur) return; const b = STREAM.bar(), beat = STREAM.bpm / 240 * dt;       // bars in this frame
    const ready = !cur.bereit || cur.bereit(); if (!ready && k === 0) { cur.wart += dt; if (cur.wart > 12) { if (cur === film) film.stopp(); else cur.ende_?.(); cur = null; } return; }
    k = Math.max(0, Math.min(1, k + (b < cur.ende - 1 ? beat / 2 : -beat)));       // in over two bars, back within one, there on the line
    u.uK.value = k; u.uT.value = t; u.uB.value += ((window.A?.bass || 0) - u.uB.value) * Math.min(1, dt * 6); cur.t += dt;
    const was = Z.voll; Z.voll = k >= 1; if (was !== Z.voll) { rp.enabled = bloom.enabled = !Z.voll; renderer.resetState(); }
    pass.enabled = k > 0; 
    if (cur === film) film.frame(dt); else { const old = renderer.getRenderTarget(); try { cur.render(renderer, rt, cur.t, dt, Math.min(1, (b - cur.von) / Math.max(1, cur.ende - cur.von))); } catch (e) { console.error('flug', e); cur.ende = b; } renderer.setRenderTarget(old); }
    if (b >= cur.ende - 1 && k <= 0) { if (cur === film) film.stopp(); else cur.ende_?.(); pass.enabled = false; Z.voll = false; rp.enabled = bloom.enabled = true; cur = null; renderer.resetState(); }
  });
}
