// Messwerkzeug für M13c (läuft im Browser, gestartet von tools/m13c-test.mjs; das Spiel lädt diese Datei nicht)
import { hin } from './m13a-browser.js';
import { zeichne } from './m13b-browser.js';
export const lies = (A) => { const g = A.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
const hell = (p, i) => p[i] * 0.2126 + p[i + 1] * 0.7152 + p[i + 2] * 0.0722;
// Der Deckel: dasselbe Bild am Tag und nachts mit Licht (ohne Reflektoren, Flocken, Kunst-Schatten). Je Stelle und Kamera: höchste Helligkeit im
// Kegel (99.5-%-Wert, 0..255) nachts und an denselben Punkten am Tag, wie viele Punkte heller als am Tag sind, und die Strasse ohne Licht
export const DECKEL = ({ stellen, kameras = ['heck', 'vogel', 'haube', 'cockpit'], faelle = [['aus', 'abblend'], ['aus', 'fern'], ['an', 'abblend'], ['an', 'fern']], zeit = 'nacht', nass = false }) => {
  const A = window.__alpineRally, W = A.lampen.werte, out = []; if (A.hudSchalter.an) A.hudUmschalten(); A.schatten.setzeAn(false);
  const E = A.einstellungen, alteB = E.batterie, bild = (blitz = false) => { const C = A.kamera, c = A.renderer.domElement; zeichne(A); A.nachtwelt.gruppe.visible = false; A.autoModell.objekt.visible = false; A.lampen.bild(c.width, c.height); if (!blitz) W[27] = 0; A.renderer.render(A.szene, C); const p = lies(A); A.autoModell.objekt.visible = true; A.nachtwelt.gruppe.visible = A.nachtwelt.an; return p; };
  for (const s of stellen) for (const k of kameras) {
    A.tageszeit.setze('tag', false); A.lampen.setze('aus'); hin(A, s, k); if (A.autoModell.cockpitSicht) A.autoModell.cockpitSicht(false); zeichne(A); const tag = bild();
    A.wetter.jetzt = nass ? 'regen' : 'trocken'; A.tageszeit.setze(zeit, nass); if (A.regen) A.regen.tropfen.visible = false; A.lampen.setze('aus'); const dunkel = bild();
    for (const [b, l] of faelle) {
      E.batterie = b; A.lampen.setze(l); const n = bild(), L = [], T = []; let drueber = 0, max = 0;
      for (let i = 0; i < n.length; i += 4) { if (hell(n, i) - hell(dunkel, i) < 10) continue; const h = hell(n, i), t = hell(tag, i); L.push(h); T.push(t); if (h > t + 2 && hell(dunkel, i) <= t) { /* (sonst ist es der Dunst, nicht das Licht) */ drueber++; max = Math.max(max, h - t); } }
      L.sort((x, y) => x - y); T.sort((x, y) => x - y); const q = (a) => (a.length ? a[Math.floor(a.length * 0.995)] : 0);
      let sd = 0, m = 0; for (const x of L) m += x; m /= L.length || 1; for (const x of L) sd += (x - m) ** 2;
      out.push({ s, k, b, l, punkte: L.length, nacht: Math.round(q(L)), tag: Math.round(q(T)), anteil: q(L) / Math.max(1, q(T)), drueber, max: Math.round(max), streuung: Math.sqrt(sd / (L.length || 1)) });
    }
  }
  E.batterie = alteB; A.wetter.jetzt = 'trocken'; A.lampen.setze('aus'); A.schatten.setzeAn(true);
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
// Testfahrer: ganze Etappe trocken und nass, je Stil: Zeit, Ziel, Aufpralle, Hänger, Abstürze, Wasserbäder, grösster Abstand, Dreher (Schwimmwinkel über 100 Grad)
export const FAHRT = async ({ stile, wetter }) => {
  const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, Q = A.querungen, out = []; if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
  for (const w of wetter) { A.wetterSetzen(w); for (const st of stile) { let dreher = 0, quer = false; const b0 = A.wasserBad.anzahl, s0 = [];
    const r = f.fahreEtappe(A, st, () => { const d = Math.abs(P.driftWinkel), q = d > 60 || P.vVor < -3; if (q && !quer) { dreher++; s0.push(Math.round(A.rennen.letztesS)); } quer = q; });
    out.push({ w, st, zeit: r.zeit, ziel: r.ziel, aufpralle: r.aufpralle, haenger: r.haenger, bad: A.wasserBad.anzahl - b0, abstand: r.maxAbstand, dreher, wo: s0, cps: r.cps.filter((c) => c == null).length }); } }
  A.wetterSetzen('trocken'); return out;
};
// Aus der Wiese (oder dem Tiefschnee) zurück auf die Strasse, aus dem Stand mit Vollgas: an vielen Stellen, je Wetter: wie oft klappt es in 12 s
export const RAUS = ({ schritt = 60, quer = 9 }) => {
  const A = window.__alpineRally, S = A.strecke, P = A.physik, q = {}, out = {}; if (A.querungen && A.querungen.an) { A.querungen.schritt = () => 0; }
  for (const w of ['trocken', 'regen']) { A.wetterSetzen(w); const nein = []; let n = 0, summe = 0;
    for (let s = Math.ceil(S.startS) + 30; s < S.zielS - 30; s += schritt) for (const sd of [-1, 1]) {
      A.setzeAuf(s, sd * (A.netz.halbBei(s) + quer)); const a = A.welt.bodenBei(P.x, P.z); if (a.art !== 'gras' && a.art !== 'tiefschnee') continue; n++; A.rennen.zustand = 'bereit'; let t = 0, da = false;
      while (t < 12 && !da) { S.abfrage(P.x, P.z, q); if (q.abstand < A.netz.halbBei(q.s) - 0.5) { da = true; break; } const i = Math.min(S.anzahl - 1, Math.round(q.s + 12)), ziel = Math.atan2(S.px[i] - P.x, S.pz[i] - P.z), f = Math.atan2(Math.sin(ziel - P.richtung), Math.cos(ziel - P.richtung)); A.physikSchritt(A.SCHRITT, { gas: 1, bremse: 0, lenkung: Math.max(-1, Math.min(1, -f * 2.5)), handbremse: false }); t += A.SCHRITT; }
      if (da) summe += t; else nein.push(`${s}${sd < 0 ? 'L' : 'R'}`); }
    out[w] = { n, nein, mittel: summe / Math.max(1, n - nein.length) }; }
  A.wetterSetzen('trocken'); return out;
};
// Wechsel durch alle acht Kombinationen und zurück, mit stehender Kamera: trocken am Tag muss danach Punkt für Punkt gleich sein, keine neuen Shader, nichts bleibt liegen
export const WECHSEL = ({ stellen }) => {
  const A = window.__alpineRally, G = A.renderer.info, L = A.lampen, out = [], anders = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const still = (dt = 0) => { const c = A.renderer.domElement, C = A.kamera; A.nachtwelt.aktualisiere(dt, C, c.height, A.autoModell.objekt); A.regen.aktualisiere(dt, C, c.width, c.height, false); L.bild(c.width, c.height); A.schatten.aktualisiere(A.physik.x, A.physik.z, A.physik.richtung, 0); A.renderer.render(A.szene, C); return lies(A); };
  const setze = (z, w) => { A.wetter.jetzt = w; A.tageszeit.setze(z); };
  for (const [s, k] of stellen) {
    setze('morgen', 'trocken'); still(); /* (der Morgennebel wird wie bisher erst beim ersten MORGEN gebaut) */ setze('tag', 'trocken'); hin(A, s, k); A.pflanzen.baeume3d.setzeAn(true); zeichne(A); const tag = still(), p0 = G.programs.length; let gleich = 0, letztes = tag, ms = 0;
    for (const w of ['regen', 'trocken']) for (const z of ['morgen', 'tag', 'abend', 'nacht']) { const t = performance.now(); setze(z, w); L.setze('fern'); for (let i = 0; i < 6; i++) A.regen.aktualisiere(0.016, A.kamera, 320, 180, false); const b = still(); ms = Math.max(ms, performance.now() - t); if (anders(b, letztes) < 3000) gleich++; letztes = b; L.setze('aus'); still(); }
    setze('tag', 'trocken'); const t2 = still(), W = L.werte, rest = A.regen.tropfen.visible || A.himmel.decke.visible || A.regen.an || W[3] > 0 || W[31] > 0 || W[36] > 0 || W[59] > 0 || W[63] > 0 || W[67] > 0 || L.licht !== 'aus' || !A.himmel.sonne.visible;
    out.push({ s, k, tag: anders(tag, t2), gleich, shader: G.programs.length - p0, rest, ms: Math.round(ms) });
  }
  return out;
};
// Ton offline gerechnet: RMS (dB) je Fall, Regler auf 100 %. faelle: { name: Zustand für tonZ }; dazu Einzelklänge (pfuetze, donner, wischer)
export const TON = async ({ faelle, einzeln = [] }) => {
  const P = await import('/tools/ton-pruefung.js'), db = (d, a = 0) => { let s = 0, m = 0; const n = Math.round(a * P.RATE); for (let i = n; i < d.length; i++) { s += d[i] * d[i]; m = Math.max(m, Math.abs(d[i])); } return { rms: 10 * Math.log10(s / (d.length - n) + 1e-12), spitze: m }; }, out = {};
  for (const [n, z] of Object.entries(faelle)) out[n] = db((await P.rendere((w, ctx) => { const s = P.zustand(z); w.aktualisiere(1 / 60, s); for (let k = 1; k < 4; k++) ctx.suspend(k * 0.1).then(() => { w.aktualisiere(0.1, s); ctx.resume(); }); }, 1.6)).daten, 0.8);
  for (const [n, name, st, dauer] of einzeln) out[n] = db((await P.rendere((w) => w[name](st), dauer)).daten);
  return out;
};
// 900 m fahren (Uhr mit 60 Bildern je Sekunde), nass und trocken: was spritzt, staubt, wie schmutzig das Auto wird; liegen die Pfützen auf der Fahrbahn?
export const UNTERWEGS = async ({ von = 200, bis = 1100 }) => {
  const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, S = A.strecke, q = {}, out = { licht: null }, L = A.regen.pfuetzen.liste, H = [...A.strassenrand.hindernisse, ...A.pflanzen.hindernisse];
  A.anhalten = true; A.start({ countdown: false }); out.licht = A.lampen.licht; out.pfuetzen = L.length;
  out.aufStrasse = L.every((p) => S.abfrage(p.x, p.z, q).abstand < A.netz.halbBei(p.s)); out.hindernis = H.some((h) => /pf[uü]tz/i.test(String(h.rand || h.art || '')));
  const male = A.renderer.render; A.renderer.render = () => {}; // (nur rechnen, nicht zeichnen: viel schneller)
  let n = 0; const alt = A.gischt.schwall; A.gischt.schwall = (...a) => { n++; alt(...a); };
  for (const w of ['regen', 'trocken']) { A.wetterSetzen(w); A.start({ countdown: false }); A.setzeAuf(von); n = 0; let gischt = 0, staub = 0, sicht = false, dreckig = null, last = performance.memory ? performance.memory.usedJSHeapSize : 0;
    const pfad = f.bauePfad(A, Array.from(S.px), Array.from(S.pz), f.PROFILE.mittel); let i = 0;
    for (; i < 3600 && A.rennen.letztesS < bis; i++) { const s = S.abfrage(A.physik.x, A.physik.z, q).s, j = Math.min(S.anzahl - 1, Math.round(s + 5 + A.physik.tempo * 0.35)), z = Math.atan2(S.px[j] - A.physik.x, S.pz[j] - A.physik.z), e = Math.atan2(Math.sin(z - A.physik.richtung), Math.cos(z - A.physik.richtung)), dv = pfad.vZiel[Math.min(pfad.n - 1, Math.round(s) + 2)] - A.physik.tempo;
      A.testEingabe = { gas: dv > 0 ? Math.min(1, dv) : 0, bremse: dv < -0.3 ? Math.min(1, -dv * 0.5) : 0, lenkung: Math.max(-1, Math.min(1, -e * 2.5)) }; A.anhalten = false; window.__bild(1); A.anhalten = true;
      gischt = Math.max(gischt, A.gischt.zustand.aktiv); staub = Math.max(staub, A.staub.zustand.aktiv); if (dreckig == null && A.dreck.menge > 0.6) dreckig = Math.round(A.rennen.letztesS - von); sicht = sicht || A.regen.tropfen.visible || A.regen.pfuetzen.mesh.visible; if (i === 300) last = performance.memory ? performance.memory.usedJSHeapSize : 0; }
    out[w === 'regen' ? 'nass' : 'trocken'] = { schwall: n >> 1, gischt, staub, dreck: A.dreck.menge, dreckig, sichtbar: sicht, bilder: i, garbage: performance.memory ? Math.round((performance.memory.usedJSHeapSize - last) / 1000) : 0 }; }
  A.renderer.render = male; A.gischt.schwall = alt; A.testEingabe = null; return out;
};
// Gewitter: zehn Minuten Fahrt gerechnet (nicht gezeichnet): wann blitzt es, wie oft wechselt die Helligkeit die Richtung (Flackern), wann donnert es; dazu
// ein Bild im hellsten Moment: hellster Bildpunkt, mittlere Helligkeit vorher und im Blitz
export const GEWITTER = ({ s = 700 }) => {
  const A = window.__alpineRally, R = A.regen, L = A.lampen, C = A.renderer.domElement, dt = 1 / 60, zeiten = [], donner = []; let vor = 0, rauf = true, wechsel = 0, spitze = 0, langs = 0; hin(A, s, 'heck'); R.start();
  for (let t = 0; t < 600; t += dt) { const n = R.blitze, d = R.gewitter(dt); if (R.blitze > n) zeiten.push(t); if (d) donner.push(t); const b = L.blitz; if (b > vor + 1e-9 && !rauf) { rauf = true; wechsel++; } else if (b < vor - 1e-9) rauf = false; if (b > 0) langs = Math.max(langs, t - zeiten[zeiten.length - 1]); spitze = Math.max(spitze, b); vor = b; }
  const bild = () => { zeichne(A); L.bild(C.width, C.height); A.renderer.render(A.szene, A.kamera); const p = lies(A); let m = 0, h = 0, weiss = 0; for (let i = 0; i < p.length; i += 4) { const v = hell(p, i); m += v; h = Math.max(h, v); if (p[i] > 250 && p[i + 1] > 250 && p[i + 2] > 250) weiss++; } return { mittel: m / (p.length / 4), h, weiss }; };
  R.start(); const vorher = bild(); while (L.blitz < spitze * 0.98) R.gewitter(dt); const blitz = bild(); R.start(); const nachher = bild();
  return { zeiten, abstand: zeiten.slice(1).map((t, i) => t - zeiten[i]), donner: donner.map((t) => t - zeiten.filter((z) => z < t).pop()), wechsel, langs, vorher, blitz, nachher };
};
// Zeichenaufrufe des Autos bei Regen (alle Lichter an, Flamme): Heck und Cockpit; Wischer: Dauer eines Hin und Her, frei gewischte Fläche
export const WAGEN = () => {
  const A = window.__alpineRally, C = A.renderer.domElement, o = {}; A.wetterSetzen('regen'); A.start({ countdown: false }); A.lampen.setze('fern'); A.einstellungen.batterie = 'an';
  for (const k of ['heck', 'haube', 'cockpit']) { hin(A, 300, k); A.autoModell.cockpitSicht(k === 'cockpit'); A.autoModell.lichter(true, true); A.lampen.bild(C.width, C.height, k === 'cockpit'); if (A.autoModell.flamme) A.autoModell.flamme.visible = true; A.renderer.render(A.szene, A.kamera); const a = A.renderer.info.render.calls; A.autoModell.objekt.visible = false; A.renderer.render(A.szene, A.kamera); o[k] = a - A.renderer.info.render.calls; A.autoModell.objekt.visible = true; }
  const S = A.autoModell.innenraum.scheibe; A.autoModell.objekt.visible = true; hin(A, 300, 'cockpit'); A.autoModell.cockpitSicht(true); const T = () => { let n = 0; for (let i = 0; i < 1200; i++) if (S.bild(1 / 60)) n++; return n; }; o.umkehren = T();
  S.mesh.visible = true; A.renderer.render(A.szene, A.kamera); const mit = lies(A); S.mesh.visible = false; A.renderer.render(A.szene, A.kamera); const ohne = lies(A); S.mesh.visible = true; let n = 0, sicht = 0; const w = C.width, h = C.height; for (let y = Math.floor(h * 0.5); y < h * 0.8; y++) for (let x = Math.floor(w * 0.36); x < w * 0.64; x++) { const i = (y * w + x) * 4; sicht++; if (Math.abs(mit[i] - ohne[i]) + Math.abs(mit[i + 1] - ohne[i + 1]) + Math.abs(mit[i + 2] - ohne[i + 2]) > 12) n++; } o.verdeckt = n / sicht;
  A.wetterSetzen('trocken'); o.trocken = S.mesh.visible; return o;
};
// Sicht: wie deutlich hebt sich die Strasse vom Rand ab (Helligkeit und Farbe, 0..255), je Entfernung, trocken und bei Regen/Schneesturm, HECK
export const SICHT = ({ stellen, zeit = 'tag', weit = [40, 80, 120] }) => {
  const A = window.__alpineRally, S = A.strecke, v = new A.THREE.Vector3(), o = {}; A.schatten.setzeAn(false);
  for (const w of ['trocken', 'regen']) { A.wetter.jetzt = w; A.tageszeit.setze(zeit); A.lampen.setze(zeit === 'nacht' ? 'fern' : w === 'regen' ? 'abblend' : 'aus'); const z = weit.map(() => []); for (const s of stellen) { hin(A, s, 'heck'); A.autoModell.objekt.visible = false; zeichne(A); A.autoModell.objekt.visible = true; const p = lies(A), c = A.renderer.domElement;
    weit.forEach((d, k) => { const M = [[], []]; for (let e = -4; e <= 4; e += 2) { const i = Math.min(S.anzahl - 1, Math.round(s + d + e)), hb = A.netz.halbBei(i); for (const [n, lat] of [[0, 0.5], [0, -0.8], [1, hb + 3], [1, -hb - 3]]) { const x = S.px[i] - S.tz[i] * lat, zz = S.pz[i] + S.tx[i] * lat; v.set(x, A.welt.bodenBei(x, zz).h, zz).project(A.kamera); if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) continue; const j = (Math.floor((v.y + 1) / 2 * c.height) * c.width + Math.floor((v.x + 1) / 2 * c.width)) * 4; M[n].push([p[j], p[j + 1], p[j + 2]]); } }
      if (M[0].length && M[1].length) { const m = M.map((l) => [0, 1, 2].map((q) => l.reduce((a, x) => a + x[q], 0) / l.length)); z[k].push(Math.hypot(...[0, 1, 2].map((q) => m[0][q] - m[1][q]))); } }); }
    o[w] = z.map((l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)); }
  A.wetterSetzen('trocken'); A.schatten.setzeAn(true); return o;
};
// Bildzeit (ms je Bild) und Zeichenaufrufe an festen Stellen, wie im Spiel mit laufendem Wetter. Läuft auch in 0.13b (dort ohne Wetter)
export const BILDZEIT = ({ stellen, bloecke = 3 }) => {
  const A = window.__alpineRally, gl = A.renderer.getContext(), p = new Uint8Array(4), c = A.renderer.domElement; A.anhalten = true;
  return stellen.map(([s, k]) => { hin(A, s, k); if (A.tageszeit.zeit === 'nacht') A.lampen.setze('fern'); const innen = k === 'cockpit'; A.autoModell.cockpitSicht(innen); if (A.regen) for (let i = 0; i < 20; i++) A.regen.aktualisiere(0.016, A.kamera, c.width, c.height, innen, k === 'heck' || k === 'vogel'); zeichne(A); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); const aufrufe = A.renderer.info.render.calls;
    const t = performance.now(); for (let i = 0; i < bloecke; i++) { if (A.regen) A.regen.aktualisiere(0, A.kamera, c.width, c.height, innen, !innen); A.lampen.bild(c.width, c.height, innen); A.renderer.render(A.szene, A.kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); }
    return { ms: (performance.now() - t) / bloecke, aufrufe }; });
};
