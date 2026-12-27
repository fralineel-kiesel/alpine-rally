// Die sieben Gegner der Rally (M13d): Zeiten und Zwischenzeiten jeder Etappe, reine Rechnung ohne Spiel.
// Alles folgt aus dem Zufalls-Startwert der Rally: Gleicher Startwert = genau dieselben Zeiten, auch nach Neustart oder Fortsetzen.
// Alle Zeiten hier sind ganze Hundertstel (so stimmt jede Summe in der Tabelle). Schrauben: CONFIG.rally.
import { CONFIG } from './config.js';
import { zufall } from './util.js';

const R = CONFIG.rally;
export const FAHRER = R.fahrer;

// So schnell wäre Lino mit diesem Auto auf dieser Etappe (Sekunden): Anker mal Auto mal Wetter mal Nacht
export function ankerZeit(etappe, auto) {
  const A = R.anker[etappe.strecke], T = R.autoZeiten[etappe.strecke];
  return A.zeit * ((T[auto] || T[A.auto]) / T[A.auto]) * (etappe.wetter === 'regen' ? R.nass[etappe.strecke] : 1) * (etappe.zeit === 'nacht' ? R.nacht : 1);
}

// Stärke der Gegner in dieser Rally: beim Start gemerkt (M13e). Ein Stand aus 0.13d kennt den Wert nicht: dann gelten die Werte von damals
export const stufenFaktor = (rally) => rally.faktor ?? R.stufenAlt[rally.stufe];

// Alle Gegner auf der Etappe nr: Liste wie FAHRER, je { zeit, cps, dreher } (dreher = verlorene Hundertstel, meistens 0)
export function etappenZeiten(rally, nr) {
  const e = rally.etappen[nr], F = R.feld, rnd = zufall((Math.imul(rally.seed ^ 0x5bd1e995, 31) + Math.imul(nr + 1, 0x9e3779b1)) >>> 0);
  const basis = ankerZeit(e, rally.auto) * stufenFaktor(rally), spanne = (a, b) => a + (b - a) * rnd();
  // Rohwert je Fahrer: Grundstärke, Strecke, Tagesform. Danach auf das Feld gestreckt: vorne etwa der Anker, hinten ca. 10 % dahinter
  const roh = FAHRER.map((f) => f.staerke + (f.lieblings === e.strecke ? F.lieblings : f.schwach === e.strecke ? F.schwach : 0) + spanne(-F.form, F.form));
  const min = Math.min(...roh), max = Math.max(...roh), vorne = spanne(-F.vorne, F.vorne), hinten = spanne(...F.hinten);
  return roh.map((r) => {
    const zeit = basis * (1 + vorne + (hinten - vorne) * (r - min) / (max - min));
    const panne = rnd() < F.dreher, stelle = rnd(), verlust = panne ? spanne(...F.dreherZeit) : spanne(0, 0); // (immer gleich viele Zufallszahlen)
    const eigen = spanne(-0.004, 0.004); // (jeder ist mal am Anfang, mal am Schluss etwas schneller)
    const cps = R.anteile[e.strecke].map((a) => Math.floor(100 * (zeit * (a + eigen * 4 * a * (1 - a)) + (panne && stelle < a ? verlust : 0))));
    return { zeit: Math.floor(100 * (zeit + verlust)), cps, dreher: Math.floor(100 * verlust) };
  });
}
