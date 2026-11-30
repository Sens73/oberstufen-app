// Lineares Gleichungssystem mit dokumentiertem Additionsverfahren (Gauß), exakt mit Brüchen.
// zeilen: [{ k: [Bruch…], c: Bruch, marke }], vars: ['r', 's', …]
// Schreibt den Rechenweg in w (Weg aus lagebeziehung/rechenweg.js) und liefert
// { art: 'eindeutig' | 'unendlich' | 'keine', werte?: { r: Bruch, … } }.
import { Bruch, NULL, kgvGanz } from './bruch.js';
import { math, row, mi, mo, mn, mtext, zahl, linear } from './mathml.js';

const ROEMISCH = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const m = (x) => math(x);

export const zeileML = (z, vars) => ({ marke: z.marke, links: linear(z.k.map((k, i) => [k, vars[i]])), rechts: zahl(z.c) });

function kombi(f1, m1, f2, m2) {
  const teil = (f, mk) => (f.eins ? mk : `${f.text()}·${mk}`);
  return teil(f1, m1) + (f2.negativ ? ` + ${teil(f2.neg(), m2)}` : ` − ${teil(f2, m2)}`);
}

function ganzzahlig(z) {
  const g = (a, b) => (b ? g(b, a % b) : a);
  const n = [...z.k, z.c].reduce((acc, x) => acc / g(acc, x.n) * x.n, 1n);
  if (n === 1n) return { z, faktor: null };
  const f = new Bruch(n);
  return { z: { ...z, k: z.k.map((x) => x.mal(f)), c: z.c.mal(f) }, faktor: f };
}

export function loeseLGS(w, zeilen0, vars) {
  let naechste = zeilen0.length;
  let zeilen = zeilen0.map((z, i) => ({ ...z, marke: z.marke || ROEMISCH[i] }));
  const geordnet = zeilen.map((z) => ganzzahlig(z));
  if (geordnet.some((x) => x.faktor)) {
    w.text('Brüche beseitigen:');
    w.gleichungen(geordnet.map(({ z, faktor }) => ({ ...zeileML(z, vars), rand: faktor ? row(mo('|'), mo('·'), zahl(faktor)) : '' })));
  }
  zeilen = geordnet.map((x) => x.z);

  const pivots = []; // [{ zeile, spalte }]
  let rest = zeilen;
  for (let s = 0; s < vars.length && rest.length; s++) {
    const mit = rest.filter((z) => !z.k[s].null);
    if (!mit.length) continue;
    const p = mit.reduce((b, z) => (z.k[s].betrag().zahl() < b.k[s].betrag().zahl() ? z : b));
    pivots.push({ zeile: p, spalte: s });
    const neu = [], anzeigen = [];
    for (const z of rest) {
      if (z === p) continue;
      if (z.k[s].null) { neu.push(z); continue; }
      const L = kgvGanz(z.k[s], p.k[s]);
      const f1 = L.durch(z.k[s].betrag()), f2 = f1.mal(z.k[s]).durch(p.k[s]);
      const n = { k: z.k.map((x, i) => x.mal(f1).minus(p.k[i].mal(f2))), c: z.c.mal(f1).minus(p.c.mal(f2)), marke: ROEMISCH[naechste++] };
      neu.push(n);
      anzeigen.push({ ...zeileML(n, vars), rand: mtext(kombi(f1, z.marke, f2, p.marke)) });
    }
    if (anzeigen.length) {
      w.text(`${vars[s]} eliminieren (mit ${p.marke}):`);
      w.gleichungen(anzeigen);
    }
    rest = neu;
  }
  // Übrig gebliebene Zeilen enthalten keine Variable mehr: 0 = c
  const falsch = rest.find((z) => z.k.every((x) => x.null) && !z.c.null);
  if (falsch) {
    w.text(`Widerspruch: ${falsch.marke} ergibt ${m(row(mn('0'), mo('='), zahl(falsch.c)))}. Das Gleichungssystem hat keine Lösung.`);
    return { art: 'keine' };
  }
  if (rest.some((z) => z.k.every((x) => x.null))) w.text(`Es bleibt nur die wahre Aussage ${m(row(mn('0'), mo('='), mn('0')))}.`);
  if (pivots.length < vars.length) {
    const frei = vars.filter((_, i) => !pivots.some((p) => p.spalte === i));
    w.text(`Für ${frei.join(', ')} kann man jede Zahl wählen. Das Gleichungssystem hat unendlich viele Lösungen.`);
    return { art: 'unendlich', frei };
  }
  // Rückwärts einsetzen: letzte Pivotzeile zuerst
  const werte = {};
  for (const { zeile: z, spalte: s } of [...pivots].reverse()) {
    let rechts = z.c;
    const bekannte = [];
    z.k.forEach((k, i) => {
      if (i === s || k.null) return;
      rechts = rechts.minus(k.mal(werte[vars[i]]));
      bekannte.push(row(k.negativ ? mo('−') : mo('+'), k.betrag().eins ? '' : row(zahl(k.betrag()), mo('·')), zahl(werte[vars[i]], true)));
    });
    werte[vars[s]] = rechts.durch(z.k[s]);
    w.gleichungen([{ marke: z.marke, links: row(linear([[z.k[s], vars[s]]]), ...bekannte), rechts: zahl(z.c), rand: row(mo('⇒'), mi(vars[s]), mo('='), zahl(werte[vars[s]])) }]);
  }
  w.text(`Das Gleichungssystem hat genau eine Lösung: ${vars.map((v) => m(row(mi(v), mo('='), zahl(werte[v])))).join(', ')}.`);
  return { art: 'eindeutig', werte };
}

