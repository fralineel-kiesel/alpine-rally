// Klötzchen-Bäume (M13a.1): Formen aus Würfeln im festen Raster (nah ca. 35 cm), gebaut im Code. js/baeume3d.js zeichnet sie.
//  - Ein Baum ist zuerst ein Raster aus Würfeln (Feld): Stamm, Krone in Etagen (Nadelbäume), flache Büschel (Kiefer) oder runde
//    Haufen (Laub, Birke). Jeder Würfel hat eine Farbnummer (Spalte der Palette): innen und unten dunkel, aussen und oben hell.
//  - Gezeichnet werden "Läufe": Würfel, die in einer Richtung lückenlos hintereinander liegen. Von jedem Lauf sieht die Kamera
//    immer nur ein Ende – der Shader stellt die eine Fläche an dieses Ende. Das braucht genau halb so viele Dreiecke wie alle Seiten.
//  - Fern-Stufen entstehen aus demselben Feld (grössere Würfel, ganz fern ein paar Blöcke): gleicher Umriss, gleiche Farben im Mittel.
import { zufall } from './util.js';

const TAU = Math.PI * 2;
// Spalten der Palette: Krone in 17 Stufen (die 5 Töne und je 3 Zwischenstufen für die Ferne), Stamm, Schnee, Flecken, Schnee/Grün gemischt
export const SPALTEN = 32, KRONE = 0, STAMM = 17, SCHNEE = 21, FLECK = 25, MISCH = 26;
const ton = (t) => KRONE + 4 * Math.max(0, Math.min(4, Math.round(t))); // Ton 0 (dunkel) bis 4 (hell)
const istKrone = (c) => c < STAMM || c >= SCHNEE && c !== FLECK;

// Leeres Raster: nx = nz Würfel breit, ny hoch, dazu "tief" Würfel unter dem Boden (Stamm am Hang). 0 = leer, sonst Farbnummer + 1
function raster(ny, halb, tief) {
  const n = halb * 2, a = new Uint8Array(n * n * (ny + tief));
  return {
    n, ny, halb, tief, a,
    in: (x, y, z) => x >= 0 && z >= 0 && x < n && z < n && y >= -tief && y < ny,
    hol(x, y, z) { return this.in(x, y, z) ? a[((y + tief) * n + z) * n + x] : 0; },
    setz(x, y, z, c) { if (this.in(x, y, z)) a[((y + tief) * n + z) * n + x] = c + 1; },
  };
}
// Hohlräume, die man von aussen nie sieht, ausfüllen (weniger Läufe)
function fuellen(F) {
  const { n, a } = F, h = F.ny + F.tief, aussen = new Uint8Array(a.length), st = [];
  const da = (x, y, z) => { if (x < 0 || y < 0 || z < 0 || x >= n || z >= n || y >= h) return; const i = (y * n + z) * n + x; if (!a[i] && !aussen[i]) { aussen[i] = 1; st.push(x, y, z); } };
  for (let y = 0; y < h; y++) for (let k = 0; k < n; k++) { da(k, y, 0); da(k, y, n - 1); da(0, y, k); da(n - 1, y, k); }
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { da(x, 0, z); da(x, h - 1, z); }
  while (st.length) { const z = st.pop(), y = st.pop(), x = st.pop(); da(x + 1, y, z); da(x - 1, y, z); da(x, y + 1, z); da(x, y - 1, z); da(x, y, z + 1); da(x, y, z - 1); }
  for (let i = 0; i < a.length; i++) if (!a[i] && !aussen[i]) a[i] = KRONE + 1;
}
// Lose Würfel ohne Nachbarn weg (schweben sonst in der Luft)
function saeubern(F) {
  for (let y = 0; y < F.ny; y++) for (let z = 0; z < F.n; z++) for (let x = 0; x < F.n; x++) {
    if (!F.hol(x, y, z)) continue;
    if (!F.hol(x + 1, y, z) && !F.hol(x - 1, y, z) && !F.hol(x, y + 1, z) && !F.hol(x, y - 1, z) && !F.hol(x, y, z + 1) && !F.hol(x, y, z - 1)) F.a[((y + F.tief) * F.n + z) * F.n + x] = 0;
  }
}
// Nur behalten, was über Nachbarwürfel mit dem Stamm verbunden ist (dürre Bäume: keine Äste, die in der Luft hängen)
function nurVerbundene(F) {
  const { n, a } = F, nn = n * n, da = new Uint8Array(a.length), st = [];
  for (let i = 0; i < nn; i++) if (a[i]) { da[i] = 1; st.push(i); }
  while (st.length) { const i = st.pop(), x = i % n, z = Math.floor(i / n) % n; for (const [ok, j] of [[x > 0, i - 1], [x < n - 1, i + 1], [z > 0, i - n], [z < n - 1, i + n], [i >= nn, i - nn], [i + nn < a.length, i + nn]]) if (ok && a[j] && !da[j]) { da[j] = 1; st.push(j); } }
  for (let i = 0; i < a.length; i++) if (!da[i]) a[i] = 0;
}
// Stamm: dick x dick Würfel, bis zur Höhe "bis" (0..1), leicht schief; fleck = Anteil dunkler Würfel (Birke)
function stamm(F, A, bis, rnd, mitte) {
  const dick = F.dick, u = Math.floor(F.mitte - dick / 2); let seit = 1; // (Birke: dunkle Ringe nie direkt übereinander)
  for (let y = -F.tief; y < Math.round(bis * F.ny); y++) {
    const [mx, mz] = mitte(y / F.ny), ring = A.fleck && seit > 1 && y > 0 && rnd() < 0.55; seit = ring ? 0 : seit + 1;
    for (let k = 0; k < dick * dick; k++) {
      const c = ring && rnd() < (dick > 1 ? 0.6 : 1) ? FLECK : STAMM + Math.min(3, Math.floor(rnd() * 2.6 + y / F.ny * 1.4));
      F.setz(u + (k % dick) + Math.round(mx), y, u + Math.floor(k / dick) + Math.round(mz), c);
    }
  }
}

