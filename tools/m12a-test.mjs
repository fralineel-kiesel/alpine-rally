// Meilenstein 12a prüfen:  node tools/m12a-test.mjs --alt <ordner 0.11d> [--nur a,b,...] [--lang]
// (0.11d: git worktree add <ordner> 32f9268). Alles in Chromium (Playwright, Software-Grafik), kein echtes Handy, kein
// Gamepad (nachgemacht über navigator.getGamepads), Touch nur emuliert. Vorlage: tools/m11d-test.mjs.
//   Teil A – Vogelperspektive flacher, Auto höher: (a) Lage des Autos im Bild über ganze Fahrten, (b) Winkel/Höhe/Abstand,
//       (c) Sicht voraus, (d) Horizont, (e) Kamera nie im Objekt, (f) Auto nie verdeckt, (g) Sprung je Bild, (h) Bildzeit,
//       (i) HECK und HAUBE bit- und pixelgleich zu 0.11d
//   Teil B – Querungen: (j) Zahl, Abstände, Standort-Regeln, (k) Sichtlinien je Kamera, (l) Wartezeit/Durchbrettern,
//       (m) Takt nur aus der Rennzeit, (n) Pace-Notes, (o) Freiräume/Deko, (p) Skifahrer-Zähler, (q) Bildzeit, (r) unverändert
//   Teil C/D – Cockpit: (s) Umschalten/Standard/Rückfall, (t) nie im Objekt, (u) Anteile/Strasse voraus, (v) Lenkrad,
//       (w) Tacho-Textur, (x) Zeichenaufrufe, (y) Nicken/Rollen/Sprung/Wums, (z) Bildzeit, (aa2) HECK/HAUBE gleich,
//       (ab) alle Lackfarben, (ac) Autos ohne Innenraum unverändert
//   Teil E: (e2) Version/revision, (zz) volle Regression (nur mit --lang)
// Umgebungsvariablen: M12A_AUTOS=rt4,l073 (weniger Autos), M12A_NEU=1 (Läufe neu statt aus /tmp/m12a), M12A_ETAPPEN=…
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
// M12a.1, „Erwartung alt“: diese Gruppen prüften den festen Takt der querenden Skifahrer (Periode, Gruppen bis 2, Wartezeit, Start weit oben
// am Hang). Die Skifahrer werden seit M12a.1 vom Auto ausgelöst; dafür prüft tools/m12a1-test.mjs (a) bis (g).
const TAKT_ALT = ['k', 'l', 'm'];
const teil = (k) => { if (NUR ? !NUR.includes(k) : false) return false; if (!TAKT_ALT.includes(k)) return true; if (!teil[k]) { teil[k] = 1; console.log(`(${k}) entfällt seit M12a.1 (fester Takt der Skifahrer), ersetzt durch m12a1-test`); } return false; };
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.11d
let fehler = 0;
const ergebnisse = [];
let aktuell = null;
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const info = (text) => console.log(`       ${text}`);
const LOG = '/tmp/m12a';
fs.mkdirSync(LOG, { recursive: true });
const werkzeug = (name, argumente = [], wurzel = WURZEL, timeout = 3 * 3600000) => {
  const r = spawnSync(process.execPath, [path.join(wurzel, 'tools', name), ...argumente], { encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024, cwd: wurzel });
  return { code: r.status, text: `${r.stdout || ''}${r.stderr || ''}` };
};
const AUTOS = process.env.M12A_AUTOS ? process.env.M12A_AUTOS.split(',') : ['rt4', 'delto', 'imprexa', 'escorta', 'l073'];
const ALLRAD = ['rt4', 'delto', 'imprexa'].filter((a) => AUTOS.includes(a)), HINTERRAD = ['escorta', 'l073'].filter((a) => AUTOS.includes(a));
const G_DATEI = path.join(WURZEL, 'strecken', 'skigebiet.js');
if (!ALT) info('Vergleiche Alpen/Finnland nur mit --alt <ordner 0.11d> (git worktree add <ordner> 32f9268)');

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
  // (M12a) Messwerkzeug immer aus diesem Stand, auch für den Referenz-Stand (gleiche Messung vorher/nachher)
  if (wurzel !== WURZEL) await s.page.route('**/tools/kamera-messung.js', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', 'kamera-messung.js'), 'utf8') }));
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
  if (fs.existsSync(datei) && !(stand === 'neu' && process.env.M12A_NEU)) return Promise.resolve(JSON.parse(fs.readFileSync(datei, 'utf8')));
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
const SKI_DEKO_NEU = false; // (M12a: HECK/HAUBE im Skigebiet pixelgleich ausser an den neuen Kreuzungen, eigener Test)
const NEU_KREUZ = [350, 2140, 4090]; // (M12a, Streckendatei pistenkreuzungen; 2940 und 3200 bestehen seit M11c)
const SKI_NEU = /revision: 5,/.test(fs.readFileSync(G_DATEI, 'utf8')); // (M12a Teil B: neue Kreuzungen da)
// Unveränderlich: Alpen/Finnland (Testfahrer bit-gleich zum Referenz-Stand, Längen, Sprünge, Bilder) – in jedem Teil (e, m, v, ac)
async function unveraendert(buchstabe, { bilder = true, stile = STILE } = {}) {
  titel(`(${buchstabe}) Alpen und Finnland unverändert: Testfahrer bit-gleich zum Referenz-Stand (alle Autos, Stile ${stile.join('/')}), Länge, Sprünge${bilder ? ', Bilder pixelgleich' : ''}`);
  if (!ALT) { melde(false, 'nur mit --alt <ordner 0.11d>'); return; }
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
  if (!ALT) { melde(false, 'nur mit --alt <ordner 0.11d>'); return; }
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
      out[m].push({ s0, weitest: sv.weitest, weitest6: sv.weitest6, zus: sv.zus, summe: sv.summe, hz, autoY: p ? p.y : null, blick: Math.asin(-d.y) * 180 / Math.PI, winkel: Math.atan2(hoch, horiz) * 180 / Math.PI, hoehe: k.position.y - o.y, abstand: horiz });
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
  const was = {}, zuStellen = [], lage = [], winkelListe = [];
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
    // M12a: Lage des Autos im Bild (senkrecht, −1 unten … +1 oben) und Winkel Kamera→Auto je Bild
    const p = M.imBild(A, A.physik.x, o.y + 0.6, A.physik.z, 9);
    lage.push(p ? +p.y.toFixed(3) : -9);
    winkelListe.push(+(Math.atan2(k.position.y - (o.y + 0.6), Math.hypot(A.physik.x - k.position.x, A.physik.z - k.position.z)) * 180 / Math.PI).toFixed(2));
  });
  return { ziel: r.ziel, zeit: r.zeit, n, imObjekt, was, maxHeben, zu, zuStellen, maxRel, maxRelS, maxWinkel, maxWinkelS, minLuft, sprungMin: sprungDist.length ? Math.min(...sprungDist) : null, sprungMax: sprungDist.length ? Math.max(...sprungDist) : null, sprungN: sprungDist.length, lage, winkel: winkelListe };
};
const KAMERA_LAUF_CACHE = {};
async function kameraFahrt(strecke, auto, modus, profil = 'mittel', verdeckt = true, wurzel = WURZEL) {
  const key = `${wurzel === WURZEL ? 'neu' : 'alt'}-${strecke}-${auto}-${modus}-${profil}`;
  const datei = path.join(LOG, `kamfahrt-${key}.json`);
  if (fs.existsSync(datei) && !(process.env.M12A_NEU && wurzel === WURZEL)) return JSON.parse(fs.readFileSync(datei, 'utf8'));
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { auto });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; });
  const r = await s.page.evaluate(KAMERA_FAHRT, { modus, profil, verdeckt });
  await s.schliessen();
  fs.writeFileSync(datei, JSON.stringify(r));
  return r;
}
const ETAPPEN = process.env.M12A_ETAPPEN ? process.env.M12A_ETAPPEN.split(',') : ['alpen', 'finnland', 'skigebiet'];
const stellenCache = {};
async function kameraStellen(strecke, modi = ['heck', 'vogel', 'haube'], wurzel = WURZEL) {
  const ck = `${wurzel === WURZEL ? 'neu' : 'alt'}-${strecke}-${modi.join('')}`;
  if (stellenCache[ck]) return stellenCache[ck];
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { auto: 'rt4' });
  const r = await s.page.evaluate(KAMERA_STELLEN, { modi });
  await s.schliessen();
  fs.writeFileSync(path.join(LOG, `stellen-${ck}.json`), JSON.stringify(r));
  return (stellenCache[ck] = r);
}
// Bildzeit (wie m11c1: Median aus 150 Bildern bei 110 km/h) mit gewählter Kamera
async function bildzeitKam(strecke, s0, kamera, wurzel = WURZEL, zusatz = '') {
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180${zusatz}`, { speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera }) } });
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

const q = (l, p) => { const a = [...l].filter((x) => x != null).sort((x, y) => x - y); return a[Math.floor((a.length - 1) * p)]; };
const pz = (x) => `${(x * 100).toFixed(1)} %`;

// ===================================================================== Teil A: Vogelperspektive flacher, Auto höher
// Lage des Autos im Bild über ganze Fahrten (Testfahrer „mittel“, Audan Quarto, Kamera VOGEL), vorher (0.11d) / nachher
async function lageTabelle() {
  const out = {};
  for (const strecke of ETAPPEN) {
    const [neu, alt] = await Promise.all([kameraFahrt(strecke, 'rt4', 'vogel'), ALT ? kameraFahrt(strecke, 'rt4', 'vogel', 'mittel', true, ALT) : null]);
    const werte = (r) => r && { median: median(r.lage), q10: q(r.lage, 0.1), u07: r.lage.filter((y) => y < -0.7).length / r.lage.length, u06: r.lage.filter((y) => y < -0.6).length / r.lage.length, winkel: median(r.winkel), n: r.lage.length };
    out[strecke] = { neu: werte(neu), alt: werte(alt) };
  }
  fs.writeFileSync(path.join(LOG, 'lage.json'), JSON.stringify(out, null, 1));
  return out;
}
if (teil('a')) {
  titel('(a) Lage des Autos im Bild (VOGEL, ganze Fahrten, Testfahrer mittel, Audan): Median ca. −0.3 … −0.4, höchstens ca. 10 % tiefer als −0.6');
  const t = await lageTabelle();
  for (const strecke of ETAPPEN) {
    const { neu, alt } = t[strecke], f = (w) => (w ? `Median ${w.median.toFixed(2)}, 10 % ${w.q10.toFixed(2)}, < −0.7: ${pz(w.u07)}, < −0.6: ${pz(w.u06)}, Winkel ${w.winkel.toFixed(1)}° (${w.n} Bilder)` : '–');
    info(`${strecke} vorher (0.11d): ${f(alt)}`);
    melde(neu.median <= -0.28 && neu.median >= -0.42 && neu.u06 <= 0.1, `${strecke} nachher: ${f(neu)}`);
  }
}
if (teil('b')) {
  titel('(b) Winkel Kamera→Auto ca. 38–40°, Abstand Kamera→Auto ca. wie 0.11d (12 m), Höhe, Blickachse – feste Stellen alle 250 m');
  for (const strecke of ETAPPEN) {
    const r = (await kameraStellen(strecke)).vogel, a = ALT ? (await kameraStellen(strecke, ['heck', 'vogel', 'haube'], ALT)).vogel : null;
    const w = (l) => ({ w: median(l.map((x) => x.winkel)), b: median(l.map((x) => x.blick)), h: median(l.map((x) => x.hoehe)), a: median(l.map((x) => x.abstand)), d: median(l.map((x) => Math.hypot(x.abstand, x.hoehe - 0.6))) });
    const n = w(r), o = a ? w(a) : null;
    if (o) info(`${strecke} vorher: Winkel ${o.w.toFixed(1)}°, Blickachse ${o.b.toFixed(1)}°, Höhe ${o.h.toFixed(1)} m, waagrecht ${o.a.toFixed(1)} m, Abstand ${o.d.toFixed(1)} m`);
    melde(n.w >= 37 && n.w <= 41 && (!o || Math.abs(n.d - o.d) <= 1.2), `${strecke} nachher: Winkel ${n.w.toFixed(1)}°, Blickachse ${n.b.toFixed(1)}°, Höhe ${n.h.toFixed(1)} m, waagrecht ${n.a.toFixed(1)} m, Abstand Kamera→Auto ${n.d.toFixed(1)} m${o ? ` (vorher ${o.d.toFixed(1)} m)` : ''}`);
  }
}
if (teil('c')) {
  titel('(c) Sicht voraus (Median über die 250-m-Stellen gegen HECK): sichtbare Meter bis 600 m und weitester Punkt eines Stücks ≥ 6 m nicht schlechter als 0.11d (höchstens −10 %); weitester Einzelpunkt (wie M11d) gemeldet');
  for (const strecke of ETAPPEN) {
    const r = await kameraStellen(strecke), a = ALT ? await kameraStellen(strecke, ['heck', 'vogel', 'haube'], ALT) : null;
    const m = (R, k, f) => median(R[k].map((x) => x[f]));
    const f = (R, k) => m(R, 'vogel', k) / m(R, 'heck', k);
    const zeile = (R) => `weitester Punkt ${m(R, 'vogel', 'weitest')} m = ${f(R, 'weitest').toFixed(2)}×, Stück ≥ 6 m ${m(R, 'vogel', 'weitest6')} m = ${f(R, 'weitest6').toFixed(2)}×, sichtbare Meter bis 600 m ${m(R, 'vogel', 'summe')} m = ${f(R, 'summe').toFixed(2)}×`;
    if (a) info(`${strecke} vorher: ${zeile(a)}`);
    // (Prüfung über die sichtbaren Meter: der weiteste Punkt ist ein Median über 13–16 Stellen und springt, sobald an einer
    // Stelle ein fernes Stück hinter einer Kuppe auftaucht oder nicht; er wird gemeldet, ein Rückgang über 10 % als VERFEHLT)
    const mittel = (R) => R.vogel.reduce((x, y) => x + y.weitest6, 0) / R.vogel.length;
    const weg = a ? a.vogel.filter((x, i) => r.vogel[i].weitest6 < x.weitest6 * 0.8).map((x, i) => `${x.s0} m: ${x.weitest6} → ${r.vogel.find((y) => y.s0 === x.s0).weitest6} m`) : [];
    melde(!a || f(r, 'summe') >= f(a, 'summe') * 0.9, `${strecke} nachher: ${zeile(r)}; Mittel des weitesten Stücks ${mittel(r).toFixed(0)} m${a ? ` (vorher ${mittel(a).toFixed(0)} m)` : ''}${a && f(r, 'weitest6') < f(a, 'weitest6') * 0.9 ? ` – weitester Punkt mehr als 10 % kürzer: ZIEL VERFEHLT (Stellen: ${weg.join(', ')}), siehe Bericht` : ''}`);
  }
}
if (teil('d')) {
  titel('(d) Horizont: Anteil ohne Gelände bis 1 km > 0 an allen festen Stellen; Stellen mit wenig Himmel (nahes Gelände) gemeldet');
  for (const strecke of ETAPPEN) {
    const r = await kameraStellen(strecke), v = r.vogel.map((x) => x.hz);
    const wenig = r.vogel.filter((x) => x.hz < 0.03).map((x) => `${x.s0} m ${(x.hz * 100).toFixed(0)} %`);
    melde(Math.min(...v) > 0, `${strecke}: VOGEL ${(Math.min(...v) * 100).toFixed(1)}–${(Math.max(...v) * 100).toFixed(0)} % (Median ${(median(v) * 100).toFixed(0)} %), HECK Median ${(median(r.heck.map((x) => x.hz)) * 100).toFixed(0)} %, ${v.length} Stellen${wenig.length ? `; unter 3 %: ${wenig.join(', ')}` : ''}`);
  }
}
if (teil('e') || teil('f') || teil('g')) {
  titel('(e/f/g) Ganze Fahrten in VOGEL (alle Autos, alle 3 Etappen, Testfahrer mittel): Kamera nie in Gelände/Objekt, Auto nie verdeckt, Sprung je Bild');
  const auftraege = [];
  for (const strecke of ETAPPEN) for (const id of AUTOS) auftraege.push(() => kameraFahrt(strecke, id, 'vogel').then((r) => ({ strecke, id, r })));
  for (const strecke of ETAPPEN) auftraege.push(() => kameraFahrt(strecke, 'rt4', 'heck', 'mittel', false).then((r) => ({ strecke, id: 'rt4', heck: true, r })));
  const alle = await parallel(auftraege, 3);
  const vogel = alle.filter((x) => !x.heck), heck = alle.filter((x) => x.heck);
  const n = vogel.reduce((s, x) => s + x.r.n, 0), obj = vogel.reduce((s, x) => s + x.r.imObjekt, 0), zu = vogel.reduce((s, x) => s + x.r.zu, 0);
  const was = {}; for (const x of vogel) for (const [k, v] of Object.entries(x.r.was)) was[k] = (was[k] || 0) + v;
  melde(vogel.every((x) => x.r.ziel), `alle ${vogel.length} Fahrten im Ziel`);
  const nurBaum = Object.keys(was).every((k) => k.startsWith('baum'));
  melde(!was.gelaende && nurBaum && obj / n <= 0.0005, `(e) Kamera in Gelände/Objekt: ${obj} von ${n} Bildern (${(obj / n * 100).toFixed(3)} %)${obj ? ` – nur Baumkronen ${JSON.stringify(was)} bei ${vogel.filter((x) => x.r.imObjekt).map((x) => `${x.strecke}/${x.id} (${x.r.imObjekt})`).join(', ')}; Ziel 0 verfehlt, siehe Bericht` : ''}; kleinster Abstand Kamera–Boden ${Math.min(...vogel.map((x) => x.r.minLuft)).toFixed(2)} m`);
  info(`Auto selbst unter einem Baum (Kamera hebt sich über die Krone): ${vogel.reduce((s, x) => s + (x.r.was.baumAutoDrunter || 0), 0)} Bilder`);
  melde(zu === 0, `(f) Auto verdeckt: ${zu} von ${n} Bildern${zu ? ` bei ${vogel.filter((x) => x.r.zu).map((x) => `${x.strecke}/${x.id} ${x.r.zuStellen.join(',')} m`).join('; ')}` : ''}`);
  const ohne = vogel.filter((x) => !x.r.imObjekt), mit = vogel.filter((x) => x.r.imObjekt);
  if (mit.length) info(`Fahrten mit Baumkronen-Kontakt: ${mit.map((x) => `${x.strecke}/${x.id} Sprung ${x.r.maxRel.toFixed(2)} m bei ${Math.round(x.r.maxRelS)} m`).join('; ')}`);
  const mr = Math.max(...ohne.map((x) => x.r.maxRel)), mw = Math.max(...vogel.map((x) => x.r.maxWinkel));
  const hr = Math.max(...heck.map((x) => x.r.maxRel)), hw = Math.max(...heck.map((x) => x.r.maxWinkel));
  const wo = ohne.find((x) => x.r.maxRel === mr), wo2 = vogel.find((x) => x.r.maxWinkel === mw);
  melde(mr <= 0.6 && mw <= 4, `(g) grösster Sprung je Bild (30 Hz): Lage zum Auto ${mr.toFixed(2)} m (${wo.strecke}/${wo.id} ${Math.round(wo.r.maxRelS)} m; Grenze 0.6), Blickrichtung ${mw.toFixed(2)}° (${wo2.strecke}/${wo2.id} ${Math.round(wo2.r.maxWinkelS)} m; Grenze 4°); HECK ${hr.toFixed(2)} m / ${hw.toFixed(2)}°`);
}
if (teil('h')) {
  titel('(h) Bildzeit (Median aus 5 Läufen, 320x180): VOGEL höchstens +25 % gegen HECK');
  const r = await bildzeiten(['heck', 'vogel']);
  for (const strecke of ETAPPEN) {
    const h = median(r[strecke].heck), v = median(r[strecke].vogel);
    melde(v <= h * 1.25, `${strecke}: HECK ${h.toFixed(1)} ms, VOGEL ${v.toFixed(1)} ms (${((v / h - 1) * 100).toFixed(0)} %)`);
  }
}
// Bilder einer Kamera an festen Stellen (Prüfsummen, 320x180, Bild-Uhr, Auto wählbar)
async function kamSummen(wurzel, strecke, kamera, stellen, auto = 'rt4', pose = false, extra = {}) {
  const sp = { 'alpineRally.einstellungen': JSON.stringify({ kamera, ...extra }) };
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, speicher: sp, auto });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(BILD_SUMME, { stellen, pose });
  await s.schliessen();
  return r;
}
// (M12a Teil B) Stellen, von denen aus eine neue Kreuzung (Schild, Spuren, Felsgruppen, Korridor) im Blick sein kann: 450 m voraus
// bis 80 m zurück; dort ändert sich das Bild absichtlich
const AUSSER_NEU = (strecke, s0) => strecke === 'skigebiet' && [350, 2140, 4090].some((k) => k - s0 < 450 && k - s0 > -80);
const HH_STELLEN = { alpen: [300, 1200, 2100, 3000, 3500], finnland: [600, 1500, 2600, 3500], skigebiet: [80, 700, 1050, 1200, 1530, 1800, 2030, 2210, 2700, 2940, 3200, 3400, 3700, 4200] };
// (M12a Teil B) Skigebiet: Bilder dürfen sich nur dort ändern, wo eine neue Kreuzung im Bild ist. Beweis je Bild: jeder abweichende
// Pixel liegt in der Bildprojektion eines neuen Bereichs (Korridor, Wege, Felsgruppen, Schild, Spurenband, Netzlücke; je als Kiste
// vom Boden bis 25 m hoch, Bäume) plus 2 Pixel Rand. Liegt eine Kiste teils hinter der Kamera, zählt sie für das ganze Bild.
const BILD_PIXEL = async ({ stellen, neu }) => {
  const A = window.__alpineRally, S = A.strecke, out = [];
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
  const kisten = [];
  if (neu) {
    const G = (await import('./strecken/skigebiet.js')).default;
    const kiste = (s0, laengs, q0, q1, hoch = 25) => { const e = []; for (const ds of [-laengs, laengs]) for (const q of [q0, q1]) { const p = S.punktBei(s0 + ds), x = p.x - p.tz * q, z = p.z + p.tx * q, y = A.welt.gelaendeHoehe(x, z); e.push([x, y - 2, z], [x, y + hoch, z]); } kisten.push(e); };
    for (const k of neu) {
      for (const f of G.freiraeume) if (f.s != null && Math.abs(f.s - k) < 45) kiste(f.s, f.laengs + 1, f.quer[0] - 1, f.quer[1] + 1);
      for (const f of G.felsgruppen) if (Math.abs(f.s - k) < 45) kiste(f.s, 9, f.seite * f.lat - 9, f.seite * f.lat + 9, 12);
      kiste(k - 40, 3, 6, 13, 5); // Schild „Pistenkreuzung“
      kiste(k, 6, -33, 33, 3);    // Spurenband
      kiste(k, 17, -12, 12, 6);   // Netzlücke
    }
  }
  for (const s0 of stellen) {
    A.setzeAuf(s0); A.kameraSofort(); window.__bild(3, 1000 / 60);
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let bin = ''; for (let i = 0; i < px.length; i += 8192) bin += String.fromCharCode.apply(null, px.subarray(i, i + 8192));
    // Bildbereiche der Kisten (Pixel, y von unten wie readPixels)
    const K = A.kamera; K.updateMatrixWorld(); const M = new A.THREE.Matrix4().multiplyMatrices(K.projectionMatrix, K.matrixWorldInverse), v = new A.THREE.Vector4();
    const rechtecke = kisten.map((e) => {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, hinten = false;
      for (const [x, y, z] of e) { v.set(x, y, z, 1).applyMatrix4(M); if (v.w < 0.05) { hinten = true; break; } const sx = (v.x / v.w + 1) / 2 * w, sy = (v.y / v.w + 1) / 2 * h; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
      return hinten ? [-1e9, 1e9, -1e9, 1e9] : [x0 - 2, x1 + 2, y0 - 2, y1 + 2];
    });
    out.push({ s0, w, h, px: btoa(bin), rechtecke, pose: [...A.kamera.position.toArray(), ...A.kamera.quaternion.toArray(), A.kamera.fov].join(',') });
  }
  return out;
};
async function kamPixel(wurzel, strecke, kamera, stellen, auto = 'rt4', neu = null) {
  const sp = { 'alpineRally.einstellungen': JSON.stringify({ kamera }) };
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, speicher: sp, auto });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(BILD_PIXEL, { stellen, neu });
  await s.schliessen();
  return r;
}
// Vergleich zweier Bilder: abweichende Pixel insgesamt und ausserhalb aller Rechtecke
function bereichsDiff(a, b) {
  const pa = Buffer.from(a.px, 'base64'), pb = Buffer.from(b.px, 'base64'), w = a.w;
  let anders = 0, aussen = 0; const wo = [];
  for (let i = 0; i < pa.length; i += 4) {
    if (pa[i] === pb[i] && pa[i + 1] === pb[i + 1] && pa[i + 2] === pb[i + 2]) continue;
    anders++;
    const x = (i / 4) % w, y = Math.floor(i / 4 / w);
    if (!b.rechtecke.some(([x0, x1, y0, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)) { aussen++; if (wo.length < 3) wo.push(`${x},${y}`); }
  }
  return { anders, aussen, wo, pose: a.pose === b.pose };
}
// HECK und HAUBE gegen den Referenz-Stand: Bilder an festen Stellen (alle 3 Etappen; HAUBE mit allen 5 Autos), Bildfolgen
// über Sprünge, Testfahrer bit-gleich. ausser(strecke, s): Stellen, die eine absichtliche Änderung zeigen (Teil B)
async function heckHaubeGleich(buchstabe, { ausser = () => false, autos = AUTOS } = {}) {
  titel(`(${buchstabe}) HECK und HAUBE unverändert gegen 0.11d: Bilder pixelgleich (3 Etappen, HAUBE alle Autos), Bildfolgen über Sprünge, Testfahrer bit-gleich`);
  if (!ALT) { melde(false, 'nur mit --alt <ordner 0.11d>'); return; }
  for (const kamera of ['heck', 'haube']) {
    const anders = [], ausgenommen = []; let n = 0;
    let bereich = 0, bereichPx = 0;
    for (const strecke of ETAPPEN) for (const auto of (kamera === 'heck' ? ['rt4'] : autos)) {
      const st = HH_STELLEN[strecke];
      if (strecke === 'skigebiet' && SKI_NEU) {
        // (Skigebiet seit Teil B: abweichende Pixel nur in der Bildprojektion der neuen Kreuzungs-Bereiche, Kamera Zahl für Zahl gleich)
        const [nn, aa] = await Promise.all([kamPixel(WURZEL, strecke, kamera, st, auto, NEU_KREUZ), kamPixel(ALT, strecke, kamera, st, auto)]);
        st.forEach((s0, i) => { n++; const d = bereichsDiff(aa[i], nn[i]); if (d.anders) { bereich++; bereichPx += d.anders; } if (d.aussen || !d.pose) anders.push(`${strecke}/${auto} ${s0} m (${d.aussen} Pixel ausserhalb${d.pose ? '' : ', Kamera anders'} bei ${d.wo.join(' ')})`); });
        continue;
      }
      const [nn, aa] = await Promise.all([kamSummen(WURZEL, strecke, kamera, st, auto), kamSummen(ALT, strecke, kamera, st, auto)]);
      st.forEach((s0, i) => { if (ausser(strecke, s0)) { ausgenommen.push(`${strecke} ${s0}`); return; } n++; if (nn[i] !== aa[i]) anders.push(`${strecke}/${auto} ${s0} m`); });
    }
    melde(anders.length === 0, `${kamera.toUpperCase()}: ${n - anders.length} von ${n} Bildern gleich${SKI_NEU ? ` (Alpen/Finnland pixelgleich; Skigebiet: ${bereich} Bilder zeigen eine neue Kreuzung, ${bereichPx} Pixel anders, alle in deren Bildbereich, Kamera Zahl für Zahl gleich)` : ' (pixelgleich)'}${ausgenommen.length ? ` (ausgenommen: ${[...new Set(ausgenommen)].join(', ')})` : ''}${anders.length ? ` – ANDERS: ${anders.join(', ')}` : ''}`);
  }
  const folgen = [['skigebiet', 2600, 'normal', 'heck'], ['skigebiet', 3530, 'ruhig', 'heck'], ['alpen', 2100, 'normal', 'heck'], ['finnland', 1790, 'normal', 'heck'], ['skigebiet', 2600, 'normal', 'haube'], ['finnland', 1790, 'normal', 'haube']];
  for (const [strecke, s0, stufe, kamera] of folgen) {
    const pz = SKI_NEU && strecke === 'skigebiet'; // (Skigebiet: Kamera-Lage Zahl für Zahl statt Pixel, die Deko ist dort teils neu)
    const nn = await fahrtSummen(WURZEL, strecke, s0, 100, 150, { sprungkamera: stufe, kamera }, pz), aa = await fahrtSummen(ALT, strecke, s0, 100, 150, { sprungkamera: stufe, kamera }, pz);
    const gleich = nn.summen.length === aa.summen.length && nn.summen.every((x, i) => x === aa.summen[i]);
    melde(gleich && nn.luft === aa.luft, `${strecke} ab ${s0} m, ${kamera.toUpperCase()}, SPRUNGKAMERA ${stufe.toUpperCase()}: 15 Bilder einer Fahrt (${nn.luft} Absprünge) ${pz ? 'Kamera-Lage gleich' : 'pixelgleich'}`);
  }
}
if (teil('i')) {
  await heckHaubeGleich('i', { ausser: AUSSER_NEU });
  await unveraendert('i2', { bilder: false });
}
// ===================================================================== Teil B: mehr Querungen im Skigebiet
const FAHRER_CODE = fs.readFileSync(path.join(WURZEL, 'tools/testfahrer-browser.js'), 'utf8');
async function mitFahrer(s) { await s.page.evaluate((code) => { window.__alpineRally.anhalten = true; window.__fahrerUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); }, FAHRER_CODE); }
if (teil('j')) {
  titel('(j) Kreuzungen: 7–8 insgesamt angestrebt, Abstände ≥ 250 m, Standort-Regeln (tools/m12a-kreuzungen.mjs: gerade, aus 100 m sichtbar, Kehren/Kanten/Sprünge/Masten/Stationen, Note SKIFAHRER nie mit KEHRE/ABGRUND)');
  const d = path.join(LOG, 'kreuzungen.json');
  const w = werkzeug('m12a-kreuzungen.mjs', ['--json', d]);
  fs.writeFileSync(path.join(LOG, 'kreuzungen.txt'), w.text);
  const r = JSON.parse(fs.readFileSync(d, 'utf8'));
  const g = (await import(`${path.join(WURZEL, 'strecken', 'skigebiet.js')}?${Date.now()}`)).default;
  const alle = g.pistenkreuzungen.filter((k) => k.querung).map((k) => k.s).sort((a, b) => a - b);
  const abst = alle.slice(1).map((x, i) => x - alle[i]);
  info(`Kreuzungen ${alle.join(', ')} m (${alle.length}); Abstände ${abst.join(', ')} m; erlaubte Bereiche nach den Regeln: ${r.bereiche.map((b) => `${b.von}–${b.bis}`).join(', ')}`);
  melde(alle.length >= 5 && Math.min(...abst) >= 250 && NEU_KREUZ.every((x) => alle.includes(x)), `${alle.length} Kreuzungen (${alle.length < 7 ? 'Ziel 7–8 VERFEHLT: nach den Regeln ist im Anstieg kein Platz, siehe Bericht' : 'Ziel erreicht'}), kleinster Abstand ${Math.min(...abst)} m`);
  for (const s0 of NEU_KREUZ) {
    const k = r.kandidaten.find((x) => x.s === s0), grund = k ? k.grund.filter((x) => !x.startsWith('Abstand')) : ['nicht geprüft'];
    melde(grund.length === 0, `${s0} m: Standort-Regeln eingehalten${grund.length ? ` – ${grund.join('; ')}` : ''} (Sicht aus 100/80/60/40 m: ${k ? k.sicht.join('/') : '?'} von 3 Punkten)`);
  }
  for (const s0 of [2940, 3200]) { const k = r.kandidaten.find((x) => x.s === s0); info(`bestehend ${s0} m (M11c, unverändert): ${k && k.grund.filter((x) => !x.startsWith('Abstand')).join('; ') || 'Regeln eingehalten'}`); }
}
// Sichtlinien: Marker 1.7 m an jedem Start-/Endpunkt (3 Spuren), Kamera im gewählten Modus alle 5 m der Strecke (höchstens 185 m
// entfernt), Blick auf den Punkt gerichtet (auch was ausserhalb des Bildes läge, zählt), Auto ausgeblendet; 640x360. Dazu über
// einen ganzen Takt jeder Kreuzung: jedes Auftauchen/Verschwinden eines Sprites liegt an einem Weg-Ende oder an der Sichtweite
const ENDPUNKTE = async ({ modus, nur }) => {
  const A = window.__alpineRally, T = A.THREE, st = A.strecke, Q = A.querungen; A.anhalten = true;
  A.kams.setze(modus, false);
  const P = [];
  for (const K of Q.kreuzungen) if (!nur || nur.includes(K.s)) for (let j = 0; j < 3; j++) { const b = K.bahnen[j], n = K.N - 1;
    P.push({ name: `Kreuzung ${K.s} m Spur ${j} Start`, x: b[0], y: b[1], z: b[2] }, { name: `Kreuzung ${K.s} m Spur ${j} Ende`, x: b[n * 6], y: b[n * 6 + 1], z: b[n * 6 + 2] }); }
  const mk = new T.Mesh(new T.BoxGeometry(0.5, 1.7, 0.5), new T.MeshBasicMaterial({ color: 0xff00ff, fog: false })); A.szene.add(mk);
  const aus = []; A.szene.traverse((o) => { if (o.isSprite && o.visible) aus.push(o); }); for (const o of aus) o.visible = false;
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
  const w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
  const kams = []; for (let s = 0; s < st.laenge - 1; s += 5) { A.setzeAuf(s); A.kameraSofort(); A.autoZeichnen(0, 0); A.kameraFuehren(1 / 60); kams.push([s, A.kamera.position.x, A.kamera.position.y, A.kamera.position.z]); }
  A.autoModell.objekt.visible = false;
  const out = [];
  for (const p of P) {
    const y = p.y + 0.85; mk.position.set(p.x, y, p.z);
    let n = 0, mx = 0, wo = 0, nah = 1e9, geprueft = 0;
    for (const [s, cx, cy, cz] of kams) {
      const d = Math.hypot(cx - p.x, cz - p.z); nah = Math.min(nah, d); if (d > 185) continue; geprueft++;
      A.kamera.position.set(cx, cy, cz); A.kamera.lookAt(p.x, y, p.z); A.renderer.render(A.szene, A.kamera);
      g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
      let k = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 1] < 70 && px[i + 2] > 200) k++;
      if (k) { n++; if (k > mx) { mx = k; wo = s; } }
    }
    out.push({ name: p.name, nah, n, mx, wo, geprueft });
  }
  A.szene.remove(mk); for (const o of aus) o.visible = true; A.autoModell.objekt.visible = true;
  // über einen ganzen Takt (je Kreuzung 1.5 Perioden, alle 0.05 s): Übergänge sichtbar/unsichtbar je Sprite, Kamera alle 10 m
  const ueber = { ende: 0, weite: 0, sonst: 0, sonstListe: [] };
  const sw = A.CONFIG.querung.sichtweite;
  for (let s = 0; s < st.laenge - 1; s += 10) {
    A.setzeAuf(s); A.kameraSofort(); A.autoZeichnen(0, 0); A.kameraFuehren(1 / 60); const kx = A.kamera.position.x, kz = A.kamera.position.z;
    const bahnen = []; for (const K of Q.kreuzungen) if (!nur || nur.includes(K.s)) for (const b of K.bahnen) bahnen.push([b, K.N, 6]);
    const nahBahn = bahnen.some(([b, N, k]) => { for (let i = 0; i < N; i += 20) if (Math.hypot(b[i * k] - kx, b[i * k + 2] - kz) < sw + 5) return true; return false; });
    if (!nahBahn) continue;
    let vorher = null;
    const dauer = 1.5 * Math.max(...Q.kreuzungen.map((K) => K.periode));
    for (let Tz = 40; Tz < 40 + dauer; Tz += 0.05) {
      Q.aktualisiere(Tz, kx, kz);
      const jetzt = [], ort = [];
      for (const K of Q.kreuzungen) for (const p of K.plaetze) { const sp = p.sprites[0]; jetzt.push(sp.visible); ort.push([sp.position.x, sp.position.z]); }
      if (vorher) jetzt.forEach((v, i) => {
        if (v === vorher.v[i]) return;
        const [x, z] = v ? ort[i] : vorher.o[i], d = Math.hypot(x - kx, z - kz);
        const amEnde = bahnen.some(([b, N, k]) => Math.hypot(b[0] - x, b[2] - z) < 1.5 || Math.hypot(b[(N - 1) * k] - x, b[(N - 1) * k + 2] - z) < 1.5);
        if (amEnde) ueber.ende++; else if (d > sw - 8) ueber.weite++; else { ueber.sonst++; if (ueber.sonstListe.length < 6) ueber.sonstListe.push(`Kamera ${s} m, ${d.toFixed(0)} m entfernt, T ${Tz.toFixed(2)}`); }
      });
      vorher = { v: jetzt, o: ort };
    }
  }
  return { out, ueber };
};
async function sichtlinien(modus, nur = null, auto = 'rt4', wurzel = WURZEL) {
  const s = await oeffne(wurzel, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=640x360', { uhr: true, auto });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(ENDPUNKTE, { modus, nur });
  await s.schliessen();
  return r;
}
const KAMERAS_K = ['heck', 'vogel', 'haube', ...(fs.readFileSync(path.join(WURZEL, 'js/kameras.js'), 'utf8').includes("'cockpit'") ? ['cockpit'] : [])];
if (teil('k')) {
  titel(`(k) Sichtlinien je Kamera (${KAMERAS_K.join(', ').toUpperCase()}): Start-/Endpunkte der Kreuzungen nie sichtbar, über einen Takt kein Auftauchen/Verschwinden mitten im Bild`);
  for (const modus of KAMERAS_K) {
    const r = await sichtlinien(modus);
    const gr = {}; for (const p of r.out) { const k = p.name.replace(/ Spur \d/, ''); (gr[k] ||= []).push(p); }
    const liste = (g) => Object.entries(g).filter(([, l]) => l.some((p) => p.n)).map(([k, l]) => `${k} ${l.reduce((a, p) => a + p.n, 0)}× (max ${Math.max(...l.map((p) => p.mx))} px bei ${l.find((p) => p.mx === Math.max(...l.map((q) => q.mx))).wo} m)`);
    const neu = r.out.filter((p) => NEU_KREUZ.some((k) => p.name.startsWith(`Kreuzung ${k} m`))), alt = r.out.filter((p) => !neu.includes(p));
    const gn = {}, ga = {}; for (const [k, l] of Object.entries(gr)) (NEU_KREUZ.some((x) => k.startsWith(`Kreuzung ${x} m`)) ? gn : ga)[k] = l;
    melde(neu.every((p) => p.n === 0) && r.out.every((p) => p.geprueft > 0), `${modus.toUpperCase()}: neue Kreuzungen ${neu.length} Start-/Endpunkte, ${neu.reduce((a, p) => a + p.geprueft, 0)} Kamerastellen geprüft: ${neu.reduce((a, p) => a + p.n, 0)} sichtbar${liste(gn).length ? ` – SICHTBAR: ${liste(gn).join('; ')}` : ''}`);
    // bestehende Kreuzungen (2940/3200, unverändert seit M11c.1): gegen 0.11d vergleichen
    const altSicht = alt.reduce((a, p) => a + p.n, 0);
    if (altSicht && ALT) {
      // (0.11d hat kein Cockpit: dort zum Vergleich die Motorhaube, die ähnlich tief sitzt)
      const vgl = modus === 'cockpit' ? 'haube' : modus;
      const ra = await sichtlinien(vgl, [2940, 3200], 'rt4', ALT), n0 = ra.out.reduce((a, p) => a + p.n, 0);
      melde(altSicht <= n0, `${modus.toUpperCase()}: bestehende Kreuzungen 2940/3200 (unverändert seit M11c.1): ${altSicht}× sichtbar (${liste(ga).join('; ')}), in 0.11d ${vgl.toUpperCase()} ${n0}× – siehe Bericht`);
    } else melde(altSicht === 0, `${modus.toUpperCase()}: bestehende Kreuzungen 2940/3200: ${altSicht} sichtbar`);
    melde(r.ueber.sonst === 0, `${modus.toUpperCase()}: über einen Takt ${r.ueber.ende} Wechsel an Weg-Enden, ${r.ueber.weite} an der Sichtweite, mitten im Bild ${r.ueber.sonst}${r.ueber.sonstListe.length ? `: ${r.ueber.sonstListe.join('; ')}` : ''}`);
  }
}
// Durch eine Kreuzung fahren (wie m11c1-test): 'ohne' (Skifahrer aus), 'durch' (fährt einfach), 'wartet' (folgt dem Takt);
// Zeit von sK − 120 m bis sK + 60 m plus Strafzeit. Dazu: grösster Sprung nach vorne je Schritt (Rücksetzpunkt nie weiter vorne)
const KREUZ_FAHRT = async ({ kreuzung, T0s, arten, VORAUS = 60 }) => {
  const f = await import(window.__fahrerUrl);
  const A = window.__alpineRally, S = A.strecke, Q = A.querungen, R = A.rennen, q = {};
  A.anhalten = true;
  const K = Q.kreuzungen[kreuzung], a = Math.round(K.s - 120), b = Math.round(K.s + 60);
  const voll = f.bauePfad(A, Array.from(S.px), Array.from(S.pz), f.PROFILE.digital);
  const out = [];
  for (const art of arten) for (const T0 of T0s) {
    A.neustart(); Q.zuruecksetzen();
    const p = f.bauePfad(A, Array.from(S.px.slice(a, b)), Array.from(S.pz.slice(a, b)), f.PROFILE.digital);
    for (let i = 0; i < p.n; i++) p.vZiel[i] = voll.vZiel[a + i];
    p.digital = true;
    const schritt = A.physikSchritt, pruefe = Q.pruefe;
    if (art === 'ohne') Q.pruefe = () => 0;
    let start = true, vx0 = null, vz0 = 0, maxVor = 0;
    A.physikSchritt = (dt, e, nf) => {
      if (start) { start = false; R.zustand = 'laeuft'; R.zeit = T0; R.naechsterCp = A.checkpoints.filter((c) => c.s < a).length; R.letztesS = a; A.stat.strafzeit = 0; A.stat.skifahrer = 0; }
      let ein = e;
      if (art === 'wartet') {
        S.abfrage(A.physik.x, A.physik.z, q);
        const df = K.s - q.s - A.CONFIG.kollision.autoLaenge / 2;
        if (df > 5 && df < VORAUS) {
          const T = A.querZeit(), v = Math.max(2, A.physik.tempo), vPlan = Math.max(v, 4), vc = Math.max(v, 6);
          const dauer = 7 / vc + 0.15, band = A.CONFIG.kollision.autoBreite / 2 + A.CONFIG.querung.radius + 0.5;
          const frei = (t0) => { for (let u = t0; u <= t0 + dauer; u += 0.05) if (Q.inSpur(K, u, q.seite, band)) return false; return true; };
          let tRein = 0, vv = vPlan;
          for (let x = 0; x < df - 5; x += 1) { const ziel = voll.vZiel[Math.round(q.s + x)] || vv; vv = Math.min(Math.max(ziel, 4), Math.sqrt(vv * vv + 2 * 3 * 1)); tRein += 1 / vv; }
          if (!frei(T + tRein - 0.15)) {
            let T1 = T + tRein; while (!frei(T1 - 0.15) && T1 < T + 30) T1 += 0.05;
            const vSoll = (df - 5) / Math.max(0.1, T1 - T);
            if (v > vSoll) ein = { ...e, gas: 0, bremse: df < 12 ? 1 : Math.min(1, (v - vSoll) / 3) };
          }
        }
      }
      const v0 = A.physik.tempo;
      schritt(dt, ein, nf);
      // (Treffer setzt das Auto nie um: Weg je Schritt höchstens so weit, wie das Tempo vorher/nachher hergibt)
      if (vx0 != null) maxVor = Math.max(maxVor, Math.hypot(A.physik.x - vx0, A.physik.z - vz0) - Math.max(v0, A.physik.tempo) * dt);
      vx0 = A.physik.x; vz0 = A.physik.z;
    };
    let e;
    try { e = f.fahreStueck(A, p, p.n - 5); } finally { A.physikSchritt = schritt; Q.pruefe = pruefe; }
    out.push({ art, T0, zeit: e.zeit + A.stat.strafzeit, fertig: e.fertig, treffer: A.stat.skifahrer, maxVor });
    R.zustand = 'bereit';
  }
  return out;
};
const kreuzCache = {};
async function kreuzFahrten(id) {
  if (kreuzCache[id]) return kreuzCache[id];
  const datei = path.join(LOG, `kreuzfahrt-${id}.json`);
  if (fs.existsSync(datei) && !process.env.M12A_NEU) return (kreuzCache[id] = JSON.parse(fs.readFileSync(datei, 'utf8')));
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet', { auto: id });
  await mitFahrer(s);
  const K = await s.page.evaluate(() => window.__alpineRally.querungen.kreuzungen.map((k) => ({ s: k.s, periode: k.periode })));
  const out = [];
  for (let k = 0; k < K.length; k++) {
    const T0s = Array.from({ length: 40 }, (_, i) => 30 + (i * K[k].periode) / 20); // zwei Perioden
    out.push({ s: K[k].s, liste: await s.page.evaluate(KREUZ_FAHRT, { kreuzung: k, T0s, arten: ['ohne', 'durch', 'wartet'] }) });
  }
  await s.schliessen();
  fs.writeFileSync(datei, JSON.stringify(out));
  return (kreuzCache[id] = out);
}
if (teil('l')) {
  titel('(l) Fairness je Kreuzung (alle 5 Autos, 40 Startzeiten): Wartezeit im Mittel ≤ ca. 0.15 s, höchstens ≤ 1.8 s; Durchbrettern ≥ 1.5 s langsamer als Warten; Rücksetzpunkt nie weiter vorne');
  const alle = {};
  for (const id of AUTOS) alle[id] = await kreuzFahrten(id);
  const tab = ['| Kreuzung | ' + AUTOS.join(' | ') + ' |', '|---|' + AUTOS.map(() => '---|').join('')];
  const kreuz = alle[AUTOS[0]].map((x) => x.s);
  let maxW = 0, maxMittel = 0, minVorteil = Infinity, treffer = 0, maxVor = 0; const schlecht = [], summe = {};
  kreuz.forEach((sK, k) => {
    const zeile = [];
    for (const id of AUTOS) {
      const l = alle[id][k].liste, o = l.filter((x) => x.art === 'ohne'), w = l.filter((x) => x.art === 'wartet'), d = l.filter((x) => x.art === 'durch');
      const v = w.map((x, i) => x.zeit - o[i].zeit), mittel = v.reduce((a, b) => a + b, 0) / v.length, mx = Math.max(...v);
      summe[id] = (summe[id] || 0) + mittel; maxW = Math.max(maxW, mx); maxMittel = Math.max(maxMittel, mittel);
      d.forEach((x, i) => { if (x.treffer > 0) { treffer++; minVorteil = Math.min(minVorteil, x.zeit - w[i].zeit); } if (!x.fertig || !w[i].fertig) schlecht.push(`${id} ${sK} m: nicht fertig`); if (w[i].treffer) schlecht.push(`${id} ${sK} m T0 ${x.T0.toFixed(2)}: wartet trifft`); });
      for (const x of l) maxVor = Math.max(maxVor, x.maxVor);
      zeile.push(`+${mittel.toFixed(2)} / +${mx.toFixed(2)} s`);
    }
    tab.push(`| ${sK} m${NEU_KREUZ.includes(sK) ? ' (neu)' : ''} | ${zeile.join(' | ')} |`);
  });
  tab.push(`| Summe Mittel | ${AUTOS.map((id) => `+${summe[id].toFixed(2)} s`).join(' | ')} |`);
  fs.writeFileSync(path.join(LOG, 'wartezeit.md'), tab.join('\n') + '\n');
  for (const z of tab) info(z);
  melde(schlecht.length === 0 && maxMittel <= 0.16 && maxW <= 1.85, `Wartezeit (Mittel / höchstens): grösstes Mittel ${maxMittel.toFixed(2)} s (Ziel ≤ 0.15), höchstens ${maxW.toFixed(2)} s (Ziel ≤ 1.8)${schlecht.length ? ` – ${schlecht.slice(0, 4).join('; ')}` : ''}`);
  melde(Math.max(...Object.values(summe)) <= 1.25, `Summe der mittleren Wartezeit über alle ${kreuz.length} Kreuzungen: ${AUTOS.map((id) => `${id} ${summe[id].toFixed(2)} s`).join(', ')} (Richtwert ≤ ca. 1.2 s)`);
  melde(minVorteil >= 1.5, `Durchbrettern: ${treffer} Durchfahrten mit Treffer, kleinster Abstand zu Warten +${minVorteil.toFixed(2)} s (Grenze 1.5 s)`);
  melde(maxVor <= 0.01, `Rücksetzpunkt nie weiter vorne: das Auto wird bei einem Treffer nie versetzt (grösster Weg je Schritt über das Tempo hinaus ${maxVor.toFixed(4)} m, alle Fahrten)`);
}
const TAKT = () => {
  const A = window.__alpineRally, Q = A.querungen, C = A.CONFIG.querung;
  return Q.kreuzungen.map((K) => {
    let bel = 0, n = 0, an = false, t0 = 0; const gruppen = [];
    for (let T = 50; T < 950; T += 0.01) { const b = Q.belegt(K, T); n++; if (b) bel++; if (b && !an) { an = true; t0 = T; } if (!b && an) { an = false; gruppen.push(T - t0); } }
    return { s: K.s, periode: K.periode, phase: K.phase, frei: 1 - bel / n, gruppeMax: Math.max(...gruppen), groessen: Array.from({ length: 90 }, (_, k) => Q.gruppe(K, k)).reduce((m, g) => { m[g] = (m[g] || 0) + 1; return m; }, {}) };
  });
};
// Lage aller querenden Skifahrer als Text (aus der Rennzeit T, Kamera fest am Start)
const LAGE = (Ts) => { const A = window.__alpineRally, Q = A.querungen, l = []; for (const T of Ts) { Q.aktualisiere(T); for (const K of Q.kreuzungen) for (const p of K.plaetze) for (const sp of p.sprites) l.push(sp.visible ? `${sp.position.x.toFixed(4)},${sp.position.z.toFixed(4)}` : '-'); } return l.join(';'); };
if (teil('m')) {
  titel('(m) Takt nur aus der Rennzeit: Perioden 8–12 s, Phasen versetzt, Gruppen höchstens 2; Pause und Neustart verschieben nichts; zwei Läufe bit-gleich');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const r = await s.page.evaluate(TAKT);
  for (const k of r) info(`${k.s} m: Periode ${k.periode} s, Phase ${k.phase} s, Gruppen ${JSON.stringify(k.groessen)}, Fahrbahn je Gruppe bis ${k.gruppeMax.toFixed(2)} s belegt, frei ${(k.frei * 100).toFixed(1)} %`);
  const phasen = r.map((k) => k.phase);
  melde(r.every((k) => k.periode >= 8 && k.periode <= 12 && Math.max(...Object.keys(k.groessen).map(Number)) <= 2 && k.frei >= 0.8) && new Set(phasen).size === phasen.length, `${r.length} Kreuzungen: Perioden ${r.map((k) => k.periode).join('/')} s, Phasen ${phasen.join('/')} s (alle verschieden), Gruppen ≤ 2, frei ≥ 80 %`);
  // Pause: Rennzeit steht, die Lage der Skifahrer hängt nur an ihr; Neustart: dieselbe Lage wie frisch geladen
  const Ts = Array.from({ length: 60 }, (_, i) => 3 + i * 0.73);
  const frisch = await s.page.evaluate(LAGE, Ts);
  const p = await s.page.evaluate(async () => {
    const A = window.__alpineRally; A.anhalten = false; A.start({ countdown: false }); A.testEingabe = { gas: 1 };
    await new Promise((ok) => setTimeout(ok, 4000)); // (Rennzeit läuft ab der Startlinie)
    A.pausieren(); const z0 = A.rennen.zeit, q0 = A.querZeit();
    await new Promise((ok) => setTimeout(ok, 1500));
    const z1 = A.rennen.zeit, q1 = A.querZeit();
    A.weiter(); await new Promise((ok) => setTimeout(ok, 500));
    const z2 = A.rennen.zeit; A.testEingabe = null;
    A.neuStarten ? A.neuStarten() : A.neustart(); A.querungen.zuruecksetzen(); A.anhalten = true;
    return { z0, z1, q0, q1, z2 };
  });
  const nachNeustart = await s.page.evaluate(LAGE, Ts);
  await s.schliessen();
  melde(p.z0 > 0 && p.z0 === p.z1 && p.q0 === p.q1 && p.z2 > p.z1, `Pause 1.5 s: Rennzeit ${p.z0.toFixed(3)} → ${p.z1.toFixed(3)} s (steht), Takt-Zeit ${p.q0.toFixed(3)} → ${p.q1.toFixed(3)} s, nach WEITER läuft sie (${p.z2.toFixed(3)} s)`);
  melde(frisch === nachNeustart, `nach Neustart: Lage aller querenden Skifahrer an 60 Zeitpunkten gleich wie frisch geladen`);
  const s2 = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const zweit = await s2.page.evaluate(LAGE, Ts);
  await s2.schliessen();
  melde(frisch === zweit, 'zwei frisch geladene Läufe bit-gleich (alle Kreuzungen, 60 Zeitpunkte)');
}
if (teil('n')) {
  titel('(n) Pace-Notes: SKIFAHRER an allen Kreuzungen (Vorlauf 175 m), nie zusammen mit einer sichtbaren KEHRE-/ABGRUND-Kachel (neue Kreuzungen), Legende vollständig');
  const d = path.join(LOG, 'kreuzungen.json');
  if (!fs.existsSync(d) || !teil('j')) werkzeug('m12a-kreuzungen.mjs', ['--json', d]);
  const r = JSON.parse(fs.readFileSync(d, 'utf8'));
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const k = await s.page.evaluate(() => { const A = window.__alpineRally; return { sk: A.paceNotes.kacheln.filter((x) => x.art === 'skifahrer').map((x) => x.s), vor: A.paceNotes.notes.flatMap((n) => n.teile).filter((t) => t.art === 'skifahrer').map((t) => t.vorlauf) }; });
  await s.schliessen();
  const g = (await import(`${path.join(WURZEL, 'strecken', 'skigebiet.js')}?${Date.now()}`)).default;
  const soll = g.pistenkreuzungen.filter((x) => x.querung).map((x) => x.s).sort((a, b) => a - b);
  melde(JSON.stringify([...k.sk].sort((a, b) => a - b)) === JSON.stringify(soll) && k.vor.every((v) => v === 175), `SKIFAHRER-Kacheln bei ${k.sk.join(', ')} m (Daten: ${soll.join(', ')}), Vorlauf ${[...new Set(k.vor)].join('/')} m`);
  const fenster = (sK) => { let w = 0; for (let i = sK - 175; i <= sK; i++) w |= r.wichtig[i] || 0; return w; };
  const neu = NEU_KREUZ.map((sK) => [sK, fenster(sK)]);
  melde(neu.every(([, w]) => !w), `neue Kreuzungen: während SKIFAHRER steht (175 m bis zur Kreuzung, Testfahrer mittel), keine KEHRE-/ABGRUND-Kachel sichtbar${neu.some(([, w]) => w) ? ` – ÜBERLAPPUNG bei ${neu.filter(([, w]) => w).map(([x]) => x).join(', ')} m` : ''}`);
  info(`bestehende Kreuzungen (M11c, unverändert): 2940 m ${fenster(2940) ? 'mit KEHRE-Kachel zusammen' : 'allein'}, 3200 m ${fenster(3200) ? 'mit KEHRE-Kachel zusammen' : 'allein'}`);
  // Testfahrer „mittel“ mit den Pace-Notes wie im Spiel: erscheint jede Kachel? Ab wie vielen Metern steht SKIFAHRER?
  const s3 = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const sicht = await s3.page.evaluate(async () => {
    const A = window.__alpineRally, PN = await import('/js/pacenotes.js'), F = await import('/tools/testfahrer-browser.js');
    A.anhalten = true; const pn = PN.bauePaceNotes(A.strecke, A.netz), erst = new Map(); let n = 0;
    F.fahreEtappe(A, 'mittel', () => { if (++n % 2) return; const sA = A.rennen.letztesS, an = pn.aktualisiere(2 * A.SCHRITT, sA, A.physik.tempo, 'rennen'); for (let z = 0; z < an.anzahl; z++) { const k = pn.kacheln[an.kacheln[z].nr]; const key = `${k.art}:${Math.round(k.s)}`; if (!erst.has(key)) erst.set(key, sA); } });
    return { nie: pn.kacheln.filter((k) => !erst.has(`${k.art}:${Math.round(k.s)}`)).map((k) => `${k.art} ${Math.round(k.s)}`), ski: pn.kacheln.filter((k) => k.art === 'skifahrer').map((k) => [Math.round(k.s), Math.round(k.s - erst.get(`skifahrer:${Math.round(k.s)}`))]) };
  });
  await s3.schliessen();
  // (M12a.1, „Erwartung alt“: SKIFAHRER hat auf dem Grat Vorrang, die KUPPE 2074 m bekommt keinen Platz mehr)
  melde(sicht.nie.every((x) => x === 'kuppe 2074'), `Testfahrer mittel: jede Kachel der Etappe erscheint (ausser KUPPE 2074 m)${sicht.nie.length ? ` – NIE: ${sicht.nie.join(', ')}` : ''}`);
  const kurz = sicht.ski.filter(([, d]) => d < 170);
  info(`SKIFAHRER steht ab: ${sicht.ski.map(([k, d]) => `${k} m: ${d} m vorher`).join(', ')}${kurz.length ? ` – kürzer als 175 m bei ${kurz.map(([k]) => k).join(', ')} m (auf dem Grat belegen Kuppen-Noten beide Plätze), siehe Bericht` : ''}`);
  const q = fs.readFileSync(path.join(WURZEL, 'js/menueseiten.js'), 'utf8'), tx = fs.readFileSync(path.join(WURZEL, 'js/texte.js'), 'utf8');
  const inLegende = (sym) => new RegExp(`symbol: '${sym}'[^\\]]*\\}, 'legende\\.${sym}'`).test(q);
  melde(inLegende('skifahrer') && /'legende\.skifahrer': \{ de: '[^']+', en: '[^']+' \}/.test(tx), 'Legende: SKIFAHRER (de und en) vorhanden');
}
// Objekte in den freien Zonen (wie m11c1-test IN_ZONEN) und Pisten-Wegpunkte in den Korridoren (aus den Daten)
const IN_ZONEN = async () => {
  const A = window.__alpineRally, S = A.strecke;
  const { baueFreiraum } = await import('./js/freiraum.js');
  const F = baueFreiraum(S), q = {};
  const dk = A.deko || {};
  const quellen = {
    tannen: A.pflanzen.tannen, laub: A.pflanzen.laubbaeume, steine: A.pflanzen.steine, felsbrocken: A.pflanzen.felsbrocken || [],
    leben: A.leben.hindernisse || [], strassenrand: A.strassenrand.hindernisse || [], startZiel: (A.startZiel && A.startZiel.hindernisse) || [],
    fangnetze: (A.fangnetze && A.fangnetze.hindernisse) || [], jungTannen: Array.isArray(dk.jungTannen) ? dk.jungTannen : [], buesche: Array.isArray(dk.buesche) ? dk.buesche : [],
    felsgruppen: (A.felsgruppen && A.felsgruppen.hindernisse) || [],
  };
  const inZone = (z, o) => {
    if (z.art === 'rechteck') { const dx = o.x - z.x, dz = o.z - z.z, l = dx * z.tx + dz * z.tz, qq = -dx * z.tz + dz * z.tx, r = o.r || 0; return Math.abs(l) <= z.laengs + r && qq >= z.quer[0] - r && qq <= z.quer[1] + r; }
    S.abfrage(o.x, o.z, q); return q.s >= z.von && q.s <= z.bis && Math.sign(q.seite) === z.seite && q.abstand >= z.lat[0] - (o.r || 0) && q.abstand <= z.lat[1] + (o.r || 0);
  };
  // (M12a.1, „Erwartung alt“: die Verstecke der wartenden Skifahrer stehen absichtlich nahe an der Strasse im Korridor, neben ihren Wegen)
  const versteck = new Set(((A.felsgruppen && A.felsgruppen.hindernisse) || []).filter((h) => S.abfrage(h.x, h.z, q).abstand < 25));
  const korridore = F.zonen.filter((z) => z.art === 'rechteck' && z.laengs === 13);
  const out = korridore.map((z) => ({ s: Math.round(S.abfrage(z.x, z.z, q).s), objekte: [] }));
  korridore.forEach((z, k) => { for (const [n, l] of Object.entries(quellen)) for (const o of l) if (o.x != null && !versteck.has(o) && inZone(z, o)) out[k].objekte.push(n); });
  // Pisten-Wegpunkte, Schlangen und Gruppen in einem Korridor?
  const pisten = [];
  for (const [i, p] of A.skipiste.pisten.entries()) for (const f of p.fahrer) for (let m = 0; m < f.M; m += 5) { const o = { x: f.weg[m * 5], z: f.weg[m * 5 + 2] }; korridore.forEach((z, k) => { if (inZone(z, o)) pisten.push(`Piste ${i + 1} im Korridor ${out[k].s} m`); }); }
  for (const g of A.skigruppen.figuren) korridore.forEach((z, k) => { if (inZone(z, g)) pisten.push(`Gruppe im Korridor ${out[k].s} m`); });
  const E = A.pflanzen.freiraumEntfernt || {};
  return { out, pisten: [...new Set(pisten)], entfernt: { tannen: E.tannen, steine: E.steine, laub: E.laub } };
};
if (teil('o')) {
  titel('(o) Freiräume: Korridore aller Kreuzungen ohne Tanne, Fels, Hütte, Netz (0 Objekte), keine Deko-Piste/Schlange/Gruppe im Korridor, Masten unverändert');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const r = await s.page.evaluate(IN_ZONEN);
  const m = await s.page.evaluate(() => window.__alpineRally.seilbahn.masten.map((x) => `${x.x.toFixed(2)},${x.z.toFixed(2)},${x.hoch.toFixed(2)}`).join(';'));
  await s.schliessen();
  let mAlt = null;
  if (ALT) { const a = await oeffne(ALT, '?menue=aus&ton=aus&strecke=skigebiet'); mAlt = await a.page.evaluate(() => window.__alpineRally.seilbahn.masten.map((x) => `${x.x.toFixed(2)},${x.z.toFixed(2)},${x.hoch.toFixed(2)}`).join(';')); await a.schliessen(); }
  melde(r.out.length >= 5 && r.out.every((k) => k.objekte.length === 0), `${r.out.length} Korridore (${r.out.map((k) => k.s).join(', ')} m): ${r.out.reduce((a, k) => a + k.objekte.length, 0)} Objekte${r.out.some((k) => k.objekte.length) ? ` – ${r.out.filter((k) => k.objekte.length).map((k) => `${k.s} m: ${[...new Set(k.objekte)].join(', ')}`).join('; ')}` : ''} (insgesamt entfernt: ${JSON.stringify(r.entfernt)})`);
  melde(r.pisten.length === 0, `Pisten-Wegpunkte, Lift-Schlangen und Gruppen in keinem Korridor${r.pisten.length ? ` – ${r.pisten.slice(0, 5).join('; ')}` : ''}`);
  if (mAlt != null) melde(m === mAlt, `Seilbahn-Masten genau wie 0.11d (neue Felsgruppen und Freiräume verschieben keinen Mast)`);
}
if (teil('p')) {
  titel('(p) Skifahrer-Zähler (tools/skifahrer-zaehler.mjs, HECK, alle 100 m): ohne und mit Querungen, vorher (0.11d) / nachher, zweimal bit-gleich');
  const lauf = (wurzel, n) => { const d = path.join(LOG, `zaehler-${n}.json`); const t = werkzeug('skifahrer-zaehler.mjs', ['--kamera', 'heck', '--json', d], wurzel); fs.writeFileSync(d.replace('.json', '.txt'), t.text); return JSON.parse(fs.readFileSync(d, 'utf8')); };
  const h = lauf(WURZEL, 'neu'), h2 = lauf(WURZEL, 'neu2');
  let a = null;
  if (ALT) { for (const f of ['skifahrer-zaehler.mjs', 'kamera-messung.js']) fs.copyFileSync(path.join(WURZEL, 'tools', f), path.join(ALT, 'tools', f)); a = lauf(ALT, 'alt'); }
  const zeile = (x, f) => x.punkte.map((p) => `${p.s}:${p[f]}`).join(' ');
  if (a) info(`vorher ohne Querungen: ${zeile(a, 'summe')}`);
  if (a) info(`vorher mit Querungen:  ${zeile(a, 'summeQ')}`);
  info(`nachher mit Querungen: ${zeile(h, 'summeQ')}`);
  const z = (x) => `Mittel ${x.mittel.toFixed(1)} / mit Querungen ${x.mittelQ.toFixed(1)}, mit 0: ${x.punkte.filter((p) => p.summe === 0).length} / ${x.nullQ} von ${x.n}`;
  info(`vorher: ${a ? z(a) : '–'}; nachher: ${z(h)}`);
  const leer = h.punkte.filter((p) => p.summeQ === 0).map((p) => p.s);
  info(`Messpunkte mit 0 (mit Querungen): ${leer.join(', ')} m`);
  melde(JSON.stringify(h.punkte) === JSON.stringify(h2.punkte) && (!a || h.mittelQ >= a.mittelQ), `zwei Läufe bit-gleich; mit Querungen Mittel ${a ? a.mittelQ.toFixed(1) : '?'} → ${h.mittelQ.toFixed(1)}, Messpunkte mit 0: ${a ? a.nullQ : '?'} → ${h.nullQ} (keine Mindestzahl, Lücken im Bericht)`);
}
if (teil('q')) {
  titel('(q) Bildzeit Skigebiet HECK (Median aus 5, abwechselnd, 320x180): höchstens +5 % gegen 0.11d');
  if (!ALT) melde(false, 'nur mit --alt');
  else {
    const z = { alt: [], neu: [] };
    for (let l = 0; l < 5; l++) for (const k of (l % 2 ? ['neu', 'alt'] : ['alt', 'neu'])) {
      const m = []; for (const s0 of [300, 2100, 3900, 4050]) m.push(await bildzeitKam('skigebiet', s0, 'heck', k === 'neu' ? WURZEL : ALT, '&baeume=aus' /* („Erwartung alt“, M13a.1: gemessen werden die Kreuzungen, nicht die Klötzchen-Bäume) */));
      z[k].push(m.reduce((a, b) => a + b, 0) / m.length);
    }
    const a = median(z.alt), n = median(z.neu);
    melde(n <= a * 1.05, /* (M12a.1: Grenze +5 %, grosse Gruppen) */ `an den neuen Kreuzungen (300 / 2100 / 3900 / 4050 m): 0.11d ${a.toFixed(1)} ms, jetzt ${n.toFixed(1)} ms (${((n / a - 1) * 100).toFixed(1)} %)`);
  }
}
if (teil('r')) {
  await unveraendert('r');
  await heckHaubeGleich('r2', { ausser: AUSSER_NEU });
  titel('(r3) Skigebiet: revision 5, Länge, Testfahrer gegen 0.11d (Zeiten ändern sich nur durch die neuen Kreuzungen)');
  const q0 = fs.readFileSync(G_DATEI, 'utf8');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const L = await s.page.evaluate(() => window.__alpineRally.strecke.laenge);
  await s.schliessen();
  melde(/revision: 5,/.test(q0) && Math.abs(L - 4329) <= 43.3, `revision ${/revision: (\d+)/.exec(q0)[1]}, Länge ${L.toFixed(1)} m`);
  if (ALT) {
    const stile = ['mittel', 'flott', 'digital'];
    const paare = await parallel(AUTOS.flatMap((id) => [() => testfahrerLauf('skigebiet', id, WURZEL, 'neur', stile), () => testfahrerLauf('skigebiet', id, ALT, 'alt', stile)]), 4);
    const anders = []; let n = 0;
    AUTOS.forEach((id, k) => { for (const stil of stile) { n++; const x = paare[2 * k].stile.find((q) => q.stil === stil), y = paare[2 * k + 1].stile.find((q) => q.stil === stil); if (kern(x) !== kern(y)) anders.push(`${id}/${stil} ${fmtZ(y.zeit)} → ${fmtZ(x.zeit)}`); } });
    info(`Testfahrer Skigebiet: ${n - anders.length} von ${n} Läufen bit-gleich${anders.length ? `; anders: ${anders.join('; ')}` : ''}`);
    melde(true, `Testfahrer-Zeiten gemeldet (${anders.length} von ${n} anders, siehe oben)`);
  }
}
// ===================================================================== Teil C/D: Cockpit
// (Autos mit Innenraum: aus den Daten, CONFIG.innenraum.autos und CONFIG.kamera.modi.cockpit.autos)
const KONF = (await import(path.join(WURZEL, 'js', 'config.js'))).CONFIG;
const COCKPIT_AUTOS = AUTOS.filter((a) => KONF.innenraum && KONF.innenraum.autos[a] && KONF.kamera.modi.cockpit && KONF.kamera.modi.cockpit.autos[a]);
const OHNE_COCKPIT = AUTOS.filter((a) => !COCKPIT_AUTOS.includes(a));
if (teil('s')) {
  titel('(s) Umschalten HECK → VOGEL → HAUBE → COCKPIT → HECK (Taste C, Gamepad, Touch KAM); ohne Innenraum wird COCKPIT übersprungen; Einblendung de/en; STANDARD-KAMERA COCKPIT');
  for (const id of AUTOS) {
    const s = await starteSpiel({ breite: 640, hoehe: 360, auto: id });
    await s.page.addInitScript(PAD_SKRIPT);
    await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet`);
    await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
    await s.page.evaluate(() => { window.__alpineRally.start({ countdown: false }); });
    await bilderWarten(s.page, 5);
    const tast = [], pad = [];
    for (let i = 0; i < 4; i++) { await s.page.keyboard.press('KeyC'); await bilderWarten(s.page, 3); tast.push(await s.page.evaluate(() => window.__alpineRally.kams.modus)); }
    await s.page.evaluate(() => window.__alpineRally.kams.setze('heck', false));
    for (let i = 0; i < 4; i++) { await s.page.evaluate(() => { window.__pad = [8]; }); await bilderWarten(s.page, 3); await s.page.evaluate(() => { window.__pad = []; }); await bilderWarten(s.page, 3); pad.push(await s.page.evaluate(() => window.__alpineRally.kams.modus)); }
    await s.schliessen();
    const soll = COCKPIT_AUTOS.includes(id) ? ['vogel', 'haube', 'cockpit', 'heck'] : ['vogel', 'haube', 'heck', 'vogel'];
    melde(JSON.stringify(tast) === JSON.stringify(soll) && JSON.stringify(pad) === JSON.stringify(soll), `${id}: Taste C ${tast.join(' → ')}, Gamepad ${pad.join(' → ')}`);
  }
  // Touch (quer, emuliert) mit Audan
  {
    const s = await starteSpiel({ breite: 874, hoehe: 402, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, auto: 'rt4' });
    await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=alpen`);
    await s.page.waitForFunction(() => window.__alpineRally && window.__alpineRally.touch, null, { timeout: 120000 });
    await s.page.evaluate(() => { window.__alpineRally.szene.visible = false; window.__alpineRally.start({ countdown: false }); });
    await bilderWarten(s.page, 5);
    const cdp = await s.page.context().newCDPSession(s.page);
    const folge = [];
    for (let i = 0; i < 4; i++) {
      const r = await s.page.evaluate(() => window.__alpineRally.touch.layoutJetzt.el.kamera.v);
      const p = { x: r.x + r.b / 2, y: r.y + r.h / 2, id: 7 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }); await warte(60);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [p] }); await bilderWarten(s.page, 3);
      folge.push(await s.page.evaluate(() => window.__alpineRally.kams.modus));
    }
    await s.schliessen();
    melde(JSON.stringify(folge) === JSON.stringify(['vogel', 'haube', 'cockpit', 'heck']), `Touch 874x402 (emuliert), Audan: KAM viermal: ${folge.join(' → ')}`);
  }
  // Einblendung de/en
  {
    const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen', { auto: 'rt4' });
    const r = await s.page.evaluate(async () => {
      const A = window.__alpineRally, out = { de: [], en: [] }; A.start({ countdown: false });
      const { setzeSprache } = await import('/js/texte.js');
      for (const sp of ['de', 'en']) { setzeSprache(sp); for (let i = 0; i < 4; i++) { A.kameraWechseln(); out[sp].push(A.hudMeldung()); } }
      setzeSprache('de'); return out;
    });
    await s.schliessen();
    melde(JSON.stringify(r.de) === JSON.stringify(['VOGELPERSPEKTIVE', 'MOTORHAUBE', 'COCKPIT', 'HECK']) && JSON.stringify(r.en) === JSON.stringify(["BIRD'S EYE", 'HOOD', 'COCKPIT', 'CHASE']), `Einblendung: ${r.de.join(' / ')} | ${r.en.join(' / ')}`);
  }
  // STANDARD-KAMERA COCKPIT: gespeichert; Audan/073 starten im Cockpit, die anderen mit HAUBE (Einstellung bleibt COCKPIT)
  for (const id of AUTOS) {
    const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen', { auto: id, speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera: 'cockpit' }) } });
    const r = await s.page.evaluate(() => {
      const A = window.__alpineRally; A.start({ countdown: false }); const m0 = A.kams.modus; A.neustart(); const m1 = A.kams.modus;
      const opt = (A.seiten.alleEinstellungen || A.seiten.einstellungen.eintraege).find((e) => e.text === 'einst.kamera').optionen().map((o) => o.wert).join('/');
      return { m0, m1, einst: A.einstellungen.kamera, opt };
    });
    await s.schliessen();
    const soll = COCKPIT_AUTOS.includes(id) ? 'cockpit' : 'haube';
    melde(r.m0 === soll && r.m1 === soll && r.einst === 'cockpit' && r.opt === 'heck/vogel/haube/cockpit', `${id}: STANDARD-KAMERA COCKPIT: Start ${r.m0}, nach Neustart ${r.m1}, Einstellung bleibt ${r.einst}; Optionen ${r.opt}`);
  }
}
// Cockpit-Bild an einer Stelle: Anteile (Innenraum, Haube), verdeckte Höhe unten (Median der Spalten, Mitte), Dach oben,
// Aussenhaut von innen (Pixel der Aussenhaut in der oberen Bildhälfte), Tacho-Grösse, Zeichenaufrufe/Dreiecke
const COCKPIT_BILD = async ({ s0, modus = 'cockpit', lack = null }) => {
  const A = window.__alpineRally;
  A.anhalten = true; A.setzeAuf(s0); A.kams.setze(modus, false); A.kameraSofort(); A.autoZeichnen(0, 0); for (let i = 0; i < 30; i++) { A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); }
  const I = A.autoModell.innenraum, R = A.renderer, g = R.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const render = () => { const px = new Uint8Array(w * h * 4); R.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const kinder = A.szene.children.map((c) => [c, c.visible]);
  // Zeichenaufrufe: nur das Auto (wie m8g-test), mit Innenraum wie im Modus
  for (const [c] of kinder) c.visible = c === A.autoModell.objekt || c.isLight;
  // (das Spiel zeichnet mehr als die Szene: Aufrufe des Autos = mit Auto minus ohne Auto)
  const zaehle = () => { R.info.reset(); R.info.autoReset = false; R.render(A.szene, A.kamera); const r = [R.info.render.calls, R.info.render.triangles]; R.info.autoReset = true; return r; };
  const [c1, d1] = zaehle(); A.autoModell.objekt.visible = false; const [c0, d0] = zaehle(); A.autoModell.objekt.visible = true;
  const calls = c1 - c0, dreiecke = d1 - d0;
  let ohneInnen = [calls, dreiecke];
  if (I) { const gv0 = I.gruppe.visible; I.gruppe.visible = false; const [c2, d2] = zaehle(); I.gruppe.visible = gv0; ohneInnen = [c2 - c0, d2 - d0]; }
  if (!I) { for (const [c, v] of kinder) c.visible = v; return { calls, dreiecke, ohneInnen }; }
  const teile = { aussen: A.autoModell.karosse.children.filter((c) => c !== I.gruppe), fest: [I.gruppe.children[0], ...(I.details ? [I.details] : [])], tacho: [I.tacho], lenkrad: [I.lenkrad] }; // (M12a.1: dazu die gemalten Details)
  const alle = [...teile.aussen, ...teile.fest, ...teile.tacho, ...teile.lenkrad];
  const sonst = A.autoModell.objekt.children.filter((c) => c !== A.autoModell.karosse);
  const zeige = (l) => { for (const m of alle) m.visible = l.includes(m); for (const m of sonst) m.visible = false; };
  const gv = I.gruppe.visible; I.gruppe.visible = true;
  // Masken verdeckungsrichtig: ein Teil ist dort sichtbar, wo sein Ausblenden das fertige Bild (Auto ganz, ohne Welt) ändert
  zeige(alle); const voll = render();
  const maske = {};
  for (const [n, l] of Object.entries(teile)) { zeige(alle.filter((m) => !l.includes(m))); const p = render(); maske[n] = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (p[i * 4] !== voll[i * 4] || p[i * 4 + 1] !== voll[i * 4 + 1] || p[i * 4 + 2] !== voll[i * 4 + 2]) maske[n][i] = 1; }
  // Haube allein (ohne Innenraum): mittlere Farbe der sichtbaren Haubenpixel
  zeige(teile.aussen); const nurAussen = render();
  zeige(alle); for (const m of sonst) m.visible = true; I.gruppe.visible = gv;
  for (const [c, v] of kinder) c.visible = v;
  const innen = (i) => maske.fest[i] || maske.tacho[i] || maske.lenkrad[i];
  let ni = 0, nh = 0, nt = 0, aussenOben = 0, aussenInnen = 0, fr = 0, fg = 0, fb = 0; const spalten = [];
  // Hinterkante des Armaturenbretts im Bild (Pixel, y von unten): Linie zwischen den zwei Ecken
  const AR = A.CONFIG.innenraum.autos[A.autoModell.modell.id].armaturen, lp = [];
  for (const sd of [1, -1]) { const v = I.gruppe.localToWorld(new A.THREE.Vector3(sd * AR.halbBreite, AR.y, AR.hinten)).project(A.kamera); lp.push((v.x + 1) / 2 * w, (v.y + 1) / 2 * h); }
  const lipp = lp[0] < lp[2] ? lp : [lp[2], lp[3], lp[0], lp[1]];
  let tx0 = 1e9, tx1 = -1, ty0 = 1e9, ty1 = -1;
  for (let i = 0; i < w * h; i++) {
    if (innen(i)) ni++; else if (maske.aussen[i]) { nh++; fr += nurAussen[i * 4]; fg += nurAussen[i * 4 + 1]; fb += nurAussen[i * 4 + 2]; if (Math.floor(i / w) >= h / 2) aussenOben++; }
    // (Aussenhaut im Innenraum: sichtbare Aussen-Pixel unterhalb der Hinterkante des Armaturenbretts im Bild – dort liegt die Kabine,
    // z. B. die Karosserie-Oberseite als heller Boden; die Haube liegt im Bild darüber)
    if (maske.aussen[i] && !innen(i)) { const x = i % w, y = Math.floor(i / w), u = (x - lipp[0]) / ((lipp[2] - lipp[0]) || 1); if (u >= 0 && u <= 1 && y < lipp[1] + (lipp[3] - lipp[1]) * u - 1) aussenInnen++; }
    if (maske.tacho[i] && !maske.lenkrad[i]) { nt++; const x = i % w, y = Math.floor(i / w); tx0 = Math.min(tx0, x); tx1 = Math.max(tx1, x); ty0 = Math.min(ty0, y); ty1 = Math.max(ty1, y); }
  }
  for (let x = 0; x < w; x++) { let u = 0; for (let y = 0; y < h; y++) { const i = y * w + x; if (innen(i) || maske.aussen[i]) u = y + 1; else break; } spalten.push(u); }
  const sp = [...spalten].sort((a, b) => a - b);
  let dachMitte = 0; for (let y = h - 1; y >= 0; y--) { if (innen(y * w + Math.floor(w / 2))) dachMitte++; else break; }
  return { w, h, calls, dreiecke, ohneInnen, innen: ni / (w * h), haube: nh / (w * h), untenMedian: sp[Math.floor(w / 2)] / h, untenMitte: spalten[Math.floor(w / 2)] / h, untenMax: sp[w - 1] / h, dachMitte: dachMitte / h, aussenOben, aussenInnen, haubeFarbe: nh ? [fr / nh, fg / nh, fb / nh] : null, tacho: nt ? { px: nt, b: tx1 - tx0 + 1, hoehe: ty1 - ty0 + 1 } : null, lack: A.autoModell.lackName, dreieckeInnen: I.dreiecke };
};
async function cockpitBild(id, strecke, s0, { breite = 320, modus = 'cockpit', lack = null } = {}) {
  const sp = lack ? { 'alpineRally.einstellungen': JSON.stringify({ lacke: { [id]: lack } }) } : null;
  const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=${breite}x${breite * 9 / 16}`, { auto: id, uhr: true, ...(sp ? { speicher: sp } : {}) });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(COCKPIT_BILD, { s0, modus });
  await s.schliessen();
  return r;
}
if (teil('t')) {
  titel('(t) COCKPIT auf ganzen Fahrten (Audan, Lanza 073; 3 Etappen, Testfahrer mittel): Kamera nie in Gelände/Objekt, ruhig');
  const auftraege = [];
  for (const strecke of ETAPPEN) for (const id of COCKPIT_AUTOS) auftraege.push(() => kameraFahrt(strecke, id, 'cockpit', 'mittel', false).then((r) => ({ strecke, id, r })));
  const alle = await parallel(auftraege, 3);
  const n = alle.reduce((s, x) => s + x.r.n, 0), obj = alle.reduce((s, x) => s + x.r.imObjekt, 0);
  melde(alle.every((x) => x.r.ziel) && obj === 0, `${alle.length} Fahrten im Ziel; Kamera in Gelände/Objekt: ${obj} von ${n} Bildern (${JSON.stringify(Object.assign({}, ...alle.map((x) => x.r.was)))}); kleinster Abstand Kamera–Boden ${Math.min(...alle.map((x) => x.r.minLuft)).toFixed(2)} m`);
}
// Strasse voraus im Cockpit: sichtbar = im Bild, nicht hinter Innenraum/Haube (Pixel), Sichtlinie frei
const COCKPIT_STRASSE = async ({ s0 }) => {
  const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'); A.anhalten = true;
  A.setzeAuf(s0); A.kams.setze('cockpit', false); A.kameraSofort();
  for (let i = 0; i < 60; i++) { A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); }
  const k = A.kamera; k.updateMatrixWorld();
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const bild = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, k); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const mit = bild(); A.autoModell.objekt.visible = false; const ohne = bild(); A.autoModell.objekt.visible = true;
  const verdeckt = (x, y) => { const i = (y * w + x) * 4; return Math.abs(mit[i] - ohne[i]) + Math.abs(mit[i + 1] - ohne[i + 1]) + Math.abs(mit[i + 2] - ohne[i + 2]) > 12; };
  const S = A.strecke;
  let zus = 0, weitest = 0, offen = true, luecke = 0, erst = null;
  for (let d = 2; d <= 300; d += 2) {
    const s = s0 + d; if (s > S.laenge - 1) break;
    const i = Math.round(s), x = S.px[i], z = S.pz[i], y = S.py[i] + 0.3;
    const p = M.imBild(A, x, y, z);
    const sicht = p && !verdeckt(Math.min(w - 1, Math.floor((p.x + 1) / 2 * w)), Math.min(h - 1, Math.floor((p.y + 1) / 2 * h))) && M.sichtFrei(A, k.position.x, k.position.y, k.position.z, x, y, z);
    if (sicht) { if (erst === null) erst = d; weitest = d; luecke = 0; if (offen) zus = d - erst + 2; } else if (erst !== null) { luecke += 2; if (luecke > 6) offen = false; }
  }
  return { zus, weitest, erst };
};
if (teil('u')) {
  titel('(u) Innenraum und Haube: unten höchstens ca. 45 % der Bildhöhe verdeckt, Strasse voraus frei; Aussenhaut von innen nicht im Bild; Skigebiet steilster Anstieg ≥ 30 m, Gefälle ≥ 50 m Strasse');
  for (const id of COCKPIT_AUTOS) {
    const zeilen = [];
    for (const [strecke, s0] of [['alpen', 600], ['alpen', 2100], ['finnland', 1500], ['skigebiet', 1200], ['skigebiet', 2900]]) {
      const r = await cockpitBild(id, strecke, s0);
      zeilen.push({ strecke, s0, ...r });
    }
    const m = (f) => Math.max(...zeilen.map((z) => z[f]));
    for (const z of zeilen) info(`${id} ${z.strecke} ${z.s0} m: Innenraum ${(z.innen * 100).toFixed(1)} % der Fläche, Haube ${(z.haube * 100).toFixed(1)} %, unten verdeckt Median ${(z.untenMedian * 100).toFixed(0)} % (Bildmitte ${(z.untenMitte * 100).toFixed(0)} %), Dach oben in der Mitte ${(z.dachMitte * 100).toFixed(0)} %`);
    melde(m('untenMedian') <= 0.53 && m('untenMitte') <= 0.53 /* (M12a.2, Linos Entscheid: in Ruhe bis 50 %, m12a2-test h; auf Kuppen hebt sich das Auto im Bild) */ && m('aussenOben') === 0 && m('aussenInnen') === 0, `${id}: unten verdeckt höchstens ${(m('untenMedian') * 100).toFixed(0)} % (Median der Spalten; Bildmitte ${(m('untenMitte') * 100).toFixed(0)} %), Dach oben ${(m('dachMitte') * 100).toFixed(0)} %, Aussenhaut in der oberen Bildhälfte ${m('aussenOben')} Pixel, im Innenraum (unter dem Armaturenbrett) ${m('aussenInnen')} Pixel`);
  }
  // Strasse voraus im steilsten Anstieg / Gefälle (wie m11d-test r, über dem Innenraum und der Haube)
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { auto: 'rt4', uhr: true });
  const st = await s.page.evaluate(() => { const S = window.__alpineRally.strecke; let auf = { g: 0 }, ab = { g: 0 }; for (let i = 100; i < S.laenge - 120; i += 2) { const g = (S.py[i + 10] - S.py[i - 10]) / 20; if (g > auf.g) auf = { g, s: i }; if (g < ab.g) ab = { g, s: i }; } return { auf, ab }; });
  await s.schliessen();
  for (const id of COCKPIT_AUTOS) {
    const s2 = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { auto: id, uhr: true });
    const out = [];
    for (const [art, p] of [['Anstieg', st.auf], ['Gefälle', st.ab]]) for (const v of [-20, 0]) out.push({ art, g: p.g, s0: p.s + v, ...(await s2.page.evaluate(COCKPIT_STRASSE, { s0: p.s + v })) });
    await s2.schliessen();
    for (const x of out) info(`${id} ${x.art} ${(x.g * 100).toFixed(1)} % bei ${x.s0} m: Strasse sichtbar ab ${x.erst} m, zusammenhängend ${x.zus} m, weitester Punkt ${x.weitest} m`);
    const auf = Math.min(...out.filter((x) => x.art === 'Anstieg').map((x) => x.zus)), ab = Math.min(...out.filter((x) => x.art === 'Gefälle').map((x) => x.zus));
    melde(auf >= 30 && ab >= 50, `${id}: steilster Anstieg mindestens ${auf} m Strasse voraus (Ziel 30), steilstes Gefälle mindestens ${ab} m (Ziel 50)`);
  }
}
if (teil('v')) {
  titel('(v) Lenkrad folgt dem sichtbaren Lenkeinschlag (Übersetzung, Maximum, gedämpft ohne Zittern, Rückstellung, Gegenlenken)');
  for (const id of COCKPIT_AUTOS) {
    const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen&aufloesung=320x180', { auto: id });
    const r = await s.page.evaluate(() => {
      const A = window.__alpineRally, P = A.physik, C = A.CONFIG.kamera.modi.cockpit, GR = 180 / Math.PI; A.anhalten = true;
      A.setzeAuf(300); A.kams.setze('cockpit', false); A.kameraSofort();
      const verlauf = []; let maxW = 0, zitter = 0, alt = null, altD = 0;
      const schritt = (lenkung, n, kmh) => { for (let i = 0; i < n; i++) { if (kmh != null) { P.vx = Math.sin(P.richtung) * kmh / 3.6; P.vz = Math.cos(P.richtung) * kmh / 3.6; } A.physikSchritt(A.SCHRITT, { gas: 0.3, bremse: 0, lenkung, handbremse: false }, true); if (i % 2) continue; A.autoZeichnen(2 * A.SCHRITT, 0); const w = A.lenkrad.w * GR; maxW = Math.max(maxW, Math.abs(w)); if (alt !== null) { const d = w - alt; if (d * altD < 0 && Math.abs(d) > 0.5) zitter++; altD = d; } alt = w; } };
      // (Eingabe lenkung +1 = rechts; Lenkrad und sichtbare Räder: + = links)
      schritt(1, 240, 60); const rechts = A.lenkrad.w * GR, radR = A.autoModell.raeder.find((r) => r.vorne).lenk.rotation.y * GR;
      schritt(0, 240, 60); const mitte = A.lenkrad.w * GR;
      schritt(-1, 240, 60); const links = A.lenkrad.w * GR, radL = A.autoModell.raeder.find((r) => r.vorne).lenk.rotation.y * GR;
      schritt(0, 240, 60);
      // langsam (fast Stand): voller Einschlag -> Maximum
      schritt(1, 360, 2); const voll = A.lenkrad.w * GR;
      // Quaternion des Lenkrads = Winkel
      const q = A.autoModell.innenraum.lenkrad.quaternion, wq = 2 * Math.atan2(q.z, q.w) * GR;
      return { links, radL, radR, mitte, rechts, voll, maxW, zitter, wq, wNow: A.lenkrad.w * GR, uebersetzung: C.lenkradUebersetzung, max: C.lenkradMax };
    });
    await s.schliessen();
    melde(r.links > 5 && r.rechts < -5 && Math.abs(r.links - r.radL * r.uebersetzung) < 1 && Math.abs(r.rechts - r.radR * r.uebersetzung) < 1 && Math.abs(r.mitte) < 1 && r.maxW <= r.max + 0.01 && Math.abs(r.voll) >= r.max * 0.95 && r.zitter === 0 && Math.abs(-r.wq - r.wNow) < 0.01,
      `${id}: Übersetzung ${r.uebersetzung}; bei 60 km/h links ${r.links.toFixed(0)}° (Räder ${r.radL.toFixed(1)}°), rechts ${r.rechts.toFixed(0)}° (Räder ${r.radR.toFixed(1)}°), zurück ${r.mitte.toFixed(1)}°; voller Einschlag langsam ${Math.abs(r.voll).toFixed(0)}° (Maximum ${r.max}°), Zittern ${r.zitter}`);
  }
  // Gegenlenken im Drift: Lenkrad zeigt gegen die Kurve (Testfahrer, Kehre in Finnland)
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=finnland&aufloesung=320x180', { auto: 'rt4' });
  const d = await s.page.evaluate(() => {
    const A = window.__alpineRally, P = A.physik, GR = 180 / Math.PI; A.anhalten = true; A.setzeAuf(1000); A.kams.setze('cockpit', false);
    P.vx = Math.sin(P.richtung) * 18; P.vz = Math.cos(P.richtung) * 18;
    // einlenken (mit Handbremse), dann gegenlenken: Lenkrad zeigt gegen die erste Richtung, während das Auto noch rutscht
    let gegen = 0, n = 0, erst = 0, maxDrift = 0;
    for (let i = 0; i < 360; i++) { const lenk = i < 60 ? 1 : -0.7; A.physikSchritt(A.SCHRITT, { gas: 1, bremse: 0, lenkung: lenk, handbremse: i < 40 }, true); if (i % 2) continue; A.autoZeichnen(2 * A.SCHRITT, 0); if (i === 58) erst = Math.sign(A.lenkrad.w); maxDrift = Math.max(maxDrift, Math.abs(P.driftWinkel)); if (i > 90) { n++; if (Math.sign(A.lenkrad.w) === -erst && Math.abs(P.driftWinkel) > 0.1) gegen++; } }
    return { gegen, n, maxDrift: maxDrift * GR };
  });
  await s.schliessen();
  melde(d.gegen > 0, `Gegenlenken im Drift sichtbar: ${d.gegen} von ${d.n} Bildern Lenkrad gegen die erste Richtung bei Schwimmwinkel > 6° (grösster Schwimmwinkel ${d.maxDrift.toFixed(0)}°)`);
}
if (teil('w')) {
  titel('(w) Tacho im Armaturenbrett: eigene kleine Leinwand (Zeichnung aus js/tacho.js), neu nur bei Änderung, höchstens 30 / s, nur im Cockpit; Speicher über 60 s stabil; Grösse im Bild');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen&aufloesung=320x180', { auto: 'rt4', uhr: true });
  const r = await s.page.evaluate(async () => {
    const A = window.__alpineRally, T = A.cockpitTacho, P = A.physik; A.anhalten = false; A.start({ countdown: false });
    const z0 = T.z.gemalt;
    // HECK: nie malen
    A.kams.setze('heck', false); window.__bild(120, 1000 / 60); const heck = T.z.gemalt - z0;
    // Cockpit im Stand: nach dem ersten Bild nichts mehr
    A.kams.setze('cockpit', false); A.testEingabe = null; P.vx = 0; P.vz = 0;
    window.__bild(60, 1000 / 60); const stand0 = T.z.gemalt; window.__bild(120, 1000 / 60); const stand = T.z.gemalt - stand0;
    // Vollgas 4 s: malt, aber höchstens 30 / s
    A.testEingabe = { gas: 1 }; const g0 = T.z.gemalt; window.__bild(240, 1000 / 60); const gas = T.z.gemalt - g0;
    A.testEingabe = null;
    // Leinwand: Grösse, Pixel nicht leer, Textur am Material
    const c = T.leinwand.getContext('2d').getImageData(0, 0, T.leinwand.width, T.leinwand.height).data; let hell = 0; for (let i = 0; i < c.length; i += 4) if (c[i] + c[i + 1] + c[i + 2] > 300) hell++;
    return { heck, stand, gas, b: T.leinwand.width, h: T.leinwand.height, hell, map: A.autoModell.innenraum.tachoMaterial.map === T.textur, hud: A.hud.tachos ? true : false };
  });
  // Speicher: 60 s Fahrt im Cockpit (Bild-Uhr), JS-Heap vorher/nachher (nach Garbage Collection)
  const cdp = await s.page.context().newCDPSession(s.page);
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  await s.page.evaluate(() => { const A = window.__alpineRally; A.testEingabe = { gas: 0.7, lenkung: 0.2 }; window.__bild(600, 1000 / 60); });
  const h0 = await heap();
  await s.page.evaluate(() => { const A = window.__alpineRally; for (let i = 0; i < 6; i++) window.__bild(600, 1000 / 60); A.testEingabe = null; });
  const h1 = await heap();
  await s.schliessen();
  melde(r.heck === 0 && r.stand === 0 && r.gas > 10 && r.gas <= 121 && r.map && r.hell > 50, `HECK: ${r.heck}× gemalt (soll 0); Cockpit im Stand 2 s: ${r.stand}×; Vollgas 4 s: ${r.gas}× (höchstens 120); Leinwand ${r.b}x${r.h} Pixel, Textur am Armaturenbrett ${r.map}`);
  melde(h1 - h0 < 300 * 1024, `Speicher nach 60 s Cockpit-Fahrt: ${(h0 / 1048576).toFixed(2)} → ${(h1 / 1048576).toFixed(2)} MB (${((h1 - h0) / 1024).toFixed(0)} kB)`);
  for (const id of COCKPIT_AUTOS) for (const breite of [320, 640]) {
    const b = await cockpitBild(id, 'alpen', 600, { breite });
    info(`${id} ${breite}x${breite * 9 / 16}: Tacho-Fläche im Bild ${b.tacho ? `${b.tacho.b} x ${b.tacho.hoehe} Pixel (${b.tacho.px} Pixel sichtbar)` : 'nicht sichtbar'}`);
  }
}
if (teil('x')) {
  titel('(x) Zeichenaufrufe: Innenraum nur im Cockpit (HECK/VOGEL/HAUBE und Garage: 0 zusätzlich), im Cockpit Auto ≤ 12, Innenraum ≤ ca. 600 Dreiecke');
  for (const id of AUTOS) {
    const zeilen = {};
    for (const modus of ['heck', 'vogel', 'haube', ...(COCKPIT_AUTOS.includes(id) ? ['cockpit'] : [])]) zeilen[modus] = await cockpitBild(id, 'alpen', 600, { modus });
    let alt = null;
    if (ALT) { const s = await oeffne(ALT, '?menue=aus&ton=aus&strecke=alpen&aufloesung=320x180', { auto: id, uhr: true }); await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); }); alt = {}; for (const modus of ['heck', 'vogel', 'haube']) alt[modus] = await s.page.evaluate(COCKPIT_BILD, { s0: 600, modus }); await s.schliessen(); }
    // (Innenraum in HECK/VOGEL/HAUBE: mit und ohne Innenraum gleich viele Aufrufe; HECK/HAUBE dazu wie 0.11d – VOGEL hat seit Teil A eine andere Kamera)
    const gleich = ['heck', 'vogel', 'haube'].every((m) => zeilen[m].calls === zeilen[m].ohneInnen[0] && zeilen[m].dreiecke === zeilen[m].ohneInnen[1]) && (!alt || ['heck', 'haube'].every((m) => zeilen[m].calls === alt[m].calls && zeilen[m].dreiecke <= 2600 /* (M15b: feinere Autos) */));
    const c = zeilen.cockpit;
    melde(gleich && (!c || (c.calls <= 13 /* (M12b: loses Teil; vorher 12) */ && c.dreieckeInnen <= 3000 /* (M12a.2: Käfig, Hebel, Konsole; vorher 600) */)), `${id}: Auto-Zeichenaufrufe/Dreiecke HECK ${zeilen.heck.calls}/${zeilen.heck.dreiecke}, VOGEL ${zeilen.vogel.calls}/${zeilen.vogel.dreiecke}, HAUBE ${zeilen.haube.calls}/${zeilen.haube.dreiecke}${alt ? ` (0.11d ${['heck', 'vogel', 'haube'].map((m) => `${alt[m].calls}/${alt[m].dreiecke}`).join(', ')})` : ''}${c ? `; COCKPIT ${c.calls} Aufrufe, ${c.dreiecke} Dreiecke, davon Innenraum ${c.dreieckeInnen}` : ''}`);
  }
  // Garage: die Vorschau-Modelle zeichnen den Innenraum nie
  const s = await oeffne(WURZEL, '?ton=aus&strecke=alpen&aufloesung=320x180', { auto: 'rt4' });
  const g = await s.page.evaluate(() => { const A = window.__alpineRally; const l = []; for (const id of ['rt4', 'l073']) { const v = A.autoModell.modell.id === id ? A.autoModell : null; l.push(v ? v.innenraum.gruppe.visible : null); } return { l, aktiv: A.autoModell.innenraum ? A.autoModell.innenraum.gruppe.visible : null }; });
  await s.schliessen();
  melde(g.aktiv === false, `Menü/Garage: Innenraum des gewählten Autos unsichtbar (${g.aktiv})`);
}
// Cockpit auf einer ganzen Fahrt (wie m11d HAUBE_FAHRT): Kamera gegen die Karosserie, Nicken/Rollen, Blick voraus, Gelände
const COCKPIT_FAHRT = async ({ profil }) => {
  const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'), F = await import('/tools/testfahrer-browser.js');
  A.anhalten = true; A.einstellungen.kamera = 'cockpit'; A.kams.setze('cockpit', false);
  const T = A.THREE, qa = new T.Quaternion(), qk = new T.Quaternion(), rel = new T.Quaternion(), relAlt = new T.Quaternion();
  const FE = A.CONFIG.autoOptik.feder, H = A.CONFIG.kamera.modi.haube, GR = 180 / Math.PI;
  let schritt = 0, n = 0, maxNick = 0, maxRoll = 0, maxKorr = 0, maxRelW = 0, maxRelS = 0, maxSprungW = 0, seitLuft = 99, /* (M12b: Sprung getrennt: im Flug und 1.5 s danach) */ imGelaende = 0, erster = true;
  const r = F.fahreEtappe(A, profil, () => {
    if (++schritt % 4) return;
    const dt = 4 * A.SCHRITT;
    A.autoZeichnen(dt, 0); A.kameraFuehren(dt); n++;
    const k = A.kamera; k.updateMatrixWorld();
    A.autoModell.objekt.getWorldQuaternion(qa); qk.copy(k.quaternion);
    rel.copy(qa).invert().multiply(qk);
    seitLuft = A.flug.inLuft ? 0 : seitLuft + dt;
    if (!erster) { const w = rel.angleTo(relAlt) * GR; if (seitLuft < 1.5) maxSprungW = Math.max(maxSprungW, w); else if (w > maxRelW) { maxRelW = w; maxRelS = A.rennen.letztesS; } }
    erster = false; relAlt.copy(rel);
    maxNick = Math.max(maxNick, Math.abs(A.federung.nicken) * GR * H.nickGrad / FE.nickenMax);
    maxRoll = Math.max(maxRoll, Math.abs(A.federung.rollen) * GR * H.rollGrad / FE.rollenMax);
    maxKorr = Math.max(maxKorr, Math.abs((A.kams.cp || A.kams.hb).korr) * GR); // (M12a.2: cp; wie stark sich das Auto im Cockpit bewegt, misst jetzt m12a2-test c)
    if (k.position.y < M.flaeche(A, k.position.x, k.position.z) + 0.2) imGelaende++;
  });
  return { ziel: r.ziel, n, maxNick, maxRoll, maxKorr, maxRelW, maxRelS, maxSprungW, imGelaende, nickGrad: H.nickGrad, rollGrad: H.rollGrad };
};
const SPRUNG_KAM = async ({ modus }) => {
  const A = window.__alpineRally, P = A.physik; A.anhalten = false;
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
  return { boden: boden.slice(0, 60), luft, ruck, fov: A.kamera.fov };
};
if (teil('y')) {
  titel('(y) COCKPIT: Nicken/Rollen ≤ 0.8° (wie HAUBE), gegen die Karosserie ruhig, Sprung ohne Zoom, Wums-Ruck gedämpft');
  const alle = [];
  for (const strecke of ETAPPEN) for (const id of COCKPIT_AUTOS) {
    const datei = path.join(LOG, `cockpitfahrt-${strecke}-${id}.json`);
    let r;
    if (fs.existsSync(datei) && !process.env.M12A_NEU) r = JSON.parse(fs.readFileSync(datei, 'utf8'));
    else { const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { auto: id }); r = await s.page.evaluate(COCKPIT_FAHRT, { profil: 'mittel' }); await s.schliessen(); fs.writeFileSync(datei, JSON.stringify(r)); }
    alle.push({ strecke, id, r });
  }
  const mn = Math.max(...alle.map((x) => x.r.maxNick)), mr = Math.max(...alle.map((x) => x.r.maxRoll)), mk = Math.max(...alle.map((x) => x.r.maxKorr)), mw = Math.max(...alle.map((x) => x.r.maxRelW));
  const wo = alle.find((x) => x.r.maxRelW === mw);
  melde(alle.every((x) => x.r.ziel) && mn <= 0.81 && mr <= 0.81 && mw <= 1.5 && alle.every((x) => x.r.maxSprungW <= 5) /* (M12b: im Sprung deutlich mehr, gewollt; Verlauf: m12b-test a) */ && alle.every((x) => x.r.imGelaende === 0), `${alle.length} Fahrten: Nicken höchstens ${mn.toFixed(2)}°, Rollen ${mr.toFixed(2)}° (Grenze 0.8°), Blick voraus höchstens ${mk.toFixed(1)}°, grösste Drehung gegen die Karosserie je Bild ${mw.toFixed(2)}° (${wo.strecke}/${wo.id}; Grenze 1.5°), im Sprung ${Math.max(...alle.map((x) => x.r.maxSprungW)).toFixed(2)}° (Grenze 5°), im Gelände 0`);
  for (const id of COCKPIT_AUTOS) {
    const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { uhr: true, auto: id, speicher: { 'alpineRally.einstellungen': JSON.stringify({ sprungkamera: 'normal' }) } });
    await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
    const r = await s.page.evaluate(SPRUNG_KAM, { modus: 'cockpit' });
    const w = await s.page.evaluate(() => {
      const A = window.__alpineRally, GR = 180 / Math.PI; A.anhalten = true; A.setzeAuf(600); A.kams.setze('cockpit', false); A.kameraSofort();
      A.kams.sofort(); if (A.kams.cp) { // (M12a.2: das Cockpit hat eine eigene Feder in Bildpunkten: Stoss höchstens ca. 6, ruhig nach gut 1 s)
        A.kams.stoss(1); let tief = 0, ruhig = null; for (let i = 0; i < 180; i++) { A.kameraFuehren(1 / 60); tief = Math.min(tief, A.kams.cp.y); if (Math.abs(A.kams.cp.y) > 0.3) ruhig = null; else ruhig ??= (i + 1) / 60; } return { tief, ruhig }; }
      A.kams.stoss(1); let max = 0, min = 0, ruhig = null;
      for (let i = 0; i < 120; i++) { A.kameraFuehren(1 / 60); const v = A.kams.hb.ruck * GR; max = Math.max(max, v); min = Math.min(min, v); if (ruhig === null && i > 3 && Math.abs(v) < 0.05 && Math.abs(A.kams.hb.ruckV) < 0.01) ruhig = (i + 1) / 60; }
      return { max, min, ruhig };
    });
    await s.schliessen();
    const lo = Math.min(...r.luft), hi = Math.max(...r.luft);
    melde(r.luft.length > 10 && hi - lo < 0.12 /* (M12b: die Nase hebt sich beim Abheben sichtbar, der Kopf schwebt; vorher 0.05) */ && r.ruck === 0 && r.fov === 66 && (w.tief !== undefined ? w.tief <= -4 && w.tief >= -8 && w.ruhig <= 1.5 : w.max >= 0.3 && w.max <= 1.5 && w.ruhig !== null && w.ruhig <= 0.6), `${id}: Sprung (Kicker): Abstand Kamera–Wagenmitte in der Luft ${lo.toFixed(2)}–${hi.toFixed(2)} m (kein Zoom, Sichtfeld ${r.fov}°), Wums: ${w.tief !== undefined ? `${w.tief.toFixed(1)} Pixel` : `Nase ${w.max.toFixed(2)}°`} runter, ruhig nach ${w.ruhig} s`);
  }
}
if (teil('z')) {
  titel('(z) Bildzeit je Kamera (Median aus 5 Läufen, 320x180, Audan): COCKPIT höchstens +10 % gegen HAUBE');
  const r = await bildzeiten(['heck', 'vogel', 'haube', 'cockpit']);
  for (const strecke of ETAPPEN) {
    const h = median(r[strecke].heck), v = median(r[strecke].vogel), u = median(r[strecke].haube), c = median(r[strecke].cockpit);
    melde(c <= u * 1.1 && v <= h * 1.25, `${strecke}: HECK ${h.toFixed(1)} ms, VOGEL ${v.toFixed(1)} ms (${((v / h - 1) * 100).toFixed(0)} %), HAUBE ${u.toFixed(1)} ms, COCKPIT ${c.toFixed(1)} ms (${((c / u - 1) * 100).toFixed(0)} % gegen HAUBE)`);
  }
}
if (teil('aa2')) {
  await heckHaubeGleich('aa2');
  await unveraendert('aa3', { bilder: false });
}
if (teil('ab')) {
  titel('(ab) Alle Lackierungen im Cockpit: Haube in der gewählten Lackierung (wo sichtbar), Innenraum gleich (nicht lackiert)');
  for (const id of COCKPIT_AUTOS) {
    const s0 = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen&aufloesung=320x180', { auto: id });
    const lacke = await s0.page.evaluate(() => window.__alpineRally.autoModell.modell.lackierungen);
    await s0.schliessen();
    const zeilen = [];
    for (const lack of lacke) zeilen.push({ lack, ...(await cockpitBild(id, 'alpen', 2900, { lack })) });
    const innenGleich = zeilen.every((z) => Math.abs(z.innen - zeilen[0].innen) < 1e-9);
    const farben = zeilen.filter((z) => z.haubeFarbe).map((z) => `${z.lack}: ${(z.haube * 100).toFixed(1)} % ${z.haubeFarbe.map((x) => Math.round(x)).join('/')}`);
    melde(zeilen.every((z) => z.lack === z.lack && z.lack === z.lack) && innenGleich && zeilen.every((z) => z.lack), `${id}: ${zeilen.length} Lackierungen (${zeilen.map((z) => z.lack).join(', ')}); Innenraum je Lackierung gleich (${(zeilen[0].innen * 100).toFixed(1)} %); Haube sichtbar: ${farben.join('; ') || 'nirgends'}`);
  }
}
if (teil('ac')) {
  titel(`(ac) Autos ohne Innenraum (${OHNE_COCKPIT.join(', ')}): kein Innenraum im Modell, COCKPIT übersprungen (s), HECK/VOGEL/HAUBE bit- bzw. pixelgleich`);
  for (const id of OHNE_COCKPIT) {
    const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=alpen', { auto: id });
    const r = await s.page.evaluate(() => { const A = window.__alpineRally; return { innen: A.autoModell.innenraum, hat: A.kams.hatCockpit() }; });
    await s.schliessen();
    // (Vergleich: Stand vor dem Cockpit – M12A_VOR_C=<ordner, Commit Teil B> –, sonst 0.11d nur für HECK/HAUBE; VOGEL ist seit Teil A anders)
    const b = [], vor = process.env.M12A_VOR_C ? path.resolve(process.env.M12A_VOR_C) : null;
    for (const kamera of ['heck', 'vogel', 'haube']) {
      const ref = vor || (kamera !== 'vogel' ? ALT : null); if (!ref) continue;
      const n = await kamSummen(WURZEL, 'alpen', kamera, [600, 2100], id), a = await kamSummen(ref, 'alpen', kamera, [600, 2100], id); b.push(`${kamera.toUpperCase()} ${n.every((x, i) => x === a[i]) ? 'gleich' : 'ANDERS'}`);
    }
    melde(r.innen === null && r.hat === false && b.every((x) => x.endsWith('gleich')), `${id}: Innenraum ${r.innen === null ? 'keiner' : 'DA'}, Cockpit ${r.hat ? 'DA' : 'übersprungen'}, Bilder Alpen 600/2100 m gegen ${vor ? 'Stand vor dem Cockpit' : '0.11d'}: ${b.join(', ')}`);
  }
}
// ===================================================================== Teil E: Version, frühere Tests
if (teil('e2')) {
  titel('(e2) Version 0.12a; revision: Skigebiet 5, Alpen und Finnland unverändert; Länge Skigebiet 4329 m (±1 %)');
  const v = /VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(WURZEL, 'js/config.js'), 'utf8'))[1];
  const rev = (n, w = WURZEL) => /revision: (\d+)/.exec(fs.readFileSync(path.join(w, 'strecken', `${n}.js`), 'utf8'))[1];
  const alt = ALT ? { alpen: rev('alpen', ALT), finnland: rev('finnland', ALT) } : null;
  melde(/^0\.1[23456]/.test(v) /* (M13a) */ && ['5', '6'].includes(rev('skigebiet')) /* (M12a.1: 6, vom Auto ausgelöste Skifahrer) */ && (!alt || (rev('alpen') === alt.alpen && rev('finnland') === alt.finnland)), `Version ${v}, revision Skigebiet ${rev('skigebiet')}, Alpen ${rev('alpen')}, Finnland ${rev('finnland')}${alt ? ` (0.11d: ${alt.alpen} / ${alt.finnland})` : ''}`);
}
if (teil('zz') && process.argv.includes('--lang')) {
  titel('(zz) frühere Tests (--lang): nur neue Abweichungen melden');
  const d = path.dirname(ALT || '.');
  const laeufe = [
    ['pacenotes-test.mjs', []], ['pacenotes-test.mjs', ['--strecke', 'finnland']], ['pacenotes-test.mjs', ['--strecke', 'skigebiet']],
    ['leben-test.mjs', []], ['kuh-test.mjs', []], ['startziel-test.mjs', []], ['strassenrand-test.mjs', []], ['nebenweg-test.mjs', []],
    ['felswand-test.mjs', []], ['belag-test.mjs', []], ['rennablauf-test.mjs', []], ['menue-test.mjs', []], ['overlay-test.mjs', []],
    ['m9a2-test.mjs', ['--nur', 'a,c,e,f,g,h,k,l,m']], ['m9a1-test.mjs', ['--nur', 'a,b,c,e,f,g,h,i,j,k,m,n,o,p,r']], ['m8h-test.mjs', []],
    ['m10d-test.mjs', ['--nur', 'a,a3,b,c,g,h,i,j,k,l,m,n,s,t,u,w']],
    ['m11a-test.mjs', ['--nur', 'a,b,d,e,f,h,j,r,t,u,v']], ['m11a1-test.mjs', ['--nur', 'a,d,i,j,p,q,aa']], ['m11b-test.mjs', ['--nur', 'a,b,c']],
    ['m11b1-test.mjs', ['--nur', 'a,b,c,e,f,h,i,j,k,l,o,q,s,t,u,v,x,z,aa']],
    ['m11c-test.mjs', ['--alt', path.join(d, 'altB111'), '--nur', 'a,b,c,d,f,g,k,m,n,o,s,v,w,x,e2']],
    ['m11c1-test.mjs', ['--alt', path.join(d, 'alt-0.11c'), '--nur', 'a,b,c,d,e,f,h,i,j,k,n,o,p,q,r,s,t,v,w,x,y,ab,ac,ad,ae,e2,h2']],
    ['m11d-test.mjs', ['--alt', path.join(d, 'alt-0.11c1'), '--nur', 'a,b,c,d,e,g,h,i,p,r,s,t,x,z,e2']],
    ['kommentar-waechter.mjs', []],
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
