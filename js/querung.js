// Querende Skifahrer an den Pistenkreuzungen (Meilenstein 11c, seit M12a.1 vom Auto ausgelöst; Streckendatei
// pistenkreuzungen[].querung). Ablauf je Kreuzung und Rennen genau einmal (Taste R macht nicht neu scharf, Neustart schon):
//   weg       noch niemand da (das Auto ist weiter als setzVor Meter weg, die Stelle ist nicht zu sehen)
//   wartet    die Gruppe steht hinter ihrem Versteck (Felsgruppe, Schneehaufen) nahe an der Strasse
//   laeuft    das Auto hat den Auslösepunkt passiert: dort wird EINMAL aus seinem Tempo die Ankunft berechnet (plan: zwei
//             Referenzpunkte der Testfahrer, dazwischen linear, ausserhalb begrenzt), jeder Skifahrer bekommt seine Startzeit
//             und fährt danach fest los. Kein Nachregeln: wer bremst, lässt sie durch, wer lenkt, weicht aus.
// Zwei Arten: 'luecke' (wenige, versetzt, mit einer fahrbaren Lücke) und 'schwarm' (viele, dicht: bremsen).
// Alles hängt nur an Auto, Rennzeit und festem seed (kein Zufall): zwei gleiche Läufe sind bit-gleich, Pause hält alles an.
// Trifft die Auto-Front einen Skifahrer (Kreis querung.radius), purzelt er, liegt, steht auf und fährt weiter; das Auto
// verliert Tempo wie bei einem mittleren Wandtreffer und bekommt querung.strafe Sekunden, je Skifahrer. Steht oder kriecht das
// Auto (unter kriechTempo), gibt es keinen Treffer: die Skifahrer bleiben vor dem Auto stehen und warten.
// Wege sind beim Laden vorberechnet; je Bild werden nur vorhandene Sprites verschoben (kein Garbage). Bilder:
// js/skifahrerbild.js. Werte: config.js querung.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { skifahrerSprite, waehleBild, waehleSteh, waehleSturz } from './skifahrerbild.js'; // M11c.1: echte Skifahrer (Atlas)
import { wandStrafe } from './wand.js';

const LISTE = ((STRECKE && STRECKE.pistenkreuzungen) || []).filter((k) => k.querung);
export const querungAn = LISTE.length > 0;

