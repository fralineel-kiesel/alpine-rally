// Geister im Browser (M15): je Strecke, Auto und trocken/nass die schnellste aufgezeichnete Fahrt, dazu je Strecke der letzte fertige Lauf und die Geister von Freunden.
// Jeder Geist hat einen eigenen Namen im Speicher (alpineRally.geist:<etappe>:<auto>:<t|n>, ...:letzter, alpineRally.freund:<etappe>:<nummer>). etappe enthält den
// Streckenstand (revision): Ändert sich der Strassenverlauf, gelten alte Geister nicht mehr. Geht der Speicher nicht, gelten sie bis zum Neuladen.
//   Ein Geist: { v, art: 'geist', strecke, etappe, auto, lack, name, land, nass (0 | 1), tag (Tageszeit), datum, zeit (s, wie die Bestzeit), fahrt (s bis ins Ziel ohne
//   Strafzeit), cps, spur (Hundertstel je 10 m, js/vergleich.js, als Abstände), takt (Stellen je Sekunde), n, daten (js/geistcode.js) }
import { CONFIG } from './config.js';
import { AUTO_MODELLE } from './autos.js';
import { STRECKEN } from './strecken.js';
import { hundertstel } from './bestzeiten.js';
import { LAENDER, saubererName } from './profil.js';
import { FASSUNG, packe, entpacke } from './geistcode.js';
import { baueLeser, halbiere } from './aufnahme.js';
import { GEIST, FREUND, verlust } from './speicher.js';

const G = CONFIG.geist, imTab = new Map(); // imTab: Name -> Text, wenn der Browser-Speicher nicht geht
let merk = new Map(), merkNr = 0;          // Name -> geprüfter Geist (oder null), damit das Menü nicht bei jedem Zeichnen neu liest
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', () => { merk = new Map(); }); // (anderer Tab)
export const vergiss = () => { merk = new Map(); };

export const bestName = (etappe, auto, nass) => `${GEIST}${etappe}:${auto}:${nass ? 'n' : 't'}`, letzterName = (etappe) => `${GEIST}${etappe}:letzter`;

// Stimmt ein Geist? Streng, auch für fremde Dateien: jede Zahl, jeder Name. Ergebnis: null = ja, sonst was nicht passt (Text-Schlüssel hinter 'datei.')
const zahl = (x, von, bis) => typeof x === 'number' && Number.isFinite(x) && x >= von && x <= bis, ganz = (x, von, bis) => Number.isInteger(x) && x >= von && x <= bis;
export function pruefe(g) {
  if (!g || typeof g !== 'object' || g.art !== 'geist') return 'keinGeist';
  if (g.v !== FASSUNG) return 'fassung';
  if (!STRECKEN.some((s) => s.id === g.strecke) || typeof g.etappe !== 'string' || !/^[\w-]{1,60}$/.test(g.etappe)) return 'strecke';
  const m = typeof g.auto === 'string' && Object.hasOwn(AUTO_MODELLE, g.auto) ? AUTO_MODELLE[g.auto] : null; if (!m || !m.lackierungen.includes(g.lack)) return 'auto';
  if (typeof g.name !== 'string' || g.name.length > 20 || g.name !== saubererName(g.name) || !LAENDER.includes(g.land)) return 'name';
  if (!(g.nass === 0 || g.nass === 1) || !CONFIG.tageszeit.zeiten.includes(g.tag) || !(typeof g.datum === 'string' && g.datum.length < 30 && !Number.isNaN(Date.parse(g.datum)))) return 'kaputt';
  if (!zahl(g.zeit, 10, 36000) || !zahl(g.fahrt, 10, g.zeit + 0.05) || !Array.isArray(g.cps) || g.cps.length > 30 || !g.cps.every((c) => c === null || zahl(c, 0, g.zeit))) return 'kaputt';
  if (!(g.spur === null || (Array.isArray(g.spur) && g.spur.length > 1 && g.spur.length < 3000 && g.spur.every((d) => ganz(d, 0, 4e6)) && Math.abs(g.spur.reduce((a, b) => a + b, 0) - g.zeit * 100) < 2))) return 'kaputt';
  if (![20, 10, 5, 2.5].includes(g.takt) || !ganz(g.n, 10, G.dauerMax * G.proSekunde + 2) || g.n / g.takt < g.fahrt - 1 || g.n / g.takt > g.fahrt + G.ausrollen + 2) return 'kaputt';
  if (typeof g.daten !== 'string' || g.daten.length > 60000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(g.daten)) return 'kaputt';
  return null;
}
// Aufzeichnung auspacken: Leser (js/aufnahme.js) oder null, wenn sie kaputt ist oder das Auto darin unmöglich schnell ist
export function oeffne(g) {
  const reihen = entpacke(g.daten, g.n); if (!reihen) return null; const { x, z, bits } = reihen, weit = 110 / g.takt * 100; // (110 m/s, Stufe 1 cm)
  for (let i = 1; i < g.n; i++) if (!(bits[i] & 16) && Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]) > weit) return null;
  return baueLeser({ reihen, n: g.n, takt: g.takt });
}
export const spurVon = (g) => { if (!g.spur) return null; let h = 0; return g.spur.map((d) => (h += d) / 100); }; // (für den Live-Vergleich)

