// Lagebeziehung zweier Geraden mit einem Scharparameter (a) in Stütz- oder Richtungsvektor:
// Fallunterscheidung mit Rechenweg. Die Einteilung selbst wird zusätzlich an allen Sonderwerten und
// einem allgemeinen Wert exakt nachgerechnet (lagebeziehung aus rechenweg.js), damit sie sicher stimmt.
import { Bruch, NULL, kgvGanz } from '../../../kern/bruch.js';
import { Polynom, polynomML, polynomMLgeklammert } from '../../../kern/polynom.js';
import { Weg } from '../../../kern/weg.js';
import { math, row, mi, mo, moDehnbar, mn, mtext, zahl, linear, pfeil, punkt } from '../../../kern/mathml.js';
import { lagebeziehung } from './lage.js';
import { randMal as mal } from '../../../kern/lgs.js';

const m = (x) => math(x);
const R = ['1. Zeile', '2. Zeile', '3. Zeile', 'neue Zeile', 'neue Zeile', 'neue Zeile'];
const spalteP = (v) => row(moDehnbar('('), `<mtable class="vek" rowspacing="0.15em" columnalign="right">${v.map((p) => `<mtr><mtd>${polynomML(p)}</mtd></mtr>`).join('')}</mtable>`, moDehnbar(')'));
const gerML = (g) => row(mi(g.name), mo(':'), pfeil('x'), mo('='), spalteP(g.stuetz), mo('+'), mi(g.parameter), mo('·'), spalteP(g.richtung));
const istA = (v) => (w) => row(mi(v), mo('='), zahl(w));

function einsetzen(g, a) {
  return { name: g.name, parameter: g.parameter, stuetz: g.stuetz.map((p) => p.an(a)), richtung: g.richtung.map((p) => p.an(a)) };
}

// Werte als Aufzählung „a = 1 oder a = −2“
const liste = (v, werte) => werte.map((w) => m(istA(v)(w))).join(' oder ');

// Lösungsmenge einer Gleichung p(a) = 0 als Text und Werte
function loese(w, p, v, marke) {
  const n = p.nullstellen();
  if (n.alle) { w.text(`${marke}: ${m(row(mn('0'), mo('='), mn('0')))} ist für jedes ${v} erfüllt.`); return { alle: true, werte: [] }; }
  if (!n.werte.length) {
    w.text(`${marke}: ${m(row(polynomML(p), mo('='), mn('0')))} ${p.grad === 0 ? `ist für kein ${v} erfüllt (falsche Aussage)` : 'hat keine rationale Lösung'}.`);
    return { alle: false, werte: [] };
  }
  w.gleichungen([{ marke, links: polynomML(p), rechts: mn('0'), rand: row(mo('⇒'), ...n.werte.flatMap((x, i) => [i ? mtext(' oder ') : '', istA(v)(x)])) }]);
  return n;
}

const schnitt = (A, B) => (A.alle ? B : B.alle ? A : { alle: false, werte: A.werte.filter((x) => B.werte.some((y) => y.gleich(x))) });

