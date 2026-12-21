// Bilder für Meilenstein 11d nach screenshots/m11d/ (Chromium, Software-Grafik):
//   01-vogel-skigebiet.png (Vogelperspektive an einer Kehre mit Bergen), 02-haube-anstieg.png (Motorhaube im steilsten
//   Anstieg, Lanza Delto ROSSO), 03-heck-skifahrer.png (HECK mit Pisten und Skifahrern), 04-touch-kamera-knopf.png (Touch-Layout
//   mit KAM, Hoch- und Querformat nebeneinander).   node tools/m11d-bilder.mjs [--nur 1,2]
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const ZIEL = path.join(WURZEL, 'screenshots', 'm11d');
fs.mkdirSync(ZIEL, { recursive: true });
const NUR = (() => { const i = process.argv.indexOf('--nur'); return i > 0 ? process.argv[i + 1].split(',') : null; })();
const teil = (k) => !NUR || NUR.includes(k);
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

async function spielBild(datei, { strecke, s0, kamera, auto = 'rt4', lack = null, sekunden = 4, tempo = 0 }) {
  const s = await starteSpiel({ breite: 1280, hoehe: 720, auto });
  const e = { kamera, ...(lack ? { lacke: { [auto]: lack } } : {}) };
  await s.page.addInitScript((e) => { localStorage.setItem('alpineRally.einstellungen', JSON.stringify(e)); }, e);
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=640x360`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  await s.page.evaluate(([s0, tempo]) => {
    const A = window.__alpineRally, P = A.physik; A.start({ countdown: false }); A.setzeAuf(s0); A.kameraSofort();
    if (tempo) { P.vx = Math.sin(P.richtung) * tempo / 3.6; P.vz = Math.cos(P.richtung) * tempo / 3.6; A.testEingabe = { gas: 0.5 }; }
  }, [s0, tempo]);
  await warte(sekunden * 1000);
  await s.page.evaluate(() => { window.__alpineRally.testEingabe = null; window.__alpineRally.rennen.meldung = null; });
  await warte(300);
  await s.page.screenshot({ path: path.join(ZIEL, datei) });
  await s.schliessen();
  console.log('Bild', datei);
}

if (teil('1')) await spielBild('01-vogel-skigebiet.png', { strecke: 'skigebiet', s0: 1400, kamera: 'vogel', sekunden: 3, tempo: 35 });
if (teil('2')) await spielBild('02-haube-anstieg.png', { strecke: 'skigebiet', s0: 396, kamera: 'haube', auto: 'delto', lack: 'rosso', sekunden: 2, tempo: 25 });
if (teil('3')) await spielBild('03-heck-skifahrer.png', { strecke: 'skigebiet', s0: 1240, kamera: 'heck', sekunden: 6, tempo: 20 });
if (teil('4')) {
  // Touch: Hoch- und Querformat (Handy, emuliert), dann nebeneinander auf ein Blatt
  const teile = [];
  for (const [W, H] of [[402, 874], [874, 402]]) {
    const s = await starteSpiel({ breite: W, hoehe: H, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } });
    await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=alpen`);
    await s.page.waitForFunction(() => window.__alpineRally && window.__alpineRally.touch, null, { timeout: 120000, polling: 100 });
    await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.setzeAuf(600); A.kameraSofort(); });
    await warte(2500);
    teile.push({ W, H, b64: (await s.page.screenshot()).toString('base64') });
    await s.schliessen();
  }
  const s = await starteSpiel({ breite: 1800, hoehe: 900 });
  await s.page.setContent(`<body style="margin:0;background:#1b2028;display:flex;gap:24px;align-items:center;padding:12px">
    <img src="data:image/png;base64,${teile[0].b64}" style="width:${teile[0].W}px;height:${teile[0].H}px">
    <img src="data:image/png;base64,${teile[1].b64}" style="width:${teile[1].W * 1.4}px;height:${teile[1].H * 1.4}px"></body>`);
  await warte(500);
  await s.page.screenshot({ path: path.join(ZIEL, '04-touch-kamera-knopf.png'), clip: { x: 0, y: 0, width: 1700, height: 900 } });
  await s.schliessen();
  console.log('Bild 04-touch-kamera-knopf.png');
}
