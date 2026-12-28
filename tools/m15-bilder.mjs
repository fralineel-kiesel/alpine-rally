// Bilder von Meilenstein 15 (screenshots/m15/):  node tools/m15-bilder.mjs [--nur 01,02] [--ort <ordner>] [--klein]  (--klein = 1 Bildpunkt je Pixel, zum Arbeiten)
import fs from 'node:fs';
import path from 'node:path';
import { WURZEL } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, ORT = arg('--ort') || path.join(WURZEL, 'screenshots/m15');
if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const { stand, oeffne } = await import('./m13e-stand.mjs'), SCH = await import('../js/schaden.js');
fs.mkdirSync(ORT, { recursive: true }); const datei = (n) => path.join(ORT, `${n}.png`), k = process.argv.includes('--klein') ? 1 : 2;
const NORMAL = { geraet: { deviceScaleFactor: k } }, HOCH = { breite: 402, hoehe: 874, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: k } }, QUER = { breite: 874, hoehe: 402, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: k } };
const knips = async (s, n) => { await s.page.screenshot({ path: datei(n) }); if (s.fehler.length) console.log(n, s.fehler.slice(0, 2)); console.log(n); };
// Mitten auf die Strecke setzen und von selbst weiterfahren lassen
export async function fahrt({ auto = 'rt4', strecke = 'alpen', kam = 'heck', ort = 900, kmh = 80, zeit = null, wetter = null, opt = NORMAL, vor = null } = {}) {
  const s = await oeffne(`aufloesung=640x360&menue=aus&auto=${auto}&strecke=${strecke}`, opt); await s.laden();
  await s.A((j) => { const A = window.__alpineRally; if (j.zeit) A.tageszeit.setze(j.zeit); if (j.wetter) A.wetterSetzen(j.wetter); A.start({ countdown: false }); A.kams.setze(j.kam, false); A.rennen.hilfe = false; A.rennen.zustand = 'laeuft'; A.setzeAuf(j.ort); A.rennen.naechsterCp = A.checkpoints.length; const v = j.kmh / 3.6, p = A.physik, S = A.strecke; p.vx = Math.sin(p.richtung) * v; p.vz = Math.cos(p.richtung) * v; p.vVor = v; window.__mal = 1;
    const lenke = () => { const q = S.abfrage(p.x, p.z, {}), i = Math.min(S.anzahl - 1, Math.round(q.s) + 10), d = Math.atan2(S.px[i] - p.x, S.pz[i] - p.z) - p.richtung; A.testEingabe = { gas: p.tempo < v ? 1 : 0, bremse: 0, lenkung: Math.max(-1, Math.min(1, -2.5 * Math.atan2(Math.sin(d), Math.cos(d)))) }; requestAnimationFrame(lenke); }; if (j.kmh > 0) lenke(); else A.testEingabe = { gas: 0, bremse: 0 }; }, { zeit, wetter, kam, ort, kmh });
  if (vor) await s.A(vor); return s;
}
// Linos Fall: links gelb, dann rechts hart
const LINO = () => { const S = window.__alpineRally.schaden; S.setze(null, true); S.aufprall(55, 0, 1, 1, 1); for (let i = 0; i < 130; i++) S.schritt(1 / 120); S.aufprall(78, 0.3, -0.95, -1, 1); };
export const BILDER = {
  '01': async () => { const s = await fahrt({ vor: LINO }); await s.page.waitForTimeout(1800); await knips(s, '01-hud-linos-fall'); await s.schliessen(); },
  '02': async () => { const r = stand({ n: 2, laenge: 6, auto: 'rt4', zeit: 'tag', wetter: 'trocken' }); r.schadenZiel = SCH.ausProzent({ motor: 62, lenkung: 45, licht: 40 }); Object.assign(r.schadenZiel, { reifen: 78, platt: 1, rad0: 36, rad1: 78, rad2: 36, rad3: 40 }); r.reparatur = null;
    const s = await oeffne('aufloesung=640x360', NORMAL); await s.laden(); await s.A((x) => localStorage.setItem('alpineRally.rally', x), JSON.stringify(r)); await s.laden(); await s.warte('titel'); await s.A(() => { window.__mal = 1; window.__alpineRally.rallyF.fortsetzen(); }); await s.warte('rallyReparatur'); await s.page.waitForTimeout(700); await knips(s, '02-reparatur-leer'); await s.waehle('rally.teamStarten'); await s.warte('frage'); await s.page.waitForTimeout(500); await knips(s, '03-nichts-reparieren'); await s.schliessen(); },
};
if (process.argv[1].endsWith('m15-bilder.mjs')) { const l = Object.entries(BILDER).filter(([n]) => !NUR || NUR.includes(n)); await Promise.all([0, 1, 2].map(async () => { while (l.length) { const [n, f] = l.shift(); try { await f(); } catch (e) { console.log('FEHLER', n, String(e).slice(0, 300)); process.exitCode = 1; } } })); process.exit(); }
