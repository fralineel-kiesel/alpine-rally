// Tiere und Zuschauer auf der Strasse (M16b, Streckendatei "hindernisse", Sierra Seca). Feste Stellen, bei jeder Fahrt gleich. Sie stehen da und
// bewegen sich nur ein wenig; es gibt immer eine Lücke, durch die jedes Auto passt, und die Strassenmitte ist immer zu.
//   Treffer: je Tier oder Mensch nur einmal pro Rennen; er springt unverletzt zur Seite, das Auto verliert Tempo wie bei den Skifahrern und
//            bekommt Strafsekunden (config.js hindernisse.strafe). In der Luft gibt es keinen Treffer.
//   Schritttempo (unter kriechTempo): kein Treffer, wer im Weg steht, geht zur Seite. Nichts hält das Auto auf, niemand bleibt stecken.
// Alles hängt nur am Auto (kein Zufall): zwei gleiche Fahrten sind gleich, Pause hält alles an. Kein Garbage je Bild.
// Eintrag: { art: 'ziegen' | 'schafe' | 'esel' | 'stiere' | 'leute', s, luecke: Mitte der Lücke (m neben der Strassenmitte, + rechts),
//   orte: [[Meter längs, Meter quer (+ rechts), Blick in Grad (0 = in Fahrtrichtung, 90 = nach rechts), Art? ('hirte')]] }
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { figur } from './tierbild.js';
import { wandStrafe } from './wand.js';

const LISTE = (STRECKE && STRECKE.hindernisse) || [];
export const hindernisseAn = LISTE.length > 0;
const glattU = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

