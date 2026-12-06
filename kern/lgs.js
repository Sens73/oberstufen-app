// Lineares Gleichungssystem mit dokumentiertem Additionsverfahren, exakt mit Brüchen, in der Form
// der Musterlösungen (Baustein loesungsdokumentation, C10): keine Zeilennummern, Variablen in Spalten,
// Randoperation „| · (−1)“ an der Zeile, Pfeil mit „+“ zur Zielzeile, Ergebnis unterstrichen,
// rückwärts einsetzen. Überbestimmt: zwei Zeilen lösen (Punkt am Rand), an der übrigen die Probe (Ⓟ).
// zeilen: [{ k: [Bruch…], c: Bruch }] für Σ k·var = c, vars: ['r', 's', …]
// Liefert { art: 'eindeutig' | 'unendlich' | 'keine', werte?: { r: Bruch, … }, frei? }.
import { Bruch, NULL, kgvGanz } from './bruch.js';
import { math, row, mi, mo, mn, mtext, zahl } from './mathml.js';

const m = (x) => math(x);

// Terme je Variable in eigener Spalte; leere Spalte, wo die Variable fehlt
export function termeML(k, vars) {
  let erster = true;
  const t = k.map((x, i) => {
    if (x.null) return '';
    const a = x.betrag();
    const op = erster ? (x.negativ ? mo('−') : '') : mo(x.negativ ? '−' : '+');
    erster = false;
    return row(op, a.eins ? '' : zahl(a), mi(vars[i]));
  });
  if (erster) t[t.length - 1] = mn('0');
  return t;
}
export const zeileML = (z, vars, extra = {}) => ({ links: termeML(z.k, vars), rechts: zahl(z.c), ...extra });
const duenn = '<mspace width="0.2em"/>';
const mal = (f) => row(mo('|'), duenn, mo('·'), zahl(f, true));
const durch = (f) => row(mo('|'), duenn, mo(':'), zahl(f, true));
export { mal as randMal, durch as randDurch };
const aussage = (ok) => mtext(ok ? 'w. A.' : 'f. A.');

function ganzzahlig(z) {
  const g = (a, b) => (b ? g(b, a % b) : a);
  const n = [...z.k, z.c].reduce((acc, x) => acc / g(acc, x.n) * x.n, 1n);
  if (n === 1n) return { z, faktor: null };
  const f = new Bruch(n);
  return { z: { ...z, k: z.k.map((x) => x.mal(f)), c: z.c.mal(f) }, faktor: f };
}

function rang(zeilen, aktiv) {
  const M = zeilen.map((z) => aktiv.map((i) => z.k[i]));
  let r = 0;
  for (let s = 0; s < aktiv.length && r < M.length; s++) {
    const p = M.findIndex((x, i) => i >= r && !x[s].null);
    if (p < 0) continue;
    [M[r], M[p]] = [M[p], M[r]];
    for (let i = r + 1; i < M.length; i++) {
      const f = M[i][s].durch(M[r][s]);
      M[i] = M[i].map((x, j) => x.minus(f.mal(M[r][j])));
    }
    r++;
  }
  return r;
}

// Faktoren, mit denen p zu t addiert wird, damit Variable s wegfällt: t·mt + p·mp
function faktoren(p, t, s) {
  const f = t.k[s].durch(p.k[s]).neg();
  if (f.ganz) return { mt: null, mp: f };
  const L = kgvGanz(t.k[s], p.k[s]);
  const mt = L.durch(t.k[s].betrag());
  return { mt, mp: mt.mal(t.k[s]).durch(p.k[s]).neg() };
}

// Wahl von Pivotzeile und Variable: kleiner Koeffizient, ganzzahlige und kleine Faktoren
function wahl(R, aktiv) {
  let best = null;
  for (const p of R) for (const s of aktiv) {
    if (p.k[s].null) continue;
    let kosten = p.k[s].betrag().zahl() + aktiv.filter((i) => !p.k[i].null).length * 0.1;
    for (const t of R) {
      if (t === p || t.k[s].null) continue;
      const { mt, mp } = faktoren(p, t, s);
      kosten += Math.abs(mp.zahl()) + (mt ? 10 + mt.zahl() : 0);
    }
    if (!best || kosten < best.kosten - 1e-9) best = { p, s, kosten };
  }
  return best;
}

const kombiniere = (p, t, mt, mp) => {
  const a = mt || new Bruch(1n);
  return { k: t.k.map((x, i) => x.mal(a).plus(p.k[i].mal(mp))), c: t.c.mal(a).plus(p.c.mal(mp)) };
};

