// Cypher Vision · 16f-umbau (classic script). The island is rebuilt during the day: every chapter names a set (STREAM.st.kapitel.welt = 'insel:<set>'),
// the set grows in over the 8 bars of the chapter change and the old one leaves in the same time. Sets register themselves:
//   UMBAU.reg('maschinen', { bau(group), update(t, dt, k, stufe), phrase?(bar), drop?(bar), ende?() })
// bau() runs once, when the set is needed for the first time (build in slices if it takes longer than about 30 ms: return a Promise). The group hangs on
// the island and is visible only while k > 0. k = 0..1 presence (rise from the ground, fly in, grow: never just fade). stufe = 1 from the start of the
// chapter, 2 after its first drop, 3 in its last third: each step adds something that was not there before.
// UMBAU.farben = { a, b, c } THREE.Color of the running chapter (main, second, accent), softly blended; use them for light and glow. ?umbau=<name> forces a set.
{
  const Q = new URLSearchParams(location.search), sets = {}; let cur = '', dropSeen = false;
  const PAL = [['#ffb347', '#2ec4b6', '#ff5d5d'], ['#7ad7f0', '#f6c453', '#ff7eb6'], ['#9be564', '#3d8bfd', '#ffd166'], ['#ff8c42', '#4f6df5', '#f4f1de'], ['#5eead4', '#f97316', '#fde047'], ['#f472b6', '#38bdf8', '#facc15'], ['#a3e635', '#fb7185', '#22d3ee'], ['#fbbf24', '#34d399', '#60a5fa']].map(p => p.map(c => new THREE.Color(c)));
  const U0 = window.UMBAU = { sets, stufe: 1, farben: { a: PAL[0][0].clone(), b: PAL[0][1].clone(), c: PAL[0][2].clone() }, get jetzt() { return cur; },
    reg(name, s) { s.k = 0; s.g = new THREE.Group(); s.g.name = 'set-' + name; s.g.visible = false; island.add(s.g); sets[name] = s; } };
  let pal = PAL[0];
  const need = async s => { if (s.fertig || s.laeuft) return; s.laeuft = true; try { await s.bau?.(s.g); s.fertig = true; } catch (e) { console.error('set', e); } s.laeuft = false; };
  STREAM.on('kapitel', st => { let h = 0; for (const c of st.kapitel.id) h = (h * 31 + c.charCodeAt(0)) % 997; pal = PAL[h % PAL.length]; dropSeen = false; U0.stufe = 1; });
  STREAM.on('drop', bar => { if (STREAM.st.kapitel_takt > 40) { dropSeen = true; } if (sets[cur]?.fertig) sets[cur].drop?.(bar); });
  STREAM.on('phrase', bar => { const s = STREAM.st; U0.stufe = s.kapitel_takt > s.kapitel.takte * .67 ? 3 : dropSeen ? 2 : 1; if (sets[cur]?.fertig) sets[cur].phrase?.(bar); });
  updaters.push((t, dt) => {
    const st = STREAM.st; if (!st?.kapitel) return;
    cur = Q.get('umbau') || String(st.kapitel.welt || '').split(':')[1] || '';
    const F = U0.farben, kf = 1 - Math.exp(-dt * .5); F.a.lerp(pal[0], kf); F.b.lerp(pal[1], kf); F.c.lerp(pal[2], kf);
    const v = dt / (8 * 240 / STREAM.bpm);
    for (const n in sets) { const s = sets[n], want = n === cur ? 1 : 0; if (want && !s.fertig) { need(s); continue; }
      const old = s.k; s.k = Math.min(1, Math.max(0, s.k + (want ? v : -v))); s.g.visible = s.k > 0; if (s.k > 0 && s.fertig) s.update?.(t, dt, s.k * s.k * (3 - 2 * s.k), U0.stufe); else if (old > 0) s.ende?.(); }
  });
}
