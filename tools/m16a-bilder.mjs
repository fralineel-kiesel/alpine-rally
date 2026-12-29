// Bilder zu Meilenstein 16a:  node tools/m16a-bilder.mjs [--nur strecke,sprung,sand,sturm,touch,menue,karte] [--ort <ordner>]
// Chromium mit Software-Grafik; Touch nur emuliert. Ziel: screenshots/m16a/
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';
import { oeffne, stelle } from './m13b-schnappschuss.mjs';

const arg = (n, s = null) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };
const ORT = path.resolve(arg('--ort', path.join(WURZEL, 'screenshots/m16a'))), NUR = arg('--nur') ? arg('--nur').split(',') : null, will = (k) => !NUR || NUR.includes(k), warte = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(ORT, { recursive: true });
const knips = async (page, name) => { await page.screenshot({ path: path.join(ORT, `${name}.png`) }); console.log(`${name}.png`); };

const WELT = [ // Name, Zeit, Meter[, Auto, Kamera, Drehung, Wetter, Licht]
  ['strecke', 'tag-landstrasse', 'tag', 900], ['strecke', 'tag-hochebene', 'tag', 2300, 'delto'], ['strecke', 'tag-barranco', 'tag', 3230, 'rt4', 'vogel'], ['strecke', 'tag-ruine', 'tag', 740, 'rt4', 'heck', -60], ['strecke', 'tag-tafelberg', 'tag', 5870, 'imprexa'],
  ['strecke', 'morgen-dorf', 'morgen', 4060, 'escorta'], ['strecke', 'abend-hochebene', 'abend', 2800, 'l073'], ['strecke', 'abend-gegenlicht', 'abend', 5870, 'delto'], ['strecke', 'nacht-dorf', 'nacht', 4060, 'delto', 'heck', 0, null, 'fern'],
  ['sturm', 'sandsturm-heck', 'tag', 2400, 'rt4', 'heck', 0, 'regen', 'abblend'], ['sturm', 'sandsturm-cockpit', 'tag', 4060, 'escorta', 'cockpit', 0, 'regen', 'abblend'], ['sturm', 'sandsturm-abend', 'abend', 4060, 'rt4', 'heck', 0, 'regen', 'fern'],
];
const gruppen = {}; for (const w of WELT.filter((x) => will(x[0]))) (gruppen[`${w[2]}|${w[4] || 'rt4'}|${w[7] || ''}`] ||= []).push(w);
const l = Object.entries(gruppen); await Promise.all([0, 1, 2].map(async () => { while (l.length) { const [k, liste] = l.shift(), [zeit, auto, wetter] = k.split('|'), s = await oeffne({ strecke: 'sierra', zeit, auto, wetter: wetter || null, doppelt: true });
  for (const w of liste) { await stelle(s.page, { bei: w[3], kamera: w[5] || 'heck', dreh: w[6] || 0, licht: w[8] || 'aus', hud: w[0] === 'sturm', js: w[0] === 'sturm' ? 'A.rennen.hilfe = false;' : null, warte: 900 }); await knips(s.page, w[1]); } await s.schliessen(); } }));

// Mitten in der Fahrt: Riesensprung (von der Seite und aus der Verfolgerkamera), Sandwolke im Tiefsand
if (will('sprung') || will('sand')) {
  const s = await oeffne({ strecke: 'sierra', zeit: 'tag', auto: 'delto', doppelt: true, uhr: true });
  const fahre = (o) => s.page.evaluate((o) => { const A = window.__alpineRally, P = A.physik, p = A.strecke.punktBei(o.m); A.anhalten = false; A.start({ countdown: false }); A.rennen.hilfe = false; A.kams.setze(o.kamera || 'heck', false); A.setzeAuf(o.m, o.seite || 0); A.rennen.naechsterCp = A.checkpoints.length; A.rennen.zustand = 'laeuft'; P.richtung = Math.atan2(p.tx, p.tz); P.vx = p.tx * o.kmh / 3.6; P.vz = p.tz * o.kmh / 3.6; P.vVor = o.kmh / 3.6; A.testEingabe = { gas: 1 }; window.__bild(o.bilder); return [A.strecke.abfrage(P.x, P.z, {}).s, P.tempo * 3.6, A.flug.inLuft]; }, o);
  if (will('sprung')) { console.log(await fahre({ m: 2840, kmh: 165, bilder: 118 })); await knips(s.page, 'riesensprung'); }
  if (will('sand')) { console.log(await fahre({ m: 2330, seite: 13, kmh: 45, bilder: 150 })); await knips(s.page, 'tiefsand'); }
  await s.schliessen();
}
if (will('touch')) for (const [name, W, H, einst] of [['touch-hoch', 402, 874, {}], ['touch-quer', 874, 402, {}], ['touch-quer-gespiegelt', 874, 402, { touchLayout: 'gespiegelt' }], ['touch-hoch-klein', 320, 568, {}], ['touch-quer-klein', 568, 320, {}]]) {
  const s = await starteSpiel({ breite: W, hoehe: H, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, auto: '' });
  await s.page.addInitScript((e) => localStorage.setItem('alpineRally.einstellungen', JSON.stringify(e)), einst);
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=sierra`); await s.page.waitForFunction(() => window.__alpineRally && window.__alpineRally.touch, null, { timeout: 120000 });
  await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.anhalten = true; A.setzeAuf(4060); }); await warte(1500); await knips(s.page, name); await s.schliessen();
}
if (will('menue')) {
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto: '', geraet: { deviceScaleFactor: 2 } });
  await s.page.addInitScript(() => { localStorage.setItem('alpineRally.etappe', 'sierra'); localStorage.setItem('alpineRally.sprungRekorde', JSON.stringify({ sierra: { weite: 74.2, tempo: 47 } })); });
  await s.page.goto(`${s.url}/index.html?ton=aus&rallyprobe=1`); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 }); await s.page.keyboard.press('Enter'); await warte(1200);
  await s.page.evaluate(() => { const A = window.__alpineRally; A.menue.oeffne(A.seiten.einzel); }); await warte(1500); await knips(s.page, 'menue-etappenwahl');
  await s.page.evaluate(() => { const A = window.__alpineRally; A.menue.oeffne(A.seiten.einstGrafik); }); await warte(1200); await knips(s.page, 'menue-hud');
  await s.page.evaluate(() => { Math.random = () => 0.23; window.__alpineRally.rallyF.neu(8, 'mittel'); }); await warte(4000); await s.page.waitForFunction(() => window.__alpineRally && window.__alpineRally.menue.seite && window.__alpineRally.menue.seite.id === 'rallyPlan', null, { timeout: 60000 }); await warte(1500); await knips(s.page, 'menue-fahrplan'); await s.schliessen();
}
if (will('karte')) { const t = fs.mkdtempSync('/tmp/m16a-karte-'); execFileSync(process.execPath, [path.join(WURZEL, 'tools/strecke-karte.mjs'), '--strecke', 'sierra', '--aus', t], { stdio: 'ignore' }); for (const n of ['karte', 'profil']) { fs.copyFileSync(path.join(t, `sierra-${n}.png`), path.join(ORT, `${n}.png`)); console.log(`${n}.png`); } }
