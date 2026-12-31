// node tools/vergleich_maschinen.mjs : read only. For the bar that sounds now: what the studio says boxes 1 and 8 play (running pattern
// from maschine/stand, faders from lage, the written notes from proj/aktuell) against the rows and onsets of the note score, built by
// tools/maschinen.py and src/16v-noten.js of this checkout. LIFE, conditions and probability change written notes: they show as differences.
import fs from 'node:fs'; import vm from 'node:vm'; import { execFileSync } from 'node:child_process';
const hol = async p => (await fetch('http://127.0.0.1:47300/' + p, { signal: AbortSignal.timeout(5000) })).json();
const tools = new URL('.', import.meta.url).pathname;
const antwort = JSON.parse(execFileSync('python3', ['-B', '-c', `import sys,os,json,urllib.request; sys.path.insert(0,sys.argv[1]); import maschinen as M
lies=lambda p:json.loads(urllib.request.urlopen('http://127.0.0.1:47300/'+p,timeout=5).read())
print(json.dumps(M.Quelle(lies,os.path.expanduser('~/.cache/cypherdj/arr')).antwort()))`, tools]));
const stand = await hol('maschine/stand'), lage = await hol('lage'), proj = (await hol('proj/aktuell')).projekt;
const beat = lage.uhr.beat, bar = Math.floor(beat / 4) * 4, rund = x => +x.toFixed(2);

// the score, as the stage builds it
const src = fs.readFileSync(tools + '../src/16v-noten.js', 'utf8'), NAMEN = { bd: 'kick', sd: 'snare', hh: 'hat', oh: 'open hat', rd: 'ride', sh: 'shaker', cp: 'clap', rim: 'rim', cr: 'crash', lt: 'low tom', mt: 'mid tom', ht: 'high tom', cb: 'cowbell' };
const ctx = vm.createContext({ console, URLSearchParams, location: { search: '' }, updaters: [], setInterval: () => 0, fetch: async () => ({ ok: true, json: async () => antwort }),
  THREE: { Color: class { offsetHSL() { return this; } getHexString() { return 'ffffff'; } } } });
ctx.window = ctx; ctx.STREAM = { st: { an: [] }, beat: () => beat };
ctx.LIVECODE = { muster: [], stimmen: () => [], farbe: {}, name: n => NAMEN[n] || n, klang: () => 'synth', aktiv: () => [] };
vm.runInContext(src.slice(0, src.indexOf('// ================================================================ tools for the visuals')) + '}', ctx);
await ctx.NOTEN.holen(); ctx.NOTEN.tick();
const sc = ctx.NOTEN.score, stimme = l => l.replace(/ \d+$/, '').replace(/^(open hat|hats)$/, 'hat');
const punkte = [];
for (let i = 0; i < sc.n; i++) if (sc.on[i] >= bar - 1e-6 && sc.on[i] < bar + 4 - 1e-6) punkte.push(stimme(sc.rows[sc.row[i]].label) + ' @' + rund(sc.on[i] - bar));

// what the studio reports
const LANE = n => ({ 'closed hat': 'hat', 'pedal hat': 'hat', 'open hat': 'hat', 'boom kick': 'kick', cymbal: 'crash', 'ride bell': 'ride' })[n.toLowerCase()] || n.toLowerCase();
const soll = [], still = [];
for (const platz of ['1', '8']) {
  const box = stand[platz]; if (!box) { console.log(`box ${platz}: no groove box on this place`); continue; }
  if (box.life) console.log(`box ${platz}: LIFE ${JSON.stringify(box.life)} swing ${box.swing}`);
  const zu = k => k && (k.mute || k.fader_db <= -60), streifen = (lage.regler || {})[(platz === '1' ? 'deck/1' : 'place/8') + '/fader'];
  if (!box.spuren.some(s => s.lauf?.muster != null)) console.log(`box ${platz}: nothing running`);
  box.spuren.forEach((s, i) => {
    const l = s.lauf || {}, wer = `box ${platz} track ${i + 1} (${s.label})`;
    if (l.muster == null) return;
    if (zu(box.kanal[i + 1]) || zu(box.kanal.master) || streifen <= -50) return still.push(wer);
    const z = proj.spuren.find(x => x.id === s.spur_id)?.mzellen?.[l.muster - 1]; if (!z) return console.log(wer, 'runs pattern', l.muster, 'but the project has no such cell');
    const L = z.laenge_beats, lanes = s.face?.kind === 'drum' ? new Map(s.face.lanes.map(x => [x.ton, x.name])) : null, da = [];
    for (let n = Math.floor((bar - l.ab_beat) / L); l.ab_beat + n * L < bar + 4; n++) for (const x of z.noten || []) { const t = l.ab_beat + n * L + x.beat; if (n >= 0 && x.beat < L && t >= bar - 1e-6 && t < bar + 4 - 1e-6) da.push((lanes ? LANE(lanes.get(x.ton) || 'perc') : s.label) + ' @' + rund(t - bar)); }
    console.log(`${wer}: pattern ${l.muster} since beat ${l.ab_beat}, ${da.length} written onsets in this bar${l.wartend ? ', change pending at ' + l.wartend.ab_beat : ''}`);
    soll.push(...da);
  });
}
// boxes outside 1 and 8 are not part of the comparison: their rows are named apart
const andere = antwort.filter(m => m.platz !== 1 && m.platz !== 8);
if (andere.length) console.log('other boxes in the score:', andere.map(m => `place ${m.platz} ${m.rolle}`).join(', '));
// the playback moves some notes by a few hundredths of a beat (swing, loose timing): same voice within .06 is the same onset
const teile = k => [k.split(' @')[0], +k.split(' @')[1]], nah = (a, b) => teile(a)[0] === teile(b)[0] && Math.abs(teile(a)[1] - teile(b)[1]) <= .06;
const S = [...new Set(soll)], I = [...new Set(punkte)], nur = S.filter(k => !I.some(x => nah(k, x))), zuviel = I.filter(k => !S.some(x => nah(k, x)));
console.log(`beat ${rund(beat)}, bar from ${bar}, muted or closed: ${still.join(', ') || 'none'}`);
console.log('rows of the score:', Array.from(sc.rows, r => r.label).join(', ') || 'none');
console.log('voices the studio plays:', [...new Set(soll.map(x => x.split(' @')[0]))].join(', ') || 'none');
console.log(`onsets: studio ${S.length}, score ${I.length}, in both ${S.length - nur.length}; kick and bass differences: ${[...nur, ...zuviel].filter(k => /^(kick|bass) /.test(k)).length}`);
console.log('only in the studio:', nur.join('; ') || 'none');
console.log('only in the score:', zuviel.join('; ') || 'none');
