// Cypher Vision · 16b-ereignis (classic script, after 16b-regie): what happens where in the world, for the director.
//   EREIGNIS.melden({ name, ort: Vector3 | v => v, radius, beginn, ende, wichtigkeit })  times in bars of STREAM.bar(); the same name replaces
//   EREIGNIS.liste(ahead = 32)  what runs or begins within `ahead` bars, sorted by beginn, `ort` resolved (world)  ·  EREIGNIS.weg(name)
// The list reads the states of the other parts when it is asked; it changes nothing there.
if (WELT === 'insel') {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), map = new Map(), eigene = new Set();
  const local = v => typeof island !== 'undefined' && island ? island.localToWorld(v) : v;
  const sek = s => s * STREAM.bpm / 240;                                     // seconds to bars
  const melden = e => { const alt = map.get(e.name); map.set(e.name, Object.assign(alt || { radius: 8, wichtigkeit: 5 }, e)); };
  const weg = name => map.delete(name);
  // an event read from a state: it is in the list while the state says so
  const lese = e => { eigene.add(e.name); melden(e); };
  const seit = (name, bar) => map.get(name)?.beginn ?? bar;                  // the bar a state was first seen
  let stufe = null;
  STREAM.on('kapitel', () => { const b = STREAM.bar(); melden({ name: 'umbau', ort: local(V(0, 6, 0)), radius: 40, beginn: b, ende: b + 8, wichtigkeit: 8 }); });
  STREAM.on('drop', () => { const b = STREAM.bar(); melden({ name: 'drop-da', ort: local(V(0, 8, 0)), radius: 24, beginn: b, ende: b + 16, wichtigkeit: 10 }); });

  // where the dancers' places are, by form (the islands they stand on are known once they are drawn)
  const FORM = { ring: [8, 0, 45, 7], riese: [28, -80, 90, 8], wand: [37, -125, 45, 6], crew: [7, -10, 20, 6], holo: [4, 5, 18, 5] };
  const taenzerOrt = f => v => { const I = window.TAENZER?.inseln?.filter(q => q.sv > .05);
    if (I?.length && f !== 'wand') { v.set(0, 0, 0); for (const q of I) { v.x += q.x / I.length; v.y += (q.y + q.h / 2) / I.length; v.z += q.z / I.length; } }
    else v.set(0, FORM[f][0], FORM[f][1]);
    return local(v); };
  const mitte = leute => v => { v.set(0, 0, 0); for (const q of leute) { v.x += q.x / leute.length; v.y += (q.y || 0) / leute.length; v.z += q.z / leute.length; } return local(v); };
  const breite = leute => { let r = 2; const c = leute.reduce((a, q) => [a[0] + q.x / leute.length, a[1] + q.z / leute.length], [0, 0]);
    for (const q of leute) r = Math.max(r, Math.hypot(q.x - c[0], q.z - c[1]) + 1); return r; };
  const sichtbar = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

  function lesen() {
    const bar = STREAM.bar(), st = STREAM.st, da = new Set(eigene); eigene.clear();
    const buehne = () => local(V(0, 9, 0));
    if (st?.drop > bar) lese({ name: 'drop', ort: buehne(), radius: 24, beginn: st.drop, ende: st.drop + 16, wichtigkeit: 10 });
    if (st?.break > bar) lese({ name: 'break', ort: buehne(), radius: 24, beginn: st.break, ende: st.break + 8, wichtigkeit: 6 });
    if (STREAM.art === 'aufbau') lese({ name: 'aufbau', ort: buehne(), radius: 24, beginn: seit('aufbau', bar), ende: st?.drop > bar ? st.drop : bar + 4, wichtigkeit: 6 });

    const a = window.WESEN?.auftritt;
    if (a) lese({ name: a.name, ort: v => v.copy(a.pos), radius: a.name === 'drache' ? 17 : 16, beginn: bar - sek(a.age), ende: bar + sek(a.dur - a.age), wichtigkeit: 9 });
    const w = window.HIMMEL?.whale;                                          // a pass takes 80 s
    if (w?.on) lese({ name: 'wal', ort: v => v.copy(w.pos), radius: 19, beginn: seit('wal', bar), ende: Math.max(seit('wal', bar) + sek(80), bar + 4), wichtigkeit: 8 });
    else if (w?.in < 120 && window.UMBAU?.jetzt !== 'club') lese({ name: 'wal', ort: V(0, 17, -25), radius: 19, beginn: bar + sek(w.in), ende: bar + sek(w.in + 80), wichtigkeit: 8 });

    const f = window.TAENZER?.form;
    if (f && FORM[f]) { const n = 'taenzer:' + f; lese({ name: n, ort: taenzerOrt(f), radius: FORM[f][2], beginn: seit(n, bar), ende: Math.max(seit(n, bar) + 16, bar + 4), wichtigkeit: FORM[f][3] }); }
    const film = window.ZWISCHEN?.jetzt;
    if (film) lese({ name: 'zwischenspiel', ort: V(0, 37, -125), radius: 45, beginn: seit('zwischenspiel', bar), ende: Math.max(seit('zwischenspiel', bar) + 16, bar + 4), wichtigkeit: 4 });

    for (const [art, P] of [['publikum', window.PUBLIKUM], ['oktopus', window.OKTOPUSSE]]) {
      for (const g of P?.liste() || []) {
        if (!g.aktion) continue;
        const n = art + ':' + g.gruppe, leute = art === 'oktopus' ? P.figs.filter(q => q.g === g.gruppe) : P.gruppe(g.gruppe)?.leute;
        if (leute?.length) lese({ name: n, ort: mitte(leute), radius: breite(leute), beginn: seit(n, bar), ende: Math.max(seit(n, bar) + 8, bar + 1), wichtigkeit: art === 'oktopus' ? 6 : 5 });
      }
    }

    const u = window.UMBAU?.jetzt;
    // the heroes of this set (17f), while they dance: in the break they stand and breathe
    if (STREAM.art !== 'break') for (const q of window.HELDEN?.stufen || []) if (q.set === u && sichtbar(q.group)) for (const h of q.helden) { const n = 'held:' + h.name; lese({ name: n, ort: v => h.mesh.getWorldPosition(v), radius: 3, beginn: seit(n, bar), ende: bar + 8, wichtigkeit: 6 }); }
    if (u) {
      const s = window.UMBAU.stufe;
      if (stufe !== null && s > stufe) melden({ name: 'stufe', ort: buehne(), radius: 40, beginn: bar, ende: bar + 8, wichtigkeit: 7 });
      stufe = s;
    }
    const D = window.DACH;                                                   // dachgarten: cable car (one crossing in 8 bars) and gardener
    if (D?.bahn && sichtbar(D.bahn.parent)) lese({ name: 'seilbahn', ort: v => D.bahn.getWorldPosition(v), radius: 4, beginn: Math.floor((bar - 1) / 8) * 8 + 1, ende: Math.floor((bar - 1) / 8) * 8 + 9, wichtigkeit: 3 });
    if (D?.roboter && sichtbar(D.roboter)) lese({ name: 'roboter', ort: v => { D.roboter.getWorldPosition(v); v.y += 14; return v; }, radius: 16, beginn: seit('roboter', bar), ende: bar + 16, wichtigkeit: 5 });
    if (u === 'flut' && window.FLUT) { const q = V(); lese({ name: 'manta', ort: v => (window.FLUT.manta(v, q), v), radius: 9, beginn: seit('manta', bar), ende: bar + 32, wichtigkeit: 4 }); }

    for (const n of da) if (!eigene.has(n)) map.delete(n);
  }
  function liste(vorlauf = 32) {
    lesen();
    const bar = STREAM.bar(), out = [];
    for (const [name, e] of map) {
      if (e.ende <= bar) { map.delete(name); continue; }
      if (e.beginn > bar + vorlauf) continue;
      const ort = typeof e.ort === 'function' ? e.ort(V()) : V().copy(e.ort);
      out.push({ ...e, ort });
    }
    return out.sort((a, b) => a.beginn - b.beginn);
  }
  window.EREIGNIS = { melden, weg, liste };
}
