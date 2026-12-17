// Reiter „Klausurtraining“ (Andreas 11.12.2026): eigener Reiter neben Fahrplan und News, damit die Serien nicht noch mehr
// Knöpfe bekommen. Kacheln Probeklausuren / Übungstests / Abfragen; leere Kacheln zeigt die App nicht.
// Probeklausur: Aufgaben als PDF → auf Papier oder dem iPad schreiben → Lösung als PDF oder Fotos genau einmal abgeben →
// die KI korrigiert jede Aufgabe nach dem Bewertungsbogen (Serverfunktion „klausur“, Supabase Frankfurt; Giac rechnet im
// Gerät) → Rückmeldung mit BE, Notenpunkten (Abiturschlüssel), was gut war, Fehlerstellen mit Art, Übungsempfehlungen;
// als PDF zum Sichern. Danach Nachfragen wie im Mentorgespräch und „Das stimmt nicht“ (geht an die Lehrkraft).
// Die Korrektur läuft, solange diese Seite offen ist; beim nächsten Öffnen geht sie dort weiter, wo sie war.
// Seiten werden schon beim Hinzufügen hochgeladen (Entwurf auf dem Server), damit nichts verloren geht, wenn die App neu lädt.
import * as A from './anmeldung.js';
import * as G from '../rechenwerk/rechenwerk.js';
import { KLAUSUREN, ARTEN, frei, sichtbare, uebungen, nachTeilen, STARK_TEXT, KEINE_TEXT } from './klausuren.js';

const FUNKTION = 'https://mgkfxffktcemlwayqzbn.supabase.co/functions/v1/klausur';
const ORDNER = 'kurs/klausuren/';
const KANTE = 1600; // lange Seite eines Seitenbilds in Pixeln (wie bei „Lösung prüfen“)
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const zufallId = () => 's-' + Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');

// ---------------------------------------------------------------- Server
async function rufe(aktion, daten = {}) {
  let r;
  try {
    r = await fetch(FUNKTION, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ aktion, token: JSON.parse(localStorage.getItem('oberstufen-sitzung') || 'null')?.token, ...daten }),
    });
  } catch { throw Object.assign(new Error('Keine Verbindung. Prüfe das WLAN.'), { spaeter: 8 }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.fehler || `Fehler ${r.status}`), { status: r.status, spaeter: j.spaeter, antwort: j });
  return j;
}

// ---------------------------------------------------------------- Formeln ($…$) als MathML, wie in pruefen.js
let ml = null, mlVersprechen = null;
const mlLaden = () => (mlVersprechen ||= import('../formel/vendor/mathlive/mathlive.min.mjs').then((m) => (ml = m)).catch(() => null));
const ohneTex = (t) => t.replace(/\\mid/g, ' | ').replace(/\\cdot/g, '·').replace(/\\(?:ov|overrightarrow|vec)\{([^}]*)\}/g, '$1⃗').replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '');
// Makros der Musterlösung für MathLive übersetzen; \overrightarrow setzt MathLive leer, \vec mit gedehntem Pfeil wie im Formelfeld
function texFuerMl(t) {
  // Andreas 13.12.: Dezimalkomma bleibt Komma (MathLive macht aus {,} einen Punkt), Einheiten nach \, aufrecht,
  // und Befehle, denen die KI den Rückstrich verloren hat (z. B. „happrox“), wieder herstellen.
  t = t.replace(/\{,\}/g, '\\text{,}').replace(/(?<!\\[a-zA-Z]*)(approx|cdot|overrightarrow|sqrt|frac|infty|leq|geq|neq)/g, '\\$1')
    .replace(/\\,\s*([a-zA-Z]+)/g, '\\,\\text{$1}');
  let s = t.replace(/\\(?:ov|overrightarrow)\{/g, '\\vec{').replace(/\\vek\{([^{}]*)\}/g, '\\begin{pmatrix}$1\\end{pmatrix}');
  for (let i = s.indexOf('\\betrag'); i >= 0; i = s.indexOf('\\betrag')) { // \betrag[\big]{x} bzw. \betrag*{x} → \left|x\right|
    let j = i + 7;
    if (s[j] === '*') j++;
    if (s[j] === '[') j = s.indexOf(']', j) + 1;
    if (s[j] !== '{') { s = s.slice(0, i) + '|' + s.slice(j); continue; }
    let tiefe = 0, k = j;
    for (; k < s.length; k++) { if (s[k] === '\\') { k++; continue; } if (s[k] === '{') tiefe++; else if (s[k] === '}' && --tiefe === 0) break; }
    s = `${s.slice(0, i)}\\left|${s.slice(j + 1, k)}\\right|${s.slice(k + 1)}`;
  }
  return s;
}
const mathml = (latex) => ml.convertLatexToMathMl(latex).replace(/<mo>&#x20d7;<\/mo>/g, '<mo stretchy="true">→</mo>');
function setzen(text) {
  return String(text || '').split(/(\$[^$]+\$)/g).map((t) => {
    if (!/^\$[^$]+\$$/.test(t)) return esc(t);
    const latex = texFuerMl(t.slice(1, -1));
    try { return ml?.convertLatexToMathMl ? `<math>${mathml(latex)}</math>` : esc(ohneTex(latex)); } catch { return esc(ohneTex(latex)); }
  }).join('');
}

// ---------------------------------------------------------------- Giac im Gerät (wie in pruefen.js)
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

// ---------------------------------------------------------------- Seiten vorbereiten (PDF oder Fotos → JPEG)
let pdfjs = null;
async function pdfjsLaden() {
  if (!pdfjs) {
    pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  }
  return pdfjs;
}
function leinwandZuJpeg(c) {
  return new Promise((ok) => c.toBlob((b) => ok(b), 'image/jpeg', 0.85));
}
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
// Bild (Bitmap, Bild oder Leinwand) auf höchstens KANTE Pixel, optional gedreht (Vielfache von 90°), auf Weiß
async function alsSeite(quelle, drehung = 0) {
  const w = quelle.width, h = quelle.height;
  const f = Math.min(1, KANTE / Math.max(w, h));
  const quer = drehung % 180 !== 0;
  const c = document.createElement('canvas');
  c.width = Math.round((quer ? h : w) * f); c.height = Math.round((quer ? w : h) * f);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.translate(c.width / 2, c.height / 2); g.rotate((drehung * Math.PI) / 180);
  g.drawImage(quelle, (-w * f) / 2, (-h * f) / 2, w * f, h * f);
  return leinwandZuJpeg(c);
}
async function* seitenAus(datei) {
  if (datei.type === 'application/pdf' || /\.pdf$/i.test(datei.name)) {
    const lib = await pdfjsLaden();
    const doc = await lib.getDocument({ data: new Uint8Array(await datei.arrayBuffer()) }).promise;
    if (doc.numPages > 16) throw new Error(`Die PDF hat ${doc.numPages} Seiten. Höchstens 16 sind möglich.`);
    for (let i = 1; i <= doc.numPages; i++) {
      const seite = await doc.getPage(i);
      const v1 = seite.getViewport({ scale: 1 });
      const v = seite.getViewport({ scale: Math.min(3, KANTE / Math.max(v1.width, v1.height)) });
      const c = document.createElement('canvas');
      c.width = Math.round(v.width); c.height = Math.round(v.height);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      await seite.render({ canvasContext: g, viewport: v }).promise;
      yield c;
      seite.cleanup();
    }
    await doc.destroy();
  } else {
    yield await bildOeffnen(datei);
  }
}
const blobZuBase64 = (b) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(b); });

