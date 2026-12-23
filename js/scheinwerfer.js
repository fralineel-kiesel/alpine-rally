// Scheinwerfer (M13b): ein gemeinsames Licht für alles in der Welt. Kein Three.js-Licht: Der Kegel wird in den gemeinsamen
// Shader-Bausteinen von Three.js berechnet (fog_pars_fragment, opaque_fragment), darum bekommen Strasse, Wiese, Bäume, Büsche, Leute,
// Tiere, Schilder und Staub genau dasselbe Licht, egal welches Material sie haben. Je Bildpunkt, in wenigen Stufen mit Raster (Bayer).
// Die Stelle in der Welt kommt aus der Bildpunkt-Lage und der Tiefe (gl_FragCoord), es braucht keine Änderung an der Geometrie.
// Alle Shader sind immer gleich (auch am Tag, dort überspringt eine Abfrage den Kegel): nie eine neue Übersetzung, nie ein Ruckler.
// Eigene Shader (ShaderMaterial) schreiben selbst KEGEL_DAZU(Eigenfarbe). Was keinen Nebel kennt (Himmel, Innenraum, Garage), bleibt aussen vor.
// Schrauben: CONFIG.scheinwerfer. Nur Aussehen, nie Fahrphysik.
import * as THREE from 'three';
import { CONFIG } from './config.js';

// Werte für alle Shader (im Raum der Kamera), je vier Zahlen:
// 0 Lampe xyz, Stärke (0 = aus) | 1 Richtung vorne, Reichweite | 2 Richtung rechts, Breite (Tangens) | 3 Richtung oben, nach oben (Tangens)
// 4 Farbe, halber Lampenabstand | 5 Bildpunkt -> Blickrichtung | 6 Farbe von Dingen ohne Licht zurückrechnen (1 / Tageszeit-Ton), Reflektor-Stärke
// 7 Rücklicht xyz, an (0/1) | 8 Farbe des Rücklichts, Reichweite
// 9 Lichtkarte an (0/1), Zeit, unterste Höhe, Höhenbereich | 10-12 Kamera-Raum -> Welt (je Achse) | 13 Lichtkarte: Ecke x z, 1/Breite, 1/Tiefe
export const KEGEL = new Float32Array(14 * 4);
// Lichtkarte (js/nachtwelt.js malt sie einmal beim Laden): Licht der festen Lampen von oben gesehen. Rot = warme Lampen, Grün = Fackeln
// (flackern), Blau = Flutlicht, Deckkraft = Höhe des Bodens dort. isTexture = false: Three.js soll sie je Material teilen, nicht kopieren
export const LICHTKARTE = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
LICHTKARTE.magFilter = LICHTKARTE.minFilter = THREE.LinearFilter; LICHTKARTE.needsUpdate = true; LICHTKARTE.isTexture = false;
KEGEL.set([1, 1, 1, 0], 6 * 4);

