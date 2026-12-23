// Nachthimmel (M13b): Pixel-Mond, Sterne, Sternschnuppe und Nordlicht, alles aus Code gemalt, nur nachts sichtbar.
// Hängt am Himmel (welt.himmel) und wandert mit der Kamera mit. Schrauben: CONFIG.tageszeit.nachthimmel; je Strecke im Satz
// "nacht" unter "himmel" (sterne, nordlicht). Der Mond benutzt das Sonnen-Viereck aus js/himmel.js, nur mit eigenem Bild.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall } from './util.js';
import { leinwand, setze, zuTextur } from './pixel.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const raster = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

// Mond: gleiche Kanäle wie das Sonnenbild (rot = Scheibe, grün = hell, sonst Krater/Meere; blau = Hof)
export function mondBild() {
  const n = 72, l = leinwand(n, n), m = n / 2, R = 0.3;
  // Meere und Krater: Mitte (Anteil des Scheiben-Radius) und Grösse
  const flecken = [[-0.35, -0.3, 0.34], [0.05, -0.45, 0.24], [-0.5, 0.15, 0.2], [0.38, 0.05, 0.2], [0.1, 0.5, 0.17], [-0.15, 0.2, 0.12], [0.55, -0.35, 0.11], [0.5, 0.45, 0.1]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x + 0.5 - m) / m, dy = (y + 0.5 - m) / m, r = Math.hypot(dx, dy);
    if (r < R) {
      const u = dx / R, v = dy / R, rand = raster(x, y) - 0.5;
      const krater = flecken.some(([a, b, g]) => Math.hypot(u - a, v - b) + rand * 0.1 < g), schatten = u * 0.75 + v * 0.65 + rand * 0.22 > 0.8; // (unten rechts etwas dunkler: rund)
      setze(l, x, y, [255, krater || schatten ? 0 : 255, 0], 255);
    } else {
      const h = Math.max(0, 1 - (r - R) / 0.7), stufe = Math.floor(h * h * 5 + raster(x, y) * 0.9) / 5;
      setze(l, x, y, [0, 0, 255], Math.round(Math.min(1, stufe) * 150));
    }
  }
  const t = zuTextur(l, { mipmaps: false }); t.colorSpace = THREE.NoColorSpace; return t;
}

// Sterne: Punkte fester Pixelgrösse; aStern = Helligkeit, Funkel-Takt (0 = ruhig), Farbton
const STERN_V = `attribute vec3 aStern; uniform float uZeit; uniform float uPixel; varying vec3 vFarbe;
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  float f = aStern.y > 0.0 ? 0.55 + 0.45 * step(0.35, fract(uZeit * aStern.y + aStern.z * 7.0)) : 1.0;
  vFarbe = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.94, 0.8), step(0.7, aStern.z)) * aStern.x * f;
  gl_PointSize = aStern.x > 0.8 ? uPixel * 2.0 : uPixel; }`;
