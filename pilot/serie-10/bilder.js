// Bilder: Koordinatensysteme, Flächen, Becken, Stausee. Alles als SVG-Text, damit jede Aufgabe es neu zeichnen kann.
'use strict';
const zahl = (n) => String(Math.round(n * 100) / 100).replace('.', ',').replace('-', '−');
const mitVz = (n) => (n > 0 ? '+' : '') + zahl(n);
const klemme = (x, a, b) => Math.max(a, Math.min(b, x));

// Koordinatensystem der Breite W. ml: Rand links für die Zahlen.
function system({ W, H, x: [x0, x1], y: [y0, y1], xs, ys, xl, yl, gx = 1, gy = 1, ml = 40, mr = 14, mo = 38, mu = 26, ohneY = false }) {
  const X = (t) => ml + (t - x0) / (x1 - x0) * (W - ml - mr);
  const Y = (v) => mo + (y1 - v) / (y1 - y0) * (H - mo - mu);
  let g = '';
  for (let t = x0; t <= x1 + 1e-9; t += gx) g += `<path d="M${X(t)} ${Y(y0)}V${Y(y1)}"/>`;
  for (let v = y0; v <= y1 + 1e-9; v += gy) g += `<path d="M${X(x0)} ${Y(v)}H${X(x1)}"/>`;
  const hinten = `<g stroke="var(--gitter)" stroke-width="1">${g}</g>`;
  const halo = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
  const vorn = `<g stroke="var(--tinte)" stroke-width="1.2" fill="none"><path d="M${X(x0) - 4} ${Y(0)}H${X(x1) + 9}"/><path d="M${X(x1) + 3} ${Y(0) - 4}l7 4l-7 4"/>${ohneY ? '' : `<path d="M${X(x0)} ${Y(y0)}V${mo - 13}"/><path d="M${X(x0) - 4} ${mo - 7}l4 -7l4 7"/>`}</g>
    <g fill="var(--tinte)" font-size="14" ${halo}>
    ${xs.map((t) => `<text x="${X(Array.isArray(t) ? t[0] : t)}" y="${Y(0) + 18}" text-anchor="middle">${Array.isArray(t) ? t[1] : zahl(t)}</text>`).join('')}
    ${ys.map((v) => `<text x="${X(x0) - 8}" y="${Y(v) + 5}" text-anchor="end">${zahl(v)}</text>`).join('')}
    <text x="${W - 2}" y="${Y(0) - 9}" text-anchor="end">${xl}</text>
    <text x="${Math.max(2, X(x0) - 34)}" y="${mo - 21}">${yl}</text></g>`; // steht direkt über der Pfeilspitze
  return { X, Y, W, H, x0, x1, y0, y1, hinten, vorn };
}
// Farben der Flächen: Blau = kommt dazu, Orange mit Schraffur = fließt ab. Zart = noch nicht erreicht.
const schraffur = (id, f, grund, strich) => `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${f}" fill-opacity="${grund}"/><path d="M0 0V8" stroke="${f}" stroke-opacity="${strich}" stroke-width="2.4"/></pattern>`;
const MUSTER = `<defs>${schraffur('weg-muster', 'var(--abfluss)', .2, .5)}${schraffur('weg-zart', 'var(--blau)', .05, .12)}</defs>`;
const rahmen = (s, inhalt, extra = '') => `<svg viewBox="0 0 ${s.W} ${s.H}" role="img" ${extra}>${MUSTER}${s.hinten}${inhalt}</svg>`;

