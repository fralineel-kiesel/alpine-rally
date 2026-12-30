// Meilenstein 16a prüfen (Sierra Seca, Tiefsand, Sandsturm, Touch, HUD):  node tools/m16a-test.mjs --alt <ordner 0.15b> [--nur f,a,...]
// (0.15b: git worktree add <ordner> 77ce049). Chromium mit Software-Grafik; ein echtes Handy prüft das nicht.
// f Alpen, Finnland, Skigebiet bit-gleich (trocken und nass, alle Autos); a Gespeichertes aus 0.15b laden; w Streckendaten und Werte der alten Strecken gleich;
// d Tiefsand; u Sandsturm; j Sprünge mit jedem Auto und Tempo; k Abkürzungen durch den Sand; t Touch-Anordnung; h SELECT, HUD-Einstellung, Taste H;
// r Rally mit vier und acht Etappen, Gegner; g Etappe ganz fahren: Geist, Wiederholung, Bestzeit, Checkpoints; o Orte (nichts im Weg, überall eine Wegmarke);
// s kein Garbage; b Bildzeit und Ladezeit gegen die Alpen (allein laufen lassen); v Version, Texte, keine Marken
import fs from 'node:fs';
import path from 'node:path';
import './node-three.mjs'; // (t liest js/touchlayout.js in Node)
import { WURZEL, starteSpiel } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k), ALT = path.resolve(arg('--alt') || '../alt-0.15b');
if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const { stand, still, hinein, oeffne } = await import('./m13e-stand.mjs');
let fehler = 0, aktuell = null; const ergebnisse = [], REIHE = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (ok) aktuell.ok++; else { aktuell.rot++; fehler++; } };
const AUTOS = ['rt4', 'delto', 'escorta', 'l073', 'imprexa'], B = 'm15-browser.js', lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), f1 = (x) => x.toFixed(1), median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const zugleich = async (liste, k, f) => { const l = [...liste]; await Promise.all(Array.from({ length: k }, async () => { while (l.length) await f(l.shift()); })); };

if (teil('f')) REIHE.push(async () => {
  titel('(f) Alpen, Finnland und Skigebiet fahren bit-gleich zu 0.15b (jeder Rechenschritt)');
  const F = ['alpen', 'finnland', 'skigebiet'].flatMap((strecke, i) => [...AUTOS.map((auto) => ({ strecke, auto, wetter: 'trocken' })), { strecke, auto: AUTOS[i], wetter: 'regen' }, { strecke, auto: AUTOS[i + 2], wetter: 'regen' }]).filter((f) => !arg('--strecken') || arg('--strecken').split(',').includes(f.strecke));
  await zugleich(F, 2, async (f) => { const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await still(`strecke=${f.strecke}&aufloesung=320x180&baeume=aus`, { wurzel }), x = await s.ruf('fahre', { stil: 'flott', auto: f.auto, wetter: f.wetter, skifahrer: true }, B); x.f = s.fehler; await s.schliessen(); return x; }));
    melde(r[0].hash === r[1].hash && r[0].schritte === r[1].schritte && !r[0].f.length, `${f.strecke}, ${f.auto}, ${f.wetter}: ${r[0].schritte} Schritte, ${r[0].zeit.toFixed(2)} s, Fingerabdruck ${r[0].hash === r[1].hash ? 'gleich' : 'ANDERS'} ${r[0].f.slice(0, 1)}`); });
});

if (teil('w')) REIHE.push(async () => {
  titel('(w) Alte Strecken und Fahrmodell: Dateien und Werte wie 0.15b');
  for (const d of ['strecken/alpen.js', 'strecken/finnland.js', 'strecken/skigebiet.js', 'js/physics.js', 'js/kollision.js', 'js/getriebe.js', 'js/sprung.js', 'js/wand.js', 'js/track.js', 'js/netz.js', 'js/geistcode.js', 'js/geistspeicher.js', 'js/geistdatei.js', 'js/aufnahme.js']) if (lies(WURZEL, d) !== lies(ALT, d)) melde(false, `${d} ist anders`);
  melde(true, 'Strecken, Physik, Kollision, Getriebe, Sprung, Netz, Geister: Zeichen für Zeichen gleich');
  const [N, A] = await Promise.all([WURZEL, ALT].map((w) => import(`file://${w}/js/config.js`))), P = (o) => JSON.stringify(o), C = N.CONFIG, D = A.CONFIG;
  for (const k of ['asphalt', 'bankett', 'gras', 'schotter', 'wiesenweg', 'schnee', 'eis', 'tiefschnee']) if (P(C.untergrund[k]) !== P(D.untergrund[k])) melde(false, `untergrund.${k}`);
  for (const k of ['regen', 'schneesturm']) if (P(C.wetter.boden[k]) !== P(D.wetter.boden[k]) || P(C.wetter.aussehen[k]) !== P(D.wetter.aussehen[k])) melde(false, `wetter ${k}`);
  for (const s of ['alpen', 'finnland', 'skigebiet']) for (const k of ['anker', 'autoZeiten', 'nass', 'anteile']) if (P(C.rally[k][s]) !== P(D.rally[k][s])) melde(false, `rally.${k}.${s}`);
  melde(P(C.auto) === P(D.auto) && P(C.kollision) === P(D.kollision) && P(C.sprung) === P(D.sprung) && C.staub.max === D.staub.max, 'Untergrund, Wetter, Auto, Kollision, Sprung, Gegnerzeiten der drei alten Strecken unverändert');
});

