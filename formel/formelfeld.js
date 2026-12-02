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
const ZURUECK = { label: '[backspace]', width: 2 };
const ENTER = { label: '[return]', width: 2 };

const XVEK = F('\\overrightarrow{x}', { tooltip: 'Ortsvektor x⃗ (für Geraden und Ebenen)' });
// Festes Raster auf allen Seiten (wie bei GeoGebra, Desmos und MathLive): 8 gleich breite Spalten,
// rechts eine feste Steuerspalte (zwei Spalten breit). Ziffernblock wie beim Taschenrechner (7-8-9 oben).
// Steuerspalte rechts, auf jeder Seite gleich: ⌫ / ← → / ↑ ↓ / ↵ (↑ ↓ wechseln z. B. die Koordinate im Spaltenvektor)
const HALB = (label) => ({ label, width: 1 });

const STEUER = [[ZURUECK], [HALB('[left]'), HALB('[right]')], [HALB('[up]'), HALB('[down]')], [ENTER]];
const raster = (zeilen) => zeilen.map((z, k) => [...z, ...STEUER[k]]);
const L1 = (x) => ({ latex: x });
const REITER = {
  zahlen: {
    label: '123', tooltip: 'Zahlen und Rechenzeichen',
    rows: raster([
      ['x', F('#@^{#?}', { tooltip: 'Potenz' }), F('\\sqrt{#0}', { tooltip: 'Wurzel' }), L1('\\pi'), '7', '8', '9', F('\\frac{#@}{#?}', { tooltip: 'Bruch' })],
      ['(', ')', F('#@!', { tooltip: 'Fakultät' }), F('\\binom{#0}{#?}', { tooltip: 'Binomialkoeffizient' }), '4', '5', '6', T('\\cdot', '·')],
      [T('\\mid', '|', { tooltip: 'Koordinaten trennen' }), ';', 'e', F('\\left|#0\\right|', { tooltip: 'Betrag' }), '1', '2', '3', '-'],
      ['<', '>', '=', F('\\infty'), '0', '.', ',', '+'],
    ]),
  },
  funktionen: {
    label: 'Funktionen', tooltip: 'Funktionen, Ableitung, Integral, Grenzwert',
    rows: raster([
      [F('f(x)='), F("f'(x)"), F('f_{t}(x)=', { latex: 'f_t(x)', tooltip: 'Funktionenschar' }), 'x', F('\\int_{#?}^{#?}#?\\,\\mathrm{d}x', { latex: '\\int_a^b', tooltip: 'bestimmtes Integral' }), F('\\int #?\\,\\mathrm{d}x', { latex: '\\int\\!\\mathrm{d}x', tooltip: 'Stammfunktion' }), F('\\lim_{x\\to#?}', { tooltip: 'Grenzwert' }), F('\\infty')],
      [F('\\frac{#@}{#?}'), F('#@^{#?}'), F('\\sqrt{#0}'), F('e^{#0}'), T('\\ln(#0)', 'ln'), T('\\sin(#0)', 'sin'), T('\\cos(#0)', 'cos'), F('\\left|#0\\right|', { tooltip: 'Betrag' })],
      [T('\\text{ für }', 'für'), '<', F('\\le'), '>', F('\\ge'), F('\\ne'), ';', '='],
      ['(', ')', '+', '-', T('\\cdot', '·'), 't', 'a', 'k'],
    ]),
  },
  vektoren: {
    label: 'Vektoren', tooltip: 'Punkte, Vektoren, Geraden, Ebenen',
    rows: raster([
      [F('\\begin{pmatrix}#0\\\\#?\\\\#?\\end{pmatrix}', { tooltip: 'Vektor im Raum', label: vekLabel(3) }), F('\\begin{pmatrix}#0\\\\#?\\end{pmatrix}', { tooltip: 'Vektor in der Ebene', label: vekLabel(2) }), F('\\overrightarrow{#0}', { tooltip: 'Vektor mit Pfeil' }), XVEK, T('\\mid', '|'), T('\\cdot', '·'), '(', ')'],
      [{ label: '[shift]', width: 1 }, B('a'), B('b'), B('c'), B('p'), B('o'), F('\\in', { tooltip: 'liegt auf / liegt in (Punktprobe)' }), '='],
      [B('g'), B('h'), B('e'), B('r'), B('s'), B('t'), ':', '+'],
      [B('u'), B('v'), B('w'), B('n'), B('d'), B('q'), '-', F('\\left|#0\\right|', { tooltip: 'Länge (Betrag)' })],
    ]),
  },
  logik: {
    label: '≤ ∧ ∈', tooltip: 'Relationen, Logik, Mengen',
    rows: raster([
      ['<', '>', F('\\le'), F('\\ge'), F('\\ne'), F('\\approx'), '=', ':'],
      [F('\\land', { tooltip: 'und' }), F('\\lor', { tooltip: 'oder' }), F('\\lnot', { tooltip: 'nicht' }), F('\\Rightarrow', { tooltip: 'daraus folgt' }), F('\\Leftrightarrow', { tooltip: 'genau dann, wenn' }), F('\\forall', { tooltip: 'für alle' }), F('\\exists', { tooltip: 'es gibt' }), T('\\mid', '|')],
      [F('\\in'), F('\\notin'), F('\\subset'), F('\\subseteq'), F('\\cup', { tooltip: 'vereinigt' }), F('\\cap', { tooltip: 'geschnitten' }), F('\\setminus', { tooltip: 'ohne' }), F('\\emptyset')],
      [F('\\lbrace #0\\rbrace', { tooltip: 'Menge' }), F('\\mathbb{N}'), F('\\mathbb{Z}'), F('\\mathbb{Q}'), F('\\mathbb{R}'), '(', ')', ';'],
    ]),
  },
  buchstaben: {
    label: 'abc', tooltip: 'Alle Buchstaben, mit Umschalttaste groß',
    rows: raster([
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(B),
      ['i', 'j', 'k', 'l', 'm', 'n', 'o', 'p'].map(B),
      ['q', 'r', 's', 't', 'u', 'v', 'w', 'x'].map(B),
      [{ label: '[shift]', width: 1 }, B('y'), B('z'), '(', ')', ':', '=', ','],
    ]),
  },
  griechisch: {
    label: 'αβγ', tooltip: 'Griechische Buchstaben',
    rows: raster([
      ['\\alpha', '\\beta', '\\gamma', '\\delta', '\\varepsilon', '\\zeta', '\\eta', '\\theta'].map(L1),
      ['\\lambda', '\\mu', '\\nu', '\\xi', '\\pi', '\\rho', '\\sigma', '\\tau'].map(L1),
      ['\\varphi', '\\chi', '\\psi', '\\omega', '\\Gamma', '\\Delta', '\\Sigma', '\\Omega'].map(L1),
      ['+', '-', T('\\cdot', '·'), '=', '(', ')', ';', ','],
    ]),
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
  // iPad/iPhone: nach einem Tipp schickt Safari ein nachgemachtes „mouseup“, und MathLive löscht darauf die Umschaltung.
  // Darum blieb ⇧ nur bei langem Drücken. Solche mouseup-Ereignisse auf der Palette hier abfangen.
  // iPhone/iPad: MathLive gibt nach jedem Palettentipp seinem inneren Eingabeelement den Fokus zurück; Safari scrollt
  // dabei die Seite („der Bildschirm hopst“). Innerhalb des Formelfelds deshalb ohne Scrollen fokussieren;
  // sichtbar gehalten wird die Zeile von sichtbarHalten() (nur wenn die Palette sie verdeckt).
  const fokus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (opt) {
    const wurzel = this.getRootNode && this.getRootNode();
    if (wurzel && wurzel.host && wurzel.host.tagName === 'MATH-FIELD') return fokus.call(this, { ...(opt || {}), preventScroll: true });
    return fokus.call(this, opt);
  };
  let letzterTipp = 0;
  window.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') letzterTipp = Date.now(); }, true);
  window.addEventListener('mouseup', (e) => {
    const aufPalette = e.target && e.target.closest && e.target.closest('.ML__keyboard');
    if (aufPalette && Date.now() - letzterTipp < 1500) e.stopPropagation();
  }, true);
  const st = document.createElement('style');
  // Farbvorschlag (Andreas, 02.12.): dunkelgrau mit türkisen Akzenten; ?palette=hell zeigt zum Vergleich die helle Fassung
  const hell = /palette=hell/.test(location.search + location.hash);
  const dunkel = `--keyboard-background: #2c3230; --keyboard-border: #2c3230; --keyboard-horizontal-rule: #3d4442;
    --keyboard-toolbar-background: transparent; --keyboard-toolbar-text: #c9d3cf; --keyboard-toolbar-text-active: #2fb9b2; --keyboard-toolbar-background-hover: #3a4240; --keyboard-toolbar-background-selected: transparent;
    --keycap-background: #474f4c; --keycap-background-hover: #55605c; --keycap-background-active: #1f8f89; --keycap-background-pressed: #1f8f89; --keycap-border: #474f4c; --keycap-border-bottom: #2a302e;
    --keycap-text: #f2f6f4; --keycap-text-active: #fff; --keycap-text-hover: #fff; --keycap-text-pressed: #fff;
    --keycap-secondary-background: #39403e; --keycap-secondary-background-hover: #46504c; --keycap-secondary-border: #39403e; --keycap-secondary-border-bottom: #262b29; --keycap-secondary-text: #e3eae7;
    --keycap-primary-background: #14958f; --keycap-primary-background-hover: #18aaa3; --keycap-primary-text: #fff;
    --keycap-shift-color: #2fb9b2; --keycap-shift-text: #2fb9b2; --keyboard-accent-color: #2fb9b2; --box-placeholder-color: #2fb9b2;`;
  st.textContent = `:root { --keycap-small-font-size: 1em; ${hell ? '' : dunkel} } math-field::part(menu-toggle) { display: none; }${hell ? '' : ' .ML__keyboard .MLK__keycap, .ML__keyboard .MLK__keycap * { color: #f2f6f4 !important; } .ML__keyboard .MLK__keycap .MLK__shift, .ML__keyboard .MLK__keycap .MLK__shift * { color: #2fb9b2 !important; }'}`;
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
  const reihenfolge = (erster) => [erster, ...['zahlen', 'funktionen', 'vektoren', 'logik', 'buchstaben', 'griechisch'].filter((k) => k !== erster)].map((k) => einheitlich(REITER[k]));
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
  // Enter: solange Lücken offen sind (Vektor-Koordinaten, Bruch, Grenzen), zur nächsten Lücke; sonst übernehmen
  const offeneLuecke = () => /\\placeholder\{\}/.test(mf.value);
  const enter = () => { if (offeneLuecke()) mf.executeCommand('moveToNextPlaceholder'); else optionen.beiEnter(); };
  mf.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); enter(); } }, true);
  mf.addEventListener('beforeinput', (e) => { if (e.inputType === 'insertLineBreak' && offeneLuecke()) { e.preventDefault(); mf.executeCommand('moveToNextPlaceholder'); } }, true);
  mf.addEventListener('change', () => { /* Enter auf der Palette */ if (document.activeElement === mf) enter(); });
  // Palette offen: Eingabezeile nur dann verschieben, wenn sie verdeckt ist (sonst springt der Bildschirm beim Antippen)
  const sichtbarHalten = () => {
    const r = mf.getBoundingClientRect();
    const unten = window.innerHeight - (tastatur && tastatur.visible && tastatur.boundingRect ? tastatur.boundingRect.height : 0);
    if (r.top < 70 || r.bottom > unten - 8) mf.scrollIntoView({ block: 'center' });
  };
  if (tastatur) tastatur.addEventListener('geometrychange', () => { if (document.activeElement === mf || mf.hasFocus()) sichtbarHalten(); });
  mf.addEventListener('focusin', () => setTimeout(sichtbarHalten, 350));
  return {
    element: mf,
    // Text (z. B. aus einer Vorlage) ins Formelfeld bringen
    setzen(text) { still = true; mf.value = textZuLatex(text); still = false; textfeld.value = text; mf.focus(); },
    leeren() { still = true; mf.value = ''; still = false; textfeld.value = ''; },
    reiter: reiterSetzen,
    fokus() { mf.focus(); },
  };
}
