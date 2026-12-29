// Lampen am Auto (M13b): die Lampenbatterie (vier runde Zusatzlampen auf einem Bügel vorne) und das Leuchten aller Lampen.
// Je ein Zeichenaufruf. Lage der Batterie je Auto: js/autos.js (batterie). Schrauben: CONFIG.scheinwerfer.lampen.
import * as THREE from 'three';
import { CONFIG } from './config.js';

export const lampenVon = (d) => (d.lampen || d.x.map((x) => [x, d.y, d.radius])).flatMap(([x, y, r, vor = 0]) => [[x, y, r, vor], [-x, y, r, vor]]);

// Batterie: Gehäuse (dunkel, nach hinten schmaler), Chromring, Glas; dazu der Bügel. Normales Spiellicht (Lambert)
export function baueBatterie(d) {
  const F = CONFIG.scheinwerfer.lampen.farben, pos = [], col = [], n = 12, f = (h) => new THREE.Color(h);
  const gehaeuse = f(F.gehaeuse), chrom = f(F.chrom), glas = f(F.glas), glasHell = f(F.glasHell), buegel = f(F.buegel);
  const tri = (a, b, c, k) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) col.push(k.r, k.g, k.b); };
  // (lampen, M15b: Liste [x, y, Radius, vor], jede auf beiden Seiten; sonst alle auf einer Höhe: x, y, radius)
  for (const [x, y, R, vor] of lampenVon(d)) {
    const z0 = d.z[0] + vor, z1 = d.z[1] + vor, P = (r, z, i) => { const w = (i / n) * Math.PI * 2; return [x + Math.cos(w) * r, y + Math.sin(w) * r, z]; };
    for (let i = 0; i < n; i++) {
      tri(P(R * 0.6, z0, i), P(R * 0.6, z0, i + 1), P(R, z1 - 0.03, i + 1), gehaeuse); tri(P(R * 0.6, z0, i), P(R, z1 - 0.03, i + 1), P(R, z1 - 0.03, i), gehaeuse); // Topf
      tri(P(R, z1 - 0.03, i), P(R, z1 - 0.03, i + 1), P(R * 0.88, z1, i + 1), chrom); tri(P(R, z1 - 0.03, i), P(R * 0.88, z1, i + 1), P(R * 0.88, z1, i), chrom); // Ring
      tri([x, y, z1 - 0.004], P(R * 0.88, z1 - 0.004, i), P(R * 0.88, z1 - 0.004, i + 1), i % 5 < 2 ? glasHell : glas);
      tri([x, y, z0], P(R * 0.6, z0, i + 1), P(R * 0.6, z0, i), gehaeuse);
    }
  }
  // Bügel: flache Stange unter den Lampen (buegel, M15b: [halbe Breite, Höhe]; fehlt = aus den Lampen gerechnet)
  const [bx, by] = d.buegel || [Math.max(...d.x) + d.radius * 0.8, d.y - d.radius], [za, zb] = d.z, q = [[-bx, by - 0.025, zb - 0.05], [bx, by - 0.025, zb - 0.05], [bx, by + 0.02, zb - 0.05], [-bx, by + 0.02, zb - 0.05]], h = q.map((p) => [p[0], p[1], za - 0.03]);
  const v = (a, b, c, e) => { tri(a, b, c, buegel); tri(a, c, e, buegel); };
  v(...q); v(q[3], q[2], h[2], h[3]); v(h[0], h[1], q[1], q[0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return [g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })];
}

