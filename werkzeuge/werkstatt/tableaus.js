// Serien-Modus: vorbereitete Szenen zu Beispielen der EA-Serien 6–8 (Raumanschauung und Koordinatisierung I).
// Kennung ea-s<Serie>-b<Beispiel>; die Kurs-App verweist später über diese Kennungen.
// auswahl: Objekte, die beim Laden angehakt sind (passende Untersuchung erscheint sofort).
export const TABLEAUS = [
  { id: 'start', titel: 'Einstieg: Punkte und Vektoren', zeilen: ['A(2|1|3)', 'B(-1|4|2)', 'u = AB', 'v = OA', 'w = u + v'], hinweis: 'Lege eigene Objekte an oder ändere die Zeilen durch Anklicken.' },

  { id: 'ea-s6-gegenvektor', titel: 'Serie 6 · Vektor und Gegenvektor', zeilen: ['A(1|1|0)', 'B(3|2|2)', 'u = AB', 'n = BA'], auswahl: ['u'], hinweis: 'Vergleiche u⃗ und n⃗. Wähle u⃗ und untersuche den Gegenvektor; „Vektor als Pfeilklasse“ zeigt weitere Pfeile desselben Vektors.' },
  { id: 'ea-s6-b2', titel: 'Serie 6 · Beispiel 2: Viereck aus v⃗ und w⃗', zeilen: ['A(1|1|1)', 'v = (3|1|0)', 'w = (0|2|2)', 'OA1 = OA + v', 'OA3 = OA - v', 'OA2 = OA + w', 'OA4 = OA - w', 'p = A1A2', 'q = A4A3'], auswahl: ['p', 'q'], hinweis: 'Ändere v⃗ und w⃗: Was für ein Viereck ist A1A2A3A4 immer?' },
  { id: 'ea-s6-b5', titel: 'Serie 6 · Beispiel 5: Quadratische Pyramide', zeilen: ['A(0|0|0)', 'B(5|0|0)', 'C(5|5|0)', 'D(0|5|0)', 'S(2.5|2.5|4)'], hinweis: 'Drehe die Pyramide und lies die Koordinaten der Ecken ab.' },
  { id: 'ea-s6-b4', titel: 'Serie 6 · Beispiel 4: Dreieck im Raum', zeilen: ['A(3|2|4)', 'B(-2|-3|3)', 'C(-4|1|5)', 'c = AB', 'a = BC', 'b = CA'], hinweis: 'Drehe das Bild: Erst aus mehreren Richtungen wird die Lage der Punkte eindeutig.' },

  { id: 'ea-s7-b1', titel: 'Serie 7 · Beispiel 1: Addition, Ortsvektor', zeilen: ['P(1|2|3)', 'u = (4|-2|7)', 'OQ = OP + u'] },
  { id: 'ea-s7-b2', titel: 'Serie 7 · Beispiel 2: Ortsvektor', zeilen: ['P(1|2|3)', 'Q(3|4|-1)', 'R(-2|6|-5)', 'S(7|-1|1)', 't = PQ + RS', 'T = t'] },
  { id: 'ea-s7-b3', titel: 'Serie 7 · Beispiel 3: Dreieck und Parallelogramm', zeilen: ['A(6|2|1)', 'B(4|8|-2)', 'C(0|5|3)', 'OD = OA + BC'], auswahl: ['A', 'B'], hinweis: 'Bestimme die drei Seitenlängen mit „Abstand der Punkte“ (A, B; dann B, C; dann A, C).' },
  { id: 'ea-s7-b4', titel: 'Serie 7 · Beispiel 4: Parallelogramm?', zeilen: ['A(1|2|3)', 'B(3|-2|1)', 'C(0.25|2.7|9)', 'D(2.25|-1.3|7)', 'u = AB', 'v = DC'], auswahl: ['u', 'v'], hinweis: 'ABCD ist ein Parallelogramm, wenn AB⃗ = DC⃗ ist.' },
  { id: 'ea-s7-b5', titel: 'Serie 7 · Beispiel 5: Abstand zweier Punkte', zeilen: ['P(-6|-2|3)', 'Q(9|-2|11)'], auswahl: ['P', 'Q'] },
  { id: 'ea-s7-b6', titel: 'Serie 7 · Beispiel 6: Rechengesetze', zeilen: ['u = (0.2|1.6|3/5)', 'a = 5u', 'b = 2/3·(3/2·u)', 'c = 3·(2.7|-8.2|0.4) + 3·(1.3|-1.8|0.6)'] },
  { id: 'ea-s7-b7a', titel: 'Serie 7 · Beispiel 7a: kollineare Vektoren', zeilen: ['a = (4|-2|7)', 'b = 2a', 'c = -1/2·a'], auswahl: ['a', 'c'] },
  { id: 'ea-s7-b7b', titel: 'Serie 7 · Beispiel 7b: komplanarer Vektor', zeilen: ['a = (4|-2|7)', 'b = (1|-2|3)', 'c = a + 2b'], auswahl: ['a', 'b', 'c'] },
  { id: 'ea-s7-b7d', titel: 'Serie 7 · Beispiel 7d: Linearkombination', zeilen: ['u = (1|2|1)', 'v = (1|1|0)', 'w = (0|2|3)', 'a = (4|2|1)'], auswahl: ['u', 'v', 'w', 'a'] },

  { id: 'ea-s8-b1', titel: 'Serie 8 · Beispiel 1: Gerade zeichnen', zeilen: ['g: x = (2|3|0) + t·(1|2|0)', 'P1 = (2|3|0) + 1·(1|2|0)', 'P2 = (2|3|0) - 2·(1|2|0)'], hinweis: 'Die Gerade liegt in der x₁x₂-Ebene; schaue „von oben“. Die Punkte P1 und P2 gehören zu t = 1 und t = −2.' },
  { id: 'ea-s8-b2', titel: 'Serie 8 · Beispiel 2: Punktprobe', zeilen: ['g: x = (3|1|-2) + t·(5|2|-3)', 'A(-7|-5|8)', 'B(3|-2|5)'], auswahl: ['A', 'g'], hinweis: 'Danach B und g wählen.' },
  { id: 'ea-s8-b3', titel: 'Serie 8 · Beispiel 3: Parametergleichung', zeilen: ['A(1|-2|5)', 'B(4|6|-2)', 'g: x = OA + t·AB'] },
  { id: 'ea-s8-b4a', titel: 'Serie 8 · Beispiel 4a: Lagebeziehung', zeilen: ['g: x = (1|2|3) + r·(2|4|1)', 'h: x = (3|6|4) + t·(4|8|2)'], auswahl: ['g', 'h'] },
  { id: 'ea-s8-b4b', titel: 'Serie 8 · Beispiel 4b: Lagebeziehung', zeilen: ['g: x = (7|-2|2) + r·(2|3|1)', 'h: x = (4|-6|-1) + t·(1|1|2)'], auswahl: ['g', 'h'] },
  { id: 'ea-s8-b4c', titel: 'Serie 8 · Beispiel 4c: Lagebeziehung', zeilen: ['g: x = (3|6|4) + r·(4|8|2)', 'h: x = (1|0|3) + t·(-4|-6|2)'], auswahl: ['g', 'h'] },
  { id: 'ea-s8-b5', titel: 'Serie 8 · Beispiel 5: Spurpunkte einer Geraden', zeilen: ['g: x = (2|2|1) + t·(1|2|-1)', 'h: x = (2|2|3) + s·(2|-1|0)', 'E: x3 = 0', 'F: x2 = 0', 'G: x1 = 0'], auswahl: ['g', 'E'], hinweis: 'E, F und G sind die Koordinatenebenen (x₃ = 0, x₂ = 0, x₁ = 0); ihre Schnittpunkte mit g und h sind die Spurpunkte S₁₂, S₁₃ und S₂₃. Wähle nacheinander g oder h mit E, F oder G. Warum hat h keinen Schnittpunkt mit E?' },
  { id: 'ea-s8-a4', titel: 'Serie 8 · Aufgabe 4: Geradenschar (Regler a statt t)', zeilen: ['a = 1', 'g: x = (-a|1|-2) + r·(-1|4|2)', 'h: x = (2|6|4a) + s·(1|-1|-2)'], auswahl: ['g', 'h'], hinweis: 'Bewege den Regler für a und untersuche jeweils die Lage. Für welches a schneiden sich die Geraden? Die vollständige Fallunterscheidung zeigt das Register „Lagebeziehung“ (Aufgabe 4).' },
];
