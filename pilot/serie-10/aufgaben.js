// Die sieben Schritte zu Abschnitt 1. Jede Aufgabe baut sich in k.root auf und meldet k.fertig(Text).
'use strict';
const BECKEN = [{ a: 0, b: 2, r: 5 }, { a: 2, b: 5, r: 2 }, { a: 5, b: 9, r: -4 }];
const anteil = (t, start = 6) => (start + aenderung(BECKEN, t)) / 25;

const breite = (el) => klemme(Math.round(el.clientWidth || 520), 290, 760);
function beckenSystem(el, bis) {
  const W = breite(el);
  return bis === 5
    ? system({ W, H: 250, x: [0, 5], y: [0, 6], xs: [1, 2, 3, 4, 5], ys: [2, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mu: 40, mr: 30, mo: 50 })
    : system({ W, H: 320, mo: 50, x: [0, 9], y: [-5, 6], xs: [2, 5, 9], ys: [-4, 2, 5], xl: 't in h', yl: 'Änderungsrate in m³/h', mu: 28, mr: 30 });
}
// Zeichnet neu, wenn sich die Breite ändert
function passe(el, zeichne) { let w = 0; const beob = new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 4) { w = el.clientWidth; zeichne(); } }); beob.observe(el); }

/* ---------- Bausteine ---------- */
// Prüfen mit zwei Versuchen, dann Hilfe und Lösung
function pruefen(k, { bereit = () => true, pruefe, hilfe, loese, wort = 'Prüfen' }) {
  let versuche = 0;
  const z = document.createElement('div'); z.className = 'knoepfe';
  z.innerHTML = `<button type="button" data-p>${wort}</button>`;
  k.root.append(z);
  const p = z.querySelector('[data-p]');
  const frisch = () => { p.disabled = !bereit(); };
  p.addEventListener('click', () => {
    const r = pruefe();
    if (r.ok) { z.remove(); k.fertig(r.text, versuche === 0); return; }
    versuche++;
    k.noch(`<p>${r.text}</p>${versuche >= 2 ? `<p><b>Hilfe:</b> ${hilfe}</p>` : ''}`);
    if (versuche >= 2 && !z.querySelector('[data-l]')) {
      const l = document.createElement('button'); l.type = 'button'; l.className = 'hell'; l.dataset.l = ''; l.textContent = 'Lösung zeigen'; z.append(l);
      l.addEventListener('click', () => { z.remove(); k.fertig(loese(), false); });
    }
    r.danach?.(); frisch();
  });
  frisch(); return { frisch, aendern() { k.still(); frisch(); } };
}
// Auswahl: antippen und prüfen in einem
function auswahl(k, { wahl, ok, texte, hilfe, quer = false, danach }) {
  const d = document.createElement('div'); d.className = `wahl${quer ? ' quer' : ''}`;
  d.innerHTML = wahl.map((w, i) => `<button type="button" class="teil" data-i="${i}">${w}</button>`).join('');
  k.root.append(d); let versuche = 0;
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b || b.disabled) return;
    const i = Number(b.dataset.i); versuche++;
    if (i === ok) { b.classList.add('gut'); for (const x of d.children) x.disabled = true; danach?.(); k.fertig(texte[i], versuche === 1); return; }
    b.classList.add('nein'); b.disabled = true;
    k.noch(`<p>${texte[i]}</p>${versuche >= 2 && hilfe ? `<p><b>Hilfe:</b> ${hilfe}</p>` : ''}`);
  });
}
// Rechnung aus Kärtchen
function kaertchen(k, { vorn = '', felder, zwischen, hinten = '', teile, ...rest }) {
  const inhalt = Array(felder).fill(null);
  const d = document.createElement('div');
  d.innerHTML = `<div class="rechnung"></div><div class="vorrat"></div>`; k.root.append(d);
  const [r, v] = d.children;
  const zeichne = () => {
    r.innerHTML = vorn + inhalt.map((x, i) => `${i ? `<span>${zwischen}</span>` : ''}<button type="button" class="feld ${x != null ? 'voll' : ''}" data-f="${i}" aria-label="Feld ${i + 1}${x != null ? ', wieder leeren' : ', leer'}">${x != null ? teile[x] : ''}</button>`).join('') + hinten;
    v.innerHTML = teile.map((t, i) => `<button type="button" class="teil" data-t="${i}" ${inhalt.includes(i) ? 'disabled' : ''}>${t}</button>`).join('');
  };
  const p = pruefen(k, { ...rest, bereit: () => inhalt.every((x) => x != null), pruefe: () => rest.pruefe(inhalt.map((i) => teile[i])), loese: () => rest.loese((ts) => { ts.forEach((t, i) => { inhalt[i] = teile.indexOf(t); }); zeichne(); fest(); }) });
  const fest = () => { for (const b of d.querySelectorAll('button')) { b.disabled = true; if (b.dataset.f) b.classList.add('gut'); } };
  d.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]'), f = e.target.closest('[data-f]');
    if (t) { const i = inhalt.indexOf(null); if (i < 0) return; inhalt[i] = Number(t.dataset.t); }
    else if (f && inhalt[f.dataset.f] != null) inhalt[f.dataset.f] = null; else return;
    zeichne(); p.aendern(); rest.geaendert?.();
  });
  zeichne(); return { fest, inhalt: () => inhalt.map((i) => teile[i]) };
}
const szene = (k, zwei = true) => { const d = document.createElement('div'); d.className = `szene${zwei ? ' zwei' : ''}`; d.innerHTML = `<div class="graph"></div>${zwei ? '<div class="becken"></div>' : ''}`; k.root.append(d); return [d.children[0], d.children[1]]; };
const satz = (k, html) => { const p = document.createElement('p'); p.className = 'satz'; p.innerHTML = html; k.root.append(p); return p; };

