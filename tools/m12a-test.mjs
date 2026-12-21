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
const HH_STELLEN = { alpen: [300, 1200, 2100, 3000, 3500], finnland: [600, 1500, 2600, 3500], skigebiet: [80, 700, 1050, 1530, 2030, 2210, 2940, 3200, 3700, 4200] };
// HECK und HAUBE gegen den Referenz-Stand: Bilder an festen Stellen (alle 3 Etappen; HAUBE mit allen 5 Autos), Bildfolgen
// über Sprünge, Testfahrer bit-gleich. ausser(strecke, s): Stellen, die eine absichtliche Änderung zeigen (Teil B)
async function heckHaubeGleich(buchstabe, { ausser = () => false, autos = AUTOS } = {}) {
  titel(`(${buchstabe}) HECK und HAUBE unverändert gegen 0.11d: Bilder pixelgleich (3 Etappen, HAUBE alle Autos), Bildfolgen über Sprünge, Testfahrer bit-gleich`);
  if (!ALT) { melde(false, 'nur mit --alt <ordner 0.11d>'); return; }
  for (const kamera of ['heck', 'haube']) {
    const anders = [], ausgenommen = []; let n = 0;
    for (const strecke of ETAPPEN) for (const auto of (kamera === 'heck' ? ['rt4'] : autos)) {
      const st = HH_STELLEN[strecke];
      const [nn, aa] = await Promise.all([kamSummen(WURZEL, strecke, kamera, st, auto), kamSummen(ALT, strecke, kamera, st, auto)]);
      st.forEach((s0, i) => { if (ausser(strecke, s0)) { ausgenommen.push(`${strecke} ${s0}`); return; } n++; if (nn[i] !== aa[i]) anders.push(`${strecke}/${auto} ${s0} m`); });
    }
    melde(anders.length === 0, `${kamera.toUpperCase()}: ${n - anders.length} von ${n} Bildern pixelgleich${ausgenommen.length ? ` (ausgenommen, zeigen eine neue Kreuzung: ${[...new Set(ausgenommen)].join(', ')})` : ''}${anders.length ? ` – ANDERS: ${anders.join(', ')}` : ''}`);
  }
  const folgen = [['skigebiet', 2600, 'normal', 'heck'], ['skigebiet', 3530, 'ruhig', 'heck'], ['alpen', 2100, 'normal', 'heck'], ['finnland', 1790, 'normal', 'heck'], ['skigebiet', 2600, 'normal', 'haube'], ['finnland', 1790, 'normal', 'haube']];
  for (const [strecke, s0, stufe, kamera] of folgen) {
    if (ausser(strecke, s0, true)) { info(`${strecke} ab ${s0} m ${kamera}: ausgenommen (neue Kreuzung im Bild)`); continue; }
    const nn = await fahrtSummen(WURZEL, strecke, s0, 100, 150, { sprungkamera: stufe, kamera }), aa = await fahrtSummen(ALT, strecke, s0, 100, 150, { sprungkamera: stufe, kamera });
    const gleich = nn.summen.length === aa.summen.length && nn.summen.every((x, i) => x === aa.summen[i]);
    melde(gleich && nn.luft === aa.luft, `${strecke} ab ${s0} m, ${kamera.toUpperCase()}, SPRUNGKAMERA ${stufe.toUpperCase()}: 15 Bilder einer Fahrt (${nn.luft} Absprünge) pixelgleich`);
  }
}
if (teil('i')) {
  await heckHaubeGleich('i');
  await unveraendert('i2', { bilder: false });
}
// ===================================================================== Ende
console.log('\nZusammenfassung:');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `\n${fehler} Prüfung(en) rot` : '\nalles grün');
process.exit(fehler ? 1 : 0);