// fester "Würfel" (ganzzahliger Hash, kein Zufall): 0 … 1
function wert(k, seed) {
  let h = Math.imul((k | 0) ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(seed | 0, 0x165667b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
const klemme = (w, a, b) => Math.max(a, Math.min(b, w));

// Abstände der Skifahrer in Fahrtrichtung der Gruppe, gemessen in Metern bergwärts der Strassenmitte im Moment der geplanten
// Ankunft (+ = kommt erst noch, − = schon vorbei). Lücke: Mitte bei Q.luecke, davor Q.vorne Skifahrer, dahinter der Rest
export function staffel(Q, A) {
  const u = [];
  if (Q.art === 'luecke') {
    for (let j = 0; j < Q.vorne; j++) u.push(Q.luecke - A.breite / 2 - (Q.vorne - 1 - j) * A.abstand);
    for (let j = Q.vorne; j < Q.anzahl; j++) u.push(Q.luecke + A.breite / 2 + (j - Q.vorne) * A.abstand);
  } else for (let j = 0; j < Q.anzahl; j++) u.push((Q.versatz ?? A.versatz) + (j - (Q.anzahl - 1) / 2) * (Q.abstand ?? A.abstand) - (j ? 0 : Q.vorsprung ?? A.vorsprung));
  return u;
}

export function baueQuerungen(szene, strecke, netz, welt) {
  const C = CONFIG.querung;
  const leer = { an: false, kreuzungen: [], aktualisiere() {}, schritt() { return 0; }, zuruecksetzen() {} };
  if (!querungAn || !C) return leer;
  const B = CONFIG.strasse.bankett, DT = C.wegTakt;
  const F = C.fall, V = F.purzeln + F.liegen + F.aufstehen; // so lange (s) liegt ein Getroffener, bis er weiterfährt
  let figurNr = 0;
  const kreuzungen = LISTE.map((K, nr) => {
    const Q = K.querung, i = Math.round(K.s), art = C.arten[Q.art], seed = Q.seed ?? nr * 101 + 7;
    const px = strecke.px[i], pz = strecke.pz[i], tx = strecke.tx[i], tz = strecke.tz[i], halb = netz.halbBei(K.s);
    const berg = Q.bergseite; // +1 = Hang rechts, −1 = links
    const zuWelt = (a, q) => [px + tx * a - tz * q, pz + tz * a + tx * q];
    const lokal = (s, lat) => { const p = strecke.punktBei(s), x = p.x - p.tz * lat, z = p.z + p.tx * lat, dx = x - px, dz = z - pz; return [dx * tx + dz * tz, -dx * tz + dz * tx]; };
    const rand = halb + B + C.randAbstand; // ab hier (quer) eigene Anfahrt bzw. Auslauf
    const lang = Math.hypot(1, C.schraeg), Dx = C.schraeg / lang, Dq = -berg / lang; // Richtung auf der Strasse (längs, quer)
    const bis = lokal(Q.bis[0], Q.bis[1]);
    const u = staffel(Q, art), n = u.length;
    // Hermite-Kurve von P0 (Richtung T0) nach P1 (Richtung T1), m Punkte
    const kurve = (P0, T0, P1, T1, m, aus) => {
      const l = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
      for (let k = 1; k <= m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2;
        aus.push([h0 * P0[0] + h1 * T0[0] * l + h2 * P1[0] + h3 * T1[0] * l, h0 * P0[1] + h1 * T0[1] * l + h2 * P1[1] + h3 * T1[1] * l]);
      }
    };
    const richtung = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const plaetze = u.map((uj, j) => {
      // Spur auf der Strasse (längs versetzt) und Warteplatz im Versteck (Reihen, wer zuerst fährt, steht vorne)
      const a0 = art.spuren[j % art.spuren.length] + (wert(j, seed) - 0.5) * art.streu;
      const linie = (q) => a0 + C.schraeg * -berg * q;
      const reihe = Math.floor(j / C.reihe), platzInReihe = j % C.reihe;
      const S = [Q.versteck[0] + (platzInReihe - (C.reihe - 1) / 2) * C.platzAbstand[0] + (wert(j, seed + 1) - 0.5) * 0.5,
        berg * (Q.versteck[1] + reihe * C.platzAbstand[1] + (wert(j, seed + 2) - 0.5) * 0.4)];
      const E1 = [linie(berg * rand), berg * rand], E2 = [linie(-berg * rand), -berg * rand];
      const E = [bis[0] + ((j % 3) - 1) * C.endVersatz, bis[1]];
      const pkt = [S];
      kurve(S, richtung(S, E1), E1, [Dx, Dq], 40, pkt);
      for (let k = 1; k <= 30; k++) pkt.push([E1[0] + (E2[0] - E1[0]) * k / 30, E1[1] + (E2[1] - E1[1]) * k / 30]);
      const n0 = pkt.length;
      kurve(E2, [Dx, Dq], E, Q.bisSeitlich ? [Math.sign(E[0] - E2[0]) || 1, 0] : richtung(E2, E), 160, pkt);
      // Tempo je Punkt: Anfahrt, Strasse (ruhiger), Auslauf; anfahren und bremsen mit C.beschl
      const m = pkt.length, ds = new Float64Array(m), v = new Float64Array(m), t = new Float64Array(m);
      for (let k = 1; k < m; k++) ds[k] = Math.hypot(pkt[k][0] - pkt[k - 1][0], pkt[k][1] - pkt[k - 1][1]);
      for (let k = 0; k < m; k++) v[k] = k >= n0 ? C.tempo : Math.abs(pkt[k][1]) <= halb + B ? art.tempo * lang : Math.max(C.anfahrt, art.tempo * lang);
      v[0] = C.startTempo;
      for (let k = 1; k < m; k++) v[k] = Math.min(v[k], Math.sqrt(v[k - 1] ** 2 + 2 * C.beschl * ds[k]));
      for (let k = m - 2; k > 0; k--) v[k] = Math.min(v[k], Math.sqrt(v[k + 1] ** 2 + 2 * C.beschl * ds[k + 1]));
      let auslauf = 0, tMitte = 0;
      for (let k = 1; k < m; k++) {
        t[k] = t[k - 1] + 2 * ds[k] / (v[k] + v[k - 1]);
        if (k >= n0) auslauf += ds[k];
        if (berg * pkt[k - 1][1] > 0 && berg * pkt[k][1] <= 0) tMitte = t[k - 1] + (t[k] - t[k - 1]) * pkt[k - 1][1] / (pkt[k - 1][1] - pkt[k][1]);
      }
      const dauer = t[m - 1], N = Math.ceil(dauer / DT) + 2;
      // Weg in gleichen Zeitschritten (DT): x, y, z, Schwung (−1 … +1), quer (Meter neben der Mitte), Richtung (Bogenmass)
      const w = new Float32Array(N * 6);
      let k = 0, bogen = 0, lx = 0, lz = 0;
      for (let o = 0; o < N; o++) {
        const tt = Math.min(o * DT, dauer);
        while (k < m - 2 && t[k + 1] < tt) k++;
        const P0 = pkt[k], P1 = pkt[k + 1], r = klemme((tt - t[k]) / (t[k + 1] - t[k] || 1), 0, 1);
        let a = P0[0] + (P1[0] - P0[0]) * r, q = P0[1] + (P1[1] - P0[1]) * r;
        // Schwünge nur im Auslauf am Hang, am Ende auslaufend (dort ist die Figur verdeckt)
        const [ra, rq] = richtung(P0, P1);
        const amHang = -berg * q > 0 ? klemme((Math.abs(q) - halb - B) / 8, 0, 1) * klemme((dauer - tt) * C.tempo / C.endRampe, 0, 1) : 0;
        const phase = 2 * Math.PI * bogen / C.welle + j * 1.3, sw = Math.sin(phase) * amHang;
        a += -rq * sw * C.schwung; q += ra * sw * C.schwung;
        bogen += (v[k] + (v[k + 1] - v[k]) * r) * DT;
        const [x, z] = zuWelt(a, q);
        w[o * 6] = x; w[o * 6 + 1] = welt.bodenBei(x, z).h; w[o * 6 + 2] = z; // (nur beim Laden; y = Boden)
        w[o * 6 + 3] = amHang > 0.05 ? Math.cos(phase) : 0; w[o * 6 + 4] = q;
        w[o * 6 + 5] = o ? Math.atan2(x - lx, z - lz) : 0;
        if (o && x === lx && z === lz) w[o * 6 + 5] = w[o * 6 - 1];
        lx = x; lz = z;
      }
      w[5] = w[11];
      const sp = skifahrerSprite(figurNr++); // (Farben fest je Nummer)
      sp.visible = false; szene.add(sp);
      // versatz: so viel (s) nach der geplanten Ankunft ist er auf der Strassenmitte (u, dazu der Längsversatz seiner Spur:
      // so ist die Lücke gerade, wenn das Auto mit durchTempo über die Kreuzung fährt)
      const versatz = uj / art.tempo + (a0 - CONFIG.kollision.autoLaenge / 2) / Q.plan.durchTempo - tMitte;
      return { sprites: [sp], j, u: uj, a0, bahn: w, N, dauer, tMitte, auslauf, versatz, start: Infinity, w: 0, getroffen: false, tTreffer: -1e9, frei: false, wartetAuto: false, steht: false, still: true, sichtbar: false };
    });
    const wo = zuWelt(0, 0);
    return { nr, s: K.s, art: Q.art, anzahl: n, seed, berg, halb, x: wo[0], z: wo[1], tx, tz, vor: Q.plan.vor, plan: Q.plan, setzVor: Q.setzVor ?? C.setzVor, luecke: Q.art === 'luecke' ? { mitte: Q.luecke, breite: art.breite } : null,
      tempo: art.tempo, plaetze, zustand: 'weg', ausgeloest: 0, tAusgeloest: 0, vAusgeloest: 0, ankunft: 0, treffer: 0 };
  });

  // Geplante Fahrzeit (s) vom Auslösepunkt bis zur Kreuzung für das Tempo v (m/s) am Auslösepunkt: Gerade durch die zwei
  // Referenzpunkte der Testfahrer, begrenzt auf ihren Bereich (Trödeln oder kurzes Bremsen davor bringt nichts)
  function planZeit(K, v) {
    const [v0, t0] = K.plan.langsam, [v1, t1] = K.plan.schnell;
    const r = klemme((v * 3.6 - v0) / (v1 - v0), 0, 1);
    return t0 + (t1 - t0) * r;
  }
  function ausloesen(K, T, v) {
    K.zustand = 'laeuft'; K.ausgeloest++; K.tAusgeloest = T; K.vAusgeloest = v;
    K.ankunft = T + planZeit(K, v);
    for (const p of K.plaetze) p.start = Math.max(T, K.ankunft + p.versatz);
  }

  // Punkt auf dem Weg von p zur Weg-Zeit w (in "aus": x, y, z, Schwung, quer, Richtung)
  function ort(p, w, aus) {
    const b = p.bahn, a = klemme(w / DT, 0, p.N - 1.001), m = Math.floor(a), r = a - m, o = m * 6;
    aus.x = b[o] + (b[o + 6] - b[o]) * r; aus.y = b[o + 1] + (b[o + 7] - b[o + 1]) * r; aus.z = b[o + 2] + (b[o + 8] - b[o + 2]) * r;
    aus.h = b[o + 3]; aus.quer = b[o + 4] + (b[o + 10] - b[o + 4]) * r; aus.dir = b[o + 5];
    return aus;
  }
  const pkt = { x: 0, y: 0, z: 0, h: 1, quer: 0, dir: 0 };
  let tVor = null;

  // Je Physik-Schritt (nur im Rennen): Gruppen setzen und auslösen, Skifahrer weiterfahren, Treffer prüfen. T = Rennzeit ohne
  // Strafzeit, s/abstand = Stelle des Autos auf der Strecke, v = Tempo, fx/fz = Fahrtrichtung. Gibt die Anzahl neuer Treffer
  // zurück (jeder Skifahrer nur einmal). fliegt: in der Luft kein Treffer
  function schritt(T, s, abstand, v, x, z, fx, fz, laenge, breite, fliegt) {
    const dT = tVor == null ? 0 : klemme(T - tVor, 0, 0.1);
    tVor = T;
    let neu = 0;
    const lx = fz, lz = -fx; // nach links
    const langsam = v < C.kriechTempo / 3.6, hl = laenge / 2 + C.radius + C.halteLuft, hb = breite / 2 + C.radius + C.halteLuft;
    for (const K of kreuzungen) {
      if (K.zustand === 'fertig') continue;
      if (K.zustand === 'weg') { if (abstand < 30 && s > K.s - K.setzVor && s < K.s) K.zustand = 'wartet'; else continue; }
      if (K.zustand === 'wartet' && abstand < 30 && s >= K.s - K.vor && s < K.s) ausloesen(K, T, v);
      const nah = (x - K.x) ** 2 + (z - K.z) ** 2 < C.nah * C.nah; // (Auto in der Nähe: nur dann Treffer und Ausweichen)
      let fertig = K.zustand === 'laeuft';
      for (const p of K.plaetze) {
        if (p.w >= p.dauer) continue;
        fertig = false;
        const faehrt = T >= p.start && T - p.tTreffer >= V;
        const w = faehrt ? Math.min(p.dauer, p.w + Math.min(dT, T - p.start)) : p.w;
        p.steht = false;
        if (!nah) p.wartetAuto = false;
        else {
          if (p.wartetAuto) { // steht wegen des Autos: erst weiter, wenn es weg ist (und bis dahin kein Treffer)
            ort(p, p.w, pkt);
            if ((pkt.x - x) ** 2 + (pkt.z - z) ** 2 < C.weiterAb * C.weiterAb) { p.steht = true; continue; }
            p.wartetAuto = false;
          }
          ort(p, w, pkt);
          const dx = pkt.x - x, dz = pkt.z - z, vorne = dx * fx + dz * fz, links = dx * lx + dz * lz;
          const drin = Math.abs(vorne) < hl && Math.abs(links) < hb;
          if (langsam) {
            if (drin && !p.frei) {
              // Auto steht oder kriecht: wer von aussen käme, bleibt daneben stehen; wer schon dran ist, fährt unbehelligt weiter
              ort(p, p.w, pkt);
              const ax = pkt.x - x, az = pkt.z - z;
              if (faehrt && (Math.abs(ax * fx + az * fz) >= hl || Math.abs(ax * lx + az * lz) >= hb)) { p.wartetAuto = p.steht = true; continue; }
              p.frei = true;
            }
          } else if (!drin) p.frei = false;
          else if (!p.frei && !p.getroffen && !fliegt) {
            const vor = vorne - laenge / 2, quer = links - klemme(links, -breite / 2, breite / 2); // nächster Punkt der Front
            if (vor * vor + quer * quer <= C.radius * C.radius) { p.getroffen = true; p.tTreffer = T; K.treffer++; neu++; }
          }
        }
        p.w = w;
      }
      if (fertig) K.zustand = 'fertig';
    }
    return neu;
  }

  // Je Bild: Sprites an ihre Plätze (T = Rennzeit). Grösse fest (Perspektive, kein Mitwachsen). kx/kz = Kamera, pf = Bildhöhe/2 /
  // tan(Sichtfeld/2) (für die Grössenstufe der Bilder)
  function aktualisiere(T, kx = 0, kz = 0, pf = 150) {
    const S2 = C.sichtweite * C.sichtweite;
    for (const K of kreuzungen) {
      const da = K.zustand === 'wartet' || K.zustand === 'laeuft';
      for (const p of K.plaetze) {
        const sp = p.sprites[0];
        sp.visible = false; p.sichtbar = false;
        if (!da || p.w >= p.dauer) continue;
        ort(p, p.w, pkt);
        const dx = pkt.x - kx, dz = pkt.z - kz, e2 = dx * dx + dz * dz;
        if (e2 > S2) continue;
        const e = Math.sqrt(e2) || 1, d = T - p.tTreffer;
        p.still = p.w <= 0 || p.steht; // (steht: kein Fahrgeräusch)
        if (d >= 0 && d < V) waehleSturz(sp, d, pkt.dir, dx / e, dz / e, pf, e, F);
        else if (p.still) waehleSteh(sp, pkt.dir, dx / e, dz / e, pf, e, T * C.stehTakt + p.j * 0.7);
        else waehleBild(sp, pkt.dir, pkt.h, dx / e, dz / e, pf, e);
        sp.position.set(pkt.x, pkt.y, pkt.z);
        sp.visible = true; p.sichtbar = true;
      }
    }
  }

  function zuruecksetzen() {
    tVor = null;
    for (const K of kreuzungen) {
      K.treffer = 0; K.zustand = 'weg'; K.ausgeloest = 0;
      for (const p of K.plaetze) { p.start = Infinity; p.w = 0; p.getroffen = false; p.tTreffer = -1e9; p.frei = false; p.wartetAuto = false; p.steht = false; p.still = true; }
    }
  }
  // Tempoverlust je Treffer: wie ein mittlerer Wandtreffer (Einschlagwinkel querung.wandWinkel, js/wand.js)
  const verlust = wandStrafe(C.wandWinkel);
  aktualisiere(0, 1e9, 1e9);
  return { an: true, kreuzungen, aktualisiere, schritt, zuruecksetzen, verlust, ort, planZeit, ausloesen, liegen: V };
}
