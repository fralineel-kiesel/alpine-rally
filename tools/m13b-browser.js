// Messwerkzeug für M13b (läuft im Browser, gestartet von tools/m13b-test.mjs; das Spiel lädt diese Datei nicht)
import { hin } from './m13a-browser.js';
const lies = (A) => { const g = A.renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, px = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; };
export const zeichne = (A) => { // ein Bild wie in der Spielschleife (ohne HUD, stehende Uhr)
  const C = A.kamera, c = A.renderer.domElement; A.welt.aktualisiere(C.position); A.strassenrand.aktualisiere(C.position); A.startZiel.aktualisiere(0, C.position); A.leben.aktualisiere(0, C.position);
  A.schatten.aktualisiere(A.physik.x, A.physik.z, A.physik.richtung, 0); const B = A.pflanzen.baeume3d; for (let i = 0; i < 12; i++) { B.neu(); B.aktualisiere(C); }
  if (A.lampen) A.lampen.bild(c.width, c.height); if (A.nachtwelt) A.nachtwelt.aktualisiere(0, C); A.renderer.render(A.szene, C);
};
const text = (px) => { let t = ''; for (let i = 0; i < px.length; i += 32768) t += String.fromCharCode.apply(null, px.subarray(i, i + 32768)); return btoa(t); };
// Bilder als Bildpunkte (Vergleich mit dem alten Stand auf den Punkt genau)
export const PIXEL = ({ stellen, kameras = ['heck', 'vogel', 'haube', 'cockpit'], steine = true, licht = null }) => {
  const A = window.__alpineRally, out = {}, Q = A.querungen; if (A.hudSchalter.an) A.hudUmschalten();
  A.autoModell.objekt.traverse((o) => { if (o.isMesh && /^auto-/.test(o.name)) o.material.visible = false; }); { const h = A.CONFIG.kamera.modi.haube.autos; if (h.escorta) h.escorta.hoch = 1.05; if (h.l073) h.l073.hoch = 0.95; } // (M15b: die Autos sehen neu aus; verglichen wird alles andere)
  for (const n of ['steine', 'felsen']) if (A.pflanzen.meshes[n]) A.pflanzen.meshes[n].visible = steine;
  for (const k of kameras) for (const s of stellen) {
    hin(A, s, k); A.autoModell.cockpitSicht(k === 'cockpit'); if (licht && A.lampen) A.lampen.setze(licht);
    if (Q && Q.an) { Q.aktualisiere(0, A.kamera.position.x, A.kamera.position.z, 150); for (const q of Q.kreuzungen) for (const p of q.plaetze) p.sprites[0].visible = false; }
    zeichne(A); out[`${k} ${s}`] = text(lies(A));
  }
  return out;
};
// Orientierung ohne Batterie: Vor jeder Kurve (Richtung dreht um mehr als "grad" Grad auf 40 m) prüfen, ob "vor" Meter davor etwas
// aufblitzt: ein Reflektor in Reichweite des Abblendlichts, höchstens 22 m neben dem Kurvenstück. Ergebnis: Kurven und die ohne
export const ORIENTIERUNG = ({ grad = 24, vor = 45 }) => {
  const A = window.__alpineRally, S = A.strecke, P = [], v = new A.THREE.Vector3(), K = A.CONFIG.scheinwerfer.ohneBatterie.abblend, R = A.CONFIG.reflektoren;
  A.szene.updateMatrixWorld(true);
  A.szene.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position || o.isInstancedMesh) return; const c = o.geometry.attributes.color, p = o.geometry.attributes.position, m = o.material, ganz = m.opacity > 1.0001 && m.opacity > 1 + 0.002 * 0.2;
    if (!ganz && !(c && c.itemSize === 4 && m.vertexColors)) return; if (!ganz && !(c.array.some((x, i) => i % 4 === 3 && x > 1.0002))) return;
    for (let i = 0; i < p.count; i += 2) if (ganz || c.getW(i) > 1.0009) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push([v.x, v.y, v.z]); }
  });
  const dreh = (i) => { let w = 0; for (let k = i; k < i + 40 && k < S.anzahl - 1; k++) { const a = Math.atan2(S.tx[k + 1], S.tz[k + 1]) - Math.atan2(S.tx[k], S.tz[k]); w += Math.atan2(Math.sin(a), Math.cos(a)); } return w * 180 / Math.PI; };
  const kurven = []; let i = 30;
  while (i < S.zielS - 20) { const w = dreh(i); if (Math.abs(w) > grad) { let e = i; const z = Math.sign(w); while (e < S.zielS && dreh(e) * z > grad * 0.6) e++; kurven.push({ von: i, bis: e + 20, w: Math.round(w), richtung: z }); i = e + 25; } else i++; }
  for (const k of kurven) {
    const c = Math.max(0, k.von - vor), x = S.px[c], z = S.pz[c], tx = S.tx[c], tz = S.tz[c]; k.punkte = 0; k.naechster = 1e9;
    for (const p of P) { const dx = p[0] - x, dz = p[2] - z, f = dx * tx + dz * tz, q = Math.abs(dx * tz - dz * tx); if (f < 8 || f > K.weit * R.weit * 0.8 || q / f > K.breit * R.breit * 0.75) continue;
      let nah = 1e9; for (let s = k.von; s <= Math.min(k.von + 60, k.bis); s += 4) nah = Math.min(nah, Math.hypot(S.px[s] - p[0], S.pz[s] - p[2])); if (nah < 22) { k.punkte++; k.naechster = Math.min(k.naechster, f); } }
  }
  return { reflektoren: P.length, kurven, ohne: kurven.filter((k) => k.punkte < 4) };
};
// Tieraugen: Auto vor jedes Tier stellen (d Meter vor den Kopf, leicht versetzt), zählen, wie viele Bildpunkte die Augen ändern
export const AUGEN = ({ abstaende = [30, 80], licht = 'abblend', versatz = 0.2 }) => {
  const A = window.__alpineRally, W = A.welt, m = A.nachtwelt.gruppe.getObjectByName('nacht-augen'), out = []; if (!m) return out; if (A.ablauf.zustand !== 'rennen') A.start({ countdown: false });
  for (const d of abstaende) { let n = 0, da = 0, hell = 0; const T = A.kuehe.kuehe; for (let i = 0; i < T.length && n < 14; i++) {
    const k = T[i], w = k.blick + versatz, x = k.x + Math.sin(w) * d, z = k.z + Math.cos(w) * d; let frei = true; for (let u = 3; u < d && frei; u += 3) if (W.gelaendeHoehe(k.x + Math.sin(w) * u, k.z + Math.cos(w) * u) > k.y + 0.6 + u * 0.01) frei = false; if (!frei) continue;
    A.lampen.setze(licht); A.kams.setze('haube', false); A.setzeAuf(300); A.physik.x = x; A.physik.z = z; A.physik.richtung = w + Math.PI; A.kameraSofort(); A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); A.kamera.updateMatrixWorld();
    m.visible = true; zeichne(A); const a = lies(A); m.visible = false; zeichne(A); const b = lies(A); m.visible = true; let p = 0, h = 0; for (let j = 0; j < a.length; j += 4) { const q = a[j + 1] - b[j + 1]; if (q > 8) { p++; h = Math.max(h, a[j + 1]); } } n++; if (p) { da++; hell += h; }
  } out.push({ d, tiere: n, sichtbar: da, hell: da ? Math.round(hell / da) : 0 }); }
  return out;
};
// Bildzeit (ms je Bild) und Zeichenaufrufe an festen Stellen
export const BILDZEIT = ({ stellen, bloecke = 3 }) => {
  const A = window.__alpineRally, gl = A.renderer.getContext(), p = new Uint8Array(4); A.anhalten = true;
  return stellen.map(([s, k]) => { hin(A, s, k); if (A.lampen && A.tageszeit.zeit === 'nacht') A.lampen.setze('fern'); zeichne(A); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); const aufrufe = A.renderer.info.render.calls;
    const t = performance.now(); for (let i = 0; i < bloecke; i++) { if (A.lampen) A.lampen.bild(A.renderer.domElement.width, A.renderer.domElement.height); A.renderer.render(A.szene, A.kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); }
    return { ms: (performance.now() - t) / bloecke, aufrufe }; });
};
// Zeitwechsel mit stehender Kamera: dasselbe Bild vor und nach Nacht (und zwei Nächte), Shader-Zahl, was liegen bleibt
export const WECHSEL = ({ stellen }) => {
  const A = window.__alpineRally, G = A.renderer.info, out = [], still = () => { const c = A.renderer.domElement; A.nachtwelt.aktualisiere(0, A.kamera, c.height, A.autoModell.objekt); A.lampen.bild(c.width, c.height); A.schatten.aktualisiere(A.physik.x, A.physik.z, A.physik.richtung, 0); A.renderer.render(A.szene, A.kamera); return lies(A); } /* (Bäume bleiben, wie sie sind: ihre Fern-Stufen pendeln im dichten Wald immer ein wenig) */, anders = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  for (const [s, k] of stellen) {
    A.tageszeit.setze('tag'); hin(A, s, k); A.pflanzen.baeume3d.setzeAn(true); zeichne(A);
    const p0 = G.programs.length, tag = still(), tag0 = still(); A.tageszeit.setze('nacht'); A.lampen.setze('fern'); const n1 = still(); for (const l of ['aus', 'abblend', 'fern']) { A.lampen.setze(l); A.autoModell.lichter(l === 'fern', l === 'aus'); still(); } A.autoModell.lichter(false, false); const p1 = G.programs.length;
    A.tageszeit.setze('tag'); const tag2 = still(), W = A.lampen.werte, rest = A.nachtwelt.gruppe.visible || A.himmel.nacht.sterne.visible || A.himmel.nacht.nordlicht.visible || A.autoModell.glut.mesh.visible || A.autoModell.batterieDran || A.lampen.licht !== 'aus' || W[3] > 0 || W[31] > 0 || W[36] > 0;
    A.tageszeit.setze('nacht'); A.lampen.setze('fern'); const n2 = still(); A.tageszeit.setze('tag');
    out.push({ s, k, ruhig: anders(tag, tag0), tag: anders(tag, tag2), nacht: anders(n1, n2), unterschied: anders(tag, n1), shader: [p1 - p0, G.programs.length - p0], rest });
  }
  return out;
};
