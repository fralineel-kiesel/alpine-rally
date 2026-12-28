// Fahrt aufzeichnen (M15): 20 Mal je Sekunde Ort, Höhe, Blickrichtung, Neigung, dazu Lenkung, Bremslicht, Gang, Drehzahl ... für den Geist (js/geist.js) und
// die Wiederholung (js/wiederholung.js). Liest nur, die Physik merkt nichts davon. Alles liegt in vorab angelegten Zahlenfeldern (kein Garbage).
// Die Uhr zählt die Physik-Schritte seit GO: So läuft ein Geist genau gleich, egal wie schnell der Rechner ist, und die Pause hält ihn an.
import { CONFIG } from './config.js';
import { REIHEN, BIT } from './geistcode.js';

const G = CONFIG.geist, JE_SEKUNDE = 120; // Physik-Schritte je Sekunde (main.js SCHRITT)
const STUFE = Object.fromEntries(REIHEN.map(([n, s]) => [n, s]));

// messen(m): trägt den Zustand des Autos in m ein (Felder wie REIHEN, w = Blickrichtung irgendwo zwischen -2 pi und 2 pi)
export function baueAufnahme(messen) {
  const platz = G.dauerMax * G.proSekunde + 2, reihen = {}; for (const [n] of REIHEN) reihen[n] = new Int32Array(platz);
  const m = { x: 0, z: 0, y: 0, w: 0, nx: 0, nz: 0, lenk: 0, dz: 0, gas: 0, lade: 0, gang: 0, bits: 0 };
  let schnitt = false, wAlt = 0, wDazu = 0, letzterStoss = null;
  const S = {
    an: false, laeuft: false, reihen, n: 0, schritte: 0, teiler: JE_SEKUNDE / G.proSekunde, zielSchritte: 0, voll: false,
    ereignisse: [],    // [{ t, art, ... }] für die Wiederholung (Aufprall, Schaden); nur bei einem Ereignis kommt etwas dazu
    get takt() { return JE_SEKUNDE / S.teiler; }, get zeit() { return S.schritte / JE_SEKUNDE; }, get zielZeit() { return S.zielSchritte / JE_SEKUNDE; },
    start(an) { S.an = an; S.laeuft = false; S.n = 0; S.schritte = 0; S.zielSchritte = 0; S.teiler = JE_SEKUNDE / G.proSekunde; S.voll = false; S.ereignisse.length = 0; letzterStoss = null; schnitt = false; wDazu = 0; },
    schnitt() { schnitt = true; },
    ereignis(e) { if (S.laeuft && S.an && S.ereignisse.length < 4000) { e.t = S.zeit; S.ereignisse.push(e); } },
    // Aufprall (wucht, Material): Schleifen an der Wand meldet sich in jedem Schritt, davon zählt nur das Stärkste alle 0.25 s
    stoss(wucht, art) { if (!S.laeuft || !S.an || !(wucht > 2.5) || S.ereignisse.length >= 4000) return; const l = letzterStoss; if (l && S.zeit - l.t < 0.25) { if (wucht > l.wucht) { l.wucht = wucht; l.stoff = art; } return; } letzterStoss = { t: S.zeit, art: 'stoss', wucht, stoff: art }; S.ereignisse.push(letzterStoss); },
    // Nach jedem festen Schritt: zustand = rennen.zustand. Der erste Aufruf mit laufender Zeit ist die Zeit 0
    schritt(zustand) {
      if (zustand === 'bereit') return;
      if (!S.laeuft) { if (zustand !== 'laeuft' || S.n) return; S.laeuft = true; } else S.schritte++;
      if (zustand === 'ziel' && !S.zielSchritte) S.zielSchritte = S.schritte;
      if (S.schritte % S.teiler === 0 && S.an && !S.voll) merke();
    },
    // Ziel erreicht und ausgerollt (oder lange genug gewartet)?
    ausgerollt(tempo) { return S.laeuft && S.zielSchritte > 0 && ((tempo < 0.2 && S.schritte > S.zielSchritte + 60) || S.schritte > S.zielSchritte + G.ausrollen * JE_SEKUNDE); },
    ende() { S.laeuft = false; },
    get brauchbar() { return S.an && !S.voll && S.n > 40 && S.zielSchritte > 0; }, // (genug für eine Wiederholung?)
  };
  function merke() {
    if (S.n >= platz) { if (S.teiler >= 48) { S.voll = true; return; } S.n = halbiere(reihen, S.n); S.teiler *= 2; if (S.schritte % S.teiler) return; } // (sehr lange Fahrt: gröber weiter)
    messen(m); let d = m.w - wAlt; if (S.n) { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; wDazu += d; } else wDazu = m.w; wAlt = m.w; m.w = wDazu;
    if (schnitt) { schnitt = false; m.bits |= BIT.schnitt; }
    const i = S.n++; for (let k = 0; k < REIHEN.length; k++) { const n = REIHEN[k][0]; reihen[n][i] = Math.round(m[n] / REIHEN[k][1]); }
  }
  return S;
}
// Jede zweite Stelle weglassen; Ergebnis: neue Anzahl
export function halbiere(R, n) {
  const neu = Math.ceil(n / 2);
  for (const [name] of REIHEN) for (let i = 0; i < neu; i++) R[name][i] = R[name][2 * i] | (name === 'bits' && i ? R.bits[2 * i - 1] & BIT.schnitt : 0);
  return neu;
}

