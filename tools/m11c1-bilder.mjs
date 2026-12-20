// Bilder zu Meilenstein 11c.1 (Skigebiet-Feinschliff):  node tools/m11c1-bilder.mjs [--nur kreuzung,kante,station]
// 01 = Skifahrer-Blatt (tools/skifahrer-vorschau.mjs). 02 Pistenkreuzung 2940 m, Auto 30 m davor, Zweiergruppe auf der Strasse
// (Seitenansicht, Jacke, Ski, Spur). 03 Absturzkante Kehre 3 aus der Anfahrt (70 m vor der Kante: aus 100 m verdeckt die
// Strassenkuppe sie noch, siehe Bericht). 04 Bergstation mit Kabinen, Seil, Mast (freie Kamera neben der Linie).
// 640x360, HUD aus, zugeschnitten, nach screenshots/m11c1/. Vorlage: tools/m11c-bilder.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const teil = (k) => !NUR || NUR.includes(k);
const ZIEL = path.join(WURZEL, 'screenshots', 'm11c1');
fs.mkdirSync(ZIEL, { recursive: true });
const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));

// code läuft im Browser nach dem Setzen auf s0; frei = true: danach steht die Spielschleife, der Code zeichnet selbst
async function aufnahme(s0, { oben = 0.05, unten = 0.8, code = '', frei = false } = {}) {
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto: 'rt4', geraet: { deviceScaleFactor: 2 } });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet&aufloesung=640x360`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
  await warte(3000);
  let info = await s.page.evaluate(([s0, code, frei]) => {
    const A = window.__alpineRally;
    A.start({ countdown: false }); A.setzeAuf(s0); A.kameraSofort(); A.anhalten = true;
    if (A.hudSchalter.an) A.hudUmschalten(); A.hudSchalter.hinweis = 0; // HUD aus (wie Taste H), ohne Hinweis
    if (frei) { window.requestAnimationFrame = () => 0; return null; } // (Spielschleife anhalten: die Kamera bleibt, wo der Code sie hinstellt)
    return code ? (new Function('A', code))(A) : null;
  }, [s0, code, frei]);
  if (frei) { await warte(500); info = await s.page.evaluate((code) => (new Function('A', code))(window.__alpineRally), code); } // (erst wenn das letzte Bild der Schleife gezeichnet ist)
  await warte(2000);
  if (frei) info.kameraNach = await s.page.evaluate(() => window.__alpineRally.kamera.position.toArray().map((v) => +v.toFixed(1)));
  const bild = await s.page.screenshot({ clip: { x: 0, y: 360 * oben, width: 640, height: 360 * (unten - oben) } });
  await s.schliessen();
  return { bild, info, code };
}
// wie aufnahme, aber mit beliebigem Ausschnitt (Pixel im 640x360-Bild)
async function aufnahmeClip(s0, clip, code) {
  const s = await starteSpiel({ breite: 640, hoehe: 360, auto: 'rt4', geraet: { deviceScaleFactor: 2 } });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet&aufloesung=640x360`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
  await warte(3000);
  await s.page.evaluate(([s0, code]) => {
    const A = window.__alpineRally;
    A.start({ countdown: false }); A.setzeAuf(s0); A.kameraSofort(); A.anhalten = true;
    if (A.hudSchalter.an) A.hudUmschalten(); A.hudSchalter.hinweis = 0;
    (new Function('A', code))(A);
  }, [s0, code]);
  await warte(2000);
  const bild = await s.page.screenshot({ clip });
  await s.schliessen();
  return bild;
}
async function bild(s0, datei, o) { const r = await aufnahme(s0, o); fs.writeFileSync(path.join(ZIEL, datei), r.bild); console.log(`${datei}: ${s0} m ${r.info ? JSON.stringify(r.info) : ''}`); }

