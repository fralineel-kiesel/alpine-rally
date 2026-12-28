// Drehbücher der Geräusche im Service-Park und auf der Zielrampe (M13f): welcher Klang wann, passend zur Bewegung in js/service.js und js/zielrampe.js.
// Reine Daten und Rechnungen (kein Three.js): das Spiel (main.js) und das Ton-Labor spielen genau dasselbe. Die Klänge selbst macht js/buehnenton.js.
import { CONFIG } from './config.js';
import { AUTO_MODELLE } from './autos.js';

const klemme = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), weich = (x) => { const k = klemme(x); return k * k * (3 - 2 * k); };
// Räderwechsel: Sekunde nach der Einfahrt, in der das alte Rad abgeht (vorn/hinten auf der Kameraseite, erstes und zweites drüben); das neue sitzt 2.2 s später
export const RAD_AB = { hierVorn: 2.9, hierHinten: 3.3, drueben1: 3.9, drueben2: 7.1 }, RAD_DRAN = 2.2;
// Zeiten auf der Rampe: faehrt(p) = Platz p (0 = Sieger) fährt los, oben(p) = steht auf dem Dach
export function rampenZeiten() {
  const K = CONFIG.rally.ehrung, faehrt = (p) => K.start + (2 - p) * K.takt, oben = (p) => faehrt(p) + K.fahrt + K.aufsDach, JUBEL = oben(0) + 0.5;
  return { faehrt, oben, JUBEL, SPRUDEL: JUBEL + K.pokalZeit, zyklus: K.pokalZeit + K.sprudelZeit };
}
const drehzahl = (anteil) => CONFIG.getriebe.leerlauf + klemme(anteil) * (CONFIG.audio.motor.hoechstDrehzahl - CONFIG.getriebe.leerlauf);

