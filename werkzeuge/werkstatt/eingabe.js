// Eingabe der Werkstatt: eine Zeile in Schulschreibweise oder einfacher Alltagssprache.
// Bausteine (Atome): Zahl (Regler), Punkt, Vektor; daraus Geraden und Ebenen als Ausdruck mit Parameter.
//   A(2|1|3) · Punkt A 2 1 3 · Q = OP + u            Punkte
//   OA · AB · (1|2|3) · OA + k·AB · u = AB           Vektoren (mit oder ohne Namen)
//   k = 2                                            Zahl, als Regler; fehlt k in „k·AB“, entsteht er von selbst
//   g: x = OA + t·AB · g durch A und B · Gerade durch A und B
//   E: x = OA + r·AB + s·AC · E durch A, B und C · E: 2x1 + x2 − x3 = 4
//   OP = g · P auf g · liegt P in E?                 Punktprobe
//   |AB| · |u|                                       Betrag
//   Spurpunkte(g) · Spurpunkte von g                 Katalogfunktion Spurpunkte
//   u·v · AB·BC · u ⊥ v · winkel(u, v) · winkel zwischen g und h · normalenvektor(u, v)   Skalarprodukt und Winkel (Serie 9)
// lies(zeilen) liefert für jede Zeile ein Objekt oder { fehler } bzw. { fehlt: [Namen fehlender Regler] }.
import { Bruch, NULL, lies as liesZahl } from '../../kern/bruch.js';
import * as V from '../../kern/vektor.js';
import { ebeneParameter, ebeneKoordinaten } from './geometrie.js';
import { istFunktionszeile, liesFunktion, liesGleichung, liesWert, istGrenzwert, liesGrenzwert, istUneigentlich, liesUneigentlich, istIntegral, liesIntegral, istUngleichung, liesUngleichung, istMengeLogik, loesen, VARIABLE } from './analysis.js';

const NAME_P = "[A-Z][0-9]?'?";           // Punkt, Ebene
const NAME_K = '[a-z][0-9]?';             // Vektor, Zahl, Gerade
const KOMMA = 'Hier ist nicht klar, welches Komma Koordinaten trennt. Trenne Koordinaten mit |, z. B. A(1,5|2|3).';

// Dezimalkomma (Andreas 08.12.2026, Notationskatalog: Dezimalkomma, Punkt als Stil erlaubt): Ein Komma zwischen zwei
// Ziffern wird zum Dezimalpunkt, wo das eindeutig ist: in Klammern mit | oder ; als Trenner, in Klammern, in denen
// „, “ (mit Leerzeichen) trennt, und außerhalb von Klammern. (1,2,3) und (3,4) bleiben Koordinaten wie bisher.
// Mehrdeutig, etwa (1,5,2,3): Rückfrage mit den möglichen Lesarten statt stiller Umdeutung.
const lesarten = (innen) => {
  const z = innen.split(',').map((x) => x.trim());
  const out = [];
  for (let i = 0; i < z.length - 1; i++) {
    const t = [...z.slice(0, i), `${z[i]},${z[i + 1]}`, ...z.slice(i + 2)];
    if (t.length === 3 || t.length === 2) out.push(`(${t.join('|')})`);
  }
  return out;
};
export function dezimal(zeile) {
  const ersetze = (t) => t.replace(/(\d),(?=\d)/g, '$1.');
  return String(zeile).replace(/\(([^()]*)\)/g, (m, innen) => {
    if (!/\d,\d/.test(innen)) return m;
    if (/[|;]/.test(innen) || /,\s/.test(innen)) return `(${ersetze(innen)})`;
    if ((innen.match(/,/g) || []).length <= 2) return m;
    const l = lesarten(innen);
    throw new Error(l.length ? `Meinst du ${l.slice(0, -1).join(', ')}${l.length > 1 ? ' oder ' : ''}${l[l.length - 1]}? Trenne Koordinaten bitte mit |.` : KOMMA);
  });
}
const dezimalAussen = (zeile) => {
  // außerhalb von Klammern: „k = 2,5“; eine bloße Liste 1,2,3 bleibt
  let tiefe = 0, out = '';
  const s = String(zeile);
  const liste = /^[^()]*\d,\d[^()]*,[^()]*$/.test(s) && !/,\s/.test(s);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') tiefe++; else if (c === ')') tiefe--;
    out += c === ',' && !tiefe && !liste && /\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || '') ? '.' : c;
  }
  return out;
};
// Malzeichen statt Komma (Andreas 08.12.): 1·5 in einer Koordinate ergäbe still 5; deshalb Rückfrage
const malStattKomma = (w) => {
  const m = /^\s*(-?\d+)\s*[·⋅*]\s*(\d+)\s*$/.exec(w);
  if (m) throw new Error(`Meinst du ${m[1]},${m[2]}? Der Punkt · ist das Malzeichen (${m[1]}·${m[2]} = ${Number(m[1]) * Number(m[2])}). Für eine Dezimalzahl nimm die Komma-Taste; willst du wirklich multiplizieren, schreib (${m[1]}·${m[2]}).`);
};
const norm = (s) => String(s)
  .replace(/\\vec\s*\{?\s*([A-Za-z]{1,2})\s*\}?/g, '$1')            // \vec{x}
  .replace(/\b(?:vektor|vec)\s+(?=[A-Za-z])/gi, '')                      // „Vektor AB“, „vec x“
  .replace(/→/g, '')                                                       // x→
  .replace(/^([A-Za-z][0-9]?)\s*\([^)]*\)\s*:/, '$1:')                // g(A,B): …
  .replace(/−/g, '-').replace(/[·⋅×*]/g, '*').replace(/⃗/g, '').replace(/[₁₂₃]/g, (c) => '123'['₁₂₃'.indexOf(c)])
  .replace(/x_([123])/g, 'x$1').replace(/\s+/g, ' ').trim();

class Fehlt extends Error { constructor(n) { super(`„${n}“ ist noch nicht festgelegt.`); this.name_ = n; } }

