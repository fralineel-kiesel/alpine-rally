// 3D-Bäume (M13a): Low-Poly-Modelle aus Code statt der flachen Bildchen (js/sprites.js bleibt für BÄUME = EINFACH).
// WO ein Baum steht, wie hoch und wie breit er ist, entscheidet weiter js/sprites.js – hier geht es nur ums Aussehen.
//  - Je Art mehrere Formen (Punkte in einer kleinen Zahlen-Textur, eine Zeile je Form), dazu Drehung, Grösse und Farbton
//    aus den vorhandenen Werten des Baums (variante, hell, spiegeln): keine neue Zufallsfolge.
//  - Fünf Stufen: nah (Aststufen mit Zacken), mittel, fern, weit (6-8 Dreiecke), Horizont (3 Dreiecke). Beim Wechsel werden beide kurz gerastert überblendet.
//  - Ein Zeichenaufruf je Art und Stufe. Die Bäume liegen in Zellen; was die Kamera nicht sieht, wird gar nicht gezeichnet.
//  - Licht: normales Lambert-Licht mit flachen Flächen wie Gelände und Berge (Scheinwerfer treffen die Bäume später auch).
//  - Kamera in der Krone: Der Baum löst sich im Raster auf, bevor die Kamera hineinkommt.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall } from './util.js';

const TAU = Math.PI * 2, STUFEN = 5;

// ---------------------------------------------------------------------
// Formen bauen: Punkte (x, y, z; Höhe 0..1, Kronenradius 0..0.5) und Farben, dazu die Dreiecke.
// Alle Formen einer Art und Stufe haben gleich viele Punkte und dieselben Dreiecke (nur die Lage ist anders).
// ---------------------------------------------------------------------
function baukasten() {
  const pos = [], farbe = [], idx = [];
  return {
    pos, farbe, idx,
    punkt(x, y, z, f) { pos.push(x, y, z); farbe.push(f.r, f.g, f.b); return pos.length / 3 - 1; },
    ring(n, fn) { const r = []; for (let k = 0; k < n; k++) r.push(fn(k, (k / n) * TAU)); return r; },
    // Fächer von einer Spitze zu einem Ring (aussen = Vorderseite, Ring gegen den Uhrzeigersinn von oben gesehen mit z nach vorn)
    faecher(spitze, ring, unten = false) {
      for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length]; if (unten) idx.push(spitze, a, b); else idx.push(spitze, b, a); }
    },
    band(oben, unten) {
      for (let k = 0; k < oben.length; k++) {
        const k2 = (k + 1) % oben.length;
        idx.push(oben[k], unten[k2], unten[k], oben[k], oben[k2], unten[k2]);
      }
    },
    // Band von einem Ring mit n Punkten zu einem mit 2n (Zacken): gerade Punkte aussen gehören zum inneren Punkt k/2
    bandHalb(oben, unten) {
      const n = oben.length;
      for (let k = 0; k < n; k++) {
        const k2 = (k + 1) % n, a = unten[2 * k], b = unten[2 * k + 1], c = unten[2 * k2];
        idx.push(oben[k], b, a, oben[k], oben[k2], b, oben[k2], c, b);
      }
    },
  };
}
const C = (hex, m = 1) => new THREE.Color(hex).multiplyScalar(m);
const misch = (a, b, t) => a.clone().lerp(b, t);

// Stamm: leicht konisch, reicht etwas in den Boden (Hang)
function stamm(B, A, F, seiten, yOben, rnd, schief = [0, 0]) {
  const r = A.stammDicke, u = C(F.stammDunkel), o = C(F.stamm);
  if (seiten === 3) { // fern: nur eine schmale Spitze
    B.faecher(B.punkt(schief[0], yOben, schief[1], o), B.ring(3, (k, w) => B.punkt(Math.cos(w) * r * 1.3, -0.07, Math.sin(w) * r * 1.3, u)));
    return;
  }
  const unten = B.ring(seiten, (k, w) => B.punkt(Math.cos(w) * r * 1.25, -0.07, Math.sin(w) * r * 1.25, u));
  const oben = B.ring(seiten, (k, w) => B.punkt(Math.cos(w) * r * 0.7 + schief[0], yOben, Math.sin(w) * r * 0.7 + schief[1], o));
  B.band(oben, unten);
}

