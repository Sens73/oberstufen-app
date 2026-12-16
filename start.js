// Hülle: Werkzeugwahl über die Adresse (#lagebeziehung), gemeinsamer 3D-Raum.
import { Raum } from './raum/raum.js';
import { WERKZEUGE } from './werkzeuge/verzeichnis.js';
import * as A from './kurs/anmeldung.js';
import * as F from './kurs/fortschritt.js';
import { NEUESTE, GESEHEN } from './kurs/neu.js';
import { ungelesen } from './kurs/feedback.js';
import * as LERNEN from './kurs/lernen.js';

const nav = document.querySelector('[data-werkzeuge]');
let panel = document.querySelector('[data-panel]');
const titel = document.querySelector('[data-titel]');
const untertitel = document.querySelector('[data-untertitel]');
const raum = new Raum(document.querySelector('[data-raum]'));
let abbauen = null;

const SYMBOLE = {
  kurs: '<path d="M4 5h7a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0-2.5-2.5H4zM20 5h-4a2 2 0 0 0-2 2"/>',
  werkstatt: '<path d="M5 19V5M5 19h14M5 19l8-8"/><circle cx="13" cy="11" r="1.8"/>',
  vektoren: '<path d="M4 18L18 6M18 6h-6M18 6v6"/>',
  gerade: '<path d="M3 19L21 5"/><circle cx="9" cy="14.3" r="2"/>',
  lagebeziehung: '<path d="M3 18L21 6M3 6l18 12"/><circle cx="12" cy="12" r="2"/>',
  fahrplan: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
  neu: '<path d="M5 5h14v11H9l-4 4z"/><path d="M9 9h6M9 12h4"/>',
  feedback: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4 4v-4H6a2 2 0 0 1-2-2z"/><path d="M9 8.5v3M12 7v6M15 8.5v3"/>',
  lernen: '<path d="M12 4a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9z"/><path d="M10 18h4M10.5 20.5h3"/>',
  lehrerzimmer: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M9 5v14"/>',
  klausurtraining: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3.5h6v3H9zM8.5 13.5l2.5 2.5 4.5-5"/>',
};
// Reiter neu zeichnen (beim Start und nach An-/Abmelden, denn News und Feedback hängen an der Rolle)
let navStand = '';
function zeichneNav() {
  const sichtbar = WERKZEUGE.filter((w) => !w.sichtbar || w.sichtbar());
  const stand = sichtbar.map((w) => w.id).join();
  if (stand === navStand) return;
  navStand = stand;
  const id = location.hash.slice(1).split('?')[0] || 'kurs';
  // nach dem Abmelden nicht in News/Feedback stehen bleiben
  if (!sichtbar.some((w) => w.id === id) && WERKZEUGE.find((w) => w.id === id)?.nurVorab) location.hash = '#kurs';
  nav.innerHTML = sichtbar.map((w) => `<a href="#${w.id}" data-id="${w.id}" aria-current="${w.id === id ? 'page' : 'false'}"><svg viewBox="0 0 24 24" aria-hidden="true">${SYMBOLE[w.id] || ''}</svg><span>${w.titel}</span></a>`).join('');
  // Handy: alle Reiter in einer Zeile, solange es höchstens fünf sind, sonst zwei Zeilen
  nav.style.setProperty('--reiter', sichtbar.length <= 5 ? sichtbar.length : Math.ceil(sichtbar.length / 2));
  // Lernen: Punkt am Reiter, bis die neueste Karte auf diesem Gerät einmal geöffnet wurde
  try { if (localStorage.getItem(LERNEN.GESEHEN) !== LERNEN.NEUESTE && !location.hash.startsWith('#lernen')) nav.querySelector('[data-id="lernen"]')?.classList.add('hat-neues'); } catch { /* egal */ }
  // News: Punkt am Reiter, solange die neueste Meldung auf diesem Gerät noch nicht geöffnet wurde
  try { if (NEUESTE && localStorage.getItem(GESEHEN) !== NEUESTE) nav.querySelector('[data-id="neu"]')?.classList.add('hat-neues'); } catch { /* egal */ }
  feedbackPunkt();
}
// Feedback: Punkt am Reiter, wenn die andere Seite etwas Neues geschrieben hat
async function feedbackPunkt() {
  if (!nav.querySelector('[data-id="feedback"]') || location.hash.startsWith('#feedback')) return;
  if (await ungelesen()) nav.querySelector('[data-id="feedback"]')?.classList.add('hat-neues');
}
zeichneNav();

document.querySelectorAll('[data-ansicht]').forEach((b) => b.addEventListener('click', () => raum.ansicht(b.dataset.ansicht)));
document.querySelector('[data-gitter]').addEventListener('change', (e) => { raum.gitter = e.target.checked; raum.zeige(raum.objekte); });

