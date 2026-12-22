// Cockpit als Text-Karte (M12a; für M12b: Innenraum-Daten je Auto einstellen, ohne Bilder anzusehen). Jedes Zeichen = 5x5 Pixel
// des 320x180-Bildes: L Lenkrad, T Tacho-Fläche, i übriger Innenraum (Dach, Säulen, Armaturen, Brüstung, Teile), H Aussenhaut
// (Haube, Kotflügel, Spiegel), . Welt (Strasse, Gelände, Himmel). Dazu die Anteile in Prozent der Bildfläche.
//   node tools/cockpit-karte.mjs <auto-id> [strecke] [meter]      z. B. node tools/cockpit-karte.mjs l073 alpen 600
import { starteSpiel } from './spiel-browser.mjs';
const auto = process.argv[2] || 'rt4', strecke = process.argv[3] || 'alpen', s0 = +(process.argv[4] || 600);
const s = await starteSpiel({ auto, breite: 640, hoehe: 360 });
const fehler = []; s.page.on('pageerror', (e) => fehler.push(String(e.message)));
await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${strecke}&aufloesung=320x180`);
await s.page.waitForFunction(() => window.__alpineRally || window.__fehlerseite, null, { timeout: 120000 });
const r = await s.page.evaluate(async ([s0]) => {
  const A = window.__alpineRally;
  A.anhalten = true; A.setzeAuf(s0); A.kams.setze('cockpit', false); A.kameraSofort(); A.autoZeichnen(0, 0); for (let i = 0; i < 20; i++) A.kameraFuehren(1 / 60);
  const I = A.autoModell.innenraum, R = A.renderer, g = R.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const render = () => { const px = new Uint8Array(w * h * 4); R.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
  const kinder = A.szene.children.map((c) => [c, c.visible]);
  for (const [c] of kinder) c.visible = c === A.autoModell.objekt || c.isLight;
  const teile = { aussen: A.autoModell.karosse.children.filter((c) => c !== I.gruppe), fest: [I.gruppe.children[0], I.details], tacho: [I.tacho], lenkrad: [I.lenkrad] };
  const alle = [...teile.aussen, ...teile.fest, ...teile.tacho, ...teile.lenkrad];
  const raeder = A.autoModell.objekt.children.filter((c) => c !== A.autoModell.karosse);
  const zeige = (l) => { for (const m of alle) m.visible = l.includes(m); for (const m of raeder) m.visible = false; };
  // Masken verdeckungsrichtig: ein Teil ist dort sichtbar, wo sein Ausblenden das fertige Bild (Auto ganz, ohne Welt) ändert
  zeige(alle); const voll = render();
  const maske = {};
  for (const [n, l] of Object.entries(teile)) { zeige(alle.filter((m) => !l.includes(m))); const p = render(); maske[n] = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (p[i * 4] !== voll[i * 4] || p[i * 4 + 1] !== voll[i * 4 + 1] || p[i * 4 + 2] !== voll[i * 4 + 2]) maske[n][i] = 1; }
  zeige(alle); for (const m of raeder) m.visible = true;
  for (const [c, v] of kinder) c.visible = v;
  // Kategorie je Pixel (Vordergrund gewinnt: Lenkrad > Tacho > fest > aussen > Welt): Welt nach Helligkeit Himmel/hell
  const kat = new Array(w * h);
  for (let i = 0; i < w * h; i++) kat[i] = maske.lenkrad[i] ? 'L' : maske.tacho[i] ? 'T' : maske.fest[i] ? 'i' : maske.aussen[i] ? 'H' : '.';
  // fest genauer: Lage (oben = Dach, Seiten = Säule/Brüstung, unten = Armaturen) ergibt sich aus dem Bild
  const zeilen = [], sx = 5, sy = 5;
  for (let y = h - sy; y >= 0; y -= sy) { let z = ''; for (let x = 0; x < w; x += sx) { const n = {}; for (let a = 0; a < sy; a++) for (let b = 0; b < sx; b++) { const k = kat[(y + a) * w + x + b]; n[k] = (n[k] || 0) + 1; } z += Object.entries(n).sort((p, q) => q[1] - p[1])[0][0]; } zeilen.push(z); }
  const anteil = {}; for (const k of kat) anteil[k] = (anteil[k] || 0) + 1; for (const k in anteil) anteil[k] = +(anteil[k] / (w * h) * 100).toFixed(1);
  return { zeilen, anteil };
}, [s0]);
console.log(r.zeilen.join('\n')); console.log(JSON.stringify(r.anteil), fehler.slice(0, 3)); await s.schliessen();
