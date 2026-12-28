// Meilenstein 14 prüfen (Schäden am Auto):  node tools/m14-test.mjs --alt <ordner 0.13f> [--nur m,b,...]
// (0.13f: git worktree add <ordner> 8036eb5). Chromium mit Software-Grafik; Gamepad, Touch und Handy-Formate nur emuliert, Ton nur gemessen.
// m Entstehung je Trefferrichtung; b ohne Schaden bit-gleich; w Wirkung auf ganzen Etappen; e Einzelwerte; h Anzeige und Meldungen; k Klang; s Speichern, Fortsetzen, Neustart, alter Spielstand
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { WURZEL } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k), ALT = arg('--alt') ? path.resolve(arg('--alt')) : null;
if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const { stand, oeffne, still, hinein } = await import('./m13e-stand.mjs');
const { CONFIG } = await import('../js/config.js'), RL = await import('../js/rally.js'), SCH = await import('../js/schaden.js');
let fehler = 0, aktuell = null; const ergebnisse = [], REIHE = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); }, melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (ok) aktuell.ok++; else { aktuell.rot++; fehler++; } };
const C = CONFIG.schaden, STRECKEN = ['alpen', 'finnland', 'skigebiet'], AUTOS = ['rt4', 'delto', 'escorta', 'l073', 'imprexa'], B = 'm14-browser.js', kurz = (z) => SCH.TEILE.map((t) => `${t} ${z[t]}`).join(', ');
const ruf = (datei, args) => new Promise((ok) => { const k = spawn(process.execPath, [path.join(WURZEL, 'tools', datei), ...args], { cwd: WURZEL }); let t = ''; k.stdout.on('data', (x) => { t += x; }); k.stderr.on('data', (x) => { t += x; }); k.on('close', (code) => ok({ code, t })); });

