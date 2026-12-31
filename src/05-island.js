// Cypher Vision · 05-island (classic script, shares one global scope with the other parts; loaded in order by boot.js)
// ---------------------------------------------------------------- Floating island
const island = new THREE.Group();
scene.add(island);
{
  // rocky underside: inverted cone with displaced vertices
  const geo = new THREE.ConeGeometry(29, 40, 72, 16, true);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x), h = (y + 20) / 40;
    const r = 1 + 0.18 * Math.sin(a * 5 + h * 9) + 0.1 * Math.sin(a * 13 - h * 21) + (Math.random() - .5) * 0.12 * h;
    p.setXYZ(i, x * r, y, z * r);
  }
  geo.computeVertexNormals();
  const rock = new THREE.MeshStandardMaterial({ color: 0x2c3442, emissive: 0x050a14, roughness: .9, flatShading: true });
  const under = new THREE.Mesh(geo, rock);
  under.rotation.x = Math.PI; under.position.y = -20.2;
  island.add(under);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(30, 29.6, 0.8, 72), new THREE.MeshStandardMaterial({ color: 0x15111f, roughness: .7, metalness: .3 }));
  top.position.y = -0.4; island.add(top);
  // glowing rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(29.9, 0.14, 8, 200), new THREE.MeshBasicMaterial({ color: 0x55ddff }));
  rim.rotation.x = Math.PI / 2; island.add(rim);
  island.userData.rim = rim;
  // glowing veins on the underside
  const veinMat = new THREE.MeshBasicMaterial({ color: 0xffaa22 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + Math.random() * .3;
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const h = k / 12, rr = 29 * (1 - h) * (1.06 + .08 * Math.sin(k + i));
      pts.push(new THREE.Vector3(Math.cos(a + h * .4) * rr, -h * 38, Math.sin(a + h * .4) * rr));
    }
    island.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .07, 5), veinMat));
  }
  island.userData.veinMat = veinMat;
  // energy beam below
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.4, 3.5, 80, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x2266ff, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = -80; island.add(beam);
  island.userData.beam = beam;
}
