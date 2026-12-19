// Querende Skifahrer an den Pistenkreuzungen (Meilenstein 11c, Streckendatei pistenkreuzungen[].querung).
// Im festen Takt fährt eine kleine Gruppe (1 bis 3) von der Piste am Hang schräg über die Strasse und weiter den Hang
// hinunter, verschwindet unten; nach einer Pause kommt die nächste. Der Takt hängt NUR von der Rennzeit und dem festen
// Startwert der Kreuzung ab (kein Zufall, nichts vom Auto): Läufe bleiben bit-gleich, Bestzeiten fair.
// Trifft die Auto-Front einen Skifahrer (Kreis querung.radius), purzelt er (Fall-Bilder, liegt kurz, rutscht hinunter),
// das Auto verliert Tempo wie bei einem mittleren Wandtreffer und bekommt querung.strafe Sekunden. Jeder Skifahrer nur
// einmal. Skifahrer halten das Auto nie auf (keine Kollision). Ohne "querung" an der Kreuzung: nichts (Standard aus).
// Wege (Fahrbahn quer, drei Spuren nebeneinander) sind beim Laden vorberechnet; je Bild werden nur vorhandene Sprites
// verschoben (kein Garbage). Bilder der Skifahrer wie auf der Piste (js/skipiste.js, fahrerTextur). Werte: config.js querung.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { fahrerTextur } from './skipiste.js';
import { wandStrafe } from './wand.js';

const LISTE = ((STRECKE && STRECKE.pistenkreuzungen) || []).filter((k) => k.querung);
export const querungAn = LISTE.length > 0;

