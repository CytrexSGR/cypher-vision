// Cypher Vision · 01-audio (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ---------------------------------------------------------------- Audio
const FFT_N = 512;                       // bins in the audio texture
const audioData = new Uint8Array(FFT_N * 2); // row 0 spectrum, row 1 waveform
const audioTex = new THREE.DataTexture(audioData, FFT_N, 2, THREE.RedFormat, THREE.UnsignedByteType);
audioTex.magFilter = audioTex.minFilter = THREE.LinearFilter;

const A = { ctx: null, analyser: null, source: null, el: null, mode: 'demo',
            bass: 0, mid: 0, high: 0, level: 0, beat: 0, beatCount: 0, lastBeat: 0, hist: [],
            bpm: 0, phase: 0, eighthTick: false, section: 'normal', sectionStart: 0, sectionBeat: 0, intensity: .5 };
const freq = new Uint8Array(1024), wave = new Uint8Array(2048);
const statusEl = document.getElementById('status');

function ensureCtx() {
  if (!A.ctx) {
    A.ctx = new AudioContext();
    A.analyser = A.ctx.createAnalyser();
    A.analyser.fftSize = 2048;
    A.analyser.smoothingTimeConstant = 0.72;
  }
  if (A.ctx.state === 'suspended') A.ctx.resume();
}
function disconnect() {
  if (A.source) { try { A.source.disconnect(); } catch {} A.source = null; }
  if (A.stream) { A.stream.getTracks().forEach(t => t.stop()); A.stream = null; }
  if (A.el) { A.el.pause(); A.el = null; }
  stopSynth();
}
async function capture(deviceId) {
  ensureCtx(); disconnect();
  const audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  if (deviceId) audio.deviceId = { exact: deviceId };
  try {
    A.stream = await navigator.mediaDevices.getUserMedia({ audio });
  } catch (e) { statusEl.textContent = 'no access: ' + e.name; return; }
  A.source = A.ctx.createMediaStreamSource(A.stream);
  A.source.connect(A.analyser);           // not to destination: no feedback
  A.mode = 'live';
  // first time without a chosen device: switch to the monitor of the main output (what the DJ plays)
  if (!deviceId) {
    const want = (new URLSearchParams(location.search).get('listen') || 'cypher,iec958,digital').toLowerCase().split(',');
    const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && /monitor|cypher/i.test(d.label));
    const pick = want.map(w => devs.find(d => d.label.toLowerCase().includes(w))).find(Boolean) || devs.find(d => !/hdmi/i.test(d.label));
    const cur = A.stream.getAudioTracks()[0]?.getSettings().deviceId;
    if (pick && pick.deviceId !== cur) return capture(pick.deviceId);
  }
  const label = A.stream.getAudioTracks()[0]?.label || 'input';
  statusEl.textContent = 'live · ' + label;
  await listDevices(A.stream.getAudioTracks()[0]?.getSettings().deviceId);
}
async function listDevices(current) {
  const sel = document.getElementById('devices');
  const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
  sel.innerHTML = '';
  for (const d of devs) {
    const o = document.createElement('option');
    o.value = d.deviceId; o.textContent = d.label || d.deviceId.slice(0, 8);
    if (d.deviceId === current) o.selected = true;
    sel.appendChild(o);
  }
  sel.style.display = devs.length ? '' : 'none';
  // remember the monitor choice for the next start
  sel.onchange = () => { try { localStorage.setItem('cv-device', sel.value); } catch {} capture(sel.value); };
}
function playFile(file) { playUrl(URL.createObjectURL(file), file.name); }
function playUrl(url, name) {
  ensureCtx(); disconnect();
  A.el = new Audio(url);
  A.name = name;                                   // which track: 12b-cues loads its markers by this name
  A.el.loop = true;
  A.source = A.ctx.createMediaElementSource(A.el);
  A.source.connect(A.analyser);
  A.source.connect(A.ctx.destination);
  A.el.play();
  A.mode = 'file';
  statusEl.textContent = 'file · ' + name;
}
// tracks in ./tracks (served by serve.py) get a play button each
fetch('tracks.json').then(r => r.ok ? r.json() : []).then(list => {
  const box = document.getElementById('tracks');
  for (const f of list) {
    const b = document.createElement('button');
    b.textContent = '▶ ' + f.replace(/\.[^.]+$/, '');
    b.onclick = () => playUrl('tracks/' + encodeURIComponent(f), f);
    box.appendChild(b);
  }
}).catch(() => {});
document.getElementById('btnCapture').onclick = () => {
  let saved = null; try { saved = localStorage.getItem('cv-device'); } catch {}
  capture(saved);
};
document.getElementById('btnFile').onclick = () => document.getElementById('file').click();
document.getElementById('file').onchange = e => e.target.files[0] && playFile(e.target.files[0]);
document.getElementById('btnDemo').onclick = () => startSynth();
// microphone permission already granted: listen right away
navigator.permissions?.query({ name: 'microphone' }).then(p => { if (p.state === 'granted') document.getElementById('btnCapture').click(); }).catch(() => {});
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => {
  e.preventDefault();
  for (const f of e.dataTransfer.files) {
    if (f.type.startsWith('audio/')) playFile(f);
    else if (f.type.startsWith('image/') || f.type.startsWith('video/')) addMedia(URL.createObjectURL(f), f.type, f.name);
  }
});
document.getElementById('btnMedia').onclick = () => document.getElementById('mfile').click();
document.getElementById('mfile').onchange = e => { for (const f of e.target.files) addMedia(URL.createObjectURL(f), f.type, f.name); };

