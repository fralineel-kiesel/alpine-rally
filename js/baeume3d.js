// 3D-Bäume (M13a), seit M13a.1 als Klötzchen-Bäume: Die Formen aus Würfeln baut js/kloetzchen.js, hier werden sie gezeichnet.
// WO ein Baum steht, wie hoch und wie breit er ist, entscheidet weiter js/sprites.js – hier geht es nur ums Aussehen.
//  - Je Art mehrere Formen, jede in drei Grössenklassen (so bleiben die Würfel bei jedem Baum ungefähr gleich gross), dazu
//    Drehung, Grösse, Farbfamilie und Farbton aus den vorhandenen Werten des Baums: keine neue Zufallsfolge.
//  - Fünf Stufen: nah (Würfel ca. 35 cm), mittel (70 cm), fern (1.4 m), weit und Horizont (ein paar Blöcke). Beim Wechsel werden
//    beide kurz gerastert überblendet.
//  - Wenige Zeichenaufrufe je Stufe (nach Dreieckszahl aufgeteilt), für alle Arten zusammen. Die Bäume liegen in Zellen; was
//    die Kamera nicht sieht, wird gar nicht gezeichnet.
//  - Licht: normales Lambert-Licht mit flachen Flächen wie Gelände und Berge (Scheinwerfer treffen die Bäume später auch).
//  - Kamera in der Krone: Der Baum löst sich im Raster auf, bevor die Kamera hineinkommt.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { baueFeld, baueLaeufe, SPALTEN, KRONE, STAMM, SCHNEE, FLECK, MISCH } from './kloetzchen.js';

const TAU = Math.PI * 2, STUFEN = 5, ZEILE = 1024; // (ZEILE: Breite der Form-Texturen)
const TEIL = [1, 2, 4, 1, 1], BLOECKE = [0, 0, 0, 3, 2]; // je Stufe: Würfel zusammenfassen / nur so viele Blöcke

// Welche Art ist dieser Baum? (nordwald: die ersten 4 Varianten sind Fichten, die zwei letzten Kiefern)
export const nadelArt = (typ) => (typ === 'nordwald' ? (v) => (v < 4 ? 'fichte' : 'kiefer') : typ === 'kakteen' ? (v) => (v < 3 ? 'kaktus' : 'opuntie') : () => typ); // (M16a: kakteen)

// Fester "Zufall" aus den vorhandenen Werten eines Baums (keine neue Zufallsfolge)
const anteil = (x) => x - Math.floor(x);

