// Kursinhalte. Ein Thema gehört zu Phase (EP, Q) und Niveau (GA, EA) und besteht aus Übungsserien.
// Die Serien selbst kommen aus den .tex-Quellen (serien_einlesen.py → serien/serien.js); hier steht nur,
// welche Serien zu welchem Thema gehören, und das Foto je Karte. Schrittarten aus der Serie:
//   kopfnuss, wissen, beispiel, aufgabe, leitfrage, entdecker, test  (je ein Baustein der Serie als Bild)
//   Inhalte und Einstieg (Einführung, Leitfrage) setzt die App selbst; das Einstiegsbild ist das Foto der Serienkarte.
//   verweis   Aufgaben aus Lehrbuch oder Abitur: nur ein Hinweis (Fremdmaterial bleibt bis zur Anmeldung offline)
// Plätze für Videos, Lösungen und Hilfen folgen; leere Plätze zeigt die App nicht an.
import { SERIEN as BISHER } from './serien/serien.js';
import { NEU } from './serien/neu/serien.js';
import { vorab } from './anmeldung.js';

const THEMEN = [
  {
    id: 'ea-kf', phase: 'Q', niveau: 'EA', jahrgang: 'Abitur 2028',
    titel: 'Kurvenanpassung und Funktionenscharen', kurz: 'Kurvenanpassung',
    bild: '1508233620467-f79f1e317a05', frage: 'Wie findet man die Kurve durch vorgegebene Punkte – ohne Knick und ohne Ruck?',
    serien: [1, 2, 3, 4, 5],
    // Themenseite (Stewart „1 Fundamentals“ als Anregung): neugierig machende Einleitung, dann Inhaltsübersicht
    einleitung: [
      'Ein Ingenieur plant eine Straße, die zwei vorhandene Straßen verbindet. Sie soll weder einen Knick haben noch einen Ruck, bei dem das Lenkrad plötzlich herumgerissen werden muss. Eine Ärztin will wissen, wie lange ein Medikament im Blut wirkt, und hat nur ein paar Messwerte.',
      'Was haben die beiden gemeinsam? Wie viele Angaben braucht man, um eine Kurve festzulegen, und wann gibt es gar keine passende? Das erfahren Sie in diesem Thema.',
    ],
  },
  {
    id: 'ea-rk1', phase: 'Q', niveau: 'EA', jahrgang: 'Abitur 2028',
    titel: 'Raumanschauung und Koordinatisierung I', kurz: 'Raumanschauung I',
    bild: '1690395782424-81ae275080aa', frage: 'Wie sagt man einer Drohne ganz genau, wohin sie fliegen soll?',
    serien: [6, 7, 8, 9],
    einleitung: [
      'Wo genau ist das Flugzeug, dessen Kondensstreifen Sie sehen? Wie lang muss ein Tunnel werden, der zwei Täler verbindet? Und kreuzen sich zwei Bahnen wirklich, oder sieht es nur so aus?',
      'Wie gibt man einem Punkt im Raum eine Adresse? Und wie rechnet man aus, was das Auge allein nicht entscheiden kann? Das erfahren Sie in diesem Thema.',
    ],
    bald: [{ titel: 'Skalarprodukt', unter: 'Winkel und Orthogonalität' }],
  },
];
// Foto je Serie (Unsplash, lokal); fehlt eins, zeigt die Karte die Seriennummer
const SERIENBILD = {
  1: '1567563549378-81212b9631e4', 2: '1606901900840-f3dba75bcd47', 3: '1794520284562-4fcca5a877d1',
  4: '1436902773985-52c1040b6100', 5: '1588947130823-db168fa854ac', 6: '1604285861770-54cb117a3f5a', 7: '1688880733698-47eb42a96f88', 8: '1777872642124-537c3795db62',
  9: '1509391366360-2e959784a276' };  // Serie 9: Solarmodule (Andreas 15.12.2026, Vorschlag A)