// ---------- Ausdrücke ----------
function tokens(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    if ('+-*'.includes(c)) { out.push({ t: c }); i++; continue; }
    if (c === '(') {
      let tiefe = 1, j = i + 1;
      while (j < s.length && tiefe) { if (s[j] === '(') tiefe++; if (s[j] === ')') tiefe--; j++; }
      if (tiefe) throw new Error('Eine Klammer wird nicht geschlossen.');
      const innen = s.slice(i + 1, j - 1);
      let trenner = null;
      if (/[|;]/.test(innen) && /\d,\d/.test(innen)) throw new Error(KOMMA);
      if (innen.includes('|')) trenner = '|';
      else if (/^[^()]*;[^()]*;[^()]*$/.test(innen)) trenner = ';';
      else if (/^[^(),]*,[^(),]*,[^(),]*$/.test(innen)) trenner = ',';                 // (1,2,3)
      else if (/^\s*-?[\d./]+\s*,\s*-?[\d./]+\s*$/.test(innen)) trenner = ',';          // (3,4) in der Ebene
      else if (/^[^()/]*\/[^()/]*\/[^()/]*$/.test(innen) && !/[a-z]/i.test(innen)) trenner = '/'; // (2/3/1)
      out.push(trenner ? { t: 'spalte', werte: innen.split(trenner).map((x) => x.trim()) } : { t: 'gruppe', text: innen });
      i = j; continue;
    }
    const zahl = /^\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?/.exec(s.slice(i));
    if (zahl) { out.push({ t: 'zahl', wert: liesZahl(zahl[0]) }); i += zahl[0].length; continue; }
    const name = /^[A-Za-zα-ω][0-9]?'?/.exec(s.slice(i));
    if (name) { out.push({ t: 'name', text: name[0] }); i += name[0].length; continue; }
    throw new Error(`Das Zeichen „${c}“ verstehe ich hier nicht.`);
  }
  return out;
}

// Punktpaare (AB, OA) zu Verbindungsvektoren zusammenfassen
function paare(toks, U) {
  const istPunkt = (t) => t && t.t === 'name' && (t.text === 'O' || U.get(t.text)?.art === 'punkt');
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    const a = toks[i], b = toks[i + 1];
    if (istPunkt(a) && istPunkt(b) && b.text !== 'O') {
      const P = U.get(b.text).p;
      const A = a.text === 'O' ? P.map(() => NULL) : U.get(a.text).p;
      if (A.length !== P.length) throw new Error(`${a.text} und ${b.text} liegen nicht beide in der Ebene oder beide im Raum.`);
      out.push({ t: 'vek', v: V.minus(P, A), ref: [a.text, b.text] });
      i++;
    } else out.push(a);
  }
  return out;
}

// Wert: { zahl } | { vektor } | linear in Parametern { vektor, par: { t: Vektor } }
// params: erlaubte Parameter (nur in „x = …“), sonst null
export function wert(text, U, params = null, skalar = false) {
  if (/\d,\d/.test(String(text).replace(/\([^()]*\)/g, '')) && !/^[^()]*,[^()]*,[^()]*$/.test(String(text))) throw new Error(KOMMA);
  const toks = paare(tokens(norm(text)), U);
  if (!toks.length) throw new Error('Hier fehlt ein Ausdruck.');
  let i = 0, summe = null;
  const ref = [];
  const istFaktor = (t) => t && t.t !== '+' && t.t !== '-';
  while (i < toks.length) {
    let vz = 1;
    while (toks[i] && (toks[i].t === '+' || toks[i].t === '-')) { if (toks[i].t === '-') vz = -vz; i++; }
    let faktor = Bruch.von(vz), vektor = null, par = null;
    let leer = true;
    while (i < toks.length && istFaktor(toks[i])) {
      const t = toks[i++];
      if (t.t === '*') continue;
      leer = false;
      if (t.t === 'zahl') { faktor = faktor.mal(t.wert); continue; }
      if (t.t === 'vek') { if (vektor) throw new Error('Zwei Vektoren kann man so nicht multiplizieren.'); vektor = t.v; ref.push(...t.ref); continue; }
      if (t.t === 'spalte') {
        if (t.werte.length !== 3 && t.werte.length !== 2) throw new Error('Ein Vektor hat zwei Koordinaten (in der Ebene) oder drei (im Raum), z. B. (1|2|3).');
        if (vektor) throw new Error('Zwei Vektoren kann man so nicht multiplizieren.');
        vektor = t.werte.map((w) => { malStattKomma(w); const r = wert(w, U, null, true); if (!r.zahl) throw new Error(`„${w}“ ist keine Zahl.`); ref.push(...r.ref); return r.zahl; });
        continue;
      }
      if (t.t === 'gruppe') {
        const r = wert(t.text, U, params); ref.push(...r.ref);
        if (r.par && Object.keys(r.par).length) throw new Error('Parameter bitte nicht in Klammern setzen.');
        if (r.zahl) faktor = faktor.mal(r.zahl);
        else { if (vektor) throw new Error('Zwei Vektoren kann man so nicht multiplizieren.'); vektor = r.vektor; }
        continue;
      }
      // Name
      const n = t.text;
      if (params && params.includes(n)) { if (par) throw new Error('Pro Summand nur ein Parameter.'); par = n; continue; }
      const o = U.get(n);
      if (o?.art === 'zahl') { faktor = faktor.mal(o.wert); ref.push(n); continue; }
      if (o?.art === 'vektor') { if (vektor) throw new Error('Zwei Vektoren kann man so nicht multiplizieren.'); vektor = o.v; ref.push(n); continue; }
      if (o?.art === 'punkt') throw new Error(`${n} ist ein Punkt. Seinen Ortsvektor schreibst du O${n}.`);
      if (o) throw new Error(`${n} ist schon der Name ${o.art === 'gerade' ? 'einer Geraden' : o.art === 'ebene' ? 'einer Ebene' : 'eines Objekts'}. Nimm hier einen anderen Buchstaben.`);
      if (params && params.includes(n)) { if (par) throw new Error('Pro Summand nur ein Parameter.'); par = n; continue; }
      if (/^[a-zα-ω]$/.test(n) && (skalar || istFaktor(toks[i]) || (i >= 2 && toks[i - 2]?.t === 'zahl'))) throw new Fehlt(n);
      throw new Error(`„${n}“ ist noch nicht festgelegt.`);
    }
    if (leer) throw new Error('Nach einem Rechenzeichen fehlt etwas.');
    let term;
    if (par) {
      if (!vektor) throw new Error(`Der Parameter ${par} braucht einen Vektor, z. B. ${par}·AB.`);
      term = { vektor: vektor.map(() => NULL), par: { [par]: V.mal(faktor, vektor) } };
    } else term = vektor ? { vektor: V.mal(faktor, vektor), par: {} } : { zahl: faktor };
    if (!summe) summe = term;
    else if (summe.zahl && term.zahl) summe = { zahl: summe.zahl.plus(term.zahl) };
    else if (summe.vektor && term.vektor) {
      if (summe.vektor.length !== term.vektor.length) throw new Error('Ein Vektor der Ebene und ein Vektor des Raums passen nicht zusammen.');
      const p = { ...summe.par };
      for (const [k, v] of Object.entries(term.par)) p[k] = p[k] ? V.plus(p[k], v) : v;
      summe = { vektor: V.plus(summe.vektor, term.vektor), par: p };
    } else throw new Error('Eine Zahl und einen Vektor kann man nicht addieren.');
  }
  return { ...summe, ref };
}

