// Cypher Vision · 16n-notiz (classic script, every broadcast): one English line about what is being built right now, at the top left
// for about 14 s. Same hand as the title card (16a): it lives in that layer, so font, shadow, soft shade and scaling are shared.
// Calm: it only fades. Source: /notiz { nr, text }, written by the studio's keeper.
{
  const d = document.createElement('div'), shade = document.createElement('div'), s = document.createElement('div'); let nr = 0, first = true, timer = 0;
  d.className = 'an-note'; shade.className = 'an-shade'; shade.style.cssText = 'left:-500px;top:-230px;width:1900px;height:540px'; d.append(shade, s);
  const css = document.createElement('style');
  css.textContent = `#ansage .an-note { left: 48px; top: 36px; width: 1240px; visibility: visible; white-space: normal; font-size: 30px; font-weight: 700; line-height: 1.35; opacity: 0; transition: opacity 1.5s ease; }
    #ansage .an-note > div:last-child { position: static; }`;
  document.head.appendChild(css);
  (document.getElementById('ansage') || document.body).append(d);
  const an = text => { s.textContent = text; d.style.opacity = 1; timer = setTimeout(() => { d.style.opacity = 0; }, 14000); };
  // a new line while one is up: the old one leaves first, then the new one comes
  const zeig = text => { clearTimeout(timer); if (d.style.opacity !== '1') return an(text); d.style.opacity = 0; timer = setTimeout(() => an(text), 1600); };
  window.NOTIZ = { zeig };
  setInterval(async () => { try { const n = await (await fetch('/notiz')).json(); if (n.nr && n.nr !== nr) { nr = n.nr; if (!first || Date.now() / 1000 - n.nr < 30) zeig(n.text); } first = false; } catch (e) {} }, 2000);
}
