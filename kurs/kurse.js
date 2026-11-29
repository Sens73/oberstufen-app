// Kursinhalte. Ein Kurs gehört zu Phase (EP, Q) und Niveau (GA, EA) und besteht aus Serien mit
// einem linearen Verlauf von Schritten. Schrittarten:
//   video    { youtube: 'ID' | null }            Video (YouTube nicht gelistet, über youtube-nocookie)
//   wissen   { text }                             Wissenskasten der Serie
//   beispiel { text, tableau, hilfen: [...] }     Beispiel mit gestuften Hilfen; tableau öffnet den Vektorraum
//   aufgabe  { text, hilfen? }                    Übungsaufgaben (Arbeitsblatt der Serie)
//   test     {}                                   Selbsttest (folgt)
// Jeder Schritt hat eine feste id; der Fortschritt wird über kurs-id/schritt-id gespeichert.

export const KURSE = [
  {
    id: 'ea-rk1', phase: 'Q', niveau: 'EA', jahrgang: 'Abitur 2028',
    titel: 'Raumanschauung und Koordinatisierung I', kurz: 'Raumanschauung I', motiv: 'geraden',
    bild: '1690395782424-81ae275080aa', frage: 'Wie sagt man einer Drohne ganz genau, wohin sie fliegen soll?',
    beschreibung: 'Vektoren, Punkte im Raum, Rechnen mit Vektoren, Geraden und ihre Lagebeziehungen.',
    serien: [
      {
        nr: 6, titel: 'Vektoren und Punkte im Raum', motiv: 'vektoren',
        bild: '1604285861770-54cb117a3f5a', frage: 'Wo genau ist das Flugzeug – und wohin fliegt es?',
        ziele: ['Vektoren und Gegenvektoren erkennen', 'Punkte im räumlichen Koordinatensystem darstellen', 'Lage von Punkten untersuchen'],
        schritte: [
          { id: 's6-video', art: 'video', titel: 'Vorlesung 06: Vektoren und Punkte im Raum', youtube: null },
          { id: 's6-b1', art: 'beispiel', titel: 'Beispiel 1: Vektoren und Gegenvektoren', text: 'Welche Pfeile stellen denselben Vektor dar, welche sind Gegenvektoren?', tableau: 'ea-s6-gegenvektor',
            hilfen: ['Pfeile gehören zum selben Vektor, wenn sie gleich lang, parallel und gleich gerichtet sind.', 'Ein Gegenvektor ist gleich lang und parallel, zeigt aber in die entgegengesetzte Richtung.', 'Öffne das Tableau: u⃗ = AB⃗ und n⃗ = BA⃗ sind Gegenvektoren, es gilt n⃗ = −u⃗.'] },
          { id: 's6-b2', art: 'beispiel', titel: 'Beispiel 2: Viereck aus v⃗ und w⃗', text: 'A wird durch v⃗ und −v⃗ sowie durch w⃗ und −w⃗ abgebildet. Was für ein Viereck entsteht?', tableau: 'ea-s6-b2',
            hilfen: ['Wo liegt A im Vergleich zu A1 und A3?', 'A ist Mittelpunkt der Strecken A1A3 und A2A4: Die Diagonalen halbieren sich.', 'Ein Viereck, dessen Diagonalen sich halbieren, ist ein Parallelogramm. Im Tableau: p⃗ = A1A2⃗ und q⃗ = A4A3⃗ sind gleich.'] },
          { id: 's6-b3', art: 'beispiel', titel: 'Beispiel 3: Lampe an zwei Schnüren', text: 'Eine Lampe (5 kg) wird mit etwa 50 N von der Erde angezogen. Bestimme die Kräfte F⃗₁ und F⃗₂ in den beiden Aufhängeschnüren für α = 30°.',
            hilfen: ['Die Gewichtskraft (50 N, senkrecht nach unten) wird auf die beiden Schnüre verteilt: Sie ist die Summe F⃗₁ + F⃗₂. Zeichne das Kräfteparallelogramm, α ist der Winkel zwischen Schnur und Waagerechter.', 'Aus Symmetriegründen ist |F⃗₁| = |F⃗₂|, und jede Schnur trägt die Hälfte der senkrechten Last: F₁,y = 25 N.', 'Im Dreieck gilt sin 30° = F₁,y / |F⃗₁|, also |F⃗₁| = 25 N / 0,5 = 50 N. Beide Schnüre ziehen mit je 50 N, so stark wie die Gewichtskraft selbst.'] },
          { id: 's6-b4', art: 'beispiel', titel: 'Beispiel 4: Dreieck im Raum', text: 'Zeichne das Dreieck mit A(3 | 2 | 4), B(−2 | −3 | 3) und C(−4 | 1 | 5).', tableau: 'ea-s6-b4',
            hilfen: ['Gehe vom Ursprung zuerst in x₁-, dann in x₂-, dann in x₃-Richtung (Koordinatenzug).', 'Drehe das Bild im Vektorraum: Aus einer Richtung allein lässt sich ein Punkt im Schrägbild nicht eindeutig ablesen.'] },
          { id: 's6-b5', art: 'beispiel', titel: 'Beispiel 5: Quadratische Pyramide', text: 'Zeichne eine quadratische Pyramide mit der Kantenlänge 5 cm und der Höhe 4 cm in ein Koordinatensystem und bestimme die Koordinaten aller Eckpunkte.', tableau: 'ea-s6-b5',
            hilfen: ['Lege die Grundfläche in die x₁x₂-Ebene, eine Ecke in den Ursprung, die Kanten entlang der Achsen.', 'Grundfläche: A(0 | 0 | 0), B(5 | 0 | 0), C(5 | 5 | 0), D(0 | 5 | 0).', 'Die Spitze liegt 4 cm über dem Mittelpunkt der Grundfläche: S(2,5 | 2,5 | 4). Andere Lagen sind auch richtig, dann ändern sich die Koordinaten.'] },
          { id: 's6-ueb', art: 'aufgabe', titel: 'Übungsaufgaben der Serie 6', text: 'Bearbeite die Übungsaufgaben auf dem Arbeitsblatt der Serie 6.' },
          { id: 's6-frage', art: 'frage', titel: 'Zurück zur Einstiegsfrage', text: 'Wo genau ist das Flugzeug – und wohin fliegt es?', hilfen: ['Die Lage beschreiben drei Koordinaten: ein Punkt P(x₁ | x₂ | x₃) im Raum.', 'Die Flugrichtung und die Strecke, die es in einer bestimmten Zeit zurücklegt, beschreibt ein Vektor: Er sagt, wie weit es in jede Achsenrichtung fliegt.'] },
        ],
      },
      {
        nr: 7, titel: 'Vektoren: Rechenoperationen', motiv: 'rechnen',
        bild: '1688880733698-47eb42a96f88', frage: 'Motor und Strömung schieben die Fähre. Wohin fährt sie wirklich?',
        ziele: ['Vektoren addieren, subtrahieren und vervielfachen', 'Orts- und Verbindungsvektoren nutzen', 'kollinear, komplanar, Linearkombination'],
        schritte: [
          { id: 's7-video-a', art: 'video', titel: 'Vorlesung 07: Vektoren im Koordinatensystem', youtube: null },
          { id: 's7-b1', art: 'beispiel', titel: 'Beispiel 1: Addition, Ortsvektor', text: 'P(1 | 2 | 3), u⃗ = (4 | −2 | 7)ᵀ. Bestimme Q mit OP⃗ + u⃗ = OQ⃗.', tableau: 'ea-s7-b1',
            hilfen: ['Addiere komponentenweise.', 'OQ⃗ = (1+4 | 2−2 | 3+7)ᵀ.', 'Q(5 | 0 | 10).'] },
          { id: 's7-b2', art: 'beispiel', titel: 'Beispiel 2: Ortsvektor', text: 'Bestimme T, zu dem t⃗ = PQ⃗ + RS⃗ Ortsvektor ist.', tableau: 'ea-s7-b2',
            hilfen: ['Berechne zuerst PQ⃗ und RS⃗ („Spitze minus Fuß“).', 'PQ⃗ = (2 | 2 | −4)ᵀ, RS⃗ = (9 | −7 | 6)ᵀ.', 'T(11 | −5 | 2).'] },
          { id: 's7-b3', art: 'beispiel', titel: 'Beispiel 3: Dreieck und Parallelogramm', text: 'Zeige, dass ABC gleichschenklig ist, und ergänze zu einem Parallelogramm.', tableau: 'ea-s7-b3',
            hilfen: ['Berechne die drei Seitenlängen |AB⃗|, |BC⃗|, |AC⃗|.', 'Zwei Seiten sind gleich lang, die dritte nicht.', 'Für das Parallelogramm ABCD gilt OD⃗ = OA⃗ + BC⃗.'] },
          { id: 's7-video-b', art: 'video', titel: 'Vorlesung 08: Kollineare und komplanare Vektoren', youtube: null },
          { id: 's7-b4', art: 'beispiel', titel: 'Beispiel 4: Parallelogramm?', text: 'Sind A, B, C, D die aufeinanderfolgenden Ecken eines Parallelogramms?', tableau: 'ea-s7-b4',
            hilfen: ['ABCD ist ein Parallelogramm, wenn AB⃗ = DC⃗ gilt.', 'Vergleiche AB⃗ und DC⃗ im Tableau.'] },
          { id: 's7-b5', art: 'beispiel', titel: 'Beispiel 5: Abstand zweier Punkte', text: 'Bestimme den Abstand von P(−6 | −2 | 3) und Q(9 | −2 | 11).', tableau: 'ea-s7-b5',
            hilfen: ['Der Abstand ist die Länge des Verbindungsvektors.', 'PQ⃗ = (15 | 0 | 8)ᵀ.', '|PQ⃗| = √(225 + 0 + 64) = 17.'] },
          { id: 's7-b6', art: 'beispiel', titel: 'Beispiel 6: Rechengesetze', text: 'Vereinfache: a) 5·(0,2 | 1,6 | 3/5)ᵀ  b) 2/3·[3/2·(0,2 | 1,6 | 3/5)ᵀ]  c) 3·(2,7 | −8,2 | 0,4)ᵀ + 3·(1,3 | −1,8 | 0,6)ᵀ', tableau: 'ea-s7-b6',
            hilfen: ['Ein Vielfaches multipliziert jede Koordinate: a) 5·(0,2 | 1,6 | 3/5)ᵀ = (1 | 8 | 3)ᵀ.', 'b) Assoziativgesetz: 2/3·(3/2·u⃗) = (2/3·3/2)·u⃗ = 1·u⃗, also bleibt (0,2 | 1,6 | 3/5)ᵀ.', 'c) Distributivgesetz: 3·a⃗ + 3·b⃗ = 3·(a⃗ + b⃗) = 3·(4 | −10 | 1)ᵀ = (12 | −30 | 3)ᵀ. Im Tableau kannst du alle drei Ergebnisse ansehen.'] },
          { id: 's7-b7', art: 'beispiel', titel: 'Beispiel 7: Linearkombination', text: 'Stelle a⃗ = (4 | 2 | 1)ᵀ als Linearkombination der drei Vektoren dar.', tableau: 'ea-s7-b7d',
            hilfen: ['Ansatz a⃗ = r·u⃗ + s·v⃗ + t·w⃗, komponentenweise ein Gleichungssystem.', 'Eliminiere zuerst r.', 'a⃗ = −8·u⃗ + 12·v⃗ + 3·w⃗.'] },
          { id: 's7-ueb', art: 'aufgabe', titel: 'Übungsaufgaben aus dem Lehrbuch (Serie 7)', text: 'Bearbeite die Lehrbuchaufgaben auf dem Arbeitsblatt der Serie 7.' },
          { id: 's7-frage', art: 'frage', titel: 'Zurück zur Einstiegsfrage', text: 'Motor und Strömung schieben die Fähre. Wohin fährt sie wirklich?', hilfen: ['Die Fähre bewegt sich durch ihren Motor (ein Vektor) und wird zugleich von der Strömung versetzt (ein zweiter Vektor).', 'Die tatsächliche Fahrt ist die Summe beider Vektoren: Pfeile hintereinander gesetzt. Steuert sie quer zum Fluss, kommt sie flussabwärts versetzt an. Will sie genau gegenüber ankommen, muss sie schräg gegen die Strömung steuern.'] },
        ],
      },
      {
        nr: 8, titel: 'Geraden und Lagebeziehungen', motiv: 'geraden',
        bild: '1777872642124-537c3795db62', frage: 'Die Kondensstreifen kreuzen sich. Wären die Flugzeuge zusammengestoßen?',
        ziele: ['Geraden in Parameterform angeben, Punktprobe', 'Lage zweier Geraden bestimmen, Schnittpunkt', 'Spurpunkte'],
        schritte: [
          { id: 's8-wissen1', art: 'wissen', titel: 'Wissen 1: Parametergleichung einer Geraden', text: 'g: x⃗ = OA⃗ + t·AB⃗. Für jeden Wert des Parameters t erhält man den Ortsvektor eines Punktes P der Geraden.', tableau: 'ea-s8-b3' },
          { id: 's8-b1', art: 'beispiel', titel: 'Beispiel 1: Gerade zeichnen', text: 'Zeichne g: x⃗ = (2 | 3)ᵀ + t·(1 | 2)ᵀ und bestimme drei Geradenpunkte.', tableau: 'ea-s8-b1',
            hilfen: ['Setze für t einfache Werte ein, z. B. 0, 1, −2.', 'Die Punkte liegen alle auf einer Linie durch (2 | 3).'] },
          { id: 's8-b2', art: 'beispiel', titel: 'Beispiel 2: Punktprobe', text: 'Liegen A(−7 | −5 | 8) und B(3 | −2 | 5) auf g?', tableau: 'ea-s8-b2',
            hilfen: ['Setze OA⃗ für x⃗ ein und löse jede Koordinate nach t auf.', 'Bei A liefern die Koordinaten verschiedene Werte für t.', 'Weder A noch B liegt auf g.'] },
          { id: 's8-b3', art: 'beispiel', titel: 'Beispiel 3: Parametergleichung bestimmen', text: 'Gerade durch A(1 | −2 | 5) und B(4 | 6 | −2).', tableau: 'ea-s8-b3',
            hilfen: ['Stützvektor OA⃗, Richtungsvektor AB⃗.', 'AB⃗ = (3 | 8 | −7)ᵀ.'] },
          { id: 's8-wissen2', art: 'wissen', titel: 'Wissen 2: Lagebeziehungen zweier Geraden', text: 'Zwei Fragen entscheiden: (1) Sind die Richtungsvektoren kollinear? (2) Gibt es gemeinsame Punkte?', tableau: 'ea-s8-b4b' },
          { id: 's8-b4', art: 'beispiel', titel: 'Beispiel 4: Lagebeziehungen', text: 'Untersuche die Lage von g und h in a), b), c).', tableau: 'ea-s8-b4b',
            hilfen: ['Prüfe zuerst, ob die Richtungsvektoren kollinear sind.', 'Nicht kollinear: gleichsetzen und das Gleichungssystem lösen.', 'a) identisch, b) schneiden sich in S(5 | −5 | 1), c) windschief.'] },
          { id: 's8-a4', art: 'beispiel', titel: 'Vertiefung: Geradenschar (Aufgabe 4)', text: 'Für welche Werte schneiden sich die Geraden, für welche sind sie windschief?', tableau: 'ea-s8-a4',
            hilfen: ['Die Richtungsvektoren hängen nicht vom Parameter ab: Prüfe zuerst Kollinearität.', 'Beim Gleichsetzen bleibt eine Bedingung an den Parameter übrig.', 'Nur für den Wert −1 schneiden sich die Geraden; sonst sind sie windschief.'] },
          { id: 's8-ueb', art: 'aufgabe', titel: 'Vertiefende Übungsaufgaben und Abituraufgaben', text: 'Bearbeite die vertiefenden Aufgaben und die Abituraufgaben (Prüfungsteil A) der Serie 8.' },
          { id: 's8-test', art: 'test', titel: 'Selbsttest Serie 8', text: 'Kurzer Test mit sofortiger Rückmeldung (folgt).' },
          { id: 's8-frage', art: 'frage', titel: 'Zurück zur Einstiegsfrage', text: 'Die Kondensstreifen kreuzen sich. Wären die Flugzeuge zusammengestoßen?', tableau: 'ea-s8-b4c', hilfen: ['Jede Flugbahn ist eine Gerade im Raum. Im Foto sehen wir nur ein Bild davon, so wie im Schrägbild.', 'Dass sich die Streifen im Bild kreuzen, heißt nicht, dass sich die Geraden schneiden: Sie können windschief sein, also in verschiedenen Höhen aneinander vorbeilaufen.', 'Erst die Rechnung (Lagebeziehung) entscheidet. Und selbst bei einem Schnittpunkt müssten beide Flugzeuge zur selben Zeit dort sein.'] },
          { id: 'kurs-frage', art: 'frage', titel: 'Zurück zur Frage des Themas', text: 'Wie sagt man einer Drohne ganz genau, wohin sie fliegen soll?', hilfen: ['Startpunkt als Punkt im Raum, Flugrichtung als Vektor.', 'Die ganze Flugbahn ist eine Gerade: x⃗ = OA⃗ + t·AB⃗, der Parameter t ist dabei wie die Flugzeit.'] },
        ],
      },
    ],
  },
];

export const PHASEN = { EP: 'Einführungsphase', Q: 'Qualifikationsphase' };
export const NIVEAUS = { GA: 'grundlegendes Anforderungsniveau', EA: 'erhöhtes Anforderungsniveau' };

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
