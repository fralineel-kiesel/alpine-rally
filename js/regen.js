// Regen (M13c), Schneesturm und Sandsturm (M16a): Tropfen, Flocken oder Sandkörner in der Luft, dazu schaltet dieses Modul Nässe und Glanz des Bodens. Trocken ist alles unsichtbar (kein
// Zeichenaufruf, keine Rechnung). Nur Aussehen, nie Fahrphysik (die steht in js/wetter.js). Schrauben: CONFIG.wetter.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall } from './util.js';
import { KEGEL, nasseArt } from './scheinwerfer.js';

// Tropfen: ein Würfel voller Striche wandert mit der Kamera mit. Jeder Strich zeigt entlang seiner Bewegung, von der fahrenden Kamera aus
// gesehen: im Stand fallen sie fast senkrecht, bei Tempo kommen sie schräg von vorn. Nachts sieht man sie fast nur im Licht der Lampen.
const TROPFEN_V = /* glsl */ `
  #include <fog_pars_vertex>
  uniform vec3 uMitte; uniform vec3 uBox; uniform vec3 uWeg; uniform vec3 uStrich; uniform vec2 uPixel; uniform float uBreit; uniform float uRund; attribute vec4 aTropfen; varying float vNah; varying vec2 vUv;
  void main() {
    vec3 w = aTropfen.xyz * uBox * 2.0 + uWeg * (0.85 + 0.3 * aTropfen.w); w = uMitte + mod(w - uMitte + uBox, uBox * 2.0) - uBox;
    vec4 a = viewMatrix * vec4(w, 1.0), b = viewMatrix * vec4(w - uStrich * (0.7 + 0.6 * aTropfen.w), 1.0);
    vec4 mvPosition = position.y > 0.0 ? b : a; vUv = position.xy;
    vec4 ca = projectionMatrix * a, cb = projectionMatrix * b; vNah = max(-a.z, -b.z);
    gl_Position = position.y > 0.0 ? cb : ca;
    if (min(-a.z, -b.z) < 0.35) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    else { // quer zum Strich verbreitern, nie schmaler als ein Bildpunkt
      vec2 d = (cb.xy / cb.w - ca.xy / ca.w) / uPixel; d = length(d) > 1e-4 ? normalize(d) : vec2(0.0, 1.0);
      float px = clamp(uBreit / (-mvPosition.z * uPixel.y) * 1.3, 1.0, 5.0); gl_Position.xy += (vec2(-d.y, d.x) * position.x + d * (position.y - 0.5) * uRund) * px * uPixel * gl_Position.w;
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
      uBreit: { value: K.breit }, uRund: { value: K === CONFIG.wetter.flocken ? 1 : 0 }, uFarbe: { value: new THREE.Color() }, uTag: { value: 0 }, uImLicht: { value: K.imLicht }, uAb: { value: 0 }, uWeit: { value: 20 } }]),
    vertexShader: TROPFEN_V, fragmentShader: TROPFEN_F, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  m.name = name; m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.material.userData.eigen = true; return m;
}

// Sandschwaden (M16a): flache Sandwolken, die quer über Boden und Strasse treiben. Ein Zeichenaufruf, alles rechnet der Shader: Jede
// Wolke läuft in einem Feld um die Kamera im Kreis und folgt der Höhe und dem Gefälle der Strasse. Gerastert, man sieht immer durch.
const SCHWADEN_V = /* glsl */ `
  #include <fog_pars_vertex>
  uniform vec2 uMitte; uniform vec2 uWeg; uniform float uFeld; uniform vec3 uHang; uniform vec2 uHoch; uniform float uZeit; attribute vec4 aOrt; attribute vec2 aGross; varying vec2 vUv; varying float vDicht; varying float vNr;
  void main() {
    vec2 w = aOrt.xy * uFeld * 2.0 + uWeg * (0.75 + 0.5 * aOrt.z); w = uMitte + mod(w - uMitte + uFeld, uFeld * 2.0) - uFeld;
    float y = uHang.z + dot(w - uMitte, uHang.xy) + mix(uHoch.x, uHoch.y, aOrt.w) + sin(uZeit * 1.7 + aOrt.z * 40.0) * 0.15;
    vec4 mvPosition = viewMatrix * vec4(w.x, y, w.y, 1.0); float weit = length(w - uMitte) / uFeld;
    mvPosition.xy += position.xy * aGross; vUv = uv; vNr = aOrt.z; vDicht = (1.0 - smoothstep(0.6, 1.0, weit)) * smoothstep(4.0, 11.0, -mvPosition.z) * (0.65 + 0.35 * sin(uZeit * 0.9 + aOrt.w * 30.0));
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const SCHWADEN_F = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform vec3 uFarbe; uniform float uDicht; varying vec2 vUv; varying float vDicht; varying float vNr;
  float bayer(vec2 p) { vec2 a = floor(mod(p, 4.0)), b = floor(a * 0.5); a = mod(a, 2.0); return (fract(a.x * 0.5 + a.y * 0.75) * 16.0 + fract(b.x * 0.5 + b.y * 0.75) * 4.0 + 0.5) / 16.0; }
  void main() {
    vec2 p = vUv * 2.0 - 1.0; float oben = 0.35 + 0.4 * sin(vUv.x * 5.0 + vNr * 60.0) * sin(vUv.x * 11.0 + vNr * 17.0), form = (1.0 - p.x * p.x) * (1.0 - smoothstep(oben - 0.5, oben + 0.6, p.y));
    if (form * vDicht * uDicht <= bayer(gl_FragCoord.xy)) discard;
    gl_FragColor = vec4(uFarbe * (0.92 + 0.16 * vUv.y), 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
function baueSchwaden() {
  const K = CONFIG.wetter.schwaden, b = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), rnd = zufall(1616), ort = new Float32Array(K.zahl * 4), gross = new Float32Array(K.zahl * 2);
  for (let i = 0; i < K.zahl; i++) { for (let k = 0; k < 4; k++) ort[i * 4 + k] = rnd(); for (let k = 0; k < 2; k++) gross[i * 2 + k] = K.groesse[k][0] + (K.groesse[k][1] - K.groesse[k][0]) * rnd(); }
  g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); g.setAttribute('aOrt', new THREE.InstancedBufferAttribute(ort, 4)); g.setAttribute('aGross', new THREE.InstancedBufferAttribute(gross, 2)); g.instanceCount = K.zahl;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMitte: { value: new THREE.Vector2() }, uWeg: { value: new THREE.Vector2() }, uFeld: { value: K.feld }, uHang: { value: new THREE.Vector3() }, uHoch: { value: new THREE.Vector2(...K.hoch) }, uZeit: { value: 0 }, uFarbe: { value: new THREE.Color() }, uDicht: { value: K.dicht } }]),
    vertexShader: SCHWADEN_V, fragmentShader: SCHWADEN_F, fog: true, side: THREE.DoubleSide }));
  m.name = 'sand-schwaden'; m.frustumCulled = false; m.renderOrder = 3; m.visible = false; m.material.userData.eigen = true; return m;
}

