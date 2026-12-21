// Skifahrer-Bilder (Meilenstein 11c.1): echte Skifahrer im Pixel-Stil statt Strichmännchen, im Code gezeichnet.
// Ein Atlas für alle: 16 Bilder (Seite: Hocke, Schwung A, Schwung B; schräg von vorn und von hinten: links, Mitte, rechts;
// Sturz: 4 Bilder Fall, liegt, 2 Bilder Aufstehen) in drei Stufen, jede für ihre Grösse gezeichnet (nicht hochskaliert):
//   gross  32 px je Bild (Figur ca. 27 px): Helm, Skibrille mit Glanz, Gesicht, Jacke mit Streifen, Handschuhe, Schuhe, Ski, Stöcke
//   mittel 16 px (Figur ca. 14 px): Helm, Brillenband, Jacke mit Ärmelstreifen, Hose, Ski, Stöcke
//   klein   8 px (Figur ca. 7 px): Helm-Punkt, Farbfleck Jacke, dunkle Hose, Ski-Strich
// Ein Bild ist 2 x 2 m gross (Person 1.7 m). Jacke, Streifen, Hose und Helm sind Schlüsselfarben, die der Shader je Skifahrer
// ersetzt (eine Textur, ein Shader, je Skifahrer nur andere Werte: kein Garbage pro Bild). Seitenbilder schauen nach rechts,
// nach links wird gespiegelt. Farben je Skifahrer-Nummer fest (keine Zufälligkeit). Werte: config.js, Block skifahrer.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { leinwand, setze, hexZuRgb } from './pixel.js';

export const STUFEN = [32, 16, 8];              // Pixel je Bild: gross, mittel, klein
export const BILDER = 16;
export const BILD = {                           // Nummern der Bilder im Atlas
  seiteHocke: 0, seiteA: 1, seiteB: 2,
  vornL: 3, vornM: 4, vornR: 5, hintenL: 6, hintenM: 7, hintenR: 8,
  fall: 9, liegt: 13, aufstehen: 14,
};
export const POSEN = { seite: 3, vorn: 3, hinten: 3, fall: 4, liegt: 1, aufstehen: 2 };
// Schlüsselfarben (rein, damit der Shader sie sicher erkennt)
const K_JACKE = [255, 0, 0], K_STREIFEN = [0, 255, 0], K_HOSE = [0, 0, 255], K_HELM = [255, 0, 255];
const FIX = {
  brille: hexZuRgb('#15181f'), glanz: hexZuRgb('#9fe6ff'), haut: hexZuRgb('#e8b48e'), handschuh: hexZuRgb('#23262d'),
  schuh: hexZuRgb('#3b404a'), ski: hexZuRgb('#9aa6b8'), skiKante: hexZuRgb('#2b303b'), stock: hexZuRgb('#555b66'),
};

// --- Haltungen (Figur-Einheiten: 0 … 1 des Bildes, y nach unten; Ski unten bei 0.965) ---
// Seite (schaut nach rechts): k Kopf, s Schulter, h Hüfte, kv/kh Knie, fv/fh Fuss, hv/hh Hand, sv/sh Stockende (v = vorn)
const SEITE = [
  { k: [0.60, 0.30], s: [0.54, 0.42], h: [0.40, 0.62], kv: [0.57, 0.74], kh: [0.52, 0.76], fv: [0.48, 0.93], fh: [0.44, 0.93], hv: [0.69, 0.58], hh: [0.64, 0.61], sv: [0.22, 0.70], sh: [0.18, 0.73] }, // Hocke
  { k: [0.56, 0.20], s: [0.52, 0.33], h: [0.45, 0.57], kv: [0.58, 0.72], kh: [0.54, 0.74], fv: [0.50, 0.93], fh: [0.46, 0.93], hv: [0.70, 0.50], hh: [0.36, 0.50], sv: [0.83, 0.96], sh: [0.22, 0.87] },  // Schwung A: Stock vorn eingesetzt
  { k: [0.57, 0.22], s: [0.53, 0.35], h: [0.42, 0.58], kv: [0.57, 0.73], kh: [0.53, 0.75], fv: [0.49, 0.93], fh: [0.45, 0.93], hv: [0.67, 0.49], hh: [0.37, 0.52], sv: [0.58, 0.97], sh: [0.14, 0.90] },  // Schwung B: Arme offen
];
// Vorn/hinten (schräg): l/r = linke/rechte Seite im Bild; neigung = Oberkörper seitlich, ski = Richtung der Ski (−1 … +1)
const FRONT = [
  { neigung: -0.07, ski: -1 },  // links
  { neigung: 0, ski: 0 },       // Mitte
  { neigung: 0.07, ski: 1 },    // rechts
];

