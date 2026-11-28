// Werkzeug „Werkstatt“ (freier Modus): Objekte zeilenweise anlegen, auswählen, untersuchen.
import { zeigeRechenweg } from '../../kern/darstellung.js';
import { lies } from '../../kern/bruch.js';
import { zahlen } from '../../kern/vektor.js';
import { math, row, mi, mo, mn, zahl, spalte, vielfaches, pfeil, punkt } from '../../kern/mathml.js';
import { auswerten } from './szene.js';
import { verfuegbar, untersuche } from './untersuchungen.js';
import { TABLEAUS } from './tableaus.js';

const FARBEN = ['#1f4fb8', '#c0392b', '#23653d', '#7b2fa8', '#b8860b', '#0e7c86', '#d36f0a', '#5d6d7e'];
const SPEICHER = 'vektorraum-werkstatt';
const BEISPIELE = ['A(2|1|3)', 'u = AB', 'w = 2u − v', 'g: x = OA + t·AB', 'g durch A und B', 'a = 2'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Definitionstext (z. B. „2u − 3v + AB“) in Schulschreibweise mit Pfeilen
function ausdruckML(text) {
  const teile = [];
  const s = text.replace(/-/g, '−').replace(/\*/g, '·');
  const re = /([A-Z]\d?'?)([A-Z]\d?'?)|([a-z]\d?)|(\d+(?:[.,]\d+)?(?:\/\d+)?)|(\([^)]*\|[^)]*\))|([+−·()])/g;
  let m;
  while ((m = re.exec(s))) {
    if (m[1]) teile.push(pfeil(m[1] + m[2], null, true));
    else if (m[3]) teile.push(pfeil(m[3]));
    else if (m[4]) teile.push(mn(m[4].replace('.', ',')));
    else if (m[5]) teile.push(spalte(m[5].slice(1, -1).split('|').map((x) => mn(x.trim().replace('-', '−')))));
    else teile.push(mo(m[6]));
  }
  return row(...teile);
}

function objektML(o) {
  if (o.art === 'punkt') return punkt(o.name, o.p);
  if (o.art === 'zahl') return row(mi(o.name), mo('='), zahl(o.wert));
  if (o.art === 'vektor') {
    const roh = /^\(.*\)$/.test(o.text);
    return row(pfeil(o.name), mo('='), roh ? '' : row(ausdruckML(o.text), mo('=')), spalte(o.v));
  }
  if (o.art === 'gerade') return row(mi(o.name), mo(':'), pfeil('x'), mo('='), spalte(o.stuetz), mo('+'), vielfaches(mi(o.parameter), o.richtung));
  return '';
}

// Aufgaben nach Serien gruppiert (Serien-Modus)
function gruppen() {
  const g = new Map();
  TABLEAUS.forEach((t, i) => {
    const s = /Serie (\d+)/.exec(t.titel)?.[1];
    const k = s ? `Serie ${s}` : 'Allgemein';
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(`<option value="${i}">${esc(t.titel.replace(/^Serie \d+ · /, ''))}</option>`);
  });
  return [...g].map(([k, o]) => `<optgroup label="${k}">${o.join('')}</optgroup>`).join('');
}

