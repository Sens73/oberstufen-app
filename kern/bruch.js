// Exakte Bruchrechnung. Ein Bruch ist unveränderlich, immer gekürzt, Nenner positiv.
// Intern BigInt, damit auch lange Rechenwege nie runden.

const abs = (a) => (a < 0n ? -a : a);
const ggt = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };

export class Bruch {
  constructor(z, n = 1n) {
    z = BigInt(z); n = BigInt(n);
    if (n === 0n) throw new Error('Division durch null');
    if (n < 0n) { z = -z; n = -n; }
    const g = ggt(z, n) || 1n;
    this.z = z / g; this.n = n / g;
    Object.freeze(this);
  }
  static von(x) { return x instanceof Bruch ? x : new Bruch(x); }
  plus(b) { b = Bruch.von(b); return new Bruch(this.z * b.n + b.z * this.n, this.n * b.n); }
  minus(b) { b = Bruch.von(b); return new Bruch(this.z * b.n - b.z * this.n, this.n * b.n); }
  mal(b) { b = Bruch.von(b); return new Bruch(this.z * b.z, this.n * b.n); }
  durch(b) { b = Bruch.von(b); if (b.z === 0n) throw new Error('Division durch null'); return new Bruch(this.z * b.n, this.n * b.z); }
  neg() { return new Bruch(-this.z, this.n); }
  get null() { return this.z === 0n; }
  get eins() { return this.z === 1n && this.n === 1n; }
  get ganz() { return this.n === 1n; }
  get negativ() { return this.z < 0n; }
  gleich(b) { b = Bruch.von(b); return this.z === b.z && this.n === b.n; }
  betrag() { return new Bruch(abs(this.z), this.n); }
  zahl() { return Number(this.z) / Number(this.n); }
  // Text in deutscher Schreibweise: −3, 1/2, −7/3
  text() {
    const z = abs(this.z).toString(), v = this.z < 0n ? '−' : '';
    return this.n === 1n ? v + z : `${v}${z}/${this.n}`;
  }
}

export const B = (z, n) => new Bruch(z, n);
export const NULL = new Bruch(0n), EINS = new Bruch(1n);

// kgV zweier ganzer Brüche (für Eliminationsfaktoren)
export function kgvGanz(a, b) {
  a = abs(a.z); b = abs(b.z);
  return new Bruch(a / ggt(a, b) * b);
}

// Liest Eingaben wie "3", "-2", "−2,5", "0.25", "1/3", "-3/4", "2 1/2" ist nicht erlaubt.
export function lies(text) {
  const s = String(text).trim().replace(/−/g, '-').replace(/\s+/g, '');
  if (s === '') throw new Error('Bitte eine Zahl eingeben.');
  const zahl = /^([+-]?)(\d+)(?:[.,](\d+))?$/;
  const teile = s.split('/');
  if (teile.length > 2) throw new Error(`„${text}“ ist keine Zahl.`);
  const einzel = (t) => {
    const m = zahl.exec(t);
    if (!m) throw new Error(`„${text}“ ist keine Zahl. Erlaubt sind z. B. 3, −2,5 oder 1/3.`);
    const nach = m[3] || '';
    const b = new Bruch(BigInt(m[2] + nach), 10n ** BigInt(nach.length));
    return m[1] === '-' ? b.neg() : b;
  };
  const z = einzel(teile[0]);
  if (teile.length === 1) return z;
  const n = einzel(teile[1]);
  if (n.null) throw new Error('Der Nenner darf nicht null sein.');
  return z.durch(n);
}