// Bekannte Werte einsetzen: a·s + b·(wert) …
function einsetzenML(z, s, vars, werte) {
  const teile = [];
  z.k.forEach((k, i) => {
    if (k.null) return;
    const erster = teile.length === 0;
    const op = erster ? (k.negativ ? mo('−') : '') : mo(k.negativ ? '−' : '+');
    const a = k.betrag();
    if (i === s) teile.push(row(op, a.eins ? '' : zahl(a), mi(vars[i])));
    else teile.push(row(op, a.eins ? '' : row(zahl(a), mo('·')), zahl(werte[vars[i]], !(erster && !k.negativ && a.eins))));
  });
  return teile.length ? row(...teile) : mn('0');
}

// Zeile z nach Variable s auflösen (übrige Variablen bekannt): Rechenzeilen mit ⇔, Ergebnis unterstrichen
function aufloesen(w, z, s, vars, werte, erstePunkt = '') {
  const andere = z.k.some((k, i) => i !== s && !k.null);
  let rest = z.c;
  z.k.forEach((k, i) => { if (i !== s && !k.null) rest = rest.minus(k.mal(werte[vars[i]])); });
  const wert = rest.durch(z.k[s]);
  const kS = z.k[s].eins ? mi(vars[s]) : row(z.k[s].gleich(new Bruch(-1n)) ? mo('−') : zahl(z.k[s]), mi(vars[s]));
  const zeilen = [];
  if (andere) zeilen.push({ punkt: erstePunkt, links: einsetzenML(z, s, vars, werte), rechts: zahl(z.c) });
  if (andere || !z.k[s].eins) zeilen.push({ punkt: andere ? '⇔' : erstePunkt, links: kS, rechts: zahl(rest), rand: z.k[s].eins ? '' : durch(z.k[s]), unter: z.k[s].eins });
  if (!z.k[s].eins) zeilen.push({ punkt: '⇔', links: mi(vars[s]), rechts: zahl(wert), unter: true });
  if (!zeilen.length) zeilen.push({ punkt: erstePunkt, links: mi(vars[s]), rechts: zahl(wert), unter: true });
  w.gleichungen(zeilen);
  return wert;
}

// Probe an einer Zeile mit allen Werten: „P: a·(x) + b·(y) = c w. A.“
function probe(w, z, vars, werte) {
  let summe = NULL;
  const teile = [];
  z.k.forEach((k, i) => {
    if (k.null) return;
    summe = summe.plus(k.mal(werte[vars[i]]));
    const erster = teile.length === 0;
    const a = k.betrag();
    const allein = erster && !k.negativ && a.eins; // erster Summand ohne Vorzeichen und Faktor: keine Klammer
    teile.push(row(erster ? (k.negativ ? mo('−') : '') : mo(k.negativ ? '−' : '+'), a.eins ? '' : row(zahl(a), mo('·')), zahl(werte[vars[i]], !allein)));
  });
  const ok = summe.gleich(z.c);
  w.gleichungen([{ punkt: 'P:', links: teile.length ? row(...teile) : mn('0'), rechts: zahl(z.c), rand: aussage(ok) }]);
  return ok;
}

