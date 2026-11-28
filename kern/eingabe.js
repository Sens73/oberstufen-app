// Eingabefelder in Schulschreibweise: Spaltenvektor aus drei Feldern in großen Klammern.
import { lies } from './bruch.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function spaltenfeld(schluessel, werte, beschriftung) {
  const felder = [0, 1, 2].map((i) => `<input class="komponente" inputmode="text" autocomplete="off" spellcheck="false"
    data-feld="${schluessel}" data-i="${i}" value="${esc(werte[i] ?? '')}" aria-label="${esc(beschriftung)}, x${'₁₂₃'[i]}">`).join('');
  return `<span class="spaltenfeld" role="group" aria-label="${esc(beschriftung)}">${felder}</span>`;
}

export function liesSpalte(wurzel, schluessel, bezeichnung) {
  return [0, 1, 2].map((i) => {
    const feld = wurzel.querySelector(`[data-feld="${schluessel}"][data-i="${i}"]`);
    try { const b = lies(feld.value); feld.classList.remove('falsch'); return b; }
    catch (e) { feld.classList.add('falsch'); throw new Error(`${bezeichnung}, ${i + 1}. Koordinate: ${e.message}`); }
  });
}

export function setzeSpalte(wurzel, schluessel, werte) {
  werte.forEach((w, i) => { wurzel.querySelector(`[data-feld="${schluessel}"][data-i="${i}"]`).value = w; });
}

// Punkt in Koordinatenschreibweise: A( □ | □ | □ ). Gelesen wird wie beim Spaltenfeld (liesSpalte).
export function punktfeld(schluessel, werte, name) {
  const felder = [0, 1, 2].map((i) => `<input class="komponente" inputmode="text" autocomplete="off" spellcheck="false"
    data-feld="${schluessel}" data-i="${i}" value="${esc(werte[i] ?? '')}" aria-label="Punkt ${esc(name)}, x${'₁₂₃'[i]}">`).join('<span class="strich">|</span>');
  return `<span class="punktfeld" role="group" aria-label="Punkt ${esc(name)}"><i>${esc(name)}</i>(${felder})</span>`;
}