// Zeichnen in einer Zelle (Ursprung ox, oy, Grösse S Pixel); Strich = Abstand der Pixelmitte zur Strecke
function zelle(l, ox, oy, S) {
  const P = (p) => [p[0] * S, p[1] * S];
  const pixel = (x, y, c) => { if (x >= 0 && y >= 0 && x < S && y < S) setze(l, ox + x, oy + y, c); };
  function strich(a, b, breite, c) {
    const [ax, ay] = P(a), [bx, by] = P(b), r = Math.max(0.72, breite / 2);
    const x0 = Math.floor(Math.min(ax, bx) - r), x1 = Math.ceil(Math.max(ax, bx) + r), y0 = Math.floor(Math.min(ay, by) - r), y1 = Math.ceil(Math.max(ay, by) + r);
    const dx = bx - ax, dy = by - ay, ll = dx * dx + dy * dy || 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const cx = x + 0.5, cy = y + 0.5, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / ll));
      const ex = ax + dx * t - cx, ey = ay + dy * t - cy;
      if (ex * ex + ey * ey <= r * r) pixel(x, y, c);
    }
  }
  function kreis(m, rad, c) {
    const [mx, my] = P(m);
    for (let y = Math.floor(my - rad - 1); y <= Math.ceil(my + rad); y++) for (let x = Math.floor(mx - rad - 1); x <= Math.ceil(mx + rad); x++) {
      const ex = x + 0.5 - mx, ey = y + 0.5 - my;
      if (ex * ex + ey * ey <= rad * rad) pixel(x, y, c);
    }
  }
  const punkt = (p, c, dx = 0, dy = 0) => { const [x, y] = P(p); pixel(Math.floor(x) + dx, Math.floor(y) + dy, c); };
  return { strich, kreis, punkt, S };
}

// Breiten je Stufe (Pixel)
const BREITE = [
  { bein: 3.4, rumpf: 6.2, arm: 2.6, kopf: 3.3, stock: 1, ski: 2 },     // gross
  { bein: 2.0, rumpf: 3.4, arm: 1.5, kopf: 1.8, stock: 1, ski: 1 },     // mittel
  { bein: 1.5, rumpf: 2.4, arm: 0, kopf: 0.8, stock: 0, ski: 1 },       // klein (ohne Arme und Stöcke)
];

// Drehen/Verschieben einer Haltung (für die Sturz-Bilder)
const dreh = (H, w, m = [0.5, 0.62], d = [0, 0], f = 1) => { // (f: Figur kleiner, damit sie liegend ins Bild passt)
  const c = Math.cos(w) * f, s = Math.sin(w) * f, o = {};
  for (const [n, p] of Object.entries(H)) { const x = p[0] - m[0], y = p[1] - m[1]; o[n] = [m[0] + x * c - y * s + d[0], m[1] + x * s + y * c + d[1]]; }
  return o;
};