// fester "Würfel" je Takt (ganzzahliger Hash, kein Zufall): 0 … 1
function wert(k, seed) {
  let h = Math.imul((k | 0) ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(seed | 0, 0x165667b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function baueQuerungen(szene, strecke, netz, welt) {
  const C = CONFIG.querung;
  const leer = { an: false, kreuzungen: [], aktualisiere() {}, pruefe() { return 0; }, zuruecksetzen() {} };
  if (!querungAn || !C) return leer;
  const B = CONFIG.strasse.bankett, SPUREN = 3, DT = C.wegTakt;
  const F = C.fall, V = F.purzeln + F.liegen + F.aufstehen; // so lange (s) liegt ein Getroffener, bis er weiterfährt
  const kreuzungen = LISTE.map((K, nr) => {
    const Q = K.querung, i = Math.round(K.s);
    const px = strecke.px[i], pz = strecke.pz[i], tx = strecke.tx[i], tz = strecke.tz[i], halb = netz.halbBei(K.s);
    const berg = Q.bergseite; // +1 = Hang rechts, −1 = links
    // Strassenstück wie in M11c (gleicher Takt): Bezugslinie von bezugOben (Hang) bis bezugUnten; quer läuft mit C.tempo
    const q0 = berg * (halb + B + C.bezugOben), q1 = -berg * (halb + B + C.bezugUnten), dq = q1 - q0;
    const tReinAlt = (Math.abs(q0) - halb) / C.tempo;
    const zuWelt = (a, q) => [px + tx * a - tz * q, pz + tz * a + tx * q];
    const lokal = (s, lat) => { const p = strecke.punktBei(s), x = p.x - p.tz * lat, z = p.z + p.tx * lat, dx = x - px, dz = z - pz; return [dx * tx + dz * tz, -dx * tz + dz * tx]; };
    const rand = halb + B + C.randAbstand; // ab hier (quer) eigene Anfahrt bzw. Auslauf
    const L = Math.hypot(dq, C.diag), Dx = C.diag / L, Dq = dq / L; // Fahrtrichtung auf dem Strassenstück (längs, quer)
    const von = lokal(Q.von[0], Q.von[1]), bis = lokal(Q.bis[0], Q.bis[1]);
    // Hermite-Kurve von P0 (Richtung T0) nach P1 (Richtung T1), n Punkte
    const kurve = (P0, T0, P1, T1, n, aus) => {
      const l = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
      for (let m = 1; m <= n; m++) {
        const t = m / n, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2;
        aus.push([h0 * P0[0] + h1 * T0[0] * l + h2 * P1[0] + h3 * T1[0] * l, h0 * P0[1] + h1 * T0[1] * l + h2 * P1[1] + h3 * T1[1] * l, 0]);
      }
    };
    const richtung = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    // je Spur: Weg in gleichen Zeitschritten (DT): x, y, z, Schwung (−1 … +1), quer (Meter neben der Mitte), Richtung (Bogenmass)
    const wege = [], tE1s = [];
    let tRein = 0, tRaus = 0, dauer = 0, auslauf = 0;
    for (let j = 0; j < SPUREN; j++) {
      const a0 = (j - 1) * C.spurAbstand, linie = (q) => a0 + C.diag * ((q - q0) / dq - 0.5);
      const E1 = [linie(berg * rand), berg * rand], E2 = [linie(-berg * rand), -berg * rand];
      const S = [von[0] + (j - 1) * C.endVersatz, von[1]], E = [bis[0] + (j - 1) * C.endVersatz, bis[1]];
      // Polylinie mit Zeit je Punkt: Anfahrt (Weg/tempo), Strasse (quer/tempo wie M11c), Auslauf (Weg/tempo)
      const pkt = [[S[0], S[1], 0]];
      kurve(S, Q.vonSeitlich ? [Math.sign(E1[0] - S[0]) || 1, 0] : richtung(S, E1), E1, [Dx, Dq], 120, pkt);
      for (let m = 1; m < pkt.length; m++) pkt[m][2] = pkt[m - 1][2] + Math.hypot(pkt[m][0] - pkt[m - 1][0], pkt[m][1] - pkt[m - 1][1]) / C.tempo;
      const tE1 = pkt[pkt.length - 1][2];
      pkt.push([E2[0], E2[1], tE1 + Math.abs(E2[1] - E1[1]) / C.tempo]);
      const n0 = pkt.length;
      kurve(E2, [Dx, Dq], E, Q.bisSeitlich ? [Math.sign(E[0] - E2[0]) || 1, 0] : richtung(E2, E), 160, pkt);
      for (let m = n0; m < pkt.length; m++) pkt[m][2] = pkt[m - 1][2] + Math.hypot(pkt[m][0] - pkt[m - 1][0], pkt[m][1] - pkt[m - 1][1]) / C.tempo;
      if (j === 1) {
        tRein = tE1 + (rand - halb) / C.tempo; tRaus = tE1 + (rand + halb) / C.tempo; dauer = pkt[pkt.length - 1][2];
        for (let m = n0; m < pkt.length; m++) auslauf += Math.hypot(pkt[m][0] - pkt[m - 1][0], pkt[m][1] - pkt[m - 1][1]);
        auslauf += C.randAbstand;
      }
      wege.push(pkt); tE1s.push(tE1);
    }
    // gleiche Zeitachse für alle Spuren: jede Spur ist zur gleichen Zeit auf der Strasse wie in M11c (Versatz off);
    // kürzere Anfahrten warten am Anfang, kürzere Ausläufe am Ende (beides verdeckt in der Felsgruppe bzw. hinter der Kante)
    const off = tE1s.map((t) => t - tE1s[1]), basis = -Math.max(...off);
    dauer = Math.max(...wege.map((pkt, j) => pkt[pkt.length - 1][2] - off[j] - basis));
    tRein -= basis; tRaus -= basis;
    const N = Math.ceil(dauer / DT) + 1;
    const bahnen = wege.map((pkt, j) => {
      const w = new Float32Array(N * 6);
      let m = 0, bogen = 0, lx = 0, lz = 0;
      for (let n = 0; n < N; n++) {
        const t = Math.max(0, Math.min(n * DT + basis + off[j], pkt[pkt.length - 1][2]));
        while (m < pkt.length - 2 && pkt[m + 1][2] < t) m++;
        const A = pkt[m], Bp = pkt[m + 1], r = Bp[2] > A[2] ? Math.min(1, (t - A[2]) / (Bp[2] - A[2])) : 0;
        let a = A[0] + (Bp[0] - A[0]) * r, q = A[1] + (Bp[1] - A[1]) * r;
        // Schwünge nur am Hang (nicht auf der Strasse), an Anfang und Ende auslaufend (dort ist die Figur verdeckt)
        const [ra, rq] = richtung(A, Bp);
        const amHang = Math.min(1, Math.max(0, (Math.abs(q) - halb - B) / 8));
        const rampe = Math.min(1, t * C.tempo / C.endRampe, (pkt[pkt.length - 1][2] - t) * C.tempo / C.endRampe);
        const phase = 2 * Math.PI * bogen / C.welle + j * 1.3, sw = Math.sin(phase) * amHang * Math.max(0, rampe);
        a += -rq * sw * C.schwung; q += ra * sw * C.schwung;
        bogen += C.tempo * DT;
        const [x, z] = zuWelt(a, q), b = welt.bodenBei(x, z); // (nur beim Laden)
        w[n * 6] = x; w[n * 6 + 1] = b.h + C.groesse * 0.5; w[n * 6 + 2] = z;
        w[n * 6 + 3] = amHang * Math.max(0, rampe) > 0.05 ? Math.cos(phase) : 0; w[n * 6 + 4] = q;
        w[n * 6 + 5] = n ? Math.atan2(x - lx, z - lz) : Math.atan2(ra * tx - rq * tz, ra * tz + rq * tx);
        lx = x; lz = z;
      }
      if (N > 1) w[5] = w[11];
      return w;
    });
    const vor = tRein - tReinAlt; // Weg-Zeit = Rennzeit − Takt-Start + vor
    const spawn = bahnen.map((w) => [w[0], w[2]]), ende = bahnen.map((w) => [w[(N - 1) * 6], w[(N - 1) * 6 + 2]]);
    // Sprite-Plätze: alle Gruppen, die gleichzeitig unterwegs sein können (auch Gestürzte, die später weiterfahren)
    const plaetze = [];
    const anzahlPlaetze = SPUREN * (Math.ceil((dauer + V + 2 * C.folge) / Q.periode) + 1);
    for (let p = 0; p < anzahlPlaetze; p++) {
      const jacken = C.jacken;
      const sprites = [false, true].map((rechts) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fahrerTextur(jacken[(p + nr * 2) % jacken.length], rechts), fog: true, transparent: false, alphaTest: 0.5 }));
        sp.scale.set(C.groesse * 0.67, C.groesse, 1);
        sp.visible = false;
        szene.add(sp); return sp;
      });
      plaetze.push({ sprites, takt: -1, j: 0, getroffen: false, tTreffer: 0, wTreffer: 0, sichtbar: false });
    }
    return { nr, s: K.s, periode: Q.periode, phase: Q.phase, seed: Q.seed ?? nr * 101 + 7, berg, halb, bahnen, N, dauer, vor, tRein, tRaus, auslauf, spawn, ende, plaetze, treffer: 0 };
  });

  // Gruppe im Takt k: Anzahl 1 … 3 (fest aus k und seed), Skifahrer j beginnt den Takt bei k·periode − phase + j·folge
  const gruppe = (K, k) => 1 + Math.floor(wert(k, K.seed) * 3);
  // Weg-Zeit von Skifahrer (Takt k, Nummer j) zur Rennzeit T (unterwegs, wenn 0 … dauer)
  const wegZeit = (K, k, j, T) => T - (k * K.periode - K.phase + j * C.folge) + K.vor;
  const fortschritt = (K, k, j, T) => { const w = wegZeit(K, k, j, T); return w >= 0 && w <= K.dauer ? w : -1; };
  const spur = (K, n, j) => (n === 1 ? 1 : n === 2 ? j * 2 : j); // (einer allein fährt in der Mitte)
  // Punkt auf Spur sp zur Weg-Zeit w (in "aus": x, y, z, Schwung, quer, Richtung)
  const ort = (K, sp, w, aus) => {
    const b = K.bahnen[sp], a = Math.max(0, Math.min(K.N - 1.001, w / DT)), m = Math.floor(a), r = a - m, o = m * 6;
    aus.x = b[o] + (b[o + 6] - b[o]) * r; aus.y = b[o + 1] + (b[o + 7] - b[o + 1]) * r; aus.z = b[o + 2] + (b[o + 8] - b[o + 2]) * r;
    aus.h = b[o + 3]; aus.quer = b[o + 4] + (b[o + 10] - b[o + 4]) * r; aus.dir = b[o + 5];
    return aus;
  };
  const taktZahl = (K) => K.plaetze.length / SPUREN;
  const platz = (K, k, j) => K.plaetze[(((k % taktZahl(K)) + taktZahl(K)) % taktZahl(K)) * SPUREN + j];
  const fenster = (K, T, nachlauf) => [Math.floor((T + K.vor + K.phase - K.dauer - nachlauf - 2 * C.folge) / K.periode), Math.floor((T + K.vor + K.phase) / K.periode)];
  const pkt = { x: 0, y: 0, z: 0, h: 1, quer: 0, dir: 0 };

  // Je Bild: Sprites an ihre Plätze (T = Rennzeit). Grösse fest (Perspektive, kein Mitwachsen); weiter weg als
  // C.sichtweite wird nichts gezeichnet (dort ist die Figur kleiner als ca. 3 Pixel). kx/kz = Kamera
  function aktualisiere(T, kx = 0, kz = 0) {
    const S2 = C.sichtweite * C.sichtweite;
    for (const K of kreuzungen) {
      for (const p of K.plaetze) p.sichtbar = false;
      const [kA, kB] = fenster(K, T, V);
      for (let k = kA; k <= kB; k++) {
        const n = gruppe(K, k);
        for (let j = 0; j < n; j++) {
          const p = platz(K, k, j);
          if (p.takt !== k) { p.takt = k; p.getroffen = false; }
          let w = wegZeit(K, k, j, T), d = -1;
          if (p.getroffen) {
            // gestürzt: purzeln (Bilder), liegen, aufstehen, dann weiter auf dem Weg bis zum (verdeckten) Ende
            d = T - p.tTreffer;
            w = d < V ? p.wTreffer : p.wTreffer + d - V;
          }
          if (w < 0 || w > K.dauer) continue;
          ort(K, spur(K, n, j), w, pkt);
          const dx = pkt.x - kx, dz = pkt.z - kz;
          if (dx * dx + dz * dz > S2) continue;
          const sp0 = p.sprites[0], sp1 = p.sprites[1];
          if (d >= 0 && d < V) {
            const bild = d < F.purzeln ? Math.min(F.bilder - 1, Math.floor((d / F.purzeln) * F.bilder)) : F.bilder;
            sp0.material.rotation = d < F.purzeln ? -bild * (Math.PI / 2) : d < F.purzeln + F.liegen ? Math.PI / 2 * K.berg : 0;
            sp0.position.set(pkt.x, pkt.y - (d < F.purzeln ? 0.1 * bild : d < F.purzeln + F.liegen ? C.groesse * 0.35 : 0), pkt.z);
            sp0.visible = true; sp1.visible = false; p.sichtbar = true;
            continue;
          }
          const rechts = pkt.h > 0;
          sp0.material.rotation = 0;
          (rechts ? sp1 : sp0).position.set(pkt.x, pkt.y, pkt.z);
          sp0.visible = !rechts; sp1.visible = rechts; p.sichtbar = true;
        }
      }
      for (const p of K.plaetze) if (!p.sichtbar) { p.sprites[0].visible = false; p.sprites[1].visible = false; }
    }
  }

  // Je Physik-Schritt: trifft die Auto-Front (Strecke von linker zu rechter Ecke vorne) einen Skifahrer? Gibt die Anzahl
  // neuer Treffer zurück (jeder nur einmal). fx/fz = Fahrtrichtung, laenge/breite = Auto
  function pruefe(T, x, z, fx, fz, laenge, breite) {
    let neu = 0;
    const vx = x + fx * laenge / 2, vz = z + fz * laenge / 2, lx = fz, lz = -fx; // Mitte der Front, nach links
    for (const K of kreuzungen) {
      const [kA, kB] = fenster(K, T, 0);
      for (let k = kA; k <= kB; k++) {
        const n = gruppe(K, k);
        for (let j = 0; j < n; j++) {
          const w = fortschritt(K, k, j, T);
          if (w < 0) continue;
          const p = platz(K, k, j);
          if (p.takt !== k) { p.takt = k; p.getroffen = false; }
          if (p.getroffen) continue;
          ort(K, spur(K, n, j), w, pkt);
          const dx = pkt.x - vx, dz = pkt.z - vz;
          const quer = Math.max(-breite / 2, Math.min(breite / 2, dx * lx + dz * lz)); // nächster Punkt der Front
          const ex = dx - lx * quer, ez = dz - lz * quer;
          if (ex * ex + ez * ez > C.radius * C.radius) continue;
          p.getroffen = true; p.tTreffer = T; p.wTreffer = w; K.treffer++; neu++;
        }
      }
    }
    return neu;
  }
  function zuruecksetzen() { for (const K of kreuzungen) { K.treffer = 0; for (const p of K.plaetze) { p.takt = -1; p.getroffen = false; } } }
  // Tempoverlust je Treffer: wie ein mittlerer Wandtreffer (Einschlagwinkel querung.wandWinkel, js/wand.js)
  const verlust = wandStrafe(C.wandWinkel);
  aktualisiere(0, 1e9, 1e9);
  return {
    an: true, kreuzungen, aktualisiere, pruefe, zuruecksetzen, verlust, gruppe, fortschritt, wegZeit, ort, spur, liegen: V,
    // Für Tests (Testfahrer „wartet“): ist zur Zeit T ein Skifahrer höchstens breite Meter seitlich von quer (Meter neben der
    // Strassenmitte, + rechts) entfernt?
    inSpur(K, T, quer, breite) {
      const [kA, kB] = fenster(K, T, 0);
      for (let k = kA; k <= kB; k++) for (let j = 0, n = gruppe(K, k); j < n; j++) {
        const w = fortschritt(K, k, j, T); if (w < 0) continue;
        ort(K, spur(K, n, j), w, pkt);
        if (Math.abs(pkt.quer - quer) <= breite) return true;
      }
      return false;
    },
    // Für Tests: ist die Fahrbahn der Kreuzung zur Zeit T belegt (ein Skifahrer zwischen den Fahrbahnrändern)?
    belegt(K, T) {
      const [kA, kB] = fenster(K, T, 0);
      for (let k = kA; k <= kB; k++) for (let j = 0, n = gruppe(K, k); j < n; j++) { const w = fortschritt(K, k, j, T); if (w >= K.tRein && w <= K.tRaus) return true; }
      return false;
    },
  };
}
