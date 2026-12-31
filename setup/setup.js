// The settings page of Cypher Vision: a short guided path on the first visit, the same content as sections afterwards.
// Every choice is saved at once through /api/setup (tools/setup_routes.py). Nothing is ever started without a click.
'use strict';
const TOKEN = document.querySelector('meta[name=setup-token]').content;
const $ = id => document.getElementById(id);
let captionsOpen = false, obsOpen = false, S, C, studio = null, status = null, record = null, obs = null, rightKey = '', wizard = false, here = 'music', meterStop = null, errors = {};

const STEPS = [['music', 'Music'], ['look', 'Look'], ['stream', 'Stream'], ['details', 'Stream details'], ['test', 'Test']];
const SECTIONS = [['music', 'Sound'], ['look', 'Stage'], ['stream', 'Stream'], ['obs', 'OBS'], ['recording', 'Recording'], ['status', 'Status'], ['advanced', 'Advanced']];
const WORLDS = { insel: 'Island', hoehle: 'Cave', unterwasser: 'Reef', visual: 'Screen', halle: 'Warehouse', dach: 'Rooftop' };
const EFFECTS = { calm: 'Calm', normal: 'Normal', off: 'Off' };
const CROWDS = { none: 'Nobody', few: 'A few', normal: 'Some', full: 'Full house' };
const PLATFORMS = { twitch: 'Twitch', youtube: 'YouTube', custom: 'My own server' };
const QUALITY = {
  light: ['Light', '720p, 30 frames. For a slow line: needs about 5 Mbit upload.', { width: 1280, height: 720, fps: 30, video_kbit: 3500 }],
  standard: ['Standard', '1080p, 30 frames. Needs about 9 Mbit upload.', { width: 1920, height: 1080, fps: 30, video_kbit: 6000 }],
  smooth: ['Smooth', '1080p, 60 frames. Needs about 9 Mbit upload and a strong graphics card.', { width: 1920, height: 1080, fps: 60, video_kbit: 6000 }] };

