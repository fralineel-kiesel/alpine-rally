// Lohnt sich irgendwo eine Abkürzung quer durch den Tiefsand? (M16a, Strecken mit strassenrand.tiefsand)
//   node tools/sand-abkuerzungen.mjs --strecke sierra [--auto rt4] [--aus datei.json] [--ohne-hindernisse]
// 1. Der Testfahrer (Stil flott) fährt die Etappe: Zeit und Tempo je Streckenmeter.
// 2. Jede gerade Linie von Meter A nach Meter B (bis 1500 m Strecke dazwischen), die über Sand führt, wird gerechnet: Einfahrt mit dem
//    Tempo der Strasse, im Sand Vollgas (dieselben Werte wie das Spiel, mit Gefälle), auf der Strasse danach wieder beschleunigen.
//    Zu Gunsten der Abkürzung: kein Umlenken, kein Schlingern. Linien durch Hindernisse und über zu steile Hänge fallen weg.
// Ausgabe: die Stellen, an denen die Linie schneller wäre (Ziel: keine), dazu die knappsten.
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (n, s = null) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };
export async function sandAbkuerzungen({ auto = arg('--auto', 'rt4'), ohne = process.argv.includes('--ohne-hindernisse'), strecke = arg('--strecke', 'sierra') } = {}) {
  const s = await starteSpiel({ auto });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
  const code = fs.readFileSync(path.join(WURZEL, 'tools/testfahrer-browser.js'), 'utf8');
  const r = await s.page.evaluate(async ([code, ohne]) => {
    const A = window.__alpineRally, S = A.strecke, C = A.CONFIG; A.anhalten = true;
    const f = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    // Fahrt aufzeichnen: Zeit und Tempo beim ersten Erreichen jedes Meters
    const n = Math.floor(S.laenge) + 1, T = new Float64Array(n).fill(NaN), V = new Float64Array(n).fill(NaN), alt = A.physikSchritt, q = {}; let t = 0, bis = 0;
    A.physikSchritt = (dt, e) => { alt(dt, e); t += dt; const m = Math.floor(S.abfrage(A.physik.x, A.physik.z, q).s); while (bis <= m && bis < n) { T[bis] = t; V[bis] = A.physik.tempo; bis++; } };
    f.fahreEtappe(A, 'flott'); A.physikSchritt = alt;
    const U = C.untergrund.tiefsand, G = C.getriebe, zug = Math.min(9, G.traktion * U.grip), steil = C.grenze.steilsterHang, K = A.kollision, halb = 0.7, knapp = [];
    const netz = A.netz, bank = C.strasse.bankett, P = {};
    for (let i = 0; i < n; i++) { const p = S.punktBei(i); P[i] = [p.x, p.z]; }
    // Wieder auf Tempo kommen: verlorene Zeit gegenüber der normalen Fahrt ab B
    const aufholen = (b, v) => { let verlust = 0; for (let m = b; m < Math.min(n - 1, b + 400) && v < V[m] - 0.3; m++) { const a = Math.max(0.6, 7 - v * 0.13); const v2 = Math.min(V[m] || 99, Math.sqrt(v * v + 2 * a)); verlust += 2 / (v + v2) - 1 / Math.max(1, V[m]); v = v2; } return verlust; };
    const o = {}; let linien = 0;
    for (let a = Math.ceil(S.startS); a < S.zielS - 20; a += 6) {
      if (!(V[a] > 0)) continue;
      for (let b = a + 16; b < Math.min(S.zielS, a + 1500); b += 6) {
        const dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], d = Math.hypot(dx, dz);
        if (b - a - d < 3 || !(T[b] > 0)) continue; // kaum kürzer
        const da = T[b] - T[a]; if (d / 45 > da) continue;
        // Checkpoint dazwischen: Die Linie muss durchs Tor
        if (A.checkpoints.some((c) => c.s > a && c.s < b && Math.abs((P[Math.round(c.s)][0] - P[a][0]) * dz - (P[Math.round(c.s)][1] - P[a][1]) * dx) / d > 9)) continue;
        let v = Math.max(6, V[a]), zeit = 0, zu = false, sand = 0, h = A.welt.bodenBei(P[a][0], P[a][1]).h; linien++;
        const N = Math.ceil(d);
        for (let k = 1; k <= N && !zu; k++) {
          const x = P[a][0] + dx * k / N, z = P[a][1] + dz * k / N, B = A.welt.bodenBei(x, z), l = d / N, g = (B.h - h) / l; h = B.h;
          if (!ohne && !K.frei(x, z, halb)) { zu = true; break; }
          if (B.art === 'tiefsand') { sand += l; if (g > steil) { zu = true; break; } const b2 = zug - U.rollen - U.rollenTempo * v - U.rollenQuadrat * v * v - 9.81 * Math.max(-0.5, Math.min(0.5, g)) * C.auto.steigungsFaktor; v = Math.sqrt(Math.max(9, v * v + 2 * b2 * l)); } else v = Math.min(Math.max(v, V[a], V[b]), Math.sqrt(v * v + 12 * l));
          zeit += l / v; if (zeit > da) zu = true;
        }
        if (zu || sand < 2) continue;
        const gewinn = da - zeit - aufholen(b, v);
        if (gewinn > -1.5) knapp.push({ a, b, d: Math.round(d), sand: Math.round(sand), strasse: +da.toFixed(2), linie: +zeit.toFixed(2), gewinn: +gewinn.toFixed(2) });
      }
    }
    // je Stelle nur die beste Linie
    knapp.sort((x, y) => y.gewinn - x.gewinn); const beste = [];
    for (const k of knapp) if (!beste.some((x) => Math.abs((x.a + x.b) - (k.a + k.b)) < 120 && Math.abs(x.a - k.a) < 120)) beste.push(k);
    return { zeit: t, linien, beste: beste.slice(0, 40), T: Array.from(T).map((x) => +x.toFixed(2)), V: Array.from(V).map((x) => +x.toFixed(1)) };
  }, [code, ohne]);
  await s.schliessen();
  return r;
}
if (process.argv[1] && process.argv[1].endsWith('sand-abkuerzungen.mjs')) {
  const r = await sandAbkuerzungen();
  console.log(`Testfahrer ${r.zeit.toFixed(1)} s, ${r.linien} Linien gerechnet. Schneller als die Strasse: ${r.beste.filter((x) => x.gewinn > 0).length}`);
  for (const k of r.beste.slice(0, 25)) console.log(`  ${k.gewinn > 0 ? 'LOHNT' : 'knapp'} ${k.a} -> ${k.b} m: Luftlinie ${k.d} m (Sand ${k.sand}), Strasse ${k.strasse} s, Linie ${k.linie} s, Gewinn ${k.gewinn} s`);
  if (arg('--aus')) fs.writeFileSync(arg('--aus'), JSON.stringify(r));
}
