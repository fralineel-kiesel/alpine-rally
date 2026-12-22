// Meilenstein 12a.2 prüfen:  node tools/m12a2-test.mjs [--alt <ordner 0.12a.1>] [--alt12a <ordner 0.12a>] [--nur a,b,...] [--stand F] [--lang]
// (0.12a.1: git worktree add <ordner> 213e548, 0.12a: d39edf2). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
//   Teil A – Garage: (a) Garage, Titel und Demofahrt mit Kamera COCKPIT pixelgleich zu HECK, (a2) Umschalten zeigt nie ein halbes Auto
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.12a.1
const ALT12A = arg('--alt12a') ? path.resolve(arg('--alt12a')) : null; // 0.12a
const STAND = arg('--stand') ? path.resolve(arg('--stand')) : WURZEL; // anderen Stand prüfen (Gegenprobe: der alte muss rot sein)
let fehler = 0;
const ergebnisse = [];
let aktuell = null;
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const info = (text) => console.log(`       ${text}`);
const LOG = process.env.M12A2_LOG || '/tmp/m12a2';
fs.mkdirSync(LOG, { recursive: true });
const COCKPIT = ['rt4', 'l073'], AUTOS = ['rt4', 'delto', 'imprexa', 'escorta', 'l073'];
const NAME = { rt4: 'Audan', l073: 'Lanza 073' };
const median = (l) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };

