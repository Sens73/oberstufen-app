// Lagebeziehung zweier Geraden mit Rechenweg in der Form der Musterlösungen.
// Weg 1: Richtungsvektoren zuerst (Wissenskasten Serie 8), Weg 2: Gleichungssystem zuerst.
// Ergebnis: { lage, schnittpunkt?, parameter?, bloecke } – bloecke beschreiben die Darstellung,
// ansicht.js macht daraus HTML.
import { Bruch } from '../../../kern/bruch.js';
import { loeseLGS, randDurch } from '../../../kern/lgs.js';
import * as V from '../../../kern/vektor.js';
import { Weg } from '../../../kern/weg.js';
export { Weg };
import { sp as mspace, math, row, mi, mo, moDehnbar, mn, mtext, zahl, linear, spalte, vielfaches, pfeil, punkt, name } from '../../../kern/mathml.js';

const PARAMETER = ['r', 's', 't', 'u', 'v', 'w', 'k', 'l', 'm', 'n'];

export const LAGEN = {
  identisch: 'identisch',
  parallel: 'echt parallel',
  schneidend: 'schneiden sich',
  windschief: 'windschief',
};

// g: x⃗ = (s) + r · (u)
export function geradeMathML(g) {
  return row(mi(g.name), mo(':'), pfeil('x'), mo('='), spalte(g.stuetz), mo('+'), vielfaches(mi(g.parameter), g.richtung));
}

function pruefeGerade(g) {
  if (!g || g.stuetz.length !== 3 || g.richtung.length !== 3) throw new Error('Eine Gerade braucht drei Koordinaten für Stütz- und Richtungsvektor.');
  if (V.nullvektor(g.richtung)) throw new Error(`Der Richtungsvektor von ${g.name} darf nicht der Nullvektor sein.`);
}

// ---------- Bausteine des Rechenwegs ----------

const m = (x) => math(x);

// Vektorgleichung d⃗ = v · u⃗ prüfen (Baustein C9/C11): Trivialfall direkt („⇒ für v = ½ erfüllt“),
// sonst eine Zeile lösen (Punkt am Rand) und die übrigen prüfen (Ⓟ); bei f. A. reicht eine Probe.
// Liefert den Wert von v oder null.
function vielfachesPruefen(w, d, u, v) {
  let wert = null, passt = true;
  for (let i = 0; i < 3; i++) {
    if (u[i].null) { if (!d[i].null) passt = false; continue; }
    const x = d[i].durch(u[i]);
    if (wert === null) wert = x; else if (!wert.gleich(x)) passt = false;
  }
  const einfach = (x) => x.null || x.z === 1n || x.z === -1n || x.n === 1n;
  if (passt && wert !== null && einfach(wert)) {
    w.formel(row(spalte(d), mo('='), vielfaches(mi(v), u), mspace, mo('⇒'), mspace, mtext('für'), mspace, mi(v), mo('='), zahl(wert), mspace, mtext('erfüllt')));
    return wert;
  }
  w.formel(row(spalte(d), mo('='), vielfaches(mi(v), u)));
  // Zeile zum Lösen: Koeffizient ±1 bevorzugt, sonst kleinster Betrag
  const kand = [0, 1, 2].filter((i) => !u[i].null);
  const guete = (k) => (k.eins ? 0 : k.betrag().zahl() + (k.negativ ? 0.5 : 0));
  const kosten = (i) => guete(u[i]) + (d[i].durch(u[i]).ganz ? 0 : 10);
  const i0 = kand.reduce((b, i) => (kosten(i) < kosten(b) ? i : b));
  const vu = (k) => (k.eins ? mi(v) : row(k.gleich(Bruch.von(-1)) ? mo('−') : zahl(k), mi(v)));
  w.schritt('Gleichungssystem: eine Zeile lösen, an den übrigen die Probe');
  w.gleichungen([0, 1, 2].map((i) => ({ punkt: i === i0 ? '·' : 'Ⓟ', links: zahl(d[i]), rechts: u[i].null ? row(mn('0'), mo('·'), mi(v)) : vu(u[i]) })));
  const x = d[i0].durch(u[i0]);
  w.gleichungen(u[i0].eins
    ? [{ links: mi(v), rechts: zahl(x), unter: true }]
    : [{ links: zahl(d[i0]), rechts: vu(u[i0]), rand: randDurch(u[i0]) }, { punkt: '⇔', links: mi(v), rechts: zahl(x), unter: true }]);
  for (const i of [0, 1, 2]) {
    if (i === i0) continue;
    const ok = u[i].mal(x).gleich(d[i]);
    w.gleichungen([{ punkt: 'P:', links: zahl(d[i]), rechts: u[i].eins ? zahl(x) : u[i].gleich(Bruch.von(-1)) ? row(mo('−'), zahl(x, true)) : row(zahl(u[i]), mo('·'), zahl(x, true)), rand: mtext(ok ? 'w. A.' : 'f. A.') }]);
    if (!ok) return null;
  }
  return x;
}

