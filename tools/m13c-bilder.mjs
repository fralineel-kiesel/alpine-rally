// Bilder für Meilenstein 13c nach screenshots/m13c/ (Chromium, Software-Grafik, Spielbild 640x360):
//   1 vorher/nachher der Nacht (braucht --alt <0.13b>), 2 je Strecke Regen bzw. Schneesturm am Tag und nachts, 3 Cockpit mit Wischer (alle fünf Autos),
//   4 Gischt, Pfütze, Blitz vorher/nachher, Etappenwahl und Bestzeiten. 2 bis 4 sind aus der Fahrt aufgenommen (60 Bilder je Sekunde gerechnet)
//   node tools/m13c-bilder.mjs [--alt <0.13b>] [--nur 1,2]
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
// Aus der Fahrt: ab Streckenmeter bei mit Tempo v (m/s) der Strasse nach fahren, nach n Bildern aufnehmen. bis = 'pfuetze' (kurz nach dem Platschen) oder 'blitz'
async function fahrt({ strecke, zeit = 'tag', auto = 'rt4', bei, kamera = 'heck', v = 27, n = 90, bis = null, batterie = 'auto', licht = 'abblend', vor = '' }) {
  const s = await oeffne({ strecke, zeit, auto, batterie, wetter: 'regen', uhr: true }); await s.page.evaluate(() => window.__bild(3)); await stelle(s.page, { bei, kamera, licht, warte: 0 });
  await s.page.evaluate(async ([v, n, bis, vor]) => { const A = window.__alpineRally, P = A.physik, S = A.strecke, q = {}; P.vx = Math.sin(P.richtung) * v; P.vz = Math.cos(P.richtung) * v; P.vVor = v; if (vor) (0, eval)(`((A) => { ${vor} })`)(A);
    let lat = 0, hit = -1; const spritz = A.gischt.schwall; A.gischt.schwall = (...a) => { hit = 0; spritz(...a); };
    if (bis === 'pfuetze') { const p = A.regen.pfuetzen.liste.find((x) => x.s > S.abfrage(P.x, P.z, q).s + 20), i = Math.round(p.s); lat = -(p.x - S.px[i]) * S.tz[i] + (p.z - S.pz[i]) * S.tx[i]; lat -= Math.sign(lat || 1) * 0.6; }
    const blitz = bis === 'blitz'; A.anhalten = false; const male = A.renderer.render; for (let k = 0; k < 400; k++) {
      const i = Math.min(S.anzahl - 1, Math.round(S.abfrage(P.x, P.z, q).s + 5 + P.tempo * 0.35)), z = Math.atan2(S.px[i] - S.tz[i] * lat - P.x, S.pz[i] + S.tx[i] * lat - P.z), f = Math.atan2(Math.sin(z - P.richtung), Math.cos(z - P.richtung)); A.testEingabe = { gas: P.tempo < v ? 0.8 : 0.3, lenkung: Math.max(-1, Math.min(1, -f * 2.5)) };
      if (blitz && k === n - 6) { A.regen.start(); for (let j = 0; j < 9000 && A.lampen.blitz === 0; j++) A.regen.gewitter(1 / 60); }
      window.__bild(1); if (hit >= 0) hit++; if (bis === 'pfuetze' ? hit > 9 : k >= n) break; } A.anhalten = true; }, [v, n, bis, vor]);
  const d = path.join(T, `${nr++}.png`); await s.page.screenshot({ path: d }); if (s.fehler.length) console.log(s.fehler[0]); await s.schliessen(); return d;
}
if (will('2')) await blatt('02-strecken.png', [['Alpen', 'alpen', 700, 620], ['Finnland', 'finnland', 300, 1440], ['Skigebiet (Schneesturm)', 'skigebiet', 300, 1500]].flatMap(([n, strecke, a, b]) => [[`${n}: Tag`, () => fahrt({ strecke, bei: a })], [`${n}: Nacht, Abblendlicht`, () => fahrt({ strecke, zeit: 'nacht', bei: b, kamera: 'haube' })]]), 2);
if (will('3')) await blatt('03-cockpit.png', [['Audan Quarto, Alpen, Tag', { strecke: 'alpen', bei: 700, n: 104 }], ['Lanza Delto (ein Wischer), Finnland, Tag', { strecke: 'finnland', bei: 300, auto: 'delto', n: 118 }], ['Fard Escorta, Alpen, Abend', { strecke: 'alpen', zeit: 'abend', bei: 700, auto: 'escorta', n: 100 }], ['Lanza 073, Finnland, Morgen', { strecke: 'finnland', zeit: 'morgen', bei: 300, auto: 'l073', n: 128 }], ['Subora Imprexa, Finnland, Nacht', { strecke: 'finnland', zeit: 'nacht', bei: 1440, auto: 'imprexa', n: 104 }], ['Audan Quarto, Schneesturm', { strecke: 'skigebiet', bei: 2300, n: 104 }]].map(([n, o]) => [n, () => fahrt({ kamera: 'cockpit', ...o })]), 2);
if (will('4')) await blatt('04-details.png', [['Gischt auf Asphalt', () => fahrt({ strecke: 'alpen', bei: 200, auto: 'imprexa', v: 31 })], ['Durch die Pfütze (Schotter)', () => fahrt({ strecke: 'finnland', bei: 510, bis: 'pfuetze' })], ['Nacht im Regen ...', () => fahrt({ strecke: 'finnland', zeit: 'nacht', bei: 1440, n: 60 })], ['... derselbe Ort im Blitz', () => fahrt({ strecke: 'finnland', zeit: 'nacht', bei: 1440, n: 60, bis: 'blitz' })]], 2);
fs.rmSync(T, { recursive: true, force: true });