const STERN_F = `uniform float uHell; varying vec3 vFarbe;
void main() { gl_FragColor = vec4(vFarbe * uHell, 1.0);
  #include <colorspace_fragment>
}`;
// Sternschnuppe: ein schmaler Streifen, der in groben Schritten über den Himmel zieht (uT = 0..1)
const SCHNUPPE_V = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SCHNUPPE_F = `uniform float uT; varying vec2 vUv;
void main() { float x = floor(vUv.x * 40.0) / 40.0, kopf = floor(uT * 26.0) / 20.0, weg = (kopf - x) * 2.6;
  if (weg < 0.0 || weg > 1.0 || x > 0.985) discard;
  float h = (1.0 - weg) * (1.0 - smoothstep(0.75, 1.0, uT)); h = floor(h * 5.0 + 0.5) / 5.0;
  gl_FragColor = vec4(vec3(0.85, 0.93, 1.0) * h * h, 1.0);
  #include <colorspace_fragment>
}`;
// Nordlicht: Vorhänge auf einem Stück Zylinder; vUv.x = Azimut (0..1), vUv.y = Höhe. Bänder aus Wellen, senkrechte Strahlen,
// in Stufen gerastert (Bayer), unten grün, oben violett; additiv, darum nie dunkler als der Himmel
const NORD_F = `uniform float uZeit; uniform float uStaerke; uniform vec3 uUnten; uniform vec3 uOben; varying vec2 vUv;
float rau(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 127.1) * 43758.5), fract(sin((i + 1.0) * 127.1) * 43758.5), f); }
float bayer4(vec2 p) { ivec2 i = ivec2(mod(p, 4.0)); int k = i.y * 4 + i.x;
  return (float(k == 0 ? 0 : k == 1 ? 8 : k == 2 ? 2 : k == 3 ? 10 : k == 4 ? 12 : k == 5 ? 4 : k == 6 ? 14 : k == 7 ? 6 : k == 8 ? 3 : k == 9 ? 11 : k == 10 ? 1 : k == 11 ? 9 : k == 12 ? 15 : k == 13 ? 7 : k == 14 ? 13 : 5) + 0.5) / 16.0; }
void main() {
  float x = vUv.x, y = vUv.y, summe = 0.0, hoch = 0.0;
  for (int i = 0; i < 2; i++) {
    float k = float(i), t = uZeit * (0.021 + 0.012 * k);
    float fuss = 0.1 + 0.2 * k + 0.16 * (rau(x * 6.0 + t * 2.0 + k * 31.0) - 0.5) + 0.06 * sin(x * 31.0 + t * 5.0 + k * 2.0);
    float strahl = 0.35 + 0.65 * rau(x * 90.0 + t * 9.0 + k * 57.0) * (0.5 + rau(x * 240.0 - t * 14.0 + k * 11.0));
    float laenge = 0.3 + 0.4 * rau(x * 14.0 - t * 3.0 + k * 77.0), h = (y - fuss) / laenge;
    float a = h < 0.0 ? smoothstep(-0.09, 0.0, h) : pow(max(0.0, 1.0 - h), 1.7);
    a *= strahl * smoothstep(0.3, 0.62, rau(x * 4.5 - t * 1.6 + k * 19.0) + 0.16) * (1.0 - 0.35 * k);
    summe += a; hoch += a * clamp(h, 0.0, 1.0);
  }
  float rand = smoothstep(0.0, 0.14, x) * smoothstep(0.0, 0.14, 1.0 - x);
  float st = floor(clamp(summe, 0.0, 1.0) * rand * 6.0 + bayer4(gl_FragCoord.xy)) / 6.0;
  if (st <= 0.0) discard;
  vec3 c = mix(uUnten, uOben, clamp(hoch / max(summe, 0.01) * 1.5 - 0.1, 0.0, 1.0));
  gl_FragColor = vec4(c * st * uStaerke, 1.0);
}`;

