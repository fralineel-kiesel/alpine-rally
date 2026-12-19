// Gondel-Bilder (Meilenstein 11c.1): Kabine einer Umlaufbahn im Pixel-Stil statt rotem Würfel, im Code gezeichnet.
// Klemme am Seil, Gehänge (Bügel) nach unten, Dach, grosse Fensterreihe, Türkante, Sockel. Drei Stufen nach der Grösse auf
// dem Bildschirm (gross 24 x 40, mittel 12 x 20, klein 6 x 10 Pixel; nie hochskaliert), je drei Bilder fürs leichte Pendeln
// (Kabine ±1 Pixel gegen die Klemme). Die Kabinenfarbe ist eine Schlüsselfarbe, die der Shader je Kabine ersetzt.
// Werte: config.js, Block seilbahn (gondelFarben, Bild).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { leinwand, setze, hexZuRgb } from './pixel.js';

export const G_STUFEN = [[24, 40], [12, 20], [6, 10]]; // Breite x Höhe je Bild: gross, mittel, klein
const K1 = [255, 0, 0], K2 = [0, 255, 0];            // Schlüssel: Kabinenfarbe, dunklere Seite
const F = { klemme: hexZuRgb('#2b2f38'), buegel: hexZuRgb('#4a4f58'), dach: hexZuRgb('#c9ced6'), dachKante: hexZuRgb('#8c929c'),
  glas: hexZuRgb('#8ecbe6'), glanz: hexZuRgb('#d6f2ff'), rahmen: hexZuRgb('#2b2f38'), sockel: hexZuRgb('#4a4f58') };

// eine Kabine in die Zelle (ox, oy) der Stufe st, Pendel-Versatz dx (Pixel)
function zeichneKabine(l, st, ox, oy, dx) {
  const p = (x, y, c) => setze(l, ox + x, oy + y, c);
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) p(x, y, c); };
  if (st === 0) {
    rect(10, 0, 13, 2, F.klemme);                       // Klemme am Seil
    rect(11 + Math.min(0, dx), 3, 12 + Math.max(0, dx), 5, F.buegel);
    rect(11 + dx, 6, 12 + dx, 13, F.buegel);            // Gehänge
    rect(6 + dx, 14, 17 + dx, 15, F.buegel);            // Bügel quer
    p(6 + dx, 16, F.buegel); p(17 + dx, 16, F.buegel);
    rect(5 + dx, 16, 18 + dx, 17, F.dach); rect(5 + dx, 17, 18 + dx, 17, F.dachKante); // Dach
    rect(3 + dx, 18, 20 + dx, 34, K1);                  // Kabine
    rect(3 + dx, 18, 3 + dx, 34, K2); rect(20 + dx, 18, 20 + dx, 34, K2);
    rect(5 + dx, 20, 18 + dx, 27, F.rahmen);            // Fensterreihe mit Rahmen
    rect(6 + dx, 21, 17 + dx, 26, F.glas);
    for (const x of [9, 12, 15]) rect(x + dx, 21, x + dx, 26, F.rahmen);
    p(7 + dx, 22, F.glanz); p(8 + dx, 21, F.glanz); p(13 + dx, 22, F.glanz);
    rect(12 + dx, 28, 12 + dx, 33, F.rahmen);           // Türkante
    rect(4 + dx, 34, 19 + dx, 36, F.sockel); rect(5 + dx, 37, 18 + dx, 37, F.sockel); // Sockel
  } else if (st === 1) {
    rect(5, 0, 6, 1, F.klemme);
    rect(5 + dx, 2, 5 + dx, 6, F.buegel);
    rect(3 + dx, 7, 8 + dx, 7, F.buegel);
    rect(2 + dx, 8, 9 + dx, 8, F.dach);
    rect(1 + dx, 9, 10 + dx, 17, K1); p(1 + dx, 9, K2); rect(1 + dx, 9, 1 + dx, 17, K2); rect(10 + dx, 9, 10 + dx, 17, K2);
    rect(2 + dx, 10, 9 + dx, 13, F.rahmen); rect(3 + dx, 11, 8 + dx, 12, F.glas); p(4 + dx, 11, F.glanz);
    rect(6 + dx, 11, 6 + dx, 12, F.rahmen); rect(6 + dx, 14, 6 + dx, 16, F.rahmen);
    rect(2 + dx, 17, 9 + dx, 18, F.sockel);
  } else {
    p(3, 0, F.klemme); rect(3, 1, 3, 3, F.buegel);
    rect(1, 4, 4, 4, F.dach);
    rect(1, 5, 4, 8, K1); rect(1, 6, 4, 6, F.glas);
    rect(1, 8, 4, 8, F.sockel);
  }
}