// ---------- Zeilen ----------
const punktKoord = (teile, U) => {
  if (teile.length > 1 && teile.some((t) => /\d,\d/.test(t))) throw new Error(KOMMA);
  if (teile.length === 1 && [1, 2].includes((teile[0].match(/,/g) || []).length)) teile = teile[0].split(',');
  if (teile.length !== 3 && teile.length !== 2) throw new Error('Ein Punkt hat zwei Koordinaten (in der Ebene) oder drei (im Raum), z. B. A(1|2|3).');
  return teile.map((t) => { malStattKomma(t); const r = wert(t, U, null, true); if (!r.zahl) throw new Error(`„${t}“ ist keine Zahl.`); return r.zahl; });
};
const vergeben = (U) => new Set([...U.values()].flatMap((o) => (o.art === 'gerade' ? [o.parameter] : o.art === 'ebene' && o.parameter ? [].concat(o.parameter) : [])));
const freierParameter = (U) => { const v = vergeben(U); return ['t', 's', 'r', 'p', 'q', 'λ', 'μ'].find((p) => !v.has(p) && !U.has(p)) || 't'; };
const naechsterName = (U, vorschlag) => { for (const n of vorschlag) if (!U.has(n)) return n; return vorschlag[0] + '1'; };

const vektorisch = (t, U) => /[A-Z]/.test(t.replace(/\b(?:für|wenn|sonst)\b/g, '')) || /\([^()]*\|[^()]*\)/.test(t)
  || [...t.matchAll(/(^|[^A-Za-z0-9])([a-z][0-9]?)(?![a-z0-9])/g)].some((x) => U.get(x[2])?.art === 'vektor');
const kleineNamen = (t) => [...new Set([...norm(t).matchAll(/(^|[^A-Za-z0-9])([a-zα-ω][0-9]?)(?![a-zA-Z0-9])/g)].map((x) => x[2]))];
const fehlt = (e) => { if (e.fehlt) throw new Fehlt(e.fehlt); throw e; };

// Gleichung mit Vektoren: a = r·u + s·v, AB = k·CD, OP = OA + t·AB, AB = DC
function vektorGleichung(links, rechts, U, zeile) {
  const namen = kleineNamen(`${links} ${rechts}`).filter((n) => !/^[O]$/.test(n));
  let unbekannte = namen.filter((n) => !U.has(n));
  let regler = false;
  if (!unbekannte.length) { unbekannte = namen.filter((n) => U.get(n)?.art === 'zahl'); regler = unbekannte.length > 0; }
  const L = wert(links, U, unbekannte), R = wert(rechts, U, unbekannte);
  if (!L.vektor || !R.vektor) throw new Error('Auf beiden Seiten der Gleichung muss ein Vektor stehen.');
  if (L.vektor.length !== R.vektor.length) throw new Error('Ein Vektor der Ebene und ein Vektor des Raums passen nicht zusammen.');
  const zeilen = L.vektor.map((_, i) => {
    const k = {};
    for (const u of unbekannte) k[u] = ((L.par[u] && L.par[u][i]) || NULL).minus((R.par[u] && R.par[u][i]) || NULL);
    return { k, c: L.vektor[i].minus(R.vektor[i]) };
  });
  return { art: 'gleichung', typ: 'vektor', links: links.trim(), rechts: rechts.trim(), unbekannte, zeilen, regler, variablen: [] };
}

function gleichung(zeile, U) {
  const i = zeile.indexOf('=');
  const links = zeile.slice(0, i), rechts = zeile.slice(i + 1);
  if (!links.trim() || !rechts.trim()) throw new Error('Auf beiden Seiten des Gleichheitszeichens muss etwas stehen.');
  if (vektorisch(zeile, U)) return vektorGleichung(norm(links), norm(rechts), U, zeile);
  try { return { ...liesGleichung(links, rechts, U), text: zeile.trim() }; } catch (e) { return fehlt(e); }
}

