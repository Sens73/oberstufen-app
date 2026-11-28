// Lagebeziehung zweier Geraden mit Rechenweg in der Form der Musterlösungen.
// Weg 1: Richtungsvektoren zuerst (Wissenskasten Serie 8), Weg 2: Gleichungssystem zuerst.
// Ergebnis: { lage, schnittpunkt?, parameter?, bloecke } – bloecke beschreiben die Darstellung,
// ansicht.js macht daraus HTML.
import { Bruch, NULL, kgvGanz } from '../../kern/bruch.js';
import * as V from '../../kern/vektor.js';
import { sp as mspace, math, row, mi, mo, mn, mtext, zahl, linear, spalte, vielfaches, pfeil, punkt, name } from '../../kern/mathml.js';

const ROEMISCH = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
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

export class Weg {
  constructor() { this.bloecke = []; this.nr = 0; }
  schritt(text) { this.nr++; this.bloecke.push({ art: 'schritt', text: `${this.nr}. ${text}` }); }
  text(html) { this.bloecke.push({ art: 'text', html }); }
  lehr(html) { this.bloecke.push({ art: 'lehr', html }); }
  formel(mathml) { this.bloecke.push({ art: 'formel', html: math(mathml, true) }); }
  gleichungen(zeilen) { this.bloecke.push({ art: 'gleichungen', zeilen }); }
  ergebnis(html) { this.bloecke.push({ art: 'ergebnis', html }); }
}

const m = (x) => math(x);
const folgt = (v, wert) => row(mo('⇒'), mi(v), mo('='), zahl(wert));

// Löst je Koordinate a_i = b_i + c_i · v nach v auf (Komponentenvergleich).
// Liefert { wert | null, zeilen, widerspruch } – wert ist das gemeinsame v, falls es eines gibt.
function komponentenvergleich(a, b, c, v) {
  const zeilen = [];
  let wert = null, widerspruch = false, frei = true;
  const werte = [];
  for (let i = 0; i < 3; i++) {
    const links = zahl(a[i]);
    const rechts = linear([[b[i], null], [c[i], v]]);
    let rand;
    if (c[i].null) {
      const ok = a[i].gleich(b[i]);
      rand = row(mo('⇒'), mtext(ok ? 'wahr für jedes ' : 'falsche Aussage'), ok ? mi(v) : '');
      if (!ok) widerspruch = true;
    } else {
      const vi = a[i].minus(b[i]).durch(c[i]);
      werte.push([i, vi]);
      rand = folgt(v, vi);
      frei = false;
      if (wert === null) wert = vi; else if (!wert.gleich(vi)) widerspruch = true;
    }
    zeilen.push({ marke: ROEMISCH[i], links, rechts, rand });
  }
  return { wert: widerspruch ? null : wert, zeilen, widerspruch, werte, frei };
}

function aufzaehlen(werte, v) {
  return werte.map(([i, w]) => `aus ${ROEMISCH[i]} folgt ${m(row(mi(v), mo('='), zahl(w)))}`).join(', ');
}

// Schritt „Richtungsvektoren kollinear?“ – liefert true/false
function kollinearitaet(w, g, h) {
  w.schritt('Sind die Richtungsvektoren kollinear?');
  w.text(`Gesucht ist ein ${m(row(mi('k'), mo('∈'), mi('ℝ')))} mit ${m(row(pfeil('u', g.name), mo('='), mi('k'), mo('·'), pfeil('u', h.name)))}:`);
  w.formel(row(spalte(g.richtung), mo('='), vielfaches(mi('k'), h.richtung)));
  const r = komponentenvergleich(g.richtung, h.richtung.map(() => NULL), h.richtung, 'k');
  // Darstellung als a_i = k · b_i statt a_i = 0 + b_i k
  r.zeilen.forEach((z, i) => { z.rechts = row(mi('k'), mo('·'), zahl(h.richtung[i], true)); });
  w.gleichungen(r.zeilen);
  if (r.wert !== null) {
    w.text(`Alle Koordinaten liefern denselben Wert ${m(row(mi('k'), mo('='), zahl(r.wert)))}. Die Richtungsvektoren sind kollinear: ${m(row(pfeil('u', g.name), mo('='), zahl(r.wert, true), mo('·'), pfeil('u', h.name)))}. Die Geraden sind also identisch oder echt parallel.`);
    return true;
  }
  const grund = r.werte.length >= 2 ? `Widerspruch: ${aufzaehlen(r.werte, 'k')}.` : 'Eine Gleichung ist falsch, es gibt kein solches k.';
  w.text(`${grund} Die Richtungsvektoren sind nicht kollinear. Die Geraden schneiden sich oder sind windschief.`);
  return false;
}

