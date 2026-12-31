// How far the signal graph's kick is from the kick in the pattern code, in milliseconds, over 14 s. Needs running streams.
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rises = []; let last = 0;
  GRAPH.ziel('probe.kick', { setze: v => { if (v - last > .25) rises.push(STREAM.beat()); last = v; } });
  GRAPH.lade({ name: 'probe', knoten: [{ id: 'k', art: 'stimme', stimme: 'kick' }, { id: 'h', art: 'huellkurve', attack: .01, decay: .15 }, { id: 'z', art: 'ziel', ziel: 'probe.kick' }], kanten: [{ von: 'k.trig', nach: 'h.trig' }, { von: 'h.aus', nach: 'z.x' }] });
  await sleep(4000); rises.length = 0; const a = STREAM.beat(); await sleep(14000); const b = STREAM.beat();
  const notes = [];
  for (let c = Math.floor(a / 4); c <= Math.floor(b / 4); c++)
    for (const n of GRAPH.noten(LIVECODE.muster.filter(m => STREAM.st.an.includes(m.strom)), c).kick || []) { const x = c * 4 + n.beat; if (x > a + .2 && x < b - .2) notes.push(x); }
  if (!notes.length || !rises.length) return { notes: notes.length, rises: rises.length, error: 'no kick to compare: are streams with pattern code playing?' };
  const ms = notes.map(n => rises.reduce((best, r) => Math.abs(r - n) < Math.abs(best) ? r - n : best, 1e9) * 60000 / STREAM.bpm);
  const abs = ms.map(Math.abs).sort((x, y) => x - y);
  return { notes: notes.length, rises: rises.length, median_ms: abs[abs.length >> 1], p95_ms: abs[Math.floor(abs.length * .95)], mean_signed_ms: ms.reduce((x, y) => x + y, 0) / ms.length, graph_ms_per_frame: GRAPH.ms, errors: GRAPH.fehler };
})()
