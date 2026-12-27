// 3D-Figuren aus Klötzchen (M13e): Fahrer, Mechaniker und Zuschauer für Service-Park, Zielrampe und Profil.
//  - Eine Figur ist eine Liste von Quadern, jeder hängt an einem Gelenk (Kopf, Rumpf, Arme, Beine ...). Eine Haltung setzt nur die Winkel.
//  - ALLE Figuren einer Szene stecken in einem einzigen InstancedMesh (Einheitswürfel mal Lage mal Farbe): ein Zeichenaufruf für alle.
//  - Alles ist eine reine Funktion der Zeit (keine Zufallszahl, kein Gedächtnis): Eine Szene kann an jede Stelle springen.
// Farben: CONFIG.rally.figuren. Masse in Metern, die Figur steht mit den Füssen auf y = 0 und schaut nach +z, ihre linke Seite ist +x.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { AUTO_MODELLE } from './autos.js';

const F = CONFIG.rally.figuren;
// --- Gelenke: [Elterngelenk, x, y, z] -------------------------------------------------------------
const WURZEL = 0, BECKEN = 1, RUMPF = 2, KOPF = 3, ARM_L = 4, HAND_L = 5, ARM_R = 6, HAND_R = 7, BEIN_L = 8, FUSS_L = 9, BEIN_R = 10, FUSS_R = 11, ZOPF = 12, DING_R = 13, DING_L = 14, OBEN = 15;
const GELENKE = [
  [-1, 0, 0, 0], [WURZEL, 0, 0.84, 0], [BECKEN, 0, 0.05, 0], [RUMPF, 0, 0.55, 0],
  [RUMPF, 0.245, 0.47, 0], [ARM_L, 0, -0.25, 0], [RUMPF, -0.245, 0.47, 0], [ARM_R, 0, -0.25, 0],
  [BECKEN, 0.1, 0, 0], [BEIN_L, 0, -0.4, 0], [BECKEN, -0.1, 0, 0], [BEIN_R, 0, -0.4, 0],
  [KOPF, 0, 0.36, -0.1], [HAND_R, 0, -0.27, 0.02], [HAND_L, 0, -0.27, 0.02], [RUMPF, 0, 1.02, 0.1],
];
const J = GELENKE.length, W = J * 3, WERTE = W + 4; // Haltung: je Gelenk rx, ry, rz; dann Becken tiefer, Sprung, vor, seitlich
const TIEF = W, SPRUNG = W + 1, VOR = W + 2, SEIT = W + 3, G = Math.PI / 180;

