// Ebenes Koordinatensystem (2D) für Funktionen, ebene Punkte und Vektoren. Liegt als Schicht über dem 3D-Raum
// und wird nur gezeigt, wenn die Werkstatt etwas Ebenes zeichnet. Ziehen verschiebt, Mausrad oder zwei Finger zoomen.
// Objekte (Gleitkommazahlen):
//   { art: 'graph', abschnitte: [{ f, lo, hi, loIncl, hiIncl }], name, farbe, gestrichelt }
//   { art: 'punkt', p: [x, y], name, farbe, klein, hohl }
//   { art: 'vektor', von, v, name, farbe }
//   { art: 'strecke', a, b, name, farbe }   { art: 'vieleck', punkte, name, farbe }   { art: 'gerade', s, u, name, farbe }
import { pfeile } from '../kern/mathml.js';

const SVG = 'http://www.w3.org/2000/svg';
const ACHSE = '#3b4540';
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const zahlText = (x) => String(Math.round(x * 1000) / 1000).replace('-', '−').replace('.', ',');
function schritt(spanne, breite) {
  const roh = spanne / Math.max(4, Math.min(12, breite / 70)), p = 10 ** Math.floor(Math.log10(roh)), f = roh / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
}

let stilDa = false;
function stil() {
  if (stilDa) return; stilDa = true;
  const s = document.createElement('style');
  s.textContent = `
  .ebene2d { position: absolute; inset: 0; background: #fff; z-index: 2; touch-action: none; user-select: none; -webkit-user-select: none; }
  .ebene2d[hidden] { display: none; }
  .ebene2d svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; cursor: grab; }
  .ebene2d svg:active { cursor: grabbing; }
  .ebene2d .etiketten { position: absolute; inset: 0; pointer-events: none; }
  .ebene2d .et { position: absolute; left: 0; top: 0; font-size: 15px; font-weight: 600; white-space: nowrap; text-shadow: 0 0 3px #fff, 0 0 3px #fff, 0 0 3px #fff; transform: translate(.35em, -1.35em); }
  .ebene2d .et.zahl { font-size: 11px; font-weight: 400; color: #8a938e; transform: translate(.25em, .1em); }
  .ebene2d .et.zahl.y { transform: translate(.3em, -.55em); }
  .ebene2d .et.achse { font-size: 15px; font-style: italic; color: ${ACHSE}; font-weight: 400; }
  .ebene2d .zoom { position: absolute; right: .5rem; top: .5rem; display: flex; gap: .3rem; }
  .ebene2d .zoom button { width: 2rem; height: 2rem; border: 1px solid #d8dfdb; border-radius: 8px; background: #fff; cursor: pointer; font-size: 1rem; line-height: 1; }
  .zweidimensional .raum-leiste [data-ansicht], .zweidimensional .raum-leiste .tipp { display: none; }
  `;
  document.head.append(s);
}

