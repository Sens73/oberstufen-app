// Trainingsaufgaben mit immer neuen Zahlen und Sofortprüfung (ab Serie 9 EA).
// Ein Training gehört zu einer Aufgabe der Serie (Marke in der TeX: „% app: training=…“) und erzeugt
// beliebig viele gleichartige Aufgaben. Neue Trainings für spätere Serien: Eintrag in TRAININGS mit
//   titel, erzeuge() → { frage (HTML), eingabe: 'janein' | 'vektor' | 'grad', pruefe(antwort) → { ok, text }, loesung (HTML) }
// ok: true (richtig) | 'fast' (Rundung, Einheit …) | false. Texte per du (wie die ganze App).
import { Bruch, lies } from '../../kern/bruch.js';
import { math, row, mi, mo, mn, zahl, spalte, pfeil, punkt } from '../../kern/mathml.js';
import { wurzel, wurzelML } from '../../kern/wurzel.js';
import * as W from '../../kern/winkel.js';

const B = (x) => new Bruch(BigInt(x));
const zuf = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const ohneNull = (lo, hi) => { let x; do x = zuf(lo, hi); while (!x); return x; };
// Zufallsvektor mit kleinen ganzen Koordinaten, höchstens eine Null
const zufVek = (m = 6) => { let v; do v = [zuf(-m, m), zuf(-m, m), zuf(-m, m)].map(B); while (v.filter((x) => x.null).length > 1); return v; };
const klein = (v, m) => v.every((x) => Math.abs(x.zahl()) <= m);
const kollinear = (a, b) => W.istNull(W.kreuz(a, b));
const M = (x) => math(x);

// a⃗ · b⃗ = a₁·b₁ + a₂·b₂ + a₃·b₃ = …
export const skalarML = (a, b, na = 'a', nb = 'b') => row(pfeil(na, null, na.length > 1), mo('·'), pfeil(nb, null, nb.length > 1), mo('='),
  ...a.flatMap((x, i) => [i ? mo('+') : '', zahl(x, true), mo('·'), zahl(b[i], true)]), mo('='), zahl(W.skalar(a, b)));
const betragML = (v, n) => { const w = W.betrag(v); return row(mo('|'), pfeil(n, null, n.length > 1), mo('|'), mo('='), `<msqrt>${zahl(W.quadrat(v))}</msqrt>`, w.rational || w.radikand !== W.quadrat(v).z ? row(mo('='), wurzelML(w)) : ''); };
// cos(α) = s / (√q₁ · √q₂) ≈ c  ⇒  α = cos⁻¹(c) ≈ …° (Schreibweise wie Notationskatalog EA)
function kosinusML(a, b, na, nb, sym = 'α', betragOben = false) {
  const s = W.skalar(a, b), oben = betragOben ? row(mo('|'), zahl(s), mo('|')) : zahl(s);
  const unten = row(wurzelML(W.betrag(a)), mo('·'), wurzelML(W.betrag(b)));
  const c = (betragOben ? Math.abs : (x) => x)(W.kosinus(a, b).zahl);
  const w = betragOben ? W.schnittwinkelGrad(a, b) : W.winkelGrad(a, b);
  const cz = mn(c.toFixed(4).replace('.', ',').replace('-', '−'));
  return row(mi('cos'), mo('('), mi(sym), mo(')'), mo('='), `<mfrac>${oben}${unten}</mfrac>`, mo('≈'), cz,
    mo('⇒'), mi(sym), mo('='), '<msup><mi>cos</mi><mrow><mo>−</mo><mn>1</mn></mrow></msup>', mo('('), cz, mo(')'), mo('≈'), mn(W.grad(w).slice(0, -1)), mo('°'));
}
const zahlLesen = (t) => { const s = String(t).trim().replace(/°/g, '').replace(/−/g, '-').replace(',', '.'); if (!/^-?\d+(\.\d+)?$/.test(s)) return null; return Number(s); };

