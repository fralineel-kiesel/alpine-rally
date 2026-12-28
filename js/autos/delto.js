// Lanza Delto (Id delto), neu in M15b nach Fotos des Vorbilds (Form, nicht Lack): kompaktes, kantiges Schrägheck mit fünf Türen, hohem Dach, steiler
// Heckklappe und Dachspoiler, stark ausgestellten Kotflügeln und vier runden Scheinwerfern. Formen: js/autoform.js, Farben: js/config.js.
import { haut, kabine, brett, rundlampe, malScheibe, malWischer, malHelme, malFenster, malKante, malRadlauf, spiegelTeile } from '../autoform.js';

const RAD = 1.24, LAUF = 0.405, HECK = -1.93;

export const delto = {
  id: 'delto', name: 'LANZA DELTO', fahrprofil: 'delto', nummer: '3', kennzeichen: 'LD 3', kurz: 'DELTO',
  lackierungen: ['deltoWerk', 'rosso', 'waldgruen'],
  masse: { laenge: 4.03, breite: 1.8, hoehe: 1.4, radstand: 2.48, spur: 1.54, radRadius: 0.325 }, // Länge und Breite wirken beim Fahren: nicht ändern
  kollision: { laenge: 3.95, breite: 1.74 },
  staub: { hinten: 1.28, seite: 0.71 },
  schwerpunktHoehe: 0.5,
  batterie: { y: 0.6, z: [1.96, 2.07], x: [0.15, 0.42], radius: 0.12, lampen: [[0.15, 0.6, 0.12], [0.42, 0.6, 0.12]] }, // vier grosse Lampen vor dem Grill
  auspuff: [{ x: -0.5, y: 0.24, z: -2.005 }],
  raeder: {
    x: 0.77, z: RAD, radius: 0.325, breite: 0.24, felgeRadius: 0.225, felgeTiefe: 0.05, nabeVor: 0.025, segmente: 16, radlaufLuft: 0.075,
    felge: { art: 'loecher', n: 12, breit: 0.1, farbe: '#e9e8e0', hell: '#fbfbf6', dunkel: '#a9aaa8', loch: '#26282c', nabe: '#7c2a24' }, // weiss, zwölf Löcher
  },
  textur: { breite: 512, hoehe: 256, seite: 52, oben: 40, vorne: 64, hinten: 64, fluegel: 40, hoeheBis: 1.42, fluegelZ: [-1.3, -1.6], zusatz: { spoiler: { wie: 'hinten', y: [1.32, 1.52], k: 64 } } },
  schatten: { breite: 1.95, laenge: 4.05 },
  innenFlaechen: { zBis: 1.8, yBis: 0.84, farbe: 'radhaus' },
  werte: { beschleunigung: 8, tempo: 3, grip: 8, drift: 7 },

  teile: [
    // Karosserie: Mitte, Höcker (Kante, Fuss), Haubenkante, Schulter, dickste Stelle der Kotflügel, Unterkante. Die Türen liegen eingezogen dazwischen
    haut({
      vorn: 1.94, hinten: HECK, raeder: [[RAD, LAUF, 0.325], [-RAD, LAUF, 0.325]],
      linien: [
        { x: 0, y: [[1.94, 0.8], [1.78, 0.835], [1.66, 0.885], [1.1, 0.94], [0.78, 0.925], [-1.9, 0.93]] },
        { x: 0.36, y: [[1.94, 0.795], [1.78, 0.83], [1.66, 0.88], [1.1, 0.935], [0.78, 0.92], [-1.9, 0.93]] },
        { x: 0.45, y: [[1.94, 0.79], [1.66, 0.84], [0.78, 0.905], [-1.9, 0.925]] },
        { x: [[1.94, 0.7], [0.78, 0.7], [-1.9, 0.72]], y: [[1.94, 0.775], [0.78, 0.895], [-0.8, 0.92], [-1.93, 0.91]] },
        { x: [[1.94, 0.775], [1.7, 0.81], [1.24, 0.84], [0.72, 0.79], [-0.68, 0.79], [-1.24, 0.85], [-1.7, 0.845], [-1.93, 0.8]], y: [[1.94, 0.7], [1.24, 0.81], [0.72, 0.83], [-0.68, 0.85], [-1.24, 0.87], [-1.93, 0.86]] },
        { x: [[1.94, 0.79], [1.74, 0.87], [1.52, 0.9], [0.95, 0.9], [0.7, 0.805], [-0.68, 0.805], [-0.95, 0.9], [-1.55, 0.9], [-1.93, 0.85]], y: [[1.94, 0.6], [1.52, 0.7], [1.24, 0.77], [0.95, 0.75], [0.7, 0.62], [-0.68, 0.62], [-0.95, 0.77], [-1.24, 0.795], [-1.55, 0.76], [-1.93, 0.62]] },
        { x: [[1.94, 0.79], [1.74, 0.87], [1.52, 0.9], [0.95, 0.9], [0.7, 0.83], [-0.68, 0.83], [-0.95, 0.9], [-1.55, 0.9], [-1.93, 0.85]], y: [[1.94, 0.5], [1.7, 0.24], [0.8, 0.2], [-0.8, 0.2], [-1.7, 0.24], [-1.93, 0.5]] },
      ],
      ansichten: ['oben', 'oben', 'oben', 'seite', 'seite', 'seite'],
    }),
    { art: 'quader', slot: 'radhaus', min: [-0.45, 0.2, 0.84], max: [0.45, 0.72, 1.64] },
    { art: 'quader', slot: 'radhaus', min: [-0.45, 0.2, -1.64], max: [0.45, 0.76, -0.84] },
    // Kabine: hohes, langes Dach, steile Heckklappe
    kabine({ linie: [[0.8, 0.895, 'vorne', 0.1], [0.13, 1.36, 'oben', 0.05, 0.02], [-1.43, 1.35, 'hinten', -0.03, 0.02], [-1.84, 0.91, 'hinten', -0.04]], breit: [[0.9, 0.765], [1.36, 0.625]] }),
    // Dachspoiler: steil aufgestelltes Blech an der Dachkante, seitlich kleine Wangen
    brett({ los: 'spoiler', profil: [[-1.36, 1.37], [-1.5, 1.495], [-1.545, 1.5], [-1.47, 1.35]], x: [0.58, 0.63, 0.63, 0.58], ansichten: ['fluegel', undefined, 'spoiler', undefined] }),
    { art: 'quader', los: 'spoiler', slot: 'akzent', spiegeln: true, min: [0.62, 1.36, -1.58], max: [0.645, 1.51, -1.4] },
    // Stossfänger vorne (wickelt sich bis zum Radlauf herum) und hinten
    brett({ los: 'vorne', slot: 'lack', profil: [[1.66, 0.565], [1.95, 0.565], [2.005, 0.55], [2.012, 0.36], [1.975, 0.19], [1.68, 0.18]], x: [0.9, 0.84, 0.81, 0.82, 0.8, 0.88], ansichten: ['oben', 'oben', 'vorne', 'vorne', null, null] }),
    brett({ los: 'hinten', slot: 'lack', profil: [[-1.66, 0.56], [-1.95, 0.56], [-2.005, 0.54], [-2.01, 0.36], [-1.96, 0.22], [-1.68, 0.22]], x: [0.9, 0.87, 0.85, 0.86, 0.83, 0.88], ansichten: ['oben', 'oben', 'hinten', 'hinten', null, null] }),
    ...spiegelTeile([0.8, 0.915 - 0.02, 0.955, 0.5], 0.73),
    { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.63, 0.07, 0.8], max: [0.89, 0.4, 0.82] },
    { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.63, 0.07, -1.68], max: [0.89, 0.4, -1.66] },
    { art: 'zylinder', slot: 'chrom', achse: 'z', mitte: [-0.5, 0.24, -1.96], radius: 0.045, laenge: 0.09, segmente: 8 },
    { art: 'quader', los: 'vorne', slot: 'rot', min: [0.44, 0.2, 1.97], max: [0.5, 0.25, 2.015] },
    // Vier runde Scheinwerfer: aussen grosse, innen kleinere; dazu eckige Nebellampen unten
    ...rundlampe({ x: 0.665, y: 0.672, z: 1.955, r: 0.085, ring: 'chrom', topf: 0, ringBreit: 0.12, kern: '#ffffff' }),
    ...rundlampe({ x: 0.485, y: 0.672, z: 1.955, r: 0.07, ring: 'chrom', topf: 0, ringBreit: 0.12, kern: '#ffffff' }),
    { art: 'quader', los: 'vorne', licht: 'vorne', farbe: 'zusatzscheinwerfer', ohneGlut: true, spiegeln: true, min: [0.5, 0.265, 2.0], max: [0.6, 0.34, 2.016] },
    // Rückleuchten: hoch und senkrecht ganz aussen
    { art: 'quader', licht: 'hinten', spiegeln: true, min: [0.68, 0.6, HECK - 0.012], max: [0.835, 0.75, HECK - 0.002] },
    { art: 'quader', licht: 'rueck', min: [-0.63, 0.6, HECK - 0.01], max: [-0.55, 0.65, HECK - 0.002] },
  ],

  bemalung: [
    // --- Seite ---
    { art: 'rechteck', ansicht: 'seite', von: [-2.1, 0], bis: [2.1, 0.26], farbe: '#000000', deckt: 0.22 },
    malKante('seite', [[1.94, 0.7], [1.24, 0.81], [0.72, 0.83], [-0.68, 0.85], [-1.93, 0.865]], true),
    { art: 'linie', ansicht: 'seite', punkte: [[0.74, 0.27], [0.74, 0.88]], farbe: 'fuge' }, { art: 'linie', ansicht: 'seite', punkte: [[-0.34, 0.27], [-0.34, 1.33]], farbe: 'fuge' }, // zwei Türen je Seite
    { art: 'linie', ansicht: 'seite', punkte: [[0.74, 0.27], [-0.76, 0.27], [-0.86, 0.62], [-1.02, 0.8], [-1.04, 0.92]], farbe: 'fuge' },
    { art: 'rechteck', ansicht: 'seite', von: [-0.28, 0.765], bis: [-0.13, 0.81], farbe: 'schwarz' }, { art: 'rechteck', ansicht: 'seite', von: [-0.99, 0.825], bis: [-0.88, 0.87], farbe: 'schwarz' },
    { art: 'linie', ansicht: 'seite', punkte: [[2.02, 0.56], [1.66, 0.56]], farbe: '#000000', deckt: 0.4 }, { art: 'linie', ansicht: 'seite', punkte: [[-2.02, 0.555], [-1.66, 0.555]], farbe: '#000000', deckt: 0.4 },
    ...malFenster([[0.74, 0.925], [0.17, 1.345], [-1.0, 1.345], [-1.42, 0.925]],
      [[[0.63, 0.955], [0.15, 1.31], [-0.29, 1.31], [-0.29, 0.955]], [[-0.39, 0.955], [-0.39, 1.31], [-0.8, 1.31], [-0.95, 0.955]], [[-1.03, 0.955], [-0.89, 1.31], [-0.98, 1.31], [-1.32, 0.955]]]),
    ...malHelme(0.02, 1.12, 1.1), ...malRadlauf([[RAD, 0.325], [-RAD, 0.325]], LAUF),
    { art: 'rechteck', ansicht: 'seite', von: [1.78, 0.46], bis: [1.7, 0.51], farbe: 'blinker' },
    { art: 'nummer', ansicht: 'seite', mitte: [0.24, 0.53], gross: 2, luft: 1 },

    // --- Oben ---
    { art: 'gitter', ansicht: 'oben', von: [0.05, 1.6], bis: [0.3, 1.42], farbe: 'gitter', linie: '#3c3f46', schritt: 2, richtung: 'v', spiegeln: true }, // Schlitze im Höcker
    { art: 'gitter', ansicht: 'oben', von: [0.5, 1.15], bis: [0.64, 0.95], farbe: 'gitter', linie: '#3c3f46', schritt: 2, richtung: 'v', spiegeln: true },
    malKante('oben', [[0.7, 1.9], [0.7, 0.8], [-0.7, 0.8], [-0.7, 1.9]]), malKante('oben', [[0.4, 1.7], [0.4, 0.9]]), malKante('oben', [[-0.4, 1.7], [-0.4, 0.9]]),
    { art: 'nummer', ansicht: 'oben', mitte: [0, -0.5], gross: 2, lesbarVon: 'hinten' },

    // --- Vorne ---
    ...malScheibe('vorne', [0.91, 0.75], [1.375, 0.6]), ...malHelme(9, 9, 1.1).slice(2), ...malWischer(0.94, 0.66),
    { art: 'rechteck', ansicht: 'vorne', von: [-0.62, 1.245], bis: [0.62, 1.385], farbe: 'banner' }, { art: 'text', ansicht: 'vorne', text: 'DELTO', mitte: [0, 1.31], farbe: 'bannerSchrift' },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.78, 0.565], bis: [0.78, 0.765], farbe: 'schwarz' },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.375, 0.58], bis: [0.375, 0.765], farbe: '#d9dcdf' }, { art: 'rechteck', ansicht: 'vorne', von: [-0.355, 0.6], bis: [0.355, 0.75], farbe: 'grillrahmen' }, // Grill mit rot-hellem Rahmen, Steg in der Mitte
    { art: 'gitter', ansicht: 'vorne', von: [0.03, 0.615], bis: [0.34, 0.735], farbe: 'gitter', linie: '#3a3d43', schritt: 2, richtung: 'v', spiegeln: true },
    { art: 'polygon', ansicht: 'vorne', farbe: '#d9dcdf', punkte: [[-0.045, 0.765], [0.045, 0.765], [0.02, 0.58], [-0.02, 0.58]] },
    { art: 'rechteck', ansicht: 'vorne', von: [0.42, 0.44], bis: [0.78, 0.53], farbe: 'schwarz', spiegeln: true }, { art: 'rechteck', ansicht: 'vorne', von: [0.62, 0.45], bis: [0.77, 0.52], farbe: 'blinker', spiegeln: true },
    { art: 'gitter', ansicht: 'vorne', von: [-0.38, 0.415], bis: [0.38, 0.53], farbe: '#2a2d32', linie: '#565b63', schritt: 4, richtung: 'x' }, // Kühler hinter dem Einlass
    { art: 'gitter', ansicht: 'vorne', von: [-0.48, 0.255], bis: [0.48, 0.35], farbe: 'gitter', linie: 'lack', schritt: 3 }, { art: 'rechteck', ansicht: 'vorne', von: [0.49, 0.25], bis: [0.62, 0.355], farbe: 'schwarz', spiegeln: true },
    malKante('vorne', [[-0.85, 0.555], [0.85, 0.555]]), { art: 'rechteck', ansicht: 'vorne', von: [-0.9, 0], bis: [0.9, 0.205], farbe: 'schwarz' },

    // --- Hinten ---
    ...malScheibe('hinten', [0.945, 0.74], [1.36, 0.6]), { art: 'linie', ansicht: 'hinten', punkte: [[0.02, 0.985], [-0.36, 1.05]], farbe: 'wischer' },
    malKante('hinten', [[-0.68, 0.93], [0.68, 0.93]]), malKante('hinten', [[-0.66, 0.93], [-0.66, 0.57]]), malKante('hinten', [[0.66, 0.93], [0.66, 0.57]]),
    { art: 'rechteck', ansicht: 'hinten', von: [0.665, 0.585], bis: [0.85, 0.87], farbe: 'schwarz', spiegeln: true }, { art: 'rechteck', ansicht: 'hinten', von: [0.68, 0.765], bis: [0.835, 0.855], farbe: 'blinker', spiegeln: true },
    { art: 'rechteck', ansicht: 'hinten', von: [-0.34, 0.65], bis: [0.34, 0.83], farbe: 'schwarz' }, { art: 'rechteck', ansicht: 'hinten', von: [-0.29, 0.68], bis: [0.29, 0.8], farbe: 'kennzeichen' }, // helles Kennzeichenfeld ohne Schrift
    { art: 'rechteck', ansicht: 'hinten', von: [-0.07, 0.6], bis: [0.07, 0.635], farbe: 'schwarz' },
    { art: 'rechteck', ansicht: 'hinten', von: [-0.9, 0.42], bis: [0.9, 0.525], farbe: 'schwarz' }, // dunkles Band im Stossfänger
    { art: 'text', ansicht: 'hinten', text: 'LANZA', mitte: [0, 0.475], farbe: 'sponsorHell' },
    { art: 'rechteck', ansicht: 'hinten', von: [-0.9, 0], bis: [0.9, 0.24], farbe: 'schwarz' },
    { art: 'rechteck', ansicht: 'spoiler', von: [-0.7, 1.3], bis: [0.7, 1.54], farbe: 'fluegel' }, { art: 'text', ansicht: 'spoiler', text: 'SCHNEEFINK', mitte: [0, 1.43], farbe: 'sponsor0' },
  ],

  muster: {
    // Werk: Cremeweiss, hinten eine grosse Welle in Petrol mit zwei gelben Linien
    deltoWerk: [
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[0.62, 0.2], [0.35, 0.3], [-0.1, 0.4], [-0.5, 0.56], [-0.85, 0.78], [-1.05, 0.95], [-1.3, 1.4], [-2.1, 1.4], [-2.1, 0.2]] },
      { art: 'linie', ansicht: 'seite', farbe: 'streifen1', dick: 2, punkte: [[0.72, 0.24], [0.33, 0.35], [-0.08, 0.45], [-0.46, 0.61], [-0.8, 0.83], [-0.94, 0.95]] },
      { art: 'linie', ansicht: 'seite', farbe: 'streifen1', dick: 1, punkte: [[0.72, 0.31], [0.33, 0.42], [-0.05, 0.52], [-0.4, 0.68], [-0.7, 0.9]] },
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[2.1, 0.62], [1.7, 0.7], [1.3, 0.83], [1.3, 0.9], [2.1, 0.9]] },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen0', punkte: [[0.9, 2.05], [0.35, 2.05], [0.62, 0.7], [0.9, 0.7]] }, { art: 'linie', ansicht: 'oben', farbe: 'streifen1', dick: 2, punkte: [[0.28, 2.0], [0.55, 0.75]] },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen0', punkte: [[-0.9, 2.05], [-0.35, 2.05], [-0.62, 0.7], [-0.9, 0.7]] }, { art: 'linie', ansicht: 'oben', farbe: 'streifen1', dick: 2, punkte: [[-0.28, 2.0], [-0.55, 0.75]] },
      { art: 'rechteck', ansicht: 'oben', von: [-0.9, -1.05], bis: [0.9, -1.6], farbe: 'streifen0' }, { art: 'rechteck', ansicht: 'oben', von: [-0.9, -0.96], bis: [0.9, -1.01], farbe: 'streifen1' },
      { art: 'rechteck', ansicht: 'hinten', von: [-1, 0.5], bis: [1, 1.42], farbe: 'streifen0' },
    ],
    // Rosso: Rot, unten schwarz mit weisser Linie, auf der hinteren Tür drei weisse Schrägbalken
    rosso: [
      { art: 'polygon', ansicht: 'seite', farbe: 'unten', punkte: [[2.1, 0.36], [0.8, 0.42], [-2.1, 0.52], [-2.1, 0], [2.1, 0]] }, { art: 'linie', ansicht: 'seite', farbe: 'streifen1', dick: 2, punkte: [[2.1, 0.39], [0.8, 0.45], [-2.1, 0.555]] },
      ...[0, 1, 2].map((i) => ({ art: 'polygon', ansicht: 'seite', farbe: 'streifen1', punkte: [[-0.42 - i * 0.16, 0.88], [-0.36 - i * 0.16 + 0.2, 0.52], [-0.42 - i * 0.16 + 0.17 - 0.02, 0.52], [-0.5 - i * 0.16, 0.88]] })),
      { art: 'rechteck', ansicht: 'oben', von: [-0.36, 2.05], bis: [0.36, 0.7], farbe: 'unten' }, { art: 'rechteck', ansicht: 'oben', von: [0.39, 2.05], bis: [0.43, 0.7], farbe: 'streifen1', spiegeln: true },
      { art: 'rechteck', ansicht: 'vorne', von: [-1, 0], bis: [1, 0.24], farbe: 'unten' },
      { art: 'rechteck', ansicht: 'hinten', von: [-1, 0], bis: [1, 0.36], farbe: 'unten' },
    ],
    // Waldgrün: Dunkelgrün, Dach und Haube cremefarben, goldene Doppellinie
    waldgruen: [
      { art: 'rechteck', ansicht: 'oben', von: [-1, 2.05], bis: [1, -1.7], farbe: 'streifen1' }, { art: 'polygon', ansicht: 'seite', farbe: 'streifen1', punkte: [[2.1, 0.77], [0.72, 0.855], [-2.1, 0.885], [-2.1, 1.42], [2.1, 1.42]] },
      { art: 'linie', ansicht: 'seite', farbe: 'streifen0', dick: 2, punkte: [[2.1, 0.71], [0.72, 0.79], [-2.1, 0.82]] }, { art: 'linie', ansicht: 'seite', farbe: 'streifen0', dick: 1, punkte: [[2.1, 0.65], [0.72, 0.73], [-2.1, 0.76]] },
      { art: 'rechteck', ansicht: 'seite', von: [-2.1, 0], bis: [2.1, 0.28], farbe: 'unten' },
      { art: 'rechteck', ansicht: 'oben', von: [0.2, 2.05], bis: [0.26, 0.7], farbe: 'lack', spiegeln: true },
      { art: 'rechteck', ansicht: 'hinten', von: [-1, 0.89], bis: [1, 1.42], farbe: 'streifen1' }, { art: 'rechteck', ansicht: 'hinten', von: [-1, 0.865], bis: [1, 0.89], farbe: 'streifen0' },
    ],
  },
};
