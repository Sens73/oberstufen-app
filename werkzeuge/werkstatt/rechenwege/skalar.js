// Rechenwege zum Skalarprodukt (EA Serie 9): Winkel zwischen zwei Vektoren, Schnittwinkel zweier Geraden,
// Normalenvektor zu zwei Vektoren. Stufe 1, freigegeben von Andreas am 16.12.2026.
// Vorbild: Musterlösungen Serie 9, Beispiele 2.1 (Normalenvektor über das LGS n·a = 0, n·b = 0 mit Pfeil am Rand,
// eine Koordinate frei = t, t so wählen, dass alle Koordinaten ganzzahlig werden, Probe), 3.1 (erst Skalarprodukt
// und Beträge einzeln, dann einsetzen, cos⁻¹, Kontrolle über das Vorzeichen) und 4.1 (Betrag im Zähler).
import { Bruch, NULL, kgvGanz } from '../../../kern/bruch.js';
import { Weg } from '../../../kern/weg.js';
import { randMal } from '../../../kern/lgs.js';
import { math, row, mi, mo, moDehnbar, mn, mtext, zahl, spalte } from '../../../kern/mathml.js';
import * as W from '../../../kern/winkel.js';

const m = (x) => math(x);
const kasten = (html) => `<span class="erg-kasten">${html}</span>`;
const nML = (i) => `<msub><mi>n</mi><mn>${i + 1}</mn></msub>`;
const nVek = '<mover accent="true"><mi>n</mi><mo stretchy="false">→</mo></mover>';
const nullVek = '<mover accent="true"><mn>0</mn><mo stretchy="false">→</mo></mover>';
const hoch2 = (x) => `<msup>${x}<mn>2</mn></msup>`;
const wurzelAus = (inhalt) => `<msqrt>${inhalt}</msqrt>`;
// Brüche immer in voller Größe (auch in Tabellenzeilen), wie in den Musterlösungen
const bruchML = (z, n) => `<mstyle displaystyle="true"><mfrac>${z}${n}</mfrac></mstyle>`;
const arccos = `<msup><mi>cos</mi><mrow><mo>−</mo><mn>1</mn></mrow></msup>`;
const betragML = (x) => row(mo('|'), x, mo('|'));
const ggt = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };

// Summe mit Vorzeichen: [[Bruch, MathML-Faktor | null], …]; Faktor 1 vor einer Variablen entfällt
function summe(terme) {
  const teile = [];
  for (const [k, x] of terme) {
    if (k.null) continue;
    const erster = !teile.length, a = k.betrag();
    teile.push(erster ? (k.negativ ? mo('−') : '') : mo(k.negativ ? '−' : '+'));
    teile.push(x == null ? zahl(a) : a.eins ? x : row(zahl(a), x));
  }
  return teile.length ? row(...teile) : mn('0');
}

// ---------- Skalarprodukt und Beträge als Bausteine ----------
// u·v = u1·v1 + u2·v2 + u3·v3 = p1 + p2 + p3 = s
function skalarZeile(u, v) {
  const faktoren = u.map((x, i) => row(zahl(x, true), mo('·'), zahl(v[i], true)));
  const prod = u.map((x, i) => x.mal(v[i])), s = W.skalar(u, v);
  const teile = [row(...faktoren.flatMap((f, i) => (i ? [mo('+'), f] : [f])))];
  const zwischen = summe(prod.map((p) => [p, null]));
  if (prod.filter((p) => !p.null).length > 1) teile.push(zwischen);
  teile.push(zahl(s));
  return { s, rechts: row(...teile.flatMap((t, i) => (i ? [mo('='), t] : [t]))) };
}
// |u| = √(u1² + u2² + u3²) = √q (bei Quadratzahl: = Wert)
function betragZeile(u) {
  const q = W.quadrat(u), w = W.betrag(u);
  const quadrate = u.map((x) => hoch2(x.negativ || !x.ganz ? row(mo('('), zahl(x), mo(')')) : zahl(x)));
  const teile = [wurzelAus(row(...quadrate.flatMap((x, i) => (i ? [mo('+'), x] : [x])))), wurzelAus(zahl(q))];
  if (w.rational) teile.push(zahl(w.faktor));
  return { q, w, ml: w.rational ? zahl(w.faktor) : wurzelAus(zahl(q)), rechts: row(...teile.flatMap((t, i) => (i ? [mo('='), t] : [t]))) };
}
const genau = (x) => Math.abs(x - Math.round(x)) < 1e-9;
const gradText = (x) => (genau(x) ? String(Math.round(x)) : W.grad(x).replace('°', ''));