if (teil('a')) REIHE.push(async () => {
  titel('(a) Gespeichertes aus 0.15b: Bestzeiten, Geister, Dateien, Sicherung, Einstellungen, Rally-Bestenliste, laufende Rally');
  const lager = {}, dateien = [];
  await zugleich([['alpen', 'delto'], ['finnland', 'imprexa'], ['skigebiet', 'rt4']], 3, async ([strecke, auto]) => {
    const s = await still(`strecke=${strecke}&aufloesung=320x180&baeume=aus`, { wurzel: ALT }); await s.ruf('fahre', { stil: 'flott', auto }, B);
    const x = await s.page.evaluate(async () => { const A = window.__alpineRally; A.geistFertig(); const D = await import('/js/geistdatei.js'), E = await import('/js/einstellungen.js'), G = A.GS, g = G.lade(G.namen('alpineRally.geist:').find((n) => !n.endsWith('letzter'))); E.setze('knopfGroesse', 'gross'); E.setze('paceNotesX', 1); localStorage.setItem('alpineRally.rallyBesten', JSON.stringify({ '3-mittel': [{ gesamt: 52000, rang: 2, auto: 'delto', datum: '2026-12-01T10:00:00.000Z' }], '6-schwer': [{ gesamt: 99000, rang: 5, auto: 'rt4', datum: '2026-12-02T10:00:00.000Z' }] })); return { lager: { ...localStorage }, datei: D.geistText(g), sicherung: D.sicherungText(), etappe: g.etappe, zeit: g.zeit }; });
    dateien.push({ strecke, auto, ...x }); Object.assign(lager, Object.fromEntries(Object.entries(x.lager).filter(([k]) => !k.includes('bestzeit')))); const o = lager['alpineRally.bestzeiten2'] ? JSON.parse(lager['alpineRally.bestzeiten2']) : {}; lager['alpineRally.bestzeiten2'] = JSON.stringify({ ...o, ...JSON.parse(x.lager['alpineRally.bestzeiten2']) }); await s.schliessen(); });
  await zugleich(dateien, 3, async (d) => { const s = await still(`strecke=${d.strecke}&aufloesung=320x180&baeume=aus`); await s.page.evaluate((l) => { localStorage.clear(); for (const k in l) localStorage.setItem(k, l[k]); }, lager); await s.page.reload(); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 90000 });
    const r = await s.page.evaluate(async (d) => { const A = window.__alpineRally, G = A.GS, D = await import('/js/geistdatei.js'), BZ = await import('/js/bestzeiten.js'), RL = await import('/js/rally.js'), aus = {}; A.anhalten = true; aus.best = BZ.ladeBestzeiten(d.etappe, d.auto).map((x) => x.zeit); const g = G.bester(d.etappe, d.auto, 0); aus.geist = g && g.zeit; aus.offen = !!(g && G.oeffne(g)); aus.e = [A.einstellungen.knopfGroesse, A.einstellungen.hudAn]; aus.rb = [RL.ladeBeste(3, 'mittel').length, RL.ladeBeste(6, 'schwer').length, RL.bestenLaengen().join()]; localStorage.clear(); const f = await D.verarbeite(d.datei), si = await D.verarbeite(d.sicherung); aus.datei = [f.ok, f.grund, si.ok, si.grund]; return aus; }, d);
    melde(Math.abs(r.best[0] - d.zeit) < 0.001 && Math.abs(r.geist - d.zeit) < 0.001 && r.offen, `${d.strecke}, ${d.auto}: Bestzeit ${d.zeit.toFixed(2)} und Geist da`); melde(r.datei[0] && r.datei[2], `${d.strecke}: Geist-Datei und Sicherung geladen ${r.datei}`); melde(r.e[0] === 'gross' && r.e[1] === true && r.rb[0] === 1 && r.rb[1] === 1 && r.rb[2] === '4,8,3,6', `Einstellungen da, HUD an, Rally-Bestenlisten 3 und 6 noch zu sehen (${r.rb[2]})`); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 1)}`); await s.schliessen(); });
  // laufende Rallys: der Plan stammt aus 0.15b (Knoten rechnet mit dem alten Code)
  const RA = await import(`file://${ALT}/js/rally.js`), RN = await import('../js/rally.js');
  for (const [laenge, n] of [[3, 1], [6, 2], [6, 5]]) { const r = RA.neueRally({ laenge, stufe: 'mittel', auto: 'delto', seed: 4711 + n }); r.phase = 'stand'; r.nr = n - 1; r.zeiten = r.etappen.slice(0, n).map((e, i) => ({ zeit: 17000 + i * 900, strafe: 0 })); r.schmutzZiel = { menge: 0.4, r: 0.2, g: 0.1, b: 0.1, hoch: false };
    const text = JSON.stringify(r), j = JSON.parse(text), ta = JSON.stringify(RA.tabelle(JSON.parse(text))), tn = JSON.stringify(RN.tabelle(j)); melde(RN.gueltig(j) && ta === tn, `Rally mit ${laenge} Etappen nach ${n}: gültig, Zwischenstand auf die Hundertstel gleich`);
    const h = await hinein(j, { adresse: 'aufloesung=320x180' }); const w = await h.A(() => { const R = window.__alpineRally.rallyF.rally; return [R.laenge, R.nr, R.etappen.length]; }); melde(w[0] === laenge && w[1] === n - 1 && !h.fehler.length, `... im Spiel fortgesetzt: Etappe ${w[1] + 1} von ${w[0]} ${h.fehler.slice(0, 1)}`); await h.schliessen(); }
});

