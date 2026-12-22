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

// Lenkrad in seiner eigenen Ebene (x nach rechts, y hoch, aus Sicht des Fahrers; er schaut von −z): Kranz rund oder eckig, Speichen, Nabe,
// Markierung oben. Ergebnis: Sammler (Ursprung = Mitte des Lenkrads)
function lenkradForm(L, F) {
  const S = sammler(), n = L.segmente || 24, r = L.radius, d = L.dicke, ri = r - d;
  // Umriss: Kreis oder Rechteck mit runden Ecken (eckig 0 … 1: wie stark), je Winkel der Abstand zur Mitte
  const umriss = (w, rr) => {
    if (!L.eckig) return [Math.cos(w) * rr, Math.sin(w) * rr];
    const c = Math.cos(w), s = Math.sin(w), p = 2 + 8 * L.eckig; // Superellipse
    const k = rr / Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), 1 / p);
    return [c * k * (L.breiter || 1), s * k];
  };
  const tiefe = -d * 0.5; // Kranz etwas nach hinten (zum Fahrer) gewölbt
  for (let i = 0; i < n; i++) {
    const w0 = (i / n) * Math.PI * 2, w1 = ((i + 1) / n) * Math.PI * 2;
    const [ax, ay] = umriss(w0, r), [bx, by] = umriss(w1, r), [cx, cy] = umriss(w1, ri), [ex, ey] = umriss(w0, ri);
    // Markierung oben (12 Uhr): farbiges Stück, damit man das Drehen sieht
    const oben = L.markierung && Math.abs(Math.atan2(Math.sin((w0 + w1) / 2 - Math.PI / 2), Math.cos((w0 + w1) / 2 - Math.PI / 2))) < Math.PI / n * 1.01;
    const f = oben ? F.markierung : F.kranz;
    S.viereck([ex, ey, tiefe], [cx, cy, tiefe], [bx, by, tiefe], [ax, ay, tiefe], f);
    // Aussenkante (Dicke nach vorne)
    S.viereck([ax, ay, tiefe], [bx, by, tiefe], [bx, by, tiefe + d], [ax, ay, tiefe + d], F.kranzKante);
  }
  // Speichen: von der Nabe zum Kranz (Winkel in Grad, 0 = rechts, 90 = oben aus Sicht des Fahrers)
  const nabe = L.nabe;
  for (const g of L.speichen) {
    const w = (g * Math.PI) / 180, c = Math.cos(w), s = Math.sin(w), b = L.speicheBreite / 2;
    const [ex, ey] = umriss(w, ri + d * 0.3);
    const ax = c * nabe * 0.8, ay = s * nabe * 0.8;
    S.viereck([ax + s * b, ay - c * b, tiefe * 0.6], [ex + s * b, ey - c * b, tiefe], [ex - s * b, ey + c * b, tiefe], [ax - s * b, ay + c * b, tiefe * 0.6], F.speiche);
  }
  // Nabe: Achteck (ohne Zeichen), dazu ein kleiner Punkt in der Mitte
  const m = 8;
  for (let i = 0; i < m; i++) {
    const w0 = (i / m) * Math.PI * 2 + Math.PI / m, w1 = ((i + 1) / m) * Math.PI * 2 + Math.PI / m;
    S.viereck([0, 0, tiefe * 0.4], [Math.cos(w0) * nabe, Math.sin(w0) * nabe, tiefe * 0.4], [Math.cos(w1) * nabe, Math.sin(w1) * nabe, tiefe * 0.4], [0, 0, tiefe * 0.4], F.nabe);
  }
  const p = nabe * 0.35;
  S.viereck([-p, -p, tiefe * 0.45], [p, -p, tiefe * 0.45], [p, p, tiefe * 0.45], [-p, p, tiefe * 0.45], F.nabePunkt);
  // (gerechnet mit x nach rechts aus Sicht des Fahrers; im Auto ist +x links: spiegeln, das Material ist zweiseitig)
  for (let i = 0; i < S.pos.length; i += 3) S.pos[i] = -S.pos[i];
  return S;
}

