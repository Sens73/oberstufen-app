// Reihenfolge im Kurs (Andreas, 30.11.2026): Themen, Serien und Schritte innerhalb einer Serie lassen sich
// im Lehrermodus verschieben. Die Reihenfolge gilt zuerst nur im Gerät (localStorage); „Für alle übernehmen“
// gibt eine Datei reihenfolge.json aus, die als kurs/reihenfolge.json neben der App liegt und beim Start
// gelesen wird. Später ersetzt der Datendienst (IServ-Anmeldung) die Datei; die Form bleibt:
//   { "themen": [themaId, …], "serien": { themaId: [serienNr, …] }, "schritte": { serienNr: [schrittId, …] } }
// Fehlt etwas in der Reihenfolge (neues Thema, neue Serie), kommt es hinten dazu; ein neuer Schritt bleibt
// an seinem Platz in der Serie (hinter seinem Vorgänger aus der Serie). Häkchen hängen an der Schritt-ID
// und gehen beim Umsortieren nicht verloren.
const SCHLUESSEL = 'vektorraum-reihenfolge';
const LEHRER = 'vektorraum-lehrer';
let ausDatei = null;
let ladung = null;

// Liste nach gespeicherten IDs ordnen. Unbekannte IDs fallen weg, fehlende Einträge kommen hinten dazu
// (anhaengen) oder hinter ihren Vorgänger aus der ursprünglichen Liste (amPlatz).
export function ordne(liste, ids, idVon, amPlatz) {
  if (!Array.isArray(ids) || !ids.length) return liste.slice();
  const nachId = new Map(liste.map((x) => [String(idVon(x)), x]));
  const erg = [];
  const gesehen = new Set();
  ids.forEach((id) => {
    const x = nachId.get(String(id));
    if (x && !gesehen.has(x)) { erg.push(x); gesehen.add(x); }
  });
  liste.forEach((x, i) => {
    if (gesehen.has(x)) return;
    if (!amPlatz) { erg.push(x); gesehen.add(x); return; }
    let ort = 0;
    for (let j = i - 1; j >= 0; j--) {
      const k = erg.indexOf(liste[j]);
      if (k >= 0) { ort = k + 1; break; }
    }
    erg.splice(ort, 0, x);
    gesehen.add(x);
  });
  return erg;
}

// Sichtbaren Teil (z. B. nur die Themen der gewählten Phase) neu geordnet in die volle Liste einsetzen:
// die anderen Einträge behalten ihren Platz.
export function einsetzen(voll, teil) {
  const menge = new Set(teil.map(String));
  let i = 0;
  const erg = voll.map((id) => (menge.has(String(id)) ? teil[i++] : id));
  return erg.concat(teil.slice(i).filter((id) => !voll.map(String).includes(String(id))));
}

// Kurse (Themen mit Serien mit Schritten) nach einer Reihenfolge ordnen, ohne das Original zu ändern.
export function anwenden(kurse, r) {
  if (!r) return kurse;
  const themen = ordne(kurse, r.themen, (k) => k.id, false);
  return themen.map((k) => ({
    ...k,
    serien: ordne(k.serien, r.serien && r.serien[k.id], (s) => s.nr, false).map((s) => ({
      ...s,
      schritte: ordne(s.schritte, r.schritte && r.schritte[s.nr], (x) => x.id, true),
    })),
  }));
}

// Reihenfolge aus dem jetzigen Stand ablesen (für die Datei „Für alle übernehmen“).
export function ablesen(kurse) {
  const r = { themen: kurse.map((k) => k.id), serien: {}, schritte: {} };
  kurse.forEach((k) => {
    r.serien[k.id] = k.serien.map((s) => s.nr);
    k.serien.forEach((s) => { r.schritte[s.nr] = s.schritte.map((x) => x.id); });
  });
  return r;
}

function lesen() {
  try { return JSON.parse(localStorage.getItem(SCHLUESSEL) || 'null'); } catch (e) { return null; }
}
export function imGeraet() { return lesen(); }
export function aktuell() { return lesen() || ausDatei; }
export function speichern(r) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(r)); } catch (e) { /* privater Modus */ }
}
export function verwerfen() {
  try { localStorage.removeItem(SCHLUESSEL); } catch (e) { /* privater Modus */ }
}
// Einen Teil der Reihenfolge ändern: art = 'themen' | 'serien' | 'schritte', schluessel = Thema bzw. Serie.
export function setze(kurse, art, schluessel, ids) {
  const r = ablesen(anwenden(kurse, aktuell()));
  if (art === 'themen') r.themen = einsetzen(r.themen, ids);
  else r[art][schluessel] = einsetzen(r[art][schluessel] || [], ids);
  speichern(r);
}

// kurs/reihenfolge.json einmal beim Start lesen; fehlt sie, bleibt die Reihenfolge der Serien.
export function laden() {
  if (!ladung) {
    ladung = fetch('kurs/reihenfolge.json', { cache: 'no-cache' })
      .then((a) => (a.ok ? a.json() : null))
      .catch(() => null)
      .then((d) => { ausDatei = d; return d; });
  }
  return ladung;
}
export function geladen() { return !!ladung; }

export function lehrer() { try { return localStorage.getItem(LEHRER) === '1'; } catch (e) { return false; } }
export function setzeLehrer(an) {
  try { if (an) localStorage.setItem(LEHRER, '1'); else localStorage.removeItem(LEHRER); } catch (e) { /* privater Modus */ }
}