// Seitenansicht zeichnen (H = Haltung; skiH/skiV: Ski hinten/vorn als Strecke [a, b], null = unter dem Fuss, false = keiner)
function zeichneSeite(Z, st, H, { skiH = null, skiV = null, brilleZeigen = true } = {}) {
  const B = BREITE[st], gross = st === 0, klein = st === 2;
  // Ski unter dem Fuss; der hintere etwas höher und zurück (leicht schräg von der Seite: zwei parallele Ski sichtbar)
  const skiUnter = (f, hinten) => { const d = 0.43, y = 0.965 - (hinten && !klein ? (gross ? 2 : 1) / Z.S : 0), x = f[0] - (hinten && !klein ? 0.05 : 0); return [[x - d, y], [x + d, y]]; };
  const ski = (s) => {
    if (!s) return;
    const [a, b] = s;
    if (klein) { Z.strich(a, b, 1, FIX.ski); return; }
    Z.strich(a, b, 1, FIX.skiKante);
    if (gross) Z.strich([a[0], a[1] - 1 / Z.S], [b[0], b[1] - 1 / Z.S], 1, FIX.ski); // helle Oberseite
    // Spitze vorne leicht hochgebogen
    const ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy) || 1;
    Z.strich(b, [b[0] + (ux / l) * 0.04 + (uy / l) * 0.03, b[1] + (uy / l) * 0.04 - (ux / l) * 0.03], 1, FIX.skiKante);
  };
  // hinten: Stock, Ski, Bein
  if (B.stock) Z.strich(H.hh, H.sh, B.stock, FIX.stock);
  ski(skiH === false ? null : skiH || skiUnter(H.fh, true));
  Z.strich(H.h, H.kh, B.bein, K_HOSE); Z.strich(H.kh, H.fh, B.bein, K_HOSE);
  if (!klein) Z.strich(H.fh, [H.fh[0] + 0.05, H.fh[1]], gross ? 3 : 1.5, FIX.schuh);
  // Rumpf (Jacke), Streifen quer über die Brust
  Z.strich(H.h, H.s, B.rumpf, K_JACKE);
  if (gross) { const m = [(H.h[0] + H.s[0] * 2) / 3, (H.h[1] + H.s[1] * 2) / 3], n = [(H.h[0] * 2 + H.s[0]) / 3, (H.h[1] * 2 + H.s[1]) / 3]; Z.strich(m, [m[0] + 0.001, m[1] + 0.001], 3.2, K_STREIFEN); Z.strich(n, [n[0] + 0.001, n[1] + 0.001], 2.2, K_STREIFEN); }
  else if (klein) Z.punkt([(H.h[0] + H.s[0]) / 2, (H.h[1] + H.s[1]) / 2], K_STREIFEN);
  // vorn: Bein, Ski
  Z.strich(H.h, H.kv, B.bein, K_HOSE); Z.strich(H.kv, H.fv, B.bein, K_HOSE);
  if (!klein) Z.strich(H.fv, [H.fv[0] + 0.05, H.fv[1]], gross ? 3 : 1.5, FIX.schuh);
  ski(skiV === false ? null : skiV || skiUnter(H.fv));
  // Kopf: Helm, Brille (vorne), Gesicht
  const blick = Math.sign(H.k[0] - H.s[0]) || 1; // (schaut die Figur nach rechts: +1)
  if (klein) Z.punkt(H.k, K_HELM);
  else {
    Z.kreis(H.k, B.kopf, K_HELM);
    if (brilleZeigen) {
      if (gross) {
        Z.strich([H.k[0] + blick * 0.02, H.k[1] + 0.01], [H.k[0] + blick * 0.10, H.k[1] + 0.01], 2.2, FIX.brille);
        Z.punkt([H.k[0] + blick * 0.08, H.k[1] - 0.005], FIX.glanz);
        Z.strich([H.k[0] + blick * 0.04, H.k[1] + 0.06], [H.k[0] + blick * 0.08, H.k[1] + 0.06], 1.2, FIX.haut);
      } else Z.punkt([H.k[0] + blick * 0.06, H.k[1] + 0.02], FIX.brille);
    }
  }
  // vorderer Arm mit Ärmelstreifen und Handschuh, vorderer Stock
  if (B.arm) {
    Z.strich(H.s, H.hv, B.arm, K_JACKE);
    const m = [H.s[0] + (H.hv[0] - H.s[0]) * 0.72, H.s[1] + (H.hv[1] - H.s[1]) * 0.72];
    Z.strich(m, [m[0] + 0.001, m[1]], gross ? 2.4 : 1, K_STREIFEN);
    if (gross) Z.kreis(H.hv, 1.4, FIX.handschuh); else Z.punkt(H.hv, FIX.handschuh);
    if (B.stock) Z.strich(H.hv, H.sv, B.stock, FIX.stock);
  }
}

