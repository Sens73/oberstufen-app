// Quadratwurzel eines nichtnegativen Bruchs, so weit wie möglich teilweise radiziert:
// √(q) = a·√b / n mit ganzen a, b, n. Für Längen und Abstände.
import { Bruch } from './bruch.js';
import { row, mn, mo, zahl } from './mathml.js';

function teilweise(n) { // n = a²·b mit b quadratfrei
  let a = 1n, b = n;
  for (let p = 2n; p * p <= b; p++) while (b % (p * p) === 0n) { b /= p * p; a *= p; }
  return [a, b];
}

export function wurzel(q) {
  q = Bruch.von(q);
  if (q.negativ) throw new Error('Wurzel aus einer negativen Zahl');
  // √(z/n) = √(z·n)/n
  const [a, b] = teilweise(q.z * q.n);
  const faktor = new Bruch(a, q.n); // Ergebnis = faktor · √b
  return { faktor, radikand: b, rational: b === 1n, zahl: Math.sqrt(q.zahl()) };
}

const sqrt = (b) => `<msqrt>${mn(b.toString())}</msqrt>`;

// MathML der vereinfachten Wurzel, z. B. 3√2, √14, √14/2, 5
export function wurzelML(w) {
  if (w.rational) return zahl(w.faktor);
  const { z, n } = w.faktor;
  const oben = z === 1n ? sqrt(w.radikand) : row(mn(z.toString()), sqrt(w.radikand));
  return n === 1n ? oben : `<mfrac>${oben}${mn(n.toString())}</mfrac>`;
}

// ungefährer Wert auf zwei Nachkommastellen, deutsch
export const ungefaehr = (x) => x.toLocaleString('de-DE', { maximumFractionDigits: 2 });

export { mo };
