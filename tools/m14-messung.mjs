// Schadens-Tabelle (M14): Testfahrer mit festem Schaden gegen heil, jedes Auto, jede Strecke, trocken und nass.
//   node tools/m14-messung.mjs [--stile mittel,digital] [--faelle alles,motor,...] [--strecken alpen] [--autos rt4] [--json datei]
import fs from 'node:fs';
if (!process.argv.includes('--nur')) process.argv.push('--nur', 'nichts');
const { still } = await import('./m13d-test.mjs');
const arg = (n, w) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : w; };
export const FAELLE = {
  motor: { motor: 100 }, lenkung: { lenkung: 100 }, bremsen: { bremsen: 100 }, federung: { federung: 100 }, reifenGelb: { reifen: 59 }, platt: { reifen: 100 }, licht: { licht: 100 },
  alles: { motor: 100, lenkung: 100, bremsen: 100, federung: 100, reifen: 100, licht: 100 }, crashVorne: { motor: 70, licht: 70, lenkung: 40 }, crashSeite: { lenkung: 65, reifen: 60 }, crashSchraeg: { motor: 35, licht: 35, lenkung: 45, reifen: 30 },
  motorHalb: { motor: 50 }, lenkungHalb: { lenkung: 50 }, bremsenHalb: { bremsen: 50 }, federungHalb: { federung: 50 }, reifenWenig: { reifen: 20 },
};
export async function messe({ strecken = ['alpen', 'finnland', 'skigebiet'], autos = ['rt4', 'delto', 'escorta', 'l073', 'imprexa'], stile = ['mittel', 'digital'], faelle = Object.keys(FAELLE), wetter = ['trocken', 'regen'], gleichzeitig = 4 } = {}) {
  const jobs = strecken.flatMap((s) => autos.map((a) => [s, a])), out = [];
  await Promise.all(Array.from({ length: gleichzeitig }, async () => { while (jobs.length) {
    const [strecke, auto] = jobs.shift(), s = await still(`strecke=${strecke}&baeume=aus`, { auto });
    for (const w of wetter) for (const stil0 of stile) { const stil = strecke === 'finnland' && auto === 'l073' ? 'vorsichtig' : stil0; /* (sonst rutscht er auch heil hinaus) */ const l = await s.ruf('mehrere', [null, ...faelle].map((f) => ({ stil, wetter: w, schaden: f && FAELLE[f] })), 'm14-browser.js'); l.forEach((x, i) => out.push({ strecke, auto, wetter: w, stil, fall: i ? faelle[i - 1] : 'heil', basis: l[0].erg.zeit, ...x.erg })); }
    await s.schliessen();
  } })); return out;
}
if (process.argv[1].endsWith('m14-messung.mjs')) {
  const liste = (n, d) => (arg(n) ? arg(n).split(',') : d), l = await messe({ strecken: liste('--strecken'), autos: liste('--autos'), stile: liste('--stile'), faelle: liste('--faelle') });
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(l));
  for (const f of [...new Set(l.map((x) => x.fall))]) { const q = l.filter((x) => x.fall === f), d = q.map((x) => x.zeit - x.basis), p = q.map((x) => 100 * (x.zeit / x.basis - 1)); if (f === 'heil') continue;
    const s = [...d].sort((a, b) => a - b), i = d.indexOf(s[0]); console.log(f.padEnd(13), `Sekunden min ${s[0].toFixed(2)} Mitte ${s[s.length >> 1].toFixed(2)} max ${s.at(-1).toFixed(2)}  Prozent max ${Math.max(...p).toFixed(1)}  schneller ${d.filter((x) => x < -0.005).length}/${d.length} (${q[i].strecke} ${q[i].auto} ${q[i].wetter} ${q[i].stil})  steht ${q.filter((x) => x.haenger || !x.ziel).length}  Aufpralle ${q.reduce((a, x) => a + x.aufpralle, 0)}`); }
  const h = l.filter((x) => x.fall === 'heil'); console.log('heil: Aufpralle', h.filter((x) => x.aufpralle).map((x) => `${x.strecke} ${x.auto} ${x.wetter} ${x.stil} ${x.aufpralle}`).join('; ') || 'keine');
}
