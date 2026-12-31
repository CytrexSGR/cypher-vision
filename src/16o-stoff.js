// Cypher Vision · 16o-stoff (classic script, island broadcast, right after 16f). Real material textures (media/tx_<name>_{color,normal,orm}.jpg,
// list in media/texturen.json) laid onto existing MeshStandard/Physical materials. No usable UVs needed: triplanar projection in the object's own
// space (instances included), so nothing swims on the bobbing island or on moving machine parts. The material's own colour stays the tint.
//   STOFF.auf(material, role, { meter, farbe, staerke, mischung, normal, px, triplanar, objekt })
//     meter: island units per tile · farbe: 0 = only light/dark of the texture, 1 = also its hue · staerke: how much of it · mischung: second
//     probe at another scale against visible tiling · normal: bump strength · objekt: instances that move carry their texture along
//     detail: keep what the material already paints (its map or its own shader: seams, planks, moss) and multiply the texture onto it
//     rau: factor on the roughness · rost: rust on the seams of the old map, on undersides and in its dark spots
//     haemmern: cell size of hammer marks with dark patina between them · unter: only below this local height
//   STOFF.boden(material, { weg, moos, zeichnung })   a flat ring lying as ground (position.xy is the plane): earth and moss mixed, pebbles,
//     roots at the rim, damp hollows; gravel while the machines stand. The meadow ground of 16c is taken up here by itself.
//   STOFF.satz('maschinen', M)   a set hands over its materials, the roles are in SATZ below
// Until the files are in (and if one is missing) the old look stays. Textures are loaded once and shared; the change fades in.
{
  const S = window.STOFF = { auf, boden, satz, stand, zeigen };
  const fertige = [];                                                             // materials that carry their texture
  // role → which names of the list serve it, first hit wins
  const ROLLE = {
    fels: /fels|rock|klippe/i, moos: /^(?!.*rock).*(moos|moss)/i, erde: /forest_floor|waldboden|erde|soil|earth/i, granit: /granit|fels|rock/i, beton: /^(?!.*nass)(?!.*wet).*(beton|concrete)/i, nassbeton: /nass|wet/i,
    backstein: /backstein|ziegel|brick|klinker/i, stahl: /stahl|brushed|^steel/i, rost: /rost|rust/i, riffel: /riffel|tread|checker/i, guss: /guss|cast|eisen|iron/i,
    rinde: /rinde|bark/i, nussbaum: /nussbaum|walnut/i, holz: /diele|plank|holz|wood|nussbaum|walnut/i, terrakotta: /terra|clay|ton_/i,
  };
  const LACK = { detail: true, meter: 5, farbe: 0, staerke: .4, normal: .22, rau: .68, mischung: .4, rost: true };
  const BLECH = { detail: true, farbe: .2, rau: .9, normal: .7 };
  const SATZ = {
    maschinen: {
      steel: ['stahl', { ...BLECH, meter: 5, rost: true }], dark: ['riffel', { ...BLECH, meter: 3.2, normal: 1.1 }], rust: ['rost', { detail: true, meter: 5.5, farbe: .5 }],
      paint: ['stahl', LACK], paint2: ['stahl', LACK], brick: ['backstein', { meter: 7, farbe: .7, normal: 1.1 }],
      brass: ['stahl', { meter: 2.6, farbe: 0, staerke: .6, normal: .4, haemmern: .42 }], chrome: ['stahl', { meter: 3, farbe: 0, staerke: .4, normal: .5 }],
    },
    dachgarten: {
      wood: ['nussbaum', { detail: true, meter: 3, farbe: 0, staerke: .65 }], deck: ['nussbaum', { detail: true, meter: 4, farbe: 0, staerke: .65 }], crate: ['nussbaum', { detail: true, meter: 2, farbe: 0, staerke: .65 }],
      staves: ['nussbaum', { detail: true, meter: 4.5, farbe: .1, staerke: .75, normal: 1.2 }], clay: ['terrakotta', { meter: 2, farbe: .7, normal: 1.3, px: 512 }],
      lawn: ['boden', { moos: .7, zeichnung: .55 }], cushion: ['moos', { meter: 1.6, farbe: .8, normal: 1.4, hell: .3, px: 512 }],
      pebble: ['fels', { meter: 1.2, farbe: .3, hell: .4, px: 512 }],
      stone: ['beton', { meter: 4, farbe: .2 }], rock: ['fels', { meter: 7, farbe: .25, normal: 1.3 }],
    },
  };

  let liste = null, fragt = 0, geholt = -1e9;
  const jobs = [], maps = new Map(), laufend = [];
  const AUS = new URLSearchParams(location.search).get('stoff') === '0';        // ?stoff=0: the old look, for comparing
  let mb = 0;

  function satz(name, M) { const s = SATZ[name]; if (s) for (const k in s) if (M[k]) s[k][0] === 'boden' ? boden(M[k], s[k][1]) : auf(M[k], s[k][0], s[k][1]); }

  function auf(m, rolle, o = {}) {
    if (AUS || !m?.isMeshStandardMaterial || m.userData.stoff) return;
    const st = m.userData.stoff = { an: false, U: null };
    const prev = m.onBeforeCompile, eigen = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
    const base = () => eigen ? eigen.call(m) : prev.toString(), tri = o.triplanar !== false;
    // hooked at once (and passive): parts that merge or batch materials leave hooked ones alone
    st.haken = function (sh, r) { prev.call(this, sh, r); if (st.an) patch(sh, st, o, tri); };
    st.key = () => base() + '|stoff' + (st.an ? [tri, !!o.objekt, !!o.detail, !!o.rost, !!o.haemmern].map(Number).join('') : '');
    m.onBeforeCompile = st.haken; m.customProgramCacheKey = st.key;
    jobs.push({ m, st, rolle, o });
  }

  function boden(m, o = {}) {
    if (AUS || !m?.isMeshStandardMaterial || m.userData.stoff) return;
    const st = m.userData.stoff = { an: false, U: null };
    const prev = m.onBeforeCompile, eigen = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
    const base = () => eigen ? eigen.call(m) : prev.toString();
    st.haken = function (sh, r) { prev.call(this, sh, r); if (st.an) bodenPatch(sh, st); };
    st.key = () => base() + '|stoff' + (st.an ? 'boden' : '');
    m.onBeforeCompile = st.haken; m.customProgramCacheKey = st.key;
    jobs.push({ m, st, rolle: 'erde', sonst: 'fels', o, boden: true });
  }

  function zeigen(an) { for (const m of fertige) { m.userData.stoff.an = an; m.needsUpdate = true; } }      // old against new, for measuring

  function stand() { return { mb: Math.round(mb), offen: jobs.length + laufend.length, namen: [...maps.keys()], liste: liste && Object.keys(liste) }; }

  // ---------------------------------------------------------------- shader
  function patch(sh, st, o, tri) {
    Object.assign(sh.uniforms, st.U);
    sh.vertexShader = 'varying vec3 vStP, vStN; varying mat3 vStM;\n' + sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      { vec3 p = position, n = objectNormal; mat3 m = mat3(modelViewMatrix);
      #ifdef USE_INSTANCING
        ${o.objekt ? `mat3 im = mat3(instanceMatrix); p *= vec3(length(im[0]), length(im[1]), length(im[2])); m = m*im;`
      : `p = (instanceMatrix*vec4(position, 1.)).xyz; n = mat3(instanceMatrix)*(n / vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)));`}
      #endif
      ${tri ? '' : 'p = vec3(uv, 0.); n = vec3(0., 0., 1.);'}
      vStP = p; vStN = normalize(n); vStM = mat3(normalize(m[0]), normalize(m[1]), normalize(m[2])); }`);
    const karte = `varying vec3 vStP, vStN; varying mat3 vStM;
      uniform sampler2D stC, stN, stO; uniform float stMix, stS, stF, stK, stZ, stB, stR, stHell, stRau, stU, stH; uniform vec3 stMittel;
      ${o.rost ? 'uniform sampler2D stC2;' : ''}
      const vec3 stL = vec3(.2126, .7152, .0722);
`;
    sh.fragmentShader = karte + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef FLAT_SHADED
        vec3 stGn = normalize(cross(dFdx(vStP), dFdy(vStP)));
      #else
        vec3 stGn = normalize(vStN);
      #endif
      vec3 stW = pow(abs(stGn), vec3(6.)); stW /= stW.x + stW.y + stW.z;
      vec3 stQ = vStP*stK, stDx = dFdx(stQ), stDy = dFdy(stQ);
      vec3 stFarbe = vec3(0.), stOrm = vec3(0.), stBump = vec3(0.), stTon = vec3(1.);
      float stZweit = 0., stK2 = stMix*stS*step(vStP.y, stU), stRost = 0., stPatina = 0.;
      {
        float s = stGn.x < 0. ? -1. : 1.;
      #define STOFF_EBENE(w, a, b, achse, U, V, vz) if (w > .02) { \\
          vec2 q = vec2(stQ.a*(vz), stQ.b), gx = vec2(stDx.a*(vz), stDx.b), gy = vec2(stDy.a*(vz), stDy.b); \\
          stFarbe += w*textureGrad(stC, q, gx, gy).rgb; \\
          stOrm += w*textureGrad(stO, q, gx, gy).rgb; \\
          vec3 t = textureGrad(stN, q, gx, gy).xyz*2. - 1.; \\
          stBump += w*((U)*t.x*(vz) + (V)*t.y); \\
          vec2 q2 = vec2(.8*q.x - .6*q.y, .6*q.x + .8*q.y)*.273 + .37; \\
          stZweit += w*dot(textureGrad(stC, q2, vec2(.8*gx.x - .6*gx.y, .6*gx.x + .8*gx.y)*.273, vec2(.8*gy.x - .6*gy.y, .6*gy.x + .8*gy.y)*.273).rgb, stL); \\
        }
        STOFF_EBENE(stW.x, z, y, x, vec3(0., 0., 1.), vec3(0., 1., 0.), -sign(stGn.x + 1e-5))
        STOFF_EBENE(stW.y, x, z, y, vec3(1., 0., 0.), vec3(0., 0., -1.), 1.)
        STOFF_EBENE(stW.z, x, y, z, vec3(1., 0., 0.), vec3(0., 1., 0.), sign(stGn.z + 1e-5))
        float n = max(1e-3, (stW.x > .02 ? stW.x : 0.) + (stW.y > .02 ? stW.y : 0.) + (stW.z > .02 ? stW.z : 0.));
        stFarbe /= n; stOrm /= n; stBump /= n; stZweit /= n;
      }
      {
        float mittel = max(.02, dot(stMittel, stL));
        vec3 c = stFarbe/mittel; c = mix(vec3(dot(c, stL)), c, stF);
        c *= mix(1., clamp(stZweit/mittel, .45, 1.7), stZ);
        ${o.detail ? 'stTon = c*mix(1., stOrm.r, .35);' : 'diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(1.), diffuse*stHell*c*mix(1., stOrm.r, .35)), stK2);'}
      }
      ${o.haemmern ? `{                                                      // hammer marks: one dent per cell, patina where the cells meet
        vec3 a = abs(stGn); int ax = a.x > a.y && a.x > a.z ? 0 : a.y > a.z ? 1 : 2;
        vec2 h = (ax == 0 ? vStP.zy : ax == 1 ? vStP.xz : vStP.xy)*stH, z = floor(h), f = fract(h), d = vec2(0.);
        float f1 = 9., f2 = 9.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y)), r = g + fract(sin(vec2(dot(z + g, vec2(127.1, 311.7)), dot(z + g, vec2(269.5, 183.3))))*43758.5453) - f;
          float l = length(r); if (l < f1) { f2 = f1; f1 = l; d = r; } else if (l < f2) f2 = l;
        }
        float fern = clamp(1.6 - 3.*length(fwidth(h)), 0., 1.);                // fade out where a cell gets smaller than a few pixels
        float gross = clamp(stZweit/max(.02, dot(stMittel, stL)), 0., 2.);
        stPatina = clamp((1. - smoothstep(.0, .34, f2 - f1))*.3*fern + smoothstep(1.05, .65, gross)*.6, 0., 1.)*stMix;
        stBump += (ax == 0 ? vec3(0., d.y, d.x) : ax == 1 ? vec3(d.x, 0., d.y) : vec3(d.x, d.y, 0.))*.42*fern/max(.1, stB);
      }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `${o.detail ? 'diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(1.), diffuseColor.rgb*stTon), stK2);' : ''}
      ${o.rost ? `{ float n = clamp(stZweit/max(.02, dot(stMittel, stL)), .3, 1.8), naht = 0., alt = 0.;
        #ifdef USE_MAP
          vec2 u = fract(vMapUv); float rand = min(min(u.x, 1. - u.x), min(u.y, 1. - u.y));
          naht = 1. - smoothstep(.008, .06, rand + (n - 1.)*.07);
          alt = smoothstep(.3, .14, dot(texture2D(map, vMapUv).rgb, stL));
        #endif
        stRost = clamp(naht + .8*smoothstep(.4, .85, -stGn.y) + .7*alt, 0., 1.)*smoothstep(.55, 1.15, n)*stMix;
        vec3 a = abs(stGn); vec2 q = (a.x > a.y && a.x > a.z ? vStP.zy : a.y > a.z ? vStP.xz : vStP.xy)*.22;
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(stC2, q).rgb*.8, stRost*.9); }` : ''}
      ${o.haemmern ? 'diffuseColor.rgb *= mix(vec3(1.), vec3(.34, .36, .24), stPatina);' : ''}
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(mix(roughnessFactor, roughness*stOrm.g/stR, stK2)*mix(1., stRau, stMix) + stRost*.4 + stPatina*.35, .08, 1.);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor *= 1. - .75*max(stRost, stPatina*.6);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + vStM*(stBump - stGn*dot(stBump, stGn))*(stB*stK2));`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= mix(1., stOrm.r, stK2); reflectedLight.indirectSpecular *= mix(1., stOrm.r, stK2);`);
  }

  // ---------------------------------------------------------------- the ground: a flat ring, position.xy is the plane (x, -z of the island)
  const eisen = { value: 0 };                                                     // how far the machine hall stands: earth turns to gravel
  const BODEN = `varying vec3 vStP, vStN; varying mat3 vStM;
    uniform sampler2D stC, stN, stO, stC2, stN2, stWeg; uniform float stMix, stEisen, stMoos, stZeich, stPfad, stR, stMapM;
    uniform vec3 stMittel, stMittel2, stTonE, stTonM, stTonW, stTonK;
    const vec3 stL = vec3(.2126, .7152, .0722);
    float stHash(vec2 p) { vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
    float stRausch(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); float a = mod(i.x, per), b = mod(i.x + 1., per);
      return mix(mix(stHash(vec2(a, i.y)), stHash(vec2(b, i.y)), f.x), mix(stHash(vec2(a, i.y + 1.)), stHash(vec2(b, i.y + 1.)), f.x), f.y); }
    // one stone per cell or none; returns cover, adds its dome to h
    float stKiesel(vec2 p, float zelle, float dichte, inout float h, out float zufall) {
      vec2 q = p/zelle, z = floor(q), f = fract(q); zufall = stHash(z + 7.3);
      float rad = .18 + .22*stHash(z + 1.7);
      vec2 c = vec2(rad) + vec2(stHash(z + 3.1), stHash(z + 5.9))*(1. - 2.*rad), d = f - c;
      float w = stHash(z + 11.)*3.14; d = mat2(cos(w), -sin(w), sin(w), cos(w))*d; d.y *= 1.35;
      float l = length(d)/rad, fw = fwidth(q.x) + fwidth(q.y), da = step(stHash(z), dichte)*clamp(1.6 - 2.5*fw, 0., 1.);
      h += sqrt(max(0., 1. - l*l))*rad*zelle*.55*da;
      return (1. - smoothstep(.85, 1.05 + fw, l))*da; }
