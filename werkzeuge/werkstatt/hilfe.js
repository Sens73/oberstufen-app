// Verzeichnis der Werkstatt (einziger Ort der Texte): Hilfe, Vorschläge beim Tippen und Katalogfunktionen lesen nur hier.
// Eingabehilfe: nur die Grundbausteine in Schulschreibweise, als Klappmenüs nach Gebieten.
// vorschlaege: [[Muster, Beschreibung]] für die Vorschläge beim Tippen (fehlt es: erstes Beispiel mit „was“).
// katalog: Katalogfunktion (Bauplan je Funktion, Andreas 09.12.2026) mit Suchwörtern, Serie und Vorlagen.
// Kombinationen der Bausteine werden nicht eigens erklärt. Die Hilfe belehrt nie, sie zeigt nur korrekte Schreibweisen. Die Eingabe bleibt toleranter als die Hilfe.
// Ein Gebiet erscheint erst, wenn es Inhalte hat (Stochastik folgt).

export const HILFE = [
  {
    gebiet: 'Analytische Geometrie',
    gruppen: [
      {
        titel: 'Punkte und Vektoren',
        eintraege: [
          { was: 'Punkt', beispiele: ['A(2|1|3)', 'A(2,1,3)'], wie: 'Name und drei Koordinaten.' },
          { was: 'Vektor zwischen zwei Punkten', beispiele: ['AB'], wie: 'Pfeil von A nach B; OA ist der Ortsvektor von A.', vorschlaege: [['OA', 'Ortsvektor von A'], ['AB', 'Verbindungsvektor von A nach B']] },
          { was: 'Vektor mit Namen', beispiele: ['u = (1|2|3)'], wie: 'Kleinbuchstabe als Name.' },
          { was: 'Punkt über seinen Ortsvektor', beispiele: ['OC = OA + AB'], wie: 'Der Ortsvektor des neuen Punktes als Summe von Vektoren.' },
          { was: 'Vielfaches mit Schieberegler', beispiele: ['k·AB'], wie: 'Ein neuer Buchstabe wird zum Schieberegler.', vorschlaege: [['k·AB', 'Vielfaches, k wird zum Regler'], ['OA + k·AB', 'Linearkombination']] },
          { was: 'Länge (Betrag)', beispiele: ['|AB|'], wie: 'Betrag eines Vektors.' },
          { was: 'Zahl als Regler', beispiele: ['a = 2'], wie: 'Ein Buchstabe mit Wert wird zum Schieberegler.' },
        ],
      },
      {
        titel: 'Geraden und Ebenen',
        eintraege: [
          { was: 'Gerade durch zwei Punkte', beispiele: ['g(A,B)'], wie: 'Die Parametergleichung entsteht von selbst.' },
          { was: 'Gerade in Parameterform', beispiele: ['g: x = OA + t·AB'], wie: 'Stützvektor plus Vielfaches des Richtungsvektors.' },
          { was: 'Ebene durch drei Punkte', beispiele: ['E(A,B,C)'], wie: 'Die Parametergleichung entsteht von selbst.' },
          { was: 'Ebene in Parameterform', beispiele: ['E: x = OA + r·AB + s·AC'], wie: 'Stützvektor plus Vielfache zweier Spannvektoren.' },
          { was: 'Ebene in Koordinatenform', beispiele: ['E: 2x1 + x2 - x3 = 4'], wie: 'Normalenvektor als Koeffizienten von x1, x2, x3.' },
        ],
      },
      {
        titel: 'Figuren',
        eintraege: [
          { was: 'Strecke', beispiele: ['Strecke AB'], wie: 'Verbindet zwei Punkte.' },
          { was: 'Dreieck, Viereck, Vieleck', beispiele: ['ABC', 'ABCD'], wie: 'Die Ecken der Reihe nach.' },
          { was: 'Punkt in der Ebene', beispiele: ['A(2|1)'], wie: 'Mit zwei Koordinaten zeichnet die Werkstatt eben.' },
        ],
      },
      {
        titel: 'Untersuchen',
        eintraege: [
          { was: 'Punktprobe', beispiele: ['P auf g', 'P in E'], wie: 'Liegt der Punkt auf der Geraden oder in der Ebene? Mit Lösungsweg.', vorschlaege: [['OP = g', 'Punktprobe: liegt P auf g?'], ['P auf E', 'Punktprobe in einer Ebene']] },
          {
            was: 'Spurpunkte', beispiele: ['Spurpunkte(g)'], wie: 'Schnittpunkte einer Geraden mit den drei Koordinatenebenen, mit Bild und Lösungsweg.',
            vorschlaege: [['Spurpunkte(…)', 'Spurpunkte einer Geraden']],
            katalog: { id: 'spurpunkte', aufruf: 'Spurpunkte(…)', suchwoerter: ['Spurpunkt', 'Durchstoßpunkt', 'Schnittpunkt mit Koordinatenebene', 'Koordinatenebene', 'S12', 'S13', 'S23'], serie: 'EA Serie 8', braucht: 'gerade' },
          },
          { was: 'Gleichung mit Vektoren', beispiele: ['AB = r·u + s·v', 'AB = DC'], vorschlaege: [['a = r·u + s·v', 'Gleichung: r und s werden bestimmt'], ['AB = DC', 'Vektoren vergleichen']], wie: 'Noch nicht festgelegte Buchstaben werden bestimmt; ohne sie ist die Gleichung wahr oder falsch.' },
          { was: 'Lagebeziehung und Schnittpunkte', beispiele: [], wie: 'Erscheinen von selbst unter der Liste, sobald zwei Geraden oder Ebenen da sind; „Lösungsweg“ zeigt die Rechnung Schritt für Schritt.' },
        ],
      },
      {
        titel: 'Skalarprodukt und Winkel',
        eintraege: [
          { was: 'Skalarprodukt', beispiele: ['u·v', 'AB·AC'], wie: 'Eine Zahl; null genau dann, wenn die Vektoren orthogonal sind.' },
          { was: 'Orthogonal?', beispiele: ['u ⊥ v', 'AB ⊥ AC'], wie: 'Prüft mit dem Skalarprodukt; auch für Geraden und Ebenen (g ⊥ h).' },
          { was: 'Winkel zwischen Vektoren', beispiele: ['winkel(u, v)', 'winkel(AB, AC)'], wie: 'Winkel zwischen 0° und 180°.' },
          { was: 'Schnittwinkel', beispiele: ['winkel(g, E)', 'Winkel zwischen g und E'], wie: 'Zwischen Geraden und Ebenen, höchstens 90°.' },
          { was: 'Normalenvektor', beispiele: ['normalenvektor(u, v)'], wie: 'Ein Vektor, der zu u und v orthogonal ist.' },
        ],
      },
    ],
  },
  {
    gebiet: 'Gleichungen',
    gruppen: [
      {
        titel: 'Gleichungen und Gleichungssysteme',
        eintraege: [
          { was: 'Gleichung', beispiele: ['x^2 = 4', '2x + 3 = 7'], wie: 'Gesucht ist x.' },
          { was: 'Gleichungssystem', beispiele: ['x1 + x2 - x3 = 2'], wie: 'Mehrere Gleichungen mit gemeinsamen Unbekannten bilden ein Gleichungssystem.' },
          { was: 'Gleichung mit Parameter', beispiele: ['x1 + r·x2 = 1'], wie: 'Ein neuer Buchstabe neben x1, x2 … wird zum Regler.' },
          { was: 'nichtlineares System', beispiele: ['x^2 + y^2 = 25'], wie: 'Auch mit Quadraten und Produkten; dazu eine zweite Gleichung, z. B. y = x + 1.' },
        ],
      },
    ],
  },
  {
    gebiet: 'Analysis',
    gruppen: [
      {
        titel: 'Funktionen',
        eintraege: [
          { was: 'Funktion', beispiele: ['f(x) = x^2 - 4'], wie: 'Potenz mit ^, Wurzel mit sqrt(x).' },
          { was: 'Funktionenschar', beispiele: ['f_t(x) = x^3 - 3t·x^2'], wie: 'Der Scharparameter wird zum Regler.' },
          { was: 'Ableitung', beispiele: ["f'(x)", "f''(x)"], wie: 'Mit Strich hinter dem Namen.' },
          { was: 'Funktionswert', beispiele: ['f(2)', "f'(1)"], wie: 'Funktion an einer Stelle.' },
          { was: 'Abschnittsweise definiert', beispiele: ['f(x) = x^2 für x < 1; 2x - 1 für x ≥ 1'], wie: 'Teile mit Strichpunkt trennen.' },
        ],
      },
      {
        titel: 'Gleichungen und Bedingungen',
        eintraege: [
          { was: 'Gleichung mit Funktionen', beispiele: ['f(x) = 0', "f'(x) = 0"], vorschlaege: [["f'(x) = 0", 'Gleichung lösen']], wie: 'Die Lösungen werden auf dem Graphen markiert.' },
          { was: 'Bedingung', beispiele: ['f(x) = ax^3 + bx^2 + cx + d', 'f(1) = 2', "f'(1) = 0"], vorschlaege: [['f(1) = 2', 'Bedingung (Ansatz mit a, b, c …)']], wie: 'Ansatz mit Buchstaben; die Bedingungen bestimmen sie.' },
        ],
      },
      {
        titel: 'Integrale',
        eintraege: [
          { was: 'Stammfunktion (unbestimmtes Integral)', beispiele: ['∫ x^2 dx', '∫ f(x) dx'], wie: 'Mit ∫ oder dem Wort integral; dx am Ende.' },
          { was: 'bestimmtes Integral', beispiele: ['∫_0^3 f(x) dx'], wie: 'Untere Grenze nach _, obere nach ^; die Fläche wird im Graphen markiert.' },
          { was: 'uneigentliches Integral', beispiele: ['lim b→∞ ∫_1^b 1/x^2 dx', 'lim u→0+ ∫_u^1 1/sqrt(x) dx', '∫_1^∞ 1/x^2 dx'], wie: 'Als Grenzwert: die Grenzvariable steht in der Grenze (1. Art: gegen ∞, 2. Art: gegen eine Stelle). Kurz geht auch ∞ als Grenze.' },
        ],
      },
      {
        titel: 'Grenzwerte',
        eintraege: [
          { was: 'Grenzwert', beispiele: ['lim x→1 f(x)', 'lim x→∞ f(x)'], wie: 'Mit lim, Variable, Pfeil (→ oder ->) und Stelle.' },
          { was: 'einseitiger Grenzwert', beispiele: ['lim x→1- f(x)', 'lim x→1+ f(x)'], wie: 'Minus: von links, Plus: von rechts.' },
          { was: 'Differenzenquotient', beispiele: ['lim h→0 (f(1+h) - f(1))/h'], wie: 'Grenzwert mit h.' },
        ],
      },
    ],
  },
];

