// Gerade in Parameterform: aus zwei Punkten oder aus Stütz- und Richtungsvektor,
// Geradenpunkt zu einem Parameterwert, Punktprobe. Liefert Rechenweg-Blöcke.
import * as V from '../../kern/vektor.js';
import { math, row, mi, mo, zahl, spalte, vielfaches, pfeil, punkt } from '../../kern/mathml.js';
import { Weg, punktprobe } from '../lagebeziehung/rechenweg.js';

const m = (x) => math(x);
const OA = () => pfeil('OA', null, true), AB = () => pfeil('AB', null, true);

// d: { art: 'punkte', name, parameter, A, B } oder { art: 'vektoren', name, parameter, s, u }
// Ergebnis: { g: { name, parameter, stuetz, richtung }, bloecke }
export function parametergleichung(d) {
  const w = new Weg();
  if (d.art === 'punkte') {
    if (V.gleich(d.A, d.B)) throw new Error('A und B müssen verschiedene Punkte sein, sonst ist die Gerade nicht eindeutig.');
    const u = V.minus(d.B, d.A);
    w.schritt('Stützvektor und Richtungsvektor');
    w.text(`Zwei verschiedene Punkte ${m(punkt('A', d.A))} und ${m(punkt('B', d.B))} bestimmen die Gerade eindeutig. Stützvektor ist der Ortsvektor von A:`);
    w.formel(row(OA(), mo('='), spalte(d.A)));
    w.text('Richtungsvektor ist der Verbindungsvektor von A nach B („Spitze minus Fuß“):');
    w.formel(row(AB(), mo('='), pfeil('OB', null, true), mo('−'), OA(), mo('='), spalte(d.B), mo('−'), spalte(d.A), mo('='), spalte(u)));
    w.schritt('Parametergleichung');
    w.formel(row(mi(d.name), mo(':'), pfeil('x'), mo('='), OA(), mo('+'), mi(d.parameter), mo('·'), AB()));
    w.ergebnis(m(row(mi(d.name), mo(':'), pfeil('x'), mo('='), spalte(d.A), mo('+'), vielfaches(mi(d.parameter), u), mo(','), mi(d.parameter), mo('∈'), mi('ℝ'))));
    return { g: { name: d.name, parameter: d.parameter, stuetz: d.A, richtung: u }, bloecke: w.bloecke };
  }
  if (V.nullvektor(d.u)) throw new Error('Der Richtungsvektor darf nicht der Nullvektor sein.');
  w.schritt('Parametergleichung');
  w.text(`Stützvektor ${m(row(pfeil('s'), mo('='), spalte(d.s)))}, Richtungsvektor ${m(row(pfeil('u'), mo('='), spalte(d.u)))}:`);
  w.ergebnis(m(row(mi(d.name), mo(':'), pfeil('x'), mo('='), spalte(d.s), mo('+'), vielfaches(mi(d.parameter), d.u), mo(','), mi(d.parameter), mo('∈'), mi('ℝ'))));
  return { g: { name: d.name, parameter: d.parameter, stuetz: d.s, richtung: d.u }, bloecke: w.bloecke };
}

// Geradenpunkt P zum Parameterwert t (Bruch)
export function geradenpunkt(g, t, P = 'P') {
  const q = V.plus(g.stuetz, V.mal(t, g.richtung));
  const w = new Weg();
  w.formel(row(pfeil('O' + P, null, true), mo('='), spalte(g.stuetz), mo('+'), vielfaches(t, g.richtung), mo('='), spalte(q)));
  w.text(`Der Punkt ${m(punkt(P, q))} liegt auf ${g.name} (${m(row(mi(g.parameter), mo('='), zahl(t)))}).`);
  return { q, bloecke: w.bloecke };
}

// Punktprobe für Q
export function probe(g, Q, q) {
  const w = new Weg();
  const t = punktprobe(w, g, Q, q, `Punktprobe: Liegt ${Q} auf ${g.name}?`, 'Gegeben ist ');
  w.ergebnis(t !== null ? `${Q} liegt auf ${g.name}, und zwar für ${m(row(mi(g.parameter), mo('='), zahl(t)))}.` : `${Q} liegt nicht auf ${g.name}.`);
  return { t, bloecke: w.bloecke };
}
