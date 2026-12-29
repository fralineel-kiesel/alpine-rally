// Abkürzungen messen, Kurven sperren oder freigeben und Sperren planen (M1.1, seit M1.2 mit Sperrquote).
//
//   node tools/abkuerzungen.mjs           Analyse vorher, Sperren planen, in die Streckendatei (erzeugt.abkuerzungen) schreiben,
//                                         danach im Spiel nachprüfen
//   node tools/abkuerzungen.mjs --pruefen nur nachprüfen (nichts schreiben)
//   ... --strecke <id oder Datei>         andere Strecke (Standard alpen; seit M10b). Erwartung 127/2/342/84 nur für die Alpen
//   node tools/abkuerzungen.mjs --nur-reihen  (seit M2a.1) nur die Reihen der schon gesperrten Kurven
//                                         neu planen. Welche Kurven gesperrt/frei sind ("nichtSchneiden",
//                                         "schneiden") bleibt genau gleich, danach wird nachgeprüft
//     --offen <datei>                     dazu: Liste der offenen Linien der alten Version (von --offen-merken).
//                                         Alles, was dort zu war, muss wieder zu sein, und in den freien
//                                         Kurven bleibt offen, was offen war
//   node tools/abkuerzungen.mjs --pruefen --offen-merken <datei>   offene Linien in <datei> schreiben
//   --auto rt4                            (seit M8a) mit einem anderen Fahrprofil laden; Standard "prototyp" (Referenz)
//
// Braucht Playwright mit Chromium (in der Testumgebung vorhanden). Startet einen
// kleinen Webserver, öffnet das Spiel im Headless-Browser und rechnet dort mit
// dem echten Gelände und den echten Hindernissen. Das Spiel selbst lädt nichts davon.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { leseErzeugt, schreibeErzeugt, streckenWahl } from './strecke-erzeugt.mjs';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nurPruefen = process.argv.includes('--pruefen');
const nurReihen = process.argv.includes('--nur-reihen');
const argWert = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const offenDatei = argWert('--offen'), offenMerken = argWert('--offen-merken');
const REFERENZ = offenDatei ? JSON.parse(fs.readFileSync(path.resolve(offenDatei), 'utf8')) : null;
const AUTO = argWert('--auto') || 'prototyp'; // M8a: Fahrprofil (Referenz: prototyp)
const WAHL = streckenWahl(); // M10b: --strecke <id oder Datei> (Standard alpen); erzeugte Daten gehen in diese Datei
// Erwartung der Kurven-Zahlen ("übrig in Kurve"): nur für die Alpen bekannt (Referenzwerte seit M2a.1)
const ERWARTUNG = WAHL.id === 'alpen' ? '127/2/342/84' : null;

// Playwright suchen (lokal oder global installiert)
async function ladePlaywright() {
  for (const versuch of [
    () => import('playwright'),
    () => import(createRequire(import.meta.url).resolve('playwright', { paths: [process.env.NODE_PATH || '', '/opt/node22/lib/node_modules'] })),
  ]) {
    try { return await versuch(); } catch { /* weiter */ }
  }
  throw new Error('Playwright nicht gefunden (npm i -g playwright)');
}

