// Cypher Vision · 16r-ruhe (classic script, island broadcast, loaded right after 16-stream): calms the old stage. 2026-12-29: too much
// was blinking at once on the stage. Off: lasers, the white rift, space fights, asteroids, screen show,
// spectrum bars, rainbow floor (a plank deck instead), light cones down to a trace. The beat reaches the old parts only at a quarter. RUHE.k = 0..1 (0 = as calm as it gets), RUHE.zeig('laser', bars) lets one effect
// back in for some bars as an event.
{
  const R = window.RUHE = { k: .25, an: {}, zeig(n, bars = 8) { R.an[n] = STREAM.bar() + bars; } }, an = n => (R.an[n] || 0) > STREAM.bar();
  startShow = () => {}; onSection = () => {}; if (show.on) endShow();
  const weg = [rift, ...(PART_ADDED['09-skirmish']?.scene || []), ...(PART_ADDED['09b-destroyers']?.scene || []), ...(PART_ADDED['08-asteroids']?.scene || [])].filter(o => o && !o.isLight);
  const W7 = PART_ADDED['07-world']?.island || [], balken = W7[0], ringe = W7[1], boden = W7.find(o => o.geometry?.type === 'CircleGeometry');
  const kegel = []; (typeof island !== 'undefined' ? island : scene).traverse(o => { if (o.isMesh && o.material?.uniforms?.uI) kegel.push(o); });
  if (boden) {                                                                   // a quiet deck of dark planks instead of the rainbow spectrum
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); let z = 7; const r = () => (z = z * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 16; i++) for (let x = -r() * 400; x < 1024;) { const l = 300 + r() * 420, v = 26 + r() * 20; g.fillStyle = `rgb(${v * 1.35},${v},${v * .78})`; g.fillRect(x, i * 64, l, 64);
      for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${r() > .5 ? '255,220,180' : '0,0,0'},${.02 + r() * .05})`; g.fillRect(x + r() * l * .3, i * 64 + r() * 64, l * (.3 + r() * .7), 1 + r() * 1.5); }
      g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x, i * 64, 3, 64); g.fillRect(x, i * 64, l, 3); x += l; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8;
    const alt = boden.material; boden.material = new THREE.MeshStandardMaterial({ map: t, roughness: .55, metalness: .05, bumpMap: t, bumpScale: 1.2 }); R.boden = alt; }
  let echt = 0;
  updaters.unshift(() => { echt = A.beat; A.beat *= R.k; });                     // everything registered before and after sees the soft beat …
  updaters.push((t, dt) => {
    A.beat = echt;                                                               // … the clock's own value comes back
    for (const o of weg) o.visible = false;
    const la = an('laser'); for (const l of lasers) { l.visible = la; l.material.opacity *= .5; }
    if (balken) balken.visible = an('balken'); if (ringe) ringe.visible = false; const lk = an('licht') ? .6 : .12; for (const k of kegel) { k.material.uniforms.uI.value = Math.min(k.material.uniforms.uI.value, 1) * lk; }
    U.uBeat.value = echt * R.k; screenUniforms.uWild.value = 0; screenUniforms.uInvert.value = 0; screenUniforms.uFlash.value *= .2;
    bloom.strength = Math.min(bloom.strength, .32); pulseA.intensity = Math.min(pulseA.intensity, 12); pulseB.intensity = Math.min(pulseB.intensity, 12);
    djSpot.intensity = 90; if (camMode === 'event' || camMode === 'chase') camMode = 'auto';
  });
}
