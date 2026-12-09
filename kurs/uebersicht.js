// Lehrerübersicht: Stand jeder Schülerin und jedes Schülers je Serie eines Themas (nur Rolle „lehrer“).
// Die Daten holt die Serverfunktion „anmeldung“ (Aktion „uebersicht“); im Gerät bleibt nichts gespeichert.
import { KURSE } from './kurse.js';
import * as A from './anmeldung.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const datum = (iso) => { const [j, m, t] = iso.split('-'); return `${t}.${m}.${j.slice(2)}`; };

function tabelle(kurs, personen) {
  const kopf = kurs.serien.map((s) => `<th title="${esc(s.titel)}">#${s.nr}</th>`).join('');
  const zeilen = personen.map((p) => {
    const erledigt = new Set(p.haken[kurs.id] || []);
    let alle = 0, fertig = 0;
    const zellen = kurs.serien.map((s) => {
      const n = s.schritte.filter((x) => erledigt.has(x.id)).length;
      alle += s.schritte.length; fertig += n;
      const a = s.schritte.length ? n / s.schritte.length : 0;
      return `<td><span class="ue-zahl">${n}/${s.schritte.length}</span><i class="ue-balken"><b style="width:${Math.round(a * 100)}%"></b></i></td>`;
    }).join('');
    return `<tr><th scope="row">${esc(p.name)}${p.tester ? ' <span title="App-Tester">🧪</span>' : ''}</th>${zellen}<td class="ue-summe">${alle ? Math.round((fertig / alle) * 100) : 0} %</td><td class="ue-datum">${datum(p.zuletzt)}</td></tr>`;
  }).join('');
  return `<table class="ue-tabelle"><thead><tr><th>Name</th>${kopf}<th>gesamt</th><th>zuletzt</th></tr></thead><tbody>${zeilen || '<tr><td colspan="99">Noch niemand angemeldet.</td></tr>'}</tbody></table>`;
}

export async function zeige() {
  const d = document.createElement('dialog');
  d.className = 'ue-dialog';
  d.innerHTML = '<p>Lade den Kursstand …</p>';
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.showModal();
  let daten;
  try { daten = await A.rufe('uebersicht'); } catch (e) {
    d.innerHTML = `<p>Die Übersicht ließ sich nicht laden: ${esc(e.message)}</p><form method="dialog"><button>Schließen</button></form>`;
    return;
  }
  // Zuerst das Thema, in dem die meisten Häkchen stehen
  const zahl = (k) => daten.personen.reduce((s, p) => s + (p.haken[k.id]?.length || 0), 0);
  let kurs = [...KURSE].sort((a, b) => zahl(b) - zahl(a))[0];
  const zeichne = () => {
    d.innerHTML = `<header class="ue-kopf"><h2>Kursstand</h2>
      <select aria-label="Thema">${KURSE.map((k) => `<option value="${k.id}"${k === kurs ? ' selected' : ''}>${esc(k.titel)}</option>`).join('')}</select>
      <form method="dialog"><button aria-label="Schließen">✕</button></form></header>
      <p class="ue-hinweis">${daten.personen.length} angemeldet · Schritte erledigt je Serie</p>
      <div class="ue-rahmen">${tabelle(kurs, daten.personen)}</div>`;
    d.querySelector('select').addEventListener('change', (e) => { kurs = KURSE.find((k) => k.id === e.target.value); zeichne(); });
  };
  zeichne();
}
