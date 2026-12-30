// Scheinwerfer (M13b): ein gemeinsames Licht für alles in der Welt. Kein Three.js-Licht: Der Kegel wird in den gemeinsamen
// Shader-Bausteinen von Three.js berechnet (fog_pars_fragment, opaque_fragment), darum bekommen Strasse, Wiese, Bäume, Büsche, Leute,
// Tiere, Schilder und Staub genau dasselbe Licht, egal welches Material sie haben. Je Bildpunkt, in wenigen Stufen mit Raster (Bayer).
// Die Stelle in der Welt kommt aus der Bildpunkt-Lage und der Tiefe (gl_FragCoord), es braucht keine Änderung an der Geometrie.
// Alle Shader sind immer gleich (auch am Tag, dort überspringt eine Abfrage den Kegel): nie eine neue Übersetzung, nie ein Ruckler.
// Eigene Shader (ShaderMaterial) schreiben selbst KEGEL_DAZU(Eigenfarbe). Was keinen Nebel kennt (Himmel, Innenraum, Garage), bleibt aussen vor.
// Schrauben: CONFIG.scheinwerfer. Nur Aussehen, nie Fahrphysik.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';

// Werte für alle Shader (im Raum der Kamera), je vier Zahlen:
// 0 Lampe xyz, Stärke (0 = aus) | 1 Richtung vorne, Reichweite | 2 Richtung rechts, Breite (Tangens) | 3 Richtung oben, nach oben (Tangens)
// 4 Farbe, halber Lampenabstand | 5 Bildpunkt -> Blickrichtung | 6 Farbe von Dingen ohne Licht zurückrechnen (1 / Tageszeit-Ton), Reflektor-Stärke
// 7 Rücklicht xyz, an (0/1) | 8 Farbe des Rücklichts, Reichweite
// 9 Lichtkarte an (0/1), Zeit, unterste Höhe, Höhenbereich | 10-12 Kamera-Raum -> Welt (je Achse) | 13 Lichtkarte: Ecke x z, 1/Breite, 1/Tiefe
// M13c, der Deckel (nichts wird im Licht heller als am Tag): 14 Tag: Umgebungslicht, Nacht-Dunkelheit (0 = aus) | 15 Tag: Sonne, frei |
// 16 Tag: Richtung zur Sonne, frei | 17 Tag: Licht der Bildchen, frei | 18 Tag gegen heutigen Look für Dinge ohne Licht, frei |
// 19 so hell ist am Tag eine ebene Fläche: mit Licht, Bildchen, ohne Licht, frei
// M13c, Regen: 15.w = Nässe (0 = trocken) | 16.w = Blitz (0..1) | 17.w = Zeit für das Tropfen-Glitzern | 20 Farbe, die der nasse Boden spiegelt, frei
// M13d: 21 = Abblendlicht als Untergrenze des Fernlichts: mal Reichweite, mal Breite, mal Höhe, Stärke (0 = aus)
// M16b, nur auf Strecken mit Tunnel (sonst rechnet jeder Shader genau wie vorher): 22 Eingang x z, Richtung x z | 23 Länge, Höhe am
// Eingang, Steigung, an (0/1) | 24 Licht draussen gegen drinnen, Kamera im Tunnel (0..1), Dunkelheit, Tageslicht reicht so weit hinein (m)
const TUNNEL = !!(STRECKE && STRECKE.tunnel);
export const FELDER = TUNNEL ? 25 : 22;
// M13c: Welcher Boden wie nass wird, steht in einem Tausendstel weniger Deckkraft (1 Asphalt, 2 Schotter und Erde, 3 Pfütze); am Tag unsichtbar
export const nasseArt = (material, art) => { material.opacity = 1 - art * 0.001; return material; };
export const KEGEL = new Float32Array(FELDER * 4);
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
  uniform vec4 uKegel[${FELDER}];
  #define KEGEL_AN (uKegel[0].w + uKegel[7].w + uKegel[9].x + uKegel[14].w + uKegel[15].w + uKegel[16].w${TUNNEL ? ' + uKegel[23].w' : ''} > 0.0)
  uniform sampler2D uLichtkarte;
  // 4x4-Bayer-Muster, nur mit Kommazahlen gerechnet (sehr alte Geräte mit WebGL 1 kennen keine Bit-Rechnung)
  float kegelBayer(vec2 p) { vec2 a = floor(mod(p, 4.0)), b = floor(a * 0.5); a = mod(a, 2.0); return (fract(a.x * 0.5 + a.y * 0.75) * 16.0 + fract(b.x * 0.5 + b.y * 0.75) * 4.0 + 0.5) / 16.0; }
  float kegelRaster() { return kegelBayer(gl_FragCoord.xy); }
  vec3 kegelOrt() { float d = 1.0 / gl_FragCoord.w; return vec3((gl_FragCoord.xy * uKegel[5].xy - 1.0) * uKegel[5].zw * d, -d); }
