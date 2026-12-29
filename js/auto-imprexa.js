// Subora Imprexa (Id imprexa), neu in M15b nach Fotos des Vorbilds (Form, nicht Lack): zweitüriges Coupé der 90er, rundlicher als die anderen: gewölbte
// Haube mit Lufthutze, schräge breite Scheinwerfer, runde Dachlinie, hoher Bügelflügel. Formen: js/autoform.js, Farben: js/config.js.
import { haut, kabine, brett, huelle, malScheibe, malWischer, malHelme, malFenster, malKante, malRadlauf, spiegelTeile } from './autoform.js';

const VORN = 1.3, HINTEN = 1.24, LAUF = 0.395, HECK = -2.07;
const wuerfel = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); }; // feste "Zufallszahl" 0 bis 1
// Quadrate, die nach vorn immer seltener werden (z von/bis, y von/bis, Kante in Metern)
const gestoeber = (ansicht, farbe, a, b, c, d, k, seed) => { const l = []; let i = seed; for (let z = a; z < b; z += k) for (let y = c; y < d; y += k) if (wuerfel(i++) > (z - a) / (b - a) * 1.05) { const p = ansicht === 'oben' ? [[y, z], [y + k, z + k]] : [[z, y], [z + k, y + k]]; l.push({ art: 'rechteck', ansicht, farbe, von: p[0], bis: p[1] }); } return l; };
const SCHWELLER = [[0.9, 0.2], [0.88, 0.3], [-0.82, 0.3], [-0.84, 0.2]];

