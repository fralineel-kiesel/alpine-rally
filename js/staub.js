// Staub auf Schotter (Meilenstein 3a): helle Wölkchen hinter den Hinterrädern.
// Seit M3b auch auf dem Wiesenweg: dunkler, erdig und schwächer (Farbe und Stärke je Belag: staub.belaege).
// Stärker beim Driften, mit Handbremse und beim Anfahren mit viel Gas, schwach bei ruhiger
// Fahrt, nie auf Asphalt. Höchstens staub.max Wölkchen gleichzeitig (fester Vorrat, der immer
// wieder benutzt wird: kein Speichermüll pro Bild), ein Zeichenaufruf (instanziert).
// Die Wölkchen sind gerastert durchscheinend (Pixelmuster), damit sie zum Pixel-Look passen
// und die Sicht nicht verdecken. Werte: config.js, Block "staub".

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall, mische, begrenze } from './util.js';

const VERTEX = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  attribute vec4 aWolke;     // x, y, z, Grösse (0 = aus)
  attribute float aDichte;   // 0..1
  attribute vec3 aFarbe;     // Farbe je Wölkchen (je Belag, M3b)
  varying vec2 vUv;
  varying float vDichte;
  varying vec3 vFarbe;
  void main() {
    vUv = uv;
    vDichte = aDichte;
    vFarbe = aFarbe;
    // Billboard: Ecke in Kamera-Richtung aufspannen
    vec4 mvPosition = viewMatrix * vec4(aWolke.xyz, 1.0);
    mvPosition.xy += position.xy * aWolke.w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  varying vec2 vUv;
  varying float vDichte;
  varying vec3 vFarbe;
  // 4x4-Raster (Bayer): je nach Dichte werden mehr oder weniger Pixel gezeichnet
  float raster(vec2 p) {
    vec2 q = mod(floor(p), 4.0);
    float i = q.x + q.y * 4.0;
    if (i < 0.5) return 0.0;   if (i < 1.5) return 8.0;  if (i < 2.5) return 2.0;  if (i < 3.5) return 10.0;
    if (i < 4.5) return 12.0;  if (i < 5.5) return 4.0;  if (i < 6.5) return 14.0; if (i < 7.5) return 6.0;
    if (i < 8.5) return 3.0;   if (i < 9.5) return 11.0; if (i < 10.5) return 1.0; if (i < 11.5) return 9.0;
    if (i < 12.5) return 15.0; if (i < 13.5) return 7.0; if (i < 14.5) return 13.0; return 5.0;
  }
  uniform float uNah;
void main() {
  if (1.0 / gl_FragCoord.w < uNah) discard; // M12a.2: im Cockpit kein Staub im Innenraum (näher als uNah Meter; 0 = alles zeigen)
    vec2 d = vUv - 0.5;
    float r = length(d) * 2.0;
    // weiche, leicht wolkige Form: in der Mitte dichter
    float form = clamp(1.0 - r, 0.0, 1.0);
    float dichte = vDichte * form * (1.2 + 0.25 * sin(vUv.x * 13.0 + vUv.y * 7.0));
    if (dichte * 16.0 <= raster(gl_FragCoord.xy) + 0.5) discard;
    gl_FragColor = vec4(vFarbe * (0.92 + 0.12 * (1.0 - r)), 1.0);
    KEGEL_DAZU(vFarbe * uKegel[6].rgb * 0.6, vFarbe * uKegel[6].rgb * uKegel[18].rgb, uKegel[19].z) // M13b: Scheinwerfer (vFarbe enthält schon das Licht, darum weniger)
    // nachts sieht man Staub nur, wo Licht hinfällt (Kegel, Rücklicht, Lampen): sonst dünnt ihn das Raster aus
    if (uKegel[9].x > 0.0 && dot(gl_FragColor.rgb, vec3(0.5)) * 34.0 < raster(gl_FragCoord.xy) + 0.8) discard;
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

// (c, name: M13c, dieselben Wölkchen als Gischt bei Regen, CONFIG.wetter.gischt)
export function baueStaub(szene, c = CONFIG.staub, name = 'staub') {
  const N = c.max;
  const rnd = zufall(c.seed);
  // Vorrat: Position, Tempo, Alter, Lebensdauer, Startgrösse
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
  const vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
  const alter = new Float32Array(N).fill(1e9), leben = new Float32Array(N).fill(1), staerke = new Float32Array(N), gross = new Float32Array(N).fill(1); // (gross: M16a, je Wölkchen mal die Grösse)
  let naechster = 0, guthaben = 0;

  const basis = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = basis.index;
  geo.setAttribute('position', basis.attributes.position);
  geo.setAttribute('uv', basis.attributes.uv);
  const wolke = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  const dichte = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  const farbeAttr = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  wolke.setUsage(THREE.DynamicDrawUsage);
  dichte.setUsage(THREE.DynamicDrawUsage);
  farbeAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aWolke', wolke);
  geo.setAttribute('aDichte', dichte);
  geo.setAttribute('aFarbe', farbeAttr);
  geo.instanceCount = N;
  const l = CONFIG.licht;
  const licht = new THREE.Color(l.umgebungFarbe).multiplyScalar(l.umgebungStaerke).add(new THREE.Color(l.sonneFarbe).multiplyScalar(l.sonneStaerke * 0.5));
  // Farbe (schon mit Licht) und Stärke je Belag; ohne Angabe gilt staub.farbe und Stärke 1
  const jeBelag = {};
  for (const [belag, b] of Object.entries(c.belaege || { schotter: {} })) {
    jeBelag[belag] = { farbe: new THREE.Color(b.farbe || c.farbe).multiply(licht), staerke: b.staerke ?? 1, ruhig: b.ruhig ?? c.ruhig, gross: b.gross ?? 1 };
  }
  const standard = jeBelag.schotter || { farbe: new THREE.Color(c.farbe).multiply(licht), staerke: 1, ruhig: c.ruhig, gross: 1 };
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uNah: { value: 0 } }]),
    vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.name = name; mesh.visible = false; // (bis das erste Wölkchen da ist: kein Zeichenaufruf)
  szene.add(mesh);

  // Ein Wölkchen an einem Hinterrad starten. wx, wz: zusätzlicher Wurf zur Seite (beim Driften)
  function starte(x, y, z, ax, az, st, wx = 0, wz = 0, farbe = standard.farbe, mal = 1) {
    const k = naechster; gross[k] = mal;
    farbeAttr.array[k * 3] = farbe.r; farbeAttr.array[k * 3 + 1] = farbe.g; farbeAttr.array[k * 3 + 2] = farbe.b;
    farbeAttr.needsUpdate = true;
    naechster = (naechster + 1) % N;
    px[k] = x + (rnd() - 0.5) * 0.3; py[k] = y + 0.15; pz[k] = z + (rnd() - 0.5) * 0.3;
    // ein Teil des Autotempos, etwas zur Seite, nach oben
    vx[k] = ax * c.mitnehmen + wx + (rnd() - 0.5) * c.streuung;
    vz[k] = az * c.mitnehmen + wz + (rnd() - 0.5) * c.streuung;
    vy[k] = c.aufsteigen * (0.6 + rnd() * 0.8);
    alter[k] = 0;
    leben[k] = mische(c.leben[0], c.leben[1], rnd());
    staerke[k] = st;
  }

  // M10b.2: Spritzer (Wasser): n Tropfen-Wölkchen aus dem Vorrat, nach oben und zur Seite geworfen. kraft 0..1
  const wasserFarbe = new THREE.Color((CONFIG.wasser && CONFIG.wasser.bad && CONFIG.wasser.bad.spritzerFarbe) || '#dbe8ee').multiply(licht);
  // M13a: Tageszeit: alle Farben mal (r, g, b) gegenüber dem heutigen Licht
  const farbenBasis = [...Object.values(jeBelag).map((b) => b.farbe), ...(jeBelag.schotter ? [] : [standard.farbe]), wasserFarbe].map((f) => [f, f.clone()]);
  function lichtSetzen(r, g, b) { for (const [f, f0] of farbenBasis) { f.r = f0.r * r; f.g = f0.g * g; f.b = f0.b * b; } }
  function spritzer(x, y, z, n, kraft = 1) {
    for (let i = 0; i < n; i++) {
      const w = rnd() * Math.PI * 2, v = (1 + rnd() * 3) * kraft;
      starte(x, y, z, 0, 0, 1, Math.cos(w) * v, Math.sin(w) * v, wasserFarbe);
      const k = (naechster + N - 1) % N;
      vy[k] = (2 + rnd() * 3.5) * kraft;
      leben[k] *= 0.8;
    }
    mesh.visible = true;
  }

  // M13c: Schwall aus einer Pfütze: n Wolken seitlich weg (rx, rz = Richtung nach aussen), ein Teil des Autotempos (ax, az) geht mit
  const erdeFarbe = new THREE.Color(c.schwallErde || c.farbe).multiply(licht); farbenBasis.push([erdeFarbe, erdeFarbe.clone()]);
  function schwall(x, y, z, n, kraft, rx, rz, ax, az, erde) {
    for (let i = 0; i < n; i++) {
      const v = (2 + rnd() * 5) * kraft, vor = (rnd() - 0.3) * 1.6; starte(x + rx * rnd() * 0.5, y, z + rz * rnd() * 0.5, ax * 0.55 / c.mitnehmen, az * 0.55 / c.mitnehmen, 1, rx * v - rz * vor, rz * v + rx * vor, erde && i % 3 ? erdeFarbe : wasserFarbe);
      const k = (naechster + N - 1) % N; vy[k] = (1.6 + rnd() * 4.2) * kraft; leben[k] = 0.4 + rnd() * 0.45;
    }
    mesh.visible = true;
  }

  // M10c: Staub/Kies-Stoss beim Abheben und Landen: n Wölkchen in der Farbe des Untergrunds, nach aussen und oben. kraft 0..1
  function stoss(x, y, z, n, kraft, belag) {
    const art = jeBelag[belag] || standard;
    for (let i = 0; i < n; i++) {
      const w = rnd() * Math.PI * 2, v = (1.5 + rnd() * 3.5) * kraft;
      starte(x + Math.cos(w) * 0.8, y, z + Math.sin(w) * 0.8, 0, 0, Math.min(1, 0.5 + kraft * 0.6), Math.cos(w) * v, Math.sin(w) * v, art.farbe);
      const k = (naechster + N - 1) % N;
      vy[k] = (0.8 + rnd() * 2.2) * kraft;
    }
    if (n > 0) mesh.visible = true;
  }

  // M3a.1: Welches Hinterrad ist als Nächstes dran? Wird über die Bilder hinweg gemerkt.
  // (Vorher fing jedes Bild wieder links an: Bei ruhiger Fahrt entsteht nur etwa ein Wölkchen pro
  // Bild, darum staubte es immer nur auf einer Seite.)
  let rad = 0;
  const zustand = { aktiv: 0, links: 0, rechts: 0 }; // links/rechts: so viele Wölkchen pro Rad (für Tests)
  // Jedes Bild: auto = { x, y, z, richtung, vx, vz, tempo, drift (Grad), gas, handbremse, schotter, belag, hinten, seite }
  // schotter = true: es staubt (auf Schotter oder Wiesenweg); belag: welcher (Farbe und Stärke, sonst wie Schotter)
  function aktualisiere(dt, auto) {
    if (c.an && auto.schotter && auto.tempo > 0.8) {
      const art = jeBelag[auto.belag] || standard;
      const v = auto.tempo;
      let st = begrenze(v / 30, 0, 1) * art.ruhig;
      st += begrenze(Math.abs(auto.drift) / 25, 0, 1) * c.drift;
      if (auto.handbremse && v > 3) st += c.handbremse;
      if (auto.gas > 0.6 && v < 11) st += c.anfahren * (1 - v / 11);
      st = Math.min(1.2, st) * art.staerke;
      guthaben += st * c.proSekunde * dt;
      const fx = Math.sin(auto.richtung), fz = Math.cos(auto.richtung), lx = fz, lz = -fx;
      // beim Driften wirft jedes Rad den Staub zusätzlich nach aussen (beide Seiten gleich)
      const wurf = begrenze(Math.abs(auto.drift) / 25, 0, 1) * c.driftSeitlich;
      while (guthaben >= 1) {
        guthaben -= 1;
        const seite = rad++ % 2 ? 1 : -1;
        if (seite > 0) zustand.links++; else zustand.rechts++;
        // (M8c: Lage der Hinterräder je Auto, auto.hinten / auto.seite; fehlt = 1.3 / 0.75 wie bisher)
        const hi = auto.hinten ?? 1.3, si = auto.seite ?? 0.75;
        starte(auto.x - fx * hi + lx * si * seite, auto.y, auto.z - fz * hi + lz * si * seite, auto.vx, auto.vz, Math.min(1, 0.35 + st),
          lx * seite * wurf, lz * seite * wurf, art.farbe, art.gross);
      }
    } else guthaben = 0;
    // bewegen, wachsen, verblassen
    const w = wolke.array, d = dichte.array;
    let aktiv = 0;
    const bremsen = Math.exp(-c.bremsen * dt);
    for (let k = 0; k < N; k++) {
      alter[k] += dt;
      const f = alter[k] / leben[k];
      if (f >= 1) { w[k * 4 + 3] = 0; d[k] = 0; continue; }
      aktiv++;
      vx[k] *= bremsen; vz[k] *= bremsen; vy[k] *= bremsen; if (c.fall) vy[k] -= c.fall * dt; // (M13c: Wasser fällt wieder herunter)
      px[k] += vx[k] * dt; py[k] += vy[k] * dt; pz[k] += vz[k] * dt;
      w[k * 4] = px[k]; w[k * 4 + 1] = py[k]; w[k * 4 + 2] = pz[k];
      w[k * 4 + 3] = mische(c.groesse[0], c.groesse[1], Math.sqrt(f)) * gross[k];
      d[k] = c.deckkraft * staerke[k] * (1 - f) * Math.min(1, f * 8);
    }
    wolke.needsUpdate = true;
    dichte.needsUpdate = true;
    zustand.aktiv = aktiv;
    mesh.visible = aktiv > 0; // kein Staub: kein Zeichenaufruf
  }
  return { mesh, aktualisiere, zustand, spritzer, stoss, schwall, leeren() { alter.fill(1e9); guthaben = 0; zustand.aktiv = 0; mesh.visible = false; }, licht: lichtSetzen, abstand(m) { if (mat.uniforms.uNah.value !== m) mat.uniforms.uNah.value = m; } };
}