/* ---------- Stausee (Anfang und Schluss) ---------- */
function seeAufgabe(k, { start, zusatz = () => '', unten = false, bewegt }) {
  const [g] = szene(k, false); let t = start, extra = '', nachher = false;
  const sys = () => system({ W: breite(g), H: 285, mo: 50, x: [0, 24], y: [-4, 7], xs: [4, 8, 12, 16, 20, 24], ys: [-2, 2, 4, 6], xl: 'Uhrzeit', yl: 'Änderungsrate in 1000 m³/h', gx: 2, mu: 28, mr: 24 });
  const zeichne = () => {
    const s = sys(); let bild = rahmen(s, `${extra ? extra(s) : ''}${zusatz(s)}<path d="${kurve(seeRate, 0, 24, s)}" fill="none" stroke="var(--tinte)" stroke-width="3.2"/>${s.vorn}${schieber(s, t, { farbe: nachher ? 'var(--green)' : 'var(--orange)', text: `${uhr(t)}` })}`);
    if (nachher && unten) {
      const f = system({ W: s.W, H: 200, x: [0, 24], y: [0, 60], xs: [4, 8, 12, 16, 20, 24], ys: [], xl: 'Uhrzeit', yl: 'Wassermenge im See', gx: 2, gy: 10, mr: 24 });
      bild += rahmen(f, `<path d="${kurve((x) => SEE[Math.round(x * 10)] + 4, 0, 24, f)}" fill="none" stroke="var(--green)" stroke-width="3.6"/>${f.vorn}<path d="M${f.X(14)} 0V${f.Y(0)}" stroke="var(--green)" stroke-width="2.5" stroke-dasharray="6 5"/><circle cx="${f.X(14)}" cy="${f.Y(SEE[140] + 4)}" r="6.5" fill="var(--green)"/>`);
    }
    g.innerHTML = bild;
  };
  let an = null, s0 = null; passe(g, () => { zeichne(); s0 = sys(); an ? an() : an = ziehbar(g, { lies: () => t, setze: (v) => { t = v; zeichne(); k.still(); bewegt?.(); }, vonX: (x) => { s0 = sys(); return (x - s0.X(0)) / (s0.X(24) - s0.X(0)) * 24; }, schritt: .5, min: 0, max: 24, name: 'Uhrzeit' }); });
  return { t: () => t, fest(neu, ex) { if (neu != null) t = neu; extra = ex; nachher = true; g.dataset.fest = 1; zeichne(); } };
}
const uhr = (t) => `${Math.floor(t)}${t % 1 ? ':30' : ''} Uhr`;
const seeFlaeche = (a, b, s, f) => `<path d="${kurve(seeRate, a, b, s)}L${s.X(b)} ${s.Y(0)}L${s.X(a)} ${s.Y(0)}Z" fill="${f}" ${f.startsWith('url') ? '' : 'fill-opacity=".17"'}/>`;

/* ---------- Ziehen im Beckenbild ---------- */
function ziehAufgabe(k, { bis, ziel, start = 0, verdeckt = false, linie = null, hilfe, richtig, falsch, loesung }) {
  const [g, b] = szene(k); let t = start, zeige = false, offen = !verdeckt;
  const st = BECKEN.filter((q) => q.a < bis), rate = () => t <= 0 ? 0 : st.find((q) => t <= q.b).r;
  const zeichne = () => {
    const s = beckenSystem(g, bis);
    g.innerHTML = rahmen(s, `${flaechen(st, t, s, false)}${stufenBild(st, s)}${s.vorn}${linie != null ? schieber(s, linie, { farbe: 'var(--orange)', griff: false }) : ''}${zeige ? flaechen(st, t, s, true).replace(/<rect[^>]*fill="(var\(--blau\)|url\(#weg-muster\))"[^>]*\/>/g, '') : ''}${schieber(s, t, { text: `${zahl(t)} h` })}`);
    b.innerHTML = becken({ stand: anteil(t), rate: rate(), verdeckt: !offen, linie: offen && linie != null ? anteil(linie) : null, text: `nach ${zahl(t)} h` });
  };
  let an = null;
  passe(g, () => { zeichne(); an ? an() : an = ziehbar(g, { lies: () => t, setze: (v) => { t = v; zeige = false; if (verdeckt) offen = false; zeichne(); p.aendern(); }, vonX: (x) => { const s = beckenSystem(g, bis); return (x - s.X(0)) / (s.X(bis) - s.X(0)) * bis; }, schritt: .5, min: 0, max: bis, name: 'Zeit in Stunden' }); });
  const p = pruefen(k, {
    bereit: () => t > 0,
    pruefe: () => { zeige = true; offen = true; zeichne(); an(); const ok = t === ziel; if (ok) g.dataset.fest = 1; return { ok, text: ok ? richtig : falsch(t) }; },
    hilfe, loese: () => { t = ziel; zeige = true; offen = true; zeichne(); g.dataset.fest = 1; return loesung; },
  });
}
const summe = (t) => { const s = BECKEN.map((q) => q.r * klemme(t - q.a, 0, q.b - q.a)).filter(Boolean); return s.map((v, i) => i ? (v < 0 ? ' − ' : ' + ') + zahl(Math.abs(v)) : zahl(v)).join('') + (s.length > 1 ? ` = ${zahl(aenderung(BECKEN, t))}` : ''); };

