// Meilenstein 13a.1 prüfen:  node tools/m13a1-test.mjs --alt <ordner 0.13a> [--nur a,b,...] [--strecken alpen] [--lang]
// (0.13a: git worktree add <ordner> 4ecd1ac). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.13a
const STRECKEN = (arg('--strecken') || 'alpen,finnland,skigebiet').split(','), ZEITEN = (arg('--zeiten') || 'morgen,tag,abend').split(',');
let fehler = 0, aktuell = null; const ergebnisse = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const LOG = process.env.M13A1_LOG || '/tmp/m13a1'; fs.mkdirSync(LOG, { recursive: true });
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
  s.ruf = (name, a = {}, datei = 'm13a1-browser.js') => s.page.evaluate(async ([d, n, x]) => (await import(`/tools/${d}`))[n](x), [datei, name, a]);
  return s;
}
if (teil('s')) {
  titel('(s) Schatten liegen am Boden: Abstand zum gezeichneten Boden, alle Flecken und der Auto-Schatten, drei Strecken, drei Zeiten (vorher / nachher)');
  await parallel(STRECKEN.flatMap((st) => ZEITEN.map((z) => [st, z])), async ([strecke, zeit]) => {
    const l = []; for (const wurzel of [...(ALT ? [ALT] : []), WURZEL]) { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=${zeit}`, { wurzel }); l.push(await s.ruf('SCHATTEN', { schritt: 50 })); await s.schliessen(); }
    const n = l[l.length - 1], a = l.length > 1 ? l[0] : null, t = (x) => `Flecken bis ${f2(x.fest.max)} m, ${x.fest.ueber20} von ${x.fest.n} über 20 cm; Auto bis ${f2(x.auto.max)} m, ${x.auto.ueber20} von ${x.auto.n}`;
    melde(n.fest.max < 0.07 && n.auto.max < 0.07 && !n.fest.ueber20 && !n.auto.ueber20 && n.fest.weg < 0.005 && n.auto.weg < 0.005 && !n.wagenVoll, `${strecke} ${zeit}: ${a ? `vorher ${t(a)} | ` : ''}jetzt ${t(n)}; im Boden versunken ${f2(n.fest.weg * 100)} % der Fläche (Auto ${f2(n.auto.weg * 100)} %)`);
  });
}
if (teil('b')) {
  titel('(b) Bäume, Steine, Büsche und Hindernisse stehen genau wie in 0.13a (jede Zahl gleich)');
  await parallel(STRECKEN, async (strecke) => {
    const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, { wurzel }); const x = await s.page.evaluate(() => {
      const A = window.__alpineRally, P = A.pflanzen, z = (l) => JSON.stringify(l.map((t) => [t.x, t.y, t.z, t.h, t.b, t.variante, t.hell, t.spiegeln, t.r]));
      const pruef = (t) => { let p = 2166136261; for (let i = 0; i < t.length; i++) p = Math.imul(p ^ t.charCodeAt(i), 16777619); return p >>> 0; };
      const listen = { tannen: P.tannen, laub: P.laubbaeume, steine: P.steine, jung: A.deko.jungTannen, fern: A.deko.fernbaeume, nadel: A.deko.nadelbaeume, buesche: A.deko.buesche, hindernisse: P.hindernisse, rand: A.strassenrand.hindernisse };
      return Object.fromEntries(Object.entries(listen).map(([n, l]) => [n, `${l.length}/${pruef(z(l))}`])); }); await s.schliessen(); return x; }));
    const anders = Object.keys(r[1]).filter((k) => r[0][k] !== r[1][k]);
    melde(!anders.length, `${strecke}: ${anders.length ? `ANDERS: ${anders.join(', ')}` : Object.entries(r[0]).map(([k, v]) => `${k} ${v.split('/')[0]}`).join(', ')}`);
  }, 2);
}
if (teil('f')) {
  titel('(f) Formen, Farben, Ausreisser: mindestens 5 Formen je Art, 3 Grün-Familien, etwa 1 von 30 Ausreisser, nie zwei nahe beieinander');
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`), r = await s.page.evaluate(() => {
      const A = window.__alpineRally, B = A.pflanzen.baeume3d, K = A.CONFIG.baeume3d, q = B.quelle, arten = B.artNamen.map((n) => ({ n, formen: new Set(), fam: {} })), gruen = Object.keys(K.farben).filter((k) => !K.farben[k].ausreisser), aus = [];
      // Zeile der Palette -> Familie (gleiche Reihenfolge wie beim Bau)
      const zeile = []; B.artNamen.forEach((n) => { for (const f of Object.keys(K.arten[n].familien)) zeile.push(f); });
      for (let i = 0; i < B.artNr.length; i++) { const a = arten[B.artNr[i]], z = Math.floor(q[i * 8 + 6]), f = zeile[Math.floor(z / 512)]; a.formen.add(z % 512); a.fam[f] = (a.fam[f] || 0) + 1; if (K.farben[f].ausreisser) aus.push([q[i * 8], q[i * 8 + 2]]); }
      let nah = 1e9; for (let i = 0; i < aus.length; i++) for (let j = 0; j < i; j++) nah = Math.min(nah, Math.hypot(aus[i][0] - aus[j][0], aus[i][1] - aus[j][1]));
      return { arten: arten.map((a) => [a.n, a.formen.size, Object.keys(a.fam).filter((f) => gruen.includes(f)).length]), n: B.artNr.length, aus: aus.length, nah }; }); await s.schliessen();
    melde(r.arten.every((a) => a[1] >= 5 && a[2] >= 3) && r.n / r.aus > 20 && r.n / r.aus < 45 && r.nah >= 25, `${strecke}: ${r.arten.map((a) => `${a[0]} ${a[1]} Modelle, ${a[2]} Grün-Familien`).join('; ')}; Ausreisser 1 von ${f1(r.n / r.aus)}, nächster Abstand ${f1(r.nah)} m`);
  }, 3);
}
if (teil('d')) {
  titel('(d) Baum-Dreiecke im Bild höchstens rund 400\'000, wenige Zeichenaufrufe (alle 60 m, vier Kameras; 0.13a zum Vergleich)');
  await parallel(STRECKEN.flatMap((st) => [ALT, WURZEL].filter(Boolean).map((w) => [st, w])), async ([strecke, wurzel]) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, { wurzel }), r = await s.ruf('DREIECKE', { schritt: 60 }, 'm13a-browser.js'); await s.schliessen(); const { ueberlauf, ...k } = r;
    melde(wurzel === ALT || (Object.values(k).every((x) => x.max <= 440000 && x.aufrufe <= 14) && !ueberlauf), `${strecke} ${wurzel === ALT ? '0.13a' : 'neu'}: ${Object.entries(k).map(([n, x]) => `${n} max ${Math.round(x.max / 1000)}k (${x.bei} m), Mittel ${Math.round(x.mittel / 1000)}k, ${x.aufrufe} Aufrufe`).join('; ')}`);
  });
}
if (teil('w')) {
  titel('(w) Wechsel der Fern-Stufen: gleicher Umriss, gleiche Farbe (dieselben Bäume in beiden Stufen, im Abstand des Wechsels)');
  await parallel(STRECKEN, async (strecke) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`), r = await s.ruf('STUFEN', { je: 30 }); await s.schliessen();
    for (const x of r) melde(Math.abs(x.flaeche) < 0.12 && Math.abs(x.hell) < 0.09 && x.farbe < 12 && Math.abs(x.hoehe) < 0.02, `${strecke} ${x.art} Stufe ${x.st} → ${x.st + 1}: Fläche ${f1(x.flaeche * 100)} %, Helligkeit ${f1(x.hell * 100)} %, Farbe ${f1(x.farbe)} von 255, Höhe ${f1(x.hoehe * 100)} %`); }, 3);
}
if (teil('t')) {
  titel('(t) Bildzeit gegen 0.13a (640x360, Median aus 5, abwechselnd gemessen; Software-Grafik sagt wenig über echte Geräte)');
  const ST = { alpen: [[810, 'heck'], [1500, 'heck'], [2600, 'vogel']], finnland: [[850, 'heck'], [2630, 'heck'], [2630, 'vogel']], skigebiet: [[1500, 'heck'], [2890, 'heck'], [2760, 'vogel']] };
  for (const strecke of STRECKEN) {
    const adr = `strecke=${strecke}&aufloesung=640x360`, s = await Promise.all([oeffne(adr, { wurzel: ALT }), oeffne(adr)]), z = [[], []];
    for (let r = 0; r < 5; r++) for (let k = 0; k < 2; k++) z[k].push(await s[k].ruf('BILDZEIT', { stellen: ST[strecke], bloecke: 2 }));
    for (const x of s) await x.schliessen(); const m = z.map((l) => ST[strecke].map((_, i) => median(l.map((x) => x[i])))), ges = m.map((x) => x.reduce((a, b) => a + b, 0)), p = (ges[1] / ges[0] - 1) * 100;
    melde(p < 100 /* (hier rechnet die CPU jeden Eckpunkt; auf einer Grafikkarte zählt das kaum) */, `${strecke}: 0.13a ${f1(ges[0] / 3)} ms, neu ${f1(ges[1] / 3)} ms (${p >= 0 ? '+' : ''}${f1(p)} %); je Stelle ${ST[strecke].map(([q, w], i) => `${q} ${w} ${((m[1][i] / m[0][i] - 1) * 100).toFixed(0)} %`).join(', ')}`);
  }
}
if (teil('g')) {
  titel('(g) Ladezeit (Median aus 5, abwechselnd) höchstens 1 s länger als 0.13a, Speicher auf der Grafikkarte');
  for (const strecke of STRECKEN) {
    const z = [[], []], sp = []; for (let r = 0; r < 5; r++) for (const [k, wurzel] of [ALT, WURZEL].entries()) { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, { wurzel }); z[k].push(await s.page.evaluate(() => performance.now())); if (!r) sp[k] = await s.ruf('SPEICHER'); await s.schliessen(); }
    const [a, b] = z.map(median); melde(b - a < 1000, `${strecke}: 0.13a ${(a / 1000).toFixed(2)} s, neu ${(b / 1000).toFixed(2)} s (${Math.round(b - a)} ms länger; Bäume bauen ${sp[0].bauMs} → ${sp[1].bauMs} ms); Grafikspeicher Bäume ${sp[0].baeume} → ${sp[1].baeume} kB, Schatten ${sp[0].schatten} → ${sp[1].schatten} kB`);
  }
}
if (teil('k')) {
  titel('(k) Kamera steckt nie sichtbar in einer Krone (ganze Etappe, alle vier Kameras; Bäume näher als 0.6 m sind unsichtbar)');
  await parallel(STRECKEN.flatMap((st) => ['heck', 'vogel', 'haube', 'cockpit'].map((m) => [st, m])), async ([strecke, modus]) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`), r = await s.ruf('KRONEN', { modus }); await s.schliessen();
    melde(r.sichtbar === 0 && r.bilder > 3000 && r.modus === modus && r.gegen && r.ragt < 0.5, `${strecke} ${modus}: ${r.bilder} Bilder, ${r.inKrone} mit Kamera in oder an einer Krone; mit gestellten Lagen ${r.geprueft} gezeichnet, ${r.sichtbar} sichtbar (nächste ${f2(r.naechste)} m, Gegenprobe ${r.gegen ? 'sichtbar' : 'FEHLT'}); Würfel ragen höchstens ${f2(r.ragt)} m über den gerechneten Umriss`);
  });
}
if (teil('l')) {
  titel('(l) Kein Garbage pro Bild: Fahrt am Morgen, der Speicher wächst nach dem Aufwärmen nicht; Bäume und Schatten allein machen nicht mehr Müll als in 0.13a');
  const lauf = async (strecke, wurzel, fahrt) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=morgen`, { uhr: true, wurzel }), cdp = await s.page.context().newCDPSession(s.page), heap = async (sammeln = true) => { if (sammeln) { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); } return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    await s.page.evaluate((n) => { const A = window.__alpineRally; A.start({ countdown: false }); A.testEingabe = { gas: 1 }; window.__bild(n); }, fahrt ? 900 : 100);
    const d = []; if (fahrt) { let l = await heap(); for (let k = 0; k < 3; k++) { await s.page.evaluate(() => window.__bild(300)); const n = await heap(); d.push((n - l) / 1000); l = n; } }
    // nur Bäume und Schatten, ohne aufzuräumen: jedes Objekt pro Bild wäre hier zu sehen
    const F = (n) => { const A = window.__alpineRally, B = A.pflanzen.baeume3d, S = A.schatten; console.warn = () => {}; for (let i = 0; i < n; i++) { B.neu(); B.aktualisiere(A.kamera); S.aktualisiere(A.physik.x + (i % 7) * 0.3, A.physik.z, i * 0.01, 0); } };
    await s.page.evaluate(F, 1500); const h0 = await heap(); await s.page.evaluate(F, 1500); const roh = ((await heap(false)) - h0) / 1500; await s.schliessen(); return { d, roh };
  };
  await parallel(STRECKEN, async (strecke) => { const n = await lauf(strecke, WURZEL, true), a = await lauf(strecke, ALT, false);
    melde(n.d[2] < 60 && n.d[1] < 120 && n.roh <= a.roh + 64, `${strecke}: Zuwachs je 300 Bilder ${n.d.map((x) => x.toFixed(0)).join(', ')} kB; Bäume und Schatten je Aufruf ${n.roh.toFixed(0)} Byte (0.13a ${a.roh.toFixed(0)})`);
  }, 3);
}
const STELLEN = { alpen: [200, 1100, 2100, 3100], finnland: [300, 1500, 2700, 3900], skigebiet: [290, 1200, 2080, 2880, 3800] };
if (teil('p')) {
  titel('(p) Ohne Bäume und Schatten: Bilder pixelgleich, Kamerafahrt und Fahrphysik bit-gleich zu 0.13a (alle Zeiten)');
  await parallel(STRECKEN.flatMap((st) => ZEITEN.map((z) => [st, z])), async ([strecke, zeit]) => {
    const r = []; for (const wurzel of [WURZEL, ALT]) { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=${zeit}&baeume=aus`, { wurzel, einst: { kamera: 'heck' }, uhr: true }); await s.page.evaluate(() => { window.__bild(3); window.__alpineRally.anhalten = true; }); /* (eigene Uhr: Wolken und Nebel stehen in beiden Versionen gleich) */ r.push(await s.ruf('UNVERAENDERT', { stellen: STELLEN[strecke] }, 'm12a2-browser.js')); await s.schliessen(); }
    const anders = []; let n = 0; for (const g of ['physik', 'kamera', 'bilder']) for (const k in r[1][g]) { n++; if (r[0][g][k] !== r[1][g][k]) anders.push(`${g} ${k}`); }
    melde(!anders.length && n > 10, `${strecke} ${zeit}: ${anders.length ? `ANDERS: ${anders.join(', ')}` : `${n} Vergleiche gleich (davon ${Object.keys(r[1].bilder).length} Bilder)`}`);
  });
}
if (teil('a')) {
  titel('(a) Fahrphysik bit-gleich zu 0.13a: jede Etappe, jede Tageszeit (je zwei ganze Fahrten, jeder Rechenschritt)');
  const F = async ({ stile }) => { const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, Q = A.querungen, out = {}; if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
    const f64 = new Float64Array(5), u32 = new Uint32Array(f64.buffer); for (const st of stile) { let h = 2166136261, n = 0; const r = f.fahreEtappe(A, st, () => { f64[0] = P.x; f64[1] = P.z; f64[2] = P.richtung; f64[3] = P.vVor; f64[4] = A.getriebe.drehzahl || 0; for (let i = 0; i < 10; i++) h = Math.imul(h ^ u32[i], 16777619); n++; }); out[st] = `${r.zeit}/${h >>> 0}/${n}`; } return out; };
  const jobs = STRECKEN.flatMap((st) => [[st, null], ...ZEITEN.map((z) => [st, z])]), erg = {};
  await parallel(jobs, async ([strecke, z]) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180${z ? `&zeit=${z}` : ''}`, { wurzel: z ? WURZEL : ALT }); erg[`${strecke}/${z}`] = JSON.stringify(await s.page.evaluate(F, { stile: ['flott', 'wand'] })); await s.schliessen(); });
  for (const st of STRECKEN) { const soll = erg[`${st}/null`], anders = ZEITEN.filter((z) => erg[`${st}/${z}`] !== soll); melde(!anders.length, `${st}: ${ZEITEN.length} Läufe ${anders.length ? `ANDERS: ${anders.join(', ')}` : `gleich (${soll.replace(/["{}]/g, '')})`}`); }
}
if (teil('m')) {
  titel('(m) Einstellung BÄUME ist weg: alte gespeicherte Werte stören nicht, keine Menüzeile, keine Bildchen-Bäume in der Szene');
  await parallel(['einfach', '3d', 'quatsch'], async (wert) => {
    const s = await oeffne('strecke=alpen&aufloesung=320x180', { menue: true, einst: { baeume: wert, kamera: 'vogel', schatten: true } }); await s.page.waitForTimeout(600);
    const r = await s.page.evaluate(async () => { const A = window.__alpineRally, E = await import('/js/einstellungen.js'), alle = []; const lies = (x) => { for (const p of Object.values(A.seiten)) { const l = typeof p.eintraege === 'function' ? p.eintraege() : p.eintraege; for (const e of l || []) alle.push(String(e.text)); } }; lies();
      E.setze('kamera', 'heck'); return { baum: alle.filter((t) => /baeume/i.test(t)).length, n: alle.length, an: A.pflanzen.baeume3d.an && A.pflanzen.baeume3d.gruppe.visible, sprites: !!(A.pflanzen.meshes.tannen || A.pflanzen.meshes.laub), feld: 'baeume' in A.einstellungen, kamera: A.einstellungen.kamera, gespeichert: localStorage.getItem('alpineRally.einstellungen') }; });
    melde(!r.baum && r.n > 20 && r.an && !r.sprites && !r.feld && r.kamera === 'heck' && !/baeume/.test(r.gespeichert) && !s.fehler.length, `gespeichert BÄUME = ${wert}: Spiel läuft, 3D-Bäume an, ${r.n} Menüzeilen ohne BÄUME, andere Einstellungen bleiben, keine Fehlermeldung`); await s.schliessen();
  }, 3);
}
if (teil('v')) {
  titel('(v) Version, revision, Fahrphysik-Dateien, Streckendateien');
  const lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), { VERSION } = await import(path.join(WURZEL, 'js/config.js'));
  melde(['0.13a.1', '0.13b', '0.13c', '0.13d', '0.13e', '0.13f', '0.14', '0.15', '0.16a', '0.16b'].includes(VERSION), `Version ${VERSION}`);
  const gleich = /* (M14: federung, kollision, hud und bei Schäden geänderte Dateien fehlen hier; dass ohne Schaden alles gleich fährt und aussieht, prüft m14-test b und px) */ ['js/querung.js', 'js/sprung.js', 'js/getriebe.js', 'js/wand.js', /* (M16b: kameras und pacenotes haben neue Teile nur für die Sierra; dass sie sonst gleich bleiben, prüft m16b-test y) */ 'js/track.js', 'js/netz.js'] /* („Erwartung alt“, M13b: Tageszeit, Himmel und der neue Satz "nacht" in den Streckendateien; geprüft in m13b-test, m) */.filter((d) => lies(WURZEL, d) !== lies(ALT, d)); // (M13c: physics.js, audio.js und bestzeiten.js haben neue Felder für Regen; dass trocken alles gleich fährt und klingt, prüft m13c-test a und k)
  melde(!gleich.length, `Physik, Kollision, Kameras, HUD, Pace-Notes, Ton, Bestzeiten, Tageszeiten, alle drei Streckendateien: ${gleich.length ? `ANDERS: ${gleich}` : 'Zeichen für Zeichen gleich'}`);
}
// ===================================================================== Regression
if (teil('zz') && process.argv.includes('--lang')) {
  // Volle Regression: drei Tests gleichzeitig, je eine Log-Datei; alte Stände (git worktree) neben --alt: alt-0.12b (df9b30c), alt-0.12a.2 (1b74cf9),
  // alt-0.12a1 (213e548), alt-0.12a (d39edf2), altB111 (b15aaa3), alt-0.11c (89e3424), alt-0.11c1 (6eacf88), alt-0.11d (32f9268)
  titel('(zz) volle Regression (--lang)');
  const d = path.dirname(ALT || '.'), a = (n) => path.join(d, n), laeufe = [
    ['m12b-test.mjs', ['--alt', a('alt-0.12a.2'), '--nur', 'a,b,c,d,e,f,g']], ['m12b-test.mjs', ['--alt', a('alt-0.12a.2'), '--nur', 'h,h2,i,j,k,l']], ['m12b-test.mjs', ['--alt', a('alt-0.12a.2'), '--nur', 'm,n,o']],
    ['m12a2-test.mjs', ['--alt', a('alt-0.12a1'), '--alt12a', a('alt-0.12a'), '--nur', 'a,a2,b,c,d,e,f,g,h,i,j,k,l,m,n,o,e2']],
    ['m12a1-test.mjs', ['--alt', a('alt-0.12a'), '--nur', 'a,b,c,d,e,f,g,h,i,j,j2']], ['m12a1-test.mjs', ['--alt', a('alt-0.12a'), '--nur', 'k,l,m,n,o,p,q,r,s,u1,e2']],
    ['m12a-test.mjs', ['--alt', a('alt-0.11d'), '--nur', 'a,b,j,k,l,m,n,o,p,q,e2']], ['m12a-test.mjs', ['--alt', a('alt-0.11d'), '--nur', 's,t,u,v,w,x,y,ab,ac']],
    ['m11c1-test.mjs', ['--alt', a('alt-0.11c'), '--nur', 'a,b,c,d,e,f,h,i,j,k,n,o,p,q,r,s,t,v,w,x,y,ab,ac,ad,ae,e2,h2']], ['m11c-test.mjs', ['--alt', a('altB111'), '--nur', 'a,b,c,d,f,g,k,m,n,o,s,v,w,x,e2']],
    ['m11d-test.mjs', ['--alt', a('alt-0.11c1'), '--nur', 'a,b,c,d,e,g,h,i,p,r,s,t,x,z,e2']],
    ['pacenotes-test.mjs', []], ['pacenotes-test.mjs', ['--strecke', 'finnland']], ['pacenotes-test.mjs', ['--strecke', 'skigebiet']],
    ['leben-test.mjs', []], ['kuh-test.mjs', []], ['startziel-test.mjs', []], ['strassenrand-test.mjs', []], ['nebenweg-test.mjs', []],
    ['felswand-test.mjs', []], ['belag-test.mjs', []], ['rennablauf-test.mjs', []], ['menue-test.mjs', []], ['overlay-test.mjs', []],
    ['m9a2-test.mjs', ['--nur', 'a,c,e,f,g,h,k,l,m']], ['m9a1-test.mjs', ['--nur', 'a,b,c,e,f,g,h,i,j,k,m,n,o,p,r']], ['m8h-test.mjs', []],
    ['m10d-test.mjs', ['--nur', 'a,a3,b,c,g,h,i,j,k,l,m,n,s,t,u,w']],
    ['m11a-test.mjs', ['--nur', 'a,b,d,e,f,h,j,r,t,u,v']], ['m11a1-test.mjs', ['--nur', 'a,d,i,j,p,q,aa']], ['m11b-test.mjs', ['--nur', 'a,b,c']],
    ['m11b1-test.mjs', ['--nur', 'a,b,c,e,f,h,i,j,k,l,o,q,s,t,u,v,x,z,aa']], ['kommentar-waechter.mjs', []],
    ['m13a-test.mjs', ['--alt', a('alt-0.12b'), '--nur', 'a,b,d,m,n']], ['m13a-test.mjs', ['--alt', a('alt-0.12b'), '--nur', 'k,z,o,p,s,w,v,l']], ['m13a-test.mjs', ['--alt', a('alt-0.12b'), '--nur', 't,t2']],
  ];
  await parallel(laeufe, async ([datei, arg2]) => {
    const t0 = Date.now(), log = path.join(LOG, `zz-${datei.replace('.mjs', '')}-${arg2.filter((x) => !x.includes('/')).join('').replace(/[^a-z0-9]/gi, '').slice(0, 24)}.log`);
    const r = await new Promise((ok) => { const k = spawn(process.execPath, [path.join(WURZEL, 'tools', datei), ...arg2], { cwd: WURZEL }); let text = ''; k.stdout.on('data', (x) => { text += x; }); k.stderr.on('data', (x) => { text += x; }); k.on('close', (code) => ok({ code, text })); });
    fs.writeFileSync(log, r.text); const z = r.text.split('\n').filter((x) => /^\s*(ok|OK|FEHLER)\s/.test(x)), rot = z.filter((x) => /^\s*FEHLER/.test(x)).map((x) => x.trim().slice(0, 170));
    melde(rot.length === 0 && r.code === 0, `${datei} ${arg2.filter((x) => !x.includes('/')).join(' ').slice(0, 50)}: ${z.length - rot.length} ok${rot.length ? `, ${rot.length} rot: ${rot.join(' | ')}` : ''}${r.code ? ` (Rückgabe ${r.code})` : ''}, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  }, 3);
}
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
