// Lernweg über jeder Aufgabe mit Musterlösung: selbst rechnen → kleiner Anstoß → eigene Lösung prüfen lassen →
// Musterlösung vergleichen (Andreas, 03.12.2026; die Musterlösung ist sofort sichtbar). Die KI läuft über die
// Serverfunktion „pruefen“ (Supabase, Frankfurt) und kennt die Musterlösung im Hintergrund; Zahlen rechnet sie mit
// Giac im Gerät nach (rechenwerk). Sie nennt höchstens den ersten Fehler und verrät keine Lösung.
// Musterlösungen: kurs/loesungen/sNN.json und Bilder, berechnet von loesungen_einlesen.py aus der .tex.
// Der Kurs zeichnet sich bei jedem Klick neu; deshalb liegt der Zustand hier je Schritt und wird nach jedem
// Zeichnen wieder eingehängt (montieren).
import * as A from './anmeldung.js';
import * as G from '../rechenwerk/rechenwerk.js';

// Testphase (Andreas, 04.12.2026): Lernweg erst nur mit Lehrkraft-Anmeldung sichtbar; für alle: false.
const NUR_LEHRKRAFT = true;
const FUNKTION = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/pruefen';
const ART = { richtig: 'Sieht richtig aus', fehler: 'Hier stimmt etwas nicht', luecke: 'Da fehlt noch etwas', unleserlich: 'Nicht sicher lesbar', unpassend: 'Passt nicht zur Aufgabe' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const serien = new Map(); // Nummer → Promise der Musterlösungen (oder null)
const zustand = new Map(); // Schritt → { aufgabe, offen, bilder, text, teil, laeuft, ergebnis, anstoss, fehler, gemeldet, rest }

function loesungen(nr) {
  if (!serien.has(nr)) {
    serien.set(nr, fetch(`kurs/loesungen/s${String(nr).padStart(2, '0')}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  }
  return serien.get(nr);
}

// Platzhalter im Schritt (werkzeug.js, detail)
export const platz = (schritt) => /^s\d+-/.test(schritt) ? `<section class="m-lernweg" data-lernweg="${esc(schritt)}" hidden></section>` : '';

export function montieren(wurzel) {
  if (NUR_LEHRKRAFT && A.rolle() !== 'lehrer') return;
  for (const el of wurzel.querySelectorAll('[data-lernweg]')) {
    const schritt = el.dataset.lernweg, nr = Number(schritt.match(/^s(\d+)-/)[1]);
    loesungen(nr).then((d) => {
      const auf = d?.aufgaben?.filter((a) => a.schritt === schritt) || [];
      if (!auf.length || !el.isConnected) return;
      if (!zustand.has(schritt)) zustand.set(schritt, { aufgabe: auf[0].id, offen: null, bilder: [], text: '', teil: '' });
      el.hidden = false;
      zeichnen(el, nr, auf);
      if (!el.dataset.an) { el.dataset.an = '1'; anbinden(el, nr, auf); }
    });
  }
}

// Text der KI mit $…$ als MathML (MathLive, schon im Gerät gespeichert)
let ml = null, mlVersprechen = null; // ml = das geladene Modul (nicht das Versprechen)
const mlLaden = () => (mlVersprechen ||= import('../formel/vendor/mathlive/mathlive.min.mjs').then((m) => (ml = m)).catch(() => null));
// Ersatz, falls MathLive fehlt: häufige Befehle lesbar machen statt roh anzeigen
const ohneTex = (t) => t.replace(/\\mid/g, ' | ').replace(/\\cdot/g, '·').replace(/\\vec\{?([a-zA-Z])\}?/g, '$1⃗').replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '');
function setzen(text) {
  const teile = String(text || '').split(/(\$[^$]+\$)/g);
  return teile.map((t) => {
    if (!/^\$[^$]+\$$/.test(t)) return esc(t);
    const latex = t.slice(1, -1);
    try { return ml?.convertLatexToMathMl ? `<math>${ml.convertLatexToMathMl(latex)}</math>` : esc(ohneTex(latex)); } catch { return esc(ohneTex(latex)); }
  }).join('');
}

function zeichnen(el, nr, auf) {
  const z = zustand.get(el.dataset.lernweg);
  const a = auf.find((x) => x.id === z.aufgabe) || auf[0];
  const an = A.angemeldet() && A.moeglich();
  const stufe = z.offen === 'loesung' ? 4 : z.ergebnis || z.offen === 'pruefen' ? 3 : z.anstoss || z.offen === 'anstoss' ? 2 : 1;
  const schrittListe = ['Selbst rechnen', 'Kleiner Anstoß', 'Lösung prüfen lassen', 'Musterlösung vergleichen']
    .map((t, i) => `<li class="${i + 1 === stufe ? 'jetzt' : i + 1 < stufe ? 'war' : ''}"><span>${i + 1}</span>${t}</li>`).join('');
  const wahl = auf.length > 1 ? `<div class="m-lw-wahl" role="tablist">${auf.map((x) => `<button type="button" role="tab" aria-selected="${x.id === a.id}" data-lw-aufgabe="${x.id}">${esc(x.titel.split('·')[0].trim())}</button>`).join('')}</div>` : '';
  let unten = '';
  if (z.offen === 'anstoss') {
    unten = !an ? hinweisAnmelden()
      : z.laeuft ? '<p class="m-lw-warte">Einen Moment …</p>'
      : z.anstoss ? `<div class="m-lw-anstoss"><b>Kleiner Anstoß</b><p>${setzen(z.anstoss)}</p></div>`
      : `<p class="m-lw-info">Du bekommst eine einzige Frage, die dich weiterbringen soll, ohne die Lösung zu verraten. Wenn du schon etwas gerechnet hast, füge es unten bei „Lösung prüfen lassen“ ein, dann knüpft die Frage daran an.</p>
         <button type="button" class="m-knopf" data-lw-los="anstoss">Anstoß holen</button>`;
  }
  if (z.offen === 'pruefen') unten = !an ? hinweisAnmelden() : pruefFeld(z, a);
  if (z.offen === 'loesung') {
    unten = `<a class="m-blatt-link" href="kurs/${a.bild.datei}" target="_blank" rel="noopener" title="Groß ansehen"><img class="m-blatt m-lw-loesung" src="kurs/${a.bild.datei}" width="${a.bild.b}" height="${a.bild.h}" alt="Musterlösung ${esc(a.titel)}" loading="lazy"></a>`;
  }
  if (z.fehler) unten += `<p class="m-lw-fehler">${esc(z.fehler)}</p>`;
  el.innerHTML = `
    <ol class="m-lw-weg">${schrittListe}</ol>
    ${wahl}
    <div class="m-lw-knoepfe">
      <button type="button" class="m-knopf hell" aria-pressed="${z.offen === 'anstoss'}" data-lw-offen="anstoss">Kleiner Anstoß</button>
      <button type="button" class="m-knopf hell" aria-pressed="${z.offen === 'pruefen'}" data-lw-offen="pruefen">Meine Lösung prüfen</button>
      <button type="button" class="m-knopf hell" aria-pressed="${z.offen === 'loesung'}" data-lw-offen="loesung">Musterlösung</button>
    </div>
    ${unten ? `<div class="m-lw-unten">${unten}</div>` : ''}`;
}

const hinweisAnmelden = () => `<p class="m-lw-info">Anstoß und Prüfung gibt es nach der Anmeldung (oben rechts „Anmelden“). Die Musterlösung kannst du jederzeit ansehen.</p>`;

function pruefFeld(z, a) {
  if (z.laeuft) return `<p class="m-lw-warte">${esc(z.laeuft)}</p>`;
  if (z.ergebnis) {
    const e = z.ergebnis;
    return `<div class="m-lw-ergebnis art-${esc(e.art)}">
        <b>${ART[e.art] || 'Rückmeldung'}</b><p>${setzen(e.text)}</p>
        <small>Hinweis, kein Urteil: Die KI kann sich irren. Im Zweifel gilt die Musterlösung oder dein Kurs.</small>
      </div>
      <div class="m-lw-knoepfe">
        <button type="button" class="m-knopf" data-lw-neu>Neue Fassung prüfen</button>
        ${z.gemeldet ? '<span class="m-lw-info">Danke, die Meldung ist angekommen.</span>' : z.melden
          ? `<input class="m-lw-notiz" maxlength="300" placeholder="Was war falsch? (freiwillig)"><button type="button" class="m-knopf hell" data-lw-melden>Senden</button>`
          : '<button type="button" class="m-knopf hell" data-lw-melden>Rückmeldung war falsch</button>'}
      </div>`;
  }
  const teile = a.teile?.length > 1 ? `<label class="m-lw-teil">Teil <select data-lw-teil><option value="">ganze Aufgabe</option>${a.teile.map((t) => `<option ${z.teil === t ? 'selected' : ''}>${esc(t.replace(/\$/g, ''))}</option>`).join('')}</select></label>` : '';
  return `<div class="m-lw-einfuegen" tabindex="0" data-lw-ablage>
      <p><b>Füge deine Lösung ein:</b> Lasso-Kopie oder Screenshot aus GoodNotes, ein Foto, oder tippe sie unten.</p>
      <div class="m-lw-bilder">${z.bilder.map((b, i) => `<span><img src="data:${b.typ};base64,${b.daten}" alt="Bild ${i + 1}"><button type="button" data-lw-weg="${i}" aria-label="Bild entfernen">×</button></span>`).join('')}</div>
      <div class="m-lw-feld" contenteditable="true" role="textbox" aria-label="Bild hier einsetzen" data-lw-feld data-hinweis="Hier tippen, dann „Einsetzen“ wählen (oder Bild hierher ziehen)"></div>
      <div class="m-lw-quellen">${navigator.clipboard?.read ? '<button type="button" class="m-knopf hell" data-lw-ablage-lesen>Aus Zwischenablage einfügen</button>' : ''}<label class="m-knopf hell m-lw-datei">Foto wählen<input type="file" accept="image/*" multiple data-lw-datei hidden></label></div>
    </div>
    <textarea class="m-lw-text" rows="4" maxlength="6000" placeholder="… oder hier tippen (oder ergänzen)" data-lw-text>${esc(z.text)}</textarea>
    <div class="m-lw-knoepfe">${teile}<button type="button" class="m-knopf" data-lw-los="pruefen">Prüfen</button>${z.rest != null ? `<span class="m-lw-info">Heute noch ${z.rest}</span>` : ''}</div>
    <p class="m-lw-info klein">Schreib deinen Namen nicht mit aufs Bild. Die KI bekommt nur die Aufgabe und deine Lösung.</p>`;
}

// Bild verkleinern (lange Seite höchstens 1600 px), als JPEG
// (createImageBitmap kann ältere iPads nicht bei jedem Format; dann über ein <img>)
async function bildOeffnen(datei) {
  try { return await createImageBitmap(datei); } catch {
    const url = URL.createObjectURL(datei);
    try {
      const img = new Image();
      await new Promise((ok, nein) => { img.onload = ok; img.onerror = nein; img.src = url; });
      return img;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
}
async function bildLesen(datei) {
  const bmp = await bildOeffnen(datei);
  const f = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * f); c.height = Math.round(bmp.height * f);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // durchsichtige Lasso-Kopien auf Weiß
  g.drawImage(bmp, 0, 0, c.width, c.height);
  return { typ: 'image/jpeg', daten: c.toDataURL('image/jpeg', 0.85).split(',')[1] };
}

// Giac im Gerät: Befehle rechnen, höchstens 20 Sekunden warten
function rechne(befehle) {
  return new Promise((fertig) => {
    const ende = Date.now() + 20000;
    const pruefe = () => {
      const alle = befehle.map((b) => G.ergebnis(b));
      if (alle.every((x) => x !== undefined) || Date.now() > ende || G.status() === 'fehler') {
        fertig(alle.map((x) => x ?? (G.status() === 'fehler' ? 'Giac nicht verfügbar' : 'keine Antwort')));
        return true;
      }
      return false;
    };
    befehle.forEach((b) => G.anfordern(b));
    if (pruefe()) return;
    const t = setInterval(() => { if (pruefe()) clearInterval(t); }, 150);
  });
}

async function rufe(aktion, daten) {
  const r = await fetch(FUNKTION, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ aktion, token: JSON.parse(localStorage.getItem('oberstufen-sitzung') || 'null')?.token, ...daten }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.fehler || `Fehler ${r.status}`);
  return j;
}

function anbinden(el, nr, auf) {
  const z = () => zustand.get(el.dataset.lernweg);
  const neu = () => zeichnen(el, nr, auf);
  const aufgabe = () => auf.find((x) => x.id === z().aufgabe) || auf[0];
  async function bilderDazu(dateien) {
    for (const d of dateien) {
      if ((d.type && !d.type.startsWith('image/')) || z().bilder.length >= 3) continue;
      try { z().bilder.push(await bildLesen(d)); } catch { z().fehler = 'Dieses Bild kann ich nicht lesen.'; }
    }
    neu();
  }
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const s = z();
    if (b.dataset.lwAufgabe) { zustand.set(el.dataset.lernweg, { aufgabe: b.dataset.lwAufgabe, offen: s.offen, bilder: [], text: '', teil: '', rest: s.rest }); neu(); return; }
    if (b.dataset.lwOffen) {
      s.offen = s.offen === b.dataset.lwOffen ? null : b.dataset.lwOffen; s.fehler = null;
      if (s.offen === 'pruefen') G.starten(); // Giac schon laden
      if (s.offen) mlLaden().then(neu);
      neu(); return;
    }
    if (b.matches('[data-lw-ablage-lesen]')) {
      try {
        const dateien = [];
        for (const teil of await navigator.clipboard.read()) {
          const typ = teil.types.find((t) => t.startsWith('image/'));
          if (typ) dateien.push(await teil.getType(typ));
        }
        if (dateien.length) bilderDazu(dateien);
        else { s.fehler = 'In der Zwischenablage ist kein Bild. Kopiere in GoodNotes zuerst mit dem Lasso.'; neu(); }
      } catch { s.fehler = 'Die Zwischenablage ließ sich nicht lesen. Tippe ins gestrichelte Feld und wähle „Einsetzen“.'; neu(); }
      return;
    }
    if (b.dataset.lwWeg != null) { s.bilder.splice(Number(b.dataset.lwWeg), 1); neu(); return; }
    if (b.matches('[data-lw-neu]')) { s.ergebnis = null; s.gemeldet = false; s.melden = false; neu(); return; }
    if (b.matches('[data-lw-melden]')) {
      if (!s.melden) { s.melden = true; neu(); el.querySelector('.m-lw-notiz')?.focus(); return; }
      try {
        await rufe('falsch', { serie: nr, aufgabe: aufgabe().id, art: s.ergebnis.art, rueckmeldung: s.ergebnis.text, transkript: s.ergebnis.transkript, notiz: el.querySelector('.m-lw-notiz')?.value || '' });
        s.gemeldet = true;
      } catch (err) { s.fehler = err.message; }
      neu(); return;
    }
    if (b.dataset.lwLos === 'anstoss') {
      s.laeuft = 'Einen Moment …'; s.fehler = null; neu();
      try {
        const r = await rufe('anstoss', { serie: nr, aufgabe: aufgabe().id, text: s.text, bilder: s.bilder, teil: s.teil });
        s.anstoss = r.frage;
      } catch (err) { s.fehler = err.message; }
      s.laeuft = null; neu(); return;
    }
    if (b.dataset.lwLos === 'pruefen') {
      if (!s.bilder.length && !s.text.trim()) { s.fehler = 'Füge zuerst ein Bild ein oder tippe deine Lösung.'; neu(); return; }
      s.fehler = null; s.laeuft = 'Die KI liest deine Lösung …'; neu();
      try {
        let r = await rufe('pruefen', { serie: nr, aufgabe: aufgabe().id, text: s.text, bilder: s.bilder, teil: s.teil });
        if (r.uebrig != null && Number.isFinite(r.uebrig)) s.rest = r.uebrig;
        while (r.giac) {
          s.laeuft = 'Giac rechnet nach …'; neu();
          const ergebnisse = await rechne(r.giac.befehle);
          s.laeuft = 'Die KI wertet aus …'; neu();
          r = await rufe('giac', { lauf: r.lauf, id: r.giac.id, ergebnisse });
        }
        s.ergebnis = r.fertig;
        s.bilder = []; // Bilder nicht länger als nötig im Speicher
      } catch (err) { s.fehler = err.message; }
      s.laeuft = null; await mlLaden().catch(() => {}); neu(); return;
    }
  });
  el.addEventListener('input', (e) => {
    if (e.target.matches('[data-lw-text]')) z().text = e.target.value;
  });
  el.addEventListener('change', (e) => {
    if (e.target.matches('[data-lw-teil]')) z().teil = e.target.value;
    if (e.target.matches('[data-lw-datei]')) bilderDazu([...e.target.files]);
  });
  // Einfügen (GoodNotes-Lasso, Screenshot) und Hineinziehen (Split View)
  // Safari auf dem iPad zeigt „Einsetzen“ nur in einem bearbeitbaren Feld (data-lw-feld). Bilder kommen je nach
  // Quelle als files, als items oder nur als eingefügtes <img>; alle drei Wege werden abgefangen.
  el.addEventListener('paste', (e) => {
    const cd = e.clipboardData;
    let dateien = [...(cd?.files || [])].filter((d) => d.type.startsWith('image/'));
    if (!dateien.length) dateien = [...(cd?.items || [])].filter((i) => i.kind === 'file' && i.type.startsWith('image/')).map((i) => i.getAsFile()).filter(Boolean);
    if (dateien.length) { e.preventDefault(); bilderDazu(dateien); return; }
    const feld = e.target.closest?.('[data-lw-feld]');
    if (feld) setTimeout(() => ausFeld(feld), 50);
  });
  async function ausFeld(feld) {
    const bilder = [...feld.querySelectorAll('img')];
    const dateien = [];
    for (const img of bilder) {
      try { const b = await (await fetch(img.src)).blob(); if (b.type.startsWith('image/')) dateien.push(b); } catch { /* fremde Adresse */ }
    }
    const text = feld.innerText.trim();
    feld.textContent = '';
    if (text && !dateien.length) { z().text = (z().text ? z().text + '\n' : '') + text; neu(); return; }
    if (dateien.length) bilderDazu(dateien);
    else if (bilder.length) { z().fehler = 'Dieses Bild kann ich nicht übernehmen. Versuche „Foto wählen“.'; neu(); }
  }
  el.addEventListener('input', (e) => {
    const feld = e.target.closest?.('[data-lw-feld]');
    if (feld && feld.querySelector('img')) setTimeout(() => ausFeld(feld), 50);
  });
  el.addEventListener('dragover', (e) => { if (e.target.closest('[data-lw-ablage]')) e.preventDefault(); });
  el.addEventListener('drop', (e) => {
    if (!e.target.closest('[data-lw-ablage]')) return;
    e.preventDefault();
    bilderDazu([...(e.dataTransfer?.files || [])]);
  });
}
