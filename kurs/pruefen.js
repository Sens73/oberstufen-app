// Lernweg über jeder Aufgabe mit Musterlösung: selbst rechnen → kleiner Anstoß → Prüfgespräch → Musterlösung
// vergleichen (Andreas, 03./04.12.2026; die Musterlösung ist sofort sichtbar). Die KI läuft über die Serverfunktion
// „pruefen“ (Supabase, Frankfurt) und kennt die Musterlösung im Hintergrund; Zahlen rechnet sie mit Giac im Gerät
// nach (rechenwerk). Sie verrät keine Lösung; ein zweiter KI-Aufruf (Wächter) prüft jede Antwort vorher.
// Prüfgespräch: erste Antwort nur Einordnung und Zahl der Stellen, dann Anstoß (wo, dann was), „Ich verstehe den
// Hinweis nicht“, eigene Frage, neue Fassung, „Das stimmt nicht“, Erledigt. Der Verlauf bleibt auf dem Gerät, bis
// „Erledigt“ getippt wird; danach auf Wunsch eine Lernnotiz „Mein Stolperstein“ (nur auf dem Gerät).
// „Eigene KI“: ein fertiger Prompt für ChatGPT & Co. (Andreas will beobachten, welche Hilfe am meisten bringt;
// gezählt wird nur, dass er kopiert wurde). Lehrkraft: „Auswertung“ (anonym, dauerhaft).
// Musterlösungen: kurs/loesungen/sNN.json und Bilder, berechnet von loesungen_einlesen.py aus der .tex.
// Kleiner Anstoß (Andreas 07.12.2026): feste Leitfragen der Lehrkraft aus kurs/anstoesse/sNN.json, ohne KI und ohne
// Tagesgrenze; je Teilaufgabe höchstens zwei, die zweite erst auf „Noch ein Anstoß“; darunter 👍/👎. Gezeigt und
// bewertet wird als Ereignis „hilfe“ gemeldet (Text anstoss:…, anstoss-ja:…, anstoss-nein:…), anonym wie die übrigen.
// Aufgaben ohne Leitfragen haben keinen Anstoß-Knopf. (Die Serveraktion „anstoss“ ohne Gespräch ruft die App nicht mehr.)
// Mentor-Prinzip (Andreas 08.12.2026, nach dem Kurstest): Der Befund zeigt sofort alle Stellen mit Aufgabenteil,
// Art des Fehlers, Zitat und Hinweis; je Stelle „Darüber sprechen“ öffnet das Mentorgespräch (Schreiben, Neue Fassung,
// Das stimmt nicht, Erledigt). Anstoß wo/was und „Ich verstehe den Hinweis nicht“ gibt es nur noch in Gesprächen nach
// dem alten Verfahren (art 'polya', später Talentförderung). Unter dem Kleinen Anstoß: „Nachfragen“, ein Mentorgespräch
// zum Ansatz (eigener Verlauf im Gerät, Schlüssel oberstufen-nachfragen-…).
// Rückmeldung bei der Aufgabe (Andreas 09.12.2026, statt Forum, vorerst nur Serie 8 = wo der Lernweg sichtbar ist):
// unter jeder Aufgabe 👍 oder ein kurzer Satz mit Art (Fehler, Lücke, Dokumentation, Hilfreich, Sonstiges). Anonym als
// Ereignis „rueckmeldung“ mit Text gut bzw. <art>:<Satz> (seit 09.12. abends; vorher „hilfe“ mit rm-gut/rm:…); die Lehrkraft sieht alles
// unter „Auswertung“ ganz oben. Im Gerät wird nur gemerkt, dass schon ein 👍 gegeben wurde.
// Häkchen je Aufgabe (Andreas 11.12.2026, Rückmeldung der Schüler): Hat ein Schritt mehrere Aufgaben, bekommt jede
// unter den Reitern ihr eigenes Häkchen; „Deine Lösung ist richtig“ hakt die Aufgabe selbst ab (fortschritt.js).
// Der Kurs zeichnet sich bei jedem Klick neu; deshalb liegt der Zustand hier je Schritt und wird nach jedem
// Zeichnen wieder eingehängt (montieren).
import * as A from './anmeldung.js';
import * as F from './fortschritt.js';
import * as G from '../rechenwerk/rechenwerk.js';
import { VIDEOS } from './videos.js';
import { loesungFrei } from './kurse.js';
import { VRM_ARTEN, minute } from './videorm.js';

// Lernweg (Prüfen, Musterlösungen) für alle erst ab der Freischaltung je Serie (Andreas, 06.12.2026: Serie 8 am
// Montag, 07.12.2026, 21 Uhr); vorher und für alle anderen Serien nur mit Lehrkraft-Anmeldung. Weitere Serie: Eintrag hier.
const FREI_AB = { 8: Date.parse('2026-12-07T21:00:00+01:00'), 9: Date.parse('2026-12-13T21:00:00+01:00') }; // Serie 9: Andreas' Freigabe 13.12.2026
const lernwegSichtbar = (nr) => A.vorab() || Date.now() >= (FREI_AB[nr] ?? Infinity);
const FUNKTION = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/pruefen';
const HILFEN = [['gespraech', 'Prüfgespräch'], ['anstoss', 'Anstöße'], ['eigene_ki', 'Eigene KI'], ['musterloesung', 'Musterlösung'], ['nichts', 'Nichts davon']];
const KATEGORIE = { fluechtig: 'Flüchtigkeit', denkfehler: 'Denkfehler', luecke: 'Lücke', operator: 'Operator', schreibweise: 'Schreibweise' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const serien = new Map(); // Nummer → Promise der Musterlösungen (oder null)
const zustand = new Map(); // Schritt → { aufgabe, offen, bilder, text, teil, laeuft, fehler, eingabe, abschluss, … }
const gezaehlt = new Set(); // Musterlösung je Aufgabe nur einmal melden

// Speicher im Gerät (fehlt er, z. B. im privaten Modus, läuft alles ohne weiter)
const lesen = (k, n = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? n; } catch { return n; } };
const schreiben = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* egal */ } };
const gKey = (nr, id) => `oberstufen-gespraech-${nr}-${id}`;
const nKey = (nr, id) => `oberstufen-nachfragen-${nr}-${id}`;
const STEINE = 'oberstufen-stolpersteine';
const RM_KEY = 'oberstufen-rueckmeldung';
const RM_ARTEN = [['fehler', 'Fehler'], ['luecke', 'Lücke / Schritt fehlt'], ['doku', 'Dokumentation'], ['hilfreich', 'Hilfreich'], ['sonst', 'Sonstiges']];
const RM_NAME = Object.fromEntries(RM_ARTEN);

