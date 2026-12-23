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
    melde(r.pfuetzen >= 50 && r.aufStrasse && !r.hindernis && r.nass.schwall >= 3 && r.nass.gischt > 30 && r.nass.staub === 0 && r.nass.dreck > r.trocken.dreck && r.nass.dreckig < r.trocken.dreckig * 0.7 && !r.trocken.gischt && !r.trocken.schwall && !r.trocken.sichtbar && r.licht === 'abblend' && !s.fehler.length, `${strecke}: ${r.pfuetzen} Pfützen, alle auf der Fahrbahn; 900 m gefahren: ${r.nass.schwall}-mal gespritzt, bis ${r.nass.gischt} Gischt-Wolken, Staub ${r.nass.staub}, Dreck ${f2(r.nass.dreck)} (trocken ${f2(r.trocken.dreck)}), stark schmutzig nach ${r.nass.dreckig} m (trocken ${r.trocken.dreckig} m); trocken nichts davon; Start mit ${r.licht}`); });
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
if (teil('h')) {
  titel('(h) Sicht bei Regen und Schneesturm: die Strasse hebt sich auch auf 80 m klar vom Rand ab (Farbabstand, 0 bis 441)');
  const ORTE = { alpen: [300, 620, 1100, 2500, 2700], finnland: [250, 700, 1500, 2600, 3700], skigebiet: [300, 700, 1300, 2700, 3000] };
  await parallel(STRECKEN.flatMap((st) => ['tag', 'nacht'].map((z) => [st, z])), async ([strecke, zeit]) => { const s = await oeffne(`strecke=${strecke}&aufloesung=640x360&zeit=${zeit}`), r = await s.ruf('SICHT', { stellen: ORTE[strecke], zeit }); await s.schliessen();
    melde(r.regen[0] > 12 && r.regen[1] > (zeit === 'nacht' ? 6 : 12), `${strecke} ${zeit}: 40 / 80 / 120 m trocken ${r.trocken.map(Math.round).join(' / ')}, nass ${r.regen.map(Math.round).join(' / ')}`); });
}
if (teil('s') && STRECKEN.includes('skigebiet')) {
  titel('(s) Schneesturm im Skigebiet: Flocken und Böen statt Regen, keine Pfützen, kein Gewitter, keine nasse Strasse, Schneestaub bleibt, Wischer laufen, Wind ist zu hören');
  const M = { drehzahl: 5500, gas: 1, tempo: 28, vVor: 28, gang: 3, untergrund: 'schnee' }, s = await oeffne('strecke=skigebiet&aufloesung=320x180&zeit=nacht&wetter=regen', { uhr: true });
  const r = await s.page.evaluate(() => { const A = window.__alpineRally, R = A.regen; A.renderer.render = () => {}; A.start({ countdown: false }); A.setzeAuf(1500); A.kams.setze('cockpit', false); A.testEingabe = { gas: 0.6 }; let min = 1, max = 0, d = 0, staub = 0; for (let i = 0; i < 3600; i++) { window.__bild(1); if (i > 300) { min = Math.min(min, R.boe); max = Math.max(max, R.boe); } if (A.physik.tempo > 8 && i % 10 === 0) { A.physik.vx *= 0.6; A.physik.vz *= 0.6; } staub = Math.max(staub, A.staub.zustand.aktiv); } return { eintrag: A.wetter.eintrag, name: R.tropfen.name, sichtbar: R.tropfen.visible, pfuetzen: !!R.pfuetzen, blitze: R.blitze, naesse: A.lampen.naesse, min, max, staub, gischt: A.gischt.zustand.aktiv, scheibe: A.autoModell.innenraum.scheibe.mesh.visible, schnee: A.autoModell.innenraum.scheibe.mesh.material.uniforms.uSchnee.value, licht: A.lampen.licht }; });
  const t = await s.ruf('TON', { faelle: { still: { modus: 'ziel', drehzahl: 0 }, flau: { modus: 'ziel', drehzahl: 0, sturm: true, boe: 0 }, boe: { modus: 'ziel', drehzahl: 0, sturm: true, boe: 1 }, innen: { modus: 'ziel', drehzahl: 0, sturm: true, boe: 1, innen: true }, leer: {}, voll: M, vollSturm: { ...M, sturm: true, boe: 1 } } }); await s.schliessen();
  melde(r.eintrag === 'schneesturm' && r.sichtbar && !r.pfuetzen && !r.blitze && !r.naesse && r.max - r.min > 0.5 && !r.gischt && r.staub > 0 && r.scheibe && r.schnee === 1 && r.licht === 'abblend' && !s.fehler.length, `Eintrag ${r.eintrag}, Böen ${f2(r.min)} bis ${f2(r.max)} in einer Minute, Blitze ${r.blitze}, Pfützen ${r.pfuetzen}, Schneestaub bis ${r.staub} Wolken, Schnee auf der Scheibe, Start mit ${r.licht}`);
  melde(t.boe.rms > t.flau.rms + 4 && t.boe.rms < t.leer.rms - 4 && t.innen.rms < t.boe.rms && Math.abs(t.voll.rms - t.vollSturm.rms) < 1.5, `Wind flau ${f1(t.flau.rms)} dB, Böe ${f1(t.boe.rms)} dB (Cockpit ${f1(t.innen.rms)}), Motor im Leerlauf ${f1(t.leer.rms)} dB`);
}
if (teil('m')) {
  titel('(m) Wetterwahl: drei Einträge je Strecke, gemerkt, ZUFALL halb/halb bei jedem STARTEN, Neustart behält das Wetter, Start mit Licht; Tastatur, Gamepad, Maus, Touch; Texte de/en');
  await parallel(['alpen', 'skigebiet'].filter((x) => STRECKEN.includes(x)), async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, { menue: true }); await s.page.waitForTimeout(400);
    const r = await s.page.evaluate(async () => { const A = window.__alpineRally, T = await import('/js/texte.js'), E = await import('/js/einstellungen.js'), w = (n) => new Promise((x) => setTimeout(x, n)), alle = (p) => (typeof p.eintraege === 'function' ? p.eintraege() : p.eintraege), o = {};
      o.standard = [E.einstellungen.wetter, A.wetter.jetzt]; A.zumMenue(); await w(300); A.menue.oeffne(A.seiten.etappe); await w(400); const L = alle(A.seiten.etappe), z = L.find((e) => e.text === 'etappe.wetter'), i = L.indexOf(z); o.optionen = z.optionen().map((x) => T.t(x.text)); o.nachZeit = L[i - 1].text === 'etappe.zeit';
      for (let k = 0; k < 30 && A.menue.wahl !== i; k++) A.menue.taste('ArrowDown'); A.menue.taste('ArrowRight'); await w(60); o.rechts = [E.einstellungen.wetter, A.wetter.jetzt, A.tageszeit.nass, JSON.parse(localStorage.getItem('alpineRally.einstellungen')).wetter, A.lampen.licht];
      A.menue.taste('ArrowLeft'); await w(60); o.links = [E.einstellungen.wetter, A.wetter.jetzt, A.tageszeit.nass]; o.index = i;
      E.setze('wetter', 'zufall'); let n = 0, licht = true; for (let k = 0; k < 200; k++) { A.seiten.haupt.eintraege; } const start = alle(A.seiten.haupt).find((e) => e.text === 'menue.starten' || e.text === 'menue.start') || alle(A.seiten.haupt)[0]; for (let k = 0; k < 60; k++) { start.aktion(); if (A.wetter.nass) n++; if (A.wetter.nass && A.lampen.licht !== 'abblend') licht = false; if (k === 5) { const v = A.wetter.jetzt; A.lampen.setze('fern'); let gleich = true; for (let q = 0; q < 12; q++) { A.neuStarten(); if (A.wetter.jetzt !== v) gleich = false; } o.neustart = gleich; } A.zumHauptmenue(); }
      o.regen = n; o.licht = licht; o.fehlt = []; for (const sp of ['de', 'en']) { T.setzeSprache(sp); for (const k of ['etappe.wetter', 'etappe.wetterHinweis', 'wetter.trocken', 'wetter.regen', 'wetter.schneesturm', 'wetter.zufall']) if (T.t(k) === k) o.fehlt.push(`${sp} ${k}`); } T.setzeSprache('de'); E.setze('wetter', 'trocken'); return o; });
    // Maus und Gamepad auf der Zeile WETTER
    const p = await s.page.evaluate(async (i) => { const A = window.__alpineRally, w = (n) => new Promise((x) => setTimeout(x, n)), E = await import('/js/einstellungen.js'), o = {}; A.menue.oeffne(A.seiten.etappe); await w(400); for (let k = 0; k < 30 && A.menue.wahl !== i; k++) A.menue.taste('ArrowDown'); await w(100);
      let kn = []; navigator.getGamepads = () => [{ connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, (_, q) => ({ pressed: kn.includes(q), value: kn.includes(q) ? 1 : 0 })) }]; kn = [15]; await w(250); kn = []; await w(200); o.pad = E.einstellungen.wetter; E.setze('wetter', 'trocken'); return o; }, r.index);
    const klick = async () => { for (const y of [128, 132, 136, 138, 140, 144]) for (const x of [214, 208, 220]) { const [b, h] = [await s.page.evaluate(() => { const q = document.getElementById('hud').getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; })].flat().length ? [0, 0] : [0, 0]; const q = await s.page.evaluate(() => { const k = document.getElementById('hud').getBoundingClientRect(); return [k.left, k.top, k.width / 320, k.height / 180]; }); await s.page.mouse.click(q[0] + x * q[2] + b, q[1] + y * q[3] + h); await s.page.waitForTimeout(30); if (await s.page.evaluate(() => window.__alpineRally.einstellungen.wetter) !== 'trocken') return true; } return false; };
    const maus = await klick(); await s.schliessen(); const wort = strecke === 'skigebiet' ? 'SCHNEESTURM' : 'REGEN';
    melde(r.standard.join() === 'trocken,trocken' && r.optionen.join() === `TROCKEN,${wort},ZUFALL` && r.nachZeit && r.rechts.join() === 'regen,regen,true,regen,abblend' && r.links.join() === 'trocken,trocken,false' && r.regen > 15 && r.regen < 45 && r.neustart && r.licht && !r.fehlt.length && p.pad === 'regen' && maus && !s.fehler.length, `${strecke}: WETTER = ${r.optionen.join(' / ')}, Standard TROCKEN, sofort sichtbar und gespeichert; ZUFALL: ${r.regen} von 60 Starts nass; Neustart behält das Wetter; Tastatur, Gamepad (nachgemacht) und Maus gehen; ${r.fehlt.length ? `TEXTE FEHLEN ${r.fehlt}` : 'Texte deutsch und englisch'}`);
  });
}
if (teil('e')) {
  titel('(e) Bestzeiten: eine Liste, Wetter je Eintrag, alte Einträge zählen als trocken und bleiben Zeichen für Zeichen, Zeichen in der Liste');
  const s = await oeffne('strecke=alpen&aufloesung=320x180', { menue: true }); const r = await s.page.evaluate(async () => { const A = window.__alpineRally, B = await import('/js/bestzeiten.js'), W = await import('/js/etappenwahl.js'), id = W.aktuelleInfo().etappe, w = (n) => new Promise((x) => setTimeout(x, n)), S = B.BESTZEITEN_SCHLUESSEL;
    const alt = { zeit: 170.5, cps: [40, 80], datum: '2026-12-01T10:00:00.000Z', auto: 'rt4', aufpralle: 1, resets: 0, hoechstTempo: 40, spur: null, tageszeit: 'nacht' }, uralt = { zeit: 175, cps: [], datum: '2026-10-01T10:00:00.000Z', auto: 'rt4' }; localStorage.setItem(S, JSON.stringify({ [id]: { rt4: [alt, uralt] } }));
    const vor = B.ladeBestzeiten(id, 'rt4'); const e = (zeit, wetter) => B.speichereBestzeit(id, { zeit, cps: [], auto: 'rt4', aufpralle: 0, resets: 0, hoechstTempo: 30, spur: null, tageszeit: 'tag', wetter }); const p = [e(172, 'regen').platz, e(180, 'schneesturm').platz, e(169, null).platz, e(181, 'quatsch').platz];
    const nach = B.ladeBestzeiten(id, 'rt4'), roh = JSON.parse(localStorage.getItem(S))[id].rt4; A.zumMenue(); await w(300); A.menue.oeffne(A.seiten.bestzeiten); await w(500); const z = A.seiten.bestzeiten.eintraege().filter((x) => x.wetter).map((x) => String(x.wetter()));
    A.start({ countdown: false }); A.wetterSetzen('regen'); A.rennen.zustand = 'laeuft'; A.rennen.zeit = 160; A.setzeAuf(A.strecke.zielS - 3); A.anhalten = true; for (let i = 0; i < 600 && !A.lauf.zielErledigt; i++) A.rennSchritt(A.SCHRITT, { gas: 1, bremse: 0, lenkung: 0, handbremse: false }); await w(100); const lauf = B.ladeBestzeiten(id, 'rt4').find((x) => x.zeit > 159 && x.zeit < 169); A.wetterSetzen('trocken');
    return { vor: vor.map((x) => x.wetter), p, nach: nach.map((x) => `${x.zeit}:${x.wetter}`), altGleich: ['zeit', 'cps', 'datum', 'auto', 'aufpralle', 'tageszeit'].every((k) => JSON.stringify(roh.find((x) => x.zeit === 170.5)[k]) === JSON.stringify(alt[k])), z, lauf: lauf ? lauf.wetter : A.rennen.zustand }; }); await s.schliessen();
  melde(r.vor.every((x) => x === null) && r.p.join() === '3,5,1,6' && r.altGleich && r.nach.join() === '169:null,170.5:null,172:regen,175:null,180:schneesturm,181:null' && r.z.includes('regen') && r.z.includes('schneesturm') && !s.fehler.length, `alte Einträge ${r.vor.join('/')} = trocken, unverändert; gemeinsame Liste ${r.nach.join(', ')}; die Seite zeigt ${[...new Set(r.z)].join(', ')}`);
  melde(r.lauf === 'regen', `ein Regenlauf ins Ziel trägt "${r.lauf}" ein`);
}
if (teil('o')) {
  titel('(o) Kein Garbage pro Bild: Regen nachts im Cockpit mit Gewitter, Schneesturm; der Speicher wächst nach dem Aufwärmen nicht');
  await parallel(STRECKEN, async (strecke) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=nacht&wetter=regen`, { uhr: true }), cdp = await s.page.context().newCDPSession(s.page), raeume = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    await s.page.evaluate(() => { const A = window.__alpineRally; A.renderer.render = () => {}; A.start({ countdown: false }); A.kams.setze('cockpit', false); A.testEingabe = { gas: 0.5 }; window.__bild(900); }); const d = []; let l = await raeume(); for (let k = 0; k < 3; k++) { await s.page.evaluate(() => window.__bild(600)); const n = await raeume(); d.push((n - l) / 1000); l = n; }
    // nur das Wetter, ohne aufzuräumen: jedes neue Objekt pro Bild wäre hier zu sehen
    const F = (n) => { const A = window.__alpineRally, S = A.autoModell.innenraum.scheibe; for (let i = 0; i < n; i++) { A.regen.gewitter(0.016); S.bild(0.016); A.regen.aktualisiere(0.016, A.kamera, 320, 180, true, false); A.regen.inPfuetze(A.physik.x, A.physik.z, A.physik.richtung, 500); A.lampen.bild(320, 180, true); } }; await s.page.evaluate(F, 3000); const h0 = await raeume(); await s.page.evaluate(F, 3000); const roh = ((await cdp.send('Runtime.getHeapUsage')).usedSize - h0) / 3000; await s.schliessen();
    melde(d[2] < 60 && d[1] < 120 && roh < 200, `${strecke}: Zuwachs je 600 Bilder ${d.map((x) => x.toFixed(0)).join(', ')} kB; Wetter ${roh.toFixed(0)} Byte je Bild`); }, 3);
}
if (teil('v')) {
  titel('(v) Version, unveränderte Dateien, Streckenprüfer'); const lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), { VERSION } = await import(path.join(WURZEL, 'js/config.js')); melde(VERSION === '0.13c', `Version ${VERSION}`);
  const anders = ['js/querung.js', 'js/sprung.js', 'js/federung.js', 'js/getriebe.js', 'js/kollision.js', 'js/wand.js', 'js/hud.js', 'js/kameras.js', 'js/pacenotes.js', 'js/track.js', 'js/netz.js', 'strecken/alpen.js', 'strecken/finnland.js'].filter((d) => lies(WURZEL, d) !== lies(ALT, d)); melde(!anders.length, `Strecken Alpen und Finnland, Getriebe, Kollision, Sprünge, Kameras, HUD, Pace-Notes: ${anders.length ? `ANDERS: ${anders}` : 'Zeichen für Zeichen gleich'}`);
  const { pruefeStrecke } = await import(path.join(WURZEL, 'js/streckenpruefung.js')); for (const st of STRECKEN) { const d = (await import(path.join(WURZEL, `strecken/${st}.js`))).default, a = (await import(path.join(ALT, `strecken/${st}.js`))).default, f = pruefeStrecke(d, { voll: true }), ohne = (x) => { const c = JSON.parse(JSON.stringify(x)); delete c.wetter; delete c.tageszeiten.nacht.berge; return JSON.stringify(c); }; melde(!f.length && ohne(d) === ohne(a), `${st}: Streckenprüfer ${f.length ? f.join(' | ') : 'ok'}, revision ${d.revision || 1}, ausser Wetter-Feld und Bergen bei Nacht jede Zahl gleich`); }
  const fremd = fs.readdirSync(path.join(WURZEL, 'js')).filter((d) => /https?:\/\//.test(lies(WURZEL, `js/${d}`).replace(/https?:\/\/(x|www\.w3\.org)[^'"`\s]*/g, ''))); melde(!fremd.length, `keine fremden Adressen im Spiel ${fremd}`);
}
//@@MEHR
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
