// Entwurf der Strecke "Sierra Seca" (M16a, Vorlage: tools/skigebiet-entwurf.mjs):
//   node tools/sierra-entwurf.mjs [--schreiben] [--json datei]
// Die Strecke ist eine Folge "Gerade / Kurve mit Radius" (ENTWURF), dazu ein Höhenprofil (Steigung je Stück). Das
// Werkzeug rechnet die Stützpunkte (alle ca. 25 m) und zeigt eine Tabelle mit den Streckenmetern jedes Stücks. Mit
// --schreiben ersetzt es die Punkte in strecken/sierra.js zwischen "// <punkte>" und "// </punkte>" (alles andere bleibt).
// Danach: laenge in der Datei nachführen (node tools/strecke-karte.mjs --strecke sierra meldet die echte Länge).
// ACHTUNG: Wer hier etwas ändert, macht Linos Bestzeiten und Geister ungültig (dann revision in sierra.js hochzählen).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Stücke: { ab } = neuer Abschnitt, { gerade: Meter }, { kurve: Grad (+ rechts, - links), radius: Meter },
// g: Steigung in Prozent (+ bergauf, - bergab; fehlt = wie das Stück davor), welle: sanfte Bodenwellen (Meter),
// abzweig/einmuendung: Nebenweg, marke: Text für die Tabelle (Sprünge, Plätze für M16b)
export const ENTWURF = [
  { ab: 'Landstrasse' }, { gerade: 170, g: 0 }, { kurve: 35, radius: 360, g: 1 }, { gerade: 35, g: 1.3 },
  { kurve: -12, radius: 440, marke: 'SLALOM (M16b)' }, { gerade: 20 }, { kurve: 12, radius: 440 }, { gerade: 410.7, marke: 'GERADE 1 (Asphalt), LANDSPRUNG (M16b)' }, // (zusammen 650 m statt 570 in M16a: alles dahinter liegt 80 m weiter)
  { ab: 'Olivenhain' }, { kurve: -60, radius: 45, g: 1, abzweig: 'Olivenweg' }, { gerade: 80, g: 3 }, { kurve: 50, radius: 90, g: 5 }, { kurve: -70, radius: 110, g: 4 },
  { gerade: 220, g: 1, marke: 'SPRUNG 1' }, { kurve: 80, radius: 130, g: 6 }, { gerade: 50, g: 8 }, { kurve: -40, radius: 160, g: 8 },
  { ab: 'Hochebene' }, { gerade: 90, g: 7 }, { kurve: 60, radius: 220, g: 3 }, { gerade: 540, g: 0, marke: 'GERADE 2 (Schotter)' }, { gerade: 540, g: -2.5, marke: 'RIESENSPRUNG' },
  { ab: 'Barranco' }, { kurve: 150, radius: 20, g: -2 }, { gerade: 80, g: -8 }, { kurve: -100, radius: 25, g: -4 }, { gerade: 60, g: -9 }, { kurve: 70, radius: 30, g: -5 }, { gerade: 50, g: -6.5 },
  { kurve: -155, radius: 18, g: -2 }, { gerade: 90, g: -5.5 }, { kurve: 80, radius: 35, g: -6 }, { gerade: 60, g: -9 }, { kurve: 40, radius: 90, g: -6 }, { gerade: 42, g: -2 }, { gerade: 8, g: -2 }, // (8 m vor der Kreuzung ein Punkt: hält die Kurve kurz, siehe docs/strecken-format.md)
  { ab: 'Dorf' }, { kurve: 50, radius: 38, g: 0, einmuendung: 'Olivenweg' }, { gerade: 250, g: 0, marke: 'DORF (M16b)' }, { kurve: 35, radius: 360, g: 0 },
  { ab: 'Rambla' }, { gerade: 550, g: 0, marke: 'GERADE 3 (Asphalt), SCHLUCHTBRÜCKE' },
  { ab: 'Tafelberg' }, { kurve: -70, radius: 50, g: 1, abzweig: 'Minenweg' }, { gerade: 240, g: 2, marke: 'SPRUNG 2' }, { kurve: 60, radius: 140, g: 6 }, { kurve: -45, radius: 100, g: 7 },
  { gerade: 230, g: 3, marke: 'SPRUNG 3' }, { kurve: 90, radius: 60, g: 5 }, { gerade: 130, g: 2, marke: 'FELSTUNNEL (M16b)' }, { kurve: -110, radius: 40, g: 0 }, { gerade: 70, g: -2 }, { kurve: 50, radius: 180, g: -5 },
  { ab: 'Abfahrt' }, { gerade: 460, g: -4.5, marke: 'GERADE 4 (Schotter), SPRUNG 4' }, { kurve: 60, radius: 80, g: -4 }, { gerade: 52, g: -2 }, { gerade: 8, g: -2 },
  { ab: 'Ziel' }, { kurve: -50, radius: 38, g: 0, einmuendung: 'Minenweg' }, { gerade: 480, g: 0, marke: 'GERADE 5 (Asphalt), ZIEL' },
];

