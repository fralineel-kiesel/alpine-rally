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
  melde(RL.gueltig(gut) && schlecht.every((x) => !RL.gueltig(x)), `${schlecht.length} kaputte Spielstände werden erkannt`);
}
if (teil('e')) {
  titel('(e) Eichung: Gegner je Strecke und Stufe (Mittel aus 400 Rallys, trocken am Tag mit Linos Auto, ohne Dreher) neben Linos Zeit');
  const med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  for (const st of STRECKEN) for (const stufe of RL.STUFEN) { const b = [], m = [], l = [], rang = []; for (let i = 0; i < 400; i++) { const r = { seed: (i * 7368787 + 11) >>> 0, stufe, auto: R.anker[st].auto, etappen: [{ strecke: st, zeit: 'tag', wetter: 'trocken' }] }, z = etappenZeiten(r, 0).map((g) => (g.zeit - g.dreher) / 100).sort((x, y) => x - y); b.push(z[0]); m.push(z[3]); l.push(z[6]); rang.push(1 + z.filter((x) => x < R.anker[st].zeit).length); }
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
});
// (weitere Teile hier)
for (const f of REIHE) await f();
// --- Schluss
console.log('\nZusammenfassung');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok');
process.exit(fehler ? 1 : 0);
