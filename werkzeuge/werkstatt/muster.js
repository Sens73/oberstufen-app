// Vollständige Schreibweise zu einer angefangenen Eingabe: Was der Nutzer schon getippt hat, bleibt stehen,
// der Rest wird als Platzhalter (…) ergänzt, nie mit fertigen Zahlen. Liefert eine Liste (wahrscheinlichste zuerst) oder null.

const luecke = (vorbild) => (/,/.test(vorbild) && !/\|/.test(vorbild) ? '(…,…,…)' : '(…|…|…)');

// Oberste Ebene an „+“ trennen (nicht in Klammern)
function summanden(s) {
  const teile = []; let tiefe = 0, start = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') tiefe++; else if (s[i] === ')') tiefe--;
    else if (s[i] === '+' && tiefe === 0) { teile.push(s.slice(start, i)); start = i + 1; }
  }
  teile.push(s.slice(start));
  return teile.map((t) => t.trim());
}
const fertig = (t) => {
  if (!t) return false;
  let tiefe = 0;
  for (const c of t) { if (c === '(') tiefe++; if (c === ')') tiefe--; if (tiefe < 0) return false; }
  return tiefe === 0 && !/[|,;(*·]$/.test(t);
};
const ohneParameter = (t, p) => t.replace(new RegExp(`^${p}\\s*[*·]?\\s*`), '');

// kontext.belegt: schon vergebene Parameter (Gerade g mit t → h bekommt s)
export function muster(eingabe, kontext = {}) {
  const r = roh(eingabe, kontext.belegt || []);
  return r === null ? null : [].concat(r);
}

function roh(eingabe, belegt = []) {
  const t = String(eingabe).replace(/\s+/g, ' ').trim();
  if (!t) return null;
  let m;
  // Analysis
  if (/^lim(es)?\b/i.test(t) && !/→|->/.test(t)) return ['lim x→… f(x)', 'lim x→…- f(x)', 'lim b→∞ ∫_…^b … dx'];
  // Integral: bestimmt, unbestimmt; uneigentlich mit lim (Andreas 06.12.)
  if (/^(∫|int(egral)?\b)\s*$/i.test(t)) return ['∫_…^… … dx', '∫ … dx'];
  if ((m = /^lim\s*([a-z])\s*(?:→|->)\s*(\S*)\s*∫\s*$/i.exec(t))) return `lim ${m[1]}→${m[2] || '…'} ∫_…^${m[1]} … dx`;
  if ((m = /^([a-z])(_[a-z])?\s*\(\s*x\s*\)\s*=?\s*$/.exec(t))) return `${m[1]}${m[2] || ''}(x) = …`;
  if ((m = /^([a-z])(_[a-z])?\s*\(\s*x\s*$/.exec(t))) return `${m[1]}${m[2] || ''}(x) = …`;
  if ((m = /^([a-z])\s*'+\s*\(?\s*$/.exec(t))) return [`${t.replace(/\($/, '').trim()}(x)`, `${t.replace(/\($/, '').trim()}(x) = 0`];
  // Gerade oder Ebene mit Namen: „g: …“, „g(A,B): …“
  if ((m = /^([A-Za-z][0-9]?)\s*(\([^)]*\))?\s*:\s*(.*)$/.exec(t))) {
    const [, name, kopf = '', rest] = m;
    const vorne = `${name}${kopf}:`;
    const eben = /^[A-Z]/.test(name);
    // Auto-Ausfüllen (Andreas 06.12.): leere Koordinaten zuerst, Parameter nach Namen und schon vergebenen
    const p = (name === 'h' ? ['s', 't'] : ['t', 's']).concat(['u', 'v', 'k']).find((x) => !belegt.includes(x)) || 't';
    if (eben && !rest.trim()) return [`${vorne} x = (…|…|…) + r·(…|…|…) + s·(…|…|…)`, `${vorne} …x1 + …x2 + …x3 = …`, `${vorne} x = OA + r·AB + s·AC`];
    if (!eben && !rest.trim()) return [`${vorne} x = (…|…|…) + ${p}·(…|…|…)`, `${vorne} x = OA + ${p}·AB`];
    if (eben && /x\s*[123]/.test(rest.replace(/^x\s*=/, '')) && !/^x\s*=/.test(rest)) return `${vorne} …x1 + …x2 + …x3 = …`;
    const rechts = rest.replace(/^(?:vektor\s+)?x?\s*=?\s*/i, '');
    const s = rechts ? summanden(rechts) : [];
    const stuetz = fertig(s[0]) ? s[0] : 'OA';
    if (!eben) {
      const q = s[1] !== undefined && /^([a-z])\s*[*·]/.test(s[1]) ? s[1][0] : p;
      const r = s[1] !== undefined && fertig(ohneParameter(s[1], q)) && s[1].startsWith(q) ? ohneParameter(s[1], q) : (stuetz.startsWith('(') ? luecke(stuetz) : 'AB');
      return `${vorne} x = ${stuetz} + ${q}·${r}`;
    }
    const r1 = s[1] !== undefined && /^r/.test(s[1]) && fertig(ohneParameter(s[1], 'r')) ? ohneParameter(s[1], 'r') : (stuetz.startsWith('(') ? luecke(stuetz) : 'AB');
    const r2 = s[2] !== undefined && /^s/.test(s[2]) && fertig(ohneParameter(s[2], 's')) ? ohneParameter(s[2], 's') : (stuetz.startsWith('(') ? luecke(stuetz) : 'AC');
    return `${vorne} x = ${stuetz} + r·${r1} + s·${r2}`;
  }
  // „x = …“ ohne Namen
  if (/^x\s*=/.test(t)) return String(roh(`g: ${t}`)).replace(/^g: /, '');
  // Gerade/Ebene durch Punkte, Punkt mit Koordinaten
  if ((m = /^([a-z][0-9]?)\s*\(\s*$/.exec(t))) return [`${m[1]}(A,B)`, `${m[1]}(x) = …`];
  if ((m = /^([a-z][0-9]?)\s*\(/.exec(t))) return `${m[1]}(A,B)`;
  if ((m = /^([A-Z][0-9]?)\s*\((.*)$/.exec(t))) {
    if (/^\s*[A-Z]/.test(m[2])) return `${m[1]}(A,B,C)`;
    if (!m[2].trim()) return [`${m[1]}(…|…|…)`, `${m[1]}(A,B,C)`];
    const k = m[2].replace(/\)$/, '').split(/[|,;]/).map((x) => x.trim());
    const z = [0, 1, 2].map((i) => (k[i] && /^-?[\d.\/]+$/.test(k[i]) ? k[i] : '…'));
    const tr = m[2].includes(',') && !m[2].includes('|') ? ',' : '|';
    return `${m[1]}(${z.join(tr)})`;
  }
  if (/^gerade/i.test(t)) return 'Gerade AB';
  if (/^ebene/i.test(t)) return 'Ebene ABC';
  if (/^punkt/i.test(t)) return 'Punkt A(…|…|…)';
  if (/^\|/.test(t)) { const innen = t.replace(/^\||\|$/g, '').trim(); return `|${/^[A-Z][0-9]?$/.test(innen) ? innen + 'B' : fertig(innen) ? innen : 'AB'}|`; }
  // Punktprobe
  if ((m = /^O([A-Z][0-9]?)\s*=\s*$/.exec(t))) return `O${m[1]} = g`;
  if ((m = /^([A-Z][0-9]?)\s+(a|au|auf|i|in)$/.exec(t))) return `${m[1]} auf g`;
  // Punkt über Ortsvektor: „D = …“ → „OD = …“
  if ((m = /^([A-Z][0-9]?)\s*=\s*(.*)$/.exec(t))) return `O${m[1]} = ${m[2] || '…'}`;
  // Zuweisung
  if ((m = /^([a-z][0-9]?)\s*=\s*(.*)$/.exec(t))) return fertig(m[2]) ? null : [`${m[1]} = (…|…|…)`, `${m[1]} = AB`, `${m[1]} = …`];
  return null;
}
