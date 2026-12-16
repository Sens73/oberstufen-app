// Reiter „Lernen“ (Andreas 16.12.2026): Lernstrategien, gilt für alle Themen. Jede Karte kurz, eine Handlung zum Ausprobieren.
// Erste Karte „So lernst du mit der App“: von Andreas abgenommen (16.12.2026), Wortlaut nicht ändern.
// Neue Karten hinten in KARTEN anhängen; die erste ist aufgeklappt, weitere zugeklappt.
// Jeder Punkt: fetter Anfang, Text; link (freiwillig) steht direkt dahinter.
export const KARTEN = [
  {
    titel: 'So lernst du mit der App',
    punkte: [
      { fett: 'Plane.', text: 'Der Fahrplan zeigt, wie lange eine Serie läuft. Mach jeden Tag ein bisschen, nicht an wenigen Tagen viel.' },
      { fett: 'Lerne zu zweit.', text: 'Such dir mindestens einen Lernpartner.' },
      { fett: 'Wissen:', text: 'Erkläre es deinem Lernpartner so einfach, dass er es versteht (Feynman-Methode). So wird aus Chauffeur-Wissen Planck-Wissen.', link: { text: 'Video dazu', url: 'https://youtu.be/l9Qs0P8CfKw' } },
      { fett: 'Beispiele:', text: 'Löse sie erst selbst. Schau dir danach Video und Musterlösung an und überarbeite deine Lösung. In deiner Schrift und deinen Worten lernst du mehr als mit jeder fremden Lösung.' },
      { fett: 'Übungen', text: 'festigen die Grundlagen. Nicht jeder muss jede lösen, aber jeder sollte jede lösen können. Ein Fahrschüler fährt auch nicht jede Straße, kann aber jede fahren.' },
      { fett: 'Abituraufgaben', text: 'sind das Wichtigste. Hier kombinierst du alles, genau wie in Klausur und Abitur.' },
      { fett: 'Entdecken', text: 'geht über den Unterricht hinaus. Es hilft dir bei schweren Aufgaben (AFB III) und schlägt eine Brücke zum Studium.' },
      { fett: 'Erst selbst, dann Hilfe:', text: 'Kommst du nicht weiter, hol dir einen Anstoß. Hast du eine Lösung, nutze „Lösung prüfen“ und das Gespräch mit dem Mentor. Die Musterlösung kommt zuletzt. Fehler gehören dazu.' },
      { fett: 'Test:', text: '80\u00a0% der Punkte stammen aus Aufgaben der Serie. Wer die Serie ernsthaft bearbeitet, schafft zweistellig.' },
    ],
  },
];
// Punkt am Reiter, bis die Seite auf diesem Gerät einmal geöffnet wurde (start.js); bei einer neuen Karte NEUESTE ändern
export const NEUESTE = KARTEN[KARTEN.length - 1].titel;
export const GESEHEN = 'oberstufe-lernen-gesehen';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function karte(k, i) {
  return `<details class="m-lernen"${i === 0 ? ' open' : ''}><summary>${esc(k.titel)}</summary><ol>${k.punkte.map((p) =>
    `<li><b>${esc(p.fett)}</b> ${esc(p.text)}${p.link ? ` <a href="${esc(p.link.url)}" target="_blank" rel="noopener">${esc(p.link.text)}</a>` : ''}</li>`).join('')}</ol></details>`;
}

export default {
  id: 'lernen',
  titel: 'Lernen',
  untertitel: 'Wie du gut lernst',
  ohneRaum: true,
  eigeneSeite: true,
  montiere(panel) {
    try { localStorage.setItem(GESEHEN, NEUESTE); } catch { /* egal */ }
    document.querySelector('[data-werkzeuge] [data-id="lernen"]')?.classList.remove('hat-neues');
    panel.innerHTML = `<div class="m-news"><section class="m-news-tag">
      <div class="m-news-kopf"><h2>Lernen</h2></div>
      ${KARTEN.map(karte).join('')}
    </section></div>`;
    return () => {};
  },
};