// ---------------------------------------------------------------- Zustand je Klausur
const zustand = new Map();
function z(kennung) {
  if (!zustand.has(kennung)) zustand.set(kennung, { daten: null, info: null, seiten: [], laeuft: false, meldung: '', fehler: '', gespraeche: {}, korrektur: '' });
  return zustand.get(kennung);
}
async function datenLaden(k) {
  const s = z(k.kennung);
  if (!s.daten) {
    const r = await fetch(`${ORDNER}${k.kennung}.json`, { cache: 'no-cache' });
    if (!r.ok) throw new Error('Die Klausur ließ sich nicht laden.');
    s.daten = await r.json();
  }
  return s.daten;
}

// ---------------------------------------------------------------- Ansichten
let panel = null, aktiv = null; // aktiv: Kennung der geöffneten Klausur
const params = () => new URLSearchParams(location.hash.split('?')[1] || '');

function zeichne() {
  if (!panel) return;
  const p = params();
  const k = KLAUSUREN.find((x) => x.kennung === p.get('k') && frei(x));
  aktiv = k?.kennung || null;
  if (k) return klausurSeite(k);
  const art = p.get('art');
  if (art && ARTEN[art]) return liste(art);
  return start();
}

function start() {
  const da = sichtbare();
  const arten = Object.keys(ARTEN).filter((a) => da.some((k) => k.art === a));
  panel.innerHTML = `<div class="m-news"><section class="m-news-tag">
    <p class="m-kt-einl">Zwei Arten zu lernen: In den Serien übst du. Hier trainierst du für die Klausur.</p>
    ${arten.length ? `<div class="m-kt-kacheln">${arten.map((a) => `<a class="m-kt-kachel" href="#klausurtraining?art=${a}">
      <b>${esc(ARTEN[a].titel)}</b><span>${esc(ARTEN[a].text)}</span><small>${da.filter((k) => k.art === a).length} verfügbar</small></a>`).join('')}</div>`
      : '<p class="m-lw-info">Die erste Probeklausur erscheint am Di 15.12. um 7:30 Uhr.</p>'}
  </section></div>`;
}

function liste(art) {
  const da = sichtbare().filter((k) => k.art === art);
  panel.innerHTML = `<div class="m-news"><section class="m-news-tag">
    <p><a href="#klausurtraining">← Klausurtraining</a></p>
    <div class="m-news-kopf"><h2>${esc(ARTEN[art].titel)}</h2></div>
    ${da.map((k) => `<a class="m-kt-eintrag" href="#klausurtraining?k=${k.kennung}"><b>${esc(k.titel)}</b>
      <span>${esc(k.serien)} · ${esc(new Date(`${k.datum}T12:00`).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }))}${Date.now() < Date.parse(k.frei_ab) ? ' · 🧪 noch nicht freigeschaltet' : ''}</span></a>`).join('')}
  </section></div>`;
}

async function klausurSeite(k) {
  const s = z(k.kennung);
  if (!A.angemeldet()) {
    panel.innerHTML = `<div class="m-news"><section class="m-news-tag"><p><a href="#klausurtraining?art=${k.art}">← zurück</a></p>
      <h2>${esc(k.titel)}</h2><p>Melde dich oben rechts mit IServ an. Dann kannst du die Klausur abgeben und bekommst deine Rückmeldung.</p>
      <p>${dateiKnopf(`${ORDNER}${k.kennung}/aufgaben.pdf`, `${k.titel}.pdf`, '📄 Klausur (PDF)', 'm-knopf hell')}</p></section></div>`;
    return;
  }
  if (!s.info) {
    panel.innerHTML = '<p class="m-lw-info">Einen Moment …</p>';
    try {
      await Promise.all([datenLaden(k), mlLaden(), infoLaden(k)]);
    } catch (e) {
      panel.innerHTML = `<p class="m-lw-fehler">${esc(e.message)}</p><button class="m-knopf hell" data-kt="neu">Noch einmal versuchen</button>`;
      return;
    }
  }
  if (aktiv !== k.kennung) return;
  panel.innerHTML = seiteHtml(k, s);
  if (s.info?.zustand === 'korrektur' && !s.laeuft) korrekturStarten(k);
}

