// Cypher Vision · 10-lights-show-camera (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// lights
scene.add(new THREE.HemisphereLight(0x4a6a9a, 0x080410, 0.6));
const riftLight = new THREE.DirectionalLight(0xaaccff, 1.2); riftLight.position.set(40, 120, -400); scene.add(riftLight);
const pulseA = new THREE.PointLight(0xff3322, 40, 40, 1.6); pulseA.position.set(-6, 6, 4); island.add(pulseA);
const pulseB = new THREE.PointLight(0x33ddff, 40, 40, 1.6); pulseB.position.set(6, 6, 4); island.add(pulseB);
const screenGlow = new THREE.PointLight(0x3388ff, 60, 120, 1.4); screenGlow.position.set(0, 30, -100); scene.add(screenGlow);

// ---------------------------------------------------------------- Media on the screen
const media = [];            // { tex, aspect, name, video? }
let mediaIdx = -1, mediaTarget = 0, mediaAuto = true;
const mediaInfo = document.getElementById('mediaInfo');
function addMedia(url, type, name) {
  if (type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/i.test(name)) {
    const v = document.createElement('video');
    Object.assign(v, { src: url, muted: true, loop: true, playsInline: true, preload: 'metadata', crossOrigin: 'anonymous' });
    v.addEventListener('loadedmetadata', () => {
      const tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace;
      media.push({ tex, aspect: v.videoWidth / v.videoHeight, name, video: v });
      afterAdd();
    }, { once: true });
    v.load();
  } else {
    new THREE.TextureLoader().load(url, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      media.push({ tex, aspect: tex.image.width / tex.image.height, name });
      afterAdd();
    });
  }
}
function afterAdd() {
  mediaInfo.textContent = media.length + ' media on the screen';
  if (mediaIdx < 0) showMedia(media.length - 1);
}
// shuffle bag: every medium comes once before any repeats, never the one just shown
let mediaBag = [];
function randomMedia() {
  if (media.length < 2) return 0;
  mediaBag = mediaBag.filter(i => i < media.length);
  if (!mediaBag.length) {
    mediaBag = [...media.keys()];
    for (let i = mediaBag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mediaBag[i], mediaBag[j]] = [mediaBag[j], mediaBag[i]]; }
    if (mediaBag[0] === mediaIdx) mediaBag.push(mediaBag.shift());
  }
  return mediaBag.shift();
}
function showMedia(i) {
  if (!media.length) return;
  const prev = media[mediaIdx];
  mediaIdx = (i + media.length) % media.length;
  const m = media[mediaIdx];
  screenUniforms.uMedia.value = m.tex; screenUniforms.uMediaAspect.value = m.aspect;
  screenUniforms.uStyle.value = /^(clipb|clipd|clipc)_/.test(m.name) ? 1 : 0;   // film footage gets the digital look
  if (prev?.video && prev !== m && !(typeof wallSide !== 'undefined' && (media[wallSide.L] === prev || media[wallSide.R] === prev))) prev.video.pause();          // never pause the clip we are about to show
  if (m.video) m.video.play().catch(() => setTimeout(() => m.video.play().catch(() => {}), 300));
  mediaTarget = 1; screenUniforms.uFlash.value = 1;
  mediaInfo.textContent = media.length + ' media · ' + m.name;
}
// two dancers behind the main one (the director's wall layers); level: 0 off, .3 in the dark, 1 in the light
const wallSide = { L: -1, R: -1, lt: { L: 0, R: 0 } };
function showSide(side, i, level = 1) {
  const m = media[i];
  if (i < 0 || !m) { wallSide.lt[side] = 0; return; }
  if (wallSide[side] !== i) {
    const old = media[wallSide[side]];
    if (old?.video && old !== media[mediaIdx] && old !== media[wallSide[side === 'L' ? 'R' : 'L']]) old.video.pause();
    wallSide[side] = i;
    screenUniforms['uSide' + side].value = m.tex; screenUniforms['uSide' + side + 'A'].value = m.aspect;
  }
  if (m.video?.paused) m.video.play().catch(() => {});
  wallSide.lt[side] = level;
}
function clearSides() { showSide('L', -1); showSide('R', -1); screenUniforms.uSil.value = 0; screenUniforms.uUnder.value = 0; }
updaters.push((t, dt) => {
  for (const s of ['L', 'R']) { const u = screenUniforms['uSide' + s + 'On']; u.value += (wallSide.lt[s] - u.value) * (1 - Math.exp(-dt * 4)); }
});
// beat lock: the music each dancer was filmed to has a beat grid (media/beats.json, tools/clip_beats.py). A locked clip
// runs at the rate that maps its beat onto the track's beat (one or two track beats per clip beat, whichever is nearer
// to the clip's own speed; slow = .5 doubles it) and is phased so that its beats land on the track's beats.
let CLIP_BEATS = {};
fetch('media/beats.json').then(r => r.ok ? r.json() : {}).then(j => { CLIP_BEATS = j; }).catch(() => {});
function beatLock(m, bpm, slow = 1) {
  const g = m && m.video && CLIP_BEATS[m.name];
  if (!g || g.beats.length < 2 || !A.el) { if (m?.video) m.video._lock = null; return false; }
  const v = m.video, Pt = 60 / g.bpm, Po = 60 / bpm;
  const grid = (new URLSearchParams(location.search).get('grid') === 'music' && g.musicBeats) ? g.musicBeats : g.beats;   // ?grid=music: the music's beats instead of her hits (A/B)
  const n = [1, 2].map(k => k / slow).sort((a, b) => Math.abs(Math.log(Pt / (a * Po))) - Math.abs(Math.log(Pt / (b * Po))))[0];
  const rate = Pt / (n * Po), b0 = grid[0], loopLen = Math.floor((g.dur - b0 - .05) / Pt) * Pt;
  const pv = v._vt ?? v.currentTime, k = Math.ceil(Math.max(0, pv - b0 - .03) / Pt);
  const a = b0 + ((k * Pt) % loopLen);                            // the clip beat that lands on the track beat now
  const t = A.el.currentTime, t0 = Math.round(t / Po) * Po;      // the nearest track beat (cuts sit on the beat)
  v._lock = { a, t0, rate, b0, loopLen };
  v.playbackRate = Math.min(4, Math.max(.25, rate));
  return true;
}
function lockedTime(v) {   // where a locked clip must be at the current track time
  const L = v._lock, x = L.a - L.b0 + (A.el.currentTime - L.t0) * L.rate;
  return L.b0 + ((x % L.loopLen) + L.loopLen) % L.loopLen;
}
// live: keep locked clips on their beat (in a recording src/rec.js sets the exact time every frame)
updaters.push(() => {
  if (window.REC?.on || !A.el) return;
  for (const m of media) { const v = m.video; if (!v || !v._lock || v.paused) continue;
    const want = lockedTime(v); if (Math.abs(v.currentTime - want) > .05) v.currentTime = want; }
});
// optional: everything in ./media is loaded at start (served by serve.py)
fetch('media.json' + (WELT !== 'insel' ? '?welt=' + WELT : '')).then(r => r.ok ? r.json() : []).then(list => list.forEach(f =>
  typeof f === 'string' ? addMedia('media/' + encodeURIComponent(f), '', f) : addFrames(f.name, f.frames.map(x => 'media/' + x)))).catch(() => {});

