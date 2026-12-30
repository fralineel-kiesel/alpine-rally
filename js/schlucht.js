// Schlucht mit Brücke (M16b, Streckendatei "schluchten", Sierra Seca): ein tiefer Einschnitt quer unter der Strasse, senkrechte Wände in
// Felsbändern, darüber eine Steinbrücke ohne Geländer (nur niedrige Randsteine, die nichts aufhalten). Wer neben der Brücke oder aus dem Sand
// über die Kante fährt, stürzt ab: gleicher Ablauf wie an der Absturzkante (js/main.js absturzSchritt, Werte CONFIG.absturz).
// Eintrag: { s (Mitte der Brücke), breite (Länge der Brücke), tiefe, seed? }. Die Strasse muss dort gerade und eben sein. Werte: CONFIG.schlucht.
// Ohne das Feld (Alpen, Finnland, Skigebiet) ist nichts an, alles bleibt Bit für Bit gleich.
//   1. baueSchlucht: Form (Kanten je Meter quer zur Strasse), Gelände ausheben (js/world.js), Bodenhöhe an der Kante, Absturz ja/nein
//   2. baueSchluchtOptik: Felswände, Rand, Brücke, Steinpfeiler an den Enden, Warndreieck
// Das Gelände (Raster 4 bis 8 m) würde an einer senkrechten Wand Zacken zeichnen. Darum liegt es am Rand tiefer, darüber eine eigene Platte.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { glatt, fbm, mische, zufall } from './util.js';
import { baueKloetze, rahmen } from './bauklotz.js';
import { warnTextur } from './absturz.js';

const LISTE = (STRECKE && STRECKE.schluchten) || [];
export const schluchtAn = LISTE.length > 0;

