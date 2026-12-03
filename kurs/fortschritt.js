// Fortschritt der Schülerinnen und Schüler. Ohne Anmeldung nur im Gerät (localStorage).
// Mit IServ-Anmeldung ist der Speicher bei Supabase maßgeblich; das Gerät hält eine Kopie, damit die
// Schnittstelle synchron bleibt: erledigt(kurs, schritt) → boolean, setze(kurs, schritt, wert),
// alle(kurs) → { schritt: { erledigt, zeit } }. Änderungen ohne Netz warten in einer Liste.
import * as A from './anmeldung.js';

const SCHLUESSEL = 'vektorraum-fortschritt';
const AUSSTEHEND = 'oberstufen-ausstehend';

function lesen(s = SCHLUESSEL, leer = {}) {
  try { return JSON.parse(localStorage.getItem(s) || 'null') || leer; } catch { return leer; }
}
function schreiben(d, s = SCHLUESSEL) {
  try { localStorage.setItem(s, JSON.stringify(d)); } catch { /* privater Modus */ }
}

export function alle(kurs) { return lesen()[kurs] || {}; }
export function erledigt(kurs, schritt) { return !!alle(kurs)[schritt]?.erledigt; }
export function setze(kurs, schritt, wert) {
  const d = lesen();
  d[kurs] = d[kurs] || {};
  if (wert) d[kurs][schritt] = { erledigt: true, zeit: new Date().toISOString() };
  else delete d[kurs][schritt];
  schreiben(d);
  if (A.angemeldet()) {
    schreiben([...lesen(AUSSTEHEND, []), { kurs, schritt, wert: !!wert }], AUSSTEHEND);
    senden();
  }
}

let laeuft = null;
// Ausstehende Änderungen der Reihe nach schicken; bricht beim ersten Netzfehler ab und versucht es später.
function senden() {
  laeuft ||= (async () => {
    try {
      for (let liste = lesen(AUSSTEHEND, []); liste.length; liste = lesen(AUSSTEHEND, [])) {
        await A.rufe('setzen', liste[0]);
        schreiben(lesen(AUSSTEHEND, []).slice(1), AUSSTEHEND);
      }
    } catch { /* später erneut */ } finally { laeuft = null; }
  })();
  return laeuft;
}

// Nach dem Anmelden (neu = true) zuerst die Häkchen des Geräts übernehmen, danach immer:
// ausstehende Änderungen schicken und den Stand vom Server holen. Gibt true zurück, wenn sich etwas änderte.
export async function abgleichen(neu = false) {
  if (!A.angemeldet()) return false;
  try {
    if (neu) await A.rufe('uebernehmen', { daten: lesen() });
    await senden();
    if (lesen(AUSSTEHEND, []).length) return false;
    const { haken } = await A.rufe('laden');
    const vorher = JSON.stringify(lesen());
    schreiben(haken);
    return JSON.stringify(haken) !== vorher;
  } catch { return false; }
}

// Beim Abmelden bleiben keine Häkchen im Gerät (geteilte iPads); sie liegen ja auf dem Server.
export function geraetLeeren() {
  localStorage.removeItem(SCHLUESSEL);
  localStorage.removeItem(AUSSTEHEND);
}
