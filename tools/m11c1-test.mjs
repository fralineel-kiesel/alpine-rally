// Meilenstein 11c.1 prüfen:  node tools/m11c1-test.mjs --alt <ordner 0.11c> [--nur a,b,...] [--lang]
// (0.11c: git worktree add <ordner> 89e3424). Alles in Chromium (Playwright, Software-Grafik), kein echtes Handy, kein
// Gamepad, Ton nur gemessen (nicht gehört). Vorlage: tools/m11c-test.mjs.
//   Teil A – Skifahrer: (a) Grösse folgt 1/Entfernung, (b) keine Skifahrer über den Bergen/im Himmel (Start + 5 Stellen),
//       (c) Spawn/Despawn verdeckt (Sichtlinien), (d) Auslauf ≥ 60 m, Sturz mit Liegen/Aufstehen/Weiterfahren,
//       (e) Korridore frei, (f) Takt und Treffer wie 0.11c, (g) Alpen/Finnland bit- und pixelgleich
//   Teil B – Skifahrer-Bilder: (h) Posen × Stufen, (i) Farben fest, (j) Kontrast Jacke/Schnee, (k) Sturz-Ablauf,
//       (l) Zeichenzeit, (m) Alpen/Finnland
// Umgebungsvariablen: M11C1_AUTOS=rt4,l073 (weniger Autos), M11C1_NEU=1 (Testfahrer-Läufe neu statt aus /tmp/m11c1).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const teil = (k) => !NUR || NUR.includes(k);
const ALT = arg('--alt') ? path.resolve(arg('--alt')) : null; // 0.11c
let fehler = 0;
const ergebnisse = [];
let aktuell = null;
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (!ok) fehler++; if (aktuell) aktuell[ok ? 'ok' : 'rot']++; };
const info = (text) => console.log(`       ${text}`);
const LOG = '/tmp/m11c1';
fs.mkdirSync(LOG, { recursive: true });
const werkzeug = (name, argumente = [], wurzel = WURZEL, timeout = 3 * 3600000) => {
  const r = spawnSync(process.execPath, [path.join(wurzel, 'tools', name), ...argumente], { encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024, cwd: wurzel });
  return { code: r.status, text: `${r.stdout || ''}${r.stderr || ''}` };
};
const AUTOS = process.env.M11C1_AUTOS ? process.env.M11C1_AUTOS.split(',') : ['rt4', 'delto', 'imprexa', 'escorta', 'l073'];
const ALLRAD = ['rt4', 'delto', 'imprexa'].filter((a) => AUTOS.includes(a)), HINTERRAD = ['escorta', 'l073'].filter((a) => AUTOS.includes(a));
const G_DATEI = path.join(WURZEL, 'strecken', 'skigebiet.js');
if (!ALT) info('Vergleiche Alpen/Finnland nur mit --alt <ordner 0.11c> (git worktree add <ordner> 89e3424)');

// Spiel öffnen (wie m11a-test)
async function oeffne(wurzel, adresse = '', { auto, breite = 640, hoehe = 360, geraet, speicher = null, uhr = false, datei = null } = {}) {
  const s = await starteSpiel({ wurzel, breite, hoehe, ...(auto ? { auto } : {}), ...(geraet ? { geraet } : {}) });
  s.fehler = [];
  s.page.on('pageerror', (e) => s.fehler.push(String(e.message || e)));
  if (speicher) await s.page.addInitScript((sp) => { localStorage.clear(); for (const [k, v] of Object.entries(sp)) localStorage.setItem(k, v); }, speicher);
  // uhr: eigene Bild-Uhr (window.__bild(n, dt)), damit Bilder pixelgleich vergleichbar sind
  if (uhr) await s.page.addInitScript(() => {
    let jetzt = 0; const warte = [];
    performance.now = () => jetzt;
    window.requestAnimationFrame = (f) => { warte.push(f); return warte.length; };
    window.cancelAnimationFrame = () => {};
    window.__bild = (n, dt) => { for (let i = 0; i < n; i++) { jetzt += dt; for (const f of warte.splice(0)) f(jetzt); } };
  });
  // datei: andere Streckendatei unterschieben (wie tools/strecke-abfahren.mjs, über window.__streckeAdresse)
  if (datei) {
    const inhalt = fs.readFileSync(datei, 'utf8');
    await s.page.route('**/__strecke/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: inhalt }));
    await s.page.addInitScript((n) => { window.__streckeAdresse = `${location.origin}/__strecke/${n}`; }, path.basename(datei));
  }
  await s.page.goto(`${s.url}/index.html${adresse}`);
  await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000, polling: 100 });
  return s;
}
// höchstens n Aufgaben gleichzeitig
async function parallel(aufgaben, n = 3) {
  const out = new Array(aufgaben.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < aufgaben.length) { const k = i++; out[k] = await aufgaben[k](); } }));
  return out;
}
const STILE = ['vorsichtig', 'mittel', 'flott', 'digital', 'wand'];
// Testfahrer-Lauf (strecke-abfahren --json), Ergebnis in LOG zwischengespeichert
function testfahrerLauf(strecke, auto, wurzel = WURZEL, stand = 'neu', stile = STILE, extra = []) {
  const name = `fahrt-${stand}-${path.basename(strecke, '.js')}-${auto}-${stile.join('').slice(0, 24)}${extra.length ? `-${extra.join('').replace(/[^a-z0-9]/gi, '')}` : ''}`;
  const datei = path.join(LOG, `${name}.json`);
  if (fs.existsSync(datei) && !(stand === 'neu' && process.env.M11C1_NEU)) return Promise.resolve(JSON.parse(fs.readFileSync(datei, 'utf8')));
  const a = [path.join(wurzel, 'tools', 'strecke-abfahren.mjs'), strecke.includes('/') ? strecke : path.join(wurzel, 'strecken', `${strecke}.js`), '--auto', auto, '--stil', stile.join(','), '--json', datei, '--aus', datei.replace('.json', '.txt')];
  if (wurzel !== WURZEL) a.push('--wurzel', wurzel);
  a.push(...extra);
  return new Promise((ok, nein) => {
    const k = spawn(process.execPath, a, { cwd: WURZEL });
    let txt = ''; k.stdout.on('data', (d) => { txt += d; }); k.stderr.on('data', (d) => { txt += d; });
    k.on('close', () => { if (!fs.existsSync(datei)) { console.log(txt.slice(-1500)); nein(new Error(`strecke-abfahren ${strecke} ${auto} ${stand}`)); } else ok(JSON.parse(fs.readFileSync(datei, 'utf8'))); });
  });
}
const fmtZ = (t) => (t == null ? 'NICHT IM ZIEL' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`);
const relativ = (l) => { const a = (l || []).find((x) => x >= 0); return (l || []).map((x) => (x < 0 ? x : +(x - a).toFixed(9))); };
const kern = (x) => JSON.stringify({ zeit: x.zeit, cps: x.cps, aufpralle: x.aufpralle, aufprallListe: x.aufprallListe, zeitBei: relativ(x.zeitBei), wand: (x.wandKontakte || []).length, strafen: (x.motorStrafen || []).length, spruenge: x.spruenge });

// Sprungweiten an jeder Zone (wie m11a-test)
const WEITEN = (kmhs) => {
  const A = window.__alpineRally, P = A.physik, F = A.flug; A.anhalten = true; const out = {};
  for (const z of A.strecke.sprungZonen) {
    out[z.name] = [];
    for (const kmh of kmhs) {
      A.setzeAuf(z.kante - 6); P.vx = Math.sin(P.richtung) * kmh / 3.6; P.vz = Math.cos(P.richtung) * kmh / 3.6;
      const n0 = F.ereignis.landung, a0 = F.ereignis.abheben;
      for (let t = 0; t < 6 && F.ereignis.landung === n0; t += A.SCHRITT) A.physikSchritt(A.SCHRITT, { gas: 0.4, bremse: 0, lenkung: 0, handbremse: false }, true);
      const L = F.letzteLandung, belag = A.netz.belag[Math.round(L.s)];
      out[z.name].push(F.ereignis.abheben === a0 ? { kmh, ab: false } : { kmh, ab: true, weite: L.weite, verlust: L.verlust, klasse: L.klasse, belag, s: L.s, strafen: A.wand.strafen });
    }
  }
  return { out };
};
// Bild-Prüfsumme an festen Stellen (eigene Bild-Uhr, 320x180)
const BILD_SUMME = async ({ stellen }) => {
  const A = window.__alpineRally, out = [];
  for (const s0 of stellen) {
    A.setzeAuf(s0); A.kameraSofort(); window.__bild(3, 1000 / 60);
    const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
    let x = 0; for (let i = 0; i < px.length; i += 3) x = (x * 31 + px[i]) % 1000000007;
    out.push(`${w}x${h}:${x}`);
  }
  return out;
};
async function bildSummen(wurzel, strecke, schattenAn, stellen) {
  const sp = { 'alpineRally.einstellungen': JSON.stringify({ schatten: schattenAn }) };
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`, { uhr: true, speicher: sp });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(BILD_SUMME, { stellen });
  await s.schliessen();
  return r;
}
// Unveränderlich: Alpen/Finnland (Testfahrer bit-gleich zum Referenz-Stand, Längen, Sprünge, Bilder) – in jedem Teil (e, m, v, ac)
async function unveraendert(buchstabe, { bilder = true, stile = STILE } = {}) {
  titel(`(${buchstabe}) Alpen und Finnland unverändert: Testfahrer bit-gleich zum Referenz-Stand (alle Autos, Stile ${stile.join('/')}), Länge, Sprünge${bilder ? ', Bilder pixelgleich' : ''}`);
  if (!ALT) { melde(false, 'nur mit --alt <ordner 0.11c>'); return; }
  for (const strecke of ['alpen', 'finnland']) {
    const paare = await parallel(AUTOS.flatMap((id) => [() => testfahrerLauf(strecke, id, WURZEL, `neu${buchstabe}`, stile), () => testfahrerLauf(strecke, id, ALT, 'alt', stile)]), 4);
    const anders = []; let n = 0;
    AUTOS.forEach((id, k) => {
      const neu = paare[2 * k], alt = paare[2 * k + 1];
      for (const stil of stile) { n++; const x = neu.stile.find((q) => q.stil === stil), y = alt.stile.find((q) => q.stil === stil); if (kern(x) !== kern(y)) anders.push(`${id}/${stil} ${fmtZ(y.zeit)} → ${fmtZ(x.zeit)}`); }
    });
    melde(anders.length === 0, `${strecke}: ${n - anders.length} von ${n} Läufen bit-gleich (auch mit Wandkontakt)${anders.length ? ` – ANDERS: ${anders.join('; ')}` : ''}`);
  }
  for (const [strecke, laenge, weiten] of [['alpen', 3667.587, [16.6, 19.6, 22.5]], ['finnland', 4161.6, [14.5, 23.8, 38.0, 30.3]]]) {
    const s = await oeffne(WURZEL, `?menue=aus&ton=aus&strecke=${strecke}`, { auto: 'rt4' });
    const r = await s.page.evaluate(WEITEN, [100]);
    const L = await s.page.evaluate(() => window.__alpineRally.strecke.laenge);
    await s.schliessen();
    const w = Object.values(r.out).map((l) => l[0].weite);
    melde(Math.abs(L - laenge) <= 0.5 && w.length === weiten.length && w.every((x, i) => Math.abs(x - weiten[i]) <= 0.5), `${strecke}: Länge ${L.toFixed(3)} m, Sprünge bei 100 km/h (Audan) ${w.map((x) => x.toFixed(1)).join(' / ')} m (soll ${weiten.join(' / ')})`);
  }
  if (bilder) {
    const stellen = { alpen: [300, 1200, 2100, 3000, 3500], finnland: [600, 1500, 2600, 3500] };
    const anders = [];
    for (const strecke of ['alpen', 'finnland']) for (const sch of [true, false]) {
      const n = await bildSummen(WURZEL, strecke, sch, stellen[strecke]), a = await bildSummen(ALT, strecke, sch, stellen[strecke]);
      n.forEach((x, i) => { if (x !== a[i]) anders.push(`${strecke} ${sch ? 'AN' : 'AUS'} ${stellen[strecke][i]} m`); });
    }
    melde(anders.length === 0, `3D-Bilder (320x180) an ${2 * (5 + 4)} Stellen pixelgleich zum Referenz-Stand (SCHATTEN AN und AUS)${anders.length ? ` – ANDERS: ${anders.join(', ')}` : ''}`);
  }
}

