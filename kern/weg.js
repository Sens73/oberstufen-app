// Sammelt die Blöcke eines Rechenwegs; kern/darstellung.js zeigt sie an.
import { math } from './mathml.js';

export class Weg {
  constructor() { this.bloecke = []; this.nr = 0; }
  schritt(text) { this.nr++; this.bloecke.push({ art: 'schritt', text: `${this.nr}. ${text}` }); }
  text(html) { this.bloecke.push({ art: 'text', html }); }
  hinweis(html) { this.bloecke.push({ art: 'hinweis', html }); }
  lehr(html) { this.bloecke.push({ art: 'lehr', html }); }
  formel(mathml) { this.bloecke.push({ art: 'formel', html: math(mathml, true) }); }
  gleichungen(zeilen, pfeil = null) { this.bloecke.push({ art: 'gleichungen', zeilen, ...(pfeil ? { pfeil } : {}) }); }
  ergebnis(html) { this.bloecke.push({ art: 'ergebnis', html }); }
}
