// Reiter „Lehrerzimmer“ (Andreas 16.12.2026): nur für die Lehrkraft. Stufe 1: Kursstand einer ganzen Serie auf einen Blick
// (Schüler × Schritte), dazu KI-Nutzung der letzten 7 Tage, Probeklausur und „zuletzt aktiv“; Klick auf einen Namen
// öffnet die Schülerseite. Alles aus vorhandenen Daten: Funktion „anmeldung“ (Aktion „uebersicht“: Häkchen mit Zeit,
// KI-Nutzung je Tag) und Funktion „klausur“ (Aktion „lehrer_liste“). Im Gerät bleibt nichts gespeichert.
// Ersetzt den früheren Knopf „Kursstand ansehen“ (uebersicht.js). Stufe 2 (Ergebnisse der KI-Prüfung je Schüler, Kosten) folgt.
import { KURSE } from './kurse.js';
import { KLAUSUREN } from './klausuren.js';
import * as A from './anmeldung.js';

const KLAUSUR = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/klausur';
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
    const z = { daten: null, klausur: undefined, fehler: '', serie: null, tester: false, sortierung: 'fortschritt', person: null, weg: false };

    const zeichne = () => {
      if (z.weg) return;
      if (z.fehler) { panel.innerHTML = `<div class="lz"><h2>Lehrerzimmer</h2><p>Der Kursstand ließ sich nicht laden: ${esc(z.fehler)}</p></div>`; return; }
      if (!z.daten) { panel.innerHTML = '<div class="lz"><h2>Lehrerzimmer</h2><p class="lz-hinweis">Lade den Kursstand …</p></div>'; return; }
      const s = serien.find((x) => x.nr === z.serie) || serien[serien.length - 1];
      panel.innerHTML = `<div class="lz"><h2>Lehrerzimmer</h2>
        <div class="lz-kacheln">
          <button class="lz-kachel an" type="button"><b>Kursstand</b>wer wo steht</button>
          <a class="lz-kachel" href="#klausurtraining"><b>Klausuren</b>Abgaben und Punkte</a>
          <a class="lz-kachel" href="#feedback"><b>Feedback</b>Nachrichten der Tester</a>
          <span class="lz-kachel" aria-disabled="true"><b>Kosten</b>folgt in Stufe 2</span>
        </div>
        ${z.person ? personSeite(s) : uebersicht(s)}
      </div>`;
    };

    const personen = () => z.daten.personen.filter((p) => z.tester || !p.tester);
    const klausurVon = (p) => z.klausur?.liste.find((x) => x.name === p.name) || null;
    const ki7 = (p) => Object.entries(p.ki || {}).filter(([t]) => tageZwischen(t, z.daten.heute) < 7).reduce((a, [, n]) => a + n, 0);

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
          ${s.schritte.map((x) => e.has(x.id) ? `<td class="lz-ok" title="${esc(x.titel)}: ${uhr(p.zeiten?.[s.kursId]?.[x.id] || p.zuletzt)}">✓</td>` : '<td class="lz-leer"></td>').join('')}
          <td class="lz-pz"><i><b style="width:${Math.round(a * 100)}%"></b></i>${Math.round(a * 100)} %</td>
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
          <thead><tr><th></th>${gruppen.map((g) => `<th class="lz-grp" colspan="${g.n}">${esc(g.t)}</th>`).join('')}<th colspan="4"></th></tr>
          <tr><th class="lz-nm lz-h">${liste.length} angemeldet</th>${s.schritte.map((x, i) => `<th class="lz-st lz-${farbe(x)}" title="${esc(x.titel)}">${esc(marke(x, i))}</th>`).join('')}
            <th class="lz-h">erledigt</th><th class="lz-h" title="KI-Nachrichten (Prüfen, Mentor, Anstoß) der letzten 7 Tage">KI 7 Tage</th>${kl ? `<th class="lz-h" title="${esc(kl.titel)}">Probeklausur</th>` : ''}<th class="lz-h">zuletzt aktiv</th></tr></thead>
          <tbody>${zeilen || '<tr><td colspan="99">Noch niemand angemeldet.</td></tr>'}
          <tr class="lz-summe"><th>erledigt von ${liste.length}</th>${summe}<td colspan="4"></td></tr></tbody></table></div>
        <p class="lz-hinweis">Spalten: Wissen blau, Beispiele orange, Übungen und Abitur grün, Leitfrage/Entdecken/Test lila; Spaltenkopf zeigt den vollen Titel.
          Orange: ${INAKTIV_TAGE} Tage nicht aktiv oder unter ${NP_UNTER} NP. Klick auf einen Namen öffnet die Schülerseite.${z.klausur === null ? ' Die Klausurpunkte ließen sich nicht laden.' : ''}</p>`;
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
          <p class="lz-hinweis">Zuletzt aktiv: ${zuletztText(tageZwischen(p.zuletzt, z.daten.heute))} · KI-Nachrichten in 7 Tagen: ${ki7(p)}</p>
          <div><b>Serie ${s.nr} · ${esc(s.titel)}</b> (${s.schritte.filter((x) => e.has(x.id)).length}/${s.schritte.length} erledigt)
            <ul>${s.schritte.map((x) => `<li class="${e.has(x.id) ? '' : 'offen'}">${e.has(x.id) ? '✓' : '○'} ${esc(x.titel)}${zeiten[x.id] ? ` <span class="lz-hinweis">(${uhr(zeiten[x.id])})</span>` : ''}</li>`).join('')}</ul></div>
          <div><b>KI-Nutzung der letzten 14 Tage</b>
            <div class="lz-ki">${tage.map(([d, n]) => `<span class="${n ? '' : 'null'}" style="height:${Math.round((n / max) * 100)}%" title="${datum(d)}: ${n}"></span>`).join('')}</div>
            <div class="lz-ki-tage">${tage.map(([d]) => `<span>${new Date(d).getDate()}</span>`).join('')}</div></div>
          ${z.klausur ? `<div><b>${esc(z.klausur.titel)}:</b> ${k ? (k.notenpunkte != null ? `${k.notenpunkte} NP` : k.zustand === 'entwurf' ? 'Entwurf, nicht abgegeben' : 'in Korrektur') : 'keine Abgabe'}${k ? ' · <a href="#klausurtraining">im Klausurtraining ansehen</a>' : ''}</div>` : ''}
          ${andere.length ? `<div><b>Andere Serien:</b> ${andere.join(' · ')}</div>` : ''}
        </section>`;
    }

    const klick = (ev) => {
      const b = ev.target.closest('[data-person], [data-lz="zurueck"]');
      if (!b) return;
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