// ---------------------------------------------------------------------
// Farben: eine Zeile je Art und Familie (sattes Grün, Blaugrün, Oliv, Ausreisser), Spalten siehe js/kloetzchen.js
// ---------------------------------------------------------------------
function bauePalette(arten) {
  const zeilen = [], je = [];
  for (const A of arten) {
    const l = [];
    for (const [name, gewicht] of Object.entries(A.familien)) {
      const f = CONFIG.baeume3d.farben[name], z = new Float32Array(SPALTEN * 4), c = new THREE.Color(), d = new THREE.Color();
      const setz = (i, hex, m = 1) => { c.set(hex); z.set([c.r * m, c.g * m, c.b * m, 1], i * 4); };
      const misch = (i, a, b, t) => { c.set(a).lerp(d.set(b), t); z.set([c.r, c.g, c.b, 1], i * 4); };
      for (let i = 0; i < 17; i++) misch(KRONE + i, f.toene[Math.min(4, i >> 2)], f.toene[Math.min(4, (i >> 2) + 1)], (i & 3) / 4);
      for (let i = 0; i < 4; i++) misch(STAMM + i, ...(f.stamm && !A.fleck ? f.stamm : A.stammFarben), i / 3); // (Birken bleiben weiss)
      const S = A.schneeFarben || ['#ffffff', '#ffffff'];
      for (let i = 0; i < 4; i++) misch(SCHNEE + i, S[0], S[1], i / 3);
      setz(FLECK, A.fleck || '#2b2723');
      for (let i = 0; i < 6; i++) misch(MISCH + i, f.toene[2], S[1], (i + 1) / 7);
      l.push({ name, gewicht, zeile: zeilen.length, duerr: !!f.duerr, ausreisser: !!f.ausreisser, hell: f.hell ?? 1 });
      zeilen.push(z);
    }
    je.push(l);
  }
  const daten = new Float32Array(SPALTEN * 4 * zeilen.length);
  zeilen.forEach((z, i) => daten.set(z, i * SPALTEN * 4));
  const t = new THREE.DataTexture(daten, SPALTEN, zeilen.length, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return { textur: t, je };
}

// Alle Formen einer Stufe in eine Zahlen-Textur: zuerst je Form ein Kopf (Höhe und Mitte in Würfeln, Breite, Anfang, Art und Zahl
// der Läufe), dann alle Läufe hintereinander
function formTextur(formen) {
  let n = Math.ceil(formen.length / 4) * 4; const ab = formen.map((f) => { const a = n; n += Math.ceil(f.laeufe.length / 4) * 4; return a; });
  const d = new Uint16Array(ZEILE * Math.ceil(n / ZEILE) * 4);
  formen.forEach((f, k) => {
    d.set([f.F.ny | f.F.mitte * 2 << 8, Math.round(f.F.B * 256), ab[k] / 4, f.art | f.laeufe.length << 3], k * 4);
    f.laeufe.forEach((l, i) => {
      const o = (ab[k] + i) * 4, b = l.box; // y um 32 verschoben (der Stamm reicht unter den Boden)
      d[o] = b[0] | b[1] << 8; d[o + 1] = (b[2] + 32) | (b[3] + 32) << 8; d[o + 2] = b[4] | b[5] << 8; d[o + 3] = l.ax | l.hoch << 2 | l.tief << 7;
    });
  });
  const t = new THREE.DataTexture(d, ZEILE, d.length / 4 / ZEILE, THREE.RGBAIntegerFormat, THREE.UnsignedShortType);
  t.internalFormat = 'RGBA16UI'; t.unpackAlignment = 2; t.needsUpdate = true;
  return t;
}
// Formen auf höchstens "teile" Zeichenaufrufe verteilen: In einem Aufruf rechnet jeder Baum mit so vielen Dreiecken wie die grösste Form
// darin. Gesucht ist die Aufteilung mit dem kleinsten Verschnitt (Formen nach Grösse geordnet, gewichtet mit der Zahl ihrer Bäume).
function aufteilen(zahl, gewicht, teile) {
  const ord = zahl.map((_, i) => i).sort((a, b) => zahl[a] - zahl[b]), n = ord.length, kosten = [new Float64Array(n + 1).fill(Infinity)], wo = [null];
  kosten[0][0] = 0;
  for (let t = 1; t <= teile; t++) {
    kosten.push(new Float64Array(n + 1).fill(Infinity)); wo.push(new Int32Array(n + 1)); kosten[t][0] = 0;
    for (let e = 1; e <= n; e++) { let g = 0; for (let a = e - 1; a >= 0; a--) { g += gewicht[ord[a]]; const k = kosten[t - 1][a] + (g + 0.01) * zahl[ord[e - 1]]; if (k < kosten[t][e]) { kosten[t][e] = k; wo[t][e] = a; } } }
  }
  const gruppen = []; for (let t = teile, e = n; e > 0; t--) { const a = wo[t][e]; gruppen.unshift(ord.slice(a, e)); e = a; }
  return gruppen;
}

const KOPF = /* glsl */ `
attribute vec4 aFuss;   // Fusspunkt in der Welt, Höhe
attribute vec4 aBaum;   // Breite, Drehung, Form + 512 x Farbzeile (ganze Zahl) + Farbton (Rest), Helligkeit
uniform highp usampler2D uFormen;
uniform highp sampler2D uPalette;
uniform vec4 uStufe;    // Wechsel: ab (von, bis), weg (von, bis) in Metern
uniform vec3 uKrone[8]; // Kronenprofil je Art: unten, Exponent, Zuschlag (Anteil der Breite, gemessen an den Würfeln)
uniform vec2 uFrei;     // auflösen von, bis (Abstand der Kamera zur Krone)
uniform vec3 uKamera;
varying vec2 vBlende;
uvec4 formWert(int i) { return texelFetch(uFormen, ivec2(i % ${ZEILE}, i / ${ZEILE}), 0); }
`;
const RASTER = /* glsl */ `
varying vec2 vBlende;
uniform vec2 uKontrast;  // Sonnenseite, Schattenseite
float raster4(vec2 p) { // Pixel-Raster 4x4 (0..1)
  ivec2 q = ivec2(mod(p, 4.0));
  int a = q.x ^ q.y, b = q.y;
  return (float(((a & 1) << 3) | ((b & 1) << 2) | (a & 2) | ((b & 2) >> 1)) + 0.5) / 16.0;
}
`;
// Jeder Lauf ist ein Viereck: Es steht an dem Ende, das zur Kamera zeigt (zwischen den Enden: gar nicht zu sehen).
const FLAECHE = /* glsl */ `
  int nr = int(position.x + 0.5), ecke = nr & 3;
  float zahl = floor(aBaum.z);
  int zeile = int(zahl) / 512, form = int(zahl) - zeile * 512, laufNr = nr >> 2;
  uvec4 kopf = formWert(form), lauf = laufNr < int(kopf.w >> 3) ? formWert(int(kopf.z) * 4 + laufNr) : uvec4(0u); // (kleinere Form: der Rest fällt weg)
  float cw = cos(aBaum.y), sw = sin(aBaum.y), mass = 0.5 * aBaum.x / (float(kopf.y) / 256.0), massY = 0.5 * aFuss.w / float(kopf.x & 255u);
  vec3 zk = uKamera - aFuss.xyz, mitte = vec3(float(kopf.x >> 8), 32.0, float(kopf.x >> 8));
  vec3 kam = vec3((zk.x * cw + zk.z * sw) / mass, zk.y / massY, (zk.z * cw - zk.x * sw) / mass) + mitte; // Kamera im Raster des Baums
  vec3 lo = vec3(float(lauf.x & 255u), float(lauf.y & 255u), float(lauf.z & 255u)), hi = vec3(float(lauf.x >> 8), float(lauf.y >> 8), float(lauf.z >> 8));
  int achse = int(lauf.w & 3u);
  bool vorn = kam[achse] > hi[achse], hinten = kam[achse] < lo[achse];
  float a = float(ecke == 1 || ecke == 2), b = float(ecke >= 2);
  if (hinten) a = 1.0 - a; // (Drehsinn: Vorderseite zur Kamera)
  vec3 roh = achse == 0 ? vec3(vorn ? hi.x : lo.x, mix(lo.y, hi.y, a), mix(lo.z, hi.z, b))
    : achse == 1 ? vec3(mix(lo.x, hi.x, b), vorn ? hi.y : lo.y, mix(lo.z, hi.z, a)) : vec3(mix(lo.x, hi.x, a), mix(lo.y, hi.y, b), vorn ? hi.z : lo.z);
  if ((!vorn && !hinten) || lauf.x == 0u) roh = lo;
  roh = (roh - mitte) * vec3(mass, massY, mass);
  vec3 flaeche = vec3(0.0); flaeche[achse] = vorn ? 1.0 : -1.0;
  flaeche = vec3(flaeche.x * cw - flaeche.z * sw, flaeche.y, flaeche.x * sw + flaeche.z * cw);
  float ton = (aBaum.z - zahl) * 2.0 - 1.0; // leicht wärmer oder kühler
  vColor = texelFetch(uPalette, ivec2(int(vorn ? (lauf.w >> 2) & 31u : (lauf.w >> 7) & 31u), zeile), 0).rgb * aBaum.w * vec3(1.0 + 0.12 * ton, 1.0 + 0.03 * ton, 1.0 - 0.1 * ton);
`;
function baumMaterial(textur, stufe, palette, uniforms) {
  const K = CONFIG.baeume3d, m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.defines = { KONTRAST: 'uKontrast' }; // (M13c: der Deckel des Scheinwerfers rechnet den Tag genauso, js/scheinwerfer.js)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uFormen: { value: textur }, uPalette: { value: palette.textur }, uStufe: uniforms.stufen[stufe], uKrone: uniforms.krone,
      uFrei: { value: new THREE.Vector2(...K.kameraFrei) }, uKamera: uniforms.kamera, uKontrast: { value: new THREE.Vector2(...K.kontrast) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${KOPF}`)
      .replace('#include <color_vertex>', FLAECHE)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = flaeche;')
      .replace('#include <begin_vertex>', /* glsl */ `
        vec3 transformed = aFuss.xyz + vec3(roh.x * cw - roh.z * sw, roh.y, roh.x * sw + roh.z * cw);
        float weit = length(zk.xz);
        // x: sichtbarer Anteil (Einblenden, Auflösen vor der Kamera), y: Anteil, der schon der nächsten Stufe gehört
        vBlende = vec2(uStufe.y > uStufe.x ? clamp((weit - uStufe.x) / (uStufe.y - uStufe.x), 0.0, 1.0) : 1.0,
          clamp((weit - uStufe.z) / (uStufe.w - uStufe.z), 0.0, 1.0));
        ${stufe === 0 ? /* glsl */ `
        vec3 krone = uKrone[int(kopf.w & 7u)];
        float hk = clamp((zk.y / aFuss.w - krone.x) / (1.0 - krone.x), 0.0, 1.0);
        float rk = 0.56 * aBaum.x * pow(1.0 - hk * 0.95, krone.y) + krone.z * aBaum.x;
        float ueber = max(0.0, zk.y - aFuss.w), unter = max(0.0, krone.x * aFuss.w * 0.8 - zk.y);
        float zurKrone = length(vec2(max(0.0, weit - rk), ueber + unter)) - max(0.0, rk - weit) * step(ueber + unter, 0.0);
        vBlende.x = smoothstep(uFrei.x, uFrei.y, zurKrone);` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${RASTER}`)
      .replace('#include <clipping_planes_fragment>', /* glsl */ `#include <clipping_planes_fragment>
        if (vBlende.x < 1.0 || vBlende.y > 0.0) { float ra = raster4(gl_FragCoord.xy); if (ra >= vBlende.x || ra < vBlende.y) discard; }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= uKontrast.x; reflectedLight.indirectDiffuse *= uKontrast.y;`);
  };
  m.customProgramCacheKey = () => `klotzbaum-${stufe === 0 ? 'nah' : 'fern'}`;
  return m;
}

// listen: [{ liste: [Baum …], art: (variante) => Name }]. Ergebnis: { an, setzeAn, aktualisiere(kamera), info, zuege }
export function baueBaeume3d(szene, listen) {
  const K = CONFIG.baeume3d, t0 = performance.now(), KL = K.groessen;
  const w = K.ueberblenden, G = [-1e6, ...K.wechsel, 1e6]; // Grenzen der Stufen (m)
  let faktor = 1; // < 1: im dichten Wald rücken die Grenzen etwas näher (dreieckeZiel)

  // --- Bäume sammeln und nach Zellen ordnen (alle Arten zusammen) ---
  const alle = [], artNamen = [];
  for (const { liste, art } of listen) for (const t of liste) {
    const name = art(t.variante); let a = artNamen.indexOf(name);
    if (a < 0) { a = artNamen.length; artNamen.push(name); }
    alle.push({ t, art: a });
  }
  const arten = artNamen.map((n) => K.arten[n]), palette = bauePalette(arten), Z = K.zelle, jeArt = Math.max(1, ...arten.map((A) => A.formen)) + 1;
  const uniforms = {
    kamera: { value: new THREE.Vector3() },
    krone: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(arten[i] ? arten[i].krone : [0, 1]), 0)) },
    stufen: [0, 1, 2, 3, 4].map((st) => ({ value: new THREE.Vector4(G[st] - w, G[st] + w, G[st + 1] - w, G[st + 1] + w) })),
  };
  const zellen = new Map();
  for (const b of alle) {
    const k = `${Math.floor(b.t.x / Z)},${Math.floor(b.t.z / Z)}`;
    if (!zellen.has(k)) zellen.set(k, []);
    zellen.get(k).push(b);
  }

  // --- Formen: je Grössenklasse, Art und Nummer ein Raster (letzte Nummer: der dürre Baum), daraus alle Stufen ---
  const verh = arten.map((A, a) => { const b = alle.find((x) => x.art === a).t; return b.b * A.breite / b.h; });
  const formen = KL.flatMap((H) => arten.flatMap((A, a) => Array.from({ length: jeArt }, (_, v) => { const v1 = v === jeArt - 1 ? A.formen : v % A.formen; return { art: a, F: baueFeld(A, H, verh[a], K.wuerfel, v1, v === jeArt - 1) }; })));
  // Umriss für die Kamera: so weit ragen einzelne Würfel über das Kronenprofil hinaus
  for (const { art, F } of formen) {
    const [unten, hoch] = arten[art].krone, u = uniforms.krone.value[art];
    for (let i = 0, y = -F.tief; y < F.ny; y++) {
      const rk = 0.56 * F.B * Math.pow(1 - Math.min(1, Math.max(0, ((y + 0.5) / F.ny - unten) / (1 - unten))) * 0.95, hoch);
      for (let z = 0; z < F.n; z++) for (let x = 0; x < F.n; x++, i++) if (F.a[i] && y >= 0) u.z = Math.max(u.z, (Math.hypot(x + 0.5 - F.mitte, z + 0.5 - F.mitte) - rk) / F.B);
    }
  }
  const jeKlasse = arten.length * jeArt, baeumeJeForm = new Uint32Array(formen.length), echt = []; // echt: Läufe je Stufe und Form

  // --- Bäume in einen Zahlenblock, Zelle für Zelle ---
  const N = alle.length, quelle = new Float32Array(N * 8), formNr = new Uint16Array(N), artNr = new Uint8Array(N), zl = [...zellen.values()], zInfo = new Float32Array(zl.length * 6);
  const grenzen = KL.slice(1).map((h, i) => Math.sqrt(h * KL[i])); // (Klassengrenzen: geometrische Mitte)
  // Ausreisser (gelblich, dürr): selten und nie zwei nahe beieinander (sonst sähe es nach Reihe oder Absicht aus)
  const auss = new Map(), WEIT = K.ausreisserAbstand;
  const frei = (x, z) => { const a = Math.floor(x / WEIT), b = Math.floor(z / WEIT); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const p of auss.get(`${i},${j}`) || []) if (Math.hypot(p[0] - x, p[1] - z) < WEIT) return false; const k = `${a},${b}`; if (!auss.has(k)) auss.set(k, []); auss.get(k).push([x, z]); return true; };
  const waehle = (l, u) => { let s = 0; for (const f of l) s += f.gewicht; u *= s; for (const f of l) { u -= f.gewicht; if (u < 0) return f; } return l[l.length - 1]; };
  const zahl = { ausreisser: 0, familien: {} };
  let i = 0;
  zl.forEach((bl, z) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    zInfo[z * 6 + 4] = i;
    for (const { t, art } of bl) {
      const A = arten[art], fam = palette.je[art];
      // eindeutige, aber feste Streuung je Baum
      const a = anteil(t.hell * 977.13 + t.variante * 0.37), b = anteil(t.hell * 3571.7 + (t.spiegeln ? 0.5 : 0)), c = anteil(t.hell * 131.9 + t.h * 7.31);
      const d = anteil(t.hell * 5171.3 + t.h * 91.7), e = anteil(t.hell * 7919.9 + t.x * 0.37 + t.z * 0.73);
      let kl = 0; while (kl < grenzen.length && t.h > grenzen[kl]) kl++;
      const f = d < K.ausreisser && t.h > 3 && frei(t.x, t.z) ? waehle(fam.filter((x) => x.ausreisser), e) : waehle(fam.filter((x) => !x.ausreisser), e);
      const form = f.duerr ? jeArt - 1 : (t.variante + (t.spiegeln ? 3 : 0) + Math.floor(a * A.formen)) % A.formen;
      if (f.ausreisser) zahl.ausreisser++; zahl.familien[f.name] = (zahl.familien[f.name] || 0) + 1;
      quelle.set([t.x, t.y, t.z, t.h, t.b * A.breite, b * TAU, kl * jeKlasse + art * jeArt + form + 512 * f.zeile + 0.02 + c * 0.96, t.hell * A.helligkeit * f.hell], i * 8);
      formNr[i] = kl * jeKlasse + art * jeArt + form; artNr[i] = art; baeumeJeForm[formNr[i]]++;
      x0 = Math.min(x0, t.x); x1 = Math.max(x1, t.x); z0 = Math.min(z0, t.z); z1 = Math.max(z1, t.z); y0 = Math.min(y0, t.y); y1 = Math.max(y1, t.y + t.h);
      i++;
    }
    zInfo[z * 6 + 5] = i;
    zInfo[z * 6] = (x0 + x1) / 2; zInfo[z * 6 + 1] = (y0 + y1) / 2; zInfo[z * 6 + 2] = (z0 + z1) / 2;
    zInfo[z * 6 + 3] = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 4;
  });

  // --- Zeichenaufrufe: je Stufe eine Form-Textur für alle, die Formen nach Grösse auf wenige Aufrufe verteilt ---
  const zuege = [], ziel = new Uint8Array(STUFEN * formen.length), gruppe = new THREE.Group();
  gruppe.name = 'baeume3d';
  for (let st = 0; st < STUFEN; st++) {
    const l = formen.map(({ art, F }) => ({ art, F, laeufe: baueLaeufe(F, TEIL[st], BLOECKE[st]) })), textur = formTextur(l), zahlen = l.map((f) => f.laeufe.length);
    for (const g of aufteilen(zahlen, baeumeJeForm, K.aufrufe[st])) {
      const nMax = zahlen[g[g.length - 1]]; if (!nMax) continue;
      const geo = new THREE.InstancedBufferGeometry(), nr = new Float32Array(nMax * 12), idx = new (nMax > 16000 ? Uint32Array : Uint16Array)(nMax * 6);
      for (let i = 0; i < nMax * 4; i++) nr[i * 3] = i; // position.x = Nummer der Ecke (die Lage steht in der Textur)
      for (let i = 0; i < nMax; i++) { const o = i * 6, e = i * 4; idx[o] = e; idx[o + 1] = e + 1; idx[o + 2] = e + 2; idx[o + 3] = e; idx[o + 4] = e + 2; idx[o + 5] = e + 3; }
      geo.setAttribute('position', new THREE.BufferAttribute(nr, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const max = Math.min(g.reduce((s, f) => s + baeumeJeForm[f], 0), K.max[st]) || 1, puffer = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 8), 8);
      puffer.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aFuss', new THREE.InterleavedBufferAttribute(puffer, 4, 0));
      geo.setAttribute('aBaum', new THREE.InterleavedBufferAttribute(puffer, 4, 4));
      geo.instanceCount = 0;
      const mesh = new THREE.Mesh(geo, baumMaterial(textur, st, palette, uniforms));
      mesh.name = `baum-${st}-${nMax * 2}`;
      mesh.frustumCulled = false;
      gruppe.add(mesh);
      for (const f of g) ziel[st * formen.length + f] = zuege.length;
      // (bereich: ein einziges, immer wieder benutztes Objekt – kein Garbage beim Hochladen)
      zuege.push({ stufe: st, formen: g, mesh, puffer, max, dreiecke: nMax * 2, textur, bereich: { start: 0, count: 0 } });
    }
    echt.push(zahlen);
  }
  szene.add(gruppe);

  const letzte = { x: 1e9, y: 0, z: 0, rx: 0, ry: 0, rz: 0, fov: 0 }, m4 = new THREE.Matrix4(), blick = new THREE.Vector3();
  const n = new Int32Array(zuege.length); // Zähler je Zeichenaufruf
  const E = new Float32Array(16), nFormen = formen.length, nZellen = zl.length; // E: vier Seitenebenen (nx, ny, nz, d)
  const info = { dreiecke: 0, aufrufe: 0, sichtbar: 0, stufen: [0, 0, 0, 0, 0], faktor: 1, ueberlauf: 0, gesamt: N, bauMs: 0 };
  const S = {
    an: true, gruppe, zuege, info, uniforms, quelle, formNr, artNr, artNamen, ziel, zahl, formen, echt, // (Tests)
    setzeAn(an) { S.an = !!an; gruppe.visible = S.an; letzte.x = 1e9; },
    neu() { letzte.x = 1e9; }, // (Tests) Auswahl beim nächsten Bild neu rechnen
    // jedes Bild: sichtbare Zellen suchen und die Bäume auf die Stufen verteilen (nur wenn sich die Kamera bewegt hat)
    aktualisiere(kamera) {
      if (!S.an) { info.dreiecke = info.aufrufe = info.sichtbar = 0; return; }
      const p = kamera.position;
      uniforms.kamera.value.copy(p);
      kamera.getWorldDirection(blick);
      const dx = p.x - letzte.x, dy = p.y - letzte.y, dz = p.z - letzte.z, dreh = blick.x * letzte.rx + blick.y * letzte.ry + blick.z * letzte.rz;
      if (dx * dx + dy * dy + dz * dz < K.neuAb * K.neuAb && dreh > K.neuDreh && kamera.fov === letzte.fov) return;
      letzte.x = p.x; letzte.y = p.y; letzte.z = p.z; letzte.rx = blick.x; letzte.ry = blick.y; letzte.rz = blick.z; letzte.fov = kamera.fov;
      kamera.updateMatrixWorld();
      m4.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse);
      const e = m4.elements;
      for (let k = 0; k < 4; k++) {
        const sp = k >> 1, vz = k & 1 ? -1 : 1;
        const nx = e[3] + vz * e[sp], ny = e[7] + vz * e[4 + sp], nz = e[11] + vz * e[8 + sp], d = e[15] + vz * e[12 + sp], l = Math.sqrt(nx * nx + ny * ny + nz * nz);
        E[k * 4] = nx / l; E[k * 4 + 1] = ny / l; E[k * 4 + 2] = nz / l; E[k * 4 + 3] = d / l;
      }
      // Dichter Wald: die feinste Grenze rückt zuerst näher (die anderen weniger stark), bis die Dreiecke ins Budget passen (wird überblendet)
      if (info.dreiecke) {
        const soll = Math.max(K.faktorMin, Math.min(1, faktor * Math.sqrt(K.dreieckeZiel / info.dreiecke)));
        faktor += Math.max(info.dreiecke > K.dreieckeZiel * 1.25 ? -0.12 : -0.03, Math.min(0.01, (soll - faktor) * (soll < faktor ? 0.6 : 0.2)));
      }
      info.faktor = faktor;
      for (let st = 1; st < STUFEN; st++) {
        G[st] = K.wechsel[st - 1] * (st === 1 ? faktor : st < 4 ? 0.25 + 0.75 * faktor : 0.7 + 0.3 * faktor);
        const a = uniforms.stufen[st - 1].value, b = uniforms.stufen[st].value;
        a.z = b.x = G[st] - w; a.w = b.y = G[st] + w;
      }
      const luft = w + K.neuAb + 0.1;
      info.dreiecke = 0; info.aufrufe = 0; info.sichtbar = 0; info.stufen.fill(0); n.fill(0);
      for (let z = 0; z < nZellen; z++) {
        const o = z * 6, cx = zInfo[o], cy = zInfo[o + 1], cz = zInfo[o + 2], r = zInfo[o + 3] + K.randLuft;
        if (E[0] * cx + E[1] * cy + E[2] * cz + E[3] < -r || E[4] * cx + E[5] * cy + E[6] * cz + E[7] < -r ||
          E[8] * cx + E[9] * cy + E[10] * cz + E[11] < -r || E[12] * cx + E[13] * cy + E[14] * cz + E[15] < -r) continue;
        const bis = zInfo[o + 5];
        for (let i = zInfo[o + 4]; i < bis; i++) {
          const j = i * 8, ex = quelle[j] - p.x, ez = quelle[j + 2] - p.z, weit = Math.sqrt(ex * ex + ez * ez);
          for (let st = 0; st < STUFEN; st++) {
            if (weit < G[st] - luft || weit > G[st + 1] + luft) continue; // (im Überblenden gehört ein Baum zu zwei Stufen)
            const zi = ziel[st * nFormen + formNr[i]], M = zuege[zi];
            if (n[zi] >= M.max) { info.ueberlauf++; continue; }
            const f = M.puffer.array, g = n[zi]++ * 8;
            for (let k = 0; k < 8; k++) f[g + k] = quelle[j + k];
          }
        }
      }
      for (let k = 0; k < zuege.length; k++) {
        const m = zuege[k], ns = n[k];
        m.mesh.visible = ns > 0; m.mesh.geometry.instanceCount = ns;
        if (ns) { m.bereich.count = ns * 8; m.puffer.updateRanges.length = 0; m.puffer.updateRanges.push(m.bereich); m.puffer.needsUpdate = true; info.aufrufe++; }
        info.stufen[m.stufe] += ns; info.sichtbar += ns; info.dreiecke += ns * m.dreiecke;
      }
    },
  };
  info.bauMs = Math.round(performance.now() - t0);
  return S;
}
