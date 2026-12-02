// Formelfeld der Werkstatt: MathLive (Arno Gourdol, MIT) zeigt schon beim Tippen Bruch, Potenz, Wurzel, Vektor,
// Integral so, wie man sie schreibt. Auf Tablet und Handy ersetzt eine eigene Palette die Systemtastatur
// (Reiter 123 · Funktionen · Vektoren · αβγ). Tippen bleibt möglich: 3/4 wird sofort zum Bruch, x^2 zur Potenz.
// Die Werkstatt bekommt weiter Text (latexZuText), damit Toleranz, graue Notiz und Rechnung unverändert bleiben.
// Geladen wird MathLive erst, wenn jemand die Werkstatt öffnet.
import { latexZuText, textZuLatex } from './latex.js';

const BASIS = new URL('./vendor/mathlive/', import.meta.url).href;

// Tasten: latex mit Platzhaltern (#@ = Auswahl, #? = Lücke, #0 = erste Lücke)
const T = (latex, label, extra = {}) => (label ? { insert: latex, label, ...extra } : { latex, ...extra });
// als Formel beschriftet; auf der Taste stehen alle Lücken gleich groß (□), eingefügt wird mit Auswahl (#@) und Sprungmarken
const F = (latex, extra = {}) => ({ insert: latex, latex: latex.replace(/#@|#0/g, '#?'), class: 'small', ...extra });
// Beschriftung eines Spaltenvektors mit n Lücken, kompakt (passt in jede Taste)
const vekLabel = (n) => `<span style="display:inline-flex;align-items:center;gap:1px;font-size:22px;line-height:1"><span style="font-size:1.8em;font-weight:200">(</span><span style="display:inline-flex;flex-direction:column;font-size:13px;line-height:0.95">${'<span>□</span>'.repeat(n)}</span><span style="font-size:1.8em;font-weight:200">)</span></span>`;
// Buchstabe: klein, mit der Umschalttaste groß (A, B, P für Punkte, E für Ebenen); springt nach einem Buchstaben zurück
const B = (k) => ({ latex: k, shift: { latex: k.toUpperCase(), class: 'small' }, class: 'small' });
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
      [T('\\mid', '|', { tooltip: 'Koordinaten trennen' }), ',', '.', '0', { latex: '\\pi' }, 'e', '<', '>', ENTER],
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
      [F('\\begin{pmatrix}#0\\\\#?\\\\#?\\end{pmatrix}', { width: 1.5, tooltip: 'Vektor im Raum', label: vekLabel(3) }), F('\\begin{pmatrix}#0\\\\#?\\end{pmatrix}', { width: 1.5, tooltip: 'Vektor in der Ebene', label: vekLabel(2) }), F('\\overrightarrow{#0}', { tooltip: 'Vektor mit Pfeil' }), F('\\vec{x}', { tooltip: 'Ortsvektor x⃗ (für Geraden und Ebenen)' }), T('\\mid', '|'), T('\\cdot', '·'), ZURUECK],
      [{ label: '[shift]', width: 1.5 }, B('a'), B('b'), B('c'), B('d'), B('p'), B('o'), LINKS],
      [B('g'), B('h'), B('e'), B('f'), B('r'), B('s'), B('t'), RECHTS],
      [B('u'), B('v'), B('w'), ':', '=', '+', '(', ')', ENTER],
    ],
  },
  griechisch: {
    label: 'αβγ', tooltip: 'Griechische Buchstaben',
    rows: [
      [{ latex: '\\alpha' }, { latex: '\\beta' }, { latex: '\\gamma' }, { latex: '\\delta' }, { latex: '\\varepsilon' }, ZURUECK],
      [{ latex: '\\lambda' }, { latex: '\\mu' }, { latex: '\\pi' }, { latex: '\\varphi' }, { latex: '\\omega' }, LINKS],
      [{ latex: '\\sigma' }, { latex: '\\tau' }, { latex: '\\rho' }, { latex: '\\theta' }, { latex: '\\Delta' }, RECHTS],
      ['+', '-', '=', '(', ')', ENTER],
    ],
  },
};

