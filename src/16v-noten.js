// Cypher Vision · 16v-noten (classic script, ?welt=insel&stream=1): visuals built straight from the notes that are being played, so
// viewers see that the music is written and played here. The notes come from the real Strudel texts (window.LIVECODE, 16u) read a few
// bars ahead, with the swing of the text, on the studio's clock (window.STREAM). Nothing blinks: every light has a soft tail.
// The wall (16v-wand) takes them into its programme every second or third picture (16 to 32 bars, on phrase starts); the interlude
// 'noten' (16i) shows one full frame. ?noten=<name> keeps one on the wall, &voll=1 full frame.
// window.NOTEN: liste(), prepare(name) -> handle { name, tex, takte, render(), blit(target), frei() }, score, mess.
{
  const S = window.STREAM, Q = new URLSearchParams(location.search), FEST = Q.get('noten');
  const W = 1280, H = 720, REIHEN_MAX = 14, MASCHINE = 100, TON_FARBE = { bass: '#ff5d73', lead: '#6cc6ff', pad: '#c79bff', keys: '#8df0e6', stab: '#ff8fc7', acid: '#5ce1a5' }, MAXN = 2048, VOR = 4;
  const N = window.NOTEN = { fest: FEST, mess: { ms: [], frames: [], onset: [], js: [], gpu: [], bau: [] } };

  // ================================================================ the score: the notes of the bars around now, in beats
  // true while one of these pictures is (coming) full screen as an interlude: the code panel stays away then (16u)
  Object.defineProperty(N, 'voll', { get: () => window.ZWISCHEN?.jetzt === 'noten' });
  const sc = N.score = { n: 0, bar: -1e9, ver: 0, on: new Float64Array(MAXN), off: new Float64Array(MAXN), vel: new Float32Array(MAXN), pit: new Float32Array(MAXN),
    row: new Uint8Array(MAXN), a: new Int32Array(MAXN), b: new Int32Array(MAXN), rows: [], hist: new Map(), texte: new Map() };
  // the top level parts of a stack with their own modifiers
  const teile = text => {
    if (!/^\s*stack\s*\(/.test(text)) return [{ t: text, at: 0, aussen: '' }];
    const out = []; let tiefe = 0, q = false, a = text.indexOf('(') + 1, zu = text.length;
    for (let i = text.indexOf('('); i < text.length; i++) { const c = text[i]; if (c === '"') q = !q; if (q) continue;
      if (c === '(' || c === '[') tiefe++; if (c === ')' || c === ']') tiefe--;
      if (c === ',' && tiefe === 1) { out.push({ t: text.slice(a, i), at: a }); a = i + 1; }
      if (tiefe === 0) { zu = i; break; } }
    out.push({ t: text.slice(a, zu), at: a }); const aussen = text.slice(zu + 1); for (const p of out) p.aussen = aussen; return out;
  };
  const zahl = (s, re, d) => { const m = re.exec(s); return m ? +m[1] : d; };
  const mods = s => { const t = s.replace(/"[^"]*"/g, '""'), sw = /\.swingBy\(\s*([\d.\/-]+)\s*,\s*(\d+)/.exec(t), sw2 = /\.swing\(\s*(\d+)/.exec(t);
    const x = v => { const [p, q] = String(v).split('/'); return q ? p / q : +p; };
    return { swing: sw ? x(sw[1]) : sw2 ? 1 / 3 : 0, sn: sw ? +sw[2] : sw2 ? +sw2[1] : 1, late: zahl(t, /\.late\(\s*([\d.]+)/, 0) - zahl(t, /\.early\(\s*([\d.]+)/, 0), tempo: zahl(t, /\.fast\(\s*([\d.]+)/, 1) / zahl(t, /\.slow\(\s*([\d.]+)/, 1) }; };
  const HALB = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const tonhoehe = s => { const m = /^([a-g])([#bs]*)(-?\d)?$/i.exec(s); if (m) return HALB[m[1].toLowerCase()] + [...m[2]].reduce((x, c) => x + (c === 'b' ? -1 : 1), 0) + 12 * (+(m[3] ?? 3) + 1); const z = parseFloat(s); return Number.isFinite(z) ? z : -1; };
  // events of one stream text in the cycle cyc: [{ name, von (cycles, absolute), bis, vel, pit, a, b }]
  const ereignisse = (strom, text, cyc, out) => {
    const L = window.LIVECODE;
    for (const p of teile(text)) {
      const q = /\b(note|s|n)\("([^"]*)"\)/.exec(p.t); if (!q) continue;
      const m = mods(p.t), mo = mods(p.aussen || ''), tempo = m.tempo * mo.tempo, late = m.late + mo.late, sw = m.swing || mo.swing, sn = m.swing ? m.sn : mo.sn;
      const vs = /\.velocity\(\s*"([^"]*)"/.exec(p.t), vk = vs ? 1 : zahl(p.t, /\.velocity\(\s*([\d.]+)/, .8);
      for (let c = Math.floor((cyc - late) * tempo - 1e-6) - (late ? 1 : 0); c < (cyc + 1 - late) * tempo; c++) {
        const noten = L.aktiv(q[0], c), vl = vs ? L.aktiv(`s("${vs[1]}")`, c) : null;
        for (const b of noten) {
          let von = (c + b.von) / tempo + late; const dauer = (b.bis - b.von) / tempo;
          if (sw) { const x = von * sn; if (x - Math.floor(x + 1e-6) >= .5 - 1e-6) von += sw / 2 / sn; }
          if (von < cyc - 1e-6 || von >= cyc + 1 - 1e-6) continue;
          const wort = q[0].slice(b.a, b.b), at = p.at + q.index + b.a;
          let vel = vk; if (vl) { const v = vl.find(v => v.von <= b.von + 1e-6 && v.bis > b.von + 1e-6); vel = v ? parseFloat(`s("${vs[1]}")`.slice(v.a, v.b)) : .8; }
          if (!(vel > .001)) continue;
          out.push({ name: strom === 1 ? wort.split(':')[0] : '', von, bis: von + dauer, vel, pit: strom === 1 ? -1 : tonhoehe(wort), a: at, b: at + wort.length });
        }
      }
    }
    return out;
  };
  const ORDNUNG = { bd: 0, sd: 2, cp: 3, rim: 4, hh: 5, sh: 6, oh: 7, rd: 8, cr: 9, lt: 10, mt: 11, ht: 12, tom: 13, perc: 14, cb: 15, tb: 16, break: 17 };
  // what a voice is, never which device plays it
  const ART = [[/pad|juno|string|choir/i, 'pad'], [/bass|sub|303/i, 'bass'], [/pluck/i, 'pluck'], [/lead/i, 'lead'], [/stab|chord/i, 'chords'], [/piano|keys|rhodes|organ/i, 'keys'], [/bell|ping|mallet|kalimba/i, 'bells'],
    [/groove|box|^tk[- ]/i, 'groove'], [/drum|perc|conga|bongo/i, 'perc'], [/vox|voice|vocal/i, 'voice'], [/synth|dx|saw|square|fm/i, 'synth']];
  const neutral = l => ART.find(a => a[0].test(l))?.[1] ?? l;
  // a voice's name on screen: the drum sound, 'bass', 'groove box', else the instrument from the studio's step map
  const benenne = (strom, name) => { const L = window.LIVECODE; if (strom >= MASCHINE) return name; if (strom === 1) return L.name(name); const k = L.klang(strom), v = L.karte?.stroeme?.find(s => s.strom === strom)?.stimmen[0]?.name;
    return neutral((k === 'synth' || k === 'part') && v ? L.name(v) : k === 'part' ? 'synth' : k); };
  const reihe = (strom, name) => {
    let i = sc.rows.findIndex(r => r.strom === strom && r.name === name);
    if (i >= 0) return i;
    if (sc.rows.length >= REIHEN_MAX) return sc.rows.length - 1;
    const L = window.LIVECODE, drum = strom === 1, hex = (strom >= MASCHINE ? TON_FARBE[name] || '#b9e86a' : L.farbe[strom]) || '#ffffff', color = new THREE.Color(hex);
    if (drum) color.offsetHSL(((ORDNUNG[name] ?? 6) % 8) * .031 - .02, 0, (name === 'bd' ? 0 : (ORDNUNG[name] ?? 1) % 2 ? .06 : -.05));
    const label = benenne(strom, name);
    sc.rows.push({ strom, name, drum, label, hex: '#' + color.getHexString(), color, key: strom + ':' + name, sort: folge(strom, name) });
    return sc.rows.length - 1;
  };
  const folge = (strom, name) => strom === 1 ? ORDNUNG[name] ?? 18 : strom >= MASCHINE ? (name === 'bass' ? 19 : 19.5) : 20 + strom;
  let sig = '', quelle = null, gelesen = -1e9;

  // ---- the groove boxes (GET /maschinen, tools/maschinen.py): what they play is in no Strudel text. Their drums share the drum rows,
  // a pitched track has its own row (strom = MASCHINE + place * 10 + track)
  let masch = new Map(), maschSig = '[]', gut = 0;
  const setze = neu => { const s = JSON.stringify([...neu]); if (s !== maschSig) { maschSig = s; masch = neu; gelesen = -1e9; } };
  N.leeren = () => setze(new Map());
  N.holen = async () => {
    if (!S.st) return;
    let liste;
    try { const r = await fetch('/maschinen'); if (!r.ok) return N.leeren(); liste = await r.json(); }   // a server without the path: no machine rows
    catch (e) { if (Date.now() - gut > 30000) N.leeren(); return; }
    gut = Date.now();
    const jetzt = S.beat(), neu = new Map(liste.map(m => [m.platz + ':' + m.spur, m]));
    for (const [k, alt] of masch) {
      // the studio only reports what runs now: what ran before stays behind the line. A muted track goes at once
      const da = neu.get(k), ab = da && Math.min(...da.laeufe.map(l => l.ab));
      const war = alt.laeufe.filter(l => da ? l.ab < ab : l.bis != null && l.bis <= jetzt + 1).map(l => da ? { ...l, bis: Math.min(l.bis ?? ab, ab) } : l).filter(l => l.bis > jetzt - 24);
      if (war.length) neu.set(k, da ? { ...da, laeufe: [...war, ...da.laeufe] } : { ...alt, laeufe: war });
    }
    setze(neu);
  };
  setInterval(N.holen, 1000);
  // the onsets of the boxes in [von, bis) beats, as the studio's core picks them: pass n after the launch, the last pass before a
  // change (l) and the fill (f) have their own list. Swing is already in the beats
  const maschine = (von, bis, aus) => {
    for (const m of masch.values()) for (const l of m.laeufe) {
      const P = l.laenge, K = l.schleife.length; if (!(P > 0)) continue;
      for (let n = Math.max(0, Math.floor((von - l.ab) / P)); ; n++) {
        const start = l.ab + n * P; if (start >= bis || (l.bis != null && start >= l.bis - 1e-6)) break;
        const p = l.passe[(!l.by_beat && !n) || !K ? l.einlauf : l.schleife[(l.by_beat ? Math.floor(start / P + 1e-6) : n - 1) % K]];
        for (const [b, len, vel, ton] of l.bis != null && p.l && l.bis <= start + P + 1e-6 ? p.l : m.fill >= .5 && p.f ? p.f : p.n) {
          const t = start + b; if (t >= von - 1e-6 && t < bis - 1e-6 && (l.bis == null || t < l.bis - 1e-6)) aus(m, t, len, vel, ton);
        }
      }
    }
  };
  // the same as sixteenth rasters of one bar, per drum name or role (16m-rennen)
  N.zeilenMaschinen = cyc => {
    const r = new Map();
    maschine(cyc * 4, cyc * 4 + 4, (m, t, len, vel, ton) => { const name = typeof ton === 'string' ? ton : m.rolle; if (!r.has(name)) r.set(name, Array(16).fill('.')); r.get(name)[Math.max(0, Math.min(15, Math.floor((t - cyc * 4) * 4 + 1e-6)))] = 'x'; });
    return [...r].map(([name, s]) => ({ name, raster: s.join('') }));
  };
  // more rows than fit: the hats become one row, then the rarer drums go. Kick and bass always stay
  const deckel = alle => {
    const da = () => new Set(alle.map(e => e.strom + ':' + e.name));
    let hats = false;
    if (da().size > REIHEN_MAX) for (const e of alle) if (e.strom === 1 && e.name === 'oh') { e.name = 'hh'; hats = true; }
    const zuviel = da().size - REIHEN_MAX;
    if (zuviel > 0) {
      const weg = new Set([...da()].map(k => { const [s, n] = k.split(':'); return { k, s: +s, n }; }).filter(x => (x.s === 1 && x.n !== 'bd' && x.n !== 'hh') || (x.s >= MASCHINE && x.n !== 'bass'))
        .sort((x, y) => folge(y.s, y.n) - folge(x.s, x.n)).slice(0, zuviel).map(x => x.k));
      alle = alle.filter(e => !weg.has(e.strom + ':' + e.name));
    }
    return { alle, hats };
  };
  const baue = cyc => {
    const L = window.LIVECODE; L.stimmen(cyc);                              // also fetches the studio's step map (instrument names)
    const hoer = S.st?.an, muster = L.muster.filter(m => !hoer || hoer.includes(m.strom));
    let alle = [];
    for (let c = cyc - 1; c <= cyc + VOR; c++) for (const m of muster) {
      const t = sc.texte.get(m.strom), ab = (m.ab_beat || 0) / 4, ev = [];
      try { ereignisse(m.strom, m.text, c, ev); if (t?.alt && c < ab) { ev.length = 0; ereignisse(m.strom, t.alt, c, ev); } } catch (e) { console.warn('noten: text', m.strom, e.message); }
      for (const x of ev) { x.strom = m.strom; alle.push(x); }
    }
    maschine((cyc - 1) * 4, (cyc + VOR + 1) * 4, (m, t, len, vel, ton) => { const drum = typeof ton === 'string';
      alle.push({ strom: drum ? 1 : MASCHINE + m.platz * 10 + m.spur, name: drum ? ton : m.rolle, von: t / 4, bis: (t + len) / 4, vel, pit: drum ? -1 : ton, a: 0, b: 0 }); });
    let hats; ({ alle, hats } = deckel(alle));
    // rows in a fixed order: drums first, then the streams; a row that no longer sounds is dropped
    const da = new Set(alle.map(e => e.strom + ':' + e.name));
    if (sc.rows.some(r => !da.has(r.key)) || [...da].some(k => !sc.rows.some(r => r.key === k))) {
      sc.rows.length = 0;
      const neu = [...da].map(k => { const [s, n] = k.split(':'); return [+s, n]; }).sort((x, y) => folge(x[0], x[1]) - folge(y[0], y[1]) || x[0] - y[0]);
      for (const [s, n] of neu) reihe(s, n);
      sc.ver++;
    }
    const gleich = {}; for (const r of sc.rows) { const l = hats && r.key === '1:hh' ? 'hats' : benenne(r.strom, r.name), k = gleich[l] = (gleich[l] || 0) + 1; r.label = k > 1 ? l + ' ' + k : l; }
    alle.sort((x, y) => x.von - y.von);
    let n = 0;
    for (const e of alle) { if (n >= MAXN) break; sc.on[n] = e.von * 4; sc.off[n] = e.bis * 4; sc.vel[n] = e.vel; sc.pit[n] = e.pit; sc.row[n] = reihe(e.strom, e.name); sc.a[n] = e.a; sc.b[n] = e.b; n++; }
    sc.n = n; sc.bar = cyc; sc.ver++;
    // what was played stays (the loom weaves sixteen bars of it)
    const h = []; for (let i = 0; i < n; i++) if (sc.on[i] >= cyc * 4 && sc.on[i] < cyc * 4 + 4) h.push([sc.on[i], sc.off[i], sc.rows[sc.row[i]].key, sc.vel[i]]);
    sc.hist.set(cyc, h); for (const k of sc.hist.keys()) if (k < cyc - 34 || k > cyc) sc.hist.delete(k);
  };
  const tick = N.tick = () => {
    const L = window.LIVECODE; if (!L || !S.st) return;
    const cyc = Math.floor(S.beat() / 4);
    if (L.muster !== quelle) {
      quelle = L.muster; let s = '';
      for (const m of L.muster) { s += m.strom + m.text; const t = sc.texte.get(m.strom); if (!t) sc.texte.set(m.strom, { text: m.text, alt: null }); else if (t.text !== m.text) { t.alt = t.text; t.text = m.text; } }
      if (s !== sig) { sig = s; gelesen = -1e9; }
    }
    let an = false; if (S.st !== tick.st) { tick.st = S.st; const a = S.st.an?.join(); an = a !== tick.an; tick.an = a; }   // the programme file is read anew every second
    if (cyc !== sc.bar || gelesen !== sc.bar || an) { baue(cyc); gelesen = sc.bar; }
  };
  updaters.push(tick);

  // ================================================================ tools for the visuals
  const tool = N.tool = {};
  const O = tool.O = new THREE.Object3D(), farbe = tool.farbe = new THREE.Color();
  tool.env = () => { if (!tool._env) { const p = new THREE.PMREMGenerator(renderer), r = new RoomEnvironment(); tool._env = p.fromScene(r, .04); p.dispose(); r.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } return tool._env.texture; };
  // a lit room: background, fog, soft sky light, one warm key light with shadows and a cool rim
  tool.raum = (o = {}) => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(o.bg ?? 0x070a12); scene.fog = new THREE.Fog(o.bg ?? 0x070a12, o.nah ?? 30, o.fern ?? 80);
    scene.environment = tool.env(); scene.environmentIntensity = o.env ?? .35;
    scene.add(new THREE.HemisphereLight(0x8fa6d8, 0x1a1008, o.hemi ?? .7));
    const key = new THREE.DirectionalLight(o.licht ?? 0xffe4c4, o.stark ?? 2.6); key.position.set(...(o.von ?? [-9, 16, 8])); key.castShadow = true;
    const d = o.weit ?? 16, c = key.shadow.camera; key.shadow.mapSize.set(1024, 1024); c.left = c.bottom = -d; c.right = c.top = d; c.near = 1; c.far = 60; key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 4;
    if (o.ziel) key.target.position.set(...o.ziel); scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0x6688ff, o.rim ?? 1.1); rim.position.set(12, 6, -14); scene.add(rim);
    return scene;
  };
  // a box with soft edges, unit size
  tool.stein = (r = .08) => { const s = new THREE.Shape(), h = .5 - r;
    s.moveTo(-h, -.5); s.lineTo(h, -.5); s.quadraticCurveTo(.5, -.5, .5, -h); s.lineTo(.5, h); s.quadraticCurveTo(.5, .5, h, .5); s.lineTo(-h, .5); s.quadraticCurveTo(-.5, .5, -.5, h); s.lineTo(-.5, -h); s.quadraticCurveTo(-.5, -.5, -h, -.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1 - 2 * r, bevelEnabled: true, bevelSize: r * .7, bevelThickness: r, bevelOffset: -r * .7, bevelSegments: 3, curveSegments: 6 });
    g.translate(0, 0, -(1 - 2 * r) / 2); return g; };
  // instances whose colour also glows by a per instance value
  tool.glueh = (geo, p, n, grund = .06) => {
    const Mat = p.clearcoat != null || p.transmission != null ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, mat = new Mat(p);
    const g = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aGlow', g);
    mat.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
      sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (${grund.toFixed(3)} + vGlow);`); };
    mat.customProgramCacheKey = () => 'noten-glow' + grund;
    const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
    farbe.setRGB(1, 1, 1); for (let i = 0; i < n; i++) m.setColorAt(i, farbe);
    m.glow = g; return m;
  };
  tool.setz = (m, i, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { O.position.set(x, y, z); O.scale.set(sx, sy, sz); O.rotation.set(rx, ry, rz); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
  tool.frisch = m => { m.instanceMatrix.needsUpdate = true; if (m.glow) m.glow.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
  // lettering on its own canvas; h = height in the world
  tool.text = (text, o = {}) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = `${o.fett ?? 700} 72px Ansage, sans-serif`;
    g.font = font; c.width = Math.ceil(g.measureText(text).width) + 24; c.height = 104; g.font = font; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 10; g.fillStyle = o.farbe ?? '#f4efe6'; g.fillText(text, 12, 54);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const h = o.h ?? 1, w = h * c.width / c.height;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, depthTest: o.tiefe ?? false, toneMapped: false }));
    m.renderOrder = 10; m.breite = w; return m;
  };
  // a soft round light on the floor or in the air (additive)
  tool.schein = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
  // a soft light far back in the colours of the chapter
  tool.himmel = (scene, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tool.schein(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.position.set(x, y, z); scene.add(m); return k => { const F = window.UMBAU?.farben; if (F) m.material.color.copy(F.a).lerp(F.b, .35); else m.material.color.set(0x3a4f8a); m.material.color.multiplyScalar(k * .5); }; };
  // the names of the voices as a legend that sits in the camera's view (right side, under the clock: the stream's own lines
  // lie top left and bottom left); a hit makes its dot breathe
  tool.legende = (cam, o = {}) => {
    const g = new THREE.Group(), d = 10, hh = Math.tan(cam.fov * Math.PI / 360) * d, hw = hh * W / H, z = hh * .105;
    const dot = new THREE.SphereGeometry(z * .26, 20, 14), titel = tool.text(o.titel ?? 'played live from code', { h: z * 1.05, farbe: '#d9d2c4', fett: 600 });
    titel.position.set(hw - titel.breite / 2 - z * .5, hh - z * 2.4, -d); g.add(titel);
    const dots = sc.rows.map((r, i) => { const x = hw - z * .9, y = hh - z * 3.8 - i * z * .92;
      const p = new THREE.Mesh(dot, new THREE.MeshBasicMaterial({ color: r.color, fog: false, depthTest: false, toneMapped: false })); p.position.set(x, y, -d); p.renderOrder = 10; g.add(p);
      const t = tool.text(r.label, { h: z * .9 }); t.position.set(x - z * .45 - t.breite / 2, y, -d); g.add(t); return p; });
    cam.add(g);
    return env => { for (let i = 0; i < dots.length; i++) { const k = 1 + .85 * (env[i] || 0); dots[i].scale.setScalar(k); } };
  };
  // how strongly every row sounds right now: env (1 at the onset, soft tail), age in beats since the last onset
  const env = tool.env14 = new Float32Array(16), alter = tool.alter = new Float32Array(16);
  const huelle = beat => { env.fill(0); alter.fill(99); for (let i = 0; i < sc.n; i++) { const d = beat - sc.on[i]; if (d < 0) break; const r = sc.row[i]; if (d < alter[r]) { alter[r] = d; env[r] = Math.exp(-d * 2.6) * (.45 + .55 * Math.min(1, sc.vel[i] / .8)); } } };
  tool.kraft = v => .45 + .55 * Math.min(1, v / .8);

  // ================================================================ the visuals: each builds { scene, cam, frame(beat, dt) }
  const V = N.V = {};

  // ---- 2 · piano roll: stones ride the rails towards the line and touch it exactly when they sound
  V.roll = () => {
    const rows = sc.rows.slice(), nr = rows.length, scene = tool.raum({ bg: 0x080b15, nah: 34, fern: 66, von: [-10, 15, 4], ziel: [0, 0, -10], weit: 22 }), cam = new THREE.PerspectiveCamera(44, W / H, .5, 120);
    const breit = rows.map(r => r.drum ? 1.7 : 3.4), gap = .35, total = breit.reduce((a, b) => a + b + gap, -gap), k = Math.min(1.35, 19 / total);
    let x = -total / 2; const mitte = breit.map(b => { const m = (x + b / 2) * k; x += b + gap; return m; }); for (let i = 0; i < nr; i++) breit[i] *= k;
    const U = 3.6, SICHT = 13, span = total * k;
    // the voice keeps its hue, pulled towards the chapter's colours and dulled; neighbours alternate in lightness
    const F = window.UMBAU?.farben, hsl = {}, ton = rows.map((v, i) => { const c = v.color.clone(); if (F) c.lerp([F.a, F.b, F.c][i % 3], .42); c.getHSL(hsl, THREE.SRGBColorSpace);
      return c.setHSL(hsl.h, Math.min(hsl.s, .46), v.name === 'bd' ? .62 : i % 2 ? .54 : .38, THREE.SRGBColorSpace); });
    cam.position.set(0, span * .42 + 3.6, span * .5 + 5.4); cam.lookAt(0, -2.3, -span * .3 - 2); cam.updateMatrixWorld(); scene.add(cam);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(90, 100), new THREE.MeshStandardMaterial({ color: 0x141821, roughness: .42, metalness: .55 })); deck.rotation.x = -Math.PI / 2; deck.position.set(0, -.02, -40); deck.receiveShadow = true; scene.add(deck);
    const horizont = tool.himmel(scene, 0, 2, -62, 90, 30);
    // rails and the sleepers that travel with the music
    const schiene = tool.glueh(new THREE.CylinderGeometry(.045, .045, 60, 10), { color: 0xffffff, metalness: .9, roughness: .25 }, nr * 2, 0); scene.add(schiene);
    rows.forEach((r, i) => { farbe.set(0x8d94a8).lerp(ton[i], .35); for (let s = 0; s < 2; s++) { tool.setz(schiene, i * 2 + s, mitte[i] + (s - .5) * breit[i] * .86, .07, -28, 1, 1, 1, Math.PI / 2); schiene.setColorAt(i * 2 + s, farbe); } });
    const NS = 20, schwelle = new THREE.InstancedMesh(tool.stein(.12), new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: .7, metalness: .15 }), NS); schwelle.receiveShadow = true; schwelle.frustumCulled = false; scene.add(schwelle);
    const takt = new THREE.InstancedMesh(new THREE.BoxGeometry(span + 1.6, .05, .09), new THREE.MeshBasicMaterial({ color: 0x8a96b8 }), 6); takt.frustumCulled = false; scene.add(takt);
    // posts left and right give the depth
    const NP = 24, pfosten = tool.glueh(tool.stein(.14), { color: 0xffffff, roughness: .35, metalness: .7 }, NP, .12); pfosten.castShadow = true; scene.add(pfosten);
    // the line and one key per lane
    const linie = new THREE.Mesh(new THREE.BoxGeometry(span + 1.4, .07, .12), new THREE.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffe2b0, emissiveIntensity: .9 })); linie.position.set(0, .05, .06); scene.add(linie);
    const taste = tool.glueh(tool.stein(.14), { color: 0xffffff, roughness: .45, metalness: .55 }, nr, .08); taste.castShadow = taste.receiveShadow = true; scene.add(taste);
    rows.forEach((r, i) => taste.setColorAt(i, ton[i]));
    const namen = rows.map((r, i) => { const t = tool.text(r.label, { h: .62 }); const s = Math.min(1, breit[i] * 1.06 / t.breite); t.scale.setScalar(s); t.rotation.x = -.75; t.position.set(mitte[i], .25, 2.15 + (i % 2) * .42); scene.add(t); return t; });
    const NSTEIN = 320, steine = tool.glueh(tool.stein(.14), { color: 0xffffff, roughness: .46, metalness: .42, clearcoat: .3, clearcoatRoughness: .35 }, NSTEIN, .1); steine.castShadow = steine.receiveShadow = true; scene.add(steine);
    const map = tool.schein(), NR = 48, welle = new THREE.InstancedMesh(new THREE.RingGeometry(.82, 1, 48), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), NR); welle.frustumCulled = false; scene.add(welle);
    const licht = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), nr); licht.frustumCulled = false; scene.add(licht);
    for (let i = 0; i < NR; i++) welle.setColorAt(i, farbe.set(0)); for (let i = 0; i < nr; i++) licht.setColorAt(i, farbe.set(0));
    const lo = new Float32Array(16), hi = new Float32Array(16);
    let ver = -1;
    return { scene, cam, frame(beat) {
      if (ver !== sc.ver) { ver = sc.ver; lo.fill(999); hi.fill(-999); for (let i = 0; i < sc.n; i++) { const r = sc.row[i], p = sc.pit[i]; if (p >= 0) { if (p < lo[r]) lo[r] = p; if (p > hi[r]) hi[r] = p; } } }
      let ns = 0, nw = 0; horizont(.55 + env[0] * .12);
      for (let i = 0; i < sc.n && ns < NSTEIN; i++) {
        const on = sc.on[i], dist = on - beat; if (dist > SICHT) break;
        const r = sc.row[i], row = rows[r]; if (!row) continue;
        const dauer = sc.off[i] - on, len = Math.max(.55, Math.min(dauer, 3) * U * .9), kraft = tool.kraft(sc.vel[i]);
        const d = -dist;                                            // beats since the onset
        if (d >= 0 && d < 1.6 && nw < NR) { const g = .35 + d * 1.5, a = Math.exp(-d * 3) * .55 * kraft; tool.setz(welle, nw, mitte[r], .05 + nw * .0008, .1, g * breit[r] * .62, g * breit[r] * .62, 1, -Math.PI / 2); welle.setColorAt(nw++, farbe.copy(ton[r]).multiplyScalar(a)); }
        const vorn = Math.min(0, -dist * U), hinten = vorn - len;    // the front touches the line exactly at the onset
        const rest = Math.max(0, d - Math.max(.25, Math.min(dauer, 3)));
        if (rest > .7) continue;
        const weg = 1 - Math.min(1, rest / .7), eat = d > 0 ? Math.max(.12, 1 - d / Math.max(.25, Math.min(dauer, 3))) : 1, l = len * eat * weg;
        if (l < .02) continue;
        const hat = sc.pit[i] >= 0 && hi[r] > lo[r], q = hat ? (sc.pit[i] - lo[r]) / (hi[r] - lo[r]) : .5;
        const w = row.drum ? breit[r] * .78 : breit[r] * .36, h = (row.name === 'bd' ? .78 : row.drum ? .5 : .46 + q * .5) * (.75 + .25 * kraft);
        const X = mitte[r] + (row.drum ? 0 : (q - .5) * breit[r] * .52);
        tool.setz(steine, ns, X, h / 2 * weg + .09, d > 0 ? -l / 2 : (vorn + hinten) / 2, w, h * weg, l);
        steine.setColorAt(ns, ton[r]);
        steine.glow.array[ns] = d >= 0 ? Math.exp(-d * 2.2) * 1.5 * kraft : .1 * Math.max(0, 1 - dist / 3);
        ns++;
      }
      steine.count = ns; welle.count = nw; tool.frisch(steine); tool.frisch(welle);
      for (let i = 0; i < nr; i++) { const e = env[i], a = alter[i], tauch = a < 3 ? Math.exp(-a * 5) * .17 : 0;
        tool.setz(taste, i, mitte[i], .11 - tauch, .68, breit[i] * .92, .2, 1.02); taste.glow.array[i] = e * 1.25;
        tool.setz(licht, i, mitte[i], .06, .35, breit[i] * 2.1, 3.4, 1, -Math.PI / 2); licht.setColorAt(i, farbe.copy(ton[i]).multiplyScalar(e * .5)); }
      tool.frisch(taste); tool.frisch(licht);
      for (let j = 0; j < NS; j++) { let z = -((j - beat) % NS + NS) % NS; z = z * U + 0; const zz = z < -SICHT * U - 8 ? z + NS * U : z; tool.setz(schwelle, j, 0, .0, zz - .2, span + 1, .05, .34); }
      tool.frisch(schwelle);
      for (let j = 0; j < 6; j++) { const b = Math.floor(beat / 4) + j; tool.setz(takt, j, 0, .045, -(b * 4 - beat) * U); if (b * 4 < beat) tool.setz(takt, j, 0, -1, 0); }
      tool.frisch(takt);
      for (let j = 0; j < NP; j++) { const side = j % 2 ? 1 : -1, n = j >> 1, z = -((n * 2 - beat * .5) % NP + NP) % NP * U * 1.1 + 4, stark = Math.exp(-((beat % 4 + 4) % 4) * 1.4);
        tool.setz(pfosten, j, side * (span / 2 + 2.3), 1.5, z, .28, 3, .28); pfosten.setColorAt(j, farbe.set(n % 4 ? 0x39415c : 0x8a6a48)); pfosten.glow.array[j] = stark * .25; }
      tool.frisch(pfosten);
    } };
  };

  // ---- 3 · orbit: the bar as a circle, one brass ring per voice, pearls on the onsets, the hand runs round and pearls throw waves
  V.orbit = () => {
    const rows = sc.rows.slice(), nr = rows.length, scene = tool.raum({ bg: 0x05070d, nah: 24, fern: 50, von: [-8, 12, -3], weit: 13, env: .55, stark: 2.3 }), cam = new THREE.PerspectiveCamera(40, W / H, .5, 80);
    const ab = Math.min(.82, 7.2 / Math.max(1, nr)), R0 = 2.1, radius = i => R0 + (nr - 1 - i) * ab, aussen = R0 + nr * ab + .3;   // kick outermost
    const d = aussen * 2.15 + 2.8; scene.add(cam);
    const NW = 24, wu = { uW: { value: Array.from({ length: NW }, () => new THREE.Vector4(0, 0, 99, 0)) }, uC: { value: Array.from({ length: NW }, () => new THREE.Vector3()) } };
    const wasser = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: .46, metalness: .7 });
    wasser.onBeforeCompile = sh => { Object.assign(sh.uniforms, wu);
      sh.vertexShader = `uniform vec4 uW[${NW}]; uniform vec3 uC[${NW}]; varying vec3 vWelle;
        vec3 welle(vec2 p){ vec3 r = vec3(0.); vWelle = vec3(0.);      // height and slope
          for (int i = 0; i < ${NW}; i++) { float age = uW[i].z, a = uW[i].w; if (a <= 0.) continue; vec2 q = p - uW[i].xy; float l = length(q) + 1e-3, s = l - age * 2.6, e = exp(-s * s * 5. - age * 1.9) * a * smoothstep(0., .12, age);
            r.x += sin(s * 5.5) * e * .06; r.yz += q / l * (cos(s * 5.5) * 5.5 - 10. * s * sin(s * 5.5)) * e * .06;
            vWelle += uC[i] * e * max(0., sin(s * 5.5) * .6 + .4); }
          return r; }
        ` + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 w_ = welle(vec2(position.x, -position.y)); vec3 objectNormal = normalize(vec3(-w_.y, w_.z, 1.));')
          .replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0., 0., w_.x);');
      sh.fragmentShader = 'varying vec3 vWelle;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vWelle * .2;'); };
    const flaeche = new THREE.Mesh(new THREE.PlaneGeometry(36, 30, 180, 150), wasser); flaeche.rotation.x = -Math.PI / 2; flaeche.position.y = -.22; flaeche.receiveShadow = true; flaeche.frustumCulled = false; scene.add(flaeche);
    const messing = new THREE.MeshStandardMaterial({ color: 0xb98d52, metalness: .95, roughness: .26 }), stahl = new THREE.MeshStandardMaterial({ color: 0xc9ced8, metalness: .95, roughness: .22 });
    const ringe = rows.map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(radius(i), .055, 10, 180), messing.clone()); m.material.color.lerp(r.color, .3); m.material.emissive.copy(r.color); m.material.emissiveIntensity = .04; m.rotation.x = Math.PI / 2; m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
    // step marks: a stud at each of the sixteen places of every ring, taller on the four beats
    const stifte = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .065, 1, 10), stahl, nr * 16); stifte.castShadow = true; stifte.frustumCulled = false; scene.add(stifte);
    const winkel = ph => ph * Math.PI * 2;                          // 0 = twelve o'clock (away from the viewer), clockwise
    for (let i = 0; i < nr; i++) for (let s = 0; s < 16; s++) { const a = winkel(s / 16), h = s % 4 ? .06 : .16; tool.setz(stifte, i * 16 + s, Math.sin(a) * radius(i), h / 2 - .02, -Math.cos(a) * radius(i), s % 4 ? .55 : 1, h, s % 4 ? .55 : 1); }
    tool.frisch(stifte);
    const aussenring = new THREE.Mesh(new THREE.TorusGeometry(aussen, .12, 14, 220), messing); aussenring.rotation.x = Math.PI / 2; aussenring.castShadow = true; scene.add(aussenring);
    const NT = 64, teil = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .06, .34), stahl, NT); for (let i = 0; i < NT; i++) { const a = winkel(i / NT), l = i % 4 ? 1 : 2; tool.setz(teil, i, Math.sin(a) * (aussen + .3 + l * .08), -.02, -Math.cos(a) * (aussen + .3 + l * .08), l, 1, l * .8, 0, -a); } scene.add(teil);
    const zeiger = new THREE.Group(); scene.add(zeiger);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.035, .09, aussen + .4, 12), stahl); arm.rotation.x = -Math.PI / 2; arm.position.set(0, .62, -(aussen + .4) / 2); arm.castShadow = true;
    const blatt = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, aussen - R0 + .5), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffdca0, emissiveIntensity: 1.3 })); blatt.position.set(0, .5, -(R0 - .3 + aussen) / 2);
    const gegen = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .28, 24), messing); gegen.position.set(0, .62, 1.05); gegen.castShadow = true;
    const stiel = new THREE.Mesh(new THREE.BoxGeometry(.09, .07, 1.1), stahl); stiel.position.set(0, .62, .5);
    zeiger.add(arm, blatt, gegen, stiel);
    const nabe = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [1.25, 0], [1.3, .1], [1.05, .2], [.95, .42], [.5, .6], [.22, .68], [.2, .85], [0, .9]].map(p => new THREE.Vector2(...p)), 64), messing); nabe.castShadow = nabe.receiveShadow = true; scene.add(nabe);
    const NP = 420, perlen = tool.glueh(new THREE.SphereGeometry(1, 28, 20), { color: 0xffffff, roughness: .08, metalness: .15, clearcoat: 1, clearcoatRoughness: .05 }, NP, .16); perlen.castShadow = true; scene.add(perlen);
    const leg = tool.legende(cam, { titel: 'one bar, live code' });
    let wi = 0;
    return { scene, cam, frame(beat, dt) {
      const bar = Math.floor(beat / 4) * 4, ph = (beat - bar) / 4;
      const schwenk = Math.sin(beat / 46) * .34;
      cam.position.set(Math.sin(schwenk) * d * .6, d * .74, Math.cos(schwenk) * d * .6); cam.lookAt(0, -.2, d * .03); cam.updateMatrixWorld();
      zeiger.rotation.y = -winkel(ph);
      // pearls: ahead of the hand this bar, behind it already the next one
      let np = 0; const W_ = wu.uW.value, C_ = wu.uC.value; wi = 0;
      for (let i = 0; i < sc.n && np < NP; i++) {
        const on = sc.on[i]; if (on < bar) { if (beat - on > 2.2) continue; } if (on >= bar + 8) break;
        const r = sc.row[i], row = rows[r]; if (!row) continue;
        const age = beat - on, kraft = tool.kraft(sc.vel[i]), a = winkel(((on / 4) % 1 + 1) % 1), rr = radius(r), x = Math.sin(a) * rr, z = -Math.cos(a) * rr;
        if (age >= 0 && age < 2.2 && wi < NW) { W_[wi].set(x, z, age * 60 / S.bpm, kraft * (row.name === 'bd' ? 1.25 : row.drum && /hh|sh/.test(row.name) ? .45 : .85)); C_[wi].set(row.color.r, row.color.g, row.color.b); wi++; }
        // a pearl lives from the moment the hand has passed its place one bar before until the hand passes it again
        let k = 1, glow = 0, hoch = 0;
        if (on >= bar + 4) { if ((on - bar - 4) / 4 > ph - .03) continue; k = Math.min(1, (beat - (on - 4)) / .8) * .8; }
        else if (on >= bar) { if (age >= 0) { glow = Math.exp(-age * 2) * 1.7 * kraft; hoch = age < 1.2 ? Math.abs(Math.sin(age * 5.2)) * Math.exp(-age * 3.2) * .9 + Math.exp(-age * 9) * .25 : 0; k = 1 + Math.exp(-age * 5) * .45; } }
        else { k = Math.max(0, 1 - age / .9); glow = Math.exp(-age * 2) * 1.7 * kraft; if (k <= 0) continue; }
        const g = (row.name === 'bd' ? .34 : row.drum && /hh|sh/.test(row.name) ? .19 : .27) * Math.min(1, ab / .6) * (.7 + .3 * kraft) * k;
        tool.setz(perlen, np, x, .06 + g * .8 + hoch, z, g); perlen.setColorAt(np, row.color); perlen.glow.array[np] = glow; np++;
      }
      for (let i = wi; i < NW; i++) W_[i].w = 0;
      perlen.count = np; tool.frisch(perlen);
      for (let i = 0; i < nr; i++) ringe[i].material.emissiveIntensity = .04 + env[i] * .4;
      nabe.scale.setScalar(1 + env[0] * .05);
      leg(env);
    } };
  };

  // ---- 6 · marbles: every note is a glass marble that falls onto the sound plate of its voice and strikes it exactly when it sounds
  V.marbles = () => {
    const rows = sc.rows.slice(), nr = rows.length, scene = tool.raum({ bg: 0x0a0a12, nah: 26, fern: 55, von: [-7, 15, 9], ziel: [0, 2, 0], weit: 15, env: .6, stark: 2.4 }), cam = new THREE.PerspectiveCamera(40, W / H, .5, 90);
    const breit = rows.map(r => r.drum ? 1.45 : 2.5), gap = .32, total = breit.reduce((a, b) => a + b + gap, -gap), k = Math.min(1.3, 17.5 / total), span = total * k;
    let x = -total / 2; const mitte = breit.map(b => { const m = (x + b / 2) * k; x += b + gap; return m; }), tief = mitte.map(m => -3.4 * (1 - (m / (span / 2 + .01)) ** 2)), hoch = rows.map((r, i) => 1.15 + (i % 2) * .5);
    for (let i = 0; i < nr; i++) breit[i] *= k;
    const OBEN = 9.4, FALL = 1.75;                                  // drop height, beats from the funnel to the plate
    cam.position.set(0, 8.2, span * .62 + 8); cam.lookAt(0, 3.5, -1.5); scene.add(cam);
    const boden = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), new THREE.MeshStandardMaterial({ color: 0x15131a, roughness: .38, metalness: .5 })); boden.rotation.x = -Math.PI / 2; boden.position.set(0, -.9, -8); boden.receiveShadow = true; scene.add(boden);
    const horizont = tool.himmel(scene, 0, 4, -20, 46, 24);
    const holz = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: .55, metalness: .05 }), messing = new THREE.MeshStandardMaterial({ color: 0xb98d52, metalness: .95, roughness: .28 });
    const platte = tool.glueh(tool.stein(.13), { color: 0xffffff, roughness: .26, metalness: .72 }, nr, .06); platte.castShadow = platte.receiveShadow = true; scene.add(platte);
    const fuss = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .15, 1, 14), holz, nr * 2); fuss.castShadow = fuss.receiveShadow = true; scene.add(fuss);
    const rohr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .11, 3, 14, 1, true), messing, nr), trichter = new THREE.InstancedMesh(new THREE.LatheGeometry([[.14, 0], [.2, .12], [.46, .55], [.5, .62], [.45, .62], [.16, .14]].map(p => new THREE.Vector2(...p)), 32), messing, nr); messing.side = THREE.DoubleSide; scene.add(rohr, trichter);
    const balken = new THREE.Mesh(new THREE.BoxGeometry(span + 2.4, .22, .22), holz); balken.position.set(0, OBEN + 3.6, -4.2); scene.add(balken);
    rows.forEach((r, i) => { platte.setColorAt(i, r.color);
      for (let s = 0; s < 2; s++) { const h = hoch[i] + .9; tool.setz(fuss, i * 2 + s, mitte[i] + (s - .5) * breit[i] * .7, -.9 + h / 2 - .1, tief[i], 1, h, 1); }
      tool.setz(rohr, i, mitte[i], OBEN + 2.1, tief[i]); tool.setz(trichter, i, mitte[i], OBEN, tief[i]);
      const t = tool.text(r.label, { h: .52, tiefe: true }); t.scale.setScalar(Math.min(1, breit[i] * 1.12 / t.breite)); t.position.set(mitte[i], hoch[i] - .72 - (i % 2) * .25, tief[i] + .95); scene.add(t); });
    const NK = 360, kugel = tool.glueh(new THREE.SphereGeometry(1, 28, 20), { color: 0xffffff, roughness: .06, metalness: .25, clearcoat: 1, clearcoatRoughness: .04 }, NK, .1); kugel.castShadow = true; scene.add(kugel);
    const NR = 48, ring = new THREE.InstancedMesh(new THREE.RingGeometry(.86, 1, 48), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), NR); ring.frustumCulled = false; for (let i = 0; i < NR; i++) ring.setColorAt(i, farbe.set(0)); scene.add(ring);
    const lo = new Float32Array(16), hi = new Float32Array(16);
    let ver = -1;
    return { scene, cam, frame(beat) {
      if (ver !== sc.ver) { ver = sc.ver; lo.fill(999); hi.fill(-999); for (let i = 0; i < sc.n; i++) { const r = sc.row[i], p = sc.pit[i]; if (p >= 0) { if (p < lo[r]) lo[r] = p; if (p > hi[r]) hi[r] = p; } } }
      let nk = 0, nw = 0; horizont(.6);
      cam.position.x = Math.sin(beat / 38) * 2.6; cam.lookAt(0, 3.5, -1.5);
      for (let i = 0; i < sc.n && nk < NK; i++) {
        const on = sc.on[i], dist = on - beat; if (dist > FALL) break; if (dist < -1.3) continue;
        const r = sc.row[i], row = rows[r]; if (!row) continue;
        const kraft = tool.kraft(sc.vel[i]), g = (row.name === 'bd' ? .42 : row.drum && /hh|sh/.test(row.name) ? .2 : .29) * (.75 + .25 * kraft);
        const q = sc.pit[i] >= 0 && hi[r] > lo[r] ? (sc.pit[i] - lo[r]) / (hi[r] - lo[r]) - .5 : 0, seite = Math.sin(i * 12.9) * .09;
        const X0 = mitte[r] + q * breit[r] * .7, Y = hoch[r] + .17 + g, Z = tief[r];
        let X = X0, y = Y, z = Z, s = g, glow = 0;
        if (dist > 0) { const p = 1 - dist / FALL; X = mitte[r] + (X0 - mitte[r]) * p; y = OBEN - (OBEN - Y) * p * p; s = g * Math.min(1, p * 7); }     // free fall: it touches at p = 1
        else { const a = -dist, up = 4.6 - (row.name === 'bd' ? 1.4 : 0); y = Y + up * a - 5.2 * a * a; z = Z + a * 3.1; X = X0 + (q || seite) * a * 1.6; glow = Math.exp(-a * 2.6) * 1.2 * kraft; if (y < -1.4) continue; s = g * Math.min(1, (y + 1.4) / .9);
          if (a < 1.1 && nw < NR) { const w = .25 + a * 1.25, li = Math.exp(-a * 3.4) * .7 * kraft; tool.setz(ring, nw, X0, hoch[r] + .19 + nw * .001, Z, w, w * .75, 1, -Math.PI / 2); ring.setColorAt(nw++, farbe.copy(row.color).multiplyScalar(li)); } }
        tool.setz(kugel, nk, X, y, z, s); kugel.setColorAt(nk, row.color); kugel.glow.array[nk] = glow; nk++;
      }
      kugel.count = nk; ring.count = nw; tool.frisch(kugel); tool.frisch(ring);
      for (let i = 0; i < nr; i++) { const a = alter[i] * 60 / S.bpm, feder = a < 1.5 ? Math.sin(a * 26) * Math.exp(-a * 6) : 0;
        tool.setz(platte, i, mitte[i], hoch[i] - feder * .2, tief[i], breit[i], .34, 1.35, 0, 0, feder * .05 * (i % 2 ? 1 : -1)); platte.glow.array[i] = env[i] * .7; }
      tool.frisch(platte);
    } };
  };

  // ---- 1 · loom: every voice is a band of threads, every note weaves its piece of pattern, the cloth runs back and keeps sixteen bars
  V.loom = () => {
    const rows = sc.rows.slice(), nr = rows.length, scene = tool.raum({ bg: 0x0b0906, nah: 30, fern: 62, von: [-12, 13, 3], ziel: [0, 0, -7], weit: 18, env: .4, stark: 2.3, rim: .8 }), cam = new THREE.PerspectiveCamera(42, W / H, .5, 100);
    const BREIT = 15, LANG = 26, TAKTE = 16, JE = 64, RING = 2048, band = BREIT / nr, U = LANG / (TAKTE * 4), VORN = 3.2;
    cam.position.set(0, 10.6, 13.4); cam.lookAt(0, -1.6, -3.4); scene.add(cam);
    const daten = new Uint8Array(16 * RING * 4), tex = new THREE.DataTexture(daten, 16, RING); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.needsUpdate = true;
    const u = { tW: { value: tex }, uNow: { value: 0 }, uF: { value: Array.from({ length: 16 }, (_, i) => new THREE.Color().copy(rows[i]?.color || farbe.set(0))) } };
    const stoff = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .78, metalness: .06, side: THREE.DoubleSide });
    stoff.onBeforeCompile = sh => { Object.assign(sh.uniforms, u);
      sh.vertexShader = 'varying vec2 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position;
        float d_ = ${VORN.toFixed(1)} - position.z; vW = vec2(position.x / ${BREIT.toFixed(1)} + .5, d_);
        transformed.y += sin(position.x * .9 + d_ * .42) * .09 * smoothstep(0., 3., d_) + sin(d_ * .8 - position.x * .35) * .07 * smoothstep(0., 6., d_) - pow(max(0., d_ - ${(LANG - 3).toFixed(1)}) / 3., 2.) * 1.6;`);
      sh.fragmentShader = `uniform sampler2D tW; uniform float uNow; uniform vec3 uF[16]; varying vec2 vW; vec3 glut_, nahm_;\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float bx = vW.x * ${nr}.; int b = int(clamp(floor(bx), 0., ${nr - 1}.)); float fx = fract(bx);
        float beat = uNow - vW.y / ${U.toFixed(5)};                                    // when this row was woven
        float wx = fx * ${Math.max(6, Math.round(band * 9))}., wy = beat * 8.;                      // warp and weft threads
        float ix = floor(wx), iy = floor(wy), px = fract(wx) - .5, py = fract(wy) - .5;
        float zelle = floor((iy + .5) * 2.), mi = mod(zelle, ${RING}.);
        vec4 n = texelFetch(tW, ivec2(b, int(mi)), 0);
        float vel = n.r, seit = uNow - (zelle - n.g * 255.) / 16.;
        float art = mod(float(b), 4.), nx = floor(fx * ${Math.max(6, Math.round(band * 9))}.);      // each band has its own binding
        float oben = art < .5 ? step(mod(nx + iy, 4.), 2.5) : art < 1.5 ? step(mod(abs(nx - ${Math.round(Math.max(6, band * 9) / 2)}.) + iy, 4.), 1.5) : art < 2.5 ? step(mod(floor(nx / 2.) + floor(iy / 2.), 2.), .5) + step(mod(nx - iy, 5.), .5) : step(mod(nx - iy, 3.), 1.5);
        float schuss = vel > 0. ? clamp(oben, 0., 1.) : step(mod(ix + iy, 2.), .5);   // weft on top (plain weave where nothing sounds)
        vec3 leinen = vec3(.075, .062, .048) * (.9 + .2 * fract(sin(ix * 41.3) * 437.5)), garn = uF[b] * (.3 + .75 * vel);
        vec3 kette = mix(leinen * 1.35, uF[b] * .1, .45);
        vec3 col = schuss > .5 ? (vel > 0. ? garn : leinen) : kette;
        float t = schuss > .5 ? py : px, rund = sqrt(max(0., 1. - t * t * 3.6));       // every thread is round
        col *= .35 + .75 * rund; col *= .86 + .14 * cos((schuss > .5 ? px : py) * 3.14159);
        float fein = 1. - smoothstep(.3, .85, max(fwidth(wx), fwidth(wy)));         // far away single threads would shimmer: their mean instead
        col = mix(mix(kette, vel > 0. ? garn : leinen, .55) * .8, col, fein); rund = mix(.7, rund, fein);
        col *= smoothstep(0., .035, fx) * smoothstep(0., .035, 1. - fx) * .85 + .15;
        diffuseColor.rgb = col;
        if (vW.y < 0.) discard;
        glut_ = uF[b] * (vel > 0. && schuss > .5 ? exp(-max(0., seit) * 1.6) * .9 * rund : 0.) + uF[b] * col.r * 0. + vec3(1., .85, .6) * exp(-vW.y * 9.) * .25;
        nahm_ = fein * (schuss > .5 ? vec3(0., py, 0.) : vec3(px, 0., 0.));`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(nahm_.x * 1.3, 0., -nahm_.y * 1.3, 0.)).xyz);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glut_ + diffuseColor.rgb * .16;'); };
    const tuch = new THREE.Mesh(new THREE.PlaneGeometry(BREIT, LANG, 60, 200).rotateX(-Math.PI / 2).translate(0, 0, VORN - LANG / 2), stoff); tuch.receiveShadow = true; tuch.frustumCulled = false; scene.add(tuch);
    const holz = new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: .5, metalness: .08 }), messing = new THREE.MeshStandardMaterial({ color: 0xb98d52, metalness: .95, roughness: .3 });
    const teil = (geo, mat, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
    const walze = new THREE.CylinderGeometry(.55, .55, BREIT + 1.4, 40), knauf = new THREE.CylinderGeometry(.75, .75, .3, 40);
    teil(walze, holz, 0, -2.15, VORN - LANG - .1, Math.PI / 2); teil(new THREE.CylinderGeometry(.34, .34, BREIT + 1.4, 32), holz, 0, -.38, VORN + 4.7, Math.PI / 2);
    for (const s of [-1, 1]) { teil(knauf, messing, s * (BREIT / 2 + .85), -2.15, VORN - LANG - .1, Math.PI / 2);
      teil(tool.stein(.16), holz, s * (BREIT / 2 + 1.15), -.7, VORN - 9).scale.set(.45, .5, 26); for (const z of [VORN + .4, VORN - 11, VORN - 21]) teil(tool.stein(.16), holz, s * (BREIT / 2 + 1.15), .4, z).scale.set(.55, 3.2, .55); }
    // the warp in front of the fell line, one bundle of threads per voice; a note plucks and lifts its bundle
    const JEB = 7, faden = tool.glueh(new THREE.CylinderGeometry(.022, .022, 1, 6).rotateX(Math.PI / 2), { color: 0xffffff, roughness: .5, metalness: .2 }, nr * JEB * 2, .1); faden.castShadow = true; scene.add(faden);
    for (let i = 0; i < nr; i++) for (let j = 0; j < JEB * 2; j++) faden.setColorAt(i * JEB * 2 + j, rows[i].color);
    const kamm = new THREE.Group(); scene.add(kamm);
    for (const y of [-.12, .95]) { const m = new THREE.Mesh(new THREE.BoxGeometry(BREIT + .8, .16, .2), holz); m.position.y = y; m.castShadow = true; kamm.add(m); }
    const zahn = new THREE.InstancedMesh(new THREE.BoxGeometry(.018, 1.05, .08), messing, 121); for (let i = 0; i < 121; i++) tool.setz(zahn, i, (i / 120 - .5) * BREIT, .42, 0); kamm.add(zahn);
    const schiff = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), holz); schiff.scale.set(1.05, .17, .26); schiff.castShadow = true; scene.add(schiff);
    const spule = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .8, 24).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: .55 })); scene.add(spule);
    rows.forEach((r, i) => { const t = tool.text(r.label, { h: .56 }); t.scale.setScalar(Math.min(1, band * .96 / t.breite)); t.position.set((i + .5) * band - BREIT / 2, .75, VORN + 3.3 + (i % 2) * .75); scene.add(t); });
    let ver = -1;
    const weben = beat => {
      daten.fill(0); const cyc = Math.floor(beat / 4), spalte = new Map(rows.map((r, i) => [r.key, i]));
      const note = (c, on, off, vel) => { const a = Math.round(on * 16), e = Math.max(a + 3, Math.round(Math.min(off, on + 4) * 16) - 1); for (let z = a; z < e; z++) { const o = (((z % RING) + RING) % RING * 16 + c) * 4; daten[o] = Math.max(1, Math.min(255, vel * 280)); daten[o + 1] = Math.min(255, z - a); } };
      for (const [c, list] of sc.hist) if (c >= cyc - TAKTE && c < cyc) for (const e of list) { const s = spalte.get(e[2]); if (s != null) note(s, e[0], e[1], e[3]); }
      for (let i = 0; i < sc.n; i++) if (sc.on[i] >= cyc * 4 && sc.on[i] < cyc * 4 + 8) note(sc.row[i], sc.on[i], sc.off[i], sc.vel[i]);
      tex.needsUpdate = true;
    };
    const kick = Math.max(0, rows.findIndex(r => r.name === 'bd'));
    return { scene, cam, frame(beat) {
      if (ver !== sc.ver) { ver = sc.ver; weben(beat); }
      u.uNow.value = beat;
      cam.position.x = Math.sin(beat / 44) * 2.4; cam.lookAt(0, -1.6, -3.4);
      const a = alter[kick], schlag = a < 2 ? Math.exp(-a * 5) : 0; kamm.position.set(0, 0, VORN + 1.25 - schlag * .95);
      const q = ((beat / 2) % 2 + 2) % 2, weg = q < 1 ? q : 2 - q, sx = (weg * weg * (3 - 2 * weg) - .5) * (BREIT + .6);
      schiff.position.set(sx, .2, VORN + .55); spule.position.set(sx, .33, VORN + .55);
      let letzte = -1, la = 99; for (let i = 0; i < nr; i++) if (alter[i] < la) { la = alter[i]; letzte = i; } if (letzte >= 0) spule.material.color.lerp(rows[letzte].color, .25);
      for (let i = 0; i < nr; i++) { const t = alter[i] * 60 / S.bpm, hub = env[i], zitter = Math.sin(t * 34) * Math.exp(-t * 5);
        for (let j = 0; j < JEB * 2; j++) { const oberes = j % 2, x = i * band - BREIT / 2 + (j + .5) / (JEB * 2) * band, y1 = (oberes ? .5 : -.06) + (oberes ? hub * .5 : -hub * .12) + zitter * .06;
          const l = 2.6, idx = i * JEB * 2 + j; tool.setz(faden, idx, x, y1 / 2 - .02, VORN + l / 2, 1, 1, Math.hypot(l, y1), -Math.atan2(y1, l));
          faden.glow.array[idx] = hub * .7; }
      }
      tool.frisch(faden);
    } };
  };

  // ---- 4 · strings: one string per tone, pulled by the pick just before the note and let go exactly on it; the swing is the real
  // shape of a plucked string (its partials), slowed down so the eye can follow
  V.strings = () => {
    const rows = sc.rows.slice(), nr = rows.length, scene = tool.raum({ bg: 0x0b0807, nah: 28, fern: 56, von: [-8, 10, 14], ziel: [0, 0, 0], weit: 14, env: .65, stark: 2.2 }), cam = new THREE.PerspectiveCamera(38, W / H, .5, 80);
    // the tones: every drum sound one string, every tuned voice one per pitch (low below); a voice with many pitches shares eight
    const hoehen = rows.map(() => new Set()); for (let i = 0; i < sc.n; i++) hoehen[sc.row[i]]?.add(Math.round(sc.pit[i]));
    const stufen = hoehen.map(set => { const l = [...set].sort((a, b) => a - b), m = new Map(); l.forEach((p, j) => m.set(p, l.length > 8 ? l[Math.round(Math.round(j * 7 / (l.length - 1)) * (l.length - 1) / 7)] : p)); return m; });
    const key = (r, p) => { const q = Math.round(p); return r * 1000 + 500 + (p < 0 ? -1 : stufen[r]?.get(q) ?? q); };
    const da = new Map(); for (let i = 0; i < sc.n; i++) { const r = sc.row[i]; if (rows[r]) da.set(key(r, sc.pit[i]), [r, (key(r, sc.pit[i]) % 1000) - 500]); }
    const toene = [...da.values()].sort((a, b) => (rows[a[0]].drum ? a[0] : 100 + a[0] * 1000 + a[1]) - (rows[b[0]].drum ? b[0] : 100 + b[0] * 1000 + b[1])); toene.length = Math.min(30, toene.length);
    const n = toene.length, nach = new Map(toene.map((t, i) => [key(t[0], t[1]), i])), L = 17, HOCH = 10.4, dy = HOCH / Math.max(8, n);
    cam.position.set(-2.2, 1.4, 20); cam.lookAt(-.6, -.1, 0); scene.add(cam);
    const horizont = tool.himmel(scene, 0, 0, -12, 40, 24);
    const holz = new THREE.MeshStandardMaterial({ color: 0x4a2a17, roughness: .42, metalness: .1 }), messing = new THREE.MeshStandardMaterial({ color: 0xc29656, metalness: .95, roughness: .26 });
    const decke = new THREE.Mesh(new THREE.PlaneGeometry(L + 3.4, HOCH + 2), holz.clone()); decke.material.color.set(0x241309); decke.position.z = -1.5; decke.receiveShadow = true; scene.add(decke);
    for (const s of [-1, 1]) { const steg = new THREE.Mesh(tool.stein(.18), holz); steg.scale.set(.6, HOCH + 1.4, 1.9); steg.position.set(s * (L / 2 + .3), 0, -.6); steg.castShadow = steg.receiveShadow = true; scene.add(steg);
      const kante = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, HOCH + .8, 16), messing); kante.position.set(s * L / 2, 0, .3); kante.castShadow = true; scene.add(kante); }
    const wirbel = new THREE.InstancedMesh(new THREE.CylinderGeometry(.11, .13, .34, 20).rotateX(Math.PI / 2), messing, n * 2); wirbel.castShadow = true; scene.add(wirbel);
    const PULL = .32, FORM = `uniform vec4 uS; uniform float uL; // pulled 0..1, seconds since let go (<0: not yet), amplitude, visual frequency
      float zug(float x){ float p = .28; return x < p ? x / p : (1. - x) / (1. - p); }
      float saite(float x){ if (uS.y < 0.) return zug(x) * uS.x * uS.z;
        float y = 0., p = .28; for (int i = 1; i <= 7; i++) { float m = float(i); if (m * uS.w > 13. && i > 2) break;
          y += 2. * sin(m * 3.14159 * p) / (m * m * 9.8696 * p * (1. - p)) * sin(m * 3.14159 * x) * cos(6.28318 * m * uS.w * uS.y) * exp(-uS.y * (1.5 + .9 * m)); }
        return y * uS.z; }`;
    const saiten = toene.map(([r, p], i) => {
      const row = rows[r], y = -HOCH / 2 + (i + .5) * dy + (HOCH - n * dy) / 2, z = .42, tiefe = i / Math.max(1, n - 1), dick = .055 - tiefe * .033;
      const uni = { uS: { value: new THREE.Vector4(0, 99, 0, 3) }, uL: { value: L } };
      const mat = new THREE.MeshStandardMaterial({ color: row.color.clone().lerp(farbe.set(0xf2e2c4), .25), metalness: .75, roughness: .24, emissive: row.color.clone(), emissiveIntensity: .1 });
      const bieg = sh => { Object.assign(sh.uniforms, uni); sh.vertexShader = FORM + '\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += saite(position.x / uL + .5);'); };
      mat.onBeforeCompile = bieg; mat.customProgramCacheKey = () => 'noten-saite';
      const s = new THREE.Mesh(new THREE.CylinderGeometry(dick, dick, L, 6, 96, true).rotateZ(-Math.PI / 2), mat); s.position.set(0, y, z); s.castShadow = true; s.frustumCulled = false;
      const tiefen = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); tiefen.onBeforeCompile = bieg; tiefen.customProgramCacheKey = () => 'noten-saite-tiefe'; s.customDepthMaterial = tiefen;
      // the veil a fast string leaves in the air: between the two ends of its swing
      const ha = new THREE.ShaderMaterial({ uniforms: { uS: uni.uS, uL: uni.uL, uC: { value: row.color } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `uniform vec4 uS; varying float vA; varying float vY; void main(){ float x = uv.x, p = .28, e = uS.y < 0. ? 0. : uS.z * exp(-uS.y * 2.4) * mix(x < p ? x / p : (1. - x) / (1. - p), sin(3.14159 * x), smoothstep(0., .25, uS.y));
          vec3 q = position; q.y *= e * 2.; vA = e; vY = uv.y * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }`,
        fragmentShader: 'uniform vec3 uC; varying float vA; varying float vY; void main(){ gl_FragColor = vec4(uC * (.1 + .5 * pow(abs(vY), 3.)) * min(1., vA * 2.5), 1.); }' });
      const schleier = new THREE.Mesh(new THREE.PlaneGeometry(L, 1, 60, 1), ha); schleier.position.copy(s.position); schleier.frustumCulled = false; scene.add(s, schleier);
      tool.setz(wirbel, i * 2, -L / 2 - .42, y, .42); tool.setz(wirbel, i * 2 + 1, L / 2 + .42, y, .42);
      return { uni, mat, y, dick, row, amp: Math.min(.55, dy * .85) * (row.drum ? 1 : .9), f: 2.1 + tiefe * 3.4, alter: 99, kraft: 0, komm: 99, naechste: 0 };
    });
    // names: each drum once, the tuned strings by their tone
    const TON = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    // (a voice whose numbers are no pitches is named once, in the middle of its strings)
    toene.forEach(([r, p], i) => { const ton = !rows[r].drum && p >= 24, eigene = toene.filter(t => t[0] === r).length; if (!ton && i !== toene.findIndex(t => t[0] === r) + (eigene >> 1)) return;
      const t = tool.text(ton ? TON[p % 12] + (Math.floor(p / 12) - 1) : rows[r].label, { h: Math.min(.55, Math.max(.4, dy * 1.05)) }); t.position.set(-L / 2 - .9 - t.breite / 2, saiten[i].y, .6); scene.add(t); });
    rows.forEach((row, r) => { const eigene = saiten.filter((_, i) => toene[i][0] === r && toene[i][1] >= 24); if (row.drum || !eigene.length) return;
      const t = tool.text(row.label, { h: .5, farbe: row.hex }); t.position.set(L / 2 + .8 + t.breite / 2, (eigene[0].y + eigene[eigene.length - 1].y) / 2, .6); scene.add(t); });
    const kopf = new THREE.Shape(); kopf.moveTo(0, -.42); kopf.bezierCurveTo(.18, -.3, .3, .02, .24, .14); kopf.quadraticCurveTo(0, .34, -.24, .14); kopf.bezierCurveTo(-.3, .02, -.18, -.3, 0, -.42);
    const NP = 14, plek = tool.glueh(new THREE.ExtrudeGeometry(kopf, { depth: .06, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), { color: 0xffffff, roughness: .2, metalness: .3, clearcoat: 1 }, NP, .12); plek.castShadow = true; scene.add(plek);
    return { scene, cam, frame(beat) {
      horizont(.5);
      cam.position.x = -2.2 + Math.sin(beat / 36) * 1.7; cam.lookAt(-.6, -.1, 0);
      for (let i = 0; i < n; i++) { const s = saiten[i]; s.alter = 99; s.komm = 99; }
      for (let i = 0; i < sc.n; i++) { const j = nach.get(key(sc.row[i], sc.pit[i])); if (j === undefined) continue; const s = saiten[j], d = beat - sc.on[i];
        if (d >= 0) { if (d < s.alter) { s.alter = d; s.kraft = tool.kraft(sc.vel[i]); } } else if (-d < s.komm) { s.komm = -d; s.naechste = tool.kraft(sc.vel[i]); } }
      let np = 0;
      for (let i = 0; i < n; i++) { const s = saiten[i], v = s.uni.uS.value;
        const zieht = s.komm < PULL, p = zieht ? 1 - s.komm / PULL : 0, frei = s.alter * 60 / S.bpm;
        if (zieht && (s.alter > .12 || p > .5)) v.set(p * p * (3 - 2 * p), -1, s.amp * s.naechste, s.f); else v.set(0, s.alter < 8 ? frei : 99, s.alter < 8 ? s.amp * s.kraft : 0, s.f);
        s.mat.emissiveIntensity = .1 + (s.alter < 6 ? Math.exp(-s.alter * 2.2) * .9 * s.kraft : 0);
        // the pick: comes to the string, takes it along, lets go on the note and draws back
        if (np < NP && (s.komm < .7 || s.alter < .4)) { const nah = s.komm < .7, a = nah ? Math.min(1, (.7 - s.komm) / .3) : 1 - s.alter / .4;
          const zug = nah && zieht ? v.x * v.z : 0, ab = nah && !zieht ? (s.komm - PULL) * 2.2 : nah ? 0 : s.alter * 3;
          tool.setz(plek, np, (.28 - .5) * L, s.y + zug + .4 + ab * .5, .55 + ab, a * .95, a * .95, a); plek.setColorAt(np, s.row.color); plek.glow.array[np] = .05; np++; }
      }
      plek.count = np; tool.frisch(plek);
    } };
  };

  // ---- 5 · code rain: the lines that are being played, set in space; the sounding note steps out of its line. Behind them the whole
  // text of every stream drifts down
  V.rain = () => {
    const rows = sc.rows.slice(), nr = rows.length, scene = tool.raum({ bg: 0x05070b, nah: 17, fern: 44, env: .2 }), cam = new THREE.PerspectiveCamera(38, W / H, .5, 80);
    const ZEILEN = 40, HINTEN = 10, AW = 1600, ZH = 56, AH = ZEILEN * ZH, CW = 22, c = document.createElement('canvas'); c.width = AW; c.height = ZH;
    const g = c.getContext('2d'), zeile_ = new THREE.CanvasTexture(c); zeile_.colorSpace = THREE.SRGBColorSpace; zeile_.generateMipmaps = false; zeile_.minFilter = THREE.LinearFilter;
    const leer = document.createElement('canvas'); leer.width = AW; leer.height = AH; const tex = new THREE.CanvasTexture(leer); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; renderer.initTexture(tex);
    const wo = new THREE.Vector2();
    const MONO = '600 36px "JetBrains Mono","DejaVu Sans Mono",monospace'; g.font = MONO; const cw = Math.min(CW, g.measureText('0').width), MAXZ = Math.floor(AW / cw) - 1;
    // the atlas: a line of code is drawn once and then reused
    const cache = new Map(); let frei = 0;
    const slot = (text, ton) => { const k = ton + text; let s = cache.get(k); if (s !== undefined) return s;
      if (frei >= ZEILEN) return ZEILEN - 1; s = frei++; cache.set(k, s); g.clearRect(0, 0, AW, ZH); g.font = MONO; g.textBaseline = 'middle';
      for (const m of text.matchAll(/[a-zA-Z]+(?=\()|[a-z]+[#b]?-?\d?(:\d+)?|~(@\d+)?|[\d.]+|\s+|./g)) { if (/^\s/.test(m[0])) continue; const wort = text[m.index + m[0].length] === '('; g.fillStyle = wort ? '#f4efe6' : /^([a-z]|\d+$)/i.test(m[0]) ? ton : 'rgba(225,230,245,.5)'; g.fillText(m[0], m.index * cw, ZH / 2 + 2); }
      zeile_.needsUpdate = true; renderer.copyTextureToTexture(zeile_, tex, null, wo.set(0, AH - (s + 1) * ZH)); return s; };
    const NQ = 700, geo = new THREE.PlaneGeometry(1, 1), aUv = new THREE.InstancedBufferAttribute(new Float32Array(NQ * 4), 4), aL = new THREE.InstancedBufferAttribute(new Float32Array(NQ * 2), 2);
    aUv.setUsage(THREE.DynamicDrawUsage); aL.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aUv', aUv); geo.setAttribute('aL', aL);
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 aUv; attribute vec2 aL; varying vec2 vUv, vL; varying float vD; void main(){ vUv = aUv.xy + uv * aUv.zw; vL = aL; vec4 v = modelViewMatrix * instanceMatrix * vec4(position, 1.); vD = -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: `uniform sampler2D t; varying vec2 vUv, vL; varying float vD;
        void main(){ vec4 c = texture2D(t, vUv, vD > 24. ? 1.5 : 0.); float nebel = 1. - smoothstep(18., 46., vD);
          gl_FragColor = vec4(c.rgb * (1. + vL.y * 2.2), c.a * vL.x * nebel); if (gl_FragColor.a < .004) discard; }` });
    const quads = new THREE.InstancedMesh(geo, mat, NQ); quads.frustumCulled = false; quads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(quads);
    let nq = 0;
    const quad = (s, von, len, x, y, z, ph, a, glut) => { if (nq >= NQ) return; const h = ph, w = h * len * cw / ZH; tool.setz(quads, nq, x + w / 2, y, z, w, h, 1);
      const q = aUv.array, o = nq * 4; q[o] = von * cw / AW; q[o + 1] = 1 - (s + 1) * ZH / AH; q[o + 2] = len * cw / AW; q[o + 3] = ZH / AH; aL.array[nq * 2] = a; aL.array[nq * 2 + 1] = glut; nq++; };
    // the glow and the floor mark under a sounding note
    const schein = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tool.schein(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 80); schein.frustumCulled = false; for (let i = 0; i < 80; i++) schein.setColorAt(i, farbe.set(0)); scene.add(schein);
    const dy = Math.min(1.25, 9.6 / Math.max(1, nr)), H1 = dy * .74, LINKS = -8.2;
    cam.position.set(0, 0, 16.4); scene.add(cam);
    const namen = rows.map((r, i) => { const t = tool.text(r.label, { h: H1 * .66, farbe: r.hex, tiefe: false }); t.position.set(LINKS - .35 - t.breite / 2, (nr - 1) / 2 * dy - i * dy, 0); scene.add(t); return t; });
    // the line of a voice in this bar: the bracket group of its text that holds the bar's notes
    let bar = -1e9, ver = -1, zeilen = [], hinten = [];
    const lies = cyc => {
      const L = window.LIVECODE;
      // room in the atlas for every line of this bar, so that no line is overwritten while it is on screen
      if (frei > ZEILEN - rows.length - 2) { cache.clear(); frei = 0; for (const z of zeilen) if (z) z.slot = slot(z.cut, z.hex); }
      zeilen = rows.map((r, i) => {
        const text = sc.texte.get(r.strom)?.text; if (!text) return null; const ev = [];
        for (let j = 0; j < sc.n; j++) if (sc.row[j] === i && sc.on[j] >= cyc * 4 - 1e-6 && sc.on[j] < cyc * 4 + 4 - 1e-6 && sc.b[j] > sc.a[j] && text.length >= sc.b[j]) ev.push(j);
        if (!ev.length) return zeilen[i] ? { ...zeilen[i], toene: [] } : null;
        let a = Math.min(...ev.map(j => sc.a[j])), b = Math.max(...ev.map(j => sc.b[j]));
        for (let t = 0; a > 0; a--) { const ch = text[a - 1]; if (ch === ']') t++; else if (ch === '[') { if (!t) { a--; break; } t--; } else if (ch === '"' || ch === '<') break; }
        for (let t = 0; b < text.length; b++) { const ch = text[b]; if (ch === '[') t++; else if (ch === ']') { if (!t) { b++; break; } t--; } else if (ch === '"' || ch === '>') break; }
        const q = text.lastIndexOf('("', a), f = /(note|s|n)$/.exec(text.slice(0, q))?.[1] || 's', kopf = f + '("', voll = kopf + text.slice(a, b) + '")', cut = voll.length > MAXZ ? voll.slice(0, MAXZ - 1) + '…' : voll;
        const toene = ev.map(j => ({ j, von: sc.a[j] - a + kopf.length, len: sc.b[j] - sc.a[j], on: sc.on[j], vel: sc.vel[j] })).filter(t => t.von + t.len <= cut.length);
        // the rest of the line without the notes, in pieces
        const stellen = [...new Map(toene.map(t => [t.von, t])).values()].sort((x, y) => x.von - y.von), stuecke = []; let p = 0;
        for (const t of stellen) { if (t.von > p) stuecke.push([p, t.von - p]); p = t.von + t.len; } if (p < cut.length) stuecke.push([p, cut.length - p]);
        return { cut, hex: r.hex, slot: slot(cut, r.hex), n: cut.length, toene, stellen, stuecke };
      });
      hinten = [];
      for (const m of L.muster) for (const z of L.zeilen(m.text)) { const s = m.text.slice(z.x, z.e).slice(0, MAXZ); if (s.trim() && hinten.length < HINTEN) hinten.push({ slot: slot(s, L.farbe[m.strom] || '#ffffff'), n: s.length }); }
    };
    return { scene, cam, ende() { zeile_.dispose(); }, frame(beat) {
      const cyc = Math.floor(beat / 4); if (cyc !== bar || ver !== sc.ver) { bar = cyc; ver = sc.ver; lies(cyc); }
      nq = 0; let ns = 0;
      cam.position.set(Math.sin(beat / 30) * 2.4, Math.sin(beat / 47) * .7, 16.4); cam.lookAt(0, 0, -2);
      // the rain behind: whole lines falling slowly, far away
      for (let k = 0; k < 54 && hinten.length; k++) { const z = hinten[k % hinten.length], tiefe = 7 + (k * 7 % 23), x = ((k * 37 % 54) / 54 - .5) * 40 - 4, fall = ((k * 13 % 54) / 54 * 30 + beat * (.16 + (k % 5) * .035)) % 30;
        quad(z.slot, 0, z.n, x, 15 - fall, -tiefe, .66, .2 * Math.min(1, fall / 4) * Math.min(1, (30 - fall) / 4), 0); }
      for (let i = 0; i < nr; i++) { const z = zeilen[i]; if (!z) continue;
        const y = (nr - 1) / 2 * dy - i * dy, w = H1 * cw / ZH, breit = Math.min(1, (8.6 - LINKS) / (z.n * w)), ww = w * breit, hh = H1 * Math.max(.78, breit);
        for (const [von, len] of z.stuecke) quad(z.slot, von, len, LINKS + von * ww, y, 0, hh, .72, 0);
        for (const t of z.stellen) {
          let age = 99, v = 0; for (const e of z.toene) if (e.von === t.von) { const d = beat - e.on; if (d >= 0 && d < age) { age = d; v = e.vel; } }
          const k = age < 4 ? Math.exp(-age * 2.4) * tool.kraft(v) : 0, gr = 1 + k * .34, mitte = LINKS + (t.von + t.len / 2) * ww;
          quad(z.slot, t.von, t.len, mitte - t.len * cw / ZH * hh * gr / 2, y, k * 1.3, hh * gr, .78 + .22 * k, k * .45);
          if (k > .02 && ns < 80) { tool.setz(schein, ns, mitte, y, k * 1.3 - .05, t.len * ww * 2.2 + .8, hh * 2.6, 1); schein.setColorAt(ns++, farbe.copy(rows[i].color).multiplyScalar(k * .55)); }
        }
      }
      quads.count = nq; schein.count = ns; quads.instanceMatrix.needsUpdate = true; aUv.needsUpdate = aL.needsUpdate = true; tool.frisch(schein);
      for (let i = 0; i < nr; i++) namen[i].scale.setScalar(1 + env[i] * .14);
    } };
  };

  // ---- 7 · highway: a note track in real perspective with a running tracker table beside it. Every lane is a group of voices; what
  // is coming runs towards the line and its front touches it on the beat it is heard. Material and light follow the set of the chapter
  const WELT = {   // bg, floor [colour, roughness, metalness, pattern], rail, rail glow, key [roughness, metalness, clearcoat, base colour], lamps, key light
    maschinen:  { bg: 0x07080b, boden: [0x30343c, .42, .8, 'platte'], schiene: 0xc29656, glut: 0, taste: [.3, .85, .2, 0xc7a162], lampe: 0xffb45e, licht: 0xffe0b8 },
    trommeln:   { bg: 0x0b0605, boden: [0x3a342f, .92, .02, 'stein'], schiene: 0xff6a24, glut: .7, taste: [.86, .04, 0, 0x6b625a], lampe: 0xff7a2a, licht: 0xffcf9a },
    flut:       { bg: 0x030d16, boden: [0x12303f, .1, .55, 'glas'], schiene: 0x63e6ff, glut: .8, taste: [.06, .3, 1, 0x8fc9d8], lampe: 0x4fd8ff, licht: 0xc4ecff },
    club:       { bg: 0x08050d, boden: [0x17111f, .16, .5, 'lack'], schiene: 0xff3fa4, glut: .75, taste: [.12, .35, 1, 0x2a2233], lampe: 0x8a5cff, licht: 0xf0d8ff },
    dachgarten: { bg: 0x070a14, boden: [0x6a4527, .62, .04, 'holz'], schiene: 0x8a5a32, glut: 0, taste: [.5, .05, .3, 0x9a6a3c], lampe: 0xffc066, licht: 0xffd9a8 } };
  const bodenBild = art => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); let z = 7; const r = () => (z = (z * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 256, 512);
    const feld = (x, y, w, h, l) => { g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(x, y, w, h); };
    if (art === 'holz') for (let x = 0; x < 256; x += 32) { for (let y = -r() * 200; y < 512; y += 170) { feld(x + 1, y + 1, 30, 168, 165 + r() * 80 | 0); for (let i = 0; i < 9; i++) feld(x + 3 + r() * 26, y + 4, 1, 40 + r() * 120, 120 + r() * 60 | 0); } feld(x, 0, 1, 512, 60); }
    else if (art === 'stein') for (let y = 0, n = 0; y < 512; y += 64, n++) for (let x = -(n % 2) * 40; x < 256; x += 80) { feld(x, y, 80, 64, 50); feld(x + 2, y + 2, 76, 60, 150 + r() * 70 | 0); for (let i = 0; i < 60; i++) feld(x + 3 + r() * 72, y + 3 + r() * 56, 2 + r() * 3, 2, 105 + r() * 120 | 0); }
    else if (art === 'platte') for (let y = 0; y < 512; y += 128) { feld(0, y, 256, 128, 70); feld(2, y + 2, 252, 124, 190 + r() * 30 | 0); for (let i = 0; i < 260; i++) feld(r() * 250 + 2, y + r() * 120 + 3, 8 + r() * 30, 1, 150 + r() * 90 | 0); for (const x of [10, 70, 180, 240]) for (const yy of [8, 116]) feld(x, y + yy, 5, 5, 245); }
    else if (art === 'glas') { for (let y = 0; y < 512; y += 64) feld(0, y, 256, 2, 255); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(r() * 256, r() * 512, 10 + r() * 40, 3 + r() * 8, 0, 0, 7); g.stroke(); } }
    else for (let y = 0; y < 512; y += 128) { feld(0, y, 256, 64, 200); feld(0, y + 64, 256, 2, 255); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  // lettering made of one instance per character: the characters are drawn once, nothing is painted while the picture runs
  const ZEICHEN = ' 0123456789abcdefghijklmnopqrstuvwxyzABCDEFGH#-.·', ZW = 40, ZH_ = 64, SP = 16;
  const schrift = n => {
    const c = document.createElement('canvas'); c.width = ZW * SP; c.height = ZH_ * Math.ceil(ZEICHEN.length / SP); const g = c.getContext('2d');
    g.font = '700 50px "JetBrains Mono","DejaVu Sans Mono",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    [...ZEICHEN].forEach((z, i) => g.fillText(z, (i % SP + .5) * ZW, (Math.floor(i / SP) + .5) * ZH_ + 2, ZW));
    const tex = new THREE.CanvasTexture(c), zeilen = c.height / ZH_;
    const geo = new THREE.PlaneGeometry(1, 1), aZ = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), aC = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    aZ.setUsage(THREE.DynamicDrawUsage); aC.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aZ', aZ); geo.setAttribute('aC', aC);
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, uY: { value: new THREE.Vector2(0, 1e6) } }, transparent: true, depthWrite: false, depthTest: false,
      vertexShader: `attribute vec2 aZ; attribute vec4 aC; varying vec2 vUv; varying vec4 vC; varying float vY;
        void main(){ vUv = aZ + uv * vec2(${(1 / SP).toFixed(6)}, ${(1 / zeilen).toFixed(6)}); vC = aC; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D t; uniform vec2 uY; varying vec2 vUv; varying vec4 vC; varying float vY;
        void main(){ float a = texture2D(t, vUv).a * vC.a * (1. - smoothstep(uY.y * .55, uY.y, abs(vY - uY.x))); if (a < .01) discard; gl_FragColor = vec4(vC.rgb, a); }` });
    const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.renderOrder = 12;
    let k = 0;
    m.leer = () => { k = 0; };
    // text from its left edge x, middle y; h = height of the character cell
    m.wort = (s, x, y, z, h, col, a = 1, rx = 0) => { const w = h * ZW / ZH_; for (let i = 0; i < s.length && k < n; i++) { const j = ZEICHEN.indexOf(s[i]); if (j <= 0) continue;
      tool.setz(m, k, x + (i + .5) * w, y, z, w, h, 1, rx); aZ.array[k * 2] = (j % SP) / SP; aZ.array[k * 2 + 1] = 1 - (Math.floor(j / SP) + 1) / zeilen;
      const o = k * 4; aC.array[o] = col.r; aC.array[o + 1] = col.g; aC.array[o + 2] = col.b; aC.array[o + 3] = a; k++; } };
    m.fertig = () => { m.count = k; m.instanceMatrix.needsUpdate = aZ.needsUpdate = aC.needsUpdate = true; };
    return m;
  };
  const TONNAME = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'], HEX2 = v => String(Math.min(99, Math.round(v * 100))).padStart(2, '0');

  // break and drop belong to the music, not to one picture: they survive the rebuild when a voice comes or goes
  const lage = { kick: true, dunkel: 0, dropAt: -1e9 };
  V.highway = () => {
    const rows = sc.rows.slice(), welt = window.UMBAU?.jetzt, W_ = WELT[welt] || WELT.maschinen;
    // lanes: the drums in up to four groups, the played voices in up to four
    const gruppe = r => r.drum ? (r.name === 'bd' ? 0 : /^(sd|sn|cp|rim)/.test(r.name) ? 1 : /^(hh|sh|oh|rd|cr|hat)/.test(r.name) ? 2 : 3) : /bass|sub/i.test(r.label) ? 4 : /groove/i.test(r.label) ? 5 : 6;
    let erster = null; const g8 = rows.map(r => { let g = gruppe(r); if (g === 6) { erster ??= r.label; if (r.label !== erster) g = 7; } return g; });
    const spuren = [...new Set(g8)].sort((a, b) => a - b), n = spuren.length, spur = g8.map(g => spuren.indexOf(g)), glieder = spuren.map((_, l) => rows.map((_, i) => i).filter(i => spur[i] === l));
    const namen = spuren.map((g, l) => { const m = glieder[l], u = [...new Set(m.map(i => rows[i].label))]; return u.length === 1 ? u[0] : [, 'snare', 'hats', 'perc', 'bass', 'groove', 'synth', 'synths'][g]; });
    const F = window.UMBAU?.farben, hsl = {}, ton = spuren.map((_, l) => { const c = rows[glieder[l][0]].color.clone(); if (F) c.lerp([F.a, F.b, F.c][l % 3], .25); c.getHSL(hsl, THREE.SRGBColorSpace); return c.setHSL(hsl.h, Math.min(.72, hsl.s), l % 2 ? .62 : .52, THREE.SRGBColorSpace); });
    const scene = tool.raum({ bg: W_.bg, nah: 24, fern: 52, von: [-9, 13, 5], ziel: [0, 0, -9], weit: 20, env: .5, licht: W_.licht, stark: 2.4 }), cam = new THREE.PerspectiveCamera(46, W / H, .5, 100);
    const lichter = scene.children.filter(o => o.isLight).map(o => [o, o.intensity]);
    const lw = Math.min(1.5, 7.4 / n), breit = lw * n, X = l => (l - (n - 1) / 2) * lw, U = 2.6, SICHT = 14, LANG = SICHT * U;
    cam.filmOffset = 8.6; cam.position.set(0, 6.4, 7.6); cam.lookAt(0, -.6, -8.4); cam.updateProjectionMatrix(); scene.add(cam);
    const horizont = tool.himmel(scene, 0, 1.5, -44, 70, 24);
    // the world beside the track: quiet silhouettes that sink into the haze, and a soft light from both edges
    const NSIL = 22, form = welt === 'trommeln' ? tool.stein(.22) : welt === 'flut' ? new THREE.CylinderGeometry(.5, .5, 1, 24) : welt === 'dachgarten' ? new THREE.CylinderGeometry(.16, .22, 1, 10) : tool.stein(.05);
    const sil = new THREE.InstancedMesh(form, new THREE.MeshStandardMaterial({ color: new THREE.Color(W_.boden[0]).multiplyScalar(1.5), roughness: welt === 'flut' ? .08 : .7, metalness: welt === 'flut' || welt === 'club' ? .7 : .25, transparent: welt === 'flut', opacity: welt === 'flut' ? .7 : 1 }), NSIL);
    const zier = new THREE.InstancedMesh(welt === 'dachgarten' ? new THREE.SphereGeometry(.5, 16, 12) : new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(W_.lampe).multiplyScalar(.55) }), NSIL); sil.frustumCulled = zier.frustumCulled = false; scene.add(sil, zier);
    for (let i = 0; i < NSIL; i++) { const seite = i % 2 ? 1 : -1, k = i >> 1, z = 2 - k * 3.9 - (i % 2) * 1.6, x = seite * (breit / 2 + 3.4 + ((k * 37) % 11) * .42), hoch = 2.2 + ((k * 53 + i * 7) % 13) * .34, dick = welt === 'dachgarten' ? 1 : welt === 'trommeln' ? 1.3 + (k % 3) * .35 : welt === 'club' ? 1.9 : welt === 'flut' ? .7 + (k % 3) * .3 : .5;
      tool.setz(sil, i, x, hoch / 2 - .8, z, dick, hoch, welt === 'maschinen' || !welt ? .5 : dick * .7, 0, welt === 'trommeln' ? k * 1.7 : 0, welt === 'trommeln' ? ((k % 5) - 2) * .03 : 0);
      if (welt === 'dachgarten') tool.setz(zier, i, x, hoch - .7, z, .7, .55, .7); else if (welt === 'club') tool.setz(zier, i, x - seite * .97, hoch / 2 - .8, z + .68, .05, hoch * .9, .05); else if (welt === 'flut') tool.setz(zier, i, x, hoch - .8, z, dick * .8, .04, dick * .8); else if (welt === 'trommeln') tool.setz(zier, i, x - seite * .5, -.62, z + .9, .3, .14, .3); else tool.setz(zier, i, x - seite * .3, hoch - .9, z + .27, .12, .28, .03); }
    if (welt !== 'club' && welt !== 'flut' && welt !== 'trommeln' && welt !== 'dachgarten') { const riegel = new THREE.InstancedMesh(tool.stein(.05), sil.material, 6); for (let i = 0; i < 6; i++) tool.setz(riegel, i, 0, 7.6, -8 - i * 6.5, breit + 9, .34, .3); scene.add(riegel); }
    const seiten = [-1, 1].map(s => tool.himmel(scene, s * 24, 4, -30, 34, 34));
    const bild = bodenBild(W_.boden[3]); bild.repeat.set(Math.max(1, breit / 4), (LANG + 14) / 8);
    const boden = new THREE.Mesh(new THREE.BoxGeometry(breit + .5, .5, LANG + 14), new THREE.MeshStandardMaterial({ color: W_.boden[0], roughness: W_.boden[1], metalness: W_.boden[2], map: bild }));
    boden.position.set(0, -.27, -(LANG + 14) / 2 + 7); boden.receiveShadow = true; scene.add(boden);
    const kanten = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, LANG + 14, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: W_.schiene, emissive: W_.schiene, emissiveIntensity: W_.glut, roughness: .28, metalness: .85 }), n + 1); kanten.frustumCulled = false; scene.add(kanten);
    for (let l = 0; l <= n; l++) { const rand = l === 0 || l === n, d = rand ? .12 : .028; tool.setz(kanten, l, (l - n / 2) * lw + (l === 0 ? -.18 : l === n ? .18 : 0), rand ? .06 : 0, -(LANG + 14) / 2 + 7, d, d, 1); }
    // lamps on both sides travel with the music (on the roof garden a string of lights)
    const NL = 48, lampen = tool.glueh(new THREE.SphereGeometry(1, 14, 10), { color: 0xffffff, roughness: .3, metalness: .2 }, NL, .5), masten = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .06, 1, 8), new THREE.MeshStandardMaterial({ color: 0x3a3038, roughness: .5, metalness: .6 }), NL); lampen.frustumCulled = masten.frustumCulled = false; scene.add(lampen, masten);
    farbe.set(W_.lampe); for (let i = 0; i < NL; i++) lampen.setColorAt(i, farbe);
    // the line, one key per lane with its light seam and its name
    const linie = new THREE.Mesh(new THREE.BoxGeometry(breit + .6, .05, .1), new THREE.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffe2b0, emissiveIntensity: .8 })); linie.position.set(0, .04, 0); scene.add(linie);
    const taste = tool.glueh(tool.stein(.14), { color: 0xffffff, roughness: W_.taste[0], metalness: W_.taste[1], clearcoat: W_.taste[2], clearcoatRoughness: .15 }, n, .05); taste.castShadow = taste.receiveShadow = true; scene.add(taste);
    const einlage = tool.glueh(tool.stein(.1), { color: 0xffffff, roughness: .25, metalness: .3 }, n, .18); scene.add(einlage);
    const saum = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tool.schein(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), n); saum.frustumCulled = false; scene.add(saum);
    for (let l = 0; l < n; l++) { taste.setColorAt(l, farbe.set(W_.taste[3]).lerp(ton[l], .22)); einlage.setColorAt(l, ton[l]); saum.setColorAt(l, farbe.set(0));
      const t = tool.text(namen[l], { h: .44, farbe: '#' + ton[l].getHexString() }); t.scale.setScalar(Math.min(1, lw * (n > 5 ? 1.12 : .95) / t.breite)); t.rotation.x = -.8; t.position.set(X(l), .12, 1.22 + (n > 5 ? (l % 2) * .4 : 0)); scene.add(t); }
    // notes: the head (touches the line on the beat) and, for long ones, the glowing band behind it
    const NS = 520, kopf = tool.glueh(tool.stein(.16), { color: 0xffffff, roughness: Math.max(.16, W_.taste[0] * .5), metalness: .35, clearcoat: .7, clearcoatRoughness: .2 }, NS, .22); kopf.castShadow = true; scene.add(kopf);
    const band = tool.glueh(tool.stein(.08), { color: 0xffffff, roughness: .3, metalness: .2 }, 160, .16); scene.add(band);
    const NF = 220, funke = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), NF); funke.frustumCulled = false; for (let i = 0; i < NF; i++) funke.setColorAt(i, farbe.set(0)); scene.add(funke);
    const striche = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), SICHT + 2); striche.frustumCulled = false; scene.add(striche);
    for (let i = 0; i < SICHT + 2; i++) striche.setColorAt(i, farbe.set(0));
    const nummern = schrift(24); nummern.material.depthTest = true; scene.add(nummern);
    // ---- the tracker table at the right: one row per sixteenth, the running one in the middle
    const ue = new THREE.Scene(), uc = new THREE.OrthographicCamera(0, W, H, 0, -10, 10);
    const CW = Math.min(58, 420 / n), RH = 25, REIHEN = 19, TW = 34 + n * CW, TX = W - 22 - TW, MY = 340, HALB_ = (REIHEN / 2) * RH;
    const flach = (w, h, x, y, col, a, z = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: a, depthTest: false, depthWrite: false })); m.position.set(x + w / 2, y, z); m.renderOrder = z + 2; ue.add(m); return m; };
    flach(TW + 16, REIHEN * RH + 40, TX - 8, MY + 12, 0x04060a, .72, 0); flach(TW + 16, RH, TX - 8, MY, 0xfff0d0, .14, 1);
    for (let l = 0; l < n; l++) { flach(CW - 6, 3, TX + 34 + l * CW, MY + HALB_ + 5, ton[l], 1, 2); flach(1, REIHEN * RH, TX + 30 + l * CW, MY, 0x8a92a8, .16, 2); }
    const kopfz = schrift(8 * 10), tafel = schrift((n + 1) * (REIHEN + 3) * 6), roll_ = new THREE.Group(); roll_.add(tafel); ue.add(kopfz, roll_);
    tafel.material.uniforms.uY.value.set(MY, HALB_ + 6);
    kopfz.leer(); namen.forEach((s, l) => { const k = (s.length > 6 ? s.split(' ')[0] : s).replace(/[^a-zA-Z0-9#.-]/g, '').slice(0, 7), h = Math.min(20, (CW - 4) / Math.max(1, k.length) * ZH_ / ZW); kopfz.wort(k, TX + 34 + l * CW, MY + HALB_ + 19, 0, h, ton[l]); }); kopfz.fertig();
    const ZR = 16 * (VOR + 2), zelle = new Int16Array(ZR * 8), text = [], weiss = new THREE.Color(0xd9dde8), grau = new THREE.Color(0x767d92);
    const lo = new Float32Array(8), hi = new Float32Array(8), von = new Int8Array(16), lenv = new Float32Array(8), lalt = new Float32Array(8);
    let ver = -1, zeile = -1e9, basis = 0, stSeen = null;
    const lies = () => {
      ver = sc.ver; zeile = -1e9; lo.fill(999); hi.fill(-999); zelle.fill(0); basis = (sc.bar - 1) * 16; von.fill(0);
      glieder.forEach(m => m.forEach((r, j) => { von[r] = j; }));
      for (let i = 0; i < sc.n; i++) { const r = sc.row[i], l = spur[r], p = sc.pit[i]; if (l === undefined) continue;
        if (p >= 0) { if (p < lo[l]) lo[l] = p; if (p > hi[l]) hi[l] = p; }
        text[i] = (rows[r].drum ? rows[r].name.slice(0, 3).padEnd(3) : p < 0 ? '---' : p >= 24 ? TONNAME[Math.round(p) % 12] + (Math.floor(Math.round(p) / 12) - 1) : String(Math.round(p)).padStart(3, ' ')) + ' ' + HEX2(sc.vel[i]);
        const z = Math.floor(sc.on[i] * 4 + .25) - basis, c = z * 8 + l; if (z >= 0 && z < ZR && (!zelle[c] || sc.vel[i] > sc.vel[zelle[c] - 1])) zelle[c] = i + 1; }
    };
    const tabelle = z0 => {
      tafel.leer(); const start = window.STREAM.st?.kapitel?.start ?? 1;
      for (let d = -REIHEN / 2 - 1 | 0; d <= (REIHEN / 2 + 1 | 0); d++) { const z = z0 + d, y = MY - d * RH, m = ((z % 16) + 16) % 16, takt = Math.floor(z / 16) + 2 - start;
        if (m === 0) tafel.wort(String(takt % 1000), TX - 2, y, 0, 18, weiss); else tafel.wort(m.toString(16).toUpperCase().padStart(2, '0'), TX + 4, y, 0, 18, grau, m % 4 ? .7 : 1);
        for (let l = 0; l < n; l++) { const k = z - basis, i = k >= 0 && k < ZR ? zelle[k * 8 + l] - 1 : -1, x = TX + 34 + l * CW, h = Math.min(21, (CW - 3) / 6 * ZH_ / ZW);
          if (i < 0) tafel.wort('··· ··', x, y, 0, h, grau, m % 4 ? .3 : .6); else { tafel.wort(text[i].slice(0, 3), x, y, 0, h, ton[l]); tafel.wort(text[i].slice(4), x + 4 * h * ZW / ZH_, y, 0, h, weiss, .75); } } }
      tafel.fertig();
    };
    return { scene, cam, ueber: { scene: ue, cam: uc }, frame(beat, dt) {
      if (ver !== sc.ver) lies();
      const st = window.STREAM.st;
      // break: the track gets darker; the drop: the camera runs down the track once, calmly
      if (st !== stSeen) { stSeen = st; if (st && st.kick !== lage.kick) { if (st.kick) lage.dropAt = beat; lage.kick = st.kick; } }
      const dunkel = lage.dunkel += ((lage.kick ? 0 : 1) - lage.dunkel) * Math.min(1, dt * 1.2);
      for (const [o, i0] of lichter) o.intensity = i0 * (1 - .75 * dunkel); scene.environmentIntensity = .5 * (1 - .75 * dunkel); kanten.material.emissiveIntensity = W_.glut * (1 - .7 * dunkel);
      const q = (beat - lage.dropAt) / 12, fahrt = q > 0 && q < 1 ? Math.sin(Math.PI * q) ** 2 : 0;
      cam.position.set(Math.sin(beat / 52) * .9, 6.4 - fahrt * 2.4, 7.6 - fahrt * .6); cam.lookAt(0, -.6 + fahrt * .6, -8.4 - fahrt * 4);
      horizont((.6 + .5 * fahrt) * (1 - .5 * dunkel)); seiten[0](.45 * (1 - .5 * dunkel)); seiten[1](.45 * (1 - .5 * dunkel));
      bild.offset.y = (beat * U / 8) % 1;
      lenv.fill(0); lalt.fill(99); for (let r = 0; r < rows.length; r++) { const l = spur[r]; if (env[r] > lenv[l]) lenv[l] = env[r]; if (alter[r] < lalt[l]) lalt[l] = alter[r]; }
      let nk = 0, nb = 0, nf = 0;
      for (let i = 0; i < sc.n && nk < NS; i++) {
        const on = sc.on[i], dist = on - beat; if (dist > SICHT) break;
        const r = sc.row[i], row = rows[r], l = spur[r]; if (!row || l === undefined) continue;
        const dauer = Math.min(sc.off[i] - on, 8), kraft = tool.kraft(sc.vel[i]), d = -dist, lang = !row.drum && dauer > .4;
        if (d > (lang ? dauer : .35) + .1) continue;
        const m = glieder[l].length, p = sc.pit[i], hat = !row.drum && p >= 0 && hi[l] > lo[l];
        const x = X(l) + (hat ? ((p - lo[l]) / (hi[l] - lo[l]) - .5) * lw * .46 : row.drum && m > 1 ? (von[r] - (m - 1) / 2) * lw * .74 / m : 0);
        const w = lw * (row.drum ? .76 / Math.min(2.2, Math.max(1, m * .75)) : .42) * (.6 + .4 * kraft), h = (row.name === 'bd' ? .36 : .26) * (.55 + .45 * kraft), tief = row.name === 'bd' ? .5 : .36;
        const weg = d > 0 ? Math.max(0, 1 - d / .35) : 1;      // swallowed by the key
        if (weg > 0) { const tf = tief * weg; tool.setz(kopf, nk, x, h * weg / 2 + .04, d > 0 ? -tf / 2 : -dist * U - tief / 2, w, h * weg, tf);
          kopf.setColorAt(nk, farbe.copy(ton[l]).multiplyScalar(1 - .45 * dunkel)); kopf.glow.array[nk] = d >= 0 ? .9 * kraft * weg : .08 + .2 * Math.max(0, 1 - dist / 2); nk++; }
        if (lang && nb < 160) { const vorn = d > 0 ? 0 : -dist * U - tief, hinten = -(dist + dauer * .94) * U; if (hinten < vorn - .05) {
          tool.setz(band, nb, x, .09, Math.min(0, (vorn + hinten) / 2), w * .42, .08 + .05 * kraft, vorn - hinten); band.setColorAt(nb, ton[l]); band.glow.array[nb] = d >= 0 ? .75 * kraft : 0; nb++; } }
        if (d >= 0 && d < .7) { const t = d / .7; for (let j = 0; j < 5 && nf < NF; j++) { const a = i * 2.4 + j * 1.9, v = .5 + ((i * 7 + j * 3) % 5) * .14;
          tool.setz(funke, nf, x + Math.sin(a) * w * .35 + Math.sin(a) * v * t * .5, .25 + (1.9 * t - 1.7 * t * t) * v, .05 + Math.cos(a) * v * t * .6, .028 * (1 - t * .6) * (.6 + .4 * kraft));
          funke.setColorAt(nf++, farbe.copy(ton[l]).multiplyScalar((1 - t) * (1 - t) * .9 * kraft)); } }
      }
      kopf.count = nk; band.count = nb; funke.count = nf; tool.frisch(kopf); tool.frisch(band); tool.frisch(funke);
      for (let l = 0; l < n; l++) { const t = lalt[l] * 60 / window.STREAM.bpm, feder = t < 1 ? Math.exp(-t * 9) * Math.cos(t * 20) : 0;
        tool.setz(taste, l, X(l), .1 - feder * .12, .52, lw * .88, .24, .85); taste.glow.array[l] = lenv[l] * .5;
        tool.setz(einlage, l, X(l), .235 - feder * .12, .52, lw * .56, .05, .34); einlage.glow.array[l] = lenv[l] * 1.1;
        tool.setz(saum, l, X(l), .26, .1, lw * 1.7, 2.2, 1, -Math.PI / 2); saum.setColorAt(l, farbe.copy(ton[l]).multiplyScalar(lenv[l] * .36)); }
      tool.frisch(taste); tool.frisch(einlage); tool.frisch(saum);
      // beat and bar lines run with the notes, the bar number beside them
      const b0 = Math.ceil(beat); nummern.leer();
      for (let j = 0; j < SICHT + 2; j++) { const b = b0 + j - 1, z = -(b - beat) * U, takt = ((b % 4) + 4) % 4 === 0;
        if (z > .0) { tool.setz(striche, j, 0, -1, 0, 0); continue; }
        tool.setz(striche, j, 0, .006, z, breit, .012, takt ? .09 : .03); striche.setColorAt(j, farbe.set(0x9fb0d8).multiplyScalar(takt ? .55 : .16));
        if (takt) nummern.wort(String((b / 4 + 2 - (window.STREAM.st?.kapitel?.start ?? 1)) % 1000), -breit / 2 - 1.5, .12, z, .7, weiss, .8 * Math.min(1, (z + LANG) / 8)); }
      tool.frisch(striche); nummern.fertig();
      for (let j = 0; j < NL; j++) { const seite = j % 2 ? 1 : -1, k = j >> 1, u = (((k * 2 - beat) % NL) + NL) % NL, z = 3 - u * U * .66, x = seite * (breit / 2 + .9), hy = .9 + (welt === 'dachgarten' ? Math.abs(Math.sin(k * 1.3)) * .3 : 0);
        tool.setz(lampen, j, x, hy, z, .09); tool.setz(masten, j, x, hy / 2 - .25, z, 1, hy + .4, 1); lampen.glow.array[j] = (.5 + .35 * Math.exp(-(((beat % 4) + 4) % 4) * 1.2)) * (1 - .7 * dunkel); }
      tool.frisch(lampen); masten.instanceMatrix.needsUpdate = true;
      // the table rolls smoothly; its characters are set anew once per sixteenth
      const r = beat * 4, z0 = Math.round(r); if (z0 !== zeile) { zeile = z0; tabelle(z0); }
      roll_.position.y = (r - z0) * RH;
    } };
  };

  // ================================================================ the stage for them: own target, 30 pictures a second, built and freed
  const NAMEN = ['highway', 'roll', 'orbit', 'marbles', 'loom', 'strings', 'rain'];
  N.liste = () => (tick(), sc.n > 0 && sc.rows.length ? NAMEN.filter(n => V[n]) : []);
  const blitMat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t; varying vec2 vUv;
      vec3 aces(vec3 c){ c *= 1.05; vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .432951) + .238081; return clamp(a / b, 0., 1.); }
      void main(){ vec3 c = aces(texture2D(t, vUv).rgb); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.); }` });
  const quad = new FullScreenQuad(blitMat);
  let lebende = 0;
  const weg = v => { v.ende?.(); frei(v.scene); if (v.ueber) frei(v.ueber.scene); };
  const frei = scene => scene.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) { x.map?.dispose(); x.dispose(); } if (o.isLight) o.shadow?.dispose(); if (o.isInstancedMesh) o.dispose(); });
  // full screen the title card lies over the lower edge of the stream: the picture sits a little smaller at the top there
  const rahmen = (v, gross) => { if (gross) v.cam.setViewOffset(W * .86, H * .86, -W * .07, 0, W, H);
    else if (v.ueber) { v.cam.setViewOffset(W * .74, H * .74, -W * .06, 0, W, H); v.ueber.cam.setViewOffset(W, H, 104, 46, W, H); }   // on the wall the desk and the trees cover its lower edge
    v.cam.updateMatrixWorld(); return v; };
  N.prepare = async (name, gross) => {
    tick(); if (!V[name] || !sc.n) return null;
    let rt = null, vis = null, key = '';
    const zeilen = () => sc.rows.map(r => r.key + r.label).join() + (name === 'highway' ? window.UMBAU?.jetzt : '');
    try {
      lebende++; rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
      vis = rahmen(V[name](), gross); key = zeilen();
      const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); const warten = [renderer.compileAsync(vis.scene, vis.cam), vis.ueber && renderer.compileAsync(vis.ueber.scene, vis.ueber.cam)]; renderer.setRenderTarget(old); await Promise.all(warten);
    } catch (e) { console.error('noten: build', name, e); if (vis) weg(vis); rt?.dispose(); lebende--; return null; }
    let last = -1e9, due = 0, tot = false, schritt = 33, vorher = -1, stand = -1;
    const h = { name, tex: rt.texture, takte: [16, 24, 32][Math.random() * 3 | 0],
      render(force) {
        if (tot) return false; const now = performance.now(); if (!force && now < due - 6) return false;
        due = Math.max(due + 1000 / 30, now + 12); const roh = now - last;
        const dt = Math.min(.1, (now - last) / 1000); schritt += (Math.min(60, now - last) - schritt) * .08; last = now;
        tick(); if (!sc.n) return false;
        // a voice came or went: the picture is built again around the new set of voices (same materials, so nothing new to compile)
        if (stand !== sc.ver && (stand = sc.ver, zeilen() !== key)) { key = zeilen(); const t = performance.now(); weg(vis); vis = rahmen(V[name](), gross); N.mess.bau.push(performance.now() - t); }
        // the picture is drawn a little ahead: half a picture step, so it lies around the sound instead of behind it
        const echt = S.beat(), lead = Math.min(25, schritt / 2), beat = echt + lead * S.bpm / 60000;
        const t0 = performance.now(); huelle(beat); vis.frame(beat, dt);
        const t1 = performance.now(), old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); gpuAn(); renderer.render(vis.scene, vis.cam); if (vis.ueber) { renderer.autoClear = false; renderer.render(vis.ueber.scene, vis.ueber.cam); renderer.autoClear = true; } gpuAus(); renderer.setRenderTarget(old);
        messen(echt, beat, vorher, t1 - t0, performance.now() - t1, Math.min(1000, roh)); vorher = beat;
        return true;
      },
      blit(target) { blitMat.uniforms.t.value = rt.texture; const old = renderer.getRenderTarget(); renderer.setRenderTarget(target); quad.render(renderer); renderer.setRenderTarget(old); },
      frei() { if (tot) return; tot = true; weg(vis); rt.dispose(); if (--lebende <= 0 && tool._env) { tool._env.dispose(); tool._env = null; } } };
    huelle(S.beat()); h.render(true);
    return h;
  };
  // graphics time of the picture, where the browser lets us ask (only while someone measures: N.mess.uhr = true)
  let ext = null, frage = null; const offen = [];
  function gpuAn() { frage = null; if (!N.mess.uhr) return; const gl = renderer.getContext(); ext = ext || gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!ext) return;
    for (let i = offen.length - 1; i >= 0; i--) if (gl.getQueryParameter(offen[i], gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) N.mess.gpu.push(gl.getQueryParameter(offen[i], gl.QUERY_RESULT) / 1e6); gl.deleteQuery(offen[i]); offen.splice(i, 1); }
    if (gl.getQuery(ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)) return; frage = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, frage); }
  function gpuAus() { if (!frage) return; renderer.getContext().endQuery(ext.TIME_ELAPSED_EXT); offen.push(frage); frage = null; }
  // test figures: how far the first picture that shows a note lies from its onset on the studio's clock (ms, + = late), and the cost
  function messen(echt, beat, vorher, ms, ren, abstand) {
    const M = N.mess; if (M.js.length < 600) { M.js.push(ms); M.ms.push(ren); M.frames.push(abstand); }
    if (vorher < 0 || beat - vorher > 1) return;
    for (let i = 0; i < sc.n; i++) { const on = sc.on[i]; if (on > beat) break; if (on > vorher && M.onset.length < 1500) M.onset.push((echt - on) * 60000 / S.bpm); }
  }

  // ---- full frame: one interlude, registered with the flights
  let voll = null, vollName = '';
  if (window.ZWISCHEN) ZWISCHEN.reg({ name: 'noten', takte: 16, fest: !!(FEST && Q.get('voll')),
    async bau() {},
    start() { const l = N.liste(); if (!l.length) throw new Error('noten: no code'); this.takte = Math.random() < .5 ? 16 : 24;
      vollName = l.includes(FEST) ? FEST : Math.random() < .5 && l.includes('highway') ? 'highway' : l[Math.random() * l.length | 0];
      voll?.frei(); voll = null; const n = vollName; N.prepare(n, true).then(h => { if (vollName === n) voll = h; else h?.frei(); }); },
    bereit: () => !!voll,
    render(r, target) { if (voll && voll.render()) voll.blit(target); },
    ende_() { vollName = ''; voll?.frei(); voll = null; } });
  if (FEST && Q.get('voll')) { const i = setInterval(async () => { if (S.st && window.ZWISCHEN && N.liste().includes(FEST) && await ZWISCHEN.zeig('noten', 9999)) clearInterval(i); }, 500); }
}