// Nadelbaum aus hängenden Aststufen. stufe: 0 nah, 1 mittel, 2 fern, 3 weit (ohne Stamm), 4 Horizont (eine Spitze)
function nadelForm(A, F, stufe, rnd) {
  const B = baukasten();
  const n = [A.stufen, A.stufen, 3, 2, 1][stufe], m = [A.zacken * 2, A.zacken, 4, 3, 3][stufe];
  // gleiche Zahlen für alle Stufen: Lehnen, Fülle, Lücken
  const lehnen = rnd() * TAU, lehn = rnd() * A.schief, fuelle = 0.88 + rnd() * 0.2, bauch = 0.8 + rnd() * 0.4, kU = A.kroneUnten * (0.75 + rnd() * 0.55);
  const luecke = 1 + Math.floor(rnd() * (A.stufen - 2)), lueckeTiefe = 0.72 + rnd() * 0.2;
  const dunkel = C(F.dunkel), mittel = C(F.mittel), hell = C(F.hell), schnee = F.schnee ? C(F.schnee) : null, schneeRand = F.schnee ? C(F.schneeRand) : null;
  if (stufe < 3) stamm(B, A, F, [5, 4, 3][stufe], kU + [0.12, 0.12, 0.3][stufe], rnd);
  const saat = Math.floor(rnd() * 1e6);
  for (let i = 0; i < n; i++) {
    const rnd = zufall(saat + i * 17); // je Aststufe: nah und mittel liegen genau aufeinander (ruhiger Wechsel)
    const t = i / n, tO = (i + 1) / n; // 0 = unterste Stufe
    const yU = kU + (1 - kU) * Math.pow(t, 0.93) - 0.01, hS = (1 - kU) / n;
    const yO = i === n - 1 ? 1 : Math.min(0.985, yU + hS * (stufe > 1 ? 2.1 : A.ueberlappung));
    let R = 0.5 * fuelle * Math.pow(1 - t * 0.93, A.spitz * bauch) * (stufe > 1 ? 0.93 : 1);
    if (stufe < 2 && Math.round(t * A.stufen) === luecke) R *= lueckeTiefe;
    R *= 0.93 + rnd() * 0.14;
    const mx = Math.cos(lehnen) * lehn * yU * yU + (rnd() - 0.5) * 0.03, mz = Math.sin(lehnen) * lehn * yU * yU + (rnd() - 0.5) * 0.03;
    const sx = Math.cos(lehnen) * lehn * yO * yO, sz = Math.sin(lehnen) * lehn * yO * yO;
    const dreh = rnd() * TAU, kippW = rnd() * TAU, kipp = (rnd() - 0.5) * hS * 0.7;
    if (stufe === 4) R *= 0.86; else if (stufe === 3) R *= 1.08; // (dreieckige Kegel: gleiche Breite im Bild)
    const cS = schnee ? schnee : misch(dunkel, mittel, 0.35 + 0.4 * tO), cT = schnee && stufe > 2 ? misch(mittel, schnee, 0.45) : misch(mittel, hell, 0.25 + 0.5 * tO), cI = misch(dunkel, mittel, 0.2);
    const spitze = B.punkt(sx, yO, sz, cS);
    const zack = (k) => (stufe === 0 ? (k % 2 ? 1 - A.zackenTiefe : 1) : 1);
    const wurf = []; for (let k = 0; k < m; k++) wurf.push(stufe === 0 && k % 2 ? 0.96 : 0.86 + rnd() * 0.26);
    const lage = (k, w, r, y) => [mx + Math.cos(w + dreh) * r, y + Math.cos(w + dreh - kippW) * kipp, mz + Math.sin(w + dreh) * r];
    const haengen = (k) => (stufe === 0 && k % 2 ? hS * 0.28 : 0); // Spitzen der Äste hängen tiefer als die Kerben
    // Unterer Rand: Spitzen aussen (gerade Nummern), Kerben dazwischen
    const ringU = () => B.ring(m, (k, w) => B.punkt(...lage(k, w, R * wurf[k] * (stufe === 0 ? zack(k) : 0.95), yU + haengen(k)), cT));
    if (stufe === 0 || (schnee && stufe < 3)) {
      // Mittelring (halb so viele Punkte): oben flacher, aussen hängend (geschwungene Äste); bei Schnee die Grenze der Haube
      const a = schnee ? 0.68 : 0.5, yM = yO + (yU - yO) * (schnee ? 0.62 : 0.4), h = stufe === 0 ? 2 : 1, mM = m / h;
      const mitte = (r, dy, f) => B.ring(mM, (k, w) => B.punkt(...lage(k, w, R * a * wurf[k * h] * r, yM + dy), f));
      const ringM = mitte(1, 0, schnee ? schneeRand : misch(dunkel, mittel, 0.6 + 0.4 * tO));
      B.faecher(spitze, ringM);
      let innen = ringM;
      if (schnee) { // Schneehaube mit Rand: der Schnee liegt auf, darunter kommen die grünen Zweige hervor
        innen = mitte(stufe === 0 ? 0.96 : 1, stufe === 0 ? -hS * 0.12 : 0, cI);
        if (stufe === 0) B.band(ringM, innen);
      }
      const u = ringU();
      if (stufe === 0) { B.bandHalb(innen, u); B.faecher(B.punkt(mx, yU + hS * 0.45, mz, C(F.innen)), u.filter((_, k) => k % 2 === 0), true); } else B.band(innen, u); // Unterseite dunkel (nur nah)
    } else B.faecher(spitze, ringU());
  }
  return B;
}

