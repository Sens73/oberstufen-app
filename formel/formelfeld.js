// Formelfeld der Werkstatt: MathLive (Arno Gourdol, MIT) zeigt schon beim Tippen Bruch, Potenz, Wurzel, Vektor,
// Integral so, wie man sie schreibt. Auf Tablet und Handy ersetzt eine eigene Palette die Systemtastatur
// (Reiter 123 · Funktionen · Vektoren · αβγ). Tippen bleibt möglich: 3/4 wird sofort zum Bruch, x^2 zur Potenz.
// Die Werkstatt bekommt weiter Text (latexZuText), damit Toleranz, graue Notiz und Rechnung unverändert bleiben.
// Geladen wird MathLive erst, wenn jemand die Werkstatt öffnet.
import { latexZuText, textZuLatex } from './latex.js';

const BASIS = new URL('./vendor/mathlive/', import.meta.url).href;

// Tasten: latex mit Platzhaltern (#@ = Auswahl, #? = Lücke, #0 = erste Lücke)
const T = (latex, label, extra = {}) => (label ? { insert: latex, label, ...extra } : { latex, ...extra });
const F = (latex, extra = {}) => ({ latex, ...extra }); // als Formel beschriftet
const ZURUECK = { label: '[backspace]', width: 1.5 };
const ENTER = { label: '[return]', width: 1.5 };
const LINKS = '[left]', RECHTS = '[right]';

const REITER = {
  zahlen: {
    label: '123', tooltip: 'Zahlen und Rechenzeichen',
    rows: [
      ['x', 'y', 't', '7', '8', '9', F('\\frac{#@}{#?}', { tooltip: 'Bruch' }), F('#@^{#?}', { tooltip: 'Potenz' }), ZURUECK],
      ['a', 'b', 'k', '4', '5', '6', T('\\cdot', '·'), F('\\sqrt{#0}', { tooltip: 'Wurzel' }), LINKS],
      ['(', ')', '=', '1', '2', '3', '+', '-', RECHTS],
      [T('\\mid', '|', { tooltip: 'Koordinaten trennen' }), ',', '.', '0', T('\\pi', 'π'), 'e', '<', '>', ENTER],
    ],
  },
  funktionen: {
    label: 'Funktionen', tooltip: 'Funktionen, Ableitung, Integral, Grenzwert',
    rows: [
      [F('f(x)=', { width: 1.5 }), F("f'(x)", { width: 1.5 }), F('\\frac{#@}{#?}'), F('#@^{#?}'), F('\\sqrt{#0}'), ZURUECK],
      [F('\\int_{#?}^{#?}#?\\,\\mathrm{d}x', { width: 1.5, tooltip: 'bestimmtes Integral' }), F('\\int #?\\,\\mathrm{d}x', { width: 1.5, tooltip: 'Stammfunktion' }), F('\\lim_{x\\to#?}', { width: 1.5, tooltip: 'Grenzwert' }), F('\\infty'), LINKS],
      [F('e^{#0}'), T('\\ln(#0)', 'ln'), T('\\sin(#0)', 'sin'), T('\\cos(#0)', 'cos'), F('\\left|#0\\right|', { tooltip: 'Betrag' }), RECHTS],
      [T('\\text{ für }', 'für'), F('\\le'), F('\\ge'), 'x', F('f_{t}(x)=', { width: 1.5 }), ENTER],
    ],
  },
  vektoren: {
    label: 'Vektoren', tooltip: 'Punkte, Vektoren, Geraden, Ebenen',
    rows: [
      [F('\\begin{pmatrix}#0\\\\#?\\\\#?\\end{pmatrix}', { width: 1.5, tooltip: 'Vektor im Raum' }), F('\\begin{pmatrix}#0\\\\#?\\end{pmatrix}', { width: 1.5, tooltip: 'Vektor in der Ebene' }), F('\\overrightarrow{#0}', { tooltip: 'Vektor mit Pfeil' }), T('\\mid', '|'), T('\\cdot', '·'), ZURUECK],
      ['A', 'B', 'C', 'P', 'O', LINKS],
      [T('g:\\ x=', 'g: x =', { width: 1.5 }), T('E:\\ x=', 'E: x =', { width: 1.5 }), 'r', 's', 't', RECHTS],
      ['u', 'v', 'w', '(', ')', ENTER],
    ],
  },
  griechisch: {
    label: 'αβγ', tooltip: 'Griechische Buchstaben',
    rows: [
      [T('\\alpha', 'α'), T('\\beta', 'β'), T('\\gamma', 'γ'), T('\\delta', 'δ'), T('\\varepsilon', 'ε'), ZURUECK],
      [T('\\lambda', 'λ'), T('\\mu', 'μ'), T('\\pi', 'π'), T('\\varphi', 'φ'), T('\\omega', 'ω'), LINKS],
      [T('\\sigma', 'σ'), T('\\tau', 'τ'), T('\\rho', 'ρ'), T('\\theta', 'θ'), T('\\Delta', 'Δ'), RECHTS],
      ['+', '-', '=', '(', ')', ENTER],
    ],
  },
};

