// Siegerehrung der Rally (M13d): Podest mit den ersten drei als Pixel-Figuren, Pokal, Zuschauer und Konfetti, dazu DU, auch wenn es nicht
// aufs Podest gereicht hat. Ein ganzes Bild im 320x180-Raster, gemalt aus Rechtecken; js/rallyseiten.js zeigt es als eigene Seite.
import { pixelText, textBreite } from './pixel.js';
import { CONFIG } from './config.js';
import { t } from './texte.js';

const B = 320, H = 180, K = CONFIG.rally.ehrung;
const zufallszahl = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }; // (fest je Nummer: kein Zufall pro Bild)

// Fahrer im Rennanzug, 14 breit und 24 hoch, doppelt gross. pose: 0 steht, 1 Arme hoch, 2 hält den Pokal hoch, 3 klatscht. f = Fusspunkt Mitte
function figur(c, x, y, anzug, dunkel, pose, takt, g = 2) {
  const r = (a, h, b, k, farbe) => { c.fillStyle = farbe; c.fillRect(Math.round(x + (a - 7) * g), Math.round(y - (h + k) * g), b * g, k * g); };
  r(4, 0, 3, 1, '#17181b'); r(8, 0, 3, 1, '#17181b'); r(4, 1, 3, 8, anzug); r(8, 1, 3, 8, dunkel); r(4, 8, 7, 1, dunkel); // Schuhe, Beine
  r(3, 9, 9, 8, anzug); r(3, 9, 2, 8, dunkel); r(3, 13, 9, 1, '#f4f4ee'); r(7, 9, 1, 8, dunkel); // Oberkörper mit Streifen und Reissverschluss
  r(5, 17, 5, 5, '#e8ba94'); r(5, 17, 5, 1, '#c8966f'); r(5, 21, 5, 2, '#5a3a22'); r(4, 20, 1, 2, '#5a3a22'); r(10, 20, 1, 2, '#5a3a22'); // Kopf, Haare
  r(6, 19, 1, 1, '#28201e'); r(8, 19, 1, 1, '#28201e'); if (pose) r(6, 18, 3, 1, '#a83a2a');
  const hoch = (a, s) => { r(a, 15, 2, 6 + s, dunkel); r(a, 21 + s, 2, 2, '#e8ba94'); };
  if (pose === 1) { hoch(1, takt ? 1 : 0); hoch(12, takt ? 0 : 1); } else if (pose === 2) { hoch(1, 1); hoch(12, 1); } else if (pose === 3) { r(1, 12, 2, 4, dunkel); r(12, 12, 2, 4, dunkel); r(takt ? 5 : 3, 12, 3, 2, '#e8ba94'); r(takt ? 7 : 9, 12, 3, 2, '#e8ba94'); } else { r(1, 10, 2, 7, dunkel); r(1, 9, 2, 1, '#e8ba94'); r(12, 10, 2, 7, dunkel); r(12, 9, 2, 1, '#e8ba94'); }
}
const POKAL = ['.aaaaaaaaa.', 'aabbbcbbbaa', 'a.bbbcbbb.a', 'a.bbbcbbb.a', '.a.bbbbb.a.', '..aabbbaa..', '....aba....', '....aba....', '...ddddd...', '...ddddd...'];
function pokal(c, x, y, g, glanz) { const F = { a: '#c8901c', b: '#ffd23c', c: '#fff6c8', d: '#3a2c20' }; POKAL.forEach((z, j) => { for (let i = 0; i < z.length; i++) if (z[i] !== '.') { c.fillStyle = F[z[i]]; c.fillRect(x + (i - 5) * g, y + j * g, g, g); } });
  if (glanz > 0) { c.fillStyle = '#ffffff'; const s = glanz; c.fillRect(x + 2 * g - s, y + 2 * g, 2 * s + 1, 1); c.fillRect(x + 2 * g, y + 2 * g - s, 1, 2 * s + 1); } }

