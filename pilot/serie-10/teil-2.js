// Abschnitt 2: Zerlegungssummen
'use strict';
{
/* ---------- Regentonne: Änderungsrate in Liter pro Minute, Unter- und Obersumme bei 1 Minute breiten Rechtecken 21 und 31 ---------- */
const REGEN = glatt([[0, 2, .6], [1, 3, 2], [2, 6, 4], [3, 10, 3], [4, 12, .8]]);
const regenSystem = (el, H = 300) => system({ W: breite(el), H: breite(el) < SCHMAL ? H - 45 : H, mo: 50, x: [0, 4], y: [0, 13], xs: [1, 2, 3, 4], ys: [2, 3, 6, 10, 12], xl: 't in min', yl: 'Änderungsrate in Liter pro Minute', gx: .5, mr: 30, mu: 40 });
const hoehen = (f, a, b, n) => { const e = streifen(a, b, n).map(([u, v]) => extrem(f, u, v)); return { u: e.map((x) => x.min[1]), o: e.map((x) => x.max[1]), xu: e.map((x) => x.min[0]), xo: e.map((x) => x.max[0]) }; };
const summe = (hs, dx) => hs.reduce((x, y) => x + y, 0) * dx;
const leer = 'fill="none" stroke="var(--blau)" stroke-width="1.6" stroke-dasharray="6 5"';
const beideSummen = (f, a, b, n, s) => { const h = hoehen(f, a, b, n); return saeulen(h.o, a, b, s, n > 24 ? 'fill="var(--blau)" fill-opacity=".28"' : `fill="var(--blau)" fill-opacity=".28" ${RAND}`) + saeulen(h.u, a, b, s, n > 24 ? 'fill="#e8f0fd"' : `fill="#e8f0fd" ${RAND}`); };

// Punkte auf dem Graphen, einer je Teilintervall, waagerecht ziehbar. Das Rechteck geht mit.
function stellenZiehen(g, { f, a, b, n, sys, start, schritt = .1, bewegt, mehr = () => '' }) {
  const x = [...start]; let nr = null, farben = [], fest = false;
  const dx = (b - a) / n, rand = (i) => [a + i * dx, a + (i + 1) * dx];
  const zeichne = () => {
    const s = sys();
    g.innerHTML = rahmen(s, `${x.map((q, i) => rechteck(s, ...rand(i), f(q), farben[i] || `fill="var(--blau)" fill-opacity=".2" ${RAND}`)).join('')}${graph(f, a, b, s)}${s.vorn}${x.map((q, i) => `<path d="M${s.X(q)} ${s.Y(0)}V${s.Y(f(q))}" stroke="var(--blau)" stroke-width="1.6" stroke-dasharray="4 4"/>`).join('')}${mehr(s, x)}
      ${x.map((q, i) => `<g class="griff" data-g="${i}" tabindex="${fest ? -1 : 0}" role="slider" aria-label="Stützstelle im ${i + 1}. Teilintervall" aria-valuemin="${zahl(rand(i)[0])}" aria-valuemax="${zahl(rand(i)[1])}" aria-valuenow="${zahl(q)}"><circle cx="${s.X(q)}" cy="${s.Y(f(q))}" r="22" fill="transparent"/><circle class="ring" cx="${s.X(q)}" cy="${s.Y(f(q))}" r="${fest ? 6 : 11}" fill="${fest ? 'var(--blau)' : '#fff'}" stroke="var(--blau)" stroke-width="3"/></g>`).join('')}`);
    g.querySelector('svg').style.touchAction = 'pan-y';
  };
  const setze = (i, v) => { const [u, o] = rand(i); v = Math.round(klemme(Math.round((v - u) / schritt) * schritt + u, u, o) * 1e6) / 1e6; if (v === x[i]) return; x[i] = v; farben = []; zeichne(); bewegt?.(x); };
  const stelle = (e) => { const r = g.querySelector('svg').getBoundingClientRect(), s = sys(); return a + ((e.clientX - r.left) * s.W / r.width - s.X(a)) / (s.X(b) - s.X(a)) * (b - a); };
  g.addEventListener('pointerdown', (e) => { if (fest || !e.target.closest('svg')) return; const p = stelle(e), h = e.target.closest('[data-g]'); nr = h ? Number(h.dataset.g) : klemme(Math.floor((p - a) / dx), 0, n - 1); g.setPointerCapture(e.pointerId); if (!h) setze(nr, p); });
  g.addEventListener('pointermove', (e) => { if (nr != null) setze(nr, stelle(e)); });
  for (const w of ['pointerup', 'pointercancel']) g.addEventListener(w, () => { nr = null; });
  g.addEventListener('keydown', (e) => { const h = e.target.closest('[data-g]'), d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!h || !d || fest) return; e.preventDefault(); const i = Number(h.dataset.g); setze(i, x[i] + d * schritt); g.querySelector(`[data-g="${i}"]`).focus(); });
  passe(g, zeichne);
  return { x, zeichne, faerbe(fs) { farben = fs; zeichne(); }, stelle(neu) { neu.forEach((v, i) => { x[i] = v; }); farben = []; zeichne(); }, fest() { fest = true; farben = []; zeichne(); } };
}