// --- Haltungen: schreiben Winkel (Grad) in a. t = Sekunden, p = Versatz der Figur (damit nicht alle im Takt zappeln) ---
const setz = (a, g, x, y = 0, z = 0) => { a[g * 3] = x; a[g * 3 + 1] = y; a[g * 3 + 2] = z; };
const S = Math.sin, C = Math.cos;
export const POSEN = {
  steht(a, t, p) { const s = S(t * 1.6 + p * 7); setz(a, ARM_L, 4 + s * 2, 0, 9); setz(a, ARM_R, 4 - s * 2, 0, -9); setz(a, HAND_L, -14); setz(a, HAND_R, -14); setz(a, KOPF, 0, S(t * 0.5 + p * 9) * 14); setz(a, RUMPF, 1 + s); setz(a, BEIN_L, 0, 0, 3); setz(a, BEIN_R, 0, 0, -3); },
  // Arme verschränkt, schaut zu
  schaut(a, t, p) { const s = S(t * 1.3 + p * 7); setz(a, ARM_L, -30 + s, -42, 4); setz(a, ARM_R, -34 - s, 42, -4); setz(a, HAND_L, -82, 0, 0); setz(a, HAND_R, -76, 0, 0); setz(a, KOPF, 4, S(t * 0.6 + p * 5) * 18); setz(a, RUMPF, s); setz(a, BEIN_L, 0, 0, 5); setz(a, BEIN_R, 0, 0, -5); },
  // Hände in den Hüften
  hueften(a, t, p) { const s = S(t * 1.4 + p * 7); setz(a, ARM_L, 12, 30, 44); setz(a, ARM_R, 12, -30, -44); setz(a, HAND_L, -20, 0, -92); setz(a, HAND_R, -20, 0, 92); setz(a, KOPF, s * 2, S(t * 0.5 + p * 6) * 16); setz(a, RUMPF, s); setz(a, BEIN_L, 0, 0, 7); setz(a, BEIN_R, 0, 0, -7); },
  jubelt(a, t, p) {
    const w = t * 8.5 + p * 6.3, h = Math.abs(S(w / 2)), s = S(w); a[SPRUNG] = h * h * 0.13; const k = (1 - h) * 16;
    setz(a, ARM_L, -8, 0, 158 + s * 13); setz(a, ARM_R, -8, 0, -158 + s * 13); setz(a, HAND_L, -16, 0, 10); setz(a, HAND_R, -16, 0, -10); setz(a, KOPF, -13, s * 7); setz(a, RUMPF, -3, s * 6); a[TIEF] = k * 0.0009;
    setz(a, BEIN_L, -k, 0, 7); setz(a, BEIN_R, -k, 0, -7); setz(a, FUSS_L, k * 2); setz(a, FUSS_R, k * 2);
  },
  // eine Faust in die Luft, die andere an der Hüfte
  faust(a, t, p) { const w = t * 7 + p * 5, s = S(w); setz(a, ARM_R, -10, 0, -160 - s * 9); setz(a, HAND_R, -22 + s * 18); setz(a, ARM_L, 12, 30, 44); setz(a, HAND_L, -20, 0, -92); setz(a, KOPF, -9, -9 + s * 4); setz(a, RUMPF, -2, s * 4, 3); setz(a, BEIN_L, 0, 0, 8); setz(a, BEIN_R, 0, 0, -8); a[SPRUNG] = Math.max(0, s) * 0.035; },
  klatscht(a, t, p) { const s = S(t * 13 + p * 8), o = 13 + 13 * s; setz(a, ARM_L, -48, -22 + o, 6); setz(a, ARM_R, -48, 22 - o, -6); setz(a, HAND_L, -52, -20 + o * 0.6); setz(a, HAND_R, -52, 20 - o * 0.6); setz(a, KOPF, -2, S(t * 0.8 + p * 4) * 10); setz(a, RUMPF, 2, 0, S(t * 2.2 + p) * 2); setz(a, BEIN_L, 0, 0, 4); setz(a, BEIN_R, 0, 0, -4); },
  winkt(a, t, p) { const s = S(t * 8 + p * 6); setz(a, ARM_R, -6, 0, -140); setz(a, HAND_R, -8, 0, -14 + s * 30); setz(a, ARM_L, 5, 0, 10); setz(a, HAND_L, -16); setz(a, KOPF, -4, S(t + p * 3) * 12); setz(a, RUMPF, 0, 0, 3); setz(a, BEIN_L, 0, 0, 5); setz(a, BEIN_R, 0, 0, -5); },
  pokal(a, t) { const s = S(t * 4), h = Math.max(0, S(t * 4)); setz(a, ARM_L, -168, 0, 3); setz(a, ARM_R, -168, 0, -3); setz(a, HAND_L, -8, 0, -16); setz(a, HAND_R, -8, 0, 16); setz(a, KOPF, -20, s * 6); setz(a, RUMPF, -3, s * 5); setz(a, BEIN_L, 0, 0, 8); setz(a, BEIN_R, 0, 0, -8); a[SPRUNG] = h * 0.05; },
  // Sprudelflasche: erst schütteln (Daumen drauf), dann spritzen (Haltung "spritzt")
  schuettelt(a, t, p) { const s = S(t * 24 + p); setz(a, ARM_R, -62 + s * 13, 20, 0); setz(a, HAND_R, -62 + s * 10); setz(a, ARM_L, -56 + s * 13, -26, 0); setz(a, HAND_L, -66 + s * 10); setz(a, KOPF, 6, S(t * 2 + p) * 10); setz(a, RUMPF, 5, s * 2); setz(a, BEIN_L, -6, 0, 8); setz(a, BEIN_R, -6, 0, -8); setz(a, FUSS_L, 10); setz(a, FUSS_R, 10); },
  spritzt(a, t, p) { const s = S(t * 2.6 + p * 6); setz(a, ARM_R, -112 + s * 8, 14, 0); setz(a, HAND_R, -22); setz(a, ARM_L, -104 + s * 8, -22, 0); setz(a, HAND_L, -30); setz(a, KOPF, -10, s * 12); setz(a, RUMPF, -9, s * 26); setz(a, BEIN_L, -4, 0, 9); setz(a, BEIN_R, 4, 0, -9); },
  // t zählt hier in Schritten: so passen die Beine zum Weg
  geht(a, t) { const s = S(t * Math.PI), c = C(t * Math.PI), k = Math.max(0, c), l = Math.max(0, -c); setz(a, BEIN_L, -s * 27); setz(a, BEIN_R, s * 27); setz(a, FUSS_L, 6 + k * 38); setz(a, FUSS_R, 6 + l * 38); setz(a, ARM_L, s * 24, 0, 6); setz(a, ARM_R, -s * 24, 0, -6); setz(a, HAND_L, -20); setz(a, HAND_R, -20); setz(a, RUMPF, 4, s * 5); setz(a, KOPF, -3); setz(a, ZOPF, 12 + Math.abs(s) * 14); a[SPRUNG] = Math.abs(c) * 0.025; },
  // trägt etwas vor dem Bauch (Rad, Kiste)
  traegt(a, t) { POSEN.geht(a, t); setz(a, ARM_L, -34, -6, 10); setz(a, ARM_R, -34, 6, -10); setz(a, HAND_L, -48); setz(a, HAND_R, -48); setz(a, RUMPF, -5); },
  // steht da und hält etwas vor dem Bauch
  haelt(a, t, p) { POSEN.traegt(a, 0); setz(a, BEIN_L, 0, 0, 4); setz(a, BEIN_R, 0, 0, -4); setz(a, FUSS_L, 0); setz(a, FUSS_R, 0); setz(a, KOPF, -3, S(t * 0.7 + p) * 16); a[SPRUNG] = 0; },
  // kniet (auf dem rechten Knie) und arbeitet mit beiden Händen vor sich
  kniet(a, t, p) { const s = S(t * 9 + p * 5), l = S(t * 1.7 + p); a[TIEF] = 0.4; setz(a, BEIN_L, -88, 0, 12); setz(a, FUSS_L, 86); setz(a, BEIN_R, 4, 0, -4); setz(a, FUSS_R, 84); setz(a, RUMPF, 16 + l * 2); setz(a, ARM_L, -58, 4, 8); setz(a, HAND_L, -26 + s * 3); setz(a, ARM_R, -60 + s * 7, -4, -8); setz(a, HAND_R, -26 - s * 9); setz(a, KOPF, 4, l * 7); },
  // beugt sich über den Motor
  schraubt(a, t, p) { const s = S(t * 7 + p * 5), l = S(t * 1.3 + p); setz(a, RUMPF, 50 + l * 3); setz(a, KOPF, -8 + l * 4, S(t * 0.9 + p) * 12); setz(a, ARM_L, -52, 0, 14); setz(a, HAND_L, -34 + l * 6); setz(a, ARM_R, -62 + s * 9, 0, -10); setz(a, HAND_R, -34 - s * 12, s * 14); setz(a, BEIN_L, -10, 0, 7); setz(a, BEIN_R, 8, 0, -7); setz(a, FUSS_L, 12); setz(a, FUSS_R, 4); a[TIEF] = 0.02; a[VOR] = -0.08; },
  // wischt mit dem Schwamm
  wischt(a, t, p) { const w = t * 6 + p * 5, s = S(w), c = C(w); setz(a, RUMPF, 15 + c * 3, s * 7); setz(a, ARM_R, -68 + c * 17, s * 20, -4); setz(a, HAND_R, -18 - c * 7); setz(a, ARM_L, -20, 0, 14); setz(a, HAND_L, -34); setz(a, KOPF, 4, s * 5); setz(a, BEIN_L, -9, 0, 6); setz(a, BEIN_R, 7, 0, -6); setz(a, FUSS_L, 10); a[SEIT] = s * 0.07; },
  // Hochdruckreiniger: Lanze in beiden Händen
  strahlt(a, t, p) { const s = S(t * 1.9 + p * 5), c = C(t * 3.1 + p); setz(a, RUMPF, 7, s * 15); setz(a, ARM_R, -30 + c * 5, 6, -10); setz(a, HAND_R, -62); setz(a, ARM_L, -52 + c * 5, -24, 4); setz(a, HAND_L, -34); setz(a, KOPF, 7, s * 5); setz(a, BEIN_L, -13, 0, 7); setz(a, BEIN_R, 12, 0, -7); setz(a, FUSS_L, 13); setz(a, FUSS_R, 3); a[TIEF] = 0.015; },
  // Wagenheber: pumpt am langen Hebel
  pumpt(a, t) { const s = S(t * 8); setz(a, RUMPF, 34 + s * 11); setz(a, ARM_L, -58 + s * 11, -8, 0); setz(a, ARM_R, -58 + s * 11, 8, 0); setz(a, HAND_L, -14); setz(a, HAND_R, -14); setz(a, KOPF, -16); setz(a, BEIN_L, -15, 0, 6); setz(a, BEIN_R, 13, 0, -6); setz(a, FUSS_L, 16); setz(a, FUSS_R, 3); a[TIEF] = 0.02; },
  // springt (aufs Dach): Arme hoch, Knie angezogen
  springt(a) { setz(a, ARM_L, -30, 0, 120); setz(a, ARM_R, -30, 0, -120); setz(a, BEIN_L, -52, 0, 6); setz(a, FUSS_L, 74); setz(a, BEIN_R, -24, 0, -6); setz(a, FUSS_R, 58); setz(a, RUMPF, 14); setz(a, KOPF, -12); },
  // Daumen hoch
  daumen(a, t, p) { const s = S(t * 6 + p * 4); setz(a, ARM_R, -42 + s * 4, 0, -16); setz(a, HAND_R, -56); setz(a, ARM_L, 12, 30, 44); setz(a, HAND_L, -20, 0, -92); setz(a, KOPF, -3, S(t * 0.8 + p) * 9, 3); setz(a, RUMPF, -2, 4); setz(a, BEIN_L, 0, 0, 6); setz(a, BEIN_R, 0, 0, -6); a[SPRUNG] = Math.max(0, s) * 0.012; },
};

