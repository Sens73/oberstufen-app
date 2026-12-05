// Text mit $…$ aus der TeX einer Serie (Fehlerdetektiv, Selbsttest, Ergebnisse) als MathML zeigen.
// Erst steht der Text lesbar da; sobald MathLive geladen ist (liegt in der App), wird er ersetzt.
// Makros der Serien (\vek, \ov, \fA) werden vorher in Standard-LaTeX übersetzt.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let ml = null, laedt = null;
const laden = () => (laedt ||= import('../../formel/vendor/mathlive/mathlive.min.mjs').then((m) => (ml = m)).catch(() => null));

function klammer(s, i) { let t = 0; for (let j = i; j < s.length; j++) { if (s[j] === '{') t++; else if (s[j] === '}' && --t === 0) return [s.slice(i + 1, j), j + 1]; } return [s.slice(i + 1), s.length]; }
export function makros(latex) {
  let s = String(latex);
  for (const [name, f] of [['\\vek', (x) => `\\begin{pmatrix}${x}\\end{pmatrix}`], ['\\ov', (x) => `\\vec{${x}}`], ['\\overrightarrow', (x) => `\\vec{${x}}`]]) {
    let i;
    while ((i = s.indexOf(name + '{')) >= 0) { const [inhalt, ende] = klammer(s, i + name.length); s = s.slice(0, i) + f(inhalt) + s.slice(ende); }
  }
  return s.replace(/\\fA/g, '\\ \\text{↯}').replace(/\\dfrac/g, '\\frac').replace(/\\left|\\right/g, '');
}
const ersatz = (t) => t.replace(/\\cdot/g, '·').replace(/\\mid/g, ' | ').replace(/\\(?:overrightarrow|vec)\{([^}]*)\}/g, '$1⃗').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}]/g, '');

// HTML eines Textes mit $…$; ohne MathLive als lesbarer Ersatz
export function setzen(text) {
  return String(text ?? '').split(/(\$[^$]+\$)/g).map((t) => {
    if (!/^\$[^$]+\$$/.test(t)) return esc(t);
    const latex = makros(t.slice(1, -1));
    // MathLive kennt \\overrightarrow nicht (wird zu \\vec), setzt Dezimalpunkte und einen kurzen Pfeil: wie in den Serien anpassen
    try {
      if (ml?.convertLatexToMathMl) return `<math>${ml.convertLatexToMathMl(latex)}</math>`
        .replace(/<mn>([^<]*)<\/mn>/g, (_, x) => `<mn>${x.replace(/\./g, ',')}</mn>`)
        .replace(/<mo>&#x20d7;<\/mo>/g, '<mo stretchy="true">→</mo>');
    } catch { /* Ersatz */ }
    return esc(ersatz(latex));
  }).join('');
}
// Platzhalter, den aufwerten() nach dem Laden von MathLive füllt
export const tex = (text, tag = 'span', klasse = '') => `<${tag} class="${klasse}" data-tex="${esc(text)}">${setzen(text)}</${tag}>`;
export function aufwerten(wurzel) {
  if (!wurzel.querySelector('[data-tex]')) return;
  laden().then(() => { if (ml) wurzel.querySelectorAll('[data-tex]').forEach((el) => { el.innerHTML = setzen(el.dataset.tex); }); });
}
