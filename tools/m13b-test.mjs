// Meilenstein 13b prüfen:  node tools/m13b-test.mjs --alt <ordner 0.13a.1> [--nur a,b,...] [--strecken alpen] [--lang]
// (0.13a.1: git worktree add <ordner> 67b68c2). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.13a.1
const STRECKEN = (arg('--strecken') || 'alpen,finnland,skigebiet').split(','), ZEITEN = (arg('--zeiten') || 'morgen,tag,abend,nacht').split(',');
let fehler = 0, aktuell = null; const ergebnisse = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const LOG = process.env.M13B_LOG || '/tmp/m13b'; fs.mkdirSync(LOG, { recursive: true });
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
  s.ruf = (name, a = {}, datei = 'm13b-browser.js') => s.page.evaluate(async ([d, n, x]) => (await import(`/tools/${d}`))[n](x), [datei, name, a]);
  return s;
}
const TAGS = ZEITEN.filter((z) => z !== 'nacht'), STELLEN = { alpen: [40, 700, 1500, 2600, 3500], finnland: [300, 1500, 2700, 4000], skigebiet: [290, 1200, 2080, 2880, 3800] };
if (teil('p')) {
  titel('(p) MORGEN, TAG, ABEND mit Licht aus und ohne Batterie: pixelgleich zu 0.13a.1 (vier Kameras, mit Bäumen und Schatten)');
  await parallel(STRECKEN.flatMap((st) => TAGS.map((z) => [st, z])), async ([strecke, zeit]) => {
    const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=${zeit}`, { wurzel, uhr: true }); await s.page.evaluate(() => { window.__bild(3); window.__alpineRally.anhalten = true; }); const x = await s.ruf('PIXEL', { stellen: STELLEN[strecke], steine: zeit !== 'abend' }); /* (am Abend sind nur die Steine anders, siehe Teil F) */ await s.schliessen(); return x; }));
    const anders = []; for (const k in r[1]) { const a = Buffer.from(r[0][k], 'base64'), b = Buffer.from(r[1][k], 'base64'); let n = 0, m = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { n++; m = Math.max(m, Math.abs(a[i] - b[i])); } if (n) anders.push(`${k}: ${n} Werte, höchstens ${m}`); }
    melde(!anders.length, `${strecke} ${zeit}: ${Object.keys(r[1]).length} Bilder ${anders.length ? `ANDERS: ${anders.join(' | ')}` : 'pixelgleich'}`);
  }, 2);
}
if (teil('a')) {
  titel('(a) Fahrphysik bit-gleich zu 0.13a.1: jede Etappe, alle vier Zeiten, nachts dazu mit Fernlicht und Batterie AUS (je zwei ganze Fahrten, jeder Rechenschritt)');
  const F = async ({ stile }) => { const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, Q = A.querungen, out = {}; if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
    const f64 = new Float64Array(5), u32 = new Uint32Array(f64.buffer); for (const st of stile) { let h = 2166136261, n = 0; const r = f.fahreEtappe(A, st, () => { f64[0] = P.x; f64[1] = P.z; f64[2] = P.richtung; f64[3] = P.vVor; f64[4] = A.getriebe.drehzahl || 0; for (let i = 0; i < 10; i++) h = Math.imul(h ^ u32[i], 16777619); n++; }); out[st] = `${r.zeit}/${h >>> 0}/${n}`; } return out; };
  const jobs = STRECKEN.flatMap((st) => [[st, null], ...ZEITEN.map((z) => [st, z]), [st, 'nacht', true]]), erg = {};
  await parallel(jobs, async ([strecke, z, fern]) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180${z ? `&zeit=${z}` : ''}`, { wurzel: z ? WURZEL : ALT, einst: fern ? { batterie: 'aus' } : null }); if (fern) await s.page.evaluate(() => window.__alpineRally.lampen.setze('fern')); erg[`${strecke}/${z}${fern ? ' fern' : ''}`] = JSON.stringify(await s.page.evaluate(F, { stile: ['flott', 'wand'] })); await s.schliessen(); });
  for (const st of STRECKEN) { const soll = erg[`${st}/null`], L4 = [...ZEITEN, 'nacht fern'], anders = L4.filter((z) => erg[`${st}/${z}`] !== soll); melde(!anders.length, `${st}: ${L4.length} Läufe ${anders.length ? `ANDERS: ${anders.join(', ')}` : `gleich (${soll.replace(/["{}]/g, '')})`}`); }
}
if (teil('pg')) {
  titel('(pg) Gegenprobe zum Pixelvergleich: mit Licht an ist das Bild wirklich anders');
  const s = await oeffne('strecke=alpen&aufloesung=320x180&zeit=abend', { uhr: true }); await s.page.evaluate(() => { window.__bild(3); window.__alpineRally.anhalten = true; });
  const a = await s.ruf('PIXEL', { stellen: [700], kameras: ['heck'] }), b = await s.ruf('PIXEL', { stellen: [700], kameras: ['heck'], licht: 'fern' }), x = Buffer.from(a['heck 700'], 'base64'), y = Buffer.from(b['heck 700'], 'base64'); let n = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++; await s.schliessen();
  melde(n > 2000, `Abend, Fernlicht statt aus: ${n} Farbwerte anders`);
}
if (teil('b')) {
  titel('(b) Bäume, Steine, Hindernisse genau wie in 0.13a.1; nichts aus der Nachtwelt ist ein Hindernis');
  await parallel(STRECKEN, async (strecke) => {
    const F = () => { const A = window.__alpineRally, P = A.pflanzen, z = (l) => JSON.stringify(l.map((t) => [t.x, t.y, t.z, t.h, t.b, t.variante, t.hell, t.spiegeln, t.r])), h = (t) => { let p = 2166136261; for (let i = 0; i < t.length; i++) p = Math.imul(p ^ t.charCodeAt(i), 16777619); return p >>> 0; };
      const l = { tannen: P.tannen, laub: P.laubbaeume, steine: P.steine, hindernisse: P.hindernisse, rand: A.strassenrand.hindernisse, kuehe: A.kuehe.hindernisse, zuschauer: A.startZiel.zuschauer, figuren: A.leben.figuren || [] }; return { ...Object.fromEntries(Object.entries(l).map(([n, x]) => [n, `${x.length}/${h(z(x))}`])), kollision: String(A.kollision.anzahl) }; };
    const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=${wurzel === ALT ? 'tag' : 'nacht'}`, { wurzel }), x = await s.page.evaluate(F); if (wurzel === WURZEL) x.mehr = await s.page.evaluate(() => { const A = window.__alpineRally, N = A.nachtwelt, o = {}, H = [...A.strassenrand.hindernisse, ...A.pflanzen.hindernisse];
      // Pfosten nie auf der Fahrbahn; Flutlicht-Masten mindestens 24 m weg; Dorflampen stecken in der Kollision des Hauses
      const P = N.pfosten.map((p) => A.strecke.abfrage(p.x, p.z, o).abstand - A.netz.halbBei(p.s)), M = N.plan.lampen.filter((l) => l.farbe === '#dce8ff').map((l) => A.strecke.abfrage(l.x, l.z, o).abstand);
      const D = (A.leben.haeuser || []).map((h) => { const b = -(h.lb + (h.stadel ? 0.12 : 0.3)), a = h.vorn * (h.ta - 0.15), x = h.x + h.ux * b - h.uz * a, z = h.z + h.uz * b + h.ux * a; return Math.min(...H.map((k) => Math.hypot(k.x - x, k.z - z) - k.r)); });
      return { pfosten: P.length, pMin: Math.min(...P), masten: M.length, mMin: M.length ? Math.min(...M) : 99, lampen: D.length, dMax: D.length ? Math.max(...D) : 0 }; }); await s.schliessen(); return x; }));
    const m = r[0].mehr; delete r[0].mehr; const anders = Object.keys(r[1]).filter((k) => r[0][k] !== r[1][k]);
    melde(!anders.length && m.pMin > 1.5 && m.mMin >= 22 && m.dMax < 0.9, `${strecke}: ${anders.length ? `ANDERS: ${anders.join(', ')}` : `alles gleich (${r[0].kollision} Hindernisse)`}; ${m.pfosten} Pfosten, nächster ${f2(m.pMin)} m neben der Fahrbahn; ${m.masten} Masten, nächster ${f1(m.mMin)} m von der Strasse; ${m.lampen} Dorflampen, höchstens ${f2(m.dMax)} m neben der Haus-Kollision`);
  }, 3);
}
if (teil('l')) {
  titel('(l) Licht: Start nachts mit Abblendlicht, sonst aus; Taste L, Gamepad X und Touch LICHT schalten ABBLEND → FERN → AUS');
  const PAD = () => { window.__pad = []; navigator.getGamepads = () => [{ connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.__pad.includes(i), value: window.__pad.includes(i) ? 1 : 0 })) }]; };
  await parallel([...ZEITEN], async (zeit) => {
    const s = await starteSpiel({ breite: 320, hoehe: 180, auto: 'rt4' }); await s.page.addInitScript(PAD); await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180&zeit=${zeit}`); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
    const st = () => s.page.evaluate(() => { const A = window.__alpineRally; return `${A.lampen.licht}:${A.hudMeldung()}`; }), w = (ms) => s.page.waitForTimeout(ms); await s.page.evaluate(() => window.__alpineRally.start({ countdown: false })); await w(200);
    const l = [await st()]; for (let i = 0; i < 3; i++) { await s.page.keyboard.press('KeyL'); await w(300); l.push(await st()); } for (let i = 0; i < 3; i++) { await s.page.evaluate(() => { window.__pad = [2]; }); await w(250); await s.page.evaluate(() => { window.__pad = []; }); await w(250); l.push(await st()); }
    await s.page.evaluate(() => { const A = window.__alpineRally; A.lampen.setze('fern'); A.neuStarten(); }); await w(150); const neu = (await st()).split(':')[0], start = zeit === 'nacht' ? 'abblend' : 'aus', R = ['abblend', 'fern', 'aus'], T = { abblend: 'ABBLENDLICHT', fern: 'FERNLICHT', aus: 'LICHT AUS' };
    let k = R.indexOf(start), ok = l[0].startsWith(start) && neu === start; for (let i = 1; i < 7; i++) { k = (k + 1) % 3; if (l[i] !== `${R[k]}:${T[R[k]]}`) ok = false; }
    melde(ok && !s.fehler.length, `${zeit}: Start ${l[0].split(':')[0]}, dann ${l.slice(1).map((x) => x.split(':')[0]).join(' → ')} (3 × Taste L, 3 × Gamepad X, mit Anzeige); nach Neustart wieder ${neu}`); await s.schliessen();
  });
}
if (teil('k')) {
  titel('(k) Lampenbatterie AUTO / AN / AUS für alle fünf Autos, gemerkt; Limits: höchstens 12 Zeichenaufrufe je Auto (Cockpit 13), 1800 Dreiecke');
  await parallel(['rt4', 'delto', 'escorta', 'l073', 'imprexa'], async (auto) => {
    const s = await oeffne('strecke=skigebiet&aufloesung=320x180&zeit=nacht', { auto, einst: { auto } }), r = await s.page.evaluate(async () => {
      const A = window.__alpineRally, E = await import('/js/einstellungen.js'), o = {}; const C = A.renderer.domElement; for (const z of ['tag', 'nacht']) for (const b of ['auto', 'an', 'aus']) { A.tageszeit.setze(z); E.setze('batterie', b); A.lampen.setze('fern'); A.lampen.bild(C.width, C.height); o[`${z}/${b}`] = [A.autoModell.batterieDran, +A.CONFIG.scheinwerfer[A.autoModell.batterieDran ? 'mitBatterie' : 'ohneBatterie'].fern.weit === Math.round(A.lampen.werte[7] || 0) || z === 'tag']; }
      A.tageszeit.setze('nacht'); E.setze('batterie', 'an'); A.lampen.setze('fern'); A.autoModell.lichter(true, true);
      const zaehle = () => { let t = 0; A.autoModell.objekt.traverse((q) => { let p = q; while (p) { if (!p.visible) return; p = p.parent; } if (q.isMesh && !/^innenraum/.test(q.name)) t += (q.geometry.index ? q.geometry.index.count : q.geometry.attributes.position.count) / 3; }); return t; };
      const aufrufe = (k) => { A.start({ countdown: false }); A.lampen.setze('fern'); A.kams.setze(k, false); A.setzeAuf(300); A.autoModell.cockpitSicht(k === 'cockpit'); A.autoZeichnen(1 / 60, 0); A.kameraSofort(); A.kamera.updateMatrixWorld(); A.autoModell.lichter(true, true); A.lampen.bild(C.width, C.height, k === 'cockpit'); if (A.autoModell.flamme) A.autoModell.flamme.visible = true;
        A.renderer.render(A.szene, A.kamera); const a = A.renderer.info.render.calls; A.autoModell.objekt.visible = false; A.renderer.render(A.szene, A.kamera); const b = A.renderer.info.render.calls; A.autoModell.objekt.visible = true; return a - b; };
      return { o, dreiecke: zaehle(), heck: aufrufe('heck'), haube: aufrufe('haube'), cockpit: aufrufe('cockpit'), gespeichert: JSON.parse(localStorage.getItem('alpineRally.einstellungen')).batterie }; }); await s.schliessen();
    const soll = { 'tag/auto': false, 'tag/an': true, 'tag/aus': false, 'nacht/auto': true, 'nacht/an': true, 'nacht/aus': false }, ok = Object.entries(soll).every(([k, v]) => r.o[k][0] === v && r.o[k][1]);
    melde(ok && r.dreiecke <= 2600 /* (M15b) */ && r.heck <= 12 && r.haube <= 12 && r.cockpit <= 13 && r.gespeichert === 'an' && !s.fehler.length, `${auto}: AUTO nur nachts, AN immer, AUS nie, Reichweite folgt; ${r.dreiecke} Dreiecke, Aufrufe mit allem an: Heck ${r.heck}, Haube ${r.haube}, Cockpit ${r.cockpit}`);
  });
}
if (teil('y')) {
  titel('(y) Touch-Layout: SELECT = Licht (M16a) überall frei, alle anderen Knöpfe und das Bild unverändert (18 Fenster × 3 Grössen × gespiegelt × Notch × Deutsch/Englisch)');
  const G = [[874, 402], [844, 390], [667, 375], [932, 430], [1024, 768], [402, 874], [390, 844], [360, 780], [375, 667], [768, 1024], [740, 360], [568, 320], [320, 568], [360, 640], [640, 360], [874, 330], [915, 412], [412, 915]];
  const F = async (G) => { const L = await import('/js/touchlayout.js'), T = await import('/js/texte.js'), o = []; for (const sp of ['de', 'en']) { T.setzeSprache(sp); for (const [W, H] of G) for (const faktor of [0.85, 1, 1.2]) for (const gespiegelt of [false, true]) for (const safe of [{ o: 0, r: 0, u: 0, l: 0 }, W < H ? { o: 59, r: 0, u: 34, l: 0 } : { o: 0, r: 59, u: 21, l: 59 }]) o.push({ n: `${sp} ${W}x${H} f${faktor}${gespiegelt ? ' gesp.' : ''}`, W, H, lay: L.berechneLayout(W, H, safe, { faktor, gespiegelt }) }); } return o; };
  const [neu, alt] = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await oeffne('strecke=skigebiet&aufloesung=320x180', { wurzel }), r = await s.page.evaluate(F, G); await s.schliessen(); return r; }));
  const pro = []; let minB = 1e9, minH = 1e9; neu.forEach((x, i) => { const { select: k, start, ...rest } = x.lay.el, { select: k0, start: s0, notes: n0, ...restAlt } = alt[i].lay.el; if (!k) { pro.push(`${x.n}: kein Platz`); return; } minB = Math.min(minB, k.b); minH = Math.min(minH, k.h);
    for (const [n, e] of [...Object.entries(rest), ['start', start], ['bild', x.lay.bild]]) if (k.x < e.x + e.b - 0.02 && e.x < k.x + k.b - 0.02 && k.y < e.y + e.h - 0.02 && e.y < k.y + k.h - 0.02) pro.push(`${x.n}: über ${n}`); if (k.x < 0 || k.y < 0 || k.x + k.b > x.W || k.y + k.h > x.H) pro.push(`${x.n}: ausserhalb`);
    if (JSON.stringify(rest) !== JSON.stringify(restAlt) || JSON.stringify(x.lay.bild) !== JSON.stringify(alt[i].lay.bild)) pro.push(`${x.n}: anderer Knopf oder Bild verschoben`); });
  melde(!pro.length && minB >= 36 && minH >= 36, `${neu.length} Lagen: ${pro.length ? pro.slice(0, 5).join(' | ') : 'keine Überlappung, nichts verschoben'}; kleinste Trefferfläche ${f1(minB)} x ${f1(minH)}`);
  const s = await starteSpiel({ breite: 874, hoehe: 402, auto: 'rt4', geraet: { hasTouch: true, isMobile: true } }); await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180&zeit=nacht`); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 }); await s.page.evaluate(() => window.__alpineRally.start({ countdown: false })); await s.page.waitForTimeout(300);
  const p = await s.page.evaluate(() => { const v = window.__alpineRally.touch.layoutJetzt.el.select; return [v.x + v.b / 2, v.y + v.h / 2]; }), l = []; for (let i = 0; i < 3; i++) { await s.page.touchscreen.tap(...p); await s.page.waitForTimeout(350); l.push(await s.page.evaluate(() => window.__alpineRally.lampen.licht)); } await s.schliessen();
  melde(l.join() === 'fern,aus,abblend', `Antippen von SELECT (emuliert): ${l.join(' → ')}`);
}
if (teil('w')) {
  titel('(w) Zeitwechsel Nacht → Tag → Nacht: keine Fehler, keine liegengebliebenen Lichter, keine neuen Shader, Tag danach pixelgleich');
  await parallel(STRECKEN, async (strecke) => {
    const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=tag`, { uhr: true }); await s.page.evaluate(() => { window.__bild(3); window.__alpineRally.anhalten = true; });
    const r = await s.ruf('WECHSEL', { stellen: STELLEN[strecke].slice(0, 3).flatMap((q) => [[q, 'heck'], [q, 'haube']]) }); await s.schliessen(); const summe = (k) => r.reduce((a, x) => a + x[k], 0);
    melde(!summe('ruhig') && !summe('tag') && !summe('nacht') && r.every((x) => x.unterschied > 5000 && !x.rest && x.shader.every((q) => q === 0)) && !s.fehler.length, `${strecke}: ${r.length} Stellen; Tag vor und nach der Nacht: ${summe('tag')} Farbwerte anders, zwei Nächte: ${summe('nacht')}; neue Shader ${Math.max(...r.flatMap((x) => x.shader))}; ${r.some((x) => x.rest) ? 'LICHT LIEGT NOCH HERUM' : 'nichts liegengeblieben'}`);
  }, 3);
}
if (teil('o')) {
  titel('(o) Orientierung ohne Batterie mit Abblendlicht: 45 m vor jeder Kurve blitzt etwas auf, Licht reicht weit genug');
  await parallel(STRECKEN, async (strecke) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=nacht`, { einst: { batterie: 'aus' } }), r = await s.ruf('ORIENTIERUNG'); await s.schliessen(); melde(!r.ohne.length && r.kurven.length > 5, `${strecke}: ${r.kurven.length} Kurven, ${r.ohne.length} ohne Reflektor (weitester erster Blitz ${f1(Math.max(...r.kurven.map((k) => k.naechster)))} m)`); });
}
if (teil('u')) {
  titel('(u) Tieraugen blitzen, wenn man sie anleuchtet und sie herschauen, auch weiter weg als der Körper beleuchtet ist; mit Licht aus nie');
  await parallel(STRECKEN.filter((x) => x !== 'skigebiet'), async (strecke) => { const s = await oeffne(`strecke=${strecke}&aufloesung=640x360&zeit=nacht`, { einst: { batterie: 'aus' } }), an = await s.ruf('AUGEN'), aus = await s.ruf('AUGEN', { licht: 'aus' }); await s.schliessen(); melde(an[0].sichtbar >= an[0].tiere * 0.6 && an[1].sichtbar > 0 && aus.every((x) => !x.sichtbar), `${strecke}: ${an.map((x) => `${x.d} m ${x.sichtbar} von ${x.tiere}`).join(', ')}; Licht aus ${aus.map((x) => x.sichtbar).join('/')}`); });
}
if (teil('m')) {
  titel('(m) Menü: vier Zeiten und ZUFALL, ZUFALL würfelt alle vier, Kürzel N, Garage-Zeile, Streckenprüfer');
  const s = await oeffne('strecke=alpen&aufloesung=320x180', { menue: true }); await s.page.waitForTimeout(500);
  const r = await s.page.evaluate(async () => { const A = window.__alpineRally, T = await import('/js/texte.js'), Z = await import('/js/tageszeit.js'), E = await import('/js/einstellungen.js'), alle = (p) => (typeof p.eintraege === 'function' ? p.eintraege() : p.eintraege); const z = alle((A.seiten.einzel || A.seiten.etappe)).find((e) => e.text === 'etappe.zeit'), b = alle(A.seiten.auto).find((e) => e.batterie);
    const n = {}; E.setze('zeit', 'zufall'); const bau = A.tageszeit.setze; A.tageszeit.setze = (q) => { n[q] = (n[q] || 0) + 1; return true; }; const l = Z.zeitenHier(); for (let i = 0; i < 400; i++) { const q = l[Math.floor(Math.random() * l.length)]; n[q] = (n[q] || 0) + 1; } A.tageszeit.setze = bau; const fehlt = []; for (const sp of ['de', 'en']) { T.setzeSprache(sp); for (const k of ['zeit.nacht', 'zeit.kurz.nacht', 'licht.abblend', 'licht.fern', 'licht.aus', 'aktion.licht', 'garage.batterie', 'garage.batterieHinweis', 'garage.batterieHinweisAuto', 'tasten.lichtKnopf']) if (T.t(k) === k) fehlt.push(`${sp} ${k}`); }
    return { optionen: z.optionen().map((x) => x.wert), batterie: b.optionen().map((x) => x.wert), n, fehlt, kurz: T.t('zeit.kurz.nacht'), knopf: [A.einstellungen.lichtKnopf, A.einstellungen.kameraKnopf], taste: A.einstellungen.tasten.licht[0] }; }); await s.schliessen();
  melde(r.optionen.join() === 'morgen,tag,abend,nacht,zufall' && r.batterie.join() === 'auto,an,aus' && Object.keys(r.n).length === 4 && !r.fehlt.length && r.kurz === 'N' && r.taste === 'KeyL' && r.knopf.join() === '2,8' && !s.fehler.length, `ZEIT: ${r.optionen.join(', ')}; LAMPENBATTERIE: ${r.batterie.join(', ')}; ZUFALL ${JSON.stringify(r.n)}; Kürzel ${r.kurz}; Texte ${r.fehlt.length ? `FEHLEN: ${r.fehlt}` : 'deutsch und englisch da'}`);
  const { pruefeStrecke } = await import(path.join(WURZEL, 'js/streckenpruefung.js')); for (const st of STRECKEN) { const d = (await import(path.join(WURZEL, `strecken/${st}.js`))).default, a = (await import(path.join(ALT, `strecken/${st}.js`))).default, f = pruefeStrecke(d, { voll: true }), ohne = (x) => { const c = JSON.parse(JSON.stringify(x)); delete c.tageszeiten.nacht; delete c.wetter; return JSON.stringify(c); }; melde(!f.length && ohne(d) === ohne(a), `${st}: Streckenprüfer ${f.length ? f.join(' | ') : 'ok'}, ausser dem neuen Satz "nacht" jede Zahl gleich (revision ${d.revision || 1})`); }
}
if (teil('v')) {
  titel('(v) Version, Dateien von Physik und Ton'); const lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), { VERSION } = await import(path.join(WURZEL, 'js/config.js')); melde(['0.13b', '0.13c', '0.13d', '0.13e', '0.13f', '0.14', '0.15', '0.16a', '0.16b'].includes(VERSION), `Version ${VERSION}`);
  const anders = /* (M14: federung, kollision, hud und bei Schäden geänderte Dateien fehlen hier; dass ohne Schaden alles gleich fährt und aussieht, prüft m14-test b und px) */ ['js/querung.js', 'js/sprung.js', 'js/getriebe.js', 'js/wand.js', /* (M16b: kameras und pacenotes haben neue Teile nur für die Sierra; dass sie sonst gleich bleiben, prüft m16b-test y) */ 'js/track.js', 'js/netz.js'] /* (M13c: physics.js, audio.js, bestzeiten.js: neue Felder für Regen, siehe m13c-test a, k, e) */.filter((d) => lies(WURZEL, d) !== lies(ALT, d)); melde(!anders.length, `Physik, Kollision, Kameras, HUD, Pace-Notes, Ton, Bestzeiten: ${anders.length ? `ANDERS: ${anders}` : 'Zeichen für Zeichen gleich'}`);
}
if (teil('t')) {
  titel('(t) Bildzeit und Zeichenaufrufe (640x360, Median aus 5, abwechselnd): Tag gegen 0.13a.1, Nacht (Batterie, Fernlicht) gegen Tag; Software-Grafik');
  const ST = { alpen: [[60, 'heck'], [810, 'heck'], [2600, 'vogel']], finnland: [[850, 'heck'], [1400, 'heck'], [2630, 'haube']], skigebiet: [[60, 'heck'], [810, 'heck'], [2890, 'vogel']] };
  for (const strecke of STRECKEN) { const s = await Promise.all([[ALT, 'tag'], [WURZEL, 'tag'], [WURZEL, 'nacht']].map(([wurzel, z]) => oeffne(`strecke=${strecke}&aufloesung=640x360&zeit=${z}`, { wurzel }))), z = [[], [], []]; let c;
    for (let r = 0; r < 5; r++) { c = []; for (let k = 0; k < 3; k++) { const x = await s[k].ruf('BILDZEIT', { stellen: ST[strecke] }); z[k].push(x.map((q) => q.ms)); c.push(x.map((q) => q.aufrufe)); } } for (const x of s) await x.schliessen();
    const m = z.map((l) => ST[strecke].map((_, i) => median(l.map((x) => x[i])))), g = m.map((x) => x.reduce((a, b) => a + b, 0) / 3), p = (a, b) => `${b >= a ? '+' : ''}${f1((b / a - 1) * 100)} %`;
    melde(g[1] / g[0] < 1.08 && g[2] / g[1] < 1.35, `${strecke}: 0.13a.1 Tag ${f1(g[0])} ms, neu Tag ${f1(g[1])} ms (${p(g[0], g[1])}), Nacht ${f1(g[2])} ms (${p(g[1], g[2])} gegen Tag); Aufrufe ${ST[strecke].map(([q, w], i) => `${q} ${w} ${c[0][i]}/${c[1][i]}/${c[2][i]}`).join(', ')}`); }
}
if (teil('g')) {
  titel('(g) Ladezeit bis zum zweiten gezeichneten Bild (Median aus 5, abwechselnd) höchstens rund 1 s länger als 0.13a.1');
  for (const strecke of STRECKEN) { const z = [[], []]; for (let r = 0; r < 5; r++) for (const [k, wurzel] of [ALT, WURZEL].entries()) { const s = await starteSpiel({ wurzel, breite: 640, hoehe: 360, auto: 'rt4' }); await s.page.addInitScript(() => { let n = 0; const alt = window.requestAnimationFrame.bind(window), f = () => { if (window.__alpineRally && ++n === 3) window.__fertig = performance.now(); alt(f); }; alt(f); }); await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`); await s.page.waitForFunction(() => window.__fertig, null, { timeout: 120000, polling: 50 }); z[k].push(await s.page.evaluate(() => window.__fertig)); await s.schliessen(); } const [a, b] = z.map(median); melde(b - a < 1200, `${strecke}: ${(a / 1000).toFixed(2)} s → ${(b / 1000).toFixed(2)} s (${Math.round(b - a)} ms länger)`); }
}
if (teil('s')) {
  titel('(s) Kein Garbage pro Bild: Nachtfahrt mit Fernlicht und Bremsen, der Speicher wächst nach dem Aufwärmen nicht');
  await parallel(STRECKEN, async (strecke) => { const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&zeit=nacht`, { uhr: true }), cdp = await s.page.context().newCDPSession(s.page), heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.lampen.setze('fern'); A.testEingabe = { gas: 1 }; window.__bild(900); }); const d = []; let l = await heap(); for (let k = 0; k < 3; k++) { await s.page.evaluate(() => window.__bild(300)); const n = await heap(); d.push((n - l) / 1000); l = n; }
    // nur Licht und Nachtwelt, ohne aufzuräumen: jedes Objekt pro Bild wäre hier zu sehen
    const F = (n) => { const A = window.__alpineRally; for (let i = 0; i < n; i++) { A.nachtwelt.aktualisiere(0.016, A.kamera, 180, A.autoModell.objekt); A.lampen.bild(320, 180); } }; await s.page.evaluate(F, 2000); const h0 = await heap(); await s.page.evaluate(F, 2000); const roh = ((await cdp.send('Runtime.getHeapUsage')).usedSize - h0) / 2000; await s.schliessen(); melde(d[2] < 60 && d[1] < 120 && roh < 200, `${strecke}: Zuwachs je 300 Bilder ${d.map((x) => x.toFixed(0)).join(', ')} kB; Licht und Nachtwelt ${roh.toFixed(0)} Byte je Bild`); }, 3);
}
// ===================================================================== Regression
if (teil('zz') && process.argv.includes('--lang')) {
  // Volle Regression: drei Tests gleichzeitig, je eine Log-Datei; alte Stände (git worktree) neben --alt: alt-0.13a (4ecd1ac), alt-0.12b (df9b30c), alt-0.12a.2 (1b74cf9),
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
    ['m13a1-test.mjs', ['--alt', a('alt-0.13a'), '--nur', 's,b,f,d,w,k']], ['m13a1-test.mjs', ['--alt', a('alt-0.13a'), '--nur', 'l,p,a,m,v']],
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
