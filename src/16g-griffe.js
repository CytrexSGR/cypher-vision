// Cypher Vision · 16g-griffe (classic script, every broadcast). The DJ's hands made visible: every knob turn, button and fader move of the
// studio (/griffe, about once a second) rises as one hardware-like control above the desk, one bar ahead, moves exactly with the value and
// folds away one bar after its end. At most two at once. Everything runs on STREAM.bar(), nothing on timers. Two planes, two draw calls.
// ?griffe=0 switches it off · ?griffe=demo plays a made-up list that repeats every 16 bars (tests) · window.GRIFFE.probe(list) feeds a list by hand.
{
  const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const BACK = .25, AUF = .5, ZU = .4;                                  // bars: the way back, rising, folding away
  const gueltig = g => !!g && Number.isFinite(+g.ab_takt) && Number.isFinite(+g.von) && Number.isFinite(+g.nach);
  const lang = g => Math.max(.25, +g.takte || 1);
  const zurueck = g => g.form !== 'updown' && +g.zurueck_takt > +g.ab_takt ? +g.zurueck_takt : 0;
  const ende = g => Math.max(+g.ab_takt + lang(g), zurueck(g) ? zurueck(g) + BACK : 0);
  const wert = (g, bar) => {
    const von = clamp(+g.von), nach = clamp(+g.nach), x = bar - g.ab_takt, n = lang(g);
    let p;                                                              // 0 = at von, 1 = at nach
    if (g.form === 'updown') p = ease(x < n / 2 ? x / (n / 2) : (n - x) / (n / 2));
    else {
      p = g.form === 'hold' || g.art === 'button' ? ease(x / Math.min(BACK, n)) : ease(x / n) * .5 + clamp(x / n) * .5;
      const z = zurueck(g); if (z) p *= 1 - ease((bar - z) / BACK);
    }
    return von + (nach - von) * p;
  };

  // the two places. A gesture keeps its place until it has folded away
  const tafel = () => {
    const P = [null, null], key = g => `${g.id ?? g.label + g.knob}@${g.ab_takt}`;
    return {
      schritt(list, bar) {
        const da = new Map((Array.isArray(list) ? list : []).filter(gueltig).map(g => [key(g), g]));
        const warten = [...da].filter(([k, g]) => bar >= g.ab_takt - 1 && bar < ende(g) + .5 && !P.some(s => s?.k === k)).sort((a, b) => a[1].ab_takt - b[1].ab_takt);
        for (let i = 0; i < 2; i++) {
          let s = P[i];
          if (s) {
            const g = da.get(s.k);
            if (g) { s.g = g; if (!s.fort) s.zu = Math.max(s.start, Math.min(s.eil, ende(g) + 1)); }
            else if (!s.fort) { s.fort = true; s.zu = Math.min(s.zu, bar); }               // gone from the file: fold now
            if (warten.length && bar > ende(s.g) && !s.fort) s.zu = s.eil = Math.min(s.zu, bar);   // the next one is waiting: make room
            if (bar >= s.zu + ZU || bar < s.start - 2) s = P[i] = null;                    // done, or the studio clock was set back
          }
          if (!s && warten.length) { const [k, g] = warten.shift(); s = P[i] = { k, g, start: bar, zu: ende(g) + 1, eil: Infinity, fort: false }; }
        }
        return P.map(s => s && { g: s.g, auf: ease((bar - s.start) / AUF) * (1 - ease((bar - s.zu) / ZU)), wert: wert(s.g, bar) });
      },
      zeile(bar) {
        const s = P.filter(s => s && !s.fort && bar >= s.g.ab_takt - .5 && bar < Math.min(s.zu, ende(s.g) + .5)).sort((a, b) => b.g.ab_takt - a.g.ab_takt)[0];
        return s ? `HANDS ON: ${s.g.label || ''} ${s.g.knob || ''}`.toUpperCase().trim() : '';
      },
    };
  };
  window.GRIFFE_LOGIK = { wert, ende, tafel };

  // ---------------------------------------------------------------- in the picture (the test runs only what is above)
  const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  if (typeof updaters !== 'undefined' && window.STREAM && Q.get('griffe') !== '0') {
    const W = 512, H = 560, PI = Math.PI, BREIT = 1.9, HOCH = BREIT * H / W, FARBE = ['#ffab3d', '#4fd8ff'];
    const group = new THREE.Group(); group.name = 'set-griffe'; scene.add(group);   // 'set-': 16y-tempo leaves it alone
    const q = new THREE.Quaternion(), p = new THREE.Vector3();
    const teile = [0, 1].map(i => {
      const cv = document.createElement('canvas'); cv.width = W * .75; cv.height = H * .75; cv.getContext('2d').scale(.75, .75);   // drawn in W x H, sent smaller: the upload is the cost
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(BREIT, HOCH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false }));
      mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 6; group.add(mesh);
      const t = { mesh, tex, g: cv.getContext('2d'), auf: 0, stand: '', gemalt: 0 };
      // above the desk, left and right of the DJ, facing the camera; larger the farther the camera is, so that the words stay readable
      mesh.onBeforeRender = (r, s, cam) => {
        if (cam !== camera) return;
        booth.getWorldPosition(p); const k = Math.max(.75, Math.min(2.2, cam.position.distanceTo(p) / 16)) * (.86 + .14 * t.auf);
        booth.localToWorld(mesh.position.set((i ? 1 : -1) * (1.35 + 1.05 * k), 3.95 + HOCH * k / 2 - (1 - t.auf) * .8, 1.15));
        mesh.quaternion.copy(cam.getWorldQuaternion(q)); mesh.scale.setScalar(k); mesh.updateMatrixWorld();
      };
      return t;
    });

    const rund = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    const schrift = (g, text, y, size, gewicht, farbe, sperr = 0) => {
      g.font = `${gewicht} ${size}px Ansage, "DejaVu Sans", sans-serif`; g.letterSpacing = sperr + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = farbe;
      g.fillText(text, W / 2 + sperr / 2, y, W - 56); g.letterSpacing = '0px';
    };
    const metall = (g, x, y, r) => { const m = g.createLinearGradient(x - r, y - r, x + r, y + r);
      m.addColorStop(0, '#d9dde4'); m.addColorStop(.35, '#70757f'); m.addColorStop(.6, '#2e3138'); m.addColorStop(1, '#8d929c'); return m; };
    function mal(c, F, gr, v) {
      const g = c.g; g.clearRect(0, 0, W, H);
      // the plate: dark anodised metal, a thin bright edge, four screws
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, 'rgba(34,36,44,.95)'); bg.addColorStop(1, 'rgba(10,11,15,.95)');
      rund(g, 6, 6, W - 12, H - 12, 34); g.fillStyle = bg; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(200,205,215,.55)'; g.stroke();
      for (const x of [30, W - 30]) for (const y of [30, H - 30]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = metall(g, x, y, 8); g.fill(); }
      schrift(g, String(gr.label || '').toUpperCase(), 66, 62, 800, '#fffaf2');
      schrift(g, String(gr.knob || '').toUpperCase(), 122, 36, 600, F, 7);
      const cx = W / 2, cy = 344;
      if (gr.art === 'button') {
        rund(g, cx - 150, cy - 150, 300, 300, 36); g.fillStyle = '#05060a'; g.fill(); g.lineWidth = 8; g.strokeStyle = metall(g, cx, cy, 150); g.stroke();
        const l = g.createRadialGradient(cx, cy, 10, cx, cy, 185); l.addColorStop(0, '#fff3da'); l.addColorStop(.35, F); l.addColorStop(1, 'rgba(0,0,0,.2)');
        rund(g, cx - 128, cy - 128, 256, 256, 26); g.fillStyle = '#1a1c24'; g.fill(); g.globalAlpha = .1 + .75 * v; g.fillStyle = l; g.fill(); g.globalAlpha = 1;
        g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.3)'; g.stroke();
      } else if (gr.art === 'fader') {
        const oben = 178, unten = 510, y = unten - 34 - v * (unten - oben - 68);
        for (let i = 0; i <= 10; i++) { const ty = unten - 34 - i / 10 * (unten - oben - 68); g.fillStyle = i / 10 <= v + .001 ? F : 'rgba(255,250,242,.35)';
          g.fillRect(cx - 118, ty - 2, i % 5 ? 34 : 52, 4); g.fillRect(cx + (i % 5 ? 84 : 66), ty - 2, i % 5 ? 34 : 52, 4); }
        rund(g, cx - 14, oben, 28, unten - oben, 14); g.fillStyle = '#040508'; g.fill();
        g.fillStyle = F; g.globalAlpha = .25; rund(g, cx - 16, y, 32, unten - 8 - y, 14); g.fill(); g.globalAlpha = 1; rund(g, cx - 6, y, 12, unten - 12 - y, 6); g.fill();
        rund(g, cx - 72, y - 34, 144, 68, 12); g.fillStyle = metall(g, cx, y, 70); g.fill(); g.fillStyle = '#0c0d11'; g.fillRect(cx - 66, y - 9, 132, 18); g.fillStyle = '#fffaf2'; g.fillRect(cx - 66, y - 3, 132, 6);
      } else {
        const a0 = PI * .75, a = a0 + v * PI * 1.5;
        g.lineCap = 'round'; g.lineWidth = 22; g.strokeStyle = '#05060a'; g.beginPath(); g.arc(cx, cy, 160, a0, a0 + PI * 1.5); g.stroke();
        g.strokeStyle = F; g.beginPath(); g.arc(cx, cy, 160, a0, Math.max(a0 + .01, a)); g.globalAlpha = .25; g.lineWidth = 40; g.stroke(); g.globalAlpha = 1; g.lineWidth = 18; g.stroke();
        g.beginPath(); g.arc(cx, cy + 8, 132, 0, 7); g.fillStyle = 'rgba(0,0,0,.55)'; g.fill();
        g.beginPath(); g.arc(cx, cy, 128, 0, 7); g.fillStyle = metall(g, cx, cy, 128); g.fill();
        g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.45)';                                    // knurls turn with the knob
        for (let i = 0; i < 40; i++) { const b = a + i / 40 * PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(b) * 108, cy + Math.sin(b) * 108); g.lineTo(cx + Math.cos(b) * 126, cy + Math.sin(b) * 126); g.stroke(); }
        const top = g.createRadialGradient(cx - 34, cy - 40, 10, cx, cy, 104); top.addColorStop(0, '#4a4e58'); top.addColorStop(1, '#14151a');
        g.beginPath(); g.arc(cx, cy, 100, 0, 7); g.fillStyle = top; g.fill();
        g.lineWidth = 16; g.strokeStyle = '#fffaf2'; g.beginPath(); g.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); g.lineTo(cx + Math.cos(a) * 88, cy + Math.sin(a) * 88); g.stroke();
        schrift(g, String(Math.round(v * 100)), 508, 40, 700, 'rgba(255,250,242,.85)');
      }
      c.tex.needsUpdate = true;
    }

    // a made-up list for tests, the same for every block of 16 bars
    const demo = bar => { const b = Math.floor((bar - 1) / 16) * 16 + 1, x = (id, label, knob, art, von, nach, ab, takte, form, z) => ({ id: b * 10 + id, label, knob, art, von, nach, ab_takt: b + ab, takte, form, zurueck_takt: z ? b + z : 0 });
      return [x(1, 'LOG DRUM', 'CUTOFF', 'knob', .18, .86, 2, 4, 'up', 7), x(2, 'DUB DELAY', 'THROW', 'button', 0, 1, 3, 1, 'hold', 5), x(3, 'BASS', 'VOLUME', 'fader', .8, .15, 10, 4, 'updown', 0)]; };

    let liste = [], hand = null, busy = false, zuletzt = -1e9;
    const DEMO = Q.get('griffe') === 'demo', T = tafel();
    const poll = async () => { if (busy || DEMO) return; busy = true;
      try { const d = await (await fetch('/griffe')).json(); liste = Array.isArray(d) ? d.slice(0, 8) : []; } catch (e) {} finally { busy = false; } };   // a half-written file keeps the last list
    updaters.push(() => {
      const bar = STREAM.bar(), now = performance.now();
      if (now - zuletzt > 1000) { zuletzt = now; poll(); }            // once a second, out of the frame loop
      T.schritt(hand || (DEMO ? demo(bar) : liste), bar).forEach((s, i) => {
        const t = teile[i];
        t.auf = s?.auf || 0; t.mesh.visible = t.auf > .001; t.mesh.material.opacity = t.auf;
        if (!t.mesh.visible) return;
        const stand = `${s.g.label}|${s.g.knob}|${s.g.art}|${Math.round(s.wert * 400)}|${!!document.fonts?.check('800 62px Ansage')}`;
        if (stand !== t.stand && now - t.gemalt > 48) { t.stand = stand; t.gemalt = now; mal(t, FARBE[i], s.g, s.wert); }
      });
      window.GRIFFE.zeile = T.zeile(bar);
    });
    window.GRIFFE = { zeile: '', probe: l => { hand = l; }, teile };
  }
}
