// Klausurtraining (Andreas 11.12.2026): Probeklausuren, später Übungstests und Abfragen. Hier steht nur, was die App
// über jede Klausur wissen muss; Aufgaben, Musterlösung und Bewertungsbogen kommen aus kurs/klausuren/<kennung>.json
// (klausur_export.py aus den .tex-Dateien; das rote Raster der Musterlösung ist die einzige Quelle für die Punkte).
// Sichtbar für alle ab frei_ab, vorher nur für die Lehrkraft (Andreas 11.12.: Tester noch nicht). Neue Klausur: Eintrag hier + Export.
//   art: 'probeklausur' | 'uebungstest' | 'abfrage'      empfehlungen: Teilaufgabe → Schritte der Serien zum Üben
import { rolle } from './anmeldung.js';

export const ARTEN = {
  probeklausur: { titel: 'Probeklausuren', text: 'Unter Klausurbedingungen schreiben, hochladen, Rückmeldung mit Punkten bekommen.' },
  uebungstest: { titel: 'Übungstests', text: 'Kurze Tests zu einzelnen Serien.' },
  abfrage: { titel: 'Abfragen', text: 'Erkläre in eigenen Worten, was du gelernt hast.' },
};

export const KLAUSUREN = [
  {
    kennung: 'probeklausur-081226', art: 'probeklausur',
    titel: 'Probeklausur Vektoren und Geraden', serien: 'Serien 6–8', thema: 'ea-rk1',
    datum: '2026-12-15', frei_ab: '2026-12-15T07:30:00+01:00',
    dauer: '90 Minuten (zwei Unterrichtsstunden)',
    teile: 'Teil A (Aufgaben 1–3) ohne Hilfsmittel, Teil B (Aufgabe 4) mit GTR und Formelsammlung',
    // Vorschlag Claude 11.12.2026, Andreas prüft: wo man übt, wenn in einer Teilaufgabe BE fehlen
    empfehlungen: {
      '1a': [['s6-05', 'Serie 6, Beispiel 4: Punkte im Raum'], ['s6-07', 'Serie 6, Übungsaufgaben']],
      '1b': [['s6-06', 'Serie 6, Beispiel 5: Schrägbild'], ['s6-09', 'Serie 6, Übungsaufgaben']],
      '1c': [['s7-06', 'Serie 7, Beispiel 5: Abstand zweier Punkte'], ['s7-10', 'Serie 7: Abstände zwischen zwei Punkten']],
      '2a': [['s8-07', 'Serie 8, Beispiel 4: Lagebeziehungen'], ['s8-10', 'Serie 8: Lagebeziehungen untersuchen']],
      '2b': [['s7-17', 'Serie 7: Mittelpunkt einer Strecke'], ['s8-05', 'Serie 8, Beispiel 3: Parametergleichung'], ['s8-11', 'Serie 8: Geraden mit vorgegebener Lage']],
      3: [['s8-07', 'Serie 8, Beispiel 4: Lagebeziehungen'], ['s8-10', 'Serie 8: Lagebeziehungen untersuchen'], ['s7-14', 'Serie 7: Eigenschaften von Dreiecken']],
      '4a': [['s6-05', 'Serie 6, Beispiel 4: Punkte im Raum'], ['s7-06', 'Serie 7, Beispiel 5: Abstand zweier Punkte']],
      '4b': [['s8-19', 'Serie 8, Beispiel 5: Spurpunkte'], ['s8-13', 'Serie 8: Spurpunkte einer Geraden'], ['s8-04', 'Serie 8, Beispiel 2: Punktprobe']],
      '4c': [['s7-06', 'Serie 7, Beispiel 5: Abstand zweier Punkte'], ['s8-12', 'Serie 8: Geraden in Anwendungen']],
      '4d': [['s8-12', 'Serie 8: Geraden in Anwendungen'], ['s8-16', 'Serie 8: Abituraufgaben']],
    },
  },
];

export const frei = (k, jetzt = Date.now()) => rolle() === 'lehrer' || jetzt >= Date.parse(k.frei_ab);
export const sichtbare = () => KLAUSUREN.filter((k) => frei(k));
export const gibtEs = () => sichtbare().length > 0;
