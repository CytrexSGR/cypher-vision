// Cypher Vision · 14c-unterwasser-material (classic script, loaded after 14b by boot.js when the page runs with ?welt=unterwasser)
// ---------------------------------------------------------------- Main stage in the look of the copper diving suit: sunken deep-sea station
// The island's stage (06 booth and plinth, 07 trusses and speaker monoliths, 04 video-wall frame, 05 island deck) was still smooth
// black. Four Midjourney tiles (media/unterwasser-tex/, 1024², seamless, normal map from luminance, OpenGL convention) dress it:
//   mj_panel   → DJ desk: body and the plinths of decks and mixer         (dark submarine control panel, brass rivets), 2.2 m per tile
//   mj_deck    → wall frame 5 m, island walking deck (outside the 14b programmed floor) 6 m (dark wet ship planks, brass fittings)
// Scale: the tile should show its details at the size of the object. The desk is 6.6 × 3.6 m, a panel field ~ 2 m; the truss tube is
// 9 cm thick and every rod samples the same corner of the tile (object space), so .18 m per tile lets one rod show a whole plate pattern; the wall frame is 115 m, a plank run of 5 m reads
// from the wide shot, the 60 m deck gets 6 m.
// Only the diffuse colour and the normal change; roughness, metalness (lowered: without an environment map a metal surface is black),
// emissive parts, LED edges, the booth LED front, the screens and the 14b floor shader stay untouched.
// Fallback: if a tile pair is missing, that group keeps the old material (nothing is replaced). Only this world loads this file.
// window.__material.src[set] names what arrived ('ok' | 'fehlt'), .done the swapped meshes per set.
{
  const TEXL = new THREE.TextureLoader();
  const DIR = 'media/unterwasser-tex/';
  const MAT = { src: {}, done: {}, grade: {}, swaps: [] };   // swaps: [mesh, old, new], for set()
  const grade = (r, g, b, s) => ({ value: new THREE.Vector4(r, g, b, s) });

  // triplanar in object space (same method as 14b): scale = repeats per metre, nk = normal strength
  const tri = (mat, tD, tN, scale, nk, gr, key) => {
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { tMD: { value: tD }, tMN: { value: tN }, uMS: { value: scale }, uMK: { value: nk }, uMG: gr });
      sh.vertexShader = 'varying vec3 vMPo, vMNo, vMx, vMy, vMz;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vMPo = position; vMNo = normal; vMx = normalMatrix * vec3(1., 0., 0.); vMy = normalMatrix * vec3(0., 1., 0.); vMz = normalMatrix * vec3(0., 0., 1.);`);
      sh.fragmentShader = 'uniform sampler2D tMD, tMN; uniform float uMS, uMK; uniform vec4 uMG; varying vec3 vMPo, vMNo, vMx, vMy, vMz;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `
          vec3 mN = normalize(vMNo); vec3 mB = pow(abs(mN), vec3(4.)); mB /= dot(mB, vec3(1.));
          vec2 mX = vMPo.zy * uMS, mY = vMPo.xz * uMS, mZ = vMPo.xy * uMS;
          vec3 mC = texture2D(tMD, mX).rgb * mB.x + texture2D(tMD, mY).rgb * mB.y + texture2D(tMD, mZ).rgb * mB.z;
          diffuseColor.rgb *= mix(vec3(dot(mC, vec3(.3, .59, .11))), mC, uMG.w) * uMG.rgb;`)
        .replace('#include <normal_fragment_maps>', `{
          vec3 tX = texture2D(tMN, mX).xyz * 2. - 1., tY = texture2D(tMN, mY).xyz * 2. - 1., tZ = texture2D(tMN, mZ).xyz * 2. - 1.;
          tX.xy *= uMK; tY.xy *= uMK; tZ.xy *= uMK;
          tX = vec3(tX.xy + mN.zy, abs(tX.z) * mN.x); tY = vec3(tY.xy + mN.xz, abs(tY.z) * mN.y); tZ = vec3(tZ.xy + mN.xy, abs(tZ.z) * mN.z);
          vec3 oN = normalize(tX.zyx * mB.x + tY.xzy * mB.y + tZ.xyz * mB.z);
          normal = normalize(vMx * oN.x + vMy * oN.y + vMz * oN.z) * faceDirection; }`);
    };
    mat.customProgramCacheKey = () => 'uw-stage-' + key;
    return mat;
  };

  // ---- find the objects (by what the parts built, not by index)
  const isMesh = (o, geo) => o.isMesh && (!geo || o.geometry.type === geo);
  const colorOf = o => (o.material && o.material.color && o.material.isMeshStandardMaterial) ? o.material.color.getHex() : -1;
  const all = []; stage.traverse(o => { if (o.isMesh) all.push(o); });
  const plinth = all.find(o => isMesh(o, 'CylinderGeometry') && colorOf(o) === 0x0f0c18);                       // 06: the hexagon base
  const body = booth.children.find(o => isMesh(o, 'ExtrudeGeometry'));                                          // 06: desk body
  const deskBases = all.filter(o => colorOf(o) === 0x15171d);                                                   // 06: deck and mixer plinths
  const trussRods = all.filter(o => o.material === metal);                                                      // stage parts in the shared metal
  const wallG = PART_ADDED['04-screen'] && PART_ADDED['04-screen'].scene[0];
  const wallFrame = wallG && wallG.children.find(o => isMesh(o, 'BoxGeometry'));                                // 04: wall frame
  const deck = island.children.find(o => isMesh(o, 'CylinderGeometry') && colorOf(o) === 0x15111f);             // 05: walking deck

  // set: files, then per group [meshes, base material, scale, normal strength]
  const SETS = {
    // 'panel' (the booth) went to 14d on 2026-10-18: the textures were not good, the booth was rebuilt there
    // 'gitter' (07's speaker monoliths) went with 07-world: this world no longer builds it (2026-10-18)
    // 'kupfer' (plinth sides, 07's truss rods) is gone: the plinth is a holo wall since 2026-10-18 (below), 07 is not built here
    deck: { files: ['mj_deck_diff.jpg', 'mj_deck_nor_gl.png'], gr: grade(.95, .95, .9, .9),
      groups: [['wall', [wallFrame], { color: 0xd8d0c4, metalness: .2, roughness: .65 }, 1 / 5, 1.],
               ['floor', [deck], { color: 0xd8d0c4, metalness: .1, roughness: .75 }, 1 / 6, 1.2]] },
  };
  // the plinth's six sides: the holo wall of 14b instead of the copper (the old metal looked shabby)
  if (plinth && window.__buehne?.holoSide) plinth.material = [window.__buehne.holoSide, window.__buehne.capDark, window.__buehne.capDark];
  MAT.found = { plinth: !!plinth, body: !!body, deskBases: deskBases.length, truss: trussRods.length, wallFrame: !!wallFrame, deck: !!deck };

  for (const [name, S] of Object.entries(SETS)) {
    MAT.grade[name] = S.gr;
    Promise.all(S.files.map(f => TEXL.loadAsync(DIR + f))).then(([d, n]) => {
      d.colorSpace = THREE.SRGBColorSpace;
      for (const t of [d, n]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
      MAT.done[name] = {};
      for (const [gname, meshes, base, scale, nk] of S.groups) {
        const m = tri(new THREE.MeshStandardMaterial(base), d, n, scale, nk, S.gr, name);
        const list = meshes.filter(Boolean); list.forEach(o => { MAT.swaps.push([o, o.material, m]); o.material = m; });
        MAT.done[name][gname] = list.length;
      }
      MAT.src[name] = 'ok';
    }).catch(() => { MAT.src[name] = 'fehlt'; });                 // a missing file: the old material stays
  }
  MAT.set = on => { for (const [o, old, nw] of MAT.swaps) o.material = on ? nw : old; };   // for the console and for measuring: old look back and forth
  window.__material = MAT;
}

// ---------------------------------------------------------------- No stage lasers under water
// Seen with the free camera: blue and red laser lines came out of the floor and did not look good.
// The eight beams of 06 are taken out of the stage, not just hidden: 11-loop and 12-regie keep driving them, detached they stay unseen.
for (const l of lasers) l.parent?.remove(l);

// ---------------------------------------------------------------- A real LED band instead of the glowing wire edges
// A light strip along the booth plinth has to be built as a real one. The 1-px line edges of the stage plinth and the booth (06) go
// dark; the plinth gets, on each of its six slanted
// sides just under the lip, a dark brass channel with a frosted strip set into it. The strip is lit (emissive, bloom does the halo),
// breathes a little with the bass, and stays a strip: it has depth, ends and a housing, so it reads as a built-in part.
{
  stage.userData.edges.visible = false; booth.userData.edges.visible = false;
  const R0 = 10, R1 = 10.6, H = .8, y = .69;                                  // plinth of 06: CylinderGeometry(10, 10.6, .8, 6) at y .4
  const r = R0 + (H - y) / H * (R1 - R0), tilt = Math.atan2(R1 - R0, H);     // radius of the side at the strip's height, slope of the side
  const L = r * .94;                                                          // hexagon side = radius; ends stay clear of the corners
  const chanMat = new THREE.MeshStandardMaterial({ color: 0x2a1c10, metalness: .6, roughness: .45 });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x0b1c22, emissive: 0xffb36b, emissiveIntensity: .8, roughness: .3 });
  const chanGeo = new THREE.BoxGeometry(L, .2, .05), ledGeo = new THREE.BoxGeometry(L - .12, .09, .03);
  for (let i = 0; i < 6; i++) {
    const a = (i + .5) * Math.PI / 3, ap = r * Math.cos(Math.PI / 6);
    const g = new THREE.Group(); g.rotation.set(-tilt, a, 0, 'YXZ');
    g.position.set(Math.sin(a) * (ap + .015), y, Math.cos(a) * (ap + .015));
    g.add(new THREE.Mesh(chanGeo, chanMat));
    const led = new THREE.Mesh(ledGeo, ledMat); led.position.z = .022; g.add(led);
    stage.add(g);
  }
  // the island's outer edge (05: deck CylinderGeometry(30, 29.6, .8) from y -.8 to 0) had a glowing wire torus too: the same
  // channel and strip run round its side, a little under the deck surface
  island.userData.rim.visible = false;
  const rr = 29.6 + (.8 - .25) / .8 * .4;                                     // deck radius at y -.25
  const ring = (rad, h, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 240, 1, true), mat); m.position.y = -.25; island.add(m); };
  ring(rr + .03, .26, chanMat); ring(rr + .055, .1, ledMat);
  // one material for all, set from the last plinth strip's render each frame
  stage.children.at(-1).children[1].onBeforeRender = () => { ledMat.emissiveIntensity = .45 + A.bass * .7 + A.beat * .15; };
}
