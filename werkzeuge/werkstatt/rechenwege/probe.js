// Zuschaltbare Lösungswege der Werkstatt: Punktprobe (Gerade, Ebene) und Schnitt Gerade–Ebene.
import { NULL } from '../../../kern/bruch.js';
import * as V from '../../../kern/vektor.js';
import { Weg } from '../../../kern/weg.js';
import { loeseLGS } from '../../../kern/lgs.js';
import { sp, math, row, mi, mo, moDehnbar, mn, zahl, spalte, vielfaches, pfeil, punkt, linear } from '../../../kern/mathml.js';
import { punktprobe } from './lage.js';
import { skalar } from '../geometrie.js';

const m = (x) => math(x);
const koordML = (E) => row(linear(E.n.map((k, i) => [k, `x${'₁₂₃'[i]}`])), mo('='), zahl(E.d));

// Punktprobe: liefert { liegt, bloecke }
export function probeWeg(Pname, q, ziel) {
  const w = new Weg();
  if (ziel.art === 'gerade') {
    const t = punktprobe(w, ziel, Pname, q, `Liegt ${Pname} auf ${ziel.name}?`, 'Gegeben ist ');
    w.ergebnis(t !== null ? `${Pname} liegt auf ${ziel.name} (${m(row(mi(ziel.parameter), mo('='), zahl(t)))}).` : `${Pname} liegt nicht auf ${ziel.name}.`);
    return { liegt: t !== null, bloecke: w.bloecke };
  }
  // Ebene
  const OP = pfeil('O' + Pname, null, true);
  if (ziel.form === 'koordinaten') {
    w.schritt(`Liegt ${Pname} in ${ziel.name}? Einsetzen`);
    w.text(`Die Koordinaten von ${m(punkt(Pname, q))} in die Koordinatengleichung ${m(row(mi(ziel.name), mo(':'), koordML(ziel)))} einsetzen:`);
    const summe = skalar(ziel.n, q);
    const glieder = ziel.n.map((k, i) => [k, q[i]]).filter(([k]) => !k.null);
    w.formel(row(...glieder.flatMap(([k, x], i) => [i ? (k.negativ ? mo('−') : mo('+')) : (k.negativ ? mo('−') : ''), k.betrag().eins ? '' : row(zahl(k.betrag()), mo('·')), zahl(x, true)]), mo('='), zahl(summe)));
    const liegt = summe.gleich(ziel.d);
    w.text(liegt ? `${m(row(zahl(summe), mo('='), zahl(ziel.d)))} ist eine wahre Aussage.` : `${m(row(zahl(summe), mo('≠'), zahl(ziel.d)))}: Die Gleichung ist nicht erfüllt.`);
    w.ergebnis(liegt ? `${Pname} liegt in ${ziel.name}.` : `${Pname} liegt nicht in ${ziel.name}.`);
    return { liegt, bloecke: w.bloecke };
  }
  const [r, s] = ziel.parameter || ['r', 's'];
  w.schritt(`Liegt ${Pname} in ${ziel.name}? Ansatz`);
  w.hinweis(`${m(OP)} für ${m(pfeil('x'))} in die Ebenengleichung einsetzen und den Stützvektor abziehen:`);
  w.formel(row(spalte(q), mo('='), spalte(ziel.stuetz), mo('+'), vielfaches(mi(r), ziel.u), mo('+'), vielfaches(mi(s), ziel.v), sp, moDehnbar('|'), mo('−'), spalte(ziel.stuetz)));
  const d = q.map((x, i) => x.minus(ziel.stuetz[i]));
  w.formel(row(vielfaches(mi(r), ziel.u), mo('+'), vielfaches(mi(s), ziel.v), mo('='), spalte(d)));
  w.schritt('Gleichungssystem lösen (Additionsverfahren)');
  const l = loeseLGS(w, [0, 1, 2].map((i) => ({ k: [ziel.u[i], ziel.v[i]], c: d[i] })), [r, s]);
  const liegt = l.art !== 'keine';
  w.ergebnis(liegt ? `${Pname} liegt in ${ziel.name}${l.werte ? ` (${m(row(mi(r), mo('='), zahl(l.werte[r])))}, ${m(row(mi(s), mo('='), zahl(l.werte[s])))})` : ''}.` : `${Pname} liegt nicht in ${ziel.name}.`);
  return { liegt, bloecke: w.bloecke };
}

