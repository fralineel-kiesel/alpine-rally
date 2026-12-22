// Messwerkzeug M12b (läuft im Browser, gestartet von tools/m12b-test.mjs). Das Spiel selbst lädt diese Datei nicht.
import { stelleHin } from './m12a2-browser.js';

// Anteil der grossen Uhren (ganze Kreise, Radien wie gemalt), der bei dieser Auslenkung im Bild liegt; dazu die Lage der Unterkante
export const UHRENTEIL = ({ s0 = 600, proben }) => {
  const A = window.__alpineRally, I = A.autoModell.innenraum, D = A.CONFIG.innenraum.autos[A.autoModell.modell.id], K = { ...A.CONFIG.innenraum.kombi, ...(D.uhren || {}) }, H = A.CONFIG.hud.tacho, v = new A.THREE.Vector3();
  const gross = [[...K.dreh, K.drehRadius || H.drehzahlRadius], [...K.tempo, K.tempoRadius || H.tempoRadius]], [mb, mh] = I.tachoGroesse;
  return proben.map((probe) => {
    stelleHin(A, { s0, probe, bilder: 3 }); I.tacho.updateWorldMatrix(true, false); A.kamera.updateMatrixWorld();
    const teile = gross.map(([cx, cy, r]) => { let n = 0, drin = 0; for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { if (x * x + y * y > r * r) continue; n++; v.set(((cx + 0.5 + x) / K.breite - 0.5) * mb, (0.5 - (cy + 0.5 + y) / K.hoehe) * mh, 0); I.tacho.localToWorld(v).project(A.kamera); if (Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) drin++; } return drin / n; });
    A.kams.cp.probe = null; return { probe, teile };
  });
};
