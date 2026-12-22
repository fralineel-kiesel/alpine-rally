// Bilder für Meilenstein 12a nach screenshots/m12a/ (Chromium, Software-Grafik):
//   01-vogel-alpen-vergleich.png (Vogelperspektive Alpen an einer Kehre mit Bergen: links 0.11d, rechts jetzt),
//   02-kreuzung-anstieg.png (neue Pistenkreuzung 350 m im Anstieg: Schild, Spuren, querende Skifahrer),
//   03-cockpit-audan-anstieg.png (Cockpit Audan Quarto im Skigebiet-Anstieg), 04-cockpit-lanza073-alpen.png (Cockpit Lanza 073, Alpen)
//   node tools/m12a-bilder.mjs [--alt <ordner 0.11d>] [--nur 1,2]
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const ZIEL = path.join(WURZEL, 'screenshots', 'm12a');
fs.mkdirSync(ZIEL, { recursive: true });
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null, ALT = arg('--alt') ? path.resolve(arg('--alt')) : null;
const teil = (k) => !NUR || NUR.includes(k);
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// Spiel öffnen (Bildschirm 640x360, Pixelbild 320x180, doppelt gross aufgenommen), Lage setzen, ein paar Bilder laufen lassen
async function spielBild({ wurzel = WURZEL, strecke, s0, kamera, auto = 'rt4', lack = null, sekunden = 3, tempo = 0, querZeit = null, hud = true }) {
  const s = await starteSpiel({ wurzel, breite: 640, hoehe: 360, auto, geraet: { deviceScaleFactor: 2 } });
  const e = { kamera, ...(lack ? { lacke: { [auto]: lack } } : {}) };
  await s.page.addInitScript((e) => { localStorage.setItem('alpineRally.einstellungen', JSON.stringify(e)); }, e);
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  await s.page.evaluate(([s0, tempo, hud]) => {
    const A = window.__alpineRally, P = A.physik; A.start({ countdown: false }); A.setzeAuf(s0); A.kameraSofort();
    if (!hud) A.hudUmschalten();
    if (tempo) { P.vx = Math.sin(P.richtung) * tempo / 3.6; P.vz = Math.cos(P.richtung) * tempo / 3.6; A.testEingabe = { gas: 0.5 }; }
  }, [s0, tempo, hud]);
  await warte(sekunden * 1000);
  await s.page.evaluate((qz) => {
    const A = window.__alpineRally; A.testEingabe = null; A.rennen.meldung = null; A.anhalten = true;
    // querende Skifahrer: Takt-Zeit so wählen, dass eine Gruppe auf der Fahrbahn ist (nur Bild)
    // (das Spiel stellt die Skifahrer jedes Bild nach der Rennzeit: darum die Rennzeit setzen)
    if (qz) { const K = A.querungen.kreuzungen.find((k) => k.s === qz.s); let T = 40; while (T < 80 && !A.querungen.belegt(K, T)) T += 0.05; A.rennen.zeit = T + qz.vor + A.stat.strafzeit; }
  }, querZeit);
  await warte(300);
  // Kontrolle ohne Bild: Abstand des Autos zur Strassenmitte, Tempo, querende Skifahrer im Bild
  const k = await s.page.evaluate(() => {
    const A = window.__alpineRally, q = A.strecke.abfrage(A.physik.x, A.physik.z, {}), K = A.kamera; let ski = 0;
    for (const Kr of A.querungen.kreuzungen || []) for (const p of Kr.plaetze) { const sp = p.sprites[0]; if (!sp.visible) continue; const v = sp.position.clone().project(K); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1) ski++; }
    return `bei ${q.s.toFixed(0)} m, ${q.abstand.toFixed(1)} m neben der Strassenmitte, ${(A.physik.tempo * 3.6).toFixed(0)} km/h, querende Skifahrer im Bild: ${ski}`;
  });
  console.log('  ', k);
  const b = await s.page.screenshot();
  await s.schliessen();
  return b;
}
async function speichern(datei, b) { fs.writeFileSync(path.join(ZIEL, datei), b); console.log('Bild', datei); }

if (teil('1')) {
  // Alpen, Kehre mit Bergen: links 0.11d (Auto am unteren Rand), rechts M12a; nebeneinander, je der ganze Bildschirm
  const o = { strecke: 'alpen', s0: 1100, kamera: 'vogel', sekunden: 3, tempo: 45 };
  const neu = await spielBild(o), alt = ALT ? await spielBild({ ...o, wurzel: ALT }) : null;
  if (!alt) await speichern('01-vogel-alpen-vergleich.png', neu);
  else {
    const s = await starteSpiel({ breite: 1300, hoehe: 400 });
    await s.page.setContent(`<body style="margin:0;background:#1b2028;display:flex;gap:20px;padding:10px;font:bold 16px monospace;color:#eee">
      <div><div>0.11d</div><img src="data:image/png;base64,${alt.toString('base64')}" style="width:630px"></div>
      <div><div>0.12a</div><img src="data:image/png;base64,${neu.toString('base64')}" style="width:630px"></div></body>`);
    await warte(500);
    await speichern('01-vogel-alpen-vergleich.png', await s.page.screenshot({ clip: { x: 0, y: 0, width: 1300, height: 390 } }));
    await s.schliessen();
  }
}
if (teil('2')) await speichern('02-kreuzung-anstieg.png', await spielBild({ strecke: 'skigebiet', s0: 300, kamera: 'heck', sekunden: 2, querZeit: { s: 350, vor: 0.3 } }));
if (teil('3')) await speichern('03-cockpit-audan-anstieg.png', await spielBild({ strecke: 'skigebiet', s0: 640, kamera: 'cockpit', auto: 'rt4', sekunden: 3, tempo: 50 }));
if (teil('4')) await speichern('04-cockpit-lanza073-alpen.png', await spielBild({ strecke: 'alpen', s0: 1020, kamera: 'cockpit', auto: 'l073', sekunden: 1.5 }));
