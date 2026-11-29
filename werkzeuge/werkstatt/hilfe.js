// Eingabehilfe der Werkstatt: eine durchsuchbare Übersicht, jedes Beispiel antippbar.
// Neue Eingabearten hier ergänzen (eine Zeile je Eingabeart), dann erscheinen sie automatisch in der Hilfe.

export const HILFE = [
  { gruppe: 'Punkte und Vektoren', was: 'Punkt', beispiele: ['A(2|1|3)', 'A(2,1,3)', 'Punkt A 2 1 3'], wie: 'Großbuchstabe, dann drei Koordinaten in Klammern.' },
  { gruppe: 'Punkte und Vektoren', was: 'Ortsvektor', beispiele: ['OA'], wie: 'O und der Punktname; braucht den Punkt A.' },
  { gruppe: 'Punkte und Vektoren', was: 'Verbindungsvektor', beispiele: ['AB', 'Vektor AB'], wie: 'Zwei Punktnamen: Pfeil von A nach B.' },
  { gruppe: 'Punkte und Vektoren', was: 'Vektor mit Namen', beispiele: ['u = (1|2|3)', 'v = AB'], wie: 'Kleinbuchstabe, Gleichheitszeichen, Vektor.' },
  { gruppe: 'Punkte und Vektoren', was: 'Punkt aus Vektoren', beispiele: ['C = OA + AB'], wie: 'Großbuchstabe = Ortsvektor des neuen Punktes.' },
  { gruppe: 'Rechnen', was: 'Summe, Differenz, Vielfaches', beispiele: ['u + v', '3u - 2v', 'OA + 2·AB'], wie: '„·“ darfst du als * tippen oder weglassen: 3u.' },
  { gruppe: 'Rechnen', was: 'Vielfaches mit Schieberegler', beispiele: ['k·AB', 'OA + k·AB'], wie: 'Ein neuer Buchstabe wird zum Regler.' },
  { gruppe: 'Rechnen', was: 'Zahl als Regler', beispiele: ['a = 2'], wie: 'Kleinbuchstabe = Zahl; mit dem Regler veränderbar.' },
  { gruppe: 'Rechnen', was: 'Länge (Betrag)', beispiele: ['|AB|', '|u|'], wie: 'Vektor zwischen Betragsstrichen.' },
  { gruppe: 'Geraden', was: 'Gerade durch zwei Punkte', beispiele: ['g(A,B)', 'g durch A und B', 'Gerade AB'], wie: 'Stellt die Parametergleichung selbst auf.' },
  { gruppe: 'Geraden', was: 'Gerade in Parameterform', beispiele: ['g: x = OA + t·AB', 'g: x = (1|2|3) + t·(2|0|1)', 'g(A,B): x = OA + t·AB'], wie: 'Name, Doppelpunkt, x = Stützvektor + Parameter · Richtungsvektor.' },
  { gruppe: 'Ebenen', was: 'Ebene durch drei Punkte', beispiele: ['E(A,B,C)', 'E durch A, B und C', 'Ebene ABC'], wie: 'Stellt die Parametergleichung selbst auf.' },
  { gruppe: 'Ebenen', was: 'Ebene in Parameterform', beispiele: ['E: x = OA + r·AB + s·AC'], wie: 'Großbuchstabe, zwei Parameter r und s.' },
  { gruppe: 'Ebenen', was: 'Ebene in Koordinatenform', beispiele: ['E: 2x1 + x2 - x3 = 4'], wie: 'x1, x2, x3 mit Zahlen davor, rechts eine Zahl.' },
  { gruppe: 'Untersuchen', was: 'Punktprobe', beispiele: ['OP = g', 'P auf g', 'P in E'], wie: 'Liegt der Punkt auf der Geraden oder in der Ebene? Mit Lösungsweg.' },
  { gruppe: 'Untersuchen', was: 'Lagebeziehung und Schnittpunkte', beispiele: [], wie: 'Erscheinen von selbst unter der Liste, sobald zwei Geraden oder Ebenen da sind; „Lösungsweg“ zeigt die Rechnung Schritt für Schritt.' },
];

export const REGELN = 'Koordinaten trennst du mit | oder Komma, Dezimalzahlen schreibst du mit Punkt (1.5). Mit Enter oder „Hinzufügen“ übernehmen; eine Zeile in der Liste antippen, um sie zu ändern.';

const klein = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function hilfeFiltern(suche) {
  const q = klein(suche.trim());
  if (!q) return HILFE;
  return HILFE.filter((h) => klein([h.gruppe, h.was, h.wie, ...h.beispiele].join(' ')).includes(q));
}
