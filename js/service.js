// Service-Park der Rally (M13d): kleine 3D-Bühne mit Servicezelt, Mechanikern und dem dreckigen Auto, das sichtbar sauber wird.
// Gezeichnet wie die Garage (js/garage.js: dasselbe Auto, für ein Bild ausgeliehen) in den Rahmen der Seite SERVICE-PARK, nur solange sie
// offen ist. Alles aus Formen und im Code gemalten Pixelbildern. Schrauben: CONFIG.rally.service.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { pixelText } from './pixel.js';

const K = CONFIG.rally.service;
const textur = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
const leinwand = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d')]; };

// Mechaniker: 4 Haltungen mal 2 Bilder, je 20 x 28 Pixel (0.07 m je Pixel): 0 wischt mit dem Schwamm, 1 spritzt mit dem Schlauch,
// 2 kniet am Rad, 3 fertig (Daumen hoch)
const ZB = 20, ZH = 28;
function mechanikerBild() {
  const [c, x] = leinwand(ZB * 8, ZH), F = K.mechaniker;
  for (let pose = 0; pose < 4; pose++) for (let bild = 0; bild < 2; bild++) {
    const ox = (pose * 2 + bild) * ZB, r = (x0, h0, b, h, f) => { x.fillStyle = f; x.fillRect(ox + x0, ZH - h0 - h, b, h); }; // (h0 = Pixel über dem Boden)
    const kniet = pose === 2, t = kniet ? -5 : 0;
    if (kniet) { r(6, 0, 7, 3, F.dunkel); r(5, 3, 5, 3, F.anzug); r(4, 0, 2, 2, F.schuh); }
    else { r(6, 1, 3, 9, F.anzug); r(10, 1, 3, 9, F.dunkel); r(6, 0, 4, 1, F.schuh); r(10, 0, 4, 1, F.schuh); }
    r(5, 10 + t, 9, 9, F.anzug); r(5, 10 + t, 2, 9, F.dunkel); r(5, 14 + t, 9, 1, F.streifen); r(9, 10 + t, 1, 9, F.dunkel); // Overall mit Reflexstreifen
    r(7, 19 + t, 5, 5, F.haut); r(7, 19 + t, 1, 5, F.hautDunkel); r(10, 21 + t, 1, 1, F.schuh); r(6, 23 + t, 7, 2, F.kappe); r(12, 23 + t, 2, 1, F.kappe); // Kopf, Kappe
    if (pose === 0) { const d = bild * 3; r(13, 15 + d, 4, 2, F.anzug); r(17, 14 + d, 2, 2, F.haut); r(17, 16 + d, 3, 2, '#ffd23c'); r(3, 11, 2, 6, F.dunkel); r(3, 10, 2, 1, F.haut); }
    if (pose === 1) { r(13, 14, 3, 2, F.anzug); r(15, 13, 2, 2, F.haut); r(16, 13, 4, 1, '#20242a'); r(17, 14 + bild, 3, 1, '#b8e4ff'); r(12, 4, 1, 9, '#2f6ea8'); r(3, 11, 2, 6, F.dunkel); }
    if (pose === 2) { const d = bild; r(13, 9 + d, 4, 2, F.anzug); r(17, 8 + d, 2, 2, F.haut); r(18, 6 + 2 * d, 1, 4, '#d8dade'); }
    if (pose === 3) { r(13, 16, 2, 2, F.anzug); r(14, 18, 2, 3, F.anzug); r(14, 21, 2, 2, F.haut); r(14, 23 + bild, 1, 1, F.haut); r(3, 11, 2, 6, F.dunkel); r(3, 10, 2, 1, F.haut); }
  }
  return textur(c);
}

