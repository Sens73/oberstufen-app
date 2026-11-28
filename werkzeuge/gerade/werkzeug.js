// Werkzeug „Gerade“: Parameterform aus zwei Punkten oder Stütz- und Richtungsvektor,
// die Gerade als Ortslinie (Punkt P läuft mit dem Parameter), Punktprobe.
import { spaltenfeld, punktfeld, liesSpalte, setzeSpalte } from '../../kern/eingabe.js';
import { zeigeRechenweg } from '../../kern/darstellung.js';
import { lies } from '../../kern/bruch.js';
import { zahlen } from '../../kern/vektor.js';
import { pfeile, mitDezimal } from '../../kern/mathml.js';
import { parametergleichung, geradenpunkt, probe } from './rechnung.js';

const F = { g: '#6b7a86', A: '#23653d', u: '#1f4fb8', x: '#7b2fa8', Q: '#c0392b' };

const AUFGABEN = [
  { titel: 'Serie 8 · Beispiel 3: Gerade durch A und B', art: 'punkte', A: ['1', '-2', '5'], B: ['4', '6', '-2'] },
  { titel: 'Serie 8 · Beispiel 2: Punktprobe mit A', art: 'vektoren', s: ['3', '1', '-2'], u: ['5', '2', '-3'], Q: ['-7', '-5', '8'], Qname: 'A' },
  { titel: 'Serie 8 · Beispiel 2: Punktprobe mit B', art: 'vektoren', s: ['3', '1', '-2'], u: ['5', '2', '-3'], Q: ['3', '-2', '5'], Qname: 'B' },
  { titel: 'Wissenskasten: Gerade durch A und B', art: 'punkte', A: ['2', '1', '3'], B: ['0', '4', '4'] },
];