// Schräg von vorn (vorn = true) oder von hinten: Figur steht frontal, Ski laufen schräg nach unten (lang, parallel)
function zeichneFront(Z, st, F, vorn) {
  const B = BREITE[st], gross = st === 0, klein = st === 2, n = F.neigung;
  const k = [0.5 + n * 1.3, 0.22], s = [0.5 + n, 0.36], h = [0.5, 0.58];
  const hl = [0.45, 0.6], hr = [0.55, 0.6];
  const kl = [0.43 + n * 0.3, 0.75], kr = [0.57 + n * 0.3, 0.75], fl = [0.43 + n * 0.5, 0.91], fr = [0.57 + n * 0.5, 0.91];
  const ski = (f) => {
    const d = F.ski * 0.16, a = [f[0] - d * 0.6, f[1] - 0.06], b = [f[0] + d + (F.ski === 0 ? 0 : 0), f[1] + (F.ski === 0 ? 0.08 : 0.065)];
    if (F.ski === 0) { a[0] = f[0]; a[1] = f[1] - 0.04; b[0] = f[0]; b[1] = 0.98; } // (Mitte: Ski zeigen auf die Kamera zu, kurz)
    Z.strich(a, b, klein ? 1 : B.ski, klein ? FIX.ski : FIX.skiKante);
    if (gross) Z.strich([a[0] + 0.03, a[1]], [b[0] + 0.03, b[1]], 1, FIX.ski);
  };
  // Stöcke hinter dem Körper (von hinten gesehen vor), Ski, Beine
  const hlP = [0.29 + n, 0.55], hrP = [0.71 + n, 0.55];
  if (B.stock) { Z.strich(hlP, [0.22 + n * 0.5, 0.95], B.stock, FIX.stock); Z.strich(hrP, [0.78 + n * 0.5, 0.95], B.stock, FIX.stock); }
  ski(fl); ski(fr);
  Z.strich(hl, kl, B.bein, K_HOSE); Z.strich(kl, fl, B.bein, K_HOSE);
  Z.strich(hr, kr, B.bein, K_HOSE); Z.strich(kr, fr, B.bein, K_HOSE);
  if (gross) { Z.kreis(fl, 1.5, FIX.schuh); Z.kreis(fr, 1.5, FIX.schuh); }
  // Rumpf: breiter als von der Seite (Schultern)
  Z.strich(h, s, B.rumpf * (klein ? 1.2 : 1.35), K_JACKE);
  if (gross) Z.strich([s[0] - 0.09, s[1] + 0.09], [s[0] + 0.09, s[1] + 0.09], 2.2, K_STREIFEN);
  else if (!klein) Z.strich([s[0] - 0.06, s[1] + 0.1], [s[0] + 0.06, s[1] + 0.1], 1, K_STREIFEN);
  else Z.punkt([s[0], s[1] + 0.12], K_STREIFEN);
  if (B.arm) {
    const sl = [s[0] - 0.09, s[1] + 0.02], sr = [s[0] + 0.09, s[1] + 0.02];
    Z.strich(sl, hlP, B.arm, K_JACKE); Z.strich(sr, hrP, B.arm, K_JACKE);
    if (gross) { Z.kreis(hlP, 1.3, FIX.handschuh); Z.kreis(hrP, 1.3, FIX.handschuh); } else { Z.punkt(hlP, FIX.handschuh); Z.punkt(hrP, FIX.handschuh); }
  }
  // Kopf
  if (klein) { Z.punkt(k, K_HELM); return; }
  Z.kreis(k, B.kopf, K_HELM);
  if (vorn) {
    if (gross) {
      Z.strich([k[0] - 0.07, k[1] + 0.01], [k[0] + 0.07, k[1] + 0.01], 2.4, FIX.brille);
      Z.punkt([k[0] + 0.04, k[1] - 0.01], FIX.glanz);
      Z.strich([k[0] - 0.03, k[1] + 0.07], [k[0] + 0.03, k[1] + 0.07], 1.2, FIX.haut);
    } else { Z.strich([k[0] - 0.05, k[1] + 0.02], [k[0] + 0.05, k[1] + 0.02], 1, FIX.brille); }
  } else if (gross) Z.strich([k[0] - 0.09, k[1] + 0.02], [k[0] + 0.09, k[1] + 0.02], 1, FIX.brille); // Brillenband hinten
}

