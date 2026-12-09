// Anmeldung über IServ (OpenID Connect mit PKCE). Die App kennt kein Geheimnis: Sie schickt den
// Einmal-Code an die Serverfunktion „anmeldung“ bei Supabase (Frankfurt), die ihn einlöst und ein
// eigenes Sitzungszeichen zurückgibt. Gespeichert wird im Gerät nur dieses Zeichen und die Rolle.
const FUNKTION = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/anmeldung';
const ISERV = 'https://gy-her.de/iserv/auth/auth';
const CLIENT_ID = '6e216dd8-1835-4dc0-afec-5dd1c10e4877';
const REDIRECT = 'https://sens73.github.io/oberstufen-app/';
const SITZUNG = 'oberstufen-sitzung';
const UNTERWEGS = 'oberstufen-anmeldung-unterwegs';

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const zufall = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));

function sitzung() {
  try { return JSON.parse(localStorage.getItem(SITZUNG) || 'null'); } catch { return null; }
}
export const angemeldet = () => !!sitzung()?.token;
export const rolle = () => sitzung()?.rolle || null;
// Vorab-Fassungen (Serien, Videos, Lernwege vor dem Freischalttermin) sehen Lehrkraft und Tester (IServ-Gruppe „App-Tester“, Andreas 09.12.2026)
export const vorab = () => rolle() === 'lehrer' || rolle() === 'tester';
// Hat IServ bei der letzten Anmeldung die Testergruppe geliefert? (Kontrolle für die Lehrkraft)
export const testerGruppe = () => !!sitzung()?.tester;
export const moeglich = () => location.origin + location.pathname === REDIRECT;

export async function rufe(aktion, daten = {}) {
  const r = await fetch(FUNKTION, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ aktion, token: sitzung()?.token, ...daten }),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && aktion !== 'anmelden') localStorage.removeItem(SITZUNG);
  if (!r.ok) throw Object.assign(new Error(j.fehler || `Fehler ${r.status}`), { antwort: j, status: r.status });
  return j;
}

// Schritt 1: zu IServ. Angefragt werden openid (Pseudonym), profile (Name für die Lehrerübersicht) und
// iserv:groups (Kursgruppe); keine Mail.
export async function starte() {
  const verifier = zufall(48);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const state = zufall(16);
  sessionStorage.setItem(UNTERWEGS, JSON.stringify({ verifier, state, zurueck: location.hash || '#kurs' }));
  location.href = `${ISERV}?${new URLSearchParams({
    response_type: 'code', client_id: CLIENT_ID, redirect_uri: REDIRECT,
    scope: 'openid profile iserv:groups', state, code_challenge: challenge, code_challenge_method: 'S256',
  })}`;
}

// Schritt 2: zurück von IServ mit ?code=…; Code sofort aus der Adresszeile entfernen.
// Gibt null zurück, wenn keine Rückkehr vorliegt, sonst { ok } oder { fehler }.
export async function rueckkehr() {
  const q = new URLSearchParams(location.search);
  if (!q.has('code') && !q.has('error')) return null;
  let u = null;
  try { u = JSON.parse(sessionStorage.getItem(UNTERWEGS) || 'null'); } catch { /* leer */ }
  sessionStorage.removeItem(UNTERWEGS);
  history.replaceState(null, '', location.pathname + (u?.zurueck || '#kurs'));
  if (q.get('error')) return { fehler: q.get('error') === 'access_denied' ? 'Die Anmeldung wurde bei IServ abgebrochen.' : `IServ meldet: ${q.get('error')}` };
  if (!u || u.state !== q.get('state')) return { fehler: 'Die Anmeldung ist abgelaufen. Bitte noch einmal versuchen.' };
  try {
    const r = await rufe('anmelden', { code: q.get('code'), verifier: u.verifier });
    localStorage.setItem(SITZUNG, JSON.stringify({ token: r.token, rolle: r.rolle, tester: !!r.tester }));
    return { ok: true, neu: true };
  } catch (e) {
    return { fehler: e.status === 403 ? 'Diese Anmeldung ist nur für Mitglieder des Kurses freigeschaltet.' : `Anmeldung fehlgeschlagen: ${e.message}${e.antwort?.iserv ? ` (${e.antwort.iserv}${e.antwort.grund ? `: ${e.antwort.grund}` : ''})` : ''}` };
  }
}

export async function abmelden() {
  try { await rufe('abmelden'); } catch { /* trotzdem im Gerät abmelden */ }
  localStorage.removeItem(SITZUNG);
}

export async function datenLoeschen() {
  await rufe('loeschen');
  localStorage.removeItem(SITZUNG);
}
