// Arbeitsbilder vom echten Spiel (M13f): node tools/m13f-schnappschuss.mjs <ordner> [--handy hoch|quer] [--lager '<json localStorage>'] [--adresse a=1&b=2] [--pur] <schritt> ...
// Schritte: eine Taste (ArrowDown, Enter ...), "zeile:<Text-Schlüssel>" (hingehen und bestätigen), "bild:<name>", "warte:<ms>", "js:<Ausdruck>"
import fs from 'node:fs';
import path from 'node:path';
if (!process.argv.includes('--nur')) process.argv.push('--nur', 'nichts');
const { oeffne } = await import('./m13d-test.mjs');
const a = process.argv.slice(2, -2), hol = (n) => { const i = a.indexOf(n); return i < 0 ? null : a.splice(i, 2)[1]; };
const pur = a.includes('--pur') && a.splice(a.indexOf('--pur'), 1); // (--pur: Adresse ganz ohne Schalter, 640x360 aus den Einstellungen)
const handy = hol('--handy'), lager = hol('--lager'), adresse = hol('--adresse') || 'aufloesung=640x360', ordner = a.shift(); fs.mkdirSync(ordner, { recursive: true });
const H = { hoch: [402, 874], quer: [874, 402] }[handy], s = await oeffne(adresse, H ? { breite: H[0], hoehe: H[1], geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } } : {}), p = s.page;
await p.addInitScript((l) => { if (sessionStorage.getItem('lagerDa')) return; sessionStorage.setItem('lagerDa', '1'); for (const [k, v] of Object.entries(l)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, lager ? JSON.parse(lager) : {});
p.on('pageerror', () => { console.log('Abbruch'); process.exit(1); });
await s.laden(); if (pur) { await p.evaluate(() => { location.href = '/index.html'; }).catch(() => {}); await p.waitForTimeout(500); await s.bereit(); } await p.waitForTimeout(400);
for (const x of a) {
  const [k, ...r] = x.split(':'), w = r.join(':');
  if (k === 'zeile') { await s.waehle(w); await p.waitForTimeout(450); } else if (k === 'warte') await p.waitForTimeout(+w); else if (k === 'js') console.log(JSON.stringify(await p.evaluate(w)));
  // "folge:<name>:<Taste>:<Anzahl>": Taste drücken und gleich danach so viele Bilder machen, je 40 ms Spielzeit (Übergänge, Flagge)
  else if (k === 'folge') { const [name, taste, n] = r; await p.evaluate(() => { const A = window.__alpineRally; window.__mal = 1; window.__raf = window.requestAnimationFrame; const l = []; window.requestAnimationFrame = (f) => { l.push(f); return 0; }; window.__weiter = () => { window.__uhr = (window.__uhr || performance.now()) + 40; for (const f of l.splice(0)) f(window.__uhr); }; });
    await p.waitForTimeout(300); await p.evaluate(() => { window.__uhr = performance.now(); window.__weiter(); window.__weiter(); }); await p.keyboard.press(taste); for (let i = 0; i < +n; i++) { await p.evaluate(() => window.__weiter()); await p.screenshot({ path: path.join(ordner, `${name}${i}.png`) }); }
    await p.evaluate(() => { window.requestAnimationFrame = window.__raf; window.__weiter(); }); }
  else if (k === 'bild') { await p.evaluate(() => { window.__mal = 1; }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(ordner, `${w}.png`) }); await p.evaluate(() => { window.__mal = 0; }); } else await s.taste(k);
}
if (s.fehler.length) console.log('FEHLER', s.fehler); await s.schliessen(); process.exit(0);
