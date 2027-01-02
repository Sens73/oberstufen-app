// Abschnitt 3: Das bestimmte Integral
'use strict';
{
/* ---------- Zwei Tage am Speicher: beide Integrale haben den Wert 4 ---------- */
const TAG = [strecken([[0, 0], [4, 1], [8, 0]]), strecken([[0, 0], [2, 5], [4, 0], [6, -3], [8, 0]])];
const tagBild = (W, i, voll) => {
  const s = system({ W, H: 260, mo: 48, x: [0, 8], y: [-4, 6], xs: [2, 4, 6, 8], ys: [-3, 1, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mr: 26, mu: 12, ml: 38 });
  const zahlen = voll ? (i ? [[2, 1.6, '+10'], [6, -1, '−6']] : [[4, 1.9, '+4']]).map(([x, y, t]) => marke(s.X(x), s.Y(y), t, t[0] === '+' ? 'var(--blau)' : 'var(--abfluss-text)')).join('') : '';
  return rahmen(s, `${voll ? flaecheUnter(TAG[i], 0, 8, s) : ''}${graph(TAG[i], 0, 8, s)}${s.vorn}${zahlen}`);
};
const tage = (k) => { const d = document.createElement('div'); d.className = 'zweier'; d.innerHTML = '<figure><figcaption>Erster Tag</figcaption><div></div></figure><figure><figcaption>Zweiter Tag</figcaption><div></div></figure>'; k.root.append(d); let voll = false;
  const b = d.querySelectorAll('div'), zeichne = () => b.forEach((x, i) => { x.innerHTML = tagBild(breite(x), i, voll); }); passe(d, zeichne); return () => { voll = true; zeichne(); }; };
const TAGE = ['am ersten Tag', 'am zweiten Tag', 'an beiden Tagen gleich viel'];

/* ---------- Erkunden 3.1: Mit dem E-Auto über den Berg. Messung ADAC/ÖAMTC 2024, Kesselberg, Tesla Model Y, je 5,5 km: bergauf 2,77 − 0,07 = 2,70 kWh, bergab 0,18 − 1,18 = −1,00 kWh.
   Gemessen sind nur diese Summen; der Verlauf dazwischen ist modelliert: eben 0,15 kWh/km, je Prozent Steigung 0,0721 mehr, je Prozent Gefälle 0,0702 weniger (260 m Höhenunterschied) ---------- */
const BEDARF = glatt([[0, .15, .12], [3.3, .7512, 0], [5.5, .15, -.28], [8, -.3652, 0], [11, .06, .17]]), ANZAHL = { min: 2, max: 10, schritt: 2 }; // gerade Anzahlen: Der höchste Punkt bei 5,5 km liegt dann immer zwischen zwei Teilintervallen
const KWH = [0], PROFIL = [0]; for (let i = 1; i <= 220; i++) { const f = BEDARF(i / 20 - .025); KWH[i] = KWH[i - 1] + .05 * f; PROFIL[i] = PROFIL[i - 1] + .05 * (f - .15) / (f > .15 ? .00721 : .00702); }
const beim = (F, t) => { const q = klemme(t * 20, 0, 220), i = Math.min(219, Math.floor(q)); return F[i] + (F[i + 1] - F[i]) * (q - i); };
const rund2 = (x) => Math.round(x * 100) / 100, kwh = (x) => `${zahl(rund2(x))}\u00a0kWh`;
const autoSystem = (el, n = 4) => { const W = breite(el), eng = W < SCHMAL; return system({ W, H: eng ? 300 : 330, mo: 46, mu: 30, x: [0, 11], y: [-.4, .8], xs: n === 10 ? [1.1, 3.3, 5.5, 7.7, 9.9] : n === 8 ? [2.75, 5.5, 8.25, 11] : Array.from({ length: n }, (_, i) => 11 * (i + 1) / n), ys: [-.4, -.2, .2, .4, .6, .8], xl: 'Weg in km', yl: 'Änderungsrate in kWh/km', gx: 11 / n, gy: .2, ml: 44, mr: 30 }); };
const WAGEN = '<path d="M-22 -5V-12Q-21 -16 -14 -16L-8 -24H7L14 -16Q22 -15 22 -10V-5Z" fill="var(--blau)"/><path d="M-6 -21.5H-1V-16H-11ZM1.5 -21.5H5.8L10.5 -16H1.5Z" fill="#e8f0fd"/><circle cx="-12" cy="-5" r="5" fill="#1b1f1d"/><circle cx="13" cy="-5" r="5" fill="#1b1f1d"/>';
// Batterie als Balken; voll von 0 bis 1, richtung: 1 lädt, −1 leert sich
const batterie = (x, y, voll, richtung = 0) => `<g transform="translate(${x} ${y})"><rect width="64" height="26" rx="5" fill="#fff" stroke="#46504b" stroke-width="2"/><rect x="65" y="8" width="5" height="10" rx="1.5" fill="#46504b"/><rect x="4" y="4" width="${56 * klemme(voll, 0, 1)}" height="18" rx="2.5" fill="${richtung > 0 ? '#2f9e6e' : 'var(--teal)'}"/>${richtung > 0 ? '<path d="M35 3L25 15H32L29 24L40 11H33Z" fill="#fff" stroke="#1b6b49" stroke-width="1"/>' : ''}</g>`;
const tanne = (x, y, h) => `<path d="M${x} ${y}V${y - h * .3}" stroke="#6b5846" stroke-width="2.5"/><path d="M${x - h * .28} ${y - h * .22}L${x} ${y - h * .72}L${x + h * .28} ${y - h * .22}ZM${x - h * .21} ${y - h * .5}L${x} ${y - h}L${x + h * .21} ${y - h * .5}Z" fill="#2f6f54"/>`;
// Der Berg liegt genau über dem Graphen; die Steigung passt an jeder Stelle zur benötigten Energie. energie: Energie seit dem Start oder null
function bergBild(el, t, energie = null, text = false) {
  const s = autoSystem(el), H = 212, Y = (p) => 176 - p * .36, hoehe = (x) => beim(PROFIL, x), d = kurve(hoehe, 0, 11, { X: s.X, Y }, .1), a = Math.max(0, t - .25), b = Math.min(11, t + .25), w = Math.atan2(Y(hoehe(b)) - Y(hoehe(a)), s.X(b) - s.X(a)) * 180 / Math.PI;
  const schild = (x, q, an = 'middle') => `<text x="${s.X(x)}" y="206" text-anchor="${an}" font-size="14" fill="var(--tinte)">${q}</text>`, hinten = [[0, 120], [.14, 74], [.27, 104], [.43, 46], [.58, 96], [.74, 62], [.88, 108], [1, 84]].map(([x, y]) => `${s.X(0) + x * (s.X(11) - s.X(0))} ${y}`).join('L');
  const rest = energie == null ? .8 : .8 - energie * .17;
  return `<svg viewBox="0 0 ${s.W} ${H}" role="img" aria-label="Straße über den Berg, das Auto steht bei Kilometer ${zahl(Math.round(t * 10) / 10)}"><rect x="${s.X(0)}" width="${s.X(11) - s.X(0)}" height="188" fill="#e9f3fb"/><path d="M${hinten}V188H${s.X(0)}Z" fill="#cbdde3"/>
    <path d="${d}V188H${s.X(0)}Z" fill="#8fbf9f"/>${[[1.1, 22], [1.7, 28], [2.6, 24], [4.1, 26], [6.9, 27], [8.2, 23], [9.2, 29], [10.1, 22]].map(([x, h]) => tanne(s.X(x), Math.min(184, Y(hoehe(x)) + 36), h)).join('')}<path d="${d}" fill="none" stroke="#59625e" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.3" stroke-dasharray="8 7"/>
    <g transform="translate(${s.X(t)} ${Y(hoehe(t)) - 3}) rotate(${w})">${WAGEN}</g>${schild(0, 'Start', 'start')}${schild(5.5, s.W < SCHMAL ? 'höchster Punkt' : 'höchster Punkt, 5,5\u00a0km')}${schild(11, s.W < SCHMAL ? 'Ziel' : 'Ziel, 11\u00a0km', 'end')}
    ${batterie(s.X(0) + 8, 8, rest, t > 0 && energie != null && BEDARF(t) < 0 ? 1 : 0)}${text ? `<text x="${s.X(11) - 8}" y="26" text-anchor="end" font-size="16" font-weight="600" fill="var(--tinte)">benötigt: ${zahl(Math.round(energie * 10) / 10)}\u00a0kWh</text>` : ''}</svg>`;
}
// Fußnote für alle, die es genauer wissen wollen (Andreas 01.01.2027)
const REKU = `<details class="genauer"><summary>Genauer: Was ist Rekuperation?</summary><p>Energie geht nicht verloren, sie wird nur umgewandelt. Bergauf wird elektrische Energie aus der Batterie zu Höhenenergie, ein Teil wird zu Wärme. Bergab treiben die Räder den Motor an. Er arbeitet dann als Generator und wandelt einen Teil der Energie wieder in elektrische Energie um. Diese Rückgewinnung heißt Rekuperation, vom lateinischen Wort recuperare für „zurückgewinnen“.</p><p>Weil dabei wieder Wärme entsteht, kommt nie alles zurück. In der Messung am Kesselberg waren es beim Tesla Model\u00a0Y rund 40\u00a0%.</p><p><a href="https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/elektroauto/rekuperation-elektroauto/" target="_blank" rel="noopener">Mehr dazu beim ADAC</a></p></details>`;
const VOLLER = ['voller als am höchsten Punkt', 'genauso voll wie am höchsten Punkt', 'leerer als am höchsten Punkt'], KOPF31 = 'Erkunden 3.1 Mit dem E\u2011Auto über den Berg';
const jeKm = (p) => .15 + p * (p > 0 ? .0721 : .0702);
const AUTO = [
  { titel: 'Ist die Batterie am Ziel voller oder leerer als am höchsten Punkt?', kopf: KOPF31, neu: 'Neugier: Die eigene Vermutung festhalten, noch ohne Graph.', baue(k) {
    k.text('Ein Elektroauto fährt in Bayern über den Kesselberg: 5,5\u00a0km hinauf und 5,5\u00a0km hinunter. Was vermutest du?');
    const [g] = szene(k, false); passe(g, () => { g.innerHTML = bergBild(g, 0); });
    const d = document.createElement('div'); d.className = 'wahl'; d.innerHTML = VOLLER.map((t, i) => `<button type="button" class="teil" data-i="${i}">${t}</button>`).join(''); k.root.append(d);
    d.addEventListener('click', (e) => { const q = e.target.closest('[data-i]'); if (!q || q.disabled) return; for (const x of d.children) x.disabled = true; q.classList.add('gut'); k.merke('batterie', Number(q.dataset.i)); k.fertig('Gemerkt. Jetzt probierst du aus, wovon das abhängt.'); });
  } },
  { titel: 'Ab welchem Gefälle lädt sich die Batterie auf?', kopf: KOPF31, neu: 'Vorwissen zum Ausprobieren: bergauf viel Energie, eben wenig, bergab negativ. Negativ heißt: Die Batterie wird geladen.', baue(k) {
    k.text('Neige die Straße mit dem Regler und beobachte die Batterie. Stelle das kleinste Gefälle ein, bei dem sich die Batterie auflädt.');
    const [g] = szene(k, false), sag = gestuft(); let p = 0, voll = .6, vor = 0, zu = 0;
    const zeichne = () => { const W = breite(g), H = 230, m = W / 2, y = 150, w = -Math.atan(p / 100) * 180 / Math.PI * 2.2, e = jeKm(p), L = W; // Neigung im Bild zur Deutlichkeit verstärkt
      g.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Auto auf der Straße, ${p > 0 ? `${p} Prozent Steigung` : p < 0 ? `${-p} Prozent Gefälle` : 'eben'}"><rect width="${W}" height="${H}" rx="10" fill="#e9f3fb"/><g transform="translate(${m} ${y}) rotate(${w})"><path d="M${-L} 0H${L}V${H}H${-L}Z" fill="#8fbf9f"/>${[-3, -2, -1, 0, 1, 2, 3].map((i) => tanne(((i * 150 - vor * 150 + 525) % 1050 + 1050) % 1050 - 525, 62, 42)).join('')}<path d="M${-L} 3H${L}" stroke="#59625e" stroke-width="9"/><path d="M${-L} 3H${L}" stroke="#fff" stroke-width="1.5" stroke-dasharray="14 12" stroke-dashoffset="${vor * 260 % 26}"/><g transform="scale(1.5)">${WAGEN}</g></g>
        ${batterie(14, 14, voll, e < 0 ? 1 : 0)}<text x="${W - 14}" y="30" text-anchor="end" font-size="16" font-weight="600" fill="var(--tinte)">${zahl(rund2(e))}\u00a0kWh pro km</text><text x="${W - 14}" y="50" text-anchor="end" font-size="14" fill="var(--tinte)">${e < 0 ? 'Batterie wird geladen' : 'Batterie wird leerer'}</text></svg>`; };
    passe(g, zeichne);
    const r = document.createElement('div'); r.className = 'regler'; r.innerHTML = '<label>Neigung der Straße <input type="range" min="-8" max="8" step="1" value="0"></label><div class="zeile"><output>eben</output></div>'; k.root.append(r);
    const x = r.querySelector('input'), o = r.querySelector('output'), wort = () => (p > 0 ? `${p}\u00a0% bergauf` : p < 0 ? `${-p}\u00a0% bergab` : 'eben');
    x.addEventListener('input', () => { p = Number(x.value); o.textContent = wort(); x.setAttribute('aria-valuetext', wort()); zeichne(); q.aendern(); });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { let t0 = 0; const los = (n) => { if (!g.isConnected) return; const dt = Math.min(.05, (n - (t0 || n)) / 1000); t0 = n; vor += dt * .8; voll = klemme(voll - jeKm(p) * dt * .25, .06, 1); if (n > zu) { zeichne(); zu = n + 30; } requestAnimationFrame(los); }; requestAnimationFrame(los); }
    const ende = () => { x.disabled = true; };
    const q = pruefen(k, { bereit: () => p !== 0, pruefe() { if (p === -3) { ende(); return { ok: true, text: `Richtig. Erst ab etwa 3\u00a0% Gefälle wird die Batterie geladen. Die benötigte Energie pro Kilometer ist dann negativ. Vorher reicht das Gefälle nicht, denn das Auto muss auch Rollwiderstand und Luftwiderstand überwinden.</p>${REKU}<p>` }; }
        return { ok: false, text: p < -3 ? sag('tief', ['Hier lädt sich die Batterie auf. Reicht auch ein kleineres Gefälle?', 'Verringere das Gefälle Schritt für Schritt. Wann hört das Laden auf?', 'Suche die Stelle, an der die Energie pro Kilometer gerade noch negativ ist.']) : sag('leer', ['Wird die Batterie hier wirklich voller?', p > 0 ? 'In welche Richtung musst du die Straße neigen?' : 'Achte auf die Energie pro Kilometer. Was müsste sich ändern?', 'Die Batterie wird geladen, wenn die Energie pro Kilometer negativ ist.']) }; },
      loese() { p = -3; x.value = -3; o.textContent = wort(); zeichne(); ende(); return `Bei 2\u00a0% Gefälle benötigt das Auto noch 0,01\u00a0kWh pro Kilometer, bei 3\u00a0% sind es −0,06\u00a0kWh. Erst dann wird die Batterie geladen.</p>${REKU}<p>`; } });
  } },
  { titel: 'Wie viel Energie benötigt das Auto für die ganze Fahrt?', kopf: KOPF31, neu: 'Zerlegungssumme mit negativen Höhen: Die Summanden werden von selbst negativ. Mehr Teilintervalle passen besser, machen aber mehr Arbeit.', baue(k) {
    k.text('Der Graph zeigt die Änderungsrate der benötigten Energie in kWh pro km für die Fahrt über den Kesselberg. Berechne Näherungswerte für die Energie, die das Auto bis zum höchsten Punkt und für die ganze Fahrt benötigt.');
    const [b, g] = szene(k); b.parentElement.className = 'szene'; b.className = 'passbild'; g.className = 'graph'; g.parentElement.insertAdjacentHTML('afterend', `<div class="regler anzahl"><label for="anzahl31">Anzahl der Teilintervalle: <output>4</output></label><div class="stufen"><button type="button" data-d="-1" aria-label="weniger Teilintervalle">−</button><input id="anzahl31" type="range" min="${ANZAHL.min}" max="${ANZAHL.max}" step="${ANZAHL.schritt}" value="4"><button type="button" data-d="1" aria-label="mehr Teilintervalle">+</button></div></div><p class="quelle">Werte nach einer Messung von ADAC und ÖAMTC mit einem Tesla Model\u00a0Y. Gemessen wurden nur die Energie bergauf und die Energie bergab, der Verlauf des Graphen ist modelliert.</p>`);
    const h = [], gesetzt = new Set(), teile = [], offen = [], sag = gestuft(), breit = () => 11 / h.length, teil = (bis) => rund2(breit() * h.slice(0, bis).reduce((x, y) => x + y, 0)), halb = () => h.length / 2; let t = 0, faehrt = false;
    const teileEin = (n) => { const alt = h.slice(), m = alt.length, war = new Set(gesetzt); gesetzt.clear(); h.length = teile.length = offen.length = 0; for (let i = 0; i < n; i++) { const v = Math.floor((i + .5) * m / n); h.push(m ? alt[v] : .8); if (war.has(v)) gesetzt.add(i); teile.push([i, i + 1].map((x) => Math.round(x * 1100 / n) / 100)); offen.push(i); } }; teileEin(4);
    const gut = (i) => { let m = 0; for (let j = 0; j < 40; j++) m += BEDARF(teile[i][0] + breit() * (j + .5) / 40) / 40; return rund2(m); };
    passe(b, () => { b.innerHTML = bergBild(b, t, faehrt ? beim(KWH, t) : null, faehrt); });
    const reihe = (u) => u.map((v) => (v < 0 ? `(${zahl(v)})` : zahl(v))).join(' + '); let rech = null;
    const neu = () => { k.still(); rech?.zeig(); for (const x of k.root.querySelectorAll('.eingabe input')) x.className = ''; };
    const z = streckenZiehen(g, { h, offen, gesetzt, seiten: true, tippe: (i) => rech?.hoehe(i), benutzt: (i) => !!rech?.hat(i), bewegt: neu, abschnitte: teile, sys: (el) => autoSystem(el, h.length), f: BEDARF, schritt: .01, grenzen: [-.4, .8], flach: .1 });
    const wahl = k.root.querySelector('.regler'), x = wahl.querySelector('input'); x.setAttribute('aria-valuetext', '4'); const stufen = [...wahl.querySelectorAll('[data-d]')];
    x.addEventListener('input', () => { const n = Number(x.value); if (n === h.length) return; teileEin(n); rech?.leere(); wahl.querySelector('output').textContent = n; x.setAttribute('aria-valuetext', n); stufen[0].disabled = n === ANZAHL.min; stufen[1].disabled = n === ANZAHL.max; z.fest(false); neu(); });
    for (const q of stufen) q.addEventListener('click', () => { x.value = Number(x.value) + Number(q.dataset.d) * ANZAHL.schritt; x.dispatchEvent(new Event('input')); });
    const mass = (i) => { const e = extrem(BEDARF, ...teile[i]); return h[i] >= e.min[1] - .006 && h[i] <= e.max[1] + .006; };
    const fahre = (q) => { t = q; faehrt = true; b.innerHTML = bergBild(b, t, beim(KWH, t), true); z.hinten((s) => (t > .05 ? flaecheUnter(BEDARF, 0, t, s) : '')); z.mehr((s) => `<path d="M${s.X(t)} ${s.Y(-.4)}V${s.Y(.8)}" stroke="var(--marke)" stroke-width="2" stroke-dasharray="6 5"/>`); };
    const entscheiden = () => { rech.weg(); z.fest(true); for (const q of [x, ...stufen]) q.disabled = true; const A = teil(halb()), B = teil(h.length), soll = Math.abs(A - B) < .006 ? 1 : B < A ? 0 : 2, d = document.createElement('div');
      d.innerHTML = `<p class="frage">Bis zum höchsten Punkt sind es bei dir ${kwh(A)}, für die ganze Fahrt ${kwh(B)}. Wie voll ist die Batterie also am Ziel?</p><div class="wahl">${VOLLER.map((q, i) => `<button type="button" class="teil" data-i="${i}">${q}</button>`).join('')}</div>`; k.root.append(d);
      d.addEventListener('click', (e) => { const q = e.target.closest('[data-i]'); if (!q || q.disabled) return; if (Number(q.dataset.i) !== soll) { q.classList.add('nein'); q.disabled = true; k.noch('<p>Passt das zu deinen beiden Werten? Was bedeutet es für die Batterie, wenn das Auto mehr oder weniger Energie benötigt hat?</p>'); return; }
        k.still(); for (const y of d.querySelectorAll('button')) y.disabled = true; q.classList.add('gut'); los(A, B); }); };
    const los = (A, B) => { z.nurGraph(); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      let da = false; laufe(0, 11, 7000, (q) => { if (!g.isConnected || da) return; fahre(Math.round(q * 20) / 20); if (q < 11) return; da = true;
        wahl.innerHTML = '<label>Verschiebe das Auto selbst. <input type="range" min="0" max="11" step="0.25" value="11"></label>'; wahl.querySelector('input').addEventListener('input', (e) => fahre(Number(e.target.value)));
        const v = k.merk.batterie, weit = Math.max(Math.abs(A - 2.7), Math.abs(B - 1.7)) > .15;
        if (weit) { const n = document.createElement('div'); n.className = 'knoepfe'; n.innerHTML = '<button type="button" class="hell">Noch einmal mit anderen Strecken</button>'; k.root.append(n); n.firstChild.addEventListener('click', () => { k.still(); k.root.innerHTML = ''; AUTO[2].baue(k); }); }
        k.fertig(`Gemessen wurden 2,7\u00a0kWh bis zum höchsten Punkt und 1,7\u00a0kWh für die ganze Fahrt. ${weit ? `Deine Näherungswerte sind ${kwh(A)} und ${kwh(B)}. Mit mehr Teilintervallen wird die Näherung in der Regel genauer.` : `Deine Näherungswerte ${kwh(A)} und ${kwh(B)} passen gut dazu.`} Die Batterie ist am Ziel also voller als am höchsten Punkt.${v == null ? '' : v === 0 ? ' Das hattest du vermutet.' : ` Vermutet hattest du: ${VOLLER[v]}.`}</p><p>Bergab ist die Höhe der Rechtecke negativ, ihre Breite bleibt positiv. Deshalb sind diese Summanden negativ, und die Summe wird wieder kleiner.</p>${REKU}<p>`); }); };
    const kk = { ...k, root: k.root, fertig: () => { k.still(); entscheiden(); }, geloest: (q) => { k.noch(`<p><b>Lösung:</b> ${q}</p>`, true); entscheiden(); } };
    felder(kk, { felder: [{ vor: 'Bis zum höchsten Punkt benötigt das Auto ungefähr', nach: 'kWh,', name: 'Energie bis zum höchsten Punkt' }, { vor: 'für die ganze Fahrt ungefähr', nach: 'kWh.', name: 'Energie für die ganze Fahrt' }],
      pruefe([p, q]) { const i = h.findIndex((_, j) => !mass(j)); const nah = (u, v) => Math.abs(u - v) < .06;
        if (i >= 0) { const text = sag('hoehe', ['Noch nicht alle Strecken passen zum Graphen.', `Beträgt die Änderungsrate zwischen ${teile[i].map(zahl).join(' und ')}\u00a0km irgendwann ${zahl(h[i])}?`]); if (text.startsWith('Beträgt')) z.zeige(i); return { ok: false, text }; }
        const A = teil(halb()), B = teil(h.length), nein = [...(nah(p, A) ? [] : [0]), ...(nah(q, B) ? [] : [1])], erst = `Im ersten Teilintervall benötigt das Auto bei dir ${zahl(breit())} · ${zahl(h[0])} ≈ ${kwh(breit() * h[0])}.`; if (!nein.length) { x.disabled = true; return { ok: true }; }
        const text = nah(p, A) && nah(q, 2 * A - B) ? sag('minus', [GEDANKE, 'Schau dir noch einmal genau an, was eine negative Änderungsrate bedeutet.', 'Bergab wird die Batterie geladen. Wird die benötigte Energie dann größer oder kleiner?'])
          : nah(p, A) && nah(Math.abs(q), Math.abs(A - B)) ? sag('rest', [GEDANKE, 'Welchen Teil des Weges beschreibt deine zweite Zahl?', 'Gesucht ist die Energie vom Start bis zum Ziel.'])
          : nah(p, A / breit()) ? sag('breite', [GEDANKE, 'Schau dir noch einmal genau an, was die Änderungsrate beschreibt.', 'Wie breit ist jedes Teilintervall?'])
          : ohneKlammer(p, h.slice(0, halb()), breit(), .03) || ohneKlammer(q, h, breit(), .03) ? sag('klammer', KLAMMER)
          : nah(p, A) ? sag('danach', ['Die erste Zahl stimmt. Wie hast du die zweite berechnet?', 'Welche Teilintervalle gehören zur ganzen Fahrt?', 'Gesucht ist die Energie vom Start bis zum Ziel.'])
          : nah(q, B) ? sag('davor', ['Die zweite Zahl stimmt. Wie hast du die erste berechnet?', 'Welche Teilintervalle liegen vor dem höchsten Punkt?', erst])
          : sag('zahl', ['Das passt noch nicht zu deinen Strecken. Wie hast du gerechnet?', 'Hast du alle Teilintervalle vom Start an berücksichtigt?', erst]);
        return { ok: false, nein, text }; },
      loese() { h.forEach((_, i) => { if (!mass(i)) h[i] = gut(i); }); z.zeichne(); return { werte: [teil(halb()), teil(h.length)], text: `Bis zum höchsten Punkt: ${zahl(breit())} · (${reihe(h.slice(0, halb()))}) ≈ ${kwh(teil(halb()))}. Ganze Fahrt: ${zahl(breit())} · (${reihe(h)}) ≈ ${kwh(teil(h.length))}.` }; } });
    const feld = k.root.querySelector('.eingabe'), xs = feld.querySelectorAll('input'); feld.classList.add('satz');
    rech = rechner(k.root, { h, ziele: [['bis zum höchsten Punkt', xs[0]], ['ganze Fahrt', xs[1]]], geaendert: () => z.zeichne(), zu: true }); k.root.querySelector('.quelle').before(k.root.querySelector('.rechner'));
  } },
];

/* ---------- Integral und Flächeninhalt am selbst gebauten Graphen (Andreas 02.01.2027): vier Strecken, senkrecht ziehbar, ohne Werte ---------- */
const BAU_START = [1, 1, 1, 1], oder = (v) => (v > 0 ? 'größer' : 'kleiner');
function bauGraph(k, start, bewegt) {
  const [g] = szene(k, false); let h = [...start], nr = null, fest = false, zahlen = false;
  const sys = () => system({ W: breite(g), H: breite(g) < SCHMAL ? 290 : 330, mo: 34, x: [0, 4], y: [-4, 4], xs: [1, 2, 3, 4], ys: [-3, -2, -1, 1, 2, 3], xl: 'x', yl: 'f(x)', mr: 26, mu: 10 });
  const zeichne = () => { const s = sys(); g.innerHTML = rahmen(s, `${saeulen(h, 0, 4, s, '').replace(/ stroke="[^"]*" stroke-width="1.6"/g, '')}${s.vorn}${h.map((v, i) => `<g class="griff hoch" data-g="${i}" tabindex="${fest ? -1 : 0}" role="slider" aria-label="Höhe zwischen ${i} und ${i + 1}" aria-valuemin="-4" aria-valuemax="4" aria-valuenow="${v}"><rect x="${s.X(i)}" y="${s.Y(v) - 22}" width="${s.X(1) - s.X(0)}" height="44" fill="transparent"/><path d="M${s.X(i)} ${s.Y(v)}H${s.X(i + 1)}" stroke="var(--graph)" stroke-width="2.2" stroke-linecap="round"/>${fest ? '' : `<circle class="ring" cx="${s.X(i + .5)}" cy="${s.Y(v)}" r="10" fill="#fff" stroke="var(--blau)" stroke-width="3"/>`}</g>`).join('')}<g pointer-events="none">${sprungstellen(h.map((v, i) => ({ a: i, b: i + 1, r: v })), s)}</g>${zahlen ? h.map((v, i) => (v ? marke(s.X(i + .5), Math.abs(v) < 2 ? s.Y(v) + (v > 0 ? -19 : 19) : s.Y(v / 2), mitVz(v), v > 0 ? 'var(--blau)' : 'var(--abfluss-text)') : '')).join('') : ''}`); };
  const setze = (i, v) => { v = klemme(Math.round(v), -4, 4); if (v === h[i]) return; h[i] = v; zahlen = false; zeichne(); bewegt(); };
  g.addEventListener('pointerdown', (e) => { const q = e.target.closest('[data-g]'); if (!q || fest) return; nr = Number(q.dataset.g); g.setPointerCapture(e.pointerId); e.preventDefault(); });
  g.addEventListener('pointermove', (e) => { if (nr == null) return; const r = g.querySelector('svg').getBoundingClientRect(), s = sys(), y = (e.clientY - r.top) * s.H / r.height; setze(nr, (s.Y(0) - y) / (s.Y(0) - s.Y(1))); });
  for (const w of ['pointerup', 'pointercancel']) g.addEventListener(w, () => { nr = null; });
  g.addEventListener('keydown', (e) => { const q = e.target.closest('[data-g]'), d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!q || !d || fest) return; e.preventDefault(); const i = Number(q.dataset.g); setze(i, h[i] + d); g.querySelector(`[data-g="${i}"]`).focus(); });
  passe(g, zeichne);
  return { h: () => h, I: () => h.reduce((a, b) => a + b, 0), A: () => h.reduce((a, b) => a + Math.abs(b), 0), fest(neu) { if (neu) h = [...neu]; fest = zahlen = true; zeichne(); } };
}

/* ---------- Die Schritte ---------- */
const WUERFEL = (x) => 3 * Math.cos(Math.PI * x / 8) + .75; // Integral über [0; 8] ist 6
const SCHRITTE = [
  { id: 'frage', kurz: 'Frage', art: 'orange', aufgaben: [
    { titel: 'Was sagt ein Integral, und was verschweigt es?', neu: 'Neugier: Zwei sehr verschiedene Verläufe. Eigene Vermutung festhalten.', baue(k) {
      k.text('Was ein Integral ist, erfährst du gleich. Vorher eine Vermutung: Hier siehst du die Änderungsrate der Wassermenge in einem Speicher an zwei Tagen. An beiden Tagen ist am Anfang gleich viel Wasser im Speicher. An welchem Tag ist es am Ende mehr?');
      tage(k); const d = document.createElement('div'); d.className = 'wahl quer'; d.innerHTML = TAGE.map((t, i) => `<button type="button" class="teil" data-i="${i}">${t}</button>`).join(''); k.root.append(d);
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; k.merke('vermutung', Number(b.dataset.i)); for (const x of d.children) { x.disabled = true; } b.classList.add('gut'); k.fertig('Gemerkt. Am Ende des Abschnitts kommst du zu diesen beiden Tagen zurück.'); });
    } },
  ] },
  { id: 'dazu', kurz: 'Erkunden', aufgaben: [
    ...AUTO,
    { titel: 'Der Zufall wählt die Stützstellen. Auf welchen Wert laufen die Summen zu?', neu: 'Egal wie die Stützstellen liegen: Mit immer mehr Rechtecken nähern sich alle Summen demselben Wert.', baue(k) {
      k.text('Wähle die Zahl <em>n</em> der Rechtecke und würfle mehrmals. Jeder Wurf legt alle Stützstellen neu fest.');
      const [g] = szene(k, false), sch = document.createElement('div'); sch.className = 'schalter'; const N = [4, 16, 64, 256]; let n = 4, xs = null, fertig = false; const w = { 4: [], 16: [], 64: [], 256: [] };
      sch.innerHTML = `<span><em>n</em> =</span>${N.map((x) => `<button type="button" class="teil" data-n="${x}" aria-pressed="${x === 4}">${x}</button>`).join('')}<button type="button" class="teil wurf" data-wurf>Würfeln</button>`; k.root.append(sch); sch.insertAdjacentHTML('afterend', '<p class="stand" aria-live="polite">Noch kein Wurf</p>'); const st = sch.nextElementSibling;
      const zeichne = () => {
        const s = system({ W: breite(g), H: 240, mo: 34, x: [0, 8], y: [-3, 4.4], xs: [2, 4, 6, 8], ys: [], xl: 'x', yl: 'f(x)', mr: 26, mu: 8 }), q = { W: s.W, H: 176 }, X = (v) => 46 + klemme(v - 0, 0, 12) / 12 * (q.W - 66);
        const punkte = N.map((m, r) => `<text x="4" y="${27 + r * 32}" font-size="14" fill="${m === n ? 'var(--blau)' : 'var(--muted)'}" font-weight="${m === n ? 600 : 400}">${m}</text><path d="M${X(0)} ${22 + r * 32}H${X(12)}" stroke="var(--gitter)" stroke-width="1"/>${w[m].map((v) => `<circle cx="${X(v)}" cy="${22 + r * 32}" r="6" fill="var(--blau)" fill-opacity=".45"/>`).join('')}`).join('');
        g.innerHTML = rahmen(s, `${xs ? saeulen(xs.map(WUERFEL), 0, 8, s).replace(n > 16 ? / stroke="[^"]*" stroke-width="1.6"/g : '', '') : ''}${graph(WUERFEL, 0, 8, s)}${s.vorn}`)
          + `<svg viewBox="0 0 ${q.W} ${q.H}" role="img" aria-label="Zahlenstrahl mit allen gewürfelten Summen, eine Zeile je Zahl der Rechtecke">${fertig ? `<path d="M${X(6)} 6V136" stroke="var(--green)" stroke-width="3"/>` : ''}${punkte}<g font-size="14" fill="var(--tinte)" text-anchor="middle"><path d="M${X(0)} 140H${X(12)}" stroke="var(--tinte)" stroke-width="1.5"/>${[0, 2, 4, 6, 8, 10, 12].map((v) => `<path d="M${X(v)} 136V144" stroke="var(--tinte)" stroke-width="1.5"/><text x="${X(v)}" y="162">${v}</text>`).join('')}</g></svg>`;
      };
      passe(g, zeichne);
      sch.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || fertig) return; if (b.dataset.n) { n = Number(b.dataset.n); xs = null; for (const x of sch.querySelectorAll('[data-n]')) x.setAttribute('aria-pressed', x === b); st.textContent = `Letzte Summe mit n = ${n}: ${w[n].length ? zahl(w[n].at(-1)) : 'noch kein Wurf'}`; zeichne(); return; }
        xs = streifen(0, 8, n).map(([u, v]) => u + (v - u) * Math.random()); const wert = xs.reduce((a, x) => a + WUERFEL(x), 0) * 8 / n; w[n].push(wert); if (w[n].length > 40) w[n].shift(); st.textContent = `Summe mit n = ${n}: ${zahl(wert)}`; zeichne(); });
      zahlFeld(k, { vor: 'auf den Wert', nach: '', name: 'Wert', pruefe(v) { if (Math.abs(v - 6) <= .1) { fertig = true; zeichne(); return { ok: true }; }
          return { ok: false, text: w[256].length < 3 ? `Bleiben die Summen auch mit mehr Rechtecken in der Nähe von ${zahl(v)}?` : `Liegen die Punkte bei n = 256 wirklich um ${zahl(v)} herum?` }; },
        hilfe: 'Würfle für jedes n mindestens fünfmal. Wie verändern sich die Punkte von Zeile zu Zeile?',
        loese() { while (w[256].length < 5) w[256].push(streifen(0, 8, 256).reduce((a, [u, v]) => a + WUERFEL(u + (v - u) * Math.random()), 0) / 32); fertig = true; zeichne(); return { wert: 6, text: 'Mit wenigen Rechtecken streuen die Summen noch stark, mit vielen liegen alle dicht bei 6.' }; } });
    } },
  ] },
  { id: 'wissen', kurz: 'Wissen', art: 'rot', aufgaben: [
    { titel: 'Dieser gemeinsame Wert bekommt einen Namen und ein Zeichen.', neu: 'Das Zeichen lesen: ∫ kommt von der Summe, f(x) ist die Höhe, dx die Breite.', baue(k) {
      k.text('Die Rechtecke werden unendlich schmal. Tippe auf die drei Teile der Summe und sieh, was aus ihnen wird. Danach öffnet sich die Wissensbox.');
      const T = [['<span class="summe">Σ</span>', `<span class="summe">${INTZEICHEN}</span>`, 'die Summe'], ['f(xᵢ)', 'f(x)', 'die Höhe'], ['Δx', '<span class="gerade">d</span>x', 'die Breite']], d = document.createElement('div'), w = document.createElement('div'); d.className = 'umbau'; k.root.append(d, w);
      const neu = new Set(k.merk.gelesen ? [0, 1, 2] : []);
      const zeichne = () => { d.innerHTML = T.map((t, i) => `<button type="button" data-i="${i}" class="${neu.has(i) ? 'neu' : ''}"><em>${t[neu.has(i) ? 1 : 0]}</em><small>${t[2]}</small></button>`).join('<span></span>'); };
      const auf = () => { w.innerHTML = kasten('wissen3', 'Wissensbox Das bestimmte Integral', [2201, 2231]); };
      zeichne(); if (k.merk.gelesen) { auf(); k.fertig(''); }
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = Number(b.dataset.i); if (neu.has(i)) return; neu.add(i); zeichne(); if (neu.size === 3) { auf(); w.firstElementChild.classList.add('auf'); k.merke('gelesen', true); k.fertig(''); } });
    } },
  ] },
  { id: 'lesen', kurz: 'Lesen und bauen', aufgaben: [
    { titel: 'Welches Integral gehört zu der gefärbten Fläche?', neu: 'Ein Integral selbst aufschreiben: Grenzen, Integrand und die Variable, die an der Achse steht.', baue(k) {
      k.text(KARTEN_TEXT); const F = glatt([[-2, .4, .5], [0, 2, .6], [1.6, 2.6, 0], [3, 2, -.7], [5, .8, -.4]]), [g] = szene(k, false);
      passe(g, () => { const s = system({ W: breite(g), H: 250, mo: 36, x: [-2, 5], y: [0, 3.2], xs: [-2, -1, 1, 2, 3, 4, 5], ys: [], xl: 't', yl: '', mr: 26, mu: 30, ml: 24, ohneY: true }); g.innerHTML = rahmen(s, `${flaecheUnter(F, -1, 3, s)}${graph(F, -2, 5, s)}${s.vorn}<path d="M${s.X(0)} ${s.Y(0)}V24M${s.X(0) - 4} 31l4 -7l4 7" stroke="var(--tinte)" stroke-width="1.2" fill="none"/><text x="${s.X(4)}" y="${s.Y(1.75)}" font-size="19" font-family="Times New Roman, serif" font-style="italic">g</text>`); });
      const SOLL = ['3', '-1', 'g(t)', 'dt'];
      kaertchen(k, { klasse: 'integral', muster: [{ hoch: [{ art: 'zahl' }, { html: INTZEICHEN }, { art: 'zahl' }] }, { art: 'aus' }, { art: 'einheit' }], vorrat: [{ art: 'zahl', werte: [['-1', '−1'], '0', '3', '4'] }, { art: 'aus', werte: [['t', '<em>t</em>'], ['g(x)', gesetzt('g(x)')], ['g(t)', gesetzt('g(t)')]] }, { art: 'einheit', werte: [['dx', 'd<em>x</em>'], ['dt', 'd<em>t</em>'], ['Δt', 'Δ<em>t</em>']] }],
        pruefe(w) { const nein = w.map((x, i) => (x === SOLL[i] ? -1 : i)).filter((i) => i >= 0); if (!nein.length) return { ok: true };
          const t = w[0] === '-1' && w[1] === '3' ? 'Welche Grenze liegt im Bild links?' : nein[0] < 2 ? 'Wo beginnt die gefärbte Fläche, und wo endet sie?' : w[2] === 't' ? 'Wie hoch ist ein Rechteck an der Stelle t?' : w[3] === 'Δt' ? 'Die Rechtecke sind jetzt unendlich schmal. Wie schreibt man ihre Breite?' : 'Welche Variable steht an der Achse?'; return { ok: false, nein, text: t }; },
        hilfe: 'Unten steht die linke Grenze, oben die rechte. Danach folgen Höhe und Breite eines Rechtecks.',
        loese: () => ({ werte: SOLL, text: 'Die Fläche reicht von −1 bis 3, der Graph gehört zu g, und an der Achse steht t.' }) });
    } },
    { titel: 'Integral und Flächeninhalt', neu: 'Eine Fläche unterhalb der Achse verkleinert das Integral, vergrößert aber den Flächeninhalt.', baue(k) {
      k.text('Ein Kästchen hat den Inhalt 1. Das Integral und der Flächeninhalt haben hier beide den Wert 4.</p><p>a) Verändere den Graphen so, dass das Integral gleich bleibt, der Flächeninhalt aber größer wird. Ziehe dazu die Strecken.');
      const b = bauGraph(k, BAU_START, () => p.aendern()), sag = gestuft(), ANDERS = 'Welche Flächen zählen beim Integral anders als beim Flächeninhalt?';
      const p = pruefen(k, { bereit: () => b.h().join() !== BAU_START.join(),
        pruefe() { const I = b.I(), A = b.A(), was = 'Was hat sich verändert: das Integral, der Flächeninhalt oder beides?';
          if (I === 4 && A > 4) { k.merke('bau', b.h()); b.fest(); return { ok: true, text: `Richtig. Das Integral hat weiter den Wert 4, der Flächeninhalt ist jetzt ${A}.` }; }
          return { ok: false, text: sag('a', [was, ...(I === 4 ? ['Das Integral ist gleich geblieben, der Flächeninhalt aber auch.', ANDERS]
            : I === A ? [`Das Integral und der Flächeninhalt sind beide ${oder(I - 4)} geworden.`, ANDERS]
            : [`Das Integral ist jetzt ${oder(I - 4)} als am Anfang.`, `Das Integral hat jetzt den Wert ${zahl(I)}. Wie erreichst du wieder 4?`])]) }; },
        loese() { const h = [3, 3, -2, 0]; k.merke('bau', h); b.fest(h); return 'Zum Beispiel so: Das Integral ist 3 + 3 − 2 = 4, der Flächeninhalt ist 3 + 3 + 2 = 8.'; } });
    } },
    { teil: true, titel: 'Integral und Flächeninhalt', neu: 'Das Integral ist nie größer als der Flächeninhalt. Selbst feststellen und begründen.', baue(k) {
      k.text('b) Kannst du den Graphen auch so verändern, dass der Flächeninhalt kleiner ist als das Integral?');
      const b = bauGraph(k, k.merk.bau || BAU_START, () => k.still()), sag = gestuft(), d = document.createElement('div'); d.className = 'wahl quer';
      d.innerHTML = ['Ja, mein Graph zeigt es', 'Nein, das geht nicht'].map((t, i) => `<button type="button" class="teil" data-i="${i}">${t}</button>`).join(''); k.root.append(d); // beide Antworten stehen von Anfang an da, damit nichts verraten wird
      d.addEventListener('click', (e) => { const q = e.target.closest('[data-i]'); if (!q || q.disabled) return;
        if (q.dataset.i === '0') { k.noch(`<p>${sag('ja', ['Vergleiche bei deinem Graphen noch einmal das Integral mit dem Flächeninhalt.', `Bei deinem Graphen hat das Integral den Wert ${zahl(b.I())}, der Flächeninhalt ist ${b.A()}.`, `Das Integral hat den Wert ${zahl(b.I())}, der Flächeninhalt ist ${b.A()}. Welche Flächen müssten dafür beim Flächeninhalt weniger zählen als beim Integral?`])}</p>`); return; }
        k.still(); for (const x of d.children) x.disabled = true; q.classList.add('gut'); k.root.insertAdjacentHTML('beforeend', '<p class="frage">Warum geht das nicht?</p>');
        auswahl(k, { wahl: ['Das Integral und der Flächeninhalt sind immer gleich groß.', 'Flächen unterhalb der x-Achse zählen beim Integral negativ, beim Flächeninhalt aber positiv.', 'Beim Integral zählen nur die Flächen oberhalb der x-Achse.'], ok: 1, danach: () => b.fest(),
          texte: ['Waren beide auch bei deinem Graphen in a) gleich groß?', '', 'Was geschieht mit dem Integral, wenn du eine Strecke unter die x-Achse ziehst?'],
          richtig: 'Richtig. Das Integral kann deshalb nie größer sein als der Flächeninhalt. Liegt der Graph nirgends unterhalb der x-Achse, sind beide gleich groß.' }); });
    } },
    { titel: `Was bedeutet ${integral('14', '17', 'f(t)', 't')} = −40 hier?`, neu: 'Den Wert im Sachzusammenhang deuten: eine Änderung, kein Bestand und keine Änderungsrate.', baue(k) {
      k.text(`In einem Museum gibt <em>f(t)</em> die Änderungsrate der Besucherzahl in Personen pro Stunde an, <em>t</em> ist die Uhrzeit. ${KARTEN_TEXT}`); const T = ['um 40 Personen', 'auf 40 Personen', 'um 40 Personen pro Stunde'];
      kaertchen(k, { muster: ['Von 14 bis 17 Uhr', { art: 'wort' }, 'die Zahl der Besucher', [{ art: 'tempo' }, '.']], vorrat: [{ art: 'wort', werte: ['steigt', 'sinkt'] }, { art: 'tempo', werte: T }],
        pruefe([r, s]) { const nein = [...(r === 'sinkt' ? [] : [0]), ...(s === T[0] ? [] : [1])]; if (!nein.length) return { ok: true };
          return { ok: false, nein, text: nein[0] === 0 ? 'Kommen in diesen 3 Stunden mehr Personen herein oder gehen mehr hinaus?' : s === T[1] ? 'Weißt du, wie viele Personen um 14 Uhr im Museum waren?' : 'Welche Einheit entsteht, wenn man Personen pro Stunde mit Stunden multipliziert?' }; },
        hilfe: 'Ist −40 die Zahl der Besucher, ihre Änderung oder ihre Änderungsrate?',
        loese: () => ({ werte: ['sinkt', T[0]], text: 'Das Integral einer Änderungsrate gibt an, um wie viel sich der Bestand ändert. Das Minuszeichen heißt: Es werden weniger.' }) });
    } },
  ] },
  { id: 'papier', kurz: 'Auf Papier', aufgaben: [
    { titel: 'Jetzt du, auf Papier.', neu: 'Ein Integral mit Dreiecken berechnen, aufschreiben und mit dem Flächeninhalt vergleichen.', baue(k) {
      k.text('Löse Beispiel 3.1 ganz auf Papier. Trage danach deine Ergebnisse ein.');
      papier(k, { bild: 'b31', alt: 'Beispiel 3.1: Integral und Flächeninhalt. Gegeben ist f(x) = x − 2. a) Das Integral von 0 bis 6 mithilfe von Dreiecken berechnen. b) Den Inhalt der gefärbten Fläche berechnen und mit a) vergleichen.', ml: 'bl31', video: 'Video 3.1',
        felder: [{ vor: 'a) Integral:', name: 'Integral', minus: true }, { vor: 'b) Flächeninhalt:', name: 'Flächeninhalt' }],
        pruefe(w) { const nein = gleich(w, [6, 10]), t = w.join(); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: t === '10,6' ? 'Bei welchem von beiden zählt das linke Dreieck negativ?' : t === '10,10' || t === '6,6' ? 'Zählt das linke Dreieck in a) und b) gleich?' : '' }; },
        hilfe: 'Wo schneidet der Graph die x-Achse? Wie breit und wie hoch sind die beiden Dreiecke?' });
    } },
    { titel: 'Geht es auch ohne Rechnung?', neu: 'Begründen mit Symmetrie und Verschiebung statt rechnen.', baue(k) {
      k.text('Löse Beispiel 3.2 auf Papier. Schreibe deine Begründungen auf und trage danach beide Werte ein.');
      papier(k, { bild: 'b32', alt: 'Beispiel 3.2: Integral ohne Rechnung. Gegeben sind f(x) = x³ − 4x und g(x) = f(x) + 3. a) Begründen, dass das Integral von f von −2 bis 2 null ist. b) Das Integral von g von −2 bis 2 ohne Rechnung bestimmen und begründen. c) Beide Werte mit dem Taschenrechner kontrollieren (RUN-Menü: OPTN, CALC, ∫dx).', ml: 'bl32', video: 'Video 3.2', danach: 'Vergleiche jetzt vor allem deine Begründungen mit der Musterlösung.',
        felder: [{ vor: 'Integral von <em>f</em>:', name: 'Integral von f', minus: true }, { vor: 'Integral von <em>g</em>:', name: 'Integral von g', minus: true }],
        pruefe(w) { const nein = gleich(w, [0, 12]); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: w[1] === 3 ? 'Der Graph liegt 3 höher. Auf welcher Breite?' : nein[0] === 0 ? 'Was fällt dir an den beiden Flächen links und rechts der y-Achse auf?' : '' }; },
        hilfe: 'Der Graph von g entsteht, wenn man den Graphen von f nach oben verschiebt. Welche Figur kommt dadurch dazu?' });
    } },
  ] },
  { id: 'check', kurz: 'Kurzcheck', aufgaben: [
    { titel: 'Wie groß sind das Integral von 0 bis 9 und der Flächeninhalt?', neu: 'Prüft: Integral und Flächeninhalt unterscheiden.', baue(k) {
      k.text('Im Bild stehen die Inhalte der drei Teilflächen.'); const F = glatt([[0, 2.4, 0], [3, 0, -2], [4.7, -2.3, 0], [6.7, 0, 1.6], [7.8, 1.2, 0], [9, 0, -1.4]]), [g] = szene(k, false); let farbig = false; // vorher grau, damit die Farbe das Vorzeichen nicht verrät
      const zeichne = () => { const s = system({ W: breite(g), H: 250, mo: 36, x: [0, 9], y: [-3, 3], xs: [3, 9], ys: [], xl: 'x', yl: 'f(x)', gx: 99, gy: 99, ml: 26, mr: 26, mu: 8 }); g.innerHTML = rahmen(s, `${flaecheUnter(F, 0, 9, s, !farbig)}${graph(F, 0, 9, s)}${s.vorn}${marke(s.X(1.2), s.Y(1.05), '5', 'var(--tinte)')}${marke(s.X(4.8), s.Y(-1.1), '8', 'var(--tinte)')}${marke(s.X(7.85), s.Y(.5), '2', 'var(--tinte)')}`); }, zeige = () => { farbig = true; zeichne(); }; passe(g, zeichne);
      felder(k, { felder: [{ vor: 'Integral:', name: 'Integral', minus: true }, { vor: 'Flächeninhalt:', name: 'Flächeninhalt' }],
        pruefe(w, n) { const nein = gleich(w, [-1, 15]); if (!nein.length) { zeige(); return { ok: true }; } return { ok: false, nein, text: n < 2 ? NOCH_NICHT : w[0] === 15 || w[0] === 1 ? 'Welche Teilfläche zählt beim Integral negativ?' : nein[0] === 1 ? 'Kann ein Flächeninhalt kleiner sein als seine größte Teilfläche?' : NOCH_NICHT }; },
        hilfe: 'Welche Teilfläche liegt unterhalb der Achse?', loese() { zeige(); return { werte: [-1, 15], text: '5 − 8 + 2 = −1 und 5 + 8 + 2 = 15' }; } });
    } },
    { titel: 'Wie viele Liter sind nach 3 Minuten im Tank?', neu: 'Prüft: Das Integral nennt nur die Änderung, der Anfangsbestand kommt dazu.', baue(k) {
      k.text(`<em>f(t)</em> ist die Änderungsrate in Litern pro Minute, <em>t</em> die Zeit in Minuten. Es gilt ${integral('0', '3', 'f(t)', 't')} = 12. Am Anfang sind 20 Liter im Tank.`);
      zahlFeld(k, { vor: 'Es sind', nach: 'Liter.', name: 'Liter', pruefe: (w, n) => (w === 32 ? { ok: true } : { ok: false, text: n < 2 ? NOCH_NICHT : { 12: 'Was ist mit den 20 Litern vom Anfang?', 56: 'Sind 12 die Liter pro Minute oder die Liter in allen 3 Minuten?', 36: 'Sind 12 die Liter pro Minute oder die Liter in allen 3 Minuten?', 8: 'Hat das Integral hier ein positives oder ein negatives Vorzeichen?' }[w] || NOCH_NICHT }),
        hilfe: 'Was gibt das Integral einer Änderungsrate an?', loese: () => ({ wert: 32, text: '20 + 12 = 32' }) });
    } },
    { titel: 'Zurück zu den beiden Tagen: An welchem Tag ist am Ende mehr Wasser im Speicher?', art: 'orange', neu: 'Löst die Vermutung ein: gleicher Wert des Integrals bei ganz verschiedenem Verlauf.', baue(k) {
      const v = k.merk.vermutung; if (v != null) k.text(`Am Anfang hast du vermutet: ${TAGE[v]}. Bleibst du dabei?`);
      const zeige = tage(k); auswahl(k, { quer: true, ohneHilfe: true, wahl: TAGE, ok: 2, danach: zeige, texte: ['Bestimme für beide Tage das Integral von 0 bis 8. Ein Kästchen ist 1 m³ wert.', 'Bestimme für beide Tage das Integral von 0 bis 8. Ein Kästchen ist 1 m³ wert.', ''] });
    } },
    { teil: true, titel: 'Beide Integrale haben den Wert 4. Was verschweigen sie?', art: 'orange', neu: '… und beantwortet die Frage des Abschnitts.', baue(k) {
      tage(k)(); auswahl(k, { wahl: ['Um wie viel sich die Wassermenge geändert hat.', 'Wie viel Wasser zwischendurch zu- und abgeflossen ist.', 'Ob am Ende mehr Wasser da ist als am Anfang.'], ok: 1, texte: ['Was bedeutet der Wert 4 für die Wassermenge?', '', 'Was bedeutet es, dass der Wert positiv ist?'] });
    } },
  ] },
];