// ------------------------------------------------------------------ small helpers (text only, never HTML)
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
  return e;
}
const p = (text, cls = '') => h('p', { className: cls }, text);
function toast(text, bad) { const t = $('toast'); t.textContent = text; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(t.timer); t.timer = setTimeout(() => t.className = '', bad ? 6000 : 1800); }
async function api(path, body) {
  let r;
  try {
    r = await fetch('/api/setup/' + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Setup-Token': TOKEN }, body: JSON.stringify(body) });
  } catch (e) { throw new Error('The Cypher Vision server is not answering. Start it again with ./serve.py'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'That did not work. Reload the page.');
  return d;
}
const take = d => { S = d; C = d.config; };
// run a saving action; its error stands next to the thing that caused it
async function act(where, fn, done) {
  delete errors[where];
  try { await fn(); if (done) toast(done); } catch (e) { errors[where] = e.message; }
  render();
}
const save = (patch, where) => act(where, async () => take(await api('config', { patch })), 'Saved');
const errorAt = where => p(errors[where] || '', 'error');

function choices(name, legend, list, value, pick) {
  return h('fieldset', { className: 'choices' }, h('legend', { className: 'sr' }, legend), list.map(([v, title, text]) =>
    h('label', {}, h('input', { type: 'radio', name, id: name + '-' + v, checked: v === value, onchange: () => pick(v) }), h('b', {}, title), h('span', {}, text))));
}
function seg(name, legend, map, value, pick) {
  return h('fieldset', {}, h('legend', {}, legend), h('div', { className: 'seg' }, Object.entries(map).map(([v, title]) =>
    h('label', {}, h('input', { type: 'radio', name, id: name + '-' + v, checked: v === value, onchange: () => pick(v) }), h('span', {}, title)))));
}
const check = (id, title, value, pick, off) => h('label', { className: 'check' }, h('input', { type: 'checkbox', id, checked: value, disabled: !!off, onchange: e => pick(e.target.checked) }), title);
function field(section, key, title, { type = 'text', value, parse, placeholder = '' } = {}) {
  const id = section + '-' + key;
  return h('label', { className: 'field' }, h('span', {}, title),
    h('input', { type, id, placeholder, autocomplete: 'off', spellcheck: false, value: value ?? C[section][key], onchange: e => save({ [section]: { [key]: parse ? parse(e.target.value) : e.target.value.trim() } }, id) }), errorAt(id));
}
function secretField(name, title, hint) {
  const set = S.secrets[name], id = 'secret-' + name;
  const input = h('input', { type: 'password', id, autocomplete: 'new-password', placeholder: set ? 'Saved. Type to replace it.' : hint });
  const store = () => input.value && act(id, async () => take(await api('secret', { name, value: input.value })), 'Saved');
  input.addEventListener('keydown', e => e.key === 'Enter' && store());
  return h('div', { className: 'field' }, h('span', {}, h('label', { htmlFor: id }, title)), h('div', { className: 'row' }, input,
    h('button', { id: id + '-save', onclick: store }, set ? 'Replace' : 'Save'),
    set && h('button', { id: id + '-del', className: 'quiet', onclick: () => act(id, async () => take(await api('secret', { name, value: null })), 'Deleted') }, 'Delete')), errorAt(id));
}
function copyLine(text) {
  return h('div', { className: 'copy' }, h('code', {}, text), h('button', { id: 'copy', onclick: () => navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast('Select the text and press Ctrl+C', true)) }, 'Copy'));
}
const missingList = () => S.missing.length ? p('Still missing: ' + S.missing.join(', ') + '.', 'error') : null;
const trackName = () => C.sound.input.split('/').pop();
const hours = () => record ? (record.hours >= 10 ? Math.round(record.hours) : record.hours) : null;

// ------------------------------------------------------------------ the pages: each returns [left, rightKey, right()]
const VIEWS = {
  music() {
    const src = C.sound.source, found = studio?.found;
    const left = [h('h1', {}, 'Where does your music come from?'),
      choices('source', 'Music source', [
        ['studio', 'cypher-dj', !studio ? 'Looking for it …' : found ? `Found and running at ${Math.round(studio.bpm)} BPM.` : 'Not found on this computer. Start it, or pick another source.'],
        ['input', 'A sound input', 'A mixer, an interface or a microphone on this computer.'],
        ['file', 'A music file', 'One track from the tracks folder, in a loop.']], src,
        v => save({ sound: { source: v, ...(v === src ? {} : { input: '' }) } }, 'source')), errorAt('source')];
    if (src === 'studio') return [left, 'studio' + found + studio?.url + Math.round(studio?.bpm), () => [h('div', { className: 'card' },
      p(found ? 'cypher-dj is here' : 'cypher-dj is not answering', 'dim'), h('p', { className: 'huge' }, found ? Math.round(studio.bpm) + ' BPM' : '—'),
      p(found ? 'The stage follows its clock. Studio address: ' + studio.url : 'Start cypher-dj, then look again.'),
      h('div', { className: 'row' }, h('button', { id: 'look-again', onclick: findStudio }, 'Look again')),
      studio?.fixed ? p('The studio address was given when Cypher Vision was started (--studio).', 'dim small') : field('sound', 'studio_url', 'Studio address'))]];
    if (src === 'input') return [left, 'input' + C.sound.input, meterCard];
    return [left, 'file' + C.sound.input + S.tracks, () => [h('div', { className: 'card' },
      S.tracks.length ? h('label', { className: 'field' }, h('span', {}, 'Track'), h('select', { id: 'track', onchange: e => save({ sound: { input: e.target.value } }, 'track') },
        h('option', { value: '' }, 'Choose a track'), S.tracks.map(t => h('option', { value: S.tracks_dir + '/' + t, selected: t === trackName() }, t))), errorAt('track'))
        : p('No music files yet.', 'huge'),
      p('Put mp3, wav, flac, ogg or m4a files into this folder, then reload:', 'dim'), copyLine(S.tracks_dir))]];
  },

  look() {
    const st = C.stage, studioMusic = C.sound.source === 'studio';
    const left = [h('h1', {}, 'How should it look?'),
      seg('world', 'World', WORLDS, st.world, v => save({ stage: { world: v } }, 'look')),
      seg('effects', 'Light effects', EFFECTS, st.effects, v => save({ stage: { effects: v } }, 'look')),
      seg('crowd', 'Audience', CROWDS, st.crowd, v => save({ stage: { crowd: v } }, 'look')),
      check('show_code', 'Show the code that makes the music', st.show_code, v => save({ stage: { show_code: v } }, 'look'), !studioMusic),
      check('show_titles', 'Show titles', st.show_titles, v => save({ stage: { show_titles: v } }, 'look'), !studioMusic),
      !studioMusic && p('Code and titles come from cypher-dj.', 'dim small'), errorAt('look')];
    const q = new URLSearchParams({ preview: '1', welt: st.world, fx: st.effects, crowd: st.crowd, code: +st.show_code, titles: +st.show_titles, source: C.sound.source });
    return [left, 'look' + q, () => [preview('/stage?' + q),
      p(studioMusic ? 'Preview with a made-up song. It takes a few seconds to build.' : 'Preview with a demo pulse. It takes a few seconds to build.', 'dim small'),
      h('div', { className: 'row' }, h('a', { className: 'button', href: '/stage', target: '_blank', id: 'open-stage' }, 'Open the stage'))]];
  },

  stream() {
    const mode = C.output.mode;
    const left = [h('h1', {}, 'Do you want to stream?'),
      choices('mode', 'Streaming', [
        ['off', 'Not now', 'The stage runs on your screen. You can add streaming any time.'],
        ['obs', 'With OBS', 'OBS shows the stage and sends it. Best if you already use OBS.'],
        ['direct', 'Straight from this computer', 'No OBS needed. Cypher Vision sends by itself.']], mode,
        v => save({ output: { mode: v } }, 'mode')), errorAt('mode'),
      mode === 'direct' && !S.live_installed && p('The direct sender (the live folder) is not installed here yet.', 'error')];
    if (mode === 'off') left.push(captionFields());   // no details page follows, so they stand here, on the first visit too
    else if (!wizard) left.push(...streamFields());
    return [left, wizard ? '' : 'quality' + mode + C.output.width + C.output.fps, wizard ? null : qualityCard];
  },

  details() {
    const mode = C.output.mode;
    if (mode === 'off') return [[h('h1', {}, 'Nothing to fill in'), p('You chose not to stream. Press Continue.')], '', null];
    const left = [h('h1', {}, 'Where should the stream go?'), ...streamFields()];
    return [left, 'details' + mode + C.output.width + C.output.fps + obsKey(), () => mode === 'obs' ? [...obsCards()] : [qualityCard()].flat()];
  },

  obs() {
    const left = [h('h1', {}, 'OBS'), C.output.mode !== 'obs' && p('You have not chosen OBS for streaming. The stage works as a browser source all the same.', 'dim'),
      ...obsConnect()];
    return [left, 'obs' + C.output.width + C.output.height + C.output.fps + obsKey(), obsCards];
  },

  recording() {
    const r = C.record;
    const left = [h('h1', {}, 'Recording'),
      check('rec_on', 'Record the broadcast', r.enabled, v => save({ record: { enabled: v } }, 'rec')), errorAt('rec'),
      field('record', 'folder', 'Folder', { placeholder: record?.folder || '' }),
      field('record', 'segment_min', 'New file every … minutes', { parse: v => Number(v) }),
      p('This is for sending straight from this computer. OBS records with its own settings; you can start it under OBS.', 'dim small')];
    return [left, 'rec' + JSON.stringify(record), () => [h('div', { className: 'card' }, p('Room for', 'dim'),
      h('p', { className: 'huge' }, record ? hours() + ' hours' : '…'),
      record && p(`${Math.round(record.free_bytes / 1e9)} GB free for ${record.folder}${record.exists ? '' : ' (will be created)'}.`),
      p(`Counted with your stream quality, ${C.output.video_kbit} kbit/s video.`, 'dim small'))]];
  },

  status() {
    const s = status, mode = C.output.mode;
    const headline = !s ? 'Checking …' : s.live ? 'Live' : s.sending ? 'Sending, but not live' : mode === 'off' && !s.sending ? 'Not streaming' : s.sending === false ? 'Off air' : 'Can’t tell';
    const li = (v, title, yes, no, cls = '') => h('li', { className: (v === true ? 'yes ' : v === false ? 'no ' : 'unknown ') + cls }, h('b', {}, title),
      h('span', { className: 'dim' }, v === true ? yes : v === false ? no : 'Not checked.'));
    const left = [h('h1', { className: 'big ' + (s?.live ? 'live' : s?.sending ? 'wait' : '') }, headline),
      h('ol', { className: 'chain' },
        li(s?.sending, 'We send', 'The picture leaves this computer.', 'Nothing is being sent.'),
        li(s?.receiving, 'The platform receives', 'It arrives there.', 'It does not arrive. Check the stream key.'),
        li(s?.watchable, 'Viewers can watch', 'People can see you now.', 'Nobody can watch. Check the channel name.', 'viewers')),
      s?.note && p(s.note, 'error'), s && !s.installed && mode !== 'off' && p('Whether viewers can watch cannot be checked: the live tools are not installed.', 'dim')];
    return [left, 'status' + mode + obsKey() + S.missing + s?.sending, () => [h('div', { className: 'card' },
      mode === 'direct' ? [h('h2', {}, 'Send straight from this computer'), missingList(),
        h('div', { className: 'row' }, h('button', { id: 'go', className: 'go', disabled: !S.live_installed || !!S.missing.length, onclick: () => direct('start') }, 'Start streaming'),
          h('button', { id: 'halt', className: 'stop', disabled: !S.live_installed, onclick: () => direct('stop') }, 'Stop streaming')), errorAt('direct')]
      : mode === 'obs' ? [h('h2', {}, 'Streaming with OBS'), obs ? obsButtons() : [p('Connect to OBS to start and stop from here.', 'dim'), h('div', { className: 'row' }, h('button', { id: 'obs-test', onclick: testObs }, 'Connect to OBS'))], errorAt('obs')]
      : [h('h2', {}, 'Streaming is switched off'), p('The stage runs on your screen. Choose a way to stream when you want to.'),
        h('div', { className: 'row' }, h('a', { className: 'button', href: '/stage', target: '_blank' }, 'Open the stage'), h('button', { id: 'to-stream', onclick: () => go('stream') }, 'Set up streaming'))],
      h('div', { className: 'row' }, h('button', { id: 'recheck', className: 'quiet', onclick: refreshStatus }, 'Check again')))]];
  },

  test() {
    const src = C.sound.source, mode = C.output.mode;
    const row = (title, ok, text) => h('li', {}, h('b', {}, title), h('span', { className: ok ? 'ok' : 'todo' }, text));
    const music = src === 'studio' ? [studio?.found, studio?.found ? 'cypher-dj found' : 'cypher-dj is not running']
      : src === 'input' ? [!!C.sound.input, C.sound.input || 'No input chosen yet'] : [S.tracks.includes(trackName()), trackName() || 'No track chosen yet'];
    const stream = mode === 'off' ? [true, 'Not streaming'] : mode === 'obs' ? [!!obs, obs ? 'OBS connected' : 'Add the address to OBS']
      : [!S.missing.length && S.live_installed, !S.live_installed ? 'Direct sender not installed' : S.missing.length ? 'Missing: ' + S.missing.join(', ') : 'Ready'];
    const left = [h('h1', {}, 'Have a look, then you’re done'),
      h('ul', { className: 'checks' }, row('Music', ...music), row('Stage', true, `${WORLDS[C.stage.world]}, effects ${EFFECTS[C.stage.effects].toLowerCase()}`), row('Stream', ...stream),
        row('Recording', !record || record.hours >= 2, record ? `Room for ${hours()} hours` : '…')),
      p('Nothing is sent until you press Start yourself.', 'dim')];
    return [left, 'test' + C.stage.world + C.stage.effects, () => {
      const q = new URLSearchParams({ preview: '1', source: src });
      return [preview('/stage?' + q), h('div', { className: 'row' }, h('a', { className: 'button', href: '/stage', target: '_blank' }, 'Open the stage'))];
    }];
  },

  advanced() {
    const left = [h('h1', {}, 'Advanced'), p('Only needed for unusual setups. Empty means: use the normal place.', 'dim'),
      field('paths', 'data', 'Folder for your own files'), field('paths', 'media', 'Pictures and clips'), field('paths', 'world_media', 'Models and textures of the worlds'),
      field('paths', 'dj', 'cypher-dj folder'), field('paths', 'reference', 'Reference folder')];
    return [left, 'advanced', () => [h('div', { className: 'card' }, field('stage', 'port', 'Port of this page (after a restart)', { parse: v => Number(v) }),
      field('sound', 'ports', 'Sound ports the direct sender records'), field('live', 'display', 'Hidden screen of the direct sender'),
      field('live', 'browser', 'Browser of the direct sender'), field('probe', 'host', 'Computer for test pictures'))]];
  },
};

// ------------------------------------------------------------------ parts used by several pages
function streamFields() {
  const o = C.output, out = [
    seg('platform', 'Platform', PLATFORMS, o.platform, v => save({ output: { platform: v } }, 'platform')), errorAt('platform'),
    o.platform === 'custom' && field('output', 'server', 'Server address', { placeholder: 'rtmp://example.org/live' }),
    field('output', 'channel', 'Channel name', { placeholder: o.platform === 'youtube' ? '@yourname' : 'yourname' })];
  if (o.mode === 'direct') out.push(secretField('stream_key_' + o.platform, 'Stream key', o.platform === 'twitch' ? 'From your Twitch creator dashboard' : o.platform === 'youtube' ? 'From YouTube Studio, Go live' : 'From your server'), missingList());
  else out.push(p(`Your stream key stays in OBS: Settings, then Stream.`, 'dim'));
  out.push(captionFields());
  return out;
}
// the words on the picture (stage.captions): shown by the stage while it follows cypher-dj
function captionFields() {
  const c = C.stage.captions;
  const put = (key, value) => save({ stage: { captions: { ...c, [key]: value } } }, 'captions');
  const input = (key, title, placeholder) => h('label', { className: 'field' }, h('span', {}, title),
    h('input', { type: 'text', id: 'caption-' + key, maxLength: 80, placeholder, autocomplete: 'off', value: c[key], onchange: e => put(key, e.target.value.trim()) }));
  return h('details', { open: captionsOpen, ontoggle: e => captionsOpen = e.target.open }, h('summary', { id: 'captions-more' }, 'Texts on screen'),
    input('title', 'Title line, top right', 'Cypher Vision'), input('place', 'Place beside the clock', 'empty: only the time'),
    h('label', { className: 'field' }, h('span', {}, 'Explaining lines, shown now and then (up to four)'),
      h('textarea', { id: 'caption-lines', rows: 3, value: c.lines.join('\n'), onchange: e => put('lines', e.target.value.split('\n').map(x => x.trim()).filter(Boolean)) })),
    errorAt('captions'));
}
function qualityCard() {
  const o = C.output, now = Object.keys(QUALITY).find(k => Object.entries(QUALITY[k][2]).every(([f, v]) => o[f] === v));
  return h('div', { className: 'card' }, h('h2', {}, 'Quality'),
    choices('quality', 'Quality', Object.entries(QUALITY).map(([k, [title, text]]) => [k, title + (k === 'standard' ? ' (recommended)' : ''), text]), now, k => save({ output: QUALITY[k][2] }, 'quality')),
    !now && p(`Your own values: ${o.width}×${o.height}, ${o.fps} frames, ${o.video_kbit} kbit/s.`, 'dim'), errorAt('quality'));
}
const obsKey = () => JSON.stringify(obs) + errors.obs;
function obsConnect() {
  return [h('h2', {}, 'Control OBS from here (optional)'), p('In OBS: Tools, then WebSocket Server Settings, then tick “Enable WebSocket server”. “Show Connect Info” shows the password.', 'dim'),
    field('obs', 'host', 'Computer where OBS runs'), field('obs', 'port', 'Port', { parse: v => Number(v) }), secretField('obs_password', 'OBS password', 'Leave empty if OBS has none'),
    h('div', { className: 'row' }, h('button', { id: 'obs-test', className: 'go', onclick: testObs }, 'Test connection'))];
}
function obsCards() {
  const o = C.output, address = h('div', { className: 'card' }, h('h2', {}, 'Put the stage into OBS'),
    h('ol', { className: 'steps' }, h('li', {}, 'In OBS under Sources press +, then Browser.'), h('li', {}, 'Paste this address:')), copyLine(S.stage_url),
    p(`Width ${o.width}, height ${o.height}, frame rate ${o.fps}.`));
  const remote = h('div', { className: 'card' }, obs ? [h('h2', {}, 'OBS is connected'),
    h('label', { className: 'field' }, h('span', {}, 'Scene'), h('select', { id: 'scene' }, obs.scenes.map(s => h('option', { value: s, selected: s === (C.obs.scene || obs.current) }, s)))),
    h('div', { className: 'row' }, h('button', { id: 'obs-add', className: 'go', onclick: () => obsDo('add', { scene: $('scene').value }, 'Added to the scene') }, 'Add the stage to this scene')), obsButtons()]
    : wizard ? h('details', { open: obsOpen, ontoggle: e => obsOpen = e.target.open }, h('summary', { id: 'obs-more' }, 'Or let this page do it'), obsConnect())
    : p('Press “Test connection” and this page can add the stage for you.', 'dim'), errorAt('obs'));
  return [address, remote];
}
function obsButtons() {
  return h('div', { className: 'row' },
    h('button', { id: 'obs-stream', className: obs.streaming ? 'stop' : '', onclick: () => obsDo(obs.streaming ? 'stream_stop' : 'stream_start') }, obs.streaming ? 'Stop streaming' : 'Start streaming'),
    h('button', { id: 'obs-record', className: obs.recording ? 'stop' : '', onclick: () => obsDo(obs.recording ? 'record_stop' : 'record_start') }, obs.recording ? 'Stop recording' : 'Start recording'));
}
async function obsDo(action, more = {}, done) {
  delete errors.obs;
  try { obs = await api('obs', { action, ...more }); take(await api('state')); if (done) toast(done); }
  catch (e) { errors.obs = e.message; if (action === 'test') obs = null; }
  render();
  if (here === 'status') setTimeout(refreshStatus, 1000);
}
async function testObs() {
  const pw = $('secret-obs_password');
  if (pw?.value) await act(pw.id, async () => take(await api('secret', { name: 'obs_password', value: pw.value })));
  if (!C.obs.enabled) await save({ obs: { enabled: true } }, 'obs');
  await obsDo('test', {}, 'Connected to OBS');
}
function direct(action) { return act('direct', async () => { await api('direct', { action }); setTimeout(refreshStatus, 1500); }, action === 'start' ? 'Sender started' : 'Sender stopped'); }

function preview(url) {
  const frame = h('iframe', { src: url, title: 'Preview of the stage', tabIndex: -1 }), box = h('div', { className: 'screen' }, frame);
  new ResizeObserver(() => frame.style.transform = `scale(${box.clientWidth / 1280})`).observe(box);
  return box;
}

// the level meter listens only after a click and only shows: nothing is recorded or sent
function meterCard() {
  const bar = h('i'), word = h('p', { className: 'dim' }, 'Press Listen and play something.'), pick = h('select', { id: 'device', disabled: true }, h('option', {}, C.sound.input || 'Press Listen to see your inputs'));
  let ctx, stream, raf;
  const stop = () => { cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); ctx?.close(); ctx = stream = null; };
  async function listen(deviceId) {
    stop(); meterStop = stop;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(deviceId ? { deviceId: { exact: deviceId } } : {}) } });
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
      const saved = !deviceId && devs.find(d => d.label === C.sound.input);
      if (saved && saved.deviceId !== stream.getAudioTracks()[0].getSettings().deviceId) return listen(saved.deviceId);
      const label = stream.getAudioTracks()[0].label;
      pick.replaceChildren(...devs.map(d => h('option', { value: d.deviceId, selected: d.label === label }, d.label))); pick.disabled = false;
      if (label !== C.sound.input) { take(await api('config', { patch: { sound: { input: label } } })); rightKey = 'input' + C.sound.input; renderRail(); toast('Saved'); }
    } catch (e) { word.textContent = 'No sound input opened. Allow the microphone for this page in the browser, and check that the device is plugged in.'; word.className = 'error'; return; }
    ctx = new AudioContext(); const an = ctx.createAnalyser(), data = new Float32Array(2048); ctx.createMediaStreamSource(stream).connect(an);
    let loud = 0;
    (function draw() { an.getFloatTimeDomainData(data); const rms = Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length), v = Math.max(0, Math.min(1, 1 + 20 * Math.log10(rms + 1e-9) / 60));
      bar.style.transform = `scaleX(${v})`; if (v > .15) loud = performance.now(); word.textContent = performance.now() - loud < 1500 ? 'I hear it.' : 'Quiet. Play something, or pick another input.'; raf = requestAnimationFrame(draw); })();
  }
  pick.onchange = () => listen(pick.value);
  return [h('div', { className: 'card' }, h('label', { className: 'field' }, h('span', {}, 'Input'), pick), h('div', { className: 'meter' }, bar), word,
    h('div', { className: 'row' }, h('button', { id: 'listen', className: 'go', onclick: () => listen() }, 'Listen')))];
}

