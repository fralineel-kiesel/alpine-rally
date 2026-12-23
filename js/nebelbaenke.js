// Nebelbänke (M13a): liegende Schwaden in Tälern und über Seen, je Tageszeit (Streckendatei tageszeiten.<zeit>.nebelbaenke).
// Jede Bank besteht aus drei liegenden Lagen; wo das Gelände höher ist, laufen sie weich aus. Ein Zeichenaufruf für alle.
// Dazu Bodennebel: zwei dünne Lagen dicht über den Wiesen neben der Strecke, in Flecken.
// WICHTIG (Bestzeiten sind gemeinsam): Nebel liegt nur neben und unter der Strasse. Bis "strasseFrei" Meter neben jeder Strasse
// ist er ganz weg. Zusätzlich werden beim Bauen alle Sichtlinien vom Auto zur Strasse voraus (bis sichtBis m, samt Rand mit den
// Schildern) gerechnet: Nebel, der eine davon berühren würde, fällt weg. tools/m13a-test.mjs (n) prüft das Bild für Bild.
//   orte: [{ s, lat (m neben der Strasse, + = rechts), laenge, breite, oben (Oberkante gegen die Strasse bei s), dicke,
//            von, bis (freiwillig: nur sichtbar, solange das Auto zwischen diesen Streckenmetern ist) }]
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall, glatt, fbm } from './util.js';