// Ein Drehbuch: { dauer, liste: [[Sekunde, Klang, Stärke, links/rechts (-1..1)], ...], schicht(u, s) füllt { murmeln, wasser, sprudel } (0..1),
//                 motor(u, m) füllt { id, an, anteil, gas, pegel }, fanfaren: [Sekunde] }. Alles reine Funktionen der Bühnen-Uhr
export function serviceKlang(auto) {
  const K = CONFIG.rally.service, T0 = K.einfahrt, FERTIG = T0 + K.arbeit, q = (t) => T0 + t * K.arbeit / 12, liste = [], dazu = (t, art, staerke = 1, pan = 0) => liste.push([t, art, staerke, pan]);
  for (const [ab, staerke, pan] of [[RAD_AB.hierVorn, 1, 0.45], [RAD_AB.hierHinten, 0.95, -0.4], [RAD_AB.drueben1, 0.6, 0.2], [RAD_AB.drueben2, 0.6, -0.15]]) {
    dazu(q(ab) - 0.62, 'schrauber', staerke, pan); dazu(q(ab + 1.05), 'rad', staerke, pan); dazu(q(ab + RAD_DRAN), 'schrauber', staerke, pan); // lösen, ablegen, festziehen
  }
  for (let k = 0; k < 40; k++) { const u = (Math.PI / 2 + 2 * Math.PI * k) / 8; if (u > q(1.2) && u < q(2.35)) dazu(u, 'heber', 1, -0.5); } // (Hebel: sin(8 u) in js/service.js)
  dazu(q(1.0), 'haube', 0.6, 0.1); dazu(q(10.1) + 0.5, 'haube', 1, 0.1); dazu(q(9.7), 'ablassen', 1, -0.5);
  let t = q(0.5), i = 0; while (t < q(10.4)) { dazu(t, 'klappern', 0.4 + 0.6 * ((i * 7 % 10) / 10), ((i * 37) % 17) / 8.5 - 1); t += 0.55 + ((i * 53) % 11) * 0.12; i++; }
  liste.sort((a, b) => a[0] - b[0]);
  const REV = FERTIG - 1.35;
  return {
    art: 'service', dauer: FERTIG + 2, liste, fanfaren: [], REV,
    schicht(u, s) { s.murmeln = weich(u / 0.6) * 1; s.wasser = weich((u - q(1.5) - 0.2) / 0.25) * (1 - weich((u - q(10) + 0.2) / 0.25)); s.sprudel = 0; },
    motor(u, m) { // Einfahrt: rollt mit wenig Gas herein, geht aus; kurz vor Schluss heult es einmal auf
      m.id = auto; const r = u - REV;
      if (u < T0 + 0.45) { const k = klemme(u / T0); m.an = true; m.anteil = 0.24 * (1 - k) ** 1.3 + 0.05 * Math.exp(-(((k - 0.3) / 0.1) ** 2)); m.gas = k < 0.35 ? 0.35 : 0; m.pegel = 0.35 + 0.45 * weich(k); return; }
      m.an = r > 0 && r < 1.75; if (m.an) { m.anteil = r < 0.12 ? 0 : r < 0.75 ? 0.66 * (1 - Math.exp(-(r - 0.12) * 8)) : 0.66 * Math.exp(-(r - 0.75) * 3.6); m.gas = r > 0.12 && r < 0.75 ? 1 : 0; m.pegel = 0.9 * (1 - weich((r - 1.35) / 0.4)); }
    },
  };
}
// autos = [Sieger, Zweiter, Dritter] (Ids), sieg = der Spieler hat gewonnen
export function rampeKlang({ autos, sieg }) {
  const K = CONFIG.rally.ehrung, Z = rampenZeiten(), liste = [], dazu = (t, art, staerke = 1, pan = 0) => liste.push([t, art, staerke, pan]), SEITE = [0, -0.5, 0.5], ENDE = Z.JUBEL + 40 * Z.zyklus;
  for (let p = 2; p >= 0; p--) { if (!autos[p]) continue; dazu(Z.faehrt(p) + 1.4, 'klatschen', 0.45, SEITE[p] * 0.6); dazu(Z.faehrt(p) + K.fahrt + 0.45 * K.aufsDach, 'rad', 0.45, SEITE[p]); dazu(Z.oben(p) - 0.25, 'jubel', p ? 0.6 : 0.9, SEITE[p] * 0.6); dazu(Z.oben(p) - 0.1, 'klatschen', p ? 0.6 : 0.9, -SEITE[p] * 0.6); }
  dazu(Z.JUBEL + 0.2, 'jubelLang', sieg ? 1.25 : 1, 0); dazu(Z.JUBEL + 1.6, 'klatschen', 1, -0.4); dazu(Z.JUBEL + 3.2, 'klatschen', 0.8, 0.4);
  for (let n = 0; n < 40; n++) { // Pokal und Sprudeldusche wechseln sich ab (js/zielrampe.js: sw = 1.2 beginnt zu spritzen)
    const t = Z.SPRUDEL + n * Z.zyklus, leiser = n ? 0.65 : 1; for (const [i, pan] of [[0, 0], [1, -0.5], [2, 0.5]]) dazu(t + 1.14 + i * 0.07, 'korken', i ? 0.7 : 1, pan);
    dazu(t + 1.3, 'jubel', 0.8 * leiser, 0.2); dazu(t + 2.6, 'klatschen', 0.6 * leiser, -0.3); dazu(t + K.sprudelZeit + 0.4, 'jubel', 0.7 * leiser, -0.3); dazu(t + K.sprudelZeit + 1.8, 'klatschen', 0.6 * leiser, 0.3);
  }
  // Feuerwerk: dieselbe Rechnung wie in js/zielrampe.js (ph = (u - JUBEL) * 0.42 + r / Anzahl; bei 0.25 platzt die Rakete)
  if (sieg) for (let r = 0; r < K.feuerwerk; r++) for (let n = 0; ; n++) { const knall = Z.JUBEL + (n + 0.25 - r / K.feuerwerk) / 0.42, start = knall - 0.25 / 0.42; if (knall > ENDE) break; if (start < Z.JUBEL) continue; const pan = r % 2 ? 0.7 : -0.7, st = 0.6 + ((n * 7 + r * 3) % 5) * 0.1; if ((n + r) % 2) dazu(start, 'rakete', st, pan); dazu(knall, 'knall', st, pan); }
  liste.sort((a, b) => a[0] - b[0]);
  return {
    art: 'rampe', dauer: Z.SPRUDEL + K.sprudelZeit + 3, liste, fanfaren: sieg ? [Z.JUBEL, Z.SPRUDEL + 1] : [Z.JUBEL], Z,
    schicht(u, s) { const sw = (u - Z.JUBEL) % Z.zyklus - K.pokalZeit; s.murmeln = weich(u / 0.6); s.wasser = 0; s.sprudel = u > Z.SPRUDEL && sw > 1.2 ? (1 - 0.55 * weich((sw - 1.2) / 3)) * (1 - weich((sw - K.sprudelZeit + 0.2) / 0.2)) : 0; },
    motor(u, m) { // der Reihe nach: Dritter, Zweiter, Sieger
      m.an = false;
      for (let p = 2; p >= 0; p--) { const t = u - Z.faehrt(p); if (!autos[p] || t < 0 || t > K.fahrt + 0.14) continue; const k = klemme(t / K.fahrt); m.an = true; m.id = autos[p]; m.anteil = 0.5 * (1 - k) ** 1.2 + 0.24 * Math.exp(-(((k - 0.5) / 0.11) ** 2)); m.gas = k < 0.22 ? 0.8 : k > 0.38 && k < 0.55 ? 0.7 : 0; m.pegel = 0.3 + 0.7 * weich(k * 1.3); }
    },
  };
}

