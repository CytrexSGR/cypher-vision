// Cypher Vision · 16c-himmel (classic script): the floating island under the real day of a German late December.
// Sky, sea of clouds, sun and moon light with shadows, haze, and the life on the island. ?uhr=13.5 holds any hour, ?wal=1 sends the whale at once.
// Exports window.HIMMEL for the director (16b): hour, night, dusk, sunDir, pal, whale, anchors, burst().
if (WELT === 'insel') {
  const Q = new URLSearchParams(location.search);
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
  const smooth = THREE.MathUtils.smoothstep, clamp = THREE.MathUtils.clamp, TAU = Math.PI * 2;
  let seed = 7; const rnd = (a = 0, b = 1) => a + (seed = (seed * 16807) % 2147483647) / 2147483647 * (b - a);

  // ---------------------------------------------------------------- the clock
  const fixed = Q.has('uhr') ? ((+Q.get('uhr') % 24) + 24) % 24 : null;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
  // A whole day passes in 20 minutes, tied to the wall clock so a reload lands at the same
  // moment. Sunrise and sunset get the most time. [minute, hour of the sky]; ?uhr= holds an hour, ?tag=<minutes> sets the length, ?tag=0 follows the real clock.
  const TAG = Q.has('tag') ? +Q.get('tag') : 20, LAUF = [[0, 7.1], [1.2, 7.9], [4.6, 9.2], [6, 10.2], [9.4, 14.2], [10.6, 15.1], [14.4, 16.5], [15.4, 17.3], [16, 18.2], [19.2, 29.6], [20, 31.1]];
  const skyHour = () => { const m = (Date.now() / 60000 / TAG % 1) * 20; let i = 0; while (LAUF[i + 1][0] <= m) i++;
    const [a, x] = LAUF[i], [b, y] = LAUF[i + 1]; return (x + (y - x) * (m - a) / (b - a)) % 24; };
  let clockHour = 12, clockAt = -1e9;
  const readHour = () => { if (fixed !== null) return fixed; if (H.halt != null) return H.halt; if (TAG > 0) return skyHour(); const now = performance.now();
    if (now - clockAt > 5000) { const [h, m, s] = fmt.format(new Date()).split(':').map(Number); clockHour = h + m / 60 + s / 3600; clockAt = now; }
    return (clockHour + (now - clockAt) / 3.6e6) % 24; };

  //        hour   zenith    horizon   light     I     cloud lit  cloud shade
  const KEYS = [
    [0,    '#040a1c', '#14244a', '#8fa8e0', .55, '#304470', '#0a1128'],
    [6.6,  '#050d24', '#1a2a55', '#8fa8e0', .55, '#35497a', '#0c132c'],
    [7.6,  '#17285e', '#6a68a0', '#9aa0e0', .4,  '#7b78b4', '#1d2450'],
    [8.35, '#355794', '#ff9f68', '#ff8a45', 1.6, '#ffb592', '#4a4678'],
    [9.3,  '#3a70b8', '#f3cda0', '#ffc888', 2.4, '#f8dcc0', '#66739f'],
    [12.3, '#2360ac', '#a9cbe4', '#ffe0ae', 2.6, '#e6e0d6', '#6b86ae'],
    [14.1, '#2a5ea6', '#dcc9a6', '#ffcd84', 2.7, '#f0dcc0', '#6c7aa4'],
    [15.2, '#31528f', '#ffb261', '#ffa445', 2.9, '#ffc282', '#62507e'],
    [15.9, '#2b3b74', '#ff7a3c', '#ff6a24', 2.5, '#ff8c50', '#4c3568'],
    [16.4, '#202c62', '#e8546a', '#ff4a38', 1.1, '#d4607a', '#2e2956'],
    [17.1, '#0e1c4c', '#5a4e8c', '#8090d8', .4,  '#4e5292', '#121a3e'],
    [18.2, '#040a1c', '#14244a', '#8fa8e0', .55, '#304470', '#0a1128'],
    [24,   '#040a1c', '#14244a', '#8fa8e0', .55, '#304470', '#0a1128'],
  ].map(k => ({ h: k[0], zen: C(k[1]), hor: C(k[2]), sun: C(k[3]), I: k[4], lit: C(k[5]), shade: C(k[6]) }));
  const sky = { zen: C(0), hor: C(0), sun: C(0), lit: C(0), shade: C(0), I: 1 };
  const H = window.HIMMEL = { hour: 12, night: 0, dusk: 0, alt: 10, sunDir: V(0, .2, -1), lightDir: V(0, 1, 0), sky,
    pal: [C(0x2a6ab0), C(0x2fbf9a), C(0xffb050), C(0xff5a40)], whale: { on: false, pos: V(0, -500, 0), dir: V(1, 0, 0), pass: 0 },
    anchors: { gate: V(), tree: V(), robot: V() }, burst: () => {}, blitz: (x, z) => { strikeFrom = SU.uTime.value; strikeAt = strikeFrom + 6; SU.uStrike.value.set(x, 1, z); } };

  // one profile per set: what its sky holds, blended with the set's own presence. Keys 0..1; meer = deep water instead of air, rauch = warm
  // industrial smoke, mond = a moon behind that smoke, mystik = longer starry nights, sunrise and sunset stay
  const LUFT = { planet: 1, sterne: 1, polarlicht: 1, wolken: 1, wolkenmeer: 1, sternschnuppen: 1, blitze: 1, voegel: 1, laternen: 0, verkehr: 1, inseln: 1, meer: 0, rauch: 0, mond: 0, mystik: 0 };
  H.profil = {
    orbit: { planet: 0, sterne: 0, polarlicht: 0, wolken: 0, wolkenmeer: 0, sternschnuppen: 0, blitze: 0, voegel: 0, laternen: 0, verkehr: 1, inseln: 0 },   // the space deck brings its own sky (16y-orbit)
    flut: { planet: 0, sterne: 0, polarlicht: 0, wolken: 0, wolkenmeer: 0, sternschnuppen: 0, blitze: 0, voegel: 0, laternen: 0, verkehr: 0, inseln: 0, meer: 1 },
    club: { planet: 0, sterne: .3, polarlicht: 0, wolken: 0, sternschnuppen: 0, blitze: 0, voegel: 0, laternen: 0, verkehr: 0, inseln: 0 },
    maschinen: { planet: 0, sterne: .15, polarlicht: 0, sternschnuppen: 0, voegel: .4, verkehr: 0, wolkenmeer: 0, inseln: 0, rauch: 1, mond: 1 },
    dachgarten: { planet: 0, blitze: 0, laternen: 1 },
    trommeln: { sterne: 1.6, polarlicht: .35, wolken: .25, blitze: 0, voegel: 0, verkehr: 0, mystik: 1 },
  };
  const P0 = H.jetzt = { ...LUFT };
  function profil() {
    Object.assign(P0, LUFT);
    for (const n in H.profil) { const s = window.UMBAU?.sets?.[n], k = s?.fertig ? smooth(s.k, 0, 1) : 0, row = H.profil[n]; if (k > 0) for (const key in row) P0[key] += (row[key] - LUFT[key]) * k; }
  }
  // the water's light by the hour, from above: day turquoise, a low sun golden, night moon blue. 16u-flut reads window.FLUT_WASSER
  const WASSER = window.FLUT_WASSER = { oben: C(0), horizont: C(0), unten: C(0) };
  const TAGW = { oben: C(0x55c9d2), horizont: C(0x13708c), unten: C(0x03152b) }, GOLD = { oben: C(0xc9a862), horizont: C(0x2a5c66), unten: C(0x061428) }, MOND = { oben: C(0x1d427c), horizont: C(0x08193c), unten: C(0x020612) };
  function wasser(night, low) { for (const k in WASSER) WASSER[k].copy(TAGW[k]).lerp(GOLD[k], low).lerp(MOND[k], night); }

  function evalSky(h) {
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = smooth(h, a.h, b.h);
    for (const k of ['zen', 'hor', 'sun', 'lit', 'shade']) sky[k].copy(a[k]).lerp(b[k], f);
    sky.I = a.I + (b.I - a.I) * f;
  }
  // sun over 50.5° N on 29 December: up 8:20, 16° at noon (12:20), down 16:20; it rises front left and sets front right of the stage
  function sunAt(h) {
    const ha = (h - 12.333) / 4 * 58.4 * Math.PI / 180;
    const alt = Math.asin(clamp(-.306 + .584 * Math.cos(ha), -1, 1)), az = clamp((h - 12.333) / 4, -3, 3) * .96;
    H.alt = alt * 180 / Math.PI;
    H.sunDir.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
  }

  // ---------------------------------------------------------------- a tileable noise texture for clouds and ground
  function noiseTex() {
    const N = 512, d = new Uint8Array(N * N * 4);
    const lat = f => { const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rnd(); return (u, v) => {
      const x = u * f, y = v * f, xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const at = (i, j) => g[(j % f) * f + (i % f)];
      return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy; }; };
    const oct = [6, 12, 24, 48, 96].map(lat);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0, a = .5; for (const o of oct) { v += a * o(x / N, y / N); a *= .55; }
      d.set([v * 235, v * 235, v * 235, 255], (y * N + x) * 4);
    }
    const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }
  const NOISE = noiseTex();

  // ---------------------------------------------------------------- sky dome: gradient, sun, stars, aurora, high clouds
  const SU = { uZen: { value: sky.zen }, uHor: { value: sky.hor }, uSunC: { value: sky.sun }, uLit: { value: sky.lit }, uShade: { value: sky.shade },
    uSun: { value: H.sunDir }, uNight: { value: 0 }, uTime: { value: 0 }, uAur: { value: 0 }, uCalm: { value: 0 }, uN: { value: NOISE },
    uStadt: { value: 0 }, uCover: { value: 0 }, uSea: { value: 0 }, uStars: { value: 1 }, uMond: { value: 0 }, uTop: { value: WASSER.oben }, uMid: { value: WASSER.horizont }, uDeep: { value: WASSER.unten }, uStorm: { value: 0 }, uBolt: { value: 0 }, uStrike: { value: new THREE.Vector3(0, 0, 0) }, uLow: { value: 0 }, uBow: { value: 0 }, uMet: { value: 0 }, uAurA: { value: C(0x0ce673) }, uAurB: { value: C(0x4033cc) } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), new THREE.ShaderMaterial({
    uniforms: SU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uZen, uHor, uSunC, uLit, uShade, uSun; uniform float uNight, uTime, uAur, uCalm, uCover, uStorm, uBolt, uBow, uMet, uStadt, uLow, uSea, uStars, uMond; uniform vec3 uAurA, uAurB, uStrike, uTop, uMid, uDeep; uniform sampler2D uN; varying vec3 vP;
      float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      vec3 water(vec3 d){                                                                    // bright above, dark below, the far end lost in haze
        vec3 w = mix(uMid, uTop, smoothstep(0., .9, d.y));
        w = mix(w, uDeep, smoothstep(0., -.4, d.y));
        return w + uTop * pow(max(d.y, 0.), 8.) * .3;
      }
      void main(){
        vec3 d = normalize(vP); float y = max(d.y, 0.), s = max(dot(d, uSun), 0.);
        if (uSea > .999) { gl_FragColor = vec4(water(d), 1.); return; }                     // under water there is no sky to draw
        vec3 c = mix(uHor, uZen, pow(smoothstep(-.02, .62, y), .62));
        float day = 1. - uNight;
        c += uSunC * (pow(s, 8.)*.22 + pow(s, 90.)*.45) * day * (1. - y*.7);
        c += uSunC * pow(s, 3.) * exp(-y*9.) * .35 * day;                                    // the glowing band under a low sun
        c += uSunC * smoothstep(.99955, .99975, s) * 2.2 * step(-.015, d.y) * day;          // the disc
        // sunrise and sunset: a wide fire along the horizon, strongest under the sun, then rose, then violet
        c += uLow * (uSunC * (exp(-y*7.) * (.10 + .55*pow(s*.5 + .5, 6.)) + pow(s, 14.)*.35) + vec3(.55,.16,.30) * exp(-pow((y - .20)*6., 2.)) * (.10 + .22*pow(s*.5 + .5, 3.)));
        // long high clouds, lit from the sun's side
        if (d.y > 0.) {
          vec2 q = d.xz / (d.y + .12);
          float n = texture2D(uN, q*vec2(.045,.13) + vec2(uTime*.0015, 0.)).r*.7 + texture2D(uN, q*vec2(.13,.38) - vec2(uTime*.002, 0.)).r*.3;
          float m = smoothstep(.5 - uCover*.3, .78 - uCover*.2, n) * smoothstep(.015, .09, d.y) * smoothstep(.75 + uCover*.25, .25, d.y);
          c = mix(c, mix(uShade, uLit, .45 + .55*pow(s, 2.)) + uLow * uSunC * (.12 + .5*pow(s*.5 + .5, 5.)), m * .75 * (1. - uNight*.6));
        }
        if (uNight > .01) {
          vec3 g = d*260.; vec3 id = floor(g); float h = h13(id);
          float star = step(.982, h) * smoothstep(.45, .05, length(fract(g) - .5));
          c += mix(vec3(.6,.75,1.), vec3(1.,.85,.65), h13(id+4.)) * star * (.5 + .5*h13(id+9.)) * (.85 + .15*sin(uTime*1.3 + h*90.)) * uNight * smoothstep(0., .15, d.y) * 1.1 * uStars;
          float band = exp(-pow(dot(d, normalize(vec3(.6,.35,.72))) * 5., 2.));               // the milky way
          c += vec3(.05,.07,.13) * band * texture2D(uN, d.xy*1.7 + d.z).r * uNight * uStars;
          // aurora: two curtains above the horizon
          float a = atan(d.x, -d.z);
          for (int i = 0; i < 2; i++) {
            float fi = float(i);
            float base = .09 + fi*.09 + .07*sin(a*1.7 + uTime*.04 + fi*2.) + .12*(texture2D(uN, vec2(a*.16 + fi*.3, uTime*.004)).r - .5);
            float up = d.y - base;
            float curtain = smoothstep(-.015, .012, up) * exp(-max(up, 0.) * (6. - 2.5*uCalm));
            float rays = texture2D(uN, vec2(a*1.3 + fi*.5 + uTime*.006, .3 + fi*.2)).r;
            vec3 col = mix(uAurA, uAurB, smoothstep(0., .22, up));
            c += col * curtain * smoothstep(.3, .75, rays) * uAur * uNight * (.55 - fi*.15);
          }
        }
        if (uMond > .001) {                                                                  // the moon behind smoke: a soft disc, a wide warm halo
          float mc = max(dot(d, normalize(vec3(-.36,.21,-.9))), 0.), veil = .72 + .28*texture2D(uN, d.xy*5. + vec2(uTime*.004, 0.)).r;
          c = mix(c, vec3(1.,.9,.7) * (.82 + .3*texture2D(uN, d.xy*14.).r), smoothstep(.99895,.99918,mc) * veil * uMond);
          c += vec3(1.,.66,.36) * (pow(mc, 350.)*.22 + pow(mc, 40.)*.12) * uMond;
        }
        if (uStorm > .01) {                                                                  // a thunderhead far away, lit softly from inside
          float a1 = atan(d.x, -d.z), a2 = a1 + .75;
          float top = .34*exp(-a2*a2*2.2) + .11*(texture2D(uN, vec2(a2*.45, uTime*.003)).r - .5) + .05*(texture2D(uN, vec2(a2*1.9, d.y*2.)).r - .5);
          // a second bank on the other side of the wall
          float a3 = a1 - .95; top = max(top, .24*exp(-a3*a3*2.6) + .09*(texture2D(uN, vec2(a3*.5 + .4, uTime*.003)).r - .5) + .04*(texture2D(uN, vec2(a3*2.1, d.y*2.)).r - .5));
          float body = smoothstep(top + .012, top - .03, d.y) * smoothstep(1.3, .5, min(abs(a2), abs(a3) + .15)) * uStorm;
          float n2 = texture2D(uN, vec2(a2*.9, d.y*1.6 - uTime*.004)).r;
          vec3 sc = mix(uShade*.45, uShade*.9 + uSunC*.12, smoothstep(.35,.75,n2));
          // uStrike: x where, y how bright now, z which shape. The cloud glows from inside, the channel itself is a thin forked line down to the horizon
          float sx = a1 - uStrike.x, gl = uStrike.y;
          if (gl > .002) {
            sc += vec3(.5,.56,1.) * gl * exp(-pow(length(vec2(sx, (d.y - .15)*1.7))*4.2, 2.)) * (.25 + smoothstep(.3,.7,n2)) * .9;
            float yy = clamp(d.y / .17, 0., 1.);
            float path = (texture2D(uN, vec2(uStrike.z, d.y*1.1)).r - .5)*.16 + (texture2D(uN, vec2(uStrike.z + .31, d.y*5.)).r - .5)*.035;
            float fork = path + (1. - yy)*.09*sign(fract(uStrike.z*7.) - .5) + (texture2D(uN, vec2(uStrike.z + .67, d.y*4.)).r - .5)*.05*(1. - yy);
            float w = .0011, on = step(-.02, d.y) * smoothstep(.19, .15, d.y);
            float ln = w / (abs(sx - path) + w*.55) + .55 * w / (abs(sx - fork) + w*.8) * smoothstep(.62, .5, yy);
            sc += vec3(.75,.8,1.) * min(ln, 1.6) * on * gl * 1.5;
          }
          sc += vec3(.55,.6,1.) * uBolt * exp(-pow(length(vec2(a2 - .15, (d.y - .13)*2.))*3.2, 2.)) * smoothstep(.3,.7,n2) * .8;
          c = mix(c, sc, body);
        }
        if (uBow > .01 && d.y > -.03) {                                                      // a rainbow behind the stage
          float th = acos(clamp(dot(d, normalize(vec3(.12,-.42,-.9))), -1., 1.));
          float x = (th - .72) / .075;
          float m = smoothstep(0., .18, x) * smoothstep(1., .82, x);
          vec3 rb = clamp(vec3(smoothstep(.45,.8,x), 1. - abs(x - .5)*2.2, smoothstep(.55,.2,x)), 0., 1.);
          c += rb * m * uBow * .3;
          c += vec3(.12,.09,.16) * exp(-pow((th - .9)*40., 2.)) * uBow * .4;                 // the faint second bow
        }
        if (uMet > .01 && d.y > 0.) {                                                        // shooting stars
          vec2 q = vec2(atan(d.x, -d.z), d.y);
          for (int i = 0; i < 5; i++) {
            float fi = float(i), per = 2.3 + fi*.9, k = floor(uTime/per + fi*.37), u = fract(uTime/per + fi*.37);
            vec2 a0 = vec2((h13(vec3(k, fi, 1.)) - .5)*3.2, .28 + h13(vec3(k, fi, 2.))*.4), dir = normalize(vec2(h13(vec3(k, fi, 3.)) - .5, -.45));
            vec2 pq = q - a0 - dir*u*.55; float along = clamp(dot(pq, -dir), 0., .16), dist = length(pq + dir*along);
            c += vec3(.8,.9,1.) * exp(-dist*520.) * (1. - along/.16) * smoothstep(0., .15, u) * smoothstep(.8, .45, u) * uMet * 1.6;
          }
        }
        c = mix(c, mix(uHor, uShade, .35), smoothstep(0., -.12, d.y));                       // below the horizon: the haze over the clouds
        if (uStadt > .001) {                                                                 // a city far off: orange glow low on the horizon
          float az = atan(d.x, -d.z), lump = .55 + .45*texture2D(uN, vec2(az*.32, .37)).r;
          c += (vec3(.20,.075,.028)*exp(-abs(d.y + .015)*17.) + vec3(.05,.018,.045)*exp(-abs(d.y)*4.5)) * lump * uStadt;
        }
        if (uSea > .001) c = mix(c, water(d), uSea);
        gl_FragColor = vec4(c, 1.);
      }`
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  // ---------------------------------------------------------------- sea of clouds
  const sea = (() => {
    const geo = new THREE.PlaneGeometry(2800, 2800, 260, 260); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: SU, fog: false,
      vertexShader: `uniform sampler2D uN; uniform float uTime; varying vec3 vW;
        float ht(vec2 p){ return texture2D(uN, p/620. + vec2(uTime*.0012, uTime*.0004)).r*.72 + texture2D(uN, p/170. - vec2(uTime*.0022, 0.)).r*.28; }
        void main(){ vec4 w = modelMatrix*vec4(position,1.); float h = ht(w.xz); w.y += smoothstep(.3,.8,h)*34. - 14.; vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform sampler2D uN; uniform float uTime, uNight; uniform vec3 uHor, uLit, uShade, uSun, uSunC; varying vec3 vW;
        float ht(vec2 p){ return texture2D(uN, p/620. + vec2(uTime*.0012, uTime*.0004)).r*.62 + texture2D(uN, p/170. - vec2(uTime*.0022, 0.)).r*.26 + texture2D(uN, p/53. + vec2(uTime*.003)).r*.12; }
        void main(){
          float h = ht(vW.xz), h2 = ht(vW.xz + normalize(uSun.xz + 1e-4)*9.);
          float lit = clamp((h - h2)*5.5 + .42, 0., 1.);
          vec3 c = mix(uShade, uLit, lit*.85 + smoothstep(.45,.75,h)*.25);
          c *= .72 + .34*smoothstep(.25,.65,h);                                            // the valleys are darker
          vec3 v = normalize(vW - cameraPosition);
          c += uSunC * pow(max(dot(v, uSun), 0.), 10.) * .35 * (1. - uNight) * smoothstep(.35,.7,h);
          float far = smoothstep(180., 1250., length(vW.xz - cameraPosition.xz));
          gl_FragColor = vec4(mix(c, mix(uHor, uShade, .35), far), 1.);
        }`
    }));
    m.position.y = -78; m.frustumCulled = false; scene.add(m); return m;
  })();

  // ---------------------------------------------------------------- lights
  const hemi = new THREE.HemisphereLight(0xffffff, 0x404040, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 30, far: 230 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(10, 30, 80); scene.add(fill);   // the sun stands behind the stage: soft light from the front
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // the sky lights the materials too; rebuilt only when the hour has moved
  const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(dome.geometry, dome.material));
  let envRT = null, envHour = -99, envCl = 0, envSea = 0, envAt = -99, strikeAt = 8, strikeFrom = -99;
  function bakeEnv() { const rt = pmrem.fromScene(envScene, .02, 1, 4000); scene.environment = rt.texture; envRT?.dispose(); envRT = rt; envHour = H.hour; }

  // ---------------------------------------------------------------- what the sky world replaces or tames
  for (const p of ['03-sky', '08-asteroids', '09-skirmish', '09b-destroyers']) for (const o of PART_ADDED[p]?.scene || []) o.visible = false;
  for (const o of PART_ADDED['10-lights-show-camera'].scene) if (o.isHemisphereLight || o.isDirectionalLight) o.intensity = 0;
  SAT_GROUPS.length = 0; DESTROYERS.on = 0; DESTROYERS.attack = 0; LOGO.on = 0; LOGO.fade = 0; LOGO.g.visible = false;
  onSection = () => {}; setWord = () => {};                             // no invert strobe, no lettering on the booth
  booth.userData.ledMat.uniforms.uText.value = new THREE.Texture();

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a7464, roughness: .95, flatShading: true });
  const soil = new THREE.MeshStandardMaterial({ color: 0x4a3c2c, roughness: 1 });
  window.STOFF?.auf(rockMat, 'fels', { meter: 12, farbe: .35, staerke: .85, mischung: .65, normal: 1.4 });
  for (const o of PART_ADDED['08e-dance']?.scene || []) if (o.children[0]?.isMesh) window.STOFF?.auf(o.children[0].material, 'fels', { meter: 9, farbe: .35, hell: 3.5, normal: 1.4 });   // the dancers' rocks
  for (const o of island.children) if (o.isMesh && o.geometry.type === 'ConeGeometry') o.material = rockMat;
    else if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 30) o.material = soil;
  island.userData.rim.visible = false; island.userData.beam.visible = false;
  const water = [], vines = [];
  for (const o of PART_ADDED['07-world'].island) {
    if (o.isPoints) { o.material.blending = THREE.NormalBlending; o.material.size = .5; o.material.needsUpdate = true; water.push(o); }
    else if (o.isLine && !o.material.vertexColors) { o.material.color.set(0x3c5a30); vines.push(o); }
    else if (o.geometry?.type !== 'CircleGeometry') o.visible = false;   // spectrum crown, data band, comets, vine tips (the floor is 16r's plank deck)
  }
  let moon = null;
  const nachbarn = [];                                                  // floating islands far out: none under water
  for (const o of PART_ADDED['07-world'].scene) {
    if (o.userData.blinks) {                                             // the neighbour islands stay, without pads and lamps
      nachbarn.push(o);
      o.children.forEach((c, i) => { if (i === 0) c.material = rockMat; else if (i === 1) c.material = new THREE.MeshStandardMaterial({ color: 0x6d7a3a, roughness: 1 }); else c.visible = false; });
    } else if (o.isGroup && o.position.x === -650) moon = o;
    else o.visible = false;                                              // energy lines, rift particles, lightning
  }
  for (const c of stage.children) {
    if (c.userData.hover) c.visible = false;                             // the floating truss with its moving heads
    else if (c.isGroup && Math.abs(c.position.x) < .1 && c.position.y > 8) c.visible = false;   // the gyroscope
    else if (c.isGroup && Math.abs(c.position.x) > 11) c.traverse(o => { if (o.isMesh && o.geometry.parameters?.radius === 2.6) o.visible = false; if (o.isLineSegments) o.material.opacity = .15; });
    else if (c.isMesh && c.material === floorMat) c.material = new THREE.MeshStandardMaterial({ color: 0x6a5240, roughness: .75 });
  }
  for (const th of THRUSTERS) th.flame.visible = th.core.visible = th.ring.visible = false;
  for (const c of booth.children) if (c.geometry?.parameters?.width === 3.2) c.visible = false;   // holographic waveforms
  stage.userData.edges.material.transparent = booth.userData.edges.material.transparent = true;

  // Saturn stays as a pale daytime moon
  const MU = { uSun: SU.uSun, uSky: SU.uZen, uA: { value: .4 } };
  if (moon) {
    moon.position.set(-560, 370, -950); moon.scale.setScalar(.34);
    moon.children[0].material = new THREE.ShaderMaterial({ uniforms: MU, fog: false, transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vN, vP; void main(){ vN = normalize(mat3(modelMatrix)*normal); vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 uSun, uSky; uniform float uA; varying vec3 vN, vP;
        void main(){ float l = smoothstep(-.25, .8, dot(vN, normalize(vec3(-uSun.x, .35, .6))));
          float b = .5 + .22*sin(vP.y*.09) + .14*sin(vP.y*.23 + 1.7);
          gl_FragColor = vec4(mix(uSky, vec3(.82,.8,.78)*(.7+.5*b), l*.85+.1), uA); }` });
    moon.children[1].material.opacity = .35;
  }

  // ---------------------------------------------------------------- ground: winter meadow, a gravel path, a ring of warmth on the pulse
  const GU = { uSnow: { value: 0 }, uPuls: { value: 0 }, uR: { value: 0 }, uTime: SU.uTime, uBr: { value: 0 } };
  const meadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#5d6434'; g.fillRect(0, 0, 1024, 1024);
    const cols = ['#76703a', '#485628', '#8a7c46', '#566b30', '#9a9064'];
    for (let i = 0; i < 9000; i++) { g.fillStyle = cols[i % 5]; g.globalAlpha = rnd(.15, .55); g.beginPath(); g.ellipse(rnd(0, 1024), rnd(0, 1024), rnd(3, 16), rnd(2, 9), rnd(0, 3), 0, TAU); g.fill(); }
    g.globalAlpha = 1; const s = 1024 / 59.8;
    const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w * s; g.beginPath(); g.arc(512, 512, r * s, 0, TAU); g.stroke(); };
    ring(12.2, 2.8, '#8d7a63'); g.strokeStyle = '#8d7a63'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(512, 512 + 12 * s); g.quadraticCurveTo(512 - 6 * s, 512 + 20 * s, 512 - 15 * s, 512 + 26 * s); g.stroke();
    for (let i = 0; i < 2600; i++) { const a = rnd(0, TAU), r = (12.2 + rnd(-1.3, 1.3)) * s; g.fillStyle = i % 2 ? '#a9977c' : '#6c5c4a'; g.fillRect(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 4, 4); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const groundMat = new THREE.MeshStandardMaterial({ map: meadowTex, roughness: .95 });
  groundMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, GU);
    sh.vertexShader = 'varying vec2 vG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position.xy;');
    sh.fragmentShader = 'uniform float uPuls, uR, uBr, uSnow; varying vec2 vG;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.,.62,.22) * exp(-abs(length(vG) - uR)*.8) * uPuls;\n diffuseColor.rgb *= 1. + uBr;\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72,.78,.86), uSnow*(.55 + .25*sin(vG.x*.7)*sin(vG.y*.53)));'); };
  const ringGeo = new THREE.RingGeometry(13.6, 29.9, 128, 6), rp = ringGeo.attributes.position;   // inside it the floor plate of 16p-boden stays in the picture
  for (let i = 0; i < rp.count; i++) { const r = Math.hypot(rp.getX(i), rp.getY(i)); if (r < 13.7) { const a = Math.atan2(rp.getY(i), rp.getX(i)), k = (r + Math.sin(a * 9) * .5 + Math.sin(a * 23) * .3) / r; rp.setXY(i, rp.getX(i) * k, rp.getY(i) * k); } }
  const ground = new THREE.Mesh(ringGeo, groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = .03; ground.receiveShadow = true; island.add(ground);
  H.ground = ground; H.landPlants = [[ground, .03, 1.5]];   // what 16w lets sink while the sea set stands: [object, its height, how deep (0 = shrink)]

  // ---------------------------------------------------------------- grass, flowers and pines that move in time
  const WIND = { uTime: SU.uTime, uKick: { value: 0 } };
  const sway = (mat, amp) => { mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, WIND);
    sh.vertexShader = 'uniform float uTime, uKick;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz; float bend = position.y*position.y*${amp.toFixed(3)};
      float w = sin(uTime*1.3 + ip.x*.35 + ip.z*.22);
      transformed.x += bend*(w*.5 + uKick*sin(ip.x*.7 + ip.z*.5)*.9); transformed.z += bend*(cos(uTime*.9 + ip.z*.4)*.3 + uKick*.45);`); };
    return mat; };
  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), P = V(), S3 = V(), tint = C(0);
  const put = (im, i, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => { M4.compose(P.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz)), S3.set(sx, sy, sz)); im.setMatrixAt(i, M4); };
  const inst = (geo, mat, n, parent = island) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; parent.add(m); return m; };
  {
    // meadow: src/16w-wiese.js; trees: src/16t-baeume.js
    // rocks
    const rocks = inst(new THREE.DodecahedronGeometry(1, 0), rockMat, 40);
    for (let i = 0; i < 40; i++) { const a = rnd(0, TAU), r = i < 30 ? rnd(28, 29.6) : rnd(14, 24), s = rnd(.25, i < 30 ? 1.2 : .6); put(rocks, i, Math.cos(a) * r, s * .25, Math.sin(a) * r, s, s * .7, s, rnd(0, 6), rnd(0, 1)); }
    rocks.castShadow = rocks.receiveShadow = true;
  }

  // [16t] lamps: src/16t-baeume.js builds them and drives these four real lights
  const lampLights = H.lampLights = [];
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffa04a, 0, 26, 1.6); island.add(l); lampLights.push(l); }

  // one mesh per material: many small parts, few draw calls
  const bakeFn = (parent, parts, cast = true) => {
    const by = new Map();
    for (const [geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx] of parts) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      g.applyMatrix4(M4.compose(P.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz)), S3.set(sx, sy, sz)));
      if (!by.has(mat)) by.set(mat, []); by.get(mat).push(g);
    }
    for (const [mat, list] of by) {
      const out = new THREE.BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
        const a = new Float32Array(list.reduce((n, g) => n + g.attributes.position.count, 0) * size); let o = 0;
        for (const g of list) { if (g.attributes[name]) a.set(g.attributes[name].array, o); o += g.attributes.position.count * size; }
        out.setAttribute(name, new THREE.BufferAttribute(a, size));
      }
      const m = new THREE.Mesh(out, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m);
    }
  };
  // ---------------------------------------------------------------- the ordered models, with own geometry while they are missing
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
  const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const weld = g => { const parts = g.children.map(m => (m.updateMatrix(), [m.geometry.clone().applyMatrix4(m.matrix), m.material])); g.clear(); bakeFn(g, parts); return g; };
  const loader = new GLTFLoader(), glows = [];
  // size = the model's longest wanted side (axis 'y' = height, 'l' = length, turned onto z)
  function model(file, holder, fallback, size, axis, ready) {
    holder.add(fallback);
    loader.load('media/' + file, g => {
      const m = g.scene, box = new THREE.Box3().setFromObject(m), s = box.getSize(V()), c = box.getCenter(V()), wrap = new THREE.Group();
      m.position.set(-c.x, -box.min.y, -c.z); wrap.add(m);
      const k = size / (axis === 'y' ? s.y : Math.max(s.x, s.z));
      wrap.scale.setScalar(k); if (axis === 'l' && s.x > s.z) wrap.rotation.y = Math.PI / 2;
      m.traverse(o => { const n = o.geometry?.attributes.normal; if (!n) return;   // generated models carry a few zero normals: one such pixel is NaN, and the bloom blows it up to a black block
        for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > .5)) n.setXYZ(i, 0, 1, 0);
        for (const t of ['map', 'normalMap', 'emissiveMap', 'roughnessMap']) if (o.material[t]) renderer.initTexture(o.material[t]); });
      m.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.material.emissiveMap || o.material.emissive?.getHex()) glows.push(o.material); } });
      holder.remove(fallback); holder.add(wrap); ready?.(m);
    }, undefined, () => {});
  }
  // [16t] the big tree is part of the grove; only its place stays for the director
  H.anchors.tree.set(-23, 0, -11);
  // gardener robot
  const robot = new THREE.Group();
  {
    const g = new THREE.Group(), shell = std(0xd8b46a, { metalness: .5, roughness: .4 }), dk = std(0x3a3630);
    mesh(g, new THREE.CapsuleGeometry(.75, .7, 6, 14), shell, 0, 1.35, 0); mesh(g, new THREE.SphereGeometry(.55, 16, 12), shell, 0, 2.75, 0);
    for (const s of [-1, 1]) { mesh(g, new THREE.TorusGeometry(.32, .16, 8, 16), dk, s * .72, .46, 0).rotation.y = Math.PI / 2; mesh(g, new THREE.CapsuleGeometry(.13, .8, 4, 8), dk, s * .95, 1.45, .2).rotation.x = -.5;
      mesh(g, new THREE.SphereGeometry(.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8fe8ff }), s * .2, 2.8, .5); }
    mesh(g, new THREE.CylinderGeometry(.3, .22, .45, 10), std(0xa0523a), 0, 1.25, 1);
    mesh(g, new THREE.IcosahedronGeometry(.32, 0), std(0x5f9a3c, { flatShading: true }), 0, 1.68, 1);
    robot.position.set(20, 0, 16); island.add(robot); model('m3d_insel_robot.glb', robot, g, 3.4, 'y'); H.anchors.robot.copy(robot.position);
  }
  // whale. The model is one stiff piece (z -1 tail .. +1 head, y 0..1, pectoral fins out to x .73), so the vertex shader makes it swim: a stroke
  // runs from the chest to the flukes and grows on the way, the flukes tilt after it, the long fins row and feather, the spine bends into the turn.
  const uSwim = { value: 0 }, uTurn = { value: 0 }, uPower = { value: 1 };
  const SWIM = `uniform float uSwim, uTurn, uPower;
    vec3 swimPos(vec3 p){
      float side = p.x < 0. ? -1. : 1., back = clamp((.45 - p.z) / 1.45, 0., 1.);
      float fin = smoothstep(.24, .4, abs(p.x)) * smoothstep(-.3, -.12, p.z) * (1. - smoothstep(.3, .42, p.z)) * (1. - smoothstep(.42, .56, p.y));
      float out1 = max(0., abs(p.x) - .27), row = sin(uSwim * .5 - 1.1 - out1 * 1.6) * .5 * uPower, feather = cos(uSwim * .5 - 1.1 - out1 * 1.6) * .3 * uPower;
      p.y += fin * out1 * row * 1.5; p.x -= fin * side * out1 * (1. - cos(row)) * .8; p.z += fin * out1 * feather;                 // rowing, the tip follows late
      float ph = uSwim - back * 2.5;
      p.y += uPower * (sin(ph) * .27 * back * back + sin(uSwim + .5) * .022 * (1. - back));                                          // the stroke; the head nods against it
      float fl = smoothstep(-.7, -.98, p.z); p.y += uPower * fl * (p.z + .74) * sin(uSwim - 3.5) * -.55 - fl * p.x * p.x * sin(uSwim - 2.9) * .24 * uPower;   // flukes tilt and their tips bend back
      p.x += uTurn * (back * back - .12) * .5;
      return p; }`;
  const swims = m => m.traverse(o => { if (!o.isMesh) return; const patch = (mat, normals) => { const before = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh, r) => { before?.call(mat, sh, r); Object.assign(sh.uniforms, { uSwim, uTurn, uPower });
        sh.vertexShader = sh.vertexShader.replace('void main() {', SWIM + '\nvoid main() {').replace('#include <begin_vertex>', 'vec3 transformed = swimPos(position);');
        if (normals) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          { vec3 nn = normalize(objectNormal), t1 = normalize(cross(nn, abs(nn.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), t2 = cross(nn, t1), q0 = swimPos(position);
            objectNormal = normalize(cross(swimPos(position + t1 * .01) - q0, swimPos(position + t2 * .01) - q0)); if (dot(objectNormal, nn) < 0.) objectNormal = -objectNormal; }`); };
      mat.customProgramCacheKey = () => 'whale-swim' + normals; mat.needsUpdate = true; };
    patch(o.material, true); o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); patch(o.customDepthMaterial, false);
    o.frustumCulled = false; });
  const whale = new THREE.Group(), flukes = new THREE.Group(), whaleGlow = new THREE.MeshBasicMaterial({ color: 0x7fe8ff });
  {
    const g = new THREE.Group(), skin = std(0x4d6c8c, { roughness: .6, emissive: 0x0a1a30 }), belly = std(0xc8d4d8, { roughness: .7 });
    const prof = [[0, -15], [.6, -13.5], [1.4, -10], [2.9, -5], [4.1, 1], [4.3, 6], [3.6, 10.5], [2.2, 13.5], [0, 14.6]].map(p => new THREE.Vector2(p[0], p[1]));
    const body = new THREE.LatheGeometry(prof, 28); body.rotateX(Math.PI / 2); mesh(g, body, skin).scale.y = .86;
    const under = new THREE.LatheGeometry(prof, 28, -Math.PI / 2, Math.PI); under.rotateX(Math.PI / 2); mesh(g, under, belly).scale.set(.93, .9, .97);
    under.computeVertexNormals();
    const fin = (x, s) => { const f = mesh(g, new THREE.SphereGeometry(1, 16, 10), skin, x, -1.8, 4); f.scale.set(4.6, .35, 1.5); f.rotation.set(0, s * .45, -s * .35); };
    fin(5.6, 1); fin(-5.6, -1);
    for (const s of [-1, 1]) { const f = mesh(flukes, new THREE.SphereGeometry(1, 16, 10), skin, s * 2.6, 0, -1.4); f.scale.set(3.3, .28, 1.3); f.rotation.y = s * .5;
      mesh(g, new THREE.SphereGeometry(.32, 10, 8), new THREE.MeshBasicMaterial({ color: 0x0a0e14 }), s * 3.35, -.2, 10.2); }
    flukes.position.z = -14.5; g.add(flukes);
    for (const [s, a] of [[-1, .25], [-1, -.15], [1, .25], [1, -.15]]) {      // glowing lines along the flanks
      const pts = prof.slice(1, 8).map(p => V(s * Math.cos(a) * p.x * 1.015, Math.sin(a) * p.x * .875, p.y));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .07, 5), whaleGlow)); }
    const holder = new THREE.Group(); whale.add(holder); model('m3d_insel_whale.glb', holder, g, 31, 'l', swims);
    whale.visible = false; scene.add(whale);
  }

  // ---------------------------------------------------------------- birds, rising lanterns (the kites: 17a)
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x141a24, side: THREE.DoubleSide, transparent: true });
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .55, 0, 0, -.25, -1.5, 0, -.35, 0, 0, .55, 1.5, 0, -.35, 0, 0, -.25], 3));
  birdMat.onBeforeCompile = sh => { sh.uniforms.uTime = SU.uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n transformed.y += abs(position.x) * sin(uTime*7. + instanceMatrix[3].x*.6 + instanceMatrix[3].z*.4) * .42;'); };
  const BIRDS = 36, birds = inst(birdGeo, birdMat, BIRDS, scene), bp = [];
  for (let i = 0; i < BIRDS; i++) bp.push({ f: i % 3, back: rnd(0, 9), side: rnd(-6, 6), up: rnd(-2.5, 2.5), s: rnd(.55, 1) });

  // the drop releases paper lanterns from all around the island: the new thing on the one
  const SKY_N = 48, skyMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: true });
  const lg = new THREE.LatheGeometry([[.27, -.66], [.3, -.6], [.4, -.25], [.52, .2], [.5, .45], [.34, .62], [0, .68]].map(p => new THREE.Vector2(p[0], p[1])), 16);
  skyMat.side = THREE.DoubleSide;                                       // open below: the flame's glow shows inside
  skyMat.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vL;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL = position;');
    sh.fragmentShader = 'varying vec3 vL;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float up_ = smoothstep(-.6, .5, vL.y), rib_ = smoothstep(.0, .25, abs(sin(atan(vL.z, vL.x)*4.)));
      diffuseColor.rgb *= mix(vec3(1.7,1.35,.85), vec3(.55,.27,.14), up_) * (.74 + .26*rib_);
      if (vL.y < -.58 || (!gl_FrontFacing && vL.y < .1)) diffuseColor.rgb = vec3(1.8,1.3,.6);`); };
  const paper = inst(lg, skyMat, SKY_N, scene), lp = [];
  const lcols = [0xff9a3c, 0xffc05a, 0xff6a3a, 0xffe0a0];
  for (let i = 0; i < SKY_N; i++) { const a = rnd(0, TAU), r = rnd(30, 60); lp.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: rnd(-12, 2), v: rnd(3, 6.5), d: rnd(0, 2.5), ph: rnd(0, TAU) }); paper.setColorAt(i, tint.set(lcols[i % 4])); }
  let burstAt = -1e9; paper.visible = false;
  H.burst = () => { if (SU.uTime.value - burstAt > 20) burstAt = SU.uTime.value; };

  // ---------------------------------------------------------------- weather: another one with every chapter (?wetter=<name> holds one)
  const flakes = (() => {
    const N = 7000, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([rnd(-70, 70), rnd(0, 60), rnd(-70, 70)], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.PointsMaterial({ map: DOT, size: .42, color: 0xe8f0ff, transparent: true, depthWrite: false });
    m.onBeforeCompile = sh => { sh.uniforms.uTime = SU.uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed.y = mod(position.y - uTime*(2.2 + fract(position.x*.37)*1.6), 60.) - 8.;\n transformed.x += sin(uTime*.7 + position.z)*1.2; transformed.z += cos(uTime*.5 + position.x)*1.2;'); };
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.visible = false; scene.add(p); return p;
  })();
  //            cover  haze    sea   seaDark snow storm bow met  sun  grey
  const WX = {
    klar:       { cover: 0,   fog: .0017, sea: -82, dark: 0,   snow: 0, storm: 0, bow: 0, met: 0, sun: 1,   grey: 0 },
    dunst:      { cover: .6,  fog: .0036, sea: -48, dark: 0,   snow: 0, storm: 0, bow: 0, met: 0, sun: .85, grey: .15 },
    schnee:     { cover: 1,   fog: .006,  sea: -66, dark: .12, snow: 1, storm: 0, bow: 0, met: 0, sun: .5,  grey: .6 },
    sturm:      { cover: .55, fog: .0025, sea: -58, dark: .45, snow: 0, storm: 1, bow: 0, met: 0, sun: .75, grey: .2 },
    regenbogen: { cover: .25, fog: .003,  sea: -70, dark: 0,   snow: 0, storm: 0, bow: 1, met: 0, sun: 1.1, grey: 0 },
    meteore:    { cover: 0,   fog: .0012, sea: -100, dark: .2, snow: 0, storm: 0, bow: 0, met: 1, sun: 1,   grey: 0 },
  };
  const ORDER = ['klar', 'regenbogen', 'dunst', 'meteore', 'sturm'], wx = { ...WX.klar };
  let wxName = 'klar', wxKap = null, wxN = Math.floor(Date.now() / 1.8e6);
  function weather(dt, night) {
    const id = STREAM.st?.kapitel?.id;
    if (id !== wxKap) { wxN += wxKap === null ? 0 : 1; wxKap = id; }
    let n = Q.get('wetter') || ORDER[wxN % ORDER.length];
    if (n === 'regenbogen' && night > .4) n = 'meteore';                    // no rainbow at night
    wxName = WX[n] ? n : 'klar';
    const f = wxKap === null || Q.has('wetter') ? 1 : 1 - Math.exp(-dt * .22);
    for (const k in wx) wx[k] += (WX[wxName][k] - wx[k]) * f;
  }
  const grey = C(0), F = () => window.UMBAU?.farben;
  const RAUCH = { zen: C(0x241612), hor: C(0x7c3e1e), lit: C(0xa45c30), shade: C(0x24140f), sun: C(0xff9448) },
    MYSTIK = { zen: C(0x070a24), hor: C(0x2c1e54), lit: C(0x3a3068), shade: C(0x0c0a22), sun: C(0x8ea0ea) };

  // shadows for what stands on the island; materials learn about the shadow map
  const casters = o => o.traverse(m => { if (!m.isMesh || !m.material?.isMeshStandardMaterial) return; m.receiveShadow = true; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius > .55) m.castShadow = true; });
  casters(stage);
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });

  // ---------------------------------------------------------------- every frame
  const baseN = scene.children.length, moonDir = V(-.45, .55, .5).normalize(), white = C(0xffffff), tmpC = C(0), lampC = C(0xffb45c), tmp = V(), ahead = V();
  let djDone = false, calm = 0, kick = 0, walStart = null, swimBar = null;
  const WAL_EVERY = 240, WAL_TIME = 80;
  const whaleAt = (u, side, out) => out.set(side * (-150 + 300 * u), 17 + Math.sin(u * Math.PI * 3) * 4, -44 + Math.pow(Math.abs(u - .5) * 2, 2) * 40);
  updaters.push((t, dt) => {
    const h = H.hour = readHour(); SU.uTime.value = t;
    profil(); const my = P0.mystik, hw = clamp(12.333 + (h - 12.333) * (1 + .35 * my), 0, 24);   // drum circle: the sun rises later and sets earlier
    evalSky(hw); sunAt(hw);
    // the club set is a night of its own, whatever the hour: cl = its presence
    const clubSet = window.UMBAU?.sets?.club, cl = clubSet?.fertig ? smooth(clubSet.k, 0, 1) : 0; SU.uStadt.value = cl;
    const sk = P0.meer, rk = P0.rauch;
    const night = H.night = Math.max(cl, 1 - smooth(H.alt, -9, -1)), dusk = H.dusk = Math.max(cl, 1 - smooth(H.alt, -1, 5));
    const art = STREAM.art || 'lauf', drop = A.section === 'drop';
    calm += ((art === 'break' ? 1 : 0) - calm) * (1 - Math.exp(-dt * .6));
    kick += ((art === 'break' ? 0 : STREAM.puls) - kick) * (1 - Math.exp(-dt * 6));   // only the lanterns answer the beat
    const breath = .5 - .5 * Math.cos(STREAM.bar() / 16 * TAU);                          // everything else: one breath in 16 bars
    // a break darkens and widens the sky a little; a chapter shifts its colour
    weather(dt, night); H.wetter = wxName;
    // the chapter's colours tint sky, clouds and aurora; grey weather washes them out
    const low = smooth(H.alt, -7, -1) * (1 - smooth(H.alt, 5, 11)), ownC = 1 - low * .9; SU.uLow.value = low * (1 - cl);   // a low sun keeps its own colours
    const f = F();
    if (f) { sky.hor.lerp(tmpC.copy(f.a).multiplyScalar(.75 - night * .65), .2 * ownC); sky.zen.lerp(tmpC.copy(f.b).multiplyScalar(.45 - night * .38), .2 * ownC); sky.lit.lerp(tmpC.copy(f.c).multiplyScalar(1 - night * .75), .22 * ownC);
      SU.uAurA.value.copy(f.a); SU.uAurB.value.copy(f.b); }
    grey.setScalar(.36 * (1 - night) + .02); sky.zen.lerp(grey, wx.grey * .6 * ownC); sky.hor.lerp(grey, wx.grey * .35 * ownC);
    sky.lit.multiplyScalar(1 - wx.dark); sky.shade.multiplyScalar(1 - wx.dark * .6);
    sky.zen.multiplyScalar(1 - calm * .3); sky.hor.multiplyScalar(1 - calm * .12);
    // a far thunderstorm belongs to every evening; it stays behind the wall, the island keeps its weather
    const abend = h > 15.6 ? smooth(h, 15.6, 16.6) : 1 - smooth(h, 1.5, 4.5), fern = Math.max(wx.storm, abend * .95);
    SU.uCover.value = wx.cover; SU.uStorm.value = fern; SU.uBow.value = wx.bow * (1 - night); SU.uMet.value = wx.met * night;
    // one soft swell of light inside the storm every eleven seconds, on for more than a second: no flicker
    const bu = (t % 11.3) / 1.6; SU.uBolt.value = bu < 1 ? Math.pow(Math.sin(bu * Math.PI), 2) * .4 : 0;
    // one strike every 5 to 11 s, on a half bar: up in 60 ms, then one long fade. Never two in a row, small in the picture
    if (t > strikeAt) { strikeFrom = t; const side = Math.random() < .55 ? -.75 : .95; SU.uStrike.value.set(side + rnd(-.4, .4), 0, Math.random()); strikeAt = t + rnd(5, 11); }
    const sa = t - strikeFrom; SU.uStrike.value.y = sa < 1.4 ? smooth(sa, 0, .06) * Math.exp(-sa * 3.4) * (1 - night * .25) : 0;
    if (cl > 0) {
      sky.zen.lerp(tmpC.set(0x010207), cl); sky.hor.lerp(tmpC.set(0x0b0a14), cl); sky.lit.lerp(tmpC.set(0x1a1420), cl); sky.shade.lerp(tmpC.set(0x05050a), cl); sky.sun.lerp(tmpC.set(0x6a7ab0), cl);
      SU.uCover.value *= 1 - cl; SU.uStorm.value = Math.max(SU.uStorm.value * (1 - cl), cl * .9); SU.uBow.value *= 1 - cl; SU.uMet.value *= 1 - cl; SU.uBolt.value *= 1 - cl; }
    if (rk > 0) { const dim = 1 - night * .78; for (const k in RAUCH) sky[k].lerp(tmpC.copy(RAUCH[k]).multiplyScalar(dim), .93 * rk); SU.uCover.value = Math.max(SU.uCover.value, .85 * rk); }
    if (my > 0) for (const k in MYSTIK) sky[k].lerp(MYSTIK[k], my * (.15 + .75 * night));
    wasser(night, low); SU.uSea.value = sk;
    if (sk > 0) {                                                        // under water: every colour the sky hands on comes from the water
      sky.zen.lerp(WASSER.oben, sk); sky.hor.lerp(WASSER.horizont, sk); sky.shade.lerp(WASSER.unten, sk); sky.lit.lerp(WASSER.oben, sk); }
    SU.uCover.value *= P0.wolken; SU.uStorm.value *= P0.blitze; SU.uStrike.value.y *= P0.blitze; SU.uBolt.value *= P0.blitze; SU.uBow.value *= P0.wolken; SU.uMet.value *= P0.sternschnuppen;
    sea.position.y = wx.sea - (1 - P0.wolkenmeer) * 220; sea.visible = P0.wolkenmeer > .02;
    for (const o of nachbarn) o.visible = P0.inseln > .5;
    SU.uStars.value = P0.sterne; SU.uMond.value = P0.mond;
    H.snow = wx.snow * (1 - cl) * (1 - sk); GU.uSnow.value = wx.snow * (1 - sk); flakes.visible = H.snow > .03; flakes.material.opacity = H.snow * .85;
    SU.uNight.value = night; SU.uCalm.value = calm; SU.uAur.value = (.55 + calm * .4 + (drop ? .5 : 0)) * (1 - cl) * P0.polarlicht;
    dome.position.copy(camera.position);
    if ((Math.abs(h - envHour) > .08 && t - envAt > 7) || Math.abs(cl - envCl) > .98 || Math.abs(sk + my * 3 + rk * 5 - envSea) > .9) { envCl = cl; envSea = sk + my * 3 + rk * 5; envAt = t; bakeEnv(); }

    // sun by day, moon by night; below 3° the light stays put so shadows do not grow without end
    const moonlit = 1 - smooth(H.alt, -6, -1);
    if (moonlit > .5) H.lightDir.copy(moonDir);
    else H.lightDir.copy(H.sunDir).setY(Math.max(H.sunDir.y, .09)).normalize();
    sun.position.copy(H.lightDir).multiplyScalar(120);
    sun.color.copy(sky.sun); sun.intensity = sky.I * wx.sun * (moonlit > .5 ? (moonlit - .5) * 2 : 1 - moonlit * 2) * (1 - calm * .25);
    hemi.color.copy(sky.zen).lerp(sky.hor, .5).lerp(white, .15); hemi.groundColor.copy(sky.shade).multiplyScalar(.7); hemi.intensity = 1.25 + night * .6;
    fill.color.copy(sky.hor).lerp(white, .35); fill.intensity = .55 - night * .25;
    sun.intensity *= 1 - cl * .65; hemi.intensity *= 1 - cl * .5; fill.intensity *= 1 - cl * .6;
    if (sk > 0) {                                                        // light falls from above through water: the same hour, tinted and dimmed
      const o = WASSER.oben; tmpC.copy(o).multiplyScalar(1 / Math.max(o.r, o.g, o.b, .01));
      sun.color.lerp(tmpC, .65 * sk); sun.intensity *= 1 - .3 * sk; fill.color.lerp(tmpC, .5 * sk);
      hemi.color.lerp(tmpC, .6 * sk); hemi.groundColor.lerp(WASSER.horizont, .5 * sk); }
    sun.intensity *= 1 - .4 * my * night;
    scene.environmentIntensity = .35;
    scene.fog.color.copy(sky.hor).lerp(sky.shade, .4).lerp(WASSER.horizont, sk); scene.fog.density = wx.fog + (.0036 - wx.fog) * sk + .0016 * rk;
    renderer.toneMappingExposure = .92 + night * .12;
    bloom.strength = .08 + dusk * .14 + night * .06 + cl * .1; bloom.threshold = 1.2 - dusk * .15; bloom.radius = .4;

    // what the stage parts set every frame, set again here
    pulseA.intensity = pulseB.intensity = (4 + breath * 6) * dusk; screenGlow.intensity = 3 + dusk * 14;
    djSpot.intensity = 15 + dusk * 60;
    stage.userData.edges.material.color.setHSL(.09, .9, .55); stage.userData.edges.material.opacity = .1 + dusk * (.25 + breath * .2);
    booth.userData.edges.material.opacity = .15 + dusk * .7; booth.userData.glow.material.opacity = dusk * (.12 + breath * .08);
    island.userData.veinMat.color.setRGB(1, .42, .08).multiplyScalar(.12 + dusk * (.35 + breath * .25));
    for (const w of water) { w.material.color.copy(sky.lit).lerp(white, .3); w.visible = cl < .3 && sk < .5; }
    for (const v of vines) v.visible = cl < .3;
    for (let i = baseN; i < scene.children.length; i++) { const o = scene.children[i]; if (o.geometry?.parameters?.radius === 1 && o.geometry.type === 'TorusGeometry') o.visible = false; }   // the speakers' shockwave rings
    screenUniforms.uInvert.value = 0; boothGame = -1; BOOTH.start = A.beatCount;
    if (moon) { MU.uA.value = (.38 + night * .57) * P0.planet; moon.visible = P0.planet > .02; }
    if (!djDone && DJ.model) { djDone = true; casters(DJ.model); DJ.model.traverse(o => { if (o.isMesh) o.material.needsUpdate = true; }); }

    // the island breathes
    WIND.uKick.value = breath * .3;
    GU.uPuls.value = 0; GU.uBr.value = night * .1;
    for (const m of glows) m.emissiveIntensity = .25 + dusk * (.9 + breath * .3);
    whaleGlow.color.setRGB(.35, .8, 1).multiplyScalar(.45 + dusk * 1.1 + breath * .3);
    robot.position.x = 20 + Math.sin(t * .11) * 2.5; robot.position.z = 16 + Math.cos(t * .07) * 3; robot.position.y = 0; robot.rotation.y = Math.sin(t * .09) - .5;

    // birds in three loose flocks, they go to sleep at night
    birdMat.opacity = (1 - night) * (1 - wx.snow) * P0.voegel; birds.visible = birdMat.opacity > .02;
    for (let i = 0; i < BIRDS; i++) {
      const b = bp[i], R = 52 + b.f * 21 + b.side, a = t * (.075 - b.f * .013) * (b.f === 1 ? -1 : 1) + b.f * 2.1 - b.back * .022 * (b.f === 1 ? -1 : 1);
      put(birds, i, Math.cos(a) * R, 9 + b.f * 9 + b.up + Math.sin(t * .2 + b.f) * 5, Math.sin(a) * R, b.s, b.s, b.s, b.f === 1 ? Math.PI - a + Math.PI : -a);
    }
    birds.instanceMatrix.needsUpdate = true;
    // released lanterns
    const age = t - burstAt, twi = smooth(H.alt, -11, -6) * (1 - smooth(H.alt, 4, 8)); paper.visible = age < 28 && P0.laternen > .5 && twi > .02;
    if (paper.visible) {
      for (let i = 0; i < SKY_N; i++) { const l = lp[i], u = Math.max(0, age - l.d), x = l.x + Math.sin(u * .5 + l.ph) * 1.8, y = l.y + u * l.v, z = l.z + Math.cos(u * .4 + l.ph) * 1.8,
          s = clamp(u * 1.5, 0, 1) * clamp((27 - age) / 4, 0, 1) * .9 * twi * smooth(Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z), 24, 38);   // close to the camera it dissolves
        put(paper, i, x, y, z, s, s, s, l.ph); }
      paper.instanceMatrix.needsUpdate = true; skyMat.color.copy(white).multiplyScalar(.75 + dusk * .7);
    }
    // the whale: every four minutes one slow pass between the island and the wall
    if (walStart === null) walStart = t + (Q.has('wal') ? -WAL_TIME * .38 : 50);
    const since = t - walStart, n = Math.floor(since / WAL_EVERY), u = (since - n * WAL_EVERY) / WAL_TIME, w = H.whale;
    w.on = whale.visible = since >= 0 && u < 1 && cl < .3; w.pass = n; w.in = since < 0 ? -since : WAL_EVERY - (since - n * WAL_EVERY);   // seconds to the next pass: 17a keeps out of its way
    if (w.on) {
      const side = n % 2 ? -1 : 1;
      whaleAt(u, side, w.pos); whaleAt(u + .01, side, ahead); w.dir.subVectors(ahead, w.pos).normalize();
      whale.position.copy(w.pos); whale.lookAt(tmp.copy(w.pos).add(w.dir));
      whale.rotateZ(Math.sin(t * .3) * .08); whale.rotateX(Math.sin(t * .8) * .05); flukes.rotation.x = Math.sin(t * 1.5) * .35;
      // one stroke every two bars, stronger while it climbs, a glide while it sinks; it rolls and bends into its curve
      const b = STREAM.bar(), climb = w.dir.y; if (swimBar !== null) uSwim.value += clamp(b - swimBar, 0, .2) * Math.PI; swimBar = b;
      uPower.value += (clamp(.85 + climb * 2.2, .45, 1.25) - uPower.value) * (1 - Math.exp(-dt * .8));
      const bend = clamp((w.dir.z * side) * .9, -.5, .5) * side; uTurn.value += (bend - uTurn.value) * (1 - Math.exp(-dt * .5));
      whale.rotateX(Math.sin(uSwim.value - .6) * .045 * uPower.value); whale.rotateZ(-uTurn.value * .5);
    }
    // palette for the wall: it takes the colours of the hour
    H.pal[0].copy(sky.zen).multiplyScalar(1 + night * 4); H.pal[1].copy(sky.hor).multiplyScalar(1 + night * 3); H.pal[2].copy(sky.sun);
    H.pal[3].set(night > .5 ? 0x30e0a0 : 0xff5a38);
  });

  // ---------------------------------------------------------------- details the eye finds when it stays
  const canvasTex = (w, h, draw, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };
  const grain = (g, w, h, base) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.strokeStyle = `rgba(${rnd() > .55 ? '255,214,160' : '30,14,4'},${rnd(.03, .16)})`; g.lineWidth = rnd(.6, 2.4); const y = rnd(0, h), x = rnd(-w * .3, w), l = rnd(w * .2, w);
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + rnd(-5, 5), x + l * .7, y + rnd(-5, 5), x + l, y + rnd(-3, 3)); g.stroke(); } };
  const walnutT = canvasTex(512, 512, (g, w, h) => grain(g, w, h, '#5a3822'), .45, .45);
  const walnut = std(0xffffff, { map: walnutT, bumpMap: walnutT, bumpScale: .6, roughness: .42 });
  const slatT = canvasTex(1024, 512, (g, w, h) => { grain(g, w, h, '#7a5030');
    for (let x = 0; x < w; x += 40) { const s = g.createLinearGradient(x, 0, x + 40, 0); s.addColorStop(0, 'rgba(0,0,0,.85)'); s.addColorStop(.18, 'rgba(0,0,0,.1)'); s.addColorStop(.55, 'rgba(255,220,170,.18)'); s.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = s; g.fillRect(x, 0, 40, h); } });
  const slats = std(0xffffff, { map: slatT, bumpMap: slatT, bumpScale: 2.5, roughness: .5, emissive: 0xff9a40, emissiveIntensity: 0,
    emissiveMap: canvasTex(8, 256, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ffc070'); s.addColorStop(.28, '#3a1c08'); s.addColorStop(.6, '#000'); g.fillStyle = s; g.fillRect(0, 0, w, h); }) });
  const brushT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#b8b4ac'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '40,36,30'},${rnd(.04, .14)})`; g.fillRect(rnd(-80, w), rnd(0, h), rnd(30, 220), 1); } });
  const steel = std(0xffffff, { map: brushT, roughnessMap: brushT, metalness: .8, roughness: .55 });
  const brass = std(0xc89a50, { metalness: .85, roughness: .34 }), rubber = std(0x14120f, { roughness: .85 }), clay = std(0xb05c38, { roughness: .9 }),
    leaf = std(0x4f7d32, { roughness: .7, side: THREE.DoubleSide }), china = std(0xe8e0d0, { roughness: .22 }), coffee = std(0x2a1408, { roughness: .12 }),
    leather = std(0x6a3420, { roughness: .6 }), bulb = new THREE.MeshBasicMaterial({ color: 0x665544 });
  // soft contact shadows under what stands
  const blobT = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(.55, 'rgba(0,0,0,.4)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const blob = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false });
  const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);

  // the booth: walnut and brushed steel instead of neon and a spectrum wall
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
  const tube = (pts, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 6);
  const gone = o => o && o.layers.disableAll();
  const bk = booth.children, ledM = booth.userData.ledMat, front = bk.find(o => o.material === ledM), top = 3.61;
  bk[0].material = walnut; if (front) front.material = slats;
  gone(booth.userData.edges); gone(booth.userData.strip); gone(booth.userData.glow);
  const vinylT = canvasTex(512, 512, g => { g.fillStyle = '#141113'; g.fillRect(0, 0, 512, 512);
    for (let r = 92; r < 250; r += 3) { g.strokeStyle = `rgba(255,240,225,${r % 33 < 3 ? .2 : rnd(.02, .09)})`; g.lineWidth = 1; g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); }
    g.fillStyle = '#c8542e'; g.beginPath(); g.arc(256, 256, 84, 0, TAU); g.fill(); g.fillStyle = '#f0d9a8'; g.beginPath(); g.arc(256, 256, 58, -.5, 2.2); g.arc(256, 256, 34, 2.2, -.5, true); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(256, 256, 8, 0, TAU); g.fill(); });
  const vinyl = std(0xffffff, { map: vinylT, roughness: .28, metalness: .25 });
  const sheenT = canvasTex(256, 256, g => { for (const a of [-.9, 2.25]) for (let i = 0; i < 24; i++) { g.fillStyle = 'rgba(255,205,140,.022)'; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 122, a - i * .016, a + i * .016); g.fill(); } });
  const sheen = new THREE.MeshBasicMaterial({ map: sheenT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const parts = [];
  for (const d of decks) { d.children[0].material = [steel, vinyl, steel]; const dk = d.parent;
    for (const c of dk.children) if (c.geometry?.type === 'RingGeometry') gone(c);
    parts.push([new THREE.TorusGeometry(.86, .035, 8, 64), steel, dk.position.x, top + .25, .05, Math.PI / 2]);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(.77, 48), sheen); sh.rotation.x = -Math.PI / 2; sh.position.set(0, .302, .2); dk.add(sh);
    const x = dk.position.x;
    parts.push([cyl(.16, .18, .12), steel, x + .82, top + .28, -.55], [tube([[x + .82, top + .42, -.55], [x + .78, top + .43, -.1], [x + .55, top + .38, .28]], .025), steel],
      [box(.09, .06, .2), rubber, x + .53, top + .36, .32, 0, .6, 0], [cyl(.07, .07, .14, 12), brass, x + .84, top + .32, -.74], [cyl(.045, .045, .2, 10), steel, x - .86, top + .32, .7]);
  }
  for (const k of boothFx.knobs) k.knob.material = steel;
  // rails, corner fittings (no plate in the middle: the DJ's keyboard lies there, 16q-pult-modern)
  parts.push([box(6.75, .09, .09), brass, 0, 3.36, 1.2], [box(6.75, .07, .07), brass, 0, .14, .78]);
  for (const sx of [-1, 1]) { parts.push([box(.16, 3.5, .16), brass, sx * 3.34, 1.77, -1.14]);
    for (const y of [.5, 1.3, 2.1, 2.9]) parts.push([new THREE.SphereGeometry(.06, 8, 6), brass, sx * 3.4, y, .72 + y * .14]); }
  // cables: from the decks and the mixer over the back edge down to the planks
  for (const [x0, x1, c] of [[-2.6, -3.6, rubber], [-1.5, -.9, leather], [-.4, -.2, rubber], [.35, 1.1, rubber], [1.6, 2.9, leather], [2.7, 3.9, rubber]])
    parts.push([tube([[x0, top + .16, -1.0], [x0, top + .14, -1.25], [(x0 + x1) / 2 + rnd(-.3, .3), 1.6, -1.45 - rnd(0, .25)], [x1, .08, -1.7], [x1 + rnd(-.8, .8), .06, -2.9]], .038, 40), c]);
  // side tables: a plant and a cup on the left, headphones and a lamp on the right
  for (const sx of [-1, 1]) { parts.push([box(1.5, .14, 1.7), walnut, sx * 4.25, 3.16, -.1]);
    for (const [ax, az] of [[-.6, -.7], [.6, -.7], [-.6, .7], [.6, .7]]) parts.push([cyl(.05, .07, 3.1, 8), steel, sx * 4.25 + ax, 1.55, -.1 + az, az * .05, 0, -ax * .05]);
    parts.push([flat, blob, sx * 4.25, .03, -.1, 0, 0, 0, 2.6, 1, 2.8]); }
  const pot = (x, y, z, s, n) => { const green = [], at = y + .45 * s, tuft = new THREE.Group(); parts.push([cyl(.34, .24, .5, 16), clay, x, y + .25 * s, z, 0, 0, 0, s], [new THREE.TorusGeometry(.34, .045, 8, 20), clay, x, y + .5 * s, z, Math.PI / 2, 0, 0, s], [cyl(.31, .31, .03), soil, x, y + .49 * s, z, 0, 0, 0, s]);
    for (let i = 0; i < n; i++) { const a = i * 2.4, up = rnd(.25, 1.15), r = rnd(.1, .55) * s; green.push([new THREE.SphereGeometry(.2, 8, 6), leaf, x + Math.cos(a) * r, y + (.55 + up * .65) * s, z + Math.sin(a) * r, rnd(-.6, .6), a, rnd(-.8, .8), s, s * .14, s * .55],
      [tube([[x, y + .45 * s, z], [x + Math.cos(a) * r * .5, y + (.55 + up * .5) * s, z + Math.sin(a) * r * .5], [x + Math.cos(a) * r, y + (.55 + up * .65) * s, z + Math.sin(a) * r]], .012, 6), leaf]); }
    const inner = new THREE.Group(); inner.position.set(-x, -at, -z); tuft.position.set(x, at, z); tuft.add(inner); booth.add(tuft); bakeFn(inner, green); H.landPlants.push([tuft, at, 0]); };
  pot(-4.55, 3.23, -.45, 1.15, 26); pot(5.4, 0, .9, 1.5, 34); pot(-5.5, 0, -1.2, 1.2, 24);
  parts.push([cyl(.2, .16, .36, 20), china, -3.85, 3.41, .35], [new THREE.TorusGeometry(.11, .032, 8, 16), china, -3.64, 3.42, .35], [cyl(.175, .175, .01), coffee, -3.85, 3.595, .35], [cyl(.3, .26, .035), china, -3.85, 3.245, .35],
    [new THREE.TorusGeometry(.42, .055, 8, 24, Math.PI), leather, 3.95, 3.3, .2, -1.35, .5, 0], [cyl(.22, .22, .16), rubber, 3.54, 3.31, .42, 0, .5, 0], [cyl(.22, .22, .16), rubber, 4.3, 3.31, .0, 0, .5, 0],
    [cyl(.26, .3, .06), brass, 4.7, 3.26, -.8], [tube([[4.7, 3.26, -.8], [4.8, 4.3, -1.0], [4.4, 4.75, -1.05], [3.85, 4.6, -.98]], .03), brass], [new THREE.ConeGeometry(.27, .34, 18, 1, true), brass, 3.75, 4.5, -.96, 0, 0, -.55], [new THREE.SphereGeometry(.11, 10, 8), bulb, 3.72, 4.4, -.96]);
  parts.push([flat, blob, 0, .025, .1, 0, 0, 0, 9.4, 1, 4.8]);
  bakeFn(booth, parts);
  const deskLamp = new THREE.PointLight(0xffa858, 0, 9, 1.5); deskLamp.position.set(2.9, 4.6, .3); booth.add(deskLamp);
  // steam over the cup, slow
  const steam = [];
  for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: 0xfff4e8, transparent: true, depthWrite: false })); booth.add(s); steam.push(s); }

  // the edge of the island: grass hanging over, moss, roots and boulders underneath
  {
    const moss = inst(new THREE.IcosahedronGeometry(1, 1), std(0xffffff, { roughness: 1, flatShading: true }), 420);
    for (let i = 0; i < 420; i++) { const a = rnd(0, TAU), d = Math.pow(rnd(), 2), r = 30 - d * 4.5 + rnd(-.3, .3), s = rnd(.25, 1);
      put(moss, i, Math.cos(a) * r, -.2 - d * 6.5, Math.sin(a) * r, s, s * .45, s, rnd(0, 6), rnd(-.3, .3));
      moss.setColorAt(i, tint.set([0x4d6a2a, 0x62803a, 0x3c5a2c, 0x7a7a34][i % 4]).multiplyScalar(rnd(.75, 1.2))); }
    const stoneT = canvasTex(256, 256, g => { g.fillStyle = '#8a7a6c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '230,215,195' : '35,25,20'},${rnd(.08, .35)})`; g.fillRect(rnd(0, 256), rnd(0, 256), rnd(1, 9), rnd(1, 4)); } });
    const wet = std(0xffffff, { map: stoneT, bumpMap: stoneT, bumpScale: 3, roughness: .5, flatShading: true });
    const rocks = inst(new THREE.DodecahedronGeometry(1, 1), wet, 120);
    for (let i = 0; i < 120; i++) { const a = rnd(0, TAU), d = rnd(.02, .92), r = 30 * (1 - d) + rnd(-1, 1.2), s = rnd(.8, 3.2) * (1 - d * .5);
      put(rocks, i, Math.cos(a) * r, -1.6 - d * 22, Math.sin(a) * r, s, s * rnd(.8, 1.9), s, rnd(0, 6), rnd(-.4, .4), rnd(-.4, .4));
      rocks.setColorAt(i, tint.set([0xb09a86, 0x8d8078, 0xa08468, 0x747884][i % 4])); }
    const roots = [], bark2 = std(0x54402e, { roughness: .95 });
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + rnd(-.06, .06), r = rnd(27, 30), L = rnd(4, 15), c = Math.cos(a), s = Math.sin(a), w = () => rnd(-1.2, 1.2);
      roots.push([tube([[c * (r - 1.5), -.6, s * (r - 1.5)], [c * (r + .5), -2, s * (r + .5)], [c * r + w(), -2 - L * .4, s * r + w()], [c * (r - 2.5) + w(), -2 - L * .75, s * (r - 2.5) + w()], [c * (r - 2) + w(), -2 - L, s * (r - 2) + w()]], rnd(.07, .26), 20), bark2]); }
    const rootG = new THREE.Group(); island.add(rootG); bakeFn(rootG, roots, false); H.landPlants.push([rootG, 0, 20], [moss, 0, 20]);
  }
  // ---------------------------------------------------------------- one arch per set, each a piece with a story, at its own place; rises and sinks with the set
  {
    const spec = (w, h, draw, rx, ry) => canvasTex(w, h, (g, W2, H2) => { draw(g, W2, H2); }, rx, ry);
    const blotch = (g, w, h, base, dabs, n, r0, r1) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = dabs[i % dabs.length]; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(r0, r1), rnd(r0, r1) * .6, rnd(0, 3), 0, TAU); g.fill(); } };
    const textured = (tex, o = {}) => std(0xffffff, { map: tex, bumpMap: tex, bumpScale: 3, ...o });
    const barkT = spec(256, 256, (g, w, h) => { blotch(g, w, h, '#6a4a32', ['#3c2818', '#8a6846', '#543824'], 500, 2, 7); g.strokeStyle = 'rgba(25,14,6,.75)'; for (let i = 0; i < 90; i++) { g.lineWidth = rnd(1, 4); const x = rnd(0, w); g.beginPath(); g.moveTo(x, rnd(0, h)); g.bezierCurveTo(x + rnd(-9, 9), rnd(0, h), x + rnd(-9, 9), rnd(0, h), x + rnd(-6, 6), rnd(0, h)); g.stroke(); } }, 1, 3);
    const stoneT2 = spec(256, 256, (g, w, h) => blotch(g, w, h, '#98928a', ['rgba(60,54,48,.35)', 'rgba(215,205,190,.3)', 'rgba(90,100,70,.28)', 'rgba(40,36,34,.25)'], 1500, 1, 6), 1, 1);
    const rustT = spec(256, 256, (g, w, h) => { blotch(g, w, h, '#6c6a68', ['rgba(130,62,22,.5)', 'rgba(176,96,34,.3)', 'rgba(40,36,34,.35)', 'rgba(190,186,180,.18)'], 800, 2, 14); g.strokeStyle = 'rgba(25,20,18,.6)'; g.lineWidth = 3; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, 1, 1);
    const boneT = spec(256, 256, (g, w, h) => blotch(g, w, h, '#d8ceb4', ['rgba(120,100,70,.3)', 'rgba(255,250,235,.35)', 'rgba(90,110,90,.22)'], 900, 1, 5), 2, 3);
    const oldWood = textured(barkT, { roughness: .95 }), stone2 = textured(stoneT2, { roughness: 1 }), rust = textured(rustT, { metalness: .55, roughness: .5 }), bone = textured(boneT, { roughness: .65 });
    const lf = [0x3f6e28, 0x5a8c32, 0x2f5a24].map(c => std(c, { roughness: .6 })), petalR = std(0xc81e3c, { roughness: .55 }), petalP = std(0xf08aa8, { roughness: .55 }), mossM = std(0x55742c, { roughness: 1, flatShading: true }),
      iron = std(0x2e2a28, { metalness: .7, roughness: .45 }), brassM = std(0xc89a50, { metalness: .85, roughness: .32 }), red = std(0xb03020, { metalness: .3, roughness: .5 }), egg = std(0xbfe0e8, { roughness: .35 }),
      straw = std(0xa8864a, { roughness: 1 }), shellM = std(0xf2d8c4, { roughness: .35, metalness: .1 }), coralA = std(0xe0486a, { roughness: .6 }), coralB = std(0xf08030, { roughness: .6 }), coralC = std(0x8a5ac0, { roughness: .6 }),
      rope = std(0x8a7450, { roughness: 1 }), lamp = new THREE.MeshBasicMaterial({ color: 0xffd28a }), rune = new THREE.MeshBasicMaterial({ color: 0x66e8d8 }),
      glassF = [0x40b8a8, 0x5a90e0, 0x80c860].map(c => std(c, { roughness: .06, metalness: .25, transparent: true, opacity: .72, emissive: c, emissiveIntensity: .25 }));
    const face = new THREE.MeshBasicMaterial({ map: spec(128, 128, g => { g.fillStyle = '#efe6d0'; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = Math.PI * (.75 + i * .15); g.beginPath(); g.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44); g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke(); }
      g.strokeStyle = '#c0281c'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(96, 38); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.arc(64, 64, 6, 0, TAU); g.fill(); }, 1, 1) });
    const leafG = new THREE.IcosahedronGeometry(1, 0), bud = new THREE.IcosahedronGeometry(1, 1), lump = new THREE.DodecahedronGeometry(1, 0), ball = new THREE.SphereGeometry(1, 12, 9);
    // the line of an arch: two legs and a half circle, k = 0 at the left foot, 1 at the right
    const along = (k, half = 2.9, leg = 4.2) => { const len = leg * 2 + Math.PI * half, d = k * len;
      return d < leg ? V(-half, d, 0) : d > len - leg ? V(half, len - d, 0) : V(-Math.cos((d - leg) / half) * half, leg + Math.sin((d - leg) / half) * half, 0); };
    const vine = (parts, turns, r, thick, mat, phase = 0, half, leg) => parts.push([tube(Array.from({ length: 60 }, (_, i) => { const k = i / 59, p = along(k, half, leg), a = k * turns * TAU + phase; return [p.x + Math.cos(a) * r * (k < .5 ? 1 : -1), p.y + Math.sin(a) * r * .5, p.z + Math.sin(a) * r]; }), thick, 160), mat]);

    const garden = () => { const P0 = [];
      for (const s of [-1, 1]) { vine(P0, s * 1.2, .16, .19, oldWood, s); P0.push([cyl(.34, .5, .8, 9), oldWood, s * 2.9, .35, 0]); }
      vine(P0, 0, 0, .15, oldWood);
      for (let i = 0; i < 9; i++) { const p = along(.28 + i * .055); P0.push([box(.16, .14, 1.3), oldWood, p.x, p.y, 0, 0, 0, Math.atan2(p.x, 4.2 - p.y)]); }
      vine(P0, 7, .42, .035, lf[2], .6); vine(P0, 9, .5, .025, lf[0], 2.6);
      for (let i = 0; i < 620; i++) { const p = along(rnd()), s = rnd(.09, .2); P0.push([leafG, lf[i % 3], p.x + rnd(-.55, .55), Math.max(.1, p.y + rnd(-.35, .5)), rnd(-.55, .55), rnd(-.9, .9), rnd(0, TAU), rnd(-.9, .9), s, s * .18, s * .62]); }
      for (let i = 0; i < 70; i++) { const k = rnd(.04, .96), p = along(k), x = p.x + rnd(-.5, .5), y = Math.max(.3, p.y + rnd(-.3, .45)), z = (i % 3 ? 1 : -1) * rnd(.3, .65), m = i % 4 ? petalR : petalP, s = rnd(.1, .17);
        P0.push([bud, m, x, y, z, 0, 0, 0, s * .45]); for (let j = 0; j < 9; j++) { const a = j * 2.4, q = s * (.35 + j * .08); P0.push([ball, m, x + Math.cos(a) * q, y + Math.sin(a) * q, z - j * .006, 0, 0, a, s * .52, s * .4, s * .13]); } }
      // the lantern on its chain
      for (let i = 0; i < 7; i++) P0.push([new THREE.TorusGeometry(.09, .022, 6, 10), iron, 0, 6.95 - i * .14, 0, 0, i % 2 * Math.PI / 2, 0]);
      P0.push([ball, lamp, 0, 5.45, 0, 0, 0, 0, .24, .32, .24], [new THREE.ConeGeometry(.46, .3, 8), iron, 0, 5.98, 0], [cyl(.3, .36, .1, 8), iron, 0, 5.02, 0]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P0.push([cyl(.022, .022, .82, 5), iron, Math.cos(a) * .32, 5.45, Math.sin(a) * .32]); }
      // the nest in the crook, three eggs
      const n = along(.33); for (let i = 0; i < 9; i++) P0.push([new THREE.TorusGeometry(.34 - i * .012, .03, 5, 18), i % 2 ? straw : oldWood, n.x - .25 + rnd(-.04, .04), n.y + .28 + i * .022, rnd(-.04, .04), Math.PI / 2 + rnd(-.18, .18), rnd(-.18, .18), 0]);
      for (let i = 0; i < 3; i++) P0.push([ball, egg, n.x - .25 + Math.cos(i * 2.1) * .12, n.y + .4, Math.sin(i * 2.1) * .12, 0, i, .5, .09, .12, .09]);
      return P0; };

    const stoneGate = () => { const P0 = [];
      for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) P0.push([box(1.45 + rnd(-.1, .1), .66, 1.45 + rnd(-.1, .1)), stone2, s * 3.05 + rnd(-.06, .06), .34 + i * .71, rnd(-.05, .05), 0, rnd(-.06, .06), 0]);
        P0.push([box(1.8, .3, 1.8), stone2, s * 3.05, 4.4, 0]); }
      for (let i = 0; i < 11; i++) { const a = (i + .5) / 11 * Math.PI, keyst = i === 5; P0.push([box(.82, keyst ? 1.6 : 1.3, keyst ? 1.6 : 1.3), stone2, -Math.cos(a) * 3.05, 4.55 + Math.sin(a) * 3.05, 0, 0, 0, Math.PI / 2 - a]); }
      // carved signs that glow softly, and the spiral in the keystone
      for (const z of [-.76, .76]) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = .34 + i * .71; for (let j = 0; j < 3; j++) P0.push([box(.06, rnd(.16, .34), .03), rune, s * 3.05 + (j - 1) * .2, y, z, 0, 0, j === 1 ? rnd(-.2, .2) : rnd(-1, 1)]); }
      for (const z of [-.82, .82]) P0.push([tube(Array.from({ length: 40 }, (_, i) => { const a = i * .42, r = .04 + i * .011; return [Math.cos(a) * r, 7.6 + Math.sin(a) * r, z]; }), .03, 90), rune]);
      for (let i = 0; i < 260; i++) { const p = along(rnd() > .45 ? rnd(.3, .7) : rnd(), 3.05, 4.55), s = rnd(.08, .24); P0.push([lump, mossM, p.x + rnd(-.6, .6), Math.max(.06, p.y + (p.y > 4 ? rnd(.2, .75) : rnd(-.3, .3))), rnd(-.75, .75), rnd(0, 3), rnd(0, 3), 0, s, s * .5, s]); }
      for (let i = 0; i < 40; i++) P0.push([lump, stone2, (i % 2 ? 1 : -1) * rnd(2.3, 4.4), .1, rnd(-1.4, 1.4), rnd(0, 3), rnd(0, 3), 0, rnd(.12, .34)]);
      return P0; };

    const steelGate = () => { const P0 = [];
      for (const s of [-1, 1]) { P0.push([box(1.1, 6.2, .24), rust, s * 3.1, 3.1, .42], [box(1.1, 6.2, .24), rust, s * 3.1, 3.1, -.42], [box(.2, 6.2, .84), rust, s * 3.1, 3.1, 0], [box(1.7, .34, 1.7), rust, s * 3.1, .17, 0]);
        for (let y = .5; y < 6.1; y += .42) for (const x of [-.42, .42]) for (const z of [-.56, .56]) P0.push([ball, iron, s * 3.1 + x, y, z, 0, 0, 0, .06]); }
      for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * Math.PI, x = -Math.cos(a) * 3.1, y = 6.2 + Math.sin(a) * 1.7, rz = Math.atan2(Math.cos(a) * 1.7, Math.sin(a) * 3.1);
        P0.push([box(1.14, .7, .9), rust, x, y, 0, 0, 0, rz]); for (const d of [-.4, .4]) for (const z of [-.47, .47]) P0.push([ball, iron, x + d, y, z, 0, 0, 0, .065]); }
      P0.push([box(6.2, .22, .3), rust, 0, 6.15, 0]); for (let i = -2; i <= 2; i++) P0.push([box(.14, 1.5, .14), rust, i * 1.1, 6.9, 0]);
      // two pipes with flanges, the valve wheel and the gauge
      for (const [s, z, m] of [[-1, .78, brassM], [1, -.78, rust]]) { P0.push([tube([[s * 3.9, 0, z], [s * 3.9, 3, z], [s * 3.85, 6, z], [s * 3.1, 7.6, z * .6], [s * 1.4, 8.45, z * .3], [-s * .6, 8.5, 0]], .2, 70), m]);
        for (const y of [.9, 2.7, 4.5]) P0.push([cyl(.3, .3, .14, 14), iron, s * 3.9, y, z]); }
      P0.push([new THREE.TorusGeometry(.55, .065, 8, 24), red, -3.9, 2.0, 1.14], [cyl(.07, .07, .4, 8), iron, -3.9, 2.0, 1.0, Math.PI / 2, 0, 0]);
      for (let i = 0; i < 4; i++) P0.push([cyl(.035, .035, 1.1, 6), red, -3.9, 2.0, 1.14, 0, 0, i * Math.PI / 4]);
      P0.push([cyl(.52, .52, .22, 26), brassM, 3.1, 3.3, .66, Math.PI / 2, 0, 0], [new THREE.CircleGeometry(.43, 28), face, 3.1, 3.3, .78], [new THREE.TorusGeometry(.46, .05, 8, 28), brassM, 3.1, 3.3, .78]);
      P0.push([ball, lamp, 0, 7.6, 0, 0, 0, 0, .2], [new THREE.ConeGeometry(.5, .34, 12), iron, 0, 7.9, 0]);
      return P0; };

    const ribGate = () => { const P0 = [];
      for (const [z, s0] of [[-.9, .88], [.15, 1], [1.2, .82]]) for (const s of [-1, 1]) {
        const pts = [[s * 3.1 * s0, 0], [s * 3.75 * s0, 2.6 * s0], [s * 3.3 * s0, 5.4 * s0], [s * 1.9 * s0, 7.3 * s0], [s * .25, 7.9 * s0 + s * .15]];
        const curve = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], z)));
        for (let i = 0; i < 8; i++) { const a = curve.getPoint(i / 8), b = curve.getPoint((i + 1) / 8), r = .34 * (1 - i / 10); P0.push([tube([[a.x, a.y, a.z], [(a.x + b.x) / 2, (a.y + b.y) / 2, z], [b.x, b.y, b.z]], r, 4), bone], [ball, bone, a.x, a.y, a.z, 0, 0, 0, r * 1.12]); } }
      vine(P0, 11, .34, .045, rope, 0, 3.4, 3.6);
      for (let i = 0; i < 7; i++) { const x = -2.4 + i * .8, top = 7.5 - x * x * .28, y = top - rnd(.9, 2.2), r = rnd(.22, .4);
        P0.push([cyl(.015, .015, top - y, 4), rope, x, (top + y) / 2, .15], [ball, glassF[i % 3], x, y - r * .6, .15, 0, 0, 0, r], [new THREE.TorusGeometry(r * 1.01, .018, 5, 20), rope, x, y - r * .6, .15], [new THREE.TorusGeometry(r * 1.01, .018, 5, 20), rope, x, y - r * .6, .15, 0, Math.PI / 2, 0]); }
      for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = s * rnd(2.4, 4.3), z = rnd(-1.6, 1.9), sh = rnd(.14, .34);
        if (i < 16) P0.push([new THREE.SphereGeometry(1, 12, 6, 0, Math.PI, 0, Math.PI / 2), shellM, x, .06, z, -Math.PI / 2 + rnd(-.3, .3), 0, rnd(0, TAU), sh, sh, sh * .4]);
        else { const m = [coralA, coralB, coralC][i % 3], h = rnd(.5, 1.5) * (i % 5 ? 1 : 1.5); for (let j = 0; j < 4; j++) { const a = j * 1.9 + i, tip = [x + Math.cos(a) * h * .35, h * rnd(.6, 1), z + Math.sin(a) * h * .35]; P0.push([tube([[x, 0, z], [x + Math.cos(a) * h * .12, h * .45, z + Math.sin(a) * h * .12], tip], .07, 8), m], [ball, m, ...tip, 0, 0, 0, .1]); } } }
      for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1; P0.push([lump, shellM, s * rnd(2.8, 3.7), rnd(.1, 3.4), rnd(-.9, 1.3), rnd(0, 3), rnd(0, 3), 0, rnd(.05, .11)]); }
      return P0; };

    // where each stands (side places only, never between the front and the booth or the wall) and how it is turned
    const ARCHES = { dachgarten: { at: [-19.5, 14], turn: .3, make: garden }, trommeln: { at: [17.5, -4], turn: -.6, make: stoneGate }, maschinen: { at: [-17.5, 8.5], turn: -.35, make: steelGate }, flut: { at: [20, 12], turn: .4, make: ribGate } };
    for (const n in ARCHES) { const A = ARCHES[n], g = new THREE.Group(); A.yaw = Math.atan2(...A.at) + A.turn; g.position.set(A.at[0], -20, A.at[1]); g.rotation.y = A.yaw; g.visible = false; island.add(g); A.g = g;
      if (n === 'flut') g.name = 'arch: hangs on in the sea (16k-kulisse sinks everything else of the island)';
      bakeFn(g, A.make()); }
    const quiet = { id: '', none: false };
    H.anchors.gateYaw = 0; H.anchors.gateOn = false;
    updaters.push(() => {
      const U = window.UMBAU, id = STREAM.st?.kapitel?.id || '';
      if (id !== quiet.id) { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997; quiet.id = id; quiet.none = h % 4 === 0 && !new URLSearchParams(location.search).has('umbau'); }   // some chapters have none
      let on = null;
      for (const n in ARCHES) { const A = ARCHES[n], s = U?.sets?.[n], k = s?.g.visible && !quiet.none ? clamp(s.k, 0, 1) : 0, e = k * k * (3 - 2 * k);
        A.g.visible = e > .01; A.g.position.y = -(1 - e) * 11; if (e > .6) on = A; }
      H.anchors.gateOn = !!on; if (on) { H.anchors.gate.set(on.at[0], 0, on.at[1]); H.anchors.gateYaw = on.yaw; }
      H.arch = on?.g || null;
    });
    H.arches = Object.values(ARCHES).map(A => A.g);
  }
  H.props = [...H.arches];
  if (window.BAEUME) H.props.push(BAEUME.proxy);   // [16t]
  // dust in the sunlight over the stage
  const dust = (() => { const N = 900, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([rnd(-22, 22), rnd(.6, 14), rnd(-18, 22)], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.PointsMaterial({ map: DOT, size: .11, color: 0xffd8a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    m.onBeforeCompile = sh => { sh.uniforms.uTime = SU.uTime; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n transformed.x += sin(uTime*.11 + position.y*2.1 + position.z)*1.6; transformed.y += sin(uTime*.07 + position.x*1.7)*.9; transformed.z += cos(uTime*.09 + position.x)*1.4;'); };
    const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return p; })();
  // the old speaker shockwaves stay gone, whatever switches them on again
  scene.traverse(o => { const g = o.geometry; if (g?.type === 'TorusGeometry' && g.parameters.radius === 1 && g.parameters.tube === .05) gone(o); });
  updaters.push((t, dt) => {
    const d = H.dusk, night = H.night;
    deskLamp.intensity = 5 + d * 14; bulb.color.setRGB(1, .72, .42).multiplyScalar(.6 + d * .9); slats.emissiveIntensity = .08 + d * .4; sheen.opacity = .7 + d * .3;
    dust.material.color.copy(sky.sun); dust.material.opacity = (.55 * (1 - night) * (1 - H.snow) + .12) * (1 - P0.meer);
    for (const m of mixerLeds) m.led.material.color.multiplyScalar(.45);
    for (let i = 0; i < steam.length; i++) { const u = (t * .11 + i / steam.length) % 1, s = steam[i];
      s.position.set(-3.85 + Math.sin(u * 5 + i) * .12 * u, 3.65 + u * 1.1, .35); s.scale.setScalar(.14 + u * .42); s.material.opacity = Math.sin(u * Math.PI) * .16; }
  });
}
