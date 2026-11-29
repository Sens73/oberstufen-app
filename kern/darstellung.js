// Rechenweg-Blöcke als HTML in der Form der Musterlösungen:
// Schritte als Überschrift, Lösungsweg blau, Zusätze orange, Ergebnis im grünen Kasten,
// Gleichungen mit Marke (I, II, …), Gleichheitszeichen untereinander, Randnotiz rechts.
import { math, pfeile } from './mathml.js';

function gleichungen(zeilen) {
  const tr = zeilen.map((z) => `<tr>
    <td class="marke">${z.marke ? z.marke + ':' : ''}</td>
    <td class="links">${math(z.links)}</td>
    <td class="rel">${math(`<mo>${z.rel || '='}</mo>`)}</td>
    <td class="rechts">${math(z.rechts)}</td>
    <td class="rand">${z.rand ? math(z.rand) : ''}</td></tr>`).join('');
  return `<table class="gleichungen">${tr}</table>`;
}

export function blockHTML(b) {
  switch (b.art) {
    case 'schritt': return `<h3 class="schritt">${b.text}</h3>`;
    case 'text': return `<p class="loesung">${pfeile(b.html)}</p>`;
    case 'lehr': return `<p class="lehrtext">${pfeile(b.html)}</p>`;
    case 'formel': return `<div class="formel">${b.html}</div>`;
    case 'gleichungen': return gleichungen(b.zeilen);
    case 'ergebnis': return `<div class="ergebnis">${b.html}</div>`;
    default: return '';
  }
}

// Rechenweg in ein Element schreiben. sichtbar: Anzahl der gezeigten Schritte (null = alle).
// Ein „Schritt“ umfasst eine Überschrift mit allem bis zur nächsten.
export function gruppiere(bloecke) {
  const gruppen = [];
  for (const b of bloecke) {
    if (b.art === 'schritt' || b.art === 'ergebnis' || gruppen.length === 0) gruppen.push([]);
    gruppen[gruppen.length - 1].push(b);
  }
  return gruppen;
}

export function zeigeRechenweg(el, bloecke, sichtbar = null) {
  const gruppen = gruppiere(bloecke);
  const n = sichtbar == null ? gruppen.length : Math.min(sichtbar, gruppen.length);
  el.innerHTML = gruppen.slice(0, n).map((g) => `<section class="rw-gruppe">${g.map(blockHTML).join('')}</section>`).join('');
  return { gezeigt: n, gesamt: gruppen.length };
}