// Höhenprofil: Steigung je Stück (Prozent), über +-GLATT Meter gemittelt (weiche Übergänge, kein Knick), aufsummiert.
const GLATT = 30;
let PROFIL = null; // Höhe je Meter (aus rechne)
export function hoehe(s) {
  const i = Math.max(0, Math.min(PROFIL.length - 1, s)), k = Math.floor(i), f = i - k;
  return k + 1 < PROFIL.length ? PROFIL[k] * (1 - f) + PROFIL[k + 1] * f : PROFIL[k];
}
function baueProfil(stuecke, laenge) {
  const n = Math.ceil(laenge) + 1, g = new Float64Array(n), w = new Float64Array(n);
  for (const st of stuecke) for (let i = Math.floor(st.von); i < Math.min(n, Math.ceil(st.bis)); i++) { g[i] = st.g / 100; w[i] = st.welle; }
  const mittel = (a, r) => { const su = new Float64Array(n + 1); for (let i = 0; i < n; i++) su[i + 1] = su[i] + a[i]; return Float64Array.from({ length: n }, (_, i) => { const x = Math.max(0, i - r), y = Math.min(n, i + r + 1); return (su[y] - su[x]) / (y - x); }); };
  const gs = mittel(mittel(g, GLATT), GLATT / 2), ws = mittel(mittel(w, 40), 30), h = new Float64Array(n);
  for (let i = 1; i < n; i++) h[i] = h[i - 1] + gs[i - 1];
  for (let i = 0; i < n; i++) h[i] += ws[i] * Math.sin((Math.PI * i) / 150) ** 2;
  return h;
}

export function rechne() {
  const pkt = [{ x: 0, z: 0, s: 0, kommentar: null, ab: null }];
  let x = 0, z = 0, w = 0, s = 0, ab = null, abAktuell = null, gAkt = 0, welleAkt = 0;
  const tabelle = [], marken = { wege: {}, marken: [] }, stuecke = [];
  for (const st of ENTWURF) {
    if (st.ab) { ab = st.ab; abAktuell = st.ab; continue; }
    const s0 = s, setze = (i, text) => { pkt.push({ x, z, s, ab: i === 1 ? ab : null, kommentar: i === 1 ? text : null }); ab = null; };
    if (st.gerade) {
      const n = Math.max(1, Math.round(st.gerade / 25)), d = st.gerade / n;
      for (let i = 1; i <= n; i++) { x += Math.sin(w) * d; z -= Math.cos(w) * d; s += d; setze(i, `gerade ${st.gerade} m`); }
    } else {
      const winkel = (st.kurve * Math.PI) / 180, L = Math.abs(winkel) * st.radius, n = Math.max(2, Math.round(L / 25), Math.ceil(Math.abs(st.kurve) / 50)), dw = winkel / n;
      for (let i = 1; i <= n; i++) {
        const sehne = 2 * st.radius * Math.sin(Math.abs(dw) / 2), wm = w + dw / 2;
        x += Math.sin(wm) * sehne; z -= Math.cos(wm) * sehne; w += dw; s += L / n;
        setze(i, `Kurve ${st.kurve > 0 ? 'rechts' : 'links'} ${Math.abs(st.kurve)}°, Radius ${st.radius} m`);
      }
    }
    if (st.g != null) gAkt = st.g;
    if (st.welle != null) welleAkt = st.welle;
    stuecke.push({ von: s0, bis: s, g: gAkt, welle: welleAkt });
    if (st.marke) marken.marken.push({ von: s0, bis: s, name: st.marke });
    if (st.abzweig) (marken.wege[st.abzweig] ||= {}).abzweig = s0;
    if (st.einmuendung) (marken.wege[st.einmuendung] ||= {}).einmuendung = s;
    tabelle.push({ ab: abAktuell, von: s0, bis: s, was: st.gerade ? `gerade ${st.gerade}` : `${st.kurve > 0 ? 'R' : 'L'} ${Math.abs(st.kurve)}° r${st.radius}`, mehr: `${gAkt} %${st.marke ? `  ${st.marke}` : ''}${st.abzweig ? '  ABZWEIG' : ''}${st.einmuendung ? '  EINMÜNDUNG' : ''}` });
  }
  if (pkt[1] && pkt[1].ab) { pkt[0].ab = pkt[1].ab; pkt[1].ab = null; }
  PROFIL = baueProfil(stuecke, s);
  for (const p of pkt) p.h = Math.round(hoehe(p.s) * 100) / 100;
  return { pkt, tabelle, marken, laenge: s, ende: { x, z, w } };
}

