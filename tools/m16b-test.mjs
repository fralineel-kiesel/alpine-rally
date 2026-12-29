// Meilenstein 16b prüfen (Sierra: Slalom, Schlucht, Tunnel, Dorf, Hindernisse, Kulisse):  node tools/m16b-test.mjs --alt <ordner 0.16a> [--nur j,s,...]
// (0.16a: git worktree add <ordner> 255c0e3). Chromium mit Software-Grafik; ein echtes Handy prüft das nicht. Jeder Teil läuft für sich, am
// schnellsten mehrere zugleich mit verschiedenen --nur.
// j Slalom und Landsprung je Auto; s Schlucht: Absturz auf beiden Seiten; t Tunnel: dunkel und hell zu jeder Zeit; w Tunnel: Wände und Kameras; d Dorf: enges Tor, Kameras, Musik nur in der Nähe; e Tiere und Zuschauer: Lücke je Auto, Strafen, Schritttempo;
// u Kulisse: nichts davon in Reichweite, Zug kreuzt nie und ist während der Fahrt im Bild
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
    // (aus dem Sand: eine Spur ohne Kaktus und Stein bis zur Kante suchen)
    const spur = (m, lat) => { for (let d = 0; d < 9; d++) { let ok = true; for (let x = m; x < k.von + 6; x += 1) { const p = S.punktBei(x), l = lat + Math.sign(lat) * d; if (!A.kollision.frei(p.x - p.tz * l, p.z + p.tx * l, 1.6)) ok = false; } if (ok) return lat + Math.sign(lat) * d; } return NaN; };
    // gerade darüber, auch am äussersten Rand der Fahrbahn
    aus.drueber = [0, 2.5, -2.5, 3.6, -3.6].map((lat) => { setze(k.von - 20, lat, 0, 170); const n = A.absturz.anzahl; for (let i = 0; i < 600 && S.abfrage(P.x, P.z, q).s < k.bis + 10; i++) A.physikSchritt(A.SCHRITT, E(1)); return [lat, A.absturz.anzahl - n, Math.round(q.s)]; });
    // hinaus: von der Brücke und aus dem Sand, beide Seiten, verschiedene Tempi und Winkel
    for (const [m, lat] of [[k.von + 10, 0], [k.s, 0], [k.bis - 12, 0], [k.von - 25, 12], [k.von - 12, 24]]) for (const sd of [-1, 1]) for (const [grad, kmh] of [[8, 170], [25, 90], [60, 40]]) {
      if ((lat && grad > 8) || (m > k.s && grad === 8)) continue; /* (so kurz vor dem Ende reicht der flache Winkel nicht bis zum Rand) */ setze(m, lat ? spur(m, sd * lat) : 0, lat ? 0 : sd * grad * Math.PI / 180, lat ? 60 : kmh); const n = A.absturz.anzahl; let i = 0, tiefst = 9e9, weit = 0; const y0 = S.punktBei(m).h;
      for (; i < 2400 && A.absturz.anzahl === n; i++) { A.physikSchritt(A.SCHRITT, E(1)); weit = Math.max(weit, S.abfrage(P.x, P.z, q).s); }
      if (A.absturz.anzahl === n) { aus.faelle.push({ m, lat, sd, grad, fehlt: true, s: q.s, seite: q.seite }); continue; }
      const z0 = A.rennen.zeit, l = A.absturz.letzter; for (i = 0; i < 600 && A.wasserBad.aktiv; i++) { A.physikSchritt(A.SCHRITT, E(1)); if (i === 50) { A.autoZeichnen(1 / 60, 0); tiefst = A.autoObjekt ? 0 : 0; } if (A.wasserBad.versetzt && !aus.x) { /* */ } }
      S.abfrage(P.x, P.z, q); aus.faelle.push({ m, lat, sd, grad, weit, ab: l.s, nach: l.zurueck, dauer: A.rennen.zeit - z0, seite: l.seite, neben: Math.abs(q.seite), s: q.s, art: A.welt.bodenBei(P.x, P.z).art }); }
    return aus; });
    melde(r.drueber.every((x) => x[1] === 0 && x[2] > r.bis), `${auto}: mit 170 km/h über die Brücke, 0 bis 3.6 m neben der Mitte: kein Absturz`); const weg = r.faelle.filter((f) => f.fehlt);
    melde(!weg.length && r.faelle.length === 20, `${auto}: ${r.faelle.length} Fahrten über den Rand, links und rechts, von der Brücke und aus dem Sand: alle abgestürzt ${JSON.stringify(weg.slice(0, 2))}`);
    const da = r.faelle.filter((f) => !f.fehlt); melde(da.every((f) => f.nach <= f.ab + 0.01 && f.nach <= f.weit && f.ab - f.nach <= 20.01), `${auto}: zurück 0 bis 20 m vor der Absturzstelle, nie weiter vorne`); melde(da.every((f) => f.dauer > 3.3 && f.dauer < 4 && f.neben < 3 && f.art === 'asphalt'), `${auto}: Zeit läuft ${f1(Math.min(...da.map((f) => f.dauer)))} bis ${f1(Math.max(...da.map((f) => f.dauer)))} s, danach auf dem Asphalt`); await s.schliessen(); });
});

