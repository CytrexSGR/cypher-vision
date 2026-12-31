// Cypher Vision · 13a-uw-wrack (classic script, part of the under-water world: loaded after 13-welt-unterwasser, see WELT_EXTRA in boot.js)
// The wreck: an old steel steamer on the sand right of the stage. Shares the world's handles through window.__unterwasser._L (see 13-welt-unterwasser).
{
  const L = window.__unterwasser._L;
  const {
    GLSL_GRADE, GRADE, graded, KELP, rayMat, rnd, SAND_MAT, sandY, SEABED, tex, TX, UW, V, WRECK, WU
  } = L;

  // ---- the wreck: an old steel steamer, 150 m, on the sand right of the stage, listing toward the stage, hull torn open
  // Built here: a lofted hull (superellipse sections: boxy midships, round at the ends, raked stem, cruiser stern) in riveted
  // plates with portholes, a deck with four cargo hatches and coamings, the aft house with the bridge, a toppled funnel,
  // a broken foremast, a leaning mainmast with rigging, railings with gaps, propeller and rudder, an anchor chain to the sand.
  // A hole in the side shows the frames (Spanten) and the hold; light falls through the hatches into it. Rust, streaks,
  // growth on everything that faces up, sand heaped against the hull and poured into the hole, sea grass and anemones on deck.
  //   rusty_metal_04_{diff,nor_gl,rough}_1k.jpg — Poly Haven "Rusty Metal 04" (Amal Kumar), CC0, https://polyhaven.com/a/rusty_metal_04
  //   (media/unterwasser-tex/, not in git; missing files fall back to flat grey / flat normal like the others)
  {
    const H = WRECK;
    // Wrack-Rumpf: mj_rumpf (Midjourney --tile, 2026-10-18), Poly Haven rusty_metal_04 as fallback; the roughness stays
    // rusty_metal's (mj has none). 6.5 m per tile: the frame lines with their rivet rows ~1.6 m apart, rivets ~.43 m along them,
    // the same pitch as the drawn plate rivets; the rust streaks in the photo run down the hull
    TX.rustD = tex(['mj_rumpf_diff.jpg', 'rusty_metal_04_diff_1k.jpg'], true, graded('rust', [.62, .68, .85, 1.3]));
    TX.rustN = tex(['mj_rumpf_nor_gl.png', 'rusty_metal_04_nor_gl_1k.jpg']); TX.rustR = tex('rusty_metal_04_rough_1k.jpg');
    const g = new THREE.Group(); H.g = g;
    g.matrixAutoUpdate = false; g.matrix.copy(H.M); g.updateMatrixWorld(true);

    // --- the hull's lines
    const topY = x => H.D + .00025 * x * x + Math.max(0, x - 50) * .06;                       // sheer: the deck rises to bow and stern
    const keelY = x => x < -52 ? (-52 - x) * .32 : x > 66 ? (x - 66) * .9 : 0;                 // cut away over the propeller, round forefoot
    const halfW = x => x > 26 ? H.B * Math.pow(Math.max(0, 1 - Math.min(1, (x - 26) / 50) ** 1.7), .75)
      : x < -50 ? H.B * Math.pow(Math.max(0, 1 - Math.min(1, (-50 - x) / 26) ** 2), .5) : H.B;
    const expo = x => x > 30 ? 6 - Math.min(1, (x - 30) / 40) * 4.2 : x < -50 ? 6 - Math.min(1, (-50 - x) / 25) * 3.5 : 6;
    // the half section at x, sampled evenly along the girth from the deck edge (arc 0) down to the keel
    const secCache = new Map();
    const section = x => {
      const key = Math.round(x * 1000); let tab = secCache.get(key); if (tab) return tab;
      const n = expo(x), N = 240, ys = [], zs = [], arc = [0];
      for (let i = 0; i <= N; i++) {
        const f = i / N * Math.PI / 2, t = Math.pow(Math.sin(f), 2 / n), y = topY(x) - (topY(x) - keelY(x)) * t;
        const xr = x > 26 ? x + (topY(x) - y) * .8 : x;                                       // the raked stem
        ys.push(y); zs.push(halfW(xr) * Math.pow(Math.cos(f), 2 / n));
        if (i) arc.push(arc[i - 1] + Math.hypot(ys[i] - ys[i - 1], zs[i] - zs[i - 1]));
      }
      tab = { ys, zs, arc, total: arc[N] }; if (secCache.size > 4000) secCache.clear(); secCache.set(key, tab); return tab;
    };
    // a point on the skin: x along, s round the girth (-1 port deck edge, 0 keel, +1 starboard deck edge), even in arc length
    const hullPt = (x, s) => {
      const tab = section(x), want = (1 - Math.abs(s)) * tab.total, a = tab.arc;
      let lo = 0, hi = a.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] < want) lo = m; else hi = m; }
      const k = (want - a[lo]) / ((a[hi] - a[lo]) || 1);
      return [x, tab.ys[lo] + (tab.ys[hi] - tab.ys[lo]) * k, (s < 0 ? -1 : 1) * (tab.zs[lo] + (tab.zs[hi] - tab.zs[lo]) * k)];
    };
    const sAtY = (x, y) => 1 - (topY(x) - y) / section(x).total;                              // on the straight side wall
    H.halfW = halfW; H.topY = topY;
    const NX = 150, NS = 48, X0 = -76, X1 = 76;
    {
      const pos = [], uv = [], idx = [];
      for (let i = 0; i <= NX; i++) {
        const x = X0 + (X1 - X0) * i / NX, row = [];
        for (let j = 0; j <= NS; j++) row.push(hullPt(x, -1 + 2 * j / NS));
        const arc = [0]; for (let j = 1; j <= NS; j++) arc.push(arc[j - 1] + Math.hypot(row[j][1] - row[j - 1][1], row[j][2] - row[j - 1][2]));
        for (let j = 0; j <= NS; j++) { pos.push(...row[j]); uv.push(x, Math.min(arc[j], arc[NS] - arc[j])); }   // metres: along, down from the deck edge
      }
      for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals(); H.hullGeo = geo;
    }

    // --- the shared steel surface: rust photo texture (world triplanar), plate seams and rivets, streaks, growth on top;
    // seams/portholes in metre UVs; the hole cut out of the starboard side; inner faces dark, lit by the shafts from the hatches
    H.u = { uPort: { value: 1 }, uHatch: { value: [] } };
    const HOLE = `bool inHole(vec3 lp){
        if (lp.z < 0.) return false;
        vec2 d = vec2((lp.x - 8.) / 9.5, (lp.y - 9.5) / 6.); float a = atan(d.y, d.x);
        float jag = .78 + .14 * sin(a * 7. + 1.) + .09 * sin(a * 13. + 2.3) + .06 * sin(a * 23.);
        return length(d) < jag; }
      float holeEdge(vec3 lp){ if (lp.z < 0.) return 9.; vec2 d = vec2((lp.x - 8.) / 9.5, (lp.y - 9.5) / 6.) / (.78 + .14 * sin(atan(lp.y - 9.5, (lp.x - 8.) * .63) * 7. + 1.)); return length(d); }`;
    const steel = (name, o = {}) => {
      const mat = new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, roughness: 1, metalness: o.metal ?? .22, side: THREE.DoubleSide });
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, H.u, { uGrade: GRADE.rust, uGradeRock: GRADE.rock, tRD: { value: TX.rustD }, tRN: { value: TX.rustN }, tRR: { value: TX.rustR }, tMD: { value: TX.rockD }, tMN: { value: TX.rockN },
          uTime: U.uTime, uRays: WU.uRays, uDawn: WU.uDawn, uSun: WU.uSun });
        sh.vertexShader = 'varying vec3 vWW, vWN, vLP; varying vec2 vUM;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
          #ifdef USE_INSTANCING
            vWW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
          #else
            vWW = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);
          #endif
          vLP = position; vUM = ${o.uv ? 'uv' : 'vec2(0.)'};`);
        sh.fragmentShader = `uniform sampler2D tRD, tRN, tRR, tMD, tMN; uniform vec4 uGrade, uGradeRock; uniform float uTime, uPort, uRays, uDawn; uniform vec3 uSun; uniform vec3 uHatch[4];
          varying vec3 vWW, vWN, vLP; varying vec2 vUM;
          ${GLSL_NOISE}
          ${GLSL_GRADE}
          ${window.__unterwasser.GLSL_LIFE.slice(GLSL_GRADE.length)}
          ${HOLE}
          float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          // plate seams, butts and rivet rows (height field in metres), faded out where they would alias
          float plates(vec2 m){
            float strake = floor(m.y / 2.3), sv = fract(m.y / 2.3);
            float bx = m.x / 6.8 + strake * .5, bu = fract(bx);
            float fw = max(fwidth(m.x), fwidth(m.y)), vis = 1. - smoothstep(.08, .25, fw);
            float h = smoothstep(.0, .03, sv) * .6 + smoothstep(.97, 1., sv) * .4;           // lapped strakes: a small step at each seam
            float seam = 1. - smoothstep(.0, .025, min(sv, 1. - sv)) ;
            float butt = 1. - smoothstep(.0, .012, min(bu, 1. - bu));
            vec2 rv = vec2(fract(m.x / .42) - .5, (min(sv, 1. - sv) * 2.3 - .14) / .42);
            float riv = smoothstep(.2, .1, length(rv)) * step(min(sv, 1. - sv) * 2.3, .3);
            vec2 rb = vec2((min(bu, 1. - bu) * 6.8 - .14) / .42, fract(m.y / .42) - .5);
            riv = max(riv, smoothstep(.2, .1, length(rb)) * step(min(bu, 1. - bu) * 6.8, .3));
            return (h * .25 + riv * .5 - seam * .3 - butt * .3) * vis;
          }
          float topY(float x){ return ${H.D.toFixed(1)} + .00025 * x * x + max(0., x - 50.) * .06; }
          ` + sh.fragmentShader
          .replace('#include <map_fragment>', `
            ${o.hole ? 'if (inHole(vLP)) discard;' : ''}
            ${o.hatches ? `{ vec2 hp = vLP.xz; for (int i = 0; i < 4; i++) { float cx = ${H.hatchX.map(v => v.toFixed(1)).join(',').replace(/^/, 'float[4](') + ')'}[i];
                if (abs(hp.x - cx) < 5.5 && abs(hp.y) < 6. && !(i == 2 && hp.x > cx + 1.5 && hp.y > 1.)) discard; } }` : ''}
            vec3 wn = dot(vWN, vWN) > 1e-8 ? normalize(vWN) : vec3(0., 1., 0.); vec3 tb = pow(abs(wn), vec3(4.)); tb /= dot(tb, vec3(1.));
            vec2 ux = vWW.zy * .155, uy = vWW.xz * .155, uz = vWW.xy * .155;                       // 6.5 m per tile
            vec2 mux = vWW.zy * .39, muy = vWW.xz * .39, muz = vWW.xy * .39;                        // the growth keeps its own, finer scale
            ${o.uv ? 'tb = vec3(0., 0., 1.); uz = vUM * .155; ux = uz; uy = uz; muz = vUM * .39; mux = muz; muy = muz;   // metre UVs along the plates: no stretched projection on the slanted hull' : ''}
            vec3 rust = texture2D(tRD, ux).rgb * tb.x + texture2D(tRD, uy).rgb * tb.y + texture2D(tRD, uz).rgb * tb.z;
            // a second layer, shifted half a frame and 2.3× larger, blended in by a slow noise: no repeat along 172 m
            // (not turned: the streaks keep running down)
            vec3 rust2 = texture2D(tRD, uy * .43 + vec2(.4, .17)).rgb * tb.y + texture2D(tRD, ux * .43 + vec2(.4, .17)).rgb * tb.x + texture2D(tRD, uz * .43 + vec2(.4, .17)).rgb * tb.z;
            float rm = smoothstep(.3, .7, noise(vWW.xz * .035 + vWW.y * .02) * .7 + noise(vWW.xy * .11) * .3);
            float rgh = texture2D(tRR, ux).r * tb.x + texture2D(tRR, uy).r * tb.y + texture2D(tRR, uz).r * tb.z;
            rust = grade(mix(rust, rust2, rm * .7), uGrade);
            float lum = dot(rust, vec3(.3, .59, .11));
            vec3 c = mix(vec3(lum), rust, .55) * vec3(1.35, 1.12, .95);   // rust, toned down: no camouflage blotches
            ${o.paint ? `{ // what is left of the paint: dark topsides, the red-brown bottom paint below the old waterline, a faint boot-top line
              float wl = 5.2 + .00012 * vLP.x * vLP.x, below = smoothstep(wl + .2, wl - .2, vLP.y);
              c *= mix(vec3(.62, .64, .66), vec3(1.2, .72, .6), below);
              c = mix(c, vec3(.42, .4, .36) * (.6 + lum), smoothstep(.22, .0, abs(vLP.y - wl - .3)) * .45 * smoothstep(.3, .6, noise(vUM * vec2(.5, 3.))));
              c *= .85 + .3 * noise(vUM * vec2(.07, .4)); }` : ''}
            // streaks running down from seams and openings
            float hz = dot(vWW.xz, vec2(${H.dir.x.toFixed(3)}, ${H.dir.z.toFixed(3)})) + dot(vWW.xz, vec2(${H.side.x.toFixed(3)}, ${H.side.z.toFixed(3)})) * .3;
            float st = noise(vec2(hz * 2.3, vWW.y * .09)) * noise(vec2(hz * .5, vWW.y * .05 + 3.));
            c = mix(c, c * vec3(.55, .35, .22), smoothstep(.25, .6, st) * .7);
            // growth: crust on everything facing up, patchy, a little up the walls; sand dusted near the floor
            float up = gl_FrontFacing ? wn.y : -wn.y;
            float gn = noise(vWW.xz * .35) * .6 + noise(vWW.xz * 1.6 + 1.3) * .2 + noise(vWW.zy * 1.6) * .2;
            float grow = smoothstep(.15, .7, up + gn * .55 - .25) ${o.inner ? '* .4' : ''};
            vec3 moss = grade(texture2D(tMD, muy).rgb * tb.y + texture2D(tMD, mux).rgb * tb.x + texture2D(tMD, muz).rgb * tb.z, uGradeRock) * vec3(.62, .72, .55);
            c = mix(c, moss, grow * .85);
            // the bare hull textures were ugly: the reef has taken the hull. Reef life (the rock's algae,
            // coralline crusts, sponges, polyps) over most of the outside; the rust shows only where the cover breaks, in slow patches
            float cover = smoothstep(.36, .56, noise(vWW.xz * .06 + vWW.y * .04) * .6 + noise(vWW.zy * .21 + 4.) * .4) * (gl_FrontFacing ? 1. : 0.) ${o.inner ? '* 0.' : ''};
            c = mix(c, reefLife(mix(c, vec3(lum) * .8, .6), vWW, gl_FrontFacing ? wn : -wn), cover * .92);
            grow = max(grow, cover * .8);
            // sponges and barnacle crust in small patches, on walls too
            // (products of noise in the three planes: round blobs on any wall, no diagonal stripes)
            float sp = noise(vWW.xz * 1.9 + 3.) * noise(vWW.zy * 1.9) * noise(vWW.xy * 1.9 + 7.);
            float outer = gl_FrontFacing ? 1. : 0.;
            c = mix(c, vec3(.6, .38, .2), smoothstep(.3, .38, sp) * .45 * outer ${o.inner ? '* 0.' : ''});
            float bn = noise(vWW.xz * 5.3) * noise(vWW.zy * 5.3 + 2.) * noise(vWW.xy * 5.3 + 5.);
            c = mix(c, vec3(.62, .62, .55), smoothstep(.42, .55, bn) * smoothstep(.2, .5, gn) * .5 * outer);
            float sandy = smoothstep(${(SEABED + 3.5).toFixed(1)}, ${(SEABED + .5).toFixed(1)}, vWW.y);
            c = mix(c, vec3(.42, .43, .4), sandy * .55);
            float hgt = 0.;
            ${o.uv ? `hgt = plates(vUM); c *= 1. + hgt * .35;` : ''}
            ${o.hole ? `if (gl_FrontFacing) c *= mix(.4, 1., smoothstep(.75, 1.2, holeEdge(vLP)));` : ''}
            ${o.inner ? 'c *= .55;' : 'if (!gl_FrontFacing) c *= .5;'}
            diffuseColor.rgb *= c;
            float vGrow = grow;`)
          .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(mix(.62 + rgh * .38, .95, grow), .58, 1.);   // rust is matt: no glitter under the searchlights`)
          .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness * (1. - grow) * (1. - smoothstep(.4, .8, rgh) * .6);`)
          .replace('#include <normal_fragment_maps>', `{
            vec3 gN = wn * (gl_FrontFacing ? 1. : -1.);
            vec3 tX = texture2D(tRN, ux).xyz * 2. - 1., tY = texture2D(tRN, uy).xyz * 2. - 1., tZ = texture2D(tRN, uz).xyz * 2. - 1.;
            vec3 mX = texture2D(tMN, mux).xyz * 2. - 1., mY = texture2D(tMN, muy).xyz * 2. - 1., mZ = texture2D(tMN, muz).xyz * 2. - 1.;
            tX = mix(tX, mX * vec3(1.8, 1.8, 1.), vGrow); tY = mix(tY, mY * vec3(1.8, 1.8, 1.), vGrow); tZ = mix(tZ, mZ * vec3(1.8, 1.8, 1.), vGrow);
            tX = vec3(tX.xy + gN.zy, abs(tX.z) * gN.x); tY = vec3(tY.xy + gN.xz, abs(tY.z) * gN.y); tZ = vec3(tZ.xy + gN.xy, abs(tZ.z) * gN.z);
            vec3 wN2 = tX.zyx * tb.x + tY.xzy * tb.y + tZ.xyz * tb.z; wN2 = dot(wN2, wN2) > 1e-10 ? normalize(wN2) : gN;
            ${o.uv ? `{ // in UV space: a tangent frame from the screen derivatives
              vec3 tn = mix(texture2D(tRN, uz).xyz * 2. - 1., (texture2D(tMN, muz).xyz * 2. - 1.) * vec3(1.8, 1.8, 1.), vGrow);
              vec3 dp1 = dFdx(vWW), dp2 = dFdy(vWW); vec2 du1 = dFdx(vUM), du2 = dFdy(vUM);
              vec3 a1 = cross(dp2, gN), a2 = cross(gN, dp1), T = a1 * du1.x + a2 * du2.x, B = a1 * du1.y + a2 * du2.y;
              float im = max(dot(T, T), dot(B, B));
              wN2 = im > 1e-14 ? normalize((T * tn.x + B * tn.y) * inversesqrt(im) + gN * tn.z) : gN; }` : ''}
            normal = normalize((viewMatrix * vec4(wN2, 0.)).xyz);
            ${o.uv ? `{ vec3 p = -vViewPosition; vec3 dpx = dFdx(p), dpy = dFdy(p); float dhx = dFdx(hgt), dhy = dFdy(hgt);
              vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
              vec3 gr = sign(det) * (dhx * r1 + dhy * r2), nb = abs(det) * normal - .9 * gr; if (abs(det) > 1e-12 && dot(nb, nb) > 1e-20) normal = normalize(nb); }` : ''} }`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
            {
              // inside: the light that falls through the hatches (slanted along the sun), a faint blue fill
              bool inside = ${o.inner ? 'true' : '!gl_FrontFacing'};
              if (inside) {
                vec3 sd = normalize(uSun); float sh = 0.;
                for (int i = 0; i < 4; i++) { vec3 q = vWW - uHatch[i]; float along = -dot(q, sd); vec3 perp = q + sd * along;
                  sh += exp(-dot(perp, perp) / 26.) * smoothstep(-2., 4., along); }
                totalEmissiveRadiance += vec3(.32, .62, .95) * (sh * (.35 + uRays * .45) + .03) * (.8 + .2 * sin(uTime * .9 + vWW.x * .3));
              }
              ${o.ports ? `
              // portholes: in rows on the fore and aft ends; many still glow from inside, as in the wall clips
              if (gl_FrontFacing) {
                float row = topY(vLP.x) - 2.3, onEnd = step(vLP.x, -40.) + step(52., vLP.x);
                vec2 q = vec2(fract(vLP.x / 2.6) - .5, (vLP.y - row) / 2.6); float r = length(q) * 2.6;
                float id = hsh(vec2(floor(vLP.x / 2.6), sign(vLP.z)));
                float glass = smoothstep(.36, .32, r) * onEnd * step(abs(vLP.z), 20.);
                float rim = smoothstep(.34, .38, r) * smoothstep(.55, .5, r) * onEnd;
                totalEmissiveRadiance += vec3(.32, .6, .95) * glass * step(.55, id) * uPort * (.2 + .45 * id);
                totalEmissiveRadiance += vec3(.25, .45, .6) * rim * uPort * .06;
              }` : ''}
              ${o.windows ? `
              // the bridge house: windows and portholes on its walls (box UVs in metres), lit from inside
              if (gl_FrontFacing && abs(vWN.y) < .7) {
                vec2 q = vec2(fract(vUM.x / 2.2) - .5, (vUM.y - .4) / 2.2); float r = length(q * vec2(1., 1.3)) * 2.2;
                float id = hsh(floor(vec2(vUM.x / 2.2, vLP.y * .3)) + vec2(${o.windowSeed ?? 0}., 0.));
                totalEmissiveRadiance += vec3(.35, .62, .9) * smoothstep(.5, .4, r) * step(.6, id) * uPort * (.25 + .5 * id);
              }` : ''}
            }`);
      };
      mat.customProgramCacheKey = () => 'uw-wreck-' + name;
      return mat;
    };
    H.hatchX = [38, 20, 2, -16];
    const hullMat = steel('hull', { uv: true, hole: true, ports: true, paint: true });
    const deckMat = steel('deck', { uv: true, hatches: true });
    const partMat = steel('part', {});
    const innerMat = steel('inner', { inner: true });
    const houseMat = steel('house', { uv: true, windows: true, color: 0xcfc6b8 });
    H.mats = [hullMat, deckMat, partMat, innerMat, houseMat];
    g.add(new THREE.Mesh(H.hullGeo, hullMat));

    // a box with UVs in metres (u along the wall, v up), so windows and seams keep their size
    const boxGeo = (w, h, d) => {
      const geo = new THREE.BoxGeometry(w, h, d), p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
        if (ay > .5) uv.setXY(i, p.getX(i), p.getZ(i)); else if (ax > .5) uv.setXY(i, p.getZ(i), p.getY(i)); else uv.setXY(i, p.getX(i), p.getY(i));
      }
      return geo;
    };
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };

    // --- the deck, with the hatch openings cut out in the shader
    {
      const pos = [], uv = [], idx = [], NZ = 12;
      for (let i = 0; i <= NX; i++) {
        const x = X0 + (X1 - X0) * i / NX, w = Math.max(.01, hullPt(x, 1)[2]), y = topY(x);
        for (let j = 0; j <= NZ; j++) { const z = -w + 2 * w * j / NZ; pos.push(x, y, z); uv.push(x, z + 30); }
      }
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const a = i * (NZ + 1) + j, b = a + NZ + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, deckMat));
    }
    // hatch coamings, a hatch board fallen into hatch 3, the light shafts through the openings
    H.u.uHatch.value = H.hatchX.map(x => H.toWorld(x, topY(x), 0));
    const shaftMat = new THREE.ShaderMaterial({ uniforms: { ...U, ...WU, uFlick: rayMat.uniforms.uFlick }, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, vertexShader: rayMat.vertexShader,
      fragmentShader: rayMat.fragmentShader.replace('* .11;', '* .42;') });
    for (const hx of H.hatchX) {
      const y = topY(hx);
      for (const [w, d, x, z] of [[11.6, .45, hx, 6.2], [11.6, .45, hx, -6.2], [.45, 12.4, hx + 5.7, 0], [.45, 12.4, hx - 5.7, 0]]) add(boxGeo(w, 1.5, d), partMat, x, y + .6, z);
      // the shaft: from just above the hatch down through it into the hold, along the sun (outside, the god rays do the work)
      const len = 30, sg = new THREE.CylinderGeometry(6.2, 7.4, len, 4, 1, true); sg.rotateY(Math.PI / 4); sg.translate(0, -len / 2, 0);
      const s = new THREE.Mesh(sg, shaftMat), top = H.toWorld(hx, y, 0).addScaledVector(WU.uSun.value, 4);
      s.position.copy(top); s.quaternion.setFromUnitVectors(V(0, 1, 0), WU.uSun.value.clone().normalize()); s.scale.set(.85, 1, .85); scene.add(s);
    }
    add(boxGeo(10, .35, 5.5), partMat, 21, topY(20) + 1.6, 7.5, -.9, .1, .1);       // another one hanging over the coaming

    // --- torn plates round the hole, bent outwards by whatever hit it
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + rnd(-.08, .08), ex = 8 + Math.cos(a) * 9.5 * .8, ey = 9.5 + Math.sin(a) * 6 * .8;
      if (ey < 4.4 || Math.random() < .25) continue;
      const w = rnd(.7, 1.9), h = rnd(.8, 2.2), pg = new THREE.PlaneGeometry(w, h, 3, 5), pp = pg.attributes.position;
      const curl = rnd(.4, 1.1);
      for (let k = 0; k < pp.count; k++) { const v = pp.getY(k) / h + .5; pp.setZ(k, v * v * curl * h * .6 + Math.sin(pp.getX(k) * 3.1) * .08); pp.setX(k, pp.getX(k) * (1 - v * .45)); }   // curled, narrowing to a torn tip
      pg.translate(0, h / 2 - .2, 0); pg.computeVertexNormals();
      const m = new THREE.Mesh(pg, partMat), z = hullPt(ex, sAtY(ex, Math.min(ey, 14)))[2];
      m.position.set(ex, ey, z); m.rotation.set(0, 0, a - Math.PI / 2, 'XYZ');
      m.rotateX(rnd(.1, .5)); g.add(m);                                         // pointing away from the hole's centre, bent out
    }

    // --- inside: the frames along the hold (they stand bare in the hole), the bulkheads at both ends, sand on the floor
    {
      const pos = [], idx = [];
      const strip = (x, s0, s1, wid, dep) => {
        const N = 20, base = pos.length / 3;
        for (let k = 0; k <= N; k++) {
          const s = s0 + (s1 - s0) * k / N, [, y, z] = hullPt(x, s), cy = H.D * .45, dz = -z, dy = cy - y, dl = Math.hypot(dz, dy) || 1;
          for (const xx of [x - wid / 2, x + wid / 2]) { pos.push(xx, y, z); pos.push(xx, y + dy / dl * dep, z + dz / dl * dep); }
        }
        for (let k = 0; k < N; k++) { const a = base + k * 4; for (const o of [0, 2]) { const b = a + o; idx.push(b, b + 1, b + 4, b + 1, b + 5, b + 4); }
          idx.push(a, a + 2, a + 4, a + 2, a + 6, a + 4, a + 1, a + 5, a + 3, a + 3, a + 5, a + 7); }
      };
      for (let x = -28; x <= 50; x += 2.6) {
        if (Math.abs(x - 8) < 6) { strip(x, -1, sAtY(x, 4.6 + Math.abs(x - 8) * .3), .32, .65); strip(x, sAtY(x, 13.6), 1, .32, .65); continue; }   // the frames at the tear are broken off
        strip(x, -1, 1, .32, .65);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, innerMat));
      for (const bx of [-30, 52]) {                                              // transverse bulkheads, the section's outline
        const sh = new THREE.Shape(); for (let k = 0; k <= 32; k++) { const [, y, z] = hullPt(bx, -1 + 2 * k / 32); k ? sh.lineTo(z, y) : sh.moveTo(z, y); }
        const bg = new THREE.ShapeGeometry(sh); bg.rotateY(Math.PI / 2); bg.translate(bx, 0, 0); g.add(new THREE.Mesh(bg, innerMat));
      }
      // longitudinal stringers along the inner side, two rows
      for (const s of [.45, -.45, .75, -.75]) {
        const [, y, z] = hullPt(10, s); add(boxGeo(80, .35, .7), innerMat, 11, y, z * .94);
      }
    }

    // --- the aft house with the bridge, the toppled funnel, the masts, propeller and rudder
    {
      const y0 = topY(-48);
      add(boxGeo(22, 3.4, 17.5), houseMat, -50, y0 + 1.7, 0);
      add(boxGeo(15, 3.1, 14), houseMat, -51, y0 + 4.95, 0);
      add(boxGeo(8.5, 2.9, 19), houseMat, -46.5, y0 + 7.9, 0);                  // the bridge with its wings
      add(boxGeo(9.2, .3, 19.6), partMat, -46.5, y0 + 9.45, 0);
      add(boxGeo(4, 1.2, 15), houseMat, 60, topY(60) + .6, 0);                   // the forecastle's low deckhouse
      // the funnel: a stub still standing, the rest broken off and lying over the side
      const fg = r => { const c = new THREE.CylinderGeometry(r, r * 1.04, 1, 28, 6, true); c.scale(1.35, 1, 1); return c; };
      const stub = add(fg(2.3), partMat, -56, y0 + 3.4 + 1.6, 0); stub.scale.y = 3.2;
      const fun = add(fg(2.3), partMat, -59, y0 + 3.6, 7.5, 1.25, .2, .25); fun.scale.y = 9;
      // foremast: broken at the stump, the top lying across the deck and down to the sand
      const pole = (r0, r1, len) => { const c = new THREE.CylinderGeometry(r0, r1, len, 10); c.translate(0, len / 2, 0); return c; };
      add(pole(.55, .65, 6), partMat, 48, topY(48), 0, .05, 0, .04);
      const fm = add(pole(.38, .5, 22), partMat, 48.5, topY(48) + 5.4, .4, 1.92, .25, 0);
      const yardF = new THREE.Mesh(pole(.2, .2, 10), partMat); yardF.position.set(5, 15, 0); yardF.rotation.set(0, 0, Math.PI / 2); fm.add(yardF);
      // mainmast: still up, leaning with the ship, a crosstree and two cargo booms
      const mm = add(pole(.5, .7, 24), partMat, 11, topY(11), 0, -.08, 0, .06);
      const cross = new THREE.Mesh(pole(.18, .18, 8), partMat); cross.position.set(4, 18, 0); cross.rotation.set(0, 0, Math.PI / 2); mm.add(cross);
      for (const [sx, rz] of [[1, -.9], [-1, .75]]) { const b = add(pole(.25, .32, 14), partMat, 11 + sx * .8, topY(11) + 2, 0, 0, 0, rz); b.rotation.y = sx * .25; }
      H.mastTop = H.toWorld(11 + 24 * Math.sin(-.06), topY(11) + 23.9, 0);
      // propeller and rudder under the counter stern
      const hubX = -63.5, hubY = 2.6;
      add(new THREE.CylinderGeometry(.9, .7, 2.2, 14).rotateZ(Math.PI / 2), partMat, hubX, hubY, 0);
      for (let k = 0; k < 4; k++) { const bl = new THREE.Mesh(boxGeo(.35, 2.8, 1.5), partMat); const a = k * Math.PI / 2 + .3;
        bl.position.set(hubX, hubY + Math.cos(a) * 1.6, Math.sin(a) * 1.6); bl.rotation.set(a, 0, .35); g.add(bl); }
      add(boxGeo(4.2, 7, .5), partMat, -67.2, 4.6, 0, 0, 0, .05);
    }

    // --- railings along the deck edges, with gaps and bent stretches
    {
      const posts = [], rails = [];
      for (const side of [-1, 1]) {
        let gap = 0, bend = 0;
        for (let x = -70; x < 68; x += 1.9) {
          if (gap > 0) { gap--; continue; }
          if (Math.random() < .045) { gap = 2 + Math.floor(rnd(0, 6)); continue; }
          bend = Math.random() < .08 ? rnd(-.7, .7) : bend * .6;
          if (Math.abs(x + 50) < 11) continue;                                      // the house
          const w = hullPt(x, side)[2] - side * .25, y = topY(x);
          posts.push([x, y, w, bend]);
          const nx = x + 1.9, w2 = hullPt(nx, side)[2] - side * .25, y2 = topY(nx);
          if (Math.random() > .06) rails.push([x, y + 1.1 + bend * .3, w + side * bend, nx, y2 + 1.1 + bend * .3, w2 + side * bend]);
          if (Math.random() > .25) rails.push([x, y + .6, w + side * bend * .5, nx, y2 + .6, w2 + side * bend * .5]);
        }
      }
      const unit = new THREE.BoxGeometry(1, 1, 1);
      const im = new THREE.InstancedMesh(unit, partMat, posts.length + rails.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E2 = new THREE.Euler();
      posts.forEach(([x, y, z, b], i) => { E2.set(b * .9, 0, 0); M.compose(V(x, y + .55, z + Math.sin(b) * .5), Q.setFromEuler(E2), V(.09, 1.1, .09)); im.setMatrixAt(i, M); });
      rails.forEach(([x0, y0, z0, x1, y1, z1], i) => {
        const a = V(x0, y0, z0), b = V(x1, y1, z1), d = b.clone().sub(a), l = d.length();
        M.compose(a.add(b).multiplyScalar(.5), Q.setFromUnitVectors(V(1, 0, 0), d.normalize()), V(l, .07, .07)); im.setMatrixAt(posts.length + i, M);
      });
      g.add(im);
    }

    // --- rigging and the anchor chain (world space)
    {
      const lines = [], at = (x, y, z) => H.toWorld(x, y, z);
      for (const [x, s] of [[-2, 1], [-2, -1], [26, 1], [26, -1], [-34, 1]]) { lines.push(H.mastTop, at(x, topY(x) + .5, hullPt(x, s)[2])); }
      const lg = new THREE.BufferGeometry().setFromPoints(lines);
      scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x1a2226, transparent: true, opacity: .8 })));
      const hawse = at(70, topY(70) - 1.5, 3.2), ground = at(92, 0, 18); ground.y = SEABED - .4;
      const link = new THREE.TorusGeometry(.42, .13, 6, 12), N = 64;
      const ch = new THREE.InstancedMesh(link, partMat, N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), P2 = V();
      const cat = k => P.lerpVectors(hawse, ground, k).setY(THREE.MathUtils.lerp(hawse.y, ground.y, Math.pow(k, .6)) - Math.sin(k * Math.PI) * 2.5).clone();
      for (let i = 0; i < N; i++) {
        const k = i / N, p = cat(k), q = cat(Math.min(1, k + 1 / N)); P2.subVectors(q, p).normalize();
        Q.setFromUnitVectors(V(1, 0, 0), P2).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? Math.PI / 2 : 0));
        p.y = Math.max(p.y, SEABED + .2); M.compose(p, Q, V(1, 1, 1)); ch.setMatrixAt(i, M);
      }
      scene.add(ch);
    }
    scene.add(g);
    g.traverse(o => { if (o.isMesh) o.frustumCulled = true; });

    // --- sand heaped against the hull and poured into the hole (the sand's own material, so the caustics run over it)
    {
      const S = H.S, NA = 110, NB = 46, A0 = -98 * S, A1 = 98 * S, B0 = -34 * S, B1 = 40 * S, pos = [], idx = [];
      const dir = H.dir, side = H.side;
      for (let i = 0; i <= NA; i++) for (let j = 0; j <= NB; j++) {
        const aw = A0 + (A1 - A0) * i / NA, bw = B0 + (B1 - B0) * j / NB, x = H.c.x + dir.x * aw + side.x * bw, z = H.c.z + dir.z * aw + side.z * bw;
        const a = aw / S, b = bw / S, w = halfW(a) * .95 + 1, out = Math.max(0, Math.abs(b - .8) - w), ends = THREE.MathUtils.smoothstep(Math.abs(a), 98, 70);
        const inHull = Math.abs(b - .8) < w, scour = 1 - .75 * Math.exp(-(((a - 8) / 14) ** 2));   // the current keeps the hole free
        let h = inHull ? 1.2 : (b > 0 ? 3.4 * scour : 3.8) * Math.exp(-Math.pow(out / (b > 0 ? 8 : 6), 1.4));
        h *= ends;
        h += Math.exp(-(((a - 8) / 7) ** 2) - (((b - 6) / 4) ** 2)) * 2.4;              // sand poured in through the hole
        pos.push(x, sandY(x, z) + h - .35, z);
      }
      for (let i = 0; i < NA; i++) for (let j = 0; j < NB; j++) { const a = i * (NB + 1) + j, b = a + NB + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      if (geo.attributes.normal.getY(0) < 0) { geo.index.array.reverse(); geo.computeVertexNormals(); }
      scene.add(new THREE.Mesh(geo, SAND_MAT));
    }

    // --- life on it: sea grass on the deck (the kelp's own blades, short), anemones, spots for the corals
    {
      const roots = [];
      for (let i = 0; i < 260 && roots.length < 90; i++) {
        const x = rnd(-36, 66), w = hullPt(x, 1)[2] - .6, z = rnd(-w, w);
        if (H.hatchX.some(hx => Math.abs(x - hx) < 6.6 && Math.abs(z) < 7)) continue;
        if (.5 + .5 * Math.sin(x * .23 + Math.sin(z * .4) * 2) * Math.sin(z * .31 + x * .05) < .45) continue;   // in clumps
        roots.push([H.toWorld(x, topY(x), z), rnd(2.5, 7)]);
      }
      const geo = KELP.mesh.geometry, mk = mat => { const m = new THREE.InstancedMesh(geo, mat, roots.length * 2); m.frustumCulled = false; scene.add(m); return m; };
      const grass = mk(KELP.mat), fringe = mk(KELP.edge); fringe.renderOrder = 2;
      const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
      roots.forEach(([p, h], i) => { const a = rnd(0, 3.14), w = rnd(.8, 1.5);
        for (let k = 0; k < 2; k++) { M.compose(p, Q.setFromAxisAngle(V(0, 1, 0), a + k * Math.PI / 2), V(w, h, w)); grass.setMatrixAt(i * 2 + k, M); } });
      fringe.instanceMatrix = grass.instanceMatrix;
      // coral spots: along the deck edges, the coamings and the house roof, and at the foot of the hull
      H.coralSpots = [];
      for (let i = 0; i < 5; i++) { const a = rnd(-72, -30) * H.S, b = rnd(17, 23); H.coralSpots.push(V(H.c.x + H.dir.x * a + H.side.x * b, SEABED + .5, H.c.z + H.dir.z * a + H.side.z * b)); }
      // and on the deck itself, off the hatches (2026-10-18, the overgrown wreck)
      for (let i = 0, n = 0; i < 80 && n < 16; i++) { const x = rnd(-62, 60), z = rnd(-1, 1) * (hullPt(x, 1)[2] - 2.5);
        if (H.hatchX.some(hx => Math.abs(x - hx) < 7 && Math.abs(z) < 7.5)) continue; H.coralSpots.push(H.toWorld(x, topY(x), z)); n++; }
      // anemones: a short column and a crown of tentacles, merged into one shape, instanced
      const parts = [new THREE.CylinderGeometry(.45, .55, .8, 10, 1).translate(0, .4, 0)];
      for (let k = 0; k < 26; k++) { const a = k / 26 * Math.PI * 2 + (k % 2) * .12, r = k % 2 ? .32 : .42, t = new THREE.ConeGeometry(.06, 1.05, 4);
        t.translate(0, .52, 0); t.rotateZ(-(k % 2 ? .5 : .95)); t.rotateY(-a); t.translate(Math.cos(a) * r, .8, Math.sin(a) * r); parts.push(t); }
      const merged = (() => { const pos = [], nor = []; for (const p of parts) { const q = p.toNonIndexed(); pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); }
        const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return m; })();
      H.coralMats = [];
      const aCols = [[0xc79a8e, 0xff4a8a], [0xb9bc98, 0x7dff9a], [0xcfae84, 0xff9a33]];
      aCols.forEach(([col, glow], ci) => {
        const mat = new THREE.MeshStandardMaterial({ color: col, emissive: glow, emissiveIntensity: .15, roughness: .6 });
        const pts = [];
        for (let i = 0; i < 70 && pts.length < 22; i++) { const x = rnd(-62, 64), z = rnd(-1, 1) * (hullPt(x, 1)[2] - .5);
          if (H.hatchX.some(hx => Math.abs(x - hx) < 6 && Math.abs(z) < 6.5)) continue; pts.push(H.toWorld(x, topY(x), z)); }
        for (let i = 0; i < 6; i++) { const x = rnd(-60, 60), s = ci % 2 ? 1 : -1, [, y, z] = hullPt(x, s * rnd(.2, .6)); pts.push(H.toWorld(x, y, z + s * .2)); }
        const im = new THREE.InstancedMesh(merged, mat, pts.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
        pts.forEach((p, i) => { M.compose(p, Q.setFromEuler(new THREE.Euler(rnd(-.25, .25), rnd(0, 6.3), rnd(-.25, .25))), V(1, 1, 1).multiplyScalar(rnd(.5, 1.15))); im.setMatrixAt(i, M); });
        scene.add(im); H.coralMats.push({ mat, k: .1, f: 1.4 });
      });
    }
    // work lights left by divers (2026-10-18): two small floods on deck, one at the hole looking out over the sand, one aft on the
    // house; they flicker now and then, as if their batteries were going
    H.work = [[8, 2, 15, 8, -12, 40], [-40, 9, 0, -20, -14, 6]].map(([x, dy, z, tx, ty, tz]) => {
      const p = H.toWorld(x, topY(x) + dy, z), tg = H.toWorld(tx, ty + topY(tx), tz);
      const sp = new THREE.SpotLight(0xffd9a0, 0, 70, .42, .55, 1.4); sp.position.copy(p); sp.target.position.copy(tg); scene.add(sp, sp.target);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(.35, .45, .7, 12), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: .6, emissive: 0xffd9a0, emissiveIntensity: 0 }));
      head.position.copy(p); head.lookAt(tg); head.rotateX(Math.PI / 2); scene.add(head);
      return { sp, head, ph: rnd(0, 9) };
    });
    updaters.push(t => { for (const w of H.work) {
      const fl = Math.sin(t * 13 + w.ph) * Math.sin(t * 2.3 + w.ph * 2) > .93 ? .25 : 1;          // a short drop now and then
      w.sp.intensity = 900 * fl; w.head.material.emissiveIntensity = 2.5 * fl; } });
    // the lamp that picks the hull out of the dark from the stage side
    H.lamp = new THREE.PointLight(0x6ab4ff, 420, 190, 1.3); H.lamp.position.copy(H.toWorld(0, 42, 46)); scene.add(H.lamp);
    // where the camera and the lanternfish find the hole
    H.holeOut = H.toWorld(8, 10, 24); H.holeIn = H.toWorld(8, 9.5, 1);
    // (the wreck camera shot went out on 2026-10-18)
    H.update = (t, dt) => { H.u.uPort.value = .7 + A.mid * .5 + UW.coralFlash * 1.2 + UW.glow * .4; };
  }
}
