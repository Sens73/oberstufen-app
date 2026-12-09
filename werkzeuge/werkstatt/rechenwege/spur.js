// Katalogfunktion Spurpunkte(g): Schnittpunkte einer Geraden mit den drei Koordinatenebenen.
// Bauplan: project-files „Bauplan Spurpunkte (Katalogfunktion 1)“, freigegeben von Andreas am 09.12.2026.
// Vorbild für den Rechenweg: Musterlösung EA Serie 8, Beispiel 5 a) (Reihenfolge S12, S13, S23; Parameter
// in eigener Zeile ohne Kasten; „f. A.“ bzw. „w. A.“; Antwortsatz ohne Folgepfeil).
// Je Ebene genau ein Befund: Punkt, parallel (kein Spurpunkt) oder die Gerade liegt in der Ebene.
import * as V from '../../../kern/vektor.js';
import { Weg } from '../../../kern/weg.js';
import { math, row, mi, mo, mn, mtext, zahl, linear, spalte, vielfaches, sp } from '../../../kern/mathml.js';

const m = (x) => math(x);
// k = Index der Koordinate, die null wird; idx = Name des Spurpunkts
export const EBENEN = [
  { k: 2, idx: '12', ebene: 'x₁x₂-Ebene' },
  { k: 1, idx: '13', ebene: 'x₁x₃-Ebene' },
  { k: 0, idx: '23', ebene: 'x₂x₃-Ebene' },
];
const ORD = ['erste', 'zweite', 'dritte'];
const ACHSE = ['x₁', 'x₂', 'x₃'];
export const sML = (idx) => `<msub><mi>S</mi><mn>${idx}</mn></msub>`;
const xML = (k) => `<msub><mi>x</mi><mn>${k + 1}</mn></msub>`;
const osML = (idx) => `<mover accent="true"><mrow><mi>O</mi>${sML(idx)}</mrow><mo stretchy="true">→</mo></mover>`;
const punktML = (namen, p) => {
  const teile = [];
  p.forEach((x, i) => { if (i) teile.push(mo('|')); teile.push(zahl(x)); });
  return row(...namen.flatMap((n, i) => (i ? [mo('='), sML(n)] : [sML(n)])), mo('('), ...teile, mo(')'));
};
const kasten = (html) => `<span class="erg-kasten">${html}</span>`;
const aufzaehlen = (teile) => (teile.length < 2 ? teile.join('') : `${teile.slice(0, -1).join(', ')} und ${teile[teile.length - 1]}`);

// Nur rechnen (für Liste und Bild)
export function spurBefunde(g) {
  const befunde = EBENEN.map(({ k, idx, ebene }) => {
    const s = g.stuetz[k], u = g.richtung[k];
    if (u.null) return { k, idx, ebene, art: s.null ? 'enthalten' : 'parallel' };
    const t = s.neg().durch(u);
    return { k, idx, ebene, art: 'punkt', t, p: V.plus(g.stuetz, V.mal(t, g.richtung)) };
  });
  // zusammenfallende Punkte einmal, mit allen Namen
  const punkte = [];
  for (const b of befunde) {
    if (b.art !== 'punkt') continue;
    const da = punkte.find((q) => V.gleich(q.p, b.p));
    if (da) da.namen.push(b.idx); else punkte.push({ p: b.p, namen: [b.idx] });
  }
  return { befunde, punkte };
}

