// Skalarprodukt, Betrag, Normalenvektor und Winkel (Serie 9 EA: Skalarprodukt und Winkel).
// Rechnet exakt mit Brüchen; Winkel in Grad werden erst bei der Anzeige gerundet (eine Nachkommastelle,
// wie in den Musterlösungen).
import { Bruch, NULL } from './bruch.js';
import { wurzel } from './wurzel.js';

export const skalar = (a, b) => a.reduce((s, x, i) => s.plus(Bruch.von(x).mal(b[i])), NULL);
export const quadrat = (a) => skalar(a, a);
export const kreuz = (a, b) => [a[1].mal(b[2]).minus(a[2].mal(b[1])), a[2].mal(b[0]).minus(a[0].mal(b[2])), a[0].mal(b[1]).minus(a[1].mal(b[0]))];
export const istNull = (a) => a.every((x) => x.null);
export const betrag = (a) => wurzel(quadrat(a)); // { faktor, radikand, rational, zahl }

// cos α = a·b / (|a|·|b|), als Vorzeichen und Wurzel des Betrags (z. B. 1/3 oder √2/2)
export function kosinus(a, b) {
  if (istNull(a) || istNull(b)) throw new Error('Der Nullvektor hat keine Richtung, also auch keinen Winkel.');
  const s = skalar(a, b), q = quadrat(a).mal(quadrat(b));
  const w = wurzel(s.mal(s).durch(q));
  return { s, negativ: s.negativ, w, zahl: (s.negativ ? -1 : 1) * w.zahl };
}
export const winkelGrad = (a, b) => Math.acos(Math.max(-1, Math.min(1, kosinus(a, b).zahl))) * 180 / Math.PI;
// Schnittwinkel zweier Geraden: höchstens 90° (Betrag im Zähler)
export const schnittwinkelGrad = (u, v) => { const w = winkelGrad(u, v); return w > 90 ? 180 - w : w; };
// 70.528… → „70,5°“
export const grad = (x, stellen = 1) => `${(Math.round(x * 10 ** stellen) / 10 ** stellen).toFixed(stellen).replace('.', ',').replace('-', '−')}°`;

const ggt = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
// Vektor auf kleinste ganze Koordinaten bringen (Richtung bleibt), z. B. (2 | −4 | 6) → (1 | −2 | 3)
export function kuerzen(v) {
  if (istNull(v)) return v;
  const kgv = v.reduce((k, x) => k / ggt(k, x.n) * x.n, 1n);
  const ganz = v.map((x) => x.z * (kgv / x.n));
  const g = ganz.reduce((k, x) => ggt(k, x), 0n) || 1n;
  return ganz.map((x) => new Bruch(x / g));
}
// Ein Normalenvektor zu a und b (orthogonal zu beiden), ganzzahlig und gekürzt; null, wenn a und b kollinear sind
export function normalenvektor(a, b) { const n = kreuz(a, b); return istNull(n) ? null : kuerzen(n); }