/* ---------- Die Schritte ---------- */
const SCHRITTE = [
  { id: 'frage', kurz: 'Frage', art: 'orange', aufgaben: [
    { titel: 'Wann ist am meisten Wasser im Stausee?', baue(k) {
      k.vor(seeBild()); k.text('Ein Regentag am Stausee. Das Bild zeigt, wie schnell sich die Wassermenge ändert. Ziehe die Linie an die Stelle, die du für richtig hältst.');
      const z = document.createElement('div'); z.className = 'knoepfe';
      const a = seeAufgabe(k, { start: k.merk.vermutung ?? 2, bewegt() { z.firstChild.disabled = false; } });
      z.innerHTML = `<button type="button" ${k.merk.vermutung == null ? 'disabled' : ''}>Das ist meine Vermutung</button>`; k.root.append(z);
      z.firstChild.addEventListener('click', () => { k.merke('vermutung', a.t()); z.remove(); a.fest(null, () => ''); k.fertig(`Gemerkt: ${uhr(a.t())}. Ob das stimmt, findest du in diesem Abschnitt selbst heraus. Am Ende kommst du zu diesem Bild zurück.`, true); });
    } },
  ] },
  { id: 'dazu', kurz: 'Ausprobieren', aufgaben: [
    { titel: 'Wie viel Wasser kommt in den ersten 2 Stunden dazu?', baue(k) {
      k.text('Ein Schwimmbecken wird gefüllt. Der Graph zeigt, wie schnell. Baue die Rechnung: Tippe zwei Kärtchen an.');
      const [g, b] = szene(k); let recht = null, gut = false;
      const wert = { '5 m³/h': [0, 5], '2 m³/h': [0, 2], '2 h': [1, 2], '5 h': [1, 5] };
      const zeichne = () => {
        const s = beckenSystem(g, 5), st = BECKEN.slice(0, 2);
        const r = recht ? `<rect x="${s.X(0)}" y="${s.Y(recht[1])}" width="${s.X(recht[0]) - s.X(0)}" height="${s.Y(0) - s.Y(recht[1])}" fill="${gut ? 'var(--blau)' : 'var(--orange)'}" fill-opacity=".17" stroke="${gut ? 'var(--blau)' : 'var(--orange)'}" stroke-width="2" ${gut ? '' : 'stroke-dasharray="6 5"'}/>` : '';
        g.innerHTML = rahmen(s, `${r}${stufenBild(st, s)}${s.vorn}${gut ? marke(s.X(1), s.Y(2.5), '10') : ''}`);
        b.innerHTML = becken({ stand: anteil(gut ? 2 : 0), rate: 5, text: gut ? 'nach 2 h' : 'am Anfang' });
      };
      passe(g, zeichne);
      const ka = kaertchen(k, { felder: 2, zwischen: '·', hinten: '', teile: ['5 m³/h', '2 h', '2 m³/h', '5 h'], geaendert: () => { recht = null; zeichne(); },
        pruefe([x, y]) {
          const [p, q] = [wert[x], wert[y]];
          if (p[0] === q[0]) return { ok: false, text: p[0] ? 'Stunden mal Stunden: Das ergibt kein Wasser. Welche Einheiten müssen zusammenkommen, damit m³ übrig bleiben?' : 'Du hast zwei Raten multipliziert. Es fehlt, wie lange das Wasser läuft.' };
          const h = p[0] ? p[1] : q[1], r = p[0] ? q[1] : p[1]; recht = [h, r]; gut = h === 2 && r === 5; zeichne();
          if (gut) { ka.fest(); return { ok: true, text: '5 m³/h · 2 h = 10 m³. Im Bild steckt deine Rechnung als Rechteck: 5 hoch, 2 breit.' }; }
          return { ok: false, text: `Das orange Rechteck zeigt, womit du gerechnet hast: ${h} Stunden lang ${r} m³/h. Vergleiche es mit dem Graphen.` };
        },
        hilfe: 'Lies am Graphen ab, wie hoch er in den ersten 2 Stunden liegt.',
        loese(setze) { setze(['5 m³/h', '2 h']); recht = [2, 5]; gut = true; zeichne(); return '5 m³/h · 2 h = 10 m³. Im Bild steckt die Rechnung als Rechteck: 5 hoch, 2 breit.'; } });
    } },
    { titel: 'Wann sind genau 14 m³ dazugekommen?', baue(k) {
      k.text('Ziehe die Linie nach rechts und beobachte beide Bilder.');
      ziehAufgabe(k, { bis: 5, ziel: 4, hilfe: 'In den ersten 2 Stunden sind es 10 m³. Wie viel fehlt noch, und wie viel kommt danach in jeder Stunde dazu?',
        richtig: '10 + 4 = 14. Nach 4 Stunden sind 14 m³ dazugekommen.', loesung: '10 m³ kommen in den ersten 2 Stunden dazu, 4 m³ in den nächsten 2 Stunden. Das sind nach 4 Stunden 14 m³.',
        falsch: (t) => `Bis hier sind es ${summe(t)} m³.` });
    } },
    { titel: 'Was hast du beim Ziehen gesammelt?', baue(k) {
      const s = satz(k, 'Wie viel dazugekommen ist, verrät <b></b> dem Graphen der Änderungsrate.');
      auswahl(k, { quer: true, wahl: ['die Höhe von', 'die Steigung von', 'die Fläche unter'], ok: 2, danach: () => { s.querySelector('b').textContent = 'die Fläche unter'; },
        texte: ['Die Höhe sagt dir nur, wie schnell das Wasser gerade läuft. Wie lange es läuft, fehlt darin.', 'Die Stufen liegen waagerecht, ihre Steigung ist überall 0. Trotzdem kommt Wasser dazu.', 'Genau. Höhe mal Breite ist Rate mal Zeit, und das ist die Wassermenge, die dazukommt.'], hilfe: 'Denk an das Rechteck aus deiner ersten Rechnung.' });
    } },
    { titel: 'Nach 2 Stunden fällt die Rate von 5 auf 2. Was macht das Wasser?', baue(k) {
      const [g, b] = szene(k); passe(g, () => { const s = beckenSystem(g, 5); g.innerHTML = rahmen(s, `${stufenBild(BECKEN.slice(0, 2), s)}${s.vorn}${schieber(s, 2, { farbe: 'var(--orange)', griff: false })}`); });
      b.innerHTML = becken({ stand: anteil(2), rate: 2, text: 'nach 2 h' });
      auswahl(k, { wahl: ['Es sinkt.', 'Es bleibt gleich hoch.', 'Es steigt langsamer weiter.'], ok: 2, danach: () => { b.innerHTML = becken({ stand: anteil(5), rate: 2, linie: anteil(2), text: 'nach 5 h' }); },
        texte: ['Nur der Graph der Rate fällt. Läuft nach 2 Stunden noch Wasser hinein oder läuft es heraus?', 'Gleich hoch bliebe es bei der Rate 0. Hier ist die Rate 2.', 'Genau. Solange die Rate positiv ist, kommt Wasser dazu, nur eben langsamer.'], hilfe: 'Jede Stunde kommen noch 2 m³ dazu.' });
    } },
  ] },
  { id: 'weg', kurz: 'Abpumpen', aufgaben: [
    { titel: 'Wann ist wieder genauso viel Wasser im Becken wie nach 3 Stunden?', baue(k) {
      k.text('Nach 5 Stunden wird abgepumpt. Die orange Linie steht bei 3 Stunden. Ziehe die blaue Linie an die gesuchte Stelle. Das Becken siehst du erst nach dem Prüfen.');
      ziehAufgabe(k, { bis: 9, ziel: 6, start: 5, verdeckt: true, linie: 3, hilfe: 'Zwischen 3 und 5 Stunden kommen noch 4 m³ dazu. Wie lange braucht die Pumpe für 4 m³?',
        richtig: 'Von 3 bis 5 Stunden kommen 4 m³ dazu, von 5 bis 6 Stunden verschwinden 4 m³. Danach ist es wieder so viel wie vorher.', loesung: 'Von 3 bis 5 Stunden kommen 2 · 2 = 4 m³ dazu. Die Pumpe schafft 4 m³ in einer Stunde. Also nach 6 Stunden.',
        falsch: (t) => t === 3 ? 'Dort steht schon die orange Linie. Gesucht ist die zweite Stelle.' : `Bis hier hat sich die Menge um ${summe(t)} m³ geändert. Nach 3 Stunden waren es 10 + 2 = 12.` });
    } },
    { titel: 'Um wie viel hat sich die Wassermenge nach 9 Stunden geändert?', baue(k) {
      k.text('Setze die drei passenden Kärtchen ein.');
      const [g, b] = szene(k); let fertig = false;
      const zeichne = () => { const s = beckenSystem(g, 9); g.innerHTML = rahmen(s, `${flaechen(BECKEN, 9, s)}${stufenBild(BECKEN, s)}${s.vorn}${fertig ? flaechen(BECKEN, 9, s, true).replace(/<rect[^>]*fill="(var\(--blau\)|url\(#weg-muster\))"[^>]*\/>/g, '') : ''}`); b.innerHTML = becken({ stand: anteil(9), rate: -4, linie: fertig ? anteil(0) : null, verdeckt: !fertig, text: 'nach 9 h' }); };
      passe(g, zeichne);
      const ka = kaertchen(k, { felder: 3, zwischen: '', hinten: '<span>m³</span>', teile: ['+10', '+6', '−16', '+16', '−4', '+2'],
        pruefe(x) {
          if ([...x].sort().join() === ['+10', '+6', '−16'].sort().join()) { fertig = true; zeichne(); ka.fest(); return { ok: true, text: '10 + 6 − 16 = 0. Es sind 32 m³ geflossen, und trotzdem ist es am Ende genauso viel wie am Anfang (orange Linie).' }; }
          if (x.includes('+16')) return { ok: false, text: 'Das dritte Rechteck hat den Inhalt 4 · 4 = 16. Aber kommt dieses Wasser dazu?' };
          if (x.includes('−4') || x.includes('+2')) return { ok: false, text: 'Mindestens ein Kärtchen ist eine Rate. Gesucht sind Wassermengen: Wie lange läuft es jeweils so?' };
          return { ok: false, text: 'Noch nicht. Rechne jedes der drei Rechtecke einzeln aus.' };
        }, hilfe: 'Die Rechtecke sind 2, 3 und 4 Stunden breit. Beim letzten verschwindet Wasser.',
        loese(setze) { fertig = true; zeichne(); setze(['+10', '+6', '−16']); return '5 · 2 = 10 und 2 · 3 = 6 kommen dazu, 4 · 4 = 16 verschwinden. Zusammen ist die Änderung 0.'; } });
    } },
    { titel: 'Wie viel Wasser ist nach diesen 9 Stunden im Becken?', baue(k) {
      k.text('Du weißt: 10 + 6 − 16 = 0. Schau noch einmal auf den Graphen.');
      const [g] = szene(k, false); passe(g, () => { const s = beckenSystem(g, 9); g.innerHTML = rahmen(s, `${flaechen(BECKEN, 9, s, true)}${stufenBild(BECKEN, s)}${s.vorn}`); });
      auswahl(k, { wahl: ['Gar keins, 0 m³.', '16 m³.', 'Das verrät der Graph nicht.'], ok: 2, texte: ['Die 0 ist die Änderung. Ein volles Becken kann nach 9 Stunden wieder genauso voll sein.', '16 m³ sind bis zur 5. Stunde dazugekommen. Danach wird aber abgepumpt.', 'Genau. Was dir noch fehlt, siehst du im nächsten Schritt.'], hilfe: 'Der Graph sagt dir, was dazukommt und was verschwindet. Reicht das?' });
    } },
  ] },
  { id: 'film', kurz: 'Film und Wissen', art: 'rot', aufgaben: [
    { titel: 'Wie viel ist dazugekommen, und wie viel ist da?', baue(k) {
      k.text('Der Film hält dreimal an und fragt dich etwas. Danach öffnet sich der Wissenskasten.');
      const f = document.createElement('div'), w = document.createElement('div'); k.root.append(f, w);
      k.root.insertAdjacentHTML('beforeend', '<p class="leise" style="margin-top:10px">Platzhalter für den Test: stumm, nach dem Sprechskript zu Video 1. Später steht hier das gesprochene Video.</p>');
      const auf = () => { w.innerHTML = wissen(); wissenBilder(w); };
      if (k.merk.film) auf();
      k.film = film(f, { gesehen: k.merk.film, onEnde() { if (!w.innerHTML) { auf(); w.firstElementChild.classList.add('auf'); } k.merke('film', true); k.fertig('Der Wissenskasten bleibt ab jetzt offen. Du musst beim ersten Lesen nicht alles behalten.', true); } });
      if (k.merk.film) k.fertig('Den Film hast du schon gesehen.', true);
    } },
  ] },
  { id: 'beide', kurz: 'Zwei Graphen', aufgaben: [
    { titel: 'Baue zum oberen Graphen den passenden unteren.', baue(k) {
      k.text('Am Anfang sind 6 m³ im Becken. Ziehe die drei Punkte nach oben oder unten.');
      const d = document.createElement('div'); k.root.append(d); d.className = 'szene'; d.innerHTML = '<div></div><div></div>';
      const [o, u] = d.children, zeiten = [2, 5, 9], ziel = [16, 22, 6]; let y = [6, 6, 6], wahl = 0, falsch = -1, fertig = false;
      const su = () => system({ W: breite(u), H: 290, x: [0, 9], y: [0, 26], xs: [2, 5, 9], ys: [6, 10, 16, 22], xl: 't in h', yl: 'Wassermenge in m³', gy: 2, mr: 30 });
      const zeichne = () => {
        const s = beckenSystem(o, 9); o.innerHTML = rahmen(s, `${flaechen(BECKEN, 9, s, fertig)}${stufenBild(BECKEN, s)}${s.vorn}`);
        const f = su(), pt = [[0, 6], ...zeiten.map((t, i) => [t, y[i]])];
        u.innerHTML = rahmen(f, `${f.vorn}${pt.slice(1).map((q, i) => `<path d="M${f.X(pt[i][0])} ${f.Y(pt[i][1])}L${f.X(q[0])} ${f.Y(q[1])}" stroke="${i === falsch ? 'var(--orange)' : 'var(--green)'}" stroke-width="3.6"/>`).join('')}
          <circle cx="${f.X(0)}" cy="${f.Y(6)}" r="6" fill="var(--tinte)"/>${zeiten.map((t, i) => `<g class="griff hoch" data-g="${i}" tabindex="${fertig ? -1 : 0}" role="slider" aria-label="Wassermenge nach ${t} Stunden" aria-valuenow="${y[i]}" aria-valuemin="0" aria-valuemax="26"><circle cx="${f.X(t)}" cy="${f.Y(y[i])}" r="24" fill="transparent"/><circle class="ring" cx="${f.X(t)}" cy="${f.Y(y[i])}" r="${fertig ? 7 : 13}" fill="${fertig ? 'var(--green)' : '#fff'}" stroke="var(--green)" stroke-width="3"/>${marke(klemme(f.X(t), 30, f.W - 44) + (i === 2 ? 0 : 34), f.Y(y[i]) + (y[i] < 4 ? -26 : i === 2 ? -28 : 20), `${y[i]}`, 'var(--green)')}</g>`).join('')}`);
      };
      passe(d, zeichne); let zieht = null;
      const setze = (i, v) => { v = klemme(Math.round(v), 0, 26); if (v === y[i]) return; y[i] = v; falsch = -1; zeichne(); p.aendern(); };
      u.addEventListener('pointerdown', (e) => { const g = e.target.closest('[data-g]'); if (!g || fertig) return; zieht = Number(g.dataset.g); u.setPointerCapture(e.pointerId); e.preventDefault(); });
      u.addEventListener('pointermove', (e) => { if (zieht == null) return; const r = u.querySelector('svg').getBoundingClientRect(), f = su(), py = (e.clientY - r.top) * f.H / r.height; setze(zieht, 26 * (f.Y(0) - py) / (f.Y(0) - f.Y(26))); });
      for (const n of ['pointerup', 'pointercancel']) u.addEventListener(n, () => { zieht = null; });
      u.addEventListener('keydown', (e) => { const g = e.target.closest('[data-g]'), dd = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!g || !dd || fertig) return; e.preventDefault(); const i = Number(g.dataset.g); setze(i, y[i] + dd); u.querySelector(`[data-g="${i}"]`).focus(); });
      const p = pruefen(k, { bereit: () => y.some((v) => v !== 6), pruefe() {
        const vor = [6, ...y]; falsch = zeiten.findIndex((_, i) => vor[i + 1] - vor[i] !== BECKEN[i].r * (BECKEN[i].b - BECKEN[i].a));
        if (falsch < 0) { fertig = true; zeichne(); return { ok: true, text: 'Passt. Jede Fläche oben ist unten ein Höhenunterschied: +10, +6 und −16.' }; }
        zeichne(); const q = BECKEN[falsch], diff = vor[falsch + 1] - vor[falsch], pro = diff / (q.b - q.a);
        return { ok: false, text: `Schau auf das orange Stück von ${q.a} bis ${q.b} Stunden. Dein Graph ${diff === 0 ? 'bleibt dort gleich' : `${diff > 0 ? 'steigt' : 'fällt'} dort um ${zahl(Math.abs(pro))} m³ pro Stunde`}. Oben steht ${zahl(q.r)}.` };
      }, hilfe: 'Rechne Stück für Stück: Womit startet der Abschnitt, und welche Fläche kommt oben dazu oder geht weg?',
      loese() { y = [...ziel]; falsch = -1; fertig = true; zeichne(); return '6 + 10 = 16, dann 16 + 6 = 22 und 22 − 16 = 6.'; } });
    } },
    { titel: 'Oben springt der Graph nach 5 Stunden. Springt unten auch das Wasser?', baue(k) {
      const d = document.createElement('div'); d.className = 'szene'; d.innerHTML = '<div></div><div></div>'; k.root.append(d);
      passe(d, () => { const s = beckenSystem(d.children[0], 9); d.children[0].innerHTML = rahmen(s, `${stufenBild(BECKEN, s)}${s.vorn}${schieber(s, 5, { farbe: 'var(--orange)', griff: false })}`);
        const f = system({ W: s.W, H: 220, mo: 32, x: [0, 9], y: [0, 26], xs: [2, 5, 9], ys: [6, 16, 22], xl: 't in h', yl: 'Wassermenge in m³', gy: 2, mr: 30 });
        d.children[1].innerHTML = rahmen(f, `<path d="M${f.X(0)} ${f.Y(6)}L${f.X(2)} ${f.Y(16)}L${f.X(5)} ${f.Y(22)}L${f.X(9)} ${f.Y(6)}" fill="none" stroke="var(--green)" stroke-width="3.6"/>${f.vorn}${schieber(f, 5, { farbe: 'var(--orange)', griff: false })}`); });
      auswahl(k, { wahl: ['Ja, von 22 auf 6 m³.', 'Nein, der Graph hat dort nur einen Knick.', 'Nein, die Wassermenge ist dort 0.'], ok: 1, texte: ['Von 22 auf 6 m³ braucht die Pumpe 4 Stunden.', 'Genau. Die Rate kann von einem Moment zum nächsten wechseln, die Wassermenge nicht.', 'Lies unten bei 5 Stunden ab.'], hilfe: 'Verfolge den unteren Graphen von links nach rechts mit dem Finger.' });
    } },
  ] },
  { id: 'papier', kurz: 'Auf Papier', aufgaben: [
    { titel: 'Jetzt du, auf Papier.', baue(k) {
      k.text('Löse Beispiel 1.1 ganz auf Papier, auch b) und c). Trage danach deine Ergebnisse aus a) ein.');
      k.root.insertAdjacentHTML('beforeend', '<p class="leise tipp">Tippe das Bild an, um es zu vergrößern.</p><img class="blatt" src="bild/b11.png" alt="Beispiel 1.1, Regenrückhaltebecken: Anfangs 200 m³, Rate 30 bis 4 h, 10 bis 6 h, minus 40 bis 10 h">');
      const e = document.createElement('div'); e.className = 'eingabe';
      e.innerHTML = [4, 6, 10].map((t) => `<label>nach ${t} h <input id="b11-${t}" inputmode="decimal" autocomplete="off"> m³</label>`).join(''); k.root.append(e);
      const f = [...e.querySelectorAll('input')], wert = () => f.map((x) => Number(x.value.replace(',', '.').replace('−', '-').trim() || NaN)), soll = [320, 340, 180];
      e.addEventListener('input', () => { f.forEach((x) => x.classList.remove('nein', 'gut')); p.aendern(); });
      const loesung = () => { k.root.insertAdjacentHTML('beforeend', `<div class="stapel auf"><p style="margin-top:14px">Vergleiche jetzt auch b) und c) mit der Musterlösung.</p><img class="blatt" src="bild/l11a.png" alt="Musterlösung zu Teil a"><img class="blatt" src="bild/l11b.png" alt="Musterlösung zu Teil b und c">${platz('Video 1.1')}</div>`); };
      const p = pruefen(k, { wort: 'Vergleichen', bereit: () => f.every((x) => x.value.trim()), pruefe() {
        const w = wert(); f.forEach((x, i) => x.classList.add(w[i] === soll[i] ? 'gut' : 'nein'));
        if (w.every((x, i) => x === soll[i])) { loesung(); return { ok: true, text: 'Teil a) stimmt.' }; }
        const text = w.join() === '120,140,-20' ? 'Du hast ausgerechnet, um wie viel sich die Menge ändert. Womit ging es los?' : w[2] === 500 ? 'Im letzten Abschnitt liegt der Graph unterhalb der Achse. Kommt dieses Wasser dazu?' : w.join() === '120,20,160' || w.join() === '120,20,-160' ? 'Das sind die einzelnen Flächen. Gefragt ist, wie viel Wasser jeweils im Becken ist.' : 'Die gelben Felder stimmen noch nicht. Schau noch einmal auf dein Blatt.';
        return { ok: false, text };
      }, hilfe: 'Neuer Bestand = Anfangsbestand + alles, was dazukommt − alles, was verschwindet. Beginne mit 200 + 4 · 30.',
      loese() { f.forEach((x, i) => { x.value = soll[i]; x.className = 'gut'; }); loesung(); return '320, 340 und 180 m³. Den ganzen Weg zeigt die Musterlösung.'; } });
    } },
  ] },
  { id: 'check', kurz: 'Kurzcheck', aufgaben: [
    { titel: 'Wie viele Liter sind am Ende im Tank?', baue(k) {
      k.text('In einem Tank sind 30 Liter. 5 Minuten lang fließen 4 Liter pro Minute hinein. Danach fließen 3 Minuten lang 6 Liter pro Minute heraus.');
      const e = document.createElement('div'); e.className = 'eingabe'; e.innerHTML = '<label>Es sind <input id="tank" inputmode="decimal" autocomplete="off"> Liter.</label>'; k.root.append(e); const x = e.querySelector('input');
      x.addEventListener('input', () => { x.className = ''; p.aendern(); });
      const p = pruefen(k, { bereit: () => x.value.trim(), pruefe() { const w = Number(x.value.replace(',', '.')); x.className = w === 32 ? 'gut' : 'nein'; return w === 32 ? { ok: true, text: '30 + 20 − 18 = 32.' } : { ok: false, text: w === 2 ? 'Um 2 Liter hat sich die Menge geändert. Gefragt ist, wie viel im Tank ist.' : w === 68 ? 'Du hast alles addiert. Was passiert in den letzten 3 Minuten?' : w === 28 ? '4 und 6 sind Raten. Wie lange läuft es jeweils so?' : 'Noch nicht. Rechne erst aus, wie viel dazukommt und wie viel verschwindet.' }; },
        hilfe: 'Es kommen 5 · 4 Liter dazu und 3 · 6 Liter verschwinden.', loese() { x.value = 32; x.className = 'gut'; return '30 + 5 · 4 − 3 · 6 = 30 + 20 − 18 = 32.'; } });
    } },
    { titel: 'Welcher Bestand gehört zu dieser Rate?', baue(k) {
      const [g] = szene(k, false), R = [{ a: 0, b: 3, r: 2 }, { a: 3, b: 5, r: 0 }, { a: 5, b: 7, r: -3 }];
      const kl = (W, H, y, ys, yl) => system({ W, H, x: [0, 7], y, xs: [3, 5, 7], ys, xl: '', yl, ml: 30, mr: 16 });
      passe(g, () => { const s = system({ W: breite(g), H: 220, x: [0, 7], y: [-4, 3], xs: [3, 5, 7], ys: [-3, 2], xl: 't', yl: 'Änderungsrate', mr: 24, mu: 16 }); g.innerHTML = rahmen(s, `<g stroke="var(--tinte)" stroke-width="3.2">${R.map((q) => `<path d="M${s.X(q.a)} ${s.Y(q.r)}H${s.X(q.b)}"/>`).join('')}</g>${s.vorn}`); });
      const f = kl(220, 170, [0, 15], [], 'Bestand'), linie = (p) => rahmen(f, `<path d="${p.map(([x, y], i) => `${i ? 'L' : 'M'}${f.X(x)} ${f.Y(y)}`).join('')}" fill="none" stroke="var(--green)" stroke-width="4" stroke-linejoin="round"/>${f.vorn}`);
      const h = kl(220, 170, [-4, 11], [], 'Bestand'), stufen = rahmen(h, `<g stroke="var(--green)" stroke-width="4">${R.map((q) => `<path d="M${h.X(q.a)} ${h.Y(q.r * 1.3 + 3)}H${h.X(q.b)}"/>`).join('')}</g>${h.vorn}`);
      auswahl(k, { quer: true, wahl: [linie([[0, 2], [3, 8], [5, 8], [7, 14]]), stufen, linie([[0, 2], [3, 8], [5, 8], [7, 2]])], ok: 2, texte: ['In den letzten 2 Stunden ist die Rate −3. Steigt der Bestand dann?', 'Dieser Graph sieht aus wie die Rate selbst. Bei der Rate 2 bleibt ein Bestand aber nicht stehen.', 'Genau: erst steigt der Bestand, bei der Rate 0 bleibt er gleich, dann fällt er.'], hilfe: 'Rate positiv: Der Bestand steigt. Rate 0: Er bleibt gleich. Rate negativ: Er fällt.' });
    } },
    { titel: 'Zurück zum Stausee: Wann ist am meisten Wasser im See?', art: 'orange', baue(k) {
      const v = k.merk.vermutung; k.text(v == null ? 'Ziehe die Linie an die richtige Stelle.' : `Am Anfang hast du ${uhr(v)} vermutet. Bleibst du dabei?`);
      const a = seeAufgabe(k, { start: v ?? 2, unten: true }), farben = (s) => seeFlaeche(0, 14, s, 'var(--blau)') + seeFlaeche(14, 24, s, 'url(#weg-muster)');
      pruefen(k, { pruefe() { const t = a.t(); if (Math.abs(t - 14) <= .5) { a.fest(14, farben); return { ok: true, text: `14 Uhr.${v != null ? Math.abs(v - 14) <= .5 ? ' Deine Vermutung vom Anfang war richtig, und jetzt weißt du auch, warum.' : ` Am Anfang hattest du ${uhr(v)} vermutet.` : ''}` }; }
        return { ok: false, text: t < 7 ? `Kommt nach ${uhr(t)} noch Wasser dazu?` : t < 13.5 ? `Um ${uhr(t)} ist die Rate ${zahl(Math.round(seeRate(t) * 10) / 10)}. Kommt danach noch Wasser dazu?` : `Zwischen 14 Uhr und ${uhr(t)} liegt der Graph unterhalb der Achse. Was passiert in dieser Zeit mit dem Wasser?` }; },
      hilfe: 'Verfolge die Fläche von links nach rechts: Solange der Graph oberhalb der Achse liegt, kommt Wasser dazu.',
      loese() { a.fest(14, farben); return '14 Uhr. Bis dahin liegt der Graph oberhalb der Achse, es kommt also immer noch Wasser dazu. Danach verschwindet welches.'; } });
    } },
    { titel: 'Woran erkennst du das am Graphen der Rate?', art: 'orange', baue(k) {
      k.text('Schreib es in einem Satz auf, so wie du es jemandem erklären würdest, der gefehlt hat.');
      const t = document.createElement('textarea'); t.id = 'satz'; t.value = k.merk.satz || ''; t.setAttribute('aria-label', 'Dein Satz'); k.root.append(t);
      t.addEventListener('input', () => { k.merke('satz', t.value); p.aendern(); });
      const p = pruefen(k, { wort: 'Vergleichen', bereit: () => t.value.trim().length > 14, pruefe: () => ({ ok: true, text: 'Zum Vergleich: Am meisten ist da, wenn der Graph der Rate von oberhalb nach unterhalb der Achse wechselt. Vorher kommt etwas dazu, danach verschwindet etwas. Es ist nicht die Stelle, an der die Rate am größten ist.' }), hilfe: '', loese: () => '' });
    } },
  ] },
];

