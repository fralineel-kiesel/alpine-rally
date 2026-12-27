// Bilder für Meilenstein 13d nach screenshots/m13d/ (Chromium, Software-Grafik, Spielbild 640x360): (Stand 0.13d: Service-Park und Podest sehen seit 0.13e anders aus, siehe tools/m13e-bilder.mjs)
//   1 Ablauf (Rally-Menü bis Zwischenstand), 2 Service-Park und Siegerehrung, 3 Handy hoch und quer, 4 Teil A vorher/nachher (braucht --alt <0.13c>)
//   node tools/m13d-bilder.mjs [--alt <0.13c>] [--nur 1,2]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { WURZEL } from './spiel-browser.mjs';
import { oeffne } from './m13d-test.mjs';
import { oeffne as schnapp, stelle, blattBauen } from './m13b-schnappschuss.mjs';
import * as RL from '../js/rally.js';
import { ankerZeit } from '../js/gegner.js';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, will = (n) => !NUR || NUR.includes(n), ALT = arg('--alt') ? path.resolve(arg('--alt')) : null;
const ZIEL = path.join(WURZEL, 'screenshots', 'm13d'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'm13d-')); fs.mkdirSync(ZIEL, { recursive: true }); let nr = 0;
const knips = async (s, warte = 700) => { await s.A(() => { window.__mal = 1; }); await s.page.waitForTimeout(warte); const d = path.join(T, `${nr++}.png`); await s.page.screenshot({ path: d }); await s.A(() => { window.__mal = 0; }); return d; };
// Ein Stand mitten in der Rally: n fertige Etappen, so schnell wie Lino mal faktor
const stand = ({ n, phase, faktor = 1.012, laenge = 6, seed = 77, auto = 'delto', mehr = {} }) => { const r = RL.neueRally({ laenge, stufe: 'mittel', auto, seed }); r.phase = phase; r.nr = phase === 'fahrt' ? n : n - 1; r.zeiten = r.etappen.slice(0, n).map((e) => ({ zeit: Math.round(ankerZeit(e, auto) * 100 * faktor), strafe: 0 })); r.schmutzZiel = phase === 'fahrt' ? null : { menge: 0.85, r: 0.24, g: 0.16, b: 0.09 }; return Object.assign(r, mehr); };
const hinein = async (r, seite, opt = {}) => { const s = await oeffne('aufloesung=640x360', opt); await s.laden(); await s.A((x) => localStorage.setItem('alpineRally.rally', x), JSON.stringify(r)); await s.laden(); if (opt.geraet) { await s.warte('titel'); await s.A(() => window.__alpineRally.zumMenue()); await s.warte('haupt'); await s.waehle('menue.rally'); await s.warte('rally'); } else await s.insRallyMenue(); await s.waehle('rally.fortsetzen'); await s.warte(seite); return s; };
const zu = async (s, d) => { if (s.fehler.length) console.log(s.fehler[0]); await s.schliessen(); return d; };

