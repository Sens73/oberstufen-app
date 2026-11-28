// Kurs-Ansicht: Start „Heute“ (weiter, wo du aufgehört hast; Themen mit Titelbild und Fortschritt),
// Kursseite mit Serien als Kapitel, Schritten als Karten, gestuften Hilfen, Häkchen und Fortschritt.
// Bindet den Vektorraum über Tableau-Kennungen ein.
import { KURSE, PHASEN, NIVEAUS } from './kurse.js';
import * as F from './fortschritt.js';
import { titelbild, ring } from './titelbild.js';
import { pfeile, math, spalte, mn } from '../kern/mathml.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Klartext → HTML: Vektorpfeile und „(1 | 2 | 3)ᵀ“ als Spaltenvektor (Schreibweise wie im Unterricht)
const txt = (s) => pfeile(esc(s)).replace(/\(([^()]+)\)ᵀ/g, (_, innen) => math(spalte(innen.split('|').map((x) => mn(x.trim())))));
const ART = { video: 'Video', wissen: 'Wissen', beispiel: 'Beispiel', aufgabe: 'Aufgaben', test: 'Test' };
const ICON = {
  video: '<path d="M8 6v12l10-6z"/>',
  wissen: '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9.5 19h5M10.5 21.5h3"/>',
  beispiel: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
  aufgabe: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h6M9.5 16h6"/>',
  test: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
const icon = (art) => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true">${ICON[art]}</svg>`;

const schritteVon = (k) => k.serien.flatMap((s) => s.schritte);
const anteil = (k, alle) => { const s = schritteVon(k); return s.length ? s.filter((x) => alle[x.id]).length / s.length : 0; };
function dieseWoche() {
  const grenze = Date.now() - 7 * 864e5;
  return KURSE.reduce((n, k) => n + Object.values(F.alle(k.id)).filter((e) => Date.parse(e.zeit) > grenze).length, 0);
}

export default {
  id: 'kurs',
  titel: 'Kurs',
  untertitel: '',
  ohneRaum: true,
  eigeneSeite: true,

  montiere(panel) {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    let phase = params.get('phase') || localStorage.getItem('vektorraum-phase') || 'Q';
    let niveau = params.get('niveau') || localStorage.getItem('vektorraum-niveau') || 'EA';
    const kursId = params.get('k');
    let offen = params.get('s');
    const hilfenGezeigt = {};
    let gefeiert = null;

    function start() {
      const liste = KURSE.filter((k) => k.phase === phase && k.niveau === niveau);
      // „Weiter“: erster offener Schritt im zuletzt bearbeiteten Kurs
      const kurs = liste.find((k) => anteil(k, F.alle(k.id)) > 0 && anteil(k, F.alle(k.id)) < 1) || liste[0];
      const alle = kurs ? F.alle(kurs.id) : {};
      const naechster = kurs && schritteVon(kurs).find((s) => !alle[s.id]);
      const serie = naechster && kurs.serien.find((s) => s.schritte.includes(naechster));
      const woche = dieseWoche();
      panel.innerHTML = `
        <header class="k-kopf">
          <div><p class="k-gruss">${gruss()}</p><h1>Dein Mathe-Kurs</h1></div>
          ${woche ? `<span class="k-woche">🔥 ${woche} ${woche === 1 ? 'Schritt' : 'Schritte'} diese Woche</span>` : ''}
        </header>
        <div class="k-segment" role="tablist" aria-label="Phase">
          ${Object.entries(PHASEN).map(([k, t]) => `<button data-phase="${k}" aria-pressed="${k === phase}">${t}</button>`).join('')}
        </div>
        <div class="k-segment klein" role="tablist" aria-label="Niveau">
          ${Object.keys(NIVEAUS).map((k) => `<button data-niveau="${k}" aria-pressed="${k === niveau}">${k === 'GA' ? 'Grundkurs (GA)' : 'Leistungskurs (EA)'}</button>`).join('')}
        </div>
        ${naechster ? `
        <a class="k-weiter" href="#kurs?k=${kurs.id}&s=${naechster.id}">
          <div class="k-weiter-bild">${titelbild(serie.motiv, 'w')}</div>
          <div class="k-weiter-text">
            <span class="k-label">${anteil(kurs, alle) > 0 ? 'Weiter, wo du aufgehört hast' : 'Los geht’s'}</span>
            <strong>${txt(naechster.titel)}</strong>
            <span class="k-unter">Serie ${serie.nr} · ${esc(serie.titel)}</span>
          </div>
          <span class="k-weiter-ring">${ring(anteil(kurs, alle), 58)}</span>
        </a>` : ''}
        <h2 class="k-zwischen">Themen</h2>
        <div class="k-themen">
          ${liste.map((k) => {
            const a = anteil(k, F.alle(k.id));
            return `<a class="k-thema" href="#kurs?k=${k.id}">
              <div class="k-thema-bild">${titelbild(k.motiv, k.id)}<span class="k-thema-ring">${ring(a, 48)}</span></div>
              <div class="k-thema-text"><span class="k-label">${PHASEN[k.phase]} · ${k.niveau}</span><h3>${esc(k.titel)}</h3>
              <p>${esc(k.beschreibung)}</p><span class="k-unter">${k.serien.length} Serien · ${schritteVon(k).length} Schritte</span></div></a>`;
          }).join('') || '<div class="k-leer">Für diese Auswahl gibt es noch keinen Kurs. Er ist in Vorbereitung.</div>'}
          ${liste.length ? '<div class="k-thema bald"><div class="k-thema-text"><span class="k-label">Demnächst</span><h3>Weitere Themen</h3><p>Analysis, Stochastik und Raumanschauung II folgen.</p></div></div>' : ''}
        </div>`;
    }

    function gruss() {
      const h = new Date().getHours();
      return h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend';
    }

    function kurs() {
      const k = KURSE.find((x) => x.id === kursId);
      if (!k) return start();
      const alle = F.alle(k.id);
      const schritte = schritteVon(k);
      const naechster = schritte.find((s) => !alle[s.id]);
      const aktSerie = naechster ? k.serien.find((s) => s.schritte.includes(naechster)) : null;
      const offeneSerie = offen ? k.serien.find((s) => s.schritte.some((x) => x.id === offen)) : aktSerie;
      panel.innerHTML = `
        <a class="k-zurueck" href="#kurs">‹ Alle Themen</a>
        <section class="k-hero">
          ${titelbild(k.motiv, 'h')}
          <div class="k-hero-text">
            <span class="k-label">${PHASEN[k.phase]} · ${k.niveau} · ${esc(k.jahrgang)}</span>
            <h1>${esc(k.titel)}</h1>
            <p>${schritte.filter((s) => alle[s.id]).length} von ${schritte.length} Schritten erledigt</p>
            ${naechster ? `<a class="k-knopf hell" href="#kurs?k=${k.id}&s=${naechster.id}">Weiter: ${txt(naechster.titel)} →</a>` : '<span class="k-geschafft">Alles erledigt – stark!</span>'}
          </div>
          <span class="k-hero-ring">${ring(anteil(k, alle), 84)}</span>
        </section>
        ${k.serien.map((s) => {
          const fertig = s.schritte.filter((x) => alle[x.id]).length, voll = fertig === s.schritte.length;
          return `<details class="k-serie ${voll ? 'voll' : ''} ${gefeiert === s.nr ? 'feier' : ''}" ${s === offeneSerie ? 'open' : ''}>
            <summary>
              <div class="k-serie-bild">${titelbild(s.motiv, 's' + s.nr)}</div>
              <div class="k-serie-text"><span class="k-label">Serie ${s.nr}${voll ? ' · geschafft 🏅' : ''}</span><h2>${esc(s.titel)}</h2>
                <div class="k-mini"><span style="width:${(100 * fertig) / s.schritte.length}%"></span></div>
                <span class="k-unter">${fertig} von ${s.schritte.length}</span></div>
            </summary>
            <p class="k-ziele"><b>Du lernst:</b> ${s.ziele.map(esc).join(' · ')}</p>
            <ol class="k-schritte">${s.schritte.map((x) => `
              <li class="k-schritt art-${x.art} ${alle[x.id] ? 'fertig' : ''} ${offen === x.id ? 'offen' : ''} ${x === naechster ? 'naechster' : ''}">
                <a class="k-schritt-kopf" href="#kurs?k=${k.id}&s=${offen === x.id ? '' : x.id}">
                  <span class="k-kachel">${icon(x.art)}</span>
                  <span class="k-schritt-titel"><span class="k-label">${ART[x.art]}${x === naechster ? ' · als Nächstes' : ''}</span>${txt(x.titel)}</span>
                </a>
                <button class="k-haken" data-haken="${x.id}" aria-pressed="${!!alle[x.id]}" aria-label="${alle[x.id] ? 'Häkchen entfernen' : 'als erledigt markieren'}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
                ${offen === x.id ? detail(k, x) : ''}
              </li>`).join('')}
            </ol>
          </details>`;
        }).join('')}`;
      panel.querySelector('.k-schritt.offen')?.scrollIntoView({ block: 'center' });
      gefeiert = null;
    }

    function detail(k, x) {
      let inhalt = '';
      if (x.art === 'video') {
        inhalt = x.youtube
          ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(x.youtube)}" title="${esc(x.titel)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
          : '<div class="k-video-platz">▶<span>Das Video erscheint hier, sobald es auf YouTube liegt.</span></div>';
      }
      if (x.text) inhalt += `<p class="k-auftrag">${txt(x.text)}</p>`;
      const knoepfe = [];
      if (x.tableau) knoepfe.push(`<a class="k-knopf" href="#werkstatt?tableau=${x.tableau}">Im Vektorraum öffnen</a>`);
      if (x.hilfen?.length) {
        const n = hilfenGezeigt[x.id] || 0, letzte = x.hilfen.length - 1;
        inhalt += `<div class="k-hilfen">${x.hilfen.slice(0, n).map((h, i) => `<p class="k-hilfe ${i === letzte ? 'loesung' : ''}"><b>${i === letzte ? 'Lösung' : `Hilfe ${i + 1}`}</b>${txt(h)}</p>`).join('')}</div>`;
        if (n <= letzte) knoepfe.push(`<button class="k-knopf leise" data-mehr="${x.id}">${n === letzte ? 'Lösung zeigen' : `Hilfe ${n + 1} von ${letzte} zeigen`}</button>`);
      }
      const erl = F.erledigt(k.id, x.id);
      knoepfe.push(`<button class="k-knopf ${erl ? 'erledigt' : 'gruen'}" data-fertig="${x.id}">${erl ? 'Erledigt ✓' : 'Erledigt – weiter'}</button>`);
      return `<div class="k-detail">${inhalt}<div class="k-knoepfe">${knoepfe.join('')}</div></div>`;
    }

    function zeichne() { (kursId ? kurs : start)(); }

    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.phase) { phase = b.dataset.phase; localStorage.setItem('vektorraum-phase', phase); start(); }
      if (b.dataset.niveau) { niveau = b.dataset.niveau; localStorage.setItem('vektorraum-niveau', niveau); start(); }
      if (b.dataset.mehr) { hilfenGezeigt[b.dataset.mehr] = (hilfenGezeigt[b.dataset.mehr] || 0) + 1; zeichne(); }
      const id = b.dataset.haken || b.dataset.fertig;
      if (!id) return;
      const k = KURSE.find((x) => x.id === kursId);
      const serie = k.serien.find((s) => s.schritte.some((x) => x.id === id));
      const vorher = serie.schritte.every((x) => F.erledigt(k.id, x.id));
      F.setze(k.id, id, b.dataset.fertig ? true : !F.erledigt(k.id, id));
      if (!vorher && serie.schritte.every((x) => F.erledigt(k.id, x.id))) gefeiert = serie.nr;
      if (b.dataset.fertig) {
        // gleich zum nächsten offenen Schritt
        const n = schritteVon(k).find((s) => !F.erledigt(k.id, s.id));
        offen = n ? n.id : null;
        history.replaceState(null, '', `#kurs?k=${k.id}${n ? '&s=' + n.id : ''}`);
      }
      zeichne();
    });
    zeichne();
    return () => {};
  },
};
