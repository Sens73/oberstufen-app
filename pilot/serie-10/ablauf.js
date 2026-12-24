// Ablauf: ein Schritt schaltet den nächsten frei, Geschafftes bleibt offen, Üben ist immer offen.
'use strict';
{
  const SCHLUESSEL = 'serie10-abschnitt1-v1', $ = (q) => document.querySelector(q);
  let z = { offen: 0, jetzt: 0, aufgabe: 0, fertig: {}, merk: {}, zeit: {} };
  try { z = { ...z, ...JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}') }; } catch { /* ohne Speicher geht es auch */ }
  const sichern = () => { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(z)); } catch { /* egal */ } };
  let probe = false, probeGut = true; // Kurzcheck zum Überspringen

  function wegZeigen() {
    $('#weg').innerHTML = SCHRITTE.map((s, i) => `<li class="${i <= z.offen ? 'offen' : ''} ${z.fertig[s.id] ? 'fertig' : ''} ${i === z.jetzt ? 'jetzt' : ''}"><button type="button" data-s="${i}" ${i > z.offen ? 'disabled' : ''} ${i === z.jetzt ? 'aria-current="step"' : ''} aria-label="Schritt ${i + 1}: ${s.kurz}${i > z.offen ? ', noch zu' : ''}"><i>${z.fertig[s.id] && i !== z.jetzt ? '✓' : i + 1}</i><span>${s.kurz}</span></button></li>`).join('');
  }
  function gehe(i, a = 0, oben = true) { const y = $('#weg').getBoundingClientRect().top + scrollY - 10, hoch = oben && scrollY > y;
    z.jetzt = i; z.aufgabe = a; sichern(); zeigen();
    if (hoch) { scrollTo({ top: y }); requestAnimationFrame(() => requestAnimationFrame(() => scrollTo({ top: y }))); } // die Bilder entstehen erst nach dem ersten Zeichnen
  }

  function zeigen() {
    wegZeigen();
    const s = SCHRITTE[z.jetzt], a = s.aufgaben[z.aufgabe] || s.aufgaben[0], n = s.aufgaben.length;
    const karte = $('#karte'); karte.innerHTML = '';
    const d = document.createElement('div'); d.className = `karte auf ${a.art || s.art || ''}`;
    d.innerHTML = `<div class="kopf"><b>${probe ? 'Kannst du es schon?' : s.kurz}</b>${n > 1 ? `<span class="punkte" role="img" aria-label="Aufgabe ${z.aufgabe + 1} von ${n}">${s.aufgaben.map((_, i) => `<span class="${i < z.aufgabe ? 'war' : i === z.aufgabe ? 'ist' : ''}"></span>`).join('')}</span>` : ''}</div><h2>${a.titel}</h2><div class="text"></div><div class="root"></div><div class="melde" aria-live="polite"></div>`;
    karte.append(d);
    const melde = d.querySelector('.melde');
    const k = {
      root: d.querySelector('.root'), merk: z.merk, merke(n, v) { z.merk[n] = v; sichern(); },
      text(t) { d.querySelector('.text').innerHTML = `<p>${t}</p>`; }, vor(h) { d.insertAdjacentHTML('afterbegin', h); },
      still() { if (melde.dataset.noch) { melde.innerHTML = ''; delete melde.dataset.noch; } },
      noch(h) { melde.dataset.noch = 1; melde.innerHTML = `<div class="rueck noch auf">${h}</div>`; },
      fertig(h, auf1) {
        delete melde.dataset.noch; if (probe && !auf1) probeGut = false;
        const letzte = z.aufgabe >= n - 1 || (probe && z.aufgabe >= 2);
        melde.innerHTML = `<div class="rueck ja auf"><p>${h}</p></div><div class="knoepfe"><button type="button" data-w>${letzte && z.jetzt === SCHRITTE.length - 1 ? 'Abschließen' : 'Weiter'}</button></div>`;
        const w = melde.querySelector('[data-w]'); w.addEventListener('click', () => { letzte ? schrittFertig() : gehe(z.jetzt, z.aufgabe + 1); }); w.focus({ preventScroll: true });
        const r = w.getBoundingClientRect(); if (r.bottom > innerHeight) scrollBy({ top: r.bottom - innerHeight + 16, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      },
    };
    a.baue(k); window.pilot = { k, z };
    if (z.jetzt === 0 && !z.fertig.check) {
      d.insertAdjacentHTML('beforeend', '<button type="button" class="link">Ich kann das schon. Gleich zum Kurzcheck</button>');
      d.lastElementChild.addEventListener('click', () => { probe = true; probeGut = true; gehe(SCHRITTE.length - 1); });
    }
  }
  function schrittFertig() {
    const s = SCHRITTE[z.jetzt];
    if (probe) {
      probe = false;
      if (probeGut) { z.offen = SCHRITTE.length - 1; z.fertig[s.id] = true; sichern(); return schluss('Du kannst das schon', 'Alle Schritte sind offen. Geh direkt zu den Übungen oder schau dir einzelne Schritte an.'); }
      z.jetzt = 0; z.aufgabe = 0; sichern(); wegZeigen();
      $('#karte').innerHTML = '<div class="karte auf"><h2>Ein paar Dinge fehlen noch.</h2><p>Dann lohnt sich der Weg durch die Schritte. Danach fällt dir der Kurzcheck leicht.</p><div class="knoepfe"><button type="button">Los geht es</button></div></div>';
      return $('#karte button').addEventListener('click', () => gehe(z.fertig.frage ? 1 : 0));
    }
    z.fertig[s.id] = true;
    if (z.jetzt < SCHRITTE.length - 1) { z.offen = Math.max(z.offen, z.jetzt + 1); return gehe(z.jetzt + 1); }
    schluss('Abschnitt 1 ist geschafft.', 'Du kommst jetzt vom Graphen der Änderungsrate zum Bestand. Weiter geht es mit den Übungen zu Abschnitt 1.');
  }
  function schluss(h, t) {
    sichern(); wegZeigen();
    $('#karte').innerHTML = `<div class="karte auf"><h2>${h}</h2><p>${t}</p><div class="knoepfe"><button type="button">Zu den Übungen</button></div></div>`;
    $('#karte button').addEventListener('click', () => { location.hash = 'ueben'; });
  }
  $('#weg').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b && !b.disabled) { probe = false; gehe(Number(b.dataset.s)); } });

  // Üben
  const UEBEN = [
    ['b12', 'Beispiel 1.2: Fahrradfahrt', '', ['l12a', 'l12b'], 'Video 1.2'],
    ['u1', '1.1 Infusion', 'a) 10 min, 5 ml; b) 2,5; 5; 4; 3; 2; 1; 0 (in ml)'],
    ['u2', '1.2 Jonas und Achim', 'Beide Wege führen auf 150 Millionen Liter Zunahme. Jonas fehlt die Einheit, beiden der Anfangsbestand.'],
    ['u3', '1.3 Navigationssystem', 'a) 600 km; b) etwa 6,65 h (6 h 39 min)'],
    ['u4', '1.4 Pumpspeicherwerk', 'b) 37 080 m³; c) stückweise linear, nach 24 h 24 435 m³ weniger als um 22 Uhr'],
    ['u5', '1.5 Energiespeicher', 'b) 2075 MWh'],
    ['u6', '1.6 Fehlerdetektiv: Marina', 'Die Änderung ist −1800 m³, nicht die Wassermenge selbst. Vorher müssen mindestens 1800 m³ im Becken gewesen sein.'],
    ['u7', '1.7 Zulauf und Ablauf', 'a) Zunahme von 0 bis 7 h, Abnahme von 7 bis 10 h; b) nach 7 h, 56,5 m³; c) zwei gleich große Dreiecke (je 4,5 m³) links und rechts vom Schnittpunkt; d) 40, 52, 56,5 und 52 m³ nach 0, 4, 7 und 10 h'],
    ['u8', '1.8 Graphen zuordnen', 'A gehört zu 3, B zu 1, C zu 2.'],
    ['u9', '1.9 Aussagen beurteilen', 'a) richtig; b) falsch, der Bestand hat dort ein Maximum; c) richtig; d) falsch, der Bestand nimmt desto schneller ab'],
  ];
  const eintrag = ([b, t, erg, ml, vid]) => `<details><summary>${t}</summary><div><img class="blatt" loading="lazy" src="bild/${b}.png" alt="${t}"><details class="loesung"><summary>${ml ? 'Musterlösung vergleichen' : 'Ergebnis vergleichen'}</summary><div>${ml ? ml.map((x) => `<img class="blatt" loading="lazy" src="bild/${x}.png" alt="Musterlösung zu ${t}">`).join('') + platz(vid) : `<p>${erg}</p>`}</div></details></div></details>`;
  $('#s-ueben').innerHTML = `<div class="stapel"><h2>Noch ein Beispiel</h2><p class="leise tipp">Tippe ein Bild an, um es zu vergrößern.</p>${eintrag(UEBEN[0])}<h2>Übungen zu Abschnitt 1</h2>${UEBEN.slice(1).map(eintrag).join('')}</div>`;
  function bereich() {
    const u = location.hash === '#ueben'; $('#s-ueben').hidden = !u; $('#s-verstehen').hidden = u;
    document.querySelectorAll('nav a').forEach((a) => { a.hash === (u ? '#ueben' : '#verstehen') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    $('#test').hidden = u; scrollTo(0, 0);
  }
  addEventListener('hashchange', bereich);
  // Aufgabenbilder: antippen vergrößert, danach mit dem Finger verschieben
  document.addEventListener('click', (e) => {
    const b = e.target.closest('img.blatt'); if (!b) return;
    if (b.parentElement.classList.contains('lupe')) { b.parentElement.replaceWith(b); return; }
    if (b.clientWidth > 640) return;
    const l = document.createElement('div'); l.className = 'lupe'; b.replaceWith(l); l.append(b);
  });

  // Nur zum Testen
  const zeitZeigen = () => { $('#t-zeit').textContent = `Deine Zeit bisher: ${SCHRITTE.map((s) => `${s.kurz} ${zahl(Math.round((z.zeit[s.id] || 0) / 6) / 10)} min`).join(', ')}. Zusammen ${zahl(Math.round(SCHRITTE.reduce((x, s) => x + (z.zeit[s.id] || 0), 0) / 6) / 10)} min.`; };
  setInterval(() => { if (document.hidden || !document.hasFocus() || $('#s-verstehen').hidden) return; const id = SCHRITTE[z.jetzt].id; z.zeit[id] = (z.zeit[id] || 0) + 5; sichern(); if ($('#test').open) zeitZeigen(); }, 5000);
  $('#test').addEventListener('toggle', zeitZeigen);
  $('#t-auf').addEventListener('click', () => { z.offen = SCHRITTE.length - 1; sichern(); wegZeigen(); });
  $('#t-neu').addEventListener('click', () => { z = { offen: 0, jetzt: 0, aufgabe: 0, fertig: {}, merk: {}, zeit: {} }; probe = false; sichern(); zeitZeigen(); gehe(0); });
  zeigen(); bereich();
}
