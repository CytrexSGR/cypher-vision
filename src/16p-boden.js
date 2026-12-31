// Cypher Vision · 16p-boden (classic script, island broadcast). The floor plate as a picture: ten calm motifs on the disc (radius 29.8) and on the
// hexagon under the booth, one PBR material (relief, roughness, wear, reflection of the LED wall), procedural. A motif changes per chapter and once
// more at its first drop: it spreads from the middle outwards over 6 to 8 bars. Exactly one slow thing per motif follows the music.
// window.BODEN = { liste, zeig(name, bars = 6), jetzt }; ?boden=<name> pins one motif for tests.
{
  const NAMEN = ['intarsie', 'marmor', 'sonnenuhr', 'sand', 'teich', 'moos', 'sterne', 'teppich', 'kintsugi', 'garten'];
  const SETS = { maschinen: ['intarsie', 'sterne', 'sand', 'kintsugi'], dachgarten: ['teppich', 'moos', 'teich', 'garten'],
                 trommeln: ['sonnenuhr', 'teppich', 'sand', 'moos'], flut: ['teich', 'marmor', 'kintsugi', 'garten'], club: ['intarsie', 'marmor'] };
  const Q = new URLSearchParams(location.search), FEST = NAMEN.indexOf(Q.get('boden'));

  // tileable noise, mipmapped, so fine grain never shimmers: r, g = fbm, b = fine fbm, a = white
  const rauschen = (() => {
    const N = 512, d = new Uint8Array(N * N * 4); let z = 4711; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647;
    const lage = f => { const g = Float32Array.from({ length: f * f }, rnd); return (x, y) => { const u = x * f / N, v = y * f / N, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), p = (k, l) => g[(k % f) + (l % f) * f];
      return (p(i, j) * (1 - s) + p(i + 1, j) * s) * (1 - t) + (p(i, j + 1) * (1 - s) + p(i + 1, j + 1) * s) * t; }; };
    const fbm = fs => { const L = fs.map(lage); return (x, y) => { let v = 0, a = .5, n = 0; for (const l of L) { v += l(x, y) * a; n += a; a *= .55; } return v / n; }; };
    const R = fbm([4, 8, 16, 32, 64]), G = fbm([4, 8, 16, 32, 64]), B = fbm([32, 64, 128, 256]);
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { d[i] = R(x, y) * 255; d[i + 1] = G(x, y) * 255; d[i + 2] = B(x, y) * 255; d[i + 3] = rnd() * 255; }
    const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  })();

  // star map: r = engraved brass circles, g = stars, b = constellation lines
  const karte = (() => {
    const S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); let z = 99; const rnd = () => (z = z * 16807 % 2147483647) / 2147483647;
    const M = S / 2, px = M / 30; g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
    const kreis = (x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
    g.strokeStyle = '#f00'; for (const r of [11.4, 12, 18, 23.5, 27.4, 29]) kreis(M, M, r * px, r > 27 || r < 12.5 ? 5 : 2.5);
    kreis(M + 3.5 * px, M - 2 * px, 21 * px, 3);                                                   // the ecliptic, off centre
    for (let i = 0; i < 360; i += 2) { const a = i * Math.PI / 180, r0 = 27.4, r1 = i % 30 ? (i % 10 ? 27.9 : 28.4) : 29; g.lineWidth = i % 30 ? 2 : 5; g.beginPath(); g.moveTo(M + Math.cos(a) * r0 * px, M + Math.sin(a) * r0 * px); g.lineTo(M + Math.cos(a) * r1 * px, M + Math.sin(a) * r1 * px); g.stroke(); }
    g.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(M + Math.cos(a) * 12 * px, M + Math.sin(a) * 12 * px); g.lineTo(M + Math.cos(a) * 27.4 * px, M + Math.sin(a) * 27.4 * px); g.stroke(); }
    const stern = (x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#0f0'); gr.addColorStop(.3, '#0c0'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    for (let i = 0; i < 1100; i++) { const a = rnd() * 7, r = Math.sqrt(rnd()) * 27 * px; stern(M + Math.cos(a) * r, M + Math.sin(a) * r, 1.5 + rnd() ** 4 * 6); }
    for (let i = 0; i < 17; i++) { const a = i / 17 * Math.PI * 2 + rnd() * .2, r = (13.5 + (i % 3) * 4.6 + rnd() * 2) * px; let x = M + Math.cos(a) * r, y = M + Math.sin(a) * r; const p = [[x, y]];
      for (let k = 0, n = 3 + rnd() * 5 | 0; k < n; k++) { x += (rnd() - .5) * 4.6 * px; y += (rnd() - .5) * 4.6 * px; p.push([x, y]); }
      g.strokeStyle = '#00f'; g.lineWidth = 3; g.beginPath(); p.forEach(([u, v], k) => k ? g.lineTo(u, v) : g.moveTo(u, v)); g.stroke(); for (const [u, v] of p) stern(u, v, 7 + rnd() * 6); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  })();

  const F = UMBAU.farben;
  const V = { uN: { value: rauschen }, uKarte: { value: karte }, uT: { value: 0 }, uBar: { value: 1 }, uA: { value: 0 }, uB: { value: 0 }, uR: { value: 40 }, uSeed: { value: 0 },
    uMusik: { value: .3 }, uWachs: { value: 1 }, uFa: { value: F.a }, uFb: { value: F.b }, uFc: { value: F.c },
    uRt: { value: new Array(6).fill(-99) }, uChl: { value: new THREE.Vector4(3, 7, 5, 9) }, uForm: { value: 1 } };

  const GLSL = `
    uniform sampler2D uN, uKarte; uniform float uT, uBar, uR, uSeed, uMusik, uWachs, uForm, uRt[6]; uniform int uA, uB; uniform vec3 uFa, uFb, uFc; uniform vec4 uChl;
    uniform float uHex; varying vec2 vB; varying vec3 vWp;
    #define TAU 6.2831853
    struct M { vec3 alb; float rough; float metal; float h; vec3 glow; };
    vec4 nz(vec2 p){ return texture2D(uN, p); }
    vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
    mat2 rot(float a){ return mat2(cos(a), sin(a), -sin(a), cos(a)); }
    float aa(float d, float w){ float f = max(fwidth(d), 1e-4); return 1. - smoothstep(w - f, w + f, d); }           // 1 inside a line of half width w
    float per(float x, float n){ return abs(fract(x / n + .5) - .5) * n; }                                              // distance to the next multiple of n
    // cells: x = distance to the joint, yz = vector to the seed, w = cell random
    vec4 zellen(vec2 p){ vec2 i = floor(p), f = fract(p), mr, mg; float md = 8.;
      for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), r = g + h2(i + g) * .8 + .1 - f; float d = dot(r, r); if(d < md){ md = d; mr = r; mg = g; } }
      float e = 8.; for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){ vec2 g = mg + vec2(x, y), r = g + h2(i + g) * .8 + .1 - f; if(dot(mr - r, mr - r) > 1e-4) e = min(e, dot(.5 * (mr + r), normalize(r - mr))); }
      return vec4(e, mr, h2(i + mg).x); }
    vec3 holz(vec2 q, vec3 c){ float g = nz(q * vec2(.012, .16)).r, ring = fract(g * 14. + q.y * .25); return c * (.72 + .38 * smoothstep(0., .6, ring) * smoothstep(1., .7, ring) + .5 * (nz(q * vec2(.03, .7)).b - .5)); }
    vec3 messing(vec2 p){ return vec3(.74, .53, .22) * (.8 + .45 * nz(p * .11).g); }
    void einlage(inout M m, float line, vec2 p){ m.alb = mix(m.alb, messing(p), line); m.metal = mix(m.metal, 1., line); m.rough = mix(m.rough, .28 + .2 * nz(p * .2).b, line); m.h += line * .025; }

    M motiv(int id, vec2 p){
      float r = length(p), a = atan(p.y, p.x); vec4 n = nz(p * .031);
      M m = M(vec3(.05), .6, 0., 0., vec3(0.));
      if(id == 0){                     // inlaid wood and brass: compass rose, rings, a light that walks along the lines
        float w = TAU / 16., k = floor((a + w * .5) / w), al = a - k * w;
        float zack = 25.5 - abs(al) / (w * .5) * (mod(k, 2.) < .5 ? 11.5 : 6.5);
        vec2 q = rot(-k * w) * p;
        m.alb = holz(q, vec3(.19, .09, .04));
        if(r < zack) m.alb = al > 0. ? holz(q + 7., vec3(.55, .36, .17)) : holz(q + 13., vec3(.075, .033, .018));
        if(r > 25.8){ float k2 = floor(a / TAU * 64.); vec2 q2 = rot(-(k2 + .5) * TAU / 64.) * p; m.alb = holz(q2.yx + k2 * 3., mod(k2, 2.) < .5 ? vec3(.36, .2, .09) : vec3(.11, .05, .028)); }
        float raute = abs(per(a * r * .5 + r, 2.6)) ; float band = step(26.6, r) * step(r, 28.4);
        float l = max(max(aa(abs(r - 25.8), .11), aa(abs(r - 28.7), .09)), max(aa(abs(r - zack), .07) * step(r, 25.8), aa(abs(r - 12.3), .09)));
        l = max(l, aa(abs(al) * r, .045) * step(12.3, r) * step(r, zack));
        l = max(l, aa(abs(abs(r - 27.5) - per(a * 26., 1.8) * .75), .05) * band);
        einlage(m, l, p);
        m.rough = mix(.42 + .3 * smoothstep(.4, .75, n.g), m.rough, l); m.h += (nz(p * .5).b - .5) * .012 - aa(abs(al) * r, .02) * .01;
        float lauf = pow(.5 + .5 * cos(a * 2. - uT * .22 + r * .12), 6.);
        m.glow = mix(vec3(1., .62, .2), uFa, .25) * l * lauf * (.25 + .7 * uMusik);
      } else if(id == 1){              // ink and marble flowing slowly under glass
        vec2 q = p * .019 + uSeed; float t = uT * .0035;
        vec2 w1 = vec2(nz(q + t).r, nz(q * 1.1 + .37 - t).g), w2 = vec2(nz(q + w1 * .9 + t * .7).g, nz(q * .9 + w1 * .9 - t).r);
        float v = nz(q * .8 + w2 * 1.3).r, v2 = nz(q * 1.7 + w1 * 1.6).g;
        m.alb = mix(vec3(.012, .018, .03), mix(vec3(.05, .1, .16), uFb * .22, .45), smoothstep(.38, .62, v));
        m.alb = mix(m.alb, vec3(.55, .52, .46), smoothstep(.56, .72, v2) * .75);
        m.alb = mix(m.alb, uFc * .2, smoothstep(.55, .75, w2.x) * .5);
        float ader = aa(abs(v - .52), .006) * .9 + aa(abs(v2 - .5), .003) * .5;
        m.alb = mix(m.alb, messing(p), ader); m.metal = ader; m.rough = .17 + .14 * smoothstep(.45, .8, nz(p * .045 + 3.).g);
        m.h = -aa(abs(r - 20.), .05) * .03;
        float fassung = max(aa(abs(r - 29.), .3), aa(abs(r - 11.6), .25)); einlage(m, fassung, p);
        m.glow = mix(uFa, vec3(1., .75, .45), .5) * ader * smoothstep(.45, .7, w1.y) * (.08 + .5 * uMusik);
      } else if(id == 2){              // sun dial in sandstone; the booth is the gnomon, its shadow moves one hour per bar (16 hours)
        float ring = r < 16. ? 0. : r < 24. ? 1. : 2., k = floor((a + ring * .11) / TAU * (12. + ring * 6.)); vec2 cell = vec2(k, ring);
        m.alb = mix(vec3(.21, .15, .09), vec3(.3, .23, .15), h2(cell).x) * (.75 + .5 * n.r) * (.85 + .3 * nz(p * .21).b);
        float fuge = max(max(aa(abs(r - 16.), .06), aa(abs(r - 24.), .06)), aa(per(a + ring * .11, TAU / (12. + ring * 6.)) * r, .05) * step(11.5, r));
        float std = per(a, TAU / 16.) * r, halb = per(a + TAU / 32., TAU / 16.) * r;
        float kerb = max(aa(std, .16) * step(24.6, r) * step(r, 28.), aa(halb, .07) * step(25.8, r) * step(r, 27.2));
        kerb = max(kerb, aa(per(a, TAU / 96.) * r, .03) * step(28., r) * step(r, 28.7));
        // hour signs: one to four dots and strokes, no lettering
        float hk = mod(floor(a / TAU * 16. + .5), 16.); vec2 s = rot(-hk * TAU / 16.) * p - vec2(22., 0.);
        float zahl = mod(hk, 4.) + 1.; float sy = abs(s.y - (clamp(floor(s.y / .5 + zahl * .5), 0., zahl - 1.) - zahl * .5 + .5) * .5);
        kerb = max(kerb, aa(sy, .09) * step(abs(s.x), hk >= 8. ? .9 : .5));
        float bogen = max(aa(abs(r - 24.6), .07), max(aa(abs(r - 28.), .07), aa(abs(r - 28.7), .07)));
        bogen = max(bogen, aa(abs(length(p - vec2(0., 6.)) - 20.), .05) * step(11.5, r) * step(r, 24.));
        m.alb *= 1. - .55 * fuge - .4 * kerb;
        m.h = -.05 * fuge - .06 * kerb + (nz(p * .09).r - .5) * .09 + (nz(p * .6).b - .5) * .02; m.rough = .82;
        einlage(m, max(bogen, kerb * step(24.6, r) * .9), p);
        float zeiger = -(uBar - 1.) / 16. * TAU + 1.5708;
        float d = atan(sin(a - zeiger), cos(a - zeiger)); float breite = .3 - .14 * smoothstep(11., 28., r);
        float schatten = (1. - smoothstep(breite * .5, breite + .03, abs(d))) * step(r, 28.6);
        m.alb *= 1. - .82 * schatten; m.rough = mix(m.rough, 1., schatten); m.metal *= 1. - .6 * schatten;
        float warm = fract((a - zeiger) / TAU);             // the stone keeps the warmth of the sun for a while
        m.glow = vec3(1., .5, .16) * (kerb + bogen) * step(24.6, r) * exp(-warm * 5.) * (.3 + .5 * uMusik);
      } else if(id == 3){              // sand on a dark plate: Chladni figures from the spectrum, forming and dissolving over 8 bars
        m.alb = vec3(.022, .024, .03) * (.7 + .7 * n.g); m.rough = .34 + .25 * smoothstep(.4, .8, nz(p * .05).r); m.metal = .4;
        vec2 x = (rot(uSeed) * p) / 30. * 3.14159 + (vec2(nz(p * .02).r, nz(p * .02).g) - .5) * .04;
        float f1 = cos(uChl.x * x.x) * cos(uChl.y * x.y) - cos(uChl.y * x.x) * cos(uChl.x * x.y);
        float f2 = cos(uChl.z * x.x) * cos(uChl.w * x.y) + cos(uChl.w * x.x) * cos(uChl.z * x.y);
        float f = mix(f1, f2, .32);
        float breit = mix(1.3, .13, uForm), dichte = exp(-f * f / (breit * breit)) * mix(.3, 1., uForm);
        dichte = max(dichte, aa(abs(r - 29.), .35) * .8);
        vec4 korn = nz(p * .083); float fein = max(fwidth(p.x), .02);
        float k = mix(step(1. - dichte * .93, korn.a * .55 + korn.b * .45 + (nz(p * .31).a - .5) * .35), dichte * .85, smoothstep(.03, .16, fein));
        m.alb = mix(m.alb, mix(vec3(.66, .52, .32), uFa * .6, .18) * (.75 + .5 * korn.b), k); m.rough = mix(m.rough, .95, k); m.metal *= 1. - k;
        m.h = dichte * .09 + k * .025;
        einlage(m, max(aa(abs(r - 29.55), .12), aa(abs(r - 11.3), .09)), p);
        m.glow = vec3(1., .66, .3) * k * dichte * dichte * .05 * uForm;
      } else if(id == 4){              // a pond: stones below dark water, lily pads, rings that start at the bass
        float welle = 0.;
        for(int i = 0; i < 6; i++){ float alt = uT - uRt[i]; float d = r - (10.5 + alt * 4.2); if(alt > 0. && alt < 6.) welle += sin(d * 5.) * exp(-d * d * .7) * (1. - alt / 6.); }
        float still = (nz(p * .035 + uT * .006).r + nz(p * .061 - uT * .008).g - 1.);
        vec2 brech = p + still * 1.6 + welle * p / max(r, 1.) * .35;
        vec4 z = zellen(brech * .85 + (vec2(nz(p * .05).r, nz(p * .05).g) - .5) * 2.5); float tief = smoothstep(29., 19., r);
        vec3 kies = mix(vec3(.09, .075, .05), vec3(.16, .15, .11), z.w) * (.7 + .6 * nz(brech * .13).b) * smoothstep(0., .25, z.x);
        m.alb = mix(kies + vec3(.01, .016, .012), vec3(.004, .022, .028), tief * .94);
        m.rough = .11; m.h = welle * .09 + still * .16;
        // koi: two quiet shapes circling under the surface
        for(int i = 0; i < 4; i++){ float fi = float(i), ang = uT * (.035 + fi * .007) * (mod(fi, 2.) < .5 ? 1. : -1.) + fi * 1.9; float rr = 15. + fi * 3.3;
          vec2 q = rot(-ang) * brech - vec2(rr, 0.); if(mod(fi, 2.) > .5) q.y = -q.y; q.x += sin(q.y * 2.2 - uT * 2.) * .14 * (.5 - q.y * .5);
          float leib = length(vec2(q.x / (.42 - .2 * smoothstep(0., -1.6, q.y)), q.y / 1.55)); float fisch = smoothstep(1.15, .8, leib);
          m.alb = mix(m.alb, mod(fi, 3.) < .5 ? vec3(.5, .46, .38) : vec3(.55, .16, .03), fisch * .75 * step(.3, nz(q * .13 + fi).r + .2)); }
        // lily pads near the rim
        vec4 s = zellen(p * .31 + uSeed); vec2 v = -s.yz; float rad = .2 + .2 * fract(s.w * 13.);
        float d = length(v); float kerbe = step(.22, abs(atan(sin(atan(v.y, v.x) - s.w * 20.), cos(atan(v.y, v.x) - s.w * 20.))));
        float blatt = aa(d, rad) * kerbe * step(.52, fract(s.w * 7.)) * smoothstep(19., 23., r) * step(r, 28.2);
        float rippe = aa(per(atan(v.y, v.x), .7) * d, .008);
        m.alb = mix(m.alb, mix(vec3(.035, .13, .04), vec3(.11, .16, .03), fract(s.w * 3.)) * (1. + rippe + (d / rad) * .3), blatt);
        m.rough = mix(m.rough, .5, blatt); m.h = mix(m.h, .06 + rippe * .01 + d * d * .15, blatt);
        float ufer = smoothstep(28.3, 28.6, r); vec4 u = ufer > 0. ? zellen(vec2(a * 29. / 1.6, r * .7)) : vec4(0.); float stein = smoothstep(0., .2, u.x);
        m.alb = mix(m.alb, mix(vec3(.11, .1, .09), vec3(.24, .21, .17), u.w) * (.6 + .8 * n.r) * stein, ufer); m.rough = mix(m.rough, .8, ufer); m.h = mix(m.h, stein * .18, ufer);
        m.glow = mix(uFb, vec3(.5, .8, 1.), .5) * max(welle, 0.) * .11 * (1. - ufer) * (1. - blatt);
      } else if(id == 5){              // moss and old stone, light in the joints
        vec2 q = p * .29 + uSeed + (vec2(n.r, n.g) - .5) * .7; vec4 z = zellen(q);
        float stein = smoothstep(.015, .12, z.x + (nz(p * .12).r - .5) * .09);
        m.alb = mix(vec3(.13, .125, .115), vec3(.27, .24, .19), z.w) * (.6 + .8 * nz(p * .07).g) * (.8 + .4 * nz(p * .4).b);
        m.h = stein * (.22 + .1 * z.w) + (nz(p * .09).r - .5) * .12 + (nz(p * .5).b - .5) * .03; m.rough = .78 - .25 * smoothstep(.55, .7, nz(p * .05).g);
        float moos = smoothstep(.54, .66, nz(p * .037 + uSeed).r + (1. - smoothstep(.05, .3, z.x)) * .09 + (nz(p * .23).b - .5) * .25);
        vec3 grun = mix(vec3(.025, .07, .012), vec3(.13, .2, .025), nz(p * .19).a * .4 + nz(p * .08).g * .8 - .2);
        m.alb = mix(m.alb * stein + .008, grun, moos); m.rough = mix(m.rough, 1., moos); m.h += moos * (nz(p * .21).b * .16);
        float licht = (1. - smoothstep(.0, .075, z.x)) * (1. - moos * .65);
        float atem = .5 + .5 * sin(uT * .25 - r * .22 + n.g * 5.);
        m.glow = mix(vec3(1., .6, .18), uFa, .4) * licht * (.08 + .5 * atem * (.35 + uMusik));
      } else if(id == 6){              // star map: lapis and brass, turning slowly
        vec2 q = rot(uT * .006 + uSeed) * p; vec3 k = texture2D(uKarte, q / 60. + .5).rgb;
        float wolke = nz(q * .014).r, milch = exp(-pow((q.y - q.x * .45 + (wolke - .5) * 14.) / 7., 2.));
        m.alb = mix(vec3(.004, .009, .035), vec3(.012, .04, .11), smoothstep(.35, .7, wolke)) + vec3(.05, .06, .09) * milch * (.4 + nz(q * .09).b);
        m.alb += step(.993, nz(q * .02).a) * .15;
        m.alb = mix(m.alb, messing(p) * .55, step(.975, nz(q * .057 + .3).a) * .6);
        m.rough = .16 + .2 * smoothstep(.45, .75, n.g);
        einlage(m, max(k.r, k.b * .75), p);
        float st = k.g; m.alb = mix(m.alb, vec3(.8, .78, .7), st); m.h += st * .03;
        float nah = .5 + .5 * sin(uT * .11 + atan(q.y, q.x) * 2. + length(q) * .1);
        m.glow = vec3(1., .9, .72) * st * .38 + mix(uFb, vec3(.55, .7, 1.), .4) * k.b * (.08 + .5 * nah * uMusik);
      } else if(id == 7){              // a woven round carpet, knot by knot, the pattern grows over the chapter
        float K = .17; vec2 ki = floor(p / K), c = (ki + .5) * K, lok = fract(p / K) - .5; float cr = length(c), ca = atan(c.y, c.x);
        vec3 rot_ = mix(vec3(.26, .018, .015), uFc * .24, .3), blau = mix(vec3(.012, .022, .09), uFb * .14, .3), creme = vec3(.55, .44, .27), gold = mix(vec3(.45, .22, .035), uFa * .35, .3), schwarz = vec3(.02, .012, .01);
        float w = TAU / 12., al = abs(mod(ca + uSeed, w) - w * .5); vec2 s = vec2(cos(al), sin(al)) * cr;
        vec3 f = rot_;
        float raute = abs(mod(s.x + s.y * 2., 2.4) - 1.2) + abs(mod(s.x - s.y * 2., 2.4) - 1.2); if(raute < .55) f = blau; if(raute < .25) f = gold;
        float blume = cr - (17.5 + 3.2 * cos(al * 12. * .5 * 2.) ); float d1 = abs(s.x - 19.5) * .5 + s.y * .8;
        if(cr < 16. + 2.6 * cos(al / w * TAU)) f = blau; if(abs(cr - (16. + 2.6 * cos(al / w * TAU))) < .42) f = creme;
        if(cr < 14.6) f = mod(floor(cr / .55) + floor(ca * cr / .7), 2.) < .5 ? rot_ : schwarz; if(cr < 13.) f = gold; if(cr < 12.2) f = blau;
        float med = abs(s.x - 21.) / 2.6 + s.y / 1.5; if(med < 1.) f = creme; if(med < .72) f = blau; if(med < .42) f = gold; if(med < .2) f = rot_;
        if(cr > 24.3){ f = creme; if(cr > 24.9){ float z = abs(mod(ca * 27., 3.2) - 1.6); f = schwarz; if(abs(cr - 26.6 - (z - .8) * 1.3) < .5) f = gold; if(length(vec2(z - .1, cr - 26.)) < .55 || length(vec2(z - 1.5, cr - 27.3)) < .55) f = rot_; } if(cr > 28.1) f = creme; if(cr > 28.6) f = rot_; }
        float abnutz = smoothstep(.55, .8, n.r);
        f = mix(f, vec3(.23, .17, .11), abnutz * .3) * (.8 + .4 * h2(floor(ki / vec2(9., 1.))).x) * (.88 + .24 * h2(ki).y);
        float knoten = clamp(1. - 2.6 * dot(lok, lok), 0., 1.); float nah = 1. - smoothstep(.05, .14, fwidth(p.x));
        float fertig = smoothstep(.0, .5, 11. + uWachs * 19. - cr);
        vec3 kette = vec3(.17, .13, .085) * (.45 + .55 * mix(.6, smoothstep(.1, .35, abs(fract(c.x / .34) - .5)), nah));
        m.alb = mix(kette, f * mix(1., .55 + .65 * knoten, nah), fertig); m.rough = .97; m.h = (knoten * .03 * nah + .06 - abnutz * .03) * fertig;
        float saum = exp(-pow((cr - (11. + uWachs * 19.)) * 1.6, 2.)) * step(uWachs, .995);
        float goldfaden = step(length(f - gold), .12) * fertig;
        m.metal = goldfaden * .35; m.rough = mix(m.rough, .45, goldfaden);
        m.glow = vec3(1., .65, .25) * (saum * .25 + goldfaden * .045 * (.3 + uMusik) * (.5 + .5 * sin(cr * .4 - uT * .3)));
      } else if(id == 8){              // kintsugi: dark glazed ceramic, mended with gold
        vec2 q = p * .13 + uSeed + (vec2(nz(p * .026).r, nz(p * .026).g) - .5) * 1.5 + (nz(p * .11).b - .5) * .12; vec4 z = zellen(q);
        float breit = .012 + .02 * nz(p * .03).g; float naht = aa(z.x, breit);
        m.alb = mix(vec3(.008, .016, .022), mix(vec3(.02, .075, .085), uFb * .1, .4), smoothstep(.3, .75, nz(p * .021 + z.w * 3.).r)) * (.7 + .6 * z.w);
        float sprenkel = step(.985, nz(p * .09).a); m.alb += sprenkel * .12;
        m.rough = .2 + .2 * smoothstep(.45, .75, nz(p * .06).g);
        float haar = aa(abs(nz(p * .045 + z.w).r - .5), .0025) * .4; m.alb = mix(m.alb, vec3(.18, .2, .19), haar);
        m.h = -.09 * (1. - smoothstep(0., .1, z.x)) + (z.w - .5) * .03;
        einlage(m, naht, p); m.h += naht * .045;
        einlage(m, max(aa(abs(r - 29.2), .14), aa(abs(r - 11.4), .12)), p);
        float puls = pow(.5 + .5 * sin(r * .28 - uT * .45 + nz(p * .02).g * 6.), 4.);
        m.glow = vec3(1., .6, .18) * naht * (.04 + puls * (.12 + .55 * uMusik));
      } else {                         // raked gravel garden with mossy rocks
        float rr = r, mo = 0., fels = 0., hf = 0.;
        for(int i = 0; i < 5; i++){ float fi = float(i), ang = fi * 2.4 + uSeed + .7; vec2 c = vec2(cos(ang), sin(ang)) * (16. + mod(fi * 4.3, 10.)); float g = 1.1 + mod(fi * .7, 1.1);
          vec2 v = p - c; float d = length(v * vec2(1., 1.25)) + (nz(p * .06 + fi).r - .5) * 1.4;
          if(d < g){ fels = 1.; hf = sqrt(max(g * g - d * d, 0.)) * .9; }
          mo = max(mo, smoothstep(g + .8, g, d)); if(d < g + 3.4) rr = d - g; }
        float harke = sin(rr * TAU / .75), sicht = 1. - smoothstep(.12, .35, fwidth(p.x));
        vec4 korn = nz(p * .11);
        m.alb = mix(vec3(.3, .26, .19), uFa * .2, .08) * (.72 + .5 * korn.a * sicht + .25 * (1. - sicht) + .2 * n.r) * (.86 + .14 * harke);
        m.rough = .93; m.h = harke * .07 * sicht + korn.b * .03;
        m.alb = mix(m.alb, mix(vec3(.03, .085, .015), vec3(.11, .17, .02), korn.g), mo * step(.35, korn.r + mo * .3)); m.h += mo * korn.b * .1;
        if(fels > 0.){ float moo = step(.6, nz(p * .09).r + hf * .03); m.alb = mix(vec3(.14, .13, .125) * (.3 + 1.4 * nz(p * .17).g), vec3(.06, .12, .018), moo); m.h = hf + nz(p * .23).b * .18; m.rough = .75; }
        float holz_ = smoothstep(28.2, 28.35, r); m.alb = mix(m.alb, holz(vec2(a * 29., r), vec3(.14, .065, .03)), holz_); m.h = mix(m.h, .1, holz_); m.rough = mix(m.rough, .4, holz_);
        einlage(m, max(aa(abs(r - 28.2), .09), aa(abs(r - 29.3), .09)), p);
        float lampe = 0.; for(int i = 0; i < 8; i++){ float ang = float(i) * TAU / 8. + .39; vec2 c = vec2(cos(ang), sin(ang)) * 27.2; float d = length(p - c); lampe += exp(-d * d * .35) * .12 + aa(d, .28); }
        m.glow = mix(vec3(1., .55, .2), uFa, .2) * lampe * (.25 + .45 * uMusik);
      }
      return m;
    }

    M boden(vec2 p){
      float r = length(p), front = r - uR + (nz(p * .025).g - .5) * 3.;
      M m;
      if(front < -.7) m = motiv(uB, p);
      else if(front > .7) m = motiv(uA, p);
      else { M x = motiv(uB, p), y = motiv(uA, p); float k = smoothstep(-.7, .7, front); m = M(mix(x.alb, y.alb, k), mix(x.rough, y.rough, k), mix(x.metal, y.metal, k), mix(x.h, y.h, k), mix(x.glow, y.glow, k)); }
      float saum = exp(-front * front * 4.) * step(uR, 34.); einlage(m, saum * .8, p); m.glow += vec3(1., .65, .25) * saum * .2;     // the change travels as a brass seam
      // frames: round the platform and, on it, two hexagons
      float hx = max(abs(p.x), max(abs(dot(p, vec2(.5, .866))), abs(dot(p, vec2(.5, -.866)))));
      if(uHex > .5){ float l = max(aa(abs(hx - 8.25), .09), aa(abs(hx - 7.75), .04)); einlage(m, l, p); m.alb *= 1. - .35 * aa(abs(hx - 8.66), .2); m.glow += mix(uFa, vec3(1., .7, .3), .6) * l * .07; }
      else { einlage(m, aa(abs(hx - 9.75), .1), p); m.alb *= .45 + .55 * smoothstep(9.2, 12.4, hx); }
      m.alb *= 1. - .5 * smoothstep(29.3, 29.8, r);
      m.rough = max(m.rough, .24);
      return m;
    }
    // what the LED wall (115 x 65 at 0, 40, -125) leaves on a smooth floor
    vec3 wand(float rough, float metal, vec3 alb, vec3 nWelt){
      vec3 v = normalize(vWp - cameraPosition), s = reflect(v, nWelt); if(s.z > -.05) return vec3(0.);
      vec3 q = vWp + s * ((-125. - vWp.z) / s.z); float w = 3. + rough * 70.;
      float k = smoothstep(-57. - w, -57. + w, q.x) * smoothstep(57. + w, 57. - w, q.x) * smoothstep(8. - w, 8. + w, q.y) * smoothstep(72. + w, 72. - w, q.y);
      vec3 c = mix(uFb, uFa, smoothstep(-40., 45., q.x + sin(q.y * .08 + uT * .1) * 18.));
      float fr = mix(.035 + .965 * pow(1. - max(dot(-v, nWelt), 0.), 5.), .5, metal);
      return c * mix(vec3(1.), alb, metal) * k * fr * (1. - smoothstep(.1, .6, rough)) * .55;
    }`;

  const material = (matrix, hex) => {
    const m = new THREE.MeshStandardMaterial({ envMapIntensity: 1.3 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, V, { uLage: { value: matrix }, uHex: { value: hex } });
      sh.vertexShader = 'uniform mat4 uLage; varying vec2 vB; varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vB = (uLage * vec4(position, 1.)).xz; vWp = (modelMatrix * vec4(position, 1.)).xyz;');
      sh.fragmentShader = GLSL + '\n' + sh.fragmentShader
        .replace('#include <map_fragment>', 'M bm = boden(vB); diffuseColor.rgb = bm.alb;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = bm.rough;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = bm.metal;')
        .replace('#include <normal_fragment_maps>', `{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
          vec3 grad = sign(det) * (dFdx(bm.h) * r1 + dFdy(bm.h) * r2); normal = normalize(abs(det) * normal - grad * 1.3); }`)
        .replace('#include <opaque_fragment>', `{ float hell = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), u = hell - .5;   // soft knee: a stage lamp must not burn a white patch into the floor
          if(u > 0.) outgoingLight *= (.5 + u / (1. + u * 3.)) / hell; }
          #include <opaque_fragment>`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = bm.glow + wand(bm.rough, bm.metal, bm.alb, inverseTransformDirection(normal, viewMatrix));');
    };
    m.customProgramCacheKey = () => 'boden';
    return m;
  };

  // ---- hang it in
  const disc = (PART_ADDED['07-world']?.island || []).find(o => o.geometry?.type === 'CircleGeometry');
  const sechseck = stage.children.find(o => o.material === floorMat);
  for (const [o, hex] of [[disc, 0], [sechseck, 1]]) if (o) { o.updateMatrix(); o.material.map?.dispose?.(); if (o.material !== floorMat) o.material.dispose(); o.material = material(o.matrix.clone(), hex); }
  stage.userData.edges?.material.color.set(0x8a6a30);                             // the platform: bronze instead of neon
  stage.children.find(o => o.geometry?.type === 'CylinderGeometry')?.material.setValues({ color: 0x4a3618, metalness: .9, roughness: .42 });

  // ---- which motif, and the slow change
  let jetzt = FEST >= 0 ? FEST : 0, dauer = 6, weg = 1, kap = null, dropDone = false;
  V.uA.value = V.uB.value = jetzt;
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };
  const zeige = (i, bars) => {
    if (i < 0 || i === jetzt) return;
    V.uA.value = V.uB.value; V.uB.value = i; jetzt = i;
    if (bars > 0) { dauer = bars; weg = 0; V.uR.value = 8; } else { V.uA.value = i; weg = 1; V.uR.value = 40; }
  };
  const wahl = st => { const set = Q.get('umbau') || String(st.kapitel.welt || '').split(':')[1], l = SETS[set] || NAMEN; return l; };
  window.BODEN = { liste: NAMEN.slice(), zeig: (name, bars = 6) => zeige(NAMEN.indexOf(name), bars), get jetzt() { return NAMEN[jetzt]; } };
  STREAM.on('drop', () => {
    if (FEST >= 0 || dropDone || !STREAM.st?.kapitel) return;
    dropDone = true; const l = wahl(STREAM.st), i = l.indexOf(NAMEN[jetzt]); zeige(NAMEN.indexOf(l[(i + 1) % l.length]), 6);
  });

  // ---- the one slow thing
  let ring = 0, ringT = -9, takt = 0, zyklus = -1;
  const band = new Float32Array(24);
  updaters.push((t, dt) => {
    const st = STREAM.st; if (!st?.kapitel) return;
    const bar = STREAM.bar();
    if (st.kapitel.id !== kap) {
      const erst = kap === null; kap = st.kapitel.id; dropDone = false;
      const h = hash(kap), l = wahl(st); V.uSeed.value = (h % 628) / 100;
      if (FEST < 0) { let n = l[h % l.length]; if (n === NAMEN[jetzt]) n = l[(h + 1) % l.length]; zeige(NAMEN.indexOf(n), erst ? 0 : 8); }
    }
    if (weg < 1) { weg = Math.min(1, weg + dt / (dauer * 240 / STREAM.bpm)); const k = weg * weg * (3 - 2 * weg); V.uR.value = weg < 1 ? 8 + 25 * k : 40; if (weg >= 1) V.uA.value = V.uB.value; }
    V.uT.value = t; V.uBar.value = bar;
    V.uMusik.value += (Math.min(1, A.bass * .8 + STREAM.energie * .4) - V.uMusik.value) * (1 - Math.exp(-dt * .9));
    V.uWachs.value = FEST >= 0 ? .92 : Math.min(1, .45 + Math.max(0, st.kapitel_takt) / (st.kapitel.takte * 1.1));
    // rings: one per bar while the kick runs, its strength from the bass
    const b = Math.floor(bar);
    if (b !== takt) { takt = b; if (st.kick && t - ringT > 1.2) { V.uRt.value[ring = (ring + 1) % 6] = t; ringT = t; } }
    // sand: a new figure every 8 bars from the strongest bands of the spectrum
    for (let i = 0; i < 24; i++) band[i] += ((audioData[2 + i * 5] + audioData[4 + i * 5]) / 510 - band[i]) * (1 - Math.exp(-dt * .7));
    const z = Math.floor((bar - 1) / 8), ph = (bar - 1) / 8 - z, s = x => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
    V.uForm.value = s(ph / .4) * (1 - s((ph - .82) / .18));
    if (z !== zyklus) {
      zyklus = z; let lo = 0, hi = 8; for (let i = 1; i < 8; i++) if (band[i] > band[lo]) lo = i; for (let i = 9; i < 24; i++) if (band[i] > band[hi]) hi = i;
      const n = 3 + (lo + z) % 4, m = 7 + (hi + z * 3) % 6; V.uChl.value.set(n, m === n ? m + 2 : m, 4 + (lo + z * 5) % 5, 10 + (hi + z) % 5);
    }
  });
}