// Regie: ruft zur Bühnen-Uhr die Klänge. ton = js/audio.js, motorKlang(id) schaltet den Motorklang um (null = zurück zum eigenen Auto)
export function baueKlangRegie({ ton, motorKlang }) {
  let jetzt = null, nr = 0, zuletzt = 0, motorId = null; const s = { murmeln: 0, wasser: 0, sprudel: 0 }, m = { id: null, an: false, anteil: 0, gas: 0, pegel: 1 };
  return {
    get laeuft() { return !!jetzt; }, motor: m, schicht: s,
    // jedes Bild: klang = Drehbuch, u = Uhr der Bühne, z = Zahlen für den Ton (wie tonZ in main.js): hier wird der Motor eingetragen
    schritt(klang, u, z) {
      if (klang !== jetzt || u < zuletzt - 0.01) { jetzt = klang; nr = 0; ton.buehneStart(); while (nr < klang.liste.length && klang.liste[nr][0] < u - 0.05) nr++; }
      zuletzt = u; const L = klang.liste;
      while (nr < L.length && L[nr][0] <= u) { const e = L[nr++]; if (u - e[0] < 0.25) ton.buehnenTon(e[1], e[2], e[3]); } // (übersprungen: nichts nachholen)
      klang.schicht(u, s); ton.buehnenSchicht(s);
      klang.motor(u, m); if (m.an && m.id !== motorId) { motorId = m.id; motorKlang(m.id); }
      z.modus = m.an ? 'garage' : 'aus'; z.gang = 0; z.zielGang = 0; z.schaltet = false; z.bremse = 0; z.handbremse = false; z.tempo = 0; z.vVor = 0; z.drift = 0; z.ladedruck = 0; z.turboAn = false; z.turboMal = 0; z.aufprall = 0; z.kontaktArt = -1; z.motorAus = false;
      z.drehzahl = drehzahl(m.an ? m.anteil : 0); z.gas = m.an ? m.gas : 0; z.motorMal = m.an ? m.pegel : 1;
    },
    // Seite verlassen: alles sofort still, wieder der Motorklang des eigenen Autos
    aus(z) { if (!jetzt) return; jetzt = null; z.motorMal = 1; ton.buehneAus(); if (motorId !== null) { motorId = null; motorKlang(null); } },
  };
}
export const profilVon = (id) => (AUTO_MODELLE[id] ? AUTO_MODELLE[id].fahrprofil : id);