export function baueHindernisse(szene, strecke, welt) {
  const C = CONFIG.hindernisse;
  if (!hindernisseAn) return { an: false, gruppen: [], alle: [], schritt() { return null; }, aktualisiere() {}, zuruecksetzen() {} };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), alle = [], meshes = []; let nr = 0;
  const gruppen = LISTE.map((E) => {
    const G = { art: E.art, s: E.s, luecke: E.luecke, x: 0, z: 0, tiere: [], sichtbar: false, laut: 0, rest: 0 }, m = strecke.punktBei(E.s); G.x = m.x; G.z = m.z;
    for (const [ds, lat, grad, eigen] of E.orte) {
      const art = eigen || E.art, p = strecke.punktBei(E.s + ds), x = p.x - p.tz * lat, z = p.z + p.tx * lat, blick = Math.atan2(p.tx, p.tz) - grad * Math.PI / 180, g = C.groesse[art] || 1, F = figur(art, nr);
      const k = F.K.mesh(`tier-${art}`, mat), h = F.H.mesh(`tier-${art}-kopf`, mat); k.scale.setScalar(g); h.position.set(0, F.hals[0], F.hals[1]); k.add(h); k.rotation.order = 'YXZ'; k.visible = false; szene.add(k); meshes.push(k, h);
      // Seite, auf die es wegspringt: von der Lücke weg (sonst stünde es danach im Weg)
      const weg = lat < E.luecke ? -1 : 1, t = { art, g, nr, x, z, y: welt.bodenBei(x, z).h, x0: x, z0: z, blick, s: E.s + ds, lat, kreise: F.kreise.map(([l, r]) => [l * g, r * g]), wx: -p.tz * weg, wz: p.tx * weg, mesh: k, kopf: h, hals: F.hals, strafe: C.strafe[art] ?? C.strafe.sonst,
        zustand: 'steht', t0: 0, weite: 0, getroffen: false, frei: false }; nr++; G.tiere.push(t); alle.push(t);
    }
    return G;
  });
  const treffer = { zahl: 0, strafe: 0, art: '' }, verlust = wandStrafe(CONFIG.querung.wandWinkel);
  // Weg eines Tiers, das springt oder zur Seite geht (T = Rennzeit): Ort und Sprunghöhe
  const weg = { x: 0, z: 0, hoch: 0, u: 1 };
  function ort(t, T) {
    weg.x = t.x0; weg.z = t.z0; weg.hoch = 0; weg.u = 1; if (t.zustand === 'steht') return weg;
    const d = t.zustand === 'springt' ? C.sprung.dauer : C.gehen.dauer, u = Math.max(0, Math.min(1, (T - t.t0) / d)), w = t.weite * (t.zustand === 'springt' ? u : glattU(u)); weg.u = u;
    weg.x += t.wx * w; weg.z += t.wz * w; if (t.zustand === 'springt') weg.hoch = C.sprung.hoch * 4 * u * (1 - u); return weg;
  }
  // Je Physik-Schritt. T = Rennzeit ohne Strafzeit, übrige Werte wie js/querung.js. Ergebnis: null oder { zahl, strafe, art } (wiederverwendet)
  function schritt(T, s, v, x, z, fx, fz, laenge, breite, fliegt) {
    treffer.zahl = 0; treffer.strafe = 0; const langsam = v < C.kriechTempo / 3.6, hl = laenge / 2, hb = breite / 2;
    for (let i = 0; i < gruppen.length; i++) {
      const G = gruppen[i]; if (s < G.s - 30 || s > G.s + 30 || (x - G.x) ** 2 + (z - G.z) ** 2 > 1600) continue;
      for (let j = 0; j < G.tiere.length; j++) {
        const t = G.tiere[j]; if (t.getroffen) continue; ort(t, T); const bx = Math.sin(t.blick), bz = Math.cos(t.blick); let drin = false, nah = false;
        for (let k = 0; k < t.kreise.length; k++) { const l = t.kreise[k][0], r = t.kreise[k][1], dx = weg.x + bx * l - x, dz = weg.z + bz * l - z, vor = dx * fx + dz * fz, quer = dx * fz - dz * fx, a = Math.max(0, Math.abs(vor) - hl), b = Math.max(0, Math.abs(quer) - hb); if (a * a + b * b < r * r) drin = true; if (Math.abs(vor) - hl < C.gehen.ab && Math.abs(quer) - hb < r + 0.35) nah = true; }
        if (langsam) { if (nah && t.zustand === 'steht') { t.zustand = 'geht'; t.t0 = T; t.weite = C.gehen.weit + Math.abs(t.lat - G.luecke) * 0.1; } if (drin) t.frei = true; continue; }
        if (!drin) { t.frei = false; continue; } if (t.frei || fliegt) continue;
        t.x0 = weg.x; t.z0 = weg.z; t.getroffen = true; t.zustand = 'springt'; t.t0 = T; t.weite = C.sprung.weit; treffer.zahl++; treffer.strafe += t.strafe; treffer.art = t.art; treffer.x = t.x0; treffer.z = t.z0;
      }
    }
    return treffer.zahl ? treffer : null;
  }
  // Je Bild: Figuren zeigen und bewegen (T = Rennzeit, kx/kz = Kamera, ax/az = Auto). uhr = laufende Zeit für die kleinen Bewegungen
  function aktualisiere(T, uhr, kx, kz, ax, az) {
    for (let i = 0; i < gruppen.length; i++) {
      const G = gruppen[i], d2 = (kx - G.x) ** 2 + (kz - G.z) ** 2, an = d2 < C.sichtweite * C.sichtweite; if (an !== G.sichtbar) { G.sichtbar = an; for (let j = 0; j < G.tiere.length; j++) G.tiere[j].mesh.visible = an; } if (!an) continue;
      for (let j = 0; j < G.tiere.length; j++) {
        const t = G.tiere[j], m = t.mesh, k = t.kopf, w = uhr * (0.7 + (t.nr % 5) * 0.13) + t.nr * 1.7; ort(t, T); const y = t.zustand === 'steht' ? t.y : welt.bodenBei(weg.x, weg.z).h, B = weg.u < 1 && t.zustand !== 'steht', leute = t.art === 'leute' || t.art === 'hirte';
        m.position.set(weg.x, y + weg.hoch + (leute && !B ? Math.max(0, Math.sin(w * 3.1)) * 0.05 : 0), weg.z); m.rotation.set(B && t.zustand === 'springt' ? -0.35 * Math.sin(weg.u * Math.PI) : Math.sin(w) * 0.012, t.blick + Math.sin(w * 0.6) * 0.05, B ? Math.sin(weg.u * 14) * 0.1 : Math.sin(w * 0.9) * 0.015);
        // Kopf: schaut zum Auto, wenn es nahe ist, sonst kauen und umschauen
        const dx = ax - weg.x, dz = az - weg.z, e = dx * dx + dz * dz; let dreh = Math.sin(w * 0.5) * 0.35; if (e < 3600) { dreh = Math.atan2(dx, dz) - t.blick; dreh = Math.atan2(Math.sin(dreh), Math.cos(dreh)); dreh = Math.max(-1.1, Math.min(1.1, dreh)); }
        k.rotation.set(leute ? 0 : 0.08 + Math.max(0, Math.sin(w * 0.37)) * (e < 3600 ? 0.05 : t.art === 'stiere' ? 0.25 : 0.5), dreh, 0);
      }
    }
  }
  // Wer gibt jetzt Laut? Ruft laut(art, x, z, stärke, tonhöhe) in unregelmässigen, aber festen Abständen, solange der Hörer nahe ist
  function toene(dt, kx, kz, laut) {
    for (let i = 0; i < gruppen.length; i++) { const G = gruppen[i]; if ((kx - G.x) ** 2 + (kz - G.z) ** 2 > C.ton.weit ** 2) { G.rest = 0; continue; } G.rest -= dt; if (G.rest > 0) continue; G.laut++; const t = G.tiere[(G.laut * 3) % G.tiere.length]; laut(G.art, t.x, t.z, 1, 0.9 + ((G.laut * 7 + i) % 5) * 0.06); G.rest = C.ton.alle[0] + (C.ton.alle[1] - C.ton.alle[0]) * (((G.laut * 5 + i * 3) % 7) / 6); }
  }
  function zuruecksetzen() { for (const t of alle) { t.x0 = t.x; t.z0 = t.z; t.zustand = 'steht'; t.getroffen = false; t.frei = false; } for (const G of gruppen) G.rest = 0; }
  return { an: true, gruppen, alle, meshes, schritt, aktualisiere, toene, zuruecksetzen, verlust, ort };
}