if (teil('d')) REIHE.push(async () => {
  titel('(d) Tiefsand: langsam voran, schnell stark gebremst, keine Strafe, niemand bleibt stecken, Hinterradantrieb gleich gut');
  await zugleich(AUTOS, 3, async (auto) => { const s = await still(`strecke=sierra&aufloesung=320x180&baeume=aus&auto=${auto}`);
    const r = await s.page.evaluate(() => { const A = window.__alpineRally, P = A.physik, S = A.strecke, W = A.welt, aus = { arten: {} }; A.start({ countdown: false }); A.rennen.zustand = 'laeuft'; const E = (gas, bremse = 0, lenkung = 0) => ({ gas, bremse, lenkung, handbremse: false });
      const setze = (m, lat, dreh, kmh) => { A.setzeAuf(m, lat); A.rennen.naechsterCp = A.checkpoints.length; const p = S.punktBei(m), w = Math.atan2(p.tx, p.tz) + dreh; P.richtung = w; P.vx = Math.sin(w) * kmh / 3.6; P.vz = Math.cos(w) * kmh / 3.6; P.vVor = kmh / 3.6; };
      const lauf = (sek, e) => { for (let i = 0; i < sek * 120; i++) A.physikSchritt(A.SCHRITT, e); };
      setze(2300, 22, 0, 0); lauf(6, E(1)); aus.fahrt = P.tempo * 3.6; aus.art = A.untergrund;
      setze(2300, 22, 0, 160); lauf(1, E(1)); aus.nach1 = P.tempo * 3.6; lauf(1, E(1)); aus.nach2 = P.tempo * 3.6; aus.strafe = A.wand.strafeRest;
      setze(2300, 24, 0, 0); const x0 = P.x, z0 = P.z; lauf(3, E(0, 1)); aus.rueck = Math.hypot(P.x - x0, P.z - z0);
      // aus dem Stand zurück auf die Strasse, an vielen Stellen, beide Seiten, mit Bäumen im Weg nur die Stelle verschieben
      aus.fest = []; let zahl = 0; for (let m = 120; m < S.zielS - 60; m += 97) for (const sd of [-1, 1]) { let frei = false, lat = 0; for (lat = 16; lat > 9 && !frei; lat -= 1.5) { const p = S.punktBei(m); /* (hinter einer Mauer oder einem Absperrband kommt man nur aussen herum oder mit R zurück: diese Stellen zählen nicht) */ frei = Array.from({ length: Math.ceil(lat - 4) + 1 }, (_, i) => i).every((q) => A.kollision.frei(p.x - p.tz * sd * (lat - q), p.z + p.tx * sd * (lat - q), 1.2)); if (frei) break; } if (!frei) continue; const art = W.bodenBei(S.punktBei(m).x - S.punktBei(m).tz * sd * lat, S.punktBei(m).z + S.punktBei(m).tx * sd * lat).art; aus.arten[art] = (aus.arten[art] || 0) + 1; if (art !== 'tiefsand') continue;
        setze(m, sd * lat, sd * Math.PI / 2, 0); let ok = false; for (let i = 0; i < 8 * 120 && !ok; i++) { A.physikSchritt(A.SCHRITT, E(1)); ok = Math.abs(S.abfrage(P.x, P.z, {}).seite) < 4; } zahl++; if (!ok) aus.fest.push([m, sd]); } aus.zahl = zahl;
      setze(2300, 22, 0, 40); for (let i = 0; i < 60; i++) { A.physikSchritt(A.SCHRITT, E(1)); } return aus; });
    melde(r.art === 'tiefsand' && r.fahrt > 22 && r.fahrt < 45, `${auto}: Vollgas im Sand ${f1(r.fahrt)} km/h`); melde(r.nach1 < 110 && r.nach2 < 75 && !(r.strafe > 0), `${auto}: 160 km/h in den Sand: nach 1 s ${f1(r.nach1)}, nach 2 s ${f1(r.nach2)} km/h, keine Motor-Strafe`); melde(r.rueck > 6, `${auto}: rückwärts frei (${f1(r.rueck)} m in 3 s)`); melde(r.zahl > 60 && !r.fest.length, `${auto}: ${r.zahl} Stellen neben der Strasse, überall aus dem Stand zurück ${r.fest.slice(0, 4).join(' ')}`); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 1)}`); await s.schliessen(); });
});

if (teil('u')) REIHE.push(async () => {
  titel('(u) Sandsturm: Name, Griff, Sicht, keine Wischer, Pfützen, Gischt, Blitze');
  const s = await still('strecke=sierra&aufloesung=320x180&wetter=regen', { uhr: true });
  const r = await s.page.evaluate(async () => { const A = window.__alpineRally, W = await import('/js/wetter.js'), T = await import('/js/texte.js'), C = A.CONFIG, aus = {}; aus.art = W.NASS_ART; aus.eintrag = W.wetter.eintrag; aus.text = T.TEXTE['wetter.sandsturm']; aus.griff = ['asphalt', 'schotter', 'tiefsand'].map((k) => +(W.wetter.boden(k).grip / C.untergrund[k].grip).toFixed(2)); aus.sicht = C.wetter.aussehen.sandsturm.tag.sicht[1]; aus.nebel = A.szene.fog.far;
    aus.pf = A.regen.pfuetzen; aus.koerner = A.regen.tropfen.visible; aus.schwaden = A.regen.schwaden.visible; A.anhalten = false; A.start({ countdown: false }); A.kams.setze('cockpit', false); A.testEingabe = { gas: 1 }; window.__bild(60 * 45); aus.blitze = A.regen.blitze; aus.gischt = A.gischt ? A.gischt.zustand.aktiv : 0; aus.scheibe = A.autoModell.innenraum.scheibe.mesh.visible; aus.sekunden = A.rennen.zeit; A.wetterSetzen('trocken'); aus.weg = !A.regen.tropfen.visible && !A.regen.schwaden.visible; return aus; });
  melde(r.art === 'sandsturm' && r.eintrag === 'sandsturm' && r.text.de === 'SANDSTURM', `Wetter ${r.art}, Text ${r.text.de} / ${r.text.en}`); melde(r.griff.every((g) => g < 1 && g > 0.85), `Griff mal ${r.griff.join(', ')} (Asphalt, Schotter, Tiefsand)`); melde(r.nebel < 300, `Sicht ${r.nebel} m`); melde(r.koerner && r.schwaden && r.weg, 'Sandkörner und Schwaden da, trocken wieder weg'); melde(r.pf === null && r.blitze === 0 && !r.gischt && !r.scheibe, `in ${f1(r.sekunden)} s Fahrt: keine Pfützen, Blitze, Gischt, keine Tropfen und Wischer im Cockpit`); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 1)}`); await s.schliessen();
  const BZ = lies(WURZEL, 'js/bestzeiten.js'); melde(BZ.includes("'sandsturm'"), 'Bestzeiten kennen den Sandsturm');
});