// Stückweise konstante Rate: [{ a, b, r }]
const aenderung = (st, t) => st.reduce((s, q) => s + q.r * klemme(t - q.a, 0, q.b - q.a), 0);
const stufenBild = (st, s) => `<g stroke="var(--graph)" stroke-width="2.2" stroke-linecap="round">${st.map((q) => `<path d="M${s.X(q.a)} ${s.Y(q.r)}H${s.X(q.b)}"/>`).join('')}</g>${sprungstellen(st, s)}`;
// Sprungstelle: leerer Kreis, wo der alte Abschnitt endet, voller Punkt, wo der neue beginnt. So gehört zu jeder Stelle genau ein Funktionswert.
const sprungstellen = (st, s) => st.slice(1).map((q, i) => {
  const p = st[i], x = s.X(q.a); if (p.b !== q.a || p.r === q.r) return '';
  return `<circle cx="${x}" cy="${s.Y(p.r)}" r="3.6" fill="#fff" stroke="var(--graph)" stroke-width="1.6"/><circle cx="${x}" cy="${s.Y(q.r)}" r="4.4" fill="var(--graph)"/>`;
}).join('');
const rechteck = (s, a, b, r, art) => { const y = Math.min(s.Y(0), s.Y(r)), h = Math.abs(s.Y(0) - s.Y(r)); return `<rect x="${s.X(a)}" y="${y}" width="${s.X(b) - s.X(a)}" height="${h}" ${art}/>`; };
// Flächen bis zur Stelle t; grund: bis dorthin ist alles schon zart gefärbt
function flaechen(st, t, s, grund = 0) {
  return st.map((q) => {
    if (!q.r) return ''; const e = klemme(t, q.a, q.b), z = klemme(grund, q.a, q.b);
    return (z > e ? rechteck(s, e, z, q.r, q.r > 0 ? 'fill="var(--blau)" fill-opacity=".07"' : 'fill="url(#weg-zart)"') : '') +
      (e > q.a ? rechteck(s, q.a, e, q.r, q.r > 0 ? 'fill="var(--blau)" fill-opacity=".2"' : 'fill="url(#weg-muster)"') : '');
  }).join('');
}
// Inhalte der Flächen bis zur Stelle t; nur: Nummern der Abschnitte
const inhalte = (st, t, s, vz = true, nur = null) => st.map((q, i) => {
  const e = Math.min(t, q.b); if (e <= q.a || !q.r || (nur && !nur.includes(i))) return '';
  const v = q.r * (e - q.a); return marke(s.X(q.a) + (s.X(e) - s.X(q.a)) / 2, (s.Y(0) + s.Y(q.r)) / 2, vz ? mitVz(v) : zahl(Math.abs(v)), v > 0 ? 'var(--blau)' : 'var(--abfluss-text)');
}).join('');
const marke = (x, y, t, f = 'var(--blau)') => `<g><rect x="${x - 7 - t.length * 5}" y="${y - 13}" width="${14 + t.length * 10}" height="26" rx="8" fill="#fff" fill-opacity=".92"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="600" fill="${f}">${t}</text></g>`;

