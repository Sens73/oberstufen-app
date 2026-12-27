// Abschnitt 1: Vom Ändern zum Bestand
'use strict';
{
const BECKEN = [{ a: 0, b: 2, r: 5 }, { a: 2, b: 5, r: 2 }, { a: 5, b: 9, r: -4 }];
const anteil = (t, start = 6) => (start + aenderung(BECKEN, t)) / 25;

function beckenSystem(el, bis) {
  const W = breite(el), schmal = W < SCHMAL;
  return bis === 5
    ? system({ W, H: schmal ? 205 : 250, x: [0, 5], y: [0, 6], xs: [1, 2, 3, 4, 5], ys: [2, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mu: 40, mr: 30, mo: 50 })
    : system({ W, H: schmal ? 270 : 320, mo: 50, x: [0, 9], y: [-5, 6], xs: [2, 3, 5, 9], ys: [-4, 2, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mu: 28, mr: 30 });
}


/* ---------- Video 1 ---------- */
const AKKU = [{ a: 0, b: 2, r: 30 }, { a: 2, b: 3, r: 10 }, { a: 3, b: 7, r: -15 }];
const VIDEO1 = {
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

function handy(x, y, h, stand, zeile, laedt) {
  const w = h * .52, i = h * .06, voll = stand == null ? 0 : stand / 100;
  return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="${h * .09}" fill="#26312c"/><rect x="${i}" y="${i}" width="${w - 2 * i}" height="${h - 2 * i}" rx="${h * .05}" fill="#f3f8f5"/>
    <rect x="${w * .28}" y="${h * .2}" width="${w * .44}" height="${h * .4}" rx="5" fill="#fff" stroke="#26312c" stroke-width="2.5"/><rect x="${w * .41}" y="${h * .165}" width="${w * .18}" height="${h * .035}" rx="2" fill="#26312c"/>
    ${stand == null ? `<text x="${w / 2}" y="${h * .455}" text-anchor="middle" font-size="${h * .17}" font-weight="600" fill="#6d7b74">?</text>` : `<rect x="${w * .28 + 4}" y="${h * .6 - 4 - (h * .4 - 8) * voll}" width="${w * .44 - 8}" height="${(h * .4 - 8) * voll}" rx="3" fill="var(--teal)"/><text x="${w / 2}" y="${h * .445}" text-anchor="middle" font-size="${h * .078}" font-weight="600" fill="var(--ink)">${Math.round(stand)} %</text>`}
    <text x="${w / 2}" y="${h * .76}" text-anchor="middle" font-size="${h * .088}" font-weight="600" fill="var(--tinte)">${zeile[0]}</text><text x="${w / 2}" y="${h * .86}" text-anchor="middle" font-size="${h * .062}" fill="var(--muted)">${zeile[1] || ''}</text>
    ${laedt ? `<path d="M${w / 2} ${h}V${h + 40}" stroke="#26312c" stroke-width="5" stroke-linecap="round"/>` : ''}</g>`;
}
function videoBild1(t) {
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
      k.film = film(f, VIDEO1, videoBild1, { gesehen: k.merk.video, onEnde() { if (!w.innerHTML) { auf(); w.firstElementChild.classList.add('auf'); } k.merke('video', true); k.fertig('Der Wissenskasten bleibt ab jetzt offen. Du musst beim ersten Lesen nicht alles behalten.'); } });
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
      papier(k, { bild: 'b11', alt: 'Beispiel 1.1: Follower. Ein Kanal hat zu Beginn 200 Follower. Die Änderungsrate beträgt 30 Follower pro Tag bis Tag 4, 10 bis Tag 6 und minus 40 bis Tag 10.', ml: 'bl11', video: 'Video 1.1', danach: 'Vergleiche jetzt auch b) und c) mit der Musterlösung.',
        felder: [4, 6, 10].map((t) => ({ vor: `nach ${t} Tagen`, name: `Follower nach ${t} Tagen` })),
        pruefe(w) { const nein = gleich(w, [320, 340, 180]), t = w.join(); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: t === '120,140,-20' ? 'Nach 10 Tagen hätte der Kanal dann −20 Follower. Kann das sein?' : w[2] === 500 ? 'Kommen nach 6 Tagen noch Follower dazu?' : /^120,20,-?160$/.test(t) ? 'Hat der Kanal nach 6 Tagen wirklich nur noch 20 Follower?' : 'Die gelben Felder stimmen noch nicht.' }; },
        hilfe: 'Mit wie vielen Followern startet der Kanal? Und wie viele kommen in den ersten 4 Tagen dazu?',
        loese: () => ({ werte: [320, 340, 180], text: 'Es sind 320, 340 und 180 Follower. Den ganzen Weg zeigt die Musterlösung.' }) });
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
const wissen = () => `<div class="wissen"><h3>Änderungsrate und Bestand</h3>
  <div class="spalten"><div><h4>Was ist eine Änderungsrate, was ist ein Bestand?</h4><p>Die <b>Änderungsrate</b> <em>f(x)</em> gibt an, wie schnell sich eine Größe ändert, zum Beispiel in m³/h.</p><p>Der <b>Bestand</b> <em>F(x)</em> gibt an, wie viel von dieser Größe vorhanden ist, zum Beispiel in m³.</p>
  <h4>Was hat die Fläche mit dem Bestand zu tun?</h4><p>Der <b>orientierte Flächeninhalt</b> zwischen dem Graphen der Änderungsrate und der <em>x</em>-Achse gibt an, um wie viel sich der Bestand ändert.</p><p>Fläche <b>oberhalb</b> der <em>x</em>-Achse:<br>positiv, der Bestand nimmt zu.</p><p>Fläche <b>unterhalb</b> der <em>x</em>-Achse:<br>negativ, der Bestand nimmt ab.</p><p><b>Einheit:</b> m³/h · h = m³</p></div>
  <div class="bild2"></div></div>
  <h4>So berechnest du den neuen Bestand</h4>
  <div class="formel">${breitGenug() ? '<span>neuer Bestand</span><span>=</span><span class="anfang">Anfangsbestand</span><span>+</span><span class="zu">Zunahme</span><span>−</span><span class="ab">Abnahme</span><em>F(b)</em><span>=</span><em class="anfang">F(a)</em><span>+</span><em class="zu">A₁ + A₂</em><span>−</span><em class="ab">A₃</em>'
    : '<span></span><span>neuer Bestand</span><em>F(b)</em><span>=</span><span class="anfang">Anfangsbestand</span><em class="anfang">F(a)</em><span>+</span><span class="zu">Zunahme</span><em class="zu">A₁ + A₂</em><span>−</span><span class="ab">Abnahme</span><em class="ab">A₃</em>'}</div>
  <p><b>Beachte:</b> Der Graph der Änderungsrate verrät nur die Änderung. Den Anfangsbestand muss man zusätzlich kennen.</p></div>`;
/* Ein Bild für beide Diagramme, damit die gestrichelten Linien durchlaufen. Beide im selben Maßstab:
   Die Stufenhöhen 1,5 | 0,75 | −1 sind genau die Steigungen unten (F: 1, 4, 4,75, 2,75). */
function wissenBilder(w) {
  const X = (x) => 48 + 50 * x, O = (y) => 108 - 40 * y, U = (y) => 424 - 40 * y;
  const st = [{ a: 0, b: 2, r: 1.5 }, { a: 2, b: 3, r: .75 }, { a: 3, b: 5, r: -1 }], F = [[0, 1], [2, 4], [3, 4.75], [5, 2.75]];
  const text = (x, y, t, mehr = '') => `<text x="${x}" y="${y}" font-size="15" fill="var(--tinte)" ${mehr}>${t}</text>`;
  const achsen = (Y, unten, oben, name) => `<g stroke="var(--tinte)" stroke-width="1.6" fill="none"><path d="M38 ${Y(0)}H336M329 ${Y(0) - 5}l8 5l-8 5"/><path d="M48 ${unten}V${oben}M43 ${oben + 8}l5 -8l5 8"/></g>${text(60, oben + 9, name)}${text(334, Y(0) + 20, 'x', 'text-anchor="middle"')}${text(38, Y(0) + 18, 'a', 'text-anchor="middle"')}`;
  w.querySelector('.bild2').innerHTML = `<svg viewBox="0 0 346 452" role="img" aria-label="Oben die Änderungsrate f mit drei Stufen: zwei Flächen oberhalb der x-Achse, plus A1 und plus A2, und eine Fläche unterhalb, minus A3. Darunter der Bestand F: Er beginnt bei F(a), steigt erst steil, dann flacher und fällt danach bis F(b).">
    <defs><pattern id="wk1-schraffur" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" stroke="var(--abfluss)" stroke-width="2.4" stroke-opacity=".6"/></pattern></defs>
    ${st.map((q) => { const p = `x="${X(q.a)}" y="${O(Math.max(q.r, 0))}" width="${X(q.b) - X(q.a)}" height="${40 * Math.abs(q.r)}"`; return q.r > 0 ? `<rect ${p} fill="var(--blau)" fill-opacity=".2"/>` : `<rect ${p} fill="var(--abfluss)" fill-opacity=".2"/><rect ${p} fill="url(#wk1-schraffur)"/>`; }).join('')}
    <g stroke="#8a948f" stroke-width="1.4" stroke-dasharray="5 4">${[[2, 1.5], [3, .75], [5, 0]].map(([x, y]) => `<path d="M${X(x)} ${O(y)}V${U(0)}"/>`).join('')}</g>
    ${achsen(O, 162, 14, 'Änderungsrate f')}${achsen(U, 434, 204, 'Bestand F')}
    <g stroke="var(--tinte)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none">${st.map((q) => `<path d="M${X(q.a)} ${O(q.r)}H${X(q.b)}"/>`).join('')}<path d="M${F.map(([x, y]) => `${X(x)} ${U(y)}`).join('L')}"/></g>
    <text x="${X(1)}" y="${O(.75) + 6}" text-anchor="middle" font-size="17" font-weight="600" fill="var(--blau)">+A₁</text>
    <text x="${X(2.5)}" y="${O(.375) + 5}" text-anchor="middle" font-size="14" font-weight="600" fill="var(--blau)">+A₂</text>
    ${marke(X(4), O(-.5), '−A₃', 'var(--abfluss-text)')}
    ${text(X(5), O(0) - 7, 'b', 'text-anchor="middle"')}${text(X(5), U(0) + 18, 'b', 'text-anchor="middle"')}
    <path d="M${X(0)} ${U(0)}V${U(1)}" stroke="var(--green)" stroke-width="6"/><circle cx="${X(0)}" cy="${U(1)}" r="5" fill="var(--green)"/><circle cx="${X(5)}" cy="${U(2.75)}" r="5" fill="var(--tinte)"/>
    <text x="${X(0) - 8}" y="${U(.75) + 5}" text-anchor="end" font-size="15" font-weight="600" fill="var(--green)">F(a)</text>${text(X(5) + 5, U(2.75) - 10, 'F(b)')}</svg>`;
}

/* ---------- Üben ---------- */
TEILE.push({
  id: '1', nr: '1', titel: 'Vom Ändern zum Bestand', unter: 'Wann ist am meisten Wasser im Stausee?', schluessel: 'serie10-abschnitt1-v2', schritte: SCHRITTE,
  schluss: { titel: 'Abschnitt 1 ist geschafft.', text: '<p>Du kommst jetzt vom Graphen der Änderungsrate zum Bestand. Weiter geht es mit den Übungen zu Abschnitt 1.</p>', knoepfe: [['1/ueben', 'Zu den Übungen'], ['2', 'Weiter mit Abschnitt 2']] },
  ueben: [
    { titel: 'Noch ein Beispiel', liste: [{ bild: 'b12', titel: 'Beispiel 1.2: Fahrradfahrt', ml: 'bl12', video: 'Video 1.2' }] },
    { titel: 'Übungen zu Abschnitt 1', liste: [
      { bild: 'u11', titel: '1.1 Infusion', ergebnis: 'a) 10 min, 5 ml; b) 2,5; 5; 4; 3; 2; 1; 0 (in ml)', ml: 'l11' },
      { bild: 'u12', titel: '1.2 Jonas und Achim', ergebnis: 'Beide Wege führen auf 150 Millionen Liter Zunahme. Jonas fehlt die Einheit, beiden der Anfangsbestand.', ml: 'l12' },
      { bild: 'u13', titel: '1.3 Navigationssystem', ergebnis: 'a) 600 km; b) etwa 6,65 h (6 h 39 min)', ml: 'l13' },
      { bild: 'u14', titel: '1.4 Energiespeicher', ergebnis: 'b) 2075 MWh', ml: 'l14' },
      { bild: 'u15', titel: '1.5 Fehlerdetektiv: Marina', ergebnis: 'Die Änderung ist −1800 m³, nicht die Wassermenge selbst.', ml: 'l15' },
      { bild: 'u16', titel: '1.6 Zulauf und Ablauf', ergebnis: 'a) Zunahme von 0 bis 7 h, Abnahme von 7 bis 10 h; b) nach 7 h, 56,5 m³; d) 40, 52, 56,5 und 52 m³ nach 0, 4, 7 und 10 h', ml: 'l16' },
      { bild: 'u17', titel: '1.7 Graphen zuordnen', ergebnis: 'A gehört zu 3, B zu 1, C zu 2.', ml: 'l17' },
      { bild: 'u18', titel: '1.8 Aussagen beurteilen', ergebnis: 'a) richtig; b) falsch; c) richtig; d) falsch', ml: 'l18' },
    ] },
  ],
});
}
