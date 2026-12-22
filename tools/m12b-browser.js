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
// Loses Teil: eine Fahrt (Finnland mit Kurven, Schotter und Sprüngen) mit dem Zustand des Pendels je Bild, danach stehen bleiben
export const LOSE = async ({ bis = 2100, stil = 'flott' }) => {
  const F = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, dt = 1 / 60, z = A.autoModell.innenraum.lose.z, zeilen = []; let n = 0, x0 = 0, z0 = 0; A.einstellungen.kamera = 'cockpit';
  try { F.fahreEtappe(A, stil, () => {
    if (!n) { A.kams.setze('cockpit', false); A.kameraSofort(); x0 = P.x; z0 = P.z; } if (++n % 2) return; const weg = Math.hypot(P.x - x0, P.z - z0); x0 = P.x; z0 = P.z;
    A.autoZeichnen(dt, weg); if (A.flug.zonen.length) A.sprungBild(dt, false); A.kameraFuehren(dt); zeilen.push([z.a, z.b, z.h, A.flug.inLuft ? 1 : 0, P.beschlSeit, P.tempo, A.kams.cp.rau]);
    if (A.rennen.letztesS > bis) throw new Error('halt');
  }); } catch (e) { if (e.message !== 'halt') throw e; }
  P.vx = P.vz = 0; P.beschlSeit = P.beschlVor = 0; if ('tempo' in P) try { P.tempo = 0; } catch { /* nur lesbar */ }
  const stand = []; for (let i = 0; i < 600; i++) { A.autoZeichnen(dt, 0); A.kameraFuehren(dt); stand.push([z.a, z.b, z.h]); }
  return { zeilen, stand: stand.slice(-60) };
};
// Lage und Grösse des losen Teils im Bild (Bildpunkte bei 320x180) für verschiedene Zustände; dazu, wie viel es von den grossen Uhren und der
// Strasse verdeckt (Strasse alle 20 m, ganze Etappe)
export const LOSELAGE = async ({ zustaende, strasse = false }) => {
  const A = window.__alpineRally, M = await import('./kamera-messung.js'), I = A.autoModell.innenraum, L = I.lose, K = I.kombi, H = A.CONFIG.hud.tacho, v = new A.THREE.Vector3(), p = L.mesh.geometry.attributes.position, S = A.strecke, out = [];
  stelleHin(A, { s0: 600, probe: [0, 0] }); const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight, f = h / 180, lies = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const [mb, mh] = I.tachoGroesse, kreise = [[...K.dreh, K.drehRadius || H.drehzahlRadius], [...K.tempo, K.tempoRadius || H.tempoRadius]].map(([cx, cy, r]) => { v.set(((cx + 0.5) / K.breite - 0.5) * mb, (0.5 - (cy + 0.5) / K.hoehe) * mh, 0); I.tacho.updateWorldMatrix(true, false); I.tacho.localToWorld(v).project(A.kamera); return [v.x * 160, v.y * 90 + 90, r]; });
  let kasten = [1e9, -1e9, 1e9, -1e9];
  for (const [a, b, hh] of zustaende) {
    L.z.a = a; L.z.b = b; L.z.h = hh; L.z.av = L.z.bv = L.z.hv = 0; L.z.seite = a < 0 ? -1 : 1; L.z.tempo = 38; L.schritt(1e-6, 0, 0, 0, 0, false, 0, 38); L.z.flug = false;
    L.mesh.updateWorldMatrix(true, false); A.kamera.updateMatrixWorld(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, uhr = 0; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); L.mesh.localToWorld(v).project(A.kamera); const x = v.x * 160, y = v.y * 90 + 90; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (kreise.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r)) uhr++; }
    const voll = lies(); L.mesh.visible = false; const ohne = lies(); L.mesh.visible = true; let n = 0; for (let i = 0; i < w * h * 4; i += 4) if (voll[i] !== ohne[i] || voll[i + 1] !== ohne[i + 1] || voll[i + 2] !== ohne[i + 2]) n++;
    out.push({ rechteck: [x0, x1, y0, y1].map((x) => +x.toFixed(1)), uhr, pixel: Math.round(n / f / f) }); kasten = [Math.min(kasten[0], x0), Math.max(kasten[1], x1), Math.min(kasten[2], y0), Math.max(kasten[3], y1)];
  }
  let verdeckt = 0, m = 0, wo = null; if (strasse) for (let s = 60; s < S.zielS - 40; s += 20) { stelleHin(A, { s0: s, bilder: 2 }); const k = A.kamera.position; for (let d = 6; d <= 300 && s + d < S.laenge - 1; d += 6) { const i = Math.round(s + d), q = M.imBild(A, S.px[i], S.py[i] + 0.2, S.pz[i]); m++; if (q && q.x * 160 > kasten[0] && q.x * 160 < kasten[1] && q.y * 90 + 90 > Math.max(82, kasten[2]) && q.y * 90 + 90 < kasten[3] && M.sichtFrei(A, k.x, k.y, k.z, S.px[i], S.py[i] + 0.2, S.pz[i])) { verdeckt++; wo ||= [s, d]; } } }
  A.kams.cp.probe = null; return { out, kasten, verdeckt, m, wo };
};
