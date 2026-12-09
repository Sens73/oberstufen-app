// Terme der Schulmathematik: lesen (verzeihend), exakt vereinfachen, ableiten, einsetzen, ausgeben.
// Zwei Stufen:
//   1. lies(text) → Baum (so, wie der Schüler es geschrieben hat; für die Anzeige der Eingabe)
//   2. Summe: Normalform aus Gliedern c·∏ Basis^Exponent mit exakten Brüchen (für Rechnungen und Ergebnisse)
// Basen: Variable (x, t, a, x1 …), Zahl (für √2), Funktion (sin, cos, tan, exp, ln, abs) mit Summe als Argument,
// Klammer (Summe mit negativem oder gebrochenem Exponenten, z. B. 1/(x−1)).
// Keine neueren Sprachmittel (läuft auf älteren iPads).
import { Bruch, NULL, EINS } from './bruch.js';
import { row, mi, mo, moDehnbar, mn, zahl as zahlML } from './mathml.js';

const B = (x) => Bruch.von(x);
const istGanz = (e) => e.n === 1n;
const MAXPOT = 12;

// ---------------------------------------------------------------- Normalform
let zaehler = 0;
export class Summe {
  // glieder: Array von { c: Bruch, f: Array<{ b: Basis, e: Bruch }> } (f nach Schlüssel sortiert, gleiche Glieder zusammengefasst)
  constructor(glieder) {
    const m = new Map();
    for (const g of glieder) {
      if (g.c.null) continue;
      const k = gliedSchluessel(g.f);
      const alt = m.get(k);
      if (alt) { const c = alt.c.plus(g.c); if (c.null) m.delete(k); else m.set(k, { c, f: alt.f }); }
      else m.set(k, g);
    }
    this.glieder = [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((x) => x[1]);
    this.key = this.glieder.map((g) => `${g.c.z}/${g.c.n}*${gliedSchluessel(g.f)}`).join('+') || '0';
    Object.freeze(this);
  }
  static zahl(x) { return new Summe([{ c: B(x), f: [] }]); }
  static var(n) { return new Summe([{ c: EINS, f: [{ b: { art: 'var', n, key: n }, e: EINS }] }]); }
  static basis(b, e = EINS) { return new Summe([{ c: EINS, f: [{ b, e: B(e) }] }]); }
  get null() { return this.glieder.length === 0; }
  // konstanter Wert (Bruch) oder null
  get konst() {
    if (this.null) return NULL;
    if (this.glieder.length === 1 && this.glieder[0].f.length === 0) return this.glieder[0].c;
    return null;
  }
  gleich(s) { return this.key === s.key; }
  plus(s) { return new Summe([...this.glieder, ...S(s).glieder]); }
  neg() { return new Summe(this.glieder.map((g) => ({ c: g.c.neg(), f: g.f }))); }
  minus(s) { return this.plus(S(s).neg()); }
  mal(s) {
    s = S(s);
    const r = [];
    for (const a of this.glieder) for (const b of s.glieder) r.push(gliedMal(a, b));
    return new Summe(r).normiere();
  }
  durch(s) { s = S(s); if (s.null) throw new Error('Division durch null.'); return this.mal(s.hoch(Summe.zahl(-1))); }
  hoch(e) {
    e = S(e);
    const k = e.konst;
    if (k === null) {
      // e^u → exp(u), sonst b^u = exp(u·ln b)
      if (this.glieder.length === 1 && this.glieder[0].c.eins && this.glieder[0].f.length === 1 && this.glieder[0].f[0].b.art === 'var' && this.glieder[0].f[0].b.n === 'e' && this.glieder[0].f[0].e.eins) return fn('exp', e);
      return fn('exp', e.mal(fn('ln', this)));
    }
    if (k.null) return Summe.zahl(1);
    if (this.null) { if (k.negativ) throw new Error('Division durch null.'); return this; }
    if (k.eins) return this;
    if (this.glieder.length === 1) {
      const g = this.glieder[0];
      const f = g.f.map((x) => ({ b: x.b, e: x.e.mal(k) }));
      if (g.c.negativ && !istGanz(k) && k.n % 2n === 0n) return Summe.basis({ art: 'klammer', s: this, key: `(${this.key})` }, k);
      const c = zahlHoch(g.c, k);
      return new Summe([{ c: c.c, f: [...c.f, ...f] }]).normiere();
    }
    if (istGanz(k) && !k.negativ && k.z <= BigInt(MAXPOT)) {
      let r = Summe.zahl(1);
      for (let i = 0n; i < k.z; i++) r = r.mal(this);
      return r;
    }
    // (Summe)^k mit negativem oder gebrochenem k: eigene Basis
    let innen = this, aussen = Summe.zahl(1);
    // ganzzahligen Anteil des Exponenten ausmultiplizieren, wenn er positiv ist (z. B. (x+1)^(3/2) bleibt so)
    return aussen.mal(Summe.basis({ art: 'klammer', s: innen, key: `(${innen.key})` }, k));
  }
  // Glieder mit Zahl-Basis zu ganzen Exponenten in den Koeffizienten, Klammern mit Exponent 1 auflösen
  normiere() {
    let geaendert = false;
    const neu = [];
    for (const g of this.glieder) {
      let c = g.c, f = [], extra = null;
      for (const x of g.f) {
        if (x.e.null) { geaendert = true; continue; }
        if (x.b.art === 'zahl' && istGanz(x.e)) { c = c.mal(potenz(x.b.w, x.e)); geaendert = true; continue; }
        if (x.b.art === 'klammer' && x.e.eins) { extra = extra ? extra.mal(x.b.s) : x.b.s; geaendert = true; continue; }
        f.push(x);
      }
      if (extra) neu.push(...new Summe([{ c, f }]).mal(extra).glieder);
      else neu.push({ c, f });
    }
    return geaendert ? new Summe(neu) : this;
  }
  // enthält die Variable v?
  hat(v) { return this.glieder.some((g) => g.f.some((x) => basisHat(x.b, v))); }
  namen(menge = new Set()) {
    for (const g of this.glieder) for (const x of g.f) basisNamen(x.b, menge);
    return menge;
  }
}
const S = (x) => (x instanceof Summe ? x : Summe.zahl(x));
export const zuSumme = S;

function gliedSchluessel(f) { return f.map((x) => `${x.b.key}^${x.e.z}/${x.e.n}`).join('*'); }
function gliedMal(a, b) {
  const m = new Map();
  for (const x of [...a.f, ...b.f]) {
    const alt = m.get(x.b.key);
    m.set(x.b.key, alt ? { b: x.b, e: alt.e.plus(x.e) } : x);
  }
  // Zahlbasen mit gleichem Radikanden zusammenfassen geschieht über den Schlüssel (#2)
  const f = [...m.values()].filter((x) => !x.e.null).sort((p, q) => (p.b.key < q.b.key ? -1 : p.b.key > q.b.key ? 1 : 0));
  return { c: a.c.mal(b.c), f };
}
function basisHat(b, v) {
  if (b.art === 'var') return b.n === v;
  if (b.art === 'fn') return b.arg.hat(v);
  if (b.art === 'klammer') return b.s.hat(v);
  return false;
}
function basisNamen(b, menge) {
  if (b.art === 'var') { if (b.n !== 'e' && b.n !== 'π') menge.add(b.n); }
  else if (b.art === 'fn') b.arg.namen(menge);
  else if (b.art === 'klammer') b.s.namen(menge);
}
function potenz(w, e) { // w^e mit ganzem e
  let r = EINS; const n = e.z < 0n ? -e.z : e.z;
  for (let i = 0n; i < n; i++) r = r.mal(w);
  return e.z < 0n ? EINS.durch(r) : r;
}
// ganze q-te Wurzel einer nichtnegativen ganzen Zahl oder null
function ganzeWurzel(z, q) {
  if (z < 0n) return null;
  if (z < 2n) return z;
  const x = BigInt(Math.round(Math.pow(Number(z), 1 / Number(q))));
  for (const y of [x - 1n, x, x + 1n]) { if (y >= 0n && y ** q === z) return y; }
  return null;
}
// c^k als { c: Bruch, f: Zahlbasen } (z. B. 8^(1/2) = 2·√2)
function zahlHoch(c, k) {
  if (istGanz(k)) return { c: potenz(c, k), f: [] };
  const p = k.z, q = k.n;
  let neg = false, w = c;
  if (w.negativ) { if (q % 2n === 0n) throw new Error('Gerade Wurzel aus einer negativen Zahl.'); neg = true; w = w.neg(); }
  const zr = ganzeWurzel(w.z, q), nr = ganzeWurzel(w.n, q);
  const sign = neg && (p % 2n !== 0n) ? -1n : 1n;
  if (zr !== null && nr !== null) return { c: potenz(new Bruch(zr * sign, nr), new Bruch(p)), f: [] };
  // Rest als Zahlbasis mit Exponent k; vorher ganzzahligen Anteil des Exponenten herausziehen
  const ganz = p / q - (p < 0n && p % q !== 0n ? 1n : 0n);
  const rest = new Bruch(p - ganz * q, q);
  let c0 = potenz(w, new Bruch(ganz)).mal(new Bruch(sign));
  // w^(r/q): Radikand ganzzahlig machen (√(1/2) = √2/2) und q-te Potenzen herausziehen (√8 = 2√2)
  let rad = w.z * w.n ** (q - 1n), aussen = new Bruch(1n, w.n);
  for (let t = 2n; t <= 1000n && t ** q <= rad; t++) while (rad % (t ** q) === 0n) { rad /= t ** q; aussen = aussen.mal(t); }
  c0 = c0.mal(potenz(aussen, new Bruch(rest.z)));
  const wr = new Bruch(rad);
  if (rad === 1n) return { c: c0, f: [] };
  return { c: c0, f: [{ b: { art: 'zahl', w: wr, key: `#${wr.z}/${wr.n}` }, e: rest }] };
}

// Funktionen auf Summen, mit den einfachsten exakten Werten
export function fn(f, arg) {
  arg = S(arg);
  const k = arg.konst;
  if (k !== null && k.null) {
    if (f === 'sin' || f === 'tan' || f === 'abs') return Summe.zahl(0);
    if (f === 'cos' || f === 'exp') return Summe.zahl(1);
  }
  if (f === 'ln' && k !== null && k.eins) return Summe.zahl(0);
  if (f === 'abs' && k !== null) return Summe.zahl(k.betrag());
  if (f === 'sqrt') return arg.hoch(Summe.zahl(new Bruch(1n, 2n)));
  if (f === 'exp' && arg.glieder.length === 1 && arg.glieder[0].f.length === 1 && arg.glieder[0].f[0].b.art === 'fn' && arg.glieder[0].f[0].b.f === 'ln' && arg.glieder[0].c.eins && arg.glieder[0].f[0].e.eins) return arg.glieder[0].f[0].b.arg;
  return Summe.basis({ art: 'fn', f, arg, key: `${f}(${arg.key})` });
}

// ---------------------------------------------------------------- Ableiten, Einsetzen, Werte
export function ableiten(s, v) {
  s = S(s);
  const r = [];
  for (const g of s.glieder) {
    g.f.forEach((x, i) => {
      if (!basisHat(x.b, v)) return;
      const innen = basisAbleitung(x.b, v);
      if (innen.null) return;
      const rest = new Summe([{ c: g.c.mal(x.e), f: g.f.filter((_, j) => j !== i) }]);
      const teil = rest.mal(Summe.basis(x.b, x.e.minus(EINS)).normiere()).mal(innen);
      r.push(...teil.glieder);
    });
  }
  return new Summe(r).normiere();
}
function basisAbleitung(b, v) {
  if (b.art === 'var') return Summe.zahl(b.n === v ? 1 : 0);
  if (b.art === 'klammer') return ableiten(b.s, v);
  if (b.art === 'fn') {
    const u = b.arg, du = ableiten(u, v);
    switch (b.f) {
      case 'sin': return fn('cos', u).mal(du);
      case 'cos': return fn('sin', u).neg().mal(du);
      case 'tan': return fn('cos', u).hoch(-2).mal(du);
      case 'exp': return fn('exp', u).mal(du);
      case 'ln': return du.durch(u);
      case 'arctan': return du.durch(u.mal(u).plus(1));
      case 'arcsin': return du.mal(Summe.zahl(1).minus(u.mal(u)).hoch(Summe.zahl(new Bruch(-1n, 2n))));
      case 'arccos': return du.neg().mal(Summe.zahl(1).minus(u.mal(u)).hoch(Summe.zahl(new Bruch(-1n, 2n))));
      case 'abs': return u.mal(fn('abs', u).hoch(-1)).mal(du);
      default: throw new Error(`${b.f} kann ich noch nicht ableiten.`);
    }
  }
  return Summe.zahl(0);
}

// werte: Map oder Objekt Name → Summe (oder Bruch/Zahl)
export function einsetzen(s, werte) {
  s = S(s);
  const W = werte instanceof Map ? werte : new Map(Object.entries(werte));
  if (![...W.keys()].some((n) => s.hat(n))) return s;
  let r = Summe.zahl(0);
  for (const g of s.glieder) {
    let t = Summe.zahl(g.c);
    for (const x of g.f) t = t.mal(basisEinsetzen(x.b, W).hoch(Summe.zahl(x.e)));
    r = r.plus(t);
  }
  return r;
}
function basisEinsetzen(b, W) {
  if (b.art === 'var') return W.has(b.n) ? S(W.get(b.n)) : Summe.basis(b);
  if (b.art === 'klammer') return einsetzen(b.s, W);
  if (b.art === 'fn') return fn(b.f, einsetzen(b.arg, W));
  return Summe.basis(b);
}

// Gleitkommawert; werte: Name → Zahl
export function wertZahl(s, werte = {}) {
  s = S(s);
  let summe = 0;
  for (const g of s.glieder) {
    let p = g.c.zahl();
    for (const x of g.f) p *= hochZahl(basisZahl(x.b, werte), x.e);
    summe += p;
  }
  return summe;
}
function hochZahl(w, e) {
  if (istGanz(e)) return Math.pow(w, Number(e.z));
  if (w < 0 && e.n % 2n === 1n) { const r = Math.pow(-w, e.zahl()); return e.z % 2n === 0n ? r : -r; }
  return Math.pow(w, e.zahl());
}
function basisZahl(b, werte) {
  if (b.art === 'var') {
    if (b.n in werte) return Number(werte[b.n]);
    if (b.n === 'e') return Math.E;
    if (b.n === 'π') return Math.PI;
    return NaN;
  }
  if (b.art === 'zahl') return b.w.zahl();
  if (b.art === 'klammer') return wertZahl(b.s, werte);
  const u = wertZahl(b.arg, werte);
  return { sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, ln: Math.log, abs: Math.abs, arctan: Math.atan, arcsin: Math.asin, arccos: Math.acos }[b.f](u);
}

// ---------------------------------------------------------------- Polynome und lineare Ausdrücke
// Koeffizienten (Summen in den übrigen Namen) von v^0, v^1, …, oder null, wenn kein Polynom in v
export function polynomIn(s, v) {
  s = S(s);
  const k = [];
  for (const g of s.glieder) {
    let grad = 0;
    const rest = [];
    for (const x of g.f) {
      if (x.b.art === 'var' && x.b.n === v) {
        if (!istGanz(x.e) || x.e.negativ) return null;
        grad = Number(x.e.z);
      } else if (basisHat(x.b, v)) return null;
      else rest.push(x);
    }
    k[grad] = (k[grad] || Summe.zahl(0)).plus(new Summe([{ c: g.c, f: rest }]));
  }
  for (let i = 0; i < k.length; i++) if (!k[i]) k[i] = Summe.zahl(0);
  while (k.length > 1 && k[k.length - 1].null) k.pop();
  return k.length ? k : [Summe.zahl(0)];
}

// Linear in den Unbekannten? → { k: { u: Bruch }, c: Bruch } für s = Σ k_u·u + c, sonst null.
// Alle anderen Namen müssen schon eingesetzt sein (sonst null).
export function linearIn(s, unbekannte) {
  s = S(s);
  const k = {}; let c = NULL;
  for (const u of unbekannte) k[u] = NULL;
  for (const g of s.glieder) {
    if (g.f.length === 0) { c = c.plus(g.c); continue; }
    if (g.f.length === 1 && g.f[0].b.art === 'var' && unbekannte.includes(g.f[0].b.n) && g.f[0].e.eins) { k[g.f[0].b.n] = k[g.f[0].b.n].plus(g.c); continue; }
    return null;
  }
  return { k, c };
}

// ---------------------------------------------------------------- Nullstellen eines Polynoms
// koeff: Brüche a0 … an. Liefert [{ exakt: Bruch | { p, q, r, vz } (p + vz·√r)/q als Wurzelform, zahl }], sortiert.
export function polynomNullstellen(koeff) {
  let a = koeff.map(B);
  while (a.length > 1 && a[a.length - 1].null) a.pop();
  if (a.length <= 1) return a[0] && a[0].null ? null : [];
  const loes = [];
  // Nullstelle 0
  while (a.length > 1 && a[0].null) { if (!loes.some((x) => x.exakt instanceof Bruch && x.exakt.null)) loes.push({ exakt: NULL, zahl: 0 }); a = a.slice(1); }
  // rationale Nullstellen (Satz über rationale Nullstellen)
  const nenner = a.reduce((acc, x) => { const g = ggt(acc, x.n); return acc / g * x.n; }, 1n);
  let c = a.map((x) => x.z * (nenner / x.n));
  const teiler = (z) => { z = z < 0n ? -z : z; const t = []; if (z > 10n ** 12n) return t; for (let i = 1n; i * i <= z; i++) if (z % i === 0n) { t.push(i); if (i * i !== z) t.push(z / i); } return t; };
  let suchen = true;
  while (suchen && c.length > 1) {
    suchen = false;
    for (const p of teiler(c[0])) {
      for (const q of teiler(c[c.length - 1])) {
        for (const vz of [1n, -1n]) {
          const x = new Bruch(vz * p, q);
          if (auswerten(c, x).null) {
            if (!loes.some((y) => y.exakt instanceof Bruch && y.exakt.gleich(x))) loes.push({ exakt: x, zahl: x.zahl() });
            c = abspalten(c, x); suchen = true; break;
          }
        }
        if (suchen) break;
      }
      if (suchen) break;
    }
  }
  const rest = c.map((z) => new Bruch(z));
  if (rest.length === 2) { const x = rest[0].neg().durch(rest[1]); if (!loes.some((y) => y.exakt instanceof Bruch && y.exakt.gleich(x))) loes.push({ exakt: x, zahl: x.zahl() }); }
  else if (rest.length === 3) {
    const [r0, r1, r2] = rest; // r2 x² + r1 x + r0
    const D = r1.mal(r1).minus(r2.mal(r0).mal(4));
    if (!D.negativ && !D.null) loes.push({ exakt: { p: r1.neg(), q: r2.mal(2), r: D, vz: -1 }, zahl: (-r1.zahl() - Math.sqrt(D.zahl())) / (2 * r2.zahl()) }, { exakt: { p: r1.neg(), q: r2.mal(2), r: D, vz: 1 }, zahl: (-r1.zahl() + Math.sqrt(D.zahl())) / (2 * r2.zahl()) });
    else if (D.null) { const x = r1.neg().durch(r2.mal(2)); if (!loes.some((y) => y.exakt instanceof Bruch && y.exakt.gleich(x))) loes.push({ exakt: x, zahl: x.zahl() }); }
  } else if (rest.length > 3) {
    for (const x of numerischeNullstellen(rest.map((z) => z.zahl()))) loes.push({ exakt: null, zahl: x });
  }
  return loes.sort((p, q) => p.zahl - q.zahl);
}
function ggt(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { const t = a % b; a = b; b = t; } return a || 1n; }
function auswerten(c, x) { let r = NULL; for (let i = c.length - 1; i >= 0; i--) r = r.mal(x).plus(new Bruch(c[i])); return r; }
// ganzzahlige Koeffizienten c (aufsteigend) durch (q·x − p) teilen, x = p/q
function abspalten(c, x) {
  const p = x.z, q = x.n;
  // Horner mit (x − p/q): Koeffizienten werden Brüche; danach wieder ganzzahlig machen
  const n = c.length - 1;
  const b = new Array(n);
  let rest = new Bruch(c[n]);
  for (let i = n - 1; i >= 0; i--) { b[i] = rest; rest = rest.mal(new Bruch(p, q)).plus(new Bruch(c[i])); }
  const nen = b.reduce((acc, y) => { const g = ggt(acc, y.n); return acc / g * y.n; }, 1n);
  return b.map((y) => y.z * (nen / y.n));
}
// reelle Nullstellen eines Polynoms (Gleitkomma) über die Nullstellen der Ableitung
export function numerischeNullstellen(a) {
  while (a.length > 1 && Math.abs(a[a.length - 1]) < 1e-300) a = a.slice(0, -1);
  if (a.length <= 1) return [];
  if (a.length === 2) return [-a[0] / a[1]];
  const p = (x) => a.reduceRight((s, k) => s * x + k, 0);
  const d = a.slice(1).map((k, i) => k * (i + 1));
  const krit = numerischeNullstellen(d);
  const M = 1 + Math.max(...a.slice(0, -1).map((k) => Math.abs(k / a[a.length - 1])));
  const grenzen = [-M, ...krit.filter((x) => x > -M && x < M), M];
  const r = [];
  for (let i = 0; i < grenzen.length - 1; i++) {
    let lo = grenzen[i], hi = grenzen[i + 1], flo = p(lo), fhi = p(hi);
    if (Math.abs(flo) < 1e-12 * (1 + Math.abs(lo))) { if (!r.some((y) => Math.abs(y - lo) < 1e-9)) r.push(lo); continue; }
    if (flo * fhi > 0) continue;
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2, fm = p(m); if (flo * fm <= 0) { hi = m; } else { lo = m; flo = fm; } }
    const x = (lo + hi) / 2;
    if (!r.some((y) => Math.abs(y - x) < 1e-9)) r.push(x);
  }
  const last = grenzen[grenzen.length - 1];
  if (Math.abs(p(last)) < 1e-12 && !r.some((y) => Math.abs(y - last) < 1e-9)) r.push(last);
  return r;
}

