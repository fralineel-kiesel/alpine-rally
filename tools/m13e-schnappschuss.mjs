// Arbeitsbilder für M13e ohne das ganze Spiel: node tools/m13e-schnappschuss.mjs <ziel.png> '<Ausdruck>' [Skalierung]
// Der Ausdruck läuft in tools/m13e-vorschau.html (z. B. figuren([[{look:'kuh'},'steht']])), sein Ergebnis wird ausgegeben.
import { starteSpiel } from './spiel-browser.mjs';
const [ziel, ...paare] = process.argv.slice(2);
const s = await starteSpiel({ auto: '' });
await s.page.goto(`${s.url}/tools/m13e-vorschau.html`); await s.page.waitForFunction(() => window.fertig, null, { timeout: 60000 });
for (let i = 0; i < paare.length; i++) { const e = await s.page.evaluate(paare[i]); console.log(JSON.stringify(e)); await s.page.screenshot({ path: paare.length > 1 ? ziel.replace('.png', `-${i}.png`) : ziel }); }
await s.schliessen(); process.exit(0);
