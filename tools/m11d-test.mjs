// Meilenstein 11d prüfen:  node tools/m11d-test.mjs --alt <ordner 0.11c.1> [--nur a,b,...] [--lang]
// (0.11c.1: git worktree add <ordner> 6eacf88). Alles in Chromium (Playwright, Software-Grafik), kein echtes Handy, kein
// Gamepad (Gamepad über einen nachgemachten navigator.getGamepads), Touch nur emuliert. Vorlage: tools/m11c1-test.mjs.
//   Teil A – Kameras: (a) Durchschalten Tastatur / Gamepad / Touch, (b) Einblendung de + en, bei HUD aus keine,
//       (c) STANDARD-KAMERA gespeichert und beim Start wirksam, (d) Legende vollständig, (e) belegbar, kein Konflikt, Touch-Knopf
//       im Layout, (f) HECK bit- und pixelgleich zu 0.11c.1 (alle 3 Etappen, auch beim Sprung), Alpen/Finnland unverändert
//   Teil E: (zz) volle Regression (nur mit --lang)
// Umgebungsvariablen: M11D_AUTOS=rt4,l073 (weniger Autos), M11D_NEU=1 (Testfahrer-Läufe neu statt aus /tmp/m11d).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.11c.1
let fehler = 0;
const ergebnisse = [];
let aktuell = null;
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const info = (text) => console.log(`       ${text}`);
const LOG = '/tmp/m11d';
fs.mkdirSync(LOG, { recursive: true });
const werkzeug = (name, argumente = [], wurzel = WURZEL, timeout = 3 * 3600000) => {
  const r = spawnSync(process.execPath, [path.join(wurzel, 'tools', name), ...argumente], { encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024, cwd: wurzel });
  return { code: r.status, text: `${r.stdout || ''}${r.stderr || ''}` };
};
const AUTOS = process.env.M11D_AUTOS ? process.env.M11D_AUTOS.split(',') : ['rt4', 'delto', 'imprexa', 'escorta', 'l073'];
const ALLRAD = ['rt4', 'delto', 'imprexa'].filter((a) => AUTOS.includes(a)), HINTERRAD = ['escorta', 'l073'].filter((a) => AUTOS.includes(a));
const G_DATEI = path.join(WURZEL, 'strecken', 'skigebiet.js');
if (!ALT) info('Vergleiche Alpen/Finnland nur mit --alt <ordner 0.11c.1> (git worktree add <ordner> 6eacf88)');

