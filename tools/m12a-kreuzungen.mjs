// M12a Teil B: Standorte für zusätzliche Pistenkreuzungen im Skigebiet suchen (Werkzeug, ändert nichts am Spiel).
// Prüft alle 5 m zwischen 250 und 3900 m die Standort-Regeln:
//   - gerades oder leicht kurviges Stück (Radius ±40 m um die Kreuzung mindestens 100 m)
//   - Kreuzung aus 100, 80, 60, 40 m Entfernung (Kamera HECK) sichtbar: Strassenmitte und ±3 m, 1 m hoch, im Bild und frei
//   - mindestens 80 m zum Kehre-Scheitel, keine Kehre in den 100 m davor, nicht an den Absturzkanten (±100 m), Sprüngen und
//     Landezonen (±80 m), Funpark (3490–3870 m, ±60 m), nicht in Start-/Zielarena, mindestens 40 m von Masten, 80 m von Stationen
//   - Pace-Note SKIFAHRER (175 m vorher bis zur Kreuzung) fällt nicht mit einer sichtbaren Kehre- oder ABGRUND-Kachel zusammen
//     (gemessen mit dem Testfahrer „mittel“ und den Pace-Notes wie im Spiel)
//   node tools/m12a-kreuzungen.mjs [--json <datei>]
import fs from 'node:fs';
import { starteSpiel } from './spiel-browser.mjs';

