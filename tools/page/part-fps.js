// What one named object costs: frame rate with it shown and hidden, three times each in turn. ?object=name (default boxen).
(async () => {
  const name = new URLSearchParams(location.search).get('object') || 'boxen', o = scene.getObjectByName(name);
  if (!o) return 'no object named ' + name;
  const fps = () => new Promise(r => { let n = 0; const a = performance.now(); const f = () => { n++; performance.now() - a > 3000 ? r(+(n * 1000 / (performance.now() - a)).toFixed(1)) : requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const was = o.visible, res = { object: name, shown: [], hidden: [] };
  for (let i = 0; i < 3; i++) { o.visible = true; res.shown.push(await fps()); o.visible = false; res.hidden.push(await fps()); }
  o.visible = was; return res;
})()
