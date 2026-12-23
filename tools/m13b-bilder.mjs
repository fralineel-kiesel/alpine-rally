// Bilder für Meilenstein 13b nach screenshots/m13b/ (Chromium, Software-Grafik, Spielbild 640x360):
//   01 je Strecke nachts ohne Batterie (Abblendlicht) und mit Batterie (Fernlicht); 02 alle vier Kameras; 03 Cockpit und Garage; 04 Nordlicht, Flutlicht,
//   Dorf, Fackeln.   node tools/m13b-bilder.mjs [--nur 1,2,3,4]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';
import { oeffne, stelle, blattBauen, arg } from './m13b-schnappschuss.mjs';

const NUR = arg('--nur') ? arg('--nur').split(',') : null, will = (n) => !NUR || NUR.includes(n), ZIEL = path.join(WURZEL, 'screenshots', 'm13b'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'm13b-')); fs.mkdirSync(ZIEL, { recursive: true });
let nr = 0;
async function bild({ strecke, batterie = 'an', auto = 'rt4', bremse = false, ...o }) {
  const s = await oeffne({ strecke, zeit: 'nacht', batterie, auto }); await stelle(s.page, { ...o, bremse, warte: 900 }); const d = path.join(T, `${nr++}.png`); await s.page.screenshot({ path: d }); await s.schliessen(); return d;
}
async function garage(auto) { // Garage-Seite, Zeiger auf LAMPENBATTERIE, Front schräg zur Kamera
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto }); await s.page.addInitScript((e) => localStorage.setItem('alpineRally.einstellungen', JSON.stringify(e)), { zeit: 'nacht', batterie: 'an', auto });
  await s.page.goto(`${s.url}/index.html?ton=aus&strecke=skigebiet&aufloesung=640x360`); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 180000 });
  await s.page.evaluate(async () => { const A = window.__alpineRally, w = (n) => new Promise((r) => setTimeout(r, n)); A.zumMenue(); await w(500); A.menue.oeffne(A.seiten.auto); await w(900); for (let i = 0; i < 20 && !(A.seiten.auto.eintraege()[A.menue.wahl] || {}).batterie; i++) A.menue.taste('ArrowDown'); for (let i = 0; i < 5000; i++) { const g = ((A.garage.winkel * 180 / Math.PI) % 360 + 360) % 360; if (g > 20 && g < 42) break; await w(4); } A.CONFIG.garage.drehDauer = 1e9; await w(400); });
  const d = path.join(T, `${nr++}.png`); await s.page.screenshot({ path: d }); await s.schliessen(); return d;
}
const reihe = async (l) => { const o = []; for (let i = 0; i < l.length; i += 3) o.push(...await Promise.all(l.slice(i, i + 3).map((f) => f()))); return o; };
const blatt = async (name, teile, spalten) => { await blattBauen(await reihe(teile.map((t) => t[1])), spalten, 640, path.join(ZIEL, name), teile.map((t) => t[0])); console.log(name); };
if (will('1')) await blatt('01-strecken.png', [['Alpen', 'alpen', 1500], ['Finnland', 'finnland', 2130], ['Skigebiet', 'skigebiet', 290]].flatMap(([n, strecke, bei]) => [[`${n}: ohne Batterie, Abblendlicht`, () => bild({ strecke, bei, batterie: 'aus', licht: 'abblend' })], [`${n}: mit Batterie, Fernlicht`, () => bild({ strecke, bei, licht: 'fern' })]]), 2);
if (will('2')) await blatt('02-kameras.png', [['HECK (bremst)', 'heck'], ['VOGEL', 'vogel'], ['HAUBE', 'haube'], ['COCKPIT', 'cockpit']].map(([n, kamera]) => [`${n}: Alpen, Batterie, Abblendlicht`, () => bild({ strecke: 'alpen', bei: 810, kamera, licht: 'abblend', bremse: kamera === 'heck' })]), 2);
if (will('3')) await blatt('03-cockpit-garage.png', [['Cockpit Subora Imprexa', () => bild({ strecke: 'finnland', bei: 850, kamera: 'cockpit', auto: 'imprexa', licht: 'fern' })], ['Garage: Lanza Delto mit Lampenbatterie', () => garage('delto')]], 2);
if (will('4')) await blatt('04-lichter.png', [['Nordlicht (Finnland)', () => bild({ strecke: 'finnland', bei: 1560, licht: 'abblend' })], ['Dorf mit Lampen (Finnland)', () => bild({ strecke: 'finnland', bei: 1390, licht: 'abblend' })], ['Flutlicht an den Pisten (Skigebiet)', () => bild({ strecke: 'skigebiet', bei: 810, licht: 'abblend' })], ['Fackeln am Start (Alpen)', () => bild({ strecke: 'alpen', bei: 60, licht: 'abblend' })]], 2);
fs.rmSync(T, { recursive: true, force: true });