// Spiel öffnen (wie m11a-test)
async function oeffne(wurzel, adresse = '', { auto, breite = 640, hoehe = 360, geraet, speicher = null, uhr = false, datei = null } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, ...(auto ? { auto } : {}), ...(geraet ? { geraet } : {}) });
  s.fehler = [];
  s.page.on('pageerror', (e) => s.fehler.push(String(e.message || e)));
  if (speicher) await s.page.addInitScript((sp) => { localStorage.clear(); for (const [k, v] of Object.entries(sp)) localStorage.setItem(k, v); }, speicher);
  // uhr: eigene Bild-Uhr (window.__bild(n, dt)), damit Bilder pixelgleich vergleichbar sind
  if (uhr) await s.page.addInitScript(() => {
    let jetzt = 0; const warte = [];
    performance.now = () => jetzt;
    window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; };
    window.cancelAnimationFrame = () => {};
    window.__bild = (n, dt) => { for (let i = 0; i < n; i++) { jetzt += dt; for (const f of warte.splice(0)) f(jetzt); } };
  });
  // datei: andere Streckendatei unterschieben (wie tools/strecke-abfahren.mjs, über window.__streckeAdresse)
  if (datei) {
    const inhalt = fs.readFileSync(datei, 'utf8');
    await s.page.route('**/__strecke/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: inhalt }));
    await s.page.addInitScript((n) => { window.__streckeAdresse = `${location.origin}/__strecke/${n}`; }, path.basename(datei));
  }
  await s.page.goto(`${s.url}/index.html${adresse}`);
  await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
  return s;
}
// höchstens n Aufgaben gleichzeitig
async function parallel(aufgaben, n = 3) {
  const out = new Array(aufgaben.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < aufgaben.length) { const k = i++; out[k] = await aufgaben[k](); } }));
  return out;
}
const STILE = ['vorsichtig', 'mittel', 'flott', 'digital', 'wand'];
// Testfahrer-Lauf (strecke-abfahren --json), Ergebnis in LOG zwischengespeichert
function testfahrerLauf(strecke, auto, wurzel = WURZEL, stand = 'neu', stile = STILE, extra = []) {
  const name = `fahrt-${stand}-${path.basename(strecke, '.js')}-${auto}-${stile.join('').slice(0, 24)}${extra.length ? `-${extra.join('').replace(/[^a-z0-9]/gi, '')}` : ''}`;
  const datei = path.join(LOG, `${name}.json`);
  if (fs.existsSync(datei) && !(stand === 'neu' && process.env.M11D_NEU)) return Promise.resolve(JSON.parse(fs.readFileSync(datei, 'utf8')));
  const a = [path.join(wurzel, 'tools', 'strecke-abfahren.mjs'), strecke.includes('/') ? strecke : path.join(wurzel, 'strecken', `${strecke}.js`), '--auto', auto, '--stil', stile.join(','), '--json', datei, '--aus', datei.replace('.json', '.txt')];
  if (wurzel !== WURZEL) a.push('--wurzel', wurzel);
  a.push(...extra);
  return new Promise((ok, nein) => {
    const k = spawn(process.execPath, a, { cwd: WURZEL });
    let txt = ''; k.stdout.on('data', (d) => { txt += d; }); k.stderr.on('data', (d) => { txt += d; });
    k.on('close', () => { if (!fs.existsSync(datei)) { console.log(txt.slice(-1500)); nein(new Error(`strecke-abfahren ${strecke} ${auto} ${stand}`)); } else ok(JSON.parse(fs.readFileSync(datei, 'utf8'))); });
  });
}
const fmtZ = (t) => (t == null ? 'NICHT IM ZIEL' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`);
const relativ = (l) => { const a = (l || []).find((x) => x >= 0); return (l || []).map((x) => (x < 0 ? x : +(x - a).toFixed(9))); };
const kern = (x) => JSON.stringify({ zeit: x.zeit, cps: x.cps, aufpralle: x.aufpralle, aufprallListe: x.aufprallListe, zeitBei: relativ(x.zeitBei), wand: (x.wandKontakte || []).length, strafen: (x.motorStrafen || []).length, spruenge: x.spruenge });

// Sprungweiten an jeder Zone (wie m11a-test)
const WEITEN = (kmhs) => {
  const A = window.__alpineRally, P = A.physik, F = A.flug; A.anhalten = true; const out = {};
  for (const z of A.strecke.sprungZonen) {
    out[z.name] = [];
    for (const kmh of kmhs) {
      A.setzeAuf(z.kante - 6); P.vx = Math.sin(P.richtung) * kmh / 3.6; P.vz = Math.cos(P.richtung) * kmh / 3.6;
      const n0 = F.ereignis.landung, a0 = F.ereignis.abheben;
      for (let t = 0; t < 6 && F.ereignis.landung === n0; t += A.SCHRITT) A.physikSchritt(A.SCHRITT, { gas: 0.4, bremse: 0, lenkung: 0, handbremse: false }, true);
      const L = F.letzteLandung, belag = A.netz.belag[Math.round(L.s)];
      out[z.name].push(F.ereignis.abheben === a0 ? { kmh, ab: false } : { kmh, ab: true, weite: L.weite, verlust: L.verlust, klasse: L.klasse, belag, s: L.s, strafen: A.wand.strafen });
    }
  }
  return { out };
};
// Bild-Prüfsumme an festen Stellen (eigene Bild-Uhr, 320x180)
const BILD_SUMME = async ({ stellen }) => {
  const A = window.__alpineRally, out = [];
  for (const s0 of stellen) {
    A.setzeAuf(s0); A.kameraSofort(); window.__bild(3, 1000 / 60);
    const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let x = 0; for (let i = 0; i < px.length; i += 3) x = (x * 31 + px[i]) % 1000000007;
    out.push(`${w}x${h}:${x}`);
  }
  return out;
};
async function bildSummen(wurzel, strecke, schattenAn, stellen) {
  const sp = { 'alpineRally.einstellungen': JSON.stringify({ schatten: schattenAn }) };
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, speicher: sp });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(BILD_SUMME, { stellen });
  await s.schliessen();
  return r;
}
// Unveränderlich: Alpen/Finnland (Testfahrer bit-gleich zum Referenz-Stand, Längen, Sprünge, Bilder) – in jedem Teil (e, m, v, ac)
async function unveraendert(buchstabe, { bilder = true, stile = STILE } = {}) {
  titel(`(${buchstabe}) Alpen und Finnland unverändert: Testfahrer bit-gleich zum Referenz-Stand (alle Autos, Stile ${stile.join('/')}), Länge, Sprünge${bilder ? ', Bilder pixelgleich' : ''}`);
  if (!ALT) { melde(false, 'nur mit --alt <ordner 0.11c.1>'); return; }
  for (const strecke of ['alpen', 'finnland']) {
    const paare = await parallel(AUTOS.flatMap((id) => [() => testfahrerLauf(strecke, id, WURZEL, `neu${buchstabe}`, stile), () => testfahrerLauf(strecke, id, ALT, 'alt', stile)]), 4);
    const anders = []; let n = 0;
    AUTOS.forEach((id, k) => {
      const neu = paare[2 * k], alt = paare[2 * k + 1];
      for (const stil of stile) { n++; const x = neu.stile.find((q) => q.stil === stil), y = alt.stile.find((q) => q.stil === stil); if (kern(x) !== kern(y)) anders.push(`${id}/${stil} ${fmtZ(y.zeit)} → ${fmtZ(x.zeit)}`); }
    });
    melde(anders.length === 0, `${strecke}: ${n - anders.length} von ${n} Läufen bit-gleich (auch mit Wandkontakt)${anders.length ? ` – ANDERS: ${anders.join('; ')}` : ''}`);
  }
  for (const [strecke, laenge, weiten] of [['alpen', 3667.587, [16.6, 19.6, 22.5]], ['finnland', 4161.6, [14.5, 23.8, 38.0, 30.3]]]) {
    const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}`, { auto: 'rt4' });
    const r = await s.page.evaluate(WEITEN, [100]);
    const L = await s.page.evaluate(() => window.__alpineRally.strecke.laenge);
    await s.schliessen();
    const w = Object.values(r.out).map((l) => l[0].weite);
    melde(Math.abs(L - laenge) <= 0.5 && w.length === weiten.length && w.every((x, i) => Math.abs(x - weiten[i]) <= 0.5), `${strecke}: Länge ${L.toFixed(3)} m, Sprünge bei 100 km/h (Audan) ${w.map((x) => x.toFixed(1)).join(' / ')} m (soll ${weiten.join(' / ')})`);
  }
  if (bilder) {
    const stellen = { alpen: [300, 1200, 2100, 3000, 3500], finnland: [600, 1500, 2600, 3500] };
    const anders = [];
    for (const strecke of ['alpen', 'finnland']) for (const sch of [true, false]) {
      const n = await bildSummen(WURZEL, strecke, sch, stellen[strecke]), a = await bildSummen(ALT, strecke, sch, stellen[strecke]);
      n.forEach((x, i) => { if (x !== a[i]) anders.push(`${strecke} ${sch ? 'AN' : 'AUS'} ${stellen[strecke][i]} m`); });
    }
    melde(anders.length === 0, `3D-Bilder (320x180) an ${2 * (5 + 4)} Stellen pixelgleich zum Referenz-Stand (SCHATTEN AN und AUS)${anders.length ? ` – ANDERS: ${anders.join(', ')}` : ''}`);
  }
}

