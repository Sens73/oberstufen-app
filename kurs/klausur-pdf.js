// Rückmelde-PDF zur Probeklausur (Andreas 11.12.2026): Punkte je Teilaufgabe, Summe, Notenpunkte, was gut war,
// Fehlerstellen mit Art, alle Bewertungspunkte, Übungsempfehlungen mit Links. Erstellt im Gerät (pdf-lib, Schrift
// DejaVu Sans), geteilt wie „Als Bild sichern“ (iPad: Teilen-Menü → Dateien, GoodNotes …), sonst heruntergeladen.
// Formeln ($…$) setzt ein kleiner Formelsatz hier selbst: Vektorpfeile, Spaltenvektoren, Hoch- und Tiefzahlen, Brüche als a/b.
import { uebungen, nachTeilen, STARK_TEXT, KEINE_TEXT } from './klausuren.js';
const V = new URL('./vendor/', import.meta.url).href;
const APP = 'https://sens73.github.io/oberstufen-app/';
let lib = null;
async function laden() {
  if (lib) return lib;
  const PDFLib = await import(`${V}pdf-lib/pdf-lib.esm.min.js`);
  if (!window.fontkit) {
    await new Promise((ok, nein) => { const s = document.createElement('script'); s.src = `${V}pdf-lib/fontkit.umd.min.js`; s.onload = ok; s.onerror = () => nein(new Error('Schrift-Werkzeug fehlt')); document.head.append(s); });
  }
  const holen = async (n) => new Uint8Array(await (await fetch(`${V}pdf-lib/${n}`)).arrayBuffer());
  const [normal, fett] = await Promise.all([holen('DejaVuSans.ttf'), holen('DejaVuSans-Bold.ttf')]);
  lib = { PDFLib, fontkit: window.fontkit, normal, fett };
  return lib;
}

// ---------------------------------------------------------------- kleiner Formelsatz
const ZEICHEN = { cdot: '·', mid: '|', le: '≤', leq: '≤', ge: '≥', geq: '≥', approx: '≈', Rightarrow: '⇒', Leftrightarrow: '⇔', rightarrow: '→', to: '→',
  in: '∈', notin: '∉', pi: 'π', lambda: 'λ', mu: 'μ', alpha: 'α', beta: 'β', gamma: 'γ', varphi: 'φ', phi: 'φ', infty: '∞', neq: '≠', ne: '≠', pm: '±', times: '×',
  cap: '∩', cup: '∪', emptyset: '∅', ldots: '…', dots: '…', circ: '°', degree: '°', perp: '⊥', parallel: '∥', cdots: '⋯', setminus: '\\', wedge: '∧', vee: '∨', neg: '¬',
  quad: '  ', qquad: '    ', ',': ' ', ';': ' ', ':': ' ', '!': '', ' ': ' ', '{': '{', '}': '}', '|': '‖', '%': '%', '&': '&', '_': '_', '#': '#', fA: 'f. A.', wA: 'w. A.' };