// ---------- Winkel zwischen zwei Vektoren (art 'vektoren') oder Schnittwinkel zweier Geraden (art 'geraden') ----------
// namen: MathML der beiden Vektoren bzw. Geraden; bei Geraden u, v = Richtungsvektoren.
export function winkelWeg(u, v, namen, { geraden = false, windschief = false } = {}) {
  const w = new Weg();
  const sym = geraden ? 'γ' : 'α';
  const U = geraden ? m('<mover accent="true"><mi>u</mi><mo stretchy="false">→</mo></mover>') : m(namen[0]);
  const Vn = geraden ? m('<mover accent="true"><mi>v</mi><mo stretchy="false">→</mo></mover>') : m(namen[1]);
  const uML = geraden ? '<mover accent="true"><mi>u</mi><mo stretchy="false">→</mo></mover>' : namen[0];
  const vML = geraden ? '<mover accent="true"><mi>v</mi><mo stretchy="false">→</mo></mover>' : namen[1];
  const zaehlerSym = row(uML, mo('·'), vML);

  w.schritt('Ansatz');
  if (geraden) {
    w.lehr(`Der Winkel zwischen zwei Geraden hängt nur von ihren Richtungen ab. Also rechnet man mit den Richtungsvektoren ${U} von ${m(namen[0])} und ${Vn} von ${m(namen[1])}.`);
    w.lehr(`Der Betrag im Zähler sorgt dafür, dass der kleinere der beiden Winkel herauskommt, also der Schnittwinkel mit ${m(row(mn('0°'), mo('≤'), mi('γ'), mo('≤'), mn('90°')))}.`);
  } else w.lehr('Formel aus der Wissensbox: Wir brauchen das Skalarprodukt und die beiden Beträge.');
  w.formel(row(mi('cos'), mo('('), mi(sym), mo(')'), mo('='), bruchML(geraden ? betragML(zaehlerSym) : zaehlerSym, row(betragML(uML), mo('·'), betragML(vML)))));
  if (windschief) w.hinweis(`${m(namen[0])} und ${m(namen[1])} sind windschief. Der Winkel zwischen ihnen ist dann der Winkel zwischen ihren Richtungen.`);

  w.schritt('Skalarprodukt und Beträge');
  if (geraden) w.text(m(row(uML, mo('='), spalte(u), mtext('\u00a0\u00a0und\u00a0\u00a0'), vML, mo('='), spalte(v))));
  const sk = skalarZeile(u, v), bu = betragZeile(u), bv = betragZeile(v);
  w.gleichungen([
    { links: zaehlerSym, rechts: sk.rechts },
    { links: betragML(uML), rechts: bu.rechts },
    { links: betragML(vML), rechts: bv.rechts },
  ]);
  w.lehr('Erst die drei Bausteine einzeln ausrechnen, dann einsetzen. So bleibt der Bruch übersichtlich.');

  w.schritt('Einsetzen');
  const s = sk.s, grad = geraden ? W.schnittwinkelGrad(u, v) : W.winkelGrad(u, v), exakt = genau(grad);
  const nenner = row(bu.ml, mo('·'), bv.ml);
  const cosL = row(mi('cos'), mo('('), mi(sym), mo(')'));
  const zeilen = [];
  const zaehler = geraden ? betragML(zahl(s)) : zahl(s);
  const ersteRechts = [bruchML(zaehler, nenner)];
  // bei Geraden wie in 4.1 zusammenfassen: |3|/(√14·√6) = 3/√84
  if (geraden && !s.null) {
    const wq = bu.w.rational && bv.w.rational ? zahl(bu.w.faktor.mal(bv.w.faktor)) : wurzelAus(zahl(bu.q.mal(bv.q)));
    ersteRechts.push(bruchML(zahl(s.betrag()), wq));
  }
  zeilen.push({ links: cosL, rechts: row(...ersteRechts.flatMap((t, i) => (i ? [mo('='), t] : [t]))) });
  if (s.null) {
    zeilen.push({ links: mi(sym), rechts: row(mn('90'), mo('°')) });
  } else {
    const arg = row(moDehnbar('('), ersteRechts[ersteRechts.length - 1], moDehnbar(')'));
    zeilen.push({ links: mi(sym), rechts: row(arccos, arg, mo(exakt ? '=' : '≈'), `<mn>${gradText(grad)}</mn>`, mo('°')) });
  }
  w.gleichungen(zeilen);
  if (s.null) w.lehr(`Das Skalarprodukt ist ${m(mn('0'))}, also ist ${m(row(mi('cos'), mo('('), mi(sym), mo(')'), mo('='), mn('0')))}: Die ${geraden ? 'Geraden stehen' : 'Vektoren stehen'} senkrecht aufeinander.`);
  else {
    w.hinweis(`Taschenrechner im Gradmaß (DEG), dann ${m(arccos)}.`);
    if (!geraden) w.lehr(s.negativ
      ? 'Kontrolle: Das Skalarprodukt ist negativ, also muss der Winkel stumpf sein, größer als 90°. Das stimmt.'
      : 'Kontrolle: Das Skalarprodukt ist positiv, also muss der Winkel spitz sein, kleiner als 90°. Das stimmt.');
  }
  const wert = `${s.null || exakt ? '' : 'etwa '}${gradText(grad)}°`;
  w.ergebnis(geraden
    ? `Der ${windschief ? 'Winkel zwischen' : 'Schnittwinkel von'} ${m(namen[0])} und ${m(namen[1])} beträgt ${wert}.`
    : `Der Winkel zwischen ${m(namen[0])} und ${m(namen[1])} beträgt ${wert}.`);
  return { grad, bloecke: w.bloecke };
}

