// Zielrampe der Rally (M13e): Siegerehrung in 3D auf dem ganzen Bild. Die drei besten Autos fahren unter dem Zielbogen durch auf die Bühne
// (Dritter, Zweiter, Sieger), jeder Fahrer steigt aufs Dach und jubelt. Pokal, Konfetti, Sprudeldusche; gewinnt der Spieler, dazu Feuerwerk.
// Wer nicht unter den ersten drei ist, steht mit seinem Auto neben der Rampe und klatscht.
//  - Reine Funktion der Uhr wie js/service.js, alle Autos sind eigene Modelle. Namen und Titel malt js/rallyseiten.js (Schilder: S.schilder).
// Schrauben: CONFIG.rally.ehrung, Licht und Himmel: CONFIG.rally.buehne.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { AUTO_MODELLE } from './autos.js';
import { baueAuto } from './car.js';
import { baueSchadenbild } from './schadenbild.js'; // M14
import { baueFigurenFeld, gegnerFigur, pokalTeile } from './figur3d.js';
import { bausatz, leuchtend, tafel, baueHimmel, berge, waldBogen, boden, schattenFlecken, teilchen, fest, licht, kamerafahrt, zuschauerReihe, absperrband, fahnen, raeumeAuf, pixelText } from './kulisse.js';

import { rampenZeiten, rampeKlang } from './buehnenklang.js'; // M13f: Zeiten, die auch der Ton braucht

const K = CONFIG.rally.ehrung, BU = CONFIG.rally.buehne, GRAD = Math.PI / 180;
const klemme = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), weich = (x) => { const k = klemme(x); return k * k * (3 - 2 * k); };
const HOCH = 0.95, VORN = 3.3, HINTEN = -4.4, BREIT = 6.3; // Bühne: Höhe, Vorder- und Hinterkante, halbe Breite
const START = -21, RAMPE = -11.5;                          // hier fahren die Autos los, hier beginnt die Schräge
const PLATZ = [[0, 1.0], [-3.75, -0.75], [3.75, -0.75]];   // Mitte x, z des Autos: Sieger (zuvorderst), Zweiter, Dritter

// Wo stehen die Füsse auf dem Dach? Höchste ebene Stelle, breit genug für beide Schuhe: { y, z } in Auto-Koordinaten (gemessen am Netz)
export function dachPlatz(auto) {
  const m = auto.teilMeshes.find((x) => x.name === 'auto-karosserie'), P = m.geometry.attributes.position, d = [];
  for (let i = 0; i < P.count; i += 3) if (Math.max(P.getY(i), P.getY(i + 1), P.getY(i + 2)) > 1.1) d.push([0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)]));
  const hoehe = (x, z) => { let y = 0; for (const [a, b, c] of d) { const n = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(n) < 1e-9) continue; const s = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / n, t = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / n; if (s >= -1e-6 && t >= -1e-6 && s + t <= 1 + 1e-6) y = Math.max(y, s * a[1] + t * b[1] + (1 - s - t) * c[1]); } return y; };
  let best = null;
  for (let z = 0.3; z > -1.5; z -= 0.02) { let tief = 9, max = 0; for (const x of [0, 0.1, 0.2, 0.3]) for (const dz of [-0.27, -0.14, 0, 0.14, 0.27]) for (const s of [-1, 1]) { if (x * x + dz * dz > 0.1) continue; /* (rundherum eben: der Fahrer dreht sich) */ const h = hoehe(x * s, z + dz); tief = Math.min(tief, h); max = Math.max(max, h); } const wert = tief - (max - tief) * 8; if (tief > 1.1 && (!best || wert > best.wert + 0.004)) best = { wert, y: max, z, uneben: max - tief }; }
  return best || { y: auto.modell.masse.hoehe || 1.3, z: -0.3, uneben: 0 };
}

