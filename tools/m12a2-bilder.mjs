// Bilder für Meilenstein 12a.2 nach screenshots/m12a2/ (Chromium, Software-Grafik, Spielbild 640x360, doppelt gross aufgenommen):
//   01/02 Audan ruhig / voll ausgelenkt, 03/04 Lanza 073 ebenso, 05 Garage bei Kamera COCKPIT
//   node tools/m12a2-bilder.mjs [--nur 1,2] [--nach <ordner>] [--klein] (klein: einfache Grösse, Arbeitsbilder)
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, KLEIN = process.argv.includes('--klein');
const ZIEL = arg('--nach') || path.join(WURZEL, 'screenshots', 'm12a2'); fs.mkdirSync(ZIEL, { recursive: true });
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const BILDER = [
  { nr: '1', datei: '01-audan-ruhig.png', auto: 'rt4', strecke: 'alpen', von: 400, halt: 640, probe: [0, 0] },
  { nr: '2', datei: '02-audan-ausgelenkt.png', auto: 'rt4', strecke: 'alpen', von: 400, halt: 640, probe: [-7.5, 3.4], lampe: true },
  { nr: '3', datei: '03-lanza073-ruhig.png', auto: 'l073', strecke: 'skigebiet', von: 1960, halt: 2085, probe: [0, 0] },
  { nr: '4', datei: '04-lanza073-ausgelenkt.png', auto: 'l073', strecke: 'skigebiet', von: 1960, halt: 2085, probe: [7.5, -3.4], lampe: true },
  { nr: '5', datei: '05-garage-kamera-cockpit.png', auto: 'rt4', strecke: 'alpen', garage: true },
];
await Promise.all(BILDER.filter((b) => !NUR || NUR.includes(b.nr)).map(async (b) => {
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto: b.auto, geraet: { deviceScaleFactor: KLEIN ? 1 : 2 } });
  await s.page.addInitScript(() => localStorage.setItem('alpineRally.einstellungen', JSON.stringify({ kamera: 'cockpit' })));
  await s.page.goto(`${s.url}/index.html?${b.garage ? '' : 'menue=aus&'}ton=aus&strecke=${b.strecke}&aufloesung=640x360`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  if (b.garage) await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.kameraFuehren(0.5); A.pausieren(); A.zumHauptmenue(); A.menue.oeffne(A.seiten.auto); });
  else await s.page.evaluate(async (b) => {
    const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, S = A.strecke, R = A.rennen; A.anhalten = true; A.start({ countdown: false }); A.kams.setze('cockpit', false);
    const voll = f.bauePfad(A, Array.from(S.px), Array.from(S.pz), f.PROFILE.mittel), p = f.bauePfad(A, Array.from(S.px.slice(b.von, b.von + 420)), Array.from(S.pz.slice(b.von, b.von + 420)), f.PROFILE.mittel); for (let k = 0; k < p.n; k++) p.vZiel[k] = voll.vZiel[b.von + k];
    const alt = A.physikSchritt; let start = true, n = 0;
    A.physikSchritt = (dt, e, nf) => {
      if (start) { start = false; R.zustand = 'laeuft'; R.zeit = 28.4; R.naechsterCp = A.checkpoints.filter((c) => c.s < b.von).length; R.zwischenzeiten = A.checkpoints.filter((c) => c.s < b.von).map(() => 20); R.letztesS = b.von; A.stat.strafzeit = 0; }
      alt(dt, e, nf); if (++n % 2 === 0) { A.autoZeichnen(2 * dt, 0); A.kameraFuehren(2 * dt); }
      if (R.letztesS >= b.halt) throw new Error('halt');
    };
    try { f.fahreStueck(A, p, p.n - 5); } catch (e) { if (e.message !== 'halt') throw e; } finally { A.physikSchritt = alt; }
    A.kams.cp.probe = b.probe; A.staub.mesh.visible = false; // (Auslenkung festgehalten; das Auto steht fürs Bild, sein Staub sammelte sich sonst vor der Scheibe)
    if (b.lampe) { A.wand.strafeRest = 3; A.wand.strafeSeit = 0.05; }
  }, b);
  await s.page.waitForTimeout(b.garage ? 2500 : 900);
  await s.page.screenshot({ path: path.join(ZIEL, b.datei) }); console.log(b.datei); await s.schliessen();
}));
