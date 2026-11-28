// Untersuchungen im freien Modus. Jede Untersuchung nimmt die gewählten Objekte (in der Reihenfolge der
// Auswahl) und liefert einen Rechenweg. verfuegbar(auswahl) nennt die passenden Untersuchungen.
import { Bruch, NULL } from '../../kern/bruch.js';
import * as V from '../../kern/vektor.js';
import { Weg } from '../../kern/weg.js';
import { loeseLGS } from '../../kern/lgs.js';
import { wurzel, wurzelML, ungefaehr } from '../../kern/wurzel.js';
import { math, row, mi, mo, mn, zahl, spalte, vielfaches, pfeil, punkt, linear } from '../../kern/mathml.js';
import { lagebeziehung, punktprobe } from '../lagebeziehung/rechenweg.js';

const m = (x) => math(x);
const vk = (o) => pfeil(o.name);                          // u⃗
const vkSpalte = (o) => row(vk(o), mo('='), spalte(o.v));   // u⃗ = (…)
const quadratsumme = (v) => v.reduce((s, x) => s.plus(x.mal(x)), NULL);
const quadrate = (v) => row(...v.flatMap((x, i) => [i ? mo('+') : '', `<msup>${zahl(x, true)}${mn('2')}</msup>`]));

function laengeML(v, name) {
  const q = quadratsumme(v), w = wurzel(q);
  const teile = [row(mo('|'), name, mo('|')), mo('='), `<msqrt>${quadrate(v)}</msqrt>`, mo('='), `<msqrt>${zahl(q)}</msqrt>`];
  if (w.rational || !w.faktor.eins || w.radikand !== q.z * q.n) teile.push(mo('='), wurzelML(w));
  if (!w.rational) teile.push(mo('≈'), mn(ungefaehr(w.zahl)));
  return { ml: row(...teile), w };
}

