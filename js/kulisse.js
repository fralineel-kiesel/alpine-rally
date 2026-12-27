// Kulissen-Baukasten für die 3D-Bühnen der Rally (M13e): Service-Park (js/service.js) und Zielrampe (js/zielrampe.js).
// Alles Feste einer Bühne (Zelte, Lastwagen, Bäume, Berge) kommt in ein einziges Netz mit Farben an den Ecken: ein Zeichenaufruf.
// Farben und Licht je Tageszeit: CONFIG.rally.buehne.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { pixelText } from './pixel.js';
import { zufall } from './util.js';

const K = CONFIG.rally.buehne;
export const malbild = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d')]; };
export function bildTextur(c, wiederholen = 0) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.generateMipmaps = !!wiederholen;
  t.minFilter = wiederholen ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter; if (wiederholen) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(wiederholen, wiederholen); }
  return t;
}

// --- Bausatz: sammelt Kisten, Zylinder und Kegel (Mitte, Masse, Farbe, Drehung in Grad) in einem Netz -------
export function bausatz() {
  const pos = [], nor = [], col = [], farbe = new THREE.Color(), o = new THREE.Object3D(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), G = Math.PI / 180;
  const formen = new Map(), form = (name, bau) => { let g = formen.get(name); if (!g) { g = bau().toNonIndexed(); formen.set(name, g); } return g; };
  function dazu(g, x, y, z, sx, sy, sz, f, dreh) {
    const [rx = 0, ry = 0, rz = 0] = dreh || [];
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx * G, ry * G, rz * G, 'YXZ'); o.updateMatrix(); nm.getNormalMatrix(o.matrix); farbe.set(f);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(farbe.r, farbe.g, farbe.b); }
  }
  const B = {
    kiste: (x, y, z, b, h, t, f, dreh) => { dazu(form('k', () => new THREE.BoxGeometry(1, 1, 1)), x, y, z, b, h, t, f, dreh); return B; },
    zylinder: (x, y, z, r, l, f, dreh, n = 8) => { dazu(form(`z${n}`, () => new THREE.CylinderGeometry(1, 1, 1, n)), x, y, z, r, l, r, f, dreh); return B; },
    kegel: (x, y, z, r, h, f, n = 6, dreh) => { dazu(form(`c${n}`, () => new THREE.ConeGeometry(1, 1, n)), x, y, z, r, h, r, f, dreh); return B; },
    // Stange von a nach b (Gestänge, Seile, Schläuche)
    stange(a, b, d, f) {
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz);
      return B.kiste((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, d, d, l, f, [-Math.asin(dy / l) / G, Math.atan2(dx, dz) / G, 0]);
    },
    netz(name, mat = new THREE.MeshLambertMaterial({ vertexColors: true })) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, mat); m.name = name; for (const x of formen.values()) x.dispose(); return m;
    },
  };
  return B;
}
export const leuchtend = () => new THREE.MeshBasicMaterial({ vertexColors: true }); // Lampen, Fenster: hell unabhängig vom Licht
// Tafel mit Pixelbild (Schilder, Blachen): male(ctx) auf bp x hp Pixeln, b x h Meter gross
export function tafel(szene, b, h, bp, hp, male, x, y, z, ry = 0, hell = false) {
  const [c, ctx] = malbild(bp, hp); male(ctx, bp, hp);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new (hell ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map: bildTextur(c), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry * Math.PI / 180; szene.add(m); return m;
}

// --- Himmel: Kuppel mit Verlauf, Wolken oder Sternen; dreht nicht mit ----------------------------------------
export function baueHimmel(szene, Z, seed = 7) {
  const [c, x] = malbild(512, 128), rnd = zufall(seed), F = Z.himmel;
  const mix = (a, b, k) => { const p = new THREE.Color(a).lerp(new THREE.Color(b), k); return `#${p.getHexString()}`; };
  for (let y = 0; y < 128; y += 2) { const t = y / 127 * (F.length - 1), i = Math.min(F.length - 2, Math.floor(t)), r = t - i; for (let u = 0; u < 512; u += 2) { x.fillStyle = mix(F[i], F[i + 1], Math.min(1, Math.max(0, Math.round(r * 6 + ((u + y) % 4 ? 0.22 : -0.22)) / 6))); x.fillRect(u, y, 2, 2); } }
  if (Z.sterne) for (let i = 0; i < 190; i++) { x.fillStyle = i % 5 ? '#c8d4f0' : '#ffffff'; x.fillRect(Math.floor(rnd() * 512), Math.floor(rnd() * 100), 1, 1); }
  if (Z.gestirn) { const [u, v, r, f, hof] = Z.gestirn; for (const [k, a] of [[2.6, 0.14], [1.7, 0.25], [1, 1]]) { x.globalAlpha = a; x.fillStyle = a < 1 ? hof : f; for (let j = -r * k; j <= r * k; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r * k * k - j * j))); x.fillRect(u - w, Math.round(v + j), w * 2, 1); } } x.globalAlpha = 1; }
  if (Z.wolke) for (let i = 0; i < 13; i++) { const u = rnd() * 512, v = 34 + rnd() * 52, n = 4 + Math.floor(rnd() * 5); for (let k = 0; k < n; k++) { const b = 10 + rnd() * 22, h = 3 + rnd() * 5, dx = (k - n / 2) * 8 + rnd() * 6, dy = -Math.abs(rnd() * 5); x.fillStyle = Z.wolke[1]; x.fillRect(Math.round(u + dx), Math.round(v + dy + 1), Math.round(b), Math.round(h)); x.fillStyle = Z.wolke[0]; x.fillRect(Math.round(u + dx), Math.round(v + dy - 1), Math.round(b) - 1, Math.round(h) - 1); } }
  const g = new THREE.CylinderGeometry(150, 150, 110, 24, 1, true), t = bildTextur(c); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -2; // (von innen gesehen, sonst wäre alles gespiegelt)
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false })); m.position.y = 41; m.renderOrder = -10; m.name = 'himmel'; szene.add(m);
  szene.background = new THREE.Color(F[0]); return m;
}

