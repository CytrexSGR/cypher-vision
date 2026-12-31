// Cypher Vision · 07-basis (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ================================================================ what every world builds on: the updater list, palette, helpers
const PALETTE = [.58, .0, .14, .33, .52];   // blue, red, yellow, green, cyan
const updaters = [];
const add = (parent, o) => (parent.add(o), o);
const glowMat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o >= 1 });
const metal = new THREE.MeshStandardMaterial({ color: 0x1a1a24, metalness: .9, roughness: .3 });
function rod(parent, a, b, r, mat) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 6), mat);
  m.position.copy(a).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return add(parent, m);
}
// square truss between two points
function truss(parent, a, b, w = .5, mat = metal) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(), dir = d.clone().normalize();
  const side = Math.abs(dir.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const u = new THREE.Vector3().crossVectors(dir, side).normalize().multiplyScalar(w / 2);
  const v = new THREE.Vector3().crossVectors(dir, u).normalize().multiplyScalar(w / 2);
  const corners = [u.clone().add(v), u.clone().sub(v), u.clone().negate().sub(v), u.clone().negate().add(v)];
  for (const c of corners) rod(parent, a.clone().add(c), b.clone().add(c), .045, mat);
  const n = Math.max(2, Math.round(L / w));
  for (let i = 0; i < n; i++) {
    const p0 = a.clone().addScaledVector(d, i / n), p1 = a.clone().addScaledVector(d, (i + 1) / n);
    for (let k = 0; k < 4; k++) rod(parent, p0.clone().add(corners[k]), p1.clone().add(corners[(k + 1) % 4]), .02, mat);
  }
}

// filled by 07-world (neighbour islands) and 09-skirmish / 08-asteroids (space events); empty in the worlds that skip them
const SAT_GROUPS = [];
const SPACE = { boom: null, events: [] };
