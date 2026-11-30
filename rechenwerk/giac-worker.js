// Rechenwerk Giac in einem eigenen Hintergrundprozess (Web Worker), damit die Seite beim Rechnen nicht hängt.
// Start: { laden: Adresse von giacwasm.js } → einmal { bereit: true, ms } oder { fehler }.
// Danach: { id, befehl } → { id, ergebnis, ms }.
var t0 = Date.now();
var caseval = null;
var Module = {
  print: function () {}, printErr: function () {},
  onRuntimeInitialized: function () {
    caseval = Module.cwrap('caseval', 'string', ['string']);
    postMessage({ bereit: true, ms: Date.now() - t0 });
  },
};
onmessage = function (e) {
  var d = e.data;
  if (d.laden) {
    try { importScripts(d.laden); } catch (err) { postMessage({ fehler: String((err && err.message) || err) }); }
    return;
  }
  var t = Date.now(), r;
  try { r = caseval ? caseval(d.befehl) : 'Giac lädt noch'; } catch (err) { r = 'Fehler: ' + err.message; }
  postMessage({ id: d.id, ergebnis: r, ms: Date.now() - t });
};