if (teil('j')) REIHE.push(async () => {
  titel('(j) Sprünge: jedes Auto, 40 bis 190 km/h, Landung auf der Strasse, nie schneller als ohne Sprung');
  const { spruenge } = await import('./m16a-spruenge.mjs'), e = await spruenge(), D = (await import('../strecken/sierra.js')).default;
  melde(D.sprung.length === 6 /* (M16b: Landsprung) */, `${D.sprung.length} Sprünge: ${D.sprung.map((q) => `${q.name} ${q.s} m`).join(', ')}`);
  for (const a of AUTOS) { const f = e[a].fluege, neben = f.filter((x) => Math.abs(x.seite) > 3 || x.danach > 4.2), gr = f.filter((x) => x.name === 'RIESENSPRUNG'), bei = (n, v) => (f.find((x) => x.name === n && x.v === v) || {}).weite;
    melde(f.length > 55 && !neben.length, `${a}: ${f.length} Sprünge, alle auf der Strasse gelandet und geblieben ${neben.slice(0, 3).map((x) => `${x.name}@${x.v}`).join(' ')}`); melde(bei('RIESENSPRUNG', 150) > 50 && Math.max(...gr.map((x) => x.verlust)) < 26, `${a}: Riesensprung ${bei('RIESENSPRUNG', 150)} m bei 150, ${bei('RIESENSPRUNG', 170)} m bei 170 km/h, höchstens ${Math.max(...gr.map((x) => x.verlust))} % Tempo weg`);
    const m = e[a].vergleich; melde(m.every((x) => x.mehr >= 0), `${a}: Sprung kostet ${Math.min(...m.map((x) => x.mehr))} bis ${Math.max(...m.map((x) => x.mehr))} s ${m.filter((x) => x.mehr < 0).map((x) => `${x.name}@${x.v} ${x.mehr}`).join(' ')}`); }
});

if (teil('k')) REIHE.push(async () => {
  titel('(k) Abkürzen bringt nie Zeit: gerade durch den Sand, neben den weiten Kurven');
  const { sandAbkuerzungen } = await import('./sand-abkuerzungen.mjs'), r = await sandAbkuerzungen({ auto: 'rt4', strecke: 'sierra' }); melde(!r.beste.some((x) => x.gewinn > 0) && r.linien > 50000, `${r.linien} Linien quer durch den Sand gerechnet, keine schneller; knappste ${r.beste.slice(0, 2).map((x) => `${x.a}–${x.b} m ${x.gewinn} s`).join(', ') || 'mehr als 1.5 s langsamer'}`);
  // echte Physik: jede Kurve so weit innen gefahren, dass die Räder im Sand sind (3, 5, 8 m neben dem Bankett), gleiches Anfangstempo
  await zugleich(['rt4', 'escorta'], 2, async (auto) => { const s = await still(`strecke=sierra&aufloesung=320x180&baeume=aus&auto=${auto}`); const l = await s.page.evaluate(async () => { const T = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, S = A.strecke, P = A.physik, K = (await import('/strecken/sierra.js')).default.erzeugt.kurvenTempo.kurven, aus = [], q = {}; A.start({ countdown: false }); A.rennen.zustand = 'laeuft';
      const basis = T.bauePfad(A, Array.from(S.px), Array.from(S.pz), T.PROFILE.flott);
      const lauf = (pfad, a, b, v0) => { A.setzeAuf(a); A.rennen.naechsterCp = A.checkpoints.length; const p = S.punktBei(a); P.vx = p.tx * v0; P.vz = p.tz * v0; P.vVor = v0; let idx = Math.max(0, a - 3), t = 0; while (t < 60) { idx = T.naechster(pfad, P.x, P.z, idx); A.physikSchritt(A.SCHRITT, T.steuere(A, pfad, idx)); t += A.SCHRITT; if (S.abfrage(P.x, P.z, q).s >= b) return t; } return Infinity; };
      for (const k of K) { const a = Math.max(30, k.von - 60), b = Math.min(S.zielS - 5, k.bis + 90), i = Math.round((k.von + k.bis) / 2), dreh = S.tx[Math.round(k.von)] * S.tz[Math.round(k.bis)] - S.tz[Math.round(k.von)] * S.tx[Math.round(k.bis)], sd = Math.sign(dreh) || 1, v0 = basis.vZiel[a]; const normal = lauf(basis, a, b, v0); let beste = Infinity, wo = 0;
        for (const d of [3, 5, 8]) { const hb = A.netz.halbBei(i) + 2, X = Array.from(S.px), Z = Array.from(S.pz), l2 = (k.bis - k.von) / 2 + 25; for (let j = a; j < b; j++) { const w = Math.max(0, 1 - Math.abs(j - i) / l2), o = sd * (hb + d) * w * w * (3 - 2 * w); X[j] -= S.tz[j] * o; Z[j] += S.tx[j] * o; } const pf = T.bauePfad(A, X, Z, T.PROFILE.flott), t = lauf({ ...pf, vZiel: pf.vZiel.map((v, n) => Math.max(v, basis.vZiel[n] || 0)) }, a, b, v0); if (t < beste) { beste = t; wo = d; } }
        aus.push([k.von, +normal.toFixed(2), +(beste - normal).toFixed(2), wo]); } return aus; });
    const schnell = l.filter((x) => x[2] < -0.05); melde(!schnell.length && l.length > 15, `${auto}: ${l.length} Kurven, innen durch den Sand mindestens ${Math.min(...l.map((x) => x[2]))} s langsamer ${schnell.map((x) => x.join('/')).join(' ')}`); await s.schliessen(); });
});

