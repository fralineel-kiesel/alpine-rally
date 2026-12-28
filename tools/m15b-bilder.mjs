// Bilder von Meilenstein 15b (screenshots/m15b/):  node tools/m15b-bilder.mjs [--nur geist-fern,...] [--ort <ordner>] [--klein]
import fs from 'node:fs';
import path from 'node:path';
import { WURZEL } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, ORT = arg('--ort') || path.join(WURZEL, 'screenshots/m15b');
fs.mkdirSync(ORT, { recursive: true }); if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const M = await import('./m15-bilder.mjs'), k = process.argv.includes('--klein') ? 1 : 2, NORMAL = { geraet: { deviceScaleFactor: k } };
const HOCH = { breite: 402, hoehe: 874, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: k } }, QUER = { breite: 874, hoehe: 402, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: k } };
const knips = async (s, n) => { await s.page.screenshot({ path: path.join(ORT, `${n}.png`) }); console.log(n, s.fehler.slice(0, 2).join(' ')); };
const geist = (n, o) => async () => { const s = await M.mitGeist({ ort: 760, geistAuto: 'imprexa', name: 'MIA', land: 'SWE', opt: NORMAL, ...o }); await knips(s, n); await s.schliessen(); };
const BILDER = {
  'geist-fern': geist('geist-fern', { vor: 24 }), 'geist-sehr-fern': geist('geist-sehr-fern', { vor: 90 }), 'geist-mittel': geist('geist-mittel', { vor: 14 }), 'geist-nah': geist('geist-nah', { vor: 6 }),
  'geist-schnee': geist('geist-schnee', { vor: 16, strecke: 'skigebiet', ort: 1200 }), 'geist-schneesturm': geist('geist-schneesturm', { vor: 22, strecke: 'skigebiet', ort: 1200, wetter: 'regen' }),
  'geist-nacht': geist('geist-nacht', { vor: 20, zeit: 'nacht' }), 'geist-cockpit': geist('geist-cockpit', { vor: 14, kam: 'cockpit' }), 'geist-haube': geist('geist-haube', { vor: 9, kam: 'haube' }), 'geist-handy': geist('geist-handy', { vor: 12, opt: QUER }),
};
const l = Object.entries(BILDER).filter(([n]) => !NUR || NUR.some((x) => (x.endsWith('*') ? n.startsWith(x.slice(0, -1)) : n === x)));
await Promise.all([0, 1, 2].map(async () => { while (l.length) { const [n, f] = l.shift(); try { await f(); } catch (e) { console.log('FEHLER', n, String(e).slice(0, 300)); process.exitCode = 1; } } })); process.exit();
