// Sprünge der Sierra bei jedem Tempo und mit jedem Auto (M16a):  node tools/m16a-spruenge.mjs [--strecke sierra] [--autos rt4,delto]
// 1. Jeder Sprung mit 40 km/h bis Vollgas (Auto 15 m vor der Kante auf Tempo gesetzt, Vollgas, Lenkung gerade): Weite, Landestelle, Härte, Verlust.
// 2. Mit und ohne Sprungzone dieselbe Strecke (ganze Sprungzone, Vollgas, Anfangstempo gleich): Der Sprung darf nie schneller sein.
import fs from 'node:fs';
import path from 'node:path';
import { starteSpiel, WURZEL } from './spiel-browser.mjs';

const arg = (n, s = null) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };
export const AUTOS5 = ['rt4', 'delto', 'escorta', 'l073', 'imprexa'];
async function lauf(auto, strecke, flach) {
  const s = await starteSpiel({ auto });
  if (flach) { // dieselbe Datei, aber die Sprünge nur als Markierung (Strasse ohne Rampe)
    const text = fs.readFileSync(path.join(WURZEL, `strecken/${strecke}.js`), 'utf8');
    await s.page.route('**/__strecke/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: `${text}`.replace('export default {', 'const D = {') + '\nD.sprung = D.sprung.map(({ s, name }) => ({ s, name })); D.laenge = globalThis.__laenge || D.laenge; export default D;' }));
    await s.page.addInitScript(() => { window.__streckeAdresse = `${location.origin}/__strecke/x.js`; });
  }
  const laden = async () => { await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&baeume=aus`); await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000 }); return s.page.evaluate(() => (window.__fehlerseite ? window.__fehlerseite.mehr : null)); };
  let f = await laden();
  if (f && /: ([\d.]+) m statt/.test(f)) { const l = +/: ([\d.]+) m statt/.exec(f)[1]; await s.page.addInitScript((l) => { window.__laenge = l; }, l); f = await laden(); }
  if (f) throw new Error(f);
  const r = await s.page.evaluate((zonen0) => {
    const A = window.__alpineRally, S = A.strecke, P = A.physik, q = {}; A.anhalten = true; A.start({ countdown: false }); A.rennen.zustand = 'laeuft';
    const Z = zonen0 || S.sprungZonen, aus = { fluege: [], strecke: [] };
    const setze = (m, kmh) => { A.setzeAuf(m); A.rennen.naechsterCp = A.checkpoints.length; /* (sonst zählt es als verpasst) */ if (A.getriebe.reset) A.getriebe.reset(); const p = S.punktBei(m); P.richtung = Math.atan2(p.tx, p.tz); P.vx = p.tx * kmh / 3.6; P.vz = p.tz * kmh / 3.6; P.vVor = kmh / 3.6; if (A.flug) A.flug.reset(); };
    // Lenkung: sanft zur Mitte (wie ein ruhiger Fahrer)
    const e = { gas: 1, bremse: 0, lenkung: 0, handbremse: false };
    const lenke = () => { const a = S.abfrage(P.x, P.z, q), w = Math.atan2(a.tx, a.tz); let d = w - P.richtung; d = Math.atan2(Math.sin(d), Math.cos(d)); e.lenkung = Math.max(-1, Math.min(1, -d * 4 - a.seite * 0.06)); return a; };
    if (!zonen0) for (const z of Z) for (let v = 40; v <= 190; v += 10) {
      setze(z.kante - 15, v); const n0 = A.flug.ereignis.landung; let a, vor = 0, weiter = 0;
      for (let i = 0; i < 1200; i++) { a = lenke(); if (a.s < z.kante) { const f = v / 3.6 / Math.max(1, P.tempo); P.vx *= f; P.vz *= f; } A.physikSchritt(A.SCHRITT, e); if (A.flug.ereignis.landung > n0) { if (!vor) { vor = 1; const L = A.flug.letzteLandung; aus.fluege.push({ name: z.name, v, weite: +L.weite.toFixed(1), s: +L.s.toFixed(0), bis: z.landeBis, seite: +L.seite.toFixed(1), zeit: +L.zeit.toFixed(2), hoehe: +L.hoehe.toFixed(1), senk: +L.vSenk.toFixed(1), verlust: +(L.verlust * 100).toFixed(0), klasse: L.klasse, art: A.untergrund }); } if (++weiter > 180) break; } if (a.s > z.bis) break; }
      const l = aus.fluege.at(-1); if (l && l.name === z.name && l.v === v) l.danach = +Math.abs(a.seite).toFixed(1); // (1.5 s später noch auf der Strasse?)
    }
    for (const z of Z) for (const v of [80, 110, 140, 170]) {
      setze(z.von + 1, v); let t = 0, a; for (let i = 0; i < 6000; i++) { a = lenke(); A.physikSchritt(A.SCHRITT, e); t += A.SCHRITT; if (a.s >= z.bis + 20) break; }
      aus.strecke.push({ name: z.name, v, zeit: +t.toFixed(3), ende: +(P.tempo * 3.6).toFixed(0) });
    }
    aus.zonen = Z.map((z) => ({ name: z.name, von: z.von, bis: z.bis, kante: z.kante, landeBis: z.landeBis })); return aus;
  }, flach || null);
  await s.schliessen(); return r;
}
export async function spruenge({ autos = AUTOS5, strecke = 'sierra' } = {}) {
  const erg = {}, liste = [...autos]; await Promise.all([0, 1, 2].map(async () => { while (liste.length) { const a = liste.shift(), mit = await lauf(a, strecke, null), ohne = await lauf(a, strecke, mit.zonen); erg[a] = { fluege: mit.fluege, vergleich: mit.strecke.map((m, i) => ({ ...m, ohne: ohne.strecke[i].zeit, mehr: +(m.zeit - ohne.strecke[i].zeit).toFixed(2) })) }; } }));
  return erg;
}
if (process.argv[1] && process.argv[1].endsWith('m16a-spruenge.mjs')) {
  const e = await spruenge({ autos: arg('--autos', AUTOS5.join(',')).split(','), strecke: arg('--strecke', 'sierra') });
  for (const [a, r] of Object.entries(e)) {
    console.log(a); for (const n of [...new Set(r.fluege.map((f) => f.name))]) console.log(`  ${n.padEnd(13)} ${r.fluege.filter((f) => f.name === n).map((f) => `${f.v}:${f.weite}m${f.verlust ? `/${f.verlust}%` : ''}${f.s > f.bis ? '!HINTER' : ''}${Math.abs(f.seite) > 3 || f.danach > 4 ? '!NEBEN' : ''}`).join(' ')}`);
    console.log('  mit minus ohne Sprung (s):', r.vergleich.map((v) => `${v.name.slice(0, 5)}@${v.v} ${v.mehr >= 0 ? '+' : ''}${v.mehr}`).join(', '));
  }
}
