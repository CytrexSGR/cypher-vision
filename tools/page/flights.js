// What each interlude flight (window.ZWISCHEN.flights) costs: longest frame gap while it is built, draw calls, triangles,
// render time at 1920x1080. ?flights=a,b picks some (default: all, stops after 25 s); ?flightparts=a also times every
// object of flight a by hiding it.
(async () => {
  const q = new URLSearchParams(location.search), gl = renderer.getContext(), out = {}, rt = new THREE.WebGLRenderTarget(1920, 1080), px = new Uint8Array(4);
  const frame = () => new Promise(r => requestAnimationFrame(r));
  const sync = () => { renderer.setRenderTarget(rt); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); renderer.setRenderTarget(null); };
  const gap = async work => { let max = 0, last = performance.now(), on = true; const tick = () => { const t = performance.now(); max = Math.max(max, t - last); last = t; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick); await work(); on = false; return Math.round(max); };
  const time = async (f, moving) => {
    const ms = [];
    for (let i = 0; i < 7; i++) { await frame(); sync(); const a = performance.now(), at = moving ? .15 + i * .12 : .3; for (let j = 0; j < 4; j++) f.render(renderer, rt, 1 + j * .016, .016, at, at); sync(); ms.push((performance.now() - a) / 4); }
    return ms.sort((a, b) => a - b);
  };
  const parts = q.get('flightparts'), names = parts ? [parts] : q.get('flights')?.split(',') || Object.keys(ZWISCHEN.flights), t0 = performance.now();
  out.idle_gap = await gap(() => new Promise(r => setTimeout(r, 1000)));
  for (const n of names) {
    const f = ZWISCHEN.flights[n];
    if (!f) { out[n] = 'no such flight, there are: ' + Object.keys(ZWISCHEN.flights).join(); continue; }
    if (performance.now() - t0 > 25000) { out.left_over = names.slice(names.indexOf(n)); break; }
    try {                                                        // a flight may need input the page does not have
      const build_gap = await gap(async () => { await f.bau(); f.start(32); await frame(); await frame(); });
      renderer.info.autoReset = false; renderer.info.reset(); f.render(renderer, rt, 1, .016, .6, .6);
      const { calls, triangles } = renderer.info.render; renderer.info.autoReset = true;
      const ms = await time(f, true);
      out[n] = { calls, triangles, ms_min: +ms[0].toFixed(1), ms_median: +ms[3].toFixed(1), build_gap, context_lost: gl.isContextLost() };
      if (parts && f.w) {
        out[n].objects = [];
        for (const o of f.w.scene.children.filter(o => !o.isLight)) { o.visible = false; out[n].objects.push([o.geometry?.type || o.type, o.material?.type, o.count || 0, +(await time(f))[3].toFixed(1)]); o.visible = true; }
      }
    } catch (e) { out[n] = 'failed: ' + e.message; renderer.info.autoReset = true; }
  }
  rt.dispose(); return out;
})()