const arg = (n, w) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : w; };
const s = await starteSpiel({ auto: 'rt4' });
await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=skigebiet&aufloesung=320x180`);
await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
const r = await s.page.evaluate(async () => {
  const A = window.__alpineRally, M = await import('/tools/kamera-messung.js'), F = await import('/tools/testfahrer-browser.js');
  const PN = await import('/js/pacenotes.js');
  A.anhalten = true;
  const S = A.strecke, n = S.anzahl;
  // 1. sichtbare Kehre-/ABGRUND-Kacheln beim Fahren (je Meter)
  const pn = PN.bauePaceNotes(S, A.netz);
  const wichtig = new Uint8Array(n); // 1 = Kehre, 2 = Abgrund sichtbar
  let schritt = 0;
  F.fahreEtappe(A, 'mittel', () => {
    if (++schritt % 2) return;
    const sA = A.rennen.letztesS, an = pn.aktualisiere(2 * A.SCHRITT, sA, A.physik.tempo, 'rennen');
    for (let z = 0; z < an.anzahl; z++) {
      const k = pn.kacheln[an.kacheln[z].nr];
      const i = Math.max(0, Math.min(n - 1, Math.round(sA)));
      if (k.art === 'kehre') wichtig[i] |= 1;
      if (k.art === 'abgrund') wichtig[i] |= 2;
    }
  });
  const kehren = pn.kacheln.filter((k) => k.art === 'kehre').map((k) => ({ s: k.s, mitte: k.mitte }));
  // 2. Krümmung
  const kr = PN.kruemmung(S);
  // 3. Sicht aus 100/80/60/40 m (Kamera HECK)
  A.kams.setze('heck', false);
  const sicht = {};
  for (let s0 = 250; s0 <= 4150; s0 += 5) {
    const zeile = [];
    for (const D of [100, 80, 60, 40]) {
      A.setzeAuf(s0 - D); A.kameraSofort(); for (let i = 0; i < 10; i++) A.kameraFuehren(1 / 60);
      const k = A.kamera.position, p = S.punktBei(s0);
      let ok = 0;
      for (const q of [-3, 0, 3]) {
        const x = p.x - p.tz * q, z = p.z + p.tx * q, y = A.welt.bodenBei(x, z).h + 1;
        if (M.imBild(A, x, y, z) && M.sichtFrei(A, k.x, k.y, k.z, x, y, z)) ok++;
      }
      zeile.push(ok);
    }
    sicht[s0] = zeile;
  }
  const masten = A.seilbahn.masten.map((m) => ({ x: m.x, z: m.z }));
  const stationen = (A.seilbahn.stationen || []).map((m) => ({ x: m.x, z: m.z }));
  const krAbs = []; for (let s0 = 250; s0 <= 4150; s0 += 5) { let m = 0; for (let i = s0 - 40; i <= s0 + 40; i++) m = Math.max(m, Math.abs(kr[i])); krAbs.push([s0, m]); }
  const ort = {}; for (let s0 = 250; s0 <= 4150; s0 += 5) { const p = S.punktBei(s0); ort[s0] = [p.x, p.z, S.py[s0]]; }
  return { wichtig: Array.from(wichtig), kehren, kacheln: pn.kacheln.map((k) => [k.art, Math.round(k.s), Math.round(k.mitte)]), sicht, masten, stationen, krAbs, ort, zonen: S.sprungZonen.map((z) => [z.von, z.bis, z.kante, z.landeVon, z.landeBis]) };
});
await s.schliessen();

const KANTEN = [[1031, 1081], [1511, 1561]], FUNPARK = [3490, 3870], BESTEHEND = [2940, 3200], KR_MAX = 1 / 100;
const kandidaten = [];
for (const [s0, krm] of r.krAbs) {
  const grund = [];
  if (krm > KR_MAX) grund.push(`kurvig (R ${Math.round(1 / krm)} m)`);
  const sv = r.sicht[s0];
  if (sv.some((x) => x < 2)) grund.push(`Sicht ${sv.join('/')}`);
  for (const k of r.kehren) {
    if (Math.abs(s0 - k.mitte) < 80) grund.push(`Kehre ${Math.round(k.mitte)}`);
    else if (k.mitte < s0 && s0 - k.mitte < 100 + 40) grund.push(`Kehre ${Math.round(k.mitte)} davor`);
  }
  for (const [a, b] of KANTEN) if (s0 > a - 100 && s0 < b + 100) grund.push(`Kante ${a}`);
  for (const [von, bis, kante, lv, lb] of r.zonen) if (s0 > Math.min(von, kante) - 80 && s0 < Math.max(bis, lb || bis) + 80) grund.push(`Sprung ${kante}`);
  if (s0 > FUNPARK[0] - 60 && s0 < FUNPARK[1] + 60) grund.push('Funpark');
  const [x, z] = r.ort[s0];
  for (const m of r.masten) { const d = Math.hypot(m.x - x, m.z - z); if (d < 40) grund.push(`Mast ${d.toFixed(0)} m`); }
  for (const m of r.stationen) if (Math.hypot(m.x - x, m.z - z) < 80) grund.push('Station');
  for (const b of BESTEHEND) if (Math.abs(s0 - b) < 250) grund.push(`Abstand ${b}`);
  let note = 0; for (let i = s0 - 175; i <= s0; i++) note |= r.wichtig[i] || 0;
  if (note) grund.push(`Note mit ${note & 1 ? 'KEHRE' : ''}${note & 2 ? ' ABGRUND' : ''}`);
  kandidaten.push({ s: s0, ok: grund.length === 0, grund, sicht: sv, h: r.ort[s0][2] });
}
// zusammenhängende erlaubte Bereiche
const bereiche = [];
for (const k of kandidaten) {
  const b = bereiche[bereiche.length - 1];
  if (k.ok && b && b.bis === k.s - 5) b.bis = k.s; else if (k.ok) bereiche.push({ von: k.s, bis: k.s });
}
console.log('Kehren (Kachel s / Mitte):', r.kehren.map((k) => `${Math.round(k.s)}/${Math.round(k.mitte)}`).join(', '));
console.log('Masten:', r.masten.length, 'Stationen:', r.stationen.length);
console.log('Erlaubte Bereiche:', bereiche.map((b) => `${b.von}–${b.bis}`).join(', ') || 'keine');
for (let s0 = 250; s0 <= 4150; s0 += 50) { const k = kandidaten.find((x) => x.s === s0); console.log(`${s0} ${k.ok ? 'OK ' : '-- '} ${k.grund.join('; ')}`); }
{ const iv = []; let a = -1; r.wichtig.forEach((w, i) => { if (w && a < 0) a = i; if (!w && a >= 0) { iv.push(`${a}–${i - 1}${r.wichtig[a] & 2 ? ' A' : ''}`); a = -1; } }); console.log('Kehre-/ABGRUND-Kachel sichtbar (m):', iv.join(', ')); }
console.log('Kacheln:', r.kacheln.map((k) => k.join(':')).join(' '));
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ kandidaten, bereiche, kehren: r.kehren, wichtig: r.wichtig }, null, 1));