// Eine Stufe des Additionsverfahrens. R: Zeilen, aktiv: Indizes der noch vorhandenen Variablen,
// anzeige: Zeilen für den ersten Block (Standard: R), mit Punkt am Rand.
function stufe(w, R, aktiv, vars, anzeige = null) {
  const eigen = !anzeige;
  anzeige = anzeige || R.map((z) => ({ z }));
  // Zeilen ohne Variable: 0 = c
  const leer = R.filter((z) => aktiv.every((i) => z.k[i].null));
  if (leer.length) {
    const falsch = leer.find((z) => !z.c.null);
    w.gleichungen(leer.map((z) => ({ links: mn('0'), rechts: zahl(z.c), rand: aussage(z.c.null) })));
    if (falsch) { w.text('Falsche Aussage: Das Gleichungssystem hat keine Lösung.'); return { art: 'keine' }; }
    R = R.filter((z) => !leer.includes(z));
    anzeige = anzeige.filter((a) => !leer.includes(a.z));
  }
  if (!R.length) {
    if (!aktiv.length) return { art: 'eindeutig', werte: {} };
    w.text(`Für ${aktiv.map((i) => vars[i]).join(', ')} kann man jede Zahl waehlen. Das Gleichungssystem hat unendlich viele Lösungen.`);
    return { art: 'unendlich', frei: aktiv.map((i) => vars[i]) };
  }
  const { p, s } = wahl(R, aktiv);
  if (eigen) anzeige = [p, ...R.filter((z) => z !== p)].map((z) => ({ z })); // Pivotzeile oben, Pfeil nach unten
  const ziele = R.filter((t) => t !== p && !t.k[s].null);
  if (aktiv.length === 1 || !ziele.length && R.length === 1) {
    // nur noch eine Variable in p (bzw. eine Zeile): auflösen, übrige Zeilen prüfen
    const nurS = aktiv.every((i) => i === s || p.k[i].null);
    if (nurS) {
      const werte = {};
      if (anzeige.length > 1 && anzeige.some((a) => a.punkt)) w.gleichungen(anzeige.map(({ z, punkt }) => zeileML(z, vars, { punkt })));
      if (aktiv.length === 1) {
        werte[vars[s]] = aufloesen(w, p, s, vars, {});
        const ok = R.filter((z) => z !== p).every((z) => probe(w, z, vars, werte));
        if (!ok) { w.text('Die Probe ergibt eine falsche Aussage: Das Gleichungssystem hat keine Lösung.'); return { art: 'keine' }; }
        return { art: 'eindeutig', werte };
      }
      werte[vars[s]] = aufloesen(w, p, s, vars, {});
      const weiter = stufe(w, R.filter((z) => z !== p).map((z) => ({ k: z.k.map((x, i) => (i === s ? NULL : x)), c: z.c.minus(z.k[s].mal(werte[vars[s]])) })), aktiv.filter((i) => i !== s), vars);
      return weiter.art === 'keine' ? weiter : { ...weiter, werte: { ...(weiter.werte || {}), ...werte } };
    }
  }
  const neu = [];
  if (!ziele.length) w.gleichungen(anzeige.map(({ z, punkt }) => zeileML(z, vars, { punkt })));
  ziele.forEach((t, nr) => {
    const { mt, mp } = faktoren(p, t, s);
    const zeilen = nr === 0 ? anzeige : [{ z: p }, { z: t }];
    const block = zeilen.map(({ z, punkt }) => zeileML(z, vars, { punkt, rand: z === p ? mal(mp) : z === t && mt ? mal(mt) : '' }));
    w.gleichungen(block, { von: zeilen.findIndex((a) => a.z === p), nach: zeilen.findIndex((a) => a.z === t) });
    neu.push(kombiniere(p, t, mt, mp));
  });
  const rest = [...R.filter((z) => z !== p && !ziele.includes(z)), ...neu];
  const unter = stufe(w, rest, aktiv.filter((i) => i !== s), vars);
  if (unter.art !== 'eindeutig') return unter;
  const werte = { ...unter.werte };
  werte[vars[s]] = aufloesen(w, p, s, vars, werte);
  return { art: 'eindeutig', werte };
}

export function loeseLGS(w, zeilen0, vars) {
  const geordnet = zeilen0.map((z) => ganzzahlig(z));
  if (geordnet.some((x) => x.faktor)) {
    w.hinweis('Brüche beseitigen:');
    w.gleichungen(zeilen0.map((z, i) => zeileML(z, vars, { rand: geordnet[i].faktor ? mal(geordnet[i].faktor) : '' })));
  }
  const zeilen = geordnet.map((x) => x.z);
  const alle = vars.map((_, i) => i);
  const n = vars.length;
  let l;
  if (zeilen.length > n && rang(zeilen, alle) === n) {
    // überbestimmt: n Zeilen mit eindeutiger Lösung waehlen (günstigste zuerst), die übrigen zur Probe
    const auswahlen = [];
    const waehle = (ab, gew) => {
      if (gew.length === n) { if (rang(gew, alle) === n) auswahlen.push(gew); return; }
      for (let i = ab; i < zeilen.length; i++) waehle(i + 1, [...gew, zeilen[i]]);
    };
    waehle(0, []);
    const A = auswahlen.reduce((b, a) => (wahl(a, alle).kosten < wahl(b, alle).kosten - 1e-9 ? a : b));
    const anzeige = zeilen.map((z) => ({ z, punkt: A.includes(z) ? '·' : 'Ⓟ' }));
    l = stufe(w, A, alle, vars, anzeige);
    if (l.art === 'eindeutig') {
      const ok = zeilen.filter((z) => !A.includes(z)).every((z) => probe(w, z, vars, l.werte));
      if (!ok) { w.text('Die Probe ergibt eine falsche Aussage: Das Gleichungssystem hat keine Lösung.'); return { art: 'keine' }; }
    }
  } else l = stufe(w, zeilen, alle, vars, zeilen.map((z) => ({ z })));
  if (l.art === 'eindeutig') w.text(`Das Gleichungssystem hat genau eine Lösung: ${vars.map((v) => m(row(mi(v), mo('='), zahl(l.werte[v])))).join(', ')}.`);
  return l;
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
