// Cypher Vision · 12-regie (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ Director mode: a fixed programme on the bar grid of one track
// "Warehouse Rhythm" after the shot list in docs/drehbuch-warehouse-rhythm.md: per bar a camera shot, what the wall shows
// (the main dancer in front, the counterparts smaller behind her left and right, a dimmed visual underneath), what the stage does
// (lasers from bar 33, skirmishes from 49, booth games from 57, everything off in the breakdown), flashes and fades.
// Every shot is a function of the track time, so a recording (src/rec.js) lands each move exactly on the bar.
// A world may take over the director with its own hooks, set when its file loads (src/13-welt-*.js): REGIE.custom(fromBar) starts its
// programme instead of this one, REGIE.ready() says when the ?regie autostart may fire, REGIE.onStop() replaces the lasers-on of stopRegie;
// REGIE.track and REGIE.bpm are overwritten by the world. Without them (island, cave) everything below runs exactly as before.
const REGIE = { timer: null, bpm: 134.02, track: 'Warehouse Rhythm.mp3', camFn: null, camCut: false };
// full-frame flash and fade: a quad in front of the camera (the screen's own flash only lights the wall)
const FX = (() => {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), mat);
  q.position.z = -.3; q.renderOrder = 999; q.frustumCulled = false;
  camera.add(q); scene.add(camera);
  return { mat, white: 0, black: 0, blackGoal: 0, blackRate: 3 };
})();
function flash(v = 1) { FX.white = Math.max(FX.white, v); }
updaters.push((t, dt) => {
  FX.white *= Math.exp(-dt * 4.5);
  FX.black += (FX.blackGoal - FX.black) * (1 - Math.exp(-dt * FX.blackRate));
  const w = FX.white, b = FX.black;
  FX.mat.color.setScalar(w > b ? 1 : 0); FX.mat.opacity = Math.min(1, Math.max(w, b));
  FX.mat.visible = FX.mat.opacity > .002;
});
const BLACK_TEX = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();