function loesungen(nr) {
  if (!serien.has(nr)) {
    const holen = (ordner) => fetch(`kurs/${ordner}/s${String(nr).padStart(2, '0')}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    serien.set(nr, Promise.all([holen('loesungen'), holen('anstoesse')]).then(([d, f]) => d && { ...d, anstoesse: f?.aufgaben || {} }));
  }
  return serien.get(nr);
}

// Großansicht für Bilder (Andreas, 05.12.2026): Tippen auf eine Musterlösung oder ein Serienbild öffnet keine
// neue Seite mehr (aus der App auf dem Home-Bildschirm kam man nicht zurück), sondern eine Ebene über der App:
// mittig und so groß wie möglich, Zwei-Finger-Zoom und Verschieben, Doppeltippen vergrößert; ✕, Tippen daneben,
// Esc oder die Zurück-Taste schließen. Gilt für alle Links mit der Klasse m-blatt-link (auch in werkzeug.js).
function grossansicht(src, alt) {
  if (document.querySelector('.m-gross-ebene')) return;
  const ebene = document.createElement('div');
  ebene.className = 'm-gross-ebene';
  ebene.setAttribute('role', 'dialog');
  ebene.setAttribute('aria-modal', 'true');
  ebene.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(20,24,28,.92);display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none';
  const bild = document.createElement('img');
  bild.src = src; bild.alt = alt; bild.draggable = false;
  bild.style.cssText = 'max-width:96vw;max-height:92vh;width:auto;height:auto;background:#fff;border-radius:6px;box-shadow:0 4px 30px rgba(0,0,0,.5);transform-origin:0 0;will-change:transform;cursor:zoom-in';
  const zu = document.createElement('button');
  zu.type = 'button'; zu.textContent = '✕'; zu.setAttribute('aria-label', 'Schließen');
  zu.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top));right:calc(12px + env(safe-area-inset-right));width:44px;height:44px;border-radius:22px;border:0;background:rgba(255,255,255,.92);color:#222;font-size:22px;line-height:44px;cursor:pointer;z-index:10001';
  // „In Fotos sichern“ (Schülerhinweis 09.12.2026): iPad/iPhone legen SVG-Bilder nicht in Fotos ab. Deshalb wird das Bild
  // schon beim Öffnen als PNG vorbereitet; der Knopf öffnet dann sofort das Teilen-Menü (Bild sichern, GoodNotes …),
  // sonst wird die PNG-Datei heruntergeladen.
  const sichern = document.createElement('button');
  sichern.type = 'button'; sichern.textContent = '📷 Als Bild sichern'; sichern.disabled = true;
  sichern.style.cssText = 'position:fixed;bottom:calc(14px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);padding:10px 18px;border-radius:22px;border:0;background:rgba(255,255,255,.92);color:#222;font:inherit;font-size:16px;cursor:pointer;z-index:10001';
  let png = null;
  const name = (alt || 'Bild').replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'Bild';
  alsPng(src).then((b) => { png = b && new File([b], `${name}.png`, { type: 'image/png' }); sichern.disabled = !png; if (!png) sichern.remove(); });
  sichern.addEventListener('click', () => {
    if (!png) return;
    if (navigator.canShare?.({ files: [png] })) { navigator.share({ files: [png] }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = png.name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  ebene.append(bild, zu, sichern);
  let s = 1, x = 0, y = 0; // Zoom und Verschiebung
  const setzen = () => { bild.style.transform = `translate(${x}px,${y}px) scale(${s})`; bild.style.cursor = s > 1 ? 'grab' : 'zoom-in'; };
  const zoomUm = (neu, cx, cy) => { // cx, cy: Punkt auf dem Bildschirm, der fest bleibt
    neu = Math.min(Math.max(neu, 1), 6);
    const r = bild.getBoundingClientRect(), ox = r.left - x, oy = r.top - y; // Lage ohne Verschiebung
    const px = (cx - ox - x) / s, py = (cy - oy - y) / s;
    s = neu; x = cx - ox - px * s; y = cy - oy - py * s;
    if (s === 1) { x = 0; y = 0; }
    setzen();
  };
  const zeiger = new Map(); let start = null, getippt = 0, bewegt = false;
  bild.addEventListener('pointerdown', (e) => {
    bild.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY }); bewegt = false;
    const p = [...zeiger.values()];
    start = p.length === 2 ? { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), s } : { px: e.clientX - x, py: e.clientY - y };
  });
  bild.addEventListener('pointermove', (e) => {
    if (!zeiger.has(e.pointerId)) return;
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY }); bewegt = true;
    const p = [...zeiger.values()];
    if (p.length === 2 && start?.d) zoomUm(start.s * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / start.d, (p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2);
    else if (p.length === 1 && s > 1 && start?.px != null) { x = e.clientX - start.px; y = e.clientY - start.py; setzen(); }
  });
  const los = (e) => {
    zeiger.delete(e.pointerId);
    const p = [...zeiger.values()];
    if (p.length === 1) start = { px: p[0].x - x, py: p[0].y - y };
    if (!p.length && !bewegt) { // Doppeltippen: vergrößern bzw. zurück
      const jetzt = Date.now();
      if (jetzt - getippt < 320) { zoomUm(s > 1 ? 1 : 2.5, e.clientX, e.clientY); getippt = 0; } else getippt = jetzt;
    }
  };
  bild.addEventListener('pointerup', los); bild.addEventListener('pointercancel', los);
  ebene.addEventListener('wheel', (e) => { e.preventDefault(); zoomUm(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
  const vorher = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  let offen = true;
  const schliessen = (ausVerlauf) => {
    if (!offen) return; offen = false;
    ebene.remove(); document.body.style.overflow = vorher;
    removeEventListener('keydown', taste); removeEventListener('popstate', zurueck);
    if (!ausVerlauf && history.state?.grossansicht) history.back();
  };
  const taste = (e) => { if (e.key === 'Escape') schliessen(false); };
  const zurueck = () => schliessen(true);
  zu.addEventListener('click', () => schliessen(false));
  ebene.addEventListener('click', (e) => { if (e.target === ebene) schliessen(false); });
  addEventListener('keydown', taste);
  try { history.pushState({ ...(history.state || {}), grossansicht: true }, '', location.href); addEventListener('popstate', zurueck); } catch { /* ohne Verlauf geht es auch */ }
  document.body.append(ebene);
  zu.focus();
}
// SVG → PNG auf weißem Grund, etwa 2000 Pixel breit (scharf genug zum Hineinzoomen in GoodNotes)
function alsPng(src) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w0 = img.naturalWidth || 800, h0 = img.naturalHeight || 600, k = Math.min(4, Math.max(1, 2000 / w0));
        const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => ok(b), 'image/png');
      } catch { ok(null); }
    };
    img.onerror = () => ok(null);
    img.src = src;
  });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a.m-blatt-link');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  grossansicht(a.getAttribute('href'), a.querySelector('img')?.alt || 'Bild');
});

// Platzhalter im Schritt (werkzeug.js, detail)
export const platz = (schritt, kurs) => /^s\d+-/.test(schritt) ? `<section class="m-lernweg" data-lernweg="${esc(schritt)}" data-kurs="${esc(kurs)}" hidden></section>` : '';

// Musterlösung zu einem Beispiel (ab Serie 9, Andreas 13.12.2026): ohne Prüfgespräch, zum Nachlesen nach dem Video.
export const mitschrift = (schritt) => /^s\d+-/.test(schritt) ? `<section class="m-mitschrift" data-mitschrift="${esc(schritt)}" hidden></section>` : '';

function mitschriftenMontieren(wurzel) {
  for (const el of wurzel.querySelectorAll('[data-mitschrift]')) {
    const schritt = el.dataset.mitschrift, nr = Number(schritt.match(/^s(\d+)-/)[1]);
    if (!lernwegSichtbar(nr)) continue;
    loesungen(nr).then((d) => {
      const a = d?.aufgaben?.find((x) => x.schritt === schritt);
      if (!a?.bild || !el.isConnected) return;
      el.hidden = false;
      el.innerHTML = `<details><summary class="m-knopf hell" style="list-style:none;display:inline-block;cursor:pointer">Musterlösung ansehen</summary>`
        + `<a class="m-blatt-link" href="kurs/${a.bild.datei}" target="_blank" rel="noopener" title="Groß ansehen"><img class="m-blatt m-lw-loesung" src="kurs/${a.bild.datei}" width="${a.bild.b}" height="${a.bild.h}" alt="Musterlösung ${esc(a.titel)}" loading="lazy"></a></details>`;
    });
  }
}

export function montieren(wurzel) {
  mitschriftenMontieren(wurzel);
  for (const el of wurzel.querySelectorAll('[data-lernweg]')) {
    const schritt = el.dataset.lernweg, nr = Number(schritt.match(/^s(\d+)-/)[1]);
    if (!lernwegSichtbar(nr)) continue;
    loesungen(nr).then((d) => {
      const auf = d?.aufgaben?.filter((a) => a.schritt === schritt && loesungFrei(nr, a.id)) || [];
      if (!auf.length || !el.isConnected) return;
      F.teileMelden(schritt, auf.map((a) => a.id));
      const fk = el.closest('.m-detail')?.querySelector(`[data-fertig="${schritt}"][aria-pressed="false"]`);
      if (fk && auf.length > 1) fk.textContent = `Alle ${auf.length} Aufgaben abhaken`;
      if (!zustand.has(schritt)) zustand.set(schritt, { aufgabe: auf[0].id, offen: null, bilder: [], text: '', teil: '' });
      el.hidden = false;
      zeichnen(el, nr, auf, d);
      if (!el.dataset.an) { el.dataset.an = '1'; anbinden(el, nr, auf, d); }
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

function zeichnen(el, nr, auf, daten) {
  const z = zustand.get(el.dataset.lernweg);
  const a = auf.find((x) => x.id === z.aufgabe) || auf[0];
  const an = A.angemeldet() && A.moeglich();
  const gs = lesen(gKey(nr, a.id));
  const stufe = z.offen === 'loesung' ? 4 : gs || z.offen === 'pruefen' ? 3 : z.anstoss || z.offen === 'anstoss' ? 2 : 1;
  const fest = daten.anstoesse?.[a.id]; // feste Leitfragen; ohne sie kein Anstoß-Knopf und kein Schritt „Kleiner Anstoß“
  const schrittListe = ['Selbst rechnen', 'Kleiner Anstoß', 'Lösung prüfen lassen', 'Musterlösung vergleichen']
    .map((t, i) => [t, i + 1]).filter(([, k]) => fest || k !== 2)
    .map(([t, k], i) => `<li class="${k === stufe ? 'jetzt' : k < stufe ? 'war' : ''}"><span>${i + 1}</span>${t}</li>`).join('');
  // Häkchen je Aufgabe (Andreas 11.12.2026): nur bei mehreren Aufgaben im Schritt; sonst gilt der Knopf des Schritts
  const kurs = el.dataset.kurs, schritt = el.dataset.lernweg, kurz = (x) => esc(x.titel.split('·')[0].trim());
  const ok = (x) => !!kurs && F.teilErledigt(kurs, schritt, x.id);
  const wahl = auf.length > 1 ? `<div class="m-lw-wahl" role="tablist">${auf.map((x) => `<button type="button" role="tab" aria-selected="${x.id === a.id}" data-lw-aufgabe="${x.id}">${ok(x) ? '<span class="m-lw-ok">✓</span> ' : ''}${kurz(x)}${lesen(gKey(nr, x.id)) ? ' <span title="Prüfgespräch offen (verschwindet nach „Erledigt“ im Gespräch)">•</span>' : ''}</button>`).join('')}</div>
    <div class="m-lw-abhaken"><button type="button" class="m-knopf klein ${ok(a) ? 'erledigt' : 'gruen'}" aria-pressed="${ok(a)}" data-lw-abhaken>${ok(a) ? `${kurz(a)} erledigt ✓` : `${kurz(a)} abhaken`}</button>
      <span class="m-lw-info klein">${auf.filter(ok).length} von ${auf.length} erledigt</span></div>` : '';
  const steine = lesen(STEINE, []).filter((s) => s.serie === nr && s.aufgabe === a.id);
  const stolper = steine.length ? `<div class="m-lw-stolperstein"><b>Mein Stolperstein</b>${steine.map((s) => `<p>${esc(s.text)} <button type="button" class="m-lw-klein" data-lw-stein="${esc(s.tag)}" aria-label="Notiz entfernen">×</button></p>`).join('')}</div>` : '';
  let unten = '';
  if (z.offen === 'anstoss' && fest) unten = anstossFeld(z, fest) + nachfragenFeld(z, lesen(nKey(nr, a.id)), an);
  if (z.offen === 'pruefen') unten = !an ? hinweisAnmelden() : gespraechFeld(z, a, gs);
  if (z.offen === 'ki') unten = eigeneKi(z, a, daten);
  if (z.offen === 'auswertung') unten = auswertungFeld(z, a, auf, daten);
  if (z.offen === 'loesung') {
    unten = `<a class="m-blatt-link" href="kurs/${a.bild.datei}" target="_blank" rel="noopener" title="Groß ansehen"><img class="m-blatt m-lw-loesung" src="kurs/${a.bild.datei}" width="${a.bild.b}" height="${a.bild.h}" alt="Musterlösung ${esc(a.titel)}" loading="lazy"></a>`;
  }
  if (z.fehler) unten += `<p class="m-lw-fehler">${esc(z.fehler)}</p>`;
  const knopf = (k, t) => `<button type="button" class="m-knopf hell" aria-pressed="${z.offen === k}" data-lw-offen="${k}">${t}</button>`;
  el.innerHTML = `
    <ol class="m-lw-weg">${schrittListe}</ol>
    ${wahl}
    ${stolper}
    <div class="m-lw-knoepfe">
      ${fest ? knopf('anstoss', 'Kleiner Anstoß') : ''}${knopf('pruefen', gs ? 'Prüfgespräch' : 'Meine Lösung prüfen')}${knopf('loesung', 'Musterlösung')}${knopf('ki', 'Eigene KI')}
      ${A.rolle() === 'lehrer' ? knopf('auswertung', 'Auswertung') : ''}
    </div>
    ${unten ? `<div class="m-lw-unten">${unten}${z.offen === 'loesung' ? rueckmeldungFeld(z, nr, a, an, 'War diese Musterlösung verständlich?') : ''}</div>` : ''}
    ${z.offen === 'loesung' ? '' : rueckmeldungFeld(z, nr, a, an)}`;
  el.querySelector('.m-lw-verlauf')?.lastElementChild?.scrollIntoView?.({ block: 'nearest' });
}

// Bei geöffneter Musterlösung steht die Rückmeldung direkt darunter (Andreas 09.12.2026 abends), sonst am Ende des Lernwegs.
function rueckmeldungFeld(z, nr, a, an, frage = 'Deine Rückmeldung zu dieser Aufgabe') {
  const r = z.rm || {};
  const gut = lesen(RM_KEY, {})[`${nr}-${a.id}`];
  if (!an) return `<div class="m-rm"><span class="m-rm-frage">${frage}</span><span class="m-lw-info klein">Nach der Anmeldung (oben rechts) kannst du hier mit einem Tipp rückmelden.</span></div>`;
  const danke = r.danke ? `<span class="m-rm-danke">${esc(r.danke)}</span>` : '';
  if (!r.offen) return `<div class="m-rm"><span class="m-rm-frage">${frage}</span>
    <button type="button" class="m-knopf hell klein" data-rm-gut ${gut ? 'aria-pressed="true" disabled' : ''}>👍 Passt</button>
    <button type="button" class="m-knopf hell klein" data-rm-auf>✏️ Mir ist etwas aufgefallen</button>${danke}</div>`;
  return `<div class="m-rm offen"><span class="m-rm-frage">Was ist dir aufgefallen?</span>
    <div class="m-lw-chips">${RM_ARTEN.map(([k, t]) => `<button type="button" data-rm-art="${k}" aria-pressed="${r.art === k}">${t}</button>`).join('')}</div>
    <textarea class="m-lw-text" rows="2" maxlength="500" data-rm-text placeholder="z. B. Musterlösung b): Warum wird hier gleichgesetzt? Da fehlt mir ein Satz.">${esc(r.text || '')}</textarea>
    <div class="m-lw-knoepfe"><button type="button" class="m-knopf klein" data-rm-senden ${r.laeuft ? 'disabled' : ''}>${r.laeuft ? 'Wird gesendet …' : 'Senden'}</button><button type="button" class="m-knopf hell klein" data-rm-zu>Abbrechen</button>
    <span class="m-lw-info klein">anonym, nur deine Lehrkraft liest es</span></div>${r.fehler ? `<p class="m-lw-fehler">${esc(r.fehler)}</p>` : ''}</div>`;
}

const hinweisAnmelden = () => `<p class="m-lw-info">Die Prüfung gibt es nach der Anmeldung (oben rechts „Anmelden“). Anstoß und Musterlösung kannst du jederzeit ansehen.</p>`;

// Nachfragen (Andreas 08.12.2026): Mentorgespräch für alle, die noch keinen Ansatz haben; Ziel ist ein eigener Ansatz
function nachfragenFeld(z, ng, an) {
  if (!an) return '<p class="m-lw-info klein">Nach der Anmeldung kannst du hier nachfragen.</p>';
  const verlauf = ng?.verlauf?.length ? `<div class="m-lw-verlauf" aria-live="polite">${ng.verlauf.map((v) => blase(v)).join('')}</div>` : '';
  if (!ng && !z.nachfragenOffen) return '<div class="m-lw-knoepfe"><button type="button" class="m-knopf hell" data-lw-nachfragen-auf>Nachfragen</button></div>';
  if (z.laeuft) return `${verlauf}<p class="m-lw-warte">${esc(z.laeuft)}</p>`;
  const bilder = z.bilder.length ? `<div class="m-lw-bilder">${z.bilder.map((b, i) => `<span><img src="data:${b.typ};base64,${b.daten}" alt="Bild ${i + 1}"><button type="button" data-lw-weg="${i}" aria-label="Bild entfernen">×</button></span>`).join('')}</div>` : '';
  return `<div class="m-lw-nachfragen"><b>Nachfragen</b>${ng ? '' : '<p class="m-lw-info klein">Schreib, wo du hängst oder was du schon weißt. Eine Zeichnung kannst du als Foto mitschicken.</p>'}
    ${verlauf}
    <textarea class="m-lw-text" rows="2" maxlength="1000" placeholder="${ng ? 'Deine Antwort oder Frage' : 'z. B. „Ich weiß nicht, wie ich anfangen soll.“'}" data-lw-entwurf>${esc(z.entwurf || '')}</textarea>
    ${bilder}
    <div class="m-lw-knoepfe"><button type="button" class="m-knopf" data-lw-nachfragen>Senden</button><label class="m-knopf hell m-lw-datei">Zeichnung als Foto<input type="file" accept="image/*" data-lw-datei hidden></label>${ng ? '<button type="button" class="m-knopf hell" data-lw-nachfragen-neu>Neu beginnen</button>' : ''}${restText(z)}</div></div>`;
}

// Feste Leitfragen: Teil wählen (falls mehrere), dann Frage für Frage
function anstossFeld(z, fest) {
  const teile = Object.keys(fest.teile);
  const teil = teile.includes(z.aTeil) ? z.aTeil : teile[0];
  const fragen = fest.teile[teil];
  const bis = Math.min(z.aBis?.[teil] || 1, fragen.length);
  const wahl = teile.length > 1 ? `<div class="m-lw-wahl" role="tablist">${teile.map((t) => `<button type="button" role="tab" aria-selected="${t === teil}" data-lw-ateil="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : '';
  const karten = fragen.slice(0, bis).map((f, i) => {
    const k = `${teil}${i + 1}`;
    return `<div class="m-lw-anstoss"><b>Kleiner Anstoß${fragen.length > 1 ? ` · ${i + 1}` : ''}</b><p>${setzen(f)}</p>
      <p class="m-lw-daumen">${z.daumen?.[k] ? 'Danke!' : `Hat dir das geholfen? <button type="button" class="m-lw-klein" data-lw-daumen="ja" data-k="${esc(k)}" aria-label="Ja">👍</button><button type="button" class="m-lw-klein" data-lw-daumen="nein" data-k="${esc(k)}" aria-label="Nein">👎</button>`}</p></div>`;
  }).join('');
  return wahl + karten + (bis < fragen.length ? '<button type="button" class="m-knopf hell" data-lw-noch>Noch ein Anstoß</button>' : '');
}

function eingabeFeld(z) {
  return `<div class="m-lw-einfuegen" tabindex="0" data-lw-ablage>
      <p><b>Füge deine Lösung ein:</b> Lasso-Kopie oder Screenshot aus GoodNotes, ein Foto, oder tippe sie unten.</p>
      <div class="m-lw-bilder">${z.bilder.map((b, i) => `<span><img src="data:${b.typ};base64,${b.daten}" alt="Bild ${i + 1}"><button type="button" data-lw-weg="${i}" aria-label="Bild entfernen">×</button></span>`).join('')}</div>
      <div class="m-lw-feld" contenteditable="true" role="textbox" aria-label="Bild hier einsetzen" data-lw-feld data-hinweis="Hier tippen, dann „Einsetzen“ wählen (oder Bild hierher ziehen)"></div>
      <div class="m-lw-quellen">${navigator.clipboard?.read ? '<button type="button" class="m-knopf hell" data-lw-ablage-lesen>Aus Zwischenablage einfügen</button>' : ''}<label class="m-knopf hell m-lw-datei">Foto wählen<input type="file" accept="image/*" multiple data-lw-datei hidden></label></div>
    </div>
    <textarea class="m-lw-text" rows="3" maxlength="6000" placeholder="… oder hier tippen (oder ergänzen)" data-lw-text>${esc(z.text)}</textarea>`;
}

// Befundliste (Mentor): je Stelle Teil, Art, Zitat, Hinweis; Knopf „Darüber sprechen“ nur an der jüngsten Liste
const befundListe = (v, knoepfe) => `<ol class="m-lw-stellen">${v.stellen.map((x, i) => `<li><b>${x.teil ? `${esc(x.teil)} · ` : ''}${esc(x.art)}</b>
    <p>„${setzen(x.zitat)}“</p>${x.hinweis ? `<p class="m-lw-info">${setzen(x.hinweis)}</p>` : ''}
    ${knoepfe ? `<button type="button" class="m-knopf hell klein" data-lw-stelle="${i + 1}">Darüber sprechen</button>` : ''}</li>`).join('')}</ol>`;
// Schreibweise (Andreas 08.12.2026): zweite Priorität, unter dem Inhalt; nur Pflicht laut Notationskatalog
const schreibListe = (v) => `<div class="m-lw-schreib"><b>Zur Schreibweise (kostet in der Klausur Punkte)</b><ul>${v.schreibweise.map((x) => `<li>„${setzen(x.zitat)}“${x.hinweis ? ` <span class="m-lw-info">${setzen(x.hinweis)}</span>` : ''}</li>`).join('')}</ul></div>`;
const blase = (v, knoepfe = false) => {
  if (v.stellen?.length || v.tipps?.length || v.rueckfrage || v.schreibweise?.length) {
    return `<div class="m-lw-blase ki art-${esc(v.art)}"><p>${setzen(v.text)}</p>${v.stellen?.length ? befundListe(v, knoepfe) : ''}
      ${(v.tipps || []).map((t) => `<p class="m-lw-info"><b>Tipp:</b> ${setzen(t)}</p>`).join('')}${v.schreibweise?.length ? schreibListe(v) : ''}${v.rueckfrage ? `<p><b>Rückfrage:</b> ${setzen(v.rueckfrage)}</p>` : ''}
      ${v.frage && knoepfe ? `<p>${esc(v.frage)}</p>` : ''}</div>`;
  }
  if (v.von === 'ich') return `<div class="m-lw-blase ich"><p>${v.bilder ? `<span class="m-lw-marke">${v.bilder === 1 ? 'Foto' : `${v.bilder} Fotos`}</span> ` : ''}${esc(v.text)}</p></div>`;
  const titel = v.art === 'anstoss' && v.stelle ? `<b>Anstoß · Stelle ${v.stelle} · ${v.stufe === 1 ? 'wo' : 'was'}</b>` : v.art === 'nicht_verstanden' ? '<b>Erklärung</b>' : '';
  return `<div class="m-lw-blase ki art-${esc(v.art)}">${titel}<p>${setzen(v.text)}</p></div>`;
};

function gespraechFeld(z, a, gs) {
  if (z.abschluss) return abschlussFeld(z);
  const hinweis = '<p class="m-lw-info klein">Die KI kann sich irren; im Zweifel gilt die Musterlösung oder dein Kurs. Deine Lehrkraft sieht keine Gespräche und keine Namen, nur eine anonyme Auswertung (z. B. welche Fehler häufig sind und welche Fragen gestellt werden). Schreib deinen Namen nicht aufs Bild.</p>';
  if (!gs) {
    const teile = a.teile?.length > 1 ? `<label class="m-lw-teil">Teil <select data-lw-teil><option value="">ganze Aufgabe</option>${a.teile.map((t) => `<option ${z.teil === t ? 'selected' : ''}>${esc(t.replace(/\$/g, ''))}</option>`).join('')}</select></label>` : '';
    if (z.laeuft) return `<p class="m-lw-warte">${esc(z.laeuft)}</p>`;
    return `${eingabeFeld(z)}
      <div class="m-lw-knoepfe">${teile}<button type="button" class="m-knopf" data-lw-los="pruefen">Prüfen</button>${restText(z)}</div>${hinweis}`;
  }
  const letzte = gs.verlauf.at(-1);
  const mentor = (gs.art || 'polya') !== 'polya';
  let aktion = '';
  if (z.laeuft) aktion = `<p class="m-lw-warte">${esc(z.laeuft)}</p>`;
  else if (z.eingabe === 'neu') {
    aktion = `${eingabeFeld(z)}<p class="m-lw-info klein">Ganze Lösung, ein Ausschnitt oder nur die geänderte Zeile.</p>
      <div class="m-lw-knoepfe"><button type="button" class="m-knopf" data-lw-senden="neu">Neue Fassung prüfen</button><button type="button" class="m-knopf hell" data-lw-abbrechen>Abbrechen</button>${restText(z)}</div>`;
  } else if (z.eingabe === 'frage' || z.eingabe === 'widerspruch') {
    const ph = z.eingabe === 'widerspruch' ? 'Was stimmt nicht? z. B. „Da steht −4t.“' : mentor ? 'Deine Antwort oder Frage' : 'Deine Frage, z. B. „Warum darf ich nicht zweimal t nehmen?“';
    aktion = `<textarea class="m-lw-text" rows="2" maxlength="1000" placeholder="${esc(ph)}" data-lw-entwurf>${esc(z.entwurf || '')}</textarea>
      <div class="m-lw-knoepfe"><button type="button" class="m-knopf" data-lw-senden="${z.eingabe}">Senden</button><button type="button" class="m-knopf hell" data-lw-abbrechen>Abbrechen</button>${restText(z)}</div>`;
  } else if (mentor) {
    aktion = `<div class="m-lw-aktionen">
        <button type="button" class="m-knopf${gs.offen > 0 && letzte?.stellen ? ' hell' : ''}" data-lw-zug="frage">Schreiben</button>
        <button type="button" class="m-knopf hell" data-lw-zug="neu">Neue Fassung</button>
        <button type="button" class="m-knopf hell" data-lw-zug="widerspruch">Das stimmt nicht</button>
        <button type="button" class="m-knopf hell" data-lw-zug="erledigt">Erledigt</button>
      </div>`;
  } else {
    const unklar = letzte?.von === 'ki' && letzte.art === 'anstoss' && letzte.stelle ? '<button type="button" class="m-lw-link" data-lw-senden="nicht_verstanden">Ich verstehe den Hinweis nicht</button>' : '';
    aktion = `${unklar}<div class="m-lw-aktionen">
        ${gs.offen > 0 ? '<button type="button" class="m-knopf" data-lw-zug="anstoss">Anstoß</button>' : ''}
        <button type="button" class="m-knopf hell" data-lw-zug="frage">Eigene Frage</button>
        <button type="button" class="m-knopf hell" data-lw-zug="neu">Neue Fassung</button>
        <button type="button" class="m-knopf hell" data-lw-zug="widerspruch">Das stimmt nicht</button>
        <button type="button" class="m-knopf hell" data-lw-zug="erledigt">Erledigt</button>
      </div>`;
  }
  const juengste = gs.verlauf.map((v) => !!v.stellen).lastIndexOf(true);
  return `<div class="m-lw-verlauf" aria-live="polite">${gs.verlauf.map((v, i) => blase(v, i === juengste && gs.offen > 0 && !z.laeuft)).join('')}</div>${aktion}${hinweis}`;
}
const restText = (z) => (z.rest != null && z.rest <= 5 ? `<span class="m-lw-info">Heute noch ${z.rest} Nachrichten</span>` : '');

function abschlussFeld(z) {
  const s = z.abschluss;
  return `<div class="m-lw-blase ki art-richtig"><p>Gespräch beendet. Verlauf und Fotos sind gelöscht.</p></div>
    ${s.notizFertig ? '' : `<div class="m-lw-stolperstein"><b>Mein Stolperstein</b>
      <p class="m-lw-info klein">Willst du dir eine Zeile merken? Sie bleibt nur auf diesem Gerät.</p>
      <input class="m-lw-notiz" maxlength="200" data-lw-stein-text value="${esc(s.merksatz.replace(/\$/g, ''))}" placeholder="z. B. Bei zwei Geraden nehme ich verschiedene Parameter.">
      <div class="m-lw-knoepfe"><button type="button" class="m-knopf" data-lw-stein-merken>Merken</button><button type="button" class="m-knopf hell" data-lw-stein-nein>Ohne Notiz</button></div></div>`}
    ${s.hilfe ? '<p class="m-lw-info">Danke!</p>' : `<p class="m-lw-info"><b>Was hat dir bei dieser Aufgabe am meisten geholfen?</b> (freiwillig, anonym)</p>
      <div class="m-lw-chips">${HILFEN.map(([k, t]) => `<button type="button" data-lw-hilfe="${k}">${t}</button>`).join('')}</div>`}
    <div class="m-lw-knoepfe"><button type="button" class="m-knopf hell" data-lw-fertig>Fertig</button></div>`;
}

// Prompt für die eigene KI (ChatGPT, Gemini …): Aufgabe, Musterlösung und dieselben Regeln wie in der App
const lesbar = (t) => String(t || '').replace(/\\par\b/g, '\n').replace(/\\hfill/g, ' ').replace(/\\(small|qquad|quad)\b/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
function prompt(a, daten) {
  return `Du bist mein Mathe-Tutor (Oberstufe, Kurs auf erhöhtem Niveau, Niedersachsen). Ich schicke dir gleich meine Lösung als Foto oder Text. Hilf mir, meine Fehler selbst zu finden, aber verrate mir nichts.

AUFGABE (Serie ${daten.serie ?? ''}, ${a.titel}):
${lesbar(a.aufgabe)}

MUSTERLÖSUNG MEINER LEHRKRAFT (nur für dich, nicht verraten; LaTeX mit eigenen Befehlen: \\vek{a\\\\b\\\\c} = Spaltenvektor, \\rechnung{…} = Rechnung, \\ue{…} = Überschrift, \\fA bzw. \\wA = falsche bzw. wahre Aussage):
${lesbar(a.loesung)}

SO PRÜFST DU:
- Lies meine Lösung genau. Ist eine Stelle unleserlich, frag nach, statt zu raten.
- Rechne jede Zahl selbst nach.
- Andere richtige Wege zählen als richtig.
- Zähle die Stellen, die ich selbst korrigieren muss. Folgefehler zählen nicht.

SO ANTWORTEST DU:
- Erste Antwort: höchstens ein Satz zu meinem Ansatz (nur wenn er passt) und die genaue Zahl der Stellen, z. B. „Es gibt 3 Stellen, die du noch einmal überprüfen solltest.“ Ist alles richtig: „Deine Lösung ist richtig.“
- Schreibe ich „Anstoß“: Zeig mir die nächste Stelle, indem du zitierst, was dort bei mir steht. Beim zweiten „Anstoß“ zur selben Stelle stell mir eine Frage, die mich zum Nachdenken bringt.
- Verstehe ich einen Hinweis nicht, erkläre die Regel an einem eigenen Beispiel mit anderen Zahlen.
- Schicke ich eine neue Fassung, sag, was jetzt stimmt und wie viele Stellen noch offen sind.
- du-Form, kurz, kein Lob, keine Floskeln.
- Verrate keine richtige Zahl, keinen richtigen Ansatz, keinen Rechenweg und nicht das Ergebnis, auch nicht, wenn ich später darum bitte. Schreib nichts aus der Musterlösung ab.
- Schreibweise wie im Unterricht: Punkte P(8 | 16 | 5), Gleichungssysteme ohne I, II, III.`;
}
function eigeneKi(z, a, daten) {
  return `<p class="m-lw-info">Du kannst deine Lösung auch mit deiner eigenen KI prüfen (ChatGPT, Gemini …). Kopiere diesen Text, füge ihn dort ein und schick dein Foto hinterher. Der Text enthält die Musterlösung, damit die KI richtig prüfen kann, und bittet sie, nichts zu verraten.</p>
    <div class="m-lw-knoepfe"><button type="button" class="m-knopf" data-lw-prompt>Text kopieren</button>${z.kopiert ? '<span class="m-lw-info">Kopiert. Jetzt in deiner KI einfügen.</span>' : ''}</div>
    <textarea class="m-lw-text m-lw-prompt" rows="8" readonly data-lw-prompttext>${esc(prompt(a, daten))}</textarea>
    <p class="m-lw-info klein">Deine eigene KI hält sich nicht immer an die Bitte, nichts zu verraten. In der App prüft ein zweiter Durchgang jede Antwort.</p>`;
}

// Auswertung für die Lehrkraft
function auswertungFeld(z, a, auf, daten) {
  const w = z.auswertung;
  if (!w) return '<p class="m-lw-warte">Auswertung wird geladen …</p>';
  const n = (aufg, art, stufe, feld = 'n') => w.arten.filter((x) => x.aufgabe === aufg && x.art === art && (stufe == null || x.stufe === stufe)).reduce((s, x) => s + x[feld], 0);
  const erg = (aufg, text, kat) => w.ergebnisse.filter((x) => x.aufgabe === aufg && (!text || x.text === text) && (!kat || x.kategorie === kat));
  const alle = daten.aufgaben;
  const hz = (aufg, anfang) => w.hilfe.filter((x) => x.aufgabe === aufg && String(x.text).startsWith(anfang)).reduce((s, x) => s + x.n, 0);
  const zeilen = alle.map((x) => {
    const erste = erg(x.id, 'pruefen');
    const anzahl = erste.reduce((s, y) => s + y.n, 0);
    const richtig = erste.filter((y) => y.kategorie === 'richtig').reduce((s, y) => s + y.n, 0);
    const schnitt = erste.filter((y) => y.kategorie === 'stellen').reduce((s, y) => s + y.summe, 0);
    const mitStellen = anzahl - richtig;
    return `<tr class="${x.id === a.id ? 'jetzt' : ''}"><th>${esc(x.titel.split('·')[0].trim())}</th><td>${anzahl}</td><td>${richtig}</td><td>${mitStellen ? (schnitt / mitStellen).toFixed(1) : '–'}</td>
      <td>${n(x.id, 'anstoss', 1)} / ${n(x.id, 'anstoss', 2)}</td><td>${n(x.id, 'nicht_verstanden')}</td><td>${n(x.id, 'frage')}</td><td>${erg(x.id, 'neu').reduce((s, y) => s + y.n, 0)}</td>
      <td>${n(x.id, 'widerspruch')}</td><td>${n(x.id, 'erledigt')}</td><td>${n(x.id, 'stelle_gespraech')}</td><td>${n(x.id, 'nachfragen')}</td><td>${n(x.id, 'frueh_anstoss') + hz(x.id, 'anstoss:')}</td><td>${hz(x.id, 'anstoss-ja:')} / ${hz(x.id, 'anstoss-nein:')}</td><td>${n(x.id, 'prompt')}</td><td>${n(x.id, 'musterloesung')}</td></tr>`;
  }).join('');
  const fehl = w.fehl.filter((x) => z.alleAufgaben || x.aufgabe === a.id);
  const titel = (id) => esc(alle.find((x) => x.id === id)?.titel.split('·')[0].trim() || id);
  const fragen = w.fragen.filter((x) => z.alleAufgaben || x.aufgabe === a.id);
  const hilfe = HILFEN.map(([k, t]) => `<li>${t}: <b>${w.hilfe.filter((x) => x.text === k && (z.alleAufgaben || x.aufgabe === a.id)).reduce((s, x) => s + x.n, 0)}</b></li>`).join('');
  // Aufgabentitel sind je Abschnitt doppelt (Aufgabe 3 …): Titel des Schritts aus der Seite dazunehmen
  const rmTitel = (id) => {
    const x = alle.find((y) => y.id === id), t = document.querySelector(`[data-schritt="${x?.schritt}"] .m-schritt-titel`);
    const bereich = t ? [...t.childNodes].filter((n) => n.nodeName !== 'SMALL').map((n) => n.textContent).join('').trim() : '';
    return titel(id) + (bereich ? ` · ${esc(bereich)}` : '');
  };
  const rmAlle = rueckmeldungen(w).filter((x) => !x.video);
  const rmGut = (aufg) => rmAlle.filter((x) => (aufg == null || x.aufgabe === aufg) && x.gut).reduce((s, x) => s + x.n, 0);
  const rmTexte = rmAlle.filter((x) => !x.gut);
  const rmZahl = (aufg) => rmTexte.filter((x) => x.aufgabe === aufg).reduce((s, x) => s + x.n, 0);
  const rmListe = rmTexte.map((y) => `<li>${y.tester ? '🧪 ' : ''}<span class="m-lw-marke">${esc(RM_NAME[y.art] || y.art)}</span> ${esc(y.satz) || '<span class="m-lw-info klein">(ohne Satz)</span>'}${y.n > 1 ? ` (${y.n}×)` : ''} <span class="m-lw-info klein">${rmTitel(y.aufgabe)}, ${tagKurz(y.tag)}</span></li>`).join('');
  const rmTabelle = alle.filter((x) => rmGut(x.id) || rmZahl(x.id)).map((x) => `<li>${rmTitel(x.id)}: 👍 ${rmGut(x.id)} · ✏️ ${rmZahl(x.id)}</li>`).join('');
  const heute = w.zeitraum === 'heute';
  return `<div class="m-lw-knoepfe"><button type="button" class="m-knopf ${heute ? '' : 'hell'} klein" data-lw-zeitraum="heute">Heute</button><button type="button" class="m-knopf ${heute ? 'hell' : ''} klein" data-lw-zeitraum="gesamt">Gesamt</button>
      <span class="m-lw-info klein">Alle Zahlen unten gelten für ${heute ? 'heute' : 'die ganze Zeit'}. 🧪 = Tester</span></div>
    <h4 class="m-lw-h">Rückmeldungen der Schüler zu Serie ${daten.serie ?? ''}</h4>
    <p class="m-lw-info">Insgesamt 👍 <b>${rmGut()}</b> · ✏️ <b>${rmTexte.reduce((s, x) => s + x.n, 0)}</b> Sätze${w.tests ? ' (mit deinen Tests)' : ''}</p>
    ${rmListe ? `<ul class="m-lw-liste">${rmListe}</ul>` : '<p class="m-lw-info">Noch keine Sätze.</p>'}
    ${rmTabelle ? `<details><summary class="m-lw-info">Je Aufgabe</summary><ul class="m-lw-liste">${rmTabelle}</ul></details>` : ''}
    ${videoRm(w, daten)}
    <p class="m-lw-info">Anonym und dauerhaft, ohne Namen. Gespräche und Fotos selbst sind nach „Erledigt“ oder 24 Stunden gelöscht. Bisher ${w.anzahl.schueler} Ereignisse von Schülern, ${w.anzahl.tests} aus deinen Tests.</p>
    <div class="m-lw-knoepfe"><label class="m-lw-teil"><input type="checkbox" data-lw-tests ${w.tests ? 'checked' : ''}> Meine Tests einbeziehen</label>
      <label class="m-lw-teil"><input type="checkbox" data-lw-alle ${z.alleAufgaben ? 'checked' : ''}> Details für alle Aufgaben</label>
      <button type="button" class="m-knopf hell" data-lw-neu-laden>Neu laden</button></div>
    <div class="m-lw-tabelle"><table>
      <thead><tr><th>Aufgabe</th><th title="Erste Prüfungen">Geprüft</th><th title="Beim ersten Prüfen richtig">gleich richtig</th><th title="Durchschnittliche Zahl der Stellen, wenn nicht richtig">Ø Stellen</th><th title="Anstöße Stufe 1 (wo) / Stufe 2 (was)">Anstoß wo/was</th><th title="Ich verstehe den Hinweis nicht">nicht verstanden</th><th>Fragen</th><th>Neue Fassung</th><th title="Das stimmt nicht">Widerspruch</th><th>Erledigt</th><th title="Gespräch zu einer Stelle begonnen (Darüber sprechen)">Besprochen</th><th title="Nachfragen zum Kleinen Anstoß (Nachrichten)">Nachfragen</th><th title="Kleiner Anstoß (Leitfrage) gezeigt">Kleiner Anstoß</th><th title="Hat der Anstoß geholfen? ja / nein">👍 / 👎</th><th title="Prompt für die eigene KI kopiert">Eigene KI</th><th title="Musterlösung geöffnet">Muster­lösung</th></tr></thead>
      <tbody>${zeilen}</tbody></table></div>
    <h4 class="m-lw-h">Häufigste Fehler${z.alleAufgaben ? '' : ` bei ${titel(a.id)}`}</h4>
    ${fehl.length ? `<ol class="m-lw-liste">${fehl.map((x) => `<li><b>${esc(x.fehlvorstellung)}</b> <span class="m-lw-marke">${KATEGORIE[x.kategorie] || esc(x.kategorie)}</span>${z.alleAufgaben ? ` <span class="m-lw-info">${titel(x.aufgabe)}</span>` : ''}<br><span class="m-lw-info klein">in ${x.gespraeche} Gespräch${x.gespraeche === 1 ? '' : 'en'} · ${x.anstoesse} Anstöße · ${x.unklar}× nicht verstanden</span></li>`).join('')}</ol>` : '<p class="m-lw-info">Noch keine.</p>'}
    <h4 class="m-lw-h">Gestellte Fragen und Widersprüche</h4>
    ${fragen.length ? `<ul class="m-lw-liste">${fragen.map((x) => `<li>${x.art === 'widerspruch' ? '<span class="m-lw-marke">Das stimmt nicht</span> ' : ''}${esc(x.text)} <span class="m-lw-info klein">${titel(x.aufgabe)}, ${esc(String(x.tag).slice(0, 10))}</span></li>`).join('')}</ul>` : '<p class="m-lw-info">Noch keine.</p>'}
    <h4 class="m-lw-h">Was hat am meisten geholfen?</h4><ul class="m-lw-liste waagerecht">${hilfe}</ul>`;
}

// Rückmeldungen zu den Videos der Serie (Text rv:<ID>:<Sekunde>:<art>:<Satz>, siehe videorm.js)
function videoRm(w, daten) {
  const vids = Object.entries(VIDEOS).filter(([k]) => k.startsWith(`s${daten.serie}-`)).flatMap(([, l]) => l).filter((v) => v.youtube);
  if (!vids.length) return '';
  const art = Object.fromEntries(VRM_ARTEN);
  const teile = rueckmeldungen(w).filter((x) => x.video);
  return `<h4 class="m-lw-h">Rückmeldungen zu den Videos</h4>${vids.map((v) => {
    const t = teile.filter((x) => x.video === v.youtube), gut = t.filter((x) => x.gut).reduce((s, x) => s + x.n, 0), rest = t.filter((x) => !x.gut).sort((x, y) => (Number(x.sek) || 0) - (Number(y.sek) || 0));
    return `<p class="m-lw-info"><b>${esc(v.titel)}</b>: 👍 ${gut} · 💬 ${rest.reduce((s, x) => s + x.n, 0)}</p>${rest.length ? `<ul class="m-lw-liste">${rest.map((x) => `<li>${x.tester ? '🧪 ' : ''}${x.sek !== '' && x.sek != null ? `<span class="m-lw-marke">${minute(Number(x.sek))}</span> ` : ''}<span class="m-lw-marke">${esc(art[x.art] || x.art)}</span> ${esc(x.satz) || '<span class="m-lw-info klein">(ohne Satz)</span>'}${x.n > 1 ? ` (${x.n}×)` : ''} <span class="m-lw-info klein">${tagKurz(x.tag)}</span></li>`).join('')}</ul>` : ''}`;
  }).join('')}`;
}

// Rückmeldungen einheitlich lesen: neu art 'rueckmeldung' (Aufgabe: gut | <art>:<Satz>; Video unter aufgabe 'video:<ID>':
// gut | <sek>:<art>:<Satz>), alt (09.12. tagsüber) art 'hilfe' mit rm-gut, rm:<art>:<Satz>, rv:<ID>:<sek>:<art>:<Satz>
const tagKurz = (t) => { const d = String(t || '').slice(0, 10).split('-'); return d.length === 3 ? `${d[2]}.${d[1]}.` : ''; };
function rueckmeldungen(w) {
  return (w.rueckmeldungen || []).map((x) => {
    const t = String(x.text || ''), basis = { tag: x.tag, n: x.n, tester: x.rolle === 'tester', aufgabe: x.aufgabe };
    if (x.art === 'rueckmeldung') {
      const video = String(x.aufgabe).startsWith('video:') ? String(x.aufgabe).slice(6) : null;
      if (t === 'gut') return { ...basis, video, gut: true };
      const teile = t.split(':');
      return video ? { ...basis, video, sek: teile[0], art: teile[1], satz: teile.slice(2).join(':') } : { ...basis, art: teile[0], satz: teile.slice(1).join(':') };
    }
    if (t === 'rm-gut') return { ...basis, gut: true };
    if (t.startsWith('rm:')) { const [, a, ...r] = t.split(':'); return { ...basis, art: a, satz: r.join(':') }; }
    const [, id, sek, a, ...r] = t.split(':');
    return a === 'gut' ? { ...basis, video: id, gut: true } : { ...basis, video: id, sek, art: a, satz: r.join(':') };
  });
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

class Abgelaufen extends Error {}
async function rufe(aktion, daten) {
  const r = await fetch(FUNKTION, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ aktion, token: JSON.parse(localStorage.getItem('oberstufen-sitzung') || 'null')?.token, ...daten }),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 410) throw new Abgelaufen(j.fehler);
  if (!r.ok) throw new Error(j.fehler || `Fehler ${r.status}`);
  return j;
}

function anbinden(el, nr, auf, daten) {
  const z = () => zustand.get(el.dataset.lernweg);
  const neu = () => zeichnen(el, nr, auf, daten);
  const aufgabe = () => auf.find((x) => x.id === z().aufgabe) || auf[0];
  const gsLesen = () => lesen(gKey(nr, aufgabe().id));
  const gsSchreiben = (gs) => schreiben(gKey(nr, aufgabe().id), gs);
  const melden = (art, text, gespraech) => rufe('ereignis', { serie: nr, aufgabe: aufgabe().id, art, text, gespraech }).catch(() => {});
  // Kleiner Anstoß: jede gezeigte Frage einmal je Aufgabe melden (nur angemeldet, wie die Musterlösung)
  const festTeil = (s) => { const t = Object.keys(daten.anstoesse?.[aufgabe().id]?.teile || {}); return t.includes(s.aTeil) ? s.aTeil : t[0]; };
  const anstossGezeigt = (s) => {
    const t = festTeil(s);
    if (t == null || !A.angemeldet()) return;
    const k = `${t}${s.aBis?.[t] || 1}`;
    if (gezaehlt.has(`${nr}${aufgabe().id}anstoss${k}`)) return;
    gezaehlt.add(`${nr}${aufgabe().id}anstoss${k}`); melden('hilfe', `anstoss:${k}`, gsLesen()?.id);
  };
  async function bilderDazu(dateien) {
    for (const d of dateien) {
      if ((d.type && !d.type.startsWith('image/')) || z().bilder.length >= 3) continue;
      try { z().bilder.push(await bildLesen(d)); } catch { z().fehler = 'Dieses Bild kann ich nicht lesen.'; }
    }
    neu();
  }
  // Antwort des Servers abarbeiten: Giac rechnen lassen, bis die KI fertig ist
  async function bisFertig(r) {
    const s = z();
    if (r.uebrig != null) s.rest = r.uebrig;
    while (r.giac) {
      s.laeuft = 'Giac rechnet nach …'; neu();
      const ergebnisse = await rechne(r.giac.befehle);
      s.laeuft = 'Die KI wertet aus …'; neu();
      r = await rufe('giac', { gespraech: r.gespraech, id: r.giac.id, ergebnisse });
    }
    await mlLaden();
    return r;
  }
  async function zug(aktion) {
    const s = z(), gs = gsLesen(), a = aufgabe();
    if (aktion === 'nachfragen') return nachfragen();
    const ich = aktion === 'stelle' ? `Über Stelle ${s.stelle} sprechen` : aktion === 'nicht_verstanden' ? 'Ich verstehe den Hinweis nicht.'
      : aktion === 'neu' ? (s.text.trim() || 'Neue Fassung') : aktion === 'pruefen' ? (s.text.trim() || 'Meine Lösung') : (s.entwurf || '').trim();
    if ((aktion === 'frage' || aktion === 'widerspruch') && !ich) { s.fehler = 'Schreib zuerst etwas.'; neu(); return; }
    if ((aktion === 'neu' || aktion === 'pruefen') && !s.bilder.length && !s.text.trim()) { s.fehler = 'Füge zuerst ein Bild ein oder tippe deine Lösung.'; neu(); return; }
    const verlauf = gs?.verlauf || [];
    let richtig = false;
    verlauf.push({ von: 'ich', text: ich, bilder: (aktion === 'neu' || aktion === 'pruefen') ? s.bilder.length : 0 });
    s.fehler = null; s.laeuft = ['frage', 'nicht_verstanden', 'stelle'].includes(aktion) ? 'Die KI denkt nach …' : 'Die KI liest deine Lösung …';
    if (gs) gsSchreiben({ ...gs, verlauf });
    neu();
    try {
      // Ist das Gespräch auf dem Server abgelaufen (24 Stunden), startet eine neue Fassung ein neues
      let start = aktion === 'pruefen' || (aktion === 'neu' && gs?.abgelaufen);
      const daten = { serie: nr, aufgabe: a.id, teil: s.teil, text: aktion === 'neu' || aktion === 'pruefen' ? s.text : aktion === 'stelle' ? '' : s.entwurf, bilder: s.bilder, stelle: s.stelle };
      const r = await bisFertig(await rufe(start ? 'pruefen' : aktion, start ? daten : { ...daten, gespraech: gs.id }));
      verlauf.push({ von: 'ki', ...r.nachricht });
      richtig = r.nachricht?.art === 'richtig';
      gsSchreiben({ id: r.gespraech, verlauf, offen: r.offen ?? 0, zeit: Date.now(), art: r.art || gs?.art });
      s.bilder = []; s.text = ''; s.entwurf = ''; s.eingabe = null;
    } catch (err) {
      verlauf.pop();
      if (gs) gsSchreiben({ ...gs, verlauf, ...(err instanceof Abgelaufen ? { abgelaufen: true } : {}) });
      s.fehler = err.message;
      if (err instanceof Abgelaufen) s.eingabe = 'neu';
    }
    s.laeuft = null; neu();
    // „Deine Lösung ist richtig“ hakt die Aufgabe ab (Andreas 11.12.2026); erst jetzt, weil der Kurs danach neu zeichnet
    if (richtig && el.dataset.kurs) F.setzeTeil(el.dataset.kurs, el.dataset.lernweg, a.id, true);
  }

  // Nachfragen zum Kleinen Anstoß: eigener Verlauf im Gerät; Leitfragen, die gezeigt wurden, gehen mit
  async function nachfragen() {
    const s = z(), a = aufgabe(), ng = lesen(nKey(nr, a.id));
    const text = (s.entwurf || '').trim();
    if (!text && !s.bilder.length) { s.fehler = 'Schreib zuerst deine Frage.'; neu(); return; }
    const fest = daten.anstoesse?.[a.id], teil = festTeil(s);
    const leitfragen = fest && teil != null ? fest.teile[teil].slice(0, s.aBis?.[teil] || 1) : [];
    const verlauf = [...(ng?.verlauf || []), { von: 'ich', text: text || 'Zeichnung', bilder: s.bilder.length }];
    schreiben(nKey(nr, a.id), { ...(ng || {}), verlauf });
    s.fehler = null; s.laeuft = 'Die KI denkt nach …'; neu();
    try {
      const r = await bisFertig(await rufe('nachfragen', { serie: nr, aufgabe: a.id, teil: teil || '', text, bilder: s.bilder, leitfragen, ...(ng?.id ? { gespraech: ng.id } : {}) }));
      verlauf.push({ von: 'ki', ...r.nachricht });
      schreiben(nKey(nr, a.id), { id: r.gespraech, verlauf, zeit: Date.now() });
      s.entwurf = ''; s.bilder = [];
    } catch (err) {
      verlauf.pop();
      schreiben(nKey(nr, a.id), err instanceof Abgelaufen ? (verlauf.length ? { verlauf } : null) : { ...(ng || {}), verlauf });
      s.fehler = err instanceof Abgelaufen ? 'Das Gespräch war abgelaufen. Schick deine Frage noch einmal.' : err.message;
    }
    s.laeuft = null; neu();
  }

  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const s = z();
    if (b.dataset.lwAufgabe) { zustand.set(el.dataset.lernweg, { aufgabe: b.dataset.lwAufgabe, offen: s.offen, bilder: [], text: '', teil: '', rest: s.rest, auswertung: s.auswertung, alleAufgaben: s.alleAufgaben });
      const t = z(); if (t.offen === 'anstoss') { if (daten.anstoesse?.[t.aufgabe]) anstossGezeigt(t); else t.offen = null; }
      neu(); return; }
    if (b.dataset.lwOffen) {
      s.offen = s.offen === b.dataset.lwOffen ? null : b.dataset.lwOffen; s.fehler = null; s.kopiert = false;
      if (s.offen === 'anstoss') anstossGezeigt(s);
      if (s.offen === 'pruefen') G.starten(); // Giac schon laden
      if (s.offen === 'loesung' && A.angemeldet() && !gezaehlt.has(nr + aufgabe().id)) { gezaehlt.add(nr + aufgabe().id); melden('musterloesung', '', gsLesen()?.id); }
      if (s.offen === 'auswertung') ladeAuswertung(!!s.auswertung?.tests || s.auswertung == null, s.auswertung?.zeitraum);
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
    if (b.dataset.lwAteil != null) { s.aTeil = b.dataset.lwAteil; anstossGezeigt(s); neu(); return; }
    if (b.matches('[data-lw-noch]')) { const t = festTeil(s); s.aBis = { ...s.aBis, [t]: (s.aBis?.[t] || 1) + 1 }; anstossGezeigt(s); neu(); return; }
    if (b.dataset.lwDaumen) {
      s.daumen = { ...s.daumen, [b.dataset.k]: b.dataset.lwDaumen };
      if (A.angemeldet()) melden('hilfe', `anstoss-${b.dataset.lwDaumen}:${b.dataset.k}`, gsLesen()?.id);
      neu(); return;
    }
    if (b.matches('[data-lw-abhaken]')) { const k = el.dataset.kurs, a = aufgabe(); if (k) F.setzeTeil(k, el.dataset.lernweg, a.id, !F.teilErledigt(k, el.dataset.lernweg, a.id)); neu(); return; }
    if (b.dataset.lwLos === 'pruefen') { zug('pruefen'); return; }
    if (b.matches('[data-lw-nachfragen-auf]')) { s.nachfragenOffen = true; s.entwurf = ''; G.starten(); neu(); el.querySelector('[data-lw-entwurf]')?.focus(); return; }
    if (b.matches('[data-lw-nachfragen]')) { nachfragen(); return; }
    if (b.matches('[data-lw-nachfragen-neu]')) { schreiben(nKey(nr, aufgabe().id), null); s.nachfragenOffen = true; s.entwurf = ''; neu(); return; }
    if (b.dataset.lwStelle) { s.stelle = Number(b.dataset.lwStelle); zug('stelle'); return; }
    if (b.dataset.lwSenden) { zug(b.dataset.lwSenden); return; }
    if (b.matches('[data-lw-abbrechen]')) { s.eingabe = null; s.fehler = null; neu(); return; }
    if (b.dataset.lwZug) {
      const art = b.dataset.lwZug, gs = gsLesen();
      s.fehler = null;
      if (art === 'frage' || art === 'widerspruch' || art === 'neu') { s.eingabe = art; s.entwurf = ''; neu(); el.querySelector('[data-lw-entwurf]')?.focus(); return; }
      if (art === 'anstoss') {
        s.laeuft = 'Einen Moment …'; neu();
        try {
          const r = await rufe('anstoss', { gespraech: gs.id });
          gs.verlauf.push({ von: 'ki', ...r.nachricht }); gs.offen = r.offen; gsSchreiben(gs);
        } catch (err) { s.fehler = err.message; if (err instanceof Abgelaufen) { gs.abgelaufen = true; gsSchreiben(gs); s.eingabe = 'neu'; } }
        s.laeuft = null; neu(); return;
      }
      if (art === 'erledigt') {
        s.laeuft = 'Einen Moment …'; neu();
        let merksatz = '';
        try { merksatz = gs.abgelaufen ? '' : (await rufe('erledigt', { gespraech: gs.id })).merksatz || ''; } catch { /* Server löscht nach 24 Stunden ohnehin */ }
        s.abschluss = { merksatz, gespraech: gs.id };
        gsSchreiben(null);
        s.laeuft = null; neu(); return;
      }
    }
    if (b.matches('[data-lw-stein-merken]')) {
      const text = el.querySelector('[data-lw-stein-text]')?.value.trim();
      if (text) { schreiben(STEINE, [...lesen(STEINE, []), { serie: nr, aufgabe: aufgabe().id, text, tag: new Date().toISOString() }]); melden('stolperstein', '', s.abschluss.gespraech); }
      s.abschluss.notizFertig = true; neu(); return;
    }
    if (b.matches('[data-lw-stein-nein]')) { s.abschluss.notizFertig = true; neu(); return; }
    if (b.dataset.lwHilfe) { s.abschluss.hilfe = b.dataset.lwHilfe; melden('hilfe', b.dataset.lwHilfe, s.abschluss.gespraech); neu(); return; }
    if (b.matches('[data-lw-fertig]')) { s.abschluss = null; neu(); return; }
    if (b.dataset.lwStein) { schreiben(STEINE, lesen(STEINE, []).filter((x) => x.tag !== b.dataset.lwStein)); neu(); return; }
    if (b.matches('[data-lw-prompt]')) {
      const text = prompt(aufgabe(), daten);
      try { await navigator.clipboard.writeText(text); s.kopiert = true; } catch {
        const t = el.querySelector('[data-lw-prompttext]'); t?.select(); try { document.execCommand('copy'); s.kopiert = true; } catch { s.fehler = 'Kopieren ging nicht. Markiere den Text und kopiere ihn selbst.'; }
      }
      if (s.kopiert && A.angemeldet()) melden('prompt', '', gsLesen()?.id);
      neu(); return;
    }
    if (b.matches('[data-rm-auf]')) { s.rm = { offen: true }; neu(); el.querySelector('[data-rm-text]')?.focus(); return; }
    if (b.matches('[data-rm-zu]')) { s.rm = {}; neu(); return; }
    if (b.dataset.rmArt) { s.rm = { ...s.rm, art: b.dataset.rmArt, text: el.querySelector('[data-rm-text]')?.value ?? s.rm.text }; neu(); return; }
    if (b.matches('[data-rm-gut]') || b.matches('[data-rm-senden]')) {
      const gutTipp = b.matches('[data-rm-gut]'), a = aufgabe();
      const text = gutTipp ? 'gut' : `${s.rm?.art || 'sonst'}:${(el.querySelector('[data-rm-text]')?.value || '').trim().replace(/\s+/g, ' ').slice(0, 500)}`;
      if (!gutTipp && !(s.rm?.text || el.querySelector('[data-rm-text]')?.value || '').trim()) { s.rm = { ...s.rm, fehler: 'Schreib bitte kurz, was dir aufgefallen ist.' }; neu(); return; }
      s.rm = { ...s.rm, laeuft: true, fehler: null }; neu();
      try {
        await rufe('ereignis', { serie: nr, aufgabe: a.id, art: 'rueckmeldung', text });
        if (gutTipp) schreiben(RM_KEY, { ...lesen(RM_KEY, {}), [`${nr}-${a.id}`]: 1 });
        s.rm = { danke: gutTipp ? 'Danke für dein 👍!' : 'Danke! Deine Rückmeldung ist angekommen.' };
      } catch (err) { s.rm = gutTipp ? { danke: 'Hat nicht geklappt. Bitte gleich noch einmal.' } : { ...s.rm, laeuft: false, fehler: err.message }; }
      neu(); return;
    }
    if (b.matches('[data-lw-neu-laden]')) { ladeAuswertung(!!s.auswertung?.tests, s.auswertung?.zeitraum); return; }
    if (b.dataset.lwZeitraum) { ladeAuswertung(!!s.auswertung?.tests, b.dataset.lwZeitraum); return; }
  });
  async function ladeAuswertung(tests, zeitraum = 'gesamt') {
    const s = z();
    try { s.auswertung = await rufe('auswertung', { serie: nr, tests, zeitraum }); if (s.auswertung.anzahl.schueler === 0 && !tests && zeitraum !== 'heute') return ladeAuswertung(true, zeitraum); } catch (err) { s.fehler = err.message; }
    neu();
  }

  el.addEventListener('input', (e) => {
    if (e.target.matches('[data-lw-text]')) z().text = e.target.value;
    if (e.target.matches('[data-lw-entwurf]')) z().entwurf = e.target.value;
    if (e.target.matches('[data-rm-text]')) z().rm = { ...z().rm, text: e.target.value };
  });
  el.addEventListener('change', (e) => {
    if (e.target.matches('[data-lw-teil]')) z().teil = e.target.value;
    if (e.target.matches('[data-lw-datei]')) bilderDazu([...e.target.files]);
    if (e.target.matches('[data-lw-tests]')) ladeAuswertung(e.target.checked, z().auswertung?.zeitraum);
    if (e.target.matches('[data-lw-alle]')) { z().alleAufgaben = e.target.checked; neu(); }
  });
  // Einfügen (GoodNotes-Lasso, Screenshot) und Hineinziehen (Split View)
  // Safari auf dem iPad zeigt „Einsetzen“ nur in einem bearbeitbaren Feld (data-lw-feld). Bilder kommen je nach
  // Quelle als files, als items oder nur als eingefügtes <img>; alle drei Wege werden abgefangen.
  el.addEventListener('paste', (e) => {
    if (!e.target.closest?.('[data-lw-ablage]')) return;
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