async function oeffne() {
  const id = location.hash.slice(1).split('?')[0] || 'kurs';
  let eintrag = WERKZEUGE.find((w) => w.id === id) || WERKZEUGE[0];
  if (eintrag.nurVorab && !A.vorab()) eintrag = WERKZEUGE[0]; // News/Feedback nur für Tester und Lehrkraft
  nav.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', a.dataset.id === eintrag.id ? 'page' : 'false'));
  const modul = (await eintrag.laden()).default;
  abbauen?.();
  document.body.classList.toggle('ohne-raum', !!modul.ohneRaum);
  document.body.classList.toggle('eigene-seite', !!modul.eigeneSeite);
  titel.textContent = modul.titel;
  untertitel.textContent = modul.untertitel;
  document.title = `${modul.titel} · Vektorraum`;
  if (!modul.ohneRaum) requestAnimationFrame(() => raum.groesse());
  // frisches Element, damit keine Ereignisse des vorigen Werkzeugs übrig bleiben
  const frisch = panel.cloneNode(false);
  panel.replaceWith(frisch);
  panel = frisch;
  abbauen = modul.montiere(panel, raum);
}

addEventListener('hashchange', oeffne);

// Anmeldung über IServ: Knopf im Kopf, für alle sichtbar (seit 03.12.2026), aber nur auf der echten Adresse.
// Vor der Anmeldung steht, was gespeichert wird (Name und Häkchen, keine Mail).
const kopf = document.querySelector('.kopf');
const anm = document.createElement('div');
anm.className = 'anmeldung';
kopf.append(anm);
let meldung = '';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Nur die Kursansicht neu aufbauen; eine offene Werkstatt behält ihren Stand.
const kursNeu = () => { if ((location.hash.slice(1).split('?')[0] || 'kurs') === 'kurs') oeffne(); };
function zeichneAnmeldung() {
  zeichneNav();
  localStorage.removeItem('oberstufen-anmeldung-zeigen'); // alter Probeschalter
  const an = A.angemeldet();
  anm.hidden = !an && !A.moeglich() && !meldung;
  anm.innerHTML = (an
    ? `<details><summary>✓ Angemeldet${A.rolle() === 'lehrer' ? ' (Lehrkraft)' : A.rolle() === 'tester' ? ' (🧪 Tester)' : ''}</summary><div class="anmeldung-menue">
        <p>Deine Häkchen werden über IServ gespeichert und sind auf jedem Gerät da.</p>
        ${A.rolle() === 'tester' ? '<p>🧪 Du bist App-Tester: Du siehst neue Serien und Funktionen vorab. Was gerade zu testen ist, steht oben in den News.</p>' : ''}
        ${A.rolle() === 'lehrer' ? `<p>${A.testerGruppe() ? '🧪 Tester-Gruppe erkannt.' : 'Tester-Gruppe nicht erkannt. Zum Prüfen einmal ab- und wieder anmelden.'}</p>` : ''}
        ${A.rolle() === 'lehrer' ? '<button data-aktion="uebersicht">Lehrerzimmer öffnen</button>' : ''}
        <button data-aktion="abmelden">Abmelden</button>
        <button data-aktion="loeschen" class="leise">Meine gespeicherten Daten löschen</button></div></details>`
    : `<details><summary>Anmelden</summary><div class="anmeldung-menue">
        <p>Mit der Anmeldung über IServ sind deine Häkchen auf jedem Gerät da, und deine Lehrkraft sieht den Kursstand.
        Gespeichert werden nur dein Name und deine Häkchen. Abmelden und Löschen geht jederzeit hier.</p>
        <button data-aktion="anmelden">Mit IServ anmelden</button></div></details>`)
    + (meldung ? `<p class="anmeldung-meldung">${esc(meldung)}</p>` : '');
}
anm.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-aktion]');
  if (!b) return;
  meldung = '';
  if (b.dataset.aktion === 'anmelden') {
    if (!A.moeglich()) { meldung = 'Die Anmeldung funktioniert nur auf sens73.github.io/oberstufen-app.'; zeichneAnmeldung(); return; }
    return A.starte();
  }
  if (b.dataset.aktion === 'uebersicht') {
    anm.querySelector('details')?.removeAttribute('open');
    location.hash = '#lehrerzimmer'; // Lehrerzimmer (16.12.2026) ersetzt die frühere Übersicht
    return;
  }
  if (b.dataset.aktion === 'abmelden') {
    await A.abmelden();
    F.geraetLeeren();
  }
  if (b.dataset.aktion === 'loeschen') {
    if (!confirm('Alle deine Häkchen auf dem Server löschen? Das lässt sich nicht rückgängig machen.')) return;
    try { await A.datenLoeschen(); F.geraetLeeren(); meldung = 'Deine Daten sind gelöscht.'; } catch { meldung = 'Löschen hat nicht geklappt. Bitte später noch einmal.'; }
  }
  zeichneAnmeldung();
  kursNeu();
});
addEventListener('hashchange', zeichneAnmeldung);
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  feedbackPunkt();
  if (await F.abgleichen()) kursNeu();
});

(async () => {
  const r = await A.rueckkehr();
  if (r?.fehler) meldung = r.fehler;
  zeichneAnmeldung();
  oeffne();
  if (await F.abgleichen(!!r?.neu)) kursNeu();
  zeichneAnmeldung();
})();
