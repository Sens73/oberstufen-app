// Reiter „Lehrerzimmer“ (Andreas 16.12.2026): nur für die Lehrkraft. Stufe 1: Kursstand einer ganzen Serie auf einen Blick
// (Schüler × Schritte), dazu KI-Nutzung der letzten 7 Tage, Probeklausur und „zuletzt aktiv“; Klick auf einen Namen
// öffnet die Schülerseite. Alles aus vorhandenen Daten: Funktion „anmeldung“ (Aktion „uebersicht“: Häkchen mit Zeit,
// KI-Nutzung je Tag) und Funktion „klausur“ (Aktion „lehrer_liste“). Im Gerät bleibt nichts gespeichert.
// Ersetzt den früheren Knopf „Kursstand ansehen“ (uebersicht.js).
// Stufe 2 (Andreas' Ja 17.12.2026): Ergebnisse der KI-Prüfung je Schüler (nur Ergebnis und Fehlerart, keine Gesprächstexte;
// Funktion „pruefen“, Aktion „schueler_ki“, erst ab dem 17.12. mit Person) und Kosten aus der Mitschrift der Tokens (Aktion „kosten“).
import { KURSE } from './kurse.js';
import { KLAUSUREN } from './klausuren.js';
import * as A from './anmeldung.js';

const KLAUSUR = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/klausur';
const PRUEFEN = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/pruefen';
// Listenpreise in $ je Million Tokens (Stand 12/2026); Zwischenspeicher schreiben: 5 Min. = 1,25 ×, 1 Std. = 2 × Eingabe
const PREISE = [
  [/haiku/, { ein: 0.10, aus: 0.50, lesen: 0.01 }],
  [/opus/, { ein: 4, aus: 20, lesen: 0.20 }],
  [/./, { ein: 2, aus: 10, lesen: 0.10 }], // Sonnet 5.5 (Prüfung, Klausurkorrektur)
];
const dollar = (z) => {
  const p = PREISE.find(([m]) => m.test(z.modell || ''))[1];
  return (Number(z.ein) * p.ein + Number(z.aus) * p.aus + Number(z.cache_lesen) * p.lesen + Number(z.cache_5m) * p.ein * 1.25 + Number(z.cache_1h) * p.ein * 2) / 1e6;
};
// Kosten vor der Mitschrift: Tageswerte aus der Anthropic-Konsole (alle Aufrufe zusammen, ohne Aufteilung).
// Ab MITSCHRIFT_AB zählt nur noch die Mitschrift (am 17.12. abends lief sie schon, der Tag steht aber ganz in der Konsole).
const MITSCHRIFT_AB = '2026-12-18';
const KONSOLE = { '2026-12-04': 0.43, '2026-12-05': 0.49, '2026-12-08': 14.95, '2026-12-09': 0.98, '2026-12-10': 0.93, '2026-12-11': 2.07,
  '2026-12-12': 0.70, '2026-12-13': 0.33, '2026-12-15': 2.68, '2026-12-16': 0.98 };
