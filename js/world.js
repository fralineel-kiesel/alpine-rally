// Die Welt: Gelände, Strasse, Felswand, Hintergrundberge, Himmel.
// Alles richtet sich nach der Strecke (Mittelpunkt, Ausdehnung, Höhen),
// damit die Welt mitwächst, wenn die Strecke länger wird.

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { wasserFlaechen, wasserSchnitt, imWasser, uferAnstieg, flussAbstand, nahSee } from './wasser.js';
import { tunnelAn, baueTunnel } from './tunnel.js'; // M16b: Felstunnel (Streckendatei tunnel)
import { schluchtAn, baueSchlucht } from './schlucht.js'; // M16b: Schlucht mit Brücke (Streckendatei schluchten)
import { absturzAn, baueAbsturzKanten } from './absturz.js'; // M11c: Absturzkanten (Streckendatei absturzkanten)
import { planeEisseen } from './eissee.js';
import { breiteAn } from './breite.js'; // M11b: Breite je Abschnitt
import { nasseArt } from './scheinwerfer.js'; // M13c: welcher Boden wie nass wird
import { zufall, fbm, glatt, mische, begrenze } from './util.js';
import {
  koernungTextur, asphaltTextur, ASPHALT_LAENGE, bankettTextur, BANKETT_LAENGE, mittellinienTextur, zielTextur,
  schotterTextur, SCHOTTER_LAENGE, SCHOTTER_U, fransenTextur, FRANSEN_LAENGE,
  wiesenwegTextur, WIESENWEG_LAENGE, WIESENWEG_U, wiesenwegRandTextur, schneeTextur, eisTextur, pisteTextur,
} from './pixel.js';

// Beläge der Nebenwege (seit M3b mehrere): Textur, Länge einer Texturkachel (Meter), Anteil der Wegbreite im Bild
const NEBEN_BELAEGE = {
  schotter: { textur: schotterTextur, laenge: SCHOTTER_LAENGE, u: SCHOTTER_U },
  wiesenweg: { textur: wiesenwegTextur, laenge: WIESENWEG_LAENGE, u: WIESENWEG_U },
  schnee: { textur: (f) => (f.pisteWeg ? pisteTextur(f) : schneeTextur(f)), laenge: SCHOTTER_LAENGE, u: SCHOTTER_U }, // M11a (Aufbau wie Schotter); M11b.1: präparierte Piste, wenn die Strecke pisteWeg hat
  eis: { textur: eisTextur, laenge: SCHOTTER_LAENGE, u: SCHOTTER_U },       // M11a
};

// Zusätzliche Landschaftsformen von Hand (grosse Hügel und Senken): Streckendatei, umgebung.landschaft.
// Berge hinter den Felswänden und Täler unter den Abhängen entstehen automatisch.
export const LANDSCHAFT = STRECKE.umgebung.landschaft;

