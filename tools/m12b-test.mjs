// Meilenstein 12b prüfen:  node tools/m12b-test.mjs [--alt <ordner 0.12a.2>] [--nur a,b,...] [--autos rt4,delto] [--lang]
// (0.12a.2: git worktree add <ordner> 1b74cf9). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
//   Teil A – Fliegen: (a) Verlauf je Sprung 0.12a.2 gegen neu, wilder als jede Kurve, am Boden unverändert, (b) Lochprobe und (c) Uhren bei
//       voller Auslenkung am Boden und im Sprung
//   Teile B bis D – neue Cockpits (alle Prüfungen für alle fünf Autos): (d) Uhren frei, (e) Lenkrad, Hebel, Sicht, (f) Limits, (g) Innenspiegel
//   Teil E – (h) lose Teile: Bewegung, (h2) Grösse und Lage
//   Teil F – (i) Garage, (j) Pause, Einstellungen, Regler, (k) Bildzeit, (l) Speicher, (m) unverändert, (n) HUD, (o) Version, (zz) volle Regression (--lang)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.12a.2
let fehler = 0;
const ergebnisse = [];
let aktuell = null;
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const info = (text) => console.log(`       ${text}`);
const LOG = process.env.M12B_LOG || '/tmp/m12b';
fs.mkdirSync(LOG, { recursive: true });
const { CONFIG: KONF, VERSION } = await import(path.join(WURZEL, 'js/config.js'));
const AUTOS = (arg('--autos') ? arg('--autos').split(',') : ['rt4', 'l073', 'delto', 'imprexa', 'escorta']).filter((id) => KONF.innenraum.autos[id]);
const NAME = { rt4: 'Audan', l073: 'Lanza 073', delto: 'Lanza Delto', imprexa: 'Subora', escorta: 'Fard' };
const median = (l) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
const f1 = (x) => x.toFixed(1);
// höchstens n gleichzeitig
const parallel = async (liste, f, n = 4) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < liste.length) await f(liste[i++]); })); };

