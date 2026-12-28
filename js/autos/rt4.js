// Audan Quarto (Id rt4), neu in M15b nach Fotos des Vorbilds (Form, nicht Lack): kurzes, kantiges Gruppe-B-Coupé mit langer Haube, kurzem Radstand,
// grosser Frontschürze, eckig ausgestellten Kotflügeln und dem riesigen Heckflügel mit Kühler darin. Formen: js/autoform.js, Farben: js/config.js.
import { haut, kabine, brett } from '../autoform.js';

const VORN = 1.04, HINTEN = 1.26, LAUF = 0.415; // Vorderachse, Hinterachse, Radius der Radläufe
const HECKKANTE = -2.18;

export const rt4 = {
  id: 'rt4',
  name: 'AUDAN QUARTO',       // Anzeigename (M8b; die Id rt4 bleibt, daran hängen Bestzeiten und Fahrprofil)
  fahrprofil: 'rt4',          // Fahrprofil in config.js (fahrprofile)
  nummer: '4',                // Startnummer
  kennzeichen: 'AQ 4',        // erfundenes Kennzeichen (hinten)
  kurz: 'QUARTO',             // Kurzname in den Bestzeiten
  lackierungen: ['werk', 'gletscher', 'dunkel'], // Farben in config.js, autoOptik.lackierungen; Muster unten
  masse: { laenge: 4.48, breite: 1.86, hoehe: 1.34, radstand: 2.3, spur: 1.6, radRadius: 0.33 }, // Länge und Breite wirken beim Fahren (Felswand, Zusammenstoss): nicht ändern
  kollision: { laenge: 4.4, breite: 1.8 }, // Rechteck mit runden Ecken gegen Bäume, Steine, Zäune (kollision.js): nicht ändern
  staub: { hinten: 1.3, seite: 0.75 },
  schwerpunktHoehe: 0.5,      // um diesen Punkt (Höhe) neigt sich die Karosserie (Federung)
  // Lampenbatterie wie beim Vorbild: zwei grosse vor dem Grill, vier darunter. lampen: [x, y, Radius, weiter vorn], jede auf beiden Seiten
  batterie: { y: 0.6, z: [2.12, 2.235], x: [0.3, 0.46], radius: 0.125, lampen: [[0.3, 0.685, 0.125], [0.19, 0.44, 0.108], [0.47, 0.46, 0.102, -0.01]], buegel: [0.56, 0.565] },
  auspuff: [{ x: 0.52, y: 0.25, z: -2.24 }], // Ende des Auspuffrohrs (dort kommt die Flamme heraus)
  raeder: {
    x: 0.8, z: VORN, zHinten: HINTEN, radius: 0.33, breite: 0.25, felgeRadius: 0.225, felgeTiefe: 0.06, nabeVor: 0.03, segmente: 16,
    felge: { art: 'stern', n: 5, breit: 0.62, farbe: '#e6e6e0', hell: '#fbfbf7', dunkel: '#a4a6a8', loch: '#222427', nabe: '#4a4c50' }, // weiss, fünf breite Speichen
    radlaufLuft: 0.08,        // so weit (m) darf ein Radlauf beim Einfedern höchstens herunterkommen
  },
  textur: { breite: 512, hoehe: 256, seite: 48, oben: 40, vorne: 64, hinten: 64, fluegel: 40, hoeheBis: 1.38, fluegelZ: [-1.36, -2.26], zusatz: { gitter: { wie: 'hinten', y: [0.86, 1.34], k: 56 } } },
  schatten: { breite: 2.0, laenge: 4.5 },
  innenFlaechen: { zBis: 1.8, yBis: 0.8, farbe: 'radhaus' },
  werte: { beschleunigung: 7, tempo: 6, grip: 8, drift: 5 }, // Balken in der Garage (aus Messungen, siehe js/autos.js)

  teile: [
    // Karosserie: Mitte, Haubenkante, Gürtellinie, Oberkante der Kotflügel (innen, aussen), Unterkante. Vorne läuft der Kotflügel schräg in die
    // Schürze hinunter, hinten ist die ganze Flanke ab dem Lufteinlass breit
    haut({
      vorn: 2.1, hinten: HECKKANTE, raeder: [[VORN, LAUF, 0.33], [-HINTEN, LAUF, 0.33]], extra: [1.3, 0.62, -0.58, -0.72],
      linien: [
        { x: 0, y: [[2.1, 0.735], [1.2, 0.815], [0.5, 0.865], [-1.4, 0.9], [-2.2, 0.9]], von: 2.08 },
        { x: [[2.1, 0.68], [0.5, 0.64], [-1.4, 0.7], [-2.2, 0.74]], y: [[2.1, 0.72], [1.2, 0.8], [0.5, 0.85], [-1.4, 0.89], [-2.2, 0.89]], von: 2.09 },
        { x: [[2.1, 0.755], [1.5, 0.785], [0.5, 0.79], [-0.58, 0.79], [-0.72, 0.9], [-2.2, 0.9]], y: [[2.1, 0.68], [1.2, 0.76], [0.5, 0.81], [-0.6, 0.835], [-2.2, 0.85]] },
        { x: [[2.1, 0.765], [1.95, 0.8], [0.5, 0.805], [-0.58, 0.81], [-0.72, 0.93], [-2.2, 0.92]], y: [[2.1, 0.44], [1.94, 0.36], [1.36, 0.76], [0.66, 0.77], [0.46, 0.62], [-0.58, 0.64], [-0.72, 0.8], [-2.2, 0.8]] },
        { x: [[2.1, 0.78], [2.0, 0.88], [1.3, 0.93], [0.66, 0.93], [0.52, 0.83], [-0.58, 0.82], [-0.72, 0.93], [-2.2, 0.92]], y: [[2.1, 0.4], [1.94, 0.3], [1.34, 0.725], [0.66, 0.73], [0.46, 0.4], [-0.58, 0.38], [-0.72, 0.62], [-2.2, 0.6]] },
        { x: [[2.1, 0.78], [2.0, 0.88], [1.3, 0.93], [0.62, 0.93], [0.52, 0.86], [-0.58, 0.86], [-0.72, 0.93], [-2.2, 0.91]], y: [[2.1, 0.34], [1.96, 0.24], [1.5, 0.2], [-1.75, 0.2], [-2.2, 0.32]] },
      ],
      ansichten: ['oben', 'oben', 'seite', 'seite', 'seite'],
    }),
    { art: 'quader', slot: 'radhaus', min: [-0.45, 0.2, 0.64], max: [0.45, 0.72, 1.44] },  // Radhäuser innen
    { art: 'quader', slot: 'radhaus', min: [-0.45, 0.2, -1.66], max: [0.45, 0.76, -0.86] },
    // Kabine: schräge Frontscheibe, kurzes flaches Dach, breite C-Säule, steile Heckscheibe
    kabine({ linie: [[0.5, 0.83, 'vorne', 0.1], [-0.06, 1.295, 'oben', 0.05, 0.02], [-0.98, 1.3, 'hinten', -0.04, 0.02], [-1.62, 0.87, 'hinten', -0.05]], breit: [[0.83, 0.765], [1.3, 0.595]] }),
    { art: 'trapez', slot: 'lack', unten: [1.325, 0.17, -0.12, -0.42], oben: [1.352, 0.15, -0.2, -0.42], ohne: ['unten'] }, // flache Dachluke
    // Die grosse Schürze: wie eine Schaufel nach vorn unten gezogen, unten breiter als oben
    brett({ los: 'vorne', slot: 'lack', profil: [[1.96, 0.45], [2.13, 0.445], [2.2, 0.28], [2.235, 0.165], [2.2, 0.13], [1.7, 0.16]], x: [0.79, 0.8, 0.9, 0.93, 0.93, 0.925], ansichten: ['oben', 'vorne', 'vorne', 'vorne', null, null] }),
    // Heckschürze
    brett({ los: 'hinten', slot: 'lack', profil: [[-2.14, 0.58], [-2.225, 0.56], [-2.235, 0.34], [-2.2, 0.24], [-1.8, 0.26]], x: [0.915, 0.92, 0.93, 0.91, 0.91], ansichten: ['oben', 'hinten', 'hinten', 'hinten', null] }),
    // Heckflügel in Originalgrösse: Blatt auf Dachhöhe über die ganze Breite, Endplatten bis auf den Kofferraum, dazwischen der Kühler
    brett({ los: 'spoiler', profil: [[-1.4, 1.2], [-1.68, 1.31], [-2.215, 1.325], [-2.225, 1.285], [-1.72, 1.255]], x: 0.87, enden: false, ansichten: ['fluegel', 'fluegel', undefined, undefined, undefined] }),
    brett({ los: 'spoiler', slot: 'lack', xVon: 0.86, spiegeln: true, x: 0.915, profil: [[-1.34, 0.86], [-1.36, 1.0], [-1.46, 1.23], [-1.68, 1.345], [-2.235, 1.36], [-2.235, 1.06], [-2.14, 0.86]], ansichten: ['seite', 'seite', 'seite', 'seite', 'seite', 'seite', null] }),
    { art: 'netz', slot: 'lack', los: 'spoiler', flaechen: [
      { punkte: [[0.86, 0.88, -2.02], [0.86, 1.27, -2.02], [-0.86, 1.27, -2.02], [-0.86, 0.88, -2.02]], ansicht: 'gitter', aussen: [0, 0, -1] },
      { punkte: [[0.86, 0.88, -1.78], [0.86, 1.27, -1.66], [-0.86, 1.27, -1.66], [-0.86, 0.88, -1.78]], slot: 'fluegel', aussen: [0, 0, 1] } ] },
    // Aussenspiegel
    { art: 'quader', los: 'spiegel', slot: 'akzent', spiegeln: true, min: [0.8, 0.9, 0.3], max: [0.92, 0.99, 0.4] },
    { art: 'quader', los: 'spiegel', slot: 'spiegelGlas', spiegeln: true, min: [0.812, 0.912, 0.296], max: [0.908, 0.978, 0.3] },
    { art: 'quader', los: 'spiegel', slot: 'schwarz', spiegeln: true, min: [0.72, 0.92, 0.32], max: [0.8, 0.95, 0.37] },
    // Schmutzlappen, Auspuff, Abschlepp-Öse
    { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.66, 0.07, 0.6], max: [0.92, 0.4, 0.62] },
    { art: 'quader', slot: 'lappen', spiegeln: true, min: [0.64, 0.07, -1.72], max: [0.92, 0.42, -1.7] },
    { art: 'zylinder', slot: 'chrom', achse: 'z', mitte: [0.52, 0.25, -2.15], radius: 0.05, laenge: 0.18, segmente: 8 },
    { art: 'quader', los: 'vorne', slot: 'rot', min: [-0.5, 0.2, 2.2], max: [-0.44, 0.25, 2.238] },
    // Lichter: eckige Hauptscheinwerfer (zwei Kammern), Rückleuchten aussen, Rückfahrlicht
    { art: 'quader', licht: 'vorne', farbe: 'scheinwerfer', spiegeln: true, min: [0.5, 0.555, 2.1], max: [0.73, 0.675, 2.106] },
    { art: 'quader', licht: 'vorne', farbe: '#d8d4c0', ohneGlut: true, spiegeln: true, min: [0.5, 0.555, 2.1], max: [0.73, 0.58, 2.109] },
    { art: 'quader', licht: 'vorne', farbe: '#d8d4c0', ohneGlut: true, spiegeln: true, min: [0.61, 0.555, 2.1], max: [0.622, 0.675, 2.109] },
    { art: 'quader', licht: 'hinten', spiegeln: true, min: [0.66, 0.61, -2.19], max: [0.895, 0.725, -2.182] },
    { art: 'quader', licht: 'rueck', min: [-0.46, 0.62, -2.19], max: [-0.34, 0.675, -2.182] },
  ],

  bemalung: [
    // --- Seite ---
    { art: 'rechteck', ansicht: 'seite', von: [-2.3, 0], bis: [2.3, 0.27], farbe: '#000000', deckt: 0.22 },  // unten dunkler
    { art: 'linie', ansicht: 'seite', punkte: [[2.1, 0.68], [1.2, 0.76], [0.5, 0.81], [-0.6, 0.835], [-2.2, 0.85]], farbe: '#ffffff', deckt: 0.35 }, // Lichtkante am Gürtel
    { art: 'linie', ansicht: 'seite', punkte: [[0.5, 0.26], [0.5, 0.8]], farbe: 'fuge' }, // Tür
    { art: 'linie', ansicht: 'seite', punkte: [[0.5, 0.26], [-0.47, 0.26]], farbe: 'fuge' },
    { art: 'linie', ansicht: 'seite', punkte: [[-0.47, 0.26], [-0.47, 1.26]], farbe: 'fuge' },
    { art: 'rechteck', ansicht: 'seite', von: [-0.4, 0.735], bis: [-0.26, 0.765], farbe: 'schwarz' }, // Türgriff
    { art: 'gitter', ansicht: 'seite', von: [-0.74, 0.32], bis: [-0.585, 0.8], farbe: 'gitter', linie: '#4a4d54', schritt: 3 }, // Lufteinlass hinter der Tür
    { art: 'gitter', ansicht: 'seite', von: [1.28, 0.775], bis: [0.98, 0.745], farbe: 'gitter', linie: '#3a3d44', schritt: 2, richtung: 'v' }, // Schlitze über dem Vorderrad
    // Seitenscheiben mit schwarzem Rahmen: grosse Türscheibe, dahinter das Fenster zur C-Säule
    { art: 'polygon', ansicht: 'seite', farbe: 'schwarz', punkte: [[0.42, 0.865], [-0.1, 1.28], [-0.95, 1.28], [-1.34, 0.865]] },
    { art: 'polygon', ansicht: 'seite', farbe: 'glas', punkte: [[0.34, 0.895], [-0.115, 1.25], [-0.42, 1.25], [-0.42, 0.895]] },
    { art: 'polygon', ansicht: 'seite', farbe: 'glas', punkte: [[-0.51, 0.895], [-0.51, 1.25], [-0.93, 1.25], [-1.25, 0.895]] },
    { art: 'linie', ansicht: 'seite', punkte: [[0.05, 0.93], [-0.3, 1.21]], farbe: 'glasHell', dick: 2 }, { art: 'linie', ansicht: 'seite', punkte: [[-0.78, 0.93], [-1.0, 1.12]], farbe: 'glasHell', dick: 2 },
    { art: 'helm', ansicht: 'seite', nur: 'links', mitte: [-0.2, 1.06], r: 0.085, farbe: 'helmFahrer', visier: 'vorne', schulter: [1.3, 1.6] },
    { art: 'helm', ansicht: 'seite', nur: 'rechts', mitte: [-0.2, 1.06], r: 0.085, farbe: 'helmBeifahrer', visier: 'vorne', schulter: [1.3, 1.6] },
    { art: 'nummer', ansicht: 'seite', mitte: [0.16, 0.53], gross: 2, luft: 1 },
    { art: 'kreis', ansicht: 'seite', nur: 'rechts', mitte: [-1.95, 0.72], r: 0.05, farbe: '#000000', deckt: 0.35 }, // Tankdeckel
    // Endplatte des Flügels: dunkles Feld
    { art: 'polygon', ansicht: 'seite', farbe: 'endplatte', punkte: [[-1.7, 1.38], [-1.62, 1.22], [-1.78, 1.12], [-2.26, 1.08], [-2.26, 1.38]] },

    // --- Oben ---
    { art: 'gitter', ansicht: 'oben', von: [0.24, 0.98], bis: [0.52, 0.74], farbe: 'gitter', linie: '#43464d', schritt: 2, richtung: 'v', spiegeln: true }, // Luftschlitze der Haube
    { art: 'linie', ansicht: 'oben', punkte: [[0.665, 2.06], [0.63, 0.56], [-0.63, 0.56], [-0.665, 2.06]], farbe: '#000000', deckt: 0.3 }, // Haubenfuge
    { art: 'rechteck', ansicht: 'oben', von: [-0.1, -0.13], bis: [0.1, -0.2], farbe: 'gitter' },
    { art: 'nummer', ansicht: 'oben', mitte: [0, -0.68], gross: 2, lesbarVon: 'hinten' },

    // --- Vorne ---
    { art: 'polygon', ansicht: 'vorne', farbe: 'schwarz', punkte: [[-0.745, 0.85], [0.745, 0.85], [0.57, 1.31], [-0.57, 1.31]] },
    { art: 'polygon', ansicht: 'vorne', farbe: 'glas', punkte: [[-0.705, 0.885], [0.705, 0.885], [0.555, 1.285], [-0.555, 1.285]] },
    { art: 'helm', ansicht: 'vorne', mitte: [0.33, 1.05], r: 0.08, farbe: 'helmFahrer', visier: 'mitte', schulter: [1.3, 1.6] },
    { art: 'helm', ansicht: 'vorne', mitte: [-0.33, 1.05], r: 0.08, farbe: 'helmBeifahrer', visier: 'mitte', schulter: [1.3, 1.6] },
    { art: 'linie', ansicht: 'vorne', punkte: [[-0.55, 0.91], [-0.3, 1.15]], farbe: 'glasHell', dick: 3 }, { art: 'linie', ansicht: 'vorne', punkte: [[0.06, 0.91], [0.3, 1.15]], farbe: 'glasHell', dick: 2 },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.6, 1.17], bis: [0.6, 1.31], farbe: 'banner' },
    { art: 'text', ansicht: 'vorne', text: 'AUDAN', mitte: [0, 1.24], farbe: 'bannerSchrift' },
    { art: 'linie', ansicht: 'vorne', punkte: [[-0.68, 0.88], [-0.08, 0.93]], farbe: 'schwarz' }, { art: 'linie', ansicht: 'vorne', punkte: [[0.02, 0.88], [0.62, 0.93]], farbe: 'schwarz' }, // Wischer
    { art: 'gitter', ansicht: 'vorne', von: [-0.755, 0.52], bis: [0.755, 0.705], farbe: 'gitter', linie: '#34373d', schritt: 3 }, // Grill über die ganze Breite
    { art: 'rechteck', ansicht: 'vorne', von: [0.48, 0.535], bis: [0.75, 0.695], farbe: 'schwarz', spiegeln: true },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.78, 0.475], bis: [0.78, 0.52], farbe: 'akzent' }, // farbige Leiste
    { art: 'rechteck', ansicht: 'vorne', von: [-0.8, 0.44], bis: [0.8, 0.475], farbe: 'schwarz' },
    { art: 'rechteck', ansicht: 'vorne', von: [0.6, 0.4], bis: [0.76, 0.455], farbe: 'blinker', spiegeln: true },
    { art: 'gitter', ansicht: 'vorne', von: [-0.34, 0.29], bis: [0.34, 0.375], farbe: 'gitter', linie: '#34373d', schritt: 3, richtung: 'v' }, // Lufteinlass der Schürze
    { art: 'rechteck', ansicht: 'vorne', von: [0.46, 0.28], bis: [0.68, 0.36], farbe: 'gitter', spiegeln: true },
    { art: 'rechteck', ansicht: 'vorne', von: [-0.95, 0], bis: [0.95, 0.195], farbe: 'akzent' }, // Unterkante der Schürze

    // --- Hinten ---
    { art: 'polygon', ansicht: 'hinten', farbe: 'schwarz', punkte: [[-0.72, 0.87], [0.72, 0.87], [0.57, 1.31], [-0.57, 1.31]] },
    { art: 'polygon', ansicht: 'hinten', farbe: 'glas', punkte: [[-0.68, 0.9], [0.68, 0.9], [0.545, 1.285], [-0.545, 1.285]] },
    { art: 'rechteck', ansicht: 'hinten', von: [-0.45, 1.225], bis: [0.45, 1.25], farbe: 'glasHell' },
    { art: 'rechteck', ansicht: 'hinten', von: [-0.915, 0.595], bis: [0.915, 0.845], farbe: 'schwarz' },   // dunkle Heckblende ...
    { art: 'gitter', ansicht: 'hinten', von: [0.24, 0.73], bis: [0.64, 0.835], farbe: '#26282c', linie: '#0d0e10', schritt: 2, spiegeln: true },
    { art: 'rechteck', ansicht: 'hinten', von: [-0.65, 0.61], bis: [0.65, 0.7], farbe: 'heckband' },      // ... mit breitem rotem Band
    { art: 'rechteck', ansicht: 'hinten', von: [-0.65, 0.675], bis: [0.65, 0.7], farbe: '#ffffff', deckt: 0.18 },
    { art: 'rechteck', ansicht: 'hinten', von: [0.66, 0.735], bis: [0.895, 0.835], farbe: 'blinker', spiegeln: true }, // Leuchten: oben orange, unten rot
    { art: 'kennzeichen', ansicht: 'hinten', mitte: [0, 0.785] },
    { art: 'linie', ansicht: 'hinten', punkte: [[-0.92, 0.565], [0.92, 0.565]], farbe: '#000000', deckt: 0.4 },
    { art: 'rechteck', ansicht: 'hinten', von: [0.7, 0.46], bis: [0.86, 0.5], farbe: '#7a1410', spiegeln: true },
    { art: 'rechteck', ansicht: 'hinten', von: [-0.95, 0], bis: [0.95, 0.27], farbe: 'schwarz' },
    // Kühler im Flügel
    { art: 'gitter', ansicht: 'gitter', von: [-0.86, 0.88], bis: [0.86, 1.28], farbe: 'fluegel', linie: 'fluegel' },
    { art: 'gitter', ansicht: 'gitter', von: [-0.74, 0.93], bis: [0.74, 1.2], farbe: '#5d636b', linie: '#a2a9b2', schritt: 2 },
    { art: 'gitter', ansicht: 'gitter', von: [-0.01, 0.93], bis: [0.01, 1.2], farbe: '#3a3e44', linie: '#3a3e44' },
    // --- Heckflügel oben ---
    { art: 'rechteck', ansicht: 'fluegel', von: [-0.9, -2.26], bis: [0.9, -2.12], farbe: 'akzent' },
    { art: 'text', ansicht: 'fluegel', text: 'TALWERK', mitte: [0, -1.88], farbe: 'sponsor0', gross: 1, lesbarVon: 'hinten' },
  ],

  // Muster je Lackierung (unter Scheiben, Fugen und Grill gemalt)
  muster: {
    // Werk: Weiss, ein roter Keil wächst von der Nase nach hinten, darüber eine feine graue Linie; dunkle Schweller
    werk: [
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[0.6, 0.42], [-0.1, 0.55], [-2.3, 0.9], [-2.3, 0.2], [0.6, 0.2]] },
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[2.3, 0.215], [2.3, 0], [1.4, 0], [1.4, 0.215]] },
      { art: 'linie', ansicht: 'seite', farbe: 'streifen1', dick: 2, punkte: [[0.62, 0.48], [-0.1, 0.61], [-1.6, 0.85]] },
      { art: 'rechteck', ansicht: 'seite', von: [-2.3, 0], bis: [0.7, 0.31], farbe: 'unten' },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen0', punkte: [[0.1, 2.2], [0.46, 2.2], [0.7, 0.5], [0.52, 0.5]] },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen1', punkte: [[0.02, 2.2], [0.07, 2.2], [0.46, 0.5], [0.4, 0.5]] },
      { art: 'text', ansicht: 'oben', text: 'ALPIN', mitte: [-0.3, 1.5], farbe: 'sponsor1', lesbarVon: 'vorne' },
      { art: 'text', ansicht: 'hinten', text: 'TALWERK', mitte: [0, 0.42], farbe: 'sponsor0' },
    ],
    // Gletscher: Eisblau, unten ein Bergkamm in Weiss vor Nachtblau
    gletscher: [
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[2.3, 0.5], [1.75, 0.68], [1.3, 0.52], [0.75, 0.74], [0.35, 0.56], [-0.2, 0.8], [-0.75, 0.6], [-1.3, 0.84], [-1.75, 0.62], [-2.3, 0.78], [-2.3, 0], [2.3, 0]] },
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen1', punkte: [[2.3, 0.42], [1.75, 0.58], [1.3, 0.42], [0.75, 0.62], [0.35, 0.44], [-0.2, 0.66], [-0.75, 0.46], [-1.3, 0.7], [-1.75, 0.48], [-2.3, 0.64], [-2.3, 0], [2.3, 0]] },
      { art: 'rechteck', ansicht: 'seite', von: [-2.3, 0], bis: [0.7, 0.31], farbe: 'unten' },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen0', punkte: [[0, 1.0], [0.72, 1.75], [0.72, 2.2], [-0.72, 2.2], [-0.72, 1.75]] },
      { art: 'polygon', ansicht: 'oben', farbe: 'streifen1', punkte: [[0, 1.35], [0.72, 2.02], [0.72, 2.2], [-0.72, 2.2], [-0.72, 2.02]] },
      { art: 'rechteck', ansicht: 'vorne', von: [-0.95, 0], bis: [0.95, 0.4], farbe: 'streifen1' },
      { art: 'rechteck', ansicht: 'hinten', von: [-0.95, 0], bis: [0.95, 0.5], farbe: 'streifen1' },
      { art: 'text', ansicht: 'hinten', text: 'FIRNLICHT', mitte: [0, 0.42], farbe: 'sponsorHell' },
    ],
    // Dunkel: Anthrazit, orange Streifen, die nach unten immer dünner werden
    dunkel: [
      ...[[0.79, 0.07], [0.69, 0.05], [0.615, 0.035], [0.555, 0.022], [0.51, 0.021]].map(([y, d]) => ({ art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[-0.55, y], [-2.3, y], [-2.3, y - d], [-0.7, y - d]] })),
      { art: 'polygon', ansicht: 'seite', farbe: 'streifen0', punkte: [[2.3, 0.62], [2.3, 0.44], [1.5, 0.66], [1.5, 0.78]] },
      ...[[0.52, 0.09], [0.38, 0.06], [0.28, 0.04], [0.2, 0.025]].flatMap(([x, d]) => [1, -1].map((s) => ({ art: 'rechteck', ansicht: 'oben', farbe: 'streifen0', von: [s * x, 2.2], bis: [s * (x - d), 0.5] }))),
      { art: 'rechteck', ansicht: 'seite', von: [-2.3, 0], bis: [0.7, 0.31], farbe: 'unten' },
      { art: 'text', ansicht: 'hinten', text: 'NACHTZUG', mitte: [0, 0.42], farbe: 'sponsor0' },
    ],
  },
};