const WEG = new Set(['left', 'right', 'big', 'Big', 'bigg', 'Bigg', 'displaystyle', 'textstyle', 'limits', 'nolimits', 'mathrm', 'mathit', 'mathbf', 'boldsymbol', 'operatorname', 'enspace', 'nobreak', 'hfill', 'quad']);
function gruppe(s, i) { // {…} ab i oder ein Zeichen/Befehl
  while (s[i] === ' ') i++;
  if (s[i] === '{') {
    let t = 0, j = i;
    for (; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === '{') t++; else if (s[j] === '}' && --t === 0) break; }
    return [s.slice(i + 1, j), j + 1];
  }
  if (s[i] === '\\') { const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); return [m[0], i + m[0].length]; }
  return [s[i] ?? '', i + 1];
}
function formel(s) { // → Liste von Teilen: { s } Text, { vek }, { ueber }, { hoch }, { tief }, { spalte: [..] }
  s = s.replace(/(?<!\\[a-zA-Z]*)(approx|cdot|overrightarrow|sqrt|frac|infty|leq|geq|neq)/g, '\\$1'); // verlorener Rückstrich (Andreas 13.12.: „happrox“)
  const out = [];
  const text = (t) => { if (!t) return; const l = out.at(-1); if (l && 's' in l) l.s += t; else out.push({ s: t }); };
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); const cmd = m[1]; i += m[0].length;
      if (s[i] === '*' ) i++;
      if (s[i] === '[' && /^(betrag|sqrt)$/.test(cmd)) i = s.indexOf(']', i) + 1;
      if (['ov', 'overrightarrow', 'vec'].includes(cmd)) { const [g, j] = gruppe(s, i); out.push({ vek: formel(g) }); i = j; continue; }
      if (cmd === 'overline') { const [g, j] = gruppe(s, i); out.push({ ueber: formel(g) }); i = j; continue; }
      if (cmd === 'vek') { const [g, j] = gruppe(s, i); out.push({ spalte: g.split(/\\\\/).map((x) => formel(x)) }); i = j; continue; }
      if (cmd === 'begin' && s.startsWith('{pmatrix}', i)) { const e = s.indexOf('\\end{pmatrix}', i); out.push({ spalte: s.slice(i + 9, e).split(/\\\\/).map((x) => formel(x)) }); i = e + 13; continue; }
      if (cmd === 'frac' || cmd === 'tfrac' || cmd === 'dfrac') { const [a, j] = gruppe(s, i); const [b, k] = gruppe(s, j); const kl = (x) => (x.length > 1 && /[+\-·\s]/.test(x) ? `(${x})` : x); out.push(...formel(`${kl(a)}/${kl(b)}`)); i = k; continue; }
      if (cmd === 'sqrt') { const [a, j] = gruppe(s, i); text('√'); out.push(...(a.length > 1 ? formel(`(${a})`) : formel(a))); i = j; continue; }
      if (cmd === 'betrag') { const [a, j] = gruppe(s, i); text('|'); out.push(...formel(a)); text('|'); i = j; continue; }
      if (cmd === 'text' || cmd === 'textrm' || cmd === 'mathrm' || cmd === 'textit' || cmd === 'textbf') { const [a, j] = gruppe(s, i); out.push(...formel(a)); i = j; continue; }
      if (cmd === 'mathbb') { const [a, j] = gruppe(s, i); text({ R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', L: '𝕃' }[a] || a); i = j; continue; }
      if (cmd in ZEICHEN) { text(ZEICHEN[cmd]); continue; }
      if (WEG.has(cmd)) continue;
      continue; // unbekannter Befehl: weglassen
    }
    if (c === '^' || c === '_') { const [g, j] = gruppe(s, i + 1); out.push(c === '^' ? { hoch: formel(g) } : { tief: formel(g) }); i = j; continue; }
    if (c === '{' || c === '}') { i++; continue; }
    if (c === '~') { text(' '); i++; continue; }
    text(c); i++;
  }
  return out;
}

// ---------------------------------------------------------------- Satz
function setzer(doc, schrift, fett) {
  const breite = (t, f, g) => f.widthOfTextAtSize(t, g);
  function mass(teile, g) { // → { b, oben, unten }
    let b = 0, oben = g * 0.75, unten = g * 0.25;
    for (const t of teile) {
      if ('s' in t) b += breite(t.s, schrift, g);
      else if (t.vek || t.ueber) { const m = mass(t.vek || t.ueber, g); b += m.b; oben = Math.max(oben, m.oben + g * 0.3); }
      else if (t.hoch || t.tief) { const m = mass(t.hoch || t.tief, g * 0.7); b += m.b; if (t.hoch) oben = Math.max(oben, g * 0.4 + m.oben); else unten = Math.max(unten, g * 0.25 + m.unten); }
      else if (t.spalte) { const gg = g * 0.8, zeilen = t.spalte.map((z) => mass(z, gg)); const h = zeilen.length * gg * 1.05; b += Math.max(...zeilen.map((z) => z.b)) + breite('()', schrift, g) + 2; oben = Math.max(oben, h / 2 + g * 0.3); unten = Math.max(unten, h / 2 - g * 0.3); }
    }
    return { b, oben, unten };
  }
  function zeichne(seite, teile, x, y, g, farbe) {
    for (const t of teile) {
      if ('s' in t) { seite.drawText(t.s, { x, y, size: g, font: schrift, color: farbe }); x += breite(t.s, schrift, g); }
      else if (t.vek || t.ueber) {
        const inhalt = t.vek || t.ueber, m = mass(inhalt, g);
        zeichne(seite, inhalt, x, y, g, farbe);
        const h = y + m.oben + 2;
        seite.drawLine({ start: { x: x + 0.5, y: h }, end: { x: x + m.b - 0.5, y: h }, thickness: 0.6, color: farbe });
        if (t.vek) { seite.drawLine({ start: { x: x + m.b - 0.5, y: h }, end: { x: x + m.b - 2.5, y: h + 1.4 }, thickness: 0.6, color: farbe }); seite.drawLine({ start: { x: x + m.b - 0.5, y: h }, end: { x: x + m.b - 2.5, y: h - 1.4 }, thickness: 0.6, color: farbe }); }
        x += m.b;
      } else if (t.hoch || t.tief) { const gg = g * 0.7; zeichne(seite, t.hoch || t.tief, x, t.hoch ? y + g * 0.4 : y - g * 0.25, gg, farbe); x += mass(t.hoch || t.tief, gg).b; }
      else if (t.spalte) {
        const gg = g * 0.8, n = t.spalte.length, zb = Math.max(...t.spalte.map((z) => mass(z, gg).b)), zh = gg * 1.05;
        const oben = y + g * 0.3 + (n * zh) / 2, unten = oben - n * zh;
        const klammer = (xx, links) => { const w = links ? 2 : -2; seite.drawLine({ start: { x: xx + w, y: oben }, end: { x: xx, y: oben - 2 }, thickness: 0.6, color: farbe }); seite.drawLine({ start: { x: xx, y: oben - 2 }, end: { x: xx, y: unten + 2 }, thickness: 0.6, color: farbe }); seite.drawLine({ start: { x: xx, y: unten + 2 }, end: { x: xx + w, y: unten }, thickness: 0.6, color: farbe }); };
        klammer(x + 1, true);
        t.spalte.forEach((z, i) => { const b = mass(z, gg).b; zeichne(seite, z, x + 3 + (zb - b) / 2, oben - (i + 1) * zh + gg * 0.25, gg, farbe); });
        klammer(x + zb + 5, false);
        x += zb + breite('()', schrift, g) + 2;
      }
    }
    return x;
  }
  return { mass, zeichne };
}