// Klumpen (Laub, Kiefernbüschel): verformtes Ikosaeder (nah/mittel) oder Oktaeder (fern)
const IKO = (() => {
  const g = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, g);
  const p = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((v) => v.map((x) => x / l));
  return { p, f: [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] };
})();
const OKT = { p: [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]], f: [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]] };
function klumpen(B, form, x, y, z, rx, ry, rz, rnd, rauh, unten, oben) {
  const d = rnd() * TAU, c = Math.cos(d), s = Math.sin(d), ab = B.pos.length / 3;
  for (const [px, py, pz] of form.p) {
    const r = 1 + (rnd() - 0.5) * rauh, qx = px * c - pz * s, qz = px * s + pz * c;
    B.punkt(x + qx * rx * r, y + py * ry * r, z + qz * rz * r, misch(unten, oben, Math.min(1, Math.max(0, 0.5 + py * 0.62))));
  }
  for (const [a, b2, c2] of form.f) B.idx.push(ab + a, ab + b2, ab + c2);
}

// Kiefer: hoher, rötlicher Stamm, oben flache Nadelbüschel, dazwischen Luft
function kieferForm(A, F, stufe, rnd) {
  const B = baukasten(), dunkel = C(F.dunkel), hell = C(F.hell), mittel = C(F.mittel);
  const lehnen = rnd() * TAU, lehn = rnd() * A.schief, kU = A.kroneUnten * (0.85 + rnd() * 0.3);
  const n = [A.bueschel, A.bueschel, 2, 1][stufe], form = stufe < 1 ? IKO : OKT;
  if (stufe === 4) { const s = B.punkt(0, 0.98, 0, mittel); B.faecher(s, B.ring(3, (k, w) => B.punkt(Math.cos(w) * 0.36, kU, Math.sin(w) * 0.36, dunkel))); return B; }
  if (stufe < 3) stamm(B, { stammDicke: A.stammDicke }, F, [5, 4, 3][stufe], 0.9, rnd, [Math.cos(lehnen) * lehn, Math.sin(lehnen) * lehn]);
  const w0 = rnd() * TAU, breit = 0.85 + rnd() * 0.25;
  const saat = Math.floor(rnd() * 1e6);
  for (let i = 0; i < n; i++) {
    const rnd = zufall(saat + i * 17);
    const t = n > 1 ? i / (n - 1) : 0.45, y = kU + (0.93 - kU) * (n === 2 ? 0.2 + 0.62 * t : t), w = w0 + i * 2.4 + (rnd() - 0.5) * 0.7;
    const aussen = n < 3 ? 0 : (1 - 0.8 * t) * 0.2 * breit * (0.6 + rnd() * 0.6), r = (0.33 - 0.12 * t) * breit * (0.85 + rnd() * 0.3) * [1, 1.12, 1.25, 1.3][stufe];
    klumpen(B, form, Math.cos(w) * aussen + Math.cos(lehnen) * lehn * y, y, Math.sin(w) * aussen + Math.sin(lehnen) * lehn * y,
      r, (0.07 + rnd() * 0.025) * [1, 1.2, 2.3, 4][stufe], r, rnd, 0.4, dunkel, misch(mittel, hell, 0.3 + 0.5 * t));
  }
  return B;
}