export function baueWelt(szene, strecke, netz) {
  const welt = { netz };
  const g = CONFIG.gelaende;
  const f = CONFIG.farben;
  const koernung = koernungTextur();
  const { px, py, pz, tx, tz } = strecke;

  // Mittelpunkt und Ausdehnung der Strecke
  const box = strecke.box;
  const mitte = { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 };
  const ausdehnung = Math.hypot(box.maxX - box.minX, box.maxZ - box.minZ) / 2; // halbe Diagonale
  welt.mitte = mitte;
  welt.ausdehnung = ausdehnung;
  // M10b: Seen und Flüsse (Streckendatei, Block "wasser"; fehlt er, ist plan.an false und nichts ändert sich)
  const WASSER = wasserFlaechen(STRECKE.wasser, strecke, netz);
  welt.wasser = WASSER;
  // M11a.1: Eisseen auf der Strasse (nur Gletscher): Gelände flach, Boden Eis, nichts darauf
  const EIS = planeEisseen(strecke);
  welt.eisseen = EIS;
  const qe = {};

  // Geländefläche: Streckenbox plus Rand, in Kacheln aufgeteilt
  const T = g.kachel;
  const X0 = Math.floor((box.minX - g.aussenRand) / T) * T, Z0 = Math.floor((box.minZ - g.aussenRand) / T) * T;
  const KX = Math.ceil((box.maxX + g.aussenRand - X0) / T), KZ = Math.ceil((box.maxZ + g.aussenRand - Z0) / T);

  // ---------------------------------------------------------------
  // Grobe Felder (alle 32 m): Abstand zur Strecke und Grundhöhe
  // (weich gemittelte Strassenhöhe, damit das Land zur Strasse passt)
  // ---------------------------------------------------------------
  const G = 32;
  const GX = Math.ceil((KX * T) / G) + 1, GZ = Math.ceil((KZ * T) / G) + 1;
  const feldAbstand = new Float32Array(GX * GZ), feldGrund = new Float32Array(GX * GZ);
  const feldIndex = new Int32Array(GX * GZ); // nächster Streckenpunkt (grob, für den Waldanteil in der Ferne)
  {
    const probe = [];
    for (let i = 0; i < strecke.anzahl; i += 8) probe.push(i);
    const s2 = g.grundWeite * g.grundWeite;
    let mittelH = 0;
    for (const i of probe) mittelH += py[i];
    mittelH /= probe.length;
    for (let j = 0; j < GZ; j++) {
      for (let k = 0; k < GX; k++) {
        const x = X0 + k * G, z = Z0 + j * G;
        let minD2 = Infinity, sw = 1e-4, sh = 1e-4 * mittelH, bestI = 0;
        for (const i of probe) {
          const dx = x - px[i], dz = z - pz[i];
          const d2 = dx * dx + dz * dz;
          if (d2 < minD2) { minD2 = d2; bestI = i; }
          const w = Math.exp(-d2 / s2);
          sw += w; sh += w * py[i];
        }
        feldAbstand[j * GX + k] = Math.sqrt(minD2);
        feldGrund[j * GX + k] = sh / sw;
        feldIndex[j * GX + k] = bestI;
      }
    }
  }
  function feld(arr, x, z) {
    const fx = begrenze((x - X0) / G, 0, GX - 1.001), fz = begrenze((z - Z0) / G, 0, GZ - 1.001);
    const k = Math.floor(fx), j = Math.floor(fz), ax = fx - k, az = fz - j;
    const a = arr[j * GX + k], b = arr[j * GX + k + 1], c = arr[(j + 1) * GX + k], d = arr[(j + 1) * GX + k + 1];
    return (a + (b - a) * ax) * (1 - az) + (c + (d - c) * ax) * az;
  }
  const fern = CONFIG.fernwald;
  // Grober Abstand zur Strecke (aus dem 32-m-Raster, auf wenige Meter genau)
  welt.streckeAbstand = (x, z) => feld(feldAbstand, x, z);
  // Nächster Streckenpunkt (Index), grob – reicht für den Waldanteil weit weg von der Strasse
  const naechsterIndex = (x, z) => {
    const k = begrenze(Math.round((x - X0) / G), 0, GX - 1), j = begrenze(Math.round((z - Z0) / G), 0, GZ - 1);
    return feldIndex[j * GX + k];
  };

  // Wie stark steht hier Wald? 0 = Wiese, 1 = dichter Tannenwald (Meilenstein 2b).
  // Dieselbe Rechnung wie bei den Tannen-Sprites (sprites.js, "verteile"): Waldstücke aus
  // Rauschen, dazu geschlossener Wald je nach Abschnitt (waldAnteil), mal Baumdichte.
  // Nur weich statt hart (für die Geländefarbe und die Fernbäume).
  // k = nächster Streckenpunkt (wenn bekannt, sonst grob aus dem Raster).
  // d = Abstand zur Strasse (nur für die Ferne): Die Talflanken sind bewaldeter als der Talboden an
  // der Strasse, darum steigt die Baumdichte weit weg auf "normal" (fernwald.dichteAb).
  welt.waldBei = function (x, z, k = naechsterIndex(x, z), d = 0) {
    const sd = CONFIG.sprites.seed;
    const stueck = glatt(0.5, 0.56, fbm(x / 140, z / 140, sd));
    const zu = glatt(-0.03, 0.03, fbm(x / 70, z / 70, sd + 9) - (1 - strecke.waldAnteil[k] * 0.75));
    const dichte = mische(Math.min(1, strecke.baumFaktor[k]), 1, glatt(fern.dichteAb[0], fern.dichteAb[1], d));
    return Math.max(stueck, zu) * dichte;
  };

  // Berge hinter den Felswänden und Täler unter den Abhängen (automatisch)
  const wandBerge = [];
  for (let i = 0; i < strecke.anzahl; i += 30) {
    const ws = strecke.wandSeite[i];
    if (!ws) continue;
    const rx = -tz[i], rz = tx[i], st = strecke.wandStaerke[i];
    wandBerge.push({ x: px[i] + rx * ws * 85, z: pz[i] + rz * ws * 85, r: 75, h: g.wandBerg * st, y: py[i] });
    wandBerge.push({ x: px[i] - rx * ws * 95, z: pz[i] - rz * ws * 95, r: 85, h: -g.talTiefe * st, y: py[i] });
  }

  // ---------------------------------------------------------------
  // Natürliche Landschaft (ohne Strasse)
  // ---------------------------------------------------------------
  function basisHoehe(x, z) {
    let h = feld(feldGrund, x, z);
    let berg = 0, tal = 0;
    for (const b of wandBerge) {
      const dx = x - b.x, dz = z - b.z, d2 = dx * dx + dz * dz;
      if (d2 > 9 * b.r * b.r) continue;
      const w = b.h * Math.exp(-d2 / (b.r * b.r));
      if (w > berg) berg = w;
      if (w < tal) tal = w;
    }
    h += berg + tal;
    for (const b of LANDSCHAFT) {
      const dx = x - b.x, dz = z - b.z;
      h += b.hoehe * Math.exp(-(dx * dx + dz * dz) / (b.radius * b.radius));
    }
    h += (fbm(x / 260, z / 260, g.seed) - 0.5) * 34;
    // weit weg von der Strecke steigt das Land an (liegt im Dunst)
    h += glatt(g.randAnstiegAb, g.randAnstiegBis, feld(feldAbstand, x, z)) * g.randHoehe;
    return h;
  }

  // Wie das Gelände neben einem Streckenpunkt aussieht (relativ zur Strasse).
  // lat = seitlicher Abstand (+ = rechts)
  const fw = CONFIG.felswand;
  function profil(i, lat, basis) {
    const a = Math.abs(lat);
    let p = Math.max(0, a - g.flachBis) * 0.1; // leicht ansteigende Böschung
    const ws = i < strecke.anzahl ? strecke.wandSeite[i] : 0; // Stummel: keine Felswand
    if (ws) {
      const st = strecke.wandStaerke[i];
      let spezial;
      if (Math.sign(lat) === ws) {
        // hinter der Felswand: steiler Berghang
        spezial = Math.min(48, Math.max(0, a - fw.abstand) * 1.25);
      } else {
        // Abhang ins Tal
        spezial = Math.max(basis - py[i] - 4, -Math.max(0, a - fw.abhangStart) * 1.5);
      }
      p = mische(p, spezial, st);
    }
    return p;
  }

  // Stützpunkte der Strecke (alle 3 m) in einem Raster, für die Glättung.
  // Seit M3a zählen auch die Stummel an den Nebenwegen mit (Index ab strecke.anzahl,
  // Daten in sp*: Lage, Höhe, Richtung; Stummel haben keine Felswand).
  const SIGMA = 30, RW = SIGMA * 3, R2 = RW * RW, SZ = 30;
  const SX = Math.ceil((KX * T) / SZ) + 1, SZN = Math.ceil((KZ * T) / SZ) + 1;
  const stuetzZellen = Array.from({ length: SX * SZN }, () => []);
  const spX = Array.from(px), spY = Array.from(py), spZ = Array.from(pz), spTX = Array.from(tx), spTZ = Array.from(tz);
  const stuetzen = [];
  for (let i = 0; i < strecke.anzahl; i += 3) stuetzen.push(i);
  for (const ast of netz ? netz.aeste : []) {
    for (let u = 3; u < ast.anzahl; u += 3) {
      stuetzen.push(spX.length);
      spX.push(ast.px[u]); spY.push(ast.py[u]); spZ.push(ast.pz[u]); spTX.push(ast.tx[u]); spTZ.push(ast.tz[u]);
    }
  }
  for (const i of stuetzen) {
    const cx = Math.floor((spX[i] - X0) / SZ), cz = Math.floor((spZ[i] - Z0) / SZ);
    if (cx >= 0 && cz >= 0 && cx < SX && cz < SZN) stuetzZellen[cz * SX + cx].push(i);
  }

  // ---------------------------------------------------------------
  // Höhe an einem Punkt: Strasse + Profil nahe der Strecke, sonst Landschaft
  // ---------------------------------------------------------------
  const q = {}, q2 = {};
  const ZONE = g.flachBis + g.uebergang + 6;
  // M11c: Absturzkanten: Gelände hinter der Kante ausheben (ohne Streckenfeld: aus, nichts wird gerechnet)
  const ABSTURZ = absturzAn && netz ? baueAbsturzKanten(strecke, netz.halbBei) : null;
  welt.absturz = ABSTURZ;
  const SCHLUCHT = schluchtAn ? baueSchlucht(strecke) : null; // M16b
  welt.schlucht = SCHLUCHT;
  const TUNNEL = tunnelAn ? baueTunnel(strecke) : null; welt.tunnel = TUNNEL;
  function hoehe(x, z) {
    const basis = basisHoehe(x, z);
    // Gewichtetes Mittel: Strassenhöhe + Profil, je näher desto wichtiger
    let summeW = 0.04, summeH = 0.04 * basis, minD2 = Infinity;
    const cx = Math.floor((x - X0) / SZ), cz = Math.floor((z - Z0) / SZ);
    for (let jz = cz - 3; jz <= cz + 3; jz++) {
      if (jz < 0 || jz >= SZN) continue;
      for (let jx = cx - 3; jx <= cx + 3; jx++) {
        if (jx < 0 || jx >= SX) continue;
        const liste = stuetzZellen[jz * SX + jx];
        for (let k = 0; k < liste.length; k++) {
          const i = liste[k];
          const dx = x - spX[i], dz = z - spZ[i];
          const d2 = dx * dx + dz * dz;
          if (d2 < minD2) minD2 = d2;
          if (d2 > R2) continue;
          const w = Math.exp(-d2 / (SIGMA * SIGMA));
          const lat = dx * -spTZ[i] + dz * spTX[i];
          summeW += w;
          summeH += w * (spY[i] + profil(i, lat, basis));
        }
      }
    }
    const minD = Math.min(Math.sqrt(minD2), RW);
    let h = summeH / summeW;
    // kleine Hügel, nahe der Strasse schwächer
    h += (fbm(x / 55, z / 55, g.seed + 3) - 0.5) * 2 * g.huegelHoehe * glatt(10, 60, minD);
    if (minD < ZONE) {
      // ganz nahe: flach auf Strassenhöhe (nächste Strasse: Etappe oder Stummel)
      if (netz) netz.abfrage(x, z, q); else strecke.abfrage(x, z, q);
      // auf der Wandseite steigt es schnell an (dort steht die Felswand)
      const wandSeite = q.wandSeite && Math.sign(q.seite) === q.wandSeite;
      const uber = wandSeite ? mische(g.uebergang, 4, q.wandStaerke) : g.uebergang;
      const t = glatt(g.flachBis, g.flachBis + uber, q.abstand);
      h = mische(q.h - 0.3, h, t);
      // Liegt ein anderer Ast der Strecke nahe (z. B. die Kehre darüber)?
      // Dann dazwischen eine saubere Böschung von Strasse zu Strasse.
      if (netz ? netz.zweiteStrasse(x, z, q, 40, q2) : strecke.andererAst(x, z, q.s, 40, 40, q2)) {
        const e1 = Math.max(0, q.abstand - g.flachBis), e2 = Math.max(0, q2.abstand - g.flachBis);
        const rampe = mische(q.h, q2.h, glatt(0, 1, e1 / Math.max(1e-3, e1 + e2))) - 0.3;
        h = mische(h, rampe, 1 - glatt(12, 30, e1 + e2));
      } else if (!wandSeite) {
        // direkt neben der Strasse nicht zu steil ansteigen, sonst ragen die
        // groben Gelände-Dreiecke über den Strassenrand
        h = Math.min(h, q.h - 0.3 + Math.max(0, q.abstand - g.flachBis) * g.randSteigung);
      }
    }
    if (WASSER.an) h = wasserSchnitt(WASSER, x, z, h); // M10b: unter Seen und Flüssen ausheben
    if (BOESCHUNG && minD < BOESCHUNG.reichweite + 6) h = boeschungUnten(x, z, h); // M10b.2
    if (EIS.an && EIS.naheXZ(x, z)) h = seeFlach(x, z, h); // M11a.1
    if (ABSTURZ) h = ABSTURZ.graben(x, z, h); // M11c: hinter der Absturzkante steil hinab
    if (SCHLUCHT) h = SCHLUCHT.graben(x, z, h); // M16b
    return h;
  }

  // M11a.1: auf dem Eissee liegt das Gelände flach knapp unter der Strasse (die Eisfläche liegt darüber), ums Ufer
  // geht es über CONFIG.eissee.randGelaende Meter weich ins normale Gelände über (sanfter Schnee-Rand, kein Wall)
  function seeFlach(x, z, h) {
    strecke.abfrage(x, z, qe);
    const b = EIS.bei(qe.s, qe.seite);
    if (!b.see) return h;
    return mische(qe.h - CONFIG.eissee.gelaendeUnter, h, glatt(0, CONFIG.eissee.randGelaende, b.draussen));
  }

  // M10b.2: Böschung (Streckendatei umgebung.boeschung, fehlt = aus): neben der Strasse fällt das Gelände nach einer
  // flachen Schulter höchstens mit "steigung" ab (weich angesetzt), auch zum Wasser hin. Liegt das Gelände tiefer
  // (Seeufer, Senke), wird es bis zu dieser Linie aufgefüllt; das Ufer rückt dann von selbst weiter weg.
  // Zwei Strassen nahe (Kehre, Stummel): beide Linien gemischt nach Abstand (wie die Rampe von Strasse zu Strasse),
  // so gibt es keinen Sprung, wo die nächste Strasse wechselt, und keine Stufe am Rand der tieferen Strasse.
  // In Flüssen (unter der Brücke) wird nicht aufgefüllt: der Damm läuft bis 1 m ins Flussbett aus (ab 7 m vor dem Ufer
  // weich ausgeblendet; neben der Brücke ist zwischen Strasse und Fluss zu wenig Platz für einen ganz flachen Hang).
  const BOESCHUNG = g.boeschung;
  const RAND_AUSSEN = CONFIG.strasse.breite / 2 + CONFIG.strasse.bankett;
  const qb1 = {}, qb2 = {};
  function unterGrenze(q, B = BOESCHUNG) {
    if (q.wandSeite && Math.sign(q.seite) === q.wandSeite) return -Infinity; // an Felswänden nichts ändern
    const a = q.abstand - (RAND_AUSSEN + B.schulter);
    return q.h - 0.3 - (a > 0 ? uferAnstieg(a, 0, B) : 0);
  }
  // M10c.1: am nahen See (Seekehre) gilt die Böschung des Sees: schmale Schulter, flaches Ufer (bis 25 m vom Wasser weich
  // in die normale Böschung übergehend); im Wasser selbst wird nicht aufgefüllt (sonst wäre es dort zu flach)
  const nahB = { schulter: 0, steigung: 0, weich: 0.5, reichweite: 40 };
  function boeschungUnten(x, z, h) {
    const B = BOESCHUNG;
    if (netz) netz.abfrage(x, z, qb1); else strecke.abfrage(x, z, qb1);
    if (qb1.abstand > B.reichweite) return h;
    let L = unterGrenze(qb1);
    if (netz ? netz.zweiteStrasse(x, z, qb1, B.reichweite, qb2) : strecke.andererAst(x, z, qb1.s, 40, B.reichweite, qb2)) {
      const e1 = Math.max(0, qb1.abstand - g.flachBis), e2 = Math.max(0, qb2.abstand - g.flachBis);
      L = mische(L, unterGrenze(qb2), glatt(0, 1, e1 / Math.max(1e-3, e1 + e2)));
    }
    const ns = WASSER.an ? nahSee(WASSER, x, z) : null;
    if (ns && ns.d < 25) {
      nahB.schulter = ns.see.nah.schulter; nahB.steigung = ns.see.nah.steigung;
      L = mische(unterGrenze(qb1, nahB), L, glatt(10, 25, ns.d));
      if (ns.d < 1 && L > h) L = mische(L, h, glatt(-1, 1.5, -ns.d)); // im Wasser: nicht auffüllen (weich, kein Knick an der Kante)
    }
    if (L <= h) return h;
    const fluss = WASSER.an ? glatt(-1, 7, flussAbstand(WASSER, x, z)) : 1;
    return h + (L - h) * fluss;
  }

  // ---------------------------------------------------------------
  // Kacheln: fein nahe der Strecke, gröber weiter weg
  // ---------------------------------------------------------------
  const kacheln = new Array(KX * KZ);
  for (let kz = 0; kz < KZ; kz++) {
    for (let kx = 0; kx < KX; kx++) {
      const d = feld(feldAbstand, X0 + (kx + 0.5) * T, Z0 + (kz + 0.5) * T) - T * 0.75;
      let schritt = 32;
      if (d < g.kernRand) schritt = g.raster;
      else if (d < g.mittelRand) schritt = g.raster * 2;
      else if (d < g.fernRand) schritt = g.raster * 4;
      kacheln[kz * KX + kx] = { schritt, n: T / schritt };
    }
  }
  const schrittBei = (kx, kz) =>
    kx < 0 || kz < 0 || kx >= KX || kz >= KZ ? 0 : kacheln[kz * KX + kx].schritt;

  // Höhen und Farben je Kachel berechnen
  const cGras = new THREE.Color(f.gras), cGrasD = new THREE.Color(f.grasDunkel);
  const cFels = new THREE.Color(f.fels), cFelsD = new THREE.Color(f.felsDunkel);
  const cErde = new THREE.Color(f.erde);
  const tmp = new THREE.Color();
  // Fernwald (M2b): weit weg von der Strasse wird das Gelände nach den Waldstücken eingefärbt
  const cWaldH = new THREE.Color(fern.waldFarbe), cWaldD = new THREE.Color(fern.waldDunkel), cWald = new THREE.Color();
  const cWiese = new THREE.Color(fern.wiesenFarbe), cGeroell = new THREE.Color(fern.geroellFarbe);
  const jitter = (x, z) => {
    let hsh = Math.imul(Math.round(x * 4), 73856093) ^ Math.imul(Math.round(z * 4), 19349663);
    hsh = Math.imul(hsh ^ (hsh >>> 13), 1274126177);
    return ((hsh >>> 0) / 4294967296);
  };
  // Wandfuss-Farbe (M3a.3): Zwischen Bankett und Felswand schaute das Gelände als Wiese hervor
  // (das Bankett fällt nach aussen ab, das Gelände liegt knapp darüber; an den Wand-Enden, wo die
  // Wand flach ausläuft, sieht man es breiter). Auf der Wandseite wird es darum zu Erde mit
  // Geröll-Flecken und ein paar dunklen Steinen. Die Strassenseite und die andere Seite bleiben.
  const cGeroellFuss = new THREE.Color(fw.fussGeroell), cFussTmp = new THREE.Color();
  const qf = {};
  function wandFuss(x, z, farbe) {
    const q = strecke.abfrage(x, z, qf);
    if (!q.wandSeite || q.abstand > fw.fussBreite[1] + 2) return;
    const seite = q.seite * q.wandSeite; // + = zur Wand hin
    const w = glatt(0.08, 0.35, q.wandStaerke) * glatt(1, 3, seite) * (1 - glatt(fw.fussBreite[0], fw.fussBreite[1], seite));
    if (w <= 0) return;
    cFussTmp.copy(cErde).lerp(cGeroellFuss, glatt(0.42, 0.58, fbm(x / 7, z / 7, 31)));
    cFussTmp.lerp(cFelsD, glatt(0.6, 0.68, fbm(x / 4, z / 4, 57)) * 0.8); // dunkle Steine
    farbe.lerp(cFussTmp, w);
  }
  let anzahlPunkte = 0;
  for (let kz = 0; kz < KZ; kz++) {
    for (let kx = 0; kx < KX; kx++) {
      const kach = kacheln[kz * KX + kx];
      const { schritt, n } = kach;
      const ox = X0 + kx * T, oz = Z0 + kz * T;
      // mit einem Ring Extra-Punkten rundherum (für die Steilheit am Rand)
      const P = n + 3;
      const roh = new Float32Array(P * P);
      for (let j = 0; j < P; j++) {
        for (let i = 0; i < P; i++) roh[j * P + i] = hoehe(ox + (i - 1) * schritt, oz + (j - 1) * schritt);
      }
      const N = n + 1;
      const hs = new Float32Array(N * N), farben = new Float32Array(N * N * 3);
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const r = (j + 1) * P + (i + 1);
          hs[j * N + i] = roh[r];
          const gx = (roh[r + 1] - roh[r - 1]) / (2 * schritt), gz = (roh[r + P] - roh[r - P]) / (2 * schritt);
          const ny = 1 / Math.sqrt(1 + gx * gx + gz * gz); // 1 = flach
          const x = ox + i * schritt, z = oz + j * schritt;
          const flecken = fbm(x / 23, z / 23, 99);
          tmp.copy(cGras).lerp(cGrasD, glatt(0.45, 0.62, flecken));
          if (ny < 0.86) tmp.lerp(cErde, glatt(0.86, 0.78, ny) * 0.8);
          if (ny < 0.76) tmp.copy(fbm(x / 9, z / 9, 7) > 0.5 ? cFels : cFelsD).lerp(cErde, glatt(0.62, 0.76, ny) * 0.5);
          // Felswand (M3a.3): am Wandfuss und hinter der Wand kein Gras, sondern Erde, Geröll und Fels
          if (fw.fussFarben && feld(feldAbstand, x, z) < fw.fussBreite[1] + 12) wandFuss(x, z, tmp);
          // Fernwald: ab ca. 150 m neben der Strasse (dort stehen kaum noch Sprites) Wald dunkel,
          // Wiese etwas heller, ein paar Geröllflecken. Weicher Übergang, keine Kante.
          const dStrasse = feld(feldAbstand, x, z);
          const weit = fern.faerben ? glatt(fern.farbeAb[0], fern.farbeAb[1], dStrasse) : 0;
          if (weit > 0) {
            const w = welt.waldBei(x, z, naechsterIndex(x, z), dStrasse) * glatt(0.7, 0.8, ny); // auf steilem Fels kein Wald
            cWald.copy(cWaldH).lerp(cWaldD, glatt(0.4, 0.6, fbm(x / 18, z / 18, 41))); // fleckige Kronen
            tmp.lerp(cWiese, weit * (1 - w) * glatt(0.8, 0.9, ny) * fern.wiesenStaerke);
            tmp.lerp(cWald, weit * w * fern.waldStaerke);
            const geroell = glatt(fern.geroell, fern.geroell + 0.06, fbm(x / 45, z / 45, 77)) * glatt(0.95, 0.85, ny);
            tmp.lerp(cGeroell, weit * geroell * 0.7);
          }
          if (SCHLUCHT) SCHLUCHT.farbe(x, z, tmp, cErde); // M16b
          const jj = 0.94 + jitter(x, z) * 0.1;
          const k = (j * N + i) * 3;
          farben[k] = tmp.r * jj; farben[k + 1] = tmp.g * jj; farben[k + 2] = tmp.b * jj;
        }
      }
      kach.hs = hs; kach.farben = farben; kach.N = N; kach.ox = ox; kach.oz = oz;
      anzahlPunkte += N * N;
    }
  }
  // Ränder an gröbere Nachbarkacheln angleichen (sonst entstehen Ritzen)
  for (let kz = 0; kz < KZ; kz++) {
    for (let kx = 0; kx < KX; kx++) {
      const kach = kacheln[kz * KX + kx];
      const { hs, N, schritt } = kach;
      const raender = [
        [schrittBei(kx, kz - 1), (t) => t],                 // oben (j = 0)
        [schrittBei(kx, kz + 1), (t) => (N - 1) * N + t],   // unten
        [schrittBei(kx - 1, kz), (t) => t * N],             // links (i = 0)
        [schrittBei(kx + 1, kz), (t) => t * N + N - 1],     // rechts
      ];
      for (const [nachbar, idx] of raender) {
        if (nachbar <= schritt) continue;
        const v = nachbar / schritt;
        for (let t = 0; t < N; t++) {
          const r = t % v;
          if (!r) continue;
          const a = hs[idx(t - r)], b = hs[idx(t - r + v)];
          hs[idx(t)] = a + ((b - a) * r) / v;
        }
      }
    }
  }
  welt.gelaendePunkte = anzahlPunkte;

  // Höhe an beliebiger Stelle (genau wie die gezeichneten Dreiecke)
  welt.gelaendeHoehe = function (x, z) {
    const kx = begrenze(Math.floor((x - X0) / T), 0, KX - 1), kz = begrenze(Math.floor((z - Z0) / T), 0, KZ - 1);
    const kach = kacheln[kz * KX + kx];
    const { hs, N, schritt } = kach;
    const lx = begrenze((x - kach.ox) / schritt, 0, N - 1.0001), lz = begrenze((z - kach.oz) / schritt, 0, N - 1.0001);
    const i = Math.floor(lx), j = Math.floor(lz), fx = lx - i, fz = lz - j;
    const h00 = hs[j * N + i], h10 = hs[j * N + i + 1];
    const h01 = hs[(j + 1) * N + i], h11 = hs[(j + 1) * N + i + 1];
    if (fx >= fz) return h00 + fx * (h10 - h00) + fz * (h11 - h10);
    return h00 + fz * (h01 - h00) + fx * (h11 - h01);
  };
  welt.koernung = koernung;
  if (SCHLUCHT) { const roh = welt.gelaendeRoh = welt.gelaendeHoehe; welt.gelaendeHoehe = (x, z) => SCHLUCHT.boden(x, z) ?? roh(x, z); } // M16b: Platte am Rand und Felswand (eigenes Netz)
  // M13a.1: Kachel an einer Stelle { hs, N, schritt, ox, oz } (js/bodennetz.js legt damit die Schatten genau auf die gezeichneten Dreiecke)
  welt.kachelGroesse = T;
  welt.gelaendeKachel = (x, z) => kacheln[begrenze(Math.floor((z - Z0) / T), 0, KZ - 1) * KX + begrenze(Math.floor((x - X0) / T), 0, KX - 1)];
  // Höhe des groben Geländes (32 m), das weit weg von der Kamera gezeichnet wird (M2b, für Fernbäume)
  welt.gelaendeHoeheGrob = function (x, z) {
    const kx = begrenze(Math.floor((x - X0) / T), 0, KX - 1), kz = begrenze(Math.floor((z - Z0) / T), 0, KZ - 1);
    const kach = kacheln[kz * KX + kx];
    const { hs, N, schritt } = kach;
    const v = Math.max(1, 32 / schritt), M = (N - 1) / v + 1, S = schritt * v;
    const lx = begrenze((x - kach.ox) / S, 0, M - 1.0001), lz = begrenze((z - kach.oz) / S, 0, M - 1.0001);
    const i = Math.floor(lx), j = Math.floor(lz), fx = lx - i, fz = lz - j;
    const h = (a, b) => hs[b * v * N + a * v];
    const h00 = h(i, j), h10 = h(i + 1, j), h01 = h(i, j + 1), h11 = h(i + 1, j + 1);
    if (fx >= fz) return h00 + fx * (h10 - h00) + fz * (h11 - h10);
    return h00 + fz * (h01 - h00) + fx * (h11 - h01);
  };

  // ---------------------------------------------------------------
  // Gelände-Mesh: mehrere Kacheln zu einem Stück zusammengefasst.
  // Jedes Stück gibt es zweimal: fein und ganz grob (32 m). Weiter weg als
  // der Dunst reicht, wird nur das grobe gezeichnet (spart viel Arbeit).
  // ---------------------------------------------------------------
  const gelaendeMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: koernung, flatShading: true });
  welt.gelaendeMaterialien = [gelaendeMat]; // M13a: je Tageszeit leicht getönt (ton.gelaende), Farbe 1 = wie gebaut
  const STUECK = g.stueck;
  const GROB = 32;
  const gelaende = new THREE.Group();
  const stuecke = [];
  let dreiecke = 0;
  function baueStueck(sx, sz, grob) {
    const pos = [], col = [], uv = [], idx = [];
    for (let kz = sz; kz < Math.min(KZ, sz + STUECK); kz++) {
      for (let kx = sx; kx < Math.min(KX, sx + STUECK); kx++) {
        const { hs, farben, N, schritt, ox, oz } = kacheln[kz * KX + kx];
        const v = grob ? Math.max(1, GROB / schritt) : 1; // nur jeden v-ten Punkt nehmen
        const M = (N - 1) / v + 1;
        const basisIdx = pos.length / 3;
        for (let j = 0; j < M; j++) {
          for (let i = 0; i < M; i++) {
            const x = ox + i * v * schritt, z = oz + j * v * schritt, k = j * v * N + i * v;
            pos.push(x, hs[k], z);
            col.push(farben[k * 3], farben[k * 3 + 1], farben[k * 3 + 2]);
            uv.push(x / 6, z / 6);
          }
        }
        for (let j = 0; j < M - 1; j++) {
          for (let i = 0; i < M - 1; i++) {
            const a = basisIdx + j * M + i, b = a + 1, c = a + M, d = c + 1;
            idx.push(a, d, b, a, c, d);
          }
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    if (!grob) dreiecke += idx.length / 3;
    return new THREE.Mesh(geo, gelaendeMat);
  }
  for (let sz = 0; sz < KZ; sz += STUECK) {
    for (let sx = 0; sx < KX; sx += STUECK) {
      const fein = baueStueck(sx, sz, false), grob = baueStueck(sx, sz, true);
      grob.visible = false;
      gelaende.add(fein, grob);
      stuecke.push({
        fein, grob,
        minX: X0 + sx * T, maxX: X0 + Math.min(KX, sx + STUECK) * T,
        minZ: Z0 + sz * T, maxZ: Z0 + Math.min(KZ, sz + STUECK) * T,
      });
    }
  }
  szene.add(gelaende);
  welt.gelaendeDreiecke = dreiecke;

  // Jedes Bild: nahe Stücke fein, ferne grob zeigen
  const detailBis = g.feinBis;
  welt.aktualisiere = function (kamPos) {
    for (const st of stuecke) {
      const dx = Math.max(st.minX - kamPos.x, 0, kamPos.x - st.maxX);
      const dz = Math.max(st.minZ - kamPos.z, 0, kamPos.z - st.maxZ);
      const nah = dx * dx + dz * dz < detailBis * detailBis;
      st.fein.visible = nah;
      st.grob.visible = !nah;
    }
  };

  // ---------------------------------------------------------------
  // Strasse als Bänder entlang der Strecke: Asphalt, Schotter (seit M3a), zwei Bankette
  // und die Mittellinie, jedes mit eigener Textur (bleibt in der Ferne grau).
  // Seit M3a gibt es mehrere "Wege": die Etappe (je Belag in Stücke geteilt) und die
  // Stummel an den Nebenwegen. Wo sich zwei überlagern (Kreuzung), liegt Asphalt oben
  // (polygonOffset), Schotter darunter, Bankett zuunterst.
  // ---------------------------------------------------------------
  const s = CONFIG.strasse;
  const halb = s.breite / 2, aussen = halb + s.bankett;
  const BL = CONFIG.belaege;
  const aeste = netz ? netz.aeste : [];
  // Ein Weg: Punkte (px, py, pz, tx, tz), Texturlänge v(i) in Metern
  const etappeWeg = { px, py, pz, tx, tz, v: (i) => strecke.s[i] };
  const astWege = aeste.map((ast) => ({ ...ast, v: (u) => ast.sJ + ast.richtung * u }));
  // Zusammenhängende Stücke der Etappe mit diesem Belag
  function etappeStuecke(belag) {
    const liste = [];
    const n = strecke.anzahl;
    let start = -1;
    for (let i = 0; i <= n; i++) {
      const an = i < n && (netz ? netz.belag[i] : 'asphalt') === belag;
      if (an && start < 0) start = i;
      // Asphalt überlappt die Nachbarstücke um einen Punkt (liegt oben), die anderen stossen nur an
      const plus = belag === 'asphalt' ? 1 : 0;
      if (!an && start >= 0) { liste.push({ von: Math.max(0, start - plus), bis: Math.min(n - 1, i - 1 + plus) }); start = -1; }
    }
    return liste;
  }

  // Liegt ein Punkt einer Kreuzung auf dem Asphalt eines Stummels / auf dem Schotter der Etappe?
  // Dann wird ein Band, das darunter liegen soll, dort ein paar cm abgesenkt (kein Flimmern).
  const qa = {}, qk = {};
  function unterAsphalt(x, z, y) {
    for (const ast of aeste) {
      const w = netz.stummelAbfrage(ast, x, z, 10, qa);
      if (w && w.s >= -0.2 && w.s <= ast.laenge && Math.abs(w.seite) < ast.halb + 0.15) y = Math.min(y, w.h - CONFIG.kreuzung.unterAsphalt);
    }
    return y;
  }
  function unterSchotter(x, z, y) {
    strecke.abfrage(x, z, qk);
    if (qk.abstand < 12 && netz.belag[qk.i] !== 'asphalt' && Math.abs(qk.seite) < netz.halbBei(qk.s) + 0.15) y = Math.min(y, qk.h - 0.06);
    return y;
  }
  // Bankett der Etappe in der abgerundeten Ecke einer Einfahrt: liegt unter dem Schotter der Ecke
  // (M3a.1, sonst schauen braune Fetzen durch). Auch knapp daneben (die Kante der Ecke ist die
  // innere Kante des Banketts).
  function unterAsphaltOderEcke(x, z, y) {
    y = unterAsphalt(x, z, y);
    for (const [dx, dz] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
      if (netz.inEcke(x + dx, z + dz)) return y - CONFIG.kreuzung.unterAsphalt;
    }
    return y;
  }
  const nahKreuzung = (x, z) => aeste.some((ast) => Math.hypot(x - ast.px[0], z - ast.pz[0]) < 75);

  // M11b: Breite je Abschnitt (js/breite.js): Querpunkte der Fahrbahn strecken, Bankett um denselben Betrag nach aussen
  // schieben. Nur mit Streckenfeld strassenBreite (sonst wird diese Funktion nie gerufen: Alpen/Finnland unverändert).
  const BREITE_AN = breiteAn && !!netz;
  function breiteLat(lat, i) {
    const hb = netz.halbBelag(i), hn = netz.halbBei(i);
    if (hb === hn) return lat;
    return Math.abs(lat) <= hb + 1e-6 ? lat * (hn / hb) : lat + Math.sign(lat) * (hn - hb);
  }
  // Baut ein Band aus Teilen. Teil: { weg, von, bis, quer, anpassen }. quer = Liste von Streifen,
  // jeder Streifen = Liste von Querpunkten { lat (Abstand zur Mitte, + = rechts), dy (Höhe), u (Textur quer) }.
  // vLaenge = so viele Meter entspricht eine Texturlänge.
  function baueBand(teile, vLaenge, extra) {
    const pos = [], uv = [], seiteAttr = [], rechtsAttr = [], idx = [];
    for (const { weg, von, bis, quer, anpassen } of teile) {
      for (const streifen of quer) {
        const m = streifen.length, basis = pos.length / 3;
        for (let i = von; i <= bis; i++) {
          const rx = -weg.tz[i], rz = weg.tx[i];
          for (let c = 0; c < m; c++) {
            const lat = BREITE_AN && weg === etappeWeg ? breiteLat(streifen[c].lat, i) : streifen[c].lat; // M11b
            const x = weg.px[i] + rx * lat, z = weg.pz[i] + rz * lat;
            // Stummel nahe der Kreuzung: jeder Punkt auf Höhe der Etappe (M3a.1, netz.js)
            let y = (weg.hoeheBei && i < weg.angleichenBis ? weg.hoeheBei(x, z, i, weg.pyEigen[i]) : weg.py[i]) + streifen[c].dy;
            if (anpassen && nahKreuzung(x, z)) y = anpassen(x, z, y);
            pos.push(x, y, z);
            uv.push(streifen[c].u, weg.v(i) / vLaenge);
            if (extra) { seiteAttr.push(Math.sign(streifen[c].lat)); rechtsAttr.push(rx, 0, rz); }
          }
        }
        for (let i = 0; i < bis - von; i++) {
          for (let c = 0; c < m - 1; c++) {
            const a = basis + i * m + c, b = a + 1, cc = a + m, d = cc + 1;
            idx.push(a, b, cc, b, d, cc);
          }
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (extra) {
      geo.setAttribute('aSeite', new THREE.Float32BufferAttribute(seiteAttr, 1));
      geo.setAttribute('aRechts', new THREE.Float32BufferAttribute(rechtsAttr, 3));
    }
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }
  const versatz = (f, u) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: u });
  const asphaltStuecke = etappeStuecke('asphalt');
  const astTeil = (ast, quer, anpassen) => ({ weg: ast, von: 0, bis: ast.anzahl - 1, quer, anpassen });

  // Asphalt (Etappe + Stummel)
  const asphaltQuer = [[{ lat: -halb, dy: 0, u: 0 }, { lat: halb, dy: 0, u: 1 }]];
  const alsBoden = (m) => { m.userData.boden = 1; return m; }; // M13a.1: darauf liegen Schatten (js/bodennetz.js)
  szene.add(alsBoden(new THREE.Mesh(
    baueBand([
      ...asphaltStuecke.map((st) => ({ weg: etappeWeg, ...st, quer: asphaltQuer })),
      ...astWege.map((w) => astTeil(w, asphaltQuer)),
    ], ASPHALT_LAENGE),
    nasseArt(new THREE.MeshLambertMaterial({ map: asphaltTextur(f), ...versatz(-2, -4) }), 1),
  )));
  // Schotter und Wiesenweg (Nebenwege der Etappe) und die abgerundeten Ecken der Einfahrten.
  // Je Belag ein Zeichenaufruf (Band + Ecken der Nebenwege mit diesem Belag).
  const nebenStuecke = {};
  for (const [belag, nb] of Object.entries(NEBEN_BELAEGE)) {
    const stuecke = nebenStuecke[belag] = etappeStuecke(belag);
    if (!stuecke.length) continue;
    const hs = BL[belag].breite / 2;
    // quer in mehrere Streifen geteilt (M3a.1): So wird der Schotter unter dem Asphalt der
    // Stummel Punkt für Punkt abgesenkt und schaut nirgends durch den Asphalt (auch nicht aus der Nähe)
    const K = CONFIG.kreuzung.schotterStreifen;
    const streifen = (k) => [Array.from({ length: k + 1 }, (_, j) => ({ lat: -hs + (2 * hs * j) / k, dy: 0, u: (nb.u * j) / k }))];
    const quer = streifen(K), quer1 = streifen(1);
    // M3b: Die vielen Streifen braucht es nur an den Kreuzungen (dort liegt der Belag unter dem Asphalt).
    // Dazwischen reicht einer – spart auf dem langen Almweg und dem Wiesenweg Tausende Dreiecke.
    const teile = [];
    for (const st of stuecke) {
      let a = st.von;
      for (let i = st.von + 1; i <= st.bis + 1; i++) {
        const wechsel = i > st.bis || nahKreuzung(px[i], pz[i]) !== nahKreuzung(px[a], pz[a]);
        if (!wechsel) continue;
        const b = Math.min(i, st.bis); // Nachbarteile teilen sich einen Punkt (keine Lücke)
        if (b > a) teile.push({ weg: etappeWeg, von: a, bis: b, quer: nahKreuzung(px[a], pz[a]) ? quer : quer1, anpassen: unterAsphalt });
        a = b;
      }
    }
    const geo = baueBand(teile, nb.laenge);
    // Ecken: Fläche aus netz.js (folgt der gebogenen Kante der Etappe), Textur ohne Fahrspuren
    const pos = Array.from(geo.attributes.position.array), uv = Array.from(geo.attributes.uv.array), idx = Array.from(geo.index.array);
    for (const ast of aeste) {
      const m = ast.muendung;
      if (!m || (ast.nebenweg.belag || 'schotter') !== belag) continue;
      const basis = pos.length / 3;
      const ux = ast.tx[0], uz = ast.tz[0];
      for (const p of m.punkte) {
        pos.push(p.x, p.h + 0.005, p.z);
        // Textur: quer zum Stummel = u (im Teil ohne Fahrspuren), längs = v
        const quer = Math.abs((p.x - m.c.x) * -uz + (p.z - m.c.z) * ux);
        // (2 Pixel Abstand zum Weg-Teil der Textur: sonst mischt der Filter dessen braunen Rand hinein)
        const u0 = nb.u + 2 / 48, u1 = 1 - 1 / 48;
        uv.push(u0 + (u1 - u0) * Math.min(1, quer / (CONFIG.kreuzung.eckRadius + 1)), ((p.x - m.c.x) * ux + (p.z - m.c.z) * uz) / nb.laenge);
      }
      for (const [a0, b0, c0] of m.dreiecke) {
        // Drehsinn so, dass die Fläche nach oben schaut
        const a = m.punkte[a0], b = m.punkte[b0], c = m.punkte[c0];
        const oben = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x) < 0;
        if (oben) idx.push(basis + a0, basis + b0, basis + c0); else idx.push(basis + a0, basis + c0, basis + b0);
      }
    }
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g2.setIndex(idx);
    g2.computeVertexNormals();
    szene.add(alsBoden(new THREE.Mesh(g2, nasseArt(new THREE.MeshLambertMaterial({ map: nb.textur(f), ...versatz(-1.5, -3) }), 2))));
  }
  // Ausfransen: an der Einfahrt hört der Asphalt nicht mit einer harten Kante auf, sondern
  // franst in den Schotter aus (schmaler Streifen mit Löchern, entlang der Asphaltkante)
  if (aeste.some((a) => a.muendung)) {
    const fr = CONFIG.kreuzung.fransen;
    const teile = [];
    for (const ast of astWege) {
      const m = ast.muendung;
      if (!m) continue;
      const sd = m.seiteN;
      const quer = sd > 0
        ? [[{ lat: ast.halb - 0.3, dy: 0, u: 0 }, { lat: ast.halb + fr, dy: 0, u: 1 }]]
        : [[{ lat: -ast.halb - fr, dy: 0, u: 1 }, { lat: -ast.halb + 0.3, dy: 0, u: 0 }]];
      teile.push({ weg: ast, von: 1, bis: Math.min(ast.anzahl - 1, Math.round(m.uP1)), quer, anpassen: (x, z, y) => y + 0.004 });
    }
    szene.add(new THREE.Mesh(baueBand(teile, FRANSEN_LAENGE),
      nasseArt(new THREE.MeshLambertMaterial({ map: fransenTextur(f), alphaTest: 0.5, ...versatz(-2.25, -4.5) }), 1)));  // über dem Asphalt (deckt dessen dunklen Rand)
  }
  // Bankett links und rechts (fällt nach aussen leicht ab), Breite je Belag
  {
    const bankQuer = (h) => [
      [{ lat: -h - s.bankett, dy: -0.35, u: 0 }, { lat: -h, dy: 0, u: 1 }],
      [{ lat: h, dy: 0, u: 1 }, { lat: h + s.bankett, dy: -0.35, u: 0 }],
    ];
    const teile = [], teileGras = [];
    // M16b: auf der Schluchtbrücke gibt es kein Bankett (dort liegen Randsteine)
    const ohneBruecke = (l) => { if (!SCHLUCHT) return l; let aus = l; for (const k of SCHLUCHT.alle) aus = aus.flatMap((t) => (t.bis <= k.von || t.von >= k.bis ? [t] : [{ von: t.von, bis: Math.floor(k.von) }, { von: Math.ceil(k.bis), bis: t.bis }].filter((x) => x.bis > x.von))); return aus; };
    for (const [belag, stuecke] of [['asphalt', asphaltStuecke], ...Object.entries(nebenStuecke)]) {
      // M3b: Wiesenweg mit grasigem Rand statt erdigem Bankett (eigenes Band, gleiche Form)
      for (const st of ohneBruecke(stuecke)) (BL[belag].grasRand ? teileGras : teile).push({ weg: etappeWeg, ...st, quer: bankQuer(BL[belag].breite / 2), anpassen: unterAsphaltOderEcke });
    }
    if (teileGras.length) {
      szene.add(alsBoden(new THREE.Mesh(baueBand(teileGras, BANKETT_LAENGE),
        nasseArt(new THREE.MeshLambertMaterial({ map: wiesenwegRandTextur(f), ...versatz(-1, -2) }), 2))));
    }
    // Stummel: auf der Seite des Nebenwegs erst nach der Einfahrt (dort liegt Schotter)
    for (const w of astWege) {
      const [links, rechts] = bankQuer(halb);
      const ab = w.muendung ? Math.min(w.anzahl - 2, Math.round(w.muendung.uP1)) : 0;
      teile.push({ weg: w, von: w.muendung && w.muendung.seiteN < 0 ? ab : 0, bis: w.anzahl - 1, quer: [links], anpassen: unterSchotter });
      teile.push({ weg: w, von: w.muendung && w.muendung.seiteN > 0 ? ab : 0, bis: w.anzahl - 1, quer: [rechts], anpassen: unterSchotter });
    }
    szene.add(alsBoden(new THREE.Mesh(baueBand(teile, BANKETT_LAENGE),
      nasseArt(new THREE.MeshLambertMaterial({ map: bankettTextur(f), ...versatz(-1, -2) }), 2))));
  }
  // Mittellinie: schmaler Streifen, nur auf Asphalt (Etappe + Stummel). In der Ferne wird er
  // etwas breiter gezeichnet (mind. mittellinieMinPixel Bildpunkte), damit er nicht
  // zwischen den groben Pixeln verschwindet und flimmert.
  {
    const lb = s.mittellinieBreite / 2;
    const linieQuer = [[{ lat: -lb, dy: 0, u: 0 }, { lat: lb, dy: 0, u: 1 }]];
    const teile = [];
    for (const [belag, stuecke] of [['asphalt', asphaltStuecke], ...Object.entries(nebenStuecke)]) {
      if (BL[belag].mittellinie) for (const st of stuecke) teile.push({ weg: etappeWeg, ...st, quer: linieQuer });
    }
    for (const w of astWege) teile.push(astTeil(w, linieQuer));
    const geo = baueBand(teile, s.abstandMittellinie, true);
    const mat = new THREE.MeshLambertMaterial({
      map: mittellinienTextur(f, s.mittellinieStrich / s.abstandMittellinie),
      transparent: true, depthWrite: false,
      ...versatz(-2.5, -5),
    });
    const pixelWinkel = (2 * Math.tan((CONFIG.kamera.sichtfeld * Math.PI) / 360)) / CONFIG.bild.hoehe;
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aSeite;\nattribute vec3 aRechts;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float linieSoll = distance(cameraPosition, transformed) * ${pixelWinkel.toFixed(6)} * ${s.mittellinieMinPixel.toFixed(2)};
          transformed += aRechts * aSeite * max(0.0, linieSoll - ${s.mittellinieBreite.toFixed(3)}) * 0.5;`);
    };
    szene.add(new THREE.Mesh(geo, mat));
  }

  // Start- und Ziellinie (Schachbrett quer über die Strasse)
  const zielTex = zielTextur();
  for (const sLinie of [strecke.startS, strecke.zielS]) {
    const p = strecke.punktBei(sLinie);
    const geo = new THREE.PlaneGeometry(s.breite, 1.5);
    geo.rotateX(-Math.PI / 2);
    const mat = nasseArt(new THREE.MeshLambertMaterial({ map: zielTex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 1);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(p.x, p.h + 0.02, p.z);
    m.rotation.y = Math.atan2(p.tx, p.tz);
    szene.add(m);
  }

  let wandQuer = null; // Querschnitte der Felswand (unten gefüllt)
  // ---------------------------------------------------------------
  // Felswand: zerklüfteter Block neben der Strasse
  // ---------------------------------------------------------------
  {
    const rndW = zufall(321);
    const pos = [], col = [], uv = [], idx = [];
    const cF = new THREE.Color(f.fels), cD = new THREE.Color(f.felsDunkel);
    let reiheVorher = -1;
    const PRO = 5; // Punkte pro Querschnitt
    // Querschnitte merken (M3a.3): Daran prüft die Kollision die echte, sichtbare Wandfläche
    wandQuer = new Float32Array(strecke.anzahl * PRO * 2).fill(NaN);
    for (let i = 0; i < strecke.anzahl; i += 2) {
      const ws = strecke.wandSeite[i];
      if (!ws) { reiheVorher = -1; continue; }
      const st = strecke.wandStaerke[i];
      const H = fw.hoehe * (0.85 + rndW() * 0.3);
      const j1 = (rndW() - 0.5) * 0.8, j2 = (rndW() - 0.5) * 1.4, j3 = (rndW() - 0.5) * 2;
      const querschnitt = [
        [fw.abstand - 0.2, -1.5],
        [fw.abstand + 0.5 + j1, mische(-2, H * 0.45, st)],
        [fw.abstand + 1.5 + j2, mische(-2, H, st)],
        [fw.abstand + 6 + j3, mische(-2, H + 2.5 + j3, st)],
        [22, -4],
      ];
      const ox = -strecke.tz[i] * ws, oz = strecke.tx[i] * ws; // nach aussen (zur Wand)
      const basisIdx = pos.length / 3;
      querschnitt.forEach(([l, y], c) => { wandQuer[(i * PRO + c) * 2] = l; wandQuer[(i * PRO + c) * 2 + 1] = y; });
      for (const [l, y] of querschnitt) {
        pos.push(strecke.px[i] + ox * l, strecke.py[i] + y, strecke.pz[i] + oz * l);
        const c = (rndW() < 0.5 ? cF : cD).clone().multiplyScalar(0.9 + rndW() * 0.2);
        col.push(c.r, c.g, c.b);
        uv.push(strecke.s[i] / 5, y / 5);
      }
      if (reiheVorher >= 0) {
        for (let c = 0; c < PRO - 1; c++) {
          const a = reiheVorher + c, b = a + 1, cc = basisIdx + c, d = cc + 1;
          idx.push(a, b, cc, b, d, cc);
        }
      }
      reiheVorher = basisIdx;
    }
    if (idx.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: koernung, flatShading: true, side: THREE.DoubleSide });
      welt.gelaendeMaterialien.push(mat); // M13a
      welt.felswandMesh = alsBoden(new THREE.Mesh(geo, mat));
      szene.add(welt.felswandMesh);
    }
  }

  // Sichtbare Felswand-Fläche (M3a.3): Wie weit neben der Strassenmitte steht die Wand in der
  // Höhe y (Meter über der Strasse)? q = Ergebnis von strecke.abfrage für den Punkt, um den es geht.
  // Ergebnis: Abstand von der Mitte auf der Wandseite, oder Infinity (dort keine Wand in dieser Höhe).
  // Rechnet mit denselben Querschnitten und Dreiecken wie das Mesh (alle 2 m ein Querschnitt;
  // dazwischen hat jedes Viereck eine schräge Kante, darum kommt je Feld ein Punkt dazu).
  const wandSchritt = strecke.s[1] - strecke.s[0];
  const qm = new Float32Array(18);
  welt.wandKante = function (q, y) {
    if (!wandQuer || !q.wandSeite) return Infinity;
    const ic = begrenze(q.i + (q.s - strecke.s[q.i]) / wandSchritt, 0, strecke.anzahl - 1);
    const r0 = Math.floor(ic / 2) * 2, r1 = Math.min(r0 + 2, strecke.anzahl - 1), f = (ic - r0) / 2;
    if (Number.isNaN(wandQuer[r0 * 10]) || (f > 0 && Number.isNaN(wandQuer[r1 * 10]))) return Infinity;
    if (strecke.wandSeite[r0] !== q.wandSeite || strecke.wandSeite[r1] !== q.wandSeite) return Infinity;
    // Querschnitt an dieser Stelle: abwechselnd Punkt auf der Längskante und auf der schrägen Kante
    const A = r0 * 10, B = r1 * 10;
    for (let c = 0; c < 5; c++) {
      for (let k = 0; k < 2; k++) {
        qm[c * 4 + k] = wandQuer[A + c * 2 + k] + (wandQuer[B + c * 2 + k] - wandQuer[A + c * 2 + k]) * f;
        if (c < 4) qm[c * 4 + 2 + k] = wandQuer[A + c * 2 + 2 + k] * (1 - f) + wandQuer[B + c * 2 + k] * f;
      }
    }
    if (qm[1] >= y) return qm[0];
    // von der Strasse her: erste Stelle, wo die Wand die Höhe y erreicht
    for (let c = 0; c < 8; c++) {
      const la = qm[c * 2], ya = qm[c * 2 + 1], lb = qm[c * 2 + 2], yb = qm[c * 2 + 3];
      if (ya < y && yb >= y) return la + ((lb - la) * (y - ya)) / (yb - ya);
    }
    return Infinity;
  };

  // Felswand von oben gesehen (M5a.1): Wie hoch ist die Felsfläche an der Stelle (x, z)? Dieselben Dreiecke
  // wie das Mesh (Querschnitte alle 2 m), unabhängig davon, welcher Strassenpunkt der nächste ist (in Kurven
  // und an den Wand-Enden ist das oft nicht der, aus dem die Wand dort gebaut wurde).
  // Ergebnis: Höhe (Welt-y) der höchsten Felsfläche über diesem Punkt, oder -Infinity (dort ist kein Fels).
  const felsDreiecke = [];           // je Dreieck 9 Zahlen: x, y, z der drei Ecken
  if (wandQuer) {
    const PRO = 5, ecke = (i, c) => {
      const ws = strecke.wandSeite[i], l = wandQuer[(i * PRO + c) * 2], y = wandQuer[(i * PRO + c) * 2 + 1];
      return [strecke.px[i] - strecke.tz[i] * ws * l, strecke.py[i] + y, strecke.pz[i] + strecke.tx[i] * ws * l];
    };
    let vorher = -1;
    for (let i = 0; i < strecke.anzahl; i += 2) {
      if (!strecke.wandSeite[i]) { vorher = -1; continue; }
      if (vorher >= 0) {
        for (let c = 0; c < PRO - 1; c++) {
          const a = ecke(vorher, c), b = ecke(vorher, c + 1), cc = ecke(i, c), d = ecke(i, c + 1);
          felsDreiecke.push(...a, ...b, ...cc, ...b, ...d, ...cc);
        }
      }
      vorher = i;
    }
  }
  const felsD = Float32Array.from(felsDreiecke);
  // Raster (8 m) für die schnelle Suche: welche Dreiecke liegen (mit ihrem Rechteck) in welcher Zelle?
  const FZ = 8, felsZellen = new Map();
  for (let k = 0; k < felsD.length; k += 9) {
    const x0 = Math.floor(Math.min(felsD[k], felsD[k + 3], felsD[k + 6]) / FZ), x1 = Math.floor(Math.max(felsD[k], felsD[k + 3], felsD[k + 6]) / FZ);
    const z0 = Math.floor(Math.min(felsD[k + 2], felsD[k + 5], felsD[k + 8]) / FZ), z1 = Math.floor(Math.max(felsD[k + 2], felsD[k + 5], felsD[k + 8]) / FZ);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const key = cx * 100003 + cz;
        if (!felsZellen.has(key)) felsZellen.set(key, []);
        felsZellen.get(key).push(k);
      }
    }
  }
  welt.felsHoehe = function (x, z) {
    const liste = felsZellen.get(Math.floor(x / FZ) * 100003 + Math.floor(z / FZ));
    if (!liste) return -Infinity;
    let best = -Infinity;
    for (let n = 0; n < liste.length; n++) {
      const k = liste[n];
      const ax = felsD[k], az = felsD[k + 2], bx = felsD[k + 3], bz = felsD[k + 5], cx = felsD[k + 6], cz = felsD[k + 8];
      const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const y = u * felsD[k + 1] + v * felsD[k + 4] + (1 - u - v) * felsD[k + 7];
      if (y > best) best = y;
    }
    return best;
  };
  // Steht ein Objekt (Fuss bei x, z, Stamm-Radius r) im Fels? Ja, wenn an der Mitte oder rundherum am Stamm
  // die Felsfläche höher ist als das Gelände (dann steckt der Stamm im Fels und schaut oben heraus).
  // Auf dem Berg hinter der Wand (Gelände über der Felsfläche) steht es nicht im Fels.
  const STAMM = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.71, 0.71], [-0.71, 0.71], [0.71, -0.71], [-0.71, -0.71]];
  welt.imFels = function (x, z, r = 0) {
    if (WASSER.an && imWasser(WASSER, x, z, r)) return true; // M10b: im Wasser steht auch nichts
    if (TUNNEL && TUNNEL.drin(x, z, r + 1)) return true;
    if (SCHLUCHT && SCHLUCHT.frei(x, z, r)) return true; // M16b: in der Schlucht und am Rand auch nicht
    if (EIS.an && EIS.naheXZ(x, z)) { // M11a.1: auf dem Eissee (und knapp daneben) steht nichts
      strecke.abfrage(x, z, qe);
      if (EIS.bei(qe.s, qe.seite).see && EIS.bei(qe.s, qe.seite).draussen < r + CONFIG.eissee.freiRand) return true;
    }
    if (!felsZellen.size) return false;
    const toleranz = CONFIG.felswand.imFelsToleranz;
    for (const [a, b] of STAMM) {
      const px = x + a * r, pz = z + b * r;
      const fels = welt.felsHoehe(px, pz);
      if (fels > -Infinity && fels > welt.gelaendeHoehe(px, pz) + toleranz) return true;
      if (r === 0) break;
    }
    return false;
  };

  // ---------------------------------------------------------------
  // Hintergrundberge: Kranz aus Low-Poly-Bergen mit Schneekappen
  // ---------------------------------------------------------------
  // (M13a: als Funktion, damit js/tageszeit.js die Farben je Tageszeit neu rechnen kann; die Form bleibt immer gleich:
  // f, nebel, b = umgebung.farben, .nebel, .berge der Tageszeit; b.glut = Alpenglühen { farbe, ab, staerke } auf den Gipfeln)
  function rechneBerge(f, nebel, b) {
    const cGlut = b.glut ? new THREE.Color(b.glut.farbe) : null;
    const rndB = zufall(b.seed);
    const pos = [], col = [], dunst = [];
    const cFels = new THREE.Color(f.bergFels), cSchnee = new THREE.Color(f.schnee), cFuss = new THREE.Color(f.bergFuss);
    // M11a.1 (nur wenn die Streckendatei es will, Gletscher): Schnee in mehreren Weisstönen, Fels-Flecken im Schnee,
    // blaue Gletscherzungen, Gipfelkreuz. Eigener Zufall (rndX), damit die Berge der Alpen und Finnlands gleich bleiben
    const X = b.extra || null, rndX = zufall((b.seed || 1) + 991);
    const cSchneeStufen = X && X.schneeStufen ? X.schneeStufen.map((c) => new THREE.Color(c)) : null;
    const cEis = X && X.eis ? new THREE.Color(X.eis) : null;
    let zunge = null; // (Richtung der Gletscherzunge des gerade gebauten Bergs, sonst null)
    // Wie viel Dunst auf einem Punkt liegt: oben wenig, zum Fuss hin mehr.
    // Wird erst nach dem Licht beigemischt (wie der Nebel auf dem Gelände),
    // darum hat der Bergfuss genau die Farbe des fernen Geländes.
    const dunstAnteil = (y, H) => begrenze(nebel.bergDunst + nebel.bergDunstUnten * (1 - y / H), 0, nebel.maxDichte);
    // Ein Berg: Ringe von unten nach oben, oben eine Spitze
    function berg(cx, cz, H, fuss) {
      const seiten = 6 + Math.floor(rndB() * 3);
      const ringe = [
        { y: -120, r: fuss },
        { y: H * (0.3 + rndB() * 0.1), r: fuss * (0.55 + rndB() * 0.1) },
        { y: H * (0.62 + rndB() * 0.1), r: fuss * (0.26 + rndB() * 0.08) },
      ];
      const dreh = rndB() * Math.PI;
      const ringPunkte = ringe.map((ring) => {
        const p = [];
        for (let k = 0; k < seiten; k++) {
          const w = dreh + (k / seiten) * Math.PI * 2 + (rndB() - 0.5) * 0.4;
          const rr = ring.r * (0.7 + rndB() * 0.55);
          p.push(new THREE.Vector3(cx + Math.cos(w) * rr, ring.y + (rndB() - 0.5) * H * 0.1, cz + Math.sin(w) * rr));
        }
        return p;
      });
      const gipfel = new THREE.Vector3(cx + (rndB() - 0.5) * fuss * 0.25, H, cz + (rndB() - 0.5) * fuss * 0.25);
      const schneeY = H * b.schneeAb;
      const dreieck = (a, bb, c) => {
        pos.push(a.x, a.y, a.z, bb.x, bb.y, bb.z, c.x, c.y, c.z);
        const my = (a.y + bb.y + c.y) / 3;
        const maxY = Math.max(a.y, bb.y, c.y);
        let schnee = my > schneeY + (rndB() - 0.5) * H * 0.15 || (maxY >= H - 1 && rndB() < 0.8);
        // unten bewaldet (grün), nach oben Fels
        let farbe = schnee
          ? cSchnee.clone().multiplyScalar(1.35) // Schnee soll leuchten
          : cFuss.clone().lerp(cFels, glatt(0, b.fussBis, my / H)).multiplyScalar(0.8 + rndB() * 0.3);
        if (X) {
          const mx = (a.x + bb.x + c.x) / 3, mz = (a.z + bb.z + c.z) / 3;
          // Gletscherzunge: unterhalb der Schneegrenze, auf der Seite zur Strecke hin, blau (mit hellen Spalten-Streifen)
          let istZunge = false;
          if (zunge && !schnee && my < schneeY) {
            let d = Math.atan2(mz - zunge.cz, mx - zunge.cx) - zunge.w; d = Math.atan2(Math.sin(d), Math.cos(d));
            if (Math.abs(d) < zunge.breite * (0.6 + 0.4 * (my + 120) / (schneeY + 120))) { farbe = cEis.clone().multiplyScalar(0.95 + rndX() * 0.2); schnee = true; istZunge = true; }
          }
          if (schnee && cSchneeStufen && !istZunge) {
            // Schnee: oben am hellsten, darunter zwei Stufen grauer/bläulicher; ab und zu dunkler Fels als Kontrast
            const stufe = my > H * 0.78 ? 0 : my > H * 0.55 ? 1 : 2;
            farbe = rndX() < (X.felsImSchnee || 0) && maxY < H - 1 ? cFels.clone().multiplyScalar(0.75) : cSchneeStufen[stufe].clone().multiplyScalar(1.3);
          }
        }
        if (cGlut) { // M13a: Alpenglühen, nach oben stärker (Helligkeit der Fläche bleibt)
          const hell = Math.max(farbe.r, farbe.g, farbe.b), a = b.glut.staerke * glatt(b.glut.ab[0], b.glut.ab[1], my / H);
          farbe.r += (cGlut.r * hell * b.glut.hell - farbe.r) * a; farbe.g += (cGlut.g * hell * b.glut.hell - farbe.g) * a; farbe.b += (cGlut.b * hell * b.glut.hell - farbe.b) * a;
        }
        for (let k = 0; k < 3; k++) col.push(farbe.r, farbe.g, farbe.b);
        // Schnee bekommt weniger Dunst, damit die Gipfel weiss bleiben
        for (const p of [a, bb, c]) dunst.push(dunstAnteil(p.y, H) * (schnee ? nebel.bergSchnee ?? 0.3 : 1));
      };
      for (let ri = 0; ri < ringPunkte.length; ri++) {
        const unten = ringPunkte[ri], oben = ringPunkte[ri + 1];
        for (let k = 0; k < seiten; k++) {
          const k2 = (k + 1) % seiten;
          if (oben) {
            dreieck(unten[k], oben[k], unten[k2]);
            dreieck(unten[k2], oben[k], oben[k2]);
          } else {
            dreieck(unten[k], gipfel, unten[k2]);
          }
        }
      }
    }
    // M16a: Tafelberg (berge.form 'tafel', Sierra Seca): Schutthang, senkrechte Felsbänder in wechselnden Farben, flaches Dach
    function tafel(cx, cz, H, fuss) {
      const n = 11 + Math.floor(rndB() * 5), dreh = rndB() * Math.PI, lang = 1 + rndB() * 0.9, w0 = rndB() * Math.PI, k1 = Math.cos(w0), k2 = Math.sin(w0), rr = Array.from({ length: n }, () => 0.78 + rndB() * 0.34);
      const stufen = [[-120, 1.7, 0], [H * 0.16, 1.32, 0], [H * 0.5, 1.02, 0.25], [H * 0.53, 0.97, 1], [H * 0.7, 0.95, 0.72], [H * 0.72, 0.9, 1.1], [H * 0.9, 0.88, 0.8], [H, 0.84, 1.15]];
      const ring = stufen.map(([y, f]) => rr.map((q, k) => { const w = dreh + (k / n) * Math.PI * 2, a = Math.cos(w) * fuss * f * q * lang, b = Math.sin(w) * fuss * f * q; return [cx + a * k1 - b * k2, y, cz + a * k2 + b * k1]; }));
      const flaeche = (P, hell, dach) => {
        const y = (P[0][1] + P[1][1] + P[2][1]) / 3, farbe = dach ? cSchnee.clone() : cFuss.clone().lerp(cFels, glatt(0.1, b.fussBis, y / H)).multiplyScalar(hell * (0.92 + rndB() * 0.16));
        if (cGlut) { const h2 = Math.max(farbe.r, farbe.g, farbe.b), a = b.glut.staerke * glatt(b.glut.ab[0], b.glut.ab[1], y / H); farbe.r += (cGlut.r * h2 * b.glut.hell - farbe.r) * a; farbe.g += (cGlut.g * h2 * b.glut.hell - farbe.g) * a; farbe.b += (cGlut.b * h2 * b.glut.hell - farbe.b) * a; }
        for (const p of P) { pos.push(...p); col.push(farbe.r, farbe.g, farbe.b); dunst.push(dunstAnteil(p[1], H)); }
      };
      for (let j = 0; j + 1 < ring.length; j++) for (let k = 0; k < n; k++) { const a = ring[j][k], c = ring[j][(k + 1) % n], d = ring[j + 1][(k + 1) % n], e = ring[j + 1][k], h = stufen[j + 1][2] || 0.95; flaeche([a, e, c], h); flaeche([c, e, d], h); }
      const top = ring[ring.length - 1], m = [cx, H * 1.005, cz]; for (let k = 0; k < n; k++) flaeche([top[k], m, top[(k + 1) % n]], 1, true);
    }
    // zwei Reihen: hinten hohe Gipfel, vorne niedrigere Vorberge
    // Abstand vom Streckenmittelpunkt: wächst mit der Grösse der Strecke,
    // damit die Berge immer hinter dem Gelände stehen
    const basisR = ausdehnung + g.aussenRand * 1.45;
    // M11a.1: Reihen aus der Streckendatei (berge.reihen [{ r, h, n }], z. B. Gletscher: 4 Reihen = Talkessel); sonst zwei
    const reihen = b.reihen ? b.reihen.map((x) => ({ r: x.r, h: x.h, n: x.n })) : [{ r: 1, h: 1, n: b.anzahl }, { r: 0.8, h: 0.55, n: Math.round(b.anzahl * 0.7) }];
    const gipfel = []; // (Gipfel aller Berge der vordersten Reihe, für das Gipfelkreuz)
    reihen.forEach((reihe, ri) => {
      for (let n = 0; n < reihe.n; n++) {
        const winkel = (n / reihe.n) * Math.PI * 2 + (rndB() - 0.5) * 0.12;
        const r = (basisR + mische(b.abstand[0], b.abstand[1], rndB())) * reihe.r;
        // grössere Entfernung = etwas höhere Berge (damit sie gleich gross wirken)
        const H = mische(b.hoehe[0], b.hoehe[1], rndB()) * reihe.h * (r / reihe.r / b.bezugsAbstand);
        const cx = mitte.x + Math.cos(winkel) * r, cz = mitte.z + Math.sin(winkel) * r;
        // M11a.1: jeder zungeAlle-te Berg der vorderen Reihen bekommt eine Gletscherzunge zur Strecke hin
        zunge = X && cEis && X.zungeAlle && ri >= reihen.length - 2 && n % X.zungeAlle === 1 ? { cx, cz, w: Math.atan2(mitte.z - cz, mitte.x - cx), breite: 0.55 + rndX() * 0.3 } : null;
        const n0 = pos.length / 3;
        if (b.form === 'tafel') tafel(cx, cz, H, H * (0.8 + rndB() * 1.1)); else berg(cx, cz, H, H * (0.75 + rndB() * 0.35));
        if (X && ri === reihen.length - 1) {
          let top = n0; for (let k = n0 + 1; k < pos.length / 3; k++) if (pos[k * 3 + 1] > pos[top * 3 + 1]) top = k; // (höchster Punkt)
          gipfel.push({ x: pos[top * 3], y: pos[top * 3 + 1], z: pos[top * 3 + 2] });
        }
      }
    });
    zunge = null;
    welt.berge = { ...welt.berge, reihen: reihen.length, anzahl: reihen.reduce((a, x) => a + x.n, 0) }; // (für Tests)
    // M11a.1: Gipfelkreuz auf dem Gipfel der vordersten Reihe, der dem Ziel am nächsten ist (dunkles Holz, zwei gekreuzte
    // Flächen, von allen Seiten sichtbar; gross, weil der Berg weit weg ist)
    if (X && X.gipfelkreuz && gipfel.length) {
      const zl = strecke.punktBei(strecke.zielS ?? strecke.laenge);
      const gp = gipfel.reduce((m, p) => (!m || (p.x - zl.x) ** 2 + (p.z - zl.z) ** 2 < (m.x - zl.x) ** 2 + (m.z - zl.z) ** 2 ? p : m), null);
      const K = X.gipfelkreuz, cK = new THREE.Color(K.farbe);
      welt.gipfelkreuz = { x: gp.x, y: gp.y, z: gp.z, hoehe: K.hoehe };
      const balken = (y0, y1, b2, quer) => {
        for (const [dx, dz] of [[1, 0], [0, 1]]) {
          const ox = quer ? dx * quer : dx * b2, oz = quer ? dz * quer : dz * b2;
          const P = [[gp.x - ox, y0, gp.z - oz], [gp.x + ox, y0, gp.z + oz], [gp.x + ox, y1, gp.z + oz], [gp.x - ox, y1, gp.z - oz]];
          for (const [i0, i1, i2] of [[0, 1, 2], [0, 2, 3]]) {
            for (const k of [i0, i1, i2]) { pos.push(...P[k]); col.push(cK.r, cK.g, cK.b); dunst.push(nebel.bergDunst * 0.5); }
          }
        }
      };
      balken(gp.y - 2, gp.y + K.hoehe, K.dicke / 2, 0);                                        // Stamm
      balken(gp.y + K.hoehe * 0.62, gp.y + K.hoehe * 0.62 + K.dicke, 0, K.hoehe * 0.32);         // Querbalken
    }
    return { pos, col, dunst };
  }
  {
    const { pos, col, dunst } = rechneBerge(f, CONFIG.nebel, CONFIG.berge);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aDunst', new THREE.Float32BufferAttribute(dunst, 1));
    geo.computeVertexNormals();
    // Statt des normalen Nebels (die Berge sind zu weit weg, sie wären ganz im
    // Dunst) eigener Dunst pro Punkt, in derselben Nebelfarbe.
    // M13a: zwei Materialien: eins wie bis 0.12b (heutiger Look, bit-gleiche Rechnung) und eins mit eigener Stärke für Sonne und
    // Umgebungslicht auf den Bergen (Alpenglühen: Gipfel hell, Tal im Schatten)
    const uBerg = { value: new THREE.Vector2(1, 1) };
    const bergMaterial = (eigenesLicht) => {
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: true, side: THREE.DoubleSide });
      mat.customProgramCacheKey = () => `berge-${eigenesLicht}`;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uBerg = uBerg;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float aDunst;\nvarying float vDunst;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunst = aDunst;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vDunst;\nuniform vec2 uBerg;')
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${eigenesLicht ? '\nreflectedLight.directDiffuse *= uBerg.x; reflectedLight.indirectDiffuse *= uBerg.y;' : ''}`)
          .replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, vDunst);');
      };
      return mat;
    };
    const matHeute = bergMaterial(false), matZeit = bergMaterial(true);
    const berge = new THREE.Mesh(geo, matHeute);
    berge.frustumCulled = false;
    szene.add(berge);
    welt.bergMaterialien = [matHeute, matZeit]; // (M13b: beide beim Laden vorbereiten)
    welt.berge.mesh = berge; // M11b (nur Tests: Bildzeit ohne Berge)
    // M13a: Farben, Dunst und Licht einer Tageszeit (satz: siehe js/tageszeit.js)
    welt.bergeFaerben = (satz) => {
      const neu = rechneBerge(satz.farben, satz.nebel, satz.berge);
      geo.attributes.color.array.set(neu.col); geo.attributes.color.needsUpdate = true;
      geo.attributes.aDunst.array.set(neu.dunst); geo.attributes.aDunst.needsUpdate = true;
      if (satz.berge.licht) uBerg.value.set(...satz.berge.licht);
      berge.material = satz.berge.licht ? matZeit : matHeute;
    };
  }

  // ---------------------------------------------------------------
  // Himmel: Kuppel mit Farbverlauf (Dunst unten, Blau oben)
  // ---------------------------------------------------------------
  {
    const geo = new THREE.SphereGeometry(CONFIG.kamera.sichtweite * 0.8, 24, 16);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    // M13a: f = Farben der Tageszeit; himmelMitte (freiwillig) = Farbband dazwischen, himmelGlut (freiwillig) = Schein um die Sonne
    const faerbeHimmel = (f, sonne) => {
      const oben = new THREE.Color(f.himmelOben), dunst = new THREE.Color(f.dunst), c = new THREE.Color();
      const mitte = f.himmelMitte ? new THREE.Color(f.himmelMitte) : null, glut = f.himmelGlut ? new THREE.Color(f.himmelGlut) : null;
      const R = CONFIG.kamera.sichtweite * 0.8, sl = Math.hypot(sonne[0], sonne[2]) || 1;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / (CONFIG.kamera.sichtweite * 0.8), t = Math.pow(glatt(-0.02, 0.45, y), 0.7);
        if (mitte) { if (t < 0.45) c.copy(dunst).lerp(mitte, t / 0.45); else c.copy(mitte).lerp(oben, (t - 0.45) / 0.55); } else c.copy(dunst).lerp(oben, t);
        if (glut) { const zu = Math.max(0, (p.getX(i) * sonne[0] + p.getZ(i) * sonne[2]) / (R * sl)); c.lerp(glut, 0.85 * Math.pow(zu, 2.5) * (1 - glatt(0.02, 0.42, y))); }
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
    };
    faerbeHimmel(f, CONFIG.licht.sonneRichtung);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    welt.himmelFaerben = (satz) => { faerbeHimmel(satz.farben, satz.licht.sonneRichtung); geo.attributes.color.needsUpdate = true; };
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
    mat.userData.eigen = true; // (M13a: js/tageszeit.js färbt den Himmel über welt.himmelFaerben)
    const himmel = new THREE.Mesh(geo, mat);
    himmel.renderOrder = -1;
    himmel.frustumCulled = false;
    szene.add(himmel);
    welt.himmel = himmel;
  }

  // ---------------------------------------------------------------
  // Boden unter dem Auto: Strasse genau, sonst Gelände
  // ---------------------------------------------------------------
  // Seit M3a: Etappe (Asphalt oder Schotter je Abschnitt), Stummel (Asphalt) und die
  // abgerundeten Ecken der Einfahrten (Schotter). Asphalt geht vor Schotter vor Bankett.
  // Seit M3c auch die Verlängerungen an Start und Ziel (Asphalt statt Gras hinter dem Strassenende).
  const qb = {}, qs2 = {};
  const nahAst = (x, z) => aeste.some((ast) => x > ast.box.minX - aussen && x < ast.box.maxX + aussen && z > ast.box.minZ - aussen && z < ast.box.maxZ + aussen);
  // Etappe bis ganz ans Ende (mit Verlängerung lückenlos, sonst wie früher 0.5 m davor Gras)
  const sMin = netz && netz.ende && netz.ende('start') ? -0.05 : 0.5;
  const sMax = strecke.laenge - (netz && netz.ende && netz.ende('ziel') ? -0.05 : 0.5);
  // M11a.1: neben der Strasse Tiefschnee statt Gras (Streckendatei strassenrand.tiefschnee, nur Gletscher)
  // M16a: oder Tiefsand (strassenrand.tiefsand, Sierra Seca)
  const RAND_ART = CONFIG.strassenrand.tiefschnee ? 'tiefschnee' : CONFIG.strassenrand.tiefsand ? 'tiefsand' : 'gras';
  welt.bodenBei = function (x, z, abfrage) {
    const a = abfrage || strecke.abfrage(x, z, qb);
    let art = null, h = 0, rang = 9;
    const seite = Math.abs(a.seite);
    if (a.abstand <= aussen && a.s > sMin && a.s < sMax) {
      const belag = netz ? netz.belag[a.i] : 'asphalt';
      const hb = netz ? netz.halbBei(a.s) : halb;
      if (seite <= hb) { art = belag; h = a.h; rang = belag === 'asphalt' ? 0 : 1; } else if (seite <= hb + s.bankett) {
        art = 'bankett'; h = a.h - ((seite - hb) / s.bankett) * 0.35; rang = 2;
      }
    }
    if (rang > 0 && nahAst(x, z)) {
      for (const ast of aeste) {
        const w = netz.stummelAbfrage(ast, x, z, aussen, qs2);
        if (!w || w.s < 0 || w.s > ast.laenge) continue;
        const ws = Math.abs(w.seite);
        if (ws <= ast.halb) { art = 'asphalt'; h = w.h; rang = 0; break; }
        if (ws <= ast.halb + s.bankett && rang > 2) { art = 'bankett'; h = w.h - ((ws - ast.halb) / s.bankett) * 0.35; rang = 2; }
      }
      if (rang > 1) {
        const e = netz.inEcke(x, z);
        if (e) { art = e.ast.nebenweg.belag || 'schotter'; h = e.h; rang = 1; }
      }
    }
    // M11a.1: auf dem Eissee (neben der Fahrbahn, auch statt Bankett) ist überall Eis auf Strassenhöhe
    if (EIS.an && rang > 1 && EIS.bei(a.s, a.seite).see && EIS.bei(a.s, a.seite).rho <= 1) return { h: a.h, art: 'eis' };
    if (art) return { h, art };
    return { h: welt.gelaendeHoehe(x, z), art: RAND_ART };
  };

  return welt;
}