export default {
  id: 'werkstatt',
  titel: 'Werkstatt',
  untertitel: 'Frei arbeiten: Punkte, Vektoren und Geraden anlegen und untersuchen',

  montiere(panel, raum) {
    const adresse = new URLSearchParams(location.hash.split('?')[1] || '');
    const ausAdresse = adresse.get('s');
    const tabAdresse = TABLEAUS.find((t) => t.id === adresse.get('tableau'));
    let zeilen;
    try { zeilen = ausAdresse ? JSON.parse(decodeURIComponent(escape(atob(ausAdresse)))) : JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch { zeilen = null; }
    if (tabAdresse) zeilen = [...tabAdresse.zeilen];
    if (!Array.isArray(zeilen)) zeilen = [...TABLEAUS[0].zeilen];
    let auswahl = tabAdresse?.auswahl ? [...tabAdresse.auswahl] : [], versteckt = new Set(), verlauf = [], bearbeite = null, pfeilklasse = false;

    panel.innerHTML = `
      <label class="feldzeile">Aufgabe laden
        <select data-tableau><option value="">– frei arbeiten –</option>${gruppen()}</select>
      </label>
      <form class="eingabezeile" data-form>
        <input data-eingabe autocomplete="off" spellcheck="false" placeholder="z. B. A(2|1|3) oder u = AB" aria-label="Neue Zeile">
        <button class="primaer">Hinzufügen</button>
      </form>
      <div class="chips">${BEISPIELE.map((b) => `<button type="button" data-chip="${esc(b)}">${esc(b)}</button>`).join('')}</div>
      <ol class="objektliste" data-liste></ol>
      <div class="knopfzeile klein">
        <button data-rueck>↶ Rückgängig</button>
        <button data-teilen>🔗 Link kopieren</button>
        <button data-leeren>Alles löschen</button>
        <label class="haken"><input type="checkbox" data-klasse> Vektor als Pfeilklasse</label>
      </div>
      <p class="hinweis-klein" data-meldung role="status"></p>
      <h2 class="abschnitt">Untersuchen</h2>
      <p class="hinweis-klein" data-auswahltext>Hake Objekte in der Liste an. Bei der Linearkombination ist der zuletzt angehakte Vektor das Ziel.</p>
      <div class="knopfzeile umbruch" data-aktionen></div>
      <div class="rechenweg" data-rechenweg></div>
      <div data-uebernehmen></div>`;
    const $ = (s) => panel.querySelector(s);
    let objekte = [];

    function speichern() { try { localStorage.setItem(SPEICHER, JSON.stringify(zeilen)); } catch { /* privat */ } }
    function aendern(neu) { verlauf.push([...zeilen]); if (verlauf.length > 50) verlauf.shift(); zeilen = neu; speichern(); alles(); }

    function alles() {
      objekte = auswerten(zeilen);
      const namen = new Set(objekte.filter((o) => o.name && !o.fehler).map((o) => o.name));
      auswahl = auswahl.filter((n) => namen.has(n));
      liste(); aktionen(); bild();
    }

    function liste() {
      $('[data-liste]').innerHTML = objekte.map((o, i) => {
        if (o.leer) return '';
        const farbe = FARBEN[i % FARBEN.length];
        if (bearbeite === i) return `<li class="obj bearbeiten"><form data-edit="${i}"><input value="${esc(o.zeile)}" data-editfeld spellcheck="false"><button>OK</button></form></li>`;
        const nr = auswahl.indexOf(o.name);
        const regler = o.art === 'zahl' ? `<input type="range" min="-10" max="10" step="0.5" value="${o.wert.zahl()}" data-regler="${i}" aria-label="Wert von ${esc(o.name)}">` : '';
        return `<li class="obj ${o.fehler ? 'fehlerhaft' : ''} ${nr >= 0 ? 'gewaehlt' : ''}">
          ${o.fehler ? '<span class="punktfarbe" style="background:#c0392b"></span>' : `<button class="waehlen" data-waehlen="${esc(o.name)}" aria-pressed="${nr >= 0}" title="auswählen" style="--f:${farbe}">${nr >= 0 ? nr + 1 : ''}</button>`}
          <span class="inhalt" data-bearbeite="${i}" title="Zum Bearbeiten klicken">${o.fehler ? `<code>${esc(o.zeile)}</code><br><small>${esc(o.fehler)}</small>` : math(objektML(o))}</span>
          ${regler}
          ${o.fehler || o.art === 'zahl' ? '' : `<button class="mini" data-auge="${esc(o.name)}" title="ein-/ausblenden">${versteckt.has(o.name) ? '◌' : '●'}</button>`}
          <button class="mini" data-weg="${i}" title="löschen">×</button></li>`;
      }).join('');
      $('[data-editfeld]')?.focus();
    }

    function aktionen() {
      const gew = auswahl.map((n) => objekte.find((o) => o.name === n));
      const liste = verfuegbar(gew);
      $('[data-auswahltext]').textContent = gew.length ? `Ausgewählt: ${auswahl.join(', ')}` : 'Hake Objekte in der Liste an (Kreis links). Bei der Linearkombination ist der zuletzt gewählte Vektor das Ziel.';
      $('[data-aktionen]').innerHTML = liste.length ? liste.map((a) => `<button data-aktion="${a.id}">${a.titel}</button>`).join('') : (gew.length ? '<span class="hinweis-klein">Für diese Auswahl gibt es keine Untersuchung.</span>' : '');
    }

    function bild() {
      const obj = [];
      objekte.forEach((o, i) => {
        if (o.fehler || o.leer || versteckt.has(o.name)) return;
        const f = FARBEN[i % FARBEN.length], fett = auswahl.includes(o.name);
        if (o.art === 'punkt') obj.push({ art: 'punkt', p: zahlen(o.p), name: o.name, farbe: f });
        if (o.art === 'vektor') {
          const paar = /^([A-Z]\d?'?|O)([A-Z]\d?'?)$/.exec(o.text.replace(/\s/g, ''));
          const start = paar && paar[1] !== 'O' ? objekte.find((p) => p.name === paar[1] && p.art === 'punkt') : null;
          const von = start ? zahlen(start.p) : [0, 0, 0], v = zahlen(o.v);
          obj.push({ art: 'vektor', von, v, name: o.name + '⃗', farbe: f });
          if (pfeilklasse && fett) {
            for (const d of [[2, -3, 0], [-3, 2, 1], [1, 3, -2], [-2, -2, 2]]) obj.push({ art: 'vektor', von: von.map((x, k) => x + d[k]), v, farbe: f, gestrichelt: true });
          }
        }
        if (o.art === 'gerade') {
          obj.push({ art: 'gerade', s: zahlen(o.stuetz), u: zahlen(o.richtung), name: o.name, farbe: f, dick: fett });
          obj.push({ art: 'punkt', p: zahlen(o.stuetz), farbe: f, klein: true });
        }
      });
      raum.zeige(obj);
    }

    function meldung(t) { $('[data-meldung]').textContent = t; if (t) setTimeout(() => { if ($('[data-meldung]').textContent === t) $('[data-meldung]').textContent = ''; }, 4000); }

    $('[data-form]').addEventListener('submit', (e) => {
      e.preventDefault();
      const z = $('[data-eingabe]').value.trim();
      if (!z) return;
      const probe = auswerten([...zeilen, z]).at(-1);
      if (probe.fehler) { meldung(probe.fehler); return; }
      aendern([...zeilen, z]);
      $('[data-eingabe]').value = '';
    });
    panel.addEventListener('click', (e) => {
      const t = e.target.closest('button, [data-bearbeite]');
      if (!t) return;
      if (t.dataset.chip) { $('[data-eingabe]').value = t.dataset.chip; $('[data-eingabe]').focus(); }
      else if (t.dataset.waehlen) { const n = t.dataset.waehlen; auswahl = auswahl.includes(n) ? auswahl.filter((x) => x !== n) : [...auswahl, n]; liste(); aktionen(); bild(); }
      else if (t.dataset.auge) { const n = t.dataset.auge; versteckt.has(n) ? versteckt.delete(n) : versteckt.add(n); liste(); bild(); }
      else if (t.dataset.weg) { aendern(zeilen.filter((_, i) => i !== Number(t.dataset.weg))); }
      else if (t.dataset.bearbeite != null && !e.target.closest('input')) { bearbeite = Number(t.dataset.bearbeite); liste(); }
      else if (t.dataset.aktion) {
        const gew = auswahl.map((n) => objekte.find((o) => o.name === n));
        const r = untersuche(t.dataset.aktion, gew);
        zeigeRechenweg($('[data-rechenweg]'), r.bloecke);
        const frei = r.neu.map((z) => {
          let name = z[0], k = 1;
          while (objekte.some((o) => o.name === name)) name = z[0] + (k++);
          return name + z.slice(1);
        });
        $('[data-uebernehmen]').innerHTML = frei.map((z) => `<button data-neu="${esc(z)}">${esc(z)} in die Liste übernehmen</button>`).join('');
      } else if (t.dataset.neu) { aendern([...zeilen, t.dataset.neu]); $('[data-uebernehmen]').innerHTML = ''; }
      else if (t.matches('[data-rueck]')) { if (verlauf.length) { zeilen = verlauf.pop(); speichern(); alles(); } }
      else if (t.matches('[data-leeren]')) { aendern([]); $('[data-rechenweg]').innerHTML = ''; }
      else if (t.matches('[data-teilen]')) {
        const s = btoa(unescape(encodeURIComponent(JSON.stringify(zeilen))));
        const url = `${location.origin}${location.pathname}#werkstatt?s=${s}`;
        navigator.clipboard?.writeText(url).then(() => meldung('Link kopiert. Wer ihn öffnet, sieht genau diese Objekte.'), () => meldung(url));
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
    panel.addEventListener('input', (e) => {
      const r = e.target.closest('[data-regler]');
      if (!r) return;
      const i = Number(r.dataset.regler), o = objekte[i];
      zeilen[i] = `${o.name} = ${String(r.value).replace('.', ',')}`;
      speichern();
      objekte = auswerten(zeilen);
      bild();
      // nur den Wert in der Zeile aktualisieren, den Regler nicht neu aufbauen
      r.parentElement.querySelector('.inhalt').innerHTML = math(objektML(objekte[i]));
    });
    panel.addEventListener('change', (e) => { if (e.target.closest('[data-regler]')) liste(); });
    $('[data-klasse]').addEventListener('change', (e) => { pfeilklasse = e.target.checked; bild(); });
    $('[data-tableau]').addEventListener('change', (e) => {
      const t = TABLEAUS[e.target.value];
      if (!t) return;
      auswahl = [];
      aendern([...t.zeilen]);
      if (t.auswahl) { auswahl = [...t.auswahl]; liste(); aktionen(); bild(); }
      $('[data-rechenweg]').innerHTML = t.hinweis ? `<p class="lehrtext">${esc(t.hinweis)}</p>` : '';
    });

    alles();
    if (tabAdresse) {
      $('[data-tableau]').value = String(TABLEAUS.indexOf(tabAdresse));
      if (tabAdresse.hinweis) $('[data-rechenweg]').innerHTML = `<p class="lehrtext">${esc(tabAdresse.hinweis)}</p>`;
    }
    return () => {};
  },
};

export { lies };
