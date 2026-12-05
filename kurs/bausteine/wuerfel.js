// Leitfrage zum Anfassen (Serie 9 EA): Unter welchem Winkel schneiden sich zwei Raumdiagonalen eines Würfels?
// Erst schätzen und eintippen, dann den Würfel drehen (der Winkel sieht im Bild je nach Blickrichtung anders aus),
// zuletzt auflösen (cos α = 1/3, α ≈ 70,5°). Im Serienkopf ohne Auflösung, im Schritt „Zurück zur Leitfrage“ mit.
// Marke in der TeX: „% app: interaktiv=wuerfeldiagonalen“. Muster für weitere Schätzfragen mit Bild.
import { math, row, mi, mo, pfeil, spalte } from '../../kern/mathml.js';

// Koordinaten wie in der Serie (Leitfrage-Aufgabe): A(0|0|0), B(4|0|0), G(4|4|4), H(0|4|4)
const P = { A: [0, 0, 0], B: [4, 0, 0], C: [4, 4, 0], D: [0, 4, 0], E: [0, 0, 4], F: [4, 0, 4], G: [4, 4, 4], H: [0, 4, 4] };
const KANTEN = ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'GH', 'HE', 'AE', 'BF', 'CG', 'DH'];
const WAHR = Math.acos(1 / 3) * 180 / Math.PI; // 70,53°
const SPEICHER = 'oberstufen-schaetzung';
const ansicht = { th: 70, ph: 20 }; // Blick wie im Schrägbild der Serie (AB nach rechts, D hinten)
const offen = new Set(); // Schritte, deren Auflösung gezeigt wird
const f1 = (x) => x.toFixed(1).replace('.', ',');
const schaetzung = () => { try { return JSON.parse(localStorage.getItem(SPEICHER) || '{}')['wuerfeldiagonalen'] ?? null; } catch { return null; } };
function merken(w) { try { const d = JSON.parse(localStorage.getItem(SPEICHER) || '{}'); d.wuerfeldiagonalen = w; localStorage.setItem(SPEICHER, JSON.stringify(d)); } catch { /* privat */ } }

function proj([x, y, z]) {
  const t = ansicht.th * Math.PI / 180, p = ansicht.ph * Math.PI / 180;
  x -= 2; y -= 2; z -= 2;
  const a = x * Math.cos(t) - y * Math.sin(t), b = x * Math.sin(t) + y * Math.cos(t);
  return [200 + 34 * b, 150 - 34 * (z * Math.cos(p) - a * Math.sin(p)), a * Math.cos(p) + z * Math.sin(p)];
}
function scheinbar() {
  const M = proj([2, 2, 2]), g = proj(P.G), h = proj(P.H);
  const u = [g[0] - M[0], g[1] - M[1]], v = [h[0] - M[0], h[1] - M[1]];
  const c = (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v);
  return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
}