// --- Bausteine: ein Quader = [Gelenk, x, y, z, breit, hoch, tief, Farbe, Ding?] (Mitte, relativ zum Gelenk). Ding = nur sichtbar, wenn die Figur es hält ---
// Grundkörper: f = { anzug, dunkel, streifen, haut, schuh, handschuh, hose, gurt }, fein = Einzelheiten (Zuschauer: ohne), schmal = Fahrerin
function koerper(l, f, { fein = true, schmal = false } = {}) {
  const b = schmal ? 0.36 : 0.41, hose = f.hose || f.anzug, seite = f.dunkel || f.anzug, hand = f.handschuh || f.haut;
  l.push([RUMPF, 0, 0.33, 0, b, 0.33, 0.24, f.anzug], [RUMPF, 0, 0.09, 0, b - (schmal ? 0.07 : 0.02), 0.2, 0.21, f.anzug], [BECKEN, 0, 0.0, 0, schmal ? 0.35 : 0.36, 0.14, 0.22, hose]);
  for (const [s, arm, u, bein, fuss] of [[1, ARM_L, HAND_L, BEIN_L, FUSS_L], [-1, ARM_R, HAND_R, BEIN_R, FUSS_R]]) {
    l.push([arm, 0, -0.1, 0, 0.13, 0.3, 0.14, f.aermel || f.anzug], [u, 0, -0.1, 0, 0.115, 0.22, 0.125, f.aermel || f.anzug], [u, 0, -0.255, 0.01, 0.105, 0.11, 0.115, hand]);
    l.push([bein, 0, -0.19, 0, 0.165, 0.42, 0.18, hose], [fuss, 0, -0.17, 0, 0.145, 0.34, 0.16, hose], [fuss, 0, -0.39, 0.035, 0.15, 0.1, 0.25, f.schuh]);
    if (!fein) continue;
    l.push([arm, s * 0.055, -0.09, 0, 0.04, 0.3, 0.09, seite], [bein, s * 0.075, -0.19, 0, 0.03, 0.4, 0.09, seite], [fuss, s * 0.065, -0.17, 0, 0.03, 0.32, 0.08, seite]); // Seitenstreifen
  }
  if (fein && f.gurt) l.push([RUMPF, 0, 0.005, 0, b - 0.03, 0.05, 0.235, f.gurt], [RUMPF, 0, 0.005, 0.12, 0.06, 0.055, 0.02, '#d8dade']);
  if (fein) l.push([RUMPF, 0, 0.5, 0, 0.17, 0.05, 0.17, f.kragen || seite]);
}
function gesicht(l, f, { brille = null, schnauz = null, bart = null, mund = '#8a3a2c', augen = '#1c1a1e', fein = true } = {}) {
  l.push([KOPF, 0, 0.15, 0, 0.27, 0.28, 0.26, f.haut]);
  if (!fein) { l.push([KOPF, 0.06, 0.17, 0.125, 0.045, 0.05, 0.02, augen], [KOPF, -0.06, 0.17, 0.125, 0.045, 0.05, 0.02, augen]); return; }
  l.push([KOPF, 0, -0.01, 0, 0.13, 0.08, 0.13, f.haut]);
  if (brille) l.push([KOPF, 0.07, 0.185, 0.135, 0.12, 0.085, 0.03, brille[0]], [KOPF, -0.07, 0.185, 0.135, 0.12, 0.085, 0.03, brille[0]], [KOPF, 0, 0.205, 0.137, 0.05, 0.025, 0.03, brille[1]], [KOPF, 0.045, 0.21, 0.152, 0.035, 0.02, 0.005, brille[2]], [KOPF, -0.095, 0.21, 0.152, 0.035, 0.02, 0.005, brille[2]], [KOPF, 0, 0.195, 0.0, 0.29, 0.025, 0.2, brille[1]]);
  else for (const s of [-1, 1]) l.push([KOPF, s * 0.065, 0.175, 0.128, 0.062, 0.05, 0.016, '#f4f2ea'], [KOPF, s * 0.06, 0.173, 0.134, 0.034, 0.048, 0.016, augen]);
  l.push([KOPF, 0, 0.125, 0.14, 0.04, 0.05, 0.035, f.hautDunkel || f.haut]);
  if (schnauz) l.push([KOPF, 0, 0.088, 0.142, 0.15, 0.032, 0.035, schnauz], [KOPF, 0.075, 0.066, 0.138, 0.035, 0.04, 0.03, schnauz], [KOPF, -0.075, 0.066, 0.138, 0.035, 0.04, 0.03, schnauz]);
  else if (mund) l.push([KOPF, 0, 0.066, 0.13, 0.09, 0.022, 0.015, mund]);
  if (bart) l.push([KOPF, 0, 0.03, 0.06, 0.275, 0.07, 0.16, bart], [KOPF, 0, 0.095, 0.136, 0.12, 0.022, 0.015, bart]);
}
const haarKurz = (l, h) => l.push([KOPF, 0, 0.3, -0.015, 0.29, 0.07, 0.28, h], [KOPF, 0, 0.2, -0.12, 0.29, 0.17, 0.06, h], [KOPF, 0.138, 0.235, -0.03, 0.025, 0.09, 0.17, h], [KOPF, -0.138, 0.235, -0.03, 0.025, 0.09, 0.17, h], [KOPF, -0.03, 0.29, 0.125, 0.2, 0.045, 0.03, h]);
const haarLang = (l, h) => l.push([KOPF, 0, 0.3, -0.01, 0.3, 0.075, 0.29, h], [KOPF, 0, 0.16, -0.125, 0.3, 0.27, 0.07, h], [KOPF, 0.143, 0.19, -0.04, 0.03, 0.2, 0.19, h], [KOPF, -0.143, 0.19, -0.04, 0.03, 0.2, 0.19, h], [KOPF, 0.05, 0.285, 0.13, 0.17, 0.05, 0.03, h], [KOPF, -0.09, 0.265, 0.13, 0.09, 0.06, 0.03, h]);
const zopf = (l, h, band) => l.push([ZOPF, 0, 0.0, 0, 0.13, 0.05, 0.13, band], [ZOPF, 0, 0.065, -0.03, 0.17, 0.1, 0.17, h], [ZOPF, 0, 0.01, -0.13, 0.15, 0.16, 0.11, h], [ZOPF, 0, -0.14, -0.16, 0.14, 0.18, 0.1, h], [ZOPF, 0, -0.28, -0.16, 0.1, 0.13, 0.08, h], [ZOPF, 0, -0.36, -0.16, 0.055, 0.06, 0.05, h]);
// Kappe (Schirm nach vorn) oder Wollmütze mit Bommel
const kappe = (l, f, schirm = f) => l.push([KOPF, 0, 0.315, -0.005, 0.295, 0.095, 0.295, f], [KOPF, 0, 0.283, 0.19, 0.24, 0.03, 0.14, schirm]);
const wollmuetze = (l, f, rand) => l.push([KOPF, 0, 0.33, -0.005, 0.28, 0.1, 0.28, f], [KOPF, 0, 0.27, -0.005, 0.3, 0.06, 0.3, rand], [KOPF, 0, 0.41, -0.005, 0.09, 0.08, 0.09, rand]);

