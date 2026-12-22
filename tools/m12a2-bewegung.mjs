// Auswertung der Cockpit-Bewegung (M12a.2): node tools/m12a2-bewegung.mjs <name>=<ordner> … [--autos rt4,l073] [--strecken alpen,finnland,skigebiet]
// Je Stand, Auto und Etappe eine Fahrt (Testfahrer flott); Bildpunkte bei 320x180, Grad im Bild
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

export async function fahrt({ wurzel = WURZEL, auto, strecke, stil = 'flott', bis }) {
  const s = await starteSpiel({ wurzel, breite: 320, hoehe: 180, auto });
  for (const d of ['m12a2-browser.js', 'testfahrer-browser.js']) await s.page.route(`**/tools/${d}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(WURZEL, 'tools', d), 'utf8') }));
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  const r = await s.page.evaluate(async (a) => { window.__alpineRally.anhalten = true; window.requestAnimationFrame = () => 0; return (await import('/tools/m12a2-browser.js')).BEWEGUNG(a); }, { stil, bis });
  await s.schliessen(); return { ...r, fehler: s.fehler };
}
const q = (l, p) => { if (!l.length) return 0; const a = [...l].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
const HART = { schotter: 1, schnee: 1, tiefschnee: 1, wiesenweg: 1 };
// Auswertung: je Auslöser, wie weit sich das Auto im Bild bewegt (dy ab der Ruhelage, Neigung relativ zum Horizont und im Bild)
export function werte({ ruhe, zeilen }) {
  const z = zeilen.map(([s, x, y, neig, hor, v, bv, bs, luft, bel, rol, nick, land, korr]) => ({ s, dx: x - ruhe.x, dy: y - ruhe.y, neig: neig - ruhe.neig, rel: neig - ruhe.neig - hor, hor, v, bv, bs, luft, bel, rol, nick, land, korr }));
  let tLand = 99, tAb = 99, lz = z[0].land, luft = 0; for (const a of z) { if (a.land !== lz) { tLand = 0; lz = a.land; } else tLand += 1 / 60; if (a.luft && !luft) tAb = 0; else tAb += 1 / 60; luft = a.luft; a.tL = tLand; a.tA = tAb; }
  const ab = (f, w) => z.filter(f).map(w), ruhig = (a) => !a.luft && a.tL > 1.5;
  // Rütteln: Abweichung vom Mittel der Nachbarbilder (schnelle Bewegung), je Belag
  const zitter = {}; for (let i = 3; i < z.length - 3; i++) { const a = z[i]; if (a.luft || a.tL < 1.5 || a.v < 15) continue; let m = 0; for (let k = -3; k <= 3; k++) m += z[i + k].dy / 7; (zitter[a.bel] ||= []).push(Math.abs(a.dy - m)); }
  return {
    kurveBild: [q(ab((a) => ruhig(a) && Math.abs(a.bs) > 5, (a) => Math.abs(a.neig)), 0.5), q(ab(ruhig, (a) => Math.abs(a.neig)), 0.95), q(ab(ruhig, (a) => Math.abs(a.neig)), 1)],
    kurveHorizont: [q(ab((a) => ruhig(a) && Math.abs(a.bs) > 5, (a) => Math.abs(a.hor)), 0.5), q(ab(ruhig, (a) => Math.abs(a.hor)), 0.95), q(ab(ruhig, (a) => Math.abs(a.hor)), 1)],
    bremsen: [q(ab((a) => ruhig(a) && a.bv < -5, (a) => a.dy), 0.5), q(ab((a) => ruhig(a) && a.bv < -5, (a) => a.dy), 0)], gas: [q(ab((a) => ruhig(a) && a.bv > 3, (a) => a.dy), 0.5), q(ab((a) => ruhig(a) && a.bv > 3, (a) => a.dy), 1)],
    luftHoch: q(ab((a) => a.luft, (a) => a.dy), 1), luftRunter: q(ab((a) => a.luft, (a) => a.dy), 0), landung: [q(ab((a) => !a.luft && a.tL < 0.8, (a) => a.dy), 0), q(ab((a) => !a.luft && a.tL < 0.8, (a) => a.dy), 1)],
    dyAlle: [0, 0.05, 0.5, 0.95, 1].map((p) => q(z.map((a) => a.dy), p)), dxMax: q(z.map((a) => Math.abs(a.dx)), 1), rollGrad: [0.5, 0.95, 1].map((p) => q(z.map((a) => Math.abs(a.rol) * 57.3), p)), nickGrad: [0, 0.05, 0.95, 1].map((p) => q(z.map((a) => a.nick * 57.3), p)),
    // Richtung: Kurve (Auto lehnt im Bild nach aussen: + = im Uhrzeigersinn, Rollen + = nach rechts), Anteil der Bilder mit richtigem Vorzeichen
    richtung: (() => { const l = z.filter((a) => ruhig(a) && Math.abs(a.rol) > 0.03); return l.filter((a) => a.rol * a.neig > 0).length / Math.max(1, l.length); })(),
    zitter: Object.fromEntries(Object.entries(zitter).map(([b, l]) => [b, [q(l, 0.5), q(l, 0.95), l.length]])), n: z.length,
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (n, std) => { const i = process.argv.indexOf(n); return (i > 0 ? process.argv[i + 1] : std).split(','); }, staende = process.argv.slice(2).filter((x) => x.includes('=')).map((x) => x.split('='));
  const auf = []; for (const auto of arg('--autos', 'rt4,l073')) for (const strecke of arg('--strecken', 'alpen,finnland,skigebiet')) for (const [name, wurzel] of staende) auf.push({ name, wurzel: path.resolve(wurzel), auto, strecke });
  const f = (x) => (Array.isArray(x) ? x.map((y) => (Math.abs(y) >= 100 ? y : +y.toFixed(1))).join('/') : typeof x === 'object' ? Object.entries(x).map(([k, v]) => `${k} ${f(v)}`).join(' ') : x.toFixed(1)), aus = [];
  let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < auf.length) { const a = auf[i++], r = await fahrt(a), w = werte(r); aus.push([`${a.auto} ${a.strecke} ${a.name}`, w, r.fehler]); } }));
  for (const [n, w, fe] of aus.sort((a, b) => (a[0] < b[0] ? -1 : 1))) console.log(`${n}: ${Object.entries(w).map(([k, v]) => `${k} ${f(v)}`).join(' | ')}${fe.length ? ` FEHLER ${fe[0]}` : ''}`);
}
