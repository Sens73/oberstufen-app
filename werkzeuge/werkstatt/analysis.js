// Werkstatt, Bausteine jenseits der Vektoren: Funktion (auch Schar und abschnittsweise), Gleichung (auch Systeme),
// Funktionswert, Grenzwert. Gerechnet wird mit dem Termkern (kern/term.js), exakt, wo es geht.
//
// Grundsatz für Gleichungen: Die Werkstatt löst nach dem auf, was noch nicht festgelegt ist.
//   1. Kommt eine Variable vor (x, y, z, x1 …), ist sie die Unbekannte (f′(x) = 0, LGS in x1, x2, x3).
//   2. Sonst sind die noch nicht festgelegten Buchstaben die Unbekannten (f(1) = 2 im Ansatz ax³ + bx² + cx + d).
//   3. Sonst die Regler (f_t(1) = 0 → t = …); der Regler selbst bleibt, wie er ist.
//   4. Ohne Buchstaben ist die Gleichung eine Aussage (wahr oder falsch).
// Gleichungen mit gemeinsamen Unbekannten bilden ein Gleichungssystem, sobald eine davon mehr als eine Unbekannte hat.
import { Bruch, NULL } from '../../kern/bruch.js';
import {
  Summe, lies, rechne, ableiten, einsetzen, wertZahl, polynomIn, linearIn, polynomNullstellen,
  baumNamen, baumAufrufe, einfacherBruch, summeGiac, giacLesen,
} from '../../kern/term.js';
import { ergebnis as giacErgebnis, status as giacStatus } from '../../rechenwerk/rechenwerk.js';

// Befehle an Giac, deren Antwort noch fehlt (sammelt loesen; die Werkstatt fordert sie an)
let ANFRAGEN = [];
// Giac fragen: liefert die Antwort (Text) oder undefined und merkt die Frage vor
function giac(befehl) {
  const r = giacErgebnis(befehl);
  if (r === undefined && !ANFRAGEN.includes(befehl)) ANFRAGEN.push(befehl);
  return r;
}
// sichere Namen für Giac (i ist dort die imaginäre Einheit, e die Eulersche Zahl)
function giacNamen(summen, extra = []) {
  const n = new Set(extra); for (const s of summen) s.namen(n);
  const hin = new Map(), zur = new Map(); let k = 0;
  for (const x of n) { const g = `zz${k++}`; hin.set(x, g); zur.set(g, x); }
  return { hin, zur };
}
import { loeseLinear } from '../../kern/lgs.js';

export const VARIABLE = /^[xyz]\d?$/;
const FUNKTIONSNAMEN = ['f', 'g', 'h', 'k', 'p', 'q', 'u', 'v', 'w'];

export const kontextAus = (U) => ({ funktion: (n) => { const o = U.get(n); return o && o.art === 'funktion' ? { index: o.schar } : null; } });

// ---------------------------------------------------------------- Bedingungen „für x < 1“
const REL = { '<': '<', '<=': '≤', '≤': '≤', '=<': '≤', '>': '>', '>=': '≥', '≥': '≥', '=>': '≥' };
function liesBedingung(text, v) {
  const s = String(text).replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/^\(|\)$/g, '').replace(/[.,]$/, '');
  const zahl0 = (t) => { const r = rechne(lies(t)); const k = r.konst; if (k === null) throw new Error(`In der Bedingung muss „${t}“ eine Zahl sein.`); return k; };
  let pm = /^(.+?)(?:≠|!=|<>|=\/=)(.+)$/.exec(s);
  if (pm && (pm[1] === v || pm[2] === v)) return { lo: null, loIncl: false, hi: null, hiIncl: false, ausser: zahl0(pm[1] === v ? pm[2] : pm[1]) };
  pm = new RegExp(`^${v}==?([^<>=]+)$`).exec(s) || new RegExp(`^([^<>=]+?)==?${v}$`).exec(s);
  if (pm) return { lo: null, loIncl: false, hi: null, hiIncl: false, nur: zahl0(pm[1]) };
  const teile = s.split(/(<=|>=|=<|=>|≤|≥|<|>)/).filter((x) => x !== '');
  if (teile.length !== 3 && teile.length !== 5) throw new Error(`Die Bedingung „${text}“ verstehe ich nicht, z. B. ${v} < 1 oder 0 ≤ ${v} ≤ 2.`);
  const zahl = (t) => { const r = rechne(lies(t)); const k = r.konst; if (k === null) throw new Error(`In der Bedingung muss „${t}“ eine Zahl sein.`); return k; };
  const b = { lo: null, loIncl: false, hi: null, hiIncl: false };
  const setze = (links, op, rechts) => {
    const o = REL[op];
    if (links === v) {
      if (o === '<' || o === '≤') { b.hi = zahl(rechts); b.hiIncl = o === '≤'; } else { b.lo = zahl(rechts); b.loIncl = o === '≥'; }
    } else if (rechts === v) {
      if (o === '<' || o === '≤') { b.lo = zahl(links); b.loIncl = o === '≤'; } else { b.hi = zahl(links); b.hiIncl = o === '≥'; }
    } else throw new Error(`In der Bedingung fehlt ${v}.`);
  };
  if (teile.length === 3) setze(teile[0], teile[1], teile[2]);
  else { setze(teile[0], teile[1], teile[2]); setze(teile[2], teile[3], teile[4]); }
  return b;
}
export const inBedingung = (b, x) => !b || (b.nur ? Math.abs(x - b.nur.zahl()) < 1e-12 : b.ausser ? Math.abs(x - b.ausser.zahl()) > 1e-12 : ((b.lo === null || (b.loIncl ? x >= b.lo.zahl() - 1e-12 : x > b.lo.zahl() + 1e-12)) && (b.hi === null || (b.hiIncl ? x <= b.hi.zahl() + 1e-12 : x < b.hi.zahl() - 1e-12))));
const komplement = (b) => {
  if (b.nur) return { lo: null, loIncl: false, hi: null, hiIncl: false, ausser: b.nur };
  if (b.ausser) return { lo: null, loIncl: false, hi: null, hiIncl: false, nur: b.ausser };
  if (b.lo === null && b.hi !== null) return { lo: b.hi, loIncl: !b.hiIncl, hi: null, hiIncl: false };
  if (b.hi === null && b.lo !== null) return { lo: null, loIncl: false, hi: b.lo, hiIncl: !b.loIncl };
  throw new Error('„sonst“ geht nur, wenn die andere Bedingung eine Halbgerade ist, z. B. x < 1.');
};

