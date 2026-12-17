// News (Andreas 09.12.2026, als Tagebuch neu 15.12.2026): Neuigkeiten aus der App und aus dem Kurs. Neueste Meldung oben, mit Datum;
// der aktuelle Plan steht im Reiter „Fahrplan“ (fahrplan.js). Anrede „du“.
// Neue Meldung: oben in MELDUNGEN eintragen (datum JJJJ-MM-TT, zeilen; **fett** erlaubt).
import { vorab } from './anmeldung.js';

// Testlabor (Andreas 09.12.2026): nur für Tester und Lehrkraft, oben in den News. Was gerade vorab zu testen ist
// und worauf geachtet werden soll; neuester Stand ersetzt den alten (datum, punkte mit titel und zeilen).
export const TESTLABOR = {
  datum: '2026-12-17',
  punkte: [
    { titel: 'Neu durch euer Feedback (17.12.)', zeilen: [
      '**Bilder im Feedback:** Mit 📷 hängst du Screenshots oder Fotos an, bis zu 20 je Nachricht. Am Rechner geht auch Einfügen.',
      '**Minuszeichen in Vektoren:** Auf iPhone und iPad stand die Zahl hinter einem Minus außerhalb der Klammer. Behoben, bitte im Training zu Serie 9 und in der Werkstatt nachsehen.',
      '**Rückmeldung zur Probeklausur:** jetzt nach Teilaufgaben sortiert, mit Bewertungspunkten und Fehlerstellen je Teil (App und PDF).',
    ] },
    { titel: 'Willkommen im Testlabor', zeilen: [
      'Du siehst neue Serien und Funktionen **vor allen anderen**. Hier steht immer, was gerade neu ist und worauf du achten sollst.',
      '**Vorab heißt unfertig:** Fehler sind erlaubt, genau die suchen wir. Jeder gefundene Fehler hilft dem ganzen Kurs.',
      '**Rückmeldung:** direkt bei der Aufgabe oder beim Video. Deine Rückmeldungen sind für deine Lehrkraft mit 🧪 markiert.',
    ] },
    { titel: 'Neu: Reiter „Feedback“', zeilen: [
      '**Dein direkter Draht zu mir:** Schreib oder sprich (🎤, bis 3 Minuten), was dir auffällt, wie in einem Messenger.',
      '**Kein Live-Chat:** Ich lese alles regelmäßig und antworte, wenn es nötig ist. Sprachnachrichten werden abgeschrieben und danach gelöscht.',
      '**Die News** siehst ab jetzt nur noch ihr Tester; für den Kurs reicht der Fahrplan.',
    ] },
    { titel: 'Jetzt testen: Serie 9, Abschnitte 2 bis 4', zeilen: [
      '**Bis Mi 16.12., 11 Uhr** siehst nur du die ganze Serie 9, danach alle.',
      '**Achte auf:** Ist jede Aufgabe verständlich? Stimmen die Ergebnisse? Fehlt in einer Musterlösung ein Schritt? Passen die Videos zu den Beispielen?',
    ] },
  ],
};
// Tagebuch (Andreas 15.12.2026): je Tag 2–3 kurze Zeilen, nur was für Schüler zählt, neuester Tag oben und offen,
// ältere Tage eingeklappt. Tester- und Technikthemen gehören ins Testlabor. Neue Meldung: oben eintragen.
export const MELDUNGEN = [
  { datum: '2026-12-15', zeilen: [
    '**Serie 9 ganz ab Mi 16.12., 11 Uhr:** alle Abschnitte mit Videos, Musterlösungen und „Lösung prüfen“.',
    '**Klausurtraining:** Probeklausur mit KI-Korrektur, die Musterlösung ist überarbeitet.',
    '**Test am Do 21.01.:** Was drankommt, steht im Fahrplan unter „Mehr“.',
  ] },
  { datum: '2026-12-13', zeilen: [
    '**Serie 9, Abschnitt 1:** neue Gliederung (Wissen, Beispiel, Übungsaufgaben), Videos zu den Beispielen, Musterlösungen und „Lösung prüfen“ zu 1.1–1.7 und A1.',
  ] },
  { datum: '2026-12-12', zeilen: [
    '**Abhaken je Aufgabe:** Der Knopf hakt nur ab, „Weiter“ öffnet den nächsten Schritt.',
    '**Serie 8:** Musterlösungen mit größeren und neuen Skizzen.',
  ] },
  { datum: '2026-12-09', zeilen: [
    '**Rückmeldung bei Aufgaben und Videos:** 👍 oder ein kurzer Satz, anonym, nur deine Lehrkraft liest es.',
    '**Spurpunkte im Funktionskatalog:** In der Werkstatt „spu“ tippen; Bild sofort, Lösungsweg auf Knopfdruck.',
    '**Als Bild sichern:** Musterlösungen lassen sich in Fotos oder GoodNotes ablegen.',
  ] },
  { datum: '2026-12-08', zeilen: [
    '**„Lösung prüfen“ ist ein Mentorgespräch:** Alle Fehlerstellen werden benannt, zu jeder kannst du nachfragen.',
    '**Werkstatt:** Dezimalkomma auf der Palette, 1.5 wird automatisch zu 1,5.',
  ] },
  { datum: '2026-12-07', zeilen: [
    '**Serie 8 für alle:** Kleiner Anstoß, Musterlösungen und „Lösung prüfen“ zu allen Aufgaben.',
  ] },
];
// Dauerhaft gültig, unten eingeklappt
export const SO_ARBEITEST_DU = [
  '**Plane selbst:** Was mache ich wann, damit ich meine Ziele erreiche und die Termine im Fahrplan einhalte?',
  '**Reihenfolge:** selbst versuchen → Kleiner Anstoß → Lösung prüfen → Musterlösung',
  '**Rückmeldung, die hilft:** „Aufgabe 7 b), Musterlösung: Warum wird hier gleichgesetzt? Da fehlt mir ein Satz.“',
];

