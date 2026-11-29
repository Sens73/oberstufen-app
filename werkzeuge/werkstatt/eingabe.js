// Eingabe der Werkstatt: eine Zeile in Schulschreibweise oder einfacher Alltagssprache.
// Bausteine (Atome): Zahl (Regler), Punkt, Vektor; daraus Geraden und Ebenen als Ausdruck mit Parameter.
//   A(2|1|3) · Punkt A 2 1 3 · Q = OP + u            Punkte
//   OA · AB · (1|2|3) · OA + k·AB · u = AB           Vektoren (mit oder ohne Namen)
//   k = 2                                            Zahl, als Regler; fehlt k in „k·AB“, entsteht er von selbst
//   g: x = OA + t·AB · g durch A und B · Gerade durch A und B
//   E: x = OA + r·AB + s·AC · E durch A, B und C · E: 2x1 + x2 − x3 = 4
//   OP = g · P auf g · liegt P in E?                 Punktprobe
//   |AB| · |u|                                       Betrag
// lies(zeilen) liefert für jede Zeile ein Objekt oder { fehler } bzw. { fehlt: [Namen fehlender Regler] }.
import { Bruch, NULL, lies as liesZahl } from '../../kern/bruch.js';
import * as V from '../../kern/vektor.js';
import { ebeneParameter, ebeneKoordinaten } from './geometrie.js';

const NAME_P = "[A-Z][0-9]?'?";           // Punkt, Ebene
const NAME_K = '[a-z][0-9]?';             // Vektor, Zahl, Gerade
const KOMMA = 'Dezimalzahlen bitte mit Punkt schreiben, z. B. 1.5. Das Komma trennt die Koordinaten.';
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
      const A = a.text === 'O' ? [NULL, NULL, NULL] : U.get(a.text).p;
      out.push({ t: 'vek', v: V.minus(U.get(b.text).p, A), ref: [a.text, b.text] });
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
        if (t.werte.length !== 3) throw new Error('Ein Vektor im Raum hat drei Koordinaten, z. B. (1|2|3).');
        if (vektor) throw new Error('Zwei Vektoren kann man so nicht multiplizieren.');
        vektor = t.werte.map((w) => { const r = wert(w, U, null, true); if (!r.zahl) throw new Error(`„${w}“ ist keine Zahl.`); ref.push(...r.ref); return r.zahl; });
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
      term = { vektor: [NULL, NULL, NULL], par: { [par]: V.mal(faktor, vektor) } };
    } else term = vektor ? { vektor: V.mal(faktor, vektor), par: {} } : { zahl: faktor };
    if (!summe) summe = term;
    else if (summe.zahl && term.zahl) summe = { zahl: summe.zahl.plus(term.zahl) };
    else if (summe.vektor && term.vektor) {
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
  if (teile.length === 1 && (teile[0].match(/,/g) || []).length === 2) teile = teile[0].split(',');
  if (teile.length !== 3) throw new Error('Ein Punkt im Raum hat drei Koordinaten, z. B. A(1|2|3).');
  return teile.map((t) => { const r = wert(t, U, null, true); if (!r.zahl) throw new Error(`„${t}“ ist keine Zahl.`); return r.zahl; });
};
const vergeben = (U) => new Set([...U.values()].flatMap((o) => (o.art === 'gerade' ? [o.parameter] : o.art === 'ebene' && o.parameter ? [].concat(o.parameter) : [])));
const freierParameter = (U) => { const v = vergeben(U); return ['t', 's', 'r', 'p', 'q', 'λ', 'μ'].find((p) => !v.has(p) && !U.has(p)) || 't'; };
const naechsterName = (U, vorschlag) => { for (const n of vorschlag) if (!U.has(n)) return n; return vorschlag[0] + '1'; };

export function zeileLesen(zeile, U) {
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
    const alle = [...new Set(norm(rest).match(/(?<![A-Za-z])[a-zα-ω](?![0-9a-z])/g) || [])];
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

// Alle Zeilen auswerten. Fehlerhafte Zeilen blockieren die anderen nicht.
export function auswerten(zeilen) {
  const U = new Map();
  return zeilen.map((zeile, i) => {
    if (!zeile.trim()) return { zeile, leer: true, index: i };
    try {
      const o = zeileLesen(zeile, U);
      if (o.name === 'O') throw new Error('O ist der Koordinatenursprung.');
      if (U.has(o.name)) throw new Error(o.art === 'probe' ? 'Diese Punktprobe steht schon in der Liste.' : `Den Namen ${o.name} gibt es schon.`);
      U.set(o.name, o);
      return { zeile, ...o, index: i };
    } catch (e) {
      return e instanceof Fehlt ? { zeile, fehlt: [e.name_], fehler: e.message, index: i } : { zeile, fehler: e.message, index: i };
    }
  });
}

// Eine neue Zeile prüfen; fehlende Regler werden als „k = 1“ davor ergänzt.
// Liefert { zeilen: [neue Zeilen], objekt } oder { fehler }.
export function ergaenze(bestehend, zeile) {
  const neu = [];
  for (let runde = 0; runde < 4; runde++) {
    const r = auswerten([...bestehend, ...neu, zeile]).at(-1);
    if (r.fehlt) { neu.push(`${r.fehlt[0]} = 1`); continue; }
    if (r.fehler) return { fehler: r.fehler };
    const k = korrigieren(r, zeile, auswerten([...bestehend, ...neu]));
    if (k) {
      const r2 = auswerten([...bestehend, ...neu, k.zeile]).at(-1);
      if (!r2.fehler) return { zeilen: [...neu, k.zeile], objekt: r2, umgedeutet: k };
    }
    return { zeilen: [...neu, zeile], objekt: r };
  }
  return { fehler: 'Zu viele unbekannte Namen.' };
}

// Nur für neue Eingaben: Die Werkstatt verzeiht fachlich ungenaue Schreibweisen, übernimmt sie aber
// in korrekter Form und sagt, was sie geändert hat (alte Zeilen bleiben, wie sie sind).
function korrigieren(r, zeile, vorher) {
  if (r.art === 'punkt' && r.text && !r.ortsvektor) {
    const z = `O${r.name} = ${r.text}`;
    return { zeile: z, grund: `Ein Punkt ist kein Vektor: Links steht der Ortsvektor O${r.name}.` };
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
  return { zeile: zeile.slice(0, i + 1) + rechts, grund: ersetzt.map(([p, n]) => `${p} ist schon bei ${wer(p)} vergeben, darum ${n}`).join('; ') + ': Verschiedene Geraden und Ebenen brauchen verschiedene Parameter.' };
}
