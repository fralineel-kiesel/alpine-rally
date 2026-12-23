// Bodennetz (M13a.1): der Boden, wie er wirklich GEZEICHNET wird – Dreieck für Dreieck: Gelände, Strasse, Bankett, Wege,
// Piste, Hangband, Schneewall. js/schatten.js schneidet daraus genau die Form eines Schattens aus. So liegt er überall auf
// und kann weder schweben noch im Hang verschwinden.
//  - Gelände: direkt aus den Kacheln (js/world.js, welt.gelaendeKachel), braucht keinen Speicher.
//  - Alles andere: Meshes mit userData.boden (1 = alles daran ist Boden, 2 = nur flache Teile knapp über dem Boden, z. B.
//    das Spuren-Band an den Pistenkreuzungen), einmal in Zellen sortiert.
// Ein Stück Boden, das unter einem anderen liegt, wird mit ausgeschnitten: Dort ist es verdeckt und kostet nichts.
import * as THREE from 'three';

const ZELLE = 8, STEIL = 0.05; // (steiler als so viel Normale nach oben: senkrechte Flächen bekommen keinen Schatten)

export function baueBodennetz(szene, welt) {
  // --- Dreiecke der markierten Meshes sammeln und in Zellen legen ---
  const D = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  szene.traverse((m) => {
    const art = m.isMesh && m.userData.boden;
    if (!art) return;
    m.updateWorldMatrix(true, false);
    const p = m.geometry.attributes.position, idx = m.geometry.index, n = idx ? idx.count : p.count;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, idx ? idx.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
      const [a, b, c] = v, ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = c.x - a.x, wy = c.y - a.y, wz = c.z - a.z;
      const nx = uy * wz - uz * wy, ny = Math.abs(uz * wx - ux * wz), nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz);
      if (!(ny > 1e-6) || ny < l * (art === 2 ? 0.6 : STEIL)) continue;
      if (art === 2) { // nur, was wirklich auf dem Boden liegt (keine Tafeln, Bänke, Dächer)
        const mx = (a.x + b.x + c.x) / 3, mz = (a.z + b.z + c.z) / 3;
        if (Math.abs((a.y + b.y + c.y) / 3 - welt.bodenBei(mx, mz).h) > 0.3) continue;
      }
      D.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
  });
  const T = Float32Array.from(D), N = T.length / 9;
  let X0 = Infinity, Z0 = Infinity, X1 = -Infinity, Z1 = -Infinity;
  for (let i = 0; i < T.length; i += 3) { X0 = Math.min(X0, T[i]); X1 = Math.max(X1, T[i]); Z0 = Math.min(Z0, T[i + 2]); Z1 = Math.max(Z1, T[i + 2]); }
  const NX = N ? Math.floor((X1 - X0) / ZELLE) + 1 : 0, NZ = N ? Math.floor((Z1 - Z0) / ZELLE) + 1 : 0;
  const zx = (x) => Math.floor((x - X0) / ZELLE), zz = (z) => Math.floor((z - Z0) / ZELLE);
  const start = new Int32Array(NX * NZ + 1);
  const jeZelle = (f) => {
    for (let t = 0; t < N; t++) {
      const o = t * 9, a = zx(Math.min(T[o], T[o + 3], T[o + 6])), b = zx(Math.max(T[o], T[o + 3], T[o + 6]));
      const c = zz(Math.min(T[o + 2], T[o + 5], T[o + 8])), d = zz(Math.max(T[o + 2], T[o + 5], T[o + 8]));
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f(j * NX + i, t);
    }
  };
  jeZelle((z) => { start[z + 1]++; });
  for (let i = 0; i < NX * NZ; i++) start[i + 1] += start[i];
  const liste = new Int32Array(start[NX * NZ]), voll = start.slice();
  jeZelle((z, t) => { liste[voll[z]++] = t; });
  const gesehen = new Int32Array(N); // (ein Dreieck liegt in mehreren Zellen: je Schnitt nur einmal nehmen)
  let lauf = 0;

  // --- Zuschnitt: Rechteck (Mitte, Längsachse, Länge, Breite) aus einem Dreieck; Ecken als (quer, längs, Höhe), je -0.5 bis 0.5 ---
  let P = new Float64Array(36), Q = new Float64Array(36), R = null;
  // Das Rechteck steht in einem festen Zahlenfeld (lose Variablen würden bei jedem Bild ein wenig Garbage machen)
  const M = new Float64Array(10), MX = 0, MZ = 1, UX = 2, UZ = 3, KL = 4, KB = 5, LANG = 6, BREIT = 7, HOCH = 8, DECKEL = 9;
  function kante(n, achse, s) { // eine Seite des Rechtecks abschneiden (s = +1 / -1)
    let m = 0;
    for (let i = 0; i < n; i++) {
      const a = i * 3, b = ((i + 1) % n) * 3, da = 0.5 - s * P[a + achse], db = 0.5 - s * P[b + achse];
      if (da >= 0) { Q[m] = P[a]; Q[m + 1] = P[a + 1]; Q[m + 2] = P[a + 2]; m += 3; }
      if ((da >= 0) !== (db >= 0)) {
        const t = da / (da - db);
        for (let k = 0; k < 3; k++) Q[m + k] = P[a + k] + (P[b + k] - P[a + k]) * t;
        m += 3;
      }
    }
    const h = P; P = Q; Q = h;
    return m / 3;
  }
  function dreieck(ax, ay, az, bx, by, bz, cx, cy, cz) {
    const mx = M[MX], mz = M[MZ], ux = M[UX], uz = M[UZ], kl = M[KL], kb = M[KB], lang = M[LANG], breit = M[BREIT], hoch = M[HOCH], deckel = M[DECKEL];
    if (ay > deckel && by > deckel && cy > deckel) return;
    // (vx, vz) = quer, so dass quer x oben = längs: die Vorderseite schaut nach oben
    P[0] = ((ax - mx) * uz - (az - mz) * ux) * kb; P[1] = ((ax - mx) * ux + (az - mz) * uz) * kl; P[2] = ay;
    P[3] = ((bx - mx) * uz - (bz - mz) * ux) * kb; P[4] = ((bx - mx) * ux + (bz - mz) * uz) * kl; P[5] = by;
    P[6] = ((cx - mx) * uz - (cz - mz) * ux) * kb; P[7] = ((cx - mx) * ux + (cz - mz) * uz) * kl; P[8] = cy;
    if (P[0] > 0.5 && P[3] > 0.5 && P[6] > 0.5) return;
    if (P[0] < -0.5 && P[3] < -0.5 && P[6] < -0.5) return;
    if (P[1] > 0.5 && P[4] > 0.5 && P[7] > 0.5) return;
    if (P[1] < -0.5 && P[4] < -0.5 && P[7] < -0.5) return;
    let n = 3;
    for (let s = -1; s <= 1 && n > 2; s += 2) for (let a = 0; a < 2 && n > 2; a++) n = kante(n, a, s);
    if (n < 3) return;
    if (!R.platz(n, (n - 2) * 3)) return;
    let fl = 0;
    for (let i = 0; i < n; i++) { const a = i * 3, b = ((i + 1) % n) * 3; fl += P[a] * P[b + 1] - P[b] * P[a + 1]; }
    if (Math.abs(fl) < 1e-7) return; // (Splitter)
    const e = R.ecken;
    for (let i = 0; i < n; i++) {
      const q = P[i * 3] * breit, l = P[i * 3 + 1] * lang, o = (e + i) * 3;
      R.pos[o] = mx + uz * q + ux * l; R.pos[o + 1] = P[i * 3 + 2] + hoch; R.pos[o + 2] = mz - ux * q + uz * l;
      R.uv[(e + i) * 2] = P[i * 3] + 0.5; R.uv[(e + i) * 2 + 1] = P[i * 3 + 1] + 0.5;
    }
    for (let i = 1; i < n - 1; i++) { R.idx[R.indizes++] = e; R.idx[R.indizes++] = e + (fl > 0 ? i + 1 : i); R.idx[R.indizes++] = e + (fl > 0 ? i : i + 1); }
    R.ecken += n;
  }
  return {
    dreiecke: N,
    // Rechteck auf den Boden legen: hängt Ecken und Dreiecke an ziel { pos, uv, idx, ecken, indizes, platz(ecken, indizes) } an.
    // Boden, der höher als bis liegt, bleibt frei
    schneide(cx, cz, laengsX, laengsZ, laenge, breite, heben, ziel, bis) {
      R = ziel; const ux = laengsX, uz = laengsZ;
      M[MX] = cx; M[MZ] = cz; M[UX] = ux; M[UZ] = uz; M[LANG] = laenge; M[BREIT] = breite; M[KL] = 1 / laenge; M[KB] = 1 / breite; M[HOCH] = heben; M[DECKEL] = bis;
      const rx = Math.abs(ux) * laenge / 2 + Math.abs(uz) * breite / 2, rz = Math.abs(uz) * laenge / 2 + Math.abs(ux) * breite / 2;
      const x0 = cx - rx, x1 = cx + rx, z0 = cz - rz, z1 = cz + rz;
      // Gelände: alle Felder der Kacheln unter dem Rechteck (gleiche Diagonale wie beim Zeichnen)
      const kg = welt.kachelGroesse;
      for (let z = z0; ;) {
        let zNaechst = z1;
        for (let x = x0; ;) {
          const k = welt.gelaendeKachel(x, z), xe = k.ox + kg, s = k.schritt, n = k.N;
          zNaechst = k.oz + kg;
          const i0 = Math.max(0, Math.floor((x0 - k.ox) / s)), i1 = Math.min(n - 2, Math.floor((x1 - k.ox) / s));
          const j0 = Math.max(0, Math.floor((z0 - k.oz) / s)), j1 = Math.min(n - 2, Math.floor((z1 - k.oz) / s));
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
            const a = j * n + i, h = k.hs, px = k.ox + i * s, pz = k.oz + j * s;
            dreieck(px, h[a], pz, px + s, h[a + n + 1], pz + s, px + s, h[a + 1], pz);
            dreieck(px, h[a], pz, px, h[a + n], pz + s, px + s, h[a + n + 1], pz + s);
          }
          if (xe >= x1 || xe <= x) break;
          x = xe + 1e-3;
        }
        if (zNaechst >= z1 || zNaechst <= z) break;
        z = zNaechst + 1e-3;
      }
      // Strasse und Co.
      lauf++;
      const a0 = Math.max(0, zx(x0)), a1 = Math.min(NX - 1, zx(x1)), b0 = Math.max(0, zz(z0)), b1 = Math.min(NZ - 1, zz(z1));
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) {
        const z = j * NX + i;
        for (let k = start[z]; k < start[z + 1]; k++) {
          const t = liste[k];
          if (gesehen[t] === lauf) continue;
          gesehen[t] = lauf;
          const o = t * 9;
          dreieck(T[o], T[o + 1], T[o + 2], T[o + 3], T[o + 4], T[o + 5], T[o + 6], T[o + 7], T[o + 8]);
        }
      }
    },
  };
}
