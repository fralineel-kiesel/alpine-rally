// Rally (M13d): Plan würfeln, Spielstand prüfen und speichern, Zwischenstand rechnen. Keine Anzeige, kein Spiel:
// js/rallyfahrt.js führt durch die Rally, js/rallyseiten.js zeichnet die Seiten, js/gegner.js rechnet die Gegner.
//
// Spielstand (localStorage "alpineRally.rally"): { v, seed, laenge, stufe, faktor (Stärke der Gegner beim Start, M13e), pech (1 = Gegner können Pannen haben, M14; fehlt bei älteren), altBis (M16b: so viele Etappen wurden noch auf der Sierra von 0.16a gefahren, dort gelten die alten Gegnerzeiten; fehlt = alle), auto, lack, batterie, etappen: [{ strecke, zeit, wetter }],
//   nr (laufende Etappe ab 0), phase, zeiten: [{ zeit, strafe }] (Hundertstel), neustart (1 = noch da), begonnen, strafe (für die laufende
//   Etappe, Hundertstel), hinweis ('neustart' | 'strafe' nach einem Abbruch), schmutz (am Etappenstart), schmutzZiel,
//   schaden (am Etappenstart), schadenZiel (M14, js/schaden.js; null oder nicht da = heil),
//   reparatur (M14: Liste der Teile, die das Team repariert; null = noch nicht geplant) }
//   phase: 'plan' (Fahrplan), 'fahrt' (Vorschau und Etappe), 'stand' (Etappe fertig, Zwischenstand), 'service', 'ende' (Siegerehrung)
import { CONFIG } from './config.js';
import { STRECKEN } from './strecken.js';
import { AUTO_MODELLE } from './autos.js';
import { FAHRER, etappenZeiten } from './gegner.js';
import { zufall } from './util.js';
import { schreibe } from './speicher.js'; // M15: der Rally-Stand hat Vorrang vor Geistern
import { TEILE, ergaenze, gueltigerSchaden, istKaputt, repariere, summeMinuten } from './schaden.js'; // M14

const R = CONFIG.rally, VERSION = 1;
export const ALLE_LAENGEN = [...R.laengen, ...R.laengenAlt]; // (gültig bleiben auch die alten)
export const STUFEN = Object.keys(R.stufen), PHASEN = ['plan', 'fahrt', 'stand', 'service', 'ende'];
export const NAME = 'alpineRally.rally', NAME_WAHL = 'alpineRally.rallyWahl', NAME_BESTEN = 'alpineRally.rallyBesten';
const ZEITEN = CONFIG.tageszeit.zeiten;
export const SAUBER = { menge: 0, r: 0, g: 0, b: 0, hoch: false };

// --- Plan ----------------------------------------------------------------------------------------
const mische = (l, rnd) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 4 Etappen: jede Strecke einmal, vier verschiedene Tageszeiten, Wetter Zufall. 8 Etappen: jede Strecke zweimal, nie zweimal
// hintereinander; beim zweiten Mal andere Tageszeit und anderes Wetter (also jede einmal trocken und einmal nass)
// (bis 0.15b gab es drei Strecken und Rallys mit 3 oder 6 Etappen: Die laufen mit ihrem gespeicherten Plan weiter)
export function wuerflePlan(seed, laenge) {
  const rnd = zufall(seed >>> 0), ids = STRECKEN.map((s) => s.id).filter((id) => R.anker[id]), // (nur Strecken mit Gegnerzeiten)
     wetter = () => (rnd() < 0.5 ? 'regen' : 'trocken');
  if (laenge <= ids.length) { const z = mische(ZEITEN, rnd); return mische(ids, rnd).slice(0, laenge).map((strecke, i) => ({ strecke, zeit: z[i], wetter: wetter() })); }
  let folge; do folge = mische([...ids, ...mische(ids, rnd).slice(0, laenge - ids.length)], rnd); while (folge.some((s, i) => i && s === folge[i - 1]));
  const erste = {};
  return folge.map((strecke) => {
    const a = erste[strecke], zeit = mische(ZEITEN.filter((z) => !a || z !== a.zeit), rnd)[0];
    const e = { strecke, zeit, wetter: a ? (a.wetter === 'regen' ? 'trocken' : 'regen') : wetter() };
    if (!a) erste[strecke] = e;
    return e;
  });
}

