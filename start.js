// Hülle: Werkzeugwahl über die Adresse (#lagebeziehung), gemeinsamer 3D-Raum.
import { Raum } from './raum/raum.js';
import { WERKZEUGE } from './werkzeuge/verzeichnis.js';

const nav = document.querySelector('[data-werkzeuge]');
let panel = document.querySelector('[data-panel]');
const titel = document.querySelector('[data-titel]');
const untertitel = document.querySelector('[data-untertitel]');
const raum = new Raum(document.querySelector('[data-raum]'));
let abbauen = null;

nav.innerHTML = WERKZEUGE.map((w) => `<a href="#${w.id}" data-id="${w.id}">${w.titel}</a>`).join('');

document.querySelectorAll('[data-ansicht]').forEach((b) => b.addEventListener('click', () => raum.ansicht(b.dataset.ansicht)));
document.querySelector('[data-gitter]').addEventListener('change', (e) => { raum.gitter = e.target.checked; raum.zeige(raum.objekte); });

async function oeffne() {
  const id = location.hash.slice(1).split('?')[0] || 'kurs';
  const eintrag = WERKZEUGE.find((w) => w.id === id) || WERKZEUGE[0];
  nav.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', a.dataset.id === eintrag.id ? 'page' : 'false'));
  const modul = (await eintrag.laden()).default;
  abbauen?.();
  document.body.classList.toggle('ohne-raum', !!modul.ohneRaum);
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