if (teil('m')) REIHE.push(async () => {
  titel('(m) Woher der Schaden kommt: Richtung, Tempo, Wand nur mit Motor-Strafe, ein Treffer zählt einmal, nie mehr als 70 Punkte, ohne Zufall');
  const s = await still('strecke=alpen&baeume=aus'), voll = {}; for (const seite of SCH.SEITEN) voll[seite] = await s.ruf('gegenBaum', { seite, kmh: 90 }, B);
  const nur = (z, l) => SCH.TEILE.every((t) => (l.includes(t) ? z[t] > 0 : z[t] <= 3));
  melde(nur(voll.vorne, ['motor', 'licht', 'lenkung']) && voll.vorne.motor === 70 && voll.vorne.licht === 70 && voll.vorne.lenkung <= 40, `vorne 90 km/h: ${kurz(voll.vorne)}`);
  melde(nur(voll.links, ['lenkung', 'reifen']) && voll.links.zug === 1 && voll.links.links > 50 && nur(voll.rechts, ['lenkung', 'reifen']) && voll.rechts.zug === -1 && voll.rechts.rechts > 50, `links: ${kurz(voll.links)}, zieht nach ${voll.links.zug > 0 ? 'links' : 'rechts'}; rechts: zieht nach ${voll.rechts.zug > 0 ? 'links' : 'rechts'}`);
  melde(nur(voll.hinten, ['bremsen']) && voll.hinten.bremsen >= C.gelb && voll.hinten.hinten > 15, `hinten (rückwärts, so schnell es geht): ${kurz(voll.hinten)}`);
  const reihe = []; for (const kmh of [15, 19, 22, 40, 60, 80, 120]) reihe.push([kmh, (await s.ruf('gegenBaum', { seite: 'vorne', kmh }, B)).motor]);
  melde(reihe[0][1] === 0 && reihe[1][1] === 0 && reihe[2][1] > 0 && reihe.every((x, i) => !i || x[1] >= reihe[i - 1][1]) && Math.abs(reihe[5][1] - 70) <= 1 && reihe[6][1] === 70, `Motor nach Aufprall vorne: ${reihe.map((x) => `${x[0]} km/h ${x[1]}`).join(', ')}`);
  const noch = await s.ruf('gegenBaum', { seite: 'links', kmh: 90 }, B); melde(JSON.stringify(noch) === JSON.stringify(voll.links), 'derselbe Crash nochmals: genau derselbe Schaden');
  const planke = []; for (const grad of [3, 6, 10, 20, 40, 70]) planke.push([grad, await s.ruf('gegenPlanke', { grad, kmh: 100 }, B)]);
  melde(planke.every(([, z]) => (z.strafen > 0) === (z.treffer > 0)) && planke[0][1].treffer === 0 && planke[0][1][`k_${planke[0][1].seite}`] > 0 && SCH.TEILE.every((t) => planke[0][1][t] === 0), `Leitplanke 100 km/h: ${planke.map(([g, z]) => `${g}°: ${z.strafen ? 'Motor-Strafe, ' : ''}${z.treffer ? SCH.TEILE.filter((t) => z[t]).map((t) => `${t} ${z[t]}`).join(' ') : `nur Kratzer (${z[`k_${z.seite}`]})`}`).join('; ')}`);
  // Regeln ohne Spiel
  const S = SCH.baueSchaden(); S.setze(null, true); S.aufprall(90, 1, 0); const eins = S.z.motor, zweiter = S.aufprall(90, 1, 0); for (let k = 0; k < 125; k++) S.schritt(1 / 120); const dritter = S.aufprall(90, 1, 0); melde(eins === 70 && !zweiter && dritter && S.z.motor === 100, `zweiter Treffer sofort danach zählt nicht, nach 1 s schon (Motor ${eins}, dann ${S.z.motor})`);
  S.setze(null, true); S.landung(1); const la = { ...S.z }; S.setze(null, true); S.wasser(); const wa = { ...S.z }; S.setze(null, true); S.absturz(); const ab = { ...S.z };
  melde(la.federung >= 50 && la.reifen > 0 && la.bremsen > 0 && !la.motor && wa.motor > 0 && !wa.federung && SCH.TEILE.every((t) => ab[t] > 10 && ab[t] < 40), `harte Landung: ${kurz(la)}; Wasser: Motor ${wa.motor}; Absturz: ${kurz(ab)}`);
  let hoch = 0; for (let i = 0; i < 3000; i++) { const w = i * 2.399, k = 20 + (i * 37) % 180; S.setze(null, true); S.aufprall(k, Math.cos(w), Math.sin(w), Math.sin(w * 3), Math.cos(w * 5)); hoch = Math.max(hoch, ...SCH.TEILE.map((t) => S.z[t])); if (!SCH.gueltigerSchaden(S.stand())) hoch = 999; } melde(hoch === 70, `3000 Treffer aus allen Richtungen: höchstens ${hoch} Punkte je Teil, jeder Stand gültig`);
  S.setze(null, false); melde(!S.aufprall(90, 1, 0) && !S.landung(1) && !S.absturz() && S.stand() === null, 'mit SCHÄDEN AUS entsteht nichts');
  // Demofahrt und normaler Testfahrer ohne Schaden; Taste R ändert nichts
  const r = await s.page.evaluate(async (b) => { const f = await import(`/tools/${b}`), A = window.__alpineRally; f.fest(f.zustand({ motor: 50 }), true); A.neustart(); A.rennen.zustand = 'laeuft'; const v = JSON.stringify(A.schaden.z); A.aufStrasse(); A.setzeAuf(500); const n = JSON.stringify(A.schaden.z); f.fest(); A.neustart(); return [v === n, A.schaden.an, A.schaden.kaputt]; }, B); melde(r[0] && !r[1] && !r[2], 'Taste R repariert nichts und macht nichts kaputt; Neustart der Einzeletappe: heil, Schäden AUS');
  await s.schliessen();
});

