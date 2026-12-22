// Bilder für Meilenstein 12b nach screenshots/m12b/ (Chromium, Software-Grafik, Spielbild 640x360, doppelt gross aufgenommen):
//   d/i/e = Lanza Delto, Subora Imprexa, Fard Escorta ruhig; s1 … s4 = Sprung (Abheben, Scheitel, Fall, Aufschlag); a, l = Audan, Lanza 073 ruhig;
//   s = Bildfolge in einem Bild, 5 = alle fünf Cockpits nebeneinander (aus den Einzelbildern zusammengesetzt)
//   node tools/m12b-bilder.mjs [--nur d,s1] [--nach <ordner>] [--klein] [--strecke alpen --bei 640] (klein: einfache Grösse, Arbeitsbilder)
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, KLEIN = process.argv.includes('--klein');
const ZIEL = arg('--nach') || path.join(WURZEL, 'screenshots', 'm12b'); fs.mkdirSync(ZIEL, { recursive: true });
const NUR = arg('--nur') ? arg('--nur').split(',') : null, AUTO = arg('--sprungauto') || 'rt4';
const ruhig = (nr, datei, auto, strecke, halt) => ({ nr, datei, auto, strecke: arg('--strecke') || strecke, halt: +(arg('--bei') || halt), probe: [0, 0] });
// Sprung: Finnland, die lange Kuppe bei 1.8 km; phase = Anteil der Flugzeit, nach = Sekunden nach dem Aufsetzen
const sprung = (nr, datei, o) => ({ nr, datei, auto: AUTO, strecke: 'finnland', von: 1500, halt: 2100, ...o });
const BILDER = [
  ruhig('d', '01-lanza-delto.png', 'delto', 'alpen', 640), ruhig('i', '02-subora-imprexa.png', 'imprexa', 'finnland', 1380), ruhig('e', '03-fard-escorta.png', 'escorta', 'finnland', 700),
  sprung('s1', '04-sprung-1-abheben.png', { phase: 0.3 }), sprung('s2', '04-sprung-2-scheitel.png', { phase: 0.62 }), sprung('s3', '04-sprung-3-fall.png', { phase: 0.95 }), sprung('s4', '04-sprung-4-aufschlag.png', { nach: 0.09 }),
  ruhig('a', '05-audan-quarto.png', 'rt4', 'alpen', 640), ruhig('l', '06-lanza-073.png', 'l073', 'skigebiet', 2085),
];
await Promise.all(BILDER.filter((b) => !NUR || NUR.includes(b.nr)).map(async (b) => {
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto: b.auto, geraet: { deviceScaleFactor: KLEIN ? 1 : 2 } });
  await s.page.addInitScript(() => localStorage.setItem('alpineRally.einstellungen', JSON.stringify({ kamera: 'cockpit' })));
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${b.strecke}&aufloesung=640x360`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  await s.page.evaluate(async (b) => {
    const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, S = A.strecke, R = A.rennen, von = b.von ?? Math.max(20, b.halt - 240), n0 = b.halt - von + 180;
    A.anhalten = true; A.start({ countdown: false }); A.kams.setze('cockpit', false);
    const stil = b.von ? f.PROFILE.flott : f.PROFILE.mittel, voll = f.bauePfad(A, Array.from(S.px), Array.from(S.pz), stil), p = f.bauePfad(A, Array.from(S.px.slice(von, von + n0)), Array.from(S.pz.slice(von, von + n0)), stil); for (let k = 0; k < p.n; k++) p.vZiel[k] = voll.vZiel[von + k];
    const alt = A.physikSchritt, cp = A.kams.cp; let start = true, n = 0, seit = -1, x0 = 0, z0 = 0;
    A.physikSchritt = (dt, e, nf) => {
      if (start) { start = false; R.zustand = 'laeuft'; R.zeit = 28.4; R.naechsterCp = A.checkpoints.filter((c) => c.s < von).length; R.zwischenzeiten = A.checkpoints.filter((c) => c.s < von).map(() => 20); R.letztesS = von; A.stat.strafzeit = 0; x0 = A.physik.x; z0 = A.physik.z; }
      alt(dt, e, nf); if (++n % 2 === 0) { const w = Math.hypot(A.physik.x - x0, A.physik.z - z0); x0 = A.physik.x; z0 = A.physik.z; A.autoZeichnen(2 * dt, w); if (A.flug.zonen.length) A.sprungBild(2 * dt, false); A.kameraFuehren(2 * dt);
        if (b.phase && A.flug.inLuft && A.flug.flugZeit / cp.sprung.T >= b.phase) throw new Error('halt');
        if (b.nach && A.flug.ereignis.landung && A.flug.letzteLandung.zeit > 0.5) { if (seit < 0) seit = 0; else if ((seit += 2 * dt) >= b.nach) throw new Error('halt'); } }
      if (R.letztesS >= b.halt) throw new Error('halt');
    };
    try { f.fahreStueck(A, p, p.n - 5); } catch (e) { if (e.message !== 'halt') throw e; } finally { A.physikSchritt = alt; }
    const jp = Math.tan(A.CONFIG.kamera.modi.cockpit.sichtfeld * Math.PI / 360) / 90;
    cp.probe = b.probe || [cp.hoch, cp.neigen * 180 / Math.PI, cp.kopf, cp.sprung.nick / jp]; // (Auslenkung festgehalten)
  }, b);
  await s.page.waitForTimeout(900);
  await s.page.screenshot({ path: path.join(ZIEL, b.datei) }); console.log(b.datei); await s.schliessen();
}));
// Zusammengesetzte Bilder: Bildfolge des Sprungs (2x2) und alle fünf Cockpits (Reihe zu 3 und 2)
const zusammen = async (datei, teile, spalten) => {
  const da = teile.map(([d, t]) => [path.join(ZIEL, d), t]); if (!da.every(([d]) => fs.existsSync(d))) return;
  const s = await starteSpiel({ breite: 640 * spalten, hoehe: 384 * Math.ceil(teile.length / spalten), geraet: { deviceScaleFactor: 1 } });
  await s.page.setContent(`<body style="margin:0;background:#15161a;display:flex;flex-wrap:wrap;justify-content:center;font:bold 15px monospace;color:#e8e4d8">${da.map(([d, t]) => `<div style="width:640px;height:384px"><img width="640" height="360" src="data:image/png;base64,${fs.readFileSync(d).toString('base64')}"><div style="height:24px;line-height:24px;text-align:center">${t}</div></div>`).join('')}</body>`);
  await s.page.waitForTimeout(300); await s.page.screenshot({ path: path.join(ZIEL, datei) }); console.log(datei); await s.schliessen();
};
if (!NUR || NUR.includes('s')) await zusammen('04-sprung-bildfolge.png', [['04-sprung-1-abheben.png', '1 Abheben'], ['04-sprung-2-scheitel.png', '2 Scheitel'], ['04-sprung-3-fall.png', '3 Fall'], ['04-sprung-4-aufschlag.png', '4 Aufschlag']], 2);
if (!NUR || NUR.includes('5')) await zusammen('07-alle-fuenf.png', [['05-audan-quarto.png', 'A'], ['06-lanza-073.png', 'B'], ['01-lanza-delto.png', 'C'], ['02-subora-imprexa.png', 'D'], ['03-fard-escorta.png', 'E']], 3);
