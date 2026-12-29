// Lanza 073 (Id l073), neu in M15b nach Fotos des Vorbilds (Form, nicht Lack): flacher Mittelmotor-Keil der Gruppe B mit langer tiefer Nase, Kabine in der
// Mitte, Finnen, die in einen Flügel über die ganze Breite laufen, und offenem Heck mit Getriebe und Motor. Formen: js/autoform.js, Farben: js/config.js.
import { haut, kabine, brett, huelle, rundlampe, malScheibe, malWischer, malHelme, malFenster, malKante, malRadlauf, spiegelTeile } from './autoform.js';

const VORN = 1.17, HINTEN = 1.25, LAUF = 0.415, HECK = -1.93;
const FINNE = [[-0.56, 1.15], [-1.0, 1.01], [-1.4, 0.955], [-1.72, 1.03], [-1.955, 1.125], [-1.965, 0.86], [-0.7, 0.83]];

export const l073 = {
  id: 'l073', name: 'LANZA 073', fahrprofil: 'l073', nummer: '7', kennzeichen: 'LZ 7', kurz: '073',
  lackierungen: ['l073Werk', 'l073Nacht', 'l073Eis'],
  masse: { laenge: 3.95, breite: 1.82, hoehe: 1.25, radstand: 2.42, spur: 1.5, radRadius: 0.33 }, // Länge und Breite wirken beim Fahren: nicht ändern
  kollision: { laenge: 3.88, breite: 1.76 },
  staub: { hinten: 1.24, seite: 0.74 },
  schwerpunktHoehe: 0.44,
  batterie: { y: 0.56, z: [1.9, 2.01], x: [0.125, 0.365], radius: 0.112, lampen: [[0.122, 0.56, 0.112], [0.362, 0.56, 0.112]] }, // vier runde nebeneinander in der Mitte
  auspuff: [{ x: 0.24, y: 0.27, z: -1.97 }, { x: 0.34, y: 0.27, z: -1.97 }],
  raeder: {
    x: 0.76, z: VORN, zHinten: HINTEN, radius: 0.33, breite: 0.23, felgeRadius: 0.225, felgeTiefe: 0.075, nabeVor: 0.03, segmente: 16, radlaufLuft: 0.08,
    breiteHinten: 0.29, xHinten: 0.763, // hinten breitere Reifen
    felge: { art: 'loecher', n: 12, breit: 0.09, farbe: '#b4b9bf', hell: '#e8ebee', dunkel: '#7d828a', loch: '#1d1f23', nabe: '#4a4d53' }, // silbern mit Lochkranz
  },
  textur: { breite: 512, hoehe: 256, seite: 54, oben: 40, vorne: 64, hinten: 64, fluegel: 40, hoeheBis: 1.27, fluegelZ: [-1.54, -2.0], zusatz: { spoiler: { wie: 'hinten', y: [0.84, 1.14], k: 64 } } },
  schatten: { breite: 1.95, laenge: 4.0 },
  innenFlaechen: { zBis: 1.7, yBis: 0.86, farbe: 'radhaus' },
  werte: { beschleunigung: 9, tempo: 4, grip: 7, drift: 10 }, // (Drift gerechnet 10.4, auf 10 begrenzt)

  teile: [
    // Karosserie: Mitte, Haube, Kamm der Kotflügel, dickste Stelle, Unterkante. Die Haube fällt als Keil zur Nase ab, die Kotflügel stehen leicht darüber.
    // Hinter den Hinterrädern springt die Unterkante hoch: dort ist das Heck offen
    haut({
      vorn: 1.94, hinten: HECK, raeder: [[VORN, LAUF, 0.33], [-HINTEN, LAUF, 0.33]],
      linien: [
        { x: 0, y: [[1.94, 0.655], [1.5, 0.725], [0.84, 0.81], [-0.6, 0.84], [-1.5, 0.89], [-1.93, 0.87]], von: 1.92 },
        { x: [[1.94, 0.5], [0.84, 0.56], [-1.93, 0.6]], y: [[1.94, 0.65], [1.5, 0.72], [0.84, 0.805], [-0.6, 0.84], [-1.5, 0.89], [-1.93, 0.87]], von: 1.92 },
        { x: [[1.94, 0.74], [1.5, 0.755], [1.17, 0.765], [0.6, 0.755], [-0.5, 0.76], [-1.0, 0.8], [-1.93, 0.8]], y: [[1.94, 0.63], [1.5, 0.755], [1.17, 0.825], [0.7, 0.82], [-0.5, 0.825], [-0.95, 0.875], [-1.3, 0.905], [-1.93, 0.87]] },
        { x: [[1.94, 0.785], [1.55, 0.87], [1.42, 0.885], [0.9, 0.885], [0.62, 0.815], [-0.62, 0.82], [-0.92, 0.91], [-1.62, 0.91], [-1.93, 0.885]], y: [[1.94, 0.5], [1.55, 0.66], [1.17, 0.765], [0.72, 0.68], [-0.6, 0.66], [-0.92, 0.76], [-1.3, 0.81], [-1.93, 0.75]] },
        { x: [[1.94, 0.785], [1.55, 0.87], [1.42, 0.885], [0.9, 0.885], [0.62, 0.83], [-0.62, 0.835], [-0.92, 0.91], [-1.62, 0.91], [-1.93, 0.885]], y: [[1.94, 0.4], [1.6, 0.2], [-0.83, 0.2], [-1.67, 0.5], [-1.93, 0.555]] },
      ],
      ansichten: ['oben', 'oben', 'seite', 'seite'],
    }),
    { art: 'quader', slot: 'radhaus', min: [-0.45, 0.2, 0.77], max: [0.45, 0.66, 1.57] },
    { art: 'quader', slot: 'radhaus', min: [-0.45, 0.26, -1.5], max: [0.45, 0.78, -0.85] },
    // Kabine: sehr flache, gewölbte Frontscheibe, kurzes Dach, lange schräge Heckscheibe bis zum Flügel
    kabine({ linie: [[0.86, 0.795, 'vorne', 0.12], [0.16, 1.185, 'oben', 0.07, 0.02], [-0.42, 1.19, 'hinten', -0.04, 0.02], [-1.64, 0.865, 'hinten', -0.05]], breit: [[0.795, 0.735], [1.19, 0.54]], fase: [0.055, 0.02] }),
    { art: 'trapez', slot: 'lack', unten: [1.205, 0.2, -0.3, -0.46], oben: [1.24, 0.17, -0.33, -0.46], ohne: ['unten'] }, // Dachhutze
    // Finnen: von der Dachkante hinunter über die Hinterräder und hinten hoch in den Flügel
    huelle({ x: [0.62, 0.835], los: 'spoiler', innen: FINNE.map(([z, y]) => [z, y + 0.004]), aussen: FINNE.map(([z, y], i) => (i < 5 ? [z, y - 0.03] : [z, y])), rand: (i) => (i < 4 ? { ansicht: 'seite' } : i === 4 ? { ansicht: 'spoiler' } : null) }),
    brett({ los: 'spoiler', profil: [[-1.56, 0.885], [-1.75, 1.0], [-1.93, 1.095], [-1.965, 1.1], [-1.97, 0.87]], x: [0.7, 0.72, 0.74, 0.74, 0.74], enden: false, ansichten: ['fluegel', 'fluegel', 'fluegel', 'spoiler', null] }),
    // Schürze vorne mit Lippe
    brett({ los: 'vorne', slot: 'lack', profil: [[1.6, 0.42], [1.93, 0.42], [1.955, 0.26], [1.975, 0.205], [1.94, 0.18], [1.6, 0.185]], x: [0.885, 0.79, 0.83, 0.86, 0.85, 0.89], ansichten: [null, 'vorne', 'vorne', 'vorne', null, null] }),
    { art: 'quader', los: 'hinten', slot: 'schwarz', min: [-0.46, 0.2, -1.86], max: [0.46, 0.22, -1.3] },
    // Offenes Heck: Getriebe mit Rippen und rundem Deckel, Motorblock, Streben, zwei Rohre
    { art: 'quader', slot: '#6d737b', min: [-0.17, 0.26, -1.8], max: [0.17, 0.5, -1.4] }, { art: 'quader', slot: '#8f959d', min: [-0.2, 0.33, -1.82], max: [0.2, 0.36, -1.5] }, { art: 'quader', slot: '#8f959d', min: [-0.2, 0.42, -1.82], max: [0.2, 0.445, -1.5] },
    { art: 'zylinder', slot: '#a6acb4', achse: 'z', mitte: [0, 0.38, -1.8], radius: 0.12, laenge: 0.1, segmente: 10 }, { art: 'zylinder', slot: '#565b63', achse: 'z', mitte: [0, 0.38, -1.83], radius: 0.05, laenge: 0.08, segmente: 8 },
    { art: 'quader', slot: '#3a3d43', min: [-0.42, 0.3, -1.62], max: [-0.24, 0.52, -1.42] }, { art: 'quader', slot: '#c8202c', min: [-0.4, 0.44, -1.64], max: [-0.26, 0.49, -1.62] }, { art: 'quader', slot: '#3a3d43', min: [0.22, 0.34, -1.62], max: [0.42, 0.52, -1.42] },
    { art: 'quader', slot: '#4a4e55', spiegeln: true, min: [0.17, 0.24, -1.72], max: [0.62, 0.27, -1.69] }, { art: 'quader', slot: '#4a4e55', spiegeln: true, min: [0.44, 0.24, -1.74], max: [0.47, 0.56, -1.71] },
    { art: 'zylinder', slot: 'chrom', achse: 'z', mitte: [0.24, 0.27, -1.8], radius: 0.042, laenge: 0.34, segmente: 8 }, { art: 'zylinder', slot: 'chrom', achse: 'z', mitte: [0.34, 0.27, -1.8], radius: 0.042, laenge: 0.34, segmente: 8 },
    ...spiegelTeile([0.795, 0.905, 0.87, 0.5], 0.7, 'schwarz', 0.08),
    // Vorne kleine, hinten grosse helle Schmutzlappen (fallen bei einem Heckschaden ab, eine Stossstange hat das offene Heck nicht)
    { art: 'quader', slot: 'schwarz', spiegeln: true, min: [0.62, 0.08, 0.7], max: [0.88, 0.36, 0.72] },
    { art: 'quader', los: 'hinten', slot: 'lappen', spiegeln: true, min: [0.5, 0.07, -1.76], max: [0.91, 0.56, -1.74] },
    // Vier runde Scheinwerfer, kleine eckige darunter
    ...rundlampe({ x: 0.695, y: 0.54, z: 1.95, r: 0.083, topf: 0.02, ring: 'chrom', ringBreit: 0.13, kern: '#ffffff' }), ...rundlampe({ x: 0.515, y: 0.545, z: 1.955, r: 0.083, topf: 0.02, ring: 'chrom', ringBreit: 0.13, kern: '#ffffff' }),
    { art: 'quader', los: 'vorne', licht: 'vorne', farbe: 'zusatzscheinwerfer', ohneGlut: true, spiegeln: true, min: [0.46, 0.33, 1.94], max: [0.6, 0.4, 1.956] },
    // Je eine grosse runde Rückleuchte
    ...rundlampe({ x: 0.66, y: 0.7, z: HECK - 0.012, r: 0.108, v: -1, licht: 'hinten', topf: 0.02, ring: 'schwarz', ringBreit: 0.14, segmente: 14 }),
    { art: 'quader', licht: 'rueck', min: [-0.4, 0.595, HECK - 0.012], max: [-0.28, 0.64, HECK - 0.003] },
    { art: 'quader', slot: 'blinker', spiegeln: true, min: [0.585, 0.715, HECK - 0.024], max: [0.735, 0.765, HECK - 0.016] },
  ],

  bemalung: [
    // --- Seite ---
    { art: 'rechteck', ansicht: 'seite', von: [-2, 0], bis: [2, 0.25], farbe: '#000000', deckt: 0.22 }, ...malRadlauf([[VORN, 0.33], [-HINTEN, 0.33]], LAUF),
    malKante('seite', [[1.94, 0.63], [1.5, 0.755], [1.17, 0.825], [0.7, 0.82], [-0.5, 0.825]], true), malKante('seite', [[0.72, 0.46], [-0.8, 0.46]]),
    { art: 'linie', ansicht: 'seite', punkte: [[0.7, 0.8], [0.6, 0.6], [0.6, 0.26], [-0.44, 0.26], [-0.52, 0.5], [-0.44, 0.84]], farbe: 'fuge' }, { art: 'rechteck', ansicht: 'seite', von: [-0.3, 0.72], bis: [-0.42, 0.755], farbe: 'chrom' },
    { art: 'gitter', ansicht: 'seite', von: [0.7, 0.38], bis: [0.655, 0.6], farbe: 'gitter', linie: '#3a3d44', schritt: 3 },
    { art: 'linie', ansicht: 'seite', punkte: [[-0.66, 0.82], [-0.86, 0.6]], farbe: '#000000', deckt: 0.4 },
    ...malFenster([[0.72, 0.815], [0.12, 1.165], [-0.4, 1.175], [-0.66, 1.09], [-0.8, 0.815]], [[[0.6, 0.845], [0.42, 0.95], [0.42, 0.845]], [[0.38, 0.845], [0.38, 0.975], [0.1, 1.135], [-0.28, 1.14], [-0.35, 0.845]], [[-0.44, 0.845], [-0.37, 1.14], [-0.5, 1.09], [-0.72, 0.845]]]),
    ...malHelme(-0.04, 0.985, 0.96, 0.31),
    { art: 'polygon', ansicht: 'seite', farbe: 'gitter', punkte: [[-0.66, 1.1], [-0.98, 0.985], [-1.42, 0.895], [-0.94, 0.88]] }, malKante('seite', [[-0.76, 1.04], [-1.0, 0.89]], true, 0.18), malKante('seite', [[-0.9, 1.0], [-1.14, 0.89]], true, 0.18), // grosser Lufteinlass in der Finne
    { art: 'nummer', ansicht: 'seite', mitte: [0.12, 0.55], gross: 2, luft: 1 },
    { art: 'rechteck', ansicht: 'seite', von: [1.66, 0.36], bis: [1.76, 0.4], farbe: 'blinker' },

    // --- Oben ---
    malKante('oben', [[0.52, 1.88], [0.57, 0.9], [-0.57, 0.9], [-0.52, 1.88], [0.52, 1.88]]), { art: 'gitter', ansicht: 'oben', von: [0.1, 1.12], bis: [0.44, 0.98], farbe: 'gitter', linie: '#43464d', schritt: 2, spiegeln: true, richtung: 'v' },
    { art: 'nummer', ansicht: 'oben', mitte: [0, 0.03], lesbarVon: 'hinten', gross: 1, luft: 1 }, { art: 'rechteck', ansicht: 'oben', von: [-0.16, -0.29], bis: [0.16, -0.34], farbe: 'gitter' },

    // --- Vorne ---
    ...malScheibe('vorne', [0.81, 0.72], [1.2, 0.52]), ...malHelme(9, 9, 0.965, 0.31).slice(2), ...malWischer(0.835, 0.64),
    { art: 'rechteck', ansicht: 'vorne', von: [-0.56, 1.085], bis: [0.56, 1.215], farbe: 'banner' }, { art: 'text', ansicht: 'vorne', text: 'LANZA', mitte: [0, 1.145], farbe: 'bannerSchrift' },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.785, 0.44], bis: [0.785, 0.635], farbe: 'schwarz' }, { art: 'rechteck', ansicht: 'vorne', von: [-0.41, 0.45], bis: [0.41, 0.63], farbe: '#c9cdd2' },
    { art: 'gitter', ansicht: 'vorne', von: [0.03, 0.47], bis: [0.39, 0.61], farbe: 'gitter', linie: '#3a3d43', schritt: 3, richtung: 'v', spiegeln: true }, { art: 'polygon', ansicht: 'vorne', farbe: '#c9cdd2', punkte: [[-0.05, 0.63], [0.05, 0.63], [0.018, 0.45], [-0.018, 0.45]] },
    { art: 'gitter', ansicht: 'vorne', von: [-0.4, 0.31], bis: [0.4, 0.41], farbe: 'gitter', linie: '#3a3d43', schritt: 3 }, { art: 'rechteck', ansicht: 'vorne', von: [0.44, 0.315], bis: [0.62, 0.41], farbe: 'schwarz', spiegeln: true }, { art: 'rechteck', ansicht: 'vorne', von: [0.65, 0.335], bis: [0.77, 0.395], farbe: 'blinker', spiegeln: true },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.92, 0], bis: [0.92, 0.225], farbe: 'schwarz' },

    // --- Hinten ---
    ...malScheibe('hinten', [0.89, 0.7], [1.19, 0.5], { licht: false }), { art: 'gitter', ansicht: 'hinten', von: [0.2, 1.0], bis: [0.44, 1.12], farbe: '#d8d6b0', linie: '#3c3f36', schritt: 2, spiegeln: true }, // Lüftungsschlitze auf dem Deckel
    { art: 'rechteck', ansicht: 'hinten', von: [-0.83, 0.575], bis: [0.83, 0.83], farbe: 'schwarz' }, { art: 'gitter', ansicht: 'hinten', von: [-0.48, 0.595], bis: [0.48, 0.81], farbe: '#17181b', linie: '#2e3137', schritt: 3 },
    { art: 'kennzeichen', ansicht: 'hinten', mitte: [0, 0.745] },
    { art: 'rechteck', ansicht: 'spoiler', von: [-0.9, 0.8], bis: [0.9, 1.16], farbe: 'fluegel' }, { art: 'text', ansicht: 'spoiler', text: 'STEINBOCK', mitte: [0, 0.99], farbe: 'sponsor0' },
    { art: 'rechteck', ansicht: 'fluegel', von: [-0.92, -1.88], bis: [0.92, -2.0], farbe: 'akzent' },
  ],

  muster: {
    // Werk: Weiss, vom schwarzen Heck her schräge Balken in Rot, Orange und Gelb wie ein Feuerschweif
    l073Werk: [
      ...[['unten', -1.02, -2.4], ['streifen0', -0.78, -1.02], ['streifen1', -0.56, -0.74], ['streifen2', -0.38, -0.5], ['streifen2', -0.24, -0.3]].map(([farbe, a, b]) => ({ art: 'polygon', ansicht: 'seite', farbe, punkte: [[a + 0.3, 0], [a - 0.34, 1.3], [b - 0.34, 1.3], [b + 0.3, 0]] })),
      ...[['streifen0', 1.94, 1.76], ['streifen1', 1.7, 1.6], ['streifen2', 1.54, 1.48]].flatMap(([farbe, a, b]) => [{ art: 'polygon', ansicht: 'seite', farbe, punkte: [[a + 0.12, 0.3], [a - 0.1, 0.9], [b - 0.1, 0.9], [b + 0.12, 0.3]] }, { art: 'rechteck', ansicht: 'oben', farbe, von: [-1, a - 0.02], bis: [1, b - 0.02] }]),
      { art: 'rechteck', ansicht: 'hinten', von: [-1, 0], bis: [1, 1.3], farbe: 'unten' },
    ],
    // Nacht: fast schwarzes Violett, Neonlinien in Pink und Türkis
    l073Nacht: [
      { art: 'polygon', ansicht: 'seite', farbe: 'unten', punkte: [[2, 0.42], [-2, 0.62], [-2, 0], [2, 0]] },
      { art: 'linie', ansicht: 'seite', farbe: 'streifen0', dick: 2, punkte: [[2, 0.43], [0.8, 0.49], [-2, 0.63]] }, { art: 'linie', ansicht: 'seite', farbe: 'streifen1', dick: 1, punkte: [[2, 0.5], [0.8, 0.56], [-2, 0.7]] }, { art: 'linie', ansicht: 'seite', farbe: 'streifen0', dick: 1, punkte: [[2, 0.545], [0.8, 0.605], [-2, 0.745]] },
      ...[0.12, 0.3, 0.48].map((x, i) => ({ art: 'linie', ansicht: 'oben', farbe: i % 2 ? 'streifen1' : 'streifen0', dick: i ? 1 : 2, spiegeln: true, punkte: [[x * 0.35, 1.0], [x, 2.0]] })), ...[1.9, 1.74, 1.55, 1.3].map((z) => ({ art: 'rechteck', ansicht: 'oben', farbe: 'streifen1', von: [-0.52, z], bis: [0.52, z - 0.02] })),
    ],
    // Eis: Weiss mit Eisschollen in drei Blautönen
    l073Eis: [
      ...[['streifen0', [[1.3, 0], [0.75, 0.62], [0.1, 0]]], ['streifen1', [[0.75, 0.62], [0.1, 0], [-0.35, 0.5]]], ['streifen2', [[0.1, 0], [-0.35, 0.5], [-1.0, 0]]], ['streifen0', [[-0.35, 0.5], [-1.0, 0], [-0.8, 0.9]]], ['streifen1', [[-0.8, 0.9], [-1.0, 0], [-1.6, 0.95]]], ['streifen2', [[-1.0, 0], [-1.6, 0.95], [-2.1, 0]]], ['streifen0', [[-1.6, 0.95], [-2.1, 0], [-2.1, 1.0]]], ['streifen0', [[2.1, 0.2], [2.1, 0.7], [1.55, 0.2]]], ['streifen1', [[2.1, 0.7], [1.55, 0.2], [1.6, 0.78]]]].map(([farbe, punkte]) => ({ art: 'polygon', ansicht: 'seite', farbe, punkte })),
      ...[['streifen0', [[0.9, 2], [0.2, 2], [0.55, 1.35]]], ['streifen1', [[0.2, 2], [0.55, 1.35], [-0.1, 1.5]]], ['streifen2', [[0.2, 2], [-0.1, 1.5], [-0.5, 2]]], ['streifen0', [[-0.1, 1.5], [-0.5, 2], [-0.6, 1.3]]], ['streifen1', [[-0.5, 2], [-0.6, 1.3], [-0.95, 2]]]].map(([farbe, punkte]) => ({ art: 'polygon', ansicht: 'oben', farbe, punkte })),
    ],
  },
};
