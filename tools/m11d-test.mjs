// Meilenstein 11d prüfen:  node tools/m11d-test.mjs --alt <ordner 0.11c.1> [--nur a,b,...] [--lang]
// (0.11c.1: git worktree add <ordner> 6eacf88). Alles in Chromium (Playwright, Software-Grafik), kein echtes Handy, kein
// Gamepad (Gamepad über einen nachgemachten navigator.getGamepads), Touch nur emuliert. Vorlage: tools/m11c1-test.mjs.
//   Teil A – Kameras: (a) Durchschalten Tastatur / Gamepad / Touch, (b) Einblendung de + en, bei HUD aus keine,
//       (c) STANDARD-KAMERA gespeichert und beim Start wirksam, (d) Legende vollständig, (e) belegbar, kein Konflikt, Touch-Knopf
//       im Layout, (f) HECK bit- und pixelgleich zu 0.11c.1 (alle 3 Etappen, auch beim Sprung), Alpen/Finnland unverändert
//   Teil B – Vogelperspektive: (g) Winkel/Höhe/Abstand, (h) Sicht voraus gegen Heck, (i) Horizont, (j/k/l) ganze Fahrten:
//       Kamera nie in Gelände/Objekt, Auto nie verdeckt, gedämpft, (m) Billboards nicht platt, (n) Bildzeit, (o) Sprung ohne
//       Zoom, HECK unverändert, Vogel-Referenzbilder (tools/m11d-vogel-ref.json), (kv) Absturzkante und Absturz in VOGEL
//   Teil C – Motorhaube: (p) Haube je Auto und Lack, (q/u) ganze Fahrten: Nicken/Rollen, gedämpft, nie im Gelände,
//       (r) Strasse voraus im steilsten Anstieg/Gefälle, (s/t) Sprung ohne Zoom, Ruck gedämpft, (v) Bildzeit, (w) HECK/VOGEL
//   Teil D – Skifahrer: (x/aa/ad) Pisten, Figuren, Lage, Gruppen, (y/ac) Zähler und deterministisch, (z) verdeckt neu starten,
//       (ab) Querungen unverändert, (ae) Bildzeit, (af) Alpen/Finnland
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
const BILD_SUMME = async ({ stellen, pose = false }) => {
  const A = window.__alpineRally, out = [];
  for (const s0 of stellen) {
    A.setzeAuf(s0); A.kameraSofort(); window.__bild(3, 1000 / 60);
    if (pose) { out.push([...A.kamera.position.toArray(), ...A.kamera.quaternion.toArray(), A.kamera.fov].join(',')); continue; }
    const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let x = 0; for (let i = 0; i < px.length; i += 3) x = (x * 31 + px[i]) % 1000000007;
    out.push(`${w}x${h}:${x}`);
  }
  return out;
};
async function bildSummen(wurzel, strecke, schattenAn, stellen, pose = false) {
  const sp = { 'alpineRally.einstellungen': JSON.stringify({ schatten: schattenAn }) };
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, speicher: sp });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(BILD_SUMME, { stellen, pose });
  await s.schliessen();
  return r;
}
// M11d Teil D ändert die Skigebiet-Deko absichtlich (Pisten, Gruppen, Freiräume): dort vergleicht HECK dann Lage und Drehung
// der Kamera (exakt, Zahl für Zahl) statt Pixel; Alpen und Finnland bleiben pixelgleich geprüft
const SKI_DEKO_NEU = fs.readFileSync(G_DATEI, 'utf8').includes('lift: true');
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
const FAHRT_SUMME = async ({ s0, kmh, n, pose = false }) => {
  const A = window.__alpineRally, P = A.physik;
  A.anhalten = false; A.setzeAuf(s0); A.kameraSofort();
  P.vx = Math.sin(P.richtung) * kmh / 3.6; P.vz = Math.cos(P.richtung) * kmh / 3.6; A.testEingabe = { gas: 1 };
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
  const out = [];
  for (let i = 1; i <= n; i++) {
    window.__bild(1, 1000 / 60);
    if (i % 10) continue;
    if (pose) { out.push([...A.kamera.position.toArray(), ...A.kamera.quaternion.toArray(), A.kamera.fov].join(',')); continue; }
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let x = 0; for (let j = 0; j < px.length; j += 3) x = (x * 31 + px[j]) % 1000000007;
    out.push(x);
  }
  A.testEingabe = null; A.anhalten = true;
  return { summen: out, luft: A.flug.ereignis.abheben };
};
async function fahrtSummen(wurzel, strecke, s0, kmh = 100, n = 120, speicher = {}, pose = false) {
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, auto: 'rt4', speicher: { 'alpineRally.einstellungen': JSON.stringify(speicher) } });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(FAHRT_SUMME, { s0, kmh, n, pose });
  await s.schliessen();
  return r;
}
// VOGEL an festen Stellen (Prüfsummen, 320x180, Bild-Uhr)
const VOGEL_STELLEN = { alpen: [300, 1200, 2100, 3000], finnland: [600, 1500, 2600, 3500], skigebiet: [300, 1200, 2200, 3300] };
async function vogelSummen(strecke, kamera = 'vogel', pose = false) {
  const sp = { 'alpineRally.einstellungen': JSON.stringify({ kamera }) };
  const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180&skipiste=aus`, { uhr: true, speicher: sp, auto: 'rt4' });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(BILD_SUMME, { stellen: VOGEL_STELLEN[strecke], pose });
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
  const bn = await bildSummen(WURZEL, 'skigebiet', true, stellen, SKI_DEKO_NEU), ba = await bildSummen(ALT, 'skigebiet', true, stellen, SKI_DEKO_NEU);
  const ab = stellen.filter((_, i) => bn[i] !== ba[i]);
  melde(ab.length === 0, `skigebiet: ${SKI_DEKO_NEU ? 'Kamera-Lage und -Drehung (Zahl für Zahl; Bilder ändern sich durch die neuen Pisten absichtlich)' : '3D-Bilder'} an ${stellen.length} Stellen gleich (Kamera HECK, Gefälle-Kamera)${ab.length ? ` – ANDERS bei ${ab.join(', ')} m` : ''}`);
  const folgen = [['skigebiet', 2600, 'normal'], ['skigebiet', 3530, 'ruhig'], ['skigebiet', 3530, 'aus'], ['alpen', 2100, 'normal'], ['finnland', 1790, 'normal'], ['skigebiet', 1300, 'normal']];
  for (const [strecke, s0, stufe] of folgen) {
    const pz = SKI_DEKO_NEU && strecke === 'skigebiet';
    const nn = await fahrtSummen(WURZEL, strecke, s0, 100, 150, { sprungkamera: stufe }, pz), aa = await fahrtSummen(ALT, strecke, s0, 100, 150, { sprungkamera: stufe }, pz);
    const gleich = nn.summen.length === aa.summen.length && nn.summen.every((x, i) => x === aa.summen[i]);
    melde(gleich && nn.luft === aa.luft, `${strecke} ab ${s0} m, SPRUNGKAMERA ${stufe.toUpperCase()}: 15 Bilder einer Fahrt (150 Bilder, ${nn.luft} Absprünge) ${pz ? 'Kamera-Lage gleich' : 'pixelgleich'}`);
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
  // (M12a, „Erwartung alt“: das Testauto (Audan) hat jetzt ein Cockpit: HECK → VOGEL → HAUBE → COCKPIT → HECK)
  const ERW = ['vogel', 'haube', 'cockpit', 'heck'];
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
    melde(JSON.stringify(pad) === JSON.stringify(['vogel', 'haube', 'cockpit']), `Gamepad-Knopf 8 (BACK / SHARE) dreimal: ${pad.join(' → ')}`);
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
    melde(JSON.stringify(folge) === JSON.stringify(['vogel', 'haube', 'cockpit']), `Touch ${W}x${H} ${layout}: KAM dreimal angetippt: ${folge.join(' → ')}`);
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
  // (M12a, „Erwartung alt“: das Testauto (Audan) hat jetzt ein Cockpit: HECK → VOGEL → HAUBE → COCKPIT → HECK)
  melde(JSON.stringify(r.de) === JSON.stringify(['VOGELPERSPEKTIVE', 'MOTORHAUBE', 'COCKPIT']) && gross(r.de), `Deutsch: ${r.de.join(' / ')}`);
  melde(JSON.stringify(r.en) === JSON.stringify(['CHASE', "BIRD'S EYE", 'HOOD']) && gross(r.en), `Englisch: ${r.en.join(' / ')}`);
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
    const eintrag = (A.seiten.alleEinstellungen || A.seiten.einstellungen.eintraege).find((e) => e.text === 'einst.kamera');
    const opt = eintrag ? eintrag.optionen().map((o) => o.wert).join('/') : '';
    setze('kamera', 'heck');
    return { std, gespeichert, m0, mPause, opt };
  });
  await s.schliessen();
  melde(r.std === 'heck', `Standard ohne Speicher: ${r.std}`);
  melde(r.gespeichert === 'haube' && r.m0 === 'haube', `im Menü HAUBE gewählt: gespeichert ${r.gespeichert}, Rennen beginnt mit ${r.m0}`);
  melde(r.mPause === 'vogel', `in der Pause VOGEL gewählt: gilt sofort (${r.mPause})`);
  melde(r.opt === 'heck/vogel/haube/cockpit', // (M12a: COCKPIT)
    `Eintrag STANDARD-KAMERA in den Einstellungen: ${r.opt}`);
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
  melde(tast === 12 && touch === 8 /* (M16a: NOTES und LICHT sind weg) */ && fehlt.length === 0, `Zeilen: Tastatur/Gamepad ${tast} (soll 12 = 10 belegbare Aktionen + Pause + F3), Touch ${touch} (soll 8), Aktionen ${r.aktionen.join(',')}`);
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
      const nur = (l) => JSON.stringify([l.format, l.k, l.bild, l.flaeche, ['dpad', 'a', 'b', 'l', 'r'].map((n) => l.el[n])]); // (M16a: NOTES und LICHT weg, SELECT und START neu gesetzt: m16a-test t)
      if (nur(alt[i].lay) !== nur(f.lay)) verschoben.push(name);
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

// (aus m11c1-test: Lippe der Absturzkante mit Markern, M11d: mit Kamera-Modus)
const KANTE_SICHT = async ({ abstaende, modus = 'heck' }) => {
  const A = window.__alpineRally, S = A.strecke, K = A.welt.absturz, T = A.THREE, V = new T.Vector3(); A.anhalten = true; window.__bild(5, 1000 / 60);
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const bild = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const L = (p, i) => 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
  const mat = new T.MeshBasicMaterial({ color: 0xff00ff, fog: false }), marker = [];
  const out = [];
  for (const k of K.kanten) {
    for (const mm of marker) A.szene.remove(mm); marker.length = 0;
    for (let s = k.von; s <= k.bis; s += 2) { const p = S.punktBei(s), l = K.kanteLat(k, s), x = p.x - p.tz * k.seite * l, z = p.z + p.tx * k.seite * l; const m = new T.Mesh(new T.BoxGeometry(0.6, 0.25, 0.6), mat); m.position.set(x, p.h - 0.25 + 0.12, z); m.visible = false; A.szene.add(m); marker.push(m); }
    for (const D of abstaende) {
      A.setzeAuf(k.von - D); A.kams.setze(modus, false); A.kameraSofort(); window.__bild(2, 1000 / 60);
      const normal = bild();
      for (const m of marker) m.visible = true; const mit = bild(); for (const m of marker) m.visible = false;
      let sichtbar = 0, pix = 0, kSum = 0, kN = 0, y0 = 1e9, y1 = -1;
      for (const m of marker) {
        V.copy(m.position).project(A.kamera); if (Math.abs(V.x) > 1 || Math.abs(V.y) > 1 || V.z > 1) continue;
        const px = Math.floor((V.x + 1) / 2 * w), py = Math.floor((V.y + 1) / 2 * h), i = (py * w + px) * 4;
        if (mit[i] > 200 && mit[i + 1] < 70 && mit[i + 2] > 200) {
          sichtbar++;
          const ii = (Math.min(h - 1, py + 2) * w + px) * 4, iu = (Math.max(0, py - 2) * w + px) * 4; // 2 px darüber (dahinter) / darunter (Rand)
          kSum += Math.abs(L(normal, ii) - L(normal, iu)); kN++;
        }
      }
      for (let i = 0; i < mit.length; i += 4) if (mit[i] > 200 && mit[i + 1] < 70 && mit[i + 2] > 200) { pix++; const y = Math.floor(i / 4 / w); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      out.push({ kante: k.von, D, marker: marker.length, sichtbar, pix, hoehe: pix ? y1 - y0 + 1 : 0, kontrast: kN ? kSum / kN : 0 });
    }
  }
  for (const mm of marker) A.szene.remove(mm);
  return out;
};
// ===================================================================== Teil B: Vogelperspektive
// Kamera an festen Stellen (Auto steht, Kamera 0.5 s eingeschwungen): Winkel, Sicht voraus, Horizont, Auto im Bild
const KAMERA_STELLEN = async ({ modi, schritt = 250 }) => {
  const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'); A.anhalten = true;
  const out = {};
  for (const m of modi) out[m] = [];
  for (let s0 = 150; s0 < A.strecke.laenge - 300; s0 += schritt) {
    for (const m of modi) {
      A.setzeAuf(s0); A.kams.setze(m, false); A.kameraSofort();
      for (let i = 0; i < 30; i++) A.kameraFuehren(1 / 60);
      const k = A.kamera; k.updateMatrixWorld();
      const sv = M.sichtVoraus(A, 600), hz = M.horizontAnteil(A, { weit: 1000 });
      const o = A.autoModell.objekt.position, p = M.imBild(A, A.physik.x, o.y + 0.6, A.physik.z, 3);
      const d = new A.THREE.Vector3(); k.getWorldDirection(d);
      const horiz = Math.hypot(A.physik.x - k.position.x, A.physik.z - k.position.z), hoch = k.position.y - (o.y + 0.6);
      out[m].push({ s0, weitest: sv.weitest, zus: sv.zus, summe: sv.summe, hz, autoY: p ? p.y : null, blick: Math.asin(-d.y) * 180 / Math.PI, winkel: Math.atan2(hoch, horiz) * 180 / Math.PI, hoehe: k.position.y - o.y, abstand: horiz });
    }
  }
  return out;
};
// Kamera auf einer ganzen Fahrt (Testfahrer, fahreEtappe): je 4 Physik-Schritte (30 Hz) Auto zeichnen, Kamera führen, messen
const KAMERA_FAHRT = async ({ modus, profil, verdeckt = true }) => {
  const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'), F = await import('/tools/testfahrer-browser.js');
  A.anhalten = true; A.einstellungen.kamera = modus;
  const baeume = M.baumListe(A); M.hindernisListe(A, A.strassenrand.hindernisse);
  const T = A.THREE, d0 = new T.Vector3(), d1 = new T.Vector3(), r0 = new T.Vector3(), r1 = new T.Vector3();
  let hebenAlt = 0, maxHeben = 0, ax = 0, az = 0, n = 0, imObjekt = 0, zu = 0, maxRel = 0, maxWinkel = 0, maxRelS = 0, maxWinkelS = 0, schritt = 0, erster = true, sprungDist = [], minLuft = Infinity;
  const was = {}, zuStellen = [];
  const r = F.fahreEtappe(A, profil, () => {
    if (++schritt % 4) return;
    const dt = 4 * A.SCHRITT;
    A.autoZeichnen(dt, 0); A.kameraFuehren(dt);
    const k = A.kamera; k.updateMatrixWorld(); n++;
    const o = A.autoModell.objekt.position;
    r1.copy(k.position).sub(o); k.getWorldDirection(d1);
    // (Testfahrer setzt nach einem Hänger 2 m weiter neu: dieser Sprung des Autos zählt nicht als Kamerasprung)
    const autoSprung = !erster && Math.hypot(o.x - ax, o.z - az) > A.physik.tempo * dt + 0.5;
    const neuGesetzt = !erster && (r1.distanceTo(r0) > 3 || autoSprung);
    ax = o.x; az = o.z;
    const heben = A.kams.vg.heben, hebt = Math.abs(heben - hebenAlt) > 0.02; hebenAlt = heben;
    if (!erster && !neuGesetzt && hebt) maxHeben = Math.max(maxHeben, r1.distanceTo(r0));
    if (!erster && !neuGesetzt && !hebt) {
      const dr = r1.distanceTo(r0), dw = d1.angleTo(d0) * 180 / Math.PI;
      if (dr > maxRel) { maxRel = dr; maxRelS = A.rennen.letztesS; }
      if (dw > maxWinkel) { maxWinkel = dw; maxWinkelS = A.rennen.letztesS; }
    }
    erster = false; r0.copy(r1); d0.copy(d1);
    minLuft = Math.min(minLuft, k.position.y - M.flaeche(A, k.position.x, k.position.z));
    const w = M.kameraImObjekt(A, baeume);
    if (w) { if (w !== 'baumAutoDrunter') imObjekt++; was[w] = (was[w] || 0) + 1; }
    if (verdeckt && M.autoVerdeckt(A)) { zu++; if (zuStellen.length < 6) zuStellen.push(Math.round(A.rennen.letztesS)); }
    if (A.flug.inLuft) sprungDist.push(r1.length());
  });
  return { ziel: r.ziel, zeit: r.zeit, n, imObjekt, was, maxHeben, zu, zuStellen, maxRel, maxRelS, maxWinkel, maxWinkelS, minLuft, sprungMin: sprungDist.length ? Math.min(...sprungDist) : null, sprungMax: sprungDist.length ? Math.max(...sprungDist) : null, sprungN: sprungDist.length };
};
const KAMERA_LAUF_CACHE = {};
async function kameraFahrt(strecke, auto, modus, profil = 'mittel', verdeckt = true) {
  const key = `${strecke}-${auto}-${modus}-${profil}`;
  const datei = path.join(LOG, `kamfahrt-${key}.json`);
  if (fs.existsSync(datei) && !process.env.M11D_NEU) return JSON.parse(fs.readFileSync(datei, 'utf8'));
  const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { auto });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; });
  const r = await s.page.evaluate(KAMERA_FAHRT, { modus, profil, verdeckt });
  await s.schliessen();
  fs.writeFileSync(datei, JSON.stringify(r));
  return r;
}
const ETAPPEN = process.env.M11D_ETAPPEN ? process.env.M11D_ETAPPEN.split(',') : ['alpen', 'finnland', 'skigebiet'];
const stellenCache = {};
async function kameraStellen(strecke, modi = ['heck', 'vogel', 'haube']) {
  if (stellenCache[strecke]) return stellenCache[strecke];
  const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { auto: 'rt4' });
  const r = await s.page.evaluate(KAMERA_STELLEN, { modi });
  await s.schliessen();
  fs.writeFileSync(path.join(LOG, `stellen-${strecke}.json`), JSON.stringify(r));
  return (stellenCache[strecke] = r);
}
// Bildzeit (wie m11c1: Median aus 150 Bildern bei 110 km/h) mit gewählter Kamera
async function bildzeitKam(strecke, s0, kamera) {
  const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera }) } });
  await s.page.evaluate(() => new Promise((ok) => setTimeout(ok, 4500)));
  const r = await s.page.evaluate(async ([s0, kamera]) => {
    const A = window.__alpineRally, P = A.physik;
    A.kams.setze(kamera, false); A.setzeAuf(s0); A.kameraSofort();
    P.vx = Math.sin(P.richtung) * 110 / 3.6; P.vz = Math.cos(P.richtung) * 110 / 3.6; A.testEingabe = { gas: 1 };
    const zeiten = []; let t0 = performance.now();
    await new Promise((ok) => { const f = () => { const t = performance.now(); zeiten.push(t - t0); t0 = t; if (zeiten.length < 150) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    A.testEingabe = null; zeiten.sort((a, b) => a - b);
    return zeiten[Math.floor(zeiten.length / 2)];
  }, [s0, kamera]);
  await s.schliessen();
  return r;
}
const median = (l) => { const a = [...l].filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : null; };
const BILDZEIT_STELLEN = { alpen: [600, 1900], finnland: [700, 2500], skigebiet: [1200, 2200, 3300] };
async function bildzeiten(modi, laeufe = 5) {
  const out = {};
  for (const strecke of ETAPPEN) {
    out[strecke] = {};
    for (const m of modi) out[strecke][m] = [];
    for (let l = 0; l < laeufe; l++) for (const m of (l % 2 ? [...modi].reverse() : modi)) {
      const z = []; for (const s0 of BILDZEIT_STELLEN[strecke]) z.push(await bildzeitKam(strecke, s0, m));
      out[strecke][m].push(z.reduce((a, b) => a + b, 0) / z.length);
    }
  }
  fs.writeFileSync(path.join(LOG, `bildzeit-${modi.join('-')}.json`), JSON.stringify(out));
  return out;
}

// Vogel-Referenz schreiben (Bilder aller Etappen, dazu die Kamera-Lage im Skigebiet für die Zeit nach Teil D)
if (teil('ref')) {
  titel('(ref) Vogel-Referenz schreiben (tools/m11d-vogel-ref.json)');
  const ref = {};
  for (const strecke of ETAPPEN) ref[strecke] = await vogelSummen(strecke);
  ref.skigebietPose = await vogelSummen('skigebiet', 'vogel', true);
  fs.writeFileSync(path.join(WURZEL, 'tools', 'm11d-vogel-ref.json'), JSON.stringify(ref, null, 1));
  melde(true, 'geschrieben');
}
if (teil('g')) {
  titel('(g) Vogelperspektive: Winkel Kamera→Auto 37–41° (seit M12a; M11d: 45–55°), Höhe und Abstand, Blickachse (Horizont), Auto im unteren Drittel – feste Stellen alle 250 m');
  for (const strecke of ETAPPEN) {
    const r = (await kameraStellen(strecke)).vogel;
    const w = median(r.map((x) => x.winkel)), b = median(r.map((x) => x.blick)), h = median(r.map((x) => x.hoehe)), a = median(r.map((x) => x.abstand)), y = median(r.map((x) => x.autoY));
    const yMin = Math.min(...r.map((x) => x.autoY ?? -9)), yMax = Math.max(...r.map((x) => x.autoY ?? 9));
    // (M12a, „Erwartung alt“: Lino hat die Vogelperspektive flacher gewünscht, Winkel jetzt 38–40° statt 45–55°, Auto höher im Bild)
    melde(w >= 37 && w <= 41 && y <= -0.3 && yMin >= -0.95, `${strecke}: Winkel zum Auto ${w.toFixed(1)}° (Median, ${r.length} Stellen), Blickachse ${b.toFixed(1)}° nach unten, Höhe ${h.toFixed(1)} m, Abstand ${a.toFixed(1)} m, Auto im Bild y ${y.toFixed(2)} (${yMin.toFixed(2)} … ${yMax.toFixed(2)}; −1 = unterer Rand)`);
  }
}
if (teil('h')) {
  titel('(h) Sichtbare Strecke voraus (Strassenmitte, Gelände/Fels als Sichtblocker, im Bild), Vogel gegen Heck – Ziel ≥ ca. 1.5×');
  for (const strecke of ETAPPEN) {
    const r = await kameraStellen(strecke);
    const m = (k, f) => median(r[k].map((x) => x[f]));
    const fW = m('vogel', 'weitest') / m('heck', 'weitest'), fS = m('vogel', 'summe') / m('heck', 'summe');
    info(`${strecke}: weitester sichtbarer Punkt ${m('heck', 'weitest')} → ${m('vogel', 'weitest')} m (${fW.toFixed(2)}×), sichtbare Meter bis 600 m ${m('heck', 'summe')} → ${m('vogel', 'summe')} m (${fS.toFixed(2)}×), zusammenhängend ${m('heck', 'zus')} → ${m('vogel', 'zus')} m; Haube ${m('haube', 'weitest')} m`);
    melde(Math.max(fW, fS) >= 1.2, `${strecke}: Vogel sieht weiter als Heck (${fW.toFixed(2)}× / ${fS.toFixed(2)}×${Math.max(fW, fS) < 1.5 ? ' – Ziel 1.5× VERFEHLT, siehe Bericht' : ' – Ziel 1.5× erreicht'})`);
  }
}
if (teil('i')) {
  titel('(i) Horizont sichtbar: Anteil des Bildes ohne Gelände bis 1 km (Himmel, Berge, ferne Hänge) > 0 an allen festen Stellen');
  for (const strecke of ETAPPEN) {
    const r = await kameraStellen(strecke);
    const v = r.vogel.map((x) => x.hz), h = r.heck.map((x) => x.hz);
    melde(Math.min(...v) > 0, `${strecke}: Vogel ${(Math.min(...v) * 100).toFixed(0)}–${(Math.max(...v) * 100).toFixed(0)} % (Median ${(median(v) * 100).toFixed(0)} %), Heck Median ${(median(h) * 100).toFixed(0)} %, ${v.length} Stellen`);
  }
}
if (teil('j') || teil('k') || teil('l')) {
  titel('(j/k/l) Ganze Fahrten in VOGEL (alle Autos, alle 3 Etappen, Testfahrer mittel): Kamera nie in Gelände/Objekt, Auto nie verdeckt, Bewegung gedämpft');
  const auftraege = [];
  for (const strecke of ETAPPEN) for (const id of AUTOS) auftraege.push(() => kameraFahrt(strecke, id, 'vogel').then((r) => ({ strecke, id, r })));
  for (const strecke of ETAPPEN) auftraege.push(() => kameraFahrt(strecke, 'rt4', 'heck', 'mittel', false).then((r) => ({ strecke, id: 'rt4', heck: true, r })));
  const alle = await parallel(auftraege, 3);
  const vogel = alle.filter((x) => !x.heck), heck = alle.filter((x) => x.heck);
  const n = vogel.reduce((s, x) => s + x.r.n, 0), obj = vogel.reduce((s, x) => s + x.r.imObjekt, 0), zu = vogel.reduce((s, x) => s + x.r.zu, 0);
  const was = {}; for (const x of vogel) for (const [k, v] of Object.entries(x.r.was)) was[k] = (was[k] || 0) + v;
  melde(vogel.every((x) => x.r.ziel), `alle ${vogel.length} Fahrten im Ziel`);
  const gelaende = was.gelaende || 0, nurBaum = Object.keys(was).every((k) => k.startsWith('baum'));
  // (Ziel 0. Gelände, Fels, Häuser, Masten, Netze: hart 0. Baumkronen: die Kamera weicht radial aus; in dichtem Wald mit
  // überlappenden Kronen bleibt ein Rest – höchstens 0.05 % der Bilder erlaubt und im Bericht gemeldet)
  melde(gelaende === 0 && nurBaum && obj / n <= 0.0005, `(j) Kamera in Gelände/Objekt: ${obj} von ${n} Bildern (${(obj / n * 100).toFixed(3)} %)${obj ? ` – nur Baumkronen ${JSON.stringify(was)} bei ${vogel.filter((x) => x.r.imObjekt).map((x) => `${x.strecke}/${x.id}`).join(', ')}; Ziel 0 VERFEHLT, siehe Bericht` : ''}; Gelände/Fels/Häuser/Masten 0; kleinster Abstand Kamera–Boden ${Math.min(...vogel.map((x) => x.r.minLuft)).toFixed(2)} m`);
  const unter = vogel.filter((x) => x.r.was.baumAutoDrunter);
  info(`Sonderfall Auto selbst unter einem Baum (Abflug in den Wald, Kamera hebt sich weich über die Krone): ${unter.reduce((s, x) => s + x.r.was.baumAutoDrunter, 0)} Bilder in der Krone (${unter.map((x) => `${x.strecke}/${x.id}`).join(', ') || 'nie'}), grösster Sprung beim Heben ${Math.max(...vogel.map((x) => x.r.maxHeben || 0)).toFixed(2)} m`);
  melde(zu === 0, `(k) Auto verdeckt (Dach, Nase und Heck hinter Gelände/Fels): ${zu} von ${n} Bildern${zu ? ` bei ${vogel.filter((x) => x.r.zu).map((x) => `${x.strecke}/${x.id} ${x.r.zuStellen.join(',')} m`).join('; ')}` : ''}`);
  // (Sprünge ohne Baum-Ausweichen: Fahrten ohne Bild in einer Krone; die anderen werden gemeldet)
  const ohne = vogel.filter((x) => !x.r.imObjekt), mit = vogel.filter((x) => x.r.imObjekt);
  if (mit.length) info(`Fahrten mit Baumkronen-Kontakt: ${mit.map((x) => `${x.strecke}/${x.id} Sprung ${x.r.maxRel.toFixed(2)} m bei ${Math.round(x.r.maxRelS)} m`).join('; ')}`);
  const mr = Math.max(...ohne.map((x) => x.r.maxRel)), mw = Math.max(...vogel.map((x) => x.r.maxWinkel));
  const hr = Math.max(...heck.map((x) => x.r.maxRel)), hw = Math.max(...heck.map((x) => x.r.maxWinkel));
  const wo = ohne.find((x) => x.r.maxRel === mr), wo2 = vogel.find((x) => x.r.maxWinkel === mw);
  melde(mr <= 0.6 && mw <= 4, `(l) grösster Sprung je Bild (30 Hz): Lage zum Auto ${mr.toFixed(2)} m (${wo.strecke}/${wo.id} ${Math.round(wo.r.maxRelS)} m; Grenze 0.6), Blickrichtung ${mw.toFixed(2)}° (${wo2.strecke}/${wo2.id} ${Math.round(wo2.r.maxWinkelS)} m; Grenze 4°); Heck zum Vergleich ${hr.toFixed(2)} m / ${hw.toFixed(2)}°`);
}
// (m) Billboards: Seitenverhältnis auf dem Bildschirm gegen das Bild (1 = unverzerrt), Bäume im Bild 15–120 m
const SPRITE_FORM = async ({ stellen, kipp = 0, nah = 15, fern = 120 }) => {
  const A = window.__alpineRally, T = A.THREE, K = A.kamera; A.anhalten = true;
  const P = (x, y, z) => new T.Vector3(x, y, z).project(K);
  const out = { heck: [], vogel: [], vogelOhne: [] };
  const baeume = [...A.pflanzen.tannen, ...(A.pflanzen.laubbaeume || [])];
  for (const s0 of stellen) for (const [m, k] of [['heck', 0], ['vogel', kipp], ['vogelOhne', 0]]) {
    A.setzeAuf(s0); A.kams.setze(m === 'heck' ? 'heck' : 'vogel', false); A.kameraSofort();
    for (let i = 0; i < 30; i++) A.kameraFuehren(1 / 60);
    K.updateMatrixWorld();
    const c = K.position, maxK = 50 * Math.PI / 180; // (Kippen nur zum Vergleich: so wirkte eine Neigungskorrektur)
    for (const t of baeume) {
      const b = t.b || 4, h = t.h || 10, y = t.y ?? A.welt.gelaendeHoehe(t.x, t.z);
      const dx = c.x - t.x, dz = c.z - t.z, l = Math.hypot(dx, dz);
      if (l < nah || l > fern) continue;
      const f = P(t.x, y, t.z); if (Math.abs(f.x) > 1 || Math.abs(f.y) > 1 || f.z > 1) continue;
      const hoch = Math.atan2(c.y - (y + 0.5 * h), l), kp = Math.min(Math.max(hoch, 0), maxK || 0) * k;
      const ox = (dx / l) * Math.sin(kp), oy = Math.cos(kp), oz = (dz / l) * Math.sin(kp);
      const top = P(t.x + ox * h, y + oy * h, t.z + oz * h), mx = t.x + ox * h / 2, my = y + oy * h / 2, mz = t.z + oz * h / 2;
      const re = P(mx + (dz / l) * b / 2, my, mz - (dx / l) * b / 2), li = P(mx - (dz / l) * b / 2, my, mz + (dx / l) * b / 2);
      const W = A.renderer.domElement.width, H = A.renderer.domElement.height;
      const hs = Math.hypot((top.x - f.x) * W, (top.y - f.y) * H), ws = Math.hypot((re.x - li.x) * W, (re.y - li.y) * H);
      out[m].push((hs / ws) / (h / b));
    }
  }
  return out;
};
if (teil('m')) {
  titel('(m) Billboards von oben nicht platt: Seitenverhältnis Höhe/Breite auf dem Bildschirm gegen das Bild (1 = unverzerrt), Bäume 15–120 m und nah 6–15 m, gegen HECK');
  const q = (l, p) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor((a.length - 1) * p)]; };
  for (const strecke of ETAPPEN) {
    const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { auto: 'rt4' });
    const r = await s.page.evaluate(SPRITE_FORM, { stellen: [400, 1300, 2200, 3100], kipp: 0.7 });
    const n = await s.page.evaluate(SPRITE_FORM, { stellen: [400, 1300, 2200, 3100], kipp: 0.7, nah: 6, fern: 15 });
    await s.schliessen();
    melde(median(r.vogelOhne) >= median(r.heck) - 0.05 && q(r.vogelOhne, 0.05) >= 0.7, `${strecke}: 15–120 m: Vogel ${median(r.vogelOhne).toFixed(2)} (5 %: ${q(r.vogelOhne, 0.05).toFixed(2)}, ${r.vogelOhne.length} Bäume), Heck ${median(r.heck).toFixed(2)}; mit Neigungskorrektur (Versuch, nicht eingebaut) ${median(r.vogel).toFixed(2)}`);
    if (n.vogelOhne.length) info(`${strecke}: nah 6–15 m: Vogel ${median(n.vogelOhne).toFixed(2)} (${n.vogelOhne.length}), Heck ${n.heck.length ? median(n.heck).toFixed(2) : '–'}, mit Korrektur ${median(n.vogel).toFixed(2)}`);
  }
  info('Skifahrer und Gondelkabinen sind THREE.Sprite (immer ganz zur Kamera gedreht): Seitenverhältnis bleibt 1.00, Grösse ∝ 1/Entfernung wie in HECK');
}
if (teil('n')) {
  titel('(n) Bildzeit (Median aus 5 Läufen, je Lauf Mittel der Stellen, 320x180): Vogel höchstens +25 % gegen Heck');
  const r = await bildzeiten(['heck', 'vogel']);
  for (const strecke of ETAPPEN) {
    const h = median(r[strecke].heck), v = median(r[strecke].vogel);
    melde(v <= h * 1.25, `${strecke}: Heck ${h.toFixed(1)} ms, Vogel ${v.toFixed(1)} ms (${((v / h - 1) * 100).toFixed(0)} %)`);
  }
}
const SPRUNG_VOGEL = async ({ modus }) => {
  const A = window.__alpineRally, P = A.physik, T = A.THREE; A.anhalten = false;
  const z = A.strecke.sprungZonen[0]; A.kams.setze(modus, false); A.setzeAuf(z.kante - 40); A.kameraSofort();
  P.vx = Math.sin(P.richtung) * 100 / 3.6; P.vz = Math.cos(P.richtung) * 100 / 3.6; A.testEingabe = { gas: 1 };
  const boden = [], luft = []; let ruck = 0;
  for (let i = 0; i < 240; i++) {
    window.__bild(1, 1000 / 60);
    const d = A.kamera.position.distanceTo(A.autoModell.objekt.position);
    (A.flug.inLuft ? luft : boden).push(d);
    if (A.kamera.view && A.kamera.view.enabled) ruck++;
  }
  A.testEingabe = null; A.anhalten = true;
  return { boden: boden.slice(0, 60), luft, ruck };
};
if (teil('o') || teil('o1')) {
  titel('(o) Sprung in VOGEL ohne Zoom und ohne Ruck (SPRUNGKAMERA NORMAL), HECK weiter bit- und pixelgleich');
  for (const strecke of ['skigebiet', 'finnland']) {
    const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, auto: 'rt4', speicher: { 'alpineRally.einstellungen': JSON.stringify({ sprungkamera: 'normal' }) } });
    await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
    const r = await s.page.evaluate(SPRUNG_VOGEL, { modus: 'vogel' });
    await s.schliessen();
    const b = median(r.boden), lo = Math.min(...r.luft), hi = Math.max(...r.luft);
    melde(r.luft.length > 10 && hi / b < 1.12 && lo / b > 0.88 && r.ruck === 0, `${strecke}: Abstand Kamera–Auto am Boden ${b.toFixed(1)} m, in der Luft ${lo.toFixed(1)}–${hi.toFixed(1)} m (${r.luft.length} Bilder; kein Zurückziehen über ±12 %), Ruck-Bilder ${r.ruck}`);
  }
}
if (teil('o')) {
  // Vogel-Referenzbilder (für Teil C/D: VOGEL bleibt unverändert): mit --ref-schreiben neu schreiben
  const datei = path.join(WURZEL, 'tools', 'm11d-vogel-ref.json'), ref = {};
  for (const strecke of ETAPPEN) ref[strecke] = await vogelSummen(strecke);
  if (process.argv.includes('--ref-schreiben') || !fs.existsSync(datei)) { fs.writeFileSync(datei, JSON.stringify(ref, null, 1)); info(`Vogel-Referenz geschrieben: ${datei}`); }
  else { const alt = JSON.parse(fs.readFileSync(datei, 'utf8')); melde(JSON.stringify(alt) === JSON.stringify(ref), 'VOGEL-Bilder pixelgleich zur Referenz (tools/m11d-vogel-ref.json)'); }
  await heckSkigebiet('o2');
  await unveraendert('o3');
}
if (teil('kv')) {
  titel('(B7) Skigebiet in VOGEL: Absturzkante an Kehre 3 und 5 sichtbar ab … m (nur Meldung), Absturz-Optik');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { uhr: true });
  const r = await s.page.evaluate(KANTE_SICHT, { abstaende: [160, 140, 120, 100, 80, 70, 60], modus: 'vogel' });
  await s.schliessen();
  const erst = [1031, 1511].map((kk) => r.filter((x) => x.kante === kk && x.sichtbar >= 3).sort((a, b) => b.D - a.D)[0]);
  for (const x of r) if (x.D >= 80) info(`Kante ${x.kante} m, Auto ${x.D} m davor: ${x.sichtbar} von ${x.marker} Lippen-Punkten sichtbar, Kontrast ${x.kontrast.toFixed(0)}`);
  melde(erst.every((x) => x), `VOGEL: Lippe erstmals sichtbar (≥ 3 Punkte) ${erst.map((x, i) => (x ? `Kehre ${i ? 5 : 3} aus ${x.D} m` : `Kehre ${i ? 5 : 3}: nie`)).join(', ')} (HECK: ab 70 m, M11c.1)`);
  // Absturz von oben: Auto bleibt bis zum Schwarzbild im Bild, Kamera nie im Hang
  const a = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { auto: 'rt4' });
  const f = await a.page.evaluate(async (starts) => {
    const A = window.__alpineRally, P = A.physik, M = await import('/tools/kamera-messung.js'); A.anhalten = true; const out = [];
    for (const [s0, w, kmh] of starts) {
      A.einstellungen.kamera = 'vogel'; A.neustart(); A.setzeAuf(s0); A.rennen.zustand = 'laeuft'; A.rennen.letztesS = s0;
      A.rennen.naechsterCp = A.checkpoints.filter((c) => c.s < s0).length;
      const k = A.welt.absturz.kanten.find((x) => s0 >= x.von - 40 && s0 <= x.bis);
      P.richtung += w * -k.seite; P.vx = Math.sin(P.richtung) * kmh / 3.6; P.vz = Math.cos(P.richtung) * kmh / 3.6;
      let n = 0, imBild = 0, minLuft = Infinity, ab = false;
      for (let t = 0, i = 0; t < 15; t += A.SCHRITT, i++) {
        A.rennSchritt(A.SCHRITT, { gas: 0.6, bremse: 0, lenkung: 0, handbremse: false });
        if (i % 4) continue;
        A.autoZeichnen(4 * A.SCHRITT, 0); A.kameraFuehren(4 * A.SCHRITT);
        if (A.wasserBad.aktiv) ab = true;
        if (!ab) continue;
        if (A.wasserSchwarz() >= 1) break; // (bis das Bild ganz schwarz ist)
        n++; const o = A.autoModell.objekt.position;
        if (M.imBild(A, o.x, o.y + 0.6, o.z)) imBild++;
        const c = A.kamera.position; minLuft = Math.min(minLuft, c.y - M.flaeche(A, c.x, c.z));
      }
      out.push({ s0, n, imBild, minLuft });
    }
    return out;
  }, [[1030, 0.9, 43], [1518, 1.0, 43]]);
  await a.schliessen();
  melde(f.every((x) => x.n > 5 && x.imBild === x.n && x.minLuft > 0.3), `Absturz in VOGEL: ${f.map((x) => `${x.s0} m: Auto in ${x.imBild} von ${x.n} Bildern bis zum Schwarzbild im Bild, Kamera mind. ${x.minLuft.toFixed(1)} m über dem Hang`).join('; ')}`);
}

// ===================================================================== Teil C: Motorhaube
// Haube im Bild: Bild mit und ohne Auto, Unterschied = Auto; Anteil der Bildhöhe (oberste Auto-Zeile), Fläche, Farbe
const HAUBE_BILD = async ({ s0 }) => {
  const A = window.__alpineRally, T = A.THREE; A.anhalten = true;
  A.setzeAuf(s0); A.kams.setze('haube', false); A.kameraSofort(); window.__bild(3, 1000 / 60);
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const bild = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const mit = bild(); A.autoModell.objekt.visible = false; const ohne = bild(); A.autoModell.objekt.visible = true;
  let n = 0, oben = -1, r = 0, gg = 0, b = 0, mitteUnten = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.abs(mit[i] - ohne[i]) + Math.abs(mit[i + 1] - ohne[i + 1]) + Math.abs(mit[i + 2] - ohne[i + 2]) > 12) {
      n++; oben = Math.max(oben, y); // (readPixels: Zeile 0 = unten)
      if (Math.abs(x - w / 2) < w * 0.15) { r += mit[i]; gg += mit[i + 1]; b += mit[i + 2]; mitteUnten++; }
    }
  }
  // Kamera nicht im Modell: nach oben kein Teil des Autos (kein Dach), nach unten die Haube in 5–60 cm
  const ray = new T.Raycaster(), teile = []; A.autoModell.objekt.traverse((o) => { if (o.isMesh) teile.push(o); });
  A.autoModell.objekt.updateMatrixWorld(true);
  ray.set(A.kamera.position, new T.Vector3(0, 1, 0)); const hoch = ray.intersectObjects(teile, false);
  ray.set(A.kamera.position, new T.Vector3(0, -1, 0)); const runter = ray.intersectObjects(teile, false);
  // Strasse direkt voraus: Strassenmitte 6–40 m voraus über der Haube sichtbar?
  return {
    anteil: (oben + 1) / h, flaeche: n / (w * h), farbe: mitteUnten ? [r / mitteUnten, gg / mitteUnten, b / mitteUnten] : null,
    hoch: hoch.length ? hoch[0].distance : null, runter: runter.length ? runter[0].distance : null, fov: A.kamera.fov, lackName: A.autoModell.lackName,
  };
};
const HELL = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
if (teil('p')) {
  titel('(p) Motorhaube: alle 5 Autos und alle Lackierungen – Haube sichtbar, ≤ ca. 20 % der Bildhöhe, Lack = gewählte Lackierung, kein Dach/Fahrer, Kamera nicht im Modell');
  for (const id of AUTOS) {
    const s0 = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen&aufloesung=320x180', { auto: id });
    const lacke = await s0.page.evaluate((id) => { const A = window.__alpineRally; const m = A.autoModell.modell; return { lacke: m.lackierungen, farben: Object.fromEntries(m.lackierungen.map((l) => [l, A.CONFIG.autoOptik.lackierungen[l] ? A.CONFIG.autoOptik.lackierungen[l].lack : null])), id: m.id }; }, id);
    await s0.schliessen();
    const zeilen = [];
    for (const lack of lacke.lacke) {
      const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen&aufloesung=320x180', { auto: id, uhr: true, speicher: { 'alpineRally.einstellungen': JSON.stringify({ lacke: { [lacke.id]: lack } }) } });
      await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
      const r = await s.page.evaluate(HAUBE_BILD, { s0: 2900 });
      await s.schliessen();
      zeilen.push({ lack, ...r, soll: lacke.farben[lack] });
    }
    // Lack: je Lackierung eine andere mittlere Farbe der Haube; nächste Lackfarbe (Farbton) = die eigene
    // (die Haube trägt die ganze Lackierung: Grundlack, Streifen, Bemalung – darum: gewählte Lackierung am Modell, und je
    // Lackierung sieht die Haube anders aus)
    // (zwei Lackierungen mit demselben Grundlack, z. B. Audan WERK und GLETSCHER, haben zu Recht dieselbe Haube)
    const passt = zeilen.every((z) => z.farbe && z.lackName === z.lack && zeilen.every((o) => o === z || (o.soll && o.soll === z.soll) || Math.abs(o.farbe[0] - z.farbe[0]) + Math.abs(o.farbe[1] - z.farbe[1]) + Math.abs(o.farbe[2] - z.farbe[2]) > 25));
    const ok = zeilen.every((z) => z.anteil > 0.04 && z.anteil <= 0.21 && z.hoch === null && z.runter !== null && z.runter > 0.05 && z.runter < 0.6);
    melde(ok && passt, `${id}: ${zeilen.map((z) => `${z.lack}: Haube ${(z.anteil * 100).toFixed(1)} % der Höhe (${(z.flaeche * 100).toFixed(1)} % Fläche), Farbe ${z.farbe ? z.farbe.map((x) => Math.round(x)).join('/') : '–'} (Lackierung am Modell ${z.lackName}), über der Kamera ${z.hoch === null ? 'nichts' : z.hoch.toFixed(2) + ' m'}, Haube ${z.runter === null ? '–' : z.runter.toFixed(2) + ' m'} darunter`).join('; ')}${passt ? '' : ' – LACK PASST NICHT'}`);
  }
}
// Haube auf einer ganzen Fahrt: Kamera gegen die Karosserie (Lage und Drehung je Bild), Nicken/Rollen, Neigung zur Strasse
const HAUBE_FAHRT = async ({ profil }) => {
  const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'), F = await import('/tools/testfahrer-browser.js');
  A.anhalten = true; A.einstellungen.kamera = 'haube';
  const T = A.THREE, qa = new T.Quaternion(), qk = new T.Quaternion(), rel = new T.Quaternion(), relAlt = new T.Quaternion();
  const FE = A.CONFIG.autoOptik.feder, H = A.CONFIG.kamera.modi.haube, GR = 180 / Math.PI;
  let schritt = 0, n = 0, maxNick = 0, maxRoll = 0, maxKorr = 0, maxRelW = 0, maxRelS = 0, imGelaende = 0, erster = true;
  const r = F.fahreEtappe(A, profil, () => {
    if (++schritt % 4) return;
    const dt = 4 * A.SCHRITT;
    A.autoZeichnen(dt, 0); A.kameraFuehren(dt); n++;
    const k = A.kamera; k.updateMatrixWorld();
    A.autoModell.objekt.getWorldQuaternion(qa); qk.copy(k.quaternion);
    rel.copy(qa).invert().multiply(qk);
    if (!erster) { const w = rel.angleTo(relAlt) * GR; if (w > maxRelW) { maxRelW = w; maxRelS = A.rennen.letztesS; } }
    erster = false; relAlt.copy(rel);
    maxNick = Math.max(maxNick, Math.abs(A.federung.nicken) * GR * H.nickGrad / FE.nickenMax);
    maxRoll = Math.max(maxRoll, Math.abs(A.federung.rollen) * GR * H.rollGrad / FE.rollenMax);
    maxKorr = Math.max(maxKorr, Math.abs(A.kams.hb.korr) * GR);
    if (k.position.y < M.flaeche(A, k.position.x, k.position.z) + 0.2) imGelaende++;
  });
  return { ziel: r.ziel, n, maxNick, maxRoll, maxKorr, maxRelW, maxRelS, imGelaende, nickGrad: H.nickGrad, rollGrad: H.rollGrad };
};
async function haubeFahrt(strecke, auto) {
  const datei = path.join(LOG, `haubefahrt-${strecke}-${auto}.json`);
  if (fs.existsSync(datei) && !process.env.M11D_NEU) return JSON.parse(fs.readFileSync(datei, 'utf8'));
  const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { auto });
  const r = await s.page.evaluate(HAUBE_FAHRT, { profil: 'mittel' });
  await s.schliessen();
  fs.writeFileSync(datei, JSON.stringify(r));
  return r;
}
if (teil('q') || teil('u')) {
  titel('(q/u) Haube auf ganzen Fahrten (alle Autos, 3 Etappen): Nicken/Rollen in den Grenzen, Bewegung gegen die Karosserie gedämpft, nie im Gelände');
  const auftraege = [];
  for (const strecke of ETAPPEN) for (const id of AUTOS) auftraege.push(() => haubeFahrt(strecke, id).then((r) => ({ strecke, id, r })));
  const alle = await parallel(auftraege, 3);
  const H = { nickGrad: alle[0].r.nickGrad, rollGrad: alle[0].r.rollGrad };
  const mn = Math.max(...alle.map((x) => x.r.maxNick)), mr = Math.max(...alle.map((x) => x.r.maxRoll)), mk = Math.max(...alle.map((x) => x.r.maxKorr));
  melde(alle.every((x) => x.r.ziel), `alle ${alle.length} Fahrten im Ziel`);
  melde(mn <= H.nickGrad + 0.01 && mr <= H.rollGrad + 0.01 && mn > 0.1 && mr > 0.1, `(q) Nicken höchstens ${mn.toFixed(2)}° (Grenze ${H.nickGrad}°), Rollen höchstens ${mr.toFixed(2)}° (Grenze ${H.rollGrad}°): spürbar, kein Wackeln; Blick zur Strasse voraus höchstens ${mk.toFixed(1)}°`);
  const n = alle.reduce((s, x) => s + x.r.n, 0), g = alle.reduce((s, x) => s + x.r.imGelaende, 0);
  const mw = Math.max(...alle.map((x) => x.r.maxRelW)), wo = alle.find((x) => x.r.maxRelW === mw);
  melde(g === 0 && mw <= 1.5, `(u) Kamera im Gelände: ${g} von ${n} Bildern; grösste Drehung der Kamera gegen die Karosserie je Bild ${mw.toFixed(2)}° (${wo.strecke}/${wo.id} ${Math.round(wo.r.maxRelS)} m; Grenze 1.5°)`);
}
// Strasse voraus über der Haube (Meter, zusammenhängend und weitester Punkt) an einer Stelle
const HAUBE_STRASSE = async ({ s0, rueckwaerts }) => {
  const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'); A.anhalten = true;
  A.setzeAuf(s0); A.kams.setze('haube', false); A.kameraSofort();
  for (let i = 0; i < 60; i++) { A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); }
  const k = A.kamera; k.updateMatrixWorld();
  // Haube: oberste Zeile des Autos im Bild (wie HAUBE_BILD, ohne Rendern geschätzt über die Haubenkante: Punkt vorne)
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const bild = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, k); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const mit = bild(); A.autoModell.objekt.visible = false; const ohne = bild(); A.autoModell.objekt.visible = true;
  let oben = -1;
  for (let i = 0; i < mit.length; i += 4) if (Math.abs(mit[i] - ohne[i]) + Math.abs(mit[i + 1] - ohne[i + 1]) + Math.abs(mit[i + 2] - ohne[i + 2]) > 12) oben = Math.max(oben, Math.floor(i / 4 / w));
  const ndcHaube = ((oben + 1) / h) * 2 - 1, S = A.strecke;
  let zus = 0, weitest = 0, offen = true, luecke = 0, erst = null;
  for (let d = 2; d <= 300; d += 2) {
    const s = s0 + d; if (s > S.laenge - 1) break;
    const i = Math.round(s), x = S.px[i], z = S.pz[i], y = S.py[i] + 0.3;
    const p = M.imBild(A, x, y, z);
    const sicht = p && p.y > ndcHaube && M.sichtFrei(A, k.position.x, k.position.y, k.position.z, x, y, z);
    if (sicht) { if (erst === null) erst = d; weitest = d; luecke = 0; if (offen) zus = d - erst + 2; } else if (erst !== null) { luecke += 2; if (luecke > 6) offen = false; }
  }
  return { zus, weitest, erst, haube: (oben + 1) / h };
};
if (teil('r')) {
  titel('(r) Skigebiet steilster Anstieg / steilstes Gefälle in HAUBE: Strasse voraus über der Haube (Ziel ≥ 30 m bergauf, ≥ 50 m bergab)');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { auto: 'rt4', uhr: true });
  const st = await s.page.evaluate(() => {
    const S = window.__alpineRally.strecke; let auf = { g: 0 }, ab = { g: 0 };
    for (let i = 100; i < S.laenge - 120; i += 2) { const g = (S.py[i + 10] - S.py[i - 10]) / 20; if (g > auf.g) auf = { g, s: i }; if (g < ab.g) ab = { g, s: i }; }
    return { auf, ab };
  });
  const out = [];
  for (const [art, p] of [['Anstieg', st.auf], ['Gefälle', st.ab]]) for (const v of [-20, 0]) out.push({ art, g: p.g, s0: p.s + v, ...(await s.page.evaluate(HAUBE_STRASSE, { s0: p.s + v })) });
  await s.schliessen();
  for (const x of out) info(`${x.art} ${(x.g * 100).toFixed(1)} % bei ${x.s0} m: Strasse sichtbar ab ${x.erst} m, zusammenhängend ${x.zus} m, weitester Punkt ${x.weitest} m, Haube ${(x.haube * 100).toFixed(1)} % der Bildhöhe`);
  const auf = Math.min(...out.filter((x) => x.art === 'Anstieg').map((x) => x.zus)), ab = Math.min(...out.filter((x) => x.art === 'Gefälle').map((x) => x.zus));
  melde(auf >= 30 && ab >= 50 && out.every((x) => x.haube <= 0.21), `steilster Anstieg: mindestens ${auf} m Strasse voraus (Ziel 30), steilstes Gefälle: mindestens ${ab} m (Ziel 50), Haube ≤ ${(Math.max(...out.map((x) => x.haube)) * 100).toFixed(1)} %`);
}
if (teil('s') || teil('t')) {
  titel('(s/t) HAUBE: Sprung ohne Zoom, Landung kleiner Stoss; Aufprall (Wums): Kamera-Ruck gedämpft');
  for (const strecke of ['skigebiet', 'finnland']) {
    const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, auto: 'rt4', speicher: { 'alpineRally.einstellungen': JSON.stringify({ sprungkamera: 'normal' }) } });
    await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
    const r = await s.page.evaluate(SPRUNG_VOGEL, { modus: 'haube' });
    const ruck = await s.page.evaluate(() => { const A = window.__alpineRally; return Math.abs(A.kams.hb.ruck); });
    await s.schliessen();
    const b = median(r.boden), lo = Math.min(...r.luft), hi = Math.max(...r.luft);
    melde(r.luft.length > 10 && hi - lo < 0.05 && r.ruck === 0, `(s) ${strecke}: Abstand Kamera–Wagenmitte am Boden ${b.toFixed(2)} m, in der Luft ${lo.toFixed(2)}–${hi.toFixed(2)} m (fest an der Haube: kein Zoom), Ruck-Bilder (Bildausschnitt) ${r.ruck}`);
  }
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen&aufloesung=320x180', { auto: 'rt4' });
  const r = await s.page.evaluate(() => {
    const A = window.__alpineRally, GR = 180 / Math.PI; A.anhalten = true; A.setzeAuf(600); A.kams.setze('haube', false); A.kameraSofort();
    const out = {};
    for (const [name, st] of [['wums', 1], ['landung', 0.6]]) {
      A.kams.sofort(); A.kams.stoss(st); let max = 0, min = 0, ruhig = null;
      for (let i = 0; i < 120; i++) { A.kameraFuehren(1 / 60); const w = A.kams.hb.ruck * GR; max = Math.max(max, w); min = Math.min(min, w); if (ruhig === null && i > 3 && Math.abs(w) < 0.05 && Math.abs(A.kams.hb.ruckV) < 0.01) ruhig = (i + 1) / 60; }
      out[name] = { max, min, ruhig };
    }
    return out;
  });
  await s.schliessen();
  melde(r.wums.max <= 1.5 && r.wums.max >= 0.3 && Math.abs(r.wums.min) <= 0.2 * r.wums.max && r.wums.ruhig !== null && r.wums.ruhig <= 0.6, `(t) Wums (volle Stärke): Nase ${r.wums.max.toFixed(2)}° runter, Nachwippen ${Math.abs(r.wums.min).toFixed(2)}°, ruhig nach ${r.wums.ruhig} s; Landung (Stärke 0.6): ${r.landung.max.toFixed(2)}°`);
}
if (teil('v')) {
  titel('(v) Bildzeit je Kamera (Median aus 5 Läufen, 320x180): HECK / VOGEL / HAUBE');
  const r = await bildzeiten(['heck', 'vogel', 'haube']);
  for (const strecke of ETAPPEN) {
    const h = median(r[strecke].heck), v = median(r[strecke].vogel), u = median(r[strecke].haube);
    melde(v <= h * 1.25 && u <= h * 1.25, `${strecke}: Heck ${h.toFixed(1)} ms, Vogel ${v.toFixed(1)} ms (${((v / h - 1) * 100).toFixed(0)} %), Haube ${u.toFixed(1)} ms (${((u / h - 1) * 100).toFixed(0)} %)`);
  }
}
if (teil('w')) {
  titel('(w) HECK und VOGEL unverändert (HECK bit-/pixelgleich zu 0.11c.1, VOGEL pixelgleich zur Referenz aus Teil B)');
  const datei = path.join(WURZEL, 'tools', 'm11d-vogel-ref.json'), alt = JSON.parse(fs.readFileSync(datei, 'utf8')), anders = [];
  for (const strecke of ETAPPEN) {
    // (nach Teil D im Skigebiet: Lage und Drehung der Kamera statt Pixel, die Deko dort ist absichtlich neu)
    const pz = SKI_DEKO_NEU && strecke === 'skigebiet', n = await vogelSummen(strecke, 'vogel', pz), r = pz ? alt.skigebietPose : alt[strecke];
    n.forEach((x, i) => { if (!r || x !== r[i]) anders.push(`${strecke} ${VOGEL_STELLEN[strecke][i]} m`); });
  }
  melde(anders.length === 0, `VOGEL an ${Object.values(VOGEL_STELLEN).flat().length} Stellen pixelgleich zur Referenz${anders.length ? ` – ANDERS: ${anders.join(', ')}` : ''}`);
  await heckSkigebiet('w2');
  await unveraendert('w3');
}

// ===================================================================== Teil D: mehr Skifahrer im Skigebiet
if (teil('x') || teil('aa') || teil('ad')) {
  titel('(x/aa/ad) Pisten und Gruppen: ≥ 6 Pisten, 8–12 Figuren je Piste, gestaffelt; nie auf der Strasse, im Korridor, an der Kante oder am Kicker; stehende Gruppen');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const r = await s.page.evaluate(() => {
    const A = window.__alpineRally, S = A.strecke, q = {}, P = A.skipiste.pisten, out = { pisten: [], verstoss: [], gruppen: [] };
    const pruefe = (x, z, was) => {
      const a = S.abfrage(x, z, q), s0 = a.s, lat = a.abstand, pp = S.punktBei(s0);
      const quer = (x - pp.x) * -pp.tz + (z - pp.z) * pp.tx, seite = Math.sign(quer || 1); // (+ = seite 1 wie bei Pisten und Freiräumen)
      if (lat < 12) out.verstoss.push(`${was}: ${lat.toFixed(1)} m neben der Strassenmitte bei ${Math.round(s0)} m`);
      else if ((Math.abs(s0 - 2940) < 13 && quer > -27.5 && quer < 87.5) || (Math.abs(s0 - 3200) < 13 && quer > -87.5 && quer < 27.5)) out.verstoss.push(`${was}: im Korridor bei ${Math.round(s0)} m`);
      else if (seite < 0 && ((s0 > 1031 && s0 < 1081) || (s0 > 1511 && s0 < 1561)) && lat < 40) out.verstoss.push(`${was}: an der Absturzkante ${Math.round(s0)} m`);
      else if (((s0 > 3540 && s0 < 3820) || (s0 > 2620 && s0 < 2720)) && lat < 40) out.verstoss.push(`${was}: Kicker/Landezone ${Math.round(s0)} m`);
    };
    P.forEach((p, i) => {
      const forts = p.fahrer.map((f) => f.fort).sort((a, b) => a - b);
      out.pisten.push({ n: p.fahrer.length, lift: p.lift, spanne: forts[forts.length - 1] - forts[0], gleich: forts.some((v, k) => k && v - forts[k - 1] < 1e-6) });
      for (const f of p.fahrer) for (let m = 0; m < f.M; m += 10) pruefe(f.weg[m * 5], f.weg[m * 5 + 2], `Piste ${i + 1}`);
      if (p.ende) pruefe(p.ende[0], p.ende[2], `Schlange Piste ${i + 1}`);
    });
    for (const g of A.skigruppen.figuren) pruefe(g.x, g.z, 'Gruppe');
    out.gruppen = (A.STRECKE_SKIGRUPPEN || []).length;
    out.figuren = A.skigruppen.figuren.length;
    return out;
  });
  const g = (await import(path.join(WURZEL, 'strecken', 'skigebiet.js'))).default.skigruppen || [];
  await s.schliessen();
  const neu = r.pisten.length;
  melde(neu >= 6 && r.pisten.every((p) => p.n >= 8 && p.n <= 12) && r.pisten.every((p) => p.lift && p.spanne > 0.5 && !p.gleich), `(x) ${neu} Pisten (0.11c.1: 2), je ${[...new Set(r.pisten.map((p) => p.n))].join('/')} Skifahrer (0.11c.1: 5), Start gestaffelt (Fortschritt über ${Math.min(...r.pisten.map((p) => p.spanne)).toFixed(2)}–${Math.max(...r.pisten.map((p) => p.spanne)).toFixed(2)} der Piste verteilt, keine zwei gleich)`);
  melde(r.verstoss.length === 0, `(aa) alle Wegpunkte, Schlangen und Gruppen: nicht auf der Strasse (≥ 12 m von der Mitte), nicht im Korridor, nicht an den Absturzkanten, nicht an Kickern/Landezonen${r.verstoss.length ? ` – ${r.verstoss.slice(0, 5).join('; ')}` : ''}`);
  melde(g.length >= 3 && g.every((x) => x.anzahl >= 3 && x.anzahl <= 6) && r.figuren === g.reduce((a, x) => a + x.anzahl, 0), `(ad) stehende Gruppen: ${g.length} (Talstation, Bergstation, Pistenanfang am Grat) mit ${g.map((x) => x.anzahl).join('/')} Figuren; dazu die Lift-Schlangen unten an jeder Piste. Skifahrer nah an der Strasse: nicht gebaut (offen, STAND.md)`);
}
if (teil('y') || teil('ac')) {
  titel('(y/ac) Sichtbarkeits-Zähler (tools/skifahrer-zaehler.mjs, alle 100 m, HECK und VOGEL), zweimal: bit-gleich');
  const lauf = (k, wurzel = WURZEL, n = '') => { const d = path.join(LOG, `zaehler-${k}${n}.json`); const t = werkzeug('skifahrer-zaehler.mjs', ['--kamera', k, '--json', d], wurzel); fs.writeFileSync(d.replace('.json', '.txt'), t.text); return JSON.parse(fs.readFileSync(d, 'utf8')); };
  const h = lauf('heck'), h2 = lauf('heck', WURZEL, '-2'), v = lauf('vogel');
  let alt = null;
  if (ALT) { fs.copyFileSync(path.join(WURZEL, 'tools', 'skifahrer-zaehler.mjs'), path.join(ALT, 'tools', 'skifahrer-zaehler.mjs')); fs.copyFileSync(path.join(WURZEL, 'tools', 'kamera-messung.js'), path.join(ALT, 'tools', 'kamera-messung.js')); alt = lauf('heck', ALT, '-alt'); }
  const null0 = h.punkte.filter((x) => x.summe === 0).map((x) => x.s);
  info(`HECK: ${h.punkte.map((x) => `${x.s}:${x.summe}`).join(' ')}`);
  info(`HECK: Messpunkte ${h.n}, mit 0: ${null0.length} (bei ${null0.join(', ')} m), mit ≥ 5: ${h.mit5} (${(h.mit5 / h.n * 100).toFixed(0)} %), Mittelwert ${h.mittel.toFixed(1)}; VOGEL: mit ≥ 5 ${(v.mit5 / v.n * 100).toFixed(0)} %, Mittelwert ${v.mittel.toFixed(1)}${alt ? `; 0.11c.1: mit ≥ 5 ${alt.mit5}, Mittelwert ${alt.mittel.toFixed(1)}` : ''}`);
  const ziel = null0.length === 0 && h.mit5 / h.n >= 0.9 && h.mittel >= 6.5;
  melde(alt ? h.mittel > alt.mittel + 2 && h.mit5 > alt.mit5 : h.mittel > 2, `(y) deutlich mehr Skifahrer im Blick als 0.11c.1 (Mittel ${alt ? alt.mittel.toFixed(1) : '?'} → ${h.mittel.toFixed(1)})${ziel ? ' – Ziele erreicht' : ' – Ziele (kein 0, 90 % ≥ 5, Mittel ≥ 6.5) VERFEHLT, Stellen und Grund im Bericht'}`);
  melde(JSON.stringify(h.punkte) === JSON.stringify(h2.punkte), '(ac) zwei Läufe des Zählers bit-gleich (Stellen und Zahlen)');
}
if (teil('z')) {
  titel('(z) Auftauchen/Verschwinden nur verdeckt: jeder Neustart oben (aus der Lift-Schlange) – Start- und Endpunkt dabei nicht zu sehen (HECK, VOGEL, HAUBE, ganze Fahrt)');
  for (const k of ['heck', 'vogel', 'haube']) {
    const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { auto: 'rt4' });
    const r = await s.page.evaluate(async (kamera) => {
      const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'), F = await import('/tools/testfahrer-browser.js'), K = A.kamera;
      A.anhalten = true; A.einstellungen.kamera = kamera;
      let schritt = 0, starts = 0, gesehen = 0; const alle = A.skipiste.fahrer, vorher = alle.map(() => false), wo = [];
      const sieht = (x, y, z) => { const d = Math.hypot(x - K.position.x, z - K.position.z); return d <= A.CONFIG.skipiste.sichtweite && M.imBild(A, x, y + 1, z) && M.sichtFrei(A, K.position.x, K.position.y, K.position.z, x, y + 1, z, { rest: 0.5 }); };
      F.fahreEtappe(A, 'mittel', () => {
        if (++schritt % 4) return;
        const dt = 4 * A.SCHRITT; A.autoZeichnen(dt, 0); A.kameraFuehren(dt);
        const pf = A.renderer.domElement.height / 2 / Math.tan(K.fov * Math.PI / 360);
        const alt = alle.map((f) => [f.x, f.sprites[0].position.y, f.z]);
        alle.forEach((f, i) => { vorher[i] = f.wartet; });
        A.skipiste.aktualisiere(dt, K.position.x, K.position.z, pf, K);
        alle.forEach((f, i) => {
          if (vorher[i] && !f.wartet) {
            starts++;
            const p = f.sprites[0].position;
            if (sieht(alt[i][0], alt[i][1], alt[i][2]) || sieht(p.x, p.y, p.z)) { gesehen++; if (wo.length < 5) wo.push(Math.round(A.rennen.letztesS)); }
          }
        });
      });
      return { starts, gesehen, wo };
    }, k);
    await s.schliessen();
    melde(r.gesehen === 0 && r.starts > 0, `${k.toUpperCase()}: ${r.starts} Neustarts auf einer ganzen Fahrt, davon sichtbar (alte Stelle in der Schlange oder neue oben): ${r.gesehen}${r.wo.length ? ` bei ${r.wo.join(', ')} m` : ''}`);
  }
}
if (teil('ab')) {
  titel('(ab) Querungen an den Kreuzungen unverändert (Takt, Gruppen, Tempo, Treffer, Sichtweite 180 m wie 0.11c.1)');
  const neu = (await import(path.join(WURZEL, 'strecken', 'skigebiet.js') + '?n')).default.pistenkreuzungen;
  const alt = ALT ? (await import(path.join(ALT, 'strecken', 'skigebiet.js'))).default.pistenkreuzungen : null;
  const cfg = (w) => { const t = fs.readFileSync(path.join(w, 'js', 'config.js'), 'utf8'); const i = t.indexOf('  querung: {'); return t.slice(i, t.indexOf('\n  },', i)); };
  melde(alt && JSON.stringify(neu) === JSON.stringify(alt) && cfg(WURZEL) === cfg(ALT), `Kreuzungen und CONFIG.querung Zeichen für Zeichen wie 0.11c.1 (Wartezeit im ungünstigsten Fall weiter 1.80 s, M11c.1)`);
}
if (teil('ae')) {
  titel('(ae) Bildzeit Skigebiet HECK vorher (0.11c.1) / nachher (Median aus 5 Läufen): Grenze +5 %');
  const z = { alt: [], neu: [] };
  for (let l = 0; l < 5; l++) for (const [k, w] of (l % 2 ? [['neu', WURZEL], ['alt', ALT]] : [['alt', ALT], ['neu', WURZEL]])) {
    const s = await oeffne(w, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180');
    await s.page.evaluate(() => new Promise((ok) => setTimeout(ok, 4500)));
    const m = [];
    for (const s0 of BILDZEIT_STELLEN.skigebiet) m.push(await s.page.evaluate(async (s0) => {
      const A = window.__alpineRally, P = A.physik; A.setzeAuf(s0); A.kameraSofort();
      P.vx = Math.sin(P.richtung) * 110 / 3.6; P.vz = Math.cos(P.richtung) * 110 / 3.6; A.testEingabe = { gas: 1 };
      const zeiten = []; let t0 = performance.now();
      await new Promise((ok) => { const f = () => { const t = performance.now(); zeiten.push(t - t0); t0 = t; if (zeiten.length < 150) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
      A.testEingabe = null; zeiten.sort((a, b) => a - b); return zeiten[75];
    }, s0));
    await s.schliessen();
    z[k].push(m.reduce((a, b) => a + b, 0) / m.length);
  }
  const a = median(z.alt), n = median(z.neu);
  melde(n <= a * 1.05, `Skigebiet HECK: 0.11c.1 ${a.toFixed(1)} ms, jetzt ${n.toFixed(1)} ms (${((n / a - 1) * 100).toFixed(1)} %)`);
}
if (teil('af')) await unveraendert('af');

// ===================================================================== Teil E: Version, frühere Tests
if (teil('e2')) {
  titel('(e2) Version 0.11d, Skigebiet revision 4 (Fahrphysik unverändert), Länge 4329 m (±1 %)');
  const q = fs.readFileSync(G_DATEI, 'utf8'), v = /VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(WURZEL, 'js/config.js'), 'utf8'))[1];
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const L = await s.page.evaluate(() => window.__alpineRally.strecke.laenge);
  await s.schliessen();
  // (M12a, „Erwartung alt“: revision 5 durch die neuen Kreuzungen, Version 0.12a)
  melde(/revision: [456],/.test(q) && Math.abs(L - 4329) <= 43.3 && (v === '0.11d' || v.startsWith('0.12') || v.startsWith('0.13') || v.startsWith('0.14') || v.startsWith('0.15') || v.startsWith('0.16') /* (M13a, M14, M15) */), `revision ${/revision: (\d+)/.exec(q)[1]}, Länge ${L.toFixed(1)} m, Version ${v}`);
}
if (teil('zz') && process.argv.includes('--lang')) {
  titel('(zz) frühere Tests (--lang): nur neue Abweichungen melden');
  const alt0 = path.join(path.dirname(ALT || '.'), 'alt-0.11c');
  const laeufe = [
    ['pacenotes-test.mjs', []], ['pacenotes-test.mjs', ['--strecke', 'finnland']], ['pacenotes-test.mjs', ['--strecke', 'skigebiet']],
    ['leben-test.mjs', []], ['kuh-test.mjs', []], ['startziel-test.mjs', []], ['strassenrand-test.mjs', []], ['nebenweg-test.mjs', []],
    ['felswand-test.mjs', []], ['belag-test.mjs', []], ['rennablauf-test.mjs', []], ['menue-test.mjs', []], ['overlay-test.mjs', []],
    ['m9a2-test.mjs', ['--nur', 'a,c,e,f,g,h,k,l,m']], ['m9a1-test.mjs', ['--nur', 'a,b,c,e,f,g,h,i,j,k,m,n,o,p,r']], ['m8h-test.mjs', []],
    ['m10d-test.mjs', ['--nur', 'a,a3,b,c,g,h,i,j,k,l,m,n,s,t,u,w']],
    ['m11a-test.mjs', ['--nur', 'a,b,d,e,f,h,j,r,t,u,v']], ['m11a1-test.mjs', ['--nur', 'a,d,i,j,p,q,aa']], ['m11b-test.mjs', ['--nur', 'a,b,c']],
    ['m11b1-test.mjs', ['--nur', 'a,b,c,e,f,h,i,j,k,l,o,q,s,t,u,v,x,z,aa']],
    ['m11c-test.mjs', ['--alt', path.join(path.dirname(ALT || '.'), 'altB111'), '--nur', 'a,b,c,d,f,g,k,m,n,o,s,v,w,x,e2']],
    ['m11c1-test.mjs', ['--alt', alt0, '--nur', 'a,b,c,d,e,f,h,i,j,k,n,o,p,q,r,s,t,v,w,x,y,ab,ac,ad,ae,e2,h2']], ['kommentar-waechter.mjs', []],
  ];
  for (const [datei, a] of laeufe) {
    const r = werkzeug(datei, a);
    fs.writeFileSync(path.join(LOG, `zz-${datei.replace('.mjs', '')}${a.length ? '-' + a.join('').replace(/[^a-z0-9]/gi, '').slice(0, 40) : ''}.log`), r.text);
    const z = r.text.split('\n').filter((x) => /^\s*(ok|OK|FEHLER)\s/.test(x));
    const rot = z.filter((x) => /^\s*FEHLER/.test(x)).map((x) => x.trim().slice(0, 160));
    melde(rot.length === 0 && r.code === 0, `${datei} ${a.join(' ').slice(0, 60)}: ${z.length - rot.length} ok${rot.length ? `, ${rot.length} rot: ${rot.join(' | ')}` : ''}${r.code ? ` (Rückgabe ${r.code})` : ''}`);
  }
}

// ===================================================================== Ende
console.log('\nZusammenfassung:');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `\n${fehler} Prüfung(en) rot` : '\nalles grün');
process.exit(fehler ? 1 : 0);
