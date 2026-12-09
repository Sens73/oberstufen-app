// Rückmeldung unter Erklärvideos (Andreas 09.12.2026): „👍 Gut verständlich“ oder „💬 Anregung oder Wunsch“ mit Art
// (unklar, Tempo, Fehler, Wunsch) und einem freiwilligen Satz; die aktuelle Videominute geht automatisch mit.
// Anonym als Ereignis „hilfe“ der Serverfunktion pruefen. Der Server nimmt Ereignisse nur zu Aufgaben mit
// Musterlösung an; deshalb hängt die Meldung an der ersten Aufgabe der Serie, das Video steht im Text:
// rv:<YouTube-ID>:<Sekunde>:<art>:<Satz> (Server kürzt auf 200 Zeichen). Die Lehrkraft sieht alles unter „Auswertung“.
// Videominute: YouTube-Player mit enablejsapi=1; er meldet seine Zeit per postMessage („listening“).
import * as A from './anmeldung.js';

const FUNKTION = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/pruefen';
export const VRM_ARTEN = [['unklar', 'Etwas war unklar'], ['tempo', 'Zu schnell / zu langsam'], ['fehler', 'Fehler entdeckt'], ['wunsch', 'Wunsch']];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const zustand = new Map(); // YouTube-ID → { offen, art, text, laeuft, fehler, danke }
const zeit = new Map(); // YouTube-ID → Sekunde
const GUT = 'oberstufen-video-gut';
const gutGegeben = (id) => { try { return !!JSON.parse(localStorage.getItem(GUT) || '{}')[id]; } catch { return false; } };
export const minute = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Adresse des eingebetteten Players (mit Zeitmeldung)
export const playerSrc = (id) => `https://www.youtube-nocookie.com/embed/${esc(id)}?enablejsapi=1&rel=0`;

export function feld(id, schritt) {
  const z = zustand.get(id) || {};
  const kopf = '<span class="m-rm-frage">Deine Rückmeldung zum Video</span>';
  let innen;
  if (!A.angemeldet() || !A.moeglich()) innen = `${kopf}<span class="m-lw-info klein">Nach der Anmeldung (oben rechts) kannst du hier mit einem Tipp rückmelden.</span>`;
  else if (!z.offen) innen = `${kopf}<button type="button" class="m-knopf hell klein" data-vrm-gut ${gutGegeben(id) ? 'aria-pressed="true" disabled' : ''}>👍 Gut verständlich</button>
    <button type="button" class="m-knopf hell klein" data-vrm-auf>💬 Anregung oder Wunsch</button>${z.danke ? `<span class="m-rm-danke">${esc(z.danke)}</span>` : ''}`;
  else {
    const s = zeit.get(id);
    innen = `<span class="m-rm-frage">Anregung oder Wunsch${s != null ? ` <span class="m-lw-info klein">(bei Minute ${minute(s)})</span>` : ''}</span>
    <div class="m-lw-chips">${VRM_ARTEN.map(([k, t]) => `<button type="button" data-vrm-art="${k}" aria-pressed="${z.art === k}">${t}</button>`).join('')}</div>
    <textarea class="m-lw-text" rows="2" maxlength="150" data-vrm-text placeholder="z. B. Warum ist bei der Spurpunkt-Bedingung x₃ = 0? Das ging mir zu schnell.">${esc(z.text || '')}</textarea>
    <div class="m-lw-knoepfe"><button type="button" class="m-knopf klein" data-vrm-senden ${z.laeuft ? 'disabled' : ''}>${z.laeuft ? 'Wird gesendet …' : 'Senden'}</button><button type="button" class="m-knopf hell klein" data-vrm-zu>Abbrechen</button>
    <span class="m-lw-info klein">anonym, nur deine Lehrkraft liest es</span></div>${z.fehler ? `<p class="m-lw-fehler">${esc(z.fehler)}</p>` : ''}`;
  }
  return `<div class="m-rm m-vrm${z.offen ? ' offen' : ''}" data-vrm="${esc(id)}" data-vrm-schritt="${esc(schritt)}">${innen}</div>`;
}

const neu = (el) => { const id = el.dataset.vrm; el.outerHTML = feld(id, el.dataset.vrmSchritt); };

