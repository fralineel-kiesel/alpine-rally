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
// Mit Geist: eine ganze Fahrt aufzeichnen, dann dein Auto bei ort hinsetzen und den Geist vor Meter voraus (mit Name und Land)
export async function mitGeist({ vor = 30, ort = 900, name = 'MIA', land = 'SWE', geistAuto = 'delto', lack = null, warte = 700, strecke = 'alpen', auto = 'rt4', nurFahrt = false, ...rest }) {
  const s = await fahrt({ strecke, auto, ort, kmh: 0, ...rest });
  await s.A(async (j) => { const A = window.__alpineRally, M = await import('/tools/m15-browser.js'); A.profilTest = 1; window.__mal = 0; const P = (await import('/js/profil.js')).profil; P.name = j.name; P.land = j.land; M.fahre({ stil: 'flott', auto: j.geistAuto, wetter: j.wetter || 'trocken' }); A.geistFertig(); A.ablauf.wechsle('menue'); A.autoWechseln(j.auto, j.lack); A.einstellungen.geist = 'letzter'; if (j.nurFahrt) return; A.start({ countdown: false }); A.kams.setze(j.kam || 'heck', false); A.rennen.hilfe = false; A.rennen.zustand = 'laeuft'; A.setzeAuf(j.ort); A.rennen.naechsterCp = A.checkpoints.length;
    const l = A.geist.leser, o = {}, q = {}; let t = 0; for (; t < l.dauer; t += 0.05) { l.bei(t, o); if (A.strecke.abfrage(o.x, o.z, q).s >= j.ort + j.vor) break; } A.aufnahme.schritt('laeuft'); A.aufnahme.schritte = Math.round(t * 120) - Math.round(j.warte * 0.12 * (j.kmh ? 1 : 0)); l.bei(A.aufnahme.zeit, o); const v = o.tempo, p = A.physik; l.bei(t, o);
    if (j.fahr !== false) { const S = A.strecke, tempo = o.tempo; p.vx = Math.sin(p.richtung) * tempo; p.vz = Math.cos(p.richtung) * tempo; p.vVor = tempo; const lenke = () => { S.abfrage(p.x, p.z, q); const i = Math.min(S.anzahl - 1, Math.round(q.s) + 10), d = Math.atan2(S.px[i] - p.x, S.pz[i] - p.z) - p.richtung; A.testEingabe = { gas: p.tempo < A.geist.lage.tempo ? 1 : 0, bremse: 0, lenkung: Math.max(-1, Math.min(1, -2.5 * Math.atan2(Math.sin(d), Math.cos(d)))) }; requestAnimationFrame(lenke); }; lenke(); } window.__mal = 1; }, { vor, ort, name, land, geistAuto, lack, warte, auto, nurFahrt, ...rest });
  await s.page.waitForTimeout(nurFahrt ? 300 : warte); return s;
}
Object.assign(BILDER, {
  '04': async () => { const s = await mitGeist({ vor: 19, ort: 760 }); await knips(s, '04-geist-fern'); await s.schliessen(); },
  '05': async () => { const s = await mitGeist({ vor: 7, ort: 760 }); await knips(s, '05-geist-nah'); await s.schliessen(); },
  '06': async () => { const s = await mitGeist({ vor: 16, ort: 760, kam: 'cockpit' }); await knips(s, '06-cockpit-geist'); await s.schliessen(); },
  '07': async () => { const s = await mitGeist({ vor: 22, ort: 1500, kam: 'haube', zeit: 'nacht', geistAuto: 'imprexa', name: 'LINO', land: 'SUI' }); await knips(s, '07-haube-nacht-geist'); await s.schliessen(); },
  '08': async () => { const s = await mitGeist({ nurFahrt: true, geistAuto: 'rt4' }); await s.A(() => { const A = window.__alpineRally; window.__mal = 1; A.einstellungen.geist = 'best'; A.ablauf.wechsle('menue'); A.menue.oeffne(A.seiten.fahren); A.menue.oeffne(A.seiten.einzel); }); await s.page.waitForTimeout(1500); await s.A(() => window.__alpineRally.menue.waehleZeile('etappe.geist')); await s.page.waitForTimeout(400); await knips(s, '08-einzeletappe-geist'); await s.schliessen(); },
});
// Menüseiten mit Geistern: eigene Fahrt und zwei Freunde
const mitFreunden = async (opt) => { const s = await mitGeist({ nurFahrt: true, geistAuto: 'rt4', opt, name: 'LINO', land: 'SUI' }); await s.A(async () => { const A = window.__alpineRally, G = A.GS, g = G.lade(G.namen('alpineRally.geist:').find((n) => !n.endsWith(':letzter'))); G.legeFreundAb({ ...g, name: 'MIA', land: 'SWE', auto: 'delto', lack: 'rosso', zeit: g.zeit + 1.3, spur: null }); G.legeFreundAb({ ...g, name: 'TOM', land: 'GER', auto: 'escorta', lack: 'escortaWerk', zeit: g.zeit + 4.81, nass: 1, spur: null }); window.__mal = 1; A.ablauf.wechsle('menue'); }); return s; };
const seite = async (s, wege, zeile, n) => { await s.A((w) => { const A = window.__alpineRally; A.menue.zeige(A.seiten.haupt, true); for (const x of w) A.menue.oeffne(x.split('.').reduce((o, k) => o[k], A.seiten)); }, wege); await s.page.waitForTimeout(1300); if (zeile) { await s.A((z) => { const m = window.__alpineRally.menue; m.waehleZeile(z); if (z === 'rally.bestenliste') m.stapel.at(-1).platz = 1; m.neuZeichnen(); }, zeile); await s.page.waitForTimeout(400); } await knips(s, n); };
Object.assign(BILDER, {
  '09': async () => { const s = await mitFreunden(NORMAL); await seite(s, ['dateien'], null, '09-geister-und-sicherung'); await seite(s, ['bestzeiten'], 'rally.bestenliste', '10-bestzeiten'); await seite(s, ['dateien', 'geistSeiten.freunde'], null, '11-freunde'); await s.schliessen(); },
  '12': async () => { const s = await mitFreunden(HOCH); await seite(s, ['dateien'], 'datei.sichern', '12-handy-hoch-sicherung'); await s.schliessen(); },
});
// Wiederholung: eine Fahrt aufzeichnen, dann an die Stelle vorspulen, die wann(A) liefert (Sekunden), und knipsen
export async function wiederholung({ strecke = 'alpen', auto = 'rt4', zeit = null, wetter = 'trocken', wann, warte = 500, kamera = null, opt = NORMAL, schaden = false }) {
  const s = await fahrt({ strecke, auto, kmh: 0, zeit, wetter, opt });
  await s.A(async (j) => { const A = window.__alpineRally, M = await import('/tools/m15-browser.js'); window.__mal = 0; if (j.schaden) window.__proSchritt = () => { if (A.rennen.zeit > 25 && A.schaden.treffer < 1) A.schaden.aufprall(85, 0.8, 0.6, 1, 1); if (A.rennen.zeit > 28 && A.schaden.treffer < 2) A.schaden.aufprall(80, 0.1, -1, -1, 1); }; M.fahre({ stil: 'flott', auto: j.auto, wetter: j.wetter || 'trocken', schaden: j.schaden }); A.ablauf.wechsle('ziel'); }, { auto, wetter, schaden });
  s.spule = async (f, w = warte) => { await s.A(([q, k]) => { const A = window.__alpineRally; A.anhalten = true; window.__mal = 0; if (A.wieder.an) A.wiederEnde(); A.wiederStart(); if (k) A.wiederKamera(k); const t = new Function('A', `return ${q}`)(A); while (A.wieder.an && A.wieder.zeit < t) { const d = A.wiederBild(1 / 60); A.autoZeichnen(d, 0); A.wiederNachher(); A.schadenZeigen(d, true); A.wiederKameraBild(1 / 60); } window.__mal = 1; A.anhalten = false; }, [String(f), kamera]); await s.page.waitForTimeout(w); };
  if (wann !== undefined) await s.spule(wann); return s;
}
Object.assign(BILDER, {
  '13': async () => { const s = await wiederholung({ strecke: 'finnland', auto: 'escorta', zeit: 'abend', wann: 'A.wieder.fluege()[0].von + 0.3', warte: 120 }); await knips(s, '13-wiederholung-sprung'); await s.schliessen(); },
  '14': async () => { const s = await wiederholung({ strecke: 'alpen', auto: 'l073', wetter: 'regen', schaden: true, wann: '91', warte: 300 }); await knips(s, '14-wiederholung-regen-schaden'); await s.schliessen(); },
  '15': async () => { const s = await wiederholung({ strecke: 'skigebiet', auto: 'imprexa', wann: 'A.wieder.fluege()[1].von + 0.35', warte: 120 }); await knips(s, '15-wiederholung-schnee-sprung'); await s.A(() => window.__alpineRally.wiederPausieren()); await s.page.waitForTimeout(500); await knips(s, '16-wiederholung-pause'); await s.A(() => window.__alpineRally.wiederEnde()); await s.page.waitForTimeout(900); await knips(s, '17-zielbildschirm'); await s.schliessen(); },
  '18': async () => { const s = await wiederholung({ strecke: 'alpen', auto: 'delto', wann: '128', opt: QUER }); await knips(s, '18-handy-quer-wiederholung'); await s.schliessen(); },
});
if (process.argv[1].endsWith('m15-bilder.mjs')) { const l = Object.entries(BILDER).filter(([n]) => !NUR || NUR.includes(n)); await Promise.all([0, 1, 2].map(async () => { while (l.length) { const [n, f] = l.shift(); try { await f(); } catch (e) { console.log('FEHLER', n, String(e).slice(0, 300)); process.exitCode = 1; } } })); process.exit(); }
