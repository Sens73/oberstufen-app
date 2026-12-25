// Platzhalter für die Videos: stumm, nach den Sprechskripten, mit Denkstopps. Später stehen hier die gesprochenen Videos.
'use strict';
const sanft = (t, a, b) => { const u = klemme((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
// Abspielen: nur bis zur bisher gesehenen Stelle zurück, nicht vorspringen; am Ende onEnde
// V: { dauer, texte, halte }, zeichne(t): Bild zum Zeitpunkt t. halte: { t, frage, wahl, ok } mit richtiger Antwort,
// ohne ok eine Abstimmung, mit eingabe: true ein Textfeld (merke bekommt den Text).
function film(huelle, V, zeichne, { gesehen, onEnde, merke }) {
  let t = 0, laeuft = false, letzt = 0, rahmenNr = 0, weit = gesehen ? V.dauer : 0;
  const beantwortet = new Set(gesehen ? V.halte.map((h) => h.t) : []);
  huelle.innerHTML = '<div class="film"><div class="bild"></div><div class="text" aria-live="polite"></div><div class="leiste"><button type="button" data-spiel></button><button type="button" data-zurueck aria-label="10 Sekunden zurück">↺</button><div class="bahn"><i></i></div></div></div>';
  const $ = (q) => huelle.querySelector(q), bild = $('.bild'), knopf = $('[data-spiel]');
  const zeig = () => {
    bild.innerHTML = zeichne(t); $('.text').textContent = V.texte.filter((x) => x[0] <= t).pop()[1];
    $('.bahn i').style.width = `${t / V.dauer * 100}%`; knopf.textContent = laeuft ? '❚❚' : '▶'; knopf.setAttribute('aria-label', laeuft ? 'Pause' : 'Abspielen');
  };
  const halt = (h) => {
    laeuft = false; zeig();
    const d = document.createElement('div'); d.className = 'halt';
    bild.append(d); knopf.disabled = true;
    const weiter = (ms) => setTimeout(() => { beantwortet.add(h.t); knopf.disabled = false; d.remove(); start(); }, ms);
    if (h.eingabe) {
      d.innerHTML = `<p>${h.frage}</p><textarea rows="2" aria-label="${h.frage}"></textarea><div class="knoepfe"><button type="button" disabled>Merken</button></div>`;
      const x = d.querySelector('textarea'), m = d.querySelector('button');
      x.addEventListener('input', () => { m.disabled = x.value.trim().length < 2; }); m.addEventListener('click', () => { merke?.(x.value.trim()); weiter(0); });
      return;
    }
    d.innerHTML = `<p>${h.frage}</p><div class="wahl">${h.wahl.map((w, i) => `<button type="button" class="teil" data-i="${i}">${w}</button>`).join('')}</div>`;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const frei = h.ok == null, ok = frei || Number(b.dataset.i) === h.ok; b.classList.add(ok ? 'gut' : 'nein');
      for (const x of d.querySelectorAll('button')) x.disabled = true;
      weiter(ok ? 700 : 1100);
    });
  };
  const lauf = (n) => {
    if (!laeuft || !huelle.isConnected) return;
    const alt = t; t = Math.min(V.dauer, t + klemme((n - letzt) / 1000, 0, .25) * (film.tempo || 1)); letzt = n;
    const h = V.halte.find((x) => alt < x.t && t >= x.t && !beantwortet.has(x.t));
    if (h) { t = h.t - .01; return halt(h); }
    weit = Math.max(weit, t);
    if (t >= V.dauer) { laeuft = false; zeig(); knopf.textContent = '↻'; onEnde(); return; }
    zeig(); rahmenNr = requestAnimationFrame(lauf);
  };
  const start = () => { if (t >= V.dauer) t = 0; laeuft = true; letzt = performance.now(); if (V.halte.some((h) => Math.abs(t - h.t) < .02)) t += .03; cancelAnimationFrame(rahmenNr); rahmenNr = requestAnimationFrame(lauf); zeig(); };
  knopf.addEventListener('click', () => { if (laeuft) { laeuft = false; zeig(); } else start(); });
  $('[data-zurueck]').addEventListener('click', () => { if (knopf.disabled) return; t = Math.max(0, t - 10); zeig(); });
  zeig();
  return { springe: (x) => { t = x; zeig(); } };
}
