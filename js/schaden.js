// Schäden am Auto (M14): was kaputt ist, wie es kaputtgeht, wie es gespeichert wird. Reine Rechnung, kein Three.js, keine Anzeige.
//  - Sechs Teile, je 0 bis 100 (ganze Zahlen): motor, lenkung, bremsen, federung, reifen, licht. Unter gelb = heil, ab gelb = gelb, ab rot = rot.
//  - Dazu nur fürs Aussehen: Beulen und Kratzer je Seite (vorne, links, rechts, hinten) und abgefallene Teile.
//  - Alles ohne Zufall: derselbe Crash macht genau denselben Schaden.
// main.js ruft hinein: setze() beim Start, schritt() und treffer() im Rennen. Schrauben: CONFIG.schaden.
import { CONFIG } from './config.js';

export const TEILE = ['motor', 'lenkung', 'bremsen', 'federung', 'reifen', 'licht'];
export const SEITEN = ['vorne', 'links', 'rechts', 'hinten'];
// Abgefallene Teile: ein Bit je Teil in z.ab
export const AB = { stossVorne: 1, stossHinten: 2, spiegelLinks: 4, spiegelRechts: 8, spoiler: 16 };
// Seit M15 hat jedes Rad seinen eigenen Zustand (0 vorn links, 1 vorn rechts, 2 hinten links, 3 hinten rechts); reifen = das schlechteste Rad.
// naseL / naseR = wie stark die Nase links und rechts eingedrückt ist (die Beulen springen beim nächsten Treffer nicht auf die andere Seite)
export const RAEDER = ['rad0', 'rad1', 'rad2', 'rad3'];
const KRATZER = SEITEN.map((s) => `k_${s}`), ALT = [...TEILE, ...SEITEN, ...KRATZER], NEU = [...RAEDER, 'naseL', 'naseR'], HUNDERT = [...ALT, ...NEU];
// Dazu: zug = auf diese Seite zieht das Auto (1 = links, -1 = rechts), platt = zuletzt rot getroffenes Rad (dorthin zieht der Platten),
// lampe = Seite des ersten kaputten Scheinwerfers (1 = links, -1 = rechts), riss = Seite, auf der die Frontscheibe gesprungen ist (0 = heil)
const MELDEN = [...TEILE.filter((t) => t !== 'reifen'), ...RAEDER]; // (jedes Rad meldet sich selbst)
const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);