// Alle Bilder einer Stufe in die Zeile y0 des Atlas
function zeichneStufe(l, st, y0) {
  const S = STUFEN[st];
  const Z = (nr) => zelle(l, nr * S, y0, S);
  SEITE.forEach((H, i) => zeichneSeite(Z(BILD.seiteHocke + i), st, H));
  FRONT.forEach((F, i) => zeichneFront(Z(BILD.vornL + i), st, F, true));
  FRONT.forEach((F, i) => zeichneFront(Z(BILD.hintenL + i), st, F, false));
  // Sturz: Fall (kippt nach vorn über die Ski, überschlägt sich), Ski lösen sich ab Bild 3
  const H0 = SEITE[2];
  zeichneSeite(Z(BILD.fall), st, dreh(H0, 0.55, [0.5, 0.9], [-0.08, 0]));
  zeichneSeite(Z(BILD.fall + 1), st, dreh(H0, 1.35, [0.5, 0.75], [-0.2, 0.05], st === 2 ? 0.76 : 0.88));
  zeichneSeite(Z(BILD.fall + 2), st, dreh(H0, 2.6, [0.5, 0.62], [-0.02, -0.12]), { skiH: [[0.15, 0.35], [0.55, 0.15]], skiV: [[0.3, 0.965], [0.95, 0.9]], brilleZeigen: false });
  zeichneSeite(Z(BILD.fall + 3), st, dreh(H0, 1.6, [0.5, 0.75], [-0.2, 0.08], st === 2 ? 0.76 : 0.88), { skiH: [[0.05, 0.94], [0.55, 0.80]], skiV: [[0.45, 0.965], [0.98, 0.93]] });
  // liegt: quer im Schnee, Ski verstreut, ein Stock steckt senkrecht im Schnee
  const liegt = dreh(H0, 1.5, [0.5, 0.75], [-0.16, 0.11], 0.9);
  liegt.hv = liegt.sv = liegt.hh = liegt.sh = liegt.s; // (Arme am Körper: Stöcke separat)
  zeichneSeite(Z(BILD.liegt), st, liegt, { skiH: [[0.02, 0.97], [0.6, 0.97]], skiV: [[0.62, 0.95], [0.98, 0.80]] });
  const Zl = Z(BILD.liegt);
  if (BREITE[st].stock) { Zl.strich([0.1, 0.92], [0.1, 0.6], 1, FIX.stock); Zl.strich([0.07, 0.62], [0.13, 0.62], 1, FIX.stock); }
  else Zl.strich([0.1, 0.92], [0.1, 0.7], 1, FIX.stock);
  // Aufstehen: kniet (ein Ski noch dran), dann halb aufgerichtet
  zeichneSeite(Z(BILD.aufstehen), st, { k: [0.52, 0.42], s: [0.48, 0.53], h: [0.42, 0.74], kv: [0.56, 0.90], kh: [0.48, 0.93], fv: [0.62, 0.95], fh: [0.30, 0.95], hv: [0.62, 0.80], hh: [0.34, 0.80], sv: [0.70, 0.96], sh: [0.26, 0.96] }, { skiH: false, skiV: [[0.2, 0.965], [0.95, 0.965]] });
  zeichneSeite(Z(BILD.aufstehen + 1), st, { k: [0.55, 0.28], s: [0.51, 0.40], h: [0.43, 0.62], kv: [0.57, 0.76], kh: [0.52, 0.78], fv: [0.49, 0.93], fh: [0.45, 0.93], hv: [0.64, 0.62], hh: [0.36, 0.60], sv: [0.70, 0.96], sh: [0.28, 0.96] });
}