// Punktprobe: liegt der Punkt P (Koordinaten q) auf g? einleitung: Text vor der Rechnung
export function punktprobe(w, g, P, q, titel, einleitung = '') {
  w.schritt(titel);
  const OP = pfeil('O' + P, null, true);
  w.text(`${einleitung}${m(punkt(P, q))} mit ${m(row(OP, mo('='), spalte(q)))}. ${m(OP)} für ${m(pfeil('x'))} in ${g.name} einsetzen:`);
  w.formel(row(spalte(q), mo('='), spalte(g.stuetz), mo('+'), vielfaches(mi(g.parameter), g.richtung)));
  const r = komponentenvergleich(q, g.stuetz, g.richtung, g.parameter);
  w.gleichungen(r.zeilen);
  if (r.wert !== null || (r.frei && !r.widerspruch)) {
    w.text(`Für ${m(row(mi(g.parameter), mo('='), zahl(r.wert ?? NULL)))} sind alle drei Gleichungen erfüllt. ${P} liegt auf ${g.name}.`);
    return r.wert ?? NULL;
  }
  const grund = r.werte.length >= 2 && !r.zeilen.some((z) => z.rand.includes('falsche')) ? `Widerspruch: ${aufzaehlen(r.werte, g.parameter)}.` : 'Widerspruch: Eine Gleichung ist falsch.';
  w.text(`${grund} ${P} liegt nicht auf ${g.name}.`);
  return null;
}

// ---------- Gleichsetzen und LGS lösen (Additionsverfahren) ----------

// Zeile: { a, b, c, marke } steht für a·p + b·q = c
function zeileMathML(z, p, q) {
  return { links: linear([[z.a, p], [z.b, q]]), rechts: zahl(z.c) };
}

function kombi(f1, m1, f2, m2) {
  // f1·m1 − f2·m2 lesbar: „II − 2·I“, „3·II + I“
  const teil = (f, mk) => (f.eins ? mk : `${f.text()}·${mk}`);
  const zweiter = f2.negativ ? ` + ${teil(f2.neg(), m2)}` : ` − ${teil(f2, m2)}`;
  return teil(f1, m1) + zweiter;
}

function ganzzahlig(z) {
  // mit dem Hauptnenner multiplizieren, damit die Elimination ganzzahlig bleibt
  const n = [z.a, z.b, z.c].reduce((acc, x) => { const g = (a, b) => (b ? g(b, a % b) : a); return acc / g(acc, x.n) * x.n; }, 1n);
  if (n === 1n) return { z, faktor: null };
  const f = new Bruch(n);
  return { z: { ...z, a: z.a.mal(f), b: z.b.mal(f), c: z.c.mal(f) }, faktor: f };
}

