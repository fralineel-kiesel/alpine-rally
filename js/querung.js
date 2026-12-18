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
  const B = CONFIG.strasse.bankett, M = C.wegPunkte, SPUREN = 3;
  const kreuzungen = LISTE.map((K, nr) => {
    const Q = K.querung, i = Math.round(K.s);
    const px = strecke.px[i], pz = strecke.pz[i], tx = strecke.tx[i], tz = strecke.tz[i], halb = netz.halbBei(K.s);
    const berg = Q.bergseite; // +1 = Hang rechts, −1 = links
    const q0 = berg * (halb + B + C.start), q1 = -berg * (halb + B + C.ende); // oben (Hang) … unten
    const L = Math.abs(q1 - q0);
    // drei Spuren nebeneinander (längs versetzt), je Spur M Punkte: x, y, z, Haltung (+1 Schwung rechts)
    const wege = [];
    for (let j = 0; j < SPUREN; j++) {
      const w = new Float32Array(M * 4), a0 = (j - 1) * C.spurAbstand;
      for (let m = 0; m < M; m++) {
        const u = m / (M - 1), quer = q0 + (q1 - q0) * u;
        // schräg über die Strasse (diag Meter längs auf dem ganzen Weg), Schwünge nur am Hang, nicht auf der Strasse
        const amHang = Math.min(1, Math.max(0, (Math.abs(quer) - halb - B) / 8));
        const phase = 2 * Math.PI * C.boegen * u + j;
        const laengs = a0 + C.diag * (u - 0.5) + Math.sin(phase) * C.schwung * amHang;
        const x = px + tx * laengs - tz * quer, z = pz + tz * laengs + tx * quer;
        const b = welt.bodenBei(x, z); // (nur beim Laden)
        w[m * 4] = x; w[m * 4 + 1] = b.h + C.groesse * 0.5; w[m * 4 + 2] = z; w[m * 4 + 3] = Math.cos(phase) >= 0 ? 1 : -1;
      }
      wege.push(w);
    }
    // Wann ist die Fahrbahn (± halb) belegt? Anteil des Wegs (u von … bis), für Tests und Ansage
    const uRein = (Math.abs(q0) - halb) / L, uRaus = (Math.abs(q0) + halb) / L;
    const dauerWeg = L / C.tempo;
    // Sprite-Plätze: höchstens zwei Gruppen gleichzeitig unterwegs (Weg länger als die Periode) à 3 Skifahrer
    const plaetze = [];
    const anzahlPlaetze = SPUREN * (Math.ceil((dauerWeg + 2 * C.folge) / Q.periode) + 1);
    for (let p = 0; p < anzahlPlaetze; p++) {
      const jacken = C.jacken;
      const sprites = [false, true].map((rechts) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fahrerTextur(jacken[(p + nr * 2) % jacken.length], rechts), fog: true, transparent: false, alphaTest: 0.5 }));
        sp.scale.set(C.groesse * 0.67, C.groesse, 1);
        sp.visible = false;
        szene.add(sp); return sp;
      });
      plaetze.push({ sprites, takt: -1, j: 0, getroffen: false, tTreffer: 0, uTreffer: 0, x: 0, y: 0, z: 0, sichtbar: false });
    }
    return { nr, s: K.s, periode: Q.periode, phase: Q.phase, seed: Q.seed ?? nr * 101 + 7, berg, q0, q1, wege, uRein, uRaus, dauerWeg, plaetze, L, halb, treffer: 0 };
  });

  // Gruppe im Takt k: Anzahl 1 … 3 (fest aus k und seed), Skifahrer j startet oben bei k·periode − phase + j·folge
  const gruppe = (K, k) => 1 + Math.floor(wert(k, K.seed) * 3);
  // Wo ist Skifahrer (Takt k, Nummer j) zur Zeit T? Ergebnis u (0 oben … 1 unten) oder −1 (nicht unterwegs)
  const fortschritt = (K, k, j, T) => {
    const t0 = k * K.periode - K.phase + j * C.folge;
    const u = (T - t0) / K.dauerWeg;
    return u >= 0 && u <= 1 ? u : -1;
  };
  const spur = (K, n, j) => (n === 1 ? 1 : n === 2 ? j * 2 : j); // (einer allein fährt in der Mitte)
  // Punkt auf Spur sp bei u (in "aus" schreiben: x, y, z, Haltung)
  const ort = (K, sp, u, aus) => {
    const w = K.wege[sp], a = u * (M - 1), m = Math.min(M - 2, Math.floor(a)), r = a - m;
    aus.x = w[m * 4] + (w[m * 4 + 4] - w[m * 4]) * r; aus.y = w[m * 4 + 1] + (w[m * 4 + 5] - w[m * 4 + 1]) * r;
    aus.z = w[m * 4 + 2] + (w[m * 4 + 6] - w[m * 4 + 2]) * r; aus.h = w[m * 4 + 3];
    return aus;
  };
  // Plätze dem Takt zuordnen: Platz p gehört zu Takt k mit k mod Taktzahl = p div 3 (fest, ohne Suchen)
  const taktZahl = (K) => K.plaetze.length / SPUREN;
  const platz = (K, k, j) => K.plaetze[(((k % taktZahl(K)) + taktZahl(K)) % taktZahl(K)) * SPUREN + j];
  const pkt = { x: 0, y: 0, z: 0, h: 1 };

  // Mindestgrösse auf dem Bildschirm: weiter weg als sichtAb Meter wächst die Figur mit der Entfernung (Retro-Trick, nur
  // Optik; die Trefferzone bleibt), damit man sie aus ca. 100 m sieht. kx/kz = Kamera
  let kx = 0, kz = 0;
  const setze = (sp, x, y, z) => {
    const d = Math.hypot(x - kx, z - kz), f = d > C.sichtAb ? d / C.sichtAb : 1;
    sp.scale.set(C.groesse * 0.67 * f, C.groesse * f, 1);
    sp.position.set(x, y + C.groesse * 0.5 * (f - 1), z);
  };
  // Je Bild: Sprites an ihre Plätze (T = Rennzeit). Gestürzte: purzeln (Bilder), liegen, rutschen hinunter
  function aktualisiere(T, kameraX = 0, kameraZ = 0) {
    kx = kameraX; kz = kameraZ;
    for (const K of kreuzungen) {
      for (const p of K.plaetze) p.sichtbar = false;
      const kA = Math.floor((T + K.phase - K.dauerWeg - 2 * C.folge) / K.periode), kB = Math.floor((T + K.phase) / K.periode);
      for (let k = kA; k <= kB; k++) {
        const n = gruppe(K, k);
        for (let j = 0; j < n; j++) {
          const p = platz(K, k, j);
          if (p.takt !== k) { p.takt = k; p.getroffen = false; }
          let u = fortschritt(K, k, j, T);
          if (p.getroffen) {
            // gestürzt: Fall-Bilder (purzeln), liegen, dann den Hang hinunter rutschen (schneller als fahren)
            const d = T - p.tTreffer, F = C.fall;
            const rutsch = Math.max(0, d - F.purzeln - F.liegen);
            u = p.uTreffer + rutsch * F.rutschen / K.L;
            if (u > 1 || d > F.weg) continue;
            ort(K, spur(K, n, j), u, pkt);
            const bild = d < F.purzeln ? Math.min(F.bilder - 1, Math.floor((d / F.purzeln) * F.bilder)) : F.bilder;
            const sp = p.sprites[0];
            sp.material.rotation = d < F.purzeln ? -bild * (Math.PI / 2) : Math.PI / 2 * K.berg;
            setze(sp, pkt.x, pkt.y - (d < F.purzeln ? 0.2 * bild : C.groesse * 0.35), pkt.z);
            sp.visible = true; p.sprites[1].visible = false; p.sichtbar = true;
            continue;
          }
          if (u < 0) continue;
          ort(K, spur(K, n, j), u, pkt);
          const rechts = pkt.h > 0;
          p.sprites[0].material.rotation = 0;
          setze(p.sprites[rechts ? 1 : 0], pkt.x, pkt.y, pkt.z);
          p.sprites[0].visible = !rechts; p.sprites[1].visible = rechts; p.sichtbar = true;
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
      const kA = Math.floor((T + K.phase - K.dauerWeg - 2 * C.folge) / K.periode), kB = Math.floor((T + K.phase) / K.periode);
      for (let k = kA; k <= kB; k++) {
        const n = gruppe(K, k);
        for (let j = 0; j < n; j++) {
          const u = fortschritt(K, k, j, T);
          if (u < 0) continue;
          const p = platz(K, k, j);
          if (p.takt !== k) { p.takt = k; p.getroffen = false; }
          if (p.getroffen) continue;
          ort(K, spur(K, n, j), u, pkt);
          const dx = pkt.x - vx, dz = pkt.z - vz;
          const quer = Math.max(-breite / 2, Math.min(breite / 2, dx * lx + dz * lz)); // nächster Punkt der Front
          const ex = dx - lx * quer, ez = dz - lz * quer;
          if (ex * ex + ez * ez > C.radius * C.radius) continue;
          p.getroffen = true; p.tTreffer = T; p.uTreffer = u; K.treffer++; neu++;
        }
      }
    }
    return neu;
  }
  function zuruecksetzen() { for (const K of kreuzungen) { K.treffer = 0; for (const p of K.plaetze) { p.takt = -1; p.getroffen = false; } } }
  // Tempoverlust je Treffer: wie ein mittlerer Wandtreffer (Einschlagwinkel querung.wandWinkel, js/wand.js)
  const verlust = wandStrafe(C.wandWinkel);
  aktualisiere(0);
  return {
    an: true, kreuzungen, aktualisiere, pruefe, zuruecksetzen, verlust, gruppe, fortschritt,
    // Für Tests (Testfahrer „wartet“): ist zur Zeit T ein Skifahrer höchstens breite Meter seitlich von quer (Meter neben der
    // Strassenmitte, + rechts) entfernt? (Querposition eines Skifahrers wächst gleichmässig mit dem Weg)
    inSpur(K, T, quer, breite) {
      const kA = Math.floor((T + K.phase - K.dauerWeg - 2 * C.folge) / K.periode), kB = Math.floor((T + K.phase) / K.periode);
      for (let k = kA; k <= kB; k++) for (let j = 0, n = gruppe(K, k); j < n; j++) {
        const u = fortschritt(K, k, j, T); if (u < 0) continue;
        const qs = K.q0 + (K.q1 - K.q0) * u;
        if (Math.abs(qs - quer) <= breite) return true;
      }
      return false;
    },
    // Für Tests: ist die Fahrbahn der Kreuzung zur Zeit T belegt (ein Skifahrer zwischen den Fahrbahnrändern)?
    belegt(K, T) {
      const kA = Math.floor((T + K.phase - K.dauerWeg - 2 * C.folge) / K.periode), kB = Math.floor((T + K.phase) / K.periode);
      for (let k = kA; k <= kB; k++) for (let j = 0, n = gruppe(K, k); j < n; j++) { const u = fortschritt(K, k, j, T); if (u >= K.uRein && u <= K.uRaus) return true; }
      return false;
    },
  };
}
