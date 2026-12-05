// Selbsttest als Quiz mit Häkchen. Daten aus der TeX (Selbsttest: je Frage \item … \antwort{…},
// davor „% app: kennung=…; auswahl=A|B|C; richtig=2“): { kennung, frage, antwort, auswahl?, richtig? }.
// Auswahlfragen prüft die App sofort; offene Fragen: „Antwort zeigen“, dann selbst einschätzen.
// Ein Häkchen je Frage (Fortschritt-Schlüssel „<Schritt>:<Kennung>“) für „gewusst“.
import * as F from '../fortschritt.js';
import { tex } from './tex.js';

const zustand = new Map(); // Schritt:Kennung → { gewaehlt, gezeigt }
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function quizHTML(kurs, schritt, fragen) {
  const gewusst = fragen.filter((f) => F.erledigt(kurs, `${schritt}:${f.kennung}`)).length;
  return `<div class="q-karte" data-quiz="${esc(schritt)}">
    <p class="t-kopf"><b>Selbsttest</b><span>${gewusst} von ${fragen.length} gewusst</span></p>
    <ol class="q-fragen">${fragen.map((f, i) => {
      const key = `${schritt}:${f.kennung}`, z = zustand.get(key) || {}, an = F.erledigt(kurs, key);
      let unten = '';
      if (f.auswahl?.length) {
        const fertig = z.gewaehlt !== undefined;
        unten = `<div class="q-auswahl">${f.auswahl.map((t, k) => {
          const kl = fertig ? (k + 1 === f.richtig ? 'richtig' : k === z.gewaehlt ? 'falsch' : '') : '';
          return `<button class="q-option ${kl}" data-q-wahl="${k}" data-q-key="${esc(key)}" ${fertig ? 'disabled' : ''}>${tex(t)}</button>`;
        }).join('')}</div>${fertig ? `<p class="t-rueck ${z.gewaehlt + 1 === f.richtig ? 'ja' : 'nein'}">${z.gewaehlt + 1 === f.richtig ? '✓ Richtig. ' : 'Noch nicht. '}${tex(f.antwort)}</p><button class="leise-knopf" data-q-nochmal="${esc(key)}">noch einmal</button>` : ''}`;
      } else {
        unten = z.gezeigt
          ? `<p class="q-antwort">${tex(f.antwort)}</p><div class="q-selbst"><button class="m-knopf ${an ? 'erledigt' : 'gruen'}" data-q-gewusst="${esc(key)}">${an ? 'Gewusst ✓' : 'Gewusst'}</button><button class="m-knopf hell" data-q-unsicher="${esc(key)}">Noch unsicher</button></div>`
          : `<button class="m-knopf hell" data-q-zeigen="${esc(key)}">Antwort zeigen</button>`;
      }
      return `<li class="q-frage ${an ? 'gewusst' : ''}"><span class="q-nr">${an ? '✓' : i + 1}</span><div>${tex(f.frage, 'p')}${unten}</div></li>`;
    }).join('')}</ol>
  </div>`;
}

const angebunden = new WeakSet(); // panel wird beim Werkzeugwechsel ersetzt (cloneNode kopiert data-*)
export function anbinden(panel, kontext) {
  if (angebunden.has(panel)) return;
  angebunden.add(panel);
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'), karte = b?.closest('[data-quiz]');
    if (!karte) return;
    const { kurs, fragen } = kontext(karte.dataset.quiz) || {};
    if (!fragen) return;
    const key = b.dataset.qKey || b.dataset.qZeigen || b.dataset.qGewusst || b.dataset.qUnsicher || b.dataset.qNochmal;
    if (!key) return;
    const z = zustand.get(key) || {};
    const f = fragen.find((x) => `${karte.dataset.quiz}:${x.kennung}` === key);
    if (b.dataset.qWahl !== undefined) { z.gewaehlt = Number(b.dataset.qWahl); F.setze(kurs, key, z.gewaehlt + 1 === f.richtig); }
    else if (b.dataset.qZeigen) z.gezeigt = true;
    else if (b.dataset.qGewusst) F.setze(kurs, key, true);
    else if (b.dataset.qUnsicher) F.setze(kurs, key, false);
    else if (b.dataset.qNochmal) delete z.gewaehlt;
    zustand.set(key, z);
    karte.outerHTML = quizHTML(kurs, karte.dataset.quiz, fragen);
    import('./tex.js').then((T) => T.aufwerten(panel));
  });
}