// Eine Fahrt lesen: fahrt = { reihen, n, takt }. bei(t, aus) trägt den weichen Zustand zur Zeit t (Sekunden seit GO) ein, dazu vx, vz, tempo, ende
export function baueLeser(fahrt) {
  const R = fahrt.reihen, n = fahrt.n, T = fahrt.takt, E = new Float64Array(6); // (E: Ort und Tempo, so entsteht kein Garbage)
  function kurve(P, s, k, a, i, j, b, f) { // Hermite zwischen den Stellen i und j
    const p0 = P[i], p1 = P[j], m0 = a < i ? (p1 - P[a]) / 2 : p1 - p0, m1 = b > j ? (P[b] - p0) / 2 : p1 - p0, f2 = f * f, f3 = f2 * f;
    E[k] = (f === 0 ? p0 : f === 1 ? p1 : (2 * f3 - 3 * f2 + 1) * p0 + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * p1 + (f3 - f2) * m1) * s;
    E[k + 3] = ((6 * f2 - 6 * f) * p0 + (3 * f2 - 4 * f + 1) * m0 + (6 * f - 6 * f2) * p1 + (3 * f2 - 2 * f) * m1) * s;
  }
  return {
    fahrt, dauer: (n - 1) / T,
    bei(t, aus) {
      const u = Math.max(0, Math.min(n - 1, t * T)), i = Math.min(n - 2, Math.floor(u)), j = i + 1, cut = (k) => (R.bits[k] & BIT.schnitt) !== 0;
      if (n < 2) return aus; let f = u - i; if (cut(j) && f < 1) f = 0; // (hierher gesetzt: springen statt gleiten)
      const g = cut(j) ? 0 : 1, a = i > 0 && !cut(i) ? i - 1 : i, b = j < n - 1 && !cut(j + 1) ? j + 1 : j;
      kurve(R.x, STUFE.x, 0, a, i, j, b, f); kurve(R.z, STUFE.z, 1, a, i, j, b, f); kurve(R.y, STUFE.y, 2, a, i, j, b, f); // Ort: weiche Kurve durch die Stellen
      aus.x = E[0]; aus.z = E[1]; aus.y = E[2]; aus.vx = g * T * E[3]; aus.vz = g * T * E[4]; aus.vy = g * T * E[5];
      aus.w = (R.w[i] + (R.w[j] - R.w[i]) * f) * STUFE.w; aus.nx = (R.nx[i] + (R.nx[j] - R.nx[i]) * f) * STUFE.nx; aus.nz = (R.nz[i] + (R.nz[j] - R.nz[i]) * f) * STUFE.nz;
      aus.lenk = (R.lenk[i] + (R.lenk[j] - R.lenk[i]) * f) * STUFE.lenk; aus.gas = (R.gas[i] + (R.gas[j] - R.gas[i]) * f) * STUFE.gas; aus.lade = (R.lade[i] + (R.lade[j] - R.lade[i]) * f) * STUFE.lade;
      const q = f < 1 ? i : j; aus.gang = R.gang[q]; aus.bits = R.bits[q]; aus.dz = (R.gang[i] !== R.gang[j] ? R.dz[q] : R.dz[i] + (R.dz[j] - R.dz[i]) * f) * STUFE.dz;
      aus.ende = t * T >= n - 1; if (aus.ende) aus.vx = aus.vz = aus.vy = 0; aus.tempo = Math.sqrt(aus.vx * aus.vx + aus.vz * aus.vz); aus.stelle = i;
      return aus;
    },
  };
}