export class Ebene {
  constructor(huelle) {
    stil();
    this.huelle = huelle;
    this.el = document.createElement('div');
    this.el.className = 'ebene2d';
    this.el.hidden = true;
    this.el.innerHTML = '<svg aria-label="Ebenes Koordinatensystem. Ziehen verschiebt, Mausrad oder zwei Finger zoomen."></svg><div class="etiketten"></div><div class="zoom"><button data-z="+" aria-label="vergrößern">+</button><button data-z="-" aria-label="verkleinern">−</button><button data-z="0" aria-label="Ansicht zurücksetzen">⌂</button></div>';
    huelle.append(this.el);
    this.svg = this.el.querySelector('svg');
    this.lab = this.el.querySelector('.etiketten');
    this.objekte = [];
    this.achsen = ['x', 'y'];
    this.manuell = false;
    this.cx = 0; this.cy = 0; this.s = 40;
    this.gitter = true;
    this.zeiger = new Map();
    this.el.querySelector('.zoom').addEventListener('click', (e) => {
      const z = e.target.closest('[data-z]'); if (!z) return;
      if (z.dataset.z === '0') { this.manuell = false; this.einpassen(); }
      else { this.manuell = true; this.s *= z.dataset.z === '+' ? 1.4 : 1 / 1.4; }
      this.zeichne();
    });
    this.svg.addEventListener('pointerdown', (e) => { this.svg.setPointerCapture(e.pointerId); this.zeiger.set(e.pointerId, [e.clientX, e.clientY]); });
    this.svg.addEventListener('pointermove', (e) => {
      if (!this.zeiger.has(e.pointerId)) return;
      const alt = this.zeiger.get(e.pointerId);
      if (this.zeiger.size === 1) {
        this.cx -= (e.clientX - alt[0]) / this.s; this.cy += (e.clientY - alt[1]) / this.s;
      } else if (this.zeiger.size === 2) {
        const [a, b] = [...this.zeiger.values()];
        const anderer = a === alt ? b : a;
        const d0 = Math.hypot(alt[0] - anderer[0], alt[1] - anderer[1]), d1 = Math.hypot(e.clientX - anderer[0], e.clientY - anderer[1]);
        if (d0 > 10) this.s *= d1 / d0;
      }
      this.zeiger.set(e.pointerId, [e.clientX, e.clientY]);
      this.manuell = true;
      this.zeichne();
    });
    const los = (e) => this.zeiger.delete(e.pointerId);
    this.svg.addEventListener('pointerup', los); this.svg.addEventListener('pointercancel', los);
    this.svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const r = this.svg.getBoundingClientRect();
      const [wx, wy] = this.welt(e.clientX - r.left, e.clientY - r.top);
      const f = Math.exp(-e.deltaY * 0.0015);
      this.s = Math.min(4000, Math.max(2, this.s * f));
      // Punkt unter dem Zeiger bleibt stehen
      const [nx, ny] = this.welt(e.clientX - r.left, e.clientY - r.top);
      this.cx += wx - nx; this.cy += wy - ny;
      this.manuell = true;
      this.zeichne();
    }, { passive: false });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (!this.el.hidden) this.zeichne(); }).observe(huelle);
  }

  sichtbar(an) {
    this.el.hidden = !an;
    const bereich = this.huelle.closest('.raum-bereich');
    if (bereich) bereich.classList.toggle('zweidimensional', an);
    if (an) this.zeichne();
  }

  get w() { return this.huelle.clientWidth || 600; }
  get h() { return this.huelle.clientHeight || 400; }
  px(x, y) { return [this.w / 2 + (x - this.cx) * this.s, this.h / 2 - (y - this.cy) * this.s]; }
  welt(px, py) { return [this.cx + (px - this.w / 2) / this.s, this.cy - (py - this.h / 2) / this.s]; }

  einpassen() {
    const pts = [[0, 0]];
    for (const o of this.objekte) {
      if (o.frei) continue;
      if (o.art === 'punkt') pts.push(o.p);
      if (o.art === 'vektor') pts.push(o.von, [o.von[0] + o.v[0], o.von[1] + o.v[1]]);
      if (o.art === 'strecke') pts.push(o.a, o.b);
      if (o.art === 'vieleck') pts.push(...o.punkte);
      if (o.art === 'gerade') pts.push(o.s);
    }
    const fin = pts.filter((p) => isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) < 1e6 && Math.abs(p[1]) < 1e6);
    const xs = fin.map((p) => p[0]), ys = fin.map((p) => p[1]);
    const x0 = Math.min(-5, ...xs), x1 = Math.max(5, ...xs), y0 = Math.min(-5, ...ys), y1 = Math.max(5, ...ys);
    const rx = (x1 - x0) * 1.15, ry = (y1 - y0) * 1.15;
    this.s = Math.max(2, Math.min(this.w / rx, this.h / ry));
    this.cx = (x0 + x1) / 2; this.cy = (y0 + y1) / 2;
    if (Math.abs(this.cx) < (x1 - x0) * 0.2) this.cx = 0;
    if (Math.abs(this.cy) < (y1 - y0) * 0.2) this.cy = 0;
  }

  zeige(objekte, achsen = ['x', 'y']) {
    this.objekte = objekte;
    this.achsen = achsen;
    if (!this.manuell) this.einpassen();
    if (!this.el.hidden) this.zeichne();
  }

  // ---------- Zeichnen ----------
  zeichne() {
    const w = this.w, h = this.h;
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const teile = [], et = [];
    const [xa, yb] = this.welt(0, h), [xb, ya] = this.welt(w, 0);
    const st = schritt(Math.max(xb - xa, 1e-9), w);
    // Gitter
    if (this.gitter) {
      const linien = [];
      for (let x = Math.ceil(xa / st) * st; x <= xb; x += st) { const [p] = this.px(x, 0); linien.push(`M${p.toFixed(1)} 0V${h}`); }
      for (let y = Math.ceil(yb / st) * st; y <= ya; y += st) { const [, q] = this.px(0, y); linien.push(`M0 ${q.toFixed(1)}H${w}`); }
      teile.push(`<path d="${linien.join('')}" stroke="#e3e9e6" stroke-width="1" fill="none"/>`);
    }
    // Achsen mit Pfeilen
    const [ox, oy] = this.px(0, 0);
    const axY = Math.min(h - 18, Math.max(18, oy)), axX = Math.min(w - 18, Math.max(18, ox));
    teile.push(`<path d="M0 ${axY}H${w - 2}M${axX} ${h}V2" stroke="${ACHSE}" stroke-width="1.3" fill="none"/>`);
    teile.push(`<path d="M${w - 2} ${axY}l-11 -4v8zM${axX} 2l-4 11h8z" fill="${ACHSE}"/>`);
    et.push({ text: this.achsen[0], x: w - 16, y: axY + 22, k: 'achse' }, { text: this.achsen[1], x: axX - 22, y: 16, k: 'achse' });
    const striche = [];
    for (let x = Math.ceil(xa / st) * st; x <= xb; x += st) {
      if (Math.abs(x) < st / 2) continue; const [p] = this.px(x, 0);
      if (p > w - 30) continue;
      striche.push(`M${p.toFixed(1)} ${axY - 4}V${axY + 4}`); et.push({ text: zahlText(x), x: p - 4, y: axY + 2, k: 'zahl' });
    }
    for (let y = Math.ceil(yb / st) * st; y <= ya; y += st) {
      if (Math.abs(y) < st / 2) continue; const [, q] = this.px(0, y);
      if (q < 30) continue;
      striche.push(`M${axX - 4} ${q.toFixed(1)}H${axX + 4}`); et.push({ text: zahlText(y), x: axX + 2, y: q, k: 'zahl y' });
    }
    teile.push(`<path d="${striche.join('')}" stroke="${ACHSE}" stroke-width="1.2"/>`);
    if (ox > 0 && ox < w && oy > 0 && oy < h) et.push({ text: '0', x: ox - 12, y: oy + 2, k: 'zahl' });

    // Inhalt: Flächen zuerst, dann Linien, dann Punkte
    const ordnung = { flaeche: 0, vieleck: 0, graph: 1, gerade: 1, strecke: 2, vektor: 3, punkt: 4 };
    const liste = this.objekte.slice().sort((a, b) => (ordnung[a.art] ?? 5) - (ordnung[b.art] ?? 5));
    for (const o of liste) {
      const f = o.farbe || '#1f4fb8';
      if (o.art === 'graph') {
        const n = Math.max(200, Math.round(w / 1.5));
        for (const a of o.abschnitte) {
          const lo = Math.max(a.lo, xa), hi = Math.min(a.hi, xb);
          if (!(hi > lo)) continue;
          let d = '', zug = false, alt = null;
          for (let i = 0; i <= n; i++) {
            const x = lo + (hi - lo) * i / n;
            const y = a.f(x);
            if (!isFinite(y)) { zug = false; alt = null; continue; }
            const [p, q] = this.px(x, y);
            const draussen = q < -4 * h || q > 5 * h;
            if (alt && zug && Math.abs(q - alt[1]) > 2 * h) {
              // Sprung oder Pol zwischen zwei Stellen: prüfen, ob der Wert dazwischen springt
              const ym = a.f((x + alt[2]) / 2);
              const [, qm] = this.px(0, ym);
              if (!isFinite(ym) || Math.abs(qm - (q + alt[1]) / 2) > h) zug = false;
            }
            if (draussen) { if (zug) d += `L${p.toFixed(1)} ${Math.max(-4 * h, Math.min(5 * h, q)).toFixed(1)}`; zug = false; alt = null; continue; }
            d += `${zug ? 'L' : 'M'}${p.toFixed(1)} ${q.toFixed(1)}`;
            zug = true; alt = [p, q, x];
          }
          if (d) teile.push(`<path d="${d}" stroke="${f}" stroke-width="2.4" fill="none" stroke-linejoin="round"${o.gestrichelt ? ' stroke-dasharray="6 5"' : ''}/>`);
          // Randpunkte abschnittsweise definierter Funktionen: voll = gehört dazu, hohl = gehört nicht dazu
          for (const [rx, incl] of [[a.lo, a.loIncl], [a.hi, a.hiIncl]]) {
            if (!isFinite(rx) || rx < xa || rx > xb || !a.rand) continue;
            const ry = a.f(rx + (rx === a.lo ? 1e-9 : -1e-9));
            if (!isFinite(ry)) continue;
            const [p, q] = this.px(rx, ry);
            teile.push(`<circle cx="${p}" cy="${q}" r="4.2" fill="${incl ? f : '#fff'}" stroke="${f}" stroke-width="2"/>`);
          }
        }
        for (const pt of o.punkte || []) {
          if (pt.x < xa || pt.x > xb) continue;
          const [p, q] = this.px(pt.x, pt.y);
          teile.push(`<circle cx="${p}" cy="${q}" r="4.2" fill="${pt.hohl ? '#fff' : f}" stroke="${f}" stroke-width="2"/>`);
        }
        if (o.name) {
          // Name dort, wo der Graph im Bild ist (rechts)
          for (let i = 0; i <= 40; i++) {
            const x = xb - (xb - xa) * (0.08 + i * 0.02);
            const a = o.abschnitte.find((t) => x >= t.lo && x <= t.hi);
            if (!a) continue;
            const y = a.f(x);
            if (!isFinite(y) || y > ya || y < yb) continue;
            const [p, q] = this.px(x, y);
            if (q < 24 || q > h - 24) continue;
            et.push({ text: o.name, x: p, y: q, farbe: f, html: o.nameHTML });
            break;
          }
        }
      } else if (o.art === 'punkt') {
        const [p, q] = this.px(o.p[0], o.p[1]);
        teile.push(`<circle cx="${p}" cy="${q}" r="${o.klein ? 2.6 : 4.6}" fill="${o.hohl ? '#fff' : f}" stroke="${f}" stroke-width="${o.hohl ? 2 : 1}"/>`);
        if (o.name) et.push({ text: o.name, x: p, y: q, farbe: f });
      } else if (o.art === 'vektor') {
        const [p, q] = this.px(o.von[0], o.von[1]), [r, t] = this.px(o.von[0] + o.v[0], o.von[1] + o.v[1]);
        const l = Math.hypot(r - p, t - q); if (l < 1) continue;
        const ux = (r - p) / l, uy = (t - q) / l, sp = Math.min(13, l * 0.4);
        teile.push(`<path d="M${p} ${q}L${r - ux * sp * 0.8} ${t - uy * sp * 0.8}" stroke="${f}" stroke-width="2.4"/>`);
        teile.push(`<path d="M${r} ${t}L${r - ux * sp - uy * sp * 0.38} ${t - uy * sp + ux * sp * 0.38}L${r - ux * sp + uy * sp * 0.38} ${t - uy * sp - ux * sp * 0.38}Z" fill="${f}"/>`);
        if (o.name) et.push({ text: o.name, x: (p + r) / 2 - uy * 8, y: (q + t) / 2 + ux * 8, farbe: f });
      } else if (o.art === 'strecke') {
        const [p, q] = this.px(o.a[0], o.a[1]), [r, t] = this.px(o.b[0], o.b[1]);
        teile.push(`<path d="M${p} ${q}L${r} ${t}" stroke="${f}" stroke-width="2.2"${o.gestrichelt ? ' stroke-dasharray="6 5"' : ''}/>`);
      } else if (o.art === 'flaeche') {
        // Fläche zwischen Graph und x-Achse von a bis b (bestimmtes Integral)
        const lo = Math.max(Math.min(o.a, o.b), xa), hi = Math.min(Math.max(o.a, o.b), xb);
        if (!(hi > lo)) continue;
        const n = 240; let d = '';
        for (let i = 0; i <= n; i++) {
          const x = lo + (hi - lo) * i / n; let y = o.f(x);
          if (!isFinite(y)) y = 0;
          const [p, q] = this.px(x, Math.max(yb - (ya - yb), Math.min(ya + (ya - yb), y)));
          d += `${i ? 'L' : 'M'}${p.toFixed(1)} ${q.toFixed(1)}`;
        }
        const [p1] = this.px(hi, 0), [p0, q0] = this.px(lo, 0);
        d += `L${p1.toFixed(1)} ${q0.toFixed(1)}L${p0.toFixed(1)} ${q0.toFixed(1)}Z`;
        teile.push(`<path d="${d}" fill="${f}" fill-opacity="0.22" stroke="none"/>`);
      } else if (o.art === 'vieleck') {
        const d = o.punkte.map((pt, i) => { const [p, q] = this.px(pt[0], pt[1]); return `${i ? 'L' : 'M'}${p} ${q}`; }).join('') + 'Z';
        teile.push(`<path d="${d}" fill="${f}" fill-opacity="0.16" stroke="${f}" stroke-width="2"/>`);
      } else if (o.art === 'gerade') {
        const l = Math.hypot(o.u[0], o.u[1]); if (l < 1e-12) continue;
        const R = (xb - xa + ya - yb) * 2 / l;
        const [p, q] = this.px(o.s[0] - R * o.u[0], o.s[1] - R * o.u[1]), [r, t] = this.px(o.s[0] + R * o.u[0], o.s[1] + R * o.u[1]);
        teile.push(`<path d="M${p} ${q}L${r} ${t}" stroke="${f}" stroke-width="2.2"${o.gestrichelt ? ' stroke-dasharray="6 5"' : ''}/>`);
        if (o.name) {
          // Name am Bildrand
          for (let k = 0.85; k > 0; k -= 0.05) { const x = p + (r - p) * (0.5 + (k - 0.5) * 0.25), y = q + (t - q) * (0.5 + (k - 0.5) * 0.25); if (x > 20 && x < w - 40 && y > 20 && y < h - 20) { et.push({ text: o.name, x, y, farbe: f }); break; } }
        }
      }
    }
    this.svg.innerHTML = teile.join('');
    this.lab.innerHTML = et.map((e) => `<span class="et ${e.k || ''}" style="left:${e.x.toFixed(1)}px;top:${e.y.toFixed(1)}px;${e.farbe ? `color:${e.farbe}` : ''}">${e.html || pfeile(esc(e.text))}</span>`).join('');
  }
}
