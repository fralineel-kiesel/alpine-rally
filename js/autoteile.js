// Auto zum Zerlegen (M13e, Service-Park): schneidet aus der fertigen Karosserie eine Haube heraus, die aufgeht, und baut darunter einen
// Motorraum; dazu lose Räder und Bremsscheiben. Nur für das eigene Modell der Bühne, nie für das Auto im Spiel.
import * as THREE from 'three';
import { bausatz } from './kulisse.js';

// Haube je Auto: z von/bis (Meter, vorn positiv), halbe Breite; heck = Motor hinten (Deckel geht nach hinten auf); farbe = Ventildeckel
const HAUBEN = {
  rt4: { z: [0.8, 1.98], b: 0.62, farbe: '#d8281e' }, delto: { z: [0.86, 1.82], b: 0.62, farbe: '#2458a8' }, escorta: { z: [0.94, 1.84], b: 0.6, farbe: '#c8ced6' },
  l073: { z: [-1.64, -0.76], b: 0.5, farbe: '#d8281e', heck: true }, imprexa: { z: [1.06, 2.02], b: 0.62, farbe: '#2458a8' },
};
export const heckmotor = (id) => !!(HAUBEN[id] && HAUBEN[id].heck);

// Vieleck (Ecken [x, y, z, nx, ny, nz, u, v]) an einer Ebene teilen: [Teil unter dem Wert, Teil darüber]
function teile(p, achse, wert) {
  const a = [], b = [];
  for (let i = 0; i < p.length; i++) {
    const q = p[i], r = p[(i + 1) % p.length], dq = q[achse] - wert, dr = r[achse] - wert;
    if (dq <= 0) a.push(q); if (dq >= 0) b.push(q);
    if (dq * dr < 0) { const t = dq / (dq - dr), m = q.map((w, k) => w + (r[k] - w) * t); a.push(m); b.push(m); }
  }
  return [a.length > 2 ? a : null, b.length > 2 ? b : null];
}
// Vieleck am Rechteck |x| <= b, z0 <= z <= z1: [innen, aussen (Liste)]
function amRechteck(p, b, z0, z1) {
  const aussen = []; let q = p;
  for (const [achse, wert, seite] of [[0, -b, 0], [0, b, 1], [2, z0, 0], [2, z1, 1]]) { if (!q) break; const [u, o] = teile(q, achse, wert); const weg = seite ? o : u; q = seite ? u : o; if (weg) aussen.push(weg); }
  return [q, aussen];
}
function netz(polys, tiefer = 0, wenden = false) {
  const pos = [], nor = [], uv = [], vor = [], nach = [], s = wenden ? -1 : 1;
  for (const p of polys) for (let i = 1; i + 1 < p.length; i++) for (const q of wenden ? [p[0], p[i + 1], p[i]] : [p[0], p[i], p[i + 1]]) { pos.push(q[0], q[1] - tiefer, q[2]); nor.push(q[3] * s, q[4] * s, q[5] * s); uv.push(q[6], q[7]); if (q.length > 8) { vor.push(q[8], q[9], q[10], q[11]); nach.push(q[12], q[13], q[14]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (vor.length) { g.setAttribute('aVor', new THREE.Float32BufferAttribute(vor, 4)); g.setAttribute('aNach', new THREE.Float32BufferAttribute(nach, 3)); } // M14: Wege der Beulen gehen mit (js/schadenbild.js)
  return g;
}

// Gibt { deckel (Gruppe, dreht um die Kante), oeffne(0..1) } zurück und ändert das Netz der Karosserie dieses Modells
export function schneideHaube(auto) {
  const H = HAUBEN[auto.modell.id]; if (!H) return { oeffne() {} };
  const mesh = auto.teilMeshes.find((m) => m.name === 'auto-karosserie'), g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, A = g.attributes.aVor, D = g.attributes.aNach, [z0, z1] = H.z, INNEN = 0.43, BODEN = 0.42;
  const dreiecke = []; for (let i = 0; i < P.count; i += 3) dreiecke.push([0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k), N.getX(i + k), N.getY(i + k), N.getZ(i + k), U.getX(i + k), U.getY(i + k), ...(A ? [A.getX(i + k), A.getY(i + k), A.getZ(i + k), A.getW(i + k), D.getX(i + k), D.getY(i + k), D.getZ(i + k)] : [])]));
  // Höhe der Haube an der Stelle z (am Rand gemessen, neben Hutzen und Buckeln)
  const PROBEN = 14, hoehen = Array.from({ length: PROBEN + 1 }, (_, i) => {
    const z = z0 + (z1 - z0) * Math.min(0.998, Math.max(0.002, i / PROBEN)), x = H.b - 0.03; let y = 0;
    for (const [a, b, c] of dreiecke) { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue; const s = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, t = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (s >= -1e-6 && t >= -1e-6 && s + t <= 1 + 1e-6) { const h = s * a[1] + t * b[1] + (1 - s - t) * c[1]; if (h > y && h < 1.06) y = h; } }
    return y;
  }), hoch = (z) => { const t = Math.max(0, Math.min(PROBEN - 1e-6, (z - z0) / (z1 - z0) * PROBEN)), i = Math.floor(t); return hoehen[i] + (hoehen[i + 1] - hoehen[i]) * (t - i); };
  const rest = [], deckel = [], rand = [];
  for (const d of dreiecke) {
    const [innen, aussen] = amRechteck(d, H.b, z0, z1); rest.push(...aussen); if (!innen) continue;
    const mz = innen.reduce((a, q) => a + q[2], 0) / innen.length, my = innen.reduce((a, q) => a + q[1], 0) / innen.length;
    if (my >= hoch(mz) - 0.02) { deckel.push(innen); if (d[0][4] > 0.6 && Math.abs(my - hoch(mz)) < 0.012) rand.push(...amRechteck(innen, INNEN, z0 + 0.05, z1 - 0.05)[1]); continue; }
    const [drin, neben] = amRechteck(innen, INNEN, z0 + 0.05, z1 - 0.05); rest.push(...neben); if (drin && my < BODEN) rest.push(drin);
  }
  mesh.geometry = netz(rest); // (das alte Netz gibt auto.dispose() frei)
  const sp = auto.modell.schwerpunktHoehe, dunkel = new THREE.MeshLambertMaterial({ color: '#23262c' }), kante = new THREE.Group(), zk = H.heck ? z1 : z0, yk = hoch(zk);
  const falz = new THREE.Mesh(netz(rand, 0.03), dunkel); falz.position.y = -sp; auto.karosse.add(falz);
  kante.position.set(0, yk - sp, zk); auto.karosse.add(kante);
  for (const [geo, mat] of [[netz(deckel), mesh.material], [netz(deckel.filter((p) => p[0][4] > 0.6), 0.022, true), new THREE.MeshLambertMaterial({ color: '#8a9098' })]]) { const m = new THREE.Mesh(geo, mat); m.position.set(0, -yk, -zk); m.name = 'haube'; kante.add(m); }

  // Motorraum: Wände in Stücken (die Haube ist schräg), Boden, Motor. Alles bleibt unter der geschlossenen Haube
  const B = bausatz(), a = z0 + 0.05, l = z1 - z0 - 0.1, n = 6, mitte = (z0 + z1) / 2, oben = Math.min(hoch(a), hoch(a + l)) - 0.045, sp0 = (t) => a + l * t;
  B.kiste(0, BODEN, mitte, INNEN * 2, 0.02, l, '#15171b');
  for (let i = 0; i < n; i++) { const z = a + l * (i + 0.5) / n, h = Math.min(hoch(z - l / n / 2), hoch(z + l / n / 2)) - 0.032 - BODEN; for (const s of [-1, 1]) B.kiste(s * (INNEN - 0.005), BODEN + h / 2, z, 0.02, h, l / n + 0.002, i % 2 ? '#2e3138' : '#34383f'); }
  for (const z of [a, a + l]) B.kiste(0, BODEN + (hoch(z) - 0.034 - BODEN) / 2, z, INNEN * 2, hoch(z) - 0.034 - BODEN, 0.02, '#2a2d34');
  const q = H.heck ? -1 : 1, v = (t) => (H.heck ? sp0(1 - t) : sp0(t)); // t = 0 an der Kabine, 1 am Ende des Autos
  B.kiste(0, (BODEN + oben) / 2 - 0.02, v(0.46), 0.36, oben - BODEN - 0.05, l * 0.5, '#7c828c').kiste(-0.05, oben - 0.035, v(0.46), 0.15, 0.06, l * 0.48, H.farbe).kiste(0.1, oben - 0.05, v(0.46), 0.12, 0.05, l * 0.48, H.farbe);
  for (let i = 0; i < 4; i++) { const z = v(0.28 + i * 0.12); B.kiste(-0.05, oben - 0.002, z, 0.16, 0.012, 0.025, '#f0f0ea').kiste(0.02, oben - 0.02, z, 0.05, 0.03, 0.03, '#f0c020').kiste(0.23, oben - 0.09, z, 0.16, 0.06, 0.06, '#c8ced6'); }
  B.kiste(0.33, oben - 0.08, v(0.46), 0.1, 0.1, l * 0.44, '#aab0b8').zylinder(-0.3, oben - 0.07, v(0.3), 0.09, 0.09, '#e8e4d8', null, 8).zylinder(-0.3, oben - 0.02, v(0.3), 0.095, 0.02, '#d8281e', null, 8);
  B.kiste(-0.31, oben - 0.11, v(0.68), 0.17, 0.15, 0.2, '#1c1e22').kiste(-0.27, oben - 0.03, v(0.68), 0.04, 0.03, 0.04, '#d8281e').kiste(-0.35, oben - 0.03, v(0.68), 0.04, 0.03, 0.04, '#3a7ad0'); // Batterie
  B.kiste(0, (BODEN + oben) / 2, v(0.93), 0.66, oben - BODEN - 0.03, 0.05, '#4a5058').zylinder(0, (BODEN + oben) / 2, v(0.86), 0.12, 0.03, '#c8ced6', [90, 0, 0], 8).kiste(0.0, oben - 0.03, v(0.9), 0.7, 0.03, 0.04, '#d8dce2'); // Kühler, Lüfter
  B.stange([-0.4, oben - 0.02, v(0.12)], [0.4, oben - 0.02, v(0.12)], 0.035, '#e8ecf0').stange([0.3, oben - 0.05, v(0.72)], [0.12, oben - 0.03, v(0.9)], 0.05, '#c8401c').kiste(0.33, oben - 0.09, v(0.14), 0.13, 0.12, 0.13, '#f0ece0');
  const motor = B.netz('motorraum'); motor.position.y = -sp; auto.karosse.add(motor);
  return { deckel: kante, motorMitte: mitte, oeffne(k) { kante.rotation.x = -q * k * 58 * Math.PI / 180; } };
}

// Loses Rad wie eines am Auto (nr = Platz am Auto); sauber = eigenes Material ohne Dreck
export function losesRad(auto, nr, sauber) {
  const r = auto.raeder[nr], m = new THREE.Mesh(r.dreh.geometry, sauber ? new THREE.MeshLambertMaterial({ map: r.dreh.material.map, flatShading: true }) : r.dreh.material), g = new THREE.Group(); m.scale.copy(r.dreh.scale); g.add(m); g.name = 'loses-rad'; return g;
}
// Bremsscheiben und Naben, bei montierten Rädern unsichtbar im Rad drin
export function bremsen(auto) {
  const B = bausatz(); for (const r of auto.raeder) { const p = r.lenk.position, s = Math.sign(p.x); B.zylinder(p.x - s * 0.02, p.y, p.z, 0.16, 0.03, '#a8aeb6', [0, 0, 90], 12).zylinder(p.x + s * 0.03, p.y, p.z, 0.06, 0.07, '#5a6068', [0, 0, 90], 8).kiste(p.x - s * 0.02, p.y + 0.1, p.z - 0.09, 0.09, 0.12, 0.09, '#d8281e').kiste(p.x - s * 0.22, p.y, p.z, 0.36, 0.05, 0.05, '#3a3d44'); }
  const m = B.netz('bremsen'); auto.objekt.add(m); return m;
}
