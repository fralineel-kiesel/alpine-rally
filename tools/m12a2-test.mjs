// Meilenstein 12a.2 prüfen:  node tools/m12a2-test.mjs [--alt <ordner 0.12a.1>] [--alt12a <ordner 0.12a>] [--nur a,b,...] [--stand F] [--lang]
// (0.12a.1: git worktree add <ordner> 213e548, 0.12a: d39edf2). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
//   Teil A – Garage: (a) Garage, Titel und Demofahrt mit Kamera COCKPIT pixelgleich zu HECK, (a2) Umschalten zeigt nie ein halbes Auto
//   Teil B – Bewegung: (b) starres Auto, (c) Auslenkung je Auslöser M12a / M12a.1 / neu, (d) Lochprobe bei voller Auslenkung, (e) Uhren im
//       Bild, (f) ruhig im Stand und in der Pause, zwei Läufe gleich
//   Teil C – Lenkräder: (g) kreisrund, Kranzdicke, plastisch, Nabe und Speichen im Bild, (h) unten verdeckt, Strasse voraus
//   Teil D – Innenraum: (i) Limits und Bildzeit, (j) Schalthebel, (k) Innenspiegel frei von HUD und Strasse, (l) Tripmaster, (m) Farben
//   Teil E – (n) Speicher nach 56 s Fahrt, (o) Lackfarben, (u1) unverändert gegen 0.12a.1, (e2) Version, (zz) volle Regression (nur mit --lang)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.12a.1
const ALT12A = arg('--alt12a') ? path.resolve(arg('--alt12a')) : null; // 0.12a
const STAND = arg('--stand') ? path.resolve(arg('--stand')) : WURZEL; // anderen Stand prüfen (Gegenprobe: der alte muss rot sein)
let fehler = 0;
const ergebnisse = [];
let aktuell = null;
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const info = (text) => console.log(`       ${text}`);
const LOG = process.env.M12A2_LOG || '/tmp/m12a2';
fs.mkdirSync(LOG, { recursive: true });
const COCKPIT = ['rt4', 'l073'], AUTOS = ['rt4', 'delto', 'imprexa', 'escorta', 'l073'];
const NAME = { rt4: 'Audan', l073: 'Lanza 073' };
const median = (l) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };

// Spiel öffnen. uhr: eigene Bild-Uhr (__bild(n) schaltet n Bilder weiter, __foto() = Prüfsumme und Bild von 3D-Bild und HUD): zwei Seiten
// bekommen genau dieselben Zeitschritte. menue: mit Titel und Menü
async function oeffne(adresse, { wurzel = STAND, auto = 'rt4', breite = 640, hoehe = 360, geraet, speicher = null, schleife = false, uhr = false, menue = false } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, auto, ...(geraet ? { geraet } : {}) });
  if (speicher) await s.page.addInitScript((sp) => { for (const [k, v] of Object.entries(sp)) localStorage.setItem(k, v); }, speicher);
  if (uhr) await s.page.addInitScript(() => {
    let jetzt = 0, z = 1; const warte = [];
    Math.random = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    performance.now = () => jetzt; window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; }; window.cancelAnimationFrame = () => {};
    window.__bild = (n) => { for (let i = 0; i < n; i++) { jetzt += 1000 / 60; for (const f of warte.splice(0)) f(jetzt); } };
    window.__foto = () => { window.__bild(1); const a = document.getElementById('spiel'), h = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 320; c.height = 180;
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(a, 0, 0, 320, 180); x.drawImage(h, 0, 0, 320, 180); const d = new Uint32Array(x.getImageData(0, 0, 320, 180).data.buffer); let p = 2166136261; for (let i = 0; i < d.length; i++) p = Math.imul(p ^ d[i], 16777619); return { p: p >>> 0, url: c.toDataURL() }; };
  });
  for (const d of fs.readdirSync(path.join(WURZEL, 'tools')).filter((x) => /^(m12a2-browser|m12a1-browser|testfahrer-browser|kamera-messung)\.js$/.test(x))) await s.page.route(`**/tools/${d}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', d), 'utf8') }));
  await s.page.goto(`${s.url}/index.html?${menue ? '' : 'menue=aus&'}ton=aus&${adresse}`);
  await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
  if (!uhr) await s.page.evaluate((an) => { window.__alpineRally.anhalten = true; if (!an) window.requestAnimationFrame = () => 0; }, schleife);
  s.ruf = (name, a) => s.page.evaluate(async ([n, x]) => (await import('/tools/m12a2-browser.js'))[n](x), [name, a]);
  s.ruf1 = (name, a) => s.page.evaluate(async ([n, x]) => (await import('/tools/m12a1-browser.js'))[n](x), [name, a]);
  return s;
}
const jeCockpit = (f) => Promise.all(COCKPIT.map(f));

// ===================================================================== Teil A: Garage
if (teil('a')) {
  titel('(a) Garage, Titel und Demofahrt mit Kamera COCKPIT pixelgleich zu HECK (ganzes Auto), auch nach Autowechsel und zurück ins Rennen');
  const WEG = async ({ kamera, id, andere }) => {
    const A = window.__alpineRally, F = window.__foto, B = window.__bild, S = A.seiten, out = [], art = [];
    const halt = (name) => { out.push([name, F()]); art.push(A.autoModell.inCockpitSicht); };
    // (die Seite kommt mit der gespeicherten STANDARD-KAMERA; "taste" = Standard HECK, im Rennen mit C auf COCKPIT)
    const rennen = () => { A.start({ countdown: false }); if (kamera === 'taste') while (A.kams.modus !== 'cockpit') A.kameraWechseln(); A.testEingabe = { gas: 1 }; B(90); A.testEingabe = { gas: 0 }; };
    const garage = (name) => { A.menue.oeffne(S.auto); B(40); halt(name); A.menue.wahl; };
    B(30); halt('Titel'); A.ablauf.wechsle('menue'); B(30); garage('Garage aus dem Menü');
    rennen(); const imRennen = [A.kams.modus, A.autoModell.innenraum.gruppe.visible]; A.pausieren(); B(5); A.zumHauptmenue(); B(30); halt('Demofahrt nach der Pause'); garage('Garage nach der Pause');
    A.autoWechseln(andere); B(20); halt('Garage, anderes Auto gewählt'); A.autoWechseln(id); B(20); halt('Garage, zurückgewechselt');
    rennen(); const zurueck = [A.kams.modus, A.autoModell.innenraum.gruppe.visible, A.autoModell.inCockpitSicht];
    A.pausieren(); B(5); A.zumHauptmenue(); B(20); garage('Garage nach dem zweiten Rennen');
    return { out, imRennen, zurueck, art };
  };
  await jeCockpit(async (id) => {
    const andere = id === 'rt4' ? 'l073' : 'rt4', erg = {};
    await Promise.all([['heck', 'heck'], ['cockpit', 'cockpit'], ['taste', 'heck']].map(async ([name, kam]) => {
      const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, uhr: true, menue: true, speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera: kam }) } });
      erg[name] = await s.page.evaluate(WEG, { kamera: name, id, andere }); erg[name].fehler = s.fehler; await s.schliessen();
      for (const [n, f] of erg[name].out) fs.writeFileSync(path.join(LOG, `a-${id}-${name}-${n.replace(/[^a-zA-Z]+/g, '-')}.png`), Buffer.from(f.url.split(',')[1], 'base64'));
    }));
    for (const name of ['cockpit', 'taste']) {
      const anders = erg.heck.out.filter(([, f], i) => f.p !== erg[name].out[i][1].p).map(([n]) => n);
      melde(!anders.length, `${NAME[id]}, ${name === 'cockpit' ? 'STANDARD-KAMERA COCKPIT' : 'mit C auf COCKPIT'}: ${erg.heck.out.length} Ansichten (${erg.heck.out.map(([n]) => n).join(', ')}) ${anders.length ? `ANDERS: ${anders.join(', ')}` : 'pixelgleich zu HECK'}`);
      melde(erg[name].imRennen[0] === 'cockpit' && erg[name].imRennen[1] && erg[name].zurueck.every((x) => x === 'cockpit' || x === true) && !erg[name].fehler.length, `${NAME[id]}: im Rennen Cockpit mit Innenraum, nach Garage und Autowechsel wieder (${erg[name].zurueck.join(', ')})`);
    }
    melde(new Set(erg.heck.out.map(([, f]) => f.p)).size === erg.heck.out.length, `${NAME[id]}: die Vergleichsbilder sind alle verschieden (es dreht sich wirklich etwas)`);
  });
}
if (teil('a2')) {
  titel('(a2) Umschalten im Rennen und in der Pause: Innenraum nur, wenn die Kamera beim Auge des Fahrers ist; die Garage gibt den Zustand zurück');
  const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: 'rt4' });
  const r = await s.page.evaluate(() => {
    const A = window.__alpineRally, a = A.autoModell, V = new A.THREE.Vector3(), P = A.CONFIG.kamera.modi.cockpit.autos.rt4, out = { uebergang: [], pause: [] };
    A.start({ countdown: false }); A.setzeAuf(700); A.kams.setze('heck', false); A.kameraFuehren(1 / 60);
    for (const m of ['cockpit', 'heck', 'vogel', 'cockpit', 'haube', 'cockpit']) { A.kams.setze(m, true); for (let i = 0; i < 40; i++) { A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); V.set(P.seite, P.hoch - a.modell.schwerpunktHoehe, P.vor); a.karosse.updateWorldMatrix(true, false); a.karosse.localToWorld(V); out.uebergang.push([m, a.inCockpitSicht, V.distanceTo(A.kamera.position)]); } }
    A.garage.zeichne(0, a, 0, 0, 100, 50); out.nachGarage = [a.inCockpitSicht, A.autoModell.innenraum.gruppe.visible];
    A.kams.setze('heck', false); A.kameraFuehren(1 / 60); A.pausieren(); for (const m of ['cockpit', 'heck', 'cockpit', 'vogel']) { A.einstellungen.kamera = ''; A.seiten.haupt; A.kams.setze(m, false); a.cockpitSicht(A.kams.imCockpit); out.pause.push([m, a.inCockpitSicht]); }
    return out;
  });
  await s.schliessen();
  melde(r.uebergang.every(([m, an, d]) => an === (m === 'cockpit' && d < 0.65) || (an && d < 0.7) || (!an && m === 'cockpit' && d > 0.5)), `Übergang: grösster Abstand vom Auge mit sichtbarem Innenraum ${Math.max(...r.uebergang.filter((x) => x[1]).map((x) => x[2])).toFixed(2)} m`);
  melde(r.nachGarage.every(Boolean) && r.pause.every(([m, an]) => an === (m === 'cockpit')), 'nach der Garage ist die Cockpit-Sicht wieder an, in der Pause folgt sie der Kamera');
}
// ===================================================================== Teil B: Bewegung
// volle Auslenkung: auf/ab (Grenze plus Rütteln) und Neigen (Grenze plus Rütteln) in allen Ecken
const { CONFIG: KONF } = await import(path.join(STAND, 'js/config.js')), BW = KONF.kamera.modi.cockpit.bewegung;
const VOLL = BW ? [BW.grenze + BW.ruetteln * 1.3, BW.grenzeNeigen + BW.ruettelnNeigen * 1.3] : [0, 0];
const PROBEN = [[0, 0], ...[-1, 1].flatMap((a) => [[a, 0], [0, a], [a, -1], [a, 1]])].map(([a, b]) => [a * VOLL[0], b * VOLL[1]]);
const FORMATE = [['320x180', { adr: '&aufloesung=320x180' }], ['640x360', { adr: '&aufloesung=640x360' }], ['Touch quer 874x402', { adr: '', breite: 874, hoehe: 402, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }], ['Touch hoch 402x874', { adr: '', breite: 402, hoehe: 874, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }]];
if (teil('b')) {
  titel('(b) Starres Auto: Haube, Innenraum, Spiegel und Uhren in der Karosserie unbeweglich, nur Lenkrad und Schalthebel drehen');
  await jeCockpit(async (id) => {
    const s = await oeffne('strecke=finnland&aufloesung=320x180', { auto: id }), r = await s.ruf('STARR', { bis: 1500 }); await s.schliessen();
    const frei = /lenkrad|hebel/, fest = r.teile.filter(([n]) => !frei.test(n)), dreht = r.teile.filter(([n]) => frei.test(n)), m = Math.max(...fest.map(([, d]) => d));
    melde(m < 1e-5 && dreht.every(([, d]) => d > 0.01) && r.bewegt > 4, `${NAME[id]}: ${fest.length} feste Teile (${fest.map(([n]) => n).join(', ')}), grösste Abweichung ${m.toExponential(1)}; beweglich: ${dreht.map(([n]) => n).join(', ')}; das Auto bewegte sich dabei im Bild bis ${r.bewegt.toFixed(1)} Pixel`);
  });
}
if (teil('c')) {
  titel('(c) Bewegung im Bild (fester Punkt am Armaturenbrett, 320x180, Testfahrer flott): M12a / M12a.1 / neu');
  const { fahrt, werte } = await import('./m12a2-bewegung.mjs'), auf = [], w = {};
  for (const id of COCKPIT) for (const strecke of ['alpen', 'finnland', 'skigebiet']) for (const [name, wurzel] of [['M12a', ALT12A], ['M12a.1', ALT], ['neu', STAND], ['neu2', STAND]]) if (wurzel) auf.push({ id, strecke, name, wurzel });
  const roh = {}; let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < auf.length) { const a = auf[i++], r = await fahrt({ wurzel: a.wurzel, auto: a.id, strecke: a.strecke }); (w[a.id] ||= {}); ((w[a.id][a.strecke] ||= {})[a.name] = werte(r)); roh[`${a.id}${a.strecke}${a.name}`] = JSON.stringify(r.zeilen); } }));
  fs.writeFileSync(path.join(LOG, 'c-bewegung.json'), JSON.stringify(w));
  const f1 = (x) => x.toFixed(1);
  for (const id of COCKPIT) for (const [st, x] of Object.entries(w[id])) {
    const reihe = (g) => ['M12a', 'M12a.1', 'neu'].filter((n) => x[n]).map((n) => g(x[n])).join(' | ');
    info(`${NAME[id]} ${st}: Kurve Neigen im Bild (95 %/max) ${reihe((v) => `${f1(v.kurveBild[1])}/${f1(v.kurveBild[2])}°`)}; Bremsen (Mitte) ${reihe((v) => f1(v.bremsen[0]))} px; Gas ${reihe((v) => f1(v.gas[0]))} px; Luft bis ${reihe((v) => f1(v.luftHoch))} px; Landung ${reihe((v) => f1(v.landung[0]))} px; Rütteln (95 %) ${reihe((v) => ['asphalt', 'schotter', 'schnee'].map((b) => (v.zitter[b] ? f1(v.zitter[b][1]) : '–')).join('/'))} px`);
    const n = x.neu, z = n.zitter;
    melde(n.kurveBild[1] >= 2 && n.kurveBild[2] <= 4 && n.richtung > 0.98 && n.bremsen[0] <= -3.5 && n.bremsen[0] >= -6 && n.gas[0] >= 2.5 && n.gas[0] <= 6 && n.luftHoch >= 6 && n.luftHoch <= 18 && n.dyAlle[0] >= -21.5 && n.dyAlle[4] <= 18 /* (M12b: Sprünge deutlich stärker, eigene Prüfung m12b-test a; vorher 10.5) */, `${NAME[id]} ${st}: im Zielbereich (Kurve bis ${f1(n.kurveBild[2])}°, Bremsen ${f1(n.bremsen[0])}, Gas ${f1(n.gas[0])}, Luft ${f1(n.luftHoch)}, Landung ${f1(n.landung[0])}, alles zusammen ${f1(n.dyAlle[0])} … ${f1(n.dyAlle[4])} Pixel)`);
    melde(z.asphalt[1] <= 0.3 && ['schotter', 'schnee'].every((b) => !z[b] || (z[b][1] >= 0.6 && z[b][1] <= 1.4)), `${NAME[id]} ${st}: Rütteln Asphalt ${f1(z.asphalt[1])}, Schotter ${z.schotter ? f1(z.schotter[1]) : '–'}, Schnee ${z.schnee ? f1(z.schnee[1]) : '–'} Pixel`);
    melde(roh[`${id}${st}neu`] === roh[`${id}${st}neu2`], `${NAME[id]} ${st}: zwei Läufe gleich (${n.n} Bilder)`);
  }
}
if (teil('d')) {
  titel(`(d) Lochprobe: volle Auslenkung (±${VOLL[0].toFixed(1)} Pixel, ±${VOLL[1].toFixed(1)}°), überall wo man durchs Auto sieht, ist eine Scheibe; kein Spalt unter der Haube`);
  await jeCockpit(async (id) => { for (const [name, o] of FORMATE) {
    const s = await oeffne(`strecke=alpen${o.adr}`, { auto: id, ...o }), r = await s.ruf('LOCH', { s0: 600, proben: PROBEN, bildAus: name === '640x360' }), g = name === '320x180' ? await s.ruf('LOCH', { s0: 600, proben: [[0, 0]], gegenprobe: true }) : null; await s.schliessen(); const max = Math.max(...r.map((x) => x.loch + x.spalt)), x = r.find((y) => y.loch + y.spalt === max);
    if (r[0].url) r.forEach((y, k) => fs.writeFileSync(path.join(LOG, `d-${id}-${k}.png`), Buffer.from(y.url.split(',')[1], 'base64')));
    melde(max === 0, `${NAME[id]} ${name} (Bild ${r[0].w}x${r[0].h}): ${r.length} Stellungen, Löcher höchstens ${max} Pixel${max ? ` (Loch ${x.loch}, Spalt ${x.spalt} bei ${x.wo}, Stellung ${x.probe.map((v) => v.toFixed(1))})` : ''}`);
    if (g) melde(g[0].loch > 500, `${NAME[id]}: Gegenprobe (Armaturenbrett ausgeblendet): die Probe findet ${g[0].loch} Pixel Loch`);
  } });
}
if (teil('e')) {
  titel('(e) Alle drei Uhren und die Motorlampe bei voller Auslenkung im Bild; in Mittelstellung frei: Zeiger, Gang, Digital-Tempo, Schaltlicht, Motorlampe');
  await jeCockpit(async (id) => { for (const [name, o] of FORMATE) {
    const s = await oeffne(`strecke=alpen${o.adr}`, { auto: id, ...o }), r = await s.ruf('UHREN', { s0: 600, proben: PROBEN }); await s.schliessen();
    const ueber = Math.max(...r.map((x) => x.ueber)), mitte = r[0].sicht, voll = {}; for (const x of r) for (const [n, v] of Object.entries(x.sicht)) voll[n] = Math.min(voll[n] ?? 9, v);
    melde(ueber <= 0, `${NAME[id]} ${name}: Uhren bei voller Auslenkung ganz im Bild (Abstand zum Rand mindestens ${(-ueber).toFixed(1)} Pixel)`);
    melde(Object.values(mitte).every((v) => v >= 0.97), `${NAME[id]} ${name}: sichtbar in Mittelstellung ${Object.entries(mitte).map(([n, v]) => `${n} ${(v * 100).toFixed(0)}`).join(', ')} %; bei voller Auslenkung mindestens ${Object.values(voll).map((v) => (v * 100).toFixed(0)).join('/')} %`);
  } });
}
if (teil('f')) {
  titel('(f) Im Stand kein Zittern, die Pause friert ein, der gemeinsame Regler (faktor) wirkt');
  await jeCockpit(async (id) => {
    const s = await oeffne('strecke=finnland&aufloesung=320x180', { auto: id, uhr: true }), r = await s.ruf('RUHE', { s0: 1500 });
    const p = await s.page.evaluate(() => { const A = window.__alpineRally; A.anhalten = false; A.start({ countdown: false }); A.kams.setze('cockpit', false); A.testEingabe = { gas: 1 }; window.__bild(300); const v = [A.kams.cp.hoch, A.kams.cp.neigen, A.kams.cp.rau]; A.pausieren(); const l = []; for (let i = 0; i < 30; i++) { window.__bild(1); l.push(A.kams.cp.hoch, ...A.kamera.quaternion.toArray(), ...A.kamera.position.toArray()); } const gl = l.every((x, i) => x === l[i % 8]); A.weiter(); window.__bild(20); return { v, gl, danach: A.kams.cp.hoch }; });
    await s.schliessen();
    melde(r.stand < 0.01 && r.rau < 1e-3, `${NAME[id]}: im Stand auf Schotter bewegt sich das Bild um ${r.stand.toFixed(4)} Pixel`);
    melde(p.gl && p.danach !== p.v[0], `${NAME[id]}: in der Pause 30 Bilder lang gleiche Kamera, danach geht es weiter`);
  });
}
// ===================================================================== Teil C: Lenkräder
if (teil('g')) {
  titel('(g) Lenkrad: kreisrund, Kranz etwa doppelt so dick wie in 0.12a.1 (7.7 Pixel bei Radius 87), plastisch, farbige Nabe und seitliche Speichen im Bild');
  await jeCockpit(async (id) => {
    const s = await oeffne('strecke=alpen&aufloesung=640x360', { auto: id }), r = await s.ruf('LENKRAD', {}), d = await s.ruf('LENKRAD', { lenk: 15 }); await s.schliessen(); const L = KONF.innenraum.autos[id].lenkrad;
    for (const [n, x] of [['geradeaus', r], ['eingeschlagen', d]]) melde(x.rund[1] - x.rund[0] <= 1.5 && Math.abs(x.rund[1] - L.radius) < 1, `${NAME[id]}, ${n} (${x.winkel.toFixed(0)}°): Umriss ${x.rund.map((v) => v.toFixed(1)).join(' … ')} Pixel Radius`);
    melde(r.dicke / L.radius >= 1.8 * 0.02 / 0.226 && r.dicke > 7.7 * 1.4, `${NAME[id]}: Kranz ${r.dicke.toFixed(1)} Pixel dick = ${(r.dicke / L.radius * 100).toFixed(0)} % des Radius (0.12a.1: 9 %)`);
    const hoch = Math.max(...r.schnitt), k = r.schnitt.indexOf(hoch); melde(new Set(r.schnitt).size >= 5 && k > 0 && k < r.schnitt.length / 2 && r.schnitt.at(-1) < hoch / 2, `${NAME[id]}: Querschnitt von aussen nach innen ${r.schnitt.join(' ')} (helle Kante aussen, innen dunkel)`);
    melde(r.nabe >= 120 && r.speiche === 2 && (!L.schrift || r.schrift >= 8), `${NAME[id]}: im Bild ${r.nabe.toFixed(0)} Pixel farbige Nabe, beide seitlichen Speichen${L.schrift ? `, ${r.schrift.toFixed(0)} gelbe Pixel` : ''}`);
  });
}
if (teil('h')) {
  titel('(h) Unten höchstens 50 % verdeckt; Strasse voraus im Skigebiet: steilster Anstieg ≥ 30 m, Gefälle ≥ 50 m');
  await jeCockpit(async (id) => {
    const v = [], st = []; await Promise.all(['alpen', 'finnland', 'skigebiet'].map(async (e) => { const s = await oeffne(`strecke=${e}&aufloesung=320x180`, { auto: id }); for (const s0 of { alpen: [600, 2100], finnland: [1500], skigebiet: [1200, 2900] }[e]) { v.push({ e, s0, ...(await s.ruf('VERDECKT', { s0 })) }); if (e !== 'skigebiet') st.push({ art: e, s: s0, ...(await s.ruf('STRASSE', { s0 })) }); }
      if (e === 'skigebiet') { const p = await s.page.evaluate(() => { const S = window.__alpineRally.strecke; let auf = { g: 0 }, ab = { g: 0 }; for (let i = 100; i < S.laenge - 120; i += 2) { const g = (S.py[i + 10] - S.py[i - 10]) / 20; if (g > auf.g) auf = { g, s: i }; if (g < ab.g) ab = { g, s: i }; } return [['Anstieg', auf], ['Gefälle', ab]]; }); for (const [art, q] of p) for (const o of [-20, 0]) st.push({ art, s: q.s + o, ...(await s.ruf('STRASSE', { s0: q.s + o })) }); }
      await s.schliessen(); }));
    const m = (n) => Math.max(...v.map((x) => x[n])), f = (a) => st.filter((x) => x.art === a);
    melde(m('median') <= 0.5 && m('mitte') <= 0.5, `${NAME[id]}: unten verdeckt höchstens ${(m('median') * 100).toFixed(0)} % (Median der Spalten), Bildmitte ${(m('mitte') * 100).toFixed(0)} % (Spalten ${v[0].spalten.join(' ')})`);
    melde(f('Anstieg').every((x) => x.zus >= 30) && f('Gefälle').every((x) => x.zus >= 50) && st.every((x) => x.erst !== null && x.erst <= 14), `${NAME[id]}: Strasse ${st.map((x) => `${x.art} ${x.s} m: ab ${x.erst} m, ${x.zus} m`).join('; ')}`);
  });
}
// ===================================================================== Teil D: Innenraum
if (teil('i')) {
  titel('(i) Limits: Auto im Cockpit ≤ 12 Zeichenaufrufe, Innenraum ≤ 3000 Dreiecke, andere Kameras 0 zusätzlich; Bildzeit Cockpit ≤ +10 % gegen HAUBE (Median aus 5)');
  for (const id of COCKPIT) { // (nacheinander: die Bildzeit soll nicht vom anderen Auto gestört werden)
    const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id }), r = await s.ruf('LIMITS', {}), z = await s.ruf('BILDZEIT', {}); await s.schliessen();
    melde(r.cockpit <= 13 /* (M12b: loses Teil; vorher 12) */ && r.innen <= 3000 && Object.values(r.zusatz).every((x) => x === 0), `${NAME[id]}: ${r.cockpit} Zeichenaufrufe, Innenraum ${r.innen} Dreiecke, in HECK/VOGEL/HAUBE ${Object.values(r.zusatz).join('/')} zusätzlich`);
    const p = (median(z.cockpit) / median(z.haube) - 1) * 100; melde(p <= 10, `${NAME[id]}: Bildzeit HAUBE ${median(z.haube).toFixed(1)} ms, COCKPIT ${median(z.cockpit).toFixed(1)} ms (${p >= 0 ? '+' : ''}${p.toFixed(1)} %)`);
  }
}
if (teil('j')) {
  titel('(j) Schalthebel: im Bild, zuckt bei jedem Gangwechsel in die passende Gasse und federt zurück, Rückwärtsgang eigene Stellung');
  await jeCockpit(async (id) => {
    const s = await oeffne('strecke=alpen&aufloesung=640x360', { auto: id }), r = await s.ruf('HEBEL', {}); await s.schliessen(); const n = (g) => (g < 0 ? 'R' : g === 0 ? 'N' : g), vorne = (g) => (g > 0 && g % 2 ? 1 : -1), H = KONF.kamera.modi.cockpit.schalthebel;
    melde(r.pixel > 250, `${NAME[id]}: Hebel bedeckt ${r.pixel.toFixed(0)} Bildpunkte, Knauf bei ${r.knauf[0]}, ${r.knauf[1]}`);
    melde(r.wechsel.every((x) => Math.hypot(...x.max) >= 2.5 && Math.sign(x.w[0]) === vorne(x.nach)), `${NAME[id]}: Ausschlag je Wechsel ${r.wechsel.map((x) => `${n(x.von)}→${n(x.nach)} ${Math.hypot(...x.max).toFixed(1)}`).join(', ')} Bildpunkte, immer in Richtung der Gasse`);
    melde(r.wechsel.filter((x) => x.nach > 0).every((x) => Math.abs(Math.abs(x.endlage[0]) - H.vor * H.ruhe) < 0.1) && r.wechsel.filter((x) => x.nach < 0).every((x) => Math.abs(x.endlage[0] + H.vor) < 0.1 && x.endlage[1] > H.seite - 0.1), `${NAME[id]}: danach zurück auf ${(H.ruhe * 100).toFixed(0)} %, R bleibt hinten rechts stehen`);
  });
}
if (teil('k')) {
  titel('(k) Innenspiegel: nie hinter Pace-Notes, Minimap oder Zeit (HUD KLEIN bis GROSS, Hoch- und Querformat, volle Auslenkung), nie vor der Strasse (drei Etappen, alle 20 m)');
  await jeCockpit(async (id) => {
    const erg = await Promise.all(['alpen', 'finnland', 'skigebiet'].map(async (e) => { const s = await oeffne(`strecke=${e}&aufloesung=320x180`, { auto: id }), r = await s.ruf('SPIEGELLAGE', { proben: PROBEN }); await s.schliessen(); return [e, r]; })), [x0, x1, y0, y1] = erg[0][1].max;
    melde(erg.every(([, r]) => r.strasse === 0), `${NAME[id]}: Strasse nie verdeckt (${erg.map(([e, r]) => `${e} ${r.strasse} von ${r.n}${r.wo ? ` bei ${r.wo}` : ''}`).join(', ')})`);
    const frei = []; for (const [name, o, gr] of [['KLEIN', {}, 'klein'], ['MITTEL', {}, 'mittel'], ['GROSS', {}, 'gross'], ['Touch hoch', FORMATE[3][1], 'gross'], ['Touch quer', FORMATE[2][1], 'gross']]) {
      const s = await oeffne(`strecke=skigebiet${o.adr ?? '&aufloesung=320x180'}`, { auto: id, ...o, uhr: true, speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera: 'cockpit', hudGroesse: gr }) } });
      frei.push([name, await s.page.evaluate(([x0, x1, y0, y1]) => { const A = window.__alpineRally, h = document.getElementById('hud'); A.start({ countdown: false }); A.anhalten = true; A.setzeAuf(1985); A.rennen.zustand = 'laeuft'; A.rennen.zeit = 30; A.physik.vx = Math.sin(A.physik.richtung) * 30; A.physik.vz = Math.cos(A.physik.richtung) * 30; window.__bild(90);
        // (HUD-GRÖSSE KLEIN/GROSS malt auf eigene Leinwände: alle zusammenzählen, in Pixeln des 320x180-Rasters)
        const alle = [h, ...document.querySelectorAll('canvas.hud-ebene')].filter((c) => c.style.display !== 'none' && c.width), n = (a, b, c, d) => { let z = 0; for (const e of alle) { const f = e.width / 320, p = e.getContext('2d').getImageData(Math.round(a * f), Math.round(b * f), Math.max(1, Math.round((c - a) * f)), Math.max(1, Math.round((d - b) * f))).data; let q = 0; for (let i = 3; i < p.length; i += 4) if (p[i]) q++; z += q / f / f; } return Math.round(z); };
        return { spiegel: n(160 + x0, Math.max(0, 180 - y1), 160 + x1, 180 - y0), notes: n(140, 0, 160 + x0 - 1, 24), karte: n(160 + x1 + 1, 0, 320, 60), kacheln: A.paceNotes.anzeige.anzahl, modus: A.kams.modus }; }, [x0, x1, y0, y1])]); await s.schliessen();
    }
    melde(frei.every(([, r]) => r.spiegel === 0 && r.notes > 100 && r.karte > 1000 && r.modus === 'cockpit'), `${NAME[id]}: Spiegel bei voller Auslenkung x ${x0.toFixed(0)} … ${x1.toFixed(0)}, y ${y0.toFixed(0)} … ${y1.toFixed(0)}: ${frei.map(([n, r]) => `${n} ${r.spiegel} HUD-Pixel darüber (${r.kacheln} Kacheln, daneben ${r.notes}/${r.karte})`).join(', ')}`);
  });
}
if (teil('l')) {
  titel('(l) Tripmaster zeigt die gefahrenen Kilometer der Etappe, gemalt nur alle 10 m');
  await jeCockpit(async (id) => {
    const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, uhr: true, speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera: 'cockpit' }) } });
    const f = await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.testEingabe = { gas: 1 }; window.__bild(420); const r = { wert: A.tripAnzeige.z.wert, s: A.rennen.letztesS - A.strecke.startS, gemalt: A.tripAnzeige.z.gemalt }; A.kams.setze('heck', false); window.__bild(120); r.heck = A.tripAnzeige.z.gemalt - r.gemalt; return r; });
    const r = await s.ruf('TRIP', { meter: [0, 4, 9, 11, 1230, 1239, 1241, 99999, -20] }); await s.schliessen(); const soll = [0, 0, 0, 1, 123, 123, 124];
    melde(soll.every((x, i) => r.out[i][1] === x) && r.out[8][1] === 0 && r.out.every((x) => x[2] <= 1), `${NAME[id]}: ${r.out.slice(0, 7).map(([m, w]) => `${m} m = ${(w / 100).toFixed(2)}`).join(', ')}; nach dem Ziel bleibt ${(r.out[7][1] / 100).toFixed(2)}, vor dem Start ${(r.out[8][1] / 100).toFixed(2)}`);
    melde(f.wert === Math.floor(f.s / 10) && f.gemalt <= f.wert + 3 && f.heck === 0, `${NAME[id]}: nach 7 s Vollgas ${(f.wert / 100).toFixed(2)} km bei ${f.s.toFixed(0)} m, ${f.gemalt} Mal gemalt, in HECK ${f.heck} Mal`);
  });
}
if (teil('m')) {
  titel('(m) Zwei Charaktere: Audan hell (Käfig, Säulen, Tür), Lanza 073 dunkel mit roten Knöpfen und orangen Schildchen');
  const [a, l] = await jeCockpit(async (id) => { const s = await oeffne('strecke=alpen&aufloesung=640x360', { auto: id }), r = await s.ruf('FARBEN', {}); await s.schliessen(); return r; });
  melde(a.links > 150 && l.links < 80, `Helligkeit links (Tür, Säule, Käfig): Audan ${a.links.toFixed(0)}, Lanza ${l.links.toFixed(0)}; oben am Dach ${a.oben.toFixed(0)} / ${l.oben.toFixed(0)}`);
  melde(l.rot > a.rot * 1.1 && l.orange > 60 && a.orange > 30, `rote Pixel Audan ${a.rot.toFixed(0)}, Lanza ${l.rot.toFixed(0)}; orange ${a.orange.toFixed(0)} / ${l.orange.toFixed(0)}`);
}
// ===================================================================== Teil E
if (teil('n')) {
  titel('(n) Speicher: eine Minute Cockpit-Fahrt ohne wachsenden Abfall');
  await jeCockpit(async (id) => {
    const s = await oeffne('strecke=finnland&aufloesung=320x180', { auto: id, schleife: true }), cdp = await s.page.context().newCDPSession(s.page), warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.kams.setze('cockpit', false); A.anhalten = false; A.testEingabe = { gas: 1 }; }); await warte(5000);
    const h0 = await heap(); await warte(56000); const h1 = await heap(), m = await s.page.evaluate(() => window.__alpineRally.kams.modus); await s.schliessen();
    melde(h1 - h0 < 700000 && m === 'cockpit', `${NAME[id]}: ${((h1 - h0) / 1000).toFixed(0)} kB mehr nach 56 s (0.12a.1 genauso gemessen: 670 bis 690 kB)`);
  });
}
if (teil('o')) {
  titel('(o) Alle Lackfarben: Haube in Wagenfarbe, Innenraum bei allen gleich');
  await jeCockpit(async (id) => { const lacke = { rt4: ['werk', 'gletscher', 'dunkel'], l073: ['l073Werk', 'l073Nacht', 'l073Eis'] }[id], out = [];
    for (const lack of lacke) { const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, speicher: { 'alpineRally.einstellungen': JSON.stringify({ lacke: { [id]: lack } }) } }); out.push({ lack, ...(await s.ruf('LACK', {})) }); await s.schliessen(); }
    melde(out.every((x) => x.name === x.lack && x.unten === 0) && new Set(out.map((x) => x.innen)).size === 1 && (id === 'l073' || new Set(out.map((x) => x.haube)).size >= 2), `${NAME[id]}: ${out.map((x) => `${x.lack} Haube ${x.n} Pixel`).join(', ')}; Innenraum gleich (Audan WERK und GLETSCHER haben beide eine weisse Haube), Aussenhaut im Innenraum ${Math.max(...out.map((x) => x.unten))} Pixel`);
  });
}
if (teil('u1')) {
  titel('(u1) Unverändert gegen 0.12a.1: Fahrphysik bit-gleich, Kamerafahrt (jedes Bild) und Bilder in HECK, VOGEL, HAUBE gleich (5 Autos, 3 Etappen)');
  if (!ALT) melde(false, 'nur mit --alt <ordner 0.12a.1>');
  else {
    const auf = [], anders = {}; for (const strecke of ['alpen', 'finnland', 'skigebiet']) for (const id of AUTOS) auf.push({ strecke, id }); let i = 0, nf = 0, nb = 0, np = 0;
    await Promise.all(Array.from({ length: 4 }, async () => { while (i < auf.length) {
      const { strecke, id } = auf[i++], r = []; for (const wurzel of [STAND, ALT]) { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&himmel=alt&baeume=aus` /* (M13a: alter Look) */, { wurzel, auto: id }); r.push(await s.ruf('UNVERAENDERT', { stellen: { alpen: [200, 1100, 2100, 3100], finnland: [300, 1500, 2700, 3900], skigebiet: [290, 1200, 2080, 2880, 3800] }[strecke] })); await s.schliessen(); }
      for (const g of ['physik', 'kamera', 'bilder']) for (const k in r[1][g]) { if (g === 'physik') nf++; else if (g === 'bilder') nb++; else np += r[1].n[k]; if (r[0][g][k] !== r[1][g][k]) (anders[strecke] ||= []).push(`${id} ${g} ${k}`); }
    } }));
    for (const s of ['alpen', 'finnland', 'skigebiet']) melde(!anders[s], `${s}: ${anders[s] ? `ANDERS: ${anders[s].slice(0, 6).join('; ')}` : 'alles gleich'}`);
    info(`${nf} Fahrten jeder Rechenschritt, ${np} Kamerabilder (Lage, Drehung, Sichtfeld, Karosserie; mit Sprüngen und Landungen), ${nb} gezeichnete Bilder`);
  }
}
if (teil('e2')) {
  titel('(e2) Version 0.12a.2, keine neue revision, Bestzeiten unangetastet');
  const v = /VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(WURZEL, 'js/config.js'), 'utf8'))[1], rev = (n, w = WURZEL) => /revision: (\d+)/.exec(fs.readFileSync(path.join(w, 'strecken', `${n}.js`), 'utf8'))[1], lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8');
  melde(['0.12a.2', '0.12b', '0.13a', '0.13a.1', '0.13b', '0.13c', '0.13d', '0.13e', '0.13f', '0.14', '0.15', '0.16a', '0.16b'].includes(v) /* (M12b) */ && rev('skigebiet') === '6', `Version ${v}, revision Alpen ${rev('alpen')}, Finnland ${rev('finnland')}, Skigebiet ${rev('skigebiet')}`);
  const ohneZeiten = (t) => t.replace(/\n  \/\/ --- Tageszeiten \(M13a[\s\S]*?\n  tageszeiten: \{[\s\S]*?\n  \},\n/, '').replace(/\n  wetter: [^\n]*/, ''); // („Erwartung alt“, M13a: neues Feld tageszeiten, nur Aussehen; Bestzeiten mit Tageszeit prüft m13a z)
  if (ALT) melde(['strecken/alpen.js', 'strecken/finnland.js', 'strecken/skigebiet.js', 'js/querung.js'].every((d) => ohneZeiten(lies(WURZEL, d)) === lies(ALT, d)), 'Strecken (ohne Tageszeiten), Fahrphysik und Querungen: Dateien Zeichen für Zeichen wie in 0.12a.1'); // (M13c: physics.js, audio.js und bestzeiten.js haben neue Felder für Regen; dass trocken alles gleich fährt und klingt, prüft m13c-test a und k)
}
if (teil('zz') && process.argv.includes('--lang')) {
  // Volle Regression: zwei Tests gleichzeitig, je eine Log-Datei. Alte Stände (git worktree) neben --alt: alt-0.12a (d39edf2), altB111 (b15aaa3),
  // alt-0.11c (89e3424), alt-0.11c1 (6eacf88), alt-0.11d (32f9268)
  titel('(zz) volle Regression (--lang)');
  const d = path.dirname(ALT || '.'), a = (n) => path.join(d, n);
  const laeufe = [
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
  let i = 0;
  await Promise.all(Array.from({ length: 2 }, async () => { while (i < laeufe.length) {
    const [datei, arg2] = laeufe[i++], t0 = Date.now(), log = path.join(LOG, `zz-${datei.replace('.mjs', '')}-${arg2.filter((x) => !x.includes('/')).join('').replace(/[^a-z0-9]/gi, '').slice(0, 24)}.log`);
    const r = await new Promise((ok) => { const k = spawn(process.execPath, [path.join(WURZEL, 'tools', datei), ...arg2], { cwd: WURZEL }); let text = ''; k.stdout.on('data', (x) => { text += x; }); k.stderr.on('data', (x) => { text += x; }); k.on('close', (code) => ok({ code, text })); });
    fs.writeFileSync(log, r.text); const z = r.text.split('\n').filter((x) => /^\s*(ok|OK|FEHLER)\s/.test(x)), rot = z.filter((x) => /^\s*FEHLER/.test(x)).map((x) => x.trim().slice(0, 170));
    melde(rot.length === 0 && r.code === 0, `${datei} ${arg2.filter((x) => !x.includes('/')).join(' ').slice(0, 50)}: ${z.length - rot.length} ok${rot.length ? `, ${rot.length} rot: ${rot.join(' | ')}` : ''}${r.code ? ` (Rückgabe ${r.code})` : ''}, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  } }));
}
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
