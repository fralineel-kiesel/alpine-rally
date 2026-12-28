// Service-Park der Rally (M13d, neu gebaut in M13e): eine Zelt-Garage neben dem Team-Lastwagen, auf dem ganzen Bildschirm.
// Das dreckige Auto rollt ins Zelt, die Mechaniker arbeiten daran, die Kamera fährt von selbst darum herum.
//  - Alles ist eine reine Funktion der Uhr (S.uhr): Tests springen an jede Stelle. S.anteil (0..1) = wie weit das Team ist (Balken in der Leiste).
//  - Wetter der letzten Etappe (M13f): Regen mit Pfützen, Schneesturm, nach dem Skigebiet immer Schnee. Unter dem Zelt bleibt es trocken.
//  - Das Auto ist ein eigenes Modell (gleicher Lack, gleicher Dreck). Das Auto im Spiel wird hier nie angefasst.
// Gezeichnet von main.js anstelle der Welt, nur solange die Seite offen ist. Schrauben: CONFIG.rally.service und CONFIG.rally.buehne.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { baueAuto } from './car.js';
import { schneideHaube, losesRad, bremsen, heckmotor } from './autoteile.js';
import { baueSchadenbild, sammleWege } from './schadenbild.js'; // M14
import { baueFigurenFeld, spiele } from './figur3d.js';
import { bausatz, leuchtend, tafel, baueHimmel, berge, waldBogen, wald, boden, schattenFlecken, teilchen, fest, licht, kamerafahrt, zuschauerReihe, absperrband, fahnen, raeumeAuf, pixelText, wetterFarben, niederschlag, pfuetzen } from './kulisse.js';

import { RAD_AB, serviceKlang } from './buehnenklang.js'; // M13f: Zeiten, die auch der Ton braucht

const K = CONFIG.rally.service, BU = CONFIG.rally.buehne, GRAD = Math.PI / 180;
const klemme = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), weich = (x) => { const k = klemme(x); return k * k * (3 - 2 * k); };
// Weg des Autos: z = STEIL * x + BOGEN * x^2, von x = VON bis 0. Es steht am Ende schräg, die Nase nach rechts vorn
const VON = -21, STEIL = 0.3, BOGEN = 0.028, ENDWINKEL = Math.atan2(1, STEIL);
const X = 5.8, Z = 4.1, TRAUFE = 3.05, FIRST = 4.35; // halbe Breite und Tiefe des Zelts, Höhe von Rand und First

