// Zu Beginn: Leitfrage der Serie (Seite 1) und Video 0 (Seite 2)
'use strict';
{
// Platzhalter nach dem Sprechskript zu Video 0. Die Antwort auf die orange Frage wird bewusst nicht ausgesprochen.
const VIDEO0 = {
  dauer: 84,
  texte: [
    [0, 'Wir wissen in jedem Augenblick, wie schnell sich etwas ändert. Wissen wir dann alles?'],
    [6, 'Stell dir zwei Kanäle vor, A und B. Beide gewinnen gerade 38 neue Follower pro Tag dazu.'],
    [12, 'Kanal A hat 120 Follower, Kanal B hat 2 Millionen. Und beide wachsen genau gleich schnell.'],
    [19, 'Was hätte man dir noch sagen müssen?'],
    [24, 'Von der Zahl zur Änderung, das können wir schon: durch Ableiten.'],
    [30, 'Jetzt wollen wir in die andere Richtung. Wir kennen die Änderung und möchten wissen, wie viele es sind.'],
    [37, 'Ein Kanal hat heute 500 Follower. Heute kommen 38 dazu, morgen 25, und übermorgen gehen 10 wieder weg.'],
    [45, '500 plus 38 plus 25 minus 10, das sind 553. Das war nicht schwer.'],
    [51, 'Und jetzt ein Stausee. Ein Messgerät zeigt, wie schnell das Wasser hineinläuft: 340 Kubikmeter pro Stunde.'],
    [58, 'Aber schau genau hin. Die Anzeige bleibt nicht stehen. Es regnet, und der Zufluss ändert sich in jedem Augenblick.'],
    [66, 'Wie viel Wasser kommt dann in einer Stunde dazu?'],
    [70, 'Am Ende dieser Serie kannst du selbst beurteilen, wie gut deine Idee war.'],
    [76, 'Genau darum geht es in dieser Einheit: Wie kommen wir von der Änderung zu dem, was wirklich da ist?'],
  ],
  halte: [
    { t: 12, frage: 'Welcher von beiden ist der größere Kanal?', wahl: ['Kanal A', 'Kanal B'] },
    { t: 45, frage: 'Wie viele Follower sind es dann?', wahl: ['53', '553', '573'], ok: 1 },
    { t: 70, frage: 'Mit welcher Zahl sollen wir denn da rechnen? Schreib deine Idee kurz auf.', eingabe: true },
  ],
};
const kopf = (x, y, r, f) => `<g fill="${f}"><circle cx="${x}" cy="${y}" r="${r}"/><path d="M${x - r * 1.7} ${y + r * 3.1}a${r * 1.7} ${r * 1.8} 0 0 1 ${r * 3.4} 0Z"/></g>`;
const schild = (x, y, t, { f = '#fff', g = '#26312c', b = 190, gr = 26, rand = 'none' } = {}) => `<g><rect x="${x - b / 2}" y="${y - 26}" width="${b}" height="52" rx="10" fill="${g}" stroke="${rand}" stroke-width="3"/><text x="${x}" y="${y + gr * .35}" text-anchor="middle" font-size="${gr}" font-weight="600" fill="${f}">${t}</text></g>`;
const zaehler = (x, y, t, offen) => schild(x, y, offen ? t : '?', { f: offen ? 'var(--green)' : '#6d7b74', g: '#fff', rand: offen ? 'var(--green)' : '#b9c9c1', b: 210, gr: 28 });
function videoBild0(t) {
  let b = '';
  if (t < 6) b = `<text x="320" y="180" text-anchor="middle" font-size="30" font-weight="600" fill="var(--orange)">Wie schnell?</text><path d="M320 205V255M306 242l14 14l14 -14" stroke="var(--muted)" stroke-width="4" fill="none"/><text x="320" y="306" text-anchor="middle" font-size="30" font-weight="600" fill="var(--orange)">Wie viel?</text>`;
  else if (t < 24) b = [['Kanal A', 170, '120'], ['Kanal B', 470, '2 000 000']].map(([n, x, w]) => `<text x="${x}" y="70" text-anchor="middle" font-size="24" font-weight="600" fill="var(--ink)">${n}</text>${kopf(x, 122, 20, '#6c7772')}${schild(x, 238, '+38 pro Tag')}<text x="${x}" y="304" text-anchor="middle" font-size="17" fill="var(--muted)">Follower</text>${zaehler(x, 342, w, t >= 12)}`).join('') + '<path d="M320 60V370" stroke="var(--linie)" stroke-width="2"/>';
  else if (t < 37) { const r = t >= 30; b = `${schild(160, 170, 'Änderung', { b: 210 })}${schild(480, 170, 'Zahl', { b: 210, f: 'var(--green)', g: '#fff', rand: 'var(--green)' })}<text x="160" y="226" text-anchor="middle" font-size="17" fill="var(--muted)">neue Follower pro Tag</text><text x="480" y="226" text-anchor="middle" font-size="17" fill="var(--muted)">Zahl der Follower</text>
    <path d="${r ? 'M280 290H360M346 276l14 14l-14 14' : 'M360 290H280M294 276l-14 14l14 14'}" stroke="var(--orange)" stroke-width="5" fill="none" stroke-linecap="round"/><text x="320" y="340" text-anchor="middle" font-size="24" font-weight="600" fill="var(--orange)">${r ? '?' : 'Ableiten'}</text>`; }
  else if (t < 51) { const n = t < 45 ? 500 : Math.round(500 + 38 * sanft(t, 45, 46) + 25 * sanft(t, 46, 47) - 10 * sanft(t, 47, 48)); b = `${kopf(320, 90, 26, '#6c7772')}${zaehler(320, 220, String(n), true)}${['+38', '+25', '−10'].map((w, i) => `<g opacity="${sanft(t, 38.5 + 1.6 * i, 39 + 1.6 * i)}">${schild(180 + 140 * i, 310, w, { b: 110 })}<text x="${180 + 140 * i}" y="362" text-anchor="middle" font-size="17" fill="var(--muted)">${['heute', 'morgen', 'übermorgen'][i]}</text></g>`).join('')}`; }
  else { const n = t < 58 ? 340 : Math.round(340 + (t - 58) * 2.3 + 3 * Math.sin(t * 1.7)); b = `<rect width="640" height="420" fill="#eaf1f6"/><path d="M0 130H150C190 130 200 170 205 250H640V420H0Z" fill="#8d9691"/><path d="M0 112H140C196 112 214 150 218 268H176C172 180 160 150 130 144H0Z" fill="#7fa3d8"/><path d="M176 262H600V330C600 372 560 384 520 384H260C210 384 176 350 176 300Z" fill="#8fb0e0"/><path d="M600 220H640V420H590C604 380 606 300 600 220Z" fill="#4d5652"/>
    ${t >= 58 ? `<g stroke="#6f8fb5" stroke-width="2.5" stroke-linecap="round">${Array.from({ length: 34 }, (_, i) => { const x = (i * 83) % 640, y = (i * 47 + t * 160) % 210; return `<path d="M${x} ${y}l-5 16"/>`; }).join('')}</g>` : ''}${schild(330, 160, `${n} m³/h`, { b: 170 })}${zaehler(400, 320, '', false)}<text x="520" y="329" text-anchor="middle" font-size="24" font-weight="600" fill="#26312c">m³</text>`; }
  return `<svg viewBox="0 0 640 420">${b}</svg>`;
}

TEILE.push({
  id: 'start', nr: '0', titel: 'Zu Beginn', unter: 'Wie findet man seinen Weg, ohne hinauszusehen?', schluessel: 'serie10-start-v1',
  schluss: { titel: 'Los geht es mit Abschnitt 1.', text: '<p>Die Leitfrage beantwortest du am Ende der Serie selbst.</p>', knoepfe: [['1', 'Zu Abschnitt 1']] },
  schritte: [
    { id: 'leit', kurz: 'Leitfrage', art: 'orange', aufgaben: [
      { titel: '', neu: 'Neugier. Kein Text dazu, keine Vermutung abfragen, nichts verraten.', baue(k) {
        k.root.innerHTML = `<div class="zweier klein"><figure><img src="bild/tunnel.jpg" alt="Ein Auto fährt in einen Tunnel, der Satellit erreicht es nicht mehr."><figcaption>Der Satellit ist weg. Wo bist du jetzt?</figcaption></figure><figure><img src="bild/uboot.jpg" alt="Ein U-Boot tief unter Wasser."><figcaption>Kein Fenster, kein GPS. Wo ist das Boot?</figcaption></figure></div><p class="gross">Wie findet man seinen Weg, ohne hinauszusehen?</p>`;
        k.fertig('');
      } },
    ] },
    { id: 'video0', kurz: 'Worum es geht', art: 'orange', aufgaben: [
      { titel: 'Wir wissen in jedem Augenblick, wie schnell sich etwas ändert. Wissen wir dann alles?', neu: 'Die Richtung der ganzen Einheit: von der Änderung zu dem, was da ist. Die Antwort bleibt offen.', baue(k) {
        k.text('Änderungsraten bestimmen und Funktionen ableiten können wir schon. Das Video hält dreimal an und stellt dir eine Frage.');
        const f = document.createElement('div'), w = document.createElement('div'); k.root.append(f, w);
        f.insertAdjacentHTML('afterend', '<p class="leise" style="margin-top:10px">Platzhalter für den Test: stumm, nach dem Sprechskript zu Video 0. Später steht hier das gesprochene Video.</p>');
        const auf = () => { w.innerHTML = `${k.merk.idee ? '<p class="idee"></p>' : ''}${blatt('kasten0', 'Worum es in dieser Einheit geht: Man sieht den Zufluss in einen Stausee, 340 Kubikmeter pro Stunde, und möchte die Wassermenge im See wissen. Man sieht 38 neue Follower pro Tag und möchte die Zahl der Follower wissen.')}`; if (k.merk.idee) w.firstChild.textContent = `Deine Idee: ${k.merk.idee}`; };
        if (k.merk.video) auf();
        k.film = film(f, VIDEO0, videoBild0, { gesehen: k.merk.video, merke: (x) => k.merke('idee', x), onEnde() { auf(); k.merke('video', true); k.fertig('Ob diese Frage mit Ja oder Nein zu beantworten ist, findest du in Abschnitt 1 heraus.'); } });
        if (k.merk.video) k.fertig('');
      } },
    ] },
  ],
});
}
