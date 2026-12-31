// Cypher Vision · 16g-graph (classic script, every broadcast): a graph wires the music to the stage. Sources (clock, sections, every voice read
// from the Strudel code, levels, key, colours) flow through processing nodes into targets the stage parts register. Format and nodes: GRAPH.md.
//   GRAPH.ziel(name, { min, max, ruhe, setze(v, i), art: 'licht'|'bewegung'|'wert', stellen, name })   a part of the stage that can be driven.
//     Without a graph it gets `ruhe` every frame. A 'licht' target is slew limited here, so no graph can make it flicker.
//   GRAPH.lade(json | null)  run this graph, cross-faded from the one before (false = refused, the old one stays)
//   GRAPH.noten(muster, cycle)  the notes of one bar per voice  ·  GRAPH.ms  cost per frame  ·  GRAPH.fehler  last refusal
// Graph files come from /graph?welt=<set> (checked every 3 s): rewiring needs no restart.
{
  const ZIELE = new Map(), FADE = 2, AUF = 8, AB = 2.5;            // seconds of the cross-fade; rise and fall per second of a light target (share of its range)
  const G = window.GRAPH = { ms: 0, fehler: null, aus: false, ZIELE,
    ziel(name, z) { const n = z.stellen || 1; ZIELE.set(name, { min: 0, max: 1, ruhe: z.min || 0, art: 'wert', ...z, id: name, n, v: new Float64Array(n).fill(z.ruhe ?? z.min ?? 0), tot: false }); } };

  // small glowing points for parts that need something new to drive (fireflies, sparks): invisible at rest
  let punkt = null;
  G.punkte = (parent, n, o) => {
    if (!punkt) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), v = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      v.addColorStop(0, '#fff'); v.addColorStop(.3, 'rgba(255,255,255,.75)'); v.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = v; x.fillRect(0, 0, 64, 64); punkt = new THREE.CanvasTexture(c); }
    const pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: punkt, color: o.color, size: o.size, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.frustumCulled = false; p.visible = false; parent.add(p);
    return { pos, p, zeig(v) { p.visible = v > .01; p.material.opacity = v; if (p.visible) geo.attributes.position.needsUpdate = true; return p.visible; } };
  };

  // ---- the notes of a bar: every part of every pattern with its own velocity and swing
  const GRUPPE = { bd: 'kick', sd: 'snare', cp: 'snare', hh: 'hat', oh: 'hat', sh: 'hat', rd: 'hat' };
  const TON = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const midiVon = s => { const m = /^([a-g])(#|b)?(-?\d)/i.exec(s); return m ? 12 * (+m[3] + 1) + TON[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : -1; };
  const STIMMEN = ['kick', 'snare', 'hat', 'perc', 'bass', 'chord', 'synth', 'box'];
  const teile = text => {                                            // the parts of stack(a, b, …), else the text itself
    if (!text.startsWith('stack(')) return [text];
    const out = []; let t = 0, q = false, a = 6;
    for (let i = 6; i < text.length; i++) { const c = text[i]; if (c === '"') q = !q; if (q) continue; if (c === '(') t++; else if (c === ')') t--; if ((c === ',' && t === 0) || t < 0) { out.push(text.slice(a, i).trim()); a = i + 1; } if (t < 0) break; }
    return out;
  };
  const blatt = (mini, cyc) => {                                     // leaves of a quoted pattern at this bar; a trailing /n stretches it over n bars
    const m = /^(.*)\/(\d+)$/.exec(mini); if (m) { mini = m[1]; if (cyc % +m[2]) return []; cyc /= +m[2]; }
    const text = `s("${mini}")`; return window.LIVECODE.aktiv(text, cyc).map(b => ({ w: text.slice(b.a, b.b), von: b.von }));
  };
  const noten = (muster, cyc) => {
    const out = {}; for (const s of STIMMEN) out[s] = [];
    for (const m of muster) for (const teil of teile(m.text)) {
      const q = /\b(note|s|n)\("([^"]*)"\)/.exec(teil); if (!q) continue;
      const vq = /\.velocity\(\s*(?:"([^"]*)"|([\d.]+))\s*\)/.exec(teil), sw = /\.swingBy\(\s*(-?[\d.]+)\s*,\s*(\d+)\s*\)/.exec(teil);
      const vel = vq?.[1] != null ? blatt(vq[1], cyc).sort((a, b) => a.von - b.von) : null, fest = vq?.[2] != null ? +vq[2] : .8;
      const ereignisse = blatt(q[2], cyc), drum = q[1] === 's';
      const midis = drum ? [] : ereignisse.map(e => midiVon(e.w)).filter(x => x >= 0).sort((a, b) => a - b), akkord = !drum && q[2].includes(','), mitte = midis[midis.length >> 1];
      const nach = new Map();                                        // one note per voice and onset (a chord is one hit)
      for (const e of ereignisse) {
        const von = e.von + 1e-6; let v = fest; if (vel) for (const x of vel) { if (x.von > von) break; v = parseFloat(x.w) || 0; }
        if (v <= 0) continue;
        const midi = drum ? -1 : midiVon(e.w);
        const namen = drum ? [GRUPPE[e.w.split(':')[0]] || 'perc'] : midi < 0 ? ['box'] : mitte < 48 ? ['bass'] : akkord ? ['chord', 'synth'] : ['synth'];
        let pos = e.von; if (sw) { const h = pos * +sw[2] % 1; if (h >= .5 - 1e-6 && h < 1 - 1e-6) pos += +sw[1] / (2 * +sw[2]); }
        for (const s of namen) { const k = s + Math.round(e.von * 1e4), alt = nach.get(k);
          if (alt) { alt.vel = Math.max(alt.vel, v); alt.midi = Math.max(alt.midi, midi); } else { const n = { beat: pos * 4, vel: v, midi }; nach.set(k, n); out[s].push(n); } }
      }
    }
    for (const s of STIMMEN) { out[s].sort((a, b) => a.beat - b.beat); const max = Math.max(1e-6, ...out[s].map(n => n.vel)); for (const n of out[s]) n.staerke = .4 + .6 * n.vel / max; }
    return out;
  };
  G.noten = noten;

  // what is known about the notes: the bars before, around and after now, rebuilt once per bar or when a pattern changes
  const noteNow = {}; for (const s of STIMMEN) noteNow[s] = { liste: [], jeTakt: 0 };
  const stroeme = new Map(); let quelle = null, hoerbar = null, sig = '', cycNow = NaN;
  const takt = new Map();                                             // a bar once read stays until a pattern or the audible streams change
  const lesenTakt = c => takt.get(c) || takt.set(c, noten([...stroeme.values()].map(s => ({ strom: s.strom, text: s.alt != null && c * 4 < s.ab - .01 ? s.alt : s.text })).filter(m => !hoerbar || hoerbar.includes(m.strom)), c)).get(c);
  const bauen = cyc => {
    for (const c of takt.keys()) if (c < cyc - 1 || c > cyc + 1) takt.delete(c);
    const takte = [cyc - 1, cyc, cyc + 1].map(lesenTakt);
    for (const s of STIMMEN) { const l = []; takte.forEach((t, k) => { for (const n of t[s]) l.push({ ...n, beat: (cyc - 1 + k) * 4 + n.beat }); }); noteNow[s].liste = l; noteNow[s].jeTakt = takte[1][s].length; }
  };
  const lesen = cyc => {
    const m = window.LIVECODE?.muster, an = window.STREAM.st?.an || null;
    let neu = cyc !== cycNow, anders = false;
    if (m && m !== quelle) { quelle = m; const da = new Set();
      for (const x of m) { da.add(x.strom); const s = stroeme.get(x.strom); if (!s) stroeme.set(x.strom, { strom: x.strom, text: x.text, alt: null, ab: 0 }); else if (s.text !== x.text) { s.alt = s.text; s.text = x.text; s.ab = x.ab_beat || 0; } }
      for (const n of stroeme.keys()) if (!da.has(n)) stroeme.delete(n);
      const z = [...stroeme.values()].map(s => s.strom + s.text).join('|'); if (z !== sig) { sig = z; anders = true; } }
    if (an !== hoerbar && String(an) !== String(hoerbar)) anders = true;
    hoerbar = an; if (anders) { takt.clear(); neu = true; } if (neu) { cycNow = cyc; bauen(cyc); }
  };

  // ---- levels of the studio, only asked while a graph listens to them
  let pegelDa = {}, pegelWill = 0;
  setInterval(async () => { if (performance.now() - pegelWill > 1000) return; try { pegelDa = (await (await fetch('/pegel')).json()).kanaele || {}; } catch (e) {} }, 250);

  // ---- nodes. A node is built once: (node, k) -> frame function. k.o(port) claims an output, k.i(port) reads an input (the strongest edge, else the node's value)
  let beat = 0, vorher = 0, dt = 0, lead = 0, spring = true;
  const klemm = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const kreuzt = per => !spring && Math.floor((beat + lead) / per) > Math.floor(vorher / per);
  const KNOTEN = {
    takt: (n, k) => { const a = k.o('aus'), t = k.o('trig'), nr = k.o('nr'); return () => { a.v = ((beat / 4) % 1 + 1) % 1; t.v = kreuzt(4) ? 1 : 0; nr.v = Math.floor(beat / 4) + 1; }; },
    beat: (n, k) => { const a = k.o('aus'), t = k.o('trig'), nr = k.o('nr'), j = n.je || 1; return () => { a.v = ((beat / j) % 1 + 1) % 1; t.v = kreuzt(j) ? 1 : 0; nr.v = Math.floor(beat / j); }; },
    phrase: (n, k) => { const a = k.o('aus'), t = k.o('trig'), j = 4 * (n.takte || 8); return () => { a.v = ((beat / j) % 1 + 1) % 1; t.v = kreuzt(j) ? 1 : 0; }; },
    abschnitt: (n, k) => { const g = k.o('groove'), b = k.o('break'), au = k.o('aufbau'), d = k.o('drop'), t = k.o('trig'); let alt = '';
      return () => { const S = window.STREAM, art = S.art || 'lauf', drop = art === 'lauf' && S.beat() < (S._dropBeat ?? -99) + 32, jetzt = drop ? 'drop' : art; g.v = art === 'lauf' ? 1 : 0; b.v = art === 'break' ? 1 : 0; au.v = art === 'aufbau' ? 1 : 0; d.v = drop ? 1 : 0; t.v = alt && jetzt !== alt ? 1 : 0; alt = jetzt; }; },
    drop: (n, k) => { const a = k.o('aus'), tk = k.o('takte'), w = n.fenster || 8; return () => { const d = window.STREAM.toDrop?.() ?? Infinity, da = d >= 0 && d < 1e3; tk.v = da ? d : 99; a.v = da && window.STREAM.art !== 'lauf' ? klemm(1 - d / w) : 0; }; },
    energie: (n, k) => { const a = k.o('aus'); return () => { a.v = klemm(window.STREAM.energie); }; },
    stimme: (n, k) => {
      const s = noteNow[n.stimme]; if (!s) throw new Error('unknown voice ' + n.stimme);
      const t = k.o('trig'), vel = k.o('vel'), midi = k.o('midi'), ton = k.o('ton'), dichte = k.o('dichte'), nr = k.o('nr');
      return () => { dichte.v = klemm(s.jeTakt / 16); t.v = 0; const l = s.liste, bis = beat + lead; if (spring) return;
        for (let i = 0; i < l.length; i++) { const e = l[i]; if (e.beat > bis) break; if (e.beat <= vorher) continue;
          if (e.staerke > t.v) t.v = e.staerke; vel.v = e.vel; if (e.midi >= 0) { midi.v = e.midi; ton.v = klemm((e.midi - 24) / 60); } nr.v++; } };
    },
    vorlauf: (n, k) => {                                              // looks ahead in the code: fires `schlaege` beats before a note, aus rises 0..1 towards it
      const s = noteNow[n.stimme]; if (!s) throw new Error('unknown voice ' + n.stimme);
      const t = k.o('trig'), a = k.o('aus'), w = klemm(n.schlaege ?? 1, .05, 3.5);
      return () => { t.v = 0; a.v = 0; const l = s.liste; if (spring) return;
        for (let i = 0; i < l.length; i++) { const e = l[i].beat - w; if (e > vorher && e <= beat + lead) t.v = l[i].staerke; if (l[i].beat > beat) { if (e <= beat) a.v = klemm((beat - e) / w); break; } } };
    },
    pegel: (n, k) => { const a = k.o('aus'), kanal = n.kanal || 'master'; return () => { pegelWill = performance.now(); const db = pegelDa[kanal]?.median_db; a.v = db == null ? 0 : klemm(1 + db / 48); }; },
    tonart: (n, k) => { const a = k.o('aus'), m = k.o('moll'); let alt, p = 0, mo = 1; return () => { const t = window.STREAM.st?.kapitel?.tonart; if (t !== alt) { alt = t; const q = /^([A-Ga-g][#b]?)\s*(\w*)/.exec(t || ''); if (q) { p = (midiVon(q[1] + '0') - 12 + 12) % 12; mo = /^(maj|ionian|lydian|mixo)/i.test(q[2]) ? 0 : 1; } } a.v = p / 12; m.v = mo; }; },
    farbe: (n, k) => { const a = k.o('aus'), h = { h: 0, s: 0, l: 0 }; return () => { const c = window.UMBAU?.farben?.[n.farbe || 'a']; if (c) { c.getHSL(h); a.v = h.h; } }; },
    konst: (n, k) => { const a = k.o('aus'); a.v = n.wert ?? 1; return null; },
    huellkurve: (n, k) => { const t = k.i('trig'), a = k.o('aus'), att = n.attack ?? .02, dec = n.decay ?? .4; let ziel = 0;
      return () => { const e = t(); if (e > ziel && e > a.v) ziel = e; if (ziel > 0) { a.v = att > 0 ? Math.min(ziel, a.v + ziel * dt / att) : ziel; if (a.v >= ziel) ziel = 0; } else { a.v *= Math.exp(-3 * dt / Math.max(.01, dec)); if (a.v < 1e-4) a.v = 0; } }; },
    glaetten: (n, k) => { const x = k.i('x'), a = k.o('aus'), z = n.zeit ?? .5; let da = false; return () => { const v = x(); if (!da) { a.v = v; da = true; } else a.v += (v - a.v) * (1 - Math.exp(-dt / Math.max(.001, z))); }; },
    bereich: (n, k) => { const x = k.i('x'), a = k.o('aus'), von = n.von ?? 0, bis = n.bis ?? 1; return () => { a.v = von + (bis - von) * klemm(x()); }; },
    kurve: (n, k) => { const x = k.i('x'), a = k.o('aus'), g = n.gamma ?? 2; return () => { a.v = Math.pow(klemm(x()), g); }; },
    verzoegern: (n, k) => { const x = k.i('x'), t = k.i('trig'), a = k.o('aus'), ta = k.o('trig'), d = n.schlaege ?? .5, N = 1024, zb = new Float64Array(N), zx = new Float64Array(N), zt = new Float64Array(N); let w = 0, r = 0;
      return () => { if (spring) { w = r = 0; } zb[w % N] = beat; zx[w % N] = x(); zt[w % N] = t(); w++; if (w - r > N) r = w - N; ta.v = 0; while (r < w && zb[r % N] <= beat - d + 1e-9) { a.v = zx[r % N]; ta.v = Math.max(ta.v, zt[r % N]); r++; } }; },
    teiler: (n, k) => { const t = k.i('trig'), a = k.o('trig'), nr = k.o('nr'), j = Math.max(1, n.n | 0 || 2), ab = n.versatz | 0; let z = 0; return () => { const e = t(); a.v = 0; if (e > 0) { if ((z - ab + j * 64) % j === 0) { a.v = e; nr.v++; } z++; } }; },
    tor: (n, k) => { const x = k.i('x'), t = k.i('trig'), auf = k.i('auf'), a = k.o('aus'), ta = k.o('trig'), s = n.schwelle ?? .5, um = n.invers ? 1 : 0; return () => { const o = (auf() > s ? 1 : 0) ^ um; a.v = o ? x() : 0; ta.v = o ? t() : 0; }; },
    zufall: (n, k) => { const t = k.i('trig'), a = k.o('aus'), saat = n.saat | 0; return () => { if (t() > 0) a.v = hash(Math.round((beat + lead) * 4), saat); }; },
    mischen: (n, k) => { const x = k.i('a'), y = k.i('b'), z = k.i('anteil'), a = k.o('aus'), m = n.modus || 'add';
      return m === 'max' ? () => { a.v = Math.max(x(), y()); } : m === 'mul' ? () => { a.v = x() * y(); } : m === 'mix' ? () => { a.v = x() + (y() - x()) * klemm(z()); } : m === 'sub' ? () => { a.v = klemm(x() - y()); } : () => { a.v = klemm(x() + y()); }; },
    halten: (n, k) => { const x = k.i('x'), t = k.i('trig'), a = k.o('aus'); return () => { if (t() > 0) a.v = x(); }; },
    begrenzen: (n, k) => { const x = k.i('x'), a = k.o('aus'), auf = n.auf ?? AUF, ab = n.ab ?? AB; return () => { const v = x(); a.v = v > a.v ? Math.min(v, a.v + auf * dt) : Math.max(v, a.v - ab * dt); }; },
    klaviatur: (n, k) => {                                            // one envelope per key: neighbouring notes of the scale light neighbouring places
      const t = k.i('trig'), ton = k.i('ton'), m = Math.max(1, n.n | 0 || 8), f = k.feld(m), ziel = new Float64Array(m), att = n.attack ?? .03, dec = n.decay ?? 1.2, STUFE = [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
      let alt, grund = 0;
      return () => { const e = t(), ta = window.STREAM.st?.kapitel?.tonart; if (ta !== alt) { alt = ta; grund = Math.max(0, midiVon((ta || 'c').split(' ')[0] + '0') - 12) % 12; }
        if (e > 0) { const x = Math.round(ton()) - grund, i = ((Math.floor(x / 12) * 7 + STUFE[(x % 12 + 12) % 12]) % m + m) % m; ziel[i] = e; }
        for (let i = 0; i < m; i++) { if (ziel[i] > 0) { f[i] = att > 0 ? Math.min(ziel[i], f[i] + ziel[i] * dt / att) : ziel[i]; if (f[i] >= ziel[i]) ziel[i] = 0; } else { f[i] *= Math.exp(-3 * dt / dec); if (f[i] < 1e-4) f[i] = 0; } } };
    },
    welle: (n, k) => {                                                // every trigger sends a soft wave from place 0 to the last one
      const t = k.i('trig'), m = Math.max(2, n.n | 0 || 8), f = k.feld(m), lauf = n.schlaege ?? 1.5, breit = n.breite ?? 1.3, W = 8, ab = new Float64Array(W).fill(-1e9), st = new Float64Array(W); let w = 0;
      return () => { const e = t(); if (spring) ab.fill(-1e9); if (e > 0) { ab[w] = beat; st[w] = e; w = (w + 1) % W; }
        for (let i = 0; i < m; i++) f[i] = 0;
        for (let j = 0; j < W; j++) { const u = (beat + lead - ab[j]) / lauf; if (u < 0 || u > 1.6) continue; const p = u * (m - 1); for (let i = 0; i < m; i++) { const d = (i - p) / breit; if (d > -2 && d < 2) { const v = st[j] * Math.exp(-d * d); if (v > f[i]) f[i] = v; } } } };
    },
    ziel: null };

  // ---- a graph: { knoten: [{id, art, …}], kanten: [{von: 'node.port', nach: 'node.port'}] }, compiled to a list of frame functions in the order of the wires
  const bauGraph = j => {
    const knoten = new Map(j.knoten.map(n => [n.id, n])), ein = new Map(), grad = new Map(j.knoten.map(n => [n.id, 0])), nach = new Map(), aus = new Map(), felder = new Map();
    for (const e of j.kanten || []) { const [a, p] = e.von.split('.'), [b, q] = e.nach.split('.'); if (!knoten.has(a) || !knoten.has(b)) throw new Error(`edge ${e.von} -> ${e.nach}: no such node`);
      (ein.get(b + '.' + q) || ein.set(b + '.' + q, []).get(b + '.' + q)).push(e.von); grad.set(b, grad.get(b) + 1); (nach.get(a) || nach.set(a, []).get(a)).push(b); }
    const reihe = j.knoten.filter(n => !grad.get(n.id)).map(n => n.id);
    for (let i = 0; i < reihe.length; i++) for (const b of nach.get(reihe[i]) || []) { grad.set(b, grad.get(b) - 1); if (!grad.get(b)) reihe.push(b); }
    if (reihe.length !== knoten.size) throw new Error('the wires form a circle');
    const lauf = [], senken = [];
    for (const id of reihe) {
      const n = knoten.get(id);
      const k = { o: p => { const s = { v: 0 }; aus.set(id + '.' + p, s); return s; }, feld: m => { const f = new Float64Array(m); felder.set(id + '.feld', f); return f; },
        i: p => { const l = (ein.get(id + '.' + p) || []).map(v => { const s = aus.get(v); if (!s) throw new Error('no output ' + v); return s; }), fest = +n[p] || 0;
          return l.length === 0 ? () => fest : l.length === 1 ? () => l[0].v : () => { let m = l[0].v; for (let i = 1; i < l.length; i++) if (l[i].v > m) m = l[i].v; return m; }; } };
      if (n.art === 'ziel') { const feld = (ein.get(id + '.feld') || []).map(v => felder.get(v))[0] || null, x = ein.has(id + '.x') ? k.i('x') : null; senken.push({ ziel: n.ziel, x, feld }); continue; }
      if (!KNOTEN[n.art]) throw new Error('unknown node kind ' + n.art);
      const f = KNOTEN[n.art](n, k); if (f) lauf.push(f);
    }
    return { j, lauf, senken, aus, felder, tot: false, w: 0 };
  };

  let neu = null, alt = null;
  G.lade = j => {
    if (!j) { if (neu) { alt = neu; neu = null; } return true; }
    try { const b = bauGraph(j); alt = neu; neu = b; spring = true; G.fehler = null; return true; } catch (e) { G.fehler = String(e.message); console.warn('graph', j.name, e.message); return false; }
  };
  Object.defineProperty(G, 'aktuell', { get: () => neu });

  const rechne = g => { if (!g || g.tot) return; try { for (let i = 0; i < g.lauf.length; i++) g.lauf[i](); } catch (e) { g.tot = true; G.fehler = String(e.message); console.error('graph', g.j.name, e); } };
  // the targets: rest value, the old graph and the new one laid over it with their weights, then the light limit
  let puffer = [new Float64Array(64), new Float64Array(64)];
  const anteil = (g, z, out) => {
    for (let i = 0; i < z.n; i++) out[i] = z.ruhe;
    if (!g || g.tot) return;
    for (let s = 0; s < g.senken.length; s++) { const q = g.senken[s]; if (q.ziel !== z.id) continue;
      for (let i = 0; i < z.n; i++) { const v = q.feld ? q.feld[Math.floor(i * q.feld.length / z.n)] : q.x ? q.x() : null; if (v !== null) out[i] = z.min + (z.max - z.min) * klemm(v); } }
  };
  const fuehre = z => {
    if (z.tot) return;
    if (z.n > puffer[0].length) puffer = [new Float64Array(z.n), new Float64Array(z.n)];
    const [a, b] = puffer, wa = alt ? alt.w : 0, wn = neu ? neu.w : 0, rest = Math.max(0, 1 - wa - wn), sum = rest + wa + wn;
    anteil(alt, z, a); anteil(neu, z, b);
    const hoch = Math.abs(z.max - z.min) * AUF * dt, runter = Math.abs(z.max - z.min) * AB * dt;
    for (let i = 0; i < z.n; i++) {
      let v = (z.ruhe * rest + a[i] * wa + b[i] * wn) / sum;
      if (z.art === 'licht') v = v > z.v[i] ? Math.min(v, z.v[i] + hoch) : Math.max(v, z.v[i] - runter);
      z.v[i] = v;
      try { z.setze(v, i); } catch (e) { z.tot = true; console.error('graph target', z.id, e); return; }
    }
  };

  const bild = (t, d) => {
    const S = window.STREAM, a = performance.now();
    dt = Math.min(.1, d || .016); const b = S.beat(); lead = Math.min(.05, dt) * S.bpm / 120;   // half a frame early: a note shows in the frame nearest to it
    spring = spring || Math.abs(b - beat) > 2;
    beat = b; if (spring) vorher = beat + lead;
    if (neu) { lesen(Math.floor(beat / 4)); neu.w = Math.min(1 - (alt ? alt.w : 0), neu.w + dt / FADE); }
    if (alt) { alt.w = Math.max(0, alt.w - dt / FADE); if (neu) neu.w = Math.min(neu.w, 1 - alt.w); if (alt.w === 0) alt = null; }
    rechne(alt); rechne(neu);
    for (const z of ZIELE.values()) fuehre(z);
    vorher = Math.max(vorher, beat + lead); spring = false;
    G.ms += (performance.now() - a - G.ms) * .02;
  };
  updaters.unshift(bild);                                            // before the parts, so they see this frame's values

  // ---- the file of the running set, asked again every 3 s
  let text = 'null', welt = '';
  const holen = async () => { try {
    const w = window.UMBAU?.jetzt || window.WELT; if (!w) return;
    const r = await fetch(`/graph?welt=${w}`); if (!r.ok) return; const t = await r.text(); if (t === text && w === welt) return;
    text = t; welt = w; G.lade(JSON.parse(t));
  } catch (e) { G.fehler = String(e.message); } };
  G.holen = holen;
  setInterval(holen, 3000);
}
