// Bild zum Skalarprodukt: v⃗ wird auf die Richtung von u⃗ projiziert. Regler (oder Ziehen an der Pfeilspitze)
// verändert den Winkel; Vorzeichen und Wert von u⃗·v⃗ = |u⃗|·|v⃗|·cos α laufen mit. Marke in der TeX: „% app: interaktiv=projektion“.
import { math, row, mi, mo, mn, pfeil, pfeile } from '../../kern/mathml.js';

const U = 4, V = 3;               // Längen |u⃗| = 4, |v⃗| = 3
const zustand = new Map();        // Schritt → Winkel in Grad
const f1 = (x) => x.toFixed(1).replace('.', ',').replace('-', '−');

function bild(alpha) {
  const s = 42, ox = 150, oy = 175, r = alpha * Math.PI / 180;
  const vx = ox + V * s * Math.cos(r), vy = oy - V * s * Math.sin(r);
  const px = ox + V * s * Math.cos(r); // Fußpunkt auf der Geraden durch u⃗
  const sp = U * V * Math.cos(r);
  const farbe = Math.abs(sp) < 0.05 ? 'var(--grau)' : sp > 0 ? 'var(--green)' : 'var(--rot)';
  const bogen = (() => { const rr = 26, x = ox + rr * Math.cos(r), y = oy - rr * Math.sin(r); return `M ${ox + rr} ${oy} A ${rr} ${rr} 0 0 0 ${x.toFixed(1)} ${y.toFixed(1)}`; })();
  return `<svg class="p-bild" viewBox="0 0 400 220" role="img" aria-label="Projektion von v auf die Richtung von u, Winkel ${Math.round(alpha)} Grad">
    <defs><marker id="p-spitze" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9z" fill="context-stroke"/></marker></defs>
    <line x1="10" y1="${oy}" x2="390" y2="${oy}" stroke="#c9d6cf" stroke-dasharray="4 5"/>
    ${Math.abs(sp) > 0.05 ? `<line x1="${ox}" y1="${oy}" x2="${px.toFixed(1)}" y2="${oy}" stroke="${farbe}" stroke-width="9" stroke-linecap="round" opacity=".35"/>` : ''}
    <line x1="${vx.toFixed(1)}" y1="${vy.toFixed(1)}" x2="${px.toFixed(1)}" y2="${oy}" stroke="#8a9a92" stroke-dasharray="3 4"/>
    <path d="${bogen}" fill="none" stroke="var(--orange)" stroke-width="2"/>
    <line x1="${ox}" y1="${oy}" x2="${ox + U * s}" y2="${oy}" stroke="#1f4fb8" stroke-width="3" marker-end="url(#p-spitze)"/>
    <line x1="${ox}" y1="${oy}" x2="${vx.toFixed(1)}" y2="${vy.toFixed(1)}" stroke="#b94b32" stroke-width="3" marker-end="url(#p-spitze)"/>
    <circle class="p-griff" cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="16" fill="transparent"/>
    <text x="${ox + U * s - 8}" y="${oy + 22}" fill="#1f4fb8" font-style="italic">u</text>
    <text x="${(ox + vx) / 2 - 16}" y="${(oy + vy) / 2 - 6}" fill="#b94b32" font-style="italic">v</text>
    <text x="${ox + 30 * Math.cos(r / 2) + 2}" y="${oy - 30 * Math.sin(r / 2) - 2}" fill="var(--orange)" font-size="14">α</text>
  </svg>`;
}

function werte(alpha) {
  const sp = U * V * Math.cos(alpha * Math.PI / 180), null0 = Math.abs(sp) < 0.05;
  const art = null0 ? ['rechter Winkel', 'null', 'grau'] : sp > 0 ? ['spitzer Winkel', 'positiv', 'ja'] : ['stumpfer Winkel', 'negativ', 'nein'];
  return `<p class="p-formel">${math(row(pfeil('u'), mo('·'), pfeil('v'), mo('='), mo('|'), pfeil('u'), mo('|'), mo('·'), mo('|'), pfeil('v'), mo('|'), mo('·'), mi('cos'), mo('\u2061'), mi('α'),
    mo('='), mn('4'), mo('·'), mn('3'), mo('·'), mi('cos'), mo('('), mn(f1(alpha)), mo('°'), mo(')'), mo('≈'), mn(null0 ? '0' : f1(sp))))}</p>
    <p class="p-art ${art[2]}"><b>${art[0]}</b> · das Skalarprodukt ist <b>${art[1]}</b>${pfeile(null0 ? ': v⃗ steht senkrecht auf u⃗, die Projektion ist nur ein Punkt.' : sp > 0 ? ': die Projektion von v⃗ zeigt in Richtung von u⃗.' : ': die Projektion von v⃗ zeigt gegen die Richtung von u⃗.')}</p>`;
}

export function projektionHTML(schritt) {
  const a = zustand.get(schritt) ?? 60;
  return `<div class="p-karte" data-projektion="${schritt}">
    <p class="t-kopf"><b>Ausprobieren: Projektion und Skalarprodukt</b><span>${pfeile('Regler oder Pfeilspitze von v⃗ ziehen')}</span></p>
    <div data-p-bild>${bild(a)}</div>
    <label class="p-regler">α = <output>${Math.round(a)}°</output><input type="range" min="0" max="180" step="1" value="${a}" data-p-regler aria-label="Winkel α zwischen u und v"></label>
    <div data-p-werte>${werte(a)}</div>
    <p class="p-frage">Ab welchem Winkel wird das Skalarprodukt negativ? Und wo ist es am größten?</p>
  </div>`;
}

function setzen(karte, a) {
  a = Math.max(0, Math.min(180, Math.round(a)));
  zustand.set(karte.dataset.projektion, a);
  karte.querySelector('[data-p-bild]').innerHTML = bild(a);
  karte.querySelector('[data-p-werte]').innerHTML = werte(a);
  karte.querySelector('output').textContent = `${a}°`;
  const r = karte.querySelector('[data-p-regler]'); if (Number(r.value) !== a) r.value = a;
}

const angebunden = new WeakSet(); // panel wird beim Werkzeugwechsel ersetzt (cloneNode kopiert data-*)
export function anbinden(panel) {
  if (angebunden.has(panel)) return;
  angebunden.add(panel);
  panel.addEventListener('input', (e) => { if (e.target.matches('[data-p-regler]')) setzen(e.target.closest('[data-projektion]'), Number(e.target.value)); });
  let zug = null;
  const winkel = (svg, e) => { const p = svg.getBoundingClientRect(), x = (e.clientX - p.left) * 400 / p.width - 150, y = 175 - (e.clientY - p.top) * 220 / p.height; return Math.atan2(Math.max(0, y), x) * 180 / Math.PI; };
  panel.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest('.p-bild');
    if (!svg) return;
    e.preventDefault();
    zug = { karte: svg.closest('[data-projektion]'), id: e.pointerId };
    setzen(zug.karte, winkel(svg, e));
  });
  panel.addEventListener('pointermove', (e) => { if (zug && e.pointerId === zug.id) { e.preventDefault(); const svg = zug.karte.querySelector('.p-bild'); setzen(zug.karte, winkel(svg, e)); } });
  const ende = () => { zug = null; };
  panel.addEventListener('pointerup', ende); panel.addEventListener('pointercancel', ende);
}