function bild(mitWert) {
  const kanten = KANTEN.map(([a, b]) => { const p = proj(P[a]), q = proj(P[b]); return `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}"/>`; }).join('');
  const diag = (a, b, farbe) => { const p = proj(P[a]), q = proj(P[b]); return `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${farbe}" stroke-width="3"/>`; };
  // Winkelbogen im Raum: von MG nach MH um M(2|2|2), Radius 0,9
  const e1 = [1, 1, 1].map((x) => x / Math.sqrt(3)), mh = [-1, 1, 1].map((x) => x / Math.sqrt(3));
  const k = mh.reduce((s, x, i) => s + x * e1[i], 0), e2r = mh.map((x, i) => x - k * e1[i]), l = Math.hypot(...e2r), e2 = e2r.map((x) => x / l);
  const bog = [];
  for (let i = 0; i <= 24; i++) { const t = WAHR * Math.PI / 180 * i / 24; const p = proj([0, 1, 2].map((j) => 2 + 0.9 * (Math.cos(t) * e1[j] + Math.sin(t) * e2[j]))); bog.push(`${p[0].toFixed(1)},${p[1].toFixed(1)}`); }
  const M = proj([2, 2, 2]);
  // Ecken, die im Bild zusammenfallen (z. B. D und E beim Blick senkrecht auf die Diagonalebene), bekommen eine gemeinsame Marke.
  const orte = [];
  for (const [n, p] of Object.entries(P)) {
    const q = proj(p), da = orte.find((o) => Math.hypot(o.q[0] - q[0], o.q[1] - q[1]) < 9);
    if (da) da.n.push(n); else orte.push({ q, n: [n] });
  }
  const marken = orte.map(({ q, n }) => { const dx = q[0] - 200, dy = q[1] - 150, d = Math.hypot(dx, dy) || 1, r = n.length > 1 ? 20 : 13; return `<text x="${(q[0] + r * dx / d).toFixed(1)}" y="${(q[1] + r * dy / d + 5).toFixed(1)}" text-anchor="middle">${n.join(', ')}</text>`; }).join('');
  const mitte = proj([0, 1, 2].map((j) => 2 + 1.3 * (Math.cos(WAHR * Math.PI / 360) * e1[j] + Math.sin(WAHR * Math.PI / 360) * e2[j])));
  return `<svg class="w-bild" viewBox="0 0 400 300" role="img" aria-label="Würfel mit zwei Raumdiagonalen; ziehen zum Drehen">
    <g stroke="#9aaba3" stroke-width="1.5">${kanten}</g>
    ${diag('A', 'G', '#1f4fb8')}${diag('B', 'H', '#b94b32')}
    <polyline points="${bog.join(' ')}" fill="none" stroke="var(--orange)" stroke-width="2.5"/>
    <circle cx="${M[0].toFixed(1)}" cy="${M[1].toFixed(1)}" r="3" fill="var(--ink)"/>
    ${mitWert ? `<text x="${mitte[0].toFixed(1)}" y="${mitte[1].toFixed(1)}" fill="var(--orange)" font-weight="600" text-anchor="middle">${f1(WAHR)}°</text>` : `<text x="${mitte[0].toFixed(1)}" y="${mitte[1].toFixed(1)}" fill="var(--orange)" font-weight="600" text-anchor="middle">α</text>`}
    <g class="w-namen">${marken}</g>
  </svg>`;
}

export function wuerfelHTML(schritt, { aufloesen = true } = {}) {
  const s = schaetzung(), auf = aufloesen && offen.has(schritt);
  const vergleich = s === null ? '' : Math.abs(s - WAHR) < 2.5 ? 'Deine Schätzung war sehr gut.' : Math.abs(s - 90) < 3 ? 'Viele schätzen 90°, weil die Diagonalen im Schrägbild fast senkrecht wirken.' : Math.abs(s - 60) < 3 ? 'Viele schätzen 60°. Knapp daneben.' : `Deine Schätzung lag ${f1(Math.abs(s - WAHR))}° daneben.`;
  return `<div class="w-karte" data-wuerfel="${schritt}" data-aufloesen="${aufloesen ? 1 : 0}">
    <p class="t-kopf"><b>Leitfrage zum Anfassen</b><span>Raumdiagonalen [AG] und [BH] im Würfel</span></p>
    ${s === null
      ? `<p>Unter welchem Winkel α schneiden sich die beiden Raumdiagonalen? Schätze, bevor du den Würfel drehst.</p>
         <div class="t-eingabe"><span>α ≈</span><input class="t-zahl" data-w-schaetzung inputmode="decimal" autocomplete="off" aria-label="Geschätzter Winkel in Grad"><span>°</span><button class="m-knopf gruen" data-w-merken>Schätzung merken</button></div>`
      : `<div data-w-bild>${bild(auf)}</div>
         <p class="w-zeile">Deine Schätzung: <b>${f1(s)}°</b> · im Bild sieht α gerade aus wie <b data-w-schein>${Math.round(scheinbar())}°</b> <button class="leise-knopf" data-w-neu>neu schätzen</button></p>
         <p class="w-tipp">Zieh am Würfel. Je nach Blickrichtung sieht der Winkel anders aus. Welcher Wert ist der echte?</p>
         <div class="t-knoepfe"><button class="m-knopf hell" data-w-senkrecht>Senkrecht auf die Diagonalebene schauen</button>
         ${aufloesen ? (auf ? '' : '<button class="m-knopf gruen" data-w-aufloesen>Auflösen</button>') : '<span class="w-spaeter">Die Auflösung folgt in „Zurück zur Leitfrage“.</span>'}</div>
         ${auf ? `<p class="t-rueck ja">α ≈ ${f1(WAHR)}°: Mit ${math(row(pfeil('AG', null, true), mo('='), spalte([4, 4, 4])))} und ${math(row(pfeil('BH', null, true), mo('='), spalte([-4, 4, 4])))} ist ${math(row(mi('cos'), mo('('), mi('α'), mo(')'), mo('='), '<mfrac><mn>16</mn><mrow><mn>48</mn></mrow></mfrac>', mo('='), '<mfrac><mn>1</mn><mn>3</mn></mfrac>'))}. ${vergleich} Im Bild stimmt der Winkel nur, wenn man senkrecht auf die Ebene durch beide Diagonalen schaut.</p>` : ''}`}
  </div>`;
}

