// Felstunnel (M16b, Streckendatei "tunnel", Sierra Seca): eine Felsrippe quer über der Strasse, darin eine kurze Röhre. Innen ist es zu jeder
// Tageszeit dunkel wie nachts: Die Dunkelheit rechnet der gemeinsame Scheinwerfer-Baustein je Bildpunkt (js/scheinwerfer.js), darum gilt sie für
// Strasse, Fels, Auto und Staub zugleich. Das Licht schaltet der Fahrer selbst. Wände wirken wie Fels (Wand-Strafe), auch von aussen ist die
// Rippe zu. Die Kameras bleiben in der Röhre (kamera). Eintrag: { von, bis, breite? (halbe Länge der Rippe quer), hoehe?, seed? }.
// Die Strasse muss dort fast gerade sein. Werte: CONFIG.tunnel. Ohne das Feld (Alpen, Finnland, Skigebiet) ist nichts an.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { glatt, fbm, zufall } from './util.js';
import { baueKloetze } from './bauklotz.js';
import { leinwand, setze, hexZuRgb, zuTextur } from './pixel.js';

const E = (STRECKE && STRECKE.tunnel) || null;
export const tunnelAn = !!E;

// Rechnung ohne Bild (js/world.js, js/main.js)
export function baueTunnel(strecke) {
  const C = CONFIG.tunnel, a = strecke.punktBei(E.von), b = strecke.punktBei(E.bis), lang = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / lang, dz = (b.z - a.z) / lang, Q = E.breite ?? C.breite, seed = E.seed ?? 77;
  // Umriss der Rippe: so weit reicht ihr Fuss vor den Eingang (ufer 0) und hinter den Ausgang (1), quer q Meter neben der Strasse
  const fuss = (q, ufer) => { const w = Math.abs(q); return (glatt(9, 16, w) * (4 + 7 * fbm(q / 13, ufer * 9.1, seed)) - 14 * glatt(Q - 34, Q, w)) * glatt(8, 12, w); };
  const T = {
    von: E.von, bis: E.bis, lang, x: a.x, z: a.z, y: a.h, dx, dz, steigung: (b.h - a.h) / lang, Q, seed, fuss,
    // Stelle in der Röhre: l = Meter ab dem Eingang, q = quer (+ rechts); lokal(x, z, ziel)
    lokal(x, z, o) { const ex = x - a.x, ez = z - a.z; o.l = ex * dx + ez * dz; o.q = -ex * dz + ez * dx; return o; },
    // Decke über der Strasse, q Meter neben der Mitte
    decke(q) { const P = C.form, w = Math.abs(q); for (let i = P.length - 1; i > 0; i--) if (w <= P[i - 1][0] && w >= P[i][0]) return P[i][1] + (P[i - 1][1] - P[i][1]) * (w - P[i][0]) / Math.max(1e-6, P[i - 1][0] - P[i][0]); return 0; },
    // Liegt (x, z) unter der Rippe (nichts wächst dort)?
    drin(x, z, r = 0) { T.lokal(x, z, o1); return Math.abs(o1.q) < Q + r && o1.l > -fuss(o1.q, 0) - 3 - r && o1.l < lang + fuss(o1.q, 1) + 3 + r; },
    // 0 = draussen, 1 = tief im Tunnel (für Ton, Sand, Cockpit)
    tiefe(x, z) { T.lokal(x, z, o1); return Math.abs(o1.q) > 7 ? 0 : glatt(0, C.rampe, o1.l) * glatt(0, C.rampe, lang - o1.l); },
    // Kamera in der Röhre halten: seitlich und nach oben (gilt für alle Kameras; draussen nichts)
    kamera(pos) {
      T.lokal(pos.x, pos.z, o1); if (o1.l < -0.6 || o1.l > lang + 0.6 || Math.abs(o1.q) > 14) return;
      const m = C.kameraBreite, q = Math.max(-m, Math.min(m, o1.q)); if (q !== o1.q) { pos.x -= -dz * (o1.q - q); pos.z -= dx * (o1.q - q); }
      pos.y = Math.min(pos.y, a.h + T.steigung * o1.l + T.decke(q) - C.kameraLuft);
    },
    // Vogelperspektive: so weit (0..1) ist die Kamera schon in die Röhre hinuntergetaucht (Auto bei x, z)
    tauchen(x, z) { T.lokal(x, z, o1); return Math.abs(o1.q) > 25 ? 0 : glatt(-C.vogel.ab, -C.vogel.bis, o1.l) * (1 - glatt(C.vogel.raus[0], C.vogel.raus[1], o1.l - lang)); },
  };
  const o1 = { l: 0, q: 0 };
  return T;
}

