// Exakte Geometrie für die Werkstatt: Ebenen, Schnitte, Punktproben (mit Brüchen).
// Gerade: { stuetz, richtung, parameter }   Ebene: { n, d, stuetz, u, v }  (n·x = d)
import { Bruch, NULL } from '../../kern/bruch.js';
import * as V from '../../kern/vektor.js';

export const skalar = (a, b) => a.reduce((s, x, i) => s.plus(x.mal(b[i])), NULL);
export const kreuz = (a, b) => [a[1].mal(b[2]).minus(a[2].mal(b[1])), a[2].mal(b[0]).minus(a[0].mal(b[2])), a[0].mal(b[1]).minus(a[1].mal(b[0]))];

// Ebene aus Parameterform
export function ebeneParameter(s, u, v) {
  const n = kreuz(u, v);
  if (V.nullvektor(n)) throw new Error('Die Spannvektoren sind kollinear; das ist keine Ebene.');
  return { n, d: skalar(n, s), stuetz: s, u, v };
}

// Ebene aus Koordinatenform n·x = d: Stützpunkt und Spannvektoren bestimmen
export function ebeneKoordinaten(n, d) {
  if (V.nullvektor(n)) throw new Error('Mindestens ein Koeffizient von x₁, x₂, x₃ muss von null verschieden sein.');
  const i = n.findIndex((x) => !x.null);
  const s = [NULL, NULL, NULL]; s[i] = d.durch(n[i]);
  const e = (k) => { const r = [NULL, NULL, NULL]; r[k] = Bruch.von(1); return r; };
  const andere = [0, 1, 2].filter((k) => k !== i);
  const sp = andere.map((k) => { const r = e(k); r[i] = n[k].neg().durch(n[i]); return r; });
  return { n, d, stuetz: s, u: sp[0], v: sp[1] };
}

// Gerade ∩ Ebene: { art: 'punkt', p, t } | { art: 'parallel' } | { art: 'enthalten' }
export function schnittGeradeEbene(g, E) {
  const nu = skalar(E.n, g.richtung), ns = skalar(E.n, g.stuetz);
  if (nu.null) return { art: ns.gleich(E.d) ? 'enthalten' : 'parallel' };
  const t = E.d.minus(ns).durch(nu);
  return { art: 'punkt', t, p: V.plus(g.stuetz, V.mal(t, g.richtung)) };
}

// Ebene ∩ Ebene: { art: 'gerade', stuetz, richtung } | { art: 'parallel' } | { art: 'identisch' }
export function schnittEbeneEbene(E, F) {
  const r = kreuz(E.n, F.n);
  if (V.nullvektor(r)) {
    const k = V.faktor(F.n, E.n); // F.n = k·E.n
    return { art: F.d.gleich(E.d.mal(k)) ? 'identisch' : 'parallel' };
  }
  // Punkt: Koordinate mit größter Komponente von r auf 0 setzen, 2×2-System lösen
  const i = [0, 1, 2].reduce((b, k) => (r[k].betrag().zahl() > r[b].betrag().zahl() ? k : b), 0);
  const [a, b] = [0, 1, 2].filter((k) => k !== i);
  const det = E.n[a].mal(F.n[b]).minus(E.n[b].mal(F.n[a]));
  const p = [NULL, NULL, NULL];
  p[a] = E.d.mal(F.n[b]).minus(F.d.mal(E.n[b])).durch(det);
  p[b] = E.n[a].mal(F.d).minus(F.n[a].mal(E.d)).durch(det);
  return { art: 'gerade', stuetz: p, richtung: r };
}

// Gerade ∩ Gerade (ohne Rechenweg): { art: 'punkt', p } | 'identisch' | 'parallel' | 'windschief'
export function schnittGeradeGerade(g, h) {
  const k = V.faktor(g.richtung, h.richtung);
  const w = V.minus(h.stuetz, g.stuetz);
  if (k !== null) return { art: V.nullvektor(kreuz(w, g.richtung)) ? 'identisch' : 'parallel' };
  const n = kreuz(g.richtung, h.richtung);
  if (!skalar(w, n).null) return { art: 'windschief' };
  // t aus (w × h.r)·n / |n|²
  const t = skalar(kreuz(w, h.richtung), n).durch(skalar(n, n));
  return { art: 'punkt', p: V.plus(g.stuetz, V.mal(t, g.richtung)) };
}

// Liegt Punkt q in Ebene E? → { liegt, r, s } (r, s über Parameterform, falls sie liegt)
export function punktInEbene(E, q) {
  return { liegt: skalar(E.n, q).gleich(E.d) };
}