// Liefert { art: 'eindeutig' | 'unendlich' | 'keine', p, q } und schreibt den Rechenweg.
function lgsLoesen(w, g, h) {
  const p = g.parameter, q = h.parameter;
  w.text('Komponentenweise gleichsetzen:');
  w.gleichungen([0, 1, 2].map((i) => ({
    marke: ROEMISCH[i],
    links: linear([[g.stuetz[i], null], [g.richtung[i], p]]),
    rechts: linear([[h.stuetz[i], null], [h.richtung[i], q]]),
  })));
  // a·p − b·q = c mit a = u_g, b = u_h, c = s_h − s_g
  let zeilen = [0, 1, 2].map((i) => ({ a: g.richtung[i], b: h.richtung[i].neg(), c: h.stuetz[i].minus(g.stuetz[i]), marke: ROEMISCH[i] }));
  w.text(`Ordnen: ${p} und ${q} nach links, die Zahlen nach rechts.`);
  const geordnet = zeilen.map((z) => {
    const { z: zz, faktor } = ganzzahlig(z);
    return { zeile: zz, rand: faktor ? row(mo('|'), mo('·'), zahl(faktor)) : '' };
  });
  w.gleichungen(geordnet.map(({ zeile, rand }) => ({ marke: zeile.marke, ...zeileMathML(zeile, p, q), rand })));
  zeilen = geordnet.map((x) => x.zeile);

  let naechste = 3;
  // Pivot für p: kleinster Betrag, bevorzugt ±1
  const mitP = zeilen.filter((z) => !z.a.null);
  const pivot = mitP.reduce((best, z) => (best === null || z.a.betrag().zahl() < best.a.betrag().zahl() ? z : best), null);
  const reste = [];
  const neue = [];
  for (const z of zeilen) {
    if (z === pivot) continue;
    if (z.a.null) { reste.push(z); continue; }
    const L = kgvGanz(z.a, pivot.a);
    const f1 = L.durch(z.a.betrag());            // positiv
    const f2 = f1.mal(z.a).durch(pivot.a);        // so, dass p wegfällt
    const neu = { a: NULL, b: z.b.mal(f1).minus(pivot.b.mal(f2)), c: z.c.mal(f1).minus(pivot.c.mal(f2)), marke: ROEMISCH[naechste++] };
    neue.push({ neu, rand: mtext(kombi(f1, z.marke, f2, pivot.marke)) });
    reste.push(neu);
  }
  if (neue.length) {
    w.text(`${p} eliminieren (Additionsverfahren mit ${pivot.marke}):`);
    w.gleichungen(neue.map(({ neu, rand }) => ({ marke: neu.marke, ...zeileMathML(neu, p, q), rand })));
  }
  const gezeigt = new Map((w.bloecke.at(-1).zeilen || []).map((z) => [z.marke, z]));
  // Jetzt enthalten alle Reste nur noch q
  const qWerte = [];
  let widerspruch = null;
  const auswertung = [];
  for (const z of reste) {
    if (z.b.null) {
      if (!z.c.null) widerspruch = widerspruch || `${z.marke} ist die falsche Aussage ${m(row(mn('0'), mo('='), zahl(z.c)))}`;
      continue;
    }
    const wert = z.c.durch(z.b);
    qWerte.push([z.marke, wert]);
    if (z.b.eins) continue;
    const da = neue.length ? gezeigt.get(z.marke) : null;
    if (da) { da.rand = row(da.rand, mspace, folgt(q, wert)); continue; }
    auswertung.push({ marke: z.marke, links: row(zahl(z.b), mi(q)), rechts: zahl(z.c), rand: folgt(q, wert) });
  }
  if (auswertung.length) w.gleichungen(auswertung);
  if (!widerspruch && qWerte.length >= 2 && qWerte.some(([, x]) => !x.gleich(qWerte[0][1]))) {
    widerspruch = qWerte.map(([mk, x]) => `aus ${mk} folgt ${m(row(mi(q), mo('='), zahl(x)))}`).join(', ');
  }
  if (widerspruch) {
    w.text(`Widerspruch: ${widerspruch}. Das Gleichungssystem hat keine Lösung.`);
    return { art: 'keine' };
  }
  if (qWerte.length === 0) {
    w.text(`Nach dem Eliminieren bleiben nur wahre Aussagen ${m(row(mn('0'), mo('='), mn('0')))}. Das Gleichungssystem hat unendlich viele Lösungen.`);
    return { art: 'unendlich' };
  }
  const qWert = qWerte[0][1];
  if (qWerte.length >= 2) w.text(`Alle Gleichungen liefern denselben Wert ${m(row(mi(q), mo('='), zahl(qWert)))}.`);
  // p aus der Pivotzeile
  const pWert = pivot.c.minus(pivot.b.mal(qWert)).durch(pivot.a);
  w.text(`${m(row(mi(q), mo('='), zahl(qWert)))} in ${pivot.marke} einsetzen:`);
  w.gleichungen([{
    marke: pivot.marke,
    links: row(linear([[pivot.a, p]]), pivot.b.null ? '' : row(pivot.b.negativ ? mo('−') : mo('+'), zahl(pivot.b.betrag()), mo('·'), zahl(qWert, true))),
    rechts: zahl(pivot.c),
    rand: folgt(p, pWert),
  }]);
  w.text(`Das Gleichungssystem hat genau eine Lösung: ${m(row(mi(p), mo('='), zahl(pWert)))} und ${m(row(mi(q), mo('='), zahl(qWert)))}.`);
  return { art: 'eindeutig', p: pWert, q: qWert };
}

function schnittpunkt(w, g, h, pWert, qWert) {
  w.schritt('Schnittpunkt berechnen');
  const S = V.plus(g.stuetz, V.mal(pWert, g.richtung));
  w.text(`${m(row(mi(g.parameter), mo('='), zahl(pWert)))} in ${g.name} einsetzen:`);
  w.formel(row(pfeil('OS', null, true), mo('='), spalte(g.stuetz), mo('+'), vielfaches(pWert, g.richtung), mo('='), spalte(S)));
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
