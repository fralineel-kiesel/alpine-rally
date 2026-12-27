// Die zwei Pixelbilder der Kacheln unter FAHREN (M13f): EINZELETAPPE (Auto auf der Passstrasse, Stoppuhr) und RALLY (Podest, Pokal, Route).
// Einmal gemalt (je Grösse), danach nur kopiert. Keine Bilddateien, alles Rechtecke.

const rechteck = (c, f, x, y, b, h) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(b), Math.round(h)); };
// Berg als Treppe aus Zeilen: Spitze (x, y), Fuss bei yFuss, steil = Breite je Zeile, oben "schnee" Zeilen weiss
function berg(c, x, y, yFuss, steil, farbe, hell, schnee) {
  for (let j = 0; y + j < yFuss; j++) {
    const w = Math.max(1, Math.round(j * steil) + ((j * 7) % 3)), zack = j > schnee - 3 ? ((j * 5) % 4) : 0;
    rechteck(c, j < schnee ? '#f4f6fa' : hell, x - w, y + j, w, 1);
    rechteck(c, j < schnee - zack ? '#c8d4e6' : farbe, x, y + j, w, 1);
  }
}
const verlauf = (c, b, h, farben) => farben.forEach((f, i) => rechteck(c, f, 0, i * h / farben.length, b, h / farben.length + 1));
const tanne = (c, x, y, g, f) => { for (let i = 0; i < g; i++) { const w = 1 + (i % 4) + Math.floor(i / 4); rechteck(c, f, x - w, y - g + i, w * 2 + 1, 1); } rechteck(c, '#4a3424', x, y, 1, 2); };
// Pixelbild aus Zeichen
const muster = (c, zeilen, farben, x, y, g = 1) => zeilen.forEach((z, j) => { for (let i = 0; i < z.length; i++) { const f = farben[z[i]]; if (f) rechteck(c, f, x + i * g, y + j * g, g, g); } });

// Rallyauto von hinten
const HECK = ['....rrrrrrrr....', '...rddddddddr...', '..rdddddddddr...', '.rwwwwwwwwwwwwr.', 'rrrrrrrrrrrrrrrr', 'rgrrrrwwwwrrrrgr', 'rgrrrrwsswrrrrgr', 'ssssssssssssssss', '.sss........sss.', '.sss........sss.'];
// Autos von der Seite (für das Podest)
const SEITE = ['....aaaaaa......', '...addaddaa.....', '..addadddaaa....', 'aaaaaaaaaaaaaaa.', 'awwwaaaaaaaawwaa', 'aassaaaaaaassaaa', '..ss.......ss...'];
const POKAL = ['ggggggggg', 'g.ghhgg.g', 'g.ghhgg.g', 'g.ghhgg.g', '.gghhggg.', '..ggggg..', '...ggg...', '....g....', '....g....', '..ggggg..', '..bbbbb..', '..bbbbb..'];
const UHR = ['....sss....', '.....s.....', '...sssss...', '..swwwwws..', '.swwwrwwws.', '.swwwrwwws.', '.swwwrrwws.', '.swwwwwwws.', '..swwwwws..', '...sssss...'];