// --- Berge und Wald (im Bausatz) -----------------------------------------------------------------------------
// Bergkette als Säulen: von..bis (Grad um die Bühne, 0 = hinten), r = Abstand, hoch = höchste Gipfel. Farben: Fels, Schatten, Schnee
export function berge(B, { von, bis, r, hoch, seed, farben, stufe = 1.6, schneeAb = 0.6 }) {
  const rnd = zufall(seed), n = Math.round((bis - von) / stufe), gipfel = Array.from({ length: Math.max(3, Math.round(n / 11)) }, (_, i, a) => ({ p: (i + 0.2 + rnd() * 0.6) / Math.max(3, Math.round(n / 11)) * n, h: 0.55 + rnd() * 0.45, b: 6 + rnd() * 7 }));
  const breit = r * stufe * Math.PI / 180 * 1.06;
  for (let i = 0; i <= n; i++) {
    let h = 0.14; for (const g of gipfel) h = Math.max(h, g.h * (1 - Math.abs(i - g.p) / g.b)); h = Math.round((h + (rnd() - 0.5) * 0.07) * 16) / 16;
    const w = (von + i * stufe) * Math.PI / 180, x = Math.sin(w) * r, z = -Math.cos(w) * r, H = h * hoch, links = i % 3 === 0, d = [0, -w * 180 / Math.PI, 0];
    const schnee = h > schneeAb ? (h - schneeAb) * hoch * (0.75 + rnd() * 0.5) + hoch * 0.05 : 0, tief = 7;
    B.kiste(x, (H - schnee) / 2 - 1, z, breit, H - schnee + 2, tief, links ? farben[1] : farben[0], d);
    if (schnee > 0) B.kiste(x, H - schnee / 2, z, breit, schnee, tief + 0.2, links ? farben[3] || farben[2] : farben[2], d);
    if (rnd() < 0.4) B.kiste(x * 0.98, H * 0.22, z * 0.98, breit * 1.6, H * 0.45, tief, links ? farben[0] : farben[1], d);
  }
}
// Tanne aus Klötzchen-Etagen
export function tanne(B, x, z, h, farben, rnd, y = 0) {
  const n = 4 + Math.round(h / 2.2), k = h * 0.2; B.kiste(x, y + k / 2, z, h * 0.06, k, h * 0.06, farben[3]);
  for (let i = 0; i < n; i++) {
    const t = i / n, b = h * 0.42 * (1 - t) + 0.25, eh = (h - k) / n, dx = (rnd() - 0.5) * 0.12 * h * (1 - t), dz = (rnd() - 0.5) * 0.12 * h * (1 - t);
    B.kiste(x + dx, y + k + eh * (i + 0.36), z + dz, b, eh * 0.72, b, farben[i % 2 ? 1 : 0], [0, rnd() * 14 - 7, 0]); B.kiste(x + dx * 0.5, y + k + eh * (i + 0.85), z + dz * 0.5, b * 0.66, eh * 0.4, b * 0.66, farben[2]);
  }
  B.kiste(x, y + h + 0.1, z, 0.2, 0.4, 0.2, farben[2]);
}
export function wald(B, liste, farben, seed) { const rnd = zufall(seed); for (const [x, z, h] of liste) tanne(B, x, z, h * (0.9 + rnd() * 0.2), farben, rnd); }
// viele Tannen in einem Bogen hinter der Bühne
export function waldBogen(B, { von, bis, r, breit, zahl, hoch, farben, seed }) {
  const rnd = zufall(seed); for (let i = 0; i < zahl; i++) { const w = (von + (bis - von) * (i + rnd() * 0.8) / zahl) * Math.PI / 180, a = r + rnd() * breit; tanne(B, Math.sin(w) * a, -Math.cos(w) * a, hoch[0] + rnd() * (hoch[1] - hoch[0]), farben, rnd); }
}

