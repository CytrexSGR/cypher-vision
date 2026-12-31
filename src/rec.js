// Cypher Vision · rec (classic script in <head>, before everything else; does nothing without ?rec in the URL)
// ================================================================ Offline recording in virtual time
// The page stops following the wall clock: performance.now, Date.now, requestAnimationFrame and the timers run on a
// virtual clock that advances exactly one frame at a time. Each frame: timers due (the director), the clips on the wall
// are seeked to their virtual playhead, the scene renders, the pixels go to serve.py, which pipes them into ffmpeg
// and lays the track underneath. Nothing can stutter, however slow a frame is.
// The analyser is replaced by the same maths on the decoded track (Blackman window, 2048 FFT, smoothing .72,
// -100…-30 dB), so the visuals react as they do live.
// URL: ?rec&from=<bar>&to=<bar>&fps=60&w=1920&h=1080&out=<name>   (bars as in the shot list, both inclusive)
(() => {
  const Q = new URLSearchParams(location.search);
  if (!Q.has('rec')) return;
  const FPS = +Q.get('fps') || 60, W = +Q.get('w') || 1920, H = +Q.get('h') || 1080;
  const real = { now: performance.now.bind(performance), raf: requestAnimationFrame.bind(window), dateNow: Date.now,
                 st: setTimeout.bind(window), si: setInterval.bind(window), ct: clearTimeout.bind(window), ci: clearInterval.bind(window),
                 play: HTMLMediaElement.prototype.play, pause: HTMLMediaElement.prototype.pause };
  const REC = window.REC = { on: false, vt: 0, dateBase: 0 };
  let rafQ = [], nextId = 1e6;
  const timers = new Map();
  performance.now = () => REC.on ? REC.vt : real.now();
  Date.now = () => REC.on ? REC.dateBase + REC.vt : real.dateNow();
  window.requestAnimationFrame = cb => { if (!REC.on) return real.raf(cb); rafQ.push(cb); return 0; };
  window.setTimeout = (fn, ms = 0, ...a) => { if (!REC.on) return real.st(fn, ms, ...a); const id = nextId++; timers.set(id, { due: REC.vt + ms, fn, a }); return id; };
  window.setInterval = (fn, ms = 0, ...a) => { if (!REC.on) return real.si(fn, ms, ...a); const id = nextId++, every = Math.max(4, ms); timers.set(id, { due: REC.vt + every, fn, a, every }); return id; };
  window.clearTimeout = window.clearInterval = id => { if (!timers.delete(id)) { real.ct(id); real.ci(id); } };
  function runTimers(t) {
    for (;;) {
      let best = null, bid = 0;
      for (const [id, x] of timers) if (x.due <= t && (!best || x.due < best.due)) { best = x; bid = id; }
      if (!best) break;
      REC.vt = best.due;
      if (best.every) best.due += best.every; else timers.delete(bid);
      try { typeof best.fn === 'function' && best.fn(...best.a); } catch (e) { console.error(e); }
    }
    REC.vt = t;
  }
  // clips keep a virtual playhead; the element itself stays paused and is seeked to it
  HTMLMediaElement.prototype.play = function () { if (!REC.on || !(this instanceof HTMLVideoElement)) return real.play.call(this); this._vp = true; return Promise.resolve(); };
  HTMLMediaElement.prototype.pause = function () { if (!REC.on || !(this instanceof HTMLVideoElement)) return real.pause.call(this); this._vp = false; };
  // a world that sets currentTime (a burst restarting at 0) moves the virtual playhead too, else the next seek undoes it
  const ctProp = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
  Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', { configurable: true, get() { return ctProp.get.call(this); },
    set(x) { if (REC.on && this instanceof HTMLVideoElement) this._vt = x; ctProp.set.call(this, x); } });
  function seekShown(dt) {
    const jobs = [];
    const seek = (m, shown) => {
      const v = m.video; if (!v) return;
      if (v._vt === undefined) v._vt = v.currentTime;
      if (v._vp) { if (v._lock) v._vt = lockedTime(v); else { v._vt += dt * v.playbackRate; if (v.duration) v._vt %= v.duration; } }
      if (!shown) return;                                  // only clips on screen need their picture
      jobs.push(new Promise(ok => {
        const done = () => { m.tex.needsUpdate = true; ok(); };
        v.addEventListener('seeked', done, { once: true }); real.st(done, 3000);
        v.currentTime = v._vt;
      }));
    };
    for (const m of media) seek(m, (m === media[mediaIdx] && screenUniforms.uMediaOn.value > .005) || (wallSide.lt.L > 0 && m === media[wallSide.L]) || (wallSide.lt.R > 0 && m === media[wallSide.R]));
    // videos a world shows outside the wall (the underwater platforms): a paused element never presents a frame, so a
    // VideoTexture on it stays black in the recording. The world registers a getter of {video, tex} that are on screen now.
    // A video that was really playing before the recording started (play() was not yet ours) is paused here and keeps going virtually.
    for (const get of window.REC_VIDEOS || []) for (const m of get()) {
      if (m.video && m.video._vp === undefined) { m.video._vp = !m.video.paused; m.video._vt = m.video.currentTime; real.pause.call(m.video); }
      seek(m, true);
    }
    return Promise.all(jobs);
  }

  // ---- the analyser on the decoded track
  const N = 2048, SR = 48000;
  const win = Float32Array.from({ length: N }, (_, i) => .42 - .5 * Math.cos(2 * Math.PI * i / N) + .08 * Math.cos(4 * Math.PI * i / N));
  const re = new Float32Array(N), im = new Float32Array(N), smooth = new Float32Array(N / 2);
  function fft() {
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= N; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < N; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }
  const TR = { pcm: null, dur: 0, start: 0 };            // start: virtual ms at which track time 0 plays
  const trackTime = () => (REC.vt - TR.start) / 1000;
  const sampleAt = i => (i >= 0 && i < TR.pcm.length) ? TR.pcm[i] : 0;
  const fakeAnalyser = {
    getByteFrequencyData(out) {
      const end = Math.round(trackTime() * SR);
      for (let i = 0; i < N; i++) { re[i] = sampleAt(end - N + i) * win[i]; im[i] = 0; }
      fft();
      for (let k = 0; k < N / 2; k++) {
        smooth[k] = .72 * smooth[k] + .28 * Math.hypot(re[k], im[k]) / N;
        const db = 20 * Math.log10(smooth[k] || 1e-12);
        out[k] = Math.max(0, Math.min(255, Math.floor(255 * (db + 100) / 70)));
      }
    },
    getByteTimeDomainData(out) {
      const end = Math.round(trackTime() * SR);
      for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(255, Math.floor(128 * (1 + sampleAt(end - out.length + i)))));
    },
  };
  const fakeEl = { loop: false, get currentTime() { return trackTime(); }, pause() {}, play() {}, addEventListener() {} };

  async function start() {
    const status = t => { document.title = 'REC ' + t; console.log('[rec]', t); };
    // wait for the scene: every medium from media.json and the DJ
    const want = (await (await fetch('media.json')).json()).length;
    for (let i = 0; i < 600 && !(typeof media !== 'undefined' && typeof DJ !== 'undefined' && typeof startRegie === 'function' && media.length >= want && DJ.mixer); i++) await new Promise(r => real.st(r, 100));
    status(`scene ready: ${media.length}/${want} media`);
    const ab = await (await fetch('tracks/' + encodeURIComponent(REGIE.track))).arrayBuffer();
    const buf = await new OfflineAudioContext(1, 1, SR).decodeAudioData(ab);
    const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
    TR.pcm = new Float32Array(L.length); for (let i = 0; i < L.length; i++) TR.pcm[i] = (L[i] + R[i]) / 2;
    TR.dur = buf.duration;
    const BAR = 240 / REGIE.bpm, from = Math.max(1, +Q.get('from') || 1);
    const t0 = (from - 1) * BAR, t1 = Math.min(TR.dur, Q.get('to') ? +Q.get('to') * BAR : TR.dur);
    const frames = Math.round((t1 - t0) * FPS), pre = FPS;               // one second runs before the first frame kept
    // the picture size of the film, independent of the window
    const size = () => { renderer.setPixelRatio(1); renderer.setSize(W, H, false); composer.setPixelRatio(1); composer.setSize(W, H);
      camera.aspect = W / H; camera.updateProjectionMatrix(); Object.assign(renderer.domElement.style, { width: '100vw', height: 'auto' }); };
    size(); addEventListener('resize', () => real.st(size, 0));
    const out = Q.get('out') || `warehouse-rhythm_T${from}-${Q.get('to') || 'end'}_${FPS}fps`;
    const { token } = await (await fetch('/api/setup/token')).json(), ours = { 'X-Setup-Token': token };   // serve.py writes only for its own page
    const r = await fetch('/rec/start', { method: 'POST', headers: ours, body: JSON.stringify({ w: W, h: H, fps: FPS, ss: t0, t: t1 - t0, track: REGIE.track, out }) });
    if (!r.ok) { status('server refused: ' + await r.text()); return; }
    // from here on the page lives in virtual time
    playUrl = () => { disconnect(); A.el = fakeEl; A.analyser = fakeAnalyser; A.mode = 'file'; A.name = REGIE.track; };   // A.name: the worlds' Drehbuch runs only while their own track plays (TT() in 13/14b)
    REC.vt = real.now(); REC.dateBase = real.dateNow() - REC.vt; REC.on = true;
    for (const m of media) if (m.video) { m.video._vt = m.video.currentTime; m.video._vp = !m.video.paused; real.pause.call(m.video); }
    TR.start = REC.vt - (t0 - pre / FPS) * 1000;
    startRegie();
    // the tempo grid of the track is known: no need to wait for the tracker to find it
    A.bpm = REGIE.bpm; TEMPO.period = 60 / A.bpm; TEMPO.pendingN = 0;
    const ctNow = clock.elapsedTime + (REC.vt - clock.oldTime) / 1000, ta = trackTime();
    TEMPO.next = ctNow + (Math.ceil(ta / TEMPO.period) * TEMPO.period - ta);
    const ws = new WebSocket(`ws://${location.hostname}:${+location.port + 1}/?token=${encodeURIComponent(token)}`); ws.binaryType = 'arraybuffer';
    await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
    let acked = null; ws.onmessage = () => { const a = acked; acked = null; a && a(); };
    const gl = renderer.getContext(), px = new Uint8Array(W * H * 4), dtms = 1000 / FPS, t00 = real.now();
    let tv = REC.vt;
    for (let i = -pre; i < frames; i++) {
      const p0 = real.now(); tv += dtms; runTimers(tv);
      await seekShown(dtms / 1000); const p1 = real.now();
      const q = rafQ.length ? [...new Set(rafQ)] : [frame]; rafQ = [];   // an exception before the switch can have ended the loop
      for (const cb of q) cb(REC.vt); REC.rendered = (REC.rendered || 0) + q.length; REC.phase = A.phase;
      const p2 = real.now();
      if (i < 0) continue;
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); const p3 = real.now();
      await new Promise(ok => { acked = ok; ws.send(px); });
      const pr = REC.prof = REC.prof || [0, 0, 0, 0]; pr[0] += p1 - p0; pr[1] += p2 - p1; pr[2] += p3 - p2; pr[3] += real.now() - p3;
      if (i % FPS === 0) { const el = (real.now() - t00) / 1000, rate = (i + 1) / el;
        status(`[seek/render/read/send ms ${(REC.prof || []).map(x => Math.round(x / (i + 1))).join('/')}] ${i}/${frames} · bar ${Math.floor((t0 + i / FPS) / BAR) + 1} · ${rate.toFixed(1)} fps · rest ${((frames - i) / rate / 60).toFixed(1)} min`); }
    }
    stopRegie(); ws.close();
    const done = await (await fetch('/rec/end', { method: 'POST', headers: ours })).text();
    status('done · ' + done);
    REC.done = done;
  }
  REC.start = start;
  if (!Q.has('manual')) addEventListener('load', () => real.st(start, 500));
})();