function einzel(c, b, h) {
  verlauf(c, b, h * 0.62, ['#4a8ad0', '#5c9cdc', '#78b2e6', '#98c8ee', '#c0def4']);
  rechteck(c, '#fff2b0', b * 0.17, 9, 9, 9); rechteck(c, '#fff2b0', b * 0.17 - 2, 11, 13, 5); rechteck(c, '#fff2b0', b * 0.17 + 2, 7, 5, 13);
  const f = Math.round(h * 0.6);
  berg(c, b * 0.36, 9, f, 1.15, '#5a7298', '#7c94b8', 10); berg(c, b * 0.66, 15, f, 1.1, '#4e668c', '#7088ac', 8); berg(c, b * 0.92, 11, f, 1.2, '#5a7298', '#7c94b8', 9); berg(c, b * 0.05, 20, f, 1.2, '#4e668c', '#7088ac', 6);
  rechteck(c, '#4f8a3c', 0, f, b, h - f); for (let i = 0; i < 60; i++) rechteck(c, i % 2 ? '#5c9a46' : '#447a34', (i * 37) % b, f + 2 + ((i * 23) % (h - f)), 3, 1);
  // Strasse in Schlangenlinie vom Auto bis zum Zielbogen am Horizont
  for (let y = f; y < h; y++) { const t = (y - f) / (h - f), m = b * (0.52 + Math.sin((1 - t) * 5.2) * 0.17 * (1 - t) * 1.2), w = 2 + t * t * 34 + t * 5; rechteck(c, '#e8e4d8', m - w - 1, y, w * 2 + 2, 1); rechteck(c, y % 3 ? '#6c7078' : '#74787f', m - w, y, w * 2, 1); if (Math.floor(8 / (t + 0.12)) % 2) rechteck(c, '#f0ece0', m - t, y, 1 + t * 2, 1); }
  for (const [x, y, g] of [[0.08, 0.86, 17], [0.17, 0.74, 11], [0.9, 0.9, 19], [0.8, 0.73, 10], [0.96, 0.72, 10], [0.02, 0.7, 9]]) tanne(c, Math.round(b * x), Math.round(h * y), g, '#1f5432');
  muster(c, HECK, { r: '#d8281e', d: '#1c2a3c', w: '#f4f4ee', g: '#ffd23c', s: '#14161a' }, Math.round(b * 0.52 - 16), h - 23, 2);
  muster(c, UHR, { s: '#22262e', w: '#f8f6ec', r: '#d8281e' }, b - 28, 3, 2);
}
function rally(c, b, h) {
  verlauf(c, b, h, ['#2c2a5c', '#46377a', '#74488c', '#b05c84', '#e08468', '#f4b060']);
  const f = h - 13;
  berg(c, b * 0.2, 27, f, 1.3, '#3a3460', '#50467a', 6); berg(c, b * 0.55, 34, f, 1.3, '#342e58', '#463c6c', 0); berg(c, b * 0.86, 25, f, 1.3, '#3a3460', '#50467a', 7);
  rechteck(c, '#3c4a3a', 0, f, b, h - f); rechteck(c, '#4a5a46', 0, f, b, 1);
  // Route mit Etappen: gestrichelte Linie von Punkt zu Punkt, am Ende die Zielflagge
  const p = [[8, 16], [30, 8], [52, 15], [76, 7], [100, 14]].map(([x, y]) => [x * b / 124, y]);
  for (let i = 1; i < p.length; i++) for (let k = 0; k <= 10; k++) if (k % 2) rechteck(c, '#f4f4ee', p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / 10, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / 10, 2, 1);
  p.forEach(([x, y], i) => { rechteck(c, '#101418', x - 2, y - 2, 6, 6); rechteck(c, i < 2 ? '#4cd060' : '#ffd23c', x - 1, y - 1, 4, 4); });
  { const x = Math.round(b * 0.9), y = 3; rechteck(c, '#e6e2d3', x, y, 1, 18); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) rechteck(c, (i + j) % 2 ? '#14161a' : '#f4f4ee', x + 1 + i * 2, y + j * 2, 2, 2); }
  // Podest mit drei Autos, der Pokal über dem Sieger
  const m = Math.round(b / 2), stufe = (x, hoch, farbe, z) => { rechteck(c, farbe, x - 18, h - 5 - hoch, 36, hoch); rechteck(c, '#ffffff', x - 18, h - 5 - hoch, 36, 1); rechteck(c, 'rgba(0, 0, 0, 0.25)', x + 14, h - 4 - hoch, 4, hoch - 1); muster(c, z, { x: '#1c1c20' }, x - 2, h - 2 - hoch); };
  const auto = (x, hoch, a) => muster(c, SEITE, { a, d: '#1c2a3c', w: '#f4f4ee', s: '#14161a' }, x - 16, h - 5 - hoch - 14, 2);
  stufe(m - 37, 12, '#c8d0da', ['xxx', '..x', 'xxx', 'x..', 'xxx']); stufe(m + 37, 9, '#d8945c', ['xxx', '..x', '.xx', '..x', 'xxx']); stufe(m, 18, '#ffd23c', ['.x.', 'xx.', '.x.', '.x.', 'xxx']);
  auto(m - 37, 12, '#2f6ed8'); auto(m + 37, 9, '#3a9a4a'); auto(m, 18, '#e8382a');
  muster(c, POKAL, { g: '#ffd23c', h: '#fff4b0', b: '#5a3a20' }, m - 9, h - 5 - 18 - 14 - 25, 2);
  for (let i = 0; i < 26; i++) rechteck(c, ['#ffd23c', '#ff6a4a', '#4cd0e0', '#f4f4ee'][i % 4], (i * 47 + 9) % b, 22 + ((i * 29) % (h - 46)), 1 + (i % 2), 1);
}
const fertig = new Map();
// Bild 'einzel' oder 'rally' in ein Feld b x h malen
export function zeichneKachelBild(c, art, x, y, b, h) {
  const k = `${art}${b}x${h}`;
  if (!fertig.has(k)) { const l = document.createElement('canvas'); l.width = b; l.height = h; (art === 'rally' ? rally : einzel)(l.getContext('2d'), b, h); fertig.set(k, l); }
  c.drawImage(fertig.get(k), x, y);
}