// ---------- Normalenvektor zu zwei Vektoren ----------
const EINS = new Bruch(1n);
const ORD = ['erste', 'zweite'];
// Terme je Variable in eigener Spalte (n₁, n₂, n₃ untereinander)
function termeN(k) {
  let erster = true;
  return k.map((x, i) => {
    if (x.null) return '';
    const a = x.betrag(), op = erster ? (x.negativ ? mo('−') : '') : mo(x.negativ ? '−' : '+');
    erster = false;
    return row(op, a.eins ? '' : zahl(a), nML(i));
  });
}
const zeileN = (k, rand = '') => ({ links: termeN(k), rechts: mn('0'), rand });
// Faktoren, mit denen Zeile p zu Zeile t addiert wird, damit n_s wegfällt: t·mt + p·mp (wie kern/lgs.js)
function faktoren(p, t, s) {
  const f = t[s].durch(p[s]).neg();
  if (f.ganz) return { mt: null, mp: f };
  const mt = kgvGanz(t[s], p[s]).durch(t[s].betrag());
  return { mt, mp: mt.mal(t[s]).durch(p[s]).neg() };
}
const tML = mi('t');
// c·t als MathML (0, t, −t, 3/2 t); klammer: negative eingeklammert
function tTerm(c, klammer = false) {
  if (c.null) return mn('0');
  const a = c.betrag(), x = a.eins ? tML : row(zahl(a), tML);
  if (!c.negativ) return x;
  return klammer ? row(mo('('), mo('−'), x, mo(')')) : row(mo('−'), x);
}
// Zeile p nach n_s auflösen, die übrigen Koordinaten sind bekannt (wert[i]·t)
function aufloesen(w, p, s, wert) {
  const teile = [], kS = p[s];
  let rest = NULL; // Koeffizient von t der übrigen Summanden
  p.forEach((k, i) => {
    if (k.null) return;
    const erster = !teile.length, a = k.betrag();
    const op = erster ? (k.negativ ? mo('−') : '') : mo(k.negativ ? '−' : '+');
    if (i === s) { teile.push(row(op, a.eins ? '' : zahl(a), nML(i))); return; }
    rest = rest.plus(k.mal(wert[i]));
    const c = wert[i];
    const inner = a.eins ? tTerm(c, true) : c.eins ? row(zahl(a), tML) : row(zahl(a), mo('·'), tTerm(c, true));
    teile.push(row(op, inner));
  });
  const ergebnis = rest.neg().durch(kS);
  const zeilen = [{ links: row(...teile), rechts: mn('0') }];
  if (!rest.null || !kS.eins) {
    if (!kS.eins && teile.length > 1) zeilen.push({ punkt: '⇔', links: row(kS.gleich(new Bruch(-1n)) ? mo('−') : zahl(kS), nML(s)), rechts: tTerm(rest.neg()) });
    zeilen.push({ punkt: '⇔', links: nML(s), rechts: tTerm(ergebnis) });
  }
  w.gleichungen(zeilen);
  return ergebnis;
}