// Laubbaum und Birke: Stamm und eine lockere Krone aus mehreren Klumpen (grosse zuerst: die mittlere Stufe lässt nur die kleinen weg).
// Birke: heller Stamm mit dunklen Flecken bis in die Krone, kleinere, hohe Klumpen mit Luft dazwischen.
function laubForm(A, F, stufe, rnd) {
  const B = baukasten(), dunkel = C(F.dunkel), mittel = C(F.mittel), hell = C(F.hell);
  const lehnen = rnd() * TAU, lehn = rnd() * A.schief, lx = Math.cos(lehnen) * lehn, lz = Math.sin(lehnen) * lehn;
  const hoch = 0.93 + rnd() * 0.14, voll = 0.9 + rnd() * 0.2, w0 = rnd() * TAU, saat = Math.floor(rnd() * 1e6);
  if (stufe === 4) { // Horizont
    const s = B.punkt(0, 1, 0, misch(mittel, hell, 0.6));
    B.faecher(s, B.ring(3, (k, w) => B.punkt(Math.cos(w) * 0.46, A.kroneUnten, Math.sin(w) * 0.46, mittel)));
    return B;
  }
  if (stufe < 3) stamm(B, A, F, [6, 4, 3][stufe], A.stammBis, rnd, [lx * A.stammBis, lz * A.stammBis]);
  if (F.fleck && stufe < 2) { // dunkle Flecken: kleine Flächen knapp vor der Rinde
    const f = C(F.fleck);
    for (let i = 0; i < (stufe ? 5 : 11); i++) {
      const y = 0.03 + (i / (stufe ? 5 : 11)) * (A.stammBis - 0.08) + rnd() * 0.03, w = i * 2.3 + rnd(), h = 0.008 + rnd() * 0.012, d = 0.55 + rnd() * 0.5;
      const r = A.stammDicke * (1.25 - 0.55 * y / A.stammBis) * 1.03, q = [];
      for (const [dw, dy] of [[-d, -h], [d, -h * 0.4], [d, h * 0.6], [-d, h]]) q.push(B.punkt(lx * y + Math.cos(w + dw) * r, y + dy, lz * y + Math.sin(w + dw) * r, f));
      const m = B.punkt(lx * y + Math.cos(w) * r * 1.2, y, lz * y + Math.sin(w) * r * 1.2, f); // (leicht gewölbt um den Stamm)
      for (let k = 0; k < 4; k++) B.idx.push(m, q[(k + 1) % 4], q[k]);
    }
  }
  const n = [A.klumpen, A.klumpen - 3, 1, 1][stufe], mitteY = (A.kroneUnten + 1) / 2, halbY = (1 - A.kroneUnten) / 2;
  for (let i = 0; i < n; i++) {
    const r1 = zufall(saat + i * 31), u = r1(), v = r1();
    if (stufe > 1) { // fern: ein einziger, passend grosser Klumpen
      klumpen(B, stufe === 2 ? IKO : OKT, lx, mitteY * hoch, lz, 0.4 * voll, halbY * [0, 0, 0.92, 1.12][stufe], 0.4 * voll, r1, 0.35, dunkel, misch(mittel, hell, 0.55));
      continue;
    }
    // Klumpen in einer Schraube von unten nach oben um die Mitte, der erste grosse in der Mitte
    const t = i === 0 ? 0.5 : ((i * 0.618) % 1), w = w0 + i * 2.4 + (u - 0.5) * 0.8, gross = i === 0 ? 1 : 0.62 + 0.3 * v - i * 0.015;
    const bauch = Math.sqrt(Math.max(0, 1 - (t * 1.7 - 0.75) ** 2)), aussen = i === 0 ? 0 : A.streuung * voll * bauch * (0.8 + 0.4 * u);
    const r = A.klumpenR * gross * voll, ry = r * A.klumpenHoch;
    const y = Math.min(1 - ry * 0.95, A.kroneUnten + ry * 0.8 + (1 - A.kroneUnten - ry * 1.7) * t) * hoch;
    const oben = misch(mittel, hell, 0.25 + 0.65 * t), unten = misch(dunkel, mittel, 0.1 + 0.5 * t);
    klumpen(B, IKO, lx * y + Math.cos(w) * aussen, y, lz * y + Math.sin(w) * aussen, r, ry, r * (0.9 + 0.2 * v), r1, 0.42, unten, oben);
  }
  return B;
}