// Schritt „g ∥ h?“: Richtungsvektoren kollinear? Faktor c (k, wenn c schon vergeben ist) – liefert true/false
function kollinearitaet(w, g, h) {
  const K = [g.name, h.name, g.parameter, h.parameter].includes('c') ? 'k' : 'c';
  w.schritt(`${m(row(mi(g.name), mo('∥'), mi(h.name)))}? Sind die Richtungsvektoren kollinear?`);
  w.text(`Ansatz ${m(row(pfeil('u', g.name), mo('='), mi(K), mo('·'), pfeil('u', h.name)))}:`);
  const wert = vielfachesPruefen(w, g.richtung, h.richtung, K);
  if (wert !== null) {
    w.text(`Die Richtungsvektoren sind kollinear ${m(row(mo('⇒'), mi(g.name), mo('∥'), mi(h.name)))}. Die Geraden sind identisch oder echt parallel.`);
    return true;
  }
  w.text(`Die Richtungsvektoren sind nicht kollinear: ${g.name} und ${h.name} sind nicht parallel. Sie schneiden sich oder sind windschief.`);
  return false;
}

// Punktprobe (Baustein C9): liegt der Punkt P (Koordinaten q) auf g? Liefert den Parameterwert oder null.
export function punktprobe(w, g, P, q, titel, einleitung = '') {
  w.schritt(`${titel} Ansatz`);
  const OP = pfeil('O' + P, null, true);
  w.hinweis(`${einleitung}${m(punkt(P, q))}. ${m(OP)} für ${m(pfeil('x'))} in ${g.name} einsetzen und den Stützvektor abziehen:`);
  w.formel(row(spalte(q), mo('='), spalte(g.stuetz), mo('+'), vielfaches(mi(g.parameter), g.richtung), mspace, moDehnbar('|'), mo('−'), spalte(g.stuetz)));
  const d = q.map((x, i) => x.minus(g.stuetz[i]));
  const wert = vielfachesPruefen(w, d, g.richtung, g.parameter);
  w.schritt('Folgerung');
  w.text(wert !== null ? `${m(row(mo('⇒'), mi(P), mo('∈'), mi(g.name)))}: ${P} liegt auf ${g.name}.` : `${m(row(mo('⇒'), mi(P), mo('∉'), mi(g.name)))}: ${P} liegt nicht auf ${g.name}.`);
  return wert;
}

// ---------- Gleichsetzen und LGS lösen (Additionsverfahren, C10/C11) ----------

// Liefert { art: 'eindeutig' | 'unendlich' | 'keine', p, q } und schreibt den Rechenweg.
function lgsLoesen(w, g, h) {
  const p = g.parameter, q = h.parameter;
  const d = h.stuetz.map((x, i) => x.minus(g.stuetz[i]));
  w.hinweis(`Auf Vektorebene umstellen, die Unbekannten nach links:`);
  w.formel(row(vielfaches(mi(p), g.richtung), mo('−'), vielfaches(mi(q), h.richtung), mo('='), spalte(d)));
  w.hinweis('Gleichungssystem mit dem Additionsverfahren lösen:');
  const l = loeseLGS(w, [0, 1, 2].map((i) => ({ k: [g.richtung[i], h.richtung[i].neg()], c: d[i] })), [p, q]);
  return l.art === 'eindeutig' ? { art: l.art, p: l.werte[p], q: l.werte[q] } : { art: l.art };
}