// kleinstes t > 0, mit dem alle Koordinaten ganzzahlig werden; negativ nur, wenn sonst alle Koordinaten negativ wären
function kleinstesT(wert) {
  const L = wert.reduce((acc, x) => acc / ggt(acc, x.n) * x.n, 1n);
  const g = wert.map((x) => x.z * (L / x.n)).reduce((a, x) => ggt(a, x), 0n) || 1n;
  const T = new Bruch(L / g);
  return wert.filter((x) => !x.null).every((x) => x.negativ) ? T.neg() : T;
}
const freiZeile = (j) => ({ links: nML(j), rechts: row(tML, mo(','), '<mspace width="0.6em"/>', tML, mo('≠'), mn('0')) });
// Nach Wahl der freien Koordinate f (= t) erst Zeile q, dann Zeile p auflösen
function aufloesenAlles(w, p, q, f) {
  const wert = [null, null, null];
  const Q = [0, 1, 2].filter((i) => !q[i].null);
  if (Q.length === 2) {
    const k = Q.find((i) => i !== f);
    wert[f] = EINS;
    w.lehr(`Zwei Gleichungen, drei Unbekannte: Eine Unbekannte bleibt frei. Wir nennen sie ${m(tML)}.`);
    w.gleichungen([freiZeile(f)]);
    wert[k] = aufloesen(w, q, k, wert);
  } else {
    const [k] = Q;
    wert[k] = NULL;
    w.gleichungen(q[k].eins ? [{ links: nML(k), rechts: mn('0') }] : [{ links: row(zahl(q[k]), nML(k)), rechts: mn('0') }, { punkt: '⇔', links: nML(k), rechts: mn('0') }]);
    wert[f] = EINS;
    w.lehr(p[f].null
      ? `${m(nML(f))} kommt in keiner Gleichung vor. Diese Koordinate ist frei, wir nennen sie ${m(tML)}.`
      : `Zwei Gleichungen, drei Unbekannte: Eine Unbekannte bleibt frei. Wir nennen sie ${m(tML)}.`);
    w.gleichungen([freiZeile(f)]);
  }
  const s = [0, 1, 2].find((i) => wert[i] === null && !p[i].null);
  if (s !== undefined) wert[s] = aufloesen(w, p, s, wert);
  return wert.map((x) => x ?? NULL);
}

