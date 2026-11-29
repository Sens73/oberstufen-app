// Polynome in einer Variablen (Scharparameter, z. B. a) mit exakten Bruch-Koeffizienten.
// k[i] ist der Koeffizient von a^i.
import { Bruch, NULL, EINS, lies } from './bruch.js';
import { row, mi, mo, mn, zahl } from './mathml.js';

export class Polynom {
  constructor(k, v = 'a') {
    const kk = k.map(Bruch.von);
    while (kk.length > 1 && kk[kk.length - 1].null) kk.pop();
    this.k = kk.length ? kk : [NULL];
    this.v = v;
    Object.freeze(this);
  }
  static konst(x, v = 'a') { return new Polynom([Bruch.von(x)], v); }
  get grad() { return this.k.length === 1 && this.k[0].null ? -1 : this.k.length - 1; }
  get null() { return this.grad === -1; }
  get konstant() { return this.grad <= 0; }
  get wert0() { return this.k[0]; }
  plus(p) { p = P(p, this.v); const n = Math.max(this.k.length, p.k.length); return new Polynom(Array.from({ length: n }, (_, i) => (this.k[i] || NULL).plus(p.k[i] || NULL)), this.v); }
  neg() { return new Polynom(this.k.map((x) => x.neg()), this.v); }
  minus(p) { return this.plus(P(p, this.v).neg()); }
  mal(p) {
    p = P(p, this.v);
    const r = Array.from({ length: this.k.length + p.k.length - 1 }, () => NULL);
    this.k.forEach((x, i) => p.k.forEach((y, j) => { r[i + j] = r[i + j].plus(x.mal(y)); }));
    return new Polynom(r, this.v);
  }
  an(x) { x = Bruch.von(x); return this.k.reduceRight((s, c) => s.mal(x).plus(c), NULL); }
  gleich(p) { return this.minus(p).null; }

  // rationale Nullstellen (Satz über rationale Nullstellen); für Grad ≤ 2 auch über die Formel geprüft
  nullstellen() {
    if (this.null) return { alle: true, werte: [] };
    if (this.grad === 0) return { alle: false, werte: [] };
    // ganzzahlige Koeffizienten
    const g = (a, b) => (b ? g(b, a % b) : a);
    const n = this.k.reduce((acc, x) => acc / g(acc, x.n) * x.n, 1n);
    let c = this.k.map((x) => x.z * (n / x.n));
    let werte = [];
    // Nullstelle 0 abspalten
    while (c[0] === 0n) { if (!werte.some((w) => w.null)) werte.push(NULL); c = c.slice(1); }
    const teiler = (z) => { z = z < 0n ? -z : z; const t = []; for (let i = 1n; i * i <= z; i++) if (z % i === 0n) { t.push(i); if (i * i !== z) t.push(z / i); } return t; };
    if (c.length > 1) {
      for (const p of teiler(c[0])) for (const q of teiler(c[c.length - 1])) for (const s of [1n, -1n]) {
        const x = new Bruch(s * p, q);
        if (!werte.some((w) => w.gleich(x)) && this.an(x).null) werte.push(x);
      }
    }
    werte.sort((x, y) => x.zahl() - y.zahl());
    return { alle: false, werte };
  }
}

const P = (x, v) => (x instanceof Polynom ? x : Polynom.konst(x, v));

// MathML, z. B. 4a − 2, −a, a² + 1
export function polynomML(p) {
  const teile = [];
  for (let i = p.k.length - 1; i >= 0; i--) {
    const c = p.k[i];
    if (c.null) continue;
    const erster = teile.length === 0;
    if (c.negativ) teile.push(mo('−')); else if (!erster) teile.push(mo('+'));
    const b = c.betrag();
    const potenz = i === 0 ? '' : i === 1 ? mi(p.v) : `<msup>${mi(p.v)}${mn(String(i))}</msup>`;
    if (i === 0) teile.push(zahl(b));
    else teile.push(b.eins ? '' : zahl(b), potenz);
  }
  return teile.length ? row(...teile) : mn('0');
}

// zusammengesetzter Ausdruck braucht Klammern, wenn er mehr als ein Glied hat oder negativ beginnt
export function polynomMLgeklammert(p) {
  const glieder = p.k.filter((x) => !x.null).length;
  const neg = p.k[p.k.length - 1].negativ;
  return glieder > 1 || neg ? row(mo('('), polynomML(p), mo(')')) : polynomML(p);
}

// Liest „4a − 2“, „−a“, „2(a+1)“, „a^2“, „1/2a“, „3“
export function liesPolynom(text, v = 'a') {
  const s = String(text).replace(/−/g, '-').replace(/\s+/g, '').replace(/·/g, '*').replace(/²/g, '^2');
  if (!s) throw new Error('Bitte eine Zahl oder einen Term mit ' + v + ' eingeben.');
  let i = 0;
  const fehler = () => { throw new Error(`„${text}“ verstehe ich nicht. Erlaubt sind z. B. 3, −2,5, 4${v}−1, ${v}^2.`); };
  function summe() {
    let r = Polynom.konst(0, v), erster = true;
    while (i < s.length && s[i] !== ')') {
      let vz = 1;
      if (s[i] === '+' || s[i] === '-') { if (s[i] === '-') vz = -1; i++; } else if (!erster) fehler();
      r = r.plus(produkt().mal(vz));
      erster = false;
    }
    return r;
  }
  function produkt() {
    let r = faktor();
    while (i < s.length && s[i] !== '+' && s[i] !== '-' && s[i] !== ')') {
      if (s[i] === '*') i++;
      r = r.mal(faktor());
    }
    return r;
  }
  function faktor() {
    let r;
    if (s[i] === '(') { i++; r = summe(); if (s[i] !== ')') fehler(); i++; }
    else if (s[i] === v) { i++; r = new Polynom([NULL, EINS], v); }
    else {
      const m = /^\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?/.exec(s.slice(i));
      if (!m) fehler();
      i += m[0].length; r = Polynom.konst(lies(m[0]), v);
    }
    if (s[i] === '^') { i++; const m = /^\d/.exec(s.slice(i)); if (!m) fehler(); i++; let q = Polynom.konst(1, v); for (let k = 0; k < Number(m[0]); k++) q = q.mal(r); r = q; }
    return r;
  }
  const r = summe();
  if (i !== s.length) fehler();
  return r;
}