const r1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { pkt, tabelle, marken, laenge, ende } = rechne();
  for (const t of tabelle) console.log(`${String(Math.round(t.von)).padStart(5)} – ${String(Math.round(t.bis)).padStart(5)}  ${t.was.padEnd(14)} ${t.mehr}  [${t.ab}]`);
  const X = pkt.map((p) => p.x), Z = pkt.map((p) => p.z), H = pkt.map((p) => p.h), weit = (a) => Math.max(...a) - Math.min(...a);
  console.log(`Linie ${laenge.toFixed(1)} m, ${pkt.length} Punkte, Ende bei x ${ende.x.toFixed(0)} z ${ende.z.toFixed(0)}, Fläche ${weit(X).toFixed(0)} x ${weit(Z).toFixed(0)} m, Höhe ${Math.min(...H).toFixed(1)} bis ${Math.max(...H).toFixed(1)} m`);
  console.log(`Nebenwege: ${Object.entries(marken.wege).map(([n, w]) => `${n} ${w.abzweig.toFixed(1)}–${(w.einmuendung || 0).toFixed(1)} m`).join(', ')}; Asphalt ${(100 * (1 - Object.values(marken.wege).reduce((a, w) => a + w.einmuendung - w.abzweig, 0) / laenge)).toFixed(0)} %`);
  // engste Stellen zweier Streckenteile, die mehr als 200 m auseinander liegen
  const nah = [];
  for (let i = 0; i < pkt.length; i++) for (let j = i + 1; j < pkt.length; j++) if (pkt[j].s - pkt[i].s > 200) { const d = Math.hypot(X[i] - X[j], Z[i] - Z[j]); if (d < 110) nah.push({ d, a: pkt[i].s, b: pkt[j].s, dh: H[j] - H[i] }); }
  console.log('nahe Teile:', nah.sort((a, b) => a.d - b.d).slice(0, 8).map((n) => `${n.d.toFixed(0)} m (${n.a.toFixed(0)}/${n.b.toFixed(0)}, dh ${n.dh.toFixed(0)})`).join(', ') || 'keine unter 110 m');
  const j = process.argv.indexOf('--json'); if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify({ pkt, tabelle, marken }));
  if (process.argv.includes('--schreiben')) {
    const zeilen = [];
    for (const p of pkt) {
      if (p.ab) zeilen.push('', `    '${p.ab}',`);
      if (p.kommentar) zeilen.push(`    // ${p.kommentar}`);
      zeilen.push(`    [${r1(p.x)}, ${r1(p.z)}, ${p.h.toFixed(2)}],`);
    }
    const datei = path.join(WURZEL, 'strecken/sierra.js'), alt = fs.readFileSync(datei, 'utf8'), a = alt.indexOf('    // <punkte>'), e = alt.indexOf('    // </punkte>');
    if (a < 0 || e < 0) throw new Error('Marken "// <punkte>" und "// </punkte>" fehlen in strecken/sierra.js');
    fs.writeFileSync(datei, `${alt.slice(0, a)}    // <punkte> (geschrieben von tools/sierra-entwurf.mjs – Entwurf dort ändern)\n${zeilen.slice(zeilen.findIndex((zl) => zl.trim())).join('\n')}\n${alt.slice(e)}`);
    console.log('-> strecken/sierra.js: Punkte geschrieben');
  }
}
