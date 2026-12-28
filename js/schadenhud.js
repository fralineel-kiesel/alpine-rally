// Schadens-Anzeige (M14): kleines Auto von oben im HUD und Warnlampen am Armaturenbrett im Cockpit. Nur Zeichnen, die Zahlen kommen aus js/schaden.js.
//  - Sechs Zonen: Motor (vorne, beim Lanza 073 hinten), Lenkung (Balken zwischen den Vorderrädern), Bremsen (Balken hinten), Federung (Feder in der
//    Mitte), Reifen (vier Räder), Scheinwerfer (vorne). Grau = heil, gelb, rot. Zu sehen nur, wenn etwas kaputt ist.
//  - Gemalt wird nur, wenn sich etwas ändert, sonst wird das fertige Bild kopiert (kein Garbage pro Bild).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zeichneTafel } from './pixel.js';
import { miniText } from './tacho.js';
import { t } from './texte.js';
import { TEILE, stufe } from './schaden.js';

const FEDER = ['.##..', '...#.', '.###.', '.#...', '.###.', '...#.', '.##..'];

export function baueSchadenHud(schaden) {
  const H = CONFIG.hud.schaden, B = H.breite, HO = H.hoehe, leinwand = document.createElement('canvas'); leinwand.width = B; leinwand.height = HO;
  const g = leinwand.getContext('2d'), stand = { nr: -1, heck: null, hell: null };
  const F = (n) => H.farben[stufe(schaden.z[n])];
  // Bild des Autos: Tafel, Umriss, Zonen (Koordinaten ab der Ecke der Tafel)
  function male(heck, hell) {
    const k = (x, y, b, h, f) => { g.fillStyle = f; g.fillRect(x, y, b, h); }, z = schaden.z;
    g.clearRect(0, 0, B, HO); zeichneTafel(g, 0, 0, B, HO, 2, CONFIG.hud.tacho.farbeBlatt, hell ? H.randNeu : CONFIG.hud.zeit.farbeRand);
    const x = 7, y = 4, b = 13, h = 33; // Karosserie
    k(x + 1, y, b - 2, h, H.blech); k(x, y + 2, b, h - 4, H.blech); k(x + 1, y + 1, b - 2, h - 2, H.innen); k(x + 2, y + 13, b - 4, 3, H.glas); k(x + 3, y + 23, b - 6, 2, H.glas); // Umriss, Scheiben
    for (const s of [0, 1]) { const l = H.farben[z.licht >= CONFIG.schaden.rot ? 2 : z.licht >= CONFIG.schaden.gelb && (z.lampe > 0) === (s === 0) ? 1 : 0]; k(s ? x + b - 4 : x + 1, y, 3, 2, l); } // Scheinwerfer (gelb: nur der kaputte)
    k(x + 3, heck ? y + h - 8 : y + 3, b - 6, 5, F('motor')); k(x + 4, heck ? y + h - 7 : y + 4, 1, 3, H.innen); k(x + b - 5, heck ? y + h - 7 : y + 4, 1, 3, H.innen);
    k(x + 1, y + 10, b - 2, 2, F('lenkung')); k(x + 1, y + h - (heck ? 11 : 7), b - 2, 2, F('bremsen'));
    g.fillStyle = F('federung'); FEDER.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') g.fillRect(x + 4 + i, y + 16 + j, 1, 1); });
    for (let r = 0; r < 4; r++) { const st = stufe(z.reifen), f = st && (r === z.platt || st === 1 && r % 2 === z.platt % 2) ? H.farben[st] : H.farben[0]; k(r % 2 ? x + b + 1 : x - 4, r < 2 ? y + 7 : y + h - (heck ? 14 : 10), 3, 7, f); }
  }
  // Warnlampen im Cockpit: sechs Felder mit Buchstaben (Motor, Lenkung ...)
  const W = H.warn, lampe = document.createElement('canvas'); lampe.width = W.breite; lampe.height = W.hoehe; const w = lampe.getContext('2d'), textur = new THREE.CanvasTexture(lampe); let warnNr = -1, warnWort = '';
  textur.colorSpace = THREE.SRGBColorSpace; textur.magFilter = THREE.NearestFilter; textur.minFilter = THREE.NearestFilter; textur.generateMipmaps = false;
  const S = {
    leinwand, textur, lampe, stand, sichtbar: false, seit: 99,
    // Jedes Bild: ist etwas kaputt? seit = Sekunden seit dem letzten neuen Schaden (dann blinkt der Rand kurz)
    schritt(dt) { S.seit += dt; S.sichtbar = false; for (const n of TEILE) if (stufe(schaden.z[n])) S.sichtbar = true; },
    neu() { S.seit = 0; },
    zeichne(ctx, x, y, heck) {
      const hell = S.seit < H.blinkt && S.seit % 0.4 < 0.2; if (stand.nr !== schaden.nr || stand.heck !== heck || stand.hell !== hell) { stand.nr = schaden.nr; stand.heck = heck; stand.hell = hell; male(heck, hell); }
      ctx.drawImage(leinwand, x, y);
    },
    warnlampen() {
      const wort = t('schaden.kuerzel'); if (warnNr === schaden.nr && warnWort === wort) return; warnNr = schaden.nr; warnWort = wort; w.fillStyle = W.grund; w.fillRect(0, 0, W.breite, W.hoehe);
      TEILE.forEach((n, i) => { const st = stufe(schaden.z[n]); w.fillStyle = W.farben[st]; w.fillRect(1 + i * 6, 1, 5, W.hoehe - 2); miniText(w, wort[i], 2 + i * 6, 2, st ? '#14100c' : W.schrift); }); textur.needsUpdate = true;
    },
  };
  return S;
}
