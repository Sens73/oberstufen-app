// Werkzeug „Punkte und Vektoren“: Summe, Differenz, Vielfaches, Verbindungsvektor mit Bild.
import { spaltenfeld, punktfeld, liesSpalte } from '../../kern/eingabe.js';
import { zeigeRechenweg } from '../../kern/darstellung.js';
import { lies } from '../../kern/bruch.js';
import { zahlen } from '../../kern/vektor.js';
import { vektorrechnung, OPERATIONEN } from './rechnung.js';
import { pfeile } from '../../kern/mathml.js';

const F = { a: '#1f4fb8', b: '#c0392b', e: '#23653d', hilf: '#9aa3a0' };

export default {
  id: 'vektoren',
  titel: 'Vektoren',
  untertitel: 'Punkte, Vektoren, Summe, Differenz und Vielfache',

  montiere(panel, raum) {
    panel.innerHTML = `
      <div class="umschalter" role="radiogroup" aria-label="Rechenart">
        ${Object.entries(OPERATIONEN).map(([k, t], i) => `<label><input type="radio" name="op" value="${k}" ${i === 0 ? 'checked' : ''}> ${pfeile(t)}</label>`).join('')}
      </div>
      <div class="vektor-eingabe">
        <span class="feld-a vek"><span class="zeichen">${pfeile('a⃗')} =</span> ${spaltenfeld('a', ['2', '1', '3'], 'erster Vektor')}</span>
        <span class="feld-b vek"><span class="zeichen">${pfeile('b⃗')} =</span> ${spaltenfeld('b', ['1', '3', '-1'], 'zweiter Vektor')}</span>
        <span class="feld-A pkt" hidden>${punktfeld('A', ['2', '1', '3'], 'A')}</span>
        <span class="feld-B pkt" hidden>${punktfeld('B', ['1', '3', '-1'], 'B')}</span>
        <span class="feld-k" hidden><span class="zeichen"><i>k</i> =</span> <input class="komponente" data-k value="2" aria-label="Faktor k"></span>
      </div>
      <p class="fehler" role="alert" hidden></p>
      <div class="rechenweg"></div>`;
    const $ = (s) => panel.querySelector(s);

    function rechne() {
      const op = panel.querySelector('[name=op]:checked').value;
      const punkte = op === 'verbindung';
      $('.feld-a').hidden = punkte; $('.feld-A').hidden = !punkte; $('.feld-B').hidden = !punkte;
      $('.feld-b').hidden = op === 'vielfaches' || punkte;
      $('.feld-k').hidden = op !== 'vielfaches';
      $('.fehler').hidden = true;
      try {
        const a = liesSpalte(panel, punkte ? 'A' : 'a', punkte ? 'Punkt A' : 'Vektor a');
        const b = op === 'vielfaches' ? a : liesSpalte(panel, punkte ? 'B' : 'b', punkte ? 'Punkt B' : 'Vektor b');
        let k = null;
        if (op === 'vielfaches') { try { k = lies($('[data-k]').value); } catch (e) { throw new Error('Faktor k: ' + e.message); } }
        const r = vektorrechnung(op, a, b, k);
        zeigeRechenweg($('.rechenweg'), r.bloecke);
        bild(op, zahlen(a), zahlen(b), zahlen(r.ergebnis));
      } catch (e) {
        $('.fehler').textContent = e.message; $('.fehler').hidden = false;
        $('.rechenweg').innerHTML = ''; raum.zeige([]);
      }
    }

    function bild(op, a, b, e) {
      const O = [0, 0, 0];
      const obj = {
        summe: [
          { art: 'vektor', von: O, v: a, name: 'a⃗', farbe: F.a },
          { art: 'vektor', von: a, v: b, name: 'b⃗', farbe: F.b },
          { art: 'vektor', von: O, v: b, farbe: F.hilf, gestrichelt: true },
          { art: 'vektor', von: b, v: a, farbe: F.hilf, gestrichelt: true },
          { art: 'vektor', von: O, v: e, name: 'a⃗ + b⃗', farbe: F.e },
        ],
        differenz: [
          { art: 'vektor', von: O, v: a, name: 'a⃗', farbe: F.a },
          { art: 'vektor', von: O, v: b, name: 'b⃗', farbe: F.b },
          { art: 'vektor', von: b, v: e, name: 'a⃗ − b⃗', farbe: F.e },
        ],
        vielfaches: [
          { art: 'vektor', von: O, v: e, name: 'k·a⃗', farbe: F.e },
          { art: 'vektor', von: O, v: a, name: 'a⃗', farbe: F.a },
        ],
        verbindung: [
          { art: 'vektor', von: O, v: a, farbe: F.hilf, gestrichelt: true },
          { art: 'vektor', von: O, v: b, farbe: F.hilf, gestrichelt: true },
          { art: 'punkt', p: a, name: 'A', farbe: F.a },
          { art: 'punkt', p: b, name: 'B', farbe: F.b },
          { art: 'vektor', von: a, v: e, name: 'AB⃗', farbe: F.e },
        ],
      }[op];
      raum.zeige(obj);
    }

    panel.addEventListener('input', rechne);
    panel.addEventListener('change', rechne);
    rechne();
    return () => {};
  },
};