// Was eine Figur in den Händen halten kann (sichtbar nur, wenn sie es gerade hält)
export const DINGE = ['schwamm', 'lanze', 'schluessel', 'schrauber', 'flasche', 'pokal', 'daumen', 'klemmbrett', 'lappen', 'fahne', 'fahneCH'];
const DING_TEILE = {
  schwamm: [[DING_R, 0, -0.02, 0.05, 0.15, 0.09, 0.11, '#ffd23c'], [DING_R, 0, -0.075, 0.05, 0.13, 0.025, 0.1, '#f4f8ff']],
  lanze: [[DING_R, 0, -0.03, 0.02, 0.05, 0.14, 0.09, '#2a2c32'], [DING_R, 0, -0.34, 0.03, 0.035, 0.5, 0.035, '#9aa0a8'], [DING_R, 0, -0.6, 0.03, 0.06, 0.06, 0.06, '#e8b020']],
  schluessel: [[DING_R, 0, -0.1, 0.02, 0.035, 0.24, 0.025, '#d8dce2'], [DING_R, 0, -0.23, 0.02, 0.08, 0.05, 0.03, '#d8dce2']],
  schrauber: [[DING_R, 0, -0.02, 0.02, 0.07, 0.12, 0.09, '#2a2c32'], [DING_R, 0, -0.1, 0.04, 0.1, 0.12, 0.13, '#d8a018'], [DING_R, 0, -0.2, 0.04, 0.045, 0.1, 0.045, '#c9ced6']],
  flasche: [[DING_R, 0, 0.03, 0.05, 0.095, 0.2, 0.095, '#1e6a3a'], [DING_R, 0, -0.03, 0.05, 0.1, 0.07, 0.1, '#f0e6c0'], [DING_R, 0, -0.12, 0.05, 0.045, 0.12, 0.045, '#1e6a3a'], [DING_R, 0, -0.18, 0.05, 0.055, 0.04, 0.055, '#e8c040']],
  pokal: [[OBEN, 0, -0.06, 0, 0.17, 0.08, 0.17, '#3a2c20'], [OBEN, 0, 0.0, 0, 0.12, 0.05, 0.12, '#c8901c'], [OBEN, 0, 0.06, 0, 0.055, 0.1, 0.055, '#e8b428'], [OBEN, 0, 0.13, 0, 0.17, 0.06, 0.17, '#ffd23c'], [OBEN, 0, 0.23, 0, 0.25, 0.17, 0.25, '#ffd23c'], [OBEN, 0, 0.325, 0, 0.29, 0.035, 0.29, '#ffeb8a'], [OBEN, -0.06, 0.23, 0.127, 0.04, 0.13, 0.01, '#fff6c8'], [OBEN, 0.17, 0.27, 0, 0.1, 0.03, 0.04, '#e8b428'], [OBEN, 0.21, 0.22, 0, 0.03, 0.1, 0.04, '#e8b428'], [OBEN, 0.16, 0.17, 0, 0.09, 0.03, 0.04, '#e8b428'], [OBEN, -0.17, 0.27, 0, 0.1, 0.03, 0.04, '#e8b428'], [OBEN, -0.21, 0.22, 0, 0.03, 0.1, 0.04, '#e8b428'], [OBEN, -0.16, 0.17, 0, 0.09, 0.03, 0.04, '#e8b428']],
  daumen: [[DING_R, 0, 0.0, 0.1, 0.05, 0.05, 0.12, '#3a3d44']],
  klemmbrett: [[DING_L, -0.03, 0.03, 0.1, 0.24, 0.02, 0.3, '#8a6238'], [DING_L, -0.03, 0.042, 0.1, 0.2, 0.01, 0.26, '#f4f4ee']],
  lappen: [[DING_R, 0, -0.05, 0.03, 0.12, 0.13, 0.04, '#e8e4d8']],
  fahne: [[DING_R, 0, 0.16, 0.0, 0.025, 0.95, 0.025, '#c8b48a'], [DING_R, 0, -0.27, 0.19, 0.015, 0.26, 0.36, '#ffd23c'], [DING_R, 0, -0.27, 0.19, 0.02, 0.08, 0.36, '#d8402c']],
  fahneCH: [[DING_R, 0, 0.16, 0.0, 0.025, 0.95, 0.025, '#c8b48a'], [DING_R, 0, -0.27, 0.19, 0.015, 0.32, 0.34, '#d8281e'], [DING_R, 0, -0.27, 0.19, 0.022, 0.2, 0.065, '#ffffff'], [DING_R, 0, -0.27, 0.19, 0.022, 0.065, 0.2, '#ffffff']],
};