function bandAvg(a, b) { let s = 0; for (let i = a; i < b; i++) s += freq[i]; return s / ((b - a) * 255); }


// ---- audible demo track: 124 BPM techno, synthesised live, same structure as the silent pulse
// 128 beats: 64 groove, 16 break, 16 build, 32 drop
const SYN = { timer: null, master: null, start: 0, step: 0, noise: null };
function stopSynth() {
  if (SYN.timer) { clearInterval(SYN.timer); SYN.timer = null; }
  if (SYN.master) { try { SYN.master.disconnect(); } catch {} SYN.master = null; }
}
function startSynth() {
  ensureCtx(); disconnect();
  const ctx = A.ctx;
  if (!SYN.noise) {
    SYN.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = SYN.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  SYN.master = ctx.createGain(); SYN.master.gain.value = .55;
  const comp = ctx.createDynamicsCompressor(); SYN.master.connect(comp);
  comp.connect(A.analyser); comp.connect(ctx.destination);
  SYN.start = ctx.currentTime + .1; SYN.step = 0;
  A.mode = 'synth'; statusEl.textContent = 'demo track (sound)';
  const spb = 60 / 124, s16 = spb / 4;
  const env = (g, t, peak, a, d) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const kick = (t, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
    env(g, t, v, .002, .32); o.connect(g).connect(SYN.master); o.start(t); o.stop(t + .4); };
  const noiseHit = (t, v, type, f, q, d) => { const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = SYN.noise;
    fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(g, t, v, .001, d); n.connect(fl).connect(g).connect(SYN.master); n.start(t, Math.random() * .5); n.stop(t + d + .05); };
  const note = (t, hz, v, d, cutoff, type = 'sawtooth') => { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz; fl.type = 'lowpass'; fl.frequency.setValueAtTime(cutoff * 3, t); fl.frequency.exponentialRampToValueAtTime(cutoff, t + d * .6); fl.Q.value = 6;
    env(g, t, v, .005, d); o.connect(fl).connect(g).connect(SYN.master); o.start(t); o.stop(t + d + .1); };
  const pad = (t, hzs, v, d) => { for (const hz of hzs) for (const det of [-6, 6]) { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = det; fl.type = 'lowpass'; fl.frequency.value = 900;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(fl).connect(g).connect(SYN.master); o.start(t); o.stop(t + d + .05); } };
  const A1 = 55, chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]];
  const bassLine = [A1, A1, 65.4, 49];
  SYN.timer = setInterval(() => {
    const ahead = ctx.currentTime + .12;
    while (SYN.start + SYN.step * s16 < ahead) {
      const t = SYN.start + SYN.step * s16, st = SYN.step % 16, beat = Math.floor(SYN.step / 4), pos = beat % 128, bar = Math.floor(pos / 4);
      const part = pos < 64 ? 'groove' : pos < 80 ? 'break' : pos < 96 ? 'build' : 'drop';
      const bk = (pos - 80) / 16;                                      // 0..1 through the build
      if (st % 4 === 0) {                                              // on the beat
        if (part === 'groove' || part === 'drop') kick(t, part === 'drop' ? 1 : .85);
        if (part === 'build' && pos >= 92) kick(t, .6);
        if ((part === 'groove' || part === 'drop') && (st === 4 || st === 12)) noiseHit(t, .35, 'bandpass', 1800, 1, .16);
        if (st === 0 && (part === 'break' || part === 'build' || pos % 16 === 0)) pad(t, chords[bar % 4], part === 'break' ? .05 : .03, spb * 4);
      }
      if (part === 'groove' || part === 'drop') {
        if (st % 4 === 2) noiseHit(t, .22, 'highpass', 7500, 1, .05);  // offbeat hat
        if (part === 'drop' && st % 2 === 1) noiseHit(t, .1, 'highpass', 9000, 1, .03);
        if (st % 4 === 2 || (part === 'drop' && st % 4 === 3)) note(t, bassLine[bar % 4], part === 'drop' ? .5 : .4, s16 * 1.6, 220);
      }
      if (part === 'build') {
        const div = bk < .5 ? 4 : bk < .85 ? 2 : 1;                    // snare roll gets faster
        if (st % div === 0) noiseHit(t, .12 + bk * .3, 'bandpass', 1800 + bk * 1500, 1, .1);
        if (st === 0 && pos === 80) {                                  // noise riser over the whole build
          const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = SYN.noise; n.loop = true;
          fl.type = 'bandpass'; fl.Q.value = 3; fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(8000, t + spb * 16);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + spb * 16);
          n.connect(fl).connect(g).connect(SYN.master); n.start(t); n.stop(t + spb * 16);
        }
      }
      if (part === 'break' && st % 8 === 0) note(t, chords[bar % 4][0] * 2, .08, spb * 1.5, 1800, 'triangle');
      SYN.step++;
    }
  }, 25);
}