// Nadelbaum: Etagen (unten breit, oben eingezogen), nach oben schmaler, ausgefranster Rand, Spitze ein einzelner heller Würfel
function nadel(F, A, rnd, B, duerr) {
  const { ny } = F, halb = F.mitte, kU = A.kroneUnten * (0.8 + rnd() * 0.5), etagen = Math.max(3, Math.round((1 - kU) / A.etage));
  const lehnen = rnd() * TAU, lehn = rnd() * A.schief * B, fuelle = 0.86 + rnd() * 0.15, bauch = 0.85 + rnd() * 0.3;
  const mitte = (t) => [Math.cos(lehnen) * lehn * t * t, Math.sin(lehnen) * lehn * t * t];
  stamm(F, A, duerr ? 0.97 : 0.8, rnd, (t) => (t < 0.35 ? [0, 0] : mitte(t)));
  const aeste = []; // je Etage: Zahl und Richtung der Äste, Versatz
  for (let e = 0; e < etagen; e++) aeste.push({ n: 4 + Math.floor(rnd() * 3), w: rnd() * TAU, r: 0.9 + rnd() * 0.18, dy: (rnd() - 0.5) * 0.5, mx: (rnd() - 0.5) * 0.9, mz: (rnd() - 0.5) * 0.9 });
  const luecke = 1 + Math.floor(rnd() * (etagen - 2)); aeste[luecke].r *= 0.8;
  for (let y = Math.max(1, Math.round(kU * ny)); y < ny - 1; y++) {
    const t = Math.max(0, (y / ny - kU) / (1 - kU)), roh = Math.min(etagen - 0.01, t * etagen), e = Math.floor(roh), in1 = roh - e, L = aeste[e]; // in1: 0 = unten an der Etage, 1 = oben
    const R0 = 0.5 * B * fuelle * Math.pow(1 - t * 0.93, A.spitz * bauch) * L.r, [mx, mz] = mitte(y / ny);
    const R = Math.max(1, R0 * (1 - A.einzug * Math.pow(in1, A.stufung)));
    for (let z = 0; z < F.n; z++) for (let x = 0; x < F.n; x++) {
      const dx = x + 0.5 - halb - mx - L.mx * (1 - t), dz = z + 0.5 - halb - mz - L.mz * (1 - t), r = Math.hypot(dx, dz), w = Math.atan2(dz, dx);
      const ast = 0.5 + 0.5 * Math.cos((w - L.w) * L.n); // 1 = Astspitze, 0 = dazwischen
      const zuf = rnd(), grenze = Math.min(B * 0.53, R * (0.86 + 0.2 * ast) + (zuf - 0.5) * (A.rand ?? 1.1));
      if (duerr) { if (r > grenze * 0.9 || ast < 0.4 || zuf > 0.8 || in1 > 0.62) continue; } else if (r > grenze) continue;
      const aussen = r / Math.max(1, R), hoehe = in1; // aussen und oben in der Etage hell, innen und unten dunkel
      F.setz(x, y, z, ton(-0.5 + 1.8 * aussen * aussen + 0.9 * hoehe + 1.2 * t + (rnd() - 0.5) * 1.8));
    }
  }
  const [mx, mz] = mitte(1), sx = Math.floor(halb + mx - 0.01), sz = Math.floor(halb + mz - 0.01);
  F.setz(sx, ny - 1, sz, duerr ? STAMM + 2 : ton(4)); F.setz(sx, ny - 2, sz, duerr ? STAMM + 2 : ton(3)); F.setz(sx, ny - 3, sz, duerr ? STAMM + 1 : ton(3));
  if (A.schnee && !duerr) schnee(F, A, rnd);
}
// Schnee: alles, was nach oben offen ist, wird weiss oder hellblau; am Rand hängt er manchmal einen Würfel tiefer
function schnee(F, A, rnd) {
  const oben = [];
  for (let y = 1; y < F.ny; y++) for (let z = 0; z < F.n; z++) for (let x = 0; x < F.n; x++) if (F.hol(x, y, z) && istKrone(F.hol(x, y, z) - 1) && !F.hol(x, y + 1, z)) oben.push(x, y, z);
  for (let i = 0; i < oben.length; i += 3) {
    const [x, y, z] = [oben[i], oben[i + 1], oben[i + 2]];
    if (rnd() > A.schnee) continue;
    F.setz(x, y, z, SCHNEE + (rnd() < 0.62 ? 3 : 1 + Math.floor(rnd() * 2)));
    if (rnd() < 0.22 && F.hol(x, y - 1, z)) F.setz(x, y - 1, z, SCHNEE + Math.floor(rnd() * 2));
  }
}
// Runder oder flacher Haufen aus Würfeln mit unregelmässigem Rand (Mitte und Radien in Würfeln)
function haufen(F, cx, cy, cz, rx, ry, rnd, rauh, hell, dicht = 1) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let z = Math.floor(cz - rx - 1); z <= cz + rx + 1; z++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rx, r = Math.sqrt(dx * dx + dy * dy + dz * dz), zuf = rnd(), farbe = rnd();
    if (r > 1 + (zuf - 0.55) * rauh || y < 1 || y >= F.ny || (dicht < 1 && r > 0.6 && farbe > dicht)) continue;
    F.setz(x, y, z, ton(hell + 1.35 * dy + 0.7 * (r - 0.6) + (farbe * 7 % 1 - 0.5) * 2));
  }
}
// Kiefer: hoher, rötlicher Stamm, oben flache Büschel mit Luft dazwischen, kurze Äste dorthin
function kiefer(F, A, rnd, B, duerr) {
  const { ny } = F, halb = F.mitte, lehnen = rnd() * TAU, lehn = rnd() * A.schief * B, kU = A.kroneUnten * (0.88 + rnd() * 0.24);
  const mitte = (t) => [Math.cos(lehnen) * lehn * t, Math.sin(lehnen) * lehn * t];
  stamm(F, A, 0.92, rnd, mitte);
  const n = A.haufen, w0 = rnd() * TAU, breit = 0.88 + rnd() * 0.2;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = (kU + (0.955 - kU) * t) * ny, w = w0 + i * 2.4 + (rnd() - 0.5) * 0.7, [mx, mz] = mitte(y / ny);
    const r = Math.max(1.2, (0.29 - 0.1 * t) * breit * B * (0.85 + rnd() * 0.3)), aussen = Math.min(B * 0.52 - r, (1 - 0.85 * t) * 0.23 * B * (0.7 + rnd() * 0.6));
    const cx = halb + mx + Math.cos(w) * aussen, cz = halb + mz + Math.sin(w) * aussen;
    for (let k = 0; k < aussen; k += 0.7) F.setz(Math.floor(halb + mx + Math.cos(w) * k), Math.floor(y - 0.6 - (1 - k / aussen)), Math.floor(halb + mz + Math.sin(w) * k), STAMM + 1);
    if (duerr) { if (i % 3 !== 1) haufen(F, cx, y, cz, r * 0.8, 1, rnd, 0.9, 1.4, 0.55); continue; }
    haufen(F, cx, y, cz, r, Math.max(0.95, A.hoch * B * (0.85 + rnd() * 0.3)), rnd, 0.55, 1.15 + 1.1 * t);
  }
  if (!duerr) { const [mx, mz] = mitte(1); F.setz(Math.floor(halb + mx), ny - 1, Math.floor(halb + mz), ton(4)); F.setz(Math.floor(halb + mx), ny - 2, Math.floor(halb + mz), ton(3)); }
}
// Laubbaum und Birke: Stamm und eine lockere Krone aus mehreren runden Haufen (der erste, grösste in der Mitte), der Rand franst aus.
// Birke: heller Stamm mit dunklen Flecken bis in die Krone, kleinere, höhere Haufen mit Luft dazwischen.
function laub(F, A, rnd, B, duerr) {
  const { ny } = F, halb = F.mitte, lehnen = rnd() * TAU, lehn = rnd() * A.schief * B, mitte = (t) => [Math.cos(lehnen) * lehn * t, Math.sin(lehnen) * lehn * t];
  const voll = 0.92 + rnd() * 0.16, w0 = rnd() * TAU, kU = A.kroneUnten;
  stamm(F, A, duerr ? A.stammBis * 0.85 : A.stammBis, rnd, mitte);
  const ast = (cx, cy, cz, y0) => { const [mx, mz] = mitte(y0 / ny), x0 = halb + mx, z0 = halb + mz, n = Math.ceil(Math.max(Math.abs(cx - x0), Math.abs(cy - y0), Math.abs(cz - z0)) * 1.3); for (let i = 0; i <= n; i++) F.setz(Math.floor(x0 + (cx - x0) * i / n), Math.floor(y0 + (cy - y0) * i / n), Math.floor(z0 + (cz - z0) * i / n), duerr ? ton(1 + rnd() * 2) : STAMM + 1); };
  for (let i = 0; i < A.haufen; i++) {
    const u = rnd(), v = rnd(), t = i === 0 ? 0.5 : (i * 0.618) % 1, w = w0 + i * 2.4 + (u - 0.5) * 0.8, gross = i === 0 ? 1 : 0.62 + 0.3 * v - i * 0.015;
    const bauch = Math.sqrt(Math.max(0, 1 - (t * 1.7 - 0.75) ** 2)), aussen = i === 0 ? 0 : A.streuung * voll * bauch * (0.8 + 0.4 * u) * B;
    const r = A.haufenR * gross * voll, ry = r * A.haufenHoch * ny, y = Math.min(ny - ry * 0.98, kU * ny + ry * 0.85 + (ny - kU * ny - ry * 1.75) * t), [mx, mz] = mitte(y / ny);
    const cx = halb + mx + Math.cos(w) * aussen, cz = halb + mz + Math.sin(w) * aussen;
    if (duerr) { if (i) ast(cx, Math.min(ny - 1, y + ry * 0.7), cz, Math.min(A.stammBis * ny, y * 0.75)); haufen(F, cx, y + ry * 0.3, cz, r * B * 0.62, ry * 0.5, rnd, 1, 1.6, 0.55); continue; }
    if (A.fleck && i) ast(cx, y, cz, Math.max(kU * ny * 0.9, y - aussen));
    haufen(F, cx, y, cz, Math.min(r * B, B * 0.53 - aussen), ry, rnd, A.rauh, 0.75 + 1.5 * t);
  }
}
// Säulenkaktus (M16a): dicke, gerippte Säule mit rundem Kopf, dazu 0 bis 3 Arme, die zur Seite gehen und dann nach oben wachsen
function kaktus(F, A, rnd, B, duerr) {
  const { ny } = F, m = Math.floor(F.mitte), dick = ny > 24 ? 2 : 1, farbe = (dx, dz, y) => (duerr ? STAMM + Math.min(3, Math.floor(rnd() * 4)) : ton(1.5 + ((dx + dz) & 1 ? -1.1 : 0.9) + y / ny * 1.3 + (rnd() - 0.5) * 0.9));
  // Säule: Kreuz-Querschnitt (Ecken fehlen), oben ein Würfel schmaler
  const saeule = (cx, cz, y0, y1, r) => { for (let y = y0; y < y1; y++) { const k = y >= y1 - 1 ? r - 1 : r; for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dz) <= (r > 1 ? r + 1 : 1) && Math.max(Math.abs(dx), Math.abs(dz)) <= Math.max(k, 0)) F.setz(cx + dx, y, cz + dz, farbe(dx, dz, y)); } };
  saeule(m, m, -F.tief, ny, dick);
  const arme = duerr ? 1 : Math.floor(rnd() * 3.6), w0 = Math.floor(rnd() * 4), weit = Math.max(dick + 2, Math.min(F.halb - 2, Math.round(B * 0.36)));
  for (let i = 0; i < arme; i++) {
    const [dx, dz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][(w0 + i * (arme === 2 ? 2 : 1)) % 4], y0 = Math.round(ny * (0.3 + rnd() * 0.28)), y1 = Math.min(ny - 1, y0 + Math.round(ny * (0.2 + rnd() * 0.3)));
    for (let k = dick; k <= weit; k++) for (let j = 0; j < 2; j++) F.setz(m + dx * k, y0 + j, m + dz * k, farbe(k, j, y0));
    saeule(m + dx * weit, m + dz * weit, y0, y1, 1);
  }
}
// Feigenkaktus (M16a): Büschel aus flachen, runden Scheiben, die aufeinander sitzen; an den Rändern oben rote Früchte
function opuntie(F, A, rnd, B, duerr) {
  const { ny } = F, m = F.mitte, grund = Math.max(2.2, ny * 0.2);
  const scheibe = (cx, cy, cz, r, w, tiefe) => {
    const nx = Math.cos(w), nz = Math.sin(w), hell = (rnd() - 0.5) * 1.2; // (die Scheibe steht senkrecht, quer zu (nx, nz))
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let z = Math.floor(cz - r - 1); z <= cz + r + 1; z++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
      const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / 1.12, dz = z + 0.5 - cz, quer = dx * nx + dz * nz, laengs = -dx * nz + dz * nx, d = Math.hypot(laengs, dy);
      if (Math.abs(quer) > 0.72 || d > r || y >= ny) continue;
      F.setz(x, y, z, duerr ? STAMM + Math.floor(rnd() * 4) : !tiefe && d > r - 1 && dy > r * 0.45 && rnd() < 0.4 ? FLECK : ton(1.2 + 1.6 * dy / r + hell + (rnd() - 0.5) * 1.1));
    }
    if (tiefe > 0) for (let i = 0, n = 1 + Math.floor(rnd() * 1.7); i < n; i++) { const a = (i - (n - 1) / 2) * 1.1 + (rnd() - 0.5) * 0.5, r2 = r * (0.72 + rnd() * 0.16), w2 = w + (rnd() - 0.5) * 1.4; scheibe(cx - nz * Math.sin(a) * r, cy + Math.cos(a) * (r + r2 * 0.72), cz + nx * Math.sin(a) * r, r2, w2, tiefe - 1); }
  };
  const n = duerr ? 2 : 4; for (let i = 0; i < n; i++) { const w = i * 2.1 + rnd(), d = i ? B * 0.2 : 0; scheibe(m + Math.cos(w) * d, grund * 0.85, m + Math.sin(w) * d, grund * (0.85 + rnd() * 0.3), rnd() * Math.PI, i ? 1 + Math.floor(rnd() * 1.6) : 2); }
  for (let y = -F.tief; y < 2; y++) F.setz(Math.floor(m), y, Math.floor(m), STAMM + 1);
}
const BAU = { nadel, kiefer, laub, kaktus, opuntie };