let geladen = null;
function laden() {
  if (!geladen) {
    geladen = import(`${BASIS}mathlive.min.mjs`).then((ml) => {
      ml.MathfieldElement.fontsDirectory = `${BASIS}fonts/`;
      ml.MathfieldElement.soundsDirectory = null;
      return ml;
    });
  }
  return geladen;
}

// Ersetzt das Textfeld durch ein Formelfeld. Das Textfeld bleibt unsichtbar und trägt weiter den Text für die Werkstatt.
// optionen: { beiEingabe(), beiEnter(), reiter: 'zahlen' | 'funktionen' | 'vektoren' }
export async function anbinden(textfeld, optionen) {
  const ml = await laden();
  const mf = new ml.MathfieldElement();
  mf.className = 'formelfeld';
  mf.setAttribute('aria-label', 'Eingabe als Formel');
  textfeld.insertAdjacentElement('beforebegin', mf); // Einstellungen erst, wenn das Feld im Dokument ist
  textfeld.hidden = true;
  mf.smartFence = true;
  mf.mathVirtualKeyboardPolicy = 'auto';
  mf.letterShapeStyle = 'tex';
  // Kurzschreibweisen: nur die nötigsten (sonst wird z. B. „in“ zu ∈)
  mf.inlineShortcuts = { pi: '\\pi', alpha: '\\alpha', beta: '\\beta', gamma: '\\gamma', lambda: '\\lambda', mu: '\\mu', sqrt: '\\sqrt{#0}', '->': '\\to', '<=': '\\le', '>=': '\\ge', '!=': '\\ne', oo: '\\infty' };
  mf.placeholder = '\\text{Eingabe}';
  // Schrägstrich: echter Bruch mit dem Davorstehenden als Zähler (3/4 → ¾ als Bruch)
  mf.keybindings = [...mf.keybindings, { key: '/', command: ['insert', '\\frac{#@}{#?}'] }, { key: '[NumpadDivide]', command: ['insert', '\\frac{#@}{#?}'] }];
  const tastatur = window.mathVirtualKeyboard;
  const reihenfolge = (erster) => [erster, ...['zahlen', 'funktionen', 'vektoren', 'griechisch'].filter((k) => k !== erster)].map((k) => REITER[k]);
  const reiterSetzen = (r) => { if (tastatur) tastatur.layouts = reihenfolge(r || 'zahlen'); };
  reiterSetzen(optionen.reiter);
  let still = false;
  const abgleich = () => {
    if (still) return;
    let v = mf.value;
    // Ein getippter Schrägstrich am Ende wird zum echten Bruch (auch wenn die Tastatur keinen Tastendruck meldet)
    const m = /(\d+(?:\.\d+)?|[a-zA-Z]|\\pi|\([^()]*\))\/$/.exec(v);
    if (m) {
      still = true;
      mf.value = `${v.slice(0, m.index)}\\frac{${m[1].replace(/^\((.*)\)$/, '$1')}}{\\placeholder{}}`;
      mf.executeCommand('moveToNextPlaceholder');
      still = false;
      v = mf.value;
    }
    const t = latexZuText(v);
    if (t !== textfeld.value) { textfeld.value = t; optionen.beiEingabe(); }
  };
  mf.addEventListener('input', abgleich);
  mf.addEventListener('keyup', abgleich);
  mf.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); optionen.beiEnter(); } }, true);
  mf.addEventListener('change', () => { /* Enter auf der Palette */ if (document.activeElement === mf) optionen.beiEnter(); });
  // Palette offen: Eingabezeile sichtbar halten (Handy)
  if (tastatur) tastatur.addEventListener('geometrychange', () => { if (document.activeElement === mf || mf.hasFocus()) mf.scrollIntoView({ block: 'center' }); });
  mf.addEventListener('focusin', () => setTimeout(() => mf.scrollIntoView({ block: 'center' }), 350));
  return {
    element: mf,
    // Text (z. B. aus einer Vorlage) ins Formelfeld bringen
    setzen(text) { still = true; mf.value = textZuLatex(text); still = false; textfeld.value = text; mf.focus(); },
    leeren() { still = true; mf.value = ''; still = false; textfeld.value = ''; },
    reiter: reiterSetzen,
    fokus() { mf.focus(); },
  };
}
