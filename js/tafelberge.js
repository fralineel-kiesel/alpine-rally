// Tafelberge, Felsrippen und Felsnadeln in der Landschaft (M16a, Streckendatei "tafelberge", Sierra Seca): grosse Wegmarken neben der
// Strecke, zwischen dem Gelände und den Bergen am Horizont. Unten ein Schutthang im Ton des Bodens, darüber senkrechte Felsbänder in
// wechselnden Rottönen, oben ein flaches, ausgebleichtes Dach. Ein Netz, ein Zeichenaufruf. Keine Kollision: Sie stehen weiter weg, als
// das Auto kommt (config.js grenze.maxAbstand = 45 m). Ohne das Feld (alle anderen Strecken) passiert hier nichts.
// Eintrag: { s, seite: -1 links / +1 rechts, lat (Meter bis zur Mitte), r (halbe Breite), hoehe, lang? (so viel mal länger als breit),
//   vor? (Meter geradeaus weiter, für Berge hinter dem Ziel), drehung? (Grad), art: 'tafel' | 'rippe' (lang, gezackt) | 'nadel' (schmal, hoch), seed? }. Farben: config.js tafelberge.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { zufall } from './util.js';

const LISTE = (STRECKE && STRECKE.tafelberge) || [];
// Stufen je Art: [Höhe 0..1, Breite, Farbe (0 = Schutt, 1 bis 4 = Felsband)]
const STUFEN = {
  tafel: [[0, 1.75, 0], [0.18, 1.35, 0], [0.44, 1.08, 0], [0.47, 1.0, 1], [0.62, 0.97, 2], [0.64, 0.93, 3], [0.8, 0.91, 1], [0.82, 0.87, 4], [1, 0.84, 2]],
  rippe: [[0, 1.9, 0], [0.25, 1.3, 0], [0.45, 0.85, 0], [0.62, 0.62, 1], [0.8, 0.45, 3], [1, 0.2, 2]],
  nadel: [[0, 2.6, 0], [0.14, 1.7, 0], [0.3, 1.1, 0], [0.34, 0.9, 1], [0.55, 0.78, 3], [0.6, 0.95, 2], [0.8, 0.82, 4], [0.84, 0.98, 1], [1, 0.75, 2]],
};
export function baueTafelberge(szene, strecke, welt) {
  if (!LISTE.length) return { an: false, orte: [], mesh: null };
  const C = CONFIG.tafelberge, pos = [], col = [], orte = [], toene = [CONFIG.farben.gras, ...C.farben].map((c) => new THREE.Color(c)), dach = new THREE.Color(C.dach), c = new THREE.Color();
  const dreieck = (p, q, r, f) => { pos.push(...p, ...q, ...r); for (let i = 0; i < 3; i++) col.push(f.r, f.g, f.b); };
  LISTE.forEach((e, nr) => {
    const rnd = zufall(e.seed ?? 5000 + nr * 37), p = strecke.punktBei(e.s), x = p.x - p.tz * e.seite * e.lat + p.tx * (e.vor || 0), z = p.z + p.tx * e.seite * e.lat + p.tz * (e.vor || 0), S = STUFEN[e.art || 'tafel'], lang = e.lang ?? (e.art === 'rippe' ? 3.2 : e.art === 'nadel' ? 1 : 1.35);
    const n = Math.max(9, Math.min(26, Math.round(9 + e.r * lang * 0.09))), w = (e.drehung ?? rnd() * 180) * Math.PI / 180, cw = Math.cos(w), sw = Math.sin(w), rr = Array.from({ length: n }, () => 0.8 + rnd() * 0.36);
    let fuss = Infinity; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; fuss = Math.min(fuss, welt.gelaendeHoehe(x + Math.cos(a) * e.r * lang * 1.3, z + Math.sin(a) * e.r * 1.3)); }
    fuss = Math.min(fuss, welt.gelaendeHoehe(x, z)) - 3;
    const zacken = e.art === 'rippe' ? Array.from({ length: n }, () => 0.62 + rnd() * 0.5) : e.art === 'nadel' ? null : Array.from({ length: n }, () => 0.96 + rnd() * 0.05);
    const ringe = S.map(([h, f]) => rr.map((q, k) => { const a = k / n * Math.PI * 2, u = Math.cos(a) * e.r * lang * f * q, v = Math.sin(a) * e.r * f * q, y = fuss + e.hoehe * h * (zacken && h > 0.5 ? 1 + (zacken[k] - 1) * (h - 0.5) * 2 : 1); return [x + u * cw - v * sw, y, z + u * sw + v * cw]; }));
    for (let j = 0; j + 1 < S.length; j++) for (let k = 0; k < n; k++) {
      const a = ringe[j][k], b = ringe[j][(k + 1) % n], d = ringe[j + 1][(k + 1) % n], g = ringe[j + 1][k], schutt = S[j + 1][2] === 0;
      for (const t of [[a, g, b], [b, g, d]]) { c.copy(toene[S[j + 1][2]]).multiplyScalar(0.9 + rnd() * 0.2); if (schutt) c.lerp(toene[1], S[j + 1][0] * 1.1); dreieck(...t, c); }
    }
    const top = ringe[S.length - 1], my = top.reduce((s, q) => s + q[1], 0) / n + e.hoehe * 0.01, m = [x, my, z];
    for (let k = 0; k < n; k++) { c.copy(e.art === 'rippe' ? toene[2] : dach).multiplyScalar(0.94 + rnd() * 0.12); dreieck(top[k], m, top[(k + 1) % n], c); }
    orte.push({ s: e.s, x, z, hoehe: e.hoehe, r: e.r });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'tafelberge'; szene.add(mesh); welt.gelaendeMaterialien.push(mat); // (je Tageszeit getönt wie das Gelände)
  return { an: true, orte, mesh, dreiecke: pos.length / 9 };
}
