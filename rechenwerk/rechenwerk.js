// Rechenwerk für alles, was der eigene Kern (kern/term.js) nicht kann: nichtlineare Systeme, Integrale, später
// Differentialgleichungen. Dahinter steckt Giac (Bernard Parisse, GPL 3), das im Hintergrund lädt (Web Worker).
// Die Datei wird beim ersten Mal im Gerät gespeichert (Cache), danach nicht mehr übertragen.
// Ergebnisse werden zwischengespeichert; wer rechnet, fragt synchron nach (ergebnis) und meldet fehlende
// Befehle an (anfordern). Sobald Antworten da sind, ruft das Rechenwerk die angemeldeten Rückrufe auf.
const FASSUNG = 'giac-2025-10-22';
const ERGEBNISSE = new Map();
const offen = new Set();
const rueckrufe = [];
let worker = null, bereit = false, kaputt = null, id = 0;
const ids = new Map();

export const ergebnis = (befehl) => ERGEBNISSE.get(befehl);
export const setzen = (befehl, text) => ERGEBNISSE.set(befehl, text); // für Tests
export const status = () => (kaputt ? 'fehler' : bereit ? 'bereit' : worker ? 'laedt' : 'aus');
export const fehlerText = () => kaputt;
export function beiNeuemErgebnis(fn) { rueckrufe.push(fn); }

async function quelle() {
  const url = new URL('vendor/giacwasm.js', import.meta.url).href;
  try {
    if (typeof caches === 'undefined') return url;
    const c = await caches.open(FASSUNG);
    let r = await c.match(url);
    if (!r) { await c.add(url); r = await c.match(url); }
    // ältere Fassungen entfernen
    for (const k of await caches.keys()) if (k.startsWith('giac-') && k !== FASSUNG) caches.delete(k);
    return URL.createObjectURL(await r.blob());
  } catch (e) { return url; }
}

export function starten() {
  if (worker || typeof Worker === 'undefined') return;
  try { worker = new Worker(new URL('giac-worker.js', import.meta.url)); } catch (e) { kaputt = 'Giac kann in diesem Browser nicht starten.'; return; }
  worker.onerror = () => { kaputt = 'Giac konnte nicht geladen werden.'; melden(); };
  worker.onmessage = (e) => {
    const d = e.data;
    if (d.fehler) { kaputt = 'Giac konnte nicht geladen werden.'; melden(); return; }
    if (d.bereit) { bereit = true; for (const b of offen) senden(b); melden(); return; }
    const b = ids.get(d.id); ids.delete(d.id);
    if (b === undefined) return;
    offen.delete(b);
    ERGEBNISSE.set(b, d.ergebnis);
    melden();
  };
  quelle().then((u) => worker.postMessage({ laden: u }));
}
function senden(b) { const i = ++id; ids.set(i, b); worker.postMessage({ id: i, befehl: b }); }
let geplant = false;
function melden() { if (geplant) return; geplant = true; setTimeout(() => { geplant = false; rueckrufe.forEach((f) => f()); }, 30); }

export function anfordern(befehl) {
  if (ERGEBNISSE.has(befehl) || offen.has(befehl)) return;
  offen.add(befehl);
  starten();
  if (bereit) senden(befehl);
}