${TUNNEL ? `  // Tunnel: 0 = draussen, 1 = drinnen ohne Tageslicht (nur in der Röhre selbst, nicht auf dem Fels darüber)
  float tunnelTief(vec3 p) {
    if (uKegel[23].w <= 0.0) return 0.0;
    vec4 q = vec4(p, 1.0); vec3 w = vec3(dot(uKegel[10], q), dot(uKegel[11], q), dot(uKegel[12], q)); vec2 e = w.xz - uKegel[22].xy;
    float l = dot(e, uKegel[22].zw), s = abs(e.y * uKegel[22].z - e.x * uKegel[22].w), h = w.y - uKegel[23].y - uKegel[23].z * l;
    if (l < 0.0 || l > uKegel[23].x || s > 7.6 || h > 7.6 || h < -2.5) return 0.0;
    return smoothstep(0.0, uKegel[24].w, l) * smoothstep(0.0, uKegel[24].w, uKegel[23].x - l);
  }
  float kTunnel; // (an diesem Bildpunkt, gesetzt in kegelAuf)
  #define LICHT_MAL * mix(uKegel[24].x, 1.0, kTunnel)
` : '  #define LICHT_MAL\n'}  // Form des Kegels 0..1 an der Stelle p (Kamera-Raum); weit, breit: mal Reichweite und Breite (Reflektoren sehen weiter)
  float kegelFormH(vec3 p, float weit, float breit, float hoch) {
    vec3 q = p - uKegel[0].xyz; float z = dot(q, uKegel[1].xyz);
    if (z < 0.05 || z > uKegel[1].w * weit) return 0.0;
    float x = abs(abs(dot(q, uKegel[2].xyz)) - uKegel[4].w), y = max(0.0, dot(q, uKegel[3].xyz));
    return (1.0 - smoothstep(0.3, 1.0, x / ((z + 0.8) * uKegel[2].w * breit))) * (1.0 - smoothstep(0.3, 1.0, y / ((z + 1.5) * uKegel[3].w * hoch)))
      * (1.0 - z / (uKegel[1].w * weit)) * smoothstep(0.0, 2.2, z);
  }
  float kegelForm(vec3 p, float weit, float breit) { return kegelFormH(p, weit, breit, breit); }
  // Stufen: wenige Helligkeiten, dazwischen ein gerasterter Rand (ra = kegelRaster(), je Bildpunkt nur einmal gerechnet)
  // M13c: voll(…) = Anteil 0..1 der eingestellten Helligkeit: Die Mitte flacht weich ab (kein Ausbrennen), der Rand bleibt weit sichtbar
  #define voll(a) (1.0 - exp(-${CONFIG.scheinwerfer.fuelle.toFixed(2)} * (a)))
  float kegelStufe(float a, float ra) { float n = floor(a * ${CONFIG.scheinwerfer.stufen.toFixed(1)} + 0.5 + (ra - 0.5) * ${CONFIG.scheinwerfer.raster.toFixed(2)}) / ${CONFIG.scheinwerfer.stufen.toFixed(1)}; return n * n; }
  vec3 lampenLicht(vec3 p, float ra) {
    vec4 q = vec4(p, 1.0); vec3 w = vec3(dot(uKegel[10], q), dot(uKegel[11], q), dot(uKegel[12], q));
    vec2 uv = (w.xz - uKegel[13].xy) * uKegel[13].zw;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
    vec4 t = texture2D(uLichtkarte, uv); if (t.r + t.g + t.b < 0.004) return vec3(0.0);
    float h = w.y - (uKegel[9].z + t.a * uKegel[9].w), hoch = (1.0 - smoothstep(2.6, 7.5, h)) * smoothstep(-7.0, -2.5, h);
    vec2 f = floor(w.xz * 0.2);
    t.rgb *= vec3(hoch, hoch * (0.8 + 0.2 * sin(uKegel[9].y * 11.0 + f.x * 2.1) * sin(uKegel[9].y * 7.3 + f.y * 1.7)), hoch); // (Fackeln flackern)
    vec3 n = floor(t.rgb * ${CONFIG.scheinwerfer.stufen.toFixed(1)} + 0.5 + (ra - 0.5) * ${CONFIG.scheinwerfer.raster.toFixed(2)}) / ${CONFIG.scheinwerfer.stufen.toFixed(1)}; n = voll(n * n);
    n.b *= 1.0 - ${CONFIG.nachtwelt.flut.fernDunkler.toFixed(2)} * smoothstep(40.0, 240.0, -p.z); // (von weitem sah das Flutlicht aus wie eine weisse Nebelwolke)
    return (LAMPE_WARM * n.r + LAMPE_FACKEL * n.g + LAMPE_FLUT * n.b) * (1.0 - smoothstep(${(CONFIG.nachtwelt.karte.sichtbar * 0.7).toFixed(1)}, ${CONFIG.nachtwelt.karte.sichtbar.toFixed(1)}, -p.z));
  }
  // Licht auf einer Fläche als Anteil vom Tag (1 = so hell wie eine ebene Fläche am Tag): n = Normale (Kamera-Raum), eben = 1: Normale gilt, 0: Bildchen
  vec3 kegelLicht(vec3 p, vec3 n, float eben, float ra) {
    vec3 licht = vec3(0.0);
    // (Abstände zuerst: das meiste Bild ist zu weit weg und kostet dann nichts)
    if (uKegel[0].w > 0.0 && -p.z < uKegel[1].w + 16.0) {
      float nl = dot(n, normalize(uKegel[0].xyz - p));
      float st = uKegel[0].w LICHT_MAL * voll(kegelStufe(kegelForm(p, 1.0, 1.0), ra));
      if (uKegel[21].w LICHT_MAL > st && -p.z < uKegel[1].w * uKegel[21].x + 16.0) st = max(st, uKegel[21].w LICHT_MAL * voll(kegelStufe(kegelFormH(p, uKegel[21].x, uKegel[21].y, uKegel[21].z), ra))); // (M13d: Fernlicht ist nirgends dunkler als Abblendlicht)
      licht = uKegel[4].rgb * (st * mix(0.9, clamp(0.62 + 0.9 * nl, 0.08, 1.0), eben));
    }
    if (uKegel[7].w > 0.0 && -p.z < 28.0) { // Rücklicht: Schein hinter dem Auto
      vec3 r = p - uKegel[7].xyz; float h = -dot(r, uKegel[1].xyz), q = dot(r, uKegel[2].xyz) * 0.8;
      float g = 1.0 - sqrt(max(h, 0.0) * max(h, 0.0) + q * q) / uKegel[8].w;
      if (h > -0.1 && g > 0.0) licht += uKegel[8].rgb LICHT_MAL * kegelStufe(g * smoothstep(-0.1, 0.5, h), ra);
    }
    if (uKegel[9].x > 0.0 && -p.z < ${CONFIG.nachtwelt.karte.sichtbar.toFixed(1)}) licht += lampenLicht(p, ra);
    return licht;
  }
  // Reflektor (js/reflektoren.js, marke > 0): strahlt zurück, solange man ihn anleuchtet, viel weiter als der Boden zu sehen ist
  vec3 kegelBlitz(vec3 p, vec3 n, float eben, float marke, float ra) {
    float a = min(1.0, kegelForm(p, ${CONFIG.reflektoren.weit.toFixed(2)}, ${CONFIG.reflektoren.breit.toFixed(2)}) * 3.2) * mix(1.0, smoothstep(0.05, 0.3, abs(dot(n, normalize(uKegel[0].xyz - p)))), eben);
    return uKegel[4].rgb * (floor(a * 4.0 + ra) / 4.0 * uKegel[6].w LICHT_MAL * marke * ${CONFIG.reflektoren.hell.toFixed(2)});
  }
  // M13c: nachts ohne Licht fast schwarz: je heller eine Fläche im Mondlicht wäre, desto stärker wird sie gedämpft. So verrät auch der
  // Unterschied Strasse/Schnee kaum etwas. Weit weg (Berge) bleibt alles, wie es ist: die Umrisse sind zu sehen
  vec3 nachtDunkel(vec3 c, float weit) {
    float d = uKegel[14].w; if (d <= 0.0) return c;
    return c * mix(d / (d + dot(c, vec3(0.2126, 0.7152, 0.0722))), 1.0, smoothstep(450.0, 1150.0, weit));
  }
  // Alles zusammen: grund = Farbe im Licht der Tageszeit, farbe = Eigenfarbe, tag = dieselbe Fläche am Tag, bezug = so hell ist dort eine
  // ebene Fläche. Der Deckel (weich): mit Licht nie heller als am Tag; nur Reflektoren dürfen darüber
  // glanz (M13c, 0..1) = nasse Stelle: dort spiegelt das Licht der Lampen, statt nur die Farbe des Bodens zu zeigen
  vec3 kegelAuf(vec3 grund, vec3 farbe, vec3 tag, float bezug, vec3 n, float eben, float marke, float glanz) {
    vec3 p = kegelOrt(); float ra = kegelRaster(); grund = nachtDunkel(grund, -p.z);
${TUNNEL ? '    kTunnel = tunnelTief(p); grund = mix(grund, tag * uKegel[24].z, kTunnel);\n' : ''}    grund += tag * uKegel[16].w * vec3(0.86, 0.95, 1.25); // (Blitz: hellt alles kurz auf, auch hier gilt der Deckel)
    grund = mix(grund, min(grund, tag), step(0.001, uKegel[16].w));
    vec3 x = mix(farbe, vec3(0.5), glanz * 0.45) * bezug * kegelLicht(p, n, eben, ra), c = max(tag * 0.96 - grund, 0.0);
    vec3 xx = x * x, cc = c * c;
    grund += x * c * inversesqrt(sqrt(xx * xx + cc * cc) + 1e-8);
    if (marke > 0.0 && uKegel[0].w > 0.0) grund += farbe * kegelBlitz(p, n, eben, marke, ra);
    return grund;
  }
