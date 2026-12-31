// Cypher Vision · 16e-taenzer (classic script, loaded before the title card; the broadcast shows the island only). Filmed dancers cut out on black
// (media/tanz_*.mp4, grids in media/tanz.json) come on clearly lit, in their own colours, their beats on the studio's beats, each time in another formation:
//   holo (beside the booth) · wand (on the LED wall) · riese (a giant in the clouds behind the island) · crew (three in a wedge) · ring (six around the stage)
//   TAENZER.an (false = nobody comes)  zeig(n[, bars, {form}]) now  weg() dissolve out  plaetze [{pos: feet, h: frame height, rotY}] of the holograms
//   wand (true while dancers are on the LED wall)  tex(i) video texture of the i-th dancer or null  form current formation or ''
//   stats() / statsNeu()  measured distance between clip beats and studio beats in ms (from the frames actually presented)
// ?tanz=<dir>/ takes tanz.json and the clips from another folder (tests), ?tanzen=<n> brings n dancers at once and keeps them, ?form=<name> fixes the formation.
if (WELT === 'insel') {
  const Q = new URLSearchParams(location.search), BASE = Q.get('tanz') || 'media/', WANT = +Q.get('tanzen') || 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mod = (x, m) => ((x % m) + m) % m;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // every dancer has ground of its own: h = height of the figure, r = radius of its platform; two stand beside the speakers, the others on
  // small islands floating around the stage
  const side = x => ({ pos: V(x, 2.1, 5), h: 8.6, r: 3.6, rotY: -Math.sign(x) * .18 });
  const stats = [];   // ring of measured errors
  const pre = window.TAENZER || {};   // places another part may have set before
  const T = window.TAENZER = { an: true, wand: false, plaetze: pre.plaetze || [side(-15), side(15)], zeig, weg, get form() { return ev?.form || ''; },
    tex: i => ev?.slots[i]?.tex || null,
    statsNeu: () => { stats.length = 0; seeks = 0; },
    stats: () => { const a = stats.map(Math.abs).sort((x, y) => x - y); return { n: a.length, median_ms: a.length ? +a[a.length >> 1].toFixed(1) : null,
      p95_ms: a.length ? +a[Math.floor(a.length * .95)].toFixed(1) : null, max_ms: a.length ? +a[a.length - 1].toFixed(1) : null, seeks,
      form: ev?.form || '', tanzen: ev ? ev.slots.map(s => ({ clip: s.clip.datei, studio_je_clipbeat: s.n, rate: +(s.v.playbackRate).toFixed(3), takt_bereit: s.ready })) : [], videos: live.size, clips: clips.size }; } };

  // ---------------------------------------------------------------- the clips
  const clips = new Map(), recent = [], LANG_SEKUNDEN = 10.9, LANG_SCHLAEGE = 17;
  const poll = async () => { try { const r = await fetch(BASE + 'tanz.json'); if (!r.ok) return;
      // only long recordings: a short clip goes round so often that it reads as chopped
      const list = (await r.json()).filter(c => c?.datei && c.beats?.length >= LANG_SCHLAEGE && (c.dauer ?? c.beats.at(-1)) >= LANG_SEKUNDEN), named = new Set(list.map(c => c.datei));
      for (const k of clips.keys()) if (!named.has(k)) clips.delete(k);
      // a clip that failed to load gets a fresh entry here: files are still being written and moved while we run
      for (const c of list) {
        const d = c.beats.slice(1).map((b, i) => b - c.beats[i]).sort((a, b) => a - b);
        clips.set(c.datei, { ...c, pt: d[d.length >> 1] }); } } catch (e) {} };
  poll(); setInterval(poll, 300000);
  // studio beats per clip beat, whichever keeps the clip nearest to its own speed; null if it would have to run too slow or too fast
  const fit = (c, bpm) => { const po = 60 / bpm, n = [.5, 1, 2].sort((a, b) => Math.abs(Math.log(c.pt / (a * po))) - Math.abs(Math.log(c.pt / (b * po))))[0];
    const rate = c.pt / (n * po); return rate >= .6 && rate <= 1.6 ? { n, rate } : null; };
  const energyOf = c => typeof c.energie === 'number' ? c.energie : ({ ruhig: .2, low: .2, mittel: .5, mid: .5, hoch: .9, high: .9 })[c.energie] ?? .5;
  function pick(count, calm, whole) {
    const all = [...clips.values()].filter(c => !c.broken && fit(c, STREAM.bpm) && (!whole || c.ganz !== false && (!c.breit || whole === 'riese')));   // whole = formation: feet in the picture, groups only where the platform is wide enough
    // never the same clip twice within six; with fewer than six clips to choose from, as far apart as the pool allows
    const block = new Set(recent.slice(-Math.max(0, Math.min(5, all.length - count))));
    const free = all.filter(c => !block.has(c.datei));
    free.forEach(c => c._s = Math.abs(Math.log(fit(c, STREAM.bpm).rate)) + Math.random() * .5 + Math.abs(energyOf(c) - (calm ? 0 : .85)) * (calm ? 1.5 : .4));
    return free.sort((a, b) => a._s - b._s).slice(0, count);
  }

  // ---------------------------------------------------------------- one playing clip (at most 4 decode at once)
  const live = new Set(), ghosts = [];   // ghost buffers are made once and reused
  const beatAt = ms => STREAM.beat() + (ms - performance.now()) * STREAM.bpm / 60000;
  const timeAt = (s, beat) => { const c = mod((beat - s.anchor) / s.n, s.K), i = Math.min(s.K - 1, Math.floor(c)), b = s.clip.beats;
    return b[i] + (c - i) * (b[i + 1] - b[i]); };
  function setGrid(s, n) {
    const b = s.clip.beats, dur = s.v.duration || s.clip.dauer; let K = b.length - 1; while (K > 1 && b[K] > dur - .04) K--;
    const bar = Math.round(4 / n), half = n < 1 ? 2 : 1;      // loop over whole bars when the clip is long enough
    s.n = n; s.K = K >= bar ? K - K % bar : Math.max(1, K - K % half);
    s.bpm = STREAM.bpm;
  }
  function load(clip) {
    if (live.size >= 4) return null;
    const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' });
    let g = ghosts.find(x => !x.used);
    if (!g) { const rt = () => new THREE.WebGLRenderTarget(640, 360, { depthBuffer: false }); ghosts.push(g = { a: rt(), b: rt(), h: rt(), m: rt() }); }
    g.used = true;
    const s = { clip, v, g, fresh: true, pres: 0, out: false, ready: false, x: 1, lat: .02, go: null, hold: 0, last: null, n: 1, K: 1, anchor: 0 };
    live.add(s);
    v.onerror = () => { clip.broken = true; release(s); };
    v.onloadedmetadata = () => {
      const f = fit(clip, STREAM.bpm); if (!f) return release(s);
      setGrid(s, f.n); s.anchor = Math.floor(STREAM.beat() / 4) * 4;        // clip beat 0 on a downbeat
      s.tex = new THREE.VideoTexture(v);
      s.v.playbackRate = f.rate; seek(s);
      const frame = (now, md) => { if (!live.has(s)) return; onFrame(s, md.mediaTime, md.expectedDisplayTime); v.requestVideoFrameCallback(frame); };
      v.requestVideoFrameCallback(frame);
    };
    // the whole clip into memory first: the stream server answers no range requests, so a video loaded from its address cannot seek
    fetch(BASE + encodeURIComponent(clip.datei)).then(r => r.ok ? r.blob() : Promise.reject(r.status))
      .then(x => { if (live.has(s)) v.src = s.url = URL.createObjectURL(x); }).catch(() => { clip.broken = true; release(s); });
    return s;
  }
  function release(s) {
    if (!live.delete(s)) return;
    s.v.onerror = s.v.onloadedmetadata = null; s.v.pause(); s.v.removeAttribute('src'); s.v.load(); if (s.url) URL.revokeObjectURL(s.url); s.tex?.dispose(); s.g.used = false;
    if (ev) { ev.slots = ev.slots.filter(x => x !== s); if (!ev.slots.length) ev = null; }
  }
  let seeks = 0;
  // a seek takes as long as it takes: go a little ahead, wait there paused and start when the studio arrives (release() in the updater)
  function seek(s) { const beat = STREAM.beat() + .16 * STREAM.bpm / 60; s.go = beat; s.last = null; s.v.pause(); s.v.currentTime = timeAt(s, beat); }
  function start(s) {
    if (s.go === null || s.v.seeking || beatAt(performance.now() + s.lat * 1000) < s.go) return;
    s.go = null; s.hold = performance.now() + 200; s.seeked = true; s.v.play().catch(() => {});
  }
  // every presented frame: compare it with where the studio is, correct by rate, seek only above 80 ms
  function onFrame(s, mt, at) {
    s.ready = true;
    if (s.v.seeking || s.go !== null) return;
    const b = s.clip.beats, end = b[s.K], L = end - b[0], po = 60 / STREAM.bpm;
    const err = mod(mt - timeAt(s, beatAt(at)) + L / 2, L) - L / 2;     // seconds of clip time, positive: clip is ahead
    const i = Math.max(0, b.findIndex(x => x > mt) - 1), local = (b[Math.min(i, s.K - 1) + 1] - b[Math.min(i, s.K - 1)]) / (s.n * po);
    if (s.last && s.pres > .15 && mt > s.last.mt && mt - s.last.mt < .2) {   // a clip beat went by between two frames: measure it
      for (let k = 0; k <= s.K; k++) if (b[k] > s.last.mt && b[k] <= mt) {
        const when = s.last.at + (b[k] - s.last.mt) / (mt - s.last.mt) * (at - s.last.at), P = s.K * s.n;
        const off = mod(beatAt(when) - s.anchor - k * s.n + P / 2, P) - P / 2;
        stats.push(off * po * 1000); if (stats.length > 4000) stats.shift();
      }
    }
    s.last = { mt, at };
    const now = performance.now();
    if (s.seeked) { s.seeked = false; if (Math.abs(err) < .2) s.lat = Math.min(.15, Math.max(0, s.lat - err * .5)); }   // how long play() takes to show a frame
    if (mt >= end - .012 || mt < b[0] - .12) { seeks++; halten(s); return seek(s); }         // loop: back to the first beat
    if (Math.abs(err) / local > .08 && now > s.hold) { seeks++; halten(s); return seek(s); }
    const want = Math.min(1.75, Math.max(.55, local * (1 - Math.max(-.2, Math.min(.2, err * 4)))));
    if (Math.abs(s.v.playbackRate - want) > .004) s.v.playbackRate = want;
  }
  // tempo change or new chapter: choose the grid again, stay near the present pose
  function relock(s) {
    const f = fit(s.clip, STREAM.bpm); if (!f) { s.out = true; s.bpm = STREAM.bpm; return; }
    const b = s.clip.beats, t = s.v.currentTime; let i = 0; while (i < s.K - 1 && b[i + 1] <= t) i++;
    const c = i + (t - b[i]) / (b[i + 1] - b[i]);
    setGrid(s, f.n); const step = Math.max(1, f.n);
    s.anchor = Math.round((STREAM.beat() - c * f.n) / step) * step; s.last = null;
  }

  // ---------------------------------------------------------------- the jump back: no second decoder, so the last picture is kept and
  // gives way to the new one tile by tile over BLENDE seconds
  const BLENDE = .45;
  const blendMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uAlt: { value: null }, uNeu: { value: null }, uX: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D uAlt, uNeu; uniform float uX; varying vec2 vUv;
      void main(){ float h = fract(sin(dot(floor(vUv * vec2(82., 46.)), vec2(12.9898, 78.233))) * 43758.5453);
        gl_FragColor = h < uX ? texture2D(uNeu, vUv) : texture2D(uAlt, vUv); }` });
  const blendQuad = new FullScreenQuad(blendMat);
  const mische = (alt, neu, x, ziel) => { blendMat.uniforms.uAlt.value = alt; blendMat.uniforms.uNeu.value = neu; blendMat.uniforms.uX.value = x;
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(ziel); blendQuad.render(renderer); renderer.setRenderTarget(was); };
  const bild = s => s.x < 1 ? s.g.m.texture : s.tex;
  function halten(s) { if (!s.tex) return; const alt = bild(s); mische(alt, alt, 1, s.g.h); s.x = 0; mische(s.g.h.texture, s.tex, 0, s.g.m); }

  // ---------------------------------------------------------------- events: who comes when, in bars of the studio
  let ev = null, nextBar = null, seenBar = 0, chapter = null, lastForm = '';
  const barNow = () => STREAM.bar();
  const COUNT = { holo: [1, 2], wand: [1, 3], riese: [1, 1], crew: [3, 3], ring: [1, 1] };
  function zeig(n = 0, bars = 0, o = {}) {
    if (ev) [...ev.slots].forEach(release);
    const names = Object.keys(COUNT).filter(f => f !== lastForm);
    const form = o.form || Q.get('form') || names[Math.floor(Math.random() * names.length)];
    const [lo, hi] = COUNT[form] || COUNT.holo;
    const chosen = pick(Math.max(lo, Math.min(hi, n || Math.floor(rnd(lo, hi + 1)))), o.calm, form === 'wand' ? '' : form), slots = chosen.map(load).filter(Boolean);
    if (!slots.length) return 0;
    for (const c of chosen) recent.push(c.datei); recent.splice(0, recent.length - 8);
    const len = bars || 8 * Math.floor(rnd(2, 5));          // 16, 24 or 32 bars
    slots.forEach((s, i) => s.platz = i);
    ev = { slots, n0: slots.length, form, end: barNow() + len, calm: !!o.calm, keep: !!o.keep, side: [-1, 0, 1][Math.floor(Math.random() * 3)] };
    lastForm = form; nextBar = ev.end + rnd(32, 64);
    return slots.length;
  }
  function weg() { if (ev) { ev.slots.forEach(s => s.out = true); ev.keep = false; nextBar = Math.max(nextBar ?? 0, barNow() + rnd(32, 64)); } }
  const due = () => T.an && !window.ZWISCHEN?.jetzt && nextBar !== null && barNow() >= nextBar && clips.size;
  STREAM.on('drop', () => { if (due()) zeig(); });
  STREAM.on('phrase', () => { if (due() && !ev && STREAM.art === 'lauf' && !(STREAM.toDrop() < 32)) zeig(); });
  STREAM.on('break', () => {
    if (ev && !ev.keep) { const one = [...ev.slots].sort((a, b) => energyOf(a.clip) - energyOf(b.clip))[0];
      ev.slots.forEach(s => { if (s !== one) s.out = true; }); ev.slots = [one, ...ev.slots.filter(s => s !== one)]; ev.calm = true; ev.end = Math.min(ev.end, barNow() + 16); }
    else if (!ev && due() && Math.random() < .35) zeig(1, 16, { calm: true, form: Math.random() < .5 ? 'holo' : 'riese' });
  });

  // ---------------------------------------------------------------- the look
  const VERT = 'varying vec2 vUv; varying float vNah; void main(){ vUv = uv; vec4 q = modelViewMatrix*vec4(position,1.); vNah = length(q.xyz); gl_Position = projectionMatrix*q; }';
  // afterimage: the newest picture over what is left of the ones before
  const ghostMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uNew: { value: null }, uOld: { value: null }, uKeep: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D uNew, uOld; uniform float uKeep; varying vec2 vUv;
      void main(){ vec3 n = texture2D(uNew, vUv).rgb; float a = smoothstep(.003, .015, max(n.r, max(n.g, n.b)));
        vec4 o = texture2D(uOld, vUv) * uKeep; o = max(o - 1.5 / 255., 0.); gl_FragColor = max(o, vec4(n * a, a)); }` });
  const quad = new FullScreenQuad(ghostMat);
  const colA = new THREE.Color(0x33ccff), colB = new THREE.Color(0xff44bb), colC = new THREE.Color(0xffd166);
  // the dancer as a figure of light tiles: nobody can be recognised, the movement stays. About 46 tiles over the height of the picture,
  // each one the average of its cell, in five tones of the chapter's colours, with a small bevel; close to the camera the figure dissolves.
  const FRAG = `uniform sampler2D uMap, uGhost; uniform vec3 uA, uB, uC; uniform float uPres, uDim, uFoot, uRefl, uSicht; varying vec2 vUv; varying float vNah;
    const vec2 N = vec2(82., 46.);
    float key(vec3 c){ return smoothstep(.003, .015, max(c.r, max(c.g, c.b))); }
    vec4 cell(vec2 i){ vec4 s = vec4(0.); if (i.x < 0. || i.y < 0. || i.x >= N.x || i.y >= N.y) return s;
      for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) { vec3 c = texture2D(uMap, (i + (vec2(float(x), float(y)) + .5) / 3.) / N).rgb; float k = key(c); s += vec4(c * k, k); } return s / 9.; }
    void main(){
      vec2 uv = uRefl > .5 ? vec2(vUv.x, (1. - vUv.y) * .7) : vUv, i = floor(uv * N), f = fract(uv * N), m = (i + .5) / N;
      vec4 z = cell(i); float a = step(.42, z.a); vec3 v = z.rgb / max(z.a, .01);
      // dissolve: tile by tile, climbing from the feet
      float h = fract(sin(dot(i, vec2(41.3, 289.1))) * 43758.5), shown = step(m.y + h * .16, uPres * 1.18);
      float l = pow(dot(v, vec3(.299, .587, .114)), .7), q = floor(clamp(l * 1.25, 0., .999) * 5.);
      vec3 side = mix(uA, uB, smoothstep(.35, .65, m.x)), t = q < .5 ? side * .16 : q < 1.5 ? side * .42 : q < 2.5 ? side * .85 : q < 3.5 ? mix(side, uC, .6) : mix(uC, vec3(1., .96, .88), .7);
      // outline: a tile at the edge of the figure is a little brighter
      float n = step(.42, cell(i + vec2(1, 0)).a) * step(.42, cell(i - vec2(1, 0)).a) * step(.42, cell(i + vec2(0, 1)).a); t += side * (1. - n) * .28;
      vec2 e = min(f, 1. - f); float d = min(e.x, e.y), tile = smoothstep(.03, .1, d), bevel = (step(f.x + (1. - f.y), .3) - step(1.7, f.x + (1. - f.y))) * .12;
      vec3 body = t * (.92 + .16 * h) * (1. + bevel);
      vec4 g = texture2D(uGhost, m); float ghost = g.a * (1. - a) * (1. - uRefl) * tile;
      float fade = smoothstep(0., .03, uv.x) * smoothstep(1., .97, uv.x) * mix(1., smoothstep(0., .34, uv.y), uFoot);
      float k = shown * fade * mix(1., .3 * vUv.y * vUv.y, uRefl) * smoothstep(3., 6., vNah) * uSicht;
      vec3 c = body * a * mix(.35, 1., tile) + side * ghost * .07;
      gl_FragColor = vec4(pow(c * uDim, vec3(2.2)) * k, clamp(a + ghost * .06, 0., 1.) * k);   // the composer works in linear light
    }`;
  const geo = new THREE.PlaneGeometry(1, 1);
  const floorGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5);   // from the feet towards the front
  const figure = (parent, order, refl = 0) => {
    const u = { uMap: { value: null }, uGhost: { value: null }, uA: { value: colA }, uB: { value: colB }, uC: { value: colC }, uPres: { value: 0 }, uDim: { value: 1 }, uFoot: { value: 0 }, uRefl: { value: refl }, uOpac: { value: 1 }, uSicht: { value: 1 } };
    const m = new THREE.Mesh(refl ? floorGeo : geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, premultipliedAlpha: true,
      depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.visible = false; m.renderOrder = order; m.frustumCulled = false; parent.add(m); return m;
  };
  const put = (m, s, dim = 1) => { const on = !!(s && s.tex && s.ready && s.pres > 0); m.visible = on;
    if (on) { const u = m.material.uniforms; u.uMap.value = bild(s); u.uGhost.value = s.g.a.texture; u.uPres.value = s.pres; u.uDim.value = dim; u.uOpac.value = 1; u.uSicht.value = 1; } return on; };

  // ---------------------------------------------------------------- formations
  const stageG = new THREE.Group(); scene.add(stageG);   // moves with the island
  const holos = [], wall = [0, 1, 2].map(i => figure(scene, i ? 11 : 12)), giant = figure(scene, 5), crew = [0, 1, 2].map(() => figure(stageG, 18));
  const ring = Array.from({ length: 6 }, () => figure(stageG, 19));
  // under every figure that stands: a soft shadow with a quiet pool of light around it, and a faint reflection
  const discGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const discMat = new THREE.ShaderMaterial({ uniforms: { uA: { value: colA }, uRing: { value: 1 } }, vertexShader: VERT,
    fragmentShader: `uniform vec3 uA; uniform float uRing; varying vec2 vUv;
      void main(){ float r = length(vUv * 2. - 1.), d = (r - .66) * 5.;
        gl_FragColor = vec4(uA * (exp(-d * d) * .22 * step(r, 1.) * uRing), .6 * smoothstep(.55, 0., r)); }`,
    transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false });
  const discs = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(discGeo, discMat); m.visible = false; m.renderOrder = 15; stageG.add(m); return m; });
  const refls = Array.from({ length: 8 }, () => figure(stageG, 16, 1));
  let disc = 0, refl = 0;
  // a platform: planks with a brass rim on a small rock, grass at the edge; it rises before the dancer appears and sinks after he left
  const podGeo = (() => { const pos = [], col = [], P = (v, c) => { pos.push(...v); col.push(c.r, c.g, c.b); }, n = 48, C = x => new THREE.Color(x);
    const wood = [C(0x7a4a2a), C(0x8d5a35), C(0x6b3f24), C(0x94643c)], brass = C(0xc9973f), grass = [C(0x4d7a2f), C(0x6a9a3c)], rock = [C(0x54483f), C(0x6e5f52), C(0x3f362f)];
    const at = (i, r, y) => { const a = i / n * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, noise = (i, k) => .5 + .5 * Math.sin((i % n) * 2.3 + k * 7.1) * Math.cos((i % n) * .9 + k * 3.7);
    const tri = (a, b, c, k) => { P(a, k); P(b, k); P(c, k); }, band = (i, r0, y0, r1, y1, k) => { tri(at(i, r0, y0), at(i + 1, r0, y0), at(i, r1, y1), k); tri(at(i + 1, r0, y0), at(i + 1, r1, y1), at(i, r1, y1), k); };
    const w = 9, z = x => Math.sqrt(Math.max(0, .86 * .86 - x * x));
    for (let j = 0; j < w; j++) for (let q = 0; q < 4; q++) { const l = -.86 + j / w * 1.72, d = (1.72 / w - .014) / 4, x0 = l + q * d, x1 = x0 + d, k = wood[j * 7 % 4];
      tri([x0, .014, -z(x0)], [x0, .014, z(x0)], [x1, .014, z(x1)], k); tri([x0, .014, -z(x0)], [x1, .014, z(x1)], [x1, .014, -z(x1)], k); }
    for (let i = 0; i < n; i++) { band(i, 0, 0, .87, 0, rock[2]); band(i, .86, .03, .93, .03, brass); band(i, .86, 0, .86, .03, brass); band(i, .93, .03, .93, -.05, brass);
      band(i, .92, -.01, 1.02, -.035, grass[i % 2]);
      const L = [[1.02, -.035], [.97, -.2], [.72, -.48], [.42, -.82], [.1, -1.15]], f = (ii, q) => L[q][0] * (q ? .8 + .4 * noise(ii, q + 2) : 1);
      for (let k = 0; k < 4; k++) { const A = at(i, f(i, k), L[k][1]), B = at(i + 1, f(i + 1, k), L[k][1]), D = at(i, f(i, k + 1), L[k + 1][1]), E = at(i + 1, f(i + 1, k + 1), L[k + 1][1]), c = rock[(i * 5 + k * 3) % 3]; tri(A, B, D, c); tri(B, E, D, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
  const podMat = m => { const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .05, side: THREE.DoubleSide }), u = { value: 1 };
    mat.onBeforeCompile = sh => { sh.uniforms.uSicht = u; sh.fragmentShader = 'uniform float uSicht;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= uSicht) discard;'); };
    mat.customProgramCacheKey = () => 'pod-sicht'; window.STOFF?.auf(mat, 'fels', { unter: -.045, meter: 1.4, farbe: .3, mischung: .5, normal: 1.3 });
    m.material = mat; m.onBeforeRender = () => { u.value = m.userData.sicht ?? 1; }; return m; };
  const pods = Array.from({ length: 8 }, () => { const m = podMat(new THREE.Mesh(podGeo)); m.visible = false; m.name = 'tanzpodest'; stageG.add(m); return m; });
  const eased = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  // m on platform number i, feet at (x, y, z); h = height of the figure, measured in the clip (fuss, kopf). The platform stands before the dancer comes.
  const stand = (m, s, x, y, z, h, dim = 1, podR = 0, i = 0, quer = false) => {
    if (!s) return false; const f = s.clip.fuss ?? .07, k = s.clip.kopf ?? .92, H = h / Math.max(.4, k - f), up = eased(s.pod ?? 0);
    if (podR) [x, z, podR, y = y] = window.PODESTE?.ort(i, x, z, podR, up) || [x, z, podR];
    const sv = podR ? sehen(ev.form + i, x, y, z, h, quer) : 1;
    if (podR && up > .001) inseln.push({ x, y, z, h, r: podR, sv });
    if (podR && up > .001 && !window.PODESTE?.setze(i, x, y, z, podR, up, stageG, sv)) { const p = pods[i]; p.visible = sv > 0; p.userData.sicht = sv; p.position.set(x, y - (1 - up) * podR * 1.6, z); p.scale.set(podR * (.3 + .7 * up), podR * .8 * up, podR * (.3 + .7 * up)); p.rotation.y = i * 1.7; }
    if (!put(m, s, dim)) return false;
    m.material.uniforms.uSicht.value = sv;
    m.scale.set(H * 16 / 9, H, 1); m.position.set(x, y - f * H + H / 2, z);
    if (podR && disc < discs.length) { const d = discs[disc++], w = podR * 1.5 * Math.min(1, s.pres * 2) * sv; d.visible = true; discMat.uniforms.uRing.value = window.PODESTE?.an ? 0 : 1; d.position.set(x, y + .04 * podR, z); d.scale.set(w, 1, w * .7); }
    return true;
  };
  // turn towards the camera (within max radians of rot) so a flat figure is never seen edge on
  const face = (m, rot, max) => { const to = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z) - rot;
    m.rotation.y = rot + Math.max(-max, Math.min(max, Math.atan2(Math.sin(to), Math.cos(to)))); };
  // how much of an island and its dancer is shown (0..1): what comes too close to the lens or stands in front of the DJ fades out and back,
  // never faster than FADE seconds from one end to the other
  const FADE = 1.3, sicht = T.sicht = new Map(), auge = V();
  let step = 0;
  const sehen = (key, x, y, z, h, quer) => {
    const d = Math.hypot(auge.x - x, auge.y - (y + h * .5), auge.z - z), was = sicht.get(key), weg = quer || d < (was > .5 ? 9 : 11);
    const v = was === undefined ? +!weg : Math.max(0, Math.min(1, was + (weg ? -step : step) / FADE)); sicht.set(key, v); return v;
  };
  // the islands dancers stand on right now, for the camera's way (16b-weg): feet in stage coordinates, figure height, platform radius
  const inseln = T.inseln = [];
  const draw = dt => {
    step = Math.min(dt, .1); inseln.length = 0; if (!ev) sicht.clear();
    auge.copy(camera.position); stageG.updateMatrixWorld(); stageG.worldToLocal(auge);
    const S = ev?.slots || [], F = ev?.form, one = i => S.find(s => s.platz === i % ev.n0) || null;   // never moves to another place when a colleague leaves
    if (island) { stageG.position.copy(island.position); stageG.rotation.y = island.rotation.y; }
    [...wall, giant, ...crew, ...ring, ...holos, ...discs, ...refls].forEach(m => m.visible = false); disc = refl = 0; pods.forEach(p => p.visible = false); window.PODESTE?.leer();
    while (holos.length < T.plaetze.length) holos.push(figure(stageG, 20));
    // a solo stands on one side of the booth, two dancers on both
    if (F === 'holo') T.plaetze.forEach((p, i) => { if (ev.n0 < 2 && i !== (ev.side < 0 ? 0 : 1)) return;
      if (stand(holos[i], one(i), p.pos.x, p.pos.y, p.pos.z, p.h, 1, p.r || 3.6, i)) face(holos[i], p.rotY || 0, Math.PI); });
    let onWall = false;
    if (F === 'wand') [[0, -2, 1.3, 63, 0, 1], [-36, -5, .9, 44, 1, .55], [36, -5, .9, 44, 2, .55]].forEach(([x, dy, dz, h, i, dim], k) => {
      const y = SCREEN.pos.y + dy - h / 2;
      onWall = stand(wall[k], one(i), x, y, SCREEN.pos.z + dz, h, dim) || onWall; });
    T.wand = onWall;
    // the giant stands beside the wall, on a rock of its own above the clouds
    if (F === 'riese' && stand(giant, one(0), (ev.side || 1) * 84, 2 + Math.sin(performance.now() / 5000) * 1.2, -80, 58, .9, one(0)?.clip.breit ? 34 : 22, 0)) face(giant, 0, .6);
    // two beside the speakers, one on an island floating behind the booth
    if (F === 'crew') [[-15, 2.1, 5, 8.6, 3.6], [15, 2.1, 5, 8.6, 3.6], [0, 11.5, -19, 10.5, 4.6]].forEach(([x, y, z, h, r], i) => {
      if (stand(crew[i], one(i), x, y + (i === 2 ? Math.sin(performance.now() / 2600) * .35 : 0), z, h, 1, r, i)) face(crew[i], 0, Math.PI); });
    if (F === 'ring') { const turn = STREAM.beat() / 128 * Math.PI * 2, view = Math.atan2(camera.position.x, camera.position.z);
      ring.forEach((m, i) => { const a = turn + i / ring.length * Math.PI * 2;
        // six islands circle around the stage; the one between the camera and the DJ stays away
        const y = 4 + Math.sin(performance.now() / 3000 + i * 2.1) * .6, was = sicht.get('ring' + i), quer = Math.cos(a - view) > (was < .5 ? .74 : .82);
        if (stand(m, one(0), Math.sin(a) * 41, y, Math.cos(a) * 41, 11, 1, 4.8, i, quer)) face(m, a, Math.PI); }); }
    for (let i = 0; i < refl; i++) refls[i].rotation.y = refls[i].userData.of.rotation.y;
  };

  // ---------------------------------------------------------------- every frame
  let forced = WANT;
  updaters.push((t, dt) => {
    const bar = barNow(), bpm = STREAM.bpm;
    if (nextBar === null || bar < seenBar - 8) { weg(); nextBar = bar + 8; }     // start, or the studio's clock began again
    seenBar = bar;
    if (forced && clips.size && zeig(forced, 1e6, { keep: true })) forced = 0;
    const kap = STREAM.st?.kapitel?.id, neu = kap !== chapter; chapter = kap;
    const F = window.UMBAU?.farben;                     // the running chapter's colours (16f-umbau)
    if (F) { colA.copy(F.a); colB.copy(F.b); if (F.c) colC.copy(F.c); }
    if (ev) {
      if (!T.an || bar >= ev.end) ev.slots.forEach(s => s.out = true);
      const perBar = 240 / bpm;
      for (const s of [...ev.slots]) {
        s.pod = Math.max(0, Math.min(1, (s.pod ?? 0) + (s.out && s.pres === 0 ? -dt : dt) / perBar));
        start(s);
        if (!s.ready) { if (s.out && s.pod === 0) release(s); continue; }
        if (neu || Math.abs(bpm / s.bpm - 1) > .02) relock(s);
        if (s.pod > .8 || s.out) s.pres = Math.max(0, Math.min(1, s.pres + (s.out ? -dt : dt) / perBar));
        if (s.out && s.pres === 0) { if (s.pod === 0) release(s); continue; }
        if (s.x < 1) { if (s.go === null && !s.v.seeking) s.x = Math.min(1, s.x + dt / BLENDE); mische(s.g.h.texture, s.tex, s.x, s.g.m); }
        // afterimage
        ghostMat.uniforms.uNew.value = bild(s); ghostMat.uniforms.uOld.value = s.g.a.texture; ghostMat.uniforms.uKeep.value = s.fresh ? 0 : Math.exp(-dt * 9); s.fresh = false;
        const was = renderer.getRenderTarget(); renderer.setRenderTarget(s.g.b); quad.render(renderer); renderer.setRenderTarget(was);
        [s.g.a, s.g.b] = [s.g.b, s.g.a];
      }
    }
    draw(dt);
  });
}
