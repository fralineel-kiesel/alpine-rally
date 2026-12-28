// Modelldaten der Autos (seit M8a). js/car.js baut daraus das 3D-Modell (baueAuto), ohne eigenes Wissen über ein
// bestimmtes Auto. Ein weiteres Auto = ein weiterer Eintrag hier (die Garage zeigt alle in dieser Reihenfolge), dazu
// Texte in js/texte.js (auto.<id>.name, auto.<id>.daten1/2), Lackierungen und ein Fahrprofil in js/config.js.
// M8c: Masse je Auto (Felswand, Kollision, Staub hängen am gewählten Modell), Kurzname für die Bestzeiten.
//
// Koordinaten in Metern, Auto schaut nach +z (vorne), +x = links (Fahrerseite), y = Höhe über dem Boden.
// Farben stehen als Namen: zuerst die Farben der Lackierung (config.js, autoOptik.lackierungen), sonst die festen
// Farben (autoOptik.farben). Alle Texte nur mit Zeichen der Pixelschrift (js/pixel.js).
//
// teile: Formen, aus denen die Karosserie zusammengesetzt wird (alles wird zu wenigen Geometrien zusammengefasst):
//   prisma   Umriss in der Seitenansicht [[z, y], ...], quer von x[0] bis x[1] gezogen (spiegeln: auch auf der anderen Seite)
//   quader   Kiste von min [x, y, z] bis max [x, y, z]
//   trapez   Kiste mit schrägen Seiten: unten/oben je [y, halbe Breite, z vorne, z hinten] (Kabine, Flügel, Hutze)
//            los (M14): 'vorne', 'hinten', 'spiegel', 'spoiler' = dieses Teil kann bei einem Crash abfallen (js/schadenbild.js)
//            scheiben: ['vorne', 'hinten'] (M8d) = Front-/Heckfläche nimmt die Farbe immer aus der Ansicht vorne/hinten
//            (für flache Scheiben, deren Normale eher nach oben zeigt; ohne die Option zählt die Richtung der Normale)
//   zylinder Achse 'x' oder 'z', mitte [x, y, z], radius, laenge, segmente
//   slot: 'lack' = Lackierung (Textur je Blickrichtung), 'fluegel' = eigene Fläche oben, sonst eine feste Farbe
//   licht: 'vorne' (Scheinwerfer), 'hinten' (Rücklicht/Bremslicht), 'rueck' (Rückfahrlicht) = eigene, unbeleuchtete Teile
// bemalung: wird in die Lack-Textur gemalt. Ansichten: seite (z, y, auf beiden Seiten), oben (x, z), vorne (x, y),
//   hinten (x, y), fluegel (x, z). lesbarVon: von wo man einen Text auf "oben"/"fluegel" lesen kann (vorne/hinten).
//   abBreite: erst ab dieser Bildbreite (480 = 480x270) malen – kleine Schrift wird bei 320x180 nur Pixelrauschen.
//   Flächen, die nach vorne/hinten schauen, aber mitten im Auto liegen (Radlauf-Wände, Enden der Kotflügel und
//   Schweller), sind dunkel (radhaus) statt bemalt.

import { rt4 } from './autos/rt4.js';
import { l073 } from './autos/l073.js';
import { escorta } from './autos/escorta.js';
import { delto } from './autos/delto.js';

const bogen = (zMitte, yMitte, r, n) => {
  // Radlauf-Bogen von vorne (z gross) über oben nach hinten, n Stücke
  const p = [];
  for (let k = 0; k <= n; k++) {
    const w = (Math.PI * k) / n;
    p.push([zMitte + r * Math.cos(w), yMitte + r * Math.sin(w)]);
  }
  return p;
};
// Kotflügel-Verbreiterung: Kiste von zVon bis zBis (oben schräg: yObenVorne, yObenHinten) mit Radlauf-Ausschnitt
const kotfluegel = (zRad, r, zVon, zBis, yUnten, yObenVorne, yObenHinten) => [
  [zVon, yUnten], [zRad + r, yUnten], ...bogen(zRad, 0.33, r, 6), [zRad - r, yUnten], [zBis, yUnten], [zBis, yObenHinten], [zVon, yObenVorne],
];