`;
  function bodenPatch(sh, st) {
    Object.assign(sh.uniforms, st.U);
    sh.vertexShader = 'varying vec3 vStP, vStN; varying mat3 vStM;\n' + sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      vStP = position; vStN = objectNormal; vStM = mat3(normalize(modelViewMatrix[0].xyz), normalize(modelViewMatrix[1].xyz), normalize(modelViewMatrix[2].xyz));`);
    sh.fragmentShader = BODEN + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 stp = vStP.xy; float str = length(stp), stH = 0., stNass = 0.; vec3 stBump = vec3(0.), stOrm = vec3(1.);
      {
        vec2 ue = stp/3.4, um = stp/2.6 + .31, u2 = vec2(.8*stp.x - .6*stp.y, .6*stp.x + .8*stp.y)/13.;
        vec3 ce = texture2D(stC, ue).rgb/stMittel, cm = texture2D(stC2, um).rgb/stMittel2;
        stOrm = texture2D(stO, ue).rgb;
        float gross = clamp(dot(texture2D(stC, u2).rgb/stMittel, stL), .55, 1.5);
        float n = .65*stRausch(stp*.23 + 3., 1e5) + .35*stRausch(stp*.71 + 11., 1e5);
        float moos = smoothstep(-.09, .09, n - (1. - stMoos) + (min(dot(cm, stL), 2.) - 1.)*.12)*(1. - stEisen);
        vec3 ne = texture2D(stN, ue).xyz*2. - 1., nm = texture2D(stN2, um).xyz*2. - 1.;
        stBump = vec3(mix(ne.xy, nm.xy, moos), 0.);
        ce = min(ce, vec3(2.2)); cm = min(cm, vec3(2.2));
        vec3 erde = mix(stTonE, stTonK, stEisen)*mix(vec3(dot(ce, stL)), ce, .7*(1. - stEisen));
        vec3 c = mix(erde, stTonM*mix(vec3(dot(cm, stL)), cm, .6), moos);
        c *= mix(1., gross, .45)*mix(1., stOrm.r, .5);
        float weg = texture2D(stWeg, stp/59.8 + .5).r*stPfad;
        c = mix(c, stTonW*mix(vec3(dot(ce, stL)), ce, .5), weg*.9);
        // damp hollows: darker and smoother
        stNass = smoothstep(.6, .74, stRausch(stp*.19 + 31., 1e5))*(1. - .5*moos);
        c *= mix(1., .62, stNass);
        // roots creeping in from the rim
        float w = atan(stp.y, stp.x)*(138./6.2831853), wn = stRausch(vec2(w + 1.7*stRausch(stp*.8, 1e5), str*.42), 138.);
        float fw = fwidth(wn), wurzel = (1. - smoothstep(.03, .075 + fw, abs(wn - .5)))*smoothstep(24.5, 27.5, str)*smoothstep(.35, .55, stRausch(stp*.33 + 5., 1e5))*(1. - stEisen)*clamp(1.5 - 6.*fw, 0., 1.);
        c = mix(c, vec3(.075, .042, .02)*(.7 + .6*dot(ce, stL)), wurzel);
        stH += wurzel*.07;
        // pebbles, more of them towards the rim and on the path; gravel under the machines
        float z1, z2, rand = smoothstep(23., 28.5, str);
        float k = stKiesel(stp, mix(.46, .3, stEisen), mix(.07 + .38*rand + .2*weg, .85, stEisen), stH, z1);
        c = mix(c, mix(vec3(.085, .066, .045), vec3(.17, .135, .095), z1)*(.75 + .5*dot(ce, stL)), k);
        float k2 = stEisen > .01 ? stKiesel(stp + 13.7, .19, .8*stEisen, stH, z2) : 0.;
        c = mix(c, mix(vec3(.05, .032, .022), vec3(.14, .11, .085), z2)*(.75 + .5*dot(ce, stL)), k2*(1. - k));
        stBump *= (1. - max(k, k2))*(1. - .7*stNass);
        #ifdef USE_MAP
          c *= mix(1., clamp(dot(texture2D(map, vMapUv).rgb, stL)/stMapM, .55, 1.6), stZeich*(1. - stEisen));
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, c*mix(diffuse, vec3(1.), stEisen), stMix);
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, mix(clamp(.93*stOrm.g/stR, .6, 1.), .48, stNass), stMix);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { normal = normalize(normal + vStM*stBump*(1.1*stMix));
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1), h = stH*stMix;
        normal = normalize(abs(det)*normal - sign(det)*(dFdx(h)*r1 + dFdy(h)*r2)); }`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= mix(1., stOrm.r, stMix); reflectedLight.indirectSpecular *= mix(1., stOrm.r*(.4 + .6*stNass), stMix);`);
  }

  // the path of the painted meadow of 16c, as a mask of its own
  let wegKarte = null;
  function weg() {
    if (wegKarte) return wegKarte;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), s = 256 / 59.8;
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.filter = 'blur(2px)'; g.strokeStyle = '#fff'; g.lineWidth = 2.6 * s;
    g.beginPath(); g.moveTo(128, 128 + 12 * s); g.quadraticCurveTo(128 - 6 * s, 128 + 20 * s, 128 - 15 * s, 128 + 26 * s); g.stroke();
    return wegKarte = new THREE.CanvasTexture(c);
  }

  // ---------------------------------------------------------------- loading
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  function mittel(img, srgb) {
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += (srgb ? lin(d[i + k] / 255) : d[i + k] / 255) / 256;
    return s;
  }

  async function karte(name, art, px) {
    const r = await fetch(`media/tx_${name}_${art}.jpg`); if (!r.ok) throw new Error('fehlt');
    const opt = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    if (px < 1024) Object.assign(opt, { resizeWidth: px, resizeHeight: px, resizeQuality: 'high' });
    const bmp = await createImageBitmap(await r.blob(), opt), t = new THREE.Texture(bmp);
    t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = art === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  }

  function satzKarten(name, px) {
    let e = maps.get(name);
    if (!e) {
      if (mb > 200) px = Math.min(px, 512);
      mb += 3 * px * px * 4 * 1.33 / 1048576;
      maps.set(name, e = Promise.all(['color', 'normal', 'orm'].map(a => karte(name, a, px))).then(([c, n, o]) =>
        ({ c, n, o, mittel: mittel(c.image, true), rau: liste[name]?.rauheit_mittel ?? mittel(o.image)[1], hoch: false })).catch(() => null));
    }
    return e;
  }

  async function holen() {
    fragt = 1;
    try { const r = await fetch('media/texturen.json'); if (r.ok) liste = await r.json(); } catch {}
    fragt = 0; geholt = performance.now();
  }

  const name = rolle => liste[rolle] ? rolle : Object.keys(liste).find(n => ROLLE[rolle]?.test(n));

  const dient = j => name(j.rolle) || (j.sonst && name(j.sonst));

  // ---------------------------------------------------------------- one job at a time: files → one upload per frame → program → switch
  const bild = () => new Promise(r => requestAnimationFrame(r));
  async function hochladen(e) { if (!e.hoch) { e.hoch = true; for (const t of [e.c, e.n, e.o]) { await bild(); renderer.initTexture(t); } } }

  async function uniformsBoden({ m, o }, e) {
    const e2 = await satzKarten(name('moos') || name('fels'), 1024); if (!e2) return null;
    await hochladen(e2);
    const ton = hex => ({ value: new THREE.Color(hex) }), v = a => ({ value: new THREE.Vector3(...a.map(x => Math.max(.01, x))) });
    return {
      stC: { value: e.c }, stN: { value: e.n }, stO: { value: e.o }, stC2: { value: e2.c }, stN2: { value: e2.n }, stWeg: { value: weg() },
      stMittel: v(e.mittel), stMittel2: v(e2.mittel), stR: { value: Math.max(.05, e.rau) }, stMix: { value: 0 }, stEisen: eisen,
      stMoos: { value: o.moos ?? .45 }, stZeich: { value: o.zeichnung ?? .3 }, stPfad: { value: o.weg ?? 0 },
      stMapM: { value: m.map?.image ? Math.max(.02, mittel(m.map.image, true).reduce((s, x, i) => s + x * [.21, .72, .07][i], 0)) : 1 },
      stTonE: ton(0x4a3720), stTonM: ton(0x485a20), stTonW: ton(0x735a3c), stTonK: ton(0x4c433a),
    };
  }

  async function arbeite(job, nm) {
    const { m, st, o } = job;
    const e = await satzKarten(nm, o.px || 1024); if (!e) return;
    await hochladen(e);
    await bild();
    if (job.boden) { if (!(st.U = await uniformsBoden(job, e))) return; return schalten(m, st); }
    let e2 = null; if (o.rost) { e2 = await satzKarten(name('rost'), 1024); if (!e2) return; if (!e2.hoch) { await bild(); renderer.initTexture(e2.c); } }
    const meter = o.meter || (liste[nm]?.meter || 2) * 1.6;
    const alt = m.map?.image ? mittel(m.map.image, true) : null;                 // the painted map the texture takes over from: keep its brightness
    st.U = {
      stC: { value: e.c }, stN: { value: e.n }, stO: { value: e.o }, stMix: { value: 0 }, stS: { value: o.staerke ?? 1 }, stF: { value: o.farbe ?? .5 },
      stK: { value: 1 / meter }, stZ: { value: o.mischung ?? .5 }, stB: { value: o.normal ?? 1 }, stR: { value: Math.max(.05, e.rau) },
      stHell: { value: o.hell ?? (alt ? alt[0] * .21 + alt[1] * .72 + alt[2] * .07 : 1) }, stMittel: { value: new THREE.Vector3(...e.mittel) },
      stRau: { value: o.rau ?? 1 }, stU: { value: o.unter ?? 1e9 }, stH: { value: 1 / (o.haemmern || 1) }, ...(e2 ? { stC2: { value: e2.c } } : {}),
    };
    return schalten(m, st);
  }

  async function schalten(m, st) {
    st.an = true;
    let traeger = null; scene.traverse(x => { if (!traeger && x.material === m) traeger = x; });
    if (traeger) {                                                               // build the program on a twin first, the frame must not wait for it
      const zwilling = m.clone(); zwilling.onBeforeCompile = st.haken; zwilling.customProgramCacheKey = st.key; zwilling.userData = {};
      const vorher = renderer.getRenderTarget(); let fertig;
      traeger.material = zwilling; renderer.setRenderTarget(composer.readBuffer);
      try { fertig = renderer.compileAsync(traeger, camera, scene); } finally { traeger.material = m; renderer.setRenderTarget(vorher); }
      await fertig;
    }
    m.needsUpdate = true; laufend.push(st.U.stMix); fertige.push(m);
  }

  let busy = false, warte = 0;
  let wiese = false;                                                              // 16c comes after this part
  updaters.push((t, dt) => {
    if (!wiese && window.HIMMEL?.ground) { wiese = true; boden(window.HIMMEL.ground.material, { weg: 1, moos: .46, zeichnung: .3 }); }
    const halle = window.UMBAU?.sets?.maschinen; eisen.value = halle?.g.visible ? Math.min(1, Math.max(0, halle.k)) : 0;
    for (let i = laufend.length - 1; i >= 0; i--) { const u = laufend[i]; u.value = Math.min(1, u.value + dt / 2); if (u.value === 1) laufend.splice(i, 1); }
    if (busy || !jobs.length || !window.PARTS_DONE || (warte -= dt) > 0) return;
    if (!fragt && (!liste || !jobs.some(j => dient(j))) && performance.now() - geholt > 45000) holen();   // textures arrive during the day
    if (!liste) return;
    const i = jobs.findIndex(j => dient(j)); if (i < 0) { warte = 2; return; }
    const [job] = jobs.splice(i, 1); busy = true;
    arbeite(job, dient(job)).catch(e => console.warn('stoff', job.rolle, e.message)).finally(() => { busy = false; });
  });
}