export function lagebeziehungSchar(g, h, v = 'a') {
  const w = new Weg();
  if (g.parameter === h.parameter) h = { ...h, parameter: g.parameter === 's' ? 't' : 's' };
  const p = g.parameter, q = h.parameter;
  w.formel(gerML(g));
  w.formel(gerML(h));
  w.lehr(`Gesucht ist die Lage in Abhängigkeit von ${v}. Wir rechnen wie gewohnt und merken uns, für welche Werte von ${v} sich etwas ändert.`);

  // 1. Kollinearität
  w.schritt('Für welche Werte sind die Richtungsvektoren kollinear?');
  const ug = g.richtung, uh = h.richtung;
  let K;
  const j = uh.findIndex((x) => x.konstant && !x.null);
  const jg = ug.findIndex((x) => x.konstant && !x.null);
  if (j >= 0 || jg >= 0) {
    const [A, B, nA, nB] = j >= 0 ? [ug, uh, g.name, h.name] : [uh, ug, h.name, g.name];
    const jj = j >= 0 ? j : jg;
    w.text(`Ansatz ${m(row(pfeil('u', nA), mo('='), mi('c'), mo('·'), pfeil('u', nB)))}. Aus der ${jj + 1}. Koordinate folgt:`);
    const c = B[jj].wert0;
    const k = A[jj].mal(Bruch.von(1).durch(c));
    w.gleichungen([{ marke: R[jj], links: polynomML(A[jj]), rechts: row(mi('c'), mo('·'), zahl(c, true)), rand: row(mo('⇒'), mi('c'), mo('='), polynomML(k)) }]);
    w.text('Einsetzen in die anderen Koordinaten:');
    K = { alle: true, werte: [] };
    for (let i = 0; i < 3; i++) {
      if (i === jj) continue;
      const gl = A[i].minus(k.mal(B[i]));
      w.gleichungen([{ marke: R[i], links: polynomML(A[i]), rechts: row(polynomMLgeklammert(k), mo('·'), polynomMLgeklammert(B[i])) }]);
      K = schnitt(K, loese(w, gl, v, R[i]));
    }
  } else {
    // keine konstante Koordinate: über die Kreuzprodukt-Bedingung (alle 2×2-Determinanten null)
    w.lehr('Hier hängen alle Koordinaten der Richtungsvektoren vom Parameter ab. Kollinear sind sie genau dann, wenn für je zwei Koordinaten das „Überkreuzprodukt“ gleich ist.');
    K = { alle: true, werte: [] };
    for (const [i, k] of [[0, 1], [0, 2], [1, 2]]) {
      const d = ug[i].mal(uh[k]).minus(ug[k].mal(uh[i]));
      K = schnitt(K, loese(w, d, v, `${R[i]}/${R[k]}`));
    }
  }
  if (K.alle) w.text(`Die Richtungsvektoren sind für jedes ${v} kollinear: Die Geraden sind identisch oder echt parallel.`);
  else if (K.werte.length) w.text(`Nur für ${liste(v, K.werte)} sind die Richtungsvektoren kollinear.`);
  else w.text(`Die Richtungsvektoren sind für kein ${v} kollinear: Die Geraden schneiden sich oder sind windschief.`);

  // 2. Gemeinsame Punkte
  let R0 = { alle: false, werte: [] }; // Werte, für die die Gleichung des LGS lösbar wird
  const sonder = new Set();
  if (!K.alle) {
    w.schritt(`Gleichsetzen: ${g.name} = ${h.name}`);
    const zeilen = [0, 1, 2].map((i) => ({ a: ug[i], b: uh[i].neg(), c: h.stuetz[i].minus(g.stuetz[i]), marke: R[i] }));
    w.text(`Komponentenweise, ${p} und ${q} nach links geordnet:`);
    w.gleichungen(zeilen.map((z) => ({ marke: z.marke, links: z.a.konstant && z.b.konstant ? linear([[z.a.wert0, p], [z.b.wert0, q]]) : row(polynomMLgeklammert(z.a), mi(p), mo('+'), polynomMLgeklammert(z.b), mi(q)), rechts: polynomML(z.c) })));
    const konstant = zeilen.every((z) => z.a.konstant && z.b.konstant);
    if (konstant) {
      // Additionsverfahren mit Zahlen links, Termen in a rechts
      const Z = zeilen.map((z) => ({ ...z, a: z.a.wert0, b: z.b.wert0 }));
      const piv = Z.filter((z) => !z.a.null).reduce((b, z) => (!b || z.a.betrag().zahl() < b.a.betrag().zahl() ? z : b), null);
      let nr = 3;
      const rest = [];
      const anzeige = [];
      for (const z of Z) {
        if (z === piv) continue;
        if (z.a.null) { rest.push(z); continue; }
        const L = kgvGanz(z.a, piv.a), f1 = L.durch(z.a.betrag()), f2 = f1.mal(z.a).durch(piv.a);
        const n = { a: NULL, b: z.b.mal(f1).minus(piv.b.mal(f2)), c: z.c.mal(f1).minus(piv.c.mal(f2)), marke: R[nr++] };
        rest.push(n);
        anzeige.push([[
          { links: linear([[piv.a, p], [piv.b, q]]), rechts: polynomML(piv.c), rand: mal(f2.neg()) },
          { links: linear([[z.a, p], [z.b, q]]), rechts: polynomML(z.c), rand: f1.eins ? '' : mal(f1) },
        ], { links: linear([[n.b, q]]), rechts: polynomML(n.c) }]);
      }
      if (anzeige.length) { w.text(`${p} eliminieren (Additionsverfahren):`); anzeige.forEach(([paar, ergebnis]) => { w.gleichungen(paar, { von: 0, nach: 1 }); w.gleichungen([ergebnis]); }); }
      const qWerte = [];
      let bedingung = null;
      for (const z of rest) {
        if (z.b.null) { bedingung = { p: z.c, marke: z.marke }; continue; }
        qWerte.push({ marke: z.marke, wert: z.c.mal(Bruch.von(1).durch(z.b)) });
      }
      qWerte.forEach((x) => w.text(`Daraus: ${m(row(mi(q), mo('='), polynomML(x.wert)))}`));
      if (!bedingung && qWerte.length >= 2) {
        w.text(`Beide Werte für ${q} müssen übereinstimmen:`);
        w.gleichungen([{ marke: '', links: polynomML(qWerte[0].wert), rechts: polynomML(qWerte[1].wert) }]);
        bedingung = { p: qWerte[0].wert.minus(qWerte[1].wert), marke: 'Bedingung' };
      }
      if (bedingung) R0 = loese(w, bedingung.p, v, bedingung.marke === 'Bedingung' ? '⇔' : bedingung.marke);
      else R0 = { alle: true, werte: [] };
    } else {
      // Koeffizienten hängen von a ab: zwei Gleichungen nach p, q auflösen (Cramer), in die dritte einsetzen
      let best = null;
      for (const [i, k] of [[0, 1], [0, 2], [1, 2]]) {
        const D = zeilen[i].a.mal(zeilen[k].b).minus(zeilen[k].a.mal(zeilen[i].b));
        if (!D.null && (!best || D.grad < best.D.grad)) best = { i, k, D };
      }
      const { i, k, D } = best, l = 3 - i - k;
      const Dp = zeilen[i].c.mal(zeilen[k].b).minus(zeilen[k].c.mal(zeilen[i].b));
      const Dq = zeilen[i].a.mal(zeilen[k].c).minus(zeilen[k].a.mal(zeilen[i].c));
      const bruch = (z, n) => `<mfrac>${polynomML(z)}${polynomML(n)}</mfrac>`;
      w.text(`Aus der ${R[i]} und der ${R[k]} (Additionsverfahren bzw. Determinanten) folgt für ${m(row(polynomML(D), mo('≠'), mn('0')))}:`);
      w.formel(row(mi(p), mo('='), bruch(Dp, D), mo(','), '<mspace width="1em"/>', mi(q), mo('='), bruch(Dq, D)));
      w.text(`Einsetzen in die ${R[l]} und mit ${m(polynomML(D))} multiplizieren:`);
      const bed = zeilen[l].a.mal(Dp).plus(zeilen[l].b.mal(Dq)).minus(zeilen[l].c.mal(D));
      R0 = loese(w, bed, v, R[l]);
      D.nullstellen().werte.forEach((x) => sonder.add(x.text()));
    }
  }

  if (K.alle) {
    w.schritt(`Punktprobe: Für welche Werte liegt der Stützpunkt von ${h.name} auf ${g.name}?`);
    const d = h.stuetz.map((x, i) => x.minus(g.stuetz[i]));
    w.formel(row(spalteP(h.stuetz), mo('='), spalteP(g.stuetz), mo('+'), mi(p), mo('·'), spalteP(ug)));
    if (ug.every((x) => x.konstant)) {
      const werte = [];
      R0 = { alle: true, werte: [] };
      ug.forEach((u, i) => {
        if (u.null) { R0 = schnitt(R0, loese(w, d[i], v, R[i])); return; }
        const pi = d[i].mal(Bruch.von(1).durch(u.wert0));
        werte.push({ i, pi });
        w.gleichungen([{ marke: R[i], links: polynomML(h.stuetz[i]), rechts: row(polynomML(g.stuetz[i]), mo('+'), zahl(u.wert0, true), mi(p)), rand: row(mo('⇒'), mi(p), mo('='), polynomML(pi)) }]);
      });
      for (let k = 1; k < werte.length; k++) {
        w.text(`Die Werte für ${p} aus der ${R[werte[0].i]} und der ${R[werte[k].i]} müssen übereinstimmen:`);
        R0 = schnitt(R0, loese(w, werte[0].pi.minus(werte[k].pi), v, '⇔'));
      }
    } else {
      R0 = { alle: true, werte: [] };
      for (const [i, k] of [[0, 1], [0, 2], [1, 2]]) R0 = schnitt(R0, loese(w, d[i].mal(ug[k]).minus(d[k].mal(ug[i])), v, `${R[i]}/${R[k]}`));
    }
  }

  // 3. Einteilung exakt nachrechnen
  const kandidaten = [...(K.werte || []), ...(R0.werte || [])];
  sonder.forEach((t) => { const [z, n] = t.replace('−', '-').split('/'); kandidaten.push(new Bruch(BigInt(z), BigInt(n || 1))); });
  const eindeutig = [];
  for (const x of kandidaten) if (!eindeutig.some((y) => y.gleich(x))) eindeutig.push(x);
  eindeutig.sort((x, y) => x.zahl() - y.zahl());
  const fall = (x) => lagebeziehung(einsetzen(g, x), einsetzen(h, x), 1);
  let allgemein = new Bruch(1000003n, 7n);
  while (eindeutig.some((y) => y.gleich(allgemein))) allgemein = allgemein.plus(1);
  const lageAllg = fall(allgemein).lage;
  const besondere = eindeutig.map((x) => ({ x, r: fall(x) })).filter(({ r }) => r.lage !== lageAllg || r.lage === 'schneidend');

  w.schritt('Ergebnis der Fallunterscheidung');
  const satz = {
    identisch: 'sind die Geraden identisch', parallel: 'sind die Geraden echt parallel',
    schneidend: 'schneiden sich die Geraden', windschief: 'sind die Geraden windschief',
  };
  const zeilenErg = besondere.map(({ x, r }) => `Für ${m(istA(v)(x))} ${satz[r.lage]}${r.schnittpunkt ? ` im Punkt ${m(punkt('S', r.schnittpunkt))}` : ''}.`);
  const sonst = besondere.length ? `Für alle anderen Werte von ${v}` : `Für jedes ${v}`;
  zeilenErg.push(`${sonst} ${satz[lageAllg]}${lageAllg === 'schneidend' ? ' (der Schnittpunkt hängt von ' + v + ' ab)' : ''}.`);
  w.ergebnis(zeilenErg.join('<br>'));
  return { bloecke: w.bloecke, faelle: besondere.map(({ x, r }) => ({ wert: x, lage: r.lage, schnittpunkt: r.schnittpunkt })), sonst: lageAllg };
}

export { Polynom };