// opt: { auto, lack, breite (Pixel, für die Schrift am Auto), schmutz, zeit, look, batterie, nachbarn: [Auto-Id, ...], nass (es regnet), schnee (liegt), faellt (Schneesturm),
//        schaden, danach (M14: Zustand bei der Ankunft und nach der Arbeit, js/schaden.js; null = heil) }
export function baueService(opt) {
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 260), ZT = wetterFarben(BU.zeiten[opt.zeit] || BU.zeiten.tag, opt.zeit, opt), nacht = opt.zeit === 'nacht', dunkel = nacht || opt.zeit === 'abend';
  const feld = baueFigurenFeld(1900); szene.add(feld.mesh);
  licht(szene, ZT, [[0.8, 2.75, 3.0, 30, 14], [-2.6, 2.6, -1.2, 14, 10], [13.5, 2.4, -3.2, 18, 11, BU.lampe2], [-13, 2.4, -7.4, 18, 11, BU.lampe2]].slice(0, dunkel ? 4 : 2)); // (am Tag bringen die Lampen drüben nichts, kosten aber Rechenzeit)
  baueHimmel(szene, ZT); boden(szene, ZT.boden);
  const B = bausatz(), H = bausatz(); // B = beleuchtet, H = leuchtet selbst (Lampen, Fenster)

  // --- Hintergrund: Berge, Wald ---
  berge(B, { von: -100, bis: 100, r: 118, hoch: 58, seed: 5, farben: ZT.berg }); berge(B, { von: -95, bis: 95, r: 92, hoch: 21, seed: 12, farben: ZT.huegel, schneeAb: 9 });
  waldBogen(B, { von: -88, bis: 88, r: 36, breit: 24, zahl: 64, hoch: [4.5, 8.5], farben: ZT.wald, seed: 3 });
  wald(B, [[-17, -13, 7], [-19.5, -10, 8.5], [-9, -15, 8], [17.5, -12, 8], [20, -9, 7], [21, 0, 8], [-24, -4, 8], [-26, 1, 7]], ZT.wald, 8);

  // --- Zelt: Bodenmatte, Gestänge, Dach aus Bahnen, Wände ---
  const alu = '#c4c9d0', D = K.dach, W = K.wand, w0 = Math.atan2(FIRST - TRAUFE, Z) / GRAD, lang = Math.hypot(FIRST - TRAUFE, Z) + 0.24;
  B.kiste(0, 0.012, 0, X * 2 + 0.3, 0.03, Z * 2 + 0.3, K.matte[2]);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) B.kiste(-X + (i + 0.5) * X * 2 / 9, 0.034, -Z + (j + 0.5) * Z * 2 / 6, X * 2 / 9 - 0.05, 0.03, Z * 2 / 6 - 0.05, K.matte[(i + j) % 2]);
  B.kiste(0, 0.052, Z - 0.12, X * 2, 0.012, 0.14, '#e8c030').kiste(0, 0.052, -Z + 0.12, X * 2, 0.012, 0.14, '#e8c030');
  for (const x of [-X, 0, X]) for (const z of [-Z, Z]) { if (x === 0 && z > 0) continue; B.kiste(x, TRAUFE / 2, z, 0.12, TRAUFE, 0.12, alu).kiste(x, 0.05, z, 0.34, 0.08, 0.34, '#5a6068'); }
  for (const x of [-X, 0, X]) { // Dachbinder mit Streben
    B.stange([x, TRAUFE, Z], [x, FIRST, 0], 0.09, alu).stange([x, TRAUFE, -Z], [x, FIRST, 0], 0.09, alu).stange([x, TRAUFE, Z], [x, TRAUFE, -Z], 0.07, alu).stange([x, TRAUFE, 0], [x, FIRST, 0], 0.06, alu).stange([x, TRAUFE, Z / 2], [x, FIRST, 0], 0.045, alu).stange([x, TRAUFE, -Z / 2], [x, FIRST, 0], 0.045, alu);
  }
  for (const [y, z] of [[TRAUFE, Z], [TRAUFE, -Z], [FIRST, 0], [(TRAUFE + FIRST) / 2, Z / 2], [(TRAUFE + FIRST) / 2, -Z / 2]]) B.stange([-X, y, z], [X, y, z], 0.07, alu);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) B.kiste(-X + (i + 0.5) * X / 6, (TRAUFE + FIRST) / 2 + 0.08, s * (Z / 2 + 0.05), X / 6, 0.03, lang, D[i % 2], [s * w0, 0, 0]);
  for (let i = 0; i < 24; i++) B.kiste(-X + (i + 0.5) * X / 12, TRAUFE - 0.42, Z + 0.17, X / 12, 0.1 + (i % 2) * 0.06, 0.02, D[i % 2]); // Zacken unter dem Schild
  tafel(szene, X * 2 + 0.1, 0.52, 232, 11, (c) => { c.fillStyle = D[0]; c.fillRect(0, 0, 232, 11); c.fillStyle = '#ffd23c'; c.fillRect(0, 0, 232, 1); pixelText(c, 'ALPINE RALLY', 8, 2, 1, '#ffd23c', 'links', null); pixelText(c, 'SERVICE', 116, 2, 1, '#ffffff', 'mitte', null); pixelText(c, 'EDELWEISS', 224, 2, 1, '#ffd23c', 'rechts', null); }, 0, TRAUFE - 0.1, Z + 0.18, 0, dunkel);
  for (let i = 0; i < 6; i++) B.kiste(X + 0.02, TRAUFE / 2 + 0.06, -Z + (i + 0.5) * Z / 3, 0.03, TRAUFE - 0.1, Z / 3, W[i % 2]); // rechte Wand
  for (const z of [-1.3, 1.6]) { B.kiste(X - 0.02, 1.8, z, 0.05, 0.9, 1.5, '#f4f4ee'); (dunkel ? H : B).kiste(X - 0.05, 1.8, z, 0.03, 0.78, 1.36, nacht ? '#1c2c50' : dunkel ? '#e0906a' : '#a8d0ec'); B.kiste(X - 0.07, 1.8, z, 0.03, 0.78, 0.05, '#f4f4ee'); } // Fenster
  for (let i = 0; i < 7; i++) B.kiste(-X + (i + 0.5) * X * 2 / 7, 0.55, -Z - 0.02, X * 2 / 7, 1.1, 0.03, W[i % 2]); // Rückwand halbhoch, darüber der Lastwagen
  B.kiste(-X, TRAUFE - 0.16, 0, 0.26, 0.26, Z * 2 - 0.3, D[1]).kiste(-X, TRAUFE - 0.16, 1.2, 0.28, 0.28, 0.08, D[0]).kiste(-X, TRAUFE - 0.16, -1.6, 0.28, 0.28, 0.08, D[0]); // aufgerollte Wand über der Einfahrt
  B.kiste(-X, TRAUFE / 2, -Z + 0.5, 0.03, TRAUFE - 0.1, 1, W[0]);
  for (const [x, z, f] of [[-X - 0.6, Z + 1.3, 1], [X + 0.6, Z + 1.3, 1]]) B.stange([x * 0.91, TRAUFE - 0.1, Z], [x, 0, z], 0.03, '#f0e8c0').kiste(x, 0.08, z, 0.08, 0.2 * f, 0.08, '#d8a018'); // Abspannseile
  // Leuchten unter dem Dach
  for (const x of [-2.9, 2.9]) for (const z of [-1.5, 1.7]) { B.kiste(x, TRAUFE - 0.04, z, 1.9, 0.05, 0.26, '#6a7078'); H.kiste(x, TRAUFE - 0.09, z, 1.8, 0.05, 0.18, '#fff4d0'); }

  // --- Team-Lastwagen direkt hinter dem Zelt, der Auflieger ist die obere Rückwand ---
  const lz = -Z - 1.75;
  B.kiste(1.6, 2.35, lz, 10.4, 2.7, 2.5, K.laster[0]).kiste(1.6, 0.92, lz, 10.5, 0.22, 2.4, '#2a2d34').kiste(1.6, 3.74, lz, 10.5, 0.1, 2.6, '#e8e8e2').kiste(1.6, 1.32, lz + 1.26, 10.42, 0.34, 0.03, K.laster[1]).kiste(1.6, 1.62, lz + 1.265, 10.42, 0.1, 0.03, '#ffd23c');
  for (const x of [4.0, 5.1, -2.2]) { B.zylinder(x, 0.5, lz + 1.05, 0.5, 0.3, '#1b1c1f', [90, 0, 0], 12).zylinder(x, 0.5, lz + 1.22, 0.24, 0.04, '#b8bcc4', [90, 0, 0], 8); }
  B.kiste(-5.6, 1.75, lz, 2.2, 2.6, 2.4, K.laster[1]).kiste(-5.6, 2.35, lz + 1.21, 1.3, 0.8, 0.03, '#1c2a3c').kiste(-6.72, 2.3, lz, 0.05, 0.95, 2.0, '#1c2a3c').zylinder(-5.7, 0.5, lz + 1.05, 0.5, 0.3, '#1b1c1f', [90, 0, 0], 12).kiste(-5.6, 3.2, lz, 1.7, 0.4, 2.2, '#e8e8e2');
  tafel(szene, 7.4, 1.35, 148, 27, (c) => { c.fillStyle = K.laster[0]; c.fillRect(0, 0, 148, 27); pixelText(c, 'EDELWEISS', 27, 1, 2, K.laster[1], 'links', null); pixelText(c, 'RALLY TEAM', 28, 18, 1, '#2a2d34', 'links', null); c.fillStyle = '#ffd23c'; c.fillRect(92, 20, 44, 3); // Edelweiss-Blume
    for (const [dx, dy] of [[0, -7], [0, 7], [-7, 0], [7, 0], [-5, -5], [5, 5], [5, -5], [-5, 5]]) { c.fillStyle = '#c8d0d8'; c.fillRect(10 + dx, 11 + dy, 5, 5); c.fillStyle = '#ffffff'; c.fillRect(11 + dx, 11 + dy, 4, 4); } c.fillStyle = '#e8b428'; c.fillRect(9, 10, 7, 7); }, 1.6, 2.42, lz + 1.27);

  // --- Einrichtung: Werkbank, Werkzeugwagen, Reifenregal, Kompressor mit Schlauch, Kanister, Lampen ---
  const rot = '#c8281e', gummi = '#1b1c1f', stahl = '#aab0b8';
  const wagen = (x, z, f) => { B.kiste(x, 0.55, z, 0.95, 0.8, 0.5, f).kiste(x, 0.98, z, 1.0, 0.05, 0.55, '#3a3d44'); for (let i = 0; i < 4; i++) B.kiste(x, 0.28 + i * 0.18, z + 0.26, 0.86, 0.14, 0.02, f).kiste(x, 0.32 + i * 0.18, z + 0.28, 0.6, 0.025, 0.03, stahl); for (const sx of [-0.36, 0.36]) B.kiste(x + sx, 0.09, z, 0.1, 0.14, 0.36, gummi); B.kiste(x - 0.25, 1.04, z, 0.3, 0.07, 0.12, stahl).kiste(x + 0.2, 1.05, z + 0.05, 0.12, 0.1, 0.24, '#e8b020').kiste(x + 0.36, 1.03, z - 0.1, 0.1, 0.05, 0.3, stahl); };
  wagen(3.1, -3.45, rot); wagen(5.2, 0.35, '#2458a8');
  B.kiste(0.6, 0.94, -3.62, 2.6, 0.08, 0.7, '#8a6238').kiste(-0.6, 0.45, -3.62, 0.08, 0.9, 0.6, '#4a4e56').kiste(1.8, 0.45, -3.62, 0.08, 0.9, 0.6, '#4a4e56').kiste(0.6, 0.3, -3.62, 2.4, 0.05, 0.6, '#6a7078');
  B.kiste(0.0, 1.12, -3.65, 0.34, 0.28, 0.3, '#3a7ad0').kiste(0.4, 1.1, -3.6, 0.24, 0.24, 0.24, '#e0a020').kiste(1.45, 1.08, -3.55, 0.2, 0.2, 0.3, stahl).kiste(1.45, 1.2, -3.55, 0.36, 0.06, 0.08, stahl).kiste(0.9, 1.04, -3.55, 0.3, 0.12, 0.2, '#4a9a4a').kiste(-0.3, 0.48, -3.6, 0.5, 0.32, 0.4, '#d8a018').kiste(0.4, 0.46, -3.6, 0.5, 0.28, 0.4, '#3a3d44');
  // Werkzeugwand über der Bank
  B.kiste(0.6, 1.72, -Z + 0.06, 2.5, 0.75, 0.05, '#5a6470'); for (let i = 0; i < 9; i++) B.kiste(-0.45 + i * 0.26, 1.74 + (i % 3) * 0.04, -Z + 0.1, i % 2 ? 0.05 : 0.08, 0.34 + (i % 4) * 0.06, 0.03, [stahl, rot, '#e8b020'][i % 3]);
  const reifen = (x, y, z, dreh, m = B) => m.zylinder(x, y, z, 0.33, 0.23, gummi, dreh, 12).zylinder(x, y, z, 0.2, 0.245, '#e8e8e2', dreh, 8).zylinder(x, y, z, 0.07, 0.255, '#5a6068', dreh, 6);
  for (const y of [0.12, 0.95, 1.78]) { B.kiste(-3.6, y, -3.66, 2.5, 0.05, 0.62, stahl); if (y < 1.7) for (let i = 0; i < 6; i++) reifen(-4.68 + i * 0.43, y + 0.36, -3.66, [0, 0, 90]); }
  for (const x of [-4.86, -2.34]) for (const z of [-3.95, -3.37]) B.kiste(x, 0.98, z, 0.06, 1.95, 0.06, stahl); for (const [x, f] of [[-4.4, '#3a7ad0'], [-3.7, '#4a9a4a'], [-3.0, '#e0a020']]) B.kiste(x, 1.94, -3.66, 0.52, 0.28, 0.42, f).kiste(x, 2.1, -3.66, 0.56, 0.05, 0.46, '#e8e8e2');
  for (let i = 0; i < 3; i++) reifen(5.3, 0.16 + i * 0.24, 2.7, [0, 0, 0]);
  // Kompressor: Kessel auf Rädern, Motor, Druckluftschlauch in Schlingen
  B.zylinder(4.75, 0.5, -1.5, 0.27, 1.05, '#d8781c', [90, 0, 0], 10).kiste(4.75, 0.92, -1.5, 0.3, 0.34, 0.44, '#3a3d44').kiste(4.75, 0.9, -1.12, 0.26, 0.26, 0.2, stahl).zylinder(4.52, 0.16, -1.15, 0.16, 0.08, gummi, [0, 0, 90], 8).zylinder(4.98, 0.16, -1.15, 0.16, 0.08, gummi, [0, 0, 90], 8).kiste(4.75, 0.14, -1.95, 0.08, 0.26, 0.08, stahl);
  { let p = [4.55, 0.4, -1.1]; for (let i = 1; i <= 26; i++) { const t = i / 26, s = i < 15 ? i / 15 : 1, w = i * 0.85, r = i < 15 ? 0.42 : 0.42 + (i - 15) * 0.0, q = i < 15 ? [3.9 + Math.cos(w) * r, 0.09 + (i % 7) * 0.012, -0.9 + Math.sin(w) * r] : [3.9 - (i - 14) * 0.17, 0.085, -0.9 + Math.sin(i * 0.6) * 0.18 + (i - 14) * 0.05]; B.stange(p, q, 0.045, '#f0c820'); p = q; if (t > 2 * s) break; } }
  for (const [x, z, f] of [[-5.3, 2.55, '#c8281e'], [-5.3, 2.95, '#c8281e'], [-4.95, 3.35, '#2f6ea8'], [-5.3, 3.4, '#e0b020']]) B.kiste(x, 0.28, z, 0.2, 0.42, 0.3, f).kiste(x, 0.53, z, 0.07, 0.06, 0.2, f).kiste(x, 0.52, z + 0.11, 0.08, 0.08, 0.08, '#2a2c32');
  B.zylinder(5.35, 0.42, -3.6, 0.13, 0.62, '#d8281e', [0, 0, 0], 8).kiste(5.35, 0.8, -3.6, 0.08, 0.14, 0.2, '#1c1c20'); // Feuerlöscher
  // Hochdruckreiniger und Eimer (Waschplatz links hinten)
  B.kiste(-4.95, 0.42, -1.9, 0.5, 0.56, 0.4, '#e8c020').kiste(-4.95, 0.78, -1.9, 0.4, 0.18, 0.3, '#2a2c32').zylinder(-4.95, 0.17, -1.68, 0.15, 0.6, gummi, [0, 0, 90], 8); for (const [x, z, f] of [[2.35, -2.55, '#2f6ea8'], [-2.4, -2.9, '#c8281e']]) B.zylinder(x, 0.18, z, 0.16, 0.3, f, null, 8).zylinder(x, 0.34, z, 0.14, 0.02, '#e8f4ff', null, 8);
  // Arbeitslampen auf Stativen
  for (const [x, z, ry] of [[5.3, -2.7, 290], [-2.0, -3.0, 20]]) { for (const w of [0, 120, 240]) B.stange([x, 0.7, z], [x + Math.sin(w * GRAD) * 0.4, 0.04, z + Math.cos(w * GRAD) * 0.4], 0.04, '#e0a020'); B.kiste(x, 1.25, z, 0.05, 1.2, 0.05, '#e0a020').kiste(x, 1.9, z, 0.5, 0.3, 0.12, '#2a2c32', [15, ry, 0]); H.kiste(x + Math.sin(ry * GRAD) * 0.075, 1.89, z + Math.cos(ry * GRAD) * 0.075, 0.42, 0.22, 0.02, '#fff8dc', [15, ry, 0]); }
  tafel(szene, 1.0, 0.36, 38, 13, (c) => { c.fillStyle = '#101418'; c.fillRect(0, 0, 38, 13); pixelText(c, '20:00', 19, 3, 1, '#ff5a3c', 'mitte', null); }, 3.7, 2.35, -Z + 0.12, 0, true); // Service-Uhr
  // Klapptisch und zwei Stühle rechts vor der Wand
  B.kiste(5.2, 0.72, 1.55, 0.7, 0.05, 1.0, '#d8dade').kiste(5.2, 0.36, 1.2, 0.05, 0.7, 0.05, stahl).kiste(5.2, 0.36, 1.9, 0.05, 0.7, 0.05, stahl).kiste(5.15, 0.8, 1.35, 0.1, 0.13, 0.1, '#ffffff').kiste(5.3, 0.78, 1.7, 0.3, 0.02, 0.22, '#f4f4ee').kiste(5.1, 0.84, 1.75, 0.09, 0.2, 0.09, '#3a7ad0');

  // --- Leben drumherum: Nachbarzelte mit Autos, Bus, Fahnen, Absperrband ---
  const nachbar = (x, z, dreh, farben, tief = 3) => {
    const c = Math.cos(dreh * GRAD), s = Math.sin(dreh * GRAD), P = (u, v) => [x + u * c + v * s, z - u * s + v * c], k = (u, y, v, b, h, t, f, rx = 0, m = B) => { const [a, d] = P(u, v); m.kiste(a, y, d, b, h, t, f, [rx, dreh, 0]); }, w = 3.3, n = Math.atan2(0.95, tief) / GRAD;
    for (const u of [-w, w]) for (const v of [-tief, tief]) k(u, 1.3, v, 0.1, 2.6, 0.1, alu); for (let i = 0; i < 8; i++) for (const q of [-1, 1]) k(-w + (i + 0.5) * w / 4, 3.1, q * tief / 2, w / 4, 0.03, Math.hypot(0.95, tief) + 0.15, farben[i % 2], q * n);
    for (let i = 0; i < 6; i++) k(-w + (i + 0.5) * w / 3, 1.3, -tief, w / 3, 2.6, 0.03, i % 2 ? '#e4e4de' : '#cfd2d6'); for (const q of [-1, 1]) k(q * w, 1.3, 0, 0.03, 2.6, tief * 2, '#d8dade'); k(0, 2.52, tief + 0.06, w * 2 + 0.2, 0.34, 0.04, farben[0]); k(0, 0.02, 0, w * 2, 0.03, tief * 2, '#5a6068');
    k(0, 2.5, 0.4, 2.2, 0.06, 0.2, '#fff4d0', 0, H); if (dunkel) k(0, 1.5, -tief + 0.03, w * 2 - 0.4, 1.6, 0.02, nacht ? '#b87a38' : '#d8b488', 0, H); k(-2.6, 0.45, -tief + 0.6, 0.9, 0.8, 0.5, farben[0]); k(2.7, 0.3, -tief + 0.7, 0.7, 0.55, 0.7, gummi); return P;
  };
  const N1 = nachbar(13.6, -4.4, -14, K.nachbarn[0]), N2 = nachbar(-13.6, -9.2, 24, K.nachbarn[1]);
  { const bx = 22.5, bz = -3; B.kiste(bx, 1.75, bz, 2.5, 2.5, 8.6, '#2a9a94').kiste(bx, 0.6, bz, 2.52, 0.4, 8.62, '#f0f0ea').kiste(bx, 3.05, bz, 2.3, 0.14, 8.3, '#f0f0ea'); for (let i = 0; i < 6; i++) (dunkel ? H : B).kiste(bx - 1.26, 2.2, bz - 3.4 + i * 1.32, 0.04, 0.8, 1.1, dunkel ? '#f0c878' : '#1c2a3c'); for (const z of [-2.7, 2.6]) B.zylinder(bx - 1.15, 0.5, bz + z, 0.5, 0.3, gummi, [0, 0, 90], 12); }
  for (const [x, z] of [[-8.3, 3.9], [8.2, 4.6], [-10.6, -3.6], [9.2, -8.5]]) B.kiste(x, 3.1, z, 0.08, 6.2, 0.08, '#d8dade');
  const wehen = fahnen(szene, [[-8.3, 6.1, 3.9, 1.7, 1.1, ['#d8281e', '#f4f4ee', '#d8281e'], 80], [8.2, 6.1, 4.6, 1.7, 1.1, ['#2458a8', '#ffd23c'], 80], [-10.6, 6.1, -3.6, 1.7, 1.1, ['#4a9a4a', '#f4f4ee', '#4a9a4a'], 80], [9.2, 6.1, -8.5, 1.7, 1.1, ['#ff8a1e', '#1c1c20', '#ff8a1e'], 80]]);
  for (let i = 0; i < 26; i++) { const t = i / 25, y = 5.7 - Math.sin(t * Math.PI) * 0.75, x = -8.3 + 16.5 * t, z = 3.9 + 0.7 * t; if (i) B.stange([x - 16.5 / 25, 5.7 - Math.sin((i - 1) / 25 * Math.PI) * 0.75, z - 0.7 / 25], [x, y, z], 0.02, '#e8e4d8'); if (i && i < 25) B.kiste(x, y - 0.17, z, 0.24, 0.3, 0.02, ['#d8281e', '#ffd23c', '#2f6ea8', '#f4f4ee'][i % 4]); if (dunkel && i % 2) H.kiste(x + 0.33, y - 0.06, z, 0.1, 0.13, 0.1, '#ffe2a0'); } // Wimpelkette, in der Dunkelheit mit Birnen
  absperrband(B, [-23, -2.7], [-8.2, -5.4]); absperrband(B, [7.4, 1.2], [18, 3.4]);

  // Schatten unter den Dächern (flach auf dem Boden)
  for (const [x, z, b, t, ry, a] of [[0, 0, X * 2, Z * 2, 0, 0.2], [13.6, -4.4, 6.6, 6, -14, 0.25], [-13.6, -9.2, 6.6, 6, 24, 0.25], [1.4, lz, 11, 3.4, 0, 0.35]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(b, t).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0a1020', transparent: true, opacity: nacht ? a * 0.4 : a, depthWrite: false })); s.position.set(x, 0.056, z); s.rotation.y = ry * GRAD; szene.add(s); }
  // Schnee auf den Dächern, Wälle neben den Wegen (M13f)
  if (opt.schnee) {
    const S = ZT.schnee; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) B.kiste(-X + (i + 0.5) * X / 6, (TRAUFE + FIRST) / 2 + 0.16 + (i % 3) * 0.015, s * (Z / 2 + 0.05), X / 6 + 0.02, 0.12, lang * (0.97 - (i % 2) * 0.03), S[[0, 2, 1][i % 3]], [s * w0, 0, 0]);
    B.kiste(1.6, 3.86, lz, 10.4, 0.16, 2.5, S[2]).kiste(-5.6, 3.46, lz, 1.7, 0.12, 2.2, S[0]).kiste(22.5, 3.2, -3, 2.3, 0.16, 8.2, S[2]);
    for (const [x, z, dreh] of [[13.6, -4.4, -14], [-13.6, -9.2, 24]]) for (const q of [-1, 1]) { const w = Math.atan2(0.95, 3) / GRAD, d = dreh * GRAD; B.kiste(x + q * 1.5 * Math.sin(d), 3.19, z + q * 1.5 * Math.cos(d), 6.6, 0.11, 3.2, S[q > 0 ? 2 : 0], [q * w, dreh, 0]); }
    for (let i = 0; i < 46; i++) { const r = fest(i + 300), rechts = i % 2, x = rechts ? 7.2 + r * 12 : -23 + r * 14.5, z = rechts ? 1.7 + (x - 7.2) * 0.2 + fest(i + 9) * 0.5 : -3.5 - (x + 23) * 0.18 - fest(i + 9) * 0.6, h = 0.18 + fest(i + 50) * 0.3; B.kiste(x, h / 2, z, 0.7 + fest(i + 70) * 0.7, h, 0.5 + fest(i + 80) * 0.5, S[i % 3 === 0 ? 1 : 2], [0, fest(i) * 60, 0]); }
    for (let i = 0; i < 20; i++) { const h = 0.12 + fest(i + 150) * 0.2, hinten = i % 2; B.kiste(hinten ? X + 0.45 + fest(i + 5) * 0.3 : -X + 0.6 + i * 0.58, h / 2, hinten ? -Z + i * 0.38 : -Z - 0.2, 0.6, h, 0.45, S[i % 3 ? 2 : 1], [0, fest(i) * 40, 0]); }
  }
  const kulisse = B.netz('kulisse'), hell = H.netz('leuchten', leuchtend()); szene.add(kulisse, hell);

  // --- Autos: das eigene (rollt herein) und zwei Gegner in den Nachbarzelten ---
  const auto = baueAuto(opt.auto, opt.lack, opt.breite || 640), m = auto.modell, halter = new THREE.Group(); szene.add(halter); halter.add(auto.objekt);
  const scheinwerfer = new THREE.PointLight('#ffe2a0', 0, 11, 1.4); if (dunkel) { scheinwerfer.position.set(0, 0.7, 3.4); halter.add(scheinwerfer); }
  const dreck = { menge: 0, r: 0, g: 0, b: 0, ...(opt.schmutz || {}) }, voll = dreck.menge; if (dreck.hoch) auto.uniforms.hoehe.value.y = CONFIG.wetter.dreck.hoehe; auto.batterie(!!opt.batterie); if (auto.blob) auto.blob.visible = false;
  const andere = (opt.nachbarn || []).slice(0, 2).map((id, i) => { const a = baueAuto(id, null, 320), [x, z] = i ? N2(0, 0.3) : N1(0, 0.2); a.objekt.position.set(x, 0.03, z); a.objekt.rotation.y = (i ? 24 + 25 : -14 - 28) * GRAD; if (a.blob) a.blob.position.y = 0.03; szene.add(a.objekt); return a; });

  // --- Leute --------------------------------------------------------------------------------------------
  // Ort neben dem stehenden Auto (Auto-Koordinaten: +x = seine linke Seite, +z = vorn) in Bühnen-Koordinaten, Blick in Grad
  const am = (x, z, blick) => ({ x: x * Math.cos(ENDWINKEL) + z * Math.sin(ENDWINKEL), z: -x * Math.sin(ENDWINKEL) + z * Math.cos(ENDWINKEL), blick: blick + ENDWINKEL / GRAD });
  const T0 = K.einfahrt, FERTIG = T0 + K.arbeit, q = (t) => T0 + t * K.arbeit / 12, spieler = feld.neu({ look: opt.look || 'fahrer', dinge: ['daumen'] }), leute = []; // q: Sekunden nach der Einfahrt (für 12 s Arbeit)
  const mech = (nr, dinge, schritte) => { const f = feld.neu({ mechaniker: nr, dinge: [...dinge, 'daumen'] }); leute.push([f, schritte]); return f; }, gut = (ab, wo) => ({ ab, ...wo, pose: 'daumen', ding: 'daumen' });
  const rz = m.raeder.z, RX = -1.5, HM = heckmotor(m.id) ? -1 : 1, ende = m.masse.laenge / 2; // RX: so weit neben der Mitte knien die Leute an den Rädern; HM = -1: Motor hinten
  // 0, 1: Räder auf der Kameraseite (bringen das neue mit, tragen das alte weg); 2: Motor; 3: Schwamm auf der anderen Seite; 4: Hochdruckreiniger; 5: Wagenheber und die Räder drüben
  const M0 = mech(0, ['schrauber'], [{ ab: 0, x: 3.0, z: 2.5, blick: -110, pose: 'haelt' }, { ab: q(0), ...am(RX, rz, 90), pose: 'kniet', ding: 'schrauber', traegt: true }, { ab: q(7.2), x: 4.3, z: 3.0, blick: 60, pose: 'haelt', traegt: true }, gut(q(10.6), { x: 4.2, z: 2.95, blick: -40 })]);
  const M1 = mech(4, ['schrauber'], [{ ab: 0, x: -1.6, z: 3.3, blick: -100, pose: 'haelt' }, { ab: q(0.1), ...am(RX, -rz, 90), pose: 'kniet', ding: 'schrauber', traegt: true }, { ab: q(7.5), x: -4.4, z: 1.7, blick: -70, pose: 'haelt', traegt: true }, gut(q(10.8), { x: -4.3, z: 1.65, blick: 60 })]);
  mech(1, ['schluessel'], [{ ab: 0, x: 3.3, z: -1.9, blick: -80, pose: 'hueften' }, ...(HM > 0 ? [] : [{ ab: q(0), ...am(1.75, -1.9, 180), pose: 'steht' }]), { ab: q(HM > 0 ? 0 : 0.8), ...am(0.32, HM * (ende + 0.42), HM > 0 ? 180 : 0), pose: 'schraubt', ding: 'schluessel' }, gut(q(10.7), am(0.5, HM * (ende + 0.75), HM > 0 ? 210 : -60))]);
  mech(2, ['schwamm'], [{ ab: 0, x: 1.7, z: -2.75, blick: -80, pose: 'steht' }, { ab: q(0.1), ...am(1.36, 0.05, -90), pose: 'wischt', ding: 'schwamm' }, gut(q(10.6), am(1.42, 0.05, -90))]);
  const LZ = HM > 0 ? [-1.5, -4.3, 20] : [2.6, 3.5, 230]; // (Motor hinten: der Strahl kommt von vorn, sonst träfe er den Kollegen am Motor)
  const LANZE = mech(3, ['lanze'], [{ ab: 0, x: HM > 0 ? -4.2 : 4.3, z: -2.3, blick: HM > 0 ? -40 : -80, pose: 'hueften' }, { ab: q(0.1), ...am(...LZ), pose: 'strahlt', ding: 'lanze' }, gut(q(10.9), am(LZ[0], LZ[1], HM > 0 ? 60 : -100))]);
  mech(5, ['schrauber'], [{ ab: 0, x: HM > 0 ? -2.6 : 3.6, z: HM > 0 ? -2.6 : -0.6, blick: -60, pose: 'steht' }, { ab: q(0), ...am(0.1, -HM * (ende + 1.35), HM > 0 ? 0 : 180), pose: 'pumpt' }, { ab: q(2.4), ...am(1.62, -HM * (ende + 0.5), 0), pose: 'steht' }, { ab: q(3.1), ...am(-RX, -HM * rz, -90), pose: 'kniet', ding: 'schrauber' }, { ab: q(6), ...am(2.1, 0, -90), pose: 'steht' }, { ab: q(6.6), ...am(-RX, HM * rz, -90), pose: 'kniet', ding: 'schrauber' }, { ab: q(9.6), ...am(1.9, HM * (rz + 0.2), -90), pose: 'steht' }, gut(q(10.5), am(1.9, HM * (rz + 0.2), -100))]);
  mech(1, ['klemmbrett'], [{ ab: 0, x: HM > 0 ? 4.0 : 2.6, z: HM > 0 ? -1.5 : -2.9, blick: HM > 0 ? -80 : -30, pose: 'steht', ding: 'klemmbrett' }]);
  leute.push([spieler, [{ ab: 0, ...am(1.0, 0.1, 0), pose: 'steht' }, { ab: T0 + 0.7, ...am(1.95, 1.7, 150), pose: 'steht' }, { ab: T0 + 2.4, x: 4.0, z: 0.1, blick: -80, pose: 'schaut' }, { ab: FERTIG - 0.8, x: 4.0, z: 0.1, blick: -60, pose: 'daumen', ding: 'daumen' }]]);

  // --- Zerlegen: Haube, Bremsen, Räder (alt und neu), Wagenheber, Böcke ---
  // M14: Kommt es kaputt an, wird es unter den Händen des Teams wieder heil (nur, was repariert wird): Beulen gehen heraus, Lampen und Stossstangen sind wieder da
  const bild = opt.schaden ? baueSchadenbild(auto) : null; if (bild) { bild.zeige(opt.schaden); if (bild.an) bild.fuerService(opt.danach); }
  const haube = schneideHaube(auto), beulen = bild && bild.an ? sammleWege(auto.karosse) : null, platt = opt.schaden && opt.schaden.reifen >= CONFIG.schaden.rot ? opt.schaden.platt : -1, bleibtPlatt = platt >= 0 && !!opt.danach && opt.danach.reifen >= CONFIG.schaden.rot; let geheilt = null; if (beulen) beulen(0); bremsen(auto);
  // Räder: Reihenfolge wie auto.raeder (0 vorn drüben, 1 vorn hier, 2 hinten drüben, 3 hinten hier). ab = Sekunde, in der das alte abgeht
  const raeder = auto.raeder.map((r, i) => {
    const s = r.lenk.position.x > 0 ? 1 : -1, z = r.lenk.position.z, x = r.lenk.position.x, hier = s < 0, vorn = z > 0, ab = hier ? (vorn ? RAD_AB.hierVorn : RAD_AB.hierHinten) : (vorn === HM > 0 ? RAD_AB.drueben2 : RAD_AB.drueben1), a = losesRad(auto, i, false), n = losesRad(auto, i, true), seit = Math.sign(z), R = m.raeder.radius;
    if (i === platt) { a.scale.set(1.12, CONFIG.schaden.bild.stand.platt, 1); if (bleibtPlatt) n.scale.copy(a.scale); } // M14
    for (const g of [a, n]) { halter.add(g); g.visible = false; } const weg = s * 1.62, liegtA = [weg, 0.14, z + seit * 0.64, 90 * s], liegtN = [weg, 0.14, z - seit * 0.62, 90 * s], dran = [x, R + K.hub, z, 0], hand = [s * 1.24, R + 0.18, z, 0];
    return { r, a, n, traeger: hier ? (vorn ? M0 : M1) : null, holt: q(1.25), bringt: q(vorn ? 7.2 : 7.5), ablage: vorn ? [4.66, 3.2] : [-4.79, 1.84],
      alt: [[q(ab), ...dran], [q(ab + 0.55), ...hand], [q(ab + 1.05), ...liegtA]], neu: [[q(ab + 1.15), ...liegtN], [q(ab + 1.7), ...hand], [q(ab + 2.2), ...dran]] };
  });
  const HB = bausatz(); HB.kiste(0, 0.1, 0, 0.36, 0.09, 0.8, '#d8281e').kiste(0, 0.17, 0.26, 0.16, 0.05, 0.2, '#3a3d44'); for (const [x, z] of [[-0.2, 0.32], [0.2, 0.32], [-0.2, -0.32], [0.2, -0.32]]) HB.zylinder(x, 0.06, z, 0.06, 0.06, '#1c1c20', [0, 0, 90], 8);
  const heber = HB.netz('wagenheber'), HE = bausatz(); HE.kiste(0, 0, -0.62, 0.05, 0.05, 1.24, '#e8e8e2').kiste(0, 0, -1.2, 0.3, 0.05, 0.05, '#1c1c20'); const hebel = HE.netz('hebel'); hebel.position.set(0, 0.16, -0.34); heber.add(hebel); halter.add(heber); heber.rotation.y = HM > 0 ? 0 : Math.PI;
  const BK = bausatz(); for (const w of [45, 135, 225, 315]) BK.stange([0, K.hub + 0.16, 0], [Math.sin(w * GRAD) * 0.17, 0.02, Math.cos(w * GRAD) * 0.17], 0.045, '#e0a020'); BK.kiste(0, K.hub + 0.17, 0, 0.13, 0.05, 0.09, '#3a3d44'); const bock0 = BK.netz('bock'), boecke = [[-1, -0.62], [-1, 0.62], [1, -0.62], [1, 0.62]].map(([s, z], i) => { const g = i ? bock0.clone() : bock0; halter.add(g); g.seite = s; g.position.z = z; return g; });
  // Ort eines losen Rads zur Zeit u auf seinem Weg [[Sekunde, x, y, z, gekippt (Grad)], ...]
  const radOrt = (g, weg, u) => { let i = 0; while (i < weg.length - 2 && weg[i + 1][0] <= u) i++; const a = weg[i], b = weg[i + 1], k = weich((u - a[0]) / (b[0] - a[0])), bogen = Math.sin(k * Math.PI) * 0.1; g.position.set(a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k + bogen, a[3] + (b[3] - a[3]) * k); g.rotation.set(0, 0, (a[4] + (b[4] - a[4]) * k) * GRAD); };
  // ... oder vor dem Bauch einer Figur (von der Bühne in die Lage des Autos gerechnet)
  const inAuto = (g, x, z) => { const c = Math.cos(halter.rotation.y), s = Math.sin(halter.rotation.y), dx = x - halter.position.x, dz = z - halter.position.z; g.position.x = dx * c - dz * s; g.position.z = dx * s + dz * c; };
  const radTragen = (g, f) => { inAuto(g, f.x + Math.sin(f.dreh) * 0.42 * f.gross, f.z + Math.cos(f.dreh) * 0.42 * f.gross); g.position.y = 0.98 + Math.sin(f.x * 9 + f.z * 9) * 0.012 - halter.position.y; g.rotation.set(0, f.dreh - halter.rotation.y + Math.PI / 2, 0); };
  const wasch = [q(1.5), q(10)]; // von wann bis wann gewaschen wird
  // Zuschauer am Band, Leute in den Nachbarzelten, Spaziergänger
  const gaeste = [...zuschauerReihe(feld, { a: [-22, -4.1], b: [-9.4, -6.4], zahl: 13, blick: 12, seed: 2 }), ...zuschauerReihe(feld, { a: [8.2, 0.7], b: [17.5, 2.6], zahl: 9, blick: 14 - 90 + 60, seed: 3 })];
  const nah = [[N1(-2.0, 1.9), 60, 3, 'kniet'], [N1(1.9, 2.4), -60, 5, 'hueften'], [N2(2.0, 2.0), -70, 1, 'schaut'], [N2(-2.0, 1.2), 60, 0, 'schraubt']].map(([[x, z], blick, nr, pose]) => { const f = feld.neu({ mechaniker: nr }); f.x = x; f.z = z; f.dreh = blick * GRAD; f.y = 0.03; f.p = pose; return f; });
  const wanderer = [[-30, 9.8, -8.4, 30, -10.6, 0], [26, 0.9, -7.2, -26, -8.2, 9], [-28, 1.0, -7.4, 24, -9.4, 21]].map(([x0, tempo, z0, x1, z1, ab], i) => { const f = feld.neu({ zuschauer: 300 + i * 7 }); f.weg = [x0, z0, x1, z1, tempo > 3 ? 1.25 : tempo * 1.2, ab]; return f; });

  // --- Wasser und Schaum ---
  const wasser = teilchen(szene, K.tropfen, ['#d8f0ff', '#9cd0f4', '#ffffff']), schaum = teilchen(szene, K.schaum, ['#f4faff', '#dcecfa']), flecken = schattenFlecken(szene, 60);
  const fahrt = kamerafahrt(kamera, K.kamera.map((p) => (HM < 0 && p[0] === K.kameraHeck[0] ? K.kameraHeck : p)).map((p) => [p[0] <= 1 ? p[0] * T0 : p[0] - 1 + T0, ...p.slice(1)]), K.bildHoch);
  // Regen, Schnee, Pfützen (M13f): überall, nur nicht unter den Dächern
  const daecher = [[0, 0, X + 0.35, Z + 0.35, FIRST], [1.4, lz, 5.6, 1.4, 3.8], [-5.6, lz, 1.3, 1.3, 3.4], [13.6, -4.4, 4.2, 3.8, 3.2], [-13.6, -9.2, 4.4, 4.2, 3.2], [22.5, -3, 1.4, 4.4, 3.2]];
  const faellt = opt.nass || opt.faellt ? niederschlag(szene, opt.nass ? 'regen' : 'schnee', [-15, 13, -12, 13, 9], daecher, [-X, X, TRAUFE - 0.5, Z + 0.3]) : null;
  const lachen = opt.nass ? pfuetzen(szene, Array.from({ length: BU.wetter.pfuetzen }, (_, i) => (i < 9 ? [-5.5 + i * 1.5, 5.0 + fest(i + 20) * 3.4, 0.45 + fest(i) * 0.6] : i < 17 ? [-20 + (i - 9) * 1.7, -4.6 + fest(i + 20) * 7.5, 0.5 + fest(i) * 0.6] : [7.4 + (i - 17) * 1.25, -0.6 + fest(i + 20) * 5, 0.4 + fest(i) * 0.6])), ZT.wolke ? new THREE.Color(ZT.himmel[4] || ZT.himmel[3]).lerp(new THREE.Color(BU.wetter.pfuetze), nacht ? 0.05 : 0.4) : BU.wetter.pfuetze) : null;
  const duese = new THREE.Vector3(), ziel = new THREE.Vector3();

  // M14: ausbeulen (zwischen Räderwechsel und Haube zu), Rauch aus dem Motorraum bis zur Reparatur
  const HEIL = [4.6, 8.4], raucht = opt.schaden && opt.schaden.motor >= CONFIG.schaden.gelb ? (opt.schaden.motor >= CONFIG.schaden.rot ? 1 : 0.55) : 0, bleibt = opt.danach && opt.danach.motor >= CONFIG.schaden.gelb ? raucht : 0;
  const rauch = raucht ? teilchen(szene, 26, raucht === 1 ? ['#4a4c50', '#5c5e62', '#6e7074'] : ['#c8ccd0', '#b4b8bc', '#dcdfe2']) : null;
  function schadenSchritt(u, nick) {
    const k = klemme((u - q(HEIL[0])) / (q(HEIL[1]) - q(HEIL[0]))); beulen(k); if (k >= 0.5 !== geheilt) { geheilt = k >= 0.5; bild.fertig(geheilt ? opt.danach : opt.schaden); }
    const s = bild.schief; auto.karosse.rotation.x = nick + s.nicken; auto.karosse.rotation.z = s.rollen; auto.karosse.position.y = m.schwerpunktHoehe + s.hub;
    if (rauch) { const st = u < q(5) ? raucht : bleibt, c = Math.cos(halter.rotation.y), si = Math.sin(halter.rotation.y); for (let i = 0; i < rauch.zahl; i++) { const t = (u * 0.45 + fest(i)) % 1, x = (fest(i + 40) - 0.5) * 0.7, z = HM * (ende - 0.75) + (fest(i + 80) - 0.5) * 0.5; rauch.setze(i, halter.position.x + x * c + z * si - t * 0.5, 0.95 + auto.objekt.position.y + t * 1.5, halter.position.z - x * si + z * c - t * 0.2, st > 0 && i < rauch.zahl * (0.4 + 0.6 * st) ? (0.05 + t * 0.16) * (t > 0.8 ? (1 - t) * 5 : 1) : 0); } rauch.fertig(); }
  }
  const S = {
    HEIL: HEIL.map((x) => q(x)), bild, // M14 (Tests): von wann bis wann ausgebeult wird
    raeder, haube, leute, q, klang: serviceKlang(opt.auto),
    szene, kamera, auto, feld, halter, uhr: 0, fertig: false, dreck, T0, FERTIG, faellt, lachen, daecher, get anteil() { return klemme(S.uhr / FERTIG); },
    batterie(an) { auto.batterie(an); },
    schritt(dt) {
      S.uhr += dt; const u = S.uhr; S.fertig = u >= FERTIG; wehen.value = u;
      // Einfahrt: bremst weich ab; Räder drehen mit dem Weg
      const e = 1 - (1 - klemme(u / T0)) ** 2, x = VON * (1 - e), steht = u >= T0, w = Math.atan2(1, STEIL + 2 * BOGEN * x); halter.position.set(x, 0.05 * weich((x + X + 2) / 2), STEIL * x + BOGEN * x * x); halter.rotation.y = w;
      for (const r of auto.raeder) { r.dreh.rotation.x = -x * 1.07 / m.raeder.radius * -1; if (r.vorne) r.lenk.rotation.y = -0.26 * (1 - weich((u - T0 * 0.75) / (T0 * 0.25))) * -1; }
      const nick = steht ? Math.sin((u - T0) * 9) * Math.exp(-(u - T0) * 4) * -0.022 : 0.012 * klemme(u / T0 * 3); auto.karosse.rotation.x = nick; if (beulen) schadenSchritt(u, nick); auto.lichter(u < T0 + 0.4 && u > T0 * 0.35, false); scheinwerfer.intensity = u < T0 + 0.6 ? 12 : 0; auto.lampen(u < T0 + 0.6 ? (dunkel ? 3 : 1) : dunkel ? 2 : 0);
      for (const [f, s] of leute) spiele(f, s, u); // (vor den Rädern: getragene Räder folgen den Leuten)
      // Aufbocken, Haube, Räder
      const hoch = weich((u - q(1.25)) / (q(2.3) - q(1.25))) * (1 - weich((u - q(9.7)) / (q(10.3) - q(9.7)))), pumpt = u > q(1.2) && u < q(2.3); auto.objekt.position.y = hoch * K.hub;
      haube.oeffne(weich((u - q(1.0)) / 0.8) * (1 - weich((u - q(10.1)) / 0.55)) + (u > q(1.7) && u < q(2.3) ? Math.sin((u - q(1.7)) * 16) * 0.02 : 0));
      const hw = weich((u - q(0.5)) / 0.7) * (1 - weich((u - q(10.3)) / 0.6)); heber.position.set(0, 0, -HM * (ende - 0.25 + (1 - hw) * 1.1)); heber.visible = u > T0 && hw > 0.01; hebel.rotation.x = (pumpt ? 0.52 + Math.sin(u * 8) * 0.2 : u < q(1.2) ? 0.7 : 0.3);
      for (const g of boecke) { const k = weich((u - q(2.0)) / 0.5) * (1 - weich((u - q(9.1)) / 0.5)); g.position.x = g.seite * (1.75 - 1.1 * k); g.visible = k > 0.01; }
      for (const R of raeder) {
        const ab = u >= R.alt[0][0], neu = u >= R.neu[2][0]; R.r.lenk.visible = !ab;
        R.a.visible = ab; if (ab) { if (R.traeger && u >= R.bringt) { if (u < q(10.4)) radTragen(R.a, R.traeger); else { inAuto(R.a, ...R.ablage); R.a.position.y = 0.09; R.a.rotation.set(0, 0, -Math.PI / 2); } } else radOrt(R.a, R.alt, u); }
        R.n.visible = R.traeger ? true : u > T0; if (neu) { R.n.position.copy(R.r.lenk.position); R.n.position.y += hoch * K.hub; R.n.rotation.set(0, 0, 0); } else if (R.traeger && u < R.holt) radTragen(R.n, R.traeger); else if (R.traeger && u < R.neu[0][0]) { R.n.position.set(R.neu[0][1], 0.14, R.neu[0][3]); R.n.rotation.set(0, 0, -Math.PI / 2); } else radOrt(R.n, R.neu, u);
      }
      // Waschen
      const a = klemme((u - wasch[0]) / (wasch[1] - wasch[0])), waescht = a > 0 && a < 1; dreck.menge = voll * (1 - a); auto.dreck(dreck);
      spieler.sichtbar = u > T0 + 0.2; if (u < T0 + 0.7) spieler.y = -0.6 * (1 - weich((u - T0 - 0.2) / 0.5));
      for (const f of gaeste) { if (f.mitFahne >= 0) f.haltung('winkt', u * 0.6); else f.haltung(f.art < 0.3 ? 'klatscht' : f.art < 0.5 ? 'schaut' : f.art < 0.62 ? 'winkt' : f.art < 0.8 ? 'hueften' : 'steht', u); }
      for (const f of nah) f.haltung(f.p, u);
      for (const f of wanderer) { const [x0, z0, x1, z1, v, ab] = f.weg, l = Math.hypot(x1 - x0, z1 - z0), s = ((u + ab) * v) % (l + 6), q = Math.min(1, s / l); f.sichtbar = s < l; f.x = x0 + (x1 - x0) * q; f.z = z0 + (z1 - z0) * q; f.dreh = Math.atan2(x1 - x0, z1 - z0); f.haltung('geht', s / 0.62); }
      feld.aktualisiere();
      // Wasserstrahl aus der Lanze, Schaum am Auto
      const L = LANZE, an = waescht && L.haelt >= 0 && u > wasch[0] + 0.2; duese.copy(feld.hand(L, 0.62)); const zl = am(-0.1 * HM + Math.sin(u * 1.9) * 0.5, HM * (-1.75 + Math.sin(u * 1.1) * 0.3), 0); ziel.set(zl.x, 0.85 + Math.sin(u * 2.7) * 0.35, zl.z);
      for (let i = 0; i < wasser.zahl; i++) {
        const t = (u * 2.2 + fest(i)) % 1, streu = 0.07 + t * 0.4, sp = t > 0.72 ? (t - 0.72) * 3.2 : 0;
        wasser.setze(i, duese.x + (ziel.x - duese.x) * Math.min(1, t / 0.72) + (fest(i + 90) - 0.5) * streu - sp * (0.5 + fest(i + 5)) * 0.6, duese.y + (ziel.y - duese.y) * Math.min(1, t / 0.72) + (fest(i + 190) - 0.5) * streu + sp * 0.7 * fest(i + 7) - sp * sp * 0.9, duese.z + (ziel.z - duese.z) * Math.min(1, t / 0.72) + (fest(i + 290) - 0.5) * streu, an ? 0.045 + t * 0.045 : 0);
      }
      for (let i = 0; i < schaum.zahl; i++) { const s = i % 2 ? 1 : -1, l = (u * (0.25 + fest(i) * 0.3) + fest(i + 40)) % 1, g = fest(i + 80), p = am(s * (m.masse.breite / 2 + 0.03), (g - 0.5) * m.masse.laenge * 0.86, 0), z = waescht && i / schaum.zahl < Math.sin(a * Math.PI) * 1.5; schaum.setze(i, p.x, 0.95 - l * 0.85, p.z, z ? 0.05 + fest(i + 9) * 0.06 : 0); }
      wasser.fertig(); schaum.fertig();
      // Schatten unter Autos und Figuren
      flecken.setze(0, halter.position.x, 0.06, halter.position.z, 2.3, 1.25); let i = 1; for (const f of feld.liste) if (i < 60) { flecken.setze(i, f.x, f.y > 0 ? 0.06 : 0.055, f.z, f.sichtbar ? 0.3 : 0); i++; } flecken.fertig();
      fahrt(u); if (faellt) faellt.schritt(u, kamera.position); if (lachen) lachen.schritt(u);
    },
    dispose() { if (bild) bild.dispose(); auto.dispose(); for (const a of andere) a.dispose(); raeumeAuf(szene); },
  };
  S.schritt(0);
  return S;
}
