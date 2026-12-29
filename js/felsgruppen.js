// Felsgruppen (Meilenstein 11c.1, Streckendatei "felsgruppen"): grosse, eingeschneite Felsbrocken im Gelände.
// Wozu: Hinter (und in) einer Felsgruppe tauchen Skifahrer auf und verschwinden wieder (js/querung.js, js/skipiste.js),
// damit man nie sieht, wie eine Figur aus dem Nichts erscheint. Der Hauptbrocken ist so gross, dass eine Figur in seiner
// Mitte ganz verdeckt ist. Dazu 2 bis 3 kleinere Brocken. Kollision wie ein Findling (Kreis am Boden).
// Eigene Zufallsfolge (seed je Gruppe): alle anderen Objekte der Strecke bleiben, wo sie waren.
// Eintrag: { s, seite, lat, hoehe?, seed? } (Streckenmeter, Seite −1 links / +1 rechts, Abstand zur Strassenmitte,
// Höhe des Hauptbrockens; fehlt = config.js felsgruppen.hoehe). Ohne Feld (Alpen, Finnland): nichts.
// M12a.1: art 'schnee' = Schneehaufen (zusammengeschoben, breiter und flacher, ganz weiss) statt Fels; dient wie die Felsgruppe
// als Versteck der wartenden Skifahrer nahe an der Strasse. breite/neben je Eintrag möglich.
// M16a: art 'rot' = rote Felsblöcke der Sierra Seca (config.js felsgruppen.rot), oben von der Sonne ausgebleicht.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { zufall } from './util.js';

const LISTE = (STRECKE && STRECKE.felsgruppen) || [];
export const felsgruppenAn = LISTE.length > 0;

// Mitte einer Felsgruppe (für Skifahrer-Wege und Tests)
export function felsgruppenOrte(strecke) {
  return LISTE.map((e) => {
    const p = strecke.punktBei(e.s);
    return { x: p.x - p.tz * e.seite * e.lat, z: p.z + p.tx * e.seite * e.lat, hoehe: e.hoehe ?? CONFIG.felsgruppen.hoehe, e };
  });
}

export function baueFelsgruppen(szene, strecke, welt) {
  const C = CONFIG.felsgruppen;
  if (!felsgruppenAn || !C) return { an: false, orte: [], hindernisse: [], mesh: null };
  const orte = felsgruppenOrte(strecke);
  const pos = [], col = [];
  const fels = [new THREE.Color(C.fels[0]), new THREE.Color(C.fels[1]), new THREE.Color(C.fels[2])];
  const schnee = new THREE.Color(C.schnee), schneeSchatten = new THREE.Color(C.schneeSchatten), schneeTief = new THREE.Color(C.schneeTief);
  const hindernisse = [];
  // ein Brocken: drei unregelmässige Ringe und eine Spitze (wie die Findlinge in js/leben.js), Mitte unten m
  const ROT = C.rot.map((c) => new THREE.Color(c)), hellRot = new THREE.Color(C.rotOben);
  const brocken = (rnd, mx, my, mz, r, h, nurSchnee = false, rot = false) => {
    const n = 7, w0 = rnd() * Math.PI * 2;
    const ring = (rr, y, dw) => Array.from({ length: n }, (_, k) => {
      const w = w0 + dw + (k / n) * Math.PI * 2, f = rr * (0.85 + rnd() * 0.3);
      return [mx + Math.cos(w) * f, my + y, mz + Math.sin(w) * f * 0.9];
    });
    const R = [ring(r * 0.9, -0.6, 0), ring(r, h * 0.38, 0.4), ring(r * 0.62, h * 0.78, 0.15)];
    // unterster Ring bis ins Gelände (am Steilhang sonst eine Lücke unter dem Brocken)
    for (const p of R[0]) p[1] = Math.min(p[1], welt.gelaendeHoehe(p[0], p[2]) - 0.4);
    const top = [mx + (rnd() - 0.5) * r * 0.3, my + h, mz + (rnd() - 0.5) * r * 0.3];
    const flaeche = (a, b, c) => {
      // Farbe nach der Neigung: flach = Schnee (oben), steil = Fels (dunkler, wenn er nach Norden schaut)
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      // nach aussen zeigen lassen (von der Mitte des Brockens weg), sonst wäre die Fläche von aussen unsichtbar
      const mx2 = (a[0] + b[0] + c[0]) / 3 - mx, my2 = (a[1] + b[1] + c[1]) / 3 - (my + h * 0.35), mz2 = (a[2] + b[2] + c[2]) / 3 - mz;
      const innen = nx * mx2 + ny * my2 + nz * mz2 < 0;
      if (innen) { nx = -nx; ny = -ny; nz = -nz; }
      const f = rot ? (ny > C.schneeAb ? hellRot : ROT[Math.floor(rnd() * 3)]) : nurSchnee ? (ny > C.schneeAb ? schnee : nz > 0 ? schneeSchatten : schneeTief) : ny > C.schneeAb ? (nz > 0.3 ? schneeSchatten : schnee) : fels[Math.floor(rnd() * 3)];
      for (const p of innen ? [a, c, b] : [a, b, c]) { pos.push(p[0], p[1], p[2]); col.push(f.r, f.g, f.b); }
    };
    for (let j = 0; j < 2; j++) for (let k = 0; k < n; k++) {
      const a = R[j][k], b = R[j][(k + 1) % n], c = R[j + 1][(k + 1) % n], d = R[j + 1][k];
      flaeche(a, b, c); flaeche(a, c, d);
    }
    for (let k = 0; k < n; k++) flaeche(R[2][k], R[2][(k + 1) % n], top);
  };
  for (const o of orte) {
    const rnd = zufall(o.e.seed ?? Math.round(o.e.s * 7 + 13));
    const weiss = o.e.art === 'schnee', rot = o.e.art === 'rot', B = o.e.breite ?? C.breite, h = o.hoehe, r = h * B;
    brocken(rnd, o.x, welt.gelaendeHoehe(o.x, o.z), o.z, r, h, weiss, rot);
    hindernisse.push({ x: o.x, z: o.z, r: r * 0.8, art: 'findling' });
    // kleinere Brocken rundherum (angelehnt)
    for (let k = 0; k < (o.e.neben ?? C.neben); k++) {
      const w = rnd() * Math.PI * 2, d = r * (0.75 + rnd() * 0.25), hk = h * (0.35 + rnd() * 0.25), rk = hk * B;
      const x = o.x + Math.cos(w) * d, z = o.z + Math.sin(w) * d;
      brocken(rnd, x, welt.gelaendeHoehe(x, z), z, rk, hk, weiss, rot);
      hindernisse.push({ x, z, r: rk * 0.8, art: 'findling' });
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  szene.add(mesh);
  return { an: true, orte, hindernisse, mesh, dreiecke: pos.length / 9 };
}