function startRegie(fromBar = 1) {
  if (REGIE.custom) { stopRegie(); REGIE.custom(fromBar); return; }
  stopRegie();
  REGIE.energy = .12; LOGO.heroGoal = 0; LOGO.hero = 0; LOGO.burst = 0;
  const BAR = 4 * 60 / REGIE.bpm;
  const idx = n => media.findIndex(m => m.name === n);
  const M1 = idx('dancer1.mp4'), G = idx('dancer2.mp4'), P = idx('dancer3.mp4'), D = idx('clipa_dodge_beat_frames'),
        C7 = idx('clipa_code_7.mp4'), N1 = idx('clipa_dodge_1.mp4'), N2 = idx('clipa_dodge_2.mp4'), N5 = idx('clipa_dodge_5.mp4');
  const TW = ['clipd_1.mp4', 'clipd_2.mp4', 'clipd_3.mp4'].map(idx);
  const PF = [1, 2, 3, 4, 5, 6].map(i => idx(`clipb_${i}.mp4`));
  const BB = [1, 2].map(i => idx(`clipc_${i}.mp4`));   // breakdance, pixelated like the footage before: 1 freezes on stage, 2 power moves
  // The cut-outs: if a cut-out is missing, the shot falls back to what is there (M2 → M1, J → the popping clips)
  const M2 = [1, 2, 3, 4, 5, 6, 7, 8].map(i => { const k = idx(`m2_${i}.mp4`); return k >= 0 ? k : M1; });
  const J = [1, 2, 3, 4, 5].map(i => { const k = idx(`jj_${i}.mp4`); return k >= 0 ? k : (i % 2 ? P : G); });
  REGIE.skirmish = REGIE.skirmish || window.__skirmish;
  REGIE.game3d = REGIE.game3d ?? window.__game3d;
  mediaAuto = false; modeLock = true; PROG.phase = 'hold'; window.__game3d = false;   // the automatic programme stays out
  if (show.on) endShow();
  document.getElementById('panel').style.display = 'none';
  REGIE.light = { spot: djSpot.color.getHex(), a: pulseA.color.getHex(), b: pulseB.color.getHex() };
  playUrl('tracks/' + encodeURIComponent(REGIE.track), REGIE.track);
  A.el.loop = false; A.el.addEventListener('ended', stopRegie);          // one run through, then the show ends
  if (fromBar > 1) { const at = (fromBar - 1) * 240 / REGIE.bpm; const go = () => { A.el.currentTime = at; }; if (A.el.readyState >= 1) go(); else A.el.addEventListener('loadedmetadata', go, { once: true }); }

  // ---- the head of the DJ, for close shots (the island bobs, so it is read every frame)
  let headBone = null;
  DJ.model?.traverse(o => { if (o.isBone && (o.name === 'Head' || (!headBone && /head$/i.test(o.name) && !/end/i.test(o.name)))) headBone = o; });
  const head = new THREE.Vector3();
  const readHead = () => { if (headBone) headBone.getWorldPosition(head); else head.set(.25, island.position.y + FLOOR + 5.7, -.7); return head; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const span = (t, a, b) => Math.min(1, Math.max(0, (t / BAR + 1 - a) / (b + 1 - a)));   // 0..1 through bars a..b
  // ---- camera shots: each sets goal position and look-at from the track time
  const T = () => A.el.currentTime;
  const iy = () => island.position.y;
  const CAM = {
    riftIn:  (p, l) => { const k = ease(span(T(), 1, 8)); p.lerpVectors(V(30, 95, 470), V(0, 17, 64), k); l.lerpVectors(V(40, 120, -650), V(0, 20, -60), Math.pow(k, .7)); },
    riftOut: (p, l) => { const k = ease(span(T(), 159, 161)); p.lerpVectors(V(0, 17, 64), V(-20, 110, 520), k); l.lerpVectors(V(0, 20, -60), V(40, 120, -650), k); },
    push:    (p, l) => { const k = ease(span(T(), 9, 14)); p.lerpVectors(V(0, 17, 64), V(0, 11, 26), k); l.set(0, 18 + 4 * k, -60); },
    halfTurn:(p, l) => { const k = span(T(), 15, 15); p.set(Math.sin(k * .5) * 12, 11, 26 - k * 2); l.set(0, 20, -60); },
    total:   (p, l) => { p.set(0, 15 + iy(), 50); l.set(0, 21, -60); },
    half:    (p, l) => { const s = Math.sin(T() * .15) * 2; p.set(s, 10.5 + iy(), 25); l.set(0, 16, -50); },
    halfL:   (p, l) => { p.set(-15 + Math.sin(T() * .2), 13.5 + iy(), 30); l.set(2, 20, -60); },
    halfR:   (p, l) => { p.set(15 + Math.sin(T() * .2), 13.5 + iy(), 30); l.set(-2, 20, -60); },
    halfLow: (p, l) => { p.set(Math.sin(T() * .2) * 4, 2.5 + iy(), 24); l.set(0, 22, -60); },
    nahDJ:   (p, l) => { const h = readHead(), a = Math.sin(T() * .25) * .35; p.set(h.x + Math.sin(a) * 4.2, h.y + 1.3, h.z + Math.cos(a) * 4.2); l.set(h.x, h.y - .7, h.z); },
    nahSlow: (p, l) => { const h = readHead(), a = -.6 + span(T(), 73, 76) * 1.2; p.set(h.x + Math.sin(a) * 4.5, h.y + 1.1, h.z + Math.cos(a) * 4.5); l.set(h.x, h.y - .6, h.z); },
    brille:  (p, l) => { const h = readHead(), a = Math.sin(T() * .3) * .12; p.set(h.x + Math.sin(a) * 1.9, h.y + .12, h.z + Math.cos(a) * 1.9); l.set(h.x, h.y + .05, h.z); },
    bullet:  (p, l) => { const h = readHead(), a = -1.2 + span(T(), 16, 16) * 2.4; p.set(h.x + Math.sin(a) * 7, h.y + 2.2, h.z + Math.cos(a) * 7); l.set(h.x, h.y - .9, h.z); },
    pullBack:(p, l) => { const k = Math.pow(span(T(), 87, 88), 2.2); const h = readHead(); p.lerpVectors(V(h.x + 1, h.y + .3, h.z + 6), V(0, 17, 64), k); l.lerpVectors(V(h.x, h.y - 1, h.z), V(0, 20, -60), k); },
    circle:  (p, l) => { const k = span(T(), 49, 56), a = .3 + k * Math.PI * 1.15, R = 58 - k * 20, h = 12 + k * 16; p.set(Math.sin(a) * R, h, Math.cos(a) * R); l.set(0, 9 + k * 8, -8); },
    circle2: (p, l) => { const k = span(T(), 151, 152), a = k * Math.PI * .8, R = 52; p.set(Math.sin(a) * R, 15, Math.cos(a) * R); l.set(0, 14, -20); },
    // through the asteroid field, low and fast, then curving back onto the island
    flight:  (p, l) => { const k = span(T(), 89, 96), a = -1.4 + k * 4.2, R = 95 - 45 * Math.max(0, k - .75) / .25; p.set(Math.sin(a) * R, 8 + Math.sin(k * 9) * 5, Math.cos(a) * R);
                         l.set(Math.sin(a + .5) * R * .6, 6, Math.cos(a + .5) * R * .6).lerp(V(0, 12, -20), Math.max(0, k - .7) / .3); },
    flight2: (p, l) => { const k = ease(span(T(), 153, 154)); p.lerpVectors(V(-38, 46, 30), V(30, 22, 44), k); l.set(0, 16, -30); },   // a high pass over the island (a low arc ran into asteroids)
    toWall:  (p, l) => { const k = ease(span(T(), 117, 120)); p.lerpVectors(V(0, 10.5, 25), V(0, SCREEN.pos.y, SCREEN.pos.z + fitDist() * 1.05), k); l.set(0, 16 + k * (SCREEN.pos.y - 16), SCREEN.pos.z); },
    backOut: (p, l) => { const k = ease(span(T(), 125, 128)); p.lerpVectors(V(0, SCREEN.pos.y, SCREEN.pos.z + fitDist() * 1.05), V(0, 15, 50), k); l.lerpVectors(SCREEN.pos, V(0, 21, -60), k); },
    // the finale: out of the explosion onto the logo, it fills the frame, then the camera flies into its core
    logoIn:  (p, l) => { const k1 = ease(span(T(), 158, 159)), k2 = ease(span(T(), 160, 161)); const y = screen.position.y + SCREEN.h / 2 + 21, z = SCREEN.pos.z + .6;
                         p.lerpVectors(V(0, 17, 64), V(0, y + 3, z + 62), k1).lerp(V(0, y, z + 3), k2); l.set(0, y - 6 * (1 - k2), z); },
    pulp:    (p, l) => { const h = readHead(), a = .55 + Math.sin(T() * .2) * .08; p.set(h.x + Math.sin(a) * 5.5, h.y + .6, h.z + Math.cos(a) * 5.5); l.set(h.x, h.y - 1.3, h.z); },
  };
  let lastShot = '';
  const shot = name => {
    if (name === 'wall' || name === 'pixel') {
      if (camMode !== 'screen') { camMode = 'screen'; controls.enabled = false; }
      if (name === 'wall') { focus.dist = fitDist(); focus.mx = focus.my = 0; }
      else { const k = ease(span(T(), 121, 124)); focus.dist = fitDist() * (1 - k * .93); focus.mx = .02; focus.my = .3; }
    } else {
      if (camMode !== 'shot') camMode = 'shot';
      REGIE.camFn = CAM[name];
      if (name !== lastShot) REGIE.camCut = true;          // a new shot is a hard cut
    }
    lastShot = name;
  };
  // ---- the wall
  const vis = (m, bright = 1) => { mediaTarget = 0; clearSides(); setMode(m); screenUniforms.uBright.value = bright; };
  const med = (i, rate = 1) => {
    screenUniforms.uBright.value = 1;
    if (i < 0) return;
    if (media[mediaIdx] !== media[i] || mediaTarget < 1 || screenUniforms.uMedia.value !== media[i].tex) showMedia(i);
    const v = media[i].video;
    if (v) { if (!beatLock(media[i], REGIE.bpm, rate)) v.playbackRate = rate; if (v.paused) v.play(); }   // dancers on the track's beat
    mediaTarget = 1;
  };
  const layers = (L, lL, R, lR, under = -1, sil = 0) => {   // counterparts behind (index, light level) and a visual underneath
    showSide('L', L, lL); showSide('R', R, lR);
    for (const k of [L, R]) if (k >= 0 && media[k] !== media[mediaIdx]) beatLock(media[k], REGIE.bpm);
    screenUniforms.uSil.value = sil;
    if (under >= 0) { screenUniforms.uMode.value = under; screenUniforms.uUnder.value = .45; } else screenUniforms.uUnder.value = 0;
  };
  const only = (i, rate = 1, under = -1) => { med(i, rate); layers(-1, 0, -1, 0, under); };
  const warm = on => {
    djSpot.color.setHex(on ? 0xffb050 : REGIE.light.spot);
    pulseA.color.setHex(on ? 0xffcc33 : REGIE.light.a); pulseB.color.setHex(on ? 0xff3311 : REGIE.light.b);
  };
  const blue = on => { djSpot.color.setHex(on ? 0x3366ff : REGIE.light.spot); };
  FX.blackGoal = 1; FX.black = 1; FX.blackRate = .9;             // the film opens out of black

  let last = '';
  REGIE.timer = setInterval(() => {
    if (!A.el) return;
    const t = A.el.currentTime, bar = Math.floor(t / BAR) + 1, beat = Math.floor(t / (BAR / 4)) % 4;
    // energy of the stage, 0..1: starts almost dark, grows section by section (src/11-loop.js scales lights, lasers, bloom)
    const E = bar <= 8 ? .12 : bar <= 16 ? .22 : bar <= 32 ? .4 : bar <= 48 ? .6 : bar <= 56 ? .7 : bar <= 71 ? .85
            : bar <= 86 ? .12 : bar <= 88 ? .12 + span(t, 87, 88) * .88 : bar <= 112 ? 1 : bar <= 128 ? .85 : bar <= 144 ? .6 : 1;
    REGIE.energy += (E - REGIE.energy) * .08;
    const brk = bar >= 72 && bar <= 88, still = (bar >= 111 && bar <= 112) || bar === 158;
    for (const l of lasers) l.visible = (bar >= 33 && !brk && !still && !(bar >= 129 && bar <= 136)) || (bar === 56 && beat >= 2);
    if (!(bar >= 57 && !brk && !still)) { if (boothGame >= 0) endBoothGame(); BOOTH.start = A.beatCount; }
    window.__skirmish = (bar >= 49 && !brk) ? REGIE.skirmish : null;
    DESTROYERS.on = bar >= 49 && bar < 158 ? 1 : 0;
    DESTROYERS.attack = (bar >= 89 && bar <= 110) || (bar >= 145 && bar <= 157) ? 1 : (bar >= 57 && bar <= 71) ? .4 : 0;
    if (DJ.mixer) DJ.mixer.timeScale = bar === 16 ? 0 : 1;      // bullet time: the DJ stands still while the camera circles
    if (FX.blackGoal === 1 && bar < 159) FX.blackGoal = 0;
    if (bar >= 111 && bar <= 112) FX.white = Math.max(FX.white, span(t, 111, 112) * .8);   // over-exposure into the flash at 113
    let key, act;
    // ---- 1 · in the rift: almost nothing, the wall is off
    if (bar <= 8) { key = 'intro'; act = () => { shot('riftIn'); vis(14, 0); }; }
    else if (bar <= 12) { key = 'wake'; act = () => { shot('push'); vis(14, .35); }; }
    else if (bar <= 14) { key = 'wake2'; act = () => { shot('push'); vis(14, .9); setWord(bar - 13); flash(.25); }; }
    else if (bar === 15) { key = 'noise'; act = () => { shot('halfTurn'); vis(12); }; }
    else if (bar === 16) { key = 'bullet'; act = () => { shot('bullet'); vis(13); }; }
    // ---- 2 · the main dancer arrives, alone, nothing under her; the stage stays in the picture
    else if (bar <= 20) { key = 'm1'; act = () => { flash(); shot('total'); only(M1); }; }
    else if (bar <= 24) { key = 'm21'; act = () => { shot('halfL'); only(M2[0]); }; }
    else if (bar <= 28) { key = 'm21r'; act = () => { shot('half'); only(M2[0], 1, 0); }; }          // first effect under her: radial
    else if (bar <= 30) { key = 'm22'; act = () => { shot('nahDJ'); only(M2[1]); }; }
    else if (bar <= 32) { key = 'dodge'; act = () => { shot('nahDJ'); blue(true); only(D, 1, 14); }; }
    // ---- 3 · lasers; the poppers only flash in for a bar between her
    else if (bar <= 36) { const k = bar === 36; key = 'm23' + k; act = () => { blue(false); shot('total'); only(k ? G : M2[2]); }; }
    else if (bar <= 40) { const k = bar === 40; key = 'm23t' + k; act = () => { shot('halfR'); only(k ? P : M2[2], 1, k ? -1 : 1); }; }
    else if (bar <= 44) { key = 'm25g'; act = () => { shot('wall'); med(M2[4]); layers(G, .8, -1, 0); }; }   // a second dancer with her, behind
    else if (bar <= 47) { key = 'm25p'; act = () => { shot('half'); med(M2[4]); layers(-1, 0, P, .8); }; }
    else if (bar === 48) { key = 'n5'; act = () => { flash(); shot('half'); only(N5); }; }
    // ---- 4 · the island: no dancers, the stage and the sky; the wall changes its visual every two bars
    else if (bar <= 56) {
      const k = Math.floor((bar - 49) / 2), w = [BB[0] >= 0 ? BB[0] : C7, PF[0], PF[2], N2][k];   // only bars 49-50 have the wall in the picture (measured)
      key = 'isl' + k; act = () => { shot('circle'); if (w >= 0) only(w); else vis(k === 1 ? 2 : 3); };
    }
    // ---- 5 · battle: the main dancer in front, the poppers behind her, one in the light, one in the dark
    else if (bar <= 60) { key = 'bat1'; act = () => { shot('total'); med(M2[0]); layers(G, 1, P, .25); }; }
    else if (bar <= 64) { key = 'bat2'; act = () => { shot('halfL'); med(M2[2]); layers(G, .25, P, 1); }; }
    else if (bar <= 68) { key = 'bat3'; act = () => { flash(.5); shot('halfR'); med(M2[1]); layers(G, 1, P, 1); }; }   // the battle peaks: both poppers in the light
    else if (bar <= 71) { key = 'bb2'; act = () => { if (show.on) endShow(); flash(.5); shot('half'); only(BB[1] >= 0 ? BB[1] : M2[4], 1, 5); }; }   // the battle answer: power moves
    // ---- 6 · breakdown: dark, only the main dancer at half speed and the DJ
    else if (bar === 72) { key = 'freeze'; act = () => { shot('half'); media[mediaIdx]?.video?.pause(); clearSides(); }; }
    else if (bar <= 76) { key = 'm26'; act = () => { blue(true); shot('nahSlow'); only(M2[5], .5); }; }
    else if (bar <= 80) { key = 'm26b'; act = () => { shot('brille'); only(M2[5], .5); }; }
    else if (bar === 81) { key = 'hit1'; act = () => { flash(); shot('brille'); only(N1); }; }
    else if (bar === 82) { key = 'm27'; act = () => { shot('nahDJ'); only(M2[6], .5); }; }
    else if (bar <= 84) { key = 'code'; act = () => { shot('brille'); vis(14, .7); }; }
    else if (bar === 85) { key = 'hit2'; act = () => { flash(); shot('nahDJ'); only(N5); }; }
    else if (bar === 86) { key = 'm27h'; act = () => { shot('half'); only(M2[6], .5); }; }
    else if (bar <= 88) { key = 'build'; act = () => { blue(false); shot('pullBack'); vis(bar >= 88 ? 12 : 14); }; }
    // ---- 7 · main drop: everything on; the flight shows the stage, the wall plays visuals
    else if (bar <= 92) { key = 'flight'; act = () => { flash(); shot('flight'); vis(4); }; }
    else if (bar <= 94) { key = 'drop1'; act = () => { flash(); shot('total'); med(M2[3]); layers(J[0], 1, G, 1); }; }       // the drop lands: three dancers, all in the light
    else if (bar <= 96) { key = 'drop2' + (bar & 1); act = () => { flash(.7); shot('wall'); med(M2[3]); layers(J[0], 1, G, 1); }; }
    else if (bar <= 100) { key = 'm26d'; act = () => { flash(.6); shot('total'); med(M2[5]); layers(-1, 0, J[1], .7); }; }   // another dancer with her, briefly
    else if (bar <= 104) { key = 'm26g'; act = () => { shot('half'); only(M2[5], 1, 6); }; }
    else if (bar <= 108) { key = 'm27w'; act = () => { shot('wall'); med(M2[6]); layers(P, .8, J[2], .8, 2); }; }
    else if (bar <= 110) { key = 'm23l'; act = () => { shot('halfLow'); only(M2[2]); }; }
    else if (bar <= 112) { key = 'still'; act = () => { shot('wall'); only(M2[2]); media[M2[2]]?.video?.pause(); }; }
    // ---- 8 · the main dancer's finale, her longest solo
    else if (bar <= 116) { key = 'm28'; act = () => { flash(); shot('half'); only(M2[7]); }; }
    else if (bar <= 120) { key = 'm28s'; act = () => { shot('toWall'); med(M2[7]); layers(J[3], .8, G, .8, -1, 1); }; }
    else if (bar <= 124) { key = 'pixel'; act = () => { shot('pixel'); only(M2[7]); }; }
    else if (bar <= 128) { key = 'm28o'; act = () => { shot('backOut'); only(M2[7], 1, 1); }; }
    // ---- 9 · warm light, the twist
    else if (bar <= 130) { key = 'pf4'; act = () => { warm(true); shot('pulp'); only(PF[3]); }; }
    else if (bar <= 132) { key = 'tw1'; act = () => { shot('half'); only(TW[0]); }; }
    else if (bar <= 134) { key = 'pf1'; act = () => { shot('total'); only(PF[0]); }; }
    else if (bar <= 136) { key = 'sil'; act = () => { shot('nahDJ'); vis(16); }; }                      // the poster silhouettes twist on the beat
    else if (bar <= 138) { key = 'pf2'; act = () => { shot('total'); only(PF[1]); }; }
    else if (bar <= 140) { key = 'tw3'; act = () => { shot('halfL'); only(TW[2]); }; }
    else if (bar <= 142) { key = 'pf5'; act = () => { shot('half'); only(PF[4]); }; }
    else if (bar === 143) { key = 'pf6'; act = () => { shot('brille'); only(PF[5]); }; }                    // a lost look, a breath before the finale
    else if (bar === 144) { key = 'n2e'; act = () => { warm(false); shot('brille'); only(N2); }; }
    // ---- 10 · finale: a cut on every beat, the first dancer on one and three
    else if (bar <= 152) {
      const others = [J[4], PF[1], BB[1], G, TW[1], BB[0], P, D].filter(i => i >= 0), k = beat % 2 === 0 ? -1 : others[(bar * 2 + (beat >> 1)) % others.length];
      key = 'cut' + bar + '.' + beat;
      act = () => { if (beat === 0 && bar === 145) flash(); shot(bar <= 148 ? (Math.floor((bar - 145) / 2) ? 'halfL' : 'total') : (bar <= 150 ? 'wall' : 'circle2')); only(k < 0 ? M2[7] : k); };
    }
    else if (bar <= 156) { key = 'duo' + (bar <= 154); act = () => { shot(bar <= 154 ? 'flight2' : 'total'); med(M2[7]); screenUniforms.uMedia.value = BLACK_TEX; layers(M2[7], 1, J[4], 1); }; }
    else if (bar === 157) { key = 'm1end'; act = () => { shot('half'); only(M1); }; }
    else if (bar <= 159) { key = 'logo'; act = () => { shot('logoIn'); clearSides(); mediaTarget = 0; screenUniforms.uMediaOn.value = 0; vis(14, 0); LOGO.heroGoal = 1; }; }   // the wall goes dark, the logo takes over
    else if (bar === 160) { key = 'logo2'; act = () => { flash(.4); }; }
    else { key = 'end'; act = () => { flash(1); LOGO.burst = 1; FX.blackRate = .7; FX.blackGoal = 1; }; }   // into the core: white, then black
    if (key !== last) { last = key; act(); }
  }, 50);
}
function stopRegie() {
  if (!REGIE.timer) return;
  clearInterval(REGIE.timer); REGIE.timer = null;
  if (REGIE.onStop) REGIE.onStop(); else for (const l of lasers) l.visible = true;
  if (REGIE.skirmish) window.__skirmish = REGIE.skirmish;
  if (REGIE.game3d !== undefined) window.__game3d = REGIE.game3d;
  if (REGIE.light) { djSpot.color.setHex(REGIE.light.spot); pulseA.color.setHex(REGIE.light.a); pulseB.color.setHex(REGIE.light.b); }
  if (DJ.mixer) DJ.mixer.timeScale = 1;
  clearSides(); screenUniforms.uBright.value = 1; FX.blackGoal = 0; FX.blackRate = 3;
  for (const m of media) if (m.video) { m.video._lock = null; m.video.playbackRate = 1; }
  DESTROYERS.on = 0; DESTROYERS.attack = 0; LOGO.heroGoal = 0; LOGO.burst = 0;
  if (camMode === 'shot') camMode = 'auto';
  mediaAuto = true; modeLock = false; PROG.phase = 'vis';
  document.getElementById('panel').style.display = '';
}
// a show button appears once the track is in ./tracks
fetch('tracks.json').then(r => r.ok ? r.json() : []).then(list => {
  if (!list.includes(REGIE.track)) return;
  const b = document.createElement('button');
  b.textContent = '🎬 Show: ' + REGIE.track.replace(/\.[^.]+$/, '');
  b.onclick = startRegie;
  document.getElementById('tracks').appendChild(b);
}).catch(() => {});
addEventListener('keydown', e => { if (e.key === 'Escape') stopRegie(); });
{ const q = new URLSearchParams(location.search); if (q.has('regie') && !q.has('rec')) addEventListener('load', () => { const wait = () => (window.PARTS_DONE && typeof DJ !== 'undefined' && DJ.mixer && (REGIE.ready?.() ?? media.length > 20)) ? startRegie(+q.get('regie') || 1) : setTimeout(wait, 300); setTimeout(wait, 500); }); }