// Ein Baum als Raster. H = Höhe in Metern (Grössenklasse), verh = Breite / Höhe, kante = Würfel in Metern, form = Nummer, duerr = dürrer Baum
export function baueFeld(A, H, verh, kante, form, duerr) {
  const ny = Math.max(8, Math.round(H / kante)), B = verh * ny; // Breite in Würfeln
  const F = raster(ny, Math.ceil(B * 0.56) + 1, Math.max(1, Math.round(ny * 0.07))), rnd = zufall(A.seed + form * 101 + Math.round(H * 10) * 7);
  F.dick = ny > 30 ? 2 : 1; F.mitte = F.halb - (F.dick === 1 ? 0.5 : 0); // (dünner Stamm: Mitte des Baums = Mitte eines Würfels)
  BAU[A.bau](F, A, rnd, B, duerr);
  saeubern(F); if (duerr) nurVerbundene(F); fuellen(F);
  F.B = B; F.duerr = duerr;
  return F;
}

// ---------------------------------------------------------------------
// Vom Raster zu den Läufen. Ein Lauf: Quader [x0, x1, y0, y1, z0, z1] in halben Würfeln, Achse, Farbe am hohen und am tiefen Ende
// ---------------------------------------------------------------------
function laeufe(n, h, oben, seite, unten, voll, fx) { // fx: Raster-Nummer -> halbe Würfel (x/z und y)
  const out = [], dim = [n, h, n];
  for (let ax = 0; ax < 3; ax++) {
    const b = ax === 0 ? 2 : 0, c = ax === 1 ? 2 : 1, p = [0, 0, 0];
    for (p[c] = 0; p[c] < dim[c]; p[c]++) {
      let offen = new Map(); // zuletzt gebaute Läufe der Nachbarreihe (zum Zusammenlegen gleicher Läufe)
      for (p[b] = 0; p[b] < dim[b]; p[b]++) {
        const neu = new Map();
        for (let i = 0; i < dim[ax];) {
          p[ax] = i; if (!voll(p[0], p[1], p[2])) { i++; continue; }
          let j = i; const tief = (ax === 1 ? unten : seite)(p[0], p[1], p[2]);
          for (;;) { p[ax] = j + 1; if (j + 1 >= dim[ax] || !voll(p[0], p[1], p[2])) break; j++; }
          p[ax] = j; const hoch = (ax === 1 ? oben : seite)(p[0], p[1], p[2]), k = `${i},${j},${hoch},${tief}`, alt = offen.get(k);
          if (alt) { alt.q[b][1] = p[b] + 1; neu.set(k, alt); } else {
            const q = [null, null, null]; q[ax] = [i, j + 1]; q[b] = [p[b], p[b] + 1]; q[c] = [p[c], p[c] + 1];
            const l = { q, ax, hoch, tief }; out.push(l); neu.set(k, l);
          }
          i = j + 1;
        }
        offen = neu;
      }
    }
  }
  return out.map((l) => ({ box: [fx(l.q[0][0], 0), fx(l.q[0][1], 0), fx(l.q[1][0], 1), fx(l.q[1][1], 1), fx(l.q[2][0], 0), fx(l.q[2][1], 0)], ax: l.ax, hoch: l.hoch, tief: l.tief }));
}
// Mittlere Farbe vieler Würfel: Kronen-Ton, bei viel Schnee gemischt
function mittel(s, runde = 1) {
  const n = s.k + s.s; if (!n) return s.st ? STAMM + 1 : KRONE + 6;
  const an = s.s / n;
  if (an > 0.92) return SCHNEE + 3;
  if (an > 0.08) return MISCH + Math.min(5, Math.max(0, Math.round(an * 7) - 1));
  return KRONE + Math.min(16, Math.round(s.t / s.k / runde) * runde); // (gerundet: mehr gleiche Nachbarn, die zu einer Fläche werden)
}
const leer = () => ({ k: 0, t: 0, s: 0, st: 0 });
const dazu = (s, c, n) => { if (c < STAMM) { s.k += n; s.t += c * n; } else if (c >= SCHNEE && c < FLECK) s.s += n; else s.st += n; };
// Je Würfel, was offen liegt: 1 = oben, 2 = unten, dazu 4 x Zahl der offenen Seiten (einmal je Baum gerechnet)
function offen(F) {
  if (F.offen) return F.offen;
  const { n, a } = F, nn = n * n, O = F.offen = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) {
    if (!a[i]) continue; const x = i % n, z = Math.floor(i / n) % n;
    O[i] = (a[i + nn] ? 0 : 1) + (i >= nn && a[i - nn] ? 0 : 2) + 4 * ((x < n - 1 && a[i + 1] ? 0 : 1) + (x > 0 && a[i - 1] ? 0 : 1) + (z < n - 1 && a[i + n] ? 0 : 1) + (z > 0 && a[i - n] ? 0 : 1));
  }
  return O;
}

