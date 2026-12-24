// Kurs-Ansicht im Branding der MO-Ni-App: erst Phase, dann Kurs (GA/EA), dann Themen als quadratische
// Fotokarten mit Neugierfrage; im Thema die Serien als Karten und der lineare Verlauf mit Häkchen.
// Serienkopf wie in der Serie (seriengeruest.sty): Inhalte mit Kästchen, Einstieg mit Bild links und Leitfrage.
// Farben wie in den Serien, höchstens drei Akzente: Rotbraun = Wissen, Grün = Üben, Orange = Neugier;
// alles andere grau, unterschieden über Rahmen und Symbol (Andreas, 30.11.2026). Anrede in der App „du“, Texte aus den Serien und Themen bleiben „Sie“ (Andreas, 03.12.2026).
import { KURSE, PHASEN, BALD, pilot, FOTO, PHASENBILD, HINTERGRUND, WERKSTATT, serienPdf } from './kurse.js';
import * as F from './fortschritt.js';
import * as R from './reihenfolge.js';
import * as P from './pruefen.js';
import { pfeile, math, spalte, mn } from '../kern/mathml.js';
import { TABLEAUS } from '../werkzeuge/werkstatt/tableaus.js';
import { VIDEOS } from './videos.js';
import { vorab } from './anmeldung.js';
const videoSichtbar = (v) => !v.ab || vorab() || Date.now() >= Date.parse(v.ab);
import * as Z from './bausteine/index.js';
import * as VR from './videorm.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Klartext → HTML: Vektorpfeile und „(1 | 2 | 3)ᵀ“ als Spaltenvektor (Schreibweise wie im Unterricht)
const txt = (s) => pfeile(esc(s)).replace(/\(([^()]+)\)ᵀ/g, (_, innen) => math(spalte(innen.split('|').map((x) => mn(x.trim())))));
const ART = { video: 'Video', ziele: 'Lernziele', kopfnuss: 'Kopfnuss', wissen: 'Wissen', startfrage: 'Leitfrage', leitfrage: 'Leitfrage', beispiel: 'Beispiel', aufgabe: 'Aufgaben', verweis: 'Aufgaben', test: 'Selbsttest', frage: 'Einstiegsfrage', einstieg: 'Einstieg', entdecker: 'Entdecken' };
const TABLEAU_IDS = new Set(TABLEAUS.map((t) => t.id));
const ICON = {
  video: '<path d="M8 6v12l10-6z" fill="currentColor"/>',
  wissen: '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9.5 19h5M10.5 21.5h3"/>',
  beispiel: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  aufgabe: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h6M9.5 16h6"/>',
  test: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  frage: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1.3-1.5 2.4M12 18h.01"/><circle cx="12" cy="12" r="9.5"/>',
  ziele: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  kopfnuss: '<path d="M9.5 18.5h5M10 21h4M12 3a6 6 0 0 0-3.4 10.9c.6.5.9 1.1.9 1.8v.8h5v-.8c0-.7.3-1.3.9-1.8A6 6 0 0 0 12 3z"/><path d="M12 7v3l2 1"/>',
  verweis: '<path d="M5 4.5h5.5a2 2 0 0 1 2 2V20a1.5 1.5 0 0 0-1.5-1.5H5zM19 4.5h-5.5a2 2 0 0 0-2 2V20a1.5 1.5 0 0 1 1.5-1.5H19z"/>',
};
ICON.einstieg = '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 16.5l5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="9.5" r="1.5"/>';
ICON.entdecker = '<circle cx="12" cy="12" r="9.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>';
ICON.startfrage = ICON.frage;
ICON.leitfrage = ICON.frage;
// Foto oder, solange keins da ist, eine ruhige Fläche mit der Startfrage bzw. Seriennummer
const bild = (id, groesse, nr, frage) => id
  ? `<img src="${FOTO(id, groesse)}" alt="" loading="lazy">`
  : `<span class="m-platzhalter${frage ? ' mit-frage' : ''}" aria-hidden="true">${frage ? `<i>„${esc(frage)}“</i>` : nr != null ? `<b>${nr}</b>` : ''}</span>`;