export const imprexa = {
  id: 'imprexa', name: 'SUBORA IMPREXA', fahrprofil: 'imprexa', nummer: '6', kennzeichen: 'SI 6', kurz: 'IMPREXA',
  lackierungen: ['imprexaWerk', 'imprexaPolar', 'imprexaDunkel', 'imprexaRot'],
  masse: { laenge: 4.35, breite: 1.77, hoehe: 1.43, radstand: 2.54, spur: 1.52, radRadius: 0.325 }, // Länge und Breite wirken beim Fahren: nicht ändern
  kollision: { laenge: 4.27, breite: 1.71 },
  staub: { hinten: 1.32, seite: 0.72 },
  schwerpunktHoehe: 0.46,
  batterie: { y: 0.6, z: [2.1, 2.215], x: [0.15, 0.415], radius: 0.122, lampen: [[0.15, 0.6, 0.122], [0.415, 0.6, 0.122, -0.01]] }, // vier runde vor dem Grill
  auspuff: [{ x: 0.5, y: 0.25, z: -2.17 }],
  raeder: {
    x: 0.76, z: VORN, zHinten: HINTEN, radius: 0.325, breite: 0.235, felgeRadius: 0.225, felgeTiefe: 0.035, nabeVor: 0.015, segmente: 16, radlaufLuft: 0.065,
    felge: { art: 'stern', n: 5, breit: 0.5, farbe: '#c79a34', hell: '#ecc967', dunkel: '#80601d', loch: '#1b1a18', nabe: '#8a6a24' }, // gold, fünf Speichen
  },
  textur: { breite: 512, hoehe: 256, seite: 50, oben: 40, vorne: 62, hinten: 62, fluegel: 40, hoeheBis: 1.45, fluegelZ: [-1.7, -2.14], zusatz: { fluegelHinten: { wie: 'hinten', y: [1.26, 1.36], k: 62 } } },
  schatten: { breite: 1.9, laenge: 4.35 },
  innenFlaechen: { zBis: 1.85, yBis: 0.86, farbe: 'radhaus' },
  werte: { beschleunigung: 8, tempo: 5, grip: 8, drift: 6 },

  teile: [
    // Karosserie: Mitte, Wölbung der Haube, Haubenkante, Schulter, dickste Stelle, Unterkante. Nase und Heck sind von oben gesehen rund
    haut({
      vorn: 2.12, hinten: HECK, raeder: [[VORN, LAUF, 0.325], [-HINTEN, LAUF, 0.325]],
      linien: [
        { x: 0, y: [[2.12, 0.7], [2.02, 0.755], [1.6, 0.86], [0.9, 0.96], [-1.4, 1.06], [-1.96, 1.06], [-2.07, 1.0]] },
        { x: 0.4, y: [[2.12, 0.695], [2.02, 0.745], [1.6, 0.845], [0.9, 0.95], [-1.4, 1.055], [-1.96, 1.05], [-2.07, 0.99]] },
        { x: [[2.12, 0.5], [1.9, 0.7], [1.3, 0.71], [0.9, 0.69], [-1.4, 0.69], [-1.95, 0.68], [-2.07, 0.62]], y: [[2.12, 0.68], [2.02, 0.71], [1.6, 0.795], [0.9, 0.905], [0, 0.94], [-1.4, 1.02], [-1.96, 1.01], [-2.07, 0.95]] },
        { x: [[2.12, 0.51], [1.9, 0.78], [1.6, 0.825], [1.3, 0.84], [0.8, 0.825], [-0.7, 0.83], [-1.24, 0.85], [-1.8, 0.82], [-2.0, 0.76], [-2.07, 0.7]], y: [[2.12, 0.65], [1.9, 0.715], [1.3, 0.8], [0.8, 0.84], [-0.7, 0.9], [-1.24, 0.935], [-1.8, 0.93], [-2.07, 0.88]] },
        { x: [[2.12, 0.52], [1.9, 0.8], [1.6, 0.865], [1.3, 0.885], [1.0, 0.87], [0.8, 0.845], [-0.7, 0.85], [-0.95, 0.872], [-1.24, 0.885], [-1.55, 0.872], [-1.85, 0.84], [-2.07, 0.74]], y: [[2.12, 0.56], [1.9, 0.6], [1.3, 0.745], [0.82, 0.6], [-0.75, 0.6], [-1.24, 0.765], [-2.07, 0.68]] },
        { x: [[2.12, 0.52], [1.9, 0.8], [1.6, 0.865], [1.3, 0.885], [1.0, 0.87], [0.8, 0.85], [-0.7, 0.855], [-0.95, 0.872], [-1.24, 0.885], [-1.55, 0.872], [-1.85, 0.84], [-2.07, 0.74]], y: [[2.12, 0.5], [1.72, 0.22], [-1.66, 0.22], [-1.9, 0.3], [-2.07, 0.5]] },
      ],
      ansichten: ['oben', 'oben', 'oben', 'seite', 'seite'],
    }),
    { art: 'quader', slot: 'radhaus', min: [-0.45, 0.22, 0.92], max: [0.45, 0.72, 1.68] },
    { art: 'quader', slot: 'radhaus', min: [-0.45, 0.22, -1.62], max: [0.45, 0.76, -0.86] },
    // Kabine: flache Scheibe, runde Dachlinie, flach auslaufende Heckscheibe
    kabine({ linie: [[0.93, 0.925, 'vorne', 0.13], [0.25, 1.345, 'oben', 0.07, 0.015], [-0.18, 1.385, 'oben', 0, 0.02], [-0.7, 1.35, 'hinten', -0.04, 0.015], [-1.48, 1.01, 'hinten', -0.07]], breit: [[0.93, 0.785], [1.385, 0.575]], fase: [0.075, 0.025] }),
    // Lufthutze auf der Haube, Öffnung vorn
    { art: 'trapez', slot: 'lack', unten: [0.86, 0.27, 1.42, 0.95], oben: [0.968, 0.21, 1.31, 1.0], ohne: ['unten', 'vorne'] },
    { art: 'netz', slot: 'gitter', flaechen: [{ punkte: [[0.265, 0.875, 1.4], [-0.265, 0.875, 1.4], [-0.21, 0.955, 1.325], [0.21, 0.955, 1.325]], aussen: [0, 0.3, 1] }] },
    // Seitenschweller
    huelle({ x: [0.8, 0.878], innen: SCHWELLER.map(([z, y]) => [z, y + (y > 0.25 ? 0.04 : 0)]), aussen: SCHWELLER, rand: (i) => (i === 3 ? { slot: 'unterboden' } : { ansicht: 'seite' }) }),
    // Stossfänger mit Schürze vorne und hinten, an den Ecken rund
    brett({ los: 'vorne', slot: 'lack', profil: [[1.72, 0.565], [1.96, 0.575], [2.165, 0.555], [2.175, 0.4], [2.15, 0.21], [1.95, 0.18], [1.74, 0.19]], x: [0.878, 0.815, 0.6, 0.62, 0.64, 0.82, 0.875], ansichten: ['oben', 'oben', 'vorne', 'vorne', null, null, null], enden: false }),
    { art: 'netz', slot: 'lack', los: 'vorne', flaechen: [1, -1].flatMap((s) => [ // runde Ecke: von der Front zur Seite
      { punkte: [[s * 0.6, 0.555, 2.165], [s * 0.815, 0.575, 1.96], [s * 0.83, 0.4, 1.97], [s * 0.62, 0.4, 2.175]], ansicht: 'vorne', aussen: [s, 0, 1] }, { punkte: [[s * 0.62, 0.4, 2.175], [s * 0.83, 0.4, 1.97], [s * 0.82, 0.18, 1.95], [s * 0.64, 0.21, 2.15]], ansicht: 'vorne', aussen: [s, 0, 1] },
      { punkte: [[s * 0.815, 0.575, 1.96], [s * 0.878, 0.565, 1.72], [s * 0.878, 0.4, 1.7], [s * 0.83, 0.4, 1.97]], ansicht: 'seite', aussen: [s, 0, 0] }, { punkte: [[s * 0.83, 0.4, 1.97], [s * 0.878, 0.4, 1.7], [s * 0.875, 0.19, 1.74], [s * 0.82, 0.18, 1.95]], ansicht: 'seite', aussen: [s, 0, 0] }]) },
    brett({ los: 'hinten', slot: 'lack', profil: [[-1.64, 0.67], [-2.0, 0.69], [-2.15, 0.655], [-2.17, 0.42], [-2.13, 0.25], [-1.66, 0.24]], x: [0.88, 0.835, 0.72, 0.745, 0.74, 0.87], ansichten: ['oben', 'oben', 'hinten', 'hinten', null, null] }),
    // Hoher Bügelflügel auf dem Kofferraum
    brett({ los: 'spoiler', profil: [[-1.8, 1.275], [-1.87, 1.325], [-2.115, 1.335], [-2.12, 1.29]], x: 0.745, enden: false, ansichten: ['fluegel', 'fluegel', 'fluegelHinten', undefined] }),
    brett({ los: 'spoiler', xVon: 0.665, x: [0.7, 0.75, 0.755, 0.75, 0.72], spiegeln: true, profil: [[-1.62, 1.035], [-1.86, 1.325], [-2.125, 1.34], [-2.09, 1.18], [-2.0, 1.035]], slots: ['fluegel', 'fluegel', 'fluegel', 'fluegel', 'fluegel'] }),
    brett({ los: 'spoiler', profil: [[-1.62, 1.05], [-1.86, 1.085], [-2.03, 1.075], [-2.05, 1.0]], x: 0.67, slots: ['fluegel', 'fluegel', 'fluegel', 'fluegel'] }),
    { art: 'quader', nurCockpit: true, slot: 'schwarz', min: [-0.42, 0.5, 0.985], max: [0.42, 0.885, 1.3] }, { art: 'quader', nurCockpit: true, slot: 'schwarz', spiegeln: true, min: [0.4, 0.5, 0.985], max: [0.68, 0.84, 1.3] }, { art: 'quader', nurCockpit: true, slot: 'schwarz', spiegeln: true, min: [0.66, 0.5, 0.985], max: [0.83, 0.785, 1.3] }, // Blech unter der Haube am Fuss der Frontscheibe, nur im Cockpit
    ...spiegelTeile([0.8, 0.885, 0.95, 0.62], 0.74, 'lack', 0.1, 0.13),
    { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.64, 0.07, 0.85], max: [0.88, 0.36, 0.87] },
    { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.64, 0.07, -1.68], max: [0.88, 0.36, -1.66] },
    // Dickes Auspuffrohr
    { art: 'zylinder', slot: 'chrom', achse: 'z', mitte: [0.5, 0.25, -2.04], radius: 0.065, laenge: 0.26, segmente: 10 }, { art: 'scheibe', slot: '#0d0e10', mitte: [0.5, 0.25, -2.172], radius: 0.048, segmente: 10, v: -1 },
    // Schräge, breite Scheinwerfer, die um die Ecke laufen: heller Reflektor innen, graues Glas aussen
    { art: 'netz', licht: 'vorne', farbe: 'scheinwerfer', glut: [0.56, 0.645, 2.09, 0.12, 0.05], flaechen: [1, -1].flatMap((s) => [{ punkte: [[s * 0.34, 0.6, 2.13], [s * 0.36, 0.672, 2.13], [s * 0.505, 0.69, 2.13], [s * 0.515, 0.59, 2.13]], aussen: [0, 0, 1] }, { punkte: [[s * 0.505, 0.69, 2.13], [s * 0.66, 0.705, 2.005], [s * 0.665, 0.592, 2.015], [s * 0.515, 0.59, 2.13]], aussen: [s, 0, 1] }]) },
    { art: 'netz', licht: 'vorne', farbe: '#c4ccd2', ohneGlut: true, flaechen: [1, -1].map((s) => ({ punkte: [[s * 0.66, 0.705, 2.005], [s * 0.8, 0.725, 1.885], [s * 0.812, 0.605, 1.89], [s * 0.665, 0.592, 2.015]], aussen: [s, 0, 1] })) },
    { art: 'quader', licht: 'vorne', farbe: '#ffffff', ohneGlut: true, spiegeln: true, min: [0.42, 0.615, 2.12], max: [0.49, 0.67, 2.136] },
    // Breite Rückleuchten: oben rot, unten orange und hell
    { art: 'netz', licht: 'hinten', glut: [0.57, 0.845, HECK - 0.02, 0.14, 0.045], flaechen: [1, -1].flatMap((s) => [{ punkte: [[s * 0.4, 0.79, HECK - 0.012], [s * 0.4, 0.895, HECK - 0.012], [s * 0.7, 0.895, HECK - 0.012], [s * 0.715, 0.79, HECK - 0.012]], aussen: [0, 0, -1] }, { punkte: [[s * 0.7, 0.895, HECK - 0.012], [s * 0.79, 0.895, -1.95], [s * 0.805, 0.79, -1.96], [s * 0.715, 0.79, HECK - 0.012]], aussen: [s, 0, -1] }]) },
    { art: 'netz', slot: 'blinker', flaechen: [1, -1].flatMap((s) => [{ punkte: [[s * 0.53, 0.72, HECK - 0.012], [s * 0.53, 0.788, HECK - 0.012], [s * 0.715, 0.788, HECK - 0.012], [s * 0.73, 0.72, HECK - 0.012]], aussen: [0, 0, -1] }, { punkte: [[s * 0.715, 0.788, HECK - 0.012], [s * 0.805, 0.788, -1.96], [s * 0.815, 0.72, -1.965], [s * 0.73, 0.72, HECK - 0.012]], aussen: [s, 0, -1] }]) },
    { art: 'quader', licht: 'rueck', spiegeln: true, min: [0.4, 0.72, HECK - 0.014], max: [0.525, 0.785, HECK - 0.004] },
  ],

  bemalung: [
    // --- Seite ---
    { art: 'rechteck', ansicht: 'seite', von: [-2.2, 0], bis: [2.2, 0.255], farbe: '#000000', deckt: 0.2 }, ...malRadlauf([[VORN, 0.325], [-HINTEN, 0.325]], LAUF),
    malKante('seite', [[2.0, 0.7], [1.3, 0.8], [0.8, 0.84], [-0.7, 0.9], [-1.8, 0.935]], true), malKante('seite', [[0.86, 0.575], [-0.8, 0.6]], true, 0.3), malKante('seite', [[0.86, 0.56], [-0.8, 0.585]]), malKante('seite', [[0.9, 0.33], [-0.84, 0.33]], false, 0.5), malKante('seite', [[0.9, 0.3], [-0.84, 0.3]], true, 0.45), // Schweller
    { art: 'linie', ansicht: 'seite', punkte: [[0.8, 0.93], [0.88, 0.8], [0.86, 0.31], [-0.4, 0.31], [-0.5, 0.42], [-0.46, 0.96]], farbe: 'fuge' }, // lange Tür
    { art: 'rechteck', ansicht: 'seite', von: [-0.2, 0.795], bis: [-0.37, 0.845], farbe: '#000000', deckt: 0.45 }, { art: 'rechteck', ansicht: 'seite', von: [1.0, 0.765], bis: [0.9, 0.805], farbe: 'blinker' },
    { art: 'linie', ansicht: 'seite', punkte: [[2.1, 0.575], [1.7, 0.575]], farbe: '#000000', deckt: 0.4 }, { art: 'linie', ansicht: 'seite', punkte: [[-1.62, 0.68], [-2.15, 0.69]], farbe: '#000000', deckt: 0.4 },
    ...malFenster([[0.84, 0.945], [0.24, 1.335], [-0.18, 1.37], [-0.7, 1.335], [-1.02, 1.17], [-1.17, 1.0], [-1.12, 0.965]],
      [[[0.7, 0.975], [0.22, 1.3], [-0.16, 1.335], [-0.36, 1.33], [-0.38, 0.985]], [[-0.47, 0.99], [-0.45, 1.33], [-0.69, 1.305], [-0.97, 1.15], [-1.08, 1.0]]]),
    ...malHelme(0.02, 1.15, 1.12),
    { art: 'nummer', ansicht: 'seite', mitte: [0.26, 0.58], gross: 2, luft: 1 },
    { art: 'kreis', ansicht: 'seite', nur: 'rechts', mitte: [-1.62, 0.84], r: 0.06, farbe: '#000000', deckt: 0.25 },

    // --- Oben ---
    malKante('oben', [[0.5, 2.06], [0.7, 1.8], [0.68, 0.98]]), malKante('oben', [[-0.5, 2.06], [-0.7, 1.8], [-0.68, 0.98]]), malKante('oben', [[0.66, -1.55], [0.64, -2.05]]), malKante('oben', [[-0.66, -1.55], [-0.64, -2.05]]),
    { art: 'gitter', ansicht: 'oben', von: [0.36, 1.32], bis: [0.52, 1.18], farbe: 'gitter', linie: '#43464d', schritt: 2, richtung: 'v', spiegeln: true },
    { art: 'nummer', ansicht: 'oben', mitte: [0, -0.24], gross: 2, lesbarVon: 'hinten' },

    // --- Vorne ---
    ...malScheibe('vorne', [0.94, 0.76], [1.375, 0.54]), ...malHelme(9, 9, 1.12).slice(2), ...malWischer(0.97, 0.66),
    { art: 'rechteck', ansicht: 'vorne', von: [-0.58, 1.255], bis: [0.58, 1.4], farbe: 'banner' }, { art: 'text', ansicht: 'vorne', text: 'SUBORA', mitte: [0, 1.32], farbe: 'bannerSchrift' },
    { art: 'polygon', ansicht: 'vorne', farbe: 'schwarz', punkte: [[-0.325, 0.6], [-0.27, 0.575], [0.27, 0.575], [0.325, 0.6], [0.32, 0.69], [-0.32, 0.69]] }, { art: 'gitter', ansicht: 'vorne', von: [-0.29, 0.6], bis: [0.29, 0.675], farbe: '#17181b', linie: '#474b52', schritt: 3, richtung: 'x' },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.045, 0.615], bis: [0.045, 0.66], farbe: 'akzent' },
    { art: 'polygon', ansicht: 'vorne', farbe: 'schwarz', punkte: [[0.33, 0.585], [0.82, 0.59], [0.82, 0.74], [0.35, 0.69]], spiegeln: true },
    { art: 'polygon', ansicht: 'vorne', farbe: 'gitter', punkte: [[-0.36, 0.5], [0.36, 0.5], [0.33, 0.27], [-0.33, 0.27]] }, { art: 'gitter', ansicht: 'vorne', von: [-0.31, 0.29], bis: [0.31, 0.48], farbe: 'gitter', linie: '#34373d', schritt: 4 }, // grosser Einlass
    { art: 'kreis', ansicht: 'vorne', mitte: [0.505, 0.385], r: 0.115, farbe: '#000000', deckt: 0.45, spiegeln: true }, { art: 'kreis', ansicht: 'vorne', mitte: [0.505, 0.385], r: 0.092, farbe: 'lampendeckel', spiegeln: true }, { art: 'rechteck', ansicht: 'vorne', von: [0.455, 0.37], bis: [0.555, 0.4], farbe: '#000000', deckt: 0.35, spiegeln: true }, // Lampenabdeckungen
    { art: 'rechteck', ansicht: 'vorne', von: [0.65, 0.42], bis: [0.79, 0.485], farbe: 'blinker', spiegeln: true }, { art: 'gitter', ansicht: 'vorne', von: [0.66, 0.29], bis: [0.78, 0.38], farbe: 'gitter', linie: 'lack', schritt: 3, spiegeln: true },
    malKante('vorne', [[-0.8, 0.56], [0.8, 0.56]]), { art: 'rechteck', ansicht: 'vorne', von: [-0.9, 0], bis: [0.9, 0.225], farbe: 'schwarz' },

    // --- Hinten ---
    ...malScheibe('hinten', [1.04, 0.7], [1.355, 0.52]), malKante('hinten', [[-0.66, 1.0], [-0.38, 0.96], [-0.38, 0.7]]), malKante('hinten', [[0.66, 1.0], [0.38, 0.96], [0.38, 0.7]]),
    { art: 'rechteck', ansicht: 'hinten', von: [0.385, 0.705], bis: [0.83, 0.91], farbe: 'schwarz', spiegeln: true },
    { art: 'text', ansicht: 'hinten', text: 'BERGE', mitte: [0, 0.83], farbe: 'sponsorHell' },
    malKante('hinten', [[-0.85, 0.665], [0.85, 0.665]]), { art: 'rechteck', ansicht: 'hinten', von: [-0.32, 0.4], bis: [0.32, 0.6], farbe: '#000000', deckt: 0.4 }, { art: 'kennzeichen', ansicht: 'hinten', mitte: [0, 0.5] },
    { art: 'rechteck', ansicht: 'hinten', von: [-0.9, 0], bis: [0.9, 0.275], farbe: 'schwarz' },
    { art: 'rechteck', ansicht: 'fluegelHinten', von: [-0.9, 1.2], bis: [0.9, 1.4], farbe: 'akzent' }, { art: 'rechteck', ansicht: 'fluegel', von: [-0.9, -2.08], bis: [0.9, -2.16], farbe: 'akzent' },
  ],

  muster: {
    // Werk: sattes Blau (Linos Wunsch aus M8f), ein gelber Blitz über die ganze Seite, dunkelblauer Sockel
    imprexaWerk: [
      { art: 'polygon', ansicht: 'seite', farbe: 'unten', punkte: [[2.2, 0.34], [-2.2, 0.46], [-2.2, 0], [2.2, 0]] },
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[1.9, 0.72], [0.5, 0.6], [0.62, 0.72], [-0.6, 0.66], [-0.48, 0.79], [-2.2, 0.98], [-2.2, 0.86], [-0.72, 0.72], [-0.86, 0.585], [0.36, 0.64], [0.24, 0.52], [1.9, 0.66]] },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen0', punkte: [[0.62, 2.1], [0.34, 1.5], [0.46, 1.5], [0.2, 0.9], [0.32, 0.9], [0.58, 1.6], [0.46, 1.6], [0.72, 2.1]], spiegeln: true },
      { art: 'rechteck', ansicht: 'hinten', von: [-1, 0], bis: [1, 0.36], farbe: 'unten' },
    ],
    // Polar: Weiss, von hinten her ein Gestöber aus orangen und grauen Quadraten
    imprexaPolar: [
      ...gestoeber('seite', 'streifen0', -2.2, 1.1, 0.1, 1.05, 0.12, 1), ...gestoeber('seite', 'streifen1', -2.2, 0.4, 0.1, 1.05, 0.12, 700), { art: 'rechteck', ansicht: 'seite', von: [-2.2, 0], bis: [2.2, 0.3], farbe: 'unten' },
      ...gestoeber('oben', 'streifen0', -2.2, -0.9, -0.9, 0.9, 0.12, 31), { art: 'rechteck', ansicht: 'oben', von: [0.42, 2.1], bis: [0.62, 0.95], farbe: 'streifen0', spiegeln: true }, { art: 'rechteck', ansicht: 'oben', von: [0.34, 2.1], bis: [0.38, 0.95], farbe: 'streifen1', spiegeln: true },
      { art: 'rechteck', ansicht: 'hinten', von: [-1, 0.66], bis: [1, 1.06], farbe: 'streifen0' },
    ],
    // Dunkel: Anthrazit mit grünen Höhenlinien wie auf einer Wanderkarte
    imprexaDunkel: [
      ...[0, 1, 2, 3, 4, 5].map((i) => ({ art: 'linie', ansicht: 'seite', farbe: i % 3 === 0 ? 'streifen0' : 'streifen1', dick: i % 3 === 0 ? 2 : 1, punkte: Array.from({ length: 45 }, (_, k) => { const z = 2.2 - k * 0.1; return [z, 0.36 + i * 0.085 + 0.11 * Math.sin(z * 1.7 + i * 0.35) + 0.05 * Math.sin(z * 4.1 + 1)]; }) })),
      ...[0, 1, 2, 3, 4].map((i) => ({ art: 'linie', ansicht: 'oben', farbe: i % 2 ? 'streifen1' : 'streifen0', punkte: Array.from({ length: 25 }, (_, k) => { const w = k / 24 * Math.PI * 2, r = 0.12 + i * 0.13; return [-0.05 + r * 1.1 * Math.cos(w) * (1 + 0.18 * Math.sin(w * 3)), 1.55 + r * Math.sin(w) * (1 + 0.15 * Math.cos(w * 2))]; }) })),
      { art: 'rechteck', ansicht: 'seite', von: [-2.2, 0], bis: [2.2, 0.3], farbe: 'unten' },
    ],
    // Rot: Dunkelrot, vorne schräg in Silber geschnitten, schwarze Trennlinie
    imprexaRot: [
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[2.2, 1.0], [0.95, 1.0], [0.55, 0.62], [-0.3, 0.5], [-2.2, 0.42], [-2.2, 0], [2.2, 0]] }, { art: 'linie', ansicht: 'seite', farbe: 'streifen1', dick: 2, punkte: [[0.95, 1.0], [0.55, 0.62], [-0.3, 0.5], [-2.2, 0.42]] },
      { art: 'rechteck', ansicht: 'seite', von: [-2.2, 0], bis: [2.2, 0.3], farbe: 'unten' },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen0', punkte: [[1, 2.2], [1, 1.3], [0.5, 1.5], [0, 1.72], [-0.5, 1.5], [-1, 1.3], [-1, 2.2]] }, { art: 'linie', ansicht: 'oben', farbe: 'streifen1', dick: 2, punkte: [[1, 1.3], [0, 1.72], [-1, 1.3]] },
      { art: 'rechteck', ansicht: 'vorne', von: [-1, 0], bis: [1, 0.75], farbe: 'streifen0' }, { art: 'rechteck', ansicht: 'hinten', von: [-1, 0], bis: [1, 0.46], farbe: 'streifen0' },
    ],
  },
};