// ---- tempo: onset curve -> autocorrelation -> BPM, then a phase-locked beat grid
const TEMPO = { rate: 50, n: 400, buf: new Float32Array(400), w: 0, acc: 0, peak: 0, prev: new Float32Array(48),
                est: 0, pending: 0, pendingN: 0, period: 0, next: 0, half: false, conf: 0 };
function onsetFrom(data) {               // spectral flux of the lower spectrum
  let f = 0;
  for (let i = 1; i < 48; i++) { const v = data[i] / 255; f += Math.max(0, v - TEMPO.prev[i]) * (i < 12 ? 2 : 1); TEMPO.prev[i] = v; }
  return f;
}
function tempoSample(o, t) {            // fixed 50 Hz on the real clock (frame dt is clamped, the clock is not)
  TEMPO.peak = Math.max(TEMPO.peak, o);
  if (!TEMPO.t0) TEMPO.t0 = t;
  const due = Math.floor((t - TEMPO.t0) * TEMPO.rate);
  while (TEMPO.w < due) { TEMPO.buf[TEMPO.w++ % TEMPO.n] = TEMPO.peak; TEMPO.peak = 0; }
}
function tempoEstimate(t) {
  const N = 300; if (TEMPO.w < N) return;
  const o = new Float32Array(N); let mean = 0;
  for (let i = 0; i < N; i++) { o[i] = TEMPO.buf[(TEMPO.w - N + i) % TEMPO.n]; mean += o[i]; }
  mean /= N; let energy = 0;
  for (let i = 0; i < N; i++) { o[i] -= mean; energy += o[i] * o[i]; }
  if (energy < 1e-4) return;                                  // silence: keep the old grid running
  const at = x => { const i = Math.floor(x), f = x - i; return i < 0 ? 0 : o[i] * (1 - f) + (o[i + 1] ?? 0) * f; };
  const score = bpm => { const lag = TEMPO.rate * 60 / bpm; let ac = 0;
    for (let i = Math.ceil(lag * 2); i < N; i++) ac += o[i] * (at(i - lag) + .5 * at(i - 2 * lag));
    return ac * Math.exp(-.5 * Math.pow(Math.log2(bpm / 122) / .55, 2)); };   // prefer the usual dance range
  let best = 0, bestBpm = 0;
  for (let bpm = 75; bpm <= 175; bpm += .5) { const sc = score(bpm); if (sc > best) { best = sc; bestBpm = bpm; } }
  if (bestBpm) {                                              // parabola through the neighbours: sub-step tempo
    const l = score(bestBpm - .5), r = score(bestBpm + .5), den = l - 2 * best + r;
    if (den < 0) bestBpm += .5 * .5 * (l - r) / den;
  }
  TEMPO.conf = best / energy;
  if (!bestBpm || TEMPO.conf < .25) return;
  // accept a new tempo only when it shows up twice; small drifts are averaged in
  if (A.bpm && Math.abs(bestBpm - A.bpm) / A.bpm < .04) A.bpm = A.bpm * .8 + bestBpm * .2;
  else if (TEMPO.pending && Math.abs(bestBpm - TEMPO.pending) / TEMPO.pending < .03) { if (++TEMPO.pendingN >= 2) { A.bpm = bestBpm; TEMPO.pendingN = 0; } }
  else { TEMPO.pending = bestBpm; TEMPO.pendingN = 1; if (!A.bpm) A.bpm = bestBpm; }
  if (!A.bpm) return;                                         // still waiting for the second sighting: no tempo, no phase (60/0 made the phase loop endless)
  TEMPO.period = 60 / A.bpm;
  // phase: which offset inside one period collects the most onsets
  const P = TEMPO.rate * TEMPO.period; let bp = 0, bphi = 0;
  for (let phi = 0; phi < P; phi += .5) { let sum = 0; for (let x = N - 1 - phi; x >= 0; x -= P) sum += at(x); if (sum > bp) { bp = sum; bphi = phi; } }
  const lastBeat = t - bphi / TEMPO.rate, predicted = lastBeat + TEMPO.period;
  if (!TEMPO.next) TEMPO.next = predicted;
  else {
    let err = predicted - TEMPO.next; err -= Math.round(err / TEMPO.period) * TEMPO.period;
    TEMPO.next += err * .35;                                  // nudge the grid, no jumps
  }
}
// ---- song sections: break, build, drop from short against long energy
const SEC = { eS: 0, eL: 0, bS: 0, bL: 0, hS: 0, hL: 0, cand: null, candT: 0, eMin: 0, hMin: 0, bRef: 0 };
function setSection(name, t) {
  if (A.section === name) return;
  A.section = name; A.sectionStart = t; A.sectionBeat = A.beatCount;
  if (typeof onSection === 'function') onSection(name);
}
function updateSection(t, dt) {
  const ema = (v, x, tau) => v + (x - v) * (1 - Math.exp(-dt / tau));
  SEC.eS = ema(SEC.eS, A.level, .8); SEC.eL = ema(SEC.eL, A.level, 14);
  SEC.bS = ema(SEC.bS, A.bass, .5); SEC.bL = ema(SEC.bL, A.bass, 12);
  SEC.hS = ema(SEC.hS, A.high, 1); SEC.hL = ema(SEC.hL, A.high, 8);
  const sec = A.section, inSec = t - A.sectionStart;
  if (sec === 'break') { SEC.eMin = Math.min(SEC.eMin, SEC.eS); SEC.hMin = Math.min(SEC.hMin, SEC.hS); }
  const bassGone = SEC.bS < .45 * SEC.bL;
  const bassBack = (sec === 'break' || sec === 'build') ? SEC.bS > .75 * SEC.bRef : SEC.bS > .8 * SEC.bL && SEC.bS > .12;
  // a condition has to hold a moment before it counts
  const hold = (name, cond, secs) => { if (!cond) { if (SEC.cand === name) SEC.cand = null; return false; }
    if (SEC.cand !== name) { SEC.cand = name; SEC.candT = t; } return t - SEC.candT > secs; };
  if ((sec === 'normal' || sec === 'drop') && hold('break', bassGone && SEC.eS < .85 * SEC.eL, .6) && !(sec === 'drop' && inSec < 6)) { setSection('break', t); SEC.eMin = SEC.eS; SEC.hMin = SEC.hS; SEC.bRef = SEC.bL; }
  else if (sec === 'break' && bassBack) setSection('drop', t);
  else if (sec === 'break' && inSec > 2 && hold('build', SEC.eS > SEC.eMin * 1.45 || SEC.hS > SEC.hMin * 1.7 + .02, .5)) setSection('build', t);
  else if (sec === 'build' && bassBack) setSection('drop', t);
  else if (sec === 'drop' && A.beatCount - A.sectionBeat >= 32 && !bassGone) setSection('normal', t);
  A.intensity = sec === 'build' ? Math.min(1, inSec / 14) : sec === 'drop' ? 1 : sec === 'break' ? 0 : .5;
}

