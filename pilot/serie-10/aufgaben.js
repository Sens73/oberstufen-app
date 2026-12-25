// Die sieben Schritte zu Abschnitt 1. Jede Aufgabe baut sich in k.root auf und meldet k.fertig(Text).
// Regeln für Rückmeldungen: richtig = kurz bestätigen. 1. Fehler = nur die Folge oder eine Gegenfrage. 2. Fehler = größere Hilfe. 3. Fehler = „Lösung zeigen“.
'use strict';
const BECKEN = [{ a: 0, b: 2, r: 5 }, { a: 2, b: 5, r: 2 }, { a: 5, b: 9, r: -4 }];
const anteil = (t, start = 6) => (start + aenderung(BECKEN, t)) / 25;
const SCHMAL = 480;

const breite = (el) => klemme(Math.round(el.clientWidth || 520), 280, 760);
function beckenSystem(el, bis) {
  const W = breite(el), schmal = W < SCHMAL;
  return bis === 5
    ? system({ W, H: schmal ? 205 : 250, x: [0, 5], y: [0, 6], xs: [1, 2, 3, 4, 5], ys: [2, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mu: 40, mr: 30, mo: 50 })
    : system({ W, H: schmal ? 270 : 320, mo: 50, x: [0, 9], y: [-5, 6], xs: [2, 3, 5, 9], ys: [-4, 2, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mu: 28, mr: 30 });
}
// Zeichnet neu, wenn sich die Breite ändert
function passe(el, zeichne) { let w = 0; const beob = new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 4) { w = el.clientWidth; zeichne(); } }); beob.observe(el); }