if (teil('t')) REIHE.push(async () => {
  titel('(t) Touch-Anordnung: 270 Fenster gerechnet, NOTES und LICHT weg, SELECT und START spiegelbildlich, alles andere wie 0.15b');
  const N = await import('../js/touchlayout.js'), A = await import(`file://${ALT}/js/touchlayout.js`), gl = (a, b) => JSON.stringify(a) === JSON.stringify(b), auf = (a, b) => a.x < b.x + b.b - 0.01 && a.x + a.b > b.x + 0.01 && a.y < b.y + b.h - 0.01 && a.y + a.h > b.y + 0.01; let n = 0, klein = 99; const rot = [];
  for (const [W, H] of [[402, 874], [375, 667], [320, 568], [390, 844], [360, 640], [768, 1024], [874, 402], [667, 375], [568, 320], [844, 390], [640, 360], [1024, 768], [1180, 820], [915, 412], [800, 600], [480, 320], [1280, 720]]) for (const S of [{ o: 0, r: 0, u: 0, l: 0 }, { o: 59, r: 0, u: 34, l: 0 }, { o: 0, r: 59, u: 21, l: 59 }, { o: 0, r: 0, u: 21, l: 47 }]) for (const faktor of [0.85, 1, 1.2]) for (const gespiegelt of [false, true]) {
    if ((S.o && H <= W) || (S.l && H > W)) continue; const L = N.berechneLayout(W, H, S, { faktor, gespiegelt }), M = A.berechneLayout(W, H, S, { faktor, gespiegelt }), E = Object.entries(L.el), w = `${W}x${H} ${faktor}${gespiegelt ? ' gespiegelt' : ''}`; n++;
    if (!['dpad', 'a', 'b', 'l', 'r', 'kamera'].every((k) => gl(L.el[k], M.el[k])) || !gl(L.bild, M.bild) || !gl(L.flaeche, M.flaeche)) rot.push(`${w}: etwas anderes hat sich bewegt`); if (E.length !== 8) rot.push(`${w}: ${Object.keys(L.el)}`);
    for (const k of ['select', 'start']) { const e = L.el[k]; klein = Math.min(klein, e.h, e.b); if (e.x < Math.max(4, S.l) - 0.01 || e.x + e.b > W - Math.max(4, S.r) + 0.01 || e.y + e.h > H - S.u + 0.01 || auf(e, L.bild) || E.some(([m, o]) => m !== k && auf(e, o))) rot.push(`${w}: ${k} liegt falsch`); } const a = L.el.select, b = L.el.start; if (Math.abs(a.y - b.y) > 0.01 || Math.abs(a.b - b.b) > 0.01) rot.push(`${w}: ungleich`);
    if (L.format === 'hoch' && Math.abs(a.x + a.b / 2 + b.x + b.b / 2 - W) > 0.1) rot.push(`${w}: nicht in der Mitte`); }
  melde(!rot.length && n > 250, `${n} Layouts, kleinste Trefferfläche ${klein} ${rot.slice(0, 4).join('; ')}`);
});