// Schnitt Gerade–Ebene
export function schnittGEWeg(g, E) {
  const w = new Weg();
  const t = g.parameter;
  if (E.form === 'koordinaten') {
    w.schritt(`Schnitt von ${g.name} und ${E.name}`);
    w.text(`Die Koordinaten des allgemeinen Geradenpunkts in ${m(row(mi(E.name), mo(':'), koordML(E)))} einsetzen:`);
    const komp = [0, 1, 2].map((i) => linear([[g.stuetz[i], null], [g.richtung[i], t]]));
    w.formel(row(...E.n.flatMap((k, i) => (k.null ? [] : [i && !k.negativ ? mo('+') : (k.negativ ? mo('−') : ''), k.betrag().eins ? '' : zahl(k.betrag()), mo('('), komp[i], mo(')')])), mo('='), zahl(E.d)));
    const a = skalar(E.n, g.richtung), b = skalar(E.n, g.stuetz);
    w.gleichungen([{ links: linear([[a, t], [b, null]]), rechts: zahl(E.d), rand: a.null ? '' : row(mo('⇒'), mi(t), mo('='), zahl(E.d.minus(b).durch(a))) }]);
    if (a.null) { w.ergebnis(b.gleich(E.d) ? `Die Gleichung ist immer erfüllt: ${g.name} liegt in ${E.name}.` : `Die Gleichung ist nie erfüllt: ${g.name} ist echt parallel zu ${E.name}.`); return w.bloecke; }
    const tw = E.d.minus(b).durch(a), S = V.plus(g.stuetz, V.mal(tw, g.richtung));
    w.formel(row(pfeil('OS', null, true), mo('='), spalte(g.stuetz), mo('+'), vielfaches(tw, g.richtung), mo('='), spalte(S), sp, mo('⇒'), punkt('S', S)));
    w.ergebnis(`${g.name} schneidet ${E.name} im Punkt ${m(punkt('S', S))}.`);
    return w.bloecke;
  }
  const [r, s] = E.parameter || ['r', 's'];
  w.schritt(`Schnitt von ${g.name} und ${E.name}: gleichsetzen`);
  w.formel(row(spalte(g.stuetz), mo('+'), vielfaches(mi(t), g.richtung), mo('='), spalte(E.stuetz), mo('+'), vielfaches(mi(r), E.u), mo('+'), vielfaches(mi(s), E.v)));
  const zeilen = [0, 1, 2].map((i) => ({ k: [g.richtung[i], E.u[i].neg(), E.v[i].neg()], c: E.stuetz[i].minus(g.stuetz[i]) }));
  w.hinweis('Auf Vektorebene umstellen, die Unbekannten nach links:');
  w.formel(row(vielfaches(mi(t), g.richtung), mo('−'), vielfaches(mi(r), E.u), mo('−'), vielfaches(mi(s), E.v), mo('='), spalte(zeilen.map((z) => z.c))));
  w.hinweis('Gleichungssystem mit dem Additionsverfahren lösen:');
  const l = loeseLGS(w, zeilen, [t, r, s]);
  if (l.art === 'eindeutig') {
    const S = V.plus(g.stuetz, V.mal(l.werte[t], g.richtung));
    w.formel(row(pfeil('OS', null, true), mo('='), spalte(g.stuetz), mo('+'), vielfaches(l.werte[t], g.richtung), mo('='), spalte(S), sp, mo('⇒'), punkt('S', S)));
    w.ergebnis(`${g.name} schneidet ${E.name} im Punkt ${m(punkt('S', S))}.`);
  } else w.ergebnis(l.art === 'keine' ? `${g.name} ist echt parallel zu ${E.name}.` : `${g.name} liegt in ${E.name}.`);
  return w.bloecke;
}

export { NULL, mn };
