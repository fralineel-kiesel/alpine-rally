// Meilenstein 13d prüfen:  node tools/m13d-test.mjs --alt <ordner 0.13c> [--nur a,b,...] [--strecken alpen] [--lang]
// (0.13c: git worktree add <ordner> 16fe4f7). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch und Gamepad nur emuliert.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';
import * as RL from '../js/rally.js';
import { FAHRER, ankerZeit, etappenZeiten } from '../js/gegner.js';
import { CONFIG } from '../js/config.js';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null, STRECKEN = (arg('--strecken') || 'alpen,finnland,skigebiet').split(','), LOG = process.env.M13D_LOG || '/tmp/m13d'; fs.mkdirSync(LOG, { recursive: true });
let fehler = 0, aktuell = null; const ergebnisse = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; aktuell[ok ? 'ok' : 'rot']++; };
const parallel = async (liste, f, n = 3) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < liste.length) await f(liste[i++]); })); };
const mss = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`, R = CONFIG.rally;

// --- Spiel im Browser mit Menü. Das 3D-Bild wird nur gemalt, wenn window.__mal > 0 (schneller), alles andere läuft echt
export async function oeffne(adresse = '', { breite = 640, hoehe = 360, geraet = {}, vor = null, wurzel = WURZEL, warteAuf = 'spiel' } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, auto: '', geraet }), p = s.page;
  await p.addInitScript(() => { let a; window.__mal = 0; Object.defineProperty(window, '__alpineRally', { configurable: true, get: () => a, set(A) { a = A; const r = A.renderer.render.bind(A.renderer); A.renderer.render = (x, y) => { if (window.__mal > 0) r(x, y); }; } }); });
  if (vor) await p.addInitScript(vor);
  s.A = (f, a) => p.evaluate(f, a);
  s.bereit = () => p.waitForFunction(() => window.__alpineRally && window.__alpineRally.ablauf.zustand, null, { timeout: 90000, polling: 50 });
  s.laden = async (x = adresse) => { await p.goto(`${s.url}/index.html?ton=aus${x ? `&${x}` : ''}`); if (warteAuf) await s.bereit(); };
  s.seite = () => s.A(() => { const A = window.__alpineRally; return A.menue.seite && A.ablauf.def.menue ? A.menue.seite.id : A.ablauf.zustand; });
  s.warte = async (id) => { for (let k = 0; k < 600; k++) { try { if (await s.seite() === id) { await p.waitForTimeout(450); return; } } catch { /* lädt gerade neu */ } await p.waitForTimeout(50); } throw new Error(`Seite ${id} kommt nicht (${await s.seite().catch(() => '?')})`); };
  s.taste = async (c) => { await p.keyboard.press(c); await p.waitForTimeout(260); };
  // Eintrag mit diesem Text-Schlüssel anwählen (Tastatur) und bestätigen
  s.waehle = async (text) => { for (let k = 0; k < 15; k++) { const [da, r] = await s.A((x) => { const m = window.__alpineRally.menue, l = typeof m.seite.eintraege === 'function' ? m.seite.eintraege() : m.seite.eintraege; return [(l[m.wahl] || {}).text === x, l.findIndex((e) => e.text === x)]; }, text); if (r < 0) throw new Error(`Eintrag ${text} fehlt auf ${await s.seite()}`); if (da) { await s.taste('Enter'); return; } await p.keyboard.press('ArrowDown'); await p.waitForTimeout(40); } throw new Error(`Eintrag ${text} nicht wählbar`); };
  s.texte = () => s.A(() => { const m = window.__alpineRally.menue, l = typeof m.seite.eintraege === 'function' ? m.seite.eintraege() : m.seite.eintraege; return l.map((e) => (e.inhalt ? e.inhalt() : typeof e.text === 'string' ? `${e.text}${e.wert ? `=${e.wert()}` : ''}${e.gesperrt && e.gesperrt() ? ' (grau)' : ''}` : '')).filter(Boolean); });
  s.stand = (probe = false) => s.A((x) => JSON.parse(x ? sessionStorage.getItem('alpineRally.rallyProbe') : localStorage.getItem('alpineRally.rally')), probe);
  s.insRallyMenue = async () => { await s.warte('titel'); await s.taste('Enter'); await s.warte('haupt'); await s.waehle('menue.rally'); await s.warte('rally'); };
  s.neu = async (laenge = 3, seed = 0.37) => { await s.insRallyMenue(); await s.A(([l, z]) => { const w = window.__alpineRally.menue.seite; Math.random = () => z; const e = w.eintraege().find((x) => x.text === 'rally.laenge'); if (e) e.setzen(l); }, [laenge, seed]); await s.waehle('rally.starten'); };
  // Vorschau -> Etappe -> ohne Fahren ins Ziel (derselbe Weg wie ETAPPE ÜBERSPRINGEN)
  s.start = async () => { if (await s.seite() === 'rallyPlan') await s.waehle('rally.weiter'); await s.warte('rallyVorschau'); await s.waehle('rally.start'); await s.warte('rennen'); };
  s.insZiel = async () => { await s.taste('Escape'); await s.warte('rallyPause'); await s.A(() => window.__alpineRally.rallyF.ueberspringen()); await s.warte('rallyZiel'); };
  return s;
}

// Spiel ohne Menü, die Physik steht still (für die Vergleiche mit 0.13c). uhr = feste Uhr, window.__bild(n) rechnet n Bilder
const HILFEN = fs.readdirSync(path.join(WURZEL, 'tools')).filter((x) => /-browser\.js$/.test(x)), median = (l) => { const a = [...l].sort((x, y) => x - y); return a[a.length >> 1]; };
async function still(adresse, { wurzel = WURZEL, auto = 'rt4', uhr = false } = {}) {
  const s = await starteSpiel({ wurzel, auto });
  if (uhr) await s.page.addInitScript(() => { let jetzt = 0, z = 1; const warte = []; Math.random = () => { z = (z * 16807) % 2147483647; return z / 2147483647; }; performance.now = () => jetzt; window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; }; window.cancelAnimationFrame = () => {}; window.__bild = (n) => { for (let i = 0; i < n; i++) { jetzt += 1000 / 60; for (const f of warte.splice(0)) f(jetzt); } }; });
  for (const d of HILFEN) await s.page.route(`**/tools/${d}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', d), 'utf8') }));
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&${adresse}`); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  await s.page.evaluate((u) => { if (u) window.__bild(3); window.__alpineRally.anhalten = true; if (!u) window.requestAnimationFrame = () => 0; }, uhr);
  s.ruf = (name, a = {}, datei = 'm13b-browser.js') => s.page.evaluate(async ([d, n, x]) => (await import(`/tools/${d}`))[n](x), [datei, name, a]); return s;
}

if (teil('r')) {
  titel('(r) Plan-Regeln, Gegner und Spielstand über viele Startwerte (ohne Browser)');
  const N = 4000, fehl = { drei: 0, sechs: 0, gleich: 0, cps: 0, stand: 0, vorne: 0, hinten: 0 }, wetter = {}, ersteS = {}; let dreher = 0, fahrten = 0;
  for (let i = 0; i < N; i++) { const seed = (i * 2654435761) >>> 0, auto = Object.keys(R.autoZeiten.alpen)[i % 5], stufe = RL.STUFEN[i % 3];
    const a = RL.neueRally({ laenge: 3, stufe, auto, seed }), b = RL.neueRally({ laenge: 6, stufe, auto, seed }), E = a.etappen, S = b.etappen;
    if (new Set(E.map((e) => e.strecke)).size !== 3 || new Set(E.map((e) => e.zeit)).size !== 3 || !RL.gueltig(a) || !RL.gueltig(JSON.parse(JSON.stringify(a)))) fehl.drei++;
    const paar = CONFIG.tageszeit.zeiten && ['alpen', 'finnland', 'skigebiet'].every((s) => { const p = S.filter((e) => e.strecke === s); return p.length === 2 && p[0].zeit !== p[1].zeit && p[0].wetter !== p[1].wetter; });
    if (!paar || S.some((e, k) => k && e.strecke === S[k - 1].strecke) || !RL.gueltig(b)) fehl.sechs++;
    const c = JSON.parse(JSON.stringify(b)); if (JSON.stringify(S.map((_, k) => etappenZeiten(b, k))) !== JSON.stringify(S.map((_, k) => etappenZeiten(c, k))) || JSON.stringify(RL.neueRally({ laenge: 6, stufe, auto, seed }).etappen) !== JSON.stringify(S)) fehl.gleich++;
    E.forEach((e) => { wetter[e.wetter] = (wetter[e.wetter] || 0) + 1; }); ersteS[E[0].strecke] = (ersteS[E[0].strecke] || 0) + 1;
    S.forEach((e, k) => { const G = etappenZeiten(b, k), basis = ankerZeit(e, auto) * R.stufen[stufe] * 100, rein = G.map((g) => g.zeit - g.dreher); fahrten += 7; dreher += G.filter((g) => g.dreher).length;
      if (G.some((g) => g.cps.length !== R.anteile[e.strecke].length || g.cps.some((x, j) => x <= (j ? g.cps[j - 1] : 0)) || g.cps[g.cps.length - 1] >= g.zeit || (g.dreher && (g.dreher < 500 || g.dreher > 1200)))) fehl.cps++;
      if (Math.abs(Math.min(...rein) / basis - 1) > 0.0101) fehl.vorne++; const h = Math.max(...rein) / basis - 1; if (h < 0.0895 || h > 0.1105) fehl.hinten++; }); }
  melde(!fehl.drei && !fehl.sechs, `${N} x 3 Etappen (jede Strecke einmal, drei Tageszeiten) und ${N} x 6 Etappen (jede zweimal, nie hintereinander, andere Zeit, einmal nass und einmal trocken): ${fehl.drei + fehl.sechs} Verstösse; nass bei 3 Etappen ${(100 * wetter.regen / 3 / N).toFixed(0)} %, erste Etappe ${JSON.stringify(ersteS)}`);
  melde(!fehl.gleich && !fehl.cps, `Gegnerzeiten aus demselben Startwert immer gleich, Zwischenzeiten steigen: ${fehl.gleich + fehl.cps} Verstösse; Dreher in ${(100 * dreher / fahrten).toFixed(1)} % der Fahrten`);
  melde(!fehl.vorne && !fehl.hinten, `schnellster Gegner immer ±1 % am Anker mal Stufe, langsamster 9 bis 11 % dahinter (ohne Dreher): ${fehl.vorne + fehl.hinten} Verstösse in ${6 * N} Etappen`);
  // Spielstand: jede Folge aus Fahren, Neustart, Abbruch bleibt gültig; Regeln für Neustart und Strafe
  let kaputt = 0, regeln = 0; for (let i = 0; i < 2000; i++) { let z = i * 7919 + 1; const rnd = () => { z = (z * 16807) % 2147483647; return z / 2147483647; }; let r = RL.neueRally({ laenge: i % 2 ? 3 : 6, stufe: 'mittel', auto: 'rt4', seed: i }), neu = 1, straf = 0; const pruefe = () => { r = JSON.parse(JSON.stringify(r)); if (!RL.gueltig(r)) kaputt++; };
    for (;;) { RL.beginne(r); pruefe(); if (rnd() < 0.3) { RL.abbruchBuchen(r); if (neu) neu = 0; else straf += 3000; if (r.neustart !== neu || r.strafe !== straf || r.begonnen || !r.hinweis) regeln++; pruefe(); continue; }
      if (rnd() < 0.2) { const ging = RL.nochmals(r); if (ging !== !!neu) regeln++; neu = 0; pruefe(); }
      const t = 140 + rnd() * 90; RL.imZiel(r, t, { menge: 0.5, r: 0.1, g: 0.1, b: 0.1 }); pruefe(); if (rnd() < 0.2 && neu) { RL.nochmals(r); neu = 0; if (r.zeiten.length !== r.nr) regeln++; pruefe(); RL.imZiel(r, t, { menge: 0.4, r: 0, g: 0, b: 0 }); }
      const T = RL.tabelle(r), ich = T.find((q) => q.du); if (ich.gesamt !== r.zeiten.reduce((a, q) => a + q.zeit + q.strafe, 0) || r.zeiten[r.nr].strafe !== straf || T.length !== 8 || T.some((q, k) => k && q.gesamt < T[k - 1].gesamt) || T[0].rueck) regeln++;
      straf = 0; if (RL.letzte(r)) { r.phase = 'ende'; pruefe(); break; } const s = RL.serviceFaellig(r); if (s) { r.phase = 'service'; pruefe(); } RL.naechsteEtappe(r); if ((r.schmutz.menge === 0) !== s) regeln++; pruefe(); } }
  melde(!kaputt && !regeln, `2000 zufällige Rallys mit Abbrüchen und Neustarts: ${kaputt} ungültige Stände, ${regeln} Regelverstösse`);
  const gut = RL.neueRally({ laenge: 6, stufe: 'mittel', auto: 'rt4', seed: 9 }), schlecht = [null, 5, [], {}, 'x', { ...gut, v: 0 }, { ...gut, nr: 7 }, { ...gut, auto: 'prototyp' }, { ...gut, zeiten: [{ zeit: 'x' }] }, { ...gut, etappen: gut.etappen.slice(1) }, { ...gut, etappen: gut.etappen.map((e) => ({ ...e, strecke: 'mond' })) }, { ...gut, schmutz: null }, { ...gut, phase: 'ende' }, { ...gut, neustart: 3 }, { ...gut, strafe: -1 }];
  const vorn = RL.cpStand(gut, 0, 1), hinten = RL.cpStand(gut, 0, 500); melde(vorn.rang === 1 && vorn.abstand < 0 && hinten.rang === 8 && hinten.abstand > 0, `Checkpoint: wer führt, hat Rang 1 und einen Abstand mit Minus (${RL.abstandText(vorn.abstand)}), der Letzte Rang 8`);
  melde(RL.gueltig(gut) && schlecht.every((x) => !RL.gueltig(x)), `${schlecht.length} kaputte Spielstände werden erkannt`);
}
if (teil('e')) {
  titel('(e) Eichung: Gegner je Strecke und Stufe (Mittel aus 400 Rallys, trocken am Tag mit Linos Auto, ohne Dreher) neben Linos Zeit');
  const med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  for (const st of STRECKEN) for (const stufe of RL.STUFEN) { const b = [], m = [], l = [], rang = []; for (let i = 0; i < 400; i++) { const r = { seed: (i * 7368787 + 11) >>> 0, stufe, faktor: R.stufen[stufe], auto: R.anker[st].auto, etappen: [{ strecke: st, zeit: 'tag', wetter: 'trocken' }] }, z = etappenZeiten(r, 0).map((g) => (g.zeit - g.dreher) / 100).sort((x, y) => x - y); b.push(z[0]); m.push(z[3]); l.push(z[6]); rang.push(1 + z.filter((x) => x < R.anker[st].zeit).length); }
    const s = R.anker[st].zeit * R.stufen[stufe]; melde(Math.abs(med(b) / s - 1) < 0.01 && Math.abs(med(l) / s - 1.1) < 0.015, `${st.padEnd(9)} ${stufe.padEnd(6)} bester ${mss(med(b))}, mittlerer ${mss(med(m))}, langsamster ${mss(med(l))} | Lino ${mss(R.anker[st].zeit)} = Rang ${Math.min(...rang)} bis ${Math.max(...rang)}`); }
}
const REIHE = [];
if (teil('f')) REIHE.push(async () => {
  titel('(f) Ganze Rally mit 3 und mit 6 Etappen: Neuladen zwischen den Etappen, Zeit und Wetter fix, Tabelle = Rechnung, Spielstand danach weg');
  await parallel([3, 6], async (laenge) => {
    const s = await oeffne(); await s.laden(); const einst0 = await s.A(() => [localStorage.getItem('alpineRally.etappe'), localStorage.getItem('alpineRally.einstellungen')]); await s.neu(laenge, laenge === 3 ? 0.37 : 0.61); await s.warte('rallyPlan');
    const r0 = await s.stand(), plan = JSON.stringify(r0.etappen), o = [], service = []; const zeilen = (await s.texte()).filter((x) => /^\d .*(MORGEN|TAG|ABEND|NACHT)/.test(x)).length;
    for (let i = 0; i < laenge; i++) { if (i) await s.warte('rallyVorschau'); await s.start(); const w = await s.A(() => { const A = window.__alpineRally; return [A.strecke.laenge > 0 && A.CONFIG.strasse && A.rallyF.rally.etappen[A.rallyF.rally.nr].strecke, A.tageszeit.zeit, A.wetter.jetzt, new URL(location.href).search]; }); const e = r0.etappen[i];
      const gebaut = await s.A(async () => (await import('/js/streckenlader.js')).STRECKE.id), begonnen = (await s.stand()).begonnen; await s.insZiel(); const r = await s.stand(); if (gebaut !== e.strecke || w[1] !== e.zeit || w[2] !== e.wetter || /strecke|rally/.test(w[3]) || !begonnen || r.begonnen || r.zeiten.length !== i + 1 || JSON.stringify(r.etappen) !== plan) o.push(`Etappe ${i + 1}: ${gebaut} ${w} ${begonnen}`);
      await s.waehle('rally.weiter'); if (i < laenge - 1) { await s.warte('rallyStand'); const T = RL.tabelle(r).map((z) => `${z.gesamtRang}. ${z.du ? 'DU' : z.name}`), da = (await s.texte()).filter((x) => /^\d\. /.test(x)).map((x) => x.split(' ').slice(0, 2).join(' ')); if (T.join() !== da.join()) o.push(`Tabelle ${i + 1}`); await s.waehle('rally.weiter'); await s.page.waitForTimeout(300); let q = ''; try { q = await s.seite(); } catch { /* lädt */ } if (q === 'rallyService') { service.push(i + 1); for (let k = 0; k < 4 && q === 'rallyService'; k++) { await s.taste('Enter'); try { q = await s.seite(); } catch { q = ''; } } } } }
    let q = await s.seite(); for (let k = 0; k < 8 && q !== 'rallySchluss'; k++) { await s.taste('Enter'); q = await s.seite(); } const schluss = (await s.texte()).filter((x) => /^\d\. /.test(x)).length; await s.waehle('rally.fertig'); await s.page.waitForTimeout(1500); await s.bereit(); await s.warte('haupt').catch(() => {});
    const weg = await s.stand(), best = await s.A(() => JSON.parse(localStorage.getItem('alpineRally.bestzeiten2') || '{}')), einst1 = await s.A(() => [localStorage.getItem('alpineRally.etappe'), localStorage.getItem('alpineRally.einstellungen')]), seite = await s.seite(); await s.schliessen();
    melde(!o.length && zeilen === laenge && service.join() === (laenge === 3 ? '2' : '2,4') && schluss === 8 && weg === null && seite === 'haupt', `${laenge} Etappen: ${r0.etappen.map((e) => `${e.strecke} ${e.zeit} ${e.wetter}`).join(', ')}; Service nach ${service.join(' und ')}; danach Seite ${seite}, Spielstand ${weg === null ? 'gelöscht' : 'NOCH DA'}, Fahrplan ${zeilen} Zeilen, Schlusstabelle ${schluss}${o.length ? `; ABWEICHUNG ${o.join(' | ')}` : ''}`);
    const n = Object.values(best).reduce((a, je) => a + Object.values(je).reduce((x, l) => x + l.length, 0), 0); melde(n === laenge && JSON.stringify(einst0) === JSON.stringify(einst1) && !s.fehler.length, `${laenge} Etappen: ${n} Zeiten in den Bestzeiten, gemerkte Wahl der einzelnen Etappe unverändert, ${s.fehler.length} Fehler im Browser`);
  }, 2);
  // Die erste Etappe ist nicht die gerade gebaute Strecke: neu laden, dann der Fahrplan; danach im Hauptmenü wieder die gemerkte Etappe
  const s = await oeffne(); await s.laden(); let z = 0.1; while (RL.wuerflePlan(Math.floor(z * 0xffffffff) >>> 0, 3)[0].strecke !== 'finnland') z += 0.07; await s.neu(3, z); await s.warte('rallyPlan'); const a = await s.A(async () => [(await import('/js/streckenlader.js')).STRECKE.id, localStorage.getItem('alpineRally.etappe'), /strecke|rally=/.test(location.search)]);
  await s.waehle('rally.weiter'); await s.warte('rallyVorschau'); await s.waehle('ziel.hauptmenue'); await s.page.waitForTimeout(1500); await s.bereit(); await s.warte('haupt'); const b = await s.A(async () => [(await import('/js/streckenlader.js')).STRECKE.id, window.__alpineRally.rallyF.aktiv]); await s.schliessen();
  melde(a[0] === 'finnland' && a[1] === null && !a[2] && b[0] === 'alpen' && !b[1] && !s.fehler.length, `Rally beginnt in Finnland: neu geladen, dann Fahrplan; nach HAUPTMENÜ ist wieder ${b[0]} da, nichts gemerkt`);
});
if (teil('c')) REIHE.push(async () => {
  titel('(c) Checkpoints und Ziel mit einer echten Fahrt (Testfahrer): Rang und Abstand stimmen mit der Rechnung, grün nur wer führt; Dreher-Vermerk; Fortsetzen gibt dieselben Zeiten');
  await parallel(['schwer', 'leicht'], async (stufe) => {
    const s = await oeffne(); await s.laden(); await s.A((x) => localStorage.setItem('alpineRally.rallyWahl', JSON.stringify({ laenge: 3, stufe: x })), stufe); await s.neu(3, 0.37); await s.start();
    const r = await s.A(async () => { const A = window.__alpineRally, f = await import('/tools/testfahrer-browser.js'), H = await import('/js/bestzeiten.js'); A.anhalten = true; const l = []; let n = 0; A.neustart(); if (A.ablauf.zustand !== 'rennen') A.ablauf.wechsle('rennen');
      const z = f.fahreEtappe(A, 'mittel', () => { if (A.rennen.naechsterCp > n) { n = A.rennen.naechsterCp; l.push({ text: A.rennen.meldung.text, farbe: A.rennen.meldung.farbe, zeit: A.rennen.zwischenzeiten[n - 1], punkt: A.rennen.cpVergleich[n - 1] }); } }); A.anhalten = false; return { l, zeit: z.zeit, ziel: z.ziel, hell: A.CONFIG.hud.vergleich.farbeSchneller, zustand: A.rennen.zustand }; });
    await s.warte('rallyZiel'); const st = await s.stand(), G = RL.gegner(st)[0], soll = r.l.map((q, i) => { const ich = Math.floor(q.zeit * 100), c = G.map((g) => g.cps[i]), d = ich - Math.min(...c); return [`RANG ${1 + c.filter((x) => x < ich).length}  ${RL.abstandText(d)}`, d <= 0]; });
    const text = (await s.texte()).join(' | '), ich = RL.meineZeile(st); melde(r.ziel && r.l.length === 3 && r.l.every((q, i) => q.text === soll[i][0] && (q.farbe === r.hell) === soll[i][1] && (q.punkt === -1) === soll[i][1]) && Math.abs(st.zeiten[0].zeit / 100 - r.zeit) < 0.02 && text.includes(`ETAPPENRANG ${ich.etappeRang}`), `${stufe}: ${r.l.map((q) => `${mss(q.zeit)} ${q.text}${q.farbe === r.hell ? ' (grün)' : ''}`).join(', ')}; Ziel ${mss(st.zeiten[0].zeit / 100)}, ${text.slice(0, 90)}`);
    await s.waehle('rally.weiter'); await s.warte('rallyStand'); const t1 = (await s.texte()).filter((x) => /^\d\. /.test(x)); await s.laden(); await s.insRallyMenue(); await s.waehle('rally.fortsetzen'); await s.warte('rallyStand'); const t2 = (await s.texte()).filter((x) => /^\d\. /.test(x)); await s.schliessen();
    melde(t1.length === 8 && t1.join() === t2.join() && !s.fehler.length, `${stufe}: Seite geschlossen und RALLY FORTSETZEN: Tabelle Zeichen für Zeichen gleich (${t1[0]})`);
  }, 2);
});
if (teil('n')) REIHE.push(async () => {
  titel('(n) Neustart, Abbruch, Strafe: ein Neustart (Pause oder Ziel), Abbruch kostet ihn, danach +30 s; Rückfrage und Vorschau sagen es; R kostet nichts; kaputter Speicher');
  await parallel([0, 1, 2, 3], async (fall) => {
    if (fall === 0) { // Pause: Neustart, danach grau; Hauptmenü mit Rückfrage; Fortsetzen: +30 s, nochmals +30 s, Zeit samt Strafe
      const s = await oeffne(); await s.laden(); await s.neu(3, 0.37); await s.start(); const plan = JSON.stringify((await s.stand()).etappen);
      await s.A(() => { const A = window.__alpineRally; for (let i = 0; i < 300; i++) A.rennSchritt(A.SCHRITT, { gas: 1, bremse: 0, lenkung: 0 }); A.aufStrasse(); }); const nachR = (await s.stand()).neustart;
      await s.taste('Escape'); await s.warte('rallyPause'); await s.waehle('rally.etappeNeu'); await s.warte('rennen'); const a = await s.stand(), uhr = await s.A(() => window.__alpineRally.rennen.zeit);
      await s.taste('Escape'); await s.warte('rallyPause'); const grau = (await s.texte()).join(' | '); await s.waehle('pause.hauptmenue'); await s.warte('frage'); const frage = (await s.texte())[0]; await s.waehle('frage.ja'); await s.warte('haupt'); await s.waehle('menue.rally'); await s.warte('rally'); const hinweis = (await s.texte()).join(' | ');
      await s.waehle('rally.fortsetzen'); await s.warte('rallyVorschau'); const v = (await s.texte()).join(' | '), b = await s.stand(); await s.start(); await s.laden(); await s.insRallyMenue(); await s.waehle('rally.fortsetzen'); await s.warte('rallyVorschau'); const c = await s.stand();
      await s.start(); await s.insZiel(); const z = await s.stand(), zt = (await s.texte()).join(' | '); await s.schliessen();
      melde(nachR === 1 && a.neustart === 0 && a.begonnen && uhr < 3 && grau.includes('rally.etappeNeu (grau)') && frage.includes('+30 S') && hinweis.includes('KOSTET +30 S'), `Pause: Neustart geht einmal, dann grau; Rückfrage „${frage}“; Rally-Menü warnt; R auf die Strasse kostet nichts`);
      melde(b.strafe === 3000 && v.includes('+30 S STRAFE') && c.strafe === 6000 && z.zeiten[0].strafe === 6000 && RL.meineZeile(z).gesamt === z.zeiten[0].zeit + 6000 && zt.includes('STRAFE +60 S') && JSON.stringify(c.etappen) === plan && !s.fehler.length, `Hauptmenü +30 s, danach Seite neu geladen nochmals +30 s: Strafe ${z.zeiten[0].strafe / 100} s in der Etappenzeit, Plan unverändert`);
    } else if (fall === 1) { // erster Abbruch (Seite zu) kostet nur den Neustart
      const s = await oeffne(); await s.laden(); await s.neu(6, 0.61); await s.start(); await s.taste('Escape'); await s.warte('rallyPause'); await s.waehle('pause.hauptmenue'); await s.warte('frage'); const frage = (await s.texte())[0]; await s.laden(); await s.insRallyMenue(); const m = (await s.texte()).join(' | '); await s.waehle('rally.fortsetzen'); await s.warte('rallyVorschau'); const r = await s.stand(), v = (await s.texte()).join(' | ');
      await s.laden(); await s.insRallyMenue(); await s.waehle('rally.fortsetzen'); await s.warte('rallyVorschau'); const r2 = await s.stand(); await s.schliessen();
      melde(frage.includes('EINZIGEN NEUSTART') && m.includes('KOSTET DEN NEUSTART') && r.neustart === 0 && r.strafe === 0 && v.includes('NEUSTART VERBRAUCHT') && r2.strafe === 0 && !s.fehler.length, `erster Abbruch: „${frage}“, danach Neustart weg, keine Strafe; Neuladen im Vorschau-Bild kostet nichts`);
    } else if (fall === 2) { // im Ziel nochmals fahren: nur die neue Zeit zählt; R im Ziel tut nichts
      const s = await oeffne(); await s.laden(); await s.neu(3, 0.37); await s.start(); await s.insZiel(); const a = await s.stand(); await s.taste('KeyR'); const nochZiel = await s.seite(); await s.waehle('rally.nochmals'); await s.warte('rennen'); const b = await s.stand(); await s.A(() => { Math.random = () => 0.99; }); await s.insZiel(); const c = await s.stand(), t = (await s.texte()).join(' | '); await s.schliessen();
      melde(nochZiel === 'rallyZiel' && a.neustart === 1 && b.neustart === 0 && b.zeiten.length === 0 && b.begonnen && c.zeiten.length === 1 && c.zeiten[0].zeit !== a.zeiten[0].zeit && t.includes('rally.nochmals (grau)') && !s.fehler.length, `Ziel: ${RL.kurzZeit(a.zeiten[0].zeit)}, nochmals gefahren ${RL.kurzZeit(c.zeiten[0].zeit)}, nur die neue Zeit zählt, Knopf danach grau`);
    } else { // kaputter Stand: freundlich verworfen; ohne Browser-Speicher: Rally geht trotzdem, auch über das Neuladen
      const s = await oeffne(); await s.laden(); let gut = 0; for (const x of ['{', '{"v":1}', '[]', '"x"']) { await s.A((q) => localStorage.setItem('alpineRally.rally', q), x); await s.laden(); await s.insRallyMenue(); const t = (await s.texte()).join(' | '); if (t.includes('PASST NICHT MEHR') && t.includes('rally.starten') && await s.stand() === null) gut++; } const f1 = s.fehler.length; await s.schliessen();
      melde(gut === 4 && !f1, `kaputter Spielstand: ${gut} von 4 freundlich verworfen, kein Fehlerbild`);
      const o = await oeffne('', { vor: () => { for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { get() { throw new Error('gesperrt'); } }); } }); await o.laden(); await o.insRallyMenue(); const h = (await o.texte()).join(' | '); await o.A(() => { Math.random = () => 0.37; }); await o.waehle('rally.starten'); await o.start(); await o.insZiel(); await o.waehle('rally.weiter'); await o.warte('rallyStand'); await o.waehle('rally.weiter'); await o.page.waitForTimeout(500); await o.warte('rallyVorschau'); const v = (await o.texte()).join(' | '); await o.schliessen();
      melde(h.includes('SPEICHERT NICHTS') && v.includes('RANG') && !o.fehler.length, `ohne Browser-Speicher: Hinweis im Rally-Menü, Etappe 2 kennt den Stand trotzdem (${v.slice(0, 40)} …)`);
    }
  }, 4);
});
if (teil('s')) REIHE.push(async () => {
  titel('(s) Schmutz und Service: Dreck bleibt bis zum Service, Neustart stellt den Stand vom Etappenstart her, Batterie nur für die Rally, Waschen überspringbar');
  const s = await oeffne(); await s.laden(); await s.neu(6, 0.61); await s.start(); const D = () => s.A(() => ({ ...window.__alpineRally.dreck, farbe: window.__alpineRally.autoModell.uniforms.dreck.value })); const d0 = await D();
  // echte Fahrt über Schotter: das Auto wird dreckig (Testfahrer mit Bildern: dreckSchritt läuft mit)
  const gefahren = await s.A(async () => { const A = window.__alpineRally, f = await import('/tools/testfahrer-browser.js'); A.anhalten = true; let n = 0; f.fahreEtappe(A, 'mittel', () => { if (n++ % 4 === 0) A.dreckSchritt(4 * A.SCHRITT); }); const d = { ...A.dreck }; A.anhalten = false; return d; });
  await s.warte('rallyZiel'); const a = await s.stand(); await s.waehle('rally.nochmals'); await s.warte('rennen'); const d1 = await D(); await s.insZiel(); const b = await s.stand(); await s.waehle('rally.weiter'); await s.warte('rallyStand'); await s.waehle('rally.weiter'); await s.page.waitForTimeout(400); await s.warte('rallyVorschau'); await s.start(); const d2 = await D();
  melde(d0.menge === 0 && gefahren.menge > 0.3 && Math.abs(a.schmutzZiel.menge - gefahren.menge) < 0.05 && d1.menge < 0.02 && b.schmutzZiel.menge > 0.5 && Math.abs(d2.menge - b.schmutzZiel.menge) < 0.03 && Math.abs(d2.r - b.schmutzZiel.r) < 0.03 && d2.farbe > 0.5, `Start sauber, im Ziel ${gefahren.menge.toFixed(2)}, nach dem Neustart wieder ${d1.menge.toFixed(2)}, Etappe 2 beginnt mit ${d2.menge.toFixed(2)} (gespeichert ${b.schmutzZiel.menge.toFixed(2)})`);
  await s.insZiel(); await s.waehle('rally.weiter'); await s.warte('rallyStand'); await s.waehle('rally.weiter'); await s.page.waitForTimeout(500); const w0 = await s.A(() => { const b2 = window.__alpineRally.serviceBuehne; return [b2.dreck.menge, b2.fertig, window.__alpineRally.menue.seite.id]; });
  await s.taste('Enter'); const w1 = await s.A(() => { const b2 = window.__alpineRally.serviceBuehne; return [b2.dreck.menge, b2.fertig, window.__alpineRally.menue.seite.id]; }); await s.taste('ArrowUp'); await s.taste('ArrowRight'); const bat = (await s.stand()).batterie, einst = await s.A(() => window.__alpineRally.einstellungen.batterie); await s.waehle('rally.weiter'); await s.page.waitForTimeout(500); await s.warte('rallyVorschau'); const n = await s.stand(); await s.start(); const d3 = await D(), dran = await s.A(() => window.__alpineRally.lampen.montiert()); await s.schliessen();
  melde(w0[0] > 0.5 && !w0[1] && w1[0] === 0 && w1[1] && w1[2] === 'rallyService' && n.nr === 2 && d3.menge < 0.02 && bat === 'an' && n.batterie === 'an' && dran && einst === 'auto' && !s.fehler.length, `Service nach Etappe 2: dreckig (${w0[0].toFixed(2)}), ein Druck überspringt das Waschen, Etappe 3 sauber; Batterie AN gilt für die Rally, die gemerkte bleibt ${einst.toUpperCase()}`);
});
if (teil('b')) REIHE.push(async () => {
  titel('(b) Siegerehrung, Rally-Bestenliste (Top 5 je Länge und Stufe) und Probeschalter (schreibt nichts)');
  await parallel([0, 1], async (fall) => {
    if (fall === 0) {
      const s = await oeffne(); await s.laden(); const zeiten = [0.99, 1.03, 1.01, 1.06, 1.0, 1.02], platz = []; let ehrung = '', doppelt = 0;
      for (let i = 0; i < zeiten.length; i++) { const r = RL.neueRally({ laenge: 6, stufe: 'mittel', auto: 'delto', seed: 77 }); r.nr = 5; r.phase = 'ende'; r.zeiten = r.etappen.map((e) => ({ zeit: Math.round(ankerZeit(e, 'delto') * 100 * zeiten[i]), strafe: 0 })); await s.A((x) => localStorage.setItem('alpineRally.rally', x), JSON.stringify(r)); await s.laden(); await s.insRallyMenue(); await s.waehle('rally.fortsetzen'); await s.warte('rallyEhrung');
        if (i === 0) { const vor = await s.A(() => localStorage.getItem('alpineRally.rallyBesten')); await s.laden(); await s.insRallyMenue(); await s.waehle('rally.fortsetzen'); await s.warte('rallyEhrung'); if (vor !== await s.A(() => localStorage.getItem('alpineRally.rallyBesten'))) doppelt++; }
        await s.page.waitForTimeout(1200); await s.taste('Space'); await s.warte('rallySchluss'); platz.push(((await s.texte()).find((x) => x.startsWith('PLATZ')) || '-').slice(0, 7)); await s.waehle('rally.fertig'); await s.warte('haupt'); }
      await s.waehle('menue.bestzeiten'); await s.warte('bestzeiten'); const roll = await s.A(() => window.__alpineRally.menue.rollen.max); await s.waehle('rally.bestenliste'); await s.warte('rallyBesten'); const kurz = (await s.texte()).filter((x) => /^\d\. /.test(x)).length; await s.taste('ArrowRight'); const l = (await s.texte()).filter((x) => /^\d\. /.test(x)), weg = await s.stand(); await s.schliessen();
      const soll = [...zeiten].sort((a, b) => a - b).slice(0, 5).map((m) => RL.kurzZeit(RL.neueRally({ laenge: 6, stufe: 'mittel', auto: 'delto', seed: 77 }).etappen.reduce((a, e) => a + Math.round(ankerZeit(e, 'delto') * 100 * m), 0)));
      melde(!roll && !kurz && l.length === 5 && l.every((x, i) => x.includes(soll[i])) && platz.join() === 'PLATZ 1,PLATZ 2,PLATZ 2,PLATZ 4,PLATZ 2,PLATZ 4' && !doppelt && weg === null && !s.fehler.length, `sechs beendete Rallys: Plätze ${platz.join(', ')}; Liste ${l.join(' | ')}; nochmals öffnen trägt nichts doppelt ein, Bestzeiten-Seite rollt nicht`);
    } else {
      const s = await oeffne('rallyprobe=1'); const echt = JSON.stringify(RL.neueRally({ laenge: 6, stufe: 'schwer', auto: 'escorta', seed: 5 })); await s.laden(); await s.A((x) => { localStorage.setItem('alpineRally.rally', x); }, echt); await s.laden(); const alles = () => s.A(() => JSON.stringify(Object.keys(localStorage).filter((k) => k !== 'alpineRally.rallyWahl').sort().map((k) => [k, localStorage.getItem(k)]))); const vor = await alles();
      await s.neu(3, 0.37); let knopf = 0; for (let i = 0; i < 3; i++) { if (i) await s.warte('rallyVorschau'); await s.start(); await s.taste('Escape'); await s.warte('rallyPause'); if ((await s.texte()).includes('rally.ueberspringen')) knopf++; await s.waehle('rally.ueberspringen'); await s.warte('rallyZiel'); await s.waehle('rally.weiter'); if (i < 2) { await s.warte('rallyStand'); await s.waehle('rally.weiter'); await s.page.waitForTimeout(400); for (let k = 0; k < 4; k++) { let q = ''; try { q = await s.seite(); } catch { /* lädt */ } if (q !== 'rallyService') break; await s.taste('Enter'); } } }
      await s.warte('rallyEhrung'); await s.page.waitForTimeout(1200); await s.taste('Enter'); await s.warte('rallySchluss'); await s.waehle('rally.fertig'); await s.page.waitForTimeout(1200); await s.bereit(); await s.warte('haupt'); const nach = await alles(); await s.laden('x=1'); await s.insRallyMenue(); const m = (await s.texte()).join(' | '); await s.schliessen();
      melde(knopf === 3 && vor === nach && m.includes('rally.fortsetzen') && m.includes('SCHWER') && !s.fehler.length, 'Proberally mit ETAPPE ÜBERSPRINGEN bis zur Siegerehrung: Browser-Speicher danach Zeichen für Zeichen gleich, die echte Rally wartet noch');
    }
  });
});
if (teil('x')) REIHE.push(async () => {
  titel('(x) Texte de und en, Zeichen der Pixelschrift');
  const T = await import('../js/texte.js'), alle = Object.keys(T.TEXTE).filter((k) => k.startsWith('rally.')), PT = fs.readFileSync(path.join(WURZEL, 'js/pixel.js'), 'utf8').split('export const SCHRIFT = {')[1].split('\n};')[0], zeichen = new Set([...PT.matchAll(/(?:^|[ {])(?:'(.)'|([0-9A-ZÄÖÜ])): \[/gm)].map((m) => m[1] || m[2])), schlecht = alle.filter((k) => !T.TEXTE[k].de || !T.TEXTE[k].en || [...(T.TEXTE[k].de + T.TEXTE[k].en).replace(/\{\w+\}/g, '')].some((z) => !zeichen.has(z)));
  const benutzt = ['rallyseiten', 'rallyfahrt', 'siegerehrung', 'menueseiten'].map((d) => fs.readFileSync(path.join(WURZEL, 'js', `${d}.js`), 'utf8')).join('\n'), fehlt = [...benutzt.matchAll(/'(rally\.[A-Za-z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !T.TEXTE[k]); melde(!schlecht.length && !fehlt.length, `${alle.length} Rally-Texte deutsch und englisch, alle Zeichen in der Pixelschrift${schlecht.length ? `: ${schlecht}` : ''}${fehlt.length ? `, FEHLT: ${fehlt}` : ''}`);
});
if (teil('i')) REIHE.push(async () => {
  titel('(i) Bedienung: Gamepad, Maus und Touch (hoch und quer) durch alle Rally-Seiten; alles passt ins Bild, nichts rollt; Texte de und en');
  await parallel(['pad', 'maus', 'hoch', 'quer'], async (art) => {
    const handy = art === 'hoch' ? [402, 874] : art === 'quer' ? [874, 402] : null, s = await oeffne('rallyprobe=1', handy ? { breite: handy[0], hoehe: handy[1], geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, vor: null } : { vor: art === 'pad' ? () => { window.__kn = []; navigator.getGamepads = () => [{ connected: true, id: 'x', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, q) => ({ pressed: window.__kn.includes(q), value: window.__kn.includes(q) ? 1 : 0 })) }]; } : null }), p = s.page; const besucht = [];
    const druck = async (n) => { await s.A((x) => { window.__kn = [x]; }, n); await p.waitForTimeout(130); await s.A(() => { window.__kn = []; }); await p.waitForTimeout(130); };
    const ort = (text) => s.A((x) => { const m = window.__alpineRally.menue, l = typeof m.seite.eintraege === 'function' ? m.seite.eintraege() : m.seite.eintraege, h = m.treffer.find((q) => q.nr === l.findIndex((e) => e.text === x)), r = document.getElementById('hud').getBoundingClientRect(); return h ? [r.left + (h.x + 30) / 320 * r.width, r.top + (h.y + h.h / 2) / 180 * r.height] : null; }, text);
    const los = async (text) => { besucht.push(await s.seite()); if (art === 'pad') { for (let k = 0; k < 14; k++) { if (await s.A((x) => { const m = window.__alpineRally.menue, l = typeof m.seite.eintraege === 'function' ? m.seite.eintraege() : m.seite.eintraege; return (l[m.wahl] || {}).text === x; }, text)) { await druck(0); return; } await druck(13); } throw new Error(`Gamepad erreicht ${text} nicht`); }
      const o = await ort(text); if (!o) throw new Error(`${text} hat keine Trefferfläche (${await s.seite()})`); if (art === 'maus') { await p.mouse.move(...o); await p.mouse.click(...o); } else await p.touchscreen.tap(...o); await p.waitForTimeout(260); };
    const pruefe = []; const mass = async () => { for (const sp of ['en', 'de']) { await s.A(async (x) => { (await import('/js/texte.js')).setzeSprache(x); }, sp); await p.waitForTimeout(200); const m = await s.A(() => { const q = window.__alpineRally.menue.rollen; return q && q.breite ? [q.max, q.breite, q.inhalt, q.y0, q.hoehe] : null; }); if (m && (m[0] > 0 || m[1] > 316 || m[2] + 14 > 318 || m[3] < 0 || m[3] + m[4] > 180)) pruefe.push(`${await s.seite()} ${sp} ${m}`); } };
    await s.laden(); await s.warte('titel'); if (handy) await p.touchscreen.tap(handy[0] / 2, 60); else if (art === 'maus') await p.mouse.click(320, 180); else await druck(0); await s.warte('haupt'); await mass(); await los('menue.rally'); await s.warte('rally'); await mass(); await s.A(() => { Math.random = () => 0.37; }); await los('rally.starten'); await s.warte('rallyPlan'); await mass(); await los('rally.weiter'); await s.warte('rallyVorschau'); await mass(); await los('rally.plan'); await s.warte('rallyPlanBlick'); if (art === 'pad') await druck(1); else { const o = await s.A(() => { const m = window.__alpineRally.menue, h = m.treffer[m.treffer.length - 1], r = document.getElementById('hud').getBoundingClientRect(); return [r.left + (h.x + 30) / 320 * r.width, r.top + (h.y + 5) / 180 * r.height]; }); if (art === 'maus') await p.mouse.click(...o); else await p.touchscreen.tap(...o); } await s.warte('rallyVorschau');
    for (let i = 0; i < 2; i++) { await los('rally.start'); await s.warte('rennen'); if (art === 'pad') await druck(9); else await s.A(() => window.__alpineRally.pausieren()); await s.warte('rallyPause'); await mass(); await los('rally.ueberspringen'); await s.warte('rallyZiel'); await mass(); await los('rally.weiter'); await s.warte('rallyStand'); await mass(); await los('rally.weiter'); await p.waitForTimeout(500); if (i === 0) await s.warte('rallyVorschau'); }
    await s.warte('rallyService'); await mass(); await los('rally.weiter'); await p.waitForTimeout(200); await los('rally.weiter'); await p.waitForTimeout(500); await s.warte('rallyVorschau'); await los('rally.start'); await s.warte('rennen'); if (art === 'pad') await druck(9); else await s.A(() => window.__alpineRally.pausieren()); await s.warte('rallyPause'); await los('rally.ueberspringen'); await s.warte('rallyZiel'); await los('rally.weiter'); await s.warte('rallyEhrung'); await p.waitForTimeout(1300); besucht.push('rallyEhrung');
    if (art === 'pad') await druck(0); else if (art === 'maus') await p.mouse.click(300, 200); else { const r = await s.A(() => { const q = document.getElementById('hud').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); await p.touchscreen.tap(...r); } await s.warte('rallySchluss'); await mass(); await los('rally.fertig'); await p.waitForTimeout(1200); await s.bereit(); await s.warte('haupt'); await s.schliessen();
    melde(!pruefe.length && !s.fehler.length && new Set(besucht).size >= 10, `${{ pad: 'Gamepad', maus: 'Maus', hoch: 'Touch Hochformat 402x874', quer: 'Touch Querformat 874x402' }[art]}: ganze Proberally über ${new Set(besucht).size} Seiten${pruefe.length ? `; PASST NICHT: ${pruefe.join(' | ')}` : ', alles passt in 320x180 (de und en)'}`);
  }, 2);
});
const UMWELT = ['morgen', 'tag', 'abend', 'nacht'].flatMap((z) => ['trocken', 'regen'].map((w) => [z, w]));
if (teil('a')) REIHE.push(async () => {
  titel('(a) Fahrphysik bit-gleich zu 0.13c: jede Etappe, trocken und nass, alle vier Zeiten (ganze Fahrten, jeder Rechenschritt), dazu eine Etappe mitten in der Rally');
  const F = async ({ stil, umwelt, rally }) => { const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, Q = A.querungen, out = {}; if (rally) { const RL = await import('/js/rally.js'), S = (await import('/js/streckenlader.js')).STRECKE.id; const r = RL.neueRally({ laenge: 3, stufe: 'mittel', auto: 'rt4', seed: 1 }); r.etappen = r.etappen.map((e) => ({ ...e, strecke: S })); window.sessionStorage.clear(); const alt = A.rallyF.speicher.lies; A.rallyF.speicher.lies = () => ({ rally: r }); A.ablauf.wechsle('menue'); A.rallyF.fortsetzen(); A.rallyF.speicher.lies = alt; A.ablauf.wechsle('rennen'); if (!A.rallyF.aktiv) return null; }
    if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; } const f64 = new Float64Array(5), u32 = new Uint32Array(f64.buffer);
    for (const [z, w] of umwelt) { A.tageszeit.setze(z); A.wetterSetzen(w); let h = 2166136261, n = 0; const r = f.fahreEtappe(A, stil, () => { f64[0] = P.x; f64[1] = P.z; f64[2] = P.richtung; f64[3] = P.vVor; f64[4] = A.getriebe.drehzahl || 0; for (let i = 0; i < 10; i++) h = Math.imul(h ^ u32[i], 16777619); n++; }); out[`${z} ${w}`] = `${r.zeit.toFixed(2)}/${h >>> 0}/${n}`; if (rally) A.rennen.zustand = 'bereit'; } return out; };
  await parallel(STRECKEN, async (strecke) => { const r = await Promise.all([[ALT, false], [WURZEL, false], [WURZEL, true]].map(async ([wurzel, rally]) => { const s = await still(`strecke=${strecke}&aufloesung=320x180`, { wurzel }); const x = await s.page.evaluate(F, { stil: 'flott', umwelt: rally ? [['tag', 'trocken'], ['nacht', 'regen']] : UMWELT, rally }); await s.schliessen(); return x; }));
    const anders = Object.keys(r[0]).filter((k) => r[0][k] !== r[1][k]), rl = r[2] && Object.keys(r[2]).every((k) => r[2][k] === r[0][k]); melde(!anders.length && rl, `${strecke}: ${Object.keys(r[0]).length} Fahrten ${anders.length ? `ANDERS: ${anders}` : `gleich (trocken ${r[0]['tag trocken']}, nass ${r[0]['tag regen']})`}; in der Rally ${rl ? 'ebenso' : `ANDERS ${JSON.stringify(r[2])}`}`); }, 1);
});
if (teil('p')) REIHE.push(async () => {
  titel('(p) Einzelne Etappe pixelgleich zu 0.13c: vier Kameras, alle Zeiten, trocken und nass, Licht aus und Abblendlicht (Cockpit ohne das Bild der Uhren, das malt die Spielschleife); Menüseiten');
  const ORTE = { alpen: [40, 1500, 2600], finnland: [300, 1500, 2700], skigebiet: [290, 1200, 2880] };
  await parallel(STRECKEN, async (strecke) => { const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await still(`strecke=${strecke}&aufloesung=320x180`, { wurzel, uhr: true }), out = {}; for (const [z, w] of UMWELT) { await s.page.evaluate(([a, b]) => { const A = window.__alpineRally; A.tageszeit.setze(a); A.wetterSetzen(b); A.regen.tropfen.visible = false; }, [z, w]); for (const licht of z === 'nacht' ? ['aus', 'abblend'] : ['aus']) { const x = await s.ruf('PIXEL', { stellen: ORTE[strecke], licht }); for (const k in x) out[`${z} ${w} ${licht} ${k}`] = x[k]; } } await s.schliessen(); return out; }));
    const anders = []; let gleich = 0, cockpit = 0; for (const k in r[1]) { if (r[0][k] === r[1][k]) { gleich++; continue; } const a = Buffer.from(r[0][k], 'base64'), b = Buffer.from(r[1][k], 'base64'); let n = 0, x0 = 320, x1 = 0, y0 = 180, y1 = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) { const q = i / 4, x = q % 320, y = 179 - Math.floor(q / 320); n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (/cockpit/.test(k) && y0 > 90) cockpit++; else anders.push(`${k}: ${n} Punkte (${x0}-${x1}, ${y0}-${y1})`); }
    melde(!anders.length, `${strecke}: ${gleich} Bilder pixelgleich${cockpit ? `, ${cockpit} Cockpit-Bilder nur im Bereich der Uhren anders` : ''}${anders.length ? `; ANDERS ${anders.length}: ${anders.slice(0, 5).join(' | ')}` : ''}`); }, 1);
  // Menüseiten der einzelnen Etappe (Pause, Rückfrage, Ziel, Etappe, Garage-Liste): gleich gemalt
  const M = async () => { const A = window.__alpineRally, out = {}, c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d'); A.lauf.ergebnis = { zeit: 150.12, cps: [30, 80, 120], auto: 'rt4', aufpralle: 1, resets: 0, hoechstTempo: 40, platz: 2, anzahl: 5, bisher: { zeit: 149, cps: [29, 79, 121] }, gespeichert: true, neueBest: false, gesamtPlatz: 2, gesamtBisher: null, gesamtRekord: false }; for (const n of ['pause', 'frage', 'ziel', 'etappe', 'auto', 'einstellungen', 'steuerung', 'titel']) { if (n === 'titel') continue; A.menue.zeige(A.seiten[n], true); await new Promise((ok) => { setTimeout(ok, 60); }); x.clearRect(0, 0, 320, 180); A.menue.neuZeichnen(); A.menue.zeichne(x, 0, 1); out[n] = c.toDataURL(); } return out; };
  const m = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await still('strecke=alpen&aufloesung=320x180', { wurzel }), x = await s.page.evaluate(M); await s.schliessen(); return x; })), a = Object.keys(m[1]).filter((k) => m[0][k] !== m[1][k]); melde(!a.length, `Menüseiten ${Object.keys(m[1]).join(', ')}: ${a.length ? `ANDERS ${a}` : 'pixelgleich'}`);
});
if (teil('o')) REIHE.push(async () => {
  titel('(o) In der Rally kein Garbage pro Bild und gleich viele Zeichenaufrufe wie in der einzelnen Etappe');
  await parallel(['alpen', 'finnland'], async (strecke) => { const s = await still(`strecke=${strecke}&aufloesung=320x180&zeit=nacht&wetter=regen`, { uhr: true }), cdp = await s.page.context().newCDPSession(s.page), raum = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    const messe = async (rally) => { await s.page.evaluate(async ([id, ja]) => { const A = window.__alpineRally; if (ja) { const RL = await import('/js/rally.js'), r = RL.neueRally({ laenge: 6, stufe: 'mittel', auto: 'rt4', seed: 3 }); r.etappen = r.etappen.map((e) => ({ ...e, strecke: id, zeit: 'nacht', wetter: 'regen' })); A.rallyF.speicher.lies = () => ({ rally: r }); A.ablauf.wechsle('menue'); A.rallyF.fortsetzen(); } A.anhalten = false; if (!A.__maler) { A.__maler = A.renderer.render; } A.renderer.render = A.__maler; A.start({ countdown: false }); A.testEingabe = { gas: 0 }; A.kams.setze('heck', false); window.__bild(5); A.__rufe = A.szeneInfo.calls; A.renderer.render = () => {}; A.testEingabe = { gas: 0.5 }; window.__bild(1500); }, [strecke, rally]);
      const d = []; let l = await raum(); for (let k = 0; k < 3; k++) { await s.page.evaluate(() => window.__bild(500)); const n = await raum(); d.push((n - l) / 1000); l = n; } const h0 = l; await s.page.evaluate(() => window.__bild(120)); const roh = ((await cdp.send('Runtime.getHeapUsage')).usedSize - h0) / 120; return { d, roh, rufe: await s.page.evaluate(() => window.__alpineRally.__rufe) }; };
    const e = await messe(false), r = await messe(true); await s.schliessen(); melde(r.d[2] < 60 && r.roh < e.roh * 1.15 + 300 && r.rufe === e.rufe && !s.fehler.length, `${strecke}: Zuwachs je 500 Bilder in der Rally ${r.d.map((x) => x.toFixed(0)).join(', ')} kB (einzelne Etappe ${e.d.map((x) => x.toFixed(0)).join(', ')}), roh je Bild ${(r.roh / 1000).toFixed(1)} gegen ${(e.roh / 1000).toFixed(1)} kB, Zeichenaufrufe ${r.rufe} gegen ${e.rufe}`); }, 2);
});
if (teil('v')) REIHE.push(async () => {
  titel('(v) Version, unveränderte Dateien, Kommentar-Wächter'); const lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), { VERSION } = await import('../js/config.js'); melde(VERSION === '0.13d', `Version ${VERSION}`);
  const anders = ['querung', 'sprung', 'federung', 'getriebe', 'kollision', 'wand', 'hud', 'kameras', 'pacenotes', 'track', 'netz', 'physics', 'audio', 'bestzeiten', 'strecken', 'streckenlader', 'etappenwahl', 'einstellungen', 'wetter', 'tageszeit'].map((d) => `js/${d}.js`).concat(['strecken/alpen.js', 'strecken/finnland.js', 'strecken/skigebiet.js']).filter((d) => lies(WURZEL, d) !== lies(ALT, d)); melde(!anders.length, `Strecken, Physik, Ton, Bestzeiten, Einstellungen, HUD, Kameras: ${anders.length ? `ANDERS ${anders}` : 'Zeichen für Zeichen gleich'}`);
  const { pruefe } = await import('./kommentar-waechter.mjs'), neu = pruefe(WURZEL).filter((f) => !f.ausnahme), alt = pruefe(ALT).filter((f) => !f.ausnahme); melde(!neu.length && alt.length === 1 && /main\.js/.test(alt[0].datei), `Wächter: jetzt ${neu.length} Funde, im alten Stand findet er den Cockpit-Fehler (${alt.map((f) => `${f.datei}:${f.zeile}`)})`);
  const fremd = fs.readdirSync(path.join(WURZEL, 'js')).filter((d) => /https?:\/\//.test(lies(WURZEL, `js/${d}`).replace(/https?:\/\/(x|www\.w3\.org)[^'"`\s]*/g, ''))); melde(!fremd.length, `keine fremden Adressen im Spiel ${fremd}`);
});
if (teil('t')) REIHE.push(async () => {
  titel('(t) Bildzeit gegen 0.13c (640x360, Median aus 5, abwechselnd, allein laufen lassen): Tag, und Nacht mit Fernlicht; Zeichenaufrufe gleich');
  const ST = { alpen: [[60, 'heck'], [2600, 'cockpit']], finnland: [[850, 'heck'], [2630, 'cockpit']], skigebiet: [[60, 'heck'], [2890, 'cockpit']] }, F = [[ALT, 'tag'], [WURZEL, 'tag'], [ALT, 'nacht'], [WURZEL, 'nacht']];
  for (const strecke of STRECKEN) { const s = await Promise.all(F.map(([wurzel, z]) => still(`strecke=${strecke}&aufloesung=640x360&zeit=${z}`, { wurzel }))), z = F.map(() => []); let c; for (let r = 0; r < 5; r++) { c = []; for (let k = 0; k < F.length; k++) { const x = await s[k].ruf('BILDZEIT', { stellen: ST[strecke] }, 'm13c-browser.js'); z[k].push(x.reduce((a, q) => a + q.ms, 0) / x.length); c.push(x.map((q) => q.aufrufe).join('/')); } } for (const x of s) await x.schliessen();
    const g = z.map(median), p = (a, b) => `${b >= a ? '+' : ''}${((b / a - 1) * 100).toFixed(1)} %`; melde(g[1] / g[0] < 1.06 && g[3] / g[2] < 1.1 && c[0] === c[1] && c[2] === c[3], `${strecke}: Tag ${g[0].toFixed(1)} → ${g[1].toFixed(1)} ms (${p(g[0], g[1])}), Nacht mit Fernlicht ${g[2].toFixed(1)} → ${g[3].toFixed(1)} ms (${p(g[2], g[3])}); Aufrufe ${c.join(', ')}`); }
});
if (teil('l')) REIHE.push(async () => {
  titel('(l) Ladezeit bis zum zweiten gezeichneten Bild gegen 0.13c (Median aus 5, abwechselnd, allein laufen lassen), dazu der Etappenwechsel in der Rally');
  for (const strecke of STRECKEN) { const z = [[], [], []]; for (let r = 0; r < 5; r++) for (const [k, wurzel] of [ALT, WURZEL, WURZEL].entries()) { const s = await starteSpiel({ wurzel, auto: k === 2 ? '' : 'rt4' }); await s.page.addInitScript(() => { let n = 0; const alt = window.requestAnimationFrame.bind(window), f = () => { if (window.__alpineRally && ++n === 3) window.__fertig = performance.now(); alt(f); }; alt(f); });
      if (k === 2) { const st = RL.neueRally({ laenge: 3, stufe: 'mittel', auto: 'delto', seed: 1 }); st.etappen[0].strecke = strecke; st.phase = 'fahrt'; await s.page.addInitScript((x) => localStorage.setItem('alpineRally.rally', x), JSON.stringify(st)); }
      await s.page.goto(`${s.url}/index.html?${k === 2 ? 'rally=1' : 'menue=aus'}&ton=aus&strecke=${strecke}&aufloesung=320x180`); await s.page.waitForFunction(() => window.__fertig, null, { timeout: 120000, polling: 50 }); z[k].push(await s.page.evaluate(() => window.__fertig)); await s.schliessen(); }
    const [a, b, c] = z.map(median); melde(b - a < 200 && c - b < 1200, `${strecke}: ${(a / 1000).toFixed(2)} s → ${(b / 1000).toFixed(2)} s (${Math.round(b - a)} ms), mitten in der Rally (mit Menü, Demo-Fahrt und Autowechsel) ${(c / 1000).toFixed(2)} s`); }
});
if (teil('zz') && process.argv.includes('--lang')) REIHE.push(async () => {
  // Volle Regression: drei Tests gleichzeitig, je eine Log-Datei; alte Stände (git worktree) neben --alt: alt-0.13b (fddf5e6), alt-0.13a.1 (67b68c2), alt-0.13a (4ecd1ac), alt-0.12b (df9b30c), alt-0.12a.2 (1b74cf9),
  // alt-0.12a1 (213e548), alt-0.12a (d39edf2), altB111 (b15aaa3), alt-0.11c (89e3424), alt-0.11c1 (6eacf88), alt-0.11d (32f9268)
  titel('(zz) volle Regression (--lang)');
  const d = path.dirname(ALT || '.'), a = (n) => path.join(d, n), laeufe = [
    ['m13c-test.mjs', ['--alt', a('alt-0.13b'), '--nur', 'a,d,w,r,g,i']], ['m13c-test.mjs', ['--alt', a('alt-0.13b'), '--nur', 'n,k,h,s,m,e,o,v']],
    ['m13b-test.mjs', ['--alt', a('alt-0.13a.1'), '--nur', 'a,b,y']], ['m13b-test.mjs', ['--alt', a('alt-0.13a.1'), '--nur', 'p,pg']], ['m13b-test.mjs', ['--alt', a('alt-0.13a.1'), '--nur', 'l,k,w,o,u,m,s,v']],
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
  }, Number(arg('--gleichzeitig')) || 3);
});
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(WURZEL, 'tools/m13d-test.mjs')) {
for (const f of REIHE) await f();
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
}
