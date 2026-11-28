// Werkzeug „Lagebeziehung zweier Geraden“: Eingabe in Buchschreibweise, Rechenweg, 3D-Bild.
import { spaltenfeld, liesSpalte, setzeSpalte } from '../../kern/eingabe.js';
import { zeigeRechenweg } from '../../kern/darstellung.js';
import { zahlen } from '../../kern/vektor.js';
import { lagebeziehung, LAGEN } from './rechenweg.js';
import { BEISPIELE } from './beispiele.js';
import { lagebeziehungSchar } from './schar.js';
import { liesPolynom } from '../../kern/polynom.js';
import { Bruch, lies } from '../../kern/bruch.js';

const FARBE = { g: '#1f4fb8', h: '#c0392b', S: '#151915', luecke: '#8a948f' };

function geradeZeile(k, d) {
  return `<div class="gerade-eingabe" data-gerade="${k}">
    <input class="name" data-name value="${d.name}" maxlength="4" aria-label="Name der Geraden">
    <span class="zeichen">:&nbsp;<math><mover accent="true"><mi>x</mi><mo>→</mo></mover></math>&nbsp;=</span>
    ${spaltenfeld(k + 's', d.s, `Stützvektor von ${d.name}`)}
    <span class="zeichen">+</span>
    <input class="param" data-param value="${d.p}" maxlength="2" aria-label="Parameter">
    <span class="zeichen">·</span>
    ${spaltenfeld(k + 'u', d.u, `Richtungsvektor von ${d.name}`)}
  </div>`;
}