export function heil() { const z = {}; for (const f of HUNDERT) z[f] = 0; z.zug = 1; z.platt = 0; z.lampe = 1; z.riss = 0; z.ab = 0; return z; }
export const kopiere = (von, nach = {}) => Object.assign(nach, von);
// Schaden aus 0.14 (nur ein Wert für alle Reifen): fehlende Felder so füllen, dass er aussieht wie vorher (gelb = beide Räder einer Seite, rot = ein Rad)
export function ergaenze(z) {
  if (!z) return z;
  if (Math.max(...RAEDER.map((f) => z[f] ?? -1)) !== z.reifen) RAEDER.forEach((f, i) => { z[f] = i === z.platt || (z.reifen < CONFIG.schaden.rot && i % 2 === z.platt % 2) ? z.reifen : 0; });
  if (!('naseL' in z) || !('naseR' in z) || (z.vorne > 0 && !z.naseL && !z.naseR)) { z.naseL = z.lampe > 0 ? z.vorne : 0; z.naseR = z.lampe > 0 ? 0 : z.vorne; }
  if (!('riss' in z)) z.riss = 0; springen(z); return z;
}
const springen = (z) => { if (z.vorne < CONFIG.schaden.bild.glasAb) z.riss = 0; else if (!z.riss) z.riss = z.naseL >= z.naseR ? 1 : -1; };
// 0 = heil, 1 = gelb, 2 = rot
export const stufe = (wert) => (wert >= CONFIG.schaden.rot ? 2 : wert >= CONFIG.schaden.gelb ? 1 : 0);
export const istKaputt = (z) => !!z && TEILE.some((t) => stufe(z[t]) > 0); // muss repariert werden (mindestens ein Teil gelb)
export const istUnberuehrt = (z) => !z || (!z.ab && HUNDERT.every((f) => !z[f]));
// Stimmt ein gespeicherter Schaden? (fehlt er, ist das Auto heil: so gelten Rallys aus 0.13f weiter)
export function gueltigerSchaden(z) {
  if (z === null || z === undefined) return true;
  const ganz = (x, von, bis) => Number.isInteger(x) && x >= von && x <= bis;
  if (typeof z !== 'object') return false;
  if (NEU.some((f) => f in z) && !(NEU.every((f) => ganz(z[f], 0, 100)) && ganz(z.riss, -1, 1) && z.reifen === Math.max(...RAEDER.map((f) => z[f])))) return false; // (fehlen alle: Stand aus 0.14)
  return ALT.every((f) => ganz(z[f], 0, 100)) && Math.abs(z.zug) === 1 && Math.abs(z.lampe) === 1 && ganz(z.platt, 0, 3) && ganz(z.ab, 0, 31);
}
// --- Reparatur im Service-Park --------------------------------------------------------------------
const RE = () => CONFIG.rally.reparatur;
export const kaputteTeile = (z) => (z ? TEILE.filter((t) => stufe(z[t]) > 0) : []);
export const minuten = (z, teil) => Math.max(1, Math.ceil(RE().aufwand[teil] * z[teil] / 100));
export const summeMinuten = (z, liste) => liste.reduce((a, t) => a + minuten(z, t), 0);
// Zustand nach der Arbeit: die gewählten Teile sind ganz, Kleinigkeiten (noch grün) auch. Beulen verschwinden mit den Teilen dieser Seite
export function repariere(z, liste) {
  if (!z) return null; ergaenze(z); const n = kopiere(z), B = CONFIG.schaden.beule, bleibt = (t) => stufe(z[t]) > 0 && !liste.includes(t); for (const t of TEILE) if (!bleibt(t)) n[t] = 0;
  const rest = (teile) => { let da = 0, noch = 0; for (const [t, w] of teile) if (stufe(z[t])) { da += w; if (bleibt(t)) noch += w; } return da ? noch / da : 0; }, setze = (s, k) => { n[s] = Math.round(z[s] * k); n[`k_${s}`] = Math.round(z[`k_${s}`] * k); }, nase = rest([['motor', 0.6], ['licht', 0.4]]);
  setze('vorne', nase); n.naseL = Math.round(z.naseL * nase); n.naseR = Math.round(z.naseR * nase); springen(n); if (!n.reifen) for (const f of RAEDER) n[f] = 0; const s = rest([['lenkung', 0.7], ['reifen', 0.3]]); setze('links', s); setze('rechts', s); setze('hinten', rest([['bremsen', 1]]));
  n.ab = 0; abfallen(n, B); n.ab &= z.ab; return istUnberuehrt(n) ? null : n;
}
// Fertiger Schaden aus Prozenten (Probeschalter, ETAPPE ÜBERSPRINGEN): Beulen und abgefallene Teile passend dazu
export function ausProzent(p) {
  const z = heil(), B = CONFIG.schaden.beule; for (const t of TEILE) z[t] = klemme(Math.round(p[t] || 0), 0, 100);
  z.vorne = Math.round(Math.max(z.motor, z.licht) * 0.9); z.links = Math.round(Math.max(z.lenkung, z.reifen) * 0.9); z.hinten = Math.round(z.bremsen * 0.9); z.rechts = Math.round(z.federung * 0.35);
  for (const s of SEITEN) z[`k_${s}`] = Math.min(100, z[s] + (z[s] ? 10 : 0));
  for (const f of NEU) delete z[f]; ergaenze(z); abfallen(z, B); return z;
}
function abfallen(z, B) {
  if (z.vorne >= B.stossstange) z.ab |= AB.stossVorne;
  if (z.hinten >= B.stossstange) z.ab |= AB.stossHinten;
  if (z.links >= B.spiegel) z.ab |= AB.spiegelLinks;
  if (z.rechts >= B.spiegel) z.ab |= AB.spiegelRechts;
  if (z.hinten >= B.spoiler) z.ab |= AB.spoiler;
}
// Probeschalter ?schaden=motor:80,reifen:100 (nur zum Ausprobieren, speichert nichts); unbekannte Namen zählen nicht
export function leseProbe(suche) {
  const text = new URLSearchParams(suche).get('schaden'); if (text === null) return null;
  const p = {}; for (const stueck of text.split(',')) { const [n, w] = stueck.split(':'), name = n.trim().toLowerCase() === 'scheinwerfer' ? 'licht' : n.trim().toLowerCase(); if (TEILE.includes(name) && Number.isFinite(Number(w))) p[name] = Number(w); else if (name === 'alles') for (const t of TEILE) p[t] = Number(w) || 0; }
  return ausProzent(p);
}