const U = {
  laenge: {
    titel: 'Länge (Betrag)', passt: (a) => a.length === 1 && a[0].art === 'vektor',
    rechne([u]) {
      const w = new Weg();
      w.text(`Die Länge eines Vektors ist die Wurzel aus der Summe der Quadrate seiner Koordinaten. Mit ${m(vkSpalte(u))}:`);
      const { ml, w: r } = laengeML(u.v, vk(u));
      w.formel(ml);
      w.ergebnis(`Der Vektor ${m(vk(u))} hat die Länge ${m(wurzelML(r))}${r.rational ? '' : ` ≈ ${ungefaehr(r.zahl)}`} LE.`);
      return w;
    },
  },
  gegenvektor: {
    titel: 'Gegenvektor', passt: (a) => a.length === 1 && a[0].art === 'vektor',
    rechne([u]) {
      const w = new Weg(), g = V.mal(-1, u.v);
      w.text(`Der Gegenvektor ${m(row(mo('−'), vk(u)))} hat dieselbe Länge, zeigt aber in die Gegenrichtung:`);
      w.formel(row(mo('−'), vk(u), mo('='), vielfaches(Bruch.von(-1), u.v), mo('='), spalte(g)));
      w.lehr(`Probe: ${m(row(vk(u), mo('+'), row(mo('('), mo('−'), vk(u), mo(')')), mo('='), pfeil('0')))}, der Nullvektor.`);
      w.ergebnis(m(row(mo('−'), vk(u), mo('='), spalte(g))));
      return w;
    },
  },
  einheitsvektor: {
    titel: 'Einheitsvektor', passt: (a) => a.length === 1 && a[0].art === 'vektor' && !V.nullvektor(a[0].v),
    rechne([u]) {
      const w = new Weg();
      const { ml, w: r } = laengeML(u.v, vk(u));
      w.text('Zuerst die Länge:');
      w.formel(ml);
      w.text(`Der Einheitsvektor hat die Länge 1 und dieselbe Richtung wie ${m(vk(u))}. Man teilt durch die Länge:`);
      const e0 = `<msub>${pfeil(u.name)}${mn('0')}</msub>`;
      const kehr = `<mfrac>${mn('1')}${wurzelML(r)}</mfrac>`;
      if (r.rational) {
        const e = V.mal(Bruch.von(1).durch(r.faktor), u.v);
        w.formel(row(e0, mo('='), kehr, mo('·'), spalte(u.v), mo('='), spalte(e)));
        w.ergebnis(m(row(e0, mo('='), spalte(e))));
      } else {
        const ungef = u.v.map((x) => mn(ungefaehr(x.zahl() / r.zahl)));
        w.formel(row(e0, mo('='), kehr, mo('·'), spalte(u.v), mo('≈'), spalte(ungef)));
        w.ergebnis(m(row(e0, mo('='), kehr, mo('·'), spalte(u.v))));
      }
      return w;
    },
  },
  verbindung: {
    titel: 'Verbindungsvektor', passt: (a) => a.length === 2 && a.every((o) => o.art === 'punkt'),
    rechne([P, Q]) {
      const w = new Weg(), v = V.minus(Q.p, P.p), PQ = pfeil(P.name + Q.name, null, true);
      w.text(`„Spitze minus Fuß“ mit ${m(punkt(P.name, P.p))} und ${m(punkt(Q.name, Q.p))}:`);
      w.formel(row(PQ, mo('='), pfeil('O' + Q.name, null, true), mo('−'), pfeil('O' + P.name, null, true), mo('='), spalte(Q.p), mo('−'), spalte(P.p), mo('='), spalte(v)));
      w.ergebnis(m(row(PQ, mo('='), spalte(v))));
      return w;
    },
  },
  mittelpunkt: {
    titel: 'Mittelpunkt der Strecke', passt: (a) => a.length === 2 && a.every((o) => o.art === 'punkt'),
    rechne([P, Q]) {
      const w = new Weg(), M = V.mal(new Bruch(1n, 2n), V.plus(P.p, Q.p));
      const halb = `<mfrac>${mn('1')}${mn('2')}</mfrac>`;
      w.text(`Der Mittelpunkt M der Strecke ${P.name}${Q.name} liegt in der Mitte zwischen den Ortsvektoren:`);
      w.formel(row(pfeil('OM', null, true), mo('='), halb, mo('·'), row(mo('('), pfeil('O' + P.name, null, true), mo('+'), pfeil('O' + Q.name, null, true), mo(')')), mo('='), halb, mo('·'), row(mo('('), spalte(P.p), mo('+'), spalte(Q.p), mo(')')), mo('='), spalte(M)));
      w.ergebnis(`Der Mittelpunkt ist ${m(punkt('M', M))}.`);
      return { weg: w, neu: [`M(${M.map((x) => x.text().replace('−', '-')).join('|')})`] };
    },
  },
  abstand: {
    titel: 'Abstand der Punkte', passt: (a) => a.length === 2 && a.every((o) => o.art === 'punkt'),
    rechne([P, Q]) {
      const w = new Weg(), v = V.minus(Q.p, P.p), PQ = pfeil(P.name + Q.name, null, true);
      w.text('Der Abstand ist die Länge des Verbindungsvektors:');
      w.formel(row(PQ, mo('='), spalte(Q.p), mo('−'), spalte(P.p), mo('='), spalte(v)));
      const { ml, w: r } = laengeML(v, PQ);
      w.formel(ml);
      w.ergebnis(`Die Punkte ${P.name} und ${Q.name} haben den Abstand ${m(wurzelML(r))}${r.rational ? '' : ` ≈ ${ungefaehr(r.zahl)}`} LE.`);
      return w;
    },
  },
  kollinear: {
    titel: 'Kollinear?', passt: (a) => a.length === 2 && a.every((o) => o.art === 'vektor'),
    rechne([a, b]) {
      const w = new Weg();
      if (V.nullvektor(b.v) || V.nullvektor(a.v)) {
        w.ergebnis('Der Nullvektor ist zu jedem Vektor kollinear.');
        return w;
      }
      w.text(`Gesucht ist ein ${m(row(mi('k'), mo('∈'), mi('ℝ')))} mit ${m(row(vk(a), mo('='), mi('k'), mo('·'), vk(b)))}:`);
      w.formel(row(spalte(a.v), mo('='), vielfaches(mi('k'), b.v)));
      const zeilen = [], werte = [];
      let ok = true;
      a.v.forEach((x, i) => {
        const marke = ['I', 'II', 'III'][i];
        if (b.v[i].null) {
          const wahr = x.null; if (!wahr) ok = false;
          zeilen.push({ marke, links: zahl(x), rechts: row(mi('k'), mo('·'), mn('0')), rand: wahr ? row(mo('⇒'), mi('wahr')) : row(mo('⇒'), mi('falsch')) });
        } else {
          const k = x.durch(b.v[i]); werte.push(k);
          zeilen.push({ marke, links: zahl(x), rechts: row(mi('k'), mo('·'), zahl(b.v[i], true)), rand: row(mo('⇒'), mi('k'), mo('='), zahl(k)) });
        }
      });
      w.gleichungen(zeilen);
      const k = V.faktor(a.v, b.v);
      if (ok && k !== null) w.ergebnis(`Für ${m(row(mi('k'), mo('='), zahl(k)))} ist ${m(row(vk(a), mo('='), zahl(k, true), mo('·'), vk(b)))}. Die Vektoren sind kollinear.`);
      else w.ergebnis('Es gibt kein solches k. Die Vektoren sind nicht kollinear.');
      return w;
    },
  },
  linearkombination: {
    titel: 'Letzten Vektor als Linearkombination darstellen', passt: (a) => (a.length === 3 || a.length === 4) && a.every((o) => o.art === 'vektor'),
    rechne(auswahl) {
      const ziel = auswahl.at(-1), basis = auswahl.slice(0, -1);
      const vars = ['r', 's', 't'].slice(0, basis.length);
      const w = new Weg();
      w.text(`Gesucht sind ${vars.join(', ')} mit ${m(row(vk(ziel), mo('='), ...basis.flatMap((b, i) => [i ? mo('+') : '', mi(vars[i]), mo('·'), vk(b)])))}:`);
      w.formel(row(spalte(ziel.v), mo('='), ...basis.flatMap((b, i) => [i ? mo('+') : '', vielfaches(mi(vars[i]), b.v)])));
      w.text('Komponentenweise ergibt sich ein Gleichungssystem:');
      const zeilen = [0, 1, 2].map((i) => ({ k: basis.map((b) => b.v[i]), c: ziel.v[i] }));
      w.gleichungen(zeilen.map((z, i) => ({ marke: ['I', 'II', 'III'][i], links: linear(z.k.map((k, j) => [k, vars[j]])), rechts: zahl(z.c) })));
      const r = loeseLGS(w, zeilen, vars);
      if (r.art === 'eindeutig') w.ergebnis(m(row(vk(ziel), mo('='), ...basis.flatMap((b, i) => { const k = r.werte[vars[i]]; return [i && !k.negativ ? mo('+') : '', zahl(k), mo('·'), vk(b)]; }))));
      else if (r.art === 'keine') w.ergebnis(`${m(vk(ziel))} lässt sich nicht als Linearkombination von ${basis.map((b) => m(vk(b))).join(', ')} darstellen.`);
      else w.ergebnis(`Es gibt unendlich viele Darstellungen; die Vektoren ${basis.map((b) => m(vk(b))).join(', ')} sind selbst linear abhängig.`);
      return w;
    },
  },
  komplanar: {
    titel: 'Komplanar?', passt: (a) => a.length === 3 && a.every((o) => o.art === 'vektor'),
    rechne([a, b, c]) {
      const w = new Weg();
      if (V.kollinear(a.v, b.v) || V.nullvektor(b.v)) {
        w.lehr(`${m(vk(a))} und ${m(vk(b))} sind kollinear. Drei Vektoren, von denen zwei kollinear sind, liegen immer in einer Ebene.`);
        w.ergebnis('Die Vektoren sind komplanar.');
        return w;
      }
      w.text(`${m(vk(a))} und ${m(vk(b))} sind nicht kollinear. Die drei Vektoren sind genau dann komplanar, wenn sich ${m(vk(c))} als Linearkombination der beiden anderen darstellen lässt:`);
      w.formel(row(spalte(c.v), mo('='), vielfaches(mi('r'), a.v), mo('+'), vielfaches(mi('s'), b.v)));
      const zeilen = [0, 1, 2].map((i) => ({ k: [a.v[i], b.v[i]], c: c.v[i] }));
      w.gleichungen(zeilen.map((z, i) => ({ marke: ['I', 'II', 'III'][i], links: linear([[z.k[0], 'r'], [z.k[1], 's']]), rechts: zahl(z.c) })));
      const r = loeseLGS(w, zeilen, ['r', 's']);
      if (r.art === 'eindeutig') w.ergebnis(`${m(row(vk(c), mo('='), zahl(r.werte.r), mo('·'), vk(a), r.werte.s.negativ ? '' : mo('+'), zahl(r.werte.s), mo('·'), vk(b)))}. Die Vektoren sind komplanar.`);
      else w.ergebnis('Das Gleichungssystem hat keine Lösung. Die Vektoren sind nicht komplanar.');
      return w;
    },
  },
  punktprobe: {
    titel: 'Punktprobe', passt: (a) => a.length === 2 && a.some((o) => o.art === 'punkt') && a.some((o) => o.art === 'gerade'),
    rechne(a) {
      const P = a.find((o) => o.art === 'punkt'), g = a.find((o) => o.art === 'gerade');
      const w = new Weg();
      const t = punktprobe(w, g, P.name, P.p, `Liegt ${P.name} auf ${g.name}?`, 'Gegeben ist ');
      w.ergebnis(t !== null ? `${P.name} liegt auf ${g.name} (${m(row(mi(g.parameter), mo('='), zahl(t)))}).` : `${P.name} liegt nicht auf ${g.name}.`);
      return w;
    },
  },
  lagebeziehung: {
    titel: 'Lagebeziehung (Weg 1)', passt: (a) => a.length === 2 && a.every((o) => o.art === 'gerade'),
    rechne([g, h]) { const r = lagebeziehung(g, h, 1); const w = new Weg(); w.bloecke = r.bloecke; return { weg: w, neu: r.schnittpunkt ? [`S(${r.schnittpunkt.map((x) => x.text().replace('−', '-')).join('|')})`] : [] }; },
  },
};

export function verfuegbar(auswahl) {
  return Object.entries(U).filter(([, u]) => u.passt(auswahl)).map(([id, u]) => ({ id, titel: u.titel }));
}

// Liefert { bloecke, neu: [Zeilen, die man der Szene hinzufügen kann] }
export function untersuche(id, auswahl) {
  const r = U[id].rechne(auswahl);
  return r instanceof Weg ? { bloecke: r.bloecke, neu: [] } : { bloecke: r.weg.bloecke, neu: r.neu || [] };
}
