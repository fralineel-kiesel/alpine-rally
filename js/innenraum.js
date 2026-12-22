// Innenraum fürs Cockpit (M12a): Dachkante, A-Säulen, Armaturenbrett mit Tacho-Fläche, Lenkrad und Türbrüstung, aus
// einfachen Flächen gebaut (Pixel-Look: flache Farben, kein Licht, keine Textur ausser dem Tacho). Alles parametrisch aus
// einem Eintrag je Auto (CONFIG.innenraum.autos): ein weiteres Auto = ein weiterer Eintrag, kein neuer Code (M12b).
// Kein Fahrer, keine Hände, keine Sitze, kein Rückspiegel, keine Marken oder Logos.
//
// Koordinaten wie das Automodell (js/autos.js): +z vorne, +x links (Fahrerseite), y Höhe über dem Boden (Meter).
// Gezeichnet wird nur, was zum Auge des Fahrers schaut (Flächen, die vom Auge weg zeigen, entfallen schon beim Bauen).
// Drei Zeichenaufrufe: feste Teile, Lenkrad (dreht sich), Tacho-Fläche (Leinwand-Textur, js/main.js malt sie).

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { maleDetails } from './cockpitbild.js'; // M12a.1: Lüfter, Schalter, Radio, Spiegelglas … (einmal gemalt)

// Sammler für Dreiecke mit Farbe je Fläche (wie js/car.js, aber ohne Textur)
function sammler() {
  const pos = [], farbe = [];
  return {
    pos, farbe,
    // Viereck a-b-c-d (gegen den Uhrzeiger von vorne gesehen); auge: nur behalten, wenn die Fläche zum Auge schaut
    // (dreht sie sich weg, wird sie umgedreht, wenn zweiseitig, sonst weggelassen)
    viereck(a, b, c, d, f, auge = null, zweiseitig = true) {
      if (auge) {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const zum = (auge[0] - a[0]) * nx + (auge[1] - a[1]) * ny + (auge[2] - a[2]) * nz;
        if (zum < 0) { if (!zweiseitig) return; [b, d] = [d, b]; }
      }
      for (const p of [a, b, c, a, c, d]) { pos.push(p[0], p[1], p[2]); farbe.push(f.r, f.g, f.b); }
    },
    geometrie() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
      g.computeBoundingSphere();
      return g;
    },
  };
}
const mische = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Kasten von min bis max (nur Flächen zum Auge)
function kasten(S, min, max, f, auge, fOben = f) {
  const [x0, y0, z0] = min, [x1, y1, z1] = max;
  S.viereck([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], fOben, auge, false); // oben
  S.viereck([x0, y0, z0], [x0, y0, z1], [x1, y0, z1], [x1, y0, z0], f, auge, false);     // unten
  S.viereck([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], f, auge, false);     // hinten (zum Fahrer)
  S.viereck([x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], f, auge, false);     // vorne
  S.viereck([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], f, auge, false);     // links (+x)
  S.viereck([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], f, auge, false);     // rechts (−x)
}

// Helligkeit einer Farbe (1 = unverändert)
const ton = (f, k) => new THREE.Color(Math.min(1, f.r * k), Math.min(1, f.g * k), Math.min(1, f.b * k));