// --- Lesen ---------------------------------------------------------------------------------------------
const roh = (name) => { if (imTab.has(name)) return imTab.get(name); try { return window.localStorage.getItem(name); } catch { return null; } };
export function lade(name) {
  if (merkNr !== verlust.nr) { merkNr = verlust.nr; merk = new Map(); } if (merk.has(name)) return merk.get(name);
  let g = null; try { const d = JSON.parse(roh(name)); if (d && !pruefe(d)) g = d; } catch { /* kaputt: wie keiner */ }
  merk.set(name, g); return g;
}
export function namen(anfang) {
  const l = new Set([...imTab.keys()].filter((n) => n.startsWith(anfang))); try { const L = window.localStorage; for (let i = 0; i < L.length; i++) { const n = L.key(i); if (n.startsWith(anfang)) l.add(n); } } catch { /* gesperrt */ }
  return [...l].sort();
}
const passt = (g, etappe) => (g && g.etappe === etappe ? g : null);
export const bester = (etappe, auto, nass) => { const g = passt(lade(bestName(etappe, auto, nass)), etappe); return g && g.auto === auto && !!g.nass === !!nass ? g : null; };
export const letzter = (etappe) => passt(lade(letzterName(etappe)), etappe);
export const freunde = (etappe = null) => namen(FREUND).map((name) => ({ name, geist: lade(name) })).filter((f) => f.geist && (etappe === null || f.geist.etappe === etappe));
// Welcher Geist gilt? wahl = einstellungen.geist. Ergebnis: { art: 'aus' | 'best' | 'letzter' | 'freund', geist oder null }
export function gewaehlt(wahl, etappe, auto, nass) {
  if (wahl === 'aus') return { art: 'aus', geist: null };
  if (wahl === 'letzter') return { art: 'letzter', geist: letzter(etappe) };
  if (wahl.startsWith(FREUND)) { const g = passt(lade(wahl), etappe); if (g) return { art: 'freund', geist: g }; } // (Freund von einer anderen Strecke: Bestzeit)
  return { art: 'best', geist: bester(etappe, auto, nass) };
}

// --- Schreiben -----------------------------------------------------------------------------------------
function setze(name, g) { const text = JSON.stringify(g); merk.delete(name); if (schreibeGeist(name, text)) { imTab.delete(name); return true; } imTab.set(name, text); return false; }
// Ein Geist verdrängt nie etwas anderes: Ist der Speicher voll, gilt er nur bis zum Neuladen
function schreibeGeist(name, text) { try { window.localStorage.setItem(name, text); return true; } catch { return false; } }
export function entferne(name) { merk.delete(name); imTab.delete(name); try { window.localStorage.removeItem(name); } catch { /* gesperrt */ } }

// Aus einer fertigen Aufzeichnung (js/aufnahme.js) einen Geist machen. kopf = alles ausser takt, n, daten, spur; spur = Liste in Sekunden oder null.
export function machGeist(kopf, aufnahme, spur) {
  let n = aufnahme.n, takt = aufnahme.takt, reihen = aufnahme.reihen, daten = packe(reihen, n);
  if (daten.length > G.zeichenMax) reihen = Object.fromEntries(Object.entries(reihen).map(([k, r]) => [k, r.slice(0, n)]));
  while (daten.length > G.zeichenMax && takt > 2.5) { n = halbiere(reihen, n); takt /= 2; daten = packe(reihen, n); }
  const h = spur && spur.map((t) => Math.round(t * 100));
  return { v: FASSUNG, art: 'geist', ...kopf, spur: h && h.map((x, i) => x - (i ? h[i - 1] : 0)), takt, n, daten };
}
// Eigene Fahrt eintragen: immer als letzter Lauf, und als Geist der Bestzeit, wenn es für Auto und Wetter noch keinen schnelleren gibt.
// Ergebnis: { best (neu eingetragen), gespeichert (false = nur bis zum Neuladen) }
export function trageEin(g) {
  if (pruefe(g)) return { best: false, gespeichert: false };
  const alt = bester(g.etappe, g.auto, g.nass), best = !alt || hundertstel(g.zeit) < hundertstel(alt.zeit); let ok = true;
  if (best) ok = setze(bestName(g.etappe, g.auto, g.nass), g);
  return { best, gespeichert: setze(letzterName(g.etappe), g) && ok };
}
// Freund-Geist ablegen (dieselbe Fahrt zweimal: ein Eintrag). Ergebnis: Name oder null (kein Platz)
export function legeFreundAb(g) {
  let h = 2166136261; for (const c of `${g.name}|${g.land}|${g.auto}|${g.nass}|${g.zeit}|${g.daten}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const name = `${FREUND}${g.etappe}:${h.toString(36)}`; if (schreibeGeist(name, JSON.stringify(g))) { merk.delete(name); return name; } return null;
}
// Eigenen Geist aus einer Sicherung zurückholen, nur wenn er schneller ist als der, der da ist. Ergebnis: 'neu', 'da' oder 'voll'
export function holeZurueck(g, alsLetzter) {
  const name = alsLetzter ? letzterName(g.etappe) : bestName(g.etappe, g.auto, g.nass), alt = alsLetzter ? letzter(g.etappe) : bester(g.etappe, g.auto, g.nass);
  if (alt && (alsLetzter ? Date.parse(alt.datum) >= Date.parse(g.datum) : hundertstel(alt.zeit) <= hundertstel(g.zeit))) return 'da';
  if (!schreibeGeist(name, JSON.stringify(g))) return 'voll'; imTab.delete(name); merk.delete(name); return 'neu';
}
export function loescheEigene() { for (const n of namen(GEIST)) entferne(n); }
