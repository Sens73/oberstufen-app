// 3D-Koordinatensystem in Schulkonvention: x1 nach vorne links, x2 nach rechts, x3 nach oben.
// Parallelprojektion (OrthographicCamera), damit parallele Geraden auch parallel aussehen.
// Objekte werden mit Gleitkommazahlen übergeben:
//   { art: 'punkt', p, name, farbe }
//   { art: 'vektor', von, v, name, farbe, gestrichelt }
//   { art: 'gerade', s, u, name, farbe }
//   { art: 'strecke', a, b, name, farbe, gestrichelt }
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { pfeile } from '../kern/mathml.js';

const ACHSFARBE = '#3b4540';
const ANSICHTEN = {
  schraeg: [11, 5, 7],
  x1x2: [0.001, 0, 20],   // von oben
  x2x3: [20, 0, 0],       // von vorne (x1-Richtung)
  x1x3: [0, -20, 0],      // von der Seite
};

const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (k, a) => a.map((x) => k * x);
const len = (a) => Math.hypot(...a);

function schritt(spanne) {
  const roh = spanne / 6, p = 10 ** Math.floor(Math.log10(roh)), f = roh / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
}

export class Raum {
  constructor(huelle) {
    this.huelle = huelle;
    this.objekte = [];
    this.etiketten = [];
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
    const r = ANSICHTEN[name] || ANSICHTEN.schraeg;
    this.kamera.position.set(...r);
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
      if (o.frei) continue; // bewegliche Objekte verändern den Ausschnitt nicht
      if (o.art === 'punkt') punkte.push(o.p);
      if (o.art === 'vektor') punkte.push(o.von, add(o.von, o.v));
      if (o.art === 'gerade') punkte.push(o.s, add(o.s, o.u));
      if (o.art === 'strecke') punkte.push(o.a, o.b);
    }
    const max = Math.max(4, ...punkte.flat().map((x) => Math.abs(x) * 1.2));
    const neu = max <= 10 ? Math.ceil(max) : Math.ceil(max / 5) * 5;
    const geaendert = neu !== this.ausdehnung;
    this.ausdehnung = neu;
    this.baueWelt();
    this.baueInhalt();
    if (geaendert) this.groesse(); else this.zeichne();
  }

  // ---------- Zeichnen ----------
  leeren(gruppe, art) {
    gruppe.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    gruppe.clear();
    this.etiketten = this.etiketten.filter((e) => { if (e.art === art) { e.el.remove(); return false; } return true; });
  }

  etikett(text, pos, farbe, art, klasse = '') {
    const el = document.createElement('span');
    el.className = 'raum-etikett ' + klasse;
    el.innerHTML = pfeile(String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])));
    el.style.color = farbe;
    this.ebene.append(el);
    this.etiketten.push({ el, pos: new THREE.Vector3(...pos), art });
  }

  stab(a, b, farbe, dicke, gruppe, gestrichelt = false) {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    const laenge = A.distanceTo(Bv);
    if (laenge < 1e-9) return;
    const material = new THREE.MeshBasicMaterial({ color: farbe });
    const stuecke = gestrichelt ? Math.max(1, Math.round(laenge / (this.ausdehnung * 0.04))) : 1;
    for (let i = 0; i < stuecke; i++) {
      if (gestrichelt && i % 2) continue;
      const p = A.clone().lerp(Bv, i / stuecke), q = A.clone().lerp(Bv, (i + 1) / stuecke);
      const geo = new THREE.CylinderGeometry(dicke, dicke, p.distanceTo(q), 8);
      const m = new THREE.Mesh(geo, material);
      m.position.copy(p.clone().add(q).multiplyScalar(0.5));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
      gruppe.add(m);
    }
  }

  pfeil(von, v, farbe, gruppe, dicke, gestrichelt = false) {
    const l = len(v);
    if (l < 1e-9) return;
    const spitze = Math.min(l * 0.35, this.ausdehnung * 0.07);
    const ende = add(von, mul((l - spitze) / l, v));
    this.stab(von, ende, farbe, dicke, gruppe, gestrichelt);
    const kegel = new THREE.Mesh(new THREE.ConeGeometry(spitze * 0.38, spitze, 16), new THREE.MeshBasicMaterial({ color: farbe }));
    const richtung = new THREE.Vector3(...v).normalize();
    kegel.position.set(...add(ende, mul(spitze / 2 / l, v)));
    kegel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), richtung);
    gruppe.add(kegel);
  }

  kugel(p, farbe, r, gruppe) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: farbe }));
    m.position.set(...p);
    gruppe.add(m);
  }

  baueWelt() {
    this.leeren(this.welt, 'welt');
    const e = this.ausdehnung, d = e * 0.004, st = schritt(2 * e);
    const namen = ['x₁', 'x₂', 'x₃'];
    for (let k = 0; k < 3; k++) {
      const a = [0, 0, 0], b = [0, 0, 0];
      a[k] = -e; b[k] = e;
      this.pfeil(a, sub(b, a), ACHSFARBE, this.welt, d);
      const n = [0, 0, 0]; n[k] = e * 1.07;
      this.etikett(namen[k], n, ACHSFARBE, 'welt', 'achse');
      for (let x = st; x < e - 1e-9; x += st) {
        for (const w of [x, -x]) {
          const p = [0, 0, 0]; p[k] = w;
          const q = k === 2 ? [e * 0.015, 0, 0] : [0, 0, e * 0.015];
          this.stab(sub(p, q), add(p, q), ACHSFARBE, d * 0.6, this.welt);
          this.etikett(String(Math.round(w * 1000) / 1000).replace('-', '−').replace('.', ','), p, '#7a837e', 'welt', 'zahl');
        }
      }
    }
    if (this.gitter) {
      const mat = new THREE.LineBasicMaterial({ color: '#dfe6e2' });
      const pts = [];
      for (let x = -e; x <= e + 1e-9; x += st) {
        pts.push(new THREE.Vector3(x, -e, 0), new THREE.Vector3(x, e, 0), new THREE.Vector3(-e, x, 0), new THREE.Vector3(e, x, 0));
      }
      this.welt.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat));
    }
  }

  // Parameterbereich [lo, hi], in dem s + t·u im sichtbaren Würfel liegt
  bereich(s, u) {
    const e = this.ausdehnung;
    let lo = -Infinity, hi = Infinity;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(u[k]) < 1e-12) continue;
      const a = (-e - s[k]) / u[k], b = (e - s[k]) / u[k];
      lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
    }
    return [lo, hi];
  }

  // Ausschnitt einer Geraden im Würfel [-e, e]³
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

  baueInhalt() {
    this.leeren(this.inhalt, 'inhalt');
    const e = this.ausdehnung;
    for (const o of this.objekte) {
      const f = o.farbe || '#1f4fb8';
      if (o.art === 'punkt') {
        this.kugel(o.p, f, e * (o.klein ? 0.008 : 0.018), this.inhalt);
        if (o.name) this.etikett(o.name, o.p, f, 'inhalt', 'punkt');
      } else if (o.art === 'vektor') {
        this.pfeil(o.von, o.v, f, this.inhalt, e * 0.007, o.gestrichelt);
        if (o.name) this.etikett(o.name, add(o.von, mul(0.55, o.v)), f, 'inhalt', 'vektor');
      } else if (o.art === 'gerade') {
        const enden = this.ausschnitt(o.s, o.u);
        if (enden) this.stab(enden[0], enden[1], f, e * (o.dick ? 0.0075 : 0.0045), this.inhalt, o.gestrichelt);
        if (o.name && enden) {
          const t = Math.max(0, Math.min(1, 0.85));
          this.etikett(o.name, add(enden[0], mul(t, sub(enden[1], enden[0]))), f, 'inhalt', 'gerade');
        }
      } else if (o.art === 'strecke') {
        this.stab(o.a, o.b, f, e * 0.004, this.inhalt, o.gestrichelt);
        if (o.name) this.etikett(o.name, mul(0.5, add(o.a, o.b)), f, 'inhalt', 'strecke');
      }
    }
  }

  zeichne() {
    if (!this.renderer) return;
    this.renderer.render(this.szene, this.kamera);
    const w = this.huelle.clientWidth, h = this.huelle.clientHeight;
    for (const e of this.etiketten) {
      const p = e.pos.clone().project(this.kamera);
      const sichtbar = Math.abs(p.x) <= 1.02 && Math.abs(p.y) <= 1.02;
      e.el.hidden = !sichtbar;
      if (sichtbar) e.el.style.transform = `translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px)`;
    }
  }
}
