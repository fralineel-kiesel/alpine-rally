// Bilder für Meilenstein 13a nach screenshots/m13a/ (Chromium, Software-Grafik, Spielbild 640x360):
//   01 Raster 3 Strecken x 3 Zeiten (gleiche Stelle je Strecke), 02 Bäume nah 0.12b gegen neu (im Spiel), 03 alle Baumarten alt/neu,
//   04 Vogelperspektive am Abend, 05 Cockpit am Abend
//   node tools/m13a-bilder.mjs --alt <ordner 0.12b> [--nur 1,2]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';
import { stelle } from './m13a-schnappschuss.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, will = (n) => !NUR || NUR.includes(n);
const ALT = arg('--alt'), ZIEL = path.join(WURZEL, 'screenshots', 'm13a'); fs.mkdirSync(ZIEL, { recursive: true });
async function bild({ wurzel = WURZEL, strecke, zeit, bei, kamera = 'heck', dreh = 0, auto = 'rt4', hud = false, fein = 1 }) {
  const s = await starteSpiel({ wurzel, breite: 640, hoehe: 360, auto, geraet: { deviceScaleFactor: fein } });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=640x360${zeit ? `&zeit=${zeit}` : ''}`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  await stelle(s.page, { bei, kamera, dreh, hud }); const b = await s.page.screenshot(); await s.schliessen(); return b.toString('base64');
}
async function blatt(datei, teile, spalten, kopf = 24) {
  const s = await starteSpiel({ breite: 640 * spalten, hoehe: (360 + kopf) * Math.ceil(teile.length / spalten) });
  await s.page.setContent(`<body style="margin:0;background:#15161a;display:flex;flex-wrap:wrap;font:bold 15px monospace;color:#e8e4d8">${teile.map(([b, t]) => `<div style="width:640px;height:${360 + kopf}px"><img width="640" height="360" src="data:image/png;base64,${b}"><div style="height:${kopf}px;line-height:${kopf}px;text-align:center">${t}</div></div>`).join('')}</body>`);
  await s.page.waitForTimeout(300); await s.page.screenshot({ path: path.join(ZIEL, datei) }); console.log(datei); await s.schliessen();
}
// höchstens drei Browser gleichzeitig
const reihe = async (l, f) => { const out = []; let i = 0; await Promise.all([0, 1, 2].map(async () => { while (i < l.length) { const k = i++; out[k] = await f(l[k]); } })); return out; };

if (will('1')) {
  const ST = [['alpen', 700], ['finnland', 1190], ['skigebiet', 2400]], l = ST.flatMap(([strecke, bei]) => ['morgen', 'tag', 'abend'].map((zeit) => ({ strecke, bei, zeit })));
  const b = await reihe(l, bild); await blatt('01-tageszeiten.png', b.map((x, i) => [x, `${'ABC'[Math.floor(i / 3)]}${i % 3 + 1}`]), 3);
}
if (will('2') && ALT) {
  const l = [['alpen', 1500, 40], ['finnland', 700, -35], ['skigebiet', 700, -40]].flatMap(([strecke, bei, dreh]) => [{ strecke, bei, dreh, wurzel: ALT }, { strecke, bei, dreh }]);
  const b = await reihe(l, bild); await blatt('02-baeume-vorher-nachher.png', b.map((x, i) => [x, i % 2 ? '0.13a' : '0.12b']), 2);
}
if (will('3')) execFileSync(process.execPath, [path.join(WURZEL, 'tools/m13a-baumschau.mjs'), '--nach', path.join(ZIEL, '03-baumarten.png')], { stdio: 'inherit' });
if (will('4')) fs.writeFileSync(path.join(ZIEL, '04-vogel-abend.png'), Buffer.from(await bild({ strecke: 'alpen', zeit: 'abend', bei: 2640, kamera: 'vogel', fein: 2 }), 'base64'));
if (will('5')) fs.writeFileSync(path.join(ZIEL, '05-cockpit-abend.png'), Buffer.from(await bild({ strecke: 'alpen', zeit: 'abend', bei: 700, kamera: 'cockpit', fein: 2 }), 'base64'));