// --- Die 5 Looks des Spielers ----------------------------------------------------------------------
export const LOOKS = ['fahrer', 'fahrerin', 'helm', 'retro', 'kuh'];
const LOOK = {
  fahrer(l) {
    const f = F.fahrer; koerper(l, f); gesicht(l, f); haarKurz(l, f.haar);
    l.push([RUMPF, 0, 0.36, 0.115, 0.415, 0.075, 0.03, f.streifen], [RUMPF, 0, 0.36, -0.115, 0.415, 0.075, 0.03, f.streifen], [RUMPF, 0, 0.2, 0.122, 0.025, 0.4, 0.012, f.dunkel], [RUMPF, 0.12, 0.45, 0.122, 0.1, 0.055, 0.012, '#ffd23c']);
  },
  fahrerin(l) {
    const f = F.fahrerin; koerper(l, f, { schmal: true }); gesicht(l, f, { mund: '#c8404c' }); haarLang(l, f.haar); zopf(l, f.haar, f.streifen);
    l.push([RUMPF, 0.09, 0.32, 0.117, 0.09, 0.36, 0.02, f.streifen], [RUMPF, 0.03, 0.32, 0.116, 0.035, 0.36, 0.02, '#f4f4ee'], [RUMPF, 0.09, 0.32, -0.117, 0.09, 0.36, 0.02, f.streifen], [RUMPF, 0.03, 0.32, -0.116, 0.035, 0.36, 0.02, '#f4f4ee'], [RUMPF, -0.1, 0.42, 0.122, 0.09, 0.05, 0.012, '#f4f4ee']);
    for (const [u, s] of [[HAND_L, 1], [HAND_R, -1]]) l.push([u, 0, -0.18, 0, 0.125, 0.04, 0.135, f.streifen], [KOPF, s * 0.145, 0.11, 0.02, 0.02, 0.03, 0.03, '#ffd23c']);
  },
  helm(l) {
    const f = F.helm; koerper(l, f);
    l.push([KOPF, 0, 0.17, 0, 0.36, 0.33, 0.36, f.schale], [KOPF, 0, 0.35, -0.01, 0.29, 0.05, 0.29, f.schale], [KOPF, 0, 0.05, 0.17, 0.27, 0.12, 0.07, f.schale], [KOPF, 0, 0.055, 0.21, 0.13, 0.04, 0.012, f.visierRand], // Schale, Kinn, Lüftung
      [KOPF, 0, 0.19, 0.165, 0.31, 0.13, 0.06, f.visier], [KOPF, 0.17, 0.19, 0.08, 0.035, 0.12, 0.17, f.visier], [KOPF, -0.17, 0.19, 0.08, 0.035, 0.12, 0.17, f.visier], [KOPF, -0.07, 0.215, 0.197, 0.12, 0.035, 0.008, f.glanz], [KOPF, 0.09, 0.17, 0.197, 0.05, 0.025, 0.008, f.glanz],
      [KOPF, 0, 0.355, -0.01, 0.09, 0.055, 0.31, f.streifen], [KOPF, 0, 0.28, 0.176, 0.09, 0.07, 0.02, f.streifen], [KOPF, 0, 0.2, -0.18, 0.09, 0.27, 0.02, f.streifen], [KOPF, 0, 0.1, -0.01, 0.37, 0.045, 0.35, f.streifen]);
    l.push([RUMPF, 0, 0.42, 0.115, 0.415, 0.05, 0.03, f.streifen], [RUMPF, 0, 0.3, 0.117, 0.415, 0.09, 0.025, f.dunkel], [RUMPF, 0, 0.36, -0.115, 0.415, 0.1, 0.03, f.dunkel]);
  },
  retro(l) {
    const f = F.retro; koerper(l, f, { fein: false }); gesicht(l, f, { brille: f.brille, schnauz: f.haar, mund: null });
    haarLang(l, f.haar); l.push([KOPF, 0, 0.35, -0.02, 0.24, 0.06, 0.22, f.haar], [KOPF, 0, 0.02, -0.13, 0.26, 0.12, 0.08, f.haar], [KOPF, 0, 0.335, 0.12, 0.27, 0.06, 0.06, f.haar]); // Fönfrisur, hinten lang
    f.streifen.forEach((c, i) => { l.push([RUMPF, 0, 0.42 - i * 0.075, 0, 0.42, 0.075, 0.25, c]); for (const a of [ARM_L, ARM_R]) l.push([a, 0, -0.02 - i * 0.055, 0, 0.14, 0.055, 0.15, c]); });
    l.push([RUMPF, 0, 0.27, 0.13, 0.022, 0.46, 0.01, '#e8e4d8'], [RUMPF, 0, 0.49, 0.02, 0.24, 0.09, 0.2, f.anzug], [RUMPF, 0, 0.465, 0.115, 0.1, 0.07, 0.03, '#f4f4ee'], [RUMPF, 0, 0.0, 0, 0.42, 0.06, 0.25, f.dunkel]);
    for (const u of [HAND_L, HAND_R]) l.push([u, 0, -0.19, 0, 0.125, 0.045, 0.135, f.dunkel]);
    for (const u of [FUSS_L, FUSS_R]) l.push([u, 0, -0.375, 0.04, 0.156, 0.025, 0.2, '#d8402c']);
  },
  kuh(l) {
    const f = F.kuh; koerper(l, { ...f, handschuh: f.fleck, schuh: f.fleck }, { fein: false }); gesicht(l, f);
    // Kapuze: rund ums Gesicht, Ohren, Hörnli, rosa Schnauze als Schild
    l.push([KOPF, 0, 0.335, -0.02, 0.36, 0.08, 0.34, f.anzug], [KOPF, 0, 0.15, -0.15, 0.36, 0.36, 0.08, f.anzug], [KOPF, 0.165, 0.15, -0.03, 0.05, 0.36, 0.28, f.anzug], [KOPF, -0.165, 0.15, -0.03, 0.05, 0.36, 0.28, f.anzug], [KOPF, 0, -0.03, 0.0, 0.34, 0.06, 0.3, f.anzug]);
    l.push([KOPF, 0.1, 0.36, 0.03, 0.17, 0.06, 0.2, f.fleck], [KOPF, -0.172, 0.2, -0.06, 0.05, 0.17, 0.2, f.fleck], [KOPF, 0.09, 0.08, -0.17, 0.16, 0.17, 0.055, f.fleck], [KOPF, 0, 0.345, 0.17, 0.2, 0.075, 0.1, f.rosa], [KOPF, 0.05, 0.35, 0.222, 0.035, 0.03, 0.01, '#a85a64'], [KOPF, -0.05, 0.35, 0.222, 0.035, 0.03, 0.01, '#a85a64']);
    for (const s of [-1, 1]) l.push([KOPF, s * 0.25, 0.3, -0.03, 0.15, 0.075, 0.1, s > 0 ? f.fleck : f.anzug], [KOPF, s * 0.25, 0.295, 0.022, 0.11, 0.045, 0.012, f.rosa], [KOPF, s * 0.115, 0.415, -0.03, 0.055, 0.09, 0.055, f.horn], [KOPF, s * 0.15, 0.475, -0.03, 0.045, 0.07, 0.045, f.hornSpitze]);
    // Flecken, Euter, Glocke, Schwanz
    l.push([RUMPF, 0.1, 0.36, 0.115, 0.17, 0.17, 0.03, f.fleck], [RUMPF, -0.14, 0.17, 0.1, 0.13, 0.13, 0.03, f.fleck], [RUMPF, -0.09, 0.35, -0.115, 0.2, 0.21, 0.03, f.fleck], [RUMPF, 0.12, 0.13, -0.1, 0.13, 0.12, 0.03, f.fleck], [ARM_L, 0.03, -0.1, 0, 0.09, 0.13, 0.15, f.fleck], [HAND_R, -0.02, -0.1, 0, 0.09, 0.1, 0.135, f.fleck], [BEIN_R, -0.03, -0.17, 0.01, 0.12, 0.17, 0.18, f.fleck], [FUSS_L, 0.02, -0.13, 0, 0.12, 0.13, 0.17, f.fleck], [BEIN_L, 0.02, -0.3, -0.02, 0.14, 0.1, 0.16, f.fleck],
      [BECKEN, 0, 0.02, 0.115, 0.17, 0.12, 0.06, f.rosa], [BECKEN, 0.045, -0.05, 0.13, 0.03, 0.05, 0.03, '#e88a96'], [BECKEN, -0.045, -0.05, 0.13, 0.03, 0.05, 0.03, '#e88a96'],
      [RUMPF, 0, 0.485, 0.0, 0.25, 0.045, 0.27, f.riemen], [RUMPF, 0, 0.42, 0.155, 0.1, 0.09, 0.07, f.glocke], [RUMPF, 0, 0.37, 0.155, 0.13, 0.035, 0.09, f.glocke], [RUMPF, 0, 0.345, 0.155, 0.035, 0.03, 0.035, '#6a4a10'],
      [BECKEN, 0.04, -0.09, -0.13, 0.035, 0.3, 0.035, f.anzug], [BECKEN, 0.04, -0.27, -0.13, 0.07, 0.1, 0.07, f.fleck]);
  },
};