// M11d: Fahrt als Bildfolge (eigene Bild-Uhr, Physik läuft mit Vollgas): Prüfsumme alle 10 Bilder – deckt die Sprungkamera ab
const FAHRT_SUMME = async ({ s0, kmh, n }) => {
  const A = window.__alpineRally, P = A.physik;
  A.anhalten = false; A.setzeAuf(s0); A.kameraSofort();
  P.vx = Math.sin(P.richtung) * kmh / 3.6; P.vz = Math.cos(P.richtung) * kmh / 3.6; A.testEingabe = { gas: 1 };
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
  const out = [];
  for (let i = 1; i <= n; i++) {
    window.__bild(1, 1000 / 60);
    if (i % 10) continue;
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let x = 0; for (let j = 0; j < px.length; j += 3) x = (x * 31 + px[j]) % 1000000007;
    out.push(x);
  }
  A.testEingabe = null; A.anhalten = true;
  return { summen: out, luft: A.flug.ereignis.abheben };
};
async function fahrtSummen(wurzel, strecke, s0, kmh = 100, n = 120, speicher = {}) {
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, auto: 'rt4', speicher: { 'alpineRally.einstellungen': JSON.stringify(speicher) } });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(FAHRT_SUMME, { s0, kmh, n });
  await s.schliessen();
  return r;
}
// HECK unverändert im Skigebiet: Testfahrer bit-gleich, Bilder an festen Stellen und Bildfolgen über Sprünge pixelgleich
async function heckSkigebiet(buchstabe, { stile = ['mittel', 'flott', 'digital'] } = {}) {
  titel(`(${buchstabe}) Kamera HECK unverändert: Skigebiet Testfahrer bit-gleich (alle Autos, ${stile.join('/')}), Bilder und Bildfolgen (Sprünge, Sprungkamera AUS/RUHIG/NORMAL) pixelgleich in allen 3 Etappen`);
  if (!ALT) { melde(false, 'nur mit --alt <ordner 0.11c.1>'); return; }
  const paare = await parallel(AUTOS.flatMap((id) => [() => testfahrerLauf('skigebiet', id, WURZEL, `neu${buchstabe}`, stile), () => testfahrerLauf('skigebiet', id, ALT, 'alt', stile)]), 4);
  const anders = []; let n = 0;
  AUTOS.forEach((id, k) => {
    for (const stil of stile) { n++; const x = paare[2 * k].stile.find((q) => q.stil === stil), y = paare[2 * k + 1].stile.find((q) => q.stil === stil); if (kern(x) !== kern(y)) anders.push(`${id}/${stil}`); }
  });
  melde(anders.length === 0, `skigebiet: ${n - anders.length} von ${n} Läufen bit-gleich${anders.length ? ` – ANDERS: ${anders.join('; ')}` : ''}`);
  const stellen = [80, 700, 1050, 1530, 2030, 2210, 2940, 3200, 3700, 4200];
  const bn = await bildSummen(WURZEL, 'skigebiet', true, stellen), ba = await bildSummen(ALT, 'skigebiet', true, stellen);
  const ab = stellen.filter((_, i) => bn[i] !== ba[i]);
  melde(ab.length === 0, `skigebiet: 3D-Bilder an ${stellen.length} Stellen pixelgleich (Kamera HECK, Gefälle-Kamera)${ab.length ? ` – ANDERS bei ${ab.join(', ')} m` : ''}`);
  const folgen = [['skigebiet', 2600, 'normal'], ['skigebiet', 3530, 'ruhig'], ['skigebiet', 3530, 'aus'], ['alpen', 2100, 'normal'], ['finnland', 1790, 'normal'], ['skigebiet', 1300, 'normal']];
  for (const [strecke, s0, stufe] of folgen) {
    const nn = await fahrtSummen(WURZEL, strecke, s0, 100, 150, { sprungkamera: stufe }), aa = await fahrtSummen(ALT, strecke, s0, 100, 150, { sprungkamera: stufe });
    const gleich = nn.summen.length === aa.summen.length && nn.summen.every((x, i) => x === aa.summen[i]);
    melde(gleich && nn.luft === aa.luft, `${strecke} ab ${s0} m, SPRUNGKAMERA ${stufe.toUpperCase()}: 15 Bilder einer Fahrt (150 Bilder, ${nn.luft} Absprünge) pixelgleich`);
  }
}

