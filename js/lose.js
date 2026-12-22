// Lose Teile im Cockpit (Meilenstein 12b), je Auto eines: Schlüsselbund (Audan), Roadbook mit flatternden Seiten (Lanza 073), Glückshorn am
// Innenspiegel (Delto), Funkmikrofon am Spiralkabel (Imprexa), Zusatzuhr am losen Kabel (Escorta). Welches und wo: CONFIG.innenraum.autos[id].lose,
// gemeinsame Werte: CONFIG.innenraum.lose. Reine Anzeige: liest Beschleunigungen aus der Physik, ändert nichts daran.
// Bewegung: ein gedämpftes Pendel zur Seite (a) und nach vorne/hinten (b), dazu "schweben" (h, 0 = hängt, 1 = schwebt; im Sprung). Gerechnet in
// festen kleinen Schritten, ohne Zufall (zwei Läufe sind gleich). Ein Zeichenaufruf; je Bild werden nur Zahlen in einem festen Feld ersetzt (kein Garbage).

import * as THREE from 'three';
import { CONFIG } from './config.js';

// Form: Punkte in Bildpunkten (320x180), x rechts, y hoch, z zum Fahrer; Ursprung = Aufhängung des Teils
function sammler() {
  const p = [], f = [], c = new THREE.Color();
  const S = {
    p, f,
    dreieck(a, b, d, farbe) { c.set(farbe); for (const q of [a, b, d]) { p.push(q[0], q[1], q[2] || 0); f.push(c.r, c.g, c.b); } },
    viereck(a, b, d, e, farbe) { S.dreieck(a, b, d, farbe); S.dreieck(a, d, e, farbe); },
    feld(x, y, b, h, farbe, z = 0) { S.viereck([x, y, z], [x + b, y, z], [x + b, y + h, z], [x, y + h, z], farbe); },
    kreis(x, y, r, farbe, z = 0, n = 14) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; S.dreieck([x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(b) * r, y + Math.sin(b) * r, z], farbe); } },
    ring(x, y, r0, r1, farbe, z = 0, n = 12) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, P = (w, r) => [x + Math.cos(w) * r, y + Math.sin(w) * r, z]; S.viereck(P(a, r0), P(a, r1), P(b, r1), P(b, r0), farbe); } },
  };
  return S;
}
// Je Art: Schnur (Länge, Breite, Farbe, wellen = Spiralkabel mit so viel Ausschlag) und Körper [{ S, spreiz (Grad), traege (wie stark er dem
// Pendel nachhängt) }]
const ARTEN = {
  schluessel() {
    const ring = sammler(); ring.ring(0, -3, 2.4, 3.6, '#d8dce2');
    const schluessel = (farbe, hell, l) => { const S = sammler(); S.kreis(0, -8.5, 4, farbe); S.kreis(-0.8, -7.6, 2.6, hell, 0.2); S.kreis(0, -6.6, 1.1, '#141518', 0.3); S.feld(-1.2, -9 - l, 2.4, l - 1, '#c4c8d0', -0.1); S.feld(-1.2, -9 - l, 0.8, l - 1, '#f0f2f6', 0.1); for (let y = 2; y < l - 4; y += 3) S.feld(1.2, -8.5 - l + y, 1.4, 1.6, '#c4c8d0'); return S; };
    const tafel = sammler(); tafel.feld(-3.2, -19, 6.4, 13, '#1f63c8'); tafel.feld(-3.2, -7.5, 6.4, 1.5, '#5a9af0', 0.1); tafel.feld(-2, -15, 4, 1.2, '#f0f2f6', 0.2); tafel.feld(-2, -12.5, 4, 1.2, '#f0f2f6', 0.2);
    return { schnur: { laenge: 5, breite: 1.4, farbe: '#a8acb6' }, koerper: [{ S: ring, spreiz: 0, traege: 0 }, { S: tafel, spreiz: -17, traege: 0.02 }, { S: schluessel('#26282e', '#4a4e58', 13), spreiz: 20, traege: 0.05 }, { S: schluessel('#c89a30', '#f0cc60', 11), spreiz: 2, traege: -0.03 }] };
  },
  horn() {
    // Cornicello: gebogenes, spitz zulaufendes Horn, goldene Fassung
    const S = sammler(), n = 9, mitte = (t) => [Math.sin(t * 3.4) * 2.6 - t * 1.4, -3 - t * 17], br = (t) => 3.3 * Math.pow(1 - t, 0.7) + 0.25;
    for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, [x0, y0] = mitte(t0), [x1, y1] = mitte(t1), b0 = br(t0), b1 = br(t1); S.viereck([x0 - b0, y0], [x0 + b0, y0], [x1 + b1, y1], [x1 - b1, y1], '#d81820'); S.viereck([x0 - b0 * 0.65, y0, 0.2], [x0 - b0 * 0.15, y0, 0.2], [x1 - b1 * 0.15, y1, 0.2], [x1 - b1 * 0.65, y1, 0.2], '#ff7068'); S.viereck([x0 + b0 * 0.5, y0, 0.2], [x0 + b0, y0, 0.2], [x1 + b1, y1, 0.2], [x1 + b1 * 0.5, y1, 0.2], '#8e0c14'); }
    S.feld(-3.6, -4, 7.2, 3, '#e0b040', 0.4); S.feld(-3.6, -2, 7.2, 1, '#ffe08a', 0.5); S.ring(0, 0.4, 0.8, 1.9, '#e0b040', 0.4);
    return { schnur: { laenge: 6, breite: 1.2, farbe: '#e8d8a0' }, koerper: [{ S, spreiz: 0, traege: 0.03 }] };
  },
  mikrofon() {
    const S = sammler(); S.feld(-1.6, -3, 3.2, 3.5, '#0c0d10', -0.1);
    S.viereck([-6.4, -4.5], [6.4, -4.5], [5.2, -19], [-5.2, -19], '#4a505c'); S.viereck([-6.4, -4.5], [6.4, -4.5], [5.6, -2.6], [-5.6, -2.6], '#8a92a0'); S.viereck([-6.4, -4.5, 0.1], [-5, -4.5, 0.1], [-4, -19, 0.1], [-5.2, -19, 0.1], '#7c8492');
    for (let y = -7; y > -13; y -= 1.8) S.feld(-3.6, y, 7.2, 0.9, '#16181c', 0.2); S.kreis(0, -15.6, 1.6, '#d8a838', 0.2, 8); S.feld(5.4, -12, 1.8, 5, '#d8281c', 0);
    return { schnur: { laenge: 15, breite: 1.5, farbe: '#2c2f36', wellen: 2.4 }, koerper: [{ S, spreiz: 0, traege: 0.03 }] };
  },
  uhr() {
    const S = sammler(); S.kreis(0.5, -9.5, 9.3, '#50545c', -0.2, 18); S.kreis(0, -9, 9, '#dfe2e6', 0, 18); S.kreis(0, -9, 7.6, '#0c0d10', 0.1, 18);
    for (let i = 0; i <= 6; i++) { const w = ((210 - i * 40) * Math.PI) / 180, x = Math.cos(w) * 6, y = -9 + Math.sin(w) * 6; S.feld(x - 0.7, y - 0.7, 1.4, 1.4, i > 4 ? '#ff4a3a' : '#f0f0e8', 0.2); }
    S.viereck([-0.9, -10, 0.3], [0.7, -8.6, 0.3], [4.4, -5, 0.3], [3.8, -4.6, 0.3], '#ffb030'); S.kreis(0, -9, 1.4, '#c8ccd2', 0.4, 8); S.feld(-1.8, -0.8, 3.6, 2, '#2a2c32', -0.1); S.feld(-3, -14.4, 6, 1.6, '#8d9098', 0.2);
    return { schnur: { laenge: 11, breite: 1.8, farbe: '#d8281c' }, koerper: [{ S, spreiz: 0, traege: 0.02 }] };
  },
};
const SCHNUR = 16; // Stücke der Schnur

