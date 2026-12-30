// Bilder zu Meilenstein 16b:  node tools/m16b-bilder.mjs [--nur strecke,tiere,fahrt,karte] [--ort <ordner>]
// Chromium mit Software-Grafik. Ziel: screenshots/m16b/
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';
import { oeffne, stelle } from './m13b-schnappschuss.mjs';

const arg = (n, s = null) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };
const ORT = path.resolve(arg('--ort', path.join(WURZEL, 'screenshots/m16b'))), NUR = arg('--nur') ? arg('--nur').split(',') : null, will = (k) => !NUR || NUR.includes(k), warte = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(ORT, { recursive: true });
const knips = async (page, name) => { await page.screenshot({ path: path.join(ORT, `${name}.png`) }); console.log(`${name}.png`); };

const WELT = [ // Gruppe, Name, Zeit, Meter[, Auto, Kamera, Wetter, Licht]
  ['strecke', 'slalom', 'tag', 470, 'delto', 'vogel'], ['strecke', 'bruecke-von-weitem', 'tag', 4585], ['strecke', 'bruecke', 'tag', 4668, 'rt4', 'vogel'], ['strecke', 'bruecke-nacht', 'nacht', 4655, 'rt4', 'heck', null, 'abblend'], ['strecke', 'bruecke-sandsturm', 'tag', 4655, 'delto', 'heck', 'regen', 'abblend'],
  ['strecke', 'tunnel-eingang', 'tag', 5905, 'escorta'], ['strecke', 'tunnel-ohne-licht', 'tag', 5985, 'rt4', 'heck', null, 'aus'], ['strecke', 'tunnel-mit-licht', 'tag', 5985, 'rt4', 'heck', null, 'abblend'], ['strecke', 'tunnel-cockpit', 'tag', 5990, 'imprexa', 'cockpit', null, 'fern'], ['strecke', 'tunnel-vogel', 'tag', 5985, 'delto', 'vogel', null, 'abblend'],
  ['strecke', 'dorf', 'tag', 4092, 'delto'], ['strecke', 'torbogen', 'tag', 4196], ['strecke', 'dorffest-nacht', 'nacht', 4140, 'escorta', 'heck', null, 'abblend'], ['strecke', 'dorffest-abend', 'abend', 4152, 'l073'],
  ['tiere', 'esel', 'tag', 1110, 'escorta'], ['tiere', 'schafherde', 'tag', 2342], ['tiere', 'zuschauer', 'tag', 4383, 'delto'], ['tiere', 'stiere', 'tag', 4908], ['tiere', 'stiere-nacht', 'nacht', 4900, 'rt4', 'heck', null, 'fern'], ['tiere', 'ziegenherde', 'tag', 6409, 'imprexa'],
  ['strecke', 'burgruine', 'abend', 4935, 'rt4'], ['strecke', 'windmuehlen', 'morgen', 2380, 'l073'], ['strecke', 'westernstadt', 'tag', 1000, 'delto'],
];
const gruppen = {}; for (const w of WELT.filter((x) => will(x[0]))) (gruppen[`${w[2]}|${w[4] || 'rt4'}|${w[6] || ''}`] ||= []).push(w);
const l = Object.entries(gruppen); await Promise.all([0, 1, 2].map(async () => { while (l.length) { const [k, liste] = l.shift(), [zeit, auto, wetter] = k.split('|'), s = await oeffne({ strecke: 'sierra', zeit, auto, wetter: wetter || null, doppelt: true });
  for (const w of liste) { await stelle(s.page, { bei: w[3], kamera: w[5] || 'heck', licht: w[7] || 'aus', warte: 900 }); await knips(s.page, w[1]); } await s.schliessen(); } }));

// Mitten in der Fahrt, mit Anzeige: Landsprung, Dampfzug neben der Hochebene, Treffer
if (will('fahrt')) {
  const s = await oeffne({ strecke: 'sierra', zeit: 'tag', auto: 'delto', doppelt: true, uhr: true });
  const fahre = (o) => s.page.evaluate(async (o) => { const T = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, p = A.strecke.punktBei(o.m); A.anhalten = false; A.start({ countdown: false }); A.rennen.hilfe = false; A.setzeAuf(o.m); A.rennen.naechsterCp = A.checkpoints.length; A.rennen.zustand = 'laeuft'; P.vx = p.tx * o.kmh / 3.6; P.vz = p.tz * o.kmh / 3.6; P.vVor = o.kmh / 3.6;
    const pf = T.bauePfad(A, ...(o.mitte ? [Array.from(A.strecke.px), Array.from(A.strecke.pz)] : T.linie(A)), T.PROFILE.flott); let idx = o.m; const zeichne = A.renderer.render; A.renderer.render = () => {}; /* (unterwegs nichts zeichnen, sonst staut sich die Software-Grafik) */ for (let i = 0; i < 3000 && A.rennen.letztesS < o.bis; i++) { idx = T.naechster(pf, P.x, P.z, idx); A.testEingabe = T.steuere(A, pf, idx); window.__bild(1); } if (o.mehr) window.__bild(o.mehr); A.renderer.render = zeichne; window.__bild(2); return [Math.round(A.rennen.letztesS), Math.round(P.tempo * 3.6)]; }, o);
  console.log(await fahre({ m: 640, kmh: 165, bis: 818 })); await knips(s.page, 'landsprung'); console.log(await fahre({ m: 1900, kmh: 110, bis: 2430 })); await knips(s.page, 'dampfzug'); console.log(await fahre({ m: 4880, kmh: 110, bis: 4925, mitte: true, mehr: 12 })); await knips(s.page, 'treffer-stier'); await s.schliessen();
}
if (will('karte')) { const t = fs.mkdtempSync('/tmp/m16b-karte-'); execFileSync(process.execPath, [path.join(WURZEL, 'tools/strecke-karte.mjs'), '--strecke', 'sierra', '--aus', t], { stdio: 'ignore' }); for (const n of ['karte', 'profil']) { fs.copyFileSync(path.join(t, `sierra-${n}.png`), path.join(ORT, `${n}.png`)); console.log(`${n}.png`); }
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto: '', geraet: { deviceScaleFactor: 2 } }); await s.page.addInitScript(() => localStorage.setItem('alpineRally.etappe', 'sierra')); await s.page.goto(`${s.url}/index.html?ton=aus`); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 }); await s.page.keyboard.press('Enter'); await warte(1200);
  await s.page.evaluate(() => { const A = window.__alpineRally; A.menue.oeffne(A.seiten.einzel); }); await warte(1500); await knips(s.page, 'menue-etappenwahl'); await s.schliessen(); }
