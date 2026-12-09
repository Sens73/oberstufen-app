// Kleine MathML-Bausteine. Jede Funktion liefert den Inhalt einer <mrow> als Zeichenkette.
// MathML läuft ohne Bibliothek in Safari, Chrome und Firefox.
import { Bruch } from './bruch.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const mi = (s) => `<mi>${esc(s)}</mi>`;
// Klammern und Striche in normaler Höhe werden nicht gedehnt: Mit der TeX-Schrift setzt Chrome sonst Leerraum
// davor und dahinter („A ( 2 | 1 )“). Klammern um eine Tabelle (Spaltenvektor) mit moDehnbar.
const FEST = new Set(['(', ')', '|', '[', ']']);
export const mo = (s) => (FEST.has(s) ? `<mo stretchy="false">${esc(s)}</mo>` : `<mo>${esc(s)}</mo>`);
export const moDehnbar = (s) => `<mo>${esc(s)}</mo>`;
export const mn = (s) => `<mn>${esc(s)}</mn>`;
export const mtext = (s) => `<mtext>${esc(s)}</mtext>`;
export const row = (...teile) => `<mrow>${teile.join('')}</mrow>`;
export const sp = '<mspace width="0.5em"/>';

export function math(inhalt, block = false) {
  return `<math${block ? ' display="block"' : ''}>${inhalt}</math>`;
}

// Dezimalschreibweise für endliche Dezimalbrüche (z. B. Reglerwerte 0,35), sonst Bruch.
let dezimal = false;
export function mitDezimal(fn) { dezimal = true; try { return fn(); } finally { dezimal = false; } }

function dezimaltext(z, n) {
  let k = 0, m = n;
  while (m % 10n === 0n) { m /= 10n; k++; }
  while (m % 2n === 0n || m % 5n === 0n) { if (m % 2n === 0n) { m /= 2n; } else { m /= 5n; } k++; }
  if (m !== 1n || k > 4) return null;
  const s = (z * 10n ** BigInt(k) / n).toString().padStart(k + 1, '0');
  return (s.slice(0, -k) + ',' + s.slice(-k)).replace(/0+$/, '').replace(/,$/, '');
}

// Betrag einer Zahl (ohne Vorzeichen), Brüche als <mfrac>
function betrag(b) {
  const z = (b.z < 0n ? -b.z : b.z);
  if (b.n === 1n) return mn(z.toString());
  const d = dezimal && dezimaltext(z, b.n);
  return d ? mn(d) : `<mfrac>${mn(z.toString())}${mn(b.n.toString())}</mfrac>`;
}

// Zahl mit Vorzeichen; mitKlammer: negative Zahlen eingeklammert (z. B. in Produkten)
export function zahl(b, mitKlammer = false) {
  b = Bruch.von(b);
  if (!b.negativ) return betrag(b);
  const z = row(mo('−'), betrag(b));
  return mitKlammer ? row(mo('('), z, mo(')')) : z;
}

// Name mit Index: name('r', 1) → r₁; name('x') → x
export function name(n, index) {
  return index == null ? mi(n) : `<msub>${mi(n)}${mn(index)}</msub>`;
}

// Vektorpfeil: pfeil('u') → u mit Pfeil, pfeil('OS', true) → Pfeil über OS
export function pfeil(n, index, lang = false) {
  const kern = lang ? row(...[...n].map(mi)) : mi(n);
  const p = `<mover accent="true">${kern}<mo stretchy="${lang}">→</mo></mover>`;
  return index == null ? p : `<msub>${p}${mn(index)}</msub>`;
}

// Spaltenvektor aus Brüchen oder MathML-Zeilen
export function spalte(eintraege) {
  const zeilen = eintraege.map((e) => `<mtr><mtd>${typeof e === 'string' ? e : zahl(e)}</mtd></mtr>`).join('');
  return row(moDehnbar('('), `<mtable class="vek" rowspacing="0.15em" columnalign="right">${zeilen}</mtable>`, moDehnbar(')'));
}

// Punkt in Koordinatenschreibweise: S(5 | −5 | 1)
export function punkt(n, v) {
  const teile = [];
  v.forEach((x, i) => { if (i) teile.push(mo('|')); teile.push(zahl(x)); });
  return row(mi(n), mo('('), ...teile, mo(')'));
}

// Linearer Ausdruck: [[koeffizient, variable | null], ...]. Nullterme fallen weg,
// Koeffizient 1 wird nicht geschrieben, Vorzeichen werden zusammengezogen.
export function linear(terme) {
  const teile = [];
  for (const [k, v] of terme) {
    const b = Bruch.von(k);
    if (b.null) continue;
    const erster = teile.length === 0;
    if (b.negativ) teile.push(mo('−')); else if (!erster) teile.push(mo('+'));
    const a = b.betrag();
    if (v == null) teile.push(betrag(a));
    else if (a.eins) teile.push(mi(v));
    else teile.push(betrag(a), mi(v));
  }
  return teile.length ? row(...teile) : mn('0');
}

// Produkt Zahl · Vektor, z. B. r · (2 4 1) oder (−1) · (2 3 1)
export function vielfaches(faktor, vektor) {
  const f = typeof faktor === 'string' ? faktor : zahl(faktor, true);
  return row(f, mo('·'), spalte(vektor));
}

// Klartext mit Vektorpfeil (a⃗, AB⃗) in HTML mit MathML umwandeln; Systemschriften setzen den
// kombinierenden Pfeil oft falsch. Der übrige Text bleibt unverändert.
export function pfeile(text) {
  return String(text).replace(/([A-Za-z]{1,2})⃗/g, (_, n) => math(pfeil(n, null, n.length > 1)));
}