function schnittpunkt(w, g, h, pWert, qWert) {
  w.schritt('Schnittpunkt berechnen');
  const S = V.plus(g.stuetz, V.mal(pWert, g.richtung));
  w.hinweis(`${m(row(mi(g.parameter), mo('='), zahl(pWert)))} in ${g.name} einsetzen:`);
  w.formel(row(pfeil('OS', null, true), mo('='), spalte(g.stuetz), mo('+'), vielfaches(pWert, g.richtung), mo('='), spalte(S), mspace, mo('⇒'), punkt('S', S)));
  const T = V.plus(h.stuetz, V.mal(qWert, h.richtung));
  w.lehr(`Probe mit ${m(row(mi(h.parameter), mo('='), zahl(qWert)))} in ${h.name}: ${m(row(spalte(h.stuetz), mo('+'), vielfaches(qWert, h.richtung), mo('='), spalte(T)))} ${V.gleich(S, T) ? '✓' : '✗'}`);
  return S;
}

// ---------- Hauptfunktion ----------

export function lagebeziehung(g0, h0, weg = 1) {
  pruefeGerade(g0); pruefeGerade(h0);
  const g = { ...g0 }, h = { ...h0 };
  const w = new Weg();
  if (g.parameter === h.parameter) {
    const neu = PARAMETER.find((x) => x !== g.parameter && x !== 'k');
    w.lehr(`Beide Geraden verwenden den Parameter ${g.parameter}. Beim Gleichsetzen müssen die Parameter verschieden heißen, daher heißt er in ${h.name} hier ${neu}.`);
    h.parameter = neu;
  }
  w.formel(geradeMathML(g));
  w.formel(geradeMathML(h));

  let lage, S = null, loesung = null;
  if (weg === 1) {
    if (kollinearitaet(w, g, h)) {
      lage = punktprobe(w, g, 'P', h.stuetz, `Punktprobe: Liegt der Stützpunkt von ${h.name} auf ${g.name}?`, `Der Stützpunkt von ${h.name} ist `) !== null ? 'identisch' : 'parallel';
    } else {
      w.schritt(`Gleichsetzen: ${g.name} = ${h.name}`);
      w.formel(row(spalte(g.stuetz), mo('+'), vielfaches(mi(g.parameter), g.richtung), mo('='), spalte(h.stuetz), mo('+'), vielfaches(mi(h.parameter), h.richtung)));
      loesung = lgsLoesen(w, g, h);
      if (loesung.art === 'eindeutig') { lage = 'schneidend'; S = schnittpunkt(w, g, h, loesung.p, loesung.q); }
      else lage = 'windschief';
    }
  } else {
    w.schritt(`Gleichsetzen: ${g.name} = ${h.name}`);
    w.formel(row(spalte(g.stuetz), mo('+'), vielfaches(mi(g.parameter), g.richtung), mo('='), spalte(h.stuetz), mo('+'), vielfaches(mi(h.parameter), h.richtung)));
    loesung = lgsLoesen(w, g, h);
    if (loesung.art === 'eindeutig') { lage = 'schneidend'; S = schnittpunkt(w, g, h, loesung.p, loesung.q); }
    else if (loesung.art === 'unendlich') lage = 'identisch';
    else lage = kollinearitaet(w, g, h) ? 'parallel' : 'windschief';
  }

  const satz = {
    identisch: `Die Geraden ${g.name} und ${h.name} sind identisch.`,
    parallel: `Die Geraden ${g.name} und ${h.name} sind echt parallel.`,
    schneidend: `Die Geraden ${g.name} und ${h.name} schneiden sich im Punkt ${S ? m(punkt('S', S)) : ''}.`,
    windschief: `Die Geraden ${g.name} und ${h.name} sind windschief.`,
  }[lage];
  w.ergebnis(satz);
  return { lage, schnittpunkt: S, parameter: loesung && loesung.art === 'eindeutig' ? { [g.parameter]: loesung.p, [h.parameter]: loesung.q } : null, bloecke: w.bloecke, g, h };
}