// Gamepad nachmachen: window.__pad = Liste gedrückter Knöpfe (navigator.getGamepads liefert ein Pad mit 17 Knöpfen)
const PAD_SKRIPT = () => {
  window.__pad = [];
  navigator.getGamepads = () => [{ connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.__pad.includes(i), value: window.__pad.includes(i) ? 1 : 0 })) }];
};
const HANDY = { hasTouch: true, isMobile: true, deviceScaleFactor: 1 };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
// Bilder zählen (die Seite läuft mit der echten Uhr)
async function bilderWarten(page, n = 3) {
  const z = await page.evaluate(() => window.__alpineRally.lauf ? performance.now() : 0);
  await page.evaluate((n) => new Promise((ok) => { let k = 0; const f = () => { if (++k >= n) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), n);
  return z;
}

// ===================================================================== Teil A: Kamera-Grundlage
if (teil('a')) {
  titel('(a) Kamera durchschalten HECK → VOGEL → HAUBE → HECK: Tastatur C, Gamepad (BACK / SHARE, nachgemacht), Touch-Knopf KAM (emuliert)');
  const ERW = ['vogel', 'haube', 'heck', 'vogel'];
  // Tastatur und Gamepad (Desktop)
  {
    const s = await starteSpiel({ breite: 640, hoehe: 360 });
    await s.page.addInitScript(PAD_SKRIPT);
    await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet`);
    await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
    await s.page.evaluate(() => { window.__alpineRally.start({ countdown: false }); });
    await bilderWarten(s.page, 5);
    const start = await s.page.evaluate(() => window.__alpineRally.kams.modus);
    const tast = [];
    for (let i = 0; i < 4; i++) { await s.page.keyboard.press('KeyC'); await bilderWarten(s.page, 3); tast.push(await s.page.evaluate(() => window.__alpineRally.kams.modus)); }
    const pad = [];
    for (let i = 0; i < 3; i++) {
      await s.page.evaluate(() => { window.__pad = [8]; }); await bilderWarten(s.page, 3);
      await s.page.evaluate(() => { window.__pad = []; }); await bilderWarten(s.page, 3);
      pad.push(await s.page.evaluate(() => window.__alpineRally.kams.modus));
    }
    // gehaltener Knopf schaltet nur einmal
    await s.page.evaluate(() => { window.__pad = [8]; }); await bilderWarten(s.page, 10);
    const gehalten = await s.page.evaluate(() => window.__alpineRally.kams.info.wechsel);
    await bilderWarten(s.page, 10);
    const gehalten2 = await s.page.evaluate(() => window.__alpineRally.kams.info.wechsel);
    await s.page.evaluate(() => { window.__pad = []; });
    // in der Luft umschalten: Sprung bei 2640 m, mitten im Flug C
    const luft = await s.page.evaluate(async () => {
      const A = window.__alpineRally, P = A.physik; A.kams.setze('heck', false);
      const z = A.strecke.sprungZonen[0]; A.setzeAuf(z.kante - 30); P.vx = Math.sin(P.richtung) * 110 / 3.6; P.vz = Math.cos(P.richtung) * 110 / 3.6; A.testEingabe = { gas: 1 };
      for (let i = 0; i < 400 && !A.flug.inLuft; i++) await new Promise((r) => requestAnimationFrame(r));
      const inLuft = A.flug.inLuft; const l0 = A.flug.ereignis.landung;
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyC' }));
      for (let i = 0; i < 400 && A.flug.ereignis.landung === l0; i++) await new Promise((r) => requestAnimationFrame(r));
      for (let i = 0; i < 30; i++) await new Promise((r) => requestAnimationFrame(r));
      A.testEingabe = null;
      const k = A.kamera.position; return { inLuft, modus: A.kams.modus, gelandet: A.flug.ereignis.landung !== l0, ok: [k.x, k.y, k.z].every(Number.isFinite), zustand: A.rennen.zustand };
    });
    // Pause: C wechselt nicht
    const pause = await s.page.evaluate(async () => {
      const A = window.__alpineRally; A.pausieren(); const m0 = A.kams.modus;
      for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyC' }));
      for (let i = 0; i < 5; i++) await new Promise((r) => requestAnimationFrame(r));
      const m1 = A.kams.modus; A.weiter(); return { m0, m1 };
    });
    await s.schliessen();
    melde(start === 'heck', `Rennen beginnt mit HECK (Standard): ${start}`);
    melde(JSON.stringify(tast) === JSON.stringify(ERW), `Taste C viermal: ${tast.join(' → ')}`);
    melde(JSON.stringify(pad) === JSON.stringify(['haube', 'heck', 'vogel']), `Gamepad-Knopf 8 (BACK / SHARE) dreimal: ${pad.join(' → ')}`);
    melde(gehalten2 === gehalten, `Gamepad-Knopf gehalten: schaltet nur einmal (${gehalten} = ${gehalten2} Wechsel)`);
    melde(luft.inLuft && luft.modus === 'vogel' && luft.gelandet && luft.ok, `Umschalten in der Luft (Sprung 2640 m): ${luft.inLuft ? 'in der Luft' : 'NICHT in der Luft'}, jetzt ${luft.modus}, gelandet ${luft.gelandet}, Kamera gültig ${luft.ok}`);
    melde(pause.m0 === pause.m1, `Pause: C wechselt nicht (${pause.m0} → ${pause.m1})`);
  }
  // Touch (Handy quer und hoch, normal und gespiegelt)
  for (const [W, H, layout] of [[874, 402, 'normal'], [402, 874, 'normal'], [874, 402, 'gespiegelt'], [402, 874, 'gespiegelt']]) {
    const s = await starteSpiel({ breite: W, hoehe: H, geraet: HANDY });
    await s.page.addInitScript((l) => { localStorage.clear(); localStorage.setItem('alpineRally.einstellungen', JSON.stringify({ touchLayout: l })); }, layout);
    await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=alpen`);
    await s.page.waitForFunction(() => window.__alpineRally && window.__alpineRally.touch, null, { timeout: 120000 });
    await s.page.evaluate(() => { window.__alpineRally.szene.visible = false; window.__alpineRally.start({ countdown: false }); });
    await bilderWarten(s.page, 5);
    const cdp = await s.page.context().newCDPSession(s.page);
    const folge = [];
    for (let i = 0; i < 3; i++) {
      const r = await s.page.evaluate(() => window.__alpineRally.touch.layoutJetzt.el.kamera.v);
      const p = { x: r.x + r.b / 2, y: r.y + r.h / 2, id: 7 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }); await warte(60);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [p] }); await bilderWarten(s.page, 3);
      folge.push(await s.page.evaluate(() => window.__alpineRally.kams.modus));
    }
    await s.schliessen();
    melde(JSON.stringify(folge) === JSON.stringify(['vogel', 'haube', 'heck']), `Touch ${W}x${H} ${layout}: KAM dreimal angetippt: ${folge.join(' → ')}`);
  }
}