const vec3 = (h, k) => { const c = new THREE.Color(h).multiplyScalar(k); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; }, NL = CONFIG.nachtwelt.licht;
const PARS = /* glsl */ `
#ifdef USE_FOG
  #define LAMPE_WARM ${vec3(...NL.warm)}
  #define LAMPE_FACKEL ${vec3(...NL.fackel)}
  #define LAMPE_FLUT ${vec3(...NL.flut)}
  uniform vec4 uKegel[14];
  uniform sampler2D uLichtkarte;
  // 4x4-Bayer-Muster, nur mit Kommazahlen gerechnet (sehr alte Geräte mit WebGL 1 kennen keine Bit-Rechnung)
  float kegelBayer(vec2 p) { vec2 a = floor(mod(p, 4.0)), b = floor(a * 0.5); a = mod(a, 2.0); return (fract(a.x * 0.5 + a.y * 0.75) * 16.0 + fract(b.x * 0.5 + b.y * 0.75) * 4.0 + 0.5) / 16.0; }
  float kegelRaster() { return kegelBayer(gl_FragCoord.xy); }
  vec3 kegelOrt() { float d = 1.0 / gl_FragCoord.w; return vec3((gl_FragCoord.xy * uKegel[5].xy - 1.0) * uKegel[5].zw * d, -d); }
  // Form des Kegels 0..1 an der Stelle p (Kamera-Raum); weit, breit: mal Reichweite und Breite (Reflektoren sehen weiter)
  float kegelForm(vec3 p, float weit, float breit) {
    vec3 q = p - uKegel[0].xyz; float z = dot(q, uKegel[1].xyz);
    if (z < 0.05 || z > uKegel[1].w * weit) return 0.0;
    float x = abs(abs(dot(q, uKegel[2].xyz)) - uKegel[4].w), y = max(0.0, dot(q, uKegel[3].xyz));
    return (1.0 - smoothstep(0.3, 1.0, x / ((z + 0.8) * uKegel[2].w * breit))) * (1.0 - smoothstep(0.3, 1.0, y / ((z + 1.5) * uKegel[3].w * breit)))
      * (1.0 - z / (uKegel[1].w * weit)) * smoothstep(0.0, 2.2, z);
  }
  // Stufen: wenige Helligkeiten, dazwischen ein gerasterter Rand (ra = kegelRaster(), je Bildpunkt nur einmal gerechnet)
  float kegelStufe(float a, float ra) { float n = floor(a * ${CONFIG.scheinwerfer.stufen.toFixed(1)} + 0.5 + (ra - 0.5) * ${CONFIG.scheinwerfer.raster.toFixed(2)}) / ${CONFIG.scheinwerfer.stufen.toFixed(1)}; return n * n; }
  vec3 lampenLicht(vec3 p, float ra) {
    vec4 q = vec4(p, 1.0); vec3 w = vec3(dot(uKegel[10], q), dot(uKegel[11], q), dot(uKegel[12], q));
    vec2 uv = (w.xz - uKegel[13].xy) * uKegel[13].zw;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
    vec4 t = texture2D(uLichtkarte, uv); if (t.r + t.g + t.b < 0.004) return vec3(0.0);
    float h = w.y - (uKegel[9].z + t.a * uKegel[9].w), hoch = (1.0 - smoothstep(2.6, 7.5, h)) * smoothstep(-7.0, -2.5, h);
    vec2 f = floor(w.xz * 0.2);
    t.rgb *= vec3(hoch, hoch * (0.8 + 0.2 * sin(uKegel[9].y * 11.0 + f.x * 2.1) * sin(uKegel[9].y * 7.3 + f.y * 1.7)), hoch); // (Fackeln flackern)
    vec3 n = floor(t.rgb * ${CONFIG.scheinwerfer.stufen.toFixed(1)} + 0.5 + (ra - 0.5) * ${CONFIG.scheinwerfer.raster.toFixed(2)}) / ${CONFIG.scheinwerfer.stufen.toFixed(1)}; n *= n;
    return LAMPE_WARM * n.r + LAMPE_FACKEL * n.g + LAMPE_FLUT * n.b;
  }
  // Licht auf einer Fläche: farbe = Eigenfarbe (ohne Tageszeit), n = Normale (Kamera-Raum), eben = 1: Normale gilt, 0: Bildchen,
  // marke > 0: Reflektor (js/reflektoren.js), strahlt zurück, solange man ihn anleuchtet, viel weiter als der Boden zu sehen ist
  vec3 kegelLicht(vec3 farbe, vec3 n, float eben, float marke) {
    vec3 p = kegelOrt(), licht = vec3(0.0), zurLampe = normalize(uKegel[0].xyz - p); float ra = kegelRaster(), nl = dot(n, zurLampe);
    // (Abstände zuerst: das meiste Bild ist zu weit weg und kostet dann nichts)
    if (uKegel[0].w > 0.0) {
      if (-p.z < uKegel[1].w + 16.0) licht = uKegel[4].rgb * (uKegel[0].w * kegelStufe(kegelForm(p, 1.0, 1.0), ra) * mix(0.9, clamp(0.62 + 0.9 * nl, 0.08, 1.15), eben));
      if (marke > 0.0) {
        float a = min(1.0, kegelForm(p, ${CONFIG.reflektoren.weit.toFixed(2)}, ${CONFIG.reflektoren.breit.toFixed(2)}) * 3.2) * mix(1.0, smoothstep(0.05, 0.3, abs(nl)), eben);
        licht += uKegel[4].rgb * (floor(a * 4.0 + ra) / 4.0 * uKegel[6].w * marke * ${CONFIG.reflektoren.hell.toFixed(2)});
      }
    }
    if (uKegel[7].w > 0.0 && -p.z < 28.0) { // Rücklicht: Schein hinter dem Auto
      vec3 r = p - uKegel[7].xyz; float h = -dot(r, uKegel[1].xyz), q = dot(r, uKegel[2].xyz) * 0.8;
      float g = 1.0 - sqrt(max(h, 0.0) * max(h, 0.0) + q * q) / uKegel[8].w;
      if (h > -0.1 && g > 0.0) licht += uKegel[8].rgb * kegelStufe(g * smoothstep(-0.1, 0.5, h), ra);
    }
    if (uKegel[9].x > 0.0 && -p.z < ${CONFIG.nachtwelt.karte.sichtbar.toFixed(1)}) licht += lampenLicht(p, ra);
    return farbe * licht;
  }
  // für eigene Shader: nach gl_FragColor = …, vor colorspace_fragment
  #define KEGEL_DAZU(farbe) if (uKegel[0].w + uKegel[7].w + uKegel[9].x > 0.0) gl_FragColor.rgb += kegelLicht(farbe, vec3(0.0), 0.0, 0.0);
#else
  #define KEGEL_DAZU(farbe)
#endif
`;
const OPAK = /* glsl */ `
#ifdef USE_FOG
  if (uKegel[0].w + uKegel[7].w + uKegel[9].x > 0.0) {
    float marke = clamp((diffuseColor.a - 1.0) * 500.0, 0.0, 1.0); // (js/reflektoren.js)
    #ifdef LAMBERT
      outgoingLight += kegelLicht(diffuseColor.rgb, normal, 1.0, marke);
    #else
      outgoingLight += kegelLicht(diffuseColor.rgb * uKegel[6].rgb, vec3(0.0), 0.0, marke);
    #endif
  }
#endif
`;
{
  const C = THREE.ShaderChunk, u = { value: KEGEL }; // (Zahlenfeld: Three.js kopiert es nicht, alle Materialien teilen sich dasselbe)
  C.fog_pars_fragment += PARS;
  C.opaque_fragment = OPAK + C.opaque_fragment;
  const k = { value: LICHTKARTE };
  THREE.UniformsLib.fog.uKegel = u; THREE.UniformsLib.fog.uLichtkarte = k; // (für alle ShaderMaterials, die UniformsLib.fog einmischen)
  for (const n of ['basic', 'lambert', 'sprite', 'points', 'dashed', 'phong', 'standard', 'toon', 'matcap']) if (THREE.ShaderLib[n]) { THREE.ShaderLib[n].uniforms.uKegel = u; THREE.ShaderLib[n].uniforms.uLichtkarte = k; }
}

