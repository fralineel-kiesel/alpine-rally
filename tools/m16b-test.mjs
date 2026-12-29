// Meilenstein 16b prüfen (Sierra: Slalom, Schlucht, Tunnel, Dorf, Hindernisse, Kulisse):  node tools/m16b-test.mjs --alt <ordner 0.16a> [--nur j,s,...]
// (0.16a: git worktree add <ordner> 255c0e3). Chromium mit Software-Grafik; ein echtes Handy prüft das nicht. Jeder Teil läuft für sich, am
// schnellsten mehrere zugleich mit verschiedenen --nur.
// j Slalom und Landsprung je Auto; s Schlucht: Absturz auf beiden Seiten
import fs from 'node:fs';
import path from 'node:path';
import { WURZEL, starteSpiel } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k), ALT = path.resolve(arg('--alt') || '../alt-0.16a');
if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const { stand, still, hinein, oeffne } = await import('./m13e-stand.mjs');
let fehler = 0, aktuell = null; const ergebnisse = [], REIHE = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (ok) aktuell.ok++; else { aktuell.rot++; fehler++; } };
const AUTOS = ['rt4', 'delto', 'escorta', 'l073', 'imprexa'], B = 'm15-browser.js', lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), f1 = (x) => x.toFixed(1), median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const zugleich = async (liste, k, f) => { const l = [...liste]; await Promise.all(Array.from({ length: k }, async () => { while (l.length) await f(l.shift()); })); };
const sierra = (auto, mehr = '') => still(`strecke=sierra&aufloesung=320x180&baeume=aus&auto=${auto}${mehr}`);

if (teil('j')) REIHE.push(async () => {
  titel('(j) Landstrasse: Slalom mit Vollgas nur durch Lenken, ohne Lenken geht es nicht, Landsprung um 30 m, Platz vor dem Abzweig');
  await zugleich(AUTOS, 4, async (auto) => { const s = await sierra(auto), r = await s.page.evaluate(async () => {
    const T = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, S = A.strecke, P = A.physik, q = {}, aus = {};
    for (const art of ['lenken', 'gerade']) {
      A.anhalten = true; A.neustart(); const pf = T.bauePfad(A, ...T.linie(A), T.PROFILE.flott), n0 = A.flug.ereignis.landung, o = { neben: 0, tempo: 999, lenkung: 0 }; let idx = 0;
      for (let i = 0; i < 9000 && A.rennen.letztesS < 905; i++) { idx = T.naechster(pf, P.x, P.z, idx); const e = T.steuere(A, pf, idx), a = S.abfrage(P.x, P.z, q); if (a.s < 880) { e.gas = 1; e.bremse = 0; }
        if (art === 'gerade' && a.s > 425 && a.s < 680) e.lenkung = 0; A.physikSchritt(A.SCHRITT, e); if (a.s > 425 && a.s < 640) { o.neben = Math.max(o.neben, Math.abs(a.seite)); o.tempo = Math.min(o.tempo, P.tempo * 3.6); o.lenkung = Math.max(o.lenkung, Math.abs(e.lenkung)); }
        if (!o.weite && A.flug.ereignis.landung > n0) { o.weite = A.flug.letzteLandung.weite; o.land = a.s; o.seite = a.seite; } }
      o.ende = P.tempo * 3.6; aus[art] = o; if (A.rennen.letztesS < 900) o.fest = A.rennen.letztesS;
    } return aus; });
    melde(r.lenken.neben < 3.5 && r.lenken.tempo > 145 && r.lenken.lenkung > 0.12, `${auto}: Vollgas durch den Slalom, höchstens ${f1(r.lenken.neben)} m neben der Mitte, nie unter ${Math.round(r.lenken.tempo)} km/h, Lenkung bis ${Math.round(r.lenken.lenkung * 100)} %`);
    melde(r.gerade.neben > 5.5, `${auto}: ohne Lenken ${f1(r.gerade.neben)} m neben der Mitte (im Sand)`); melde(r.lenken.weite > 24 && r.lenken.weite < 36 && Math.abs(r.lenken.seite) < 3 && r.lenken.land < 860, `${auto}: Landsprung ${f1(r.lenken.weite)} m, Landung bei ${Math.round(r.lenken.land)} m, ${Math.round(1040 - r.lenken.land)} m vor dem Abzweig`); await s.schliessen(); });
});