if (teil('h')) REIHE.push(async () => {
  titel('(h) Handy (nur emuliert): SELECT = Licht, HUD-Einstellung = Taste H, bleibt nach dem Neuladen');
  const s = await starteSpiel({ breite: 874, hoehe: 402, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, auto: '' }), los = async (q) => { await s.page.goto(`${s.url}/index.html${q}`); await s.page.waitForFunction(() => window.__alpineRally && window.__alpineRally.touch, null, { timeout: 90000 }); };
  await los('?menue=aus&ton=aus'); await s.page.evaluate(() => window.__alpineRally.start({ countdown: false })); const lies2 = () => s.page.evaluate(() => { const A = window.__alpineRally; return { hud: A.hudSchalter.an, licht: A.lampen.licht, e: A.einstellungen.hudAn, notes: A.paceNotes.anzeige.an, knoepfe: [...document.querySelectorAll('.touch-knopf')].map((c) => c.className.replace('touch-knopf touch-', '')) }; });
  const v = await lies2(), e = await s.page.evaluate(() => window.__alpineRally.touch.layoutJetzt.el.select), l = [v.licht]; for (let i = 0; i < 3; i++) { await s.page.touchscreen.tap(e.x + e.b / 2, e.y + e.h / 2); await s.page.waitForTimeout(400); l.push((await lies2()).licht); }
  const w = await lies2(); melde(l.slice(1).sort().join() === 'abblend,aus,fern' && l[3] === l[0], `SELECT: ${l.join(' → ')}`); melde(w.hud === v.hud && w.notes === v.notes, 'HUD und Pace-Notes bleiben dabei'); melde(v.knoepfe.sort().join() === 'a,b,dpad,kamera,l,r,select,start', `Knöpfe: ${v.knoepfe.join(', ')}`);
  await s.page.keyboard.press('KeyH'); await s.page.waitForTimeout(400); const h = await lies2(); melde(!h.hud && !h.e, 'Taste H: HUD aus, Einstellung aus'); await los('?menue=aus&ton=aus&strecke=sierra'); const n = await lies2(); melde(!n.hud, 'neu geladen (andere Etappe): HUD bleibt aus');
  const z = await s.page.evaluate(() => { const A = window.__alpineRally, l = A.seiten.einstGrafik.eintraege, i = l.findIndex((x) => x.text === 'einst.hudAn'); l[i].setzen(true); return [i >= 0, l[i + 1].text, A.hudSchalter.an, (l[i].hinweis || (() => ''))()]; }); melde(z[0] && z[1] === 'einst.hudGroesse' && z[2], `Einstellung HUD vor HUD-GRÖSSE, schaltet sofort (${z[3]})`); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 1)}`); await s.schliessen();
});

if (teil('r')) REIHE.push(async () => {
  titel('(r) Rally: Pläne mit vier und acht Etappen, Gegnerzeiten auf der Sierra');
  const RL = await import('../js/rally.js'), G = await import('../js/gegner.js'), { CONFIG } = await import('../js/config.js'), rot = []; let sierra = 0;
  for (let seed = 1; seed <= 1500; seed++) for (const laenge of [4, 8]) { const p = RL.wuerflePlan(seed, laenge), z = {}; p.forEach((e) => { (z[e.strecke] ||= []).push(e); }); if (p.length !== laenge || Object.keys(z).length !== 4 || Object.values(z).some((l) => l.length !== laenge / 4) || p.some((e, i) => i && e.strecke === p[i - 1].strecke) || (laenge === 4 ? new Set(p.map((e) => e.zeit)).size !== 4 : Object.values(z).some(([a, b]) => a.zeit === b.zeit || a.wetter === b.wetter))) rot.push(`${seed}/${laenge}`); }
  melde(!rot.length, `3000 Pläne: jede Strecke gleich oft, nie zweimal hintereinander, Zeiten und Wetter gemischt ${rot.slice(0, 3)}`);
  const alle = []; for (let seed = 1; seed <= 300; seed++) for (const auto of ['rt4', 'l073']) { const r = RL.neueRally({ laenge: 4, stufe: 'mittel', auto, seed }); r.etappen.forEach((e, nr) => { if (e.strecke !== 'sierra') return; sierra++; const l = G.etappenZeiten(r, nr); alle.push(Math.min(...l.map((x) => x.zeit)) / 100 / G.ankerZeit(e, auto) / CONFIG.rally.stufen.mittel); if (l.some((x) => !(x.zeit > 0) || x.cps.length !== 5 || x.cps.some((c, i) => !(c > (i ? x.cps[i - 1] : 0)) || c >= x.zeit))) rot.push(`Gegner ${seed}`); }); }
  melde(!rot.length && Math.min(...alle) > 0.985 && Math.max(...alle) < 1.05, `${sierra} Etappen auf der Sierra: Zwischenzeiten steigen, der Schnellste liegt ${f1((Math.min(...alle) - 1) * 100)} bis ${f1((Math.max(...alle) - 1) * 100)} % neben dem Anker (${CONFIG.rally.anker.sierra.zeit} s, vorläufig)`);
  const { nassArtVon } = await import('../js/strecken.js'); melde(['alpen', 'finnland', 'skigebiet', 'sierra'].map(nassArtVon).join() === 'regen,regen,schneesturm,sandsturm', 'Wetter-Namen im Register');
  // eine ganze Rally mit dem Probeschalter: vier Etappen, zwischendurch Neuladen
  const s = await oeffne('aufloesung=320x180&rallyprobe=1', {}); await s.laden(); await s.warte('titel'); await s.A(() => { const A = window.__alpineRally; A.zumMenue(); A.rallyF.neu(4, 'mittel'); }); const weg = [];
  for (let k = 0; k < 4; k++) { if (k === 0) { await s.warte('rallyPlan'); await s.A(() => window.__alpineRally.rallyF.planGesehen()); } await s.warte('rallyVorschau'); weg.push(await s.A(() => { const A = window.__alpineRally; return `${A.STRECKE ? A.STRECKE.id : A.rallyF.rally.etappen[A.rallyF.rally.nr].strecke}`; })); await s.A(() => { const A = window.__alpineRally, F = A.rallyF, R = F.rally; F.rally.begonnen = true; const c = 26000; const RLx = R; F.imZiel ? F.imZiel(c / 100) : 0; F.weiterNachZiel(); }); if (k < 3) { await s.warte('rallyStand'); await s.A(() => { const F = window.__alpineRally.rallyF; F.weiterNachStand(); if (F.rally.phase === 'service') F.naechste(); }); } }
  await s.warte('rallyEhrung'); melde(weg.length === 4 && new Set(weg).size === 4 && !s.fehler.length, `ganze Probe-Rally: ${weg.join(' → ')} → Siegerehrung ${s.fehler.slice(0, 1)}`); await s.schliessen();
});

if (teil('g')) REIHE.push(async () => {
  titel('(g) Ganze Etappe: Checkpoints, Bestzeit, Geist, Wiederholung bis ins Ziel (alle fünf Autos, dazu Sandsturm)');
  await zugleich([...AUTOS.map((a) => [a, 'trocken']), ['delto', 'regen']], 3, async ([auto, wetter]) => { const s = await still('strecke=sierra&aufloesung=320x180&baeume=aus'); const x = await s.ruf('fahre', { stil: auto === 'l073' ? 'vorsichtig' : 'flott', auto, wetter, spur: true }, B);
    const r = await s.page.evaluate(async () => { const A = window.__alpineRally, G = A.GS, BZ = await import('/js/bestzeiten.js'), v = performance.now(); A.geistFertig(); const g = G.lade(G.namen('alpineRally.geist:').find((n) => !n.endsWith('letzter'))), l = g && G.oeffne(g), o = {}, b = BZ.ladeBestzeiten('sierra-r2', g.auto) /* (M16b: neuer Verlauf) */[0]; l.bei(g.fahrt, o); return { zeit: g.zeit, cps: g.cps, zeichen: g.daten.length, takt: g.takt, ende: A.strecke.abfrage(o.x, o.z, {}).s - A.strecke.zielS, b: b && b.zeit, wetter: b && b.wetter, spur: b && b.spur && b.spur.length, brauchbar: A.aufnahme.brauchbar, tempo: b && b.hoechstTempo * 3.6, name: G.namen('alpineRally.geist:').find((n) => !n.endsWith('letzter')) }; });
    const ge = await s.ruf('genau', { name: r.name }, B); melde(x.ziel === 'ziel' && r.cps.length === 5 && r.cps.every((c, i) => c > (i ? r.cps[i - 1] : 0)) && Math.abs(r.b - x.zeit) < 0.02, `${auto} ${wetter}: ${Math.floor(x.zeit / 60)}:${(x.zeit % 60).toFixed(2).padStart(5, '0')}, 5 Checkpoints, Bestzeit gespeichert (${r.wetter || 'trocken'}, Spitze ${f1(r.tempo)} km/h, Spur ${r.spur})`); melde(Math.abs(r.ende) < 1 && ge.max < 12 && r.brauchbar, `... Geist bis ins Ziel (${f1(r.ende)} m daneben, höchstens ${f1(ge.max)} cm Fehler, ${r.zeichen} Zeichen, ${r.takt} Stellen je s), Wiederholung bereit`); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 1)}`); await s.schliessen(); });
});

