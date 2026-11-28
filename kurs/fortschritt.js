// Fortschritt der Schülerinnen und Schüler. Vorerst nur im Gerät (localStorage), ohne Anmeldung.
// Später ersetzt ein Speicher mit IServ-Anmeldung diese Funktionen; die Schnittstelle bleibt gleich:
//   erledigt(kurs, schritt) → boolean, setze(kurs, schritt, wert), alle(kurs) → { schritt: { erledigt, zeit } }
const SCHLUESSEL = 'vektorraum-fortschritt';

function lesen() {
  try { return JSON.parse(localStorage.getItem(SCHLUESSEL) || '{}'); } catch { return {}; }
}
function schreiben(d) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(d)); } catch { /* privater Modus */ }
}

export function alle(kurs) { return lesen()[kurs] || {}; }
export function erledigt(kurs, schritt) { return !!alle(kurs)[schritt]?.erledigt; }
export function setze(kurs, schritt, wert) {
  const d = lesen();
  d[kurs] = d[kurs] || {};
  if (wert) d[kurs][schritt] = { erledigt: true, zeit: new Date().toISOString() };
  else delete d[kurs][schritt];
  schreiben(d);
}