// Rechnen und Lösungsweg schreiben
export function spurpunkte(g) {
  const { befunde, punkte } = spurBefunde(g);
  const w = new Weg();
  const t = g.parameter, G = m(mi(g.name));

  w.schritt('Ansatz');
  w.lehr('Ein Spurpunkt liegt in einer Koordinatenebene. Dort ist eine Koordinate null:');
  w.formel(row(...EBENEN.flatMap(({ k, idx }, i) => [i ? row(sp, sp) : '', sML(idx), mo(':'), xML(k), mo('='), mn('0')])));
  w.hinweis('Vorgehen: Koordinate null setzen, nach dem Parameter auflösen, Parameter in die Geradengleichung einsetzen.');

  w.schritt('Blick auf den Richtungsvektor');
  const nullen = [0, 1, 2].filter((k) => g.richtung[k].null);
  if (!nullen.length) w.lehr(`Im Richtungsvektor steht keine Null: ${G} trifft alle drei Koordinatenebenen.`);
  for (const k of nullen) {
    const b = befunde.find((x) => x.k === k), s = g.stuetz[k];
    const fest = m(row(xML(k), mo('='), zahl(s), mo('+'), mi(t), mo('·'), mn('0'), mo('='), zahl(s)));
    if (s.null) w.lehr(`Im Richtungsvektor ist die ${ORD[k]} Koordinate null und im Stützvektor auch. Für jedes ${m(mi(t))} gilt ${fest}: ${G} liegt ganz in der ${b.ebene}.`);
    else w.lehr(`Im Richtungsvektor ist die ${ORD[k]} Koordinate null. Für jedes ${m(mi(t))} gilt ${fest}: ${G} verläuft ${k === 2 ? `in der Höhe ${m(zahl(s))} ` : ''}parallel zur ${b.ebene}. Erwartung: kein Spurpunkt ${m(sML(b.idx))}.`);
  }
  if (nullen.length === 2) {
    const frei = [0, 1, 2].find((k) => !nullen.includes(k));
    w.lehr(`${G} verläuft parallel zur ${ACHSE[frei]}-Achse.`);
  }

  const erledigt = [];
  for (const b of befunde) {
    const { k, idx } = b, s = g.stuetz[k], u = g.richtung[k];
    w.schritt(`Spurpunkt ${m(row(sML(idx), mo(':'), xML(k), mo('='), mn('0')))}`);
    w.hinweis(`${k + 1}. Zeile von ${G}:`);
    if (b.art === 'punkt') {
      w.gleichungen([{ links: mn('0'), rechts: linear([[s, null], [u, t]]) }, { links: mi(t), rechts: zahl(b.t) }]);
      w.text(`${m(row(osML(idx), mo('='), spalte(g.stuetz), mo('+'), vielfaches(b.t, g.richtung), mo('='), spalte(b.p)))} ${m(mo('⇒'))} ${kasten(m(punktML([idx], b.p)))}`);
      const gleich = erledigt.filter((x) => x.art === 'punkt' && V.gleich(x.p, b.p));
      if (gleich.length) {
        const namen = [...gleich.map((x) => m(sML(x.idx))), m(sML(idx))];
        const nullK = [0, 1, 2].filter((i) => b.p[i].null);
        const wo = nullK.length === 3 ? `${G} geht durch den Ursprung, und der liegt in allen drei Koordinatenebenen.`
          : `${G} trifft dort die ${ACHSE[[0, 1, 2].find((i) => !nullK.includes(i))]}-Achse, und die liegt in ${namen.length === 2 ? 'beiden' : 'diesen'} Ebenen.`;
        w.lehr(`${aufzaehlen(namen)} sind derselbe Punkt ${m(row(mo('('), ...b.p.flatMap((x, i) => (i ? [mo('|'), zahl(x)] : [zahl(x)])), mo(')')))}. ${wo}`);
      }
    } else if (b.art === 'parallel') {
      w.gleichungen([{ links: mn('0'), rechts: row(zahl(s), mo('+'), mi(t), mo('·'), mn('0'), mo('='), zahl(s)), rand: mtext('f. A.') }]);
      w.lehr(`Die Gleichung ist für kein ${m(mi(t))} erfüllt (falsche Aussage). Es gibt also keinen Punkt von ${G} mit ${m(row(xML(k), mo('='), mn('0')))}.`);
      w.text(`${m(mo('⇒'))} ${kasten(`kein Spurpunkt ${m(sML(idx))}`)}`);
    } else {
      w.gleichungen([{ links: mn('0'), rechts: row(mn('0'), mo('+'), mi(t), mo('·'), mn('0'), mo('='), mn('0')), rand: mtext('w. A.') }]);
      w.lehr(`Die Gleichung ist für jedes ${m(mi(t))} erfüllt (wahre Aussage). Jeder Punkt von ${G} hat ${m(row(xML(k), mo('='), mn('0')))}, ${G} liegt ganz in der ${b.ebene}. Es gibt deshalb keinen einzelnen Spurpunkt ${m(sML(idx))}.`);
      w.text(`${m(mo('⇒'))} ${kasten(`${G} liegt in der ${b.ebene}.`)}`);
    }
    erledigt.push(b);
  }

  w.ergebnis(antwortsatz(g.name, befunde, punkte));
  return { befunde, punkte, bloecke: w.bloecke };
}

export function antwortsatz(name, befunde, punkte) {
  const G = m(mi(name));
  const pts = punkte.map((q) => m(punktML(q.namen, q.p)));
  const par = befunde.filter((b) => b.art === 'parallel').map((b) => m(sML(b.idx)));
  const enth = befunde.filter((b) => b.art === 'enthalten');
  let satz = `${G} hat ${pts.length === 1 ? 'den Spurpunkt' : 'die Spurpunkte'} ${aufzaehlen(pts)}`;
  if (par.length) satz += `, aber ${par.length === 1 ? 'keinen Spurpunkt' : 'keine Spurpunkte'} ${aufzaehlen(par)}`;
  satz += '.';
  if (enth.length) satz += ` ${G} liegt ${enth.map((b) => `in der ${b.ebene}`).join(' und ')}.`;
  return satz;
}