// --- Boden mit Pixel-Körnung: Farben [Grund, dunkel, hell], g = Grösse in Metern ---
export function boden(szene, farben, seed = 3, g = 220, kachel = 4.4) {
  const [c, x] = malbild(64, 64), rnd = zufall(seed); x.fillStyle = farben[0]; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 420; i++) { x.fillStyle = farben[1 + (i % (farben.length - 1))]; x.fillRect(Math.floor(rnd() * 64), Math.floor(rnd() * 64), 1 + Math.floor(rnd() * 2), 1); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(g, g), new THREE.MeshLambertMaterial({ map: bildTextur(c, g / kachel) })); m.rotation.x = -Math.PI / 2; m.name = 'boden'; szene.add(m); return m;
}

// --- Schatten: flache dunkle Flecken unter allem, was sich bewegt (ein Zeichenaufruf) ---
export function schattenFlecken(szene, zahl) {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3, depthWrite: false }), zahl), a = m.instanceMatrix.array;
  m.frustumCulled = false; m.renderOrder = 1; m.name = 'flecken'; szene.add(m); a.fill(0); for (let i = 0; i < zahl; i++) a[i * 16 + 15] = 1;
  return { mesh: m, setze(i, x, y, z, rx, rz = rx) { const o = i * 16; a[o] = rx; a[o + 5] = 1; a[o + 10] = rz; a[o + 12] = x; a[o + 13] = y + 0.012 + i * 0.0004; a[o + 14] = z; }, fertig() { m.instanceMatrix.needsUpdate = true; } };
}

// --- Teilchen: kleine Würfel (Wasser, Schaum, Funken, Konfetti, Sprudel) in einem Zeichenaufruf ---
export function teilchen(szene, zahl, farben, hell = true) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hell ? new THREE.MeshBasicMaterial({ color: '#fff' }) : new THREE.MeshLambertMaterial({ color: '#fff' }), zahl), a = m.instanceMatrix.array, f = new THREE.Color();
  for (let i = 0; i < zahl; i++) m.setColorAt(i, f.set(farben[i % farben.length])); a.fill(0); for (let i = 0; i < zahl; i++) a[i * 16 + 15] = 1; m.frustumCulled = false; szene.add(m);
  return {
    mesh: m, zahl,
    // Würfel i an (x, y, z), Kanten b x h x t, um die Hochachse gedreht (w); b = 0 blendet ihn aus
    setze(i, x, y, z, b, h = b, t = b, w = 0) { const o = i * 16, c = Math.cos(w), s = Math.sin(w); a[o] = c * b; a[o + 2] = -s * b; a[o + 5] = h; a[o + 8] = s * t; a[o + 10] = c * t; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; },
    fertig() { m.instanceMatrix.needsUpdate = true; },
  };
}
export const fest = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }; // feste "Zufallszahl" je Nummer

// --- Licht je Tageszeit: rundum, Sonne (oder Mond), warme Lampen (Punktlichter) ---
export function licht(szene, Z, lampen = []) {
  const rund = new THREE.HemisphereLight(Z.licht.oben, Z.licht.unten, Z.licht.rund), sonne = new THREE.DirectionalLight(Z.licht.sonne, Z.licht.stark); sonne.position.set(...(Z.licht.von || [-6, 9, 8])); szene.add(rund, sonne);
  for (const [x, y, z, staerke, weit, farbe] of lampen) { const p = new THREE.PointLight(farbe || K.lampe, staerke * Z.licht.lampen, weit, 1.6); p.position.set(x, y, z); szene.add(p); }
}