if (teil('o')) REIHE.push(async () => {
  titel('(o) Orte: Strasse frei, überall eine Wegmarke, keine Kühe, Tannen, Alphütten');
  const s = await still('strecke=sierra&aufloesung=320x180'), r = await s.page.evaluate(() => { const A = window.__alpineRally, S = A.strecke, T = A.tafelberge.orte, aus = { imWeg: [], leer: 0, zahl: 0, nah: [] }, q = {}, H = [...A.pflanzen.hindernisse, ...A.leben.hindernisse, ...A.fangnetze.hindernisse, ...A.felsgruppen.hindernisse]; for (const h of H) { S.abfrage(h.x, h.z, q); const frei = A.netz.halbBei(q.s) + 2; if (q.abstand - h.r < frei - 0.05 && q.s > 30 && q.s < S.zielS) aus.imWeg.push([Math.round(q.s), +(q.abstand - h.r).toFixed(1), h.art || h.rand || (h.fan ? 'fan' : '?')]); }
    for (let m = 0; m < S.laenge; m += 40) { const p = S.punktBei(m); let da = false; for (const o of T) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < 1100 && Math.acos((dx * p.tx + dz * p.tz) / d) < 0.75 && Math.atan2(o.hoehe, d) > 0.05) da = true; } aus.zahl++; if (!da) aus.leer++; }
    aus.art = [A.CONFIG.deko.nadelbaum, A.CONFIG.deko.laubbaum, A.CONFIG.deko.haus]; aus.kuehe = A.kuehe ? A.kuehe.kuehe.length : 0; aus.kakteen = A.pflanzen.tannen.length; aus.oliven = A.pflanzen.laubbaeume.length; aus.abgelehnt = A.leben.statistik.abgelehnt; return aus; });
  melde(!r.imWeg.length, `Fahrbahn und Bankett frei ${JSON.stringify(r.imWeg.slice(0, 5))}`); melde(r.leer === 0, `an ${r.zahl} Stellen (alle 40 m) steht vorne ein Tafelberg, eine Rippe oder eine Nadel (leer: ${r.leer})`); melde(r.kuehe === 0 && r.art.join() === 'kakteen,olive,finca' && r.kakteen > 1000 && r.oliven > 500, `${r.kakteen} Kakteen, ${r.oliven} Olivenbäume, keine Tiere`); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 1)}`); await s.schliessen();
});

if (teil('s')) REIHE.push(async () => {
  titel('(s) Kein Garbage pro Bild auf der Sierra: trocken und im Sandsturm');
  await zugleich(['', '&wetter=regen'], 2, async (w) => { const s = await still(`strecke=sierra&aufloesung=320x180${w}`, { uhr: true }), cdp = await s.page.context().newCDPSession(s.page), heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    await s.page.evaluate(() => { const A = window.__alpineRally; A.anhalten = false; A.start({ countdown: false }); A.testEingabe = { gas: 1 }; window.__bild(900); }); const d = []; let l = await heap(); for (let k = 0; k < 3; k++) { await s.page.evaluate(() => window.__bild(300)); const n = await heap(); d.push((n - l) / 1000); l = n; } await s.schliessen(); melde(d[2] < 70 && d[1] < 130, `${w ? 'Sandsturm' : 'trocken'}: Zuwachs je 300 Bilder ${d.map((x) => x.toFixed(0)).join(', ')} kB`); });
});

if (teil('b')) REIHE.push(async () => {
  titel('(b) Bildzeit und Ladezeit gegen die Alpen (640x360, Software-Grafik, abwechselnd, allein laufen lassen)');
  const ST = { alpen: [60, 700, 1500, 2300, 3200], sierra: [60, 900, 2400, 4080, 5880] }, S = {}; for (const k of ['alpen', 'sierra']) S[k] = await still(`strecke=${k}&aufloesung=640x360`, { uhr: true });
  const miss = (k, wetter, zeit, kamera) => S[k].page.evaluate(([ST2, w, z, ka]) => { const A = window.__alpineRally, gl = A.renderer.getContext(), px = new Uint8Array(4), uhr = () => Performance.prototype.now.call(performance), out = []; A.anhalten = false; A.tageszeit.setze(z); A.wetterSetzen(w); let calls = 0, dreiecke = 0; for (const s of ST2) { A.start({ countdown: false }); A.kams.setze(ka, false); A.setzeAuf(s); A.kameraSofort(); A.testEingabe = { gas: 0, bremse: 1 }; window.__bild(4); const t = []; for (let i = 0; i < 7; i++) { const t0 = uhr(); window.__bild(1); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(uhr() - t0); } t.sort((a, b) => a - b); out.push(t[3]); calls = Math.max(calls, A.szeneInfo.calls); dreiecke = Math.max(dreiecke, A.szeneInfo.dreiecke); } return { ms: out.reduce((a, b) => a + b, 0) / out.length, calls, dreiecke }; }, [ST[k], wetter, zeit, kamera]);
  for (const [w, z, ka, max] of [['trocken', 'tag', 'heck', 1.1], ['trocken', 'tag', 'cockpit', 1.15], ['trocken', 'nacht', 'heck', 1.15], ['regen', 'tag', 'heck', 1.15]]) { const a = [], b = []; for (let i = 0; i < 3; i++) { a.push(await miss('alpen', w, z, ka)); b.push(await miss('sierra', w, z, ka)); } const ma = median(a.map((x) => x.ms)), mb = median(b.map((x) => x.ms)); melde(mb <= ma * max + 0.5, `${w === 'regen' ? 'Regen / Sandsturm' : w}, ${z}, ${ka}: Alpen ${f1(ma)} ms (${a[0].calls} Aufrufe, ${Math.round(a[0].dreiecke / 1000)}k Dreiecke), Sierra ${f1(mb)} ms (${b[0].calls}, ${Math.round(b[0].dreiecke / 1000)}k), ${mb >= ma ? '+' : ''}${f1((mb / ma - 1) * 100)} %`); }
  for (const k of ['alpen', 'sierra']) await S[k].schliessen();
  const L = { alpen: [], sierra: [], alt: [] }, seite = async (k, wurzel) => { const s = await starteSpiel({ auto: 'rt4', wurzel }); await s.page.addInitScript(() => { let w; Object.defineProperty(window, '__alpineRally', { configurable: true, get: () => w, set: (v) => { w = v; window.__fertigMs = performance.now(); } }); }); await s.page.goto(`${s.url}/index.html?ton=aus&strecke=${k}`); await s.page.waitForFunction(() => window.__fertigMs, null, { timeout: 90000 }); const ms = await s.page.evaluate(() => window.__fertigMs); await s.schliessen(); return ms; };
  for (let i = 0; i < 5; i++) { L.alpen.push(await seite('alpen', WURZEL)); L.sierra.push(await seite('sierra', WURZEL)); L.alt.push(await seite('alpen', ALT)); } const m = Object.fromEntries(Object.entries(L).map(([k, l]) => [k, median(l)])); melde(m.sierra <= m.alpen * 1.5 && m.alpen <= m.alt * 1.12 + 60, `Ladezeit (Median aus 5): Alpen ${m.alpen.toFixed(0)} ms (0.15b: ${m.alt.toFixed(0)}), Sierra ${m.sierra.toFixed(0)} ms (${((m.sierra / m.alpen - 1) * 100).toFixed(0)} %)`);
});

if (teil('v')) REIHE.push(async () => {
  titel('(v) Version, Streckendatei, Texte, keine echten Marken');
  const { VERSION, CONFIG } = await import('../js/config.js'), { TEXTE } = await import('../js/texte.js'), { pruefeStrecke } = await import('../js/streckenpruefung.js'), D = (await import('../strecken/sierra.js')).default; melde(['0.16a', '0.16b'].includes(VERSION), `Version ${VERSION}`);
  const f = pruefeStrecke(D, { voll: true }); melde(!f.length, `strecken/sierra.js geprüft ${f.slice(0, 2)}`); melde(D.laenge >= 7000 && D.laenge <= 7500 && D.name.de === 'SIERRA SECA' && D.name.en === 'SIERRA SECA' && D.id === 'sierra' && D.etappe === 'sierra' && D.checkpoints.length === 5, `${D.name.de}, ${D.laenge.toFixed(1)} m, ${D.checkpoints.length} Checkpoints`);
  const asphalt = 1 - D.nebenwege.reduce((a, w) => a + w.einmuendung - w.abzweig, 0) / D.laenge; melde(asphalt > 0.28 && asphalt < 0.4 && !D.belagAbschnitte, `Asphalt ${(asphalt * 100).toFixed(0)} %, Wechsel nur an Abzweigen und Einmündungen`);
  melde(!TEXTE['touch.notes'] && !TEXTE['touch.licht'] && Object.values(TEXTE).every((t) => t.de && t.en), 'Texte de und en vollständig, NOTES und LICHT als Knopf weg'); melde(CONFIG.rally.laengen.join() === '4,8' && CONFIG.rally.anteile.sierra.length === D.checkpoints.length, 'Rally 4 und 8 Etappen');
  const marken = /audi|quattro|lancia|ford\b|subaru|impreza|osborne|seat\b|pegaso|michelin|pirelli|coca|repsol|cepsa/i, namen = JSON.stringify(D.beschriftung); melde(!marken.test(namen), `Schilder erfunden: ${D.beschriftung.sponsoren.map((x) => x[0]).join(', ')}`); melde(!/https?:/.test(lies(WURZEL, 'strecken/sierra.js') + lies(WURZEL, 'js/tafelberge.js')), 'keine externen Dateien');
});

for (const f of REIHE) try { await f(); } catch (e) { fehler++; if (aktuell) aktuell.rot++; console.log('FEHLER', e); }
console.log('\nÜbersicht:'); for (const e of ergebnisse) console.log(`${e.rot ? 'ROT  ' : 'grün '} ${e.titel} (${e.ok} ok, ${e.rot} rot)`);
process.exit(fehler ? 1 : 0);
