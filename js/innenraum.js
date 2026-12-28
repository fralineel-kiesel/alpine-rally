// Innenraum fürs Cockpit (M12a, M12a.2 neu eingerichtet): Dach, A-Säulen, Überrollkäfig, Armaturenbrett mit Uhren, Mittelkonsole, Lenkrad,
// Schalthebel, Innen- und Aussenspiegel, Tripmaster, Feuerlöscher, Tür. Aus einfachen Flächen gebaut (Pixel-Look: flache Farben, kein
// Licht; Rundes bekommt feste Helligkeitsstufen), Details als gemalte Pixel-Bilder (js/cockpitbild.js). Alles aus einem Eintrag je Auto
// (CONFIG.innenraum.autos): ein weiteres Auto = ein weiterer Eintrag, kein neuer Code (M12b). Kein Fahrer, keine Hände, keine Marken.
//
// Koordinaten wie das Automodell (js/autos.js): +z vorne, +x links (Fahrerseite), y Höhe über dem Boden (Meter). Der Innenraum ist fest mit
// der Karosserie verbunden (M12a.2); beweglich sind nur Lenkrad, Schalthebel und die Leinwände der Uhren und des Tripmasters.
// Sieben Zeichenaufrufe: feste Teile, Details, Uhren, Tripmaster, Lenkrad, Schalthebel, loses Teil (M12b, js/lose.js).

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { baueLose } from './lose.js'; // M12b: Schlüsselbund, Roadbook, Glückshorn, Funkmikrofon, Zusatzuhr
import { baueScheibe } from './scheibe.js'; // M13c: Tropfen, Schnee und Wischer auf der Frontscheibe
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