export const LICHTER = ['abblend', 'fern', 'aus'];

// teile: { kamera, auto() (gefahrenes Auto), zeit() (Tageszeit), batterie() (Einstellung 'auto', 'an', 'aus') }
export function baueLampen({ kamera, auto, zeit, batterie }) {
  const K = CONFIG.scheinwerfer, V = new THREE.Vector3(), farbe = new THREE.Color(K.farbe), rot = new THREE.Color(K.ruecklicht.farbe), weiss = new THREE.Color(K.ruecklicht.rueckfahrFarbe);
  const orte = new WeakMap(); // Auto -> Lage der Lampen am Modell
  function ortVon(a) {
    let o = orte.get(a); if (o) return o;
    const v = a.karosse.getObjectByName('auto-scheinwerfer'), h = a.karosse.getObjectByName('auto-ruecklicht');
    v.geometry.computeBoundingBox(); h.geometry.computeBoundingBox();
    const b = v.geometry.boundingBox, c = h.geometry.boundingBox;
    o = { mesh: v, vorne: [0, (b.min.y + b.max.y) / 2, b.max.z + 0.05], halb: Math.max(0.35, b.max.x * 0.8), hinten: [0, (c.min.y + c.max.y) / 2, c.min.z - 0.05] };
    orte.set(a, o); return o;
  }
  const punkt = (e, p, i) => { V.set(p[0], p[1], p[2]).applyMatrix4(e).applyMatrix4(kamera.matrixWorldInverse); KEGEL[i] = V.x; KEGEL[i + 1] = V.y; KEGEL[i + 2] = V.z; };
  const richtung = (e, s, i) => { V.setFromMatrixColumn(e, s).normalize().transformDirection(kamera.matrixWorldInverse); KEGEL[i] = V.x; KEGEL[i + 1] = V.y; KEGEL[i + 2] = V.z; };
  const S = {
    werte: KEGEL, // (Tests)
    licht: 'aus', karte: false, // (karte: js/nachtwelt.js hat die Lichtkarte gemalt)
    montiert() { const b = batterie(); return b === 'an' || (b === 'auto' && zeit() === 'nacht'); }, // Lampenbatterie am Auto?
    // Start einer Fahrt oder neue Tageszeit: nachts Abblendlicht, sonst Licht aus
    standard() { S.licht = zeit() === 'nacht' ? 'abblend' : 'aus'; },
    setze(l) { if (LICHTER.includes(l)) S.licht = l; },
    naechste() { S.licht = LICHTER[(LICHTER.indexOf(S.licht) + 1) % LICHTER.length]; return S.licht; },
    // Ton der Tageszeit für Dinge ohne Licht (js/tageszeit.js): der Kegel rechnet ihre Eigenfarbe zurück
    ton(r, g, b) { KEGEL[24] = 1 / Math.max(1e-3, r); KEGEL[25] = 1 / Math.max(1e-3, g); KEGEL[26] = 1 / Math.max(1e-3, b); },
    // jedes Bild vor dem Zeichnen; breite, hoehe = Bild in Pixeln, innen = Sicht aus dem Cockpit
    bild(breite, hoehe, innen = false) {
      const z = zeit(), an = S.licht !== 'aus', hell = an ? K.staerke[z] || 0 : 0, nachts = z === 'nacht', a = auto(), dran = S.montiert(), N = K.lampen, bremse = a.bremst, rueck = a.rueckwaerts;
      a.batterie(dran && !innen); a.lampen(nachts ? (an ? 3 : 2) : an ? 1 : 0);
      // (Leuchten der Lampen nur neu setzen, wenn sich etwas ändert: so entsteht je Bild nichts Neues)
      const stand = (an ? 1 : 0) + (nachts ? 2 : 0) + (S.licht === 'fern' ? 4 : 0) + (dran ? 8 : 0) + (bremse ? 16 : 0) + (rueck ? 32 : 0) + (innen ? 64 : 0);
      if (a.glut.stand === stand) { /* wie im letzten Bild */ } else if (innen || (!an && !nachts)) a.glut.setze(0, 0, 0, 0, 0, 0, 0, 0);
      else { const g = nachts ? N.glut.nacht : N.glut.tag, h = nachts ? N.hof.nacht : N.hof.tag, f = S.licht === 'fern' ? 1.25 : 1; a.glut.setze(an ? g[0] : 0, an && dran ? g[1] : 0, bremse ? g[3] : an ? g[2] : 0, rueck ? g[4] : 0, h[0] * f, h[1] * f, h[bremse ? 3 : 2], h[4]); }
      a.glut.stand = stand;
      KEGEL[3] = 0; KEGEL[31] = 0; KEGEL[27] = 0; KEGEL[36] = nachts && S.karte ? 1 : 0;
      if (!hell && !nachts) return;
      const o = ortVon(a), e = o.mesh.matrixWorld; o.mesh.updateWorldMatrix(true, false); kamera.updateMatrixWorld();
      richtung(e, 2, 4); richtung(e, 0, 8); richtung(e, 1, 12);
      const f = Math.tan(kamera.fov * Math.PI / 360) / kamera.zoom;
      if (KEGEL[36]) { // Kamera-Raum -> Welt (Zeilen der Kamera-Matrix)
        const w = kamera.matrixWorld.elements; for (let r = 0; r < 3; r++) { KEGEL[40 + r * 4] = w[r]; KEGEL[41 + r * 4] = w[r + 4]; KEGEL[42 + r * 4] = w[r + 8]; KEGEL[43 + r * 4] = w[r + 12]; }
      }
      KEGEL[20] = 2 / breite; KEGEL[21] = 2 / hoehe; KEGEL[22] = f * kamera.aspect; KEGEL[23] = f;
      if (hell) {
        const L = (dran ? K.mitBatterie : K.ohneBatterie)[S.licht];
        punkt(e, o.vorne, 0); KEGEL[3] = hell * L.hell; KEGEL[7] = L.weit; KEGEL[11] = L.breit; KEGEL[15] = L.hoch;
        KEGEL[16] = farbe.r; KEGEL[17] = farbe.g; KEGEL[18] = farbe.b; KEGEL[19] = o.halb;
        KEGEL[27] = hell * L.reflektor;
      }
      if (nachts) {
        const R = K.ruecklicht, fl = a.flammeSichtbar ? K.flamme : 0, s = bremse ? R.bremse : S.licht === 'aus' ? 0 : R.schein, w = rueck ? R.rueckfahr : 0;
        if (s + w + fl > 0) { punkt(e, o.hinten, 28); KEGEL[31] = 1; KEGEL[32] = rot.r * s + weiss.r * w + fl; KEGEL[33] = rot.g * s + weiss.g * w + fl * 0.35; KEGEL[34] = rot.b * s + weiss.b * w; KEGEL[35] = bremse || rueck ? R.weitBremse : R.weit; }
      }
    },
  };
  return S;
}