if (teil('kreuzung')) {
  // Zweiergruppe mitten auf der Fahrbahn der Kreuzung 2940 m, Kamera ca. 30 m davor; Ausschnitt um die Figuren (zweifach)
  const r = await aufnahme(2917, { oben: 0, unten: 1, code: `
    const Q = A.querungen, K = Q.kreuzungen[0], V = new A.THREE.Vector3();
    let k = Math.ceil((40 + K.phase) / K.periode); while (Q.gruppe(K, k) < 2) k++;
    A.rennen.zeit = k * K.periode - K.phase - K.vor + (K.tRein + K.tRaus) / 2; A.stat.strafzeit = 0;
    A.kamera.position.copy(A.kam.pos); A.kameraFuehren(1 / 60); A.kamera.updateMatrixWorld();
    Q.aktualisiere(A.rennen.zeit, A.kamera.position.x, A.kamera.position.z, 180 / Math.tan(A.kamera.fov * Math.PI / 360));
    const sp = K.plaetze.map((p) => p.sprites[0]).filter((x) => x.visible);
    V.copy(sp[0].position).project(A.kamera);
    return { x: (V.x + 1) / 2 * 640, y: (1 - V.y) / 2 * 360, d: sp[0].position.distanceTo(A.kamera.position), n: sp.length };
  ` });
  const i = r.info, cx = Math.max(160, Math.min(480, i.x)), cy = Math.max(90, Math.min(270, i.y - 15));
  const s2 = await aufnahmeClip(2917, { x: cx - 160, y: cy - 90, width: 320, height: 180 }, r.code);
  fs.writeFileSync(path.join(ZIEL, '02-pistenkreuzung-skifahrer.png'), s2);
  console.log(`02-pistenkreuzung-skifahrer.png: Skifahrer ${i.n} sichtbar, ${i.d.toFixed(0)} m von der Kamera, bei ${i.x.toFixed(0)}/${i.y.toFixed(0)} px; Ausschnitt 320x180 um ${cx.toFixed(0)}/${cy.toFixed(0)}`);
}
if (teil('kante')) await bild(961, '03-absturzkante-kehre3.png', { oben: 0.1, unten: 0.75 });
if (teil('station')) {
  await bild(2000, '04-bergstation-gondeln.png', { oben: 0.02, unten: 0.86, frei: true, code: `
    const SB = A.seilbahn, S = SB.stationen[1], T = A.THREE;
    // Weltzeit der Seilbahn so wählen, dass eine Kabine gerade in die Station einfährt (5–20 m vor der Scheibe; die Kabinen
    // sind ca. 330 m auseinander, zwei zugleich an der Station gibt es nicht)
    const U = SB.umlauf, N = SB.gondeln, P = U.periode;
    const lage = (t, g) => { const i = Math.floor(((((t + g * P / N) % P) + P) % P) / U.dt) % U.x.length; return [U.x[i], U.y[i], U.z[i]]; };
    const lok = (p) => { const dx = p[0] - S.x, dz = p[2] - S.z; return [dx * S.rx + dz * S.rz, dx * S.sx + dz * S.sz]; };
    let best = 0, gut = -1;
    for (let t = 0; t < P; t += 0.2) for (let g = 0; g < N; g++) { const [a, q] = lok(lage(t, g)); if (a > 5 && a < 20 && Math.abs(q) < 5 && q * q < 25) { const w = 20 - Math.abs(a - 12); if (w > gut) { gut = w; best = t; } } }
    // Kamera neben der Linie, Blick auf Station und Linie; Kabinen und Gelände für diesen Blick setzen, dann zeichnen
    const [cx, cz] = S.lok(30, 52), ty = S.yF + 5, ky = Math.max(A.welt.gelaendeHoehe(cx, cz) + 4, S.yF + 9);
    const [zx, zz] = S.lok(32, 0);
    A.kamera.position.set(cx, ky, cz); A.kamera.lookAt(zx, ty, zz); A.kamera.updateMatrixWorld();
    SB.aktualisiere(best - SB.lage(), cx, cz, 180 / Math.tan(A.kamera.fov * Math.PI / 360));
    A.welt.aktualisiere(A.kamera.position);
    A.renderer.render(A.szene, A.kamera);
    // (Nachweis ohne Ansehen: wo liegen Station, nächste Kabine und nächster Mast im Bild? 0…1, im Bild wenn alles darin)
    const V = new T.Vector3(), im = (x, y, z) => { V.set(x, y, z).project(A.kamera); return [+((V.x + 1) / 2).toFixed(2), +((1 - V.y) / 2).toFixed(2), V.z < 1]; };
    const kab = SB.kabinen.map((k) => k.position).sort((a, b) => Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(b.x - S.x, b.z - S.z))[0];
    const m = SB.masten[SB.masten.length - 1];
    window.__nachweis = () => ({ kamera: A.kamera.position.toArray().map((v) => +v.toFixed(1)) });
    return { weltzeit: +best.toFixed(1), station: im(S.x, S.yF + 4, S.z), kabine: im(kab.x, kab.y - 2, kab.z), mast: im(m.x, m.oben - 5, m.z), kamera: A.kamera.position.toArray().map((v) => +v.toFixed(1)) };
  ` });
}
