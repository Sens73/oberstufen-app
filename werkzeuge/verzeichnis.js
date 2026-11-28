// Alle Werkzeuge. Ein Werkzeug ist ein Modul mit { id, titel, untertitel, montiere(panel, raum) }.
// Neue Werkzeuge (z. B. Figureneigenschaften) hier eintragen; die Kurs-App bindet sie über die id ein.
export const WERKZEUGE = [
  { id: 'kurs', titel: 'Kurs', laden: () => import('../kurs/werkzeug.js') },
  { id: 'werkstatt', titel: 'Werkstatt', laden: () => import('./werkstatt/werkzeug.js') },
  { id: 'vektoren', titel: 'Vektoren', laden: () => import('./vektoren/werkzeug.js') },
  { id: 'gerade', titel: 'Gerade', laden: () => import('./gerade/werkzeug.js') },
  { id: 'lagebeziehung', titel: 'Lagebeziehung', laden: () => import('./lagebeziehung/werkzeug.js') },
];
