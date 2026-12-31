// Cypher Vision · 16q-pult-front (classic script, island broadcast, after 16q-pult-modern). The front of the DJ booth is a screen set into
// the case: on top one line of the real Strudel code that types itself in whenever a pattern changes, below every voice of this bar as sixteen
// steps with the playhead (window.LIVECODE, 16u). The music is written here, not mixed. The frame follows the world: walnut, LED panel, stone and
// brass, brass porthole instrument. One canvas, drawn at most 20 times a second and only while somebody can see it. Units: booth-local, 1 ≈ 31 cm.
// window.PULT.schirm = { tex, sicht(object3D) }: the same picture for the screens on the desk.
{
  const V3 = THREE.Vector3, PI = Math.PI, W = 1024, H = 320, PW = 6.0, PH = PW * H / W, MONO = '"JetBrains Mono","DejaVu Sans Mono",ui-monospace,monospace';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;

  // ---------------------------------------------------------------- the panel, set into the leaning front
  const group = new THREE.Group(); group.name = 'set-pult-front';
  const SLANT = Math.atan2(.5, 3.2), Y = 1.93;
  group.position.set(0, Y, 1.08 + (Y - 1.65) * .15625 + .03); group.rotation.x = SLANT; booth.add(group);   // just in front of the slatted face
  const face = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: tex })); face.position.z = .012; group.add(face);
  const rund = (p, w, h, r) => { p.moveTo(-w / 2 + r, -h / 2); p.lineTo(w / 2 - r, -h / 2); p.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); p.lineTo(w / 2, h / 2 - r); p.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    p.lineTo(-w / 2 + r, h / 2); p.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); p.lineTo(-w / 2, -h / 2 + r); p.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return p; };
  const rahmen = (rand, tief, r) => { const s = rund(new THREE.Shape(), PW + rand * 2, PH + rand * 2, r + rand); s.holes.push(rund(new THREE.Path(), PW - .02, PH - .02, r));
    const geo = new THREE.ExtrudeGeometry(s, { depth: tief, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 2, curveSegments: 8 }); geo.translate(0, 0, -.02); return geo; };
  const std = o => new THREE.MeshStandardMaterial({ envMap: scene.environment, envMapIntensity: .8, ...o });
  const M = { holz: std({ color: 0x6a4428, roughness: .42 }), led: std({ color: 0x141519, roughness: .45, metalness: .7 }), stein: std({ color: 0x8d8278, roughness: .92 }), messing: std({ color: 0xc89a50, metalness: .9, roughness: .34 }) };
  window.STOFF?.auf(M.holz, 'nussbaum', { meter: 2, farbe: .4, staerke: .8, normal: .6 });
  window.STOFF?.auf(M.stein, 'fels', { meter: 3, farbe: .4, staerke: .85, normal: 1.2 });
  const GEO = { holz: rahmen(.17, .08, .05), led: rahmen(.09, .06, .03), stein: rahmen(.22, .1, .1), messing: rahmen(.17, .09, .42) };
  const frame = new THREE.Mesh(GEO.holz, M.holz); group.add(frame);
  // brass inner lip (stone circle, sea) and the thin lit edge of the LED panel
  const lip = new THREE.Mesh(rahmen(.035, .09, .05), M.messing); group.add(lip);
  const lipRund = rahmen(.035, .11, .42), lipEckig = lip.geometry;
  const lit = new THREE.MeshBasicMaterial({ color: 0x223344 }), edge = new THREE.Mesh(new THREE.BoxGeometry(PW + .1, .022, .02), lit); edge.position.set(0, -PH / 2 - .12, .07); group.add(edge);
  const nagel = new THREE.InstancedMesh(new THREE.SphereGeometry(.042, 8, 6), M.messing, 22), m4 = new THREE.Matrix4();
  { let n = 0; const x = PW / 2 + .085, y = PH / 2 + .085; for (let i = 0; i < 8; i++) for (const s of [-1, 1]) nagel.setMatrixAt(n++, m4.makeTranslation((i / 7 - .5) * (PW - .6), s * y, .09));
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) nagel.setMatrixAt(n++, m4.makeTranslation(s * x, i * .5, .09)); }
  group.add(nagel);
  let stil = '';
  const kleid = set => { const k = set === 'club' || set === 'maschinen' ? 'led' : set === 'trommeln' ? 'stein' : set === 'flut' ? 'messing' : 'holz'; if (k === stil) return; stil = k;
    frame.geometry = GEO[k]; frame.material = M[k]; lip.visible = k === 'stein' || k === 'messing'; lip.geometry = k === 'messing' ? lipRund : lipEckig;
    edge.visible = k === 'led'; nagel.visible = k === 'messing'; face.scale.set(1, 1, 1); };

  // ---------------------------------------------------------------- what is on it
  const L = () => window.LIVECODE;
  let alt = new Map(), zeile = null, seit = -99, warte = [], liste = null, reihen = [], reihenC = -1, blatt = [], glut = new Map(), cw = 0;
  const T = () => performance.now() / 1000;
  const an = n => { const a = STREAM.st?.an; return !a || a.includes(n); };
  // the line of a pattern that changed, with the window that shows the change
  const waehle = (m, vorher) => { const z = L().zeilen(m.text); let d = 0; if (vorher) while (d < m.text.length && m.text[d] === vorher[d]) d++;
    const treffer = z.find(x => d < x.e) || z[0]; return { strom: m.strom, text: m.text, x: vorher && d > treffer.x + 26 ? d - 14 : treffer.x, e: treffer.e, c: -1 }; };
  function neues() {
    const l = L().muster; if (l === liste) return; liste = l;
    for (const m of l) { const v = alt.get(m.strom); if (v !== undefined && v !== m.text && an(m.strom)) { warte = warte.filter(w => w.m.strom !== m.strom); warte.push({ m, v }); } alt.set(m.strom, m.text); }
    // tuned parts first: a changed line tells more than a hat
    warte.sort((a, b) => (a.m.strom === 1) - (b.m.strom === 1)); warte.length = Math.min(warte.length, 3);
    if (!zeile) { const m = [3, 5, 1].map(n => l.find(x => x.strom === n && an(n))).find(Boolean) || l[0]; if (m) { zeile = waehle(m); seit = T(); } }
  }
  const auswahl = v => { if (v.length <= 7) return v; const d = v.filter(x => x.strom === 1), t = v.filter(x => x.strom !== 1); return t.slice(0, Math.max(4, 7 - d.length)).concat(d).slice(0, 7); };
  function mal() {
    const beat = STREAM.beat(), cyc = Math.floor(beat / 4), im = beat / 4 - cyc, now = T();
    neues();
    if (warte.length && now - seit > 4) { const w = warte.shift(); zeile = waehle(w.m, w.v); seit = now; glut.clear(); }
    if (cyc !== reihenC) { reihenC = cyc; reihen = auswahl(L().stimmen(cyc)); }
    g.fillStyle = '#07070d'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.textAlign = 'left';
    if (zeile) {
      const F = L().farbe[zeile.strom] || '#fff'; g.font = `700 40px ${MONO}`; cw ||= g.measureText('0').width;
      g.fillStyle = F; g.fillRect(18, 24, 8, 48);
      if (zeile.c !== cyc) { zeile.c = cyc; blatt = L().aktiv(zeile.text, cyc); }
      const platz = Math.floor((W - 72) / cw), voll = zeile.text.slice(zeile.x, Math.min(zeile.e, zeile.x + platz)), n = Math.min(voll.length, Math.floor((now - seit) * 34)), X = 44;
      for (const b of blatt) if (im >= b.von && im < b.bis) glut.set(b.a, [now, b.b]);
      for (const [a, [wann, e]] of glut) if (a >= zeile.x && a < zeile.x + n) { const k = Math.exp(-(now - wann) * 4); if (k > .04) { g.globalAlpha = k * .6; g.fillStyle = F; g.fillRect(X + (a - zeile.x) * cw - 3, 24, (e - a) * cw + 6, 48); g.globalAlpha = 1; } }
      for (const m of voll.slice(0, n).matchAll(/[a-z]+(?=\()|~(@\d+)?|[a-z]+[#b]?-?\d?(:\d+)?|[\d.]+|\s+|./gi)) { if (/^\s/.test(m[0])) continue;
        g.fillStyle = voll[m.index + m[0].length] === '(' ? '#fffaf2' : /^[a-z\d]/i.test(m[0]) ? F : '#8b8894'; g.fillText(m[0], X + m.index * cw, 49); }
      g.fillStyle = F; g.fillRect(X + n * cw + 3, 28, 14, 40);
    }
    g.fillStyle = '#23222e'; g.fillRect(18, 90, W - 36, 2);
    const y0 = 102, hr = Math.min(54, (H - y0 - 8) / Math.max(1, reihen.length)), x0 = 212, bw = (W - 18 - x0) / 16, s = im * 16;
    g.font = `700 ${Math.min(28, Math.round(hr * .86))}px Ansage, "DejaVu Sans", sans-serif`;
    reihen.forEach((v, r) => { const y = y0 + r * hr, c = L().farbe[v.strom] || '#fff'; g.fillStyle = c; g.fillText(L().name(v.name).slice(0, 13), 18, y + hr / 2);
      for (let i = 0; i < 16; i++) { const on = v.raster[i] === 'x', d = s - i, k = on && d >= 0 ? Math.exp(-d * .8) : 0;
        g.globalAlpha = on ? .55 + .45 * k : 1; g.fillStyle = on ? c : i % 4 ? '#16151f' : '#222130'; g.fillRect(x0 + i * bw + 3, y + 3, bw - 6, hr - 6);
        if (k > .05) { g.globalAlpha = k * .5; g.fillStyle = '#fff'; g.fillRect(x0 + i * bw + 3, y + 3, bw - 6, hr - 6); } g.globalAlpha = 1; } });
    g.fillStyle = 'rgba(255,250,242,.75)'; g.fillRect(x0 + im * (W - 18 - x0) - 1, y0 - 4, 3, reihen.length * hr + 6);
    tex.needsUpdate = true;
  }

  // ---------------------------------------------------------------- drawn only while somebody can see it
  const p = new V3(), n = new V3(), zu = new V3(), andere = [];
  const gesehen = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; o.getWorldPosition(p); n.setFromMatrixColumn(o.matrixWorld, 2); return zu.copy(camera.position).sub(p).dot(n) > 0; };
  let letzt = 0, env = scene.environment;
  updaters.push(() => {
    kleid(window.UMBAU?.jetzt || '');
    const F = window.UMBAU?.farben; if (F) lit.color.copy(F.a).multiplyScalar(.7);
    if (scene.environment !== env) { env = scene.environment; for (const m of Object.values(M)) m.envMap = env; }
    const now = performance.now(); if (now - letzt < 50 || !L() || !STREAM.st?.kapitel) return;
    if (!gesehen(face) && !andere.some(gesehen)) return;
    letzt = now; mal();
  });
  g.fillStyle = '#07070d'; g.fillRect(0, 0, W, H);
  window.PULT.schirm = { tex, sicht: o => andere.push(o) };
}
