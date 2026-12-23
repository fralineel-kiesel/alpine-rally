// Frontscheibe im Cockpit bei Regen und Schneesturm (M13c): Tropfen oder Schnee auf dem Glas und die Scheibenwischer. Alles in einem
// Zeichenaufruf: Der Shader weiss für jede Stelle, wie lange der Wischer schon weg ist, dort sammeln sich langsam neue Tropfen.
// Form der Scheibe und Lage der Wischer kommen aus dem Innenraum jedes Autos (CONFIG.innenraum.autos: scheibe, wischer), darum passt
// es für alle. Trocken ist das Netz unsichtbar und die gemalten Wischer liegen wie immer. Schrauben: CONFIG.wetter.scheibe.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const V = 'attribute vec2 aOrt; varying vec2 vOrt; void main() { vOrt = aOrt; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const F = /* glsl */ `
  uniform vec4 uWischer[2]; uniform vec4 uTakt; uniform vec3 uHell; uniform vec3 uGummi; uniform float uSchnee; uniform float uFuell; uniform float uDeck; varying vec2 vOrt; // uTakt: Phase, Dauer, Zeit, Sekunden seit dem letzten Schwall
  float bayer(vec2 p) { vec2 a = floor(mod(p, 4.0)), b = floor(a * 0.5); a = mod(a, 2.0); return (fract(a.x * 0.5 + a.y * 0.75) * 16.0 + fract(b.x * 0.5 + b.y * 0.75) * 4.0 + 0.5) / 16.0; }
  float z(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // Tropfen in einem Raster der Grösse g: Deckung 0..1, y = oben hell / unten dunkel (wie eine kleine Linse)
  vec2 tropfen(vec2 p, float g, float alt, float nr) {
    vec2 c = floor(p / g), f = fract(p / g); float h = z(c + nr), r = 0.13 + 0.25 * z(c.yx + nr * 3.0);
    if (alt < h * uFuell) return vec2(0.0);
    vec2 m = vec2(0.3 + 0.4 * z(c + 7.0 + nr), 0.3 + 0.4 * z(c + 13.0 + nr)), d = (f - m) / r; float l = length(d); return l > 1.0 ? vec2(0.0) : vec2(1.0 - l * 0.35, d.y * 0.5 + 0.5);
  }
  void main() {
    float alt = 30.0, ra = bayer(gl_FragCoord.xy); vec3 farbe = vec3(0.0); float deck = 0.0;
    for (int i = 0; i < 2; i++) { // xy = Drehpunkt, z = Länge, w = Winkel ganz oben (0 = es gibt ihn nicht)
      vec4 w = uWischer[i]; if (w.w <= 0.0) continue;
      vec2 q = vOrt - w.xy; float l = length(q), a = atan(q.y, -q.x); if (a < -0.5) a += 6.2832;
      float jetzt = w.w * (0.5 - 0.5 * cos(6.28318 * uTakt.x / uTakt.y));
      if (l < w.z && l > 0.05) {
        float seit = a <= 0.0 || a >= w.w ? 30.0 : acos(clamp(1.0 - 2.0 * a / w.w, -1.0, 1.0)) * uTakt.y / 6.28318;
        if (seit < 29.0 && l > w.z * 0.14) { float ph = uTakt.x, v = ph >= uTakt.y - seit ? ph - uTakt.y + seit : ph >= seit ? ph - seit : ph + seit; alt = min(alt, v); }
        float quer = abs(sin(a - jetzt)) * l; // Gummi (aussen) und Arm (innen, dünner)
        if (cos(a - jetzt) > 0.0 && quer < (l > w.z * 0.22 ? 0.0085 : 0.005)) { farbe = uGummi * (sin(a - jetzt) > 0.0 ? 1.7 : 1.0); deck = 2.0; }
      }
    }
    if (deck < 1.5) {
      vec2 p = vOrt; if (alt > 29.0 && uSchnee < 0.5) p.y += uTakt.z * 0.05 * (0.4 + z(vec2(floor(p.x / 0.045), 3.0))); // (wo kein Wischer hinkommt, rinnt es)
      if (uSchnee > 0.5) {
        vec2 a = tropfen(p, 0.05, alt, 1.0), b = tropfen(p + 0.017, 0.028, alt * 0.8, 5.0); float d = max(a.x, b.x);
        if (alt > 29.0) d = max(d, 0.35 + 0.5 * z(floor(p / 0.02))); // (daneben bleibt der Schnee liegen)
        deck = d * 0.95; farbe = uHell * (0.85 + 0.3 * z(floor(p / 0.012)));
      } else {
        vec2 a = tropfen(p, 0.052, alt, 1.0), b = tropfen(p + 0.021, 0.029, alt, 5.0); vec2 t = a.x > 0.0 ? a : b;
        deck = t.x * uDeck; farbe = uHell * (t.y > 0.72 ? 1.75 : t.y > 0.4 ? 0.95 : 0.5);
      }
      // Schwall aus einer Pfütze: ein Film aus groben Klecksen, bis der Wischer darüber geht
      if (uTakt.w < 1.6 && alt > uTakt.w) { float s = z(floor(vec2(p.x / 0.03, (p.y - uTakt.w * 0.12) / 0.05))) * 0.6 + z(floor(p / 0.075)) * 0.4; if (s > 0.35 + uTakt.w * 0.4) { deck = max(deck, 0.8 * (1.0 - uTakt.w * 0.45)); farbe = mix(farbe, uHell * (0.7 + 0.6 * s), 0.8); } }
    }
    if (deck <= ra) discard;
    gl_FragColor = vec4(farbe, 1.0);
    #include <colorspace_fragment>
  }`;

// D = Eintrag des Autos (scheibe: unten/oben [Höhe, z, halbe Breite], wischer: ruhende Wischer [{ von, bis }])
export function baueScheibe(D) {
  const K = CONFIG.wetter.scheibe, [y0, z0, b0] = D.scheibe.unten, [y1, z1, b1] = D.scheibe.oben, hoch = Math.hypot(y1 - y0, z1 - z0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-b0, y0, z0, b0, y0, z0, b1, y1, z1, -b1, y1, z1], 3)); g.setAttribute('aOrt', new THREE.Float32BufferAttribute([-b0, 0, b0, 0, b1, hoch, -b1, hoch], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  // Drehpunkt = Anfang des ruhenden Wischers; er schwenkt so weit, wie das Blatt auf dem Glas bleibt
  const W = [0, 1].map((i) => { const w = (D.wischer || [])[i]; if (!w) return new THREE.Vector4(); const x = w.von[0], l = Math.abs(w.bis[0] - x), allein = D.wischer.length === 1;
    return new THREE.Vector4(x, K.fuss, Math.min(l * K.laenge, hoch * 0.97), (allein ? K.winkelAllein : x > 0.4 ? K.winkelAussen : K.winkel) * Math.PI / 180); });
  const u = { uWischer: { value: W }, uTakt: { value: new THREE.Vector4(0, K.dauer, 0, 99) }, uHell: { value: new THREE.Color() }, uGummi: { value: new THREE.Color(K.gummi) }, uSchnee: { value: 0 }, uFuell: { value: K.fuell }, uDeck: { value: K.deckung } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: F, side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  mesh.name = 'innenraum-scheibe'; mesh.renderOrder = 5; mesh.frustumCulled = false; mesh.visible = false; mesh.material.userData.eigen = true;
  const T = u.uTakt.value;
  return {
    mesh,
    // nass = sichtbar; farbe = so hell sind die Tropfen (Himmel); schnee: Flocken statt Tropfen; nachts: alles dunkler
    setze(nass, farbe, schnee, nachts) { mesh.visible = nass; if (!nass) return; u.uHell.value.copy(farbe).multiplyScalar(nachts ? K.nachts : 1); u.uGummi.value.set(K.gummi).multiplyScalar(nachts ? 0.12 : 1); u.uSchnee.value = schnee ? 1 : 0; u.uFuell.value = schnee ? K.fuellSchnee : K.fuell; T.w = 99; },
    schwall() { T.w = 0; },
    // jedes Bild: Ergebnis true, wenn der Wischer gerade umkehrt (Ton)
    bild(dt) { const v = T.x; T.x = (T.x + dt) % T.y; T.z = (T.z + dt) % 1000; T.w = Math.min(99, T.w + dt); return dt > 0 && (T.x < v || (v < T.y / 2 && T.x >= T.y / 2)); },
  };
}