// Lenkrad in seiner eigenen Ebene, parallel zur Bildebene (so ist es im Bild kreisrund). Masse in Bildpunkten (320x180), p = Meter je
// Bildpunkt. x nach rechts, y hoch aus Sicht des Fahrers, z vom Fahrer weg; Ursprung = Mitte. Kranz mit rundem Querschnitt (Helligkeit je
// Fläche: aussen vorne die helle Kante, innen dunkel), breite Speichen mit Schrauben, runde Nabe mit farbiger Scheibe.
// L: radius (aussen), dicke (des Kranzes), speichen (Grad, 0 = rechts, 90 = oben), speicheBreite [an der Nabe, am Kranz], schlitz (Loch in der
// Speiche, Anteil der Breite, 0 = keins), nabe und scheibe (Radien), kranzSchrauben (heller Ring mit Schrauben um die Scheibe), schrift (Zeilen aus '#')
function lenkradForm(L, F, p) {
  const S = sammler(), n = 40, m = 9, r = L.dicke / 2, R = L.radius - r, tief = L.tief ?? 8;
  // (Dreieck/Viereck so herum, dass es zum Fahrer schaut; im Auto ist +x links, darum gespiegelt)
  const flaeche = (pts, f) => { const [a, b, c] = pts, q = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), o = (q > 0 ? pts : [...pts].reverse()).map((v) => [-v[0] * p, v[1] * p, v[2] * p]); S.viereck(o[0], o[1], o[2], o[3] || o[0], f); };
  const auf = (w, rr, z) => [Math.cos(w) * rr, Math.sin(w) * rr, z];
  // Kranz: Querschnitt von aussen (0 Grad) über vorne (90, zum Fahrer) nach innen (180). Helligkeit je Stück
  const HELL = [1.3, 2.8, 5.6, 6.2, 3.3, 1.7, 0.85, 0.4, 0.3];
  for (let k = 0; k < m; k++) {
    const u0 = (k / m) * Math.PI, u1 = ((k + 1) / m) * Math.PI, f = ton(F.kranz, HELL[k]);
    for (let i = 0; i < n; i++) { const w0 = (i / n) * Math.PI * 2, w1 = ((i + 1) / n) * Math.PI * 2, r0 = R + Math.cos(u0) * r, r1 = R + Math.cos(u1) * r, z0 = -Math.sin(u0) * r, z1 = -Math.sin(u1) * r;
      flaeche([auf(w0, r0, z0), auf(w1, r0, z0), auf(w1, r1, z1), auf(w0, r1, z1)], f); }
  }
  // Scheibe (Vieleck) in der Tiefe z, oben etwas heller als unten: verlauf (0 = einfarbig)
  const scheibe = (cx, cy, rr, z, f, ecken = 20, verlauf = 0) => { for (let i = 0; i < ecken; i++) { const a = (i / ecken) * Math.PI * 2, b = ((i + 1) / ecken) * Math.PI * 2; flaeche([[cx, cy, z], [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, z], [cx + Math.cos(b) * rr, cy + Math.sin(b) * rr, z]], verlauf ? ton(f, 1 + verlauf * Math.sin((a + b) / 2)) : f); } };
  const punkt = (x, y, z) => { scheibe(x, y, 1.15, z, F.schraube, 6); };
  // Speichen: breite Platte vom Kranz zur Nabe, oben helle und unten dunkle Kante, zwei Schrauben, auf Wunsch ein Schlitz
  for (const g of L.speichen) {
    const w = (g * Math.PI) / 180, c = Math.cos(w), sn = Math.sin(w), [bn, bk] = L.speicheBreite, i0 = L.nabe * 0.7, i1 = R - r * 0.5;
    const P = (l, q, dz = 0) => { const t = (l - i0) / (i1 - i0); return [c * l - sn * q * (bn + (bk - bn) * t) / 2, sn * l + c * q * (bn + (bk - bn) * t) / 2, tief * (1 - t) + dz]; };
    const oben = c > 0.3 ? 1 : c < -0.3 ? -1 : 0; // (welche Längskante im Bild oben liegt; 6 Uhr: beide gleich)
    flaeche([P(i0, -1), P(i1, -1), P(i1, 1), P(i0, 1)], F.speiche);
    for (const [q0, q1, hell] of [[0.68, 1, oben > 0 ? 1.9 : oben ? 0.55 : 1.5], [-1, -0.68, oben < 0 ? 1.9 : oben ? 0.55 : 0.7]]) flaeche([P(i0, q0, -0.1), P(i1, q0, -0.1), P(i1, q1, -0.1), P(i0, q1, -0.1)], ton(F.speiche, hell));
    if (L.schlitz) { const a = i0 + (i1 - i0) * 0.42, b = i0 + (i1 - i0) * 0.82; flaeche([P(a, -L.schlitz, -0.2), P(b, -L.schlitz, -0.2), P(b, L.schlitz, -0.2), P(a, L.schlitz, -0.2)], F.schlitz); }
    punkt(...P(i1 - r - 1.5, 0, -0.3)); if (!L.schlitz) punkt(...P(i0 + (i1 - i0) * 0.45, 0, -0.3));
  }
  // Nabe: dunkler Ring, darauf (Lanza) ein heller Ring mit Schrauben, in der Mitte die farbige Scheibe mit Glanzpunkt
  const z = tief - 1.5; scheibe(0, 0, L.nabe, z, ton(F.nabe, 1.5), 20, 0.35); scheibe(0, 0, L.nabe - 1.2, z - 0.1, F.nabe);
  if (L.kranzSchrauben) { scheibe(0, 0, L.nabe - 1.2, z - 0.2, F.nabenRing, 20, 0.2); scheibe(0, 0, L.scheibe + 0.9, z - 0.3, F.nabe); }
  for (let i = 0; i < 6; i++) { const w = ((i + 0.5) / 6) * Math.PI * 2, q = (L.nabe + L.scheibe) / 2 + 0.2; if (L.kranzSchrauben) scheibe(Math.cos(w) * q, Math.sin(w) * q, 0.9, z - 0.4, F.nabe, 6); else punkt(Math.cos(w) * q, Math.sin(w) * q, z - 0.4); }
  scheibe(0, 0, L.scheibe, z - 0.6, F.scheibe, 20, 0.3); scheibe(0, 0, L.scheibe - 1.4, z - 0.7, F.scheibe);
  scheibe(-L.scheibe * 0.3, L.scheibe * 0.38, L.scheibe * 0.26, z - 0.8, ton(F.scheibe, 2.2), 8);
  // Fantasie-Schriftzug: ein paar Pixel unter der Scheibe
  if (L.schrift) L.schrift.zeilen.forEach((t, y) => [...t].forEach((x, i) => { if (x !== '#') return; const X = i - t.length / 2, Y = L.schrift.y - y; flaeche([[X, Y - 1, z - 0.9], [X + 1, Y - 1, z - 0.9], [X + 1, Y, z - 0.9], [X, Y, z - 0.9]], F.schrift); }));
  return S;
}

