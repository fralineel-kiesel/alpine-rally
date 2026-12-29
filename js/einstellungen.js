// Einstellungen (seit M5a): Werte, Standardwerte aus config.js (Block "menue"), im Browser gespeichert.
// Fehlt der Browser-Speicher (blockiert, privat), läuft alles mit den Standardwerten weiter.

import { CONFIG } from './config.js';
import { schreibe } from './speicher.js'; // M15

const M = CONFIG.menue;
const STANDARD = M.standard;
export const AKTIONEN = Object.keys(STANDARD.tasten); // gas, bremse, links, rechts, handbremse, zurueck, notes, hud (M6)

const kopieTasten = (q) => Object.fromEntries(AKTIONEN.map((a) => [a, [...q[a]]]));

// Aktuelle Werte (immer dasselbe Objekt)
export const einstellungen = { ...STANDARD, tasten: kopieTasten(STANDARD.tasten), lacke: { ...STANDARD.lacke } };

const beobachter = [];
// f(name, wert) wird nach jeder Änderung aufgerufen
export function beiAenderung(f) { beobachter.push(f); }

let speicherOk = true;
export const speicherVorhanden = () => speicherOk;

// Gespeicherte Werte prüfen: nur bekannte Namen mit passendem Wert übernehmen
function uebernimm(d) {
  if (!d || typeof d !== 'object') return;
  const ganz = (w, n) => Number.isInteger(w) && w >= 0 && w < n;
  if (typeof d.vollbild === 'boolean') einstellungen.vollbild = d.vollbild;
  if (ganz(d.aufloesung, M.aufloesungen.length)) einstellungen.aufloesung = d.aufloesung;
  // M10c.1: AUTO. Alte Speicherstände ohne aufloesungAuto: 320x180 (der alte Standard) wird einmalig zu AUTO,
  // 480x270 und 640x360 bleiben fest eingestellt
  if (typeof d.aufloesungAuto === 'boolean') einstellungen.aufloesungAuto = d.aufloesungAuto;
  else if (ganz(d.aufloesung, M.aufloesungen.length)) { einstellungen.aufloesungAuto = d.aufloesung === 0; einstellungen.migriert = d.aufloesung === 0; }
  if (ganz(d.autoStufe, M.aufloesungen.length)) einstellungen.autoStufe = d.autoStufe;
  if (d.einheit === 'kmh' || d.einheit === 'mph') einstellungen.einheit = d.einheit;
  if (d.tacho === 'auto' || d.tacho === 'klassisch') einstellungen.tacho = d.tacho; // M8g (fehlt = auto)
  if (d.touch === 'auto' || d.touch === 'an' || d.touch === 'aus') einstellungen.touch = d.touch; // M9a (fehlt = auto)
  if (typeof d.touchAutoGas === 'boolean') einstellungen.touchAutoGas = d.touchAutoGas; // M9a.1 (fehlt = aus)
  if (d.haptik === 'aus' || d.haptik === 'knoepfe' || d.haptik === 'voll') einstellungen.haptik = d.haptik; // M9a.1 (fehlt = voll)
  if (d.knopfGroesse === 'klein' || d.knopfGroesse === 'normal' || d.knopfGroesse === 'gross') einstellungen.knopfGroesse = d.knopfGroesse; // M9a.2
  if (d.touchLayout === 'normal' || d.touchLayout === 'gespiegelt') einstellungen.touchLayout = d.touchLayout; // M9a.2
  if (d.hudGroesse === 'klein' || d.hudGroesse === 'mittel' || d.hudGroesse === 'gross') einstellungen.hudGroesse = d.hudGroesse; // M9a.2
  if (d.modus === 'einzel' || d.modus === 'rally') einstellungen.modus = d.modus; // M13f (fehlt = einzel)
  if (typeof d.schaeden === 'boolean') einstellungen.schaeden = d.schaeden; // M14 (fehlt = aus)
  if (typeof d.geist === 'string' && d.geist.length < 120) einstellungen.geist = d.geist; // M15 (fehlt = best; ein Freund, den es nicht mehr gibt, zählt wie best)
  if (typeof d.fps === 'boolean') einstellungen.fps = d.fps;
  if (typeof d.schatten === 'boolean') einstellungen.schatten = d.schatten; // M10b.2
  if (d.zeit === 'zufall' || CONFIG.tageszeit.zeiten.includes(d.zeit)) einstellungen.zeit = d.zeit; // M13a (fehlt = heutiger Look)
  if (d.wetter === 'trocken' || d.wetter === 'regen' || d.wetter === 'zufall') einstellungen.wetter = d.wetter; // M13c (fehlt = trocken)
  // (M13a.1: BÄUME = 3D / EINFACH gibt es nicht mehr, ein alter gespeicherter Wert wird einfach nicht gelesen)
  // M10c: AN/AUS; M10c.2: AUS / RUHIG / NORMAL – ein altes AN wird einmalig NORMAL (neuer Standard), AUS bleibt AUS
  if (typeof d.sprungkamera === 'boolean') einstellungen.sprungkamera = d.sprungkamera ? 'normal' : 'aus';
  else if (d.sprungkamera === 'aus' || d.sprungkamera === 'ruhig' || d.sprungkamera === 'normal') einstellungen.sprungkamera = d.sprungkamera;
  // M11d: STANDARD-KAMERA und Gamepad-Knopf für KAMERA WECHSELN (nur freie Knöpfe aus gamepad.kameraKnoepfe)
  if (d.kamera === 'heck' || d.kamera === 'vogel' || d.kamera === 'haube' || d.kamera === 'cockpit') einstellungen.kamera = d.kamera; // (M12a: cockpit)
  if (M.gamepad.kameraKnoepfe.includes(d.kameraKnopf)) einstellungen.kameraKnopf = d.kameraKnopf;
  // M13b: Gamepad-Knopf für LICHT (nie derselbe wie KAMERA: sonst bekommt das Licht den ersten freien) und Lampenbatterie
  if (M.gamepad.kameraKnoepfe.includes(d.lichtKnopf)) einstellungen.lichtKnopf = d.lichtKnopf;
  if (einstellungen.lichtKnopf === einstellungen.kameraKnopf) einstellungen.lichtKnopf = M.gamepad.kameraKnoepfe.find((k) => k !== einstellungen.kameraKnopf);
  if (d.batterie === 'auto' || d.batterie === 'an' || d.batterie === 'aus') einstellungen.batterie = d.batterie;
  if (ganz(d.lenkStufe, M.lenkStufen.length)) einstellungen.lenkStufe = d.lenkStufe;
  if (ganz(d.totzoneStufe, M.totzonen.length)) einstellungen.totzoneStufe = d.totzoneStufe;
  if (Number.isFinite(d.lautstaerke)) einstellungen.lautstaerke = Math.max(0, Math.min(100, Math.round(d.lautstaerke)));
  if (Number.isFinite(d.signale)) einstellungen.signale = Math.max(0, Math.min(100, Math.round(d.signale))); // M7a.1 (fehlt = 100)
  if (Number.isFinite(d.musik)) einstellungen.musik = Math.max(0, Math.min(100, Math.round(d.musik))); // M7b (fehlt = 60)
  if (d.sprache === 'de' || d.sprache === 'en') einstellungen.sprache = d.sprache;
  // M6: Anzeige
  if (typeof d.schadenAnzeige === 'boolean') einstellungen.schadenAnzeige = d.schadenAnzeige; // M14 (fehlt = an)
  if (typeof d.hudAn === 'boolean') einstellungen.hudAn = d.hudAn; // M16a (fehlt = an)
  if (typeof d.minimap === 'boolean') einstellungen.minimap = d.minimap;
  if (typeof d.vergleich === 'boolean') einstellungen.vergleich = d.vergleich;
  if (d.vergleichMit === 'best' || d.vergleichMit === 'letzter') einstellungen.vergleichMit = d.vergleichMit;
  // M8c: gewähltes Auto und Lackierung je Auto (ob es die Id gibt, prüft main.js: unbekannt = Audan Quarto)
  if (typeof d.auto === 'string' && d.auto.length < 40) einstellungen.auto = d.auto;
  if (d.lacke && typeof d.lacke === 'object' && !Array.isArray(d.lacke)) {
    einstellungen.lacke = Object.fromEntries(Object.entries(d.lacke).filter(([k, w]) => typeof w === 'string' && k.length < 40 && w.length < 40));
  }
  if (d.tasten && typeof d.tasten === 'object') {
    const neu = kopieTasten(STANDARD.tasten);
    const gesehen = new Set();
    const fehlen = []; // Aktionen, die es beim Speichern noch nicht gab (z. B. "hud" seit M6)
    let ok = true;
    for (const a of AKTIONEN) {
      const w = d.tasten[a];
      if (!Array.isArray(w)) { fehlen.push(a); continue; }
      for (let k = 0; k < 2; k++) {
        const c = w[k] ?? null;
        if (c !== null && (typeof c !== 'string' || M.reserviert.includes(c))) ok = false;
        if (k === 0 && c === null) ok = false;
        neu[a][k] = c;
      }
    }
    // Neue Aktion, deren Standardtaste schon eine gespeicherte Aktion hat (z. B. H selbst belegt):
    // die gespeicherte Belegung bleibt, die neue Aktion bekommt die erste freie Buchstabentaste
    const belegt = new Set();
    for (const a of AKTIONEN) if (!fehlen.includes(a)) for (const c of neu[a]) if (c) belegt.add(c);
    for (const a of fehlen) {
      neu[a][1] = null;
      if (belegt.has(neu[a][0])) neu[a][0] = FREI.find((c) => !belegt.has(c)) || neu[a][0];
      belegt.add(neu[a][0]);
    }
    // nie doppelt: sonst lieber alles auf Standard
    for (const a of AKTIONEN) for (const c of neu[a]) { if (c === null) continue; if (gesehen.has(c)) ok = false; gesehen.add(c); }
    if (ok) einstellungen.tasten = neu;
  }
}