const VERTEX = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
attribute vec2 aStaerke; // x: Rand, Gelände und Strasse (fest), y: 1 = Bodennebel (auch von unten zu sehen)
attribute vec2 aBereich;
uniform float uS;
varying float vStaerke;
varying vec3 vWelt;
void main() {
  vWelt = position;
  float an = smoothstep(aBereich.x - 60.0, aBereich.x + 60.0, uS) * (1.0 - smoothstep(aBereich.y - 60.0, aBereich.y + 60.0, uS));
  float ueber = cameraPosition.y - position.y; // Bänke sieht man nur von oben (nie als Scheibe über sich)
  vStaerke = aStaerke.x * an * mix(smoothstep(0.8, 5.0, ueber), smoothstep(0.1, 0.9, abs(ueber)), aStaerke.y);
  vec4 mvPosition = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAGMENT = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uRauschen;
uniform vec3 uFarbe;
uniform float uDichte;
uniform float uZeit;
varying float vStaerke;
varying vec3 vWelt;
void main() {
  if (vStaerke < 0.01) discard;
  vec2 p = floor(vWelt.xz / 1.5) * 1.5; // Pixel-Look: Stufen von 1.5 m
  float n = texture2D(uRauschen, p / 210.0 + vec2(uZeit * 0.0021, vWelt.y * 0.013)).r * 0.65 + texture2D(uRauschen, p / 67.0 - vec2(uZeit * 0.004, 0.0)).r * 0.35;
  float a = vStaerke * uDichte * smoothstep(0.28, 0.66, n + vStaerke * 0.22) * smoothstep(10.0, 34.0, distance(vWelt, cameraPosition));
  a = floor(a * 7.0 + 0.5) / 7.0;
  if (a <= 0.0) discard;
  gl_FragColor = vec4(uFarbe, a);
  KEGEL_DAZU(uFarbe, uFarbe, 1.0) // M13b: Scheinwerfer
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

function rauschTextur() {
  const n = 64, rnd = zufall(77), wert = new Float32Array(n * n), d = new Uint8Array(n * n * 4);
  for (const [k, st] of [[8, 0.55], [16, 0.3], [32, 0.15]]) {
    const g = Float32Array.from({ length: k * k }, () => rnd());
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = (x / n) * k, fy = (y / n) * k, i = Math.floor(fx), j = Math.floor(fy), u = glatt(0, 1, fx - i), v = glatt(0, 1, fy - j), G = (a, b) => g[(b % k) * k + (a % k)];
      wert[y * n + x] += st * ((G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v);
    }
  }
  for (let i = 0; i < n * n; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = wert[i] * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export function baueNebelbaenke(szene, strecke, welt, netz) {
  const K = CONFIG.tageszeit.nebelbaenke;
  let mesh = null, gebaut = null, zeit = 0;
  const q = {};
  const strasse = (x, z) => { let a = strecke.abfrage(x, z, q).abstand; if (netz) a = Math.min(a, netz.stummelAbstand(x, z, 60)); return a; };
  // Sichtlinien: je Feld (raster m) die tiefste Linie von den Augen (tiefste Kamera, 0.9 m) zur Strasse und ihrem Rand voraus
  let sicht = null;
  function sichtlinien() {
    if (sicht) return sicht;
    const R = K.raster, m = new Map(), key = (x, z) => Math.floor(x / R) * 100003 + Math.floor(z / R);
    for (let s = 5; s < strecke.laenge - 25; s += 12) {
      const a = strecke.punktBei(s), ay = a.h + 0.9;
      for (let d = 24; d <= K.sichtBis; d += 12) {
        const b = strecke.punktBei(Math.min(strecke.laenge - 1, s + d));
        for (const lat of [-9, 0, 9]) {
          const bx = b.x - b.tz * lat, bz = b.z + b.tx * lat, n = Math.ceil(Math.hypot(bx - a.x, bz - a.z) / (R * 0.6));
          for (let k = 1; k <= n; k++) { const t = k / n, kk = key(a.x + (bx - a.x) * t, a.z + (bz - a.z) * t), y = ay + (b.h + 0.1 - ay) * t, alt = m.get(kk); if (alt === undefined || y < alt) m.set(kk, y); }
        }
      }
    }
    return (sicht = { m, key, R });
  }
  // 1 = darf hier Nebel sein, 0 = läge in einer Sichtlinie (auch die Nachbarfelder zählen)
  function frei(x, z, y) {
    const { m, key, R } = sichtlinien();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const h = m.get(key(x + i * R, z + j * R)); if (h !== undefined && y > h - 0.8) return 0; }
    return 1;
  }
  // grosse, gedehnte Felder (Aussenseite von Kurven): auch dazwischen prüfen
  function feldFrei(pos, a, b, c, d) {
    const X = (i) => pos[i * 3], Y = (i) => pos[i * 3 + 1], Z = (i) => pos[i * 3 + 2], gross = Math.max(Math.hypot(X(a) - X(d), Z(a) - Z(d)), Math.hypot(X(b) - X(c), Z(b) - Z(c)));
    const n = Math.ceil(gross / K.raster);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const u = i / n, v = j / n, m = (F) => (F(a) * (1 - u) + F(b) * u) * (1 - v) + (F(c) * (1 - u) + F(d) * u) * v;
      if (!frei(m(X), m(Z), m(Y))) return false;
    }
    return true;
  }
  function baue(N) {
    const pos = [], st = [], ber = [], idx = [];
    if (N.boden) { // Bodennebel: Streifen links und rechts der Strecke, der dem Gelände folgt, nur in Flecken
      const B = N.boden, nq = Math.ceil((B.breite - K.strasseFrei) / K.raster), ns = Math.floor((strecke.laenge - 20) / K.raster);
      for (const seite of [-1, 1]) for (const hoch of B.hoehe) {
        const ab = pos.length / 3;
        for (let i = 0; i <= ns; i++) {
          const p = strecke.punktBei(10 + i * K.raster);
          for (let j = 0; j <= nq; j++) {
            const lat = seite * (K.strasseFrei + j * K.raster), x = p.x - p.tz * lat, z = p.z + p.tx * lat, bo = welt.gelaendeHoehe(x, z), y = bo + hoch;
            const fleck = glatt(1 - B.anteil, 1 - B.anteil + 0.12, fbm(x / 85, z / 85, 313) * 0.5 + 0.25 + 0.5 * fbm(x / 38, z / 38, 99) * 0.5), a = strecke.abfrage(x, z, q).abstand;
            // (in Kurven überdecken sich die Streifen: nur das Feld, das wirklich zu dieser Stelle gehört)
            const eigen = Math.abs(a - Math.abs(lat)) < K.raster * 0.8 ? 1 : 0;
            const s = fleck > 0 && eigen ? fleck * (1 - glatt(0.7, 1, j / nq)) * glatt(K.strasseFrei - 1, K.strasseFrei + 12, strasse(x, z)) * frei(x, z, y) : 0;
            pos.push(x, y, z); st.push(s, 1); ber.push(-1e5, 1e5);
          }
        }
        for (let i = 0; i < ns; i++) for (let j = 0; j < nq; j++) {
          const a = ab + i * (nq + 1) + j, b = a + 1, c = a + nq + 1, d = c + 1;
          if (st[a * 2] + st[b * 2] + st[c * 2] + st[d * 2] > 0 && feldFrei(pos, a, b, c, d)) idx.push(a, c, b, b, c, d);
        }
      }
    }
    for (const o of N.orte) {
      const p = strecke.punktBei(o.s), mx = p.x - p.tz * o.lat, mz = p.z + p.tx * o.lat, oben = p.h + o.oben, dicke = o.dicke ?? 5;
      const nl = Math.max(8, Math.min(40, Math.round(o.laenge / K.raster))), nb = Math.max(6, Math.min(40, Math.round(o.breite / K.raster)));
      for (const lage of [0.8, 0.4, 0]) { // von unten nach oben (hinten nach vorn gemischt)
        const y = oben - dicke * lage, ab = pos.length / 3;
        for (let j = 0; j <= nb; j++) for (let i = 0; i <= nl; i++) {
          const u = (i / nl) * 2 - 1, v = (j / nb) * 2 - 1, x = mx + p.tx * u * o.laenge / 2 - p.tz * v * o.breite / 2, z = mz + p.tz * u * o.laenge / 2 + p.tx * v * o.breite / 2;
          const r = Math.sqrt(u * u + v * v), rand = 1 - glatt(0.45, 1, r);
          const s = rand > 0 ? rand * glatt(0.1, 3, y - welt.gelaendeHoehe(x, z)) * glatt(K.strasseFrei, K.strasseFrei + 14, strasse(x, z)) * frei(x, z, y) : 0;
          pos.push(x, y, z); st.push(s, 0); ber.push(o.von ?? -1e5, o.bis ?? 1e5);
        }
        for (let j = 0; j < nb; j++) for (let i = 0; i < nl; i++) {
          const a = ab + j * (nl + 1) + i, b = a + 1, c = a + nl + 1, d = c + 1;
          if (st[a * 2] + st[b * 2] + st[c * 2] + st[d * 2] > 0 && feldFrei(pos, a, b, c, d)) idx.push(a, c, b, b, c, d);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aStaerke', new THREE.Float32BufferAttribute(st, 2));
    g.setAttribute('aBereich', new THREE.Float32BufferAttribute(ber, 2));
    g.setIndex(idx);
    return g;
  }
  const S = {
    an: false, get mesh() { return mesh; }, dreiecke: 0,
    setze(satz) {
      const N = satz.nebelbaenke;
      S.an = !!N;
      if (mesh) mesh.visible = S.an;
      if (!N) return;
      if (gebaut !== N) {
        if (mesh) mesh.geometry.dispose();
        const geo = baue(N);
        if (!mesh) {
          const mat = new THREE.ShaderMaterial({
            uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uRauschen: { value: null }, uFarbe: { value: new THREE.Color() }, uDichte: { value: 0 }, uZeit: { value: 0 }, uS: { value: 0 } }]),
            vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
          });
          mat.uniforms.uRauschen.value = rauschTextur(); mat.userData.eigen = true;
          mesh = new THREE.Mesh(geo, mat); mesh.name = 'nebelbaenke'; mesh.frustumCulled = false; mesh.renderOrder = 2;
          szene.add(mesh);
        } else mesh.geometry = geo;
        gebaut = N; S.dreiecke = geo.index.count / 3;
      }
      mesh.visible = true;
      mesh.material.uniforms.uFarbe.value.set(N.farbe); mesh.material.uniforms.uDichte.value = N.dichte;
    },
    // jedes Bild: zieht langsam (dt = 0 in der Pause), s = Streckenmeter des Autos
    aktualisiere(dt, s) {
      if (!S.an) return;
      zeit += dt; mesh.material.uniforms.uZeit.value = zeit; mesh.material.uniforms.uS.value = s;
    },
  };
  return S;
}