/* ---------- Tempo (Kurzcheck) ---------- */
const TEMPO = glatt([[0, 160, 45], [1, 220, 50], [2, 250, 0], [3, 220, -42], [5, 140, -28], [5.8, 130, 0], [7, 180, 65], [8, 260, 80]]);
/* ---------- Die Schritte ---------- */
const dl = (n) => `${zahl(n)} Liter`;
const SCHRITTE = [
  { id: 'dazu', kurz: 'Erkunden', aufgaben: [
    { titel: 'Wie viel Wasser kommt in der dritten Minute dazu?', neu: 'Ändert sich die Änderungsrate ständig, kann man die Menge nicht genau angeben, aber sicher eingrenzen.', baue(k) {
      k.text(`Ein Gewitter zieht auf, der Regen füllt eine Regentonne. Genau lässt sich die Wassermenge nicht ablesen. <b>Grenze sie so eng ein, wie du kannst.</b> ${KARTEN_TEXT}`);
      const [g] = szene(k, false); let band = false, gut = false;
      const zeichne = () => { const s = regenSystem(g); g.innerHTML = rahmen(s, `${band ? rechteck(s, 2, 3, 13, 'fill="var(--marke)" fill-opacity=".1"') : ''}${gut ? rechteck(s, 2, 3, 10, `fill="var(--blau)" fill-opacity=".14" ${RAND}`) + rechteck(s, 2, 3, 6, `fill="var(--blau)" fill-opacity=".2" ${RAND}`) : ''}${graph(REGEN, 0, 4, s)}${s.vorn}`); };
      passe(g, zeichne); const zeige = () => { band = false; gut = true; zeichne(); };
      kaertchen(k, { satz: true, muster: ['Es sind mindestens', [{ art: 'zahl' }, 'Liter'], 'und höchstens', [{ art: 'zahl' }, 'Liter.']], vorrat: [{ art: 'zahl', werte: ['2', '3', '4', '6', '8', '10', '12'] }],
        pruefe([a, b]) { a = Number(a); b = Number(b);
          if (a === 6 && b === 10) { zeige(); return { ok: true }; }
          const nein = [...(a === 6 ? [] : [0]), ...(b === 10 ? [] : [1])], f = (text) => ({ ok: false, nein, text });
          if (a >= b) return f(`Können es mindestens ${a} und zugleich höchstens ${b} Liter sein?`);
          if (a === 10 && b === 12) return f('Von wann bis wann dauert die dritte Minute?');
          if (a <= 6 && b >= 10) return { halb: true, nein, text: 'Das stimmt. Geht es noch enger?' };
          return f(a > 6 ? `Sind ${a} Liter in dieser Minute wirklich sicher?` : `Können es in dieser Minute nicht auch mehr als ${b} Liter sein?`); },
        hilfe() { band = true; zeichne(); return 'Wie groß ist die Änderungsrate am Anfang der dritten Minute, wie groß an ihrem Ende?'; },
        loese() { zeige(); return { werte: ['6', '10'], text: 'In der dritten Minute steigt die Änderungsrate von 6 auf 10 Liter pro Minute. Es kommen also mindestens 6 und höchstens 10 Liter dazu.' }; } });
    } },
    { titel: 'Wie viel Wasser kommt in allen 4 Minuten dazu?', neu: 'Die Grenzen aller vier Minuten werden addiert: So entsteht eine untere und eine obere Summe.', baue(k) {
      k.text('Grenze auch hier so eng ein, wie du kannst. Nimm dazu jede Minute für sich.');
      const [g] = szene(k, false); let da = 0; const zeichne = () => { const s = regenSystem(g); g.innerHTML = rahmen(s, `${da ? beideSummen(REGEN, 0, da, da, s) : ''}${graph(REGEN, 0, 4, s)}${s.vorn}`); };
      passe(g, zeichne); const zeige = () => { da = 4; zeichne(); };
      felder(k, { felder: [{ vor: 'mindestens', nach: 'Liter', name: 'mindestens' }, { vor: 'höchstens', nach: 'Liter', name: 'höchstens' }],
        pruefe([a, b]) { const nein = gleich([a, b], [21, 31]);
          if (!nein.length) { zeige(); return { ok: true }; }
          if (a > b) return { ok: false, nein, text: 'Kann „mindestens“ größer sein als „höchstens“?' };
          if (a <= 21 && b >= 31) return { halb: true, text: 'Das stimmt. Geht es noch enger?' };
          return { ok: false, nein, text: a > 21 ? `Sind ${dl(a)} wirklich sicher?` : `Können es nicht auch mehr als ${dl(b)} sein?` }; },
        hilfe() { da = 1; zeichne(); return 'Das helle Rechteck zeigt, was in der ersten Minute mindestens dazukommt. Wofür steht das dunkle Stück darüber?'; },
        loese() { zeige(); return { werte: [21, 31], text: 'Mindestens 2 + 3 + 6 + 10 = 21 Liter, höchstens 3 + 6 + 10 + 12 = 31 Liter.' }; } });
    } },
    { titel: 'Welche Summe lässt sich nicht einstellen?', neu: 'Auch wer die Höhen irgendwo im Teilintervall abliest, landet immer zwischen beiden Grenzen.', baue(k) {
      k.text('Jetzt entscheidest du selbst, an welcher Stelle du in jeder Minute die Höhe abliest. Ziehe die vier Punkte und beobachte die Summe der Rechtecke.');
      const [g] = szene(k, false); g.insertAdjacentHTML('afterend', '<p class="stand"></p>'); const p = g.nextElementSibling;
      const zeig = (x) => { p.textContent = `Summe: ${zahl(Math.round(summe(x.map(REGEN), 1) * 10) / 10)} Liter`; };
      const z = stellenZiehen(g, { f: REGEN, a: 0, b: 4, n: 4, sys: () => regenSystem(g), start: [.3, 1.2, 2.3, 3.2], bewegt(x) { zeig(x); } }); zeig(z.x);
      const ein = (n) => `${n} Liter lassen sich einstellen. ${n === 26 ? 'Bekommst du sie hin?' : n < 26 ? 'Wie weit nach unten kommst du?' : 'Wie weit nach oben kommst du?'}`;
      auswahl(k, { quer: true, wahl: ['22 Liter', '26 Liter', '30 Liter', '33 Liter'], ok: 3, texte: [ein(22), ein(26), ein(30), ''], danach() { z.stelle([1, 2, 3, 4]); zeig(z.x); z.fest(); } });
    } },
    { titel: 'Mindestens 21, höchstens 31 Liter. Wie wird es genauer?', neu: 'Schmalere Rechtecke bringen die beiden Grenzen näher zusammen.', baue(k) {
      k.text('Verändere die Breite der Rechtecke, bis sich die beiden Zahlen um weniger als 1 Liter unterscheiden.');
      const B = [[2, '2 Minuten'], [4, '1 Minute'], [8, '30 Sekunden'], [16, '15 Sekunden'], [24, '10 Sekunden'], [48, '5 Sekunden']]; let i = 1;
      const [g] = szene(k, false); const r = document.createElement('div'); r.className = 'regler'; r.innerHTML = '<label>Breite eines Rechtecks <input type="range" min="0" max="5" step="1" value="1"></label><div class="zeile"><output></output><output></output></div>'; k.root.append(r);
      const x = r.querySelector('input'), [o1, o2] = r.querySelectorAll('output'), werte = () => { const h = hoehen(REGEN, 0, 4, B[i][0]); return [summe(h.u, 4 / B[i][0]), summe(h.o, 4 / B[i][0])]; };
      const zeichne = () => { const s = regenSystem(g), [u, o] = werte(); g.innerHTML = rahmen(s, `${beideSummen(REGEN, 0, 4, B[i][0], s)}${graph(REGEN, 0, 4, s)}${s.vorn}`); o1.textContent = `Breite: ${B[i][1]}`; o2.textContent = `mindestens ${zahl(u)}, höchstens ${zahl(o)} Liter`; x.setAttribute('aria-valuetext', B[i][1]); };
      passe(g, zeichne); x.addEventListener('input', () => { i = Number(x.value); zeichne(); p.aendern(); });
      const fest = () => { x.disabled = true; };
      const p = pruefen(k, { bereit: () => i !== 1, pruefe() { const [u, o] = werte(); if (o - u < 1) { fest(); return { ok: true }; } return { ok: false, text: `Jetzt unterscheiden sie sich ${i === 0 ? 'sogar' : 'noch'} um ${zahl(o - u)} Liter.` }; },
        hilfe: 'Schau auf die dunklen Stücke. Wann werden sie kleiner?', loese() { i = 5; x.value = 5; zeichne(); fest(); return 'Bei 5 Sekunden breiten Rechtecken unterscheiden sich beide Zahlen nur noch um 0,83 Liter.'; } });
    } },
  ] },
  { id: 'video', kurz: 'Wissen', art: 'rot', aufgaben: [ // Kasten als Bild aus der Übungsserie; der stumme Platzhalterfilm entfällt wie in Abschnitt 1
    { titel: '', neu: 'Das Gefundene bekommt Namen: Stützstelle, Zerlegungssumme, Untersumme, Obersumme.', baue(k) {
      k.root.innerHTML = kasten('wissen2', 'Wissensbox Zerlegungssummen', [2201, 2388]) + platz('Video 2');
      k.fertig('');
    } },
  ] },
  { id: 'genau', kurz: 'Genau hinsehen', aufgaben: [
    { titel: 'Stelle die Untersumme U₄ ein.', neu: 'Der kleinste Wert kann links, rechts oder mitten im Teilintervall stehen. Man muss in jedem Teilintervall einzeln nachsehen.', baue(k) {
      k.text('Ziehe in jedem Teilintervall die Stützstelle an die richtige Stelle.');
      const F = glatt([[0, 5, -1.2], [1, 3.6, -1.7], [2, 1.7, -1.6], [2.5, 1.2, 0], [3, 1.9, 2.3], [4, 5.2, 3.4]]), ZIEL = [1, 2, 2.5, 3], [g] = szene(k, false);
      const z = stellenZiehen(g, { f: F, a: 0, b: 4, n: 4, schritt: .125, sys: () => system({ W: breite(g), H: breite(g) < SCHMAL ? 250 : 290, mo: 40, x: [0, 4], y: [0, 6], xs: [1, 2, 3, 4], ys: [2, 4, 6], xl: 'x', yl: 'f(x)', mr: 26, mu: 30 }), start: [.5, 1.5, 2.25, 3.5], bewegt() { p.aendern(); } });
      let letzter = 0; const falsch = () => z.x.findIndex((x, i) => Math.abs(F(x) - F(ZIEL[i])) > .02);
      const rot = (i) => z.faerbe(z.x.map((_, j) => (j === i ? 'fill="var(--gold-soft)" fill-opacity=".8" stroke="#c9a02e" stroke-width="2"' : '')));
      const p = pruefen(k, { pruefe() { const i = falsch(); if (i < 0) { z.fest(); return { ok: true }; } letzter = i;
          return { ok: false, text: `Im ${i + 1}. Teilintervall gibt es noch einen kleineren Funktionswert.` }; },
        hilfe() { rot(letzter); return 'Fahre mit dem Punkt das ganze Teilintervall mit dem gelben Rechteck ab. Wo ist das Rechteck am niedrigsten?'; },
        loese() { z.stelle(ZIEL); z.fest(); return 'Solange der Graph fällt, steht der kleinste Wert rechts, danach links. Im dritten Teilintervall liegt er am Tiefpunkt, mitten im Teilintervall.'; } });
    } },
    { titel: 'Stelle einen Term für die Obersumme O₄ auf.', neu: 'Aus dem Bild wird ein Term: Breite ausklammern, Höhen mit f berechnen. Die Breite ist nicht mehr 1.', baue(k) {
      k.text(`Gegeben ist <em>f(x) = x² + 1</em> über [0; 2]. ${KARTEN_TEXT}`);
      const F = (x) => x * x + 1, [g] = szene(k, false); let art = '';
      const zeichne = () => { const s = system({ W: breite(g), H: breite(g) < SCHMAL ? 230 : 270, mo: 38, x: [0, 2], y: [0, 5.4], xs: [.5, 1, 1.5, 2], ys: [1, 2, 3, 4, 5], xl: 'x', yl: 'f(x)', gx: .5, mr: 26, mu: 30 }), h = hoehen(F, 0, 2, 4);
        g.innerHTML = rahmen(s, `${art ? (art === 'eins' ? rechteck(s, 1.5, 2, h.o[3], `fill="var(--blau)" fill-opacity=".2" ${RAND}`) : saeulen(h.o, 0, 2, s)) : ''}${graph(F, 0, 2, s)}${s.vorn}`); };
      passe(g, zeichne); const zeige = () => { art = 'alle'; zeichne(); }, SOLL = ['1,25', '2', '3,25', '5'];
      kaertchen(k, { muster: [['O₄ =', { art: 'zahl' }, '·'], ['(', { art: 'zahl' }, '+', { art: 'zahl' }], ['+', { art: 'zahl' }, '+', { art: 'zahl' }, ')']], vorrat: [{ art: 'zahl', werte: ['0,25', '0,5', '1', '1,25', '1,5', '2', '3,25', '4', '5'] }],
        pruefe([d, ...h]) { const fehlt = [...SOLL], nein = []; h.forEach((x, i) => { const j = fehlt.indexOf(x); if (j >= 0) fehlt.splice(j, 1); else nein.push(i + 1); });
          if (d === '0,5' && !nein.length) { zeige(); return { ok: true }; }
          const hs = h.map(zahlAus).sort((a, b) => a - b).join();
          if (hs === '1,1.25,2,3.25') return { ok: false, nein, text: 'Sind das in jedem Teilintervall die größten Funktionswerte?' };
          if (hs === '0.5,1,1.5,2') return { ok: false, nein: [1, 2, 3, 4], text: 'Das sind die Stellen auf der x-Achse. Wie hoch sind die Rechtecke?' };
          if (nein.length) return { ok: false, nein: d === '0,5' ? nein : [0, ...nein], text: 'Nicht jede Höhe passt zu einem Rechteck der Obersumme.' };
          return { ok: false, nein: [0], text: `Ist ein Rechteck ${d} breit?` }; },
        hilfe() { art = 'eins'; zeichne(); return 'Das Rechteck im letzten Teilintervall ist eingezeichnet. Wie breit und wie hoch ist es?'; },
        loese() { zeige(); return { werte: ['0,5', ...SOLL], text: 'Jedes Rechteck ist 0,5 breit. Der Graph steigt, also stehen die größten Werte rechts: f(0,5), f(1), f(1,5) und f(2).' }; } });
    } },
    { titel: 'Das Intervall [0; 4] wird in n gleich lange Teilintervalle zerlegt. Wo liegen die rechten Ränder?', neu: 'Statt einer festen Zahl steht jetzt n. Der i-te Rand wird allgemein beschrieben.', baue(k) {
      k.text(KARTEN_TEXT); const W = [['4/n', bruch('4', 'n')], ['n/4', bruch('n', '4')], ['3·4/n', `3 · ${bruch('4', 'n')}`], ['i·4/n', `i · ${bruch('4', 'n')}`], ['(i−1)·4/n', `(i − 1) · ${bruch('4', 'n')}`], ['i/n', bruch('i', 'n')]];
      const frage = { '4/n': '', 'n/4': 'Angenommen, es sind n = 8 Teilintervalle. Passt n : 4 dann als Länge?', '3·4/n': '', 'i·4/n': '', '(i−1)·4/n': 'Setze i = 1 ein. Ist das der rechte Rand des ersten Teilintervalls?', 'i/n': 'Setze i = n ein. Landest du am rechten Ende von [0; 4]?' };
      kaertchen(k, { satz: true, muster: [['Jedes Teilintervall ist', { art: 'aus' }, 'lang.'], 'Der rechte Rand', ['des dritten Teilintervalls ist', { art: 'aus' }, ','], ['der des i-ten Teilintervalls ist', { art: 'aus' }, '.']], vorrat: [{ art: 'aus', werte: W }],
        pruefe(w) { const soll = ['4/n', '3·4/n', 'i·4/n'], nein = w.map((x, i) => (x === soll[i] ? -1 : i)).filter((i) => i >= 0); if (!nein.length) return { ok: true };
          const i = nein[0]; return { ok: false, nein, text: i === 0 && w[0] !== 'n/4' ? 'Wie lang wäre ein Teilintervall bei n = 8? Passt dein Term dazu?' : i === 1 ? 'Wie viele Teilintervalle liegen links vom rechten Rand des dritten?' : frage[w[i]] || 'Setze i = 3 ein. Kommt der rechte Rand des dritten Teilintervalls heraus?' }; },
        hilfe: 'Rechne zuerst mit n = 8: Wie lang ist ein Teilintervall? Wo enden das erste, das zweite und das dritte?',
        loese: () => ({ werte: ['4/n', '3·4/n', 'i·4/n'], text: 'Bis zum rechten Rand des i-ten Teilintervalls sind es i Teilintervalle, jedes ist 4 : n lang.' }) });
    } },
  ] },
  { id: 'papier', kurz: 'Beispiele', aufgaben: [
    { titel: '', neu: 'Selbst zeichnen und aufschreiben.', baue(k) {
      k.text('Löse das Beispiel auf Papier. Trage danach deine Ergebnisse aus b) ein.');
      papier(k, { bild: 'b21', alt: 'Beispiel 2.1: Fläche unter der Normalparabel über [0; 4]. a) Rechtecke von U₄ und O₄ einzeichnen, b) U₄ und O₄ berechnen.', ml: 'bl21', video: 'Video 2.1',
        felder: [{ vor: '<em>U₄</em> =', name: 'U 4' }, { vor: '<em>O₄</em> =', name: 'O 4' }], einzeln: true,
        pruefe(w) { const nein = gleich(w, [14, 30], .01).filter((i) => !Number.isNaN(w[i])); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: w[0] === 30 && w[1] === 14 ? 'Welche der beiden Summen muss größer sein?' : '' }; },
        hilfe: 'Der Graph steigt. Welcher Rand liefert dann in jedem Teilintervall den kleinsten Wert, welcher den größten?' });
    } },
    { titel: '', neu: 'Terme für n Rechtecke, der Grenzwert für n gegen unendlich, und was daraus für die Fläche folgt.', baue(k) {
      k.text('Löse das Beispiel auf Papier. Trage danach deine Ergebnisse ein. Prüfe deinen Term aus e) an <em>b</em> = 6. Brüche schreibst du so: 5/3.');
      papier(k, { bild: 'b22', alt: 'Beispiel 2.2: Unendlich viele Rechtecke. Normalparabel über [0; 4]. a) Terme für Obersumme und Untersumme aufstellen, b) O₁₀₀ und U₁₀₀ berechnen, c) beide für n gegen unendlich untersuchen, d) auf den Flächeninhalt A schließen, e) auf [0; b] verallgemeinern.', ml: 'bl22', video: 'Video 2.2',
        felder: [{ vor: '<em>O₁₀₀</em> ≈', name: 'O 100' }, { vor: '<em>U₁₀₀</em> ≈', name: 'U 100' }, { neueZeile: true, vor: 'Grenzwert von <em>O<sub>n</sub></em>:', name: 'Grenzwert der Obersumme' }, { vor: 'Grenzwert von <em>U<sub>n</sub></em>:', name: 'Grenzwert der Untersumme' }, { neueZeile: true, vor: 'Flächeninhalt über [0; 6]:', name: 'Flächeninhalt über 0 bis 6' }], einzeln: true,
        pruefe(w) { const nein = gleich(w, [21.6544, 21.0144, 64 / 3, 64 / 3, 72], [.006, .006, .04, .04, .04]).filter((i) => !Number.isNaN(w[i])); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: Math.abs(w[0] - 21.0144) < .006 && Math.abs(w[1] - 21.6544) < .006 ? 'Welche der beiden Summen muss größer sein?' : nein[0] < 2 ? 'Setze <em>n</em> = 4 in deinen Term aus a) ein. Kommt der Wert aus Beispiel 2.1 heraus?' : nein[0] === 4 ? 'Setze <em>b</em> = 4 in deinen Term aus e) ein. Kommt der Flächeninhalt aus d) heraus?' : 'Vergleiche mit <em>U₁₀₀</em> und <em>O₁₀₀</em> aus b). Passt dein Grenzwert dazu?' }; },
        hilfe: '' });
    } },
  ] },
  { id: 'check', kurz: 'Kurzcheck', aufgaben: [
    { titel: 'Berechne die Untersumme U₃.', neu: 'Prüft: kleinste Werte bei fallendem Graphen, Breite nicht vergessen.', baue(k) {
      k.text('Der Graph gehört zu einer Funktion über [0; 6].'); const F = glatt([[0, 5, -.4], [2, 4, -.8], [4, 2, -.8], [6, 1, -.3]]), [g] = szene(k, false); let da = false;
      const zeichne = () => { const s = system({ W: breite(g), H: 250, mo: 38, x: [0, 6], y: [0, 5.5], xs: [2, 4, 6], ys: [1, 2, 3, 4, 5], xl: 'x', yl: 'f(x)', mr: 26, mu: 30 }); g.innerHTML = rahmen(s, `${da ? saeulen([4, 2, 1], 0, 6, s) : ''}${graph(F, 0, 6, s)}${[[0, 5], [2, 4], [4, 2], [6, 1]].map(([x, y]) => `<circle cx="${s.X(x)}" cy="${s.Y(y)}" r="5" fill="var(--graph)"/>`).join('')}${s.vorn}`); };
      passe(g, zeichne); const zeige = () => { da = true; zeichne(); };
      zahlFeld(k, { vor: '<em>U₃</em> =', nach: '', name: 'U 3', pruefe(w, n) { if (w === 14) { zeige(); return { ok: true }; } return { ok: false, text: n < 2 ? NOCH_NICHT : { 22: 'Sind das in jedem Teilintervall die kleinsten Funktionswerte?', 7: 'Wie breit ist ein Rechteck?', 11: 'Wie breit ist ein Rechteck?', 24: 'Das Intervall wird in 3 Teilintervalle zerlegt. Wie viele Rechtecke hast du addiert?' }[w] || NOCH_NICHT }; },
        hilfe() { zeige(); return 'Hier siehst du die drei Rechtecke der Untersumme.'; }, loese() { zeige(); return { wert: 14, text: 'U₃ = 2 · (4 + 2 + 1) = 14' }; } });
    } },
    { titel: 'Welche Werte sind für U₈ und O₈ möglich?', neu: 'Prüft: mehr Rechtecke, engere Grenzen, und beide auf der richtigen Seite.', baue(k) {
      k.text('Zu einer Fläche gehören <em>U₄</em> = 12 und <em>O₄</em> = 20. Jetzt wird jedes Teilintervall halbiert.');
      auswahl(k, { quer: true, ohneHilfe: true, wahl: ['<em>U₈</em> = 10, <em>O₈</em> = 18', '<em>U₈</em> = 14, <em>O₈</em> = 18', '<em>U₈</em> = 14, <em>O₈</em> = 22', '<em>U₈</em> = 6, <em>O₈</em> = 10'], ok: 1,
        texte: ['Kann die Untersumme kleiner werden, wenn man ein Teilintervall teilt?', '', 'Kann die Obersumme größer werden, wenn man ein Teilintervall teilt?', 'Aus jedem Rechteck werden zwei, die halb so breit sind. Halbiert sich dann die ganze Fläche?'] });
    } },
    { titel: 'Wie weit kommt man in diesen 8 Minuten ungefähr?', neu: 'Überträgt die Zerlegungssumme auf einen Weg.', baue(k) {
      k.text('Der Graph zeigt, wie sich die Geschwindigkeit ändert. Rechne mit vier Rechtecken und lies die Höhe jeweils in der Mitte ab.'); const [g] = szene(k, false); let da = false;
      const zeichne = () => { const s = system({ W: breite(g), H: breite(g) < SCHMAL ? 270 : 320, mo: 50, x: [0, 8], y: [0, 280], xs: [1, 2, 3, 4, 5, 6, 7, 8], ys: [40, 80, 120, 160, 200, 240], xl: 't in min', yl: 'v in Metern pro Minute', gy: 20, ml: 46, mr: 30, mu: 30 }); g.innerHTML = rahmen(s, `${da ? saeulen([1, 3, 5, 7].map(TEMPO), 0, 8, s) : ''}${graph(TEMPO, 0, 8, s)}${s.vorn}`); };
      passe(g, zeichne); const zeige = () => { da = true; zeichne(); };
      zahlFeld(k, { vor: 'ungefähr', nach: 'Meter', name: 'Weg in Metern', pruefe(w, n) { if (w >= 1440 && w <= 1600) { zeige(); return { ok: true }; } return { ok: false, text: n < 2 ? NOCH_NICHT : w >= 720 && w <= 800 ? 'Wie breit ist ein Rechteck?' : w > 1600 ? 'Wie weit käme man, wenn man 8 Minuten lang 200 Meter pro Minute zurücklegt?' : 'Wie weit kommt man in den ersten 2 Minuten ungefähr?' }; },
        hilfe() { zeige(); return 'Wie hoch und wie breit ist das erste Rechteck?'; }, loese() { zeige(); return { wert: 1520, text: '2 · (220 + 220 + 140 + 180) = 1520, also ungefähr 1500 Meter.' }; } });
    } },
  ] },
];