// ---------------------------------------------------------------- Lesen
// Ergebnis: Baum { t: 'zahl', w, text } | { t: 'name', n } | { t: 'plus', a: [{ vz: 1|-1, x }] } | { t: 'mal', a: [...] }
//   | { t: 'bruch', a, b } | { t: 'hoch', a, b } | { t: 'fn', f, a } | { t: 'aufruf', f, index, striche, a } | { t: 'betrag', a }
// kontext.funktion(name) → { index } | null: bekannte Funktionen (f(x), f_t(x)); sonst ist f(…) ein Produkt.
const WOERTER = { binom: 'binom', arctan: 'arctan', arcsin: 'arcsin', arccos: 'arccos', atan: 'arctan', asin: 'arcsin', acos: 'arccos', sin: 'sin', cos: 'cos', tan: 'tan', sqrt: 'sqrt', wurzel: 'sqrt', ln: 'ln', exp: 'exp', abs: 'abs', betrag: 'abs', pi: 'π' };
const HOCH = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };

// log_b(x) und log(x) → (ln(x)/ln(b)); b ist Zahl, Buchstabe oder Klammer
function logarithmen(t) {
  let out = '', i = 0;
  for (;;) {
    const m = /log(?:_\s*(\([^()]*\)|[\d.]+|[a-z]))?\s*\(/.exec(t.slice(i));
    if (!m) return out + t.slice(i);
    const start = i + m.index, auf = start + m[0].length - 1;
    let tiefe = 0, k = auf;
    for (; k < t.length; k++) { if (t[k] === '(') tiefe++; else if (t[k] === ')' && --tiefe === 0) break; }
    if (k >= t.length) return out + t.slice(i);
    const arg = t.slice(auf + 1, k), basis = m[1] || '10';
    out += t.slice(i, start) + `(ln(${logarithmen(arg)})/ln(${basis}))`;
    i = k + 1;
  }
}

export function normTerm(text) {
  return logarithmen(String(text).replace(/\\log_\{([^{}]*)\}/g, 'log_($1)').replace(/\\log\b/g, 'log'))
    .replace(/[−–]/g, '-').replace(/[·⋅×∙]/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^')
    .replace(/[′’´`]/g, "'").replace(/″/g, "''")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (s) => `^(${[...s].map((c) => HOCH[c]).join('')})`)
    .replace(/∛/g, 'cbrt').replace(/√/g, 'sqrt')
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c)))
    .replace(/\\cdot/g, '*').replace(/\\left|\\right/g, '').replace(/\\sqrt\s*\{/g, 'sqrt(').replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '($1)/($2)')
    .replace(/\\(sin|cos|tan|ln|exp|pi)/g, '$1').replace(/[{}]/g, (c) => (c === '{' ? '(' : ')'))
    .replace(/\s+/g, ' ').trim();
}

function zerlege(s, kontext) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    if ('+-*/^()|!;'.includes(c)) { out.push({ t: c }); i++; continue; }
    if (c === ',' && /\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || '')) throw new Error('Dezimalzahlen bitte mit Punkt schreiben, z. B. 1.5.');
    let m = /^\d+(?:\.\d+)?|^\.\d+/.exec(s.slice(i));
    if (m) { out.push({ t: 'zahl', text: m[0] }); i += m[0].length; continue; }
    if (c === 'π') { out.push({ t: 'name', n: 'π' }); i++; continue; }
    m = /^[A-Za-zα-ωäöü]+/.exec(s.slice(i));
    if (m) {
      let w = m[0];
      // Wörter (sin, sqrt, pi, …) am Anfang des Buchstabenblocks
      const wort = Object.keys(WOERTER).concat(['cbrt']).sort((a, b) => b.length - a.length).find((x) => w.toLowerCase().startsWith(x) && (x !== 'e' ));
      if (wort) {
        const f = wort === 'cbrt' ? 'cbrt' : WOERTER[wort];
        out.push(f === 'π' ? { t: 'name', n: 'π' } : { t: 'fn', f });
        i += wort.length; continue;
      }
      // Funktionsaufruf f(…), f'(…), f_t(…), ft(…) einer bekannten Funktion
      const f0 = w[0];
      const info = kontext.funktion(f0);
      if (info) {
        let j = i + 1, index = null;
        if (s[j] === '_') { j++; const im = /^\(\s*(-?\d+(?:\.\d+)?|[a-z])\s*\)|^(-?\d+(?:\.\d+)?|[a-z])/.exec(s.slice(j)); if (im) { index = im[1] || im[2]; j += im[0].length; } }
        else if (info.index && s[j] === info.index && /^['(]/.test(s.slice(j + 1).trimStart())) { index = s[j]; j++; }
        let striche = 0;
        while (s[j] === "'") { striche++; j++; }
        const rest = s.slice(j).trimStart();
        if (rest[0] === '(' || striche) {
          out.push({ t: 'aufruf', f: f0, index, striche });
          i = j; continue;
        }
      }
      // einzelner Buchstabe, ggf. mit Ziffer als Index (x1, a2)
      let n = f0;
      let j = i + 1;
      if (/\d/.test(s[j] || '') && /[a-z]/.test(f0) && !/\d/.test(s[j + 1] || '') && !/\./.test(s[j + 1] || '')) { n += s[j]; j++; }
      out.push({ t: 'name', n });
      i = j; continue;
    }
    if (c === "'") throw new Error('Ein Strich gehört direkt hinter einen Funktionsnamen, z. B. f\'(x).');
    throw new Error(`Das Zeichen „${c}“ verstehe ich hier nicht.`);
  }
  return out;
}

export function lies(text, kontext = { funktion: () => null }) {
  const s = normTerm(text);
  if (!s) throw new Error('Hier fehlt ein Term.');
  const tk = zerlege(s, kontext);
  let i = 0, betragTiefe = 0;
  const sieh = () => tk[i];
  const beginntOperand = (t) => t && (t.t === 'zahl' || t.t === 'name' || t.t === 'fn' || t.t === 'aufruf' || t.t === '(' || (t.t === '|' && betragTiefe === 0));
  function summe() {
    const a = [];
    let vz = 1;
    if (sieh() && (sieh().t === '+' || sieh().t === '-')) { if (sieh().t === '-') vz = -1; i++; }
    a.push({ vz, x: produkt() });
    while (sieh() && (sieh().t === '+' || sieh().t === '-')) {
      const v = sieh().t === '-' ? -1 : 1; i++;
      if (!sieh() || sieh().t === ')' ) throw new Error('Nach einem Rechenzeichen fehlt etwas.');
      a.push({ vz: v, x: produkt() });
    }
    return a.length === 1 && a[0].vz === 1 ? a[0].x : { t: 'plus', a };
  }
  function produkt() {
    let x = vorzeichen();
    const faktoren = [x];
    for (;;) {
      const t = sieh();
      if (t && t.t === '*') { i++; faktoren.push(vorzeichen()); continue; }
      if (t && t.t === '/') {
        i++;
        const nenner = vorzeichen();
        const zaehler = faktoren.length === 1 ? faktoren[0] : { t: 'mal', a: faktoren.slice() };
        faktoren.length = 0; faktoren.push({ t: 'bruch', a: zaehler, b: nenner });
        continue;
      }
      if (beginntOperand(t)) { faktoren.push({ ...potenzAusdruck(), implizit: true }); continue; }
      break;
    }
    return faktoren.length === 1 ? faktoren[0] : { t: 'mal', a: faktoren };
  }
  function vorzeichen() {
    const t = sieh();
    if (t && t.t === '-') { i++; return { t: 'plus', a: [{ vz: -1, x: vorzeichen() }] }; }
    if (t && t.t === '+') { i++; return vorzeichen(); }
    return potenzAusdruck();
  }
  function potenzAusdruck() {
    let basis = grund();
    while (sieh() && sieh().t === '!') { i++; basis = { t: 'fak', a: basis }; }
    if (sieh() && sieh().t === '^') {
      i++;
      const e = vorzeichen(); // rechtsassoziativ: 2^3^2 = 2^(3^2), x^-1 erlaubt
      return { t: 'hoch', a: basis, b: e };
    }
    return basis;
  }
  function grund() {
    const t = tk[i++];
    if (!t) throw new Error('Hier fehlt noch etwas.');
    if (t.t === 'zahl') return { t: 'zahl', w: liesZahlText(t.text), text: t.text };
    if (t.t === 'name') return { t: 'name', n: t.n };
    if (t.t === '(') {
      const x = summe();
      if (!sieh() || sieh().t !== ')') throw new Error('Eine Klammer wird nicht geschlossen.');
      i++;
      return { t: 'klammer', a: x };
    }
    if (t.t === '|') {
      betragTiefe++;
      const x = summe();
      betragTiefe--;
      if (!sieh() || sieh().t !== '|') throw new Error('Ein Betragsstrich fehlt.');
      i++;
      return { t: 'betrag', a: x };
    }
    if (t.t === 'fn' && t.f === 'binom') {
      if (!sieh() || sieh().t !== '(') throw new Error('Schreibe den Binomialkoeffizienten so: binom(5;2).');
      i++;
      const n = summe();
      if (!sieh() || sieh().t !== ';') throw new Error('Im Binomialkoeffizienten fehlt der Strichpunkt: binom(5;2).');
      i++;
      const k = summe();
      if (!sieh() || sieh().t !== ')') throw new Error('Eine Klammer wird nicht geschlossen.');
      i++;
      return { t: 'binom', a: n, b: k };
    }
    if (t.t === 'fn') {
      let a;
      if (sieh() && sieh().t === '(') a = grund().a;
      else a = potenzAusdruck(); // sin x, sqrt x
      if (t.f === 'cbrt') return { t: 'hoch', a: { t: 'klammer', a }, b: { t: 'bruch', a: { t: 'zahl', w: EINS, text: '1' }, b: { t: 'zahl', w: B(3), text: '3' } }, wurzel: 3 };
      if (t.f === 'abs') return { t: 'betrag', a };
      return { t: 'fn', f: t.f, a };
    }
    if (t.t === 'aufruf') {
      if (!sieh() || sieh().t !== '(') return { t: 'aufruf', f: t.f, index: t.index, striche: t.striche, a: null };
      i++;
      const a = summe();
      if (!sieh() || sieh().t !== ')') throw new Error('Eine Klammer wird nicht geschlossen.');
      i++;
      return { t: 'aufruf', f: t.f, index: t.index, striche: t.striche, a };
    }
    if (t.t === ')') throw new Error('Hier steht eine Klammer zu viel.');
    throw new Error('Hier fehlt etwas vor dem Rechenzeichen.');
  }
  const x = summe();
  if (i < tk.length) throw new Error(tk[i].t === ')' ? 'Hier steht eine Klammer zu viel.' : 'Diesen Teil verstehe ich nicht.');
  return x;
}
function liesZahlText(t) {
  const [g, d = ''] = t.split('.');
  return new Bruch(BigInt((g || '0') + d), 10n ** BigInt(d.length));
}

// Namen im Baum (ohne Funktionsnamen), z. B. zum Finden der Unbekannten
export function baumNamen(x, menge = new Set()) {
  if (!x) return menge;
  switch (x.t) {
    case 'name': if (x.n !== 'e' && x.n !== 'π') menge.add(x.n); break;
    case 'plus': x.a.forEach((y) => baumNamen(y.x, menge)); break;
    case 'mal': x.a.forEach((y) => baumNamen(y, menge)); break;
    case 'bruch': case 'hoch': baumNamen(x.a, menge); baumNamen(x.b, menge); break;
    case 'klammer': case 'fn': case 'betrag': case 'fak': baumNamen(x.a, menge); break;
    case 'binom': baumNamen(x.a, menge); baumNamen(x.b, menge); break;
    case 'aufruf': if (x.index && /^[a-z]$/.test(x.index)) menge.add(x.index); baumNamen(x.a, menge); break;
    default:
  }
  return menge;
}
export function baumAufrufe(x, liste = []) {
  if (!x) return liste;
  switch (x.t) {
    case 'plus': x.a.forEach((y) => baumAufrufe(y.x, liste)); break;
    case 'mal': x.a.forEach((y) => baumAufrufe(y, liste)); break;
    case 'bruch': case 'hoch': baumAufrufe(x.a, liste); baumAufrufe(x.b, liste); break;
    case 'klammer': case 'fn': case 'betrag': case 'fak': baumAufrufe(x.a, liste); break;
    case 'binom': baumAufrufe(x.a, liste); baumAufrufe(x.b, liste); break;
    case 'aufruf': liste.push(x); baumAufrufe(x.a, liste); break;
    default:
  }
  return liste;
}

// Baum → Summe. aufruf(knoten, argSumme) liefert den Wert eines Funktionsaufrufs (Summe).
export function rechne(x, aufruf = () => { throw new Error('Unbekannte Funktion.'); }) {
  const r = (y) => rechne(y, aufruf);
  switch (x.t) {
    case 'zahl': return Summe.zahl(x.w);
    case 'name': return Summe.var(x.n);
    case 'plus': return x.a.reduce((s, y) => (y.vz < 0 ? s.minus(r(y.x)) : s.plus(r(y.x))), Summe.zahl(0));
    case 'mal': return x.a.reduce((s, y) => s.mal(r(y)), Summe.zahl(1));
    case 'bruch': return r(x.a).durch(r(x.b));
    case 'hoch': return r(x.a).hoch(r(x.b));
    case 'klammer': return r(x.a);
    case 'betrag': return fn('abs', r(x.a));
    case 'fn': return fn(x.f, r(x.a));
    case 'fak': {
      const k = r(x.a).konst;
      if (k === null || !k.ganz || k.negativ || k.z > 170n) throw new Error('Die Fakultät gibt es hier nur für natürliche Zahlen, z. B. 5!.');
      let p = 1n; for (let j = 2n; j <= k.z; j++) p *= j;
      return Summe.zahl(new Bruch(p));
    }
    case 'binom': {
      const n = r(x.a).konst, k = r(x.b).konst;
      if (n === null || k === null || !n.ganz || !k.ganz || n.negativ || k.negativ) throw new Error('Den Binomialkoeffizienten gibt es hier nur für natürliche Zahlen, z. B. binom(5;2).');
      if (k.z > n.z) return Summe.zahl(0);
      let p = 1n; for (let j = 1n; j <= k.z; j++) p = p * (n.z - k.z + j) / j;
      return Summe.zahl(new Bruch(p));
    }
    case 'aufruf': {
      if (!x.a) throw new Error(`Hinter ${x.f}${"'".repeat(x.striche)} fehlt die Klammer, z. B. ${x.f}${"'".repeat(x.striche)}(x).`);
      return aufruf(x, r(x.a));
    }
    default: throw new Error('Diesen Term verstehe ich nicht.');
  }
}

// ---------------------------------------------------------------- Ausgabe (MathML, Schulschreibweise)
const SUP = (a, b) => `<msup>${a}${b}</msup>`;
const FRAC = (a, b) => `<mfrac>${a}${b}</mfrac>`;
const strichML = (n) => (n ? `<mo lspace="0em" rspace="0em">${'′'.repeat(n)}</mo>` : '');
export function funktionsnameML(f, index, striche = 0) {
  const kern = index ? `<msub>${mi(f)}${mi(index)}</msub>` : mi(f);
  return striche ? row(kern, strichML(striche)) : kern;
}
const nameML = (n) => {
  const m = /^([a-zA-Z])(\d)$/.exec(n);
  return m ? `<msub>${mi(m[1])}${mn(m[2])}</msub>` : mi(n);
};
export { nameML };
const zahlText = (t) => mn(t.replace('.', ','));

// Baum, wie eingegeben (nur die Schreibweise wird korrekt gesetzt)
export function baumML(x) {
  switch (x.t) {
    case 'zahl': return zahlText(x.text);
    case 'name': return nameML(x.n);
    case 'plus': {
      const teile = [];
      x.a.forEach((y, k) => {
        if (y.vz < 0) teile.push(mo('−')); else if (k) teile.push(mo('+'));
        teile.push(y.vz < 0 && (y.x.t === 'plus') ? row(mo('('), baumML(y.x), mo(')')) : baumML(y.x));
      });
      return row(...teile);
    }
    case 'mal': {
      const teile = [];
      x.a.forEach((y, k) => {
        let s = baumML(y);
        if (y.t === 'plus' && (k > 0 || x.a.length > 1)) s = row(mo('('), s, mo(')'));
        if (k > 0) {
          const vorher = x.a[k - 1];
          const startZahl = (z) => z.t === 'zahl' || ((z.t === 'hoch' || z.t === 'mal') && startZahl(z.t === 'mal' ? z.a[0] : z.a));
          const brauchtPunkt = startZahl(y) || (vorher.t === 'bruch' && y.t === 'bruch') || (vorher.t === 'aufruf' && y.t === 'aufruf');
          if (brauchtPunkt) teile.push(mo('·'));
        }
        teile.push(s);
      });
      return row(...teile);
    }
    case 'bruch': return FRAC(baumML(ohneKlammer(x.a)), baumML(ohneKlammer(x.b)));
    case 'hoch': {
      if (x.wurzel) return `<mroot>${baumML(ohneKlammer(x.a))}${mn(String(x.wurzel))}</mroot>`;
      const basis = ['zahl', 'name', 'klammer', 'betrag', 'aufruf'].includes(x.a.t) && !(x.a.t === 'zahl' && /\./.test(x.a.text)) ? baumML(x.a) : row(mo('('), baumML(x.a), mo(')'));
      return SUP(basis, baumML(ohneKlammer(x.b)));
    }
    case 'klammer': return row(mo('('), baumML(x.a), mo(')'));
    case 'fak': return row(['zahl', 'name', 'klammer'].includes(x.a.t) ? baumML(x.a) : row(mo('('), baumML(x.a), mo(')')), mo('!'));
    case 'binom': return row(moDehnbar('('), `<mtable rowspacing="0.1em"><mtr><mtd>${baumML(x.a)}</mtd></mtr><mtr><mtd>${baumML(x.b)}</mtd></mtr></mtable>`, moDehnbar(')'));
    case 'betrag': return row(mo('|'), baumML(x.a), mo('|'));
    case 'fn':
      if (x.f === 'sqrt') return `<msqrt>${baumML(ohneKlammer(x.a))}</msqrt>`;
      if (x.f === 'exp') return SUP(mi('e'), baumML(ohneKlammer(x.a)));
      return row(mi(x.f), mo('('), baumML(ohneKlammer(x.a)), mo(')'));
    case 'aufruf': return row(funktionsnameML(x.f, x.index, x.striche), x.a ? row(mo('('), baumML(ohneKlammer(x.a)), mo(')')) : '');
    default: return mi('?');
  }
}
const ohneKlammer = (x) => (x.t === 'klammer' ? x.a : x);

// Normalform in Schulschreibweise. v: Funktionsvariable (steht hinten, Glieder nach fallender Potenz von v)
export function summeML(s, v = 'x') {
  s = S(s);
  if (s.null) return mn('0');
  const grad = (g) => { const f = g.f.find((x) => x.b.art === 'var' && x.b.n === v); return f ? f.e.zahl() : 0; };
  const gesamt = (g) => g.f.reduce((a, x) => a + (x.b.art === 'var' ? x.e.zahl() : 0.5), 0);
  const bf = bruchForm(s);
  if (bf) return FRAC(summeML(bf.zaehler, v), bf.nenner.length === 1 && bf.nenner[0].e.eins ? summeML(bf.nenner[0].b.s, v) : row(...bf.nenner.map((x) => faktorML(x, v, x.e))));
  const gl = s.glieder.slice().sort((a, b) => grad(b) - grad(a) || gesamt(b) - gesamt(a));
  const teile = [];
  gl.forEach((g, k) => {
    if (g.c.negativ) teile.push(mo('−')); else if (k) teile.push(mo('+'));
    teile.push(gliedML({ c: g.c.betrag(), f: g.f }, v));
  });
  return row(...teile);
}
// Gebrochenrationale Terme mit Klammern im Nenner auf einen Bruchstrich: { zaehler, nenner: [{ b, e > 0 }] } oder null
export function bruchForm(s) {
  if (s.glieder.length < 2) return null;
  const nen = new Map();
  for (const g of s.glieder) for (const x of g.f) {
    if (x.b.art === 'klammer' && x.e.negativ) {
      if (!istGanz(x.e)) return null;
      const alt = nen.get(x.b.key);
      if (!alt || alt.e.zahl() < -x.e.zahl()) nen.set(x.b.key, { b: x.b, e: x.e.neg() });
    } else if (x.b.art !== 'var' || !istGanz(x.e)) return null;
  }
  if (!nen.size) return null;
  const N = [...nen.values()];
  let z = Summe.zahl(0);
  for (const g of s.glieder) {
    let t = new Summe([{ c: g.c, f: g.f.filter((x) => x.b.art !== 'klammer') }]);
    for (const n of N) {
      const eigen = g.f.find((x) => x.b.key === n.b.key);
      t = t.mal(n.b.s.hoch(Summe.zahl(n.e.plus(eigen ? eigen.e : NULL))));
    }
    z = z.plus(t);
  }
  return { zaehler: z, nenner: N };
}
function rang(x, v) {
  if (x.b.art === 'zahl') return 0;
  if (x.b.art === 'var') return x.b.n === v ? 3 : x.b.n === 'π' ? 1 : x.b.n === 'e' ? 1 : 2;
  return 4;
}
function faktorML(x, v, e) { // Basis mit positivem Exponenten e
  const b = x.b;
  let basis;
  if (b.art === 'var') basis = nameML(b.n);
  else if (b.art === 'zahl') basis = zahlML(b.w);
  else if (b.art === 'klammer') basis = null;
  else if (b.f === 'abs') basis = row(mo('|'), summeML(b.arg, v), mo('|'));
  else if (b.f === 'exp') return e.eins ? SUP(mi('e'), summeML(b.arg, v)) : SUP(row(mo('('), SUP(mi('e'), summeML(b.arg, v)), mo(')')), zahlML(e));
  else if (b.f === 'ln' && b.arg.glieder.length === 1 && b.arg.glieder[0].c.eins && b.arg.glieder[0].f.length === 1 && b.arg.glieder[0].f[0].b.art === 'fn' && b.arg.glieder[0].f[0].b.f === 'abs' && b.arg.glieder[0].f[0].e.eins) basis = row(mi('ln'), mo('|'), summeML(b.arg.glieder[0].f[0].b.arg, v), mo('|'));
  else basis = row(mi(b.f), mo('('), summeML(b.arg, v), mo(')'));
  const innen = basis || summeML(b.s, v);
  if (istGanz(e)) {
    if (e.eins) return basis || row(mo('('), innen, mo(')'));
    const k = basis ? (b.art === 'fn' && b.f !== 'abs' ? row(mo('('), basis, mo(')')) : basis) : row(mo('('), innen, mo(')'));
    if (b.art === 'fn' && b.f !== 'abs') return row(SUP(mi(b.f), mn(String(e.z))), mo('('), summeML(b.arg, v), mo(')'));
    return SUP(k, mn(String(e.z)));
  }
  // gebrochener Exponent p/q → q-te Wurzel aus Basis^p
  const p = e.z, q = e.n;
  const radikand = p === 1n ? innen : SUP(basis ? innen : row(mo('('), innen, mo(')')), mn(String(p)));
  return q === 2n ? `<msqrt>${radikand}</msqrt>` : `<mroot>${radikand}${mn(String(q))}</mroot>`;
}
function gliedML(g, v) {
  const fs = g.f.slice().sort((a, b) => rang(a, v) - rang(b, v) || (a.b.key < b.b.key ? -1 : 1));
  const oben = fs.filter((x) => !x.e.negativ), unten = fs.filter((x) => x.e.negativ);
  const reihe = (liste, c) => {
    const t = [];
    if (c && (!c.eins || !liste.length)) t.push(zahlML(c));
    liste.forEach((x, k) => {
      t.push(faktorML(x, v, x.e.betrag()));
    });
    return t.length ? row(...t) : mn('1');
  };
  if (!unten.length) {
    // Bruch als Koeffizient: ½x² statt (1/2)x²
    return reihe(oben, g.c);
  }
  const z = new Bruch(g.c.z), n = new Bruch(g.c.n);
  const solo = unten.length === 1 && unten[0].b.art === 'klammer' && unten[0].e.neg().eins && n.eins;
  return FRAC(reihe(oben, z), solo ? summeML(unten[0].b.s, v) : reihe(unten, n.eins && unten.length ? null : n));
}

// Zahl mit Wurzel aus polynomNullstellen: (p ± √r)/q, vereinfacht
export function nullstelleML(l, nachkomma = 2) {
  if (l.exakt instanceof Bruch) return zahlML(l.exakt);
  if (l.exakt) {
    const { p, q, r, vz } = l.exakt;
    // √r = a√b
    const [a, b] = teilweiseWurzel(r);
    if (b === 1n) return zahlML(p.plus(a.mal(vz)).durch(q));
    // (p + vz·a√b)/q → p/q + vz·(a/q)√b
    const s = p.durch(q), k = a.durch(q).mal(vz);
    const wurzelTeil = (kk) => { const kb = kk.betrag(); const w = `<msqrt>${mn(String(b))}</msqrt>`; return kb.eins ? w : kb.n === 1n ? row(zahlML(kb), w) : FRAC(kb.z === 1n ? w : row(mn(String(kb.z)), w), mn(String(kb.n))); };
    if (s.null) return k.negativ ? row(mo('−'), wurzelTeil(k)) : wurzelTeil(k);
    return row(zahlML(s), mo(k.negativ ? '−' : '+'), wurzelTeil(k));
  }
  return row(mo('≈'), mn(rund(l.zahl, nachkomma)));
}
function teilweiseWurzel(q) { // √(z/n) = (a/n)·√b mit z·n = a²b
  let x = q.z * q.n, a = 1n;
  for (let p = 2n; p * p <= x; p++) while (x % (p * p) === 0n) { x /= p * p; a *= p; }
  return [new Bruch(a, q.n), x];
}
export const rund = (x, k = 2) => {
  const r = Math.round(x * 10 ** k) / 10 ** k;
  return (Object.is(r, -0) ? 0 : r).toLocaleString('de-DE', { maximumFractionDigits: k }).replace('-', '−');
};

// Bruch aus einer Gleitkommazahl, wenn er einfach ist (Nenner ≤ 1000), sonst null
export function einfacherBruch(x, tol = 1e-9) {
  if (!isFinite(x)) return null;
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1, y = x;
  for (let i = 0; i < 20; i++) {
    const a = Math.floor(y);
    const h = a * h1 + h0, k = a * k1 + k0;
    if (k > 1000) break;
    if (Math.abs(h / k - x) < tol * Math.max(1, Math.abs(x))) return new Bruch(BigInt(h), BigInt(k));
    h0 = h1; h1 = h; k0 = k1; k1 = k;
    if (y - a < 1e-15) break;
    y = 1 / (y - a);
  }
  return null;
}

// ---------------------------------------------------------------- Übergabe an Giac
// Summe → Giac-Befehlstext. namen: Map Name → Giac-Name (sichere Namen, z. B. weil i in Giac die imaginäre Einheit ist)
const GIACFN = { exp: 'exp', ln: 'ln', abs: 'abs', sin: 'sin', cos: 'cos', tan: 'tan', arctan: 'atan', arcsin: 'asin', arccos: 'acos' };
export function summeGiac(s, namen) {
  s = S(s);
  if (s.null) return '0';
  const b2g = (b) => {
    if (b.art === 'var') return b.n === 'π' ? 'pi' : b.n === 'e' ? 'e' : (namen.get(b.n) || b.n);
    if (b.art === 'zahl') return `(${b.w.z}/${b.w.n})`;
    if (b.art === 'klammer') return `(${summeGiac(b.s, namen)})`;
    return `${GIACFN[b.f] || b.f}(${summeGiac(b.arg, namen)})`;
  };
  return s.glieder.map((g) => `(${g.c.z}/${g.c.n})${g.f.map((x) => `*${b2g(x.b)}^(${x.e.z}/${x.e.n})`).join('')}`).join('+');
}
// Giac-Ausgabe → Liste von Summen (oder eine Summe). Giac-Namen werden zurückübersetzt.
export function giacLesen(text, zurueck) {
  let t = String(text).trim().replace(/^list\s*/, '').replace(/\blist\[/g, '[');
  // „exakt=Näherung“ → nur exakt
  const gl = oberstesGleich(t); if (gl > 0) t = t.slice(0, gl);
  for (const [g, n] of zurueck) t = t.replace(new RegExp(`\\b${g}\\b`, 'g'), n);
  t = t.replace(/\bpi\b/g, 'π').replace(/%e/g, 'e');
  const liste = (u) => { u = u.trim(); if (!u.startsWith('[')) return rechne(lies(u)); return teile(u.slice(1, -1)).map(liste); };
  return liste(t);
}
function oberstesGleich(t) { let tiefe = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if ('([{'.includes(c)) tiefe++; else if (')]}'.includes(c)) tiefe--; else if (c === '=' && tiefe === 0) return i; } return -1; }
function teile(t) { const r = []; let tiefe = 0, st = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if ('([{'.includes(c)) tiefe++; else if (')]}'.includes(c)) tiefe--; else if (c === ',' && tiefe === 0) { r.push(t.slice(st, i)); st = i + 1; } } if (t.slice(st).trim()) r.push(t.slice(st)); return r; }
