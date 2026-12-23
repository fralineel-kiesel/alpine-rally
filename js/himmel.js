// Sonne und Wolken (M13a): Pixel-Bilder am Himmel, aus Code gemalt, je Tageszeit eingefärbt (CONFIG.tageszeit.himmel, je Strecke
// überschreibbar im Satz unter "himmel"). Die Sonne steht genau in der Richtung des Lichts (und der Schatten) hinter den Bergen.
// Beide hängen am Himmel (welt.himmel) und wandern so mit der Kamera mit; die Wolken ziehen sehr langsam im Kreis.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall } from './util.js';
import { leinwand, setze, zuTextur } from './pixel.js';
import { baueNachthimmel, mondBild } from './nachthimmel.js'; // M13b

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const raster = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

// Sonne: rot = Scheibe (Mitte hell), grün = Hof (gerasterte Ringe nach aussen dünner); Farben kommen im Shader dazu
function sonnenBild() {
  const n = 72, l = leinwand(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
    if (r < 0.3) setze(l, x, y, [255, r < 0.24 ? 255 : 0, 0], 255); else {
      const h = Math.max(0, 1 - (r - 0.3) / 0.7), stufe = Math.floor(h * h * 5 + raster(x, y) * 0.9) / 5;
      setze(l, x, y, [0, 0, 255], Math.round(Math.min(1, stufe) * 150));
    }
  }
  const t = zuTextur(l, { mipmaps: false }); t.colorSpace = THREE.NoColorSpace; return t;
}
// Wolken: vier Formen untereinander, flacher Boden, bauschige Oberseite; Helligkeit in Stufen (oben hell, unten schattig)
const WB = 80, WH = 28, FORMEN = 4;
function wolkenBild(seed) {
  const l = leinwand(WB, WH * FORMEN), rnd = zufall(seed);
  for (let f = 0; f < FORMEN; f++) {
    const n = 6 + Math.floor(rnd() * 3), B = [];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, m = 1 - Math.abs(t * 2 - 1); B.push({ x: 8 + t * (WB - 16) + (rnd() - 0.5) * 5, y: WH - 6 - m * (3 + rnd() * 6), rx: 7 + m * 5 + rnd() * 3, ry: 4 + m * 5 + rnd() * 2 }); }
    for (let y = 0; y < WH; y++) for (let x = 0; x < WB; x++) {
      let oben = -9, drin = false;
      for (const b of B) { const dx = (x + 0.5 - b.x) / b.rx, dy = (y + 0.5 - b.y) / b.ry; if (dx * dx + dy * dy < 1) { drin = true; oben = Math.max(oben, -dy - dx * 0.25); } }
      if (y > WH - 4 - (raster(x, y) > 0.5 ? 1 : 0)) drin = false; // flacher Boden
      if (!drin) continue;
      const h = oben * 0.5 + 0.5 - (y / WH) * 0.55 + 0.35, st = h + (raster(x, y) - 0.5) * 0.22 > 0.62 ? 255 : h + (raster(x, y) - 0.5) * 0.22 > 0.34 ? 140 : 30;
      setze(l, x, y + f * WH, [st, st, st], 255);
    }
  }
  const t = zuTextur(l, { mipmaps: false }); t.colorSpace = THREE.NoColorSpace; return t;
}

