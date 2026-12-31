// Cypher Vision · 16y-tempo (classic script, island broadcast, after all sets, before 16z). Same picture, far fewer draw calls (the CPU was the limit).
// The plain meshes of the base stage (parts 04-10 and the DJ model) are drawn through a few THREE.BatchedMesh, one per kind of material. The originals
// stay where they are and keep being animated by their own files: they only leave the camera's layer, and right before each render their world matrix,
// visibility and colour are copied into the batch. Whoever swaps a material or geometry gets the original drawn again. Sets and speakers are left alone.
// window.TEMPO16.set(false) draws the originals again (for comparing), .n = how much is batched.
{
  const srcs = [], batches = [], faint = [], lines = [];
  const T = window.TEMPO16 = { on: true, n: { meshes: 0, batches: 0, lines: 0 }, set };
  const MAPS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap', 'bumpMap', 'lightMap', 'envMap'];
  const own = (m, k) => Object.prototype.hasOwnProperty.call(m, k);
  const skip = o => o.name === 'boxen' || o.name.startsWith('set-');
  const collect = (o, out, not) => { if (o === not || skip(o)) return; out.add(o); for (const c of o.children) collect(c, out, not); };

  const fits = o => {
    const m = o.material, g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || Array.isArray(m) || o.renderOrder || o.layers.mask !== 1) return false;
    if (!(m.isMeshBasicMaterial || m.isMeshStandardMaterial) || own(m, 'onBeforeCompile') || m.vertexColors || m.wireframe || m.clippingPlanes) return false;
    if (m.transparent && m.blending !== THREE.AdditiveBlending) return false;         // order matters there
    if (o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || Object.keys(g.morphAttributes).length || !g.attributes.normal) return false;
    if (g.drawRange.count !== Infinity) return false;
    o.updateWorldMatrix(true, false);
    return o.matrixWorld.determinant() > 0;
  };
  // materials that may share a batch; the colour travels per instance, so it is not part of the key (a glowing one keeps its own batch: it is animated)
  const keyOf = m => [m.type, m.blending, m.transparent, m.side, m.depthWrite, m.depthTest, m.fog, m.toneMapped, ...MAPS.map(k => m[k]?.uuid || ''),
    m.isMeshStandardMaterial ? (m.emissive.getHex() ? m.uuid : [m.roughness, m.metalness, m.flatShading, m.envMapIntensity, m.bumpScale, m.clearcoat, m.clearcoatRoughness].join()) : ''].join('|');

  function plain(g) {                                                           // position, normal, uv, index: the same layout for every geometry of a batch
    const n = g.attributes.position.count, out = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const a = g.attributes[name], arr = new Float32Array(n * size);
      if (a) for (let i = 0; i < n; i++) { arr[i * size] = a.getX(i); arr[i * size + 1] = a.getY(i); if (size > 2) arr[i * size + 2] = a.getZ(i); }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    const idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
  }
  // many meshes are built alike (rods, knobs, lamps): one copy of the vertices is enough
  const shape = g => g.parameters && g.type !== 'BufferGeometry' && !/Extrude|Tube|Shape|Lathe|Edges/.test(g.type)
    ? g.type + JSON.stringify(g.parameters) + g.attributes.position.count + ':' + [0, 1, 2].map(i => g.attributes.position.array[i * 7 + 1]?.toFixed(4)).join() + (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)).radius.toFixed(4)
    : g.uuid;

  // the island bobs: what hangs on it is batched on it, so its still parts stay still inside the batch
  const under = o => { for (; o; o = o.parent) if (o === island) return 1; return 0; };

  function batch(objects) {
    const by = new Map();
    for (const o of objects) if (fits(o)) { const k = keyOf(o.material) + '|' + under(o); by.get(k)?.push(o) || by.set(k, [o]); }
    for (const list of by.values()) {
      if (list.length < 2) continue;
      const geos = new Map(); for (const o of list) { const k = shape(o.geometry); if (!geos.has(k)) geos.set(k, plain(o.geometry)); }
      let nv = 0, ni = 0; for (const g of geos.values()) { nv += g.attributes.position.count; ni += g.index.count; }
      const src = list[0].material, mat = src.clone(), add = src.transparent;
      mat.color.setRGB(1, 1, 1); if (add) mat.opacity = 1;                       // additive: the opacity goes into the instance colour
      const b = new THREE.BatchedMesh(list.length, nv, ni, mat);
      if (!add) b.renderOrder = -.5;                                             // drawn first: outlines lying on a face stay on top
      b.name = 'tempo'; b.matrixAutoUpdate = false;
      // no per-instance culling or sorting on the CPU: the batch then uploads nothing while nothing in it changes (the GPU had room)
      b.frustumCulled = b.sortObjects = b.perObjectFrustumCulled = false;
      const ids = new Map(); for (const [k, g] of geos) { ids.set(k, b.addGeometry(g)); g.dispose(); }
      const rows = list.map(o => {
        const id = b.addInstance(ids.get(shape(o.geometry)));
        b.setColorAt(id, o.material.color);
        o.layers.disable(0);
        return { o, id, mat: o.material, geo: o.geometry, ver: o.geometry.attributes.position.version, r: -1, g: -1, b: -1, vis: true, e: new Float32Array(16) };
      });
      const home = under(list[0]) ? island : scene; home.add(b); batches.push({ b, home, mat, src, add, rows }); T.n.batches++; T.n.meshes += rows.length;
    }
    for (const o of objects) if (o.isMesh && o.layers.mask === 1 && !Array.isArray(o.material) && o.material.transparent && !o.material.isShaderMaterial) faint.push(o);
  }

  // still lines of one material hanging on the island (the vines): one set of line segments
  function mergeLines(objects) {
    const by = new Map();
    for (const o of objects) if (o.isLine && !o.isLineSegments && o.parent === island && o.layers.mask === 1 && !o.material.vertexColors && !o.material.transparent && o.geometry.attributes.position.version === 0) by.get(o.material)?.push(o) || by.set(o.material, [o]);
    for (const [mat, list] of by) {
      if (list.length < 2) continue;
      const pts = [], a = new THREE.Vector3();
      for (const o of list) { o.updateMatrix(); const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count - 1; i++) for (const k of [i, i + 1]) { a.fromBufferAttribute(p, k).applyMatrix4(o.matrix); pts.push(a.x, a.y, a.z); }
        o.layers.disable(0); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const m = new THREE.LineSegments(g, mat); m.name = 'tempo'; island.add(m); lines.push({ m, list }); T.n.lines += list.length;
    }
  }

  const shown = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
  function sync() {
    for (const { b, home, mat, src, add, rows } of batches) {
      if (home !== scene) inv.copy(home.matrixWorld).invert();
      if (mat.emissive) { mat.emissive.copy(src.emissive); mat.emissiveIntensity = src.emissiveIntensity; }
      if (!add) mat.opacity = src.opacity;
      for (const s of rows) {
        const o = s.o, m = o.material;
        if (s.gone) continue;
        if (m !== s.mat || o.geometry !== s.geo || o.geometry.attributes.position.version !== s.ver) { s.gone = true; o.layers.enable(0); b.setVisibleAt(s.id, false); continue; }
        const k = add ? m.opacity : 1, vis = m.visible && k > .004 && shown(o);
        if (vis !== s.vis) b.setVisibleAt(s.id, s.vis = vis);
        if (!vis) continue;
        if (home === scene) rel.copy(o.matrixWorld); else rel.multiplyMatrices(inv, o.matrixWorld);
        const e = rel.elements; let moved = false; for (let i = 0; i < 16; i++) if (Math.abs(e[i] - s.e[i]) > 2e-5) { moved = true; break; }
        if (moved) { s.e.set(e); b.setMatrixAt(s.id, rel); }
        const r = m.color.r * k, g = m.color.g * k, bl = m.color.b * k;
        if (r !== s.r || g !== s.g || bl !== s.b) { s.r = r; s.g = g; s.b = bl; b.setColorAt(s.id, col.setRGB(r, g, bl)); }
      }
    }
    for (const o of faint) if (o.material.opacity < .004) o.layers.disable(0); else o.layers.enable(0);
  }
  const col = new THREE.Color(), inv = new THREE.Matrix4(), rel = new THREE.Matrix4();

  function set(on) {
    T.on = on;
    for (const { b, rows } of batches) { b.visible = on; for (const s of rows) if (!s.gone) on ? s.o.layers.disable(0) : s.o.layers.enable(0); }
    for (const { m, list } of lines) { m.visible = on; for (const o of list) on ? o.layers.disable(0) : o.layers.enable(0); }
    if (!on) for (const o of faint) o.layers.enable(0);
  }

  // the arcade games on the booth front redraw a 1024x576 canvas every frame; sending it to the GPU was the dearest single thing of a frame
  // (about 7 ms of CPU). On that small LED face 20 pictures a second look the same.
  for (const { tex } of Object.values(GAMES)) { let last = 0;
    Object.defineProperty(tex, 'needsUpdate', { set(v) { const now = performance.now(); if (v !== true || now - last < 45) return; last = now; this.version++; this.source.needsUpdate = true; } }); }

  // after all updaters and after three has brought the world matrices up to date
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) { before.apply(this, a); if (T.on) sync(); };

  const roots = new Set();
  for (const p of ['04-screen', '05-island', '06-stage-dj', '07-world', '09c-logo', '10-lights-show-camera'])
    for (const o of [...(PART_ADDED[p]?.scene || []), ...(PART_ADDED[p]?.island || [])]) roots.add(o);
  // the DJ arrives with its model, so it is batched once that is in
  const all = new Set();
  for (const r of roots) if (r !== island) collect(r, all, DJ.model);
  batch(all); mergeLines(all);
  let dj = false;
  updaters.push(() => { if (!dj && DJ.dress) { dj = true; const s = new Set(); collect(DJ.model, s); batch(s); if (!T.on) set(false); } });
}