// Senkrechte Linie mit Griff an der Zeitachse
function schieber(s, t, { farbe = 'var(--blau)', text = '', griff = true } = {}) {
  const x = s.X(t);
  // Die Linie lässt die Zahlen an der Achse frei
  const strich = (a, b) => `<path d="M${x} ${a}V${b}" stroke="${farbe}" stroke-width="2.5" stroke-dasharray="6 5"/>`, null_ = s.Y(0), unten = s.Y(s.y0);
  return `${strich(s.Y(s.y1), null_)}${unten > null_ + 24 ? strich(null_ + 24, unten) : ''}${griff ? `<circle class="ring" cx="${x}" cy="${s.Y(s.y0) + 8}" r="14" fill="#fff" stroke="${farbe}" stroke-width="3"/><circle cx="${x}" cy="${s.Y(s.y0) + 8}" r="6.5" fill="${farbe}"/>` : ''}${text ? `<text x="${x}" y="${s.Y(s.y1) - 4}" text-anchor="${x > s.W - 90 ? 'end' : x < 90 ? 'start' : 'middle'}" font-size="14" font-weight="600" fill="${farbe}" paint-order="stroke" stroke="#fff" stroke-width="5">${text}</text>` : ''}`;
}
// Zieht einen Wert waagerecht (oder senkrecht); wirkt mit Finger, Maus und Pfeiltasten
function ziehbar(huelle, { lies, setze, vonX, schritt, min, max, name }) {
  const an = () => {
    const svg = huelle.querySelector('svg'); if (!svg) return;
    svg.setAttribute('role', 'slider'); svg.setAttribute('tabindex', '0'); svg.setAttribute('aria-label', name);
    svg.setAttribute('aria-valuemin', min); svg.setAttribute('aria-valuemax', max); svg.setAttribute('aria-valuenow', lies());
    svg.setAttribute('class', 'ziehflaeche');
  };
  const nimm = (e) => {
    const svg = huelle.querySelector('svg'), r = svg.getBoundingClientRect(), w = svg.viewBox.baseVal.width;
    const v = klemme(Math.round(vonX((e.clientX - r.left) * w / r.width) / schritt) * schritt, min, max);
    if (v !== lies()) { setze(v); an(); }
  };
  let zieht = false;
  huelle.addEventListener('pointerdown', (e) => { if (huelle.dataset.fest || !e.target.closest('svg')) return; zieht = true; huelle.setPointerCapture(e.pointerId); nimm(e); });
  huelle.addEventListener('pointermove', (e) => { if (zieht && !huelle.dataset.fest) nimm(e); });
  for (const n of ['pointerup', 'pointercancel']) huelle.addEventListener(n, () => { zieht = false; });
  huelle.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!d || huelle.dataset.fest) return;
    e.preventDefault(); setze(klemme(lies() + d * schritt, min, max)); an(); huelle.querySelector('svg').focus();
  });
  an(); return an;
}

// Kleine Bewegung von a nach b, ohne Bewegung bei „Bewegung reduzieren“
function laufe(a, b, ms, zeig) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return zeig(b);
  const t0 = performance.now(), los = (n) => { const u = klemme((n - t0) / ms, 0, 1); zeig(a + (b - a) * u); if (u < 1) requestAnimationFrame(los); };
  requestAnimationFrame(los);
}

// Becken im Schnitt: stand 0…1, rate bestimmt Zulauf oder Ablauf; linie: Marke für einen früheren Stand
function becken({ stand, rate = 0, linie = null, linienText = '', text = '' }) {
  const oben = 62, unten = 166, y = unten - stand * (unten - oben);
  const kacheln = Array.from({ length: 10 }, (_, i) => `<path d="M${34 + i * 17} 56V172"/>`).join('') + Array.from({ length: 7 }, (_, i) => `<path d="M22 ${66 + i * 17}H198"/>`).join('');
  return `<svg class="becken" viewBox="0 0 240 206" role="img" aria-label="Becken im Querschnitt"><defs><linearGradient id="wasser" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6db9ee"/><stop offset="1" stop-color="#2f7fc6"/></linearGradient></defs>
    <path d="M0 56H18V178H202V56H240V206H0Z" fill="#cfc7b8"/><path d="M0 56H18V178H202V56H240V63H209V185H11V63H0Z" fill="#a89f8d"/>
    <rect x="18" y="56" width="184" height="122" fill="#eef7fb"/><g stroke="#d5e8f1" stroke-width="1">${kacheln}</g>
    ${rate > 0 ? `<path d="M50 30C58 32 60 40 60 50V${Math.max(y, 58) + 4}H${60 + 4 + rate * 1.6}V50C${64 + rate * 1.6} 36 62 24 50 22Z" fill="#6db9ee"/>` : ''}
    <path d="M8 16H50V34H8Z" fill="#6c7772"/><path d="M8 16H50V21H8Z" fill="#8f9a95"/><rect x="45" y="12" width="8" height="26" rx="2" fill="#56605b"/>
    <path d="M18 ${y}q23 -5 46 0t46 0t46 0t46 0V178H18Z" fill="url(#wasser)" fill-opacity=".9"/>
    <path d="M18 ${y}q23 -5 46 0t46 0t46 0t46 0" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>
    <path d="M170 56V120M186 56V120M170 78H186M170 96H186M170 114H186M170 56C170 40 178 40 178 48M186 56C186 40 194 40 194 48" fill="none" stroke="#7d8984" stroke-width="3"/>
    <rect x="196" y="160" width="44" height="14" fill="#6c7772"/><rect x="194" y="156" width="8" height="22" rx="2" fill="#56605b"/>
    ${rate < 0 ? '<path d="M206 167H230M224 161l7 6l-7 6" stroke="#9fd4f5" stroke-width="3" fill="none"/>' : ''}
    ${linie != null ? `<path d="M18 ${unten - linie * (unten - oben)}H202" stroke="var(--marke)" stroke-width="2.5" stroke-dasharray="6 5"/>${linienText ? `<text x="24" y="${unten - linie * (unten - oben) - 6}" font-size="14" font-weight="600" fill="var(--marke)" paint-order="stroke" stroke="#fff" stroke-width="4">${linienText}</text>` : ''}` : ''}
    ${text ? `<text x="110" y="200" text-anchor="middle" font-size="15" font-weight="600" fill="#24473b">${text}</text>` : ''}</svg>`;
}

