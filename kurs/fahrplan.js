// Fahrplan (Andreas 09.12.2026): eigener Reiter vor „News“, zeigt nur den aktuellen Plan des Kurses.
// Ändern: STAND und PUNKTE hier überschreiben (kein Verlauf; frühere Pläne braucht niemand). **fett** erlaubt.
export const STAND = '2026-12-09';
export const PUNKTE = [
  ['Heute', 'Spurpunkte, also Wissensbox → Video Beispiel 5 → Übungsaufgaben'],
  ['Donnerstag', 'offene Abituraufgaben'],
  ['Dienstag', 'Probeklausur. Du entscheidest selbst, wie echt: Ganz echt heißt Teil A ohne, Teil B mit Hilfsmitteln.'],
  ['Ab Mittwoch', 'Serie 9 (Skalarprodukt)'],
];
export const TIPP = '**Plane selbst:** Was mache ich wann, damit ich meine Ziele erreiche und die vorgegebenen Termine einhalten kann?';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fett = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const datum = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

export default {
  id: 'fahrplan',
  titel: 'Fahrplan',
  untertitel: 'Was als Nächstes dran ist',
  ohneRaum: true,
  eigeneSeite: true,
  montiere(panel) {
    panel.innerHTML = `<div class="m-news">
      <section class="m-news-tag">
        <div class="m-news-kopf"><h2>Fahrplan</h2><span class="m-lw-info">Stand: ${esc(datum(STAND))}</span></div>
        <div class="m-fahrplan">${PUNKTE.map(([wann, was]) => `<div class="m-fahrplan-zeile"><b>${esc(wann)}</b><span>${fett(was)}</span></div>`).join('')}</div>
        <p class="m-fahrplan-tipp">${fett(TIPP)}</p>
      </section></div>`;
    return () => {};
  },
};