// lose Teile bauen: L = Eintrag des Autos { art, ort: [x, y, Abstand] … }, mp = Meter je Bildpunkt dort
export function baueLose(L, mp) {
  const W = CONFIG.innenraum.lose, buch = L.art === 'roadbook', A = buch ? null : ARTEN[L.art](), pos = [], farbe = [], c = new THREE.Color();
  // --- Roadbook: Brett, Spirale, drei Seiten aus je fünf Streifen (biegen sich) mit gezeichneten Zeilen
  const B = buch ? { b: L.breite, h: L.hoehe } : null, seiten = [], N = 5;
  if (buch) {
    const S = sammler(), { b, h } = B; S.feld(-b / 2 - 2, -h - 2, b + 4, h + 5, '#3a2c20', -1.2); S.feld(-b / 2 - 2, 1.6, b + 4, 1.4, '#6a5440', -1.1); S.feld(-b / 2, -h, b, h, '#d8d4c4', -0.8); // Brett, Stapel darunter
    pos.push(...S.p); farbe.push(...S.f); B.fest = pos.length / 3;
    const zeilen = (k) => { const l = []; for (let i = 0; i < 4; i++) { const y = 0.16 + i * 0.2; l.push([-0.42, y, 0.1 + 0.05 * ((i * 3 + k) % 3), 0.05, i % 2 ? '#c82820' : '#2a50b0'], [-0.2, y, 0.3 + 0.09 * ((i + k) % 3), 0.045, '#3a3c42']); } return l; };
    for (let k = 0; k < 3; k++) { // (jeder Punkt: [quer −0.5 … 0.5, Anteil 0 … 1 der Seitenhöhe, Lage davor])
      const q = [], feld = (x, u0, w, du, f, z) => { c.set(f); for (const [xx, u] of [[x, u0], [x + w, u0], [x + w, u0 + du], [x, u0], [x + w, u0 + du], [x, u0 + du]]) { q.push(xx, u, z); farbe.push(c.r, c.g, c.b); pos.push(0, 0, 0); } };
      for (let i = 0; i < N; i++) feld(-0.5, i / N, 1, 1 / N, ['#f4f0e2', '#ece8d8', '#f8f5ea'][(k + i) % 2 ? k : 0], 0); for (const [x, u, w, du, f] of zeilen(k)) feld(x, u, w, du, f, 0.35);
      seiten.push({ q: new Float32Array(q), ab: pos.length / 3 - q.length / 3 });
    }
    B.spirale = pos.length / 3; const R = sammler(); for (let i = 0; i < 9; i++) R.feld(-b / 2 + 1 + i * (b - 3) / 8, -1.4, 1.2, 3.4, '#aeb2ba', 1.6); pos.push(...R.p); farbe.push(...R.f);
  } else {
    c.set(A.schnur.farbe); for (let i = 0; i < SCHNUR * 6; i++) { pos.push(0, 0, 0); const hell = i % 12 < 6 || !A.schnur.wellen ? 1 : 2.6; farbe.push(c.r * hell, c.g * hell, c.b * hell); }
    for (const k of A.koerper) { k.ab = pos.length / 3; k.p = new Float32Array(k.S.p); pos.push(...k.S.p); farbe.push(...k.S.f); }
  }
  for (let i = 0; i < pos.length; i++) pos[i] *= mp;
  const geo = new THREE.BufferGeometry(), attr = new THREE.Float32BufferAttribute(pos, 3), a = attr.array; attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr); geo.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); mesh.name = 'innenraum-lose'; mesh.frustumCulled = false; // (die Punkte wandern)

  const G = Math.PI / 180, z = { a: 0, av: 0, b: 0, bv: 0, h: 0, hv: 0, uhr: 0, flug: false, seite: 1, tempo: 0 }, kx = new Float32Array(SCHNUR + 1), ky = new Float32Array(SCHNUR + 1), kz = new Float32Array(SCHNUR + 1);
  function setzePendel() {
    const l = A.schnur.laenge, sa = Math.sin(z.a), ca = Math.cos(z.a), sb = Math.sin(z.b), h = Math.max(-0.25, Math.min(1.2, z.h));
    // Ende der Schnur: hängend auf dem Kreis, schwebend höher und zur Seite (die Schnur wird schlaff)
    const x1 = l * sa + z.seite * h * W.schwebenSeite, y1 = -l * ca * (1 - h) + h * (L.schwebt ?? W.schwebenHoch), z1 = l * sb * 0.6 + h * 1.5;
    const schlaff = Math.max(0, l - Math.hypot(x1, y1)) * 0.9, cx = x1 * 0.5 - z.seite * schlaff, cy = y1 * 0.5 - (1 - h) * 0.4 * l * Math.abs(sa) - schlaff * 0.3;
    for (let i = 0; i <= SCHNUR; i++) { const t = i / SCHNUR, u = 1 - t, w = A.schnur.wellen && i > 0 && i < SCHNUR ? (i % 2 ? 1 : -1) * A.schnur.wellen : 0; kx[i] = 2 * u * t * cx + t * t * x1 + w; ky[i] = 2 * u * t * cy + t * t * y1; kz[i] = t * z1; }
    let o = 0; const br = A.schnur.breite / 2;
    for (let i = 0; i < SCHNUR; i++) {
      let dx = kx[i + 1] - kx[i], dy = ky[i + 1] - ky[i]; const d = Math.sqrt(dx * dx + dy * dy) || 1; dx = dx / d * br; dy = dy / d * br;
      for (let e = 0; e < 6; e++) { const j = e === 2 || e === 4 || e === 5 ? i + 1 : i, s = e === 1 || e === 2 || e === 4 ? 1 : -1; a[o++] = (kx[j] - dy * s) * mp; a[o++] = (ky[j] + dx * s) * mp; a[o++] = kz[j] * mp; }
    }
    const cb = Math.cos(z.b * 0.8), sbb = Math.sin(z.b * 0.8);
    for (let m = 0; m < A.koerper.length; m++) {
      const K = A.koerper[m], w = z.a * 1.1 + K.spreiz * G * (1 + 1.6 * Math.max(0, h)) + z.av * K.traege + z.seite * h * W.schwebenDrehen * G * (m % 2 ? -1 : 1), cw = Math.cos(w), sw = Math.sin(w), p = K.p; o = K.ab * 3;
      for (let i = 0; i < p.length; i += 3) { const y = p[i + 1] * cb, zz = p[i + 2] - p[i + 1] * sbb; a[o++] = (x1 + p[i] * cw - y * sw) * mp; a[o++] = (y1 + p[i] * sw + y * cw) * mp; a[o++] = (z1 + zz + m * 0.6) * mp; }
    }
  }
  // Seiten: am oberen Rand gebunden; sie heben sich mit dem Fahrtwind (Wellen), stehen im Sprung auf und klatschen bei der Landung zurück
  function setzeBuch() {
    const wind = Math.min(1, z.tempo / W.buchVoll), rutsch = z.a * W.buchRutsch, { b, h } = B;
    for (let k = 0; k < 3; k++) {
      const S = seiten[k], q = S.q, stark = wind * W.buchFlattern * (1 - k * 0.32), auf = Math.max(0, z.h) * (150 - k * 38) * G; let o = S.ab * 3;
      const welle = 0.55 + 0.3 * Math.sin(z.uhr * (9 + k * 1.7) + k * 2) + 0.15 * Math.sin(z.uhr * 23.7 + k), grund = Math.max(0, stark * G * welle + auf - z.b * 0.5);
      for (let i = 0; i < q.length; i += 3) {
        const u = q[i + 1], w = grund * (0.5 + 0.5 * u) + stark * G * 0.22 * Math.sin(z.uhr * 17 + k * 1.3 - u * 5) * u, r = h * u;
        a[o++] = (rutsch + q[i] * b + z.a * u * 3) * mp; a[o++] = (-r * Math.cos(w) + (2 - k) * 0.02) * mp; a[o++] = (r * Math.max(0, Math.sin(w)) * 0.8 + (2 - k) * 0.45 + q[i + 2] * (w > 1.5 ? -1 : 1)) * mp;
      }
    }
  }
  const setze = () => { if (buch) setzeBuch(); else setzePendel(); attr.needsUpdate = true; };
  setze();
  return {
    mesh, z, dreiecke: pos.length / 9,
    ruhe() { z.a = z.av = z.b = z.bv = z.h = z.hv = z.uhr = z.tempo = 0; z.flug = false; setze(); },
    // quer, laengs: Beschleunigung des Autos (m/s², + = links bzw. vorwärts); rau, phase: Rütteln; flug: in der Luft; schlag: Stärke der letzten Landung
    schritt(dt, quer, laengs, rau, phase, flug, schlag, tempo) {
      const w2 = Math.pow(2 * Math.PI * (L.hz || W.hz), 2), d = 2 * W.daempfung * Math.sqrt(w2), wh = 2 * Math.PI * (flug ? W.schwebenHz : W.fallHz);
      if (flug && !z.flug) { z.seite = quer + z.av * 2 >= 0 ? 1 : -1; z.av += z.seite * W.abheben; }
      if (!flug && z.flug) { z.hv -= W.schlagHoch * schlag; z.av -= z.seite * W.schlag * schlag; z.bv += W.schlag * 0.7 * schlag; } // (schlägt zurück)
      z.flug = flug;
      const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, g = flug ? 0.06 : 1, r = flug ? 0 : rau * W.ruetteln;
      for (let i = 0; i < n; i++) {
        const p = phase + i * 0.4, zq = (flug ? 0 : quer) / 9.81 + r * Math.sin(p * 1.3), zl = (flug ? 0 : laengs) / 9.81 + r * Math.sin(p * 0.9 + 1);
        z.av += (w2 * (zq - g * Math.sin(z.a)) - d * z.av) * h; z.bv += (w2 * (zl - g * Math.sin(z.b)) - d * z.bv) * h; z.a += z.av * h; z.b += z.bv * h;
        z.hv += (wh * wh * ((flug ? 1 : 0) - z.h) - 2 * (flug ? 0.8 : 0.35) * wh * z.hv) * h; z.h += z.hv * h;
        const m = W.max * G; if (Math.abs(z.a) > m) { z.a = Math.sign(z.a) * m; z.av *= -0.3; } if (Math.abs(z.b) > m) { z.b = Math.sign(z.b) * m; z.bv *= -0.3; } if (z.h < -0.25) { z.h = -0.25; z.hv *= -0.4; }
        z.tempo += (tempo - z.tempo) * Math.min(1, 6 * h); z.uhr += h * Math.min(1, z.tempo / 8);
      }
      setze();
    },
  };
}
