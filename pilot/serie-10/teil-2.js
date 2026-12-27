// Abschnitt 2: Zerlegungssummen
'use strict';
{
/* ---------- Regentonne: Änderungsrate in Liter pro Minute, Unter- und Obersumme bei 1-Minuten-Streifen 21 und 31 ---------- */
const REGEN = glatt([[0, 2, .6], [1, 3, 2], [2, 6, 4], [3, 10, 3], [4, 12, .8]]);
const regenSystem = (el, H = 300) => system({ W: breite(el), H: breite(el) < SCHMAL ? H - 45 : H, mo: 50, x: [0, 4], y: [0, 13], xs: [1, 2, 3, 4], ys: [2, 3, 6, 10, 12], xl: 't in min', yl: 'Änderungsrate in Liter pro Minute', gx: .5, mr: 30, mu: 40 });
const hoehen = (f, a, b, n) => { const e = streifen(a, b, n).map(([u, v]) => extrem(f, u, v)); return { u: e.map((x) => x.min[1]), o: e.map((x) => x.max[1]), xu: e.map((x) => x.min[0]), xo: e.map((x) => x.max[0]) }; };
const summe = (hs, dx) => hs.reduce((x, y) => x + y, 0) * dx;
const leer = 'fill="none" stroke="var(--blau)" stroke-width="1.6" stroke-dasharray="6 5"';
const beideSummen = (f, a, b, n, s) => { const h = hoehen(f, a, b, n); return saeulen(h.o, a, b, s, n > 24 ? 'fill="var(--blau)" fill-opacity=".28"' : `fill="var(--blau)" fill-opacity=".28" ${RAND}`) + saeulen(h.u, a, b, s, n > 24 ? 'fill="#e8f0fd"' : `fill="#e8f0fd" ${RAND}`); };

// Punkte auf dem Graphen, einer je Streifen, waagerecht ziehbar. Das Rechteck geht mit.
function stellenZiehen(g, { f, a, b, n, sys, start, schritt = .1, bewegt, mehr = () => '' }) {
  const x = [...start]; let nr = null, farben = [], fest = false;
  const dx = (b - a) / n, rand = (i) => [a + i * dx, a + (i + 1) * dx];
  const zeichne = () => {
    const s = sys();
    g.innerHTML = rahmen(s, `${x.map((q, i) => rechteck(s, ...rand(i), f(q), farben[i] || `fill="var(--blau)" fill-opacity=".2" ${RAND}`)).join('')}${graph(f, a, b, s)}${s.vorn}${x.map((q, i) => `<path d="M${s.X(q)} ${s.Y(0)}V${s.Y(f(q))}" stroke="var(--blau)" stroke-width="1.6" stroke-dasharray="4 4"/>`).join('')}${mehr(s, x)}
      ${x.map((q, i) => `<g class="griff" data-g="${i}" tabindex="${fest ? -1 : 0}" role="slider" aria-label="Stützstelle im ${i + 1}. Streifen" aria-valuemin="${zahl(rand(i)[0])}" aria-valuemax="${zahl(rand(i)[1])}" aria-valuenow="${zahl(q)}"><circle cx="${s.X(q)}" cy="${s.Y(f(q))}" r="22" fill="transparent"/><circle class="ring" cx="${s.X(q)}" cy="${s.Y(f(q))}" r="${fest ? 6 : 11}" fill="${fest ? 'var(--blau)' : '#fff'}" stroke="var(--blau)" stroke-width="3"/></g>`).join('')}`);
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

/* ---------- Zwei Fragen (Anfang und Schluss) ---------- */
const TEMPO = glatt([[0, 160, 45], [1, 220, 50], [2, 250, 0], [3, 220, -42], [5, 140, -28], [5.8, 130, 0], [7, 180, 65], [8, 260, 80]]);
const parabelBild = (W, H = 220) => { const s = system({ W, H, x: [0, 4], y: [0, 17], xs: [1, 2, 3, 4], ys: [], xl: 'x', yl: 'y', gx: 9, gy: 99, ml: 26, mo: 34, mr: 20 }); return rahmen(s, `${flaecheUnter((x) => x * x, 0, 4, s)}${graph((x) => x * x, 0, 4.05, s)}${s.vorn}`); };
const tempoBild = (W, H = 220, voll = false) => { const s = system({ W, H, x: [0, 8], y: [0, 290], xs: [2, 4, 6], ys: [], xl: 't in min', yl: 'v', gx: 99, gy: 999, ml: 26, mo: 34, mr: 20 }); return rahmen(s, `${voll ? flaecheUnter(TEMPO, 0, 8, s) : ''}${graph(TEMPO, 0, 8, s)}${s.vorn}`); };

/* ---------- Video 2: Platzhalter nach dem Sprechskript ---------- */
const SEE2 = (t) => 100 + 15 * t * t;
const VIDEO2 = {
  dauer: 150,
  texte: [
    [0, 'Wie groß ist die Fläche unter der Parabel? Und wie weit kommt man bei wechselndem Tempo?'],
    [6, 'Auf den ersten Blick gar nichts. Aber denk an die Fahrradfahrt aus Beispiel 1.2.'],
    [13, 'Dort war der Weg die Fläche unter dem Graphen der Geschwindigkeit. Beide Fragen suchen also dasselbe: den Inhalt einer Fläche.'],
    [21, 'Nur sind es keine Dreiecke und Rechtecke mehr. Beide Flächen sind krummlinig begrenzt.'],
    [28, 'Nehmen wir einen Stausee. In 4 Stunden steigt der Zufluss von 100 auf 340 Kubikmeter pro Stunde.'],
    [35, 'Mit Rechtecken kennen wir uns aus. Also teilen wir die Zeit in 4 gleich breite Streifen.'],
    [42, 'Wie hoch soll ein Rechteck sein? Wir suchen uns eine Stelle im Streifen aus und lesen dort die Höhe ab. Sie heißt Stützstelle.'],
    [51, 'Nehmen wir immer die Mitte und addieren alle vier Rechtecke: 715 Kubikmeter. Das ist eine Zerlegungssumme.'],
    [60, 'Mit anderen Stützstellen bekommen wir eine andere Zahl.'],
    [66, 'Nehmen wir in jedem Streifen den kleinsten Funktionswert. Das ist die Untersumme: 610.'],
    [74, 'Nehmen wir in jedem Streifen den größten Funktionswert. Das ist die Obersumme: 850.'],
    [82, 'Der gesuchte Flächeninhalt A liegt immer dazwischen. Und jede andere Zerlegungssumme auch, so wie unsere 715.'],
    [91, 'Steht der kleinste Wert eigentlich immer links? Nimm die Frage mit.'],
    [97, 'Wir machen die Streifen schmaler. Mit 8 Streifen sind es 662,5 und 782,5.'],
    [105, 'Je schmaler ein Streifen ist, desto weniger unterscheiden sich der kleinste und der größte Wert.'],
    [113, 'Kommen sich beide beliebig nahe? Diese Frage heben wir uns noch auf.'],
    [119, 'Bei vielen Streifen schreiben wir die Summe kurz. Das Zeichen Sigma sagt: Addiere alle Rechtecke, vom ersten bis zum n-ten.'],
    [129, 'f von xᵢ ist die Höhe an der Stützstelle, Delta x ist die Breite. Höhe mal Breite, das ist ein Rechteck.'],
    [138, 'Beim Stausee sagt jeder Summand, wie viel Wasser in diesem Abschnitt ungefähr dazugekommen ist.'],
  ],
  halte: [
    { t: 13, frage: 'Wo steckte dort der Weg?', wahl: ['in der Höhe des Graphen', 'in der Steigung des Graphen', 'in der Fläche unter dem Graphen'], ok: 2 },
    { t: 60, frage: 'Wissen wir jetzt, wie viel Wasser wirklich dazugekommen ist?', wahl: ['Ja', 'Nein'], ok: 1 },
    { t: 129, frage: 'Welcher Teil des Rechtecks ist f(xᵢ)?', wahl: ['die Breite', 'die Höhe', 'der Inhalt'], ok: 1 },
  ],
};
function videoBild2(t) {
  if (t < 28) { const f = t >= 13; return `<svg viewBox="0 0 640 420"><g transform="translate(10 60)"><svg width="300" height="290" viewBox="0 0 300 290">${parabelBild(300, 290)}</svg></g><g transform="translate(330 60)"><svg width="300" height="290" viewBox="0 0 300 290">${tempoBild(300, 290, f)}</svg></g>
    <g font-size="20" font-weight="600" text-anchor="middle" fill="var(--ink)"><text x="160" y="42">Fläche</text><text x="480" y="42">Weg</text></g>${t >= 21 ? '<text x="320" y="392" text-anchor="middle" font-size="22" font-weight="600" fill="var(--orange)">krummlinig begrenzt</text>' : ''}</svg>`; }
  const s = system({ W: 470, H: 410, x: [0, 4], y: [0, 360], xs: [1, 2, 3, 4], ys: [100, 340], xl: 't in h', yl: 'Zufluss in m³/h', gy: 40, ml: 50, mr: 34, mo: 48, mu: 30 });
  let r = '', extra = '', stellen = [];
  const misch = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), mitte = [.5, 1.5, 2.5, 3.5], links = [0, 1, 2, 3], rechts = [1, 2, 3, 4];
  if (t >= 35 && t < 97) {
    stellen = t < 51 ? [0, 1, 2, 3].map((i) => i + .5 + .45 * Math.sin((t - 42) * .9 + i)) : t < 66 ? mitte : t < 74 ? misch(mitte, links, sanft(t, 66, 68)) : misch(links, rechts, sanft(t, 74, 76));
    if (t < 42) r = [1, 2, 3].map((x) => `<path d="M${s.X(x)} ${s.Y(0)}V${s.Y(SEE2(x))}" stroke="var(--blau)" stroke-width="2"/>`).join('');
    else r = stellen.map((x, i) => (t < 47 && i ? '' : rechteck(s, i, i + 1, SEE2(x), `fill="var(--blau)" fill-opacity=".2" ${RAND}`))).join('') + stellen.map((x, i) => (t < 47 && i ? '' : `<path d="M${s.X(x)} ${s.Y(0)}V${s.Y(SEE2(x))}" stroke="var(--blau)" stroke-width="1.6" stroke-dasharray="4 4"/><circle cx="${s.X(x)}" cy="${s.Y(SEE2(x))}" r="6" fill="var(--blau)"/>`)).join('');
  } else if (t >= 97) { const n = t < 105 ? 8 : t < 109 ? 16 : t < 119 ? 32 : 4; r = t < 119 ? beideSummen(SEE2, 0, 4, n, s) : saeulen(mitte.map(SEE2), 0, 4, s); if (t >= 119) extra = `<path d="M${s.X(2)} ${s.Y(SEE2(2.5))}H${s.X(3)}V${s.Y(0)}H${s.X(2)}Z" fill="var(--blau)" fill-opacity=".25"/>${t >= 129 ? marke(s.X(2.5), s.Y(100), 'f(x₃)') + marke(s.X(2.5), s.Y(18), 'Δx') : ''}`; }
  // Skala rechts: Wassermenge zwischen 600 und 860
  const Y = (v) => 360 - (v - 590) / 280 * 300, punkt = (v, n, f, ab) => (t >= ab ? `<path d="M520 ${Y(v)}H548" stroke="${f}" stroke-width="4"/><text x="556" y="${Y(v) + 6}" font-size="18" font-weight="600" fill="${f}">${n}</text>` : '');
  const skala = t >= 51 && t < 119 ? `<text x="534" y="36" text-anchor="middle" font-size="16" fill="var(--muted)">Summe in m³</text><path d="M534 50V370" stroke="var(--tinte)" stroke-width="1.5"/>${t < 97 ? punkt(715, '715', 'var(--tinte)', 51) + punkt(610, '610', 'var(--blau)', 67) + punkt(850, '850', 'var(--blau)', 75) : t < 105 ? punkt(662.5, '662,5', 'var(--blau)', 97) + punkt(782.5, '782,5', 'var(--blau)', 97) : t < 109 ? punkt(690.625, 'U₁₆', 'var(--blau)', 105) + punkt(750.625, 'O₁₆', 'var(--blau)', 105) : punkt(705.16, 'U₃₂', 'var(--blau)', 109) + punkt(735.16, 'O₃₂', 'var(--blau)', 109)}` : '';
  const formel = t >= 119 ? `<g font-family="Times New Roman, serif" fill="var(--ink)" text-anchor="middle"><text x="555" y="190" font-size="26">S<tspan dy="6" font-size="17">n</tspan><tspan dy="-6"> =</tspan></text><text x="555" y="250" font-size="46">Σ</text><text x="555" y="212" font-size="15">n</text><text x="555" y="272" font-size="15">i=1</text><text x="555" y="312" font-size="25">f(xᵢ) · Δx</text></g>` : '';
  return `<svg viewBox="0 0 640 420">${MUSTER}${s.hinten}${r}${extra}${graph(SEE2, 0, 4, s)}${s.vorn}${skala}${formel}</svg>`;
}

/* ---------- Wissen 2 ---------- */
const WF = (x) => .42 + .13 * x * x;
function wissenBild(art) {
  const s = system({ W: 220, H: 190, x: [0, 5], y: [0, 3.9], xs: [[1, 'a'], [5, 'b']], ys: [], xl: '', yl: 'y', gx: 9, gy: 9, ml: 24, mr: 14, mo: 30, mu: 28 });
  const st = streifen(1, 5, 4), h = hoehen(WF, 1, 5, 4), xs = [1.6, 2.3, 3.75, 4.5];
  const hs = art === 'U' ? h.u : art === 'O' ? h.o : xs.map(WF);
  return rahmen(s, `${st.map(([u, v], i) => rechteck(s, u, v, hs[i], `fill="var(--blau)" fill-opacity=".2" ${RAND}`)).join('')}${art ? '' : xs.map((x) => `<path d="M${s.X(x)} ${s.Y(0)}V${s.Y(WF(x))}" stroke="var(--blau)" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="${s.X(x)}" cy="${s.Y(WF(x))}" r="4" fill="var(--blau)"/>`).join('')}${graph(WF, .1, 5, s, 'var(--graph)', 1.8)}${s.vorn}`);
}
const wissen2 = () => `<div class="wissen"><h3>Zerlegungssummen</h3>
  <h4>Wie kann man den Inhalt einer Fläche berechnen, die krummlinig begrenzt ist?</h4>
  <p>Man teilt [<em>a</em>; <em>b</em>] in <em>n</em> gleich breite Streifen der Breite <em>Δx</em> = ${bruch('<em>b − a</em>', '<em>n</em>')} und wählt in jedem Streifen eine <i class="begriff">Stützstelle</i> <em>xᵢ</em>. Die Summe</p>
  <p class="stand"><em>S<sub>n</sub> = f(x₁) · Δx + f(x₂) · Δx + … + f(x<sub>n</sub>) · Δx = <span class="sigma"><small>n</small>Σ<small>i=1</small></span> f(xᵢ) · Δx</em></p><p>heißt <i class="begriff">Zerlegungssumme</i>.</p>
  <div class="dreier"><figure>${wissenBild('')}<figcaption><b>Zerlegungssumme <em>S<sub>n</sub></em></b>Die Stützstelle liegt <i>irgendwo</i> im Streifen.</figcaption></figure><figure>${wissenBild('U')}<figcaption><b>Untersumme <em>U<sub>n</sub></em></b>In jedem Streifen ist <em>f(xᵢ)</em> der <i>kleinste</i> Funktionswert.</figcaption></figure><figure>${wissenBild('O')}<figcaption><b>Obersumme <em>O<sub>n</sub></em></b>In jedem Streifen ist <em>f(xᵢ)</em> der <i>größte</i> Funktionswert.</figcaption></figure></div>
  <h4>Wie liest man eine solche Summe?</h4><p>Jeder Summand ist ein Produkt, nämlich Höhe mal Breite. Deshalb heißt eine Zerlegungssumme auch <i class="begriff">Produktsumme</i>. Ist <em>f</em> eine Änderungsrate, so gibt jeder Summand an, um wie viel sich der Bestand in diesem Abschnitt ungefähr ändert.</p>
  <h4>Satz: Einschließung</h4><p>Bei jeder Anzahl <em>n</em> von Streifen liegen der gesuchte Flächeninhalt <em>A</em> und jede Zerlegungssumme <em>S<sub>n</sub></em> zwischen Untersumme und Obersumme:</p><p class="stand"><em>U<sub>n</sub> ≤ A ≤ O<sub>n</sub></em> &nbsp;und&nbsp; <em>U<sub>n</sub> ≤ S<sub>n</sub> ≤ O<sub>n</sub></em></p><p>Je mehr Streifen man wählt, desto näher rücken <em>U<sub>n</sub></em> und <em>O<sub>n</sub></em> zusammen.</p>
  <p><i>Achtung:</i> Der linke Rand liefert nur dann den kleinsten Wert, wenn der Graph steigt.</p></div>`;

/* ---------- Die Schritte ---------- */
const dl = (n) => `${zahl(n)} Liter`;
const SCHRITTE = [
  { id: 'frage', kurz: 'Frage', art: 'orange', aufgaben: [
    { titel: 'Was haben diese beiden Fragen gemeinsam?', neu: 'Neugier: Zwei Fragen, die nichts miteinander zu tun zu haben scheinen. Eigene Idee festhalten.', baue(k) {
      const d = document.createElement('div'); d.className = 'zweier'; d.innerHTML = '<figure><figcaption>Wie groß ist die Fläche unter der Parabel?</figcaption><div></div></figure><figure><figcaption>Wie weit kommt man bei wechselndem Tempo?</figcaption><div></div></figure>'; k.root.append(d);
      const [l, r] = d.querySelectorAll('div'); passe(d, () => { l.innerHTML = parabelBild(breite(l)); r.innerHTML = tempoBild(breite(r)); });
      const t = document.createElement('div'); t.innerHTML = '<textarea rows="2" aria-label="Deine Idee" placeholder="Deine Idee, in ein paar Worten"></textarea><div class="knoepfe"><button type="button" disabled>Merken</button></div>'; k.root.append(t);
      const x = t.querySelector('textarea'), b = t.querySelector('button'); x.value = k.merk.idee || ''; const an = () => { b.disabled = x.value.trim().length < 3; }; an(); x.addEventListener('input', an);
      b.addEventListener('click', () => { k.merke('idee', x.value.trim()); x.disabled = true; b.parentElement.remove(); k.fertig('Gemerkt. Nach dem Video siehst du deine Idee wieder.'); });
    } },
  ] },
  { id: 'dazu', kurz: 'Ausprobieren', aufgaben: [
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
    { titel: 'Wie viel Wasser kommt in allen 4 Minuten dazu?', neu: 'Die Grenzen aller Streifen werden addiert: So entsteht eine untere und eine obere Summe.', baue(k) {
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
    { titel: 'Welche Summe lässt sich nicht einstellen?', neu: 'Auch wer die Höhen irgendwo im Streifen abliest, landet immer zwischen beiden Grenzen.', baue(k) {
      k.text('Jetzt entscheidest du selbst, an welcher Stelle du in jeder Minute die Höhe abliest. Ziehe die vier Punkte und beobachte die Summe der Rechtecke.');
      const [g] = szene(k, false); g.insertAdjacentHTML('afterend', '<p class="stand"></p>'); const p = g.nextElementSibling;
      const zeig = (x) => { p.textContent = `Summe: ${zahl(Math.round(summe(x.map(REGEN), 1) * 10) / 10)} Liter`; };
      const z = stellenZiehen(g, { f: REGEN, a: 0, b: 4, n: 4, sys: () => regenSystem(g), start: [.3, 1.2, 2.3, 3.2], bewegt(x) { zeig(x); } }); zeig(z.x);
      const ein = (n) => `${n} Liter lassen sich einstellen. ${n === 26 ? 'Bekommst du sie hin?' : n < 26 ? 'Wie weit nach unten kommst du?' : 'Wie weit nach oben kommst du?'}`;
      auswahl(k, { quer: true, wahl: ['22 Liter', '26 Liter', '30 Liter', '33 Liter'], ok: 3, texte: [ein(22), ein(26), ein(30), ''], danach() { z.stelle([1, 2, 3, 4]); zeig(z.x); z.fest(); } });
    } },
    { titel: 'Mindestens 21, höchstens 31 Liter. Wie wird es genauer?', neu: 'Schmalere Streifen bringen die beiden Grenzen näher zusammen.', baue(k) {
      k.text('Verändere die Streifen, bis sich die beiden Zahlen um weniger als 1 Liter unterscheiden.');
      const B = [[2, '2 Minuten'], [4, '1 Minute'], [8, '30 Sekunden'], [16, '15 Sekunden'], [24, '10 Sekunden'], [48, '5 Sekunden']]; let i = 1;
      const [g] = szene(k, false); const r = document.createElement('div'); r.className = 'regler'; r.innerHTML = '<label>Breite eines Streifens <input type="range" min="0" max="5" step="1" value="1"></label><div class="zeile"><output></output><output></output></div>'; k.root.append(r);
      const x = r.querySelector('input'), [o1, o2] = r.querySelectorAll('output'), werte = () => { const h = hoehen(REGEN, 0, 4, B[i][0]); return [summe(h.u, 4 / B[i][0]), summe(h.o, 4 / B[i][0])]; };
      const zeichne = () => { const s = regenSystem(g), [u, o] = werte(); g.innerHTML = rahmen(s, `${beideSummen(REGEN, 0, 4, B[i][0], s)}${graph(REGEN, 0, 4, s)}${s.vorn}`); o1.textContent = `Ein Streifen: ${B[i][1]}`; o2.textContent = `mindestens ${zahl(u)}, höchstens ${zahl(o)} Liter`; x.setAttribute('aria-valuetext', B[i][1]); };
      passe(g, zeichne); x.addEventListener('input', () => { i = Number(x.value); zeichne(); p.aendern(); });
      const fest = () => { x.disabled = true; };
      const p = pruefen(k, { bereit: () => i !== 1, pruefe() { const [u, o] = werte(); if (o - u < 1) { fest(); return { ok: true }; } return { ok: false, text: `Jetzt unterscheiden sie sich ${i === 0 ? 'sogar' : 'noch'} um ${zahl(o - u)} Liter.` }; },
        hilfe: 'Schau auf die dunklen Stücke. Wann werden sie kleiner?', loese() { i = 5; x.value = 5; zeichne(); fest(); return 'Bei Streifen von 5 Sekunden unterscheiden sich beide Zahlen nur noch um 0,83 Liter.'; } });
    } },
  ] },
  { id: 'video', kurz: 'Video und Wissen', art: 'rot', aufgaben: [
    { titel: 'Wie berechnet man eine Fläche, die krummlinig begrenzt ist?', neu: 'Das Gefundene bekommt Namen: Stützstelle, Zerlegungssumme, Untersumme, Obersumme.', baue(k) {
      k.text('Das Video hält dreimal an und stellt dir eine Frage. Danach öffnet sich der Wissenskasten.');
      const f = document.createElement('div'), w = document.createElement('div'); k.root.append(f, w);
      f.insertAdjacentHTML('afterend', '<p class="leise" style="margin-top:10px">Platzhalter für den Test: stumm, nach dem Sprechskript zu Video 2. Später steht hier das gesprochene Video.</p>');
      const auf = () => { w.innerHTML = `${k.merk.idee ? '<p class="idee"></p>' : ''}${wissen2()}`; if (k.merk.idee) w.firstChild.textContent = `Deine Idee zu den beiden Fragen: ${k.merk.idee}`; };
      if (k.merk.video) auf();
      k.film = film(f, VIDEO2, videoBild2, { gesehen: k.merk.video, onEnde() { if (!w.innerHTML) { auf(); w.lastElementChild.classList.add('auf'); } k.merke('video', true); k.fertig('Der Wissenskasten bleibt ab jetzt offen. Du musst beim ersten Lesen nicht alles behalten.'); } });
      if (k.merk.video) k.fertig('Das Video hast du schon gesehen.');
    } },
  ] },
  { id: 'genau', kurz: 'Genau hinsehen', aufgaben: [
    { titel: 'Stelle die Untersumme U₄ ein.', neu: 'Der kleinste Wert kann links, rechts oder mitten im Streifen stehen. Man muss in jedem Streifen einzeln nachsehen.', baue(k) {
      k.text('Ziehe in jedem Streifen die Stützstelle an die richtige Stelle.');
      const F = glatt([[0, 5, -1.2], [1, 3.6, -1.7], [2, 1.7, -1.6], [2.5, 1.2, 0], [3, 1.9, 2.3], [4, 5.2, 3.4]]), ZIEL = [1, 2, 2.5, 3], [g] = szene(k, false);
      const z = stellenZiehen(g, { f: F, a: 0, b: 4, n: 4, schritt: .125, sys: () => system({ W: breite(g), H: breite(g) < SCHMAL ? 250 : 290, mo: 40, x: [0, 4], y: [0, 6], xs: [1, 2, 3, 4], ys: [2, 4, 6], xl: 'x', yl: 'f(x)', mr: 26, mu: 30 }), start: [.5, 1.5, 2.25, 3.5], bewegt() { p.aendern(); } });
      let letzter = 0; const falsch = () => z.x.findIndex((x, i) => Math.abs(F(x) - F(ZIEL[i])) > .02);
      const rot = (i) => z.faerbe(z.x.map((_, j) => (j === i ? 'fill="var(--gold-soft)" fill-opacity=".8" stroke="#c9a02e" stroke-width="2"' : '')));
      const p = pruefen(k, { pruefe() { const i = falsch(); if (i < 0) { z.fest(); return { ok: true }; } letzter = i;
          return { ok: false, text: `Im ${i + 1}. Streifen gibt es noch einen kleineren Funktionswert.` }; },
        hilfe() { rot(letzter); return 'Fahre mit dem Punkt den ganzen gelben Streifen ab. Wo ist das Rechteck am niedrigsten?'; },
        loese() { z.stelle(ZIEL); z.fest(); return 'Solange der Graph fällt, steht der kleinste Wert rechts, danach links. Im dritten Streifen liegt er am Tiefpunkt, mitten im Streifen.'; } });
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
          if (hs === '1,1.25,2,3.25') return { ok: false, nein, text: 'Sind das in jedem Streifen die größten Funktionswerte?' };
          if (hs === '0.5,1,1.5,2') return { ok: false, nein: [1, 2, 3, 4], text: 'Das sind die Stellen auf der x-Achse. Wie hoch sind die Rechtecke?' };
          if (nein.length) return { ok: false, nein: d === '0,5' ? nein : [0, ...nein], text: 'Nicht jede Höhe passt zu einem Rechteck der Obersumme.' };
          return { ok: false, nein: [0], text: `Ist ein Streifen ${d} breit?` }; },
        hilfe() { art = 'eins'; zeichne(); return 'Das Rechteck im letzten Streifen ist eingezeichnet. Wie breit und wie hoch ist es?'; },
        loese() { zeige(); return { werte: ['0,5', ...SOLL], text: 'Jeder Streifen ist 0,5 breit. Der Graph steigt, also stehen die größten Werte rechts: f(0,5), f(1), f(1,5) und f(2).' }; } });
    } },
    { titel: 'Das Intervall [0; 4] wird in n gleich breite Streifen zerlegt. Wo liegen die rechten Ränder?', neu: 'Statt einer festen Zahl steht jetzt n. Der i-te Rand wird allgemein beschrieben.', baue(k) {
      k.text(KARTEN_TEXT); const W = [['4/n', bruch('4', 'n')], ['n/4', bruch('n', '4')], ['3·4/n', `3 · ${bruch('4', 'n')}`], ['i·4/n', `i · ${bruch('4', 'n')}`], ['(i−1)·4/n', `(i − 1) · ${bruch('4', 'n')}`], ['i/n', bruch('i', 'n')]];
      const frage = { '4/n': '', 'n/4': 'Angenommen, es sind n = 8 Streifen. Passt n : 4 dann als Breite?', '3·4/n': '', 'i·4/n': '', '(i−1)·4/n': 'Setze i = 1 ein. Ist das der rechte Rand des ersten Streifens?', 'i/n': 'Setze i = n ein. Landest du am rechten Ende von [0; 4]?' };
      kaertchen(k, { satz: true, muster: [['Jeder Streifen ist', { art: 'aus' }, 'breit.'], 'Der rechte Rand', ['des dritten Streifens ist', { art: 'aus' }, ','], ['der des i-ten Streifens ist', { art: 'aus' }, '.']], vorrat: [{ art: 'aus', werte: W }],
        pruefe(w) { const soll = ['4/n', '3·4/n', 'i·4/n'], nein = w.map((x, i) => (x === soll[i] ? -1 : i)).filter((i) => i >= 0); if (!nein.length) return { ok: true };
          const i = nein[0]; return { ok: false, nein, text: i === 0 && w[0] !== 'n/4' ? 'Wie breit wäre ein Streifen bei n = 8? Passt dein Term dazu?' : i === 1 ? 'Wie viele Streifen liegen links vom rechten Rand des dritten Streifens?' : frage[w[i]] || 'Setze i = 3 ein. Kommt der rechte Rand des dritten Streifens heraus?' }; },
        hilfe: 'Rechne zuerst mit n = 8: Wie breit ist ein Streifen? Wo enden der erste, der zweite und der dritte?',
        loese: () => ({ werte: ['4/n', '3·4/n', 'i·4/n'], text: 'Bis zum rechten Rand des i-ten Streifens sind es i Streifen, jeder ist 4 : n breit.' }) });
    } },
  ] },
  { id: 'papier', kurz: 'Auf Papier', aufgaben: [
    { titel: 'Jetzt du, auf Papier.', neu: 'Selbst zeichnen und aufschreiben. Neu in c): 100 Streifen mit dem Summenbefehl.', baue(k) {
      k.text('Löse Beispiel 2.1 ganz auf Papier. Trage danach deine Ergebnisse aus b) und c) ein.');
      papier(k, { bild: 'b21', alt: 'Beispiel 2.1: Fläche unter der Normalparabel über [0; 4]. a) U₄ und O₄ einzeichnen, b) berechnen, c) U₁₀₀ und O₁₀₀ mit dem Taschenrechner berechnen und den Flächeninhalt schätzen.', ml: 'bl21', video: 'Video 2.1',
        felder: [['<em>U₄</em> =', 'U 4'], ['<em>O₄</em> =', 'O 4'], ['<em>U₁₀₀</em> ≈', 'U 100'], ['<em>O₁₀₀</em> ≈', 'O 100']].map(([vor, name]) => ({ vor, name })),
        pruefe(w) { const nein = gleich(w, [14, 30, 21.0144, 21.6544], [.01, .01, .06, .06]); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: w[0] === 30 && w[1] === 14 ? 'Welche der beiden Summen muss größer sein?' : w[2] > 400 || w[3] > 400 || (w[2] > 100 && !nein.includes(0)) ? 'Hast du an die Breite der Streifen gedacht?' : 'Die gelben Felder stimmen noch nicht.' }; },
        hilfe: 'Der Graph steigt. Welcher Rand liefert dann in jedem Streifen den kleinsten Wert, welcher den größten?',
        loese: () => ({ werte: [14, 30, '21,0144', '21,6544'], text: 'U₄ = 14 und O₄ = 30, U₁₀₀ ≈ 21,0144 und O₁₀₀ ≈ 21,6544. Den ganzen Weg zeigt die Musterlösung.' }) });
    } },
    { titel: 'Und mit unendlich vielen Streifen?', neu: 'Der Grenzwert für n gegen unendlich, und was daraus für die Fläche folgt.', baue(k) {
      k.text('Löse Beispiel 2.2 auf Papier. Trage danach die beiden Grenzwerte ein. Prüfe dein Ergebnis aus d) an <em>b</em> = 6. Brüche schreibst du so: 5/3.');
      papier(k, { bild: 'b22', alt: 'Beispiel 2.2: Unendlich viele Streifen. Für die Normalparabel über [0; 4] einen Term für die Obersumme aufstellen, die Grenzwerte von Obersumme und Untersumme bestimmen, daraus auf den Flächeninhalt schließen und auf [0; b] verallgemeinern.', ml: 'bl22', video: 'Video 2.2',
        felder: [{ vor: 'Grenzwert von <em>O<sub>n</sub></em>:', name: 'Grenzwert der Obersumme' }, { vor: 'Grenzwert von <em>U<sub>n</sub></em>:', name: 'Grenzwert der Untersumme' }, { vor: 'Flächeninhalt über [0; 6]:', name: 'Flächeninhalt über 0 bis 6' }],
        pruefe(w) { const nein = gleich(w, [64 / 3, 64 / 3, 72], .04); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: nein.length === 1 && nein[0] === 2 ? 'Setze b = 4 in deinen Term aus d) ein. Kommt der Flächeninhalt aus c) heraus?' : nein.includes(0) ? 'Vergleiche mit U₁₀₀ und O₁₀₀ aus Beispiel 2.1. Passt dein Grenzwert der Obersumme dazu?' : 'Die Untersumme liegt immer unter der Obersumme. Passt dein Grenzwert zu U₁₀₀?' }; },
        hilfe: 'Jede Höhe ist das Quadrat eines rechten Randes, zum Beispiel (3 · 4 : n)². Was lässt sich aus allen Summanden ausklammern?',
        loese: () => ({ werte: ['64/3', '64/3', 72], text: 'Beide Grenzwerte sind 64/3, über [0; 6] sind es 72 Flächeneinheiten. Den ganzen Weg zeigt die Musterlösung.' }) });
    } },
  ] },
  { id: 'check', kurz: 'Kurzcheck', aufgaben: [
    { titel: 'Berechne die Untersumme U₃.', neu: 'Prüft: kleinste Werte bei fallendem Graphen, Breite nicht vergessen.', baue(k) {
      k.text('Der Graph gehört zu einer Funktion über [0; 6].'); const F = glatt([[0, 5, -.4], [2, 4, -.8], [4, 2, -.8], [6, 1, -.3]]), [g] = szene(k, false); let da = false;
      const zeichne = () => { const s = system({ W: breite(g), H: 250, mo: 38, x: [0, 6], y: [0, 5.5], xs: [2, 4, 6], ys: [1, 2, 3, 4, 5], xl: 'x', yl: 'f(x)', mr: 26, mu: 30 }); g.innerHTML = rahmen(s, `${da ? saeulen([4, 2, 1], 0, 6, s) : ''}${graph(F, 0, 6, s)}${[[0, 5], [2, 4], [4, 2], [6, 1]].map(([x, y]) => `<circle cx="${s.X(x)}" cy="${s.Y(y)}" r="5" fill="var(--graph)"/>`).join('')}${s.vorn}`); };
      passe(g, zeichne); const zeige = () => { da = true; zeichne(); };
      zahlFeld(k, { vor: '<em>U₃</em> =', nach: '', name: 'U 3', pruefe(w, n) { if (w === 14) { zeige(); return { ok: true }; } return { ok: false, text: n < 2 ? NOCH_NICHT : { 22: 'Sind das in jedem Streifen die kleinsten Funktionswerte?', 7: 'Wie breit ist ein Streifen?', 11: 'Wie breit ist ein Streifen?', 24: 'Das Intervall wird in 3 Streifen zerlegt. Wie viele Rechtecke hast du addiert?' }[w] || NOCH_NICHT }; },
        hilfe() { zeige(); return 'Hier siehst du die drei Rechtecke der Untersumme.'; }, loese() { zeige(); return { wert: 14, text: 'U₃ = 2 · (4 + 2 + 1) = 14' }; } });
    } },
    { titel: 'Welche Werte sind für U₈ und O₈ möglich?', neu: 'Prüft: mehr Streifen, engere Grenzen, und beide auf der richtigen Seite.', baue(k) {
      k.text('Zu einer Fläche gehören <em>U₄</em> = 12 und <em>O₄</em> = 20. Jetzt wird jeder Streifen halbiert.');
      auswahl(k, { quer: true, ohneHilfe: true, wahl: ['<em>U₈</em> = 10, <em>O₈</em> = 18', '<em>U₈</em> = 14, <em>O₈</em> = 18', '<em>U₈</em> = 14, <em>O₈</em> = 22', '<em>U₈</em> = 6, <em>O₈</em> = 10'], ok: 1,
        texte: ['Kann die Untersumme kleiner werden, wenn man einen Streifen teilt?', '', 'Kann die Obersumme größer werden, wenn man einen Streifen teilt?', 'Aus jedem Streifen werden zwei, die halb so breit sind. Halbiert sich dann die ganze Fläche?'] });
    } },
    { titel: 'Zurück zur zweiten Frage: Wie weit kommt man in diesen 8 Minuten ungefähr?', art: 'orange', neu: 'Überträgt die Zerlegungssumme auf einen Weg und löst die Frage vom Anfang ein.', baue(k) {
      k.text('Rechne mit vier Streifen und lies die Höhe jeweils in der Mitte ab.'); const [g] = szene(k, false); let da = false;
      const zeichne = () => { const s = system({ W: breite(g), H: breite(g) < SCHMAL ? 270 : 320, mo: 50, x: [0, 8], y: [0, 280], xs: [1, 2, 3, 4, 5, 6, 7, 8], ys: [40, 80, 120, 160, 200, 240], xl: 't in min', yl: 'v in Metern pro Minute', gy: 20, ml: 46, mr: 30, mu: 30 }); g.innerHTML = rahmen(s, `${da ? saeulen([1, 3, 5, 7].map(TEMPO), 0, 8, s) : ''}${graph(TEMPO, 0, 8, s)}${s.vorn}`); };
      passe(g, zeichne); const zeige = () => { da = true; zeichne(); };
      zahlFeld(k, { vor: 'ungefähr', nach: 'Meter', name: 'Weg in Metern', pruefe(w, n) { if (w >= 1440 && w <= 1600) { zeige(); return { ok: true }; } return { ok: false, text: n < 2 ? NOCH_NICHT : w >= 720 && w <= 800 ? 'Wie breit ist ein Streifen?' : w > 1600 ? 'Wie weit käme man, wenn man 8 Minuten lang 200 Meter pro Minute zurücklegt?' : 'Wie weit kommt man in den ersten 2 Minuten ungefähr?' }; },
        hilfe() { zeige(); return 'Wie hoch und wie breit ist das erste Rechteck?'; }, loese() { zeige(); return { wert: 1520, text: '2 · (220 + 220 + 140 + 180) = 1520, also ungefähr 1500 Meter.' }; } });
    } },
  ] },
];

