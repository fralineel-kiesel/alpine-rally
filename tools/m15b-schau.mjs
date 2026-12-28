// Autoschau (M15b):  node tools/m15b-schau.mjs --auto rt4 [--lack alle|<name>] [--ansicht vorn,seite,hinten,vorn34,hinten34] [--b 640] [--h 360] [--spalten 2] [--batterie] --nach bild.png
// Setzt die Ansichten zu einem Blatt zusammen und druckt Masse und Dreiecke. Fotos kommen hier nie dazu.
import fs from 'node:fs';
import { starteSpiel } from './spiel-browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; }, da = (n) => process.argv.includes(n);
const autos = arg('--auto', 'rt4').split(','), ans = arg('--ansicht', 'vorn34,hinten34,seite,vorn,hinten').split(','), b = +arg('--b', 640), h = +arg('--h', 360), sp = +arg('--spalten', 2), nach = arg('--nach', '/tmp/schau.png'), mal = +arg('--mal', 1);
const s = await starteSpiel({ breite: 640, hoehe: 360, wurzel: arg('--wurzel', undefined) }); s.page.on('pageerror', (e) => console.log('FEHLER', e.message)); s.page.on('console', (m) => { if (m.type() === 'error') console.log('KONSOLE', m.text().slice(0, 300)); });
await s.page.goto(`${s.url}/tools/m15b-schau.html`); await s.page.waitForFunction(() => window.__fertig, null, { timeout: 20000 });
const z = await s.page.evaluate(async (o) => {
  const L = []; for (const id of o.autos) for (const lack of o.lack === 'alle' ? window.__AM[id].lackierungen : [o.lack]) for (const ansicht of o.ans) L.push({ id, lack, ansicht, b: o.b, h: o.h, batterie: o.batterie, lenk: o.lenk, schmutz: o.schmutz });
  const c = document.createElement('canvas'), W = o.b * o.mal, H = o.h * o.mal; c.width = W * o.sp; c.height = H * Math.ceil(L.length / o.sp); const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  for (let i = 0; i < L.length; i++) { const im = new Image(); im.src = window.__bild(L[i]); await im.decode(); x.drawImage(im, (i % o.sp) * W, Math.floor(i / o.sp) * H, W, H); }
  return { bild: c.toDataURL(), zahlen: o.autos.map((id) => [id, window.__zahlen(id)]) };
}, { autos, ans, b, h, sp, mal, lack: arg('--lack', null), batterie: da('--batterie'), lenk: +arg('--lenk', 0), schmutz: +arg('--schmutz', 0) });
fs.writeFileSync(nach, Buffer.from(z.bild.split(',')[1], 'base64')); for (const [id, q] of z.zahlen) console.log(id, `${q.dreiecke} Dreiecke, ${q.calls} Aufrufe`, 'x', q.min[0].toFixed(3), q.max[0].toFixed(3), 'y', q.min[1].toFixed(3), q.max[1].toFixed(3), 'z', q.min[2].toFixed(3), q.max[2].toFixed(3), JSON.stringify(q.netze)); await s.schliessen(); process.exit();
