// Reflektoren (M13b): Schilder, Pfeiltafeln, Absperrbänder, Banner, Schneestangen und Leitpfosten blitzen im Scheinwerfer auf, weiter
// als der Boden zu sehen ist. Ohne zusätzlichen Zeichenaufruf und am Tag unsichtbar: Jeder Eckpunkt trägt im vierten Farbwert (Deckkraft)
// 1 oder ein Tausendstel mehr. Undurchsichtige Materialien zeigen die Deckkraft nie, der gemeinsame Scheinwerfer (js/scheinwerfer.js)
// liest daran ab, wie stark die Fläche zurückstrahlt. Welche Kacheln blitzen, steht in CONFIG.reflektoren.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export const MARKE = 0.002; // Deckkraft 1 + MARKE = volle Rückstrahlung (dieselbe Zahl im Shader)
export const leuchtetSelbst = (material) => { material.opacity = 1 + MARKE * 2; return material; }; // M13c: Lampen, helle Fenster: die Nacht macht sie nicht dunkler

// staerke(i, attribute): 0..1 je Eckpunkt. Gibt es noch keine Punktfarben, kommen weisse dazu
const orte = []; // [x, z] aller Reflektoren (js/nachtwelt.js stellt Pfosten nur dorthin, wo noch nichts blitzt)
function markiere(mesh, staerke) {
  const g = mesh.geometry, alt = g.attributes.color, n = g.attributes.position.count, neu = new Float32Array(n * 4); let anzahl = 0;
  for (let i = 0; i < n; i++) {
    const k = staerke(i, g.attributes);
    neu[i * 4] = alt ? alt.getX(i) : 1; neu[i * 4 + 1] = alt ? alt.getY(i) : 1; neu[i * 4 + 2] = alt ? alt.getZ(i) : 1; neu[i * 4 + 3] = 1 + MARKE * k;
    if (k > 0.5) { if (anzahl % 4 === 0) orte.push([g.attributes.position.getX(i), g.attributes.position.getZ(i)]); anzahl++; } // (diese Meshes stehen in Weltkoordinaten)
  }
  g.setAttribute('color', new THREE.BufferAttribute(neu, 4)); mesh.material.vertexColors = true; mesh.material.needsUpdate = true;
  return anzahl;
}
// Kacheln eines Atlas: Name (oder Anfang mit *) -> Stärke
function nachKachel(atlas, wahl, namen) {
  const F = []; for (const n of namen) for (const [w, k] of Object.entries(wahl)) if (w.endsWith('*') ? n.startsWith(w.slice(0, -1)) : n === w) { const t = atlas.kachel(n); F.push([t.u0 - 1e-5, t.u1 + 1e-5, t.v0 - 1e-5, t.v1 + 1e-5, k]); }
  return (i, a) => { const u = a.uv.getX(i), v = a.uv.getY(i); for (const f of F) if (u >= f[0] && u <= f[1] && v >= f[2] && v <= f[3]) return f[4]; return 0; };
}
const ganz = (material, k = 1) => { material.opacity = 1 + MARKE * k; }; // (ganzes Material: über die Deckkraft des Materials)

export function baueReflektoren(teile) {
  const K = CONFIG.reflektoren; let n = 0;
  if (!K.an) return { anzahl: 0, orte };
  for (const { meshes, atlas, namen, wahl } of teile.atlanten) { if (!atlas) continue; const f = nachKachel(atlas, K[wahl], namen); for (const m of meshes) if (m.material.isMeshLambertMaterial) n += markiere(m, f); }
  for (const o of teile.ganz) if (o) { ganz(o.material, 1); o.updateWorldMatrix(true, false); const p = o.geometry.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i += 4) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); orte.push([v.x, v.z]); } }
  for (const m of teile.schwach) if (m) ganz(m, K.netz);
  // Schneestangen stecken im Netz des Schneewalls: an ihren Farben zu erkennen
  if (teile.schneewall && teile.schneewall.mesh) {
    const f = teile.schneewall.farben.map((h) => new THREE.Color(h));
    n += markiere(teile.schneewall.mesh, (i, a) => (f.some((c) => Math.abs(c.r - a.color.getX(i)) + Math.abs(c.g - a.color.getY(i)) + Math.abs(c.b - a.color.getZ(i)) < 1e-4) ? 1 : 0));
  }
  // Skigebiet-Deko: Felder zu 16 Pixeln nebeneinander (Nummer -> Stärke)
  if (teile.felder) for (const m of teile.felder.meshes) if (m.geometry.attributes.uv) n += markiere(m, (i, a) => { const u = a.uv.getX(i) * teile.felder.anzahl, k = Math.floor(u + 1e-4), r = u - k; const w = K.skigebiet[k] ?? 0; return w || (r < 2e-4 && K.skigebiet[k - 1]) || 0; });
  return { anzahl: n, orte };
}
