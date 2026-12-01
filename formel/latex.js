// Übersetzung zwischen dem Formelfeld (LaTeX aus MathLive) und der Textschreibweise der Werkstatt.
//   latexZuText('\\frac{3}{4}x^{2}')                    → '(3)/(4)x^(2)'
//   latexZuText('\\begin{pmatrix}1\\\\2\\\\3\\end{pmatrix}') → '(1|2|3)'
//   textZuLatex('x^2 + 3/4')                           → 'x^{2}+\\frac{3}{4}'  (nur einfache Fälle, für Vorlagen)
// Die Werkstatt liest den Text wie bisher; damit gelten Toleranz, graue Notiz und Rechnung (auch Giac) unverändert.

const GRIECHISCH = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', varepsilon: 'ε', epsilon: 'ε', lambda: 'λ', mu: 'μ', pi: 'π', varphi: 'φ', phi: 'φ', omega: 'ω', sigma: 'σ', tau: 'τ', rho: 'ρ', theta: 'θ', Delta: 'Δ' };
const ZEICHEN = { cdot: '·', times: '·', div: ':', to: '→', rightarrow: '→', infty: '∞', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', pm: '±', mid: '|', vert: '|', lvert: '|', rvert: '|', in: '∈', prime: "'" };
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
      } else if (k === 'overrightarrow' || k === 'vec' || k === 'overline' || k === 'mathbf' || k === 'mathrm' || k === 'operatorname' || k === 'mathit' || k === 'text' || k === 'textrm') {
        const [a, j] = gruppe(s, i); i = j;
        out += k === 'text' || k === 'textrm' ? ` ${a} ` : umwandeln(a);
      } else if (k === 'left' || k === 'right' || k === 'big' || k === 'Big' || k === 'bigl' || k === 'bigr') {
        // nächstes Zeichen ist der Begrenzer
        const m2 = /^\\([a-zA-Z]+)|^./.exec(s.slice(i)); i += m2[0].length;
        const z = m2[1] ? (ZEICHEN[m2[1]] || (m2[1] === 'lbrace' ? '(' : m2[1] === 'rbrace' ? ')' : '')) : m2[0];
        out += z === '.' ? '' : z === '{' ? '(' : z === '}' ? ')' : z === '[' ? '(' : z === ']' ? ')' : z;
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
      else if (FUNKTIONEN.includes(k)) out += k;
      else if (k === ',' || k === ';' || k === ':' || k === ' ' || k === '!' || k === 'quad' || k === 'qquad') out += ' ';
      else if (k === '{' || k === '}') out += k === '{' ? '(' : ')';
      else if (k === '|') out += '|';
      else if (k === 'exponentialE') out += 'e';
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

// Einfache Textschreibweise → LaTeX (für Vorlagen und Muster, die ins Formelfeld kommen)
export function textZuLatex(text) {
  let t = String(text);
  // Spaltenvektoren (a|b|c) ohne Namen davor
  t = t.replace(/(^|[^A-Za-z0-9])\(([^()|]*\|[^()|]*(?:\|[^()|]*)?)\)/g, (m, vor, innen) => `${vor}\\begin{pmatrix}${innen.split('|').map((x) => x.trim()).join('\\\\')}\\end{pmatrix}`);
  t = t.replace(/(\d+)\/(\d+)/g, '\\frac{$1}{$2}')
    .replace(/\^\(([^()]*)\)/g, '^{$1}').replace(/\^(-?[\w.]+)/g, '^{$1}')
    .replace(/sqrt\(([^()]*)\)/g, '\\sqrt{$1}')
    .replace(/[·*]/g, '\\cdot ').replace(/→/g, '\\to ').replace(/∞/g, '\\infty ').replace(/≤/g, '\\le ').replace(/≥/g, '\\ge ').replace(/≠/g, '\\ne ')
    .replace(/∫_([^\s^]+)\^(\S+)/g, '\\int_{$1}^{$2}').replace(/∫/g, '\\int ')
    .replace(/…/g, '\\placeholder{}');
  for (const [k, v] of Object.entries(GRIECHISCH)) t = t.split(v).join(`\\${k} `);
  return t;
}
