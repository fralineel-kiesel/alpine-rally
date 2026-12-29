// Arbeitsbilder zur Touch-Anordnung (M16a, Teil A):  node tools/m16a-touchbilder.mjs --aus <ordner> [--sprache en]
// Chromium mit Touch-Emulation: hoch, quer, gespiegelt, kleinstes Fenster; dazu GRAFIK-Seite und Steuerung.
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel } from './spiel-browser.mjs';

const arg = (n, s = null) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };
const AUS = arg('--aus', '/tmp/m16a-touch'), SPRACHE = arg('--sprache', 'de');
fs.mkdirSync(AUS, { recursive: true });
const FAELLE = [['hoch', 402, 874, {}], ['quer', 874, 402, {}], ['quer-gespiegelt', 874, 402, { touchLayout: 'gespiegelt' }], ['hoch-klein', 320, 568, {}], ['quer-klein', 568, 320, {}], ['hoch-gespiegelt', 402, 874, { touchLayout: 'gespiegelt' }]];
for (const [name, W, H, einst] of FAELLE) {
  if (arg('--nur') && !arg('--nur').split(',').includes(name)) continue;
  const s = await starteSpiel({ breite: W, hoehe: H, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, auto: '' });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus`);
  await s.page.waitForFunction(() => window.__alpineRally && window.__alpineRally.touch, null, { timeout: 120000 });
  await s.page.evaluate(async ([v, sp]) => {
    const A = window.__alpineRally, E = await import('/js/einstellungen.js');
    for (const [k, w] of Object.entries({ ...v, sprache: sp })) E.setze(k, w);
    A.start({ countdown: false }); A.anhalten = true;
    await new Promise((r) => setTimeout(r, 1500));
  }, [einst, SPRACHE]);
  await s.page.screenshot({ path: path.join(AUS, `${name}.png`) });
  if (name === 'quer') {
    for (const seite of ['steuerung', 'einstGrafik']) {
      await s.page.evaluate(async (seite) => { const A = window.__alpineRally; A.menue.oeffne(A.seiten[seite] || A.menue.seite); await new Promise((r) => setTimeout(r, 900)); }, seite).catch((e) => console.log(seite, String(e).split('\n')[0]));
      await s.page.screenshot({ path: path.join(AUS, `seite-${seite}.png`) });
    }
  }
  await s.schliessen();
  console.log(name);
}
