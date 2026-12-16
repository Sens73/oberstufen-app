// 3D-Koordinatensystem in Schulkonvention: x1 nach vorne links, x2 nach rechts, x3 nach oben.
// Parallelprojektion (parallele Geraden sehen parallel aus). Pfeilspitzen flach wie im Schulbuch,
// immer zum Betrachter gedreht. Beschriftungen werden bei jedem Bild neu so gesetzt, dass sie weder
// einander noch Linien und Pfeile verdecken.
// Objekte (Gleitkommazahlen):
//   { art: 'punkt', p, name, farbe, klein }
//   { art: 'vektor', von, v, name, farbe, gestrichelt }
//   { art: 'gerade', s, u, name, farbe, dick, gestrichelt }
//   { art: 'strecke', a, b, name, farbe, gestrichelt }
//   { art: 'gerade', …, verdeckt }   (verdeckt: Teile hinter einer deckenden Ebene gestrichelt, passt sich beim Drehen an)
//   { art: 'ebene', n, d, name, farbe, blass, ecken, deckt }     (n·x = d; blass: nur angedeutet, z. B. Koordinatenebenen;
//      ecken: nur dieses Rechteck zeichnen; deckt: verdeckt Geraden mit verdeckt)
import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { pfeile } from '../kern/mathml.js';