// Hintergrund (einmal gemalt): Abendhimmel in Streifen, Berge, Fahnen, Podest
let grund = null;
function hintergrund() {
  if (grund) return grund;
  grund = document.createElement('canvas'); grund.width = B; grund.height = H; const c = grund.getContext('2d'), F = K.himmel;
  F.forEach((f, i) => { c.fillStyle = f; c.fillRect(0, Math.round(i * 112 / F.length), B, 20); if (i) for (let x = (i % 2) * 2; x < B; x += 4) c.fillRect(x, Math.round(i * 112 / F.length) - 1, 2, 1); });
  const berge = (spitzen, farbe, schnee) => { for (const [x0, h, b] of spitzen) for (let y = 0; y < h; y++) { const w = Math.round((b * y) / h), sch = y < h * 0.3 - (Math.floor(y / 3) % 2) * 3; c.fillStyle = sch && schnee ? schnee : farbe; c.fillRect(x0 - w, 122 - h + y, w * 2 + 1, 1); if (y > 2) { c.fillStyle = 'rgba(10,14,30,0.16)'; c.fillRect(x0, 122 - h + y, w + 1, 1); } } };
  berge([[30, 62, 60], [110, 50, 56], [215, 58, 62], [300, 70, 66]], K.berge[0], K.berge[2]); berge([[-5, 34, 60], [75, 28, 60], [160, 24, 70], [262, 32, 64], [330, 36, 50]], K.berge[1]);
  for (let x = -4; x < B; x += 9) { const h = 13 + Math.round(zufallszahl(x + 50) * 9); for (let y = 0; y < h; y++) { c.fillStyle = K.wald; const w = 1 + Math.floor(y * 0.36) + (y % 4 === 3 ? 1 : 0); c.fillRect(x - w, 126 - h + y, 2 * w, 1); } }
  c.fillStyle = K.platz; c.fillRect(0, 122, B, 58); c.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 90; i++) c.fillRect(Math.floor(zufallszahl(i) * B), 124 + Math.floor(zufallszahl(i + 300) * 40), 3, 1);
  // Rückwand mit erfundenem Schriftzug
  c.fillStyle = '#e6e2d3'; c.fillRect(56, 36, 208, 96); c.fillStyle = K.wand; c.fillRect(58, 38, 204, 92);
  c.save(); c.beginPath(); c.rect(58, 38, 204, 92); c.clip();
  for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) pixelText(c, 'ALPINE RALLY', 64 + i * 80 - (j % 2) * 40, 43 + j * 15, 1, K.wandSchrift, 'links', null);
  c.restore();
  c.fillStyle = '#9aa0a8'; c.fillRect(56, 130, 3, 26); c.fillRect(261, 130, 3, 26);
  for (const [i, x, h] of [[1, 90, 35], [2, 160, 48], [3, 230, 27]]) podest(c, i, x, h);
  return grund;
}
const PLATZ = [[160, 48], [90, 35], [230, 27]]; // Mitte x und Höhe des 1., 2. und 3. Platzes
function podest(c, nr, x, h) { const y = 158 - h; c.fillStyle = K.podest[1]; c.fillRect(x - 35, y, 70, h); c.fillStyle = K.podest[0]; c.fillRect(x - 35, y, 70, 4); c.fillStyle = K.podest[2]; c.fillRect(x - 35, y + 4, 70, 1); c.fillRect(x + 34, y + 4, 1, h - 4); }

