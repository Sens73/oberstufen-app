// Fehlerdetektiv zum Antippen: Die Rechnung steht Zeile für Zeile da; gesucht ist die erste falsche Zeile.
// Daten (aus der TeX, „% app: kennung=…-detektiv; falsch=N; warum=…“): { auftrag, zeilen: [LaTeX], falsch: N (ab 1), warum }.
import { tex } from './tex.js';

const zustand = new Map(); // Schritt → { getippt: Set, gefunden }

export function detektivHTML(schritt, d) {
  const z = zustand.get(schritt) || { getippt: new Set(), gefunden: false };
  zustand.set(schritt, z);
  return `<div class="d-karte" data-detektiv="${schritt}">
    <p class="t-kopf"><b>Fehlerdetektiv</b><span>Tippe auf die erste falsche Zeile.</span></p>
    ${d.auftrag ? tex(d.auftrag, 'p', 'd-auftrag') : ''}
    <ol class="d-zeilen">${d.zeilen.map((zeile, i) => {
      const nr = i + 1, getippt = z.getippt.has(nr);
      const klasse = getippt ? (nr === d.falsch ? 'falsch' : 'stimmt') : '';
      return `<li><button class="d-zeile ${klasse}" data-d-zeile="${nr}" ${z.gefunden ? 'disabled' : ''} aria-label="Zeile ${nr}">${tex(`$${zeile}$`)}${getippt ? `<i>${nr === d.falsch ? '✗ hier' : '✓ stimmt'}</i>` : ''}</button></li>`;
    }).join('')}</ol>
    ${z.gefunden ? `<p class="t-rueck ja">Gefunden${z.getippt.size > 1 ? '' : ' auf Anhieb'}. ${tex(d.warum)}</p>`
      : z.getippt.size ? '<p class="t-rueck fast">Diese Zeile stimmt. Such weiter oben oder weiter unten.</p>' : ''}
    ${!z.gefunden && z.getippt.size >= 2 ? '<div class="t-knoepfe"><button class="m-knopf hell" data-d-zeigen>Fehler zeigen</button></div>' : ''}
  </div>`;
}

const angebunden = new WeakSet(); // panel wird beim Werkzeugwechsel ersetzt (cloneNode kopiert data-*)
export function anbinden(panel, daten) {
  if (angebunden.has(panel)) return;
  angebunden.add(panel);
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'), karte = b?.closest('[data-detektiv]');
    if (!karte) return;
    const schritt = karte.dataset.detektiv, d = daten(schritt), z = zustand.get(schritt);
    if (!d || !z) return;
    if (b.dataset.dZeile) { const nr = Number(b.dataset.dZeile); z.getippt.add(nr); if (nr === d.falsch) z.gefunden = true; }
    else if (b.matches('[data-d-zeigen]')) { z.getippt.add(d.falsch); z.gefunden = true; }
    else return;
    karte.outerHTML = detektivHTML(schritt, d);
    import('./tex.js').then((T) => T.aufwerten(panel));
  });
}
