// Abschnitt 1: Vom Ändern zum Bestand
'use strict';
{
const BECKEN = [{ a: 0, b: 2, r: 5 }, { a: 2, b: 5, r: 2 }, { a: 5, b: 9, r: -4 }];
const anteil = (t, start = 6) => (start + aenderung(BECKEN, t)) / 25;

function beckenSystem(el, bis) {
  const W = breite(el), schmal = W < SCHMAL;
  return bis === 5
    ? system({ W, H: schmal ? 205 : 250, x: [0, 5], y: [0, 6], xs: [1, 2, 3, 4, 5], ys: [2, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mu: 40, mr: 30, mo: 50 })
    : system({ W, H: schmal ? 270 : 320, mo: 50, x: [0, 9], y: [-5, 6], xs: [2, 3, [4.74, '5'], 9], ys: [-4, 2, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mu: 28, mr: 30 });
}


/* ---------- Stausee (Anfang und Schluss) ---------- */
function seeAufgabe(k, { start, bewegt }) {
  const [g] = szene(k, false); let t = start, faerben = false, nachher = false, unten = false;
  const sys = () => system({ W: breite(g), H: breite(g) < SCHMAL ? 250 : 285, mo: 50, x: [0, 24], y: [-4, 7], xs: [4, 8, 12, 16, 20, 24], ys: [-2, 2, 4, 6], xl: 'Uhrzeit', yl: 'Änderungsrate in 1000 m³/h', gx: 2, mu: 28, mr: 24 });
  const zeichne = () => {
    const s = sys(), bis = unten ? 24 : t; let bild = rahmen(s, `${faerben ? seeFlaeche(0, Math.min(bis, 14), s, true) + (bis > 14 ? seeFlaeche(14, bis, s, false) : '') : ''}<path d="${kurve(seeRate, 0, 24, s)}" fill="none" stroke="var(--graph)" stroke-width="2.2"/>${s.vorn}${schieber(s, t, { farbe: nachher ? 'var(--green)' : 'var(--blau)', text: uhr(t), griff: !nachher })}`);
    if (unten) {
      const f = system({ W: s.W, H: 200, x: [0, 24], y: [0, 60], xs: [4, 8, 12, 16, 20, 24], ys: [], xl: 'Uhrzeit', yl: 'Wassermenge im See', gx: 2, gy: 10, mr: 24 });
      bild += rahmen(f, `<path d="${kurve((x) => SEE[Math.round(x * 10)] + 4, 0, 24, f)}" fill="none" stroke="var(--graph)" stroke-width="2.2"/>${f.vorn}<path d="M${f.X(14)} 0V${f.Y(0)}" stroke="var(--green)" stroke-width="2.5" stroke-dasharray="6 5"/><circle cx="${f.X(14)}" cy="${f.Y(SEE[140] + 4)}" r="6.5" fill="var(--green)"/>`);
    }
    g.innerHTML = bild;
  };
  let an = null; passe(g, () => { zeichne(); an ? an() : an = ziehbar(g, { lies: () => t, setze: (v) => { t = v; zeichne(); k.still(); bewegt?.(); }, vonX: (x) => { const s = sys(); return (x - s.X(0)) / (s.X(24) - s.X(0)) * 24; }, schritt: .5, min: 0, max: 24, name: 'Uhrzeit' }); });
  return { t: () => t, faerbe() { faerben = true; zeichne(); an(); }, fest(aufloesung) { nachher = true; if (aufloesung) { t = 14; faerben = true; unten = true; } g.dataset.fest = 1; zeichne(); } };
}
const uhr = (t) => `${Math.floor(t)}${t % 1 ? ':30' : ''} Uhr`;
const seeFlaeche = (a, b, s, dazu) => a >= b ? '' : `<path d="${kurve(seeRate, a, b, s, .1)}L${s.X(b)} ${s.Y(0)}L${s.X(a)} ${s.Y(0)}Z" ${dazu ? 'fill="var(--blau)" fill-opacity=".2"' : 'fill="url(#weg-muster)"'}/>`;

/* ---------- Ziehen im Beckenbild: Fläche und Becken laufen mit ---------- */
function ziehAufgabe(k, { bis, ziel, start = 0, grund = 0, linie = null, falsch, hilfe, loesung, richtig = '', ausgleich = null }) {
  const [g, b] = szene(k); let t = start, zahlen = false, betont = null, klar = false;
  const st = BECKEN.filter((q) => q.a < bis), rate = () => t <= 0 ? 0 : st.find((q) => t <= q.b).r;
  const zeichne = () => {
    const s = beckenSystem(g, bis);
    g.innerHTML = rahmen(s, `${flaechen(st, t, s, grund)}${betont ? rechteck(s, ...betont, 'fill="none" stroke="var(--marke)" stroke-width="3"') : ''}${stufenBild(st, s)}${s.vorn}${linie != null ? schieber(s, linie, GRAU) : ''}${zahlen ? inhalte(st, t, s, false) : ''}${schieber(s, t, { text: t ? `${zahl(t)} h` : '' })}${klar && ausgleich ? ausgleich(s) : ''}`);
    b.innerHTML = becken({ stand: anteil(t), rate: rate(), linie: linie != null ? anteil(linie) : null, linienText: linie != null ? `nach ${zahl(linie)} h` : '', text: `nach ${zahl(t)} h` });
  };
  let an = null;
  passe(g, () => { zeichne(); an ? an() : an = ziehbar(g, { lies: () => t, setze: (v) => { t = v; zahlen = false; zeichne(); p.aendern(); }, vonX: (x) => { const s = beckenSystem(g, bis); return (x - s.X(0)) / (s.X(bis) - s.X(0)) * bis; }, schritt: .5, min: 0, max: bis, name: 'Zeit in Stunden' }); });
  const p = pruefen(k, {
    bereit: () => t !== start,
    pruefe: () => { if (t === ziel) { klar = true; betont = null; zahlen = false; zeichne(); g.dataset.fest = 1; return { ok: true, text: richtig }; } return { ok: false, text: falsch(t) }; },
    hilfe: () => hilfe({ zeigeZahlen() { zahlen = true; zeichne(); an(); }, betone(...x) { betont = x; zeichne(); an(); } }),
    loese: () => { t = ziel; klar = true; betont = null; zahlen = !ausgleich; zeichne(); g.dataset.fest = 1; return loesung; },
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

/* ---------- Ballonfahrt: die Änderungsrate deuten (Andreas 01.01.2027) ---------- */
// Jede Spalte hat einen eigenen Vorrat, jeder Baustein darf mehrfach vorkommen. Die Reihenfolge im Vorrat zeigt keine Zuordnung.
const FAHRT = [{ a: 0, b: 10, r: 40 }, { a: 10, b: 20, r: 10 }, { a: 20, b: 35, r: 0 }, { a: 35, b: 55, r: -25 }];
const FAHRT_LOESUNG = ['steigt schnell', 'hat eine große positive Steigung', 'steigt langsam', 'hat eine kleine positive Steigung', 'bleibt auf gleicher Höhe', 'verläuft waagerecht', 'sinkt', 'fällt'];
const FAHRT_SPALTEN = [
  { art: 'ballon', name: 'Der Ballon …', werte: ['bleibt auf gleicher Höhe', 'sinkt', 'steigt schnell', 'steigt langsam'] },
  { art: 'hoehe', name: 'Der Graph der Höhe …', werte: ['fällt', 'hat eine kleine positive Steigung', 'verläuft waagerecht', 'hat eine große positive Steigung'] },
];
const FAHRT_TEXT = ['In den ersten 10 Minuten beträgt die Änderungsrate 40 m/min. Der Ballon steigt schnell. Der Graph der Höhe hat eine große positive Steigung.', 'Von 10 bis 20 Minuten beträgt die Änderungsrate 10 m/min. Der Ballon steigt langsam. Der Graph der Höhe hat eine kleine positive Steigung.', 'Von 20 bis 35 Minuten beträgt die Änderungsrate 0 m/min. Der Ballon bleibt auf gleicher Höhe. Der Graph der Höhe verläuft waagerecht, seine Steigung ist 0.', 'Von 35 bis 55 Minuten beträgt die Änderungsrate −25 m/min. Der Ballon sinkt. Der Graph der Höhe fällt, seine Steigung ist negativ.'].join('</p><p>');
function fahrtFehler(z, spalte, wort) {
  const { a, b, r } = FAHRT[z], zeit = (q) => `zwischen ${q.a} und ${q.b} Minuten`, tempo = /^steigt|Steigung$/.test(wort);
  if (r > 0 && tempo) return `Wann gewinnt der Ballon in einer Minute mehr Höhe, ${zeit(FAHRT[0])} oder ${zeit(FAHRT[1])}?`;
  if (spalte === 0) {
    if (r === 10 && wort === 'sinkt') return 'Die Änderungsrate ist kleiner geworden. Ist sie auch negativ?';
    return r < 0 && tempo ? 'Was bedeutet das Minuszeichen bei der Änderungsrate?' : `Was bedeutet eine Änderungsrate von ${zahl(r)} m/min für den Ballon?`;
  }
  if (wort === 'verläuft waagerecht') return 'Welcher Graph verläuft in diesem Abschnitt waagerecht, der Graph der Änderungsrate oder der Graph der Höhe?';
  return 'Wie ändert sich die Höhe des Ballons in diesem Abschnitt? Was bedeutet das für den Graphen der Höhe?';
}

/* ---------- Rückmeldungen zu den Beispielen, immer zum ersten falschen Wert (leere Felder: NaN) ---------- */
function pruefeFollower([a, b, c]) {
  const nein = gleich([a, b, c], [320, 340, 180]).filter((i) => !Number.isNaN([a, b, c][i])), i = nein[0], start = 'Hast du die Followerzahl angegeben oder nur die Änderung?';
  if (i == null) return { ok: true };
  const text = i === 0 ? (a === 120 ? (b === 20 ? start : 'Mit wie vielen Followern startet der Kanal?') : a === 230 ? 'Wie viele Tage lang kommen 30 Follower pro Tag dazu?' : 'Wie viele Follower kommen in den ersten 4 Tagen dazu?')
    : i === 1 ? (b === 20 ? start : b === 220 ? 'Wie viele Follower hat der Kanal, wenn dieser Abschnitt beginnt?' : b === 380 ? 'Wie viele Tage lang beträgt die Änderungsrate 10 Follower pro Tag?' : 'Wie ändert sich die Followerzahl zwischen Tag 4 und Tag 6?')
    : Math.abs(c) === 160 ? start : c === 40 ? 'Wie viele Follower hat der Kanal, wenn dieser Abschnitt beginnt?' : c === 500 ? 'Was bedeutet es, dass der Graph hier unterhalb der <em>t</em>-Achse liegt?' : c === -60 ? 'Wie viele Tage lang verliert der Kanal Follower?' : 'Wie ändert sich die Followerzahl zwischen Tag 6 und Tag 10?';
  return { nein, text };
}
function pruefeFahrrad(w) {
  const [a, b, c, d] = w, nein = gleich(w, [30, 150, 195, 65 / 3], [.006, .006, .006, .05]).filter((i) => !Number.isNaN(w[i])), i = nein[0], nah = (x, y) => Math.abs(x - y) < .06;
  if (i == null) return { ok: true };
  const immer6 = 'Fährt das Rad von Anfang an mit 6 m/s?', abgelesen = 'Hast du eine Strecke bestimmt oder eine Geschwindigkeit abgelesen?';
  const text = i === 0 ? (a === 60 ? immer6 : a === 6 ? abgelesen : 'Welche Fläche gehört zu den ersten 10 Sekunden?')
    : i === 1 ? (b === 180 ? immer6 : b === 6 ? abgelesen : b === 120 ? 'Wie weit ist das Rad schon nach 10 Sekunden gekommen?' : 'Welche Strecke legt das Rad zwischen 10 und 30 Sekunden zurück?')
    : i === 2 ? (c === 0 ? abgelesen : c === 45 ? 'Wie weit ist das Rad schon nach 30 Sekunden gekommen?' : c === 105 ? 'Das Rad wird langsamer. Fährt es deshalb zurück?' : c === 240 ? 'Fährt das Rad in den letzten 15 Sekunden weiter mit 6 m/s?' : 'Welche Fläche gehört zu den letzten 15 Sekunden?')
    : nah(d, 16.7) ? immer6 : nah(d, 11.7) ? 'Von welchem Zeitpunkt an zählst du diese Sekunden?' : d === 22 ? 'Fast. Wie lautet das Ergebnis auf eine Nachkommastelle?' : nah(d, 21.6) ? 'Fast. Hast du richtig gerundet?' : d > 45 ? 'Wie lange ist das Rad insgesamt unterwegs?' : 'Wie weit ist das Rad nach 20 Sekunden gekommen?';
  return { nein, text };
}

/* ---------- Die Schritte ---------- */
// neu: der eine neue Gedanke der Aufgabe (nur für uns). teil: gehört zur Aufgabe davor und bekommt keinen eigenen Punkt.
const SCHRITTE = [
  { id: 'frage', kurz: 'Frage', kopf: 'Erkunden 1.1 Stausee', art: 'orange', aufgaben: [
    { titel: 'Wann ist am meisten Wasser im Stausee?', neu: 'Neugier: Die eigene Vermutung festhalten.', baue(k) {
      k.vor(seeBild()); k.text('Der Graph zeigt die Änderungsrate der Wassermenge an einem Regentag. Verschiebe die blaue Linie auf die Uhrzeit, zu der deiner Meinung nach am meisten Wasser im See ist.');
      const z = document.createElement('div'); z.className = 'knoepfe';
      const a = seeAufgabe(k, { start: k.merk.vermutung ?? 2, bewegt() { z.firstChild.disabled = false; } });
      z.innerHTML = `<button type="button" ${k.merk.vermutung == null ? 'disabled' : ''}>Das ist meine Vermutung</button>`; k.root.append(z);
      z.firstChild.addEventListener('click', () => { k.merke('vermutung', a.t()); z.remove(); a.fest(false); k.fertig(`Gemerkt: ${uhr(a.t())}. Ob das stimmt, findest du in diesem Abschnitt selbst heraus. Am Ende kommst du zu diesem Bild zurück.`); });
    } },
  ] },
  { id: 'dazu', kurz: 'Erkunden', kopf: 'Erkunden 1.2 Schwimmbecken', aufgaben: [
    { titel: 'Wie viel Wasser kommt in den ersten 2 Stunden dazu?', neu: 'Änderungsrate mal Zeit ergibt eine Menge, auch in den Einheiten.', baue(k) {
      k.text(`Ein Schwimmbecken wird gefüllt. Der Graph zeigt die Änderungsrate der Wassermenge.</p><p>Gib einen Term an, mit dem man berechnen kann, wie viel Wasser in den ersten 2 Stunden dazukommt. ${KARTEN_TEXT}`);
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
          return { ok: false, nein: [0], text: w === W[0] ? 'Nach 3 Stunden und nach 4 Stunden ist der Graph gleich hoch. Ist auch gleich viel Wasser dazugekommen?' : 'Zwischen 2 und 4 Stunden ist die Steigung 0. Kommt in dieser Zeit kein Wasser dazu?' }; },
        hilfe: 'In der letzten Aufgabe hast du die Linie nach rechts gezogen. Was wurde dabei immer größer?',
        loese() { f = true; zeichne(); return { werte: [W[2]], text: 'Je weiter die Linie nach rechts wandert, desto größer wird die Fläche und desto mehr Wasser ist dazugekommen.' }; } });
    } },
  ] },
  { id: 'weg', kurz: 'Abpumpen', kopf: 'Erkunden 1.3 Abpumpen', aufgaben: [
    { titel: 'Wann ist wieder so viel Wasser im Becken wie nach 3 Stunden?', neu: 'Eine Fläche unterhalb der Achse gleicht eine gleich große Fläche oberhalb aus.', baue(k) {
      k.text('Nach 5 Stunden wird Wasser abgepumpt. Ziehe die blaue Linie an die gesuchte Stelle.');
      ziehAufgabe(k, { bis: 9, ziel: 6, start: 5, grund: 9, linie: 3,
        falsch: (t) => t === 3 ? 'Das ist die graue Linie selbst. Gesucht ist eine spätere Stelle.' : `Nach ${zahl(t)} ${t === 1 ? 'Stunde' : 'Stunden'} steht das Wasser ${aenderung(BECKEN, t) > aenderung(BECKEN, 3) ? 'höher' : 'tiefer'} als nach 3 Stunden.`,
        hilfe: (z) => { z.betone(3, 5, 2); return 'Wie viel Wasser kommt nach 3 Stunden noch dazu?'; }, loesung: 'Von 3 bis 5 Stunden kommen 4 m³ dazu. Die Pumpe schafft 4 m³ in einer Stunde. Also nach 6 Stunden.',
        richtig: 'Richtig. Von 3 bis 5 Stunden sind 4 m³ dazugekommen, von 5 bis 6 Stunden wurden 4 m³ wieder abgepumpt.',
        ausgleich: (s) => { const rand = (farbe) => `fill="none" stroke="${farbe}" stroke-width="3"`; return rechteck(s, 3, 5, 2, rand('var(--blau)')) + rechteck(s, 5, 6, -4, rand('var(--abfluss)')) + marke(s.X(4), s.Y(1), '+4') + marke(s.X(5.5), s.Y(-2), '−4', 'var(--abfluss-text)'); } });
    } },
    { titel: 'Wie viel Wasser ist nach 9 Stunden im Becken?', neu: 'Der Graph zeigt nur die Änderung, der Anfangsbestand fehlt.', baue(k) {
      const [g] = szene(k, false); passe(g, () => { const s = beckenSystem(g, 9); g.innerHTML = rahmen(s, `${flaechen(BECKEN, 9, s)}${stufenBild(BECKEN, s)}${s.vorn}`); });
      auswahl(k, { wahl: ['Es sind 0 m³.', 'Es sind 16 m³.', 'Das kann man nicht angeben. Es fehlt die Wassermenge am Anfang.', 'Das kann man nicht angeben. Es fehlt die Größe des Beckens.'], ok: 2,
        richtig: 'Richtig. Der Graph zeigt nur, wie sich die Wassermenge ändert, und macht keine Aussage über den Anfangsbestand.',
        texte: ['Angenommen, am Anfang waren 50 m³ im Becken. Wären es nach 9 Stunden dann 0 m³?', 'Was geschieht zwischen 5 und 9 Stunden?', '', 'Angenommen, das Becken fasst 100 m³. Weißt du dann, wie viel Wasser nach 9 Stunden darin ist?'] });
    } },
  ] },
  { id: 'film', kurz: 'Wissen', art: 'rot', aufgaben: [ // kein Video zu diesem Kasten (Andreas 26.12.2026); Kennung bleibt wegen des Speicherstands
    { titel: 'Von der Änderungsrate zum Bestand', neu: 'Das Gefundene bekommt Namen: Änderungsrate, Bestand, orientierter Flächeninhalt.', baue(k) {
      k.root.innerHTML = kasten('wissen1', 'Wissensbox Änderungsrate und Bestand', [2201, 1618]);
      k.fertig('');
    } },
  ] },
  { id: 'beide', kurz: 'Zwei Graphen', aufgaben: [
    { titel: '', kopf: 'Erkunden 1.4 Zwei Graphen', neu: 'Eine Fläche der Änderungsrate ist ein Höhenunterschied beim Bestand, die Änderungsrate ist seine Steigung.', baue(k) {
      k.text('In einem Becken sind zu Beginn 6 m³ Wasser.');
      const d = document.createElement('div'); k.root.append(d); d.className = 'szene'; d.innerHTML = '<div></div><p>Zeichne den Graphen des Bestands. Verschiebe dazu die Punkte so, dass der Graph zu den gegebenen Änderungsraten passt.</p><div></div>';
      const [o, , u] = d.children, zeiten = [2, 5, 9], ziel = [16, 22, 6]; let y = [6, 6, 6], falsch = -1, betont = -1, fertig = false;
      const su = () => system({ W: breite(u), H: breite(u) < SCHMAL ? 250 : 290, x: [0, 9], y: [0, 25], xs: [2, 5, 9], ys: [5, 10, 15, 20, 25], xl: 't in h', yl: 'Bestand in m³', gy: 5, mr: 30 });
      const zeichne = () => {
        const s = beckenSystem(o, 9), q = BECKEN[betont]; o.innerHTML = rahmen(s, `${flaechen(BECKEN, 9, s)}${q ? rechteck(s, q.a, q.b, q.r, 'fill="none" stroke="var(--marke)" stroke-width="3"') : ''}${stufenBild(BECKEN, s)}${s.vorn}${fertig ? inhalte(BECKEN, 9, s) : ''}`);
        const f = su(), pt = [[0, 6], ...zeiten.map((t, i) => [t, y[i]])];
        u.innerHTML = rahmen(f, `${f.vorn}${pt.slice(1).map((q, i) => `<path d="M${f.X(pt[i][0])} ${f.Y(pt[i][1])}L${f.X(q[0])} ${f.Y(q[1])}" stroke="${i === falsch ? 'var(--marke)' : 'var(--graph)'}" stroke-width="${i === falsch ? 3.6 : 2.2}" ${i === falsch ? 'stroke-dasharray="8 6"' : ''}/>`).join('')}
          <circle cx="${f.X(0)}" cy="${f.Y(6)}" r="6" fill="var(--graph)"/>${zeiten.map((t, i) => `<g class="griff hoch" data-g="${i}" tabindex="${fertig ? -1 : 0}" role="slider" aria-label="Bestand nach ${t} Stunden" aria-valuenow="${y[i]}" aria-valuemin="0" aria-valuemax="25"><circle cx="${f.X(t)}" cy="${f.Y(y[i])}" r="24" fill="transparent"/><circle class="ring" cx="${f.X(t)}" cy="${f.Y(y[i])}" r="6" fill="var(--green)"/>${marke(f.X(t) + [30, 0, y[2] < 4 || y[2] >= y[1] ? -4 : -24][i], f.Y(y[i]) + (y[i] < 4 || i === 1 || (i === 2 && y[2] >= y[1]) ? -26 : [20, 0, 14][i]), `${y[i]}`, 'var(--green)')}</g>`).join('')}`);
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
        return { ok: false, text: `Zwischen ${q.a} und ${q.b} Stunden ${diff === 0 ? 'bleibt der Bestand bei dir gleich' : `${diff > 0 ? 'steigt' : 'sinkt'} der Bestand bei dir um ${zahl(Math.abs(diff))} m³`}. Passt das zur Änderungsrate in diesem Abschnitt?` };
      }, hilfe() { betont = falsch; zeichne(); return falsch === 2 ? 'Wie viel Wasser wird in diesem Abschnitt abgepumpt?' : 'Wie viel Wasser kommt in diesem Abschnitt dazu?'; },
      loese() { y = [...ziel]; falsch = betont = -1; fertig = true; zeichne(); return '6 + 10 = 16, dann 16 + 6 = 22 und 22 − 16 = 6.'; } });
    } },
    { titel: 'Ballonfahrt', kopf: 'Erkunden 1.5', neu: 'Änderungsrate, Bewegung und Steigung des Bestandsgraphen gehören zusammen, auch bei der Änderungsrate 0.', baue(k) {
      k.text('Ein Heißluftballon startet. Der Graph zeigt die Änderungsrate seiner Höhe.');
      const [g] = szene(k, false), xs = FAHRT.map((q) => q.b); let betont = -1, zuletzt = 0;
      const zeichne = () => {
        const s = system({ W: breite(g), H: breite(g) < SCHMAL ? 270 : 320, mo: 50, x: [0, 60], y: [-30, 45], xs, ys: [-25, 10, 40], xl: 't in min', yl: 'Änderungsrate der Höhe in m/min', gx: 5, gy: 5, mu: 16, mr: 34 }), q = FAHRT[betont];
        g.innerHTML = rahmen(s, `${q ? `<rect x="${s.X(q.a)}" y="${s.Y(s.y1)}" width="${s.X(q.b) - s.X(q.a)}" height="${s.Y(s.y0) - s.Y(s.y1)}" fill="var(--teal)" fill-opacity=".22"/>` : ''}${s.vorn}<path d="${FAHRT.map((q) => `M${s.X(q.a)} ${s.Y(q.r)}H${s.X(q.b)}`).join('')}" stroke="var(--graph)" stroke-width="3.4"/>${stufenBild(FAHRT, s)}`);
      };
      passe(g, zeichne);
      k.root.insertAdjacentHTML('beforeend', '<p>Beschreibe die Fahrt des Ballons und den Graphen seiner Höhe. Jeder Textbaustein darf mehrfach vorkommen.</p>');
      // Der Graph der Höhe erscheint erst mit der Lösung, sonst könnte man die zweite Spalte ablesen.
      const aufloesen = () => {
        betont = -1; zeichne(); const d = document.createElement('div'); d.className = 'szene'; d.innerHTML = '<div class="graph"></div>'; k.root.querySelector('.vorrat').after(d); const r = d.firstChild;
        passe(r, () => {
          const f = system({ W: breite(r), H: breite(r) < SCHMAL ? 240 : 280, x: [0, 60], y: [0, 600], xs, ys: [100, 200, 300, 400, 500], xl: 't in min', yl: 'Höhe in m', gx: 5, gy: 100, mr: 34 });
          r.innerHTML = rahmen(f, `${f.vorn}<path d="M${[0, ...xs].map((t) => `${f.X(t)} ${f.Y(aenderung(FAHRT, t))}`).join('L')}" fill="none" stroke="var(--graph)" stroke-width="2.2"/>`);
        });
      };
      const alle = (z) => [z * 2, z * 2 + 1], voll = (w, z) => alle(z).every((i) => w[i] != null);
      kaertchen(k, { klasse: 'fahrt', reihe: 2, mehrfach: true,
        muster: [{ html: `<div class="zeile kopfzeile"><span></span>${FAHRT_SPALTEN.map((x) => `<b>${x.name}</b>`).join('')}</div>` }, ...FAHRT.flatMap((q, z) => [
          { html: (fest) => { const fertig = (y) => alle(y).every((i) => fest.has(i)), offen = FAHRT.findIndex((_, y) => !fertig(y)); return `<div class="zeile${fertig(z) ? ' fertig' : z !== offen ? ' spaeter' : ''}"><b>${q.a} bis ${q.b}\u00a0min<small>${z + 1} von ${FAHRT.length}</small></b>`; } },
          ...FAHRT_SPALTEN.map((x) => ({ art: x.art })), { html: '</div>' }])],
        vorrat: FAHRT_SPALTEN.map(({ art, werte }) => ({ art, werte })),
        bereit: (w, fest) => FAHRT.some((_, z) => voll(w, z) && !alle(z).every((i) => fest.has(i))),
        pruefe(w) {
          const dran = FAHRT.flatMap((_, z) => (voll(w, z) ? alle(z) : [])), fest = dran.filter((i) => w[i] === FAHRT_LOESUNG[i]), nein = dran.filter((i) => w[i] !== FAHRT_LOESUNG[i]);
          zuletzt = nein.length ? Math.floor(nein[0] / 2) : -1; betont = -1; zeichne();
          if (nein.length) return { ok: false, nein, fest, text: fahrtFehler(zuletzt, nein[0] % 2, w[nein[0]]) };
          if (fest.length < FAHRT_LOESUNG.length) return { halb: true, neu: true, fest, text: 'Richtig.' };
          aufloesen(); return { ok: true, text: `Richtig.</p><p>${FAHRT_TEXT}` };
        },
        hilfe() { betont = zuletzt; zeichne(); return `Um wie viele Meter ändert sich die Höhe zwischen ${FAHRT[zuletzt].a} und ${FAHRT[zuletzt].b} Minuten in jeder Minute?`; },
        loese() { aufloesen(); return { werte: FAHRT_LOESUNG, text: FAHRT_TEXT }; } });
    } },
  ] },
  { id: 'beispiele', kurz: 'Beispiele', aufgaben: [
    { titel: '', neu: 'Selbst aufschreiben. In c) neu: der größte Bestand am Graphen der Änderungsrate.', baue(k) {
      papier(k, { bild: 'b11', alt: 'Beispiel 1.1: Follower. Ein Kanal hat zu Beginn 200 Follower. Die Änderungsrate beträgt 30 Follower pro Tag bis Tag 4, 10 bis Tag 6 und minus 40 bis Tag 10.', ml: 'bl11', video: 'Video 1.1', einzeln: true,
        felder: [4, 6, 10].map((t) => ({ vor: `nach ${t} Tagen`, name: `Follower nach ${t} Tagen`, minus: true })), pruefe: pruefeFollower });
    } },
    { titel: '', neu: 'Die Geschwindigkeit ist die Änderungsrate des Weges. Neu: Dreiecke, und eine Zeit zu gegebenem Weg.', baue(k) {
      papier(k, { bild: 'b12', alt: 'Beispiel 1.2: Fahrradfahrt. Die Geschwindigkeit steigt in 10 Sekunden gleichmäßig auf 6 Meter pro Sekunde, bleibt bis 30 Sekunden gleich und sinkt bis 45 Sekunden gleichmäßig auf 0.', ml: 'bl12', video: 'Video 1.2', einzeln: true,
        felder: [...[10, 30, 45].map((t, i) => ({ vor: `${i ? '' : 'a) '}nach ${t} s`, name: `Strecke in Metern nach ${t} Sekunden`, nach: 'm', minus: true })), { vor: 'b) 100 m sind nach', name: 'Zeit in Sekunden für 100 Meter', nach: 's gefahren (auf eine Nachkommastelle).', neueZeile: true }], pruefe: pruefeFahrrad });
    } },
  ] },
  { id: 'stausee', kurz: 'Stausee', kopf: 'Erkunden 1.6', art: 'orange', aufgaben: [
    { titel: 'Zurück zum Stausee: Wann ist am meisten Wasser im See?', art: 'orange', neu: 'Löst die Frage vom Anfang auf, jetzt an einer gekrümmten Kurve.', baue(k) {
      const v = k.merk.vermutung; k.text(v == null ? 'Ziehe die blaue Linie an die richtige Stelle.' : `Am Anfang hast du ${uhr(v)} vermutet. Bleibst du dabei?`);
      const a = seeAufgabe(k, { start: v ?? 2 });
      const GRUND = 'Um 14 Uhr. Bis dahin kommt immer noch Wasser dazu, danach fließt welches ab.';
      pruefen(k, { pruefe() { const t = a.t(); if (t === 14) { a.fest(true); return { ok: true, text: `Richtig. ${GRUND}` }; }
        return { ok: false, text: Math.abs(t - 8) <= .5 ? 'Um 8 Uhr ist die Änderungsrate am größten. Kommt danach noch Wasser dazu?' : t < 14 ? `Kommt nach ${uhr(t)} noch Wasser dazu?` : `Kommt kurz vor ${uhr(t)} noch Wasser dazu?` }; },
      hilfe() { a.faerbe(); return 'Ziehe die Linie noch einmal von links nach rechts und beobachte die Fläche.'; },
      loese() { a.fest(true); return GRUND; } });
    } },
  ] },
];

/* ---------- Üben ---------- */
TEILE.push({
  id: '1', nr: '1', titel: 'Vom Ändern zum Bestand', unter: 'Wann ist am meisten Wasser im Stausee?', schluessel: 'serie10-abschnitt1-v3', schritte: SCHRITTE,
  schluss: { titel: 'Abschnitt 1 ist geschafft.', text: '<p>Du kannst jetzt aus dem Graphen der Änderungsrate den Bestand bestimmen. Weiter geht es mit den Übungen zu Abschnitt 1.</p>', knoepfe: [['1/ueben', 'Zu den Übungen'], ['2', 'Weiter mit Abschnitt 2']] },
  ueben: [
    { titel: 'Übungen zu Abschnitt 1', liste: [
      { bild: 'u11', titel: '1.1 Infusion', ergebnis: 'a) 10 min, 5 ml; b) 2,5; 5; 4; 3; 2; 1; 0 (in ml)', ml: 'l11' },
      { bild: 'u12', titel: '1.2 Jonas und Achim', ergebnis: 'Beide Wege führen auf 150 Millionen Liter Zunahme. Jonas fehlt die Einheit, beiden der Anfangsbestand.', ml: 'l12' },
      { bild: 'u13', titel: '1.3 Navigationssystem', ergebnis: 'a) 600 km; b) etwa 6,65 h (6 h 39 min)', ml: 'l13' },
      { bild: 'u14', titel: '1.4 Energiespeicher', ergebnis: 'b) 2075 MWh', ml: 'l14' },
      { bild: 'u15', titel: '1.5 Fehlerdetektiv: Marina', ergebnis: 'Die Änderung ist −1800 m³, nicht die Wassermenge selbst.', ml: 'l15' },
      { bild: 'u16', titel: '1.6 Zulauf und Ablauf', ergebnis: 'a) Zunahme von 0 bis 7 h, Abnahme von 7 bis 10 h; b) nach 7 h, 56,5 m³; d) 40, 52, 56,5 und 52 m³ nach 0, 4, 7 und 10 h', ml: 'l16' },
      { bild: 'u17', titel: '1.7 Graphen zuordnen', ergebnis: 'A gehört zu 3, B zu 1, C zu 2.', ml: 'l17' },
      { bild: 'u18', titel: '1.8 Aussagen beurteilen', ergebnis: 'a) richtig; b) falsch; c) richtig; d) falsch; e) falsch', ml: 'l18' },
    ] },
  ],
});
}
