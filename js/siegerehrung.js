// Siegerehrung der Rally: was über dem 3D-Bild der Zielrampe (js/zielrampe.js) steht: Titel, dein Ergebnis, Namensschilder, WEITER.
// Gemalt im 320x180-Raster, js/rallyseiten.js ruft zeichneEhrung() auf der Seite SIEGEREHRUNG.
import { CONFIG } from './config.js';
import { pixelText, textBreite } from './pixel.js';
import { t } from './texte.js';

const B = 320, H = 180, F = CONFIG.rally.farben, PLATZ = ['#ffd23c', '#d8e0ea', '#e8a060'], GRUND = 'rgba(14, 20, 28, 0.84)';

// R = Bühne aus js/zielrampe.js, name(z) = Name einer Tabellenzeile, land(z) = Kürzel, fahne(c, land, x, y) malt eine Fahne (11 x 7)
export function zeichneEhrung(c, R, { name, land, fahne }, blinkAn) {
  const { uhr, rang, sieg, JUBEL } = R;
  // Namensschilder unter den Autos: Platz, Name, Fahne
  for (const s of R.schilder) {
    if (!s.da || s.x < 8 || s.x > B - 8 || (s.y > H + 6 && s.p)) continue; // (der Name des Siegers bleibt auch in der Nahaufnahme stehen)
    const n = name(s.z), l = land(s.z), platz = `${s.p + 1}.`, wp = textBreite(platz), w = wp + 5 + textBreite(n) + (l ? 16 : 0) + 8, x = Math.round(Math.max(3, Math.min(B - w - 3, s.x - w / 2))), y = Math.round(Math.max(40, Math.min(H - (s.p ? 31 : 17), s.y - 6 + (s.p === 0 ? 9 : -5)))); // (der Sieger etwas tiefer: lange Namen stossen nicht aneinander)
    c.fillStyle = GRUND; c.fillRect(x, y, w, 13); c.fillStyle = s.z.du ? '#ff9a2e' : PLATZ[s.p] || F.dreher; c.fillRect(x, y, w, 1); c.fillRect(x, y + 12, w, 1);
    pixelText(c, platz, x + 4, y + 3, 1, PLATZ[s.p] || '#f4f4ee', 'links', null); pixelText(c, n, x + 9 + wp, y + 3, 1, s.z.du ? '#ff9a2e' : '#f4f4ee', 'links', null); if (l) fahne(c, l, x + w - 15, y + 3);
  }
  // Titel, ab dem Pokal gross dein Ergebnis
  const da = uhr >= JUBEL, text = sieg ? t('rally.gewonnen') : rang <= 3 ? t('rally.podest', { n: rang }) : t('rally.platz', { n: rang }), gross = rang <= 3 ? 2 : 1, w = da ? Math.max(textBreite(text, gross), textBreite(t('rally.ehrung'))) + 16 : textBreite(t('rally.ehrung')) + 14;
  c.fillStyle = GRUND; c.fillRect(Math.round((B - w) / 2), 2, w, da ? (gross === 2 ? 30 : 24) : 13); pixelText(c, t('rally.ehrung'), B / 2, 5, 1, '#8fb4d8', 'mitte', null);
  if (da) pixelText(c, text, B / 2, 14, gross, sieg && !blinkAn ? F.fuehrt : '#ffd23c', 'mitte');
  if (uhr > 1 && blinkAn) { const b = textBreite(t('rally.weiter')) + 10; c.fillStyle = GRUND; c.fillRect(B - b - 4, H - 15, b, 12); pixelText(c, t('rally.weiter'), B - 9, H - 12, 1, '#f4f4ee', 'rechts', null); }
}
