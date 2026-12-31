// Drives one recording: starts its own Chrome (GPU, own profile, debugging port), opens the page in ?rec mode
// and reports the page title (src/rec.js writes its progress there) until the film is written.
// node tools/rec.mjs "from=17&to=30&fps=60&w=1920&h=1080"      ·  extra JS to watch: REC_WATCH="expr"
// env: REC_HEADLESS=1 records without a window on the screen (own headless Chrome with the GPU, as cv_stills.mjs); REC_PORT (Chrome's debugging
//      port, default 9333), REC_SERVER (the page's port, default 8737): another recording or another checkout can run beside this one
import { spawn } from 'node:child_process';
const params = process.argv[2] || 'from=16&to=18&fps=30&w=1280&h=720&out=probe';
const PORT = +(process.env.REC_PORT || 9333), url = `http://localhost:${process.env.REC_SERVER || 8737}/?rec&${params}`, HEADLESS = !!process.env.REC_HEADLESS;
const chrome = spawn('google-chrome', [...(HEADLESS ? ['--headless=new', '--password-store=basic', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-gpu'] : []), `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/cypher-rec-chrome-${PORT}`, '--no-first-run',
  '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--window-position=40,40', '--window-size=1340,820', '--new-window', 'about:blank'],
  { stdio: 'ignore', detached: false });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(300); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const wait = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type !== 'log') console.log('console.' + m.params.type, m.params.args.map(a => a.value ?? a.description).join(' '));
  if (m.method === 'Runtime.exceptionThrown') console.log('EXC', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const cdp = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
await cdp('Runtime.enable');
await cdp('Page.navigate', { url });
let last = '';
for (;;) {
  await sleep(2000);
  const t = await ev('document.title + (window.REC_WATCH_EXPR ? "" : "")');
  const w = process.env.REC_WATCH ? ' | ' + JSON.stringify(await ev(process.env.REC_WATCH)) : '';
  if (t + w !== last) { console.log(new Date().toTimeString().slice(0, 8), t + w); last = t + w; }
  if (/^REC (done|server refused|frame refused)/.test(t)) break;
}
chrome.kill(); process.exit(0);