// Rückmeldung zu einer Winkeleingabe (Grad, eine Nachkommastelle)
function winkelPruefen(x, soll, { schnitt = false } = {}) {
  if (x === null) return { ok: false, text: 'Bitte eine Zahl eingeben, z. B. 63,6.' };
  if (Math.abs(x - soll) <= 0.15) return { ok: true, text: 'Richtig.' };
  if (Math.abs(x - soll * Math.PI / 180) < 0.01) return { ok: 'fast', text: 'Das ist der Winkel im Bogenmaß. Stell den Taschenrechner auf Grad (DEG) um.' };
  if (Math.abs(x - (180 - soll)) <= 0.15 && Math.abs(soll - 90) > 0.2) return schnitt
    ? { ok: 'fast', text: 'Das ist der Winkel zwischen den Richtungsvektoren. Der Schnittwinkel zweier Geraden ist aber höchstens 90°: Setz Betragsstriche um das Skalarprodukt (oder rechne 180° minus dein Ergebnis).' }
    : { ok: false, text: 'Das ist 180° minus der gesuchte Winkel. Prüf das Vorzeichen des Skalarprodukts.' };
  if (Math.abs(x - soll) < 1) return { ok: 'fast', text: 'Fast. Runde erst am Ende, auf eine Nachkommastelle.' };
  if (schnitt && x > 90) return { ok: false, text: 'Ein Schnittwinkel ist höchstens 90°.' };
  return { ok: false, text: 'Noch nicht. Rechne Skalarprodukt und Beträge noch einmal nach.' };
}

export const TRAININGS = {
  'orthogonal-pruefen': {
    titel: 'Orthogonalität prüfen',
    erzeuge() {
      const a = zufVek(5), ja = Math.random() < 0.5;
      let b;
      if (ja) { do b = W.kuerzen(W.kreuz(a, zufVek(3))); while (W.istNull(b) || !klein(b, 9)); if (Math.random() < 0.5) b = b.map((x) => x.neg()); }
      else do b = zufVek(5); while (W.skalar(a, b).null || kollinear(a, b));
      const s = W.skalar(a, b);
      return {
        frage: `Prüfe, ob ${M(row(pfeil('a'), mo('='), spalte(a)))} und ${M(row(pfeil('b'), mo('='), spalte(b)))} orthogonal zueinander sind.`,
        eingabe: 'janein', knoepfe: ['orthogonal', 'nicht orthogonal'],
        pruefe: (antwort) => ((antwort === 0) === ja
          ? { ok: true, text: `Richtig: ${M(row(skalarML(a, b), mo(ja ? '' : '≠'), ja ? '' : mn('0')))}${ja ? ', also orthogonal.' : ', also nicht orthogonal.'}` }
          : { ok: false, text: `Noch einmal nachrechnen: ${M(skalarML(a, b))}. ${s.null ? 'Das Skalarprodukt ist 0.' : 'Orthogonal sind die Vektoren genau dann, wenn das Skalarprodukt 0 ist.'}` }),
        loesung: `${M(skalarML(a, b))}, also ${ja ? '' : 'nicht '}orthogonal.`,
      };
    },
  },
  normalenvektor: {
    titel: 'Normalenvektor bestimmen',
    erzeuge() {
      let a, b, n;
      do { a = zufVek(4); b = zufVek(4); n = W.normalenvektor(a, b); } while (!n || !klein(n, 12));
      return {
        frage: `Bestimme einen Vektor ${M(row(pfeil('n'), mo('≠'), pfeil('0')))}, der zu ${M(row(pfeil('a'), mo('='), spalte(a)))} und ${M(row(pfeil('b'), mo('='), spalte(b)))} orthogonal ist.`,
        eingabe: 'vektor', name: 'n',
        pruefe(v) {
          if (W.istNull(v)) return { ok: false, text: 'Der Nullvektor ist zu allem orthogonal, zählt hier aber nicht. Gesucht ist ein Vektor ungleich dem Nullvektor.' };
          const sa = W.skalar(v, a), sb = W.skalar(v, b);
          if (sa.null && sb.null) return { ok: true, text: `Richtig: ${M(row(skalarML(v, a, 'n', 'a')))} und ${M(row(skalarML(v, b, 'n', 'b')))}.` };
          const falsch = [!sa.null && M(skalarML(v, a, 'n', 'a')), !sb.null && M(skalarML(v, b, 'n', 'b'))].filter(Boolean);
          return { ok: false, text: `Noch nicht: ${falsch.join(' und ')}. Beide Skalarprodukte müssen 0 sein.` };
        },
        loesung: `${M(row(pfeil('n'), mo('='), mi('t'), mo('·'), spalte(n)))} mit ${M(row(mi('t'), mo('∈'), mi('ℝ'), mo('∖'), mo('{'), mn('0'), mo('}')))}, zum Beispiel ${M(row(pfeil('n'), mo('='), spalte(n)))}.`,
      };
    },
  },
  'winkel-vektoren': {
    titel: 'Winkel zwischen Vektoren',
    erzeuge() {
      let a, b;
      do { a = zufVek(5); b = zufVek(5); } while (kollinear(a, b) || W.skalar(a, b).null);
      const soll = W.winkelGrad(a, b);
      return {
        frage: `Berechne den Winkel ${M(mi('α'))} zwischen ${M(row(pfeil('a'), mo('='), spalte(a)))} und ${M(row(pfeil('b'), mo('='), spalte(b)))}.`,
        eingabe: 'grad', name: 'α',
        pruefe: (t) => winkelPruefen(zahlLesen(t), soll),
        loesung: `${M(skalarML(a, b))}; ${M(betragML(a, 'a'))}; ${M(betragML(b, 'b'))};<br>${M(kosinusML(a, b, 'a', 'b'))}`,
      };
    },
  },
  'schnittwinkel-geraden': {
    titel: 'Schnittwinkel zweier Geraden',
    erzeuge() {
      let u, v;
      do { u = zufVek(4); v = zufVek(4); } while (kollinear(u, v) || W.skalar(u, v).null || Math.abs(W.schnittwinkelGrad(u, v) - 90) < 3);
      const S = zufVek(5);
      const A = S.map((x, i) => x.plus(u[i].mal(ohneNull(-2, 2)))), P = S.map((x, i) => x.plus(v[i].mal(ohneNull(-2, 2))));
      const soll = W.schnittwinkelGrad(u, v);
      const gerade = (n, p, st, r) => row(mi(n), mo(':'), pfeil('x'), mo('='), spalte(st), mo('+'), mi(p), mo('·'), spalte(r));
      return {
        frage: `Die Geraden ${M(gerade('g', 'r', A, u))} und ${M(gerade('h', 's', P, v))} schneiden sich. Berechne ihren Schnittwinkel ${M(mi('γ'))}.`,
        eingabe: 'grad', name: 'γ',
        pruefe: (t) => winkelPruefen(zahlLesen(t), soll, { schnitt: true }),
        loesung: `Richtungsvektoren ${M(pfeil('u'))} und ${M(pfeil('v'))}: ${M(skalarML(u, v, 'u', 'v'))};<br>${M(kosinusML(u, v, 'u', 'v', 'γ', true))}`,
      };
    },
  },
};