// Stausee an einem Regentag: Rate mit Höchstwert um 8 Uhr, Nullstelle 14 Uhr, tiefster Stelle 19 Uhr
const STUETZEN = [[0, 1.5, .25], [8, 6, 0], [14, 0, -1.15], [19, -3, 0], [24, -1, .6]];
function seeRate(t) {
  let i = 0; while (i < STUETZEN.length - 2 && t > STUETZEN[i + 1][0]) i++;
  const [a, p, m] = STUETZEN[i], [b, q, n] = STUETZEN[i + 1], h = b - a, u = (t - a) / h;
  return (1 + 2 * u) * (1 - u) ** 2 * p + u * (1 - u) ** 2 * h * m + u * u * (3 - 2 * u) * q + u * u * (u - 1) * h * n;
}
const SEE = [0]; for (let i = 1; i <= 240; i++) SEE[i] = SEE[i - 1] + .1 * (seeRate(i / 10 - .1) + seeRate(i / 10)) / 2;
const kurve = (f, a, b, s, d = .2) => { let p = ''; for (let t = a; t <= b + 1e-9; t += d) p += `${p ? 'L' : 'M'}${s.X(t).toFixed(1)} ${s.Y(f(t)).toFixed(1)}`; return p; };
const seeBild = () => `<svg class="held" viewBox="0 0 800 190" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Stausee an einem Regentag"><defs>
  <linearGradient id="hi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f9aa8"/><stop offset="1" stop-color="#d3e0e2"/></linearGradient>
  <linearGradient id="se" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc0d6"/><stop offset="1" stop-color="#2f6f8f"/></linearGradient></defs>
  <rect width="800" height="190" fill="url(#hi)"/>
  <path d="M0 96C90 40 150 66 230 88C310 40 380 34 470 84C560 50 640 40 800 92V190H0Z" fill="#a9bdbd"/>
  <path d="M0 118C70 84 160 86 250 116C340 86 430 90 520 112C610 90 700 84 800 116V190H0Z" fill="#7ba08f"/>
  <path d="M0 132C120 118 200 122 300 126H640V190H0Z" fill="url(#se)"/>
  <path d="M60 146H150M210 160H330M120 174H240M380 144H470M430 168H560" stroke="#cfe6ef" stroke-width="2" stroke-opacity=".7"/>
  <path d="M0 112C50 104 92 118 126 140C90 150 40 152 0 150Z" fill="#4f7d67"/>
  <path d="M604 108H646C652 138 668 168 690 190H604Z" fill="#c9c6bd"/><path d="M604 108H618V190H604Z" fill="#a7a498"/><path d="M598 102H652V111H598Z" fill="#e3e0d6"/>
  <path d="M646 120C700 112 750 116 800 126V190H690C668 168 654 140 646 120Z" fill="#4f7d67"/><path d="M690 190C720 180 760 178 800 182V190Z" fill="#5f9bb4"/>
  <path d="M90 34c-22 0-24-24-2-24c6-16 34-14 38 0c20-4 28 24 4 24ZM330 30c-24 0-26-22-4-24c8-14 38-14 42 2c24-2 26 22 2 22ZM560 40c-22 0-24-22-2-24c8-16 36-12 40 2c20-2 24 22 2 22Z" fill="#eef3f3"/>
  <g stroke="#f4f8f8" stroke-width="2" stroke-linecap="round" stroke-opacity=".75">${Array.from({ length: 42 }, (_, i) => { const x = 20 + (i * 97) % 770, y = 44 + (i * 53) % 80; return `<path d="M${x} ${y}l-5 15"/>`; }).join('')}</g></svg>`;

