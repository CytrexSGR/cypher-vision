// Cypher Vision · 11-loop (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ---------------------------------------------------------------- Loop
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
let camNear = .5;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  updateAudio(t, dt);
  if (A.bpm) document.getElementById('beatinfo').textContent = `${A.bpm.toFixed(1)} BPM · ${A.section}`;
  idle += dt; if (idle > 4 && A.mode !== 'demo' || idle > 8) panel.classList.add('hidden');

  U.uTime.value = t; U.uBass.value = A.bass; U.uMid.value = A.mid; U.uHigh.value = A.high; U.uBeat.value = A.beat;
  U.uHue.value = (t * 0.008) % 1;
  screenUniforms.uFlash.value *= Math.exp(-dt * 5);
  screenUniforms.uBeatN.value = A.beatCount;
  screenUniforms.uInvert.value *= Math.exp(-dt * 9);
  screenUniforms.uWild.value += ((show.on ? 1 : 0) - screenUniforms.uWild.value) * (1 - Math.exp(-dt * 2));
  screenUniforms.uMediaOn.value += (mediaTarget - screenUniforms.uMediaOn.value) * (1 - Math.exp(-dt * 3));

  // island bob
  island.position.y = Math.sin(t * 0.35) * 0.7;
  island.rotation.y = Math.sin(t * 0.05) * 0.06;
  island.userData.rim.material.color.setHSL(0.52 + A.bass * 0.1, 1, 0.45 + A.beat * 0.3);
  island.userData.veinMat.color.setHSL(0.02, 1, 0.3 + A.bass * 0.4);
  island.userData.beam.material.opacity = 0.12 + A.bass * 0.35;
  stage.userData.edges.material.color.setHSL(0.52, 1, 0.4 + A.beat * 0.4);
  booth.userData.edges.material.color.setHSL(.55, 1, .4 + A.beat * .35);
  booth.userData.glow.material.opacity = .2 + A.bass * .5;
  booth.userData.strip.material.color.setHSL(0.0 + A.mid * .12, 1, 0.35 + A.beat * 0.4);


  // decks & mixer
  decks.forEach((d, i) => d.rotation.y -= dt * (3.5 + (i ? 0.02 : 0)));
  const bands = [A.bass, A.mid, A.high];
  for (const m of mixerLeds) {
    if (m.pad) { const on = (A.beatCount % 8) === m.i; m.led.material.color.setHSL(PALETTE[m.i % PALETTE.length], 1, on ? .55 + A.beat * .2 : .08); continue; }
    const on = bands[m.band] * 7 > m.step + .5;
    m.led.material.color.setHSL(0.33 - m.step * 0.065, 1, on ? 0.55 : 0.06);
  }
  for (const f of boothFx.faders) f.fader.position.z = .45 - Math.min(.5, bands[f.ch % 3] * .9);
  for (const k of boothFx.knobs) k.knob.rotation.y = Math.sin(t * .3 + k.ph) * 1.4;
  boothFx.xfader.position.x = Math.sin(t * .25) * .45;

  // DJ: clip runs, the music drives the glow
  if (DJ.mixer) DJ.mixer.update(dt * (A.bpm ? A.bpm / 124 : 0.9 + A.level * 0.3));   // the clip dances at about 124 BPM
  for (const g of DJ.glow) g.m.emissiveIntensity = g.base * (0.5 + A.bass * 1.2 + A.beat * 0.8);
  if (DJ.visor) DJ.visor.emissive.setHSL(0.0 + A.high * 0.15, 1, 0.5);
  const E = (typeof REGIE !== 'undefined' && REGIE.timer) ? REGIE.energy : 1;   // the director's stage energy
  djSpot.intensity = (60 + A.beat * 120) * (.35 + .65 * E);

  // lasers
  for (const l of lasers) {
    const i = l.userData.i;
    l.rotation.z = Math.sin(t * (.5 + i * .07) + i) * .7;
    l.rotation.x = -.35 + Math.sin(t * .3 + i * .5) * .25;
    l.material.opacity = Math.min(1, (.05 + A.high * 1.4 + A.beat * .5) * (A.section === 'break' ? 0 : sectionGain()) * E);
  }
  pulseA.intensity = (8 + A.bass * 45) * E; pulseB.intensity = (8 + A.mid * 45) * E;
  screenGlow.intensity = 10 + A.level * 40;
  bloom.strength = (.45 + A.bass * .35 + (A.section === 'drop' ? .15 : 0)) * (1 - .6 * screenUniforms.uMediaOn.value) * (.5 + .5 * E);   // less glow while footage is on the wall

  // camera
  if (camMode === 'auto') {
    // slow drift between a close shot on the DJ and the wide shot with the screen
    // 0 = close, 1 = wide: drifts on its own, wide in the break, closing in during the build
    const want = A.section === 'break' ? 1 : A.section === 'build' ? 1 - A.intensity : (1 - Math.cos(t * .06)) / 2;
    camNear += (want - camNear) * (1 - Math.exp(-dt * (A.section === 'build' ? .8 : .4)));
    const near = camNear;
    const a = Math.sin(t * .045) * .85, R = 16 + near * 58, h = 9.5 + near * 9 + Math.sin(t * .11) * 2;
    camGoal.set(Math.sin(a) * R, h, Math.cos(a) * R);
    lookGoal.set(0, 6.2 + near * 16, -0.7 - near * 45);
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 1.2));
    lookNow.lerp(lookGoal, 1 - Math.exp(-dt * 1.2));
    camera.lookAt(lookNow);
  } else if (camMode === 'event' && SPACE.camEvent) {
    // close on an island skirmish
    const gp = SPACE.camEvent.g.getWorldPosition(new THREE.Vector3()), sz = SPACE.camEvent.s;
    const a = t * .15;
    camGoal.set(gp.x + Math.sin(a) * (22 + sz), gp.y + 10, gp.z + Math.cos(a) * (22 + sz));
    lookGoal.set(gp.x, gp.y + 4, gp.z);
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 2));
    lookNow.lerp(lookGoal, 1 - Math.exp(-dt * 2.5));
    camera.lookAt(lookNow);
  } else if (camMode === 'chase') {
    // ride behind a ship, looking at its target
    const sh = window.__game3d.ships[chase.ship], sp = sh.g.position;
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(sh.g.quaternion);
    camGoal.copy(sp).addScaledVector(f, -22).add(new THREE.Vector3(0, 6, 0));
    lookGoal.copy(sh.target ? sh.target.m.position : sp.clone().addScaledVector(f, 40));
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 3));
    lookNow.lerp(lookGoal, 1 - Math.exp(-dt * 2.5));
    camera.lookAt(lookNow);
  } else if (camMode === 'screen') {
    if (show.on) { focus.dist = fillDist() * (1 - A.beat * .05); focus.mx = focus.my = 0; }
    const fd = fitDist(), z = Math.max(0, 1 - focus.dist / fd);   // 0 = whole screen, →1 = deep zoom
    focus.x += (focus.mx * SCREEN.w / 2 * z - focus.x) * (1 - Math.exp(-dt * 3));
    focus.y += (focus.my * SCREEN.h / 2 * z - focus.y) * (1 - Math.exp(-dt * 3));
    camGoal.set(SCREEN.pos.x + focus.x, SCREEN.pos.y + focus.y, SCREEN.pos.z + focus.dist);
    lookGoal.set(SCREEN.pos.x + focus.x, SCREEN.pos.y + focus.y, SCREEN.pos.z);
    camera.position.lerp(camGoal, 1 - Math.exp(-dt * 2.2));
    lookNow.lerp(lookGoal, 1 - Math.exp(-dt * 2.6));
    camera.lookAt(lookNow);
  } else if (camMode === 'shot' && REGIE.camFn) {
    // the director's camera: a path per shot; a new shot is a hard cut, inside a shot the camera follows its path closely
    REGIE.camFn(camGoal, lookGoal);
    if (REGIE.camCut) { camera.position.copy(camGoal); lookNow.copy(lookGoal); REGIE.camCut = false; }
    else { camera.position.lerp(camGoal, 1 - Math.exp(-dt * 6)); lookNow.lerp(lookGoal, 1 - Math.exp(-dt * 6)); }
    camera.lookAt(lookNow);
  } else {
    flyStep(dt); controls.update(); lookNow.copy(controls.target);
  }

  for (const th of THRUSTERS) {
    const f = .75 + A.bass * .9 + Math.sin(t * 31 + th.ph) * .08 + Math.random() * .1;
    th.flame.scale.set(1, f, 1); th.core.scale.set(1, f * .9, 1);
    th.flame.material.color.setHSL(.58 - A.bass * .5, 1, .55);
    th.ring.material.color.setHSL(.55, 1, .45 + A.beat * .35);
  }
  screen.position.y = SCREEN.pos.y + Math.sin(t * .45) * .8;
  for (const u of updaters) u(t, dt);
  composer.render(dt);
  requestAnimationFrame(frame);
}
frame();
window.__cv = { controls, startShow, show, A, DJ, THREE, camera, setCam: m => { camMode = m; }, setMode, toggleScreen, addMedia, showMedia, media, get camMode() { return camMode; } };
