// Erklärvideos zu Schritten der Serien, getrennt von serien.js (das serien_einlesen.py neu schreibt).
// Schlüssel: Schritt-Kennung aus serien.js (z. B. s8-07 = Serie 8, Beispiel 4). youtube = Video-ID; leer → Platzhalter.
// ab (freiwillig): vorher sieht das Video nur die Lehrkraft (Andreas 06.12.2026: Video zu 4a mit der neuen Serie 8 ab Mo 07.12., 21 Uhr).
export const VIDEOS = {
  's8-07': [{ titel: 'Video zu 4a: Lage zweier Geraden mit kollinearen Richtungsvektoren', youtube: 'RvuD1-InbW0', ab: '2026-12-07T21:00:00+01:00' }],
  's8-19': [{ titel: 'Video zu Beispiel 5: Spurpunkte einer Geraden', youtube: 'Vd2J7a8WOQ8', ab: '2026-12-07T21:00:00+01:00' }],
  // Serie 9, Abschnitt 1 (Andreas 13.12.2026): Einstieg (Video 0) und Beispiele 1.1, 1.2
  's9-19': [{ titel: 'Video 0: Kann man Vektoren multiplizieren?', youtube: '8VTX4xvomT8' }],
  's9-20': [{ titel: 'Video zu Beispiel 1.1: Rechter Winkel im Dreieck', youtube: 'kGk8SBS7aZQ' }],
  's9-21': [{ titel: 'Video zu Beispiel 1.2: Zwei kleine Beweise', youtube: '-cKBWAABAbQ' }],
  // Serie 9, Abschnitte 2 und 3 (Andreas 15.12.2026): Schüler ab 16.12. 11 Uhr, Lehrkraft und Tester sofort
  's9-30': [{ titel: 'Video zu Beispiel 2.1: Normalenvektor bestimmen', youtube: 'fuqyyRbMPK4', ab: '2026-12-16T11:00:00+01:00' }],
  's9-31': [{ titel: 'Video zu Beispiel 3.1: Winkel zwischen zwei Vektoren', youtube: 'Mz6J5SWwMMQ', ab: '2026-12-16T11:00:00+01:00' }],
  's9-32': [{ titel: 'Video zu Beispiel 3.2: Winkel in einer Pyramide', youtube: 'wAEEi2ihp_4', ab: '2026-12-16T11:00:00+01:00' }],
  's9-33': [{ titel: 'Video zu Beispiel 3.3: Aufschlag beim Tennis', youtube: 'Rkyeczu_vU8', ab: '2026-12-16T11:00:00+01:00' }],
  // Serie 9, Abschnitt 4 und Entdecken (Andreas 17.12.2026)
  's9-28': [{ titel: 'Video zu Beispiel 4.1: Schnittwinkel zweier Geraden', youtube: 'NNRbPbC6PDs' }],
  's9-34': [{ titel: 'Video zu Beispiel 4.2: Bohrkanal einer Geothermieanlage', youtube: '94sul0ThH10' }],
  's9-15': [
    { titel: 'Video zu E1: Warum ist das Skalarprodukt orthogonaler Vektoren null?', youtube: '7GOkw61BEHE' },
    { titel: 'Video zu E2: Ein Skalarprodukt, zwei Wege', youtube: '3D1M9cPOGks' },
    { titel: 'Video zu E3: Die Cauchy-Schwarz-Ungleichung', youtube: 'v6TOyIarTVM' },
  ],
};
