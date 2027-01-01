// Ablauf: Übersicht der Serie, in jedem Teil ein Weg aus Schritten (einer schaltet den nächsten frei), Üben ist immer offen.
// Teil: { id, kurz, titel, unter, schluessel, schritte, ueben, schluss: { titel, text, knopf } }
'use strict';
{
  const $ = (q) => document.querySelector(q), LEER = () => ({ offen: 0, jetzt: 0, aufgabe: 0, fertig: {}, merk: {}, zeit: {}, fehl: {} });
  const lies = (T) => { let z = LEER(); try { z = { ...z, ...JSON.parse(localStorage.getItem(T.schluessel) || '{}') }; } catch { /* ohne Speicher geht es auch */ } return z; };
  let T = null, z = LEER();
  // Lehrkraft (Andreas 29.12.2026): alle Schritte offen, jede Aufgabe überspringbar. Der Fortschritt bleibt davon unberührt.
  const LEHRKRAFT = (() => { try { return JSON.parse(localStorage.getItem('oberstufen-sitzung')).rolle === 'lehrer'; } catch { return false; } })();
  const zusammen = (h) => h.replace(/(\d) (?=m³)/g, '$1\u00a0'); // Zahl und Einheit nie trennen
  const sichern = () => { try { localStorage.setItem(T.schluessel, JSON.stringify(z)); } catch { /* egal */ } };
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Serie als PDF: wie in kurs/werkzeug.js. Auf Tablet und Handy das Teilen-Menü, sonst ersetzt die PDF die App ohne Zurück (iOS); am Computer normaler Download ---------- */
  const PDF = `../../kurs/serien/pdf/s10.pdf?v=${BILD_STAND}`, PDF_NAME = 'Serie 10 – Bestand und Integral.pdf'; let pdfDatei = null;
  const eigeneApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const perTeilen = () => !!navigator.canShare && (eigeneApp() || matchMedia('(any-pointer: coarse)').matches);
  const pdfLaden = () => (pdfDatei ||= fetch(PDF).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).catch((f) => { pdfDatei = null; throw f; }));
  $('#s-uebersicht').addEventListener('pointerdown', (e) => { if (e.target.closest('a.pdf') && perTeilen()) pdfLaden().catch(() => {}); });
  $('#s-uebersicht').addEventListener('click', async (e) => {
    const a = e.target.closest('a.pdf'); if (!a || !(perTeilen() || eigeneApp())) return;
    e.preventDefault(); a.textContent = 'PDF wird geladen …';
    try {
      const datei = new File([await pdfLaden()], PDF_NAME, { type: 'application/pdf' });
      if (perTeilen() && navigator.canShare({ files: [datei] })) await navigator.share({ files: [datei], title: 'Serie 10 – Bestand und Integral' });
      else { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([datei], { type: 'application/octet-stream' })); l.download = PDF_NAME; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 4000); }
      a.textContent = 'Serie als PDF';
    } catch (f) { a.textContent = f?.name === 'AbortError' ? 'Serie als PDF' : f?.name === 'NotAllowedError' ? 'PDF ist bereit, tippe noch einmal' : 'PDF gerade nicht erreichbar, versuche es später noch einmal'; }
  });

  /* ---------- Übersicht ---------- */
  function uebersicht() {
    const stand = TEILE.map((t) => { if (!t.schritte) return null; const s = lies(t); return t.schritte.filter((x) => s.fertig[x.id]).length; });
    const dran = TEILE.findIndex((t, i) => t.schritte && !t.frei && stand[i] < t.schritte.length);
    $('#s-uebersicht').innerHTML = `<a class="pdf" href="${PDF}" download="${PDF_NAME}" target="_blank" rel="noopener">Serie als PDF</a><ol class="teile">${TEILE.map((t, i) => {
      const n = t.schritte?.length, f = stand[i], voll = n && f === n;
      return `<li class="${voll ? 'fertig' : ''} ${i === dran ? 'dran' : ''}"><a href="#${t.id}"><i>${voll ? '✓' : t.nr || ''}</i><span><b>${t.titel}</b><small>${t.unter}</small></span>${n > 1 ? `<span class="punkte" role="img" aria-label="${f} von ${n} Schritten geschafft">${t.schritte.map((_, j) => `<span class="${j < f ? 'war' : ''}"></span>`).join('')}</span>` : ''}</a></li>`;
    }).join('')}</ol>`;
  }

  /* ---------- Verstehen: der Weg ---------- */
  function wegZeigen() {
    const w = $('#weg'); w.hidden = T.schritte.length < 2; w.style.setProperty('--n', T.schritte.length);
    const offen = LEHRKRAFT ? T.schritte.length - 1 : z.offen;
    w.innerHTML = T.schritte.map((s, i) => `<li class="${i <= offen ? 'offen' : ''} ${z.fertig[s.id] ? 'fertig' : ''} ${i === z.jetzt ? 'jetzt' : ''}"><button type="button" data-s="${i}" ${i > offen ? 'disabled' : ''} ${i === z.jetzt ? 'aria-current="step"' : ''} aria-label="Schritt ${i + 1}: ${s.kurz}${i > offen ? ', noch zu' : ''}"><i>${z.fertig[s.id] && i !== z.jetzt ? '✓' : i + 1}</i><span>${s.kurz}</span></button></li>`).join('');
  }
  function gehe(i, a = 0, oben = true) {
    const y = $('#s-verstehen').getBoundingClientRect().top + scrollY - 10, hoch = oben && scrollY > y;
    z.jetzt = i; z.aufgabe = a; sichern(); zeigen();
    if (hoch) { scrollTo({ top: y }); requestAnimationFrame(() => requestAnimationFrame(() => scrollTo({ top: y }))); } // die Bilder entstehen erst nach dem ersten Zeichnen
  }
  const insBild = (el) => { const r = el.getBoundingClientRect(); if (r.bottom > innerHeight) scrollBy({ top: r.bottom - innerHeight + 16, behavior: ruhig() ? 'auto' : 'smooth' }); };
  function zeigen() {
    wegZeigen();
    const s = T.schritte[z.jetzt] || T.schritte[0], a = s.aufgaben[z.aufgabe] || s.aufgaben[0], n = s.aufgaben.length, marke = `${s.id}-${z.aufgabe}`;
    const haupt = s.aufgaben.map((x, i) => i).filter((i) => !s.aufgaben[i].teil), ist = haupt.filter((i) => i <= z.aufgabe).length - 1; // Teile einer Aufgabe teilen sich einen Punkt
    const karte = $('#karte'); karte.innerHTML = '';
    const d = document.createElement('div'); d.className = `karte auf ${a.art || s.art || ''}`;
    d.innerHTML = `<div class="kopf${/^Erkunden \d/.test(a.kopf || s.kopf || '') ? ' benannt' : ''}"><b>${a.kopf || s.kopf || s.kurz}</b>${haupt.length > 1 ? `<span class="punkte" role="img" aria-label="Aufgabe ${ist + 1} von ${haupt.length}">${haupt.map((_, i) => `<span class="${i < ist ? 'war' : i === ist ? 'ist' : ''}"></span>`).join('')}</span>` : ''}${LEHRKRAFT ? '<button type="button" class="ohne">Überspringen ›</button>' : ''}</div>${a.titel ? `<h2>${a.titel}</h2>` : ""}<div class="text"></div><div class="root"></div><div class="melde" aria-live="polite"></div>`;
    karte.append(d);
    d.querySelector('.ohne')?.addEventListener('click', () => { if (z.aufgabe < n - 1) gehe(z.jetzt, z.aufgabe + 1); else if (z.jetzt < T.schritte.length - 1) gehe(z.jetzt + 1); else schluss(); });
    const melde = d.querySelector('.melde'); z.fehl[marke] = 0;
    const k = {
      root: d.querySelector('.root'), merk: z.merk, fehl: z.fehl, merke(n, v) { z.merk[n] = v; sichern(); },
      text(t) { d.querySelector('.text').innerHTML = `<p>${t}</p>`; }, vor(h) { d.insertAdjacentHTML('afterbegin', h); },
      still() { if (melde.dataset.noch) { melde.innerHTML = ''; delete melde.dataset.noch; } },
      noch(h, halb) { h = zusammen(h); if (!halb) z.fehl[marke]++; melde.dataset.noch = 1; melde.innerHTML = `<div class="rueck ${halb ? 'ja' : 'noch'} auf">${h}</div>`; insBild(melde); },
      geloest(h) { this.fertig(h, true); },
      // knopf: nur weitergehen, ohne Rückmeldung (h leer)
      fertig(h, geloest) {
        h = zusammen(h);
        delete melde.dataset.noch; sichern(); d.querySelector('.ohne')?.remove();
        const letzte = z.aufgabe >= n - 1;
        melde.innerHTML = `${h ? `<div class="rueck ${geloest ? 'geloest' : 'ja'} auf"><p>${geloest ? '<b>Lösung:</b> ' : ''}${h}</p></div>` : ''}<div class="knoepfe"><button type="button" data-w>${letzte && z.jetzt === T.schritte.length - 1 ? 'Abschließen' : 'Weiter'}</button></div>`;
        const w = melde.querySelector('[data-w]'); w.addEventListener('click', () => { letzte ? schrittFertig() : gehe(z.jetzt, z.aufgabe + 1); }); w.focus({ preventScroll: true }); if (h) insBild(w);
      },
    };
    a.baue(k); window.pilot = { k, z };
  }
  function schrittFertig() {
    const s = T.schritte[z.jetzt];
    z.fertig[s.id] = true;
    if (z.jetzt < T.schritte.length - 1) { z.offen = Math.max(z.offen, z.jetzt + 1); return gehe(z.jetzt + 1); }
    schluss();
  }
  function schluss() {
    z.jetzt = 0; z.aufgabe = 0; sichern(); wegZeigen();
    const s = typeof T.schluss === 'function' ? T.schluss(z) : T.schluss;
    $('#karte').innerHTML = `<div class="karte auf"><h2>${s.titel}</h2>${s.text}<div class="knoepfe">${s.knoepfe.map(([ziel, t], i) => `<button type="button" data-z="${ziel}" class="${i ? 'hell' : ''}">${t}</button>`).join('')}</div></div>`;
    $('#karte .knoepfe').addEventListener('click', (e) => { const b = e.target.closest('[data-z]'); if (b) location.hash = b.dataset.z; });
    if (scrollY > 200) scrollTo(0, 0);
  }
  $('#weg').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b && !b.disabled) gehe(Number(b.dataset.s)); });

  /* ---------- Üben ---------- */
  // Eintrag: { bild, titel, fragen, hilfen, ergebnis, ml, video }
  const auf = (t, h, art = '') => `<details class="loesung ${art}"><summary>${t}</summary><div>${h}</div></details>`;
  const kette = (hs, i = 0) => auf(`Hilfe ${i + 1}`, `<p>${hs[i]}</p>${hs[i + 1] ? kette(hs, i + 1) : ''}`); // die nächste Hilfe erscheint erst in der vorigen
  const eintrag = (e) => `<details><summary>${e.titel}</summary><div>${[].concat(e.bild).map((b) => blatt(b, e.titel)).join('')}${e.fragen ? auf('Fragen, die dir weiterhelfen', `<ul>${e.fragen.map((f) => `<li>${f}</li>`).join('')}</ul>`) : ''}${e.hilfen ? kette(e.hilfen) : ''}${e.video ? platz(e.video) : ''}${auf(e.ergebnis ? 'Ergebnis vergleichen' : 'Musterlösung vergleichen', `${e.ergebnis ? `<p>${e.ergebnis}</p>${auf('Musterlösung ansehen', musterloesung(e.ml, e.titel))}` : musterloesung(e.ml, e.titel)}`)}</div></details>`;
  const uebenZeigen = () => { $('#s-ueben').innerHTML = `<div class="stapel">${T.ueben.map((g) => `<h2>${g.titel}</h2>${g.text ? `<p>${g.text}</p>` : ''}${g.liste.map(eintrag).join('')}`).join('')}<p class="leise tipp">Tippe ein Bild an, um es zu vergrößern.</p></div>`; };

  /* ---------- Adresse: #teil oder #teil/ueben ---------- */
  function seite() {
    const [id, zweig] = location.hash.slice(1).split('/'); T = TEILE.find((t) => t.id === id) || null;
    const nurUeben = T && !T.schritte, u = T && (nurUeben || (zweig === 'ueben' && T.ueben));
    $('#s-uebersicht').hidden = !!T; $('#zurueck').hidden = !T; $('#s-ueben').hidden = !u; $('#s-verstehen').hidden = !T || u; $('#test').hidden = !T || u;
    $('h1').textContent = T ? T.titel : 'Bestand und Integral'; $('.serie').textContent = T ? 'Serie 10 · Bestand und Integral' : 'Serie 10';
    const nav = $('nav'); nav.hidden = !(T?.schritte && T.ueben);
    if (!nav.hidden) nav.innerHTML = [['', 'Verstehen'], ['/ueben', 'Üben']].map(([w, t]) => `<a href="#${T.id}${w}" ${!!w === !!u ? 'aria-current="page"' : ''}>${t}</a>`).join('');
    if (!T) uebersicht(); else if (u) uebenZeigen(); else { z = lies(T); zeigen(); }
    scrollTo(0, 0);
  }
  addEventListener('hashchange', seite);
  // Aufgabenbilder: antippen vergrößert, danach mit dem Finger verschieben
  document.addEventListener('click', (e) => {
    const b = e.target.closest('img.blatt'); if (!b) return;
    if (b.parentElement.classList.contains('lupe')) { b.parentElement.replaceWith(b); return; }
    if (b.clientWidth > 640) return;
    const l = document.createElement('div'); l.className = 'lupe'; b.replaceWith(l); l.append(b);
  });

  /* ---------- Nur zum Testen ---------- */
  const min = (s) => zahl(Math.round(s / 6) / 10);
  const zeitZeigen = () => { if (T?.schritte) $('#t-zeit').textContent = `Deine Zeit bisher: ${T.schritte.map((s) => `${s.kurz} ${min(z.zeit[s.id] || 0)} min`).join(', ')}. Zusammen ${min(T.schritte.reduce((x, s) => x + (z.zeit[s.id] || 0), 0))} min.`; };
  setInterval(() => { if (!T?.schritte || document.hidden || !document.hasFocus() || $('#s-verstehen').hidden) return; const id = T.schritte[z.jetzt].id; z.zeit[id] = (z.zeit[id] || 0) + 5; sichern(); if ($('#test').open) zeitZeigen(); }, 5000);
  $('#test').addEventListener('toggle', zeitZeigen);
  $('#t-auf').hidden = LEHRKRAFT;
  $('#t-auf').addEventListener('click', () => { z.offen = T.schritte.length - 1; sichern(); wegZeigen(); });
  $('#t-neu').addEventListener('click', () => { z = LEER(); sichern(); zeitZeigen(); gehe(0); });
  seite();
}