export function baueSchlucht(strecke) {
  const C = CONFIG.schlucht;
  const alle = LISTE.map((e, nr) => {
    const p = strecke.punktBei(e.s), B = e.breite / 2, seed = e.seed ?? 71 + nr, Q = C.weit;
    // Kanten: a = Meter in Fahrtrichtung, q = quer (+ rechts). An der Strasse gerade, weiter weg geschwungen, breiter und zackig, am Ende spitz
    const form = (q) => { const w = Math.abs(q), g = glatt(C.gerade, C.gerade + 45, w); return { mitte: g * C.schwung * Math.sin((w - C.gerade) / 42) * (q < 0 ? -1 : 1), halb: (B + C.weiter * glatt(C.gerade, 70, w)) * (1 - glatt(Q - 50, Q, w)) }; };
    const zacke = (q, k) => (fbm(q / 11, k * 7.3, seed) - 0.5) * 2 * C.zacken * glatt(C.gerade - 4, C.gerade + 14, Math.abs(q));
    const nah = (q) => { const f = form(q); return f.mitte - f.halb + zacke(q, 1); }, fern = (q) => { const f = form(q); return f.mitte + f.halb + zacke(q, 2); };
    // Auf der anderen Seite steigt das Land neben der Strasse zu einer Felsstufe an: So sieht man die rote Wand schon von weitem
    const stufe = (q, aussen) => C.stufe * glatt(C.stufeAb, C.stufeAb + 44, Math.abs(q)) * (1 - glatt(8, 75, aussen)) * (1 - glatt(Q - 20, Q + 25, Math.abs(q)));
    return { e, s: e.s, von: e.s - B, bis: e.s + B, x: p.x, z: p.z, tx: p.tx, tz: p.tz, y0: p.h - 0.3, B, Q, tiefe: e.tiefe ?? C.tiefe, seed, nah, fern, stufe, R: Q + 130 };
  });
  // Stelle im Rahmen der Schlucht: a längs, q quer, innen = Meter hinter der nächsten Kante (negativ = davor), drueben = jenseits der Schlucht
  const L = { k: null, a: 0, q: 0, innen: -1e9, drueben: false };
  function bei(x, z) {
    for (const k of alle) {
      const dx = x - k.x, dz = z - k.z; if (dx * dx + dz * dz > k.R * k.R) continue;
      const a = dx * k.tx + dz * k.tz, q = -dx * k.tz + dz * k.tx; if (Math.abs(q) > k.Q + 40) continue;
      L.k = k; L.a = a; L.q = q;
      if (Math.abs(q) >= k.Q) { L.innen = k.Q - Math.abs(q) - 1; L.drueben = a > 0; return L; }
      const n = k.nah(q), f = k.fern(q); L.innen = Math.min(a - n, f - a); L.drueben = a > (n + f) / 2; return L;
    }
    return null;
  }
  // Höhe des Landes am Rand (ohne Schlucht) und der Felswand (innen > 0: Meter hinter der Kante)
  const oben = (l) => l.k.y0 + (l.drueben ? l.k.stufe(l.q, Math.max(0, -l.innen)) : 0);
  function wand(l) { const W = C.wand; let v = W[0]; for (let i = 1; i < W.length; i++) { const w = W[i]; if (l.innen <= w[0]) return mische(v[1], w[1], (l.innen - v[0]) / (w[0] - v[0])) ; v = w; } return -1; }
  return {
    an: true, alle, bei, oben,
    // Gelände (js/world.js hoehe): rund um die Schlucht eben auf Strassenhöhe, darin tief. margin = so weit vor der Kante beginnt der Aushub
    graben(x, z, h) {
      const l = bei(x, z); if (!l) return h;
      const w = Math.abs(l.q), aussen = Math.max(0, -l.innen), rand = 1 - glatt(35, 85, aussen) ;
      if (l.innen > -(w > 88 ? C.rand + 5 : C.rand)) return l.k.y0 - l.k.tiefe + (fbm(x / 17, z / 17, l.k.seed + 5) - 0.5) * 3;
      const eben = rand * (1 - glatt(l.k.Q - 30, l.k.Q + 40, w));
      return mische(h, oben(l), eben);
    },
    // Boden für Auto, Kamera und Deko: auf der Platte am Rand und in der Wand; null = normales Gelände
    boden(x, z) { const l = bei(x, z); if (!l || l.innen < -(C.rand + 9) || Math.abs(l.q) >= l.k.Q) return null; if (l.innen <= 0) return oben(l); const o = oben(l); return o + wand(l) * (l.k.tiefe + o - l.k.y0); },
    // Farbe des Grundes: dunkler und röter, je weiter von der Wand weg (die Tiefe soll man sehen)
    farbe(x, z, c, grund) { const l = bei(x, z); if (l && l.innen > -C.rand) { const d = C.grundDunkel * (0.92 + 0.16 * fbm(x / 9, z / 9, l.k.seed + 9)); c.lerp(grund, 0.45).multiplyScalar(d); } },
    // Steht hier nichts (Bäume, Steine)?
    frei(x, z, r) { const l = bei(x, z); return !!l && l.innen > -(2.5 + r) && Math.abs(l.q) < l.k.Q; },
    // Meter hinter der Kante (Absturz ab > 0) oder null: neben der Brücke ab dem Rand der Platte, sonst ab der Felskante
    hinter(x, z, q) {
      const l = bei(x, z); if (!l || l.innen <= 0 || Math.abs(l.q) >= l.k.Q) return null;
      const neben = Math.abs(l.q) - C.bruecke.halb; return Math.min(l.innen + 0.0, neben);
    },
    hoeheAm(x, z) { const l = bei(x, z); return l ? oben(l) : 0; }, // Land am Rand (von dort fällt das Auto)
    aufBruecke: (s) => alle.some((k) => s >= k.von && s <= k.bis),
  };
}

