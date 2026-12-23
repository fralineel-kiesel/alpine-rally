// Bilder für Meilenstein 13a.1 nach screenshots/m13a1/ (Chromium, Software-Grafik, Spielbild 640x360):
//   01 alle Baumarten nah, 0.13a gegen neu; 02 je Strecke ein Fahrbild, 0.13a gegen neu; 03 Schatten in den Alpen, 0.13a gegen neu
//   node tools/m13a1-bilder.mjs --alt <ordner 0.13a> [--nur 1,2,3]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';
import { stelle } from './m13a-schnappschuss.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, will = (n) => !NUR || NUR.includes(n);
const ALT = arg('--alt'), ZIEL = path.join(WURZEL, 'screenshots', 'm13a1'); fs.mkdirSync(ZIEL, { recursive: true });
async function bild({ wurzel = WURZEL, strecke, zeit, bei, kamera = 'heck', dreh = 0, ohne = false }) {
  const s = await starteSpiel({ wurzel, breite: 640, hoehe: 360, auto: 'rt4' });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=640x360&zeit=${zeit}`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  await stelle(s.page, { bei, kamera, dreh }); // danach die Fern-Grenzen einpendeln lassen wie beim Fahren
  await s.page.evaluate(async (ohne) => { const A = window.__alpineRally, B = A.pflanzen.baeume3d; if (ohne) B.setzeAn(false); for (let i = 0; i < 40; i++) { B.neu(); B.aktualisiere(A.kamera); } B.neu(); await new Promise((r) => setTimeout(r, 400)); }, ohne);
  const b = await s.page.screenshot(); await s.schliessen(); return b.toString('base64');
}
async function blatt(datei, teile, spalten, kopf = 24) {
  const s = await starteSpiel({ breite: 640 * spalten, hoehe: (360 + kopf) * Math.ceil(teile.length / spalten) });
  await s.page.setContent(`<body style="margin:0;background:#15161a;display:flex;flex-wrap:wrap;font:bold 15px monospace;color:#e8e4d8">${teile.map(([b, t]) => `<div style="width:640px;height:${360 + kopf}px"><img width="640" height="360" src="data:image/png;base64,${b}"><div style="height:${kopf}px;line-height:${kopf}px;text-align:center">${t}</div></div>`).join('')}</body>`);
  await s.page.waitForTimeout(300); await s.page.screenshot({ path: path.join(ZIEL, datei) }); console.log(datei); await s.schliessen();
}
const reihe = async (l, f) => { const out = []; let i = 0; await Promise.all([0, 1, 2].map(async () => { while (i < l.length) { const k = i++; out[k] = await f(l[k]); } })); return out; };
const paare = async (datei, l) => { const b = await reihe(l.flatMap((x) => [{ ...x, wurzel: ALT }, x]), bild); await blatt(datei, b.map((x, i) => [x, `${l[i >> 1].text} – ${i % 2 ? 'neu' : '0.13a'}`]), 2); };

if (will('1')) execFileSync(process.execPath, [path.join(WURZEL, 'tools/m13a1-baumschau.mjs'), '--alt', ALT, '--weit', '26', '--nach', path.join(ZIEL, '01-baumarten.png')], { stdio: 'inherit' });
if (will('2')) await paare('02-fahrbilder.png', [{ strecke: 'alpen', zeit: 'tag', bei: 1500, text: 'Alpen, Tag' }, { strecke: 'finnland', zeit: 'tag', bei: 700, text: 'Finnland, Tag' }, { strecke: 'skigebiet', zeit: 'abend', bei: 2850, text: 'Skigebiet, Abend' }]);
if (will('3')) await paare('03-schatten.png', [{ strecke: 'alpen', zeit: 'morgen', bei: +(arg('--bei') || 1440), text: 'Alpen, Schlangenstrasse, Morgen' }, { strecke: 'alpen', zeit: 'abend', bei: +(arg('--bei') || 1440), text: 'Alpen, Schlangenstrasse, Abend' },
  { strecke: 'alpen', zeit: 'abend', bei: +(arg('--bei') || 1440), ohne: true, text: 'dieselbe Stelle, Bäume ausgeblendet' }]);
