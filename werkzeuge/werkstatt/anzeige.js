// Anzeige der Bausteine Funktion, Gleichung, Gleichungssystem, Funktionswert, Grenzwert, Strecke, Vieleck
// in Schulschreibweise (MathML) und ihre Zeichnung im ebenen Koordinatensystem.
import { Bruch } from '../../kern/bruch.js';
import { math, row, mi, mo, mn, zahl } from '../../kern/mathml.js';
import { baumML, summeML, nullstelleML, nameML, funktionsnameML, rund, wertZahl } from '../../kern/term.js';
import { blockHTML } from '../../kern/darstellung.js';
import { inBedingung, summeFuer } from './analysis.js';

const m = (x) => math(x);
const mtextGrau = (t) => `<mtext>${t}</mtext>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const REL = (b, v) => {
  if (b.nur) return row(mi(v), mo('='), zahl(b.nur));
  if (b.ausser) return row(mi(v), mo('≠'), zahl(b.ausser));
  if (b.lo !== null && b.hi !== null) return row(zahl(b.lo), mo(b.loIncl ? '≤' : '<'), mi(v), mo(b.hiIncl ? '≤' : '<'), zahl(b.hi));
  if (b.lo !== null) return row(mi(v), mo(b.loIncl ? '≥' : '>'), zahl(b.lo));
  return row(mi(v), mo(b.hiIncl ? '≤' : '<'), zahl(b.hi));
};
const kopfML = (o) => row(funktionsnameML(o.name, o.schar || null, 0), mo('('), mi(o.variable), mo(')'));
export const oderListe = (teile) => teile.join(`<span class="oder"> oder </span>`);

// ---------- Funktion ----------
export function funktionML(o) {
  const name = o.abgeleitet ? row(mtextName(o.name), mo('=')) : row(kopfML(o), mo('='));
  let rechts;
  if (o.stuecke.length === 1 && !o.stuecke[0].bed) rechts = o.abgeleitet ? summeML(o.aktuell ? o.aktuell[0] : o.stuecke[0].summe, o.variable) : baumML(o.stuecke[0].baum);
  else {
    const zeilen = o.stuecke.map((s) => `<mtr><mtd columnalign="left">${baumML(s.baum)}</mtd><mtd columnalign="left">${row(mo(','), '<mspace width="0.6em"/>', REL(s.bed, o.variable))}</mtd></mtr>`).join('');
    rechts = row(mo('{'), `<mtable columnspacing="0.8em" rowspacing="0.2em">${zeilen}</mtable>`);
  }
  let html = m(row(name, rechts));
  if (o.bestimmt && o.aktuell) html += ` ${m(row(mo('='), summeML(o.aktuell[0], o.variable)))}`;
  if (o.offen && o.offen.length) html += ` <small class="grau">${o.offen.map(esc).join(', ')} noch offen</small>`;
  return html;
}
function mtextName(n) {
  const mm = /^([a-z])(?:_?([a-z0-9.\-]+))?([′']*)\((\w)\)$/.exec(n.replace(/′/g, "'"));
  if (!mm) return mi(n);
  return row(funktionsnameML(mm[1], mm[2] || null, mm[3].length), mo('('), mi(mm[4]), mo(')'));
}

// ---------- Gleichung ----------
export function gleichungML(o, ausdruckML) {
  return o.typ === 'vektor' ? m(row(ausdruckML(o.links), mo('='), ausdruckML(o.rechts))) : m(row(baumML(o.L), mo('='), baumML(o.R)));
}
const wertMLsauber = (v) => {
  if (v instanceof Bruch) return zahl(v);
  const teile = [];
  if (!v.c.null) teile.push(zahl(v.c));
  for (const [n, k] of Object.entries(v.k)) { if (teile.length || k.negativ) teile.push(mo(k.negativ ? '−' : '+')); teile.push(row(k.betrag().eins ? '' : zahl(k.betrag()), nameML(n))); }
  return teile.length ? row(...teile) : mn('0');
};
// Lösung als HTML (ohne die Gleichung selbst); mitUebernehmen: Knopf, der einen Regler auf den Wert setzt
export function loesungHTML(o) {
  const l = o.loesung;
  if (!l) return '';
  const u = l.unbekannte || [];
  // Gleichungen in Variablen (x, x1, …): Lösungsmenge 𝕃 = {…}; Bedingungen und Vektorgleichungen bestimmen benannte Buchstaben (a = …)
  const mitL = !!(o.variablen && o.variablen.length) && !l.regler;
  const L = (inhalt) => m(row(mi('𝕃'), mo('='), mo('{'), inhalt, mo('}')));
  const tupel = (teile) => (teile.length === 1 ? teile[0] : row(mo('('), ...teile.flatMap((t, i) => (i ? [mo('|'), t] : [t])), mo(')')));
  if (mitL) {
    if (l.art === 'keine') return L('');
    if (l.art === 'alle' && u.length === 1) return m(row(mi('𝕃'), mo('='), mi('ℝ')));
    if (l.art === 'nullstellen') return `${L(row(...l.nullstellen.flatMap((n, i) => (i ? [mo(';'), nullstelleML(n)] : [nullstelleML(n)]))))}${l.bereich ? ` <small class="grau">(gesucht für ${l.bereich[0]} ≤ ${esc(u[0])} ≤ ${l.bereich[1]})</small>` : ''}`;
    if (l.art === 'eindeutig') return L(tupel(u.map((n) => zahl(l.werte[n]))));
    if (l.art === 'bereiche') {
      const R = { '<': '<', '>': '>', '<=': '≤', '>=': '≥', '=': '=' };
      const bereich = (b) => {
        if (b.length === 2) { const lo = b.find((x) => x.op === '>' || x.op === '>='), hi = b.find((x) => x.op === '<' || x.op === '<='); if (lo && hi) return row(summeML(lo.w), mo(lo.op === '>' ? '<' : '≤'), nameML(u[0]), mo(R[hi.op]), summeML(hi.w)); }
        return row(...b.flatMap((x, k) => [k ? mo('∧') : '', nameML(u[0]), mo(R[x.op]), summeML(x.w)]));
      };
      return L(row(nameML(u[0]), mo('|'), ...l.bereiche.flatMap((b, k) => (k ? [mo('∨'), bereich(b)] : [bereich(b)]))));
    }
    if (l.art === 'mengen') return L(row(...l.tupel.flatMap((t, i) => (i ? [mo(';'), tupel(t.map((x) => summeML(x)))] : [tupel(t.map((x) => summeML(x)))]))));
    if (l.art === 'unendlich') {
      const par = {}; l.frei.forEach((n, i) => { par[n] = ['t', 's', 'r', 'q'][i] || `t${i}`; });
      const wert = (v) => wertMLsauber({ c: v.c, k: Object.fromEntries(Object.entries(v.k).map(([n, k]) => [par[n], k])) });
      return L(row(tupel(u.map((n) => wert(l.werte[n]))), mo('|'), ...Object.values(par).flatMap((p, i) => (i ? [mo(','), mi(p)] : [mi(p)])), mo('∈'), mi('ℝ')));
    }
  }
  switch (l.art) {
    case 'rechnet': return '<span class="grau">wird berechnet …</span>';
    case 'giactext': return `<span class="grau">${esc(l.text)}</span>`;
    case 'aussage': return l.wahr ? '<span class="ja">wahr</span>' : '<span class="nein">falsch</span>';
    case 'fehler': return `<span class="grau">${esc(l.text)}</span>`;
    case 'offen': return `<span class="grau">${l.namen.map(esc).join(', ')} noch offen</span>`;
    case 'nichtlinear': return '<span class="grau">Diese Gleichung kann ich noch nicht lösen.</span>';
    case 'keine': return '<span class="nein">keine Lösung</span>';
    case 'alle': return `<span class="ja">für jedes ${esc(u[0] || 'x')} erfüllt</span>`;
    case 'intervall': return '<span class="ja">auf einem ganzen Abschnitt erfüllt</span>';
    case 'nullstellen': {
      const v = u[0];
      const t = oderListe(l.nullstellen.map((n) => m(row(nameML(v), n.exakt ? mo('=') : '', nullstelleML(n)))));
      return `${m(mo('⇒'))} ${t}${l.bereich ? ` <small class="grau">(gesucht für ${l.bereich[0]} ≤ ${esc(v)} ≤ ${l.bereich[1]})</small>` : ''}`;
    }
    case 'eindeutig': {
      const t = u.map((n) => m(row(nameML(n), mo('='), zahl(l.werte[n])))).join(', ');
      const knopf = l.regler && u.length === 1 ? ` <button class="mini weg" data-uebernehmen="${esc(u[0])}=${l.werte[u[0]].z}/${l.werte[u[0]].n}">Regler ${esc(u[0])} so einstellen</button>` : '';
      return `${m(mo('⇒'))} ${t}${knopf}`;
    }
    case 'unendlich': {
      const frei = l.frei.map((n) => m(nameML(n))).join(', ');
      const t = u.filter((n) => !l.frei.includes(n)).map((n) => m(row(nameML(n), mo('='), wertMLsauber(l.werte[n])))).join(', ');
      const knopf = !(o.variablen && o.variablen.length) && o.typ !== 'vektor' ? ` <button class="mini weg" data-regler-neu="${esc(l.frei[0])}">${esc(l.frei[0])} als Regler</button>` : '';
      return `<span class="ja">unendlich viele Lösungen:</span> ${frei} beliebig${t ? `, ${t}` : ''}${knopf}`;
    }
    case 'mengen': return `${m(mo('⇒'))} ${oderListe(l.tupel.map((t) => m(row(...u.flatMap((n, i) => (i ? [mo(','), nameML(n), mo('='), summeML(t[i])] : [nameML(n), mo('='), summeML(t[i])]))))))}`;
    default: return '';
  }
}

// Gleichungssysteme (mehr als eine Gleichung): eigene Ansicht wie im Heft, ohne Zeilennummern
export function systemeHTML(objekte, ausdruckML, optionen = { ebenen: new Set() }) {
  const gesehen = new Set(), bloecke = [];
  for (const o of objekte) {
    if (o.art !== 'gleichung' || o.fehler || !o.loesung || !o.loesung.gruppe || o.loesung.gruppe.length < 2 || gesehen.has(o.loesung.gruppe[0])) continue;
    const gr = o.loesung.gruppe;
    gesehen.add(gr[0]);
    const zeilen = gr.map((g) => (g.typ === 'vektor'
      ? { links: ausdruckML(g.links), rechts: ausdruckML(g.rechts) }
      : { links: baumML(g.L), rechts: baumML(g.R) }));
    const raum = o.loesung.zeilen && o.loesung.zeilen.length === gr.length && (o.loesung.unbekannte || []).join() === 'x1,x2,x3';
    const haken = raum ? `<label class="haken"><input type="checkbox" data-lgs-ebenen="${esc(o.name)}" ${optionen.ebenen.has(o.name) ? 'checked' : ''}> als Ebenen im Raum zeigen</label>` : '';
    bloecke.push(`<li>${blockHTML({ art: 'gleichungen', zeilen })}<p class="lgs-loesung">${loesungHTML(o)}</p>${haken}</li>`);
  }
  if (!bloecke.length) return '';
  return `<details class="schnitte" open><summary>Gleichungssystem${bloecke.length > 1 ? 'e' : ''}</summary><ul class="lgs">${bloecke.join('')}</ul></details>`;
}

// ---------- Funktionswert, Grenzwert ----------
export function wertHTML(o) {
  const e = o.ergebnis || {};
  const links = baumML(o.baum);
  if (e.fehler) return `${m(links)} <span class="grau">${esc(e.fehler)}</span>`;
  if (e.offen) return `${m(links)} <span class="grau">${e.offen.map(esc).join(', ')} noch offen</span>`;
  if (e.exakt) return m(row(links, mo('='), zahl(e.exakt)));
  return m(row(links, mo('≈'), mn(rund(e.zahl, 3))));
}
export function grenzwertHTML(o) {
  const e = o.ergebnis || {};
  const ziel = typeof o.x0 === 'number' ? row(o.x0 < 0 ? mo('−') : '', mi('∞')) : zahl(o.x0);
  const unter = row(mi(o.v), mo('→'), o.seite ? `<msup>${ziel}${mo(o.seite < 0 ? '−' : '+')}</msup>` : ziel);
  const lim = row(`<munder>${mi('lim')}${unter}</munder>`, baumML(o.baum));
  const wert = (r) => (r.unendlich ? row(r.unendlich < 0 ? mo('−') : '', mi('∞')) : r.exakt ? zahl(r.exakt) : r.existiertNicht || !isFinite(r.zahl) ? mtextGrau('existiert nicht') : row(mo('≈'), mn(rund(r.zahl, 3))));
  if (e.fehler) return `${m(lim)} <span class="grau">${esc(e.fehler)}</span>`;
  if (e.existiertNicht) {
    const z = e.links && e.rechts ? ` <small class="grau">(von links ${m(wert(e.links))}, von rechts ${m(wert(e.rechts))})</small>` : '';
    return `${m(lim)} <span class="nein">existiert nicht</span>${z}`;
  }
  if (e.unendlich) return m(row(lim, mo('='), wert(e)));
  return e.exakt ? m(row(lim, mo('='), wert(e))) : m(row(lim, wert(e)));
}

// ---------- Strecke, Vieleck ----------
const WORT = { 3: 'Dreieck', 4: 'Viereck', 5: 'Fünfeck', 6: 'Sechseck' };
export function streckeHTML(o) { return `Strecke ${m(`<mover accent="true">${row(...o.punkte.map(mi))}<mo stretchy="true">‾</mo></mover>`)}`; }
export function vieleckHTML(o) { return `${WORT[o.punkte.length] || 'Vieleck'} ${m(row(...o.punkte.map(mi)))}`; }

// ---------- Zeichnung (ebenes Koordinatensystem) ----------
// werte: Regler und bestimmte Buchstaben (Map Name → Summe)
export function graphObjekt(o, werte, farbe) {
  const punkte = [];
  o.stuecke.forEach((s, i) => {
    const b = s.bed;
    if (!b || !(b.nur || b.ausser)) return;
    const t = summeFuer(o, werte, i, 0, null);
    const x = (b.nur || b.ausser).zahl();
    const y = b.nur ? wertZahl(t, { [o.variable]: x }) : (wertZahl(t, { [o.variable]: x - 1e-7 }) + wertZahl(t, { [o.variable]: x + 1e-7 })) / 2;
    if (isFinite(y)) punkte.push({ x, y, hohl: !!b.ausser });
  });
  const abschnitte = o.stuecke.filter((s) => !(s.bed && s.bed.nur)).map((s) => {
    const i = o.stuecke.indexOf(s);
    const b = s.bed;
    const t = summeFuer(o, werte, i, 0, null);
    const f = (x) => (inBedingung(b, x) ? wertZahl(t, { [o.variable]: x }) : NaN);
    return { f, lo: b && b.lo !== null ? b.lo.zahl() : -Infinity, hi: b && b.hi !== null ? b.hi.zahl() : Infinity, loIncl: b ? b.loIncl : false, hiIncl: b ? b.hiIncl : false, rand: !!b && !b.ausser };
  });
  const name = o.abgeleitet ? o.name.replace(/\(.*$/, '') : o.schar ? `${o.name}_${o.schar}` : o.name;
  return { art: 'graph', abschnitte, punkte, name, nameHTML: m(o.abgeleitet ? mtextKurz(o.name) : funktionsnameML(o.name, o.schar || null, 0)), farbe };
}
function mtextKurz(n) {
  const mm = /^([a-z])(?:_?([a-z0-9.\-]+))?([′']*)/.exec(n.replace(/′/g, "'"));
  return mm ? funktionsnameML(mm[1], mm[2] || null, mm[3].length) : mi(n);
}

// ---------- Integral ----------
export function integralHTML(o, rechenwerkStatus) {
  const e = o.ergebnis || {};
  const grenze = (g) => (g === null ? '' : typeof g === 'number' ? row(g < 0 ? mo('−') : '', mi('∞')) : baumML(g));
  const u = o.uneigentlich;
  const zeichen = o.a === null ? mo('∫') : `<msubsup>${mo('∫')}${u && u.unten ? mi(u.v) : grenze(o.a)}${u && !u.unten ? mi(u.v) : grenze(o.b)}</msubsup>`;
  // uneigentlich: lim davor, Grenze als Variable (Andreas 06.12.)
  const lim = u ? `<munder>${mo('lim')}${row(mi(u.v), mo('→'), u.ziel.includes('∞') ? row(u.ziel.startsWith('-') ? mo('−') : '', mi('∞')) : u.seite ? `<msup>${mn(u.ziel.replace('.', ','))}${mo(u.seite < 0 ? '−' : '+')}</msup>` : mn(u.ziel.replace('.', ',')))}</munder>` : '';
  const links = row(lim, zeichen, baumML(o.baum), '<mspace width="0.2em"/>', mi('d'), mi(o.v));
  if (e.fehler) return `${m(links)} <span class="grau">${esc(e.fehler)}</span>`;
  if (e.offen) return `${m(links)} <span class="grau">${e.offen.map(esc).join(', ')} noch offen</span>`;
  if (e.rechnet) return `${m(links)} <span class="grau">${rechenwerkStatus === 'fehler' ? 'Das Rechenwerk konnte nicht geladen werden.' : 'wird berechnet …'}</span>`;
  if (e.nichtGeschlossen) return `${m(links)} <span class="grau">Dafür gibt es keine geschlossene Stammfunktion.</span>`;
  if (e.stammfunktion) return m(row(links, mo('='), summeML(e.stammfunktion, o.v), mo('+'), mi('C')));
  if (e.divergent) return `${m(links)} <span class="nein">existiert nicht</span> <small class="grau">(wächst über alle Grenzen)</small>`;
  if (e.exakt) return m(row(links, mo('='), summeML(e.exakt, o.v), e.exakt.konst !== null ? '' : row(mo('≈'), mn(rund(e.zahl, 3)))));
  return m(row(links, mo('≈'), mn(rund(e.zahl, 3))));
}

// ---------- Ungleichung, Mengen und Logik ----------
export function ungleichungML(o) { return m(row(baumML(o.L), mo(o.op), baumML(o.R))); }
export function mengeLogikHTML(o, formelText) {
  const e = o.ergebnis || {};
  const links = formelText(o.text, true);
  switch (e.art) {
    case 'rechnet': return `${links} <span class="grau">wird berechnet …</span>`;
    case 'wahr': return `${links} <span class="ja">wahr</span>`;
    case 'falsch': return `${links} <span class="nein">falsch</span>`;
    case 'menge': return `${links} ${m(row(mo('='), mo('{'), ...e.elemente.flatMap((x, k) => (k ? [mo(';'), mn(x.replace('.', ','))] : [mn(x.replace('.', ','))])), mo('}')))}`;
    case 'giactext': return `${links} ${m(mo('='))} ${esc(e.text)}`;
    default: return `${links} <small class="grau">(nur zum Aufschreiben, rechnen kann ich das noch nicht)</small>`;
  }
}