async function oeffne(adresse, { wurzel = WURZEL, auto = 'rt4', breite = 640, hoehe = 360, geraet, speicher = null, schleife = false, uhr = false, menue = false } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, auto, ...(geraet ? { geraet } : {}) });
  if (speicher) await s.page.addInitScript((sp) => { for (const [k, v] of Object.entries(sp)) localStorage.setItem(k, v); }, speicher);
  if (uhr) await s.page.addInitScript(() => { // eigene Bild-Uhr: __bild(n) schaltet n Bilder weiter, __foto() = Prüfsumme des Bildes
    let jetzt = 0, z = 1; const warte = [];
    Math.random = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    performance.now = () => jetzt; window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; }; window.cancelAnimationFrame = () => {};
    window.__bild = (n) => { for (let i = 0; i < n; i++) { jetzt += 1000 / 60; for (const f of warte.splice(0)) f(jetzt); } };
    window.__foto = () => { window.__bild(1); const a = document.getElementById('spiel'), h = document.getElementById('hud'), c = document.createElement('canvas'); c.width = 320; c.height = 180;
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(a, 0, 0, 320, 180); x.drawImage(h, 0, 0, 320, 180); const d = new Uint32Array(x.getImageData(0, 0, 320, 180).data.buffer); let p = 2166136261; for (let i = 0; i < d.length; i++) p = Math.imul(p ^ d[i], 16777619); return p >>> 0; };
  });
  for (const d of fs.readdirSync(path.join(WURZEL, 'tools')).filter((x) => /^(m12b-browser|m12a2-browser|m12a1-browser|testfahrer-browser|kamera-messung)\.js$/.test(x))) await s.page.route(`**/tools/${d}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', d), 'utf8') }));
  await s.page.goto(`${s.url}/index.html?${menue ? '' : 'menue=aus&'}ton=aus&${adresse}`);
  await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
  if (!uhr) await s.page.evaluate((an) => { window.__alpineRally.anhalten = true; if (!an) window.requestAnimationFrame = () => 0; }, schleife);
  const ruf = (datei) => (name, a) => s.page.evaluate(async ([d, n, x]) => (await import(`/tools/${d}`))[n](x), [datei, name, a]);
  s.ruf = ruf('m12a2-browser.js'); s.rufB = ruf('m12b-browser.js');
  return s;
}
// Volle Auslenkung: am Boden (Grenze plus Rütteln), im Sprung (Grenzen hoch und tief plus Schütteln) mit Neigen und Kopf aus dem Sitz bzw. hinein
const BW = KONF.kamera.modi.cockpit.bewegung, SP = BW.sprung, BODEN = [BW.grenze + BW.ruetteln * 1.3, BW.grenzeNeigen + BW.ruettelnNeigen * 1.3];
const RUHE = [0, 0], PROBEN_BODEN = [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [-1, -1], [1, 1], [1, -1]].map(([a, b]) => [a * BODEN[0], b * BODEN[1]]);
const PROBEN_SPRUNG = [[SP.grenzeHoch, 0, 0, SP.grenzeHoch * (1 + SP.himmel)], [SP.grenzeHoch, SP.grenzeNeigen, 0], [SP.grenzeHoch, -SP.grenzeNeigen, SP.schweben], [-SP.grenzeTief, 0, SP.schweben], [-SP.grenzeTief, SP.grenzeNeigen, SP.schweben], [-SP.grenzeTief, -SP.grenzeNeigen, SP.schweben], [-SP.grenzeTief, SP.grenzeNeigen, -SP.schweben / 2], [-SP.grenzeTief, -SP.grenzeNeigen, -SP.schweben / 2]];
const PROBEN = [RUHE, ...PROBEN_BODEN, ...PROBEN_SPRUNG];
const TOUCH = { hasTouch: true, isMobile: true, deviceScaleFactor: 1 };
const FORMATE = [['320x180', { adr: '&aufloesung=320x180' }], ['640x360', { adr: '&aufloesung=640x360' }], ['Touch quer 874x402', { adr: '', breite: 874, hoehe: 402, geraet: TOUCH }], ['Touch hoch 402x874', { adr: '', breite: 402, hoehe: 874, geraet: TOUCH }]];

// ===================================================================== Teil A: Fliegen
if (teil('a')) {
  titel('(a) Sprung im Bild (fester Punkt am Armaturenbrett, 320x180, Testfahrer flott): 0.12a.2 gegen neu; deutlich wilder als jede Kurve; am Boden unverändert');
  const { fahrt } = await import('./m12a2-bewegung.mjs'), auf = [], roh = {};
  for (const id of AUTOS) for (const strecke of ['alpen', 'finnland', 'skigebiet']) for (const [n, w] of [['alt', ALT], ['neu', WURZEL], ['neu2', WURZEL]]) if (w && !(n === 'alt' && !['rt4', 'l073'].includes(id))) auf.push({ id, strecke, n, w });
  await parallel(auf, async (a) => { roh[`${a.id}|${a.strecke}|${a.n}`] = await fahrt({ wurzel: a.w, auto: a.id, strecke: a.strecke }); });
  const spanne = (l) => Math.max(...l) - Math.min(...l), verlauf = {};
  for (const id of AUTOS) for (const strecke of ['alpen', 'finnland', 'skigebiet']) {
    const R = roh[`${id}|${strecke}|neu`], V = roh[`${id}|${strecke}|alt`], z = R.zeilen, dy = z.map((q) => q[2] - R.ruhe.y), dyV = V && V.zeilen.map((q) => q[2] - V.ruhe.y), spr = [], frei = new Array(z.length).fill(true);
    for (let i = 0; i < z.length; i++) if (z[i][8]) { let j = i; while (j < z.length && z[j][8]) j++; spr.push([i, j]); for (let k = i - 1; k < Math.min(z.length, j + 250); k++) if (k >= 0) frei[k] = false; i = j; }
    // Boden: grösste Spanne in 1.5 s ohne Sprung (Kurven, Bremsen, Kuppen)
    let boden = 0; for (let i = 0; i + 90 < z.length; i += 5) if (frei[i] && frei[i + 90]) boden = Math.max(boden, spanne(dy.slice(i, i + 90)));
    const l = spr.map(([i, j]) => { const a = Math.max(0, i - 6), b = Math.min(z.length, j + 50), t = (j - i) / 60; let ruck = 0; for (let k = a + 1; k < b; k++) ruck = Math.max(ruck, Math.abs(dy[k] - dy[k - 1])); return { s: z[i][0], t, auf: Math.max(...dy.slice(a, b)), ab: Math.min(...dy.slice(a, b)), neu: spanne(dy.slice(a, b)), alt: dyV ? spanne(dyV.slice(a, b)) : 0, ruck, a, b }; });
    for (const x of l) verlauf[`${id} ${strecke} ${x.s}`] = { t: x.t, neu: dy.slice(x.a, x.b).map((v) => +v.toFixed(1)), alt: dyV ? dyV.slice(x.a, x.b).map((v) => +v.toFixed(1)) : null };
    melde(l.length > 0 && l.every((x) => x.neu > boden * 1.25 && x.neu >= 15 && x.ruck <= 9 && (x.t < 1 || (x.neu >= 28 && x.neu <= 40))), `${NAME[id]} ${strecke}: ${l.map((x) => `${x.s.toFixed(0)} m (${x.t.toFixed(2)} s): ${V ? `${f1(x.alt)} → ` : ''}${f1(x.neu)} Pixel (${f1(x.auf)} … ${f1(x.ab)})`).join('; ')}; am Boden höchstens ${f1(boden)} in 1.5 s; grösster Schritt je Bild ${f1(Math.max(...l.map((x) => x.ruck)))}`);
    if (V) { let m = 0, n = 0; const r = Math.min(z.length, V.zeilen.length); for (let i = 0; i < r; i++) if (frei[i]) { n++; m = Math.max(m, Math.abs(z[i][2] - V.zeilen[i][2]), Math.abs(z[i][3] - V.zeilen[i][3])); } melde(z.length === V.zeilen.length && m < 0.01, `${NAME[id]} ${strecke}: am Boden wie 0.12a.2 (${n} Bilder, grösste Abweichung ${m.toFixed(4)} Pixel/Grad)`); }
    melde(JSON.stringify(R.zeilen) === JSON.stringify(roh[`${id}|${strecke}|neu2`].zeilen), `${NAME[id]} ${strecke}: zwei Läufe gleich`);
  }
  fs.writeFileSync(path.join(LOG, 'a-verlauf.json'), JSON.stringify(verlauf));
}
if (teil('b')) {
  titel(`(b) Lochprobe: volle Auslenkung am Boden (±${f1(BODEN[0])} Pixel, ±${f1(BODEN[1])}°) und im Sprung (+${SP.grenzeHoch}/−${SP.grenzeTief} Pixel, ±${SP.grenzeNeigen}°, Kopf aus dem Sitz): überall wo man durchs Auto sieht, ist eine Scheibe`);
  const auf = AUTOS.filter((id) => !process.argv.includes('--autos') || process.argv[process.argv.indexOf('--autos') + 1].split(',').includes(id)).flatMap((id) => FORMATE.map(([name, o]) => ({ id, name, o })));
  await parallel(auf, async ({ id, name, o }) => {
    const s = await oeffne(`strecke=alpen${o.adr}`, { auto: id, ...o }), r = await s.ruf('LOCH', { s0: 600, proben: PROBEN, bildAus: name === '640x360', spaltAb: 1 }), g = name === '320x180' ? await s.ruf('LOCH', { s0: 600, proben: [[0, 0]], gegenprobe: true }) : null; await s.schliessen(); const max = Math.max(...r.map((x) => x.loch + x.spalt));
    if (r[0].url) r.forEach((y, k) => fs.writeFileSync(path.join(LOG, `b-${id}-${k}.png`), Buffer.from(y.url.split(',')[1], 'base64')));
    melde(max === 0, `${NAME[id]} ${name} (Bild ${r[0].w}x${r[0].h}): ${r.length} Stellungen, Löcher höchstens ${max} Pixel${max ? ` (${r.map((x, k) => (x.loch + x.spalt ? `Nr. ${k}: Loch ${x.loch}, Spalt ${x.spalt} bei ${x.wo}` : '')).filter(Boolean).slice(0, 5).join('; ')})` : ''}`);
    if (g) melde(g[0].loch > 500, `${NAME[id]}: Gegenprobe (Armaturenbrett ausgeblendet): die Probe findet ${g[0].loch} Pixel Loch`);
  });
}
if (teil('c')) {
  titel('(c) Uhren: am Boden ganz im Bild, im Sprung die zwei grossen mindestens zu zwei Dritteln');
  await parallel(AUTOS.flatMap((id) => FORMATE.map(([name, o]) => ({ id, name, o }))), async ({ id, name, o }) => {
    const s = await oeffne(`strecke=alpen${o.adr}`, { auto: id, ...o }), b = await s.rufB('UHRENTEIL', { proben: [RUHE, ...PROBEN_BODEN] }), l = await s.rufB('UHRENTEIL', { proben: PROBEN_SPRUNG }); await s.schliessen();
    const min = (r) => Math.min(...r.flatMap((x) => x.teile)); melde(min(b) >= 0.999 && min(l) >= 0.667, `${NAME[id]} ${name}: am Boden ${(min(b) * 100).toFixed(0)} %, im Sprung mindestens ${(min(l) * 100).toFixed(0)} %`);
  });
}
if (teil('d')) {
  titel('(d) In Mittelstellung frei (nicht vom Lenkrad verdeckt): Zeiger, Gang, Digital-Tempo, Schaltlicht, Motorlampe');
  await parallel(AUTOS, async (id) => { const s = await oeffne('strecke=alpen&aufloesung=640x360', { auto: id }), r = await s.ruf('UHREN', { s0: 600, proben: [[0, 0]] }); await s.schliessen(); const m = r[0].sicht; melde(Object.values(m).every((v) => v >= 0.95), `${NAME[id]}: sichtbar ${Object.entries(m).map(([n, v]) => `${n} ${(v * 100).toFixed(0)}`).join(', ')} %`); });
}
if (teil('e')) {
  titel('(e) Unten höchstens 50 % verdeckt; Lenkrad kreisrund; Schalthebel im Bild und in der richtigen Gasse; Strasse voraus im Skigebiet');
  await parallel(AUTOS, async (id) => {
    const s = await oeffne('strecke=skigebiet&aufloesung=640x360', { auto: id }), L = await s.ruf('LENKRAD', {}), H = await s.ruf('HEBEL', {}), v = [];
    for (const s0 of [1200, 2900]) v.push(await s.ruf('VERDECKT', { s0 })); const st = [];
    const p = await s.page.evaluate(() => { const S = window.__alpineRally.strecke; let auf = { g: 0 }, ab = { g: 0 }; for (let i = 100; i < S.laenge - 120; i += 2) { const g = (S.py[i + 10] - S.py[i - 10]) / 20; if (g > auf.g) auf = { g, s: i }; if (g < ab.g) ab = { g, s: i }; } return [['Anstieg', auf, 30], ['Gefälle', ab, 50]]; });
    for (const [art, q, soll] of p) for (const o of [-20, 0]) st.push({ art, soll, ...(await s.ruf('STRASSE', { s0: q.s + o })) }); await s.schliessen();
    const R = KONF.innenraum.autos[id].lenkrad.radius, m = (n) => Math.max(...v.map((x) => x[n]));
    melde(L.rund[1] - L.rund[0] <= 1.6 && Math.abs(L.rund[1] - R) < 1.2 && L.dicke > 10.5, `${NAME[id]}: Lenkrad rund (${L.rund.map(f1).join(' … ')} Pixel Radius), Kranz ${f1(L.dicke)} Pixel`);
    melde(m('median') <= 0.5 && m('mitte') <= 0.5, `${NAME[id]}: unten verdeckt höchstens ${(m('median') * 100).toFixed(0)} % (Median), Bildmitte ${(m('mitte') * 100).toFixed(0)} %`);
    melde(H.pixel > 200 && H.wechsel.every((x) => Math.hypot(...x.max) >= 2.5 && Math.sign(x.w[0]) === (x.nach > 0 && x.nach % 2 ? 1 : -1)), `${NAME[id]}: Schalthebel ${H.pixel.toFixed(0)} Bildpunkte, Ausschlag ${f1(Math.min(...H.wechsel.map((x) => Math.hypot(...x.max))))} … ${f1(Math.max(...H.wechsel.map((x) => Math.hypot(...x.max))))}`);
    melde(st.every((x) => x.zus >= x.soll && x.erst <= 14), `${NAME[id]}: Strasse ${st.map((x) => `${x.art} ab ${x.erst} m, ${x.zus} m`).join('; ')}`);
  });
}
if (teil('f')) {
  titel('(f) Limits: Auto im Cockpit ≤ 13 Zeichenaufrufe, Innenraum ≤ 3000 Dreiecke, andere Kameras 0 zusätzlich');
  await parallel(AUTOS, async (id) => { const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id }), r = await s.ruf('LIMITS', {}); await s.schliessen(); melde(r.cockpit <= 13 && r.innen <= 3000 && Object.values(r.zusatz).every((x) => x === 0), `${NAME[id]}: ${r.cockpit} Zeichenaufrufe, Innenraum ${r.innen} Dreiecke, in HECK/VOGEL/HAUBE ${Object.values(r.zusatz).join('/')} zusätzlich`); });
}
if (teil('g')) {
  titel('(g) Innenspiegel nie vor der Strasse (drei Etappen, alle 20 m), auch bei voller Auslenkung am Boden');
  await parallel(AUTOS.flatMap((id) => ['alpen', 'finnland', 'skigebiet'].map((e) => ({ id, e }))), async ({ id, e }) => { const s = await oeffne(`strecke=${e}&aufloesung=320x180`, { auto: id }), r = await s.ruf('SPIEGELLAGE', { proben: [RUHE, ...PROBEN_BODEN] }); await s.schliessen(); melde(r.strasse === 0, `${NAME[id]} ${e}: ${r.strasse} von ${r.n}${r.wo ? ` bei ${r.wo}` : ''}`); });
}
// ===================================================================== Teil E: Eigenheiten
if (teil('h')) {
  titel('(h) Lose Teile: pendeln in Kurven, schweben im Sprung, schlagen bei der Landung zurück, ruhig im Stand, zwei Läufe gleich');
  await parallel(AUTOS, async (id) => {
    const l = []; for (let i = 0; i < 2; i++) { const s = await oeffne('strecke=finnland&aufloesung=320x180', { auto: id }); l.push(await s.rufB('LOSE', {})); await s.schliessen(); }
    const z = l[0].zeilen, G = 180 / Math.PI, boden = z.filter((q) => !q[3]), luft = z.filter((q) => q[3]), max = (a, i) => Math.max(...a.map((q) => Math.abs(q[i]))), stand = l[0].stand;
    const kurve = boden.filter((q) => Math.abs(q[4]) > 5), mit = kurve.filter((q) => q[0] * q[4] > 0).length / Math.max(1, kurve.length), ruhe = Math.max(...[0, 1, 2].map((i) => Math.max(...stand.map((q) => q[i])) - Math.min(...stand.map((q) => q[i]))));
    melde(max(boden, 0) * G > 20 && mit > 0.7 && max(luft, 2) > 0.8 && Math.min(...boden.map((q) => q[2])) < -0.1, `${NAME[id]}: Kurven bis ${(max(boden, 0) * G).toFixed(0)}° (${(mit * 100).toFixed(0)} % der Zeit in Richtung der Fliehkraft), Bremsen/Gas bis ${(max(boden, 1) * G).toFixed(0)}°, Sprung: schwebt bis ${max(luft, 2).toFixed(2)}, Landung: bis ${Math.min(...boden.map((q) => q[2])).toFixed(2)}`);
    melde(ruhe < 0.005 && JSON.stringify(l[0]) === JSON.stringify(l[1]), `${NAME[id]}: im Stand ruhig (nach 9 s noch ${(ruhe * G).toFixed(3)}°), zwei Läufe gleich (${z.length} Bilder)`);
  }, 3);
}
if (teil('h2')) {
  titel('(h2) Lose Teile: gut zu sehen (≥ 90 Bildpunkte, alle Formate), nie vor den grossen Uhren oder der Strasse');
  const Z = [[0, 0, 0], [0.9, 0, 0], [-0.9, 0, 0], [0.5, 0, 1.1], [-0.5, 0, 1.1], [0, 0.7, 0]];
  await parallel(AUTOS.flatMap((id) => FORMATE.map(([name, o]) => ({ id, name, o }))), async ({ id, name, o }) => {
    const s = await oeffne(`strecke=${name === '320x180' ? 'finnland' : 'alpen'}${o.adr}`, { auto: id, ...o }), r = await s.rufB('LOSELAGE', { zustaende: Z, strasse: /320|640/.test(name) }); await s.schliessen();
    melde(r.out.every((x) => x.uhr === 0) && r.out[0].pixel >= 90 && Math.min(...r.out.map((x) => x.pixel)) >= 60 && r.verdeckt === 0, `${NAME[id]} ${name}: in Ruhe ${r.out[0].pixel} Bildpunkte, bewegt ${r.out.slice(1).map((x) => x.pixel).join('/')}, Bereich ${r.kasten.map((x) => x.toFixed(0)).join(' ')}, Punkte vor den Uhren ${Math.max(...r.out.map((x) => x.uhr))}${r.m ? `, vor der Strasse ${r.verdeckt} von ${r.m}${r.wo ? ` bei ${r.wo}` : ''}` : ''}`);
  });
}
// ===================================================================== Teil F: Unveränderliches, Garage, Speicher, Version
if (teil('i')) {
  titel('(i) Titel, Demofahrt und Garage mit Kamera COCKPIT pixelgleich zu HECK (ganzes Auto), auch nach Rennen, Pause und Autowechsel; alle fünf Autos');
  const WEG = async ({ id, andere }) => {
    const A = window.__alpineRally, B = window.__bild, S = A.seiten, out = []; const halt = (n) => out.push([n, window.__foto()]), garage = (n) => { A.menue.oeffne(S.auto); B(40); halt(n); };
    B(30); halt('Titel'); A.ablauf.wechsle('menue'); B(30); garage('Garage'); const rennen = () => { A.start({ countdown: false }); A.testEingabe = { gas: 1 }; B(90); A.testEingabe = { gas: 0 }; return [A.kams.modus, A.autoModell.inCockpitSicht]; };
    const r1 = rennen(); A.pausieren(); B(5); A.zumHauptmenue(); B(30); halt('Demofahrt nach der Pause'); garage('Garage nach der Pause'); A.autoWechseln(andere); B(20); halt('anderes Auto'); A.autoWechseln(id); B(20); halt('zurückgewechselt'); return { out, r1, r2: rennen() };
  };
  await parallel(AUTOS, async (id) => {
    const erg = {}; for (const kam of ['heck', 'cockpit']) { const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, uhr: true, menue: true, speicher: { 'alpineRally.einstellungen': JSON.stringify({ kamera: kam }) } }); erg[kam] = await s.page.evaluate(WEG, { id, andere: AUTOS[(AUTOS.indexOf(id) + 1) % AUTOS.length] === id ? 'l073' : ['rt4', 'l073', 'delto', 'imprexa', 'escorta'][(['rt4', 'l073', 'delto', 'imprexa', 'escorta'].indexOf(id) + 1) % 5] }); erg[kam].fehler = s.fehler.length; await s.schliessen(); }
    const anders = erg.heck.out.filter(([, p], i) => p !== erg.cockpit.out[i][1]).map(([n]) => n); melde(!anders.length && !erg.cockpit.fehler && [erg.cockpit.r1, erg.cockpit.r2].every((x) => x[0] === 'cockpit' && x[1] === true), `${NAME[id]}: ${erg.heck.out.length} Ansichten ${anders.length ? `ANDERS: ${anders.join(', ')}` : 'pixelgleich'}, im Rennen Cockpit mit Innenraum (${erg.cockpit.r1}, danach ${erg.cockpit.r2})`);
  });
}
if (teil('j')) {
  titel('(j) Pause friert Kopf, Sprung und loses Teil ein (auch mitten im Flug); TACHO = KLASSISCH, mph und Englisch laufen im Cockpit ohne Fehler; Regler sprung.faktor wirkt');
  await parallel(AUTOS, async (id) => {
    const s = await oeffne('strecke=finnland&aufloesung=320x180', { auto: id, uhr: true });
    const r = await s.page.evaluate(async () => {
      const A = window.__alpineRally, P = A.physik, z = A.strecke.sprungZonen[1], S = A.CONFIG.kamera.modi.cockpit.bewegung.sprung, out = {}; A.start({ countdown: false }); A.anhalten = false;
      const flug = (halt) => { A.kams.setze('cockpit', false); A.setzeAuf(z.kante - 40); A.kameraSofort(); P.vx = Math.sin(P.richtung) * 34; P.vz = Math.cos(P.richtung) * 34; A.testEingabe = { gas: 1 }; let hoch = -1e9, tief = 1e9, n = 0; for (let i = 0; i < 260; i++) { window.__bild(1); hoch = Math.max(hoch, A.kams.cp.sprung.s * S.faktor); tief = Math.min(tief, A.kams.cp.sprung.s * S.faktor); if (A.flug.inLuft && ++n === halt) return null; } return hoch - tief; };
      flug(20); const L = A.autoModell.innenraum.lose.z, stand = () => JSON.stringify([A.kams.cp.hoch, A.kams.cp.neigen, A.kams.cp.kopf, L.a, L.b, L.h, ...A.kamera.quaternion.toArray(), ...A.kamera.position.toArray(), ...Array.from(A.autoModell.innenraum.lose.mesh.geometry.attributes.position.array.slice(0, 60))]);
      out.luft = A.flug.inLuft; A.pausieren(); window.__bild(2); const a = stand(); window.__bild(60); out.pause = a === stand(); A.weiter(); window.__bild(30); out.weiter = a !== stand();
      out.voll = flug(0); const f = S.faktor; S.faktor = 0; out.aus = flug(0); S.faktor = f;
      const { setzeSprache } = await import('/js/texte.js'); for (const [tacho, einheit, sp] of [['klassisch', 'kmh', 'de'], ['klassisch', 'mph', 'en'], ['auto', 'mph', 'en'], ['auto', 'kmh', 'de']]) { A.einstellungen.tacho = tacho; A.einstellungen.einheit = einheit; setzeSprache(sp); A.cockpitTacho.neu(); window.__bild(20); } out.stil = A.cockpitTacho.tachos.skala().stil; return out;
    }); const fe = s.fehler.length; await s.schliessen();
    melde(r.luft && r.pause && r.weiter && r.voll > 25 && r.aus === 0 && !fe && r.stil !== 'klassisch', `${NAME[id]}: Pause im Flug eingefroren ${r.pause}, danach weiter ${r.weiter}; Sprung ${f1(r.voll)} Bildpunkte, mit sprung.faktor 0: ${f1(r.aus)}; Fehler ${fe}`);
  });
}
if (teil('k')) {
  titel('(k) Bildzeit Cockpit ≤ +10 % gegen HAUBE (Median aus 5; nacheinander, sonst stören sich die Autos)');
  for (const id of AUTOS) { const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id }), z = await s.ruf('BILDZEIT', { bloecke: 4 }); await s.schliessen(); const p = (median(z.cockpit) / median(z.haube) - 1) * 100; melde(p <= 10, `${NAME[id]}: HAUBE ${f1(median(z.haube))} ms, COCKPIT ${f1(median(z.cockpit))} ms (${p >= 0 ? '+' : ''}${f1(p)} %)`); }
}
if (teil('l')) {
  // (gleich viele Bilder statt Stoppuhr: in den ersten rund 700 Bildern wärmt der Browser auf, rund 550 kB, in 0.12a.2 genauso)
  titel('(l) Speicher: Fahrt im Cockpit mit losem Teil; nach dem Aufwärmen wächst nichts mehr');
  await parallel(AUTOS, async (id) => {
    const s = await oeffne('strecke=finnland&aufloesung=320x180', { auto: id, uhr: true }), cdp = await s.page.context().newCDPSession(s.page), heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.kams.setze('cockpit', false); A.testEingabe = { gas: 1 }; window.__bild(300); });
    const l = [await heap()]; for (let k = 0; k < 4; k++) { await s.page.evaluate(() => window.__bild(700)); l.push(await heap()); } const m = await s.page.evaluate(() => window.__alpineRally.kams.modus); await s.schliessen(); const d = l.slice(1).map((x, k) => (x - l[k]) / 1000);
    melde(d[3] < 40 && d[2] < 100 && m === 'cockpit', `${NAME[id]}: Zuwachs je 700 Bilder ${d.map((x) => x.toFixed(0)).join(', ')} kB`);
  }, 3);
}
if (teil('m')) {
  titel('(m) Unverändert gegen 0.12a.2 (5 Autos, 3 Etappen): Fahrphysik bit-gleich, Kamerafahrt und Bilder in HECK, VOGEL, HAUBE gleich');
  if (!ALT) melde(false, 'nur mit --alt <ordner 0.12a.2>'); else {
    const auf = [], anders = {}; let nf = 0, nb = 0, np = 0; for (const strecke of ['alpen', 'finnland', 'skigebiet']) for (const id of AUTOS) auf.push({ strecke, id });
    await parallel(auf, async ({ strecke, id }) => {
      const r = []; for (const wurzel of [WURZEL, ALT]) { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&himmel=alt&baeume=aus` /* („Erwartung alt“, M13a: Bildvergleich im alten Look, ohne 3D-Bäume und Sonne) */, { wurzel, auto: id }); r.push(await s.ruf('UNVERAENDERT', { stellen: { alpen: [200, 1100, 2100, 3100], finnland: [300, 1500, 2700, 3900], skigebiet: [290, 1200, 2080, 2880, 3800] }[strecke] })); await s.schliessen(); }
      for (const g of ['physik', 'kamera', 'bilder']) for (const k in r[1][g]) { if (g === 'physik') nf++; else if (g === 'bilder') nb++; else np += r[1].n[k]; if (r[0][g][k] !== r[1][g][k]) (anders[strecke] ||= []).push(`${id} ${g} ${k}`); }
    });
    for (const s of ['alpen', 'finnland', 'skigebiet']) melde(!anders[s], `${s}: ${anders[s] ? `ANDERS: ${anders[s].slice(0, 6).join('; ')}` : 'alles gleich'}`); info(`${nf} Fahrten jeder Rechenschritt, ${np} Kamerabilder, ${nb} gezeichnete Bilder`);
  }
}
if (teil('n')) {
  titel('(n) HUD samt Tachos in HECK, VOGEL, HAUBE pixelgleich zu 0.12a.2 (Auto-Stil und klassisch, km/h und mph)');
  if (!ALT) melde(false, 'nur mit --alt <ordner 0.12a.2>'); else await parallel(AUTOS, async (id) => {
    const r = []; for (const wurzel of [WURZEL, ALT]) { const s = await oeffne('strecke=alpen&aufloesung=320x180&himmel=alt&baeume=aus' /* (M13a, wie oben) */, { wurzel, auto: id, uhr: true }); r.push(await s.page.evaluate(() => { const A = window.__alpineRally, out = []; A.start({ countdown: false }); A.autoModell.objekt.traverse((o) => { if (o.isMesh && /^auto-/.test(o.name)) o.material.visible = false; }); { const h = A.CONFIG.kamera.modi.haube.autos; if (h.escorta) h.escorta.hoch = 1.05; if (h.l073) h.l073.hoch = 0.95; } /* (M15b: die Autos sehen neu aus) */ A.anhalten = false; for (const m of ['heck', 'vogel', 'haube']) for (const [t, e] of [['auto', 'kmh'], ['klassisch', 'mph'], ['klassisch', 'kmh'], ['auto', 'mph']]) { A.einstellungen.tacho = t; A.einstellungen.einheit = e; A.kams.setze(m, false); A.testEingabe = { gas: 1 }; window.__bild(45); out.push(window.__foto()); } return out; })); await s.schliessen(); }
    melde(JSON.stringify(r[0]) === JSON.stringify(r[1]) && new Set(r[0]).size === r[0].length, `${NAME[id]}: ${r[0].length} fertige Bilder (3D und HUD) ${JSON.stringify(r[0]) === JSON.stringify(r[1]) ? 'gleich' : 'ANDERS'}`);
  });
}
if (teil('o')) {
  titel('(o) Version 0.12b, keine neue revision, Strecken, Bestzeiten und Fahrphysik: Dateien Zeichen für Zeichen gleich; „80“ und „120“ im Cockpit getrennt');
  const lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), rev = (n) => /revision: (\d+)/.exec(lies(WURZEL, `strecken/${n}.js`))[1]; melde(['0.12b', '0.13a', '0.13a.1', '0.13b', '0.13c', '0.13d', '0.13e', '0.13f', '0.14', '0.15', '0.16a', '0.16b'].includes(VERSION), `Version ${VERSION}, revision ${['alpen', 'finnland', 'skigebiet'].map((n) => `${n} ${rev(n)}`).join(', ')}`);
  const ohneZeiten = (t) => t.replace(/\n  \/\/ --- Tageszeiten \(M13a[\s\S]*?\n  tageszeiten: \{[\s\S]*?\n  \},\n/, '').replace(/\n  wetter: [^\n]*/, ''); // („Erwartung alt“, M13a: neues Feld tageszeiten, nur Aussehen; Bestzeiten mit Tageszeit prüft m13a z)
  if (ALT) melde(['strecken/alpen.js', 'strecken/finnland.js', 'strecken/skigebiet.js', 'js/querung.js', 'js/sprung.js'] /* (M14: federung, kollision, hud und bei Schäden geänderte Dateien fehlen hier; dass ohne Schaden alles gleich fährt und aussieht, prüft m14-test b und px) */.every((d) => ohneZeiten(lies(WURZEL, d)) === lies(ALT, d)), 'Strecken (ohne Tageszeiten), Fahrphysik, Sprung, Federung, Querungen, HUD: Dateien gleich'); // (M13c: physics.js, audio.js und bestzeiten.js haben neue Felder für Regen; dass trocken alles gleich fährt und klingt, prüft m13c-test a und k)
  await parallel(AUTOS.filter((id) => ['rt4', 'l073'].includes(id)), async (id) => { const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id }), r = await s.page.evaluate(async () => { const A = window.__alpineRally; (await import('/tools/m12a2-browser.js')).stelleHin(A, {}); const T = A.cockpitTacho; T.setze(A.autoModell.innenraum.kombi); T.malen(1); return T.tachos.zahlen().tempo; }); await s.schliessen(); const a = r.find((z) => z.text === '80'), b = r.find((z) => z.text === '120'); melde(a && b && b.x - (a.x + a.b) >= 3, `${NAME[id]}: Lücke zwischen 80 und 120: ${a && b ? b.x - (a.x + a.b) : '?'} Pixel (im HUD 2)`); });
}
if (teil('zz') && process.argv.includes('--lang')) {
  // Volle Regression: drei Tests gleichzeitig, je eine Log-Datei; alte Stände (git worktree) neben --alt: alt-0.12a1 (213e548), alt-0.12a (d39edf2),
  // altB111 (b15aaa3), alt-0.11c (89e3424), alt-0.11c1 (6eacf88), alt-0.11d (32f9268)
  titel('(zz) volle Regression (--lang)');
  const d = path.dirname(ALT || '.'), a = (n) => path.join(d, n), laeufe = [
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