if (teil('b')) REIHE.push(async () => {
  titel('(b) Ohne Schaden: Fahrphysik bit-gleich zu 0.13f (drei Strecken, vier Tageszeiten, trocken und nass, jeder Rechenschritt)');
  if (!ALT) { melde(false, '--alt <ordner 0.13f> fehlt'); return; }
  const r = await ruf('m13d-test.mjs', ['--alt', ALT, '--nur', 'a']); for (const z of r.t.split('\n').filter((x) => /^\s*(ok|FEHLER)\s/.test(x))) melde(!/^FEHLER/.test(z), z.slice(7)); if (r.code) melde(false, `Rückgabe ${r.code}: ${r.t.slice(-300)}`);
  melde(fs.readFileSync(path.join(WURZEL, 'js/physics.js'), 'utf8') === fs.readFileSync(path.join(ALT, 'js/physics.js'), 'utf8'), 'js/physics.js Zeichen für Zeichen gleich'); for (const st of STRECKEN) if (fs.readFileSync(path.join(WURZEL, `strecken/${st}.js`), 'utf8') !== fs.readFileSync(path.join(ALT, `strecken/${st}.js`), 'utf8')) melde(false, `Strecke ${st} geändert`);
});

// w: die Tabelle für den Bericht (--json <datei> speichert sie)
if (teil('w')) REIHE.push(async () => {
  titel('(w) Wirkung: harter Crash 3 bis 8 s je Etappe, alles kaputt höchstens 12 %, nie schneller, überall fahrbar (jedes Auto, jede Strecke, trocken und nass, zwei Fahrstile)');
  const { messe } = await import('./m14-messung.mjs'), l = await messe({ faelle: ['motor', 'lenkung', 'bremsen', 'federung', 'reifenGelb', 'platt', 'licht', 'alles', 'crashVorne', 'crashSeite', 'crashSchraeg'] }); if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(l));
  const mitte = (q) => { const s = [...q].sort((a, b) => a - b); return s[s.length >> 1]; }, F = (f, w = () => true) => l.filter((x) => x.fall === f && w(x)), d = (x) => x.zeit - x.basis, p = (x) => 100 * (x.zeit / x.basis - 1);
  const schneller = l.filter((x) => x.fall !== 'heil' && x.zeit < x.basis - 1e-9); melde(!schneller.length, `${l.length} Fahrten: mit Schaden nie schneller als heil ${schneller.map((x) => `${x.fall} ${x.strecke} ${x.auto} ${x.wetter} ${x.stil} ${d(x).toFixed(2)}`).join('; ')}`);
  melde(l.every((x) => x.ziel), `alle im Ziel; heil mit Aufprall: ${F('heil').filter((x) => x.aufpralle).length}, mit Schaden: ${l.filter((x) => x.fall !== 'heil' && x.aufpralle).length} von ${l.length - F('heil').length} (Testfahrer rutscht hinaus, meist Lanza 073 und Escorta), davon hängen geblieben ${l.filter((x) => x.fall !== 'heil' && x.haenger).length}`);
  const al = F('alles').map(p); melde(Math.max(...al) <= 12, `alles auf 100 %: Mitte ${mitte(al).toFixed(1)} %, höchstens ${Math.max(...al).toFixed(1)} %`);
  for (const [f, n] of [['crashVorne', 'Crash vorne'], ['crashSeite', 'Crash seitlich'], ['crashSchraeg', 'Crash schräg']]) { const q = F(f, (x) => !x.aufpralle).map(d), m = mitte(q); melde(m >= 2.5 && m <= 8, `${n} (voller Treffer am Start): Mitte ${m.toFixed(1)} s, ${Math.min(...q).toFixed(1)} bis ${Math.max(...q).toFixed(1)} s; je Strecke ${STRECKEN.map((s) => `${s} ${mitte(F(f, (x) => x.strecke === s && !x.aufpralle).map(d)).toFixed(1)}`).join(', ')}`); }
  for (const f of ['motor', 'lenkung', 'bremsen', 'federung', 'reifenGelb', 'platt', 'licht']) console.log(`       ${f.padEnd(11)} ${AUTOS.map((a) => `${a} ${mitte(F(f, (x) => x.auto === a).map(d)).toFixed(1)} s`).join('  ')}`);
});
if (teil('e')) REIHE.push(async () => {
  titel('(e) Einzelwerte: Höchsttempo, Bremsweg, Ziehen, Anfahren an der steilsten Stelle');
  const alles = Object.fromEntries(SCH.TEILE.map((t) => [t, 100])), AN = {};
  await Promise.all(AUTOS.map(async (auto) => { const s = await still('strecke=skigebiet&baeume=aus', { auto }), h = await s.ruf('einzeln', {}, B), pl = await s.ruf('einzeln', { schaden: { reifen: 100 } }, B), br = await s.ruf('einzeln', { schaden: { bremsen: 100 } }, B), le = await s.ruf('einzeln', { schaden: { lenkung: 100 } }, B), mo = await s.ruf('einzeln', { schaden: { motor: 100 } }, B);
    const an = []; for (const w of ['trocken', 'regen']) an.push([w, await s.ruf('anfahren', { schaden: null, wetter: w }, B), await s.ruf('anfahren', { schaden: alles, wetter: w }, B)]); AN[auto] = an; await s.schliessen();
    melde(pl.vmax > 138 && pl.vmax < 155 && mo.vmax < h.vmax && br.bremsweg > h.bremsweg * 1.15 && br.bremsweg < h.bremsweg * 1.4 && Math.abs(h.zieht) < 0.01 && le.zieht < 0 && le.steht, `${auto}: Höchsttempo heil ${h.vmax}, Motor ${mo.vmax}, Platten ${pl.vmax} km/h; Bremsweg aus 100 km/h ${h.bremsweg} -> ${br.bremsweg} m; Lenkung zieht in 2 s ${Math.abs(le.zieht)} m zur Seite, im Stand nichts`);
    melde(an.every(([, , k]) => k.every((x) => x[1] > 15)), `${auto}: Anfahren aus dem Stand mit allem auf 100 %, die sechs steilsten Stellen im Skigebiet: ${an.map(([w, x, k]) => `${w} ${k.map((y, i) => `${y[0]} % ${y[1]} m (heil ${x[i][1]})`).join(', ')}`).join('; ')}`); }));
});