// frame sequences (an animated GIF taken apart): the poses land on the beat.
// Two beats per loop; each beat gets a third of the frames: the pose on the beat, the in-between just before the next.
function addFrames(name, urls) {
  Promise.all(urls.map(u => new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = fail; im.src = u; }))).then(imgs => {
    const c = document.createElement('canvas'); c.width = imgs[0].width; c.height = imgs[0].height;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    media.push({ tex, aspect: c.width / c.height, name, frames: imgs, ctx: c.getContext('2d'), cur: -1, beatsPerLoop: 2 });
    afterAdd();
  }).catch(() => {});
}
updaters.push(() => {
  const m = media[mediaIdx];
  if (!m || !m.frames || screenUniforms.uMediaOn.value < .01) return;
  const n = m.frames.length, perBeat = n / m.beatsPerLoop;
  const beatInLoop = A.beatCount % m.beatsPerLoop;
  const f = Math.floor(beatInLoop * perBeat + Math.max(0, Math.min(perBeat - 1, Math.floor((A.phase || 0) * perBeat))));   // phase can leave 0..1 while the grid resyncs
  if (f !== m.cur) { m.cur = f; m.ctx.drawImage(m.frames[f], 0, 0); m.tex.needsUpdate = true; }
});

// ---------------------------------------------------------------- Beat reactions
let modeLock = false;
// screen show: camera fills the view with the screen, the screen goes wild
const show = { on: false, start: 0 };
const chase = { start: 0, ship: 0 };
function startChase() { chase.start = A.beatCount; chase.ship = (chase.ship + 1) % 2; camMode = 'chase'; controls.enabled = false; }
function startShow() { show.on = true; show.start = A.beatCount; camMode = 'screen'; controls.enabled = false; mediaTarget = 0; }
function endShow() { show.on = false; camMode = 'auto'; screenUniforms.uMirror.value = 0; setMode(VIS[PROG.vi % VIS.length]); }
// song sections: the drop throws the big switches, the break calms everything down
function onSection(sec) {
  if (sec === 'drop') {
    if (camMode === 'auto' && !show.on && PROG.phase === 'vis') startShow();
    const free = SAT_GROUPS.filter(o => !o.g.userData.busy);
    if (free.length && SPACE.events.length < 2 && window.__skirmish) window.__skirmish.start();
    screenUniforms.uFlash.value = 1; screenUniforms.uInvert.value = 1;
  } else if (sec === 'break') {
    if (show.on) endShow();
    if (camMode === 'chase' || camMode === 'event') camMode = 'auto';
  }
}
// ---- screen programme: visuals and videos only. The arcade games run on the LED front of the DJ booth.
const VIS = [0, 12, 1, 7, 2, 13, 3, 14, 4, 12, 5, 15, 6];   // 7 and 12-15 carry the names, mostly hidden in noise
const VIS_STEP = 16;                                     // a new visual (or every third time a video) every 16 beats
const PROG = { phase: 'vis', start: 0, vi: 0 };
function startVisRun() {
  PROG.phase = 'vis'; PROG.start = A.beatCount; modeLock = false;
  setMode(VIS[PROG.vi % VIS.length]);
}
// ---- booth programme: one game at a time on the booth front, spectrum for 16 beats in between
const GAME_ORDER = [9, 10, 8, 11];                        // hopper, armada, asteroids, crawler
const GAMES = { 8: GAME, 9: FROG, 10: ARMADA, 11: CRAWL };
const LIFE_GAMES = [9, 10, 11];
let boothGame = -1;                                       // the game running on the booth, -1 = spectrum
const BOOTH = { start: 0, gi: 0, on: 0 };
function startBoothGame(m) {
  m = m ?? GAME_ORDER[BOOTH.gi++ % GAME_ORDER.length];
  if (LIFE_GAMES.includes(m)) GAMES[m].reset();          // a fresh game each time
  boothGame = m; BOOTH.start = A.beatCount;
  booth.userData.ledMat.uniforms.uGame.value = GAMES[m].tex;
}
function endBoothGame() { boothGame = -1; BOOTH.start = A.beatCount; }
function boothBeat() {
  const n = A.beatCount - BOOTH.start;
  if (boothGame < 0) { if (n >= 16) startBoothGame(); }
  else if (boothGame === 8 && n >= 48) endBoothGame();   // asteroids has no lives: 48 beats
}
updaters.push((t, dt) => {
  BOOTH.on += ((boothGame >= 0 ? 1 : 0) - BOOTH.on) * (1 - Math.exp(-dt * 4));
  booth.userData.ledMat.uniforms.uGameOn.value = BOOTH.on;
});
function onBeat() {
  boothBeat();
  // the names swap every 4 beats
  if (A.beatCount % 4 === 0) setWord(Math.floor(A.beatCount / 4));
  if (show.on) {
    const n = A.beatCount - show.start;
    if (n >= 32) { endShow(); return; }
    if (n % (A.level > .3 ? 1 : 2) === 0) { setMode([0, 1, 2, 3, 4, 5, 6, 7, 12, 12, 13, 14, 15][Math.floor(Math.random() * 13)]); screenUniforms.uFlash.value = .4; }
    if (n % 4 === 0) screenUniforms.uMirror.value = Math.floor(Math.random() * 3);
    if (n % 8 === 7) screenUniforms.uInvert.value = 1;
    return;
  }
  if (camMode === 'auto' && PROG.phase === 'vis' && A.beatCount % 96 === 48 && A.section !== 'break') { startShow(); return; }
  if (camMode === 'auto' && A.beatCount % 96 === 0 && window.__game3d && A.section !== 'break') { startChase(); return; }
  if (camMode === 'chase' && A.beatCount - chase.start >= 16) { camMode = 'auto'; return; }
  if (modeLock) return;
  const n = A.beatCount - PROG.start;
  if (n > 0 && n % VIS_STEP === 0) {
    PROG.vi++;
    // media loaded: every second slot shows the next image or video from the shuffle bag
    if (media.length && mediaAuto && PROG.vi % 2 === 0) { showMedia(randomMedia()); return; }
    mediaTarget = 0; setMode(VIS[PROG.vi % VIS.length]);
  }
}
function setMode(m) {
  if (m === 16) screenUniforms.uGame.value = DANCE.tex;
  screenUniforms.uMode.value = m; screenUniforms.uFlash.value = 1;
}

