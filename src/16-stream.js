// Cypher Vision · 16-stream (classic script, loaded with ?stream=1 after the world). The stage of a broadcast: it follows the studio's
// clock (/takt) and the day's programme (/stand) instead of guessing tempo and sections from the audio. The FFT in A stays live.
//   STREAM.beat()  continuous beat count of the studio      STREAM.bar()  bar number, fractional (1-based)
//   STREAM.st      { kapitel:{id,name,stil,tonart,bpm,welt,start,takte}, kapitel_takt, art:'lauf'|'break'|'aufbau', kick, an:[streams], label, drop, break, danach }
//   STREAM.toDrop()/toBreak()  bars until the next drop / break, Infinity when none is known (about 40 bars are known ahead)
//   STREAM.energie 0..1 smoothed: low in the break, rising in the build, 1 on the drop, about .75 while the groove runs
//   STREAM.on(name, fn)  'takt' (bar) · 'phrase' (bar, every 8) · 'break' · 'aufbau' · 'drop' · 'kapitel' (st) · 'label' (text)
//   STREAM.puls    1 on the pulse, falling; the pulse is the beat below 150 BPM and every second beat above, so nothing driven by it flashes faster than 3 Hz
// ?sim=1 fakes a programme without the studio: 8 bars groove, 4 break, 4 build, drop, at 140 BPM; ?sim=<bpm> sets the tempo.
{
  const Q = new URLSearchParams(location.search), SIM = Q.has('sim') ? (+Q.get('sim') > 1 ? +Q.get('sim') : 140) : 0;
  const H = {}; let b0 = 0, t0 = performance.now(), bpm = SIM || 140, have = !!SIM, lastBar = 0, lastArt = '', lastKap = '', lastLabel = '', lastKick = true;
  const S = window.STREAM = { sim: !!SIM, st: null, energie: .5, puls: 0, get bpm() { return bpm; },
    beat: () => b0 + (performance.now() - t0) * bpm / 60000, bar: () => S.beat() / 4 + 1,
    toDrop: () => S.st?.drop ? S.st.drop - S.bar() : Infinity, toBreak: () => S.st?.break ? S.st.break - S.bar() : Infinity,
    setze: bar => { if (SIM) { b0 = (bar - 1) * 4; t0 = performance.now(); } },   // test runs: jump to a bar
    on: (n, f) => { (H[n] = H[n] || []).push(f); } };
  const fire = (n, x) => { for (const f of H[n] || []) try { f(x); } catch (e) { console.error('stream', n, e); } };
  const clockIn = async () => { try { const a = performance.now(), u = await (await fetch('/takt')).json(), m = (a + performance.now()) / 2;
      const is = have ? S.beat() + (m - performance.now()) * bpm / 60000 : u.beat, err = u.beat - is;
      bpm = u.bpm; b0 = Math.abs(err) > .25 ? u.beat : is + err * .3; t0 = m; have = true; } catch (e) {} };
  const standIn = async () => { try { S.st = await (await fetch('/stand')).json(); } catch (e) {} };
  const simStand = () => { const b = S.bar(), c = (b - 1) % 16, s = b - c, art = c < 8 ? 'lauf' : c < 12 ? 'break' : 'aufbau', n = Math.floor((b - 1) / 64);
    S.st = { kapitel: { id: 'sim' + n % 3, name: ['Drum Circle', 'Engine Room', 'The Way Home'][n % 3], stil: ['Tribal Tech House', 'Hard Techno', 'Drum & Bass'][n % 3], tonart: 'E phrygian', bpm, welt: WELT, start: n * 64 + 1, takte: 64 },
      kapitel_takt: b - n * 64 - 1, art, kick: art === 'lauf', an: art === 'lauf' ? [1, 2, 3, 5, 6] : [5, 9], label: ['Log drum answers', 'Second break', 'Sub bass'][Math.floor(b / 8) % 3], drop: s + 16, break: c < 8 ? s + 8 : s + 24, danach: { name: 'Two Circles', stil: 'Tribal Tech House', bpm: 140 } }; };
  if (SIM) { simStand(); setInterval(simStand, 200); } else { clockIn(); standIn(); setInterval(clockIn, 1000); setInterval(standIn, 1000); }
  // the stage's own clock follows the pulse; its tempo guess is switched off
  tempoEstimate = () => {}; updateSection = () => {}; modeLock = false; mediaAuto = false;
  updaters.push((t, dt) => {
    if (!have) return;
    const beat = S.beat(), half = bpm >= 150 ? 2 : 1, per = half * 60 / bpm, ph = beat / half % 1;
    A.bpm = bpm / half; TEMPO.period = per; const n = t + (1 - ph) * per; if (!TEMPO.next || Math.abs(((n - TEMPO.next + per / 2) % per + per) % per - per / 2) > .03) TEMPO.next = n;
    S.puls = Math.pow(1 - ph, 3);
    const st = S.st; if (!st?.kapitel) return;
    const d = S.toDrop(), art = !st.kick ? (d <= 8 ? 'aufbau' : 'break') : 'lauf', want = art === 'break' ? .15 : art === 'aufbau' ? .25 + .6 * (1 - Math.max(0, d) / 8) : .75;
    S.energie += (want - S.energie) * (1 - Math.exp(-dt * .8)); S.art = art;
    setSection(art === 'break' ? 'break' : art === 'aufbau' ? 'build' : beat < (S._dropBeat ?? -99) + 32 ? 'drop' : 'normal', t);
    A.intensity = art === 'aufbau' ? 1 - Math.max(0, d) / 8 : art === 'break' ? 0 : A.section === 'drop' ? 1 : .5;
    const bar = Math.floor(beat / 4) + 1;
    if (bar !== lastBar) { lastBar = bar; fire('takt', bar); if (bar % 8 === 1) fire('phrase', bar); }
    if (art !== lastArt) { if (lastArt && art !== 'lauf') fire(art); lastArt = art; }
    if (st.kick !== lastKick) { if (st.kick) { S._dropBeat = beat; S.energie = 1; fire('drop', bar); } lastKick = st.kick; }
    if (st.kapitel.id !== lastKap) { lastKap = st.kapitel.id; fire('kapitel', st); }
    if (st.label !== lastLabel) { lastLabel = st.label; if (st.label) fire('label', st.label); }
  });
  document.getElementById('panel').style.display = 'none';
}
