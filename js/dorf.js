// Dorf mit Torbogen und Dorffest (M16b, Streckendatei "dorf", Sierra Seca). Die Häuser selbst stehen in leben.wiesenweg.haeuser (Typ 'casa',
// js/leben.js), die feiernden Leute in leben.fans.spots. Hier: das enge Tor über der Strasse mit der Dorfmauer (Kollision wie eine Wand),
// die Kirche, Girlanden mit Wimpeln und Lichterketten (nachts, js/nachtwelt.js), eine kleine Bühne und Marktstände.
// Eintrag: { tor: { s, breite }, mauer (so weit neben der Strasse, m), kirche: { s, seite, lat }, girlanden: [Meter], buehne: { s, seite, lat },
//   staende: [[s, seite, lat, Farbe]], musik: [s, seitlich] }. Werte: CONFIG.dorf. Ohne das Feld (alle anderen Strecken) passiert hier nichts.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { glatt, zufall } from './util.js';
import { baueKloetze, rahmen } from './bauklotz.js';

const E = (STRECKE && STRECKE.dorf) || null, WEISS = 1.28; // (WEISS: gekalkte Wände strahlen auch auf der Schattenseite)
export const dorfAn = !!E;

export function baueDorf(szene, strecke, welt) {
  if (!E) return { an: false, meshes: [], hindernisse: [], lampenOrte: [], tor: null };
  const C = CONFIG.dorf, F = { ...C.farben, wand: new THREE.Color(C.farben.wand).multiplyScalar(WEISS) }, rnd = zufall(1660), bau = baueKloetze(), hindernisse = [], lampenOrte = [], q0 = {};
  const kreis = (P, q, l, r = 0.35) => { const p = P(q, 0, l); hindernisse.push({ x: p[0], z: p[2], r, rand: 'zaun', ton: 'mauer', dorf: true }); };
  const reihe = (P, a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 0.45)); for (let i = 0; i <= n; i++) kreis(P, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); };
  const an = (s, lat) => { const p = strecke.punktBei(s), x = p.x - p.tz * lat, z = p.z + p.tx * lat; return { x, z, y: welt.gelaendeHoehe(x, z), tx: p.tx, tz: p.tz, h: p.h }; };

  // --- Torbogen: zwei weisse Türme auf der Strasse, dazwischen der Bogen; oben Zinnen, Ziegel und eine Glocke ---
  const T = E.tor, p0 = strecke.punktBei(T.s), P = rahmen(p0.x, p0.h, p0.z, p0.tx, p0.tz), b = T.breite / 2, B = C.tor, t = B.tief / 2;
  for (const sd of [-1, 1]) {
    const Q = (q, h, l) => P(sd * q, h, l), aus = b + B.turm;
    bau.quader(Q, b, aus, -1, B.turmHoch, -t, t, F.wand, { hell: 0.97 + rnd() * 0.05 }); bau.quader(Q, b - 0.06, aus + 0.12, -1, 0.9, -t - 0.12, t + 0.12, F.sockel);
    bau.quader(Q, b - 0.05, b + 0.5, 0.9, 2.3, -t - 0.07, -t, F.warnRot, { k: 1 }); bau.quader(Q, b - 0.05, b + 0.5, 1.35, 1.85, -t - 0.09, -t, F.warnWeiss, { k: 1 }); // (rot-weiss an der Kante: nachts im Licht zu sehen)
    for (const h of [B.turmHoch * 0.62]) bau.quader(Q, b + B.turm * 0.35, b + B.turm * 0.62, h, h + 1.2, -t - 0.03, t + 0.03, F.fenster);
    bau.quader(Q, b - 0.15, aus + 0.18, B.turmHoch, B.turmHoch + 0.3, -t - 0.18, t + 0.18, F.ocker, { unten: true });
    const m = [b + B.turm / 2, 0]; for (const [x0, y0, x1, y1] of [[b - 0.1, -t - 0.15, aus + 0.15, -t - 0.15], [aus + 0.15, -t - 0.15, aus + 0.15, t + 0.15], [aus + 0.15, t + 0.15, b - 0.1, t + 0.15], [b - 0.1, t + 0.15, b - 0.1, -t - 0.15]]) bau.dreieck(Q(x0, B.turmHoch + 0.3, y0), Q(x1, B.turmHoch + 0.3, y1), Q(m[0], B.turmHoch + 2.1, 0), F.ziegel, 0.85 + rnd() * 0.25);
    // Dorfmauer nach aussen bis zu den Häusern
    const W = C.mauer; for (let q = aus; q < E.mauer; q += 3) { const e = Math.min(E.mauer, q + 3), y = welt.gelaendeHoehe(...((v) => [v[0], v[2]])(Q((q + e) / 2, 0, 0))) - p0.h; bau.quader(Q, q, e, y - 1, y + W.hoch, -W.dick / 2, W.dick / 2, F.wand, { hell: 0.93 + rnd() * 0.07 }); bau.quader(Q, q, e, y + W.hoch, y + W.hoch + 0.22, -W.dick / 2 - 0.12, W.dick / 2 + 0.12, F.ziegel, { hell: 0.9 + rnd() * 0.15 }); }
    const S = (q, h, l) => P(sd * q, h, l); reihe(S, [b + 0.35, -t], [b + 0.35, t]); reihe(S, [b + 0.35, -t + 0.3], [aus, -t + 0.3]); reihe(S, [b + 0.35, t - 0.3], [aus, t - 0.3]); reihe(S, [aus, 0], [E.mauer, 0]);
  }
  const N = 10, bogen = (u) => { const w = Math.PI * u; return [-Math.cos(w) * b, B.kaempfer + Math.sin(w) * b * B.bogen]; };
  for (let i = 0; i < N; i++) { const [q0a, h0] = bogen(i / N), [q1, h1] = bogen((i + 1) / N); for (const l of [-t + 0.12, t - 0.12]) { bau.viereck(P(q0a, h0, l), P(q1, h1, l), P(q1, B.oben, l), P(q0a, B.oben, l), F.wand, 0.97); const r = (q, h) => [q * 1.16, B.kaempfer + (h - B.kaempfer) * 1.16], v = l < 0 ? -0.06 : 0.06, [a0, c0] = r(q0a, h0), [a1, c1] = r(q1, h1); bau.viereck(P(q0a, h0, l + v), P(q1, h1, l + v), P(a1, c1, l + v), P(a0, c0, l + v), i % 2 ? F.ocker : F.sockel, 1); } bau.viereck(P(q0a, h0, -t), P(q1, h1, -t), P(q1, h1, t), P(q0a, h0, t), F.wand, 0.72); }
  bau.quader(P, -b - 0.1, b + 0.1, B.oben, B.oben + 0.35, -t - 0.02, t + 0.02, F.ocker, { unten: true });
  // Glockengiebel in der Mitte: zwei Pfeiler, Glocke, kleines Dach
  for (const q of [-0.8, 0.8]) bau.quader(P, q - 0.22, q + 0.22, B.oben + 0.35, B.oben + 1.9, -0.3, 0.3, F.wand); bau.quader(P, -1.15, 1.15, B.oben + 1.9, B.oben + 2.12, -0.42, 0.42, F.ziegel, { unten: true }); bau.quader(P, -0.3, 0.3, B.oben + 0.75, B.oben + 1.4, -0.25, 0.25, F.glocke); bau.quader(P, -0.09, 0.09, B.oben + 1.4, B.oben + 1.9, -0.09, 0.09, F.holz);
  // Fahnen auf beiden Türmen
  for (const sd of [-1, 1]) { const q = sd * (b + B.turm / 2), h = B.turmHoch + 2; bau.quader(P, q - 0.05, q + 0.05, h, h + 2.6, -0.05, 0.05, F.stange); for (const [i, f] of [F.rot, F.gelb, F.gelb, F.rot].entries()) bau.quader(P, sd > 0 ? q : q - 1.6, sd > 0 ? q + 1.6 : q, h + 1.3 + i * 0.3, h + 1.6 + i * 0.3, -0.02, 0.02, f); }

  // --- Kirche: Schiff mit Ziegeldach, Turm mit Glockenstube, Spitzdach und Kreuz ---
  const K = E.kirche; if (K) {
    const o = an(K.s, K.seite * K.lat), G = rahmen(o.x, o.y, o.z, o.tx, o.tz), R = (q, h, l) => G(q * K.seite, h, l), L = C.kirche; // (q + = von der Strasse weg)
    bau.quader(R, -4, 9, -1, L.schiff, -4.5, 4.5, F.wand); bau.quader(R, -4.1, 9.1, -1, 0.7, -4.6, 4.6, F.sockel);
    for (const s of [-1, 1]) bau.viereck(R(-4.3, L.schiff - 0.2, s * 5), R(9.3, L.schiff - 0.2, s * 5), R(9.3, L.first, 0), R(-4.3, L.first, 0), F.ziegel, s < 0 ? 1.05 : 0.85); for (const q of [-4, 9]) bau.dreieck(R(q, L.schiff, -4.5), R(q, L.schiff, 4.5), R(q, L.first - 0.1, 0), F.wand, 0.95);
    bau.quader(R, -4.08, -3.98, 0, 2.9, -1, 1, F.holz); bau.quader(R, -4.06, -3.98, 2.9, 3.3, -1.3, 1.3, F.ocker); bau.quader(R, -4.07, -3.99, L.schiff + 0.2, L.schiff + 1.3, -0.55, 0.55, F.fenster); for (const l of [-4.58, 4.5]) for (const q of [-1, 2.5, 6]) bau.quader(R, q - 0.45, q + 0.45, 2, 4, l, l + 0.08, F.fenster);
    const H = L.turm, U = (q, h, l) => R(q - 1.5, h, l + 6.6); bau.quader(U, -2.3, 2.3, -1, H * 0.7, -2.3, 2.3, F.wand); bau.quader(U, -2.45, 2.45, -1, 0.9, -2.45, 2.45, F.sockel); bau.quader(U, -2.5, 2.5, H * 0.7, H * 0.7 + 0.35, -2.5, 2.5, F.ocker, { unten: true });
    for (const a of [-1.8, 1.8]) for (const c of [-1.8, 1.8]) bau.quader(U, a - 0.45, a + 0.45, H * 0.7 + 0.35, H, c - 0.45, c + 0.45, F.wand); bau.quader(U, -0.6, 0.6, H * 0.7 + 1.1, H * 0.7 + 2.3, -0.6, 0.6, F.glocke); bau.quader(U, -2.5, 2.5, H, H + 0.35, -2.5, 2.5, F.ocker, { unten: true });
    for (const [a, c, d, e] of [[-2.6, -2.6, 2.6, -2.6], [2.6, -2.6, 2.6, 2.6], [2.6, 2.6, -2.6, 2.6], [-2.6, 2.6, -2.6, -2.6]]) bau.dreieck(U(a, H + 0.35, c), U(d, H + 0.35, e), U(0, H + 4, 0), F.ziegel, 0.85 + rnd() * 0.25);
    bau.quader(U, -0.08, 0.08, H + 3.8, H + 5.6, -0.08, 0.08, F.stange); bau.quader(U, -0.08, 0.08, H + 4.8, H + 5, -0.5, 0.5, F.stange); bau.quader(U, -2.36, -2.3, H * 0.45, H * 0.45 + 1.6, -0.8, 0.8, F.uhr); bau.quader(U, -2.4, -2.34, H * 0.45 + 0.75, H * 0.45 + 1.45, -0.07, 0.07, F.fenster); bau.quader(U, -2.4, -2.34, H * 0.45 + 0.72, H * 0.45 + 0.86, 0, 0.5, F.fenster);
    for (const [a, c] of [[[-4, -4.5], [9, -4.5]], [[9, -4.5], [9, 9]], [[9, 9], [-4, 9]], [[-4, 9], [-4, -4.5]]]) reihe(R, a, c); lampenOrte.push({ x: R(-4.6, 0, 0)[0], y: R(0, 3.6, 0)[1], z: R(-4.6, 0, 0)[2], r: 0.5, licht: 9, farbe: '#ffc678' });
  }

  // --- Girlanden quer über die Strasse und den Rand entlang: Seil, bunte Wimpel, Glühbirnen; Masten rot-weiss gestreift ---
  const G0 = C.girlande, bunt = F.wimpel, girlande = (a, c, durch) => { // a, c = [x, y, z]
    const d = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.max(4, Math.round(d / G0.schritt)), pt = (u) => [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u - durch * 4 * u * (1 - u), a[2] + (c[2] - a[2]) * u], tx = (c[0] - a[0]) / d, tz = (c[2] - a[2]) / d;
    for (let i = 0; i < n; i++) { const p = pt(i / n), q = pt((i + 1) / n), m = pt((i + 0.5) / n); bau.viereck(p, q, [q[0], q[1] + 0.05, q[2]], [p[0], p[1] + 0.05, p[2]], F.seil); const w = G0.wimpel / 2; bau.dreieck([m[0] - tx * w, m[1], m[2] - tz * w], [m[0] + tx * w, m[1], m[2] + tz * w], [m[0], m[1] - G0.wimpel * 1.25, m[2]], bunt[i % bunt.length], 1.05);
      if (i % 2 === 0) { const g = rahmen(p[0], p[1] - 0.16, p[2], tx, tz); bau.quader(g, -0.08, 0.08, 0, 0.16, -0.08, 0.08, F.birne); lampenOrte.push({ x: p[0], y: p[1] - 0.1, z: p[2], r: G0.schein, licht: i % 4 === 0 && i > 0 ? 5 : 0, farbe: G0.lichter[(i / 2) % G0.lichter.length] }); } } };
  const mast = (s, lat) => { const o = an(s, lat), g = rahmen(o.x, o.y, o.z, o.tx, o.tz), H = o.h - o.y + G0.hoch; for (let h = -0.4, k = 0; h < H; h += 0.7, k++) bau.quader(g, -0.09, 0.09, h, Math.min(H, h + 0.7), -0.09, 0.09, k % 2 ? F.rot : F.wand); bau.quader(g, -0.17, 0.17, H, H + 0.25, -0.17, 0.17, F.gelb); hindernisse.push({ x: o.x, z: o.z, r: 0.18, rand: 'fahne' }); return [o.x, o.y + H, o.z]; };
  let vor = null; for (const s of E.girlanden || []) { const l = mast(s, -G0.neben), r = mast(s, G0.neben); girlande(l, r, 0.9); if (vor && s - vor.s < 30) { girlande(vor.l, l, 0.7); girlande(vor.r, r, 0.7); } vor = { s, l, r }; }

  // --- Bühne der Musik und Marktstände ---
  const M = E.buehne; if (M) { const o = an(M.s, M.seite * M.lat), G = rahmen(o.x, o.y, o.z, o.tx, o.tz), R = (q, h, l) => G(q * M.seite, h, l);
    bau.quader(R, -1.8, 2, -0.6, 0.8, -3.4, 3.4, F.holz, { oben: F.brett }); for (const l of [-3.2, 3.2]) for (const q of [-1.6, 1.8]) bau.quader(R, q - 0.08, q + 0.08, 0.8, 4.1, l - 0.08, l + 0.08, F.wand);
    for (let i = 0; i < 8; i++) { const l0 = -3.6 + i * 0.9; bau.viereck(R(-2.4, 3.7, l0), R(-2.4, 3.7, l0 + 0.9), R(2.1, 4.5, l0 + 0.9), R(2.1, 4.5, l0), i % 2 ? F.rot : F.gelb); } bau.quader(R, 1.9, 2, 0.8, 4.3, -3.3, 3.3, F.rot, { hell: 0.8 });
    for (const l of [-2.8, 2.8]) bau.quader(R, -1.6, -0.9, 0.8, 2.5, l - 0.45, l + 0.45, F.box);
    for (const [i, l] of [-1.6, 0, 1.6].entries()) { bau.quader(R, -0.2, 0.2, 0.8, 1.6, l - 0.16, l + 0.16, F.hose); bau.quader(R, -0.24, 0.24, 1.6, 2.25, l - 0.24, l + 0.24, F.hemd[i]); bau.quader(R, -0.15, 0.15, 2.25, 2.55, l - 0.15, l + 0.15, F.haut); bau.quader(R, -0.32, 0.32, 2.55, 2.62, l - 0.32, l + 0.32, F.hut); bau.quader(R, -0.18, 0.18, 2.62, 2.8, l - 0.18, l + 0.18, F.hut); if (i !== 1) { bau.quader(R, -0.42, -0.26, 1.55, 1.95, l - 0.2, l + 0.25, F.gitarre); bau.quader(R, -0.38, -0.3, 1.85, 2, l + 0.2, l + 0.85, F.holz); } else bau.quader(R, -0.75, -0.2, 2.05, 2.15, l - 0.05, l + 0.05, F.glocke); }
    reihe(R, [-1.8, -3.4], [-1.8, 3.4]); reihe(R, [-1.8, -3.4], [2, -3.4]); reihe(R, [-1.8, 3.4], [2, 3.4]); for (const l of [-2, 0, 2]) lampenOrte.push({ x: R(-1.5, 0, l)[0], y: R(0, 3.6, 0)[1], z: R(-1.5, 0, l)[2], r: 0.3, licht: l ? 0 : 8, farbe: '#ffd890' }); }
  for (const [s, seite, lat, f] of E.staende || []) { const o = an(s, seite * lat), G = rahmen(o.x, o.y, o.z, o.tx, o.tz), R = (q, h, l) => G(q * seite, h, l);
    bau.quader(R, -0.7, 0.5, -0.4, 1, -1.5, 1.5, F.brett); for (const l of [-1.4, 1.4]) for (const q of [-0.9, 0.7]) bau.quader(R, q - 0.05, q + 0.05, 0, 2.5, l - 0.05, l + 0.05, F.stange); for (let i = 0; i < 6; i++) { const l0 = -1.65 + i * 0.55; bau.viereck(R(-1.3, 2.3, l0), R(-1.3, 2.3, l0 + 0.55), R(0.9, 2.8, l0 + 0.55), R(0.9, 2.8, l0), i % 2 ? f : F.wand); }
    for (let i = 0; i < 6; i++) bau.quader(R, -0.5, -0.1, 1, 1.18, -1.3 + i * 0.45, -0.95 + i * 0.45, F.wimpel[(i * 3 + Math.round(s)) % F.wimpel.length]); reihe(R, [-0.7, -1.5], [-0.7, 1.5]); reihe(R, [0.5, -1.5], [0.5, 1.5]); }

  const mesh = bau.mesh('dorf'); szene.add(mesh);
  const o1 = { l: 0, q: 0 }, lokal = (x, z) => { const ex = x - p0.x, ez = z - p0.z; o1.l = ex * p0.tx + ez * p0.tz; o1.q = -ex * p0.tz + ez * p0.tx; return o1; };
  return {
    an: true, meshes: [mesh], hindernisse, lampenOrte, dreiecke: bau.dreiecke, musik: E.musik ? an(E.musik[0], E.musik[1]) : null,
    tor: { s: T.s, breite: T.breite, x: p0.x, z: p0.z, tx: p0.tx, tz: p0.tz, lokal,
      // Kamera: durch die Öffnung statt durch den Turm (vor und hinter dem Tor weich weiter)
      kamera(pos) { const o = lokal(pos.x, pos.z), w = Math.abs(o.l) - t; if (w > 9 || Math.abs(o.q) > b + B.turm + 3) return; const luft = Math.max(0, w) * 0.7, m = b - 0.55 + luft, q = Math.max(-m, Math.min(m, o.q)); if (q !== o.q) { const d = q - o.q; pos.x += -p0.tz * d; pos.z += p0.tx * d; } pos.y = Math.min(pos.y, p0.h + B.kaempfer + 0.75 + Math.max(0, w) * 1.1); },
      // Vogelperspektive: 0 = oben, 1 = so tief, dass sie durch das Tor passt
      tauchen(x, z) { const o = lokal(x, z); return Math.abs(o.q) > 14 ? 0 : glatt(-B.vogel.ab, -B.vogel.bis, o.l) * (1 - glatt(B.vogel.raus[0], B.vogel.raus[1], o.l)); } },
  };
}
