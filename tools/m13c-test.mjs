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
  titel('(a) Fahrphysik trocken bit-gleich zu 0.13b: jede Etappe, alle vier Zeiten, nachts dazu mit Fernlicht und Batterie AUS (je zwei ganze Fahrten, jeder Rechenschritt)');
  const F = async ({ stile }) => { const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, Q = A.querungen, out = {}; if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
    const f64 = new Float64Array(5), u32 = new Uint32Array(f64.buffer); for (const st of stile) { let h = 2166136261, n = 0; const r = f.fahreEtappe(A, st, () => { f64[0] = P.x; f64[1] = P.z; f64[2] = P.richtung; f64[3] = P.vVor; f64[4] = A.getriebe.drehzahl || 0; for (let i = 0; i < 10; i++) h = Math.imul(h ^ u32[i], 16777619); n++; }); out[st] = `${r.zeit}/${h >>> 0}/${n}`; } return out; };
  const jobs = STRECKEN.flatMap((st) => [[st, null], ...ZEITEN.map((z) => [st, z]), [st, 'nacht', true]]), erg = {};
  await parallel(jobs, async ([strecke, z, fern]) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180${z ? `&zeit=${z}` : ''}`, { wurzel: z ? WURZEL : ALT, einst: fern ? { batterie: 'aus' } : null }); if (fern) await s.page.evaluate(() => window.__alpineRally.lampen.setze('fern')); erg[`${strecke}/${z}${fern ? ' fern' : ''}`] = JSON.stringify(await s.page.evaluate(F, { stile: ['flott', 'wand'] })); await s.schliessen(); });
  for (const st of STRECKEN) { const soll = erg[`${st}/null`], L4 = [...ZEITEN, 'nacht fern'], anders = L4.filter((z) => erg[`${st}/${z}`] !== soll); melde(!anders.length, `${st}: ${L4.length} Läufe ${anders.length ? `ANDERS: ${anders.join(', ')}` : `gleich (${soll.replace(/["{}]/g, '')})`}`); }
}
if (teil('n')) {
  titel('(n) Nass fahren: Bremsweg aus 100 km/h (ohne Browser), alle Etappen mit allen fünf Autos trocken und nass, aus der Wiese herausfahren');
  const { spawnSync } = await import('node:child_process'), AUTOS = ['rt4', 'delto', 'escorta', 'l073', 'imprexa'];
  for (const st of ['alpen', 'skigebiet'].filter((x) => STRECKEN.includes(x))) { const r = spawnSync(process.execPath, [path.join(WURZEL, 'tools/m13c-bremsweg.mjs'), st], { encoding: 'utf8' }), z = JSON.parse(r.stdout);
    for (const [art, von, bis] of st === 'alpen' ? [['asphalt', 20, 30], ['bankett', 5, 30], ['schotter', 12, 30], ['wiesenweg', 12, 30], ['gras', 5, 30]] : [['schnee', 5, 20], ['eis', 3, 20], ['tiefschnee', 0, 10]]) { const w = Object.values(z).map((x) => x[art]), p = w.map((x) => (x.nass.bremsweg / x.trocken.bremsweg - 1) * 100); melde(p.every((x) => x >= von && x <= bis) && w.every((x) => x.nass.kreis < x.trocken.kreis && (!x.nass.dreher || x.trocken.dreher)), `${art}: Bremsweg ${f1(median(w.map((x) => x.trocken.bremsweg)))} → ${f1(median(w.map((x) => x.nass.bremsweg)))} m (+${Math.round(Math.min(...p))} bis +${Math.round(Math.max(...p))} %), Tempo im 50-m-Kreis ${f1(median(w.map((x) => x.trocken.kreis)))} → ${f1(median(w.map((x) => x.nass.kreis)))} km/h, kein neuer Dreher`); } }
  await parallel(STRECKEN.flatMap((st) => AUTOS.map((a) => [st, a])), async ([strecke, auto]) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, { auto }), r = await s.ruf('FAHRT', { stile: ['vorsichtig', 'mittel', 'digital'], wetter: ['trocken', 'regen'] }), x = auto === 'escorta' || auto === 'rt4' ? await s.ruf('RAUS', {}) : null; await s.schliessen();
    const F = (w, st) => r.find((q) => q.w === w && q.st === st), sauber = (q) => q.ziel && !q.aufpralle.length && !q.haenger && !q.bad && !q.dreher && !q.cps, zeile = (st) => { const t = F('trocken', st), n = F('regen', st); return `${st} ${f1(t.zeit)} → ${f1(n.zeit)} s (${n.zeit >= t.zeit ? '+' : ''}${f1((n.zeit / t.zeit - 1) * 100)} %)${sauber(n) ? '' : ` ${n.aufpralle.length} Treffer (trocken ${t.aufpralle.length})`}`; };
    // Vorsichtig muss nass immer sauber sein; mittel und digital höchstens ein Treffer mehr als trocken (der Lanza 073 rutscht in Finnland auch trocken hinaus)
    melde(sauber(F('regen', 'vorsichtig')) && ['mittel', 'digital'].every((st) => F('regen', st).ziel && F('regen', st).aufpralle.length <= F('trocken', st).aufpralle.length + 1) && (!x || x.regen.nein.length <= x.trocken.nein.length + 2), `${strecke} ${auto}: ${['vorsichtig', 'mittel', 'digital'].map(zeile).join(', ')}${x ? `; aus der Wiese trocken ${x.trocken.n - x.trocken.nein.length}, nass ${x.regen.n - x.regen.nein.length} von ${x.regen.n} Stellen` : ''}`);
  });
}
if (teil('w')) {
  titel('(w) Wechsel durch alle acht Kombinationen aus Zeit und Wetter und zurück: Tag trocken danach pixelgleich, keine neuen Shader, nichts bleibt liegen');
  await parallel(STRECKEN, async (strecke) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=tag`, { uhr: true }); await s.page.evaluate(() => { window.__bild(3); window.__alpineRally.anhalten = true; });
    const r = await s.ruf('WECHSEL', { stellen: STELLEN[strecke].slice(0, 3).flatMap((q) => [[q, 'heck'], [q, 'haube']]) }); await s.schliessen(); const summe = (k) => r.reduce((a, x) => a + x[k], 0);
    melde(!summe('tag') && !summe('gleich') && r.every((x) => !x.shader && !x.rest) && !s.fehler.length, `${strecke}: ${r.length} Stellen, danach ${summe('tag')} Farbwerte anders, neue Shader ${summe('shader')}, ${summe('gleich') ? `${summe('gleich')} Wechsel ohne sichtbare Wirkung` : 'jeder Wechsel sichtbar'}, ${r.some((x) => x.rest) ? 'ES BLEIBT ETWAS LIEGEN' : 'nichts bleibt liegen'}`); }, 3);
}
if (teil('r')) {
  titel('(r) Regen unterwegs: Tropfen, Gischt, Pfützen mit Spritzern, Schmutz, kein Staub; Zeichenaufrufe; trocken nichts davon');
  await parallel(STRECKEN.filter((x) => x !== 'skigebiet'), async (strecke) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=tag&wetter=regen`, { uhr: true }), r = await s.ruf('UNTERWEGS', {}); await s.schliessen();
    melde(r.pfuetzen >= 50 && r.aufStrasse && !r.hindernis && r.nass.schwall >= 3 && r.nass.gischt > 30 && r.nass.staub === 0 && r.nass.dreck > r.trocken.dreck && r.nass.dreckig < r.trocken.dreckig * 0.7 && !r.trocken.gischt && !r.trocken.schwall && !r.trocken.sichtbar && r.licht === 'abblend' && !s.fehler.length, `${strecke}: ${r.pfuetzen} Pfützen, alle auf der Fahrbahn; 900 m gefahren: ${r.nass.schwall}-mal gespritzt, bis ${r.nass.gischt} Gischt-Wolken, Staub ${r.nass.staub}, Dreck ${f2(r.nass.dreck)} (trocken ${f2(r.trocken.dreck)}), stark schmutzig nach ${r.nass.dreckig} m (trocken ${r.trocken.dreckig} m); trocken nichts davon; Start mit ${r.licht}; Garbage ${r.nass.garbage} kB in 300 Bildern`); });
}
if (teil('k')) {
  titel('(k) Ton (offline gerechnet): Motor bleibt klar lauter als Regen, trocken genau wie 0.13b');
  const M = { drehzahl: 5500, gas: 1, tempo: 28, vVor: 28, gang: 3 }, faelle = { voll: M, leer: {}, vollNass: { ...M, regen: true }, innenNass: { ...M, regen: true, innen: true }, leerNass: { regen: true }, regen: { modus: 'ziel', drehzahl: 0, regen: true }, dach: { modus: 'ziel', drehzahl: 0, regen: true, innen: true } };
  const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne('strecke=alpen&aufloesung=320x180', { wurzel }), x = await s.ruf('TON', { faelle: wurzel === ALT ? { voll: M, leer: {} } : faelle, einzeln: wurzel === ALT ? [] : [['platsch', 'pfuetze', 1, 1]] }); await s.schliessen(); return x; }));
  melde(Math.abs(r[0].voll.rms - r[1].voll.rms) < 1e-3 && Math.abs(r[0].leer.rms - r[1].leer.rms) < 1e-3, `trocken gleich laut wie 0.13b (Unterschied ${Math.abs(r[0].voll.rms - r[1].voll.rms).toExponential(1)} dB; Vollgas ${f1(r[0].voll.rms)} dB, Leerlauf ${f1(r[0].leer.rms)} dB)`);
  melde(r[0].regen.rms < r[0].leer.rms - 6 && r[0].dach.rms < r[0].leer.rms - 4 && r[0].regen.rms > -40 && Math.abs(r[0].vollNass.rms - r[0].voll.rms) < 1.5 && Object.values(r[0]).every((x) => x.spitze < 0.98), `Regen allein ${f1(r[0].regen.rms)} dB, Prasseln im Cockpit ${f1(r[0].dach.rms)} dB, Vollgas im Regen ${f1(r[0].vollNass.rms)} dB, Pfütze ${f1(r[0].platsch.rms)} dB; nichts übersteuert`);
}
if (teil('g')) {
  titel('(g) Gewitter: alle 20 bis 40 s ein einzelnes, weich ausklingendes Aufleuchten, nie kurz nach dem Start, nie reines Weiss, Donner danach');
  await parallel(['tag', 'nacht'], async (zeit) => { const s = await oeffne(`strecke=alpen&aufloesung=320x180&zeit=${zeit}&wetter=regen`), r = await s.ruf('GEWITTER', {}); await s.schliessen();
    melde(r.zeiten[0] >= 12 && Math.min(...r.abstand) >= 19.9 && Math.max(...r.abstand) <= 40.1 && r.wechsel <= r.zeiten.length && r.donner.length >= r.zeiten.length - 1 && r.donner.every((d) => d > 0.8 && d < 3) && r.blitz.mittel > r.vorher.mittel * 1.1 && r.blitz.weiss <= r.vorher.weiss + 5 && Math.abs(r.nachher.mittel - r.vorher.mittel) < 0.5, `${zeit}: ${r.zeiten.length} Blitze in 10 Minuten, erster nach ${f1(r.zeiten[0])} s, Abstand ${f1(Math.min(...r.abstand))} bis ${f1(Math.max(...r.abstand))} s, jeder hellt einmal auf und klingt in ${f1(r.langs)} s aus; Donner ${f1(Math.min(...r.donner))} bis ${f1(Math.max(...r.donner))} s später; Bild im Mittel ${f1(r.vorher.mittel)} → ${f1(r.blitz.mittel)}, hellster Punkt ${Math.round(r.blitz.h)} von 255`); });
}
if (teil('i')) {
  titel('(i) Cockpit und Limits bei Regen, alle fünf Autos: höchstens 12 Zeichenaufrufe (Cockpit 13), Wischer laufen, freie Sicht auf die Strasse');
  await parallel(['rt4', 'delto', 'escorta', 'l073', 'imprexa'], async (auto) => { const s = await oeffne('strecke=alpen&aufloesung=320x180&zeit=tag', { auto, einst: { auto } }), r = await s.ruf('WAGEN'); await s.schliessen();
    melde(r.heck <= 12 && r.haube <= 12 && r.cockpit <= 13 && Math.abs(r.umkehren - 20 / 1.35 * 2) < 2.5 && r.verdeckt < 0.3 && !r.trocken && !s.fehler.length, `${auto}: Aufrufe Heck ${r.heck}, Haube ${r.haube}, Cockpit ${r.cockpit}; Wischer kehrt ${r.umkehren}-mal in 20 s um; auf der Strasse voraus ${Math.round(r.verdeckt * 100)} % der Punkte von Tropfen berührt`); });
}
//@@MEHR
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