// Lanza 073 (M8f): Oberkante des Motordeckels (Mitte) und der Hinterkotflügel (Kamm) in der Seitenansicht, [z, y] von
// hinten nach vorne. Der Deckel fällt durchgehend nach hinten ab, der Kamm steht über dem Rad etwas höher als der Deckel.
const L073_DECKEL = [[-1.75, 0.86], [-1.45, 0.91], [-1.15, 0.957], [-0.9, 0.998], [-0.7, 1.03]];
const L073_KAMM = [[-1.9, 0.865], [-1.72, 0.925], [-1.5, 0.96], [-1.25, 0.985], [-1.02, 0.995], [-0.82, 0.965], [-0.6, 0.9]];

export const AUTO_MODELLE = {
  rt4,
  delto,
  escorta,
  l073,
  // Subora Imprexa (Id imprexa, M8e): kompakte Allrad-Limousine mit Boxermotor und Turbo (Impreza-Typ, eigenes
  // Design, kein Nachbau). Stufenheck mit vier Türen, Haubenhutze (Ladeluftkühler), grosser Heckflügel auf dem
  // Kofferraum, breite Kotflügel, zwei Scheinwerfer und Zusatzleuchten in der Schürze, tiefer Lufteinlass, ein Auspuff.
  imprexa: {
    id: 'imprexa',
    name: 'SUBORA IMPREXA',
    fahrprofil: 'imprexa',
    nummer: '6',
    kennzeichen: 'SI 6',
    kurz: 'IMPREXA',
    lackierungen: ['imprexaWerk', 'imprexaPolar', 'imprexaDunkel', 'imprexaRot'], // M8f: Werk = Blau-Gelb, dazu ROT (der alte Werk-Lack)
    masse: { laenge: 4.35, breite: 1.77, radstand: 2.52, spur: 1.5, radRadius: 0.325 },
    kollision: { laenge: 4.27, breite: 1.71 },
    staub: { hinten: 1.32, seite: 0.72 },
    schwerpunktHoehe: 0.46,
    batterie: { y: 0.670, z: [2.18, 2.28], x: [0.145, 0.405], radius: 0.122 }, // M13b: Lampenbatterie: Höhe, von/bis vorne, Mitten der Lampen (auf beiden Seiten), Radius
    auspuff: [{ x: -0.5, y: 0.25, z: -2.25 }], // M8e: Enden der Auspuffrohre (dort kommt beim Poppen die Flamme heraus)
    raeder: {
      x: 0.75, z: 1.26,
      radius: 0.325, breite: 0.23, felgeRadius: 0.2, felgeTiefe: 0.03, segmente: 14, speichen: 5,
      radlaufLuft: 0.08,
    },
    textur: { breite: 512, hoehe: 128, seite: 32, oben: 32, vorne: 48, hinten: 48, fluegel: 32, hoeheBis: 1.44, fluegelZ: [-1.76, -2.2] },
    schatten: { breite: 1.9, laenge: 4.35 },
    innenFlaechen: { zBis: 2.05, yBis: 0.86, farbe: 'radhaus' },
    werte: { beschleunigung: 8, tempo: 5, grip: 8, drift: 6 },

    teile: [
      // --- Unterbau: lange Haube, Stufenheck mit Kofferraum ---
      {
        art: 'prisma', slot: 'lack', x: [-0.84, 0.84],
        profil: [
          [2.175, 0.22], [1.69, 0.22], ...bogen(1.26, 0.33, 0.43, 6), [0.83, 0.22],
          [-0.83, 0.22], ...bogen(-1.26, 0.33, 0.43, 6), [-1.69, 0.22],
          [-2.175, 0.22], [-2.175, 0.86], [-2.12, 0.92], [-1.24, 0.92], [0.98, 0.9], [2.1, 0.78], [2.175, 0.7],
        ],
      },
      { art: 'quader', slot: 'radhaus', min: [-0.45, 0.22, 0.83], max: [0.45, 0.72, 1.69] },
      { art: 'quader', slot: 'radhaus', min: [-0.45, 0.22, -1.69], max: [0.45, 0.72, -0.83] },
      // breite Kotflügel vorne und hinten
      { art: 'prisma', slot: 'lack', x: [0.84, 0.885], spiegeln: true, profil: kotfluegel(1.26, 0.43, 2.0, 0.66, 0.24, 0.76, 0.86) },
      { art: 'prisma', slot: 'lack', x: [0.84, 0.885], spiegeln: true, profil: kotfluegel(-1.26, 0.43, -0.66, -2.05, 0.24, 0.86, 0.86) },
      // Seitenschweller
      { art: 'quader', slot: 'lack', spiegeln: true, min: [0.84, 0.22, -0.66], max: [0.87, 0.34, 0.66] },
      // Kabine (Limousine): schräge Frontscheibe, Dach, schräge Heckscheibe zum Kofferraum
      // (scheiben: Front- und Heckscheibe holen ihre Farbe aus der Ansicht vorne bzw. hinten)
      { art: 'trapez', slot: 'lack', unten: [0.9, 0.8, 0.98, -1.26], oben: [1.42, 0.66, 0.24, -0.74], ohne: ['unten'], scheiben: ['vorne', 'hinten'] },
      // Haubenhutze (Ladeluftkühler; Öffnung vorne wird schwarz gemalt)
      { art: 'trapez', slot: 'lack', unten: [0.84, 0.24, 1.62, 1.12], oben: [0.93, 0.2, 1.56, 1.12], ohne: ['unten'] },
      // grosser Heckflügel auf zwei Stützen
      { art: 'trapez', los: 'spoiler', slot: 'fluegel', unten: [1.1, 0.82, -1.8, -2.17], oben: [1.15, 0.82, -1.78, -2.17] },
      { art: 'quader', los: 'spoiler', slot: 'akzent', spiegeln: true, min: [0.82, 0.96, -2.19], max: [0.85, 1.2, -1.76] },
      { art: 'quader', los: 'spoiler', slot: 'schwarz', spiegeln: true, min: [0.5, 0.92, -2.06], max: [0.55, 1.1, -1.92] },
      // Frontschürze (tief, mit Splitter) und Heckschürze
      { art: 'quader', los: 'vorne', slot: 'lack', min: [-0.88, 0.18, 2.13], max: [0.88, 0.46, 2.21] },
      { art: 'quader', los: 'vorne', slot: 'schwarz', min: [-0.86, 0.15, 2.12], max: [0.86, 0.18, 2.24] },
      { art: 'quader', los: 'hinten', slot: 'lack', min: [-0.88, 0.18, -2.21], max: [0.88, 0.46, -2.15] },
      // Aussenspiegel
      { art: 'quader', los: 'spiegel', slot: 'akzent', spiegeln: true, min: [0.79, 0.95, 0.66], max: [0.88, 1.03, 0.74] },
      { art: 'quader', los: 'spiegel', slot: 'schwarz', spiegeln: true, min: [0.72, 0.97, 0.68], max: [0.79, 1.0, 0.72] },
      // Schlammlappen
      { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.6, 0.07, 0.81], max: [0.87, 0.42, 0.83] },
      { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.6, 0.07, -1.71], max: [0.87, 0.42, -1.69] },
      // ein Auspuff hinten rechts (Beifahrerseite = -x)
      { art: 'zylinder', slot: 'chrom', achse: 'z', mitte: [-0.5, 0.25, -2.2], radius: 0.05, laenge: 0.1, segmente: 6 },
      // Gehäuse der Zusatzleuchten in der Schürze
      ...[0.58, -0.58].map((x) => ({ art: 'zylinder', los: 'vorne', slot: 'schwarz', achse: 'z', mitte: [x, 0.33, 2.21], radius: 0.085, laenge: 0.03, segmente: 8 })),

      // --- Lichter ---
      { art: 'quader', licht: 'vorne', farbe: 'scheinwerfer', spiegeln: true, min: [0.44, 0.6, 2.176], max: [0.78, 0.69, 2.182] },
      ...[0.58, -0.58].map((x) => ({ art: 'zylinder', los: 'vorne', licht: 'vorne', farbe: 'zusatzscheinwerfer', achse: 'z', mitte: [x, 0.33, 2.227], radius: 0.066, laenge: 0.004, segmente: 8 })),
      { art: 'quader', licht: 'hinten', spiegeln: true, min: [0.42, 0.72, -2.183], max: [0.84, 0.84, -2.176] },
      { art: 'quader', licht: 'rueck', min: [0.26, 0.74, -2.18], max: [0.38, 0.82, -2.176] },
    ],

    bemalung: [
      // --- Seite ---
      { art: 'rechteck', ansicht: 'seite', von: [-2.3, 0], bis: [2.3, 0.36], farbe: 'unten' },
      { art: 'rechteck', ansicht: 'seite', von: [-2.3, 0.6], bis: [2.3, 0.72], farbe: 'streifen0' }, // breiter Streifen
      { art: 'rechteck', ansicht: 'seite', von: [-2.3, 0.54], bis: [2.3, 0.57], farbe: 'streifen1' },
      { art: 'ring', ansicht: 'seite', mitte: [1.26, 0.33], r: [0.4, 0.47], farbe: 'kante' },
      { art: 'ring', ansicht: 'seite', mitte: [-1.26, 0.33], r: [0.4, 0.47], farbe: 'kante' },
      // vier Türen (Fugen) und Türgriffe
      { art: 'rechteck', ansicht: 'seite', von: [0.78, 0.36], bis: [0.81, 0.88], farbe: 'fuge' },
      { art: 'rechteck', ansicht: 'seite', von: [-0.3, 0.36], bis: [-0.27, 1.38], farbe: 'fuge' },
      { art: 'rechteck', ansicht: 'seite', von: [-1.18, 0.42], bis: [-1.15, 0.9], farbe: 'fuge' },
      { art: 'rechteck', ansicht: 'seite', von: [-0.2, 0.8], bis: [-0.1, 0.83], farbe: 'fuge' },
      { art: 'rechteck', ansicht: 'seite', von: [-1.06, 0.8], bis: [-0.96, 0.83], farbe: 'fuge' },
      // Seitenscheiben: vordere und hintere Tür
      { art: 'polygon', ansicht: 'seite', farbe: 'glas', punkte: [[0.88, 0.95], [0.3, 1.38], [-0.24, 1.38], [-0.24, 0.95]] },
      { art: 'polygon', ansicht: 'seite', farbe: 'glas', punkte: [[-0.34, 0.95], [-0.34, 1.38], [-0.72, 1.38], [-1.12, 0.95]] },
      { art: 'rechteck', ansicht: 'seite', von: [-0.24, 1.33], bis: [0.32, 1.36], farbe: 'glasHell' },
      // Helme (dezent, nur seitlich und vorne)
      { art: 'helm', ansicht: 'seite', nur: 'links', mitte: [0.02, 1.13], r: 0.08, farbe: 'helmFahrer', visier: 'vorne', schulter: [1.3, 1.6] },
      { art: 'helm', ansicht: 'seite', nur: 'rechts', mitte: [0.02, 1.13], r: 0.08, farbe: 'helmBeifahrer', visier: 'vorne', schulter: [1.3, 1.6] },
      { art: 'nummer', ansicht: 'seite', mitte: [0.3, 0.66] },
      { art: 'text', ansicht: 'seite', text: 'NORDHANG', mitte: [0, 0.28], farbe: 'sponsorHell', abBreite: 480 }, // zwischen den Radläufen

      // --- Oben ---
      { art: 'rechteck', ansicht: 'oben', von: [-0.2, 1.62], bis: [0.2, 1.56], farbe: 'gitter' }, // Öffnung der Haubenhutze
      { art: 'nummer', ansicht: 'oben', mitte: [0, -0.25], lesbarVon: 'hinten' },
      { art: 'nummer', ansicht: 'oben', mitte: [0, 0.0], lesbarVon: 'vorne' },
      { art: 'rechteck', ansicht: 'oben', von: [-0.7, -1.3], bis: [0.7, -1.72], farbe: 'sponsorFeld' }, // Kofferraum

      // --- Vorne ---
      { art: 'polygon', ansicht: 'vorne', farbe: 'glas', punkte: [[-0.76, 0.93], [0.76, 0.93], [0.63, 1.4], [-0.63, 1.4]] },
      { art: 'helm', ansicht: 'vorne', mitte: [0.33, 1.1], r: 0.075, farbe: 'helmFahrer', visier: 'mitte', schulter: [1.3, 1.6] },
      { art: 'helm', ansicht: 'vorne', mitte: [-0.33, 1.1], r: 0.075, farbe: 'helmBeifahrer', visier: 'mitte', schulter: [1.3, 1.6] },
      { art: 'rechteck', ansicht: 'vorne', von: [-0.64, 1.26], bis: [0.64, 1.4], farbe: 'banner' },
      { art: 'text', ansicht: 'vorne', text: 'TALFUNK', mitte: [0, 1.33], farbe: 'bannerSchrift', abBreite: 480 },
      { art: 'rechteck', ansicht: 'vorne', von: [-0.22, 0.85], bis: [0.22, 0.92], farbe: 'gitter' },          // Öffnung Hutze
      { art: 'rechteck', ansicht: 'vorne', von: [-0.4, 0.6], bis: [0.4, 0.7], farbe: 'gitter' },            // Kühlergrill
      { art: 'rechteck', ansicht: 'vorne', von: [0.42, 0.58], bis: [0.8, 0.72], farbe: 'schwarz', spiegeln: true }, // Scheinwerfer-Rahmen
      { art: 'rechteck', ansicht: 'vorne', von: [-0.9, 0], bis: [0.9, 0.46], farbe: 'unten' },              // Schürze
      { art: 'rechteck', ansicht: 'vorne', von: [-0.4, 0.2], bis: [0.4, 0.4], farbe: 'gitter' },            // tiefer Lufteinlass

      // --- Hinten ---
      { art: 'polygon', ansicht: 'hinten', farbe: 'glas', punkte: [[-0.72, 0.95], [0.72, 0.95], [0.62, 1.39], [-0.62, 1.39]] },
      { art: 'rechteck', ansicht: 'hinten', von: [-0.5, 1.33], bis: [0.5, 1.355], farbe: 'glasHell' },
      { art: 'rechteck', ansicht: 'hinten', von: [-0.86, 0.7], bis: [0.86, 0.86], farbe: 'schwarz' },      // Rücklicht-Band
      { art: 'text', ansicht: 'hinten', text: 'KRISTALL', mitte: [0, 0.61], farbe: 'sponsor0', abBreite: 480 },
      { art: 'rechteck', ansicht: 'hinten', von: [-0.95, 0], bis: [0.95, 0.46], farbe: 'unten' },
      { art: 'kennzeichen', ansicht: 'hinten', mitte: [0, 0.36] },

      // --- Heckflügel oben ---
      { art: 'rechteck', ansicht: 'fluegel', von: [-0.84, -2.14], bis: [0.84, -2.18], farbe: 'akzent' },
    ],
  },
};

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
  return [m.nummer, m.kennzeichen, ...m.bemalung.filter((b) => b.art === 'text').map((b) => b.text)];
}