// gemeinsame Helfer (aus m11b-test übernommen)
const STILE_S = ['mittel', 'flott', 'digital'];
const SKI = {};

// ===================================================================== Hilfen (aus m11c-test)
// ===================================================================== Teil A: Aufräumen
// Alle Objekte (Kollision und Deko) in den freien Zonen der Strecke (js/freiraum.js), nach Quelle
const IN_ZONEN = async () => {
  const A = window.__alpineRally, S = A.strecke;
  const { baueFreiraum } = await import('./js/freiraum.js');
  const F = baueFreiraum(S), q = {};
  const dk = A.deko || {};
  const quellen = {
    tannen: A.pflanzen.tannen, laub: A.pflanzen.laubbaeume, steine: A.pflanzen.steine, felsbrocken: A.pflanzen.felsbrocken || [],
    leben: A.leben.hindernisse || [], strassenrand: A.strassenrand.hindernisse || [], startZiel: (A.startZiel && A.startZiel.hindernisse) || [],
    tiere: (A.kuehe && A.kuehe.hindernisse) || [], fangnetze: (A.fangnetze && A.fangnetze.hindernisse) || [],
    jungTannen: Array.isArray(dk.jungTannen) ? dk.jungTannen : [], buesche: Array.isArray(dk.buesche) ? dk.buesche : [],
  };
  const zonen = F.zonen.map((z, k) => ({ k, name: z.s != null ? `Korridor ${z.s} m` : `Streifen ${z.von}–${z.bis} m`, objekte: [] }));
  for (const [n, l] of Object.entries(quellen)) for (const o of l) {
    if (o.x == null) continue;
    F.zonen.forEach((z, k) => {
      const nur = { an: true, zonen: [z] };
      const einzeln = (() => { // drin() nur für diese Zone
        if (z.art === 'rechteck') { const dx = o.x - z.x, dz = o.z - z.z, l = dx * z.tx + dz * z.tz, qq = -dx * z.tz + dz * z.tx, r = o.r || 0; return Math.abs(l) <= z.laengs + r && qq >= z.quer[0] - r && qq <= z.quer[1] + r; }
        S.abfrage(o.x, o.z, q); return q.s >= z.von && q.s <= z.bis && Math.sign(q.seite) === z.seite && q.abstand >= z.lat[0] - (o.r || 0) && q.abstand <= z.lat[1] + (o.r || 0);
      })();
      if (nur && einzeln) { S.abfrage(o.x, o.z, q); zonen[k].objekte.push(`${n} ${Math.round(q.s)} m`); }
    });
  }
  // Entfernte Bäume/Steine je Zone (Meter auf der Strecke)
  const E = A.pflanzen.freiraumEntfernt || { liste: [] };
  for (const z of zonen) z.entfernt = [];
  for (const e of E.liste) {
    S.abfrage(e.x, e.z, q);
    const k = F.zonen.findIndex((z) => (z.art === 'rechteck' ? (() => { const dx = e.x - z.x, dz = e.z - z.z, l = dx * z.tx + dz * z.tz, qq = -dx * z.tz + dz * z.tx; return Math.abs(l) <= z.laengs + 1 && qq >= z.quer[0] - 1 && qq <= z.quer[1] + 1; })() : q.s >= z.von - 1 && q.s <= z.bis + 1));
    if (k >= 0) zonen[k].entfernt.push({ art: e.art, s: q.s, abstand: q.abstand });
  }
  return { zonen, gesamt: { tannen: E.tannen, steine: E.steine, laub: E.laub } };
};
let zonenErgebnis = null;
async function zonenLesen() {
  if (zonenErgebnis) return zonenErgebnis;
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  zonenErgebnis = await s.page.evaluate(IN_ZONEN);
  await s.schliessen();
  return zonenErgebnis;
}
const spanne = (l) => (l.length ? `${Math.round(Math.min(...l))}–${Math.round(Math.max(...l))} m` : '–');
// ===================================================================== Teil C: querende Skifahrer
const FAHRER_CODE = fs.readFileSync(path.join(WURZEL, 'tools/testfahrer-browser.js'), 'utf8');
async function mitFahrer(s) { await s.page.evaluate((code) => { window.__alpineRally.anhalten = true; window.__fahrerUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); }, FAHRER_CODE); }
// Durch eine Kreuzung fahren (Testfahrer-Pfad Strassenmitte, Tempo digital), Rennzeit beim Start T0.
// art: 'durch' (fährt einfach), 'wartet' (sieht voraus: wäre die Fahrbahn bei der Ankunft belegt, Gas weg und bremsen),
// 'ohne' (Skifahrer ausgeschaltet: Vergleichszeit). Zeit = Fahrzeit vom Start (sK - 120 m) bis sK + 60 m plus Strafzeit
const KREUZ_FAHRT = async ({ kreuzung, T0s, arten, spur = false, VORAUS = 60 }) => {
  const f = await import(window.__fahrerUrl);
  const A = window.__alpineRally, S = A.strecke, Q = A.querungen, R = A.rennen, q = {};
  A.anhalten = true;
  const K = Q.kreuzungen[kreuzung], a = Math.round(K.s - 120), b = Math.round(K.s + 60);
  const voll = f.bauePfad(A, Array.from(S.px), Array.from(S.pz), f.PROFILE.digital);
  const out = [];
  for (const art of arten) for (const T0 of T0s) {
    A.neustart(); Q.zuruecksetzen();
    const p = f.bauePfad(A, Array.from(S.px.slice(a, b)), Array.from(S.pz.slice(a, b)), f.PROFILE.digital);
    for (let i = 0; i < p.n; i++) p.vZiel[i] = voll.vZiel[a + i];
    p.digital = true;
    const schritt = A.physikSchritt, pruefe = Q.pruefe;
    if (art === 'ohne') Q.pruefe = () => 0;
    let zz = 0; const spurL = [];
    let start = true, vorTreffer = null, nachTreffer = null, n0 = 0, minV = Infinity;
    A.physikSchritt = (dt, e, nf) => {
      if (start) { start = false; R.zustand = 'laeuft'; R.zeit = T0; R.naechsterCp = A.checkpoints.filter((c) => c.s < a).length; R.letztesS = a; A.stat.strafzeit = 0; A.stat.skifahrer = 0; }
      let ein = e;
      if (art === 'wartet') {
        // dem Takt folgen (wie ein Mensch, schaut ab VORAUS = 60 m voraus; weiter voraus bremst er öfter unnötig): kreuzt die Auto-Front die Spur der Skifahrer (längs −2 … +5 m um die Kreuzung: dort stehen sie auf der Fahrbahn, plus Trefferkreis),
        // darf in der eigenen Spur (Autobreite + Trefferkreis + 0.5 m Reserve je Seite) kein Skifahrer sein. Ankunft mit dem
        // jetzigen Tempo gerechnet (mindestens 4 m/s, sonst schöbe jedes Bremsen die Ankunft weit hinaus);
        // ist es dann belegt, den frühesten freien Moment suchen und nur so viel Gas wegnehmen / bremsen, dass die Front
        // erst dann ankommt
        S.abfrage(A.physik.x, A.physik.z, q);
        const df = K.s - q.s - A.CONFIG.kollision.autoLaenge / 2; // Front bis Kreuzungsmitte
        if (df > 5 && df < VORAUS) {
          const T = A.querZeit(), v = Math.max(2, A.physik.tempo), vPlan = Math.max(v, 4), vc = Math.max(v, 6);
          const dauer = 7 / vc + 0.15, band = A.CONFIG.kollision.autoBreite / 2 + A.CONFIG.querung.radius + 0.5;
          const frei = (t0) => { for (let u = t0; u <= t0 + dauer; u += 0.05) if (Q.inSpur(K, u, q.seite, band)) return false; return true; };
          // Ankunft der Front bei −5 m: vom jetzigen Tempo mit ca. 3 m/s² bis zum geplanten Tempo der Strecke (bergab
          // beschleunigt das Auto stark; mit festem Tempo würde er zu spät rechnen und unnötig auf die nächste Gruppe warten)
          let tRein = 0, vv = vPlan;
          for (let x = 0; x < df - 5; x += 1) { const ziel = voll.vZiel[Math.round(q.s + x)] || vv; vv = Math.min(Math.max(ziel, 4), Math.sqrt(vv * vv + 2 * 3 * 1)); tRein += 1 / vv; }
          if (!frei(T + tRein - 0.15)) {
            let T1 = T + tRein; while (!frei(T1 - 0.15) && T1 < T + 30) T1 += 0.05;
            const vSoll = (df - 5) / Math.max(0.1, T1 - T);
            if (v > vSoll) ein = { ...e, gas: 0, bremse: df < 12 ? 1 : Math.min(1, (v - vSoll) / 3) };
          }
        }
      }
      const v0 = A.physik.tempo, n = A.stat.skifahrer;
      schritt(dt, ein, nf);
      if (A.stat.skifahrer > n && !vorTreffer) { vorTreffer = v0; nachTreffer = A.physik.tempo; }
      if (art === 'wartet') minV = Math.min(minV, A.physik.tempo);
      if (spur && (zz++ % 30) === 0) { S.abfrage(A.physik.x, A.physik.z, q); spurL.push(`T${A.querZeit().toFixed(1)} d${(K.s - q.s).toFixed(0)} v${A.physik.tempo.toFixed(1)} g${ein.gas.toFixed(1)} b${ein.bremse.toFixed(1)} bel${Q.belegt(K, A.querZeit()) ? 1 : 0}`); }
    };
    let e;
    try { e = f.fahreStueck(A, p, p.n - 5); } finally { A.physikSchritt = schritt; Q.pruefe = pruefe; }
    out.push({ art, T0, zeit: e.zeit + A.stat.strafzeit, fahrt: e.zeit, fertig: e.fertig, treffer: A.stat.skifahrer, strafe: A.stat.strafzeit, vorTreffer, nachTreffer, minV, meldung: R.meldung && R.meldung.text, ...(spur ? { spurL } : {}) });
    R.zustand = 'bereit';
  }
  return out;
};
const kreuzCache = {};
async function kreuzFahrten(id) {
  if (kreuzCache[id]) return kreuzCache[id];
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet', { auto: id });
  await mitFahrer(s);
  const per = await s.page.evaluate(() => window.__alpineRally.querungen.kreuzungen.map((K) => K.periode));
  const out = [];
  for (let k = 0; k < 2; k++) {
    const T0s = Array.from({ length: 40 }, (_, i) => 30 + (i * per[k]) / 20); // zwei Perioden, alle 0.5 / 0.45 s
    out.push(await s.page.evaluate(KREUZ_FAHRT, { kreuzung: k, T0s, arten: ['ohne', 'durch', 'wartet'] }));
  }
  await s.schliessen();
  kreuzCache[id] = out;
  return out;
}
async function bildzeit(wurzel, strecke, s0, cp) {
  const s = await oeffne(wurzel, `?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`);
  await s.page.evaluate(() => new Promise((ok) => setTimeout(ok, 4500)));
  const r = await s.page.evaluate(async ([s0, cp]) => {
    const A = window.__alpineRally, P = A.physik;
    A.rennen.naechsterCp = cp; A.setzeAuf(s0); A.kameraSofort();
    P.vx = Math.sin(P.richtung) * 110 / 3.6; P.vz = Math.cos(P.richtung) * 110 / 3.6; A.testEingabe = { gas: 1 };
    const zeiten = []; let t0 = performance.now();
    await new Promise((ok) => { const f = () => { const t = performance.now(); zeiten.push(t - t0); t0 = t; if (zeiten.length < 150) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    A.testEingabe = null; zeiten.sort((a, b) => a - b);
    return zeiten[Math.floor(zeiten.length / 2)];
  }, [s0, cp]);
  await s.schliessen();
  return r;
}
const median = (l) => { const a = [...l].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };

// ===================================================================== Teil A: Skifahrer (Grösse, Sichtweite, verdeckt, Auslauf)
// (a) Pixelhöhe eines Skifahrers bei 30/60/100/150 m: Kamera auf Augenhöhe der Figur, waagrecht, Bild mit/ohne Sprite;
// Höhe = Zeilen mit Unterschied, gemittelt über 8 Unterpixel-Lagen der Kamera (sonst ±1 Pixel Rundung). 640x360
const GROESSE = async ({ abstaende }) => {
  const A = window.__alpineRally, Q = A.querungen, K = Q.kreuzungen[0], C = A.CONFIG.querung; A.anhalten = true; window.__bild(5, 1000 / 60);
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
  const w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const bild = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const Lm = (p, i) => 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
  for (const k of K.plaetze) for (const sp of k.sprites) sp.visible = false;
  const sp = K.plaetze[0].sprites[0];
  // Standort: Strasse 200 m vor der Kreuzung (Skifahrer auf der Strasse, Blick entlang der Strasse); Figur fest
  const S = A.strecke, i0 = Math.round(K.s - 150), x0 = S.px[i0], z0 = S.pz[i0], y0 = A.welt.bodenBei(x0, z0).h;
  const tx = S.tx[i0], tz = S.tz[i0];
  sp.position.set(x0, y0, z0); A.querungen.aktualisiere(0, 1e9, 1e9); // (Bild: Querung von der Seite)
  const { waehleBild } = await import('./js/skifahrerbild.js');
  const out = [];
  const fov = A.kamera.fov * Math.PI / 180;
  // Höhe der geänderten Zeilen (gemittelt über 8 Unterpixel-Lagen); voll = Sprite als volle Fläche (ohne Bild: exakt die
  // projizierte Grösse), sonst die gezeichnete Figur
  const miss = (d, voll) => {
    const mat = sp.material; if (voll) sp.material = new A.THREE.SpriteMaterial({ color: 0xff00ff, fog: false });
    let summe = 0, kSumme = 0, n = 0;
    for (let k = 0; k < 8; k++) {
      const dy = (k / 8) * (2 * d * Math.tan(fov / 2) / h); // Kamera um Bruchteile eines Pixels heben
      A.kamera.position.set(x0 - tx * d, y0 + 0.9 + dy, z0 - tz * d); A.kamera.lookAt(x0, y0 + 0.9 + dy, z0); A.kamera.updateMatrixWorld();
      if (!voll) waehleBild(sp, Math.atan2(tz, -tx), 0, tx, tz, (h / 2) / Math.tan(fov / 2), d); // (fährt quer zur Blickrichtung: Seitenbild, Stufe nach Grösse)
      sp.visible = true; const mit = bild(); sp.visible = false; const ohne = bild();
      let y1 = -1, y2 = 1e9, ks = 0, kn = 0;
      for (let i = 0; i < mit.length; i += 4) { const dd = Math.abs(Lm(mit, i) - Lm(ohne, i)); if (dd > 6) { const y = Math.floor(i / 4 / w); y1 = Math.max(y1, y); y2 = Math.min(y2, y); ks += dd; kn++; } }
      if (y1 >= 0) { summe += y1 - y2 + 1; kSumme += ks / kn; n++; }
    }
    if (voll) sp.material = mat;
    return { hoehe: n ? summe / n : 0, kontrast: n ? kSumme / n : 0 };
  };
  for (const d of abstaende) {
    const f = miss(d, false), q = miss(d, true);
    out.push({ d, hoehe: f.hoehe, flaeche: q.hoehe, soll: 1.7 * (h / 2) / (Math.tan(fov / 2) * d), sollFlaeche: sp.scale.y * (h / 2) / (Math.tan(fov / 2) * d), stufe: (() => { const v = sp.material.userData.u.uRahmen.value; return Math.round(v.w * 56) === 32 ? 'gross' : Math.round(v.w * 56) === 16 ? 'mittel' : 'klein'; })(), kontrast: f.kontrast, skala: sp.scale.y });
  }
  return { out, h, fov: A.kamera.fov };
};
if (teil('a')) {
  titel('(a) Skifahrer streng perspektivisch: Pixelhöhe ∝ 1/Entfernung bei 30/60/100/150 m (Abweichung ≤ 10 %), kein Mitwachsen');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=640x360', { uhr: true });
  const r = await s.page.evaluate(GROESSE, { abstaende: [30, 60, 100, 150] });
  await s.schliessen();
  const fig = r.out;
  for (const x of fig) info(`${x.d} m: Sprite ${x.flaeche.toFixed(2)} px (Soll ${x.sollFlaeche.toFixed(2)}), gezeichnete Figur ${x.hoehe.toFixed(2)} px (Stufe ${x.stufe}) bei ${r.h} px Bildhöhe (Person 1.7 m: ${x.soll.toFixed(2)} px; bei 320x180 ${(x.hoehe / 2).toFixed(1)} px), Kontrast ${x.kontrast.toFixed(0)}`);
  const abw = fig.map((x) => x.flaeche / x.sollFlaeche - 1), k = fig.map((x) => x.flaeche * x.d);
  melde(abw.every((a) => Math.abs(a) <= 0.1) && fig.every((x) => Math.abs(x.skala - fig[0].skala) < 1e-9), `Abweichung der Sprite-Höhe von Grösse/Entfernung: ${abw.map((a) => `${(a * 100).toFixed(1)} %`).join(' / ')}; Höhe × Entfernung ${k.map((x) => x.toFixed(0)).join(' / ')} (gleich = 1/d); Sprite fest ${fig[0].skala.toFixed(2)} m (Bild 2 x 2 m, Person 1.7 m)`);
  fs.writeFileSync(path.join(LOG, 'groesse.json'), JSON.stringify(fig));
  const RANG = await (async () => { const s2 = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet'); const q = await s2.page.evaluate(() => { const A = window.__alpineRally, C = A.CONFIG; return { sichtAb: C.querung.sichtAb, sw: [C.querung.sichtweite, C.skipiste.sichtweite], gr: [A.querungen.kreuzungen[0].plaetze[0].sprites[0].scale.y, A.skipiste.fahrer[0].sprites[0].scale.y] }; }); await s2.schliessen(); return q; })();
  melde(RANG.sichtAb === undefined && RANG.gr[0] === RANG.gr[1], `kein Mitwachsen mehr (querung.sichtAb entfernt), Querung und Piste gleich gross (Bild ${RANG.gr.join(' / ')} m), Sichtweite ${RANG.sw.join(' / ')} m`);
}
// (b) Keine Skifahrer über den Bergen / im Himmel: Kamera an Start und 5 Stellen, Rennzeit 0 … 60 s; Zähltest (sichtbare
// Skifahrer-Sprites weiter als die Sichtweite) und Pixelvergleich über der Horizontlinie (mit/ohne Skifahrer)
const HIMMEL = async ({ stellen, zeiten }) => {
  const A = window.__alpineRally, Q = A.querungen, P = A.skipiste, V = new A.THREE.Vector3(); A.anhalten = true;
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
  const w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const bild = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const sprites = []; for (const K of Q.kreuzungen) for (const p of K.plaetze) sprites.push(...p.sprites); for (const f of P.fahrer) sprites.push(...f.sprites);
  const out = [];
  for (const s0 of stellen) {
    A.setzeAuf(s0); A.kameraSofort(); window.__bild(2, 1000 / 60);
    // Horizont: Punkt 5 km voraus auf Kamerahöhe; Zeile im Bild (WebGL: Zeile 0 unten)
    const kp = A.kamera.position, dir = new A.THREE.Vector3(); A.kamera.getWorldDirection(dir); dir.y = 0; dir.normalize();
    V.set(kp.x + dir.x * 5000, kp.y, kp.z + dir.z * 5000).project(A.kamera); const hz = Math.round((V.y + 1) / 2 * h);
    let weit = 0, sichtbar = 0, oben = 0, maxD = 0, zoneN = 0; const wer = [];
    // Himmel-/Berg-Zone: Pixel, an denen man den Himmel oder die Bergreihen sieht (beide kurz magenta gezeichnet)
    for (const sp of sprites) sp.visible = false;
    const tausch = [A.welt.himmel, A.welt.berge.mesh].map((m) => { const alt = m.material; m.material = new A.THREE.MeshBasicMaterial({ color: 0xff00ff, fog: false, side: A.THREE.DoubleSide, depthWrite: alt.depthWrite, depthTest: alt.depthTest }); return [m, alt]; });
    const zb = bild(); for (const [m, alt] of tausch) m.material = alt;
    const zone = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (zb[i * 4] > 240 && zb[i * 4 + 1] < 15 && zb[i * 4 + 2] > 240) { zone[i] = 1; zoneN++; }
    for (const T of zeiten) {
      Q.aktualisiere(T, kp.x, kp.z); P.aktualisiere(T === zeiten[0] ? 0 : 3.7, kp.x, kp.z);
      const an = sprites.map((sp) => sp.visible);
      for (const sp of sprites) if (sp.visible) { sichtbar++; const d = Math.hypot(sp.position.x - kp.x, sp.position.z - kp.z); maxD = Math.max(maxD, d); if (d > 180.5) weit++; }
      const mit = bild(); for (const sp of sprites) sp.visible = false; const ohne = bild(); sprites.forEach((sp, i) => { sp.visible = an[i]; });
      for (let i = 0; i < w * h; i++) if (zone[i] && (mit[i * 4] !== ohne[i * 4] || mit[i * 4 + 1] !== ohne[i * 4 + 1] || mit[i * 4 + 2] !== ohne[i * 4 + 2])) { oben++; if (wer.length < 3) wer.push(`T${T} Zeile ${Math.floor(i / w)}`); }
    }
    out.push({ s0, hz, weit, sichtbar, oben, maxD, zoneN, wer });
  }
  return out;
};
if (teil('b')) {
  titel('(b) Keine Skifahrer über den Bergen oder im Himmel: am Start und an 5 weiteren Stellen, Rennzeit 0 … 60 s (Zähltest + Pixelvergleich in der Himmel-/Berg-Zone)');
  for (const [wurzel, name] of [[WURZEL, 'jetzt'], ...(ALT ? [[ALT, '0.11c']] : [])]) {
    const s = await oeffne(wurzel, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { uhr: true });
    await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
    const stellen = await s.page.evaluate(() => [window.__alpineRally.strecke.startS + 1, 700, 1500, 2100, 2700, 3400]);
    const r = await s.page.evaluate(HIMMEL, { stellen, zeiten: Array.from({ length: 13 }, (_, i) => i * 5) });
    await s.schliessen();
    for (const x of r) info(`${name} ${x.s0.toFixed(0)} m: ${x.sichtbar} Skifahrer-Bilder gezeichnet (weitester ${x.maxD.toFixed(0)} m), davon ${x.weit} weiter als 180 m, ${x.oben} geänderte Pixel in der Himmel-/Berg-Zone (${x.zoneN} Pixel Himmel/Bergreihen)${x.wer.length ? ` – ${x.wer.join(', ')}` : ''}`);
    if (wurzel === WURZEL) melde(r.every((x) => x.weit === 0 && x.oben === 0), `jetzt: 0 Skifahrer-Pixel vor Himmel/Bergen, 0 weiter als die Sichtweite an ${r.length} Stellen × 13 Zeitpunkten (gezeichnet ${r.reduce((a, x) => a + x.sichtbar, 0)})`);
    else info(`(0.11c zum Vergleich: ${r.reduce((a, x) => a + x.oben, 0)} Skifahrer-Pixel vor Himmel/Bergen, ${r.reduce((a, x) => a + x.weit, 0)} Skifahrer weiter als 180 m)`);
  }
}
// (c) Spawn/Despawn verdeckt: Marker (0.5 x 1.7 m, magenta) an jedem Start- und Endpunkt (alle Spuren, beide Kreuzungen,
// beide Pisten); Kamera hinter dem Auto alle 5 m der Strecke (höchstens 185 m entfernt), auf den Punkt gerichtet (auch was
// ausserhalb des Bildes läge, zählt); 640x360. Dazu über einen Takt: jedes Auftauchen/Verschwinden eines Sprites liegt an einem
// Weg-Ende oder an der Sichtweite
const ENDPUNKTE = async () => {
  const A = window.__alpineRally, T = A.THREE, st = A.strecke, Q = A.querungen; A.anhalten = true;
  const P = [];
  for (const K of Q.kreuzungen) for (let j = 0; j < 3; j++) { const b = K.bahnen[j], n = K.N - 1;
    P.push({ name: `Kreuzung ${K.s} m Spur ${j} Start`, x: b[0], y: b[1], z: b[2] }, { name: `Kreuzung ${K.s} m Spur ${j} Ende`, x: b[n * 6], y: b[n * 6 + 1], z: b[n * 6 + 2] }); }
  A.skipiste.pisten.forEach((pi, k) => pi.fahrer.forEach((f, j) => { const w = f.weg, n = f.M - 1;
    P.push({ name: `Piste ${k + 1} Fahrer ${j} Start`, x: w[0], y: w[1], z: w[2] }, { name: `Piste ${k + 1} Fahrer ${j} Ende`, x: w[n * 5], y: w[n * 5 + 1], z: w[n * 5 + 2] }); }));
  const mk = new T.Mesh(new T.BoxGeometry(0.5, 1.7, 0.5), new T.MeshBasicMaterial({ color: 0xff00ff, fog: false })); A.szene.add(mk);
  const aus = []; A.szene.traverse((o) => { if (o.isSprite && o.visible) aus.push(o); }); for (const o of aus) o.visible = false;
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl');
  const w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4);
  const kams = []; for (let s = 0; s < st.laenge - 1; s += 5) { A.setzeAuf(s); A.kameraSofort(); kams.push([s, A.kam.pos.x, A.kam.pos.y, A.kam.pos.z]); }
  const out = [];
  for (const p of P) {
    const y = p.y + 0.85; mk.position.set(p.x, y, p.z); // (Weg-y = Boden)
    let n = 0, mx = 0, wo = 0, nah = 1e9, geprueft = 0;
    for (const [s, cx, cy, cz] of kams) {
      const d = Math.hypot(cx - p.x, cz - p.z); nah = Math.min(nah, d); if (d > 185) continue; geprueft++;
      A.kamera.position.set(cx, cy, cz); A.kamera.lookAt(p.x, y, p.z); A.renderer.render(A.szene, A.kamera);
      g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px);
      let k = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 1] < 70 && px[i + 2] > 200) k++;
      if (k) { n++; if (k > mx) { mx = k; wo = s; } }
    }
    out.push({ name: p.name, nah, n, mx, wo, geprueft });
  }
  A.szene.remove(mk); for (const o of aus) o.visible = true;
  // über einen ganzen Takt (je Kreuzung 0 … Periode, alle 0.05 s; Pisten 60 s): Übergänge sichtbar/unsichtbar je Sprite, Kamera alle 20 m
  const ueber = { ende: 0, weite: 0, sonst: 0, sonstListe: [] };
  const sw = A.CONFIG.querung.sichtweite;
  for (let s = 0; s < st.laenge - 1; s += 20) {
    A.setzeAuf(s); A.kameraSofort(); const kx = A.kam.pos.x, kz = A.kam.pos.z;
    const bahnen = []; for (const K of Q.kreuzungen) for (const b of K.bahnen) bahnen.push([b, K.N, 6]);
    for (const pi of A.skipiste.pisten) for (const f of pi.fahrer) bahnen.push([f.weg, f.M, 5]);
    const nahBahn = bahnen.some(([b, N, k]) => { for (let i = 0; i < N; i += 20) if (Math.hypot(b[i * k] - kx, b[i * k + 2] - kz) < sw + 5) return true; return false; });
    if (!nahBahn) continue;
    let vorher = null;
    for (let T = 40; T < 70; T += 0.05) {
      Q.aktualisiere(T, kx, kz); A.skipiste.aktualisiere(0.05, kx, kz);
      const jetzt = [], ort = [];
      for (const K of Q.kreuzungen) for (const p of K.plaetze) { const sp = p.sprites[0]; jetzt.push(sp.visible); ort.push([sp.position.x, sp.position.z]); }
      for (const pi of A.skipiste.pisten) for (const f of pi.fahrer) { jetzt.push(f.sprites[0].visible); ort.push([f.x, f.z]); }
      if (vorher) jetzt.forEach((v, i) => {
        if (v === vorher.v[i]) return;
        const [x, z] = v ? ort[i] : vorher.o[i], d = Math.hypot(x - kx, z - kz);
        // an einem Weg-Ende (Start/Ende einer Bahn, ±1.5 m)?
        const amEnde = bahnen.some(([b, N, k]) => Math.hypot(b[0] - x, b[2] - z) < 1.5 || Math.hypot(b[(N - 1) * k] - x, b[(N - 1) * k + 2] - z) < 1.5);
        if (amEnde) ueber.ende++; else if (d > sw - 8) ueber.weite++; else { ueber.sonst++; if (ueber.sonstListe.length < 6) ueber.sonstListe.push(`Kamera ${s} m, ${d.toFixed(0)} m entfernt, T ${T.toFixed(2)}`); }
      });
      vorher = { v: jetzt, o: ort };
    }
  }
  return { out, ueber, hoeheBeiSichtweite: 1.7 * (h / 2) / (Math.tan(A.kamera.fov * Math.PI / 360) * sw), h };
};
if (teil('c')) {
  titel('(c) Skifahrer tauchen nie sichtbar auf und verschwinden nie sichtbar: Sichtlinien an allen Start-/Endpunkten (beide Kreuzungen, beide Pisten) und über einen ganzen Takt');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=640x360', { uhr: true });
  await s.page.evaluate(() => { window.__alpineRally.anhalten = true; window.__bild(5, 1000 / 60); });
  const r = await s.page.evaluate(ENDPUNKTE);
  await s.schliessen();
  const gruppen = {};
  for (const p of r.out) { const k = p.name.replace(/ (Spur|Fahrer) \d/, ''); (gruppen[k] ||= []).push(p); }
  for (const [k, l] of Object.entries(gruppen)) info(`${k}: ${l.length} Punkte, nächste Strassenstelle ${Math.min(...l.map((p) => p.nah)).toFixed(0)} m, von ${l.reduce((a, p) => a + p.geprueft, 0)} Kamerastellen geprüft, sichtbar ${l.reduce((a, p) => a + p.n, 0)}×${l.some((p) => p.n) ? ` (max ${Math.max(...l.map((p) => p.mx))} px)` : ''}`);
  melde(r.out.every((p) => p.n === 0), `${r.out.length} Start-/Endpunkte: 0 sichtbar (Marker 1.7 m, alle Kamerastellen ≤ 185 m)`);
  info(`über einen Takt: ${r.ueber.ende} Wechsel an Weg-Enden (verdeckt, siehe oben), ${r.ueber.weite} an der Sichtweite (dort ${r.hoeheBeiSichtweite.toFixed(1)} px hoch bei ${r.h} px Bildhöhe, ${(r.hoeheBeiSichtweite * 180 / r.h).toFixed(1)} px bei 320x180)`);
  melde(r.ueber.sonst === 0, `kein Auftauchen/Verschwinden mitten im Sichtfeld (${r.ueber.sonst})${r.ueber.sonstListe.length ? `: ${r.ueber.sonstListe.join('; ')}` : ''}`);
}
// (d) Auslauf nach der Strasse und Sturz: Getroffener liegt, steht auf, fährt bis ans (verdeckte) Ende weiter
const STURZ = async () => {
  const A = window.__alpineRally, Q = A.querungen, K = Q.kreuzungen[0], C = A.CONFIG.querung, F = C.fall;
  A.anhalten = true; Q.zuruecksetzen();
  // Skifahrer von Takt k (allein oder erster), Treffer mitten auf der Strasse erzwingen
  let k = 10; while (Q.gruppe(K, k) !== 1) k++;
  const T0 = k * K.periode - K.phase - K.vor + (K.tRein + K.tRaus) / 2;
  const p = K.plaetze[(k % (K.plaetze.length / 3)) * 3];
  Q.aktualisiere(T0 - 0.05, 1e9, 1e9); p.takt = k; p.getroffen = true; p.tTreffer = T0; p.wTreffer = Q.wegZeit(K, k, 0, T0);
  const ablauf = [];
  for (let d = 0; d < 30; d += 0.1) {
    Q.aktualisiere(T0 + d, K.ende[1][0], K.ende[1][1] + 1); // (Kamera nah, damit nichts an der Sichtweite verschwindet)
    const sp = p.sprites[0];
    ablauf.push({ d: +d.toFixed(1), sichtbar: sp.visible, x: sp.position.x, z: sp.position.z });
  }
  const weg = ablauf.filter((a) => a.sichtbar);
  const letzter = weg[weg.length - 1], ende = K.ende[1];
  const still = ablauf.filter((a) => a.d >= F.purzeln && a.d < F.purzeln + F.liegen && a.sichtbar);
  const bewegtNach = ablauf.find((a, i) => i > 0 && a.d > 0.5 && Math.hypot(a.x - ablauf[i - 1].x, a.z - ablauf[i - 1].z) > 0.05);
  return { auslauf: Q.kreuzungen.map((x) => x.auslauf), liegen: still.length * 0.1, bewegtAb: bewegtNach ? bewegtNach.d : null, letzterAbstand: Math.hypot(letzter.x - ende[0], letzter.z - ende[1]), weg: letzter.d, V: Q.liegen };
};
if (teil('d')) {
  titel('(d) Auslauf: nach der Strasse noch ≥ 60 m den Hang hinunter bis in die Verdeckung; Getroffener liegt ca. 1.5 s, steht auf und fährt weiter bis zum Ende');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const r = await s.page.evaluate(STURZ);
  await s.schliessen();
  melde(r.auslauf.every((a) => a >= 60), `Auslauf ab dem Bankett: ${r.auslauf.map((a) => `${a.toFixed(0)} m`).join(' / ')} (2940 / 3200 m)`);
  melde(r.liegen >= 1.4 && r.bewegtAb != null && r.bewegtAb >= r.V - 0.05 && r.letzterAbstand < 2, `Sturz: liegt ${r.liegen.toFixed(1)} s, bewegt sich wieder ab ${r.bewegtAb} s (purzeln + liegen + aufstehen = ${r.V.toFixed(1)} s), zuletzt gezeichnet ${r.letzterAbstand.toFixed(1)} m vor dem verdeckten Ende (${r.weg.toFixed(1)} s nach dem Treffer)`);
}
if (teil('e')) {
  titel('(e) Korridore der Pistenkreuzungen bleiben frei (Felsgruppen ausserhalb): 0 Objekte');
  const r = await zonenLesen();
  for (const z of r.zonen.filter((x) => /Korridor (2940|3200) m/.test(x.name))) melde(z.objekte.length === 0, `${z.name}: ${z.objekte.length} Objekte${z.objekte.length ? `: ${z.objekte.slice(0, 8).join(', ')}` : ''}`);
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const f = await s.page.evaluate(() => { const A = window.__alpineRally, q = {}; return A.felsgruppen.orte.map((o) => { A.strecke.abfrage(o.x, o.z, q); return `${q.s.toFixed(0)} m, ${q.abstand.toFixed(0)} m ${q.seite < 0 ? 'links' : 'rechts'}`; }); });
  await s.schliessen();
  info(`Felsgruppen: ${f.join('; ')}`);
}
const TAKT_FOLGE = () => {
  const A = window.__alpineRally, Q = A.querungen, out = [];
  for (const K of Q.kreuzungen) { let l = ''; for (let T = 0; T < 600; T += 0.01) l += Q.belegt(K, T) ? '1' : '0'; out.push(l); }
  return { folgen: out, verlust: Q.verlust, strafe: A.CONFIG.querung.strafe, radius: A.CONFIG.querung.radius, perioden: Q.kreuzungen.map((K) => [K.periode, K.phase]) };
};
if (teil('f')) {
  titel('(f) Takt und Treffer-Werte wie 0.11c: Belegung der Fahrbahn (0 … 600 s, alle 0.01 s), Tempoverlust, Strafe, Trefferkreis');
  if (!ALT) melde(false, 'nur mit --alt');
  else {
    const r = [];
    for (const w of [WURZEL, ALT]) { const s = await oeffne(w, '?menue=aus&ton=aus&strecke=skigebiet'); r.push(await s.page.evaluate(TAKT_FOLGE)); await s.schliessen(); }
    const anders = r[0].folgen.map((f, k) => { let n = 0; for (let i = 0; i < f.length; i++) if (f[i] !== r[1].folgen[k][i]) n++; return n; });
    melde(anders.every((n) => n <= 2), `Belegung gleich wie 0.11c (abweichende Zeitpunkte: ${anders.join(' / ')} von ${r[0].folgen[0].length}; Rundung an den Rändern erlaubt bis 2)`);
    melde(r[0].verlust === r[1].verlust && r[0].strafe === r[1].strafe && r[0].radius === r[1].radius && JSON.stringify(r[0].perioden) === JSON.stringify(r[1].perioden), `Tempoverlust ${(r[0].verlust * 100).toFixed(1)} %, Strafe +${r[0].strafe} s, Kreis ${r[0].radius} m, Periode/Phase ${JSON.stringify(r[0].perioden)} (0.11c gleich)`);
  }
}
if (teil('g')) await unveraendert('g', { bilder: true });

// ===================================================================== Teil B: Skifahrer-Bilder
// (h) Bilder je Pose und Stufe im Atlas (nicht leer, Figur passt ins Bild), (i) Farben fest je Nummer
const ATLAS_INFO = async () => {
  const M = await import('./js/skifahrerbild.js'), { CONFIG } = await import('./js/config.js');
  const A = M.skifahrerAtlas(), d = A.leinwand.c.getContext('2d').getImageData(0, 0, A.breite, A.hoehe).data;
  const zellen = M.STUFEN.map((S, st) => Array.from({ length: M.BILDER }, (_, nr) => {
    let n = 0, jacke = 0, hose = 0, helm = 0, rand = 0;
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
      const i = ((A.y0[st] + v) * A.breite + nr * S + u) * 4; if (d[i + 3] < 128) continue; n++;
      if (d[i] === 255 && d[i + 1] === 0 && d[i + 2] === 0) jacke++; if (d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 255) hose++; if (d[i] === 255 && d[i + 1] === 0 && d[i + 2] === 255) helm++;
      const koerper = (d[i] === 255 && d[i + 1] === 0 && d[i + 2] === 0) || (d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 255) || (d[i] === 255 && d[i + 1] === 0 && d[i + 2] === 255);
      if (koerper && (u === 0 || u === S - 1 || v === 0)) rand++; // (Körper am Rand = abgeschnitten; Ski-Spitzen dürfen hin)
    }
    return { n, jacke, hose, helm, rand };
  }));
  let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) % 1000000007;
  const farben = Array.from({ length: 40 }, (_, k) => JSON.stringify(M.skifahrerFarben(k))).join(';');
  return { zellen, stufen: M.STUFEN, posen: M.POSEN, bilder: M.BILDER, hash: h, farben, jacken: CONFIG.skifahrer.jacken.length, hosen: CONFIG.skifahrer.hosen.length, helme: CONFIG.skifahrer.helme.length,
    verwendet: [...new Set([...window.__alpineRally.querungen.kreuzungen.flatMap((K) => K.plaetze.map((p) => p.sprites[0].material.userData.farben.jacke)), ...window.__alpineRally.skipiste.fahrer.map((f) => f.sprites[0].material.userData.farben.jacke)])].length };
};
if (teil('h') || teil('i')) {
  const r = [];
  for (let k = 0; k < 2; k++) { const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet'); r.push(await s.page.evaluate(ATLAS_INFO)); await s.schliessen(); }
  if (teil('h')) {
    titel('(h) Skifahrer-Bilder: alle Posen in allen drei Stufen vorhanden (Zähltest), Figur mit Jacke, Hose und Helm, nichts am Rand abgeschnitten');
    const x = r[0], namen = ['gross', 'mittel', 'klein'];
    x.zellen.forEach((l, st) => info(`Stufe ${namen[st]} (${x.stufen[st]} px): ${l.filter((z) => z.n > 0).length} von ${x.bilder} Bildern gezeichnet, Pixel je Bild ${Math.min(...l.map((z) => z.n))}–${Math.max(...l.map((z) => z.n))}`));
    const posen = Object.entries(x.posen).map(([k, v]) => `${k} ${v}`).join(', ');
    melde(x.zellen.every((l) => l.length === 16 && l.every((z) => z.n > 0 && z.jacke > 0 && z.hose > 0)) && Object.values(x.posen).reduce((a, b) => a + b, 0) === 16, `3 Stufen × 16 Bilder, je Bild Jacke und Hose vorhanden; Posen: ${posen}`);
    const ohneHelm = [], amRand = [];
    x.zellen.forEach((l, st) => l.forEach((z, nr) => { if (z.helm === 0) ohneHelm.push(`${namen[st]} ${nr}`); if (z.rand > 0) amRand.push(`${namen[st]} ${nr} (${z.rand})`); }));
    melde(ohneHelm.length === 0 && amRand.length === 0, `Helm in jedem Bild${ohneHelm.length ? ` – FEHLT: ${ohneHelm.join(', ')}` : ''}; Körper (Jacke, Hose, Helm) nie am Bildrand${amRand.length ? ` – AM RAND: ${amRand.join(', ')}` : ''}`);
  }
  if (teil('i')) {
    titel('(i) Farben: mindestens 8 Jackenfarben, 4 Hosen, mehrere Helme; fest je Skifahrer-Nummer (zwei Läufe bit-gleich)');
    melde(r[0].jacken >= 8 && r[0].hosen >= 4 && r[0].helme >= 3, `${r[0].jacken} Jacken, ${r[0].hosen} Hosen, ${r[0].helme} Helme; im Spiel verwendet: ${r[0].verwendet} verschiedene Jacken`);
    melde(r[0].hash === r[1].hash && r[0].farben === r[1].farben, `Atlas (Prüfsumme ${r[0].hash}) und Farben der Nummern 0…39 in zwei Läufen ${r[0].hash === r[1].hash && r[0].farben === r[1].farben ? 'gleich' : 'ANDERS'}`);
  }
}
// (j) Kontrast Jacke gegen Schnee: je Jackenfarbe ein Skifahrer (Stufe gross, von vorn) 11 m vor der Kamera (5 m hoch, wie im
// Spiel schräg von oben), einmal auf der präparierten Piste (2680 m, Mitte), einmal im Tiefschnee neben der Strasse (2940 m,
// 18 m links, im freien Korridor). Jacke = Pixel, die mit Jacke/Streifen in Magenta magenta werden; Hintergrund = dieselben Pixel
// ohne Figur. Helligkeit: Unterschied der mittleren Helligkeit; Farbe: mittlerer grösster Kanal-Unterschied (R, G oder B)
const KONTRAST_J = async () => {
  const A = window.__alpineRally, S = A.strecke, M = await import('./js/skifahrerbild.js'), { CONFIG } = await import('./js/config.js');
  A.anhalten = true; window.__bild(5, 1000 / 60);
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const bild = () => { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const L = (p, i) => 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
  const alle = []; A.szene.traverse((o) => { if (o.isSprite && o.visible) alle.push(o); }); for (const o of alle) o.visible = false;
  const out = [];
  for (const [name, i0, lat] of [['Piste', 2680, 0], ['Tiefschnee', 2940, -18]]) {
    const sx = S.px[i0] - S.tz[i0] * lat, sz = S.pz[i0] + S.tx[i0] * lat, sy = A.welt.bodenBei(sx, sz).h;
    for (let k = 0; k < CONFIG.skifahrer.jacken.length; k++) {
      const sp = M.skifahrerSprite(k); A.szene.add(sp); sp.position.set(sx, sy, sz);
      // (Kamera schräg von oben wie im Spiel: hinter der Figur liegt Schnee, nicht der Horizont)
      A.kamera.position.set(sx - S.tx[i0] * 10, sy + 5, sz - S.tz[i0] * 10); A.kamera.lookAt(sx, sy + 0.9, sz); A.kamera.updateMatrixWorld();
      M.waehleBild(sp, Math.atan2(-S.tx[i0], -S.tz[i0]), 0, S.tx[i0], S.tz[i0], (h / 2) / Math.tan(A.kamera.fov * Math.PI / 360), 11);
      const mit = bild(); const u = sp.material.userData.u, j0 = u.uJacke.value.clone(), s0 = u.uStreifen.value.clone();
      u.uJacke.value.setRGB(1, 0, 1); u.uStreifen.value.setRGB(1, 0, 1); const maske = bild(); u.uJacke.value.copy(j0); u.uStreifen.value.copy(s0);
      sp.visible = false; const ohne = bild();
      let n = 0, lj = 0, ls = 0, fd = 0;
      for (let i = 0; i < maske.length; i += 4) if (maske[i] > 200 && maske[i + 1] < 60 && maske[i + 2] > 200) {
        n++; lj += L(mit, i); ls += L(ohne, i); fd += Math.max(Math.abs(mit[i] - ohne[i]), Math.abs(mit[i + 1] - ohne[i + 1]), Math.abs(mit[i + 2] - ohne[i + 2]));
      }
      out.push({ hg: name, jacke: CONFIG.skifahrer.jacken[k][0], muster: !!CONFIG.skifahrer.jacken[k][2], n, jacke_L: lj / n, schnee_L: ls / n, hell: Math.abs(lj - ls) / n, farbe: fd / n });
      A.szene.remove(sp);
    }
  }
  for (const o of alle) o.visible = true;
  return out;
};
if (teil('j')) {
  titel('(j) Kontrast Jacke gegen Schnee: jede Jackenfarbe ≥ 40 Stufen Helligkeits- oder Farbunterschied, vor Piste und Tiefschnee (gerendert, 640x360)');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=640x360', { uhr: true });
  const r = await s.page.evaluate(KONTRAST_J);
  await s.schliessen();
  for (const x of r) info(`${x.hg} ${x.jacke}${x.muster ? ' (weiss mit Muster)' : ''}: Jacke ${x.jacke_L.toFixed(0)}, Schnee ${x.schnee_L.toFixed(0)} → Helligkeit ${x.hell.toFixed(0)}, Farbe ${x.farbe.toFixed(0)} Stufen (${x.n} Pixel)`);
  fs.writeFileSync(path.join(LOG, 'kontrast-jacken.json'), JSON.stringify(r));
  const k = (x) => Math.max(x.hell, x.farbe);
  melde(r.length >= 16 && r.every((x) => k(x) >= 40 && x.n > 20), `${r.length / 2} Jackenfarben × 2 Hintergründe: kleinster Kontrast ${Math.min(...r.map(k)).toFixed(0)} Stufen (Helligkeit allein: ${Math.min(...r.map((x) => x.hell)).toFixed(0)}–${Math.max(...r.map((x) => x.hell)).toFixed(0)})`);
}
// (k) Sturz-Ablauf im Spiel: Bilder nach einem Treffer (Fall 4 Bilder, liegt, aufstehen 2 Bilder, dann wieder fahren)
const STURZ_BILDER = async () => {
  const A = window.__alpineRally, Q = A.querungen, K = Q.kreuzungen[0], M = await import('./js/skifahrerbild.js'), F = A.CONFIG.querung.fall;
  A.anhalten = true; Q.zuruecksetzen();
  const R = M.skifahrerAtlas().rahmen, welches = (v) => { for (let st = 0; st < 3; st++) for (let nr = 0; nr < 16; nr++) { const r = R[st][nr]; if (Math.abs(Math.min(v.x, v.x + v.z) - r[0]) < 1e-6 && Math.abs(v.y - r[1]) < 1e-6) return nr; } return -1; };
  let k = 10; while (Q.gruppe(K, k) !== 1) k++;
  const T0 = k * K.periode - K.phase - K.vor + (K.tRein + K.tRaus) / 2, p = K.plaetze[(k % (K.plaetze.length / 3)) * 3];
  Q.aktualisiere(T0 - 0.05, 1e9, 1e9); p.takt = k; p.getroffen = true; p.tTreffer = T0; p.wTreffer = Q.wegZeit(K, k, 0, T0);
  const folge = [];
  const kx = A.strecke.px[K.s - 20], kz = A.strecke.pz[K.s - 20];
  for (let d = 0; d < 4; d += 0.05) { Q.aktualisiere(T0 + d, kx, kz); folge.push(p.sprites[0].visible ? welches(p.sprites[0].material.userData.u.uRahmen.value) : -2); }
  return { folge, B: M.BILD, F };
};
if (teil('k')) {
  titel('(k) Sturz spielt vollständig: Fall (4 Bilder), liegt, aufstehen (2 Bilder), fährt weiter');
  const s = await oeffne(WURZEL, '?menue=aus&ton=aus&strecke=skigebiet');
  const r = await s.page.evaluate(STURZ_BILDER);
  await s.schliessen();
  const lauf = []; for (const n of r.folge) if (!lauf.length || lauf[lauf.length - 1][0] !== n) lauf.push([n, 1]); else lauf[lauf.length - 1][1]++;
  info(`Bilder (alle 0.05 s): ${lauf.map(([n, c]) => `${n}×${c}`).join(' ')}`);
  const B = r.B, fall = [0, 1, 2, 3].every((i) => r.folge.includes(B.fall + i)), liegt = r.folge.filter((n) => n === B.liegt).length * 0.05;
  const auf = r.folge.includes(B.aufstehen) && r.folge.includes(B.aufstehen + 1), danach = r.folge.slice(r.folge.lastIndexOf(B.aufstehen + 1) + 1);
  melde(fall && Math.abs(liegt - r.F.liegen) < 0.11 && auf && danach.length > 5 && danach.every((n) => n >= 0 && n <= 8), `Fall-Bilder 4/4 ${fall ? 'ja' : 'NEIN'}, liegt ${liegt.toFixed(2)} s, aufstehen 2/2 ${auf ? 'ja' : 'NEIN'}, danach fährt er (Bilder ${[...new Set(danach)].join(',')})`);
}
// (l) Bildzeit: reine Zeichenzeit an Stellen mit Skifahrern, mit und ohne Skifahrer-Sprites (Kosten) und gegen 0.11c
const ZEICHEN = async ({ stellen, n, ohne }) => {
  const A = window.__alpineRally; A.anhalten = true; window.__bild(5, 1000 / 60);
  const echt = () => (window.__perf || (window.__perf = Object.getPrototypeOf(performance).now.bind(performance)))();
  const ski = []; if (A.querungen && A.querungen.an) for (const K of A.querungen.kreuzungen) for (const p of K.plaetze) ski.push(...p.sprites);
  if (A.skipiste && A.skipiste.fahrer) for (const f of A.skipiste.fahrer) ski.push(...f.sprites);
  const out = [];
  for (const [s0, T] of stellen) {
    A.setzeAuf(s0); A.kameraSofort(); window.__bild(1, 1000 / 60);
    if (A.querungen && A.querungen.an) { A.rennen.zeit = T; A.querungen.aktualisiere(T, A.kamera.position.x, A.kamera.position.z, 150); }
    const an = ski.map((x) => x.visible); if (ohne) for (const x of ski) x.visible = false;
    const g = A.renderer.getContext(), px = new Uint8Array(4), z = [];
    for (let i = 0; i < n; i++) { const a = echt(); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); z.push(echt() - a); }
    ski.forEach((x, i) => { x.visible = an[i]; });
    z.sort((x, y) => x - y); out.push({ min: z[0], sichtbar: an.filter(Boolean).length });
  }
  return out;
};
async function zeichenzeit(buchstabe, stellen, titelText) {
  titel(titelText);
  const v = { alt: [], neu: [], ohne: [] };
  for (let d = 0; d < 5; d++) for (const [k, w, ohne] of [['alt', ALT, false], ['neu', WURZEL, false], ['ohne', WURZEL, true]]) {
    if (!w) continue;
    const s = await oeffne(w, '?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180', { uhr: true });
    v[k].push(await s.page.evaluate(ZEICHEN, { stellen, n: 41, ohne }));
    await s.schliessen();
  }
  const med = (k, i) => median(v[k].map((r) => r[i].min));
  const sum = (k) => (v[k].length ? stellen.reduce((a, _, i) => a + med(k, i), 0) : null);
  info(stellen.map(([s0], i) => `${s0} m: 0.11c ${v.alt.length ? med('alt', i).toFixed(2) : '–'}, jetzt ${med('neu', i).toFixed(2)} ms (${v.neu[0][i].sichtbar} Skifahrer sichtbar), ohne Skifahrer ${med('ohne', i).toFixed(2)} ms`).join('; '));
  fs.writeFileSync(path.join(LOG, `zeichenzeit-${buchstabe}.json`), JSON.stringify(v));
  const sa = sum('alt'), sn = sum('neu'), so = sum('ohne');
  info(`Kosten der Skifahrer-Sprites (jetzt mit/ohne): ${((sn / so - 1) * 100).toFixed(1)} %`);
  melde(!sa || sn <= sa * 1.05, `Zeichenzeit (Minimum aus 41, Median aus 5) Summe ${sa ? `${sa.toFixed(2)} → ${sn.toFixed(2)} ms (${((sn / sa - 1) * 100).toFixed(1)} % gegen 0.11c, Grenze +5 %)` : sn.toFixed(2)}`);
}
if (teil('l')) await zeichenzeit('l', [[2210, 0], [2900, 46.5], [3180, 46.5], [3205, 40]], '(l) Bildzeit mit den neuen Skifahrern: reine Zeichenzeit an 4 Stellen mit Skifahrern (320x180), gegen 0.11c und mit/ohne Skifahrer');
if (teil('m')) await unveraendert('m', { bilder: true });

// @@TESTS@@

// ===================================================================== Ende
console.log('\nZusammenfassung:');
for (const e of ergebnisse) console.log(`  ${e.rot ? 'ROT ' : 'grün'} ${e.titel.slice(0, 110)} (${e.ok} ok${e.rot ? `, ${e.rot} rot` : ''})`);
console.log(fehler ? `\n${fehler} Prüfung(en) rot` : '\nalles grün');
process.exit(fehler ? 1 : 0);