export function neueRally({ laenge, stufe, auto, lack = null, batterie = 'auto', seed = Math.floor(Math.random() * 0xffffffff) }) {
  return { v: VERSION, seed: seed >>> 0, laenge, stufe, faktor: R.stufen[stufe], pech: 1, altBis: 0, auto, lack, batterie, etappen: wuerflePlan(seed, laenge), nr: 0, phase: 'plan', zeiten: [],
    neustart: 1, begonnen: false, strafe: 0, hinweis: null, schmutz: { ...SAUBER }, schmutzZiel: null, schaden: null, schadenZiel: null, reparatur: null, eingetragen: null };
}

// M14: Reparatur-Plan: nur im Service, nur kaputte Teile, jedes einmal, nie über der Zeit des Teams
const gueltigerPlan = (r) => r.reparatur === null || r.reparatur === undefined || (Array.isArray(r.reparatur) && r.phase === 'service' && istKaputt(r.schadenZiel) && new Set(r.reparatur).size === r.reparatur.length && r.reparatur.every((t) => TEILE.includes(t)) && summeMinuten(r.schadenZiel, r.reparatur) <= R.reparatur.minuten);
// Stimmt ein gespeicherter Stand? (kaputt, von Hand geändert oder aus einer anderen Version: nein)
export function gueltig(r) {
  try {
    const ganz = (x, von, bis) => Number.isInteger(x) && x >= von && x <= bis, dreck = (d) => ['menge', 'r', 'g', 'b'].every((k) => Number.isFinite(d[k]) && d[k] >= 0 && d[k] <= 1);
    if (r.v !== VERSION || !ganz(r.seed, 0, 0xffffffff) || !ALLE_LAENGEN.includes(r.laenge) || !STUFEN.includes(r.stufe) || !Object.keys(AUTO_MODELLE).includes(r.auto)) return false;
    if (r.faktor !== undefined && !(Number.isFinite(r.faktor) && r.faktor > 0.5 && r.faktor < 2)) return false;
    if (r.pech !== undefined && r.pech !== 1) return false;
    if (r.altBis !== undefined && !ganz(r.altBis, 0, r.laenge)) return false;
    if (!(r.lack === null || typeof r.lack === 'string') || !['auto', 'an', 'aus'].includes(r.batterie) || !PHASEN.includes(r.phase)) return false;
    if (r.etappen.length !== r.laenge || !r.etappen.every((e) => STRECKEN.some((s) => s.id === e.strecke) && ZEITEN.includes(e.zeit) && ['trocken', 'regen'].includes(e.wetter))) return false;
    const fertig = r.phase === 'plan' || r.phase === 'fahrt' ? r.nr : r.nr + 1;
    if (!ganz(r.nr, 0, r.laenge - 1) || r.zeiten.length !== fertig || (r.phase === 'ende') !== (fertig === r.laenge && r.phase !== 'stand')) return false;
    if (!r.zeiten.every((z) => ganz(z.zeit, 1, 1e8) && ganz(z.strafe, 0, 1e7)) || !ganz(r.neustart, 0, 1) || typeof r.begonnen !== 'boolean' || !ganz(r.strafe, 0, 1e7)) return false;
    return [null, 'neustart', 'strafe'].includes(r.hinweis) && dreck(r.schmutz) && gueltigerSchaden(r.schaden) && gueltigerSchaden(r.schadenZiel) && gueltigerPlan(r) && (r.schmutzZiel === null || dreck(r.schmutzZiel));
  } catch { return false; }
}

