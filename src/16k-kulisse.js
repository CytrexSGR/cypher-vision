// Cypher Vision · 16k-kulisse (classic script, after all sets): the base of the island follows the set (meadow and trees do not belong
// into the water world). While 'flut' stands, everything 16c-himmel planted on the island sinks into the ground and a floor of rippled sand comes up.
// While 'club' stands the same things sink; its floor is its own (16l-club).
{
  const land = () => (window.PART_ADDED?.['16c-himmel']?.island || []).filter(o => o.isObject3D && !o.isLight && !/hang|kite/i.test(o.name));
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), rnd = (a, b) => a + Math.random() * (b - a);
  g.fillStyle = '#c9b48a'; g.fillRect(0, 0, 1024, 1024);
  for (let y = -20; y < 1044; y += 9) { g.beginPath(); for (let x = 0; x <= 1024; x += 8) { const w = y + Math.sin(x * .017 + y * .021) * 9 + Math.sin(x * .043 - y * .013) * 4; x ? g.lineTo(x, w) : g.moveTo(x, w); } g.strokeStyle = 'rgba(122,98,66,.32)'; g.lineWidth = 3; g.stroke(); g.translate(0, 3); g.strokeStyle = 'rgba(255,240,205,.30)'; g.lineWidth = 2; g.stroke(); g.translate(0, -3); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = ['#8f7a55', '#efe0bb', '#a58d64', '#7c8a78'][i % 4]; g.globalAlpha = rnd(.2, .7); g.fillRect(rnd(0, 1024), rnd(0, 1024), rnd(1, 3), rnd(1, 3)); } g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const u = { uT: { value: 0 }, uK: { value: 0 } }, mat = new THREE.MeshStandardMaterial({ map: t, roughness: .92 });
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec2 vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position.xy;');
    sh.fragmentShader = 'uniform float uT, uK; varying vec2 vG;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float rr = length(vG); if (rr < 29.9 * (1. - uK) - .01) discard;                         // the sand flows in from the edge
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .42, .42), .28 + .25 * smoothstep(14., 29., rr));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec2 q = vG * .34; float c1 = 0.; for (int i = 0; i < 3; i++) { float f = float(i); q += vec2(sin(q.y * 1.7 + uT * .35 + f * 2.1), cos(q.x * 1.5 - uT * .28 + f)) * .55; c1 += 1. / (.35 + 6. * abs(sin(q.x + q.y * .6))); }
      totalEmissiveRadiance += vec3(.45, .85, .75) * pow(c1 / 3., 2.) * .045;`); };                                 // slow net of light from the surface
  const sand = new THREE.Mesh(new THREE.CircleGeometry(29.9, 128), mat); sand.rotation.x = -Math.PI / 2; sand.position.y = .045; sand.visible = false; sand.receiveShadow = true; sand.name = 'sand'; island.add(sand);
  let was = -1; const base = new WeakMap();
  const da = s => s?.fertig ? Math.min(1, Math.max(0, s.k)) : 0;
  updaters.push(t => { const S = window.UMBAU?.sets, f = da(S?.flut), k = Math.max(f, da(S?.club)); u.uT.value = t; u.uK.value = Math.min(1, f * 1.6); sand.visible = f > .001;
    if (k === was) { if (k > .55) for (const o of land()) if (base.has(o)) o.visible = false; return; } was = k; const h = Math.max(.001, 1 - k * 1.8);
    for (const o of land()) { if (!base.has(o)) { if (k === 0) continue; base.set(o, { y: o.scale.y, v: o.visible }); }
      const b = base.get(o); if (o.isMesh && o.geometry?.type === 'CircleGeometry') { o.visible = k < .6; continue; } o.scale.y = b.y * h; o.visible = k < .55; } });
}