async function infoLaden(k) {
  const s = z(k.kennung);
  s.info = await rufe('info', { kennung: k.kennung, anlegen: false });
  if (s.info.zustand === 'entwurf' && s.info.seiten?.length && !s.seiten.length) {
    // nach dem Neuladen: Entwurfsseiten vom Server zeigen
    const { seiten } = await rufe('seiten', { kennung: k.kennung });
    s.seiten = s.info.seiten.map((x) => ({ id: x.id, hash: x.hash, url: seiten.find((y) => y.id === x.id)?.url || '', drehung: 0 }));
  }
  s.ergebnis = s.info.ergebnis;
}

function seiteHtml(k, s) {
  const d = s.daten, info = s.info || {};
  const abgegeben = info.zustand === 'korrektur' || info.zustand === 'fertig';
  const kopf = `<p><a href="#klausurtraining?art=${k.art}">← ${esc(ARTEN[k.art].titel)}</a></p>
    <div class="m-news-kopf"><h2>${esc(k.titel)}</h2></div>
    <p class="m-kt-meta">${esc(k.serien)} · ${esc(k.dauer)} · ${d.be} BE<br>${esc(k.teile)}</p>`;
  const schritt1 = `<section class="m-kt-schritt"><h3>1 Schreiben</h3>
    <p>Du entscheidest selbst, wie echt: Ganz echt heißt ${esc(k.dauer)}, Teil A ohne, Teil B mit Hilfsmitteln, und erst danach in die Musterlösung schauen.</p>
    <p>${dateiKnopf(`${ORDNER}${d.pdf.aufgaben}`, `${k.titel}.pdf`, '📄 Klausur (PDF)', 'm-knopf')}</p>
    <p class="m-lw-info klein">Auf Papier schreiben und abfotografieren oder digital: Tippe auf „Klausur (PDF)“ und wähle „In GoodNotes öffnen“ (oder „In Dateien sichern“). Für Aufgabe 1 b) brauchst du die Abbildung.</p></section>`;
  let schritt2;
  if (!abgegeben) {
    schritt2 = `<section class="m-kt-schritt"><h3>2 Abgeben (nur einmal)</h3>
      <p>Füge deine Lösung als PDF (z. B. Export aus GoodNotes) oder als Fotos hinzu. Prüfe dann Reihenfolge und Drehung jeder Seite.</p>
      <label class="m-knopf hell m-kt-datei">➕ PDF oder Fotos hinzufügen<input type="file" accept="application/pdf,image/*" multiple data-kt="dateien" hidden></label>
      ${s.korrektur ? `<p class="m-lw-info">${esc(s.korrektur)}</p>` : ''}
      <div class="m-kt-seiten">${s.seiten.map((x, i) => `<figure class="m-kt-seite${x.hochgeladen === false ? ' laedt' : ''}">
        ${x.url ? `<img src="${esc(x.url)}" alt="Seite ${i + 1}">` : '<div class="m-kt-platz">…</div>'}
        <figcaption>Seite ${i + 1}${x.hochgeladen === false ? ' · lädt …' : x.fehler ? ' · ⚠︎ nicht gespeichert' : ''}</figcaption>
        <div class="m-kt-seitenknoepfe">
          <button type="button" data-kt="hoch" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="nach vorn">↑</button>
          <button type="button" data-kt="runter" data-i="${i}" ${i === s.seiten.length - 1 ? 'disabled' : ''} aria-label="nach hinten">↓</button>
          <button type="button" data-kt="drehen" data-i="${i}" aria-label="drehen">⟳</button>
          <button type="button" data-kt="weg" data-i="${i}" aria-label="entfernen">✕</button></div></figure>`).join('')}</div>
      ${s.fehler ? `<p class="m-lw-fehler">${esc(s.fehler)}</p>` : ''}
      ${s.seiten.length ? `<p><button type="button" class="m-knopf" data-kt="abgeben" ${s.laeuft || s.seiten.some((x) => x.hochgeladen === false || x.fehler) ? 'disabled' : ''}>Endgültig abgeben (${s.seiten.length} ${s.seiten.length === 1 ? 'Seite' : 'Seiten'})</button></p>
        <p class="m-lw-info klein">Du kannst nur einmal abgeben. Danach korrigiert die KI deine Lösung (etwa 3 bis 5 Minuten).</p>` : ''}
    </section>`;
  } else {
    schritt2 = `<section class="m-kt-schritt erledigt"><h3>2 Abgegeben ✓</h3>
      <p>Am ${esc(new Date(info.abgegeben).toLocaleString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }))} Uhr, ${info.seiten?.length || ''} Seiten.
      ${info.bilder_geloescht ? 'Die Seitenbilder sind inzwischen gelöscht.' : `Die Seitenbilder werden am ${esc(new Date(info.bilder_bis).toLocaleDateString('de-DE'))} gelöscht.`}</p></section>`;
  }
  const schritt3 = `<section class="m-kt-schritt"><h3>3 Rückmeldung</h3>${abgegeben ? rueckmeldungHtml(k, s) : '<p class="m-lw-info">Erscheint nach der Abgabe.</p>'}
    <p>${dateiKnopf(`${ORDNER}${d.pdf.musterloesung}`, `${k.titel} – Musterlösung.pdf`, '📗 Musterlösung mit Bewertungsbogen (PDF)', 'm-knopf hell')}</p></section>`;
  const test = A.vorab() && (info.zustand !== 'keine') ? `<p class="m-lw-info klein">🧪 Testphase: <button type="button" class="m-knopf hell" data-kt="zuruecksetzen">Meine Abgabe löschen und neu anfangen</button> (nur Lehrkraft und Tester)</p>` : '';
  const lehrer = A.rolle() === 'lehrer' ? `<section class="m-kt-schritt lehrer"><h3>Lehrkraft: Abgaben</h3><div data-kt-lehrer>${s.lehrer || '<button type="button" class="m-knopf hell" data-kt="lehrer">Abgaben anzeigen</button>'}</div></section>` : '';
  return `<div class="m-news"><section class="m-news-tag m-kt">${kopf}${schritt1}${schritt2}${schritt3}${test}${lehrer}
    <p class="m-lw-info klein">Datenschutz: Deine Seiten werden auf dem Server der App in Frankfurt gespeichert und nach 14 Tagen gelöscht. Zur Korrektur gehen sie ohne Namen an die KI (Anthropic); dort werden sie bis zu 30 Tage gespeichert und nicht zum Training verwendet. Ergebnis und Rückmeldung bleiben bis zum Schuljahresende.</p>
  </section></div>`;
}