if (teil('b')) {
  titel('(b) Einblendung des Kamera-Namens ca. 1 s (de + en, Grossbuchstaben), bei HUD aus keine');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen');
  const r = await s.page.evaluate(async () => {
    const A = window.__alpineRally, out = { de: [], en: [] };
    A.start({ countdown: false });
    const { setzeSprache } = await import('/js/texte.js');
    for (const sp of ['de', 'en']) {
      setzeSprache(sp);
      for (let i = 0; i < 3; i++) { A.kameraWechseln(); out[sp].push(A.hudMeldung()); }
    }
    setzeSprache('de');
    // Dauer: Meldung nach 0.9 s noch da, nach 1.2 s weg
    A.kameraWechseln(); const t0 = A.rennen.uhr;
    const dauer = A.rennen.meldung.bis - t0;
    // HUD aus: keine Einblendung
    A.rennen.meldung = null; A.hudUmschalten(); A.kameraWechseln(); const ausText = A.hudMeldung(); A.hudUmschalten();
    return { ...out, dauer, ausText };
  });
  await s.schliessen();
  const gross = (l) => l.every((x) => x && x === x.toUpperCase());
  melde(JSON.stringify(r.de) === JSON.stringify(['VOGELPERSPEKTIVE', 'MOTORHAUBE', 'HECK']) && gross(r.de), `Deutsch: ${r.de.join(' / ')}`);
  melde(JSON.stringify(r.en) === JSON.stringify(["BIRD'S EYE", 'HOOD', 'CHASE']) && gross(r.en), `Englisch: ${r.en.join(' / ')}`);
  melde(Math.abs(r.dauer - 1) < 0.01, `Einblendung ${r.dauer.toFixed(2)} s`);
  melde(r.ausText === '', `HUD aus: keine Einblendung ('${r.ausText}')`);
  // Pixelschrift kennt alle Zeichen (auch den Apostroph)
  const p = fs.readFileSync(path.join(WURZEL, 'js/pixel.js'), 'utf8');
  const fehlt = [...new Set([..."VOGELPERSPEKTIVEMOTORHAUBEHECKBIRD'S EYEHOODCHASEKAMCAM"])].filter((z) => z !== ' ' && !p.includes(`'${z}': [`) && !p.includes(`"${z}": [`));
  melde(fehlt.length === 0, `Pixelschrift hat alle Zeichen${fehlt.length ? ` – FEHLT: ${fehlt.join('')}` : ''}`);
}

