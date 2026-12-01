// Hülle: Werkzeugwahl über die Adresse (#lagebeziehung), gemeinsamer 3D-Raum.
import { Raum } from '../raum/raum.js';
// Vorschau: Werkstatt mit Formelfeld, sonst wie die App
const WERKZEUGE = [
  { id: 'werkstatt', titel: 'Werkstatt (Vorschau)', laden: () => import('../werkzeuge/werkstatt/werkzeug-probe.js') },
];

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
};
nav.innerHTML = WERKZEUGE.map((w) => `<a href="#${w.id}" data-id="${w.id}"><svg viewBox="0 0 24 24" aria-hidden="true">${SYMBOLE[w.id] || ''}</svg><span>${w.titel}</span></a>`).join('');

document.querySelectorAll('[data-ansicht]').forEach((b) => b.addEventListener('click', () => raum.ansicht(b.dataset.ansicht)));
document.querySelector('[data-gitter]').addEventListener('change', (e) => { raum.gitter = e.target.checked; raum.zeige(raum.objekte); });

async function oeffne() {
  const id = location.hash.slice(1).split('?')[0] || 'werkstatt';
  const eintrag = WERKZEUGE.find((w) => w.id === id) || WERKZEUGE[0];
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
oeffne();
