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
// { hoch: [oben, …, unten] } stellt Teile übereinander, { html } fügt Zeichen ein (Text oder Funktion der festen Lücken).
// pruefe() darf fest: [Nummern] liefern, diese Lücken bleiben richtig liegen. bereit(inhalt, fest) sagt, wann geprüft werden kann.
// vorrat: [{ art, werte }], ein Wert darf [Wert, Schreibweise] sein. Jedes Kärtchen darf mehrfach benutzt werden und passt nur in Lücken seiner Art. Benutzte werden blass, außer mit mehrfach: true.
const ARTEN = { aus: 'einen Term', zahl: 'eine Zahl', einheit: 'eine Einheit', zeichen: 'ein Rechenzeichen', wort: 'einen Satzteil', tempo: 'einen Satzteil', ballon: 'den Ballon', hoehe: 'den Graphen der Höhe' };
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
    for (const x of v.querySelectorAll('.karte-teil')) x.classList.toggle('benutzt', !rest.mehrfach && inhalt.some((w, i) => w === x.dataset.wert && arten[i] === x.dataset.art));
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
      zug.bild = document.createElement('div'); zug.bild.className = `karte-teil fliegt ${zug.art}`; zug.bild.innerHTML = `<span>${schau[zug.wert] ?? zug.wert}</span>`; zug.bild.style.width = `${q.width}px`; zug.bild.style.height = `${q.height}px`; zug.bild.style.font = getComputedStyle(zug.b).font; document.body.append(zug.bild);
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
// Eine Zahl eintragen: „Nach ▭ Stunden.“ tausender: 9.400 zählt als 9400
function zahlFeld(k, { vor, nach, name, minus, satz, ...rest }) {
  const e = document.createElement('div'); e.className = satz ? 'eingabe satz' : 'eingabe'; e.innerHTML = `<label>${vor} <input inputmode="${minus ? 'text' : 'decimal'}" autocomplete="off" aria-label="${name}"> ${nach}</label>`; k.root.append(e);
  const x = e.querySelector('input');
  const p = pruefen(k, { ...rest, bereit: () => x.value.trim(), pruefe(n) { const w = zahlAus(rest.tausender ? x.value.replace(/\.(?=\d{3}(?!\d))/g, '') : x.value), r = Number.isNaN(w) ? { ok: false, text: 'Trage eine Zahl ein.' } : rest.pruefe(w, n); x.className = r.ok ? 'gut' : r.halb ? '' : 'nein'; x.disabled = !!r.ok; return r; },
    loese() { const r = rest.loese(); x.value = zahl(r.wert); x.className = 'gut'; x.disabled = true; return r.text; } });
  x.addEventListener('input', () => { x.className = ''; p.aendern(); });
  x.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') k.root.querySelector('[data-p]:not(:disabled)')?.click(); });
}
const zahlAus = (s) => { const t = s.trim().replace(/\s/g, '').replaceAll(',', '.').replace('−', '-'), b = /^(-?\d+(?:\.\d+)?)\/(\d+)$/.exec(t); return b && Number(b[2]) ? b[1] / b[2] : /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
// Mehrere Zahlen auf einmal: felder: [{ vor, nach, name }]. pruefe(w, n) liefert zusätzlich nein: Nummern der falschen Felder.
function felder(k, { felder: f, ...rest }) {
  const e = document.createElement('div'); e.className = 'eingabe'; e.innerHTML = f.map((x) => `<label>${x.vor} <input inputmode="${x.minus ? 'text' : 'decimal'}" autocomplete="off" aria-label="${x.name}"> ${x.nach || ''}</label>`).join(' '); k.root.append(e);
  const xs = [...e.querySelectorAll('input')], fest = () => xs.forEach((x) => { x.className = 'gut'; x.disabled = true; });
  const p = pruefen(k, { ...rest, bereit: () => xs.every((x) => x.value.trim()), pruefe(n) {
    const w = xs.map((x) => zahlAus(x.value)), leer = w.map((v, i) => (Number.isNaN(v) ? i : -1)).filter((i) => i >= 0), r = leer.length ? { ok: false, text: 'Trage in jedes Feld eine Zahl ein.', nein: leer, ohne: true } : rest.pruefe(w, n);
    if (r.ok) fest(); else xs.forEach((x, i) => { x.className = r.halb ? '' : (r.nein || xs.map((_, j) => j)).includes(i) ? 'nein' : r.ohne ? '' : 'gut'; });
    return r;
  }, loese() { const r = rest.loese(); r.werte.forEach((v, i) => { xs[i].value = typeof v === 'string' ? v : zahl(v); }); fest(); return r.text; } });
  e.addEventListener('input', (ev) => { ev.target.className = ''; p.aendern(); });
  e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') k.root.querySelector('[data-p]:not(:disabled)')?.click(); });
}
// h, offen und abschnitte dürfen sich ändern (danach zeichne aufrufen). In schmalen Abschnitten steht nur die Zahl der zuletzt bewegten Strecke, sonst überlappen sie
// Waagerechte Strecken über den Abschnitten, senkrecht ziehbar, dazu der Graph von f. offen: Nummern der ziehbaren Strecken, null = noch nicht gesetzt
// gesetzt: Nummern der schon bewegten Strecken, erst dann steht die Zahl daran. tippe(i): Rechteck angetippt, benutzt(i): steht schon im Term
function streckenZiehen(g, { h, offen, bewegt, gesetzt = new Set(), tippe, benutzt = () => false, seiten = false, abschnitte, sys, f, schritt = .1, grenzen: [min, max] = [0, 7], flach = 1.5 }) {
  let fest = false, rot = -1, letzte = -1, zieht = null, mehr = () => '', hinten = () => '', nackt = false; const ende = abschnitte.at(-1)[1], jede = Math.round(1 / schritt);
  // seiten: gestrichelte Seiten der Rechtecke, je Grenze nur eine Linie von der Achse bis zur höheren Strecke
  const rand = (s, da) => { if (!seiten) return ''; const m = new Map(); for (const [v, i] of da) for (const x of abschnitte[i]) { const r = m.get(x) || [0, 0]; m.set(x, [Math.min(r[0], v), Math.max(r[1], v)]); }
    return [...m].flatMap(([x, r]) => r.filter((v) => v).map((v) => `<path d="M${s.X(x)} ${s.Y(0)}V${s.Y(v)}" stroke="var(--blau)" stroke-width="1.6" stroke-dasharray="5 4"/>`)).join(''); };
  const zeichne = () => {
    const s = sys(g), da = nackt ? [] : h.map((v, i) => [v, i]).filter(([v]) => v != null);
    g.innerHTML = rahmen(s, `${hinten(s)}${da.map(([v, i]) => rechteck(s, ...abschnitte[i], v, i === rot ? 'fill="var(--gold-soft)" fill-opacity=".8" stroke="#c9a02e" stroke-width="2"' : v < 0 ? 'fill="url(#weg-muster)"' : 'fill="var(--blau)" fill-opacity=".14"') + (benutzt(i) ? rechteck(s, ...abschnitte[i], v, 'fill="var(--blau)" fill-opacity=".16" stroke="var(--blau)" stroke-width="1.6"') : '')).join('')}${rand(s, da)}${graph(f, 0, ende, s)}${s.vorn}${da.map(([v, i]) => { const [a, b] = abschnitte[i], m = (s.X(a) + s.X(b)) / 2, y = s.Y(v), zu = fest || !offen.includes(i);
      return `<g ${zu ? '' : `class="griff hoch" data-g="${i}" tabindex="0" role="slider" aria-orientation="vertical" aria-label="Höhe von ${a} bis ${b}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${v}" aria-valuetext="${zahl(v)}"`}>${zu ? '' : `<rect x="${s.X(a)}" y="${y - 24}" width="${s.X(b) - s.X(a)}" height="48" fill="transparent"/>`}<path d="M${s.X(a)} ${y}H${s.X(b)}" stroke="var(--blau)" stroke-width="4" stroke-linecap="round"/>${zu ? '' : `<circle class="ring" cx="${m}" cy="${y}" r="9" fill="#fff" stroke="var(--blau)" stroke-width="3"/>`}<text x="${m}" y="${y + (v >= 0 && v <= flach ? -15 : 27)}" text-anchor="middle" font-size="15" font-weight="600" fill="var(--blau)" paint-order="stroke" stroke="#fff" stroke-width="4">${!(zu || gesetzt.has(i) || i === rot || benutzt(i)) || (s.X(b) - s.X(a) < 40 && i !== letzte) ? '' : zahl(v)}</text></g>`; }).join('')}${mehr(s)}`);
  };
  const setze = (i, v) => { v = klemme(Math.round(v * jede) / jede, min, max); if (v === h[i]) return; h[i] = v; rot = -1; letzte = i; gesetzt.add(i); zeichne(); bewegt(); };
  const hoehe = (e) => { const r = g.querySelector('svg').getBoundingClientRect(), s = sys(g); return (s.Y(0) - (e.clientY - r.top) * s.H / r.height) / (s.Y(0) - s.Y(1)); };
  // Antippen und Ziehen unterscheiden: gezogen wird erst ab 4 Pixeln
  let tipp = null; const nimm = (i) => { if (!tippe) return; letzte = i; tippe(i); };
  g.addEventListener('pointerdown', (e) => { if (fest || !e.target.closest('svg')) return; tipp = [e.clientX, e.clientY]; const q = e.target.closest('[data-g]'); if (!q) return; zieht = { i: Number(q.dataset.g), los: false }; g.setPointerCapture(e.pointerId); e.preventDefault(); });
  g.addEventListener('pointermove', (e) => { if (tipp && Math.hypot(e.clientX - tipp[0], e.clientY - tipp[1]) >= 4) tipp = null; if (!zieht || tipp) return; if (!zieht.los) { zieht.los = true; zieht.d = hoehe(e) - h[zieht.i]; } setze(zieht.i, hoehe(e) - zieht.d); });
  g.addEventListener('pointerup', (e) => { zieht = null; if (!tipp || fest) return; tipp = null; const r = g.querySelector('svg').getBoundingClientRect(), s = sys(g), x = (e.clientX - r.left) * s.W / r.width, i = abschnitte.findIndex(([a, b]) => x >= s.X(a) && x < s.X(b)); if (i >= 0) nimm(i); });
  g.addEventListener('pointercancel', () => { zieht = tipp = null; });
  g.addEventListener('keydown', (e) => { const q = e.target.closest('[data-g]'); if (fest || !q || !tippe || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); nimm(Number(q.dataset.g)); g.querySelector(`[data-g="${q.dataset.g}"]`).focus(); });
  g.addEventListener('keydown', (e) => { const q = e.target.closest('[data-g]'), d = { ArrowUp: schritt, ArrowRight: schritt, ArrowDown: -schritt, ArrowLeft: -schritt }[e.key]; if (fest || !q || !d) return; e.preventDefault(); const i = Number(q.dataset.g); setze(i, h[i] + d); g.querySelector(`[data-g="${i}"]`).focus(); });
  passe(g, zeichne);
  return { zeichne, zeige(i) { rot = i; zeichne(); }, fest(ja) { fest = ja; rot = -1; zeichne(); }, mehr(q) { mehr = q; zeichne(); }, hinten(q) { hinten = q; zeichne(); }, nurGraph() { nackt = true; zeichne(); } };
}
// Rechner (Andreas 01.01.2027: kein Blatt, kein Taschenrechner nötig). Er nimmt nur das Ausrechnen ab: Welche Rechtecke, welche Breite, welche Klammern entscheidet der Schüler.
// h: Höhen; sie stehen als Verweis im Term und ändern sich mit, wenn eine Strecke verschoben wird. ziele: [Beschriftung, Eingabefeld]
// zu: zuerst eingeklappt; der Knopf oder das Antippen eines Rechtecks öffnet ihn
function rechner(wurzel, { h, ziele, geaendert, zu = false }) {
  const d = document.createElement('div'); d.className = 'rechner';
  const TASTEN = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', ',', '+', '−', '·', ':', '(', ')', '⌫', 'Alles löschen'], NAME = { '−': 'minus', '·': 'mal', ':': 'geteilt durch', '⌫': 'letztes Zeichen löschen', ',': 'Komma' };
  d.innerHTML = `<p>Tippe ein Rechteck an, dann steht seine Höhe im Term.</p><div class="rterm" tabindex="0" role="group" aria-label="Term"><span></span><b aria-live="polite"></b></div><div class="tasten">${TASTEN.map((t) => `<button type="button" data-t="${t}"${NAME[t] ? ` aria-label="${NAME[t]}"` : ''}>${t}</button>`).join('')}</div><div class="ziele"><span>Ergebnis eintragen:</span>${ziele.map(([t], i) => `<button type="button" data-ziel="${i}">${t}</button>`).join('')}</div>`; wurzel.append(d);
  const klapp = zu ? document.createElement('button') : null, offen = (ja) => { if (!klapp) return; d.classList.toggle('zu', !ja); klapp.setAttribute('aria-expanded', ja); klapp.textContent = ja ? 'Rechner schließen' : 'Rechner öffnen'; };
  if (klapp) { klapp.type = 'button'; klapp.className = 'klapp'; d.prepend(klapp); klapp.addEventListener('click', () => offen(d.classList.contains('zu'))); offen(false); }
  let q = []; const hoch = (x) => typeof x === 'number', ziffer = (x) => /^[\d,]$/.test(x), op = (x) => /^[+−·:]$/.test(x), wertig = (x) => x != null && (hoch(x) || ziffer(x) || x === ')');
  // Offene Klammern und ein Rechenzeichen am Ende stören nicht: gerechnet wird mit dem Teil davor
  const wert = () => {
    const r = q.slice(); while (r.length && !wertig(r.at(-1))) r.pop(); let p = 0;
    const atom = () => { if (r[p] === '−') { p++; return -atom(); } if (r[p] === '(') { p++; const v = summe(); if (r[p] === ')') p++; return v; } if (hoch(r[p])) return h[r[p++]]; let t = ''; while (p < r.length && ziffer(r[p])) t += r[p++]; return t ? Number(t.replace(',', '.')) : NaN; };
    const punkt = () => { let v = atom(); while (r[p] === '·' || r[p] === ':') v = r[p++] === '·' ? v * atom() : v / atom(); return v; };
    const summe = () => { let v = punkt(); while (r[p] === '+' || r[p] === '−') v = r[p++] === '+' ? v + punkt() : v - punkt(); return v; };
    const v = r.length ? summe() : NaN; return p === r.length && Number.isFinite(v) ? v : NaN;
  };
  const schoen = (v) => zahl(v).replace(/^(−?\d+)(\d{3})(?=,|$)/, '$1\u00a0$2');
  const zeig = () => {
    const v = wert(); d.querySelector('.rterm span').innerHTML = q.length ? q.map((x) => (hoch(x) ? `<i>${h[x] < 0 ? `(${zahl(h[x])})` : zahl(h[x])}</i>` : op(x) ? ` ${x} ` : x)).join('') : '';
    d.querySelector('.rterm b').textContent = Number.isNaN(v) ? '' : ` ${Math.abs(v - Math.round(v * 100) / 100) < 1e-9 ? '=' : '≈'} ${schoen(v)}`;
    for (const b of d.querySelectorAll('[data-ziel]')) b.disabled = Number.isNaN(v);
  };
  const dazu = (x) => {
    const l = q.at(-1);
    if (x === '⌫') q.pop(); else if (x === 'Alles löschen') q = [];
    else if (hoch(x)) { if (wertig(l)) q.push('+'); q.push(x); }
    else if (ziffer(x)) { if (hoch(l) || l === ')') q.push('·'); if (x === ',') { let i = q.length; while (i && ziffer(q[i - 1]) && q[i - 1] !== ',') i--; if (q[i - 1] === ',' || !ziffer(q.at(-1) ?? '')) return; } q.push(x); }
    else if (x === '(') { if (wertig(l)) q.push('·'); q.push(x); }
    else if (x === ')') { if (!wertig(l) || q.filter((y) => y === '(').length <= q.filter((y) => y === ')').length) return; q.push(x); }
    else { if (!wertig(l) && !(x === '−' && (l == null || l === '('))) { if (!op(l ?? '') || q.length < 2 || q.at(-2) === '(') return; q.pop(); } q.push(x); }
    zeig(); geaendert();
  };
  d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b === klapp) return; if (b.dataset.t) return dazu(b.dataset.t); const v = wert(), x = ziele[Number(b.dataset.ziel)][1]; if (Number.isNaN(v) || x.disabled) return; x.value = schoen(v); x.dispatchEvent(new Event('input', { bubbles: true })); });
  d.addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const x = { '.': ',', '-': '−', '*': '·', '/': ':', Backspace: '⌫' }[e.key] || e.key; if (x.length !== 1 || !TASTEN.includes(x)) return; e.preventDefault(); dazu(x); });
  zeig();
  return { hoehe(i) { offen(true); dazu(i); }, zeig, hat: (i) => q.includes(i), leere() { q = []; zeig(); }, weg() { q = []; d.remove(); } };
}
// Klammern vergessen: nur der erste oder nur der letzte Summand wurde mit der Breite multipliziert
const ohneKlammer = (w, hs, b, d) => { const s = hs.reduce((x, y) => x + y, 0); return hs.length > 1 && [hs[0], hs.at(-1)].some((x) => Math.abs(w - (s - x + b * x)) < d); };
// Rückmeldungen in Stufen (Andreas 01.01.2027, im Sinne von Polya): je Fehlerart 1. nur dass etwas nicht stimmt, 2. wohin man schauen soll, 3. der deutliche Hinweis.
// Bekannter Denkfehler: beginnt mit GEDANKE. Nicht erkennbarer Rechenweg: beginnt mit „Wie hast du gerechnet?“. ab: Stufe, mit der diese Antwort frühestens beginnt.
const GEDANKE = 'Du hast noch einen Gedankenfehler.';
const KLAMMER = [GEDANKE, 'Schau dir deinen Term noch einmal genau an. Was wird zuerst gerechnet?', 'Punktrechnung geht vor Strichrechnung. Welche Höhen sollen mit der Breite multipliziert werden?'];
const gestuft = () => { const z = {}; return (art, texte, ab = 1) => { z[art] = Math.max((z[art] || 0) + 1, ab); return texte[Math.min(z[art], texte.length) - 1]; }; };
const szene = (k, zwei = true) => { const d = document.createElement('div'); d.className = `szene${zwei ? ' zwei' : ''}`; d.innerHTML = `<div class="graph"></div>${zwei ? '<div class="becken"></div>' : ''}`; k.root.append(d); return [d.children[0], d.children[1]]; };
const GRAU = { farbe: 'var(--marke)', griff: false };

