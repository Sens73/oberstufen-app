// Zu Beginn: Leitfrage der Serie (Seite 1) und Video 0 (Seite 2)
'use strict';
{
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
        k.text('Änderungsraten bestimmen und Funktionen ableiten können wir schon. Jetzt geht es in die andere Richtung.');
        k.root.innerHTML = `${platz('Video 0')}${blatt('kasten0', 'Worum es in dieser Einheit geht: Man sieht den Zufluss in einen Stausee, 340 Kubikmeter pro Stunde, und möchte die Wassermenge im See wissen. Man sieht 38 neue Follower pro Tag und möchte die Zahl der Follower wissen.')}`;
        k.fertig('');
      } },
    ] },
  ],
});
}