// ---------------------------------------------------------------- Camera
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.target.set(0, 6, -8); controls.enabled = false;
let camMode = 'auto';               // auto | free | screen
let focus = { dist: 0, x: 0, y: 0, mx: 0, my: 0 };
const camGoal = new THREE.Vector3(), lookGoal = new THREE.Vector3(), lookNow = new THREE.Vector3(0, 6, -8);

function fitDist() {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max((SCREEN.h / 2) / t, (SCREEN.w / 2) / (t * camera.aspect)) * 1.02;
}
function fillDist() {   // closest distance at which the screen still covers the whole view
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.min((SCREEN.h / 2) / t, (SCREEN.w / 2) / (t * camera.aspect)) * .96;
}
function toggleScreen() {
  if (show.on) { endShow(); return; }
  if (camMode === 'screen') { camMode = 'auto'; controls.enabled = false; return; }
  camMode = 'screen'; controls.enabled = false; focus.dist = fitDist();
}
// free fly camera: WASD move, Q/E down/up, Shift fast, drag to look around, P copies the spot
const FLY = { keys: new Set(), v: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3(), hud: null };
function enterFree() {
  camMode = 'free'; controls.enabled = true;
  controls.target.copy(camera.position).add(camera.getWorldDirection(FLY.f).multiplyScalar(8));   // look point close ahead: dragging feels like turning the head
  if (!FLY.hud) {
    FLY.hud = document.createElement('div');
    FLY.hud.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:20;font:12px/1.5 monospace;color:#bfe;background:#0009;padding:6px 10px;border-radius:6px;pointer-events:none;white-space:pre';
    document.body.appendChild(FLY.hud);
  }
  FLY.hud.style.display = 'block';
}
function leaveFree() { camMode = 'auto'; controls.enabled = false; FLY.keys.clear(); if (FLY.hud) FLY.hud.style.display = 'none'; }
const fmt = v => v.toArray().map(n => n.toFixed(1)).join(' ');
function flyStep(dt) {
  if (camMode !== 'free') return;
  const k = FLY.keys, sp = (k.has('shift') ? 60 : 14) * dt;
  camera.getWorldDirection(FLY.f); FLY.r.crossVectors(FLY.f, camera.up).normalize();
  FLY.v.set(0, 0, 0);
  if (k.has('w')) FLY.v.add(FLY.f); if (k.has('s')) FLY.v.sub(FLY.f);
  if (k.has('d')) FLY.v.add(FLY.r); if (k.has('a')) FLY.v.sub(FLY.r);
  if (k.has('e')) FLY.v.y += 1; if (k.has('q')) FLY.v.y -= 1;
  if (FLY.v.lengthSq()) { FLY.v.normalize().multiplyScalar(sp); camera.position.add(FLY.v); controls.target.add(FLY.v); }
  if (FLY.hud) FLY.hud.textContent = `FREE CAMERA   WASD move · Q/E down/up · Shift fast · drag look · wheel zoom · P copy spot · C back\npos ${fmt(camera.position)}   look ${fmt(controls.target)}`;
}
addEventListener('keyup', e => FLY.keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => FLY.keys.clear());
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (camMode === 'free' && 'wasdqe'.includes(k) || k === 'shift') { FLY.keys.add(k); return; }   // in free mode these fly; W/A/S/D lose their show keys only there
  if (camMode === 'free' && k === 'p') {
    const spot = `cam ${fmt(camera.position)} → look ${fmt(controls.target)}`;
    navigator.clipboard?.writeText(spot).catch(() => {}); console.log('[spot]', spot);
    if (FLY.hud) { FLY.hud.style.color = '#ff8'; setTimeout(() => FLY.hud.style.color = '#bfe', 400); }
    return;
  }
  if (k === 'z') toggleScreen();
  else if (k === 'c') { camMode === 'free' ? leaveFree() : enterFree(); }
  else if (k === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  else if (k === 'h') panel.classList.toggle('hidden');
  else if ('1234'.includes(k)) { setMode(+k - 1); modeLock = true; mediaTarget = 0; }
  else if (k === '9') startBoothGame(8);
  else if (k === '8') startBoothGame(9);
  else if (k === '5') startBoothGame(10);
  else if (k === '6') startBoothGame(11);
  else if (k === '7') { setMode(16); modeLock = true; }
  else if (k === 'm') { mediaAuto = !mediaAuto; mediaTarget = mediaAuto && media.length ? 1 : 0; }
  else if (k === 'n') showMedia(mediaIdx + 1);
  else if (k === 'w') show.on ? endShow() : startShow();
  else if (k === 'v') camMode === 'chase' ? (camMode = 'auto') : startChase();
  else if (k === '0') modeLock = false;
});
renderer.domElement.addEventListener('dblclick', toggleScreen);
renderer.domElement.addEventListener('wheel', e => {
  if (camMode !== 'screen') return;
  focus.dist = THREE.MathUtils.clamp(focus.dist * (e.deltaY > 0 ? 1.12 : 0.89), 0.6, fitDist());
}, { passive: true });
renderer.domElement.addEventListener('pointerdown', () => {
  if (camMode === 'auto' || camMode === 'shot') enterFree();   // 'shot' = a world's own director camera; a click takes it over
});
addEventListener('pointermove', e => {
  focus.mx = (e.clientX / innerWidth) * 2 - 1; focus.my = -((e.clientY / innerHeight) * 2 - 1);
  wake();
});

// auto-hide panel
const panel = document.getElementById('panel');
let idle = 0;
function wake() { idle = 0; if (panel.dataset.pinned !== 'off') panel.classList.remove('hidden'); }

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
});
