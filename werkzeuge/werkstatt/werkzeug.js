// Werkstatt: frei veranschaulichen und rechnen. Eine Eingabezeile mit Vorschlägen, eine Objektliste
// (farbiger Kreis = ein-/ausblenden), Schnitte automatisch, Lösungswege nur auf Knopfdruck.
import { muster } from './muster.js';
import { hilfeFiltern, REGELN, vorschlagListe, katalogEintraege } from './hilfe.js';
import { spurpunkte, spurBefunde, sML } from './rechenwege/spur.js';
import { winkelWeg, normaleWeg, winkelBild } from './rechenwege/skalar.js';
import { zeigeRechenweg } from '../../kern/darstellung.js';
import { zahlen, kollinear } from '../../kern/vektor.js';
import { math, row, mi, mo, mn, mtext, zahl, spalte, pfeil, punkt, linear, mitDezimal } from '../../kern/mathml.js';
import { wurzel, wurzelML, ungefaehr } from '../../kern/wurzel.js';
import * as W from '../../kern/winkel.js';
import { auswerten, ergaenze } from './eingabe.js';
import { schnittGeradeGerade, schnittGeradeEbene, schnittEbeneEbene, skalar } from './geometrie.js';
import { lagebeziehung } from './rechenwege/lage.js';
import { probeWeg, schnittGEWeg } from './rechenwege/probe.js';
import { TABLEAUS } from './tableaus.js';
import { Ebene } from '../../ebene/ebene.js';
import { Summe } from '../../kern/term.js';
import { funktionML, gleichungML, loesungHTML, systemeHTML, wertHTML, grenzwertHTML, streckeHTML, vieleckHTML, graphObjekt, integralHTML, ungleichungML, mengeLogikHTML } from './anzeige.js';
import { anfordern, starten as rechenwerkStarten, beiNeuemErgebnis, status as rechenwerkStatus } from '../../rechenwerk/rechenwerk.js';

const FARBEN = ['#1f4fb8', '#c0392b', '#23653d', '#7b2fa8', '#b8860b', '#0e7c86', '#d36f0a', '#5d6d7e'];
const SPEICHER = 'vektorraum-werkstatt-2';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const m = (x) => math(x);

// Vorschläge beim Tippen: Muster, Beschreibung, Suchwörter – aus dem Verzeichnis (hilfe.js), dem einzigen Ort der Texte
const VORLAGEN = vorschlagListe();
const tief = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
// Aufruf einer Katalogfunktion ohne Argument, z. B. „Spurpunkte(…)“ oder „Spurpunkte“ (aus Palette, Vorschlag oder getippt)
const katalogAufruf = (t) => katalogEintraege().find((e) => new RegExp(`^${e.was}\\s*(\\(\\s*…?\\s*\\))?$`, 'i').test(t.trim()));

// Definitionstext in Schulschreibweise: Kleinbuchstaben und Großbuchstabenpaare als Vektoren
function ausdruckML(text) {
  const teile = [];
  const s = text.replace(/-/g, '−').replace(/\*/g, '·');
  const re = /(O|[A-Z]\d?'?)([A-Z]\d?'?)|([a-z]\d?)|(\d+(?:[.,]\d+)?(?:\/\d+)?)|(\([^)]*[|;][^)]*\))|([+−·()|])/g;
  let r;
  while ((r = re.exec(s))) {
    if (r[1]) teile.push(pfeil(r[1] + r[2], null, true));
    else if (r[3]) teile.push(r[3].length === 1 && /[k-t]/.test(r[3]) && !/[uvw]/.test(r[3]) ? mi(r[3]) : pfeil(r[3]));
    else if (r[4]) teile.push(mn(r[4].replace('.', ',')));
    else if (r[5]) teile.push(spalte(r[5].slice(1, -1).split(/[|;]/).map((x) => mn(x.trim().replace('-', '−')))));
    else teile.push(mo(r[6]));
  }
  return row(...teile);
}

const pfeileText = (t) => t.replace(/x⃗/g, () => math(pfeil('x')));
function koordML(E) { return row(linear(E.n.map((k, i) => [k, `x${'₁₂₃'[i]}`])), mo('='), zahl(E.d)); }

