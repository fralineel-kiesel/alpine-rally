// Absturzkanten (Meilenstein 11c, Streckendatei "absturzkanten"): offener Hang aussen an einer Kehre. Zwischen Bankett
// und Kante liegt ein schmaler Schneerand (rand), dann kippt der Hang glatt und steil nach unten (M11c.1: gerundete Lippe,
// gleichmässiger Steilhang, nach unten dunkler, Talgrund; ein eigenes Hangband, weil das Gelände-Raster von 4 m Zacken
// zeichnen würde). Am Strassenrand nur niedrige Pistenstangen, ein Warndreieck steht weit vorher am Innenrand.
// Wer drüber fährt (Auto-Mitte weiter als die Kante neben der Strasse, gemessen seitlich, nicht nach Höhe), stürzt ab:
// main.js (absturzSchritt) nutzt dafür den Ablauf des Wassers (Schwarzbild ausser HUD, Zeit läuft, zurück auf die Strasse).
// Ohne das Feld (Alpen, Finnland) ist nichts an: kein Rechnen, alles bleibt Bit für Bit gleich.
// Eintrag: { von, bis, seite, rand?, tiefe? } (Streckenmeter der Kante, Seite −1 links / +1 rechts; rand und tiefe in
// Metern, fehlt = config.js, Block absturz)
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { glatt } from './util.js';
import { leinwand, setze, hexZuRgb, zuTextur } from './pixel.js';

const LISTE = (STRECKE && STRECKE.absturzkanten) || [];
export const absturzAn = LISTE.length > 0;