// Ersatztasten für neue Aktionen (nur wenn die Standardtaste schon vergeben ist)
const FREI = [...'HJKUIOPGFTYZXCVBMLQE'].map((b) => `Key${b}`);

export function ladeEinstellungen() {
  try {
    const roh = window.localStorage.getItem(M.speicherName);
    if (roh) uebernimm(JSON.parse(roh));
  } catch { speicherOk = false; /* kein Speicher oder kaputt: Standardwerte */ }
  return einstellungen;
}

export function speichere() {
  if (!schreibe(M.speicherName, JSON.stringify(einstellungen))) speicherOk = false; // (egal, Spiel läuft weiter)
}

// Einen Wert ändern, speichern und melden
export function setze(name, wert) {
  // M10c.1: eine feste Pixelgrösse wählen schaltet AUTO aus
  const ausAuto = name === 'aufloesung' && einstellungen.aufloesungAuto !== false;
  if (einstellungen[name] === wert && name !== 'tasten' && name !== 'lacke' && !ausAuto) return;
  if (ausAuto) einstellungen.aufloesungAuto = false;
  einstellungen[name] = wert;
  speichere();
  for (const f of beobachter) f(name, wert);
}

// --- Tastenbelegung ---------------------------------------------------------------------------
export const istReserviert = (code) => M.reserviert.includes(code);

