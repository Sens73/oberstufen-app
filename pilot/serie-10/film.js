// Platzhalter für das Video: stumm, nach dem Sprechskript zu Video 1 (Handy-Akku). Später steht hier das gesprochene Video.
'use strict';
const AKKU = [{ a: 0, b: 2, r: 30 }, { a: 2, b: 3, r: 10 }, { a: 3, b: 7, r: -15 }];
const FILM = {
  dauer: 101,
  texte: [
    [0, 'Dein Handy lädt. Die Anzeige verrät dir nur, wie schnell: 30 Prozent pro Stunde.'],
    [6, 'Das ist die Änderungsrate. Wissen möchtest du aber den Akkustand. Das ist der Bestand.'],
    [12, 'Zwei Stunden lang lädt das Handy so.'],
    [16, '30 Prozent pro Stunde mal 2 Stunden, das sind 60 Prozent.'],
    [21, 'Zeichnen wir die Änderungsrate auf: Zwei Stunden lang liegt der Graph bei 30.'],
    [27, 'Höhe 30, Breite 2. Was dazukommt, ist der Flächeninhalt dieses Rechtecks.'],
    [34, 'Auch die Einheit passt: Prozent pro Stunde mal Stunden, übrig bleiben Prozent.'],
    [40, 'In der dritten Stunde lädt der Akku langsamer. Es kommen nur noch 10 Prozent dazu.'],
    [46, 'Dann ziehst du das Kabel heraus und schaust 4 Stunden lang Videos. In jeder Stunde verschwinden 15 Prozent.'],
    [52, 'Unterhalb der Achse, bei −15. Auch dieses Rechteck hat den Inhalt 60. Aber die 60 Prozent verschwinden.'],
    [59, 'Darum zählen Flächen oberhalb der Achse positiv und unterhalb negativ. Das heißt orientierter Flächeninhalt.'],
    [66, 'Der Graph verrät nur die Änderung. Du musst auch wissen, womit es angefangen hat. Hier waren es 20 Prozent.'],
    [73, '20 plus 60 sind 80 Prozent.'], [77, 'Dazu noch 10, das sind 90 Prozent.'], [81, 'Und 90 minus 60 sind 30 Prozent.'],
    [86, 'Neuer Bestand = Anfangsbestand + alles, was dazukommt − alles, was verschwindet.'],
    [94, 'Und wenn du lädst und gleichzeitig Videos schaust? Dann zählt der Unterschied: 30 − 15 = 15 Prozent pro Stunde.'],
  ],
  halte: [
    { t: 16, frage: 'Wie viel kommt in den 2 Stunden dazu?', wahl: ['15 %', '32 %', '60 %'], ok: 2 },
    { t: 52, frage: 'Wo liegt der Graph der Änderungsrate jetzt?', wahl: ['bei 15', 'bei 0', 'bei −15'], ok: 2 },
    { t: 66, frage: 'Insgesamt +60 + 10 − 60 = +10. Steht der Akku jetzt bei 10 %?', wahl: ['Ja', 'Das weiß man noch nicht'], ok: 1 },
  ],
};
const sanft = (t, a, b) => { const u = klemme((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

function handy(x, y, h, stand, zeile, laedt) {
  const w = h * .52, i = h * .06, voll = stand == null ? 0 : stand / 100;
  return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="${h * .09}" fill="#26312c"/><rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" rx="${h * .05}" fill="#f3f8f5"/>
    <rect x="${w * .28}" y="${h * .2}" width="${w * .44}" height="${h * .4}" rx="5" fill="#fff" stroke="#26312c" stroke-width="2.5"/><rect x="${w * .41}" y="${h * .165}" width="${w * .18}" height="${h * .035}" rx="2" fill="#26312c"/>
    ${stand == null ? `<text x="${w / 2}" y="${h * .455}" text-anchor="middle" font-size="${h * .17}" font-weight="600" fill="#6d7b74">?</text>` : `<rect x="${w * .28 + 4}" y="${h * .6 - 4 - (h * .4 - 8) * voll}" width="${w * .44 - 8}" height="${(h * .4 - 8) * voll}" rx="3" fill="var(--teal)"/><text x="${w / 2}" y="${h * .445}" text-anchor="middle" font-size="${h * .078}" font-weight="600" fill="var(--ink)">${Math.round(stand)} %</text>`}
    <text x="${w / 2}" y="${h * .76}" text-anchor="middle" font-size="${h * .088}" font-weight="600" fill="var(--tinte)">${zeile[0]}</text><text x="${w / 2}" y="${h * .86}" text-anchor="middle" font-size="${h * .062}" fill="var(--muted)">${zeile[1] || ''}</text>
    ${laedt ? `<path d="M${w / 2} ${h}V${h + 40}" stroke="#26312c" stroke-width="5" stroke-linecap="round"/>` : ''}</g>`;
}
function filmBild(t) {
  const W = 640, H = 420;
  const q = t < 40 ? AKKU[0] : t < 46 ? AKKU[1] : AKKU[2];
  if (t < 21) { // Handy groß in der Mitte
    const p = sanft(t, 16.2, 17.5);
    return `<svg viewBox="0 0 ${W} ${H}">${handy(p ? 320 - 82 - 130 * p : 238, 40, 316, null, ['+30 %', 'pro Stunde'], true)}
      ${t >= 6 ? `<g opacity="${sanft(t, 6, 7) * (1 - p)}"><text x="470" y="282" font-size="19" fill="var(--muted)">Änderungsrate</text><path d="M462 276H415" stroke="var(--muted)" stroke-width="2"/><text x="470" y="172" font-size="19" fill="var(--muted)">Bestand</text><path d="M462 166H400" stroke="var(--muted)" stroke-width="2"/></g>` : ''}
      ${p ? `<g opacity="${p}" font-size="27" font-weight="600" text-anchor="middle"><text x="460" y="180" fill="var(--tinte)">30 % pro Stunde · 2 h</text><text x="460" y="232" fill="var(--blau)">= 60 %</text></g>` : ''}</svg>`;
  }
  if (t >= 94) { // beides gleichzeitig
    const p = sanft(t, 96, 98);
    return `<svg viewBox="0 0 ${W} ${H}">${handy(238, 50, 316, null, [p > .5 ? '+15 %' : ' ', p > .5 ? 'pro Stunde' : ''], true)}
      <g font-size="26" font-weight="600" stroke-width="5" fill="none" stroke-linecap="round"><path d="M70 210H215M200 196l16 14l-16 14" stroke="var(--blau)"/><path d="M425 210H570M555 196l16 14l-16 14" stroke="var(--abfluss)"/></g>
      <g font-size="26" font-weight="600" text-anchor="middle"><text x="140" y="185" fill="var(--blau)">+30 %</text><text x="498" y="185" fill="var(--abfluss-text)">−15 %</text><g font-size="17" font-weight="400" fill="var(--muted)"><text x="140" y="246">Kabel</text><text x="498" y="246">Videos</text></g></g></svg>`;
  }
  const unten = sanft(t, 66.2, 68), hoch = 400 - 195 * unten;
  const s = system({ W: 470, H: hoch, x: [0, 7], y: [-20, 40], xs: [2, 3, 7], ys: [-15, 10, 30], xl: 't in h', yl: 'Änderungsrate in % pro Stunde', gy: 10, ml: 46, mr: 36, mu: 16 });
  const bis = t < 27 ? 0 : t < 40 ? 2 * sanft(t, 27, 31) : t < 46 ? 2 + sanft(t, 41, 43) : t < 52 ? 3 : 3 + 4 * sanft(t, 52.3, 56);
  const linien = AKKU.map((k, i) => { const e = [sanft(t, 21.5, 24), sanft(t, 40.2, 41.2), t < 52 ? 0 : sanft(t, 52, 53)][i]; return e ? { a: k.a, b: k.a + (k.b - k.a) * e, r: k.r } : null; }).filter(Boolean);
  const zahlen = [[1, 15, '30 · 2 = 60', 31], [2.5, unten > .5 ? 20 : 5, '+10', 43], [5, -7.5, '−60', 56]].map(([x, y, w, ab], i) => t >= ab ? marke(s.X(x), s.Y(y), i === 0 && t >= 40 ? '+60' : w, i === 2 ? 'var(--abfluss-text)' : 'var(--blau)') : '').join('');
  let u = '';
  if (unten) {
    const f = system({ W: 470, H: 205, x: [0, 7], y: [0, 100], xs: [2, 3, 7], ys: [20, 80, 90, 30].filter((v, i) => t > [66, 76, 80, 85][i]).filter((v) => v !== 80 || t < 80.1).concat(), xl: 't in h', yl: 'Akkustand in %', gy: 20, ml: 46, mr: 36, mu: 24 });
    const z = t < 73 ? 0 : t < 77 ? 2 * sanft(t, 73, 75.5) : t < 81 ? 2 + sanft(t, 77, 79) : 3 + 4 * sanft(t, 81, 84);
    let p = `M${f.X(0)} ${f.Y(20)}`; for (const k of AKKU) if (z > k.a) { const e = Math.min(z, k.b); p += `L${f.X(e)} ${f.Y(20 + aenderung(AKKU, e))}`; }
    u = `<g transform="translate(0 205)" opacity="${unten}">${f.hinten}<path d="${p}" fill="none" stroke="var(--green)" stroke-width="4" stroke-linejoin="round"/><circle cx="${f.X(0)}" cy="${f.Y(20)}" r="6" fill="var(--green)"/><circle cx="${f.X(z)}" cy="${f.Y(20 + aenderung(AKKU, z))}" r="6" fill="var(--green)"/>${f.vorn}</g>`;
  }
  const z = t < 73 ? 0 : t < 77 ? 2 * sanft(t, 73, 75.5) : t < 81 ? 2 + sanft(t, 77, 79) : 3 + 4 * sanft(t, 81, 84);
  const zeile = t < 40 ? ['+30 %', 'pro Stunde'] : t < 46 ? ['+10 %', 'pro Stunde'] : t < 66 ? ['−15 %', 'pro Stunde'] : [mitVz(AKKU.find((k) => z <= k.b).r) + ' %', 'pro Stunde'];
  const einheit = t >= 34 && t < 40 ? `<text x="${s.X(2.3)}" y="${s.Y(24)}" font-size="18" font-weight="600" fill="var(--blau)">% pro Stunde · Stunden = %</text>` : '';
  const formel = t >= 86 ? '<g font-size="17" font-weight="600" text-anchor="middle"><text x="556" y="318" fill="var(--green)">20 + 60 + 10 − 60</text><text x="556" y="344" fill="var(--green)">= 30</text></g>' : '';
  return `<svg viewBox="0 0 ${W} ${H}">${MUSTER}${s.hinten}${flaechen(AKKU, bis, s)}${stufenBild(linien, s)}${s.vorn}${zahlen}${einheit}${u}${handy(498, 56, 224, unten > .5 ? 20 + aenderung(AKKU, z) : null, zeile, t < 46 || (t >= 66 && z <= 3))}${formel}</svg>`;
}

// Abspielen: nur bis zur bisher gesehenen Stelle zurück, nicht vorspringen; am Ende onEnde
function film(huelle, { gesehen, onEnde }) {
  let t = 0, laeuft = false, letzt = 0, rahmenNr = 0, weit = gesehen ? FILM.dauer : 0;
  const beantwortet = new Set(gesehen ? FILM.halte.map((h) => h.t) : []);
  huelle.innerHTML = '<div class="film"><div class="bild"></div><div class="text" aria-live="polite"></div><div class="leiste"><button type="button" data-spiel></button><button type="button" data-zurueck aria-label="10 Sekunden zurück">↺</button><div class="bahn"><i></i></div></div></div>';
  const $ = (q) => huelle.querySelector(q), bild = $('.bild'), knopf = $('[data-spiel]');
  const zeig = () => {
    bild.innerHTML = filmBild(t); $('.text').textContent = FILM.texte.filter((x) => x[0] <= t).pop()[1];
    $('.bahn i').style.width = `${t / FILM.dauer * 100}%`; knopf.textContent = laeuft ? '❚❚' : '▶'; knopf.setAttribute('aria-label', laeuft ? 'Pause' : 'Abspielen');
  };
  const halt = (h) => {
    laeuft = false; zeig();
    const d = document.createElement('div'); d.className = 'halt';
    d.innerHTML = `<p>${h.frage}</p><div class="wahl">${h.wahl.map((w, i) => `<button type="button" class="teil" data-i="${i}">${w}</button>`).join('')}</div>`;
    bild.append(d); knopf.disabled = true;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const ok = Number(b.dataset.i) === h.ok; b.classList.add(ok ? 'gut' : 'nein');
      for (const x of d.querySelectorAll('button')) x.disabled = true;
      setTimeout(() => { beantwortet.add(h.t); knopf.disabled = false; d.remove(); start(); }, ok ? 700 : 1100);
    });
  };
  const lauf = (n) => {
    if (!laeuft || !huelle.isConnected) return;
    const alt = t; t = Math.min(FILM.dauer, t + klemme((n - letzt) / 1000, 0, .25) * (film.tempo || 1)); letzt = n;
    const h = FILM.halte.find((x) => alt < x.t && t >= x.t && !beantwortet.has(x.t));
    if (h) { t = h.t - .01; return halt(h); }
    weit = Math.max(weit, t);
    if (t >= FILM.dauer) { laeuft = false; zeig(); knopf.textContent = '↻'; onEnde(); return; }
    zeig(); rahmenNr = requestAnimationFrame(lauf);
  };
  const start = () => { if (t >= FILM.dauer) t = 0; laeuft = true; letzt = performance.now(); if (FILM.halte.some((h) => Math.abs(t - h.t) < .02)) t += .03; cancelAnimationFrame(rahmenNr); rahmenNr = requestAnimationFrame(lauf); zeig(); };
  knopf.addEventListener('click', () => { if (laeuft) { laeuft = false; zeig(); } else start(); });
  $('[data-zurueck]').addEventListener('click', () => { if (knopf.disabled) return; t = Math.max(0, t - 10); zeig(); });
  zeig();
  return { springe: (x) => { t = x; zeig(); } };
}