// Kanten vorbereiten. halbBei(s) = halbe Fahrbahnbreite (netz.halbBei)
export function baueAbsturzKanten(strecke, halbBei) {
  const C = CONFIG.absturz, B = CONFIG.strasse.bankett;
  const reich = (k) => halbBei((k.von + k.bis) / 2) + B + k.rand + C.weit + C.auslauf + 5;
  const kanten = LISTE.map((e) => {
    const k = { von: e.von, bis: e.bis, seite: e.seite, rand: e.rand ?? C.rand, tiefe: e.tiefe ?? C.tiefe, sichtVon: (e.sicht || [e.von, e.bis])[0], sichtBis: (e.sicht || [e.von, e.bis])[1] };
    // Rechteck um die Kante (für die schnelle Vorprüfung im Gelände)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const r = reich(k);
    for (let i = Math.max(0, Math.floor(k.von - C.enden)); i <= Math.min(strecke.anzahl - 1, Math.ceil(k.bis + C.enden)); i++) {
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
  // Querprofil hinter der Kante (d = Meter hinter der Kante, > 0): Höhe relativ zum Schneerand (0), ohne die Enden.
  // Lippe (Kreisbogen, Radius lippe), Steilhang mit winkel Grad, Fuss (Kreisbogen, Radius fuss), Talgrund in "tiefe" Metern
  const W = (C.winkel * Math.PI) / 180, tW = Math.tan(W);
  function profil(d, T) {
    if (d <= 0) return 0;
    const rL = C.lippe, dL = rL * Math.sin(W), yL = rL * Math.cos(W) - rL;
    if (d <= dL) return Math.sqrt(rL * rL - d * d) - rL;
    const rF = C.fuss, yF = -T + rF * (1 - Math.cos(W)), dF = dL + (yL - yF) / tW, dE = dF + rF * Math.sin(W);
    if (d <= dF) return yL - (d - dL) * tW;
    if (d <= dE) return -T + rF - Math.sqrt(Math.max(0, rF * rF - (d - dE) * (d - dE)));
    return -T;
  }
  const fussBis = (T) => { const dL = C.lippe * Math.sin(W), yL = C.lippe * Math.cos(W) - C.lippe, yF = -T + C.fuss * (1 - Math.cos(W)); return dL + (yL - yF) / tW + C.fuss * Math.sin(W); };
  // Gelände ausheben (world.js, nach allem anderen): knapp unter dem Hangband (unterLippe bzw. unterFuss Meter, damit das
  // grobe Gelände nirgends durch das Band sticht), dann Talgrund bis "weit" Meter hinter der Kante, über "auslauf" Meter
  // zurück ins Gelände. An den Enden der Kante (längs) wird alles über "enden" Meter weich flacher
  const q = {};
  function graben(x, z, h) {
    for (const k of kanten) {
      if (x < k.box[0] || x > k.box[1] || z < k.box[2] || z > k.box[3]) continue;
      strecke.abfrage(x, z, q);
      if (Math.sign(q.seite) !== k.seite || q.s < k.von - C.enden || q.s > k.bis + C.enden) continue;
      const d = q.abstand - kanteLat(k, Math.max(k.von, Math.min(k.bis, q.s)));
      if (d <= 0) continue;
      const e = glatt(-C.enden, 0, Math.min(q.s - k.von, k.bis - q.s)); // Abstand zum Ende der Kante (negativ = davor/dahinter)
      if (e <= 0) continue;
      const dE = fussBis(k.tiefe), naheUnter = C.unterLippe * glatt(0, 1, d) + (C.unterFuss - C.unterLippe) * glatt(1.5, 3.5, d);
      const unter = naheUnter + (0.3 - naheUnter) * glatt(dE + C.schuerze - 4, dE + C.schuerze, d); // (draussen im Talgrund nur 0.3 m: der Grund bleibt 12 m tief)
      const tal = 1 - glatt(C.weit, C.weit + C.auslauf, d);
      const ziel = q.h - 0.3 + e * profil(d, k.tiefe) * (d > dE ? tal : 1) - unter * Math.min(1, 3 * e); // (Abstand zum Band auch an den Enden)
      if (ziel < h) h = ziel;
    }
    return h;
  }
  // Höhe des Hangbands an (x, z) zur Kante k (gleiche Bezüge wie graben: nächster Strassenpunkt); null = nicht hinter der Kante
  const qb = {};
  function bandHoehe(k, x, z) {
    strecke.abfrage(x, z, qb);
    const d = qb.abstand - kanteLat(k, Math.max(k.von, Math.min(k.bis, qb.s)));
    const e = glatt(-C.enden, 0, Math.min(qb.s - k.von, k.bis - qb.s));
    return qb.h - 0.25 + e * profil(d, k.tiefe);
  }
  return { an: kanten.length > 0, kanten, kanteLat, bei, hinter, graben, profil, fussBis, bandHoehe };
}

// Sichtbares an der Kante (M11c.1): glattes Hangband (Schneerand – gerundete Lippe – Steilhang – Talgrund), nach unten
// dunkler; niedrige Pistenstangen am Strassenrand (keine Kollision); Warndreieck „Abgrund“ weit vor der Kehre am Innenrand.
// Zwei Zeichenaufrufe (Band + Stangen/Tafel-Pfosten, Tafel mit Pixel-Bild)
export function baueAbsturzOptik(szene, strecke, kantenInfo, welt, halbBei) {
  if (!kantenInfo || !kantenInfo.an) return { an: false, mesh: null, stangen: 0 };
  const C = CONFIG.absturz, B = CONFIG.strasse.bankett;
  const ort = (i, lat) => [strecke.px[i] - strecke.tz[i] * lat, strecke.pz[i] + strecke.tx[i] * lat];
  // --- Hangband ---
  const pos = [], col = [], idx = [];
  const fRand = new THREE.Color(C.schnee), fOben = new THREE.Color(C.hangOben), fUnten = new THREE.Color(C.hangUnten), fTal = new THREE.Color(C.tal), c = new THREE.Color();
  const band = { profil: [] }; // (für Tests: Querprofil in der Mitte jeder Kante)
  for (const k of kantenInfo.kanten) {
    const T = k.tiefe, dE = kantenInfo.fussBis(T);
    // Spalten quer (Meter hinter der Kante): Schneerand ab dem Bankett, fein an Lippe und Fuss, Talgrund-Schürze
    const ds = [-k.rand];
    for (let d = -k.rand + 1; d < 0; d += 1) ds.push(d);
    for (let d = 0; d < dE + C.schuerze; d += d < 2.5 || Math.abs(d - dE) < 3 ? 0.5 : 1.2) ds.push(d);
    ds.push(dE + C.schuerze);
    const s0 = Math.floor(k.von - C.enden), s1 = Math.ceil(k.bis + C.enden), Q = ds.length;
    let zeilen = 0;
    for (let i = s0; i <= s1; i += C.bandSchritt) {
      const sk = Math.max(k.von, Math.min(k.bis, i)), L = kantenInfo.kanteLat(k, sk);
      const e = glatt(-C.enden, 0, Math.min(i - k.von, k.bis - i));
      for (let j = 0; j < Q; j++) {
        const d = ds[j], [x, z] = ort(i, k.seite * (L + d));
        let y = kantenInfo.bandHoehe(k, x, z); // (gleiche Bezüge wie das Gelände)
        // äusserer Rand der Schürze: weich auf das gezeichnete Gelände hinunter (keine Stufe zum Talgrund)
        const aus = glatt(dE + C.schuerze - 4, dE + C.schuerze, d);
        if (aus > 0) y = y + (welt.gelaendeHoehe(x, z) + 0.05 - y) * aus;
        pos.push(x, y, z);
        // Farbe: Rand und Lippe weiss, Hang nach unten dunkler (Schnee im Schatten), Fuss und Talgrund wieder heller
        const tief = Math.max(0, -kantenInfo.profil(d, T)) / T;
        if (d <= 0.5) c.copy(fRand);
        else if (d <= dE) c.copy(fOben).lerp(fUnten, Math.min(1, tief * 1.1));
        else c.copy(fUnten).lerp(fTal, Math.min(1, (d - dE) / C.schuerze * 1.5));
        col.push(c.r, c.g, c.b);
        if (band.zeile == null && Math.abs(i - Math.round((k.von + k.bis) / 2)) <= C.bandSchritt / 2 && e >= 1) band.zeile = i;
        if (band.zeile === i) band.profil.push([+(L + d).toFixed(2), +(y - strecke.py[i]).toFixed(3)]);
      }
      if (zeilen > 0) {
        const a = (zeilen - 1) * Q, b = zeilen * Q;
        for (let j = 0; j < Q - 1; j++) idx.push(a + j, b + j, b + j + 1, a + j, b + j + 1, a + j + 1);
      }
      zeilen++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.boden = 1; // M13a.1: darauf liegen Schatten (js/bodennetz.js)
  szene.add(mesh);
  // --- niedrige Pistenstangen am Strassenrand (rot/schwarz, ohne Kollision) und Pfosten der Warntafel ---
  const sp = [], sc = [], si = [];
  const quad = (a, b2, c2, d, f) => { const b0 = sp.length / 3; for (const p of [a, b2, c2, d]) { sp.push(p[0], p[1], p[2]); sc.push(f.r, f.g, f.b); } si.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); };
  const rot = new THREE.Color(C.stangeRot), schwarz = new THREE.Color(C.stangeSchwarz), pf = new THREE.Color(C.tafel.pfosten);
  const stange = (x, y0, z, hoch, breit, farben) => {
    const b = breit / 2, teil = hoch / farben.length;
    for (let t = 0; t < farben.length; t++) for (const [dx, dz] of [[b, 0], [0, b]]) quad([x - dx, y0 + t * teil, z - dz], [x + dx, y0 + t * teil, z + dz], [x + dx, y0 + (t + 1) * teil, z + dz], [x - dx, y0 + (t + 1) * teil, z - dz], farben[t]);
  };
  const stangenOrte = [];
  for (const k of kantenInfo.kanten) {
    for (let s = k.sichtVon + C.stangenAbstand / 2; s <= k.sichtBis; s += C.stangenAbstand) {
      const i = Math.round(s), [x, z] = ort(i, k.seite * (halbBei(i) + B + C.stangeVorRand));
      const y0 = Math.min(strecke.py[i], welt.gelaendeHoehe(x, z)) - 0.15;
      stange(x, y0, z, C.stangeHoehe + 0.15, C.stangeBreite, [rot, schwarz, rot]);
      stangenOrte.push({ s: i, x, z, hoehe: C.stangeHoehe });
    }
  }
  // --- Warndreieck „Abgrund“ (Pixel-Bild) weit vor der Kante, am Innenrand, zum anfahrenden Auto gedreht ---
  const TF = C.tafel, tafeln = [];
  const tpos = [], tuv = [], tidx = [];
  for (const k of kantenInfo.kanten) {
    const i = Math.max(0, Math.round(k.von - TF.vor)), sd = -k.seite, [x, z] = ort(i, sd * (halbBei(i) + B + TF.abstand));
    const y0 = Math.min(strecke.py[i], welt.gelaendeHoehe(x, z)) - 0.1, tx = strecke.tx[i], tz = strecke.tz[i];
    stange(x, y0, z, TF.unten + 0.1, 0.09, [pf]);
    // Tafel quer zur Strasse (Breite entlang der Querrichtung), Bildseite zum anfahrenden Auto
    const qx = -tz, qz = tx, b2 = TF.breite / 2, yu = y0 + TF.unten, yo = yu + TF.hoehe, v = tpos.length / 3;
    for (const [u, yy, uu, vv] of [[-b2, yu, 0, 0], [b2, yu, 1, 0], [b2, yo, 1, 1], [-b2, yo, 0, 1]]) { tpos.push(x + qx * u - tx * 0.05, yy, z + qz * u - tz * 0.05); tuv.push(uu, vv); }
    tidx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    tafeln.push({ s: i, x, z, seite: sd, abstandKante: k.von - i });
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  g2.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  g2.setIndex(si);
  const stangenMesh = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  szene.add(stangenMesh);
  const g3 = new THREE.BufferGeometry();
  g3.setAttribute('position', new THREE.Float32BufferAttribute(tpos, 3));
  g3.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2));
  g3.setIndex(tidx); g3.computeVertexNormals();
  const tm = new THREE.MeshLambertMaterial({ map: warnTextur(), side: THREE.DoubleSide, alphaTest: 0.5 });
  tm.emissive.setRGB(C.eigenLicht, C.eigenLicht, C.eigenLicht);
  const tafelMesh = new THREE.Mesh(g3, tm);
  szene.add(tafelMesh);
  return { an: true, mesh, stangenMesh, tafelMesh, stangen: stangenOrte.length, stangenOrte, tafeln, profil: band.profil, dreiecke: idx.length / 3 + si.length / 3 + tidx.length / 3 };
}

// Warndreieck „Abgrund“ als Pixel-Bild (24 x 21): rot umrandetes weisses Dreieck, darin eine Kante mit Abbruch und ein Auto,
// das hinunterfällt (Piktogramm, kein Text)
export function warnTextur() {
  const B = 24, H = 21, l = leinwand(B, H), C = CONFIG.absturz.tafel;
  const rot = hexZuRgb(C.rot), weiss = hexZuRgb(C.weiss), schwarz = hexZuRgb(C.schwarz);
  for (let y = 0; y < H; y++) {
    const halb = (y / (H - 1)) * (B / 2); // Breite des Dreiecks in dieser Zeile (Spitze oben)
    for (let x = 0; x < B; x++) {
      const d = Math.abs(x + 0.5 - B / 2);
      if (d > halb + 0.5) continue;
      const innen = d < halb - 2.2 && y > 3 && y < H - 2;
      setze(l, x, y, innen ? weiss : rot);
    }
  }
  // Piktogramm: links Hochebene mit Kante, rechts Abbruch nach unten; kleines Auto kippt über die Kante, Pfeil hinunter
  for (let x = 6; x <= 12; x++) setze(l, x, 15, schwarz);                 // Ebene
  for (let y = 15; y <= 18; y++) setze(l, 12, y, schwarz);               // Abbruch
  for (let x = 12; x <= 17; x++) setze(l, x, 18, schwarz);               // Talgrund
  for (const [x, y] of [[11, 12], [12, 12], [13, 13], [14, 13], [12, 13], [13, 12], [14, 14]]) setze(l, x, y, schwarz); // Auto (gekippt)
  for (let y = 9; y <= 13; y++) setze(l, 16, y, schwarz);                // Pfeil
  setze(l, 15, 12, schwarz); setze(l, 17, 12, schwarz); setze(l, 16, 14, schwarz);
  const t = zuTextur(l, { mipmaps: false });
  t.flipY = true;
  return t;
}
