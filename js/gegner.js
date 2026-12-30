// Die sieben Gegner der Rally (M13d): Zeiten und Zwischenzeiten jeder Etappe, reine Rechnung ohne Spiel.
// Alles folgt aus dem Zufalls-Startwert der Rally: Gleicher Startwert = genau dieselben Zeiten, auch nach Neustart oder Fortsetzen.
// Alle Zeiten hier sind ganze Hundertstel (so stimmt jede Summe in der Tabelle). Schrauben: CONFIG.rally.
import { CONFIG } from './config.js';
import { zufall } from './util.js';

const R = CONFIG.rally;
export const FAHRER = R.fahrer;

// So schnell wäre Lino mit diesem Auto auf dieser Etappe (Sekunden): Anker mal Auto mal Wetter mal Nacht
// alt (M16b): Werte von 0.16a, für Etappen, die in einer damals begonnenen Rally schon gefahren sind (die Sierra hat jetzt einen neuen Verlauf)
export function ankerZeit(etappe, auto, alt = false) {
  const W = (alt && R.alt016[etappe.strecke]) || { anker: R.anker[etappe.strecke], autoZeiten: R.autoZeiten[etappe.strecke], nass: R.nass[etappe.strecke] }, A = W.anker, T = W.autoZeiten;
  return A.zeit * ((T[auto] || T[A.auto]) / T[A.auto]) * (etappe.wetter === 'regen' ? W.nass : 1) * (etappe.zeit === 'nacht' ? R.nacht : 1);
}

// Stärke der Gegner in dieser Rally: beim Start gemerkt (M13e). Ein Stand aus 0.13d kennt den Wert nicht: dann gelten die Werte von damals
export const stufenFaktor = (rally) => rally.faktor ?? R.stufenAlt[rally.stufe];

// Pannen (M14): Platten, Motor, Lenkung. Eigene Zufallsfolge aus dem Startwert: Die übrigen Zeiten bleiben genau dieselben. Nur Rallys mit pech
// (ab 0.14 gestartet): Eine laufende Rally aus 0.13f behält ihre Zeiten. Ergebnis: Liste { nr (Etappe), i (Fahrer), art, zeit (Hundertstel), stelle (0..1) }
export function pannen(rally) {
  if (!rally.pech) return []; const P = R.pannen, arten = Object.keys(P.arten), rnd = zufall((Math.imul(rally.seed ^ 0x2c1b3c6d, 1664525) + 1013904223) >>> 0), l = [];
  for (let ab = 0; ab < rally.laenge; ab += 3) {
    let w = rnd(), zahl = 0; while (zahl < P.wieViele.length - 1 && w >= P.wieViele[zahl]) { w -= P.wieViele[zahl]; zahl++; }
    for (let k = 0; k < 3; k++) { // (immer gleich viele Zufallszahlen; nie zwei Pannen auf derselben Fahrt)
      const platz = Math.floor(rnd() * 3 * FAHRER.length), art = arten[Math.floor(rnd() * arten.length)], [a, b] = P.arten[art], zeit = Math.floor(100 * (a + (b - a) * rnd())), stelle = rnd(), nr = ab + Math.floor(platz / FAHRER.length), i = platz % FAHRER.length;
      if (k < zahl && !l.some((x) => x.nr === nr && x.i === i)) l.push({ nr, i, art, zeit, stelle });
    }
  }
  return l;
}

// Alle Gegner auf der Etappe nr: Liste wie FAHRER, je { zeit, cps, dreher, panne } (dreher = verlorene Hundertstel, meistens 0; panne = null oder { art, zeit }, M14)
export function etappenZeiten(rally, nr) {
  const e = rally.etappen[nr], F = R.feld, rnd = zufall((Math.imul(rally.seed ^ 0x5bd1e995, 31) + Math.imul(nr + 1, 0x9e3779b1)) >>> 0);
  const alt = nr < (rally.altBis ?? Infinity), anteile = (alt && R.alt016[e.strecke] ? R.alt016[e.strecke] : { anteile: R.anteile[e.strecke] }).anteile; // (M16b)
  const basis = ankerZeit(e, rally.auto, alt) * stufenFaktor(rally), spanne = (a, b) => a + (b - a) * rnd();
  // Rohwert je Fahrer: Grundstärke, Strecke, Tagesform. Danach auf das Feld gestreckt: vorne etwa der Anker, hinten ca. 10 % dahinter
  const roh = FAHRER.map((f) => f.staerke + (f.lieblings === e.strecke || f.heim === e.strecke ? F.lieblings : f.schwach === e.strecke || f.auchSchwach === e.strecke ? F.schwach : 0) + spanne(-F.form, F.form));
  const min = Math.min(...roh), max = Math.max(...roh), vorne = spanne(-F.vorne, F.vorne), hinten = spanne(...F.hinten);
  const pech = pannen(rally).filter((x) => x.nr === nr);
  return roh.map((r, i) => {
    const zeit = basis * (1 + vorne + (hinten - vorne) * (r - min) / (max - min));
    const panne = rnd() < F.dreher, stelle = rnd(), verlust = panne ? spanne(...F.dreherZeit) : spanne(0, 0); // (immer gleich viele Zufallszahlen)
    const eigen = spanne(-0.004, 0.004); // (jeder ist mal am Anfang, mal am Schluss etwas schneller)
    const cps = anteile.map((a) => Math.floor(100 * (zeit * (a + eigen * 4 * a * (1 - a)) + (panne && stelle < a ? verlust : 0))));
    const p = pech.find((x) => x.i === i), dazu = p ? p.zeit : 0; if (p) anteile.forEach((a, k) => { if (p.stelle < a) cps[k] += dazu; }); // (die Zwischenzeiten nach der Panne passen dazu)
    return { zeit: Math.floor(100 * (zeit + verlust)) + dazu, cps, dreher: Math.floor(100 * verlust), panne: p ? { art: p.art, zeit: p.zeit } : null };
  });
}
