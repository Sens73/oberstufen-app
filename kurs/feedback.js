// Reiter „Feedback“ (Andreas 15.12.2026): Briefkasten im Stil eines Chats, nur für Tester und Lehrkraft.
// Tester schreiben oder sprechen (Sprachnachricht bis 3 Minuten); die Lehrkraft antwortet, wenn sie will (Text).
// Kein Echtzeit-Chat: Claude wertet regelmäßig aus (Sprachnachrichten werden abgeschrieben und danach gelöscht,
// nur der Text bleibt) und fasst für Andreas zusammen. Server: Supabase-Funktion „feedback“ (server/feedback/index.js).
import { vorab, rolle, angemeldet } from './anmeldung.js';

const FUNKTION = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/feedback';
const SEK_MAX = 180;
const ENTWURF = 'oberstufen-feedback-entwurf';
const BILDER_MAX = 20;   // je Nachricht (Andreas 17.12.2026: mindestens 15)
const BILD_PX = 2000;    // längste Seite nach dem Verkleinern; Screenshots bleiben lesbar

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fett = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const uhr = (z) => new Date(z).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
const tag = (z) => {
  const d = new Date(z); const h = new Date();
  const gestern = new Date(h); gestern.setDate(h.getDate() - 1);
  if (d.toDateString() === h.toDateString()) return 'Heute';
  if (d.toDateString() === gestern.toDateString()) return 'Gestern';
  return d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
};
const kurzTag = (z) => (tag(z) === 'Heute' ? uhr(z) : tag(z) === 'Gestern' ? 'Gestern' : new Date(z).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }));
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export async function rufe(aktion, daten = {}) {
  let token = null;
  try { token = JSON.parse(localStorage.getItem('oberstufen-sitzung') || 'null')?.token; } catch { /* leer */ }
  const r = await fetch(FUNKTION, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aktion, token, ...daten }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.fehler || `Fehler ${r.status}`), { status: r.status });
  return j;
}

// Für den Punkt am Reiter (start.js): Anzahl ungelesener Nachrichten der anderen Seite
export async function ungelesen() {
  if (!vorab()) return 0;
  try { return (await rufe('neu')).neu || 0; } catch { return 0; }
}

const TESTER_KOPF = [
  'Hier erreichst du mich direkt: **Fehler, Wünsche, Ideen, Lob.** Schreib oder sprich einfach los.',
  '**Kein Live-Chat:** Ich lese alles regelmäßig und antworte, wenn es nötig ist.',
  '**Screenshots und Fotos** kannst du mit 📷 anhängen (bis zu 20 je Nachricht), am Rechner auch einfach einfügen.',
  '**Sprachnachrichten** werden abgeschrieben und danach gelöscht, nur der Text bleibt. Beim Auswerten hilft mir eine KI (Claude); sie sieht deinen Namen nicht.',
];

// Bild im Gerät verkleinern (JPEG); spart Datenvolumen und Speicher, Text auf Screenshots bleibt lesbar
async function verkleinern(datei) {
  let quelle;
  try { quelle = await createImageBitmap(datei, { imageOrientation: 'from-image' }); } catch {
    quelle = await new Promise((ok, fehl) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fehl(new Error('Dieses Bild lässt sich nicht öffnen.')); i.src = URL.createObjectURL(datei); });
  }
  const b = quelle.width, h = quelle.height, f = Math.min(1, BILD_PX / Math.max(b, h));
  const c = document.createElement('canvas'); c.width = Math.round(b * f); c.height = Math.round(h * f);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(quelle, 0, 0, c.width, c.height);
  quelle.close?.();
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
}

function tonTyp() {
  if (typeof MediaRecorder === 'undefined') return null;
  return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? '';
}