// ---------- Oberfläche ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const zustand = new Map(); // Schlüssel (Schritt|Training) → { aufgabe, rueck, loesung, folge, richtig }
const ZAEHLER = 'oberstufen-training';
const zaehler = () => { try { return JSON.parse(localStorage.getItem(ZAEHLER) || '{}'); } catch { return {}; } };
function zaehlen(art, ok) { const z = zaehler(); z[art] = z[art] || { richtig: 0, versuche: 0 }; z[art].versuche++; if (ok === true) z[art].richtig++; try { localStorage.setItem(ZAEHLER, JSON.stringify(z)); } catch { /* privat */ } }

function holen(key, art) {
  if (!zustand.has(key)) zustand.set(key, { aufgabe: TRAININGS[art].erzeuge(), rueck: null, loesung: false, folge: 0, geloest: false });
  return zustand.get(key);
}

export function trainingHTML(schritt, art) {
  const T = TRAININGS[art];
  if (!T) return '';
  const key = `${schritt}|${art}`, z = holen(key, art), a = z.aufgabe;
  const gesperrt = z.geloest ? 'disabled' : '';
  let eingabe = '';
  if (a.eingabe === 'janein') eingabe = a.knoepfe.map((t, i) => `<button class="m-knopf hell" data-t-wahl="${i}" ${gesperrt}>${esc(t)}</button>`).join('');
  if (a.eingabe === 'vektor') eingabe = `${M(row(pfeil(a.name), mo('=')))}<span class="t-vektor">${[0, 1, 2].map((i) => `<input data-t-feld="${i}" inputmode="text" autocomplete="off" aria-label="${i + 1}. Koordinate" ${gesperrt}>`).join('')}</span><button class="m-knopf gruen" data-t-pruefen ${gesperrt}>Prüfen</button>`;
  if (a.eingabe === 'grad') eingabe = `${M(row(mi(a.name), mo('≈')))}<input class="t-zahl" data-t-feld="0" inputmode="decimal" autocomplete="off" aria-label="Winkel in Grad" ${gesperrt}><span>°</span><button class="m-knopf gruen" data-t-pruefen ${gesperrt}>Prüfen</button>`;
  const r = z.rueck;
  const z0 = zaehler()[art];
  return `<div class="t-karte" data-training="${esc(key)}">
    <p class="t-kopf"><b>Training: ${esc(T.titel)}</b><span>${z.folge >= 2 ? `${z.folge} richtig in Folge` : 'immer neue Zahlen'}${z0 ? ` · insgesamt ${z0.richtig} richtig` : ''}</span></p>
    <p class="t-frage">${a.frage}</p>
    <div class="t-eingabe">${eingabe}</div>
    ${r ? `<p class="t-rueck ${r.ok === true ? 'ja' : r.ok === 'fast' ? 'fast' : 'nein'}">${r.ok === true ? '✓ ' : ''}${r.text}</p>` : ''}
    ${z.loesung ? `<p class="t-loesung"><b>Lösung:</b> ${a.loesung}</p>` : ''}
    <div class="t-knoepfe">
      ${!z.loesung && r && r.ok !== true ? '<button class="m-knopf hell" data-t-loesung>Lösung zeigen</button>' : ''}
      <button class="m-knopf ${z.geloest || z.loesung ? 'gruen' : 'hell'}" data-t-neu>Neue Zahlen</button>
    </div>
  </div>`;
}

