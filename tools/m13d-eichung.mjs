// Eichung der Rally-Gegner (M13d): Testfahrer auf jeder Strecke mit jedem Auto, trocken und nass, dazu die Anteile der Checkpoints.
//   node tools/m13d-eichung.mjs [--strecken alpen] [--autos rt4,delto]   -> Tabelle und fertige Zeilen für CONFIG.rally (js/config.js)
import { starteSpiel } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const STRECKEN = (arg('--strecken') || 'alpen,finnland,skigebiet').split(','), AUTOS = (arg('--autos') || 'rt4,delto,escorta,l073,imprexa').split(',');
const STILE = ['vorsichtig', 'mittel', 'digital', 'flott'], zeit = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`, erg = {};
const jobs = STRECKEN.flatMap((s) => AUTOS.map((a) => [s, a]));
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) {
  const [strecke, auto] = jobs.shift(), s = await starteSpiel({ auto });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}`); await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000 });
  erg[`${strecke}/${auto}`] = await s.page.evaluate(async (stile) => { const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, Q = A.querungen, out = {}; A.anhalten = true; window.requestAnimationFrame = () => 0; if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
    for (const w of ['trocken', 'regen']) { A.wetterSetzen(w); for (const st of stile) { const r = f.fahreEtappe(A, st); out[`${w}/${st}`] = { zeit: r.zeit, ziel: r.ziel, treffer: r.aufpralle.length, cps: r.cps }; } } return out; }, STILE);
  await s.schliessen();
} }));
for (const st of STRECKEN) { console.log(`\n${st}`); for (const a of AUTOS) { const e = erg[`${st}/${a}`]; console.log(a.padEnd(8), Object.entries(e).map(([k, r]) => `${k} ${zeit(r.zeit)}${r.ziel ? '' : '!'}${r.treffer ? `(${r.treffer})` : ''}`).join('  ')); }
  const S = ['mittel', 'digital'], m = (l) => l.reduce((x, y) => x + y, 0) / l.length, T = (a, w) => m(S.map((x) => erg[`${st}/${a}`][`${w}/${x}`].zeit));
  console.log('  autoZeiten:', JSON.stringify(Object.fromEntries(AUTOS.map((a) => [a, +T(a, 'trocken').toFixed(1)]))));
  console.log('  nass:', JSON.stringify(Object.fromEntries(['vorsichtig', ...S].map((x) => [x, AUTOS.map((a) => +(erg[`${st}/${a}`][`regen/${x}`].zeit / erg[`${st}/${a}`][`trocken/${x}`].zeit).toFixed(3))]))));
  console.log('  anteile:', JSON.stringify(Object.fromEntries(['mittel', 'flott'].map((x) => [x, AUTOS.map((a) => { const r = erg[`${st}/${a}`][`trocken/${x}`]; return r.cps.map((c) => (c == null ? null : +(c / r.zeit).toFixed(3))); })]))));
}