if (teil('h')) REIHE.push(async () => {
  titel('(h) Anzeige: nur sichtbar mit Schaden, verdeckt nichts (drei HUD-Grössen, Handy hoch und quer, Knöpfe gross und gespiegelt), abschaltbar, Meldung de und en, Warnlampen in jedem Cockpit');
  const GERAET = { Computer: {}, hoch: { breite: 402, hoehe: 874, geraet: { hasTouch: true, isMobile: true } }, quer: { breite: 874, hoehe: 402, geraet: { hasTouch: true, isMobile: true } } };
  await Promise.all(Object.entries(GERAET).map(async ([name, o]) => { const s = await oeffne('menue=aus', o); await s.laden(); const r = await s.A(async () => {
    const A = window.__alpineRally, E = await import('/js/einstellungen.js'), out = [], warte = () => new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(ok)); }); A.anhalten = true; A.rennen.hilfe = false;
    const kasten = (n) => { const { c, b, h } = A.hud.teilLeinwand(n), d = c.getContext('2d').getImageData(0, 0, b, h).data; let x0 = b, x1 = -1, y0 = h, y1 = -1; for (let i = 3; i < d.length; i += 4) if (d[i]) { const p = i >> 2, x = p % b, y = (p / b) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 < 0 ? null : [x0 / b, y0 / h, (x1 + 1) / b, (y1 + 1) / h]; }, ueber = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    for (const g of ['klein', 'mittel', 'gross']) for (const [k, l] of A.touch.layoutJetzt && Object.keys(A.touch.layoutJetzt.el || {}).length ? [['normal', 'normal'], ['gross', 'normal'], ['gross', 'gespiegelt']] : [['normal', 'normal']]) {
      E.setze('hudGroesse', g); E.setze('knopfGroesse', k); E.setze('touchLayout', l); A.schaden.setze(null, true); await warte(); await warte(); const ohne = A.hud.lage.schadenY; A.schaden.aufprall(90, 1, 0.4); await warte(); await warte(); const K = {};
      for (const n of ['schaden', 'tacho', 'karte', 'notes', 'zeit', 'meldung']) { A.hud.zeigeNur(n); await warte(); K[n] = kasten(n); } A.hud.zeigeNur(null); const stoert = ['tacho', 'karte', 'notes', 'zeit', 'meldung'].filter((n) => ueber(K.schaden, K[n]));
      const R = document.getElementById('hud').getBoundingClientRect(), el = A.touch.layoutJetzt ? A.touch.layoutJetzt.el : {}; for (const [n, x] of Object.entries(el || {})) { const v = x.v || x, q = [(v.x - R.left) / R.width, (v.y - R.top) / R.height, (v.x + v.b - R.left) / R.width, (v.y + v.h - R.top) / R.height]; if (ueber(K.schaden, q)) stoert.push(`Knopf ${n}`); }
      E.setze('schadenAnzeige', false); await warte(); const aus = A.hud.lage.schadenY; E.setze('schadenAnzeige', true); out.push({ g, k, l, ohne, da: !!K.schaden, stoert, aus }); }
    E.setze('hudGroesse', 'mittel'); return out; });
    const schlecht = r.filter((x) => x.ohne !== -1 || !x.da || x.stoert.length || x.aus !== -1); melde(!schlecht.length && !s.fehler.length, `${name}: ${r.length} Einstellungen, nichts verdeckt, ohne Schaden und mit SCHADENS-ANZEIGE AUS unsichtbar ${schlecht.map((x) => JSON.stringify(x))}`);
    if (name === 'Computer') { const m = await s.A(async () => { const A = window.__alpineRally, T = await import('/js/texte.js'), out = []; const warte = () => new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(ok)); }); for (const sp of ['de', 'en']) { T.setzeSprache(sp); A.schaden.setze(null, true); await warte(); A.schaden.aufprall(90, 0, 1); await warte(); out.push(A.hudMeldung()); } T.setzeSprache('de'); return out; }); melde(m[0] === 'LENKUNG STARK VERZOGEN' && m[1] === 'STEERING BADLY BENT', `Meldung: ${m.join(' / ')}`); }
    await s.schliessen(); }));
  const T = (await import('../js/texte.js')).TEXTE; melde(SCH.TEILE.every((n) => T[`schaden.${n}`] && T[`schaden.${n}.1`].en && T[`schaden.${n}.2`].en), 'alle Texte da, deutsch und englisch');
  await Promise.all(AUTOS.map(async (auto) => { const s = await oeffne(`menue=aus&auto=${auto}`); await s.laden(); const r = await s.A(async () => { const A = window.__alpineRally, warte = (n) => new Promise((ok) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); }); A.anhalten = true; window.__mal = 1; A.kams.setze('cockpit', false); await warte(4); const w = A.autoModell.innenraum.warn, a = w.visible, c0 = A.szeneInfo.calls; A.schaden.setze(null, true); A.schaden.aufprall(90, 1, 0); await warte(4); const b = w.visible, c1 = A.szeneInfo.calls; return [a, b, c1 - c0]; }); await s.schliessen(); melde(!r[0] && r[1], `${auto}: Warnlampen im Cockpit nur mit Schaden (Zeichenaufrufe ${r[2] >= 0 ? '+' : ''}${r[2]})`); }));
});
if (teil('k')) REIHE.push(async () => {
  titel('(k) Klang: jeder Schaden einzeln im Ton-Labor hörbar und nicht übersteuert, danach still; ohne Schaden keine einzige Klangquelle');
  const { starteSpiel } = await import('./spiel-browser.mjs'), s = await starteSpiel({ auto: '', args: ['--autoplay-policy=no-user-gesture-required'] }); await s.page.goto(`${s.url}/ton-labor.html`); await s.page.waitForFunction(() => window.__tonLabor && window.__tonLabor.schaden, null, { timeout: 30000 }); await s.page.locator('button', { hasText: 'TON STARTEN' }).first().click(); await s.page.waitForFunction(() => { const w = window.__tonLabor.ton && window.__tonLabor.ton.werk; return w && w.aufbau.fertig; }, null, { timeout: 60000 });
  const r = await s.page.evaluate(async () => { const L = window.__tonLabor, w = L.ton.werk, out = {}, miss = (ms) => new Promise((ok) => { const z = {}; let m = 0, tief = 9; const t0 = performance.now(), f = () => { w.spitzen(z); m = Math.max(m, z.fahrzeug); if (performance.now() - t0 > ms * 0.3) tief = Math.min(tief, w.zustand.motorPegel || 0); if (performance.now() - t0 < ms) setTimeout(f, 8); else ok([+m.toFixed(3), tief]); }; f(); }); const da0 = !!w.schadenWerk.knoten; await miss(300);
    for (const a of Object.keys(L.schaden.NAMEN).sort((x, y) => (y === 'motor') - (x === 'motor'))) { if (a !== 'motor') w.knoten.motorAus.disconnect(); /* (Motor stumm: nur den Schaden messen) */ L.schaden.starten(a); out[a] = (await miss(1500))[0]; await new Promise((ok) => { setTimeout(ok, a === 'scheibe' || a === 'teil' ? 900 : 3400); }); out[`${a} danach`] = (await miss(250))[0]; if (a !== 'motor') w.knoten.motorAus.connect(w.busse.duck); } const K = w.schadenWerk.knoten; return { out, da0, da1: !!K, offen: w.schadenWerk.offen, platt: K ? K.platt.w : -1, br: K ? K.bremse.w : -1, namen: Object.keys(L.schaden.NAMEN) }; });
  for (const n of r.namen) melde(r.out[n] > 0.03 && r.out[n] < 0.98 && r.out[n] > r.out[`${n} danach`] * 1.5, `${n}: Spitze ${r.out[n]}, danach ${r.out[`${n} danach`]}`); melde(!r.da0 && r.da1 && r.offen === 0 && r.platt === 0 && r.br === 0 && !s.fehler.length, `vor dem ersten Schaden keine Knoten, danach alles auf 0, ${r.offen} offene Stimmen, ${s.fehler.length} Fehler`); await s.schliessen();
});

