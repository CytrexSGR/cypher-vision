// What the draw calls are spent on: visible drawables counted by page part and material, mean and peak calls over 60 frames.
new Promise(done => {
  const partOf = new Map(), rows = {}, parts = {};
  for (const p in PART_ADDED) for (const o of [...PART_ADDED[p].scene, ...PART_ADDED[p].island]) if (!partOf.has(o)) partOf.set(o, p);
  for (const o of stage.children) if (!partOf.has(o)) partOf.set(o, '06-stage');
  const walk = (o, part) => {
    if (!o.visible) return;
    part = (o !== stage && o !== island && partOf.get(o)) || (o.name.startsWith('set-') ? o.name : part);
    if (o.isMesh || o.isLine || o.isPoints || o.isSprite) {
      const m = [].concat(o.material)[0];
      const k = [part, o.type, o.geometry.type, m.type, m.color?.getHexString(), m.transparent ? 't' + m.opacity.toFixed(2) : '', m.blending === 2 ? 'add' : ''].join(' ');
      rows[k] = (rows[k] || 0) + 1; parts[part] = (parts[part] || 0) + 1;
    }
    for (const c of o.children) walk(c, part);
  };
  walk(scene, 'root');
  let n = 0, sum = 0, max = 0, tris = 0; const auto = renderer.info.autoReset; renderer.info.autoReset = false; renderer.info.reset();
  const f = () => {
    if (n > 0 && n <= 60) { const r = renderer.info.render; sum += r.calls; tris += r.triangles; max = Math.max(max, r.calls); }
    renderer.info.reset();
    if (++n !== 61) return;
    updaters.splice(updaters.indexOf(f), 1); renderer.info.autoReset = auto;
    done({ calls: Math.round(sum / 60), max, triangles: Math.round(tris / 60), programs: renderer.info.programs.length, parts, rows: Object.entries(rows).sort((a, b) => b[1] - a[1]).slice(0, 90).map(([k, v]) => v + ' x ' + k) });
  };
  updaters.push(f);
})