// Atlas (Leinwand) mit allen Stufen untereinander: Breite 16·32, Höhe 32+16+8 (für Vorschau und Textur)
let ATLAS = null;
export function skifahrerAtlas() {
  if (ATLAS) return ATLAS;
  const b = BILDER * STUFEN[0], h = STUFEN.reduce((a, x) => a + x, 0);
  const l = leinwand(b, h);
  const y0 = [0, STUFEN[0], STUFEN[0] + STUFEN[1]];
  STUFEN.forEach((_, st) => zeichneStufe(l, st, y0[st]));
  l.ctx.putImageData(l.bild, 0, 0);
  // Rahmen je Stufe und Bild in Textur-Koordinaten (u0, v0, Breite, Höhe; v von unten)
  const rahmen = STUFEN.map((S, st) => Array.from({ length: BILDER }, (_, nr) => [nr * S / b, 1 - (y0[st] + S) / h, S / b, S / h]));
  ATLAS = { leinwand: l, breite: b, hoehe: h, y0, rahmen, schluessel: { jacke: K_JACKE, streifen: K_STREIFEN, hose: K_HOSE, helm: K_HELM } };
  return ATLAS;
}

let TEXTUR = null;
function atlasTextur() {
  if (TEXTUR) return TEXTUR;
  const A = skifahrerAtlas();
  const t = new THREE.CanvasTexture(A.leinwand.c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  TEXTUR = t;
  return t;
}

// Farben je Skifahrer-Nummer (fest, keine Zufälligkeit)
export function skifahrerFarben(nr) {
  const C = CONFIG.skifahrer, j = C.jacken[((nr % C.jacken.length) + C.jacken.length) % C.jacken.length];
  return { jacke: j[0], streifen: j[1], muster: j[2] ? 1 : 0, hose: C.hosen[((nr * 3 + 1) % C.hosen.length + C.hosen.length) % C.hosen.length], helm: C.helme[((nr * 7 + 2) % C.helme.length + C.helme.length) % C.helme.length] };
}

// Material für einen Skifahrer: SpriteMaterial mit Atlas; der Shader schneidet das Bild aus (uRahmen) und ersetzt die
// Schlüsselfarben. Alle Skifahrer teilen Textur und Shader (gleicher Cache-Schlüssel)
export function skifahrerMaterial(nr) {
  const f = skifahrerFarben(nr);
  const u = {
    uRahmen: { value: new THREE.Vector4(0, 0, 1, 1) },
    uJacke: { value: new THREE.Color(f.jacke) }, uStreifen: { value: new THREE.Color(f.streifen) },
    uHose: { value: new THREE.Color(f.hose) }, uHelm: { value: new THREE.Color(f.helm) }, uMuster: { value: f.muster },
    uAtlas: { value: new THREE.Vector2(skifahrerAtlas().breite, skifahrerAtlas().hoehe) },
  };
  const m = new THREE.SpriteMaterial({ map: atlasTextur(), fog: true, transparent: false, alphaTest: 0.5 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uRahmen;\nuniform vec3 uJacke, uStreifen, uHose, uHelm;\nuniform float uMuster;\nuniform vec2 uAtlas;')
      .replace('#include <map_fragment>', [
        'vec2 skUv = uRahmen.xy + vMapUv * uRahmen.zw;',
        'vec4 skT = texture2D( map, skUv );',
        'vec3 skC = skT.rgb;',
        // (Jacke mit Muster: Schrägstreifen je Textur-Pixel, halb Jacke, halb zweite Farbe)
        'if ( skC.r > 0.98 && skC.g < 0.02 && skC.b < 0.02 ) { vec2 skP = floor( skUv * uAtlas ); skC = ( uMuster > 0.5 && mod( skP.x + skP.y, 2.0 ) > 0.5 ) ? uStreifen : uJacke; }',
        'else if ( skC.g > 0.98 && skC.r < 0.02 && skC.b < 0.02 ) skC = uStreifen;',
        'else if ( skC.b > 0.98 && skC.r < 0.02 && skC.g < 0.02 ) skC = uHose;',
        'else if ( skC.r > 0.98 && skC.b > 0.98 && skC.g < 0.02 ) skC = uHelm;',
        'diffuseColor *= vec4( skC, skT.a );',
      ].join('\n'));
  };
  m.customProgramCacheKey = () => 'skifahrer-atlas';
  m.userData.u = u; m.userData.farben = f;
  return m;
}

// Bild wählen: Stufe (0 gross, 1 mittel, 2 klein), Bild-Nummer, gespiegelt (Seitenbilder nach links)
export function setzeBild(m, stufe, nr, gespiegelt) {
  const r = skifahrerAtlas().rahmen[stufe][nr], v = m.userData.u.uRahmen.value;
  if (gespiegelt) v.set(r[0] + r[2], r[1], -r[2], r[3]); else v.set(r[0], r[1], r[2], r[3]);
}

// Stufe nach der Höhe der Figur auf dem Bildschirm (Pixel)
export function stufeFuer(pixelHoch) {
  const C = CONFIG.skifahrer;
  return pixelHoch >= C.grossAb ? 0 : pixelHoch >= C.mittelAb ? 1 : 2;
}

// Sprite für einen Skifahrer (Bild 2 x 2 m, Fusspunkt unten in der Mitte: Position = Boden)
export function skifahrerSprite(nr) {
  const sp = new THREE.Sprite(skifahrerMaterial(nr));
  sp.scale.set(CONFIG.skifahrer.bild, CONFIG.skifahrer.bild, 1);
  sp.center.set(0.5, CONFIG.skifahrer.fuss);
  return sp;
}

// Ansicht und Pose wählen und setzen. dir = Fahrtrichtung (Bogenmass, wie atan2(dx, dz)), h = Schwung (−1 … +1, 0 = gerade),
// fx/fz = Blick der Kamera zur Figur (normiert), pf = Pixel je Meter mal Entfernung (Bildhöhe/2 / tan(Sichtfeld/2)), d = Entfernung
export function waehleBild(sp, dir, h, fx, fz, pf, d) {
  const m = sp.material, dx = Math.sin(dir), dz = Math.cos(dir);
  const c = dx * fx + dz * fz, rechts = dx * -fz + dz * fx > 0; // c > 0: fährt von der Kamera weg
  const st = stufeFuer(1.7 * pf / Math.max(1, d));
  let nr, spiegel = false;
  if (c > 0.5) nr = h > 0.5 ? BILD.hintenR : h < -0.5 ? BILD.hintenL : BILD.hintenM;
  else if (c < -0.5) nr = h > 0.5 ? BILD.vornR : h < -0.5 ? BILD.vornL : BILD.vornM;
  else { nr = Math.abs(h) < 0.05 ? BILD.seiteHocke : h > 0 ? BILD.seiteA : BILD.seiteB; spiegel = !rechts; }
  setzeBild(m, st, nr, spiegel);
  return st;
}
// M11d: Stehen (Lift-Schlange, Gruppen): Ansicht nach Blickrichtung, Pose wechselt langsam (stehen, wippen, auf die Stöcke
// gestützt); dieselben Bilder wie beim Fahren und Aufstehen, keine neuen Zeichnungen
export function waehleSteh(sp, dir, fx, fz, pf, d, takt) {
  const dx = Math.sin(dir), dz = Math.cos(dir);
  const c = dx * fx + dz * fz, rechts = dx * -fz + dz * fx > 0;
  const st = stufeFuer(1.7 * pf / Math.max(1, d)), k = Math.floor(takt) % 3;
  let nr, spiegel = false;
  if (k === 2) { nr = BILD.aufstehen + 1; spiegel = !rechts; } // auf die Stöcke gestützt
  else if (c > 0.5) nr = k ? BILD.hintenL : BILD.hintenM;
  else if (c < -0.5) nr = k ? BILD.vornL : BILD.vornM;
  else { nr = k ? BILD.seiteA : BILD.seiteHocke; spiegel = !rechts; }
  setzeBild(sp.material, st, nr, spiegel);
  return st;
}
// Sturz-Bild (d = Zeit seit dem Treffer), gespiegelt nach Fahrtrichtung
export function waehleSturz(sp, dt, dir, fx, fz, pf, d, F) {
  const dx = Math.sin(dir), dz = Math.cos(dir), rechts = dx * -fz + dz * fx > 0;
  const st = stufeFuer(1.7 * pf / Math.max(1, d));
  let nr;
  if (dt < F.purzeln) nr = BILD.fall + Math.min(3, Math.floor((dt / F.purzeln) * 4));
  else if (dt < F.purzeln + F.liegen) nr = BILD.liegt;
  else nr = BILD.aufstehen + Math.min(1, Math.floor(((dt - F.purzeln - F.liegen) / F.aufstehen) * 2));
  setzeBild(sp.material, st, nr, !rechts);
  return nr;
}
