// Skipiste (Meilenstein 11a.1): reine Deko am Hang neben der Gletscher-Etappe (Streckendatei "skipiste").
// Eine präparierte Piste (helle Fläche mit Pistenspuren, dem Gelände nach gelegt), rote und blaue Pistenstangen am Rand
// und ein paar Skifahrer (kleine Pixel-Figuren mit bunten Jacken), die in Schwüngen den Hang hinunterfahren und unten
// wieder oben anfangen. Keine Kollision, kein Ton. Die Wege sind beim Laden vorberechnet; je Bild werden nur die
// vorhandenen Sprites verschoben (kein Garbage). Werte: config.js, Block skipiste. Ohne "skipiste" passiert nichts.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { leinwand, setze, zuTextur, hexZuRgb } from './pixel.js';
import { zufall, mische } from './util.js';
import { skifahrerSprite, waehleBild } from './skifahrerbild.js'; // M11c.1: echte Skifahrer (Atlas)

// Pistenspuren: helle Fläche mit feinen Rillen längs (Pistenbully), dazwischen etwas Glitzer
function pistenTextur(C) {
  const B = 16, H = 32, l = leinwand(B, H), rnd = zufall(4711);
  const weiss = hexZuRgb(C.farbe), spur = hexZuRgb(C.farbeSpur), glitzer = hexZuRgb('#ffffff');
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) setze(l, x, y, x % 4 === 1 ? spur : rnd() < 0.03 ? glitzer : weiss);
  const t = zuTextur(l, { wiederholen: true });
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
// (M11c.1: die Skifahrer-Bilder stehen jetzt in js/skifahrerbild.js: Ansichten, Posen, drei Grössenstufen)

// M11b: "skipiste" darf auch eine Liste sein (mehrere Pisten, Skigebiet); ein einzelnes Objekt wie bisher
export function baueSkipiste(szene, strecke, welt) {
  const S = STRECKE && STRECKE.skipiste, C = CONFIG.skipiste;
  // (?skipiste=aus in der Adresse: nur für den Bildzeit-Vergleich in den Tests)
  const aus = typeof location !== 'undefined' && /[?&]skipiste=aus/.test(location.search);
  if (!S || !C || aus) return { an: false, aktualisiere: () => {}, fahrer: [], meshes: [] };
  if (!Array.isArray(S)) return bauePiste(szene, strecke, welt, S, C);
  const teile = S.map((D) => bauePiste(szene, strecke, welt, D, C));
  const aktualisiere = (dt, kx, kz, pf) => { for (let i = 0; i < teile.length; i++) teile[i].aktualisiere(dt, kx, kz, pf); };
  return {
    an: true, aktualisiere, fahrer: teile.flatMap((x) => x.fahrer), meshes: teile.flatMap((x) => x.meshes), pisten: teile,
    laenge: Math.min(...teile.map((x) => x.laenge)), oben: teile[0].oben, unten: teile[0].unten,
  };
}