// ------------------------------------------------------------------ frame: rail, pages, foot
function railValue(id) {
  if (id === 'music') return { studio: 'cypher-dj', input: C.sound.input || 'Sound input', file: trackName() || 'Music file' }[C.sound.source];
  if (id === 'look') return `${WORLDS[C.stage.world] || C.stage.world}, ${EFFECTS[C.stage.effects].toLowerCase()}`;
  if (id === 'stream') return { off: 'Off', obs: 'With OBS', direct: 'From here' }[C.output.mode];
  if (id === 'details') return C.output.mode === 'off' ? 'Not needed' : C.output.channel || PLATFORMS[C.output.platform];
  if (id === 'obs') return obs ? 'Connected' : 'Not connected';
  if (id === 'recording') return C.record.enabled ? (record ? `${hours()} h free` : 'On') : 'Off';
  if (id === 'status') return status?.live ? 'Live' : status?.sending ? 'Sending' : C.output.mode === 'off' ? 'Not streaming' : status?.sending === false ? 'Off air' : 'Unknown';
  if (id === 'test') return 'Done in a moment';
  return 'Ports, folders';
}
function renderRail() {
  const list = wizard ? STEPS : SECTIONS, at = list.findIndex(x => x[0] === here);
  $('rail').replaceChildren(...list.map(([id, name], i) => h('button', { id: 'rail-' + id, className: wizard && i < at ? 'done' : '', onclick: () => go(id), ...(id === here ? { 'aria-current': 'page' } : {}) },
    h('span', { className: 'name' }, name), h('span', { className: 'value' + (id === 'status' && status?.live ? ' live' : '') }, railValue(id)))));
}
function render() {
  if (S.broken || S.newer) {
    $('rail').replaceChildren(); $('right').replaceChildren(); $('foot').replaceChildren();
    $('left').replaceChildren(h('h1', {}, S.broken ? 'Your settings file can’t be read' : 'Your settings are from a newer version'),
      p(S.broken ? 'Start over with fresh settings. The old file is kept next to it, and your saved keys stay.' : 'Update Cypher Vision. Nothing has been changed.'),
      S.broken ? h('div', { className: 'row' }, h('button', { id: 'reset', className: 'go', onclick: () => act('reset', async () => take(await api('reset', {}))) }, 'Start over')) : '', errorAt('reset'));
    return;
  }
  const focus = document.activeElement?.id, scroll = $('left').scrollTop;
  const [left, key, right] = VIEWS[here]();
  $('left').replaceChildren(...left.flat().filter(Boolean));
  $('left').scrollTop = scroll;
  if (key !== rightKey || !right) {   // the right side holds the preview and the meter: rebuild only when its content changes
    meterStop?.(); meterStop = null; rightKey = key;
    $('right').replaceChildren(...[right ? right() : []].flat(3).filter(Boolean));
  }
  renderRail();
  const at = STEPS.findIndex(x => x[0] === here), last = at === STEPS.length - 1;
  $('foot').replaceChildren(...(!wizard ? [] : [
    h('button', { id: 'leave', className: 'quiet', onclick: () => finish('music') }, 'Show all settings'), h('span', { className: 'gap' }),
    at > 0 && h('button', { id: 'back', onclick: () => step(at, -1) }, 'Back'),
    !last && h('button', { id: 'skip', className: 'quiet', onclick: () => step(at, 1) }, 'Skip'),
    h('button', { id: 'next', className: 'go', onclick: () => last ? finish('status') : step(at, 1) }, last ? 'Finish' : 'Continue')].filter(Boolean)));
  if (focus && $(focus) && document.activeElement?.id !== focus) $(focus).focus({ preventScroll: true });
}
function step(at, d) { let n = at + d; if (STEPS[n][0] === 'details' && C.output.mode === 'off') n += d; go(STEPS[n][0]); $('next')?.focus(); }
async function finish(to) { await save({ setup: { done: true } }, 'finish'); if (errors.finish) return toast(errors.finish, true); wizard = false; rightKey = ''; go(to); }
function go(id) {
  here = id; errors = {}; rightKey = '?'; location.hash = id; render(); $('left').scrollTop = 0;
  if (id === 'music' || id === 'test') findStudio();
  if (id === 'recording' || id === 'test') findRecord();
  if (id === 'status') refreshStatus();
}
async function findStudio() {
  try {
    studio = await api('studio');
    if (studio.found && !studio.fixed && C.sound.source === 'studio' && studio.url !== C.sound.studio_url) take(await api('config', { patch: { sound: { studio_url: studio.url } } }));
  } catch (e) { studio = { found: false }; }
  if (here === 'music' || here === 'test') render();
}
async function findRecord() { try { record = await api('record'); } catch (e) { toast(e.message, true); return; } if (S && !S.broken) render(); }
let checking = false;
async function refreshStatus() {
  if (checking) return; checking = true;
  try { status = await api('status'); if (status.obs) obs = status.obs; take(await api('state')); if (here === 'status') render(); else renderRail(); }
  catch (e) { toast(e.message, true); } finally { checking = false; }
}
setInterval(() => { if (S && here === 'status' && !document.hidden) refreshStatus(); }, 10000);
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id !== here && VIEWS[id]) go(id); });

(async () => {
  try { take(await api('state')); } catch (e) { $('left').replaceChildren(p(e.message, 'error')); return; }
  wizard = S.first_visit;
  const asked = location.hash.slice(1), list = wizard ? STEPS : SECTIONS;
  if (!S.broken && !S.newer) { go(list.some(x => x[0] === asked) ? asked : wizard ? 'music' : 'status'); findRecord(); } else render();
})();
