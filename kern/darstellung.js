// Rechenweg-Blöcke als HTML in der Form der Musterlösungen:
// Lösungsweg und Überschriften blau, Zusätze orange, Hilfstexte grau, Ergebnis grün im Kasten (Andreas 6.12.),
// Gleichungen ohne Zeilennummern, Gleichheitszeichen untereinander, Randoperation und Pfeil rechts.
import { math, pfeile } from './mathml.js';

// Zeile: { punkt?: '·' | 'Ⓟ' | 'P:' | '⇔', links: MathML oder [MathML je Variable], rel?, rechts, rand?, unter?, neu? }
// pfeile: [{ von, nach }] – Bogen in einem Stück am rechten Rand von Zeile von zur Zeile nach, mit „+“ an der Zielzeile.
function gleichungen(zeilen, pfeile = []) {
  const spalten = Math.max(1, ...zeilen.map((z) => (Array.isArray(z.links) ? z.links.length : 1)));
  const mitPunkt = zeilen.some((z) => z.punkt);
  const bereiche = pfeile.map((p) => ({ ...p, lo: Math.min(p.von, p.nach), hi: Math.max(p.von, p.nach) }));
  const bogen = (i) => {
    if (!bereiche.length) return '';
    const b = bereiche.find((x) => x.lo === i);
    if (b) {
      const n = b.hi - b.lo + 1, rand = `calc(100% / ${2 * n})`;
      const hoch = b.nach < b.von;
      return `<td class="bogen" rowspan="${n}"><span class="arc${hoch ? ' hoch' : ''}" style="top:${rand};bottom:${rand}"><span class="spitze"></span><span class="plus">+</span></span></td>`;
    }
    return bereiche.some((x) => i > x.lo && i <= x.hi) ? '' : '<td class="bogen"></td>';
  };
  const tr = zeilen.map((z, i) => {
    const u = z.unter ? ' unter' : '';
    const links = Array.isArray(z.links)
      ? z.links.map((t) => `<td class="links term${u}">${t ? math(t) : ''}</td>`).join('') + '<td class="term-luecke"></td>'.repeat(spalten - z.links.length)
      : z.unter && spalten > 1 // Unterstrich nur unter dem Ergebnis, nicht über die ganze Breite
        ? `<td class="links" colspan="${spalten - 1}"></td><td class="links unter">${math(z.links)}</td>`
        : `<td class="links${u}" colspan="${spalten}">${math(z.links)}</td>`;
    return `<tr${z.neu && i ? ' class="neu"' : ''}>${mitPunkt ? `<td class="punkt">${z.punkt || ''}</td>` : ''}${links}<td class="rel${u}">${math(`<mo>${z.rel || '='}</mo>`)}</td><td class="rechts${u}">${math(z.rechts)}</td><td class="rand">${z.rand ? math(z.rand) : ''}</td>${bogen(i)}</tr>`;
  }).join('');
  return `<table class="gleichungen">${tr}</table>`;
}

// Aufeinanderfolgende Gleichungsblöcke zu einer Tabelle zusammenfassen: Gleichheitszeichen bleiben untereinander.
export function zusammenfassen(bloecke) {
  const aus = [];
  for (const b of bloecke) {
    const vor = aus[aus.length - 1];
    const pf = b.pfeile || (b.pfeil ? [b.pfeil] : []);
    if (b.art === 'gleichungen' && vor && vor.art === 'gleichungen') {
      const k = vor.zeilen.length;
      vor.zeilen.push(...b.zeilen.map((z, i) => (i ? z : { ...z, neu: true })));
      vor.pfeile.push(...pf.map((p) => ({ von: p.von + k, nach: p.nach + k })));
    } else aus.push(b.art === 'gleichungen' ? { art: 'gleichungen', zeilen: [...b.zeilen], pfeile: [...pf] } : b);
  }
  return aus;
}

export function blockHTML(b) {
  switch (b.art) {
    case 'schritt': return `<h3 class="schritt">${b.text}</h3>`;
    case 'text': return `<p class="loesung">${pfeile(b.html)}</p>`;
    case 'lehr': return `<p class="lehrtext">${pfeile(b.html)}</p>`;
    case 'formel': return `<div class="formel">${b.html}</div>`;
    case 'gleichungen': return gleichungen(b.zeilen, b.pfeile || (b.pfeil ? [b.pfeil] : []));
    case 'hinweis': return `<p class="hinweis">${pfeile(b.html)}</p>`;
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
  el.innerHTML = gruppen.slice(0, n).map((g) => `<section class="rw-gruppe">${zusammenfassen(g).map(blockHTML).join('')}</section>`).join('');
  return { gezeigt: n, gesamt: gruppen.length };
}
