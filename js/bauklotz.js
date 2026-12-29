// Baukasten für feste Bauten aus farbigen Flächen (M16b: Schluchtbrücke, Felstunnel, Torbogen, Dorf, Kulisse). Alles, was zusammen gehört, wird
// ein einziges Netz mit Punktfarben (ein Zeichenaufruf). Der vierte Farbwert trägt die Rückstrahl-Marke (js/reflektoren.js): 0 = keine,
// 1 = blitzt im Scheinwerfer auf, 2 = leuchtet selbst (nachts nicht abgedunkelt).
import * as THREE from 'three';
import { MARKE } from './reflektoren.js';

export function baueKloetze() {
  const pos = [], col = [], c = new THREE.Color();
  const farben = new Map(), farbe = (f) => { if (f.isColor) return f; let x = farben.get(f); if (!x) farben.set(f, x = new THREE.Color(f)); return x; };
  const K = {
    get dreiecke() { return pos.length / 9; },
    // Dreieck und Viereck (Welt-Punkte [x, y, z]); hell = Helligkeit der Fläche, k = Marke
    dreieck(a, b, d, f, hell = 1, k = 0) { c.copy(farbe(f)).multiplyScalar(hell); for (const p of [a, b, d]) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b, 1 + MARKE * k); } },
    viereck(a, b, d, e, f, hell = 1, k = 0) { K.dreieck(a, b, d, f, hell, k); K.dreieck(a, d, e, f, hell, k); },
    // Quader in einem Rahmen P(quer, hoch, längs) -> Welt: q0..q1, h0..h1, l0..l1; oben = eigene Farbe der Oberseite
    quader(P, q0, q1, h0, h1, l0, l1, f, { oben = f, hell = 1, k = 0, unten = false } = {}) {
      const e = (q, h, l) => P(q, h, l);
      K.viereck(e(q0, h0, l0), e(q1, h0, l0), e(q1, h1, l0), e(q0, h1, l0), f, hell, k); K.viereck(e(q1, h0, l1), e(q0, h0, l1), e(q0, h1, l1), e(q1, h1, l1), f, hell, k);
      K.viereck(e(q0, h0, l1), e(q0, h0, l0), e(q0, h1, l0), e(q0, h1, l1), f, hell * 0.93, k); K.viereck(e(q1, h0, l0), e(q1, h0, l1), e(q1, h1, l1), e(q1, h1, l0), f, hell * 0.93, k);
      K.viereck(e(q0, h1, l0), e(q1, h1, l0), e(q1, h1, l1), e(q0, h1, l1), oben, hell, k); if (unten) K.viereck(e(q0, h0, l1), e(q1, h0, l1), e(q1, h0, l0), e(q0, h0, l0), f, hell * 0.8, k);
    },
    // Netz daraus (alle Flächen von beiden Seiten sichtbar)
    // uv = Meter je Bild: Texturlage dazu (flache Flächen von oben, steile von der Seite, wie beim Gelände)
    mesh(name, material = null, uv = 0) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals(); g.computeBoundingSphere();
      if (uv) { const u = new Float32Array(pos.length / 3 * 2), n = g.attributes.normal; for (let i = 0; i < u.length / 2; i++) { const steil = Math.abs(n.getY(i)) < 0.6; u[i * 2] = (steil ? pos[i * 3] + pos[i * 3 + 2] : pos[i * 3]) / uv; u[i * 2 + 1] = pos[i * 3 + (steil ? 1 : 2)] / uv; } g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); }
      const m = new THREE.Mesh(g, material || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = name; return m;
    },
  };
  return K;
}
// Rahmen an einem Punkt: quer + = rechts der Fahrtrichtung (tx, tz), hoch über y, längs + = in Fahrtrichtung; dreh (Grad) dreht ihn im Uhrzeigersinn
export function rahmen(x, y, z, tx, tz, dreh = 0) {
  const w = dreh * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), ax = tx * c - tz * s, az = tz * c + tx * s;
  return (q, h, l) => [x - az * q + ax * l, y + h, z + ax * q + az * l];
}