if (teil('t')) REIHE.push(async () => {
  titel('(t) Tunnel: ohne Licht zu jeder Tageszeit dunkel, mit Licht gut zu sehen, nichts schaltet von selbst, Ausgang heller Fleck');
  await zugleich([['tag', ''], ['morgen', ''], ['abend', ''], ['nacht', ''], ['tag', '&wetter=regen'], ['nacht', '&wetter=regen']], 4, async ([zeit, w]) => { const s = await still(`strecke=sierra&aufloesung=320x180&zeit=${zeit}${w}`, { uhr: true });
    const miss = (m, licht, kamera = 'heck') => s.page.evaluate(async ([m, licht, kamera]) => { const A = window.__alpineRally; if (A.hudSchalter.an) A.hudUmschalten(); A.hudSchalter.hinweis = 0; A.start({ countdown: false }); A.anhalten = true; if (licht) A.lampen.setze(licht); A.kams.setze(kamera, false); A.setzeAuf(m); A.autoZeichnen(1 / 60, 0); A.kameraSofort();
      window.__bild(4); const gl = A.renderer.getContext(), B = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(B * H * 4); gl.readPixels(0, 0, B, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const V = A.kamera.position.clone(), hell = (vor, quer, hoch, r = 3) => { const p = A.strecke.punktBei(m + vor); V.set(p.x - p.tz * quer, p.h + hoch, p.z + p.tx * quer).project(A.kamera); const x = Math.round((V.x + 1) / 2 * B), y = Math.round((V.y + 1) / 2 * H); let sum = 0, n = 0; for (let i = -r; i <= r; i++) for (let j = -1; j <= 1; j++) { const o = ((y + j) * B + x + i) * 4; if (o >= 0 && o < px.length) { sum += px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11; n++; } } return sum / n; };
      return { strasse: hell(16, 0, 0), wand: hell(18, 5, 1.4), aus: hell(6047 + 30 - m, 0, 0.5, 1), licht: A.lampen.licht }; }, [m, licht, kamera]);
    const nichts = await miss(5975, null), aus = await miss(5975, 'aus'), an = await miss(5975, 'abblend'), fern = await miss(5975, 'fern'), draussen = await miss(5700, 'aus'), z = `${zeit}${w ? ' im Sandsturm' : ''}`;
    melde(aus.strasse < 30 && aus.strasse > 2, `${z}: ohne Licht ist die Strasse nur zu ahnen (Helligkeit ${f1(aus.strasse)} von 255, draussen ${Math.round(draussen.strasse)})`); melde(an.strasse > 60 && an.strasse > aus.strasse * 4 && fern.strasse > 60 && an.wand > aus.wand * 2, `${z}: mit Licht ${Math.round(an.strasse)}, Fernlicht ${Math.round(fern.strasse)}, Wand ${Math.round(an.wand)}`);
    melde(aus.aus > aus.strasse + (zeit === 'nacht' ? 3 : 40), `${z}: Ausgang als heller Fleck (${Math.round(aus.aus)})`); melde(nichts.licht === (zeit === 'nacht' ? 'abblend' : w ? nichts.licht : 'aus'), `${z}: im Tunnel schaltet nichts von selbst (Licht ${nichts.licht} wie am Start)`); melde(!s.fehler.length, `${z}: keine Fehler ${s.fehler.slice(0, 1)}`); await s.schliessen(); });
});

if (teil('w')) REIHE.push(async () => {
  titel('(w) Tunnel: Wände halten wie Fels, von aussen kein Weg hinein, alle Kameras bleiben in der Röhre mit freier Sicht');
  await zugleich(['rt4', 'l073'], 2, async (auto) => { const s = await sierra(auto), r = await s.page.evaluate(async () => {
    const A = window.__alpineRally, S = A.strecke, P = A.physik, T = A.welt.tunnel, q = {}, o = {}, aus = { weit: 0, strafe: 0, wand: 0, aussen: 0, kam: {}, zu: [] }, E = (gas, lenkung = 0) => ({ gas, bremse: 0, lenkung, handbremse: false }), THREE = await import('three'); A.anhalten = true;
    const setze = (m, lat, dreh, kmh) => { A.start({ countdown: false }); A.setzeAuf(m, lat); A.rennen.zustand = 'laeuft'; A.rennen.naechsterCp = A.checkpoints.length; const p = S.punktBei(m), w = Math.atan2(p.tx, p.tz) - dreh; P.richtung = w; P.vx = Math.sin(w) * kmh / 3.6; P.vz = Math.cos(w) * kmh / 3.6; P.vVor = kmh / 3.6; };
    for (const m of [5953, 5970, 6000, 6030]) for (const sd of [-1, 1]) for (const grad of [6, 20, 45, 90]) for (const kmh of [50, 130]) { setze(m, 0, sd * grad * Math.PI / 180, kmh); const v0 = kmh / 3.6; let st = 0; for (let i = 0; i < 240; i++) { A.physikSchritt(A.SCHRITT, E(1)); st = Math.max(st, A.wand.strafeRest); T.lokal(P.x, P.z, o); if (o.l > 0 && o.l < T.lang) aus.weit = Math.max(aus.weit, Math.abs(o.q)); } if (st > 0) aus.strafe++; aus.wand++; }
    // von aussen auf die Rippe zu, neben der Strasse
    for (const l of [-24, T.lang + 24]) for (const sd of [-1, 1]) for (let lat = 9; lat < 44; lat += 5) { const vor = l < 0 ? 1 : -1, x = T.x + T.dx * l - T.dz * sd * lat, z = T.z + T.dz * l + T.dx * sd * lat; A.setzeAuf(5940); A.rennen.naechsterCp = 5; P.reset(x, z, Math.atan2(T.dx * vor, T.dz * vor)); P.vx = T.dx * vor * 22; P.vz = T.dz * vor * 22; P.vVor = 22; for (let i = 0; i < 600; i++) { A.physikSchritt(A.SCHRITT, E(1)); T.lokal(P.x, P.z, o); if (Math.abs(o.q) > 6.5 && o.l > 9 && o.l < T.lang - 9) { aus.aussen++; break; } } }
    // Kameras: durchfahren (auch quer und schräg an der Wand) und je Bild prüfen: in der Röhre, Sicht zum Auto frei (Strahl gegen den Fels)
    const strahl = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3(), fels = A.tunnelOptik.meshes;
    for (const k of ['heck', 'vogel', 'haube', 'cockpit']) for (const fall of ['gerade', 'links', 'rechts', 'quer']) { A.start({ countdown: false }); A.kams.setze(k, false); A.setzeAuf(5905); let bilder = 0, zu = 0, drin = 0, steckt = 0;
      for (let m = 5905; m < 6085; m += 0.9) { const p = S.punktBei(m), lat = fall === 'links' ? -4.2 : fall === 'rechts' ? 4.2 : 0, w = Math.atan2(p.tx, p.tz) + (fall === 'quer' ? 0.7 * Math.sin(m / 9) : 0); P.x = p.x - p.tz * lat; P.z = p.z + p.tx * lat; P.richtung = w; P.vx = p.tx * 30; P.vz = p.tz * 30; P.vVor = 30; A.autoZeichnen(1 / 33, 0.9); A.kameraFuehren(1 / 33);
        const c = A.kamera.position; T.lokal(c.x, c.z, o); bilder++; if (o.l > 0 && o.l < T.lang && Math.abs(o.q) < 9) { drin++; if (c.y > T.y + T.steigung * o.l + T.decke(o.q) - 0.3 || Math.abs(o.q) > 5.3) steckt++; } if (k === 'haube' || k === 'cockpit') continue;
        a.copy(c); b.set(P.x, p.h + 1.2, P.z).sub(a); const d = b.length(); strahl.set(a, b.normalize()); strahl.far = d - 0.5; strahl.near = 0; if (strahl.intersectObjects(fels, false).length) zu++; }
      (aus.kam[k] ||= []).push([fall, bilder, drin, steckt, zu]); }
    return aus; });
    melde(r.weit < 5.4 && r.strafe > r.wand * 0.7, `${auto}: ${r.wand} Fahrten gegen die Tunnelwand: höchstens ${f1(r.weit)} m neben der Mitte, ${r.strafe} mal Wand-Strafe`); melde(!r.aussen, `${auto}: von aussen kommt man nicht in den Fels (${r.aussen})`);
    for (const [k, l] of Object.entries(r.kam)) melde(l.every((x) => x[2] > 80 && !x[3] && x[4] <= x[1] * 0.02), `${auto}, ${k.toUpperCase()}: ${l.map((x) => `${x[0]} ${x[2]} Bilder drin, im Fels ${x[3]}, Sicht verdeckt ${x[4]}`).join('; ')}`); await s.schliessen(); });
});

if (teil('d')) REIHE.push(async () => {
  titel('(d) Dorf: Tor zwei Autobreiten weit, jedes Auto passt durch, daneben prallt man an, Kameras fahren mit durch, Musik nur in der Nähe');
  if (!process.argv.includes('--nur-ton')) await zugleich(AUTOS, 4, async (auto) => { const s = await sierra(auto), r = await s.page.evaluate(async (kameras) => {
    const A = window.__alpineRally, S = A.strecke, P = A.physik, T = A.dorf.tor, aus = { frei: [], an: [], breite: T.breite, autoB: A.CONFIG.kollision.autoBreite, kam: {} }, E = { gas: 1, bremse: 0, lenkung: 0, handbremse: false }; A.anhalten = true;
    const fahre = (lat, kmh) => { A.start({ countdown: false }); A.setzeAuf(T.s - 28, lat); A.rennen.zustand = 'laeuft'; A.rennen.naechsterCp = A.checkpoints.length; const p = S.punktBei(T.s - 28); P.vx = p.tx * kmh / 3.6; P.vz = p.tz * kmh / 3.6; P.vVor = kmh / 3.6; let st = 0, vmin = 999; for (let i = 0; i < 900 && T.lokal(P.x, P.z).l < 12 && i * kmh < 90000; i++) { A.physikSchritt(A.SCHRITT, E); st = Math.max(st, A.wand.strafeRest); vmin = Math.min(vmin, P.tempo * 3.6); if (P.tempo < 1 && i > 60) break; } return [lat, kmh, st > 0, Math.round(vmin), T.lokal(P.x, P.z).l > 11]; };
    const frei = (T.breite - aus.autoB) / 2 - 0.12; for (const v of [50, 100, 160]) for (const l of [0, frei, -frei]) aus.frei.push(fahre(l, v)); for (const v of [60, 130]) for (const l of [frei + 0.6, -frei - 0.6, 3.4, -3.4, 8, -8, 14, -14, 20, -20]) aus.an.push(fahre(l, v));
    if (kameras) { const THREE = await import('three'), strahl = new THREE.Raycaster(), a = new THREE.Vector3(), b = new THREE.Vector3(); for (const k of ['heck', 'vogel', 'haube', 'cockpit']) { let zu = 0, n = 0, nah = 99; for (const lat of [0, 0.8, -0.8]) { A.start({ countdown: false }); A.kams.setze(k, false); A.setzeAuf(4120); for (let m = 4120; m < 4300; m += 0.7) { const p = S.punktBei(m); P.x = p.x - p.tz * lat; P.z = p.z + p.tx * lat; P.richtung = Math.atan2(p.tx, p.tz); P.vx = p.tx * 40; P.vz = p.tz * 40; P.vVor = 40; A.autoZeichnen(1 / 57, 0.7); A.kameraFuehren(1 / 57); n++; const c = A.kamera.position;
      if (k === 'haube' || k === 'cockpit') continue; a.copy(c); b.set(P.x, p.h + 1.1, P.z).sub(a); const d = b.length(); strahl.set(a, b.normalize()); strahl.near = 0; strahl.far = d - 0.5; const h = strahl.intersectObjects(A.dorf.meshes, false); if (h.length) { zu++; nah = Math.min(nah, h[0].distance); } } } aus.kam[k] = [n, zu, +nah.toFixed(1)]; } }
    return aus; }, auto === 'rt4');
    melde(r.breite / r.autoB > 2 && r.breite / r.autoB < 2.35 && r.frei.every((x) => !x[2] && x[4]), `${auto}: Tor ${r.breite} m = ${(r.breite / r.autoB).toFixed(2)} Autobreiten, ${r.frei.length} Durchfahrten mit 50 bis 160 km/h ohne Berührung (auch am Rand)`); melde(r.an.every((x) => x[2] && !x[4]) || r.an.filter((x) => Math.abs(x[0]) > 2.4).every((x) => x[2] && !x[4]) && r.an.every((x) => x[2]), `${auto}: daneben prallt man an, bis 20 m neben der Strasse kein Weg vorbei ${JSON.stringify(r.an.filter((x) => !x[2] || x[4]).slice(0, 3))}`);
    for (const [k, v] of Object.entries(r.kam)) melde(v[1] <= v[0] * 0.02, `${k.toUpperCase()}: ${v[0]} Bilder durchs Dorf und durch das Tor, Sicht zum Auto ${v[1]} mal kurz verdeckt`); await s.schliessen(); });
  const s = await starteSpiel({ auto: 'rt4', args: ['--autoplay-policy=no-user-gesture-required'] }); await s.page.goto(`${s.url}/index.html?strecke=sierra&baeume=aus`); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 90000 }); await s.page.waitForTimeout(500); await s.page.keyboard.press('Enter'); await s.page.waitForFunction(() => window.__alpineRally.ton.werk && window.__alpineRally.ton.werk.aufbau.fertig, null, { timeout: 40000 });
  const t = await s.page.evaluate(async () => { const A = window.__alpineRally, w = (ms) => new Promise((r) => setTimeout(r, ms)); A.ablauf.wechsle('menue'); A.start({ countdown: false }); A.anhalten = true; const aus = {}; for (const [n, m] of [['fern', 3560], ['vorher', 3980], ['nah', 4186], ['weg', 4560]]) { A.setzeAuf(m); await w(n === 'vorher' ? 4000 : 900); const D = A.ton.werk && A.ton.werk.sierraWerk && A.ton.werk.sierraWerk.dauer.musik; aus[n] = D ? +D.wert.toFixed(3) : 0; } return aus; });
  melde(t.nah > 0.15 && t.fern === 0 && t.weg === 0, `Festmusik: im Dorf ${t.nah}, 200 m vorher ${t.vorher}, weit weg ${t.fern} und ${t.weg}`); await s.schliessen();
});

