// Arbeits- und Berichtbilder für M13b (Nacht): Auto an eine Stelle setzen, Kamera, Licht und Batterie wählen, Bild 640x360.
//   node tools/m13b-schnappschuss.mjs --strecke alpen --zeit nacht --bei 300,900:20 [--kamera heck,vogel] [--licht abblend|fern|aus]
//     [--batterie auto|an|aus] [--auto rt4] [--wurzel <0.13a.1>] [--nach <ordner>] [--name x] [--blatt <spalten>] [--breit 480] [--wetter regen] [--js "A.…"]
//   Stelle = Streckenmeter[:Drehung in Grad[:Meter neben der Mitte]]; --js läuft vor jedem Bild (A = Spiel); --blatt = alle Bilder in ein Blatt
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

export const arg = (n, s = null) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };

// Eine Stelle aufnehmen (o: bei, kamera, dreh, seite, licht, bremse, js, warte)
export async function stelle(page, o) {
  return page.evaluate(async (o) => {
    const A = window.__alpineRally;
    A.anhalten = true;
    if (A.hudSchalter.an !== !!o.hud) A.hudUmschalten();
    A.hudSchalter.hinweis = 0;
    A.start({ countdown: false });
    if (o.licht && A.lampen) A.lampen.setze(o.licht);
    A.kams.setze(o.kamera || 'heck', false);
    A.setzeAuf(o.bei, o.seite || 0); A.physik.richtung -= (o.dreh || 0) * Math.PI / 180;
    A.lichtEin.bremse = o.bremse ? 1 : 0;
    A.autoZeichnen(1 / 60, 0);
    A.kameraSofort();
    if (o.js) await (0, eval)(`(async (A) => { ${o.js} })`)(A);
    await new Promise((r) => setTimeout(r, o.warte ?? 600));
    return { calls: A.szeneInfo.calls, dreiecke: A.szeneInfo.dreiecke };
  }, o);
}
export async function oeffne({ wurzel = WURZEL, strecke, zeit, auto = 'rt4', batterie, doppelt = false, sonst = {}, wetter = null, uhr = false }) {
  const s = await starteSpiel({ wurzel, breite: 640, hoehe: 360, auto, geraet: { deviceScaleFactor: doppelt ? 2 : 1 } });
  // uhr: stehende Uhr, window.__bild(n) rechnet n Bilder zu genau 1/60 s (Bewegung wie auf einem echten Gerät, egal wie langsam hier gezeichnet wird)
  if (uhr) await s.page.addInitScript(() => { let jetzt = 0, z = 1; const warte = []; Math.random = () => { z = (z * 16807) % 2147483647; return z / 2147483647; }; performance.now = () => jetzt; window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; }; window.cancelAnimationFrame = () => {}; window.__bild = (n) => { for (let i = 0; i < n; i++) { jetzt += 1000 / 60; for (const f of warte.splice(0)) f(jetzt); } }; });
  await s.page.addInitScript((e) => localStorage.setItem('alpineRally.einstellungen', JSON.stringify(e)), { ...(zeit ? { zeit } : {}), ...(batterie ? { batterie } : {}), ...sonst });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=640x360${wetter ? `&wetter=${wetter}` : ''}`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 180000, polling: 100 });
  return s;
}
export async function blattBauen(dateien, spalten, breit, ziel, titel = null, hoch = breit * 9 / 16) { // (hoch: M13d, Handy-Bilder)
  const g = breit, h = hoch, z = Math.ceil(dateien.length / spalten), th = titel ? 18 : 0;
  const s = await starteSpiel({ breite: g * spalten, hoehe: Math.round((h + th) * z) });
  await s.page.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;background:#111;color:#eee;font:13px sans-serif">${dateien.map((d, i) => `<div style="width:${g}px">${titel ? `<div style="height:${th}px;line-height:${th}px;padding-left:6px">${titel[i]}</div>` : ''}<img style="display:block;image-rendering:pixelated" width="${g}" height="${h}" src="data:image/png;base64,${fs.readFileSync(d).toString('base64')}"></div>`).join('')}</body>`);
  await s.page.waitForTimeout(300);
  await s.page.screenshot({ path: ziel });
  await s.schliessen();
}

if (process.argv[1] && process.argv[1].endsWith('m13b-schnappschuss.mjs')) {
  const nach = arg('--nach', '/tmp/m13b-bilder'), name = arg('--name', 'bild'), blatt = +arg('--blatt', 0), laeufe = [], alle = [];
  fs.mkdirSync(nach, { recursive: true });
  for (const strecke of arg('--strecke', 'alpen').split(',')) for (const zeit of arg('--zeit', 'nacht').split(',')) laeufe.push([strecke, zeit]);
  const einer = async ([strecke, zeit], nr) => {
    const dateien = alle[nr] = [], s = await oeffne({ wurzel: arg('--wurzel', WURZEL), strecke, zeit, auto: arg('--auto', 'rt4'), batterie: arg('--batterie'), wetter: arg('--wetter') });
    for (const licht of arg('--licht', 'abblend').split(',')) for (const kamera of arg('--kamera', 'heck').split(',')) for (const b of arg('--bei', '300').split(',')) {
      const [bei, dreh, seite] = b.split(':').map(Number);
      const info = await stelle(s.page, { bei, kamera, dreh, seite, licht, bremse: process.argv.includes('--bremse'), hud: process.argv.includes('--hud'), js: arg('--js') });
      const datei = path.join(nach, `${name}-${strecke}-${zeit}-${licht}-${kamera}-${bei}${dreh ? '-' + dreh : ''}.png`);
      await s.page.screenshot({ path: datei }); dateien.push(datei);
      console.log(path.basename(datei), JSON.stringify(info));
    }
    await s.schliessen();
  };
  let naechster = 0; // höchstens drei Browser gleichzeitig
  await Promise.all([0, 1, 2].map(async () => { while (naechster < laeufe.length) { const n = naechster++; await einer(laeufe[n], n); } }));
  if (blatt) await blattBauen(alle.flat(), blatt, +arg('--breit', 480), path.join(nach, `${name}-blatt.png`));
}
