// Räder der Autos (M15b): Reifen und Felge je Auto (js/autos/<id>.js, raeder.felge). Die Felge gehört zum Auto, nicht zum Lack.
// Textur N x N Punkte: oben links die Scheibe mit Speichen, oben rechts dieselbe verwischt (für hohes Tempo), darunter Lauffläche und dunkle Felder.
// felge: { art, n, farbe, hell, dunkel, loch, nabe, breit }
//   art: 'stern' (n breite Speichen, nach aussen breiter), 'speichen' (n schmale), 'doppel' (n Paare), 'loecher' (Scheibe mit n Löchern am Rand)
//   breit = Breite der Speichen bzw. Grösse der Löcher (0 bis 1)
import * as THREE from 'three';
import { CONFIG } from './config.js';

const N = 96, H = N / 2; // Scheibe H x H Punkte
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Farbe eines Punktes auf der Felge: q = Abstand von der Mitte (0 bis 1 = Felgenrand), w = Winkel
function felgeFarbe(f, q, w) {
  if (q > 0.86) return f.hell; // Horn
  if (q > 0.78) return f.dunkel;
  if (q < 0.13) return f.nabe;
  const t = ((w * f.n / (2 * Math.PI)) % 1 + 1) % 1, a = Math.abs(t - 0.5) * 2; // a: 0 = Mitte einer Speiche, 1 = Mitte der Lücke
  const bogen = (Math.PI * 2 / f.n) * q; // Länge eines Abschnitts an dieser Stelle (in Felgenradien)
  if (f.art === 'loecher') {
    const ab = Math.hypot(q - 0.6, (1 - a) * 0.5 * bogen); if (ab < f.breit) return f.loch; if (ab < f.breit + 0.05) return f.dunkel;
    if (q < 0.34 && q > 0.27) return f.dunkel;
    return q < 0.27 ? f.hell : f.farbe;
  }
  if (q < 0.27) return q > 0.2 ? f.dunkel : f.farbe;
  let b; const halb = f.art === 'stern' ? f.breit * (0.1 + 0.36 * q) : f.breit * 0.5; // halbe Speichenbreite an dieser Stelle
  if (f.art === 'doppel') b = Math.min(Math.abs(a * 0.5 * bogen - 0.11), 9) < f.breit * 0.5 ? 0 : 1;
  else b = a * 0.5 * bogen < halb ? 0 : 1;
  if (b === 0) return a * 0.5 * bogen < 0.04 ? f.hell : f.farbe;
  const rand = f.art === 'doppel' ? Math.abs(a * 0.5 * bogen - 0.11) < f.breit * 0.5 + 0.05 : a * 0.5 * bogen < halb + 0.045;
  return rand ? f.dunkel : f.loch;
}
const mische = (liste) => { const c = [0, 0, 0]; for (const h of liste) { const n = parseInt(h.slice(1), 16); c[0] += n >> 16; c[1] += (n >> 8) & 255; c[2] += n & 255; } return `rgb(${c.map((x) => Math.round(x / liste.length)).join(',')})`; };

