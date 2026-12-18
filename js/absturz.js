// Absturzkanten (Meilenstein 11c, Streckendatei "absturzkanten"): offener Hang aussen an einer Kehre. Zwischen Bankett
// und Kante liegt ein Streifen Tiefschnee (rand), dann fällt das Gelände steil ab (Kante, dunkle Felswand, Schneewächte
// oben), dahinter liegt ein tiefer Streifen mit Blick ins Tal. Davor stehen rote Warnstangen mit Fahnen.
// Wer drüber fährt (Auto-Mitte weiter als die Kante neben der Strasse, gemessen seitlich, nicht nach Höhe), stürzt ab:
// main.js (absturzSchritt) nutzt dafür den Ablauf des Wassers (Schwarzbild ausser HUD, Zeit läuft, zurück auf die Strasse).
// Ohne das Feld (Alpen, Finnland) ist nichts an: kein Rechnen, alles bleibt Bit für Bit gleich.
// Eintrag: { von, bis, seite, rand?, tiefe? } (Streckenmeter der Kante, Seite −1 links / +1 rechts; rand und tiefe in
// Metern, fehlt = config.js, Block absturz)
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { glatt } from './util.js';

const LISTE = (STRECKE && STRECKE.absturzkanten) || [];
export const absturzAn = LISTE.length > 0;

// Kanten vorbereiten. halbBei(s) = halbe Fahrbahnbreite (netz.halbBei)
export function baueAbsturzKanten(strecke, halbBei) {
  const C = CONFIG.absturz, B = CONFIG.strasse.bankett;
  const reich = (k) => halbBei((k.von + k.bis) / 2) + B + k.rand + C.weit + C.auslauf + 5;
  const kanten = LISTE.map((e) => {
    const k = { von: e.von, bis: e.bis, seite: e.seite, rand: e.rand ?? C.rand, tiefe: e.tiefe ?? C.tiefe };
    // Rechteck um die Kante (für die schnelle Vorprüfung im Gelände)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const r = reich(k);
    for (let i = Math.max(0, Math.floor(k.von)); i <= Math.min(strecke.anzahl - 1, Math.ceil(k.bis)); i++) {
      x0 = Math.min(x0, strecke.px[i] - r); x1 = Math.max(x1, strecke.px[i] + r);
      z0 = Math.min(z0, strecke.pz[i] - r); z1 = Math.max(z1, strecke.pz[i] + r);
    }
    k.box = [x0, x1, z0, z1];
    return k;
  });
  // Abstand der Kante zur Strassenmitte bei Meter s
  const kanteLat = (k, s) => halbBei(s) + B + k.rand;
  // Welche Kante gilt für den Strassenpunkt (s, seite)? Ergebnis: Kante oder null
  function bei(s, seite) {
    for (const k of kanten) if (s >= k.von && s <= k.bis && Math.sign(seite) === k.seite) return k;
    return null;
  }
  // Wie weit liegt (Strassenpunkt s, Abstand) hinter der Kante (Meter, negativ = davor)? null = keine Kante dort
  function hinter(s, seite, abstand) {
    const k = bei(s, seite);
    return k ? abstand - kanteLat(k, s) : null;
  }
  // Gelände ausheben (world.js, nach allem anderen): hinter der Kante steil hinab auf "tiefe" unter die Strasse, bleibt
  // "weit" Meter tief und geht über "auslauf" Meter zurück ins Gelände. An den Enden der Kante (längs) weich über "enden" m
  const q = {};
  function graben(x, z, h) {
    for (const k of kanten) {
      if (x < k.box[0] || x > k.box[1] || z < k.box[2] || z > k.box[3]) continue;
      strecke.abfrage(x, z, q);
      if (Math.sign(q.seite) !== k.seite || q.s < k.von - C.enden || q.s > k.bis + C.enden) continue;
      const d = q.abstand - kanteLat(k, Math.max(k.von, Math.min(k.bis, q.s)));
      if (d <= 0) continue;
      const e = Math.min(q.s - k.von, k.bis - q.s); // Abstand zum Ende der Kante (negativ = davor/dahinter)
      const w = glatt(0, C.wand, d) * glatt(-C.enden, 0, e) * (1 - glatt(C.weit, C.weit + C.auslauf, d));
      if (w <= 0) continue;
      const ziel = q.h - 0.3 - k.tiefe;
      if (ziel < h) h += (ziel - h) * w;
    }
    return h;
  }
  return { an: kanten.length > 0, kanten, kanteLat, bei, hinter, graben };
}

