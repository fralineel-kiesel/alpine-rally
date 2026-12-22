// Bilder für Meilenstein 12a.1 nach screenshots/m12a1/ (Chromium, Software-Grafik, Spielbild 640x360, doppelt gross aufgenommen):
//   01-cockpit-audan.png (Audan Quarto, Alpen, in der Fahrt), 02-cockpit-lanza073.png (Lanza 073, Skigebiet-Grat, Motorlampe an),
//   03-kreuzung-schwarm.png (350 m), 04-kreuzung-luecke.png (4090 m). Der Testfahrer fährt an, das Bild hält kurz vor der Ankunft.
//   node tools/m12a1-bilder.mjs [--nur 1,2]
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const ZIEL = path.join(WURZEL, 'screenshots', 'm12a1'); fs.mkdirSync(ZIEL, { recursive: true });
const i = process.argv.indexOf('--nur'), NUR = i > 0 ? process.argv[i + 1].split(',') : null;
const BILDER = [
  { nr: '1', datei: '01-cockpit-audan.png', auto: 'rt4', strecke: 'alpen', kamera: 'cockpit', von: 400, halt: 660 },
  { nr: '2', datei: '02-cockpit-lanza073.png', auto: 'l073', strecke: 'skigebiet', kamera: 'cockpit', von: 1960, halt: 2085, lampe: true },
  { nr: '3', datei: '03-kreuzung-schwarm.png', auto: 'rt4', strecke: 'skigebiet', kamera: 'heck', von: 200, kreuzung: 350, vorher: 0.95 },
  { nr: '4', datei: '04-kreuzung-luecke.png', auto: 'l073', strecke: 'skigebiet', kamera: 'heck', von: 3900, kreuzung: 4090, vorher: 0.85 },
];
for (const b of BILDER) {
  if (NUR && !NUR.includes(b.nr)) continue;
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto: b.auto, geraet: { deviceScaleFactor: 2 } });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${b.strecke}&aufloesung=640x360`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  await s.page.evaluate(async (b) => {
    const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, S = A.strecke, R = A.rennen, Q = A.querungen; A.anhalten = true; A.start({ countdown: false }); A.kams.setze(b.kamera, false);
    const voll = f.bauePfad(A, Array.from(S.px), Array.from(S.pz), f.PROFILE.mittel), p = f.bauePfad(A, Array.from(S.px.slice(b.von, b.von + 420)), Array.from(S.pz.slice(b.von, b.von + 420)), f.PROFILE.mittel); for (let k = 0; k < p.n; k++) p.vZiel[k] = voll.vZiel[b.von + k];
    const alt = A.physikSchritt, K = b.kreuzung && Q.kreuzungen.find((x) => x.s === b.kreuzung); let start = true, n = 0;
    A.physikSchritt = (dt, e, nf) => {
      if (start) { start = false; R.zustand = 'laeuft'; R.zeit = 28.4; R.naechsterCp = A.checkpoints.filter((c) => c.s < b.von).length; R.zwischenzeiten = A.checkpoints.filter((c) => c.s < b.von).map(() => 20); R.letztesS = b.von; A.stat.strafzeit = 0; }
      alt(dt, e, nf); if (++n % 2 === 0) { A.autoZeichnen(2 * dt, 0); A.kameraFuehren(2 * dt); }
      if (K ? K.zustand === 'laeuft' && A.querZeit() >= K.ankunft - b.vorher : R.letztesS >= b.halt) throw new Error('halt');
    };
    try { f.fahreStueck(A, p, p.n - 5); } catch (e) { if (e.message !== 'halt') throw e; } finally { A.physikSchritt = alt; }
    if (b.kamera === 'cockpit') A.staub.mesh.visible = false; // (das Auto steht fürs Bild still, sein Staub sammelte sich sonst vor der Scheibe; in der Fahrt liegt er hinter dem Auto)
    if (b.lampe) { A.wand.strafeRest = 3; A.wand.strafeSeit = 0.05; } // (Motorlampe zum Zeigen eingeschaltet)
  }, b);
  await s.page.waitForTimeout(900);
  await s.page.screenshot({ path: path.join(ZIEL, b.datei) }); console.log(b.datei); await s.schliessen();
}
