// Meilenstein 13a prüfen:  node tools/m13a-test.mjs --alt <ordner 0.12b> [--nur a,b,...] [--strecken alpen] [--lang]
// (0.12b: git worktree add <ordner> df9b30c). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.12b
const STRECKEN = (arg('--strecken') || 'alpen,finnland,skigebiet').split(',');
let fehler = 0, aktuell = null; const ergebnisse = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const info = (text) => console.log(`       ${text}`);
const LOG = process.env.M13A_LOG || '/tmp/m13a'; fs.mkdirSync(LOG, { recursive: true });
const median = (l) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; }, f1 = (x) => x.toFixed(1);
const parallel = async (liste, f, n = 4) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < liste.length) await f(liste[i++]); })); };
const HILFEN = fs.readdirSync(path.join(WURZEL, 'tools')).filter((x) => /-browser\.js$/.test(x));

// Spiel öffnen; uhr: eigene Bild-Uhr (__bild(n), __foto() = Prüfsumme von 3D-Bild und HUD), sonst steht die Physik still
async function oeffne(adresse, { wurzel = WURZEL, auto = 'rt4', breite = 640, hoehe = 360, geraet, einst = null, speicher = {}, uhr = false, menue = false, ton = false, args } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, auto, ...(args ? { args } : {}), ...(geraet ? { geraet } : {}) });
  await s.page.addInitScript((sp) => { for (const [k, v] of Object.entries(sp)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, { ...speicher, ...(einst ? { 'alpineRally.einstellungen': JSON.stringify(einst) } : {}) });
  if (uhr) await s.page.addInitScript(() => {
    let jetzt = 0, z = 1; const warte = [];
    Math.random = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    performance.now = () => jetzt; window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; }; window.cancelAnimationFrame = () => {};
    window.__bild = (n) => { for (let i = 0; i < n; i++) { jetzt += 1000 / 60; for (const f of warte.splice(0)) f(jetzt); } };
    window.__foto = () => { window.__bild(1); const a = document.getElementById('spiel'), h = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 320; c.height = 180;
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(a, 0, 0, 320, 180); x.drawImage(h, 0, 0, 320, 180); const d = new Uint32Array(x.getImageData(0, 0, 320, 180).data.buffer); let p = 2166136261; for (let i = 0; i < d.length; i++) p = Math.imul(p ^ d[i], 16777619); return p >>> 0; };
  });
  for (const d of HILFEN) await s.page.route(`**/tools/${d}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', d), 'utf8') }));
  await s.page.goto(`${s.url}/index.html?${menue ? '' : 'menue=aus&'}${ton ? '' : 'ton=aus&'}${adresse}`);
  await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
  if (!uhr && !menue) await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.requestAnimationFrame = () => 0; });
  s.ruf = (name, a = {}, datei = 'm13a-browser.js') => s.page.evaluate(async ([d, n, x]) => (await import(`/tools/${d}`))[n](x), [datei, name, a]);
  return s;
}

// ===================================================================== Bäume (Teile A und B)
if (teil('b')) {
  titel('(b) Bäume und Hindernisse stehen genau wie in 0.12b (jede Zahl gleich)');
  await parallel(STRECKEN, async (strecke) => {
    const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, { wurzel }); const x = await s.page.evaluate(() => {
      const A = window.__alpineRally, P = A.pflanzen, z = (l) => JSON.stringify(l.map((t) => [t.x, t.y, t.z, t.h, t.b, t.variante, t.hell, t.spiegeln, t.r]));
      const pruef = (t) => { let p = 2166136261; for (let i = 0; i < t.length; i++) p = Math.imul(p ^ t.charCodeAt(i), 16777619); return p >>> 0; };
      const listen = { tannen: P.tannen, laub: P.laubbaeume, steine: P.steine, jung: A.deko.jungTannen, fern: A.deko.fernbaeume, buesche: A.deko.buesche, hindernisse: P.hindernisse, rand: A.strassenrand.hindernisse };
      return Object.fromEntries(Object.entries(listen).map(([n, l]) => [n, `${l.length}/${pruef(z(l))}`])); }); await s.schliessen(); return x; }));
    const anders = Object.keys(r[1]).filter((k) => r[0][k] !== r[1][k]);
    melde(!anders.length, `${strecke}: ${anders.length ? `ANDERS: ${anders.join(', ')}` : Object.entries(r[0]).map(([k, v]) => `${k} ${v.split('/')[0]}`).join(', ')}`);
  }, 2);
}
if (teil('d')) {
  titel('(d) Baum-Dreiecke im Bild höchstens rund 150\'000, wenige Zeichenaufrufe (alle 20 m, vier Kameras)');
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`), r = await s.ruf('DREIECKE', {}); await s.schliessen(); const { ueberlauf, ...k } = r;
    melde(Object.values(k).every((x) => x.max <= 155000 && x.aufrufe <= 16) && !ueberlauf, `${strecke}: ${Object.entries(k).map(([n, x]) => `${n} max ${Math.round(x.max / 1000)}k (${x.bei} m), Mittel ${Math.round(x.mittel / 1000)}k, ${x.aufrufe} Aufrufe`).join('; ')}`);
  }, 3);
}
if (teil('k')) {
  titel('(k) Kamera steckt nie sichtbar in einer Krone (ganze Etappe, alle vier Kameras; Bäume näher als 0.6 m sind unsichtbar)');
  await parallel(STRECKEN.flatMap((st) => ['heck', 'vogel', 'haube', 'cockpit'].map((m) => [st, m])), async ([strecke, modus]) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`), r = await s.ruf('KRONEN', { modus }); await s.schliessen();
    melde(r.sichtbar === 0 && r.bilder > 3000 && r.modus === modus && r.gegen, `${strecke} ${modus}: ${r.bilder} Bilder, ${r.inKrone} mit Kamera in oder an einer Krone; mit gestellten Lagen ${r.geprueft} gezeichnet, ${r.sichtbar} sichtbar (nächste ${r.naechste.toFixed(2)} m, Gegenprobe aus 9 m ${r.gegen ? 'sichtbar' : 'FEHLT'})`);
  }, 4);
}
if (teil('t')) {
  titel('(t) Bildzeit höchstens rund +25 % gegen 0.12b (640x360, Median aus 5, abwechselnd gemessen)');
  const ST = { alpen: [[850, 'heck'], [1500, 'heck'], [850, 'vogel'], [2600, 'vogel']], finnland: [[700, 'heck'], [850, 'heck'], [2500, 'heck'], [850, 'vogel']], skigebiet: [[700, 'heck'], [1500, 'heck'], [3500, 'heck'], [700, 'vogel']] };
  for (const strecke of STRECKEN) {
    const adr = `strecke=${strecke}&aufloesung=640x360`, s = await Promise.all([oeffne(adr, { wurzel: ALT }), oeffne(adr), oeffne(adr, { einst: { baeume: 'einfach' } })]), z = [[], [], []];
    for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) z[k].push(await s[k].ruf('BILDZEIT', { stellen: ST[strecke] }));
    for (const x of s) await x.schliessen();
    const m = z.map((l) => ST[strecke].map((_, i) => median(l.map((x) => x[i])))), ges = m.map((x) => x.reduce((a, b) => a + b, 0)), p = (k) => (ges[k] / ges[0] - 1) * 100;
    melde(p(1) <= 27 && p(2) <= 10, `${strecke}: 0.12b ${f1(ges[0] / 4)} ms, 3D ${f1(ges[1] / 4)} ms (${p(1) >= 0 ? '+' : ''}${f1(p(1))} %), EINFACH ${p(2) >= 0 ? '+' : ''}${f1(p(2))} %; je Stelle 3D ${ST[strecke].map(([q, w], i) => `${q} ${w} ${((m[1][i] / m[0][i] - 1) * 100).toFixed(0)} %`).join(', ')}`);
  }
}
// ===================================================================== Unveränderliches
const HEUTE = { alpen: 'tag', finnland: 'abend', skigebiet: 'tag' }, STELLEN = { alpen: [200, 1100, 2100, 3100], finnland: [300, 1500, 2700, 3900], skigebiet: [290, 1200, 2080, 2880, 3800] };
if (teil('p')) {
  titel('(p) Heutiger Look mit BÄUME = EINFACH, neue Himmels-Teile ausgeblendet: Bilder pixelgleich, Kamerafahrt und Fahrphysik bit-gleich zu 0.12b');
  await parallel(STRECKEN, async (strecke) => {
    const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180${wurzel === WURZEL ? '&himmel=alt' : ''}`, { wurzel, einst: { baeume: 'einfach', kamera: 'heck' } }), x = await s.ruf('UNVERAENDERT', { stellen: STELLEN[strecke] }, 'm12a2-browser.js'); await s.schliessen(); return x; }));
    const anders = []; let n = 0; for (const g of ['physik', 'kamera', 'bilder']) for (const k in r[1][g]) { n++; if (r[0][g][k] !== r[1][g][k]) anders.push(`${g} ${k}`); }
    melde(!anders.length, `${strecke}: ${anders.length ? `ANDERS: ${anders.join(', ')}` : `${n} Vergleiche gleich (4 Fahrten, 3 Kamerafahrten, ${Object.keys(r[1].bilder).length} Bilder)`}`);
  }, 2);
}
//EINFUEGEN
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