const ACHSFARBE = '#3b4540';
const ANSICHTEN = { schraeg: [11, 5, 7], x1x2: [0.001, 0, 20], x2x3: [20, 0, 0], x1x3: [0, -20, 0] };
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (k, a) => a.map((x) => k * x);
const len = (a) => Math.hypot(...a);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function schritt(spanne) {
  const roh = spanne / 6, p = 10 ** Math.floor(Math.log10(roh)), f = roh / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
}
const escHTML = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export class Raum {
  constructor(huelle) {
    this.huelle = huelle;
    this.objekte = [];
    this.etiketten = [];
    this.spitzen = [];
    this.segmente = [];
    this.marken = []; // Punkte als Hindernisse für Beschriftungen
    this.gitter = true;
    this.ebene = document.createElement('div');
    this.ebene.className = 'raum-etiketten';
    huelle.append(this.ebene);
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    } catch (e) {
      huelle.insertAdjacentHTML('beforeend', '<p class="raum-fehler">Die 3D-Ansicht braucht WebGL. Bitte einen aktuellen Browser verwenden.</p>');
      return;
    }
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.domElement.setAttribute('aria-label', '3D-Koordinatensystem. Mit Maus oder Finger drehen, mit Mausrad oder zwei Fingern zoomen.');
    huelle.prepend(this.renderer.domElement);
    this.szene = new THREE.Scene();
    this.szene.background = new THREE.Color('#ffffff');
    this.kamera = new THREE.OrthographicCamera(-10, 10, 10, -10, -1000, 1000);
    this.kamera.up.set(0, 0, 1);
    this.steuerung = new OrbitControls(this.kamera, this.renderer.domElement);
    this.steuerung.addEventListener('change', () => this.zeichne());
    this.welt = new THREE.Group();
    this.inhalt = new THREE.Group();
    this.szene.add(this.welt, this.inhalt);
    this.ausdehnung = 6;
    new ResizeObserver(() => this.groesse()).observe(huelle);
    this.ansicht('schraeg');
  }

  groesse() {
    if (!this.renderer) return;
    const w = this.huelle.clientWidth, h = this.huelle.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    const e = this.ausdehnung * 1.25, v = w / h;
    Object.assign(this.kamera, v >= 1 ? { left: -e * v, right: e * v, top: e, bottom: -e } : { left: -e, right: e, top: e / v, bottom: -e / v });
    this.kamera.updateProjectionMatrix();
    this.zeichne();
  }

  ansicht(name) {
    if (!this.renderer) return;
    this.kamera.position.set(...(ANSICHTEN[name] || ANSICHTEN.schraeg));
    this.kamera.zoom = 1;
    this.steuerung.target.set(0, 0, 0);
    this.kamera.updateProjectionMatrix();
    this.steuerung.update();
    this.groesse();
  }

  zeige(objekte) {
    this.objekte = objekte;
    if (!this.renderer) return;
    const punkte = [[0, 0, 0]];
    for (const o of objekte) {
      if (o.frei) continue;
      if (o.art === 'punkt') punkte.push(o.p);
      if (o.art === 'vektor') punkte.push(o.von, add(o.von, o.v));
      if (o.art === 'gerade') punkte.push(o.s, add(o.s, o.u));
      if (o.art === 'strecke') punkte.push(o.a, o.b);
      if (o.art === 'vieleck') punkte.push(...o.punkte);
    }
    const max = Math.max(4, ...punkte.flat().map((x) => Math.abs(x) * 1.2));
    const neu = max <= 10 ? Math.ceil(max) : Math.ceil(max / 5) * 5;
    const geaendert = neu !== this.ausdehnung;
    this.ausdehnung = neu;
    this.baueWelt();
    this.baueInhalt();
    if (geaendert) this.groesse(); else this.zeichne();
  }

  // ---------- Bausteine ----------
  leeren(gruppe, art) {
    gruppe.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    gruppe.clear();
    this.etiketten = this.etiketten.filter((e) => { if (e.art === art) { e.el.remove(); return false; } return true; });
    this.spitzen = this.spitzen.filter((s) => s.art !== art);
    this.segmente = this.segmente.filter((s) => s.art !== art);
    this.marken = this.marken.filter((m) => m.art !== art);
  }

  // typ: 'punkt' | 'vektor' | 'gerade' | 'achse' | 'zahl' | 'ebene'; richtung (Welt) für Pfeile/Geraden
  etikett(text, pos, farbe, art, typ, richtung = null) {
    const el = document.createElement('span');
    el.className = 'raum-etikett ' + typ;
    el.innerHTML = pfeile(escHTML(text));
    el.style.color = farbe;
    this.ebene.append(el);
    this.etiketten.push({ el, pos, art, typ, richtung });
  }

  // stil (wahlweise): { material: Zusatz fürs Material, reihe: renderOrder }
  stab(a, b, farbe, dicke, gruppe, gestrichelt = false, art = 'inhalt', kollision = true, stil = null) {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    const laenge = A.distanceTo(Bv);
    if (laenge < 1e-9) return;
    if (kollision) this.segmente.push({ a, b, art });
    const material = new THREE.MeshBasicMaterial({ color: farbe, ...(stil?.material || {}) });
    const stuecke = gestrichelt ? Math.max(1, Math.round(laenge / (this.ausdehnung * 0.04))) : 1;
    for (let i = 0; i < stuecke; i++) {
      if (gestrichelt && i % 2) continue;
      const p = A.clone().lerp(Bv, i / stuecke), q = A.clone().lerp(Bv, (i + 1) / stuecke);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(dicke, dicke, p.distanceTo(q), 8), material);
      m.position.copy(p.clone().add(q).multiplyScalar(0.5));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
      if (stil?.reihe != null) m.renderOrder = stil.reihe;
      gruppe.add(m);
    }
  }

  // Pfeil mit flacher Spitze (Dreieck), die in zeichne() zum Betrachter gedreht wird
  pfeil(von, v, farbe, gruppe, dicke, gestrichelt = false, art = 'inhalt') {
    const l = len(v);
    if (l < 1e-9) return;
    const spitze = Math.min(l * 0.4, this.ausdehnung * 0.075);
    const ende = add(von, mul((l - spitze * 0.85) / l, v));
    this.stab(von, ende, farbe, dicke, gruppe, gestrichelt, art);
    this.segmente.push({ a: ende, b: add(von, v), art });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: farbe, side: THREE.DoubleSide }));
    gruppe.add(mesh);
    this.spitzen.push({ mesh, spitze: add(von, v), richtung: mul(1 / l, v), laenge: spitze, breite: spitze * 0.36, art });
  }

  kugel(p, farbe, r, gruppe) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: farbe }));
    m.position.set(...p);
    gruppe.add(m);
  }

  baueWelt() {
    this.leeren(this.welt, 'welt');
    const e = this.ausdehnung, d = e * 0.0035, st = schritt(2 * e);
    const namen = ['x₁', 'x₂', 'x₃'];
    for (let k = 0; k < 3; k++) {
      const a = [0, 0, 0], b = [0, 0, 0];
      a[k] = -e; b[k] = e;
      this.pfeil(a, sub(b, a), ACHSFARBE, this.welt, d, false, 'welt');
      const n = [0, 0, 0]; n[k] = e * 1.04;
      this.etikett(namen[k], n, ACHSFARBE, 'welt', 'achse', sub(b, a));
      for (let x = st; x < e - 1e-9; x += st) {
        for (const w of [x, -x]) {
          const p = [0, 0, 0]; p[k] = w;
          const q = k === 2 ? [e * 0.015, 0, 0] : [0, 0, e * 0.015];
          this.stab(sub(p, q), add(p, q), ACHSFARBE, d * 0.6, this.welt, false, 'welt', false);
          this.etikett(String(Math.round(w * 1000) / 1000).replace('-', '−').replace('.', ','), p, '#8a938e', 'welt', 'zahl');
        }
      }
    }
    if (this.gitter) {
      const pts = [];
      for (let x = -e; x <= e + 1e-9; x += st) pts.push(new THREE.Vector3(x, -e, 0), new THREE.Vector3(x, e, 0), new THREE.Vector3(-e, x, 0), new THREE.Vector3(e, x, 0));
      this.welt.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#e3e9e6' })));
    }
  }

  ausschnitt(s, u) {
    const e = this.ausdehnung;
    let lo = -Infinity, hi = Infinity;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(u[k]) < 1e-12) { if (Math.abs(s[k]) > e) return null; continue; }
      const a = (-e - s[k]) / u[k], b = (e - s[k]) / u[k];
      lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
    }
    return hi > lo ? [add(s, mul(lo, u)), add(s, mul(hi, u))] : null;
  }

  bereich(s, u) {
    const r = this.ausschnitt(s, u);
    if (!r) return [0, 0];
    const t = (p) => dot(sub(p, s), u) / dot(u, u);
    return [t(r[0]), t(r[1])].sort((a, b) => a - b);
  }

  // Schnittvieleck einer Ebene mit dem Würfel [-e, e]³
  vieleck(n, d) {
    const e = this.ausdehnung, ecken = [];
    for (let i = 0; i < 8; i++) ecken.push([i & 1 ? e : -e, i & 2 ? e : -e, i & 4 ? e : -e]);
    const pts = [];
    for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) {
      const j = i ^ (1 << k); if (j < i) continue;
      const p = ecken[i], q = ecken[j], a = dot(n, p) - d, b = dot(n, q) - d;
      if (Math.abs(a) < 1e-9) pts.push(p);
      if (a * b < 0) pts.push(add(p, mul(a / (a - b), sub(q, p))));
    }
    if (pts.length < 3) return [];
    const m = mul(1 / pts.length, pts.reduce(add, [0, 0, 0]));
    const u = sub(pts[0], m), w = cross(n, u);
    return pts.sort((p, q) => Math.atan2(dot(sub(p, m), w), dot(sub(p, m), u)) - Math.atan2(dot(sub(q, m), w), dot(sub(q, m), u)));
  }

  baueInhalt() {
    this.leeren(this.inhalt, 'inhalt');
    const e = this.ausdehnung;
    // Jede Bezeichnung und jeder gleiche Pfeil/Punkt nur einmal (das erste Objekt gewinnt)
    const r = (v) => v.map((x) => Math.round(x * 1e6) / 1e6).join(',');
    const gesehen = new Set(), namen = new Set();
    const liste = [];
    for (const o of this.objekte) {
      const key = o.art === 'vektor' ? `v${r(o.von)}|${r(o.v)}` : o.art === 'punkt' && o.name ? `p${r(o.p)}|${o.name}` : null;
      if (key && gesehen.has(key)) continue;
      if (key) gesehen.add(key);
      const name = o.name && String(o.name).replace(/\s+/g, '');
      liste.push(name && namen.has(name) ? { ...o, name: '' } : o);
      if (name) namen.add(name);
    }
    for (const o of liste) {
      const f = o.farbe || '#1f4fb8';
      if (o.art === 'punkt') {
        this.kugel(o.p, f, e * (o.klein ? 0.011 : 0.017), this.inhalt);
        this.marken.push({ p: o.p, art: 'inhalt' });
        if (o.name) this.etikett(o.name, o.p, f, 'inhalt', 'punkt');
      } else if (o.art === 'vektor') {
        this.pfeil(o.von, o.v, f, this.inhalt, e * (o.dick ? 0.009 : 0.006), o.gestrichelt);
        if (o.name) this.etikett(o.name, add(o.von, mul(0.5, o.v)), f, 'inhalt', 'vektor', o.v);
      } else if (o.art === 'gerade') {
        let enden = this.ausschnitt(o.s, o.u);
        if (o.bis) { // Gerade über den Würfel hinaus bis zu diesen Punkten verlängern
          const uu = dot(o.u, o.u), tt = o.bis.map((p) => dot(sub(p, o.s), o.u) / uu);
          const [a0, b0] = enden ? enden.map((p) => dot(sub(p, o.s), o.u) / uu) : [0, 0];
          const rand = (this.ausdehnung * 0.12) / Math.sqrt(uu); // immer ein Stück über X hinaus
          const lo = Math.min(a0, b0, ...tt.map((t) => t - rand)), hi = Math.max(a0, b0, ...tt.map((t) => t + rand));
          enden = [add(o.s, mul(lo, o.u)), add(o.s, mul(hi, o.u))];
        }
        if (!enden) continue;
        const dicke = e * (o.dick ? 0.0065 : 0.004);
        if (o.verdeckt) {
          // Sichtbarer Teil normal (nach den deckenden Ebenen gezeichnet, also hinter ihnen unsichtbar),
          // dazu eine gestrichelte Kopie, die nur dort erscheint, wo die Gerade verdeckt ist.
          this.stab(enden[0], enden[1], f, dicke, this.inhalt, false, 'inhalt', true, { material: { transparent: true }, reihe: 0 });
          this.stab(enden[0], enden[1], f, dicke * 0.85, this.inhalt, true, 'inhalt', false, { material: { transparent: true, depthFunc: THREE.GreaterDepth }, reihe: 1 });
        } else this.stab(enden[0], enden[1], f, dicke, this.inhalt, o.gestrichelt);
        if (o.name) this.etikett(o.name, add(enden[0], mul(0.88, sub(enden[1], enden[0]))), f, 'inhalt', 'gerade', o.u);
      } else if (o.art === 'etikett') { // nur Beschriftung, z. B. Winkel am Winkelbogen
        this.etikett(o.name, o.p, f, 'inhalt', 'punkt');
      } else if (o.art === 'strecke') {
        this.stab(o.a, o.b, f, e * 0.004, this.inhalt, o.gestrichelt);
        if (o.name) this.etikett(o.name, mul(0.5, add(o.a, o.b)), f, 'inhalt', 'gerade', sub(o.b, o.a));
      } else if (o.art === 'vieleck') {
        const P = o.punkte;
        if (P.length < 3) continue;
        const pos = [];
        for (let i = 1; i < P.length - 1; i++) pos.push(...P[0], ...P[i], ...P[i + 1]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
        mesh.renderOrder = -1;
        this.inhalt.add(mesh);
        P.forEach((p, i) => this.stab(p, P[(i + 1) % P.length], f, e * 0.004, this.inhalt));
      } else if (o.art === 'ebene') {
        const poly = o.ecken || this.vieleck(o.n, o.d);
        if (poly.length < 3) continue;
        const pos = [];
        for (let i = 1; i < poly.length - 1; i++) pos.push(...poly[0], ...poly[i], ...poly[i + 1]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: o.dick ? 0.28 : o.blass ? 0.05 : 0.18, side: THREE.DoubleSide, depthWrite: !!o.deckt }));
        mesh.renderOrder = -1;
        this.inhalt.add(mesh);
        this.inhalt.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(poly.map((p) => new THREE.Vector3(...p))), new THREE.LineBasicMaterial({ color: f, transparent: true, opacity: o.blass ? 0.25 : 0.6 })));
        if (o.name) this.etikett(o.name, add(mul(0.8, poly[0]), mul(0.2, mul(1 / poly.length, poly.reduce(add, [0, 0, 0])))), f, 'inhalt', 'ebene');
      }
    }
  }

  // ---------- Zeichnen ----------
  zeichne() {
    if (!this.renderer) return;
    // flache Pfeilspitzen zum Betrachter drehen
    const blick = new THREE.Vector3();
    this.kamera.getWorldDirection(blick);
    const b = [blick.x, blick.y, blick.z];
    for (const s of this.spitzen) {
      let seite = cross(s.richtung, b);
      const l = len(seite);
      seite = l < 1e-6 ? [1, 0, 0] : mul(1 / l, seite);
      const basis = sub(s.spitze, mul(s.laenge, s.richtung));
      const p = [...s.spitze, ...add(basis, mul(s.breite, seite)), ...sub(basis, mul(s.breite, seite))];
      const attr = s.mesh.geometry.attributes.position;
      attr.array.set(p); attr.needsUpdate = true;
      s.mesh.geometry.computeBoundingSphere();
    }
    this.renderer.render(this.szene, this.kamera);
    this.beschriften();
  }

  // Beschriftungen platzieren: Kandidaten um den Ankerpunkt, Strafe für Überdeckung von Texten und Linien
  beschriften() {
    const w = this.huelle.clientWidth, h = this.huelle.clientHeight;
    const proj = (p) => { const v = new THREE.Vector3(...p).project(this.kamera); return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, v]; };
    const segs = this.segmente.map((s) => [proj(s.a), proj(s.b)]);
    const abstandSeg = (x, y, [[ax, ay], [bx, by]]) => {
      const dx = bx - ax, dy = by - ay, q = dx * dx + dy * dy;
      const t = q ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / q)) : 0;
      return Math.hypot(x - ax - t * dx, y - ay - t * dy);
    };
    // Abstand Strecke–Box (0, wenn die Strecke die Box schneidet)
    const schneidet = (p, q, r2, s2) => { const k = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return k(p, q, r2) * k(p, q, s2) < 0 && k(r2, s2, p) * k(r2, s2, q) < 0; };
    const abstandBox = ([[ax, ay], [cx, cy]], bx, by, bw, bh) => {
      const innen = (px, py) => px >= bx && px <= bx + bw && py >= by && py <= by + bh;
      if (innen(ax, ay) || innen(cx, cy)) return 0;
      const E = [[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]];
      for (let i = 0; i < 4; i++) if (schneidet([ax, ay], [cx, cy], E[i], E[(i + 1) % 4])) return 0;
      const sg = [[ax, ay], [cx, cy]];
      return Math.min(...E.map(([ex, ey]) => abstandSeg(ex, ey, sg)), ...[[ax, ay], [cx, cy]].map(([px, py]) => Math.hypot(Math.max(bx - px, 0, px - bx - bw), Math.max(by - py, 0, py - by - bh))));
    };
    const PUNKT_R = 5; // Punktradius auf dem Bildschirm (ungefähr)
    const marken = this.marken.map((m) => proj(m.p));
    const boxen = [];
    const rang = { punkt: 0, vektor: 1, gerade: 2, ebene: 3, achse: 4, zahl: 5 };
    const liste = [...this.etiketten].sort((a, b2) => rang[a.typ] - rang[b2.typ]);
    for (const e of liste) {
      const [x, y, v] = proj(e.pos);
      const sichtbar = Math.abs(v.x) <= 1.02 && Math.abs(v.y) <= 1.02;
      e.el.hidden = !sichtbar;
      if (!sichtbar) continue;
      const bw = e.el.offsetWidth || 12, bh = e.el.offsetHeight || 14;
      if (e.typ === 'zahl') { // Achsenzahlen fest unter/neben dem Teilstrich
        const bx = x + 3, by = y + 2;
        e.el.style.transform = `translate(${bx}px, ${by}px)`;
        boxen.push([bx, by, bw, bh, 0.3]);
        continue;
      }
      // Kandidaten: linke obere Ecke der Box. Punkte: Box liegt in acht Richtungen mit kleinem Abstand am Punkt an
      // (nicht darauf), erst dicht, dann weiter weg. Geraden/Vektoren: seitlich der Linie.
      const kand = [];
      if (e.richtung) {
        const [ax, ay] = proj(e.pos), [cx, cy] = proj(add(e.pos, e.richtung));
        let dx = cx - ax, dy = cy - ay; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        for (const seite of [1, -1]) for (const r of [14, 22, 32]) for (const entlang of [0, -18, 18]) {
          kand.push([x + seite * -dy * r + dx * entlang - bw / 2, y + seite * dx * r + dy * entlang - bh / 2, r * 0.15]);
        }
      } else {
        const RICHTUNG = [[1, -1], [1, 1], [-1, -1], [-1, 1], [1, 0], [-1, 0], [0, -1], [0, 1]]; // NO, SO, NW, SW, O, W, N, S
        for (const [abstand, grund] of [[4, 0], [10, 4], [18, 9], [28, 15]]) RICHTUNG.forEach(([cx, cy], k) => {
          const mx = x + cx * (bw / 2 + PUNKT_R + abstand), my = y + cy * (bh / 2 + PUNKT_R + abstand);
          kand.push([mx - bw / 2, my - bh / 2, grund + k * 0.2]);
        });
      }
      let best = null, bestWert = Infinity;
      for (const [bx, by, grund] of kand) {
        if (bx < 2 || by < 2 || bx + bw > w - 2 || by + bh > h - 2) continue;
        let wert = grund;
        for (const [ox, oy, ow, oh, g] of boxen) {
          const ix = Math.max(0, Math.min(bx + bw, ox + ow) - Math.max(bx, ox)), iy = Math.max(0, Math.min(by + bh, oy + oh) - Math.max(by, oy));
          wert += ix * iy * (g ?? 1) * 0.8;
        }
        for (const sg of segs) { const d = abstandBox(sg, bx, by, bw, bh); if (d < 5) wert += d === 0 ? 120 : (5 - d) * 15; }
        for (const [px, py] of marken) { const d = Math.hypot(Math.max(bx - px, 0, px - bx - bw), Math.max(by - py, 0, py - by - bh)); if (d < PUNKT_R + 2) wert += 300; }
        if (wert < bestWert) { bestWert = wert; best = [bx, by]; }
      }
      if (!best) best = [x + 6, y - bh - 4];
      e.el.style.transform = `translate(${best[0]}px, ${best[1]}px)`;
      boxen.push([best[0], best[1], bw, bh, 1]);
    }
  }
}