export function baueTunnelOptik(szene, strecke, T, welt) {
  if (!T) return { an: false, meshes: [], hindernisse: [] };
  const C = CONFIG.tunnel, F = C.farben, fels = baueKloetze(), bau = baueKloetze(), rnd = zufall(T.seed * 11 + 3), hindernisse = [], form = C.form, n = form.length;
  // Punkt neben der Strasse (folgt ihr genau), und Punkt im geraden Rahmen der Rippe
  const an = (s, q, h) => { const p = strecke.punktBei(s); return [p.x - p.tz * q, p.h + h, p.z + p.tx * q]; }, P = (l, q, h) => [T.x + T.dx * l - T.dz * q, T.y + T.steigung * l + h, T.z + T.dz * l + T.dx * q];
  const umriss = []; for (let i = 0; i < n; i++) umriss.push([-form[i][0], form[i][1]]); for (let i = n - 2; i >= 0; i--) umriss.push([form[i][0], form[i][1]]); // links unten über die Decke nach rechts unten
  // --- Röhre: Ringe alle paar Meter, leicht unregelmässig; am Eingang und Ausgang genau die Form ---
  let vor = null; const S = []; for (let s = T.von; s < T.bis - 1; s += C.ring) S.push(s); S.push(T.bis);
  S.forEach((s, k) => {
    const rand = k === 0 || k === S.length - 1, r = umriss.map(([q, h], i) => { const j = rand ? 0 : (fbm(i * 1.7, k * 0.9, T.seed + 3) - 0.35) * C.rauh; return an(s, q * (1 + j / 6), i === 0 || i === umriss.length - 1 ? h : h + (h > 3 ? j : 0)); });
    if (vor) for (let i = 0; i + 1 < r.length; i++) fels.viereck(vor[i], r[i], r[i + 1], vor[i + 1], F.innen[(i + k) % F.innen.length], 0.88 + rnd() * 0.24);
    vor = r;
  });
  // Bogen aus hellem Stein: an beiden Enden und als Rippen in der Röhre (daran sieht man im Licht das Tempo)
  const bogen = (s, dick, tief, farbe, richtung) => { for (let i = 0; i + 1 < umriss.length; i++) { const [q0, h0] = umriss[i], [q1, h1] = umriss[i + 1], a = (q, h, f) => [q * f, h < 0 ? h : 0.4 + (h - 0.4) * f];
    const A = a(q0, h0, 1), B = a(q1, h1, 1), Ai = a(q0, h0, 1 + dick), Bi = a(q1, h1, 1 + dick), hell = 0.9 + 0.18 * ((i + 1) % 2);
    bau.viereck(an(s, ...A), an(s, ...B), an(s, ...Bi), an(s, ...Ai), farbe, hell); bau.viereck(an(s + tief * richtung, ...A), an(s + tief * richtung, ...B), an(s, ...B), an(s, ...A), farbe, hell * 0.8);
    if (dick > 0) bau.viereck(an(s, ...Ai), an(s, ...Bi), an(s + tief * richtung, ...Bi), an(s + tief * richtung, ...Ai), farbe, hell * 0.9); else bau.viereck(an(s + tief * richtung, ...A), an(s + tief * richtung, ...B), an(s + tief * richtung, ...Bi), an(s + tief * richtung, ...Ai), farbe, hell); } };
  bogen(T.von - 0.7, 0.17, 1, F.bogen, 1); bogen(T.bis + 0.7, 0.17, 1, F.bogen, -1);
  for (let s = T.von + C.rippe; s < T.bis - 6; s += C.rippe) bogen(s, -0.05, 0.7, F.rippe, 1);
  // --- Rippe aussen: Streifen quer (q), je Streifen ein Querschnitt vom Eingang über den Grat zum Ausgang ---
  const H = E.hoehe ?? C.hoehe, L = T.lang, W = 8; // (W: links und rechts der Strasse bleibt die Felsfront senkrecht über dem Eingang)
  const front = [[-3.2, -1.5, 0], [-0.7, 0.16, 1], [0, 0.42, 1], [0.9, 0.45, 2], [1.4, 0.72, 3], [2.8, 0.75, 4], [3.6, 0.97, 1], [6, 1, 5]]; // Meter hinter dem Fuss, Höhe (Anteil), Farbe
  const grat = (q) => H * (0.86 + 0.32 * fbm(q / 21, 3.3, T.seed)) * (1 - glatt(T.Q - 40, T.Q, Math.abs(q)));
  const spalte = (q, mitte) => { const h = Math.max(2, grat(q)), aus = [], unten = 9 / h;
    for (const ufer of [0, 1]) { const l = front.map(([d, y, f], i) => { const zack = i > 1 && i < 7 ? (fbm(q / 5, i * 3.1 + ufer * 20, T.seed + 7) - 0.5) * 2.4 : 0, vorn = T.fuss(q, ufer), y2 = mitte && i < 3 ? 9 : (i === 0 ? -6 / h : mitte ? Math.max(y, unten + 0.02 * i) * h : y * h), tief = mitte && i < 3 ? 0 : d + zack - vorn;
      return [P(ufer ? L - tief : tief, q, y2), f]; }); aus.push(...(ufer ? l.reverse() : l)); } return aus; };
  // (an der Kante ±W zwei Spalten: die Felswand daneben und die Front über dem Eingang)
  const Qs = []; for (let q = -T.Q; q < -W; q += C.schritt) Qs.push([q, false]); Qs.push([-W, false], [-W, true], [-W / 2, true], [0, true], [W / 2, true], [W, true], [W, false]); for (let q = W + C.schritt; q <= T.Q + 0.1; q += C.schritt) Qs.push([q, false]);
  let alt = null; for (const [q, mitte] of Qs) { const sp = spalte(q, mitte); if (!mitte && Math.abs(q) === W) for (const l of [0, L]) fels.dreieck(P(l, q, 9), P(l, q, -1.5), sp[l ? sp.length - 1 : 0][0], F.band[0], 0.85); if (alt) for (let i = 0; i + 1 < sp.length; i++) { const f = i < sp.length / 2 ? sp[i + 1][1] : sp[i][1]; fels.viereck(alt[i][0], alt[i + 1][0], sp[i + 1][0], sp[i][0], f === 0 ? CONFIG.farben.gras : F.band[f - 1], 0.88 + rnd() * 0.2); } alt = sp; }
  // Felsfront rund um die Öffnung: vom Umriss der Röhre bis zum Rechteck 2W x 9 m
  for (const l of [0, L]) { const s = l ? T.bis : T.von, aussen = umriss.map(([q, h], i) => { const m = (umriss.length - 1) / 2, u = i / m - 1; return Math.abs(u) > 0.5 ? [Math.sign(u) * W, h < 0 ? -1.5 : 9 * (1 - (Math.abs(u) - 0.5) * 2) ] : [u * 2 * W, 9]; });
    for (let i = 0; i + 1 < umriss.length; i++) fels.viereck(an(s, ...umriss[i]), an(s, ...umriss[i + 1]), P(l, ...aussen[i + 1]), P(l, ...aussen[i]), F.band[0], 0.86 + rnd() * 0.16); }
  // --- Reflektoren an der Wand (orange, blitzen nur im Scheinwerfer) und am Eingang ---
  for (let s = T.von + 6; s < T.bis; s += C.reflektor) for (const sd of [-1, 1]) { const q = sd * (form[1][0] - 0.42); bau.viereck(an(s, q - 0.13, 0.75), an(s, q + 0.13, 0.75), an(s, q + 0.13, 1.05), an(s, q - 0.13, 1.05), F.reflektor, 1, 1); }
  for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) bau.quader((q, h, l) => an(T.von - 0.95 + l, sd * (form[0][0] + 0.12) + q, h), -0.02, 0.02 + sd * 0.55, 0.3 + i * 0.55, 0.85 + i * 0.55, 0, 0.3, i % 2 ? F.weiss : F.rot, { k: 1 });
  // --- Kollision: Wände der Röhre (wie Fels mit Wand-Strafe) und die Front aussen ---
  const kreis = (x, z) => hindernisse.push({ x, z, r: C.kreis, rand: 'zaun', ton: 'mauer', tunnel: true }), q0 = form[1][0] - 0.25 + C.kreis;
  for (let s = T.von - 0.6; s <= T.bis + 0.6; s += 0.4) for (const sd of [-1, 1]) { const p = an(s, sd * q0, 0); kreis(p[0], p[2]); }
  for (const ufer of [0, 1]) for (const sd of [-1, 1]) { let v = P(ufer ? L : 0, sd * q0, 0); for (let q = q0 + 0.5; q <= Math.min(T.Q, 60); q += 0.5) { const f = T.fuss(sd * q, ufer) + 0.4 * glatt(W, W + 3, q), p = P(ufer ? L + f : -f, sd * q, 0), d = Math.hypot(p[0] - v[0], p[2] - v[2]), m = Math.max(1, Math.ceil(d / 0.5)); for (let i = 1; i <= m; i++) kreis(v[0] + (p[0] - v[0]) * i / m, v[2] + (p[2] - v[2]) * i / m); v = p; } }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: welt.koernung, flatShading: true, side: THREE.DoubleSide }), m1 = fels.mesh('tunnel-fels', mat, 5), m2 = bau.mesh('tunnel-bau'); welt.gelaendeMaterialien.push(mat); szene.add(m1, m2);
  // --- Schild „Tunnel, Licht“ (Pixel-Bild) weit vor dem Eingang, rechts ---
  const D = C.tafel, i = Math.round(T.von - D.vor), lat = CONFIG.strasse.breite / 2 + CONFIG.strasse.bankett + 0.6, g = new THREE.PlaneGeometry(D.gross, D.gross); g.rotateY(Math.PI);
  const tm = new THREE.MeshLambertMaterial({ map: schildTextur(D), side: THREE.DoubleSide, alphaTest: 0.5 }), tafel = new THREE.Mesh(g, tm), stange = baueKloetze(), x = strecke.px[i] - strecke.tz[i] * lat, z = strecke.pz[i] + strecke.tx[i] * lat, y = Math.min(strecke.py[i], welt.gelaendeHoehe(x, z)); tm.emissive.setRGB(0.1, 0.1, 0.1);
  tafel.position.set(x, y + D.hoch, z); tafel.rotation.y = Math.atan2(strecke.tx[i], strecke.tz[i]); tafel.name = 'tunnel-tafel'; stange.quader((q, h, l) => [x + strecke.tx[i] * l - strecke.tz[i] * q, y + h, z + strecke.tz[i] * l + strecke.tx[i] * q], -0.05, 0.05, -0.2, D.hoch + 0.2, 0.03, 0.13, '#3a3f48'); szene.add(tafel, stange.mesh('tunnel-stange'));
  return { an: true, meshes: [m1, m2], tafel, hindernisse, dreiecke: fels.dreiecke + bau.dreiecke };
}
// Blaues Schild: Tunnelbogen, darin ein Scheinwerfer mit drei Strahlen (kein Text)
function schildTextur(D) {
  const N = 24, l = leinwand(N, N), blau = hexZuRgb(D.blau), weiss = hexZuRgb('#f4f4f0'), dunkel = hexZuRgb('#10131a'), gelb = hexZuRgb('#ffd84a');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) setze(l, x, y, x === 0 || y === 0 || x === N - 1 || y === N - 1 ? weiss : blau);
  for (let y = 3; y < 21; y++) for (let x = 3; x < 21; x++) { const d = Math.hypot(x - 11.5, Math.min(0, y - 11.5)); if (d < 8.6) setze(l, x, y, d < 6.8 && y < 21 ? dunkel : weiss); }
  for (let y = 11; y < 18; y++) for (let x = 7; x < 11; x++) if (Math.abs(y - 14) + (10 - x) * 0.8 < 4) setze(l, x, y, gelb);
  for (const y of [12, 14, 16]) for (let x = 12; x < 17; x++) setze(l, x, y, gelb);
  return zuTextur(l, { mipmaps: false });
}
