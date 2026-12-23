// Messwerkzeug für M13b (läuft im Browser, gestartet von tools/m13b-test.mjs; das Spiel lädt diese Datei nicht)
import { hin } from './m13a-browser.js';
const lies = (A) => { const g = A.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
export const zeichne = (A) => { // ein Bild wie in der Spielschleife (ohne HUD, stehende Uhr)
  const C = A.kamera, c = A.renderer.domElement; A.welt.aktualisiere(C.position); A.strassenrand.aktualisiere(C.position); A.startZiel.aktualisiere(0, C.position); A.leben.aktualisiere(0, C.position);
  A.schatten.aktualisiere(A.physik.x, A.physik.z, A.physik.richtung, 0); const B = A.pflanzen.baeume3d; for (let i = 0; i < 12; i++) { B.neu(); B.aktualisiere(C); }
  if (A.lampen) A.lampen.bild(c.width, c.height); if (A.nachtwelt) A.nachtwelt.aktualisiere(0, C); A.renderer.render(A.szene, C);
};
const text = (px) => { let t = ''; for (let i = 0; i < px.length; i += 32768) t += String.fromCharCode.apply(null, px.subarray(i, i + 32768)); return btoa(t); };
// Bilder als Bildpunkte (Vergleich mit dem alten Stand auf den Punkt genau)
export const PIXEL = ({ stellen, kameras = ['heck', 'vogel', 'haube', 'cockpit'] }) => {
  const A = window.__alpineRally, out = {}, Q = A.querungen; if (A.hudSchalter.an) A.hudUmschalten();
  for (const k of kameras) for (const s of stellen) {
    hin(A, s, k); A.autoModell.cockpitSicht(k === 'cockpit');
    if (Q && Q.an) { Q.aktualisiere(0, A.kamera.position.x, A.kamera.position.z, 150); for (const q of Q.kreuzungen) for (const p of q.plaetze) p.sprites[0].visible = false; }
    zeichne(A); out[`${k} ${s}`] = text(lies(A));
  }
  return out;
};
