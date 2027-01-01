// Abschnitt 2: Zerlegungssummen
'use strict';
{
/* ---------- Erkunden 2.1: noch einmal der Stausee. Mengen in Tausend m³, um 0 Uhr ist Platz für 50, bis 14 Uhr kommen 52,8 dazu ---------- */
const PLATZ = 50, VOLL_UM = SEE.findIndex((v) => v >= PLATZ) / 10, ZWEI = Array.from({ length: 7 }, (_, i) => [2 * i, 2 * i + 2]), GUT = [1.9, 3.2, 4.7, 5.8, 5.6, 3.8, 1.3];
const seeMass = (i) => { const e = extrem(seeRate, ...ZWEI[i]); return [e.min[1], e.max[1]]; };
const inMass = (i, h) => { const [u, o] = seeMass(i); return h >= u - .05 && h <= o + .05; };
const seeSystem = (el) => { const W = breite(el), eng = W < SCHMAL, s = system({ W, H: eng ? 290 : 330, mo: 46, mu: 48, x: [0, 14], y: [0, 7], xs: [2, 4, 6, 8, 10, 12, 14], ys: [1, 2, 3, 4, 5, 6], xl: '', yl: 'Änderungsrate in 1000 m³/h', gx: 2, ml: 36, mr: 22 }); // „Uhrzeit“ steht in einer eigenen Zeile unter den Zahlen
  s.vorn += `<text x="${s.X(14) + 8}" y="${s.Y(0) + 40}" text-anchor="end" font-size="14" fill="var(--tinte)">Uhrzeit</text>`; return s; };
const tausend = (v) => `${zahl(Math.round(v * 10) * 100).replace(/(\d\d)(\d{3})$/, '$1\u00a0$2')}\u00a0m³`;

// Stausee im Schnitt: menge = seit 0 Uhr dazugekommen. Über der Mauerkrone fließt das Wasser ab.
function stauseeBild({ menge = 0, text = '', platz = true }) {
  const krone = 52, start = 138, y = Math.max(krone, start - menge / PLATZ * (start - krone)), ueber = menge > PLATZ;
  return `<svg class="becken" viewBox="0 0 240 206" role="img" aria-label="Stausee im Schnitt${ueber ? ', das Wasser läuft über die Mauer' : ''}"><defs><linearGradient id="tief" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6db9ee"/><stop offset="1" stop-color="#2f7fc6"/></linearGradient></defs>
    <path d="M0 ${y}H172V180H0Z" fill="url(#tief)"/><path d="M0 ${y}H172" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>
    <path d="M0 40C18 62 24 104 46 132C66 158 96 168 166 172V186H240V206H0Z" fill="#7ba08f"/>
    <path d="M160 ${krone}H178C181 104 190 148 206 186H160Z" fill="#c9c6bd"/><path d="M160 ${krone}H167V186H160Z" fill="#a7a498"/>
    ${ueber ? `<path d="M150 ${krone - 5}H176C188 ${krone - 4} 186 104 196 142C200 160 206 174 214 184H240V190H200C190 168 180 120 179 ${krone + 2}H150Z" fill="#4f9fdc"/>` : ''}
    ${platz ? `<g stroke="var(--tinte)" fill="none"><path d="M60 ${start}H156M60 ${krone}H156" stroke-width="1.4" stroke-dasharray="5 4"/><path d="M108 ${krone + 3}V${start - 3}M104 ${krone + 9}l4 -6l4 6M104 ${start - 9}l4 6l4 -6" stroke-width="1.5"/></g><text x="108" y="${(krone + start) / 2 + 5}" text-anchor="middle" font-size="15" font-weight="600" fill="var(--tinte)" paint-order="stroke" stroke="${y < 100 ? '#a5d3f3' : '#fff'}" stroke-width="7" stroke-linejoin="round">50 000 m³</text>` : ''}
    ${text ? `<text x="116" y="28" text-anchor="middle" font-size="16" font-weight="600" fill="#24473b">${text}</text>` : ''}</svg>`;
}
const ACHSE = ['Schau dir die Beschriftung der Achse noch einmal an.', 'An der Achse steht „in 1000 m³/h“.'];
const JA = 'Der Platz reicht', NEIN = 'Man muss vorher Wasser ablassen';
const STAUSEE = [
  { titel: 'Reicht der Platz im Stausee?', kopf: 'Erkunden 2.1 Noch einmal der Stausee', neu: 'Eine Frage, für die man die Wassermenge wirklich braucht.', baue(k) {
    k.text('Das ist der Stausee aus Abschnitt 1. Um 0 Uhr ist noch Platz für 50 000 m³ Wasser.</p><p>Reicht der Platz bis 14 Uhr, oder muss man vorher Wasser ablassen? Entscheide zuerst nach Gefühl.');
    const [g, b] = szene(k); passe(g, () => { const s = seeSystem(g); g.innerHTML = rahmen(s, graph(seeRate, 0, 14, s) + s.vorn); }); b.innerHTML = stauseeBild({ text: '0 Uhr' });
    const d = document.createElement('div'); d.className = 'wahl quer'; d.innerHTML = [JA, NEIN].map((t, i) => `<button type="button" class="teil" data-i="${i}">${t}</button>`).join(''); k.root.append(d);
    d.addEventListener('click', (e) => { const q = e.target.closest('[data-i]'); if (!q || q.disabled) return; for (const x of d.children) x.disabled = true; q.classList.add('gut'); k.merke('gefuehl', Number(q.dataset.i)); k.fertig('Gemerkt. Jetzt rechnest du nach.'); });
  } },
  { titel: 'Wie viel Wasser kommt zwischen 4 und 6 Uhr ungefähr dazu?', kopf: 'Erkunden 2.1 Noch einmal der Stausee', neu: 'Für kurze Zeit so tun, als wäre die Änderungsrate konstant. Dann gilt wieder: Änderungsrate mal Zeit.', baue(k) {
    k.text('Beim Schwimmbecken blieb die Änderungsrate eine Zeit lang gleich. Hier ändert sie sich ständig. Ziehe die blaue Strecke auf eine Höhe, mit der du für diese 2 Stunden einen möglichst guten Näherungswert für die Wassermenge erhältst.');
    const h = ZWEI.map((_, i) => (i === 2 ? 1 : null)), [g] = szene(k, false); const z = streckenZiehen(g, { h, seiten: true, offen: [2], bewegt: () => k.still(), abschnitte: ZWEI, sys: seeSystem, f: seeRate });
    const ende = () => { k.merke('hoehe', h[2]); z.fest(true); };
    // Wer die Änderungsrate selbst einträgt: 4700 beginnt auf Stufe 1, 4,7 auf Stufe 2 (Andreas 01.01.2027)
    const sag = gestuft(), nein = (...x) => ({ ok: false, text: sag(...x) }), nah = (x, y, d = .051) => Math.abs(x - y) < d;
    zahlFeld(k, { vor: 'Zwischen 4 und 6 Uhr kommen ungefähr', nach: 'm³ dazu.', satz: true, tausender: true, name: 'Wassermenge in Kubikmetern', pruefe(w) { const v = h[2];
        if (!inMass(2, v)) return nein('hoehe', ['Passt die Höhe deiner Strecke zum Graphen?', `Beträgt die Änderungsrate zwischen 4 und 6 Uhr irgendwann ${zahl(v)}?`, 'Lies ab: Wie groß ist die Änderungsrate um 4 Uhr, wie groß um 6 Uhr?']);
        if (v < 4.39 || v > 5.01) return nein('nah', ['Deine Strecke passt schon ungefähr. Geht es noch genauer?', `Wie lange liegt der Graph zwischen 4 und 6 Uhr über deiner Strecke, wie lange darunter?`, v < 4.4 ? 'Die meiste Zeit ist die Änderungsrate größer als deine Höhe.' : 'Die meiste Zeit ist die Änderungsrate kleiner als deine Höhe.']);
        if (nah(w, v) || nah(w / 1000, v)) return nein('rate', [GEDANKE, 'Schau dir noch einmal genau an, was die Änderungsrate beschreibt.', nah(w, v) ? `In einer Stunde kämen ${tausend(v)} dazu.` : 'So viel käme in einer Stunde dazu.'], nah(w, v) ? 2 : 1);
        if (nah(w, 2 * v, .501)) return nein('achse', [`Kann das stimmen: nur ${zahl(w)} m³ in 2 Stunden?`, ...ACHSE]);
        if (!nah(w / 1000, 2 * v, .501)) return nein('zahl', ['Das passt noch nicht zu deiner Strecke. Wie hast du gerechnet?', `Angenommen, die Änderungsrate wäre die ganze Zeit ${zahl(v)}. Wie viel Wasser käme dann dazu?`, 'Beim Schwimmbecken hast du Änderungsrate mal Zeit gerechnet.']);
        ende(); return { ok: true, text: `Richtig. In diesen 2 Stunden kommen ungefähr ${tausend(2 * v)} dazu.` }; },
      loese() { h[2] = 4.7; ende(); return { wert: 9400, text: 'Zwischen 4 und 6 Uhr liegt die Änderungsrate zwischen 4000 und etwa 5400 m³/h. Mit 4700 m³/h kommen ungefähr 2 · 4700 = 9400 m³ dazu.' }; } });
  } },
  { titel: 'Reicht der Platz bis 14 Uhr?', kopf: 'Erkunden 2.1 Noch einmal der Stausee', neu: 'Alle Teilmengen addieren: eine Zerlegungssumme, noch ohne Namen. Die Simulation kommt erst nach der eigenen Entscheidung.', baue(k) {
    k.text('Nähere nun die Änderungsrate im gesamten Zeitraum an. Ziehe dazu in jedem 2-Stunden-Abschnitt die Strecke auf eine passende Höhe. Berechne damit einen Näherungswert für die Wassermenge, die von 0 bis 14 Uhr dazukommt.');
    const uhrzeit = (t) => `${Math.floor(t + 1e-6)} Uhr`; let bereit = () => {}; const sag = gestuft(), nein = (...x) => ({ ok: false, text: sag(...x) });
    const h = ZWEI.map((_, i) => (i === 2 ? k.merk.hoehe ?? 4.7 : 1)), [g, b] = szene(k), mengeVon = () => Math.round(20 * h.reduce((x, y) => x + y, 0)) / 10;
    let rech = null; const z = streckenZiehen(g, { h, seiten: true, offen: [0, 1, 2, 3, 4, 5, 6], gesetzt: new Set([2]), tippe: (i) => rech?.hoehe(i), benutzt: (i) => !!rech?.hat(i), bewegt: () => { k.still(); bereit(); rech?.zeig(); }, abschnitte: ZWEI, sys: seeSystem, f: seeRate }), bild = (t, text) => { b.innerHTML = stauseeBild({ menge: SEE[Math.round(t * 10)], text: text ?? uhrzeit(t) }); }; bild(0);
    const rechnen = () => {
      const q = document.createElement('div'); k.root.append(q); const kk = { ...k, root: q, still: () => k.still(), noch: (...x) => k.noch(...x), fertig: () => { k.still(); entscheiden(); }, geloest: (t) => { k.noch(`<p><b>Lösung:</b> ${t}</p>`, true); entscheiden(); } };
      zahlFeld(kk, { vor: 'Von 0 bis 14 Uhr kommen ungefähr', nach: 'm³ dazu.', satz: true, tausender: true, name: 'Wassermenge bis 14 Uhr in Kubikmetern', pruefe(w) { const i = h.findIndex((v, j) => !inMass(j, v));
          if (i >= 0) { const r = nein('hoehe', ['Noch nicht alle Strecken passen zum Graphen.', `Beträgt die Änderungsrate zwischen ${ZWEI[i].join(' und ')} Uhr irgendwann ${zahl(h[i])}?`]); if (r.text.startsWith('Beträgt')) z.zeige(i); return r; }
          const m = mengeVon(), erst = `Im ersten Zeitabschnitt kommen bei dir 2 · ${zahl(Math.round(h[0] * 1000))} = ${tausend(2 * h[0])} dazu.`; if (Math.abs(w / 1000 - m) < .501) return { ok: true };
          if (Math.abs(w - m) < .501) return nein('achse', [`Kann das stimmen: nur ${zahl(w)} m³ bis 14 Uhr?`, ...ACHSE]);
          if (Math.abs(w / 1000 - m / 2) < .3 || Math.abs(w - m / 2) < .3) return nein('breite', [GEDANKE, 'Wie lange dauert jeder der sieben Zeitabschnitte?', erst]);
          if (ohneKlammer(w / 1000, h, 2, .03) || ohneKlammer(w, h, 2, .03)) return nein('klammer', KLAMMER);
          return nein('zahl', ['Das passt noch nicht zu deinen Strecken. Wie hast du gerechnet?', 'Hast du alle sieben Zeitabschnitte berücksichtigt?', erst]); },
        loese() { h.forEach((v, i) => { if (!inMass(i, v)) h[i] = GUT[i]; }); z.zeichne(); return { wert: Math.round(mengeVon() * 1000), text: `2 · (${h.map((v) => Math.round(v * 1000)).join(' + ')}) = ${tausend(mengeVon())}` }; } });
      const x = q.querySelector('input'); rech = rechner(q, { h, ziele: [['Wassermenge', x]], geaendert: () => z.zeichne(), zu: true }); q.prepend(q.lastChild); bereit = () => { if (!x.disabled) { x.className = ''; } };
    };
    const entscheiden = () => {
      rech.weg(); rech = null; z.fest(true); const m = mengeVon(), d = document.createElement('div'); d.innerHTML = `<p class="frage">Nach deiner Rechnung kommen ungefähr ${tausend(m)} dazu. Was tust du?</p><div class="wahl quer">${[JA, NEIN].map((t, i) => `<button type="button" class="teil" data-i="${i}">${t}</button>`).join('')}</div>`; k.root.append(d);
      d.addEventListener('click', (e) => { const q = e.target.closest('[data-i]'); if (!q || q.disabled) return; const i = Number(q.dataset.i);
        if (m !== PLATZ && i !== (m > PLATZ ? 1 : 0)) { q.classList.add('nein'); q.disabled = true; k.noch('<p>Passt das zu deiner Rechnung? Platz ist für 50 000 m³.</p>'); return; }
        k.still(); for (const x of d.querySelectorAll('button')) x.disabled = true; q.classList.add('gut'); ablaufen(m, d); });
    };
    const ablaufen = (m, d) => {
      b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      let fertig = false; laufe(0, 14, 6000, (t) => { if (!g.isConnected || fertig) return; z.mehr((s) => `<path d="M${s.X(t)} ${s.Y(0)}V${s.Y(7)}" stroke="var(--marke)" stroke-width="2.5" stroke-dasharray="6 5"/>`); bild(t); if (t >= 14) { fertig = true; z.mehr(() => ''); ergebnis(m, d); } });
    };
    const ergebnis = (m, d) => {
      const was = `Ohne Ablassen ist der See kurz vor ${Math.ceil(VOLL_UM)} Uhr voll. Bis 14 Uhr kommen etwa 52\u00a0800\u00a0m³ dazu, du hast ${tausend(m)} berechnet.`;
      if (m <= PLATZ) { k.noch(`<p>${was} Bei welchen Strecken fehlt etwas?</p>`, true); const n = document.createElement('div'); n.className = 'knoepfe'; n.innerHTML = '<button type="button">Strecken noch einmal verschieben</button>'; k.root.append(n); n.firstChild.addEventListener('click', () => { n.remove(); d.remove(); k.still(); k.root.querySelectorAll('.eingabe').forEach((x) => x.parentElement.remove()); z.fest(false); bild(0); rechnen(); }); return; }
      const v = k.merk.gefuehl; k.fertig(`${was}${v === 0 ? ' Nach Gefühl hattest du gedacht, der Platz reicht.' : v === 1 ? ' Dein Gefühl war also richtig.' : ''}`);
    };
    rechnen();
  } },
  { titel: 'Wie erhältst du einen noch genaueren Näherungswert?', kopf: 'Erkunden 2.1 Noch einmal der Stausee', neu: 'Kürzere Zeitabschnitte: Die Strecken liegen näher am Graphen. Bereitet Beispiel 2.2 vor, ohne neue Rechnung.', baue(k) {
    k.text('Bisher hast du die Änderungsrate in Abschnitten von 2 Stunden angenähert. Vermute zuerst.');
    const IDEE = ['mit kürzeren Zeitabschnitten', 'mit längeren Zeitabschnitten', 'mit Strecken, die alle etwas höher liegen'], DAUER = [[2, '7 Stunden'], [7, '2 Stunden'], [14, '1 Stunde'], [28, '30 Minuten']]; let i = 1; const war = new Set();
    const mittel = (u, o) => { let m = 0; for (let j = 0; j < 20; j++) m += seeRate(u + (o - u) * (j + .5) / 20) / 20; return m; };
    const [g] = szene(k, false), zeichne = () => { const s = seeSystem(g), n = DAUER[i][0], b = 14 / n, N = [...Array(n).keys()].map((j) => [j * b, j * b + b, mittel(j * b, j * b + b)]);
      const spalt = ([u, o, m]) => { const P = []; for (let j = 0; j <= 24; j++) { const t = u + (o - u) * j / 24; P.push(`${s.X(t)} ${s.Y(seeRate(t))}`); } return `<path d="M${s.X(u)} ${s.Y(m)}L${P.join('L')}L${s.X(o)} ${s.Y(m)}Z" fill="#f0882a" fill-opacity=".55"/>`; };
      g.innerHTML = rahmen(s, `${N.map(([u, o, m]) => rechteck(s, u, o, m, 'fill="var(--blau)" fill-opacity=".14"')).join('')}${N.map(spalt).join('')}${graph(seeRate, 0, 14, s)}${s.vorn}${N.map(([u, o, m]) => `<path d="M${s.X(u)} ${s.Y(m)}H${s.X(o)}" stroke="var(--blau)" stroke-width="3.5"/>`).join('')}`); };
    passe(g, zeichne);
    const d = document.createElement('div'); d.className = 'wahl'; d.innerHTML = IDEE.map((t, j) => `<button type="button" class="teil" data-i="${j}">${t}</button>`).join(''); k.root.append(d);
    d.addEventListener('click', (e) => { const q = e.target.closest('[data-i]'); if (!q || q.disabled) return; for (const x of d.children) x.disabled = true; q.classList.add('gut'); const v = Number(q.dataset.i);
      const r = document.createElement('div'); r.innerHTML = '<p>Probiere es aus: Verändere die Länge der Zeitabschnitte und beobachte die orange Fläche zwischen den Strecken und dem Graphen.</p><div class="regler"><label>Länge eines Zeitabschnitts <input type="range" min="0" max="3" step="1" value="1"></label><div class="zeile"><output>2 Stunden</output></div></div>'; k.root.append(r);
      const x = r.querySelector('input'), o = r.querySelector('output'); x.setAttribute('aria-valuetext', '2 Stunden');
      x.addEventListener('input', () => { i = Number(x.value); o.textContent = DAUER[i][1]; x.setAttribute('aria-valuetext', DAUER[i][1]); zeichne(); war.add(i); if (!war.has(3) || war.has('fertig')) return; war.add('fertig');
        k.fertig(`Je kürzer die Zeitabschnitte, desto kleiner wird die orange Fläche.${v === 0 ? ' Das hattest du vermutet.' : ` Vermutet hattest du: ${IDEE[v]}.`}</p><p>Du hast für kurze Zeit so getan, als wäre die Änderungsrate konstant. So konntest du wieder Änderungsrate mal Zeit rechnen und alles addieren. Mit kürzeren Zeitabschnitten wird die Näherung in der Regel genauer.`); }); });
  } },
];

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
  { id: 'dazu', kurz: 'Erkunden', aufgaben: STAUSEE },
  { id: 'video', kurz: 'Wissen', art: 'rot', aufgaben: [ // Kasten als Bild aus der Übungsserie; der stumme Platzhalterfilm entfällt wie in Abschnitt 1
    { titel: '', neu: 'Das Gefundene bekommt Namen: Stützstelle, Zerlegungssumme, Untersumme, Obersumme.', baue(k) {
      k.root.innerHTML = kasten('wissen2', 'Wissensbox Zerlegungssummen', [2201, 2404]) + platz('Video 2');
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
          return { ok: false, nein, text: Math.abs(w[0] - 21.0144) < .006 && Math.abs(w[1] - 21.6544) < .006 ? 'Welche der beiden Summen muss größer sein?' : nein[0] === 1 ? 'Wo beginnt das erste Rechteck der Untersumme?' : nein[0] < 2 ? 'Setze <em>n</em> = 4 in deinen Term aus a) ein. Kommt der Wert aus Beispiel 2.1 heraus?' : nein[0] === 4 ? 'Setze <em>b</em> = 4 in deinen Term aus e) ein. Kommt der Flächeninhalt aus d) heraus?' : 'Vergleiche mit <em>U₁₀₀</em> und <em>O₁₀₀</em> aus b). Passt dein Grenzwert dazu?' }; },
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
  id: '2', nr: '2', titel: 'Zerlegungssummen', unter: 'Untersumme und Obersumme', schluessel: 'serie10-abschnitt2-v4', schritte: SCHRITTE,
  schluss: { titel: 'Abschnitt 2 ist geschafft.', text: '<p>Du kannst jetzt Flächen berechnen, die krummlinig begrenzt sind. Weiter geht es mit den Übungen zu Abschnitt 2.</p>', knoepfe: [['2/ueben', 'Zu den Übungen'], ['3', 'Weiter mit Abschnitt 3']] },
  ueben: [{ titel: 'Übungen zu Abschnitt 2', liste: [
    { bild: 'u21', titel: '2.1 Lisa und Theo', ergebnis: 'a) <em>O₅</em> = 1,76 und <em>U₅</em> = 1,56; <em>O₅₀₀</em> ≈ 1,6677 und <em>U₅₀₀</em> ≈ 1,6657; b) 1,6657 ≤ <em>A</em> ≤ 1,6677; c) beide Grenzwerte sind 5/3', ml: 'l21' },
    { bild: 'u22', titel: '2.2 Annes Regel', ergebnis: 'a) Hier liefert der rechte Rand die Untersumme (bei 3 Rechtecken 13 statt 22).', ml: 'l22' },
    { bild: 'u23', titel: '2.3 Unterschiede stapeln', ergebnis: 'a) Ein Rechteck, <em>Δx</em> breit und <em>f(b) − f(a)</em> hoch; c) mindestens 641 Rechtecke', ml: 'l23' },
    { bild: 'u24', titel: '2.4 Schüttkegel', ergebnis: 'c) etwa 226 Tonnen', ml: 'l24' },
  ] }],
});
}