#ifdef LAMBERT
  // M13c: nasser Boden. art = 0 Wiese und alles andere, 1 Asphalt, 2 Schotter und Erde, 3 Pfütze. Macht die Farben dunkler und gibt zurück, wie stark
  // die Stelle glänzt: gerasterte Flecken, die fest in der Welt liegen, von flach gesehen stärker
  float fleck(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1.0, 0.0), vec2(12.99, 78.23)), dot(i + vec2(0.0, 1.0), vec2(12.99, 78.23)), dot(i + 1.0, vec2(12.99, 78.23)))) * 43758.55); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
  float nasserBoden(float art, vec3 n, inout vec3 farbe, inout vec3 grund) {
    float hoch = max(0.0, dot(n, uKegel[11].xyz)), w = uKegel[15].w;
    grund = mix(grund, vec3(dot(grund, vec3(0.2126, 0.7152, 0.0722))), ${CONFIG.wetter.nasserBoden.grau.toFixed(2)} * w); // (unter den Wolken sind die Farben matter)
    if (art < 0.5) { float d = 1.0 - ${CONFIG.wetter.nasserBoden.wiese.toFixed(2)} * hoch * w; farbe *= d; grund *= d; return 0.0; }
    vec3 p = kegelOrt(); vec4 q = vec4(p, 1.0); vec2 xz = vec2(dot(uKegel[10], q), dot(uKegel[12], q));
    float d = 1.0 - ${CONFIG.wetter.nasserBoden.dunkler.toFixed(2)} * w * (art > 2.5 ? 1.25 : 1.0); farbe *= d; grund *= d;
    float flach = 1.0 - clamp(dot(-normalize(p), n), 0.0, 1.0), stark = art < 1.5 ? ${CONFIG.wetter.nasserBoden.glanz[0].toFixed(2)} : art < 2.5 ? ${CONFIG.wetter.nasserBoden.glanz[1].toFixed(2)} : ${CONFIG.wetter.nasserBoden.glanz[2].toFixed(2)};
    float m = fleck(xz * ${CONFIG.wetter.nasserBoden.muster.toFixed(2)}) * 0.65 + fleck(xz * ${(CONFIG.wetter.nasserBoden.muster * 3.7).toFixed(2)}) * 0.35;
    m = mix(m, 0.56, smoothstep(35.0, 110.0, -p.z)); // (weit weg ruhig statt flimmernd)
    float g = (art > 2.5 ? 1.0 : smoothstep(0.38, 0.72, m)) * stark * w, ra = kegelRaster();
    // Tropfen schlagen auf: kurze helle Punkte in der Nähe
    if (-p.z < 26.0) { vec2 z = floor(xz * 5.0); float h = fract(sin(dot(z, vec2(41.3, 289.1))) * 9731.7), t = fract(uKegel[17].w * (0.9 + h) + h * 17.0); if (t < 0.07 && h > 0.45) g += 0.55 * (1.0 - -p.z / 26.0); }
    g = floor(min(g, 1.0) * 4.0 + ra) / 4.0;
    grund += uKegel[20].rgb * g * (0.12 + 0.88 * flach * flach * flach); return g;
  }
