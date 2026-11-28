// Kurs-Ansicht: Thema wählen (Phase, Niveau), linearer Verlauf je Serie mit Videos, Beispielen,
// gestuften Hilfen, Häkchen und Fortschritt. Bindet den Vektorraum über Tableau-Kennungen ein.
import { KURSE, PHASEN, NIVEAUS } from './kurse.js';
import * as F from './fortschritt.js';
import { pfeile, math, spalte, mn } from '../kern/mathml.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Klartext → HTML: Vektorpfeile und „(1 | 2 | 3)ᵀ“ als Spaltenvektor (Schreibweise wie im Unterricht)
const txt = (s) => pfeile(esc(s)).replace(/\(([^()]+)\)ᵀ/g, (_, innen) => math(spalte(innen.split('|').map((x) => mn(x.trim())))));
const SYMBOL = { video: '▶', wissen: '💡', beispiel: '✎', aufgabe: '📄', test: '✓' };
const ART = { video: 'Video', wissen: 'Wissen', beispiel: 'Beispiel', aufgabe: 'Aufgaben', test: 'Test' };

function balken(n, gesamt) {
  const p = gesamt ? Math.round((100 * n) / gesamt) : 0;
  return `<div class="balken" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%"></span></div><span class="balken-text">${n} von ${gesamt} erledigt</span>`;
}

export default {
  id: 'kurs',
  titel: 'Kurs',
  untertitel: 'Thema wählen und Schritt für Schritt durcharbeiten',
  ohneRaum: true,

  montiere(panel) {
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    let phase = params.get('phase') || 'Q', niveau = params.get('niveau') || 'EA';
    let kursId = params.get('k'), offen = params.get('s');
    const hilfenGezeigt = {}; // Schritt-id → Anzahl gezeigter Hilfen

    function themen() {
      const liste = KURSE.filter((k) => k.phase === phase && k.niveau === niveau);
      panel.innerHTML = `
        <div class="filter">
          ${Object.entries(PHASEN).map(([k, t]) => `<button data-phase="${k}" aria-pressed="${k === phase}">${t}</button>`).join('')}
          <span class="trenner"></span>
          ${Object.entries(NIVEAUS).map(([k]) => `<button data-niveau="${k}" aria-pressed="${k === niveau}">${k}</button>`).join('')}
        </div>
        <div class="kurskarten">
          ${liste.map((k) => {
            const n = k.serien.flatMap((s) => s.schritte).length, e = Object.keys(F.alle(k.id)).length;
            return `<a class="kurskarte" href="#kurs?k=${k.id}"><span class="eyebrow">${PHASEN[k.phase]} · ${k.niveau} · ${esc(k.jahrgang)}</span>
              <h2>${esc(k.titel)}</h2><p>${esc(k.beschreibung)}</p>${balken(e, n)}</a>`;
          }).join('') || '<p class="hinweis-klein">Für diese Auswahl gibt es noch keinen Kurs. Er folgt.</p>'}
        </div>`;
    }

    function kurs() {
      const k = KURSE.find((x) => x.id === kursId);
      if (!k) { kursId = null; return themen(); }
      const alle = F.alle(k.id);
      const schritte = k.serien.flatMap((s) => s.schritte);
      const naechster = schritte.find((s) => !alle[s.id]);
      panel.innerHTML = `
        <a class="zurueck" href="#kurs">‹ Alle Themen</a>
        <h2 class="kurstitel">${esc(k.titel)}</h2>
        ${balken(schritte.filter((s) => alle[s.id]).length, schritte.length)}
        ${naechster ? `<p><a class="weiter" href="#kurs?k=${k.id}&s=${naechster.id}">Weiter mit: ${txt(naechster.titel)} →</a></p>` : '<p class="geschafft">Alles erledigt. Stark!</p>'}
        ${k.serien.map((s) => {
          const fertig = s.schritte.filter((x) => alle[x.id]).length;
          return `<section class="serie">
            <h3>Serie ${s.nr}: ${esc(s.titel)} <small>${fertig}/${s.schritte.length}</small></h3>
            <p class="hinweis-klein">Ziele: ${s.ziele.map(esc).join(' · ')}</p>
            <ol class="verlauf">${s.schritte.map((x) => `
              <li class="${alle[x.id] ? 'fertig' : ''} ${offen === x.id ? 'offen' : ''}">
                <button class="haekchen" data-haken="${x.id}" aria-pressed="${!!alle[x.id]}" title="als erledigt markieren">${alle[x.id] ? '✓' : ''}</button>
                <a href="#kurs?k=${k.id}&s=${offen === x.id ? '' : x.id}" class="schritt-titel"><span class="art">${SYMBOL[x.art]} ${ART[x.art]}</span> ${txt(x.titel)}</a>
                ${offen === x.id ? detail(k, x) : ''}
              </li>`).join('')}
            </ol></section>`;
        }).join('')}`;
      panel.querySelector('li.offen')?.scrollIntoView({ block: 'nearest' });
    }

    function detail(k, x) {
      let inhalt = '';
      if (x.art === 'video') {
        inhalt = x.youtube
          ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(x.youtube)}" title="${esc(x.titel)}" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
          : '<p class="platzhalter">Das Video wird hier eingebunden, sobald es auf YouTube (nicht gelistet) liegt.</p>';
      }
      if (x.text) inhalt += `<p>${txt(x.text)}</p>`;
      if (x.tableau) inhalt += `<p><a class="knopf" href="#werkstatt?tableau=${x.tableau}">Im Vektorraum öffnen</a></p>`;
      if (x.werkzeug) inhalt += `<p><a class="knopf" href="#${x.werkzeug}">Register „${x.werkzeug === 'gerade' ? 'Gerade' : 'Lagebeziehung'}“ öffnen</a></p>`;
      if (x.hilfen?.length) {
        const n = hilfenGezeigt[x.id] || 0, letzte = x.hilfen.length - 1;
        const knopf = n > letzte ? '' : `<button data-mehr="${x.id}">${n === letzte ? 'Lösung zeigen' : `Hilfe ${n + 1} zeigen`}</button>`;
        inhalt += `<div class="hilfen">${x.hilfen.slice(0, n).map((h, i) => `<p class="hilfe">${i === letzte ? '<b>Lösung:</b> ' : `<b>Hilfe ${i + 1}:</b> `}${txt(h)}</p>`).join('')}${knopf}</div>`;
      }
      inhalt += `<p><button class="primaer" data-fertig="${x.id}">${F.erledigt(k.id, x.id) ? 'Erledigt ✓' : 'Als erledigt markieren'}</button></p>`;
      return `<div class="detail">${inhalt}</div>`;
    }

    function zeichne() { (kursId ? kurs : themen)(); }

    panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.phase) { phase = b.dataset.phase; themen(); }
      if (b.dataset.niveau) { niveau = b.dataset.niveau; themen(); }
      const id = b.dataset.haken || b.dataset.fertig;
      if (id) {
        const neu = b.dataset.fertig ? true : !F.erledigt(kursId, id);
        F.setze(kursId, id, neu);
        b.classList.add('pling');
        zeichne();
      }
      if (b.dataset.mehr) { hilfenGezeigt[b.dataset.mehr] = (hilfenGezeigt[b.dataset.mehr] || 0) + 1; zeichne(); }
    });
    zeichne();
    return () => {};
  },
};