if (will('1')) {
  const [a, b, c] = await Promise.all([
    (async () => { const s = await oeffne('aufloesung=640x360'); await s.laden(); await s.insRallyMenue(); const m = await knips(s); await s.A(() => { Math.random = () => 0.61; const l = window.__alpineRally.menue.seite.eintraege().find((e) => e.text === 'rally.laenge'); l.setzen(6); }); await s.waehle('rally.starten'); await s.warte('rallyPlan'); const p = await knips(s); return zu(s, [m, p]); })(),
    (async () => { const s = await hinein(stand({ n: 2, phase: 'fahrt' }), 'rallyVorschau'), v = await knips(s); await s.start(); // knapp vor dem ersten Checkpoint einsetzen und mit Tempo durchfahren
      await s.A(() => { const A = window.__alpineRally, P = A.physik, R = A.rallyF.rally; A.setzeAuf(A.checkpoints[0].s - 12); P.vx = Math.sin(P.richtung) * 27; P.vz = Math.cos(P.richtung) * 27; P.vVor = 27; A.testEingabe = { gas: 0.7 }; A.kams.setze('heck', false); A.rennen.zeit = 0; const n = R.nr; return import('/js/rally.js').then((RL) => { const c = RL.gegner(R)[n].map((g) => g.cps[0]).sort((x, y) => x - y); A.rennen.zeit = (c[0] + c[1]) / 200 - 0.4; }); });
      await s.A(() => { window.__mal = 1; }); await s.page.waitForFunction(() => window.__alpineRally.hudMeldung().startsWith('RANG'), null, { timeout: 60000, polling: 50 }); const k = path.join(T, `${nr++}.png`); await s.page.waitForTimeout(500); await s.page.screenshot({ path: k }); return zu(s, [v, k]); })(),
    (async () => { const s = await hinein(stand({ n: 2, phase: 'fahrt', faktor: 1.004 }), 'rallyVorschau'); await s.A(() => { Math.random = () => 0.1; }); await s.start(); await s.insZiel(); const z = await knips(s); await s.waehle('rally.weiter'); await s.warte('rallyStand'); return zu(s, [z, await knips(s)]); })()]);
  await blattBauen([...a, ...b, ...c], 2, 640, path.join(ZIEL, '01-ablauf.png'), ['Rally-Menü', 'Fahrplan (6 Etappen)', 'Vorschau vor der Etappe', 'Checkpoint: Rang und Abstand', 'Etappen-Ziel', 'Zwischenstand']); console.log('01-ablauf.png');
}
if (will('2')) {
  const service = async (r, uhr) => { const s = await hinein(r, 'rallyService'); await s.A((u) => { const b = window.__alpineRally.serviceBuehne, alt = b.schritt; b.uhr = u; b.schritt = () => alt(0); }, uhr); return zu(s, await knips(s, 1200)); }, ehrung = async (faktor, schluss) => { const s = await hinein(stand({ n: 6, phase: 'ende', faktor }), 'rallyEhrung'); await s.page.waitForTimeout(5000); if (schluss) { await s.taste('Enter'); await s.warte('rallySchluss'); } return zu(s, await knips(s)); };
  const tag = stand({ n: 2, phase: 'service' }), nacht = stand({ n: 4, phase: 'service', auto: 'imprexa' }); tag.etappen[1].zeit = 'tag'; nacht.etappen[3].zeit = 'nacht'; nacht.schmutzZiel = { menge: 1, r: 0.1, g: 0.07, b: 0.04, hoch: true };
  const l = []; for (const f of [() => service(tag, 0.4), () => service(tag, 2.8), () => service(nacht, 2.4), () => ehrung(0.995), () => ehrung(1.015), () => ehrung(1.03, true)].reduce((o, f, i) => { (o[i / 3 | 0] ||= []).push(f); return o; }, [])) l.push(...await Promise.all(f.map((x) => x())));
  await blattBauen(l, 2, 640, path.join(ZIEL, '02-service-und-siegerehrung.png'), ['Service-Park: das Auto kommt dreckig an', 'Service-Park: wird gewaschen', 'Service-Park nach einer Nacht-Etappe', 'Siegerehrung: gewonnen', 'Siegerehrung: auf dem Podest', 'Schlussstand mit Platz in der Rally-Bestenliste']); console.log('02-service-und-siegerehrung.png');
}
if (will('3')) {
  const h = { breite: 402, hoehe: 874, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }, q = { ...h, breite: 874, hoehe: 402 };
  const [a, b, c, d] = await Promise.all([hinein(stand({ n: 2, phase: 'stand' }), 'rallyStand', h).then(async (s) => zu(s, await knips(s, 1500))), hinein(stand({ n: 2, phase: 'fahrt' }), 'rallyVorschau', h).then(async (s) => zu(s, await knips(s, 1500))), hinein(stand({ n: 2, phase: 'service' }), 'rallyService', q).then(async (s) => zu(s, await knips(s, 1500))), hinein(stand({ n: 6, phase: 'ende', faktor: 0.995 }), 'rallyEhrung', q).then(async (s) => { await s.page.waitForTimeout(4500); return zu(s, await knips(s, 1500)); })]);
  await blattBauen([a, b], 2, 402, path.join(ZIEL, '03-handy-hoch.png'), ['Hochformat: Zwischenstand', 'Hochformat: Vorschau'], 874); await blattBauen([c, d], 1, 874, path.join(ZIEL, '04-handy-quer.png'), ['Querformat: Service-Park', 'Querformat: Siegerehrung'], 402); console.log('03, 04');
}
if (will('4') && ALT) {
  const bild = async (wurzel, o, auto) => { const s = await schnapp({ wurzel, strecke: o.strecke, zeit: o.zeit, batterie: o.batterie || 'auto', auto }); await stelle(s.page, { warte: 900, ...o }); const f = path.join(T, `${nr++}.png`); await s.page.screenshot({ path: f }); await s.schliessen(); return f; };
  const F = [['Cockpit-Uhren am Tag (Subora Imprexa)', { strecke: 'alpen', zeit: 'tag', bei: 700, kamera: 'cockpit' }, 'imprexa'], ['Fernlicht ohne Batterie', { strecke: 'finnland', zeit: 'nacht', bei: 850, licht: 'fern', batterie: 'aus' }, 'delto'], ['Fernlicht mit Batterie', { strecke: 'skigebiet', zeit: 'nacht', bei: 290, licht: 'fern', batterie: 'an' }, 'rt4']], l = [], n = [];
  for (const [t, o, auto] of F) { l.push(...await Promise.all([bild(ALT, o, auto), bild(WURZEL, o, auto)])); n.push(`Vorher (0.13c): ${t}`, `Nachher: ${t}`); }
  await blattBauen(l, 2, 640, path.join(ZIEL, '05-uhren-und-fernlicht.png'), n); console.log('05-uhren-und-fernlicht.png');
}
fs.rmSync(T, { recursive: true, force: true });
process.exit(0);
