// Abschnitt 3: Das bestimmte Integral
'use strict';
{
const integral = (u, o, rest, v = 'x') => `<span class="int"><i>∫</i><span><em>${o}</em><em>${u}</em></span><em>${rest} d${v}</em></span>`;

/* ---------- Zwei Tage am Speicher: beide Integrale haben den Wert 4 ---------- */
const TAG = [strecken([[0, 0], [4, 1], [8, 0]]), strecken([[0, 0], [2, 5], [4, 0], [6, -3], [8, 0]])];
const tagBild = (W, i, voll) => {
  const s = system({ W, H: 260, mo: 48, x: [0, 8], y: [-4, 6], xs: [2, 4, 6, 8], ys: [-3, 1, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mr: 26, mu: 12, ml: 38 });
  const zahlen = voll ? (i ? [[2, 1.6, '+10'], [6, -1, '−6']] : [[4, 1.9, '+4']]).map(([x, y, t]) => marke(s.X(x), s.Y(y), t, t[0] === '+' ? 'var(--blau)' : 'var(--abfluss-text)')).join('') : '';
  return rahmen(s, `${voll ? flaecheUnter(TAG[i], 0, 8, s) : ''}${graph(TAG[i], 0, 8, s)}${s.vorn}${zahlen}`);
};
const tage = (k) => { const d = document.createElement('div'); d.className = 'zweier'; d.innerHTML = '<figure><figcaption>Erster Tag</figcaption><div></div></figure><figure><figcaption>Zweiter Tag</figcaption><div></div></figure>'; k.root.append(d); let voll = false;
  const b = d.querySelectorAll('div'), zeichne = () => b.forEach((x, i) => { x.innerHTML = tagBild(breite(x), i, voll); }); passe(d, zeichne); return () => { voll = true; zeichne(); }; };
const TAGE = ['am ersten Tag', 'am zweiten Tag', 'an beiden Tagen gleich viel'];

/* ---------- Wissen 3 ---------- */
const WELLE = glatt([[0, -.5, .3], [1, 0, .9], [2, 1.35, 0], [3, 0, -1.7], [4, -1.05, 0], [5, 0, 1.7], [6, 1.2, 0], [7, 0, -.8]]);
const wissen3 = () => { const s = system({ W: 420, H: 210, x: [0, 7.4], y: [-1.5, 1.9], xs: [[1, 'a'], [7, 'b']], ys: [], xl: 'x', yl: 'y', gx: 99, gy: 99, ml: 26, mr: 18, mo: 30, mu: 8 });
  return `<div class="wissen"><h3>Das bestimmte Integral</h3>
  <h4>Definition: Bestimmtes Integral</h4><p>Die Funktion <em>f</em> sei auf [<em>a</em>; <em>b</em>] stetig. Dann haben <i>alle</i> Zerlegungssummen für <em>n → ∞</em> denselben Grenzwert, egal wie man die Stützstellen wählt. Er heißt <i class="begriff">bestimmtes Integral</i> von <em>f</em> über [<em>a</em>; <em>b</em>]:</p>
  <p class="stand"><span class="lim">lim<small>n → ∞</small></span> <em>U<sub>n</sub></em> = <span class="lim">lim<small>n → ∞</small></span> <em>S<sub>n</sub></em> = <span class="lim">lim<small>n → ∞</small></span> <em>O<sub>n</sub></em> = ${integral('a', 'b', 'f(x)')}</p>
  <svg class="namen" viewBox="0 0 420 170" role="img" aria-label="Bezeichnungen: b ist die obere Grenze, a die untere Grenze, f(x) der Integrand, x die Integrationsvariable."><g font-family="Times New Roman, serif" font-style="italic" fill="var(--ink)"><text x="150" y="104" font-size="70" font-style="normal">∫</text><text x="184" y="50" font-size="22">b</text><text x="168" y="122" font-size="22">a</text><text x="198" y="94" font-size="34">f(x)</text><text x="268" y="94" font-size="34">dx</text></g>
    <g fill="var(--blau)" font-size="16"><text x="60" y="26">obere Grenze</text><text x="36" y="156">untere Grenze</text><text x="250" y="26">Integrand</text><text x="236" y="156">Integrationsvariable x</text></g><g stroke="var(--blau)" stroke-width="1.6" fill="none"><path d="M150 32L178 42M170 38l9 4l-8 5"/><path d="M118 142L160 122M150 122l11 0l-6 8"/><path d="M262 34L230 62M232 52l-3 11l11 -3"/><path d="M300 138L286 104M281 113l4 -10l9 6"/></g></svg>
  <h4>Was gibt das Integral an?</h4><p>Das Integral ist die <i class="begriff">Summe der orientierten Flächeninhalte</i>, hier</p><p class="stand">${integral('a', 'b', 'f(x)')} = <em><span class="zu">A₁</span> − <span class="ab">A₂</span> + <span class="zu">A₃</span></em></p>
  <div class="bild2">${rahmen(s, `${flaecheUnter(WELLE, 1, 7, s)}${graph(WELLE, .3, 7.2, s)}${s.vorn}${marke(s.X(2), s.Y(.6), 'A₁')}${marke(s.X(4), s.Y(-.45), 'A₂', 'var(--abfluss-text)')}${marke(s.X(6), s.Y(.55), 'A₃')}`)}</div>
  <p>Ist <em>f</em> eine Änderungsrate, so gibt es die <i class="begriff">Änderung des Bestands</i> von <em>a</em> bis <em>b</em> an.</p>
  <h4>Worauf musst du achten?</h4><p><i>Achtung:</i> Liegt der Graph teilweise <span class="ab">unterhalb</span> der <em>x</em>-Achse, so ist das Integral nicht der Flächeninhalt.</p><p><i>Achtung:</i> Das <em>dx</em> gehört immer dazu. Es steht für die Streifenbreite und nennt die Variable.</p><p><i>Taschenrechner:</i> Der Befehl ∫ dx berechnet das Integral, auch im Grafikmenü.</p></div>`; };

/* ---------- Die Schritte ---------- */
const WUERFEL = (x) => 3 * Math.cos(Math.PI * x / 8) + .75; // Integral über [0; 8] ist 6
const SCHRITTE = [
  { id: 'frage', kurz: 'Frage', art: 'orange', aufgaben: [
    { titel: 'Was sagt ein Integral, und was verschweigt es?', neu: 'Neugier: Zwei sehr verschiedene Verläufe. Eigene Vermutung festhalten.', baue(k) {
      k.text('Was ein Integral ist, erfährst du gleich. Vorher eine Vermutung: Hier siehst du die Änderungsrate der Wassermenge in einem Speicher an zwei Tagen. <b>An beiden Tagen ist am Anfang gleich viel Wasser im Speicher. An welchem Tag ist es am Ende mehr?</b>');
      tage(k); const d = document.createElement('div'); d.className = 'wahl quer'; d.innerHTML = TAGE.map((t, i) => `<button type="button" class="teil" data-i="${i}">${t}</button>`).join(''); k.root.append(d);
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; k.merke('vermutung', Number(b.dataset.i)); for (const x of d.children) { x.disabled = true; } b.classList.add('gut'); k.fertig('Gemerkt. Am Ende des Abschnitts kommst du zu diesen beiden Tagen zurück.'); });
    } },
  ] },
  { id: 'dazu', kurz: 'Ausprobieren', aufgaben: [
    { titel: 'Welchen Wert hat diese Zerlegungssumme?', neu: 'Unterhalb der Achse sind die Funktionswerte negativ. Die Summanden zählen dort von selbst negativ.', baue(k) {
      k.text('Der Graph verläuft diesmal auch unterhalb der <em>x</em>-Achse. Die Stützstellen liegen in der Mitte der vier Streifen.'); const F = glatt([[0, 3.4, 0], [1, 3, -.7], [3, 1, -1.4], [5, -2, -.8], [5.8, -2.3, 0], [7, -1, 1.1], [8, -.2, .5]]), M = [1, 3, 5, 7], [g] = szene(k, false); let da = 0, zahlen = false;
      const zeichne = () => { const s = system({ W: breite(g), H: breite(g) < SCHMAL ? 260 : 300, mo: 38, x: [0, 8], y: [-3, 4], xs: [2, 4, 6, 8], ys: [-2, -1, 1, 2, 3], xl: 'x', yl: 'f(x)', mr: 26, mu: 12 }), hs = M.map(F);
        g.innerHTML = rahmen(s, `${hs.map((h, i) => (i < da ? saeulen([h], 2 * i, 2 * i + 2, s) : `<path d="M${s.X(M[i])} ${s.Y(0)}V${s.Y(h)}" stroke="var(--marke)" stroke-width="1.6" stroke-dasharray="4 4"/>`)).join('')}${graph(F, 0, 8, s)}${M.map((x) => `<circle cx="${s.X(x)}" cy="${s.Y(F(x))}" r="5.5" fill="var(--graph)"/>`).join('')}${s.vorn}${zahlen ? hs.map((h, i) => marke(s.X(M[i]), s.Y(h / 2), mitVz(2 * h), h > 0 ? 'var(--blau)' : 'var(--abfluss-text)')).join('') : ''}`); };
      passe(g, zeichne); const zeige = () => { da = 4; zahlen = true; zeichne(); };
      zahlFeld(k, { vor: '<em>S₄</em> =', nach: '', name: 'S 4', minus: true, pruefe(w) { if (Math.abs(w - 2) < .01) { zeige(); return { ok: true }; }
          return { ok: false, text: { 14: 'Welchen Wert hat f(5)?', 7: 'Welchen Wert hat f(5)? Und wie breit ist ein Streifen?', 1: 'Wie breit ist ein Streifen?', 8: 'Was geschieht mit den beiden rechten Streifen?', 4: 'Was geschieht mit den beiden rechten Streifen?', 0.5: 'Wie breit ist ein Streifen?' }[w] || 'Das passt noch nicht zu den vier Punkten.' }; },
        hilfe() { da = 4; zeichne(); return 'Hier siehst du die vier Rechtecke. Welchen Wert hat f an jeder Stützstelle?'; },
        loese() { zeige(); return { wert: 2, text: '2 · 3 + 2 · 1 + 2 · (−2) + 2 · (−1) = 2' }; } });
    } },
    { titel: 'Der Zufall wählt die Stützstellen. Auf welchen Wert laufen die Summen zu?', neu: 'Egal wie die Stützstellen liegen: Mit immer mehr Streifen nähern sich alle Summen demselben Wert.', baue(k) {
      k.text('Wähle die Zahl <em>n</em> der Streifen und würfle mehrmals. Jeder Wurf legt alle Stützstellen neu fest.');
      const [g] = szene(k, false), sch = document.createElement('div'); sch.className = 'schalter'; const N = [4, 16, 64, 256]; let n = 4, xs = null, fertig = false; const w = { 4: [], 16: [], 64: [], 256: [] };
      sch.innerHTML = `<span><em>n</em> =</span>${N.map((x) => `<button type="button" class="teil" data-n="${x}" aria-pressed="${x === 4}">${x}</button>`).join('')}<button type="button" class="teil wurf" data-wurf>Würfeln</button>`; k.root.append(sch); sch.insertAdjacentHTML('afterend', '<p class="stand" aria-live="polite">Noch kein Wurf</p>'); const st = sch.nextElementSibling;
      const zeichne = () => {
        const s = system({ W: breite(g), H: 240, mo: 34, x: [0, 8], y: [-3, 4.4], xs: [2, 4, 6, 8], ys: [], xl: 'x', yl: 'f(x)', mr: 26, mu: 8 }), q = { W: s.W, H: 176 }, X = (v) => 46 + klemme(v - 0, 0, 12) / 12 * (q.W - 66);
        const punkte = N.map((m, r) => `<text x="4" y="${27 + r * 32}" font-size="14" fill="${m === n ? 'var(--blau)' : 'var(--muted)'}" font-weight="${m === n ? 600 : 400}">${m}</text><path d="M${X(0)} ${22 + r * 32}H${X(12)}" stroke="var(--gitter)" stroke-width="1"/>${w[m].map((v) => `<circle cx="${X(v)}" cy="${22 + r * 32}" r="6" fill="var(--blau)" fill-opacity=".45"/>`).join('')}`).join('');
        g.innerHTML = rahmen(s, `${xs ? saeulen(xs.map(WUERFEL), 0, 8, s).replace(n > 16 ? / stroke="[^"]*" stroke-width="1.6"/g : '', '') : ''}${graph(WUERFEL, 0, 8, s)}${s.vorn}`)
          + `<svg viewBox="0 0 ${q.W} ${q.H}" role="img" aria-label="Zahlenstrahl mit allen gewürfelten Summen, eine Zeile je Zahl der Streifen">${fertig ? `<path d="M${X(6)} 6V136" stroke="var(--green)" stroke-width="3"/>` : ''}${punkte}<g font-size="14" fill="var(--tinte)" text-anchor="middle"><path d="M${X(0)} 140H${X(12)}" stroke="var(--tinte)" stroke-width="1.5"/>${[0, 2, 4, 6, 8, 10, 12].map((v) => `<path d="M${X(v)} 136V144" stroke="var(--tinte)" stroke-width="1.5"/><text x="${X(v)}" y="162">${v}</text>`).join('')}</g></svg>`;
      };
      passe(g, zeichne);
      sch.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || fertig) return; if (b.dataset.n) { n = Number(b.dataset.n); xs = null; for (const x of sch.querySelectorAll('[data-n]')) x.setAttribute('aria-pressed', x === b); st.textContent = `Letzte Summe mit n = ${n}: ${w[n].length ? zahl(w[n].at(-1)) : 'noch kein Wurf'}`; zeichne(); return; }
        xs = streifen(0, 8, n).map(([u, v]) => u + (v - u) * Math.random()); const wert = xs.reduce((a, x) => a + WUERFEL(x), 0) * 8 / n; w[n].push(wert); if (w[n].length > 40) w[n].shift(); st.textContent = `Summe mit n = ${n}: ${zahl(wert)}`; zeichne(); });
      zahlFeld(k, { vor: 'auf den Wert', nach: '', name: 'Wert', pruefe(v) { if (Math.abs(v - 6) <= .1) { fertig = true; zeichne(); return { ok: true }; }
          return { ok: false, text: w[256].length < 3 ? `Bleiben die Summen auch mit mehr Streifen in der Nähe von ${zahl(v)}?` : `Liegen die Punkte bei n = 256 wirklich um ${zahl(v)} herum?` }; },
        hilfe: 'Würfle für jedes n mindestens fünfmal. Wie verändern sich die Punkte von Zeile zu Zeile?',
        loese() { while (w[256].length < 5) w[256].push(streifen(0, 8, 256).reduce((a, [u, v]) => a + WUERFEL(u + (v - u) * Math.random()), 0) / 32); fertig = true; zeichne(); return { wert: 6, text: 'Mit wenigen Streifen streuen die Summen noch stark, mit vielen liegen alle dicht bei 6.' }; } });
    } },
  ] },
  { id: 'wissen', kurz: 'Wissen', art: 'rot', aufgaben: [
    { titel: 'Dieser gemeinsame Wert bekommt einen Namen und ein Zeichen.', neu: 'Das Zeichen lesen: ∫ kommt von der Summe, f(x) ist die Höhe, dx die Breite.', baue(k) {
      k.text('Die Streifen werden unendlich schmal. Tippe auf die drei Teile der Summe und sieh, was aus ihnen wird. Danach öffnet sich der Wissenskasten.');
      const T = [['<span class="summe">Σ</span>', '<span class="summe">∫</span>', 'die Summe'], ['f(xᵢ)', 'f(x)', 'die Höhe'], ['Δx', 'dx', 'die Breite']], d = document.createElement('div'), w = document.createElement('div'); d.className = 'umbau'; k.root.append(d, w);
      const neu = new Set(k.merk.gelesen ? [0, 1, 2] : []);
      const zeichne = () => { d.innerHTML = T.map((t, i) => `<button type="button" data-i="${i}" class="${neu.has(i) ? 'neu' : ''}"><em>${t[neu.has(i) ? 1 : 0]}</em><small>${t[2]}</small></button>`).join('<span></span>'); };
      const auf = () => { w.innerHTML = wissen3(); };
      zeichne(); if (k.merk.gelesen) { auf(); k.fertig(''); }
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = Number(b.dataset.i); if (neu.has(i)) return; neu.add(i); zeichne(); if (neu.size === 3) { auf(); w.firstElementChild.classList.add('auf'); k.merke('gelesen', true); k.fertig(''); } });
    } },
  ] },
  { id: 'lesen', kurz: 'Lesen und bauen', aufgaben: [
    { titel: 'Welches Integral gehört zu der gefärbten Fläche?', neu: 'Ein Integral selbst aufschreiben: Grenzen, Integrand und die Variable, die an der Achse steht.', baue(k) {
      k.text(KARTEN_TEXT); const F = glatt([[-2, .4, .5], [0, 2, .6], [1.6, 2.6, 0], [3, 2, -.7], [5, .8, -.4]]), [g] = szene(k, false);
      passe(g, () => { const s = system({ W: breite(g), H: 250, mo: 36, x: [-2, 5], y: [0, 3.2], xs: [-2, -1, 1, 2, 3, 4, 5], ys: [], xl: 't', yl: '', mr: 26, mu: 30, ml: 24, ohneY: true }); g.innerHTML = rahmen(s, `${flaecheUnter(F, -1, 3, s)}${graph(F, -2, 5, s)}${s.vorn}<path d="M${s.X(0)} ${s.Y(0)}V24M${s.X(0) - 4} 31l4 -7l4 7" stroke="var(--tinte)" stroke-width="1.2" fill="none"/><text x="${s.X(4)}" y="${s.Y(1.75)}" font-size="19" font-family="Times New Roman, serif" font-style="italic">g</text>`); });
      const SOLL = ['3', '-1', 'g(t)', 'dt'];
      kaertchen(k, { klasse: 'integral', muster: [{ html: '<span class="intzeichen">∫</span>' }, { hoch: [{ art: 'zahl' }, { art: 'zahl' }] }, { art: 'aus' }, { art: 'einheit' }], vorrat: [{ art: 'zahl', werte: [['-1', '−1'], '0', '3', '4'] }, { art: 'aus', werte: [['t', '<em>t</em>'], ['g(x)', '<em>g(x)</em>'], ['g(t)', '<em>g(t)</em>']] }, { art: 'einheit', werte: [['dx', '<em>dx</em>'], ['dt', '<em>dt</em>'], ['Δt', '<em>Δt</em>']] }],
        pruefe(w) { const nein = w.map((x, i) => (x === SOLL[i] ? -1 : i)).filter((i) => i >= 0); if (!nein.length) return { ok: true };
          const t = w[0] === '-1' && w[1] === '3' ? 'Welche Grenze liegt im Bild links?' : nein[0] < 2 ? 'Wo beginnt die gefärbte Fläche, und wo endet sie?' : w[2] === 't' ? 'Wie hoch ist ein Rechteck an der Stelle t?' : w[3] === 'Δt' ? 'Die Streifen sind jetzt unendlich schmal. Wie schreibt man ihre Breite?' : 'Welche Variable steht an der Achse?'; return { ok: false, nein, text: t }; },
        hilfe: 'Unten steht die linke Grenze, oben die rechte. Danach folgen Höhe und Breite eines Streifens.',
        loese: () => ({ werte: SOLL, text: 'Die Fläche reicht von −1 bis 3, der Graph gehört zu g, und an der Achse steht t.' }) });
    } },
    { titel: 'Baue einen Graphen: Das Integral hat den Wert 2, der Flächeninhalt ist 8.', neu: 'Integral und Flächeninhalt sind zweierlei. Rückwärts gedacht: Wie viel muss oben liegen, wie viel unten?', baue(k) {
      k.text('Ziehe die vier Strecken nach oben oder unten. Ein Kästchen hat den Inhalt 1.'); const [g] = szene(k, false); let h = [1, 1, 1, 1], nr = null, fest = false, zahlen = false;
      const sys = () => system({ W: breite(g), H: breite(g) < SCHMAL ? 290 : 330, mo: 34, x: [0, 4], y: [-4, 4], xs: [1, 2, 3, 4], ys: [-3, -2, -1, 1, 2, 3], xl: 'x', yl: 'f(x)', mr: 26, mu: 10 });
      const zeichne = () => { const s = sys(); g.innerHTML = rahmen(s, `${saeulen(h, 0, 4, s, '').replace(/ stroke="[^"]*" stroke-width="1.6"/g, '')}${s.vorn}${h.map((v, i) => `<g class="griff hoch" data-g="${i}" tabindex="${fest ? -1 : 0}" role="slider" aria-label="Höhe zwischen ${i} und ${i + 1}" aria-valuemin="-4" aria-valuemax="4" aria-valuenow="${v}"><rect x="${s.X(i)}" y="${s.Y(v) - 22}" width="${s.X(1) - s.X(0)}" height="44" fill="transparent"/><path d="M${s.X(i)} ${s.Y(v)}H${s.X(i + 1)}" stroke="var(--graph)" stroke-width="2.2" stroke-linecap="round"/>${fest ? '' : `<circle class="ring" cx="${s.X(i + .5)}" cy="${s.Y(v)}" r="10" fill="#fff" stroke="var(--blau)" stroke-width="3"/>`}</g>`).join('')}<g pointer-events="none">${sprungstellen(h.map((v, i) => ({ a: i, b: i + 1, r: v })), s)}</g>${zahlen ? h.map((v, i) => (v ? marke(s.X(i + .5), s.Y(v / 2) + (Math.abs(v) < 2 ? (v > 0 ? 24 : -24) : 0), mitVz(v), v > 0 ? 'var(--blau)' : 'var(--abfluss-text)') : '')).join('') : ''}`); };
      const setze = (i, v) => { v = klemme(Math.round(v), -4, 4); if (v === h[i]) return; h[i] = v; zahlen = false; zeichne(); p.aendern(); };
      g.addEventListener('pointerdown', (e) => { const q = e.target.closest('[data-g]'); if (!q || fest) return; nr = Number(q.dataset.g); g.setPointerCapture(e.pointerId); e.preventDefault(); });
      g.addEventListener('pointermove', (e) => { if (nr == null) return; const r = g.querySelector('svg').getBoundingClientRect(), s = sys(), y = (e.clientY - r.top) * s.H / r.height; setze(nr, (s.Y(0) - y) / (s.Y(0) - s.Y(1))); });
      for (const w of ['pointerup', 'pointercancel']) g.addEventListener(w, () => { nr = null; });
      g.addEventListener('keydown', (e) => { const q = e.target.closest('[data-g]'), d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!q || !d || fest) return; e.preventDefault(); const i = Number(q.dataset.g); setze(i, h[i] + d); g.querySelector(`[data-g="${i}"]`).focus(); });
      passe(g, zeichne); const I = () => h.reduce((a, b) => a + b, 0), A = () => h.reduce((a, b) => a + Math.abs(b), 0);
      const p = pruefen(k, { bereit: () => h.join() !== '1,1,1,1', pruefe() { if (I() === 2 && A() === 8) { fest = true; zahlen = true; zeichne(); return { ok: true }; } return { ok: false, text: `Dein Integral hat den Wert ${zahl(I())}, dein Flächeninhalt ist ${A()}.` }; },
        hilfe() { zahlen = true; zeichne(); return 'Welche Kästchen zählen beim Flächeninhalt anders als beim Integral?'; },
        loese() { h = [3, 2, -3, 0]; fest = true; zahlen = true; zeichne(); return 'Oben müssen 5 Kästchen liegen und unten 3: 5 − 3 = 2 und 5 + 3 = 8. Das ist eine von vielen Möglichkeiten.'; } });
    } },
    { titel: `Was bedeutet ${integral('14', '17', 'f(t)', 't')} = −40 hier?`, neu: 'Den Wert im Sachzusammenhang deuten: eine Änderung, kein Bestand und keine Änderungsrate.', baue(k) {
      k.text(`In einem Museum gibt <em>f(t)</em> die Änderungsrate der Besucherzahl in Personen pro Stunde an, <em>t</em> ist die Uhrzeit. ${KARTEN_TEXT}`); const T = ['um 40 Personen', 'auf 40 Personen', 'um 40 Personen pro Stunde'];
      kaertchen(k, { muster: ['Von 14 bis 17 Uhr', { art: 'wort' }, 'die Zahl der Besucher', [{ art: 'tempo' }, '.']], vorrat: [{ art: 'wort', werte: ['steigt', 'sinkt'] }, { art: 'tempo', werte: T }],
        pruefe([r, s]) { const nein = [...(r === 'sinkt' ? [] : [0]), ...(s === T[0] ? [] : [1])]; if (!nein.length) return { ok: true };
          return { ok: false, nein, text: nein[0] === 0 ? 'Kommen in diesen 3 Stunden mehr Personen herein oder gehen mehr hinaus?' : s === T[1] ? 'Weißt du, wie viele Personen um 14 Uhr im Museum waren?' : 'Welche Einheit entsteht, wenn man Personen pro Stunde mit Stunden multipliziert?' }; },
        hilfe: 'Ist −40 die Zahl der Besucher, ihre Änderung oder ihre Änderungsrate?',
        loese: () => ({ werte: ['sinkt', T[0]], text: 'Das Integral einer Änderungsrate gibt an, um wie viel sich der Bestand ändert. Das Minuszeichen heißt: Es werden weniger.' }) });
    } },
  ] },
  { id: 'papier', kurz: 'Auf Papier', aufgaben: [
    { titel: 'Jetzt du, auf Papier.', neu: 'Ein Integral mit Dreiecken berechnen, aufschreiben und mit dem Flächeninhalt vergleichen.', baue(k) {
      k.text('Löse Beispiel 3.1 ganz auf Papier. Trage danach deine Ergebnisse ein.');
      papier(k, { bild: 'b31', alt: 'Beispiel 3.1: Integral und Flächeninhalt. Gegeben ist f(x) = x − 2. a) Das Integral von 0 bis 6 mithilfe von Dreiecken berechnen. b) Den Inhalt der gefärbten Fläche berechnen und mit a) vergleichen.', ml: 'bl31', video: 'Video 3.1',
        felder: [{ vor: 'a) Integral:', name: 'Integral', minus: true }, { vor: 'b) Flächeninhalt:', name: 'Flächeninhalt' }],
        pruefe(w) { const nein = gleich(w, [6, 10]), t = w.join(); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: t === '10,6' ? 'Bei welchem von beiden zählt das linke Dreieck negativ?' : t === '10,10' || t === '6,6' ? 'Zählt das linke Dreieck in a) und b) gleich?' : 'Die gelben Felder stimmen noch nicht.' }; },
        hilfe: 'Wo schneidet der Graph die x-Achse? Wie breit und wie hoch sind die beiden Dreiecke?',
        loese: () => ({ werte: [6, 10], text: 'Das Integral ist −2 + 8 = 6, der Flächeninhalt 2 + 8 = 10. Den ganzen Weg zeigt die Musterlösung.' }) });
    } },
    { titel: 'Geht es auch ohne Rechnung?', neu: 'Begründen mit Symmetrie und Verschiebung statt rechnen.', baue(k) {
      k.text('Löse Beispiel 3.2 auf Papier. Schreibe deine Begründungen auf und trage danach beide Werte ein.');
      papier(k, { bild: 'b32', alt: 'Beispiel 3.2: Integral ohne Rechnung. Gegeben sind f(x) = x³ − 4x und g(x) = f(x) + 3. a) Begründen, dass das Integral von f von −2 bis 2 null ist. b) Das Integral von g von −2 bis 2 ohne Rechnung bestimmen und begründen. c) Mit dem Taschenrechner kontrollieren.', ml: 'bl32', video: 'Video 3.2', danach: 'Vergleiche jetzt vor allem deine Begründungen mit der Musterlösung.',
        felder: [{ vor: 'Integral von <em>f</em>:', name: 'Integral von f', minus: true }, { vor: 'Integral von <em>g</em>:', name: 'Integral von g', minus: true }],
        pruefe(w) { const nein = gleich(w, [0, 12]); if (!nein.length) return { ok: true };
          return { ok: false, nein, text: w[1] === 3 ? 'Der Graph liegt 3 höher. Auf welcher Breite?' : nein[0] === 0 ? 'Was fällt dir an den beiden Flächen links und rechts der y-Achse auf?' : 'Das gelbe Feld stimmt noch nicht.' }; },
        hilfe: 'Der Graph von g entsteht, wenn man den Graphen von f nach oben verschiebt. Welche Figur kommt in jedem Streifen dazu?',
        loese: () => ({ werte: [0, 12], text: 'Das Integral von f ist 0, das von g ist 4 · 3 = 12. Die Begründungen stehen in der Musterlösung.' }) });
    } },
  ] },
  { id: 'check', kurz: 'Kurzcheck', aufgaben: [
    { titel: 'Wie groß sind das Integral von 0 bis 9 und der Flächeninhalt?', neu: 'Prüft: Integral und Flächeninhalt unterscheiden.', baue(k) {
      k.text('Im Bild stehen die Inhalte der drei Teilflächen.'); const F = glatt([[0, 2.4, 0], [3, 0, -2], [4.7, -2.3, 0], [6.7, 0, 1.6], [7.8, 1.2, 0], [9, 0, -1.4]]), [g] = szene(k, false); let farbig = false; // vorher grau, damit die Farbe das Vorzeichen nicht verrät
      const zeichne = () => { const s = system({ W: breite(g), H: 250, mo: 36, x: [0, 9], y: [-3, 3], xs: [3, 9], ys: [], xl: 'x', yl: 'f(x)', gx: 99, gy: 99, ml: 26, mr: 26, mu: 8 }); g.innerHTML = rahmen(s, `${flaecheUnter(F, 0, 9, s, !farbig)}${graph(F, 0, 9, s)}${s.vorn}${marke(s.X(1.2), s.Y(1.05), '5', 'var(--tinte)')}${marke(s.X(4.8), s.Y(-1.1), '8', 'var(--tinte)')}${marke(s.X(7.85), s.Y(.5), '2', 'var(--tinte)')}`); }, zeige = () => { farbig = true; zeichne(); }; passe(g, zeichne);
      felder(k, { felder: [{ vor: 'Integral:', name: 'Integral', minus: true }, { vor: 'Flächeninhalt:', name: 'Flächeninhalt' }],
        pruefe(w, n) { const nein = gleich(w, [-1, 15]); if (!nein.length) { zeige(); return { ok: true }; } return { ok: false, nein, text: n < 2 ? NOCH_NICHT : w[0] === 15 || w[0] === 1 ? 'Welche Teilfläche zählt beim Integral negativ?' : nein[0] === 1 ? 'Kann ein Flächeninhalt kleiner sein als seine größte Teilfläche?' : NOCH_NICHT }; },
        hilfe: 'Welche Teilfläche liegt unterhalb der Achse?', loese() { zeige(); return { werte: [-1, 15], text: '5 − 8 + 2 = −1 und 5 + 8 + 2 = 15' }; } });
    } },
    { titel: 'Wie viele Liter sind nach 3 Minuten im Tank?', neu: 'Prüft: Das Integral nennt nur die Änderung, der Anfangsbestand kommt dazu.', baue(k) {
      k.text(`<em>f(t)</em> ist die Änderungsrate in Litern pro Minute, <em>t</em> die Zeit in Minuten. Es gilt ${integral('0', '3', 'f(t)', 't')} = 12. Am Anfang sind 20 Liter im Tank.`);
      zahlFeld(k, { vor: 'Es sind', nach: 'Liter.', name: 'Liter', pruefe: (w, n) => (w === 32 ? { ok: true } : { ok: false, text: n < 2 ? NOCH_NICHT : { 12: 'Was ist mit den 20 Litern vom Anfang?', 56: 'Sind 12 die Liter pro Minute oder die Liter in allen 3 Minuten?', 36: 'Sind 12 die Liter pro Minute oder die Liter in allen 3 Minuten?', 8: 'Hat das Integral hier ein positives oder ein negatives Vorzeichen?' }[w] || NOCH_NICHT }),
        hilfe: 'Was gibt das Integral einer Änderungsrate an?', loese: () => ({ wert: 32, text: '20 + 12 = 32' }) });
    } },
    { titel: 'Zurück zu den beiden Tagen: An welchem Tag ist am Ende mehr Wasser im Speicher?', art: 'orange', neu: 'Löst die Vermutung ein: gleicher Wert des Integrals bei ganz verschiedenem Verlauf.', baue(k) {
      const v = k.merk.vermutung; if (v != null) k.text(`Am Anfang hast du vermutet: ${TAGE[v]}. Bleibst du dabei?`);
      const zeige = tage(k); auswahl(k, { quer: true, ohneHilfe: true, wahl: TAGE, ok: 2, danach: zeige, texte: ['Bestimme für beide Tage das Integral von 0 bis 8. Ein Kästchen ist 1 m³ wert.', 'Bestimme für beide Tage das Integral von 0 bis 8. Ein Kästchen ist 1 m³ wert.', ''] });
    } },
    { teil: true, titel: 'Beide Integrale haben den Wert 4. Was verschweigen sie?', art: 'orange', neu: '… und beantwortet die Frage des Abschnitts.', baue(k) {
      tage(k)(); auswahl(k, { wahl: ['Um wie viel sich die Wassermenge geändert hat.', 'Wie viel Wasser zwischendurch zu- und abgeflossen ist.', 'Ob am Ende mehr Wasser da ist als am Anfang.'], ok: 1, texte: ['Was bedeutet der Wert 4 für die Wassermenge?', '', 'Was bedeutet es, dass der Wert positiv ist?'] });
    } },
  ] },
];