// Pfützen: flache, unregelmässige Flecken fest auf der Strasse, alle in einem Netz (ein Zeichenaufruf). Reine Deko, nie ein Hindernis
function bauePfuetzen({ strecke: S, netz, welt }) {
  const K = CONFIG.wetter.pfuetzen, rnd = zufall(K.seed), liste = [], pos = [], nor = [], col = [], idx = [], von = ([a, b]) => a + (b - a) * rnd(), c = new THREE.Color();
  for (let s = S.startS + K.frei; s < S.zielS - K.frei; s += von(K.abstand)) {
    const i = Math.round(s), hb = netz.halbBei(i), laenge = von(K.laenge), breite = von(K.breite), lat = (rnd() * 2 - 1) * Math.max(0, hb - breite - 0.25), w = Array.from({ length: 14 }, () => 0.72 + rnd() * 0.36);
    if ((S.sprungZonen || []).some((z) => s > (z.von ?? z.kante - 60) - K.frei * 0.3 && s < (z.landeBis ?? z.kante + 60))) continue;
    const x = S.px[i] - S.tz[i] * lat, z = S.pz[i] + S.tx[i] * lat, b0 = welt.bodenBei(x, z); if (b0.art === 'gras' || b0.art === 'bankett' || b0.art === 'tiefschnee') continue;
    const n = pos.length / 3; c.set(b0.art === 'asphalt' ? K.farbe : K.farbeErde); let eben = true;
    const punkt = (a, b) => { const px = x + S.tx[i] * a - S.tz[i] * b, pz = z + S.tz[i] * a + S.tx[i] * b, h = welt.bodenBei(px, pz).h; if (Math.abs(h - b0.h) > 0.9) eben = false; pos.push(px, h + 0.012, pz); nor.push(0, 1, 0); col.push(c.r, c.g, c.b); };
    punkt(0, 0); for (let r = 1; r <= 2; r++) for (let k = 0; k < 14; k++) { const u = (k / 14) * Math.PI * 2; punkt(Math.cos(u) * laenge * w[k] * r / 2, Math.sin(u) * breite * w[k] * r / 2); }
    if (!eben) { pos.length = n * 3; nor.length = n * 3; col.length = n * 3; continue; }
    for (let k = 0; k < 14; k++) { const a = 1 + k, b = 1 + (k + 1) % 14; idx.push(n, n + b, n + a, n + a, n + b, n + 14 + b, n + a, n + 14 + b, n + 14 + a); }
    liste.push({ s, x, z, y: b0.h, tx: S.tx[i], tz: S.tz[i], a: laenge * 0.9, b: breite * 0.9, erde: b0.art !== 'asphalt', drin: false });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, nasseArt(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 3));
  m.name = 'pfuetzen'; m.visible = false; return { mesh: m, liste };
}