// Die sieben Gegner: Farben je Auto (CONFIG.rally.figuren.anzug), Kopf je Fahrer (CONFIG.rally.fahrer[].figur)
function gegnerTeile(l, g) {
  const [hell, dunkel] = F.anzug[g.auto] || F.anzug.rt4, k = g.figur || {}, f = { anzug: hell, dunkel, streifen: dunkel, haut: k.haut || '#e8ba94', hautDunkel: k.hautDunkel || '#c8966f', schuh: '#1c1c20', handschuh: '#2a2c32', gurt: '#2a2c32' };
  koerper(l, f, { schmal: !!k.frau }); gesicht(l, f, { bart: k.bart, schnauz: k.schnauz, mund: k.schnauz ? null : k.frau ? '#c0484c' : '#8a3a2c' });
  if (k.frau) { haarLang(l, k.haar); if (k.zopf) zopf(l, k.haar, dunkel); } else if (!k.kappe) haarKurz(l, k.haar);
  if (k.kappe) { l.push([KOPF, 0, 0.18, -0.12, 0.285, 0.16, 0.05, k.haar]); kappe(l, k.kappe); }
  l.push([RUMPF, 0, 0.38, 0.115, k.frau ? 0.365 : 0.415, 0.06, 0.03, dunkel], [RUMPF, 0, 0.38, -0.115, k.frau ? 0.365 : 0.415, 0.06, 0.03, dunkel], [RUMPF, 0, 0.2, 0.122, 0.022, 0.4, 0.012, dunkel], [RUMPF, 0.11, 0.46, 0.122, 0.09, 0.05, 0.012, '#ffd23c']);
}
// Mechaniker nr: Team-Overall mit Leuchtstreifen, Kappe, manche mit Bart, Schnauz oder Pferdeschwanz
function mechanikerTeile(l, nr) {
  const m = F.mechaniker, k = m.koepfe[nr % m.koepfe.length], f = { ...m, haut: k.haut, hautDunkel: k.hautDunkel };
  koerper(l, f, { schmal: !!k.zopf }); gesicht(l, f, { bart: k.bart, schnauz: k.schnauz, mund: k.schnauz ? null : '#8a3a2c' });
  l.push([KOPF, 0, 0.19, -0.115, 0.285, 0.18, 0.05, k.haar]); kappe(l, m.kappe, m.schirm); if (k.zopf) l.push([ZOPF, 0, -0.18, -0.13, 0.13, 0.1, 0.1, k.haar], [ZOPF, 0, -0.32, -0.14, 0.11, 0.2, 0.08, k.haar]); // (unter der Kappe heraus)
  l.push([RUMPF, 0, 0.3, 0, 0.42, 0.045, 0.25, m.streifen], [RUMPF, 0.12, 0.3, 0.005, 0.045, 0.34, 0.25, m.streifen], [RUMPF, -0.12, 0.3, 0.005, 0.045, 0.34, 0.25, m.streifen], [KOPF, 0, 0.325, 0.145, 0.08, 0.05, 0.01, '#ffd23c']);
  for (const u of [FUSS_L, FUSS_R]) l.push([u, 0, -0.12, 0, 0.155, 0.045, 0.17, m.streifen]);
}
// Zuschauer nr: Jacke, Hose, Mütze oder Haare, wenige Quader (es sind viele)
function zuschauerTeile(l, nr) {
  const z = F.zuschauer, n = (k) => { const s = S(nr * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); }, aus = (li, k) => li[Math.floor(n(k) * li.length)];
  const jacke = aus(z.jacken, 1), f = { anzug: jacke, haut: aus(z.haut, 2), hose: aus(z.hosen, 3), schuh: '#2a2624' }, haar = aus(z.haare, 4), art = n(5);
  koerper(l, f, { fein: false, schmal: n(6) < 0.45 }); gesicht(l, f, { fein: false });
  if (art < 0.4) wollmuetze(l, aus(z.jacken, 7), '#f0ece0'); else if (art < 0.62) kappe(l, aus(z.jacken, 8)); else if (n(6) < 0.45) l.push([KOPF, 0, 0.3, -0.01, 0.3, 0.08, 0.29, haar], [KOPF, 0, 0.15, -0.12, 0.3, 0.3, 0.07, haar]); else l.push([KOPF, 0, 0.3, -0.02, 0.29, 0.08, 0.28, haar], [KOPF, 0, 0.21, -0.12, 0.29, 0.15, 0.05, haar]);
  if (n(9) < 0.4) l.push([RUMPF, 0, 0.485, 0, 0.24, 0.08, 0.27, aus(z.jacken, 10)]); // Schal
  l.push([RUMPF, 0, 0.28, 0.118, 0.03, 0.4, 0.012, '#2a2c32']);
}