if (teil('c')) {
  titel('(c) STANDARD-KAMERA: gespeichert, neues Rennen und Neustart beginnen damit, Standard HECK, in der Pause gewählt gilt sofort');
  for (const k of ['vogel', 'haube', 'heck']) {
    const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen', { speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera: k }) } });
    const r = await s.page.evaluate(() => {
      const A = window.__alpineRally; A.start({ countdown: false }); const m0 = A.kams.modus;
      A.kameraWechseln(); A.neustart(); const m1 = A.kams.modus;
      return { m0, m1 };
    });
    await s.schliessen();
    melde(r.m0 === k && r.m1 === k, `gespeichert ${k}: Start ${r.m0}, nach Wechsel und Neustart ${r.m1}`);
  }
  const s = await oeffne(WURZEL, '?ton=aus&strecke=alpen', { speicher: { 'alpineRally.einstellungen': JSON.stringify({}) } });
  const r = await s.page.evaluate(async () => {
    const A = window.__alpineRally; const std = A.einstellungen.kamera;
    // im Menü wählen: gespeichert, Rennen beginnt damit
    const { setze } = await import('/js/einstellungen.js');
    setze('kamera', 'haube');
    const gespeichert = JSON.parse(localStorage.getItem('alpineRally.einstellungen')).kamera;
    A.start({ countdown: false }); const m0 = A.kams.modus;
    A.pausieren(); setze('kamera', 'vogel'); const mPause = A.kams.modus; A.weiter();
    // Einstellungen-Seite hat den Eintrag (de + en)
    const eintrag = A.seiten.einstellungen.eintraege.find((e) => e.text === 'einst.kamera');
    const opt = eintrag ? eintrag.optionen().map((o) => o.wert).join('/') : '';
    setze('kamera', 'heck');
    return { std, gespeichert, m0, mPause, opt };
  });
  await s.schliessen();
  melde(r.std === 'heck', `Standard ohne Speicher: ${r.std}`);
  melde(r.gespeichert === 'haube' && r.m0 === 'haube', `im Menü HAUBE gewählt: gespeichert ${r.gespeichert}, Rennen beginnt mit ${r.m0}`);
  melde(r.mPause === 'vogel', `in der Pause VOGEL gewählt: gilt sofort (${r.mPause})`);
  melde(r.opt === 'heck/vogel/haube', `Eintrag STANDARD-KAMERA in den Einstellungen: ${r.opt}`);
  // unbekannter Wert im Speicher: HECK
  const u = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen', { speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera: 'drohne', kameraKnopf: 3 }) } });
  const w = await u.page.evaluate(() => ({ k: window.__alpineRally.einstellungen.kamera, p: window.__alpineRally.einstellungen.kameraKnopf }));
  await u.schliessen();
  melde(w.k === 'heck' && w.p === 8, `kaputter Speicher (kamera 'drohne', Knopf 3 = Y): ${w.k}, Knopf ${w.p}`);
}