export function maleRad(leinwand, r) {
  leinwand.width = leinwand.height = N;
  const ctx = leinwand.getContext('2d'), F = CONFIG.autoOptik.farben, f = r.felge || { art: 'stern', n: r.speichen || 5, farbe: '#c9ccd0', hell: '#e4e6e8', dunkel: '#6a6d72', loch: '#1b1c1f', nabe: '#2a2c30', breit: 0.5 }, anteil = r.felgeRadius / r.radius, wisch = new Map();
  for (const x0 of [0, H]) for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
    const dx = x + 0.5 - H / 2, dy = y + 0.5 - H / 2, d = Math.hypot(dx, dy) / (H / 2), w = Math.atan2(dy, dx), q = d / anteil; let c;
    if (d > 0.93) c = F.reifen; else if (q > 1.04) c = Math.abs(d - (anteil + 1) / 2) < 0.03 ? F.reifenFlanke : F.reifenSeite; else if (q > 1) c = F.reifen;
    else if (x0) { const k = Math.round(q * 24); if (!wisch.has(k)) wisch.set(k, mische(Array.from({ length: 60 }, (_, i) => felgeFarbe(f, k / 24, i / 60 * Math.PI * 2)))); c = wisch.get(k); } else c = felgeFarbe(f, q, w);
    ctx.fillStyle = c; ctx.fillRect(x0 + x, y, 1, 1);
  }
  // Lauffläche: grobe Blöcke
  for (let y = H; y < H * 1.5; y++) for (let x = 0; x < N; x++) { const v = (y - H) / (H * 0.5), rand = v < 0.07 || v > 0.93, block = ((x >> 2) + (v > 0.5 ? 1 : 0)) % 2 === 0 && v > 0.12 && v < 0.88 && Math.abs(v - 0.5) > 0.05; ctx.fillStyle = rand ? F.reifenSeite : block ? F.reifenProfil : F.reifen; ctx.fillRect(x, y, 1, 1); }
  ctx.fillStyle = F.reifen; ctx.fillRect(0, H * 1.5, N / 8, N / 8); ctx.fillStyle = f.dunkel; ctx.fillRect(N / 8, H * 1.5, N / 8, N / 8); // Innenseite, Felgenwand
}

// Ein Rad (links, Aussenseite +x); rechts wird gespiegelt. felgeTiefe = so weit liegt die Felge hinter der Flanke, nabe = so weit steht ihre Mitte wieder vor
export function radGeometrie(r, { dreieck, viereck, sammler, fertig }) {
  const s = sammler(), n = r.segmente, R = r.radius, rf = r.felgeRadius, h = r.breite / 2, tief = r.felgeTiefe, mitte = h - tief + (r.nabeVor || 0), P = (x, rad, w) => [x, rad * Math.sin(w), rad * Math.cos(w)];
  const uvS = (p) => { const rad = Math.hypot(p[1], p[2]), w = Math.atan2(p[1], p[2]); return [0.25 + 0.25 * (rad / R) * Math.cos(w), 0.75 + 0.25 * (rad / R) * Math.sin(w)]; }, feld = (u, v) => () => [u, v];
  for (let k = 0; k < n; k++) { // (um eine Viertelumdrehung versetzt: oben und unten liegt eine Ecke, das Rad ist genau 2 x Radius hoch)
    const w0 = (2 * Math.PI * k) / n + Math.PI / 2, w1 = (2 * Math.PI * (k + 1)) / n + Math.PI / 2, wm = (w0 + w1) / 2, radial = V(0, Math.sin(wm), Math.cos(wm)), sch = R - 0.02, f = h - 0.025;
    const lauf = [[f, R, w0, k / n, 0.255], [f, R, w1, (k + 1) / n, 0.255], [-f, R, w1, (k + 1) / n, 0.495], [-f, R, w0, k / n, 0.495]], uvL = new Map(lauf.map(([x, rad, w, u, v]) => [P(x, rad, w).join(), [u, v]]));
    viereck(s, ...lauf.map(([x, rad, w]) => P(x, rad, w)), radial, (p) => uvL.get(p.join()));
    viereck(s, P(f, R, w0), P(f, R, w1), P(h, sch, w1), P(h, sch, w0), V(1, 0, 0).add(radial), feld(0.06, 0.2)); // runde Schulter
    viereck(s, P(h, rf, w0), P(h, sch, w0), P(h, sch, w1), P(h, rf, w1), V(1, 0, 0), uvS); // Flanke
    viereck(s, P(h, rf, w0), P(h, rf, w1), P(h - tief, rf * 0.94, w1), P(h - tief, rf * 0.94, w0), radial.clone().negate(), feld(0.19, 0.2)); // Felgenbett
    dreieck(s, [mitte, 0, 0], P(h - tief, rf * 0.94, w0), P(h - tief, rf * 0.94, w1), V(1, 0, 0), uvS); // Felge
    dreieck(s, [-h, 0, 0], P(-f, R, w0), P(-f, R, w1), V(-1, 0, 0), feld(0.06, 0.2)); // Innenseite
  }
  return fertig(s);
}
