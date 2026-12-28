// Hilfe für die Werkzeuge: kleiner Webserver für den Projektordner und das Spiel
// im Headless-Browser (Playwright mit Chromium, in der Testumgebung vorhanden).
// Das Spiel selbst lädt diese Datei nicht.
// Seit M8a: Alle Werkzeuge fahren standardmässig das Profil "prototyp" (Fahrverhalten bis 0.7b = Referenz für
// Pace-Notes, Sperren und Testfahrer-Zeiten). Umschalten mit dem Schalter --auto rt4 (gilt für jede index.html-Adresse,
// die noch kein "auto=" hat). Die neuen Werkzeuge von M8a geben ihr Profil selbst in der Adresse an.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const AUTO = (() => { const i = process.argv.indexOf('--auto'); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : 'prototyp'; })();

// index.html-Adressen bekommen das Fahrprofil (wenn sie noch keins haben), andere Seiten bleiben, wie sie sind
export function mitAuto(adresse, auto = AUTO) {
  const u = new URL(adresse, 'http://x');
  if (!/(^|\/)index\.html$/.test(u.pathname)) return adresse;
  const hatAuf = u.searchParams.has('aufloesung'), hatAuto = u.searchParams.has('auto'); // (vor dem Anhängen lesen)
  // M10b: --strecke <id> auf der Kommandozeile: jede Spiel-Adresse lädt diese Strecke (?strecke=, js/strecken.js)
  if (STRECKE_ARG && !u.searchParams.has('strecke')) { adresse = `${adresse}${u.search ? '&' : '?'}strecke=${encodeURIComponent(STRECKE_ARG)}`; u.search = '?x'; }
  // M10c.1: Pixelgrösse fest 320x180 (Referenz aller Bild- und Zeitvergleiche), ausser --aufloesung <WxH|auto>
  if (AUFLOESUNG_ARG !== 'auto' && !hatAuf) { adresse = `${adresse}${u.search ? '&' : '?'}aufloesung=${AUFLOESUNG_ARG}`; u.search = '?x'; }
  if (ALTER_LOOK && !u.searchParams.has('himmel')) { adresse = `${adresse}${u.search ? '&' : '?'}himmel=alt&baeume=aus`; u.search = '?x'; }
  if (!auto || hatAuto) return adresse; // (auto '' = nichts anhängen)
  return `${adresse}${u.search ? '&' : '?'}auto=${encodeURIComponent(auto)}`;
}
// M10c.1: --aufloesung <320x180|480x270|640x360|auto> (Standard 320x180; auto = wie im Spiel, AUTO bzw. gespeichert)
export const AUFLOESUNG_ARG = (() => { const i = process.argv.indexOf('--aufloesung'); const w = i > 0 ? process.argv[i + 1] : null; return w && /^(\d+x\d+|auto)$/.test(w) ? w : '320x180'; })();
// M13a: --look alt (oder ALPINE_LOOK=alt): Look bis 0.12b (ohne Sonne, Wolken, Fensterlicht; seit M13a.1 ohne Bäume und Schatten) – für Tests, die Bilder
// oder Zeichenaufrufe mit einem alten Stand vergleichen
export const ALTER_LOOK = process.env.ALPINE_LOOK === 'alt' || (process.argv.indexOf('--look') > 0 && process.argv[process.argv.indexOf('--look') + 1] === 'alt');
// M10b: Strecke aus der Kommandozeile (nur Id; eine Datei laden strecke-karte/strecke-abfahren über __streckeAdresse)
export const STRECKE_ARG = (() => { const i = process.argv.indexOf('--strecke'); const w = i > 0 ? process.argv[i + 1] : null; return w && /^[a-z0-9-]+$/.test(w) ? w : null; })();

const OHNE_BAEUME = () => {
  let spiel; if (!/[?&]baeume=aus/.test(location.search)) return;
  Object.defineProperty(window, '__alpineRally', { configurable: true, get: () => spiel, set(A) {
    spiel = A; const P = A.pflanzen; if (P && P.baeume3d) P.baeume3d.setzeAn(false);
    if (P && P.meshes) for (const n of ['tannen', 'laub', 'steine', 'felsen' /* M13b: am Abend entfärbt */]) if (P.meshes[n]) P.meshes[n].visible = false;
    if (A.schatten && A.schatten.setzeAn) A.schatten.setzeAn(false);
  } });
};

async function ladePlaywright() {
  for (const versuch of [
    () => import('playwright'),
    () => import(createRequire(import.meta.url).resolve('playwright', { paths: [process.env.NODE_PATH || '', '/opt/node22/lib/node_modules'] })),
  ]) {
    try { return await versuch(); } catch { /* weiter */ }
  }
  throw new Error('Playwright nicht gefunden (npm i -g playwright)');
}

