// Siegerehrung der Rally: was über dem 3D-Bild der Zielrampe (js/zielrampe.js) steht: Titel, dein Ergebnis, Namensschilder, WEITER.
// Gemalt im 320x180-Raster, js/rallyseiten.js ruft zeichneEhrung() auf der Seite SIEGEREHRUNG.
import { CONFIG } from './config.js';
import { pixelText, textBreite } from './pixel.js';
import { t } from './texte.js';

const B = 320, H = 180, F = CONFIG.rally.farben, PLATZ = ['#ffd23c', '#d8e0ea', '#e8a060'], GRUND = 'rgba(14, 20, 28, 0.84)', LEISTE = 20, klemme = (x, a, b) => Math.max(a, Math.min(b, x));

// R = Bühne aus js/zielrampe.js, name(z) = Name einer Tabellenzeile, land(z) = Kürzel, fahne(c, land, x, y) malt eine Fahne (11 x 7)
export function zeichneEhrung(c, R, { name, land, fahne }, blinkAn) {
  const { uhr, rang, sieg, JUBEL } = R;
  const da = uhr >= JUBEL, wLeiste = H - LEISTE;
  // Namensschilder (M13f): unter den Podestzahlen an der Front, nie davor; stossen lange Namen aneinander, rücken sie auseinander. Wer neben der Rampe steht, hat sein Schild über dem Auto
  let n = 0;
  for (const s of R.schilder) {
    s.b = 0; if (!s.da || s.x < 8 || s.x > B - 8 || (s.y > wLeiste + 8 && s.p)) continue; // (der Name des Siegers bleibt auch in der Nahaufnahme stehen)
    const l = land(s.z); s.b = textBreite(`${s.p + 1}.`) + 5 + textBreite(name(s.z)) + (l ? 16 : 0) + 8; s.sx = Math.round(klemme(s.x - s.b / 2, 3, B - s.b - 3)); s.sy = Math.round(s.p < 3 ? klemme(s.y, 40, wLeiste - 14) : klemme(s.y - 13, 24, wLeiste - 14)); if (s.p < 3) n++;
  }
  if (n > 1) for (let lauf = 0; lauf < 6; lauf++) for (const a of R.schilder) for (const b of R.schilder) { // (zwei Schilder auf gleicher Höhe: jedes die Hälfte zur Seite, am Rand das andere mehr)
    if (a === b || !a.b || !b.b || Math.abs(a.sy - b.sy) > 13 || a.x > b.x) continue; const zuviel = a.sx + a.b + 2 - b.sx; if (zuviel <= 0) continue;
    const links = Math.min(Math.ceil(zuviel / 2), Math.max(0, a.sx - 3)); a.sx -= links; b.sx = Math.min(B - b.b - 3, b.sx + zuviel - links);
  }
  for (const s of R.schilder) {
    if (!s.b) continue; const l = land(s.z), platz = `${s.p + 1}.`, x = s.sx, y = s.sy, w = s.b;
    c.fillStyle = GRUND; c.fillRect(x, y, w, 13); c.fillStyle = s.z.du ? '#ff9a2e' : PLATZ[s.p] || F.dreher; c.fillRect(x, y, w, 1); c.fillRect(x, y + 12, w, 1);
    pixelText(c, platz, x + 4, y + 3, 1, PLATZ[s.p] || '#f4f4ee', 'links', null); pixelText(c, name(s.z), x + 9 + textBreite(platz), y + 3, 1, s.z.du ? '#ff9a2e' : '#f4f4ee', 'links', null); if (l) fahne(c, l, x + w - 15, y + 3);
  }
  // Leiste ganz unten (M13f, vorher oben vor Bogen und Fahnen): SIEGEREHRUNG, ab dem Pokal gross dein Ergebnis, rechts WEITER
  const text = da ? (sieg ? t('rally.gewonnen') : rang <= 3 ? t('rally.podest', { n: rang }) : t('rally.platz', { n: rang })) : t('rally.ehrung'), wk = textBreite(t('rally.weiter')) + 14;
  const gross = da && textBreite(text, 2) <= B - wk - 12 ? 2 : 1; c.fillStyle = GRUND; c.fillRect(0, wLeiste, B, LEISTE); c.fillStyle = '#ffd23c'; c.fillRect(0, wLeiste, B, 1);
  pixelText(c, text, Math.round((B - wk) / 2 + 3), wLeiste + (gross === 2 ? 4 : 7), gross, !da ? '#8fb4d8' : sieg && !blinkAn ? F.fuehrt : '#ffd23c', 'mitte');
  if (uhr > 1 && blinkAn) pixelText(c, t('rally.weiter'), B - 7, wLeiste + 7, 1, '#f4f4ee', 'rechts', null);
}