// erste Aufgabe mit Musterlösung der Serie (Anker für den Server)
const anker = new Map();
function ankerVon(nr) {
  if (!anker.has(nr)) anker.set(nr, fetch(`kurs/loesungen/s${String(nr).padStart(2, '0')}.json`).then((r) => (r.ok ? r.json() : null)).then((d) => d?.aufgaben?.[0]?.id || null).catch(() => null));
  return anker.get(nr);
}

async function senden(el, gutTipp) {
  const id = el.dataset.vrm, z = zustand.get(id) || {};
  const nr = Number((el.dataset.vrmSchritt.match(/^s(\d+)-/) || [])[1]);
  const text = (el.querySelector('[data-vrm-text]')?.value ?? z.text ?? '').trim().replace(/\s+/g, ' ').slice(0, 150);
  if (!gutTipp && !z.art) { zustand.set(id, { ...z, text, fehler: 'Wähle bitte zuerst aus, worum es geht.' }); neu(el); return; }
  const s = zeit.get(id);
  const nachricht = gutTipp ? `rv:${id}::gut:` : `rv:${id}:${s != null ? Math.floor(s) : ''}:${z.art}:${text}`;
  zustand.set(id, { ...z, text, laeuft: true, fehler: null }); neu(el);
  const el2 = () => document.querySelector(`[data-vrm="${CSS.escape(id)}"]`);
  try {
    const aufgabe = await ankerVon(nr);
    if (!aufgabe) throw new Error('Zu diesem Video ist die Rückmeldung noch nicht möglich.');
    const r = await fetch(FUNKTION, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ aktion: 'ereignis', token: JSON.parse(localStorage.getItem('oberstufen-sitzung') || 'null')?.token, serie: nr, aufgabe, art: 'hilfe', text: nachricht }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.fehler || `Fehler ${r.status}`);
    if (gutTipp) { try { localStorage.setItem(GUT, JSON.stringify({ ...JSON.parse(localStorage.getItem(GUT) || '{}'), [id]: 1 })); } catch { /* egal */ } }
    zustand.set(id, { danke: gutTipp ? 'Danke für dein 👍!' : 'Danke! Deine Rückmeldung ist angekommen.' });
  } catch (err) {
    zustand.set(id, gutTipp ? { danke: 'Hat nicht geklappt. Bitte gleich noch einmal.' } : { ...z, text, laeuft: false, fehler: err.message });
  }
  if (el2()) neu(el2());
}

document.addEventListener('click', (e) => {
  const b = e.target.closest?.('button'), el = b?.closest('[data-vrm]');
  if (!el) return;
  e.stopPropagation();
  const id = el.dataset.vrm, z = zustand.get(id) || {};
  if (b.matches('[data-vrm-auf]')) { zustand.set(id, { offen: true }); neu(el); return; }
  if (b.matches('[data-vrm-zu]')) { zustand.set(id, {}); neu(el); return; }
  if (b.dataset.vrmArt) { zustand.set(id, { ...z, art: b.dataset.vrmArt, text: el.querySelector('[data-vrm-text]')?.value ?? z.text, fehler: null }); neu(el); return; }
  if (b.matches('[data-vrm-gut]')) { senden(el, true); return; }
  if (b.matches('[data-vrm-senden]')) senden(el, false);
}, true);
document.addEventListener('input', (e) => {
  const el = e.target.closest?.('[data-vrm]');
  if (el && e.target.matches('[data-vrm-text]')) zustand.set(el.dataset.vrm, { ...(zustand.get(el.dataset.vrm) || {}), text: e.target.value });
});

// Zeitmeldungen der YouTube-Player
const anmelden = (f) => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: f.dataset.vrmPlayer, channel: 'widget' }), '*'); } catch { /* egal */ } };
document.addEventListener('load', (e) => { if (e.target.matches?.('iframe[data-vrm-player]')) anmelden(e.target); }, true);
setInterval(() => document.querySelectorAll('iframe[data-vrm-player]').forEach(anmelden), 5000);
addEventListener('message', (e) => {
  if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin || 'http://x').hostname)) return;
  let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  const t = d?.info?.currentTime;
  if (typeof t !== 'number') return;
  const f = [...document.querySelectorAll('iframe[data-vrm-player]')].find((x) => x.contentWindow === e.source);
  if (f) zeit.set(f.dataset.vrmPlayer, t);
});