const KONSOLE_FEHLT = ['2026-12-17']; // noch aus der Konsole nachzutragen
// Abrechnungszeitraum des API-Guthabens (Andreas 18.12.2026: entscheidend): jeweils vom 19. bis zum 18. des Folgemonats, 200 $ je Zeitraum
const ABRECHNUNG_TAG = 19;
const GUTHABEN = 200;
const geld = (d) => (d < 0.995 ? `${Math.round(d * 100)} ct` : `${d.toFixed(2).replace('.', ',')} $`);
const token = () => JSON.parse(localStorage.getItem('oberstufen-sitzung') || 'null')?.token;
async function rufeFunktion(url, aktion, daten = {}) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aktion, token: token(), ...daten }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.fehler || `Fehler ${r.status}`);
  return j;
}
// Orange markieren (Andreas kann die Grenzen ändern)
const INAKTIV_TAGE = 7;
const NP_UNTER = 5;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tageZwischen = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const datum = (iso) => { const d = new Date(iso); return `${d.getDate()}.${d.getMonth() + 1}.`; };
const uhr = (iso) => { const d = new Date(iso); return `${datum(iso)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const zuletztText = (t) => (t <= 0 ? 'heute' : t === 1 ? 'gestern' : `vor ${t} Tagen`);
const abschnittNr = (x) => (x.abschnitt || '').match(/^(\d+)\s/)?.[1] || '';

// Kurze Spaltenbeschriftung je Schritt; der volle Titel steht im Tooltip
function marke(x, i) {
  const t = x.titel || '';
  const b = t.match(/^Beispiel\s+(\d+(?:\.\d+)?)/);
  if (b) return b[1];
  if (/^Abitur/i.test(t) || /Abitur/i.test(x.abschnitt || '') && x.art === 'aufgabe') return 'A';
  switch (x.art) {
    case 'startfrage': return 'L';
    case 'leitfrage': return 'L↩';
    case 'kopfnuss': return 'K';
    case 'wissen': return 'W' + abschnittNr(x);
    case 'aufgabe': return 'Ü' + abschnittNr(x);
    case 'entdecker': return 'E';
    case 'test': return 'T';
    case 'verweis': return 'V';
    default: return String(i + 1);
  }
}
const farbe = (x) => ({ wissen: 'w', beispiel: 'b', aufgabe: 'a', verweis: 'a' }[x.art] || 's');

const STIL = `
body.lz-breit.ohne-raum .arbeitsflaeche { grid-template-columns: minmax(0, 1400px); }
.lz { max-width: 1400px; display: grid; gap: .9rem; }
.lz h2 { margin: 0; font-size: 1.15rem; font-weight: 600; color: var(--green-dark, #14513a); }
.lz-kacheln { display: flex; flex-wrap: wrap; gap: .6rem; }
.lz-kachel { background: #fff; border: 1px solid #dfe9e2; border-radius: 12px; padding: .5rem .9rem; font-size: .8rem; color: #5b6e64; text-decoration: none; text-align: left; font: inherit; cursor: pointer; }
.lz-kachel b { display: block; font-size: 1.05rem; color: #1f2d27; }
.lz-kachel.an { outline: 2px solid var(--green, #176b4d); }
.lz-kachel[aria-disabled="true"] { opacity: .5; cursor: default; }
.lz-leiste { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; font-size: .85rem; }
.lz-leiste select { font: inherit; padding: .25rem .5rem; border-radius: 8px; border: 1px solid #cddbd1; background: #fff; }
.lz-leiste label { display: inline-flex; gap: .3rem; align-items: center; }
.lz-leiste .lz-rechts { margin-left: auto; }
.lz-rahmen { background: #fff; border-radius: 12px; padding: .5rem; border: 1px solid #e3ebe5; overflow: auto; }
.lz table { border-collapse: separate; border-spacing: 2px; font-size: .78rem; }
.lz th.lz-grp { font-size: .68rem; color: #5b6e64; font-weight: 600; border-bottom: 2px solid #cfe1d5; text-align: left; padding: 2px 4px; white-space: nowrap; }
.lz th.lz-st { min-width: 1.9rem; font-size: .68rem; font-weight: 600; padding: 3px 0; border-radius: 4px; }
.lz th.lz-w { background: #e6eef9; } .lz th.lz-b { background: #fdf0e3; } .lz th.lz-a { background: #e3f2ea; } .lz th.lz-s { background: #f1eaf7; }
.lz th.lz-nm { text-align: left; padding: 3px 10px 3px 4px; white-space: nowrap; font-weight: 500; position: sticky; left: 0; background: #fff; }
.lz th.lz-nm button { all: unset; cursor: pointer; color: var(--green-dark, #14513a); text-decoration: underline dotted; }
.lz td.lz-ok { background: #3f9a72; color: #fff; text-align: center; border-radius: 4px; height: 1.4rem; }
.lz td.lz-leer { background: #f1f4f2; border-radius: 4px; }
.lz td.lz-pz { white-space: nowrap; padding: 0 .5rem; } .lz td.lz-pz i { display: inline-block; width: 3rem; height: 6px; background: #e3ebe5; border-radius: 3px; margin-right: .4rem; vertical-align: middle; }
.lz td.lz-pz i b { display: block; height: 6px; background: var(--green, #176b4d); border-radius: 3px; }
.lz td.lz-z { text-align: center; padding: 0 .4rem; white-space: nowrap; color: #33453c; }
.lz .lz-warn, .lz td.lz-warn { color: #c2410c; font-weight: 600; }
.lz th.lz-h { font-size: .68rem; color: #5b6e64; padding: 0 .4rem; white-space: nowrap; font-weight: 600; }
.lz tr.lz-summe th, .lz tr.lz-summe td { font-size: .68rem; color: #5b6e64; font-weight: 600; text-align: center; }
.lz tr.lz-summe th { text-align: left; }
.lz-hinweis { font-size: .75rem; color: #5b6e64; margin: 0; }
.lz-person { background: #fff; border: 1px solid #e3ebe5; border-radius: 12px; padding: .8rem 1rem; display: grid; gap: .7rem; }
.lz-person h3 { margin: 0; font-size: 1.05rem; }
.lz-person ul { margin: .3rem 0 0; padding-left: 0; list-style: none; font-size: .85rem; columns: 2 18rem; }
.lz-person li { break-inside: avoid; }
.lz-person li.offen { color: #8a9a91; }
.lz-ki { display: flex; gap: 3px; align-items: flex-end; height: 3.2rem; }
.lz-ki span { width: 1.1rem; background: var(--green, #176b4d); border-radius: 3px 3px 0 0; min-height: 1px; position: relative; }
.lz-ki span.null { background: #e3ebe5; }
.lz-ki-tage { display: flex; gap: 3px; font-size: .6rem; color: #5b6e64; } .lz-ki-tage span { width: 1.1rem; text-align: center; }
.lz td.lz-ok, .lz td.lz-leer { position: relative; }
.lz td i.lz-kp { position: absolute; top: 1px; right: 1px; width: 9px; height: 9px; border-radius: 50%; border: 1.5px solid #fff; box-sizing: border-box; }
.lz i.lz-kp-r { background: #b8f0d3; border-color: #14513a !important; } .lz i.lz-kp-f { background: #f97316; }
.lz-pr { display: grid; gap: .35rem; font-size: .85rem; }
.lz-pr div { break-inside: avoid; }
.lz-pr .lz-pr-f { color: #c2410c; } .lz-pr .lz-pr-r { color: #14513a; }
.lz-pr small { color: #5b6e64; }
.lz-kosten table { border-collapse: collapse; font-size: .85rem; }
.lz-kosten th, .lz-kosten td { padding: .25rem .7rem; text-align: right; border-bottom: 1px solid #edf2ee; white-space: nowrap; }
.lz-kosten th:first-child, .lz-kosten td:first-child { text-align: left; }
.lz-kosten thead th { font-size: .72rem; color: #5b6e64; font-weight: 600; }
.lz .lz-kosten tr.lz-summe td { font-weight: 600; font-size: .85rem; color: #1f2d27; text-align: right; } .lz .lz-kosten tr.lz-summe td:first-child { text-align: left; }
`;

export default {
  id: 'lehrerzimmer',
  titel: 'Lehrerzimmer',
  untertitel: 'Kursstand für die Lehrkraft',
  ohneRaum: true,
  eigeneSeite: true,
  montiere(panel) {
    if (A.rolle() !== 'lehrer') {
      panel.innerHTML = '<div class="lz"><p class="lz-hinweis">Das Lehrerzimmer ist nur für die Lehrkraft.</p></div>';
      return () => {};
    }
    document.body.classList.add('lz-breit');
    if (!document.getElementById('lz-stil')) document.head.insertAdjacentHTML('beforeend', `<style id="lz-stil">${STIL}</style>`);
    const serien = KURSE.flatMap((k) => k.serien.map((s) => ({ ...s, kursId: k.id, kursKurz: k.kurz || k.titel })));
    const z = { daten: null, klausur: undefined, fehler: '', serie: null, tester: false, sortierung: 'fortschritt', person: null, weg: false,
      ansicht: 'kurs', ki: undefined, kiNach: new Map(), kosten: undefined, loes: {} };

    const zeichne = () => {
      if (z.weg) return;
      if (z.fehler) { panel.innerHTML = `<div class="lz"><h2>Lehrerzimmer</h2><p>Der Kursstand ließ sich nicht laden: ${esc(z.fehler)}</p></div>`; return; }
      if (!z.daten) { panel.innerHTML = '<div class="lz"><h2>Lehrerzimmer</h2><p class="lz-hinweis">Lade den Kursstand …</p></div>'; return; }
      const s = serien.find((x) => x.nr === z.serie) || serien[serien.length - 1];
      if (s && z.loes[s.nr] === undefined) ladeLoesungen(s.nr);
      const heute = z.kosten ? summe(z.kosten.zeilen.filter((x) => x.tag === z.kosten.heute)) : null;
      panel.innerHTML = `<div class="lz"><h2>Lehrerzimmer</h2>
        <div class="lz-kacheln">
          <button class="lz-kachel${z.ansicht === 'kurs' ? ' an' : ''}" type="button" data-lz="ansicht" data-wert="kurs"><b>Kursstand</b>wer wo steht</button>
          <a class="lz-kachel" href="#klausurtraining"><b>Klausuren</b>Abgaben und Punkte</a>
          <a class="lz-kachel" href="#feedback"><b>Feedback</b>Nachrichten der Tester</a>
          <button class="lz-kachel${z.ansicht === 'kosten' ? ' an' : ''}" type="button" data-lz="ansicht" data-wert="kosten"><b>Kosten</b>${heute ? `heute ≈ ${geld(heute.d)}` : 'KI-Verbrauch'}</button>
        </div>
        ${z.ansicht === 'kosten' ? kostenSeite() : z.person ? personSeite(s) : uebersicht(s)}
      </div>`;
    };

    const personen = () => z.daten.personen.filter((p) => z.tester || !p.tester);
    const klausurVon = (p) => z.klausur?.liste.find((x) => x.name === p.name) || null;
    const ki7 = (p) => Object.entries(p.ki || {}).filter(([t]) => tageZwischen(t, z.daten.heute) < 7).reduce((a, [, n]) => a + n, 0);

    // ---- Stufe 2: KI-Ergebnisse je Schüler
    async function ladeLoesungen(nr) {
      z.loes[nr] = null; // lädt
      try {
        const r = await fetch(new URL(`./loesungen/s${String(nr).padStart(2, '0')}.json`, import.meta.url));
        const j = r.ok ? await r.json() : { aufgaben: [] };
        z.loes[nr] = new Map((j.aufgaben || []).map((a) => [a.id, { titel: a.titel || a.id, schritt: a.schritt }]));
      } catch { z.loes[nr] = new Map(); }
      zeichne();
    }
    const kurzTitel = (nr, id) => (z.loes[nr]?.get(id)?.titel || id).split(' · ')[0];
    const stellenWort = (n) => (n === 1 ? '1 Stelle' : `${n} Stellen`);
    const kiVon = (p, nr) => (z.kiNach.get(String(p.id)) || []).filter((e) => e.serie === nr);
    const pruefungen = (ev) => ev.filter((e) => e.art === 'ergebnis' && (e.kategorie === 'richtig' || e.kategorie === 'stellen'));
    // Stand der KI-Prüfung in einem Schritt: je Aufgabe das letzte Ergebnis
    function pruefStand(p, s, schritt) {
      const m = z.loes[s.nr];
      if (!m) return null;
      const ev = pruefungen(kiVon(p, s.nr)).filter((e) => m.get(e.aufgabe)?.schritt === schritt);
      if (!ev.length) return null;
      const letzte = new Map();
      for (const e of ev) letzte.set(e.aufgabe, e);
      const l = [...letzte.values()];
      return { f: l.some((e) => e.kategorie === 'stellen'), text: l.map((e) => `${kurzTitel(s.nr, e.aufgabe)}: ${e.kategorie === 'richtig' ? 'richtig' : stellenWort(e.anzahl)}`).join('; ') };
    }
    const KATEGORIE = { fluechtig: 'Flüchtigkeit', denkfehler: 'Denkfehler', luecke: 'Lücke', schreibweise: 'Schreibweise', operator: 'Operator' };
    function pruefListe(p, s) {
      const ev = kiVon(p, s.nr);
      const kopf = `<b>KI in Serie ${s.nr}</b>`;
      if (z.ki === null) return `<div>${kopf}<p class="lz-hinweis">Die KI-Ergebnisse ließen sich nicht laden.</p></div>`;
      if (!ev.length) return `<div>${kopf}<p class="lz-hinweis">Noch nichts aufgezeichnet. Ergebnisse je Schüler gibt es erst seit dem 17.12.</p></div>`;
      const nach = new Map();
      for (const e of ev) { if (!nach.has(e.aufgabe)) nach.set(e.aufgabe, []); nach.get(e.aufgabe).push(e); }
      const zeilen = [...nach].map(([auf, l]) => {
        const erg = pruefungen(l);
        const unl = l.filter((e) => e.art === 'ergebnis' && !['richtig', 'stellen'].includes(e.kategorie)).length;
        const fehler = new Map();
        for (const e of l.filter((x) => x.art === 'stelle' && x.fehlvorstellung)) fehler.set(e.fehlvorstellung, KATEGORIE[e.kategorie] || e.kategorie || '');
        const zahl = (f, wort, mehr) => { const n = l.filter(f).length; return n ? `${n} ${n === 1 ? wort : mehr}` : ''; };
        const sonst = [zahl((e) => ['frueh_anstoss', 'anstoss'].includes(e.art) || (e.art === 'hilfe' && /^anstoss:/.test(e.text || '')), 'Anstoß', 'Anstöße'), zahl((e) => ['frage', 'nachfragen', 'widerspruch'].includes(e.art), 'Frage', 'Fragen'),
          l.some((e) => e.art === 'musterloesung') ? 'Musterlösung angesehen' : '', unl ? `${unl}× unleserlich/unpassend` : ''].filter(Boolean);
        const verlauf = erg.map((e) => `<span class="${e.kategorie === 'richtig' ? 'lz-pr-r' : 'lz-pr-f'}">${e.kategorie === 'richtig' ? 'richtig' : stellenWort(e.anzahl)}</span>`).join(' → ');
        const tag = l[l.length - 1].tag;
        return `<div><b>${esc(z.loes[s.nr]?.get(auf)?.titel || auf)}</b> <small>(${datum(tag)})</small><br>
          ${erg.length ? `${erg.length === 1 ? '1 Prüfung' : `${erg.length} Prüfungen`}: ${verlauf}` : 'keine Prüfung'}${sonst.length ? ` · ${esc(sonst.join(' · '))}` : ''}
          ${fehler.size ? `<br><small>Fehler: ${[...fehler].map(([f, k]) => `${esc(f)}${k ? ` (${esc(k)})` : ''}`).join('; ')}</small>` : ''}</div>`;
      }).join('');
      return `<div>${kopf}<div class="lz-pr">${zeilen}</div></div>`;
    }

    // ---- Stufe 2: Kosten (Schätzung aus Listenpreisen, Mitschrift seit dem Einspielen)
    function summe(zeilen) { return zeilen.reduce((a, x) => ({ d: a.d + dollar(x), n: a.n + x.aufrufe }), { d: 0, n: 0 }); }
    const ZWECK = [
      ['Lösung prüfen und Mentor', (x) => x.funktion === 'pruefen' && !['anstoss', 'nachfragen'].includes(x.aktion)],
      ['Anstöße und Nachfragen', (x) => x.funktion === 'pruefen' && ['anstoss', 'nachfragen'].includes(x.aktion)],
      ['Klausurkorrektur', (x) => x.funktion === 'klausur' && ['korrigieren', 'giac'].includes(x.aktion)],
      ['Nachfragen zur Klausur', (x) => x.funktion === 'klausur' && !['korrigieren', 'giac'].includes(x.aktion)],
    ];
    function kostenSeite() {
      if (z.kosten === undefined) return '<p class="lz-hinweis">Lade die Kosten …</p>';
      if (z.kosten === null) return '<p class="lz-hinweis">Die Kosten ließen sich nicht laden.</p>';
      const { heute } = z.kosten;
      const zeilen = z.kosten.zeilen.filter((x) => x.tag >= MITSCHRIFT_AB);
      const monate = (z.kosten.monate || []).filter((x) => x.monat >= MITSCHRIFT_AB.slice(0, 7));
      // Monatssummen des Startmonats enthalten auch Tage vor MITSCHRIFT_AB: diese aus den Tageszeilen abziehen geht nicht immer,
      // darum Startmonat aus Tageszeilen (40 Tage) nehmen, solange sie reichen, sonst Monatssumme (kleiner Überhang)
      const startMonat = MITSCHRIFT_AB.slice(0, 7);
      const tagesReichtBis = new Date(Date.parse(heute) - 40 * 864e5).toISOString().slice(0, 10) <= `${startMonat}-01`;
      const tester = new Set(z.daten.personen.filter((p) => p.tester).map((p) => String(p.id)));
      const gruppe = (x) => (x.rolle === 'lehrer' ? 'lehrer' : tester.has(String(x.person)) ? 'tester' : 'schueler');
      const d = new Date(Date.parse(heute)); const wt = (d.getUTCDay() + 6) % 7;
      const montag = new Date(Date.parse(heute) - wt * 864e5).toISOString().slice(0, 10);
      const jahr = heute.slice(0, 4);
      const [hj, hm, ht] = heute.split('-').map(Number);
      const ab = new Date(Date.UTC(hj, hm - 1 - (ht < ABRECHNUNG_TAG ? 1 : 0), ABRECHNUNG_TAG)).toISOString().slice(0, 10);
      // Zeitbereiche: Zeilen der Mitschrift + Konsolentage davor
      const ausMonaten = (f) => !z.kosten.monate ? zeilen.filter((x) => f(x.tag.slice(0, 7))) : [...monate.filter((x) => f(x.monat) && !(x.monat === startMonat && tagesReichtBis)),
        ...(tagesReichtBis && f(startMonat) ? zeilen.filter((x) => x.tag.startsWith(startMonat)) : [])];
      const zeit = [
        ['heute', zeilen.filter((x) => x.tag === heute), (t) => t === heute],
        ['diese Woche', zeilen.filter((x) => x.tag >= montag), (t) => t >= montag],
        [`Abrechnung seit ${datum(ab)}`, zeilen.filter((x) => x.tag >= ab), (t) => t >= ab],
        [jahr, ausMonaten((m) => m.startsWith(jahr)), (t) => t.startsWith(jahr)],
        ['gesamt', ausMonaten(() => true), () => true],
      ];
      const konsole = (f) => Object.entries(KONSOLE).filter(([t]) => f(t)).reduce((a, [, v]) => a + v, 0);
      const zelle = (a) => `<td>${a.n || a.d ? `${geld(a.d)}${a.n ? ` <span class="lz-hinweis">(${a.n})</span>` : ''}` : '–'}</td>`;
      const tabelle = (titel, reihen) => `<table><thead><tr><th>${titel}</th>${zeit.map(([t]) => `<th>${t}</th>`).join('')}</tr></thead><tbody>
        ${reihen.map(([t, f]) => `<tr><td>${t}</td>${zeit.map(([, l]) => zelle(summe(l.filter(f)))).join('')}</tr>`).join('')}
        <tr><td>vor der Mitschrift <span class="lz-hinweis">(Konsole)</span></td>${zeit.map(([, , k]) => zelle({ d: konsole(k), n: 0 })).join('')}</tr>
        <tr class="lz-summe"><td>Summe</td>${zeit.map(([, l, k]) => { const a = summe(l); return zelle({ d: a.d + konsole(k), n: a.n }); }).join('')}</tr></tbody></table>`;
      const tage = [];
      for (let i = 13; i >= 0; i--) tage.push(new Date(Date.parse(heute) - i * 864e5).toISOString().slice(0, 10));
      const tagTabelle = `<table><thead><tr><th>Tag</th><th>Schüler</th><th>Tester</th><th>Lehrkraft</th><th>Summe</th></tr></thead><tbody>
        ${tage.reverse().map((t) => {
          if (t < MITSCHRIFT_AB) { const k = KONSOLE[t]; return `<tr><td>${datum(t)}</td><td colspan="3" class="lz-hinweis">${KONSOLE_FEHLT.includes(t) ? 'Konsolenwert folgt' : 'Konsole, ohne Aufteilung'}</td>${zelle({ d: k || 0, n: 0 })}</tr>`; }
          const l = zeilen.filter((x) => x.tag === t); return `<tr><td>${datum(t)}</td>${['schueler', 'tester', 'lehrer'].map((g) => zelle(summe(l.filter((x) => gruppe(x) === g)))).join('')}${zelle(summe(l))}</tr>`; }).join('')}</tbody></table>`;
      // Kosten je Klausurabgabe: Korrektur der Schüler und Tester seit Beginn der Mitschrift / Abgaben seitdem
      const abg = (z.klausur?.liste || []).filter((x) => x.abgegeben && x.abgegeben >= MITSCHRIFT_AB).length;
      const korr = summe(zeit[4][1].filter((x) => x.funktion === 'klausur' && ['korrigieren', 'giac'].includes(x.aktion) && x.rolle !== 'lehrer'));
      return `<section class="lz-person lz-kosten">
          <div>${tabelle('Wer', [['Schüler', (x) => gruppe(x) === 'schueler'], ['Tester 🧪', (x) => gruppe(x) === 'tester'], ['Lehrkraft (Tests)', (x) => gruppe(x) === 'lehrer']])}</div>
          <div>${tabelle('Wofür', ZWECK)}</div>
          ${(() => { const v = summe(zeit[2][1]).d + konsole(zeit[2][2]); return `<p>Abrechnungszeitraum seit ${datum(ab)}: ≈ ${geld(v)} von ${GUTHABEN} $ verbraucht, Rest ≈ ${geld(Math.max(GUTHABEN - v, 0))}.</p>`; })()}
          ${abg && korr.n ? `<p>Klausurkorrektur: ≈ ${geld(korr.d / abg)} je Abgabe (${abg} ${abg === 1 ? 'Abgabe' : 'Abgaben'} seit ${datum(MITSCHRIFT_AB)}).</p>` : ''}
          <div><b>Die letzten 14 Tage</b>${tagTabelle}</div>
          <p class="lz-hinweis">In Klammern: Zahl der KI-Aufrufe. Ab ${datum(MITSCHRIFT_AB)} schreibt die App jeden KI-Aufruf mit und schätzt die Kosten aus den Listenpreisen;
            davor stehen die Tageswerte aus der Anthropic-Konsole (ohne Aufteilung nach Wer und Wofür).${KONSOLE_FEHLT.length ? ` Noch nachzutragen: ${KONSOLE_FEHLT.map(datum).join(', ')}` : ''}
            Maßgeblich bleibt die Konsole, dort steht auch das Guthaben.</p>
        </section>`;
    }
    const kostenVon = (p) => (z.kosten ? summe(z.kosten.zeilen.filter((x) => String(x.person) === String(p.id))) : null);

    function uebersicht(s) {
      const liste = personen();
      const erledigt = (p) => new Set(p.haken[s.kursId] || []);
      const anteil = (p) => { const e = erledigt(p); return s.schritte.length ? s.schritte.filter((x) => e.has(x.id)).length / s.schritte.length : 0; };
      const sortiert = [...liste].sort(z.sortierung === 'name' ? (a, b) => a.name.localeCompare(b.name, 'de')
        : z.sortierung === 'zuletzt' ? (a, b) => b.zuletzt.localeCompare(a.zuletzt) || a.name.localeCompare(b.name, 'de')
        : (a, b) => anteil(b) - anteil(a) || a.name.localeCompare(b.name, 'de'));
      // Gruppen nach Abschnitt (aufeinanderfolgende Schritte mit gleichem Abschnitt)
      const gruppen = [];
      for (const x of s.schritte) { const g = gruppen[gruppen.length - 1]; const t = /^\d/.test(x.abschnitt || '') ? x.abschnitt.replace(/^(\d+)\s+(\S+).*$/, '$1 $2') : ''; if (g && g.t === t) g.n++; else gruppen.push({ t, n: 1 }); }
      const kl = z.klausur;
      const zeilen = sortiert.map((p) => {
        const e = erledigt(p), a = anteil(p), tage = tageZwischen(p.zuletzt, z.daten.heute), k = klausurVon(p);
        const np = k?.notenpunkte;
        return `<tr><th class="lz-nm" scope="row"><button type="button" data-person="${esc(p.id)}">${esc(p.name)}</button>${p.tester ? ' <span title="App-Tester">🧪</span>' : ''}</th>
          ${s.schritte.map((x) => { const k = pruefStand(p, s, x.id); const ki = k ? `<i class="lz-kp lz-kp-${k.f ? 'f' : 'r'}"></i>` : '';
            const kt = k ? ` · KI: ${esc(k.text)}` : '';
            return e.has(x.id) ? `<td class="lz-ok" title="${esc(x.titel)}: ${uhr(p.zeiten?.[s.kursId]?.[x.id] || p.zuletzt)}${kt}">✓${ki}</td>` : `<td class="lz-leer"${k ? ` title="${esc(x.titel)}${kt}"` : ''}>${ki}</td>`; }).join('')}
          <td class="lz-pz"><i><b style="width:${Math.round(a * 100)}%"></b></i>${Math.round(a * 100)} %</td>
          <td class="lz-z">${(() => { const l = pruefungen(kiVon(p, s.nr)); return l.length ? `${l.filter((x) => x.kategorie === 'richtig').length}/${l.length}` : '–'; })()}</td>
          <td class="lz-z">${ki7(p)}</td>
          ${kl ? `<td class="lz-z${np != null && np < NP_UNTER ? ' lz-warn' : ''}">${np != null ? `${np} NP` : k ? (k.zustand === 'entwurf' ? 'Entwurf' : 'in Korrektur') : '–'}</td>` : ''}
          <td class="lz-z${tage >= INAKTIV_TAGE ? ' lz-warn' : ''}">${zuletztText(tage)}</td></tr>`;
      }).join('');
      const summe = s.schritte.map((x) => `<td>${liste.filter((p) => (p.haken[s.kursId] || []).includes(x.id)).length}</td>`).join('');
      return `<div class="lz-leiste">
          <select data-lz="serie" aria-label="Serie">${serien.map((x) => `<option value="${x.nr}"${x.nr === s.nr ? ' selected' : ''}>Serie ${x.nr} · ${esc(x.titel)}</option>`).join('')}</select>
          <label><input type="checkbox" data-lz="tester"${z.tester ? ' checked' : ''}> mit Testern</label>
          <label class="lz-rechts">sortiert nach <select data-lz="sortierung">
            ${[['fortschritt', 'Fortschritt'], ['name', 'Name'], ['zuletzt', 'zuletzt aktiv']].map(([w, t]) => `<option value="${w}"${z.sortierung === w ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        </div>
        <div class="lz-rahmen"><table>
          <thead><tr><th></th>${gruppen.map((g) => `<th class="lz-grp" colspan="${g.n}">${esc(g.t)}</th>`).join('')}<th colspan="5"></th></tr>
          <tr><th class="lz-nm lz-h">${liste.length} angemeldet</th>${s.schritte.map((x, i) => `<th class="lz-st lz-${farbe(x)}" title="${esc(x.titel)}">${esc(marke(x, i))}</th>`).join('')}
            <th class="lz-h">erledigt</th><th class="lz-h" title="KI-Prüfungen in dieser Serie: davon richtig / alle (je Schüler aufgezeichnet seit 17.12.)">KI ✓/Prüf.</th><th class="lz-h" title="KI-Nachrichten (Prüfen, Mentor, Anstoß) der letzten 7 Tage">KI 7 Tage</th>${kl ? `<th class="lz-h" title="${esc(kl.titel)}">Probeklausur</th>` : ''}<th class="lz-h">zuletzt aktiv</th></tr></thead>
          <tbody>${zeilen || '<tr><td colspan="99">Noch niemand angemeldet.</td></tr>'}
          <tr class="lz-summe"><th>erledigt von ${liste.length}</th>${summe}<td colspan="5"></td></tr></tbody></table></div>
        <p class="lz-hinweis">Spalten: Wissen blau, Beispiele orange, Übungen und Abitur grün, Leitfrage/Entdecken/Test lila; Spaltenkopf zeigt den vollen Titel.
          Orange: ${INAKTIV_TAGE} Tage nicht aktiv oder unter ${NP_UNTER} NP. Klick auf einen Namen öffnet die Schülerseite.
          Punkt in der Ecke: letzte KI-Prüfung im Schritt richtig (grün) oder mit Stellen (orange), Einzelheiten im Tooltip.${z.ki === null ? ' Die KI-Ergebnisse ließen sich nicht laden.' : ''}${z.klausur === null ? ' Die Klausurpunkte ließen sich nicht laden.' : ''}</p>`;
    }

    function personSeite(s) {
      const p = z.daten.personen.find((x) => String(x.id) === String(z.person));
      if (!p) { z.person = null; return uebersicht(s); }
      const e = new Set(p.haken[s.kursId] || []), zeiten = p.zeiten?.[s.kursId] || {};
      const tage = [];
      for (let i = 13; i >= 0; i--) { const d = new Date(Date.parse(z.daten.heute) - i * 864e5).toISOString().slice(0, 10); tage.push([d, p.ki?.[d] || 0]); }
      const max = Math.max(1, ...tage.map(([, n]) => n));
      const k = klausurVon(p);
      const andere = serien.filter((x) => x.nr !== s.nr).map((x) => { const h = new Set(p.haken[x.kursId] || []); const n = x.schritte.filter((y) => h.has(y.id)).length; return n ? `Serie ${x.nr}: ${n}/${x.schritte.length}` : ''; }).filter(Boolean);
      return `<div class="lz-leiste"><button type="button" class="lz-kachel" data-lz="zurueck">← Kursstand</button></div>
        <section class="lz-person"><h3>${esc(p.name)}${p.tester ? ' 🧪' : ''}</h3>
          <p class="lz-hinweis">Zuletzt aktiv: ${zuletztText(tageZwischen(p.zuletzt, z.daten.heute))} · KI-Nachrichten in 7 Tagen: ${ki7(p)}${(() => { const k = kostenVon(p); return k?.n ? ` · KI-Kosten seit ${datum(z.kosten.seit)}: ≈ ${geld(k.d)}` : ''; })()}</p>
          <div><b>Serie ${s.nr} · ${esc(s.titel)}</b> (${s.schritte.filter((x) => e.has(x.id)).length}/${s.schritte.length} erledigt)
            <ul>${s.schritte.map((x) => `<li class="${e.has(x.id) ? '' : 'offen'}">${e.has(x.id) ? '✓' : '○'} ${esc(x.titel)}${zeiten[x.id] ? ` <span class="lz-hinweis">(${uhr(zeiten[x.id])})</span>` : ''}</li>`).join('')}</ul></div>
          ${pruefListe(p, s)}
          <div><b>KI-Nutzung der letzten 14 Tage</b>
            <div class="lz-ki">${tage.map(([d, n]) => `<span class="${n ? '' : 'null'}" style="height:${Math.round((n / max) * 100)}%" title="${datum(d)}: ${n}"></span>`).join('')}</div>
            <div class="lz-ki-tage">${tage.map(([d]) => `<span>${new Date(d).getDate()}</span>`).join('')}</div></div>
          ${z.klausur ? `<div><b>${esc(z.klausur.titel)}:</b> ${k ? (k.notenpunkte != null ? `${k.notenpunkte} NP` : k.zustand === 'entwurf' ? 'Entwurf, nicht abgegeben' : 'in Korrektur') : 'keine Abgabe'}${k ? ' · <a href="#klausurtraining">im Klausurtraining ansehen</a>' : ''}</div>` : ''}
          ${andere.length ? `<div><b>Andere Serien:</b> ${andere.join(' · ')}</div>` : ''}
        </section>`;
    }

    const klick = (ev) => {
      const b = ev.target.closest('[data-person], [data-lz="zurueck"], [data-lz="ansicht"]');
      if (!b) return;
      if (b.dataset.lz === 'ansicht') { z.ansicht = b.dataset.wert; if (z.ansicht === 'kurs') z.person = null; zeichne(); return; }
      z.person = b.dataset.person ?? null;
      zeichne();
      panel.scrollIntoView?.({ block: 'start' });
    };
    const wechsel = (ev) => {
      const t = ev.target;
      if (t.dataset.lz === 'serie') z.serie = Number(t.value);
      else if (t.dataset.lz === 'tester') z.tester = t.checked;
      else if (t.dataset.lz === 'sortierung') z.sortierung = t.value;
      else return;
      zeichne();
    };
    panel.addEventListener('click', klick);
    panel.addEventListener('change', wechsel);

    (async () => {
      zeichne();
      try { z.daten = await A.rufe('uebersicht'); } catch (e) { z.fehler = e.message; zeichne(); return; }
      z.daten.heute ||= new Date().toISOString().slice(0, 10); // ältere Serverfassung ohne heute/zeiten/ki/id
      z.daten.personen.forEach((p, i) => { p.id ??= `p${i}`; });
      // Voreinstellung: die jüngste Serie, in der schon Häkchen stehen (sonst die letzte)
      const mit = serien.filter((x) => z.daten.personen.some((p) => (p.haken[x.kursId] || []).some((id) => x.schritte.some((y) => y.id === id))));
      z.serie = (mit[mit.length - 1] || serien[serien.length - 1])?.nr ?? null;
      zeichne();
      // Stufe 2: KI-Ergebnisse je Schüler und Kosten (ältere Serverfassung ohne diese Aktionen: Hinweis statt Fehler)
      rufeFunktion(PRUEFEN, 'schueler_ki').then((j) => {
        z.ki = j;
        for (const e of j.ereignisse || []) { const k = String(e.person); if (!z.kiNach.has(k)) z.kiNach.set(k, []); z.kiNach.get(k).push(e); }
      }, () => { z.ki = null; }).then(zeichne);
      rufeFunktion(PRUEFEN, 'kosten').then((j) => { z.kosten = j; }, () => { z.kosten = null; }).then(zeichne);
      // Probeklausur: die jüngste freigeschaltete
      const kl = [...KLAUSUREN].filter((k) => k.art === 'probeklausur' && Date.parse(k.frei_ab) <= Date.now()).pop();
      if (!kl) return;
      try {
        const r = await fetch(KLAUSUR, { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ aktion: 'lehrer_liste', kennung: kl.kennung, token: JSON.parse(localStorage.getItem('oberstufen-sitzung') || 'null')?.token }) });
        const j = await r.json();
        z.klausur = r.ok ? { titel: j.titel || kl.titel, liste: (j.liste || []).filter((x) => x.rolle !== 'lehrer') } : null;
      } catch { z.klausur = null; }
      zeichne();
    })();
    return () => { z.weg = true; document.body.classList.remove('lz-breit'); panel.removeEventListener('click', klick); panel.removeEventListener('change', wechsel); };
  },
};