TEILE.push({
  id: '3', nr: '3', titel: 'Das bestimmte Integral', unter: 'Was sagt ein Integral, und was verschweigt es?', schluessel: 'serie10-abschnitt3-v1', schritte: SCHRITTE,
  schluss: { titel: 'Abschnitt 3 ist geschafft.', text: '<p>Du kannst jetzt Integrale lesen, deuten und mit Flächen berechnen. Weiter geht es mit den Übungen zu Abschnitt 3.</p>', knoepfe: [['3/ueben', 'Zu den Übungen'], ['leitfrage', 'Zurück zur Leitfrage']] },
  ueben: [{ titel: 'Übungen zu Abschnitt 3', liste: [
    { bild: 'u31', titel: '3.1 Blitzrunde', ergebnis: 'Einheiten: a) Schläge, b) Meter, c) Kilowattstunden, d) Zentimeter, e) Meter', ml: 'l31' },
    { bild: 'u32', titel: '3.2 Fläche neben der Parabel', ergebnis: '250/3 ≈ 83,3 Flächeneinheiten', ml: 'l32' },
    { bild: 'u33', titel: '3.3 Kaltstart', ergebnis: 'a) etwa 0,49 Liter; b) etwa 0,53 Liter', ml: 'l33' },
    { bild: 'u34', titel: '3.4 Gasometer', ergebnis: 'b) von 0 bis 6 Uhr etwa +5940 m³, von 6 bis 16 Uhr −9375 m³, von 0 bis 18 Uhr −2500 m³', ml: 'l34' },
    { bild: 'u35', titel: '3.5 Graphen zu vorgegebenen Vorzeichen', ml: 'l35' },
    { bild: 'u36', titel: '3.6 Integrale ablesen', ergebnis: 'a) (1) 0, (2) 0, (3) 1, (4) 2; b) Flächeninhalt und Integral: (1) 5 und −1, (2) 3,25 und −0,25, (3) 5 und 1,5, (4) 6,75 und 0,75', ml: 'l36' },
    { bild: 'u37', titel: '3.7 Integral abschätzen', ml: 'l37' },
    { bild: 'u38', titel: '3.8 Fehlerdetektiv: Mia', ergebnis: 'b) nach 6 Stunden, 86 m³', ml: 'l38' },
    { bild: 'u39', titel: '3.9 Ausblick: Dreiecke zählen', ergebnis: '<em>F(t)</em> = ½ <em>a t²</em> + <em>F₀</em>', ml: 'l39' },
  ] }],
});
}