export const NEUESTE = MELDUNGEN[0]?.datum || '';
export const GESEHEN = 'oberstufen-news-gesehen';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fett = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const datum = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default {
  id: 'neu',
  titel: 'News',
  untertitel: 'Was neu ist in der App und im Kurs',
  ohneRaum: true,
  eigeneSeite: true,
  montiere(panel) {
    try { localStorage.setItem(GESEHEN, NEUESTE); } catch { /* egal */ }
    document.querySelector('[data-id="neu"]')?.classList.remove('hat-neues');
    const labor = vorab() ? `
      <section class="m-news-tag m-news-labor">
        <div class="m-news-kopf"><h2>🧪 Testlabor · Stand ${esc(datum(TESTLABOR.datum))}</h2></div>
        ${TESTLABOR.punkte.map((p, k) => `<details class="m-news-punkt"><summary><span class="m-news-nr">${k + 1}</span>${fett(p.titel)}</summary>
          <ul>${p.zeilen.map((z) => `<li>${fett(z)}</li>`).join('')}</ul></details>`).join('')}
      </section>` : '';
    const liste = (z) => `<ul>${z.map((x) => `<li>${fett(x)}</li>`).join('')}</ul>`;
    const [erste, ...aeltere] = MELDUNGEN;
    panel.innerHTML = `<div class="m-news">${labor}
      ${erste ? `<section class="m-news-tag"><div class="m-news-kopf"><h2>${esc(datum(erste.datum))}</h2></div>${liste(erste.zeilen)}</section>` : ''}
      ${aeltere.length ? `<details class="m-news-punkt"><summary>Frühere Meldungen (${aeltere.length})</summary>
        ${aeltere.map((m) => `<h3 class="m-news-alt">${esc(datum(m.datum))}</h3>${liste(m.zeilen)}`).join('')}</details>` : ''}
      <details class="m-news-punkt"><summary>So arbeitest du mit der App</summary>${liste(SO_ARBEITEST_DU)}</details></div>`;
    return () => {};
  },
};