// --- Speicher ------------------------------------------------------------------------------------
// Normal localStorage, Proberally (?rallyprobe=1) sessionStorage: sie berührt die echte Rally nie. Geht der Browser-Speicher nicht,
// trägt window.name den Stand über das Neuladen zwischen den Etappen (bis der Tab zugeht; 'alpineRally' = nichts mehr drin, js/profil.js).
export function baueSpeicher(probe = false) {
  const name = probe ? `${NAME}Probe` : NAME, ort = () => (probe ? window.sessionStorage : window.localStorage);
  const imTab = () => (String(window.name).startsWith(`${name}=`) ? String(window.name).slice(name.length + 1) : null);
  const S = {
    // Kann der Browser etwas merken? (für den Hinweis im Rally-Menü)
    geht() { try { if (probe) ort().setItem(`${name}Test`, '1'); else if (!schreibe(`${name}Test`, '1')) return false; ort().removeItem(`${name}Test`); return true; } catch { return false; } },
    schreibe(r) {
      const text = JSON.stringify(r);
      try { if (probe) ort().setItem(name, text); else if (!schreibe(name, text)) throw new Error('voll'); if (imTab() != null) window.name = 'alpineRally'; return true; } catch { /* voll oder gesperrt */ }
      try { ort().removeItem(name); } catch { /* gesperrt */ }
      window.name = `${name}=${text}`; return false;
    },
    // { rally } oder { rally: null, kaputt: true }, wenn ein Stand da war, der nicht mehr passt (er ist dann weg)
    lies() {
      let text = imTab();
      if (text == null) try { text = ort().getItem(name); } catch { text = null; }
      if (text == null) return { rally: null, kaputt: false };
      try { const r = JSON.parse(text); if (gueltig(r)) { if (r.altBis === undefined) r.altBis = r.zeiten.length; /* (M16b: Rally aus 0.16a oder älter) */ ergaenze(r.schaden); ergaenze(r.schadenZiel); return { rally: r, kaputt: false }; } } catch { /* kein JSON */ }
      S.loesche(); return { rally: null, kaputt: true };
    },
    loesche() { try { ort().removeItem(name); } catch { /* gesperrt */ } if (imTab() != null) window.name = 'alpineRally'; },
  };
  return S;
}

// Länge und Stufe der letzten Rally (Vorwahl im Menü)
export function ladeWahl() {
  const w = { laenge: R.laengen[0], stufe: 'mittel' };
  try { const d = JSON.parse(window.localStorage.getItem(NAME_WAHL)); const alt = R.laengenAlt.indexOf(d.laenge); if (R.laengen.includes(d.laenge)) w.laenge = d.laenge; else if (alt >= 0) w.laenge = R.laengen[alt]; /* (3 → 4, 6 → 8) */ if (STUFEN.includes(d.stufe)) w.stufe = d.stufe; } catch { /* nichts gemerkt */ }
  return w;
}
export function merkeWahl(w) { try { window.localStorage.setItem(NAME_WAHL, JSON.stringify(w)); } catch { /* egal */ } }

// --- Reparatur (M14) --------------------------------------------------------------------------------
// Muss vor der Arbeit geplant werden? (etwas ist kaputt und TEAM STARTEN war noch nicht)
export const planNoetig = (r) => r.phase === 'service' && istKaputt(r.schadenZiel) && !r.reparatur;
export const schadenNachher = (r) => repariere(r.schadenZiel || null, r.reparatur || []);