TEILE.push({
  id: '2', nr: '2', titel: 'Zerlegungssummen', unter: 'Was haben diese beiden Fragen gemeinsam?', schluessel: 'serie10-abschnitt2-v1', schritte: SCHRITTE,
  schluss: { titel: 'Abschnitt 2 ist geschafft.', text: '<p>Du kannst jetzt Flächen berechnen, die krummlinig begrenzt sind. Weiter geht es mit den Übungen zu Abschnitt 2.</p>', knoepfe: [['2/ueben', 'Zu den Übungen'], ['3', 'Weiter mit Abschnitt 3']] },
  ueben: [{ titel: 'Übungen zu Abschnitt 2', liste: [
    { bild: 'u21', titel: '2.1 Lisa und Theo', ergebnis: 'a) <em>O₅</em> = 1,76 und <em>U₅</em> = 1,56; <em>O₅₀₀</em> ≈ 1,6677 und <em>U₅₀₀</em> ≈ 1,6657; b) 1,6657 ≤ <em>A</em> ≤ 1,6677; c) beide Grenzwerte sind 5/3', ml: 'l21' },
    { bild: 'u22', titel: '2.2 Annes Regel', ergebnis: 'a) Hier liefert der rechte Rand die Untersumme (bei 3 Streifen 13 statt 22).', ml: 'l22' },
    { bild: 'u23', titel: '2.3 Unterschiede stapeln', ergebnis: 'a) Ein Rechteck, <em>Δx</em> breit und <em>f(b) − f(a)</em> hoch; c) mindestens 641 Streifen', ml: 'l23' },
    { bild: 'u24', titel: '2.4 Schüttkegel', ergebnis: 'c) etwa 226 Tonnen', ml: 'l24' },
  ] }],
});
}