// Innenraum bauen. daten = CONFIG.innenraum.autos[id], auge = [x, y, z] (Kamerapunkt im Cockpit, Auto-Koordinaten).
// Ergebnis: { gruppe (unsichtbar, an die Karosserie hängen), lenkrad (Gruppe, dreht um die Lenksäule), tachoMaterial,
// tachoGroesse [Breite, Höhe] (Meter), dreiecke, lenken(winkel) }
// Ein Eintrag je Auto (CONFIG.innenraum.autos): scheibe, dach, dachkante, saeule, saeuleTiefe, bruestung, armaturen, tacho,
// lenkrad, farben, teile (weitere Kästen). Siehe die Einträge für Audan Quarto und Lanza 073 in js/config.js.
export function baueInnenraum(daten, auge) {
  const D = daten, I = CONFIG.innenraum;
  const farbe = (n) => new THREE.Color((D.farben && D.farben[n]) || I.farben[n] || (n && n[0] === '#' ? n : '#ff00ff'));
  const F = {};
  for (const n of Object.keys({ ...I.farben, ...D.farben })) F[n] = farbe(n);
  const fx = (n) => F[n] || (F[n] = farbe(n)); // (Name aus den Farben oder direkt '#rrggbb')
  const S = sammler();
  const sc = D.scheibe, su = sc.unten, so = sc.oben; // je [y, z, halbe Breite]
  const ecke = (p, seite) => [seite * p[2], p[0], p[1]];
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
  // 3. Türbrüstung links und rechts (Oberkante und Innenseite)
  const B = D.bruestung;
  for (const sd of [1, -1]) {
    const xa = sd * B.halbBreite, xi = sd * (B.halbBreite - B.breite);
    S.viereck([xa, B.y, B.von], [xi, B.y, B.von], [xi, B.y, B.bis], [xa, B.y, B.bis], F.bruestung, auge);
    S.viereck([xi, B.y, B.von], [xi, B.y - B.tief, B.von], [xi, B.y - B.tief, B.bis], [xi, B.y, B.bis], F.bruestungInnen, auge);
  }
  // 3b. Verkleidung knapp über der Brüstungshöhe: deckt die Oberseite der Aussenkarosserie ab, die sonst im Innenraum als heller
  //     Boden zu sehen wäre (sie liegt auf Gurtlinienhöhe unter der Kabine)
  const V = D.verkleidung;
  if (V) S.viereck([V.halbBreite, V.y, D.armaturen.hinten], [-V.halbBreite, V.y, D.armaturen.hinten], [-V.halbBreite, V.y, V.bis], [V.halbBreite, V.y, V.bis], F.verkleidung, auge);
  // 4. Armaturenbrett: Oberseite von der Hinterkante (y) bis zur Scheibe (yVorne), Vorderseite zum Fahrer nach unten
  const A = D.armaturen, hb = A.halbBreite;
  S.viereck([-hb, A.y, A.hinten], [hb, A.y, A.hinten], [hb, A.yVorne, su[1]], [-hb, A.yVorne, su[1]], F.armaturenOben, auge);
  S.viereck([-hb, A.y - A.tief, A.hinten - A.neigung], [hb, A.y - A.tief, A.hinten - A.neigung], [hb, A.y, A.hinten], [-hb, A.y, A.hinten], F.armaturen, auge);
  // 5. Tacho-Hutze: Blende über den Instrumenten (ragt zum Fahrer vor; die Lenksäule liegt unter dem Bild)
  const T = D.tacho, tm = T.mitte;
  const hx = T.breite / 2 + T.rand, oben = tm[1] + T.hoehe / 2;
  kasten(S, [tm[0] - hx, oben, tm[2] - T.tiefe], [tm[0] + hx, oben + T.hutze, tm[2] + 0.01], F.armaturen, auge, F.armaturenOben);
  // Gehäuse hinter der Tacho-Fläche, wo sie über das Armaturenbrett hinausragt (Seiten und Oberseite)
  if (oben > A.y) kasten(S, [tm[0] - hx, A.y - 0.01, tm[2] + 0.004], [tm[0] + hx, oben, tm[2] + 0.06], F.armaturen, auge, F.armaturenOben);
  const L = D.lenkrad, lm = L.mitte;
  // 6. weitere Kästen je Auto (Mittelkonsole, Schalter, Handschuhfach …): { min, max, farbe, oben? }
  for (const t of D.teile || []) kasten(S, t.min, t.max, fx(t.farbe), auge, fx(t.oben || t.farbe));
  const geo = S.geometrie();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const gruppe = new THREE.Group();
  gruppe.name = 'innenraum';
  gruppe.visible = false;
  const fest = new THREE.Mesh(geo, mat);
  fest.name = 'innenraum-fest';
  gruppe.add(fest);
  // Tacho-Fläche: schaut zum Auge, Textur setzt js/main.js (eine Leinwand für das gefahrene Auto)
  const tachoMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, map: null });
  const tacho = new THREE.Mesh(new THREE.PlaneGeometry(T.breite, T.hoehe), tachoMaterial);
  tacho.name = 'innenraum-tacho';
  tacho.position.set(tm[0], tm[1], tm[2]);
  tacho.lookAt(auge[0], auge[1], auge[2]);
  gruppe.add(tacho);
  // Lenkrad: Gruppe an der Lenksäule (um die Achse zum Fahrer gekippt), darin das drehende Rad
  const achse = new THREE.Group();
  achse.position.set(lm[0], lm[1], lm[2]);
  achse.rotation.set(-(L.neigung * Math.PI) / 180, 0, 0); // (oben zum Fahrer gekippt; lokales −z zeigt zu ihm)
  const lenkrad = new THREE.Mesh(lenkradForm(L, F).geometrie(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  lenkrad.name = 'innenraum-lenkrad';
  achse.add(lenkrad);
  gruppe.add(achse);
  const dreiecke = (geo.attributes.position.count + lenkrad.geometry.attributes.position.count) / 3 + 2;
  return {
    gruppe, lenkrad, tachoMaterial, tacho, dreiecke,
    tachoGroesse: [T.breite, T.hoehe],
    // Lenkrad drehen (Winkel in Bogenmass, + = nach links wie die Räder): direkt als Quaternion, ohne Garbage
    lenken(w) {
      const q = lenkrad.quaternion, e = lenkrad.rotation;
      const s = Math.sin(-w / 2), c = Math.cos(-w / 2);
      q._x = 0; q._y = 0; q._z = s; q._w = c; e._z = -w;
    },
  };
}