const VERTEX = 'varying vec2 vUv; varying float vHoch; void main() { vUv = uv; vHoch = normal.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SONNE_F = `
uniform sampler2D uBild; uniform vec3 uMitte; uniform vec3 uRand; uniform vec3 uHof; uniform float uStaerke; varying vec2 vUv;
void main() { vec4 t = texture2D(uBild, vUv); if (t.a < 0.02) discard;
  gl_FragColor = vec4(t.r > 0.5 ? (t.g > 0.5 ? uMitte : uRand) : uHof, t.r > 0.5 ? 1.0 : t.a * uStaerke);
  #include <colorspace_fragment>
}`;
const WOLKEN_F = `
uniform sampler2D uBild; uniform vec3 uHell; uniform vec3 uDunkel; uniform vec3 uDunst; varying vec2 vUv; varying float vHoch;
void main() { vec4 t = texture2D(uBild, vUv); if (t.a < 0.5) discard;
  gl_FragColor = vec4(mix(mix(uDunkel, uHell, t.r), uDunst, vHoch), 1.0);
  #include <colorspace_fragment>
}`;

// Viereck am Himmel (Azimut, Höhe in Grad, Breite/Höhe in Grad, Abstand)
function viereck(pos, uv, idx, az, el, b, h, R, u0, v0, u1, v1, nor, dunst) {
  const A = az * Math.PI / 180, E = el * Math.PI / 180, m = [Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E)];
  const re = [Math.cos(A), 0, Math.sin(A)], ob = [-Math.sin(A) * Math.sin(E), Math.cos(E), Math.cos(A) * Math.sin(E)], hb = Math.tan(b * Math.PI / 360) * R, hh = Math.tan(h * Math.PI / 360) * R, n = pos.length / 3;
  for (const [x, y, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { for (let k = 0; k < 3; k++) pos.push(m[k] * R + re[k] * x * hb + ob[k] * y * hh); uv.push(u, v); nor.push(dunst, 0, 0); }
  idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
}
function geometrie(pos, uv, idx, nor) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

// M13c: Wolkendecke bei Regen und Schneesturm: eine ganze Kuppel mit ziehenden, gestuften und gerasterten Wolken, zum Horizont hin Dunst
const DECKE_V = 'varying vec3 vOrt; void main() { vOrt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const DECKE_F = `
uniform sampler2D uRauschen; uniform vec3 uHell; uniform vec3 uDunkel; uniform vec3 uDunst; uniform vec2 uZug; uniform float uBlitz; varying vec3 vOrt;
float bayer4(vec2 p) { vec2 a = floor(mod(p, 4.0)), b = floor(a * 0.5); a = mod(a, 2.0); return (fract(a.x * 0.5 + a.y * 0.75) * 16.0 + fract(b.x * 0.5 + b.y * 0.75) * 4.0 + 0.5) / 16.0; }
void main() { vec3 d = normalize(vOrt); if (d.y < -0.05) discard;
  vec2 p = d.xz / (max(d.y, 0.0) + 0.16) * ${(CONFIG.wetter.decke.gross * 0.1).toFixed(3)};
  float n = texture2D(uRauschen, p + uZug).r * 0.6 + texture2D(uRauschen, p * 2.7 - uZug * 1.6).r * 0.4;
  float st = floor(clamp((n - 0.3) * 2.4, 0.0, 1.0) * ${CONFIG.wetter.decke.stufen.toFixed(1)} + bayer4(gl_FragCoord.xy)) / ${CONFIG.wetter.decke.stufen.toFixed(1)};
  vec3 c = mix(mix(uDunkel, uHell, min(st, 1.0)), uDunst, 1.0 - smoothstep(0.02, 0.34, d.y));
  gl_FragColor = vec4(c + (vec3(0.42, 0.47, 0.6) * (0.35 + 0.65 * st)) * uBlitz, 1.0);
  #include <colorspace_fragment>
}`;
export function rauschTextur(seed, n = 64) { // nahtloses Wolken-Rauschen (Graustufen)
  const rnd = zufall(seed), w = new Float32Array(n * n), d = new Uint8Array(n * n * 4), gl = (t) => t * t * (3 - 2 * t);
  for (const [k, st] of [[4, 0.4], [8, 0.3], [16, 0.2], [32, 0.1]]) { const g = Float32Array.from({ length: k * k }, () => rnd()), G = (a, b) => g[(b % k) * k + (a % k)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / n * k, fy = y / n * k, i = Math.floor(fx), j = Math.floor(fy), u = gl(fx - i), v = gl(fy - j); w[y * n + x] += st * ((G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v); } }
  for (let i = 0; i < n * n; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(w[i] * 255), d[i * 4 + 3] = 255;
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function baueHimmel(welt, seed) {
  const K = CONFIG.tageszeit.wolken, R = CONFIG.kamera.sichtweite * 0.8, farbe = () => ({ value: new THREE.Color() });
  // Sonne: ein Viereck, wird je Zeit in die Lichtrichtung gedreht
  const p = [], u = [], i = [], n = [];
  viereck(p, u, i, 0, 0, 10, 10, R * 0.97, 0, 0, 1, 1, n, 0);
  const sonne = new THREE.Mesh(geometrie(p, u, i, n), new THREE.ShaderMaterial({
    uniforms: { uBild: { value: sonnenBild() }, uMitte: farbe(), uRand: farbe(), uHof: farbe(), uStaerke: { value: 1 } }, vertexShader: VERTEX, fragmentShader: SONNE_F, transparent: true, depthWrite: false,
  }));
  sonne.name = 'sonne'; sonne.renderOrder = -1; sonne.frustumCulled = false; sonne.material.userData.eigen = true;
  // Wolken: rundherum verteilt, verschieden gross und hoch, tief stehende verschwimmen im Dunst
  const wp = [], wu = [], wi = [], wn = [], rnd = zufall(seed);
  for (let k = 0; k < K.anzahl; k++) {
    const az = ((k + (rnd() - 0.5) * 0.7) / K.anzahl) * 360, el = K.hoehe[0] + (K.hoehe[1] - K.hoehe[0]) * rnd(), b = K.breite[0] + (K.breite[1] - K.breite[0]) * rnd(), f = Math.floor(rnd() * FORMEN), sp = rnd() < 0.5;
    viereck(wp, wu, wi, az, el, b, b * WH / WB * 1.05, R * 0.94, sp ? 1 : 0, 1 - (f + 1) / FORMEN, sp ? 0 : 1, 1 - f / FORMEN, wn, K.dunst * (1 - (el - K.hoehe[0]) / (K.hoehe[1] - K.hoehe[0])));
  }
  const wolken = new THREE.Mesh(geometrie(wp, wu, wi, wn), new THREE.ShaderMaterial({
    uniforms: { uBild: { value: wolkenBild(seed + 5) }, uHell: farbe(), uDunkel: farbe(), uDunst: farbe() }, vertexShader: VERTEX, fragmentShader: WOLKEN_F, depthWrite: false,
  }));
  wolken.name = 'wolken'; wolken.renderOrder = -0.9; wolken.frustumCulled = false; wolken.material.userData.eigen = true;
  welt.himmel.add(sonne, wolken);
  const zug = new THREE.Vector2(), decke = new THREE.Mesh(new THREE.SphereGeometry(R * 0.93, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.53), new THREE.ShaderMaterial({ // M13c
    uniforms: { uRauschen: { value: rauschTextur(seed + 9) }, uHell: farbe(), uDunkel: farbe(), uDunst: farbe(), uZug: { value: zug }, uBlitz: { value: 0 } }, vertexShader: DECKE_V, fragmentShader: DECKE_F, side: THREE.BackSide, depthWrite: false,
  }));
  decke.name = 'wolkendecke'; decke.renderOrder = -0.8; decke.frustumCulled = false; decke.material.userData.eigen = true; decke.visible = false; welt.himmel.add(decke);
  let gezeigt = true;
  const nacht = baueNachthimmel(welt, seed + 77), bildSonne = sonne.material.uniforms.uBild.value, bildMond = mondBild(); // M13b
  const vor = new THREE.Vector3(0, 0, -1), ziel = new THREE.Vector3(), M = new THREE.Matrix4(), hoch = new THREE.Vector3(0, 1, 0), null3 = new THREE.Vector3();
  return {
    sonne, wolken, nacht, decke,
    setze(satz) {
      const H = satz.himmel, su = sonne.material.uniforms, wo = wolken.material.uniforms;
      ziel.set(...satz.licht.sonneRichtung).normalize();
      M.lookAt(null3, ziel, hoch); sonne.quaternion.setFromRotationMatrix(M); // (Blick −z zur Sonne, aufrecht)
      sonne.scale.set(H.sonneGrad / 3, H.sonneGrad / 3, 1); // (Scheibe = 3 Grad vom 10-Grad-Bild)
      su.uBild.value = H.mond ? bildMond : bildSonne; nacht.setze(satz); // M13b: nachts steht dort der Mond
      su.uMitte.value.set(H.sonneMitte); su.uRand.value.set(H.sonneRand); su.uHof.value.set(H.hof); su.uStaerke.value = H.hofStaerke;
      wo.uHell.value.set(H.wolkeHell); wo.uDunkel.value.set(H.wolkeDunkel); wo.uDunst.value.set(satz.farben.dunst);
      sonne.visible = wolken.visible = gezeigt && !H.bedeckt; decke.visible = !!H.bedeckt; // M13c
      if (H.bedeckt) { const de = decke.material.uniforms; de.uHell.value.set(H.hell); de.uDunkel.value.set(H.dunkel); de.uDunst.value.set(satz.farben.dunst); }
    },
    blitz(b) { decke.material.uniforms.uBlitz.value = b; }, // M13c
    aktualisiere(dt, hoehe, blick) { if (decke.visible) { zug.x = (zug.x + dt * CONFIG.wetter.decke.tempo[0]) % 1; zug.y = (zug.y + dt * CONFIG.wetter.decke.tempo[1]) % 1; } wolken.rotation.y += dt * K.tempo; nacht.aktualisiere(dt, hoehe, blick); },
    zeige(an) { gezeigt = an; sonne.visible = wolken.visible = an && !decke.visible; nacht.zeige(an); },
  };
}
