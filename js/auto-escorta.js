// Fard Escorta (Id escorta), neu in M15b nach Fotos des Vorbilds (Form, nicht Lack): schmales Stufenheck der 70er mit zwei Türen, flacher gerader Haube,
// zwei grossen runden Scheinwerfern im schwarzen Grill und breiten, runden, aufgesetzten Kotflügeln. Formen: js/autoform.js, Farben: js/config.js.
import { haut, kabine, brett, radbogen, rundlampe, malScheibe, malWischer, malHelme, malFenster, malKante, spiegelTeile } from './autoform.js';

const RAD = 1.2, LAUF = 0.4, HECK = -1.99;
const KARO = [0, 1].flatMap((r) => Array.from({ length: 46 }, (_, i) => i).filter((i) => (i + r) % 2 === 0).map((i) => ({ art: 'rechteck', ansicht: 'seite', farbe: 'streifen1', von: [2.07 - i * 0.09, 0.68 + r * 0.06], bis: [1.98 - i * 0.09, 0.74 + r * 0.06] }))); // Schachbrett-Band

export const escorta = {
  id: 'escorta', name: 'FARD ESCORTA', fahrprofil: 'escorta', nummer: '5', kennzeichen: 'FE 5', kurz: 'ESCORTA',
  lackierungen: ['escortaWerk', 'kanarie', 'tannengruen'],
  masse: { laenge: 4.1, breite: 1.76, hoehe: 1.38, radstand: 2.4, spur: 1.5, radRadius: 0.325 }, // Länge und Breite wirken beim Fahren: nicht ändern
  kollision: { laenge: 4.02, breite: 1.7 },
  staub: { hinten: 1.24, seite: 0.69 },
  schwerpunktHoehe: 0.48,
  batterie: { y: 0.58, z: [1.98, 2.09], x: [0.3, 0.33], radius: 0.125, lampen: [[0.295, 0.735, 0.13], [0.33, 0.37, 0.108]], buegel: [0.44, 0.545] }, // vier grosse runde: zwei vor dem Grill, zwei darunter
  auspuff: [{ x: 0.52, y: 0.24, z: -2.05 }],
  raeder: {
    x: 0.75, z: RAD, radius: 0.325, breite: 0.23, felgeRadius: 0.205, felgeTiefe: 0.06, nabeVor: 0.045, segmente: 16, radlaufLuft: 0.07,
    felge: { art: 'speichen', n: 8, breit: 0.2, farbe: '#c4932f', hell: '#e8c566', dunkel: '#7a591b', loch: '#1c1a17', nabe: '#55431f' }, // gold, acht Speichen
  },
  textur: { breite: 512, hoehe: 256, seite: 52, oben: 40, vorne: 64, hinten: 64, fluegel: 40, hoeheBis: 1.4, fluegelZ: [-1.74, -2.06] },
  schatten: { breite: 1.9, laenge: 4.1 },
  innenFlaechen: { zBis: 1.8, yBis: 0.8, farbe: 'radhaus' },
  werte: { beschleunigung: 3, tempo: 2, grip: 6, drift: 10 },

  teile: [
    // Karosserie: Mitte, Haubenkante, Gürtel, Sicke in der Tür, Unterkante. Schmal und fast senkrecht, die Breite kommt von den Kotflügelbögen
    haut({
      vorn: 1.99, hinten: HECK, raeder: [[RAD, LAUF, 0.325], [-RAD, LAUF, 0.325]],
      linien: [
        { x: 0, y: [[1.99, 0.825], [1.9, 0.85], [0.8, 0.9], [-1.2, 0.905], [-1.95, 0.88], [-2, 0.865]], von: 1.985 },
        { x: [[1.99, 0.68], [0.8, 0.62], [-1.2, 0.64], [-2, 0.66]], y: [[1.99, 0.815], [1.9, 0.84], [0.8, 0.885], [-1.2, 0.895], [-1.95, 0.865], [-2, 0.85]] },
        { x: [[1.99, 0.735], [1.8, 0.75], [-1.8, 0.75], [-2, 0.735]], y: [[1.99, 0.77], [0.8, 0.83], [-1.2, 0.845], [-2, 0.8]] },
        { x: [[1.99, 0.745], [1.8, 0.765], [-1.8, 0.765], [-2, 0.745]], y: [[1.99, 0.56], [-2, 0.56]] },
        { x: [[1.99, 0.74], [1.8, 0.755], [-1.8, 0.755], [-2, 0.735]], y: [[1.99, 0.42], [1.7, 0.22], [-1.75, 0.22], [-1.9, 0.27], [-2, 0.32]] },
      ],
      ansichten: ['oben', 'oben', 'seite', 'seite'],
    }),
    { art: 'quader', slot: 'radhaus', min: [-0.44, 0.22, 0.82], max: [0.44, 0.7, 1.58] },
    { art: 'quader', slot: 'radhaus', min: [-0.44, 0.22, -1.58], max: [0.44, 0.7, -0.82] },
    // Breite, runde, aufgesetzte Kotflügel
    radbogen({ mitte: [RAD, 0.325], r: [0.375, 0.5], x: [0.755, 0.88], von: -14, bis: 196, stufen: 12, dick: 0.055 }),
    radbogen({ mitte: [-RAD, 0.325], r: [0.375, 0.5], x: [0.755, 0.88], von: -16, bis: 194, stufen: 12, dick: 0.055 }),
    { art: 'quader', slot: 'unten', spiegeln: true, min: [0.74, 0.21, -0.72], max: [0.785, 0.3, 0.72] }, // Schweller
    // Kabine: steile Scheibe, gewölbtes Dach, schräge Heckscheibe, kurzer Kofferraum dahinter
    kabine({ linie: [[0.86, 0.87, 'vorne', 0.07], [0.34, 1.32, 'oben', 0.05, 0.01], [-0.1, 1.35, 'oben', 0, 0.012], [-0.62, 1.32, 'hinten', -0.03, 0.01], [-1.28, 0.875, 'hinten', -0.04]], breit: [[0.87, 0.725], [1.35, 0.585]], fase: [0.055, 0.018] }),
    // Kleine Lippe auf dem Kofferraum
    brett({ los: 'spoiler', profil: [[-1.8, 0.86], [-1.99, 0.945], [-2.03, 0.94], [-1.985, 0.83]], x: 0.69, ansichten: ['fluegel', undefined, undefined, undefined] }),
    // Schürze vorne, schmale schwarze Stossstangen (vorne zwei Hälften)
    brett({ los: 'vorne', slot: 'lack', profil: [[1.74, 0.42], [1.985, 0.42], [2.03, 0.2], [2.0, 0.165], [1.75, 0.18]], x: [0.775, 0.755, 0.79, 0.77, 0.79], ansichten: [null, 'vorne', 'vorne', null, null] }),
    { art: 'quader', los: 'vorne', slot: 'schwarz', spiegeln: true, min: [0.38, 0.455, 1.97], max: [0.79, 0.535, 2.05] },
    { art: 'quader', los: 'vorne', slot: 'schwarz', spiegeln: true, min: [0.74, 0.455, 1.76], max: [0.79, 0.535, 1.97] },
    { art: 'quader', los: 'vorne', slot: 'blinker', spiegeln: true, min: [0.5, 0.405, 1.98], max: [0.68, 0.455, 2.03] },
    { art: 'quader', los: 'hinten', slot: 'schwarz', min: [-0.79, 0.43, -2.05], max: [0.79, 0.505, -1.97] },
    { art: 'quader', los: 'hinten', slot: 'schwarz', spiegeln: true, min: [0.74, 0.43, -1.97], max: [0.79, 0.505, -1.76] },
    { art: 'quader', nurCockpit: true, slot: 'schwarz', min: [-0.62, 0.5, 0.866], max: [0.62, 0.868, 1.15] }, { art: 'quader', nurCockpit: true, slot: 'schwarz', spiegeln: true, min: [0.6, 0.5, 0.866], max: [0.76, 0.808, 1.15] }, // Blech unter der Haube am Fuss der Frontscheibe, nur im Cockpit
    ...spiegelTeile([0.79, 0.88, 0.93, 0.56], 0.72),
    // Grosse Schmutzlappen
    { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.6, 0.06, 0.7], max: [0.875, 0.42, 0.72] },
    { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.6, 0.06, -1.72], max: [0.875, 0.44, -1.7] },
    { art: 'zylinder', slot: 'chrom', achse: 'z', mitte: [0.52, 0.24, -1.9], radius: 0.045, laenge: 0.3, segmente: 8 },
    ...[1, -1].map((s) => ({ art: 'quader', nurAussen: true, slot: 'schwarz', min: [s * 0.45 - 0.015, 0.85, 1.72], max: [s * 0.45 + 0.015, 0.885, 1.76] })), // Haubenhalter
    // Zwei grosse runde Scheinwerfer
    ...rundlampe({ x: 0.57, y: 0.69, z: 2.01, r: 0.112, topf: 0.02, ring: 'chrom', ringBreit: 0.13, kern: '#ffffff', segmente: 14 }),
    { art: 'quader', licht: 'hinten', spiegeln: true, min: [0.5, 0.6, HECK - 0.014], max: [0.64, 0.73, HECK - 0.004] },
    { art: 'quader', licht: 'rueck', spiegeln: true, min: [0.44, 0.6, HECK - 0.012], max: [0.495, 0.73, HECK - 0.004] },
  ],

  bemalung: [
    // --- Seite ---
    { art: 'rechteck', ansicht: 'seite', von: [-2.1, 0], bis: [2.1, 0.27], farbe: '#000000', deckt: 0.22 },
    malKante('seite', [[1.99, 0.77], [0.8, 0.83], [-1.2, 0.845], [-2, 0.8]], true), malKante('seite', [[1.99, 0.555], [-2, 0.555]]),
    { art: 'linie', ansicht: 'seite', punkte: [[0.68, 0.28], [0.68, 0.88]], farbe: 'fuge' }, { art: 'linie', ansicht: 'seite', punkte: [[0.68, 0.28], [-0.27, 0.28]], farbe: 'fuge' }, { art: 'linie', ansicht: 'seite', punkte: [[-0.27, 0.28], [-0.27, 1.32]], farbe: 'fuge' },
    { art: 'rechteck', ansicht: 'seite', von: [-0.2, 0.765], bis: [-0.05, 0.795], farbe: 'chrom' },
    ...[RAD, -RAD].map((z) => ({ art: 'ring', ansicht: 'seite', mitte: [z, 0.325], r: [0.485, 0.515], farbe: '#000000', deckt: 0.45 })), // Falz der aufgesetzten Kotflügel
    ...malFenster([[0.79, 0.9], [0.36, 1.315], [-0.1, 1.335], [-0.6, 1.31], [-1.08, 0.97], [-1.06, 0.9]],
      [[[0.68, 0.93], [0.48, 1.13], [0.48, 0.93]], [[0.44, 0.93], [0.44, 1.17], [0.33, 1.28], [-0.22, 1.3], [-0.22, 0.93]], [[-0.32, 0.93], [-0.32, 1.3], [-0.57, 1.28], [-0.99, 0.985], [-0.97, 0.93]]]),
    ...malHelme(-0.02, 1.1, 1.08, 0.31),
    { art: 'nummer', ansicht: 'seite', mitte: [0.2, 0.56], gross: 2, luft: 1 },
    { art: 'kreis', ansicht: 'seite', nur: 'rechts', mitte: [-1.62, 0.76], r: 0.045, farbe: '#000000', deckt: 0.35 },

    // --- Oben ---
    malKante('oben', [[0.66, 1.93], [0.6, 0.82], [-0.6, 0.82], [-0.66, 1.93], [0.66, 1.93]]), malKante('oben', [[0.62, -1.34], [0.63, -1.96]]), malKante('oben', [[-0.62, -1.34], [-0.63, -1.96]]), malKante('oben', [[0.62, -1.34], [-0.62, -1.34]]),
    { art: 'nummer', ansicht: 'oben', mitte: [0, -0.28], gross: 2, lesbarVon: 'hinten' },

    // --- Vorne ---
    ...malScheibe('vorne', [0.885, 0.71], [1.335, 0.565]), ...malHelme(9, 9, 1.07, 0.31).slice(2), ...malWischer(0.915, 0.62),
    { art: 'rechteck', ansicht: 'vorne', von: [-0.6, 1.215], bis: [0.6, 1.35], farbe: 'banner' }, { art: 'text', ansicht: 'vorne', text: 'ESCORTA', mitte: [0, 1.275], farbe: 'bannerSchrift' },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.725, 0.565], bis: [0.725, 0.805], farbe: 'chrom' }, { art: 'gitter', ansicht: 'vorne', von: [-0.71, 0.58], bis: [0.71, 0.79], farbe: '#141517', linie: '#3b3e44', schritt: 3 }, // schwarzer Grill mit feinem Rahmen
    { art: 'rechteck', ansicht: 'vorne', von: [-0.14, 0.675], bis: [0.14, 0.7], farbe: 'chrom' },
    { art: 'gitter', ansicht: 'vorne', von: [0.05, 0.44], bis: [0.3, 0.505], farbe: 'gitter', linie: '#34373d', schritt: 3, spiegeln: true }, malKante('vorne', [[-0.75, 0.425], [0.75, 0.425]]),
    { art: 'rechteck', ansicht: 'vorne', von: [-0.24, 0.245], bis: [0.24, 0.33], farbe: 'gitter' },

    // --- Hinten ---
    ...malScheibe('hinten', [0.9, 0.7], [1.33, 0.56]),
    malKante('hinten', [[-0.64, 0.86], [-0.64, 0.54], [0.64, 0.54], [0.64, 0.86]]),
    { art: 'rechteck', ansicht: 'hinten', von: [0.42, 0.58], bis: [0.735, 0.75], farbe: 'schwarz', spiegeln: true }, { art: 'rechteck', ansicht: 'hinten', von: [0.645, 0.6], bis: [0.72, 0.73], farbe: 'blinker', spiegeln: true },
    { art: 'kennzeichen', ansicht: 'hinten', mitte: [0, 0.66], gross: 1 }, { art: 'rechteck', ansicht: 'hinten', von: [-0.8, 0], bis: [0.8, 0.3], farbe: 'schwarz' },
    { art: 'rechteck', ansicht: 'fluegel', von: [-0.9, -1.7], bis: [0.9, -2.1], farbe: 'fluegel' },
  ],

  muster: {
    // Werk: Königsblau, Dach und Kofferraum weiss, ein weisser Streifen, der am Heck nach oben knickt
    escortaWerk: [
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[2.1, 0.6], [2.1, 0.74], [-0.95, 0.74], [-1.3, 0.93], [-2.1, 0.93], [-2.1, 0.8], [-1.35, 0.8], [-1.0, 0.6]] },
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen1', punkte: [[2.1, 0.545], [2.1, 0.58], [-1.02, 0.58], [-1.38, 0.775], [-2.1, 0.775], [-2.1, 0.74], [-1.4, 0.74], [-1.04, 0.545]] },
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[0.42, 1.42], [0.78, 0.9], [0.9, 0.9], [0.9, 1.42]] }, { art: 'rechteck', ansicht: 'seite', von: [0.4, 1.305], bis: [-0.7, 1.42], farbe: 'streifen0' },
      { art: 'rechteck', ansicht: 'oben', von: [-1, 0.5], bis: [1, -0.75], farbe: 'streifen0' }, { art: 'rechteck', ansicht: 'oben', von: [-0.3, 2.1], bis: [0.3, 0.7], farbe: 'streifen0' }, { art: 'rechteck', ansicht: 'oben', von: [0.34, 2.1], bis: [0.38, 0.7], farbe: 'streifen1', spiegeln: true },
      { art: 'rechteck', ansicht: 'oben', von: [-0.3, -1.2], bis: [0.3, -2.1], farbe: 'streifen0' }, { art: 'rechteck', ansicht: 'hinten', von: [-0.3, 0.52], bis: [0.3, 0.9], farbe: 'streifen0' },
      { art: 'text', ansicht: 'oben', text: 'EDELWEISS', mitte: [0, -1.6], farbe: 'sponsor0', lesbarVon: 'hinten' },
    ],
    // Kanarie: Gelb, schwarze Haube, schwarzer Streifen mit drei Kerben
    kanarie: [
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[2.1, 0.62], [2.1, 0.8], [-2.1, 0.86], [-2.1, 0.62]] }, ...[0, 1, 2, 3].map((i) => ({ art: 'polygon', ansicht: 'seite', farbe: 'lack', punkte: [[-0.42 - i * 0.12, 0.9], [-0.36 - i * 0.12, 0.6], [-0.4 - i * 0.12, 0.6], [-0.46 - i * 0.12, 0.9]] })),
      { art: 'rechteck', ansicht: 'seite', von: [-2.1, 0], bis: [2.1, 0.3], farbe: 'unten' },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen0', punkte: [[0.58, 2.1], [0.52, 0.7], [-0.52, 0.7], [-0.58, 2.1]] }, { art: 'rechteck', ansicht: 'oben', von: [-1, -1.25], bis: [1, -2.1], farbe: 'streifen0' },
      { art: 'rechteck', ansicht: 'hinten', von: [-1, 0.52], bis: [1, 0.9], farbe: 'streifen0' },
    ],
    // Tannengrün: Grün mit weissem Dach und einem Schachbrett-Band an der Seite
    tannengruen: [
      { art: 'rechteck', ansicht: 'seite', von: [-2.1, 0.68], bis: [2.1, 0.8], farbe: 'streifen0' }, ...KARO, { art: 'rechteck', ansicht: 'seite', von: [-2.1, 0], bis: [2.1, 0.3], farbe: 'unten' },
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[0.86, 0.88], [0.3, 1.42], [-0.7, 1.42], [-1.4, 0.88]] }, { art: 'rechteck', ansicht: 'oben', von: [-1, 0.5], bis: [1, -0.75], farbe: 'streifen0' },
      { art: 'rechteck', ansicht: 'oben', von: [0.1, 2.1], bis: [0.24, 0.7], farbe: 'streifen0', spiegeln: true }, { art: 'rechteck', ansicht: 'oben', von: [0.1, -1.2], bis: [0.24, -2.1], farbe: 'streifen0', spiegeln: true },
      { art: 'rechteck', ansicht: 'hinten', von: [-1, 0.9], bis: [1, 1.42], farbe: 'streifen0' },
    ],
  },
};