// Sichtbares an der Kante: rote Warnstangen mit Fahnen (vor der Kante, keine Kollision), Schneewächte (weisse Lippe
// über der Kante) und dunkles Felsband (die Abbruchkante selbst). Ein Zeichenaufruf, flach schattiert.
export function baueAbsturzOptik(szene, strecke, kantenInfo, welt) {
  if (!kantenInfo || !kantenInfo.an) return { an: false, mesh: null, stangen: 0 };
  const C = CONFIG.absturz;
  const pos = [], col = [], idx = [];
  const rot = new THREE.Color(C.stangeRot), weiss = new THREE.Color(C.stangeWeiss), fahne = new THREE.Color(C.fahne);
  const waechte = new THREE.Color(C.waechte), fels = new THREE.Color(C.fels), felsD = new THREE.Color(C.felsDunkel);
  const viereck = (a, b, c, d, f) => {
    const b0 = pos.length / 3;
    for (const p of [a, b, c, d]) { pos.push(p[0], p[1], p[2]); col.push(f.r, f.g, f.b); }
    idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
  };
  const dreieck = (a, b, c, f) => {
    const b0 = pos.length / 3;
    for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); col.push(f.r, f.g, f.b); }
    idx.push(b0, b0 + 1, b0 + 2);
  };
  const ort = (i, lat) => [strecke.px[i] - strecke.tz[i] * lat, strecke.pz[i] + strecke.tx[i] * lat];
  let stangen = 0;
  for (const k of kantenInfo.kanten) {
    const sd = k.seite, von = Math.ceil(k.von), bis = Math.floor(k.bis);
    // Wächte und Felsband: Streifen entlang der Kante (alle 2 m)
    for (let i = von; i < bis; i += 2) {
      const j = Math.min(bis, i + 2);
      const L0 = kantenInfo.kanteLat(k, i), L1 = kantenInfo.kanteLat(k, j);
      const [ax, az] = ort(i, sd * (L0 - C.waechteInnen)), [bx, bz] = ort(j, sd * (L1 - C.waechteInnen));
      const [cx, cz] = ort(j, sd * (L1 + C.waechteUeber)), [dx, dz] = ort(i, sd * (L0 + C.waechteUeber));
      // (auf Strassenhöhe statt Geländehöhe: das 4-m-Raster des Geländes knickt schon etwas vor der Kante ab)
      const ya = strecke.py[i] - 0.2, yb = strecke.py[j] - 0.2;
      const yLippe = (strecke.py[i] + strecke.py[j]) / 2 + C.waechteHoehe;
      // Oberseite der Wächte (weiss), leicht über die Kante hinaus
      viereck([ax, ya, az], [bx, yb, bz], [cx, yLippe, cz], [dx, yLippe, dz], waechte);
      // Abbruch: dunkles Felsband von der Lippe senkrecht hinab (unter der Wächte, wie eine Felswand)
      const [ex, ez] = ort(j, sd * (L1 + C.waechteUeber + 0.3)), [fx, fz] = ort(i, sd * (L0 + C.waechteUeber + 0.3));
      const yu = yLippe - C.felsBand;
      viereck([dx, yLippe - 0.02, dz], [cx, yLippe - 0.02, cz], [ex, yu, ez], [fx, yu, fz], ((i - von) / 2) % 2 ? fels : felsD);
    }
    // rote Warnstangen (rot-weiss) mit Fahne, alle stangenAbstand Meter, knapp vor der Kante
    for (let s = von + 1; s <= bis - 1; s += C.stangenAbstand) {
      const i = Math.round(s), L = kantenInfo.kanteLat(k, i) - C.stangeVorKante;
      const [x, z] = ort(i, sd * L), y0 = Math.min(strecke.py[i] - 0.2, welt.gelaendeHoehe(x, z) + 0.3), b = C.stangeBreite / 2, teil = C.stangeHoehe / 4; // (steht auf der Wächte)
      for (let t = 0; t < 4; t++) {
        const f = t % 2 ? weiss : rot, ya = y0 + t * teil, yb = ya + teil;
        for (const [ddx, ddz] of [[b, 0], [0, b]]) viereck([x - ddx, ya, z - ddz], [x + ddx, ya, z + ddz], [x + ddx, yb, z + ddz], [x - ddx, yb, z - ddz], f);
      }
      // Fahne: Dreieck oben an der Stange, zeigt längs der Strasse
      const yT = y0 + C.stangeHoehe, tx = strecke.tx[i], tz = strecke.tz[i];
      dreieck([x, yT, z], [x, yT - C.fahneHoehe, z], [x + tx * C.fahneLaenge, yT - C.fahneHoehe / 2, z + tz * C.fahneLaenge], fahne);
      stangen++;
    }
  }
  // Warntafel am Anfang jeder Kante (auf der Kanten-Seite, quer zur Strasse, zum anfahrenden Auto gedreht)
  const T = C.tafel, tRot = new THREE.Color(T.rot), tWeiss = new THREE.Color(T.weiss), tPf = new THREE.Color(T.pfosten);
  for (const k of kantenInfo.kanten) {
    const i = Math.max(0, Math.round(k.von - T.vor)), L = kantenInfo.kanteLat(k, i) - C.stangeVorKante;
    const [mx, mz] = ort(i, k.seite * L), y0 = strecke.py[i] - 0.2;
    const tx = strecke.tx[i], tz = strecke.tz[i];
    // Tafel steht quer: Breite entlang der Querrichtung, leicht nach innen zur Strasse gedreht (Mitte auf der Kanten-Linie)
    const qx = -tz * k.seite, qz = tx * k.seite; // nach aussen
    const P = (u, v, vorne = 0) => [mx + qx * u - tx * vorne, y0 + v, mz + qz * u - tz * vorne];
    const b2 = T.breite / 2, yu = T.unten, yo = T.unten + T.hoehe;
    for (const u of [-b2 * 0.7, b2 * 0.7]) { // zwei Pfosten
      const [px, , pz] = P(u, 0);
      for (const [ddx, ddz] of [[0.06, 0], [0, 0.06]]) viereck([px - ddx, y0 - 0.1, pz - ddz], [px + ddx, y0 - 0.1, pz + ddz], [px + ddx, y0 + yu + 0.05, pz + ddz], [px - ddx, y0 + yu + 0.05, pz - ddz], tPf);
    }
    viereck(P(-b2, yu), P(b2, yu), P(b2, yo), P(-b2, yo), tRot);
    // weisser Pfeil nach unten (Schaft und Spitze), etwas vor der Tafel (zum Auto hin)
    const e = 0.03, ym = yu + T.hoehe * 0.42;
    viereck(P(-0.18, ym, e), P(0.18, ym, e), P(0.18, yo - 0.2, e), P(-0.18, yo - 0.2, e), tWeiss);
    dreieck(P(-0.55, ym, e), P(0.55, ym, e), P(0, yu + 0.15, e), tWeiss);
    // weisse Kante (Strich unten, wie der Rand des Abgrunds)
    viereck(P(-b2 + 0.12, yu + 0.08, e), P(-0.7, yu + 0.08, e), P(-0.7, yu + 0.2, e), P(-b2 + 0.12, yu + 0.2, e), tWeiss);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  const g2 = geo.toNonIndexed(); g2.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.emissive.setRGB(C.eigenLicht, C.eigenLicht, C.eigenLicht);
  const mesh = new THREE.Mesh(g2, mat);
  szene.add(mesh);
  return { an: true, mesh, stangen, dreiecke: g2.attributes.position.count / 3 };
}
