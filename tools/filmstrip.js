// filmstrip.js: a contact sheet of the running stage, taken at beat positions (filmstrip.sh puts the mode in place of __MODE__).
// audience: fixed view of the crowd, 9 frames 2.5 beats apart. hero: one hero figure, 16 frames half a beat apart.
// wide: the hero stage as a whole, 9 frames one beat apart. Returns "IMG<data url>|<json with what was on>".
(async () => {
  const MODE = '__MODE__';
  const [W, H, cols, rows] = { audience: [800, 450, 3, 3], hero: [640, 400, 4, 4], wide: [960, 540, 3, 3] }[MODE];
  const cv = document.createElement('canvas'); cv.width = W * cols; cv.height = H * rows;
  const g = cv.getContext('2d'), raf = () => new Promise(r => requestAnimationFrame(r));
  const cam = new THREE.PerspectiveCamera({ audience: 40, hero: 38, wide: 42 }[MODE], W / H, .1, 600);
  let stage = null;
  if (MODE === 'audience') {
    cam.position.set(3, 7, 30); island.localToWorld(cam.position); cam.lookAt(island.localToWorld(new THREE.Vector3(0, 2, 10)));
  } else {
    stage = HELDEN.stufen.find(s => s.helden.length && s.group.visible !== false) || HELDEN.stufen[0];
    const h = stage.helden[0];
    const p = h.mesh.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(0, 0, 1).applyQuaternion(h.mesh.getWorldQuaternion(new THREE.Quaternion()));
    cam.position.copy(p).addScaledVector(f, MODE === 'hero' ? 17 : 30); cam.position.y = p.y + (MODE === 'hero' ? 6 : 13);
    cam.lookAt(p.x, p.y + (MODE === 'hero' ? 2 : 3), p.z - (MODE === 'hero' ? 0 : 8 * f.z));
  }
  cam.updateMatrixWorld();
  for (let i = 0; i < 30; i++) await raf();
  // the first picture from a new camera compiles shaders and can take seconds: get that over before the clock starts
  renderer.setRenderTarget(null); renderer.render(scene, cam); g.drawImage(renderer.domElement, 0, 0, W, H);
  for (let i = 0; i < 3; i++) await raf();
  const b0 = { audience: Math.floor(STREAM.beat()) + 1, hero: Math.floor(STREAM.beat() / 4) * 4 + 4, wide: Math.floor(STREAM.beat() / 8) * 8 + 8 }[MODE];
  const step = { audience: 2.5, hero: .5, wide: 1 }[MODE];
  for (let n = 0; n < cols * rows; n++) {
    while (STREAM.beat() < b0 + n * step) await raf();
    renderer.setRenderTarget(null); renderer.render(scene, cam);
    g.drawImage(renderer.domElement, (n % cols) * W, (n / cols | 0) * H, W, H);
    g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText((STREAM.beat() - b0).toFixed(2), (n % cols) * W + 8, (n / cols | 0) * H + 22);
  }
  const dances = {}, names = window.PUBLIKUM?.taenze?.() || {};
  window.PUBLIKUM?.stand?.figuren.forEach(q => { const k = names[q.to] ?? q.to; dances[k] = (dances[k] || 0) + 1; });
  return 'IMG' + cv.toDataURL('image/jpeg', .86) + '|' + JSON.stringify({ hero: stage?.helden.map(h => h.zu?.name), plan: window.TANZPLAN?.name(STREAM.beat()), bpm: STREAM.bpm, art: STREAM.art, dances });
})()