// --- Das Feld: alle Figuren einer Szene in einem InstancedMesh ---------------------------------------
// platz = so viele Quader haben höchstens Platz. neu({ look } | { gegner } | { mechaniker } | { zuschauer }) -> Figur
export function baueFigurenFeld(platz = 1200) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), platz);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'figuren';
  const M = mesh.instanceMatrix.array, farbe = new THREE.Color(), liste = [], welt = new Float64Array(J * 12), a0 = new Float64Array(WERTE), a1 = new Float64Array(WERTE);
  mesh.setColorAt(0, farbe.set('#fff')); // (legt die Farben an)

  function neu(wer, { gross = 1, versatz = liste.length * 0.37 } = {}) {
    const l = []; if (wer.look) (LOOK[wer.look] || LOOK.fahrer)(l); else if (wer.gegner) gegnerTeile(l, wer.gegner); else if (wer.mechaniker !== undefined) mechanikerTeile(l, wer.mechaniker); else zuschauerTeile(l, wer.zuschauer || 0);
    for (const d of wer.dinge || []) for (const q of DING_TEILE[d]) l.push([...q, d]);
    const n = l.length, von = mesh.count; if (von + n > platz) throw new Error(`Zu viele Klötzchen für die Figuren (${von + n} von ${platz})`);
    const masse = new Float64Array(n * 6), gelenk = new Uint8Array(n), ding = new Int8Array(n);
    l.forEach((q, i) => { gelenk[i] = q[0]; for (let k = 0; k < 6; k++) masse[i * 6 + k] = q[k + 1]; ding[i] = q[8] ? DINGE.indexOf(q[8]) : -1; mesh.setColorAt(von + i, farbe.set(q[7])); });
    mesh.count = von + n; mesh.instanceColor.needsUpdate = true;
    const fig = { von, n, masse, gelenk, ding, x: 0, y: 0, z: 0, dreh: 0, gross, versatz, sichtbar: true, haelt: -1, haelt2: -1, winkel: new Float64Array(WERTE),
      // Haltung zur Zeit t; mit "vorher" wird weich übergeblendet (k = 0: ganz vorher, 1: ganz neu). tv = Zeit für "vorher" (Schritte beim Gehen)
      haltung(name, t, vorher = null, k = 1, tv = t) {
        const w = fig.winkel; a1.fill(0); POSEN[name](a1, t, versatz);
        if (!vorher || k >= 1) { w.set(a1); return; }
        a0.fill(0); POSEN[vorher](a0, tv, versatz); const s = k * k * (3 - 2 * k); for (let i = 0; i < WERTE; i++) w[i] = a0[i] + (a1[i] - a0[i]) * s;
      },
      nimm(d, e = null) { fig.haelt = d ? DINGE.indexOf(d) : -1; fig.haelt2 = e ? DINGE.indexOf(e) : -1; },
    };
    liste.push(fig); return fig;
  }

  // Lage jedes Gelenks (3 x 4 Matrix, Drehung Y mal X mal Z), dann jeden Quader ins InstancedMesh schreiben
  function rechne(f) {
    const w = f.winkel;
    for (let g = 0; g < J; g++) {
      const v = GELENKE[g], o = g * 12, cx = C(w[g * 3] * G), sx = S(w[g * 3] * G), cy = C(w[g * 3 + 1] * G), sy = S(w[g * 3 + 1] * G), cz = C(w[g * 3 + 2] * G), sz = S(w[g * 3 + 2] * G);
      const r0 = cy * cz + sy * sx * sz, r1 = sy * sx * cz - cy * sz, r2 = sy * cx, r4 = cx * sz, r5 = cx * cz, r6 = -sx, r8 = cy * sx * sz - sy * cz, r9 = sy * sz + cy * sx * cz, r10 = cy * cx;
      if (g === 0) {
        const s = f.gross, cd = C(f.dreh) * s, sd = S(f.dreh) * s; // (die Wurzel dreht nur um die Hochachse)
        welt[0] = cd; welt[1] = 0; welt[2] = sd; welt[3] = f.x + sd * w[VOR] + cd * w[SEIT]; welt[4] = 0; welt[5] = s; welt[6] = 0; welt[7] = f.y + w[SPRUNG] * s; welt[8] = -sd; welt[9] = 0; welt[10] = cd; welt[11] = f.z + cd * w[VOR] - sd * w[SEIT];
        continue;
      }
      const e = v[0] * 12, x = v[1], y = v[2] - (g === BECKEN ? w[TIEF] : 0), z = v[3];
      for (let i = 0; i < 12; i += 4) {
        const a = welt[e + i], b = welt[e + i + 1], c = welt[e + i + 2];
        welt[o + i] = a * r0 + b * r4 + c * r8; welt[o + i + 1] = a * r1 + b * r5 + c * r9; welt[o + i + 2] = a * r2 + b * r6 + c * r10; welt[o + i + 3] = a * x + b * y + c * z + welt[e + i + 3];
      }
    }
    // Füsse auf den Boden stellen: die tiefste Stelle der beiden Sohlen kommt genau auf f.y (plus Sprung). Beim Knien trägt das Knie
    if (w[TIEF] < 0.3) {
      let tief = 1e9; for (let g = FUSS_L; g <= FUSS_R; g += FUSS_R - FUSS_L) { const o = g * 12 + 4; for (let s = -0.09; s < 0.2; s += 0.25) tief = Math.min(tief, -welt[o + 1] * 0.44 + welt[o + 2] * s + welt[o + 3]); }
      const d = f.y + w[SPRUNG] * f.gross - tief; for (let g = 0; g < J; g++) welt[g * 12 + 7] += d;
    }
    const m = f.masse;
    for (let i = 0; i < f.n; i++) {
      const o = f.gelenk[i] * 12, q = i * 6, d = f.ding[i], an = f.sichtbar && (d < 0 || d === f.haelt || d === f.haelt2) ? 1 : 0, b = m[q + 3] * an, h = m[q + 4] * an, t = m[q + 5] * an; let k = (f.von + i) * 16;
      for (let s = 0; s < 3; s++) {
        const r = o + s * 4; M[k + s] = welt[r] * b; M[k + 4 + s] = welt[r + 1] * h; M[k + 8 + s] = welt[r + 2] * t; M[k + 12 + s] = welt[r] * m[q] + welt[r + 1] * m[q + 1] + welt[r + 2] * m[q + 2] + welt[r + 3];
      }
      M[k + 15] = 1;
    }
  }
  const ort = new THREE.Vector3();
  return {
    mesh, liste, neu,
    aktualisiere() { for (let i = 0; i < liste.length; i++) rechne(liste[i]); mesh.instanceMatrix.needsUpdate = true; },
    // Wo ist das Ding in der rechten Hand (Weltkoordinaten)? Für Wasserstrahl und Sprudel. Gibt immer dasselbe Objekt zurück
    hand(f, tiefer = 0) { rechne(f); const o = DING_R * 12; return ort.set(welt[o + 3] - welt[o + 1] * tiefer, welt[o + 7] - welt[o + 5] * tiefer, welt[o + 11] - welt[o + 9] * tiefer); },
    dispose() { mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); },
  };
}
// Der Pokal allein (steht neben den Füssen, wenn der Sieger die Flasche nimmt): legt seine Quader in einen Bausatz, Fuss auf y = 0
export const pokalTeile = (B) => { for (const [, x, y, z, b, h, t, f] of DING_TEILE.pokal) B.kiste(x, y + 0.1, z, b, h, t, f); };
export const gegnerFigur = (name) => { const g = CONFIG.rally.fahrer.find((f) => f.name === name); return g && AUTO_MODELLE[g.auto] ? g : CONFIG.rally.fahrer[0]; };

