// Bilder für Meilenstein 13c nach screenshots/m13c/ (Chromium, Software-Grafik, Spielbild 640x360):
//   1 vorher/nachher der Nacht (braucht --alt <0.13b>)   node tools/m13c-bilder.mjs [--alt <0.13b>] [--nur 1,2]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { WURZEL } from './spiel-browser.mjs';
import { oeffne, stelle, blattBauen, arg } from './m13b-schnappschuss.mjs';

const NUR = arg('--nur') ? arg('--nur').split(',') : null, will = (n) => !NUR || NUR.includes(n), ALT = arg('--alt') ? path.resolve(arg('--alt')) : null;
const ZIEL = path.join(WURZEL, 'screenshots', 'm13c'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'm13c-')); fs.mkdirSync(ZIEL, { recursive: true });
let nr = 0;
async function bild({ strecke, wurzel = WURZEL, zeit = 'nacht', batterie = 'auto', auto = 'rt4', sonst = {}, ...o }) {
  const s = await oeffne({ wurzel, strecke, zeit, batterie, auto, sonst }); await stelle(s.page, { warte: 900, ...o }); const d = path.join(T, `${nr++}.png`); await s.page.screenshot({ path: d }); await s.schliessen(); return d;
}
const reihe = async (l) => { const o = []; for (let i = 0; i < l.length; i += 3) o.push(...await Promise.all(l.slice(i, i + 3).map((f) => f()))); return o; };
const blatt = async (name, teile, spalten) => { await blattBauen(await reihe(teile.map((t) => t[1])), spalten, 640, path.join(ZIEL, name), teile.map((t) => t[0])); console.log(name); };

if (will('1') && ALT) await blatt('01-nacht-vorher-nachher.png', [
  ['Ohne Licht', { bei: 850, licht: 'aus' }], ['Abblendlicht ohne Batterie', { bei: 850, licht: 'abblend', batterie: 'aus' }], ['Fernlicht mit Batterie', { bei: 850, licht: 'fern', batterie: 'an' }], ['Cockpit, Fernlicht mit Batterie', { bei: 2300, licht: 'fern', batterie: 'an', kamera: 'cockpit' }],
].flatMap(([n, o]) => [[`Vorher (0.13b): ${n}`, () => bild({ strecke: 'skigebiet', wurzel: ALT, ...o })], [`Nachher: ${n}`, () => bild({ strecke: 'skigebiet', ...o })]]), 2);
fs.rmSync(T, { recursive: true, force: true });