// Text mit $…$ und **fett** in Kästchen (Wörter, Formeln) zerlegen
function kaestchen(text, fettAn = false) {
  const out = [];
  String(text ?? '').replace(/\*\*/g, '').split(/(\$[^$]+\$)/g).forEach((teil) => {
    if (/^\$[^$]+\$$/.test(teil)) { out.push({ formel: formel(teil.slice(1, -1)) }); return; }
    teil.split(/(\s+)/).forEach((w) => { if (w && !/^\s+$/.test(w)) out.push({ wort: w, fett: fettAn }); else if (w) out.push({ luecke: true }); });
  });
  return out;
}

// ---------------------------------------------------------------- Dokument
export async function erstelle(k, daten, e) {
  const { PDFLib, fontkit, normal, fett: fettBytes } = await laden();
  const { PDFDocument, rgb, PDFName, PDFString } = PDFLib;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const schrift = await doc.embedFont(normal, { subset: true });
  const fett = await doc.embedFont(fettBytes, { subset: true });
  doc.setTitle(`Rückmeldung – ${k.titel}`); doc.setAuthor('Oberstufen-App'); doc.setLanguage('de-DE');
  const S = setzer(doc, schrift, fett);
  const GRUEN = rgb(0.09, 0.42, 0.3), ROT = rgb(0.69, 0, 0.13), GRAU = rgb(0.35, 0.42, 0.39), TINTE = rgb(0.13, 0.2, 0.17), ORANGE = rgb(0.75, 0.38, 0.05);
  const B = 595.28, H = 841.89, R = 50, BREITE = B - 2 * R;
  let seite = null, y = 0, nr = 0;
  const neueSeite = () => {
    seite = doc.addPage([B, H]); y = H - R; nr++;
    seite.drawText(`${k.titel} · Rückmeldung · Seite ${nr}`, { x: R, y: 25, size: 8, font: schrift, color: GRAU });
  };
  const platz = (h) => { if (y - h < R) neueSeite(); };
  // Absatz mit Umbruch; einzug für Listen
  function absatz(text, { g = 10, farbe = TINTE, fettAn = false, einzug = 0, vor = 0, nach = 4, zeichen = '', zeichenFarbe = farbe } = {}) {
    const kk = kaestchen(text, fettAn);
    const font = (b) => (b.fett ? fett : schrift);
    const masse = kk.map((b) => (b.formel ? S.mass(b.formel, g) : b.wort ? { b: font(b).widthOfTextAtSize(b.wort, g), oben: g * 0.75, unten: g * 0.25 } : { b: schrift.widthOfTextAtSize(' ', g), oben: 0, unten: 0 }));
    const zeilen = []; let zeile = [], w = 0;
    const max = BREITE - einzug;
    kk.forEach((b, i) => {
      if (b.luecke && !zeile.length) return;
      if (!b.luecke && w + masse[i].b > max && zeile.length) { zeilen.push(zeile); zeile = []; w = 0; }
      zeile.push(i); w += masse[i].b;
    });
    if (zeile.length) zeilen.push(zeile);
    y -= vor;
    zeilen.forEach((z, zi) => {
      const oben = Math.max(g * 0.8, ...z.map((i) => masse[i].oben)), unten = Math.max(g * 0.3, ...z.map((i) => masse[i].unten));
      platz(oben + unten + 2);
      y -= oben;
      if (zi === 0 && zeichen) seite.drawText(zeichen, { x: R + einzug - 12, y, size: g, font: fett, color: zeichenFarbe });
      let x = R + einzug;
      z.forEach((i) => { const b = kk[i]; if (b.formel) x = S.zeichne(seite, b.formel, x, y, g, farbe); else if (b.wort) { seite.drawText(b.wort, { x, y, size: g, font: font(b), color: farbe }); x += masse[i].b; } else x += masse[i].b; });
      y -= unten + 2;
    });
    y -= nach;
  }
  function link(text, url, einzug = 0) {
    const g = 10; platz(16); y -= g;
    seite.drawText(text, { x: R + einzug, y, size: g, font: schrift, color: GRUEN });
    const w = schrift.widthOfTextAtSize(text, g);
    seite.drawLine({ start: { x: R + einzug, y: y - 1.5 }, end: { x: R + einzug + w, y: y - 1.5 }, thickness: 0.5, color: GRUEN });
    const ann = doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [R + einzug, y - 3, R + einzug + w, y + g], Border: [0, 0, 0],
      A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) } });
    const ref = doc.context.register(ann);
    const annots = seite.node.lookup(PDFName.of('Annots'));
    if (annots) annots.push(ref); else seite.node.set(PDFName.of('Annots'), doc.context.obj([ref]));
    y -= 6;
  }

  neueSeite();
  absatz('Rückmeldung zur Probeklausur', { g: 9, farbe: GRAU, nach: 2 });
  absatz(k.titel, { g: 18, fettAn: true, farbe: GRUEN, nach: 2 });
  absatz(`${k.serien} · abgegeben am ${new Date(e.abgegeben || Date.now()).toLocaleDateString('de-DE')} · korrigiert von der KI der Oberstufen-App (Testphase)`, { g: 9, farbe: GRAU, nach: 12 });
  // Summe
  platz(60);
  seite.drawRectangle({ x: R, y: y - 46, width: BREITE, height: 46, color: rgb(0.91, 0.96, 0.93), borderColor: GRUEN, borderWidth: 0.8 });
  const summe = `${e.sicher}${e.offen ? ` bis ${e.sicher + e.offen}` : ''} von ${e.gesamt} BE`;
  seite.drawText(summe, { x: R + 14, y: y - 30, size: 18, font: fett, color: GRUEN });
  const np = e.notenpunkte_bis != null && e.notenpunkte_bis !== e.notenpunkte ? `${e.notenpunkte} bis ${e.notenpunkte_bis} Notenpunkte` : `${e.notenpunkte} ${e.notenpunkte === 1 ? 'Notenpunkt' : 'Notenpunkte'}`;
  seite.drawText(np, { x: R + BREITE - 14 - fett.widthOfTextAtSize(np, 14), y: y - 28, size: 14, font: fett, color: TINTE });
  y -= 58;
  if (e.offen) absatz(`Bei ${e.offen} BE war sich die KI nicht sicher (?). Deine Lehrkraft schaut sie sich an; bis dahin zählen sie nicht.`, { g: 9, farbe: ORANGE });

  // Übersicht Teilaufgaben
  absatz('Übersicht', { g: 12, fettAn: true, farbe: GRUEN, vor: 6 });
  const teile = e.aufgaben.flatMap((a) => Object.entries(a.teile).map(([t, w]) => [t, w]));
  const spalte = BREITE / Math.min(teile.length, 10);
  for (let start = 0; start < teile.length; start += 10) {
    platz(36);
    teile.slice(start, start + 10).forEach(([t, w], i) => {
      const x = R + i * spalte;
      seite.drawRectangle({ x: x + 1, y: y - 30, width: spalte - 2, height: 30, color: w.erreicht === w.moeglich ? rgb(0.91, 0.96, 0.93) : rgb(0.99, 0.93, 0.92) });
      seite.drawText(t, { x: x + 5, y: y - 11, size: 9, font: fett, color: TINTE });
      seite.drawText(`${w.erreicht}${w.offen ? `+${w.offen}?` : ''}/${w.moeglich}`, { x: x + 5, y: y - 25, size: 10, font: schrift, color: TINTE });
    });
    y -= 38;
  }

  // Aufgaben
  for (const a of e.aufgaben) {
    platz(70);
    absatz(`Aufgabe ${a.id}: ${a.erreicht}${a.offen ? ` (+${a.offen}?)` : ''} von ${a.be} BE`, { g: 13, fettAn: true, farbe: GRUEN, vor: 10 });
    if (a.fund && a.fund !== 'gefunden') absatz(a.fund === 'nicht_gefunden' ? 'Zu dieser Aufgabe hat die KI auf deinen Seiten nichts gefunden.' : 'Die KI war nicht sicher, welche Stellen zu dieser Aufgabe gehören.', { farbe: ORANGE });
    if (a.gut) absatz(`Gut: ${a.gut}`, { farbe: GRUEN, zeichen: '+', einzug: 12 });
    // Je Teilaufgabe: Kopf mit BE, Bewertungspunkte, Fehlerstellen (Max' Feedback 17.12.2026)
    const stelle = (x, mitTeil) => absatz(`${x.art}${mitTeil && x.teil ? `, ${x.teil}` : ''}${x.seite ? `, Seite ${x.seite}` : ''}: ${x.zitat ? `„${x.zitat}“ – ` : ''}${x.hinweis}`, { einzug: 24, zeichen: '•', zeichenFarbe: ROT });
    const { gruppen, uebrig } = nachTeilen(a);
    for (const g of gruppen) {
      if (g.name) { // eine Aufgabe ohne Teilaufgaben: BE stehen schon in der Aufgabenzeile
        platz(40);
        absatz(`${g.name ? `${g.name}  ` : ''}${g.w ? `${g.w.erreicht}${g.w.offen ? ` (+${g.w.offen}?)` : ''} von ${g.w.moeglich} BE` : ''}`, { g: 11, fettAn: true, vor: 6, nach: 2 });
      }
      for (const c of g.kriterien) {
        const [z, f] = { erreicht: ['✓', GRUEN], nicht_erreicht: ['✗', ROT], unklar: ['?', ORANGE] }[c.urteil];
        absatz(`${c.kennung}  ${c.text}`, { einzug: 14, zeichen: z, zeichenFarbe: f, nach: c.begruendung ? 0 : 2 });
        if (c.begruendung) absatz(c.begruendung + (c.folgefehler_aus ? ` (Folgefehler aus ${c.folgefehler_aus} berücksichtigt)` : ''), { einzug: 14, g: 8.5, farbe: GRAU, nach: 3 });
      }
      if (g.stellen.length) {
        absatz('Fehlerstellen', { g: 9.5, fettAn: true, einzug: 14, vor: 2, nach: 1 });
        for (const x of g.stellen) stelle(x, false);
      }
    }
    if (uebrig.length) {
      absatz(gruppen.length > 1 ? 'Mehrere Teilaufgaben' : 'Weitere Fehlerstellen', { g: 11, fettAn: true, vor: 6, nach: 2 });
      for (const x of uebrig) stelle(x, true);
    }
    for (const x of (a.schreibweise || [])) absatz(`Schreibweise: „${x.zitat}“ – ${x.hinweis}`, { einzug: 12, zeichen: '•', zeichenFarbe: ORANGE, vor: 4 });
  }

  const { stark, liste: ueben } = uebungen(k, e);
  absatz(stark ? 'Wie geht es weiter?' : 'Das kannst du üben', { g: 13, fettAn: true, farbe: GRUEN, vor: 12 });
  if (stark) absatz(STARK_TEXT, { farbe: GRUEN });
  else if (ueben.length) for (const [schritt, text, t] of ueben) link(`${text} (zu ${t})`, `${APP}#kurs?k=${k.thema}&s=${schritt}`, 12);
  else absatz(KEINE_TEXT);
  absatz('Wenn dir eine Bewertung falsch vorkommt: In der App bei der Aufgabe auf „Das stimmt nicht“ tippen. Deine Lehrkraft prüft das. Mit „Darüber sprechen“ kannst du nachfragen.', { g: 8.5, farbe: GRAU, vor: 14 });
  link('Musterlösung mit Bewertungsbogen', `${APP}kurs/klausuren/${daten.pdf.musterloesung}`);
  return doc.save();
}

export async function teilen(k, daten, e) {
  const bytes = await erstelle(k, daten, e);
  const datei = new File([bytes], `Rückmeldung ${k.titel}.pdf`, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [datei] })) { try { await navigator.share({ files: [datei] }); return; } catch (err) { if (err?.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = datei.name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
