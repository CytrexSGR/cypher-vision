// Cypher Vision · 17h-reihe (classic script, after 17b-publikum): the guests that come close to the camera, made like the hero of 17f.
// Eight models (media/m3d_gast_1..8.glb, built by tag/gaeste2/prep.py): each a near and a mid mesh, each with its own texture, already in the rest
// skeleton of 17b, two bones per vertex. All eight meshes of one level lie in one data texture and the eight pictures of that level in one atlas, so one
// draw call per level serves them all: an instance fetches the vertices of its own guest. They dance from 17b's baked matrix texture and are
// lit like the hero (MeshStandardMaterial). The places are shared out among the files that loaded; with none, the built figures stay. window.REIHE: {fuer(...), stand}.
if (window.FIGUR && window.GLTFLoader) {
  const ANZAHL = 8, BREIT = 1024, licht = { uRim: { value: new THREE.Color(0xffa860) }, uEmi: { value: .25 } }, c1 = new THREE.Color();
  const netz = [null, null], offen = new Float32Array(ANZAHL), da = new Array(ANZAHL).fill(false);
  const atlas = [null, null];
  let bereit = false;
  const STAND = { geladen: 0, dreiecke: [0, 0], fertig: false };
  // colour variants: the hue of each guest's one clothing colour (0..1); variant 1 and 2 turn it
  const TON = [.11, .99, .49, .61, .31, .77, .91, .6], DREH = [0, .36, .68];

  const loader = new GLTFLoader();
  Promise.allSettled(Array.from({ length: ANZAHL }, (_, k) => loader.loadAsync(`media/m3d_gast_${k + 1}.glb`))).then(res => {
    const G = res.map(r => { if (r.status !== 'fulfilled') return null; const m = {}; r.value.scene.traverse(o => { if (o.isMesh) m[o.name] = o; });
      return m.nah && m.mitte ? { m: [m.nah, m.mitte], extra: r.value.scene.userData } : null; });
    if (!G.some(Boolean)) { STAND.fertig = true; return; }
    G.forEach((q, k) => { if (!q) return; offen[k] = q.extra.offen || 0; da[k] = true; STAND.geladen++; });
    for (const lod of [0, 1]) {
      // each level has its own uv charts, so its own atlas: 1k pictures for near, 512 for mid
      const T = lod ? 512 : 1024, cv = document.createElement('canvas'); cv.width = 4 * T; cv.height = 2 * T; const g = cv.getContext('2d');
      G.forEach((q, k) => { if (q) g.drawImage(q.m[lod].material.map.image, (k % 4) * T, (k >> 2) * T, T, T); });
      const a = atlas[lod] = new THREE.CanvasTexture(cv); a.flipY = false; a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = 8;
      // unindexed: every guest takes the same number of corners, the shorter ones end in empty triangles
      const ecken = Math.max(...G.map(q => q ? q.m[lod].geometry.index.count : 0)), rows = Math.ceil(ecken * ANZAHL / BREIT), data = new Float32Array(BREIT * 3 * rows * 4);
      G.forEach((q, k) => { if (!q) return; const geo = q.m[lod].geometry, a = geo.attributes, P = a.position, N = a.normal, U = a.uv, S = a._skin, I = geo.index.array;
        for (let i = 0; i < I.length; i++) { const v = I[i], o = (k * ecken + i) * 12, b0 = S.getX(v), b1 = S.getY(v), s = S.getZ(v);
          const arm = b => b >= 5 && b <= 7 ? 1 : b >= 8 && b <= 10 ? -1 : 0;
          data.set([P.getX(v), P.getY(v), P.getZ(v), (U.getX(v) + k % 4) / 4, N.getX(v), N.getY(v), N.getZ(v), (U.getY(v) + (k >> 2)) / 2, b0, b1, s, arm(b0) * (1 - s) + arm(b1) * s], o); }
      });
      const t = new THREE.DataTexture(data, BREIT * 3, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true;
      netz[lod] = { t, ecken }; STAND.dreiecke[lod] = ecken / 3;
    }
    bereit = STAND.fertig = true;
  });

  // ---------------------------------------------------------------- shader: 17b's loops, plus arms that stand off a broad body and a head that finds the booth
  const kopf = skin => skin.replace('attribute vec3 aSkin, aNow, aTM, aM1, aM2;', 'attribute vec3 aNow; vec3 aSkin, aTM, aM1, aM2;') + `
    uniform highp sampler2D uNetz; uniform int uEcken; uniform float uOffen[${ANZAHL}]; uniform vec3 uDJ;
    attribute float aVis, aWho; attribute vec2 aTon; varying float vShow, vKopf; varying vec2 vGuv, vTon;
    void loops(inout vec4 r0, inout vec4 r1, inout vec4 r2){
      clip(aDance.x, 1. - aNow.x, aDance.z, sign(aDance.w), r0, r1, r2); clip(aDance.y, aNow.x, aNow.y, aNow.z, r0, r1, r2);
      float st = abs(aDance.w);
      r0 = mix(vec4(1., 0., 0., 0.), r0, st); r1 = mix(vec4(0., 1., 0., 0.), r1, st); r2 = mix(vec4(0., 0., 1., 0.), r2, st);
    }`;
  const POSE = `
    int vid = int(aWho + .5) * uEcken + gl_VertexID; ivec2 at = ivec2((vid % ${BREIT}) * 3, vid / ${BREIT});
    vec4 t0 = texelFetch(uNetz, at, 0), t1 = texelFetch(uNetz, at + ivec2(1, 0), 0), t2 = texelFetch(uNetz, at + ivec2(2, 0), 0);
    vec3 gp = t0.xyz, gn = t1.xyz; vShow = aVis; vGuv = vec2(t0.w, t1.w);
    {
      aSkin = t2.xyz; vTon = aTon; vKopf = (t2.x == 4. || t2.x == 3. || t2.x == 7. || t2.x == 10. ? 1. - t2.z : 0.) + (t2.y == 4. || t2.y == 3. || t2.y == 7. || t2.y == 10. ? t2.z : 0.);   // head, neck and hands keep their skin
      vec4 r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.); loops(r0, r1, r2);
      vec4 q = vec4(gp, 1.); gp = vec3(dot(r0, q), dot(r1, q), dot(r2, q)); gn = vec3(dot(r0.xyz, gn), dot(r1.xyz, gn), dot(r2.xyz, gn));
      // the whole arm turns a little further out about the posed shoulder
      float arm = t2.w, ang = uOffen[int(aWho + .5)] * arm;
      if (abs(ang) > .001) {
        float side = sign(arm), b = side > 0. ? 5. : 8.; aSkin = vec3(b, b, 0.);
        vec4 u0 = vec4(0.), u1 = vec4(0.), u2 = vec4(0.); loops(u0, u1, u2);
        vec4 j = vec4(.2 * side, 1.41, 0., 1.); vec3 sh = vec3(dot(u0, j), dot(u1, j), dot(u2, j)), d = gp - sh;
        vec3 l = u0.xyz * d.x + u1.xyz * d.y + u2.xyz * d.z, ln = u0.xyz * gn.x + u1.xyz * gn.y + u2.xyz * gn.z;
        mat2 m = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)); l.xy = m * l.xy; ln.xy = m * ln.xy;
        gp = sh + vec3(dot(u0.xyz, l), dot(u1.xyz, l), dot(u2.xyz, l)); gn = vec3(dot(u0.xyz, ln), dot(u1.xyz, ln), dot(u2.xyz, ln));
      }
      // now and then the head turns to the booth, each in their own time
      float hw = (t2.x == 4. ? 1. - t2.z : t2.x == 3. ? .4 * (1. - t2.z) : 0.) + (t2.y == 4. ? t2.z : t2.y == 3. ? .4 * t2.z : 0.);
      if (hw > .01) {
        vec3 root = instanceMatrix[3].xyz; float d = atan(uDJ.x - root.x, uDJ.z - root.z) - atan(instanceMatrix[2].x, instanceMatrix[2].z); d = atan(sin(d), cos(d));
        float turn = abs(d) > 2.2 ? 0. : clamp(d, -.8, .8) * smoothstep(-.35, .45, sin(uBeat * ${Math.PI / 16} + aLook.x * 6.2832)) * hw;
        if (abs(turn) > .001) {
          aSkin = vec3(3., 3., 0.); vec4 u0 = vec4(0.), u1 = vec4(0.), u2 = vec4(0.); loops(u0, u1, u2);
          vec4 j = vec4(0., 1.46, 0., 1.); vec3 neck = vec3(dot(u0, j), dot(u1, j), dot(u2, j)); mat2 m = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
          gp.xz = neck.xz + m * (gp.xz - neck.xz); gn.xz = m * gn.xz;
        }
      }
      gp.x *= mix(1., aLook.w, .5);
      gp.y = gp.y < .95 ? gp.y * 1.06 : gp.y + .057;   // the same long legs as the built figures
      if (aVis < .001) gp = vec3(0.);
    }`;

  function material(U, skin, lod) {
    const m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, side: THREE.DoubleSide });
    const own = { uAnim: U.uAnim, uClip: U.uClip, uBeat: U.uBeat, uRate: U.uRate, uSommer: U.uSommer, uNetz: { value: netz[lod].t }, uEcken: { value: netz[lod].ecken }, uOffen: { value: offen }, uDJ: { value: new THREE.Vector3(0, 0, 1) }, uAtlas: { value: atlas[lod] } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, licht, own);
      sh.vertexShader = kopf(skin) + '\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', POSE + '\n vec3 objectNormal = gn;').replace('#include <begin_vertex>', 'vec3 transformed = gp;');
      sh.fragmentShader = `uniform sampler2D uAtlas; uniform vec3 uRim; uniform float uEmi; varying float vShow, vKopf; varying vec2 vGuv, vTon;
        // turns the hue of the strongly coloured cloth near vTon.x by vTon.y; skin, hair and head stay
        vec3 umfaerben(vec3 c){
          if (vTon.y == 0. || vKopf > .5) return c;
          vec3 s = pow(c, vec3(1. / 2.2)); float hi = max(s.r, max(s.g, s.b)), lo = min(s.r, min(s.g, s.b)), d = hi - lo;
          if (d < .02 || hi < .08) return c;
          float h = fract((hi == s.r ? (s.g - s.b) / d : hi == s.g ? 2. + (s.b - s.r) / d : 4. + (s.r - s.g) / d) / 6.);
          float w = smoothstep(.075, .045, abs(fract(h - vTon.x + .5) - .5)) * smoothstep(.45, .62, d / hi);
          vec3 k = clamp(abs(fract(h + vTon.y + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.);
          return mix(c, pow(hi * mix(vec3(1.), k, d / hi * .85), vec3(2.2)), w);
        }\n` + sh.fragmentShader
        .replace('#include <map_fragment>', `if (vShow < .999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= vShow) discard;
          vec3 tex = umfaerben(texture2D(uAtlas, vGuv).rgb); diffuseColor.rgb *= tex;`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = tex * uEmi;')
        .replace('#include <opaque_fragment>', 'outgoingLight += uRim * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 4.) * .35;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'reihe';
    return m;
  }

  // ---------------------------------------------------------------- one crowd's share
  // who looks like whom: model and colour variant are shared out so that nobody stands near a double of the same colour (within 8 units), then
  // near as few of the same model as possible, then all of them evenly
  function verteilen(people, F) {
    const zahl = new Array(ANZAHL * 3).fill(0), M = da.flatMap((v, k) => v ? [k] : []), fertige = [];   // only the models that are there
    for (const q of people) {
      if (q.p.hinten || q.p.pose) continue;
      let best = null, least = 1e9;
      for (const k of M) for (let f = 0; f < 3; f++) {
        let c = zahl[k * 3 + f] * 3 + (zahl[k * 3] + zahl[k * 3 + 1] + zahl[k * 3 + 2]);
        for (const o of fertige) { if (o.gast !== k || Math.abs(o.y - q.y) >= 1) continue; const d = Math.hypot(o.p.x - q.p.x, o.p.z - q.p.z); if (d < 8) c += (o.farbe === f ? 1000 : 20) * (8 - d); }
        if (c < least) { least = c; best = [k, f]; }
      }
      if (!best) continue;
      [q.gast, q.farbe] = best; zahl[q.gast * 3 + q.farbe]++; fertige.push(q);
    }
  }
  function fuer(group, U, skin, people, anzahl) {
    let verteilt = false;
    let meshes = null, sichtbar = true; const n = [0, 0];
    const bauen = () => meshes = [0, 1].map(lod => {
      const g = new THREE.BufferGeometry(), count = Math.max(1, anzahl[lod]);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(netz[lod].ecken * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(netz[lod].ecken * 3), 3));
      for (const [name, size] of [['aDance', 4], ['aNow', 3], ['aLook', 4], ['aFeat', 1], ['aVis', 1], ['aWho', 1], ['aTon', 2]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); }
      const m = new THREE.InstancedMesh(g, material(U, skin, lod), count); m.name = 'reihe-' + lod; m.count = 0; m.frustumCulled = false; m.userData.frei = true; m.raycast = () => {};
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.visible = sichtbar; group.add(m); return m;
    });
    return {
      // a place in the guest mesh of level lod for this person, or null: then the built figure shows
      platz(lod, q) {
        if (bereit && !verteilt) { verteilen(people, window.FIGUR.F); verteilt = true; }
        if (q.p.pose) return null;   // seated and leaning places stay with the built figure
        if (!bereit || q.gast === undefined || n[lod] >= anzahl[lod]) return null;
        if (!meshes) bauen();
        const m = meshes[lod], i = n[lod]++; m.geometry.attributes.aWho.setX(i, q.gast); m.geometry.attributes.aTon.setXY(i, TON[q.gast], DREH[q.farbe || 0]); return { m, i };
      },
      ende() {
        if (meshes) meshes.forEach((m, lod) => { m.count = n[lod]; m.instanceMatrix.needsUpdate = true; for (const k of ['aDance', 'aNow', 'aLook', 'aFeat', 'aVis', 'aWho', 'aTon']) m.geometry.attributes[k].needsUpdate = true; });
        STAND.gezeigt = n.slice(); n[0] = n[1] = 0;
        // the hero's light (17f): at night a little of the own colour and a warm rim
        const H = window.HIMMEL, d = THREE.MathUtils.smoothstep(H?.alt ?? -10, -5, 16);
        licht.uEmi.value = .34 - .22 * d; licht.uRim.value.set(0xff9444).lerp(c1.set(0xffe2bc), d).multiplyScalar(.6 - .35 * d);
      },
      fertig: () => STAND.fertig,
      zeigen(v) { sichtbar = v; if (meshes) for (const m of meshes) m.visible = v; },
    };
  }
  window.REIHE = { fuer, stand: STAND };
}
