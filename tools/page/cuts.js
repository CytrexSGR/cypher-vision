// Every camera cut in 36 s and whether the flash guard saw it: [ms, distance, direction dot, guard reacted, bar in an 8-bar phrase].
new Promise(done => {
  const L = [], t0 = performance.now(), render = BLITZ.pass.render;
  let p = camera.position.clone(), d = camera.getWorldDirection(new THREE.Vector3());
  BLITZ.pass.render = function (...x) {
    const q = camera.position.clone(), e = camera.getWorldDirection(new THREE.Vector3()), dist = p.distanceTo(q), dot = d.dot(e), before = this.tc;
    render.apply(this, x);
    if (dist > 1.5 || dot < .985) L.push([Math.round(performance.now() - t0), +dist.toFixed(1), +dot.toFixed(3), this.tc !== before, window.STREAM ? +(STREAM.bar() % 8).toFixed(2) : null]);
    p = q; d = e;
  };
  setTimeout(() => { delete BLITZ.pass.render; if (BLITZ.pass.render !== render) BLITZ.pass.render = render; done(L); }, 36000);
})
