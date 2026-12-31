// Cypher Vision · 16v-wand (classic script, ?welt=insel&stream=1): the programme of the island's LED wall. A calm, slow picture that
// breathes with the music: no glitch, no inversion, no flashes, brightness moves over half a
// bar at least. Families take turns every 32 bars, a new picture every 16: our own films (film_*.mp4, half of the time), the finished
// track visuals (window.CV_TRACKS, 15c–15l) played live, the wall's own modes of 04 and the loops wall_*.mp4, all clips from media[].
// Shaders: each picture that is drawn is its own small shader (one mode of one programme), compiled alone, well before it is needed;
// compiling all programmes at once froze the picture for tens of seconds. The source is drawn into a 1280x720 target while the wall is in view.
// window.WAND: szene('ruhig'|'lauf'|'aufbau'|'drop'), jetzt, liste; zeige(name) and ?wand=<name> force a picture, jobs lists the compiles.
{
  const S = window.STREAM, SU = screenUniforms, Q = new URLSearchParams(location.search), TRACKS = window.CV_TRACKS = window.CV_TRACKS || {};
  const FILES = [];
  // ---- per track: the entries of its programme by character, named by their bar in the track; the first of "drop" is the strongest
  const POOL = {
    'Glacial Chase':             { groove: [17, 33, 41, 105], break: [49, 89], build: [97, 113, 65], drop: [121, 73, 137, 145] },
    'Cave Drip':                 { groove: [17, 33, 81, 113], break: [9, 76.77, 105], build: [57, 65], drop: [121, 129, 89] },
    'Neon Rain Warning':         { groove: [17, 73, 89, 149], break: [57, 105], build: [25, 113, 9], drop: [33, 125, 81, 141] },
    'Ritual Groove':             { groove: [49, 65, 17, 33], break: [93, 133, 1], build: [29, 41], drop: [116, 140, 105, 148] },
    'Storm Above the Clouds':    { groove: [35, 43, 99, 17], break: [71, 63], build: [51, 107, 95], drop: [113, 129, 121, 137] },
    'Warehouse Hypnosis':        { groove: [25, 41, 97, 121], break: [73, 113, 89], build: [65, 129], drop: [153, 137, 41] },
    'Zooming into the Fractal':  { groove: [9, 41, 105, 76], break: [57, 93, 49], build: [65, 25, 101], drop: [125, 158, 68, 142] },
    'Golden Sunrise':            { groove: [105, 33, 113, 25], break: [81, 98.5], build: [57, 119, 145], drop: [65, 121, 137, 129] },
    'Night Forest Groove':       { groove: [17, 33, 49, 81], break: [65, 113, 121], build: [29, 77, 125], drop: [137, 129, 97] },
    'Mechanical Sunrise':        { groove: [20, 28, 37, 132], break: [85, 108, 17], build: [13, 49, 105], drop: [53, 124, 61] } };
  const OFF = { hud: 0, txt: 0, sign: 0, snap: 0 };                          // track lettering and HUD stay off
  // ---- shaders: the wall's uniforms and programmes with an own short main that calls one mode exactly once. The wall's own main inlines
  // every programme about a dozen times (whirl, colour split), which is what made a compile take seconds
  const panel = screen.userData.panel, base = panel.material.fragmentShader;
  const from = base.indexOf('vec3 renderM('), pLine = base.slice(from).match(/vec2 p = [^;]*;/)?.[0];
  if (from < 0 || !pLine) console.error('wand: renderM not found');
  const CALL = { 0: 'radial(p)', 1: 'tunnel(p)', 2: 'kaleido(p)', 3: 'waves(uv)', 4: 'julia(p)', 5: 'squares(p)', 17: 'kaustik(uv, p)', 18: 'leuchten(uv, p)', 19: 'sonar(uv, p)', 20: 'mandala(p)',
    21: 'kristall(p)', 22: '(uUp > .5 ? eistunnel(vec2(p.x, p.y + .9) * vec2(1., .55)) : eistunnel(p))', 23: 'polarlicht(uv, p)', 24: 'gletscher(uv, p)', 25: 'halle(p)' };
  const NIE = [6, 7, 12, 13, 14, 15];                          // glitch and lettering never come onto this wall
  const ZU_SCHWER = ['Golden Sunrise:30'];                     // stalled the page for more than 250 ms while compiling (measured)
  // the wall's own calm modes
  const MODI = { tunnel: 1, kaleido: 2, julia: 4, kaustik: 17, plankton: 18, sonar: 19, mandala: 20 };
  // the sources get their own clock and their own slow copies of the sound, so the beat of the stage does not flash through them
  const WSU = { ...SU, uTime: { value: 0 }, uBass: { value: 0 }, uMid: { value: 0 }, uHigh: { value: 0 }, uBeat: { value: 0 } };
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.PlaneGeometry(2, 2);
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const RT = [0, 1].map(() => new THREE.WebGLRenderTarget(1280, 720, { type: THREE.HalfFloatType, depthBuffer: false }));
  const warm = new THREE.WebGLRenderTarget(32, 18, { type: THREE.HalfFloatType, depthBuffer: false });
  const draw = (scene, rt) => { const p = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, ortho); renderer.setRenderTarget(p); };
  const frames = n => new Promise(res => { const f = () => --n > 0 ? requestAnimationFrame(f) : res(); requestAnimationFrame(f); });

  // ---- one compile at a time, in small steps with frames between them; the longest frame gap of each is kept
  const units = {}, jobs = [];
  let chain = Promise.resolve(), gap = 0, lastFrame = performance.now();
  const measure = () => { const n = performance.now(); gap = Math.max(gap, n - lastFrame); lastFrame = n; requestAnimationFrame(measure); };
  requestAnimationFrame(measure);
  const unit = (key, frag) => units[key] || (units[key] = chain = chain.then(async () => {
    const scene = new THREE.Scene(), q = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: WSU, vertexShader: VS, fragmentShader: frag(), fog: false, depthTest: false, depthWrite: false }));
    q.frustumCulled = false; scene.add(q);
    await frames(20); gap = 0; const t0 = performance.now();
    const p = renderer.getRenderTarget(); renderer.setRenderTarget(warm); const done = renderer.compileAsync(scene, ortho); renderer.setRenderTarget(p); await done;
    await frames(4); draw(scene, warm); await frames(4);          // the driver builds its pipeline on the first draw
    jobs.push({ key, ms: Math.round(performance.now() - t0), gap: Math.round(gap) });
    return scene;
  }).catch(e => { console.error('wand: compile', key, e); return null; }));
  const shader = (glsl, call) => base.slice(0, from) + glsl + `
      void main(){
        vec2 q = (vUv - .5) * vec2(uAsp, 1.);
        q = mat2(cos(uDrift.x), -sin(uDrift.x), sin(uDrift.x), cos(uDrift.x)) * q / uDrift.y;   // the slow drift
        q += vec2(sin(q.y * 7. + uTime * 1.3), cos(q.x * 6. - uTime * 1.1)) * .006 * uBassS;    // the bass bends it like water
        vec2 uv = q / vec2(uAsp, 1.) + .5; ${pLine}
        vec3 c = ${call};
        gl_FragColor = vec4(min(c * (.82 + uPad * .25) * .75, vec3(1.4)), 1.);
      }`;

  // ---- the track programmes, loaded one file at a time when first wanted
  const slug = s => String(s).toLowerCase().replace(/\.(mp3|mp4)$/, '').replace(/[^a-z0-9]/g, '');
  const loadScript = f => new Promise(res => { const s = document.createElement('script'); s.src = `src/${f}.js`; s.onload = s.onerror = res; document.head.appendChild(s); });
  const T = {};
  const track = async name => {
    if (T[name]) return T[name];
    const file = FILES.find(f => slug(f.slice(3)) === 'cv' + slug(name));
    if (file) await loadScript(file);
    const C = TRACKS[name + '.mp3'];
    if (!C) { console.warn('wand: no programme for', name); return null; }
    for (const [k, u] of Object.entries(C.uniforms || {})) WSU[k] = SU[k] = SU[k] || u;
    // the entries as played here: no inversion, flash, white or black card; options that stick are read from the track's programme
    const P = C.P.map(([b, m, o]) => { const c = { ...o }; for (const k of ['invert', 'flash', 'white', 'black', 'kick', 'hud']) delete c[k]; return [b, m, c]; });
    const ok = new Set();
    for (const bars of Object.values(POOL[name])) for (const b of bars) {
      const i = P.reduce((best, e, i) => Math.abs(e[0] - b) < Math.abs(P[best][0] - b) ? i : best, 0), m = P[i][1];
      if (!NIE.includes(m) && !ZU_SCHWER.includes(name + ':' + m) && (m >= 30 ? C.progs?.[m] : CALL[m])) ok.add(i);
    }
    return T[name] = { name, C, P, entries: [...ok] };
  };
  const trackUnit = (t, i) => { const m = t.P[i][1]; return unit(t.name + ':' + m, () => shader(t.C.glsl || '', m >= 30 ? `${t.C.progs[m]}(uv, p)` : CALL[m])); };
  const modusUnit = name => unit('wand:' + name, () => shader('', CALL[MODI[name]]));

  // ---- the wall: two pictures and the change between them
  const WU = { a: { value: RT[0].texture }, b: { value: RT[0].texture }, x: { value: 1 }, art: { value: 0 }, hell: { value: 0 },
    farbe: { value: new THREE.Color() }, ta: { value: 0 }, tb: { value: 0 }, sa: { value: 16 / 9 }, sb: { value: 16 / 9 } };
  panel.material = new THREE.ShaderMaterial({ uniforms: WU, fog: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D a, b; uniform float x, art, hell, ta, tb, sa, sb; uniform vec3 farbe; varying vec2 vUv;
      vec3 pic(sampler2D t, vec2 uv, float tint, float asp){     // clips fill the wall (cropped) and take a little of the chapter's colour
        vec2 m = uv - .5; float s = asp / (16. / 9.); if (s > 1.) m.x /= s; else m.y *= s;
        m = 1. - abs(1. - mod(m + .5, 2.)); vec3 c = texture2D(t, m).rgb;
        if (tint > .5) c = mix(c, dot(c, vec3(.3, .6, .1)) * farbe * 1.5, .3);
        return min(c, vec3(1.));
      }
      void main(){
        vec2 uv = vUv, asp = vec2(16. / 9., 1.), d = (uv - .5) * asp; float r = length(d), m = smoothstep(0., 1., x);
        vec2 ua = uv, ub = uv;
        if (x < .999) {
          if (art < .5) {                                        // a slow turn winds the old one in and the new one out
            float an = sin(3.14159 * m) * 1.6 * exp(-r * 2.);
            ua = .5 + mat2(cos(an), -sin(an), sin(an), cos(an)) * d / asp; ub = .5 + mat2(cos(an), sin(an), -sin(an), cos(an)) * d / asp;
          } else if (art < 1.5) {                                // a soft slanted wipe
            float s = (uv.x + uv.y * .35) / 1.35, f = m * 1.5 - .25; m = smoothstep(s - .25, s + .25, f);
          } else if (art < 2.5) {                                // a soft iris from the middle
            float f = m * 1.6 - .3; m = smoothstep(r - .3, r + .3, f);
          } else {                                               // drifting through the old one into the new
            ua = .5 + (uv - .5) * (1. - m * .35); ub = .5 + (uv - .5) * (1. + (1. - m) * .35);
          }
        }
        vec3 c = x >= .999 ? pic(b, uv, tb, sb) : mix(pic(a, ua, ta, sa), pic(b, ub, tb, sb), m);
        vec2 g = fract(uv * vec2(320., 180.)) - .5, fw = fwidth(uv * vec2(320., 180.));
        float led = 1. - smoothstep(.3, .52, length(g)), near = 1. - smoothstep(.2, .45, max(fw.x, fw.y));
        c *= mix(1., .5 + .75 * led, near);
        gl_FragColor = vec4(c * hell, 1.);
      }` });

  // ---- the sound: an own unsmoothed analyser on the live input
  let an = null, src = null, bins = null, hz = 1;
  const listen = () => {
    if (!A.source || A.source === src) return;
    src = A.source; an = A.ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0; an.minDecibels = -90; an.maxDecibels = -15;
    src.connect(an); bins = new Uint8Array(an.frequencyBinCount); hz = A.ctx.sampleRate / an.fftSize;
  };
  const band = (lo, hi) => ({ lo, hi, v: 0, n: 0, top: .2, prev: 0, ftop: .03, on: 0, hit: 0, last: -9 });
  const B = { low: band(35, 130), bass: band(35, 260), mid: band(260, 2000), snare: band(1500, 4500), high: band(6000, 13000) };
  const feed = (b, dt, now, gap) => {
    let v = 0;
    if (an) { const i0 = Math.round(b.lo / hz), i1 = Math.round(b.hi / hz); for (let i = i0; i < i1; i++) v += bins[i]; v /= (i1 - i0) * 255; }
    else v = b.lo < 200 ? A.bass : b.lo < 1000 ? A.mid : A.high;
    b.v = v; b.top = Math.max(v, b.top * Math.exp(-dt * .08), .12); b.n = Math.min(1, v / b.top);
    const f = Math.max(0, v - b.prev); b.prev = v; b.ftop = Math.max(f, b.ftop * Math.exp(-dt * .25), .025);
    b.on = f / b.ftop > .4 && now - b.last > gap ? f / b.ftop : 0; if (b.on) b.last = now;
  };
  const V = {}, K = {};                                                      // the stem values of this frame, raw and calmed
  const stem = k => K[k] || 0;
  const CALM = { kick: .4, snare: .2, hat: .1, perc: .25, gtr: .3, fx: .4, ww: .2, acid: .2, bass: .7, pad: .8, syn: .5, brass: .6, voc: .5, roll: .6 };
  const ST = { live: true, hop: 1 / 60, n: 0, ch: {}, kb: [], sy: [], growl: [], strikes: [], snares: [], gt: [], beat: 0, bar: 1, now: 0 };   // no note or hit events: they flash

  // ---- the programme: which family, which picture
  const ORDER = ['film', 'track', 'film', 'modus', 'film', 'loop'];          // two pictures of 16 bars each, films half of the time
  const zuletzt = {};                                                        // name -> when it was last on the wall (s)
  let cur = null, next = null, planning = false, count = 0, picLine = 0, seen = null, line = 0, sec = '', dropLine = -99, forced = Q.get('wand') || (Q.get('noten') && !Q.get('voll') ? Q.get('noten') : null), hint = null, hintBis = 0;
  let seitNoten = 1, luecke = 1, zuletztNoten = '', altNoten = null;
  let slot = 0, trans = -99, kind = 0, video = null, videoOld = null, tt = 1000, fly = 0, drift = 0, hell = 0, palReset = true, now = 0;
  const fest = Q.get('wand') || (Q.get('noten') && !Q.get('voll') ? Q.get('noten') : null);
  const born = performance.now();
  const PC = new THREE.Color(), BASE = ['#2673ff', '#26ff73', '#ffd926', '#ff331a'].map(c => new THREE.Color(c));
  const clips = re => media.filter(m => m.video && re.test(m.name));
  const names = fam => fam === 'noten' ? window.NOTEN?.liste() || [] : fam === 'film' ? clips(/^film_/).map(m => m.name) : fam === 'loop' ? clips(/^wall_/).map(m => m.name) : fam === 'track' ? (FILES.length ? Object.keys(POOL) : []) : Object.keys(MODI);
  const FAMS = ['film', 'track', 'modus', 'loop', 'noten'];      // noten: 16v-noten, drawn from the notes being played
  const liste = () => FAMS.flatMap(fam => names(fam).map(name => ({ fam, name })));
  const byName = name => liste().find(x => slug(x.name) === slug(name)) || liste().find(x => slug(x.name).startsWith(slug(name)));
  const MOOD = [[/dub|reggae/i, /dub|night/], [/drum|jungle|break/i, /jungle|liquid/], [/hard|techno|industrial/i, /machine|hypno/], [/ambient|chill|down/i, /liquid|night|sun/], [/house|tribal|afro/i, /sun|roof|hypno/]];
  const pick = (fam, not) => {
    let L = names(fam).filter(n => n !== not);
    if (fam === 'film') { const set = window.UMBAU?.jetzt || '', of = n => /^film_space_/.test(n) ? 'orbit' : (/^film_set_([a-z]+)_/.exec(n) || [])[1] || '';   // films made for one set only run there: the space set mostly shows its own, the others about half the time
      const own = L.filter(n => of(n) === set && set), any = L.filter(n => !of(n)); if (own.length && Math.random() < (set === 'orbit' ? .85 : .5)) L = own; else if (any.length) L = any; }
    if (fam === 'loop') { const m = MOOD.find(([s]) => s.test(S.st?.kapitel?.stil || '')), f = m && L.filter(n => m[1].test(n)); if (f?.length) L = f; }
    if (!L.length) return null;
    const free = L.filter(n => !(now - zuletzt[n] < 3600));                  // not within the hour
    return free.length ? free[Math.floor(Math.random() * free.length)] : L.sort((a, b) => zuletzt[a] - zuletzt[b])[0];
  };
  // a picture that is ready to be shown: its shader compiled or its clip running
  const prepare = async (fam, name) => {
    if (fam === 'track') {
      const t = await track(name); if (!t?.entries.length) return null;
      const i = t.entries[Math.floor(Math.random() * t.entries.length)], scene = await trackUnit(t, i);
      return scene && { fam, name, t, i, scene };
    }
    if (fam === 'noten') { const nv = await window.NOTEN.prepare(name); return nv && { fam, name, nv }; }
    if (fam === 'modus') { const scene = await modusUnit(name); return scene && { fam, name, scene }; }
    const m = media.find(m => m.name === name); if (!m) return null;
    m.video.play().catch(() => {});
    for (let k = 0; k < 120 && m.video.readyState < 2; k++) await frames(1);
    return m.video.readyState >= 2 ? { fam, name, m } : null;
  };
  const famAt = k => ORDER[Math.floor(k / 2) % ORDER.length];
  const plan = async (fam, name) => {
    planning = true;
    try {
      // every second or third picture is drawn from the notes (not while the code is unknown); it does not move the others' rotation
      const noten = !fam && seitNoten >= luecke && names('noten').length;
      if (noten) { fam = 'noten'; name = zuletztNoten !== 'highway' && names('noten').includes('highway') ? 'highway' : pick('noten', zuletztNoten); }   // every other one is the highway
      let k = count;
      while (!fam && !names(famAt(k)).length && k < count + 2 * ORDER.length) k += 2;          // no films or loops there: the next family
      count = fam ? count : k; fam = fam || famAt(count);
      next?.nv?.frei(); next = null;
      next = await prepare(fam, name || pick(fam, cur?.name));
      if (!next) next = await prepare('modus', pick('modus', cur?.name));
    } catch (e) { console.error('wand: plan', e); }
    planning = false;
  };

  S.on('drop', () => { const b = Math.round(S.bar()); if (b - dropLine > 4) dropLine = b; });
  const SZ = { ruhig: 'break', lauf: 'groove', aufbau: 'build', drop: 'drop' };
  const sectionAt = n => {
    if (hint && n < hintBis) return hint;
    const st = S.st;
    if (!st) return 'groove';
    if (st.drop && Math.round(st.drop) === n) dropLine = n;
    if (n >= dropLine && n < dropLine + 16) return 'drop';
    const toDrop = st.drop ? st.drop - n : Infinity;
    const gap = !st.kick || (st.break && n >= st.break && st.drop > st.break);
    return gap ? (toDrop <= (st.kick ? 4 : 8) ? 'build' : 'break') : 'groove';
  };
  // the new picture comes over one and a half bars; the old one stays in its target (or keeps playing)
  const show = (x, n) => {
    const old = cur; cur = x; next = null; zuletzt[x.name] = now; picLine = line = n;
    altNoten?.frei(); altNoten = old?.nv || null;
    if (x.nv) { seitNoten = 0; luecke = 1 + Math.floor(Math.random() * 2); zuletztNoten = x.name; } else { count++; seitNoten++; }
    if (old) {
      WU.a.value = WU.b.value; WU.ta.value = WU.tb.value; WU.sa.value = WU.sb.value;
      videoOld = video; video = null; kind = (kind + 1 + Math.floor(Math.random() * 3)) % 4; WU.art.value = kind; trans = n - .5;
    }
    if (x.nv) { WU.b.value = x.nv.tex; WU.tb.value = 0; WU.sb.value = 16 / 9; }
    else if (x.m) { video = x.m; x.m.video.play().catch(() => {}); WU.b.value = x.m.tex; WU.tb.value = 1; WU.sb.value = x.m.aspect; }
    else {
      slot = 1 - slot; WU.b.value = RT[slot].texture; WU.tb.value = 0; WU.sb.value = 16 / 9; palReset = true; tt = 1000;
      if (x.t) { SU.uNoteShape.value = x.t.C.noteShape ?? 0; SU.uBub.value = 0; }
      SU.uGrow.value = 0;
    }
    if (!old) { WU.a.value = WU.b.value; WU.ta.value = WU.tb.value; WU.sa.value = WU.sb.value; }
    for (const m of media) if (m.video && m !== video && m !== videoOld && m !== next?.m && !m.video.paused && /^(film|wall)_/.test(m.name)) m.video.pause();
  };

  window.WAND = {
    szene(name) { const s = SZ[name]; if (!s) return; hint = s; const n = Math.floor(S.bar() + .5); hintBis = n + 16; if (s === 'drop') dropLine = n; },
    zeige(name) { forced = name; },
    get jetzt() { return cur && { familie: cur.fam, name: cur.name, takt: picLine, abschnitt: sec, eintrag: cur.t ? [cur.t.P[cur.i][0], cur.t.P[cur.i][1]] : null }; },
    get liste() { return liste().map(x => `${x.fam}:${x.name}`); },
    jobs, ST, V, K, T, RT, track, trackUnit, modusUnit, MODI };

  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), box = new THREE.Box3();
  const inView = () => { pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv); box.setFromObject(panel); return frustum.intersectsBox(box); };

  updaters.push((t, dt) => {
    const bar = S.bar(), beat = S.beat(), bpm = S.bpm, BEAT = 60 / bpm, BAR = 4 * BEAT, st = S.st;
    now += dt;
    const nb = Math.floor(bar + .5);                         // the nearest bar line: a change begins half a bar before it
    mediaTarget = 0;
    if (forced && !planning && byName(forced)) { const x = byName(forced); forced = null; next = null; plan(x.fam, x.name).then(() => { if (next) show(next, Math.floor(S.bar() + .5)); }); }
    else if (!cur) { if (!planning && next) show(next, nb); else if (!planning && (clips(/^film_/).length >= 20 || performance.now() - born > 6000)) plan(); }
    else {
      // the next picture is made ready halfway through the running one
      if (!next && !planning && !forced && !fest && bar - picLine >= 8) plan();
      if (nb !== seen) {
        const s = sectionAt(nb), age = nb - picLine;
        // pictures from the notes come and go on phrase starts and stay their 16 to 32 bars; without code they leave on the next line
        const phrase = (nb - 1) % 8 === 0, reif = cur.nv ? (phrase && age >= cur.nv.takte) || (!names('noten').length && (nb - 1) % 4 === 0)
          : next?.nv ? phrase && age >= 16 : (age >= 16 && (nb - 1) % 4 === 0) || (s === 'drop' && sec !== 'drop' && age >= 12);
        if (next && !planning && s !== 'build' && reif) show(next, nb);
        sec = s;
      }
    }
    seen = nb;

    // ---- the stems, calmed: nothing jumps with a hit
    tt += dt; ST.now = tt; ST.beat = beat; ST.bar = bar;
    listen(); if (an) an.getByteFrequencyData(bins);
    const kickOn = st ? st.kick : true, nowS = t;
    feed(B.low, dt, nowS, bpm >= 150 ? .3 : .2); feed(B.bass, dt, nowS, .1); feed(B.mid, dt, nowS, .1); feed(B.high, dt, nowS, .08);
    const slow = (x, goal, rate) => x + (goal - x) * (1 - Math.exp(-dt * rate));
    const bph = beat - Math.floor(beat), build = sec === 'build' ? Math.max(0, Math.min(1, 1 - S.toDrop() / 8)) : 0;
    V.kick = kickOn ? Math.exp(-bph * 3) * Math.min(1, B.low.n) * (B.low.v > .03 ? 1 : 0) : 0;
    V.bass = B.bass.n * B.bass.n; V.pad = B.mid.n; V.syn = Math.max(0, B.mid.n * 1.6 - .6); V.voc = Math.max(0, B.mid.n - B.bass.n * .5);
    V.brass = sec === 'break' ? B.mid.n * .9 : sec === 'drop' ? B.mid.n * .5 : .1; V.fx = build * .8; V.roll = build * build;
    V.hat = B.high.n; V.snare = B.high.n * .5; V.perc = B.high.n * .5; V.gtr = B.mid.n; V.ww = V.syn; V.acid = V.syn;
    for (const k in CALM) K[k] = slow(K[k] || 0, (V[k] || 0) * CALM[k], k === 'kick' ? 7 : 2.5);
    K.vpitch = 0;

    // ---- the wall itself: brightness breathes over two bars and never moves faster than half a bar
    const F = window.UMBAU?.farben, x = Math.min(1, Math.max(0, (bar - trans) / 1.5));
    WU.x.value = x; if (F) WU.farbe.value.copy(F.a);
    if (x >= 1 && videoOld) { if (videoOld !== video) videoOld.video.pause(); videoOld = null; }
    const want = !cur ? 0 : (window.TAENZER?.wand ? .22 : .62) * (window.UMBAU?.jetzt === 'club' && (sec === 'break' || S.art === 'break') ? .45 : sec === 'break' ? .8 : sec === 'drop' ? 1.12 : 1) * (1 + .06 * Math.sin(bar * Math.PI));
    const step = dt * .5 / (BAR / 2); hell += Math.max(-step, Math.min(step, want - hell)); WU.hell.value = hell;
    if (x >= 1 && altNoten) { altNoten.frei(); altNoten = null; }
    if ((cur?.nv || altNoten) && screen.visible && !window.ZWISCHEN?.voll && inView()) (cur.nv || altNoten).render();
    if (!cur || !cur.scene) return;

    // ---- the source's uniforms (the tracks as in 15z, on the live clock, but calm)
    WSU.uTime.value += dt * .55;
    WSU.uBass.value = slow(WSU.uBass.value, A.bass * .6, 2.5); WSU.uMid.value = slow(WSU.uMid.value, A.mid * .5, 2); WSU.uHigh.value = slow(WSU.uHigh.value, A.high * .3, 2);
    WSU.uBeat.value = K.kick * .3;
    SU.uAsp.value = 16 / 9; SU.uLed.value = 0; SU.uMediaOn.value = 0; SU.uBright.value = 1; SU.uInvert.value = 0; SU.uFlash.value = 0;
    SU.uFrac.value = 0; SU.uTrans.value = 1; SU.uShape.value = 0; SU.uUnder.value = 0; SU.uSil.value = 0; SU.uMorph.value = 1;
    SU.uBeatN.value = Math.floor(beat); SU.uBeatF.value = bph; SU.uPalOn.value = 1; SU.uStems.value = 1;
    SU.uKick.value = K.kick; SU.uHat.value = 0; SU.uPad.value = K.pad; SU.uFx.value = K.fx * .5; SU.uSnare.value = 0; SU.uBassS.value = K.bass * .5;
    for (const v of SU.uNotes.value) v.set(0, 0, 99, 0);
    for (const v of SU.uBubbles.value) v.set(0, 99, 0, 0);
    drift += dt * .008; SU.uDrift.value.set(Math.sin(drift * .7) * .1, 1 + .02 * Math.sin(drift * 1.3));
    const speed = (.35 + K.bass * .25) * (sec === 'break' ? .6 : sec === 'drop' ? 1.2 : 1);
    const kp = palReset ? 1 : 1 - Math.exp(-dt * .6); palReset = false;
    const half = j => j === 1 ? F.b : j === 2 ? F.c : F.a;    // the palette follows the chapter by half: every second colour (mixing all of them turned brown)
    let pal = null;
    if (cur.t) { const { C, P } = cur.t; for (let j = cur.i; j >= 0 && !pal; j--) if (P[j][2].pal) pal = C.PAL[P[j][2].pal]; pal = pal || Object.values(C.PAL)[0]; }
    for (let j = 0; j < 4; j++) { if (pal) PC.set(pal[j]); else PC.copy(BASE[j]); if (F && j % 2) PC.lerp(half(j), .85); SU.uPal.value[j].lerp(PC, kp); }
    SU.uTintA.value.copy(SU.uPal.value[1]); SU.uTintB.value.copy(SU.uTintA.value);
    if (cur.t) {
      const { C, P } = cur.t, i = cur.i, [b1, mode, o] = P[i];
      const opt = (key, def) => { if (key in OFF) return OFF[key]; for (let j = i; j >= 0; j--) if (P[j][2][key] != null) return P[j][2][key]; return def; };
      // the programme stands on the chosen entry and walks slowly to and fro over its bars
      const len = Math.max(1, Math.min(16, (P[i + 1]?.[0] ?? b1 + 8) - b1)), since = bar - line;
      const q = (Math.max(0, since) / (len * 2)) % 2, into = q > 1 ? 2 - q : q, barPos = b1 + into * len;
      SU.uMode.value = SU.uPrevMode.value = mode; SU.uMirror.value = o.mirror ?? 0; SU.uUp.value = o.up ? 1 : 0;
      if (o.grow) SU.uGrow.value = slow(SU.uGrow.value, o.grow[0] + (o.grow[1] - o.grow[0]) * into, 1);
      const sg = opt('seg', [6, 6]); SU.uSeg.value = Math.round(sg[0] + (sg[1] - sg[0]) * into);
      fly += dt * Math.min(.5, o.fly ?? .4) * speed; SU.uFly.value = fly;
      C.update?.({ tt, dt, barPos, beatPos: beat, i, o, into, since: into * len, opt, stem, SU: WSU, ST, BAR, BEAT, T0: tt - (bar - 1) * BAR });
    } else {
      SU.uMode.value = SU.uPrevMode.value = MODI[cur.name]; SU.uMirror.value = 0; SU.uGrow.value = 0;
      fly += dt * .4 * speed; SU.uFly.value = fly;
    }
    SU.uHud.value = 0; SU.uWild.value = 0; SU.uShatter.value = 0; SU.uSiren.value = 0; SU.uSnow.value = 0; SU.uPull.value = 0; SU.uFlash.value = 0; SU.uInvert.value = 0;
    if (screen.visible && inView()) draw(cur.scene, RT[slot]);
  });
}
