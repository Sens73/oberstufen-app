// Freier Modus: Eine Szene ist eine Liste von Eingabezeilen in Schulschreibweise.
//   A(2|1|3)                    Punkt
//   u = (1|2|3)                 Vektor (wird als Spalte gezeigt)
//   v = AB   w = OA   s = 2u − 3v + AB   n = −u
//   g: x = OA + t·AB            Gerade (auch mit Spalten oder Vektornamen)
//   g durch A und B             Kurzform für g: x = OA + t·AB
//   Q = OP + u                  Punkt über seinen Ortsvektor (OQ = OP + u)
//   a = 2                       Zahl (Regler, z. B. für Geradenscharen); in Ausdrücken als Faktor nutzbar
// Zeilen dürfen nur auf frühere Zeilen verweisen. auswerten() liefert alle Objekte mit exakten Werten.
import { Bruch, lies } from '../../kern/bruch.js';
import * as V from '../../kern/vektor.js';

const PUNKT = /^([A-Z][0-9]?'?)\s*\(([^)]*)\)$/;
const PUNKTWERT = /^([A-Z][0-9]?'?)\s*=\s*(.+)$/;
const ZAHL = /^([a-z]|[α-ω])\s*=\s*(.+)$/;
const VEKTOR = /^([a-z][0-9]?)\s*=\s*(.+)$/;
const GERADE = /^([a-z][0-9]?)\s*:\s*x\s*(?:⃗)?\s*=\s*(.+)$/;
const DURCH = /^([a-z][0-9]?)\s+durch\s+([A-Z][0-9]?'?)\s+und\s+([A-Z][0-9]?'?)$/;

const norm = (s) => s.replace(/−/g, '-').replace(/[·⋅×*]/g, '*').replace(/⃗/g, '').replace(/\s+/g, ' ').trim();

// ---------- Ausdrücke ----------
// Tokens: Zahl (auch 1/2, 2,5), Name, (a|b|c), + - * ( )
function tokens(text) {
  const out = [];
  let i = 0;
  const s = text;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    if ('+-*'.includes(c)) { out.push({ t: c }); i++; continue; }
    if (c === '(') {
      // Koordinatenklammer (a|b|c) oder Gruppierung
      let tiefe = 1, j = i + 1;
      while (j < s.length && tiefe) { if (s[j] === '(') tiefe++; if (s[j] === ')') tiefe--; j++; }
      if (tiefe) throw new Error('Eine Klammer wird nicht geschlossen.');
      const innen = s.slice(i + 1, j - 1);
      if (innen.includes('|')) out.push({ t: 'spalte', werte: innen.split('|').map((x) => x.trim()) });
      else out.push({ t: 'gruppe', text: innen });
      i = j; continue;
    }
    const zahl = /^\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?/.exec(s.slice(i));
    if (zahl) { out.push({ t: 'zahl', wert: lies(zahl[0]) }); i += zahl[0].length; continue; }
    const name = /^[A-Za-zα-ω][0-9]?'?/.exec(s.slice(i));
    if (name) { out.push({ t: 'name', text: name[0] }); i += name[0].length; continue; }
    throw new Error(`Unbekanntes Zeichen „${c}“.`);
  }
  return out;
}

// Wert eines Namens als Vektor oder Zahl. Großbuchstabenpaare: AB = Verbindungsvektor, OA = Ortsvektor.
function atom(tok, umgebung) {
  if (tok.t === 'spalte') {
    if (tok.werte.length !== 3) throw new Error('Ein Vektor im Raum hat drei Koordinaten.');
    return { vektor: tok.werte.map((w) => skalar(w, umgebung)) };
  }
  if (tok.t === 'gruppe') return wert(tok.text, umgebung);
  if (tok.t === 'zahl') return { zahl: tok.wert };
  if (tok.t !== 'name') throw new Error('Ausdruck unvollständig.');
  const n = tok.text;
  const o = umgebung.get(n);
  if (o) {
    if (o.art === 'vektor') return { vektor: o.v, ref: [n] };
    if (o.art === 'zahl') return { zahl: o.wert, ref: [n] };
    if (o.art === 'punkt') throw new Error(`${n} ist ein Punkt. Für seinen Ortsvektor schreibe O${n}.`);
    throw new Error(`${n} ist eine Gerade und kann hier nicht stehen.`);
  }
  throw new Error(`„${n}“ ist noch nicht definiert.`);
}

// Zahl oder Zahlausdruck mit Zahlvariablen (z. B. „2a+1“, „-a“) für Koordinaten
function skalar(text, umgebung) {
  const r = wert(text, umgebung);
  if (!r.zahl) throw new Error(`„${text}“ ist keine Zahl.`);
  return r.zahl;
}

// Zerlegt Großbuchstabenpaare (AB, OA, P1Q) in Verbindungsvektoren
function zerlegeNamen(toks, umgebung) {
  const out = [];
  for (const tok of toks) {
    if (tok.t === 'name' && /^[A-Z]/.test(tok.text) && !umgebung.has(tok.text)) {
      out.push(tok); continue;
    }
    out.push(tok);
  }
  // Paare: Name(Punkt oder O) gefolgt von Name(Punkt) ohne Operator → Verbindungsvektor
  const zus = [];
  for (let i = 0; i < out.length; i++) {
    const a = out[i], b = out[i + 1];
    const istPunkt = (t) => t && t.t === 'name' && (t.text === 'O' || umgebung.get(t.text)?.art === 'punkt');
    if (istPunkt(a) && istPunkt(b) && b.text !== 'O') {
      const A = a.text === 'O' ? [Bruch.von(0), Bruch.von(0), Bruch.von(0)] : umgebung.get(a.text).p;
      const B = umgebung.get(b.text).p;
      zus.push({ t: 'verbindung', vektor: V.minus(B, A), ref: [a.text, b.text], text: a.text + b.text });
      i++;
    } else zus.push(a);
  }
  return zus;
}

// Ausdruck auswerten: Summe von Termen, Term = Faktoren (Zahlen und höchstens ein Vektor)
export function wert(text, umgebung) {
  const toks = zerlegeNamen(tokens(norm(text)), umgebung);
  if (!toks.length) throw new Error('Leerer Ausdruck.');
  let i = 0, summe = null;
  const ref = [];
  while (i < toks.length) {
    let vz = 1;
    while (toks[i] && (toks[i].t === '+' || toks[i].t === '-')) { if (toks[i].t === '-') vz = -vz; i++; }
    let faktor = Bruch.von(vz), vektor = null;
    let erster = true;
    while (i < toks.length && toks[i].t !== '+' && toks[i].t !== '-') {
      if (toks[i].t === '*') { i++; continue; }
      const t = toks[i++];
      const a = t.t === 'verbindung' ? { vektor: t.vektor, ref: t.ref } : atom(t, umgebung);
      if (a.ref) ref.push(...a.ref);
      if (a.zahl) faktor = faktor.mal(a.zahl);
      else if (vektor) throw new Error('Zwei Vektoren kann man nicht multiplizieren (das Skalarprodukt folgt später).');
      else vektor = a.vektor;
      erster = false;
    }
    if (erster) throw new Error('Nach einem Rechenzeichen fehlt etwas.');
    const term = vektor ? { vektor: V.mal(faktor, vektor) } : { zahl: faktor };
    if (!summe) summe = term;
    else if (summe.vektor && term.vektor) summe = { vektor: V.plus(summe.vektor, term.vektor) };
    else if (summe.zahl && term.zahl) summe = { zahl: summe.zahl.plus(term.zahl) };
    else throw new Error('Zahl und Vektor kann man nicht addieren.');
  }
  return { ...summe, ref };
}

// ---------- Zeilen ----------
export function zeileLesen(zeile, umgebung) {
  const z = norm(zeile);
  let m;
  if ((m = PUNKT.exec(z)) && !z.includes('=')) {
    const teile = m[2].split('|');
    if (teile.length !== 3) throw new Error('Ein Punkt im Raum hat drei Koordinaten: A(1|2|3).');
    return { art: 'punkt', name: m[1], p: teile.map((t) => skalar(t.trim(), umgebung)) };
  }
  if ((m = PUNKTWERT.exec(z))) {
    const r = wert(m[2], umgebung);
    if (!r.vektor) throw new Error(`Rechts muss der Ortsvektor von ${m[1]} stehen, z. B. ${m[1]} = OP + u.`);
    return { art: 'punkt', name: m[1], p: r.vektor, text: m[2].trim(), ref: r.ref };
  }
  if ((m = DURCH.exec(z))) {
    const [, n, A, B] = m;
    for (const P of [A, B]) if (umgebung.get(P)?.art !== 'punkt') throw new Error(`${P} ist kein Punkt.`);
    const pA = umgebung.get(A).p, pB = umgebung.get(B).p;
    if (V.gleich(pA, pB)) throw new Error(`${A} und ${B} fallen zusammen; die Gerade ist nicht eindeutig.`);
    return { art: 'gerade', name: n, stuetz: pA, richtung: V.minus(pB, pA), parameter: 't', stuetzText: `O${A}`, richtungText: `${A}${B}`, ref: [A, B] };
  }
  if ((m = GERADE.exec(z))) {
    const [, n, rest] = m;
    // Stützteil + Parameter · Richtungsteil; der Parameter ist der Buchstabe vor dem letzten „*“-Faktor
    const p = /^(.*)\+\s*([a-zα-ω])\s*\*\s*(.+)$/.exec(rest) || /^(.*)\+\s*([a-zα-ω])\s*(\(.+\)|[A-Z][0-9]?[A-Z][0-9]?|[a-z][0-9]?)$/.exec(rest);
    if (!p) throw new Error('Schreibe eine Gerade so: g: x = OA + t·AB');
    const [, sText, par, uText] = p;
    if (umgebung.get(par)) throw new Error(`Der Parameter ${par} ist schon vergeben; nimm einen anderen Buchstaben.`);
    const s = wert(sText.trim(), umgebung), u = wert(uText.trim(), umgebung);
    if (!s.vektor || !u.vektor) throw new Error('Stütz- und Richtungsvektor müssen Vektoren sein.');
    if (V.nullvektor(u.vektor)) throw new Error('Der Richtungsvektor darf nicht der Nullvektor sein.');
    return { art: 'gerade', name: n, stuetz: s.vektor, richtung: u.vektor, parameter: par, stuetzText: sText.trim(), richtungText: uText.trim(), ref: [...s.ref, ...u.ref] };
  }
  if ((m = VEKTOR.exec(z)) || (m = ZAHL.exec(z))) {
    const [, n, rest] = m;
    const r = wert(rest, umgebung);
    if (r.vektor) return { art: 'vektor', name: n, v: r.vektor, text: rest.trim(), ref: r.ref };
    return { art: 'zahl', name: n, wert: r.zahl, text: rest.trim(), ref: r.ref };
  }
  throw new Error('Nicht verstanden. Beispiele: A(2|1|3) · u = AB · w = 2u − v · g: x = OA + t·AB · g durch A und B');
}

// Alle Zeilen auswerten. Fehlerhafte Zeilen liefern { fehler } und blockieren die anderen nicht.
export function auswerten(zeilen) {
  const umgebung = new Map();
  return zeilen.map((zeile, i) => {
    if (!zeile.trim()) return { zeile, leer: true };
    try {
      const o = zeileLesen(zeile, umgebung);
      if (o.name === 'O') throw new Error('O ist der Koordinatenursprung.');
      if (umgebung.has(o.name)) throw new Error(`Der Name ${o.name} ist schon vergeben.`);
      umgebung.set(o.name, o);
      return { zeile, ...o, index: i };
    } catch (e) {
      return { zeile, fehler: e.message, index: i };
    }
  });
}
