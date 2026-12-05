// Abitur-Fundus: alle passenden Abituraufgaben einer Serie, frei wählbar, ohne Kennzeichnung von Pflicht
// oder Zusatz und ohne Reihenfolge-Empfehlung (Andreas, 05.12.2026). Je Aufgabe ein Häkchen
// (Fortschritt-Schlüssel „<Schritt>:<Kennung>“), aufklappbar mit dem Aufgabenblatt und, falls vorhanden, dem Ergebnis.
// Daten: { kennung, titel, herkunft, bilder?: [{ datei, b, h }], ergebnis? }.
import * as F from '../fortschritt.js';
import { tex } from './tex.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const offen = new Set();

export function fundusHTML(kurs, schritt, aufgaben) {
  const fertig = aufgaben.filter((a) => F.erledigt(kurs, `${schritt}:${a.kennung}`)).length;
  return `<div class="f-karte" data-fundus="${esc(schritt)}">
    <p class="t-kopf"><b>Abitur-Fundus</b><span>${fertig} von ${aufgaben.length} bearbeitet · wähle frei</span></p>
    <ul class="f-liste">${aufgaben.map((a) => {
      const key = `${schritt}:${a.kennung}`, an = F.erledigt(kurs, key), auf = offen.has(key);
      return `<li class="f-aufgabe ${an ? 'fertig' : ''}">
        <div class="f-zeile"><button class="m-kaest" data-f-haken="${esc(key)}" aria-pressed="${an}" aria-label="${esc(a.titel)}: ${an ? 'Haken entfernen' : 'abhaken'}">${an ? '✓' : ''}</button>
          <button class="f-titel" data-f-auf="${esc(key)}" aria-expanded="${auf}"><b>${esc(a.titel)}</b>${a.herkunft ? `<small>${esc(a.herkunft)}</small>` : ''}<span aria-hidden="true">${auf ? '▴' : '▾'}</span></button></div>
        ${auf ? `<div class="f-inhalt">${(a.bilder || []).map((b) => `<a class="m-blatt-link" href="kurs/${esc(b.datei)}" target="_blank" rel="noopener"><img class="m-blatt" src="kurs/${esc(b.datei)}" width="${b.b}" height="${b.h}" alt="${esc(a.titel)}" loading="lazy"></a>`).join('') || '<p class="f-leer">Das Aufgabenblatt erscheint hier, sobald die Serie fertig gesetzt ist.</p>'}
          ${a.ergebnis ? `<details class="f-ergebnis"><summary>Ergebnis vergleichen</summary>${tex(a.ergebnis, 'p')}</details>` : ''}</div>` : ''}
      </li>`;
    }).join('')}</ul>
  </div>`;
}

const angebunden = new WeakSet(); // panel wird beim Werkzeugwechsel ersetzt (cloneNode kopiert data-*)
export function anbinden(panel, kontext) {
  if (angebunden.has(panel)) return;
  angebunden.add(panel);
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'), karte = b?.closest('[data-fundus]');
    if (!karte) return;
    const { kurs, aufgaben } = kontext(karte.dataset.fundus) || {};
    if (!aufgaben) return;
    if (b.dataset.fHaken) F.setze(kurs, b.dataset.fHaken, !F.erledigt(kurs, b.dataset.fHaken));
    else if (b.dataset.fAuf) { if (offen.has(b.dataset.fAuf)) offen.delete(b.dataset.fAuf); else offen.add(b.dataset.fAuf); }
    else return;
    karte.outerHTML = fundusHTML(kurs, karte.dataset.fundus, aufgaben);
    import('./tex.js').then((T) => T.aufwerten(panel));
  });
}
