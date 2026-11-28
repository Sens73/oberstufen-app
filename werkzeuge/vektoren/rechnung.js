// Vektorrechnung mit Rechenweg: Addition, Subtraktion, Vielfaches, Verbindungsvektor.
import { lies } from '../../kern/bruch.js';
import * as V from '../../kern/vektor.js';
import { math, row, mi, mo, zahl, spalte, pfeil, punkt } from '../../kern/mathml.js';

export const OPERATIONEN = {
  summe: 'Summe a⃗ + b⃗',
  differenz: 'Differenz a⃗ − b⃗',
  vielfaches: 'Vielfaches k · a⃗',
  verbindung: 'Verbindungsvektor AB⃗',
};

const komp = (a, op, b) => a.map((x, i) => row(zahl(x), mo(op), zahl(b[i], true)));

// a, b: Vektoren (Brüche), k: Bruch. Liefert { ergebnis, bloecke }
export function vektorrechnung(op, a, b, k) {
  const f = (x) => ({ art: 'formel', html: math(x, true) });
  if (op === 'summe') {
    const e = V.plus(a, b);
    return { ergebnis: e, bloecke: [
      { art: 'text', html: 'Komponentenweise addieren:' },
      f(row(pfeil('a'), mo('+'), pfeil('b'), mo('='), spalte(a), mo('+'), spalte(b), mo('='), spalte(komp(a, '+', b)), mo('='), spalte(e))),
      { art: 'lehr', html: 'Im Bild: Pfeil b⃗ an die Spitze von a⃗ anhängen. Der Summenpfeil führt vom Anfang von a⃗ zur Spitze von b⃗.' },
      { art: 'ergebnis', html: math(row(pfeil('a'), mo('+'), pfeil('b'), mo('='), spalte(e))) },
    ] };
  }
  if (op === 'differenz') {
    const e = V.minus(a, b);
    return { ergebnis: e, bloecke: [
      { art: 'text', html: 'Komponentenweise subtrahieren:' },
      f(row(pfeil('a'), mo('−'), pfeil('b'), mo('='), spalte(a), mo('−'), spalte(b), mo('='), spalte(komp(a, '−', b)), mo('='), spalte(e))),
      { art: 'lehr', html: 'Im Bild: a⃗ und b⃗ beginnen im selben Punkt. a⃗ − b⃗ führt von der Spitze von b⃗ zur Spitze von a⃗, denn b⃗ + (a⃗ − b⃗) = a⃗.' },
      { art: 'ergebnis', html: math(row(pfeil('a'), mo('−'), pfeil('b'), mo('='), spalte(e))) },
    ] };
  }
  if (op === 'vielfaches') {
    const e = V.mal(k, a);
    const satz = k.null ? 'Das Ergebnis ist der Nullvektor.'
      : `Der Pfeil wird ${k.betrag().eins ? 'nicht gestreckt' : k.betrag().zahl() > 1 ? 'gestreckt' : 'gestaucht'}${k.negativ ? ' und zeigt in die Gegenrichtung' : ''}.`;
    return { ergebnis: e, bloecke: [
      { art: 'text', html: 'Jede Komponente mit k multiplizieren:' },
      f(row(zahl(k, true), mo('·'), spalte(a), mo('='), spalte(a.map((x) => row(zahl(k, true), mo('·'), zahl(x, true)))), mo('='), spalte(e))),
      { art: 'lehr', html: satz },
      { art: 'ergebnis', html: math(row(zahl(k, true), mo('·'), pfeil('a'), mo('='), spalte(e))) },
    ] };
  }
  // Verbindungsvektor: a = A, b = B (Koordinaten der Punkte)
  const e = V.minus(b, a);
  return { ergebnis: e, bloecke: [
    { art: 'text', html: `Für ${math(punkt('A', a))} und ${math(punkt('B', b))} sind die Ortsvektoren ${math(row(pfeil('OA', null, true), mo('='), spalte(a)))} und ${math(row(pfeil('OB', null, true), mo('='), spalte(b)))}. Es gilt „Spitze minus Fuß“:` },
    f(row(pfeil('AB', null, true), mo('='), pfeil('OB', null, true), mo('−'), pfeil('OA', null, true), mo('='), spalte(b), mo('−'), spalte(a), mo('='), spalte(e))),
    { art: 'ergebnis', html: math(row(pfeil('AB', null, true), mo('='), spalte(e))) },
  ] };
}

export { lies };
