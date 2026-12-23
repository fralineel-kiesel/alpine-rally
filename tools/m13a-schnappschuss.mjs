// Schnappschüsse für M13a (Arbeitsbilder und Bericht): Auto an eine Stelle setzen, Kamera wählen, Bild 640x360.
//   node tools/m13a-schnappschuss.mjs --strecke alpen --bei 300,900 [--kamera heck] [--zeit abend] [--baeume einfach] [--wurzel <0.12b>]
//     [--nach <ordner>] [--name x] [--doppelt] [--auto rt4] [--blatt <spalten>]   (--blatt: alle Bilder in ein Blatt, halb so gross)
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (n, s = null) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };

// Eine Stelle aufnehmen: seite = Meter neben der Mitte, dreh = Grad gegen die Fahrtrichtung, frei = [x, y, z, zielX, zielY, zielZ] relativ
export async function stelle(page, { bei, kamera = 'heck', dreh = 0, seite = 0, hud = false, warte = 700 }) {
  return page.evaluate(async ({ bei, kamera, dreh, seite, hud, warte }) => {
    const A = window.__alpineRally;
    A.anhalten = true;
    if (A.hudSchalter.an !== hud) A.hudUmschalten();
    A.hudSchalter.hinweis = 0;
    A.start({ countdown: false });
    A.kams.setze(kamera, false);
    A.setzeAuf(bei, seite); A.physik.richtung -= dreh * Math.PI / 180;
    A.autoZeichnen(1 / 60, 0);
    A.kameraSofort();
    await new Promise((r) => setTimeout(r, warte));
    return { calls: A.szeneInfo.calls, dreiecke: A.szeneInfo.dreiecke, baeume: A.pflanzen.baeume3d ? { ...A.pflanzen.baeume3d.info } : null };
  }, { bei, kamera, dreh, seite, hud, warte });
}

if (process.argv[1] && process.argv[1].endsWith('m13a-schnappschuss.mjs')) {
  const wurzel = arg('--wurzel', WURZEL), nach = arg('--nach', '/tmp/m13a-bilder'), name = arg('--name', 'bild');
  const doppelt = process.argv.includes('--doppelt'), blatt = +arg('--blatt', 0);
  fs.mkdirSync(nach, { recursive: true });
  const laeufe = [], alle = [];
  for (const strecke of arg('--strecke', 'alpen').split(',')) for (const zeit of arg('--zeit', '').split(',')) laeufe.push([strecke, zeit]);
  const einer = async ([strecke, zeit], nr) => {
    const dateien = alle[nr] = [];
    const s = await starteSpiel({ wurzel, breite: 640, hoehe: 360, auto: arg('--auto', 'rt4'), geraet: { deviceScaleFactor: doppelt ? 2 : 1 } });
    await s.page.addInitScript(([z, b]) => localStorage.setItem('alpineRally.einstellungen', JSON.stringify({ ...(z ? { zeit: z } : {}), ...(b ? { baeume: b } : {}) })), [zeit, arg('--baeume', '')]);
    await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=640x360`);
    await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
    for (const kamera of arg('--kamera', 'heck').split(',')) for (const b of arg('--bei', '300').split(',')) {
      const [bei, dreh, seite] = b.split(':').map(Number);
      const info = await stelle(s.page, { bei, kamera, dreh: dreh || 0, seite: seite || 0 });
      const datei = path.join(nach, `${name}-${strecke}${zeit ? '-' + zeit : ''}-${kamera}-${bei}${dreh ? '-' + dreh : ''}.png`);
      await s.page.screenshot({ path: datei });
      dateien.push(datei);
      console.log(path.basename(datei), JSON.stringify(info));
    }
    await s.schliessen();
  };
  // höchstens drei Browser gleichzeitig (Software-Grafik braucht Rechenzeit)
  let naechster = 0;
  await Promise.all([0, 1, 2].map(async () => { while (naechster < laeufe.length) { const n = naechster++; await einer(laeufe[n], n); } }));
  const dateien = alle.flat();
  if (blatt) {
    const z = Math.ceil(dateien.length / blatt), g = +arg('--breit', 480), h = g * 9 / 16;
    const s = await starteSpiel({ breite: g * blatt, hoehe: Math.round(h * z) });
    await s.page.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${dateien.map((d) => `<img width="${g}" height="${h}" src="data:image/png;base64,${fs.readFileSync(d).toString('base64')}">`).join('')}</body>`);
    await s.page.waitForTimeout(300);
    await s.page.screenshot({ path: path.join(nach, `${name}-blatt.png`) });
    await s.schliessen();
  }
}
