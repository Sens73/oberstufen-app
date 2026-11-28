// Titelbilder als SVG, aus der Mathematik selbst erzeugt (Schrägbild in Schulkonvention):
// x1 nach vorne links, x2 nach rechts, x3 nach oben. Motive: vektoren, rechnen, geraden.
const P = (x1, x2, x3, s = 25, cx = 128, cy = 128) => [cx + x2 * s - x1 * s * 0.5, cy - x3 * s + x1 * s * 0.38];
const pt = (p) => p.map((v) => v.toFixed(1)).join(',');

function pfeil(a, b, farbe, breite = 3.2) {
  const [x1, y1] = a, [x2, y2] = b, w = Math.atan2(y2 - y1, x2 - x1), l = 9;
  const s1 = [x2 - l * Math.cos(w - 0.42), y2 - l * Math.sin(w - 0.42)], s2 = [x2 - l * Math.cos(w + 0.42), y2 - l * Math.sin(w + 0.42)];
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round"/>
    <path d="M${pt(s1)} L${pt([x2, y2])} L${pt(s2)}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const MOTIVE = {
  vektoren: () => {
    const O = P(0, 0, 0);
    return [pfeil(O, P(0, 3, 2), '#ff8a65'), pfeil(P(2, -1, 0), P(2, 2, 2), '#ff8a65', 2.2), pfeil(O, P(3, 1, 1), '#ffd166'), pfeil(P(0, 3, 2), P(3, 1, 1), '#7ee0c3', 2.4)].join('')
      + [P(0, 3, 2), P(3, 1, 1)].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="#fff"/>`).join('');
  },
  rechnen: () => {
    const O = P(0, 0, 0), a = P(2, 2, 1), b = P(0, 1, 3), s = P(2, 3, 4);
    return `<path d="M${pt(O)} L${pt(a)} L${pt(s)} L${pt(b)} Z" fill="rgba(126,224,195,.14)" stroke="rgba(255,255,255,.25)" stroke-dasharray="4 4"/>`
      + pfeil(O, a, '#ffd166') + pfeil(O, b, '#ff8a65') + pfeil(O, s, '#7ee0c3', 3.6);
  },
  geraden: () => {
    const g1 = P(-2, -3, 0), g2 = P(3, 4, 4), h1 = P(3, -2, 3.5), h2 = P(-2, 4, 0.5);
    const S = P(1, 1.2, 2.2);
    return `<line x1="${g1[0]}" y1="${g1[1]}" x2="${g2[0]}" y2="${g2[1]}" stroke="#7ee0c3" stroke-width="3.4" stroke-linecap="round"/>
      <line x1="${h1[0]}" y1="${h1[1]}" x2="${h2[0]}" y2="${h2[1]}" stroke="#ff8a65" stroke-width="3.4" stroke-linecap="round"/>`
      + pfeil(P(0, 0, 0), P(1, 1.2, 2.2), '#ffd166', 2.2) + `<circle cx="${S[0]}" cy="${S[1]}" r="5.5" fill="#fff"/>`;
  },
};

export function titelbild(motiv = 'vektoren', id = 't') {
  const O = P(0, 0, 0);
  const achsen = [[P(4.5, 0, 0)], [P(0, 6, 0)], [P(0, 0, 4.2)]].map(([e]) => `<line x1="${O[0]}" y1="${O[1]}" x2="${e[0]}" y2="${e[1]}" stroke="rgba(255,255,255,.45)" stroke-width="1.4"/>`).join('');
  const gitter = [];
  for (let k = -1; k <= 5; k++) {
    const a = P(-1, k, 0), b = P(4, k, 0), c = P(k * 0.8, -1, 0), d = P(k * 0.8, 6, 0);
    gitter.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line x1="${c[0]}" y1="${c[1]}" x2="${d[0]}" y2="${d[1]}"/>`);
  }
  return `<svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" class="titelbild" aria-hidden="true">
    <defs><linearGradient id="v${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16485a"/><stop offset="1" stop-color="#0c2a35"/></linearGradient></defs>
    <rect width="300" height="180" fill="url(#v${id})"/>
    <g stroke="rgba(255,255,255,.07)" stroke-width="1">${gitter.join('')}</g>
    ${achsen}${(MOTIVE[motiv] || MOTIVE.vektoren)()}
  </svg>`;
}

// Fortschrittsring
export function ring(anteil, groesse = 56, text = true) {
  const r = groesse / 2 - 5, u = 2 * Math.PI * r, p = Math.round(anteil * 100);
  return `<svg class="ring" width="${groesse}" height="${groesse}" viewBox="0 0 ${groesse} ${groesse}" role="img" aria-label="${p} Prozent erledigt">
    <circle cx="${groesse / 2}" cy="${groesse / 2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="5"/>
    <circle cx="${groesse / 2}" cy="${groesse / 2}" r="${r}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"
      stroke-dasharray="${(u * anteil).toFixed(1)} ${u.toFixed(1)}" transform="rotate(-90 ${groesse / 2} ${groesse / 2})"/>
    ${text ? `<text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="${groesse * 0.26}" font-weight="700" fill="currentColor">${p}%</text>` : ''}
  </svg>`;
}