export default {
  id: 'lagebeziehung',
  titel: 'Lagebeziehung',
  untertitel: 'Zwei Geraden: identisch, parallel, schneidend oder windschief',

  montiere(panel, raum) {
    const b0 = BEISPIELE[1];
    panel.innerHTML = `
      <label class="feldzeile">Aufgabe
        <select data-beispiel>${BEISPIELE.map((b, i) => `<option value="${i}" ${b === b0 ? 'selected' : ''}>${b.titel}</option>`).join('')}<option value="eigen">eigene Geraden</option></select>
      </label>
      ${geradeZeile('g', b0.g)}
      ${geradeZeile('h', b0.h)}
      <p class="hinweis-klein">Zahlen wie 3, −2,5 oder 1/3; für eine Geradenschar Terme mit a wie 4a oder −a. Der Parameter ist frei wählbar.</p>
      <div class="schar" data-schar hidden>
        <label class="regler"><span><i>a</i> = <output data-awert>1</output> <span data-alage class="hinweis-klein"></span></span><input type="range" min="-5" max="5" step="0.5" value="1" data-a aria-label="Scharparameter a"></label>
      </div>
      <div class="umschalter" role="radiogroup" aria-label="Lösungsweg">
        <label><input type="radio" name="weg" value="1" checked> Weg 1: Richtungsvektoren zuerst</label>
        <label><input type="radio" name="weg" value="2"> Weg 2: Gleichungssystem zuerst</label>
      </div>
      <div class="knopfzeile">
        <button class="primaer" data-schritt>Nächster Schritt</button>
        <button data-alles>Ganzen Rechenweg zeigen</button>
      </div>
      <p class="fehler" role="alert" hidden></p>
      <div class="rechenweg" aria-live="polite"></div>
      <details class="bewegen">
        <summary>Punkte auf den Geraden bewegen</summary>
        <label class="regler"><span data-rname>r</span> = <output data-rwert>0</output><input type="range" min="-5" max="5" step="0.1" value="0" data-r></label>
        <label class="regler"><span data-tname>t</span> = <output data-twert>0</output><input type="range" min="-5" max="5" step="0.1" value="0" data-t></label>
        <button data-aufs hidden>Parameter des Schnittpunkts einsetzen</button>
      </details>`;

    const $ = (s) => panel.querySelector(s);
    const rw = $('.rechenweg'), fehler = $('.fehler');
    let ergebnis = null, gezeigt = 0;

    function liesGerade(k) {
      const box = panel.querySelector(`[data-gerade="${k}"]`);
      const name = box.querySelector('[data-name]').value.trim() || k;
      const parameter = box.querySelector('[data-param]').value.trim() || (k === 'g' ? 'r' : 't');
      if (!/^[a-zA-Zα-ω][0-9₀-₉]?$/.test(parameter)) throw new Error(`Der Parameter von ${name} muss ein Buchstabe sein.`);
      return { name, parameter, stuetz: liesSpalte(box, k + 's', `Stützvektor von ${name}`), richtung: liesSpalte(box, k + 'u', `Richtungsvektor von ${name}`) };
    }

    let schar = null; // { gP, hP, bloecke } bei Termen mit a
    const istSchar = () => [...panel.querySelectorAll('.komponente')].some((f) => /a/.test(f.value));
    function liesGeradeSchar(k) {
      const box = panel.querySelector(`[data-gerade="${k}"]`);
      const name = box.querySelector('[data-name]').value.trim() || k;
      const parameter = box.querySelector('[data-param]').value.trim() || (k === 'g' ? 'r' : 't');
      if (parameter === 'a') throw new Error('Der Buchstabe a ist für die Schar reserviert; nimm einen anderen Geradenparameter.');
      const lese = (sch, was) => [0, 1, 2].map((i) => {
        const f = box.querySelector(`[data-feld="${k + sch}"][data-i="${i}"]`);
        try { const p = liesPolynom(f.value); f.classList.remove('falsch'); return p; } catch (e) { f.classList.add('falsch'); throw new Error(`${was} von ${name}: ${e.message}`); }
      });
      return { name, parameter, stuetz: lese('s', 'Stützvektor'), richtung: lese('u', 'Richtungsvektor') };
    }
    const einsetzen = (g, a) => ({ name: g.name, parameter: g.parameter, stuetz: g.stuetz.map((p) => p.an(a)), richtung: g.richtung.map((p) => p.an(a)) });
    function scharWert() {
      const a = lies($('[data-a]').value);
      const r = lagebeziehung(einsetzen(schar.gP, a), einsetzen(schar.hP, a), 1);
      $('[data-awert]').textContent = a.zahl().toLocaleString('de-DE');
      $('[data-alage]').textContent = `→ ${LAGEN[r.lage]}`;
      return { ...r, bloecke: schar.bloecke, lage: r.lage };
    }

    function rechne() {
      fehler.hidden = true;
      try {
        const weg = Number(panel.querySelector('[name=weg]:checked').value);
        if (istSchar()) {
          const gP = liesGeradeSchar('g'), hP = liesGeradeSchar('h');
          schar = { gP, hP, bloecke: lagebeziehungSchar(gP, hP).bloecke };
          ergebnis = scharWert();
        } else {
          schar = null;
          ergebnis = lagebeziehung(liesGerade('g'), liesGerade('h'), weg);
        }
        $('[data-schar]').hidden = !schar;
      } catch (e) {
        ergebnis = null; rw.innerHTML = '';
        fehler.textContent = e.message; fehler.hidden = false;
      }
      $('[data-rname]').textContent = ergebnis?.g.parameter ?? 'r';
      $('[data-tname]').textContent = ergebnis?.h.parameter ?? 't';
      $('[data-aufs]').hidden = !ergebnis?.schnittpunkt;
      bild();
    }

    function bild() {
      if (!ergebnis) { raum.zeige([]); return; }
      const { g, h } = ergebnis;
      const sg = zahlen(g.stuetz), ug = zahlen(g.richtung), sh = zahlen(h.stuetz), uh = zahlen(h.richtung);
      const fertig = gezeigt >= zeigeRechenweg(document.createElement('div'), ergebnis.bloecke).gesamt;
      const obj = [
        { art: 'gerade', s: sg, u: ug, name: ergebnis.lage === 'identisch' ? '' : g.name, farbe: FARBE.g },
        { art: 'gerade', s: sh, u: uh, name: ergebnis.lage === 'identisch' ? `${g.name} = ${h.name}` : h.name, farbe: FARBE.h, dick: ergebnis.lage === 'identisch', gestrichelt: ergebnis.lage === 'identisch' },
        { art: 'vektor', von: sg, v: ug, name: '', farbe: FARBE.g },
        { art: 'vektor', von: sh, v: uh, name: '', farbe: FARBE.h },
      ];
      const r = Number($('[data-r]').value), t = Number($('[data-t]').value);
      if ($('.bewegen').open) {
        obj.push({ art: 'punkt', p: sg.map((x, i) => x + r * ug[i]), name: `P(${g.parameter})`, farbe: FARBE.g });
        obj.push({ art: 'punkt', p: sh.map((x, i) => x + t * uh[i]), name: `Q(${h.parameter})`, farbe: FARBE.h });
      } else {
        obj.push({ art: 'punkt', p: sg, name: '', farbe: FARBE.g }, { art: 'punkt', p: sh, name: '', farbe: FARBE.h });
      }
      if (fertig && ergebnis.schnittpunkt) obj.push({ art: 'punkt', p: zahlen(ergebnis.schnittpunkt), name: 'S', farbe: FARBE.S });
      if (fertig && ergebnis.lage === 'windschief') {
        // kürzeste Verbindung, nur zur Anschauung
        const d = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
        const w = sh.map((x, i) => x - sg[i]);
        const A = d(ug, ug), B = d(ug, uh), C = d(uh, uh), D = d(ug, w), E = d(uh, w), N = A * C - B * B;
        const r0 = (C * D - B * E) / N, t0 = (B * D - A * E) / N;
        obj.push({ art: 'strecke', a: sg.map((x, i) => x + r0 * ug[i]), b: sh.map((x, i) => x + t0 * uh[i]), farbe: FARBE.luecke, gestrichelt: true, name: 'Lücke' });
      }
      raum.zeige(obj);
    }

    function zeige(n) {
      if (!ergebnis) return;
      gezeigt = zeigeRechenweg(rw, ergebnis.bloecke, n).gezeigt;
      const gesamt = zeigeRechenweg(document.createElement('div'), ergebnis.bloecke).gesamt;
      $('[data-schritt]').disabled = gezeigt >= gesamt;
      $('[data-schritt]').textContent = gezeigt === 0 ? 'Rechnung beginnen' : gezeigt >= gesamt ? `Fertig: ${LAGEN[ergebnis.lage]}` : 'Nächster Schritt';
      bild();
    }

    function neu() { rechne(); zeige(1); }

    $('[data-beispiel]').addEventListener('change', (e) => {
      const b = BEISPIELE[e.target.value];
      if (b) for (const k of ['g', 'h']) {
        const box = panel.querySelector(`[data-gerade="${k}"]`);
        box.querySelector('[data-name]').value = b[k].name;
        box.querySelector('[data-param]').value = b[k].p;
        setzeSpalte(box, k + 's', b[k].s); setzeSpalte(box, k + 'u', b[k].u);
      }
      neu();
    });
    panel.addEventListener('input', (e) => {
      if (e.target.matches('.komponente, [data-name], [data-param]')) { $('[data-beispiel]').value = 'eigen'; neu(); }
    });
    panel.querySelectorAll('[name=weg]').forEach((x) => x.addEventListener('change', neu));
    $('[data-a]').addEventListener('input', () => { if (!schar) return; ergebnis = scharWert(); $('[data-aufs]').hidden = !ergebnis.schnittpunkt; bild(); });
    $('[data-schritt]').addEventListener('click', () => zeige(gezeigt + 1));
    $('[data-alles]').addEventListener('click', () => zeige(null));
    for (const k of ['r', 't']) $(`[data-${k}]`).addEventListener('input', (e) => { $(`[data-${k}wert]`).textContent = Number(e.target.value).toLocaleString('de-DE'); bild(); });
    $('.bewegen').addEventListener('toggle', bild);
    $('[data-aufs]').addEventListener('click', () => {
      const p = ergebnis.parameter;
      const rWert = p[ergebnis.g.parameter].zahl(), tWert = p[ergebnis.h.parameter].zahl();
      $('[data-r]').value = rWert; $('[data-t]').value = tWert;
      $('[data-rwert]').textContent = rWert.toLocaleString('de-DE'); $('[data-twert]').textContent = tWert.toLocaleString('de-DE');
      bild();
    });

    neu();
    return () => {};
  },
};