// ---------------------------------------------------------------- Funktion
// Kopf: f(x) = …, f_t(x) = …, ft(x) = …; y = … und Terme mit x ohne Namen werden zu f(x) = …
const KOPF = /^\s*([a-z])(?:_\s*\{?\s*([a-z])\s*\}?|([a-z])(?=\s*\())?\s*\(\s*([a-z])\s*\)\s*:?=\s*(.+)$/;
export function istFunktionszeile(z) { const m = KOPF.exec(z); return (m && !(m[3] && m[1] + m[3] === 'ln')) || /^\s*y\s*=\s*.*x/.test(z); }

export function liesFunktion(zeile, U) {
  let z = String(zeile).trim();
  let umdeutung = null;
  let m = KOPF.exec(z);
  if (!m) {
    const y = /^\s*y\s*=\s*(.+)$/.exec(z);
    const rest = y ? y[1] : z;
    const name = FUNKTIONSNAMEN.find((n) => !U.has(n)) || 'f';
    umdeutung = `${name}(x) = ${rest.trim()}`;
    m = KOPF.exec(umdeutung);
  }
  const [, name, i1, i2, v, rest] = m;
  const index = i1 || i2 || null;
  if (index === v) throw new Error(`Der Scharparameter und die Variable heißen beide ${v}.`);
  const kontext = kontextAus(U);
  // Stücke: „x² für x < 1; 2x − 1 für x ≥ 1“, „…, wenn x < 1“, „… sonst“
  const roh = rest.split(/\s*;\s*|\s*\n\s*/).filter((t) => t.trim());
  const stuecke = [];
  for (const teil of roh) {
    let term = teil, bed = null, sonst = false, bm;
    if ((bm = /^(.*?)\s*,?\s*(?:für|fuer|wenn|falls|if)\s+(.+)$/i.exec(teil))) { term = bm[1]; bed = bm[2]; }
    else if ((bm = /^(.*?)\s*,?\s*(?:sonst|otherwise|else)$/i.exec(teil))) { term = bm[1]; sonst = true; }
    else if ((bm = /^(.*?)\s*,\s*([^,]*[<>≤≥][^,]*)$/.exec(teil))) { term = bm[1]; bed = bm[2]; }
    const baum = lies(term.replace(/,$/, ''), kontext);
    stuecke.push({ baum, bed: bed ? liesBedingung(bed, v) : null, sonst, text: term.trim() });
  }
  if (!stuecke.length) throw new Error('Rechts vom Gleichheitszeichen fehlt der Funktionsterm.');
  if (stuecke.length > 1 || stuecke[0].bed || stuecke[0].sonst) {
    stuecke.forEach((s, k) => {
      if (s.sonst) {
        const andere = stuecke.filter((t) => t !== s && t.bed);
        if (andere.length !== 1) throw new Error('„sonst“ geht nur bei zwei Teilen.');
        s.bed = komplement(andere[0].bed);
      }
      if (!s.bed && stuecke.length > 1) throw new Error(`Beim ${k + 1}. Teil fehlt die Bedingung, z. B. „für ${v} < 1“.`);
    });
  }
  // Namen prüfen
  const namen = new Set();
  for (const s of stuecke) baumNamen(s.baum, namen);
  for (const s of stuecke) for (const a of baumAufrufe(s.baum)) if (a.f === name) throw new Error(`${name} kann sich nicht selbst enthalten.`);
  namen.delete(v);
  const freie = [];
  for (const n of namen) {
    if (n === index) continue;
    const o = U.get(n);
    if (o && o.art !== 'zahl') throw new Error(`${n} ist ${o.art === 'vektor' ? 'ein Vektor' : o.art === 'punkt' ? 'ein Punkt' : 'schon vergeben'}; im Funktionsterm geht hier nur eine Zahl.`);
    if (!o) freie.push(n);
  }
  if (index && !U.has(index)) { const e = new Error(`„${index}“ ist noch nicht festgelegt.`); e.fehlt = index; throw e; }
  if (index && U.get(index).art !== 'zahl') throw new Error(`${index} ist schon vergeben; der Scharparameter muss ein neuer Buchstabe sein.`);
  // Ein einziger freier Buchstabe ohne Index ist ein Scharparameter: f(x) = x² + t → f_t(x)
  if (!index && freie.length === 1 && !umdeutung) umdeutung = `${name}_${freie[0]}(${v}) = ${rest.trim()}`;
  else if (!index && freie.length === 1 && umdeutung) umdeutung = umdeutung.replace(/^([a-z])\(/, `$1_${freie[0]}(`);
  const aufruf = rohAufruf(U);
  for (const s of stuecke) s.summe = rechne(s.baum, aufruf);
  return { art: 'funktion', name, schar: index, variable: v, stuecke, freie, umdeutung, text: rest.trim() };
}

// Aufrufe anderer Funktionen ohne Einsetzen (für Definitionen)
const rohAufruf = (U) => (knoten, arg) => aufrufWert(U.get(knoten.f), knoten, arg, new Map(), null);

// Wert eines Aufrufs f_index^(striche)(arg) als Summe. werte: Name → Summe (bestimmte Buchstaben, Regler)
// wahl: Map Funktionsname → Stücknummer (für abschnittsweise Funktionen mit symbolischem Argument)
export function aufrufWert(f, knoten, arg, werte, wahl) {
  if (!f || f.art !== 'funktion') throw new Error(`${knoten.f} ist keine Funktion.`);
  const ersetze = new Map(werte);
  if (knoten.index && f.schar && knoten.index !== f.schar) {
    ersetze.set(f.schar, /^[-\d.]+$/.test(knoten.index) ? rechne(lies(knoten.index)) : (werte.get(knoten.index) || Summe.var(knoten.index)));
  }
  const term = (s) => {
    let t = s.summe;
    for (let i = 0; i < knoten.striche; i++) t = ableiten(t, f.variable);
    return einsetzen(einsetzen(t, ersetze), new Map([[f.variable, arg]]));
  };
  if (f.stuecke.length === 1 && !f.stuecke[0].bed) return term(f.stuecke[0]);
  // abschnittsweise: feste Stelle → Stück nach dem Wert, sonst die vorgegebene Stückwahl
  const k = einsetzen(arg, ersetze).konst;
  if (k === null && wahl && wahl.has(f.name)) return term(f.stuecke[wahl.get(f.name)]);
  if (k === null) { const e = new Error('abschnittsweise'); e.stueckweise = f.name; throw e; }
  const x = k.zahl();
  const drin = f.stuecke.map((s, i) => (inBedingung(s.bed, x) ? i : -1)).filter((i) => i >= 0);
  if (!drin.length) throw new Error(`${f.name}(${k.text().replace('−', '-')}) ist nicht definiert.`);
  if (knoten.striche) {
    // an einer Übergangsstelle: links und rechts vergleichen
    const nahe = (s) => inBedingung(s.bed, x - 1e-9) || inBedingung(s.bed, x + 1e-9);
    const rand = f.stuecke.map((s, i) => i).filter((i) => nahe(f.stuecke[i]) && (!inBedingung(f.stuecke[i].bed, x - 1e-9) || !inBedingung(f.stuecke[i].bed, x + 1e-9)));
    if (rand.length === 2) {
      const w = rand.map((i) => term(f.stuecke[i]));
      const glatt = rand.map((i) => einsetzen(einsetzen(f.stuecke[i].summe, ersetze), new Map([[f.variable, arg]])));
      if (!w[0].gleich(w[1]) || !glatt[0].gleich(glatt[1])) throw new Error(`${f.name} ist an der Stelle ${k.text()} nicht differenzierbar.`);
      return w[0];
    }
  }
  return term(f.stuecke[drin[0]]);
}

// ---------------------------------------------------------------- Gleichung (Zahlen und Terme)
export function liesGleichung(links, rechts, U) {
  const kontext = kontextAus(U);
  const L = lies(links, kontext), R = lies(rechts, kontext);
  const namen = baumNamen(L, baumNamen(R));
  for (const a of [...baumAufrufe(L), ...baumAufrufe(R)]) if (!U.get(a.f) || U.get(a.f).art !== 'funktion') throw new Error(`${a.f} ist keine Funktion.`);
  const variablen = [], offen = [];
  for (const n of namen) {
    const o = U.get(n);
    if (o && o.art !== 'zahl') throw new Error(`${n} ist ${o.art === 'vektor' ? 'ein Vektor' : o.art === 'punkt' ? 'ein Punkt' : 'schon vergeben'}.`);
    if (!o && VARIABLE.test(n)) variablen.push(n);
    else if (!o) offen.push(n);
  }
  if (variablen.length && offen.length) { const e = new Error(`„${offen[0]}“ ist noch nicht festgelegt.`); e.fehlt = offen[0]; throw e; }
  variablen.sort();
  return { art: 'gleichung', typ: 'term', L, R, variablen };
}

// Funktionswert oder Term ohne Variable: f(2), f′(1), f(2) − g(2)
export function liesWert(text, U) {
  const B = lies(text, kontextAus(U));
  const namen = [...baumNamen(B)].filter((n) => !U.has(n));
  if (namen.length) return null;
  if (!baumAufrufe(B).length && !/!|binom/.test(text)) return null;
  return { art: 'wert', baum: B };
}

// ---------------------------------------------------------------- Grenzwert
// lim x→1 f(x) · lim x→1- f(x) · lim x->1+ … · lim_{x\to 1^-} … · lim h→0 (f(1+h) − f(1))/h · lim x→∞ …
export function istGrenzwert(z) { return /^\s*(?:lim|limes|grenzwert)\b/i.test(z) || /^\s*lim[_({]/i.test(z); }
export function liesGrenzwert(zeile, U) {
  let s = String(zeile).replace(/\\to|-->|->|→|\bgegen\b/g, '→').replace(/[−–]/g, '-').replace(/⁻/g, '-').replace(/⁺/g, '+').replace(/\\infty|∞|\bunendlich\b|\binf\b/gi, '∞').replace(/\\limits|\\lim/g, 'lim');
  s = s.replace(/^\s*(?:lim|limes|grenzwert)\s*(?:von)?\s*/i, '');
  let seite = 0;
  const sw = /\s*\(?\s*von\s+(links|rechts)\s*\)?\s*$/i.exec(s);
  if (sw) { seite = /links/i.test(sw[1]) ? -1 : 1; s = s.slice(0, sw.index); }
  const m = /^_?\s*[({]?\s*([a-z])\s*→\s*([+-]?\s*∞|[+-]?[\d./]+)\s*(\^?\s*[+-](?![\d(a-z]))?\s*(?:von\s+(links|rechts))?\s*[)}]?\s*(.+)$/i.exec(s);
  if (!m) throw new Error('Schreibe den Grenzwert so: lim x→1 f(x), von links: lim x→1- f(x).');
  const [, v, ziel0, zeichen, wort, ausdruck] = m;
  if (zeichen) seite = /-/.test(zeichen) ? -1 : 1;
  if (wort) seite = /links/i.test(wort) ? -1 : 1;
  const ziel = ziel0.replace(/\s/g, '');
  let x0;
  if (/∞/.test(ziel)) x0 = ziel.startsWith('-') ? -Infinity : Infinity;
  else { const k = rechne(lies(ziel)).konst; if (k === null) throw new Error('Der Grenzwert braucht eine Stelle, z. B. x→1.'); x0 = k; }
  const baum = lies(ausdruck, kontextAus(U));
  for (const a of baumAufrufe(baum)) if (!U.get(a.f) || U.get(a.f).art !== 'funktion') throw new Error(`${a.f} ist keine Funktion.`);
  const fremd = [...baumNamen(baum)].filter((n) => n !== v && !U.has(n));
  if (fremd.length) throw new Error(`„${fremd[0]}“ ist noch nicht festgelegt.`);
  return { art: 'grenzwert', v, x0, seite, baum };
}

// ---------------------------------------------------------------- Rechnen über alle Objekte
// Liefert Werte für bestimmte Buchstaben und hängt an Gleichungen, Funktionen, Werte, Grenzwerte ihre Ergebnisse.
export function loesen(objekte, U) {
  ANFRAGEN = [];
  const regler = new Map(), werte = new Map();
  for (const o of objekte) if (o.art === 'zahl' && !o.fehler && !o.ohneName) regler.set(o.name, Summe.zahl(o.wert));
  const gl = objekte.filter((o) => o.art === 'gleichung' && !o.fehler);
  const aufrufer = (wahl, mitRegler, ausser = []) => (knoten, arg) => {
    const w = new Map(werte);
    if (mitRegler) for (const [k, v] of regler) if (!ausser.includes(k)) w.set(k, v);
    return aufrufWert(U.get(knoten.f), knoten, arg, w, wahl);
  };
  const differenz = (g, wahl, mitRegler, ausser = []) => {
    if (g.typ === 'vektor') return null;
    const a = aufrufer(wahl, mitRegler, ausser);
    let d = rechne(g.L, a).minus(rechne(g.R, a));
    const w = new Map(werte);
    if (mitRegler) for (const [k, v] of regler) if (!ausser.includes(k)) w.set(k, v);
    return einsetzen(d, w);
  };

  // Phase 1: Gleichungen ohne Variable (Bedingungen, Parameter gesucht, Vektorgleichungen)
  const p1 = gl.filter((g) => !(g.variablen && g.variablen.length));
  const aufgaben1 = [];
  for (const g of p1) {
    try {
      if (g.typ === 'vektor') {
        if (!g.unbekannte.length) { g.loesung = { art: 'aussage', wahr: g.zeilen.every((z) => z.c.null) }; continue; }
        aufgaben1.push({ g, unbekannte: g.unbekannte, zeilen: g.zeilen, regler: g.regler }); continue;
      }
      const roh = differenz(g, null, false);
      const namen = [...roh.namen()];
      const frei = namen.filter((n) => !regler.has(n));
      if (frei.length) { aufgaben1.push({ g, unbekannte: frei, d: einsetzen(roh, regler) }); continue; }
      const rg = namen.filter((n) => regler.has(n));
      if (rg.length) { aufgaben1.push({ g, unbekannte: rg, d: roh, regler: true }); continue; }
      g.loesung = { art: 'aussage', wahr: roh.null || Math.abs(wertZahl(roh)) < 1e-12 };
    } catch (e) { g.loesung = { art: 'fehler', text: e.message }; }
  }
  for (const gr of gruppieren(aufgaben1)) {
    const r = gruppeLoesen(gr);
    gr.forEach((a) => { a.g.loesung = { ...r, gruppe: gr.map((b) => b.g), unbekannte: alleUnbekannten(gr), regler: !!a.regler }; });
    if (r.art === 'eindeutig' && !gr.some((a) => a.regler)) for (const [k, v] of Object.entries(r.werte)) werte.set(k, Summe.zahl(v));
    if (r.art === 'mengen' && r.tupel.length === 1 && !gr.some((a) => a.regler)) r.unbekannte.forEach((k, i) => werte.set(k, r.tupel[0][i]));
  }

  // Phase 2: Gleichungen mit Variablen (f′(x) = 0, LGS)
  const p2 = gl.filter((g) => g.variablen && g.variablen.length);
  const aufgaben2 = [];
  for (const g of p2) {
    try {
      const stw = [...new Set(baumAufrufe(g.L).concat(baumAufrufe(g.R)).map((a) => a.f).filter((n) => U.get(n).stuecke.length > 1 || U.get(n).stuecke[0].bed))];
      if (stw.length) { g.loesung = stueckweiseLoesen(g, stw, U, (wahl) => differenz(g, wahl, true)); continue; }
      const d = differenz(g, null, true);
      const rest = [...d.namen()].filter((n) => !g.variablen.includes(n));
      if (rest.length) { g.loesung = { art: 'offen', namen: rest }; continue; }
      aufgaben2.push({ g, unbekannte: g.variablen.filter((n) => d.hat(n)).length ? g.variablen.filter((n) => d.hat(n)) : g.variablen, d });
    } catch (e) { g.loesung = { art: 'fehler', text: e.message }; }
  }
  for (const gr of gruppieren(aufgaben2)) {
    const r = gruppeLoesen(gr);
    gr.forEach((a) => { a.g.loesung = { ...r, gruppe: gr.map((b) => b.g), unbekannte: alleUnbekannten(gr) }; });
  }

  // Funktionen mit eingesetzten Werten
  for (const o of objekte) {
    if (o.art !== 'funktion' || o.fehler) continue;
    o.offen = o.freie.filter((n) => !werte.has(n) && !regler.has(n));
    const w = new Map(werte);
    for (const [k, v] of regler) w.set(k, v);
    o.bestimmt = o.freie.some((n) => werte.has(n)) && !o.offen.length ? o.freie.filter((n) => werte.has(n)).map((n) => [n, werte.get(n).konst]) : null;
    o.aktuell = o.stuecke.map((s) => einsetzen(s.summe, w));
  }
  // Funktionswerte, Grenzwerte, Markierungen
  const alleWerte = new Map(werte); for (const [k, v] of regler) alleWerte.set(k, v);
  for (const o of objekte) {
    if (o.fehler) continue;
    if (o.art === 'wert') {
      try {
        const s = rechne(o.baum, aufrufer(null, true));
        const k = s.konst;
        o.ergebnis = k !== null ? { exakt: k, zahl: k.zahl() } : (s.namen().size ? { offen: [...s.namen()] } : { zahl: wertZahl(s), summe: s });
      } catch (e) { o.ergebnis = { fehler: /Division durch null/.test(e.message) ? 'ist hier nicht definiert.' : e.message }; }
    }
    if (o.art === 'grenzwert') {
      try { o.ergebnis = grenzwert(o, U, alleWerte); } catch (e) { o.ergebnis = { fehler: e.message }; }
    }
    if (o.art === 'integral') {
      try { o.ergebnis = integral(o, U, alleWerte); } catch (e) { o.ergebnis = { fehler: e.message }; }
    }
    if (o.art === 'ungleichung') {
      try { o.loesung = ungleichungLoesen(o, U, alleWerte); } catch (e) { o.loesung = { art: 'fehler', text: e.message }; }
    }
    if (o.art === 'mengelogik') {
      try { o.ergebnis = mengeLogikLoesen(o); } catch (e) { o.ergebnis = { art: 'darstellung' }; }
    }
    if (o.art === 'gleichung' && o.loesung && o.variablen && o.variablen.length === 1 && o.loesung.nullstellen) {
      const auf = baumAufrufe(o.L).concat(baumAufrufe(o.R))[0];
      if (auf) {
        const basis = { t: 'aufruf', f: auf.f, index: auf.index, striche: 0, a: auf.a };
        o.marken = o.loesung.nullstellen.map((l) => {
          try {
            const w = new Map([[o.variablen[0], Summe.zahl(l.exakt instanceof Bruch ? l.exakt : (einfacherBruch(l.zahl, 1e-12) || Bruch.von(0)))]]);
            const xs = l.exakt instanceof Bruch ? einsetzen(rechne(auf.a), w) : null;
            const x = xs && xs.konst !== null ? xs.konst.zahl() : wertZahl(rechne(auf.a), { [o.variablen[0]]: l.zahl });
            const y = funktionZahl(U.get(auf.f), alleWerte, x, 0, basis.index);
            return { f: auf.f, x, y };
          } catch (e) { return null; }
        }).filter((p) => p && isFinite(p.y));
      }
    }
  }
  objekte.giac = ANFRAGEN.slice();
  return { werte, regler };
}
const alleUnbekannten = (gr) => [...new Set(gr.flatMap((a) => a.unbekannte))].sort(namenOrdnung);
const namenOrdnung = (a, b) => (a.length - b.length) || (a < b ? -1 : a > b ? 1 : 0);

// Gleichungen mit gemeinsamen Unbekannten zusammenfassen; Gruppen nur aus Gleichungen mit je einer Unbekannten bleiben einzeln
function gruppieren(aufgaben) {
  const eltern = aufgaben.map((_, i) => i);
  const wurzel = (i) => (eltern[i] === i ? i : (eltern[i] = wurzel(eltern[i])));
  for (let i = 0; i < aufgaben.length; i++) for (let j = i + 1; j < aufgaben.length; j++) {
    if (aufgaben[i].zeilen || aufgaben[j].zeilen) continue; // Vektorgleichungen sind je eigene Fragen
    if (aufgaben[i].unbekannte.some((u) => aufgaben[j].unbekannte.includes(u))) eltern[wurzel(j)] = wurzel(i);
  }
  const gruppen = new Map();
  aufgaben.forEach((a, i) => { const w = wurzel(i); if (!gruppen.has(w)) gruppen.set(w, []); gruppen.get(w).push(a); });
  const out = [];
  for (const g of gruppen.values()) {
    if (g.length > 1 && g.every((a) => a.unbekannte.length === 1 && !a.zeilen)) g.forEach((a) => out.push([a])); else out.push(g);
  }
  return out;
}

function gruppeLoesen(gr) {
  const r0 = gruppeLoesenEigen(gr);
  if (r0.art !== 'nichtlinear' || gr.some((a) => a.zeilen)) return r0;
  // nichtlinear: Giac
  const unbekannte = alleUnbekannten(gr);
  const { hin, zur } = giacNamen(gr.map((a) => a.d), unbekannte);
  const befehl = `solve([${gr.map((a) => `${summeGiac(a.d, hin)}=0`).join(',')}],[${unbekannte.map((u) => hin.get(u)).join(',')}])`;
  const antwort = giac(befehl);
  if (antwort === undefined) return giacStatus() === 'fehler' ? r0 : { art: 'rechnet' };
  try {
    let L = giacLesen(antwort, zur);
    if (!Array.isArray(L)) return r0;
    L = L.map((t) => (Array.isArray(t) ? t : [t]));
    if (L.some((t) => t.length !== unbekannte.length || t.some((x) => [...x.namen()].length))) return { ...r0, giac: antwort };
    if (!L.length) return { art: 'keine' };
    return { art: 'mengen', tupel: L };
  } catch (e) { return r0; }
}
function gruppeLoesenEigen(gr) {
  const unbekannte = alleUnbekannten(gr);
  // linear?
  const zeilen = [];
  let linear = true;
  for (const a of gr) {
    if (a.zeilen) { zeilen.push(...a.zeilen); continue; }
    const l = linearIn(a.d, unbekannte);
    if (!l) { linear = false; break; }
    zeilen.push(l);
  }
  if (linear) {
    const r = { ...loeseLinear(zeilen, unbekannte), zeilen };
    if (gr.length === 1 && unbekannte.length === 1) {
      if (r.art === 'eindeutig') return { art: 'eindeutig', werte: r.werte, nullstellen: [{ exakt: r.werte[unbekannte[0]], zahl: r.werte[unbekannte[0]].zahl() }] };
      if (r.art === 'unendlich') return { art: 'alle' };
    }
    return r;
  }
  if (gr.length === 1 && unbekannte.length === 1) {
    const v = unbekannte[0], d = gr[0].d;
    const p = polynomIn(d, v);
    if (p && p.every((k) => k.konst !== null)) {
      const ns = polynomNullstellen(p.map((k) => k.konst));
      if (ns === null) return { art: 'alle' };
      return { art: ns.length ? 'nullstellen' : 'keine', nullstellen: ns };
    }
    // numerisch im Bereich −10 … 10
    const ns = numerischLoesen((x) => wertZahl(d, { [v]: x }), -10, 10);
    return { art: ns.length ? 'nullstellen' : 'keine', nullstellen: ns.map((x) => { const b = einfacherBruch(x, 1e-10); return b && Math.abs(wertZahl(d, { [v]: b.zahl() })) < 1e-9 ? { exakt: b, zahl: b.zahl() } : { exakt: null, zahl: x }; }), bereich: [-10, 10] };
  }
  return { art: 'nichtlinear' };
}

// Nullstellen einer stetigen (stückweise) Funktion: Vorzeichenwechsel und Berührstellen
export function numerischLoesen(F, a, b, n = 4000) {
  const r = [];
  const h = (b - a) / n;
  let x0 = a, y0 = F(a);
  const neu = (x) => { if (isFinite(x) && !r.some((y) => Math.abs(y - x) < 1e-7)) r.push(x); };
  for (let i = 1; i <= n; i++) {
    const x1 = a + i * h, y1 = F(x1);
    if (isFinite(y0) && isFinite(y1)) {
      if (y0 === 0) neu(x0);
      else if (y0 * y1 < 0) {
        let lo = x0, hi = x1, flo = y0;
        for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2, fm = F(m); if (flo * fm <= 0) hi = m; else { lo = m; flo = fm; } }
        const x = (lo + hi) / 2;
        if (Math.abs(F(x)) < 1e-6 * (1 + Math.abs(y0) + Math.abs(y1))) neu(x); // kein Pol
      } else if (i > 1) {
        // Berührstelle: |F| hat ein kleines Minimum
        const ym = F(x0 - h);
        if (isFinite(ym) && Math.abs(y0) < Math.abs(ym) && Math.abs(y0) < Math.abs(y1) && Math.abs(y0) < 1e-3) {
          let lo = x0 - h, hi = x0 + h;
          for (let k = 0; k < 100; k++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (Math.abs(F(m1)) < Math.abs(F(m2))) hi = m2; else lo = m1; }
          const x = (lo + hi) / 2;
          if (Math.abs(F(x)) < 1e-10) neu(x);
        }
      }
    }
    x0 = x1; y0 = y1;
  }
  return r.sort((p, q) => p - q);
}

// Gleichung mit abschnittsweise definierten Funktionen: je Stückwahl lösen und nur passende Lösungen behalten
function stueckweiseLoesen(g, namen, U, differenz) {
  const v = g.variablen[0];
  if (g.variablen.length !== 1) return { art: 'nichtlinear' };
  const auf = baumAufrufe(g.L).concat(baumAufrufe(g.R)).filter((a) => namen.includes(a.f) && rechne(a.a).hat(v));
  const wahlen = [new Map()];
  for (const n of namen) {
    const neu = [];
    for (const w of wahlen) U.get(n).stuecke.forEach((_, i) => { const m = new Map(w); m.set(n, i); neu.push(m); });
    wahlen.splice(0, wahlen.length, ...neu);
  }
  const alle = [];
  let unendlich = null;
  for (const wahl of wahlen) {
    const d = differenz(wahl);
    const passt = (x) => auf.every((a) => { const f = U.get(a.f); const ax = wertZahl(rechne(a.a), { [v]: x }); return inBedingung(f.stuecke[wahl.get(a.f)].bed, ax); });
    const r = gruppeLoesen([{ g, unbekannte: [v], d }]);
    if (r.art === 'alle') { unendlich = wahl; continue; }
    for (const l of r.nullstellen || []) if (passt(l.zahl) && !alle.some((y) => Math.abs(y.zahl - l.zahl) < 1e-9)) alle.push(l);
  }
  if (unendlich && !alle.length) return { art: 'intervall' };
  alle.sort((p, q) => p.zahl - q.zahl);
  return { art: alle.length ? 'nullstellen' : 'keine', nullstellen: alle, unbekannte: [v], gruppe: [g] };
}

// ---------------------------------------------------------------- Zahlenwerte (Graph, Grenzwert)
export function funktionZahl(f, werte, x, striche = 0, index = null) {
  const knoten = { t: 'aufruf', f: f.name, index, striche, a: null };
  const stueck = f.stuecke.length === 1 && !f.stuecke[0].bed ? 0 : f.stuecke.findIndex((s) => inBedingung(s.bed, x));
  if (stueck < 0) return NaN;
  const t = summeFuer(f, werte, stueck, striche, index);
  return wertZahl(t, { [f.variable]: x });
}
// Summe eines Stücks mit eingesetzten Werten (zwischengespeichert)
const ZWISCHEN = new WeakMap();
export function summeFuer(f, werte, stueck, striche = 0, index = null) {
  let c = ZWISCHEN.get(f);
  if (!c) { c = new Map(); ZWISCHEN.set(f, c); }
  const schl = `${stueck}|${striche}|${index}|${[...werte].map(([k, v]) => `${k}=${v.key}`).join(',')}`;
  if (c.has(schl)) return c.get(schl);
  let t = f.stuecke[stueck].summe;
  for (let i = 0; i < striche; i++) t = ableiten(t, f.variable);
  const w = new Map(werte);
  if (index && f.schar && index !== f.schar) w.set(f.schar, /^[-\d.]+$/.test(index) ? rechne(lies(index)) : (werte.get(index) || Summe.var(index)));
  t = einsetzen(t, w);
  c.set(schl, t);
  if (c.size > 200) c.clear();
  return t;
}

function grenzwert(o, U, werte) {
  const auf = baumAufrufe(o.baum);
  const stw = auf.filter((a) => { const f = U.get(a.f); return (f.stuecke.length > 1 || f.stuecke[0].bed) && a.a && rechne(a.a).hat(o.v); });
  const wert = (x, s) => {
    // Stückwahl am Annäherungspunkt
    const wahl = new Map();
    for (const a of stw) {
      const f = U.get(a.f);
      const ax = wertZahl(rechne(a.a), { [o.v]: x });
      const i = f.stuecke.findIndex((t) => inBedingung(t.bed, ax));
      if (i < 0) return NaN;
      wahl.set(a.f, i);
    }
    const sum = rechne(o.baum, (knoten, arg) => aufrufWert(U.get(knoten.f), knoten, arg, werte, wahl));
    const rest = [...sum.namen()].filter((n) => n !== o.v);
    if (rest.length) throw new Error(`${rest[0]} ist noch nicht bestimmt.`);
    return wertZahl(sum, { [o.v]: x });
  };
  const fern = typeof o.x0 === 'number';
  const einseitig = (s) => {
    if (fern) {
      const vz = o.x0 > 0 ? 1 : -1;
      const v = [3, 4, 5, 6, 7].map((k) => wert(vz * 10 ** k));
      return deute(v, true);
    }
    const x0 = o.x0.zahl();
    const v = [2, 3, 4, 5, 6, 7].map((k) => wert(x0 + s * 10 ** -k));
    return deute(v, false);
  };
  if (fern || o.seite) return einseitig(o.seite || 1);
  const l = einseitig(-1), r = einseitig(1);
  if (l.unendlich && r.unendlich && l.unendlich === r.unendlich) return l;
  if (l.unendlich || r.unendlich || l.existiertNicht || r.existiertNicht || Math.abs(l.zahl - r.zahl) > 1e-5 * (1 + Math.abs(l.zahl))) return { existiertNicht: true, links: l, rechts: r };
  return l;
}
function deute(v, fern) {
  if (v.some((y) => !isFinite(y) && !isNaN(y))) { const y = v.filter((z) => !isFinite(z) && !isNaN(z))[0]; return { unendlich: y > 0 ? 1 : -1 }; }
  if (v.some((y) => isNaN(y))) return { existiertNicht: true };
  const n = v.length, a = v[n - 3], b = v[n - 2], c = v[n - 1];
  if (Math.abs(c) > 1e6 && Math.abs(c) > 5 * Math.abs(a)) return { unendlich: c > 0 ? 1 : -1 };
  // Fehler ~ h (oder 1/x): Richardson-Schätzung
  const L = (10 * c - b) / 9;
  if (Math.abs(c - b) > 1e-3 * (1 + Math.abs(c)) && Math.abs(b - a) > 1e-3 * (1 + Math.abs(b))) return { existiertNicht: true };
  let br = einfacherBruch(L, 1e-7) || einfacherBruch(c, 1e-7);
  if (!br && Math.abs(c - b) < Math.abs(b - a)) {
    // langsame Konvergenz (z. B. Wurzel): einfache Zahl in der Nähe, wenn die Folge darauf zuläuft
    const tol = 3 * Math.abs(c - b);
    for (let n = 1; n <= 12 && !br; n++) { const z = Math.round(c * n); if (Math.abs(z / n - c) < tol && Math.abs(z / n - b) > Math.abs(z / n - c)) br = new Bruch(BigInt(z), BigInt(n)); }
  }
  return br ? { exakt: br, zahl: br.zahl() } : { zahl: L };
}

// ---------------------------------------------------------------- Integral (Giac)
// ∫ f(x) dx · ∫_0^3 x^2 dx · integral von 0 bis 3 von x^2 dx · Stammfunktion von f · ∫ f
const VORFAKTOR = /^\s*(π|pi|\d+(?:[.,]\d+)?)\s*[*·]?\s*(?=∫)/; // π∫_a^b (f(x))² dx (Rotationskörper)
export function istIntegral(z) { return /^\s*(?:(?:π|pi|\d+(?:[.,]\d+)?)\s*[*·]?\s*∫|∫|(?:das\s+)?(?:bestimmte\s+|unbestimmte\s+)?(?:integral|integriere|integrate|int|stammfunktion)\b)/i.test(z); }
export function liesIntegral(zeile, U) {
  let s = String(zeile).trim().replace(/\\int/g, '∫').replace(/[−–]/g, '-');
  let umdeutung = false;
  s = s.replace(/^(?:das\s+)?(?:bestimmte\s+|unbestimmte\s+)?(?:integral|integriere|integrate|int|stammfunktion)\b\s*/i, (w) => { if (!/integral/i.test(w)) umdeutung = true; return '∫'; });
  let faktor = null;
  s = s.replace(VORFAKTOR, (w, f) => { faktor = f.replace(',', '.'); return ''; });
  s = s.replace(/^∫\s*/, '');
  let a = null, b = null, m;
  if ((m = /^_\s*\{?\s*([^}^\s]+?)\s*\}?\s*\^\s*\{?\s*([^}\s]+?)\s*\}?\s+/.exec(s)) || (m = /^_\s*\{?\s*([^}^\s]+?)\s*\}?\s*\^\s*\{([^}]+)\}\s*/.exec(s))) { a = m[1]; b = m[2]; s = s.slice(m[0].length); }
  else if ((m = /^von\s+(\S+)\s+bis\s+(\S+)\s*(?:von|über|ueber)?\s*/i.exec(s))) { a = m[1]; b = m[2]; s = s.slice(m[0].length); umdeutung = true; }
  else if ((m = /^\(\s*([^,;()]+)\s*[;,]\s*([^,;()]+)\s*\)\s*/.exec(s))) { a = m[1]; b = m[2]; s = s.slice(m[0].length); umdeutung = true; }
  s = s.replace(/^von\s+/i, '');
  let v = 'x', term = s;
  if ((m = /^(.+?)\s*(?:\*|·)?\s*d\s*([a-z])\s*$/.exec(s)) && !/^[a-z]$/.test(m[1])) { term = m[1]; v = m[2]; }
  else umdeutung = true;
  if (/^[a-z](?:_[a-z0-9.]+)?$/.test(term.trim()) && U.get(term.trim()[0])?.art === 'funktion') { term = `${term.trim()}(x)`; umdeutung = true; }
  const baum = lies(faktor ? `${faktor}*(${term})` : term, kontextAus(U));
  for (const auf of baumAufrufe(baum)) if (!U.get(auf.f) || U.get(auf.f).art !== 'funktion') throw new Error(`${auf.f} ist keine Funktion.`);
  const grenze = (t) => (t === null ? null : /^-?(∞|inf|unendlich)$/i.test(t) ? (t.startsWith('-') ? -Infinity : Infinity) : lies(t, kontextAus(U)));
  const ga = grenze(a), gb = grenze(b);
  if ((a === null) !== (b === null)) throw new Error('Beim bestimmten Integral fehlen untere und obere Grenze, z. B. ∫_0^3 x^2 dx.');
  const fremd = [...baumNamen(baum)].filter((n) => n !== v && !U.has(n));
  if (fremd.length) { const e = new Error(`„${fremd[0]}“ ist noch nicht festgelegt.`); e.fehlt = fremd[0]; throw e; }
  const text = a === null ? `∫ ${term.trim()} d${v}` : `∫_${a}^${b} ${term.trim()} d${v}`;
  return { art: 'integral', baum, v, a: ga, b: gb, umdeutung: umdeutung ? text : null };
}

