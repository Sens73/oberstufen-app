// Vektoren als Arrays aus Brüchen (Bruch). Alle Rechnungen exakt.
import { Bruch, lies } from './bruch.js';

export const vek = (...xs) => xs.map(Bruch.von);
export const plus = (a, b) => a.map((x, i) => x.plus(b[i]));
export const minus = (a, b) => a.map((x, i) => x.minus(b[i]));
export const mal = (k, a) => a.map((x) => Bruch.von(k).mal(x));
export const nullvektor = (a) => a.every((x) => x.null);
export const gleich = (a, b) => a.every((x, i) => x.gleich(b[i]));
export const zahlen = (a) => a.map((x) => x.zahl());
export const text = (a) => '(' + a.map((x) => x.text()).join(' | ') + ')';

// k mit a = k·b, sonst null (b darf nicht der Nullvektor sein)
export function faktor(a, b) {
  let k = null;
  for (let i = 0; i < a.length; i++) {
    if (b[i].null) { if (!a[i].null) return null; continue; }
    const ki = a[i].durch(b[i]);
    if (k && !k.gleich(ki)) return null;
    k = ki;
  }
  return k;
}

export const kollinear = (a, b) => faktor(a, b) !== null;

export function liesVektor(felder, bezeichnung = 'Vektor') {
  try { return felder.map(lies); } catch (e) { throw new Error(`${bezeichnung}: ${e.message}`); }
}