// Gesprochene Videos: YouTube, nicht gelistet, eingebettet wie in den übrigen Serien (kurs/werkzeug.js). Fehlt eines, steht der Platzhalter da.
const VIDEOS = {
  'Video 0': { id: 'mwnuxEBKao4', titel: 'Einstieg: Von der Änderung zum Bestand' },
  'Video 1.1': { id: 'uoePBtgRsMw', titel: 'Video zu Beispiel 1.1: Follower' },
  'Video 1.2': { id: 'h_WfOdIGb1Y', titel: 'Video zu Beispiel 1.2: Fahrradfahrt' },
  'Video 2.1': { id: 'v5jV0KEW3wI', titel: 'Video zu Beispiel 2.1: Fläche unter der Normalparabel' },
  'Video 2.2': { id: 'jV496ruBX10', titel: 'Video zu Beispiel 2.2: Unendlich viele Rechtecke' },
  'Video 3.1': { id: 'MFCQZ7aLD8I', titel: 'Video zu Beispiel 3.1: Integral und Flächeninhalt' },
  'Video 3.2': { id: 'jeoukD7BGaw', titel: 'Video zu Beispiel 3.2: Integral ohne Rechnung' },
};
const video = (t) => `<figure class="yt"><figcaption>${VIDEOS[t].titel}</figcaption><div><iframe src="https://www.youtube-nocookie.com/embed/${VIDEOS[t].id}?rel=0" title="${VIDEOS[t].titel}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div></figure>`;
const platz = (t) => VIDEOS[t] ? video(t) : `<div class="platz"><svg viewBox="0 0 34 24" aria-hidden="true"><rect width="34" height="24" rx="6" fill="var(--orange)"/><path d="M13 6l10 6l-10 6Z" fill="#fff"/></svg><span><b>${t}</b> kommt hierher, sobald es aufgenommen ist.</span></div>`;
// Integral mit den Grenzen über und unter dem Zeichen (Andreas 01.01.2027: in der ganzen Serie)
// Das Zeichen ist gezeichnet (Latin Modern Math wie in der Wissensbox), sonst sieht es auf jedem Gerät anders aus. Die Grenzen sitzen mittig an den beiden Enden des Zeichens. Buchstaben kursiv; Ziffern, Klammern und das d aufrecht.
const INTZEICHEN = '<svg class="intzeichen" viewBox="0 0 887 2222" aria-hidden="true"><path fill="currentColor" d="M887 93C887 39 833 0 778 0C702 0 646 109 591 313C588 324 452 826 342 1480C316 1633 287 1800 254 1939C236 2012 190 2200 109 2200C73 2200 48 2177 48 2177C80 2175 97 2153 97 2128C97 2095 72 2079 49 2079C25 2079 0 2094 0 2129C0 2180 50 2222 111 2222C263 2222 320 1988 391 1698C468 1382 533 1063 587 742C624 529 661 329 695 200C707 151 741 22 780 22C811 22 836 41 840 45C807 47 790 69 790 94C790 127 815 143 838 143C862 143 887 128 887 93Z"/></svg>';
const gesetzt = (x) => x.replace(/[a-z]+/g, '<em>$&</em>');
const integral = (u, o, rest, v = 'x') => `<span class="int" role="math" aria-label="Integral von ${u} bis ${o} über ${rest} d${v}"><span class="zeichen-mit-grenzen"><span>${gesetzt(o)}</span>${INTZEICHEN}<span>${gesetzt(u)}</span></span><span>${gesetzt(rest)}<span class="dx">d<em>${v}</em></span></span></span>`;
const breitGenug = () => matchMedia('(min-width: 640px)').matches;

/* ---------- Aufgabenblätter und Musterlösungen aus der Serie ---------- */
const BILD_STAND = '010127b'; // bei neuen Bildern erhöhen, sonst zeigt der Browser noch alte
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
    xs.forEach((x, i) => { x.className = leer[i] ? '' : nein.includes(i) ? 'nein' : keine.length ? '' : 'gut'; }); // fehlt irgendwo eine Zahl, ist noch nichts bewertet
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