// Runde Teile: Helligkeit einer Fläche nach ihrer Richtung (Licht von oben, etwas vom Fahrer her), in vier festen Stufen
const stufe = (nx, ny, nz) => { const v = (nx * 0.25 + ny - nz * 0.45) / (1.13 * (Math.hypot(nx, ny, nz) || 1)); return v > 0.6 ? 1.12 : v > 0.1 ? 0.9 : v > -0.45 ? 0.66 : 0.45; };
// Körper aus Ringen: ringe = [{ m: Mitte, u, v: zwei Richtungen quer zur Achse, r: Radius, f: Farbe bis zum nächsten Ring }], gezeichnet
// werden nur Flächen, die zum Auge schauen (mit etwas Reserve, der Kopf bewegt sich)
function ringe(S, liste, auge, seiten = 8) {
  const p = (R, w) => [0, 1, 2].map((k) => R.m[k] + (R.u[k] * Math.cos(w) + R.v[k] * Math.sin(w)) * R.r);
  for (let i = 0; i + 1 < liste.length; i++) for (let k = 0; k < seiten; k++) {
    const A = liste[i], B = liste[i + 1], w0 = (k / seiten) * Math.PI * 2, w1 = ((k + 1) / seiten) * Math.PI * 2, a = p(A, w0), b = p(A, w1), c = p(B, w1), d = p(B, w0);
    // Richtung nach aussen: von der Achse weg, bei Kegeln mit dem Anteil entlang der Achse
    const wm = (w0 + w1) / 2, ax = [0, 1, 2].map((q) => B.m[q] - A.m[q]), l = Math.hypot(...ax), dr = A.r - B.r;
    // (zwei Ringe an derselben Stelle = flacher Deckel: Richtung entlang der Achse u x v)
    const q3 = [A.u[1] * A.v[2] - A.u[2] * A.v[1], A.u[2] * A.v[0] - A.u[0] * A.v[2], A.u[0] * A.v[1] - A.u[1] * A.v[0]];
    const n = l < 1e-6 ? q3.map((v) => v * Math.sign(dr)) : [0, 1, 2].map((q) => A.u[q] * Math.cos(wm) + A.v[q] * Math.sin(wm) + (ax[q] / l) * (dr / l));
    const mi = [0, 1, 2].map((q) => (a[q] + c[q]) / 2), zum = [0, 1, 2].map((q) => auge[q] - mi[q]), cos = (zum[0] * n[0] + zum[1] * n[1] + zum[2] * n[2]) / (Math.hypot(...zum) * Math.hypot(...n));
    if (cos > -0.12) S.viereck(a, b, c, d, ton(A.f, stufe(...n)), auge);
  }
}
const quer = (t) => { const h = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], k = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], e = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, u = e(k(h, t)); return [u, k(e(t), u)]; };
// Rohr durch mehrere Punkte (Überrollkäfig); Farbe f, an den Knicken durchgehend
function rohr(S, punkte, r, f, auge, seiten = 8) {
  ringe(S, punkte.map((m, i) => { const a = punkte[Math.max(0, i - 1)], b = punkte[Math.min(punkte.length - 1, i + 1)], [u, v] = quer([0, 1, 2].map((k) => b[k] - a[k])); return { m, u, v, r, f }; }), auge, seiten);
}
// Drehkörper von Punkt a nach b: profil = [[Anteil 0 … 1, Radius, Farbe], …] (Feuerlöscher, Schaltknauf)
function drehkoerper(S, a, b, profil, auge, seiten = 10) { const [u, v] = quer([0, 1, 2].map((k) => b[k] - a[k])); ringe(S, profil.map(([t, r, f]) => ({ m: mische(a, b, t), u, v, r, f })), auge, seiten); }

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
  // M12b: Bänder um den Kranz (Naht, Klebeband): [Grad von, Grad bis, Farbe], etwas dicker als der Kranz
  for (const [g0, g1, fb] of L.baender || []) { const f0 = new THREE.Color(fb), q = Math.max(1, Math.round((g1 - g0) / 9)), rr = r + 0.35; for (let i = 0; i < q; i++) for (let k = 1; k < m; k++) { const a = ((g0 + (g1 - g0) * i / q) * Math.PI) / 180, b = ((g0 + (g1 - g0) * (i + 1) / q) * Math.PI) / 180, u0 = (k / m) * Math.PI, u1 = ((k + 1) / m) * Math.PI, r0 = R + Math.cos(u0) * rr, r1 = R + Math.cos(u1) * rr, z0 = -Math.sin(u0) * rr, z1 = -Math.sin(u1) * rr; flaeche([auf(a, r0, z0), auf(b, r0, z0), auf(b, r1, z1), auf(a, r1, z1)], ton(f0, [1, 1.15, 1.25, 1.2, 1, 0.85, 0.7, 0.55, 0.45][k])); } }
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
    // M12b: runde Löcher in der Speiche (Anzahl), mit heller Kante
    if (L.loecher) for (let i = 0; i < L.loecher; i++) { const l = i0 + (i1 - i0) * (0.36 + 0.46 * i / Math.max(1, L.loecher - 1)), t = (l - i0) / (i1 - i0), rl = (bn + (bk - bn) * t) * 0.3, [x, y, z] = P(l, 0, -0.2); scheibe(x, y, rl + 0.8, z, ton(F.speiche, 1.7), 10); scheibe(x, y, rl, z - 0.1, F.schlitz, 10); }
    if (L.schrauben === false) continue;
    punkt(...P(i1 - r - 1.5, 0, -0.3)); if (!L.schlitz && !L.loecher) punkt(...P(i0 + (i1 - i0) * 0.45, 0, -0.3));
  }
  // M12b: grosser Pralltopf (90er): Kissen mit runden Ecken über den Speichen, helle Oberkante; Ring und Scheibe kommen darauf
  if (L.pralltopf) {
    const { breite: b, hoehe: h, unten: bu, y: my } = L.pralltopf, l = [], e = 5, z = tief - 5; for (const [x, y, w0] of [[b / 2 - e, h / 2 - e, 0], [-b / 2 + e, h / 2 - e, 90], [-bu / 2 + e, -h / 2 + e, 180], [bu / 2 - e, -h / 2 + e, 270]]) for (let i = 0; i <= 3; i++) { const w = ((w0 + i * 30) * Math.PI) / 180; l.push([x + Math.cos(w) * e, my + y + Math.sin(w) * e]); }
    for (const [k, dz, hell] of [[1, 0, 0], [0.93, -0.2, 1]]) l.forEach((q, i) => { const s = l[(i + 1) % l.length]; flaeche([[0, my, z + dz], [q[0] * k, my + (q[1] - my) * k, z + dz], [s[0] * k, my + (s[1] - my) * k, z + dz]], hell ? ton(F.nabe, 1.25) : ton(F.nabe, q[1] + s[1] > 2 * my + h * 0.5 ? 2.6 : 0.7)); });
  }
  // Nabe: dunkler Ring, darauf (Lanza) ein heller Ring mit Schrauben, in der Mitte die farbige Scheibe mit Glanzpunkt
  const z = tief - (L.pralltopf ? 5.5 : 1.5); scheibe(0, 0, L.nabe, z, ton(F.nabe, 1.5), 20, 0.35); scheibe(0, 0, L.nabe - 1.2, z - 0.1, F.nabe);
  if (L.kranzSchrauben) { scheibe(0, 0, L.nabe - 1.2, z - 0.2, F.nabenRing, 20, 0.2); scheibe(0, 0, L.scheibe + 0.9, z - 0.3, F.nabe); }
  if (L.schrauben !== false) for (let i = 0; i < 6; i++) { const w = ((i + 0.5) / 6) * Math.PI * 2, q = (L.nabe + L.scheibe) / 2 + 0.2; if (L.kranzSchrauben) scheibe(Math.cos(w) * q, Math.sin(w) * q, 0.9, z - 0.4, F.nabe, 6); else punkt(Math.cos(w) * q, Math.sin(w) * q, z - 0.4); }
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
// nach unten (Grad). Ergebnis: { gruppe (unsichtbar, an die Karosserie hängen), lenkrad (Mesh), hebel (Gruppe), tachoMaterial und
// tripMaterial (Leinwände setzt js/main.js), tachoGroesse [Breite, Höhe] (Meter), dreiecke, lenken(winkel), schalten(vor, seite) }
// Einträge je Auto: siehe js/config.js (innenraum).
export function baueInnenraum(daten, auge, neigung = 0) {
  const D = daten, I = CONFIG.innenraum, KI = D.uhren ? { ...I.kombi, ...D.uhren } : I.kombi; // (M12b: uhren = Aufteilung und Farben der Uhren dieses Autos)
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
  // (M12b: rundung = Radius der weichen Kante zum Fahrer hin, in Stufen heller)
  const Rd = A.rundung || 0, bogen = (w) => [A.y - Rd + Rd * Math.sin(w), A.hinten - Rd * Math.cos(w)];
  if (Rd) for (let i = 0; i < 4; i++) { const [ya, za] = bogen(i * Math.PI / 8), [yb, zb] = bogen((i + 1) * Math.PI / 8); S.viereck([-hb, ya, za], [hb, ya, za], [hb, yb, zb], [-hb, yb, zb], ton(F.armaturen, 1 + 0.12 * (i + 1)), auge); }
  S.viereck([-hb, A.y - A.tief, A.hinten - A.neigung - Rd], [hb, A.y - A.tief, A.hinten - A.neigung - Rd], [hb, A.y - Rd, A.hinten - Rd], [-hb, A.y - Rd, A.hinten - Rd], F.armaturen, auge);
  // 5. Kombi-Instrument (drei Uhren, Motorlampe): senkrecht zur Blickrichtung, damit ein Leinwand-Pixel bei 320x180 genau ein Bildpunkt
  //    ist. Rundherum das Gehäuse, oben die Hutze (ragt zum Fahrer vor)
  const T = D.kombi, mp = meterJePixel(T.abstand);
  // (M12b: tafel [x links, x rechts, unten] = Gehäuse breiter oder schmaler als die Leinwand)
  const lx = T.mitte - KI.breite / 2, ly = T.unten, y1 = ly + KI.hoehe, [x0, x1, y0] = T.tafel || [lx, lx + KI.breite, ly], r = T.rand, dT = T.abstand;
  const blende = (ax, ay, bx, by, f, d = dT) => S.viereck(im(ax, ay, d), im(bx, ay, d), im(bx, by, d), im(ax, by, d), f, auge);
  if (!T.bogen) { blende(x0 - r, y0 - 12, x0, y1 + r, F.kombi); blende(x1, y0 - 12, x1 + r, y1 + r, F.kombi); blende(x0, y1, x1, y1 + r, F.kombi); blende(x0, y0 - 12, x1, y0, F.kombi); }
  // Hutze: ragt zum Fahrer vor, vorne eine Lippe, die ein Stück vor der Tafel hinunterreicht (kein Spalt, wenn der Kopf sich hebt),
  // an den Enden abgeschrägt, die Oberseite läuft nach vorne (im Bild höher)
  const yo = y1 + r, e = T.ecke, dv = dT - T.hutze, hl = x0 - r - 1, hr = x1 + r + 1, li = T.lippe;
  if (T.bogen) {
    // M12b: gewölbte Hutze (90er): Bogen, der in der Mitte um T.bogen Pixel höher ist und an den Seiten hinunterläuft
    const n = 16, xm = (hl + hr) / 2, hw = (hr - hl) / 2, oben = (u) => yo - 14 + (14 + T.bogen) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), 0.5);
    for (let i = 0; i < n; i++) {
      const u0 = -1 + (2 * i) / n, u1 = -1 + (2 * (i + 1)) / n, xa = xm + u0 * hw, xb = xm + u1 * hw, ya = oben(u0), yb = oben(u1), h = 1.25 - 0.5 * Math.abs(u0 + u1) / 2;
S.viereck(im(xa, y0 - 12, dT + 0.001), im(xb, y0 - 12, dT + 0.001), im(xb, yb, dT + 0.001), im(xa, ya, dT + 0.001), F.kombi, auge); // (Tafel hinter der Leinwand)
      S.viereck(im(xa, ya - li, dv), im(xb, yb - li, dv), im(xb, yb, dv), im(xa, ya, dv), ton(F.hutzeSeite, h), auge);
      S.viereck(im(xa, ya, dv), im(xb, yb, dv), im(xb, yb + T.dicke, dT + 0.06), im(xa, ya + T.dicke, dT + 0.06), ton(F.hutze, h), auge);
    }
    for (const x of [hl, hr]) S.viereck(im(x - 0.8, y0 - 12, dv), im(x + 0.8, y0 - 12, dv), im(x + 0.8, yo - 14, dv), im(x - 0.8, yo - 14, dv), F.hutzeSeite, auge);
  } else {
    S.viereck(im(hl, yo - li, dv), im(hr, yo - li, dv), im(hr - e, yo, dv), im(hl + e, yo, dv), F.hutzeSeite, auge);
    S.viereck(im(hl + e, yo, dv), im(hr - e, yo, dv), im(hr - e - 2, yo + T.dicke, dT + 0.06), im(hl + e + 2, yo + T.dicke, dT + 0.06), F.hutze, auge);
  }
  // M12b: flache Vielecke im Bild: { punkte [[x, y], …], abstand, farbe } (Klebeband, Zierleisten, Sitzwange), Drehkörper { von, bis [x, y,
  // Abstand], form [[Anteil, Radius in Pixeln, Farbe], …] } (Handbremse, Balg, Gehäuse) und Kabel { punkte [[x, y, Abstand], …], radius, farbe }
  for (const t of D.flaechen || []) { const l = t.punkte.map(([x, y]) => im(x, y, t.abstand)); for (let i = 1; i + 1 < l.length; i++) S.viereck(l[0], l[i], l[i + 1], l[i + 1], fx(t.farbe), auge); }
  for (const t of D.formen || []) { const pk = meterJePixel((t.von[2] + t.bis[2]) / 2); drehkoerper(S, im(...t.von), im(...t.bis), t.form.map(([q, rr, f]) => [q, rr * pk, fx(f)]), auge, t.seiten || 10); }
  for (const t of D.kabel || []) { // (weich durch die Punkte: Catmull-Rom, vier Stücke je Abschnitt)
    const P = t.punkte, l = []; for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < 4; j++) { const u = j / 4, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; l.push(im(...[0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u)))); }
    l.push(im(...P[P.length - 1])); rohr(S, l, t.radius * meterJePixel(P[0][2]), fx(t.farbe), auge, 5);
  }
  // 6. weitere Kästen je Auto: { min, max, farbe, oben? } und Rohre: { punkte (Auto-Koordinaten), radius, farbe, beide (auch rechts, gespiegelt) }
  for (const t of D.teile || []) kasten(S, t.min, t.max, fx(t.farbe), auge, fx(t.oben || t.farbe));
  // (M12b: rohre mit profil [[Anteil, Radius in Metern, Farbe], …] zwischen zwei Punkten: Polster mit Bändern)
  for (const t of D.rohre || []) for (const sd of t.beide ? [1, -1] : [1]) if (t.profil) drehkoerper(S, ...t.punkte.map(([x, y, z]) => [x * sd, y, z]), t.profil.map(([q, rr, f]) => [q, rr, fx(f)]), auge, t.seiten || 8); else rohr(S, t.punkte.map(([x, y, z]) => [x * sd, y, z]), t.radius, fx(t.farbe || 'kaefig'), auge, t.seiten);
  // 7. Kante am Armaturenbrett (Naht/heller Streifen), Lüftungsschlitze an der Scheibe, ruhende Scheibenwischer davor
  const W = D.wischer, streifen = (p, q, dick, f, auge) => S.viereck([p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0], q[1] + dick, q[2]], [p[0], p[1] + dick, p[2]], f, auge);
  streifen([-hb, A.y - 0.012, A.hinten - 0.003], [hb, A.y - 0.012, A.hinten - 0.003], 0.006, F.naht);
  const wischerAb = S.pos.length; // (M13c: bei Regen bewegen sich die Wischer, dann verschwinden die ruhenden)
  if (W) for (const w of W) { streifen(w.von, w.bis, w.dicke, F.wischer); streifen(w.arm, mische(w.von, w.bis, 0.5), w.dicke, F.wischer); }
  const wischerBis = S.pos.length;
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
  // Innenspiegel: Halter vom Dach, Gehäuse mit runden Ecken, Glas (gemalt). bild = Mitte, groesse, abstand, halter = Punkt am Dach (Auto-Koordinaten)
  if (D.innenspiegel) {
    const M = D.innenspiegel, [mx, my] = M.bild, [b, h] = M.groesse, dd = M.abstand, R = h * 0.35, g = M.gehaeuse, l = [];
    for (const [cx, cy, w0] of [[b / 2 - R, h / 2 - R, 0], [-b / 2 + R, h / 2 - R, 90], [-b / 2 + R, -h / 2 + R, 180], [b / 2 - R, -h / 2 + R, 270]]) for (let i = 0; i <= 3; i++) { const w = ((w0 + i * 30) * Math.PI) / 180; l.push([cx + Math.cos(w) * (R + g), cy + Math.sin(w) * (R + g)]); }
    rohr(S, [M.halter, im(mx, my + h * 0.2, dd + 0.02)], 0.008, F.spiegelArm, auge, 6);
    for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length], m = im(mx, my, dd), a = im(mx + p[0], my + p[1], dd), c = im(mx + q[0], my + q[1], dd); S.viereck(m, a, c, m, p[1] + q[1] > h * 0.8 ? F.spiegelHell : F.spiegel, auge); }
    details.push({ art: 'rueckspiegel', rund: 0.35, bild: [mx - b / 2, my - h / 2, b, h], abstand: dd - 0.004 });
  }
  // Feuerlöscher: liegende Flasche mit Etikett, zwei Spannbänder, Ventil am Ende (Lage in Pixeln)
  if (D.loescher) {
    const M = D.loescher, a = im(...M.von, M.abstand), b = im(...M.bis, M.abstand), r = M.radius * meterJePixel(M.abstand), f = F.loescher, e = F.etikett, k = F.spannband;
    drehkoerper(S, a, b, [[0, r * 0.25, F.ventil], [0.09, r * 0.25, F.ventil], [0.09, r * 0.45, f], [0.13, r * 0.8, f], [0.18, r, f], [0.27, r * 1.06, k], [0.33, r, f], [0.42, r * 1.005, e], [0.62, r, f], [0.72, r * 1.06, k], [0.78, r, f], [1, r, f]], auge, 12);
    const v = im(M.von[0] - 1, M.von[1], M.abstand); drehkoerper(S, [v[0], v[1] - r * 0.5, v[2]], [v[0], v[1] + r * 0.75, v[2]], [[0, r * 0.18, F.ventil], [1, r * 0.18, F.ventil]], auge, 6);
  }
  // Tripmaster auf dem Armaturenbrett: Gehäuse mit Oberseite und linker Flanke, Fuss; die Anzeige ist eine eigene kleine Leinwand
  const tm = D.trip;
  if (tm) {
    const [x, y, b, h] = tm.bild, d0 = tm.abstand, d1 = d0 + 0.05, q = (l, f) => S.viereck(...l, f, auge);
    q([im(x, y, d0), im(x + b, y, d0), im(x + b, y + h, d0), im(x, y + h, d0)], F.trip);
    q([im(x, y + h, d0), im(x + b, y + h, d0), im((x + b) * d0 / d1, 90 + (y + h - 90) * d0 / d1, d1), im(x * d0 / d1, 90 + (y + h - 90) * d0 / d1, d1)], ton(F.trip, 1.4));
    q([im(x, y, d0), im(x, y + h, d0), im(x * d0 / d1, 90 + (y + h - 90) * d0 / d1, d1), im(x * d0 / d1, 90 + (y - 90) * d0 / d1, d1)], ton(F.trip, 0.6));
    q([im(x + b * 0.35, y - 6, d0 + 0.02), im(x + b * 0.65, y - 6, d0 + 0.02), im(x + b * 0.65, y, d0 + 0.02), im(x + b * 0.35, y, d0 + 0.02)], F.spiegelArm);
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
  // (M12b: felder = nur diese Stücke der Leinwand an ihrem Platz zeigen, [x, y, Breite, Höhe]; aufsatz = Stück der Leinwand an anderer Stelle:
  // { von: [x, y, Breite, Höhe], bild: [x, y] (links unten), abstand }; alles ein Zeichenaufruf)
  const tGeo = new THREE.PlaneGeometry(KI.breite * mp, KI.hoehe * mp);
  if (KI.felder || KI.aufsatz) {
    const tp = [], tu = [], B2 = KI.breite, H2 = KI.hoehe, dazu = (q, [x, y, b, h]) => { const uv = [[x, y + h], [x + b, y + h], [x + b, y], [x, y]].map(([a, c]) => [a / B2, 1 - c / H2]); for (const e of [0, 1, 2, 0, 2, 3]) { tp.push(...q[e]); tu.push(...uv[e]); } };
    for (const f of KI.felder || [[0, 0, B2, H2]]) { const [x, y, b, h] = f, X = (a) => (a - B2 / 2) * mp, Y = (c) => (H2 / 2 - c) * mp; dazu([[X(x), Y(y + h), 0], [X(x + b), Y(y + h), 0], [X(x + b), Y(y), 0], [X(x), Y(y), 0]], f); }
    if (KI.aufsatz) { // (Bildpunkte → Ebene der Tafel: dieselbe Ausrichtung, nur anderer Ort und Abstand)
      const { von, bild: [bx, by], abstand: da } = KI.aufsatz, n0 = (neigung * Math.PI) / 180, o = im((lx + lx + B2) / 2, (ly + y1) / 2, dT), lokal = (p) => { const d = [0, 1, 2].map((q) => p[q] - o[q]); return [-d[0], d[1] * Math.cos(n0) + d[2] * Math.sin(n0), d[1] * Math.sin(n0) - d[2] * Math.cos(n0)]; };
      dazu([[bx, by], [bx + von[2], by], [bx + von[2], by + von[3]], [bx, by + von[3]]].map(([x, y]) => lokal(im(x, y, da))), von);
    }
    tGeo.setIndex(null); tGeo.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); tGeo.deleteAttribute('normal'); tGeo.computeBoundingSphere();
  }
  const tacho = new THREE.Mesh(tGeo, tachoMaterial);
  tacho.name = 'innenraum-tacho';
  tacho.position.set(...im(lx + KI.breite / 2, (ly + y1) / 2, dT));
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
  // Tripmaster-Anzeige (Leinwand setzt js/main.js)
  const tripMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, map: null });
  if (tm) {
    const [tb, th] = [I.trip.breite, I.trip.hoehe], md = meterJePixel(tm.abstand - 0.003), trip = new THREE.Mesh(new THREE.PlaneGeometry(tb * md, th * md), tripMaterial);
    trip.name = 'innenraum-trip'; trip.position.set(...im(tm.bild[0] + tm.anzeige[0] + tb / 2, tm.bild[1] + tm.anzeige[1] + th / 2, tm.abstand - 0.003)); trip.quaternion.copy(tacho.quaternion); gruppe.add(trip);
  }
  // M14: Warnlampen oben auf dem Tripmaster (Leinwand aus js/schadenhud.js), nur sichtbar, wenn etwas kaputt ist
  let warn = null, rissNetz = null;
  if (tm) {
    const W = CONFIG.hud.schaden.warn, md = meterJePixel(tm.abstand - 0.004), mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, map: null }); warn = new THREE.Mesh(new THREE.PlaneGeometry(W.breite * md, W.hoehe * md), mat);
    warn.name = 'innenraum-warnlampen'; warn.position.set(...im(tm.bild[0] + tm.bild[2] / 2, tm.bild[1] + tm.bild[3] + W.hoehe / 2 + 1, tm.abstand - 0.004)); warn.quaternion.copy(tacho.quaternion); warn.visible = false; gruppe.add(warn);
  }
  // Schalthebel: Gruppe mit dem Drehpunkt unten (am Tunnel), darin Stange und Knauf (Lage in Pixeln)
  const hebel = new THREE.Group(), HS = sammler(), hd = D.hebel;
  if (hd) {
    const fuss = im(...hd.fuss), kopf = im(...hd.knauf), k = [0, 1, 2].map((i) => kopf[i] - fuss[i]), pk = meterJePixel(hd.knauf[2]), rel = [0, 1, 2].map((i) => auge[i] - fuss[i]), st = F.hebelStange, kn = F.knauf;
    drehkoerper(HS, [0, 0, 0], k, [[0, hd.stange * pk, st], [0.8, hd.stange * pk, st]], rel, 7);
    drehkoerper(HS, [0, 0, 0], k, hd.form.map(([t, r, f]) => [t, r * pk, f ? fx(f) : kn]), rel, 10);
    hebel.position.set(...fuss);
    const hm = new THREE.Mesh(HS.geometrie(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); hm.name = 'innenraum-hebel'; hebel.add(hm); gruppe.add(hebel);
  }
  // M12b: loses Teil (eigene Bewegung, ein Zeichenaufruf)
  const lose = D.lose ? baueLose(D.lose, meterJePixel(D.lose.ort[2])) : null;
  if (lose) { lose.mesh.position.set(...im(...D.lose.ort)); lose.mesh.quaternion.copy(tacho.quaternion); gruppe.add(lose.mesh); }
  const wischerRuhe = geo.attributes.position.array.slice(wischerAb, wischerBis), scheibe = baueScheibe(D); // M13c
  // Zuerst zeichnen (nach dem Himmel, vor der Landschaft): was der Innenraum verdeckt, muss die Grafik dann gar nicht erst malen
  gruppe.traverse((o) => { if (o.isMesh) o.renderOrder = -0.5; });
  gruppe.add(scheibe.mesh);
  const dreiecke = (geo.attributes.position.count + lenkrad.geometry.attributes.position.count + HS.pos.length / 3 + dp.length / 3) / 3 + (tm ? 4 : 2) + (lose ? lose.dreiecke : 0);
  return {
    // M13c: Regen oder Schneesturm: Tropfen auf der Scheibe, Wischer laufen (nass = false: alles wie gebaut)
    nass(an, ...rest) { const p = geo.attributes.position; if (an !== scheibe.mesh.visible) { if (an) p.array.fill(0, wischerAb, wischerBis); else p.array.set(wischerRuhe, wischerAb); p.needsUpdate = true; } scheibe.setze(an, ...rest); }, scheibe,
    warn, // M14
    // M14: Sprung in der Frontscheibe (an = zeigen): dünne Striche auf der Beifahrerseite unten, gebaut beim ersten Mal, ein Zeichenaufruf
    riss(an) {
      if (!an && !rissNetz) return; if (rissNetz) { rissNetz.visible = an; return; }
      const R = CONFIG.schaden.bild.riss, [y0, z0] = su, [y1, z1] = so, hoch = Math.hypot(y1 - y0, z1 - z0), p = [], punkt = (x, h) => [x, y0 + (y1 - y0) * h / hoch - 0.002, z0 + (z1 - z0) * h / hoch - 0.004], zahl = (n) => { const s = Math.sin(n * 127.1 + 3.3) * 43758.5453; return s - Math.floor(s); };
      const strich = (a, b, c, d) => { const l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l * R.breit / 2, ny = (c - a) / l * R.breit / 2, q = [punkt(a + nx, b + ny), punkt(c + nx, d + ny), punkt(c - nx, d - ny), punkt(a - nx, b - ny)]; for (const i of [0, 1, 2, 0, 2, 3]) p.push(...q[i]); };
      for (let i = 0; i < 9; i++) { let w = (i + 0.7 * zahl(i)) / 9 * Math.PI * 2, x = R.ort[0], h = R.ort[1]; for (let t = 0; t < 4; t++) { const l = R.lang / 4 * (0.6 + 0.8 * zahl(i * 5 + t)), u = x + Math.cos(w) * l, v = Math.max(0.01, h + Math.sin(w) * l * 0.8); strich(x, h, u, v); if (t === 1 && i % 2) strich(x, h, x + Math.cos(w + 0.8) * l * 0.7, Math.max(0.01, h + Math.sin(w + 0.8) * l * 0.7)); x = u; h = v; w += (zahl(i * 11 + t) - 0.5) * 0.9; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rissNetz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: R.farbe, fog: false, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); rissNetz.name = 'innenraum-riss'; rissNetz.renderOrder = 4; rissNetz.frustumCulled = false; gruppe.add(rissNetz);
    },
    gruppe, lenkrad, hebel, lose, tachoMaterial, tripMaterial, tacho, dreiecke, details: detailMesh, detailBild: bild,
    dispose() { dTex.dispose(); }, // (Geometrien und Materialien räumt js/car.js auf)
    tachoGroesse: [KI.breite * mp, KI.hoehe * mp], kombi: KI, // (M12b: Uhren dieses Autos, js/main.js cockpitTacho)
    hoehe(y) { gruppe.position.y = y; }, // (Höhe der Gruppe in der Karosserie, setzt js/car.js)
    // Lenkrad drehen (Winkel in Bogenmass, + = nach links wie die Räder): direkt als Quaternion, ohne Garbage
    lenken(w) {
      const q = lenkrad.quaternion, e = lenkrad.rotation;
      const s = Math.sin(-w / 2), c = Math.cos(-w / 2);
      q._x = 0; q._y = 0; q._z = s; q._w = c; e._z = -w;
    },
    // Schalthebel kippen (Bogenmass; vor + = nach vorne, seite + = nach rechts, zum Beifahrer): direkt als Quaternion, ohne Garbage
    schalten(vor, seite) {
      const sx = Math.sin(vor / 2), cx = Math.cos(vor / 2), sz = Math.sin(seite / 2), cz = Math.cos(seite / 2), q = hebel.quaternion, e = hebel.rotation;
      q._x = sx * cz; q._y = -sx * sz; q._z = cx * sz; q._w = cx * cz; e._x = vor; e._z = seite;
    },
  };
}