// Leuchten: je Lampe ein Viereck zur Kamera, additiv, Kern hell, Hof in Stufen gerastert. aArt: 0 Scheinwerfer, 1 Batterie,
// 2 Rücklicht, 3 Rückfahrlicht. uGlut = Stärke je Art, uHof = Grösse des Hofs (m) je Art. Von hinten sieht man eine Lampe nicht.
const V = /* glsl */ `
  attribute vec4 aEcke; attribute vec2 aArt; uniform vec4 uGlut; uniform vec4 uHof; varying vec2 vP; varying vec2 vMass; varying float vHof; varying float vStark; varying float vArt;
  void main() {
    vec4 w = vec4(equal(vec4(aArt.x), vec4(0.0, 1.0, 2.0, 3.0))); vHof = dot(uHof, w); vArt = aArt.x; vMass = aEcke.zw;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize((modelViewMatrix * vec4(0.0, 0.0, aArt.y, 0.0)).xyz), k = normalize(-mv.xyz);
    vStark = dot(uGlut, w) * smoothstep(0.02, 0.3, dot(n, k));
    vP = aEcke.xy * (aEcke.zw + vHof);
    mv.xy += vP; mv.xyz += k * min(0.14, -mv.z * 0.3);
    gl_Position = vStark > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const F = /* glsl */ `
  uniform vec3 uVorne; uniform vec3 uHinten; varying vec2 vP; varying vec2 vMass; varying float vHof; varying float vStark; varying float vArt;
  float bayer(vec2 p) { vec2 a = floor(mod(p, 4.0)), b = floor(a * 0.5); a = mod(a, 2.0); return (fract(a.x * 0.5 + a.y * 0.75) * 16.0 + fract(b.x * 0.5 + b.y * 0.75) * 4.0 + 0.5) / 16.0; }
  void main() {
    float d = length(max(abs(vP) - vMass * 0.8, 0.0)) / (vHof + min(vMass.x, vMass.y) * 0.2);
    float h = clamp(1.0 - d, 0.0, 1.0); h = d <= 0.02 ? 1.0 : floor(h * h * 4.0 + bayer(gl_FragCoord.xy)) / 4.0 * 0.5;
    if (h * vStark <= 0.0) discard;
    gl_FragColor = vec4((vArt > 1.5 && vArt < 2.5 ? uHinten : uVorne) * h * vStark, 1.0);
    #include <colorspace_fragment>
  }`;
export function baueGlut(m) {
  const K = CONFIG.scheinwerfer.lampen, pos = [], ecke = [], art = [], idx = [];
  const dazu = (x, y, z, hb, hh, a) => { const n = pos.length / 3; for (const [ex, ey] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x, y, z); ecke.push(ex, ey, hb, hh); art.push(a, a < 2 ? 1 : -1); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const t of m.teile) {
    if (!t.licht || t.ohneGlut) continue;
    const a = t.licht === 'vorne' ? 0 : t.licht === 'hinten' ? 2 : 3;
    if (t.glut) for (const s of [1, -1]) dazu(s * t.glut[0], ...t.glut.slice(1), a); // (freie Form: glut = [x, y, z, halbe Breite, halbe Höhe])
    else if (t.art === 'scheibe') for (const s of t.spiegeln ? [1, -1] : [1]) dazu(s * t.mitte[0], t.mitte[1], t.mitte[2], t.radius, t.radius, a);
    else if (t.art === 'zylinder') dazu(t.mitte[0], t.mitte[1], t.mitte[2], t.radius, t.radius, a);
    else if (t.min) for (const s of t.spiegeln ? [1, -1] : [1]) dazu(s * (t.min[0] + t.max[0]) / 2, (t.min[1] + t.max[1]) / 2, a < 2 ? t.max[2] : t.min[2], (t.max[0] - t.min[0]) / 2, (t.max[1] - t.min[1]) / 2, a);
  }
  if (m.batterie) for (const [x, y, r, vor] of lampenVon(m.batterie)) dazu(x, y, m.batterie.z[1] + vor, r * 0.88, r * 0.88, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aEcke', new THREE.Float32BufferAttribute(ecke, 4)); g.setAttribute('aArt', new THREE.Float32BufferAttribute(art, 2)); g.setIndex(idx);
  const u = { uGlut: { value: new THREE.Vector4() }, uHof: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0.1) }, uVorne: { value: new THREE.Color(K.vorne) }, uHinten: { value: new THREE.Color(K.hintenGlut) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  mesh.name = 'auto-glut'; mesh.renderOrder = 2; mesh.frustumCulled = false;
  return {
    mesh, anzahl: idx.length / 6, stand: -1,
    // Stärke und Hof je Art; alles 0: unsichtbar (kein Zeichenaufruf)
    setze(g0, g1, g2, g3, h0, h1, h2, h3) { u.uGlut.value.set(g0, g1, g2, g3); u.uHof.value.set(h0, h1, h2, h3); const an = g0 + g1 + g2 + g3 > 0; if (mesh.visible !== an) mesh.visible = an; },
  };
}
