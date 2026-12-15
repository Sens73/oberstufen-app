// Fahrplan (Andreas 09.12.2026): eigener Reiter vor „News“. Seit 09.12. abends ein datierter Kursfahrplan:
// jede Zeile mit Wochentag und Datum; oben, was ansteht (heute hervorgehoben), darunter eingeklappt
// „Was wir schon gemacht haben“ (neueste oben). Vergangenes rutscht nach dem Datum der Geräteuhr von selbst nach unten.
//
// Ändern: nur TERMINE ergänzen (Reihenfolge egal). Texte knapp, Einzelheiten hinter dem Link (Andreas 13.12.2026). Felder:
//   datum: 'JJJJ-MM-TT'   text: kurz, **fett** erlaubt   art: 'test' 📝 | 'serie' 📚 | 'video' 🎬 | 'abgabe' ✅ (optional)
//   ab: true      → „ab Mi 16.12.“; bleibt oben, bis ein späterer Termin begonnen hat
//   bis: 'JJJJ-MM-TT' → Zeitraum „Mi 16.12. bis Mi 20.01.“; bleibt oben, bis der letzte Tag vorbei ist
//   statt: 'JJJJ-MM-TT' → verschoben: altes Datum durchgestrichen neben dem neuen
//   info: 'Text'  → Einzelheiten hinter dem Knopf „Mehr“ (aufklappbar, kein Link)
//   link: '#…'   → der Text führt dorthin (z. B. zur Probeklausur im Klausurtraining)
export const TERMINE = [
  { datum: '2026-12-09', text: 'Serie 8: Spurpunkte', art: 'serie' },
  { datum: '2026-12-10', text: 'offene Abituraufgaben' },
  { datum: '2026-12-15', text: 'Probeklausur', art: 'test' },
  { datum: '2026-12-16', bis: '2027-01-20', text: 'Serie 9', art: 'serie' },
  { datum: '2027-01-21', text: 'Test', art: 'test', info: 'Etwa **80 %** der Punkte kommen aus Aufgaben der Serie 9 ohne Änderung: Beispiele, Übungsaufgaben und Abituraufgaben (nicht Entdecken). Etwa **20 %** sind neuartige Aufgaben.' },
];
export const TIPP = '**Plane selbst:** Was mache ich wann, damit ich meine Ziele erreiche und die vorgegebenen Termine einhalten kann?';
const ZEICHEN = { test: ['📝', 'Test oder Klausur'], serie: ['📚', 'Serie'], video: ['🎬', 'Video'], abgabe: ['✅', 'Abgabe'] };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fett = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const tag = (d) => new Date(`${d}T12:00:00`);
const kurz = (d) => tag(d).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }).replace(/\.,/, ''); // „Mi 16.12.“
const heuteIso = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

// Teilt die Termine in „steht an“ (aufsteigend) und „vorbei“ (neueste oben)
export function aufteilen(termine, heute = heuteIso()) {
  const sortiert = [...termine].sort((a, b) => a.datum.localeCompare(b.datum));
  const vorbei = (t, i) => (t.bis || t.datum) < heute && (!t.ab || sortiert.slice(i + 1).some((n) => n.datum <= heute));
  const an = [], war = [];
  sortiert.forEach((t, i) => (vorbei(t, i) ? war : an).push(t));
  return { an, war: war.reverse() };
}

function zeile(t, heute) {
  const [z, name] = ZEICHEN[t.art] || [];
  const jetzt = t.datum === heute || ((t.ab || t.bis) && t.datum < heute);
  const wann = `${t.ab ? 'ab ' : ''}${esc(kurz(t.datum))}${t.bis ? `<br>bis ${esc(kurz(t.bis))}` : ''}${t.statt ? ` <s class="m-fahrplan-statt" title="verschoben">${esc(kurz(t.statt))}</s>` : ''}`;
  return `<div class="m-fahrplan-zeile${t.datum === heute ? ' heute' : ''}">
    <b>${wann}${t.datum === heute ? ' <span class="m-fahrplan-heute">heute</span>' : ''}</b>
    <span>${z ? `<span class="m-fahrplan-art" title="${name}" aria-label="${name}">${z}</span> ` : ''}${t.link ? `<a href="${esc(t.link)}">${fett(t.text)} →</a>` : fett(t.text)}${jetzt && (t.ab || t.bis) ? ' <span class="m-lw-info klein">(läuft)</span>' : ''}${t.info ? `<details class="m-fahrplan-info"><summary>Mehr</summary><p>${fett(t.info)}</p></details>` : ''}</span></div>`;
}

export default {
  id: 'fahrplan',
  titel: 'Fahrplan',
  untertitel: 'Was als Nächstes dran ist',
  ohneRaum: true,
  eigeneSeite: true,
  montiere(panel) {
    const heute = heuteIso(), { an, war } = aufteilen(TERMINE, heute);
    panel.innerHTML = `<div class="m-news">
      <section class="m-news-tag">
        <div class="m-news-kopf"><h2>Fahrplan</h2></div>
        <div class="m-fahrplan">${an.length ? an.map((t) => zeile(t, heute)).join('') : '<p class="m-lw-info">Die nächsten Termine folgen bald.</p>'}</div>
        <p class="m-fahrplan-tipp">${fett(TIPP)}</p>
        ${war.length ? `<details class="m-fahrplan-rueck"><summary>Was wir schon gemacht haben (${war.length})</summary>
          <div class="m-fahrplan">${war.map((t) => zeile(t, heute)).join('')}</div></details>` : ''}
      </section></div>`;
    return () => {};
  },
};
