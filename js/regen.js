// Regen (M13c): Tropfen in der Luft, dazu schaltet dieses Modul Nässe und Glanz des Bodens. Trocken ist alles unsichtbar (kein
// Zeichenaufruf, keine Rechnung). Nur Aussehen, nie Fahrphysik (die steht in js/wetter.js). Schrauben: CONFIG.wetter.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall } from './util.js';
import { KEGEL } from './scheinwerfer.js';

// Tropfen: ein Würfel voller Striche wandert mit der Kamera mit. Jeder Strich zeigt entlang seiner Bewegung, von der fahrenden Kamera aus
// gesehen: im Stand fallen sie fast senkrecht, bei Tempo kommen sie schräg von vorn. Nachts sieht man sie fast nur im Licht der Lampen.
const TROPFEN_V = /* glsl */ `
  #include <fog_pars_vertex>
  uniform vec3 uMitte; uniform vec3 uBox; uniform vec3 uWeg; uniform vec3 uStrich; uniform vec2 uPixel; uniform float uBreit; attribute vec4 aTropfen; varying float vNah; varying vec2 vUv;
  void main() {
    vec3 w = aTropfen.xyz * uBox * 2.0 + uWeg * (0.85 + 0.3 * aTropfen.w); w = uMitte + mod(w - uMitte + uBox, uBox * 2.0) - uBox;
    vec4 a = viewMatrix * vec4(w, 1.0), b = viewMatrix * vec4(w - uStrich * (0.7 + 0.6 * aTropfen.w), 1.0);
    vec4 mvPosition = position.y > 0.0 ? b : a; vUv = position.xy;
    vec4 ca = projectionMatrix * a, cb = projectionMatrix * b; vNah = max(-a.z, -b.z);
    gl_Position = position.y > 0.0 ? cb : ca;
    if (min(-a.z, -b.z) < 0.35) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    else { // quer zum Strich verbreitern, nie schmaler als ein Bildpunkt
      vec2 d = (cb.xy / cb.w - ca.xy / ca.w) / uPixel; d = length(d) > 1e-4 ? normalize(d) : vec2(0.0, 1.0);
      float px = max(1.0, uBreit / (-mvPosition.z * uPixel.y) * 1.3); gl_Position.xy += vec2(-d.y, d.x) * position.x * px * uPixel * gl_Position.w;
    }
    #include <fog_vertex>
  }`;
const TROPFEN_F = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform vec3 uFarbe; uniform float uTag; uniform float uImLicht; uniform float uAb; uniform float uWeit; varying float vNah; varying vec2 vUv;
  void main() {
    if (vNah < uAb) discard; // (im Cockpit regnet es draussen)
    vec3 p = kegelOrt(); float ra = kegelRaster(), licht = 0.0;
    if (uKegel[0].w > 0.0) licht = min(1.0, kegelForm(p, 0.9, 1.0) * 3.5);
    vec3 warm = uKegel[4].rgb * licht * uImLicht; if (uKegel[9].x > 0.0) warm += lampenLicht(p, ra) * 0.5;
    float s = max(uTag, max(warm.r, warm.b) + uKegel[16].w * 0.5) * (0.55 + 0.45 * (1.0 - vUv.y)) * (1.0 - smoothstep(uWeit * 0.55, uWeit, vNah));
    if (s < ra * 0.9 + 0.06) discard;
    gl_FragColor = vec4(uFarbe * uTag * 1.4 + warm + uFarbe * uKegel[16].w * 0.4, 1.0);
    #include <colorspace_fragment>
  }`;
function baueTropfen(K, name) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3), rnd = zufall(7331), a = new Float32Array(K.anzahl * 4);
  for (let i = 0; i < a.length; i++) a[i] = rnd();
  g.setAttribute('position', b); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aTropfen', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = K.anzahl;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMitte: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...K.box) }, uWeg: { value: new THREE.Vector3() }, uStrich: { value: new THREE.Vector3() }, uPixel: { value: new THREE.Vector2(0.003, 0.005) },
      uBreit: { value: K.breit }, uFarbe: { value: new THREE.Color() }, uTag: { value: 0 }, uImLicht: { value: K.imLicht }, uAb: { value: 0 }, uWeit: { value: 20 } }]),
    vertexShader: TROPFEN_V, fragmentShader: TROPFEN_F, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  m.name = name; m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.material.userData.eigen = true; return m;
}

// teile: { lampen (js/scheinwerfer.js), sturm (true: diese Strecke bekommt Schnee statt Regen) }
export function baueRegen(szene, { lampen, sturm }) {
  const W = CONFIG.wetter, K = W.tropfen, tropfen = baueTropfen(K, 'regen-tropfen'), u = tropfen.material.uniforms; szene.add(tropfen);
  const alt = new Float64Array(3), tempo = new Float64Array(3); let da = false, zeit = 0; // (Lage und Tempo der Kamera)
  const S = {
    an: false, tropfen,
    // neue Tageszeit oder neues Wetter: satz = Look (js/tageszeit.js)
    setze(satz, z) {
      S.an = !!satz.nass; tropfen.visible = S.an; da = false; lampen.naesse = S.an && !sturm ? 1 : 0; lampen.blitz = 0;
      if (!S.an) return;
      const d = new THREE.Color(satz.himmel.hell), l = d.r * 0.2126 + d.g * 0.7152 + d.b * 0.0722;
      u.uFarbe.value.set(K.farbe).multiplyScalar(z === 'nacht' ? 0.25 : Math.min(1, 0.35 + l * 2.2)); u.uTag.value = z === 'nacht' ? 0.06 : K.hell;
      d.lerp(new THREE.Color(satz.farben.dunst), 0.5); KEGEL[80] = d.r; KEGEL[81] = d.g; KEGEL[82] = d.b; // (das spiegelt der nasse Boden)
    },
    // jedes Bild: dt = 0 in der Pause; innen = Sicht aus dem Cockpit, aussen = Kamera hinter oder über dem Auto
    aktualisiere(dt, kamera, breite, hoehe, innen, aussen = true) {
      if (!S.an) return;
      zeit += dt; KEGEL[71] = zeit % 1000;
      const p = kamera.position, k = Math.min(1, dt * 8);
      if (da && dt > 0) { let weit = 0; for (let i = 0; i < 3; i++) { const v = (p.getComponent(i) - alt[i]) / dt; weit = Math.max(weit, Math.abs(v)); tempo[i] += (v - tempo[i]) * k; } if (weit > 120) tempo.fill(0); } // (umgesetzt: kein Strich quer durchs Bild)
      alt[0] = p.x; alt[1] = p.y; alt[2] = p.z; da = true;
      const w = u.uWeg.value, s = u.uStrich.value, F = K.fall, B = u.uBox.value;
      // (nur bis zu einer Grenze zählen, sonst werden die Zahlen ungenau)
      w.x = (w.x + F[0] * dt) % (B.x * 40); w.y = (w.y + F[1] * dt) % (B.y * 40); w.z = (w.z + F[2] * dt) % (B.z * 40);
      s.x = (F[0] - tempo[0]) * K.dauer; s.y = (F[1] - tempo[1]) * K.dauer; s.z = (F[2] - tempo[2]) * K.dauer;
      const e = kamera.matrixWorld.elements, M = u.uMitte.value, vor = K.vor[aussen ? 1 : 0]; M.set(p.x - e[8] * vor, p.y - e[9] * vor * 0.5, p.z - e[10] * vor);
      u.uPixel.value.set(2 / breite, 2 / hoehe); u.uAb.value = innen ? 1.9 : 0.5; u.uWeit.value = vor + B.z;
    },
  };
  return S;
}