// Stamm im Raster suchen: Mitte, Breite, Anteil dunkler Flecken und die Schicht, in der die Krone beginnt
function stammSuchen(F) {
  const { n, ny, tief, a } = F, laub = new Uint16Array(ny); let x = 0, z = 0, zahl = 0, breit = 0, fleck = 0, i = tief * n * n;
  for (let y = 0; y < ny; y++) {
    let m = 0;
    for (let zz = 0; zz < n; zz++) for (let xx = 0; xx < n; xx++, i++) {
      const c = a[i] - 1; if (c < 0) continue;
      if (c >= STAMM && c < SCHNEE || c === FLECK) { m++; if (y < ny * 0.3) { x += xx + 0.5; z += zz + 0.5; zahl++; if (c === FLECK) fleck++; } } else laub[y]++;
    }
    if (y < ny * 0.3) breit = Math.max(breit, Math.sqrt(m));
  }
  let kUnten = 0; while (kUnten < ny - 1 && laub[kUnten] < 3) kUnten++;
  return { n: zahl, x: x / zahl, z: z / zahl, breit, fleck: fleck / zahl, kUnten };
}
// Läufe einer Stufe. teil = 1: jeder Würfel; 2, 4: so viele Würfel zu einem zusammengefasst; bloecke > 0: nur so viele Quader übereinander
export function baueLaeufe(F, teil, bloecke = 0) {
  const { n, ny, tief } = F, halb = F.mitte, xz = (i) => i * 2, y2 = (j) => (j - tief) * 2;
  if (teil === 1 && !bloecke) {
    const c = (x, y, z) => F.a[(y * n + z) * n + x] - 1;
    return laeufe(n, ny + tief, c, c, c, (x, y, z) => F.a[(y * n + z) * n + x] > 0, (i, y) => (y ? y2(i) : xz(i)));
  }
  const out = [], quader = (x0, x1, y0, y1, z0, z1, co, cs, cu, ohneDeckel) => { for (let ax = 0; ax < 3; ax++) if (!(ax === 1 && ohneDeckel)) out.push({ box: [x0, x1, y0, y1, z0, z1], ax, hoch: ax === 1 ? co : cs, tief: ax === 1 ? cu : cs }); };
  // Stamm: ein einziger Quader bis in die Krone (kUnten: erste Schicht mit viel Laub)
  const St = F.stammInfo || (F.stammInfo = stammSuchen(F)), kUnten = St.kUnten;
  if (St.n && (bloecke !== 2 || kUnten > ny * 0.28)) { // (am Horizont nur, wo viel Stamm zu sehen ist: Kiefer, Birke)
    const mx = St.x * 2, mz = St.z * 2, b = St.breit, s = St.fleck > 0.4 ? FLECK : STAMM + 1;
    quader(Math.round(mx - b), Math.round(mx + b), -tief * 2, (kUnten + 1) * 2, Math.round(mz - b), Math.round(mz + b), s, s, s, true);
  }
  // je Schicht von vorne gesehene Farben: oben offen, seitlich offen, unten offen
  const runde = bloecke ? 1 : teil === 2 ? 4 : 2, O = offen(F), a = F.a, farben = (x0, x1, y0, y1, z0, z1) => {
    const o = leer(), s = leer(), u = leer(); let voll = 0, mx = 0, mz = 0;
    x0 = Math.max(0, x0); z0 = Math.max(0, z0); x1 = Math.min(n, x1); z1 = Math.min(n, z1); y1 = Math.min(ny, y1);
    for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let i = ((y + tief) * n + z) * n + x0, x = x0; x < x1; x++, i++) {
      const c = a[i] - 1; if (c < 0 || (y < kUnten + 2 && (c >= STAMM && c < SCHNEE || c === FLECK))) continue;
      voll++; mx += x + 0.5; mz += z + 0.5; const e = O[i]; if (e & 1) dazu(o, c, 1); if (e & 2) dazu(u, c, 1); if (e > 3) dazu(s, c, e >> 2);
    }
    return { voll, mx, mz, o: mittel(o.k + o.s ? o : s, runde), s: mittel(s.k + s.s ? s : o, runde), u: mittel(u.k + u.s ? u : s, runde) };
  };
  if (bloecke) {
    // ganz fern: ein paar Quader übereinander, je so breit wie die Krone dort im Mittel ist
    for (let i = 0; i < bloecke; i++) {
      const y0 = Math.round(kUnten + (ny - kUnten) * (i / bloecke)), y1 = Math.round(kUnten + (ny - kUnten) * ((i + 1) / bloecke)), f = farben(0, n, y0, y1, 0, n);
      if (!f.voll) continue; const b = Math.max(1, Math.sqrt(f.voll / (y1 - y0)) * 0.98), mx = f.mx / f.voll * 2, mz = f.mz / f.voll * 2;
      quader(Math.round(mx - b), Math.round(mx + b), y0 * 2, y1 * 2, Math.round(mz - b), Math.round(mz + b), f.o, f.s, f.u, bloecke === 2);
    }
    return out;
  }
  // grössere Würfel: voll, wenn mindestens gut 4 von 10 kleinen darin stehen; Mitte des Baums = Mitte eines Würfels
  const seitlich = Math.ceil((halb - teil / 2) / teil), m = seitlich * 2 + 1, start = halb - teil / 2 - seitlich * teil, hoch = Math.ceil((ny - kUnten) / teil);
  const Z = new Array(m * m * hoch), ab = (i) => Math.ceil(start + i * teil), id = (x, y, z) => (y * m + z) * m + x; let hoechst = kUnten;
  for (let y = 0; y < hoch; y++) for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) {
    const f = farben(ab(x), ab(x + 1), kUnten + y * teil, kUnten + (y + 1) * teil, ab(z), ab(z + 1));
    if (f.voll < teil ** 3 * (F.duerr ? 0.13 : 0.42)) continue; /* (dürre Bäume: auch dünne Äste bleiben) */ Z[id(x, y, z)] = f; hoechst = Math.max(hoechst, kUnten + (y + 1) * teil);
  }
  out.push(...laeufe(m, hoch, (x, y, z) => Z[id(x, y, z)].o, (x, y, z) => Z[id(x, y, z)].s, (x, y, z) => Z[id(x, y, z)].u, (x, y, z) => !!Z[id(x, y, z)],
    (i, y) => (y ? Math.min(ny * 2, (kUnten + i * teil) * 2) : Math.round((start + i * teil) * 2))));
  // Spitze: was über dem höchsten grossen Würfel noch steht, als schmaler Quader (sonst wäre der Baum fern niedriger)
  if (hoechst < ny) { const f = farben(0, n, hoechst, ny, 0, n); if (f.voll) { const b = Math.max(1, Math.sqrt(f.voll / (ny - hoechst))), mx = f.mx / f.voll * 2, mz = f.mz / f.voll * 2; quader(Math.round(mx - b), Math.round(mx + b), hoechst * 2, ny * 2, Math.round(mz - b), Math.round(mz + b), f.o, f.s, f.u); } }
  return out;
}