// --- Drehbuch: eine Figur geht zu Orten und nimmt dort eine Haltung ein -------------------------------
// schritte: [{ ab (Sekunde), x, z, blick (Grad), pose, ding?, ding2?, y? }], der erste gilt von Anfang an. Zwischen zwei Orten geht sie (TEMPO m/s)
const TEMPO = 1.5, SCHRITT_WEITE = 0.62, BLENDE = 0.28;
export function spiele(fig, schritte, uhr) {
  let i = 0; while (i + 1 < schritte.length && schritte[i + 1].ab <= uhr) i++;
  const b = schritte[i], a = i ? schritte[i - 1] : b, seit = uhr - b.ab, dx = b.x - a.x, dz = b.z - a.z, weg = Math.sqrt(dx * dx + dz * dz), dauer = b.dauer ?? weg / (b.tempo || TEMPO), geht = b.traegt ? 'traegt' : 'geht';
  fig.y = b.y || 0;
  if (i && weg > 0.05 && seit < dauer) {
    const k = seit / dauer, s = k * weg; fig.x = a.x + dx * k; fig.z = a.z + dz * k;
    const lauf = Math.atan2(dx, dz), an = Math.min(1, seit / BLENDE), ab = Math.min(1, (dauer - seit) / BLENDE);
    fig.dreh = drehe(drehe(lauf, b.blick * G, 1 - ab), a.blick * G, 1 - an);
    fig.haltung(geht, s / SCHRITT_WEITE, a.pose, an, uhr); fig.nimm(b.unterwegs || null);
  } else {
    fig.x = b.x; fig.z = b.z; const d = i && weg > 0.05 ? dauer : 0, k = i ? Math.min(1, (seit - d) / BLENDE) : 1; fig.dreh = i && d === 0 ? drehe(a.blick * G, b.blick * G, k) : b.blick * G;
    fig.haltung(b.pose, uhr, i ? (d ? geht : a.pose) : null, k, d ? weg / SCHRITT_WEITE : uhr); fig.nimm(b.ding || null, b.ding2 || null);
  }
}
// weich von Winkel a nach b (kürzester Weg)
function drehe(a, b, k) { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k * k * (3 - 2 * k); }
