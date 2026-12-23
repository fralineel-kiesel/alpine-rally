// Meilenstein 13c prüfen:  node tools/m13c-test.mjs --alt <ordner 0.13b> [--nur a,b,...] [--strecken alpen] [--lang]
// (0.13b: git worktree add <ordner> fddf5e6). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.13b
const STRECKEN = (arg('--strecken') || 'alpen,finnland,skigebiet').split(','), ZEITEN = (arg('--zeiten') || 'morgen,tag,abend,nacht').split(',');
let fehler = 0, aktuell = null; const ergebnisse = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const LOG = process.env.M13C_LOG || '/tmp/m13c'; fs.mkdirSync(LOG, { recursive: true });
const median = (l) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; }, f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
const parallel = async (liste, f, n = 4) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < liste.length) await f(liste[i++]); })); };
const HILFEN = fs.readdirSync(path.join(WURZEL, 'tools')).filter((x) => /-browser\.js$/.test(x));

// Spiel öffnen (die Physik steht still); einst: gespeicherte Einstellungen
async function oeffne(adresse, { wurzel = WURZEL, auto = 'rt4', breite = 640, hoehe = 360, einst = null, menue = false, uhr = false } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, auto });
  if (einst) await s.page.addInitScript((e) => { if (!localStorage.getItem('alpineRally.einstellungen')) localStorage.setItem('alpineRally.einstellungen', e); }, JSON.stringify(einst));
  if (uhr) await s.page.addInitScript(() => { let jetzt = 0, z = 1; const warte = []; Math.random = () => { z = (z * 16807) % 2147483647; return z / 2147483647; }; performance.now = () => jetzt; window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; }; window.cancelAnimationFrame = () => {}; window.__bild = (n) => { for (let i = 0; i < n; i++) { jetzt += 1000 / 60; for (const f of warte.splice(0)) f(jetzt); } }; });
  for (const d of HILFEN) await s.page.route(`**/tools/${d}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', d), 'utf8') }));
  await s.page.goto(`${s.url}/index.html?${menue ? '' : 'menue=aus&'}ton=aus&${adresse}`);
  await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
  if (!uhr && !menue) await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.requestAnimationFrame = () => 0; });
  s.ruf = (name, a = {}, datei = 'm13c-browser.js') => s.page.evaluate(async ([d, n, x]) => (await import(`/tools/${d}`))[n](x), [datei, name, a]);
  return s;
}
const TAGS = ZEITEN.filter((z) => z !== 'nacht'), STELLEN = { alpen: [40, 700, 1500, 2600, 3500], finnland: [300, 1500, 2700, 4000], skigebiet: [290, 1200, 2080, 2880, 3800] };
if (teil('p')) {
  titel('(p) MORGEN, TAG, ABEND mit Licht aus und ohne Batterie: pixelgleich zu 0.13b (vier Kameras, mit Bäumen und Schatten)');
  await parallel(STRECKEN.flatMap((st) => TAGS.map((z) => [st, z])), async ([strecke, zeit]) => {
    const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=${zeit}`, { wurzel, uhr: true }); await s.page.evaluate(() => { window.__bild(3); window.__alpineRally.anhalten = true; }); const x = await s.ruf('PIXEL', { stellen: STELLEN[strecke] }, 'm13b-browser.js'); await s.schliessen(); return x; }));
    const anders = []; for (const k in r[1]) { const a = Buffer.from(r[0][k], 'base64'), b = Buffer.from(r[1][k], 'base64'); let n = 0, m = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { n++; m = Math.max(m, Math.abs(a[i] - b[i])); } if (n) anders.push(`${k}: ${n} Werte, höchstens ${m}`); }
    melde(!anders.length, `${strecke} ${zeit}: ${Object.keys(r[1]).length} Bilder ${anders.length ? `ANDERS: ${anders.join(' | ')}` : 'pixelgleich'}`);
  }, 2);
}
if (teil('a')) {
  titel('(a) Fahrphysik bit-gleich zu 0.13b: jede Etappe, alle vier Zeiten, nachts dazu mit Fernlicht und Batterie AUS (je zwei ganze Fahrten, jeder Rechenschritt)');
  const F = async ({ stile }) => { const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, Q = A.querungen, out = {}; if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
    const f64 = new Float64Array(5), u32 = new Uint32Array(f64.buffer); for (const st of stile) { let h = 2166136261, n = 0; const r = f.fahreEtappe(A, st, () => { f64[0] = P.x; f64[1] = P.z; f64[2] = P.richtung; f64[3] = P.vVor; f64[4] = A.getriebe.drehzahl || 0; for (let i = 0; i < 10; i++) h = Math.imul(h ^ u32[i], 16777619); n++; }); out[st] = `${r.zeit}/${h >>> 0}/${n}`; } return out; };
  const jobs = STRECKEN.flatMap((st) => [[st, null], ...ZEITEN.map((z) => [st, z]), [st, 'nacht', true]]), erg = {};
  await parallel(jobs, async ([strecke, z, fern]) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180${z ? `&zeit=${z}` : ''}`, { wurzel: z ? WURZEL : ALT, einst: fern ? { batterie: 'aus' } : null }); if (fern) await s.page.evaluate(() => window.__alpineRally.lampen.setze('fern')); erg[`${strecke}/${z}${fern ? ' fern' : ''}`] = JSON.stringify(await s.page.evaluate(F, { stile: ['flott', 'wand'] })); await s.schliessen(); });
  for (const st of STRECKEN) { const soll = erg[`${st}/null`], L4 = [...ZEITEN, 'nacht fern'], anders = L4.filter((z) => erg[`${st}/${z}`] !== soll); melde(!anders.length, `${st}: ${L4.length} Läufe ${anders.length ? `ANDERS: ${anders.join(', ')}` : `gleich (${soll.replace(/["{}]/g, '')})`}`); }
}
if (teil('d')) {
  titel('(d) Der Deckel: nachts mit Licht ist nichts heller als dieselbe Stelle am Tag (alle vier Kameras, mit und ohne Batterie); ohne Licht ist die Strasse nur zu ahnen');
  const ORTE = { alpen: [700, 2600], finnland: [850, 2700], skigebiet: [290, 2880] };
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=640x360&zeit=nacht`), r = await s.ruf('DECKEL', { stellen: ORTE[strecke] }), n = await s.ruf('DUNKEL', { stellen: ORTE[strecke] }); await s.schliessen();
    const F = [['aus', 'abblend', 0.7], ['aus', 'fern', 0.85], ['an', 'abblend', 0.85], ['an', 'fern', 0.93]].map(([b, l, max]) => { const x = r.filter((q) => q.b === b && q.l === l), a = x.map((q) => q.anteil); return { n: `${l}${b === 'an' ? ' + Batterie' : ''}`, von: Math.min(...a), bis: Math.max(...a), max, st: Math.min(...x.map((q) => q.streuung)) }; });
    const mehr = r.reduce((a, q) => a + q.drueber, 0), alle = r.reduce((a, q) => a + q.punkte, 0), st = Math.max(...n.flatMap((q) => [q.nacht.strasse, q.nacht.rand]));
    melde(F.every((f) => f.bis <= f.max && f.von > 0.35 && f.st > 6) && mehr / alle < 0.001 && st < 14, `${strecke}: hellste Stelle gegen Tag ${F.map((f) => `${f.n} ${Math.round(f.von * 100)}–${Math.round(f.bis * 100)} %`).join(', ')}; heller als am Tag ${mehr} von ${alle} Punkten; ohne Licht Strasse/Rand ${n.map((q) => `${f1(q.nacht.strasse)}/${f1(q.nacht.rand)}`).join(', ')} von 255`);
  }, 3);
}
//@@MEHR
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