/* ---------- Wissen ---------- */
const platz = (t) => `<div class="platz"><svg viewBox="0 0 34 24" aria-hidden="true"><rect width="34" height="24" rx="6" fill="var(--orange)"/><path d="M13 6l10 6l-10 6Z" fill="#fff"/></svg><span><b>${t}</b> kommt hierher, sobald es aufgenommen ist.</span></div>`;
const wissen = () => `<div class="wissen"><h3>Wissen: Änderungsrate und Bestand</h3>
  <div class="spalten"><div><h4>Änderungsrate und Bestand</h4><p>Der <b>Bestand</b> <em>F(x)</em> gibt an, wie viel von einer Größe vorhanden ist, zum Beispiel in m³. Die <b>Änderungsrate</b> <em>f(x)</em> gibt an, wie schnell er sich ändert, zum Beispiel in m³/h.</p>
  <h4>Was die Fläche damit zu tun hat</h4><p>Der <b>orientierte Flächeninhalt</b> zwischen dem Graphen der Änderungsrate und der <em>x</em>-Achse gibt an, um wie viel sich der Bestand ändert.</p><p>Fläche <b>oberhalb</b> der Achse: positiv, der Bestand nimmt zu.<br>Fläche <b>unterhalb</b> der Achse: negativ, der Bestand nimmt ab.</p><p><b>Einheit:</b> m³/h · h = m³</p></div>
  <div class="bild2"></div></div>
  <h4>So berechnest du den neuen Bestand</h4>
  <div class="formel">${breitGenug() ? '<span>neuer Bestand</span><span>=</span><span>Anfangsbestand</span><span>+</span><span>alles, was dazukommt</span><span>−</span><span>alles, was verschwindet</span><em>F(b)</em><span>=</span><em>F(a)</em><span>+</span><em>A₁ + A₂</em><span>−</span><em>A₃</em>'
    : '<span></span><span>neuer Bestand</span><em>F(b)</em><span>=</span><span>Anfangsbestand</span><em>F(a)</em><span>+</span><span>alles, was dazukommt</span><em>A₁ + A₂</em><span>−</span><span>alles, was verschwindet</span><em>A₃</em>'}</div>
  <p>Laufen Zufluss und Abfluss gleichzeitig, so zählt ihr Unterschied.</p>
  <p><b>Achtung:</b> Der Graph der Änderungsrate verrät nur die Änderung. Den Anfangsbestand muss man zusätzlich kennen.</p></div>`;