// Alltagssprache in Grundbausteine übersetzen (wird grau als „Übernommen als …“ gezeigt)
const FN = '([a-z](?:_[a-z0-9.]+)?)';
const ALLTAG = [
  [new RegExp(`^(?:die\\s+)?(?:(\\d+)\\.\\s*|erste\\s+|zweite\\s+|dritte\\s+)?ableitung\\s+(?:von\\s+)?${FN}$`, 'i'), (m, t) => `${m[2]}${"'".repeat(m[1] ? Number(m[1]) : /zweite/i.test(t) ? 2 : /dritte/i.test(t) ? 3 : 1)}(x)`],
  [new RegExp(`^(?:die\\s+)?nullstellen?\\s+(?:von\\s+)?${FN}$`, 'i'), (m) => `${m[1]}(x) = 0`],
  [new RegExp(`^(?:die\\s+)?extrem(?:stellen?|punkte?)\\s+(?:von\\s+)?${FN}$`, 'i'), (m) => `${m[1]}'(x) = 0`],
  [new RegExp(`^(?:die\\s+)?wende(?:stellen?|punkte?)\\s+(?:von\\s+)?${FN}$`, 'i'), (m) => `${m[1]}''(x) = 0`],
  [new RegExp(`^(?:die\\s+)?schnitt(?:stellen?|punkte?)\\s+(?:von\\s+)?${FN}\\s+und\\s+${FN}$`, 'i'), (m) => `${m[1]}(x) = ${m[2]}(x)`],
  [new RegExp(`^(?:die\\s+)?steigung\\s+(?:von\\s+)?${FN}\\s+(?:bei|an der stelle|in)\\s+(?:x\\s*=\\s*)?(-?[\\d./]+)$`, 'i'), (m) => `${m[1]}'(${m[2]})`],
  [new RegExp(`^${FN}\\s+(?:an der stelle|bei)\\s+(?:x\\s*=\\s*)?(-?[\\d./]+)$`, 'i'), (m) => `${m[1]}(${m[2]})`],
];
function alltag(roh, U) {
  for (const [re, f] of ALLTAG) {
    const m = re.exec(roh);
    if (m) { const name = m[2] && /ableitung/i.test(roh) ? m[2] : m[1]; if (U.get(name.replace(/_.*/, ''))?.art === 'funktion') return f(m, roh); }
  }
  return null;
}