// Spiel öffnen. uhr: eigene Bild-Uhr (__bild(n) schaltet n Bilder weiter, __foto() = Prüfsumme und Bild von 3D-Bild und HUD): zwei Seiten
// bekommen genau dieselben Zeitschritte. menue: mit Titel und Menü
async function oeffne(adresse, { wurzel = STAND, auto = 'rt4', breite = 640, hoehe = 360, geraet, speicher = null, schleife = false, uhr = false, menue = false } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, auto, ...(geraet ? { geraet } : {}) });
  if (speicher) await s.page.addInitScript((sp) => { for (const [k, v] of Object.entries(sp)) localStorage.setItem(k, v); }, speicher);
  if (uhr) await s.page.addInitScript(() => {
    let jetzt = 0, z = 1; const warte = [];
    Math.random = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    performance.now = () => jetzt; window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; }; window.cancelAnimationFrame = () => {};
    window.__bild = (n) => { for (let i = 0; i < n; i++) { jetzt += 1000 / 60; for (const f of warte.splice(0)) f(jetzt); } };
    window.__foto = () => { window.__bild(1); const a = document.getElementById('spiel'), h = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 320; c.height = 180;
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(a, 0, 0, 320, 180); x.drawImage(h, 0, 0, 320, 180); const d = new Uint32Array(x.getImageData(0, 0, 320, 180).data.buffer); let p = 2166136261; for (let i = 0; i < d.length; i++) p = Math.imul(p ^ d[i], 16777619); return { p: p >>> 0, url: c.toDataURL() }; };
  });
  for (const d of fs.readdirSync(path.join(WURZEL, 'tools')).filter((x) => /^(m12a2-browser|m12a1-browser|testfahrer-browser|kamera-messung)\.js$/.test(x))) await s.page.route(`**/tools/${d}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', d), 'utf8') }));
  await s.page.goto(`${s.url}/index.html?${menue ? '' : 'menue=aus&'}ton=aus&${adresse}`);
  await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
  if (!uhr) await s.page.evaluate((an) => { window.__alpineRally.anhalten = true; if (!an) window.requestAnimationFrame = () => 0; }, schleife);
  s.ruf = (name, a) => s.page.evaluate(async ([n, x]) => (await import('/tools/m12a2-browser.js'))[n](x), [name, a]);
  s.ruf1 = (name, a) => s.page.evaluate(async ([n, x]) => (await import('/tools/m12a1-browser.js'))[n](x), [name, a]);
  return s;
}
const jeCockpit = (f) => Promise.all(COCKPIT.map(f));

// ===================================================================== Teil A: Garage
if (teil('a')) {
  titel('(a) Garage, Titel und Demofahrt mit Kamera COCKPIT pixelgleich zu HECK (ganzes Auto), auch nach Autowechsel und zurück ins Rennen');
  const WEG = async ({ kamera, id, andere }) => {
    const A = window.__alpineRally, F = window.__foto, B = window.__bild, S = A.seiten, out = [], art = [];
    const halt = (name) => { out.push([name, F()]); art.push(A.autoModell.inCockpitSicht); };
    // (die Seite kommt mit der gespeicherten STANDARD-KAMERA; "taste" = Standard HECK, im Rennen mit C auf COCKPIT)
    const rennen = () => { A.start({ countdown: false }); if (kamera === 'taste') while (A.kams.modus !== 'cockpit') A.kameraWechseln(); A.testEingabe = { gas: 1 }; B(90); A.testEingabe = { gas: 0 }; };
    const garage = (name) => { A.menue.oeffne(S.auto); B(40); halt(name); A.menue.wahl; };
    B(30); halt('Titel'); A.ablauf.wechsle('menue'); B(30); garage('Garage aus dem Menü');
    rennen(); const imRennen = [A.kams.modus, A.autoModell.innenraum.gruppe.visible]; A.pausieren(); B(5); A.zumHauptmenue(); B(30); halt('Demofahrt nach der Pause'); garage('Garage nach der Pause');
    A.autoWechseln(andere); B(20); halt('Garage, anderes Auto gewählt'); A.autoWechseln(id); B(20); halt('Garage, zurückgewechselt');
    rennen(); const zurueck = [A.kams.modus, A.autoModell.innenraum.gruppe.visible, A.autoModell.inCockpitSicht];
    A.pausieren(); B(5); A.zumHauptmenue(); B(20); garage('Garage nach dem zweiten Rennen');
    return { out, imRennen, zurueck, art };
  };
  await jeCockpit(async (id) => {
    const andere = id === 'rt4' ? 'l073' : 'rt4', erg = {};
    await Promise.all([['heck', 'heck'], ['cockpit', 'cockpit'], ['taste', 'heck']].map(async ([name, kam]) => {
      const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, uhr: true, menue: true, speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera: kam }) } });
      erg[name] = await s.page.evaluate(WEG, { kamera: name, id, andere }); erg[name].fehler = s.fehler; await s.schliessen();
      for (const [n, f] of erg[name].out) fs.writeFileSync(path.join(LOG, `a-${id}-${name}-${n.replace(/[^a-zA-Z]+/g, '-')}.png`), Buffer.from(f.url.split(',')[1], 'base64'));
    }));
    for (const name of ['cockpit', 'taste']) {
      const anders = erg.heck.out.filter(([, f], i) => f.p !== erg[name].out[i][1].p).map(([n]) => n);
      melde(!anders.length, `${NAME[id]}, ${name === 'cockpit' ? 'STANDARD-KAMERA COCKPIT' : 'mit C auf COCKPIT'}: ${erg.heck.out.length} Ansichten (${erg.heck.out.map(([n]) => n).join(', ')}) ${anders.length ? `ANDERS: ${anders.join(', ')}` : 'pixelgleich zu HECK'}`);
      melde(erg[name].imRennen[0] === 'cockpit' && erg[name].imRennen[1] && erg[name].zurueck.every((x) => x === 'cockpit' || x === true) && !erg[name].fehler.length, `${NAME[id]}: im Rennen Cockpit mit Innenraum, nach Garage und Autowechsel wieder (${erg[name].zurueck.join(', ')})`);
    }
    melde(new Set(erg.heck.out.map(([, f]) => f.p)).size === erg.heck.out.length, `${NAME[id]}: die Vergleichsbilder sind alle verschieden (es dreht sich wirklich etwas)`);
  });
}
if (teil('a2')) {
  titel('(a2) Umschalten im Rennen und in der Pause: Innenraum nur, wenn die Kamera beim Auge des Fahrers ist; die Garage gibt den Zustand zurück');
  const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: 'rt4' });
  const r = await s.page.evaluate(() => {
    const A = window.__alpineRally, a = A.autoModell, V = new A.THREE.Vector3(), P = A.CONFIG.kamera.modi.cockpit.autos.rt4, out = { uebergang: [], pause: [] };
    A.start({ countdown: false }); A.setzeAuf(700); A.kams.setze('heck', false); A.kameraFuehren(1 / 60);
    for (const m of ['cockpit', 'heck', 'vogel', 'cockpit', 'haube', 'cockpit']) { A.kams.setze(m, true); for (let i = 0; i < 40; i++) { A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); V.set(P.seite, P.hoch - a.modell.schwerpunktHoehe, P.vor); a.karosse.updateWorldMatrix(true, false); a.karosse.localToWorld(V); out.uebergang.push([m, a.inCockpitSicht, V.distanceTo(A.kamera.position)]); } }
    A.garage.zeichne(0, a, 0, 0, 100, 50); out.nachGarage = [a.inCockpitSicht, A.autoModell.innenraum.gruppe.visible];
    A.kams.setze('heck', false); A.kameraFuehren(1 / 60); A.pausieren(); for (const m of ['cockpit', 'heck', 'cockpit', 'vogel']) { A.einstellungen.kamera = ''; A.seiten.haupt; A.kams.setze(m, false); a.cockpitSicht(A.kams.imCockpit); out.pause.push([m, a.inCockpitSicht]); }
    return out;
  });
  await s.schliessen();
  melde(r.uebergang.every(([m, an, d]) => an === (m === 'cockpit' && d < 0.65) || (an && d < 0.7) || (!an && m === 'cockpit' && d > 0.5)), `Übergang: grösster Abstand vom Auge mit sichtbarem Innenraum ${Math.max(...r.uebergang.filter((x) => x[1]).map((x) => x[2])).toFixed(2)} m`);
  melde(r.nachGarage.every(Boolean) && r.pause.every(([m, an]) => an === (m === 'cockpit')), 'nach der Garage ist die Cockpit-Sicht wieder an, in der Pause folgt sie der Kamera');
}
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
