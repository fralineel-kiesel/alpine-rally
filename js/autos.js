// Die Autos (seit M8a, seit M15b eine Datei je Auto unter js/autos/). js/car.js baut daraus das 3D-Modell (baueAuto), ohne eigenes Wissen über ein
// bestimmtes Auto. Ein weiteres Auto = eine weitere Datei und ein Eintrag hier (die Garage zeigt alle in dieser Reihenfolge), dazu
// Texte in js/texte.js (auto.<id>.name, auto.<id>.daten1/2), Lackierungen und ein Fahrprofil in js/config.js.
//
// Koordinaten in Metern, Auto schaut nach +z (vorne), +x = links (Fahrerseite), y = Höhe über dem Boden.
// Farben stehen als Namen: zuerst die Farben der Lackierung (config.js, autoOptik.lackierungen), sonst die festen
// Farben (autoOptik.farben), oder direkt als '#rrggbb'. Alle Texte nur mit Zeichen der Pixelschrift (js/pixel.js).
//
// teile: Formen der Karosserie (alles wird zu wenigen Geometrien zusammengefasst). Die feinen Formen (haut, kabine, brett, huelle, radbogen,
//   rundlampe) macht js/autoform.js, dazu die einfachen:
//   quader   Kiste von min [x, y, z] bis max [x, y, z] (spiegeln: auch auf der anderen Seite)
//   prisma   Umriss in der Seitenansicht [[z, y], ...], quer von x[0] bis x[1] gezogen
//   trapez   Kiste mit schrägen Seiten: unten/oben je [y, halbe Breite, z vorne, z hinten]
//   zylinder Achse 'x' oder 'z', mitte [x, y, z], radius, laenge, segmente
//   los (M14): 'vorne', 'hinten', 'spiegel', 'spoiler' = dieses Teil kann bei einem Crash abfallen (js/schadenbild.js)
//   slot: 'lack' = Lackierung (Textur je Blickrichtung), 'fluegel' = eigene Fläche oben, sonst eine feste Farbe
//   licht: 'vorne' (Scheinwerfer), 'hinten' (Rücklicht/Bremslicht), 'rueck' (Rückfahrlicht) = eigene, unbeleuchtete Teile
// muster: je Lackierung die Streifen, Keile und Schriften; bemalung: was bei jeder Lackierung gleich ist (Scheiben, Fugen, Grill), darüber gemalt.
//   Ansichten: seite (z, y, auf beiden Seiten), oben (x, z), vorne (x, y), hinten (x, y), fluegel (x, z) und eigene (textur.zusatz).
//   lesbarVon: von wo man einen Text auf "oben"/"fluegel" lesen kann (vorne/hinten). gross = Punkte je Schriftpunkt, deckt = durchscheinend.
//   abBreite: erst ab dieser Bildbreite (480 = 480x270) malen.
//   Flächen, die nach vorne/hinten schauen, aber mitten im Auto liegen (Radlauf-Wände), sind dunkel (innenFlaechen) statt bemalt.
// raeder.felge: Form und Farbe der Felge, fest je Auto (js/autorad.js). raeder.zHinten: Hinterachse, fehlt = gleich weit wie vorne.
import { rt4 } from './autos/rt4.js';
import { delto } from './autos/delto.js';
import { escorta } from './autos/escorta.js';
import { l073 } from './autos/l073.js';
import { imprexa } from './autos/imprexa.js';

export const AUTO_MODELLE = { rt4, delto, escorta, l073, imprexa };

// WERTE_VORSCHRIFT (M8c): so entstehen die Werte-Balken der Garage (werte, 1 bis 10) aus den Messungen von
// tools/auto-messung.mjs (Physik ohne Browser, jedes Auto gegen das Profil prototyp; tools/m8c-test.mjs rechnet nach):
//   beschleunigung = 5.5 + 40 x (Mittel aus prototyp/Auto der Zeiten 0-100 km/h Asphalt und Schotter - 1)
//   tempo          = 5.5 + 40 x (Höchsttempo Auto / prototyp - 1)
//   grip           = 5.5 + 40 x (Mittel aus Auto/prototyp der Grenztempi Kreis R 25 m Asphalt, Schotter, Wiesenweg - 1)
//   drift          = 2 + Zusatz-Schwimmwinkel beim Bremsen in der Kurve (90 km/h, R 80 m, Grad)
//                      + 10 x (Handbremsen-Drift Asphalt nach 0.5 s Auto/prototyp - 1)
//   gerundet, höchstens 10, mindestens 1. Der Prototyp hätte 6 / 6 / 6 / 2. Nach einer Änderung am Fahrprofil neu messen
//   (node tools/auto-messung.mjs) und die Zahlen hier nachtragen (der Test meldet, wenn sie nicht mehr passen).
export function werteAusMessung(P, X) {
  const runde = (w) => Math.max(1, Math.min(10, Math.round(w)));
  const b = (P.beschl100_asphalt / X.beschl100_asphalt + P.beschl100_schotter / X.beschl100_schotter) / 2;
  const g = ['asphalt', 'schotter', 'wiesenweg'].reduce((s, a) => s + X[`kreis25_${a}`] / P[`kreis25_${a}`], 0) / 3;
  return {
    beschleunigung: runde(5.5 + 40 * (b - 1)),
    tempo: runde(5.5 + 40 * (X.hoechst_asphalt / P.hoechst_asphalt - 1)),
    grip: runde(5.5 + 40 * (g - 1)),
    drift: runde(2 + X.heck90_r80.zusatz + 10 * (X.hb_asphalt.nach05 / P.hb_asphalt.nach05 - 1)),
  };
}

// Das Modell zu einer Id (unbekannt: das erste)
export function autoModell(id) {
  return AUTO_MODELLE[id] || Object.values(AUTO_MODELLE)[0];
}

// M8c: Auswahl (Menü, ?auto=..., Bestzeiten). "prototyp" = Aussehen des Audan Quarto mit dem Referenz-Fahrprofil.
export const STANDARD_AUTO = 'rt4';
export const PROTOTYP = 'prototyp';
export const gibtAuto = (id) => id === PROTOTYP || Object.prototype.hasOwnProperty.call(AUTO_MODELLE, id);
// Welches Modell und welches Fahrprofil gehören zu einer Auswahl? (unbekannt: Standard)
export function autoZuordnung(id) {
  const a = gibtAuto(id) ? id : STANDARD_AUTO;
  if (a === PROTOTYP) return { auto: a, modell: STANDARD_AUTO, profil: PROTOTYP };
  return { auto: a, modell: a, profil: AUTO_MODELLE[a].fahrprofil };
}
// Kurzname für die Bestzeiten-Liste: alte Einträge ohne Id = Audan Quarto (das einzige Auto bis M8b)
export function kurzName(id) {
  if (id === PROTOTYP) return 'PROTO';
  if (id == null) return AUTO_MODELLE[STANDARD_AUTO].kurz;
  return AUTO_MODELLE[id] ? AUTO_MODELLE[id].kurz : '';
}

// Alle Texte eines Modells (für die Prüfung: nur Zeichen der Pixelschrift)
export function texteDesModells(m) {
  return [m.nummer, m.kennzeichen, ...[...m.bemalung, ...Object.values(m.muster || {}).flat()].filter((b) => b.art === 'text').map((b) => b.text)];
}
