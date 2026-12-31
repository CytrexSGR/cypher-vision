// Black blocks and flicker from broken numbers: lists geometry with non-finite or zero-length data, then renders the current
// view into a float buffer, counts Inf/NaN pixels and halves the object list until the object that writes them is found.
(async () => {
  const bad = [], list = [];
  scene.traverse(o => {
    if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return;
    if (o.visible) list.push(o);
    for (const k of ['position', 'normal', 'uv', 'color']) {
      const a = o.geometry?.attributes[k]; if (!a?.array) continue;
      let broken = 0, flat = 0;
      for (let j = 0; j < a.array.length; j++) if (!isFinite(a.array[j])) broken++;
      if (k === 'normal') for (let j = 0; j < a.count; j++) if (Math.hypot(a.getX(j), a.getY(j), a.getZ(j)) < .5) flat++;
      if (broken || flat) bad.push({ object: o.name || o.type, material: o.material?.type, attribute: k, non_finite: broken, short_normals: flat });
    }
  });
  const W = 960, H = 540, rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), px = new Uint16Array(W * H * 4);
  const count = () => {
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null);
    renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
    let n = 0; for (let i = 0; i < px.length; i += 4) if ((px[i] & 0x7c00) === 0x7c00 || (px[i + 1] & 0x7c00) === 0x7c00 || (px[i + 2] & 0x7c00) === 0x7c00) n++;
    return n;
  };
  const without = a => { a.forEach(o => o.visible = false); const n = count(); a.forEach(o => o.visible = true); return n; };
  const res = { bad_geometry: bad.slice(0, 40), broken_pixels: count() };
  if (res.broken_pixels) {
    let left = list;
    for (let step = 0; step < 16 && left.length > 1; step++) { const a = left.slice(0, left.length >> 1), b = left.slice(left.length >> 1); left = without(a) < without(b) ? a : b; }
    res.writer = left.map(o => ({ type: o.type, name: o.name, material: o.material?.type, vertices: o.geometry?.attributes.position?.count, at: o.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(1)) }));
    res.left_without_it = without(left);
  }
  rt.dispose(); return res;
})()