if (teil('s')) REIHE.push(async () => {
  titel('(s) Spielstand der Rally: Schaden bleibt bis zum Service, Neustart und Abbruch holen den Stand vom Etappenstart, Rally aus 0.13f läuft weiter');
  const a = SCH.ausProzent({ motor: 40, reifen: 70 }), b = SCH.ausProzent({ motor: 90, reifen: 70, licht: 30 });
  let r = stand({ n: 1, phase: 'fahrt', laenge: 6 }); r.schaden = a; r = JSON.parse(JSON.stringify(r)); RL.beginne(r); RL.imZiel(r, 150, { menge: 0, r: 0, g: 0, b: 0 }, b); const ziel = RL.gueltig(r) && r.schadenZiel.motor === 90 && r.schaden.motor === 40;
  const n = JSON.parse(JSON.stringify(r)); RL.nochmals(n); const neu = n.schaden.motor === 40 && n.schadenZiel === null && RL.gueltig(n); const x = JSON.parse(JSON.stringify(n)); RL.abbruchBuchen(x); melde(ziel && neu && x.schaden.motor === 40, 'im Ziel gemerkt; Neustart und Abbruch: wieder der Stand vom Etappenstart');
  r.phase = 'stand'; r.nr = 0; r.zeiten.length = 1; RL.naechsteEtappe(r); melde(r.schaden.motor === 90 && r.schadenZiel === null, 'ohne Service geht der Schaden in die nächste Etappe mit');
  const alt = stand({ n: 2, phase: 'fahrt', laenge: 6 }); delete alt.schaden; delete alt.schadenZiel; const kaputt = { ...alt, schaden: { motor: 400 } }; melde(RL.gueltig(alt) && !RL.gueltig(kaputt), 'Stand aus 0.13f (ohne Schaden) gilt, ein verbogener nicht');
  // im Spiel: alte Rally fortsetzen, Etappe starten, kaputt fahren, Seite neu laden
  const s = await hinein(alt), z = () => s.A(() => { const S = window.__alpineRally.schaden; return { an: S.an, ...S.z }; }); await s.start(); const z0 = await z(); await s.A(() => window.__alpineRally.schaden.aufprall(90, 1, 0)); const z1 = await z();
  await s.taste('Escape'); await s.warte('rallyPause'); await s.waehle('rally.etappeNeu'); await s.page.waitForTimeout(700); const z2 = await z(); melde(z0.an && z0.motor === 0 && z1.motor === 70 && z2.motor === 0, `Rally aus 0.13f: startet heil, Schäden an, Crash macht Motor ${z1.motor}, Neustart wieder ${z2.motor}`);
  await s.warte('rennen'); await s.A(() => window.__alpineRally.schaden.aufprall(90, 0, 1)); await s.insZiel(); const g = await s.stand(); melde(g.schadenZiel && g.schadenZiel.lenkung > 50 && RL.gueltig(g), `im Ziel gespeichert: ${kurz(g.schadenZiel || SCH.heil())}`);
  await s.laden(); await s.warte('titel'); const demo = await z(); await s.A(() => window.__alpineRally.rallyF.fortsetzen()); await s.warte('rallyStand'); const g2 = await s.stand(); melde(!demo.an && SCH.istUnberuehrt(demo) && JSON.stringify(g2.schadenZiel) === JSON.stringify(g.schadenZiel) && !s.fehler.length, 'nach dem Neuladen noch da; Titel und Demofahrt zeigen das heile Auto'); await s.schliessen();
  // Einzeletappe: Einstellung, jeder Start heil, Probeschalter speichert nichts
  const e = await oeffne(''); await e.laden(); await e.warte('titel'); const st = () => e.A(() => { const A = window.__alpineRally; A.start({ countdown: false }); const x1 = A.schaden.an; A.schaden.aufprall(90, 1, 0); const x2 = A.schaden.z.motor; A.neuStarten(); const x3 = A.schaden.z.motor; A.zumHauptmenue(); return [x1, x2, x3, A.schaden.kaputt]; }); const aus = await st();
  await e.A(async () => { (await import('/js/einstellungen.js')).setze('schaeden', true); }); await e.laden(); await e.warte('titel'); const an = await st(); melde(JSON.stringify(aus) === '[false,0,0,false]' && JSON.stringify(an) === '[true,70,0,false]', `Einzeletappe: Standard AUS (${aus}), AN gemerkt nach Neuladen (${an}), jeder Start heil`);
  await e.schliessen(); const p = await oeffne('schaden=motor:80,reifen:100'); await p.laden(); await p.warte('titel'); const q = await p.A(() => { const A = window.__alpineRally; A.start({ countdown: false }); const m = [A.schaden.z.motor, A.schaden.z.reifen, A.schaden.an, A.einstellungen.schaeden]; A.rennen.zustand = 'ziel'; A.rennen.endZeit = 99; A.rennSchritt(A.SCHRITT, { gas: 0, bremse: 0, lenkung: 0 }); return [...m, localStorage.getItem('alpineRally.bestzeiten2')]; }); melde(JSON.stringify(q) === '[80,100,true,false,null]', `Probeschalter: ${q}, keine Bestzeit gespeichert`); await p.schliessen();
});

for (const f of REIHE) try { await f(); } catch (e) { melde(false, `Abbruch: ${String(e.stack || e).slice(0, 600)}`); }
console.log('\nZusammenfassung'); for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 130)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `${fehler} FEHLER` : 'alles ok'); process.exit(fehler ? 1 : 0);
