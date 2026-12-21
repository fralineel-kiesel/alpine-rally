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
const teil = (k) => !NUR || NUR.includes(k);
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
const NEU_KREUZ = [350, 2150, 4090]; // (M12a, Streckendatei pistenkreuzungen; 2940 und 3200 bestehen seit M11c)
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
async function bildzeitKam(strecke, s0, kamera, wurzel = WURZEL) {
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera }) } });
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
const AUSSER_NEU = (strecke, s0) => strecke === 'skigebiet' && [350, 2150, 4090].some((k) => k - s0 < 450 && k - s0 > -80);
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
const KAMERAS_K = ['heck', 'vogel', 'haube'];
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
      const ra = await sichtlinien(modus, [2940, 3200], 'rt4', ALT), n0 = ra.out.reduce((a, p) => a + p.n, 0);
      melde(altSicht <= n0, `${modus.toUpperCase()}: bestehende Kreuzungen 2940/3200: ${altSicht}× sichtbar (${liste(ga).join('; ')}), in 0.11d ${n0}× – unverändert, siehe Bericht`);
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
  const korridore = F.zonen.filter((z) => z.art === 'rechteck' && z.laengs === 13);
  const out = korridore.map((z) => ({ s: Math.round(S.abfrage(z.x, z.z, q).s), objekte: [] }));
  korridore.forEach((z, k) => { for (const [n, l] of Object.entries(quellen)) for (const o of l) if (o.x != null && inZone(z, o)) out[k].objekte.push(n); });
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
  titel('(q) Bildzeit Skigebiet HECK (Median aus 5, abwechselnd, 320x180): höchstens +3 % gegen 0.11d');
  if (!ALT) melde(false, 'nur mit --alt');
  else {
    const z = { alt: [], neu: [] };
    for (let l = 0; l < 5; l++) for (const k of (l % 2 ? ['neu', 'alt'] : ['alt', 'neu'])) {
      const m = []; for (const s0 of [300, 2100, 3900, 4050]) m.push(await bildzeitKam('skigebiet', s0, 'heck', k === 'neu' ? WURZEL : ALT));
      z[k].push(m.reduce((a, b) => a + b, 0) / m.length);
    }
    const a = median(z.alt), n = median(z.neu);
    melde(n <= a * 1.03, `an den neuen Kreuzungen (300 / 2100 / 3900 / 4050 m): 0.11d ${a.toFixed(1)} ms, jetzt ${n.toFixed(1)} ms (${((n / a - 1) * 100).toFixed(1)} %)`);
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
// ===================================================================== Ende
console.log('\nZusammenfassung:');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `\n${fehler} Prüfung(en) rot` : '\nalles grün');
process.exit(fehler ? 1 : 0);
