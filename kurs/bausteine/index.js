// Bausteine der Kurs-App, die eine Serie lebendig machen (ab Serie 9 EA, für alle weiteren Serien gedacht).
// Ein Schritt der Serie (aus serien_einlesen.py, Marken „% app: …“ in der TeX) kann tragen:
//   training: ['orthogonal-pruefen', …]   Trainingsaufgaben mit immer neuen Zahlen (training.js)
//   interaktiv: 'projektion' | 'wuerfeldiagonalen'   Bild zum Ausprobieren (projektion.js, wuerfel.js)
//   detektiv: { auftrag, zeilen, falsch, warum }    Fehlerdetektiv zum Antippen (detektiv.js)
//   fragen: [{ kennung, frage, antwort, auswahl?, richtig? }]   Selbsttest als Quiz (quiz.js)
//   fundus: [{ kennung, titel, herkunft, bilder?, ergebnis? }]  Abitur-Fundus mit Häkchen (fundus.js)
//   ergebnisse: [{ titel, text }]   Endergebnisse zum Vergleichen
// Trägt ein Leitfrage-Schritt ein interaktiv, zeigt schon der Einstieg der Serie die Schätzfrage (ohne Auflösung).
import { trainingHTML, anbinden as trainingAn, TRAININGS } from './training.js';
import { projektionHTML, anbinden as projektionAn } from './projektion.js';
import { wuerfelHTML, anbinden as wuerfelAn } from './wuerfel.js';
import { detektivHTML, anbinden as detektivAn } from './detektiv.js';
import { quizHTML, anbinden as quizAn } from './quiz.js';
import { fundusHTML, anbinden as fundusAn } from './fundus.js';
import { tex, aufwerten } from './tex.js';

const INTERAKTIV = { projektion: (id) => projektionHTML(id), wuerfeldiagonalen: (id, o) => wuerfelHTML(id, o) };
const schritte = new Map(); // Schritt-Kennung → Schritt (für die Ereignisse der Bausteine)
let kursJetzt = null;

export function schrittHTML(k, x) {
  schritte.set(x.id, x);
  kursJetzt = k.id;
  let h = '';
  if (x.interaktiv && INTERAKTIV[x.interaktiv]) h += INTERAKTIV[x.interaktiv](x.id, { aufloesen: true });
  for (const t of [].concat(x.training || [])) if (TRAININGS[t]) h += trainingHTML(x.id, t);
  if (x.detektiv) h += detektivHTML(x.id, x.detektiv);
  if (x.fragen?.length) h += quizHTML(k.id, x.id, x.fragen);
  if (x.fundus?.length) h += fundusHTML(k.id, x.id, x.fundus);
  if (x.ergebnisse?.length) h += `<details class="e-ergebnisse"><summary>Ergebnisse vergleichen</summary><ul>${x.ergebnisse.map((e) => `<li>${e.titel ? `<b>${tex(e.titel)}</b> ` : ''}${tex(e.text)}</li>`).join('')}</ul></details>`;
  return h;
}

// Schätzfrage im Serienkopf, wenn die Leitfrage-Aufgabe der Serie ein Bild zum Anfassen hat
export function einstiegHTML(s) {
  const l = s.schritte.find((x) => x.art === 'leitfrage' && INTERAKTIV[x.interaktiv]);
  const entwurf = s.entwurf ? `<p class="m-entwurf">${s.entwurf}</p>` : '';
  return entwurf + (l ? INTERAKTIV[l.interaktiv](`${s.nr}-einstieg`, { aufloesen: false }) : '');
}

export function montieren(panel, kurs) {
  kursJetzt = kurs;
  if (!document.getElementById('bausteine-stil')) {
    const l = document.createElement('link');
    l.id = 'bausteine-stil'; l.rel = 'stylesheet'; l.href = 'kurs/bausteine/bausteine.css';
    document.head.append(l);
  }
  trainingAn(panel); projektionAn(panel); wuerfelAn(panel);
  detektivAn(panel, (id) => schritte.get(id)?.detektiv);
  quizAn(panel, (id) => ({ kurs: kursJetzt, fragen: schritte.get(id)?.fragen }));
  fundusAn(panel, (id) => ({ kurs: kursJetzt, aufgaben: schritte.get(id)?.fundus }));
  aufwerten(panel);
}