// --- Ablauf (nur der Stand, gespeichert wird in js/rallyfahrt.js) ----------------------------------
export const letzte = (r) => r.nr === r.laenge - 1;
export const serviceFaellig = (r) => !letzte(r) && (r.nr + 1) % R.serviceNach === 0;
export function beginne(r) { r.phase = 'fahrt'; r.begonnen = true; r.hinweis = null; }
// Etappe im Ziel: Zeit in Sekunden, samt Strafsekunden der Fahrt; dazu die Strafe für einen Abbruch
export function imZiel(r, sekunden, schmutz, schaden = null) {
  r.zeiten.length = r.nr; r.zeiten.push({ zeit: Math.floor(sekunden * 100), strafe: r.strafe });
  r.begonnen = false; r.phase = 'stand'; r.schmutzZiel = { ...schmutz }; r.schadenZiel = schaden;
}
// Der eine Neustart (Pause oder Zielbildschirm): nur die neue Zeit zählt
export function nochmals(r) {
  if (r.neustart <= 0) return false;
  r.neustart = 0; r.zeiten.length = r.nr; if (r.altBis > r.nr) r.altBis = r.nr; r.schmutzZiel = null; r.schadenZiel = null; beginne(r); return true;
}
// Begonnene Etappe nicht beendet: kostet den Neustart, sonst Strafzeit (jedes Mal). Wird beim Fortsetzen gerechnet
export function abbruchBuchen(r) {
  if (!r.begonnen) return;
  r.begonnen = false;
  if (r.neustart > 0) { r.neustart = 0; r.hinweis = 'neustart'; } else { r.strafe += R.strafe * 100; r.hinweis = 'strafe'; }
}
export function naechsteEtappe(r) {
  r.schmutz = r.phase === 'service' ? { ...SAUBER } : r.schmutzZiel || { ...SAUBER };
  r.schaden = r.phase === 'service' ? schadenNachher(r) : r.schadenZiel || null; r.schadenZiel = null; r.reparatur = null; // (M14)
  r.schmutzZiel = null; r.nr++; r.phase = 'fahrt'; r.strafe = 0; r.hinweis = null; r.begonnen = false;
}

// --- Zwischenstand (Hundertstel) -----------------------------------------------------------------
let merk = { seed: null };
export function gegner(r) { // je Etappe die Liste aus js/gegner.js (einmal gerechnet)
  if (merk.seed !== r.seed || merk.auto !== r.auto || merk.stufe !== r.stufe || merk.faktor !== r.faktor || merk.pech !== r.pech || merk.altBis !== r.altBis || merk.laenge !== r.laenge || merk.plan !== r.etappen) merk = { seed: r.seed, auto: r.auto, stufe: r.stufe, faktor: r.faktor, pech: r.pech, altBis: r.altBis, laenge: r.laenge, plan: r.etappen, l: r.etappen.map((_, i) => etappenZeiten(r, i)) };
  return merk.l;
}
const summe = (l) => l.reduce((a, b) => a + b, 0);
// Tabelle nach n beendeten Etappen, schnellste Gesamtzeit zuerst (bei Gleichstand der Spieler vorn)
export function tabelle(r, n = r.zeiten.length) {
  const G = gegner(r).slice(0, n), rang = (l, k) => l.forEach((z) => { z[`${k}Rang`] = 1 + l.filter((x) => x[k] < z[k]).length; });
  const l = [{ du: true, name: null, land: '', auto: r.auto, etappe: r.zeiten[n - 1].zeit + r.zeiten[n - 1].strafe, strafe: r.zeiten[n - 1].strafe, dreher: 0, panne: null, gesamt: summe(r.zeiten.slice(0, n).map((z) => z.zeit + z.strafe)) },
    ...FAHRER.map((f, i) => ({ du: false, name: f.name, land: f.land, auto: f.auto, etappe: G[n - 1][i].zeit, strafe: 0, dreher: G[n - 1][i].dreher, panne: G[n - 1][i].panne, gesamt: summe(G.map((e) => e[i].zeit)) }))];
  rang(l, 'etappe'); rang(l, 'gesamt');
  l.sort((a, b) => a.gesamt - b.gesamt || b.du - a.du);
  for (const z of l) z.rueck = z.gesamt - l[0].gesamt;
  return l;
}
export const meineZeile = (r, n) => tabelle(r, n).find((z) => z.du);
// Am Checkpoint n: Rang dieser Etappe und Abstand zum schnellsten Gegner (minus = man führt)
export function cpStand(r, n, sekunden) {
  const ich = Math.floor(sekunden * 100) + r.strafe, G = gegner(r)[r.nr]; let vor = 0, best = Infinity;
  for (const g of G) { const z = g.cps[n]; if (z < ich) vor++; if (z < best) best = z; }
  return { rang: vor + 1, abstand: ich - best };
}