if (teil('s')) REIHE.push(async () => {
  titel('(s) Schlucht: auf der Brücke sicher, links und rechts Absturz, zurück auf die Strasse und nie weiter vorne, die Zeit läuft');
  await zugleich(AUTOS, 4, async (auto) => { const s = await sierra(auto), r = await s.page.evaluate(() => {
    const A = window.__alpineRally, S = A.strecke, P = A.physik, k = A.welt.schlucht.alle[0], q = {}, aus = { von: k.von, bis: k.bis, faelle: [] }, E = (gas, lenkung = 0) => ({ gas, bremse: 0, lenkung, handbremse: false }); A.anhalten = true;
    const setze = (m, lat, dreh, kmh) => { A.start({ countdown: false }); A.setzeAuf(m, lat); A.rennen.zustand = 'laeuft'; A.rennen.zeit = 100; A.rennen.naechsterCp = A.checkpoints.length; const p = S.punktBei(m), w = Math.atan2(p.tx, p.tz) - dreh; P.richtung = w; P.vx = Math.sin(w) * kmh / 3.6; P.vz = Math.cos(w) * kmh / 3.6; P.vVor = kmh / 3.6; A.wasserBad.sicherS = m; };
    // gerade darüber, auch am äussersten Rand der Fahrbahn
    aus.drueber = [0, 2.5, -2.5, 3.6, -3.6].map((lat) => { setze(k.von - 20, lat, 0, 170); const n = A.absturz.anzahl; for (let i = 0; i < 600 && S.abfrage(P.x, P.z, q).s < k.bis + 10; i++) A.physikSchritt(A.SCHRITT, E(1)); return [lat, A.absturz.anzahl - n, Math.round(q.s)]; });
    // hinaus: von der Brücke und aus dem Sand, beide Seiten, verschiedene Tempi und Winkel
    for (const [m, lat] of [[k.von + 10, 0], [k.s, 0], [k.bis - 12, 0], [k.von - 25, 12], [k.von - 30, 25]]) for (const sd of [-1, 1]) for (const [grad, kmh] of [[8, 170], [25, 90], [60, 40]]) {
      if ((lat && grad > 8) || (m > k.s && grad === 8)) continue; /* (so kurz vor dem Ende reicht der flache Winkel nicht bis zum Rand) */ setze(m, sd * lat, lat ? 0 : sd * grad * Math.PI / 180, lat ? 60 : kmh); const n = A.absturz.anzahl; let i = 0, tiefst = 9e9, weit = 0; const y0 = S.punktBei(m).h;
      for (; i < 2400 && A.absturz.anzahl === n; i++) { A.physikSchritt(A.SCHRITT, E(1)); weit = Math.max(weit, S.abfrage(P.x, P.z, q).s); }
      if (A.absturz.anzahl === n) { aus.faelle.push({ m, lat, sd, grad, fehlt: true, s: q.s, seite: q.seite }); continue; }
      const z0 = A.rennen.zeit, l = A.absturz.letzter; for (i = 0; i < 600 && A.wasserBad.aktiv; i++) { A.physikSchritt(A.SCHRITT, E(1)); if (i === 50) { A.autoZeichnen(1 / 60, 0); tiefst = A.autoObjekt ? 0 : 0; } if (A.wasserBad.versetzt && !aus.x) { /* */ } }
      S.abfrage(P.x, P.z, q); aus.faelle.push({ m, lat, sd, grad, weit, ab: l.s, nach: l.zurueck, dauer: A.rennen.zeit - z0, seite: l.seite, neben: Math.abs(q.seite), s: q.s, art: A.welt.bodenBei(P.x, P.z).art }); }
    return aus; });
    melde(r.drueber.every((x) => x[1] === 0 && x[2] > r.bis), `${auto}: mit 170 km/h über die Brücke, 0 bis 3.6 m neben der Mitte: kein Absturz`); const weg = r.faelle.filter((f) => f.fehlt);
    melde(!weg.length && r.faelle.length === 20, `${auto}: ${r.faelle.length} Fahrten über den Rand, links und rechts, von der Brücke und aus dem Sand: alle abgestürzt ${JSON.stringify(weg.slice(0, 2))}`);
    const da = r.faelle.filter((f) => !f.fehlt); melde(da.every((f) => f.nach <= f.ab + 0.01 && f.nach <= f.weit && f.ab - f.nach <= 20.01), `${auto}: zurück 0 bis 20 m vor der Absturzstelle, nie weiter vorne`); melde(da.every((f) => f.dauer > 3.3 && f.dauer < 4 && f.neben < 3 && f.art === 'asphalt'), `${auto}: Zeit läuft ${f1(Math.min(...da.map((f) => f.dauer)))} bis ${f1(Math.max(...da.map((f) => f.dauer)))} s, danach auf dem Asphalt`); await s.schliessen(); });
});

for (const f of REIHE) try { await f(); } catch (e) { fehler++; if (aktuell) aktuell.rot++; console.log('FEHLER', e); }
console.log('\nÜbersicht:'); for (const e of ergebnisse) console.log(`${e.rot ? 'ROT  ' : 'grün '} ${e.titel} (${e.ok} ok, ${e.rot} rot)`);
process.exit(fehler ? 1 : 0);
