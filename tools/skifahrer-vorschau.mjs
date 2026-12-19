// Vorschau der Skifahrer-Bilder (M11c.1):  node tools/skifahrer-vorschau.mjs [--aus <datei.png>]
// Zeichnet ein Blatt auf Schnee-Hintergrund: oben alle 16 Bilder in den drei Stufen (gross 32 px, mittel 16 px, klein 8 px;
// je Stufe gleich gross vergrössert, ohne Glätten), darunter alle Jackenfarben (Seite, vorn, hinten) und die drei Stufen
// in echter Pixelgrösse nebeneinander. Farben werden wie im Shader ersetzt (Schlüsselfarben, js/skifahrerbild.js).
// Standard: screenshots/m11c1/01-skifahrer-blatt.png
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const aus = arg('--aus') || path.join(WURZEL, 'screenshots', 'm11c1', '01-skifahrer-blatt.png');
fs.mkdirSync(path.dirname(aus), { recursive: true });

const s = await starteSpiel({ breite: 640, hoehe: 360 });
await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet`);
await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
const daten = await s.page.evaluate(async () => {
  const M = await import('/js/skifahrerbild.js');
  const { CONFIG } = await import('/js/config.js');
  const A = M.skifahrerAtlas(), Q = A.leinwand.c, qctx = Q.getContext('2d'), roh = qctx.getImageData(0, 0, A.breite, A.hoehe).data;
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const ZOOM = 3, Z = 96; // je Bild 96 x 96 Pixel auf dem Blatt
  const reihen = 3 + 3 + 1, B = 16 * Z + 40, H = reihen * (Z + 26) + 60;
  const c = document.createElement('canvas'); c.width = B; c.height = H;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  // Schnee (leicht gesprenkelt, fest)
  g.fillStyle = '#eef3fa'; g.fillRect(0, 0, B, H);
  let r = 7; for (let i = 0; i < B * H / 60; i++) { r = (r * 1103515245 + 12345) & 0x7fffffff; const x = r % B; r = (r * 1103515245 + 12345) & 0x7fffffff; g.fillStyle = r % 3 ? '#e2e9f3' : '#fbfdff'; g.fillRect(x, (r >> 8) % H, 2, 2); }
  g.fillStyle = '#20242c'; g.font = 'bold 14px monospace';
  // ein Bild (Stufe st, Nummer nr, Farben f) an x, y in Grösse z zeichnen
  const bild = (st, nr, f, x, y, z, spiegel = false) => {
    const S = M.STUFEN[st], ox = nr * S, oy = A.y0[st], k = z / S;
    const J = hex(f.jacke), Sf = hex(f.streifen), Ho = hex(f.hose), He = hex(f.helm);
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
      const i = ((oy + v) * A.breite + ox + u) * 4; if (roh[i + 3] < 128) continue;
      let p = [roh[i], roh[i + 1], roh[i + 2]];
      if (p[0] === 255 && p[1] === 0 && p[2] === 0) p = f.muster && ((ox + u + (A.hoehe - 1 - oy - v)) % 2) ? Sf : J;
      else if (p[0] === 0 && p[1] === 255 && p[2] === 0) p = Sf; else if (p[0] === 0 && p[1] === 0 && p[2] === 255) p = Ho; else if (p[0] === 255 && p[1] === 0 && p[2] === 255) p = He;
      g.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`;
      g.fillRect(x + (spiegel ? S - 1 - u : u) * k, y + v * k, Math.ceil(k), Math.ceil(k));
    }
  };
  const namen = ['Seite Hocke', 'Seite A', 'Seite B', 'vorn L', 'vorn M', 'vorn R', 'hinten L', 'hinten M', 'hinten R', 'Fall 1', 'Fall 2', 'Fall 3', 'Fall 4', 'liegt', 'aufst. 1', 'aufst. 2'];
  const stufenN = ['GROSS 32 px', 'MITTEL 16 px', 'KLEIN 8 px'];
  let y = 10;
  for (let st = 0; st < 3; st++) {
    g.fillStyle = '#20242c'; g.fillText(stufenN[st], 20, y + 12); y += 18;
    for (let nr = 0; nr < 16; nr++) { bild(st, nr, M.skifahrerFarben(nr), 20 + nr * Z, y, Z); if (st === 0) { g.font = '10px monospace'; g.fillStyle = '#20242c'; g.fillText(namen[nr], 22 + nr * Z, y + Z + 10); g.font = 'bold 14px monospace'; } }
    y += Z + (st === 0 ? 14 : 4);
  }
  // alle Jackenfarben (Seite A, vorn M, hinten M) gross
  y += 6; g.fillStyle = '#20242c'; g.fillText(`JACKEN (${CONFIG.skifahrer.jacken.length} FARBEN, HOSEN ${CONFIG.skifahrer.hosen.length}, HELME ${CONFIG.skifahrer.helme.length})`, 20, y + 12); y += 18;
  const n = CONFIG.skifahrer.jacken.length;
  for (let j = 0; j < n; j++) for (const [k, nr] of [[0, M.BILD.seiteA], [1, M.BILD.vornM], [2, M.BILD.hintenM]]) bild(0, nr, M.skifahrerFarben(j), 20 + (j * 3 + k) * (Z * 0.6), y, Z * 0.6);
  y += Z * 0.6 + 10;
  // echte Grösse (1 Pixel = 1 Pixel): wie im Spiel bei ca. 10 / 22 / 45 m (640x360)
  g.fillStyle = '#20242c'; g.fillText('ECHTE PIXELGROESSE: GROSS / MITTEL / KLEIN', 20, y + 12); y += 18;
  for (let st = 0; st < 3; st++) for (let j = 0; j < 9; j++) bild(st, [M.BILD.seiteA, M.BILD.vornM, M.BILD.hintenL][j % 3], M.skifahrerFarben(j), 20 + st * 360 + j * 38, y, M.STUFEN[st]);
  const zaehl = { bilder: M.BILDER, stufen: M.STUFEN.length, posen: M.POSEN };
  // auf den Inhalt zuschneiden
  const k = document.createElement('canvas'); k.width = B; k.height = Math.ceil(y + 44); k.getContext('2d').drawImage(c, 0, 0);
  return { png: k.toDataURL('image/png'), zaehl };
});
const roh = Buffer.from(daten.png.split(',')[1], 'base64');
fs.writeFileSync(aus, roh);
console.log(`Blatt geschrieben: ${aus} (${roh.length} Bytes); ${daten.zaehl.bilder} Bilder x ${daten.zaehl.stufen} Stufen, Posen ${JSON.stringify(daten.zaehl.posen)}`);
await s.schliessen();
