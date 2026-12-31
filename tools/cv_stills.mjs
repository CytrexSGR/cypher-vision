// Stills of a Cypher visual cut without a window on screen: its own headless Chrome (GPU), its own port and profile, so several
// can run beside the show window and beside each other. Plays the track muted, jumps to each bar (plus a beat fraction), waits
// for the motor to settle and writes <dir>/<bar>.jpg, then a contact sheet <dir>/bogen.jpg (ffmpeg tile).
// node tools/cv_stills.mjs "<Track>" <dir> 1 9 17.5 33 …     env: PORT (default 9400), W/H (960×540), WAIT ms (1500)
import { spawn, execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
const [track, dir, ...bars] = process.argv.slice(2);
const PORT = +(process.env.PORT || 9400), W = +(process.env.W || 960), H = +(process.env.H || 540), WAIT = +(process.env.WAIT || 1500);
mkdirSync(dir, { recursive: true });
const prof = `/tmp/cypher-stills-${PORT}`; rmSync(prof, { recursive: true, force: true });
const chrome = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--password-store=basic',
  '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan',
  '--enable-features=Vulkan', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let target;
for (let i = 0; i < 60 && !target; i++) { await sleep(300); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const wait = new Map(); const errs = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type)) errs.push(m.params.type + ' ' + m.params.args.map(a => a.value ?? a.description).join(' ')); };
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
await cdp('Runtime.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: `http://localhost:8737/?welt=${process.env.WELT || 'visual'}${process.env.EXTRA || ''}&track=${encodeURIComponent(track)}&regie=1` });
for (let i = 0; i < 120; i++) { await sleep(500); if (await ev(`typeof A !== 'undefined' && !!A.el && A.name === REGIE.track && A.el.readyState >= 2 && !A.el.paused`)) break; }
const bpm = await ev('REGIE.bpm'), t0 = await ev(`window.CV_TRACKS[REGIE.track].t0`);
console.log('track', track, 'bpm', bpm, 't0', t0);
const files = [];
for (const b of bars) {
  const at = t0 + (+b - 1) * 240 / bpm;
  await ev(`(A.el.currentTime = ${at - .8}, A.el.play(), 1)`);       // a little before, so the eases have run in
  await sleep(WAIT);
  const img = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  const f = `${dir}/${String(b).replace('.', '_').padStart(5, '0')}.jpg`; writeFileSync(f, Buffer.from(img.result.data, 'base64')); files.push(f);
  console.log('bar', b, f, await ev(`'mode ' + screenUniforms.uMode.value + ' t ' + A.el.currentTime.toFixed(2)`));
}
if (errs.length) console.log('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n'));
if (files.length > 1) {
  const cols = Math.min(4, files.length);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex',
    files.map((_, i) => `[${i}]scale=480:270,drawtext=text='${bars[i]}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`).join(';') + ';' +
    files.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${files.length}:layout=` + files.map((_, i) => `${(i % cols) * 480}_${Math.floor(i / cols) * 270}`).join('|') + ':fill=black',
    `${dir}/bogen.jpg`]);
  console.log('Bogen', `${dir}/bogen.jpg`);
}
ws.close(); chrome.kill(); process.exit(0);