// Der Schaden der laufenden Fahrt
export function baueSchaden() {
  const z = heil(), ruhe = { aufprall: 0, landung: 0, kratzer: 0 };
  // Fahrwirkung (nur mit Schaden gerechnet): halt = Haftung, bremsen = Bremskraft, zugLenk / zugPlatt = Ziehen, bremst = Rollwiderstand dazu (m/s²)
  const W = { motor: 0, zugLenk: 0, zugPlatt: 0, bremsen: 1, halt: 1, haltLose: 1, bremst: 0, platt: false, weich: 0, landung: 0, landungKraft: 0, plan: 1 };
  const rampe = (x, [a, b]) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function wirkungNeu() {
    const F = CONFIG.schaden.wirkung, r = z.reifen, P = F.platt; W.platt = r >= CONFIG.schaden.rot;
    W.motor = F.motor * z.motor / 100; W.zugLenk = -z.zug * F.zug * z.lenkung / 100; W.zugPlatt = W.platt ? (z.platt % 2 ? 1 : -1) * P.zug : 0; W.bremsen = 1 - F.bremsen * z.bremsen / 100;
    W.halt = 1 - (W.platt ? P.halt : F.reifenGelb * r / CONFIG.schaden.rot); W.haltLose = 1 - F.federHalt * z.federung / 100; W.weich = z.federung / 100;
    W.bremst = Math.max(F.spur * z.lenkung / 100, W.platt ? P.bremst : 0); W.plan = W.halt * W.haltLose; // (plan: für den Testfahrer, der nach dem Halt fährt wie ein Mensch)
  }
  const S = {
    W,
    // Anteil des Antriebs bei diesem Tempo (m/s) und dieser Steigung (+ = bergauf)
    antrieb(v, steigung) { const F = CONFIG.schaden.wirkung; return (1 - W.motor * klemme(1 - steigung * F.motorBergauf[0], F.motorBergauf[1], 1) * (0.5 + 0.5 * rampe(v, F.motorLangsam))) * (W.platt ? 1 - rampe(v * 3.6, F.platt.tempo) : 1); },
    // Ziehen am Lenkrad (Anteil vom vollen Einschlag, + = rechts), nur vorwärts, nie im Stand
    ziehen(vVor) { return vVor > 0 ? (W.zugLenk + W.zugPlatt) * rampe(vVor, CONFIG.schaden.wirkung.zugAb) : 0; },
    // So viel Rollwiderstand kommt dazu (m/s²): steigung wie im Fahrmodell (+ = bergauf)
    bremst(vVor, steigung) { return vVor > 0 ? W.bremst * Math.min(1, vVor / 12) * klemme(1 - steigung * CONFIG.schaden.wirkung.bergauf, 0, 1) : 0; },
    // Halt gerade jetzt (nach einer Landung mit kaputter Federung kurz weniger); lose = nicht auf Asphalt
    haltJetzt(lose) { return W.halt * (lose ? W.haltLose : 1) * (W.landung > 0 ? 1 - CONFIG.schaden.wirkung.landungHalt * W.landungKraft * Math.min(1, 1.6 * W.landung / CONFIG.schaden.wirkung.landungZeit) : 1); },
    // Gelandet (haerte 0..1): Ergebnis = so viel Tempo bleibt (1 = alles)
    gelandet(haerte) { if (!W.weich) return 1; const F = CONFIG.schaden.wirkung, k = W.weich * klemme(haerte * 1.8, 0, 1); W.landung = F.landungZeit; W.landungKraft = k; return 1 - F.landungVerlust * k; },
    an: false,          // zählt in dieser Fahrt überhaupt Schaden?
    z,                  // was gerade kaputt ist (immer dasselbe Objekt)
    kaputt: false,      // irgendein Teil über 0 (Fahrwirkung), beruehrt = auch nur ein Kratzer
    beruehrt: false,
    nr: 0,              // Zähler: ändert sich bei jeder Änderung (Bild, Anzeige)
    treffer: 0,         // Zähler: Treffer mit Schaden seit dem Start
    letzter: { art: '', kraft: 0, vorne: 0, links: 0, rechts: 0, hinten: 0, neuAb: 0, schlimmer: null, stufe: 0 }, // der letzte Treffer (Ton, Meldung, Teile)
    // Zustand vom Start setzen (null = heil)
    setze(von, an) {
      kopiere(heil(), z); if (von) kopiere(ergaenze(kopiere(von)), z);
      S.an = an; S.treffer = 0; ruhe.aufprall = 0; ruhe.landung = 0; ruhe.kratzer = 0; W.landung = 0; geaendert();
    },
    // Kopie zum Speichern (null = ganz heil)
    stand() { return istUnberuehrt(z) ? null : kopiere(z); },
    ruhig(dt) { if (W.landung > 0) W.landung -= dt; },
    schritt(dt) { if (ruhe.aufprall > 0) ruhe.aufprall -= dt; if (ruhe.landung > 0) ruhe.landung -= dt; if (ruhe.kratzer > 0) ruhe.kratzer -= dt; },
    get bereit() { return ruhe.aufprall <= 0; },
    // Aufprall: tempo = Tempo Richtung Hindernis (km/h), vor / links = Richtung zum Hindernis im Auto (vorn +, links +, Länge 1), seite = wo am
    // Auto (links +, rechts -), laengs = vorn + / hinten -. Das Hindernis hinten links heisst vor < 0, links > 0
    aufprall(tempo, vor, links, seite = links, laengs = vor) {
      if (!S.an || ruhe.aufprall > 0) return false;
      const C = CONFIG.schaden, voll = vor < -0.7 ? C.vollHinten : C.vollTempo, p = klemme((tempo - C.abTempo) / (voll - C.abTempo), 0, 1), k = C.mindest + (1 - C.mindest) * p;
      const v2 = vor * vor, l2 = links * links, summe = v2 + l2 || 1, av = v2 / summe, al = l2 / summe, s = (Math.abs(links) > 0.15 ? links : seite) >= 0 ? 1 : -1;
      ruhe.aufprall = C.sperre; beginne('aufprall', k);
      if (vor >= 0) gib(C.treffer.vorne, k * av); else gib(C.treffer.hinten, k * av);
      // (die Seite merken, bevor der Schaden dazukommt: bei einem härteren Treffer zieht es neu auf diese Seite)
      const seitlich = k * al; if (seitlich * C.treffer.seite.lenkung >= z.lenkung * 0.5 || z.lenkung === 0) z.zug = s;
      if (z.licht < C.gelb || S.letzter.lichtVorher < C.gelb) z.lampe = seite >= 0 ? 1 : -1;
      gib(C.treffer.seite, seitlich, s, (laengs >= 0 ? 0 : 2) + (s > 0 ? 0 : 1), seitlich >= C.radHart);
      beule(vor >= 0 ? 'vorne' : 'hinten', k * av, seite >= 0 ? 'naseL' : 'naseR'); beule(s > 0 ? 'links' : 'rechts', k * al);
      fertig(); return true;
    },
    // Harte Landung: kraft 0..1
    landung(kraft) { if (!S.an || ruhe.landung > 0 || !(kraft > 0)) return false; const C = CONFIG.schaden; ruhe.landung = C.sperre; const k = C.mindest + (1 - C.mindest) * klemme(kraft, 0, 1); beginne('landung', k); gib(C.treffer.landung, k); fertig(); return true; },
    wasser() { if (!S.an) return false; beginne('wasser', 1); gib(CONFIG.schaden.treffer.wasser, 1); fertig(); return true; },
    absturz() { if (!S.an) return false; const B = CONFIG.schaden.beule; beginne('absturz', 1); gib(CONFIG.schaden.treffer.absturz, 1); for (const s of SEITEN) beule(s, B.absturz); fertig(); return true; },
    // Leichtes Streifen: nur Kratzer, keine Wirkung. vor / links wie beim Aufprall
    streifen(vor, links) {
      if (!S.an || ruhe.kratzer > 0 || ruhe.aufprall > 0) return false;
      const C = CONFIG.schaden, n = `k_${Math.abs(vor) > Math.abs(links) ? (vor > 0 ? 'vorne' : 'hinten') : links > 0 ? 'links' : 'rechts'}`;
      ruhe.kratzer = C.sperre; if (z[n] >= C.beule.streifenMax) return false; z[n] = Math.min(C.beule.streifenMax, z[n] + C.beule.streifen); geaendert(); return true;
    },
  };
  const vorher = heil();
  function beginne(art, k) { kopiere(z, vorher); const L = S.letzter; L.art = art; L.kraft = k; L.neuAb = 0; L.schlimmer = null; L.stufe = 0; L.lichtVorher = z.licht; for (const s of SEITEN) L[s] = 0; }
  // Punkte dazuzählen: je Treffer höchstens CONFIG.schaden.maxJeTreffer je Teil
  function gib(tabelle, k, seite = 0, rad = -1, hart = false) { for (const t of TEILE) { const p = tabelle[t]; if (!p) continue; if (t === 'reifen') raederTreffen(p * k, seite, rad, hart); else z[t] = Math.min(100, vorher[t] + CONFIG.schaden.maxJeTreffer, Math.round(z[t] + p * k)); } }
  // Räder: ein Treffer nimmt die Räder seiner Seite mit (seite 1 = links, -1 = rechts, 0 = alle vier), rot wird davon nur das getroffene (rad; ohne Angabe
  // das schlechteste). Ein harter Treffer zählt dort zum schlechtesten Rad dazu, wie in 0.14. Kein Rad wird je besser
  function raederTreffen(p, seite, rad, hart) {
    const C = CONFIG.schaden, schlechtestes = z.reifen; if (rad < 0) { rad = z.platt; for (let i = 0; i < 4; i++) if (z[RAEDER[i]] > z[RAEDER[rad]]) rad = i; }
    for (let i = 0; i < 4; i++) {
      if (seite && (i % 2 === 0) !== (seite > 0)) continue; const f = RAEDER[i], w = Math.min(100, Math.round((i === rad && hart ? schlechtestes : z[f]) + p));
      z[f] = Math.max(z[f], i === rad ? w : Math.min(w, C.rot - 1)); if (z[f] > z.reifen) z.reifen = z[f];
    }
    if (z[RAEDER[rad]] >= C.rot && z[RAEDER[rad]] > vorher[RAEDER[rad]]) z.platt = rad;
  }
  function beule(seite, k, nase = z.naseL === z.naseR ? (z.lampe > 0 ? 'naseL' : 'naseR') : z.naseL > z.naseR ? 'naseL' : 'naseR') { const B = CONFIG.schaden.beule; if (k < 0.04) return; S.letzter[seite] = k; z[seite] = Math.min(100, Math.round(z[seite] + B.je * k)); if (seite === 'vorne') { z[nase] = Math.min(100, Math.round(z[nase] + B.je * k)); springen(z); } const n = `k_${seite}`; z[n] = Math.min(100, Math.round(z[n] + B.kratzer * Math.sqrt(k))); }
  function fertig() {
    const L = S.letzter; if (L.art !== 'wasser' && L.art !== 'landung') abfallen(z, CONFIG.schaden.beule); L.neuAb = z.ab & ~vorher.ab; S.treffer++;
    // das Teil, das am schlimmsten in eine neue Stufe gerutscht ist (für die Meldung)
    let best = 0; for (const f of MELDEN) { const n = stufe(z[f]); if (n > stufe(vorher[f])) { const w = n * 1000 + z[f] - vorher[f]; if (w > best) { best = w; L.schlimmer = f.startsWith('rad') ? 'reifen' : f; L.stufe = n; } } }
    geaendert();
  }
  function geaendert() { S.nr++; S.kaputt = false; for (const t of TEILE) if (z[t] > 0) S.kaputt = true; S.beruehrt = !istUnberuehrt(z); wirkungNeu(); }
  return S;
}