export function baueSchluchtOptik(szene, strecke, S, welt) {
  if (!S || !S.an) return { an: false, meshes: [], hindernisse: [] };
  const C = CONFIG.schlucht, meshes = [], hindernisse = [], tafeln = [];
  const fels = baueKloetze(), bau = baueKloetze(), T = C.farben;
  for (const k of S.alle) {
    const P = (a, q, y) => [k.x + k.tx * a - k.tz * q, y, k.z + k.tz * a + k.tx * q], rnd = zufall(k.seed * 13 + 5);
    // --- Platte am Rand und Wände, je Ufer (ufer -1 = diesseits, +1 = jenseits) ---
    for (const ufer of [-1, 1]) {
      let vor = null;
      for (let q = -k.Q; q <= k.Q + 1e-6; q += C.schritt) {
        const kante = ufer < 0 ? k.nah(q) : k.fern(q), hoch = (aussen) => k.y0 + (ufer > 0 ? k.stufe(q, aussen) : 0), ruhig = glatt(C.gerade - 6, C.gerade + 8, Math.abs(q));
        const reihe = [], R = Math.abs(q) > 84 ? C.rand + 5 : C.rand;
        for (const [aussen, dy] of [[R + 8, -0.35], [R + 3, 0.03], [3, 0.03], [0, 0.03]]) reihe.push(P(kante + ufer * aussen, q, hoch(aussen) + dy));
        C.wand.forEach(([d, t], i) => { if (i) { const j = (rnd() - 0.5) * (0.5 + ruhig) * C.wandZacken * (i === C.wand.length - 1 ? 0 : 1); reihe.push(P(kante - ufer * (d + j), q, hoch(0) + t * (k.tiefe + hoch(0) - k.y0) - (i === C.wand.length - 1 ? 1.5 : 0))); } });
        if (vor) for (let i = 0; i + 1 < reihe.length; i++) {
          const f = i < 3 ? (i === 2 ? T.kante : null) : T.band[(i - 3) % T.band.length], hell = i < 3 ? 0.96 + rnd() * 0.08 : (0.86 + rnd() * 0.24) * (1 - 0.3 * (i - 3) / C.wand.length);
          fels.viereck(vor[i], reihe[i], reihe[i + 1], vor[i + 1], f || CONFIG.farben.gras, hell);
        }
        vor = reihe;
      }
    }
    // --- Brücke: Randsteine, Platte, drei Bogen auf zwei Pfeilern ---
    const M = C.bruecke, H = M.halb, F = rahmen(k.x, k.y0 + 0.3, k.z, k.tx, k.tz), l0 = -k.B - 1.5, l1 = k.B + 1.5;
    for (const sd of [-1, 1]) {
      for (let l = l0; l < l1 - 0.1; l += M.stein) { const nr = Math.round((l - l0) / M.stein); bau.quader(F, Math.min(sd * M.innen, sd * H), Math.max(sd * M.innen, sd * H), -0.3, M.hoch, l + 0.08, Math.min(l1, l + M.stein) - 0.08, nr % 2 ? T.stein : T.steinHell, { hell: 0.94 + rnd() * 0.1, k: nr % 4 === 0 ? 0.5 : 0 }); }
      bau.viereck(F(sd * H, 0, l0), F(sd * H, 0, l1), F(sd * H, -M.dick, l1), F(sd * H, -M.dick, l0), T.stein, 0.82);
    }
    bau.viereck(F(-H, -0.06, l0), F(H, -0.06, l0), F(H, -0.06, l1), F(-H, -0.06, l1), T.stein, 0.8); // (unter der Fahrbahn und bis an die Randsteine)
    const N = M.bogen, W = 2 * k.B / N, PF = M.pfeiler / 2, stein = () => 0.8 + rnd() * 0.18;
    for (let n = 0; n < N; n++) {
      const a0 = -k.B + n * W + (n ? PF : 0), a1 = -k.B + (n + 1) * W - (n < N - 1 ? PF : 0), am = (a0 + a1) / 2, ra = (a1 - a0) / 2, U = 12, y = (a) => -M.dick - 0.6 - M.stich * (1 - Math.sqrt(Math.max(0, 1 - ((a - am) / ra) ** 2)));
      for (let i = 0; i < U; i++) {
        const u0 = a0 + (a1 - a0) * i / U, u1 = a0 + (a1 - a0) * (i + 1) / U;
        for (const sd of [-1, 1]) bau.viereck(F(sd * (H - 0.15), -M.dick, u0), F(sd * (H - 0.15), -M.dick, u1), F(sd * (H - 0.15), y(u1), u1), F(sd * (H - 0.15), y(u0), u0), T.stein, stein());
        bau.viereck(F(-H + 0.15, y(u0), u0), F(H - 0.15, y(u0), u0), F(H - 0.15, y(u1), u1), F(-H + 0.15, y(u1), u1), T.stein, 0.6);
      }
      if (n < N - 1) for (let h = -k.tiefe - 2; h < -M.dick; h += 3) bau.quader(F, -H + 0.15 - (h < -18 ? 0.5 : 0), H - 0.15 + (h < -18 ? 0.5 : 0), h, Math.min(-M.dick, h + 3), a1, a1 + 2 * PF, T.stein, { hell: stein() });
    }
    // --- vier Steinpfeiler an den Enden (von weitem die Marke für die Brücke, mit Reflektoren), Hindernis wie ein Findling ---
    for (const a of [-k.B - 3, k.B + 3]) for (const sd of [-1, 1]) {
      const E = C.turm, G = rahmen(...P(a, sd * E.abstand, k.y0), k.tx, k.tz), b = E.breite / 2;
      bau.quader(G, -b * 1.25, b * 1.25, -0.6, 0.7, -b * 1.25, b * 1.25, T.stein, { hell: 0.9 }); bau.quader(G, -b, b, 0.7, E.hoch, -b, b, T.steinHell); bau.quader(G, -b * 1.35, b * 1.35, E.hoch, E.hoch + 0.35, -b * 1.35, b * 1.35, T.stein, { hell: 0.92, unten: true });
      bau.quader(G, -b * 0.7, b * 0.7, E.hoch + 0.35, E.hoch + 0.9, -b * 0.7, b * 0.7, T.steinHell); bau.quader(G, -b * 1.02, b * 1.02, 1.5, 2.1, -b * 1.02, b * 1.02, T.warnRot, { k: 1 }); bau.quader(G, -b * 1.02, b * 1.02, 2.1, 2.5, -b * 1.02, b * 1.02, T.warnWeiss, { k: 1 });
      const [x, , z] = P(a, sd * E.abstand, 0); hindernisse.push({ x, z, r: b * 1.25, art: 'findling' });
    }
    // --- Warndreieck „Abgrund“ rechts vor der Brücke ---
    const D = CONFIG.absturz.tafel, i = Math.round(k.von - C.tafelVor), lat = CONFIG.strasse.breite / 2 + CONFIG.strasse.bankett + D.abstand, x = strecke.px[i] - strecke.tz[i] * lat, z = strecke.pz[i] + strecke.tx[i] * lat, G = rahmen(x, strecke.py[i] - 0.4, z, strecke.tx[i], strecke.tz[i]);
    bau.quader(G, -0.05, 0.05, 0, D.unten + 0.2, 0.02, 0.12, D.pfosten); tafeln.push([G, D]);
    // --- Bach auf dem Grund: schmales Band, das sich durch die Schlucht windet ---
    let vb = null; for (let q = -k.Q + 40; q <= k.Q - 40; q += 5) {
      const a = (k.nah(q) + k.fern(q)) / 2 + 7 * Math.sin(q / 13), b = C.bach * (0.8 + 0.4 * rnd()), y = (x, z) => welt.gelaendeRoh(x, z) + 0.25, r = [-b * 1.9, -b, b, b * 1.9].map((d, i) => { const p = P(a + d, q, 0); p[1] = y(p[0], p[2]) - (i === 0 || i === 3 ? 0.2 : 0); return p; });
      if (vb) for (let i = 0; i < 3; i++) bau.viereck(vb[i], r[i], r[i + 1], vb[i + 1], i === 1 ? T.bach : T.ufer, 0.92 + rnd() * 0.16);
      vb = r;
    }
  }
  const m1 = fels.mesh('schlucht', new THREE.MeshLambertMaterial({ vertexColors: true, map: welt.koernung, flatShading: true, side: THREE.DoubleSide }), 6); m1.userData.boden = 1; welt.gelaendeMaterialien.push(m1.material);
  const m2 = bau.mesh('schluchtbruecke'); szene.add(m1, m2); meshes.push(m1, m2);
  const pos = [], uv = [], idx = []; for (const [G, D] of tafeln) { const v = pos.length / 3, b = D.breite / 2; for (const [q, h, u, w] of [[-b, 0, 0, 0], [b, 0, 1, 0], [b, D.hoehe, 1, 1], [-b, D.hoehe, 0, 1]]) { pos.push(...G(q, D.unten + h, 0)); uv.push(u, w); } idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const tm = new THREE.MeshLambertMaterial({ map: warnTextur(), side: THREE.DoubleSide, alphaTest: 0.5 }); tm.emissive.setRGB(0.12, 0.12, 0.12); const tafel = new THREE.Mesh(g, tm); tafel.name = 'schlucht-tafel'; szene.add(tafel);
  return { an: true, meshes, tafel, hindernisse, dreiecke: fels.dreiecke + bau.dreiecke };
}