// Uneigentliches Integral als Grenzwert (Andreas 06.12.): lim b→∞ ∫_a^b … dx, lim a→-∞ ∫_a^b …, lim u→0+ ∫_u^1 … (2. Art).
// Die Grenzvariable muss eine der Integrationsgrenzen sein; gerechnet wird mit der Grenze selbst (Giac kennt uneigentliche Integrale).
export function istUneigentlich(z) { return istGrenzwert(z) && /∫|\\int/.test(z); }
export function liesUneigentlich(zeile, U) {
  let s = String(zeile).replace(/\\to|-->|->|→|\bgegen\b/g, '→').replace(/[−–]/g, '-').replace(/⁻/g, '-').replace(/⁺/g, '+').replace(/\\infty|∞|\bunendlich\b|\binf\b/gi, '∞').replace(/\\limits|\\lim/g, 'lim').replace(/\\int/g, '∫');
  s = s.replace(/^\s*(?:lim|limes|grenzwert)\s*/i, '');
  const m = /^_?\s*[({]?\s*([a-z])\s*→\s*([+-]?\s*∞|[+-]?[\d./]+)\s*(\^?\s*[+-](?![\d(a-z]))?\s*[)}]?\s*(∫.*)$/i.exec(s);
  const beispiel = 'Schreibe das uneigentliche Integral so: lim b→∞ ∫_1^b 1/x^2 dx oder lim u→0+ ∫_u^1 1/sqrt(x) dx.';
  if (!m) throw new Error(beispiel);
  const [, v, ziel0, zeichen, rest] = m;
  const ziel = ziel0.replace(/\s/g, '');
  const g = /^∫\s*_\s*(\{[^}]*\}|\S+?)\s*\^\s*(\{[^}]*\}|\S+)\s/.exec(rest);
  if (!g) throw new Error(beispiel);
  const ohne = (x) => x.replace(/^\{|\}$/g, '').trim();
  const a = ohne(g[1]), b = ohne(g[2]);
  if (a !== v && b !== v) throw new Error(`Die Grenzvariable ${v} muss eine Grenze des Integrals sein, z. B. lim ${v}→∞ ∫_1^${v} … dx.`);
  if (a === v && b === v) throw new Error('Nur eine Grenze darf die Grenzvariable sein.');
  const unten = a === v;
  const o = liesIntegral(`∫_${unten ? ziel : a}^${unten ? b : ziel} ${rest.slice(g[0].length)}`, U);
  const seite = zeichen ? (/-/.test(zeichen) ? -1 : 1) : 0;
  return { ...o, umdeutung: null, uneigentlich: { v, ziel, seite, unten, art: /∞/.test(ziel) ? 1 : 2 } };
}