export { NULL };

// Lineares Gleichungssystem ohne Rechenweg, exakt (reduzierte Stufenform).
// zeilen: [{ k: { name: Bruch }, c: Bruch }] für Σ k·name + c = 0; unbekannte: Namen in fester Reihenfolge.
// Ergebnis: { art: 'eindeutig', werte: { name: Bruch } } | { art: 'keine' }
//         | { art: 'unendlich', frei: [Namen], werte: { name: { c: Bruch, k: { freierName: Bruch } } } }
export function loeseLinear(zeilen, unbekannte) {
  const n = unbekannte.length;
  const M = zeilen.map((z) => [...unbekannte.map((u) => z.k[u] || NULL), (z.c || NULL).neg()]);
  const piv = [];
  let r = 0;
  for (let s = 0; s < n && r < M.length; s++) {
    let p = -1;
    for (let i = r; i < M.length; i++) if (!M[i][s].null) { p = i; break; }
    if (p < 0) continue;
    [M[r], M[p]] = [M[p], M[r]];
    const f = M[r][s];
    M[r] = M[r].map((x) => x.durch(f));
    for (let i = 0; i < M.length; i++) {
      if (i === r || M[i][s].null) continue;
      const g = M[i][s];
      M[i] = M[i].map((x, j) => x.minus(g.mal(M[r][j])));
    }
    piv.push(s); r++;
  }
  for (let i = r; i < M.length; i++) if (!M[i][n].null) return { art: 'keine' };
  const frei = unbekannte.filter((_, s) => !piv.includes(s));
  if (!frei.length) {
    const werte = {};
    piv.forEach((s, i) => { werte[unbekannte[s]] = M[i][n]; });
    return { art: 'eindeutig', werte };
  }
  const werte = {};
  piv.forEach((s, i) => {
    const k = {};
    unbekannte.forEach((u, j) => { if (!piv.includes(j) && !M[i][j].null) k[u] = M[i][j].neg(); });
    werte[unbekannte[s]] = { c: M[i][n], k };
  });
  for (const u of frei) werte[u] = { c: NULL, k: { [u]: Bruch.von(1) } };
  return { art: 'unendlich', frei, werte };
}