// ---------------------------------------------------------------- Rückmeldung
const URTEIL = { erreicht: ['✓', 'erreicht'], nicht_erreicht: ['✗', 'nicht erreicht'], unklar: ['?', 'offen'] };
function npText(e) {
  if (e.notenpunkte == null) return '';
  return e.notenpunkte_bis != null && e.notenpunkte_bis !== e.notenpunkte ? `${e.notenpunkte} bis ${e.notenpunkte_bis} Notenpunkte` : `${e.notenpunkte} ${e.notenpunkte === 1 ? 'Notenpunkt' : 'Notenpunkte'}`;
}
function rueckmeldungHtml(k, s) {
  const e = s.ergebnis;
  const d = s.daten;
  if (!e || !e.fertig) {
    const fertig = e ? e.aufgaben.filter((x) => x.fertig).length : 0;
    return `<div class="m-kt-lauf"><p><b>Die KI korrigiert deine Klausur …</b> ${fertig} von ${d.aufgaben.length} Aufgaben fertig.</p>
      <progress max="${d.aufgaben.length}" value="${fertig}"></progress>
      <p class="m-lw-info klein">${esc(s.korrektur || 'Lass diese Seite offen. Wenn du sie schließt, geht es beim nächsten Öffnen weiter.')}</p>
      ${s.fehler ? `<p class="m-lw-fehler">${esc(s.fehler)}</p><button type="button" class="m-knopf hell" data-kt="weiter">Weiter korrigieren</button>` : ''}</div>`;
  }
  const offenText = e.offen ? `<p class="m-lw-info">Bei ${e.offen} BE war sich die KI nicht sicher (mit ? markiert). Deine Lehrkraft schaut sie sich an. Bis dahin zählen sie nicht.</p>` : '';
  const kopf = `<div class="m-kt-summe"><b>${e.sicher}${e.offen ? ` bis ${e.sicher + e.offen}` : ''} von ${e.gesamt} BE</b><span>${npText(e)}</span></div>${offenText}
    <p><button type="button" class="m-knopf" data-kt="pdf">⬇︎ Meine Rückmeldung (PDF)</button></p>
    <p class="m-lw-info klein">Die KI korrigiert in der Testphase. Wenn dir eine Bewertung falsch vorkommt, tippe bei der Aufgabe auf „Das stimmt nicht“. Deine Lehrkraft prüft das.</p>`;
  const aufg = e.aufgaben.map((a) => {
    const teile = Object.entries(a.teile).map(([t, w]) => `<span class="m-kt-teil${w.erreicht === w.moeglich ? ' voll' : ''}">${esc(t)} ${w.erreicht}${w.offen ? `(+${w.offen}?)` : ''}/${w.moeglich}</span>`).join('');
    const stelleLi = (x, mitTeil) => `<li><span class="m-kt-art">${esc(x.art)}</span> ${mitTeil && x.teil ? `<b>${esc(x.teil)}</b> ` : ''}${x.zitat ? `„${setzen(x.zitat)}“ ` : ''}${x.seite ? `<small>(Seite ${x.seite})</small> ` : ''}<br>${setzen(x.hinweis)}</li>`;
    const kriteriumLi = (c) => `<li class="u-${c.urteil}"><span class="m-kt-urteil" title="${URTEIL[c.urteil][1]}">${URTEIL[c.urteil][0]}</span>
      <span><b>${esc(c.kennung)}</b> ${setzen(c.text)}${c.begruendung ? `<br><small>${setzen(c.begruendung)}${c.folgefehler_aus ? ` (Folgefehler aus ${esc(c.folgefehler_aus)} berücksichtigt)` : ''}</small>` : ''}</span></li>`;
    // Je Teilaufgabe: Kopf mit BE, dann Bewertungspunkte, dann Fehlerstellen (Max' Feedback 17.12.2026)
    const { gruppen, uebrig } = nachTeilen(a);
    const bloecke = gruppen.map((g) => `<div class="m-kt-tblock">
      ${g.name ? `<p class="m-kt-tkopf">${g.name ? `<b>${esc(g.name)}</b> ` : ''}${g.w ? `<span class="m-kt-teil${g.w.erreicht === g.w.moeglich ? ' voll' : ''}">${g.w.erreicht}${g.w.offen ? ` (+${g.w.offen}?)` : ''} von ${g.w.moeglich} BE</span>` : ''}</p>` : ''}
      ${g.kriterien.length ? `<ul class="m-kt-kriterien">${g.kriterien.map(kriteriumLi).join('')}</ul>` : ''}
      ${g.stellen.length ? `<p class="m-kt-unter">Fehlerstellen</p><ul class="m-kt-stellen">${g.stellen.map((x) => stelleLi(x, false)).join('')}</ul>` : ''}
    </div>`).join('');
    const g = s.gespraeche[a.id];
    return `<details class="m-kt-aufgabe" ${s.offenAufgabe === a.id ? 'open' : ''} data-kt-aufgabe="${esc(a.id)}"><summary><b>Aufgabe ${esc(a.id)}</b> <span>${a.erreicht}${a.offen ? ` (+${a.offen}?)` : ''} von ${a.be} BE</span></summary>
      <div class="m-kt-teile">${teile}</div>
      ${a.fund && a.fund !== 'gefunden' ? `<p class="m-lw-info">${a.fund === 'nicht_gefunden' ? 'Zu dieser Aufgabe hat die KI auf deinen Seiten nichts gefunden.' : 'Die KI war nicht sicher, welche Stellen zu dieser Aufgabe gehören.'}</p>` : ''}
      ${a.gut ? `<p class="m-kt-gut"><b>Gut:</b> ${setzen(a.gut)}</p>` : ''}
      ${bloecke}
      ${uebrig.length ? `<div class="m-kt-tblock"><p class="m-kt-tkopf"><b>${gruppen.length > 1 ? 'Mehrere Teilaufgaben' : 'Weitere Fehlerstellen'}</b></p><ul class="m-kt-stellen">${uebrig.map((x) => stelleLi(x, true)).join('')}</ul></div>` : ''}
      ${(a.schreibweise || []).length ? `<p><b>Schreibweise</b></p><ul class="m-kt-stellen">${a.schreibweise.map((x) => `<li>„${setzen(x.zitat)}“: ${setzen(x.hinweis)}</li>`).join('')}</ul>` : ''}
      <div class="m-kt-knoepfe"><button type="button" class="m-knopf hell" data-kt="sprechen" data-a="${esc(a.id)}">💬 Darüber sprechen</button>
        <button type="button" class="m-knopf hell" data-kt="melden" data-a="${esc(a.id)}">⚑ Das stimmt nicht</button></div>
      ${g ? gespraechHtml(a.id, g) : ''}
    </details>`;
  }).join('');
  const { stark, liste: ueben } = uebungen(k, e);
  const uebenHtml = stark ? `<div class="m-kt-ueben"><p class="m-kt-gut">${esc(STARK_TEXT)}</p></div>`
    : ueben.length ? `<div class="m-kt-ueben"><p><b>Das kannst du üben</b></p><ul>${ueben.map(([schritt, text, t]) =>
    `<li><a href="#kurs?k=${esc(k.thema)}&s=${esc(schritt)}">${esc(text)}</a> <small>(zu ${esc(t)})</small></li>`).join('')}</ul></div>`
    : `<div class="m-kt-ueben"><p>${esc(KEINE_TEXT)}</p></div>`;
  return kopf + aufg + uebenHtml;
}