const TYPEN = { '.html': 'text/html', '.json': 'application/json', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

// Startet Server + Browser. wurzel: Projektordner (Standard: dieser).
// Ergebnis: { page, ladeSpiel(), schliessen() }
// args (M7a): weitere Schalter für Chromium (z. B. --autoplay-policy=no-user-gesture-required für den Ton-Test)
// auto (M8a): Fahrprofil für index.html (Standard: --auto oder "prototyp"; '' = keins anhängen, dann gilt der Standard des Spiels)
// geraet (M9a): weitere Einstellungen der Seite, z. B. { hasTouch: true, isMobile: true, deviceScaleFactor: 3 } fürs Handy
export async function starteSpiel({ wurzel = WURZEL, breite = 640, hoehe = 360, args = [], auto = AUTO, geraet = {} } = {}) {
  const server = http.createServer((req, res) => {
    const datei = path.join(wurzel, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!datei.startsWith(wurzel) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(datei).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  const pw = await ladePlaywright();
  const { chromium } = pw.chromium ? pw : pw.default;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...args] });
  const page = await browser.newPage({ viewport: { width: breite, height: hoehe }, ...geraet });
  const goto = page.goto.bind(page);
  let ohneBaeume = false;
  page.goto = async (adresse, ...rest) => { // M8a: Fahrprofil in jede Spiel-Adresse
    const ziel = mitAuto(adresse, auto);
    // M13a.1: &baeume=aus blendet in jeder Version (auch in alten Ständen) Bäume und Kunst-Schatten aus, sobald das Spiel steht: Sie sehen
    // seit 0.13a.1 anders aus, alles andere muss gleich bleiben. (Nur hier im Werkzeug, das Spiel kennt den Schalter nicht.)
    if (/[?&]baeume=aus/.test(ziel) && !ohneBaeume) { ohneBaeume = true; await page.addInitScript(OHNE_BAEUME); }
    return goto(ziel, ...rest);
  };
  const fehler = [];
  page.on('pageerror', (e) => { fehler.push(String(e)); console.log('Fehler im Spiel:', String(e)); });
  page.on('console', (m) => { if (m.type() === 'error') { fehler.push(m.text()); console.log('Konsole:', m.text()); } });
  return {
    page, url, fehler, auto,
    // Spiel laden; anhalten = Physik läuft nur, wenn das Werkzeug sie aufruft.
    // menue = false (Standard): am Titel und Menü vorbei direkt ins Rennen (?menue=aus, seit M5a)
    async ladeSpiel(anhalten = true, { menue = false } = {}) {
      const t0 = Date.now();
      await page.goto(`${url}/index.html${menue ? '' : '?menue=aus'}`);
      await page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
      const ms = Date.now() - t0;
      if (anhalten) await page.evaluate(() => { window.__alpineRally.anhalten = true; });
      return ms;
    },
    async schliessen() { await browser.close(); server.close(); },
  };
}

// M13e: im offenen Menü mit "runter" gehen, bis die Zeile mit dieser Kennung (Text-Schlüssel, z. B. 'menue.auto') gewählt ist.
// So hängt kein Test mehr an der Nummer einer Zeile. runter = eigene Eingabe (Gamepad, Touch), sonst die Pfeiltaste
export async function zuZeile(page, kennung, runter = () => page.keyboard.press('ArrowDown')) {
  for (let k = 0; k < 200; k++) {
    const [da, wahl] = await page.evaluate((x) => { const m = window.__alpineRally.menue, s = m.seite, l = !s ? [] : typeof s.eintraege === 'function' ? s.eintraege() : s.eintraege || []; return [l.some((e) => e.text === x), (l[m.wahl] || {}).text === x]; }, kennung);
    if (wahl) return; if (da) await runter(); await page.waitForTimeout(40);
  }
  throw new Error(`Zeile ${kennung} nicht erreicht`);
}

// M13f: Wege durch das neue Menü (0.13f), immer über die Kennung der Zeile. Aufruf im Hauptmenü bzw. auf der Seite, auf der die erste Zeile steht.
// runter, ok = eigene Eingabe (Gamepad, Touch), sonst Tastatur. Wartet nach jedem Schritt, bis die neue Seite da ist
export async function menueWeg(page, kennungen, { runter, ok = () => page.keyboard.press('Enter') } = {}) {
  for (const k of kennungen) { await zuZeile(page, k, runter); const alt = await page.evaluate(() => window.__alpineRally.menue.seite.id); await ok(); await page.waitForFunction((a) => window.__alpineRally.menue.seite.id !== a && window.__alpineRally.menue.blende >= 1, alt, { timeout: 30000 }); }
}
// Hauptmenü -> FAHREN -> Kachel ('einzel' oder 'rally')
export async function zurKachel(page, art = 'einzel', { runter, ok = () => page.keyboard.press('Enter'), seite = (r) => page.keyboard.press(r > 0 ? 'ArrowRight' : 'ArrowLeft') } = {}) {
  await menueWeg(page, ['menue.fahren'], { runter, ok });
  for (let k = 0; k < 20 && await page.evaluate(() => window.__alpineRally.menue.stapel.at(-1).platz) !== (art === 'rally' ? 1 : 0); k++) { await seite(art === 'rally' ? 1 : -1); await page.waitForTimeout(120); }
  await ok(); await page.waitForFunction((a) => window.__alpineRally.menue.seite.id === a && window.__alpineRally.menue.blende >= 1, art, { timeout: 30000 });
}
// Hauptmenü -> FAHREN -> EINZELETAPPE -> LOS! und warten, bis hinter der Zielflagge der Countdown läuft
export async function losEinzel(page, opt = {}) {
  await zurKachel(page, 'einzel', opt); await zuZeile(page, 'menue.los', opt.runter); await (opt.ok || (() => page.keyboard.press('Enter')))(); await page.waitForFunction(() => window.__alpineRally.ablauf.zustand !== 'menue', null, { timeout: 30000 });
}
// Auf welcher Unterseite der EINSTELLUNGEN steht diese Zeile?
export const EINST_SEITE = (k) => (['einst.vollbild', 'einst.aufloesung', 'einst.schatten', 'einst.fps', 'einst.hudGroesse', 'einst.tacho', 'einst.einheiten', 'einst.minimap', 'einst.vergleich', 'einst.vergleichMit', 'einst.paceNotes', 'einst.kamera', 'einst.sprungkamera'].includes(k) ? 'einst.grafik'
  : ['einst.lautstaerke', 'einst.signale', 'einst.musik'].includes(k) ? 'einst.ton' : ['einst.sprache', 'einst.bestzeitenLoeschen'].includes(k) ? 'einst.sonstiges' : 'einst.steuerung');