export function baueService() {
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(K.sichtfeld, 3, 0.1, 80), halter = new THREE.Group(), L = CONFIG.licht;
  const umgebung = new THREE.AmbientLight('#ffffff', 1), sonne = new THREE.DirectionalLight(L.sonneFarbe, L.sonneStaerke);
  sonne.position.set(-4, 7, 9); szene.add(umgebung, sonne, halter); szene.background = new THREE.Color('#88a8c0');
  halter.rotation.y = K.winkel * Math.PI / 180;
  const lam = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  const teil = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; szene.add(m); return m; }, kiste = (b, h, t) => new THREE.BoxGeometry(b, h, t);
  // Boden: Kies, darauf die blaue Plane unter dem Auto
  const boden = lam('#8a8272'); teil(new THREE.CircleGeometry(40, 24), boden, 0, -0.02, 0).rotation.x = -Math.PI / 2;
  { const [c, x] = leinwand(64, 40); x.fillStyle = K.plane[0]; x.fillRect(0, 0, 64, 40); x.fillStyle = K.plane[1]; for (let i = 0; i < 64; i += 8) x.fillRect(i, 0, 1, 40); for (let i = 0; i < 40; i += 8) x.fillRect(0, i, 64, 1); x.fillStyle = '#e6e2d3'; x.fillRect(0, 0, 64, 1); x.fillRect(0, 39, 64, 1); x.fillRect(0, 0, 1, 40); x.fillRect(63, 0, 1, 40);
    teil(new THREE.PlaneGeometry(9.2, 5.6), new THREE.MeshLambertMaterial({ map: textur(c) }), 0, 0.005, 0.2).rotation.x = -Math.PI / 2; }
  // Servicezelt: vier Beine, gestreiftes Satteldach, Rückwand, Volant mit SERVICE
  const B = 10, T = 6.4, HO = 2.72, FIRST = 4.0, metall = lam('#b8bcc4');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) teil(kiste(0.12, HO, 0.12), metall, sx * B / 2, HO / 2, sz * T / 2);
  { const [c, x] = leinwand(80, 32); for (let i = 0; i < 80; i++) { x.fillStyle = K.dach[Math.floor(i / 8) % 2]; x.fillRect(i, 0, 1, 32); } x.fillStyle = 'rgba(0,0,0,0.14)'; for (let j = 0; j < 32; j += 8) x.fillRect(0, j, 80, 1);
    const mat = new THREE.MeshLambertMaterial({ map: textur(c), side: THREE.DoubleSide }), schraeg = Math.hypot(T / 2 + 0.2, FIRST - HO), w = Math.atan2(FIRST - HO, T / 2 + 0.2);
    for (const s of [-1, 1]) { const m = teil(new THREE.PlaneGeometry(B + 0.4, schraeg), mat, 0, (HO + FIRST) / 2, s * (T / 4 + 0.05)); m.rotation.x = s * (w - Math.PI / 2) * 1; if (s < 0) m.rotation.x = Math.PI / 2 - w; } }
  { const [c, x] = leinwand(200, 14); x.fillStyle = K.dach[0]; x.fillRect(0, 0, 200, 14); x.fillStyle = K.dach[1]; for (let i = 0; i < 200; i += 10) x.fillRect(i, 12, 5, 2); pixelText(x, 'SERVICE', 100, 3, 1, '#ffffff', 'mitte', null); pixelText(x, 'ALPINE', 30, 3, 1, '#ffd23c', 'links', null); pixelText(x, 'RALLY', 170, 3, 1, '#ffd23c', 'rechts', null);
    teil(new THREE.PlaneGeometry(B + 0.4, 0.72), new THREE.MeshLambertMaterial({ map: textur(c), side: THREE.DoubleSide }), 0, HO - 0.16, T / 2 + 0.2); }
  { const [c, x] = leinwand(100, 30); x.fillStyle = K.wand[0]; x.fillRect(0, 0, 100, 30); x.fillStyle = K.wand[1]; for (let i = 0; i < 100; i += 20) x.fillRect(i, 0, 1, 30); x.fillRect(0, 22, 100, 1); x.fillStyle = K.dach[0]; x.fillRect(0, 24, 100, 3);
    teil(new THREE.PlaneGeometry(B, HO), new THREE.MeshLambertMaterial({ map: textur(c), side: THREE.DoubleSide }), 0, HO / 2, -T / 2); }
  // Zeug im Zelt: Reifenstapel, Werkzeugwagen, Kanister, Werkbank, Hochdruckreiniger, Lampen unter dem Dach
  const gummi = lam('#1b1c1f'), felge = lam('#c9ced6'), rot = lam('#c8281e'), dunkel = lam('#3a3d44');
  const reifen = (x, y, z) => { teil(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), gummi, x, y, z); teil(new THREE.CylinderGeometry(0.17, 0.17, 0.25, 8), felge, x, y, z); };
  for (let i = 0; i < 4; i++) reifen(-4.3, 0.12 + i * 0.25, -1.9); for (let i = 0; i < 3; i++) reifen(-3.5, 0.12 + i * 0.25, -2.3);
  teil(kiste(1.1, 0.9, 0.55), rot, 4.1, 0.55, -2.2); for (let i = 0; i < 4; i++) teil(kiste(1.0, 0.03, 0.02), felge, 4.1, 0.25 + i * 0.2, -1.91);
  teil(kiste(1.9, 0.08, 0.6), lam('#8a6238'), 1.5, 0.9, -2.7); teil(kiste(0.08, 0.9, 0.5), dunkel, 0.7, 0.45, -2.7); teil(kiste(0.08, 0.9, 0.5), dunkel, 2.3, 0.45, -2.7);
  for (const [x, f] of [[1.0, '#3a7ad0'], [1.4, '#e0a020'], [1.9, '#4a9a4a']]) teil(kiste(0.24, 0.3, 0.2), lam(f), x, 1.09, -2.7);
  teil(kiste(0.5, 0.55, 0.3), lam('#d8a018'), -4.5, 0.28, 1.7); teil(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8), dunkel, -4.5, 0.7, 1.7).rotation.z = Math.PI / 2;
  const lampe = new THREE.MeshBasicMaterial({ color: '#fff2c8' }); for (const x of [-2.5, 2.5]) teil(kiste(1.6, 0.06, 0.16), lampe, x, HO - 0.12, -0.6);
  // hinter dem Zelt: Tannen und Berge als einfache Umrisse
  const tanne = lam('#2c5a34'), berg = lam('#8894a4'); for (const [x, z, h] of [[-9, -7, 4.6], [-7.2, -9, 5.6], [-11.5, -9, 6], [8.6, -8, 5.2], [10.6, -7, 4.2], [12.5, -10, 6.2], [-14, -7, 5], [15, -8, 5.4]]) { teil(new THREE.ConeGeometry(h * 0.26, h * 0.62, 6), tanne, x, h * 0.42, z); teil(new THREE.ConeGeometry(h * 0.18, h * 0.5, 6), tanne, x, h * 0.72, z); }
  for (const [x, h, r] of [[-22, 12, 14], [-4, 15, 17], [16, 13, 15], [30, 10, 12]]) teil(new THREE.ConeGeometry(r, h, 5), berg, x, h / 2 - 1, -38, x);
  // Mechaniker (Bildchen, immer zur Kamera)
  const bildM = mechanikerBild(), leute = K.leute.map(([x, z, pose, spiegel]) => {
    const t = bildM.clone(); t.repeat.set((spiegel ? -1 : 1) / 8, 1); t.needsUpdate = true;
    const m = teil(new THREE.PlaneGeometry(ZB * 0.07, ZH * 0.07), new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }), x, ZH * 0.035, z);
    return { m, t, pose, spiegel, x, z };
  });
  // Schaum und Wasser: kleine Würfel, die am Auto herunterrutschen
  const N = K.schaum, schaum = new THREE.InstancedMesh(kiste(0.09, 0.09, 0.09), new THREE.MeshBasicMaterial({ color: '#f2f8ff' }), N), hilf = new THREE.Object3D(), z01 = Array.from({ length: N * 3 }, (_, i) => { const s = Math.sin(i * 91.7 + 3) * 43758.5; return s - Math.floor(s); });
  schaum.frustumCulled = false; szene.add(schaum);

  const S = {
    szene, kamera, halter, uhr: 0, fertig: true, dreck: { menge: 0, r: 0, g: 0, b: 0, hoch: false },
    // Seite geöffnet: Auto so dreckig wie im Ziel, Himmel und Licht zur Tageszeit
    start(schmutz, zeit) {
      S.uhr = 0; S.fertig = false; S.voll = schmutz ? schmutz.menge : 0; Object.assign(S.dreck, schmutz || { menge: 0 });
      const Z = K.zeiten[zeit] || K.zeiten.tag; szene.background.set(Z.himmel); berg.color.set(Z.berg); tanne.color.set(Z.wald); boden.color.set(Z.boden); umgebung.color.set(Z.licht[0]); umgebung.intensity = Z.licht[1]; sonne.intensity = Z.licht[2];
    },
    // Überspringen: sofort sauber
    ende() { S.uhr = Math.max(S.uhr, K.warten + K.waschen); S.schritt(0); },
    schritt(dt) {
      S.uhr += dt; const a = Math.max(0, Math.min(1, (S.uhr - K.warten) / K.waschen)); S.fertig = a >= 1; S.dreck.menge = S.voll * (1 - a);
      const takt = Math.floor(S.uhr * 5) % 2, waescht = a > 0 && a < 1;
      for (const p of leute) { const pose = S.fertig ? 3 : waescht || p.pose === 2 ? p.pose : 3, b = pose === 3 ? (S.fertig ? Math.floor(S.uhr * 2.5) % 2 : 0) : takt; p.t.offset.x = (pose * 2 + b + (p.spiegel ? 1 : 0)) / 8; p.m.position.x = p.x + (waescht && pose === 0 ? Math.sin(S.uhr * 2 + p.z) * 0.25 : 0); }
      for (let i = 0; i < N; i++) { const l = ((S.uhr * (0.5 + z01[i]) + z01[i + N]) % 1), an = waescht && i / N < 1 - Math.abs(a - 0.5) * 1.2; hilf.position.set((z01[i + 2 * N] - 0.5) * 4.2, an ? 1.35 - l * 1.3 : -5, 1.0 + 0.35 * l); hilf.updateMatrix(); schaum.setMatrixAt(i, hilf.matrix); }
      schaum.instanceMatrix.needsUpdate = true;
    },
    // Kamera für den Rahmen b x h
    blick(b, h) { kamera.aspect = b / h; kamera.position.set(...K.kamera); kamera.lookAt(...K.ziel); kamera.updateProjectionMatrix(); for (const p of leute) p.m.rotation.y = Math.atan2(kamera.position.x - p.m.position.x, kamera.position.z - p.m.position.z); },
  };
  return S;
}