// teile: { lampen (js/scheinwerfer.js), strecke, netz, welt, art ('regen', 'schneesturm' oder 'sandsturm') }
export function baueRegen(szene, { lampen, art, strecke, netz, welt, himmel }) {
  const sturm = art !== 'regen', sand = art === 'sandsturm', schwaden = sand ? baueSchwaden() : null; if (schwaden) szene.add(schwaden);
  const W = CONFIG.wetter, K = sand ? W.sandkoerner : sturm ? W.flocken : W.tropfen, tropfen = baueTropfen(K, sand ? 'sandsturm-koerner' : sturm ? 'schneesturm-flocken' : 'regen-tropfen'), u = tropfen.material.uniforms; szene.add(tropfen);
  const pfuetzen = sturm ? null : bauePfuetzen({ strecke, netz, welt }); if (pfuetzen) szene.add(pfuetzen.mesh);
  // Laufende Werte in einem Zahlenfeld (so legt der Browser je Bild nichts Neues an): 0 Rest dieser Böe, 1 Ziel, 2 Böe jetzt, 3 Sekunden bis zum
  // nächsten Blitz, 4 seit dem letzten, 5 bis zum Donner, 6 Zeit
  const Z = new Float64Array([0, 0, 0, 30, 99, -1, 0]); let nachts = false;
  const alt = new Float64Array(3), tempo = new Float64Array(3); let da = false; // (Lage und Tempo der Kamera)
  const S = {
    an: false, tropfen, pfuetzen, schwaden, blitze: 0, get boe() { return Z[2]; }, // (boe: so stark weht es gerade, 0..1)
    // Neue Fahrt: der erste Blitz kommt frühestens nach gewitter.ruhe Sekunden
    start() { const G = W.gewitter; Z[3] = G.ruhe + Math.random() * (G.alle[1] - G.ruhe); Z[4] = 99; Z[5] = -1; lampen.blitz = 0; himmel().blitz(0); },
    // Gewitter, jedes Bild (dt = 0 in der Pause). Ein Aufleuchten, das weich ausklingt, kein Flackern. Ergebnis: true = jetzt donnert es
    gewitter(dt) {
      const G = W.gewitter; if (!S.an || sturm || !G.an) return false;
      Z[3] -= dt; if (Z[3] <= 0) { Z[3] = G.alle[0] + Math.random() * (G.alle[1] - G.alle[0]); Z[4] = 0; Z[5] = G.donner[0] + Math.random() * (G.donner[1] - G.donner[0]); S.blitze++; }
      if (Z[4] < 9) { const [an, aus] = G.dauer, h = Z[4] < an ? Z[4] / an : Math.exp(-(Z[4] - an) * 3 / aus), n = nachts ? 'nacht' : 'sonst'; Z[4] += dt; const x = h < 0.02 ? 0 : h; if (!x && Z[4] > an) Z[4] = 99; lampen.blitz = x * G.land[n]; himmel().blitz(x * G.himmel[n]); }
      if (Z[5] < 0) return false; Z[5] -= dt; return Z[5] < 0;
    },
    // Fährt ein Vorderrad gerade in eine Pfütze hinein? Ergebnis: die Pfütze oder null (jede nur einmal je Durchfahrt)
    inPfuetze(x, z, richtung, s) {
      if (!S.an || !pfuetzen) return null;
      const fx = Math.sin(richtung), fz = Math.cos(richtung); let neu = null;
      for (let i = 0; i < pfuetzen.liste.length; i++) { const p = pfuetzen.liste[i]; if (p.s < s - 12 || p.s > s + 12) { p.drin = false; continue; }
        let da = false; for (let r = -1; r <= 1 && !da; r += 2) { const dx = x + fx * 1.25 + fz * 0.72 * r - p.x, dz = z + fz * 1.25 - fx * 0.72 * r - p.z, a = (dx * p.tx + dz * p.tz) / p.a, b = (dz * p.tx - dx * p.tz) / p.b; da = a * a + b * b < 1; }
        if (da && !p.drin) neu = p; p.drin = da; }
      return neu;
    },
    // neue Tageszeit oder neues Wetter: satz = Look (js/tageszeit.js)
    setze(satz, z) {
      S.an = !!satz.nass; tropfen.visible = S.an; if (schwaden) schwaden.visible = S.an; if (pfuetzen) pfuetzen.mesh.visible = S.an; da = false; lampen.naesse = S.an && !sturm ? 1 : 0; lampen.blitz = 0; himmel().blitz(0); Z[4] = 99; Z[5] = -1; nachts = z === 'nacht';
      if (!S.an) return;
      const d = new THREE.Color(satz.himmel.hell), l = d.r * 0.2126 + d.g * 0.7152 + d.b * 0.0722;
      u.uFarbe.value.set(K.farbe).multiplyScalar(z === 'nacht' ? 0.25 : Math.min(1, 0.35 + l * 2.2)); u.uTag.value = z === 'nacht' ? 0.06 : K.hell;
      if (schwaden) schwaden.material.uniforms.uFarbe.value.set(satz.farben.dunst).lerp(new THREE.Color(W.schwaden.farbe), z === 'nacht' ? 0.02 : 0.5).multiplyScalar(z === 'nacht' ? 1.3 : z === 'abend' ? 0.8 : 1);
      d.lerp(new THREE.Color(satz.farben.dunst), 0.5); KEGEL[80] = d.r; KEGEL[81] = d.g; KEGEL[82] = d.b; // (das spiegelt der nasse Boden)
    },
    // jedes Bild: dt = 0 in der Pause; innen = Sicht aus dem Cockpit, aussen = Kamera hinter oder über dem Auto
    // hang (nur Sandsturm): [Gefälle x, Gefälle z, Höhe der Strasse unter der Kamera]
    aktualisiere(dt, kamera, breite, hoehe, innen, aussen = true, hang = null) {
      if (!S.an) return;
      Z[6] += dt; KEGEL[71] = Z[6] % 1000;
      const p = kamera.position, k = Math.min(1, dt * 8);
      if (da && dt > 0) { let weit = 0; for (let i = 0; i < 3; i++) { const v = (p.getComponent(i) - alt[i]) / dt; weit = Math.max(weit, Math.abs(v)); tempo[i] += (v - tempo[i]) * k; } if (weit > 120) tempo.fill(0); } // (umgesetzt: kein Strich quer durchs Bild)
      alt[0] = p.x; alt[1] = p.y; alt[2] = p.z; da = true;
      const w = u.uWeg.value, s = u.uStrich.value, F = K.fall, B = u.uBox.value;
      if (K.boe && dt > 0) { Z[0] -= dt; if (Z[0] <= 0) { Z[0] = K.boe.alle[0] + Math.random() * (K.boe.alle[1] - K.boe.alle[0]); Z[1] = Z[1] > 0.5 ? Math.random() * 0.35 : 0.6 + Math.random() * 0.4; } Z[2] += (Z[1] - Z[2]) * Math.min(1, dt * 1.6); }
      const wind = K.boe ? K.boe.wind[0] + (K.boe.wind[1] - K.boe.wind[0]) * Z[2] : 1;
      // (nur bis zu einer Grenze zählen, sonst werden die Zahlen ungenau)
      w.x = (w.x + F[0] * wind * dt) % (B.x * 40); w.y = (w.y + F[1] * dt) % (B.y * 40); w.z = (w.z + F[2] * wind * dt) % (B.z * 40);
      s.x = (F[0] * wind - tempo[0]) * K.dauer; s.y = (F[1] - tempo[1]) * K.dauer; s.z = (F[2] * wind - tempo[2]) * K.dauer;
      if (schwaden) { const q = schwaden.material.uniforms, T = W.schwaden.tempo, F2 = W.schwaden.feld * 40; q.uZeit.value = Z[6] % 1000; q.uMitte.value.set(p.x, p.z); q.uWeg.value.set((q.uWeg.value.x + F[0] * wind * T * dt) % F2, (q.uWeg.value.y + F[2] * wind * T * dt) % F2); if (hang) q.uHang.value.set(hang[0], hang[1], hang[2]); }
      const e = kamera.matrixWorld.elements, M = u.uMitte.value, vor = K.vor[aussen ? 1 : 0]; M.set(p.x - e[8] * vor, p.y - e[9] * vor * 0.5, p.z - e[10] * vor);
      u.uPixel.value.set(2 / breite, 2 / hoehe); u.uAb.value = innen ? 1.9 : aussen ? 2.2 : 1.3; u.uWeit.value = vor + B.z;
    },
  };
  return S;
}