const angebunden = new WeakSet(); // panel wird beim Werkzeugwechsel ersetzt (cloneNode kopiert data-*)
export function anbinden(panel) {
  if (angebunden.has(panel)) return;
  angebunden.add(panel);
  const neu = (karte) => { karte.outerHTML = wuerfelHTML(karte.dataset.wuerfel, { aufloesen: karte.dataset.aufloesen === '1' }); };
  const alleNeu = () => panel.querySelectorAll('[data-wuerfel]').forEach(neu);
  const merkenAus = (karte) => {
    const f = karte.querySelector('[data-w-schaetzung]'), w = Number(String(f.value).replace(',', '.').replace('°', ''));
    if (!(w > 0 && w < 180)) { f.classList.add('falsch'); return; }
    merken(w); alleNeu();
  };
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'), karte = b?.closest('[data-wuerfel]');
    if (!karte) return;
    if (b.matches('[data-w-merken]')) merkenAus(karte);
    else if (b.matches('[data-w-neu]')) { merken(null); offen.delete(karte.dataset.wuerfel); alleNeu(); }
    else if (b.matches('[data-w-aufloesen]')) { offen.add(karte.dataset.wuerfel); neu(karte); }
    else if (b.matches('[data-w-senkrecht]')) {
      const start = { ...ansicht }, t0 = performance.now();
      const schritt = (t) => { const k = Math.min(1, (t - t0) / 600), s = k * k * (3 - 2 * k); ansicht.th = start.th + (90 - start.th) * s; ansicht.ph = start.ph + (45 - start.ph) * s; zeichnen(); if (k < 1) requestAnimationFrame(schritt); };
      requestAnimationFrame(schritt);
    }
  });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-w-schaetzung]')) { e.preventDefault(); merkenAus(e.target.closest('[data-wuerfel]')); } });
  function zeichnen() {
    panel.querySelectorAll('[data-wuerfel]').forEach((k) => {
      const f = k.querySelector('[data-w-bild]'); if (!f) return;
      f.innerHTML = bild(k.dataset.aufloesen === '1' && offen.has(k.dataset.wuerfel));
      k.querySelector('[data-w-schein]').textContent = `${Math.round(scheinbar())}°`;
    });
  }
  let zug = null;
  panel.addEventListener('pointerdown', (e) => { if (!e.target.closest('.w-bild')) return; e.preventDefault(); zug = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  panel.addEventListener('pointermove', (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    e.preventDefault();
    ansicht.th -= (e.clientX - zug.x) * 0.5; ansicht.ph = Math.max(-85, Math.min(85, ansicht.ph + (e.clientY - zug.y) * 0.5));
    zug.x = e.clientX; zug.y = e.clientY;
    zeichnen();
  });
  const ende = () => { zug = null; };
  panel.addEventListener('pointerup', ende); panel.addEventListener('pointercancel', ende);
}