export default {
  id: 'werkstatt',
  titel: 'Werkstatt',
  untertitel: 'Punkte, Vektoren, Geraden, Ebenen, Gleichungen und Funktionen eingeben, rechnen und veranschaulichen',

  montiere(panel, raum) {
    if (!document.getElementById('werkstatt-zusatz-stil')) {
      const st = document.createElement('style');
      st.id = 'werkstatt-zusatz-stil';
      st.textContent = `.obj .grau, .lgs .grau { color: var(--grau); font-size: .85em; font-weight: 400; }
        .oder { color: var(--grau); }
        .lgs { list-style: none; padding: 0; margin: .3rem 0; }
        .lgs .ja { color: var(--gruen); font-weight: 600; } .lgs .nein { color: var(--h); font-weight: 600; }
        .lgs-loesung { margin: .35rem 0 .2rem; }
        .mini-haken { font-size: .82rem; color: var(--grau); margin-left: .3rem; }
        .ansicht-wahl:empty { display: none; }
        .eingabezeile math-field { flex: 1; min-width: 0; font-size: 1.25rem; border: 1px solid var(--linie, #d8dfdb); border-radius: 10px; padding: .3rem .6rem; background: #fff; }
        @media (max-width: 640px) { .eingabezeile { flex-wrap: wrap; } .eingabezeile math-field { flex-basis: 100%; } }
        .obj.bearbeiten form { display: flex; gap: .4rem; align-items: center; } .obj.bearbeiten math-field { flex: 1; min-width: 0; font-size: 1.15rem; border: 1px solid var(--linie, #d8dfdb); border-radius: 8px; padding: .2rem .5rem; background: #fff; }
        .chips button math, .muster-knopf math { font-size: 1.05em; }
        .eingabezeile math-field:focus-within { outline: 2px solid var(--gruen, #176b4d); outline-offset: 1px; }
        .ansicht-wahl button[aria-pressed="true"] { border-color: var(--gruen); color: var(--gruen); }
        .erg-kasten { display: inline-block; padding: .1rem .5rem; color: var(--gruen, #23653d); background: var(--gruen-hell, #f2f8ee); border: 1px solid var(--gruen, #23653d); border-radius: 6px; }
        .rw-titel { font-weight: 600; margin: .2rem 0 .3rem; }
        .katalog-wahl { display: flex; flex-wrap: wrap; gap: .35rem; align-items: center; margin-top: .2rem; }
        .katalog-wahl button { border: 1px solid var(--linie, #d8dfdb); background: #fff; border-radius: 8px; padding: .3rem .6rem; cursor: pointer; }`;
      document.head.append(st);
    }
    const adresse = new URLSearchParams(location.hash.split('?')[1] || '');
    const tab = TABLEAUS.find((t) => t.id === adresse.get('tableau'));
    let zeilen;
    try { zeilen = adresse.get('s') ? JSON.parse(decodeURIComponent(escape(atob(adresse.get('s').replace(/ /g, '+'))))) : JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch { zeilen = null; }
    if (tab) zeilen = [...tab.zeilen];
    // Beispiel per Link (s=…) oder Tableau: die eigenen Eingaben bleiben über „Rückgängig“ erreichbar
    const eigene = (() => { try { return JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch { return null; } })();
    const vonAussen = (adresse.get('s') || tab) && Array.isArray(eigene) && eigene.length && JSON.stringify(eigene) !== JSON.stringify(zeilen);
    if (!Array.isArray(zeilen)) zeilen = []; // erster Besuch: leer; danach bleiben die eigenen Eingaben auf dem Gerät
    // Formelfeld (MathLive): Eingabe, Vorschläge und Bearbeiten als Formel; ohne MathLive bleibt alles Text
    let formel = null, formelModul = null;
    const formelText = (x, ohneCode) => { const mm = formelModul && formelModul.alsMathML(x); return mm || (ohneCode ? esc(x) : `<code>${esc(x)}</code>`); };
    let versteckt = new Set(), verlauf = vonAussen ? [eigene] : [], bearbeite = null, offenerWeg = null, schnitteZeigen = true;
    let objekte = [], farben = new Map();
    const ebene = raum.ebene2d || (raum.ebene2d = new Ebene(raum.huelle));
    let ansichtWahl = null; // 'raum' | 'ebene', nur wichtig, wenn beides da ist
    const spuren = new Map(); // Gleichung → Punkte der Spur (Ortskurve)
    const lgsEbenen = new Set(); // LGS mit x1, x2, x3, die als Ebenen gezeigt werden
    let werteJetzt = new Map();
    const schritte = {};
    // Präsentation: Baukasten von Veranschaulichungen je Objektart (für Vorlesungen). Neue Bausteine hier eintragen.
    const PRAES = {
      gerade: [['punkt', 'Punkt X mit Regler', true], ['stuetz', 'Stützvektor', true], ['richtung', 'Vielfaches des Richtungsvektors (angehängt)', true], ['x', 'Ortsvektor x⃗ zu X', true], ['spur', 'Spur von X', false]],
      ebene: [['punkt', 'Punkt X mit Reglern', true], ['stuetz', 'Stützvektor', true], ['richtung', 'Vielfache der Spannvektoren (angehängt)', true], ['x', 'Ortsvektor x⃗ zu X', true], ['spur', 'Spur von X', false]],
    };
    const spurWahl = new Map(); // Spurpunkte je Gerade: { ebenen } (Koordinatenebenen an)
    const spurOpt = (g) => { if (!spurWahl.has(g)) spurWahl.set(g, { ebenen: true }); return spurWahl.get(g); };
    let kette = null; // laufende Vorlage einer Katalogfunktion: { rest: [Zeilen], laeuft }
    let ortslinie = null; // Objekt in der Präsentation (immer nur eines)
    let praes = {};       // gewählte Bausteine
    let spur = [];
    const praesAn = (k) => !!praes[k];
    const laufpunkt = {}; // Gerade/Ebene → { t: Wert } für den Punkt, der mit dem Parameter wandert // Lösungsweg-Schlüssel → Anzahl aufgedeckter Schritte

    // Lösungsweg schrittweise: erst ausprobieren, dann den nächsten Schritt aufdecken
    function wegZeigen(feld, bloecke, key) {
      const n = schritte[key] ?? 1;
      const { gezeigt, gesamt } = zeigeRechenweg(feld, bloecke, n);
      schritte[key] = gezeigt;
      feld.insertAdjacentHTML('afterbegin', '<p class="rw-titel">Ein möglicher Lösungsweg</p>');
      feld.querySelectorAll('.rw-gruppe').forEach((g, i) => { if (i < gezeigt - 1) g.classList.add('alt'); });
      const knoepfe = (gezeigt > 1 ? `<button data-weniger-schritt="${key}">Zurück</button>` : '')
        + (gezeigt < gesamt ? `<button data-mehr-schritt="${key}">Nächster Schritt (${gezeigt} von ${gesamt})</button><button data-alle-schritte="${key}">Ganzen Weg zeigen</button>` : '');
      if (knoepfe) feld.insertAdjacentHTML('beforeend', `<div class="knopfzeile">${knoepfe}</div>`);
    }

    panel.innerHTML = `
      <form class="eingabezeile" data-form autocomplete="off">
        <input data-eingabe spellcheck="false" placeholder="Eingabe, z. B. A(2|1|3), AB, k·AB, g: x = OA + t·AB" aria-label="Eingabe">
        <button class="primaer">Hinzufügen</button>
        <button type="button" class="hilfe-knopf" data-hilfe-knopf aria-label="Hilfe zur Eingabe" aria-expanded="false">?</button>
      </form>
      <p class="verstehe" data-verstehe aria-live="polite"></p>
      <div class="chips" data-vorschlaege></div>
      <div class="hilfe-feld" data-hilfe hidden>
        <input data-hilfe-suche type="search" placeholder="Suchen, z. B. Ebene, Länge, Punktprobe" aria-label="Hilfe durchsuchen">
        <div data-hilfe-liste></div>
        <p class="hinweis-klein">${REGELN}</p>
      </div>
      <ol class="objektliste" data-liste></ol>
      <div data-schnitte></div>
      <div class="knopfzeile klein ansicht-wahl" data-ansicht-wahl></div>
      <div class="knopfzeile klein">
        <button data-rueck>↶ Rückgängig</button>
        <button data-teilen>🔗 Link kopieren</button>
        <button data-leeren>Alles löschen</button>
      </div>
      <p class="hinweis-klein" data-meldung role="status"></p>`;
    const $ = (s) => panel.querySelector(s);

    const speichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(zeilen)); } catch { /* privat */ } };
    function aendern(neu) { verlauf.push([...zeilen]); if (verlauf.length > 60) verlauf.shift(); zeilen = neu; speichern(); alles(); }
    function farbe(o) { if (o.art === 'spurpunkte' && objekt(o.gerade)) return farbe(objekt(o.gerade)); if (!farben.has(o.name)) farben.set(o.name, FARBEN[farben.size % FARBEN.length]); return farben.get(o.name); }
    const objekt = (n) => objekte.find((o) => o.name === n && !o.fehler);

    function alles() { objekte = auswerten(zeilen); werteBerechnen(); liste(); schnitte(); bild(); rechenwerkFragen(); }
    // Fragen an das Rechenwerk (Giac): Antworten kommen später, dann wird neu gezeichnet
    function rechenwerkFragen() { for (const b of objekte.giac || []) anfordern(b); }
    beiNeuemErgebnis(() => { if (panel.isConnected && bearbeite === null) alles(); });
    setTimeout(rechenwerkStarten, 2000);
    // Regler und bestimmte Buchstaben (für Graphen)
    function werteBerechnen() {
      werteJetzt = new Map();
      for (const o of objekte) if (o.art === 'zahl' && !o.fehler && !o.ohneName) werteJetzt.set(o.name, Summe.zahl(o.wert));
      for (const o of objekte) if (o.art === 'gleichung' && o.loesung && o.loesung.art === 'eindeutig' && !o.loesung.regler && !(o.variablen && o.variablen.length)) for (const [k, v] of Object.entries(o.loesung.werte)) if (!werteJetzt.has(k)) werteJetzt.set(k, Summe.zahl(v));
    }

    // ---------- Liste ----------
    function inhaltML(o) { return o.art === 'integral' ? inhaltML0(o) : mitDezimal(() => inhaltML0(o)); }
    function inhaltML0(o) {
      switch (o.art) {
        case 'punkt': return m(punkt(o.name, o.p));
        case 'zahl': return mitDezimal(() => m(row(mi(o.name), mo('='), zahl(o.wert))));
        case 'vektor': {
          const roh = /^\(.*\)$/.test(o.text.trim());
          if (o.ohneName && roh) return m(spalte(o.v)); // reiner Spaltenvektor: nur einmal zeigen
          const links = o.ohneName ? ausdruckML(o.text) : row(pfeil(o.name), roh ? '' : row(mo('='), ausdruckML(o.text)));
          return m(row(links, mo('='), spalte(o.v)));
        }
        case 'betrag': {
          const q = o.v.reduce((s, x) => s.plus(x.mal(x)), o.v[0].mal(0)), w = wurzel(q);
          return m(row(mo('|'), ausdruckML(o.text), mo('|'), mo('='), wurzelML(w), w.rational ? '' : row(mo('≈'), mn(ungefaehr(w.zahl)))));
        }
        case 'skalarprodukt': case 'winkel': case 'schnittwinkel': case 'orthogonal': case 'normale': return winkelHTML(o);
        case 'gerade': return m(row(mi(o.name), mo(':'), pfeil('x'), mo('='), spalte(o.stuetz), mo('+'), mi(o.parameter), mo('·'), spalte(o.richtung)));
        case 'ebene': return o.form === 'koordinaten'
          ? m(row(mi(o.name), mo(':'), koordML(o)))
          : m(row(mi(o.name), mo(':'), pfeil('x'), mo('='), spalte(o.stuetz), mo('+'), mi(o.parameter[0]), mo('·'), spalte(o.u), mo('+'), mi(o.parameter[1]), mo('·'), spalte(o.v)));
        case 'probe': {
          const P = objekt(o.punkt), Z = objekt(o.ziel);
          if (!P || !Z) return esc(o.name);
          const r = probeWeg(P.name, P.p, Z);
          return `${m(row(mi(P.name), mo(r.liegt ? '∈' : '∉'), mi(Z.name)))} <span class="${r.liegt ? 'ja' : 'nein'}">${r.liegt ? `${P.name} liegt ${Z.art === 'ebene' ? 'in' : 'auf'} ${Z.name}` : `${P.name} liegt nicht ${Z.art === 'ebene' ? 'in' : 'auf'} ${Z.name}`}</span>`;
        }
        case 'spurpunkte': {
          const G = objekt(o.gerade);
          if (!G) return esc(o.zeile);
          const { befunde, punkte } = spurBefunde(G);
          const koord = (p) => [mo('('), ...p.flatMap((x, k) => (k ? [mo('|'), zahl(x)] : [zahl(x)])), mo(')')];
          const teile = [
            ...punkte.map((q) => m(row(...q.namen.flatMap((n, k) => (k ? [mo('='), sML(n)] : [sML(n)])), ...koord(q.p)))),
            ...befunde.filter((b) => b.art === 'parallel').map((b) => `kein ${m(sML(b.idx))}`),
            ...befunde.filter((b) => b.art === 'enthalten').map((b) => `${esc(G.name)} liegt in der ${b.ebene}`),
          ];
          return `${m(row(mtext('Spurpunkte'), mo('('), mi(G.name), mo(')')))}: ${teile.join(', ')}`;
        }
        case 'funktion': return funktionML(o);
        case 'gleichung': return `${gleichungML(o, ausdruckML)}${o.loesung && !(o.loesung.gruppe && o.loesung.gruppe.length > 1) ? ` ${loesungHTML(o)}` : ''}`;
        case 'wert': return wertHTML(o);
        case 'grenzwert': return grenzwertHTML(o);
        case 'integral': return integralHTML(o, rechenwerkStatus());
        case 'ungleichung': return `${ungleichungML(o)} ${loesungHTML(o)}`;
        case 'mengelogik': return mengeLogikHTML(o, formelText);
        case 'strecke': return streckeHTML(o);
        case 'vieleck': return vieleckHTML(o);
        default: return esc(o.zeile);
      }
    }

    // Lösungsweg auf Knopfdruck (Stufe 1, Andreas 16.12.2026): Winkel zwischen Vektoren, Schnittwinkel zweier
    // sich schneidender oder windschiefer Geraden, Normalenvektor zu zwei Vektoren; sonst null
    function skalarWeg(o) {
      if (o.art === 'winkel') return winkelWeg(o.u, o.v, o.texte.map(ausdruckML));
      if (o.art === 'normale' && !o.ebene) return normaleWeg(o.u, o.v, o.texte.map(ausdruckML));
      if (o.art === 'schnittwinkel') {
        const g = objekt(o.a), h = objekt(o.b);
        if (g?.art !== 'gerade' || h?.art !== 'gerade') return null;
        const r = g.stuetz.length === 3 && h.stuetz.length === 3 ? schnittGeradeGerade(g, h) : { art: kollinear(g.richtung, h.richtung) ? 'parallel' : 'punkt' };
        if (r.art === 'parallel' || r.art === 'identisch') return null;
        return winkelWeg(g.richtung, h.richtung, [mi(g.name), mi(h.name)], { geraden: true, windschief: r.art === 'windschief' });
      }
      return null;
    }
    // Winkel, Orthogonalität (Vektoren im Raum) und Schnittwinkel sich schneidender Geraden im 3D-Bild
    function winkelImBild(o) {
      if ((o.art === 'winkel' || (o.art === 'orthogonal' && !o.objekte)) && o.u.length === 3) return !W.istNull(o.u) && !W.istNull(o.v);
      if (o.art !== 'schnittwinkel') return false;
      const g = objekt(o.a), h = objekt(o.b);
      return g?.art === 'gerade' && h?.art === 'gerade' && g.stuetz.length === 3 && h.stuetz.length === 3 && schnittGeradeGerade(g, h).art === 'punkt';
    }
    function winkelBildVon(o) {
      const f = farbe(o);
      const zahlText = (gr) => (Math.abs(gr - Math.round(gr)) < 1e-9 ? `= ${Math.round(gr)}°` : `≈ ${W.grad(gr)}`);
      if (o.art === 'schnittwinkel') {
        const g = objekt(o.a), h = objekt(o.b), S = zahlen(schnittGeradeGerade(g, h).p);
        const u = zahlen(g.richtung), v0 = zahlen(h.richtung), v = u.reduce((s, x, i) => s + x * v0[i], 0) < 0 ? v0.map((x) => -x) : v0;
        return winkelBild({ u, v, von: S, farbe: f, r: (raum.ausdehnung || 6) * 0.2, text: `γ ${zahlText(W.schnittwinkelGrad(g.richtung, h.richtung))}` });
      }
      // Anfangspunkt: A bei „AB“, sonst der Ursprung; beide Pfeile von dort
      const paar = /^(O|[A-Z]\d?'?)([A-Z]\d?'?)$/.exec(o.texte[0].replace(/\s/g, ''));
      const A = paar && paar[1] !== 'O' ? objekt(paar[1]) : null;
      const von = A?.art === 'punkt' ? zahlen(A.p) : [0, 0, 0];
      const pfeilVon = (t) => {
        const k = t.replace(/\s/g, ''), einfach = /^([a-z]\d?|(O|[A-Z]\d?'?)[A-Z]\d?'?)$/.test(k);
        const eigen = objekt(k);
        return { name: einfach ? `${k}⃗` : '', farbe: eigen && eigen.art === 'vektor' ? farbe(eigen) : f };
      };
      const gr = W.winkelGrad(o.u, o.v), u = zahlen(o.u), v = zahlen(o.v);
      const kurz = Math.min(Math.hypot(...u), Math.hypot(...v)), r = Math.min(0.6 * kurz, Math.max(0.3 * kurz, (raum.ausdehnung || 6) * 0.15));
      return winkelBild({ u, v, von, pfeile: o.texte.map(pfeilVon), farbe: f, r, text: Math.abs(gr - 90) < 1e-9 ? '' : `α ${zahlText(gr)}` });
    }
    // Skalarprodukt und Winkel (Serie 9): Ergebnis sofort, Lösungsweg für Winkel und Normalenvektor auf Knopfdruck
    function winkelHTML(o) {
      const arg = (t) => (objekt(t) && ['gerade', 'ebene'].includes(objekt(t).art) ? mi(t) : ausdruckML(t));
      const paar = (a, b) => row(mo('('), arg(a), mo(','), arg(b), mo(')'));
      const grau = (t) => ` <small class="grau">${t}</small>`;
      const cosML = (u, v, sym, betrag) => { const k = W.kosinus(u, v); return row(mi('cos'), mo('('), mi(sym), mo(')'), mo('='), k.negativ && !betrag ? mo('−') : '', wurzelML(k.w)); };
      switch (o.art) {
        case 'skalarprodukt': {
          const s = W.skalar(o.u, o.v);
          if (o.quadrat) return m(row(`<msup>${row(mo('|'), arg(o.texte[0]), mo('|'))}<mn>2</mn></msup>`, mo('='), arg(o.texte[0]), mo('·'), arg(o.texte[0]), mo('='), zahl(s)));
          return m(row(arg(o.texte[0]), mo('·'), arg(o.texte[1]), mo('='), zahl(s))) + (s.null ? grau('orthogonal') : grau(s.negativ ? 'stumpfer Winkel' : 'spitzer Winkel'));
        }
        case 'orthogonal': {
          // Gerade ⊥ Ebene: Richtungsvektor parallel zum Normalenvektor; sonst Skalarprodukt 0
          const geEb = o.objekte && o.objekte.includes('gerade') && o.objekte.includes('ebene');
          const s = W.skalar(o.u, o.v), ja = geEb ? W.istNull(W.kreuz(o.u, o.v)) : s.null;
          let zusatz = '';
          if (o.objekte && o.objekte.join() === 'gerade,gerade' && ja) {
            const r = schnittGeradeGerade(objekt(o.texte[0]), objekt(o.texte[1]));
            zusatz = r.art === 'windschief' ? grau('orthogonal, aber windschief') : r.art === 'punkt' ? grau('schneiden sich senkrecht') : '';
          }
          const was = o.objekte ? grau(o.objekte.includes('ebene') ? '(Richtungs- bzw. Normalenvektoren)' : '(Richtungsvektoren)') : '';
          return `${m(row(arg(o.texte[0]), mo('⊥'), arg(o.texte[1]), mo('?')))} <span class="${ja ? 'ja' : 'nein'}">${ja ? 'orthogonal' : 'nicht orthogonal'}</span>${geEb ? grau(ja ? 'Richtungsvektor und Normalenvektor sind kollinear' : 'Richtungsvektor und Normalenvektor sind nicht kollinear') : grau(`Skalarprodukt ${s.text()}`) + was}${zusatz}`;
        }
        case 'winkel': {
          const w = W.winkelGrad(o.u, o.v);
          return `${m(row(mo('∠'), paar(o.texte[0], o.texte[1]), mo('≈'), mn(W.grad(w).slice(0, -1)), mo('°')))}${grau(m(cosML(o.u, o.v, 'α')))}`;
        }
        case 'normale': {
          const n = o.ebene ? W.kuerzen(o.n) : normaleWeg(o.u, o.v)?.n; // wie im Lösungsweg (Bsp. 2.1: (14|9|6))
          if (!n) return `${m(paar(o.texte[0], o.texte[1]))} <span class="nein">kollinear</span>${grau('Dazu gibt es unendlich viele Normalenrichtungen.')}`;
          return `${m(row(pfeil('n'), mo('='), spalte(n)))}${grau(o.ebene ? `Normalenvektor von ${esc(o.ebene)}` : `orthogonal zu beiden; jedes Vielfache ≠ ${m('<mover accent="true"><mn>0</mn><mo stretchy="false">→</mo></mover>')} ebenso`)}`;
        }
        case 'schnittwinkel': {
          const g = objekt(o.a), h = objekt(o.b);
          if (!g || !h) return esc(o.zeile);
          const kopf = m(row(mo('∠'), paar(o.a, o.b)));
          const rich = (x) => (x.art === 'gerade' ? x.richtung : x.n);
          const winkel = (u, v, sym, sinus) => { const w = W.schnittwinkelGrad(u, v), phi = sinus ? 90 - w : w; return `${m(row(mi(sym), mo('≈'), mn(W.grad(phi).slice(0, -1)), mo('°')))}${grau(m(row(mi(sinus ? 'sin' : 'cos'), mi(sym), mo('='), wurzelML(W.kosinus(u, v).w))))}`; };
          if (g.art === 'gerade' && h.art === 'gerade') {
            if (g.stuetz.length !== 3 || h.stuetz.length !== 3) return `${kopf} ${winkel(g.richtung, h.richtung, 'γ')}`;
            const r = schnittGeradeGerade(g, h);
            if (r.art === 'identisch' || r.art === 'parallel') return `${kopf} <span class="nein">${r.art === 'identisch' ? 'identisch' : 'parallel'}</span>${grau('kein Schnittwinkel')}`;
            return `${kopf} ${winkel(g.richtung, h.richtung, 'γ')}${r.art === 'windschief' ? grau('windschief: Winkel zwischen den Richtungen') : ''}`;
          }
          if (g.art === 'ebene' && h.art === 'ebene') {
            const r = schnittEbeneEbene(g, h);
            if (r.art !== 'gerade') return `${kopf} <span class="nein">${r.art === 'identisch' ? 'identisch' : 'parallel'}</span>${grau('kein Schnittwinkel')}`;
            return `${kopf} ${winkel(g.n, h.n, 'φ')}`;
          }
          const [G, E] = g.art === 'gerade' ? [g, h] : [h, g];
          const r = schnittGeradeEbene(G, E);
          if (r.art !== 'punkt') return `${kopf} <span class="nein">${r.art === 'enthalten' ? `${G.name} liegt in ${E.name}` : 'parallel'}</span>${grau('kein Schnittwinkel')}`;
          return `${kopf} ${winkel(rich(G), rich(E), 'φ', true)}`;
        }
        default: return '';
      }
    }

    function liste() {
      $('[data-liste]').innerHTML = objekte.map((o, i) => {
        if (o.leer) return '';
        if (bearbeite === i) return `<li class="obj bearbeiten"><form data-edit="${i}"><input value="${esc(o.zeile)}" spellcheck="false"><button>OK</button></form></li>`;
        if (o.fehler) return `<li class="obj fehlerhaft"><span class="kreis aus"></span><span class="inhalt" data-bearbeite="${i}"><code>${esc(o.zeile)}</code><br><small>${esc(o.fehler)}</small></span><button class="mini" data-weg="${i}" aria-label="löschen">×</button></li>`;
        const f = farbe(o), an = !versteckt.has(o.name), zeichenbar = winkelImBild(o) || !['zahl', 'probe', 'betrag', 'skalarprodukt', 'winkel', 'schnittwinkel', 'orthogonal', 'normale', 'wert', 'grenzwert', 'ungleichung', 'mengelogik'].includes(o.art) && !(o.art === 'integral' && !(o.ergebnis && o.ergebnis.grenzen)) && !(o.art === 'gleichung' && !(o.marken && o.marken.length)) && !(o.art === 'funktion' && o.offen && o.offen.length);
        const pars = ortslinie !== o.name || !praesAn('punkt') ? [] : o.art === 'gerade' ? [o.parameter] : (o.art === 'ebene' ? (o.parameter || ['r', 's']) : []);
        const parRegler = pars.map((p, k) => {
          // Bereich so, dass X im sichtbaren Würfel bleibt
          const r0 = o.art === 'gerade' ? zahlen(o.richtung) : zahlen(k ? o.v : o.u);
          const [lo, hi] = raum.bereich ? raum.bereich(zahlen(o.stuetz), r0) : [-5, 5];
          const mn = Math.max(-10, Math.ceil(lo * 10) / 10), mx = Math.min(10, Math.floor(hi * 10) / 10);
          const w = Math.min(mx, Math.max(mn, laufpunkt[o.name]?.[p] ?? 0));
          return `<label class="parregler"><i>${esc(p)}</i> = <output>${String(w).replace('.', ',')}</output><input type="range" min="${mn}" max="${mx}" step="0.1" value="${w}" data-param="${esc(o.name)}|${esc(p)}" aria-label="Parameter ${esc(p)} von ${esc(o.name)}"></label>`; }).join('');
        const olKnopf = PRAES[o.art] ? `<button class="mini weg" data-ortslinie="${esc(o.name)}" aria-pressed="${ortslinie === o.name}">${ortslinie === o.name ? 'Präsentation aus' : 'Präsentation'}</button>` : '';
        const auswahl = ortslinie === o.name ? `<div class="parzeile praes">${PRAES[o.art].map(([k, t]) => `<label class="haken"><input type="checkbox" data-praes="${k}" ${praesAn(k) ? 'checked' : ''}> ${pfeileText(t)}</label>`).join('')}</div>` : '';
        const regler = PRAES[o.art] ? `${olKnopf}${auswahl}${parRegler ? `<div class="parzeile">${parRegler}</div>` : ''}` : (o.art === 'zahl' ? `<input type="range" min="${Math.min(-5, Math.floor(o.wert.zahl()) - (o.wert.zahl() < -5 ? 5 : 0))}" max="${Math.max(5, Math.ceil(o.wert.zahl()) + (o.wert.zahl() > 5 ? 5 : 0))}" step="0.1" value="${o.wert.zahl()}" data-regler="${i}" aria-label="Regler ${esc(o.name)}">` : '');
        const spurKnopf = o.art === 'gleichung' && o.marken && o.marken.length && objekte.some((z) => z.art === 'zahl' && !z.ohneName) ? `<label class="haken mini-haken"><input type="checkbox" data-spur="${esc(o.name)}" ${spuren.has(o.name) ? 'checked' : ''}> Spur</label>` : '';
        const spurSchalter = o.art === 'spurpunkte' ? `<label class="haken mini-haken"><input type="checkbox" data-spur-ebenen="${esc(o.gerade)}" ${spurOpt(o.gerade).ebenen ? 'checked' : ''}> Koordinatenebenen</label>` : '';
        const weg = spurKnopf + spurSchalter + (o.art === 'probe' || o.art === 'spurpunkte' || skalarWeg(o) ? `<button class="mini weg" data-weg-zeigen="p${i}">${offenerWeg === 'p' + i ? 'Lösungsweg ausblenden' : 'Lösungsweg'}</button>` : '');
        const wegHTML = offenerWeg === 'p' + i ? '<div class="rechenweg eingebettet" data-wegfeld></div>' : '';
        return `<li class="obj">
          ${zeichenbar ? `<button class="kreis ${an ? '' : 'aus'}" style="--f:${f}" data-auge="${esc(o.name)}" aria-pressed="${an}" title="${an ? 'ausblenden' : 'einblenden'}"></button>` : '<span class="kreis leer"></span>'}
          <span class="inhalt" data-bearbeite="${i}" title="Zum Bearbeiten antippen">${inhaltML(o)}</span>${regler}${weg}
          <button class="mini" data-weg="${i}" aria-label="löschen">×</button>${wegHTML}</li>`;
      }).join('');
      const feld = $('[data-wegfeld]');
      if (feld) {
        const i = Number(offenerWeg.slice(1)), o = objekte[i];
        wegZeigen(feld, o.art === 'spurpunkte' ? spurpunkte(objekt(o.gerade)).bloecke : skalarWeg(o) ? skalarWeg(o).bloecke : probeWeg(o.punkt, objekt(o.punkt).p, objekt(o.ziel)).bloecke, offenerWeg);
      }
      const editFeld = $('[data-liste] form input');
      if (editFeld && formelModul) {
        const form = editFeld.closest('form'), text = editFeld.value;
        formelModul.anbinden(editFeld, { beiEingabe() {}, beiEnter: () => { if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }, reiter: passenderReiter() })
          .then((f) => { f.element.classList.add('formelfeld-zeile'); f.setzen(text); }).catch(() => editFeld.focus());
      } else if (editFeld) editFeld.focus();
    }

    // ---------- Schnitte ----------
    let schnittListe = [];
    function schnitte() {
      const sichtbar = objekte.filter((o) => !o.fehler && !versteckt.has(o.name) && (o.art === 'gerade' || o.art === 'ebene') && (o.art === 'ebene' || o.stuetz.length === 3));
      schnittListe = [];
      for (let i = 0; i < sichtbar.length; i++) for (let j = i + 1; j < sichtbar.length; j++) {
        let a = sichtbar[i], b = sichtbar[j];
        if (a.art === 'ebene' && b.art === 'gerade') [a, b] = [b, a];
        let r;
        if (a.art === 'gerade' && b.art === 'gerade') r = schnittGeradeGerade(a, b);
        else if (a.art === 'gerade') r = schnittGeradeEbene(a, b);
        else r = schnittEbeneEbene(a, b);
        schnittListe.push({ a, b, r });
      }
      const punkte = schnittListe.filter((x) => x.r.art === 'punkt');
      punkte.forEach((x, k) => { x.name = punkte.length > 1 ? `S${'₁₂₃₄₅₆₇₈₉'[k] || k + 1}` : 'S'; });
      const lgs = systemeHTML(objekte, ausdruckML, { ebenen: lgsEbenen });
      if (!schnittListe.length) { $('[data-schnitte]').innerHTML = lgs; return; }
      const text = ({ a, b, r, name }) => {
        const n = `${a.name}, ${b.name}`;
        if (r.art === 'punkt') return `${m(row(mi(a.name), mo('∩'), mi(b.name)))}: ${m(punkt(name, r.p))}`;
        if (r.art === 'gerade') return `${m(row(mi(a.name), mo('∩'), mi(b.name)))}: Schnittgerade ${m(row(pfeil('x'), mo('='), spalte(r.stuetz), mo('+'), mi('t'), mo('·'), spalte(r.richtung)))}`;
        return `${n}: ${{ identisch: 'identisch', parallel: 'echt parallel', windschief: 'windschief', enthalten: `${a.name} liegt in ${b.name}` }[r.art]}`;
      };
      $('[data-schnitte]').innerHTML = mitDezimal(() => `<details class="schnitte" open><summary>Schnitte <label class="haken" onclick="event.stopPropagation()"><input type="checkbox" data-schnitte-zeigen ${schnittePrüfen()}> einzeichnen</label></summary>
        <ul>${schnittListe.map((s, k) => {
          const wegMoeglich = (s.a.art === 'gerade' && s.b.art === 'gerade') || (s.a.art === 'gerade' && s.b.art === 'ebene');
          return `<li>${text(s)} ${wegMoeglich ? `<button class="mini weg" data-weg-zeigen="s${k}">${offenerWeg === 's' + k ? 'ausblenden' : 'Lösungsweg'}</button>` : ''}
            ${offenerWeg === 's' + k ? '<div class="rechenweg eingebettet" data-schnittweg></div>' : ''}</li>`;
        }).join('')}</ul></details>`) + lgs;
      const feld = $('[data-schnittweg]');
      if (feld) {
        const s = schnittListe[Number(offenerWeg.slice(1))];
        wegZeigen(feld, s.b.art === 'gerade' ? lagebeziehung(s.a, s.b, 1).bloecke : schnittGEWeg(s.a, s.b), offenerWeg);
      }
    }
    function schnittePrüfen() { return schnitteZeigen ? 'checked' : ''; }

    // ---------- Bild ----------
    let vorschau = null; // erkannte, noch nicht übernommene Eingabe (grau gestrichelt)
    const vektorName = (o) => (o.ohneName ? o.text.replace(/\s+/g, ' ').replace(/(O|[A-Z]\d?'?)([A-Z]\d?'?)/g, '$1$2⃗').replace(/\b([a-z]\d?)\b(?!\s*[·*])/g, (x, n) => (objekt(n)?.art === 'vektor' ? n + '⃗' : n)).replace(/\*/g, '·') : `${o.name}⃗`);
    function bild() {
      const obj = [], eben = [];
      const dim = (o) => (o.art === 'punkt' ? o.p.length : o.art === 'vektor' ? o.v.length : o.art === 'gerade' ? o.stuetz.length : o.art === 'ebene' ? 3 : (o.art === 'strecke' || o.art === 'vieleck') ? objekt(o.punkte[0])?.p.length : 0);
      for (const o of objekte) {
        if (o.fehler || o.leer || versteckt.has(o.name)) continue;
        const f = farbe(o);
        if (o.art === 'funktion' && !(o.offen && o.offen.length)) { try { eben.push(graphObjekt(o, werteJetzt, f)); } catch (e) { /* nicht zeichenbar */ } }
        if (o.art === 'integral' && o.ergebnis && o.ergebnis.f && o.ergebnis.grenzen.every(isFinite)) eben.push({ art: 'flaeche', f: o.ergebnis.f, a: o.ergebnis.grenzen[0], b: o.ergebnis.grenzen[1], farbe: f });
        if (o.art === 'gleichung' && o.marken) for (const p of o.marken) eben.push({ art: 'punkt', p: [p.x, p.y], farbe: f, name: '' });
        if (spuren.has(o.name)) for (const p of spuren.get(o.name)) eben.push({ art: 'punkt', p, farbe: f, klein: true, frei: true });
        if (dim(o) === 2) {
          const z = (v) => zahlen(v);
          if (o.art === 'punkt') eben.push({ art: 'punkt', p: z(o.p), name: o.name, farbe: f });
          if (o.art === 'vektor') {
            const paar = /^(O|[A-Z]\d?'?)([A-Z]\d?'?)$/.exec(o.text.replace(/\s/g, ''));
            const start = paar && paar[1] !== 'O' ? objekt(paar[1]) : null;
            eben.push({ art: 'vektor', von: start ? z(start.p) : [0, 0], v: z(o.v), name: vektorName(o), farbe: f });
          }
          if (o.art === 'gerade') eben.push({ art: 'gerade', s: z(o.stuetz), u: z(o.richtung), name: o.name, farbe: f });
          if (o.art === 'strecke') eben.push({ art: 'strecke', a: z(objekt(o.punkte[0]).p), b: z(objekt(o.punkte[1]).p), farbe: f });
          if (o.art === 'vieleck') eben.push({ art: 'vieleck', punkte: o.punkte.map((n) => z(objekt(n).p)), farbe: f });
        }
      }
      for (const o of [...objekte, ...(vorschau ? [{ ...vorschau, istVorschau: true }] : [])]) {
        if (o.fehler || o.leer || versteckt.has(o.name)) continue;
        if (o.istVorschau && o.art === 'funktion' && !(o.offen && o.offen.length)) { try { eben.push({ ...graphObjekt(o, werteJetzt, '#9aa3a0'), name: '', gestrichelt: true }); } catch (e) { /* */ } }
        if (dim(o) !== 3) continue;
        const f = o.istVorschau ? '#9aa3a0' : farbe(o);
        if (o.art === 'punkt') obj.push({ art: 'punkt', p: zahlen(o.p), name: o.name, farbe: f });
        if (o.art === 'vektor') {
          // Pfeil beginnt in A bei „AB“ (auch „u = AB“), sonst im Ursprung
          const paar = /^(O|[A-Z]\d?'?)([A-Z]\d?'?)$/.exec(o.text.replace(/\s/g, ''));
          const start = paar && paar[1] !== 'O' ? objekt(paar[1]) : null;
          const name = vektorName(o);
          obj.push({ art: 'vektor', von: start ? zahlen(start.p) : [0, 0, 0], v: zahlen(o.v), name, farbe: f });
        }
        if (o.art === 'gerade') obj.push({ art: 'gerade', s: zahlen(o.stuetz), u: zahlen(o.richtung), name: o.name, farbe: f, gestrichelt: !!o.istVorschau });
        if (o.art === 'ebene') obj.push({ art: 'ebene', n: zahlen(o.n), d: o.d.zahl(), name: o.name, farbe: f });
        if (o.art === 'strecke') obj.push({ art: 'strecke', a: zahlen(objekt(o.punkte[0]).p), b: zahlen(objekt(o.punkte[1]).p), farbe: f });
        if (o.art === 'vieleck') obj.push({ art: 'vieleck', punkte: o.punkte.map((n) => zahlen(objekt(n).p)), farbe: f });
        if (!o.istVorschau && ortslinie === o.name && PRAES[o.art]) {
          const lp = laufpunkt[o.name] || {};
          const S = zahlen(o.stuetz), O = [0, 0, 0];
          const einfach = (t) => t && /^((O|[A-Z]\d?'?)[A-Z]\d?'?|[a-z]\d?)$/.test(t.replace(/\s/g, ''));
          const vn = (t, f) => (einfach(t) ? t.replace(/\s/g, '') + '⃗' : f);
          const fmt = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
          let X;
          const zeig = []; // erst sammeln, dann nach Auswahl filtern
          zeig.push(['stuetz', { art: 'vektor', von: O, v: S, name: vn(o.stuetzText, 's⃗'), farbe: '#23653d', frei: true }]);
          if (o.art === 'gerade') {
            const t = lp[o.parameter] ?? 0, u = zahlen(o.richtung), tu = u.map((x) => t * x);
            X = S.map((x, k) => x + tu[k]);
            zeig.push(['richtung', { art: 'vektor', von: S, v: tu, name: `${fmt(t)}·${vn(o.richtungText, 'u⃗')}`, farbe: '#1f4fb8', frei: true }]);
          } else {
            const [pr, ps] = o.parameter || ['r', 's'];
            const r = lp[pr] ?? 0, s2 = lp[ps] ?? 0, ru = zahlen(o.u).map((x) => r * x), sv = zahlen(o.v).map((x) => s2 * x);
            const M = S.map((x, k) => x + ru[k]);
            X = M.map((x, k) => x + sv[k]);
            zeig.push(['richtung', { art: 'vektor', von: S, v: ru, name: `${fmt(r)}·${vn(o.uText, 'u⃗')}`, farbe: '#1f4fb8', frei: true }]);
            zeig.push(['richtung', { art: 'vektor', von: M, v: sv, name: `${fmt(s2)}·${vn(o.vText, 'v⃗')}`, farbe: '#b8860b', frei: true }]);
          }
          zeig.push(['x', { art: 'vektor', von: O, v: X, name: 'x⃗', farbe: '#7b2fa8', dick: true, frei: true }]);
          zeig.push(['punkt', { art: 'punkt', p: X, name: 'X', farbe: '#7b2fa8', frei: true }]);
          for (const q of spur) zeig.push(['spur', { art: 'punkt', p: q, farbe: '#7b2fa8', klein: true, frei: true }]);
          for (const [k, x] of zeig) if (praesAn(k)) obj.push(x);
          // Gerade bis X verlängern
          const g = obj.find((x) => x.art === 'gerade' && x.name === o.name);
          if (g) g.bis = [X];
          bild.letztesX = X;
        }
      }
      if (schnitteZeigen) for (const { r, name } of schnittListe) {
        if (r.art === 'punkt') obj.push({ art: 'punkt', p: zahlen(r.p), name, farbe: '#151915' });
        if (r.art === 'gerade') obj.push({ art: 'gerade', s: zahlen(r.stuetz), u: zahlen(r.richtung), farbe: '#151915', gestrichelt: true, dick: true, frei: true });
      }
      // Katalogfunktion Spurpunkte: Punkte in der Farbe der Geraden, Koordinatenebenen
      // hell und nur bis knapp über die Spurpunkte; was hinter einer Ebene liegt, wird gestrichelt.
      const spurEcken = [[0, 0, 0]];
      for (const o of objekte) {
        if (o.art !== 'spurpunkte' || o.fehler || versteckt.has(o.name) || !objekt(o.gerade)) continue;
        const G = objekt(o.gerade), f = farbe(G), opt = spurOpt(o.gerade), sb = spurBefunde(G);
        for (const q of sb.punkte) {
          const p = zahlen(q.p);
          obj.push({ art: 'punkt', p, name: q.namen.map((n) => `S${tief(n)}`).join(' = '), farbe: f });
          spurEcken.push(p);
        }
        if (!opt.ebenen) continue;
        const g = obj.find((x) => x.art === 'gerade' && x.name === o.gerade);
        if (g) g.verdeckt = true;
        spurEcken.ebenen = true;
      }
      if (spurEcken.ebenen) {
        const lo = [0, 1, 2].map((k) => Math.min(...spurEcken.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...spurEcken.map((p) => p[k])));
        const rand = Math.max(1, 0.2 * Math.max(...hi.map((h, k) => h - lo[k])));
        for (const k of [2, 1, 0]) {
          const [a, b] = [0, 1, 2].filter((j) => j !== k);
          const ecke = (u, v) => { const p = [0, 0, 0]; p[a] = u; p[b] = v; return p; };
          const A = [lo[a] - rand, hi[a] + rand], B = [lo[b] - rand, hi[b] + rand];
          obj.push({ art: 'ebene', n: [0, 1, 2].map((j) => (j === k ? 1 : 0)), d: 0, name: '', farbe: '#737773', blass: true, deckt: true, frei: true, ecken: [ecke(A[0], B[0]), ecke(A[1], B[0]), ecke(A[1], B[1]), ecke(A[0], B[1])] });
        }
      }
      // LGS in x1, x2, x3 als Ebenen
      const EF = ['#1f4fb8', '#c0392b', '#23653d', '#7b2fa8', '#b8860b'];
      for (const o of objekte) {
        if (!lgsEbenen.has(o.name) || o.fehler || !o.loesung || !o.loesung.zeilen) continue;
        o.loesung.zeilen.forEach((z, k) => {
          const n = ['x1', 'x2', 'x3'].map((u) => z.k[u].zahl());
          if (n.some((x) => x !== 0)) obj.push({ art: 'ebene', n, d: -z.c.zahl(), name: ['E₁', 'E₂', 'E₃', 'E₄', 'E₅'][k] || '', farbe: EF[k % EF.length] });
        });
        const l = o.loesung;
        if (l.art === 'eindeutig') obj.push({ art: 'punkt', p: ['x1', 'x2', 'x3'].map((u) => l.werte[u].zahl()), name: 'L', farbe: '#151915' });
      }
      // Winkel im Bild (Stufe 2): Pfeile vom gemeinsamen Anfangspunkt, Winkelbogen, rechter Winkel
      for (const o of objekte) {
        if (o.fehler || versteckt.has(o.name) || !winkelImBild(o)) continue;
        for (const x of winkelBildVon(o)) obj.push(x);
      }
      raum.zeige(obj);
      // Ebene oder Raum? Beides da: Umschalter
      const hatRaum = obj.some((x) => !x.frei), hatEbene = eben.length > 0;
      const zweiD = hatEbene && (!hatRaum || ansichtWahl !== 'raum');
      const funktionen = objekte.some((o) => o.art === 'funktion' && !o.fehler) || (vorschau && vorschau.art === 'funktion');
      ebene.zeige(eben, funktionen ? ['x', 'y'] : ['x₁', 'x₂']);
      ebene.sichtbar(zweiD);
      const um = $('[data-ansicht-wahl]');
      if (um) um.innerHTML = hatRaum && hatEbene ? `<button data-ansicht-setzen="raum" aria-pressed="${!zweiD}">Raum</button><button data-ansicht-setzen="ebene" aria-pressed="${zweiD}">Ebene</button>` : '';
    }

    // ---------- Eingabe mit Vorschlägen ----------
    function beschreibe(o) {
      switch (o.art) {
        case 'punkt': return `Punkt ${m(punkt(o.name, o.p))}`;
        case 'vektor': return o.ohneName && /^(O|[A-Z])([A-Z])$/.test(o.text.replace(/\s/g, '')) ? `${o.text.startsWith('O') ? 'Ortsvektor' : 'Verbindungsvektor'} ${m(row(ausdruckML(o.text), mo('='), spalte(o.v)))}` : o.ohneName && /^\(.*\)$/.test(o.text.trim()) ? `Vektor ${m(spalte(o.v))}` : `Vektor ${m(row(o.ohneName ? ausdruckML(o.text) : pfeil(o.name), mo('='), spalte(o.v)))}`;
        case 'zahl': return `Zahl ${o.name} als Regler`;
        case 'gerade': return `Gerade ${o.name} mit Parameter ${o.parameter}`;
        case 'ebene': return `Ebene ${o.name} (${o.form === 'koordinaten' ? 'Koordinatenform' : 'Parameterform'})`;
        case 'probe': return `Punktprobe: liegt ${o.punkt} ${objekt(o.ziel)?.art === 'ebene' ? 'in' : 'auf'} ${o.ziel}?`;
        case 'betrag': return 'Länge des Vektors';
        case 'skalarprodukt': return 'Skalarprodukt';
        case 'winkel': return 'Winkel zwischen zwei Vektoren';
        case 'schnittwinkel': return 'Schnittwinkel';
        case 'orthogonal': return 'Orthogonal?';
        case 'normale': return 'Normalenvektor';
        case 'spurpunkte': return `Spurpunkte der Geraden ${esc(o.gerade)}`;
        case 'funktion': return o.abgeleitet ? 'Ableitung' : o.stuecke.length > 1 ? `abschnittsweise definierte Funktion ${o.name}` : o.schar ? `Funktionenschar ${o.name}<sub>${o.schar}</sub> mit Regler ${o.schar}` : o.offen && o.offen.length ? `Funktion ${o.name} mit ${o.offen.join(', ')} (noch offen)` : `Funktion ${o.name}`;
        case 'gleichung': return o.typ === 'vektor' ? (o.unbekannte.length ? `Gleichung, gesucht ${o.unbekannte.join(', ')}` : 'Vergleich zweier Vektoren') : o.variablen.length ? `Gleichung, gesucht ${o.variablen.join(', ')}` : 'Gleichung (Bedingung)';
        case 'wert': return 'Funktionswert';
        case 'ungleichung': return 'Ungleichung';
        case 'mengelogik': return 'Mengen oder Logik';
        case 'integral': return o.uneigentlich ? `uneigentliches Integral ${o.uneigentlich.art}. Art` : o.a === null ? 'unbestimmtes Integral (Stammfunktion)' : 'bestimmtes Integral';
        case 'grenzwert': return o.seite ? `Grenzwert von ${o.seite < 0 ? 'links' : 'rechts'}` : 'Grenzwert';
        case 'strecke': return 'Strecke';
        case 'vieleck': return `${({ 3: 'Dreieck', 4: 'Viereck' })[o.punkte.length] || 'Vieleck'} ${o.name}`;
        default: return '';
      }
    }
    // Katalogfunktion ohne Argument: vorhandene Geraden anbieten, dazu immer die Vorlagen für eine neue Gerade
    function katalogWahl(e) {
      const passend = objekte.filter((o) => !o.fehler && o.art === e.katalog.braucht && (o.stuetz || []).length === 3);
      const aufruf = (n) => e.katalog.aufruf.replace('…', n);
      return `<span class="muster">Welche Gerade?</span><span class="katalog-wahl">${passend.map((o, k) => `<button type="button" class="muster-knopf${k ? '' : ' erster'}" data-muster="${esc(aufruf(o.name))}">${formelText(aufruf(o.name), true)}</button>`).join('')}<button type="button" data-vorlage-start="sr|${esc(e.katalog.id)}">Neue Gerade (Stütz- und Richtungsvektor)</button><button type="button" data-vorlage-start="pp|${esc(e.katalog.id)}">Neue Gerade (zwei Punkte)</button></span>`;
    }
    // Vorlage: erste Zeile mit Lücken ins Eingabefeld, die weiteren folgen nach jedem Übernehmen (Andreas 09.12.2026)
    function setze(text) { $('[data-eingabe]').value = text; if (formel) formel.setzen(text); else $('[data-eingabe]').focus(); vorschlaege(); }
    function vorlageStarten(art, id) {
      const e = katalogEintraege().find((x) => x.katalog.id === id);
      if (!e) return;
      const belegt = new Set(objekte.filter((o) => !o.fehler).map((o) => o.name));
      const gN = ['g', 'h', 'k', 'l', 'm', 'n'].find((n) => !belegt.has(n)) || 'g1';
      const par = ['t', 's', 'r', 'u', 'v', 'w'].find((p) => !belegt.has(p) && !belegteParameter().includes(p)) || 't';
      const aufruf = e.katalog.aufruf.replace('…', gN);
      if (art === 'sr') { kette = { rest: [aufruf] }; setze(`${gN}: x = (…|…|…) + ${par}·(…|…|…)`); return; }
      const [A, B] = ['A', 'B', 'C', 'D', 'P', 'Q', 'R', 'U'].filter((n) => !belegt.has(n));
      kette = { rest: [`${B}(…|…|…)`, `${gN}(${A},${B})`, aufruf] };
      setze(`${A}(…|…|…)`);
    }
    function ketteWeiter() {
      if (!kette) return;
      const neu = [];
      while (kette.rest.length && !kette.rest[0].includes('…')) neu.push(kette.rest.shift());
      if (neu.length) { zeilen = [...zeilen, ...neu]; speichern(); alles(); }
      if (kette.rest.length) setze(kette.rest.shift()); else kette = null;
    }
    function vorschlaege() {
      const t = $('[data-eingabe]').value.trim();
      const v = $('[data-verstehe]');
      const kat = t && katalogAufruf(t);
      if (kat) { v.innerHTML = katalogWahl(kat); if (vorschau) { vorschau = null; bild(); } $('[data-vorschlaege]').innerHTML = ''; return; }
      if (t) {
        const r = ergaenze(zeilen, t);
        vorschau = r.fehler ? null : r.objekt; bild();
        v.innerHTML = r.fehler ? hinweis(t, r.fehler) : `Ich verstehe: ${beschreibe(r.objekt)}${r.zeilen.length > 1 ? ` · neuer Regler ${r.zeilen.slice(0, -1).map((z) => z.split(' ')[0]).join(', ')}` : ''}${r.umgedeutet ? `<br><span class="muster">Wird übernommen als <code>${esc(r.umgedeutet.zeile.trim())}</code> ${esc(r.umgedeutet.grund)}</span>` : ''} <span class="tipp-enter">↵ Enter oder „Hinzufügen“</span>`;
      } else { v.innerHTML = ''; if (vorschau) { vorschau = null; bild(); } }
      const tl = t.toLowerCase();
      const passend = (t ? VORLAGEN.filter(([p, d, such]) => p.toLowerCase().startsWith(tl) || d.toLowerCase().includes(tl) || such.some((x) => x.toLowerCase().startsWith(tl))) : VORLAGEN).slice(0, t ? 6 : 4);
      $('[data-vorschlaege]').innerHTML = passend.map(([p, d]) => `<button type="button" data-vorlage="${esc(p)}" title="${esc(d)}">${formelText(p)} <span>${esc(d)}</span></button>`).join('');
    }
    // Beim Tippen nicht rügen: in Grau die vollständige Schreibweise (mit Platzhaltern …) zum Antippen;
    // passt kein Muster oder sieht die Eingabe fertig aus, kommt der Fehler erst nach einer Tipp-Pause, ebenfalls grau.
    let pause = null;
    function hinweis(t, fehler) {
      clearTimeout(pause);
      const gleich = (a) => a.replace(/[\s·*]/g, '');
      if (t.includes('…')) return '<span class="muster">Ersetze noch jedes „…“ durch eine Zahl oder einen Namen.</span>';
      const mu = (muster(t, { belegt: belegteParameter() }) || []).filter((x) => gleich(x) !== gleich(t));
      // Auto-Ausfüllen (Andreas 06.12.): erkanntes Muster als Vorschlag, der erste ist mit Tab übernehmbar
      if (mu.length) return `<span class="muster vorschlag-zeile">Vorschlag: ${mu.map((x, k) => `<button type="button" class="muster-knopf${k ? '' : ' erster'}" data-muster="${esc(x)}" title="antippen${k ? '' : ' oder Tab'}, um zu übernehmen">${formelText(x, true)}</button>`).join(' oder ')}</span>`;
      pause = setTimeout(() => { const v = $('[data-verstehe]'); if ($('[data-eingabe]').value.trim() === t) v.innerHTML = `<span class="nein">${esc(fehler)}</span>`; }, 1200);
      return '';
    }
    const belegteParameter = () => objekte.filter((o) => o && o.art === 'gerade' && o.parameter).map((o) => o.parameter);
    // Tab übernimmt den ersten Vorschlag
    panel.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || e.shiftKey) return;
      const k = $('[data-verstehe] .muster-knopf.erster');
      if (!k || $('[data-eingabe]').value.includes('…')) return;
      e.preventDefault(); e.stopPropagation(); k.click();
    }, true);
    function meldung(t) { $('[data-meldung]').textContent = t; if (t) setTimeout(() => { if ($('[data-meldung]').textContent === t) $('[data-meldung]').textContent = ''; }, 4000); }

    $('[data-form]').addEventListener('submit', (e) => {
      e.preventDefault();
      const t = $('[data-eingabe]').value.trim();
      if (!t) return;
      const kat = katalogAufruf(t);
      if (kat) { const g = objekte.filter((o) => !o.fehler && o.art === kat.katalog.braucht && (o.stuetz || []).length === 3); if (g.length === 1) setze(kat.katalog.aufruf.replace('…', g[0].name)); return; }
      const r = ergaenze(zeilen, t);
      if (r.fehler && t.includes('…')) { $('[data-verstehe]').innerHTML = '<span class="nein deutlich">Ersetze noch jedes „…“ durch eine Zahl oder einen Namen.</span>'; return; }
      if (r.fehler) { clearTimeout(pause); const mu = muster(t, { belegt: belegteParameter() }); $('[data-verstehe]').innerHTML = `<span class="nein deutlich">${esc(r.fehler)}</span>${mu ? ` <span class="muster">Zum Beispiel: ${mu.map((x) => `<button type="button" class="muster-knopf" data-muster="${esc(x)}">${formelText(x, true)}</button>`).join(' oder ')}</span>` : ''}`; return; }
      // Innerhalb einer Vorlage zählt alles als ein Schritt (Rückgängig nimmt die ganze Vorlage zurück)
      if (kette && kette.laeuft) { zeilen = [...zeilen, ...r.zeilen]; speichern(); alles(); } else { aendern([...zeilen, ...r.zeilen]); if (kette) kette.laeuft = true; }
      $('[data-eingabe]').value = '';
      if (formel) formel.leeren();
      vorschlaege();
      ketteWeiter();
      if (r.umgedeutet) $('[data-verstehe]').innerHTML = `<span class="muster">Übernommen als <code>${esc(r.umgedeutet.zeile.trim())}</code> ${esc(r.umgedeutet.grund)}</span>`;
    });
    $('[data-eingabe]').addEventListener('input', vorschlaege);
    function hilfeZeigen() {
      const suche = $('[data-hilfe-suche]').value.trim(), baum = hilfeFiltern(suche);
      const zeile = (e) => `<div class="hilfe-zeile"><b>${esc(e.was)}</b> ${e.beispiele.map((x) => `<button type="button" class="muster-knopf" data-muster="${esc(x)}">${formelText(x, true)}</button>`).join(' ')}<small>${esc(e.wie)}</small></div>`;
      $('[data-hilfe-liste]').innerHTML = baum.length ? baum.map((b) => `<details class="hilfe-gebiet" open><summary>${esc(b.gebiet)}</summary>${b.gruppen.map((g) => `<details class="hilfe-gruppe"${suche ? ' open' : ''}><summary>${esc(g.titel)}</summary>${g.eintraege.map(zeile).join('')}</details>`).join('')}</details>`).join('') : '<p class="hinweis-klein">Dazu gibt es noch keine Eingabe.</p>';
    }
    $('[data-hilfe-knopf]').addEventListener('click', () => {
      const h = $('[data-hilfe]'), auf = h.hidden;
      h.hidden = !auf; $('[data-hilfe-knopf]').setAttribute('aria-expanded', String(auf));
      if (auf) { hilfeZeigen(); $('[data-hilfe-suche]').focus(); }
    });
    $('[data-hilfe-suche]').addEventListener('input', hilfeZeigen);
    panel.addEventListener('click', (e) => {
      const mk = e.target.closest('[data-muster]');
      if (mk) {
        if (!mk.closest('.katalog-wahl')) kette = null;
        const f = $('[data-eingabe]'); f.value = mk.dataset.muster;
        if (formel) formel.setzen(mk.dataset.muster);
        else { f.focus(); const i = f.value.indexOf('…'); if (i >= 0) f.setSelectionRange(i, i + 1); else f.setSelectionRange(f.value.length, f.value.length); }
        vorschlaege(); return;
      }
      const t = e.target.closest('button, [data-bearbeite]');
      if (!t) return;
      if (t.dataset.vorlageStart) { const [art, id] = t.dataset.vorlageStart.split('|'); vorlageStarten(art, id); return; }
      if (t.dataset.vorlage) { kette = null; $('[data-eingabe]').value = t.dataset.vorlage; if (formel) formel.setzen(t.dataset.vorlage); else $('[data-eingabe]').focus(); vorschlaege(); }
      else if (t.dataset.ansichtSetzen) { ansichtWahl = t.dataset.ansichtSetzen; bild(); }
      else if (t.dataset.uebernehmen) {
        const [n, w] = t.dataset.uebernehmen.split('=');
        const i = zeilen.findIndex((z, k) => objekte[k] && objekte[k].art === 'zahl' && objekte[k].name === n);
        const [zz, nn] = w.split('/').map(Number);
        if (i >= 0) { const neu = [...zeilen]; neu[i] = `${n} = ${nn === 1 ? zz : `${zz}/${nn}`}`; aendern(neu); }
      }
      else if (t.dataset.reglerNeu) { aendern([...zeilen, `${t.dataset.reglerNeu} = 1`]); }
      else if (t.dataset.auge) { const n = t.dataset.auge; versteckt.has(n) ? versteckt.delete(n) : versteckt.add(n); liste(); schnitte(); bild(); }
      else if (t.dataset.weg) { offenerWeg = null; aendern(zeilen.filter((_, i) => i !== Number(t.dataset.weg))); }
      else if (t.dataset.ortslinie) {
        const n = t.dataset.ortslinie;
        ortslinie = ortslinie === n ? null : n; spur = [];
        if (ortslinie) { const o = objekt(n); praes = Object.fromEntries(PRAES[o.art].map(([k, , v]) => [k, v])); }
        liste(); bild();
      }
      else if (t.dataset.wenigerSchritt) { schritte[t.dataset.wenigerSchritt] = Math.max(1, (schritte[t.dataset.wenigerSchritt] ?? 1) - 1); liste(); schnitte(); }
      else if (t.dataset.mehrSchritt) { schritte[t.dataset.mehrSchritt] = (schritte[t.dataset.mehrSchritt] ?? 1) + 1; liste(); schnitte(); }
      else if (t.dataset.alleSchritte) { schritte[t.dataset.alleSchritte] = 99; liste(); schnitte(); }
      else if (t.dataset.wegZeigen) { offenerWeg = offenerWeg === t.dataset.wegZeigen ? null : t.dataset.wegZeigen; liste(); schnitte(); }
      else if (t.dataset.bearbeite != null && !e.target.closest('input, button')) { bearbeite = Number(t.dataset.bearbeite); liste(); }
      else if (t.matches('[data-rueck]')) { if (verlauf.length) { zeilen = verlauf.pop(); speichern(); alles(); } }
      else if (t.matches('[data-leeren]')) { if (zeilen.length && confirm('Alle Eingaben löschen?')) { offenerWeg = null; kette = null; aendern([]); } }
      else if (t.matches('[data-teilen]')) {
        const s = btoa(unescape(encodeURIComponent(JSON.stringify(zeilen))));
        const url = `${location.origin}${location.pathname}#werkstatt?s=${s}`;
        navigator.clipboard?.writeText(url).then(() => meldung('Link kopiert: Wer ihn öffnet, sieht genau diese Objekte.'), () => meldung(url));
      }
    });
    panel.addEventListener('submit', (e) => {
      const f = e.target.closest('[data-edit]');
      if (!f) return;
      e.preventDefault();
      const i = Number(f.dataset.edit), neu = [...zeilen];
      neu[i] = f.querySelector('input').value;
      bearbeite = null;
      aendern(neu);
    });
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bearbeite !== null) { bearbeite = null; liste(); } });
    panel.addEventListener('input', (e) => {
      const pr = e.target.closest('[data-param]');
      if (pr) {
        const [n, p] = pr.dataset.param.split('|');
        laufpunkt[n] = { ...(laufpunkt[n] || {}), [p]: Number(pr.value) };
        pr.parentElement.querySelector('output').textContent = String(Number(pr.value)).replace('.', ',');
        bild();
        if (praesAn('spur') && bild.letztesX) spur.push(bild.letztesX);
        return;
      }
      const r = e.target.closest('[data-regler]');
      if (!r) return;
      const i = Number(r.dataset.regler), o = objekte[i];
      zeilen[i] = `${o.name} = ${String(Math.round(r.value * 10) / 10)}`;
      speichern();
      objekte = auswerten(zeilen);
      werteBerechnen();
      rechenwerkFragen();
      for (const [n, pts] of spuren) { const g = objekte.find((x) => x.name === n); if (g && g.marken) for (const p of g.marken) pts.push([p.x, p.y]); }
      r.parentElement.querySelector('.inhalt').innerHTML = inhaltML(objekte[i]);
      // abhängige Einträge aktualisieren, ohne den Regler neu aufzubauen
      panel.querySelectorAll('[data-liste] .inhalt').forEach((el) => { const k = Number(el.dataset.bearbeite); if (k !== i && objekte[k] && !objekte[k].fehler) el.innerHTML = inhaltML(objekte[k]); });
      schnitte(); bild();
    });
    panel.addEventListener('change', (e) => {
      if (e.target.closest('[data-regler]')) liste();
      if (e.target.matches('[data-lgs-ebenen]')) { const n = e.target.dataset.lgsEbenen; if (e.target.checked) lgsEbenen.add(n); else lgsEbenen.delete(n); ansichtWahl = e.target.checked ? 'raum' : ansichtWahl; bild(); }
      if (e.target.matches('[data-spur]')) { const n = e.target.dataset.spur; if (e.target.checked) spuren.set(n, []); else spuren.delete(n); bild(); }
      if (e.target.matches('[data-schnitte-zeigen]')) { schnitteZeigen = e.target.checked; bild(); }
      if (e.target.matches('[data-spur-ebenen]')) { spurOpt(e.target.dataset.spurEbenen).ebenen = e.target.checked; bild(); }
      if (e.target.matches('[data-praes]')) { praes[e.target.dataset.praes] = e.target.checked; if (e.target.dataset.praes === 'spur') spur = []; liste(); bild(); }
    });

    alles();
    vorschlaege();
    // Formelfeld (MathLive) statt Textfeld; scheitert das Laden, bleibt das Textfeld
    const passenderReiter = () => (objekte.some((o) => ['funktion', 'integral', 'grenzwert', 'wert'].includes(o.art) || (o.art === 'gleichung' && o.typ !== 'vektor')) ? 'funktionen'
      : objekte.some((o) => ['punkt', 'vektor', 'gerade', 'ebene'].includes(o.art)) ? 'vektoren' : 'zahlen');
    import('../../formel/formelfeld.js').then((mod) => { formelModul = mod; return mod.anbinden($('[data-eingabe]'), {
      beiEingabe: vorschlaege,
      beiEnter: () => { const f = $('[data-form]'); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true })); },
      reiter: passenderReiter(),
      katalog: katalogEintraege().map((e) => ({ label: e.was, insert: `\\text{${e.was}}(#0)`, tooltip: e.wie })),
    }); }).then((f) => { formel = f; vorschlaege(); if (!$('[data-hilfe]').hidden) hilfeZeigen(); }).catch(() => { /* Textfeld bleibt */ });
    return () => { ebene.sichtbar(false); };
  },
};