// kleiner Webserver für den Projektordner
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const datei = path.join(WURZEL, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!datei.startsWith(WURZEL) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(datei).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const URL_SPIEL = `http://localhost:${server.address().port}/index.html?menue=aus&auto=${encodeURIComponent(AUTO)}&strecke=${encodeURIComponent(WAHL.id)}`; // am Menü vorbei (M5a), Fahrprofil (M8a), Strecke (M10b)

const pw = await ladePlaywright();
const { chromium } = pw.chromium ? pw : pw.default;
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', (e) => console.log('Fehler im Spiel:', String(e)));

async function ladeSpiel() {
  const t0 = Date.now();
  await page.goto(URL_SPIEL);
  await page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
  const ms = Date.now() - t0;
  await page.evaluate(() => { window.__alpineRally.anhalten = true; });
  return ms;
}
const runde = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

// Zeitgewinn beim Schneiden je Kurve (Sekunden, Schlüssel = sVon der Kurve), gemessen
// mit echter Fahrphysik von tools/schneiden-test.mjs. Fehlt die Datei, zählt nur der Weg.
const ZEIT_DATEI = path.join(WURZEL, 'tools/schneiden-zeiten.json');
const ZEITEN = fs.existsSync(ZEIT_DATEI) ? JSON.parse(fs.readFileSync(ZEIT_DATEI, 'utf8')).zeitGewinn || {} : {};

// --- 1. vorher: ohne Sperren messen und Sperren planen -------------------------
if (!nurPruefen && !nurReihen) {
  await ladeSpiel();
  const plan = await page.evaluate(async (ZEITEN) => {
    const A = window.__alpineRally;
    const m = await import('/tools/abkuerzungen-analyse.js');
    const { baueKollision } = await import('/js/kollision.js');
    const px = await import('/js/pixel.js');
    const tex = { tanne: px.nadelbaumMass(window.__alpineRally.CONFIG.deko.nadelbaum), fels: px.felsbrockenTextur(), stein: px.steinTextur() };
    // Hindernisse ohne die Sperren (falls schon welche drin sind)
    const basis = A.pflanzen.hindernisse.filter((h) => !h.sperre);
    const kol = baueKollision(basis);
    const t0 = performance.now();
    const linien = m.findeAbkuerzungen(A.strecke, A.welt, kol);
    const ms = performance.now() - t0;
    // auch mit der echten Autobreite (1.8 m) – geplant wird gegen beide
    const linien18 = m.findeAbkuerzungen(A.strecke, A.welt, kol, { breite: 1.8 });
    // M11a: Schneewall (Gletscher): das Auto kommt höchstens schneewall.tiefeMax in den Wall, abkürzen geht nicht –
    // keine Sperren, keine "schneiden"-Ansagen (die Sperre ist der Wall selbst; nachgemessen in m11a-test (n)).
    // M11a.1: Tiefschnee-Rand ebenso (bremst so stark, dass Abkürzen nie lohnt; nachgemessen in m11a1-test (s))
    if ((A.schneewall && A.schneewall.an) || A.CONFIG.strassenrand.tiefschnee || A.CONFIG.strassenrand.tiefsand) { linien.length = 0; linien18.length = 0; }
    const zahlen = {};
    for (const g of [5, 10]) zahlen[g] = m.findeAbkuerzungen(A.strecke, A.welt, kol, { minGewinn: g }).length;
    // Kurvenzonen bilden, jede bewerten und auswählen (Meilenstein 1.2)
    const alleLinien = linien.concat(linien18);
    const { zonen, ohneZone } = m.kurvenZonen(A.strecke, alleLinien);
    for (const z of zonen) {
      const b = m.bewerteZone(z, A.strecke, A.welt, basis, tex);
      z.bewertung = { reihe: b.reihe, dichte: b.dichte, wand: b.wand, hang: b.hang, sperren: b.sperren.length };
    }
    // Zeitgewinn mit echter Fahrphysik (falls vorher gemessen, siehe tools/schneiden-test.mjs)
    for (const z of zonen) if (ZEITEN[z.sVon] != null) z.zeitGewinn = ZEITEN[z.sVon];
    const auswahl = m.waehleZonen(zonen);
    const muster = m.abwechslung(zonen);
    // Sperren nur für gesperrte Zonen (und Linien ohne Zone, sicherheitshalber)
    const zuSperren = zonen.filter((z) => z.gesperrt).flatMap((z) => z.linien).concat(ohneZone);
    const { sperren, rest } = m.planeSperren(A.strecke, A.welt, basis, tex, zuSperren);
    // Freie Zonen: welche Abkürzungen bleiben wirklich offen? (Eine Sperre der
    // Nachbarkurve kann sie schon zumachen.) Daraus entsteht die Liste "schneiden".
    const teile = (await import('/js/sperren.js')).planeAlleSperren(sperren, A.strecke, A.welt, tex, basis);
    const kolSperren = baueKollision(teile.hindernisse);
    const offenLinie = (l) => {
      const n = Math.ceil(Math.hypot(l.bx - l.ax, l.bz - l.az) / A.CONFIG.abkuerzung.pruefSchritt);
      for (let k = 0; k <= n; k++) if (!kolSperren.frei(l.ax + (l.bx - l.ax) * (k / n), l.az + (l.bz - l.az) * (k / n), l.halb)) return false;
      return true;
    };
    for (const z of zonen) {
      if (z.gesperrt) continue;
      const offen = z.linien.filter(offenLinie);
      z.gewinnOffen = offen.length ? Math.max(...offen.map((l) => l.gewinn)) : 0;
      if (!offen.length) z.grund += '; ABER: die Sperre der Nachbarkurve macht auch diese Abkürzungen zu';
    }
    const kurz = (z) => ({
      gewinnOffen: z.gewinnOffen != null ? Math.round(z.gewinnOffen * 10) / 10 : null,
      sVon: z.sVon, sBis: z.sBis, seite: z.seite > 0 ? 'rechts' : 'links', gewinn: Math.round(z.gewinn * 10) / 10,
      linien: z.linien.length, gesperrt: z.gesperrt, grund: z.grund, bewertung: z.bewertung, offen: z.offen,
      zeitGewinn: z.zeitGewinn,
    });
    return {
      restListe: rest.map((l) => `${Math.round(l.sVon)} – ${Math.round(l.sBis)} ${l.seite > 0 ? 'rechts' : 'links'} ${l.gewinn.toFixed(1)} m (Breite ${l.halb * 2} m)`),
      ms, anzahl: linien.length, anzahl18: linien18.length, zahlen, zonen: zonen.map(kurz), ohneZone: ohneZone.length,
      auswahl, muster, sperren, rest: rest.length,
      laenge: A.strecke.laenge, minGewinn: A.CONFIG.abkuerzung.minGewinn,
      basis: basis.length,
    };
  }, ZEITEN);
  console.log(`\n=== VORHER (ohne Sperren, ${plan.basis} Hindernisse) ===`);
  console.log(`Analyse: ${runde(plan.ms, 0)} ms. Abkürzungen (Linien) mit Gewinn >= ${plan.minGewinn} m: ${plan.anzahl}` +
    ` (>= 5 m: ${plan.zahlen[5]}, >= 10 m: ${plan.zahlen[10]}); mit 1.8 m Durchfahrt: ${plan.anzahl18}`);
  if (plan.ohneZone) console.log(`Linien ohne passende Kurve (werden trotzdem gesperrt): ${plan.ohneZone}`);
  const n = plan.zonen.length, g = plan.zonen.filter((z) => z.gesperrt).length;
  console.log(`\nKurvenzonen: ${n}, gesperrt: ${g}, frei: ${n - g}, Quote ${runde((g / n) * 100, 0)} %` +
    ` (Ziel ${plan.auswahl.ziel}, erlaubt ${plan.auswahl.minAnz}–${plan.auswahl.maxAnz})`);
  console.log(`Reihenfolge entlang der Strecke (G = gesperrt, F = frei): ${plan.muster.muster}` +
    (plan.muster.gesperrtAmStueck ? '  ACHTUNG: alle gesperrten am Stück' : '') +
    (plan.muster.freiAmStueck ? '  ACHTUNG: alle freien am Stück' : ''));
  console.log('| Kurve (Streckenmeter) | Innenseite | grösster Gewinn | Linien | Reihe | Bäume/100 m² | Wand | Hang | Zeitgewinn | Entscheid | Grund |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const z of plan.zonen) {
    const b = z.bewertung;
    console.log(`| ${z.sVon} – ${z.sBis} | ${z.seite} | ${z.gewinn} m | ${z.linien} | ${b.reihe} m | ${b.dichte} | ${b.wand} | ${Math.round(b.hang * 100)} % |` +
      ` ${z.zeitGewinn != null ? z.zeitGewinn.toFixed(2) + ' s' : '-'} | ${z.gesperrt ? 'gesperrt' : 'frei'} | ${z.grund} |`);
  }
  if (plan.zonen.some((z) => z.grund.startsWith('Pflicht'))) console.log('HINWEIS: Pflicht-Sperre(n) vorhanden, bitte in STAND.md melden.');
  console.log(`\nGeplante Sperren: ${plan.sperren.length} (nicht sperrbar: ${plan.rest} Linien)`);
  for (const r of plan.restListe) console.log(`  nicht sperrbar: ${r}`);
  const gesperrt = plan.zonen.filter((z) => z.gesperrt);
  const frei = plan.zonen.filter((z) => !z.gesperrt && z.gewinnOffen >= plan.minGewinn)
    .map((z) => ({ ...z, gewinn: z.gewinnOffen }));
  const datei = `// Automatisch erzeugt von tools/abkuerzungen.mjs – bitte nicht von Hand ändern.
// Neu erzeugen (z. B. nach Änderungen an Strecke, Gelände, Bäumen oder an
// "abkuerzung" in config.js):
//   node tools/abkuerzungen.mjs
//
// sperren: wo Abkürzungs-Sperren stehen. s = Streckenmeter, seite = +1 rechts / -1 links
//   (Kurveninnenseite), von/bis = Abstand zur Strassenmitte (Meter). Wie die Sperren
//   aussehen, steht in config.js unter "sperren".
// Seit Meilenstein 1.2 wird nur ein Teil der Kurven gesperrt (config.js: abkuerzung.sperrQuote,
// immerSperren, immerFrei, pflichtGewinn, pflichtZeit). Für die Pace-Notes (Meilenstein 4):
// nichtSchneiden: gesperrte Kurven (Sperren stehen) -> Pace-Note "nicht schneiden".
// schneiden: freie Kurven ohne Sperren, in denen Schneiden etwas bringt (Gewinn mindestens
//   minGewinn Meter Weg gegenüber der Strassenmitte) -> Pace-Note "schneiden".
//   sVon/sBis = Streckenmeter, seite = Kurveninnenseite, gewinn = gesparte Meter.

export const ABKUERZUNGEN = {
  streckenLaenge: ${runde(plan.laenge, 2)},
  minGewinn: ${plan.minGewinn},
  sperren: [
${plan.sperren.map((s) => `    { s: ${s.s}, seite: ${s.seite}, von: ${s.von}, bis: ${s.bis} },`).join('\n')}
  ],
  nichtSchneiden: [
${gesperrt.map((k) => `    { sVon: ${k.sVon}, sBis: ${k.sBis}, seite: '${k.seite}' }, // Gewinn bis ${k.gewinn} m – ${k.grund}`).join('\n')}
  ],
  schneiden: [
${frei.map((k) => `    { sVon: ${k.sVon}, sBis: ${k.sBis}, seite: '${k.seite}', gewinn: ${k.gewinn} }, // ${k.grund}`).join('\n')}
  ],
};
`;

  schreibeErzeugt('abkuerzungen', datei, WAHL.datei); // (seit M10a in der Streckendatei)
  console.log(`-> ${WAHL.relativ}: erzeugt.abkuerzungen geschrieben`);
}

// --- 1b. nur die Reihen der gesperrten Kurven neu planen (M2a.1) ------------------
if (nurReihen) {
  await ladeSpiel();
  const plan = await page.evaluate(async (REFERENZ) => {
    const A = window.__alpineRally;
    const m = await import('/tools/abkuerzungen-analyse.js');
    const { baueKollision } = await import('/js/kollision.js');
    const { planeAlleSperren } = await import('/js/sperren.js');
    const ABKUERZUNGEN = (await import('/js/streckenlader.js')).STRECKE.erzeugt.abkuerzungen;
    const px = await import('/js/pixel.js');
    const tex = { tanne: px.nadelbaumMass(window.__alpineRally.CONFIG.deko.nadelbaum), fels: px.felsbrockenTextur(), stein: px.steinTextur() };
    const basis = A.pflanzen.hindernisse.filter((h) => !h.sperre);
    // alles ausser den Sperren (auch Leitplanken, Zäune, Schilder): so ist das Spiel ohne Sperren
    const ohneSperren = basis.concat(A.strassenrand ? A.strassenrand.hindernisse : []);
    const kol = baueKollision(ohneSperren);
    const linien = m.findeAbkuerzungen(A.strecke, A.welt, kol).concat(m.findeAbkuerzungen(A.strecke, A.welt, kol, { breite: 1.8 }));
    const schluessel = (l) => `${l.i}-${l.j}-${l.halb}`;
    const { zonen, ohneZone } = m.kurvenZonen(A.strecke, linien);
    const passt = (z, k) => k.sVon <= z.sBis && k.sBis >= z.sVon && (k.seite === 'rechts') === (z.seite > 0);
    const gesperrt = zonen.filter((z) => ABKUERZUNGEN.nichtSchneiden.some((k) => passt(z, k)));
    // Was muss zu sein? Mit Referenz: alles, was in der alten Version zu war (auch die paar Linien
    // freier Kurven, die eine Sperre der Nachbarkurve mit zu gemacht hat). Sonst: die gesperrten Kurven.
    const ref = REFERENZ ? new Set(REFERENZ) : null;
    const zuSperren = ref ? linien.filter((l) => !ref.has(schluessel(l))) : gesperrt.flatMap((z) => z.linien).concat(ohneZone);
    const offenLassen = ref ? linien.filter((l) => ref.has(schluessel(l))) : [];
    const { sperren, rest } = m.planeSperren(A.strecke, A.welt, basis, tex, zuSperren, offenLassen);
    // freie Kurven: was bleibt mit den neuen Sperren offen?
    const teile = planeAlleSperren(sperren, A.strecke, A.welt, tex, basis);
    const kolS = baueKollision(teile.hindernisse);
    const offenLinie = (l) => {
      const n = Math.ceil(Math.hypot(l.bx - l.ax, l.bz - l.az) / A.CONFIG.abkuerzung.pruefSchritt);
      for (let k = 0; k <= n; k++) if (!kolS.frei(l.ax + (l.bx - l.ax) * (k / n), l.az + (l.bz - l.az) * (k / n), l.halb)) return false;
      return true;
    };
    const frei = ABKUERZUNGEN.schneiden.map((k) => {
      const z = zonen.find((z) => passt(z, k));
      const offen = z ? z.linien.filter(offenLinie) : [];
      return {
        sVon: k.sVon, gewinnListe: k.gewinn, offen: offen.length,
        offenVorher: ref && z ? z.linien.filter((l) => ref.has(schluessel(l))).length : null,
        gewinnJetzt: offen.length ? Math.round(Math.max(...offen.map((l) => l.gewinn)) * 10) / 10 : 0,
      };
    });
    const nunZu = ref ? linien.filter((l) => ref.has(schluessel(l)) && !offenLinie(l)).length : 0;
    return { restListe: rest.map((l) => `${Math.round(l.sVon)} – ${Math.round(l.sBis)} ${l.seite > 0 ? 'rechts' : 'links'} ${l.gewinn.toFixed(1)} m (Breite ${l.halb * 2} m)`),
      sperren, rest: rest.length, zuSperren: zuSperren.length, alt: ABKUERZUNGEN.sperren, frei, nunZu, gesperrt: gesperrt.length, nichtSchneiden: ABKUERZUNGEN.nichtSchneiden.length };
  }, REFERENZ);
  console.log(`\n=== NUR REIHEN NEU (${plan.gesperrt} von ${plan.nichtSchneiden} gesperrten Kurven gefunden) ===`);
  console.log(`Linien, die zu sein müssen: ${plan.zuSperren}${REFERENZ ? ' (alles, was in der alten Version zu war)' : ''}`);
  console.log(`Reihen vorher: ${plan.alt.length}, nachher: ${plan.sperren.length}, nicht sperrbar: ${plan.rest} Linien`);
  for (const r of plan.restListe) console.log(`  nicht sperrbar: ${r}`);
  if (REFERENZ) console.log(`Linien, die vorher offen waren und jetzt zu sind: ${plan.nunZu}`);
  for (const f of plan.frei) {
    console.log(`  frei ${f.sVon}: Gewinn laut Liste ${f.gewinnListe} m, jetzt offen ${f.offen} Linien` +
      (f.offenVorher != null ? ` (vorher ${f.offenVorher})` : '') + ` bis ${f.gewinnJetzt} m` +
      (f.gewinnJetzt !== f.gewinnListe || (f.offenVorher != null && f.offen !== f.offenVorher) ? '  ACHTUNG: anders als vorher!' : ''));
  }
  if (plan.rest || plan.gesperrt !== plan.nichtSchneiden ||
      plan.frei.some((f) => f.gewinnJetzt !== f.gewinnListe || (f.offenVorher != null && f.offen !== f.offenVorher))) {
    console.log('NICHT geschrieben: Sperren halten nicht oder die freien Kurven ändern sich.');
  } else {
    const alt = leseErzeugt('abkuerzungen', 'ABKUERZUNGEN', WAHL.datei); // (seit M10a in der Streckendatei)
    const neu = alt.replace(/  sperren: \[\n[\s\S]*?\n  \],\n/,
      `  sperren: [\n${plan.sperren.map((s) => `    { s: ${s.s}, seite: ${s.seite}, von: ${s.von}, bis: ${s.bis} },`).join('\n')}\n  ],\n`);
    schreibeErzeugt('abkuerzungen', neu, WAHL.datei);
    console.log(`-> ${WAHL.relativ}: in erzeugt.abkuerzungen nur die Liste "sperren" ersetzt`);
  }
}

// --- 2. nachher: Spiel neu laden (jetzt mit Sperren) und nachprüfen --------------
const ladeMs = await ladeSpiel();
const nach = await page.evaluate(async () => {
  const A = window.__alpineRally;
  const m = await import('/tools/abkuerzungen-analyse.js');
  const px = await import('/js/pixel.js');
  const tex = { tanne: px.nadelbaumMass(window.__alpineRally.CONFIG.deko.nadelbaum), fels: px.felsbrockenTextur(), stein: px.steinTextur() };
  const ABKUERZUNGEN = (await import('/js/streckenlader.js')).STRECKE.erzeugt.abkuerzungen;
  const linien = m.findeAbkuerzungen(A.strecke, A.welt, A.kollision);
  const linien18 = m.findeAbkuerzungen(A.strecke, A.welt, A.kollision, { breite: 1.8 });
  if ((A.schneewall && A.schneewall.an) || A.CONFIG.strassenrand.tiefschnee || A.CONFIG.strassenrand.tiefsand) { linien.length = 0; linien18.length = 0; } // M11a: Schneewall, M11a.1: Tiefschnee (siehe oben)
  const offenKeys = linien.concat(linien18).map((l) => `${l.i}-${l.j}-${l.halb}`);
  const luecke = m.groessteLuecke(A.strecke, A.welt, ABKUERZUNGEN.sperren, tex, A.pflanzen.hindernisse.filter((h) => !h.sperre));
  // Wie nah kommt ein sichtbarer Teil einer Sperre der Strassenmitte? (Bankett endet bei 5.5 m)
  const P = A.pflanzen, q = {};
  const abst = (x, z) => A.strecke.abfrage(x, z, q).abstand;
  let nahFels = Infinity, nahStamm = Infinity;
  for (const f of P.felsbrocken) nahFels = Math.min(nahFels, abst(f.x, f.z) - f.b * 0.5);
  for (const st of P.staemme) {
    for (let f = -0.5; f <= 0.5; f += 0.05) nahStamm = Math.min(nahStamm, abst(st.x + st.dx * f * st.laenge, st.z + st.dz * f * st.laenge) - st.r);
  }
  let nahTanne = Infinity;
  for (const h of P.hindernisse) if (h.sperre && Math.abs(h.r - A.CONFIG.kollision.stammRadius) < 1e-9) nahTanne = Math.min(nahTanne, abst(h.x, h.z));
  const sperrH = P.hindernisse.filter((h) => h.sperre).length;
  return {
    linien: linien.map((l) => ({ sVon: Math.round(l.sVon), sBis: Math.round(l.sBis), gewinn: l.gewinn, seite: l.seite })),
    linien18: linien18.length, offenKeys,
    // übrige Abkürzungen pro Zone: in gesperrten Zonen darf keine mehr übrig sein
    zonen: m.kurvenZonen(A.strecke, linien.concat(linien18)).zonen.map((z) => ({
      sVon: z.sVon, sBis: z.sBis, gewinn: z.gewinn, linien: z.linien.length,
      gesperrt: ABKUERZUNGEN.nichtSchneiden.some((k) => k.sVon <= z.sBis && k.sBis >= z.sVon && (k.seite === 'rechts') === (z.seite > 0)),
    })),
    luecke,
    hindernisse: A.kollision.anzahl, sperrHindernisse: sperrH,
    sperren: ABKUERZUNGEN.sperren.length,
    felsbrocken: P.felsbrocken.length, staemme: P.staemme.length,
    nahFels, nahStamm, nahTanne, nichtSchneiden: A.strecke.nichtSchneiden, schneiden: A.strecke.schneiden,
  };
});
console.log(`\n=== NACHHER (mit ${nach.sperren} Sperren, Fahrprofil ${AUTO}) ===`);
if (offenMerken) { fs.writeFileSync(path.resolve(offenMerken), JSON.stringify(nach.offenKeys)); console.log(`offene Linien -> ${offenMerken}`); }
console.log(`Ladezeit im Headless-Browser: ${ladeMs} ms`);
console.log(`Hindernisse gesamt: ${nach.hindernisse} (davon Sperren: ${nach.sperrHindernisse} Kollisionskreise)`);
console.log(`Felsbrocken: ${nach.felsbrocken}, liegende Stämme: ${nach.staemme}`);
console.log(`Abkürzungen mit Gewinn >= ${(await page.evaluate(() => window.__alpineRally.CONFIG.abkuerzung.minGewinn))} m:` +
  ` ${nach.linien.length} (Durchfahrt 2.2 m), ${nach.linien18} (Durchfahrt 1.8 m = Autobreite)`);
for (const z of nach.zonen) {
  console.log(`  übrig in Kurve ${z.sVon} – ${z.sBis}: ${z.linien} Linien, Gewinn bis ${runde(z.gewinn)} m` +
    ` (${z.gesperrt ? 'GESPERRT – darf nicht sein!' : 'frei, erlaubt'})`);
}
const durchGesperrt = nach.zonen.filter((z) => z.gesperrt).reduce((n, z) => n + z.linien, 0);
console.log(`Durchkommen in gesperrten Kurven: ${durchGesperrt} Linien`);
// M10b: Kernzahlen für jede Strecke; die Erwartung gilt nur für die Alpen
const kern = nach.zonen.map((z) => z.linien).join('/');
console.log(`Strecke ${WAHL.id}: übrige Linien je Kurve ${kern || '(keine)'}${ERWARTUNG ? ` – Erwartung ${ERWARTUNG}: ${kern === ERWARTUNG ? 'gleich' : 'ANDERS'}` : ' (keine feste Erwartung für diese Strecke)'}`);
console.log(`Grösste Lücke in einer Sperre (Engstelle der Kette): ${runde(nach.luecke.max, 2)} m (bei ${nach.luecke.wo} m)`);
console.log(`Nächster sichtbarer Teil zur Strassenmitte (Bankett endet bei 5.5 m): Felsbrocken ${runde(nach.nahFels, 2)} m,` +
  ` Stämme ${runde(nach.nahStamm, 2)} m, Tannen-Stamm ${runde(nach.nahTanne, 2)} m`);
console.log(`Einträge "nicht schneiden": ${nach.nichtSchneiden.length}, "schneiden": ${nach.schneiden.length}`);

await browser.close();
server.close();
process.exit(durchGesperrt ? 1 : 0);