// Das ganze Bild. T = Schlusstabelle (js/rally.js), uhr = Sekunden seit dem Öffnen
export function zeichneEhrung(c, T, uhr, blinkAn, weiter) {
  c.drawImage(hintergrund(), 0, 0);
  const ich = T.find((z) => z.du), rang = ich.gesamtRang, sieg = rang === 1, takt = Math.floor(uhr * 4) % 2, farbe = (z) => (z.du ? K.du : K.anzug[z.auto] || K.anzug.rt4);
  // Feuerwerk (nur wenn DU gewonnen hast): Sterne, die aufgehen und verblassen
  if (sieg) for (let i = 0; i < 5; i++) { const p = uhr * 0.55 + i * 0.37, n = Math.floor(p), a = p - n, x = 20 + zufallszahl(n * 7 + i) * 280, y = 24 + zufallszahl(n * 13 + i) * 34, r = 4 + a * 22; if (a > 0.85) continue; c.fillStyle = K.konfetti[(n + i) % K.konfetti.length]; for (let k = 0; k < 14; k++) { const w = k * Math.PI / 7; c.fillRect(Math.round(x + Math.cos(w) * r), Math.round(y + Math.sin(w) * r + a * a * 8), a < 0.5 ? 2 : 1, a < 0.5 ? 2 : 1); } }
  // Podest: erst nach und nach kommen Dritter, Zweiter und Sieger dazu
  for (let p = 2; p >= 0; p--) {
    const z = T[p], [x, h] = PLATZ[p], ab = (2 - p) * K.takt, da = uhr > ab, sprung = da ? Math.max(0, 1 - (uhr - ab) * 3) * -26 : 0, y = 158 - h; if (!z) continue;
    if (da) { const f = farbe(z), pose = p === 0 ? 2 : 1, huepf = p === 0 && sieg ? takt * 2 : 0; figur(c, x, y + sprung - huepf, f[0], f[1], pose, takt); if (p === 0) pokal(c, x, y - 66 + sprung - huepf, 2, Math.max(0, Math.round(3 * Math.sin(uhr * 3)))); }
    pixelText(c, `${p + 1}`, x, y + 6, h > 28 ? 2 : 1, K.zahl[p], 'mitte', '#101418');
    if (da) { const n = z.du ? t('rally.du') : z.name; if (h > 28) pixelText(c, n, x, y + 23, 1, z.du ? '#ffd23c' : '#f4f4ee', 'mitte', '#101418'); else pixelText(c, n, x, y + 14, 1, z.du ? '#ffd23c' : '#f4f4ee', 'mitte', '#101418'); if (z.land && h > 40) pixelText(c, z.land, x, y + 33, 1, '#aab4be', 'mitte', '#101418'); }
  }
  // Nicht auf dem Podest: DU stehst daneben und klatschst
  if (rang > 3 && uhr > 3 * K.takt - 0.4) { figur(c, 292, 160, K.du[0], K.du[1], 3, takt); c.fillStyle = 'rgba(18,24,32,0.85)'; c.fillRect(272, 96, 41, 11); pixelText(c, `${t('rally.du')} ${rang}.`, 292, 98, 1, '#ffd23c', 'mitte', null); }
  // Zuschauer von hinten: eine Reihe Köpfe mit Armen, hüpfen im Takt
  for (let i = 0; i < 27; i++) { const x = i * 12 + 3, h = Math.floor(zufallszahl(i + 9) * 4), auf = (Math.floor(uhr * 4 + i * 0.7) % 2) * 2, y = 167 + h - auf, f = K.zuschauer[i % K.zuschauer.length]; c.fillStyle = f; c.fillRect(x - 1, y + 7, 11, 14); if (i % 3 !== 1) { c.fillRect(x - 1, y - 3 - auf, 2, 10 + auf); c.fillRect(x + 8, y - 3 - auf, 2, 10 + auf); c.fillStyle = '#e8ba94'; c.fillRect(x - 1, y - 5 - auf, 2, 2); c.fillRect(x + 8, y - 5 - auf, 2, 2); } c.fillStyle = K.haar[i % K.haar.length]; c.fillRect(x + 1, y, 7, 7); }
  // Konfetti, wenn der Sieger oben steht (mehr, wenn DU es bist)
  if (uhr > 2 * K.takt) for (let i = 0, n = sieg ? K.konfettiSieg : rang <= 3 ? K.konfettiMenge : K.konfettiMenge >> 1; i < n; i++) { const v = 22 + zufallszahl(i) * 26, y = ((uhr - 2 * K.takt) * v + zufallszahl(i + 700) * 200) % 200 - 14, erst = (uhr - 2 * K.takt) * v < y + 14 - 0.01 && (uhr - 2 * K.takt) * v < 190 && y > (uhr - 2 * K.takt) * v; if (erst) continue; const x = zufallszahl(i + 1400) * B + Math.sin(uhr * 2 + i) * 6; c.fillStyle = K.konfetti[i % K.konfetti.length]; c.fillRect(Math.round(x), Math.round(y), takt === i % 2 ? 2 : 1, 2); }
  // Titel und was DU erreicht hast
  const text = sieg ? t('rally.gewonnen') : rang <= 3 ? t('rally.podest', { n: rang }) : t('rally.platz', { n: rang }), gross = sieg || rang <= 3 ? 2 : 1, w = Math.max(textBreite(text, gross), textBreite(t('rally.ehrung'))) + 16;
  c.fillStyle = 'rgba(18,24,32,0.86)'; c.fillRect(Math.round((B - w) / 2), 2, w, gross === 2 ? 31 : 24); pixelText(c, t('rally.ehrung'), B / 2, 5, 1, '#8fb4d8', 'mitte', null);
  pixelText(c, text, B / 2, 15, gross, sieg && !blinkAn ? '#5fe35a' : '#ffd23c', 'mitte');
  if (weiter && uhr > 3 * K.takt && blinkAn) { c.fillStyle = 'rgba(18,24,32,0.8)'; const b = textBreite(t('rally.weiter')) + 10; c.fillRect(B - b - 4, 165, b, 12); pixelText(c, t('rally.weiter'), B - 9, 168, 1, '#f4f4ee', 'rechts', null); }
}