// Alle Tasten im selben Stil wie f(x): als Formel gesetzt, gleiche Schriftgröße (auch sin, ln, für, Ziffern)
const ANZEIGE = { ln: '\\ln', sin: '\\sin', cos: '\\cos', 'für': '\\text{für}', '·': '\\cdot', '|': '\\mid' };
function einheitlich(reiter) {
  const taste = (k) => {
    if (typeof k === 'string') return k.startsWith('[') ? k : { latex: k, class: 'small' };
    if (k.label && k.label.startsWith('[')) return k;
    if (k.label && !k.label.startsWith('<') && ANZEIGE[k.label]) { const { label, ...rest } = k; return { ...rest, latex: ANZEIGE[label], class: 'small' }; }
    return { class: 'small', ...k };
  };
  return { ...reiter, rows: reiter.rows.map((r) => r.map(taste)) };
}

let stilDa = false;
function stil() {
  if (stilDa) return; stilDa = true;
  const st = document.createElement('style');
  st.textContent = ':root { --keycap-small-font-size: 1em; } math-field::part(menu-toggle) { display: none; }';
  document.head.append(st);
}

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

// Text der Werkstatt als MathML (für Vorschläge, Muster, Hilfe); null, solange MathLive nicht geladen ist
let mlModul = null;
export function alsMathML(text) {
  if (!mlModul) return null;
  try {
    const latex = textZuLatex(text).replace(/\\overrightarrow\{/g, '\\vec{');
    // Vektorpfeil wie in der Liste: Pfeil über dem ganzen Namen
    const mm = mlModul.convertLatexToMathMl(latex).replace(/<mo>&#x20d7;<\/mo>/g, '<mo stretchy="true">→</mo>').replace(/<mi>∣<\/mi>/g, '<mo>|</mo>').replace(/<mo>∣<\/mo>/g, '<mo>|</mo>');
    return `<math>${mm}</math>`;
  } catch (e) { return null; }
}

// Ersetzt das Textfeld durch ein Formelfeld. Das Textfeld bleibt unsichtbar und trägt weiter den Text für die Werkstatt.
// optionen: { beiEingabe(), beiEnter(), reiter: 'zahlen' | 'funktionen' | 'vektoren' }
export async function anbinden(textfeld, optionen) {
  const ml = await laden();
  mlModul = ml;
  stil();
  const mf = new ml.MathfieldElement();
  mf.className = 'formelfeld';
  mf.setAttribute('aria-label', 'Eingabe als Formel');
  textfeld.insertAdjacentElement('beforebegin', mf); // Einstellungen erst, wenn das Feld im Dokument ist
  textfeld.hidden = true;
  mf.menuItems = []; // das Menü (≡) bietet hier nichts Nützliches: ausblenden
  // Tastatursymbol im Feld: ein zweiter Tipp schließt die Palette wieder
  mf.addEventListener('pointerdown', (e) => {
    const t = e.composedPath().find((x) => x && x.getAttribute && /virtual-keyboard-toggle/.test(x.getAttribute('part') || ''));
    if (t && window.mathVirtualKeyboard && window.mathVirtualKeyboard.visible) { e.preventDefault(); e.stopPropagation(); window.mathVirtualKeyboard.hide(); }
  }, true);
  mf.smartFence = true;
  mf.mathVirtualKeyboardPolicy = 'auto';
  mf.letterShapeStyle = 'tex';
  // Kurzschreibweisen: nur die nötigsten (sonst wird z. B. „in“ zu ∈)
  mf.inlineShortcuts = { pi: '\\pi', alpha: '\\alpha', beta: '\\beta', gamma: '\\gamma', lambda: '\\lambda', mu: '\\mu', sqrt: '\\sqrt{#0}', '->': '\\to', '<=': '\\le', '>=': '\\ge', '!=': '\\ne', oo: '\\infty' };
  mf.placeholder = '\\text{Eingabe}';
  // Schrägstrich: echter Bruch mit dem Davorstehenden als Zähler (3/4 → ¾ als Bruch)
  mf.keybindings = [...mf.keybindings, { key: '/', command: ['insert', '\\frac{#@}{#?}'] }, { key: '[NumpadDivide]', command: ['insert', '\\frac{#@}{#?}'] }];
  const tastatur = window.mathVirtualKeyboard;
  const reihenfolge = (erster) => [erster, ...['zahlen', 'funktionen', 'vektoren', 'griechisch'].filter((k) => k !== erster)].map((k) => einheitlich(REITER[k]));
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