const breitGenug = () => matchMedia('(min-width: 640px)').matches;
function wissenBilder(w) {
  const b = w.querySelector('.bild2'), st = [{ a: 0, b: 2, r: 1.5 }, { a: 2, b: 3, r: .75 }, { a: 3, b: 5, r: -1 }];
  const s = system({ W: 340, H: 180, x: [0, 5], y: [-1.5, 2], xs: [[0, 'a'], [5, '']], ys: [], xl: 'x', yl: 'Änderungsrate f', ml: 40, mu: 10, gx: 9, gy: 9 }), f = system({ W: 340, H: 200, x: [0, 5], y: [0, 3.8], xs: [[0, 'a'], [5, 'b']], ys: [], xl: 'x', yl: 'Bestand F', ml: 40, gx: 9, gy: 9 });
  const P = [[0, .6], [2, 2.6], [3, 2.975], [5, 1.64]].map(([x, y]) => `${f.X(x)} ${f.Y(y)}`);
  b.innerHTML = rahmen(s, `${flaechen(st, 5, s)}${stufenBild(st, s)}${s.vorn}${marke(s.X(1), s.Y(.75), '+A₁')}<text x="${s.X(2.5)}" y="${s.Y(.375) + 5}" text-anchor="middle" font-size="14" font-weight="600" fill="var(--blau)">+A₂</text>${marke(s.X(4), s.Y(-.5), '−A₃')}`)
    + rahmen(f, `<path d="M${P.join('L')}" fill="none" stroke="var(--green)" stroke-width="3.6"/><path d="M${f.X(0)} ${f.Y(.6)}H${f.X(2)}V${f.Y(2.6)}" fill="none" stroke="var(--blau)" stroke-width="1.8" stroke-dasharray="4 4"/>${f.vorn}<text x="${f.X(2) + 7}" y="${f.Y(1.4)}" font-size="15" font-weight="600" fill="var(--blau)">+A₁</text><circle cx="${f.X(0)}" cy="${f.Y(.6)}" r="5" fill="var(--green)"/><circle cx="${f.X(5)}" cy="${f.Y(1.64)}" r="5" fill="var(--green)"/><text x="${f.X(0) - 6}" y="${f.Y(.6) + 5}" text-anchor="end" font-size="14">F(a)</text><text x="${f.X(5) - 8}" y="${f.Y(1.64) + 20}" text-anchor="end" font-size="14">F(b)</text>`);
}
