// Skifahrer-Zähler (M11d): Wie viele Deko-Skifahrer sieht man im Skigebiet? Der Testfahrer fährt die Etappe (fahreEtappe,
// Profil mittel, Audan Quarto); die Kamera folgt wie im Spiel (30 Hz), die Skifahrer laufen mit der Fahrzeit. Alle 100 m
// zählt das Werkzeug die sichtbaren Skifahrer: gezeichnet (innerhalb der Sichtweite), im Bild, Sichtlinie nicht durch
// Gelände/Fels. Ohne die querenden Skifahrer der Pistenkreuzungen. Stehende Gruppen zählen mit (eigene Spalte).
// M12a: zweite Zeile „mit Querungen“: dazu die querenden Skifahrer an den Kreuzungen (Takt aus der Fahrzeit des Testfahrers,
// Sichtweite 180 m wie im Spiel), eigene Spalte „querend“; die Spalte „sichtbar“ bleibt ohne sie (Vergleich mit M11d).
//   node tools/skifahrer-zaehler.mjs [--kamera heck|vogel|haube] [--json <datei>] [--auto rt4]
// Ziele (M11d): kein Messpunkt mit 0, mindestens 90 % der Messpunkte mit ≥ 5, Mittelwert ≥ ca. 6.5.
import fs from 'node:fs';
import { starteSpiel } from './spiel-browser.mjs';

const arg = (n, w) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : w; };
const KAMERA = arg('--kamera', 'heck'), JSON_DATEI = arg('--json', null);

const s = await starteSpiel({ auto: arg('--auto', 'rt4') });
await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180`);
await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
const r = await s.page.evaluate(async (kamera) => {
  const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'), F = await import('/tools/testfahrer-browser.js');
  A.anhalten = true; A.einstellungen.kamera = kamera;
  const K = A.kamera, out = [];
  let schritt = 0, naechste = 100;
  const sichtbar = (sp) => {
    if (!sp.visible) return false;
    const p = sp.position;
    return M.imBild(A, p.x, p.y + 1, p.z) && M.sichtFrei(A, K.position.x, K.position.y, K.position.z, p.x, p.y + 1, p.z, { rest: 0.5 });
  };
  F.fahreEtappe(A, 'mittel', () => {
    if (++schritt % 4) return;
    const dt = 4 * A.SCHRITT;
    A.autoZeichnen(dt, 0); A.kameraFuehren(dt);
    const pf = A.renderer.domElement.height / 2 / Math.tan(K.fov * Math.PI / 360);
    A.skipiste.aktualisiere(dt, K.position.x, K.position.z, pf, K);
    if (A.querungen && A.querungen.an) A.querungen.aktualisiere(schritt * A.SCHRITT, K.position.x, K.position.z, pf); // (Rennzeit = Fahrzeit)
    if (A.skigruppen) A.skigruppen.aktualisiere(dt, K.position.x, K.position.z, pf);
    const sS = A.rennen.letztesS;
    if (sS < naechste) return;
    naechste += 100;
    K.updateMatrixWorld();
    let fahrend = 0, stehend = 0, inWeite = 0, querend = 0;
    for (const Kr of (A.querungen ? A.querungen.kreuzungen : [])) for (const p of Kr.plaetze) if (sichtbar(p.sprites[0])) querend++;
    for (const f of A.skipiste.fahrer) { if (f.sprites[0].visible) inWeite++; if (sichtbar(f.sprites[0])) fahrend++; }
    for (const g of (A.skigruppen ? A.skigruppen.figuren : [])) if (sichtbar(g.sprite)) stehend++;
    out.push({ s: Math.round(sS), fahrend, stehend, summe: fahrend + stehend, inWeite, kam: kamera, querend, summeQ: fahrend + stehend + querend });
  });
  return out;
}, KAMERA);
await s.schliessen();
const n = r.length, mit5 = r.filter((x) => x.summe >= 5).length, mittel = r.reduce((a, x) => a + x.summe, 0) / Math.max(1, n);
const mit5Q = r.filter((x) => x.summeQ >= 5).length, mittelQ = r.reduce((a, x) => a + x.summeQ, 0) / Math.max(1, n), nullQ = r.filter((x) => x.summeQ === 0).length;
console.log(`Skifahrer-Zähler (Kamera ${KAMERA.toUpperCase()}, Sichtweite wie im Spiel), alle 100 m:`);
console.log("Meter | fahrend | stehend | sichtbar | in Sichtweite | querend | mit Querungen");
for (const x of r) console.log(`${String(x.s).padStart(5)} | ${String(x.fahrend).padStart(7)} | ${String(x.stehend).padStart(7)} | ${String(x.summe).padStart(8)} | ${String(x.inWeite).padStart(13)} | ${String(x.querend).padStart(7)} | ${String(x.summeQ).padStart(13)}${x.summeQ === 0 ? '  <- 0' : x.summeQ < 5 ? '  <- unter 5' : ''}`);
console.log(`Messpunkte ${n}, mit 0: ${r.filter((x) => x.summe === 0).length}, mit ≥ 5: ${mit5} (${(mit5 / Math.max(1, n) * 100).toFixed(0)} %), Mittelwert ${mittel.toFixed(1)}`);
console.log(`mit Querungen: mit 0: ${nullQ}, mit ≥ 5: ${mit5Q} (${(mit5Q / Math.max(1, n) * 100).toFixed(0)} %), Mittelwert ${mittelQ.toFixed(1)}`);
if (JSON_DATEI) fs.writeFileSync(JSON_DATEI, JSON.stringify({ kamera: KAMERA, punkte: r, mit5, n, mittel, mit5Q, mittelQ, nullQ }));
