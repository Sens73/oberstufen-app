// Eingabehilfe der Werkstatt: nur die Grundbausteine in Schulschreibweise, als Klappmenüs nach Gebieten.
// Kombinationen der Bausteine werden nicht eigens erklärt. Die Eingabe bleibt toleranter als die Hilfe.
// Ein Gebiet erscheint erst, wenn es Inhalte hat (Analysis und Stochastik folgen).

export const HILFE = [
  {
    gebiet: 'Analytische Geometrie',
    gruppen: [
      {
        titel: 'Punkte und Vektoren',
        eintraege: [
          { was: 'Punkt', beispiele: ['A(2|1|3)', 'A(2,1,3)'], wie: 'Großbuchstabe, dann die drei Koordinaten in Klammern.' },
          { was: 'Vektor zwischen zwei Punkten', beispiele: ['AB'], wie: 'Zwei Großbuchstaben: Pfeil von A nach B. Mit O vorn ist es der Ortsvektor, z. B. OA.' },
          { was: 'Vektor mit Namen', beispiele: ['u = (1|2|3)'], wie: 'Kleinbuchstabe, Gleichheitszeichen, Vektor.' },
          { was: 'Punkt über seinen Ortsvektor', beispiele: ['OC = OA + AB'], wie: 'Ein Punkt ist kein Vektor: Links steht der Ortsvektor OC, nicht C.' },
          { was: 'Vielfaches mit Schieberegler', beispiele: ['k·AB'], wie: 'Ein neuer Buchstabe wird zum Regler. „·“ darfst du als * tippen.' },
          { was: 'Länge (Betrag)', beispiele: ['|AB|'], wie: 'Vektor zwischen Betragsstrichen.' },
        ],
      },
      {
        titel: 'Geraden und Ebenen',
        eintraege: [
          { was: 'Gerade durch zwei Punkte', beispiele: ['g(A,B)'], wie: 'Stellt die Parametergleichung selbst auf, mit einem noch freien Parameter.' },
          { was: 'Gerade in Parameterform', beispiele: ['g: x = OA + t·AB'], wie: 'Jede Gerade bekommt ihren eigenen Parameter (t, s, …).' },
          { was: 'Ebene durch drei Punkte', beispiele: ['E(A,B,C)'], wie: 'Stellt die Parametergleichung selbst auf.' },
          { was: 'Ebene in Parameterform', beispiele: ['E: x = OA + r·AB + s·AC'], wie: 'Großbuchstabe als Name, zwei eigene Parameter.' },
          { was: 'Ebene in Koordinatenform', beispiele: ['E: 2x1 + x2 - x3 = 4'], wie: 'x1, x2, x3 mit Zahlen davor, rechts eine Zahl.' },
        ],
      },
      {
        titel: 'Untersuchen',
        eintraege: [
          { was: 'Punktprobe', beispiele: ['P auf g', 'P in E'], wie: 'Liegt der Punkt auf der Geraden oder in der Ebene? Mit Lösungsweg.' },
          { was: 'Lagebeziehung und Schnittpunkte', beispiele: [], wie: 'Erscheinen von selbst unter der Liste, sobald zwei Geraden oder Ebenen da sind; „Lösungsweg“ zeigt die Rechnung Schritt für Schritt.' },
        ],
      },
    ],
  },
];

export const REGELN = 'Koordinaten trennst du mit | oder Komma, Dezimalzahlen schreibst du mit Punkt (1.5). Mit Enter oder „Hinzufügen“ übernehmen; eine Zeile in der Liste antippen, um sie zu ändern.';

export const alleEintraege = () => HILFE.flatMap((b) => b.gruppen.flatMap((g) => g.eintraege));

const klein = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Gefilterter Baum: leere Gruppen und Gebiete fallen weg
export function hilfeFiltern(suche) {
  const q = klein(suche.trim());
  if (!q) return HILFE;
  return HILFE.map((b) => ({
    ...b,
    gruppen: b.gruppen
      .map((g) => ({ ...g, eintraege: g.eintraege.filter((e) => klein([b.gebiet, g.titel, e.was, e.wie, ...e.beispiele].join(' ')).includes(q)) }))
      .filter((g) => g.eintraege.length),
  })).filter((b) => b.gruppen.length);
}