export default {
  id: 'gerade',
  titel: 'Gerade',
  untertitel: 'Parameterform, die Gerade als Ortslinie und Punktprobe',

  montiere(panel, raum) {
    const a0 = AUFGABEN[0];
    panel.innerHTML = `
      <label class="feldzeile">Aufgabe
        <select data-aufgabe>${AUFGABEN.map((a, i) => `<option value="${i}">${a.titel}</option>`).join('')}<option value="eigen">eigene Gerade</option></select>
      </label>
      <div class="umschalter" role="radiogroup" aria-label="Gegeben">
        <label><input type="radio" name="art" value="punkte" checked> durch zwei Punkte A und B</label>
        <label><input type="radio" name="art" value="vektoren"> durch Stütz- und Richtungsvektor</label>
      </div>
      <div class="vektor-eingabe art-punkte">${punktfeld('A', a0.A, 'A')} ${punktfeld('B', a0.B, 'B')}</div>
      <div class="vektor-eingabe art-vektoren" hidden>
        <span><span class="zeichen">${pfeile('s⃗')} =</span>${spaltenfeld('s', ['3', '1', '-2'], 'Stützvektor')}</span>
        <span><span class="zeichen">${pfeile('u⃗')} =</span>${spaltenfeld('u', ['5', '2', '-3'], 'Richtungsvektor')}</span>
      </div>
      <p class="fehler" role="alert" hidden></p>
      <div class="rechenweg" data-gleichung></div>

      <h2 class="abschnitt">Die Gerade als Ortslinie</h2>
      <p class="hinweis-klein">Für jeden Wert des Parameters erhält man einen Punkt P der Geraden. Bewege den Regler: P erreicht jeden Punkt der Geraden.</p>
      <label class="regler"><span><i data-pname>t</i> = <input class="komponente" data-twert value="0" aria-label="Parameterwert"></span>
        <input type="range" min="-4" max="4" step="0.05" value="0" data-t aria-label="Parameter"></label>
      <div class="knopfzeile">
        <button data-abspielen>▶ Abspielen</button>
        <label class="haken"><input type="checkbox" data-spur> Spur von P zeigen</label>
      </div>
      <div class="rechenweg" data-punkt></div>

      <h2 class="abschnitt">Punktprobe</h2>
      <div class="vektor-eingabe"><input class="name" data-qname value="Q" maxlength="2" aria-label="Name des Punktes">${punktfeld('Q', ['2,5', '2', '1,5'], '')}</div>
      <div class="rechenweg" data-probe></div>`;
    const $ = (s) => panel.querySelector(s);
    // Name im Punktfeld der Probe folgt dem Namensfeld
    const qLabel = $('[data-qname]').nextElementSibling.querySelector('i');
    qLabel.remove();
    let g = null, t = lies('0'), spur = [], laeuft = null;

    function art() { return panel.querySelector('[name=art]:checked').value; }

    function gleichung() {
      $('.fehler').hidden = true;
      $('.art-punkte').hidden = art() !== 'punkte';
      $('.art-vektoren').hidden = art() !== 'vektoren';
      try {
        const d = art() === 'punkte'
          ? { art: 'punkte', name: 'g', parameter: 't', A: liesSpalte(panel, 'A', 'Punkt A'), B: liesSpalte(panel, 'B', 'Punkt B') }
          : { art: 'vektoren', name: 'g', parameter: 't', s: liesSpalte(panel, 's', 'Stützvektor'), u: liesSpalte(panel, 'u', 'Richtungsvektor') };
        const r = parametergleichung(d);
        g = r.g;
        zeigeRechenweg($('[data-gleichung]'), r.bloecke);
      } catch (e) {
        g = null; $('[data-gleichung]').innerHTML = '';
        $('.fehler').textContent = e.message; $('.fehler').hidden = false;
      }
      spur = [];
      punkt(); pruefe();
    }

    function punkt() {
      if (!g) { $('[data-punkt]').innerHTML = ''; return bild(); }
      const r = mitDezimal(() => geradenpunkt(g, t));
      zeigeRechenweg($('[data-punkt]'), r.bloecke);
      const q = zahlen(r.q), letzt = spur.at(-1);
      if ($('[data-spur]').checked && (!letzt || Math.hypot(...q.map((x, i) => x - letzt[i])) > 0.15) && spur.length < 400) spur.push(q);
      bild(q);
    }

    function pruefe() {
      if (!g) { $('[data-probe]').innerHTML = ''; return; }
      try {
        const Q = $('[data-qname]').value.trim() || 'Q';
        const r = probe(g, Q, liesSpalte(panel, 'Q', 'Punkt ' + Q));
        zeigeRechenweg($('[data-probe]'), r.bloecke);
      } catch (e) { $('[data-probe]').innerHTML = `<p class="fehler">${e.message}</p>`; }
      bild();
    }

    let letztesP = null;
    function bild(P = letztesP) {
      letztesP = P;
      if (!g) return raum.zeige([]);
      const s = zahlen(g.stuetz), u = zahlen(g.richtung), O = [0, 0, 0];
      const punkte = art() === 'punkte';
      const obj = [{ art: 'gerade', s, u, name: g.name, farbe: F.g }];
      obj.push({ art: 'vektor', von: O, v: s, name: punkte ? 'OA⃗' : 's⃗', farbe: F.A });
      obj.push({ art: 'vektor', von: s, v: u, name: punkte ? 'AB⃗' : 'u⃗', farbe: F.u });
      obj.push({ art: 'punkt', p: s, name: punkte ? 'A' : '', farbe: F.A });
      if (punkte) obj.push({ art: 'punkt', p: s.map((x, i) => x + u[i]), name: 'B', farbe: F.u });
      for (const p of spur) obj.push({ art: 'punkt', p, farbe: F.x, klein: true, frei: true });
      if (P) {
        obj.push({ art: 'vektor', von: s, v: P.map((x, i) => x - s[i]), farbe: F.u, gestrichelt: true, name: `${g.parameter}·${punkte ? 'AB⃗' : 'u⃗'}`, frei: true });
        obj.push({ art: 'vektor', von: O, v: P, name: 'x⃗', farbe: F.x, frei: true });
        obj.push({ art: 'punkt', p: P, name: 'P', farbe: F.x, frei: true });
      }
      try {
        const q = zahlen(liesSpalte(panel, 'Q', 'Q'));
        obj.push({ art: 'punkt', p: q, name: $('[data-qname]').value || 'Q', farbe: F.Q });
      } catch { /* Probe noch unvollständig */ }
      raum.zeige(obj);
      // Reglerbereich: P bleibt im sichtbaren Ausschnitt
      const [lo, hi] = raum.bereich(s, u);
      if (Number.isFinite(lo) && Number.isFinite(hi)) {
        const r = $('[data-t]');
        r.min = Math.ceil(lo * 20) / 20; r.max = Math.floor(hi * 20) / 20; r.step = 0.05;
      }
    }

    function setzeT(wert, ausRegler) {
      try { t = lies(wert); } catch { return; }
      if (ausRegler) $('[data-twert]').value = t.ganz ? t.text() : String(wert).replace('.', ',');
      else $('[data-t]').value = t.zahl();
      punkt();
    }

    function abspielen() {
      if (laeuft) { cancelAnimationFrame(laeuft); laeuft = null; $('[data-abspielen]').textContent = '▶ Abspielen'; return; }
      $('[data-abspielen]').textContent = '❚❚ Anhalten';
      const regler = $('[data-t]');
      let wert = Number(regler.value), richtung = 1, zuletzt = performance.now();
      const schrittweise = (jetzt) => {
        const min = Number(regler.min), max = Number(regler.max), tempo = (max - min) / 6;
        wert += richtung * tempo * (jetzt - zuletzt) / 1000; zuletzt = jetzt;
        if (wert > max) { wert = max; richtung = -1; }
        if (wert < min) { wert = min; richtung = 1; }
        const gerundet = Math.round(wert * 20) / 20;
        $('[data-t]').value = gerundet;
        setzeT(gerundet.toFixed(2), true);
        laeuft = requestAnimationFrame(schrittweise);
      };
      laeuft = requestAnimationFrame(schrittweise);
    }

    $('[data-aufgabe]').addEventListener('change', (e) => {
      const a = AUFGABEN[e.target.value];
      if (!a) return;
      panel.querySelector(`[name=art][value=${a.art}]`).checked = true;
      if (a.A) { setzeSpalte(panel, 'A', a.A); setzeSpalte(panel, 'B', a.B); }
      if (a.s) { setzeSpalte(panel, 's', a.s); setzeSpalte(panel, 'u', a.u); }
      if (a.Q) { setzeSpalte(panel, 'Q', a.Q); $('[data-qname]').value = a.Qname; }
      gleichung();
    });
    panel.querySelectorAll('[name=art]').forEach((r) => r.addEventListener('change', gleichung));
    panel.addEventListener('input', (e) => {
      const f = e.target;
      if (f.matches('[data-t]')) return setzeT(f.value, true);
      if (f.matches('[data-twert]')) return setzeT(f.value, false);
      if (f.matches('[data-feld="Q"], [data-qname]')) return pruefe();
      if (f.matches('.komponente')) { $('[data-aufgabe]').value = 'eigen'; gleichung(); }
    });
    $('[data-spur]').addEventListener('change', (e) => { if (!e.target.checked) spur = []; punkt(); });
    $('[data-abspielen]').addEventListener('click', abspielen);

    gleichung();
    return () => { if (laeuft) cancelAnimationFrame(laeuft); };
  },
};