// Rechnet einen Normalenvektor wie Beispiel 2.1 und schreibt den Weg. null, wenn u und v kollinear sind.
export function normaleWeg(u, v, namen = null) {
  if (u.length !== 3 || W.istNull(W.kreuz(u, v))) return null;
  const w = new Weg();
  const A = namen ? m(namen[0]) : m(spalte(u)), B = namen ? m(namen[1]) : m(spalte(v));
  const aML = namen ? namen[0] : spalte(u), bML = namen ? namen[1] : spalte(v);
  const N = m(nVek);

  w.schritt('Ansatz');
  w.lehr(`Gesucht ist ein Vektor ${m(row(nVek, mo('≠'), nullVek))} mit ${m(row(nVek, mo('·'), aML, mo('='), mn('0')))} und ${m(row(nVek, mo('·'), bML, mo('='), mn('0')))}. Das sind zwei Gleichungen für die drei Koordinaten von ${N}.`);
  w.formel(row(nVek, mo('⊥'), aML, mtext('\u00a0und\u00a0'), nVek, mo('⊥'), bML, mo('⇔'), nVek, mo('·'), aML, mo('='), mn('0'), mtext('\u00a0und\u00a0'), nVek, mo('·'), bML, mo('='), mn('0')));

  w.schritt('Gleichungssystem');
  w.lehr(`${m(nML(0))}, ${m(nML(1))}, ${m(nML(2))} sind die Koordinaten von ${N}. Die beiden Zeilen sind ${m(row(nVek, mo('·'), aML, mo('='), mn('0')))} und ${m(row(nVek, mo('·'), bML, mo('='), mn('0')))}.`);
  let r = [u, v];
  const f = r.map((k) => { const L = k.reduce((acc, x) => acc / ggt(acc, x.n) * x.n, 1n); return L === 1n ? null : new Bruch(L); });
  if (f.some(Boolean)) {
    w.hinweis('Brüche beseitigen:');
    w.gleichungen(r.map((k, i) => zeileN(k, f[i] ? randMal(f[i]) : '')));
    r = r.map((k, i) => (f[i] ? k.map((x) => x.mal(f[i])) : k));
  }
  let best = null;
  for (const pi of [0, 1]) for (let s = 0; s < 3; s++) {
    const p = r[pi], t = r[1 - pi];
    if (p[s].null || t[s].null) continue;
    const { mt, mp } = faktoren(p, t, s);
    const kosten = Math.abs(mp.zahl()) + (mt ? 10 + mt.zahl() : 0) + s * 0.01 + pi * 0.001;
    if (!best || kosten < best.kosten) best = { pi, s, mt, mp, kosten };
  }
  let p, q;
  if (best) {
    const { pi, s, mt, mp } = best;
    p = r[pi];
    const t = r[1 - pi];
    q = t.map((x, i) => x.mal(mt || EINS).plus(p[i].mal(mp)));
    w.gleichungen(r.map((k, i) => zeileN(k, i === pi ? randMal(mp) : mt ? randMal(mt) : '')), { von: pi, nach: 1 - pi });
    w.gleichungen([zeileN(q)]);
    const uebrig = [0, 1, 2].filter((i) => !q[i].null).map((i) => m(nML(i)));
    const ziel = `Damit ${m(nML(s))} wegfällt, das ${m(zahl(mp))}-Fache der ${ORD[pi]}n Zeile zur ${ORD[1 - pi]}n addieren${mt ? ` (die ${ORD[1 - pi]} Zeile vorher mit ${m(zahl(mt))} malnehmen)` : ''}.`;
    const gegen = !mt && mp.eins ? `Vor ${m(nML(s))} stehen die Gegenzahlen ${m(zahl(p[s]))} und ${m(zahl(t[s]))}. Darum die ${ORD[pi]} Zeile zur ${ORD[1 - pi]}n addieren.` : ziel;
    w.lehr(`${gegen} Die neue Zeile enthält nur noch ${uebrig.join(' und ')}.`);
  } else {
    // keine Koordinate kommt in beiden Zeilen vor: jede Zeile für sich auflösen, die kürzere zuerst
    const n0 = r.map((k) => k.filter((x) => !x.null).length);
    [p, q] = n0[0] < n0[1] ? [r[1], r[0]] : [r[0], r[1]];
    w.gleichungen(r.map((k) => zeileN(k)));
    w.lehr('Keine Koordinate kommt in beiden Zeilen vor. Darum kann man jede Zeile für sich auflösen.');
  }

  // Welche Koordinate frei wird, entscheidet die kleinste Zahl t (möglichst wenig Brüche); bei Gleichstand die hintere
  // wie in Beispiel 2.1 (n₃ = t). Gesucht wird mit einem Probeweg, gezeigt wird nur der gewählte.
  const Q = [0, 1, 2].filter((i) => !q[i].null);
  const kandidaten = Q.length === 2 ? Q : (() => {
    const offen = [0, 1, 2].filter((i) => i !== Q[0]);
    const ohne = offen.filter((i) => p[i].null);
    return ohne.length ? ohne : offen;
  })();
  const bewertet = kandidaten.map((f) => { const wert = aufloesenAlles(new Weg(), p, q, f); return { f, wert, T: kleinstesT(wert) }; });
  const wahl = bewertet.reduce((b, x) => (x.T.zahl() < b.T.zahl() || (x.T.zahl() === b.T.zahl() && x.f > b.f) ? x : b));
  w.schritt('Auflösen');
  const wert = aufloesenAlles(w, p, q, wahl.f);

  w.schritt('Einen Normalenvektor wählen');
  const T = kleinstesT(wert);
  const n = wert.map((x) => x.mal(T));
  const zeilen = [{ links: nVek, rechts: row(spalte(wert.map((c) => tTerm(c))), ...(wert.every((c) => c.null || c.eins) ? [] : [mo('='), tML, mo('·'), spalte(wert)])) }];
  zeilen.push({ punkt: m(row(tML, mo('='), zahl(T))) + ':', links: nVek, rechts: spalte(n) });
  w.gleichungen(zeilen);
  w.lehr(`Jedes ${m(row(tML, mo('≠'), mn('0')))} liefert einen Normalenvektor. Gefragt ist nur einer: ${T.eins ? `Mit ${m(row(tML, mo('='), mn('1')))} sind alle Koordinaten schon ganzzahlig.` : `Mit ${m(row(tML, mo('='), zahl(T)))} werden alle Koordinaten ganzzahlig.`}`);

  w.schritt('Probe');
  const probe = (x, nameML) => {
    const prod = n.map((c, i) => c.mal(x[i]));
    const teile = [summe(prod.map((c) => [c, null]))];
    if (prod.filter((c) => !c.null).length > 1) teile.push(mn('0'));
    return { links: row(nVek, mo('·'), nameML), rechts: row(...teile.flatMap((t, i) => (i ? [mo('='), t] : [t]))), rand: mtext('w. A.') };
  };
  const p1 = probe(u, aML), p2 = probe(v, bML);
  w.gleichungen([{ punkt: 'Ⓟ', ...p1 }, p2]);
  w.lehr('Probe: Beide Skalarprodukte müssen 0 sein.');

  w.ergebnis(`Der Vektor ${m(row(nVek, mo('='), spalte(n)))} ist zu ${A} und zu ${B} orthogonal.`);
  return { n, t: T, bloecke: w.bloecke };
}

