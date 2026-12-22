// Messungen für die Kameras (M11d), läuft im Browser (import aus den Tests). Nur Rechnung, ändert nichts am Spiel.
// Gelände: welt.gelaendeHoehe (gezeichnete Fläche) und welt.bodenBei (Strasse, Bankett); Felswand: welt.felsHoehe.
// Bäume (Tannen/Laub) als Zylinder: Stamm bis Höhe h, Krone mit halber Bildbreite als Radius (grob, eher zu gross).

const v = { x: 0, y: 0, z: 0 };
// Höhe der sichtbaren Oberfläche bei x/z (Gelände, Strasse, Fels: das Höchste)
export function flaeche(A, x, z) {
  const W = A.welt;
  let h = W.bodenBei(x, z).h;
  const g = W.gelaendeHoehe ? W.gelaendeHoehe(x, z) : h;
  if (g > h) h = g;
  const f = W.felsHoehe ? W.felsHoehe(x, z) : -Infinity;
  return f > h ? f : h;
}
// Sichtlinie von a nach b frei? (Gelände/Fels; die letzten rest Meter vor b zählen nicht, dort liegt der Punkt selbst)
export function sichtFrei(A, ax, ay, az, bx, by, bz, { schritte = 60, luft = 0.05, rest = 1.5 } = {}) {
  const l = Math.hypot(bx - ax, by - ay, bz - az);
  const bis = Math.max(0, 1 - rest / Math.max(l, 1e-6));
  for (let k = 1; k < schritte; k++) {
    const u = (k / schritte) * bis;
    const x = ax + (bx - ax) * u, y = ay + (by - ay) * u, z = az + (bz - az) * u;
    if (flaeche(A, x, z) > y + luft) return false;
  }
  return true;
}
// Punkt im Bild? (NDC innerhalb −1..1, vor der Kamera)
export function imBild(A, x, y, z, rand = 1) {
  A.kamera.updateMatrixWorld(); // (ohne Rendern sind die Matrizen sonst vom letzten Bild)
  const p = new A.THREE.Vector3(x, y, z).project(A.kamera);
  return p.z < 1 && p.z > -1 && Math.abs(p.x) <= rand && Math.abs(p.y) <= rand ? p : null;
}
// Sichtbare Strecke voraus: Strassenmitte (0.3 m über der Strasse) alle 2 m ab dem Auto. Ergebnis: weitester sichtbarer
// Punkt (Meter voraus), zusammenhängend sichtbar ab 10 m (Meter, bis zur ersten Lücke länger als 6 m) und summe = sichtbare
// Meter Strasse bis maxD (zählt auch Stücke hinter einer Kurve oder Kuppe)
export function sichtVoraus(A, maxD = 600) {
  const S = A.strecke, k = A.kamera.position, s0 = A.rennen.letztesS;
  let weitest = 0, zus = 0, luecke = 0, offen = true, summe = 0, folge = 0, weitest6 = 0;
  for (let d = 2; d <= maxD; d += 2) {
    const s = s0 + d;
    if (s > S.laenge - 1) break;
    const i = Math.round(s), x = S.px[i], z = S.pz[i], y = S.py[i] + 0.3;
    const sicht = imBild(A, x, y, z) && sichtFrei(A, k.x, k.y, k.z, x, y, z);
    if (sicht) { weitest = d; summe += 2; luecke = 0; if (offen) zus = d; } else if (d > 10) { luecke += 2; if (luecke > 6) offen = false; }
    // (M12a) weitest6: weitester Punkt eines sichtbaren Stücks von mindestens 6 m (3 Punkte in Folge; ein einzelner Punkt,
    // der über eine Kuppe lugt, zählt dort nicht)
    folge = sicht ? folge + 1 : 0;
    if (folge >= 3) weitest6 = d;
  }
  return { weitest, zus, summe, weitest6 };
}
// Anteil des Bildes ohne Gelände (Himmel und Bergkranz): Strahlen durch ein Raster von 32 x 18 Bildpunkten, bis 2500 m
export function horizontAnteil(A, { spalten = 32, zeilen = 18, weit = 2500 } = {}) {
  const T = A.THREE, k = A.kamera, o = k.position, r = new T.Vector3();
  k.updateMatrixWorld();
  let frei = 0;
  for (let j = 0; j < zeilen; j++) for (let i = 0; i < spalten; i++) {
    r.set(((i + 0.5) / spalten) * 2 - 1, 1 - ((j + 0.5) / zeilen) * 2, 0.5).unproject(k).sub(o).normalize();
    let getroffen = false;
    for (let t = 2; t < weit; t *= 1.06) {
      const x = o.x + r.x * t, y = o.y + r.y * t, z = o.z + r.z * t;
      if (A.welt.gelaendeHoeheGrob ? (t > 400 ? A.welt.gelaendeHoeheGrob(x, z) : flaeche(A, x, z)) > y : flaeche(A, x, z) > y) { getroffen = true; break; }
    }
    if (!getroffen) frei++;
  }
  return frei / (spalten * zeilen);
}
// Auto verdeckt? Drei Punkte (Dach Mitte, Nase, Heck) – verdeckt, wenn alle drei hinter Gelände/Fels liegen
export function autoVerdeckt(A) {
  const P = A.physik, o = A.autoModell.objekt.position, k = A.kamera.position;
  const fx = Math.sin(P.richtung), fz = Math.cos(P.richtung);
  const punkte = [[0, 1.2, 0], [1.8, 0.7, 0], [-1.8, 0.7, 0]];
  let zu = 0;
  for (const [vor, h] of punkte) if (!sichtFrei(A, k.x, k.y, k.z, o.x + fx * vor, o.y + h, o.z + fz * vor, { rest: 0.3 })) zu++;
  return zu === punkte.length;
}
// Kamera im Gelände/Fels/Objekt? Ergebnis: Text (was) oder null. Objekte: Bäume (Krone), Hindernis-Kreise bis 6 m Höhe
// (Häuser, Stationen, Masten, Netze, Schilder; Masten bis 30 m), Kamera näher als 0.3 m am Boden zählt als „im Gelände“
export function kameraImObjekt(A, baeume = null) {
  const k = A.kamera.position;
  if (k.y < flaeche(A, k.x, k.z) + 0.3) return 'gelaende';
  for (const b of baeume || []) {
    const dx = k.x - b.x, dz = k.z - b.z;
    if (dx * dx + dz * dz < b.r * b.r && k.y < b.y + b.h && k.y > b.y) {
      // (Auto selbst unter/neben diesem Baum: Abflug in den Wald, die Kamera muss über die Krone)
      return Math.hypot(A.physik.x - b.x, A.physik.z - b.z) < b.r + 3 ? 'baumAutoDrunter' : 'baum';
    }
  }
  const H = A.__kameraHindernisse || [];
  for (const h of H) {
    const dx = k.x - h.x, dz = k.z - h.z;
    if (dx * dx + dz * dz < (h.r + 0.2) * (h.r + 0.2) && k.y < h.y + h.h) return h.was;
  }
  return null;
}
// Bäume für kameraImObjekt (einmal je Seite): Krone = halbe Bildbreite (b) * 0.8, Höhe h, Fuss y
export function baumListe(A) {
  const out = [];
  for (const l of [A.pflanzen.tannen, A.pflanzen.laubbaeume]) for (const t of l || []) {
    const b = t.b || t.breite || 4, h = t.h || t.hoehe || 10;
    out.push({ x: t.x, z: t.z, r: b * 0.4, h, y: t.y ?? A.welt.gelaendeHoehe(t.x, t.z) });
  }
  return out;
}
// Hindernis-Kreise mit grober Höhe (für kameraImObjekt)
export function hindernisListe(A, liste) {
  // Höhe grob je Art: Masten 30 m, Häuser/Stationen (leben) 8 m, Ränder (Planken, Zäune, Netze, Wände) 3.5 m, sonst 4 m
  const hoehe = (h) => (h.art === 'holz' && h.r < 1 ? 30 : h.leben ? 8 : h.rand ? 3.5 : 4);
  A.__kameraHindernisse = liste.map((h) => ({ x: h.x, z: h.z, r: h.r, y: A.welt.bodenBei(h.x, h.z).h, h: hoehe(h), was: h.ton || h.rand || h.art || 'objekt' }));
  return A.__kameraHindernisse.length;
}
export { v };