function updateAudio(t, dt) {
  let bass, mid, high;
  if (A.mode === 'demo') {
    // synthetic 124 BPM track with a real structure: 64 beats groove, 16 break, 16 build, 32 drop
    const bp = 60 / 124, beatF = t / bp, ph = beatF % 1, pos = Math.floor(beatF) % 128;
    const part = pos < 64 ? 'groove' : pos < 80 ? 'break' : pos < 96 ? 'build' : 'drop';
    const kick = Math.exp(-ph * 7);
    A.demoPart = part; A.demoPh = ph;                      // ground truth for checking the trackers
    const buildK = part === 'build' ? (pos - 80 + ph) / 16 : 0;
    bass = part === 'break' ? .03 : part === 'build' ? .04 + (pos >= 92 ? kick * .5 : 0) : kick * (part === 'drop' ? 1 : .85) + .05;
    mid = part === 'break' ? .3 + .15 * Math.sin(t * .8) : .35 + .25 * Math.sin(t * 1.3) * Math.sin(t * .37) + buildK * .3;
    const hatDiv = part === 'build' ? (buildK > .5 ? 4 : 2) : 2, hp = (beatF * hatDiv) % 1;
    high = part === 'break' ? .08 : (part === 'build' ? .25 + buildK * .6 : (Math.floor(beatF * 2) % 2 ? .2 : .55)) * Math.exp(-hp * 5);
    for (let i = 0; i < FFT_N; i++) {
      const x = i / FFT_N;
      const v = bass * Math.exp(-x * 18) + mid * 0.6 * Math.exp(-Math.abs(x - 0.18) * 12)
              + high * 0.5 * Math.exp(-Math.abs(x - 0.55) * 6) + 0.08 * Math.random() * (1 - x);
      audioData[i] = Math.min(255, v * 255);
      audioData[FFT_N + i] = 128 + 90 * bass * Math.sin(i * 0.11 + t * 9) * Math.sin(i * 0.013 + t);
    }
  } else {
    if (A.mode === 'synth') { const pos = Math.floor((A.ctx.currentTime - SYN.start) / (60 / 124)) % 128; A.demoPart = pos < 64 ? 'groove' : pos < 80 ? 'break' : pos < 96 ? 'build' : 'drop'; A.demoPh = (((A.ctx.currentTime - SYN.start) / (60 / 124)) % 1 + 1) % 1; }
    A.analyser.getByteFrequencyData(freq);
    A.analyser.getByteTimeDomainData(wave);
    // log-ish mapping of 1024 bins onto FFT_N texels
    for (let i = 0; i < FFT_N; i++) {
      const x = i / FFT_N;
      const idx = Math.min(1023, Math.floor(Math.pow(x, 1.9) * 700) + 1);
      audioData[i] = freq[idx];
      audioData[FFT_N + i] = wave[i * 4];
    }
    bass = bandAvg(1, 10); mid = bandAvg(10, 90); high = bandAvg(90, 400);
  }
  // tempo tracking runs the same way for live input, files and the demo
  tempoSample(onsetFrom(audioData), t);
  if (t - TEMPO.est > .5) { TEMPO.est = t; tempoEstimate(t); }
  A.eighthTick = false;
  if (A.bpm && A.level < .02 && t - A.lastLoud > 4) { A.bpm = 0; TEMPO.next = 0; TEMPO.pending = 0; TEMPO.pendingN = 0; }   // music stopped: drop the grid
  if (A.level >= .02) A.lastLoud = t;
  // a world that knows its track's grid (A.grid = { track, t0, bpm }, measured) clocks the beats from the track time:
  // the detector drifts (121.9 for a 122 track) and has no phase in a kickless intro
  const G = A.grid;
  if (G && A.mode === 'file' && A.el && A.name === G.track) {
    const per = 60 / G.bpm, pos = (A.el.currentTime - G.t0) / per, b = Math.floor(pos);
    A.bpm = G.bpm; A.phase = pos - b; A.lastLoud = t;
    if (b !== A.gridBeat) {
      A.gridBeat = b; A.beatCount = Math.max(0, b) - 1;          // beatHit counts it up: beatCount is the track's beat index
      if (b >= 0 && !A.el.paused) beatHit(t); else A.beatCount++;
      A.eighthTick = true;
    } else if (A.phase >= .5 && !A.gridHalf) { A.gridHalf = true; A.eighthTick = true; }
    if (A.phase < .5) A.gridHalf = false;
  } else if (A.bpm && TEMPO.next) {
    if (t - TEMPO.next > TEMPO.period * 2) TEMPO.next = t;    // fell behind (tab was hidden): resync
    if (t >= TEMPO.next) { beatHit(t); TEMPO.next += TEMPO.period; TEMPO.half = false; A.eighthTick = true; }
    else if (!TEMPO.half && t >= TEMPO.next - TEMPO.period / 2) { TEMPO.half = true; A.eighthTick = true; }
    A.phase = 1 - (TEMPO.next - t) / TEMPO.period;
  } else {
    // no tempo yet: fall back to raw bass peaks
    A.hist.push(bass); if (A.hist.length > 45) A.hist.shift();
    const avg = A.hist.reduce((s, v) => s + v, 0) / A.hist.length;
    if (bass > avg * 1.25 && bass > 0.18 && t - A.lastBeat > 0.27) { beatHit(t); A.eighthTick = true; }
    // silence: an idle clock at 120 BPM keeps games and show alive until music comes back
    else if (t - A.lastBeat > .5) { beatHit(t); A.eighthTick = true; A.idleHalf = t + .25; }
    else if (A.idleHalf && t >= A.idleHalf) { A.idleHalf = 0; A.eighthTick = true; }
    A.phase = Math.min(1, (t - A.lastBeat) / .5);                 // phase without a tempo grid: idle clock or raw beats
  }
  audioTex.needsUpdate = true;
  const k = 1 - Math.exp(-dt * 14);
  A.bass += (bass - A.bass) * k; A.mid += (mid - A.mid) * k; A.high += (high - A.high) * k;
  A.level = (A.bass + A.mid + A.high) / 3;
  A.beat *= Math.exp(-dt * 6);
  updateSection(t, dt);
}
function beatHit(t) { if (A.mode === 'demo' || A.mode === 'synth') A.gridErr = A.demoPh > .5 ? A.demoPh - 1 : A.demoPh; A.lastBeat = t; A.beat = 1; A.beatCount++; onBeat(); }
// browsers start audio only after a user gesture: any click wakes it up
addEventListener('pointerdown', () => { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); });