function integral(o, U, werte) {
  const auf = (knoten, arg) => aufrufWert(U.get(knoten.f), knoten, arg, werte, null);
  const G = einsetzen(rechne(o.baum, auf), werte);
  const rest = [...G.namen()].filter((n) => n !== o.v);
  if (rest.length) return { offen: rest };
  const grenze = (g) => (g === null ? null : typeof g === 'number' ? g : einsetzen(rechne(g, auf), werte));
  const a = grenze(o.a), b = grenze(o.b);
  const { hin, zur } = giacNamen([G], [o.v]);
  const gg = (g) => (typeof g === 'number' ? (g > 0 ? 'inf' : '-inf') : summeGiac(g, hin));
  const f = (x) => wertZahl(G, { [o.v]: x });
  if (a === null) {
    const r = giac(`integrate(${summeGiac(G, hin)},${hin.get(o.v)})`);
    if (r === undefined) return { rechnet: true };
    try { return { stammfunktion: giacLesen(r, zur) }; } catch (e) { return { nichtGeschlossen: true }; }
  }
  const zahl = (g) => (typeof g === 'number' ? g : wertZahl(g));
  const grenzen = [zahl(a), zahl(b)];
  const r = giac(`[integrate(${summeGiac(G, hin)},${hin.get(o.v)},${gg(a)},${gg(b)}),evalf(integrate(${summeGiac(G, hin)},${hin.get(o.v)},${gg(a)},${gg(b)}))]`);
  if (r === undefined) return { rechnet: true, f, grenzen };
  const t = String(r).replace(/^list/, '').trim();
  const innen = t.startsWith('[') ? t.slice(1, -1) : t;
  let tiefe = 0, k = -1;
  for (let i = 0; i < innen.length; i++) { const c = innen[i]; if ('([{'.includes(c)) tiefe++; else if (')]}'.includes(c)) tiefe--; else if (c === ',' && tiefe === 0) { k = i; break; } }
  const exaktText = k < 0 ? innen : innen.slice(0, k), naeherung = k < 0 ? NaN : parseFloat(innen.slice(k + 1));
  if (/inf/.test(exaktText)) return { divergent: /-inf/.test(exaktText) ? -1 : 1, f, grenzen };
  let exakt = null;
  try { exakt = giacLesen(exaktText, zur); if (exakt.namen().size || /integrate/.test(exaktText)) exakt = null; } catch (e) { exakt = null; }
  const z = exakt ? wertZahl(exakt) : naeherung;
  return { exakt, zahl: isFinite(z) ? z : naeherung, f, grenzen };
}