function antwort(karte, z) {
  const a = z.aufgabe;
  if (a.eingabe === 'vektor') {
    const v = [];
    for (const f of karte.querySelectorAll('[data-t-feld]')) {
      try { v.push(lies(f.value)); f.classList.remove('falsch'); } catch { f.classList.add('falsch'); return { ok: false, text: 'Bitte in jedes Feld eine Zahl eintragen (z. B. −3 oder 1/2).' }; }
    }
    return a.pruefe(v);
  }
  return a.pruefe(karte.querySelector('[data-t-feld]').value);
}

const angebunden = new WeakSet(); // panel wird beim Werkzeugwechsel ersetzt (cloneNode kopiert data-*)
export function anbinden(panel) {
  if (angebunden.has(panel)) return;
  angebunden.add(panel);
  const neuZeichnen = (karte, fokus) => {
    const key = karte.dataset.training, [schritt, art] = key.split('|');
    const werte = [...karte.querySelectorAll('[data-t-feld]')].map((f) => f.value);
    karte.outerHTML = trainingHTML(schritt, art);
    const neu = panel.querySelector(`[data-training="${CSS.escape(key)}"]`);
    if (!zustand.get(key).geloest && !fokus) neu.querySelectorAll('[data-t-feld]').forEach((f, i) => { f.value = werte[i] ?? ''; });
    if (fokus) neu.querySelector('[data-t-feld]')?.focus();
  };
  const handeln = (karte, wahl) => {
    const key = karte.dataset.training, art = key.split('|')[1], z = zustand.get(key);
    if (!z || z.geloest) return;
    const r = wahl !== undefined ? z.aufgabe.pruefe(wahl) : antwort(karte, z);
    z.rueck = r;
    zaehlen(art, r.ok);
    if (r.ok === true) { z.folge++; z.geloest = true; } else if (r.ok === false) z.folge = 0;
    neuZeichnen(karte);
  };
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'), karte = b?.closest('[data-training]');
    if (!karte) return;
    const key = karte.dataset.training, art = key.split('|')[1], z = zustand.get(key);
    if (b.dataset.tWahl !== undefined) handeln(karte, Number(b.dataset.tWahl));
    else if (b.matches('[data-t-pruefen]')) handeln(karte);
    else if (b.matches('[data-t-loesung]')) { z.loesung = true; z.folge = 0; neuZeichnen(karte); }
    else if (b.matches('[data-t-neu]')) { zustand.set(key, { aufgabe: TRAININGS[art].erzeuge(), rueck: null, loesung: false, folge: z.geloest ? z.folge : 0, geloest: false }); neuZeichnen(karte, true); }
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.matches('[data-t-feld]')) return;
    e.preventDefault();
    const karte = e.target.closest('[data-training]'), felder = [...karte.querySelectorAll('[data-t-feld]')], i = felder.indexOf(e.target);
    if (i < felder.length - 1 && !felder[i + 1].value) felder[i + 1].focus(); else handeln(karte);
  });
}
