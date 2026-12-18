// Bilder zu Meilenstein 11c (Skigebiet-Gefahren):  node tools/m11c-bilder.mjs [--nur kante,ferne,kreuzung,treffer]
// 01 Absturzkante an Kehre 3 von der Strasse aus (Warnstangen, Tafel, Kante, Ausblick), 02 Kehre 5 aus 100 m (Lesbarkeit),
// 03 Pistenkreuzung 2940 m mit Skifahrern auf der Strasse, 04 Treffer-Moment (Skifahrer purzelt). 640x360, HUD aus,
// zugeschnitten. Bild 04: Auto nach dem Treffer für das Bild 8 m zurückgesetzt (verdeckt sonst den Skifahrer). Nach screenshots/m11c/. Vorlage: tools/m11b1-bilder.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const teil = (k) => !NUR || NUR.includes(k);
const ZIEL = path.join(WURZEL, 'screenshots', 'm11c');
fs.mkdirSync(ZIEL, { recursive: true });
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

// vorbereiten(A) läuft im Browser nach dem Setzen (z. B. Rennzeit für die Skifahrer, Treffer herbeiführen)
async function aufnahme(s0, { oben = 0.05, unten = 0.8, vorbereiten = null, arg: a = null } = {}) {
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto: 'rt4', geraet: { deviceScaleFactor: 2 } });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet&aufloesung=640x360`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
  await warte(3000);
  await s.page.evaluate(([s0, code, a]) => {
    const A = window.__alpineRally;
    A.start({ countdown: false }); A.setzeAuf(s0); A.kameraSofort(); A.anhalten = true;
    if (A.hudSchalter.an) A.hudUmschalten(); A.hudSchalter.hinweis = 0; // HUD aus (wie Taste H), ohne Hinweis
    if (code) (new Function('A', 'a', code))(A, a);
  }, [s0, vorbereiten, a]);
  await warte(2000);
  const bild = await s.page.screenshot({ clip: { x: 0, y: 360 * oben, width: 640, height: 360 * (unten - oben) } });
  await s.schliessen();
  return bild;
}
async function bild(s0, datei, o) { fs.writeFileSync(path.join(ZIEL, datei), await aufnahme(s0, o)); console.log(`${datei}: ${s0} m`); }

// Rennzeit so setzen, dass an Kreuzung k ein Skifahrer mitten auf der Fahrbahn ist (plus dt Sekunden)
const SKI_ZEIT = `
  const Q = A.querungen, K = Q.kreuzungen[a.k], k = Math.ceil((40 + K.phase) / K.periode);
  let kk = k; while (Q.gruppe(K, kk) < 3) kk++;
  A.rennen.zeit = kk * K.periode - K.phase + ((K.uRein + K.uRaus) / 2) * K.dauerWeg + (a.dt || 0); A.stat.strafzeit = 0;
`;
if (teil('kante')) await bild(1040, '01-absturzkante-kehre3.png', { oben: 0.05, unten: 0.8 });
if (teil('ferne')) await bild(1411, '02-absturzkante-100m.png', { oben: 0.12, unten: 0.7 });
if (teil('kreuzung')) await bild(2908, '03-pistenkreuzung-skifahrer.png', { oben: 0.1, unten: 0.8, vorbereiten: SKI_ZEIT, arg: { k: 0, dt: -0.3 } });
if (teil('treffer')) {
  // wie Test (o): Auto 3 m vor der Kreuzung 2940 m, 54 km/h, Rennzeit so, dass ein Skifahrer hineinfährt; dann 0.3 s weiter
  await bild(2937, '04-treffer-skifahrer-purzelt.png', { oben: 0.1, unten: 0.8, vorbereiten: `
    // (Rennzeit suchen, bei der ein Skifahrer in die Front fährt – wie Test (o))
    const P = A.physik;
    for (let T0 = 40; T0 < 60 && A.stat.skifahrer === 0; T0 += 0.05) {
      A.neustart(); A.querungen.zuruecksetzen(); A.setzeAuf(2937); A.rennen.zustand = 'laeuft'; A.rennen.zeit = T0; A.rennen.letztesS = 2937;
      A.rennen.naechsterCp = A.checkpoints.filter((c) => c.s < 2937).length;
      P.vx = Math.sin(P.richtung) * 15; P.vz = Math.cos(P.richtung) * 15; P.vVor = 15;
      for (let t = 0; t < 0.4 && A.stat.skifahrer === 0; t += A.SCHRITT) A.rennSchritt(A.SCHRITT, { gas: 0.5, bremse: 0, lenkung: 0, handbremse: false });
    }
    for (let t = 0; t < 0.3; t += A.SCHRITT) A.rennSchritt(A.SCHRITT, { gas: 0, bremse: 0.6, lenkung: 0, handbremse: false });
    // nur für das Bild: Auto 8 m zurück (sonst verdeckt es den Skifahrer direkt vor der Stossstange); Uhr der Skifahrer bleibt
    const q = A.strecke.abfrage(A.physik.x, A.physik.z, {}); const z = A.rennen.zeit;
    A.setzeAuf(q.s - 8); A.rennen.zeit = z; A.kameraSofort(); console.log('TREFFER ' + A.stat.skifahrer);
  ` });
}
