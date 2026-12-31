// kamera_pruef.js: the director in time lapse, without rendering. Run it through the probe:
//   SLOT="2 3" tools/probe.sh "welt=insel&umbau=<set>&stream=1&sim=1" <dir> "9" tools/kamera_pruef.js   (result in <dir>/bericht.json, field js)
// With &welten=a,b,c in the query (and no &umbau=) one run checks several sets; js is then { <set>: result }.
// It drives the clock itself (128 bars: 24 groove, 4 break, 4 build, drop), lets a whale and a dragon fly by and reports for the camera:
// smallest depth into a hull (1 = at the clearance), top speed and turn, jerks, share of frames with booth or wall in the picture, the pictures shown.
(async () => {
  const warte = ms => new Promise(r => setTimeout(r, ms));
  const pruefe = async () => {
  const R = window.REGIE_PRUEF, S = window.STREAM, bpm = 140, sekTakt = 240 / bpm, FPS = 20, TAKTE = 128;
  const T0 = performance.now(), cam = camera.clone(), look = new THREE.Vector3(), goal = new THREE.Vector3(), lookGoal = new THREE.Vector3(), q = new THREE.Vector3();
  const kap = { id: 'pruef', name: 'Pruefung', stil: 'Tech House', welt: 'insel:' + window.UMBAU?.jetzt, start: 1, takte: TAKTE };
  const whale = window.HIMMEL.whale, w0 = { on: whale.on, in: whale.in }, a0 = window.WESEN?.auftritt;
  const tier = { name: 'drache', pos: new THREE.Vector3(), head: new THREE.Vector3(), dir: new THREE.Vector3(1, 0, 0), age: 0, dur: 44, id: 9999 };
  const BOOTH = new THREE.Vector3(0, 4.6, 1), WALL = [[0, 37], [-30, 30], [30, 30], [0, 55]].map(([x, y]) => new THREE.Vector3(x, y, -125));
  const sieht = p => { q.copy(p).project(cam); return q.z < 1 && Math.abs(q.x) < .95 && Math.abs(q.y) < .95; };
  const d0 = new THREE.Vector3(), d1 = new THREE.Vector3(), v = new THREE.Vector3(), vAlt = new THREE.Vector3(), pAlt = new THREE.Vector3();
  const out = { bilder: [], schnitte: 0, doppelt: 0, tief_min: 99, tief_wer: '', tief_anteil: 0, y_min: 999, z_min: 999, v_max: 0, dreh_max_grad: 0, ruck_max: 0, rucke: 0, pult_oder_wand: 0, pult: 0, ms_je_bild: 0 };
  const NAHBILD = new Set(['nadel', 'mischer', 'pads', 'pult', 'platte', 'blume', 'halm', 'boxen', 'stueck', 'tor', 'gate', 'gruppe']), vw = {};
  const gAlt = new THREE.Vector3(); out.verdeckt_max = 0; let vn = 0, vz = 0; const held = { n: 0, hoehe: 0, mit_gast: 0 };
  let n = 0, tief = 0, sicht = 0, pult = 0, ms = 0, bar = 0, frisch = 2, name = '';
  const t0 = window.__pruefT = Math.max(performance.now() / 1000, (window.__pruefT || 0) + TAKTE * sekTakt + 1), len = window.REGIE_LOG.length;
  for (let i = 0; i < TAKTE * sekTakt * FPS; i++) {
    const t = i / FPS, b = 1 + t / sekTakt, c = (b - 1) % 32, s = b - c, dt = 1 / FPS;
    S.setze(b);
    const art = c < 24 ? 'lauf' : c < 28 ? 'break' : 'aufbau';
    mine = { kapitel: kap, kapitel_takt: b - 1, art, kick: art === 'lauf', drop: s + 32, break: c < 24 ? s + 24 : s + 56 }; S.art = art;
    // a whale from bar 40, a dragon from bar 84
    const wt = (b - 40) * sekTakt / 80; whale.on = wt >= 0 && wt < 1; whale.in = whale.on ? 0 : wt < 0 ? -wt * 80 : 999; if (whale.on) { whale.pos.set(-150 + 300 * wt, 17, -30); whale.pass = 99; }
    const age = (b - 84) * sekTakt; if (age >= 0 && age < tier.dur) { tier.age = age; const a = age / tier.dur * 4; tier.pos.set(Math.sin(a) * 60, 28, -Math.cos(a) * 45 - 10); tier.head.copy(tier.pos); window.WESEN.auftritt = tier; } else if (window.WESEN) window.WESEN.auftritt = null;
    const a = performance.now();
    R.tick(t0 + t);
    if (Math.floor(b) !== bar) { const neu = Math.floor(b); if (bar && c < 1 && neu > 8) R.drop(); bar = neu; R.takt(bar); }
    goal.set(0, 0, 0); REGIE.camFn(goal, lookGoal); ms += performance.now() - a;
    const schnitt = REGIE.camCut; REGIE.camCut = false;
    const jetzt = window.REGIE_LOG.at(-1);
    if (jetzt !== name) { if (name) out.bilder.push(jetzt + '@' + bar + (schnitt ? '!' : '')); name = jetzt; } else if (schnitt && n) out.doppelt++;
    if (schnitt || !i) { cam.position.copy(goal); look.copy(lookGoal); if (n) out.schnitte++; frisch = 2; }
    else { cam.position.lerp(goal, 1 - Math.exp(-dt * 6)); look.lerp(lookGoal, 1 - Math.exp(-dt * 6)); }
    cam.lookAt(look); cam.updateMatrixWorld(); cam.getWorldDirection(d1);
    const h = window.WEG.tiefe(cam.position, window.WEG.NAH[name]); if (h.s < out.tief_min) { out.tief_min = h.s; out.tief_wer = h.who + ' ' + name + '@' + bar; } if (h.s < .85) tief++;
    out.y_min = Math.min(out.y_min, cam.position.y); out.z_min = Math.min(out.z_min, cam.position.z);
    if (!frisch) {
      v.subVectors(cam.position, pAlt).multiplyScalar(FPS);
      const sp = v.length(); if (sp > out.v_max) { out.v_max = sp; out.v_wo = name + '@' + bar; }
      const dreh = d0.angleTo(d1) * 57.3 * FPS; if (dreh > out.dreh_max_grad) { out.dreh_max_grad = dreh; out.dreh_wo = name + '@' + bar; }
      const ruck = vAlt.sub(v).length() * FPS; if (ruck > out.ruck_max) { out.ruck_max = ruck; out.ruck_wo = name + '@' + bar; } if (ruck > 30) { out.rucke++; (out.ruck_orte ||= []).length < 8 && out.ruck_orte.push(name + '@' + b.toFixed(1) + ' ' + Math.round(ruck) + ' goal ' + goal.toArray().map(Math.round) + ' d ' + goal.distanceTo(gAlt).toFixed(2)); }
      vAlt.copy(v);
    } else { frisch--; vAlt.set(0, 0, 0); }
    pAlt.copy(cam.position); d0.copy(d1); gAlt.copy(goal);
    if (i % 4 === 0) { const c = window.WEG.verdeckt(cam.position, look); vn++; if (!NAHBILD.has(name)) { if (c > .12) { vz++; vw[name] = (vw[name] || 0) + 1; } if (c > out.verdeckt_max) { out.verdeckt_max = c; out.verdeckt_wo = name + '@' + bar; } } }
    if (name.startsWith('held') && window.REGIE_PRUEF.helden().length) { const h = window.REGIE_PRUEF.helden()[0], f = h.mesh.getWorldPosition(new THREE.Vector3()), H = 1.85 * 2.2;
      const u0 = q.copy(f).project(cam).y, u1 = q.copy(f).setY(f.y + H).project(cam).y, mitte = f.clone().setY(f.y + H * .45);
      held.n++; held.hoehe += (u1 - u0) / 2; if ([.15, .45, .75].some(y => window.REGIE_PRUEF.gaeste(cam.position, mitte.setY(f.y + H * y)))) held.mit_gast++; }
    const p = sieht(BOOTH); if (p) pult++; if (p || WALL.some(sieht)) sicht++;
    n++;
  }
  Object.assign(whale, w0); if (window.WESEN) window.WESEN.auftritt = a0;
  out.verdeckt_anteil = +(vz / Math.max(1, vn)).toFixed(3); out.verdeckt_bilder = vw; out.verdeckt_max = +out.verdeckt_max.toFixed(3);
  // the club's open flight case beside the bar (seen in a probe of the coordinator): how much the bar ride's way covers, before and after the way round
  if (window.UMBAU?.jetzt === 'club') { const a = new THREE.Vector3(), l = new THREE.Vector3(); out.theke = [0, .25, .5, .75, 1].map(u => { a.set(17.6 + .8 * u, 5.6 - .6 * u, 9.5 - 5.5 * u); l.set(22, 3.2, -6 - 2 * u); return +window.WEG.verdeckt(a, l).toFixed(2); }); }
  out.held = { anteil: +(held.n / n).toFixed(3), hoehe_im_bild: +(held.hoehe / Math.max(1, held.n)).toFixed(2), bilder_mit_gast: +(held.mit_gast / Math.max(1, held.n)).toFixed(3) };
  out.tief_anteil = tief / n; out.pult_oder_wand = sicht / n; out.pult = pult / n; out.ms_je_bild = ms / n; out.dauer_s = (performance.now() - T0) / 1000; out.welt = window.UMBAU?.jetzt;
  const z = {}; for (const b of out.bilder) { const k = b.split('@')[0]; z[k] = (z[k] || 0) + 1; } out.verteilung = z; out.verschiedene = Object.keys(z).length;
  for (const k of ['tief_min', 'tief_anteil', 'y_min', 'z_min', 'v_max', 'dreh_max_grad', 'ruck_max', 'pult_oder_wand', 'pult', 'ms_je_bild', 'dauer_s']) out[k] = +out[k].toFixed(3);
  return out;
  };
  const S0 = window.STREAM, welten = (new URLSearchParams(location.search).get('welten') || '').split(',').filter(Boolean);
  let mine = S0.st; Object.defineProperty(S0, 'st', { configurable: true, get: () => mine, set: () => {} });   // the programme is ours while this runs
  // &bilder=name[:event[:u]],... : after the check one still per ride into a sheet (out.blatt, a data url)
  const bilder = (new URLSearchParams(location.search).get('bilder') || '').split(',').filter(Boolean);
  const blatt = async () => {
    const R = window.REGIE_PRUEF, W = 480, H = 270, sheet = document.createElement('canvas'), g2 = sheet.getContext('2d'), alt = REGIE.camFn, gezeigt = [];
    sheet.width = W * 3; sheet.height = H * Math.ceil(bilder.length / 3); g2.fillStyle = '#000'; g2.fillRect(0, 0, sheet.width, sheet.height);
    const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }), cv = document.createElement('canvas'), img = new ImageData(W, H), px = new Uint8Array(W * H * 4); rt.texture.colorSpace = THREE.SRGBColorSpace; cv.width = W; cv.height = H;
    let i = 0;
    for (const eintrag of bilder) {
      const [name, event, u] = eintrag.split(':');
      mine = { ...mine, art: 'lauf', kick: true, drop: STREAM.bar() + 30, break: STREAM.bar() + 20 }; STREAM.art = 'lauf';
      REGIE.camFn = alt;
      if (!R.stell(name, u ? +u : .5, event || '')) { gezeigt.push(eintrag + ' -'); continue; }
      const p = new THREE.Vector3(), l = new THREE.Vector3(); REGIE.camCut = true; alt(p, l); REGIE.camCut = false;
      REGIE.camFn = (a, b) => { a.copy(p); b.copy(l); }; REGIE.camCut = true;
      await warte(1500);
      const cam = camera.clone(); cam.position.copy(p); cam.lookAt(l); cam.updateMatrixWorld();
      const t = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); renderer.setRenderTarget(t);
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      for (let k = 3; k < img.data.length; k += 4) img.data[k] = 255;
      cv.getContext('2d').putImageData(img, 0, 0); const x = (i % 3) * W, y = Math.floor(i / 3) * H; g2.drawImage(cv, x, y);
      g2.fillStyle = '#fff'; g2.font = '16px sans-serif'; g2.fillText(name + (event ? ' ' + event : ''), x + 8, y + 20); i++; gezeigt.push(eintrag);
    }
    REGIE.camFn = alt; rt.dispose();
    return { gezeigt, blatt: sheet.toDataURL('image/jpeg', .82) };
  };
  if (!welten.length) { await warte(6000); const r = await pruefe(); if (bilder.length) Object.assign(r, await blatt()); return r; }
  const alle = {};
  for (const w of welten) {
    mine = { ...mine, kapitel: { ...mine.kapitel, id: 'pruef-' + w, welt: 'insel:' + w } };
    for (let i = 0; i < 60 && !(window.UMBAU.jetzt === w && window.UMBAU.sets[w]?.fertig); i++) await warte(200);
    for (const n in window.UMBAU.sets) window.UMBAU.sets[n].k = n === w ? 1 : 0;           // grown at once: the test window draws too slowly to wait
    await warte(1000);
    for (let i = 0; i < 40 && window.HELDEN?.stufen.some(q => q.set === w && !q.helden.length); i++) await warte(200);
    alle[w] = await pruefe();
  }
  if (bilder.length) Object.assign(alle, await blatt());   // stills from the last world
  return alle;
})()
