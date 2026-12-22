// Meilenstein 12b prüfen:  node tools/m12b-test.mjs [--alt <ordner 0.12a.2>] [--nur a,b,...] [--autos rt4,delto] [--lang]
// (0.12a.2: git worktree add <ordner> 1b74cf9). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
//   Teil A – Fliegen: (a) Verlauf je Sprung 0.12a.2 gegen neu, wilder als jede Kurve, am Boden unverändert, (b) Lochprobe und (c) Uhren bei
//       voller Auslenkung am Boden und im Sprung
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
  const auf = AUTOS.flatMap((id) => FORMATE.map(([name, o]) => ({ id, name, o })));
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
//#WEITER
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
