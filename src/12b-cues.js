// Cypher Vision · 12b-cues (classic script, loaded after 12-regie and before a world file)
// Plays the markers set in marken.html (docs/marken/<track>.json) on the stage: a marker with a cue fires that cue
// the moment the track passes its time. A world names what it can do with CUE.def(name, label, fn); the list goes to
// the server, so marken.html can offer exactly these cues for this track. Seeking back re-arms the markers behind.
const CUE = { defs: {}, marks: [], name: null, last: 0 };
CUE.def = (name, label, fn) => { CUE.defs[name] = { label, fn }; CUE.announce(); };
CUE.fire = (name, mark) => {
  const d = CUE.defs[name];
  if (!d) { console.warn('cue unknown here:', name); return; }
  try { d.fn(mark || {}); } catch (e) { console.warn('cue failed:', name, e); }
};
// a marker's cue field: "druckwelle" or "druckwelle, schwarm" or an array
CUE.of = m => (Array.isArray(m.cue) ? m.cue : String(m.cue || '').split(',')).map(s => s.trim()).filter(Boolean);
CUE.load = async name => {
  CUE.name = name; CUE.marks = []; CUE.last = 0;
  try {
    const d = await (await fetch('marken.json?track=' + encodeURIComponent(name))).json();
    if (CUE.name === name && d) CUE.marks = (d.marks || []).filter(m => CUE.of(m).length).sort((a, b) => a.t - b.t);
  } catch {}
  CUE.announce();
};
let cueAnnounceT = null;
CUE.announce = () => {   // tell the server which cues this world offers for the playing track (debounced: worlds define many)
  clearTimeout(cueAnnounceT);
  cueAnnounceT = setTimeout(() => {
    const track = CUE.name || (typeof REGIE !== 'undefined' && REGIE.track);
    if (!track || !Object.keys(CUE.defs).length) return;
    fetch('/api/setup/token').then(r => r.ok ? r.json() : null).then(t => t && fetch('marken/cues', { method: 'POST', headers: { 'X-Setup-Token': t.token },   // only serve.py takes them
      body: JSON.stringify({ track, welt: WELT, cues: Object.entries(CUE.defs).map(([name, d]) => ({ name, label: d.label })) }) })).catch(() => {});
  }, 400);
};
updaters.push(() => {
  if (!A.el || A.mode !== 'file') return;
  if (A.name !== CUE.name) { CUE.load(A.name); return; }
  const t = A.el.currentTime;
  if (t < CUE.last - .25) CUE.last = t;                 // jumped back (seek or loop): the markers behind fire again
  if (t - CUE.last > 2) CUE.last = t;                   // jumped forward: skip what lies between instead of firing it all at once
  for (const m of CUE.marks) if (m.t > CUE.last && m.t <= t) for (const c of CUE.of(m)) CUE.fire(c, m);
  CUE.last = t;
});
window.CUE = CUE;
