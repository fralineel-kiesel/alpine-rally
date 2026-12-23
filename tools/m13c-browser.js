// Messwerkzeug für M13c (läuft im Browser, gestartet von tools/m13c-test.mjs; das Spiel lädt diese Datei nicht)
import { hin } from './m13a-browser.js';
import { zeichne } from './m13b-browser.js';
export const lies = (A) => { const g = A.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
const hell = (p, i) => p[i] * 0.2126 + p[i + 1] * 0.7152 + p[i + 2] * 0.0722;
// Der Deckel: dasselbe Bild am Tag und nachts mit Licht (ohne Reflektoren, Flocken, Kunst-Schatten). Je Stelle und Kamera: höchste Helligkeit im
// Kegel (99.5-%-Wert, 0..255) nachts und an denselben Punkten am Tag, wie viele Punkte heller als am Tag sind, und die Strasse ohne Licht
export const DECKEL = ({ stellen, kameras = ['heck', 'vogel', 'haube', 'cockpit'], faelle = [['aus', 'abblend'], ['aus', 'fern'], ['an', 'abblend'], ['an', 'fern']], alt = false }) => {
  const A = window.__alpineRally, W = A.lampen.werte, out = []; if (A.hudSchalter.an) A.hudUmschalten(); A.schatten.setzeAn(false);
  const E = A.einstellungen, alteB = E.batterie, bild = (blitz = false) => { const C = A.kamera, c = A.renderer.domElement; zeichne(A); A.nachtwelt.gruppe.visible = false; A.autoModell.objekt.visible = false; A.lampen.bild(c.width, c.height); if (!blitz) W[27] = 0; A.renderer.render(A.szene, C); const p = lies(A); A.autoModell.objekt.visible = true; A.nachtwelt.gruppe.visible = A.nachtwelt.an; return p; };
  for (const s of stellen) for (const k of kameras) {
    A.tageszeit.setze('tag'); A.lampen.setze('aus'); hin(A, s, k); if (A.autoModell.cockpitSicht) A.autoModell.cockpitSicht(false); zeichne(A); const tag = bild();
    A.tageszeit.setze('nacht'); A.lampen.setze('aus'); const dunkel = bild();
    for (const [b, l] of faelle) {
      E.batterie = b; A.lampen.setze(l); const n = bild(), L = [], T = []; let drueber = 0, max = 0;
      for (let i = 0; i < n.length; i += 4) { if (hell(n, i) - hell(dunkel, i) < 10) continue; const h = hell(n, i), t = hell(tag, i); L.push(h); T.push(t); if (h > t + 2) { drueber++; max = Math.max(max, h - t); } }
      L.sort((x, y) => x - y); T.sort((x, y) => x - y); const q = (a) => (a.length ? a[Math.floor(a.length * 0.995)] : 0);
      let sd = 0, m = 0; for (const x of L) m += x; m /= L.length || 1; for (const x of L) sd += (x - m) ** 2;
      out.push({ s, k, b, l, punkte: L.length, nacht: Math.round(q(L)), tag: Math.round(q(T)), anteil: q(L) / Math.max(1, q(T)), drueber, max: Math.round(max), streuung: Math.sqrt(sd / (L.length || 1)) });
    }
  }
  E.batterie = alteB; A.lampen.setze('aus'); A.schatten.setzeAn(true);
  return out;
};
// Nacht ohne Licht: mittlere Helligkeit der Strasse und des Randes daneben (0..255), 12 bis 30 m vor dem Auto, dazu dieselben Punkte am Tag
export const DUNKEL = ({ stellen }) => {
  const A = window.__alpineRally, S = A.strecke, v = new A.THREE.Vector3(), out = []; if (A.hudSchalter.an) A.hudUmschalten(); A.schatten.setzeAn(false);
  for (const s of stellen) { const z = {}; for (const t of ['tag', 'nacht']) { A.tageszeit.setze(t); A.lampen.setze('aus'); hin(A, s, 'haube'); zeichne(A); const p = lies(A), c = A.renderer.domElement, r = { strasse: [], rand: [] };
    for (let d = 12; d <= 30; d += 2) { const i = Math.round(s + d), hb = A.netz.halbBei(i); for (const [n, lat] of [['strasse', 0.4], ['strasse', hb * 0.6], ['strasse', -hb * 0.6], ['rand', hb + 3.2], ['rand', -hb - 3.2]]) { const x = S.px[i] - S.tz[i] * lat, zz = S.pz[i] + S.tx[i] * lat; v.set(x, A.welt.bodenBei(x, zz).h, zz).project(A.kamera); if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) continue; const o = (Math.floor((v.y + 1) / 2 * c.height) * c.width + Math.floor((v.x + 1) / 2 * c.width)) * 4; r[n].push(hell(p, o)); } }
    const m = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0); z[t] = { strasse: m(r.strasse), rand: m(r.rand) }; }
  out.push({ s, ...z }); }
  A.schatten.setzeAn(true); return out;
};