export function baueNachthimmel(welt, seed) {
  const K = CONFIG.tageszeit.nachthimmel, R = CONFIG.kamera.sichtweite * 0.8, rnd = zufall(seed), zeitU = { value: 0 };
  const eigen = (m) => { m.userData.eigen = true; return m; };
  const punkt = (az, el, r) => [Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, -Math.cos(az) * Math.cos(el) * r];
  // Sterne: gleichmässig verteilt, wenige helle, einige funkeln
  const n = K.sterne, pos = new Float32Array(n * 3), st = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const el = Math.asin(0.04 + 0.96 * rnd()); pos.set(punkt(rnd() * Math.PI * 2, el, R * 0.985), i * 3);
    const g = rnd(); st.set([g > 0.97 ? 1 : g > 0.8 ? 0.6 : g > 0.4 ? 0.3 : 0.16, rnd() < K.funkeln ? 0.4 + rnd() * 1.1 : 0, rnd()], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('aStern', new THREE.BufferAttribute(st, 3));
  const sterne = new THREE.Points(sg, eigen(new THREE.ShaderMaterial({ uniforms: { uZeit: zeitU, uPixel: { value: 1 }, uHell: { value: 1 } }, vertexShader: STERN_V, fragmentShader: STERN_F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  sterne.name = 'sterne'; sterne.renderOrder = -1.5 + 0.4;
  // Sternschnuppe
  const pg = new THREE.PlaneGeometry(R * 0.42, R * 0.0045);
  const schnuppe = new THREE.Mesh(pg, eigen(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: SCHNUPPE_V, fragmentShader: SCHNUPPE_F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  schnuppe.name = 'sternschnuppe'; schnuppe.renderOrder = -0.95;
  // Nordlicht: Bogen um die Himmelsrichtung nordlicht.mitte (Grad), nordlicht.breite breit
  const N = K.nordlicht, ng = new THREE.BufferGeometry(), np = [], nu = [], ni = [], sp = 40;
  for (let i = 0; i <= sp; i++) for (const [j, el] of N.hoehe.entries()) { np.push(...punkt((N.mitte + (i / sp - 0.5) * N.breite) * Math.PI / 180, el * Math.PI / 180, R * 0.98)); nu.push(i / sp, j); }
  for (let i = 0; i < sp; i++) { const a = i * 2; ni.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  ng.setAttribute('position', new THREE.Float32BufferAttribute(np, 3)); ng.setAttribute('uv', new THREE.Float32BufferAttribute(nu, 2)); ng.setIndex(ni);
  const nordlicht = new THREE.Mesh(ng, eigen(new THREE.ShaderMaterial({
    uniforms: { uZeit: zeitU, uStaerke: { value: 0 }, uUnten: { value: new THREE.Color(N.unten) }, uOben: { value: new THREE.Color(N.oben) } },
    vertexShader: SCHNUPPE_V, fragmentShader: NORD_F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  })));
  nordlicht.name = 'nordlicht'; nordlicht.renderOrder = -1.05;
  for (const o of [sterne, schnuppe, nordlicht]) { o.frustumCulled = false; o.visible = false; welt.himmel.add(o); }
  const S = {
    sterne, schnuppe, nordlicht, an: false, bis: 0, lauf: -1, sichtbar: true,
    setze(satz) {
      const H = satz.himmel; S.an = !!H.sterne;
      sterne.visible = S.an && S.sichtbar; sterne.material.uniforms.uHell.value = H.sterne || 0;
      nordlicht.visible = !!H.nordlicht && S.sichtbar; nordlicht.material.uniforms.uStaerke.value = H.nordlicht || 0;
      schnuppe.visible = false; S.lauf = -1; S.bis = K.schnuppe[0] * 0.5;
    },
    zeige(an) { S.sichtbar = an; if (!an) sterne.visible = schnuppe.visible = nordlicht.visible = false; },
    // hoehe = Bildhöhe in Pixeln (Sterne bleiben bei jeder Auflösung etwa gleich gross), blick = Kamera (die Schnuppe fliegt vor ihr)
    aktualisiere(dt, hoehe, blick) {
      if (!S.an || !S.sichtbar) return;
      zeitU.value += dt; sterne.material.uniforms.uPixel.value = Math.max(1, Math.round(hoehe / 360));
      if (S.lauf < 0) {
        S.bis -= dt; if (S.bis > 0) return;
        const e = blick.matrixWorld.elements, az = Math.atan2(-e[8], e[10]) + (Math.random() - 0.5) * 1.1, el = 0.3 + Math.random() * 0.22, p = punkt(az, el, R * 0.97);
        schnuppe.position.set(p[0], p[1], p[2]); schnuppe.lookAt(welt.himmel.position); schnuppe.rotateZ((Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 - 1.1 - Math.random() * 0.25) + Math.PI);
        S.lauf = 0; S.bis = K.schnuppe[0] + Math.random() * (K.schnuppe[1] - K.schnuppe[0]);
      } else S.lauf += dt / K.schnuppeDauer;
      schnuppe.visible = S.lauf < 1; schnuppe.material.uniforms.uT.value = S.lauf;
      if (S.lauf >= 1) S.lauf = -1;
    },
  };
  return S;
}