const icon = (art) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[art]}</svg>`;
const schritteVon = (k) => k.serien.flatMap((s) => s.schritte);
const anteil = (k) => { const a = F.alle(k.id), s = schritteVon(k); return s.length ? s.filter((x) => a[x.id]).length / s.length : 0; };
const balken = (a) => `<div class="m-balken"><i style="width:${Math.round(a * 100)}%"></i></div>`;
// Serienkopf: ein Kästchen je Inhalt; Einstieg mit Foto links, Einführung rechts, Leitfrage rechts oder darunter
const inhalteHtml = (s, alle) => s.inhalte?.length ? `<ul class="m-inhalte">${s.inhalte.map((t, i) => {
  const id = `${s.nr}-inh-${i}`, an = !!alle[id];
  return `<li><button class="m-kaest" data-inh="${id}" aria-pressed="${an}" aria-label="${esc(t)}: ${an ? 'Haken entfernen' : 'abhaken'}">${an ? '✓' : ''}</button><span>${esc(t)}</span></li>`;
}).join('')}</ul>` : '';
const leitfrageHtml = (frage, ort) => `<div class="m-leitfrage"><p><b>Leitfrage:</b> ${esc(frage)}</p>${ort ? `<small>Auflösung in ${esc(ort)}</small>` : ''}</div>`;
const einstiegHtml = (s) => {
  const e = s.einstieg;
  if (!e) return s.frage ? leitfrageHtml(s.frage, s.ort) : '';
  return `<div class="m-einstieg">
    ${s.bild ? `<div class="m-einstieg-bild"><img src="${FOTO(s.bild)}" alt=""><small>Foto: Unsplash</small></div>` : ''}
    <div class="m-einstieg-text">${e.absaetze.map((p) => `<p>${txt(p)}</p>`).join('')}</div>
    ${leitfrageHtml(e.frage, e.ort)}${Z.einstiegHTML(s)}</div>`;
};
// Ist die Einführung kurz (Bild würde zu flach), rückt die Leitfrage in die rechte Spalte, sonst steht sie darunter.
function einstiegAnpassen(panel) {
  const e = panel.querySelector('.m-einstieg'), bild = e?.querySelector('.m-einstieg-bild');
  if (!bild) return;
  e.classList.remove('kurz');
  if (e.querySelector('.m-einstieg-text').offsetHeight < 0.75 * bild.offsetWidth) e.classList.add('kurz');
}
// Kurse in der Reihenfolge aus Gerät oder kurs/reihenfolge.json
const kurse = () => R.anwenden(KURSE, R.aktuell());
const NIVEAU = { GA: ['Grundkurs', 'grundlegendes Niveau'], EA: ['Leistungskurs', 'erhöhtes Niveau'] };

export default {
  id: 'kurs',
  titel: 'Kurs',
  untertitel: '',
  ohneRaum: true,
  eigeneSeite: true,

  montiere(panel) {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    let phase = localStorage.getItem('vektorraum-phase');
    let niveau = localStorage.getItem('vektorraum-niveau');
    let waehlen = !phase || (phase === 'Q' && !niveau);
    const kursId = params.get('k');
    let offen = params.get('s');
    let serieNr = params.get('n'); // zuletzt gezeigte Serie, damit Zuklappen nicht in eine andere Serie springt
    const hilfenGezeigt = {};
    let gefeiert = null;
    let vollVorher = new Set(); // Serien, die beim letzten Zeichnen schon ganz erledigt waren (für die Feier)
    let stillZeichnen = false; // nach einem Häkchen neu zeichnen, ohne zum offenen Schritt zu springen
    if (params.get('lehrer') !== null) R.setzeLehrer(params.get('lehrer') === '1');
    let lehrer = R.lehrer();
    let jsonZeigen = false;
    // Griff zum Verschieben (nur im Lehrermodus); art = themen | serien | schritte, schluessel = Thema bzw. Serie
    const griff = (art, schluessel) => lehrer ? `<button type="button" class="m-griff" data-griff="${art}" data-schluessel="${schluessel}" aria-label="Verschieben (ziehen oder Pfeiltasten)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></button>` : '';
    function lehrerLeiste() {
      if (!lehrer) return '';
      const geraet = !!R.imGeraet();
      return `<div class="m-lehrer">
        <p><b>Lehrermodus</b> Reihenfolge an den Griffen verschieben. ${geraet ? 'Geändert, gilt bisher nur in diesem Gerät.' : 'Reihenfolge wie für alle.'}</p>
        <div class="m-lehrer-knoepfe">
          <button class="m-knopf gruen" data-uebernehmen ${geraet ? '' : 'disabled'}>Für alle übernehmen</button>
          <button class="m-knopf hell" data-zuruecksetzen ${geraet ? '' : 'disabled'}>Zurücksetzen</button>
          <button class="m-knopf hell" data-lehrer-aus>Beenden</button>
        </div>
        ${jsonZeigen ? `<div class="m-json"><p>Die Datei <b>reihenfolge.json</b> ist heruntergeladen. Für alle gilt sie, sobald sie als kurs/reihenfolge.json in der App liegt.</p><textarea readonly rows="6">${esc(JSON.stringify(R.ablesen(kurse()), null, 1))}</textarea></div>` : ''}
      </div>`;
    }

    function auswahl() {
      panel.innerHTML = `
        <section class="m-start">
          <p class="m-gruss">Willkommen! Wo stehst du gerade?</p>
          <h2 class="m-h2">Deine Phase</h2>
          <div class="m-raster">
            ${Object.entries(PHASEN).map(([k, t]) => `
              <button class="m-karte foto ${phase === k ? 'gewaehlt' : ''}" data-phase="${k}" aria-pressed="${phase === k}">
                <img src="${FOTO(PHASENBILD[k], 500)}" alt="" loading="lazy">${phase === k ? '<span class="m-haken">✓</span>' : ''}
                <span class="m-unten"><b>${t.replace('phase', '­phase')}</b><span>${k === 'EP' ? 'Klasse 11' : 'Klasse 12 und 13'}</span></span>
              </button>`).join('')}
          </div>
          ${phase === 'Q' ? `
          <h2 class="m-h2">Dein Kurs</h2>
          <div class="m-raster">
            ${Object.entries(NIVEAU).map(([k, [t, u]]) => `
              <button class="m-karte niveau mit-motiv ${niveau === k ? 'gewaehlt' : ''}" data-niveau="${k}" aria-pressed="${niveau === k}">
                <img class="m-motiv" src="kurs/niveau-${k.toLowerCase()}.svg" alt="" aria-hidden="true">
                <span class="m-gross">${k}</span><span class="m-text"><b>${t}</b><span>${u}</span></span>
              </button>`).join('')}
          </div>` : ''}
        </section>`;
    }

    function themen() {
      const liste = kurse().filter((k) => k.phase === phase && (phase !== 'Q' || k.niveau === niveau));
      const bald = BALD.filter((b) => b.phase === phase);
      const aktiv = liste.find((k) => anteil(k) > 0 && anteil(k) < 1) || liste[0];
      const a = aktiv ? F.alle(aktiv.id) : {};
      const naechster = aktiv && schritteVon(aktiv).find((x) => !a[x.id]);
      const serie = naechster && aktiv.serien.find((s) => s.schritte.includes(naechster));
      panel.innerHTML = `
        <div class="m-zeile"><span>${PHASEN[phase]}${phase === 'Q' ? ` · ${NIVEAU[niveau][0]}` : ''}</span><button data-aendern>ändern</button></div>
        ${naechster ? `
        <a class="m-weiter" href="#kurs?k=${aktiv.id}&s=${naechster.id}">
          ${bild(serie.bild, 200, serie.nr)}
          <span class="m-weiter-text"><small>${anteil(aktiv) > 0 ? 'Weiter, wo du aufgehört hast' : 'Los geht’s'}</small><b>Serie ${serie.nr} · ${txt(naechster.titel)}</b>${balken(anteil(aktiv))}</span>
          <span class="m-los" aria-hidden="true">›</span>
        </a>` : ''}
        ${lehrerLeiste()}
        <h2 class="m-h2">Themen</h2>
        <div class="m-raster">
          ${liste.map((k) => `
            <a class="m-karte foto thema" data-ziel="${k.id}" href="#kurs?k=${k.id}">
              ${bild(k.bild, 500)}${griff('themen', '')}<span class="m-frage">${esc(k.frage)}</span>
              <span class="m-unten"><b>${esc(k.kurz || k.titel)}</b><span>${k.serien.length} Serien · ${schritteVon(k).length} Schritte</span>${balken(anteil(k))}</span>
            </a>`).join('')}
          ${bald.map((b) => pilot(b) ? `
            <a class="m-karte foto thema" href="${pilot(b).url}">
              ${bild(b.bild, 500)}<span class="m-frage">${esc(b.frage)}</span>
              <span class="m-unten"><b>${esc(b.titel)}</b><span>${esc(pilot(b).unter)}</span></span>
            </a>` : `
            <div class="m-karte foto thema bald" aria-label="${esc(b.titel)}, demnächst">
              <img src="${FOTO(b.bild, 500)}" alt="" loading="lazy"><span class="m-frage">${esc(b.frage)}</span>
              <span class="m-unten"><b>${esc(b.titel)}</b><span>${esc(b.unter)} · demnächst</span></span>
            </div>`).join('')}
        </div>
        ${!liste.length ? '<p class="m-leer">Für diese Auswahl gibt es noch keinen Kurs. Er ist in Vorbereitung.</p>' : ''}
        <p class="m-quelle">Fotos: Unsplash (Unsplash-Lizenz)</p>`;
    }

    function kurs() {
      const k = kurse().find((x) => x.id === kursId);
      if (!k) return themen();
      const alle = F.alle(k.id);
      const schritte = schritteVon(k);
      vollVorher = new Set(k.serien.filter((s) => s.schritte.every((x) => alle[x.id])).map((s) => s.nr));
      const naechster = schritte.find((s) => !alle[s.id]);
      const zeigeSerie = (offen && k.serien.find((s) => s.schritte.some((x) => x.id === offen))) || (serieNr && k.serien.find((s) => String(s.nr) === serieNr)) || (naechster && k.serien.find((s) => s.schritte.includes(naechster))) || k.serien[0];
      panel.innerHTML = `
        <a class="m-zurueck" href="#kurs">‹ Alle Themen</a>
        ${lehrerLeiste()}
        <section class="m-held">
          ${bild(k.bild, 900)}
          <span class="m-frage gross">${esc(k.frage)}</span>
          <span class="m-held-text"><small>${PHASEN[k.phase]} · ${k.niveau} · ${schritte.filter((s) => alle[s.id]).length} von ${schritte.length} erledigt</small>
            <b>${esc(k.titel)}</b>${balken(anteil(k))}</span>
        </section>
        <a class="m-lernen-link" href="#lernen">So lernst du mit der App <span aria-hidden="true">›</span></a>
        ${k.einleitung ? `
        <section class="m-thema-einf">
          ${k.einleitung.map((p) => `<p>${esc(p)}</p>`).join('')}
          <h2 class="m-h2">Inhalt</h2>
          <ol class="m-inhalt">
            ${k.serien.map((s) => `<li><a href="#kurs?k=${k.id}&s=${s.schritte.find((x) => !alle[x.id])?.id || s.schritte[0].id}"><span class="m-inhalt-nr">${s.nr}</span><span><b>${esc(s.titel)}</b>${s.inhalte?.length ? `<small>${s.inhalte.map(esc).join(' · ')}</small>` : ''}</span></a></li>`).join('')}
            ${(k.bald || []).map((b) => `<li class="bald"><span class="m-inhalt-nr">·</span><span><b>${esc(b.titel)}</b><small>${esc(b.unter)} · demnächst</small></span></li>`).join('')}
          </ol>
        </section>` : ''}
        <div class="m-serien">
          ${k.serien.map((s) => {
            const fertig = s.schritte.filter((x) => alle[x.id]).length, voll = fertig === s.schritte.length;
            return `<a class="m-karte foto serie ${s === zeigeSerie ? 'gewaehlt' : ''} ${gefeiert === s.nr ? 'feier' : ''}" data-ziel="${s.nr}" href="#kurs?k=${k.id}&n=${s.nr}">
              ${bild(s.bild, 300, s.nr, s.frage)}${griff('serien', k.id)}${voll ? '<span class="m-haken klein">✓</span>' : ''}
              <span class="m-unten"><b>Serie ${s.nr}</b><span>${esc(s.titel)} · ${fertig}/${s.schritte.length}</span></span></a>`;
          }).join('')}
        </div>
        <section class="m-serie-kopf">
          <h2 class="m-h2">Serie ${zeigeSerie.nr}: ${esc(zeigeSerie.titel)}</h2>
          ${(() => { const n = zeigeSerie.schritte.filter((x) => alle[x.id]).length, m = zeigeSerie.schritte.length;
            return `<div class="m-serie-stand"><span>${n} von ${m} erledigt</span>${balken(m ? n / m : 0)}</div>`; })()}
          ${serienPdf(zeigeSerie.nr) ? `<a class="m-pdf" href="${serienPdf(zeigeSerie.nr)}" download="Serie ${zeigeSerie.nr} – ${esc(zeigeSerie.titel)}.pdf" target="_blank" rel="noopener">Serie als PDF</a>` : ''}
          ${inhalteHtml(zeigeSerie, alle)}
          ${einstiegHtml(zeigeSerie)}
        </section>
        <ol class="m-schritte">${zeigeSerie.schritte.map((x) => `
          <li data-schritt="${x.id}" data-ziel="${x.id}" class="m-schritt ${lehrer ? 'mit-griff' : ''} art-${x.art} ${alle[x.id] ? 'fertig' : ''} ${offen === x.id ? 'offen' : ''} ${x === naechster ? 'naechster' : ''}">
            ${griff('schritte', zeigeSerie.nr)}<a class="m-schritt-kopf" href="#kurs?k=${k.id}&n=${zeigeSerie.nr}${offen === x.id ? `&z=${x.id}` : `&s=${x.id}`}">
              <span class="m-kachel">${icon(x.art)}</span>
              <span class="m-schritt-titel"><small>${ART[x.art]}${x === naechster ? ' · als Nächstes' : ''}</small>${txt(x.titel)}</span>
            </a>
            <button class="m-ok" data-haken="${x.id}" aria-pressed="${!!alle[x.id]}" aria-label="${alle[x.id] ? 'Häkchen entfernen' : 'als erledigt markieren'}">✓</button>
            ${offen === x.id ? detail(k, x) : ''}
          </li>`).join('')}
        </ol>`;
      einstiegAnpassen(panel);
      P.montieren(panel);
      Z.montieren(panel, k.id);
      const ziel = panel.querySelector('.m-schritt.offen') || (params.get('z') && panel.querySelector(`[data-schritt="${params.get('z')}"]`));
      if (ziel && !stillZeichnen) setTimeout(() => ziel.scrollIntoView({ block: 'start' }), 60);
      gefeiert = null; stillZeichnen = false;
    }

    function detail(k, x) {
      let inhalt = '';
      if (x.art === 'video') {
        inhalt = x.youtube
          ? `<div class="m-video"><iframe src="${VR.playerSrc(x.youtube)}" data-vrm-player="${esc(x.youtube)}" title="${esc(x.titel)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>${VR.feld(x.youtube, x.id)}`
          : '<div class="m-video-platz">▶<span>Das Video erscheint hier, sobald es auf YouTube liegt.</span></div>';
      }
      const bilderHTML = (x.bilder || []).map((b) => `<a class="m-blatt-link" href="kurs/${b.datei}" target="_blank" rel="noopener" title="Groß ansehen"><img class="m-blatt" src="kurs/${b.datei}" width="${b.b}" height="${b.h}" alt="${esc(x.titel)}" loading="lazy"></a>`).join('');
      let videosHTML = '';
      for (const v of (VIDEOS[x.id] || []).filter(videoSichtbar)) {
        videosHTML += `<p class="m-video-titel">▶ ${esc(v.titel)}${x.art === 'beispiel' ? '<small>Erst selbst lösen, dann ansehen.</small>' : ''}</p>` + (v.youtube
          ? `<div class="m-video"><iframe src="${VR.playerSrc(v.youtube)}" data-vrm-player="${esc(v.youtube)}" title="${esc(v.titel)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>${VR.feld(v.youtube, x.id)}`
          : '<div class="m-video-platz">▶<span>Das Video erscheint hier, sobald es auf YouTube liegt.</span></div>');
      }
      // Einstieg mit Neugierfrage (ab Serie 9): erst der Satz, dann das Video, danach der Kasten (wie in der Serie)
      if (x.video_vorne) inhalt += (x.text ? `<p class="m-auftrag">${txt(x.text)}</p>` : '') + videosHTML + bilderHTML;
      else inhalt += bilderHTML + videosHTML;
      if (x.art === 'verweis') inhalt += `<p class="m-auftrag">${esc(x.text)}</p>${x.themen?.length ? `<ul class="m-themen">${x.themen.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
      else if (x.text && !x.video_vorne) inhalt += `<p class="m-auftrag">${txt(x.text)}</p>`;
      const hg = HINTERGRUND[x.id]; // Hintergrund und Links zur Leitfrage (ab Serie 9), aufklappbar
      if (hg) inhalt += `<details class="m-hintergrund"><summary>${esc(hg.titel)}</summary>${hg.absaetze.map((p) => `<p>${esc(p)}</p>`).join('')}${(hg.links || []).length ? `<ul>${hg.links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.text)}</a><small>${esc(l.info)}</small></li>`).join('')}</ul>` : ''}</details>`;
      const ws = WERKSTATT[x.id]; // „In der Werkstatt: …“ unter dem Wissenskasten, öffnet die Werkstatt mit diesem Beispiel
      if (ws) inhalt += `<p class="m-werkstatt">In der Werkstatt: <a href="#werkstatt?s=${btoa(unescape(encodeURIComponent(JSON.stringify(ws.zeilen))))}">${ws.zeigt.map((z) => `<code>${esc(z)}</code>`).join(' und ')}</a></p>`;
      if (x.art === 'beispiel') inhalt += P.mitschrift(x.id); // Musterlösung zum Beispiel unter dem Video (ab Serie 9)
      inhalt += Z.schrittHTML(k, x); // Training, Bilder zum Ausprobieren, Fehlerdetektiv, Quiz, Fundus (ab Serie 9)
      if (['aufgabe', 'leitfrage', 'entdecker'].includes(x.art)) inhalt += P.platz(x.id, k.id); // Lernweg mit KI-Prüfung, falls es Musterlösungen gibt
      const knoepfe = [];
      if (x.tableau && TABLEAU_IDS.has(x.tableau)) knoepfe.push(`<a class="m-knopf" href="#werkstatt?tableau=${x.tableau}">In der Werkstatt ansehen</a>`);
      if (x.hilfen?.length) {
        const n = hilfenGezeigt[x.id] || 0, letzte = x.hilfen.length - 1, frage = x.art === 'frage';
        inhalt += `<div class="m-hilfen">${x.hilfen.slice(0, n).map((h, i) => `<p class="m-hilfe ${i === letzte ? 'loesung' : ''}"><b>${i === letzte ? (frage ? 'Antwort' : 'Lösung') : (frage ? `Gedanke ${i + 1}` : `Hilfe ${i + 1}`)}</b>${txt(h)}</p>`).join('')}</div>`;
        if (n <= letzte) knoepfe.push(`<button class="m-knopf hell" data-mehr="${x.id}">${n === letzte ? (frage ? 'Antwort zeigen' : 'Lösung zeigen') : (frage ? 'Nächster Gedanke' : `Hilfe ${n + 1} zeigen`)}</button>`);
      }
      // Abhaken und Weitergehen getrennt (Andreas 11.12.2026, Rückmeldung der Schüler): der Knopf hakt nur ab
      // (noch einmal tippen nimmt das Häkchen weg), „Weiter“ öffnet den nächsten Schritt, ohne abzuhaken.
      const erl = F.erledigt(k.id, x.id), alleS = schritteVon(k), naechsterS = alleS[alleS.findIndex((s) => s.id === x.id) + 1];
      const teile = F.teileVon(x.id); // mehrere Aufgaben im Schritt: der Knopf hakt alle ab (Text auch in pruefen.js)
      knoepfe.push(`<button class="m-knopf ${erl ? 'erledigt' : 'gruen'}" data-fertig="${x.id}" aria-pressed="${erl}">${erl ? 'Erledigt ✓' : teile ? `Alle ${teile.length} Aufgaben abhaken` : 'Als erledigt abhaken'}</button>`);
      if (naechsterS) knoepfe.push(`<button class="m-knopf hell" data-weiter="${naechsterS.id}">Weiter ›</button>`);
      return `<div class="m-detail">${inhalt}<div class="m-knoepfe">${knoepfe.join('')}</div></div>`;
    }

    function zeichne() { if (kursId) kurs(); else if (waehlen) auswahl(); else themen(); }

    // Serie als PDF (Andreas 16.12.2026: „Achte darauf, dass man wieder zurück zur App kommt.“): In der App auf dem
    // Home-Bildschirm ersetzt eine geöffnete PDF die App ohne Zurück. Auf Tablet/Handy deshalb das Teilen-Menü
    // (In GoodNotes öffnen, In Dateien sichern, Drucken); man bleibt in der App. Am Computer normal herunterladen.
    const pdfCache = new Map();
    const pdfLaden = (url) => { if (!pdfCache.has(url)) pdfCache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).catch((f) => { pdfCache.delete(url); throw f; })); return pdfCache.get(url); };
    const eigeneApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const perTeilen = () => !!navigator.canShare && (eigeneApp() || matchMedia('(any-pointer: coarse)').matches);
    panel.addEventListener('pointerdown', (e) => { const a = e.target.closest('a.m-pdf'); if (a && perTeilen()) pdfLaden(a.getAttribute('href')).catch(() => {}); });
    panel.addEventListener('click', async (e) => {
      const a = e.target.closest('a.m-pdf');
      if (!a || !(perTeilen() || eigeneApp())) return;   // Computer im Browser: normaler Download über den Link
      e.preventDefault();
      const url = a.getAttribute('href'), name = a.getAttribute('download') || 'Serie.pdf', text = a.dataset.text || (a.dataset.text = a.textContent);
      try {
        a.textContent = 'PDF wird geladen …';
        const datei = new File([await pdfLaden(url)], name, { type: 'application/pdf' });
        if (perTeilen() && navigator.canShare({ files: [datei] })) {
          await navigator.share({ files: [datei], title: name.replace(/\.pdf$/, '') });
        } else {   // ältere Geräte ohne Teilen: als Datei sichern statt öffnen, damit die App stehen bleibt
          const l = document.createElement('a');
          l.href = URL.createObjectURL(new Blob([datei], { type: 'application/octet-stream' })); l.download = name;
          document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 4000);
        }
        a.textContent = text;
      } catch (f) {
        if (f && f.name === 'AbortError') { a.textContent = text; return; }        // Teilen-Menü geschlossen
        if (f && f.name === 'NotAllowedError') { a.textContent = 'PDF ist bereit – noch einmal tippen'; return; }   // Laden dauerte zu lange
        a.textContent = 'PDF gerade nicht erreichbar – später noch einmal';
      }
    });
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.phase) {
        phase = b.dataset.phase; localStorage.setItem('vektorraum-phase', phase);
        waehlen = phase === 'Q'; // in der Q-Phase noch den Kurs wählen
        zeichne(); return;
      }
      if (b.dataset.niveau) { niveau = b.dataset.niveau; localStorage.setItem('vektorraum-niveau', niveau); waehlen = false; zeichne(); return; }
      if (b.matches('[data-aendern]')) { waehlen = true; zeichne(); return; }
      if (b.matches('.m-griff')) return;
      if (b.matches('[data-lehrer-aus]')) { lehrer = false; R.setzeLehrer(false); jsonZeigen = false; zeichne(); return; }
      if (b.matches('[data-zuruecksetzen]')) { R.verwerfen(); jsonZeigen = false; zeichne(); return; }
      if (b.matches('[data-uebernehmen]')) {
        const datei = new Blob([JSON.stringify(R.ablesen(kurse()), null, 1) + '\n'], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(datei); a.download = 'reihenfolge.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        jsonZeigen = true; zeichne(); return;
      }
      if (b.dataset.inh) { F.setze(kursId, b.dataset.inh, !F.erledigt(kursId, b.dataset.inh)); zeichne(); return; }
      if (b.dataset.mehr) { hilfenGezeigt[b.dataset.mehr] = (hilfenGezeigt[b.dataset.mehr] || 0) + 1; zeichne(); return; }
      if (b.dataset.weiter) {
        const k = kurse().find((x) => x.id === kursId), ns = k.serien.find((s) => s.schritte.some((x) => x.id === b.dataset.weiter));
        offen = b.dataset.weiter; serieNr = String(ns.nr);
        history.replaceState(null, '', `#kurs?k=${k.id}&s=${offen}&n=${ns.nr}`);
        zeichne(); return;
      }
      const id = b.dataset.haken || b.dataset.fertig;
      if (!id) return;
      F.setzeSchritt(kursId, id, !F.erledigt(kursId, id)); // zeichnet über das Ereignis neu (unten)
      return;
    });
    // Verschieben: Zeiger (Maus, Finger, Stift) am Griff festhalten und ziehen; Nachbarn rücken live zur Seite.
    let zug = null, zugEnde = 0;
    const ziele = (box) => [...box.children].filter((c) => c.hasAttribute('data-ziel'));
    function merken(box, art, schluessel) {
      R.setze(KURSE, art, schluessel, ziele(box).map((c) => (art === 'serien' ? Number(c.dataset.ziel) : c.dataset.ziel)));
    }
    panel.addEventListener('pointerdown', (e) => {
      const g = e.target.closest('.m-griff');
      if (!g || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      const el = g.closest('[data-ziel]');
      zug = { g, el, box: el.parentElement, id: e.pointerId, x0: e.clientX, y0: e.clientY, bewegt: false,
        raster: getComputedStyle(el.parentElement).display === 'grid' };
      try { g.setPointerCapture(e.pointerId); } catch (f) { /* ältere Browser */ }
      el.classList.add('zieht');
    });
    panel.addEventListener('pointermove', (e) => {
      if (!zug || e.pointerId !== zug.id) return;
      e.preventDefault();
      if (Math.abs(e.clientX - zug.x0) + Math.abs(e.clientY - zug.y0) > 5) zug.bewegt = true;
      if (!zug.bewegt) return;
      if (e.clientY < 70) scrollBy(0, -14); else if (e.clientY > innerHeight - 70) scrollBy(0, 14);
      const andere = ziele(zug.box).filter((c) => c !== zug.el);
      let vor = null;
      for (const c of andere) {
        const r = c.getBoundingClientRect();
        if (e.clientY < r.top || (e.clientY <= r.bottom && (zug.raster ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2))) { vor = c; break; }
      }
      if (vor) { if (zug.el.nextElementSibling !== vor) zug.box.insertBefore(zug.el, vor); }
      else { const letzte = andere[andere.length - 1]; if (letzte && letzte.nextElementSibling !== zug.el) zug.box.insertBefore(zug.el, letzte.nextSibling); }
    });
    const loslassen = (e) => {
      if (!zug || e.pointerId !== zug.id) return;
      const z = zug; zug = null;
      z.el.classList.remove('zieht');
      if (z.bewegt) { zugEnde = Date.now(); merken(z.box, z.g.dataset.griff, z.g.dataset.schluessel); zeichne(); }
    };
    panel.addEventListener('pointerup', loslassen);
    panel.addEventListener('pointercancel', loslassen);
    // Klick auf den Griff oder direkt nach dem Ziehen öffnet nichts
    panel.addEventListener('click', (e) => {
      if (e.target.closest('.m-griff') || Date.now() - zugEnde < 400) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    panel.addEventListener('keydown', (e) => {
      const g = e.target.closest('.m-griff');
      if (!g) return;
      const schritt = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
      if (!schritt) return;
      e.preventDefault();
      const el = g.closest('[data-ziel]'), box = el.parentElement, liste = ziele(box), i = liste.indexOf(el), j = i + schritt;
      if (j < 0 || j >= liste.length) return;
      box.insertBefore(el, schritt < 0 ? liste[j] : liste[j].nextSibling);
      merken(box, g.dataset.griff, g.dataset.schluessel);
      zeichne();
      const neu = panel.querySelector(`[data-ziel="${el.dataset.ziel}"] .m-griff`);
      if (neu) neu.focus();
    });
    // Unauffälliger Schalter: langer Druck (0,8 s) aufs Logo schaltet den Lehrermodus um
    const marke = document.querySelector('.marke');
    let druck = null, lang = false;
    const ab = () => { lang = false; clearTimeout(druck); druck = setTimeout(() => { lang = true; lehrer = !lehrer; R.setzeLehrer(lehrer); jsonZeigen = false; zeichne(); }, 800); };
    const auf = () => clearTimeout(druck);
    const klick = (e) => { if (lang) { e.preventDefault(); e.stopPropagation(); lang = false; } };
    const menue = (e) => e.preventDefault();
    if (marke) {
      marke.addEventListener('pointerdown', ab);
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => marke.addEventListener(t, auf));
      marke.addEventListener('click', klick, true);
      marke.addEventListener('contextmenu', menue);
    }
    // Häkchen gesetzt (hier, im Lernweg je Aufgabe oder nach „richtig“ in der Prüfung): still neu zeichnen, Serie feiern
    const geaendert = (e) => {
      const k = kursId && kurse().find((x) => x.id === kursId);
      if (!k || e.detail?.kurs !== k.id) return;
      const serie = k.serien.find((s) => s.schritte.some((x) => x.id === e.detail.schritt));
      if (serie && serie.schritte.every((x) => F.erledigt(k.id, x.id)) && !vollVorher.has(serie.nr)) gefeiert = serie.nr;
      stillZeichnen = true; zeichne();
    };
    addEventListener('oberstufen-fortschritt', geaendert);
    zeichne();
    // Reihenfolge für alle (kurs/reihenfolge.json) einmal laden; neu zeichnen nur, wenn sie etwas ändert
    if (!R.geladen()) R.laden().then((d) => { if (d && !R.imGeraet()) zeichne(); });
    const groesse = () => einstiegAnpassen(panel);
    addEventListener('resize', groesse);
    return () => {
      removeEventListener('resize', groesse);
      removeEventListener('oberstufen-fortschritt', geaendert);
      clearTimeout(druck);
      if (marke) {
        marke.removeEventListener('pointerdown', ab);
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => marke.removeEventListener(t, auf));
        marke.removeEventListener('click', klick, true);
        marke.removeEventListener('contextmenu', menue);
      }
    };
  },
};
