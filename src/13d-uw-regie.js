// Cypher Vision · 13d-uw-regie (classic script, part of the under-water world: loaded last of the 13 parts)
// The wall's director, the camera director, the stretches of the track, the post pass, the per-frame updater and the cues (CUE.def). Shares the world's handles through window.__unterwasser._L.
{
  const L = window.__unterwasser._L;
  const {
    BAR, BEAT, BREAK_AT, BUB, CET, CORALS, DAWN, FADE_AT, FISH, GROOVE_AT, GROOVE_BACK, hemi, JEL, KELP, NIGHT, POI, pressure,
    rayMat, RAYS, REENTRY_AT, rnd, SEABED, SEAH, SUBS, SUNV, T0, TT, UW, V, VORT, WAVE, wavePushCPU, WRECK, WU
  } = L;

  // ---- the wall's director: own clips in media/unterwasser/ chosen by the stretch of the track, cut on the beat; the clip
  // pixelates into a fractal in its colour and comes back as the next one (the cave's sequence). Without own clips the wall
  // keeps the visualizer, as the cave does with an empty folder.
  const WALL = { every: { intro: 32, groove: 16, break: 32, build: 8, outro: 32 }, rate: { intro: .7, groove: .9, break: .6, build: 1, outro: .6 },
    fracLen: { intro: 8, groove: 8, break: 8, build: 4, outro: 8 }, colours: {}, phase: '', lastCut: 0, cur: null, tint: new THREE.Color(0x2266aa),
    state: 'clip', next: null, fracT: 0 };
  mediaAuto = false; modeLock = true; PROG.phase = 'hold';          // the island's programme stays out
  WALL.kind = m => m.name.replace(/^unterwasser\//, '').replace(/_\d+\.(mp4|webm|mov)$/, '');
  WALL.colOf = m => new THREE.Color(m ? WALL.colours[WALL.kind(m)] ?? 0x2266aa : 0x2266aa);
  // which kind of clip belongs to which stretch of the track (our Midjourney clips)
  WALL.pools = {
    intro:  ['lichtstrahlen', 'kaustik', 'blasen'],
    groove: ['kelp', 'korallen', 'wrack', 'blasen', 'lichtstrahlen'],
    break:  ['quallen'],
    build:  ['blasen', 'korallen'],
    outro:  ['oberflaeche', 'lichtstrahlen', 'quallen'] };
  Object.assign(WALL.colours, { lichtstrahlen: 0x1f7f9a, kaustik: 0x7fe0e0, blasen: 0x2a6fa0, kelp: 0x6a7a2a, korallen: 0xd02a9a,
    wrack: 0x2a4fd0, quallen: 0x8a5ad0, oberflaeche: 0xe08a2a, tanz: 0x5a3ad0, bluete: 0x8a7aff, doktor: 0x2050ff, anemone: 0xff7a20, tinte: 0xb040e0, sterne: 0x3040a0, galaxie: 0x8040ff, nautilus: 0xe0a040, wirbel: 0x20c0b0, manta: 0x2a70c0 });
  // the calm techno dancers on the wall (calm, smooth, on the main screen): tanz_1/2 are tb_1/2 of the platforms, played at the rate that puts their steps on 122
  WALL.danceBpm = { 'unterwasser/tanz_1.mp4': 128.6, 'unterwasser/tanz_2.mp4': 121.3 };
  WALL.pick = () => {
    const own = media.filter(m => m.name.startsWith('unterwasser/') && !WALL.fxKinds.includes(WALL.kind(m)));   // plankton bursts only by WALL.burst
    const kinds = WALL.want || WALL.pools[WALL.phase] || [];          // WALL.want: the Drehbuch's kinds for this stretch (14e)
    const fit = own.filter(m => m !== WALL.cur && kinds.includes(WALL.kind(m)));
    const pool = fit.length ? fit : own.filter(m => m !== WALL.cur && !WALL.fxKinds.includes(WALL.kind(m)));
    return (pool.length ? pool : own)[Math.floor(Math.random() * (pool.length || own.length))];
  };
  // a plankton burst (Midjourney clips, black ground): cut in at once from the start, play it out, then the
  // fractal leads back to the stretch's own clips; the groove's entry at bar 33 fires one by itself, the cue `plankton` any time
  WALL.fxKinds = ['plankton', 'lichtkampf', 'bluete', 'sterne', 'galaxie'];                       // effect clips: only by WALL.burst, never in the pools
  WALL.fxRate = { bluete: 1, sterne: .6, galaxie: .55 };   // bursts with a fixed speed: the bloom is timed to the drop, the stars (H3, 8 s) stretched over the last bars
  WALL.burst = (kind = 'plankton') => {
    const bursts = media.filter(m => m.name.startsWith('unterwasser/' + kind + '_'));
    const m = bursts.filter(b => b !== WALL.cur)[Math.floor(Math.random() * Math.max(1, bursts.length - 1))] || bursts[0];
    if (!m) return;
    WALL.state = 'clip'; screenUniforms.uFrac.value = 0; screenUniforms.uFracMix.value = 0;
    WALL.show(m, WALL.beat);
    if (m.video) { m.video.currentTime = 0; if (WALL.fxRate[kind]) m.video.playbackRate = WALL.fxRate[kind]; m.video.play().catch(() => {}); }   // update() does not steer the rate during a burst
    const dur = m.video?.duration || 5;
    WALL.fxUntil = WALL.beat + Math.max(4, Math.round(dur / (WALL.fxRate[kind] || 1) / BEAT) - 1);
    screenUniforms.uFlash.value = 1;
  };
  WALL.show = (m, beat) => { showMedia(media.indexOf(m)); WALL.cur = m; WALL.lastCut = beat; screenUniforms.uFlash.value = 0; };
  WALL.toFrac = beat => {
    WALL.next = WALL.pick(); if (!WALL.next) return;
    screenUniforms.uTintA.value.copy(WALL.colOf(WALL.cur)); screenUniforms.uTintB.value.copy(WALL.colOf(WALL.next));
    screenUniforms.uFracMix.value = 0; screenUniforms.uFracZoom.value = 0;
    WALL.state = 'frac'; WALL.fracT = 0; WALL.lastCut = beat;
    WALL.next.video?.play().catch(() => {});
  };
  WALL.update = (dt, phase, beat, beatNew) => {
    WALL.beat = beat; screenUniforms.uShape.value = 0;
    if (WALL.fxUntil) {                                            // a burst is playing: no cuts until it is through
      if (WALL.phase && phase !== WALL.phase) WALL.phase = phase;
      if (beat >= WALL.fxUntil) { WALL.fxUntil = 0; WALL.toFrac(beat); }
      else { mediaTarget = 1; screenUniforms.uTrans.value = 1; screenGlow.color.copy(WALL.tint.lerp(new THREE.Color(0x30e0e0), 1 - Math.exp(-dt * 3))); return; }
    }
    // the Drehbuch's vision stretches (more fractals and visions, they also cover repetitions): the visualizer's own programs instead
    // of clips, the next one every two bars (every bar
    // when the Drehbuch cuts fast), each cut through the fractal; julia and kaleidoscope come most often
    if (WALL.vis) {
      const VIS = [4, 2, 1, 4, 0, 2, 3, 4, 5];
      const every = WALL.everyBeats ? 4 : 8;
      if (WALL.visAt == null || beat < WALL.visAt || beat - WALL.visAt >= every) {
        WALL.visAt = beat; WALL.visI = (WALL.visI || 0) + 1;
        screenUniforms.uMode.value = VIS[WALL.visI % VIS.length]; screenUniforms.uFlash.value = .5; screenUniforms.uFrac.value = 1; screenUniforms.uFracZoom.value = 0;
      }
      mediaTarget = 0;
      screenUniforms.uFrac.value = Math.max(0, screenUniforms.uFrac.value - dt / (BEAT * 1.5));
      screenUniforms.uFracZoom.value += dt * .3 * (1 + A.bass);
      WALL.tint.lerp(new THREE.Color().setHSL((WALL.visI * .17) % 1, .8, .45), 1 - Math.exp(-dt * 1.5)); screenUniforms.uTintA.value.copy(WALL.tint); screenUniforms.uTintB.value.copy(WALL.tint);
      screenGlow.color.copy(WALL.tint); return;
    }
    WALL.visAt = null;
    // a dancer on the wall: only its mask, folded into a mandala (04, uShape), a calm visual breathes underneath (waves, tunnel)
    const dancer = !!WALL.danceBpm[WALL.cur?.name];
    if (dancer) screenUniforms.uMode.value = WALL.cur.name.endsWith('2.mp4') ? 1 : 3;
    screenUniforms.uUnder.value += ((dancer ? .3 : 0) - screenUniforms.uUnder.value) * (1 - Math.exp(-dt * 3));
    screenUniforms.uShape.value = dancer ? 1 : 0;                   // the dancers only as moving shapes, never as people
    if (WALL.off) { mediaTarget = 0; WALL.tint.lerp(new THREE.Color(0x02101c), 1 - Math.exp(-dt * 2)); screenGlow.color.copy(WALL.tint); return; }   // the Drehbuch: wall dark
    if (phase === 'groove' && WALL.phase === 'intro') { WALL.phase = phase; WALL.burst(); return; }
    if (phase === 'groove' && WALL.phase === 'build') { WALL.phase = phase; WALL.burst('lichtkampf'); return; }   // back in after the breakdown
    if (!WALL.cur) { const m = WALL.pick(); if (m) WALL.show(m, beat); else { mediaTarget = 0; screenGlow.color.copy(WALL.tint); return; } }
    if (phase !== WALL.phase) { WALL.phase = phase; if (WALL.state === 'clip') WALL.toFrac(beat); }
    else if (beatNew && WALL.state === 'clip' && beat - WALL.lastCut >= (WALL.everyBeats || WALL.every[phase])) WALL.toFrac(beat);
    const fl = (WALL.everyBeats ? Math.min(2, WALL.fracLen[phase]) : WALL.fracLen[phase]) * BEAT;
    if (WALL.state === 'frac') {
      WALL.fracT += dt;
      screenUniforms.uFracMix.value = THREE.MathUtils.smoothstep(WALL.fracT / fl, .25, .75);
      screenUniforms.uFrac.value = Math.min(1, screenUniforms.uFrac.value + dt / Math.min(BEAT * 1.5, fl * .3));
      if (WALL.fracT >= fl * .8 && WALL.next && WALL.cur !== WALL.next) WALL.show(WALL.next, beat);
      if (WALL.fracT >= fl) { WALL.state = 'clip'; WALL.lastCut = beat; }
    } else screenUniforms.uFrac.value = Math.max(0, screenUniforms.uFrac.value - dt / Math.min(BEAT * 1.5, fl * .3));
    mediaTarget = WALL.cur ? 1 : 0;
    screenUniforms.uTrans.value = 1;
    if (screenUniforms.uFrac.value > 0) screenUniforms.uFracZoom.value += dt * (phase === 'build' ? .5 : .15) * (1 + A.bass);
    const v = WALL.cur?.video;
    const rWant = WALL.danceBpm[WALL.cur?.name] ? 122 / WALL.danceBpm[WALL.cur.name] : (WALL.cur && WALL.fxRate[WALL.kind(WALL.cur)]) || WALL.rate[phase];
    if (v) v.playbackRate += (rWant - v.playbackRate) * (1 - Math.exp(-dt * 2));
    const want = WALL.state === 'frac' ? screenUniforms.uTintA.value.clone().lerp(screenUniforms.uTintB.value, screenUniforms.uFracMix.value) : WALL.colOf(WALL.cur);
    WALL.tint.lerp(want, 1 - Math.exp(-dt * 1.5));
    screenGlow.color.copy(WALL.tint);
  };
  screenGlow.distance = 220; screenGlow.position.set(0, 40, -110);

  // ---- the camera director: a shot per stretch of music, cut on the bar; the camera cues cut at once and hold for 8 bars
  const CAM = { shot: null, name: '', start: 0, startT: 0, len: 16, a0: 0, holdUntil: 0, phase: '' };
  {
    const ease = k => k * k * (3 - 2 * k);
    CAM.shots = {
      wide:      (s, k, p, l) => { p.lerpVectors(V(-40, 58, 228), V(38, 46, 196), ease(k)); l.set(0, 14, -60); },
      orbit:     (s, k, p, l) => { const a = CAM.a0 + s * .2, R = 30 - k * 7; p.set(Math.sin(a) * R, 10 + Math.sin(s * .5) * 2, Math.cos(a) * R); l.copy(POI.dj); },
      orbitfast: (s, k, p, l) => { const a = CAM.a0 + s * .6, R = 23 + Math.sin(s * 1.2) * 4; p.set(Math.sin(a) * R, 7 + Math.sin(s * 1.8) * 3, Math.cos(a) * R); l.copy(POI.dj); },
      surface:   (s, k, p, l) => { p.set(18 - k * 10, 3 + k * 6, 38 - k * 8); l.set(p.x + Math.sin(s * .07) * 40 - 20, 120 + k * 40, p.z - 170); },     // looking up at the light and the rays
      kelp:      (s, k, p, l) => { p.lerpVectors(POI.kelp.clone().add(V(-70, 14, 70)), POI.kelp.clone().add(V(55, 18, -5)), ease(k)); l.lerpVectors(POI.kelp.clone().add(V(10, 22, -10)), POI.dj, THREE.MathUtils.smoothstep(k, .55, 1)); },
      vent:      (s, k, p, l) => { const v = POI.vents[0]; p.set(v.x + 16 - k * 4, SEABED + 5 + ease(k) * 26, v.z + 20); l.set(v.x, SEABED + 3 + k * 45, v.z); },
      swarm:     (s, k, p, l) => { const c = FISH.schools[0].c; p.copy(c).add(V(Math.sin(s * .3 + CAM.a0) * 34, 8, Math.cos(s * .3 + CAM.a0) * 34)); l.copy(c); },
      seabed:    (s, k, p, l) => { p.lerpVectors(V(-12, SEABED + 3.5, 220), V(10, SEABED + 12, 88), ease(k)); l.set(0, 6, 0); },
      // Drehbuch 2026-10-18: down from under the surface through the rays onto the stage, and the same back up at the end
      abstieg:   (s, k, p, l) => { const e = ease(k); p.set(10 - e * 6, 150 - e * 132, 52 - e * 16); l.set(0, 2 - (1 - e) * 4, 2 - e * 2); },
      aufstieg:  (s, k, p, l) => { const e = k * k; p.set(4 + e * 6, 18 + e * 150, 36 + e * 16); l.set(0, 2, 0); },
      // low over the reef slope round the stage, the corals passing under the lens, at the end the view turns onto the DJ
      riff:      (s, k, p, l) => {
        const a = CAM.a0 + k * .9, r = 52 - k * 8, gy = L.groundY ? L.groundY(Math.sin(a) * r, Math.cos(a) * r) : -10;
        p.set(Math.sin(a) * r, gy + 12, Math.cos(a) * r);
        const ah = a + .3, la = V(Math.sin(ah) * (r - 8), gy + 1, Math.cos(ah) * (r - 8));
        l.lerpVectors(la, POI.dj, THREE.MathUtils.smoothstep(k, .6, 1));
      },
      // towards the DJ, from the half-total in front of the stage to close (k² in the riser: ever faster)
      zudj:      (s, k, p, l) => { const e = CAM.fast ? k * k : ease(k); p.lerpVectors(V(6, 9, 74), V(2, 6.5, 21), e); l.copy(POI.dj); },
      // close to a dancer's platform, round it, the projector cone in the picture
      taenzer:   (s, k, p, l) => {
        const P = L.platFor && L.platFor(CAM.a0); if (!P) { CAM.shots.orbit(s, k, p, l); return; }
        // an animal (14h, kind 'tier') floats ~9 m over the deck and is ~13 m long: further out and higher than for a dancer
        const c = P.g.position, a = CAM.a0 + s * .12, top = P.top + 1.1, an = P.kind === 'tier', R = an ? 24 : 15;
        p.set(c.x + Math.sin(a) * R, top + (an ? 8 : 4) - k * 1.5, c.z + Math.cos(a) * R); l.set(c.x, top + (an ? 8.5 : 4.8), c.z);
      },
      // the wall (x ±69, y 11–89, z −125): over the stage onto the picture, the DJ in front of it; and close and oblique along it
      wand:      (s, k, p, l) => { const e = ease(k), z = SCREEN.pos.z; p.set(-12 + e * 18, 24 + e * 8, z + 150 - e * 40); l.set(Math.sin(s * .1) * 6, SCREEN.pos.y - 4, z); },
      wandnah:   (s, k, p, l) => { const e = ease(k), z = SCREEN.pos.z; p.set(-40 + e * 24, 40 + Math.sin(s * .3) * 2, z + 75 - e * 12); l.set(8 + e * 10, SCREEN.pos.y, z); },
      // the whole front: wall, the stacks beside it, the stage before it; almost still, a slow drift
      front:     (s, k, p, l) => { const z = SCREEN.pos.z; p.set(Math.sin(s * .08) * 10, 22 + Math.sin(s * .11) * 2, z + 175 - k * 10); l.set(0, SCREEN.pos.y - 8, z); },
      // clownfish in their anemone (14g): close, slowly round the crown, a little from above; the anemone changes with each visit
      clown:      (s, k, p, l) => { const N = window.__nemo; if (!N) return CAM.shots.orbit(s, k, p, l); CAM.nemoI ??= 0; const h = N.homes[CAM.nemoI % N.homes.length], a = CAM.a0 + s * .12, R = 7.5 - k * 2;
                   p.set(h.base.x + Math.sin(a) * R, h.base.y + 4.2 - k, h.base.z + Math.cos(a) * R); l.set(h.base.x, h.base.y + 2.2, h.base.z); },
      // the blue tangs: alongside their school, the camera drifting from its flank to its front
      doktor:    (s, k, p, l) => { const T = window.__nemo?.tang; if (!T) return CAM.shots.orbit(s, k, p, l); const c = T.c, a = CAM.a0 + k * 1.2;
                   p.set(c.x + Math.sin(a) * 22, c.y + 3, c.z + Math.cos(a) * 22); l.copy(c); },
      // the jellyfish show: from outside their ring over the stage, level with it, slowly round and closer: the cones against the deep
      quallen:   (s, k, p, l) => { const a = CAM.a0 + s * .05, R = 66 - k * 14; p.set(Math.sin(a) * R, 24 + k * 5, Math.cos(a) * R - 6); l.set(0, 27, -6); },
      // the mantas from below: under their path, looking up at the lead against the light
      manta:     (s, k, p, l) => {
        const lead = FISH.cruise.find(f => f.kind === 'ray' && f.pass);
        p.set(-14 + k * 22, 4 + k * 3, 30 - k * 6);
        CAM.mL = CAM.mL || V(); CAM.mL.lerp(lead ? lead.p : V(0, 31, 5), s < .1 ? 1 : .06); l.copy(CAM.mL);
      },
      // alongside a submarine, slowly falling back so its searchlight sweeps past (only by cue; without a sub: the wide shot)
      uboot:     (s, k, p, l) => {
        const sb = CAM.sub && CAM.sub.on ? CAM.sub : (CAM.sub = SUBS.focus());
        if (!sb) { CAM.shots.wide(s, k, p, l); return; }
        p.copy(sb.g.position).addScaledVector(sb.side, -(40 - k * 10)).addScaledVector(sb.fwd, 34 - k * 40).add(V(0, -7 + k * 5, 0));
        p.y = Math.max(p.y, SEABED + 4);
        l.copy(sb.g.position).addScaledVector(sb.fwd, 8);
      },
    };
    CAM.titles = { clown: 'clownfish', doktor: 'blue tangs', quallen: 'jellyfish show', wand: 'the wall', wandnah: 'the wall, close', front: 'the front', abstieg: 'descent', aufstieg: 'ascent', riff: 'reef flight', zudj: 'towards the DJ', taenzer: 'hologram', manta: 'mantas from below', wide: 'wide', orbit: 'orbit DJ', orbitfast: 'fast orbit', surface: 'surface', kelp: 'kelp forest', vent: 'bubble vent', swarm: 'swarm', seabed: 'sea floor', uboot: 'submarine' };
    CAM.pools = {
      intro:  ['wide', 'surface', 'seabed', 'kelp', 'vent'],
      groove: ['orbit', 'kelp', 'vent', 'swarm', 'seabed', 'wide', 'surface'],   // no 'wreck': dropped 2026-10-18 (into the hull, looking up, ends)
      build:  ['orbitfast', 'swarm', 'seabed'],
      break:  ['surface', 'kelp', 'wide', 'vent'],
      outro:  ['wide', 'surface'] };
    CAM.lens = { intro: 32, groove: 16, build: 8, break: 16, outro: 32 };    // beats: the groove cuts twice as often as the intro
    CAM.set = (name, t, beat, len) => {
      CAM.name = name; CAM.shot = CAM.shots[name]; CAM.start = beat; CAM.startT = t; CAM.len = len; CAM.a0 = Math.random() * 6.3; if (name === 'clown') CAM.nemoI = (CAM.nemoI ?? -1) + 1;
      REGIE.camCut = true;
    };
    CAM.cut = (phase, t, beat) => {
      const pool = CAM.pools[phase].filter(n => n !== CAM.name);
      CAM.set(pool[Math.floor(Math.random() * pool.length)], t, beat, CAM.lens[phase]);
    };
    CAM.hold = (name, t, beat) => {                                   // a camera cue: cut now, keep it for 8 bars
      if (camMode === 'free') return;                                 // the viewer is flying: a camera cue does not snatch the view
      if (camMode !== 'shot') { camMode = 'shot'; controls.enabled = false; }
      CAM.set(name, t, beat, 32); CAM.holdUntil = t + 8 * BAR;
    };
    const shake = V();
    REGIE.camFn = (p, l) => {
      if (!CAM.shot) return;
      const t = clock.elapsedTime, s = t - CAM.startT, k = Math.min(1, s / (CAM.len * BEAT));
      CAM.shot(s, k, p, l);
      if (UW.groove && A.section === 'drop') p.add(shake.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(A.bass * .5));
      if (UW.shake > .01) p.add(shake.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(UW.shake * 1.4));   // a detonation's shock
    };
    CAM.update = (t, phase, beat, beatNew) => {
      if (camMode === 'auto') { camMode = 'shot'; controls.enabled = false; }   // this world runs its own camera; C still frees it
      if (camMode !== 'shot') return;
      if (CAM.timeline && CAM.timeline(t, beat)) return;             // 14e: the Drehbuch's shot list while our track plays
      if (CAM.holdUntil) { if (t < CAM.holdUntil) return; CAM.holdUntil = 0; CAM.phase = phase; CAM.cut(phase, t, beat); return; }
      if (!CAM.shot || phase !== CAM.phase) { CAM.phase = phase; CAM.cut(phase, t, beat); return; }
      if (beatNew && beat % 4 === 0 && beat - CAM.start >= CAM.len) CAM.cut(phase, t, beat);
    };
  }

  // ---- which stretch of the track we are in: from the track time if our track plays, else from the section detector
  const phaseOf = (t, tt) => {
    if (UW.calmUntil > t) return 'break';
    if (tt != null) {
      if (tt >= FADE_AT) return 'outro';
      if (tt >= BREAK_AT && tt < REENTRY_AT) return 'break';
      if (tt >= REENTRY_AT && tt < GROOVE_BACK) return 'build';
      return UW.groove ? 'groove' : 'intro';
    }
    if (A.section === 'break') return 'break';
    if (A.section === 'build') return UW.groove ? 'build' : 'intro';
    return UW.groove ? 'groove' : 'intro';
  };

  // ---- the look through water: an own post pass in front of the OutputPass (02-renderer stays as it is)
  // 1 grade (full res): a slight wobble of the image, per-channel absorption by distance (red dies first, the far reads
  //   blue-green, contrast drops), a blur radius for the depth of field in alpha
  // 2 rays (quarter res): radial blur of the bright open water towards the light, shafts through kelp and over the reef
  // 3 final (full res): far blur (gather, 12 taps), rays on top, a little teal in the shadows, vignette, fine grain
  const POST = { focus: 60, p: V(), l: V(), sun: new THREE.Vector2(.6, 1.3) };
  // how murky the water is: murky water makes the picture look foggy and cheap. One factor on the fog, the absorption and the far
  // blur; 1 is the look before, ?klar=<k> sets it
  const KLAR = +(new URLSearchParams(location.search).get('klar') ?? .45);
  // and the veil over everything: the additive rays, the grey in the colours, the flat contrast. 1 is the look before, ?dunst=<k>
  const DUNST = +(new URLSearchParams(location.search).get('dunst') ?? .5);
  {
    // the scene pass needs a depth texture: both composer buffers get one (they swap, the scene lands in either)
    for (const rt of [composer.renderTarget1, composer.renderTarget2]) {
      rt.dispose(); rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height); rt.depthTexture.type = THREE.UnsignedIntType;
    }
    const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
    const HASH = `float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
    POST.grade = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, uNear: { value: camera.near }, uFar: { value: camera.far }, uTime: U.uTime,
        uDist: { value: .0007 }, uSigma: { value: new THREE.Vector3(.0068, .0027, .0019).multiplyScalar(KLAR) }, uWater: { value: new THREE.Color() }, uFocus: { value: 60 },
        uVortS: { value: V() }, uAsp: { value: 16 / 9 } },
      vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: `#include <packing>
        uniform sampler2D tColor, tDepth; uniform float uNear, uFar, uTime, uDist, uFocus, uAsp; uniform vec3 uSigma, uWater, uVortS; varying vec2 vUv;
        void main(){
          vec2 uv = vUv;
          uv += vec2(sin(uv.y * 29. + uTime * 1.6) + sin(uv.y * 11. - uTime * 1.05 + uv.x * 6.),
                     cos(uv.x * 23. + uTime * 1.3) + sin(uv.x * 9. + uTime * .8 - uv.y * 5.)) * uDist;
          if (uVortS.z > .001) {                                                    // the vortex twists the picture round its axis
            vec2 q = (uv - uVortS.xy) * vec2(uAsp, 1.); float r = length(q);
            float a = uVortS.z * (.5 + .08 * sin(uTime * 2.3)) * exp(-r * r / .07);
            float cs = cos(a), sn = sin(a); q = mat2(cs, -sn, sn, cs) * q; uv = uVortS.xy + q / vec2(uAsp, 1.);
          }
          float d = texture2D(tDepth, uv).x;
          bool open = d > .99999;                                         // open water / the surface: their shaders fade on their own
          float z = open ? 0. : -perspectiveDepthToViewZ(d, uNear, uFar);
          vec3 c = texture2D(tColor, uv).rgb;
          vec3 T = exp(-uSigma * z);
          T = mix(T, vec3(1.), smoothstep(.3, 1.4, dot(c, vec3(.2126, .7152, .0722))) * .55);   // self-lit things (the wall, lamps) carry further
          c = c * T + uWater * (1. - T);
          float zc = open ? 700. : z;
          float coc = clamp((zc - uFocus * 1.35) / (uFocus * 1.6 + 70.), 0., 1.);   // far blur behind the subject
          coc = max(coc, smoothstep(uFocus * .35, uFocus * .1, zc) * .55);             // and a little right at the lens
          gl_FragColor = vec4(c, coc);
        }`
    });
    POST.rays = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, uSun: { value: POST.sun } },
      vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: HASH + `
        uniform sampler2D tColor, tDepth; uniform vec2 uSun; varying vec2 vUv;
        void main(){
          vec2 st = (uSun - vUv) / 26. * .85, p = vUv + st * h12(gl_FragCoord.xy);
          float acc = 0., w = 1.;
          for (int i = 0; i < 26; i++) {
            float open = step(.99999, texture2D(tDepth, p).x);
            float l = dot(texture2D(tColor, p).rgb, vec3(.3, .59, .11));
            acc += open * smoothstep(.015, .2, l) * w; w *= .955; p += st;
          }
          gl_FragColor = vec4(vec3(acc / 26.), 1.);
        }`
    });
    POST.fin = new THREE.ShaderMaterial({
      uniforms: { tGrade: { value: null }, tRays: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: U.uTime, uMaxR: { value: 7 * (.4 + .6 * KLAR) },
        uRayCol: { value: new THREE.Color(.45, .75, .95) }, uRayK: { value: .5 }, uVig: { value: .34 }, uGrain: { value: .045 }, uFade: { value: 1 }, uDunst: { value: DUNST } },
      vertexShader: VS, depthTest: false, depthWrite: false,
      fragmentShader: HASH + `
        uniform sampler2D tGrade, tRays; uniform vec2 uRes; uniform float uTime, uMaxR, uRayK, uVig, uGrain, uFade, uDunst; uniform vec3 uRayCol; varying vec2 vUv;
        void main(){
          vec4 c0 = texture2D(tGrade, vUv);
          float R = c0.a * uMaxR * uRes.y / 1080.;
          vec3 sum = c0.rgb; float ws = 1.;
          if (R > .6) {
            float rot = h12(gl_FragCoord.xy) * 6.283;
            for (int i = 0; i < 12; i++) {
              float r = sqrt((float(i) + .5) / 12.), a = float(i) * 2.39996 + rot;
              vec4 s = texture2D(tGrade, vUv + vec2(cos(a), sin(a)) * r * R / uRes);
              float w = clamp(s.a * uMaxR * uRes.y / 1080. - r * R + 1., 0., 1.);   // a sharp neighbour does not smear into the blur
              sum += s.rgb * w; ws += w;
            }
          }
          vec3 c = (sum / ws) * 1.12 + texture2D(tRays, vUv).r * uRayCol * uRayK;
          float l = dot(c, vec3(.2126, .7152, .0722));
          c = mix(vec3(l), c, 1. - .12 * uDunst) + vec3(0., .004, .007) * (1. - smoothstep(0., .15, l));   // a touch less colour, teal in the deep shadows
          c = mix(c, c * c * (3. - 2. * c), (1. - uDunst) * .6);                // less veil: a gentle S-curve, deeper blacks
          vec2 q = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
          c *= 1. - uVig * smoothstep(.25, 1.05, length(q));
          c += (h12(gl_FragCoord.xy + fract(uTime * 7.13) * 917.) - .5) * uGrain * (.03 + l);
          c = mix(vec3(.01, .05, .08), c, uFade);                                // fade in / out (the Drehbuch, 14e): from deep blue
          gl_FragColor = vec4(max(c, 0.), 1.);
        }`
    });
    class UnderwaterPass extends Pass {
      constructor() {
        super(); this.needsSwap = true; this.quad = new FullScreenQuad();
        this.rtG = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
        this.rtR = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
      }
      setSize(w, h) { POST.grade.uniforms.uAsp.value = w / Math.max(1, h); this.rtG.setSize(w, h); this.rtR.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); POST.fin.uniforms.uRes.value.set(w, h); }
      render(r, writeBuffer, readBuffer) {
        POST.grade.uniforms.tColor.value = POST.rays.uniforms.tColor.value = readBuffer.texture;
        POST.grade.uniforms.tDepth.value = POST.rays.uniforms.tDepth.value = readBuffer.depthTexture;
        this.quad.material = POST.grade; r.setRenderTarget(this.rtG); this.quad.render(r);
        this.quad.material = POST.rays; r.setRenderTarget(this.rtR); this.quad.render(r);
        POST.fin.uniforms.tGrade.value = this.rtG.texture; POST.fin.uniforms.tRays.value = this.rtR.texture;
        this.quad.material = POST.fin; r.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(r);
      }
    }
    POST.pass = new UnderwaterPass();
    const at = composer.passes.findIndex(p => p instanceof OutputPass);
    composer.insertPass(POST.pass, at < 0 ? composer.passes.length : at);
    const vL = V();
    POST.update = (dt, dawn, rays) => {
      // focus on what the shot looks at (the director's look point), else on the orbit target
      if (camMode === 'shot' && CAM.shot) { const s = clock.elapsedTime - CAM.startT; CAM.shot(s, Math.min(1, s / (CAM.len * BEAT)), POST.p, POST.l); }
      else POST.l.copy(controls.target);
      const want = THREE.MathUtils.clamp(camera.position.distanceTo(POST.l), 8, 400);
      POST.focus += (want - POST.focus) * (1 - Math.exp(-dt * 3));
      POST.grade.uniforms.uFocus.value = POST.focus;
      POST.grade.uniforms.uWater.value.copy(WU.uFogCol.value);   // the same colour as the open water, no seam at the horizon
      // where the light sits on screen; behind the camera it comes from the top edge
      vL.copy(WU.uSun.value).transformDirection(camera.matrixWorldInverse);
      if (vL.z < -.05) { vL.applyMatrix4(camera.projectionMatrix); POST.sun.set(vL.x * .5 + .5, vL.y * .5 + .5); }
      else { const k = Math.hypot(vL.x, vL.y) || 1; POST.sun.set(.5 + vL.x / k * .9, .5 + Math.max(.3, vL.y / k) * 1.1); }
      POST.fin.uniforms.uRayK.value = (.35 + dawn * .45) * (.5 + rays * .6) * DUNST;
      // where the vortex axis sits on screen (a third of the way up the column)
      const vs = POST.grade.uniforms.uVortS.value;
      if (VORT.s > .001) {
        vL.copy(VORT.c).add(V(0, 22, 0)).applyMatrix4(camera.matrixWorldInverse);
        if (vL.z < -5) { vL.applyMatrix4(camera.projectionMatrix); vs.set(vL.x * .5 + .5, vL.y * .5 + .5, VORT.s); } else vs.z = 0;
      } else vs.z = 0;
    };
  }

  Object.assign(window.__unterwasser, { CAM, POI, WRECK, WALL, UW, FISH, BUB, KELP, POST, SEAH, JEL, CET, SUBS, VORT, WU, phaseOf, pressure });   // for the console and for testing
  L.POST = POST;                                                  // the vortex (13c) reads POST.l at run time
  island.position.y = 0;
  let lastBeat = -1, lastBar = 0, bassAvg = 0, lastBoom = -99, dawn = 0, grooveK = 0, rays = .6, ventAcc = 0;
  updaters.push((t, dt) => {
    island.position.y = 0; island.rotation.y = 0;               // the stage stands on the reef, it does not float
    const tt = TT();
    // the beat clock: from the track grid if our track plays (the intro has no kick to detect), else the beat detector
    const beat = tt != null ? Math.floor((tt - T0) / BEAT) : A.beatCount, beatNew = beat !== lastBeat; lastBeat = beat;
    WU.uBeatPos.value = tt != null ? (tt - T0) / BEAT : A.beatCount + (A.phase || 0);
    // groove from bar 33 on its own; the groove cue switches it earlier, seeking back before the cue undoes that
    if (UW.forced && tt != null && tt < UW.forcedAt - .5) UW.forced = false;
    const autoGroove = tt != null ? tt >= GROOVE_AT : A.beatCount >= 32;
    UW.groove = UW.forced || autoGroove;
    const phase = phaseOf(t, tt), calm = phase === 'break' || phase === 'outro';

    // intro: a sub boom on the one of bars 1, 5, 9 … 29, the chord stabs two bars later
    bassAvg += (A.bass - bassAvg) * (1 - Math.exp(-dt * 1.2));
    if (tt != null) {
      const bar = Math.floor((tt - T0) / BAR) + 1;
      if (bar !== lastBar) {
        if (bar >= 1 && bar <= 32 && !UW.groove) {
          if ((bar - 1) % 4 === 0) { pressure(.45, 2.6); UW.glow = 1; }
          if ((bar - 3) % 4 === 0) { UW.rayBoost = Math.max(UW.rayBoost, .8); UW.coralFlash = Math.max(UW.coralFlash, .5); }
        }
        lastBar = bar;
      }
    } else if (!UW.groove && A.bass - bassAvg > .3 && t - lastBoom > 3) { lastBoom = t; pressure(.45, 2.6); UW.glow = 1; }   // another track: booms from the bass

    // night → dawn over the track (or slowly over the beats without it)
    const dur = A.el?.duration;
    const want = tt != null && dur > 0 ? Math.min(1, tt / dur) : Math.min(1, A.beatCount / 560);
    dawn += (want - dawn) * (1 - Math.exp(-dt * .5));
    WU.uDawn.value = dawn;
    WU.uFogCol.value.copy(NIGHT).lerp(DAWN, dawn); scene.fog.color.copy(WU.uFogCol.value); scene.background.copy(WU.uFogCol.value);
    WU.uFogD.value = scene.fog.density = (.0039 - dawn * .0007) * Math.sqrt(KLAR);   // FogExp2 squares d·density: √k scales the optical depth by k
    hemi.intensity = .7 + dawn * .6;
    WU.uCam.value.copy(camera.position);

    // the groove blends in, the kelp swings on the beat
    grooveK += ((UW.groove && !calm ? 1 : 0) - grooveK) * (1 - Math.exp(-dt * .8));
    WU.uGroove.value = grooveK;

    // the pressure wave
    const age = t - UW.wave.t0, ws = age < UW.wave.len ? (1 - age / UW.wave.len) * UW.wave.k : 0, wr = age * (UW.wave.len < 2 ? 70 : 48);
    WU.uWave.value.set(UW.wave.c.x, UW.wave.c.y, UW.wave.c.z, wr); WU.uWaveS.value = ws;
    WAVE.shell.visible = ws > .01; WAVE.shell.scale.setScalar(Math.max(.1, wr)); WAVE.shell.position.copy(UW.wave.c); WAVE.mat.uniforms.uS.value = ws;
    WAVE.light.position.copy(UW.wave.c); WAVE.light.intensity = ws * 600; WAVE.light.distance = 60 + wr * 1.5;
    bloom.strength += ws * .35;

    // rays: dawn and bass, the stabs and the light cue open them, calm makes them soft
    UW.rayBoost *= Math.exp(-dt * 1.4); UW.rayFlick *= Math.exp(-dt * 1.6);
    const rWant = (calm ? .45 : .7) + dawn * .4 + (UW.groove && !calm ? A.bass * .5 : A.mid * .3) + UW.rayBoost;
    rays += (rWant - rays) * (1 - Math.exp(-dt * 3));
    WU.uRays.value = rays; rayMat.uniforms.uFlick.value = UW.rayFlick;
    RAYS.children.forEach((m, i) => { m.rotation.x = .22 + Math.sin(t * .05 + m.userData.ph) * .04; m.rotation.z = -.18 + Math.sin(t * .04 + i) * .04; });

    // corals: mids → glow, a flash on the corals cue and on the stabs, the boom lights them from below
    UW.coralFlash *= Math.exp(-dt * 3.5); UW.glow *= Math.exp(-dt * 1.2);
    const ck = (calm ? .3 : .55) + A.mid * 1.6 + UW.coralFlash * 3 + UW.glow * .5 + (beatNew && UW.groove && !calm ? .25 : 0);
    for (const c of CORALS.mats) c.mat.emissiveIntensity = c.k * ck + c.f * UW.coralFlash;   // calm colour by day, the flash stays a bright accent
    for (const l of CORALS.lights) l.intensity = 3 + ck * 20;

    // bubbles: a steady trickle, more on the off-beats in the groove
    ventAcc += dt * (calm ? 10 : 16 + A.high * 40);
    while (ventAcc > 1) { BUB.emit(Math.floor(Math.random() * POI.vents.length)); ventAcc -= 1; }
    if (beatNew && UW.groove && !calm && beat % 2 === 1) BUB.emit(Math.floor(Math.random() * POI.vents.length), 6);
    BUB.update(t, dt, wavePushCPU);

    // sea life: the light direction for the fish glints, the lanternfish glow brighter in the dark and in the break
    SUNV.value.copy(WU.uSun.value).transformDirection(camera.matrixWorldInverse);
    FISH.mats.glow.userData.u.uGlow.value = .45 + (1 - dawn) * .6 + (phase === 'break' ? .5 : 0) + JEL.flash * .5;
    UW.shake *= Math.exp(-dt * 3);
    FISH.update(t, dt, calm);
    WRECK.update(t, dt); WRECK.school.update(t, dt, calm);
    SEAH.update(t);
    JEL.update(t, dt, phase, dawn);
    VORT.update(t, dt);
    CET.update(t, dt);
    SUBS.update(t, dt);
    // the automatic director for the big visitors: a submarine now and then in the groove (it rarely fires on its own),
    // dolphins in the groove, the whale in the calm stretches, a vortex as the build winds up
    const grooving = UW.groove && !calm;
    if (grooving && !UW.scripted) {
      if (!SUBS.nextAuto) SUBS.nextAuto = t + rnd(25, 45);
      if (t > SUBS.nextAuto) { if (!SUBS.active().length) SUBS.spawn({ auto: true }); SUBS.nextAuto = t + rnd(85, 140); }
      if (!CET.nextDol) CET.nextDol = t + rnd(50, 80);
      if (t > CET.nextDol) { if (!CET.d.on) CET.podGo(); CET.nextDol = t + rnd(100, 170); }
    }
    if ((calm || phase === 'intro') && !UW.scripted) {
      if (!CET.nextWhale) CET.nextWhale = t + rnd(30, 60);
      if (t > CET.nextWhale) { if (!CET.w.on) CET.whaleGo(); CET.nextWhale = t + rnd(180, 260); }
    }
    if (phase === 'build' && UW.lastPhase !== 'build' && t - VORT.t0 > 30 && !UW.scripted) VORT.go(4);
    UW.lastPhase = phase;
    WALL.update(dt, phase, beat, beatNew);
    CAM.update(t, phase, beat, beatNew);
    POST.update(dt, dawn, rays);
  });

  // ---- cues: accents set in marken.html, fired on the beat by 12b-cues; the automatic director runs on without them
  if (typeof CUE === 'undefined') console.warn('unterwasser: 12b-cues not loaded, no cues');
  else {
    const now = () => clock.elapsedTime, beatNow = () => { const tt = TT(); return tt != null ? Math.floor((tt - T0) / BEAT) : A.beatCount; };
    CUE.def('plankton', 'Plankton burst (wall)', () => WALL.burst());
    CUE.def('lichtkampf', 'Light fight (wall)', () => WALL.burst('lichtkampf'));
    CUE.def('druckwelle', 'Pressure wave', () => { pressure(1, 1.8); flash(.12); UW.coralFlash = Math.max(UW.coralFlash, .6); });
    CUE.def('schwarm', 'Swarm turns', () => { UW.turn.t0 = now(); for (const s of FISH.schools) s.dir *= -1; });
    CUE.def('licht', 'Light rays flicker', () => { UW.rayFlick = 1; UW.rayBoost = Math.max(UW.rayBoost, .9); });
    CUE.def('blasen', 'Bubble burst', () => { POI.vents.forEach((v, i) => BUB.emit(i, 130, 1.6)); });
    CUE.def('korallen', 'Corals flash', () => { UW.coralFlash = 1.4; });
    CUE.def('groove', 'Groove starts', () => { UW.forced = true; UW.forcedAt = TT() ?? 0; UW.calmUntil = 0; });
    CUE.def('ruhe', 'Calm', () => { UW.calmUntil = now() + 8 * BAR; });
    CUE.def('uboot', 'Submarine passes', () => { SUBS.spawn({ near: true }); });
    CUE.def('torpedo', 'Torpedo', () => {
      const s = SUBS.focus();
      if (s && camera.position.distanceTo(s.g.position) < 420) SUBS.fire(s);
      else SUBS.spawn({ near: true, fireAfter: 9 });                    // none in the picture: one comes in and fires
    });
    CUE.def('quallen', 'Jellyfish glow', () => { JEL.flash = 1.4; });
    CUE.def('quallenshow', 'Jellyfish show (8 bars)', () => JEL.showGo(8));
    CUE.def('fischzug', 'Big fish passes', () => FISH.pass());
    CUE.def('manta', 'Mantas glide over the stage', () => FISH.mantas());
    CUE.def('strudel', 'Vortex', () => VORT.go(6));
    CUE.def('delfine', 'Dolphins pass', () => CET.podGo());
    CUE.def('wal', 'Whale passes', () => CET.whaleGo(true));
    for (const name of Object.keys(CAM.shots)) CUE.def('kamera-' + name, 'Camera: ' + CAM.titles[name], () => {
      if (name === 'uboot') { CAM.sub = SUBS.focus() || SUBS.spawn({ near: true }); }
      CAM.hold(name, now(), beatNow());
    });
  }
}
