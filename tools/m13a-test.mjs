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
  titel('(d) Baum-Dreiecke im Bild höchstens rund 400\'000 (M13a.1, Klötzchen-Bäume; in M13a 150\'000), wenige Zeichenaufrufe (alle 60 m, vier Kameras)');
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`), r = await s.ruf('DREIECKE', { schritt: 60 }); await s.schliessen(); const { ueberlauf, ...k } = r;
    melde(Object.values(k).every((x) => x.max <= 440000 && x.aufrufe <= 16) && !ueberlauf, `${strecke}: ${Object.entries(k).map(([n, x]) => `${n} max ${Math.round(x.max / 1000)}k (${x.bei} m), Mittel ${Math.round(x.mittel / 1000)}k, ${x.aufrufe} Aufrufe`).join('; ')}`);
  }, 3);
}
if (teil('k')) {
  titel('(k) Kamera steckt nie sichtbar in einer Krone (ganze Etappe, alle vier Kameras; Bäume näher als 0.6 m sind unsichtbar)');
  await parallel(STRECKEN.flatMap((st) => ['heck', 'vogel', 'haube', 'cockpit'].map((m) => [st, m])), async ([strecke, modus]) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`), r = await s.ruf('KRONEN', { modus }, 'm13a1-browser.js' /* (M13a.1: neuer Aufbau der Bäume) */); await s.schliessen();
    melde(r.sichtbar === 0 && r.bilder > 3000 && r.modus === modus && r.gegen, `${strecke} ${modus}: ${r.bilder} Bilder, ${r.inKrone} mit Kamera in oder an einer Krone; mit gestellten Lagen ${r.geprueft} gezeichnet, ${r.sichtbar} sichtbar (nächste ${r.naechste.toFixed(2)} m, Gegenprobe aus 9 m ${r.gegen ? 'sichtbar' : 'FEHLT'})`);
  }, 4);
}
if (teil('t')) {
  // („Erwartung alt“, M13a.1: Klötzchen-Bäume haben rund dreimal so viele Dreiecke, und hier rechnet die CPU jeden Eckpunkt. EINFACH gibt es nicht mehr.)
  titel('(t) Bildzeit gegen 0.12b (640x360, Median aus 5, abwechselnd gemessen): seit M13a.1 höchstens doppelt so lang in der Software-Grafik');
  const ST = { alpen: [[850, 'heck'], [1500, 'heck'], [850, 'vogel'], [2600, 'vogel']], finnland: [[700, 'heck'], [850, 'heck'], [2500, 'heck'], [850, 'vogel']], skigebiet: [[700, 'heck'], [1500, 'heck'], [3500, 'heck'], [700, 'vogel']] };
  for (const strecke of STRECKEN) {
    const adr = `strecke=${strecke}&aufloesung=640x360`, s = await Promise.all([oeffne(adr, { wurzel: ALT }), oeffne(adr)]), z = [[], []];
    for (let r = 0; r < 5; r++) for (let k = 0; k < 2; k++) z[k].push(await s[k].ruf('BILDZEIT', { stellen: ST[strecke] }, 'm13a1-browser.js'));
    for (const x of s) await x.schliessen();
    const m = z.map((l) => ST[strecke].map((_, i) => median(l.map((x) => x[i])))), ges = m.map((x) => x.reduce((a, b) => a + b, 0)), p = (ges[1] / ges[0] - 1) * 100;
    melde(p <= 100, `${strecke}: 0.12b ${f1(ges[0] / 4)} ms, neu ${f1(ges[1] / 4)} ms (${p >= 0 ? '+' : ''}${f1(p)} %)`);
  }
}
// ===================================================================== Unveränderliches
const HEUTE = { alpen: 'tag', finnland: 'abend', skigebiet: 'tag' }, STELLEN = { alpen: [200, 1100, 2100, 3100], finnland: [300, 1500, 2700, 3900], skigebiet: [290, 1200, 2080, 2880, 3800] };
if (teil('p')) {
  titel('(p) Heutiger Look ohne Bäume und Schatten (M13a.1), neue Himmels-Teile ausgeblendet: Bilder pixelgleich, Kamerafahrt und Fahrphysik bit-gleich zu 0.12b');
  await parallel(STRECKEN, async (strecke) => {
    const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&baeume=aus${wurzel === WURZEL ? '&himmel=alt' : ''}`, { wurzel, einst: { kamera: 'heck' } }), x = await s.ruf('UNVERAENDERT', { stellen: STELLEN[strecke] }, 'm12a2-browser.js'); await s.schliessen(); return x; }));
    const anders = []; let n = 0; for (const g of ['physik', 'kamera', 'bilder']) for (const k in r[1][g]) { n++; if (r[0][g][k] !== r[1][g][k]) anders.push(`${g} ${k}`); }
    melde(!anders.length, `${strecke}: ${anders.length ? `ANDERS: ${anders.join(', ')}` : `${n} Vergleiche gleich (4 Fahrten, 3 Kamerafahrten, ${Object.keys(r[1].bilder).length} Bilder)`}`);
  }, 2);
}
// ===================================================================== Tageszeit und Menü (Teil C)
const STRECKEN_ALLE = ['alpen', 'finnland', 'skigebiet'];
if (teil('m')) {
  titel('(m) Etappenwahl, Zeile ZEIT: nie gewählt = heutiger Look; Tastatur, Maus, Touch, Gamepad schalten um; gemerkt; ZUFALL würfelt bei jedem STARTEN, Neustart behält');
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, { menue: true, auto: 'rt4' }), p = s.page, st = () => p.evaluate(() => [window.__alpineRally.tageszeit.zeit, window.__alpineRally.einstellungen.zeit]);
    const auf = () => p.evaluate(() => { const A = window.__alpineRally; A.ablauf.wechsle('menue'); A.menue.oeffne(A.seiten.einzel); A.menue.waehleZeile('etappe.zeit'); });
    const a = await st(); await auf(); await p.waitForTimeout(400);
    const folge = []; for (let i = 0; i < 4; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(120); folge.push((await st())[1]); }
    await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(120); const links = (await st())[1];
    melde(a[0] === HEUTE[strecke] && a[1] === null && new Set(folge).size === 4 && folge.includes('zufall') && links === folge[2], `${strecke}: am Anfang ${a[0]} (nichts gemerkt), Pfeil rechts ${folge.join(' → ')}, Pfeil links ${links}`);
    // jede Zeit anwenden, neu laden: gemerkt
    await p.evaluate(async () => (await import('/js/einstellungen.js')).setze('zeit', 'morgen')); await p.reload(); await p.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 }); const g = await st();
    // ZUFALL: 24-mal STARTEN aus dem Menü, dazwischen Neustart
    const w = await p.evaluate(async () => { const A = window.__alpineRally, E = await import('/js/einstellungen.js'), out = [], fehl = []; E.setze('zeit', 'zufall'); const starten = (() => { const f = A.seiten.einzel.eintraege().find((e) => e.text === 'menue.los').aktion; return () => { f(); while (A.flagge.aktiv) A.flagge.schritt(0.05); }; })(); // (M13f: LOS! auf EINZELETAPPE, die Zielflagge gleich zu Ende gewischt)
     
      for (let i = 0; i < 24; i++) { starten(); const z = A.tageszeit.zeit; out.push(z); A.neuStarten(); if (A.tageszeit.zeit !== z) fehl.push(i); A.pausieren(); A.weiter(); if (A.tageszeit.zeit !== z) fehl.push(i); A.zumHauptmenue(); } return { out, fehl }; });
    const n = {}; for (const z of w.out) n[z] = (n[z] || 0) + 1;
    melde(g[0] === 'morgen' && g[1] === 'morgen' && Object.keys(n).length === 4 /* (M13b: NACHT dazu) */ && !w.fehl.length, `${strecke}: nach Neuladen ${g[0]}; ZUFALL 24 Starts: ${JSON.stringify(n)}, Neustart und Pause behalten die Zeit ${!w.fehl.length}`);
    await s.schliessen();
  }, 3);
  // Maus und Touch (Klick auf den rechten Pfeil), Gamepad (Steuerkreuz)
  await parallel([['Maus', {}], ['Touch', { geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, breite: 874, hoehe: 402 }], ['Gamepad', {}]], async ([name, o]) => {
    const s = await oeffne('strecke=alpen&aufloesung=320x180', { menue: true, ...o }), p = s.page;
    if (name === 'Gamepad') await p.evaluate(() => { const k = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__pad = { id: 'test', index: 0, connected: true, mapping: 'standard', buttons: k, axes: [0, 0, 0, 0], timestamp: 1 }; navigator.getGamepads = () => [window.__pad]; });
    await p.evaluate(() => { const A = window.__alpineRally; A.ablauf.wechsle('menue'); A.menue.oeffne(A.seiten.einzel); A.menue.waehleZeile('etappe.zeit'); }); await p.waitForTimeout(500);
    if (name === 'Gamepad') { await p.evaluate(() => { window.__pad.buttons[15] = { pressed: true, value: 1 }; }); await p.waitForTimeout(250); await p.evaluate(() => { window.__pad.buttons[15] = { pressed: false, value: 0 }; }); } else {
      const r = await p.evaluate(() => { const c = document.getElementById('hud').getBoundingClientRect(), m = window.__alpineRally.menue, h = m.treffer.find((q) => q.nr === m.wahl); return [c.left, c.top, c.width, c.height, h.y + h.h / 2, h.x + h.b - 12]; }), x = r[0] + r[2] * (r[5] / 320), y = r[1] + r[3] * (r[4] / 180); // (Zeile ZEIT auf EINZELETAPPE; M14, M15: Lage aus dem Menü statt fest)
      if (name === 'Maus') await p.mouse.click(x, y); else await p.touchscreen.tap(x, y); }
    await p.waitForTimeout(500); const z = await p.evaluate(() => window.__alpineRally.einstellungen.zeit); melde(z === 'abend', `${name}: von TAG nach ${z}`); await s.schliessen();
  }, 3);
}
if (teil('z')) {
  titel('(z) Bestzeiten: gemeinsame Liste, jeder Eintrag mit seiner Zeit; alte Einträge zählen zum heutigen Look; Speicher von 0.12b wird gelesen');
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, {}), r = await s.page.evaluate(async (heute) => {
      const A = window.__alpineRally, B = await import('/js/bestzeiten.js'), I = await import('/js/etappenwahl.js'), id = I.aktuelleInfo().etappe, alt = { zeit: 200, cps: [], datum: '2026-11-01T10:00:00Z', auto: 'rt4', aufpralle: 1, resets: 0, hoechstTempo: 40, spur: null };
      localStorage.setItem(B.BESTZEITEN_SCHLUESSEL, JSON.stringify({ [id]: { rt4: [alt] } }));
      const E = await import('/js/einstellungen.js'), out = []; let zeit = 190;
      for (const z of ['morgen', 'tag', 'abend']) { E.setze('zeit', z); A.start({ countdown: false }); A.rennen.zustand = 'ziel'; A.rennen.endZeit = zeit++; A.rennSchritt(A.SCHRITT, { gas: 0, bremse: 0, lenkung: 0, handbremse: false }); }
      A.menue.oeffne(A.seiten.bestzeiten); const zeilen = A.seiten.bestzeiten.eintraege().filter((e) => e.tageszeit && !e.autoKurz).map((e) => e.tageszeit());
      return { liste: B.ladeBestzeiten(id, 'rt4').map((e) => [e.zeit, e.tageszeit]), zeilen, letzter: B.ladeLetztenLauf(id) && B.ladeLetztenLauf(id).zeit };
    }, HEUTE[strecke]); await s.schliessen();
    melde(JSON.stringify(r.zeilen) === JSON.stringify(['morgen', 'tag', 'abend', HEUTE[strecke]]) && r.liste.length === 4 && r.liste[3][1] === null, `${strecke}: ${r.liste.map((x, i) => `${x[0]} ${r.zeilen[i]}`).join(', ')} (letzter = alter Eintrag)`);
  }, 3);
}
if (teil('o')) {
  titel('(o) Ton nach dem Zeitwechsel: Menü mit echten Tasten, Zeit umstellen, ZUFALL, STARTEN: Countdown-Pieps und Motor sind im Ausgang messbar, kein Neuladen');
  await parallel(['abend', 'zufall'], async (wahl) => {
    const s = await oeffne('strecke=alpen&aufloesung=320x180', { menue: true, ton: true }), p = s.page; await p.waitForTimeout(500); await p.evaluate(() => { window.__marke = 1; });
    await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    await p.evaluate(async (w) => { const A = window.__alpineRally; A.menue.oeffne((A.seiten.einzel || A.seiten.etappe)); (await import('/js/einstellungen.js')).setze('zeit', w); }, wahl); await p.waitForTimeout(400); await p.keyboard.press('Enter');
    const max = { signale: 0, fahrzeug: 0 }; let zu = ''; for (let i = 0; i < 60; i++) { const x = await p.evaluate(() => { const A = window.__alpineRally, k = A.ton.werk && A.ton.werk.spitzen ? A.ton.werk.spitzen({}) : null; return { k, zu: A.ton.zustand, ab: A.ablauf.zustand, m: window.__marke }; }); zu = `${x.zu}, ${x.ab}, neu geladen ${x.m !== 1}`; if (x.k) for (const n in max) max[n] = Math.max(max[n], x.k[n] || 0); await p.waitForTimeout(60); }
    await s.schliessen(); melde(/^running/.test(zu) && /false$/.test(zu) && max.signale > 0.02 && max.fahrzeug > 0.005, `${wahl}: Ton ${zu}; Spitze Signale ${max.signale.toFixed(3)}, Motor ${max.fahrzeug.toFixed(3)}`);
  }, 2);
}
// ===================================================================== Nebel (Teil E)
if (teil('n')) {
  titel('(n) Morgennebel verdeckt nie Strasse, Schilder, Pfosten oder Hindernisse voraus (bis 300 m, alle 24 m, vier Kameras, jeder sichtbare Punkt)');
  await parallel(STRECKEN.flatMap((st) => ['heck', 'vogel', 'haube', 'cockpit'].map((m) => [st, m])), async ([strecke, modus]) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=morgen`), r = await s.ruf('NEBELSICHT', { modus, schritt: 24 }); await s.schliessen();
    melde(r.verdeckt === 0 && r.punkte > 3000 && r.nebel / r.bilder / 576 > 0.3 /* (es muss Nebel da sein: im Mittel über 0.3 % des Bilds; Finnlands Wald lässt wenig zu) */, `${strecke} ${modus}: ${r.bilder} Bilder, ${r.punkte} sichtbare Punkte, ${r.verdeckt} hinter Nebel${r.wo.length ? ` (${r.wo.slice(0, 6).join('; ')})` : ''}; Nebel auf ${(r.nebel / r.bilder / 576).toFixed(1)} % des Bilds`);
  }, 4);
}
// ===================================================================== Himmel (Teil F)
if (teil('s')) {
  // (Finnland-Abend ist der heutige Look: Die Lichtrichtung ist fest, die Sonne kann nur dort stehen – ein langer Abschnitt)
  titel('(s) Sonne: morgens und abends in einigen Abschnitten zu sehen, nicht dauernd, selten geradeaus; Fenster leuchten nur am Abend');
  await parallel(STRECKEN.flatMap((st) => ['morgen', 'abend'].map((z) => [st, z])), async ([strecke, zeit]) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=${zeit}`), r = await s.ruf('SONNE', {}); await s.schliessen(); const p = (x) => Math.round(x / r.n * 100);
    melde(p(r.da) >= 5 && p(r.da) <= 55 && r.stellen >= (strecke === 'finnland' && zeit === 'abend' ? 1 : 3) && p(r.gerade) <= 20 && (zeit === 'abend' ? r.fenster > 0 : r.fenster === 0), `${strecke} ${zeit}: in ${p(r.da)} % der Strecke zu sehen (${r.stellen} Abschnitte, längster ${r.laengste} m), geradeaus ${p(r.gerade)} %; leuchtende Fenster-Pixel ${r.fenster}`);
  }, 4);
}
if (teil('a')) {
  titel('(a) Fahrphysik bit-gleich zu 0.12b: jede Etappe, jede Tageszeit (je zwei ganze Fahrten, jeder Rechenschritt)');
  const F = async ({ stile }) => { const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, Q = A.querungen, out = {}; if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
    const f64 = new Float64Array(5), u32 = new Uint32Array(f64.buffer); for (const st of stile) { let h = 2166136261, n = 0; const r = f.fahreEtappe(A, st, () => { f64[0] = P.x; f64[1] = P.z; f64[2] = P.richtung; f64[3] = P.vVor; f64[4] = A.getriebe.drehzahl || 0; for (let i = 0; i < 10; i++) h = Math.imul(h ^ u32[i], 16777619); n++; }); out[st] = `${r.zeit}/${h >>> 0}/${n}`; } return out; };
  await parallel(STRECKEN, async (strecke) => {
    const lauf = async (o, adr) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180${adr}`, o), r = await s.page.evaluate(F, { stile: ['flott', 'wand'] }); await s.schliessen(); return JSON.stringify(r); };
    const soll = await lauf({ wurzel: ALT }, ''), anders = [];
    for (const z of ['morgen', 'tag', 'abend']) if (await lauf({}, `&zeit=${z}`) !== soll) anders.push(z);
    melde(!anders.length, `${strecke}: 3 Läufe ${anders.length ? `ANDERS: ${anders.join(', ')}` : `gleich (${soll.replace(/["{}]/g, '')})`}`);
  }, 3);
}
if (teil('t2')) {
  titel('(t2) Bildzeit der Tageszeiten gegen den heutigen Look derselben Version (640x360, Median aus 5): höchstens rund +25 %');
  const ST = { alpen: [[850, 'heck'], [2470, 'heck'], [3250, 'vogel']], finnland: [[850, 'heck'], [1060, 'heck'], [3290, 'vogel']], skigebiet: [[900, 'heck'], [2420, 'heck'], [3560, 'vogel']] };
  for (const strecke of STRECKEN) {
    const zeiten = ['morgen', 'tag', 'abend'], s = await Promise.all(zeiten.map((z) => oeffne(`strecke=${strecke}&aufloesung=640x360&zeit=${z}`))), l = zeiten.map(() => []);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) l[k].push((await s[k].ruf('BILDZEIT', { stellen: ST[strecke], bloecke: 4 })).reduce((a, b) => a + b, 0) / 3);
    for (const x of s) await x.schliessen();
    const m = l.map(median), h = m[zeiten.indexOf(HEUTE[strecke])];
    melde(m.every((x) => x <= h * 1.27), `${strecke}: ${zeiten.map((z, i) => `${z} ${f1(m[i])} ms (${m[i] >= h ? '+' : ''}${((m[i] / h - 1) * 100).toFixed(0)} %)`).join(', ')}`);
  }
}
if (teil('l')) {
  titel('(l) Kein Garbage pro Bild: Fahrt am Morgen (3D-Bäume, Nebel, Wolken), der Speicher wächst nach dem Aufwärmen nicht');
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=morgen`, { uhr: true }), cdp = await s.page.context().newCDPSession(s.page), heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.testEingabe = { gas: 1 }; window.__bild(300); });
    const l = [await heap()]; for (let k = 0; k < 4; k++) { await s.page.evaluate(() => window.__bild(600)); l.push(await heap()); } await s.schliessen(); const d = l.slice(1).map((x, k) => (x - l[k]) / 1000);
    melde(d[3] < 60 && d[2] < 120, `${strecke}: Zuwachs je 600 Bilder ${d.map((x) => x.toFixed(0)).join(', ')} kB`);
  }, 3);
}
if (teil('w')) {
  titel('(w) Wechsel hin und zurück: heutiger Look danach pixelgleich; Garage in jeder Zeit gleich; Titel und Demofahrt zeigen die gewählte Zeit');
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180`, { uhr: true, menue: true }), r = await s.page.evaluate((heute) => {
      const A = window.__alpineRally, C = A.kamera, R = A.renderer, gl = R.getContext(), W = 320, H = 180, p = new Uint8Array(W * H * 4), out = { titel: [], garage: [] };
      const summe = () => { let h = 2166136261; for (let i = 0; i < p.length; i++) h = Math.imul(h ^ p[i], 16777619); return h >>> 0; };
      window.__bild(30); const demo = () => { R.render(A.szene, C); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return summe(); };
      const vorher = demo(); for (const z of ['morgen', 'tag', 'abend']) { A.tageszeit.setze(z); out.titel.push(demo()); } A.tageszeit.setze(heute); out.gleich = demo() === vorher;
      for (const z of ['morgen', 'tag', 'abend']) { A.tageszeit.setze(z); p.fill(0); A.garage.zeichne(0, A.autoModell, 0, 0, 160, 120); gl.readPixels(0, 0, 160, 120, gl.RGBA, gl.UNSIGNED_BYTE, p); out.garage.push(summe()); } return out;
    }, HEUTE[strecke]); await s.schliessen();
    melde(r.gleich && new Set(r.titel).size === 3 && new Set(r.garage).size === 1, `${strecke}: hin und zurück ${r.gleich ? 'pixelgleich' : 'ANDERS'}, Titelbild in ${new Set(r.titel).size} Zeiten verschieden, Garage ${new Set(r.garage).size === 1 ? 'gleich' : 'ANDERS'}`);
  }, 3);
}
if (teil('v')) {
  titel('(v) Version, revision, Fahrphysik-Dateien, Streckenprüfer mit Tageszeiten');
  const lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), { VERSION } = await import(path.join(WURZEL, 'js/config.js')), rev = (w, n) => /revision: (\d+)/.exec(lies(w, `strecken/${n}.js`))[1];
  melde(['0.13a', '0.13a.1', '0.13b', '0.13c', '0.13d', '0.13e', '0.13f', '0.14', '0.15', '0.16a', '0.16b'].includes(VERSION) && STRECKEN_ALLE.every((n) => rev(WURZEL, n) === rev(ALT, n)), `Version ${VERSION}, revision ${STRECKEN_ALLE.map((n) => `${n} ${rev(WURZEL, n)}`).join(', ')} (wie 0.12b)`);
  const gleich = /* (M14: federung, kollision, hud und bei Schäden geänderte Dateien fehlen hier; dass ohne Schaden alles gleich fährt und aussieht, prüft m14-test b und px) */ ['js/querung.js', 'js/sprung.js', 'js/getriebe.js', 'js/wand.js', /* (M16b: kameras und pacenotes haben neue Teile nur für die Sierra; dass sie sonst gleich bleiben, prüft m16b-test y) */ 'js/track.js', 'js/netz.js'].filter((d) => lies(WURZEL, d) !== lies(ALT, d)); // (M13c: physics.js, audio.js und bestzeiten.js haben neue Felder für Regen; dass trocken alles gleich fährt und klingt, prüft m13c-test a und k)
  melde(!gleich.length, `Physik, Sprung, Getriebe, Kollision, Kameras, HUD, Pace-Notes, Ton: Dateien ${gleich.length ? `ANDERS: ${gleich}` : 'gleich'}`);
  // Prüfer: jede Strecke hat drei Zeiten; ein kaputter Satz wird gemeldet
  const { pruefeStrecke } = await import(path.join(WURZEL, 'js/streckenpruefung.js')); let gut = 0, faelle = 0;
  for (const n of STRECKEN_ALLE) { const d = (await import(path.join(WURZEL, 'strecken', `${n}.js`))).default, T = d.tageszeiten; if (['morgen', 'tag', 'abend'].every((z) => z === T.heute || T[z])) gut++;
    for (const kaputt of [{ ...T, mittag: {} }, { ...T, morgen: { ...T.morgen, farben: { dunst: 'grau' } } }, { ...T, morgen: { ...T.morgen, schatten: { ...T.morgen.schatten, sonne: 300 } } }, { ...T, heute: 'nie' }]) if (pruefeStrecke({ ...d, tageszeiten: kaputt }, { voll: true, alles: true }).some((f) => /tageszeiten/.test(f))) faelle++; }
  melde(gut === 3 && faelle === 12, `alle drei Strecken haben drei Zeiten (${gut}/3), der Prüfer findet ${faelle} von 12 eingebauten Fehlern`);
}
// ===================================================================== Regression
if (teil('zz') && process.argv.includes('--lang')) {
  // Volle Regression: drei Tests gleichzeitig, je eine Log-Datei; alte Stände (git worktree) neben --alt: alt-0.12a.2 (1b74cf9), alt-0.12a1 (213e548), alt-0.12a (d39edf2),
  // altB111 (b15aaa3), alt-0.11c (89e3424), alt-0.11c1 (6eacf88), alt-0.11d (32f9268)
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
