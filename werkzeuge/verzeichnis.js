// Alle Werkzeuge. Ein Werkzeug ist ein Modul mit { id, titel, untertitel, montiere(panel, raum) }.
// Neue Werkzeuge (z. B. Figureneigenschaften) hier eintragen; die Kurs-App bindet sie über die id ein.
import { gibtEs } from '../kurs/klausuren.js';

export const WERKZEUGE = [
  { id: 'kurs', titel: 'Kurs', laden: () => import('../kurs/werkzeug.js') },
  { id: 'werkstatt', titel: 'Werkstatt', laden: () => import('./werkstatt/werkzeug.js') },
  { id: 'fahrplan', titel: 'Fahrplan', laden: () => import('../kurs/fahrplan.js') },
  // Klausurtraining (Andreas 11.12.2026): nur sichtbar, wenn es eine freigeschaltete Klausur gibt (Lehrkraft/Tester: immer)
  { id: 'klausurtraining', titel: 'Klausurtraining', laden: () => import('../kurs/klausurtraining.js'), sichtbar: gibtEs },
  { id: 'neu', titel: 'News', laden: () => import('../kurs/neu.js') },
];
