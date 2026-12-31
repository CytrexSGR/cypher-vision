// Cypher Vision · 18-settings (classic script, last): what the setup page chose. /stage puts it into the address (tools/setup_routes.py).
// fx=calm|normal|off · code=0 · titles=0 · ui=0 (no panel) · input=<name of a sound input> · track=<file in tracks/>
{
  const Q = new URLSearchParams(location.search), fx = Q.get('fx'), css = document.createElement('style');
  css.textContent = [Q.get('ui') === '0' && '#panel', Q.get('titles') === '0' && '#ansage > :not(canvas)', Q.get('code') === '0' && '#ansage > canvas']
    .filter(Boolean).map(sel => sel + ' { display: none !important; }').join('\n');
  document.head.appendChild(css);
  // calm: the broadcast island calms itself (16r, window.RUHE); everything else is calmed here. off: no glow, no flashes, nothing on the beat
  if (fx === 'normal' && window.RUHE) RUHE.k = 1;
  if (fx !== 'normal' && !window.STREAM && WELT === 'insel') {   // the plain stage (no cypher-dj) has the loud show: borrow the broadcast's calming
    window.STREAM = { bar: () => 0, puls: 0 };                     // 16r asks it only for effects let back in, which nothing does here
    const s = document.createElement('script'); s.src = 'src/16r-ruhe.js'; document.body.appendChild(s);
  }
  if (fx === 'off' || (fx === 'calm' && !window.RUHE && WELT !== 'insel')) {
    const off = fx === 'off';
    startShow = () => {}; onSection = () => {}; if (show.on) endShow();
    updaters.unshift(() => { A.beat *= off ? 0 : .3; });
    updaters.push(() => { bloom.strength = off ? 0 : Math.min(bloom.strength, .32);
      if (off && typeof pulseA !== 'undefined') pulseA.intensity = pulseB.intensity = 0; });
    if (off && window.STREAM) Object.defineProperty(STREAM, 'puls', { get: () => 0, set() {} });
  }
  const input = Q.get('input'), track = Q.get('track');
  if (input) navigator.mediaDevices?.getUserMedia({ audio: true }).then(async s => { s.getTracks().forEach(t => t.stop());   // names only show after the permission
    const d = (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind === 'audioinput' && d.label === input);
    if (d) capture(d.deviceId); }).catch(() => {});
  if (track) playUrl('tracks/' + encodeURIComponent(track), track);
}