// Neufassungen (serien_einlesen.py --vorschau → serien/neu/): die Lehrkraft sieht sie sofort, alle anderen ab NEU_AB
// (Andreas 06.12.2026: Serie 8 freigegeben, neue „Weiter mit“-Texte und Skizzenfarben aller Serien ab Montag, 07.12.2026, 21 Uhr).
const NEU_AB = Date.parse('2026-12-07T21:00:00+01:00');
const neuSichtbar = () => vorab() || Date.now() >= NEU_AB;
const serie = (nr) => (neuSichtbar() && NEU[nr]) || BISHER[nr];

// Serien im Test: nur für Lehrkraft und Tester sichtbar, bis Andreas sie freigibt (dann Nummer hier entfernen).
const NUR_LEHRKRAFT = [];  // Serie 9 freigegeben (Andreas 13.12.2026 21:57): Schüler nur Abschnitt 1 + A1 (TEIL_FREI), Lehrkraft und Tester alles
const sichtbar = (nr) => serie(nr) && (!NUR_LEHRKRAFT.includes(nr) || vorab());

// Serien, die abschnittsweise freigegeben werden: Schüler sehen nur die freigegebenen Schritte (Lehrkraft und Tester alle).
// Andreas 13.12.2026: Serie 9, Abschnitt 1 (Auftakt, Einstieg mit Video 0, Skalarprodukt und Orthogonalität).
// Andreas 13.12.2026 abends: dazu Abituraufgabe A1 (Fahrplan Do 17.12.); aus dem Abitur-Fundus nur die freigegebenen Aufgaben.
// Andreas 15.12.2026: ganze Serie 9 bis 16.12. 11 Uhr nur für Lehrkraft und Tester, danach für alle (bis: Ende der Teilfreigabe).
const TEIL_FREI = { 9: { schritt: (x) => !x.abschnitt || x.abschnitt.startsWith('1 ') || x.id === 's9-16', fundus: ['ea-s9-abi1'], bis: '2026-12-16T11:00:00+01:00' } };
const nurFrei = (x, f) => (x.fundus ? { ...x, fundus: x.fundus.filter((a) => f.fundus.includes(a.kennung)), kennungen: (x.kennungen || []).filter((k) => f.fundus.includes(k)) } : x);
const teilFreiAktiv = (nr) => { const f = TEIL_FREI[nr]; return f && !vorab() && !(f.bis && Date.now() >= Date.parse(f.bis)) ? f : null; };
const freieSchritte = (nr, s) => {
  const f = teilFreiAktiv(nr);
  return f ? { ...s, schritte: s.schritte.filter(f.schritt).map((x) => nurFrei(x, f)) } : s;
};
// Musterlösungen im Lernweg (pruefen.js): solange die Teilfreigabe gilt, aus dem Abitur-Fundus nur die freigegebenen
// (Lösungs-id abiN ↔ Fundus-Kennung ea-sNN-abiN; die übrigen Schritte sehen Schüler ohnehin nicht).
export const loesungFrei = (nr, id) => { const f = teilFreiAktiv(nr); return !f || !/^abi\d+$/.test(id) || f.fundus.includes(`ea-s${nr}-${id}`); };

// Serie als PDF (Andreas 06.12.2026): die Fassung neben der Quelle, beim Hochladen nach kurs/serien/pdf/sNN.pdf gelegt.
// Sichtbar wie die Serie; ist die Serie neu gefasst (NEU), erst ab NEU_AB, damit PDF und Schritte zusammenpassen.
const PDF_SERIEN = [1, 2, 3, 4, 5, 6, 7, 8];  // Andreas 06.12.2026: Serien 1–7 neu gesetzt und abgenommen; Serie 9 ohne PDF
export const serienPdf = (nr) => PDF_SERIEN.includes(nr) && sichtbar(nr) && (!NEU[nr] || neuSichtbar())
  ? `kurs/serien/pdf/s${String(nr).padStart(2, '0')}.pdf` : null;