export default {
  id: 'feedback',
  titel: 'Feedback',
  untertitel: 'Dein direkter Draht: schreiben oder sprechen',
  ohneRaum: true,
  eigeneSeite: true,
  montiere(panel) {
    const lehrer = rolle() === 'lehrer';
    const z = { person: null, name: '', nachrichten: [], gespraeche: null, fehler: '', laedt: true, senden: false, aufnahme: null, ton: null, frage: null, bilder: [], fortschritt: '' };
    let takt = null;

    if (!angemeldet() || !vorab()) {
      panel.innerHTML = '<div class="m-fb"><p class="m-fb-hinweis">Feedback ist für App-Tester. Melde dich oben über IServ an.</p></div>';
      return () => {};
    }

    async function holen() {
      try {
        if (lehrer && z.person == null) z.gespraeche = (await rufe('liste')).gespraeche;
        else {
          const j = await rufe('laden', lehrer ? { person: z.person } : {});
          z.nachrichten = j.nachrichten; if (j.name) z.name = j.name;
        }
        z.fehler = '';
        document.querySelector('[data-id="feedback"]')?.classList.remove('hat-neues');
      } catch (e) { z.fehler = e.message; }
      z.laedt = false;
    }

    function blase(m) {
      const eigen = lehrer ? m.von === 'lehrer' : m.von === 'tester';
      const wer = m.von === 'lehrer' ? 'Lehrkraft' : lehrer ? z.name : 'Du';
      let inhalt = '';
      if (m.audio) inhalt += `<div class="m-fb-ton">🎤 <audio controls preload="none" src="${esc(m.audio)}"></audio><span>${mmss(m.dauer || 0)}</span></div>`;
      else if (m.typ || m.abschrift) inhalt += `<div class="m-fb-ton-weg">🎤 Sprachnachricht${m.dauer ? ` (${mmss(m.dauer)})` : ''}${m.abschrift ? ', abgeschrieben:' : ''}</div>`;
      if (m.abschrift) inhalt += `<p class="m-fb-abschrift">${esc(m.abschrift)}</p>`;
      if (m.bilder?.length) inhalt += `<div class="m-fb-bilder">${m.bilder.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" loading="lazy" alt="Bild ${i + 1}"></a>`).join('')}</div>`;
      if (m.text) inhalt += `<p>${esc(m.text)}</p>`;
      const status = eigen ? (m.gelesen ? '✓✓ gelesen' : '✓ gesendet') : '';
      const ausw = lehrer && m.von === 'tester' && m.ausgewertet ? ' · ausgewertet' : '';
      const zurueck = eigen && !m.ausgewertet
        ? ` · <button type="button" class="m-fb-zurueck" data-fb-zurueck="${m.id}">${z.frage === m.id ? 'Wirklich zurückziehen?' : 'Zurückziehen'}</button>` : '';
      return `<div class="m-fb-zeile ${eigen ? 'eigen' : 'andere'}"><div class="m-fb-blase">
        ${!eigen ? `<div class="m-fb-wer">${esc(wer)}</div>` : ''}${inhalt}
        <div class="m-fb-fuss">${uhr(m.zeit)}${status ? ` · ${status}` : ''}${ausw}${zurueck}</div></div></div>`;
    }

    function verlauf() {
      if (!z.nachrichten.length) return `<p class="m-fb-leer">${lehrer ? 'Noch keine Nachrichten.' : 'Noch keine Nachrichten. Deine erste Rückmeldung landet hier.'}</p>`;
      let letzter = '';
      return z.nachrichten.map((m) => {
        const t = tag(m.zeit);
        const trenner = t !== letzter ? `<div class="m-fb-tag"><span>${esc(t)}</span></div>` : '';
        letzter = t;
        return trenner + blase(m);
      }).join('');
    }

    function eingabe() {
      if (z.aufnahme) {
        return `<div class="m-fb-eingabe aufnahme"><span class="m-fb-rot" aria-hidden="true"></span><span class="m-fb-zeit" data-fb-zeit>${mmss(z.aufnahme.sek)}</span>
          <span class="m-fb-max">höchstens ${mmss(SEK_MAX)}</span>
          <button type="button" class="m-knopf hell" data-fb="verwerfen">Verwerfen</button><button type="button" class="m-knopf" data-fb="stopp">■ Stopp</button></div>`;
      }
      if (z.ton) {
        return `<div class="m-fb-eingabe aufnahme"><audio controls src="${esc(z.ton.url)}"></audio><span class="m-fb-zeit">${mmss(z.ton.sek)}</span>
          <button type="button" class="m-knopf hell" data-fb="verwerfen">Verwerfen</button><button type="button" class="m-knopf" data-fb="ton-senden" ${z.senden ? 'disabled' : ''}>${z.senden ? 'Wird gesendet …' : 'Senden'}</button></div>`;
      }
      const mikro = !lehrer && tonTyp() !== null && navigator.mediaDevices?.getUserMedia;
      let entwurf = ''; try { entwurf = sessionStorage.getItem(`${ENTWURF}-${z.person ?? 'ich'}`) || ''; } catch { /* egal */ }
      const vorschau = z.bilder.length ? `<div class="m-fb-anhang">${z.bilder.map((b, i) => `<span><img src="${esc(b.url)}" alt="Bild ${i + 1}"><button type="button" data-fb-bild-weg="${i}" aria-label="Bild entfernen" ${z.senden ? 'disabled' : ''}>×</button></span>`).join('')}
        <small>${z.fortschritt || `${z.bilder.length} von höchstens ${BILDER_MAX} Bildern`}</small></div>` : '';
      return `${vorschau}<div class="m-fb-eingabe">
        <label class="m-fb-rund" title="Screenshot oder Foto anhängen" aria-label="Screenshot oder Foto anhängen">📷<input type="file" accept="image/*" multiple data-fb-datei hidden></label>
        <textarea data-fb-text rows="1" maxlength="2000" placeholder="${lehrer ? 'Antwort schreiben …' : 'Nachricht schreiben …'}">${esc(entwurf)}</textarea>
        ${mikro ? '<button type="button" class="m-fb-rund" data-fb="aufnahme" aria-label="Sprachnachricht aufnehmen" title="Sprachnachricht aufnehmen">🎤</button>' : ''}
        <button type="button" class="m-fb-rund senden" data-fb="senden" aria-label="Senden" title="Senden" ${z.senden ? 'disabled' : ''}>➤</button></div>`;
    }

    function zeichne() {
      if (lehrer && z.person == null) {
        const g = z.gespraeche || [];
        panel.innerHTML = `<div class="m-fb">
          <p class="m-fb-hinweis">Gespräche mit den Testern. Claude wertet regelmäßig aus (Sag im Projekt: „Schau ins Feedback“). Antworten gehen als Text; am iPad geht Diktieren über das Mikrofon der Tastatur.</p>
          ${z.fehler ? `<p class="m-lw-fehler">${esc(z.fehler)}</p>` : ''}
          ${z.laedt ? '<p class="m-fb-leer">Lädt …</p>' : g.length ? `<ul class="m-fb-liste">${g.map((x) => `<li><button type="button" data-fb-person="${x.person}">
            <span class="m-fb-name">${x.tester ? '🧪 ' : ''}${esc(x.name)}</span><span class="m-fb-wann">${esc(kurzTag(x.zuletzt))}</span>
            <span class="m-fb-vorschau">${x.letzteVon === 'lehrer' ? 'Du: ' : ''}${esc(x.letzte)}</span>
            <span class="m-fb-marken">${x.ungelesen ? `<span class="m-fb-zahl">${x.ungelesen}</span>` : ''}${x.offen ? `<span class="m-fb-offen">${x.offen} nicht ausgewertet</span>` : ''}</span>
          </button></li>`).join('')}</ul>` : '<p class="m-fb-leer">Noch keine Nachrichten.</p>'}</div>`;
        return;
      }
      panel.innerHTML = `<div class="m-fb">
        ${lehrer ? `<div class="m-fb-kopf"><button type="button" class="m-knopf hell klein" data-fb="zurueck">← Alle Gespräche</button><strong>${esc(z.name)}</strong></div>`
          : `<details class="m-fb-info" ${z.nachrichten.length ? '' : 'open'}><summary>So funktioniert Feedback</summary><ul>${TESTER_KOPF.map((t) => `<li>${fett(t)}</li>`).join('')}</ul></details>`}
        ${z.fehler ? `<p class="m-lw-fehler">${esc(z.fehler)}</p>` : ''}
        <div class="m-fb-verlauf" data-fb-verlauf>${z.laedt ? '<p class="m-fb-leer">Lädt …</p>' : verlauf()}</div>
        ${eingabe()}</div>`;
      const v = panel.querySelector('[data-fb-verlauf]');
      if (v) v.scrollTop = v.scrollHeight;
      const t = panel.querySelector('[data-fb-text]');
      if (t) groesse(t);
    }

    // Fingerabdruck ohne die (bei jedem Laden neuen) Tonlinks: nur neu zeichnen, wenn sich wirklich etwas geändert hat
    const zug = () => JSON.stringify(lehrer && z.person == null ? z.gespraeche
      : z.nachrichten.map((m) => [m.id, m.gelesen, m.ausgewertet, m.abschrift, !!m.audio, m.bilder?.length || 0]));

    function groesse(t) { t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, 220)}px`; }

    async function senden(daten) {
      z.senden = true; zeichne();
      try {
        const j = await rufe('senden', { ...daten, ...(lehrer ? { person: z.person } : {}) });
        z.nachrichten.push(j.nachricht);
        z.fehler = '';
        return true;
      } catch (e) { z.fehler = e.message; return false; } finally { z.senden = false; }
    }

    async function aufnahmeStarten() {
      let strom;
      try { strom = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch {
        z.fehler = 'Das Mikrofon ist nicht freigegeben. Erlaube es in den Einstellungen des Browsers und versuch es noch einmal.'; zeichne(); return;
      }
      const typ = tonTyp();
      const rec = new MediaRecorder(strom, { ...(typ ? { mimeType: typ } : {}), audioBitsPerSecond: 48000 });
      const teile = [];
      const a = { rec, strom, sek: 0, start: Date.now(), verwerfen: false };
      rec.ondataavailable = (e) => { if (e.data.size) teile.push(e.data); };
      rec.onstop = () => {
        strom.getTracks().forEach((s) => s.stop());
        clearInterval(a.uhr);
        if (a.verwerfen || !teile.length) { z.aufnahme = null; zeichne(); return; }
        const blob = new Blob(teile, { type: (rec.mimeType || typ || 'audio/mp4') });
        z.ton = { blob, url: URL.createObjectURL(blob), sek: Math.max(1, Math.round((Date.now() - a.start) / 1000)), typ: blob.type };
        z.aufnahme = null; zeichne();
      };
      a.uhr = setInterval(() => {
        a.sek = Math.round((Date.now() - a.start) / 1000);
        const el = panel.querySelector('[data-fb-zeit]'); if (el) el.textContent = mmss(a.sek);
        if (a.sek >= SEK_MAX) rec.stop();
      }, 500);
      z.aufnahme = a; z.fehler = '';
      rec.start(1000);
      zeichne();
    }

    async function bilderDazu(dateien) {
      const bilder = [...dateien].filter((d) => d.type.startsWith('image/'));
      if (!bilder.length) return;
      const platz = BILDER_MAX - z.bilder.length;
      if (bilder.length > platz) z.fehler = `Höchstens ${BILDER_MAX} Bilder je Nachricht. Schick den Rest einfach in einer zweiten Nachricht.`;
      for (const d of bilder.slice(0, Math.max(platz, 0))) {
        try { const blob = await verkleinern(d); z.bilder.push({ blob, url: URL.createObjectURL(blob) }); } catch (e) { z.fehler = e.message; }
      }
      const t = panel.querySelector('[data-fb-text]'); const text = t?.value;
      zeichne();
      const t2 = panel.querySelector('[data-fb-text]'); if (t2 && text != null) { t2.value = text; groesse(t2); }
    }
    function bilderLeeren() { z.bilder.forEach((b) => URL.revokeObjectURL(b.url)); z.bilder = []; }

    const base64 = (blob) => new Promise((ok, fehl) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result).split(',')[1]);
      r.onerror = fehl;
      r.readAsDataURL(blob);
    });

    panel.addEventListener('change', (e) => {
      const f = e.target.closest('[data-fb-datei]'); if (!f) return;
      bilderDazu(f.files); f.value = '';
    });
    panel.addEventListener('paste', (e) => {
      const dateien = [...(e.clipboardData?.files || [])].filter((d) => d.type.startsWith('image/'));
      if (!dateien.length) return;
      e.preventDefault(); bilderDazu(dateien);
    });
    panel.addEventListener('input', (e) => {
      const t = e.target.closest('[data-fb-text]'); if (!t) return;
      groesse(t);
      try { sessionStorage.setItem(`${ENTWURF}-${z.person ?? 'ich'}`, t.value); } catch { /* egal */ }
    });
    panel.addEventListener('click', async (e) => {
      const p = e.target.closest('[data-fb-person]');
      if (p) { z.person = Number(p.dataset.fbPerson); z.name = ''; z.nachrichten = []; z.laedt = true; zeichne(); await holen(); zeichne(); return; }
      const zr = e.target.closest('[data-fb-zurueck]');
      if (zr) {
        const id = Number(zr.dataset.fbZurueck);
        if (z.frage !== id) { z.frage = id; zeichne(); return; }
        z.frage = null;
        try { await rufe('zurueckziehen', { id }); z.nachrichten = z.nachrichten.filter((m) => m.id !== id); } catch (err) { z.fehler = err.message; }
        zeichne(); return;
      }
      const bw = e.target.closest('[data-fb-bild-weg]');
      if (bw && !z.senden) {
        const [weg] = z.bilder.splice(Number(bw.dataset.fbBildWeg), 1); if (weg) URL.revokeObjectURL(weg.url);
        const t = panel.querySelector('[data-fb-text]'); const text = t?.value; zeichne();
        const t2 = panel.querySelector('[data-fb-text]'); if (t2 && text != null) { t2.value = text; groesse(t2); }
        return;
      }
      const b = e.target.closest('[data-fb]'); if (!b) return;
      const was = b.dataset.fb;
      if (was === 'zurueck') { z.person = null; z.laedt = true; zeichne(); await holen(); zeichne(); }
      if (was === 'senden') {
        const t = panel.querySelector('[data-fb-text]');
        const text = t?.value.trim(); if ((!text && !z.bilder.length) || z.senden) return;
        let pfade = [];
        if (z.bilder.length) {
          // Bilder einzeln hochladen (kleine Anfragen, auch im Mobilnetz), danach die Nachricht mit allen Bildern senden
          z.senden = true;
          try {
            for (let i = 0; i < z.bilder.length; i++) {
              const bild = z.bilder[i];
              z.fortschritt = `Bild ${i + 1} von ${z.bilder.length} wird hochgeladen …`; zeichne();
              const tt = panel.querySelector('[data-fb-text]'); if (tt) tt.value = text;
              bild.pfad ||= (await rufe('bild', { bild: await base64(bild.blob), typ: 'image/jpeg' })).pfad;
              pfade.push(bild.pfad);
            }
          } catch (err) { z.fehler = err.message; z.senden = false; z.fortschritt = ''; zeichne(); const t3 = panel.querySelector('[data-fb-text]'); if (t3) t3.value = text; return; }
          z.senden = false; z.fortschritt = '';
        }
        if (await senden({ text, ...(pfade.length ? { bilder: pfade } : {}) })) {
          try { sessionStorage.removeItem(`${ENTWURF}-${z.person ?? 'ich'}`); } catch { /* egal */ }
          bilderLeeren();
        }
        zeichne();
        if (z.fehler) { const t2 = panel.querySelector('[data-fb-text]'); if (t2) t2.value = text; }
      }
      if (was === 'aufnahme') aufnahmeStarten();
      if (was === 'stopp') z.aufnahme?.rec.stop();
      if (was === 'verwerfen') {
        if (z.aufnahme) { z.aufnahme.verwerfen = true; z.aufnahme.rec.stop(); }
        if (z.ton) { URL.revokeObjectURL(z.ton.url); z.ton = null; zeichne(); }
      }
      if (was === 'ton-senden' && z.ton && !z.senden) {
        const ton = z.ton;
        const ok = await senden({ audio: await base64(ton.blob), typ: ton.typ, dauer: ton.sek });
        if (ok) { URL.revokeObjectURL(ton.url); z.ton = null; }
        zeichne();
      }
    });
    panel.addEventListener('keydown', (e) => {
      // Am Rechner: Enter sendet, Umschalt+Enter macht eine neue Zeile (am iPad bleibt Enter eine neue Zeile)
      if (e.key === 'Enter' && !e.shiftKey && e.target.matches?.('[data-fb-text]') && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        e.preventDefault(); panel.querySelector('[data-fb="senden"]')?.click();
      }
    });

    zeichne();
    holen().then(zeichne);
    // Kein Echtzeit-Chat; trotzdem alle 60 s nachsehen, solange der Reiter offen und sichtbar ist (nicht während Eingabe/Aufnahme)
    takt = setInterval(async () => {
      if (document.hidden || z.aufnahme || z.ton || z.senden) return;
      const t = panel.querySelector('[data-fb-text]');
      if (t && (document.activeElement === t || t.value)) return;
      if ([...panel.querySelectorAll('audio')].some((a) => !a.paused)) return;
      const vorher = zug();
      await holen();
      if (zug() !== vorher) zeichne();
    }, 60_000);
    return () => {
      clearInterval(takt);
      if (z.aufnahme) { z.aufnahme.verwerfen = true; z.aufnahme.rec.stop(); }
      if (z.ton) URL.revokeObjectURL(z.ton.url);
      bilderLeeren();
    };
  },
};
