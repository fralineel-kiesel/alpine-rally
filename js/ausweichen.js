// Fahrlinie für den Testfahrer (tools/testfahrer-browser.js) und die Demofahrt im Menü (js/demofahrt.js), seit M16b.
// Beide folgen sonst der Strassenmitte. Auf Strecken mit Hindernissen auf der Strasse (Streckendatei "hindernisse") oder einem engen Tor
// ("torbogen") fahren sie um "versatz" Meter neben der Mitte (+ = rechts), weich hinein und wieder hinaus.
// Dazu bei hohem Tempo eine genauere Lenkung (schneller Slalom der Sierra). Ohne diese Felder (Alpen, Finnland, Skigebiet) ist
// alles aus: Dort lenken beide Bit für Bit wie vorher. Kein Einfluss auf den Spieler.
import { STRECKE } from './streckenlader.js';

const E = (STRECKE && STRECKE.fahrlinie) || null;
export const ausweichenAn = !!E;

// Versatz je Streckenpunkt: orte = [{ s, lat, vor, nach }] (ab s - vor bis s + nach voll, davor und danach je E.rampe Meter Übergang)
export function baueAusweichen(strecke) {
  if (!E) return null;
  const n = strecke.anzahl, versatz = new Float32Array(n);
  for (const o of E.orte || []) {
    const [s, lat, vor = 6, nach = 6] = o;
    for (let i = 0; i < n; i++) {
      const m = strecke.s[i], d = m < s - vor ? s - vor - m : m > s + nach ? m - s - nach : 0;
      if (d >= E.rampe) continue;
      const u = 1 - d / E.rampe; versatz[i] += lat * u * u * (3 - 2 * u);
    }
  }
  const xs = Float64Array.from(strecke.px), zs = Float64Array.from(strecke.pz);
  for (let i = 0; i < n; i++) { xs[i] -= strecke.tz[i] * versatz[i]; zs[i] += strecke.tx[i] * versatz[i]; }
  // Lenkung (-1..1, + = rechts) zum Punkt voraus auf dem Pfad: langsam wie immer (Verstärkung 2.5), schnell fester (Anteil u nach Tempo)
  function lenkung(pfad, idx, x, z, richtung, v) {
    const ziel = (vor) => { const k = Math.min(pfad.n - 1, idx + Math.round(vor)), w = Math.atan2(pfad.xs[k] - x, pfad.zs[k] - z) - richtung; return Math.atan2(Math.sin(w), Math.cos(w)); };
    const u = Math.max(0, Math.min(1, (v - E.schnellAb) / (E.schnellBis - E.schnellAb)));
    const l = -ziel(5 + v * 0.35) * 2.5 * (1 - u) - (u > 0 ? ziel(4 + v * 0.45) * 6.5 * u : 0);
    return Math.max(-1, Math.min(1, l));
  }
  return { xs, zs, versatz, lenkung };
}