function gespraechHtml(aufgabe, g) {
  if (g.art === 'melden') {
    return `<div class="m-kt-gespraech">${g.gesendet ? '<p class="m-kt-gut">Danke. Deine Lehrkraft prüft die Bewertung.</p>' : `
      <p>Was stimmt nicht? Nenne die Kennung (z. B. 2b-1) oder die Stelle.</p>
      <textarea data-kt-text="${esc(aufgabe)}" rows="3" maxlength="1000" placeholder="z. B. 3-5: Ich habe 50 heraus, das steht auf Seite 2."></textarea>
      <p><button type="button" class="m-knopf" data-kt="melden_senden" data-a="${esc(aufgabe)}">Senden</button></p>`}</div>`;
  }
  return `<div class="m-kt-gespraech">${(g.verlauf || []).map((m) => `<p class="${m.wer === 'ich' ? 'ich' : 'ki'}">${m.wer === 'ich' ? esc(m.text) : setzen(m.text)}</p>`).join('')}
    ${g.laeuft ? '<p class="m-lw-info">… denkt nach</p>' : ''}${g.fehler ? `<p class="m-lw-fehler">${esc(g.fehler)}</p>` : ''}
    <textarea data-kt-text="${esc(aufgabe)}" rows="2" maxlength="1000" placeholder="Deine Frage zu Aufgabe ${esc(aufgabe)}"></textarea>
    <p><button type="button" class="m-knopf" data-kt="frage" data-a="${esc(aufgabe)}" ${g.laeuft ? 'disabled' : ''}>Fragen</button></p></div>`;
}