// serien und bald als Getter: die Anmeldung kann nach dem Laden der Seite noch kommen.
export const KURSE = THEMEN.map((t) => {
  const k = { ...t };
  Object.defineProperty(k, 'serien', { enumerable: true, get: () => t.serien.filter(sichtbar).map((nr) => ({ ...freieSchritte(nr, serie(nr)), bild: SERIENBILD[nr] || null })) });
  Object.defineProperty(k, 'bald', { enumerable: true, get: () => (t.bald || []).filter((b) => !(b.titel === 'Skalarprodukt' && sichtbar(9))) });
  return k;
});

export const PHASEN = { EP: 'Einführungsphase', Q: 'Qualifikationsphase' };
export const NIVEAUS = { GA: 'grundlegendes Anforderungsniveau', EA: 'erhöhtes Anforderungsniveau' };

// Hintergrund zu einer Leitfrage (aufklappbar am Schritt): kurze Sachinfos für Schüler, ohne Links
// (Andreas 15.12.2026: „Hier reichen die Hintergrundinformationen. Wir verlinken nichts weiter.“).
export const HINTERGRUND = {
  's9-14': {
    titel: 'Hintergrund zur Leitfrage',
    absaetze: [
      'Solarmodul: Ein Modul liefert am meisten Strom, wenn das Sonnenlicht senkrecht auftrifft. Fällt es schräg ein, verteilt sich dieselbe Lichtmenge auf eine größere Fläche. Entscheidend ist also der Winkel zwischen der Richtung des Sonnenlichts und dem Normalenvektor des Moduls.',
      'Für Hannover nennt der Solarrechner der EU 39° als beste Neigung: Ein Modul mit 1\u00a0kW Spitzenleistung liefert dann rund 1010\u00a0kWh im Jahr, flach liegend etwa 840\u00a0kWh, senkrecht an einer Hauswand nur etwa 730\u00a0kWh.',
      'Playlist: Musik-Apps beschreiben jeden Song durch viele Zahlen, zum Beispiel wie tanzbar, wie schnell oder wie laut er ist. Jeder Song ist also ein Vektor mit vielen Koordinaten. Zwei Songs gelten als ähnlich, wenn ihre Vektoren fast in dieselbe Richtung zeigen, also einen kleinen Winkel einschließen.',
    ],
  },
};

// Leitideen „So lernst du mit der App“, aufklappbar oben in jedem Thema (Andreas 16.12.2026, abgenommen: Wortlaut nicht ändern).
// Jeder Punkt: fetter Anfang, Text; link (freiwillig) steht direkt dahinter.
export const SO_LERNST_DU = {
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
};

// Themen, die noch kommen (nur Ankündigung): Frage, die das Thema später wirklich beantwortet
export const BALD = [
  { phase: 'Q', titel: 'Raumanschauung II', unter: 'Ebenen, Abstände, Winkel', bild: '1549310786-a634d453e653', frage: 'Wie steil ist das Glasdach?' },
  { phase: 'Q', titel: 'Von der Änderung zum Bestand', unter: 'Integralrechnung', bild: '1628835788312-41d61f5ddce8', frage: 'Der Tacho zeigt nur das Tempo. Wie weit ist der Wagen gefahren?' },
  { phase: 'Q', titel: 'Daten und Zufall I', unter: 'Bedingte Wahrscheinlichkeiten', bild: '1599493758596-fe2b083e3f0f', frage: 'Wie sicher ist ein positiver Schnelltest?' },
  { phase: 'EP', titel: 'Funktionen', unter: 'Ableitung und Kurvenuntersuchung', bild: '1627035983655-0ceec61bb733', frage: 'Wo ist die Achterbahn am steilsten – und wie steil?' },
];

// Fotos von Unsplash (Unsplash-Lizenz), lokal abgelegt, damit beim Öffnen keine Anfragen an fremde Server gehen
export const FOTO = (id) => `kurs/fotos/${id}.jpg`;
export const PHASENBILD = { EP: '1627035983655-0ceec61bb733', Q: '1525119488448-d549af0dc221' };