if (teil('d')) {
  titel('(d) STEUERUNG: Legende vollständig (Tastatur | Gamepad, Touch), de + en');
  const s = await oeffne(WURZEL, '?ton=aus&strecke=alpen');
  const r = await s.page.evaluate(async () => {
    const A = window.__alpineRally, { setzeSprache, t } = await import('/js/texte.js'), out = {};
    for (const sp of ['de', 'en']) {
      setzeSprache(sp);
      const z = A.seiten.steuerung.eintraege.filter((e) => e.inhalt).map((e) => e.inhalt()).filter((x) => x);
      out[sp] = z;
    }
    setzeSprache('de');
    const aktionen = Object.keys(A.einstellungen.tasten);
    return { ...out, aktionen };
  });
  await s.schliessen();
  const zeileDe = r.de.find((z) => z.startsWith('KAMERA WECHSELN')), zeileEn = r.en.find((z) => z.startsWith('SWITCH CAMERA'));
  melde(zeileDe === 'KAMERA WECHSELN | C | BACK / SHARE', `Tastatur/Gamepad-Zeile de: ${zeileDe}`);
  melde(zeileEn === 'SWITCH CAMERA | C | BACK / SHARE', `Tastatur/Gamepad-Zeile en: ${zeileEn}`);
  melde(r.de.includes('KAM | KAMERA WECHSELN') && r.en.includes('CAM | SWITCH CAMERA'), `Touch-Zeile: KAM | KAMERA WECHSELN / CAM | SWITCH CAMERA`);
  // Zähltest: jede belegbare Aktion hat eine Zeile (links/rechts zusammen beim Stick), Touch 9 Zeilen
  const fehlt = r.aktionen.filter((a) => !r.de.some((z) => z.split(' | ')[1] && z.includes(' | ')));
  const tast = r.de.filter((z) => z.split(' | ').length === 3).length, touch = r.de.filter((z) => z.split(' | ').length === 2).length;
  melde(tast === 11 && touch === 9 && fehlt.length === 0, `Zeilen: Tastatur/Gamepad ${tast} (soll 11 = 9 belegbare Aktionen + Pause + F3), Touch ${touch} (soll 9), Aktionen ${r.aktionen.join(',')}`);
}