// ---------------------------------------------------------------- Seiten hinzufügen, ordnen, hochladen
async function seiteHochladen(k, x) {
  const s = z(k.kennung);
  x.hochgeladen = false; x.fehler = false;
  try {
    const r = await rufe('seite', { kennung: k.kennung, seite: x.id, daten: await blobZuBase64(x.blob) });
    x.hash = r.hash; x.hochgeladen = true;
  } catch (e) {
    x.hochgeladen = true; x.fehler = true; s.fehler = e.message;
  }
  neuZeichnen(k);
}
async function dateienHinzu(k, dateien) {
  const s = z(k.kennung);
  s.fehler = '';
  for (const datei of dateien) {
    try {
      for await (const quelle of seitenAus(datei)) {
        if (s.seiten.length >= 16) throw new Error('Höchstens 16 Seiten.');
        const blob = await alsSeite(quelle);
        const x = { id: zufallId(), blob, quelle, drehung: 0, url: URL.createObjectURL(blob), hochgeladen: false };
        s.seiten.push(x);
        neuZeichnen(k);
        await seiteHochladen(k, x);
      }
    } catch (e) { s.fehler = `${datei.name}: ${e.message}`; }
  }
  neuZeichnen(k);
}
async function drehen(k, i) {
  const s = z(k.kennung), x = s.seiten[i];
  if (!x || x.hochgeladen === false) return;
  if (!x.quelle) { // nach dem Neuladen: Bild vom Server holen (es ist schon so gedreht, wie es gespeichert ist)
    try { x.quelle = await bildOeffnen(await (await fetch(x.url)).blob()); } catch { s.fehler = 'Drehen geht gerade nicht. Entferne die Seite und füge sie neu hinzu.'; return neuZeichnen(k); }
  }
  x.drehung = ((x.drehung || 0) + 90) % 360;
  x.blob = await alsSeite(x.quelle, x.drehung);
  if (x.url?.startsWith('blob:')) URL.revokeObjectURL(x.url);
  x.url = URL.createObjectURL(x.blob);
  neuZeichnen(k);
  await seiteHochladen(k, x);
}

async function abgeben(k) {
  const s = z(k.kennung);
  if (!confirm(`Jetzt endgültig abgeben? ${s.seiten.length} ${s.seiten.length === 1 ? 'Seite' : 'Seiten'} in dieser Reihenfolge. Danach lässt sich nichts mehr ändern.`)) return;
  s.laeuft = true; s.fehler = ''; neuZeichnen(k);
  try {
    const hashes = Object.fromEntries(s.seiten.map((x) => [x.id, x.hash]));
    const r = await rufe('abgeben', { kennung: k.kennung, reihenfolge: s.seiten.map((x) => x.id), hashes });
    s.info = { ...s.info, ...r };
    s.seiten.forEach((x) => x.url?.startsWith('blob:') && URL.revokeObjectURL(x.url));
    s.seiten = [];
    s.laeuft = false;
    s.ergebnis = null;
    neuZeichnen(k);
    korrekturStarten(k);
  } catch (e) {
    s.laeuft = false; s.fehler = e.message;
    neuZeichnen(k);
  }
}

// ---------------------------------------------------------------- Korrektur (läuft, solange die Seite offen ist)
async function korrekturStarten(k) {
  const s = z(k.kennung);
  if (s.laeuft) return;
  s.laeuft = true; s.fehler = '';
  G.starten?.();
  try {
    for (const a of s.daten.aufgaben) {
      if (s.info.aufgaben?.find((x) => x.id === a.id)?.zustand === 'fertig') continue;
      s.korrektur = `Aufgabe ${a.id} wird korrigiert …`;
      neuZeichnen(k);
      await eineAufgabe(k, a.id);
      await ergebnisLaden(k);
      neuZeichnen(k);
    }
    s.korrektur = '';
  } catch (e) {
    s.fehler = e.message || 'Die Korrektur ist hängen geblieben.';
  }
  s.laeuft = false;
  await ergebnisLaden(k).catch(() => {});
  neuZeichnen(k);
}
async function ergebnisLaden(k) {
  const s = z(k.kennung);
  const r = await rufe('info', { kennung: k.kennung });
  s.info = r; s.ergebnis = r.ergebnis;
}
async function eineAufgabe(k, aufgabe) {
  const s = z(k.kennung);
  let r = null, wiederholt = 0;
  const frage = async (aktion, daten) => {
    for (let versuch = 0; ; versuch++) {
      try { return await rufe(aktion, { kennung: k.kennung, aufgabe, ...daten }); } catch (e) {
        if (!e.spaeter || versuch >= 8) throw e;
        s.korrektur = `${e.message} Es geht in ${e.spaeter} Sekunden weiter.`; neuZeichnen(k);
        await warte(e.spaeter * 1000);
      }
    }
  };
  r = await frage('korrigieren');
  for (let schritt = 0; schritt < 80; schritt++) {
    if (r.zustand === 'fertig') return;
    if (r.zustand === 'giac') {
      s.korrektur = `Aufgabe ${aufgabe}: Die KI rechnet nach …`; neuZeichnen(k);
      const ergebnisse = await rechne(r.giac.befehle);
      r = await frage('giac', { id: r.giac.id, ergebnisse });
      continue;
    }
    if (r.zustand === 'wiederholbar' && ++wiederholt > 4) throw new Error(`Aufgabe ${aufgabe} ließ sich gerade nicht korrigieren. Versuch es später noch einmal.`);
    s.korrektur = r.zustand === 'warteschlange' ? 'Gerade korrigieren viele gleichzeitig. Du bist gleich dran …'
      : r.zustand === 'zweiter_durchgang' ? `Aufgabe ${aufgabe}: Die KI schaut sich einige Stellen noch einmal genau an …`
        : `Aufgabe ${aufgabe} wird korrigiert …`;
    neuZeichnen(k);
    await warte((r.spaeter ?? 5) * 1000);
    r = await frage('korrigieren');
  }
  throw new Error(`Aufgabe ${aufgabe} dauert ungewöhnlich lange.`);
}