export function zeileLesen(zeile, U) {
  const roh = String(zeile).trim();
  // Katalogfunktion Spurpunkte(g); verstanden wird auch „Spurpunkte von g“, angezeigt wird Spurpunkte(g)
  const spm = /^spurpunkte?\s*(?:\(\s*([^)]*?)\s*\)|\s+(?:von\s+)?(\S+))\s*$/i.exec(roh);
  if (spm) {
    const arg = (spm[1] ?? spm[2] ?? '').trim(), o = U.get(arg);
    if (!arg || arg.includes('…')) throw new Error('Spurpunkte(…) braucht eine Gerade, z. B. Spurpunkte(g).');
    if (!o && /^[a-z][0-9]?$/.test(arg)) throw new Error(`Eine Gerade ${arg} gibt es noch nicht. Lege sie an oder wähle „Neue Gerade“.`);
    if (o?.art !== 'gerade') throw new Error('Spurpunkte(…) braucht eine Gerade, z. B. Spurpunkte(g).');
    if (o.stuetz.length !== 3) throw new Error('Spurpunkte gibt es für Geraden im Raum (drei Koordinaten).');
    return { art: 'spurpunkte', gerade: arg };
  }
  const ueber = alltag(roh, U);
  if (ueber) return { ...zeileLesen(ueber, U), umdeutung: ueber };
  // Bausteine der Analysis und Gleichungen (vor den Vektoren, weil sie anders gelesen werden)
  if (istUneigentlich(roh)) { try { return liesUneigentlich(roh, U); } catch (e) { return fehlt(e); } }
  if (istGrenzwert(roh)) return liesGrenzwert(roh, U);
  if (istIntegral(roh)) { try { return liesIntegral(roh, U); } catch (e) { return fehlt(e); } }
  if (istMengeLogik(roh) && !istFunktionszeile(roh)) return { art: 'mengelogik', text: roh.replace(/\s+/g, ' ') };
  const kopf = /^\s*([a-z])/.exec(roh);
  const bekannt = (kopf && U.get(kopf[1])?.art === 'funktion')
    || (/^\s*y\s*=/.test(roh) && [...U.values()].some((o) => o.art === 'gleichung' && (o.variablen || []).includes('y'))); // y als Variable eines Gleichungssystems
  if (istFunktionszeile(roh) && !vektorisch(roh, U) && !bekannt) { try { return liesFunktion(roh, U); } catch (e) { return fehlt(e); } }
  if (istUngleichung(roh) && !istFunktionszeile(roh) && !/=(?!=)/.test(roh.replace(/<=|>=/g, ''))) { try { return liesUngleichung(roh, U); } catch (e) { return fehlt(e); } }
  const sm = /^(?:[Ss]trecke\s+|\[\s*)([A-Z][0-9]?'?)\s*,?\s*([A-Z][0-9]?'?)\s*\]?$/.exec(roh);
  if (sm) {
    const [A, B] = [sm[1], sm[2]].map((n) => { if (U.get(n)?.art !== 'punkt') throw new Error(`Den Punkt ${n} gibt es noch nicht.`); return U.get(n); });
    if (A.p.length !== B.p.length) throw new Error(`${A.name} und ${B.name} liegen nicht beide in der Ebene oder beide im Raum.`);
    return { art: 'strecke', name: `[${A.name}${B.name}]`, punkte: [A.name, B.name] };
  }
  const vm = /^(?:([Dd]reieck|[Vv]iereck|[Ff]ünfeck|[Ff]uenfeck|[Ss]echseck|[Vv]ieleck|[Pp]olygon|[Ff]läche|[Ff]laeche)\s+)?((?:[A-Z][0-9]?'?\s*){3,})$/.exec(roh);
  if (vm) {
    const namen = vm[2].match(/[A-Z][0-9]?'?/g);
    if (namen.every((n) => U.get(n)?.art === 'punkt')) {
      const dim = U.get(namen[0]).p.length;
      if (namen.some((n) => U.get(n).p.length !== dim)) throw new Error('Die Punkte liegen nicht alle in der Ebene oder alle im Raum.');
      const soll = { dreieck: 3, viereck: 4, fünfeck: 5, fuenfeck: 5, sechseck: 6 }[(vm[1] || '').toLowerCase()];
      if (soll && soll !== namen.length) throw new Error(`Ein ${vm[1]} hat ${soll} Ecken.`);
      return { art: 'vieleck', name: namen.join(''), punkte: namen };
    }
  }
  if (/=/.test(roh) && !/^\s*[A-Za-z][0-9]?'?\s*(\([^)]*\))?\s*:/.test(roh)) {
    // Gleichung statt Zuweisung, wenn links schon etwas Bekanntes oder ein Term steht
    const links = roh.slice(0, roh.indexOf('=')).trim();
    const nk = new RegExp(`^(${NAME_K})$`).exec(links), op = new RegExp(`^O(${NAME_P})$`).exec(links.replace(/\s|vektor/gi, '')), np = new RegExp(`^(${NAME_P})$`).exec(links);
    const rechts = roh.slice(roh.indexOf('=') + 1);
    const neuerName = (nk && !U.has(nk[1]) && !VARIABLE.test(nk[1])) || (op && !U.has(op[1])) || (np && !U.has(np[1]));
    const xGerade = links === 'x' && vektorisch(rechts, U);
    if (!neuerName && !xGerade && !(op && ['gerade', 'ebene'].includes(U.get(rechts.trim())?.art))) return gleichung(roh, U);
  } else if (!/[=:]/.test(roh) && !vektorisch(roh, U) && !/^(punkt|gerade|ebene)\b/i.test(roh) && !/^\|.*\|$/.test(roh)) {
    // Term ohne Gleichheitszeichen: mit x eine Funktion, ohne x ein Funktionswert (f(2), f′(1))
    try {
      const w = liesWert(roh, U);
      if (w) return { ...w, name: roh, text: roh };
      if (/x/.test(roh.replace(/exp/g, ''))) {
        const abl = /^([a-z])(?:_\s*\{?\s*([a-z0-9.\-]+)\s*\}?)?\s*('+|′+|’+)?\s*\(\s*x\s*\)$/.exec(roh);
        if (abl && U.get(abl[1])?.art === 'funktion') {
          const f = liesFunktion(`q(x) = ${roh}`, U);
          return { ...f, name: roh.replace(/\s+/g, '').replace(/['’]/g, '′'), abgeleitet: true, umdeutung: null };
        }
        return liesFunktion(roh, U);
      }
    } catch (e) { if (e.fehlt) throw new Fehlt(e.fehlt); if (!/x/.test(roh)) { /* weiter als Vektor */ } else throw e; }
  }
  let z = norm(zeile);
  let m;
  // Kurzformen: „g(A,B)“, „g(AB)“, „Gerade AB“, „E(A,B,C)“, „Ebene ABC“ → „… durch …“
  const punkte = (s) => { const n = s.match(/[A-Z][0-9]?/g) || []; return n.join('') === s.replace(/[\s,;|]/g, '') && n.every((p) => U.get(p)?.art === 'punkt') ? n : null; };
  if ((m = /^([A-Za-z][0-9]?)\s*\(([^)]*)\)$/.exec(z)) || (m = /^(gerade|ebene)\s+([A-Z0-9\s,;]+)$/i.exec(z))) {
    const n = punkte(m[2].trim()), wort = /^(gerade|ebene)$/i.test(m[1]);
    const fehlend = (m[2].match(/[A-Z][0-9]?/g) || []).filter((p) => U.get(p)?.art !== 'punkt');
    if (!/^(gerade|ebene)$/i.test(m[1]) && /^[A-Z0-9\s,;]+$/.test(m[2]) && (/^[a-z]/.test(m[1]) || /[A-Z][0-9]?\s*[,;]?\s*[A-Z]/.test(m[2])) && fehlend.length) throw new Error(`Den Punkt ${fehlend[0]} gibt es noch nicht. Lege ihn zuerst an, z. B. ${fehlend[0]}(1|2|3).`);
    const eben = wort ? /^ebene$/i.test(m[1]) : /^[A-Z]/.test(m[1]);
    if (n?.length === 2 && (!eben || !wort)) z = `${wort ? 'gerade' : m[1].toLowerCase()} durch ${n[0]} und ${n[1]}`;
    else if (n?.length === 3 && eben) z = `${wort ? 'ebene' : m[1]} durch ${n[0]}, ${n[1]} und ${n[2]}`;
  }
  // Punktprobe
  if ((m = new RegExp(`^(?:liegt\\s+)?(${NAME_P})\\s+(?:auf|in)\\s+(${NAME_K}|${NAME_P})\\s*\\??$`, 'i').exec(z))
    || (m = new RegExp(`^(${NAME_P})\\s*∈\\s*(\\S+)$`).exec(z))
    || ((m = new RegExp(`^O(${NAME_P})\\s*=\\s*(${NAME_K}|${NAME_P})$`).exec(z)) && ['gerade', 'ebene'].includes(U.get(m[2])?.art))) {
    const P = U.get(m[1]), o = U.get(m[2]);
    if (P?.art !== 'punkt') throw new Error(`${m[1]} ist kein Punkt.`);
    if (!['gerade', 'ebene'].includes(o?.art)) throw new Error(`${m[2]} ist keine Gerade und keine Ebene.`);
    return { art: 'probe', name: `${m[1]} ∈ ${m[2]}`, punkt: m[1], ziel: m[2] };
  }
  // Skalarprodukt, Orthogonalität, Winkel, Normalenvektor (nur Ergebnis, kein Rechenweg)
  const sw = skalarWinkel(roh, z, U);
  if (sw) return sw;
  // Betrag
  if ((m = /^\|(.+)\|$/.exec(z))) {
    const r = wert(m[1], U);
    if (!r.vektor) throw new Error('Zwischen die Betragsstriche gehört ein Vektor.');
    return { art: 'betrag', name: `|${m[1].trim()}|`, text: m[1].trim(), v: r.vektor };
  }
  // Gerade / Ebene durch Punkte
  if ((m = new RegExp(`^(?:(${NAME_K})|gerade)\\s+durch\\s+(${NAME_P})\\s+und\\s+(${NAME_P})$`, 'i').exec(z))) {
    const [A, B] = [m[2], m[3]].map((n) => { if (U.get(n)?.art !== 'punkt') throw new Error(`${n} ist kein Punkt.`); return U.get(n).p; });
    if (V.gleich(A, B)) throw new Error(`${m[2]} und ${m[3]} fallen zusammen; die Gerade ist nicht eindeutig.`);
    const name = m[1] || naechsterName(U, ['g', 'h', 'k', 'l']);
    return { art: 'gerade', name, stuetz: A, richtung: V.minus(B, A), parameter: freierParameter(U), stuetzText: `O${m[2]}`, richtungText: `${m[2]}${m[3]}` };
  }
  if ((m = new RegExp(`^(?:(${NAME_P})|ebene)\\s+durch\\s+(${NAME_P})\\s*,\\s*(${NAME_P})\\s*(?:,|und)\\s*(${NAME_P})$`, 'i').exec(z))) {
    const [A, B, C] = [m[2], m[3], m[4]].map((n) => { if (U.get(n)?.art !== 'punkt') throw new Error(`${n} ist kein Punkt.`); return U.get(n).p; });
    const E = ebeneParameter(A, V.minus(B, A), V.minus(C, A));
    const name = m[1] || naechsterName(U, ['E', 'F', 'G', 'H']);
    const v = vergeben(U), ps = ['r', 's', 'p', 'q', 'λ', 'μ'].filter((x) => !v.has(x) && !U.has(x));
    return { art: 'ebene', name, ...E, parameter: [ps[0] || 'r', ps[1] || 's'], stuetzText: `O${m[2]}`, uText: `${m[2]}${m[3]}`, vText: `${m[2]}${m[4]}`, form: 'parameter' };
  }
  // Parameterform x = … (auch ohne Namen: „x = OA + t·AB“)
  if ((m = new RegExp(`^(${NAME_K}|${NAME_P})\\s*:\\s*x\\s*=\\s*(.+)$`).exec(z)) || (m = /^()x\s*=\s*(.+)$/.exec(z))) {
    let [, name, rest] = m;
    const alle = [...new Set([...norm(rest).matchAll(/(?:^|[^A-Za-z])([a-zα-ω])(?![0-9a-z])/g)].map((x) => x[1]))];
    let kandidaten = alle.filter((n) => !U.has(n));
    let r = wert(rest, U, kandidaten);
    // Kein freier Buchstabe: ein Regler, der direkt vor einem Vektor steht (z. B. k·AB), ist hier der Parameter
    const noetig = /^[A-Z]/.test(name || '') ? 2 : 1; // Ebenen groß, Geraden klein
    if (r.vektor && Object.keys(r.par).length < noetig) {
      const regler = alle.filter((n) => U.get(n)?.art === 'zahl' && new RegExp(`(^|[^a-zA-Z0-9])${n}\\s*(\\*|\\(|O|[A-Z]|[a-z](?![a-z]))`).test(norm(rest)));
      if (regler.length) { kandidaten = [...kandidaten, ...regler]; r = wert(rest, U, kandidaten); }
    }
    if (!r.vektor) throw new Error('Rechts muss ein Vektorausdruck stehen.');
    const ps = Object.keys(r.par);
    if (!name) name = naechsterName(U, ps.length === 2 ? ['E', 'F', 'G', 'H'] : ['g', 'h', 'k', 'l']);
    if (ps.length === 1) {
      const u = r.par[ps[0]];
      if (V.nullvektor(u)) throw new Error('Der Richtungsvektor darf nicht der Nullvektor sein.');
      const tx = new RegExp(`^(.+?)\\+\\s*${ps[0]}\\s*\\*?\\s*(.+)$`).exec(norm(rest));
      return { art: 'gerade', name, stuetz: r.vektor, richtung: u, parameter: ps[0], ref: r.ref, stuetzText: tx?.[1].trim(), richtungText: tx?.[2].trim() };
    }
    if (ps.length === 2) {
      if (r.vektor.length !== 3) throw new Error('Eine Ebene gibt es nur im Raum.');
      const E = ebeneParameter(r.vektor, r.par[ps[0]], r.par[ps[1]]);
      return { art: 'ebene', name, ...E, parameter: ps, form: 'parameter', ref: r.ref };
    }
    throw new Error(ps.length ? 'Mehr als zwei Parameter: Das ist weder Gerade noch Ebene.' : 'Vor dem Richtungsvektor fehlt der Parameter, also ein Buchstabe wie t: x = OA + t·AB.');
  }
  // Koordinatenform E: 2x1 + x2 − x3 = 4
  if ((m = new RegExp(`^(${NAME_P})\\s*:\\s*(.*x[123].*)=(.+)$`).exec(z))) {
    const [, name, links, rechts] = m;
    const n = [NULL, NULL, NULL];
    const rest = links.replace(/([+-]?)\s*([\d./]*)\s*\*?\s*x([123])/g, (_, vz, k, i) => {
      let c = k ? liesZahl(k) : Bruch.von(1); if (vz === '-') c = c.neg();
      n[i - 1] = n[i - 1].plus(c); return '';
    }).trim();
    if (rest) throw new Error(`„${rest}“ verstehe ich in der Koordinatenform nicht.`);
    const d = wert(rechts, U);
    if (!d.zahl) throw new Error('Rechts muss eine Zahl stehen.');
    return { art: 'ebene', name, ...ebeneKoordinaten(n, d.zahl), form: 'koordinaten' };
  }
  // Punkte
  if ((m = new RegExp(`^(?:punkt\\s+)?(${NAME_P})\\s*\\(([^)]*)\\)$`, 'i').exec(z))) return { art: 'punkt', name: m[1], p: punktKoord(m[2].split(/[|;]/), U) };
  if ((m = new RegExp(`^punkt\\s+(${NAME_P})\\s+(\\S+)\\s+(\\S+)\\s+(\\S+)$`, 'i').exec(z))) return { art: 'punkt', name: m[1], p: punktKoord(m.slice(2), U) };
  if ((m = new RegExp(`^O(${NAME_P})\\s*=\\s*(.+)$`).exec(z)) && !['gerade', 'ebene'].includes(U.get(m[2].trim())?.art)) {
    const r = wert(m[2], U);
    if (!r.vektor || Object.keys(r.par || {}).length) throw new Error(`Rechts muss ein Vektor stehen, z. B. O${m[1]} = OA + AB.`);
    return { art: 'punkt', name: m[1], p: r.vektor, text: m[2].trim(), ortsvektor: true };
  }
  if ((m = new RegExp(`^(${NAME_P})\\s*=\\s*(.+)$`).exec(z))) {
    const r = wert(m[2], U);
    if (!r.vektor || Object.keys(r.par || {}).length) throw new Error(`Rechts muss der Ortsvektor von ${m[1]} stehen, z. B. ${m[1]} = OP + u.`);
    return { art: 'punkt', name: m[1], p: r.vektor, text: m[2].trim() };
  }
  // Zuweisung: Zahl oder Vektor mit Namen
  if ((m = new RegExp(`^(${NAME_K})\\s*=\\s*(.+)$`).exec(z))) {
    const r = wert(m[2], U);
    if (r.zahl) return { art: 'zahl', name: m[1], wert: r.zahl, text: m[2].trim() };
    return { art: 'vektor', name: m[1], v: r.vektor, text: m[2].trim(), ref: r.ref };
  }
  // Ausdruck ohne Namen (z. B. „OA“, „AB“, „OA + k·AB“)
  const r = wert(z, U);
  if (r.zahl) return { art: 'zahl', name: z, wert: r.zahl, text: z, ohneName: true };
  return { art: 'vektor', name: z.replace(/\s+/g, ''), v: r.vektor, text: z, ohneName: true, ref: r.ref };
}

// ---------- Skalarprodukt und Winkel ----------
// An Kommas oder Rechenzeichen auf oberster Klammerebene trennen
function oben(s, zeichen) {
  const teile = []; let tiefe = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') tiefe++; else if (s[i] === ')') tiefe--;
    else if (!tiefe && zeichen.includes(s[i])) { teile.push([s.slice(start, i), i]); start = i + 1; }
  }
  teile.push([s.slice(start), s.length]);
  return teile;
}
const vektorOder = (t, U) => { try { const r = wert(t, U); return r.vektor && !Object.keys(r.par || {}).length ? r.vektor : null; } catch (e) { if (e instanceof Fehlt) throw e; return null; } };
const objektArt = (t, U) => { const o = U.get(String(t).trim()); return o && ['gerade', 'ebene'].includes(o.art) ? o : null; };
// Zwei Argumente: „(u, v)“, „u und v“, „u, v“
function zwei(rest) {
  let r = rest.trim();
  if (/^\(.*\)$/.test(r) && oben(r.slice(1, -1), ',;').length === 2) r = r.slice(1, -1);
  const k = oben(r, ',;');
  if (k.length === 2) return [k[0][0].trim(), k[1][0].trim()];
  const u = /^(.+?)\s+und\s+(.+)$/.exec(r);
  return u ? [u[1].trim(), u[2].trim()] : null;
}
function skalarWinkel(roh, z, U) {
  let m, a;
  const t = z.replace(/∘/g, '*');
  // Betragsquadrat (R4): |a|², |a|^2, a², a^2 → |a|² = a·a; angezeigt wird immer |a|² (Stufe 2, Andreas 16.12.2026)
  if ((m = /^(?:\|(.+)\||(.+?))\s*(?:²|\^\s*\{\s*2\s*\}|\^\s*\(\s*2\s*\)|\^\s*2)$/.exec(t))) {
    const innen = (m[1] ?? m[2]).trim();
    let u = null;
    try { u = vektorOder(innen, U); } catch { u = null; }
    if (u) return { art: 'skalarprodukt', name: `|${innen}|²`, texte: [innen, innen], u, v: u, quadrat: true };
  }
  // Winkel / Schnittwinkel
  if ((m = /^(?:der\s+)?(?:schnitt)?winkel\s*(?:zwischen|von)?\s*(.+)$/i.exec(t)) || (m = /^∠\s*(.+)$/.exec(t))) {
    if ((a = zwei(m[1]))) {
      const [g, h] = a.map((x) => objektArt(x, U));
      if (g && h) return { art: 'schnittwinkel', name: `∠(${g.name},${h.name})`, a: g.name, b: h.name };
      const [u, v] = a.map((x) => vektorOder(x, U));
      if (u && v) {
        if (u.length !== v.length) throw new Error('Ein Vektor der Ebene und ein Vektor des Raums passen nicht zusammen.');
        if (V.nullvektor(u) || V.nullvektor(v)) throw new Error('Der Nullvektor hat keine Richtung, also auch keinen Winkel.');
        return { art: 'winkel', name: `∠(${a[0]},${a[1]})`, texte: a, u, v };
      }
      throw new Error('Winkel gibt es zwischen zwei Vektoren oder zwischen Geraden und Ebenen, z. B. winkel(u, v) oder Winkel zwischen g und h.');
    }
  }
  // Normalenvektor zu zwei Vektoren oder einer Ebene
  if ((m = /^normalen(?:vektor)?\s*(?:zu|von)?\s*(.+)$/i.exec(t))) {
    const E = objektArt(m[1].replace(/^\((.*)\)$/, '$1'), U);
    if (E?.art === 'ebene') return { art: 'normale', name: `n(${E.name})`, texte: [E.name], n: E.n, ebene: E.name };
    if ((a = zwei(m[1]))) {
      const [u, v] = a.map((x) => vektorOder(x, U));
      if (u && v && u.length === 3 && v.length === 3) return { art: 'normale', name: `n(${a[0]},${a[1]})`, texte: a, u, v };
    }
    throw new Error('Normalenvektor zu zwei Vektoren im Raum, z. B. normalenvektor(u, v), oder zu einer Ebene.');
  }
  // Orthogonal?
  if ((m = /^(.+?)\s*⊥\s*(.+?)\s*\??$/.exec(t)) || (m = /^(?:sind\s+|ist\s+)?(.+?)\s+(?:und|zu)\s+(.+?)\s+(?:orthogonal|senkrecht)\s*\??$/i.exec(t))
    || (m = /^(?:ist\s+)?(.+?)\s+(?:orthogonal|senkrecht)\s+zu\s+(.+?)\s*\??$/i.exec(t)) || ((m = /^(?:orthogonal|senkrecht)\s*(.+)$/i.exec(t)) && (m = [null, ...(zwei(m[1]) || [])]) && m[2])) {
    const [g, h] = [m[1], m[2]].map((x) => objektArt(x, U));
    if (g && h) return { art: 'orthogonal', name: `${g.name}⊥${h.name}`, texte: [g.name, h.name], u: g.art === 'gerade' ? g.richtung : g.n, v: h.art === 'gerade' ? h.richtung : h.n, objekte: [g.art, h.art] };
    const [u, v] = [m[1], m[2]].map((x) => vektorOder(x, U));
    if (u && v) {
      if (u.length !== v.length) throw new Error('Ein Vektor der Ebene und ein Vektor des Raums passen nicht zusammen.');
      return { art: 'orthogonal', name: `${m[1].trim()}⊥${m[2].trim()}`, texte: [m[1].trim(), m[2].trim()], u, v };
    }
    throw new Error('Orthogonal prüft man für zwei Vektoren oder zwei Geraden, z. B. u ⊥ v.');
  }
  // Skalarprodukt: u·v, AB·BC, (1|2|3)·(3|0|−1), „Skalarprodukt von u und v“
  if ((m = /^skalarprodukt\s*(?:von|aus)?\s*(.+)$/i.exec(t)) && (a = zwei(m[1]))) {
    const [u, v] = a.map((x) => vektorOder(x, U));
    if (u && v && u.length === v.length) return { art: 'skalarprodukt', name: `${a[0]}·${a[1]}`, texte: a, u, v };
    throw new Error('Das Skalarprodukt braucht zwei Vektoren, z. B. Skalarprodukt von u und v.');
  }
  if (/[=:|]/.test(t.replace(/\([^()]*\)/g, ''))) return null;
  for (const [links, i] of oben(t, '*').slice(0, -1)) {
    const u = vektorOder(links, U), v = u && vektorOder(t.slice(i + 1), U);
    if (u && v) {
      if (u.length !== v.length) throw new Error('Ein Vektor der Ebene und ein Vektor des Raums passen nicht zusammen.');
      return { art: 'skalarprodukt', name: `${links.trim()}·${t.slice(i + 1).trim()}`, texte: [links.trim(), t.slice(i + 1).trim()], u, v };
    }
  }
  return null;
}

// Alle Zeilen auswerten. Fehlerhafte Zeilen blockieren die anderen nicht.
export function auswerten(zeilen) {
  const U = new Map();
  const objekte = zeilen.map((zeile, i) => {
    if (!zeile.trim()) return { zeile, leer: true, index: i };
    try {
      const o = zeileLesen(dezimalAussen(dezimal(zeile)), U);
      if (['gleichung', 'wert', 'grenzwert', 'integral', 'ungleichung', 'mengelogik', 'skalarprodukt', 'winkel', 'schnittwinkel', 'orthogonal', 'normale', 'spurpunkte'].includes(o.art)) o.name = `#${i}`;
      if (o.name === 'O') throw new Error('O ist der Koordinatenursprung.');
      if (U.has(o.name)) throw new Error(o.art === 'probe' ? 'Diese Punktprobe steht schon in der Liste.' : `Den Namen ${o.name} gibt es schon.`);
      U.set(o.name, o);
      return { zeile, ...o, index: i };
    } catch (e) {
      return e instanceof Fehlt ? { zeile, fehlt: [e.name_], fehler: e.message, index: i } : { zeile, fehler: e.message, index: i };
    }
  });
  objekte.giac = [];
  try { loesen(objekte, U); } catch (e) { /* Ergebnisse fehlen dann einzeln */ }
  return objekte;
}

// Eine neue Zeile prüfen; fehlende Regler werden als „k = 1“ davor ergänzt.
// Liefert { zeilen: [neue Zeilen], objekt } oder { fehler }.
const letztes = (a) => a[a.length - 1]; // statt .at(-1): läuft auch auf älteren iPads
export function ergaenze(bestehend, zeile) {
  const neu = [];
  let z = zeile, umgedeutet = null;
  for (let runde = 0; runde < 8; runde++) {
    const r = letztes(auswerten([...bestehend, ...neu, z]));
    if (r.fehlt) { neu.push(`${r.fehlt[0]} = 1`); continue; }
    if (r.fehler) return { fehler: r.fehler };
    if (!umgedeutet) {
      const k = korrigieren(r, z, auswerten([...bestehend, ...neu]));
      if (k) {
        const r2 = letztes(auswerten([...bestehend, ...neu, k.zeile]));
        if (!r2.fehler || r2.fehlt) { umgedeutet = k; z = k.zeile; continue; }
      }
    }
    return { zeilen: [...neu, z], objekt: r, umgedeutet };
  }
  return { fehler: 'Zu viele unbekannte Namen.' };
}

// Nur für neue Eingaben: Die Werkstatt verzeiht fachlich ungenaue Schreibweisen, übernimmt sie aber
// in korrekter Form und sagt, was sie geändert hat (alte Zeilen bleiben, wie sie sind).
function korrigieren(r, zeile, vorher) {
  if (r.umdeutung) return { zeile: r.umdeutung, grund: '' };
  if (r.art === 'punkt' && r.text && !r.ortsvektor) {
    const z = `O${r.name} = ${r.text}`;
    return { zeile: z, grund: '' };
  }
  const andere = vorher.filter((o) => !o.fehler && (o.art === 'gerade' || o.art === 'ebene'));
  const belegt = new Set(andere.flatMap((x) => [].concat(x.parameter || [])));
  const meine = r.art === 'gerade' ? [r.parameter] : r.art === 'ebene' && r.parameter ? [].concat(r.parameter) : [];
  const doppelt = meine.filter((p) => belegt.has(p));
  if (!doppelt.length || !/=/.test(zeile)) return null;
  const frei = ['t', 's', 'r', 'p', 'q', 'λ', 'μ'].filter((x) => !belegt.has(x) && !meine.includes(x));
  const i = zeile.indexOf('=');
  let rechts = zeile.slice(i + 1);
  const ersetzt = doppelt.map((p, j) => { rechts = rechts.replace(new RegExp(`(^|[^A-Za-z])${p}(?![A-Za-z0-9])`, 'g'), `$1${frei[j]}`); return [p, frei[j]]; });
  const wer = (p) => andere.find((x) => [].concat(x.parameter || []).includes(p)).name;
  return { zeile: zeile.slice(0, i + 1) + rechts, grund: `(${ersetzt.map(([p]) => `${p} gehört schon zu ${wer(p)}`).join(', ')})` };
}