// ---------------------------------------------------------------------
// Arten: welche Form gehört zu welchem Baum (deko.nadelbaum / deko.laubbaum der Strecke)
// ---------------------------------------------------------------------
const BAU = { nadel: nadelForm, kiefer: kieferForm, laub: laubForm };

// Welche Art ist dieser Baum? (nordwald: die ersten 4 Varianten der Bildchen sind Fichten, die zwei letzten Kiefern)
export const nadelArt = (typ) => (typ === 'nordwald' ? (v) => (v < 4 ? 'fichte' : 'kiefer') : () => typ);

// Fester "Zufall" aus den vorhandenen Werten eines Baums (keine neue Zufallsfolge)
const anteil = (x) => x - Math.floor(x);

function baueArt(name, uniforms) {
  const K = CONFIG.baeume3dAlt, A = K.arten[name], F = A.farben, formen = A.formen;
  const stufen = [];
  for (let st = 0; st < STUFEN; st++) {
    let kasten = null, daten = null, punkte = 0;
    for (let v = 0; v < formen; v++) {
      const B = BAU[A.bau](A, F, st, zufall(A.seed + v * 101)); // (je Form dieselbe Folge in allen Stufen: gleiche Haltung)
      if (!kasten) { kasten = B; punkte = B.pos.length / 3; daten = new Float32Array(punkte * formen * 4); }
      for (let i = 0; i < punkte; i++) for (let k = 0; k < 3; k++) daten[(v * punkte + i) * 4 + k] = B.pos[i * 3 + k];
    }
    const textur = new THREE.DataTexture(daten, punkte, formen, THREE.RGBAFormat, THREE.FloatType);
    textur.needsUpdate = true;
    const geo = new THREE.InstancedBufferGeometry();
    const nr = new Float32Array(punkte * 3);
    for (let i = 0; i < punkte; i++) nr[i * 3] = i; // position.x = Nummer des Punkts (die Lage steht in der Textur)
    geo.setAttribute('position', new THREE.BufferAttribute(nr, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(kasten.farbe, 3));
    geo.setIndex(kasten.idx);
    stufen.push({ geo, dreiecke: kasten.idx.length / 3, material: baumMaterial(textur, st, A, uniforms) });
  }
  return stufen;
}

const KOPF = /* glsl */ `
attribute vec4 aFuss;   // Fusspunkt in der Welt, Höhe
attribute vec4 aBaum;   // Breite, Drehung, Form (ganze Zahl) + Farbton (Rest), Helligkeit
uniform highp sampler2D uFormen;
uniform vec4 uStufe;    // Wechsel: ab (von, bis), weg (von, bis) in Metern
uniform vec4 uKrone;    // Kronenprofil: unten, Exponent, auflösen von, bis (Abstand der Kamera zur Krone)
uniform vec3 uKamera;
varying vec2 vBlende;
flat varying float vFacette; // jede Fläche eine Spur anders (wie die Berge)
`;
const RASTER = /* glsl */ `
varying vec2 vBlende;
flat varying float vFacette;
uniform vec2 uKontrast;  // Sonnenseite, Schattenseite
float raster4(vec2 p) { // Pixel-Raster 4x4 (0..1)
  ivec2 q = ivec2(mod(p, 4.0));
  int a = q.x ^ q.y, b = q.y;
  return (float(((a & 1) << 3) | ((b & 1) << 2) | (a & 2) | ((b & 2) >> 1)) + 0.5) / 16.0;
}
`;
function baumMaterial(textur, stufe, A, uniforms) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uFormen: { value: textur }, uStufe: uniforms.stufen[stufe], uKrone: { value: new THREE.Vector4(...A.krone, ...CONFIG.baeume3dAlt.kameraFrei) }, uKamera: uniforms.kamera, uKontrast: { value: new THREE.Vector2(...CONFIG.baeume3dAlt.kontrast) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${KOPF}`)
      .replace('#include <color_vertex>', /* glsl */ `
        vFacette = 0.92 + 0.16 * fract(sin(position.x * 12.9898 + floor(aBaum.z) * 4.1) * 43758.5453);
        float ton = fract(aBaum.z) * 2.0 - 1.0; // leicht wärmer oder kühler
        vColor = color * aBaum.w * vec3(1.0 + 0.2 * ton, 1.0 + 0.05 * ton, 1.0 - 0.14 * ton);`)
      .replace('#include <begin_vertex>', /* glsl */ `
        vec3 roh = texelFetch(uFormen, ivec2(int(position.x + 0.5), int(aBaum.z)), 0).xyz;
        float cw = cos(aBaum.y), sw = sin(aBaum.y);
        vec3 transformed = aFuss.xyz + vec3((roh.x * cw - roh.z * sw) * aBaum.x, roh.y * aFuss.w, (roh.x * sw + roh.z * cw) * aBaum.x);
        vec3 zk = uKamera - aFuss.xyz;
        float weit = length(zk.xz);
        // x: sichtbarer Anteil (Einblenden, Auflösen vor der Kamera), y: Anteil, der schon der nächsten Stufe gehört
        vBlende = vec2(uStufe.y > uStufe.x ? clamp((weit - uStufe.x) / (uStufe.y - uStufe.x), 0.0, 1.0) : 1.0,
          clamp((weit - uStufe.z) / (uStufe.w - uStufe.z), 0.0, 1.0));
        ${stufe === 0 ? /* glsl */ `
        float hk = clamp((zk.y / aFuss.w - uKrone.x) / (1.0 - uKrone.x), 0.0, 1.0);
        float rk = 0.56 * aBaum.x * pow(1.0 - hk * 0.95, uKrone.y);
        float ueber = max(0.0, zk.y - aFuss.w), unter = max(0.0, uKrone.x * aFuss.w * 0.8 - zk.y);
        float zurKrone = length(vec2(max(0.0, weit - rk), ueber + unter)) - max(0.0, rk - weit) * step(ueber + unter, 0.0);
        vBlende.x = smoothstep(uKrone.z, uKrone.w, zurKrone);` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${RASTER}`)
      .replace('#include <clipping_planes_fragment>', /* glsl */ `#include <clipping_planes_fragment>
        if (vBlende.x < 1.0 || vBlende.y > 0.0) { float ra = raster4(gl_FragCoord.xy); if (ra >= vBlende.x || ra < vBlende.y) discard; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vFacette;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= uKontrast.x; reflectedLight.indirectDiffuse *= uKontrast.y;`);
  };
  m.customProgramCacheKey = () => `baum-${stufe === 0 ? 'nah' : 'fern'}`;
  return m;
}

// listen: [{ liste: [Baum …], art: (variante) => Name }]. Ergebnis: { an, setzeAn, aktualisiere(kamera), info, meshes }
export function baueBaeume3d(szene, listen) {
  const K = CONFIG.baeume3dAlt, t0 = performance.now();
  const w = K.ueberblenden, G = [-1e6, ...K.wechsel, 1e6]; // Grenzen der Stufen (m)
  let faktor = 1; // < 1: im dichten Wald rücken die Grenzen etwas näher (dreieckeZiel)
  const uniforms = {
    kamera: { value: new THREE.Vector3() },
    stufen: [0, 1, 2, 3, 4].map((st) => ({ value: new THREE.Vector4(G[st] - w, G[st] + w, G[st + 1] - w, G[st + 1] + w) })),
  };
  // --- Bäume nach Art sortieren ---
  const jeArt = new Map();
  for (const { liste, art } of listen) for (const t of liste) {
    const a = art(t.variante);
    if (!jeArt.has(a)) jeArt.set(a, []);
    jeArt.get(a).push(t);
  }
  const Z = K.zelle, arten = [], gruppe = new THREE.Group();
  gruppe.name = 'baeume3d-alt';
  for (const [name, liste] of jeArt) {
    const A = K.arten[name], stufen = baueArt(name, uniforms);
    const zellen = new Map();
    for (const t of liste) {
      const k = `${Math.floor(t.x / Z)},${Math.floor(t.z / Z)}`;
      if (!zellen.has(k)) zellen.set(k, []);
      zellen.get(k).push(t);
    }
    const N = liste.length, quelle = new Float32Array(N * 8), zl = [...zellen.values()], zInfo = new Float32Array(zl.length * 6);
    let i = 0;
    zl.forEach((bl, z) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      zInfo[z * 6 + 4] = i;
      for (const t of bl) {
        // eindeutige, aber feste Streuung je Baum
        const a = anteil(t.hell * 977.13 + t.variante * 0.37), b = anteil(t.hell * 3571.7 + (t.spiegeln ? 0.5 : 0)), c = anteil(t.hell * 131.9 + t.h * 7.31);
        const form = (t.variante + (t.spiegeln ? 3 : 0) + Math.floor(a * A.formen)) % A.formen;
        quelle.set([t.x, t.y, t.z, t.h, t.b * A.breite, b * TAU, form + 0.02 + c * 0.96, t.hell * A.helligkeit], i * 8);
        x0 = Math.min(x0, t.x); x1 = Math.max(x1, t.x); z0 = Math.min(z0, t.z); z1 = Math.max(z1, t.z); y0 = Math.min(y0, t.y); y1 = Math.max(y1, t.y + t.h);
        i++;
      }
      zInfo[z * 6 + 5] = i;
      zInfo[z * 6] = (x0 + x1) / 2; zInfo[z * 6 + 1] = (y0 + y1) / 2; zInfo[z * 6 + 2] = (z0 + z1) / 2;
      zInfo[z * 6 + 3] = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 4;
    });
    const meshes = stufen.map((s, st) => {
      const max = Math.min(N, K.max[st]);
      const puffer = new THREE.InstancedInterleavedBuffer(new Float32Array(max * 8), 8);
      puffer.setUsage(THREE.DynamicDrawUsage);
      s.geo.setAttribute('aFuss', new THREE.InterleavedBufferAttribute(puffer, 4, 0));
      s.geo.setAttribute('aBaum', new THREE.InterleavedBufferAttribute(puffer, 4, 4));
      s.geo.instanceCount = 0;
      const mesh = new THREE.Mesh(s.geo, s.material);
      mesh.name = `baumalt-${name}-${st}`;
      mesh.frustumCulled = false;
      gruppe.add(mesh);
      return { mesh, puffer, max, n: 0, dreiecke: s.dreiecke };
    });
    arten.push({ name, N, quelle, zInfo, zellen: zl.length, meshes });
  }
  szene.add(gruppe);

  const letzte = { x: 1e9, y: 0, z: 0, rx: 0, ry: 0, rz: 0, fov: 0 }, m4 = new THREE.Matrix4(), blick = new THREE.Vector3();
  const n = new Int32Array(STUFEN); // Zähler je Stufe
  const E = new Float32Array(16); // vier Seitenebenen (nx, ny, nz, d)
  const info = { dreiecke: 0, aufrufe: 0, sichtbar: 0, stufen: [0, 0, 0, 0, 0], faktor: 1, ueberlauf: 0, gesamt: arten.reduce((s, a) => s + a.N, 0), bauMs: 0 };
  const S = {
    an: true, gruppe, arten, info, uniforms,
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
      // Dichter Wald: die ersten Grenzen rücken langsam näher, bis die Dreiecke ins Budget passen (unmerklich, wird überblendet)
      if (info.dreiecke) {
        const ziel = Math.max(K.faktorMin, Math.min(1, faktor * Math.sqrt(K.dreieckeZiel / info.dreiecke)));
        faktor += Math.max(-0.02, Math.min(0.01, (ziel - faktor) * 0.2));
      }
      info.faktor = faktor;
      for (let st = 1; st < STUFEN; st++) {
        G[st] = K.wechsel[st - 1] * (st < 4 ? faktor : 1);
        const a = uniforms.stufen[st - 1].value, b = uniforms.stufen[st].value;
        a.z = b.x = G[st] - w; a.w = b.y = G[st] + w;
      }
      const luft = w + K.neuAb + 0.1;
      info.dreiecke = 0; info.aufrufe = 0; info.sichtbar = 0; info.stufen.fill(0);
      for (let a = 0; a < arten.length; a++) {
        const A = arten[a], q = A.quelle, zi = A.zInfo, M = A.meshes;
        n.fill(0);
        for (let z = 0; z < A.zellen; z++) {
          const o = z * 6, cx = zi[o], cy = zi[o + 1], cz = zi[o + 2], r = zi[o + 3] + K.randLuft;
          if (E[0] * cx + E[1] * cy + E[2] * cz + E[3] < -r || E[4] * cx + E[5] * cy + E[6] * cz + E[7] < -r ||
            E[8] * cx + E[9] * cy + E[10] * cz + E[11] < -r || E[12] * cx + E[13] * cy + E[14] * cz + E[15] < -r) continue;
          const von = zi[o + 4], bis = zi[o + 5];
          for (let i = von; i < bis; i++) {
            const j = i * 8, ex = q[j] - p.x, ez = q[j + 2] - p.z, weit = Math.sqrt(ex * ex + ez * ez);
            for (let st = 0; st < STUFEN; st++) {
              if (weit < G[st] - luft || weit > G[st + 1] + luft) continue; // (im Überblenden gehört ein Baum zu zwei Stufen)
              if (n[st] >= M[st].max) { info.ueberlauf++; continue; }
              const f = M[st].puffer.array, g = n[st]++ * 8;
              for (let k = 0; k < 8; k++) f[g + k] = q[j + k];
            }
          }
        }
        for (let st = 0; st < STUFEN; st++) {
          const m = M[st], ns = n[st];
          m.n = ns; m.mesh.visible = ns > 0; m.mesh.geometry.instanceCount = ns;
          m.puffer.updateRange.offset = 0; m.puffer.updateRange.count = ns * 8;
          if (ns) m.puffer.needsUpdate = true;
          info.stufen[st] += ns; info.sichtbar += ns; info.dreiecke += ns * m.dreiecke; if (ns) info.aufrufe++;
        }
      }
    },
  };
  info.bauMs = Math.round(performance.now() - t0);
  return S;
}