// ---------------------------------------------------------------- Nachfragen und Melden
async function fragen(k, aufgabe, text) {
  const s = z(k.kennung), g = s.gespraeche[aufgabe];
  g.verlauf.push({ wer: 'ich', text }); g.laeuft = true; g.fehler = ''; neuZeichnen(k);
  try {
    let r = await rufe('nachfragen', { kennung: k.kennung, aufgabe, gespraech: g.id, bezug: `Aufgabe ${aufgabe}`, text });
    g.id = r.gespraech;
    for (let i = 0; r.giac && i < 6; i++) r = await rufe('nachfragen_giac', { kennung: k.kennung, gespraech: g.id, id: r.giac.id, ergebnisse: await rechne(r.giac.befehle) });
    g.verlauf.push({ wer: 'ki', text: r.text || '…' });
  } catch (e) {
    g.fehler = e.status === 410 ? 'Das Gespräch ist abgelaufen. Stell deine Frage noch einmal.' : e.message;
    if (e.status === 410) g.id = null;
  }
  g.laeuft = false; neuZeichnen(k);
}
async function meldenSenden(k, aufgabe, text) {
  const g = z(k.kennung).gespraeche[aufgabe];
  try { await rufe('melden', { kennung: k.kennung, aufgabe, bezug: aufgabe, text }); g.gesendet = true; } catch (e) { alert(e.message); }
  neuZeichnen(k);
}

// ---------------------------------------------------------------- Lehrkraft
async function lehrerLaden(k) {
  const s = z(k.kennung);
  try {
    const r = await rufe('lehrer_liste', { kennung: k.kennung });
    s.lehrer = `<p>${r.liste.filter((x) => x.zustand !== 'entwurf').length} abgegeben, ${r.liste.filter((x) => x.zustand === 'entwurf').length} im Entwurf.
      <button type="button" class="m-knopf hell" data-kt="lehrer">Neu laden</button></p>
      <table class="m-kt-tabelle"><thead><tr><th>Name</th><th>Stand</th>${s.daten.aufgaben.map((a) => `<th>A${esc(a.id)}</th>`).join('')}<th>BE</th><th>NP</th><th>⚑</th></tr></thead><tbody>
      ${r.liste.map((x) => `<tr><td><a href="#" data-kt="lehrer_abgabe" data-id="${esc(x.id)}">${esc(x.name || '–')}</a>${x.rolle !== 'schueler' ? ' 🧪' : ''}</td><td>${esc(x.zustand)}</td>
        ${s.daten.aufgaben.map((a) => { const y = x.aufgaben.find((q) => q.id === a.id); return `<td>${y?.erreicht ?? '–'}${y?.offen ? `+${y.offen}?` : ''}</td>`; }).join('')}
        <td>${x.sicher ?? '–'}${x.offen ? `+${x.offen}?` : ''}</td><td>${x.notenpunkte ?? '–'}${x.notenpunkte_bis != null && x.notenpunkte_bis !== x.notenpunkte ? `–${x.notenpunkte_bis}` : ''}</td><td>${x.meldungen || ''}</td></tr>`).join('')}
      </tbody></table><div data-kt-detail></div>`;
  } catch (e) { s.lehrer = `<p class="m-lw-fehler">${esc(e.message)}</p><button type="button" class="m-knopf hell" data-kt="lehrer">Noch einmal</button>`; }
  neuZeichnen(k);
}
async function lehrerAbgabe(k, id) {
  const ziel = panel.querySelector('[data-kt-detail]');
  ziel.innerHTML = '<p class="m-lw-info">Lädt …</p>';
  try {
    const r = await rufe('lehrer_abgabe', { kennung: k.kennung, abgabe: id });
    ziel.innerHTML = `<h4>Abgabe</h4>
      <p>${r.seiten.map((x, i) => `<a class="m-blatt-link" href="${esc(x.url)}" target="_blank" rel="noopener">Seite ${i + 1}</a>`).join(' · ') || 'Seitenbilder gelöscht'}</p>
      ${r.meldungen.length ? `<p><b>Meldungen</b></p><ul>${r.meldungen.map((m) => `<li>Aufgabe ${esc(m.aufgabe)}: ${esc(m.text)}</li>`).join('')}</ul>` : ''}
      ${r.ergebnis ? r.ergebnis.aufgaben.map((a) => `<details><summary>Aufgabe ${esc(a.id)}: ${a.erreicht ?? '–'}${a.offen ? `+${a.offen}?` : ''}/${a.be}</summary>
        <ul>${(a.kriterien || []).map((c) => `<li>${URTEIL[c.urteil][0]} <b>${esc(c.kennung)}</b> ${setzen(c.text)} <small>S. ${c.seite}: „${setzen(c.zitat)}“ – ${setzen(c.begruendung)}</small></li>`).join('')}</ul>
        ${(a.stellen || []).length ? `<ul>${a.stellen.map((x) => `<li>[${esc(x.art)}] ${esc(x.teil)}: ${setzen(x.hinweis)}</li>`).join('')}</ul>` : ''}</details>`).join('') : ''}
      ${r.technik.some((t) => t.fehler) ? `<p class="m-lw-info klein">Technik: ${r.technik.filter((t) => t.fehler).map((t) => `A${esc(t.aufgabe)} ${esc(t.zustand)}: ${esc(t.fehler)}`).join('; ')}</p>` : ''}`;
  } catch (e) { ziel.innerHTML = `<p class="m-lw-fehler">${esc(e.message)}</p>`; }
}

// ---------------------------------------------------------------- Zeichnen und Ereignisse
function neuZeichnen(k) {
  if (!panel || aktiv !== k.kennung) return;
  // offene Kästen und Eingaben behalten
  const offen = [...panel.querySelectorAll('details[open][data-kt-aufgabe]')].map((d) => d.dataset.ktAufgabe);
  const texte = Object.fromEntries([...panel.querySelectorAll('textarea[data-kt-text]')].map((t) => [t.dataset.ktText, t.value]));
  const raster = [...panel.querySelectorAll('details[data-kt-aufgabe] .m-kt-raster[open]')].map((d) => d.closest('[data-kt-aufgabe]').dataset.ktAufgabe);
  const y = window.scrollY;
  panel.innerHTML = seiteHtml(k, z(k.kennung));
  offen.forEach((id) => panel.querySelector(`details[data-kt-aufgabe="${CSS.escape(id)}"]`)?.setAttribute('open', ''));
  raster.forEach((id) => panel.querySelector(`details[data-kt-aufgabe="${CSS.escape(id)}"] .m-kt-raster`)?.setAttribute('open', ''));
  Object.entries(texte).forEach(([id, v]) => { const t = panel.querySelector(`textarea[data-kt-text="${CSS.escape(id)}"]`); if (t && !t.value) t.value = v; });
  window.scrollTo(0, y);
}