let ATLAS = null;
export function gondelAtlas() {
  if (ATLAS) return ATLAS;
  const B = 3 * G_STUFEN[0][0], H = G_STUFEN.reduce((a, s) => a + s[1], 0), l = leinwand(B, H);
  const y0 = [0, G_STUFEN[0][1], G_STUFEN[0][1] + G_STUFEN[1][1]];
  G_STUFEN.forEach(([w], st) => [-1, 0, 1].forEach((dx, k) => zeichneKabine(l, st, k * w, y0[st], dx)));
  l.ctx.putImageData(l.bild, 0, 0);
  const rahmen = G_STUFEN.map(([w, h], st) => [0, 1, 2].map((k) => [k * w / B, 1 - (y0[st] + h) / H, w / B, h / H]));
  ATLAS = { leinwand: l, breite: B, hoehe: H, y0, rahmen };
  return ATLAS;
}
let TEX = null;
function textur() {
  if (TEX) return TEX;
  const t = new THREE.CanvasTexture(gondelAtlas().leinwand.c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  TEX = t; return t;
}
// Sprite einer Kabine (Farbe Nr. nr); Ankerpunkt = Klemme am Seil (oben in der Mitte)
export function gondelSprite(nr) {
  const C = CONFIG.seilbahn, farbe = C.gondelFarben[nr % C.gondelFarben.length];
  const u = { uRahmen: { value: new THREE.Vector4(0, 0, 1, 1) }, uFarbe: { value: new THREE.Color(farbe) } };
  const m = new THREE.SpriteMaterial({ map: textur(), fog: true, transparent: false, alphaTest: 0.5 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uRahmen;\nuniform vec3 uFarbe;')
      .replace('#include <map_fragment>', [
        'vec4 gT = texture2D( map, uRahmen.xy + vMapUv * uRahmen.zw );',
        'vec3 gC = gT.rgb;',
        'if ( gC.r > 0.98 && gC.g < 0.02 && gC.b < 0.02 ) gC = uFarbe;',
        'else if ( gC.g > 0.98 && gC.r < 0.02 && gC.b < 0.02 ) gC = uFarbe * 0.68;',
        'diffuseColor *= vec4( gC, gT.a );',
      ].join('\n'));
  };
  m.customProgramCacheKey = () => 'gondel-atlas';
  m.userData.u = u; m.userData.farbe = farbe;
  const sp = new THREE.Sprite(m);
  sp.scale.set(C.bild[0], C.bild[1], 1);
  sp.center.set(0.5, 1 - 1 / G_STUFEN[0][1]); // (Klemme oben)
  return sp;
}
// Stufe (nach der Höhe der Kabine auf dem Bildschirm) und Pendel-Bild (−1, 0, +1) setzen
export function setzeGondelBild(sp, pixelHoch, pendel) {
  const C = CONFIG.skifahrer, st = pixelHoch >= C.grossAb ? 0 : pixelHoch >= C.mittelAb ? 1 : 2;
  const r = gondelAtlas().rahmen[st][pendel + 1];
  sp.material.userData.u.uRahmen.value.set(r[0], r[1], r[2], r[3]);
  return st;
}
