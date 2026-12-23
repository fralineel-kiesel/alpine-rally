// Licht in Häusern (M13a): abends leuchten die Fensterscheiben warm (Häuser, Hütten, Zeitnahme, Stationen der Gondelbahn).
// Nur leuchtende Flächen, keine Lichtquelle: Die Scheiben sind schon auf den Häusern gemalt (Atlas); hier entsteht eine zweite
// Textur, die nur diese Scheiben-Pixel enthält (emissiveMap). Kein zusätzlicher Zeichenaufruf; nur die Stationen (ohne Textur)
// bekommen eine eigene kleine Fläche. Wann: CONFIG.tageszeit.fenster (je Zeit Farbe und Stärke, fehlt = dunkel).
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { leuchtetSelbst } from './reflektoren.js'; // M13c

const SCHEIBE = ['#6f8ea2', '#26343f', '#7f9db0', '#8fb2c6', '#2a3c4a'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));

function maske(textur, felder) {
  const b = textur.image.width, h = textur.image.height, q = textur.image.getContext('2d').getImageData(0, 0, b, h).data;
  const c = document.createElement('canvas'); c.width = b; c.height = h;
  const x = c.getContext('2d'), z = x.createImageData(b, h); let n = 0;
  for (let i = 3; i < z.data.length; i += 4) z.data[i] = 255;
  for (const f of felder) {
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let py = Math.round((1 - f.v1) * h); py < Math.round((1 - f.v0) * h); py++) for (let px = Math.round(f.u0 * b); px < Math.round(f.u1 * b); px++) {
      const i = (py * b + px) * 4;
      if (SCHEIBE.some((s) => Math.abs(s[0] - q[i]) + Math.abs(s[1] - q[i + 1]) + Math.abs(s[2] - q[i + 2]) < 12)) { z.data[i] = z.data[i + 1] = z.data[i + 2] = 255; n++; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    }
    // Sprossen zwischen den Scheiben: ein Schimmer (sonst sieht man kleine Fenster von weitem nicht)
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const i = (py * b + px) * 4; if (!z.data[i]) z.data[i] = z.data[i + 1] = z.data[i + 2] = 150; }
  }
  x.putImageData(z, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = textur.wrapS; t.wrapT = textur.wrapT;
  t.userData = { pixel: n };
  return t;
}

// teile: [{ material, atlas, kacheln: [Namen] }], glas: Mesh mit Vertexfarben und Farbe der Scheiben (Stationen) oder null
export function baueFenster(szene, teile, glas) {
  const F = CONFIG.tageszeit.fenster, mats = [];
  for (const { material, atlas, kacheln } of teile) {
    if (!material || !atlas) continue;
    const felder = kacheln.filter((k) => !atlas.hat || atlas.hat(k)).map((k) => atlas.kachel(k));
    if (!felder.length) continue;
    material.emissiveMap = maske(material.map, felder); material.emissive.set(0); material.userData.fenster = true; material.needsUpdate = true;
    mats.push(material);
  }
  let flaeche = null;
  if (glas) {
    const g = glas.mesh.geometry, p = g.attributes.position, c = g.attributes.color, f = new THREE.Color(glas.farbe), pos = [];
    for (let i = 0; i < p.count; i += 3) if (Math.abs(c.getX(i) - f.r) + Math.abs(c.getY(i) - f.g) + Math.abs(c.getZ(i) - f.b) < 1e-4) for (let k = 0; k < 3; k++) pos.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
    if (pos.length) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      flaeche = new THREE.Mesh(geo, leuchtetSelbst(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })));
      flaeche.name = 'fensterlicht'; flaeche.material.userData.eigen = true; flaeche.visible = false; szene.add(flaeche);
    }
  }
  const S = {
    an: false, materialien: mats, flaeche,
    setze(zeit) {
      const L = F[zeit]; S.an = !!L;
      for (const m of mats) { if (L) m.emissive.set(L.farbe).multiplyScalar(L.staerke); else m.emissive.setRGB(0, 0, 0); }
      if (flaeche) { flaeche.visible = S.an; if (L) flaeche.material.color.set(L.farbe); }
    },
  };
  return S;
}