// PDFs der Klausur (Andreas 13.12.): nicht im App-Fenster öffnen (vom Home-Bildschirm aus gibt es dann keinen Weg zurück),
// sondern über „Teilen“ sichern, z. B. „In GoodNotes öffnen“ oder „In Dateien sichern“. Vorab geladen, damit das
// Teilen-Fenster direkt auf den Tipp hin aufgeht (iPadOS verlangt das).
const dateien = new Map();
function vorladen(url, name) {
  if (!dateien.has(url)) dateien.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.blob(); })
    .then((b) => new File([b], name, { type: 'application/pdf' })).catch((err) => { dateien.delete(url); throw err; }));
  return dateien.get(url);
}
function dateiKnopf(url, name, text, klasse) {
  vorladen(url, name).catch(() => {});
  return `<button type="button" class="${klasse}" data-kt="datei" data-url="${esc(url)}" data-name="${esc(name)}">${esc(text)}</button>`;
}
async function dateiSichern(b) {
  const alt = b.textContent; b.disabled = true;
  try {
    const datei = await vorladen(b.dataset.url, b.dataset.name);
    if (navigator.canShare?.({ files: [datei] })) {
      try { await navigator.share({ files: [datei] }); return; } catch (err) { if (err?.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = datei.name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } catch (err) { alert(`Das PDF ließ sich nicht laden: ${err.message}`); } finally { b.disabled = false; b.textContent = alt; }
}

async function klick(e) {
  const b = e.target.closest('[data-kt]');
  if (!b) return;
  if (b.dataset.kt === 'datei') return dateiSichern(b);
  const k = KLAUSUREN.find((x) => x.kennung === aktiv);
  if (b.dataset.kt === 'neu') { if (k) { z(k.kennung).info = null; zeichne(); } return; }
  if (!k) return;
  const s = z(k.kennung), i = Number(b.dataset.i), a = b.dataset.a;
  switch (b.dataset.kt) {
    case 'hoch': [s.seiten[i - 1], s.seiten[i]] = [s.seiten[i], s.seiten[i - 1]]; return neuZeichnen(k);
    case 'runter': [s.seiten[i + 1], s.seiten[i]] = [s.seiten[i], s.seiten[i + 1]]; return neuZeichnen(k);
    case 'drehen': return drehen(k, i);
    case 'weg': {
      const [x] = s.seiten.splice(i, 1); neuZeichnen(k);
      try { await rufe('seite_loeschen', { kennung: k.kennung, seite: x.id }); } catch (err) { s.fehler = err.message; neuZeichnen(k); }
      return;
    }
    case 'abgeben': return abgeben(k);
    case 'weiter': s.fehler = ''; return korrekturStarten(k);
    case 'pdf': {
      b.disabled = true; b.textContent = 'PDF wird erstellt …';
      try { await (await import('./klausur-pdf.js')).teilen(k, s.daten, s.ergebnis); } catch (err) { alert(`Das PDF ließ sich nicht erstellen: ${err.message}`); }
      b.disabled = false; b.textContent = '⬇︎ Meine Rückmeldung (PDF)';
      return;
    }
    case 'sprechen': s.gespraeche[a] = s.gespraeche[a]?.art === 'sprechen' ? s.gespraeche[a] : { art: 'sprechen', verlauf: [], id: null }; s.offenAufgabe = a; return neuZeichnen(k);
    case 'melden': s.gespraeche[a] = { art: 'melden' }; s.offenAufgabe = a; return neuZeichnen(k);
    case 'frage': case 'melden_senden': {
      const t = panel.querySelector(`textarea[data-kt-text="${CSS.escape(a)}"]`), text = t?.value.trim();
      if (!text) return t?.focus();
      t.value = '';
      return b.dataset.kt === 'frage' ? fragen(k, a, text) : meldenSenden(k, a, text);
    }
    case 'zuruecksetzen':
      if (!confirm('Deine Abgabe mit Seiten und Korrektur löschen?')) return;
      try { await rufe('zuruecksetzen', { kennung: k.kennung }); zustand.delete(k.kennung); zeichne(); } catch (err) { alert(err.message); }
      return;
    case 'lehrer': s.lehrer = '<p class="m-lw-info">Lädt …</p>'; neuZeichnen(k); return lehrerLaden(k);
    case 'lehrer_abgabe': e.preventDefault(); return lehrerAbgabe(k, b.dataset.id);
    default:
  }
}
function wechsel(e) {
  if (e.target.matches('input[data-kt="dateien"]')) {
    const k = KLAUSUREN.find((x) => x.kennung === aktiv);
    const dateien = [...e.target.files];
    e.target.value = '';
    if (k && dateien.length) dateienHinzu(k, dateien);
  }
}

export default {
  id: 'klausurtraining',
  titel: 'Klausurtraining',
  untertitel: 'Probeklausuren schreiben und Rückmeldung bekommen',
  ohneRaum: true,
  eigeneSeite: true,
  montiere(p) {
    panel = p;
    p.addEventListener('click', klick);
    p.addEventListener('change', wechsel);
    zeichne();
    return () => { panel = null; aktiv = null; };
  },
};