// opt: { tabelle (js/rally.js, schnellste zuerst), lack (eigener), breite, zeit, schmutz, batterie, look }
export function baueZielrampe(opt) {
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 260), ZT = BU.zeiten[opt.zeit] || BU.zeiten.tag, dunkel = opt.zeit === 'nacht' || opt.zeit === 'abend', nacht = opt.zeit === 'nacht';
  const T = opt.tabelle, ich = T.findIndex((z) => z.du), rang = T[ich].gesamtRang, sieg = ich === 0, dabei = ich < 3, feld = baueFigurenFeld(2700); szene.add(feld.mesh);
  licht(szene, ZT, [[0, 6.2, 5.5, 42, 20], [-5, 5, -2, 18, 14], [5, 5, -2, 18, 14]].slice(0, dunkel ? 3 : 1)); baueHimmel(szene, ZT, 11); boden(szene, ZT.boden, 5);
  const B = bausatz(), H = bausatz(), alu = '#c4c9d0', dalu = '#8a9098';

  // --- Hintergrund ---
  berge(B, { von: -85, bis: 85, r: 118, hoch: 64, seed: 21, farben: ZT.berg }); berge(B, { von: -85, bis: 85, r: 92, hoch: 22, seed: 4, farben: ZT.huegel, schneeAb: 9 });
  waldBogen(B, { von: -80, bis: 80, r: 44, breit: 22, zahl: 60, hoch: [5, 9], farben: ZT.wald, seed: 9 });

  // --- Bühne mit Auffahrt hinten: Boden aus Riffelblech, Rand mit Schachbrett, Verkleidung mit Schriftzug ---
  const tief = VORN - HINTEN, mz = (VORN + HINTEN) / 2;
  B.kiste(0, HOCH - 0.06, mz, BREIT * 2, 0.12, tief, '#4a5058'); for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) B.kiste(-BREIT + (i + 0.5) * BREIT / 6, HOCH + 0.004, HINTEN + (j + 0.5) * tief / 7, BREIT / 6 - 0.04, 0.012, tief / 7 - 0.04, '#565d66');
  for (let i = 0; i < 42; i++) for (let j = 0; j < 2; j++) B.kiste(-BREIT + (i + 0.5) * BREIT / 21, HOCH + 0.012, VORN - 0.12 - j * 0.24, BREIT / 21, 0.02, 0.24, (i + j) % 2 ? '#f4f4ee' : '#1c1e22'); // Ziellinie vorn an der Kante
  B.kiste(0, HOCH / 2 - 0.05, VORN - 0.02, BREIT * 2, HOCH - 0.1, 0.06, K.front[0]).kiste(0, HOCH - 0.05, VORN + 0.02, BREIT * 2 + 0.1, 0.12, 0.08, '#e8e8e2').kiste(0, 0.06, VORN + 0.02, BREIT * 2 + 0.06, 0.12, 0.06, K.front[1]);
  for (const s of [-1, 1]) { B.kiste(s * BREIT, HOCH / 2 - 0.05, mz, 0.06, HOCH - 0.1, tief, K.front[0]).kiste(s * BREIT, HOCH - 0.05, mz, 0.1, 0.12, tief, '#e8e8e2'); for (let i = 0; i < 5; i++) B.kiste(s * (BREIT + 0.02), 0.45, HINTEN + (i + 0.5) * tief / 5, 0.03, 0.3, 0.7, i % 2 ? '#ffd23c' : '#f4f4ee'); }
  const steil = Math.atan2(HOCH, HINTEN - RAMPE), rl = Math.hypot(HOCH, HINTEN - RAMPE); B.kiste(0, HOCH / 2 - 0.06, (HINTEN + RAMPE) / 2, 4.6, 0.12, rl, '#5a6068', [-steil / GRAD, 0, 0]); for (const s of [-1, 1]) B.kiste(s * 2.35, HOCH / 2 + 0.08, (HINTEN + RAMPE) / 2, 0.1, 0.28, rl, '#ffd23c', [-steil / GRAD, 0, 0]);
  // Platz-Schilder an der Front
  for (const [i, f] of [[0, '#ffd23c'], [1, '#d8e0ea'], [2, '#e8a060']]) tafel(szene, 1.5, 0.66, 30, 13, (c) => { c.fillStyle = '#14181e'; c.fillRect(0, 0, 30, 13); c.fillStyle = f; c.fillRect(0, 0, 30, 1); c.fillRect(0, 12, 30, 1); c.fillRect(0, 0, 1, 13); c.fillRect(29, 0, 1, 13); pixelText(c, `${i + 1}`, 15, 3, 1, f, 'mitte', null); }, PLATZ[i][0], 0.46, VORN + 0.05, 0, true);
  for (const x of [-1.9, 1.9, -5.6, 5.6]) tafel(szene, 1.5, 0.3, 74, 11, (c) => { c.fillStyle = K.front[0]; c.fillRect(0, 0, 74, 11); pixelText(c, 'ALPINE RALLY', 37, 2, 1, '#ffffff', 'mitte', null); }, x * 0.98, 0.46, VORN + 0.045);

  // --- Zielbogen: Türme und Balken aus Gitter, grosses Schild, Scheinwerfer ---
  const TX = 5.9, TH = 6.3, TZ = HINTEN - 0.2, gitter = (a, b, n, dx, dz) => { for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.stange([a[0] + (dx ? u * 0.24 : 0), a[1] + (dx ? 0 : u * 0.24), a[2] + v * 0.24], [b[0] + (dx ? u * 0.24 : 0), b[1] + (dx ? 0 : u * 0.24), b[2] + v * 0.24], 0.07, alu); for (let i = 0; i < n; i++) { const p = (t, u, v) => [a[0] + (b[0] - a[0]) * t + (dx ? u * 0.24 : 0), a[1] + (b[1] - a[1]) * t + (dx ? 0 : u * 0.24), a[2] + v * 0.24], s = i % 2 ? 1 : -1; B.stange(p(i / n, -s, 1), p((i + 1) / n, s, 1), 0.04, dalu).stange(p(i / n, s, -1), p((i + 1) / n, -s, -1), 0.04, dalu); } };
  for (const s of [-1, 1]) { gitter([s * TX, 0, TZ], [s * TX, TH, TZ], 9, 1); B.kiste(s * TX, 0.15, TZ, 1.2, 0.3, 1.2, '#3a3d44'); for (let i = 0; i < 3; i++) B.kiste(s * (TX + 0.02), 1.5 + i * 1.15, TZ + 0.34, 0.86, 1.05, 0.05, [K.front[0], '#f4f4ee', K.front[1]][i]); }
  gitter([-TX, TH, TZ], [TX, TH, TZ], 14, 0); gitter([-TX, TH - 1.5, TZ], [TX, TH - 1.5, TZ], 14, 0);
  tafel(szene, 10.8, 1.42, 160, 21, (c) => { c.fillStyle = K.front[0]; c.fillRect(0, 0, 160, 21); for (let i = 0; i < 160; i += 4) for (const y of [0, 19]) { c.fillStyle = (i / 4 + (y ? 1 : 0)) % 2 ? '#f4f4ee' : '#14181e'; c.fillRect(i, y, 4, 2); } pixelText(c, 'ALPINE RALLY', 80, 4, 2, '#ffffff', 'mitte', '#0e2348'); }, 0, TH - 0.75, TZ + 0.36, 0, true);
  for (let i = 0; i < 7; i++) { const x = -4.8 + i * 1.6; B.kiste(x, TH + 0.4, TZ + 0.3, 0.42, 0.36, 0.4, '#24272d', [35, 0, 0]); H.kiste(x, TH + 0.3, TZ + 0.5, 0.32, 0.26, 0.04, '#fff6d8', [35, 0, 0]); }
  for (const s of [-1, 1]) { // Lautsprecher und Lichtmasten
    for (let i = 0; i < 3; i++) B.kiste(s * 7.4, 0.6 + i * 1.02, -1.2, 1.0, 0.98, 0.8, '#1c1e22').zylinder(s * 7.4, 0.6 + i * 1.02, -0.79, 0.34, 0.03, '#3a3d44', [90, 0, 0], 10).zylinder(s * 7.4, 0.6 + i * 1.02, -0.77, 0.12, 0.03, '#6a7078', [90, 0, 0], 8);
    B.kiste(s * 11.8, 3.6, 0.5, 0.16, 7.2, 0.16, alu); for (let i = 0; i < 4; i++) { B.kiste(s * (11.8 - 0.55 * s * 0) + (i % 2 ? 0.34 : -0.34), 7.0 + Math.floor(i / 2) * 0.6, 0.7, 0.56, 0.46, 0.2, '#2a2d34'); H.kiste(s * 11.8 + (i % 2 ? 0.34 : -0.34), 7.0 + Math.floor(i / 2) * 0.6, 0.82, 0.46, 0.36, 0.03, '#fff6d8'); }
  }
  // Lichtkegel der Scheinwerfer (nur in der Dämmerung und nachts)
  let kegel = null; if (dunkel) { kegel = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: nacht ? 0.075 : 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), geo = new THREE.ConeGeometry(1.5, 9, 10, 1, true).translate(0, -4.5, 0); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(geo, mat); m.position.set(-4 + i * 2, TH + 0.3, TZ + 0.55); kegel.add(m); } szene.add(kegel); }

  // --- Tribünen, Absperrung, Fahnen ---
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) B.kiste(s * (13.4 + r * 0.85), 0.25 + r * 0.24, -0.5, 0.86, 0.5 + r * 0.48, 9.5, r % 2 ? '#7a8088' : '#8a9098');
  absperrband(B, [-13, 7.4], [13, 7.4], [K.front[0], '#f4f4ee']);
  const masten = [[-10.2, -6], [-8.2, -7.5], [8.2, -7.5], [10.2, -6], [-16, -8], [16, -8]]; for (const [x, z] of masten) B.kiste(x, 3.9, z, 0.09, 7.8, 0.09, '#d8dade');
  const wehen = fahnen(szene, masten.map(([x, z], i) => [x, 7.7, z, 2.1, 1.35, [['#d8281e', '#f4f4ee', '#d8281e'], ['#2458a8', '#ffd23c'], ['#4a9a4a', '#f4f4ee'], ['#d8281e', '#ffd23c', '#1c1c20'], ['#2f6ea8', '#f4f4ee', '#2f6ea8'], ['#ff8a1e', '#f4f4ee']][i], 82]));
  szene.add(B.netz('kulisse'), H.netz('leuchten', leuchtend()));
  const schattenRampe = new THREE.Mesh(new THREE.PlaneGeometry(BREIT * 2 + 1.6, tief + 1.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0a1020', transparent: true, opacity: 0.28, depthWrite: false })); schattenRampe.position.set(0.5, 0.02, mz + 0.4); szene.add(schattenRampe);

  // --- Zuschauer: vorn von hinten gesehen, seitlich auf den Tribünen ---
  const fans = [...zuschauerReihe(feld, { a: [-12.4, 8.2], b: [12.4, 8.2], zahl: 21, blick: 180, seed: 5 }), ...zuschauerReihe(feld, { a: [-12, 9.2], b: [12, 9.2], zahl: 16, blick: 180, seed: 9 })];
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (const f of zuschauerReihe(feld, { a: [s * (13.4 + r * 0.85), -4.8], b: [s * (13.4 + r * 0.85), 3.8], zahl: 6, blick: -s * 78, seed: 20 + r + (s > 0 ? 7 : 0), y: 0.5 + r * 0.48 })) fans.push(f);

  // --- Autos und Fahrer. Der Reihe nach: Dritter, Zweiter, Sieger ---
  const pokalB = bausatz(); pokalTeile(pokalB); const pokal = pokalB.netz('pokal'); pokal.visible = false; szene.add(pokal);
  const FAHRT = K.fahrt, { faehrt, oben, JUBEL, SPRUDEL } = rampenZeiten(), ALLES = SPRUDEL + 1.6;
  const schmutz = opt.schmutz || { menge: 0, r: 0, g: 0, b: 0 }, autos = [], belegt = new Set([T[ich].auto + (opt.lack || AUTO_MODELLE[T[ich].auto].lackierungen[0])]);
  const bau = (z, dreckig) => { // eigenes Auto: gewählter Lack und echter Dreck; Gegner: ihr Werkslack (steht dasselbe Auto schon da: eine andere Farbe)
    const lacke = AUTO_MODELLE[z.auto].lackierungen, lack = z.du ? opt.lack : lacke.find((l) => !belegt.has(z.auto + l)) || lacke[0]; belegt.add(z.auto + lack); const a = baueAuto(z.auto, lack, opt.breite || 640); a.batterie(z.du && !!opt.batterie);
    if (z.du && schmutz.hoch) a.uniforms.hoehe.value.y = CONFIG.wetter.dreck.hoehe; a.dreck(dreckig ? schmutz : { menge: Math.min(0.45, schmutz.menge * 0.6), r: schmutz.r, g: schmutz.g, b: schmutz.b }); szene.add(a.objekt); a.objekt.rotation.order = 'YXZ';
    if (z.du && opt.schaden) { const B = baueSchadenbild(a), s = B.schief; B.zeige(opt.schaden); a.karosse.rotation.set(s.nicken, 0, s.rollen); a.karosse.position.y += s.hub; a.bild = B; } return a; // (M14: dein Auto so, wie es ins Ziel kam)
  };
  const fahrer = (z) => feld.neu(z.du ? { look: opt.look || 'fahrer', dinge: ['pokal', 'flasche'] } : { gegner: gegnerFigur(z.name), dinge: ['pokal', 'flasche'] });
  for (let p = 2; p >= 0; p--) { const z = T[p]; if (!z) continue; const a = bau(z, z.du), d = dachPlatz(a); autos[p] = { a, z, p, dach: d, f: fahrer(z), m: a.modell, haube: a.modell.batterie ? 0.95 : 0.9 }; }
  let neben = null; if (!dabei) { const z = T[ich], a = bau(z, true); neben = { a, z, f: feld.neu({ look: opt.look || 'fahrer', dinge: [] }) }; a.objekt.position.set(9.1, 0, 3.0); a.objekt.rotation.y = -28 * GRAD; neben.f.x = 7.3; neben.f.z = 4.9; neben.f.dreh = -62 * GRAD; for (const f of fans) if (f.z > 7 && f.x > 4.2 && f.x < 10.5) f.sichtbar = false; /* (Lücke im Publikum: freie Sicht) */ }

  // --- Konfetti, Sprudel, Feuerwerk ---
  const nKon = sieg ? K.konfettiSieg : dabei ? K.konfettiMenge : Math.round(K.konfettiMenge * 0.7), konfetti = teilchen(szene, nKon, K.konfetti), sprudel = teilchen(szene, K.sprudel, ['#fffbe8', '#ffe9a8', '#ffffff']), feuer = sieg ? teilchen(szene, K.feuerwerk * 34, Array.from({ length: K.feuerwerk * 34 }, (_, i) => (i % 34 < 7 ? '#fff6c8' : K.konfetti[Math.floor(i / 34) % 5]))) : null, flecken = schattenFlecken(szene, 60);
  const schilder = T.slice(0, 3).map((z, p) => ({ z, p, x: 0, y: 0, da: false })); if (neben) schilder.push({ z: neben.z, p: ich, x: 0, y: 0, da: false });
  const plan = (dabei ? K.kamera : [...K.kamera.slice(0, -1), K.kameraDaneben]).map((k) => [k[0] < 10 ? K.start + (k[0] / 3) * (3 * K.takt) : JUBEL + k[0] - 10, ...k.slice(1)]), fahrt = kamerafahrt(kamera, plan, K.bildHoch), v = new THREE.Vector3();

  const S = {
    szene, kamera, feld, autos, neben, uhr: 0, sieg, rang, JUBEL, SPRUDEL, FERTIG: ALLES, schilder, fertig: false, klang: rampeKlang({ autos: T.slice(0, 3).map((z) => z.auto), sieg }),
    springe() { S.uhr = Math.max(S.uhr, JUBEL); S.schritt(0); }, // direkt zum Pokal
    schritt(dt) {
      S.uhr += dt; const u = S.uhr; S.fertig = u >= ALLES; wehen.value = u; flecken.setze(0, 0, -5, 0, 0);
      const zyklus = K.pokalZeit + K.sprudelZeit, s0 = (u - JUBEL) % zyklus, spritzt = u > SPRUDEL && s0 > K.pokalZeit, sw = s0 - K.pokalZeit; // abwechselnd Pokal und Sprudeldusche
      for (let p = 2; p >= 0; p--) {
        const A = autos[p]; if (!A) continue; const [X, ZE] = PLATZ[p], t0 = faehrt(p), k = klemme((u - t0) / FAHRT), e = 1 - (1 - k) ** 2, z = START + (ZE - START) * e, s = klemme((z + 7.5) / (ZE + 7.5)), o = A.a.objekt, an = u >= t0 - 0.05;
        const seit = (q) => X * (0.72 * q * q * (3 - 2 * q) + 0.28 * q * q), hoehe = (q) => HOCH * weich((q - RAMPE) / (HINTEN - RAMPE)), x = seit(s), da = 0.05; o.visible = an;
        const lauf = (z - START) * 1.03; o.position.set(x, (hoehe(z - A.m.raeder.z) + hoehe(z + A.m.raeder.z)) / 2 + 0.01, z); o.rotation.y = s > 0 ? Math.atan2(seit(Math.min(1, s + da)) - seit(Math.max(0, s - da)), (Math.min(1, s + da) - Math.max(0, s - da)) * (ZE + 7.5)) : 0; o.rotation.x = -Math.atan2(hoehe(z + A.m.raeder.z) - hoehe(z - A.m.raeder.z), 2 * A.m.raeder.z);
        for (const r of A.a.raeder) { r.dreh.rotation.x = lauf / A.m.raeder.radius; if (r.vorne) r.lenk.rotation.y = (1 - k) * Math.sign(X) * 0.18 * Math.sin(s * Math.PI); }
        const nach = u - t0 - FAHRT; A.a.karosse.rotation.x = (A.a.bild ? A.a.bild.schief.nicken : 0) + (nach > 0 ? -0.02 * Math.sin(nach * 9) * Math.exp(-nach * 4) : 0.01 * k); A.a.lichter(k > 0.4 && nach < 0.5, false); A.a.lampen(dunkel ? 3 : nach < 1 ? 1 : 0);
        // Fahrer: steigt aus, springt auf die Haube, aufs Dach
        const f = A.f, w = o.rotation.y, c = Math.cos(w), si = Math.sin(w), ort = (lx, lz, y) => { f.x = o.position.x + lx * c + lz * si; f.z = o.position.z - lx * si + lz * c; f.y = y; }; f.sichtbar = nach > 0.05; f.dreh = w;
        const st = nach / K.aufsDach * 3, by = HOCH + 0.01, dy = by + A.dach.y, hy = by + 0.86, tuer = A.m.masse.breite / 2 + 0.35;
        if (st < 1) { ort(tuer, 0.3, by - 0.75 * (1 - weich(st * 2.2))); f.haltung('steht', u); }
        else if (st < 2) { const q = st - 1, h = weich(q); ort(tuer * (1 - h), 0.3 + (1.15 - 0.3) * h, by + (hy - by) * h + Math.sin(q * Math.PI) * 0.45); f.dreh = w - 0.9 * Math.sin(q * Math.PI); f.haltung('springt', u, 'steht', Math.min(1, q * 3)); }
        else if (st < 3) { const q = st - 2, h = weich(q); ort(0, 1.15 + (A.dach.z - 1.15) * h, hy + (dy - hy) * h + Math.sin(q * Math.PI) * 0.5); f.dreh = w + Math.PI * (1 - weich(q * 1.6)); f.haltung('springt', u); }
        else {
          ort(0, A.dach.z, dy); const q = (st - 3) * K.aufsDach / 3; let pose = p === 1 ? 'faust' : 'jubelt', ding = null; f.dreh = w * 0.6;
          if (spritzt) { pose = sw < 1.1 ? 'schuettelt' : 'spritzt'; ding = 'flasche'; f.dreh = p ? w * 0.4 + Math.sign(-X) * 0.75 : w; } else if (p === 0 && u > JUBEL) { pose = 'pokal'; ding = 'pokal'; }
          f.haltung(pose, u, pose === 'schuettelt' ? (p ? 'jubelt' : 'pokal') : q < 0.4 ? 'springt' : null, pose === 'schuettelt' ? sw * 4 : q * 3); f.nimm(ding);
        }
        flecken.setze(p * 2 + 1, o.position.x, o.position.y + 0.02, o.position.z, an ? 1.15 : 0, 2.2); flecken.setze(p * 2 + 2, f.x, nach > 0 && st >= 3 ? dy : by, f.z, f.sichtbar && st >= 3 ? 0.24 : 0);
      }
      const W = autos[0]; pokal.visible = spritzt; if (W && spritzt) { const o = W.a.objekt, l = 0.45; pokal.position.set(o.position.x + l * Math.cos(o.rotation.y) + W.dach.z * Math.sin(o.rotation.y), HOCH + 0.01 + W.dach.y, o.position.z - l * Math.sin(o.rotation.y) + W.dach.z * Math.cos(o.rotation.y)); }
      if (neben) { neben.f.haltung('klatscht', u); neben.a.lampen(dunkel ? 3 : 0); flecken.setze(7, 9.1, 0.03, 3.0, 1.3, 2.2); flecken.setze(8, neben.f.x, 0.03, neben.f.z, 0.3); } else { flecken.setze(7, 0, 0, 0, 0); flecken.setze(8, 0, 0, 0, 0); }
      // Zuschauer: klatschen, wenn einer kommt, jubeln beim Sieger (gewinnt der Spieler: alle)
      const kommt = u > faehrt(2) + 1; for (const f of fans) { const laut = u > JUBEL - 0.6 && (sieg || f.art < 0.5) || (u > faehrt(0) && f.art < 0.3); if (f.mitFahne >= 0) f.haltung('winkt', u * (laut ? 1.1 : 0.7)); else f.haltung(laut ? 'jubelt' : kommt ? (f.art < 0.8 ? 'klatscht' : 'winkt') : f.art < 0.5 ? 'steht' : 'schaut', u); }
      feld.aktualisiere();
      // Sprudel: aus jeder Flasche ein Bogen
      const an = spritzt && sw > 1.2; for (let i = 0; i < sprudel.zahl; i++) {
        const A = autos[i % 3]; if (!A || !an) { sprudel.setze(i, 0, -5, 0, 0); continue; } if (i < 3) { const h = feld.hand(A.f, 0.24); A.sx = h.x; A.sy = h.y; A.sz = h.z; A.sw = A.f.dreh + A.f.winkel[7] * GRAD; }
        const t = (u * 1.25 + fest(i)) % 1, w = A.sw + (fest(i + 50) - 0.5) * 0.5, vv = 2.4 + fest(i + 99) * 1.6, d = vv * t; sprudel.setze(i, A.sx + Math.sin(w) * d, A.sy + (2.3 + fest(i + 7) * 1.1) * t - 4.3 * t * t, A.sz + Math.cos(w) * d, 0.04 + t * 0.05);
      }
      sprudel.fertig();
      // Konfetti: fällt ab dem Pokal, taumelt
      const kt = u - JUBEL; for (let i = 0; i < nKon; i++) { const vf = 1.1 + fest(i) * 0.9, weg = kt * vf - fest(i + 700) * 9, y = 9 - ((weg % 9) + 9) % 9; if (kt < 0 || weg < 0) { konfetti.setze(i, 0, -5, 0, 0); continue; } const w = u * (2 + fest(i + 3) * 3) + i; konfetti.setze(i, (fest(i + 1400) - 0.5) * 17 + Math.sin(u * 1.3 + i) * 0.35, y, (fest(i + 2100) - 0.35) * 11, 0.09, Math.abs(Math.sin(w * 1.7)) * 0.08 + 0.015, 0.09, w); }
      konfetti.fertig();
      // Feuerwerk (nur bei einem Sieg des Spielers): Raketen steigen, platzen, verglühen
      if (feuer) {
        for (let r = 0; r < K.feuerwerk; r++) { const ph = (u - JUBEL) * 0.42 + r / K.feuerwerk * 1.0, n = Math.floor(ph), t = ph - n, x = (r % 2 ? 1 : -1) * (13 + fest(n * 7 + r) * 12), y0 = 9 + fest(n * 13 + r) * 6, zf = -34 - fest(n * 3 + r) * 6, los = u > JUBEL && ph > r / K.feuerwerk;
          for (let j = 0; j < 34; j++) { if (!los) { feuer.setze(r * 34 + j, 0, -5, 0, 0); continue; } if (t < 0.25) { const q = t / 0.25; feuer.setze(r * 34 + j, x, y0 * q - j * 0.12, zf, j < 7 ? 0.32 : 0); } else { const q = (t - 0.25) / 0.75, a = j * 2.399, h = 1 - 2 * (j + 0.5) / 34, ring = Math.sqrt(1 - h * h), R = 5.5 * (1 - (1 - q) ** 3); feuer.setze(r * 34 + j, x + Math.cos(a) * ring * R, y0 + h * R - q * q * 2.6, zf + Math.sin(a) * ring * R, 0.62 * (1 - q * q)); } } }
        feuer.fertig();
      }
      if (kegel) kegel.children.forEach((m, i) => { m.rotation.set(-0.62 + Math.sin(u * 0.7 + i) * 0.14, 0, Math.sin(u * 0.5 + i * 1.7) * 0.4); });
      flecken.fertig(); fahrt(u); kamera.updateMatrixWorld();
      // Schilder: wo im 320x180-Bild steht der Name (M13f: unter der Podestzahl; neben der Rampe: über dem Auto)?
      for (const sch of schilder) { sch.da = sch.p < 3 ? u > oben(sch.p) : u > 0.6; v.set(sch.p < 3 ? PLATZ[sch.p][0] : 9.1, sch.p < 3 ? 0.1 : 1.75, sch.p < 3 ? VORN + 0.05 : 3).project(kamera); sch.x = (v.x + 1) * 160; sch.y = (1 - v.y) * 90; }
    },
    dispose() { for (const A of autos) if (A) { if (A.a.bild) A.a.bild.dispose(); A.a.dispose(); } if (neben) { if (neben.a.bild) neben.a.bild.dispose(); neben.a.dispose(); } raeumeAuf(szene); },
  };
  S.schritt(0);
  return S;
}