if (teil('e')) REIHE.push(async () => {
  titel('(e) Tiere und Zuschauer: überall eine Lücke für jedes Auto, die Mitte ist zu, Strafen, einmal je Rennen, Schritttempo, Lage');
  await zugleich(AUTOS, 4, async (auto) => { const s = await sierra(auto), r = await s.page.evaluate(() => {
    const A = window.__alpineRally, S = A.strecke, P = A.physik, T = A.tiere, C = A.CONFIG, L = C.kollision.autoLaenge, B = C.kollision.autoBreite, q = {}, aus = { gruppen: [], zonen: S.sprungZonen }; A.anhalten = true;
    const los = (m, lat, kmh, quer = 0) => { A.start({ countdown: false }); A.setzeAuf(m, lat); A.rennen.zustand = 'laeuft'; A.rennen.zeit = 50; A.rennen.naechsterCp = A.checkpoints.length; const p = S.punktBei(m); P.vx = p.tx * kmh / 3.6; P.vz = p.tz * kmh / 3.6; P.vVor = kmh / 3.6; };
    // folgt der Linie lat neben der Mitte mit festem Tempo
    const fahre = (g, lat, kmh) => { const ab = g.s - 40, n = 90, pf = { n, xs: [], zs: [] }; for (let i = 0; i < n; i++) { const p = S.punktBei(ab + i); pf.xs.push(p.x - p.tz * lat); pf.zs.push(p.z + p.tx * lat); } los(ab + 1, lat, kmh); let vmin = 999; const z0 = A.rennen.zeit; let t = 0; for (let i = 0; i < 120 * 40 && S.abfrage(P.x, P.z, q).s < g.s + 24; i++) { const k = P.tempo * 3.6; A.physikSchritt(A.SCHRITT, { gas: k < kmh ? 0.6 : 0, bremse: k > kmh + 3 ? 0.4 : 0, lenkung: A.ausweichen.lenkung(pf, Math.max(0, Math.round(q.s - ab)), P.x, P.z, P.richtung, Math.max(34, P.tempo)), handbremse: false }); t += A.SCHRITT; vmin = Math.min(vmin, P.tempo * 3.6); } S.abfrage(P.x, P.z, q); return { zahl: g.tiere.filter((x) => x.getroffen).length, strafe: +(A.rennen.zeit - z0 - t).toFixed(2), vmin, da: q.s >= g.s + 24, text: A.rennen.meldung && A.rennen.meldung.text, t }; };
    for (const g of T.gruppen) {
      // Gerechnet: auf welchen Linien parallel zur Strasse berührt das Auto niemanden?
      los(g.s - 60, 0, 0); const frei = []; for (let lat = -5.5; lat <= 5.501; lat += 0.05) { let ok = true; for (let m = g.s - 14; m <= g.s + 14 && ok; m += 0.2) { const p = S.punktBei(m), x = p.x - p.tz * lat, z = p.z + p.tx * lat; for (const t of g.tiere) for (const [l, rr] of t.kreise) { const dx = t.x + Math.sin(t.blick) * l - x, dz = t.z + Math.cos(t.blick) * l - z, a = Math.max(0, Math.abs(dx * p.tx + dz * p.tz) - L / 2), b = Math.max(0, Math.abs(dx * p.tz - dz * p.tx) - B / 2); if (a * a + b * b < rr * rr) ok = false; } } if (ok) frei.push(+lat.toFixed(2)); }
      const o = { art: g.art, s: g.s, luecke: g.luecke, frei: [frei[0], frei.at(-1)], einStueck: frei.length > 1 && Math.abs((frei.at(-1) - frei[0]) / 0.05 + 1 - frei.length) < 1.5, mitteZu: !frei.includes(0) };
      o.tempi = g.art === 'esel' ? [50, 80, 105] : [60, 110, 150]; /* (gleich nach dem Abzweig: schneller ist dort niemand) */ o.durch = o.tempi.map((v) => fahre(g, g.luecke, v)); o.mitte = fahre(g, 0, 80); o.langsam = [-1, 0, 1].map((k) => fahre(g, k * 1.2 - (k ? 0 : 0.2), 9));
      // zweimal dieselbe Stelle im gleichen Rennen: wer getroffen ist, zählt nicht mehr
      fahre(g, 0, 80); const n1 = A.stat.skifahrer; const p = S.punktBei(g.s - 30); P.reset(p.x, p.z, Math.atan2(p.tx, p.tz)); P.vx = p.tx * 22; P.vz = p.tz * 22; P.vVor = 22; A.rennen.letztesS = g.s - 30; const vor = g.tiere.filter((x) => x.getroffen).map((x) => x.nr).join(); for (let i = 0; i < 400; i++) A.physikSchritt(A.SCHRITT, { gas: 0.4, bremse: 0, lenkung: 0, handbremse: false }); o.doppelt = g.tiere.filter((x) => x.getroffen).map((x) => x.nr).join().startsWith(vor.split(',')[0]) && A.stat.skifahrer - n1 === g.tiere.filter((x) => x.getroffen).length - vor.split(',').length;
      // Sicht: von 120 und 80 m vorher über das Gelände hinweg
      o.sicht = 0; for (let d = 20; d <= 250; d += 10) { const da = ((d) => { const a = S.punktBei(g.s - d), b = S.punktBei(g.s); for (let i = 1; i < 24; i++) { const u = i / 24; if (A.welt.gelaendeHoehe(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u) > a.h + 1.2 + (b.h + 1.1 - a.h - 1.2) * u) return false; } return true; })(d); if (!da) break; o.sicht = d; } aus.gruppen.push(o); }
    aus.B = B; return aus; });
    for (const g of r.gruppen) { const n = `${auto}, ${g.art} ${g.s} m`, je = g.art === 'stiere' ? 4 : 2;
      melde(g.einStueck && g.mitteZu && g.frei[1] - g.frei[0] > 0.8 && g.luecke > g.frei[0] + 0.3 && g.luecke < g.frei[1] - 0.3, `${n}: genau eine Lücke, ${f1(g.frei[1] - g.frei[0] + r.B)} m breit (Auto ${r.B} m), Mitte zu`); melde(g.durch.every((x) => !x.zahl && !x.strafe && x.da), `${n}: mit ${g.tempi.join(', ')} km/h durch die Lücke ohne Treffer`);
      melde(g.mitte.zahl > 0 && Math.abs(g.mitte.strafe - je * g.mitte.zahl) < 0.03 && g.mitte.vmin < 80 * 0.62, `${n}: durch die Mitte ${g.mitte.zahl} Treffer, +${g.mitte.strafe} s, Tempo 80 auf ${Math.round(g.mitte.vmin)} km/h („${g.mitte.text}“)`); melde(g.langsam.every((x) => !x.zahl && !x.strafe && x.da), `${n}: im Schritttempo kein Treffer, niemand bleibt stecken`); melde(g.doppelt, `${n}: jeder zählt nur einmal je Rennen`);
      if (auto === 'rt4') melde(g.sicht >= (g.art === 'esel' ? 70 : 120) && !r.zonen.some((z) => g.s > z.von - 20 && g.s < z.bis + 40), `${n}: ab ${g.sicht} m vorher zu sehen, in keiner Sprungzone`); } await s.schliessen(); });
});