// Wo ist diese Taste belegt? Ergebnis { aktion, platz } oder null
export function findeTaste(code) {
  for (const a of AKTIONEN) for (let k = 0; k < 2; k++) if (einstellungen.tasten[a][k] === code) return { aktion: a, platz: k };
  return null;
}

// Taste code auf Aktion a, Platz k (0 = Taste 1, 1 = Taste 2) legen. Nie doppelt:
// Ist die Taste schon vergeben, wird getauscht (die andere Aktion bekommt die alte Taste von hier).
// Ergebnis: { ok, art: 'gesetzt' | 'gleich' | 'getauscht' | 'reserviert' | 'belegt' | 'nichtLeer', mit }
export function belegeTaste(a, k, code) {
  const T = einstellungen.tasten;
  if (code === null) {
    if (k === 0) return { ok: false, art: 'nichtLeer' };
    T[a][1] = null;
    setze('tasten', T);
    return { ok: true, art: 'gesetzt' };
  }
  if (istReserviert(code)) return { ok: false, art: 'reserviert' };
  const alt = T[a][k];
  if (alt === code) return { ok: true, art: 'gleich' };
  const da = findeTaste(code);
  if (da) {
    // tauschen: die andere Stelle bekommt die alte Taste von hier
    if (alt === null && da.platz === 0) {
      // die andere Aktion hätte keine Taste 1 mehr: ihre Taste 2 rückt nach, sonst geht es nicht
      const zweite = T[da.aktion][1];
      if (zweite === null || (da.aktion === a)) return { ok: false, art: 'belegt', mit: da.aktion };
      T[da.aktion][0] = zweite;
      T[da.aktion][1] = null;
    } else {
      T[da.aktion][da.platz] = alt;
    }
    T[a][k] = code;
    setze('tasten', T);
    return { ok: true, art: da.aktion === a ? 'gesetzt' : 'getauscht', mit: da.aktion };
  }
  T[a][k] = code;
  setze('tasten', T);
  return { ok: true, art: 'gesetzt' };
}

export function tastenStandard() {
  einstellungen.tasten = kopieTasten(STANDARD.tasten);
  setze('tasten', einstellungen.tasten);
}