/* ---------- Gekrümmte Graphen und Streifen ---------- */
// Glatte Kurve durch Stützen [x, y, Steigung]
const glatt = (st) => (t) => {
  let i = 0; while (i < st.length - 2 && t > st[i + 1][0]) i++;
  const [a, p, m] = st[i], [b, q, n] = st[i + 1], h = b - a, u = (t - a) / h;
  return (1 + 2 * u) * (1 - u) ** 2 * p + u * (1 - u) ** 2 * h * m + u * u * (3 - 2 * u) * q + u * u * (u - 1) * h * n;
};
const linie = (d, f = 'var(--graph)', b = 2.2, rest = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${b}" stroke-linejoin="round" ${rest}/>`;
const graph = (f, a, b, s, farbe, breit) => linie(kurve(f, a, b, s, (b - a) / 90), farbe, breit);
// Fläche zwischen Graph und Achse, oberhalb blau, unterhalb orange schraffiert.
// neutral: beides grau, wenn das Vorzeichen erst zu finden ist (wie in den Übungen 3.4 und 3.6 der Serie)
const GRAUFLAECHE = 'fill="var(--graph)" fill-opacity=".16"';
const flaecheUnter = (f, a, b, s, neutral = false) => [[Math.max, 'fill="var(--blau)" fill-opacity=".2"'], [Math.min, 'fill="url(#weg-muster)"']].map(([m, farbe]) => {
  let da = false; const g = (x) => { const v = m(f(x), 0); if (Math.abs(v) > 1e-6) da = true; return v; }, d = kurve(g, a, b, s, (b - a) / 240);
  return da ? `<path d="${d}L${s.X(b)} ${s.Y(0)}L${s.X(a)} ${s.Y(0)}Z" ${neutral ? GRAUFLAECHE : farbe}/>` : '';
}).join('');
const strecken = (pt) => (t) => { let i = 0; while (i < pt.length - 2 && t > pt[i + 1][0]) i++; const [a, p] = pt[i], [b, q] = pt[i + 1]; return p + (q - p) * (t - a) / (b - a); };
// Kleinster und größter Funktionswert in [u; v], dazu die Stelle
const extrem = (f, u, v) => { let k = [u, f(u)], g = [u, f(u)]; for (let i = 1; i <= 60; i++) { const x = u + (v - u) * i / 60, y = f(x); if (y < k[1] - 1e-9) k = [x, y]; if (y > g[1] + 1e-9) g = [x, y]; } return { min: k, max: g }; };
const streifen = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]);
const RAND = 'stroke="var(--blau)" stroke-width="1.6"';
const saeulen = (hs, a, b, s, art = '') => hs.map((h, i) => rechteck(s, a + (b - a) * i / hs.length, a + (b - a) * (i + 1) / hs.length, h, art || (h < 0 ? 'fill="url(#weg-muster)" stroke="var(--abfluss)" stroke-width="1.6"' : `fill="var(--blau)" fill-opacity=".2" ${RAND}`))).join('');