// ---------------------------------------------------------------- Ungleichung (Giac): x^2 < 4, f(x) ≥ 0
const RELATION = /(<=|>=|≤|≥|<|>)/;
export function istUngleichung(z) { return RELATION.test(z) && !/\bfür\b|\bwenn\b/.test(z) && !/^\s*lim/i.test(z); }
export function liesUngleichung(zeile, U) {
  const z = String(zeile).replace(/<=/g, '≤').replace(/>=/g, '≥');
  const teile = z.split(/(≤|≥|<|>)/);
  if (teile.length !== 3) throw new Error('Bitte nur ein Vergleichszeichen, z. B. x^2 < 4.');
  const g = liesGleichung(teile[0], teile[2], U);
  if (g.variablen.length !== 1) throw new Error(g.variablen.length ? 'Ungleichungen mit mehreren Variablen löse ich noch nicht.' : 'In der Ungleichung fehlt eine Variable, z. B. x.');
  return { ...g, art: 'ungleichung', op: teile[1] };
}
function ungleichungLoesen(o, U, werte) {
  const auf = (knoten, arg) => aufrufWert(U.get(knoten.f), knoten, arg, werte, null);
  const d = einsetzen(rechne(o.L, auf).minus(rechne(o.R, auf)), werte);
  const v = o.variablen[0];
  const rest = [...d.namen()].filter((n) => n !== v);
  if (rest.length) return { art: 'offen', namen: rest };
  const { hin, zur } = giacNamen([d], [v]);
  const op = { '≤': '<=', '≥': '>=', '<': '<', '>': '>' }[o.op];
  const r = giac(`solve(${summeGiac(d, hin)}${op}0,${hin.get(v)})`);
  if (r === undefined) return { art: 'rechnet' };
  // list[((x>-2) && (x<2))] · list[x<-2,x>2] · list[x>=1] · list[] · list[x] (alle)
  let t = String(r).trim().replace(/^list\s*/, '');
  for (const [gname, n] of zur) t = t.replace(new RegExp(`\\b${gname}\\b`, 'g'), n);
  if (!/^\[.*\]$/.test(t)) return { art: 'nichtlinear' };
  const innen = t.slice(1, -1).trim();
  if (!innen) return { art: 'keine' };
  const elemente = []; let tiefe = 0, st = 0;
  for (let i = 0; i < innen.length; i++) { const c = innen[i]; if ('([{'.includes(c)) tiefe++; else if (')]}'.includes(c)) tiefe--; else if (c === ',' && tiefe === 0) { elemente.push(innen.slice(st, i)); st = i + 1; } }
  elemente.push(innen.slice(st));
  const wert = (x) => giacLesen(x.trim(), new Map());
  try {
    const bereiche = elemente.map((e) => {
      const teile = e.replace(/[()]/g, ' ').split(/&&|\band\b/).map((p) => p.trim()).filter(Boolean);
      if (teile.length === 1 && teile[0] === v) return { alle: true };
      return teile.map((p) => { const m = /^(.+?)(<=|>=|<|>|=)(.+)$/.exec(p.replace(/\s+/g, '')); if (!m) throw new Error('?'); return m[1] === v ? { op: m[2], w: wert(m[3]) } : { op: { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' }[m[2]], w: wert(m[1]) }; });
    });
    if (bereiche.some((b) => b.alle)) return { art: 'alle', unbekannte: [v] };
    return { art: 'bereiche', bereiche, unbekannte: [v] };
  } catch (e) { return { art: 'giactext', text: t }; }
}

// ---------------------------------------------------------------- Mengen und Logik (Giac): {1,2} ∪ {2,3}, A ∧ ¬A
export function istMengeLogik(z) { return /[∪∩∖∧∨¬⇒⇔∉⊂⊆∅ℕℤℚℝ{}]/.test(z); }
function mengeLogikLoesen(o) {
  let t = o.text;
  if (/[⇒⇔⊂⊆ℕℤℚℝ]/.test(t)) return { art: 'darstellung' };
  t = t.replace(/\{([^{}]*)\}/g, 'set[$1]').replace(/;/g, ',').replace(/∅/g, 'set[]')
    .replace(/∪/g, ' union ').replace(/∩/g, ' intersect ').replace(/∖/g, ' minus ')
    .replace(/∧/g, ' and ').replace(/∨/g, ' or ').replace(/¬/g, ' not ');
  const ein = /^(.+?)∈(.+)$/.exec(t); if (ein) t = `contains(${ein[2]},${ein[1]})>0`;
  const nicht = /^(.+?)∉(.+)$/.exec(t); if (nicht) t = `contains(${nicht[2]},${nicht[1]})==0`;
  const r = giac(t);
  if (r === undefined) return { art: 'rechnet' };
  const a = String(r).trim();
  if (/error|Error|undef|syntax/i.test(a) || a.replace(/\s/g, '') === t.replace(/\s/g, '')) return { art: 'darstellung' };
  if (a === 'true' || a === '1' && /contains/.test(t)) return { art: 'wahr' };
  if (a === 'false' || a === '0' && /contains/.test(t)) return { art: 'falsch' };
  const m = /^set\[(.*)\]$/.exec(a);
  if (m) return { art: 'menge', elemente: m[1] ? m[1].split(',').map((x) => x.trim()) : [] };
  return { art: 'giactext', text: a.replace(/&&/g, '∧').replace(/\|\|/g, '∨').replace(/!/g, '¬') };
}
