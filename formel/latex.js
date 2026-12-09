// Übersetzung zwischen dem Formelfeld (LaTeX aus MathLive) und der Textschreibweise der Werkstatt.
//   latexZuText('\\frac{3}{4}x^{2}')                    → '(3)/(4)x^(2)'
//   latexZuText('\\begin{pmatrix}1\\\\2\\\\3\\end{pmatrix}') → '(1|2|3)'
//   textZuLatex('x^2 + 3/4')                           → 'x^{2}+\\frac{3}{4}'  (nur einfache Fälle, für Vorlagen)
// Die Werkstatt liest den Text wie bisher; damit gelten Toleranz, graue Notiz und Rechnung (auch Giac) unverändert.

const GRIECHISCH = { zeta: 'ζ', eta: 'η', nu: 'ν', xi: 'ξ', chi: 'χ', psi: 'ψ', Gamma: 'Γ', Sigma: 'Σ', Omega: 'Ω', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', varepsilon: 'ε', epsilon: 'ε', lambda: 'λ', mu: 'μ', pi: 'π', varphi: 'φ', phi: 'φ', omega: 'ω', sigma: 'σ', tau: 'τ', rho: 'ρ', theta: 'θ', Delta: 'Δ' };
const ZEICHEN = { forall: '∀', exists: '∃', approx: '≈', land: '∧', wedge: '∧', lor: '∨', vee: '∨', lnot: '¬', neg: '¬', Rightarrow: '⇒', implies: '⇒', Leftrightarrow: '⇔', iff: '⇔', notin: '∉', subset: '⊂', subseteq: '⊆', cup: '∪', cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', lbrace: '{', rbrace: '}', cdot: '·', times: '·', div: ':', to: '→', rightarrow: '→', infty: '∞', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', pm: '±', mid: '|', vert: '|', lvert: '|', rvert: '|', in: '∈', prime: "'", perp: '⊥', angle: '∠' };
const FUNKTIONEN = ['sin', 'cos', 'tan', 'ln', 'exp', 'log', 'lim'];

// Liest eine Gruppe { … } oder ein einzelnes Zeichen/Kommando ab Position i
function gruppe(s, i) {
  while (s[i] === ' ') i++;
  if (s[i] === '{') {
    let tiefe = 1, j = i + 1;
    while (j < s.length && tiefe) { if (s[j] === '{') tiefe++; else if (s[j] === '}') tiefe--; j++; }
    return [s.slice(i + 1, j - 1), j];
  }
  if (s[i] === '\\') { const m = /^\\[a-zA-Z]+/.exec(s.slice(i)); if (m) return [m[0], i + m[0].length]; return [s.slice(i, i + 2), i + 2]; }
  return [s[i] || '', i + 1];
}

export function latexZuText(latex) {
  return aufraeumen(umwandeln(String(latex || '')));
}

function umwandeln(s) {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i));
      const k = m[1];
      i += m[0].length;
      if (k === 'frac' || k === 'dfrac' || k === 'tfrac') {
        const [a, j] = gruppe(s, i); const [b, j2] = gruppe(s, j); i = j2;
        out += `(${umwandeln(a)})/(${umwandeln(b)})`;
      } else if (k === 'sqrt') {
        let wurzel = null;
        if (s[i] === '[') { const e = s.indexOf(']', i); wurzel = s.slice(i + 1, e); i = e + 1; }
        const [a, j] = gruppe(s, i); i = j;
        out += wurzel ? `(${umwandeln(a)})^(1/${umwandeln(wurzel)})` : `sqrt(${umwandeln(a)})`;
      } else if (k === 'begin') {
        const [art, j] = gruppe(s, i);
        const ende = s.indexOf(`\\end{${art}}`, j);
        const innen = s.slice(j, ende < 0 ? s.length : ende);
        i = ende < 0 ? s.length : ende + `\\end{${art}}`.length;
        if (/matrix/.test(art)) {
          // Spaltenvektor: Zeilen durch \\ getrennt
          out += `(${innen.split(/\\\\/).map((z) => aufraeumen(umwandeln(z.replace(/&/g, ' ')))).join('|')})`;
        } else if (art === 'cases') {
          out += innen.split(/\\\\/).map((z) => { const [t, b] = z.split('&'); return `${aufraeumen(umwandeln(t))}${b ? ` für ${aufraeumen(umwandeln(b.replace(/\\text\{\s*(für|falls|wenn)\s*\}/, '')))}` : ''}`; }).join('; ');
        } else out += umwandeln(innen);
      } else if (k === 'mathbb') {
        const [a, j] = gruppe(s, i); i = j;
        out += { N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ' }[a.trim()] || a;
      } else if (k === 'binom') {
        const [a, j] = gruppe(s, i); const [b2, j2] = gruppe(s, j); i = j2;
        out += `binom(${umwandeln(a)};${umwandeln(b2)})`;
      } else if (k === 'overrightarrow' || k === 'vec' || k === 'overline' || k === 'mathbf' || k === 'mathrm' || k === 'operatorname' || k === 'mathit' || k === 'text' || k === 'textrm') {
        const [a, j] = gruppe(s, i); i = j;
        out += k === 'text' || k === 'textrm' ? ` ${a} ` : umwandeln(a);
      } else if (k === 'left' || k === 'right' || k === 'big' || k === 'Big' || k === 'bigl' || k === 'bigr') {
        // nächstes Zeichen ist der Begrenzer
        const m2 = /^\\([a-zA-Z]+)|^./.exec(s.slice(i)); i += m2[0].length;
        const z = m2[1] ? (ZEICHEN[m2[1]] || '') : m2[0];
        out += z === '.' ? '' : z === '[' ? '(' : z === ']' ? ')' : z;
      } else if (k === 'int') {
        let unten = null, oben = null;
        for (let r = 0; r < 2; r++) {
          while (s[i] === ' ') i++;
          if (s[i] === '_') { const [a, j] = gruppe(s, i + 1); unten = umwandeln(a); i = j; }
          else if (s[i] === '^') { const [a, j] = gruppe(s, i + 1); oben = umwandeln(a); i = j; }
        }
        out += unten !== null ? `∫_${klammer(unten)}^${klammer(oben || '')} ` : '∫ ';
      } else if (k === 'lim') {
        while (s[i] === ' ') i++;
        if (s[i] === '_') { const [a, j] = gruppe(s, i + 1); i = j; out += ` lim ${aufraeumen(umwandeln(a)).replace(/\^\(?([+-])\)?/, '$1')} `; } else out += ' lim ';
      } else if (k === 'mathrm' || k === 'differentialD') out += 'd';
      else if (GRIECHISCH[k]) out += GRIECHISCH[k];
      else if (ZEICHEN[k] !== undefined) out += ZEICHEN[k];
      else if (FUNKTIONEN.includes(k)) {
        const inv = /^\s*\^\s*\{\s*-\s*1\s*\}/.exec(s.slice(i));
        if (inv && ['sin', 'cos', 'tan'].includes(k)) { out += `arc${k}`; i += inv[0].length; } // sin⁻¹ → arcsin
        else if (k === 'log' && s[i] === '_') { const [b, j] = gruppe(s, i + 1); i = j; out += `log_${klammer(umwandeln(b))}`; } // log_b
        else out += k;
      }
      else if (k === ',' || k === ';' || k === ':' || k === ' ' || k === '!' || k === 'quad' || k === 'qquad') out += ' ';
      else if (k === '{' || k === '}') out += k;
      else if (k === '|') out += '|';
      else if (k === 'exponentialE') out += 'e';
      else if (k === 'placeholder') { const [, j] = gruppe(s, i); i = j; out += '…'; }
      else if (k === 'square' || k === 'Box') out += '…';
      else out += k;
    } else if (c === '^') {
      const [a, j] = gruppe(s, i + 1); i = j;
      const t = umwandeln(a);
      if (/^\s*'+\s*$/.test(t) || t.trim() === "\\prime") out += "'".repeat(Math.max(1, t.trim().length));
      else out += `^${klammer(t)}`;
    } else if (c === '_') {
      const [a, j] = gruppe(s, i + 1); i = j;
      const t = umwandeln(a).trim();
      out += /^\d$/.test(t) && /[a-z]$/.test(out) ? t : `_${klammer(t)}`;
    } else if (c === '{') { const [a, j] = gruppe(s, i); i = j; out += umwandeln(a); }
    else if (c === '~') { out += ' '; i++; }
    else { out += c; i++; }
  }
  return out;
}
const klammer = (t) => (/^-?\d+(\.\d+)?$|^[A-Za-z]\d?$|^∞$/.test(t.trim()) ? t.trim() : `(${t.trim()})`);
function aufraeumen(t) {
  return t.replace(/\s+/g, ' ').replace(/\(\s*/g, '(').replace(/\s*\)/g, ')')
    .replace(/\((-?\d+(?:\.\d+)?)\)\/\((-?\d+(?:\.\d+)?)\)/g, '$1/$2')    // (3)/(4) → 3/4
    .replace(/\^\((-?\d+)\)/g, '^$1')                                        // x^(2) → x^2
    .replace(/\(([A-Za-z])\)\/\((\d+)\)/g, '$1/$2')
    .replace(/\bd\s+([a-z])\b(?=\s*$)/, 'd$1')
    .trim();
}