export const REGELN = 'Koordinaten trennst du mit |, Dezimalzahlen schreibst du mit Komma (1,5) oder Punkt (1.5), Potenzen mit ^ (x^2). Mit Enter oder „Hinzufügen“ übernehmen; eine Zeile in der Liste antippen, um sie zu ändern. Tasten mit orangem Punkt bieten bei langem Druck weitere Formen an. Erkennt die Werkstatt, was du schreibst (z. B. g:), schlägt sie die ganze Form vor: antippen oder Tab.';

export const alleEintraege = () => HILFE.flatMap((b) => b.gruppen.flatMap((g) => g.eintraege));

// Vorschläge beim Tippen, aus denselben Einträgen wie die Hilfe: [Muster, Beschreibung, Suchwörter]
export const vorschlagListe = () => alleEintraege().flatMap((e) => (e.vorschlaege || [[e.beispiele[0], e.was]]).filter(([p]) => p).map(([p, d]) => [p, d, e.katalog ? e.katalog.suchwoerter : []]));

// Katalogfunktionen (für Palette und Hilfe)
export const katalogEintraege = () => alleEintraege().filter((e) => e.katalog);

const klein = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Gefilterter Baum: leere Gruppen und Gebiete fallen weg
export function hilfeFiltern(suche) {
  const q = klein(suche.trim());
  if (!q) return HILFE;
  return HILFE.map((b) => ({
    ...b,
    gruppen: b.gruppen
      .map((g) => ({ ...g, eintraege: g.eintraege.filter((e) => klein([b.gebiet, g.titel, e.was, e.wie, ...e.beispiele, ...(e.katalog ? e.katalog.suchwoerter : [])].join(' ')).includes(q)) }))
      .filter((g) => g.eintraege.length),
  })).filter((b) => b.gruppen.length);
}