// ---------- Bild (Stufe 2, Andreas 16.12.2026) ----------
// Winkel im 3D-Bild wie im Wissenskasten: beide Pfeile vom gemeinsamen Anfangspunkt, Winkelbogen als getönter
// Sektor mit Beschriftung; bei 90° ein Rechter-Winkel-Zeichen. Zahlen statt Brüche (nur zum Zeichnen).
// u, v: Zahlen-Arrays (3D); von: Anfangspunkt; pfeile: [{ name, farbe }] oder null (bei Geraden keine Pfeile);
// r: Radius des Bogens; text: Beschriftung, z. B. „α ≈ 99,3°“.
export function winkelBild({ u, v, von = [0, 0, 0], pfeile = null, farbe, r = null, text = '' }) {
  const len = (a) => Math.hypot(...a), mal = (k, a) => a.map((x) => k * x), plus = (a, b) => a.map((x, i) => x + b[i]);
  const lu = len(u), lv = len(v);
  if (lu < 1e-9 || lv < 1e-9) return [];
  const eu = mal(1 / lu, u), ev = mal(1 / lv, v);
  const c = Math.max(-1, Math.min(1, eu.reduce((s, x, i) => s + x * ev[i], 0)));
  const alpha = Math.acos(c);
  const aus = [];
  if (pfeile) pfeile.forEach((p, i) => aus.push({ art: 'vektor', von, v: i ? v : u, name: p.name, farbe: p.farbe }));
  const rad = r ?? 0.3 * Math.min(lu, lv);
  // Richtung senkrecht zu eu in der Ebene von u und v
  let w = plus(ev, mal(-c, eu));
  if (len(w) < 1e-9) { // parallel oder antiparallel: irgendeine Senkrechte
    w = Math.abs(eu[0]) < 0.9 ? [0, -eu[2], eu[1]] : [-eu[1], eu[0], 0];
    w = [eu[1] * w[2] - eu[2] * w[1], eu[2] * w[0] - eu[0] * w[2], eu[0] * w[1] - eu[1] * w[0]];
  }
  w = mal(1 / len(w), w);
  const richtung = (phi) => plus(mal(Math.cos(phi), eu), mal(Math.sin(phi), w));
  if (alpha < 1e-6) return aus;
  if (Math.abs(alpha - Math.PI / 2) < 1e-9) {
    const q = 0.75 * rad, A = plus(von, mal(q, eu)), B = plus(von, mal(q, ev)), D = plus(A, mal(q, ev));
    aus.push({ art: 'vieleck', punkte: [von, A, D, B], farbe, frei: true });
    aus.push({ art: 'punkt', p: plus(von, plus(mal(q / 2, eu), mal(q / 2, ev))), farbe, klein: true, frei: true });
  } else {
    const n = Math.max(8, Math.ceil(alpha / 0.1));
    aus.push({ art: 'vieleck', punkte: [von, ...Array.from({ length: n + 1 }, (_, k) => plus(von, mal(rad, richtung((alpha * k) / n))))], farbe, frei: true });
  }
  if (text) aus.push({ art: 'etikett', p: plus(von, mal(rad * 1.45, richtung(alpha / 2))), name: text, farbe, frei: true });
  return aus;
}
