// Großansicht der Serien 8 und 9, übernommen aus kurs/pruefen.js (dort pflegen; neu ist nur die Klasse am Knopf „Als Bild sichern“).
'use strict';
function grossansicht(src, alt) {
  if (document.querySelector('.m-gross-ebene')) return;
  const ebene = document.createElement('div');
  ebene.className = 'm-gross-ebene';
  ebene.setAttribute('role', 'dialog');
  ebene.setAttribute('aria-modal', 'true');
  ebene.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(20,24,28,.92);display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none';
  const bild = document.createElement('img');
  bild.src = src; bild.alt = alt; bild.draggable = false;
  bild.style.cssText = 'max-width:96vw;max-height:92vh;width:auto;height:auto;background:#fff;border-radius:6px;box-shadow:0 4px 30px rgba(0,0,0,.5);transform-origin:0 0;will-change:transform;cursor:zoom-in';
  const zu = document.createElement('button');
  zu.type = 'button'; zu.textContent = '✕'; zu.setAttribute('aria-label', 'Schließen');
  zu.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top));right:calc(12px + env(safe-area-inset-right));width:44px;height:44px;border-radius:22px;border:0;background:rgba(255,255,255,.92);color:#222;font-size:22px;line-height:44px;cursor:pointer;z-index:10001';
  // „In Fotos sichern“ (Schülerhinweis 09.12.2026): iPad/iPhone legen SVG-Bilder nicht in Fotos ab. Deshalb wird das Bild
  // schon beim Öffnen als PNG vorbereitet; der Knopf öffnet dann sofort das Teilen-Menü (Bild sichern, GoodNotes …),
  // sonst wird die PNG-Datei heruntergeladen.
  const sichern = document.createElement('button');
  sichern.className = 'm-gross-sichern'; sichern.type = 'button'; sichern.textContent = '📷 Als Bild sichern'; sichern.disabled = true;
  sichern.style.cssText = 'position:fixed;bottom:calc(14px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);padding:10px 18px;border-radius:22px;border:0;background:rgba(255,255,255,.92);color:#222;font:inherit;font-size:16px;cursor:pointer;z-index:10001';
  let png = null;
  const name = (alt || 'Bild').replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'Bild';
  alsPng(src).then((b) => { png = b && new File([b], `${name}.png`, { type: 'image/png' }); sichern.disabled = !png; if (!png) sichern.remove(); });
  sichern.addEventListener('click', () => {
    if (!png) return;
    if (navigator.canShare?.({ files: [png] })) { navigator.share({ files: [png] }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = png.name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  ebene.append(bild, zu, sichern);
  let s = 1, x = 0, y = 0; // Zoom und Verschiebung
  const setzen = () => { bild.style.transform = `translate(${x}px,${y}px) scale(${s})`; bild.style.cursor = s > 1 ? 'grab' : 'zoom-in'; };
  const zoomUm = (neu, cx, cy) => { // cx, cy: Punkt auf dem Bildschirm, der fest bleibt
    neu = Math.min(Math.max(neu, 1), 6);
    const r = bild.getBoundingClientRect(), ox = r.left - x, oy = r.top - y; // Lage ohne Verschiebung
    const px = (cx - ox - x) / s, py = (cy - oy - y) / s;
    s = neu; x = cx - ox - px * s; y = cy - oy - py * s;
    if (s === 1) { x = 0; y = 0; }
    setzen();
  };
  const zeiger = new Map(); let start = null, getippt = 0, bewegt = false;
  bild.addEventListener('pointerdown', (e) => {
    bild.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY }); bewegt = false;
    const p = [...zeiger.values()];
    start = p.length === 2 ? { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), s } : { px: e.clientX - x, py: e.clientY - y };
  });
  bild.addEventListener('pointermove', (e) => {
    if (!zeiger.has(e.pointerId)) return;
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY }); bewegt = true;
    const p = [...zeiger.values()];
    if (p.length === 2 && start?.d) zoomUm(start.s * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / start.d, (p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2);
    else if (p.length === 1 && s > 1 && start?.px != null) { x = e.clientX - start.px; y = e.clientY - start.py; setzen(); }
  });
  const los = (e) => {
    zeiger.delete(e.pointerId);
    const p = [...zeiger.values()];
    if (p.length === 1) start = { px: p[0].x - x, py: p[0].y - y };
    if (!p.length && !bewegt) { // Doppeltippen: vergrößern bzw. zurück
      const jetzt = Date.now();
      if (jetzt - getippt < 320) { zoomUm(s > 1 ? 1 : 2.5, e.clientX, e.clientY); getippt = 0; } else getippt = jetzt;
    }
  };
  bild.addEventListener('pointerup', los); bild.addEventListener('pointercancel', los);
  ebene.addEventListener('wheel', (e) => { e.preventDefault(); zoomUm(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });
  const vorher = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  let offen = true;
  const schliessen = (ausVerlauf) => {
    if (!offen) return; offen = false;
    ebene.remove(); document.body.style.overflow = vorher;
    removeEventListener('keydown', taste); removeEventListener('popstate', zurueck);
    if (!ausVerlauf && history.state?.grossansicht) history.back();
  };
  const taste = (e) => { if (e.key === 'Escape') schliessen(false); };
  const zurueck = () => schliessen(true);
  zu.addEventListener('click', () => schliessen(false));
  ebene.addEventListener('click', (e) => { if (e.target === ebene) schliessen(false); });
  addEventListener('keydown', taste);
  try { history.pushState({ ...(history.state || {}), grossansicht: true }, '', location.href); addEventListener('popstate', zurueck); } catch { /* ohne Verlauf geht es auch */ }
  document.body.append(ebene);
  zu.focus();
}
// SVG → PNG auf weißem Grund, etwa 2000 Pixel breit (scharf genug zum Hineinzoomen in GoodNotes)
function alsPng(src) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w0 = img.naturalWidth || 800, h0 = img.naturalHeight || 600, k = Math.min(4, Math.max(1, 2000 / w0));
        const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => ok(b), 'image/png');
      } catch { ok(null); }
    };
    img.onerror = () => ok(null);
    img.src = src;
  });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a.m-blatt-link');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  grossansicht(a.getAttribute('href'), a.querySelector('img')?.alt || 'Bild');
});