// --- Rally-Bestenliste: Top 5 je Länge und Stufe ---------------------------------------------------
export const BESTEN_ANZAHL = 5;
const schluessel = (laenge, stufe) => `${laenge}-${stufe}`;
function besteLesen() { try { const d = JSON.parse(window.localStorage.getItem(NAME_BESTEN)); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch { return {}; } }
export function ladeBeste(laenge, stufe) {
  const l = besteLesen()[schluessel(laenge, stufe)];
  return (Array.isArray(l) ? l : []).filter((e) => e && Number.isInteger(e.gesamt) && e.gesamt > 0 && Number.isInteger(e.rang)).sort((a, b) => a.gesamt - b.gesamt).slice(0, BESTEN_ANZAHL);
}
// Ergebnis: Platz in der Liste (1-5, 0 = nicht drin)
export function trageEin(r, datum = new Date().toISOString()) {
  const ich = meineZeile(r), l = ladeBeste(r.laenge, r.stufe), e = { gesamt: ich.gesamt, rang: ich.gesamtRang, auto: r.auto, datum };
  let i = 0; while (i < l.length && l[i].gesamt <= e.gesamt) i++;
  l.splice(i, 0, e);
  const d = besteLesen(); d[schluessel(r.laenge, r.stufe)] = l.slice(0, BESTEN_ANZAHL);
  if (!schreibe(NAME_BESTEN, JSON.stringify(d))) return 0;
  return i < BESTEN_ANZAHL ? i + 1 : 0;
}
// Sicherung (M15): alles herausgeben, prüfen, zusammenführen (keine doppelten)
export const alleBesten = () => besteLesen();
// Längen für die Bestenliste: die heutigen, dazu alte, in denen etwas steht
export const bestenLaengen = () => { const d = besteLesen(); return ALLE_LAENGEN.filter((n) => R.laengen.includes(n) || STUFEN.some((s) => (d[schluessel(n, s)] || []).length)); };
export const bestenOk = (d) => !!d && typeof d === 'object' && !Array.isArray(d) && Object.entries(d).every(([k, l]) => ALLE_LAENGEN.some((n) => STUFEN.some((s) => schluessel(n, s) === k)) && Array.isArray(l) && l.length <= BESTEN_ANZAHL
  && l.every((e) => e && typeof e === 'object' && Number.isInteger(e.gesamt) && e.gesamt > 0 && e.gesamt < 1e9 && Number.isInteger(e.rang) && e.rang > 0 && e.rang < 100 && Object.hasOwn(AUTO_MODELLE, e.auto) && typeof e.datum === 'string' && e.datum.length < 30 && !Number.isNaN(Date.parse(e.datum))));
export function nimmBesteDazu(d) {
  const da = besteLesen(); let neu = 0;
  for (const [k, l] of Object.entries(d)) { const alt = Array.isArray(da[k]) ? da[k] : [], dazu = l.filter((e) => !alt.some((a) => a.gesamt === e.gesamt && a.datum === e.datum)).map(({ gesamt, rang, auto, datum }) => ({ gesamt, rang, auto, datum })); if (dazu.length) { da[k] = [...alt, ...dazu].sort((a, b) => a.gesamt - b.gesamt).slice(0, BESTEN_ANZAHL); neu += dazu.length; } }
  return neu ? schreibe(NAME_BESTEN, JSON.stringify(da)) : true;
}
export function loescheBeste() { try { window.localStorage.removeItem(NAME_BESTEN); } catch { /* gesperrt */ } }

// Zeit als Text: 2:23.58 (ohne führende Null, für die schmale Tabelle), Abstand +3.42 / +1:03.42
export function kurzZeit(h) { const s = Math.floor(h / 100); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${String(h % 100).padStart(2, '0')}`; }
// (in der Tabelle ab einer Minute nur Zehntel: +1:03.4, sonst wird die Spalte zu breit)
export const abstandKurz = (h) => (h >= 6000 ? abstandText(h).slice(0, -1) : abstandText(h));
export function abstandText(h) { const a = Math.abs(h), z = h < 0 ? '-' : '+'; return a >= 6000 ? z + kurzZeit(a) : `${z}${Math.floor(a / 100)}.${String(a % 100).padStart(2, '0')}`; }