// Textschreibweise der Werkstatt → LaTeX (für Vorlagen, Muster, Hilfe-Beispiele und das Bearbeiten einer Zeile)
const WOERTER_TEXT = ['für', 'auf', 'in', 'durch', 'und', 'Strecke', 'Gerade', 'Ebene', 'Punkt', 'von', 'bis', 'sonst', 'wenn', 'zu', 'zwischen', 'Winkel', 'winkel', 'Schnittwinkel', 'schnittwinkel', 'normalenvektor', 'Normalenvektor', 'Skalarprodukt', 'skalarprodukt', 'orthogonal', 'sind', 'ist', 'Spurpunkte', 'spurpunkte'];
const FUNKTIONEN_LATEX = { sin: '\\sin', cos: '\\cos', tan: '\\tan', ln: '\\ln', exp: '\\exp', arcsin: '\\sin^{-1}', arccos: '\\cos^{-1}', arctan: '\\tan^{-1}', log: '\\log' };
export function textZuLatex(text) {
  let t = String(text).trim().replace(/binom\(([^;()]*);([^;()]*)\)/g, (m, a, b) => `\\binom{${a}}{${b}}`);
  // Grenzwert vorne: lim x→1- … → \lim_{x\to 1^{-}}
  t = t.replace(/^lim\s*([a-z])\s*(?:→|->)\s*([^\s]+?)([+-])?\s+(?=\S)/, (m, v, z, s) => `\\lim_{${v}\\to ${z.replace('∞', '\\infty ')}${s ? `^{${s}}` : ''}} `);
  // Integral: ∫_a^b … dx, ∫ … dx
  t = t.replace(/∫_([^\s^]+)\^(\S+)\s*(.*?)\s*d([a-z])$/, (m, a, b, f, v) => `\\int_{${a.replace('∞', '\\infty ')}}^{${b.replace('∞', '\\infty ')}}${f}\\,\\mathrm{d}${v}`)
    .replace(/∫\s*(.*?)\s*d([a-z])$/, (m, f, v) => `\\int ${f}\\,\\mathrm{d}${v}`);
  let out = '';
  let i = 0;
  const tiefe = []; // offene Klammern: 'punkt' (nach einem Namen) oder 'gruppe'
  let betragOffen = false;
  while (i < t.length) {
    const rest = t.slice(i);
    let m;
    if (rest.startsWith('\\')) {
      // fertiges LaTeX-Kommando samt Gruppen übernehmen (auch verschachtelt: \lim_{x\to 1^{-}})
      const k = /^\\[a-zA-Z]+/.exec(rest); let j = k ? k[0].length : 2;
      for (;;) {
        let p = j; if (rest[p] === '_' || rest[p] === '^') p++;
        if (rest[p] !== '{') break;
        let tiefe = 0, q = p;
        for (; q < rest.length; q++) { if (rest[q] === '{') tiefe++; else if (rest[q] === '}') { tiefe--; if (!tiefe) break; } }
        j = q + 1;
      }
      out += rest.slice(0, j); i += j; continue;
    }
    if ((m = /^(x)\s*=/.exec(rest)) && /:\s*$|^\s*$/.test(out)) { out += '\\vec{x}='; i += m[0].length; continue; }
    if ((m = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)/.exec(rest))) { out += `\\frac{${m[1]}}{${m[2]}}`; i += m[0].length; continue; }
    if ((m = /^sqrt\(([^()]*)\)/.exec(rest))) { out += `\\sqrt{${textZuLatex(m[1])}}`; i += m[0].length; continue; }
    if ((m = /^\^\(([^()]*)\)/.exec(rest)) || (m = /^\^(-?[\w.]+)/.exec(rest))) { out += `^{${m[1]}}`; i += m[0].length; continue; }
    if ((m = /^_\(?([a-z0-9.\-]+)\)?/.exec(rest))) { out += `_{${m[1]}}`; i += m[0].length; continue; }
    if ((m = /^log_\(?([a-z0-9.]+)\)?/.exec(rest))) { out += `\\log_{${m[1]}}`; i += m[0].length; continue; }
    if ((m = /^[A-Za-zäöüÄÖÜß]{2,}/.exec(rest))) {
      const w = m[0];
      if (WOERTER_TEXT.includes(w)) { out += `\\text{ ${w} }`; i += w.length; continue; }
      if (FUNKTIONEN_LATEX[w]) { out += FUNKTIONEN_LATEX[w] + ' '; i += w.length; continue; }
      if (w === 'pi') { out += '\\pi '; i += 2; continue; }
      // zwei Großbuchstaben als eigenes Wort: Vektor zwischen zwei Punkten (OA, AB); mehr Großbuchstaben: Vieleck
      if (/^(O|[A-Z])[A-Z]$/.test(w) && rest[2] !== '(') { out += `\\overrightarrow{${w}}`; i += 2; continue; }
      out += w; i += w.length; continue;
    }
    if ((m = /^([uvw])(?![a-zA-Z(])/.exec(rest)) && !/[a-zA-Z]$/.test(out)) { out += `\\vec{${m[1]}}`; i += 1; continue; }
    if ((m = /^([a-z])(\d)(?!\d)/.exec(rest)) && !/[a-zA-Z]$/.test(out)) { out += `${m[1]}_{${m[2]}}`; i += 2; continue; }
    const c = rest[0];
    if (c === '(') {
      // Spaltenvektor (a|b|c) ohne Namen davor
      const ende = t.indexOf(')', i);
      const innen = t.slice(i + 1, ende);
      const vorName = /[A-Za-z0-9']$/.test(out.replace(/\\[a-zA-Z]+\{[^}]*\}$/, 'X'));
      if (ende > 0 && /^[^()]*\|[^()]*$/.test(innen) && !vorName) { out += `\\begin{pmatrix}${innen.split('|').map((x) => textZuLatex(x.trim())).join('\\\\')}\\end{pmatrix}`; i = ende + 1; continue; }
      tiefe.push(vorName ? 'punkt' : 'gruppe'); out += '('; i++; continue;
    }
    if (c === ')') { tiefe.pop(); out += ')'; i++; continue; }
    if (c === '|') {
      if (tiefe.length && tiefe[tiefe.length - 1] === 'punkt') { out += '\\mid '; i++; continue; }
      out += betragOffen ? '\\right|' : '\\left|'; betragOffen = !betragOffen; i++; continue;
    }
    const z = { '≈': '\\approx ', '∧': '\\land ', '∨': '\\lor ', '¬': '\\lnot ', '⇒': '\\Rightarrow ', '⇔': '\\Leftrightarrow ', '∈': '\\in ', '∉': '\\notin ', '⊂': '\\subset ', '∪': '\\cup ', '∩': '\\cap ', '∖': '\\setminus ', '∅': '\\emptyset ', 'ℕ': '\\mathbb{N}', 'ℤ': '\\mathbb{Z}', 'ℚ': '\\mathbb{Q}', 'ℝ': '\\mathbb{R}', '{': '\\lbrace ', '}': '\\rbrace ', '·': '\\cdot ', '*': '\\cdot ', '→': '\\to ', '∞': '\\infty ', '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ', '…': '\\placeholder{}', 'π': '\\pi ', '⊥': '\\perp ', '∠': '\\angle ' }[c];
    if (z) { out += z; i++; continue; }
    const g = Object.entries(GRIECHISCH).find(([, v]) => v === c);
    if (g) { out += `\\${g[0]} `; i++; continue; }
    out += c; i++;
  }
  return out;
}