// --- Kamerafahrt: Stützpunkte [Sekunde, x, y, z, Ziel x, y, z, Sichtfeld], dazwischen eine weiche Kurve (Hermite), am Ende leichtes Schweben ---
export function kamerafahrt(kamera, punkte, unten = 0) {
  const n = punkte.length, w = new Float64Array(7);
  const steig = (i, k) => (i <= 0 || i >= n - 1 ? 0 : (punkte[i + 1][k] - punkte[i - 1][k]) / (punkte[i + 1][0] - punkte[i - 1][0]));
  kamera.setViewOffset(320, 180, 0, unten, 320, 180); // (unten = so viele Pixel rückt das Bild nach oben: Platz für die Leiste)
  return (uhr) => {
    let i = 0; while (i < n - 2 && punkte[i + 1][0] <= uhr) i++;
    const a = punkte[i], b = punkte[i + 1], d = b[0] - a[0], t = Math.max(0, Math.min(1, (uhr - a[0]) / d)), t2 = t * t, t3 = t2 * t;
    for (let k = 1; k <= 7; k++) w[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * d * steig(i, k) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * d * steig(i + 1, k);
    const ruhe = Math.max(0, uhr - punkte[n - 1][0]), s = Math.sin(ruhe * 0.22) * Math.min(1, ruhe / 4) * 0.55;
    kamera.position.set(w[0] + s, w[1] + Math.abs(s) * 0.12, w[2]); kamera.lookAt(w[3], w[4], w[5]); if (kamera.fov !== w[6]) { kamera.fov = w[6]; kamera.updateProjectionMatrix(); }
  };
}

// --- Zuschauer hinter einem Absperrband: Reihe von a nach b, blick (Grad); Figuren kommen ins Feld -----------
export function zuschauerReihe(feld, { a, b, zahl, blick, reihen = 1, seed = 1, y = 0, stufe = 0 }) {
  const rnd = zufall(seed), l = [], w = blick * Math.PI / 180;
  for (let r = 0; r < reihen; r++) for (let i = 0; i < zahl; i++) {
    const t = (i + 0.5 + (r % 2) * 0.4 + (rnd() - 0.5) * 0.4) / zahl, f = feld.neu({ zuschauer: seed * 40 + r * 20 + i, dinge: rnd() < 0.16 ? [rnd() < 0.5 ? 'fahne' : 'fahneCH'] : [] }, { gross: rnd() < 0.14 ? 0.72 : 0.94 + rnd() * 0.12, versatz: rnd() * 6 });
    f.x = a[0] + (b[0] - a[0]) * t - Math.sin(w) * r * 0.75; f.z = a[1] + (b[1] - a[1]) * t - Math.cos(w) * r * 0.75; f.y = y + r * stufe; f.dreh = w + (rnd() - 0.5) * 0.4; f.art = rnd(); f.mitFahne = f.ding.some((d) => d >= 0) ? (f.ding.find((d) => d >= 0)) : -1; f.haelt = f.mitFahne; l.push(f);
  }
  return l;
}
export function absperrband(B, a, b, farben = ['#d8281e', '#f4f4ee'], h = 0.95) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.4)), w = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI, m = Math.round(l / 0.3);
  for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; B.kiste(x, h / 2, z, 0.06, h + 0.06, 0.06, '#e8e4d8').kiste(x, 0.04, z, 0.3, 0.08, 0.3, '#3a3d44'); }
  for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, hang = Math.abs(Math.sin(t * n * Math.PI)) * 0.06; B.kiste(a[0] + (b[0] - a[0]) * t, h - 0.05 - hang, a[1] + (b[1] - a[1]) * t, 0.015, 0.09, l / m * 1.03, farben[i % 2], [0, w, 0]); }
}
// Fahnenmast; das Tuch weht (Streifen aus Kisten im Teilchen-Netz wären zu viel: hier ein kleines Netz, das der Shader bewegt)
export function fahnen(szene, liste) {
  const T = 6, pos = [], col = [], ph = [], f = new THREE.Color(); // liste: [x, y (Oberkante), z, breit, hoch, Farben (Streifen von oben), Richtung Grad]
  for (const [x, y, z, b, h, farben, ry = 90] of liste) { const w = ry * Math.PI / 180, dx = Math.sin(w), dz = Math.cos(w), s = farben.length; for (let j = 0; j < s; j++) for (let i = 0; i < T; i++) { const u0 = i / T, u1 = (i + 1) / T, v0 = y - h * j / s, v1 = y - h * (j + 1) / s, p = (u, v) => { pos.push(x + dx * u * b, v, z + dz * u * b); ph.push(u, x * 0.7 + z * 0.4); f.set(farben[j]); if (i % 2) f.multiplyScalar(0.86); col.push(f.r, f.g, f.b); }; p(u0, v0); p(u0, v1); p(u1, v1); p(u0, v0); p(u1, v1); p(u1, v0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('wehen', new THREE.Float32BufferAttribute(ph, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : i % 3 === 1 ? 0.4 : 0)), 3));
  const zeit = { value: 0 }, mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.uniforms.uZeit = zeit; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wehen;\nuniform float uZeit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat w = sin(uZeit * 5.0 + wehen.y - wehen.x * 5.5) * wehen.x; transformed.z += w * 0.16; transformed.x += w * 0.06; transformed.y -= wehen.x * wehen.x * 0.12 + w * 0.03;'); };
  mat.customProgramCacheKey = () => 'fahne-m13e'; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = 'fahnen'; szene.add(m); return zeit;
}
export function raeumeAuf(szene) { szene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { if (m.map) m.map.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); }); szene.clear(); }
export { pixelText };
