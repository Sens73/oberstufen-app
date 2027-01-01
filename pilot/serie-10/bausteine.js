// Bausteine für alle Aufgaben: prüfen, auswählen, Kärtchen legen, Zahlen eintragen. Jeder Teil der Serie meldet sich in TEILE an.
// Regeln für Rückmeldungen: richtig = kurz bestätigen. 1. Fehler = nur die Folge oder eine Gegenfrage. 2. Fehler = größere Hilfe. 3. Fehler = „Lösung zeigen“.
'use strict';
const TEILE = [];
const SCHMAL = 480;
const breite = (el) => klemme(Math.round(el.clientWidth || 520), 280, 760);
// Zeichnet neu, wenn sich die Breite ändert
function passe(el, zeichne) { let w = 0; const beob = new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 4) { w = el.clientWidth; zeichne(); } }); beob.observe(el); }

/* ---------- Bausteine ---------- */
// Prüfen mit gestuften Hilfen. pruefe() liefert { ok, text } oder { halb, text } (stimmt, führt aber noch nicht zum Ziel). neu: Die Fehler zählen wieder von vorn.
function pruefen(k, { bereit = () => true, pruefe, hilfe = '', loese, wort = 'Prüfen' }) {
  let fehler = 0;
  const z = document.createElement('div'); z.className = 'knoepfe';
  z.innerHTML = `<button type="button" data-p>${wort}</button>`;
  k.root.append(z);
  const p = z.querySelector('[data-p]');
  const frisch = () => { p.disabled = !bereit(); };
  p.addEventListener('click', () => {
    const r = pruefe(fehler + 1);
    if (r.ok) { z.remove(); k.fertig(r.text || 'Richtig.'); return; }
    if (r.neu) { fehler = 0; z.querySelector('[data-l]')?.remove(); }
    if (r.halb) { k.noch(`<p>${r.text}</p>`, true); frisch(); return; }
    fehler++;
    const h = fehler >= 2 ? (typeof hilfe === 'function' ? hilfe() : hilfe) : '';
    k.noch(`<p>${r.text}</p>${h && h !== r.text ? `<p>${h}</p>` : ''}`);
    if (fehler >= 3 && !z.querySelector('[data-l]')) {
      const l = document.createElement('button'); l.type = 'button'; l.className = 'hell'; l.dataset.l = ''; l.textContent = 'Lösung zeigen'; z.append(l);
      l.addEventListener('click', () => { z.remove(); k.geloest(loese()); });
    }
    frisch();
  });
  frisch(); return { frisch, aendern() { k.still(); frisch(); } };
}
// Auswahl: antippen und prüfen in einem. ohneHilfe: Beim ersten Fehler kommt nur „stimmt noch nicht“ (Kurzcheck).
function auswahl(k, { wahl, ok, texte, quer = false, ohneHilfe = false, danach, richtig = 'Richtig.' }) {
  const d = document.createElement('div'); d.className = `wahl${quer ? ' quer' : ''}`;
  d.innerHTML = wahl.map((w, i) => `<button type="button" class="teil" data-i="${i}">${w}</button>`).join('');
  k.root.append(d); let fehler = 0;
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b || b.disabled) return;
    const i = Number(b.dataset.i);
    if (i === ok) { b.classList.add('gut'); for (const x of d.children) x.disabled = true; danach?.(); k.fertig(richtig); return; }
    b.classList.add('nein'); b.disabled = true; fehler++;
    k.noch(`<p>${ohneHilfe && fehler === 1 ? NOCH_NICHT : texte[i]}</p>`);
  });
}
const NOCH_NICHT = 'Das stimmt noch nicht.';
// Kärtchen in Lücken: ziehen oder antippen. muster: Text oder { art }, Unterlisten bleiben in einer Zeile zusammen.
// { hoch: [oben, unten] } stellt zwei Teile übereinander, { html } fügt Zeichen ein (Text oder Funktion der festen Lücken).
// pruefe() darf fest: [Nummern] liefern, diese Lücken bleiben richtig liegen. bereit(inhalt, fest) sagt, wann geprüft werden kann.
// vorrat: [{ art, werte }], ein Wert darf [Wert, Schreibweise] sein. Jedes Kärtchen darf mehrfach benutzt werden und passt nur in Lücken seiner Art.
const ARTEN = { aus: 'einen Term', zahl: 'eine Zahl', einheit: 'eine Einheit', zeichen: 'ein Rechenzeichen', wort: 'einen Satzteil', tempo: 'einen Satzteil', baustein: 'einen Textbaustein' };
function kaertchen(k, { muster, vorrat, pruefe, loese, geaendert, ...rest }) {
  const arten = []; const sammle = (m) => m.forEach((x) => { if (Array.isArray(x)) sammle(x); else if (x.hoch) sammle(x.hoch); else if (x.art) arten.push(x.art); }); sammle(muster);
  const schau = {}; vorrat.forEach((g) => g.werte.forEach((w) => { if (Array.isArray(w)) schau[w[0]] = w[1]; }));
  const inhalt = arten.map(() => null); let nein = new Set(), zu = false; const fest = new Set();
  const d = document.createElement('div'); d.innerHTML = '<div class="term"></div><div class="vorrat"></div>'; k.root.append(d);
  const [r, v] = d.children;
  if (arten.includes('wort') || rest.satz) r.classList.add('satz'); if (rest.klasse) r.classList.add(rest.klasse);
  v.innerHTML = vorrat.map((g) => `<div>${g.werte.map((x) => (Array.isArray(x) ? x : [x, x])).map(([w, h]) => `<button type="button" class="karte-teil ${g.art}" data-art="${g.art}" data-wert="${w}">${h}</button>`).join('')}</div>`).join('');
  const zeichne = () => {
    let n = 0;
    const teil = (x) => { if (Array.isArray(x)) return `<span class="zusammen">${x.map(teil).join('')}</span>`; if (x.hoch) return `<span class="grenzen">${x.hoch.map(teil).join('')}</span>`; if (x.html) return typeof x.html === 'function' ? x.html(zu ? new Set(arten.keys()) : fest) : x.html; if (!x.art) return `<span>${x}</span>`;
      const i = n++, w = inhalt[i], da = zu || fest.has(i); return `<button type="button" class="luecke ${x.art} ${w != null ? 'voll' : ''} ${nein.has(i) ? 'nein' : ''} ${da ? 'gut' : ''}" data-f="${i}" ${da ? 'disabled' : ''} aria-label="Lücke für ${ARTEN[x.art]}${w != null ? `: ${w}${nein.has(i) ? ', passt noch nicht' : ''}. Antippen leert sie.` : ', leer'}">${w != null ? schau[w] ?? w : ''}</button>`; };
    r.innerHTML = muster.map(teil).join('');
    for (const x of v.querySelectorAll('.karte-teil')) x.classList.toggle('benutzt', inhalt.some((w, i) => w === x.dataset.wert && arten[i] === x.dataset.art));
  };
  const legen = (i, wert) => { inhalt[i] = wert; nein.delete(i); zeichne(); p.aendern(); geaendert?.(); };
  const frei = (art) => { const f = arten.map((a, i) => (a === art && !fest.has(i) && r.querySelector(`[data-f="${i}"]`).offsetWidth ? i : -1)).filter((i) => i >= 0); const reihe = rest.reihe && f.find((i) => nein.has(i)), da = reihe != null && rest.reihe ? f.filter((i) => Math.floor(i / rest.reihe) === Math.floor(reihe / rest.reihe)) : f; // erst die Reihe mit dem Fehler ausbessern
    return da.find((i) => inhalt[i] == null) ?? f.find((i) => nein.has(i)) ?? (f.length === 1 ? f[0] : -1); };
  const schliesse = () => { zu = true; nein = new Set(); zeichne(); v.hidden = true; };
  const p = pruefen(k, { ...rest, bereit: () => (rest.bereit ? rest.bereit(inhalt, fest) : inhalt.every((x) => x != null)),
    pruefe: (n) => { const e = pruefe([...inhalt], n); nein = new Set(e.nein || []); (e.fest || []).forEach((i) => fest.add(i)); if (e.ok) schliesse(); else zeichne(); return e; },
    loese: () => { const e = loese(); e.werte.forEach((w, i) => { inhalt[i] = w; }); schliesse(); return e.text; } });
  // Ziehen: ab 6 Pixeln Weg, sonst zählt es als Antippen
  let zug = null, gezogen = false;
  const nah = (x, y, art) => { let best = null, weit = 46; for (const l of r.querySelectorAll(`.luecke.${art}:not(:disabled)`)) { const q = l.getBoundingClientRect(); if (!q.width) continue; const dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom), e = Math.hypot(dx, dy); if (e < weit) { weit = e; best = l; } } return best; };
  d.addEventListener('pointerdown', (e) => {
    gezogen = false; if (zu || e.button) return; const b = e.target.closest('.karte-teil, .luecke.voll'); if (!b) return;
    const von = b.dataset.f != null ? Number(b.dataset.f) : null;
    zug = { b, von, art: von != null ? arten[von] : b.dataset.art, wert: von != null ? inhalt[von] : b.dataset.wert, x: e.clientX, y: e.clientY, bild: null, id: e.pointerId };
  });
  const bewege = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.bild) {
      if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 6) return;
      const q = zug.b.getBoundingClientRect(); zug.dx = zug.x - q.left; zug.dy = zug.y - q.top; gezogen = true;
      zug.bild = document.createElement('div'); zug.bild.className = `karte-teil fliegt ${zug.art}`; zug.bild.innerHTML = schau[zug.wert] ?? zug.wert; zug.bild.style.width = `${q.width}px`; zug.bild.style.height = `${q.height}px`; document.body.append(zug.bild);
      r.querySelectorAll(`.luecke.${zug.art}`).forEach((l) => l.classList.add('ziel')); zug.b.classList.add('unterwegs');
    }
    e.preventDefault(); zug.bild.style.transform = `translate(${e.clientX - zug.dx}px, ${e.clientY - zug.dy}px) rotate(-2deg)`;
    const l = nah(e.clientX, e.clientY, zug.art); r.querySelectorAll('.luecke').forEach((x) => x.classList.toggle('drueber', x === l));
  };
  const ende = (e) => {
    if (!zug || e.pointerId !== zug.id) return; const y = zug; zug = null; if (!y.bild) return;
    y.bild.remove(); y.b.classList.remove('unterwegs'); const l = e.type === 'pointerup' ? nah(e.clientX, e.clientY, y.art) : null;
    if (y.von != null && e.type === 'pointerup') { inhalt[y.von] = null; nein.delete(y.von); }
    if (l) legen(Number(l.dataset.f), y.wert); else { zeichne(); p.aendern(); if (y.von != null) geaendert?.(); }
    setTimeout(() => { gezogen = false; }, 0);
  };
  const los = new AbortController(), mit = { signal: los.signal };
  addEventListener('pointermove', (e) => { if (!d.isConnected) return los.abort(); bewege(e); }, mit); addEventListener('pointerup', ende, mit); addEventListener('pointercancel', ende, mit);
  d.addEventListener('click', (e) => {
    if (gezogen || zu) return;
    const t = e.target.closest('.karte-teil'), f = e.target.closest('.luecke');
    if (t) { const i = frei(t.dataset.art); if (i >= 0) legen(i, t.dataset.wert); }
    else if (f && inhalt[f.dataset.f] != null) legen(Number(f.dataset.f), null);
  });
  zeichne();
}
const KARTEN_TEXT = 'Ziehe die Kärtchen in die Lücken oder tippe sie an.';
// Eine Zahl eintragen: „Nach ▭ Stunden.“
function zahlFeld(k, { vor, nach, name, minus, ...rest }) {
  const e = document.createElement('div'); e.className = 'eingabe'; e.innerHTML = `<label>${vor} <input inputmode="${minus ? 'text' : 'decimal'}" autocomplete="off" aria-label="${name}"> ${nach}</label>`; k.root.append(e);
  const x = e.querySelector('input');
  const p = pruefen(k, { ...rest, bereit: () => x.value.trim(), pruefe(n) { const w = zahlAus(x.value), r = Number.isNaN(w) ? { ok: false, text: 'Trage eine Zahl ein.' } : rest.pruefe(w, n); x.className = r.ok ? 'gut' : 'nein'; x.disabled = !!r.ok; return r; },
    loese() { const r = rest.loese(); x.value = zahl(r.wert); x.className = 'gut'; x.disabled = true; return r.text; } });
  x.addEventListener('input', () => { x.className = ''; p.aendern(); });
  x.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') k.root.querySelector('[data-p]:not(:disabled)')?.click(); });
}
const zahlAus = (s) => { const t = s.trim().replace(/\s/g, '').replaceAll(',', '.').replace('−', '-'), b = /^(-?\d+(?:\.\d+)?)\/(\d+)$/.exec(t); return b && Number(b[2]) ? b[1] / b[2] : /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
// Mehrere Zahlen auf einmal: felder: [{ vor, nach, name }]. pruefe(w, n) liefert zusätzlich nein: Nummern der falschen Felder.
function felder(k, { felder: f, ...rest }) {
  const e = document.createElement('div'); e.className = 'eingabe'; e.innerHTML = f.map((x) => `<label>${x.vor} <input inputmode="${x.minus ? 'text' : 'decimal'}" autocomplete="off" aria-label="${x.name}"> ${x.nach || ''}</label>`).join(''); k.root.append(e);
  const xs = [...e.querySelectorAll('input')], fest = () => xs.forEach((x) => { x.className = 'gut'; x.disabled = true; });
  const p = pruefen(k, { ...rest, bereit: () => xs.every((x) => x.value.trim()), pruefe(n) {
    const w = xs.map((x) => zahlAus(x.value)), leer = w.map((v, i) => (Number.isNaN(v) ? i : -1)).filter((i) => i >= 0), r = leer.length ? { ok: false, text: 'Trage in jedes Feld eine Zahl ein.', nein: leer } : rest.pruefe(w, n);
    if (r.ok) fest(); else xs.forEach((x, i) => { x.className = r.halb ? '' : (r.nein || xs.map((_, j) => j)).includes(i) ? 'nein' : 'gut'; });
    return r;
  }, loese() { const r = rest.loese(); r.werte.forEach((v, i) => { xs[i].value = typeof v === 'string' ? v : zahl(v); }); fest(); return r.text; } });
  e.addEventListener('input', (ev) => { ev.target.className = ''; p.aendern(); });
  e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') k.root.querySelector('[data-p]:not(:disabled)')?.click(); });
}
const szene = (k, zwei = true) => { const d = document.createElement('div'); d.className = `szene${zwei ? ' zwei' : ''}`; d.innerHTML = `<div class="graph"></div>${zwei ? '<div class="becken"></div>' : ''}`; k.root.append(d); return [d.children[0], d.children[1]]; };
const GRAU = { farbe: 'var(--marke)', griff: false };

// Gesprochene Videos: YouTube, nicht gelistet, eingebettet wie in den übrigen Serien (kurs/werkzeug.js). Fehlt eines, steht der Platzhalter da.
const VIDEOS = {
  'Video 0': { id: 'QENawoEXfKY', titel: 'Einstieg: Von der Änderung zum Bestand' },
  'Video 1.1': { id: 'uoePBtgRsMw', titel: 'Video zu Beispiel 1.1: Follower' },
  'Video 1.2': { id: 'h_WfOdIGb1Y', titel: 'Video zu Beispiel 1.2: Fahrradfahrt' },
  'Video 2.1': { id: 'v5jV0KEW3wI', titel: 'Video zu Beispiel 2.1: Fläche unter der Normalparabel' },
  'Video 2.2': { id: 'jV496ruBX10', titel: 'Video zu Beispiel 2.2: Unendlich viele Rechtecke' },
};
const video = (t) => `<figure class="yt"><figcaption>${VIDEOS[t].titel}</figcaption><div><iframe src="https://www.youtube-nocookie.com/embed/${VIDEOS[t].id}?rel=0" title="${VIDEOS[t].titel}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div></figure>`;
const platz = (t) => VIDEOS[t] ? video(t) : `<div class="platz"><svg viewBox="0 0 34 24" aria-hidden="true"><rect width="34" height="24" rx="6" fill="var(--orange)"/><path d="M13 6l10 6l-10 6Z" fill="#fff"/></svg><span><b>${t}</b> kommt hierher, sobald es aufgenommen ist.</span></div>`;
const breitGenug = () => matchMedia('(min-width: 640px)').matches;

/* ---------- Aufgabenblätter und Musterlösungen aus der Serie ---------- */
const BILD_STAND = '311226'; // bei neuen Bildern erhöhen, sonst zeigt der Browser noch alte
const blatt = (n, alt, w = MASSE[n]) => `<img class="blatt" loading="lazy" src="bild/${n}.png?v=${BILD_STAND}" alt="${alt}"${w ? ` width="${w[0]}" height="${w[1]}"` : ''}>`;
// Musterlösung Teil für Teil: Wer nur a) vergleichen will, sieht b) noch nicht.
function musterloesung(n, titel, offen = false) {
  const gruppen = []; for (const [b, teile, w, h] of ML[n]) { const bild = blatt(b, `Musterlösung zu ${titel}${teile ? ` ${teile.replace(/<[^>]*>/g, '')}` : ''}`, [w, h]); if (teile || !gruppen.length) gruppen.push([teile, bild]); else gruppen.at(-1)[1] += bild; }
  const benannt = gruppen.filter((g) => g[0]).length;
  return gruppen.map(([t, b]) => (benannt < 2 || !t ? b : `<details class="loesung teil-l" ${offen ? 'open' : ''}><summary>${t.startsWith('Zu ') ? t : t.length > 2 ? `Teile ${t.match(/../g).join(' und ')}` : `Teil ${t}`}</summary><div>${b}</div></details>`)).join('');
}
// Beispiel auf Papier, überall in dieser Reihenfolge (Andreas 29.12.2026): eigene Lösung mit Ergebnisfeldern, Video, Musterlösung. Nichts ist gesperrt, nichts klappt von selbst auf.
// pruefe(w) liefert { ok } oder { nein, text }; ohne text gilt hilfe. einzeln: Auch einzelne Felder lassen sich prüfen, leere (NaN) werden nicht bewertet. neueZeile: Das Feld beginnt eine neue Zeile.
function papier(k, { bild, alt, ml, video, danach = 'Vergleiche jetzt deinen ganzen Weg mit der Musterlösung.', felder: f, einzeln = false, pruefe, hilfe = '' }) {
  const da = !!VIDEOS[video];
  k.root.insertAdjacentHTML('beforeend', `${[].concat(bild).map((b) => blatt(b, alt)).join('')}<p class="ergebnisse">Deine Ergebnisse</p>
    <div class="eingabe">${f.map((x) => `${x.neueZeile ? '<span class="umbruch"></span>' : ''}<label>${x.vor} <input inputmode="${x.minus ? 'text' : 'decimal'}" autocomplete="off" aria-label="${x.name}"> ${x.nach || ''}</label>`).join('')}</div>
    <div class="knoepfe"><button type="button" data-p disabled>Prüfen</button></div><div class="antwort" aria-live="polite"></div>
    ${video ? (da ? `<details class="loesung klapp"><summary>${video}</summary><div>${platz(video)}</div></details>` : platz(video)) : ''}<details class="loesung klapp"><summary>Musterlösung</summary><div>${musterloesung(ml, alt.split(':')[0])}</div></details>`);
  const xs = [...k.root.querySelectorAll('.eingabe input')], p = k.root.querySelector('[data-p]'), antwort = k.root.querySelector('.antwort'); let fehler = 0;
  const frisch = () => { const voll = xs.filter((x) => x.value.trim()).length; p.disabled = !(einzeln ? voll : voll === xs.length); };
  const sage = (h, gut) => { antwort.innerHTML = `<div class="rueck ${gut ? 'ja' : 'noch'} auf"><p>${h}</p></div>`; };
  p.addEventListener('click', () => {
    const w = xs.map((x) => zahlAus(x.value)), leer = xs.map((x) => !x.value.trim()), keine = w.map((v, i) => (Number.isNaN(v) && !leer[i] ? i : -1)).filter((i) => i >= 0);
    const r = keine.length ? { nein: keine, text: 'Trage hier eine Zahl ein.' } : pruefe(w), nein = (r.nein || []).filter((i) => !leer[i]);
    xs.forEach((x, i) => { x.className = leer[i] ? '' : nein.includes(i) ? 'nein' : 'gut'; });
    if (!nein.length) { fehler = 0; return leer.includes(true) ? sage('Das stimmt schon.', true) : sage(`Stimmt. ${da ? 'Schau dir jetzt das Video an.' : danach}`, true); }
    if (!keine.length) fehler++;
    sage(`${r.text || hilfe}${fehler >= 3 && !keine.length ? `</p><p>${da ? 'Im Video' : 'In der Musterlösung'} siehst du den ganzen Weg.` : ''}`);
  });
  k.root.addEventListener('input', (e) => { if (!xs.includes(e.target)) return; e.target.className = ''; antwort.innerHTML = ''; frisch(); });
  k.root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && xs.includes(e.target) && !p.disabled) p.click(); });
  k.fertig('');
}
const gleich = (w, soll, tol = .006) => soll.map((x, i) => (Math.abs(w[i] - x) <= (Array.isArray(tol) ? tol[i] : tol) ? -1 : i)).filter((i) => i >= 0); // Nummern der falschen Felder
const bruch = (z, n) => `<span class="bruch"><span>${z}</span><span>${n}</span></span>`;

// Wissenskasten als Bild aus der Übungsserie, Tippen öffnet die Großansicht
const kasten = (n, alt, [w, h]) => `<a class="m-blatt-link kasten" href="bild/${n}.png?v=${BILD_STAND}"><img src="bild/${n}.png?v=${BILD_STAND}" alt="${alt}" width="${w}" height="${h}"></a>`;
