// News (Andreas 09.12.2026): Neuigkeiten aus der App und aus dem Kurs, zugleich Versionsverlauf und Präsentation im
// Unterricht (jeder Punkt ein aufklappbarer Kasten, am Beamer Punkt für Punkt öffnen). Neueste Meldung oben, mit Datum;
// der aktuelle Plan steht im Reiter „Fahrplan“ (fahrplan.js). Anrede „du“.
// Neue Meldung: oben in MELDUNGEN eintragen (datum JJJJ-MM-TT, punkte mit titel und zeilen; **fett** erlaubt).
import { vorab } from './anmeldung.js';

// Testlabor (Andreas 09.12.2026): nur für Tester und Lehrkraft, oben in den News. Was gerade vorab zu testen ist
// und worauf geachtet werden soll; neuester Stand ersetzt den alten (datum, punkte wie bei MELDUNGEN).
export const TESTLABOR = {
  datum: '2026-12-09',
  punkte: [
    { titel: 'Willkommen im Testlabor', zeilen: [
      'Du siehst neue Serien und Funktionen **vor allen anderen**. Hier steht immer, was gerade neu ist und worauf du achten sollst.',
      '**Vorab heißt unfertig:** Fehler sind erlaubt, genau die suchen wir. Jeder gefundene Fehler hilft dem ganzen Kurs.',
      '**Rückmeldung:** direkt bei der Aufgabe oder beim Video. Deine Rückmeldungen sind für deine Lehrkraft mit 🧪 markiert.',
    ] },
    { titel: 'Jetzt testen: Serie 9 (Skalarprodukt und Winkel)', zeilen: [
      '**Neu:** Serie 9 ist für dich schon sichtbar, auch mit Musterlösungen.',
      '**Achte auf:** Ist jede Aufgabe verständlich formuliert? Stimmen die Ergebnisse? Fehlt in einer Musterlösung ein Schritt?',
      '**Bitte noch nicht weitergeben:** Für den Kurs kommt Serie 9 erst später.',
    ] },
  ],
};
export const MELDUNGEN = [
  {
    datum: '2026-12-09',
    punkte: [
      { titel: 'Neu in der App seit gestern', zeilen: [
        '**Lösung prüfen ist jetzt ein Mentorgespräch:** Alle Fehlerstellen werden sofort konkret benannt. Zu jeder Stelle kannst du mit „Darüber sprechen“ nachfragen.',
        '**Kleiner Anstoß:** Du kannst jetzt nachfragen.',
        '**Die Werkstatt verzeiht Schreibweisen** (ähnlich wie Wolfram Alpha): Aus 1.5 wird automatisch 1,5. Das Malzeichen sieht deutlich anders aus.',
        '**„Erledigt – weiter“** funktioniert wieder und springt nicht mehr zum Start zurück.',
        '**Punkt am Aufgabenknopf** = Gespräch noch offen. Mit „Erledigt“ wird die Aufgabe zurückgesetzt, und du kannst sie neu prüfen lassen.',
        '**Entdecken 5:** neue Musterlösung mit zwei Wegen.',
      ] },
      { titel: 'Neu heute', zeilen: [
        '**Spurpunkte im Funktionskatalog:** In der Werkstatt „spu“ tippen oder auf der Palette „Katalog“ wählen. Das Bild erscheint sofort, der Lösungsweg auf Knopfdruck.',
        '**Rückmeldung bei Videos:** „👍 Gut verständlich“ oder „💬 Anregung oder Wunsch“. Die Videominute wird automatisch mitgeschickt.',
      ] },
      { titel: 'Selbstständig arbeiten', zeilen: [
        '**Plane selbst:** Was mache ich wann, damit ich meine Ziele erreiche und die vorgegebenen Termine einhalten kann?',
        '**Reihenfolge:** selbst versuchen → Kleiner Anstoß → Lösung prüfen → Musterlösung',
      ] },
      { titel: 'Deine Rückmeldung zählt', zeilen: [
        '**Direkt bei der Aufgabe** (neu, in Serie 8): 👍 „Passt“ oder „Mir ist etwas aufgefallen“ und ein kurzer Satz. Anonym, nur deine Lehrkraft liest es.',
        '**Was uns hilft:** Wo war die Musterlösung hilfreich, wo fehlt ein Schritt, wo ist ein Fehler?',
        '**Beispiel:** „Aufgabe 7 b), Musterlösung: Warum wird hier gleichgesetzt? Da fehlt mir ein Satz.“',
      ] },
      { titel: 'Baue die App mit! (2–3 Plätze)', zeilen: [
        'Du siehst neue Serien und Funktionen vor allen anderen.',
        'Du testest sie und entscheidest mit, wie die App wird.',
        '**Interesse?** Sprich mich nach der Stunde an.',
      ] },
      { titel: 'Der Funktionskatalog wächst', zeilen: [
        '**Ziel:** Die ganze Oberstufenmathematik steckt in wenigen starken Funktionen.',
        '**Die erste ist da: Spurpunkte.** Gerade eingeben → sofort ein 3D-Bild mit Spurpunkten → auf Knopfdruck der Rechenweg Schritt für Schritt. Weitere Funktionen folgen.',
        '**Mehrwert:** In anderen Programmen braucht man dafür viele Schritte oder muss es sogar erst programmieren.',
      ] },
    ],
  },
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
    panel.innerHTML = `<div class="m-news">${labor}${MELDUNGEN.map((m, i) => `
      <section class="m-news-tag">
        <div class="m-news-kopf"><h2>${esc(datum(m.datum))}</h2>${i === 0 ? '<button type="button" class="m-knopf hell klein" data-news-alle>Alle aufklappen</button>' : ''}</div>
        ${m.punkte.map((p, k) => `<details class="m-news-punkt"><summary><span class="m-news-nr">${k + 1}</span>${fett(p.titel)}</summary>
          <ul>${p.zeilen.map((z) => `<li>${fett(z)}</li>`).join('')}</ul></details>`).join('')}
      </section>`).join('')}</div>`;
    const alle = panel.querySelector('[data-news-alle]');
    alle?.addEventListener('click', () => {
      const kaesten = [...alle.closest('.m-news-tag').querySelectorAll('details')]; // nur der neueste Tag, nicht das Testlabor
      const auf = !kaesten.every((d) => d.open);
      kaesten.forEach((d) => { d.open = auf; });
      alle.textContent = auf ? 'Alle zuklappen' : 'Alle aufklappen';
    });
    return () => {};
  },
};