// Bildpunkt → Auto-Koordinaten: px = Pixel rechts der Bildmitte, py = Pixel ab dem unteren Rand (beides im 320x180-Bild), d = Meter vor
// dem Auge (entlang der Blickrichtung). So stehen Uhren und Lenkrad bei jedem Auto dort im Bild, wo sie sollen.
export function bildpunkt(auge, neigung, px, py, d) {
  const K = CONFIG.kamera.modi.cockpit, H = CONFIG.bild.hoehe, f = H / 2 / Math.tan((K.sichtfeld * Math.PI) / 360);
  const p = (neigung * Math.PI) / 180, s = Math.sin(p), c = Math.cos(p), hoch = ((py - H / 2) / f) * d;
  return [auge[0] - (px / f) * d, auge[1] - s * d + c * hoch, auge[2] + c * d + s * hoch];
}
// Meter je Pixel (320x180) im Abstand d
const meterJePixel = (d) => (2 * Math.tan((CONFIG.kamera.modi.cockpit.sichtfeld * Math.PI) / 360) * d) / CONFIG.bild.hoehe;

// Innenraum bauen. daten = CONFIG.innenraum.autos[id], auge = [x, y, z] (Kamerapunkt im Cockpit, Auto-Koordinaten), neigung = Blick
// nach unten (Grad). Ergebnis: { gruppe (unsichtbar, an die Karosserie hängen), lenkrad (Gruppe, dreht um die Lenksäule),
// tachoMaterial, tachoGroesse [Breite, Höhe] (Meter), dreiecke, lenken(winkel) }
// Ein Eintrag je Auto (CONFIG.innenraum.autos): scheibe, dach, dachkante, saeule, saeuleTiefe, bruestung, armaturen, kombi, lenkrad,
// farben, teile (weitere Kästen). Siehe die Einträge für Audan Quarto und Lanza 073 in js/config.js.
export function baueInnenraum(daten, auge, neigung = 0) {
  const D = daten, I = CONFIG.innenraum;
  const farbe = (n) => new THREE.Color((D.farben && D.farben[n]) || I.farben[n] || (n && n[0] === '#' ? n : '#ff00ff'));
  const F = {};
  for (const n of Object.keys({ ...I.farben, ...D.farben })) F[n] = farbe(n);
  const fx = (n) => F[n] || (F[n] = farbe(n)); // (Name aus den Farben oder direkt '#rrggbb')
  const S = sammler();
  const sc = D.scheibe, su = sc.unten, so = sc.oben; // je [y, z, halbe Breite]
  const ecke = (p, seite) => [seite * p[2], p[0], p[1]];
  const im = (px, py, d) => bildpunkt(auge, neigung, px, py, d);
  // 1. Dachhimmel (vom oberen Scheibenrand nach hinten) und Dachkante entlang der Scheibe
  const dy = D.dach.y;
  S.viereck([-so[2], dy, so[1]], [so[2], dy, so[1]], [D.dach.halbBreite, dy, D.dach.hinten], [-D.dach.halbBreite, dy, D.dach.hinten], F.dach, auge);
  const k = D.dachkante; // Anteil der Scheibenhöhe, den die Kante von oben verdeckt
  const kl = mische(ecke(so, 1), ecke(su, 1), k), kr = mische(ecke(so, -1), ecke(su, -1), k);
  S.viereck(ecke(so, -1), ecke(so, 1), kl, kr, F.saeule, auge);
  // 2. A-Säulen: Streifen entlang der Scheibenkanten (Breite saeule, nach innen), dazu eine Tiefe nach hinten
  for (const sd of [1, -1]) {
    const u = ecke(su, sd), o = ecke(so, sd), b = D.saeule;
    const ui = [u[0] - sd * b, u[1], u[2]], oi = [o[0] - sd * b, o[1], o[2]];
    S.viereck(u, o, oi, ui, F.saeule, auge);
    const t = D.saeuleTiefe;
    S.viereck(ui, oi, [oi[0], oi[1], oi[2] - t], [ui[0], ui[1], ui[2] - t], F.saeuleInnen, auge);
  }
  // 3. Tür links und rechts: Oberkante (Brüstung) und Innenseite bis hinunter
  const B = D.bruestung;
  for (const sd of [1, -1]) {
    const xa = sd * B.halbBreite, xi = sd * (B.halbBreite - B.breite);
    S.viereck([xa, B.y, B.von], [xi, B.y, B.von], [xi, B.y, B.bis], [xa, B.y, B.bis], F.bruestung, auge);
    S.viereck([xi, B.y, B.von], [xi, B.y - B.tief, B.von], [xi, B.y - B.tief, B.bis], [xi, B.y, B.bis], F.bruestungInnen, auge);
  }
  // 4. Armaturenbrett: Oberseite von der Hinterkante (y) bis zur Scheibe (yVorne) und noch ein Stück unter die Haube (keine Lücke, wenn
  //    sich der Innenraum mit dem Blick senkt), Vorderseite zum Fahrer nach unten bis unter das Bild
  const A = D.armaturen, hb = A.halbBreite;
  S.viereck([-hb, A.y, A.hinten], [hb, A.y, A.hinten], [hb, A.yVorne, su[1]], [-hb, A.yVorne, su[1]], F.armaturenOben, auge);
  S.viereck([-hb, A.yVorne, su[1]], [hb, A.yVorne, su[1]], [hb, A.yVorne - A.unterHaube[1], su[1] + A.unterHaube[0]], [-hb, A.yVorne - A.unterHaube[1], su[1] + A.unterHaube[0]], F.armaturenOben, auge);
  S.viereck([-hb, A.y - A.tief, A.hinten - A.neigung], [hb, A.y - A.tief, A.hinten - A.neigung], [hb, A.y, A.hinten], [-hb, A.y, A.hinten], F.armaturen, auge);
  // 5. Kombi-Instrument (drei Uhren, Motorlampe): senkrecht zur Blickrichtung, damit ein Leinwand-Pixel bei 320x180 genau ein Bildpunkt
  //    ist. Rundherum das Gehäuse, oben die Hutze (ragt zum Fahrer vor)
  const T = D.kombi, KI = I.kombi, mp = meterJePixel(T.abstand);
  const x0 = T.mitte - KI.breite / 2, y0 = T.unten, x1 = x0 + KI.breite, y1 = y0 + KI.hoehe, r = T.rand, dT = T.abstand;
  const blende = (ax, ay, bx, by, f, d = dT) => S.viereck(im(ax, ay, d), im(bx, ay, d), im(bx, by, d), im(ax, by, d), f, auge);
  blende(x0 - r, y0 - 12, x0, y1 + r, F.kombi); blende(x1, y0 - 12, x1 + r, y1 + r, F.kombi); blende(x0, y1, x1, y1 + r, F.kombi); blende(x0, y0 - 12, x1, y0, F.kombi);
  // Hutze: ragt zum Fahrer vor, vorne eine Lippe, die ein Stück vor der Tafel hinunterreicht (kein Spalt, wenn der Kopf sich hebt),
  // an den Enden abgeschrägt, die Oberseite läuft nach vorne (im Bild höher)
  const yo = y1 + r, e = T.ecke, dv = dT - T.hutze, hl = x0 - r - 1, hr = x1 + r + 1, li = T.lippe;
  S.viereck(im(hl, yo - li, dv), im(hr, yo - li, dv), im(hr - e, yo, dv), im(hl + e, yo, dv), F.hutzeSeite, auge);
  S.viereck(im(hl + e, yo, dv), im(hr - e, yo, dv), im(hr - e - 2, yo + T.dicke, dT + 0.06), im(hl + e + 2, yo + T.dicke, dT + 0.06), F.hutze, auge);
  // 6. weitere Kästen je Auto: { min, max, farbe, oben? }
  for (const t of D.teile || []) kasten(S, t.min, t.max, fx(t.farbe), auge, fx(t.oben || t.farbe));
  // 7. Kante am Armaturenbrett (Naht/heller Streifen), Lüftungsschlitze an der Scheibe, ruhende Scheibenwischer davor
  const W = D.wischer, streifen = (p, q, dick, f, auge) => S.viereck([p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0], q[1] + dick, q[2]], [p[0], p[1] + dick, p[2]], f, auge);
  streifen([-hb, A.y - 0.012, A.hinten - 0.003], [hb, A.y - 0.012, A.hinten - 0.003], 0.006, F.naht);
  if (W) for (const w of W) { streifen(w.von, w.bis, w.dicke, F.wischer); streifen(w.arm, mische(w.von, w.bis, 0.5), w.dicke, F.wischer); }
  // 8. Aussenspiegel (statt der Würfel am Aussenmodell, js/car.js cockpitHaut): Gehäuse mit runden Ecken, Halterung zur Tür. Er schaut zum
  //    Auge; die Halterung beginnt im Gehäuse und endet in der Türbrüstung (kein Spalt). Glas: gemaltes Detail
  const details = [...(D.details || [])];
  for (const M of D.spiegel || []) {
    const [mx, my] = M.bild, [b, h] = M.groesse, R = M.rund * h, dd = M.abstand, umriss = [], g = M.gehaeuse;
    for (const [cx, cy, w0] of [[b / 2 - R, h / 2 - R, 0], [-b / 2 + R, h / 2 - R, 90], [-b / 2 + R, -h / 2 + R, 180], [b / 2 - R, -h / 2 + R, 270]]) for (let i = 0; i <= 4; i++) { const w = ((w0 + i * 22.5) * Math.PI) / 180; umriss.push([cx + Math.cos(w) * (R + g), cy + Math.sin(w) * (R + g)]); }
    // Halterung: Fuss an der Tür (Auto-Koordinaten) bis in die Mitte des Gehäuses, dahinter
    const fuss = M.fuss, ziel = im(mx + M.arm[0], my + M.arm[1], dd + 0.03), dk = M.armDicke;
    S.viereck([fuss[0], fuss[1] - 0.02, fuss[2] + dk], [fuss[0], fuss[1] - 0.02, fuss[2] - dk], [ziel[0], ziel[1] - dk, ziel[2]], [ziel[0], ziel[1] + dk, ziel[2]], F.spiegelArm, auge);
    for (let i = 0; i < umriss.length; i++) {
      const p = umriss[i], q = umriss[(i + 1) % umriss.length], f = p[1] > 0 ? F.spiegelHell : F.spiegel;
      S.viereck(im(mx, my, dd), im(mx + p[0], my + p[1], dd), im(mx + q[0], my + q[1], dd), im(mx, my, dd), F.spiegel, auge);
      S.viereck(im(mx + p[0], my + p[1], dd), im(mx + q[0], my + q[1], dd), im(mx + q[0] * 0.8 + M.tiefe[0], my + q[1] * 0.8 + M.tiefe[1], dd + 0.07), im(mx + p[0] * 0.8 + M.tiefe[0], my + p[1] * 0.8 + M.tiefe[1], dd + 0.07), f, auge);
    }
    details.push({ art: 'glas', rund: M.rund, bild: [mx - b / 2, my - h / 2, b, h], abstand: dd - 0.004 });
  }
  // 9. gemalte Details: Vierecke mit einer gemeinsamen Textur (ein Zeichenaufruf). bild = [x, y, Breite, Höhe] im 320x180-Bild
  //    (senkrecht zur Blickrichtung, ein Textur-Pixel = ein Bildpunkt); flaeche 'tuer': auf der Innenseite der linken Tür (z von/bis, y oben/unten)
  const bild = maleDetails(details), dp = [], du = [];
  details.forEach((d, i) => {
    const [u0, v0, u1, v1] = bild.felder[i]; let q;
    if (d.flaeche === 'tuer') { const x = B.halbBreite - B.breite - 0.003, [z0, z1, yo, yu] = d.lage; q = [[x, yu, z0], [x, yu, z1], [x, yo, z1], [x, yo, z0]]; } else { const [x, y, b, h] = d.bild, dd = d.abstand || T.abstand - 0.002 * (i + 1) / details.length; q = [im(x, y, dd), im(x + b, y, dd), im(x + b, y + h, dd), im(x, y + h, dd)]; }
    const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const e of [0, 1, 2, 0, 2, 3]) { dp.push(...q[e]); du.push(...uv[e]); }
  });
  const geo = S.geometrie();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const gruppe = new THREE.Group();
  gruppe.name = 'innenraum';
  gruppe.visible = false;
  const fest = new THREE.Mesh(geo, mat);
  fest.name = 'innenraum-fest';
  gruppe.add(fest);
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  dGeo.setAttribute('uv', new THREE.Float32BufferAttribute(du, 2));
  const dTex = new THREE.CanvasTexture(bild.leinwand);
  dTex.colorSpace = THREE.SRGBColorSpace; dTex.magFilter = THREE.NearestFilter; dTex.minFilter = THREE.NearestFilter; dTex.generateMipmaps = false;
  const detailMesh = new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({ map: dTex, alphaTest: 0.5, fog: false, side: THREE.DoubleSide }));
  detailMesh.name = 'innenraum-details';
  gruppe.add(detailMesh);
  // Instrumenten-Fläche: Textur setzt js/main.js (eine Leinwand für das gefahrene Auto)
  const tachoMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, map: null });
  const tacho = new THREE.Mesh(new THREE.PlaneGeometry(KI.breite * mp, KI.hoehe * mp), tachoMaterial);
  tacho.name = 'innenraum-tacho';
  tacho.position.set(...im((x0 + x1) / 2, (y0 + y1) / 2, dT));
  const n = (neigung * Math.PI) / 180;
  tacho.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, Math.cos(n), Math.sin(n)), new THREE.Vector3(0, Math.sin(n), -Math.cos(n))));
  gruppe.add(tacho);
  // Lenkrad: Gruppe an der Lenksäule (Ebene parallel zur Bildebene in Ruhe), darin das drehende Rad
  const L = D.lenkrad, achse = new THREE.Group();
  achse.position.set(...im(L.mitte[0], L.mitte[1], L.abstand));
  achse.rotation.set(n, 0, 0); // (lokales −z zeigt zum Fahrer)
  const lenkrad = new THREE.Mesh(lenkradForm(L, F, meterJePixel(L.abstand)).geometrie(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  lenkrad.name = 'innenraum-lenkrad';
  achse.add(lenkrad);
  gruppe.add(achse);
  const dreiecke = (geo.attributes.position.count + lenkrad.geometry.attributes.position.count + dp.length / 3) / 3 + 2;
  return {
    gruppe, lenkrad, tachoMaterial, tacho, dreiecke, details: detailMesh, detailBild: bild,
    dispose() { dTex.dispose(); }, // (Geometrien und Materialien räumt js/car.js auf)
    tachoGroesse: [KI.breite * mp, KI.hoehe * mp],
    hoehe(y) { gruppe.position.y = y; }, // (Höhe der Gruppe in der Karosserie, setzt js/car.js)
    // Lenkrad drehen (Winkel in Bogenmass, + = nach links wie die Räder): direkt als Quaternion, ohne Garbage
    lenken(w) {
      const q = lenkrad.quaternion, e = lenkrad.rotation;
      const s = Math.sin(-w / 2), c = Math.cos(-w / 2);
      q._x = 0; q._y = 0; q._z = s; q._w = c; e._z = -w;
    },
  };
}