TEILE.push({
  id: '3', nr: '3', titel: 'Das bestimmte Integral', unter: 'Was sagt ein Integral, und was verschweigt es?', schluessel: 'serie10-abschnitt3-v4', schritte: SCHRITTE,
  schluss: { titel: 'Abschnitt 3 ist geschafft.', text: '<p>Du kannst jetzt Integrale lesen, deuten und mit Flächen berechnen. Weiter geht es mit den Übungen zu Abschnitt 3.</p>', knoepfe: [['3/ueben', 'Zu den Übungen'], ['leitfrage', 'Zurück zur Leitfrage']] },
  ueben: [{ titel: 'Übungen zu Abschnitt 3', liste: [
    { bild: 'u31', titel: '3.1 Blitzrunde', ergebnis: 'Einheiten: a) Schläge, b) Meter, c) Kilowattstunden, d) Zentimeter, e) Meter', ml: 'l31' },
    { bild: 'u32', titel: '3.2 Fläche neben der Parabel', ergebnis: '250/3 ≈ 83,3 Flächeneinheiten', ml: 'l32' },
    { bild: 'u33', titel: '3.3 Kaltstart', ergebnis: 'a) etwa 0,49 Liter; b) etwa 0,53 Liter', ml: 'l33' },
    { bild: 'u34', titel: '3.4 Gasometer', ergebnis: 'b) von 0 bis 6 Uhr etwa +5940 m³, von 6 bis 16 Uhr −9375 m³, von 0 bis 18 Uhr −2500 m³', ml: 'l34' },
    { bild: 'u35', titel: '3.5 Graphen zu vorgegebenen Vorzeichen', ml: 'l35' },
    { bild: 'u36', titel: '3.6 Integrale ablesen', ergebnis: 'a) (1) 0, (2) 0, (3) 1, (4) 2; b) Flächeninhalt und Integral: (1) 5 und −1, (2) 3,25 und −0,25, (3) 5 und 1,5, (4) 6,75 und 0,75', ml: 'l36' },
    { bild: 'u37', titel: '3.7 Integral abschätzen', ml: 'l37' },
    { bild: 'u38', titel: '3.8 Fehlerdetektiv: Mia', ergebnis: 'b) nach 6 Stunden, 86 m³', ml: 'l38' },
    { bild: 'u39', titel: '3.9 Ausblick: Dreiecke zählen', ergebnis: '<em>F(t)</em> = ½ <em>a t²</em> + <em>F₀</em>', ml: 'l39' },
  ] }],
});
}