if (teil('e')) {
  titel('(e) belegbar ohne Konflikt: Taste (TASTEN BELEGEN), Gamepad-Knopf (Auswahl nur freier Knöpfe), Touch-Knopf im Layout');
  const s = await starteSpiel({ breite: 640, hoehe: 360 });
  await s.page.addInitScript(PAD_SKRIPT);
  await s.page.addInitScript(() => { localStorage.clear(); });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=alpen`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
  const r = await s.page.evaluate(async () => {
    const A = window.__alpineRally, E = await import('/js/einstellungen.js'), C = A.CONFIG;
    const alle = Object.values(A.einstellungen.tasten).flat().filter((x) => x);
    const doppelt = alle.length !== new Set(alle).size;
    const belegt = E.belegeTaste('kamera', 0, 'KeyR'); // R ist "zurück"
    const nachR = [...A.einstellungen.tasten.kamera], rNach = [...A.einstellungen.tasten.zurueck];
    E.tastenStandard();
    const v = E.belegeTaste('kamera', 0, 'KeyV');
    A.start({ countdown: false });
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyV' }));
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    const mV = A.kams.modus;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyC' }));
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    const mC = A.kams.modus;
    E.tastenStandard();
    // Gamepad: Knopf 2 (X) wählen, dann schaltet X und BACK nicht mehr
    E.setze('kameraKnopf', 2);
    window.__pad = [8]; for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); window.__pad = []; for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    const m8 = A.kams.modus;
    window.__pad = [2]; for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); window.__pad = []; for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    const m2 = A.kams.modus;
    const gespeichert = JSON.parse(localStorage.getItem('alpineRally.einstellungen')).kameraKnopf;
    E.setze('kameraKnopf', 8);
    const G = C.menue.gamepad, fest = [G.gas, G.bremse, G.handbremse, G.zurueck, G.pause];
    const eintrag = A.seiten.tasten.eintraege.find((e) => e.text === 'tasten.kameraKnopf');
    return { doppelt, belegt: belegt.art, nachR, rNach, v: v.art, mV, mC, m8, m2, gespeichert, knoepfe: C.menue.gamepad.kameraKnoepfe, fest, eintrag: !!eintrag, tasteZeile: A.seiten.tasten.eintraege.some((e) => e.typ === 'taste' && e.aktion === 'kamera') };
  });
  await s.schliessen();
  melde(!r.doppelt, 'Standard-Belegung: keine Taste doppelt (C ist neu und war frei)');
  melde(r.tasteZeile && r.eintrag, 'TASTEN BELEGEN: Zeile KAMERA WECHSELN (Taste 1/2) und Auswahl KAMERA (GAMEPAD)');
  melde(r.belegt === 'belegt' || r.belegt === 'getauscht', `C auf R legen: ${r.belegt} (R bleibt eindeutig: kamera ${r.nachR.join('/')}, zurück ${r.rNach.join('/')})`);
  melde(r.v === 'gesetzt' && r.mV === 'vogel' && r.mC === 'vogel', `auf V gelegt: V schaltet (${r.mV}), C dann nicht mehr (${r.mC})`);
  melde(r.m8 === 'vogel' && r.m2 === 'haube' && r.gespeichert === 2, `Gamepad auf X gelegt: BACK schaltet nicht (${r.m8}), X schaltet (${r.m2}), gespeichert ${r.gespeichert}`);
  melde(r.knoepfe.every((k) => !r.fest.includes(k)), `wählbare Knöpfe ${r.knoepfe.join(',')} – keiner ist im Rennen belegt (${r.fest.join(',')})`);
  // Touch-Layout: KAM überlappt nichts, liegt nicht im Bild, Mindestgrösse; alle anderen Knöpfe und das Bild wie 0.11c.1
  const groessen = [[874, 402], [844, 390], [667, 375], [932, 430], [1024, 768], [402, 874], [390, 844], [360, 780], [375, 667], [768, 1024], [740, 360], [568, 320], [320, 568]];
  const q = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen');
  const ql = ALT ? await oeffne(ALT, '?menue=aus&ton=aus&strecke=alpen') : null;
  const rechne = (gs) => (async (gs) => {
    const L = await import('/js/touchlayout.js'), out = [];
    for (const [W, H] of gs) for (const faktor of [0.85, 1, 1.2]) for (const gespiegelt of [false, true]) out.push({ W, H, faktor, gespiegelt, lay: L.berechneLayout(W, H, { o: 0, r: 0, u: 0, l: 0 }, { faktor, gespiegelt }) });
    return out;
  })(gs);
  const neu = await q.page.evaluate(rechne, groessen), alt = ql ? await ql.page.evaluate(rechne, groessen) : null;
  await q.schliessen(); if (ql) await ql.schliessen();
  const schnitt = (a, b) => a.x < b.x + b.b && b.x < a.x + a.b && a.y < b.y + b.h && b.y < a.y + a.h;
  const probleme = [], verschoben = [];
  let minB = 1e9, minH = 1e9;
  neu.forEach((f, i) => {
    const k = f.lay.el.kamera, name = `${f.W}x${f.H} f${f.faktor}${f.gespiegelt ? ' gesp.' : ''}`;
    minB = Math.min(minB, k.b); minH = Math.min(minH, k.h);
    for (const [n, e] of Object.entries(f.lay.el)) if (n !== 'kamera' && schnitt(k, e)) probleme.push(`${name}: KAM über ${n}`);
    if (schnitt(k, f.lay.bild)) probleme.push(`${name}: KAM im Bild`);
    if (k.x < 0 || k.y < 0 || k.x + k.b > f.W || k.y + k.h > f.H) probleme.push(`${name}: KAM ausserhalb`);
    if (f.lay.flaeche && !(k.y >= f.lay.flaeche.y)) probleme.push(`${name}: KAM nicht in der Steuerfläche`);
    if (alt) {
      const a = alt[i].lay, n2 = { ...f.lay, el: { ...f.lay.el } }; delete n2.el.kamera;
      if (JSON.stringify(a) !== JSON.stringify(n2)) verschoben.push(name);
    }
  });
  melde(probleme.length === 0, `KAM-Knopf in ${neu.length} Layouts (13 Fenster × 3 Knopfgrössen × normal/gespiegelt): überlappt nichts, nicht im Bild, im Fenster${probleme.length ? ` – ${probleme.slice(0, 6).join('; ')}` : ''}`);
  melde(minB >= 36 && minH >= 36, `Trefferfläche KAM mindestens ${minB.toFixed(0)} x ${minH.toFixed(0)} px (Mindestmass der kleinen Knöpfe: 36)`);
  if (alt) melde(verschoben.length === 0, `alle anderen Knöpfe, Bild und Steuerfläche genau wie 0.11c.1 (${neu.length} Layouts)${verschoben.length ? ` – ANDERS: ${verschoben.slice(0, 6).join(', ')}` : ''}`);
  else melde(false, 'Vergleich mit 0.11c.1 nur mit --alt');
}

if (teil('f')) {
  await heckSkigebiet('f');
  await unveraendert('f2');
}

// ===================================================================== Ende
console.log('\nZusammenfassung:');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `\n${fehler} Prüfung(en) rot` : '\nalles grün');
process.exit(fehler ? 1 : 0);