function bauePiste(szene, strecke, welt, D, C) {
  const sd = D.seite >= 0 ? 1 : -1;
  const punkt = (s, lat) => { const p = strecke.punktBei(s); return [p.x - p.tz * sd * lat, p.z + p.tx * sd * lat]; };
  const [ox, oz] = punkt(D.s[0], D.lat[0]), [ux, uz] = punkt(D.s[1], D.lat[1]); // oben, unten
  const lx = ux - ox, lz = uz - oz, L = Math.hypot(lx, lz), ex = lx / L, ez = lz / L, qx = -ez, qz = ex; // Richtung, quer
  const boden = (x, z) => welt.gelaendeHoehe(x, z);
  const meshes = [];
  // --- Fläche: dem Gelände nach (alle schritt Meter eine Reihe, spalten Stücke quer) ---
  const pos = [], uv = [], idx = [], N = Math.ceil(L / C.schritt), Q = C.spalten;
  for (let i = 0; i <= N; i++) for (let k = 0; k <= Q; k++) {
    const a = (i / N) * L, b = (k / Q - 0.5) * D.breite;
    const x = ox + ex * a + qx * b, z = oz + ez * a + qz * b;
    pos.push(x, boden(x, z) + C.heben, z); uv.push(k / Q * D.breite / 8, a / 8);
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < Q; k++) { const a = i * (Q + 1) + k, b = a + 1, c = a + Q + 2, d = a + Q + 1; idx.push(a, d, c, a, c, b); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const flaeche = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: pistenTextur(C), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  szene.add(flaeche); meshes.push(flaeche);
  // --- Pistenstangen: links rot, rechts blau (gekreuzte schmale Flächen), ein Zeichenaufruf ---
  const sp = [], sc = [], si = [];
  for (const [seite, farbe] of [[-1, C.stangeLinks], [1, C.stangeRechts]]) {
    const c = new THREE.Color(farbe);
    for (let a = 4; a < L; a += C.stangenAbstand) {
      const x = ox + ex * a + qx * seite * D.breite / 2, z = oz + ez * a + qz * seite * D.breite / 2, y = boden(x, z) - 0.1, w = 0.07;
      for (const [dx, dz] of [[w, 0], [0, w]]) {
        const b0 = sp.length / 3;
        for (const [px, py, pz] of [[x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + C.stangeHoehe, z + dz], [x - dx, y + C.stangeHoehe, z - dz]]) { sp.push(px, py, pz); sc.push(c.r, c.g, c.b); }
        si.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
      }
    }
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  g2.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  g2.setIndex(si);
  const stangen = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  szene.add(stangen); meshes.push(stangen);
  // --- Skifahrer: Weg vorberechnet (Schwünge quer zur Piste), zwei Sprites je Fahrer (Schwung links / rechts) ---
  // M11c.1: Start in der Felsgruppe oben (D.start = [s, lat], verdeckt), Ende hinter der Geländekante (Anteil D.bis der
  // Piste, verdeckt); dazwischen echte Grösse (Perspektive) und nur bis C.sichtweite gezeichnet
  const rnd = zufall(D.seed ?? 5150), fahrer = [];
  const [sx, sz] = D.start ? punkt(D.start[0], D.start[1]) : [ox, oz];
  const aS = (sx - ox) * ex + (sz - oz) * ez, bS = (sx - ox) * qx + (sz - oz) * qz; // Start in Pisten-Koordinaten
  const aE = L * (D.bis ?? 1), lang = aE - aS;
  for (let j = 0; j < D.skifahrer; j++) {
    const tempo = mische(C.tempo[0], C.tempo[1], rnd()), phase = rnd(), welle = mische(C.welle[0], C.welle[1], rnd());
    const breite = Math.min(C.schwungMax, (D.breite / 2 - 3) * mische(0.3, 0.6, rnd())), versatz = (rnd() - 0.5) * D.breite * 0.4, phi = rnd() * Math.PI * 2;
    // Weg in gleichen Zeitschritten: x, y (Boden), z, Schwung (−1 … +1), Fahrtrichtung (Bogenmass)
    const dauer = lang / tempo, M = Math.ceil(dauer / C.wegTakt) + 1, weg = new Float32Array(M * 5);
    for (let m = 0; m < M; m++) {
      const a = aS + lang * m / (M - 1), d = a - aS, w = 2 * Math.PI * d / welle + phi;
      const r = Math.min(1, d / C.einfahren), r2 = r * r * (3 - 2 * r);
      const b = bS * (1 - r2) + (versatz + Math.sin(w) * breite) * r2;
      const x = ox + ex * a + qx * b, z = oz + ez * a + qz * b;
      weg[m * 5] = x; weg[m * 5 + 1] = boden(x, z); weg[m * 5 + 2] = z; weg[m * 5 + 3] = r2 > 0.3 ? Math.cos(w) : 0;
      if (m) weg[m * 5 + 4] = Math.atan2(x - weg[m * 5 - 5], z - weg[m * 5 - 3]);
    }
    if (M > 1) weg[4] = weg[9];
    const sp = skifahrerSprite(200 + (D.seed ?? 0) % 7 * 11 + j * 3); // (Farben fest je Nummer)
    szene.add(sp);
    fahrer.push({ dauer, phase, weg, M, sprites: [sp], t: 0, x: 0, z: 0 });
  }
  let zeit = 0;
  // je Bild (dt = Weltzeit, Pause steht still); kx/kz = Kamera (weiter weg als C.sichtweite: nicht gezeichnet), pf = Pixel-Faktor
  function aktualisiere(dt, kx = 0, kz = 0, pf = 150) {
    zeit += dt;
    const S2 = C.sichtweite * C.sichtweite;
    for (const f of fahrer) {
      const t = (zeit / f.dauer + f.phase) % 1, a = t * (f.M - 1), m = Math.min(f.M - 2, Math.floor(a)), r = a - m, w = f.weg, o = m * 5;
      const x = w[o] + (w[o + 5] - w[o]) * r, y = w[o + 1] + (w[o + 6] - w[o + 1]) * r, z = w[o + 2] + (w[o + 7] - w[o + 2]) * r;
      const dx = x - kx, dz = z - kz, e2 = dx * dx + dz * dz, sp = f.sprites[0];
      f.t = t; f.x = x; f.z = z;
      sp.visible = e2 <= S2;
      if (!sp.visible) continue;
      const e = Math.sqrt(e2) || 1;
      waehleBild(sp, w[o + 4], w[o + 3], dx / e, dz / e, pf, e);
      sp.position.set(x, y, z);
    }
  }
  aktualisiere(0, 1e9, 1e9);
  return { an: true, aktualisiere, fahrer, meshes, laenge: L, oben: [ox, oz], unten: [ux, uz] };
}