#endif
  // für eigene Shader: nach gl_FragColor = …, vor colorspace_fragment. farbe = Eigenfarbe, tag = Farbe am Tag, bezug wie oben
  #define KEGEL_DAZU(farbe, tag, bezug) if (KEGEL_AN) gl_FragColor.rgb = kegelAuf(gl_FragColor.rgb, farbe, tag, bezug, vec3(0.0), 0.0, 0.0, 0.0);
#else
  #define KEGEL_DAZU(farbe, tag, bezug)
#endif
`;
const OPAK = /* glsl */ `
#ifdef USE_FOG
  #ifndef KONTRAST
    #define KONTRAST vec2(1.0)
  #endif
  if (KEGEL_AN) {
    float marke = (diffuseColor.a - 1.0) * 500.0; // (js/reflektoren.js: 0..1 = Reflektor, 2 = leuchtet selbst)
    if (marke < 1.5) {
      marke = clamp(marke, 0.0, 1.0);
      #ifdef LAMBERT
        #ifdef USE_EMISSIVEMAP
          vec3 selbst = totalEmissiveRadiance; outgoingLight -= selbst; // (leuchtende Fenster)
        #endif
        vec3 eigen = diffuseColor.rgb; float glanz = uKegel[15].w > 0.0 && gl_FragCoord.w > 0.0011 ? nasserBoden(clamp(floor((1.0 - diffuseColor.a) * 1000.0 + 0.5), 0.0, 3.0), normal, eigen, outgoingLight) : 0.0;
        outgoingLight = kegelAuf(outgoingLight, eigen, diffuseColor.rgb * (uKegel[14].rgb * KONTRAST.y + uKegel[15].rgb * KONTRAST.x * max(0.0, dot(normal, uKegel[16].xyz))), uKegel[19].x, normal, 1.0, marke, glanz);
        #ifdef USE_EMISSIVEMAP
          outgoingLight += selbst;
        #endif
      #else
        vec3 eigen = diffuseColor.rgb * uKegel[6].rgb; outgoingLight = kegelAuf(outgoingLight, eigen, eigen * uKegel[18].rgb, uKegel[19].z, vec3(0.0), 0.0, marke, 0.0);
      #endif
    }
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
export function baueLampen({ kamera, auto, zeit, batterie, nass = () => false }) {
  const K = CONFIG.scheinwerfer, KN = CONFIG.wetter.lichtStaerke, V = new THREE.Vector3(), zurSonne = new THREE.Vector3(0, 1, 0), LUM = (c) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, farbe = new THREE.Color(K.farbe), rot = new THREE.Color(K.ruecklicht.farbe), weiss = new THREE.Color(K.ruecklicht.rueckfahrFarbe);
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
  // Bildschirm-Helligkeit (Anteil vom Tag, wie man ihn sieht) -> Licht; geteilt durch die Helligkeit der Lampenfarbe
  const hellLinear = (h) => Math.pow(h, 2.2) / LUM(farbe);
  const S = {
    werte: KEGEL, // (Tests)
    defekt: 0, seite: 1, // M14: 0 heil, 1 = ein Scheinwerfer kaputt (seite 1 = links, -1 = rechts), 2 = beide
    imTunnel: 0, // M16b: so tief steckt das Auto im Tunnel (0..1)
    // M16b: Tunnel T (js/tunnel.js) für dieses Bild an- oder ausschalten; auto, kam = so tief stecken Auto und Kamera darin
    tunnel(T, an, auto, kam) {
      const C = CONFIG.tunnel; S.imTunnel = auto; KEGEL[95] = an ? 1 : 0; KEGEL[96] = 1; KEGEL[97] = kam; KEGEL[98] = zeit() === 'nacht' ? C.dunkelNacht : C.dunkel; KEGEL[99] = C.rampe; if (!an) return;
      KEGEL[88] = T.x; KEGEL[89] = T.z; KEGEL[90] = T.dx; KEGEL[91] = T.dz; KEGEL[92] = T.lang; KEGEL[93] = T.y; KEGEL[94] = T.steigung;
    },
    naesse: 0, blitz: 0, // (M13c, js/regen.js: so nass ist der Boden, so hell ist gerade ein Blitz)
    licht: 'aus', karte: false, // (karte: js/nachtwelt.js hat die Lichtkarte gemalt)
    montiert() { const b = batterie(); return b === 'an' || (b === 'auto' && zeit() === 'nacht'); }, // Lampenbatterie am Auto?
    // Start einer Fahrt, neue Tageszeit oder neues Wetter: nachts und bei Regen Abblendlicht, sonst Licht aus
    standard() { S.licht = zeit() === 'nacht' || nass() ? 'abblend' : 'aus'; },
    setze(l) { if (LICHTER.includes(l)) S.licht = l; },
    naechste() { S.licht = LICHTER[(LICHTER.indexOf(S.licht) + 1) % LICHTER.length]; return S.licht; },
    // Ton der Tageszeit für Dinge ohne Licht (js/tageszeit.js): der Kegel rechnet ihre Eigenfarbe zurück
    ton(r, g, b) { KEGEL[24] = 1 / Math.max(1e-3, r); KEGEL[25] = 1 / Math.max(1e-3, g); KEGEL[26] = 1 / Math.max(1e-3, b); },
    // M13c: so hell ist es am Tag (Deckel, js/tageszeit.js): umgebung, sonne = Lichtfarbe mal Stärke, richtung, bildchen = Licht der Bildchen,
    // ohneLicht = Dinge ohne Licht gegenüber dem heutigen Look
    tag({ umgebung: u, sonne: s, richtung, bildchen: b, ohneLicht: o }) {
      const setze = (i, c, k = 1) => { KEGEL[i] = c.r * k; KEGEL[i + 1] = c.g * k; KEGEL[i + 2] = c.b * k; }, P = 1 / Math.PI;
      zurSonne.set(...richtung).normalize(); setze(56, u, P); setze(60, s, P); setze(68, b); setze(72, o);
      KEGEL[76] = (LUM(u) + LUM(s) * zurSonne.y) * P; KEGEL[77] = LUM(b); KEGEL[78] = LUM(o);
    },
    // jedes Bild vor dem Zeichnen; breite, hoehe = Bild in Pixeln, innen = Sicht aus dem Cockpit
    bild(breite, hoehe, innen = false) {
      const z = zeit(), an = S.licht !== 'aus', nassJetzt = nass(), draussen = an ? (nassJetzt ? KN : K.staerke)[z] || 0 : 0, tun = TUNNEL && KEGEL[95] > 0, hell = tun && an ? K.staerke.nacht : draussen, nachts = z === 'nacht', dunkel = nachts || S.imTunnel > 0.5, a = auto(), dran = S.montiert(), N = K.lampen, bremse = a.bremst, rueck = a.rueckwaerts;
      a.batterie(dran && !innen); a.lampen(dunkel ? (an ? 3 : 2) : an ? 1 : 0);
      // (Leuchten der Lampen nur neu setzen, wenn sich etwas ändert: so entsteht je Bild nichts Neues)
      const stand = (an ? 1 : 0) + (dunkel ? 2 : 0) + (S.licht === 'fern' ? 4 : 0) + (dran ? 8 : 0) + (bremse ? 16 : 0) + (rueck ? 32 : 0) + (innen ? 64 : 0);
      if (a.glut.stand === stand) { /* wie im letzten Bild */ } else if (innen || (!an && !dunkel)) a.glut.setze(0, 0, 0, 0, 0, 0, 0, 0);
      else { const g = dunkel ? N.glut.nacht : N.glut.tag, h = dunkel ? N.hof.nacht : N.hof.tag, f = S.licht === 'fern' ? 1.25 : 1; a.glut.setze(an ? g[0] : 0, an && dran ? g[1] : 0, bremse ? g[3] : an ? g[2] : 0, rueck ? g[4] : 0, h[0] * f, h[1] * f, h[bremse ? 3 : 2], h[4]); }
      a.glut.stand = stand;
      KEGEL[3] = 0; KEGEL[87] = 0; KEGEL[31] = 0; KEGEL[27] = 0; KEGEL[36] = nachts && S.karte ? 1 : 0; KEGEL[59] = nachts ? CONFIG.tageszeit.nachtHell : 0;
      KEGEL[63] = S.naesse; KEGEL[67] = S.blitz;
      if (tun && hell) KEGEL[96] = draussen / hell; // (draussen leuchtet der Kegel nur so stark wie sonst zu dieser Tageszeit)
      if (!hell && !nachts && !nassJetzt && !S.blitz && !tun) return;
      const o = ortVon(a), e = o.mesh.matrixWorld; o.mesh.updateWorldMatrix(true, false); kamera.updateMatrixWorld();
      richtung(e, 2, 4); richtung(e, 0, 8); richtung(e, 1, 12);
      V.copy(zurSonne).transformDirection(kamera.matrixWorldInverse); KEGEL[64] = V.x; KEGEL[65] = V.y; KEGEL[66] = V.z;
      const f = Math.tan(kamera.fov * Math.PI / 360) / kamera.zoom;
      if (KEGEL[36] || nassJetzt || tun) { // Kamera-Raum -> Welt (Zeilen der Kamera-Matrix)
        const w = kamera.matrixWorld.elements; for (let r = 0; r < 3; r++) { KEGEL[40 + r * 4] = w[r]; KEGEL[41 + r * 4] = w[r + 4]; KEGEL[42 + r * 4] = w[r + 8]; KEGEL[43 + r * 4] = w[r + 12]; }
      }
      KEGEL[20] = 2 / breite; KEGEL[21] = 2 / hoehe; KEGEL[22] = f * kamera.aspect; KEGEL[23] = f;
      if (hell) {
        const satz = dran ? K.mitBatterie : K.ohneBatterie, L = satz[S.licht];
        if (S.licht === 'fern') { const U = satz.abblend; KEGEL[84] = U.weit / L.weit; KEGEL[85] = U.breit / L.breit; KEGEL[86] = U.hoch / L.hoch; KEGEL[87] = hell * hellLinear(U.hell * K.helligkeit); } // M13d
        punkt(e, o.vorne, 0); KEGEL[3] = hell * hellLinear(L.hell * K.helligkeit); KEGEL[7] = L.weit; KEGEL[11] = L.breit; KEGEL[15] = L.hoch;
        KEGEL[16] = farbe.r; KEGEL[17] = farbe.g; KEGEL[18] = farbe.b; KEGEL[19] = o.halb;
        KEGEL[27] = hell * L.reflektor;
        // M14: kaputte Scheinwerfer: nur noch der Kegel auf der heilen Seite, oder ein schwacher in der Mitte
        if (S.defekt) { const D = CONFIG.schaden.bild.licht, h = S.defekt === 2 ? D.schwach : D.einer; if (S.defekt === 1) { V.set(-S.seite * o.halb, o.vorne[1], o.vorne[2]); punkt(e, [V.x, V.y, V.z], 0); } KEGEL[19] = 0; KEGEL[3] *= h; KEGEL[87] *= h; KEGEL[27] *= h; }
      }
      if (nachts || S.imTunnel > 0) {
        const R = K.ruecklicht, fl = a.flammeSichtbar ? K.flamme : 0, s = bremse ? R.bremse : S.licht === 'aus' ? 0 : R.schein, w = rueck ? R.rueckfahr : 0;
        if (s + w + fl > 0) { punkt(e, o.hinten, 28); KEGEL[31] = 1; KEGEL[32] = rot.r * s + weiss.r * w + fl; KEGEL[33] = rot.g * s + weiss.g * w + fl * 0.35; KEGEL[34] = rot.b * s + weiss.b * w; KEGEL[35] = bremse || rueck ? R.weitBremse : R.weit; }
      }
    },
  };
  return S;
}
