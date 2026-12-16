// Alle Werkzeuge. Ein Werkzeug ist ein Modul mit { id, titel, untertitel, montiere(panel, raum) }.
// Neue Werkzeuge (z. B. Figureneigenschaften) hier eintragen; die Kurs-App bindet sie über die id ein.
import { gibtEs } from '../kurs/klausuren.js';
import { vorab, rolle } from '../kurs/anmeldung.js';

export const WERKZEUGE = [
  { id: 'kurs', titel: 'Kurs', laden: () => import('../kurs/werkzeug.js') },
  { id: 'werkstatt', titel: 'Werkstatt', laden: () => import('./werkstatt/werkzeug.js') },
  { id: 'fahrplan', titel: 'Fahrplan', laden: () => import('../kurs/fahrplan.js') },
  // Lernen (Andreas 16.12.2026): Lernstrategien für alle Themen, zuerst „So lernst du mit der App“
  { id: 'lernen', titel: 'Lernen', laden: () => import('../kurs/lernen.js') },
  // Klausurtraining (Andreas 11.12.2026): nur sichtbar, wenn es eine freigeschaltete Klausur gibt (Lehrkraft/Tester: immer)
  { id: 'klausurtraining', titel: 'Klausurtraining', laden: () => import('../kurs/klausurtraining.js'), sichtbar: gibtEs },
  // News und Feedback (Andreas 15.12.2026): nur Tester und Lehrkraft; Schüler sehen nur vollständige Serien, ihnen reicht der Fahrplan
  { id: 'neu', titel: 'News', laden: () => import('../kurs/neu.js'), sichtbar: vorab, nurVorab: true },
  { id: 'feedback', titel: 'Feedback', laden: () => import('../kurs/feedback.js'), sichtbar: vorab, nurVorab: true },
  // Lehrerzimmer (Andreas 16.12.2026): Kursstand je Serie und Schülerseite, nur für die Lehrkraft
  { id: 'lehrerzimmer', titel: 'Lehrerzimmer', laden: () => import('../kurs/lehrerzimmer.js'), sichtbar: () => rolle() === 'lehrer', nurVorab: true },
];