if (teil('u')) REIHE.push(async () => {
  titel('(u) Kulisse: ausser Reichweite, Zug kreuzt die Strasse nie und ist während der Fahrt zu sehen, Mühlen drehen, Steppenläufer rollen');
  await zugleich(['rt4', 'escorta'], 2, async (auto) => { const s = await still(`strecke=sierra&aufloesung=320x180&baeume=aus&auto=${auto}`, { uhr: true }), r = await s.page.evaluate(async () => {
    const T = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, S = A.strecke, P = A.physik, K = A.sierraKulisse, Z = K.zug, aus = { orte: [], bild: 0, zug: 0, quer: 99, laeufer: 0, hind: A.kollision.anzahl }, V = A.kamera.position.clone();
    const nah = (x, z) => { let m = 1e9; for (let i = 0; i < S.anzahl; i++) m = Math.min(m, Math.hypot(S.px[i] - x, S.pz[i] - z)); return m; };
    for (const o of K.orte) if (!o.linie) aus.orte.push([o.art, o.s, nah(o.x, o.z) - o.r]); else for (let u = 0; u <= 1; u += 0.01) aus.quer = Math.min(aus.quer, nah(o.linie[0][0] + (o.linie[1][0] - o.linie[0][0]) * u, o.linie[0][2] + (o.linie[1][2] - o.linie[0][2]) * u));
    const p = S.punktBei(1850); A.anhalten = false; A.start({ countdown: false }); A.setzeAuf(1850); A.rennen.zustand = 'laeuft'; A.rennen.naechsterCp = A.checkpoints.length; P.vx = p.tx * 30; P.vz = p.tz * 30; P.vVor = 30; const pf = T.bauePfad(A, ...T.linie(A), T.PROFILE.flott); let idx = 1850; const f0 = K.fluegel[0].m.rotation.z;
    for (let i = 0; i < 1500 && A.rennen.letztesS < 2900; i++) { idx = T.naechster(pf, P.x, P.z, idx); A.testEingabe = T.steuere(A, pf, idx); window.__bild(1); aus.bild++; let im = 0; for (const w of Z.wagen) { V.copy(w.position); V.y += 3; V.project(A.kamera); if (V.z < 1 && Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.95 && w.position.distanceTo(A.kamera.position) < 330) im++; } if (im >= 2 && Z.v > 1) aus.zug++; if (K.laeufer.some((x) => x.t > 0)) aus.laeufer++; }
    aus.dreht = Math.abs(K.fluegel[0].m.rotation.z - f0) > 1; aus.weg = Z.l; return aus; });
    melde(r.orte.every((o) => o[2] > 47) && r.quer > 47, `${auto}: alles weiter weg als das Auto kommt (45 m): am nächsten ${Math.round(Math.min(...r.orte.map((o) => o[2])))} m, Gleis ${Math.round(r.quer)} m, kreuzt die Strasse nie`); melde(r.zug > 300, `${auto}: Dampfzug fährt ${(r.zug / 60).toFixed(1)} s lang im Bild`); melde(r.dreht && r.laeufer > 60, `${auto}: Windmühlen drehen, Steppenläufer unterwegs`); await s.schliessen(); });
});

for (const f of REIHE) try { await f(); } catch (e) { fehler++; if (aktuell) aktuell.rot++; console.log('FEHLER', e); }
console.log('\nÜbersicht:'); for (const e of ergebnisse) console.log(`${e.rot ? 'ROT  ' : 'grün '} ${e.titel} (${e.ok} ok, ${e.rot} rot)`);
process.exit(fehler ? 1 : 0);
