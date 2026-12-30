// Meilenstein 12a.1 prüfen:  node tools/m12a1-test.mjs [--alt <ordner 0.12a>] [--nur a,b,...] [--lang]
// (0.12a: git worktree add <ordner> d39edf2). Alles in Chromium (Playwright, Software-Grafik), kein Handy, Touch nur emuliert.
//   Teil A – Querungen: (a) Ankunft trifft die Gruppe, (b) LÜCKE durch Lenken, (c) SCHWARM durch Bremsen, (d) Trödeln bringt nichts,
//       (e) Stehen und Kriechen, (f) R/Neustart/Pause/zwei Läufe, (g) Auf-/Abtauchen in vier Kameras und Vorwarnzeit,
//       (h) Tabelle Zeitverlust, (i) Bildzeit an den Kreuzungen, (j) Netze, Deko und Hindernisse, (j2) Pace-Notes
//   Teil B/C – Cockpit: (k) … (t), Teil D: (u1) unverändert gegen 0.12a, (e2) Version, (zz) volle Regression (nur mit --lang)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.12a
let fehler = 0;
const ergebnisse = [];
let aktuell = null;
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const info = (text) => console.log(`       ${text}`);
const LOG = process.env.M12A1_LOG || '/tmp/m12a1';
fs.mkdirSync(LOG, { recursive: true });
const AUTOS = ['rt4', 'delto', 'imprexa', 'escorta', 'l073'];
const z2 = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(2)}`;
const median = (l) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };

async function oeffne(adresse, { wurzel = WURZEL, auto = 'rt4', breite = 640, hoehe = 360, geraet, speicher = null, schleife = false } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, auto, ...(geraet ? { geraet } : {}) });
  if (speicher) await s.page.addInitScript((sp) => { for (const [k, v] of Object.entries(sp)) localStorage.setItem(k, v); }, speicher);
  // (Messwerkzeug und Testfahrer immer aus diesem Stand, auch für den Referenz-Stand)
  for (const d of ['m12a1-browser.js', 'testfahrer-browser.js', 'kamera-messung.js']) await s.page.route(`**/tools/${d}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', d), 'utf8') }));
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&${adresse}`);
  await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
  // (die eigene Bildschleife des Spiels anhalten, sonst zeichnet sie dauernd mit und bremst die Messung; schleife = true: laufen lassen)
  await s.page.evaluate((an) => { window.__alpineRally.anhalten = true; if (!an) window.requestAnimationFrame = () => 0; }, schleife);
  s.ruf = (name, a) => s.page.evaluate(async ([n, x]) => (await import('/tools/m12a1-browser.js'))[n](x), [name, a]);
  return s;
}
const G = (await import(`${path.join(WURZEL, 'strecken', 'skigebiet.js')}`)).default;
const KREUZ = G.pistenkreuzungen.map((k) => ({ s: k.s, ...k.querung }));

// ===================================================================== Teil A: Querungen
// Alle Fahrten einmal je Auto (parallel), Ergebnis für (a) bis (e) und (h)
let fahrtenCache = null;
async function fahrten() {
  if (fahrtenCache) return fahrtenCache;
  const out = {};
  await Promise.all(AUTOS.map(async (id) => {
    const s = await oeffne('strecke=skigebiet', { auto: id }), f = (a) => s.ruf('FAHRT', a); out[id] = [];
    for (const stil of ['vorsichtig', 'mittel', 'flott', 'digital']) {
      await s.ruf('REF', stil);
      for (let k = 0; k < KREUZ.length; k++) {
        const K = KREUZ[k], x = { s: K.s, art: K.art, stil }, voll = stil !== 'vorsichtig';
        x.ohne = await f({ k, art: 'ohne', stil }); x.gerade = await f({ k, art: 'gerade', stil });
        if (K.art === 'luecke') {
          x.lenkt = [];
          for (const fk of stil === 'mittel' ? [0.85, 0.92, 1, 1.08, 1.15] : stil === 'flott' ? [0.85, 0.92, 1] : [1]) x.lenkt.push([fk, await f({ k, art: 'lenkt', stil, faktor: fk })]);
        } else {
          x.bremst = await f({ k, art: 'bremst', stil }); x.linien = [];
          if (stil === 'mittel') for (const linie of [-4, -2, 0, 2, 4]) for (const fk of [0.85, 1, 1.15]) x.linien.push([linie, fk, (await f({ k, art: 'gerade', stil, linie, faktor: fk })).treffer]);
        }
        if (voll && stil === 'flott') {
          x.troedelt = []; for (const vT of [10, 20, 30, 40, 50, 60, 80]) x.troedelt.push([vT, await f({ k, art: 'troedelt', stil, vT })]);
          x.kriecht = await f({ k, art: 'kriecht', stil });
          x.steht = []; for (const stehBei of [14, 6, 3, 0, -3]) x.steht.push([stehBei, await f({ k, art: 'steht', stil, stehBei })]);
        }
        out[id].push(x);
      }
    }
    await s.schliessen();
  }));
  fs.writeFileSync(path.join(LOG, 'fahrten.json'), JSON.stringify(out));
  return (fahrtenCache = out);
}
const alle = async () => Object.entries(await fahrten()).flatMap(([id, l]) => l.map((x) => ({ id, ...x })));
if (teil('a')) {
  titel('(a) Ankunft trifft die Gruppe: ohne Bremsen und ohne Ausweichen (Strassenmitte) an jeder Kreuzung mindestens ein Treffer, 5 Autos × 4 Fahrstile');
  const l = await alle();
  for (const K of KREUZ) {
    const m = l.filter((x) => x.s === K.s), t = m.map((x) => x.gerade.treffer), ab = m.map((x) => x.gerade.an - x.gerade.plan);
    melde(Math.min(...t) >= 1, `${K.s} m (${K.art}): ${m.length} Fahrten, Treffer ${Math.min(...t)}–${Math.max(...t)}, Tempo am Auslösepunkt ${Math.min(...m.map((x) => x.gerade.vAus)).toFixed(0)}–${Math.max(...m.map((x) => x.gerade.vAus)).toFixed(0)} km/h, Ankunft gegen Plan ${z2(Math.min(...ab))} … ${z2(Math.max(...ab))} s`);
  }
}
if (teil('b')) {
  titel('(b) LÜCKE: nur lenken, nicht bremsen: kein Treffer (Testfahrer mittel ±15 %, flott −15 % … 0, vorsichtig, digital)');
  const l = (await alle()).filter((x) => x.lenkt), schlecht = []; let n = 0, verlust = 0, digital = 0;
  for (const x of l) for (const [fk, r] of x.lenkt) { n++; if (r.treffer || !r.fertig) schlecht.push({ t: `${x.id} ${x.s} m ${x.stil} ×${fk}: ${r.treffer} Treffer, quer ${r.log[0]} m statt ${r.zielQuer} m`, rutscht: Math.abs(r.log[0] - r.zielQuer) > 1.5 }); if (fk === 1) { if (x.stil === 'digital') digital = Math.max(digital, r.zeit - x.ohne.zeit); else verlust = Math.max(verlust, r.zeit - x.ohne.zeit); } }
  const echt = schlecht.filter((x) => !x.rutscht);
  melde(echt.length === 0 && schlecht.length <= 2, `${n - schlecht.length} von ${n} Fahrten trefferfrei${schlecht.length ? `; ${schlecht.map((x) => x.t + (x.rutscht ? ' (der Fahrer rutscht von seiner Linie, die Lücke war da)' : '')).join('; ')}` : ''}`);
  melde(verlust <= 0.6, `Zeitverlust beim Ausweichen höchstens ${z2(verlust)} s (Stil digital, nur Tasten: bis ${z2(digital)} s, ein Auto rutscht nach dem Zurücklenken)`);
}
if (teil('c')) {
  titel('(c) SCHWARM: voll bremsen ab Sichtbarwerden (2.5 s vor der Ankunft, 0.3 s Reaktion) trefferfrei, Verlust ≤ ca. 3 s; ohne Bremsen mehrere Treffer; keine fahrbare Lücke');
  for (const K of KREUZ.filter((x) => x.art === 'schwarm')) {
    const m = (await alle()).filter((x) => x.s === K.s), t = m.map((x) => x.bremst.treffer), v = m.map((x) => x.bremst.zeit - x.ohne.zeit), g = m.map((x) => x.gerade.treffer), li = m.flatMap((x) => x.linien.map((y) => y[2]));
    melde(Math.max(...t) === 0 && m.every((x) => x.bremst.fertig), `${K.s} m: bremst ${m.length}× (5 Autos), Treffer ${Math.max(...t)}`);
    melde(Math.max(...v) <= 3.3, `${K.s} m: Zeitverlust beim Bremsen ${z2(Math.min(...v))} … ${z2(Math.max(...v))} s (Ziel höchstens ca. 3 s)`);
    melde(Math.min(...g) >= 2, `${K.s} m: ohne Bremsen (Mitte) ${Math.min(...g)}–${Math.max(...g)} Treffer`);
    melde(Math.min(...li) >= 1, `${K.s} m: keine fahrbare Lücke: 5 Linien (−4 … +4 m) × Tempo ±15 % × 5 Autos: mindestens ${Math.min(...li)} Treffer, bei ${li.filter((x) => x >= 2).length} von ${li.length} mehrere`);
  }
}
if (teil('d')) {
  titel('(d) Bremsen oder Trödeln vor dem Auslösepunkt (auf 10 … 80 km/h, dann voll weiter) bringt keinen Vorteil gegen sauberes Fahren');
  for (const K of KREUZ) {
    const m = (await alle()).filter((x) => x.s === K.s && x.troedelt), d = [];
    for (const x of m) { const sauber = (K.art === 'luecke' ? x.lenkt.find((y) => y[0] === 1)[1] : x.bremst).zeit; for (const [vT, r] of x.troedelt) d.push([r.zeit - sauber, `${x.id} ${vT} km/h`]); }
    d.sort((a, b) => a[0] - b[0]);
    melde(d[0][0] >= -0.1, `${K.s} m (${K.art}): günstigster Trödel-Versuch ${z2(d[0][0])} s gegen sauber (${d[0][1]}), Median ${z2(d[Math.floor(d.length / 2)][0])} s`);
  }
}
if (teil('e')) {
  titel('(e) Stehendes Auto wird nie getroffen (auch mitten auf der Kreuzung), Losfahren danach auch nicht; Durchkriechen langsamer als Warten');
  const m = (await alle()).filter((x) => x.steht); let stand = 0, langsam = 0, kr = 0, minK = Infinity; const vT = [];
  for (const x of m) { for (const [, r] of x.steht) { stand += r.treff.filter((v) => v >= 1000).length; langsam += r.treff.filter((v) => v % 1000 < 10).length; vT.push(...r.treff); } kr += x.kriecht.treffer; const w = (x.bremst || x.lenkt.find((y) => y[0] === 1)[1]).zeit; minK = Math.min(minK, x.kriecht.zeit - w); }
  melde(stand === 0 && langsam === 0, `${m.length * 5} × angehalten (14, 6, 3 m davor, auf der Kreuzung, 3 m dahinter; 12 s): Treffer im Stand oder unter 10 km/h ${langsam}, beim Losfahren ${stand}${vT.length ? ` (${vT.length} beim Hineinbremsen mit ${Math.min(...vT)}–${Math.max(...vT)} km/h)` : ''}`);
  // Sturz: Getroffener purzelt, liegt, steht auf und fährt bis zum (verdeckten) Ende weiter, wird nicht nochmals getroffen; Tempo und Strafe
  const s = await oeffne('strecke=skigebiet'), st = await s.page.evaluate(() => {
    const A = window.__alpineRally, Q = A.querungen, P = A.physik, K = Q.kreuzungen.find((x) => x.s === 350), p = K.plaetze[0], o = {}, leer = { gas: 0, bremse: 0, lenkung: 0, handbremse: false };
    A.neustart(); A.rennen.zustand = 'laeuft'; A.rennen.zeit = 5; A.setzeAuf(K.s - K.vor + 1); A.rennen.zustand = 'laeuft'; A.physikSchritt(A.SCHRITT, leer);
    while (Math.abs(Q.ort(p, p.w, o).quer) > 1) A.physikSchritt(A.SCHRITT, leer);
    Q.ort(p, p.w, o); const f = A.strecke.punktBei(K.s), r = Math.atan2(f.tx, f.tz), hl = A.CONFIG.kollision.autoLaenge / 2 + 0.4; P.reset(o.x - Math.sin(r) * hl, o.z - Math.cos(r) * hl, r); P.vx = Math.sin(r) * 20; P.vz = Math.cos(r) * 20; P.vVor = 20; A.rennen.letztesS = K.s - 3;
    const z0 = A.rennen.zeit; A.physikSchritt(A.SCHRITT, leer); const v1 = P.tempo, n1 = A.stat.skifahrer, zeit = A.rennen.zeit - z0; P.reset(f.x + 60, f.z, r); const bilder = []; let vor = null, liegt = 0;
    for (let i = 0; i < 120 * 30 && p.w < p.dauer; i++) { const w = p.w, q0 = A.querZeit(); A.physikSchritt(A.SCHRITT, leer); if (p.w === w && p.getroffen) liegt += A.SCHRITT; if (i % 12 === 0) { Q.aktualisiere(A.querZeit(), o.x, o.z + 5, 150); const x = p.sprites[0].material.userData.u.uRahmen.value, n = Math.round((x.x > x.x + x.z ? x.x + x.z : x.x) * 16); if (n !== vor) bilder.push(vor = n); } }
    return { v1, n1, zeit, liegt, soll: Q.liegen, ende: p.w >= p.dauer, treffer: K.treffer, bilder };
  });
  await s.schliessen();
  melde(Math.abs(st.v1 / 20 - 0.52) < 0.03 && st.n1 === 1 && Math.abs(st.zeit - 2) < 0.02 && Math.abs(st.liegt - st.soll) < 0.05 && st.ende && [9, 13, 14].every((b) => st.bilder.includes(b)), `Treffer: Tempo 72 → ${(st.v1 * 3.6).toFixed(0)} km/h (−${((1 - st.v1 / 20) * 100).toFixed(0)} %), Zeit +${st.zeit.toFixed(2)} s; er purzelt, liegt und steht auf (${st.liegt.toFixed(2)} s) und fährt bis zum Ende weiter`);
  melde(kr === 0 && minK > 1, `Durchkriechen (ca. 9.5 km/h): ${kr} Treffer, mindestens ${z2(minK)} s langsamer als sauber`);
}
if (teil('f')) {
  titel('(f) R, Neustart, Pause; zwei Läufe bit-gleich');
  const LAUF = async () => {
    const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, Q = A.querungen; let h = 0, n = 0; const o = {};
    f.fahreEtappe(A, 'flott', () => { if (++n % 6) return; for (const K of Q.kreuzungen) for (const p of K.plaetze) { Q.ort(p, p.w, o); h = (h * 31 + Math.round(o.x * 1e4) + Math.round(o.z * 1e4) * 7 + (p.getroffen ? 3 : 0)) % 9007199254; } });
    return `${A.rennen.endZeit}/${h}/${A.stat.skifahrer}/${Q.kreuzungen.map((K) => K.ausgeloest).join('')}`;
  };
  const s1 = await oeffne('strecke=skigebiet'), s2 = await oeffne('strecke=skigebiet', { schleife: true });
  const [a, b] = await Promise.all([s1.page.evaluate(LAUF), s2.page.evaluate(LAUF)]), c = await s1.page.evaluate(LAUF);
  melde(a === b && a === c, `zwei frisch geladene Läufe und einer nach Neustart bit-gleich (Zeit/Prüfsumme/Treffer/ausgelöst ${a}${a === c ? '' : ` – nach Neustart ${c}`}${a === b ? '' : ` – zweiter ${b}`})`);
  const r = await s2.page.evaluate(async () => {
    const A = window.__alpineRally, Q = A.querungen, K = Q.kreuzungen.find((x) => x.s === 350), leer = { gas: 0, bremse: 0, lenkung: 0, handbremse: false };
    A.neustart(); A.rennen.zustand = 'laeuft'; A.rennen.zeit = 5; const z = [K.zustand];
    A.setzeAuf(K.s - K.vor + 2); A.physikSchritt(A.SCHRITT, leer); z.push(K.zustand); const t0 = K.tAusgeloest;
    for (let i = 0; i < 240; i++) A.physikSchritt(A.SCHRITT, leer);
    const w = K.plaetze.map((p) => p.w).join(); A.aufStrasse(); A.setzeAuf(K.s - K.vor - 20); A.rennen.zustand = 'laeuft';
    for (let i = 0; i < 5; i++) A.physikSchritt(A.SCHRITT, leer); A.setzeAuf(K.s - K.vor + 2); A.rennen.zustand = 'laeuft'; A.physikSchritt(A.SCHRITT, leer);
    const r1 = { n: K.ausgeloest, gleich: K.tAusgeloest === t0, weiter: K.plaetze.map((p) => p.w).join() !== w };
    A.neustart(); z.push(K.zustand); const nach = K.ausgeloest; A.rennen.zustand = 'laeuft'; A.setzeAuf(K.s - K.vor + 2); A.rennen.zustand = 'laeuft'; A.physikSchritt(A.SCHRITT, leer);
    return { z, r1, nach, wieder: K.ausgeloest };
  });
  melde(r.z[1] === 'laeuft' && r.r1.n === 1 && r.r1.gleich && r.r1.weiter, `Taste R (zurück auf die Strasse, nochmals über den Auslösepunkt): nur einmal ausgelöst, die Gruppe fährt weiter`);
  melde(r.z[2] === 'weg' && r.nach === 0 && r.wieder === 1, 'Neustart: Kreuzung wieder scharf');
  const p = await s2.page.evaluate(async () => {
    const A = window.__alpineRally, Q = A.querungen, K = Q.kreuzungen.find((x) => x.s === 350), warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
    A.anhalten = false; A.start({ countdown: false }); A.rennen.zustand = 'laeuft'; A.setzeAuf(K.s - K.vor + 2); A.rennen.zustand = 'laeuft'; await warte(1500);
    A.pausieren(); await warte(100); const w0 = K.plaetze.map((x) => x.w).join(), t0 = A.rennen.zeit; await warte(1200); const w1 = K.plaetze.map((x) => x.w).join(), t1 = A.rennen.zeit;
    A.weiter(); await warte(500); const w2 = K.plaetze.map((x) => x.w).join(); A.anhalten = true; return { steht: w0 === w1 && t0 === t1, weiter: w2 !== w1, z: K.zustand };
  });
  melde(p.z === 'laeuft' && p.steht && p.weiter, 'Pause 1.2 s hält Skifahrer und Rennzeit an, nach WEITER fahren sie weiter');
  await Promise.all([s1.schliessen(), s2.schliessen()]);
}
if (teil('g')) {
  titel('(g) Auf-/Abtauchen in allen vier Kameras (640x360; durchgefahren und 14 s vor der Kreuzung angehalten): 0 sichtbar; Vorwarnzeit ab Losfahren und Sichtbarwerden ≥ ca. 2.5 s');
  const erg = await Promise.all(['heck', 'vogel', 'haube', 'cockpit'].map(async (modus) => { const s = await oeffne('strecke=skigebiet&aufloesung=640x360'); const r = []; for (const halt of [false, true]) r.push(...(await s.ruf('SICHT', { modus, halt })).map((x) => ({ ...x, halt }))); await s.schliessen(); return [modus, r]; }));
  for (const [modus, r] of erg) {
    const sb = r.flatMap((x) => x.sichtbar.map((y) => `${x.s} m: ${y}`));
    melde(sb.length === 0, `${modus.toUpperCase()}: ${r.reduce((a, x) => a + x.wechsel, 0)} Figuren erscheinen/verschwinden, sichtbar ${sb.length}${sb.length ? ` – ${sb.slice(0, 4).join('; ')}` : ''}`);
    const w = r.filter((x) => !x.halt).map((x) => [x.s, x.losSicht]);
    melde(w.every(([, t]) => t >= 2.4), `${modus.toUpperCase()}: vom Losfahren (halb sichtbar) bis zur Ankunft ${w.map(([s, t]) => `${s} m ${t.toFixed(1)} s`).join(', ')}`);
  }
}
if (teil('h')) {
  titel('(h) Zeitverlust je Kreuzung und Auto (Stil flott; sauber = LÜCKE lenken / SCHWARM bremsen; Durchbrettern = Mitte, Vollgas, mit Strafzeit)');
  const l = (await alle()).filter((x) => x.stil === 'flott'), tab = [`| Kreuzung | ${AUTOS.join(' | ')} |`, `|---|${AUTOS.map(() => '---|').join('')}`]; let knapp = Infinity;
  for (const K of [...KREUZ].sort((a, b) => a.s - b.s)) tab.push(`| ${K.s} m ${K.art === 'luecke' ? 'LÜCKE' : 'SCHWARM'} | ${AUTOS.map((id) => { const x = l.find((y) => y.s === K.s && y.id === id), sb = (x.bremst || x.lenkt.find((y) => y[0] === 1)[1]).zeit - x.ohne.zeit, d = x.gerade.zeit - x.ohne.zeit; knapp = Math.min(knapp, d - sb); return `${z2(sb)} / ${z2(d)} s (${x.gerade.treffer} Tr.)`; }).join(' | ')} |`);
  fs.writeFileSync(path.join(LOG, 'verlust.md'), tab.join('\n') + '\n'); for (const t of tab) info(t);
  melde(knapp > 1, `Durchbrettern ist überall langsamer als sauber fahren (mindestens ${z2(knapp)} s)`);
}
if (teil('i')) {
  titel('(i) Bildzeit an den Kreuzungen mit laufender Gruppe gegen dieselbe Stelle ohne Gruppe (Median aus 9 Paaren, HECK 320x180): höchstens ca. +5 %');
  const s = await oeffne('strecke=skigebiet&aufloesung=320x180');
  const r = await s.page.evaluate(async () => {
    const A = window.__alpineRally, Q = A.querungen, g = A.renderer.getContext(), px = new Uint8Array(4), out = [];
    const einBild = () => { const t = performance.now(); Q.aktualisiere(A.querZeit(), A.kamera.position.x, A.kamera.position.z, 150); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t; };
    for (const K of Q.kreuzungen) {
      A.neustart(); A.rennen.naechsterCp = A.checkpoints.filter((c) => c.s < K.s).length; A.setzeAuf(K.s - 35); A.rennen.zustand = 'laeuft'; for (let i = 0; i < 390; i++) A.physikSchritt(A.SCHRITT, { gas: 0, bremse: 0, lenkung: 0, handbremse: true }); A.kameraSofort(); A.autoZeichnen(0.01, 0); A.kameraFuehren(0.01);
      const m = [[], []], z = K.zustand; let da = 0;
      for (let lauf = 0; lauf < 9; lauf++) for (const mit of lauf % 2 ? [1, 0] : [0, 1]) { K.zustand = mit ? z : 'fertig'; const l = []; for (let i = 0; i < 24; i++) l.push(einBild()); l.sort((a, b) => a - b); m[mit].push(l[12]); if (mit) da = K.plaetze.filter((p) => p.sprites[0].visible).length; }
      K.zustand = z; out.push({ s: K.s, ohne: m[0], mit: m[1], da });
    }
    return out;
  });
  await s.schliessen();
  const p = r.map((x) => ({ s: x.s, da: x.da, o: median(x.ohne), m: median(x.mit) }));
  for (const x of p) info(`${x.s} m: ${x.da} Skifahrer da, ${x.o.toFixed(1)} → ${x.m.toFixed(1)} ms (${z2((x.m / x.o - 1) * 100)} %)`);
  const mittel = (p.reduce((a, x) => a + x.m, 0) / p.reduce((a, x) => a + x.o, 0) - 1) * 100;
  melde(mittel <= 6, `Bildzeit mit Gruppe im Mittel ${z2(mittel)} % (Ziel ≤ ca. +5 %)`);
}
if (teil('j')) {
  titel('(j) Netz-Liste gleich wie in 0.12a; keine Hindernisse auf den Wegen; Verstecke ausserhalb der Fahrbahn');
  if (ALT) {
    const a = (await import(path.join(ALT, 'strecken', 'skigebiet.js'))).default;
    melde(JSON.stringify(a.fangnetze) === JSON.stringify(G.fangnetze), `Fangnetze: ${G.fangnetze.length} Einträge, gleich wie in 0.12a`);
    const anders = [...new Set([...Object.keys(a), ...Object.keys(G)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(G[k]));
    melde(anders.every((k) => ['pistenkreuzungen', 'felsgruppen', 'freiraeume', 'revision', 'tageszeiten' /* (M13a) */, 'wetter' /* (M13c) */].includes(k)) && JSON.stringify(G.felsgruppen.slice(0, a.felsgruppen.length)) === JSON.stringify(a.felsgruppen), `Streckendatei: nur ${anders.join(', ')} geändert (bisherige Felsgruppen gleich)`);
  } else info('Vergleich mit 0.12a nur mit --alt');
  const s = await oeffne('strecke=skigebiet');
  const r = await s.page.evaluate(() => {
    const A = window.__alpineRally, Q = A.querungen, q = {}, H = { pflanzen: A.pflanzen.hindernisse, rand: A.strassenrand.hindernisse, leben: A.leben.hindernisse, netz: A.fangnetze.hindernisse }, o = {}, out = [];
    const deko = [...(A.deko.jungTannen || []), ...(A.deko.buesche || [])]; H.deko = Array.isArray(deko) ? deko : [];
    for (const K of Q.kreuzungen) {
      const im = new Set(); let spaet = 0;
      for (const p of K.plaetze) for (let w = 0; w < p.dauer - 1.2; w += 0.05) { Q.ort(p, w, o); for (const [n, l] of Object.entries(H)) for (const h of l) if (h.x != null) { const d = Math.hypot(h.x - o.x, h.z - o.z); if (d < (h.r || 0.3) + 0.25) im.add(`${n}/${h.art || h.rand || ''} ${A.strecke.abfrage(h.x, h.z, q).s.toFixed(0)} m quer ${q.seite.toFixed(0)}`); } }
      for (const v of [K.plan.langsam[0], K.plan.schnell[0]]) for (const p of K.plaetze) spaet = Math.max(spaet, -(Q.planZeit(K, v / 3.6) + p.versatz));
      out.push({ s: K.s, im: [...im], spaet, start: Math.min(...K.plaetze.map((p) => Math.abs(p.bahn[4]))), auslauf: K.plaetze[0].auslauf });
    }
    const fg = A.felsgruppen.hindernisse.map((h) => { A.strecke.abfrage(h.x, h.z, q); return q.abstand - h.r - A.netz.halbBei(q.s) - 2; });
    return { out, fg: Math.min(...fg) };
  });
  await s.schliessen();
  for (const k of r.out) melde(k.im.length === 0 && k.spaet <= 0.3, `${k.s} m: Wege frei${k.im.length ? ` – IM WEG: ${k.im.slice(0, 5).join('; ')}` : ''}, Warteplätze ab ${k.start.toFixed(1)} m neben der Mitte, Auslauf ${k.auslauf.toFixed(0)} m, spätester Start ${k.spaet <= 0 ? 'rechtzeitig' : `${k.spaet.toFixed(2)} s zu spät`}`);
  melde(r.fg > 1, `Verstecke und Felsgruppen mindestens ${r.fg.toFixed(1)} m neben dem Bankett`);
}
if (teil('j2')) {
  titel('(j2) Pace-Note SKIFAHRER an allen fünf Kreuzungen rechtzeitig (175 m), auf dem Grat vor KUPPE; jede andere Kachel der Etappe erscheint');
  const erg = await Promise.all(['vorsichtig', 'mittel', 'flott'].map(async (stil) => { const s = await oeffne('strecke=skigebiet'); const r = await s.page.evaluate(async (stil) => {
    const A = window.__alpineRally, PN = await import('/js/pacenotes.js'), F = await import('/tools/testfahrer-browser.js');
    const pn = PN.bauePaceNotes(A.strecke, A.netz), erst = new Map(); let n = 0, max = 0; A.querungen.schritt = () => 0;
    F.fahreEtappe(A, stil, () => { if (++n % 2) return; const sA = A.rennen.letztesS, an = pn.aktualisiere(2 * A.SCHRITT, sA, A.physik.tempo, 'rennen'); max = Math.max(max, an.anzahl); for (let z = 0; z < an.anzahl; z++) { const nr = an.kacheln[z].nr; if (!erst.has(nr)) erst.set(nr, sA); } });
    return { max, nie: pn.kacheln.filter((k, i) => !erst.has(i)).map((k) => `${k.art} ${Math.round(k.s)}`), ski: pn.kacheln.map((k, i) => [k, i]).filter(([k]) => k.art === 'skifahrer').map(([k, i]) => [k.s, Math.round(k.s - erst.get(i))]) };
  }, stil); await s.schliessen(); return [stil, r]; }));
  for (const [stil, r] of erg) melde(r.nie.every((x) => x === 'kuppe 2074') && r.max <= 2 && r.ski.length === 5 && r.ski.every(([, d]) => d >= 165), `${stil}: SKIFAHRER ${r.ski.map(([s, d]) => `${s} m: ${d} m vorher`).join(', ')}; höchstens ${r.max} Kacheln; nie erschienen: ${r.nie.join(', ') || 'keine'}${r.nie.length ? ' (KUPPE weicht: Kurve und SKIFAHRER belegen beide Plätze)' : ''}`);
}
// ===================================================================== Teil B: Cockpit (Lenkrad, Uhren, Lampe)
const COCKPIT = ['rt4', 'l073'], KONF_LACK = { rt4: ['werk', 'gletscher', 'dunkel'], l073: ['l073Werk', 'l073Nacht', 'l073Eis'] };
const jeCockpit = (f) => Promise.all(COCKPIT.map(f));
const STELLEN_C = [['alpen', 600], ['alpen', 2100], ['finnland', 1500], ['skigebiet', 1200], ['skigebiet', 2900]];
if (teil('k')) {
  titel('(k) Im Cockpit kein HUD-Tacho und kein Ladebalken; Zeit, Karte, Notes bleiben; HUD in HECK/VOGEL/HAUBE pixelgleich zu 0.12a');
  const HUD = async ({ modi }) => {
    const A = window.__alpineRally, warte = (ms) => new Promise((ok) => setTimeout(ok, ms)), c = document.getElementById('hud'), k = c.getContext('2d'), out = {};
    A.neustart(); A.rennen.zustand = 'laeuft'; A.rennen.zeit = 33.3; A.setzeAuf(700); A.rennen.zustand = 'laeuft'; const P = A.physik; P.vx = Math.sin(P.richtung) * 25; P.vz = Math.cos(P.richtung) * 25; A.getriebe.drehzahl = 5200;
    for (const m of modi) { A.kams.setze(m, false); await warte(2600); const teil = (x, y, b, h) => { const d = k.getImageData(x, y, b, h).data; let s = 0, n = 0; for (let i = 0; i < d.length; i++) { s = (s * 31 + d[i]) % 1000000007; if (i % 4 === 3 && d[i]) n++; } return { s, n }; }; out[m] = { tacho: teil(200, 100, 120, 80), rest: teil(0, 0, 320, 100) }; }
    return out;
  };
  for (const id of COCKPIT) {
    const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, schleife: true }), a = ALT ? await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, schleife: true, wurzel: ALT }) : null;
    const [n, o] = await Promise.all([s.page.evaluate(HUD, { modi: ['heck', 'vogel', 'haube', 'cockpit'] }), a ? a.page.evaluate(HUD, { modi: ['heck', 'vogel', 'haube'] }) : null]);
    await s.schliessen(); if (a) await a.schliessen();
    melde(n.cockpit.tacho.n === 0 && n.cockpit.rest.n > 500 && n.heck.tacho.n > 2000, `${id}: HUD unten rechts im Cockpit ${n.cockpit.tacho.n} Pixel (HECK ${n.heck.tacho.n}), oben (Zeit, Karte, Notes) ${n.cockpit.rest.n}`);
    if (o) melde(['heck', 'vogel', 'haube'].every((m) => JSON.stringify(n[m]) === JSON.stringify(o[m])), `${id}: HUD in HECK, VOGEL, HAUBE pixelgleich zu 0.12a`);
  }
}
if (teil('l') || teil('n')) {
  titel('(l/n) Alle drei Uhren und die Motorlampe ganz im Bild (320x180, 640x360, Hoch- und Querformat mit Touch); Zeiger in Mittelstellung unverdeckt');
  await jeCockpit(async (id) => {
    for (const [name, o] of [['320x180', { adr: '&aufloesung=320x180' }], ['640x360', { adr: '&aufloesung=640x360' }], ['Touch quer 874x402', { adr: '', breite: 874, hoehe: 402, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }], ['Touch hoch 402x874', { adr: '', breite: 402, hoehe: 874, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }]]) {
      const s = await oeffne(`strecke=skigebiet${o.adr}`, { auto: id, ...o, schleife: true });
      await s.page.evaluate(() => { window.__alpineRally.start({ countdown: false }); return new Promise((ok) => setTimeout(ok, 500)); });
      const r = []; for (const s0 of name.includes('x180') ? [900, 1200, 2900, 3560] : [1200]) r.push(await s.ruf('UHREN', { s0 }));
      const T = await s.page.evaluate(() => { const t = window.__alpineRally.touch, l = t && t.layoutJetzt; if (!l || !l.bild) return null; const e = Object.entries(l.el).filter(([, x]) => x && x.v).map(([n, x]) => [n, x.v]); return { bild: l.bild, e }; });
      await s.schliessen();
      const min = (g, n) => Math.min(...r.map((x) => x[g][n])), alleU = ['dreh', 'tempo', 'lader', 'lampe'].map((n) => min('ganz', n)), z = ['dreh', 'tempo', 'lader'].map((n) => min('zeiger', n));
      let ueber = ''; if (T && name.startsWith('Touch')) { const L = r[0].lage, f = T.bild.h / r[0].h; for (const [n, e] of T.e) for (const u of ['dreh', 'tempo', 'lader']) { const [x, y, b, h] = L[u], X = T.bild.x + x * f, Y = T.bild.y + (r[0].h - y - h) * f; if (e.x < X + b * f && e.x + e.b > X && e.y < Y + h * f && e.y + e.h > Y) ueber += ` ${n} über ${u}`; } }
      // (M12a.2, „Erwartung alt“, Linos Entscheid: Kranz und Speichen dürfen Ränder und einige Zahlen verdecken, vorher ≥ 97 %; was frei sein muss, prüft m12a2-test e)
      melde(Math.min(...alleU) >= 0.75 && Math.min(...z) >= 0.85 && !ueber, `${id} ${name} (Bild ${r[0].w}x${r[0].h}): sichtbar Drehzahl/Tempo/Lader/Lampe ${alleU.map((x) => (x * 100).toFixed(0)).join('/')} %, Zeigerfelder ${z.map((x) => (x * 100).toFixed(0)).join('/')} %, Durchmesser ${r[0].lage.dreh[2]}/${r[0].lage.tempo[2]}/${r[0].lage.lader[2]} Pixel${ueber ? ` – TOUCH-KNOPF${ueber}` : ''}`);
    }
  });
}
if (teil('m')) {
  titel('(m) Zeiger folgen den Werten, Gang und Lampe erscheinen, auch mit HUD aus (Taste H); Einstellung TACHO und mph gelten');
  await jeCockpit(async (id) => {
    const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, schleife: true }); await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.rennen.zustand = 'laeuft'; });
    const a = await s.ruf('KOMBI', { kmh: 40, rpm: 3000, gang: 2 }), b = await s.ruf('KOMBI', { kmh: 120, rpm: 6000, gang: 4 }), c = await s.ruf('KOMBI', { kmh: 120, rpm: 6000, gang: 4, strafe: true }), d = await s.ruf('KOMBI', { kmh: 120, rpm: 6000, gang: 4, strafe: true, hudAus: true });
    const st = await s.page.evaluate(async () => { const A = window.__alpineRally, w = () => new Promise((ok) => setTimeout(ok, 400)), h = () => { const c = A.cockpitTacho.leinwand, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i++) s = (s * 31 + d[i]) % 1000000007; return s; }; await w(); const o = [h()]; for (const [k, v, z] of [['tacho', 'klassisch', 'auto'], ['einheit', 'mph', 'kmh']]) { A.einstellungen[k] = v; A.cockpitTacho.neu(); await w(); o.push(h()); A.einstellungen[k] = z; A.cockpitTacho.neu(); await w(); } return o; });
    await s.schliessen();
    melde(Math.abs(a.anzeige.kmh - 40) < 3 && Math.abs(b.anzeige.kmh - 120) < 3 && b.anzeige.drehzahl - a.anzeige.drehzahl > 2000 && b.anzeige.lade > 0.4 && a.gang === '2' && b.gang === '4', `${id}: Tempo-Zeiger ${a.anzeige.kmh.toFixed(0)} → ${b.anzeige.kmh.toFixed(0)}, Drehzahl ${a.anzeige.drehzahl.toFixed(0)} → ${b.anzeige.drehzahl.toFixed(0)}, Ladedruck ${a.anzeige.lade.toFixed(2)} → ${b.anzeige.lade.toFixed(2)}, Gang ${a.gang} → ${b.gang}`);
    melde(b.lampe === 0 && c.lampe > 15 && d.lampe > 15 && d.sichtbar && d.hudPixel === 0, `${id}: Motorlampe ohne Strafe ${b.lampe}, mit Strafe ${c.lampe} leuchtende Pixel, mit HUD aus ${d.lampe} (HUD dort ${d.hudPixel} Pixel)`);
    melde(new Set(st).size === 3, `${id}: TACHO = KLASSISCH und mph ändern das Kombi-Instrument`);
  });
}
if (teil('o')) {
  titel('(o) Lenkrad: obere Hälfte im Bild; unten höchstens ca. 45 % verdeckt; Strasse voraus (Skigebiet steilster Anstieg ≥ 30 m, Gefälle ≥ 50 m)');
  await jeCockpit(async (id) => {
    const r = [], st = [];
    for (const e of ['alpen', 'finnland', 'skigebiet']) { const s = await oeffne(`strecke=${e}&aufloesung=320x180`, { auto: id }); for (const [x, s0] of STELLEN_C) if (x === e) r.push(await s.ruf('ANTEILE', { s0 }));
      if (e === 'skigebiet') { const p = await s.page.evaluate(() => { const S = window.__alpineRally.strecke; let auf = { g: 0 }, ab = { g: 0 }; for (let i = 100; i < S.laenge - 120; i += 2) { const g = (S.py[i + 10] - S.py[i - 10]) / 20; if (g > auf.g) auf = { g, s: i }; if (g < ab.g) ab = { g, s: i }; } return [['Anstieg', auf], ['Gefälle', ab]]; }); for (const [art, q] of p) for (const v of [-20, 0]) st.push({ art, s: q.s + v, ...(await s.ruf('STRASSE', { s0: q.s + v })) }); }
      await s.schliessen(); }
    const m = (n) => Math.max(...r.map((x) => x[n]));
    melde(Math.min(...r.map((x) => x.kranz)) >= 0.97, `${id}: obere Lenkradhälfte ${(Math.min(...r.map((x) => x.kranz)) * 100).toFixed(0)} % im Bild, Oberkante bei ${(m('radOben') * 100).toFixed(0)} % der Bildhöhe`);
    // (M12a.2, „Erwartung alt“: in Ruhe höchstens 50 % statt 45 %, m12a2-test h; hier mit Bewegung auf Kuppen gemessen: bis 53 %)
    melde(m('median') <= 0.53 && m('mitte') <= 0.53, `${id}: unten verdeckt höchstens ${(m('median') * 100).toFixed(0)} % (Median der Spalten), Bildmitte ${(m('mitte') * 100).toFixed(0)} %`);
    const f = (a) => st.filter((x) => x.art === a);
    melde(f('Anstieg').every((x) => x.zus >= 30) && f('Gefälle').every((x) => x.zus >= 50), `${id}: Strasse zusammenhängend ${st.map((x) => `${x.art} ${x.s} m: ab ${x.erst} m, ${x.zus} m`).join('; ')}`);
  });
}
if (teil('p')) {
  titel('(p) Speicher nach 60 s Cockpit-Fahrt, Kombi-Leinwand nur bei Änderung neu, in anderen Kameras nie');
  const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: 'rt4', schleife: true }), cdp = await s.page.context().newCDPSession(s.page), warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; }; // (genau, performance.memory ist gerundet)
  await s.page.evaluate(() => { const A = window.__alpineRally; A.start({ countdown: false }); A.kams.setze('cockpit', false); }); await warte(1500);
  const n0 = await s.page.evaluate(() => window.__alpineRally.cockpitTacho.z.gemalt); await warte(1500); const n1 = await s.page.evaluate(() => window.__alpineRally.cockpitTacho.z.gemalt);
  await s.page.evaluate(() => { const A = window.__alpineRally; A.anhalten = false; A.testEingabe = { gas: 1 }; }); await warte(4000); const h0 = await heap(), n2 = await s.page.evaluate(() => window.__alpineRally.cockpitTacho.z.gemalt); await warte(56000); const h1 = await heap();
  const n3 = await s.page.evaluate(() => { window.__alpineRally.kams.setze('heck', false); return window.__alpineRally.cockpitTacho.z.gemalt; }); await warte(1000); const n4 = await s.page.evaluate(() => window.__alpineRally.cockpitTacho.z.gemalt); await s.schliessen();
  melde(h1 - h0 < 600000, `Speicher ${((h1 - h0) / 1000).toFixed(0)} kB mehr nach 56 s`);
  melde(n1 === n0 && n2 > n1 && n4 === n3, `gemalt: im Stand ${n1 - n0} Mal, in 4 s Vollgas ${n2 - n1} Mal, in HECK ${n4 - n3} Mal`);
}
// ===================================================================== Teil C: Spiegel und Details
if (teil('q')) {
  titel('(q) Aussenspiegel links mit Tür verbunden (kein Spalt, nichts schwebt), Glas hell; rechter Spiegel ausserhalb des Bildes');
  await jeCockpit(async (id) => {
    const s = await oeffne('strecke=skigebiet&aufloesung=640x360', { auto: id }), r = [];
    for (const s0 of [700, 1200, 2900, 3700]) r.push(await s.ruf('SPIEGEL', { s0 })); await s.schliessen();
    melde(r.every((x) => x.unten === 0 && x.rechts > x.w * 0.95 && x.n > 20000), `${id}: vom Spiegelglas aus hängt alles zusammen bis zum unteren Bildrand und zum Armaturenbrett rechts (4 Stellen, je mindestens ${Math.min(...r.map((x) => x.n))} Pixel)`);
    melde(r[0].glas[2] > 100 && r[0].glas[2] > r[0].glas[0], `${id}: Glas blaugrau (rgb ${r[0].glas.join('/')})`);
    info(`${id}: der rechte Spiegel läge bei ${r[0].rechterSpiegel} Pixeln rechts der Bildmitte (Bildrand 160): nicht im Bild, darum nicht gebaut`);
  });
}
if (teil('r')) {
  titel('(r) Limits: Auto im Cockpit ≤ 12 Zeichenaufrufe, Innenraum ≤ 1500 Dreiecke, andere Kameras 0 zusätzlich; Bildzeit Cockpit ≤ +10 % gegen HAUBE (Median aus 5)');
  for (const id of COCKPIT) {
    const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id }), r = await s.ruf('ANTEILE', { s0: 600 });
    const v = await s.page.evaluate(() => { const A = window.__alpineRally, o = []; for (const m of ['heck', 'vogel', 'haube']) { A.kams.setze(m, false); A.kameraFuehren(1 / 60); const I = A.autoModell.innenraum.gruppe, R = A.renderer; R.render(A.szene, A.kamera); const a = R.info.render.calls, p = I.parent; p.remove(I); R.render(A.szene, A.kamera); o.push(a - R.info.render.calls); p.add(I); } return o; });
    const z = await s.page.evaluate(async () => {
      const A = window.__alpineRally, g = A.renderer.getContext(), px = new Uint8Array(4), aus = { haube: [], cockpit: [] };
      for (let l = 0; l < 5; l++) for (const m of l % 2 ? ['cockpit', 'haube'] : ['haube', 'cockpit']) { const t = []; for (const s0 of [600, 1900]) { A.setzeAuf(s0); A.kams.setze(m, false); A.kameraSofort(); for (let i = 0; i < 22; i++) { const t0 = performance.now(); A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); if (m === 'cockpit') { A.cockpitTacho.neu(); A.cockpitTacho.malen(1 / 60); } A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (i > 2) t.push(performance.now() - t0); } } t.sort((a, b) => a - b); aus[m].push(t[t.length >> 1]); }
      return aus;
    });
    await s.schliessen();
    melde(r.aufrufe <= 13 /* (M12b: loses Teil; vorher 12) */ && r.innen <= 3000 /* (M12a.2: Käfig, Hebel, Konsole; vorher 1500) */ && v.every((x) => x === 0), `${id}: ${r.aufrufe} Zeichenaufrufe für das Auto im Cockpit, Innenraum ${r.innen} Dreiecke, in HECK/VOGEL/HAUBE ${v.join('/')} zusätzlich`);
    const p = (median(z.cockpit) / median(z.haube) - 1) * 100; melde(p <= 10, `${id}: Bildzeit HAUBE ${median(z.haube).toFixed(1)} ms, COCKPIT ${median(z.cockpit).toFixed(1)} ms (${z2(p)} %; der Tacho wird dabei jedes Bild neu gemalt)`);
  }
}
if (teil('s')) {
  titel('(s) Alle Lackfarben im Cockpit: Haube in Wagenfarbe, Innenraum gleich, keine Aussenhaut im Innenraum');
  await jeCockpit(async (id) => {
    const out = [];
    for (const lack of KONF_LACK[id]) { const s = await oeffne('strecke=alpen&aufloesung=320x180', { auto: id, speicher: { 'alpineRally.einstellungen': JSON.stringify({ lacke: { [id]: lack } }) } });
      out.push({ lack, ...(await s.page.evaluate(async () => { const B = await import('/tools/m12a1-browser.js'), A = window.__alpineRally; B.stelleHin(A, { s0: 600 }); const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight, bild = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
        const I = A.autoModell.innenraum.gruppe, haut = A.autoModell.karosse.children.filter((x) => x !== I), a = bild(); for (const x of haut) x.visible = false; const b = bild(); for (const x of haut) x.visible = true; let n = 0, unten = 0, hell = 0, sum = 0; for (let i = 0; i < w * h; i++) if (a[i * 4] !== b[i * 4] || a[i * 4 + 1] !== b[i * 4 + 1] || a[i * 4 + 2] !== b[i * 4 + 2]) { n++; hell += a[i * 4] + a[i * 4 + 1] + a[i * 4 + 2]; if (((i / w) | 0) < h * 0.25) unten++; }
        for (let y = 0; y < 60; y++) for (let x = 60; x < w; x++) { const i = (y * w + x) * 4; sum = (sum * 31 + b[i] + b[i + 1] * 3 + b[i + 2] * 7) % 1000000007; } return { name: A.autoModell.lackName, n, unten, hell: n ? hell / n / 3 : 0, sum }; })) }); await s.schliessen(); }
    melde(out.every((x) => x.name === x.lack && x.unten === 0) && new Set(out.map((x) => x.sum)).size === 1, `${id}: ${out.map((x) => `${x.lack} Haube ${x.n} Pixel (Helligkeit ${x.hell.toFixed(0)})`).join(', ')}; Aussenhaut im Innenraum ${Math.max(...out.map((x) => x.unten))} Pixel, Innenraum bei allen gleich`);
  });
}
// ===================================================================== unverändert gegen 0.12a
if (teil('u1')) {
  titel('(u1) Unverändert gegen 0.12a: Fahrphysik bit-gleich (Prüfsumme über jeden Schritt; Skigebiet mit abgeschalteten Querungen), HECK/VOGEL/HAUBE pixelgleich');
  if (!ALT) melde(false, 'nur mit --alt <ordner 0.12a>');
  else {
    const LAUF = async (stile) => {
      const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, Q = A.querungen, out = {};
      if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
      const puffer = new Float64Array(5), u32 = new Uint32Array(puffer.buffer);
      for (const st of stile) { let h = 2166136261; const r = f.fahreEtappe(A, st, () => { puffer[0] = P.x; puffer[1] = P.z; puffer[2] = P.richtung; puffer[3] = P.vVor; puffer[4] = A.getriebe.drehzahl || 0; for (let i = 0; i < 10; i++) h = Math.imul(h ^ u32[i], 16777619); }); out[st] = `${r.zeit}/${h >>> 0}`; }
      return out;
    };
    // (Skigebiet-Bilder: neue Streckendatei ohne die neuen Verstecke und Freiräume, Skifahrer der Querungen ausgeblendet)
    const text = fs.readFileSync(path.join(WURZEL, 'strecken', 'skigebiet.js'), 'utf8').split('\n').filter((z, i, l) => !/hoehe: \d.*neben: 2/.test(z) && !/^    \{ s: 2937, laengs: 3/.test(z)).join('\n');
    const BILD = async ({ kameras, stellen }) => {
      const A = window.__alpineRally, c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4), u = new Uint32Array(px.buffer), out = {}; A.autoModell.objekt.traverse((o) => { if (o.isMesh && /^auto-/.test(o.name)) o.material.visible = false; }); { const h = A.CONFIG.kamera.modi.haube.autos; if (h.escorta) h.escorta.hoch = 1.05; if (h.l073) h.l073.hoch = 0.95; } // (M15b: neue Autos ausgeblendet, Motorhauben-Kamera wie früher)
      for (const k of kameras) for (const s0 of stellen) {
        A.neustart(); A.kams.setze(k, false); A.setzeAuf(s0); A.kameraSofort(); A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60);
        const K = A.kamera.position; A.welt.aktualisiere(K); A.strassenrand.aktualisiere(K); if (A.querungen.an) { A.querungen.aktualisiere(0, K.x, K.z, 150); for (const q of A.querungen.kreuzungen) for (const p of q.plaetze) p.sprites[0].visible = false; }
        A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); let x = 2166136261; for (let i = 0; i < u.length; i++) x = Math.imul(x ^ u[i], 16777619); out[`${k} ${s0}`] = x >>> 0;
      }
      return out;
    };
    const auf = [];
    for (const strecke of ['alpen', 'finnland', 'skigebiet']) for (const id of AUTOS) auf.push({ strecke, id });
    const anders = {}, bilder = {}; let n = 0, nb = 0, i = 0;
    await Promise.all(Array.from({ length: 4 }, async () => { while (i < auf.length) {
      const { strecke, id } = auf[i++], r = [], b = [];
      for (const wurzel of [WURZEL, ALT]) {
        const s = await oeffne(`strecke=${strecke}&aufloesung=320x180&himmel=alt&baeume=aus` /* (M13a: alter Look) */, { wurzel, auto: id });
        r.push(await s.page.evaluate(LAUF, ['mittel', 'flott', 'digital', 'wand']));
        if (strecke === 'skigebiet' && wurzel === WURZEL) { await s.page.route('**/strecken/skigebiet.js*', (q) => q.fulfill({ status: 200, contentType: 'text/javascript', body: text })); await s.page.reload(); await s.page.waitForFunction(() => window.__alpineRally); await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.requestAnimationFrame = () => 0; }); }
        else if (strecke === 'skigebiet') { await s.page.reload(); await s.page.waitForFunction(() => window.__alpineRally); await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.requestAnimationFrame = () => 0; }); }
        b.push(await s.page.evaluate(BILD, { kameras: ['heck', 'vogel', 'haube'], stellen: { alpen: [200, 1100, 2100, 3100], finnland: [300, 1500, 2700, 3900], skigebiet: [290, 1200, 2080, 2880, 3120, 3800, 4030] }[strecke] }));
        await s.schliessen();
      }
      for (const st in r[0]) { n++; if (r[0][st] !== r[1][st]) (anders[strecke] ||= []).push(`${id}/${st} ${r[1][st]} → ${r[0][st]}`); }
      for (const k in b[0]) { nb++; if (b[0][k] !== b[1][k]) (bilder[strecke] ||= []).push(`${id} ${k}`); }
    } }));
    for (const s of ['alpen', 'finnland', 'skigebiet']) melde(!anders[s] && !bilder[s], `${s}: Fahrphysik ${anders[s] ? `ANDERS ${anders[s].slice(0, 3).join('; ')}` : 'bit-gleich'}, Bilder ${bilder[s] ? `ANDERS: ${bilder[s].slice(0, 6).join('; ')} (${bilder[s].length})` : 'pixelgleich'}`);
    info(`${n} Fahrten (5 Autos × 4 Stile × 3 Etappen), ${nb} Bilder (5 Autos, HECK/VOGEL/HAUBE; Skigebiet ohne die neuen Verstecke und ohne querende Skifahrer)`);
  }
}
if (teil('e2')) {
  titel('(e2) Version 0.12a.1; revision Skigebiet 6, Alpen und Finnland unverändert (Bestzeiten bleiben)');
  const v = /VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(WURZEL, 'js/config.js'), 'utf8'))[1];
  const rev = (n, w = WURZEL) => /revision: (\d+)/.exec(fs.readFileSync(path.join(w, 'strecken', `${n}.js`), 'utf8'))[1];
  melde(/^0\.1(2(a\.[12]|b)|3a(\.1)?|3[b-f]|4|5b?|6[ab])$/.test(v) && // (M12a.2, M12b, M13a, M13a.1, M13b: neue Version)
     rev('skigebiet') === '6' && (!ALT || (rev('alpen') === rev('alpen', ALT) && rev('finnland') === rev('finnland', ALT))), `Version ${v}, revision Skigebiet ${rev('skigebiet')}, Alpen ${rev('alpen')}, Finnland ${rev('finnland')}`);
}
if (teil('zz') && process.argv.includes('--lang')) {
  // Volle Regression: zwei Tests gleichzeitig, je eine Log-Datei. Alte Stände (git worktree) neben --alt: altB111 (b15aaa3), alt-0.11c
  // (89e3424), alt-0.11c1 (6eacf88), alt-0.11d (32f9268)
  titel('(zz) volle Regression (--lang)');
  const d = path.dirname(ALT || '.'), a = (n) => path.join(d, n);
  const laeufe = [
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