TEILE.push({
  id: '2', nr: '2', titel: 'Zerlegungssummen', unter: 'Untersumme und Obersumme', schluessel: 'serie10-abschnitt2-v2', schritte: SCHRITTE,
  schluss: { titel: 'Abschnitt 2 ist geschafft.', text: '<p>Du kannst jetzt Flächen berechnen, die krummlinig begrenzt sind. Weiter geht es mit den Übungen zu Abschnitt 2.</p>', knoepfe: [['2/ueben', 'Zu den Übungen'], ['3', 'Weiter mit Abschnitt 3']] },
  ueben: [{ titel: 'Übungen zu Abschnitt 2', liste: [
    { bild: 'u21', titel: '2.1 Lisa und Theo', ergebnis: 'a) <em>O₅</em> = 1,76 und <em>U₅</em> = 1,56; <em>O₅₀₀</em> ≈ 1,6677 und <em>U₅₀₀</em> ≈ 1,6657; b) 1,6657 ≤ <em>A</em> ≤ 1,6677; c) beide Grenzwerte sind 5/3', ml: 'l21' },
    { bild: 'u22', titel: '2.2 Annes Regel', ergebnis: 'a) Hier liefert der rechte Rand die Untersumme (bei 3 Rechtecken 13 statt 22).', ml: 'l22' },
    { bild: 'u23', titel: '2.3 Unterschiede stapeln', ergebnis: 'a) Ein Rechteck, <em>Δx</em> breit und <em>f(b) − f(a)</em> hoch; c) mindestens 641 Rechtecke', ml: 'l23' },
    { bild: 'u24', titel: '2.4 Schüttkegel', ergebnis: 'c) etwa 226 Tonnen', ml: 'l24' },
  ] }],
});
}