/* ---------- Bausteine ---------- */
// Prüfen mit gestuften Hilfen. pruefe() liefert { ok, text } oder { halb, text } (stimmt, führt aber noch nicht zum Ziel).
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
function auswahl(k, { wahl, ok, texte, quer = false, ohneHilfe = false, danach }) {
  const d = document.createElement('div'); d.className = `wahl${quer ? ' quer' : ''}`;
  d.innerHTML = wahl.map((w, i) => `<button type="button" class="teil" data-i="${i}">${w}</button>`).join('');
  k.root.append(d); let fehler = 0;
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b || b.disabled) return;
    const i = Number(b.dataset.i);
    if (i === ok) { b.classList.add('gut'); for (const x of d.children) x.disabled = true; danach?.(); k.fertig('Richtig.'); return; }
    b.classList.add('nein'); b.disabled = true; fehler++;
    k.noch(`<p>${ohneHilfe && fehler === 1 ? NOCH_NICHT : texte[i]}</p>`);
  });
}
const NOCH_NICHT = 'Das stimmt noch nicht.';
// Kärtchen in Lücken: ziehen oder antippen. muster: Text oder { art }, Unterlisten bleiben in einer Zeile zusammen.
// vorrat: [{ art, werte }]. Jedes Kärtchen darf mehrfach benutzt werden und passt nur in Lücken seiner Art.
const ARTEN = { zahl: 'eine Zahl', einheit: 'eine Einheit', zeichen: 'ein Rechenzeichen', wort: 'einen Satzteil', tempo: 'einen Satzteil' };
function kaertchen(k, { muster, vorrat, pruefe, loese, geaendert, ...rest }) {
  const arten = []; const sammle = (m) => m.forEach((x) => { if (Array.isArray(x)) sammle(x); else if (x.art) arten.push(x.art); }); sammle(muster);
  const inhalt = arten.map(() => null); let nein = new Set(), zu = false;
  const d = document.createElement('div'); d.innerHTML = '<div class="term"></div><div class="vorrat"></div>'; k.root.append(d);
  const [r, v] = d.children;
  if (arten.includes('wort')) r.classList.add('satz');
  v.innerHTML = vorrat.map((g) => `<div>${g.werte.map((w) => `<button type="button" class="karte-teil ${g.art}" data-art="${g.art}" data-wert="${w}">${w}</button>`).join('')}</div>`).join('');
  const zeichne = () => {
    let n = 0;
    const teil = (x) => { if (Array.isArray(x)) return `<span class="zusammen">${x.map(teil).join('')}</span>`; if (!x.art) return `<span>${x}</span>`;
      const i = n++, w = inhalt[i]; return `<button type="button" class="luecke ${x.art} ${w != null ? 'voll' : ''} ${nein.has(i) ? 'nein' : ''} ${zu ? 'gut' : ''}" data-f="${i}" ${zu ? 'disabled' : ''} aria-label="Lücke für ${ARTEN[x.art]}${w != null ? `: ${w}${nein.has(i) ? ', passt noch nicht' : ''}. Antippen leert sie.` : ', leer'}">${w ?? ''}</button>`; };
    r.innerHTML = muster.map(teil).join('');
  };
  const legen = (i, wert) => { inhalt[i] = wert; nein.delete(i); zeichne(); p.aendern(); geaendert?.(); };
  const frei = (art) => { const f = arten.map((a, i) => (a === art ? i : -1)).filter((i) => i >= 0); return f.find((i) => inhalt[i] == null) ?? f.find((i) => nein.has(i)) ?? (f.length === 1 ? f[0] : -1); };
  const schliesse = () => { zu = true; nein = new Set(); zeichne(); v.hidden = true; };
  const p = pruefen(k, { ...rest, bereit: () => inhalt.every((x) => x != null),
    pruefe: (n) => { const e = pruefe([...inhalt], n); nein = new Set(e.nein || []); if (e.ok) schliesse(); else zeichne(); return e; },
    loese: () => { const e = loese(); e.werte.forEach((w, i) => { inhalt[i] = w; }); schliesse(); return e.text; } });
  // Ziehen: ab 6 Pixeln Weg, sonst zählt es als Antippen
  let zug = null, gezogen = false;
  const nah = (x, y, art) => { let best = null, weit = 46; for (const l of r.querySelectorAll(`.luecke.${art}`)) { const q = l.getBoundingClientRect(), dx = Math.max(q.left - x, 0, x - q.right), dy = Math.max(q.top - y, 0, y - q.bottom), e = Math.hypot(dx, dy); if (e < weit) { weit = e; best = l; } } return best; };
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
      zug.bild = document.createElement('div'); zug.bild.className = `karte-teil fliegt ${zug.art}`; zug.bild.textContent = zug.wert; zug.bild.style.width = `${q.width}px`; zug.bild.style.height = `${q.height}px`; document.body.append(zug.bild);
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
function zahlFeld(k, { vor, nach, name, ...rest }) {
  const e = document.createElement('div'); e.className = 'eingabe'; e.innerHTML = `<label>${vor} <input inputmode="decimal" autocomplete="off" aria-label="${name}"> ${nach}</label>`; k.root.append(e);
  const x = e.querySelector('input');
  const p = pruefen(k, { ...rest, bereit: () => x.value.trim(), pruefe(n) { const w = zahlAus(x.value), r = Number.isNaN(w) ? { ok: false, text: 'Trage eine Zahl ein.' } : rest.pruefe(w, n); x.className = r.ok ? 'gut' : 'nein'; x.disabled = !!r.ok; return r; },
    loese() { const r = rest.loese(); x.value = zahl(r.wert); x.className = 'gut'; x.disabled = true; return r.text; } });
  x.addEventListener('input', () => { x.className = ''; p.aendern(); });
  x.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') k.root.querySelector('[data-p]:not(:disabled)')?.click(); });
}
const zahlAus = (s) => { const t = s.trim().replace(',', '.').replace('−', '-'); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
const szene = (k, zwei = true) => { const d = document.createElement('div'); d.className = `szene${zwei ? ' zwei' : ''}`; d.innerHTML = `<div class="graph"></div>${zwei ? '<div class="becken"></div>' : ''}`; k.root.append(d); return [d.children[0], d.children[1]]; };
const GRAU = { farbe: 'var(--marke)', griff: false };

/* ---------- Stausee (Anfang und Schluss) ---------- */
function seeAufgabe(k, { start, bewegt }) {
  const [g] = szene(k, false); let t = start, faerben = false, nachher = false, unten = false;
  const sys = () => system({ W: breite(g), H: breite(g) < SCHMAL ? 250 : 285, mo: 50, x: [0, 24], y: [-4, 7], xs: [4, 8, 12, 16, 20, 24], ys: [-2, 2, 4, 6], xl: 'Uhrzeit', yl: 'Änderungsrate in 1000 m³/h', gx: 2, mu: 28, mr: 24 });
  const zeichne = () => {
    const s = sys(), bis = unten ? 24 : t; let bild = rahmen(s, `${faerben ? seeFlaeche(0, Math.min(bis, 14), s, true) + (bis > 14 ? seeFlaeche(14, bis, s, false) : '') : ''}<path d="${kurve(seeRate, 0, 24, s)}" fill="none" stroke="var(--tinte)" stroke-width="3.2"/>${s.vorn}${schieber(s, t, { farbe: nachher ? 'var(--green)' : 'var(--blau)', text: uhr(t), griff: !nachher })}`);
    if (unten) {
      const f = system({ W: s.W, H: 200, x: [0, 24], y: [0, 60], xs: [4, 8, 12, 16, 20, 24], ys: [], xl: 'Uhrzeit', yl: 'Wassermenge im See', gx: 2, gy: 10, mr: 24 });
      bild += rahmen(f, `<path d="${kurve((x) => SEE[Math.round(x * 10)] + 4, 0, 24, f)}" fill="none" stroke="var(--green)" stroke-width="3.6"/>${f.vorn}<path d="M${f.X(14)} 0V${f.Y(0)}" stroke="var(--green)" stroke-width="2.5" stroke-dasharray="6 5"/><circle cx="${f.X(14)}" cy="${f.Y(SEE[140] + 4)}" r="6.5" fill="var(--green)"/>`);
    }
    g.innerHTML = bild;
  };
  let an = null; passe(g, () => { zeichne(); an ? an() : an = ziehbar(g, { lies: () => t, setze: (v) => { t = v; zeichne(); k.still(); bewegt?.(); }, vonX: (x) => { const s = sys(); return (x - s.X(0)) / (s.X(24) - s.X(0)) * 24; }, schritt: .5, min: 0, max: 24, name: 'Uhrzeit' }); });
  return { t: () => t, faerbe() { faerben = true; zeichne(); an(); }, fest(aufloesung) { nachher = true; if (aufloesung) { t = 14; faerben = true; unten = true; } g.dataset.fest = 1; zeichne(); } };
}
const uhr = (t) => `${Math.floor(t)}${t % 1 ? ':30' : ''} Uhr`;
const seeFlaeche = (a, b, s, dazu) => a >= b ? '' : `<path d="${kurve(seeRate, a, b, s, .1)}L${s.X(b)} ${s.Y(0)}L${s.X(a)} ${s.Y(0)}Z" ${dazu ? 'fill="var(--blau)" fill-opacity=".2"' : 'fill="url(#weg-muster)"'}/>`;

/* ---------- Ziehen im Beckenbild: Fläche und Becken laufen mit ---------- */
function ziehAufgabe(k, { bis, ziel, start = 0, grund = 0, linie = null, falsch, hilfe, loesung }) {
  const [g, b] = szene(k); let t = start, zahlen = false, betont = null;
  const st = BECKEN.filter((q) => q.a < bis), rate = () => t <= 0 ? 0 : st.find((q) => t <= q.b).r;
  const zeichne = () => {
    const s = beckenSystem(g, bis);
    g.innerHTML = rahmen(s, `${flaechen(st, t, s, grund)}${betont ? rechteck(s, ...betont, 'fill="none" stroke="var(--marke)" stroke-width="3"') : ''}${stufenBild(st, s)}${s.vorn}${linie != null ? schieber(s, linie, GRAU) : ''}${zahlen ? inhalte(st, t, s, false) : ''}${schieber(s, t, { text: t ? `${zahl(t)} h` : '' })}`);
    b.innerHTML = becken({ stand: anteil(t), rate: rate(), linie: linie != null ? anteil(linie) : null, linienText: linie != null ? `nach ${zahl(linie)} h` : '', text: `nach ${zahl(t)} h` });
  };
  let an = null;
  passe(g, () => { zeichne(); an ? an() : an = ziehbar(g, { lies: () => t, setze: (v) => { t = v; zahlen = false; zeichne(); p.aendern(); }, vonX: (x) => { const s = beckenSystem(g, bis); return (x - s.X(0)) / (s.X(bis) - s.X(0)) * bis; }, schritt: .5, min: 0, max: bis, name: 'Zeit in Stunden' }); });
  const p = pruefen(k, {
    bereit: () => t !== start,
    pruefe: () => { if (t === ziel) { g.dataset.fest = 1; return { ok: true }; } return { ok: false, text: falsch(t) }; },
    hilfe: () => hilfe({ zeigeZahlen() { zahlen = true; zeichne(); an(); }, betone(...x) { betont = x; zeichne(); an(); } }),
    loese: () => { t = ziel; zahlen = true; zeichne(); g.dataset.fest = 1; return loesung; },
  });
}

/* ---------- Der Term zur ersten Aufgabe ---------- */
const WORT = { 'm³': 'm³', 'm³/h': 'm³/h', h: 'Stunden', min: 'Minuten' };
const TERM_ZIELE = [['5', 'm³/h', '·', '2', 'h', '10', 'm³'], ['2', 'h', '·', '5', 'm³/h', '10', 'm³']];
function pruefeTerm(w) {
  const [z1, e1, op, z2, e2, z3, e3] = w, abw = TERM_ZIELE.map((q) => q.map((x, i) => (x === w[i] ? -1 : i)).filter((i) => i >= 0)).sort((a, b) => a.length - b.length)[0];
  if (!abw.length) return { ok: true, recht: [2, 5] };
  if (w.join() === '5,m³,+,5,m³,10,m³') return { halb: true, text: 'Das stimmt. Findest du auch einen Term, in dem die Änderungsrate vorkommt?' };
  const nein = (...i) => i.filter((x) => abw.includes(x)), zeit = (e) => e === 'h' || e === 'min', f = (text, n, recht) => ({ ok: false, text, nein: n.length ? n : abw, recht });
  const raten = e1 === 'm³/h' && e2 === 'm³/h', zeiten = zeit(e1) && zeit(e2);
  if (op === '+' || op === '−') {
    if (raten) return f('Wo steht in deinem Term, wie lange das Wasser läuft?', [2]);
    if (zeiten) return f('Wo steht in deinem Term, wie viel Wasser in einer Stunde kommt?', [2]);
    if (e1 === e2) return f(op === '+' ? `Kommen erst ${z1} m³ und dann noch ${z2} m³ dazu?` : 'Wird das Wasser im Becken weniger?', nein(0, 1, 2, 3, 4));
    return f(`Kann man ${WORT[e1]} und ${WORT[e2]} ${op === '+' ? 'addieren' : 'subtrahieren'}?`, [2]);
  }
  if (raten) return f('Wo steht in deinem Term, wie lange das Wasser läuft?', nein(1, 4));
  if (zeiten) return f('Wo steht in deinem Term, wie viel Wasser in einer Stunde kommt?', nein(1, 4));
  if (e1 === 'm³' || e2 === 'm³') return f(`Welche Einheit entsteht, wenn man ${WORT[e1]} ${op === '·' ? 'mit' : 'durch'} ${WORT[e2]} ${op === '·' ? 'multipliziert' : 'teilt'}?`, nein(1, 4));
  if (op === ':') return f('Wird es mehr oder weniger Wasser, wenn es länger läuft?', [2]);
  if (e1 === 'min' || e2 === 'min') return f('Der Graph zeigt, wie viel in einer Stunde dazukommt. Passen dazu Minuten?', nein(1, 4));
  const [r, h] = e1 === 'm³/h' ? [z1, z2] : [z2, z1];
  if (r !== '5' || h !== '2') return f(`Dein Term bedeutet: ${h} Stunden lang kommen ${r} m³ pro Stunde dazu. Zeigt das der Graph?`, nein(0, 3), [zahlAus(h), zahlAus(r)]);
  if (e3 !== 'm³') return f('Gesucht ist eine Wassermenge. Welche Einheit hat sie?', [6], [2, 5]);
  return f('Stimmt die Zahl hinter dem Gleichheitszeichen?', [5], [2, 5]);
}

/* ---------- Die Schritte ---------- */
// neu: der eine neue Gedanke der Aufgabe (nur für uns). teil: gehört zur Aufgabe davor und bekommt keinen eigenen Punkt.
const SCHRITTE = [
  { id: 'frage', kurz: 'Frage', art: 'orange', aufgaben: [
    { titel: 'Wann ist am meisten Wasser im Stausee?', neu: 'Neugier: Die eigene Vermutung festhalten.', baue(k) {
      k.vor(seeBild()); k.text('Ein Regentag am Stausee. Das Bild zeigt die Änderungsrate der Wassermenge. Ziehe die blaue Linie an die Stelle, die du für richtig hältst.');
      const z = document.createElement('div'); z.className = 'knoepfe';
      const a = seeAufgabe(k, { start: k.merk.vermutung ?? 2, bewegt() { z.firstChild.disabled = false; } });
      z.innerHTML = `<button type="button" ${k.merk.vermutung == null ? 'disabled' : ''}>Das ist meine Vermutung</button>`; k.root.append(z);
      z.firstChild.addEventListener('click', () => { k.merke('vermutung', a.t()); z.remove(); a.fest(false); k.fertig(`Gemerkt: ${uhr(a.t())}. Ob das stimmt, findest du in diesem Abschnitt selbst heraus. Am Ende kommst du zu diesem Bild zurück.`); });
    } },
  ] },
  { id: 'dazu', kurz: 'Ausprobieren', aufgaben: [
    { titel: 'Wie viel Wasser kommt in den ersten 2 Stunden dazu?', neu: 'Änderungsrate mal Zeit ergibt eine Menge, auch in den Einheiten.', baue(k) {
      k.text(`Ein Schwimmbecken wird gefüllt. Der Graph zeigt die Änderungsrate der Wassermenge.</p><p><b>Stelle einen Term auf, mit dem man die Wassermenge berechnen kann.</b> ${KARTEN_TEXT}`);
      const [g, b] = szene(k); g.parentElement.classList.add('eng'); let recht = null, t = 0, gut = false;
      const zeichne = () => {
        const s = beckenSystem(g, 5), h = recht && [Math.min(recht[0], 5), Math.min(recht[1], 6)];
        g.innerHTML = rahmen(s, `${h ? rechteck(s, 0, h[0], h[1], gut ? 'fill="var(--blau)" fill-opacity=".2"' : 'fill="var(--marke)" fill-opacity=".12" stroke="var(--marke)" stroke-width="2" stroke-dasharray="6 5"') : ''}${stufenBild(BECKEN.slice(0, 2), s)}${s.vorn}`);
        b.innerHTML = becken({ stand: anteil(t), rate: 5, text: t ? `nach ${zahl(Math.round(t))} h` : 'am Anfang' });
      };
      const fuelle = () => { gut = true; recht = [2, 5]; zeichne(); laufe(0, 2, 1200, (x) => { t = x; zeichne(); }); };
      passe(g, zeichne);
      kaertchen(k, {
        muster: [[{ art: 'zahl' }, { art: 'einheit' }, { art: 'zeichen' }, { art: 'zahl' }, { art: 'einheit' }], ['=', { art: 'zahl' }, { art: 'einheit' }]],
        vorrat: [{ art: 'zahl', werte: ['2', '2,5', '5', '7', '10'] }, { art: 'einheit', werte: ['m³', 'm³/h', 'h', 'min'] }, { art: 'zeichen', werte: ['+', '−', '·', ':'] }],
        geaendert: () => { if (recht) { recht = null; zeichne(); } },
        pruefe(w) { const r = pruefeTerm(w); if (r.ok) fuelle(); else { recht = r.recht || null; zeichne(); } return r; },
        hilfe: 'Wie viel Wasser kommt in der ersten Stunde dazu? Und in der zweiten?',
        loese() { fuelle(); return { werte: TERM_ZIELE[0], text: 'In jeder der 2 Stunden kommen 5 m³ dazu, zusammen 10 m³.' }; } });
    } },
    { titel: 'Nach 2 Stunden fällt die Änderungsrate von 5 m³/h auf 2 m³/h. Was geschieht mit dem Wasserstand?', neu: 'Die Höhe des Graphen sagt, wie schnell sich der Bestand ändert, nicht wie groß er ist.', baue(k) {
      k.text(KARTEN_TEXT);
      const [g, b] = szene(k); let t = 2;
      const zeichne = () => { const s = beckenSystem(g, 5); g.innerHTML = rahmen(s, `${stufenBild(BECKEN.slice(0, 2), s)}${s.vorn}${schieber(s, t, GRAU)}`);
        b.innerHTML = becken({ stand: anteil(t), rate: t < 2 ? 5 : 2, text: `nach ${zahl(Math.round(t))} h` }); };
      const zeige = (von) => laufe(von, 5, (5 - von) * 700, (x) => { t = x; zeichne(); });
      passe(g, zeichne);
      kaertchen(k, {
        muster: ['Der Wasserstand', { art: 'wort' }, 'von da an', [{ art: 'tempo' }, '.']],
        vorrat: [{ art: 'wort', werte: ['steigt', 'sinkt'] }, { art: 'tempo', werte: ['schneller als vorher', 'genauso schnell wie vorher', 'langsamer als vorher'] }],
        pruefe([r, s]) {
          const nein = [...(r === 'steigt' ? [] : [0]), ...(s === 'langsamer als vorher' ? [] : [1])];
          if (!nein.length) { zeige(2); return { ok: true }; }
          return { ok: false, nein, text: nein[0] === 0 ? 'Läuft nach 2 Stunden Wasser aus dem Becken heraus?' : 'Wie viel Wasser kam vorher in einer Stunde dazu, und wie viel jetzt?' };
        },
        hilfe() { zeige(0); return 'Beobachte das Becken von Anfang an.'; },
        loese() { zeige(2); return { werte: ['steigt', 'langsamer als vorher'], text: 'Es kommt weiter Wasser dazu, aber nur noch 2 m³ statt 5 m³ in jeder Stunde.' }; } });
    } },
    { titel: 'Nach wie vielen Stunden sind genau 14 m³ dazugekommen?', neu: 'Mengen aus mehreren Abschnitten werden addiert.', baue(k) {
      k.text('Ziehe die blaue Linie an die gesuchte Stelle.');
      ziehAufgabe(k, { bis: 5, ziel: 4, falsch: (t) => { const m = aenderung(BECKEN, t); return `Nach ${zahl(t)} ${t === 1 ? 'Stunde' : 'Stunden'} sind es ${m < 14 ? 'erst' : 'schon'} ${zahl(m)} m³.`; },
        hilfe: (z) => { z.zeigeZahlen(); return ''; }, loesung: 'In den ersten 2 Stunden kommen 10 m³ dazu. Für die restlichen 4 m³ braucht es noch 2 Stunden. Also nach 4 Stunden.' });
    } },
    { titel: 'Woran erkennt man am Graphen, wie viel Wasser dazugekommen ist?', neu: 'Verallgemeinerung: Es ist die Fläche.', baue(k) {
      k.text(KARTEN_TEXT);
      const [g] = szene(k, false); let f = false; const zeichne = () => { const s = beckenSystem(g, 5), st = BECKEN.slice(0, 2); g.innerHTML = rahmen(s, `${f ? flaechen(st, 4, s) : ''}${stufenBild(st, s)}${s.vorn}${schieber(s, 4, { griff: false, text: '4 h' })}`); };
      passe(g, zeichne);
      const W = ['der Höhe des Graphen', 'der Steigung des Graphen', 'der Fläche unter dem Graphen'];
      kaertchen(k, { muster: ['Man erkennt es an', [{ art: 'wort' }, '.']], vorrat: [{ art: 'wort', werte: W }],
        pruefe([w]) { if (w === W[2]) { f = true; zeichne(); return { ok: true }; }
          return { ok: false, nein: [0], text: w === W[0] ? 'Nach 1 Stunde und nach 2 Stunden ist der Graph gleich hoch. Ist auch gleich viel Wasser dazugekommen?' : 'Die Steigung ist hier überall 0. Kommt also kein Wasser dazu?' }; },
        hilfe: 'Was wird im Bild größer, wenn die Linie nach rechts wandert?',
        loese() { f = true; zeichne(); return { werte: [W[2]], text: 'Je weiter die Linie nach rechts wandert, desto größer wird die Fläche und desto mehr Wasser ist dazugekommen.' }; } });
    } },
  ] },
  { id: 'weg', kurz: 'Abpumpen', aufgaben: [
    { titel: 'Nach wie vielen Stunden ist wieder genauso viel Wasser im Becken wie nach 3 Stunden?', neu: 'Eine Fläche unterhalb der Achse gleicht eine Fläche oberhalb aus. Erst sehen, …', baue(k) {
      k.text('Nach 5 Stunden wird Wasser abgepumpt. Ziehe die blaue Linie an die gesuchte Stelle.');
      ziehAufgabe(k, { bis: 9, ziel: 6, start: 5, grund: 9, linie: 3,
        falsch: (t) => t === 3 ? 'Das ist die graue Linie selbst. Gesucht ist eine spätere Stelle.' : `Nach ${zahl(t)} ${t === 1 ? 'Stunde' : 'Stunden'} steht das Wasser ${aenderung(BECKEN, t) > aenderung(BECKEN, 3) ? 'höher' : 'tiefer'} als nach 3 Stunden.`,
        hilfe: (z) => { z.betone(3, 5, 2); return 'Wie viel Wasser kommt nach 3 Stunden noch dazu?'; }, loesung: 'Von 3 bis 5 Stunden kommen 4 m³ dazu. Die Pumpe schafft 4 m³ in einer Stunde. Also nach 6 Stunden.' });
    } },
    { teil: true, titel: 'Angenommen, die Pumpe schafft nur 2 m³ pro Stunde. Nach wie vielen Stunden ist dann wieder genauso viel Wasser im Becken wie nach 3 Stunden?', neu: '… dann ohne fertiges Bild begründen.', baue(k) {
      const [g] = szene(k, false), st = [...BECKEN.slice(0, 2), { a: 5, b: 9, r: -2 }]; let bis = 5, linie = 0;
      const zeichne = () => { const s = beckenSystem(g, 9), da = st.filter((q) => q.a < bis); g.innerHTML = rahmen(s, `${flaechen(da, linie || 5, s, bis)}${stufenBild(da, s)}${s.vorn}${schieber(s, 3, GRAU)}${linie ? schieber(s, linie, { farbe: 'var(--green)', griff: false, text: `${linie} h` }) : ''}`); };
      passe(g, zeichne); const zeige = () => { bis = 9; linie = 7; zeichne(); };
      zahlFeld(k, { vor: 'Nach', nach: 'Stunden.', name: 'Stunden',
        pruefe(w) { if (w === 7) { zeige(); return { ok: true }; } if (w === 3) return { ok: false, text: 'Gesucht ist eine spätere Stelle.' };
          return { ok: false, text: w < 0 || w > 9 ? 'So weit reicht das Bild nicht.' : `Nach ${zahl(w)} ${w === 1 ? 'Stunde' : 'Stunden'} steht das Wasser dann ${aenderung(st, w) > 12 ? 'höher' : 'tiefer'} als nach 3 Stunden.` }; },
        hilfe() { bis = 9; zeichne(); return 'Wie viel Wasser muss die Pumpe wieder herausholen?'; },
        loese() { zeige(); return { wert: 7, text: 'Von 3 bis 5 Stunden kommen 4 m³ dazu. Dafür braucht diese Pumpe 2 Stunden. Also nach 7 Stunden.' }; } });
    } },
    { titel: 'Wie viel Wasser ist nach 9 Stunden im Becken?', neu: 'Der Graph verrät nur die Änderung, der Anfangsbestand fehlt. Erst merken, …', baue(k) {
      k.text('Die Pumpe schafft wieder 4 m³ pro Stunde. Reicht der Graph, um das anzugeben?');
      const [g] = szene(k, false); passe(g, () => { const s = beckenSystem(g, 9); g.innerHTML = rahmen(s, `${flaechen(BECKEN, 9, s)}${stufenBild(BECKEN, s)}${s.vorn}`); });
      auswahl(k, { quer: true, wahl: ['Ja, es sind 0 m³.', 'Ja, es sind 16 m³.', 'Nein, es fehlt die Wassermenge am Anfang.', 'Nein, es fehlt die Größe des Beckens.'], ok: 2,
        texte: ['Angenommen, am Anfang waren 50 m³ im Becken. Wären es nach 9 Stunden dann 0 m³?', 'Was geschieht zwischen 5 und 9 Stunden?', '', 'Angenommen, das Becken fasst 100 m³. Weißt du dann, wie viel Wasser nach 9 Stunden darin ist?'] });
    } },
    { teil: true, titel: 'Am Anfang waren 30 m³ im Becken. Wie viel Wasser ist es nach 9 Stunden?', neu: '… dann damit rechnen.', baue(k) {
      const [g] = szene(k, false); let nur = []; const zeichne = () => { const s = beckenSystem(g, 9); g.innerHTML = rahmen(s, `${flaechen(BECKEN, 9, s)}${stufenBild(BECKEN, s)}${s.vorn}${nur.length ? inhalte(BECKEN, 9, s, nur.length > 1, nur) : ''}`); };
      passe(g, zeichne); const alle = () => { nur = [0, 1, 2]; zeichne(); };
      zahlFeld(k, { vor: 'Es sind', nach: 'm³.', name: 'Wassermenge in m³',
        pruefe(w) { if (w === 30) { alle(); return { ok: true }; }
          return { ok: false, text: { 0: 'Dann wäre das Becken leer. Hat die Pumpe so viel geschafft?', 62: 'Kommt zwischen 5 und 9 Stunden Wasser dazu?', 46: 'Was geschieht zwischen 5 und 9 Stunden?', 33: 'Wie lange kommen 5 m³ pro Stunde dazu?', 31: 'Wie lange kommen 5 m³ pro Stunde dazu?' }[w] || `Dann hätte sich die Wassermenge um ${zahl(Math.abs(w - 30))} m³ ${w > 30 ? 'vergrößert' : 'verringert'}. Passt das zu den Flächen?` }; },
        hilfe() { nur = [0]; zeichne(); return 'Das erste Rechteck steht für 10 m³. Wofür stehen die anderen beiden?'; },
        loese() { alle(); return { wert: 30, text: '30 + 10 + 6 − 16 = 30. Es sind wieder 30 m³.' }; } });
    } },
  ] },
  { id: 'film', kurz: 'Video und Wissen', art: 'rot', aufgaben: [
    { titel: 'Wie viel ist dazugekommen, und wie viel ist da?', neu: 'Das Gefundene bekommt Namen: Änderungsrate, Bestand, orientierter Flächeninhalt.', baue(k) {
      k.text('Das Video hält dreimal an und stellt dir eine Frage. Danach öffnet sich der Wissenskasten.');
      const f = document.createElement('div'), w = document.createElement('div'); k.root.append(f, w);
      f.insertAdjacentHTML('afterend', '<p class="leise" style="margin-top:10px">Platzhalter für den Test: stumm, nach dem Sprechskript zu Video 1. Später steht hier das gesprochene Video.</p>');
      const auf = () => { w.innerHTML = wissen(); wissenBilder(w); };
      if (k.merk.video) auf();
      k.film = film(f, { gesehen: k.merk.video, onEnde() { if (!w.innerHTML) { auf(); w.firstElementChild.classList.add('auf'); } k.merke('video', true); k.fertig('Der Wissenskasten bleibt ab jetzt offen. Du musst beim ersten Lesen nicht alles behalten.'); } });
      if (k.merk.video) k.fertig('Das Video hast du schon gesehen.');
    } },
  ] },
  { id: 'beide', kurz: 'Zwei Graphen', aufgaben: [
    { titel: 'Wie sieht der Graph der Wassermenge aus?', neu: 'Eine Fläche oben ist ein Höhenunterschied unten, die Änderungsrate ist die Steigung.', baue(k) {
      k.text('Oben siehst du die Änderungsrate. Diesmal sind am Anfang 6 m³ im Becken. Ziehe unten die drei Punkte an die richtigen Stellen.');
      const d = document.createElement('div'); k.root.append(d); d.className = 'szene'; d.innerHTML = '<div></div><div></div>';
      const [o, u] = d.children, zeiten = [2, 5, 9], ziel = [16, 22, 6]; let y = [6, 6, 6], falsch = -1, betont = -1, fertig = false;
      const su = () => system({ W: breite(u), H: breite(u) < SCHMAL ? 250 : 290, x: [0, 9], y: [0, 25], xs: [2, 5, 9], ys: [5, 10, 15, 20, 25], xl: 't in h', yl: 'Wassermenge in m³', gy: 5, mr: 30 });
      const zeichne = () => {
        const s = beckenSystem(o, 9), q = BECKEN[betont]; o.innerHTML = rahmen(s, `${flaechen(BECKEN, 9, s)}${q ? rechteck(s, q.a, q.b, q.r, 'fill="none" stroke="var(--marke)" stroke-width="3"') : ''}${stufenBild(BECKEN, s)}${s.vorn}${fertig ? inhalte(BECKEN, 9, s) : ''}`);
        const f = su(), pt = [[0, 6], ...zeiten.map((t, i) => [t, y[i]])];
        u.innerHTML = rahmen(f, `${f.vorn}${pt.slice(1).map((q, i) => `<path d="M${f.X(pt[i][0])} ${f.Y(pt[i][1])}L${f.X(q[0])} ${f.Y(q[1])}" stroke="${i === falsch ? 'var(--marke)' : 'var(--green)'}" stroke-width="3.6" ${i === falsch ? 'stroke-dasharray="8 6"' : ''}/>`).join('')}
          <circle cx="${f.X(0)}" cy="${f.Y(6)}" r="6" fill="var(--tinte)"/>${zeiten.map((t, i) => `<g class="griff hoch" data-g="${i}" tabindex="${fertig ? -1 : 0}" role="slider" aria-label="Wassermenge nach ${t} Stunden" aria-valuenow="${y[i]}" aria-valuemin="0" aria-valuemax="25"><circle cx="${f.X(t)}" cy="${f.Y(y[i])}" r="24" fill="transparent"/><circle class="ring" cx="${f.X(t)}" cy="${f.Y(y[i])}" r="${fertig ? 7 : 13}" fill="${fertig ? 'var(--green)' : '#fff'}" stroke="var(--green)" stroke-width="3"/>${marke(klemme(f.X(t), 30, f.W - 44) + (i === 2 ? 0 : 34), f.Y(y[i]) + (y[i] < 4 ? -26 : i === 2 ? -28 : 20), `${y[i]}`, 'var(--green)')}</g>`).join('')}`);
      };
      passe(d, zeichne); let zieht = null;
      const setze = (i, v) => { v = klemme(Math.round(v), 0, 25); if (v === y[i]) return; y[i] = v; falsch = -1; zeichne(); p.aendern(); };
      u.addEventListener('pointerdown', (e) => { const g = e.target.closest('[data-g]'); if (!g || fertig) return; zieht = Number(g.dataset.g); u.setPointerCapture(e.pointerId); e.preventDefault(); });
      u.addEventListener('pointermove', (e) => { if (zieht == null) return; const r = u.querySelector('svg').getBoundingClientRect(), f = su(), py = (e.clientY - r.top) * f.H / r.height; setze(zieht, 25 * (f.Y(0) - py) / (f.Y(0) - f.Y(25))); });
      for (const n of ['pointerup', 'pointercancel']) u.addEventListener(n, () => { zieht = null; });
      u.addEventListener('keydown', (e) => { const g = e.target.closest('[data-g]'), dd = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!g || !dd || fertig) return; e.preventDefault(); const i = Number(g.dataset.g); setze(i, y[i] + dd); u.querySelector(`[data-g="${i}"]`).focus(); });
      const p = pruefen(k, { bereit: () => y.some((v) => v !== 6), pruefe() {
        const vor = [6, ...y]; falsch = zeiten.findIndex((_, i) => vor[i + 1] - vor[i] !== BECKEN[i].r * (BECKEN[i].b - BECKEN[i].a));
        if (falsch < 0) { fertig = true; betont = -1; zeichne(); return { ok: true }; }
        betont = -1; zeichne(); const q = BECKEN[falsch], diff = vor[falsch + 1] - vor[falsch];
        return { ok: false, text: `Zwischen ${q.a} und ${q.b} Stunden ${diff === 0 ? 'bleibt die Wassermenge bei dir gleich' : `${diff > 0 ? 'steigt' : 'sinkt'} die Wassermenge bei dir um ${zahl(Math.abs(diff))} m³`}. Passt das zum oberen Graphen?` };
      }, hilfe() { betont = falsch; zeichne(); return falsch === 2 ? 'Wie viel Wasser wird in diesem Abschnitt abgepumpt?' : 'Wie viel Wasser kommt in diesem Abschnitt dazu?'; },
      loese() { y = [...ziel]; falsch = betont = -1; fertig = true; zeichne(); return '6 + 10 = 16, dann 16 + 6 = 22 und 22 − 16 = 6.'; } });
    } },
    { titel: 'Oben springt der Graph nach 5 Stunden. Warum springt er unten nicht?', neu: 'Die Änderungsrate kann springen, der Bestand braucht Zeit: oben Sprung, unten Knick.', baue(k) {
      const d = document.createElement('div'); d.className = 'szene'; d.innerHTML = '<div></div><div></div>'; k.root.append(d);
      passe(d, () => { const s = beckenSystem(d.children[0], 9); d.children[0].innerHTML = rahmen(s, `${stufenBild(BECKEN, s)}${s.vorn}${schieber(s, 5, GRAU)}`);
        const f = system({ W: s.W, H: 210, x: [0, 9], y: [0, 25], xs: [2, 5, 9], ys: [5, 10, 15, 20, 25], xl: 't in h', yl: 'Wassermenge in m³', gy: 5, mr: 30 });
        d.children[1].innerHTML = rahmen(f, `<path d="M${f.X(0)} ${f.Y(6)}L${f.X(2)} ${f.Y(16)}L${f.X(5)} ${f.Y(22)}L${f.X(9)} ${f.Y(6)}" fill="none" stroke="var(--green)" stroke-width="3.6"/>${f.vorn}${schieber(f, 5, GRAU)}`); });
      auswahl(k, { wahl: ['Weil die Pumpe nicht alles Wasser abpumpt.', 'Weil die Pumpe für jeden Kubikmeter Zeit braucht.', 'Weil die Pumpe immer gleich schnell arbeitet.'], ok: 1,
        texte: ['Angenommen, sie pumpt das Becken ganz leer. Springt der untere Graph dann?', '', 'Angenommen, sie arbeitet mal schneller und mal langsamer. Springt der untere Graph dann?'] });
    } },
  ] },
  { id: 'papier', kurz: 'Auf Papier', aufgaben: [
    { titel: 'Jetzt du, auf Papier.', neu: 'Selbst aufschreiben. In c) neu: der größte Bestand am Graphen der Änderungsrate.', baue(k) {
      k.text('Löse Beispiel 1.1 ganz auf Papier, auch b) und c). Trage danach deine Ergebnisse aus a) ein.');
      k.root.insertAdjacentHTML('beforeend', '<p class="leise tipp">Tippe das Bild an, um es zu vergrößern.</p><img class="blatt" src="bild/b11.png" alt="Beispiel 1.1, Follower: Ein Kanal hat zu Beginn 200 Follower. Die Änderungsrate beträgt 30 Follower pro Tag bis Tag 4, 10 bis Tag 6 und minus 40 bis Tag 10.">');
      const e = document.createElement('div'); e.className = 'eingabe';
      e.innerHTML = [4, 6, 10].map((t) => `<label>nach ${t} Tagen <input id="b11-${t}" inputmode="decimal" autocomplete="off" aria-label="Follower nach ${t} Tagen"></label>`).join(''); k.root.append(e);
      const f = [...e.querySelectorAll('input')], wert = () => f.map((x) => zahlAus(x.value)), soll = [320, 340, 180];
      e.addEventListener('input', () => { f.forEach((x) => x.classList.remove('nein', 'gut')); p.aendern(); });
      const loesung = () => { k.root.insertAdjacentHTML('beforeend', `<div class="stapel auf"><p style="margin-top:14px">Vergleiche jetzt auch b) und c) mit der Musterlösung.</p><img class="blatt" src="bild/l11a.png" alt="Musterlösung zu Teil a"><img class="blatt" src="bild/l11b.png" alt="Musterlösung zu Teil b"><img class="blatt" src="bild/l11c.png" alt="Musterlösung zu Teil c">${platz('Video 1.1')}</div>`); };
      const p = pruefen(k, { wort: 'Vergleichen', bereit: () => f.every((x) => x.value.trim()), pruefe() {
        const w = wert(), s = w.join(); f.forEach((x, i) => x.classList.add(w[i] === soll[i] ? 'gut' : 'nein'));
        if (s === soll.join()) { loesung(); return { ok: true }; }
        return { ok: false, text: s === '120,140,-20' ? 'Nach 10 Tagen hätte der Kanal dann −20 Follower. Kann das sein?' : w[2] === 500 ? 'Kommen nach 6 Tagen noch Follower dazu?' : /^120,20,-?160$/.test(s) ? 'Hat der Kanal nach 6 Tagen wirklich nur noch 20 Follower?' : 'Die gelben Felder stimmen noch nicht.' };
      }, hilfe: 'Mit wie vielen Followern startet der Kanal? Und wie viele kommen in den ersten 4 Tagen dazu?',
      loese() { f.forEach((x, i) => { x.value = soll[i]; x.className = 'gut'; }); loesung(); return 'Es sind 320, 340 und 180 Follower. Den ganzen Weg zeigt die Musterlösung.'; } });
    } },
  ] },
  // Kurzcheck: Hier darf Bekanntes geprüft werden. Beim ersten Fehler gibt es noch keine Hilfe.
  { id: 'check', kurz: 'Kurzcheck', aufgaben: [
    { titel: 'Wie viele Liter sind am Ende im Tank?', neu: 'Prüft Schritt 3 ohne Bild.', baue(k) {
      k.text('In einem Tank sind 30 Liter. 5 Minuten lang fließen 4 Liter pro Minute hinein. Danach fließen 3 Minuten lang 6 Liter pro Minute heraus.');
      const [g] = szene(k, false), st = [{ a: 0, b: 5, r: 4 }, { a: 5, b: 8, r: -6 }]; g.parentElement.hidden = true;
      const zeige = () => { g.parentElement.hidden = false; const s = system({ W: breite(g), H: 230, x: [0, 8], y: [-7, 5], xs: [5, 8], ys: [-6, 4], xl: 't in min', yl: 'Änderungsrate in Liter pro Minute', mu: 14, mr: 34 }); g.innerHTML = rahmen(s, `${flaechen(st, 8, s)}${stufenBild(st, s)}${s.vorn}`); };
      zahlFeld(k, { vor: 'Es sind', nach: 'Liter.', name: 'Liter im Tank',
        pruefe: (w, n) => w === 32 ? { ok: true } : { ok: false, text: n < 2 ? NOCH_NICHT : { 2: 'Am Anfang waren es 30 Liter. Sind jetzt nur noch 2 Liter da?', 68: 'Fließt in den letzten 3 Minuten Wasser hinein?', 28: 'Wie viele Liter kommen in den ersten 5 Minuten dazu?', 50: 'Was geschieht in den letzten 3 Minuten?', 12: 'Was geschieht in den ersten 5 Minuten?' }[w] || NOCH_NICHT },
        hilfe() { zeige(); return 'Hier siehst du die Änderungsrate. Wofür stehen die beiden Flächen?'; }, loese() { zeige(); return { wert: 32, text: '30 + 5 · 4 − 3 · 6 = 30 + 20 − 18 = 32' }; } });
    } },
    { titel: 'Welcher Bestand gehört zu dieser Änderungsrate?', neu: 'Prüft Schritt 5, auch bei Änderungsrate 0.', baue(k) {
      const [g] = szene(k, false), R = [{ a: 0, b: 3, r: 2 }, { a: 3, b: 5, r: 0 }, { a: 5, b: 7, r: -3 }];
      const kl = (y) => system({ W: 220, H: 170, x: [0, 7], y, xs: [3, 5, 7], ys: [], xl: '', yl: 'Bestand', ml: 30, mr: 16 });
      passe(g, () => { const s = system({ W: breite(g), H: 215, x: [0, 7], y: [-4, 3], xs: [3, 5, 7], ys: [-3, 2], xl: 't', yl: 'Änderungsrate', mr: 24, mu: 16 }); g.innerHTML = rahmen(s, `${stufenBild(R, s)}${s.vorn}`); });
      const f = kl([0, 15]), linie = (p) => rahmen(f, `<path d="${p.map(([x, y], i) => `${i ? 'L' : 'M'}${f.X(x)} ${f.Y(y)}`).join('')}" fill="none" stroke="var(--green)" stroke-width="4" stroke-linejoin="round"/>${f.vorn}`);
      const h = kl([0, 15]), stufen = rahmen(h, `<g stroke="var(--green)" stroke-width="4">${[[0, 3, 12], [3, 5, 7], [5, 7, 2]].map(([a, b, y]) => `<path d="M${h.X(a)} ${h.Y(y)}H${h.X(b)}"/>`).join('')}</g>${h.vorn}`);
      auswahl(k, { quer: true, ohneHilfe: true, wahl: [linie([[0, 2], [3, 8], [5, 8], [7, 14]]), linie([[0, 2], [3, 8], [5, 8], [7, 2]]), stufen], ok: 1,
        texte: ['Was macht ein Bestand, solange die Änderungsrate −3 ist?', '', 'Was macht ein Bestand, solange die Änderungsrate 2 ist?'] });
    } },
    { titel: 'Zurück zum Stausee: Wann ist am meisten Wasser im See?', art: 'orange', neu: 'Überträgt Beispiel 1.1 c) auf eine gekrümmte Kurve und löst die Frage vom Anfang auf.', baue(k) {
      const v = k.merk.vermutung; k.text(v == null ? 'Ziehe die blaue Linie an die richtige Stelle.' : `Am Anfang hast du ${uhr(v)} vermutet. Bleibst du dabei?`);
      const a = seeAufgabe(k, { start: v ?? 2 });
      pruefen(k, { pruefe(n) { const t = a.t(); if (Math.abs(t - 14) <= .5) { a.fest(true); return { ok: true }; }
        return { ok: false, text: n < 2 ? NOCH_NICHT : t < 14 ? `Kommt nach ${uhr(t)} noch Wasser dazu?` : `Kommt kurz vor ${uhr(t)} noch Wasser dazu?` }; },
      hilfe() { a.faerbe(); return 'Ziehe die Linie noch einmal von links nach rechts und beobachte die Fläche.'; },
      loese() { a.fest(true); return 'Um 14 Uhr. Bis dahin kommt immer noch Wasser dazu, danach fließt welches ab.'; } });
    } },
  ] },
];

/* ---------- Wissen ---------- */
const platz = (t) => `<div class="platz"><svg viewBox="0 0 34 24" aria-hidden="true"><rect width="34" height="24" rx="6" fill="var(--orange)"/><path d="M13 6l10 6l-10 6Z" fill="#fff"/></svg><span><b>${t}</b> kommt hierher, sobald es aufgenommen ist.</span></div>`;
const wissen = () => `<div class="wissen"><h3>Änderungsrate und Bestand</h3>
  <div class="spalten"><div><h4>Was ist eine Änderungsrate, was ist ein Bestand?</h4><p>Der <b>Bestand</b> <em>F(x)</em> gibt an, wie viel von einer Größe vorhanden ist, zum Beispiel in m³. Die <b>Änderungsrate</b> <em>f(x)</em> gibt an, wie schnell er sich ändert, zum Beispiel in m³/h.</p>
  <h4>Was hat die Fläche mit dem Bestand zu tun?</h4><p>Der <b>orientierte Flächeninhalt</b> zwischen dem Graphen der Änderungsrate und der <em>x</em>-Achse gibt an, um wie viel sich der Bestand ändert.</p><p>Fläche <b>oberhalb</b> der Achse: positiv, der Bestand nimmt zu.<br>Fläche <b>unterhalb</b> der Achse: negativ, der Bestand nimmt ab.</p><p><b>Einheit:</b> m³/h · h = m³</p></div>
  <div class="bild2"></div></div>
  <h4>So berechnest du den neuen Bestand</h4>
  <div class="formel">${breitGenug() ? '<span>neuer Bestand</span><span>=</span><span>Anfangsbestand</span><span>+</span><span>alles, was dazukommt</span><span>−</span><span>alles, was verschwindet</span><em>F(b)</em><span>=</span><em>F(a)</em><span>+</span><em>A₁ + A₂</em><span>−</span><em>A₃</em>'
    : '<span></span><span>neuer Bestand</span><em>F(b)</em><span>=</span><span>Anfangsbestand</span><em>F(a)</em><span>+</span><span>alles, was dazukommt</span><em>A₁ + A₂</em><span>−</span><span>alles, was verschwindet</span><em>A₃</em>'}</div>
  <p>Laufen Zufluss und Abfluss gleichzeitig, so zählt ihr Unterschied.</p>
  <p><b>Achtung:</b> Der Graph der Änderungsrate verrät nur die Änderung. Den Anfangsbestand muss man zusätzlich kennen.</p></div>`;
const breitGenug = () => matchMedia('(min-width: 640px)').matches;
function wissenBilder(w) {
  const b = w.querySelector('.bild2'), st = [{ a: 0, b: 2, r: 1.5 }, { a: 2, b: 3, r: .75 }, { a: 3, b: 5, r: -1 }];
  const s = system({ W: 340, H: 180, x: [0, 5], y: [-1.5, 2], xs: [[0, 'a'], [5, '']], ys: [], xl: 'x', yl: 'Änderungsrate f', ml: 40, mu: 10, gx: 9, gy: 9 }), f = system({ W: 340, H: 200, x: [0, 5], y: [0, 3.8], xs: [[0, 'a'], [5, 'b']], ys: [], xl: 'x', yl: 'Bestand F', ml: 40, gx: 9, gy: 9 });
  const P = [[0, .6], [2, 2.6], [3, 2.975], [5, 1.64]].map(([x, y]) => `${f.X(x)} ${f.Y(y)}`);
  b.innerHTML = rahmen(s, `${flaechen(st, 5, s)}${stufenBild(st, s)}${s.vorn}${marke(s.X(1), s.Y(.75), '+A₁')}<text x="${s.X(2.5)}" y="${s.Y(.375) + 5}" text-anchor="middle" font-size="14" font-weight="600" fill="var(--blau)">+A₂</text>${marke(s.X(4), s.Y(-.5), '−A₃', 'var(--abfluss-text)')}`)
    + rahmen(f, `<path d="M${P.join('L')}" fill="none" stroke="var(--green)" stroke-width="3.6"/><path d="M${f.X(0)} ${f.Y(.6)}H${f.X(2)}V${f.Y(2.6)}" fill="none" stroke="var(--blau)" stroke-width="1.8" stroke-dasharray="4 4"/>${f.vorn}<text x="${f.X(2) + 7}" y="${f.Y(1.4)}" font-size="15" font-weight="600" fill="var(--blau)">+A₁</text><circle cx="${f.X(0)}" cy="${f.Y(.6)}" r="5" fill="var(--green)"/><circle cx="${f.X(5)}" cy="${f.Y(1.64)}" r="5" fill="var(--green)"/><text x="${f.X(0) - 6}" y="${f.Y(.6) + 5}" text-anchor="end" font-size="14">F(a)</text><text x="${f.X(5) - 8}" y="${f.Y(1.64) + 20}" text-anchor="end" font-size="14">F(b)</text>`);
}
