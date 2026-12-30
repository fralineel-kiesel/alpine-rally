// =====================================================================
// Alpine Rally – alle Stellschrauben an einem Ort.
// Einheiten: Meter, Sekunden, m/s (1 m/s = 3.6 km/h), Grad wo angegeben.
// =====================================================================

// Seit M10a: Alles, was nur für die Strecke gilt (Orte, Seeds, Palette, Licht, Nebel, Umgebungsklang), steht in der
// Streckendatei (strecken/alpen.js, Format: docs/strecken-format.md). Hier wird es unter den alten Namen eingebunden.
import { STRECKE } from './streckenlader.js';

const S = STRECKE, U = S.umgebung, N = S.natur, Z = S.seeds;

// Versionsnummer (Credits im Menü)
export const VERSION = '0.16b';

export const CONFIG = {
  // --- Bild / Pixel-Look -------------------------------------------
  bild: {
    breite: 320,               // interne Renderbreite in Pixeln
    hoehe: 180,                // interne Renderhöhe in Pixeln (16:9)
    ganzzahligSkalieren: false // true = nur ganze Vielfache (schärfer, aber evtl. grössere schwarze Ränder)
  },

  // --- Farben (Palette: Himmel, Dunst, Gras, Fels, Beläge, Berge): Streckendatei (umgebung.farben) ---
  farben: U.farben,

  // --- Licht (Sonne, Umgebungslicht): Streckendatei (umgebung.licht) ---
  licht: U.licht,

  // --- Nebel / Dunst (start, ende, maxDichte, Dunst auf den Bergen): Streckendatei (umgebung.nebel) ---
  nebel: U.nebel,

  // --- Strasse --------------------------------------------------------
  strasse: {
    breite: 7,                 // Asphaltbreite
    bankett: 2,                // Breite des erdigen Randstreifens je Seite
    abstandMittellinie: 8,     // Strich + Lücke der Mittellinie zusammen (Meter)
    mittellinieStrich: 3,      // davon ist so viel Strich (Meter)
    mittellinieBreite: 0.2,    // Breite der Mittellinie (Meter)
    mittellinieMinPixel: 1,    // in der Ferne mind. so viele Bildpunkte breit (gegen Flimmern)
    startBeiMeter: S.strasse.startBeiMeter,  // Startlinie: so viele Meter nach Strassenanfang (Streckendatei)
    zielVorEnde: S.strasse.zielVorEnde,  // Ziellinie: so viele Meter vor Strassenende (Streckendatei)
    spawnBeiMeter: S.strasse.spawnBeiMeter,  // hier steht das Auto beim Start (Streckendatei)
  },

  // --- Beläge (Meilenstein 3a) ------------------------------------------
  // Breite der Fahrbahn je Belag. Das Bankett (strasse.bankett) kommt auf beiden Seiten dazu.
  belaege: {
    asphalt: { breite: 7, mittellinie: true },     // wie bisher
    schotter: { breite: 6.2, mittellinie: false }, // Schotter-Nebenweg: etwas schmaler, kein Mittelstrich
    wiesenweg: { breite: 5.2, mittellinie: false, grasRand: true }, // M3b: Feldweg über die Wiese, schmaler; Rand grasig statt Erde
    schnee: { breite: 6.2, mittellinie: false },   // M11a: Schneestrasse (Gletscher), so breit wie Schotter
    eis: { breite: 6.2, mittellinie: false },      // M11a: Eisstelle auf der Schneestrasse (gleich breit, sonst springt der Rand)
  },
  // M11b: Breite je Abschnitt (Streckendatei strassenBreite, js/breite.js): so viele Meter vor/nach einem Abschnitt geht
  // die Breite weich von der Belag-Breite zur neuen über
  strassenBreiteRampe: 25,

  // --- Nebenwege (Meilenstein 3a) ---------------------------------------
  // Untergrund-Abschnitte: die Etappe biegt auf einen Nebenweg ab und mündet später wieder ein (Stummel abgesperrt).
  // Seit M10a in der Streckendatei (Block "nebenwege", Stützpunkte dort in "punkte").
  nebenwege: S.nebenwege,
  // M10b: Untergrund-Abschnitte ohne Abzweig (nur der Belag wechselt, z. B. Schotter auf der ganzen Etappe): Streckendatei
  belagAbschnitte: S.belagAbschnitte || [],
  // Standardform eines Stummels (Hauptstrasse, die hinter der Absperrung weiterläuft)
  stummel: {
    gerade: 34,                // erst so weit geradeaus (Meter ab Abzweig/Einmündung)
    kurve: -70,                // dann eine Kurve (Grad, - = links, + = rechts) ...
    radius: 55,                // ... mit diesem Radius (Meter)
    rest: 55,                  // danach noch so weit geradeaus, dann hört der Stummel (versteckt) auf
    kuppe: 1.6,                // der Stummel steigt bis zur Kurvenmitte um so viele Meter an ...
    abfall: 0.07,              // ... und fällt danach so steil ab (0.07 = 7 %): das Ende liegt hinter der Kuppe
    hoeheAngleichen: [12, 30], // M3a.1: bis 12 m genau auf Höhe der Etappe (keine Stufe an der Kreuzung), bis 30 m weich zur eigenen Höhe
    seitenschutz: 'planke',    // links und rechts hinter der Absperrung: 'planke' (Leitplanke) oder 'zaun' (Holzzaun)
    schutzBisAbstand: 52,      // Seitenschutz läuft, bis er so weit von der Etappe weg ist (grenze.maxAbstand + Reserve)
    sichtschutz: 14,           // so viele Tannen stehen dicht quer vor dem Stummel-Ende (Sichtschutz)
    sichtschutzSeed: Z.stummelSichtschutz,  // Zufallszahl für den Sichtschutz (Streckendatei)
  },
  // Waldrand am Nebenweg (M3a, seit M3a.1 locker; js/sprites.js): Tannen in Gruppen mit Lücken,
  // ein paar Felsbrocken, dazwischen Wiese. Dicht nur auf der Innenseite der Kurven (nur dort kann man
  // abkürzen). Nach einer Änderung prüfen: node tools/nebenweg-wald.mjs (Abkürzen nicht schneller als
  // die Strasse) und node tools/abkuerzungen.mjs --pruefen.
  nebenwegWald: {
    an: true,
    seed: Z.nebenwegWald,  // Zufallszahl (Streckendatei)
    vor: 42,                   // so viele Meter vor dem Abzweig beginnt der Waldrand ...
    nach: 72,                  // ... und so viele nach der Einmündung hört er auf
    innenAbKruemmung: 1 / 90,  // ab dieser Krümmung (1/Radius) gilt eine Seite als Kurven-Innenseite ...
    innenVorNach: 18,          // ... auch so viele Meter vor und nach der Kurve
    // Kurven-Innenseite: dichte Gruppen, kleine Lücken (kleiner als das Auto), versetzte zweite Reihe
    innen: { abstand: [6.2, 6.9], gruppe: [3, 6], schritt: [1.7, 2.3], luecke: [0.5, 1.1], zweiteReihe: 0.35, zweiteAbstand: [9, 12] },
    // Aussenseite und Geraden: lockere Gruppen, grosse Lücken (Wiese), nur fürs Auge
    aussen: { abstand: [6.8, 10], gruppe: [1, 4], schritt: [1.8, 3], luecke: [7, 20], zweiteReihe: 0.3, zweiteAbstand: [10, 14] },
    steinAnteil: 0.1,          // so ein Anteil wird statt einer Tanne ein Felsbrocken
    gruppen: N.nebenwegWaldGruppen, // von Hand gesetzte Gruppen (Tannen und Felsen): Streckendatei
    steinHoehe: [0.9, 1.6],    // Höhe der Felsbrocken (Meter)
    hoehe: [4.5, 11],          // Höhe der Tannen (vorne eher junge, kleine)
    stummelFrei: 7,            // so viel Platz bleibt um die Mitte der Stummel (Asphalt, Bankett, Seitenschutz)
    checkpointFrei: 2.5,       // so viele Meter vor/nach einem Checkpoint-Tor kein Baum (Pfosten; M3a.1: 4 -> 2.5)
  },

  // Absperrungen auf den Stummeln (js/absperrungen.js). Kollision hart wie ein Zaun.
  absperrung: {
    reihenfolge: ['band', 'reifen', 'heu', 'zaun'], // ohne Angabe beim Nebenweg: reihum, nie zweimal dieselbe hintereinander
    // M3a.1: Leitwand steht so weit (Meter) neben dem Bankett der Etappe (Kurven-Aussenseite). M11a: mit Schneewall (Gletscher)
    // 2.5 m: an der Kreuzung fehlt dort der Wall, wer auf Schnee weit rutscht, soll nicht gleich in der Absperrung (Strafe) stehen
    abstandWeg: S.strassenrand && S.strassenrand.schneewall && S.strassenrand.schneewall.an ? 2.5 : 0.5,
    kreisRadius: 0.32,         // Kollision: Kreise entlang der Leitwand ...
    kreisAbstand: 0.5,         // ... alle so viele Meter
    seed: Z.absperrung,  // Zufallszahl (Höhe der Reifenstapel, schiefe Böcke ...) (Streckendatei)
    sichtweite: 350,           // M3b: Absperrungen der weiteren Nebenwege weiter weg als das nicht zeichnen (dort unter 1 Pixel)
    // Grössen seit M3a.1 deutlich grösser (aus 60-80 m erkennbar)
    band: { pfostenAbstand: 2.6, hoehe: 1.5, hoehen: [1.38, 0.9], durchhang: 0.06 },      // Warnstangen (Abstand, Höhe), zwei Bänder, Durchhang
    reifen: { radius: 0.36, hoehe: 0.26, lagen: [5, 5], lagenHinten: [4, 5], weissAnteil: 0.3, hell: 1.7, seiten: 8 }, // Altreifen: vorne 5 hoch (1.3 m), hinten versetzt; Ecken pro Reifen
    heu: { laenge: 1.2, tiefe: 1.1, hoehe: 0.82, obenAnteil: 0.8 },                    // Strohballen (M3b: flacher, zwei Lagen = ca. 1.6 m statt 2.4 m); Anteil mit zweiter Lage
    zaun: { bockBreite: 2.6, hoehe: 1.3, schief: 4 },                                  // Holzböcke: Breite, Höhe, bis so viel Grad schief
    symbol: { durchmesser: 1.4, ueber: 0.15 },                                         // Verbots-Symbol (rotes Rund, weisser Balken): Grösse, so hoch über der Absperrung
    chevron: { abstand: 3.4, breite: 0.8, hoehe: 1.0, zumFahrer: 1.0 },               // rot-weisse Chevrons auf der Leitwand: Abstand, Grösse, wie stark zum anfahrenden Fahrer gedreht (0 = zur Kurvenmitte)
    richtungstafel: { an: true, vorher: 70, breite: 2.6, hoehe: 1.1, unten: 1.0, abstand: 1.0 }, // grosse Tafel so viele Meter vor der Kreuzung (Kurven-Aussenseite)
  },
  // Kreuzungen: Einfahrt in den Nebenweg
  kreuzung: {
    eckRadius: 7,              // abgerundete Ecke zwischen Hauptstrasse und Nebenweg (Meter)
    eckEinzug: 0.45,           // die Ecke greift so weit über den Rand des Nebenwegs (deckt dessen Erdpixel zu)
    fransen: 0.4,              // Asphalt franst so weit (Meter) in den Schotter aus (M3a.1: 0.7 -> 0.4, sauberer)
    schotterStreifen: 8,       // Schotterband quer in so viele Streifen geteilt (damit es unter dem Asphalt bleibt)
    unterAsphalt: 0.08,        // so viel (Meter) liegt der Schotter unter dem Asphalt, wo sich beide überlappen
  },

  // --- Start- und Zielbereich (Meilenstein 3c, js/startziel.js) ----------
  // Hinter dem Strassenanfang und hinter dem Strassenende läuft die Strasse weiter (Nebenast wie die
  // Stummel: Rennlogik, Zeit, Checkpoints und "R" kennen ihn nicht), ist abgesperrt und verschwindet
  // hinter Kurve und Kuppe. Dazu Bögen, Absperrband, Strohballen, Zuschauer, Zelte, Autos, Bäume.
  // Alle Mengen fest gewürfelt (seed): gleiche Zahl = gleicher Aufbau. Nach Änderungen an der Form
  // der Verlängerungen prüfen: node tools/stummel-sicht.mjs (Ende darf man nie sehen).
  startZiel: {
    an: true,                  // false = alles wie vor M3c (Strasse hört an Start und Ziel auf)
    seed: Z.startZiel,  // Zufallszahl für Zuschauer, Strohballen, Bäume (Streckendatei)
    breite: S.startZiel.breite || null, // M11c: Fahrbahnbreite an Start und Ziel (Streckendatei, fehlt = 7 m wie bisher): Bogen, Band, Stroh, Banden und Zuschauer rücken mit
    zielBremse: 0.6,           // nach dem Ziel bremst das Auto von selbst so stark (0..1; bis M3c 0.35). Aus 180 km/h
                               // steht es so nach ca. 130 m (Ausrollstrecke bis zur Absperrung: ca. 200 m)
    start: S.startZiel.start,  // Verlängerung hinter dem Start (Form, Absperrung): Streckendatei
    ziel: S.startZiel.ziel,    // Verlängerung hinter dem Ziel (Ausrollstrecke, Absperrung, Form): Streckendatei
    bereich: { vor: 70, nach: 70 }, // Absperrband und Zuschauer so viele Meter vor und nach der Linie (Start: ab der Absperrung)
    sichtweite: 650,           // weiter weg von der Kamera wird der Aufbau nicht gezeichnet (unter 1 Pixel)
    // Bögen über Start- und Ziellinie (Alu-Gerüst). Pfosten ausserhalb von Band und Zaun, Banner hoch über Auto und Kamera
    bogen: { hoehe: 6.6, dicke: 0.5, pfosten: 7.4, bannerBreite: 8.6 }, // Höhe Oberkante, Dicke Gerüst, Pfosten so weit neben der Mitte, Breite Banner (Unterkante ca. 4.1 m)
    // Absperrband an rot-weissen Stangen, nur wo kein Weidezaun steht (Zäune bleiben, Tore werden mit Stroh zu)
    band: { abstand: 6.3, pfostenAbstand: 3, hoehe: 1.05, baender: [0.95, 0.55], durchhang: 0.05 },
    stroh: { abstand: 5.95, alle: [11, 19], ballen: [0.95, 0.48, 0.42], obenAnteil: 0.5 }, // Kleinballen vor Band/Zaun: Abstand zur Mitte, alle so viele Meter, Grösse (L, T, H)
    bande: { abstand: 6.75, alle: [18, 30] },  // Werbebanden hinter dem Band (erfundene Sponsoren)
    fahne: { hoehe: 6, breite: 1.5, hoehe2: 1.0, // Fahnenmasten: Höhe, Grösse der Fahne
      plaetze: [[2, -8.8, 'motiv'], [-4, 9.2, 'karo'], [-24, 9.6, 'farbe'], [28, -9.2, 'motiv'], [44, 9.6, 'farbe']] }, // [Meter ab Linie, seitlich, Art: motiv = Landesfahne der Strecke, karo = Zielflagge, farbe]
    // Plätze (Meter ab der Linie, seitlich: + rechts / - links in Fahrtrichtung)
    platz: {
      uhr: 7.2,                // Startuhr (rechts, kurz vor der Startlinie)
      zeitzelt: 10.8,          // Zeitnahme-Zelt am Start (rechts)
      servicezelt: 11.5,       // Servicezelt hinter der Absperrung am Start (rechts), davor der Transporter auf der Strasse
      container: -11.6,        // Zeitnahme-Container am Ziel (links)
      zielzelt: 10.8,          // Zelt am Ziel (rechts, vor der Linie)
      autoStart: [33, 19, 35], // parkiertes Auto am Start: Meter, seitlich, Drehung (Grad)
      autoZiel: [36, 20, -25], // ... am Ziel
      beachflags: [[-3, 7.7], [3, -7.7], [-8, -7.8]],
    },
    autoFarben: ['#2f5fb0', '#e0b020'],
    // Zuschauer (Pixel-Figuren, schauen zur Strasse): hinter Band und Zaun, nie näher als abstand[0] an einer Strassenmitte
    zuschauer: {
      start: 50, ziel: 46,      // so viele (ungefähr; passen nicht alle hin, sind es weniger)
      abstand: [7.4, 13],       // so weit neben der Strassenmitte (vorne dichter)
      gruppe: [3, 8],           // Grösse der Gruppen
      gruppeLaenge: 7,          // eine Gruppe steht über so viele Meter verteilt
      radius: 0.35,             // Kollision (hart wie ein Baum) und Platzbedarf
      dicht: 0.75,              // so nah stehen zwei Zuschauer höchstens (Mitte zu Mitte)
      blickStreuung: 0.7,       // Blick zur Strasse, so viel (Bogenmass) zufällig daneben
      posen: [0.22, 0.16, 0.12, 0.1, 0.1, 0.18, 0.12], // Anteil: stehend, winkend, jubelnd, Schweizer Fahne, Fotograf, Mütze, Fahne einfarbig
      kinder: 0.12,             // so ein Anteil sind Kinder (kleiner)
      groesse: [1.6, 1.88],     // Grösse der Erwachsenen (Meter)
      winken: [1.5, 3],         // Winken und Fahnen: so oft pro Sekunde wechselt das Bild
      jacken: ['#d23b2c', '#2b5fc2', '#f0c020', '#2f9a48', '#ef7d22', '#8a3fb5', '#f2f0e8', '#1f9aa0', '#c43a7a', '#3a3f48'],
      hosen: ['#2a3550', '#26262a', '#5a5f66', '#5b4632', '#3d5a8a'],
      muetzen: ['#d0202a', '#f2f0e8', '#f0c020', '#2b5fc2', '#2f9a48', '#ef7d22'],
      haare: ['#3b2a1c', '#1c1714', '#c9a24a', '#7a3b1e', '#9a9a9a'],
      fahnenRot: '#d0202a',     // Fahnenfarbe der Zuschauer, wenn das Motiv keine eigene hat (js/motive.js: zuschauerFarbe)
    },
    landschaft: S.startZiel.landschaft, // Bäume und Büsche um Start und Ziel (Gruppen): Streckendatei
  },

  // --- Leben an der Strecke (Meilenstein 3d, js/leben.js) --------------
  // Alpweide, Fan-Spots, Wracks, Zäune und Herden: alles Orte dieser Strecke, darum ganz in der Streckendatei (Block "leben")
  leben: S.leben,
  wasserAn: !!(S.wasser && ((S.wasser.seen || []).length + (S.wasser.fluesse || []).length)), // M10b.2: hat die Strecke Wasser? (Platsch-Klang)
  klangWasser: S.klang.wasser || [], // M10b: Wasser-Klang an See und Fluss [[Streckenmeter, seitlich], ...] (Streckendatei, klang.wasser)
  // --- Wasser (seit M10b, js/wasser.js): Aussehen von Seen, Flüssen und Brücken; wo sie liegen, steht in der Streckendatei
  wasser: {
    farbe: '#3c6a86',          // Grundfarbe des Wassers (Abendlicht: dunkles Blaugrau)
    farbeHell: '#9fb8c4',      // helle Wellenstriche
    farbeDunkel: '#33596f',    // dunkle Flecken
    texturMeter: 12,           // eine Textur-Kachel deckt so viele Meter
    ufer: 9,                   // Böschung am Ufer: so viele Meter vom Wasserrand bis zum normalen Gelände
    uferHoehe: 0.6,            // ... dort liegt das Gelände so viel über dem Wasserspiegel (Rest: wie vorher)
    tiefeRand: 0.8,            // Grund am Wasserrand so tief unter dem Spiegel ...
    tiefeMehr: 2.5,            // ... zur Mitte hin bis so viel tiefer
    trockenAb: 1.5,            // Bäume, Büsche: mindestens so weit vom Wasserrand
    brueckeUeber: 5,           // Brücke reicht so weit über das Flussufer hinaus (je Seite)
    brueckeHolz: '#8a6a48',    // Holz von Geländer und Handlauf
    brueckeDunkel: '#4a3626',  // dunkles Holz (Seitenbalken, Pfosten)
    gelaenderHoehe: 1.0,       // Höhe des Geländers über der Fahrbahn
    gelaenderKreis: 0.3,       // Kollision: Kreise mit diesem Radius entlang des Geländers
    // M10b.2: zu tief ins Wasser gefahren -> Platsch, Bild schwarz (HUD bleibt), zurück auf die Strasse. Die Zeit läuft weiter
    // (das ist die Strafe). Nur auf Strecken mit Wasser (Streckendatei "wasser"), nur im Rennen (nicht in der Demo-Fahrt).
    bad: {
      tiefe: 0.6,              // zu tief: Boden unter dem Auto liegt so viel (m) unter dem Wasserspiegel
      nassAb: 0.05,            // flaches Wasser ab so viel (m) über dem Boden: Spritzer und Plätschern, sonst nichts
      abblenden: 0.3,          // so lange (s) wird das Bild schwarz
      dauer: 3.0,              // so lange (s) bleibt es schwarz (Richtwert 2 bis 4 s); Steuerung gesperrt, Motor aus
      einblenden: 0.3,         // so lange (s) wird es danach wieder hell (Auto steht schon auf der Strasse)
      bremsen: 2.5,            // im tiefen Wasser bremst das Auto so stark (1/s)
      spritzer: 40,            // grosser Spritzer: so viele Tropfen-Wölkchen (Vorrat des Staubs, js/staub.js)
      spritzerFarbe: '#dbe8ee', // helles Wasserweiss
      plaetschernAlle: 0.3,    // flaches Wasser: so oft (s) ein kleiner Spritzer und Plätscher-Ton, wenn das Auto fährt
      platschPegel: 0.9,       // Lautstärke Platsch (mal LAUTSTÄRKE)
      plaetscherPegel: 0.22,   // Lautstärke Plätschern im flachen Wasser
      // Klang Platsch (wie die Aufprall-Klänge, js/audio.js klangRezept): dumpfer Schlag, Rauschen, Tropfen-Knistern
      platsch: { laenge: 1.3, knall: [0.7, 0.12, 1600], schlag: [95, 40, 0.2, 0.8], rascheln: [0.5, 0.9, 260, 2400] },
    },
  },
  // M11c: Absturzkanten (Streckendatei "absturzkanten", js/absturz.js; nur Skigebiet, Kehre 3 und 5). Wer über die Kante
  // fährt, stürzt ab: Auto kippt nach vorne hinunter, Bild schwarz (HUD bleibt), zurück auf die Strasse an der Stelle, wo
  // es sie verlassen hat. Ablauf und Strafe wie beim Wasser: keine eigene Strafzeit, die Zeit läuft weiter
  // (abblenden + dauer + einblenden = 3.6 s wie wasser.bad)
  absturz: {
    rand: 2.0,                 // schmaler Schneerand zwischen Bankett und Kante (Meter; M11c: 3.5)
    tiefe: 12,                 // so tief (m unter der Strasse) liegt das Gelände hinter der Kante
    weit: 90,                  // so weit (m) hinter der Kante bleibt es tief (Talgrund, Ausblick; M11c: 40) ...
    auslauf: 60,               // ... und geht dann über so viele Meter zurück ins natürliche Gelände
    enden: 10,                 // an den Enden der Kante (längs) weicher Übergang (m; M11c: 6)
    ausloesen: 0.3,            // Auto-Mitte so weit (m) hinter der Kante: Absturz (seitlicher Abstand, nicht Höhe)
    // M11c.1 Ton: fallendes Pfeifen (Hz von → bis in dauer s) und kurz danach ein dumpfer, entfernter Aufschlag (Puffer
    // "schlag", tief gefiltert, langsamer abgespielt), alles leiser als der Landungs-Wums
    ton: { pfeifen: { von: 1500, bis: 320, dauer: 0.55, pegel: 0.12 }, aufschlag: { nach: 0.5, pegel: 0.4, abspiel: 0.7, grenze: 380 } },
    zurueckMehr: 5,            // zurück auf die Strasse so viele Meter vor der Stelle, wo man sie verlassen hat (M11c.1: der
                               // schmalere Rand machte Abstürzen 0.26 s billiger; immer höchstens 20 m zurück, nie weiter vorne)
    abblenden: 0.6,            // so lange (s) kippt das Auto und das Bild wird schwarz
    dauer: 2.7,                // so lange (s) bleibt es schwarz (zusammen mit ab- und einblenden 3.6 s wie im Wasser)
    einblenden: 0.3,           // so lange (s) wird es danach wieder hell (Auto steht schon auf der Strasse)
    bremsen: 0.6,              // beim Kippen bremst das Auto so stark (1/s; rollt noch etwas über die Kante)
    fallG: 9.81,               // so schnell fällt das Auto (m/s², nur Optik)
    kippen: 2.4,               // so schnell kippt die Nase nach unten (Bogenmass/s, nur Optik) ...
    kippenMax: 1.2,            // ... höchstens so weit (ca. 70°)
    // Optik der Kante (M11c.1: glatt, nichts im Weg; vorher Warnstangen mit Fahnen, hohe Tafel, Wächte und Felsband)
    winkel: 65,                // Steilhang so steil (Grad) ...
    lippe: 1.5,                // ... oben mit einer gerundeten Lippe (Radius, Meter) ...
    fuss: 6,                   // ... und unten mit einem weichen Fuss (Radius, Meter) in den Talgrund
    unterLippe: 0.8,           // das Gelände liegt so weit (m) unter dem Hangband (damit das 4-m-Raster nirgends durchsticht) ...
    unterFuss: 2.0,            // ... am Fuss etwas mehr (dort ist das Band nach innen gewölbt)
    schuerze: 8,               // Hangband reicht so weit (m) in den Talgrund hinaus
    bandSchritt: 2,            // Hangband längs alle so viele Meter eine Reihe
    schnee: '#eef3fa', hangOben: '#dbe3ee', hangUnten: '#7c889c', tal: '#c9d3e1', // Rand, Hang oben/unten, Talgrund
    stangenAbstand: 13,        // niedrige Pistenstangen am Strassenrand alle so viele Meter (absturzkanten[].sicht: von … bis)
    stangeVorRand: 0.3,        // ... so weit hinter dem Bankett
    stangeHoehe: 1.2, stangeBreite: 0.08, // so hoch und dick (Meter; 1 Pixel breit, verdeckt die Sicht nicht)
    stangeRot: '#d8262a', stangeSchwarz: '#20242c',
    // Warndreieck „Abgrund“ (Piktogramm) so viele Meter vor der Kante am Innenrand (abstand hinter dem Bankett)
    tafel: { vor: 100, abstand: 0.8, breite: 1.3, hoehe: 1.14, unten: 1.6, rot: '#d41a1a', weiss: '#f8f8f8', schwarz: '#15181f', pfosten: '#3a3f48' },
    eigenLicht: 0.12,          // etwas Eigenlicht (die Kante liegt oft im Schatten der Kehre)
  },

  // --- Kunst-Schatten (M10b.2, js/schatten.js): nur auf Strecken mit dem Feld "schatten" (Sonne, Länge, Dunkelheit; seit M10d Finnland und Alpen) ---
  schatten: {
    max: 60,                   // höchstens so viele Flecken (Bäume, Häuser, Tiere, Zuschauer) pro Bild, die nächsten vor dem Auto
                               // (M10b.2: 240 kostete im Test-Browser +51 % Bildzeit, 60 nichts Messbares)
    vor: 200, hinter: 30,      // nur Objekte so weit (m) vor / hinter dem Auto entlang der Strecke
    nahStrecke: 14,            // nur Objekte bis so weit (m) neben der Strasse (Bäume stehen ab 10.5 m: die erste Reihe)
    farbe: '#16203a',          // kühle Abdunklung (nicht schwarz)
    stufen: [0.62, 0.42, 0.22], // Deckkraft der drei Dunkelstufen (innen -> aussen), mal "dunkelheit" der Strecke
    heben: 0.05,               // so hoch (m) über dem Boden (kein Flackern)
    autoEcken: 900,            // M13a.1: Speicher für den Auto-Schatten (Ecken der Boden-Stücke darunter, gebraucht werden bis ca. 300)
    baumBreite: 0.5,           // Fleck eines Baums: so viel mal die Breite des Baum-Bilds
    steinBreite: 0.8,          // M10d: Fleck eines Steins / Felsbrockens: so viel mal seine Breite (nur Strecken mit schatten.steine)
    maxLaenge: 14,             // kein Fleck ist länger als so viele Meter (hohe Fichten in der Abendsonne)
    auto: { laenge: 4.2, breite: 1.8, hoehe: 1.3 }, // Fleck unter dem Auto (m)
  },

  // --- Rentier-Ton (M10b.2): nur wenn die Strecke Rentiere hören lässt (deko.tierKlang = 'rentier'), js/umgebung.js ---
  // Selten und leise: Schnauben und Klicken der Sehnen aus der nächsten Herde; Lautstärke hängt an LAUTSTÄRKE (Schiene
  // Umgebung), in der Pause gedämpft wie die übrige Umgebung. Raum wie die Kuhglocken (Stereo, Abstand, Tiefpass)
  rentierKlang: {
    pegel: 0.07,               // Spitze eines Schnaubens bei "referenz" Metern (Kuhglocke 0.142: Rentiere sind leiser)
    referenz: 6, radius: 45, rolloff: 1, // so weit hört man sie (Kuhglocken 70 m)
    abstand: [2.5, 7],         // so viele Sekunden zwischen zwei Lauten der nächsten Herde (selten, kein Dauergeräusch)
    klickAnteil: 0.45,         // so oft ist es ein Klicken statt eines Schnaubens
    klickPegel: 0.8,           // Klicken etwas leiser als Schnauben
    aufgeschreckt: 16,         // fährt man näher als so viele Meter vorbei: einmal ein kurzes, lauteres Schnauben
    schreckPegel: 1.6,
    schnauben: { dauer: 0.55, band: 420, grunzHz: 85, grunz: 0.5 }, // Luftstoss (Hz), kurzes Grunzen darunter
    klick: { dauer: 0.6, anzahl: 6, takt: 0.09, hz: 2600 },            // 6 Knackser im Schritt-Takt, hell
  },

  // --- Deko-Sets (seit M10b): welche Motive und Typen diese Strecke zeigt ---------------------------
  // Die Wahl steht in der Streckendatei (Block "deko"); der Code kennt nur Arten ("Fahne mit Motiv", "Tier mit Typ",
  // "Haus mit Typ") und malt das passende Pixelbild (js/motive.js, js/kuhbild.js, js/pixel.js, js/leben.js).
  // Fehlt der Block (Streckendatei von vor M10b), gilt dieser Standard (= die Wahl der Alpen in 0.10a).
  deko: {
    fahne: 'schweiz',          // Motiv der Fahnen (Zuschauer, Fahnenmasten): schweiz, finnland
    tier: 'kuh',               // Tiere in Herden am Rand: kuh, rentier
    tierKlang: 'glocke',       // Klang der Herden: 'glocke' (Kuhglocken), 'rentier' (M10b.2: Schnauben, Klicken) oder null (still)
    haus: 'alphuette',         // Haus an der Weide: alphuette, holzhaus
    stadel: 'heustadel',       // kleiner Schuppen: heustadel, holzschuppen
    nadelbaum: 'tanne',        // Nadelbaum: tanne, kiefer, fichte, nordwald (M10b.1: Fichten und Kiefern gemischt)
    laubbaum: 'laub',          // Laubbaum: laub, birke
    unterholz: null,           // M10b.1: Unterholz (Farn, Heide, Stümpfe, Totholz, Schilf): null = keins, 'nordisch', 'wueste' (M16a)
    stein: 'grau',             // M16a: Farbe von Steinen und Felsbrocken: 'grau' oder 'rot'
    tierschild: 'allgemein',   // M10b.1: Tier-Warnschild: 'allgemein' (Kuh-Silhouette) oder 'elch'
    ...(S.deko || {}),
  },

  // --- Gelände --------------------------------------------------------
  gelaende: {
    raster: 4,                 // Abstand der Geländepunkte nahe der Strecke (Meter)
    kachel: 64,                // Gelände ist in Kacheln dieser Grösse aufgeteilt (Meter)
    kernRand: 100,             // bis so weit von der Strecke ist das Gelände fein (raster)
    mittelRand: 300,           // bis hier halb so fein (2 x raster)
    fernRand: 800,             // bis hier 4 x raster, danach ganz grob (32 m) – liegt im Dunst
    feinBis: 480,              // so weit von der Kamera wird das Gelände fein gezeichnet, dahinter grob (spart Leistung)
    aussenRand: 1100,          // so weit über die Strecke hinaus reicht das Gelände
    stueck: 6,                 // so viele Kacheln (pro Richtung) werden zu einem Stück zusammengefasst
    flachBis: 7.5,             // bis zu diesem Abstand von der Strassenmitte ist es flach
    uebergang: 12,             // danach geht es über so viele Meter ins natürliche Gelände
    randSteigung: 0.35,        // so steil darf es gleich neben der Strasse höchstens ansteigen
    huegelHoehe: U.gelaende.huegelHoehe,  // Höhe der kleinen Zufallshügel (Streckendatei)
    grundWeite: U.gelaende.grundWeite,  // Grundhöhe der Landschaft = Strassenhöhe, über so viele Meter gemittelt (Streckendatei)
    wandBerg: U.gelaende.wandBerg,  // Berg hinter den Felswänden (Höhe über der Grundhöhe) (Streckendatei)
    talTiefe: U.gelaende.talTiefe,  // Tal unter den Abhängen (Tiefe unter der Grundhöhe) (Streckendatei)
    randAnstiegAb: U.gelaende.randAnstiegAb,  // ab diesem Abstand von der Strecke steigt das Land an ... (Streckendatei)
    randAnstiegBis: U.gelaende.randAnstiegBis,  // ... bis hier ... (Streckendatei)
    randHoehe: U.gelaende.randHoehe,  // ... um so viele Meter (Talflanken, liegen im Dunst) (Streckendatei)
    seed: Z.gelaende,  // Zufallszahl für Hügel (gleich = gleiches Gelände) (Streckendatei)
    // M10b.2: Böschung neben der Strasse und am Wasser (Streckendatei, umgebung.boeschung; fehlt = wie bis 0.10b.1):
    // { schulter: flache Schulter nach dem Bankett (m), steigung: so steil fällt/steigt der Hang höchstens (0.3 = ca. 17°),
    //   weich: über so viele Meter wird der Hang weich angesetzt (kein Grat), reichweite: so weit von der Strasse gilt es }
    boeschung: U.boeschung || null,
  },

  // --- Felswand / Abhang ----------------------------------------------
  felswand: {
    hoehe: 13,                 // Höhe der Felswand über der Strasse
    abstand: 5.2,              // Wandfuss: Abstand von der Strassenmitte
    talBoden: 6,               // Höhe des Talbodens unter dem Abhang
    abhangStart: 7.5,          // ab diesem Abstand fällt der Hang ab
    // M3a.3: Gelände am Wandfuss (zwischen Bankett und Wand) und hinter der Wand ohne Gras
    fussFarben: true,          // false = wie früher (Wiese schaut am Wandfuss hervor)
    fussBreite: [18, 26],      // so weit neben der Strassenmitte (Meter) ist es Erde/Geröll, danach weicher Übergang
    fussGeroell: '#736e66',    // Farbe der Geröll-Flecken (dazu farben.erde und dunkler Fels)
    // M5a.1: Bäume, Büsche, Steine usw. nicht im Fels. Ein Objekt steht im Fels, wenn die Felsfläche an seinem
    // Stamm höher ist als das Gelände (plus diese Toleranz in Metern; hinter der Wand am Berg ist das Gelände höher).
    imFelsToleranz: 0.05,
  },

  // --- Sprites (Bäume, Steine) ----------------------------------------
  sprites: {
    seed: Z.sprites,  // Zufallszahl für die Platzierung (gleich = gleiche Welt) (Streckendatei)
    tannenProKm: N.sprites.tannenProKm,  // Versuche pro km Strecke (wie viele stehen bleiben, hängt vom Abschnitt ab) (Streckendatei)
    laubProKm: N.sprites.laubProKm,  // (Streckendatei)
    steineProKm: N.sprites.steineProKm,  // (Streckendatei)
    breite: 230,               // so weit links und rechts der Strasse stehen Sprites (Meter)
    verteilung: 1.8,           // > 1 = nahe der Strasse dichter, weiter weg dünner
    mindestAbstand: N.sprites.mindestAbstand ?? 9, // so nah dürfen Objekte an die Strassenmitte (M10b.1: Streckendatei darf ändern)
    waldAbstand: N.sprites.waldAbstand ?? 7.5,      // im Waldstück dürfen Bäume näher ran (M10b.1: Streckendatei darf ändern)
    einzelNah: N.sprites.einzelNah,  // M11b.1: Chance einzelner Tannen nahe der Strasse ausserhalb der Waldstücke (fehlt = 0.32, Streckendatei)
    einzelFern: N.sprites.einzelFern, // ... und weiter weg (fehlt = 0.06); kleiner = Tannen stehen in Gruppen
    gruppe: N.sprites.gruppe,         // M11b.1: [von, bis] Tannen je Gruppe um jede gewürfelte Tanne (fehlt = keine Gruppen, Streckendatei)
    gruppeRadius: N.sprites.gruppeRadius ?? 8, // ... in diesem Umkreis (Meter, dazu 2.5 m Mindestabstand)
    tannenHoehe: N.sprites.tannenHoehe ?? [8, 15], // Höhe von bis (Meter; M16a: Streckendatei darf ändern, z. B. Kakteen)
    laubHoehe: N.sprites.laubHoehe ?? [7, 11],
    steinHoehe: [0.8, 2.2],
    helligkeit: 1.0,           // Helligkeit der Sprites
  },

  // --- Tageszeiten (M13a, js/tageszeit.js) --------------------------------
  // Farben, Licht, Nebel, Berge und Schatten je Zeit stehen in der Streckendatei (tageszeiten).
  tageszeit: {
    zeiten: ['morgen', 'tag', 'abend', 'nacht'], // Reihenfolge im Menü (M13b: Mondnacht)
    zeichen: { morgen: '#9fd0e8', tag: '#ffd84a', abend: '#ff9a4e', nacht: '#8f9ae0' }, // Farbe des Kürzels bei den Bestzeiten
    // Sonne und Wolken je Zeit (js/himmel.js; je Strecke überschreibbar im Satz unter "himmel"): sonneGrad = Grösse der Scheibe (Grad)
    himmel: {
      morgen: { sonneGrad: 4.6, sonneMitte: '#fffdf0', sonneRand: '#fff0c0', hof: '#fff4d2', hofStaerke: 0.9, wolkeHell: '#fbf4e8', wolkeDunkel: '#b4c4d2' },
      tag: { sonneGrad: 3.6, sonneMitte: '#ffffff', sonneRand: '#fff6cc', hof: '#fffbe0', hofStaerke: 0.7, wolkeHell: '#ffffff', wolkeDunkel: '#b8cbe0' },
      abend: { sonneGrad: 6.4, sonneMitte: '#fff0b8', sonneRand: '#ffc061', hof: '#ff9a58', hofStaerke: 0.95, wolkeHell: '#ffb08c', wolkeDunkel: '#7d5a8e' },
      // M13b: mond = Mond statt Sonne (Mitte = helle Fläche, Rand = Krater), sterne = Helligkeit der Sterne, nordlicht = Stärke (nur Finnland)
      nacht: { mond: true, sonneGrad: 5.4, sonneMitte: '#eef3ff', sonneRand: '#b4c2dc', hof: '#6f8cc8', hofStaerke: 0.55, wolkeHell: '#33456f', wolkeDunkel: '#1c2a4c', sterne: 1 },
    },
    nachtHell: 0.0045,         // M13c: DIE Schraube für die Dunkelheit der Nacht: kleiner = dunkler, 0.012 = deutlich heller (Boden, Strasse, Bäume, Wände; Himmel und Berge bleiben)
    nachthimmel: {             // M13b (js/nachthimmel.js)
      sterne: 1500,            // so viele Sterne rundherum
      funkeln: 0.12,           // so ein Anteil funkelt
      schnuppe: [20, 60],      // Sternschnuppe alle so viele Sekunden (von, bis) ...
      schnuppeDauer: 0.8,      // ... so lange zu sehen (Sekunden)
      nordlicht: { mitte: 75, breite: 250, hoehe: [7, 36], unten: '#3dffa0', oben: '#8a4dff' }, // Himmelsrichtung (Grad, 0 = Norden), Breite, Höhe (Grad), Farben
    },
    wolken: {
      anzahl: 13,              // so viele Wolken rund um den Himmel
      hoehe: [17, 44],         // Höhe über dem Horizont (Grad; die Gipfel der Alpen reichen bis 30)
      breite: [15, 32],        // Breite (Grad)
      dunst: 0.4,              // tiefe Wolken verschwimmen so stark (0..1) im Dunst
      tempo: 0.0012,           // ziehen sehr langsam (Bogenmass pro Sekunde: 0.07 Grad)
    },
    steine: { abend: { grau: 0.8, hell: 0.8 } }, // M13b: Steine und Felsbrocken je Zeit entfärben (0 = wie das Licht, 1 = ganz grau) und dämpfen
    fenster: { abend: { farbe: '#ffb04a', staerke: 1.6 }, nacht: { farbe: '#ffb04a', staerke: 1.9 } }, // leuchtende Fenster (js/fenster.js), je Zeit; fehlt = dunkel
    // Nebelbänke (js/nebelbaenke.js): strasseFrei = so weit (m) neben jeder Strasse kein Nebel (danach 14 m weicher Anfang)
    nebelbaenke: { raster: 9, strasseFrei: 12, sichtBis: 320 }, // sichtBis: so weit voraus bleibt jede Sichtlinie zur Strasse nebelfrei
  },

  // --- Scheinwerfer (M13b, js/scheinwerfer.js) ------------------------------
  // weit = Reichweite (Meter, dort ist es ganz dunkel; gut sehen kann man etwa zwei Drittel davon), breit = Breite des Kegels (grösser =
  // breiter), hoch = so weit leuchtet er nach oben, reflektor = so stark blitzen Schilder auf,
  // hell (seit M13c) = so hell wird die hellste Stelle auf dem Bildschirm, gegenüber derselben Stelle am Tag (0.6 = 60 %). Heller als am Tag
  // wird nie etwas, auch nicht bei 2: dafür sorgt der Deckel in js/scheinwerfer.js (nur Reflektoren und die Lampen selbst dürfen)
  scheinwerfer: {
    helligkeit: 1,             // DIE Schraube für alles Scheinwerferlicht: 0.8 = dunkler, 1.2 = heller (mal alle "hell" unten)
    fuelle: 4,                 // wie rasch das Licht vom Rand zur Mitte voll wird (mehr = gleichmässiger und weiter sichtbar, weniger = heller Fleck in der Mitte)
    ohneBatterie: {
      abblend: { weit: 60, breit: 1.0, hoch: 0.24, hell: 0.68, reflektor: 0.8 },
      fern: { weit: 104, breit: 0.85, hoch: 0.5, hell: 0.69, reflektor: 1 },   // (M13d: Fernlicht ca. 15 % dunkler; das Abblendlicht ist immer die Untergrenze)
    },
    mitBatterie: {
      abblend: { weit: 90, breit: 1.7, hoch: 0.36, hell: 0.76, reflektor: 1 },
      fern: { weit: 190, breit: 1.5, hoch: 0.7, hell: 0.78, reflektor: 1.2 },
    },
    staerke: { nacht: 1, morgen: 0.4, abend: 0.6, tag: 0 }, // so stark sieht man den Kegel je Tageszeit (0 = nur die Lampen leuchten)
    farbe: '#ffd27a',          // gelblich wie alte Halogenlampen (M13c; das Mondlicht ist kühl)
    stufen: 5,                 // so viele Helligkeitsstufen (weniger = gröber, mehr Retro)
    raster: 0.6,               // so breit ist der gerasterte Rand zwischen zwei Stufen (0 = harte Kante, 1 = überall gerastert)
    ruecklicht: { farbe: '#ff1c0c', rueckfahrFarbe: '#fff0d8', schein: 0.07, bremse: 1.1, rueckfahr: 0.9, weit: 3.2, weitBremse: 5.6 }, // Schein am Boden hinter dem Auto (Stärke, Meter)
    flamme: 0.8,               // ... so stark beleuchtet eine Auspuffflamme den Boden
    // Lampen am Auto (js/lampen3d.js): nachtAus = Helligkeit der Gläser nachts ohne Licht, hinten = Rücklicht bei Licht an; glut/hof =
    // Leuchten und Grösse des Hofs (Meter) für [Scheinwerfer, Batterie, Rücklicht, Bremslicht, Rückfahrlicht], am Tag und nachts
    lampen: {
      // (vorne = Farbe des Scheins, glasAn = Farbe der angezündeten Gläser, beide seit M13c gelblich)
      nachtAus: 0.18, hinten: '#d8281a', vorne: '#ffd98a', glasAn: '#ffe2a0', hintenGlut: '#ff2a14',
      glut: { tag: [0.8, 0.8, 0.12, 0.35, 0.3], nacht: [1, 1, 0.42, 1, 0.8] },
      hof: { tag: [0.07, 0.07, 0.04, 0.08, 0.06], nacht: [0.34, 0.38, 0.13, 0.36, 0.26] },
      farben: { gehaeuse: '#1c1e22', chrom: '#c9ced6', glas: '#aebfcb', glasHell: '#dfe9ee', buegel: '#26282d' }, // Lampenbatterie
    },
  },

  // --- Reflektoren (M13b, js/reflektoren.js): was im Scheinwerfer aufblitzt ---
  // Kachel (Name, oder Anfang mit *) -> Stärke 0..1; weit = so viel mal weiter als der Boden sichtbar, breit = mal Breite des Kegels
  reflektoren: {
    an: true, weit: 2.3, breit: 2.2, hell: 2.6,
    strassenrand: { chevron: 1, 'kehre*': 0.8, 'warn*': 0.8, 'km*': 0.6, 'tempo*': 0.8, reflOrange: 1, reflWeiss: 1, warnRuecken: 0, tempoRuecken: 0 },
    absperrungen: { chevron: 1, richtung: 1, verbot: 1, band: 1, stange: 0.8, brettRot: 0.8, reifenWeiss: 0.5 },
    startZiel: { bannerStart: 0.8, bannerZiel: 0.8, band: 0.8, stange: 0.7 },
    leben: { band: 0.8, stange: 0.7, warn: 1 },
    skigebiet: { 2: 1, 4: 0.7, 8: 0.8, 9: 0.35 }, // Felder: 2 Warnschild, 4 Kicker-Streifen, 8 Tor-Banner, 9 Fangzaun
    netz: 0.22,                // Fangnetze (gross, darum schwach)
  },

  // --- Nachtwelt (M13b, js/nachtwelt.js): steht nur nachts da, nie ein Hindernis ---
  nachtwelt: {
    // Reflektor-Pfosten: aussen in Kurven ab abGrad Grad Richtungsänderung auf fenster Meter, alle schritt Meter eine Stelle geprüft; nur wo im
    // Umkreis abstand noch nichts blitzt. neben = Meter neben dem Bankett. Rote stehen vor den Sperren im Kurveninnern (abstandRot)
    pfosten: { hoehe: 1.0, neben: 0.45, abGrad: 13, fenster: 40, schritt: 4, abstand: 13, abstandRot: 9, farbe: '#d8dade', band: '#17181b' },
    // Licht der festen Lampen auf Boden, Wänden und Leuten (Farbe, Helligkeit; seit M13c 1 = etwa so hell wie am Tag, darüber geht es nie): warm = Dorflampen, Zeitnahme, Stationen; fackel; flut = Pisten
    licht: { warm: ['#ffb866', 0.9], fackel: ['#ff8a32', 1.0], flut: ['#cfe0ff', 0.2] },
    karte: { feld: 1.2, max: 1024, sichtbar: 420 }, // Lichtkarte: so gross ist ein Feld (Meter), höchstens so viele Felder je Seite (dann werden sie grösser), sichtbar bis so viele Meter
    dorf: { radius: 11, hoch: 3.3 },   // Dorflampe an der Hausecke: Lichtfleck (m), Höhe; fensterRadius = Schein vor den Fenstern
    fensterRadius: 5,
    bogen: { radius: 13 }, container: { radius: 8 }, zelt: { radius: 6 }, station: { radius: 14 },
    fackeln: { anteil: 0.22, radius: 5.5, abstand: 2.2 }, // so ein Anteil der Zuschauer hat eine Fackel (nie näher beieinander als abstand)
    // Flutlicht nur an den Skipisten: Masten alle abstand Meter, abwechselnd links und rechts, frei = so weit (m) weg von jeder Strasse;
    // strasseFrei = von .. bis Meter neben der Strassenmitte wird das Flutlicht ausgeblendet (die Rallyestrasse bleibt dunkel)
    // fernDunkler (M13c) = so viel schwächer sieht man die beleuchtete Piste aus der Ferne (0 = gleich, 1 = gar nicht mehr)
    flut: { abstand: 38, hoch: 9, neben: 2.5, radius: 24, frei: 24, strasseFrei: [13, 24], fernDunkler: 0.7 },
    augen: { weit: 2.4, breit: 1.8, farbe: '#d8ffc8' }, // Tieraugen blitzen so viel weiter als der Boden sichtbar ist
    // Staub bzw. Schneeflocken im Lichtkegel: Anzahl, Farbe, Helligkeit, halbe Kantenlängen des Würfels ums Auto (m), Wind (m/s), Grösse (m); vor = Mitte so weit vor dem Auto
    flusen: {
      an: true, vor: 13,
      staub: { anzahl: 110, farbe: '#d8c8a8', hell: 0.35, box: [15, 3, 15], wind: [0.25, 0.05, 0.1], gross: 0.028 },
      schnee: { anzahl: 420, farbe: '#ffffff', hell: 0.8, box: [17, 4, 17], wind: [0.5, -0.55, 0.3], gross: 0.045 },
    },
    schein: { dorf: 0.55, bogen: 0.6, container: 0.35, zelt: 0.4, station: 0.7, flut: 0.75, fackel: 0.5, gondel: 0.3 }, // Hof um die Lampen (Meter; Lichterketten: dorf.girlande.schein)
  },

  // --- 3D-Bäume (M13a, js/baeume3d.js) ------------------------------------
  // Nur das Aussehen: Standorte, Höhe und Breite kommen weiter aus "sprites" (und der Streckendatei).
  baeume3d: {
    wuerfel: 0.35,             // M13a.1: Kantenlänge eines Würfels aus der Nähe (Meter; kleiner = feiner, viel mehr Dreiecke)
    groessen: [6, 8.7, 12.5],  // Grössenklassen (Baumhöhe in Metern): je Klasse eigene Formen, so bleiben die Würfel überall etwa gleich gross
    aufrufe: [4, 3, 2, 1, 2],  // Zeichenaufrufe je Stufe (mehr = weniger Verschnitt: in einem Aufruf rechnet jeder Baum mit so vielen Dreiecken wie der grösste darin)
    wechsel: [48, 130, 300, 560], // ab so vielen Metern: Würfel doppelt, vierfach so gross, drei Blöcke, zwei Blöcke (grösser = schöner und langsamer)
    dreieckeZiel: 350000,      // mehr Baum-Dreiecke im Bild: die Grenzen rücken langsam näher, die erste zuerst ...
    faktorMin: 0.45,           // ... aber höchstens auf diesen Anteil
    ueberblenden: 4,           // ... so viele Meter davor und danach überblenden die Stufen gerastert (kein Aufploppen)
    max: [600, 3000, 9000, 9000, 12000], // höchstens so viele Bäume je Zeichenaufruf und Stufe im Bild (Speicher)
    zelle: 32,                 // Bäume in Zellen dieser Grösse (Meter): unsichtbare Zellen werden nicht gezeichnet
    randLuft: 4,               // Zellen erst so viele Meter ausserhalb des Bilds weglassen
    neuAb: 0.6, neuDreh: 0.99995, // Auswahl neu rechnen, wenn sich die Kamera so weit (m) bewegt oder gedreht (Kosinus) hat
    kontrast: [1.8, 0.85],     // so stark wirken Sonne und Umgebungslicht auf Bäume (mehr Unterschied Licht-/Schattenseite)
    kameraFrei: [0.6, 2.2],    // Kamera näher als so viele Meter an der Krone: Baum löst sich auf (ganz weg ... ganz da)
    ausreisser: 0.045,         // so ein Anteil der Bäume wäre gern gelblich oder dürr ...
    ausreisserAbstand: 26,     // ... aber nie zwei näher als so viele Meter beieinander (es bleiben etwa 1 von 30)
    // Farbfamilien: fünf Töne von dunkel (innen, unten) nach hell (aussen, oben). ausreisser = nur vereinzelt, duerr = kahle Form, hell = mal Helligkeit, stamm = eigene Stammfarben
    farben: {
      satt:      { toene: ['#173d22', '#235a2a', '#347a32', '#4f9a3a', '#74b844'] },
      blaugruen: { toene: ['#1d3f2c', '#28573f', '#3a7551', '#569565', '#78b275'] },
      oliv:      { toene: ['#33421a', '#4b5e22', '#69802c', '#8a9f3a', '#aabd4c'] },
      laubgruen: { toene: ['#2a4f1c', '#3c6b25', '#548a30', '#74aa3e', '#9ccb55'] },
      birkengruen: { toene: ['#35592b', '#4a7538', '#669447', '#85b05a', '#aacb78'] },
      golden:    { toene: ['#8a6a1c', '#a8842a', '#c29f38', '#d8bb4a', '#ead75e'], ausreisser: true, hell: 0.8 },
      gelblich:  { toene: ['#42431d', '#5e5d28', '#7c7834', '#999145', '#b5aa5c'], ausreisser: true, hell: 0.9 },
      silber:    { toene: ['#434d34', '#5b6847', '#79875f', '#98a57c', '#bbc69e'] }, // M16a: Olivenlaub
      silberdunkel: { toene: ['#3b4630', '#515f3f', '#6c7a50', '#89976a', '#a9b588'] },
      kaktus:    { toene: ['#2c4a26', '#3e6632', '#548240', '#71a052', '#97be6c'] },
      kaktusblau: { toene: ['#2f4c3c', '#42684f', '#588566', '#74a27e', '#9ac29c'] },
      opuntie:   { toene: ['#46582a', '#617a38', '#7f9a48', '#9fb85c', '#c2d47c'] },
      duerr:     { toene: ['#4a382a', '#5f4a36', '#776049', '#8d775c', '#a08b6e'], ausreisser: true, duerr: true, stamm: ['#3a3129', '#685a4a'] },
    },
    arten: {
      // bau: nadel (Etagen), kiefer (flache Büschel) oder laub (runde Haufen); formen: so viele verschiedene Modelle je Grösse (dazu ein dürres);
      // breite: mal die Breite des alten Bildchens; etage: Höhe einer Etage (Anteil der Baumhöhe); einzug: so viel schmaler ist
      // eine Etage oben; stufung: > 1 = dicke Kanten, < 1 = dünne Teller; rand: so ausgefranst (Würfel); spitz: wie schnell der Baum nach oben schmaler wird; krone: [unten, Exponent] = Umriss für die Kamera;
      // familien: Farbfamilien mit Gewicht; stammFarben: dunkel, hell
      tanne: {
        bau: 'nadel', seed: 11, formen: 6, breite: 1.0, helligkeit: 1.3, etage: 0.135, einzug: 0.62, stufung: 1.4, kroneUnten: 0.13, spitz: 0.95, schief: 0.05, krone: [0.1, 0.95],
        familien: { satt: 5, blaugruen: 4, oliv: 2, gelblich: 1, duerr: 1 }, stammFarben: ['#3d2618', '#6b452c'],
      },
      fichte: {
        bau: 'nadel', seed: 17, formen: 6, breite: 0.92, helligkeit: 1.15, etage: 0.12, einzug: 0.6, stufung: 1.3, kroneUnten: 0.09, spitz: 0.85, schief: 0.04, krone: [0.07, 0.85],
        familien: { blaugruen: 6, satt: 4, oliv: 1.5, gelblich: 1, duerr: 1 }, stammFarben: ['#352a22', '#5e5046'],
      },
      // kiefer: haufen = so viele Büschel, hoch = halbe Dicke eines Büschels (Anteil der Baumbreite)
      kiefer: {
        bau: 'kiefer', seed: 13, formen: 5, breite: 1.0, helligkeit: 1.2, haufen: 7, hoch: 0.075, kroneUnten: 0.42, schief: 0.08, krone: [0.32, 0.3],
        familien: { blaugruen: 4, satt: 3, oliv: 4, gelblich: 1, duerr: 1 }, stammFarben: ['#5c3a2a', '#935c3e'],
      },
      // schnee: so ein Anteil der nach oben offenen Würfel ist weiss oder hellblau
      schneetanne: {
        bau: 'nadel', seed: 23, formen: 6, breite: 1.0, helligkeit: 0.95, etage: 0.15, einzug: 0.75, stufung: 1.5, rand: 0.6, kroneUnten: 0.12, spitz: 0.95, schief: 0.05, krone: [0.1, 0.95], schnee: 0.95,
        familien: { blaugruen: 5, satt: 4, oliv: 1, gelblich: 1, duerr: 1 }, stammFarben: ['#3a2618', '#6a4a34'], schneeFarben: ['#bcd2ec', '#ffffff'],
      },
      // bau: laub (runde Haufen): haufen/haufenR/haufenHoch/streuung = Anzahl, Radius, Form und Abstand der Haufen, rauh = so
      // unregelmässig ist ihr Rand, stammBis = so hoch geht der Stamm, fleck = Farbe der dunklen Flecken (nur Birke)
      laub: {
        bau: 'laub', seed: 31, formen: 6, breite: 1.0, helligkeit: 1.2, haufen: 9, haufenR: 0.27, haufenHoch: 0.66, streuung: 0.25, rauh: 0.5, kroneUnten: 0.25, stammBis: 0.55, schief: 0.05, krone: [0.22, 0.4],
        familien: { laubgruen: 5, satt: 3, oliv: 3, golden: 1.4, duerr: 0.6 }, stammFarben: ['#46301f', '#7a5a3e'],
      },
      birke: {
        bau: 'laub', seed: 43, formen: 6, breite: 0.94, helligkeit: 1.15, haufen: 10, haufenR: 0.185, haufenHoch: 0.72, streuung: 0.29, rauh: 0.6, kroneUnten: 0.34, stammBis: 0.82, schief: 0.1, krone: [0.3, 0.45],
        familien: { birkengruen: 5, laubgruen: 3, oliv: 2, golden: 1.4, duerr: 0.6 }, stammFarben: ['#d9d6cc', '#fffdf6'], fleck: '#2b2723',
      },
      // M16a (Sierra Seca): Olivenbaum (breite, silbrige Krone auf kurzem, dickem Stamm), Säulenkaktus, Feigenkaktus (fleck = Früchte)
      olive: {
        bau: 'laub', seed: 61, formen: 6, breite: 1.0, helligkeit: 1.2, haufen: 9, haufenR: 0.23, haufenHoch: 0.62, streuung: 0.29, rauh: 0.75, kroneUnten: 0.3, stammBis: 0.5, schief: 0.1, krone: [0.26, 0.35],
        familien: { silber: 6, silberdunkel: 4, duerr: 1.2 }, stammFarben: ['#4c3c2e', '#86705a'],
      },
      kaktus: {
        bau: 'kaktus', seed: 71, formen: 7, breite: 0.86, helligkeit: 1.15, kroneUnten: 0, schief: 0, krone: [0, 0.1],
        familien: { kaktus: 5, kaktusblau: 3, duerr: 0.5 }, stammFarben: ['#5a4634', '#8a7050'],
      },
      opuntie: {
        bau: 'opuntie', seed: 73, formen: 6, breite: 1.35, helligkeit: 1.15, kroneUnten: 0, schief: 0, krone: [0, 0.2],
        familien: { kaktus: 4, opuntie: 5, duerr: 0.5 }, stammFarben: ['#6a5238', '#947650'], fleck: '#c83a3c',
      },
    },
  },

  // --- Unterholz (M10b.1, nur mit deko.unterholz, js/sprites.js): Farn, Heide, Stümpfe, Totholz, Findlinge, Schilf ---
  // Ohne Kollision (wie die Büsche). Werte der Strecke: natur.unterholz (fehlt = diese hier)
  unterholz: {
    mindestAbstand: 6.2,       // so nah an die Strassenmitte (Schotter 3.1 + Bankett 2 = 5.1 m)
    randSchritt: [4, 9],       // Band am Strassenrand: alle so viele Meter je Seite eine Gruppe (1-3 Stück) ...
    randLat: [6.5, 10],        // ... so weit neben der Mitte (zwischen Bankett und Waldrand)
    waldProKm: 900,            // Waldboden: Versuche pro km (nur wo Wald steht)
    waldLat: [10, 70],         // ... so weit neben der Strasse
    schilfAbstand: 1.6,        // Schilf am Seeufer: alle so viele Meter ein Büschel
    ...(N.unterholz || {}),
  },

  // --- Büsche, Jungtannen, Grasbüschel (Meilenstein 2b) -----------------
  // Reine Deko ohne Kollision (man fährt "drüber"), darum ändern sie nichts an den Abkürzungen.
  // Eigener seed: die Bäume und Steine von oben bleiben genau gleich.
  buesche: {
    an: N.buesche.an ?? true,  // false = keine Büsche, Jungtannen und Grasbüschel (M11a: Streckendatei natur.buesche.an, Gletscher aus)
    seed: Z.buesche,  // Zufallszahl (gleich = gleiche Büsche) (Streckendatei)
    mindestAbstand: 6,         // so nah dürfen sie an die Strassenmitte (Bankett endet bei 5.5)
    hoehe: [0.6, 1.2],         // Büsche: Höhe von bis (Meter)
    grasHoehe: [0.45, 0.85],   // hohe Gras-/Blumenbüschel
    jungHoehe: [1.1, 1.9],     // Jungtannen (unter 2 m, darum ohne Kollision)
    jungAbstand: 9,            // Jungtannen erst ab so vielen Metern neben der Strassenmitte (verdecken keine Schilder)
    randGruppenProKm: 70,      // Gruppen von Büschen am Strassenrand (Versuche pro km)
    gruppe: [2, 4],            // ... so viele Büsche pro Gruppe
    gruppeRadius: 2.2,         // ... so weit verstreut (Meter)
    randBreite: [6.5, 14],     // ... so weit neben der Strassenmitte
    zaunProKm: 90,             // Büsche hinter Zäunen und Leitplanken (Versuche pro km, nur wo welche stehen)
    waldrandProKm: 900,        // Büsche und Jungtannen am Waldrand (Versuche pro km)
    wieseProKm: 260,           // vereinzelte Büsche und Grasbüschel auf den Wiesen (Versuche pro km)
    breite: 140,               // Waldrand und Wiese: so weit neben der Strasse (Meter)
    verteilung: 1.6,           // > 1 = nahe der Strasse dichter
    blueten: N.buesche.blueten,  // so ein Anteil der Büsche blüht (rosa Alpenrosen) (Streckendatei)
    beeren: N.buesche.beeren,  // ... so ein Anteil sind Heidelbeer-Sträucher (Streckendatei)
    abstandKuh: 1.8,           // so weit weg von Kühen
    maxSteil: 0.6,             // nicht an steileren Hängen (0.6 = 60 %, dort ist Fels)
  },

  // --- Wald in der Ferne (Meilenstein 2b) --------------------------------
  // Hinter der Sprite-Reichweite (sprites.breite = 230 m) war das Gelände kahl. Jetzt:
  // 1. Geländefarbe nach denselben Waldstücken wie nahe der Strasse (kostet nichts beim Zeichnen)
  // 2. eine dünne Schicht grosser Tannen zwischen ca. 200 und 700 m (ein Zeichenaufruf)
  fernwald: {
    faerben: U.fernwald.faerben ?? true, // false = Gelände in der Ferne wie früher (nur Gras/Fels) (Streckendatei, M11a.1: Gletscher ohne Wald)
    farbeAb: [140, 230],       // ab so vielen Metern neben der Strasse wird eingefärbt, voll ab dem zweiten Wert
    dichteAb: [250, 600],      // Talflanken: ab hier wird der Wald dichter als an der Strasse, ab dem zweiten Wert normal
                               // (an der Strasse gilt die Baumdichte des Abschnitts, z. B. im Tal nur 35 %)
    waldFarbe: U.fernwald.waldFarbe,  // Tannengrün der Waldstücke ... (Streckendatei)
    waldDunkel: U.fernwald.waldDunkel,  // ... mit dunkleren Flecken (Kronen) (Streckendatei)
    waldStaerke: 1.0,          // wie stark der Wald die Grasfarbe ersetzt (0..1)
    wiesenFarbe: U.fernwald.wiesenFarbe,  // offene Wiese in der Ferne: etwas heller (Streckendatei)
    wiesenStaerke: 0.35,       // ... so stark (0 = wie früher)
    geroellFarbe: U.fernwald.geroellFarbe,  // Geröllflecken an Hängen (Streckendatei)
    geroell: 0.74,             // Geröll, wo das Rauschen über diesem Wert liegt (höher = weniger Flecken)
    baeume: U.fernwald.baeume ?? true, // false = keine Fernbäume (Streckendatei, M11a.1: auf dem Gletscher wachsen keine Bäume)
    seed: Z.fernwald,  // Zufallszahl für die Fernbäume (Streckendatei)
    baeumeProKm: 6500,         // Versuche pro km Strecke (stehen bleiben nur die an Waldstellen)
    von: 195,                  // Fernbäume ab so vielen Metern neben der Strasse ...
    voll: 270,                 // ... voll dicht ab hier (weicher Übergang zu den nahen Bäumen)
    aus: 700,                  // ... ab hier werden sie weniger ...
    bis: 900,                  // ... und hier hören sie auf (dahinter nur noch die Geländefarbe)
    hoehe: [12, 22],           // Höhe (Meter), grösser als die nahen Tannen
    hang: 1.4,                 // an Hängen etwas mehr Bäume (1 = gleich wie flach)
    einsinken: 0.8,            // so tief stehen sie im Boden (das grobe Gelände weit weg ist ungenau)
    helligkeit: [0.7, 0.88],   // etwas dunkler als die nahen Bäume (Tiefe)
  },

  // --- Kühe (Meilenstein 2b) --------------------------------------------
  // Herden auf den eingezäunten Weiden im Tal und auf den Alpwiesen oben. Jede Kuh hat eine
  // zufällige Blickrichtung; gezeigt wird die Ansicht, die zum Winkel zur Kamera passt (8 Ansichten).
  kuehe: {
    an: true,                  // false = keine Kühe
    seed: Z.kuehe,  // Zufallszahl (gleich = gleiche Kühe an gleicher Stelle; Streckendatei)
    anzahl: N.kuehe.anzahl,  // so viele Kühe insgesamt (ungefähr; passen nicht alle hin, sind es weniger) (Streckendatei)
    herde: [2, 6],             // Herdengrösse von bis
    einzeln: N.kuehe.einzeln,  // dazu so viele Einzeltiere (Streckendatei)
    anteilTal: N.kuehe.anteilTal,  // so ein Anteil der Kühe steht auf den Weiden im Tal (Rest auf den Alpwiesen) (Streckendatei)
    alpAb: N.kuehe.alpAb,  // Alpwiese: Strasse höher als so viele Meter über dem Start ... (Streckendatei)
    alpBreite: N.kuehe.alpBreite,  // ... Kühe so weit neben der Strasse (mehr als 45 m kommt man mit dem Auto nicht hin) (Streckendatei)
    passBei: N.kuehe.passBei,  // nahe dieser Stelle (Passhöhe, Streckenmeter) steht sicher eine Herde auf der Alpwiese (Streckendatei)
    weideTiefe: [3, 25],       // Weide hinter einem Zaun: so weit hinter dem Zaun
    abstandStrasse: 8,         // nie näher an die Strassenmitte (auch nicht an eine andere Kehre)
    abstandZaun: 3.5,          // so weit weg von Zaun, Leitplanke und Schildern (nicht in die Pfosten)
    abstandTor: 5,             // so weit weg von einem Weidetor (die Durchfahrt bleibt frei) ...
    torTiefe: 20,              // ... und hinter dem Tor bleibt so ein langer Weg ins Feld frei
    abstandBaum: 2.5,          // so weit weg von Bäumen, Steinen, Sperren
    abstandKuh: 2.4,           // Kühe untereinander (Mitte zu Mitte)
    herdeRadius: [4, 12],      // eine Herde verteilt sich so weit um ihre Mitte (mehr Tiere = weiter)
    herdenAbstand: 45,         // zwei Herden stehen mindestens so weit auseinander (Mitte zu Mitte)
    sichtVersuche: 4,          // pro Herde so viele Plätze auswürfeln, genommen wird der mit der freiesten Sicht von der Strasse
    maxSteigung: 0.2,          // nur wo das Gelände flach ist (0.2 = 20 %)
    maxWald: 0.25,             // nur wo kein Wald ist (0..1)
    pufferNichtSchneiden: 20,  // Innenseite der gesperrten Kurven (sVon–sBis plus so viele Meter) bleibt frei
    pufferSchneiden: 50,       // ... und der freien Kurven (lange Abkürzungen kommen erst ca. 50 m danach zurück)
    posen: [0.45, 0.35, 0.2],  // Anteil stehend, grasend (Kopf unten), liegend (wiederkäuend)
    gleicheRichtung: 0.5,      // so oft schaut eine Kuh ungefähr in dieselbe Richtung wie ihre Herde
    groesse: [0.92, 1.06],     // Grösse (1 = 1.4 m hoch, 2.4 m lang)
    radius: 0.95,              // Kollision: Kreis um den Körper (Meter) ...
    radiusLiegend: 0.75,       // ... bei liegenden Kühen
    zusatzHerden: N.kuehe.zusatzHerden, // M3c: zusätzliche Herden beim Start und beim Ziel (Streckendatei)
  },

  berge: U.berge,             // Hintergrundberge (Anzahl, Abstand, Höhe, Schnee): Streckendatei (umgebung.berge)

  // --- Fahrphysik -----------------------------------------------------
  auto: {
    name: 'Audan Quarto',     // Anzeigename (Id und Fahrprofil heissen weiter rt4)
    // Antrieb und Schalten: siehe "getriebe" weiter unten
    luftwiderstand: 3.25,      // Bremsung durch die Luft bei 190 km/h (m/s²), wächst mit dem Tempo im Quadrat.
                               // Zusammen mit dem 5. Gang ergibt das das Höchsttempo (weich, kein harter Anschlag)
    motorbremse: 0.35,         // Abbremsen ohne Gas (m/s², Mittelwert; je nach Gang und Drehzahl mehr oder weniger)
    bremse: 10,                // Bremskraft (m/s²)
    rueckwaertsTempo: 6,       // max. Tempo rückwärts (m/s); auf Asphalt mal untergrund.asphalt.rueckwaertsMax (M5a.1)
    rueckwaertsBeschl: 3,      // Beschleunigung rückwärts (m/s²)
    // wie stark Steigung/Gefälle wirkt (1 = voll, 0 = gar nicht). M11b: mal dem Hangabtrieb der Strecke (Streckendatei
    // "hangabtrieb", fehlt = 1: Alpen und Finnland unverändert; Skigebiet stärker, damit die Autos am Hang kämpfen)
    steigungsFaktor: 0.45 * (S.hangabtrieb ?? 1),

    radstand: 2.52,            // Abstand Vorder- zu Hinterachse
    schwerpunktVorne: 0.48,    // Anteil Radstand vom Schwerpunkt bis Vorderachse (0..1)
    traegheit: 2.3,            // Drehträgheit. Höher = Auto dreht träger (schwerer)

    lenkwinkelLangsam: 32,     // max. Lenkwinkel im Stand (Grad)
    lenkwinkelSchnell: 4.5,    // max. Lenkwinkel bei Referenztempo (Grad)
    lenkReferenzTempo: 45,     // ab diesem Tempo (m/s) gilt lenkwinkelSchnell
    lenkwinkelStand: 48,       // max. Lenkwinkel im Schritttempo, z. B. nach einem Aufprall (Grad, 0 = aus)
    lenkStandBisTempo: 8,      // bis zu diesem Tempo (m/s, 8 = ca. 30 km/h) läuft der Extra-Einschlag weich aus;
                               // voll gilt er bis zu einem Viertel davon (2 m/s = ca. 7 km/h)

    gripVorne: 1.0,            // Haftung Vorderachse (etwas weniger = Auto schiebt eher)
    gripHinten: 1.12,          // Haftung Hinterachse
    reifenSteifigkeit: 9,      // wie schnell die Reifen Seitenkraft aufbauen
    handbremseGrip: 0.8,       // Reibung der blockierten Hinterräder (seitlich halten sie kaum)
    handbremseBremse: 3.5,     // Bremswirkung der Handbremse gleich nach dem Ziehen (m/s²): kurz ziehen kostet wenig Tempo
    handbremseBremseLang: 5, // M3a.2: ... und lange gehalten (m/s², in jede Rutschrichtung; mal Grip: auf Schotter etwas weniger)
    handbremseAufbau: 1.2,     // M3a.2: nach so vielen Sekunden Halten gilt handbremseBremseLang und handbremseAntrieb voll
    handbremseAntrieb: 0.3,    // M3a.2: so viel vom Antrieb kommt bei lange gehaltener Handbremse noch an (1 = alles, vorher so)
    gasImDrift: 0.12,          // Gas im Drift lockert das Heck etwas (0 = aus)
    stabilitaet: 5,            // zieht das Auto aus dem Drift zurück gerade. 0 = aus, höher = braver
    stabilitaetRueckkehr: 2.5, // wie schnell die Stabilität nach der Handbremse zurückkommt
    // Geradeauslauf (M3a.2): nach dem Loslassen der Lenkung findet das Auto schnell wieder geradeaus,
    // solange es nicht rutscht. Einlenken und Kurvenfahrt bleiben wie vorher.
    geradeauslauf: {
      gier: 8,                 // so schnell (1/s) hört das Auto auf nachzudrehen. 0 = aus (wie vor M3a.2)
      schwimm: 4,              // so schnell (1/s) dreht die Fahrtrichtung zur Blickrichtung (seitliches Schieben weg)
      lenkBis: 0.15,           // wirkt voll bei gerader Lenkung, ab so viel Lenkung (0..1) gar nicht mehr
      rutschAb: 8,             // ab diesem Schwimmwinkel (Grad) wird die Hilfe schwächer ...
      rutschBis: 15,           // ... ab diesem ist sie aus: das Auto rutscht, es soll weiter schieben (Drift)
    },
    // Dreher (M3a.2): rutscht das Auto schneller als abSeit (m/s) seitwärts, rutscht es mit der Reibung der Reifen
    // weich aus statt schlagartig zu stehen; das Drehen wird dabei höchstens mit drehBremse (rad/s²) gebremst
    dreher: { abSeit: 1.5, drehBremse: 4 },
    // --- Seit M8a (Fahrprofile): neue Werte, hier neutral (= Verhalten wie vor M8a, Profil "prototyp"); ein Auto mit
    // eigenem Fahrgefühl setzt sie in "fahrprofile" weiter unten ---
    lastVorneAnteil: 0.5,      // Anteil des Gewichts auf der Vorderachse (0.5 = gleich). Mehr = vorne mehr Haftung, hinten weniger
    gewichtstransfer: 0,       // Gewichtsverlagerung längs: Bremsen = mehr Last vorne, Gas = mehr hinten (0 = aus, 0.35 = deutlich)
    gewichtstransferGlaettung: 0.1, // ... so weich (Sekunden) folgt die Verlagerung der Beschleunigung (kein Zittern)
    heckJeBelag: { schotter: 1, wiesenweg: 1, schnee: 1, eis: 1 }, // Haftung hinten zusätzlich mal diesem Wert, je Belag (1 = wie bisher)
    vorneJeBelag: { schotter: 1, wiesenweg: 1, schnee: 1, eis: 1 }, // M8b: Haftung vorne zusätzlich mal diesem Wert, je Belag (1 = wie bisher;
                               // fehlt ein Belag, gilt 1. Asphalt, Bankett und Gras bewusst nicht: sonst lohnen Abkürzungen)
    schotterGrip: 1,           // M10b.1: Griff (vorne und hinten) nur auf Schotter mal diesem Wert; 1 = wie bisher (alle Autos ausser Escorta)
    schotterHeck: 1,           // M10b.2: auf Schotter lockern Gas im Drift und der Schub hinten das Heck nur zu diesem Anteil; 1 = wie bisher
    schotterTraktion: 1,       // M10b.2: Traktion (Haftung beim Beschleunigen) nur auf Schotter mal diesem Wert; 1 = wie bisher
    schotterStabil: 1,         // M10b.2: auf Schotter fängt sich das Auto im Drift mit dieser Stabilität (mal stabilitaet); 1 = wie bisher
    schneeGrip: 1,             // M11a: wie schotterGrip, aber nur auf Schnee: Griff vorne/hinten und Traktion mal diesem Wert
    eisGrip: 1,                // M11a: ... nur auf Eis (1 = keine Rechnung). Schotter-Werte gelten auf Schnee/Eis NICHT
  },

  // --- Getriebe und Motor (Meilenstein 1.2) ----------------------------
  // Automatik, die sich wie ein Handschalter mit kurzer Schaltpause anfühlt.
  // Schaltgefühl anpassen: schaltDauerHoch/-Runter, Schaltpunkte (hoch.../runter...),
  // Drehmomentkurve (drehmoment) und Schub je Gang (zugkraft).
  getriebe: {
    modus: 'automatik',        // 'automatik' (später evtl. 'manuell' mit Tasten)
    gaenge: [48, 82, 118, 156, 195], // Tempo (km/h) bei nennDrehzahl im 1. bis 5. Gang
    nennDrehzahl: 7000,        // U/min, auf die sich "gaenge" bezieht
    leerlauf: 1000,            // U/min im Leerlauf
    standgas: 4500,            // im Stand mit Vollgas dreht der Motor bis hierhin (Kupplung schleift)
    kupplungDrehzahl: 3500,    // beim Anfahren im 1. Gang zählt mindestens dieses Drehmoment (kein lahmer Start)
    // Drehmomentkurve: [U/min, Anteil 0..1]. Unten schwach, 4000–6000 voll, oben leicht abfallend
    drehmoment: [[0, 0.45], [1000, 0.5], [2000, 0.55], [3000, 0.78], [4000, 1.0], [6000, 1.0], [7000, 0.85], [8000, 0.65]],
    zugkraft: [8.0, 6.55, 5.4, 4.45, 3.65], // Schub (m/s²) bei vollem Drehmoment im 1. bis 5. Gang. Höher = schneller
    traktion: 8.5,             // mehr Schub geht nicht auf den Boden (mal Grip: Asphalt 1.0, Bankett 0.85, Gras 0.62)
    schaltDauerHoch: 0.28,     // Schaltpause beim Hochschalten (Sekunden): kein Antrieb, das Auto rollt
    schaltDauerRunter: 0.18,   // Schaltpause beim Runterschalten (Sekunden)
    hochWenigGas: 4500,        // hochschalten bei dieser Drehzahl mit wenig Gas ...
    hochVollgas: 6900,         // ... und bei dieser mit Vollgas (dazwischen gemischt)
    runterWenigGas: 1800,      // runterschalten unter dieser Drehzahl ohne Gas ...
    runterVollgas: 2600,       // ... und unter dieser mit Vollgas
    runterBremsen: 3200,       // beim Bremsen schon unter dieser Drehzahl runterschalten
    runterReserve: 1.3,        // beim Runterschalten so viel über der Runterschalt-Drehzahl landen (sonst 2 Gänge runter)
    kickdownGas: 0.9,          // Kickdown: ab so viel Gas ...
    kickdownUnter: 4200,       // ... und unter dieser Drehzahl in einen tieferen Gang ...
    kickdownMax: 6500,         // ... wenn die Drehzahl dort unter diesem Wert bleibt
    gasGlattRauf: 0.1,         // Schaltpunkte folgen dem Gaspedal so schnell (Sekunden), wenn man mehr Gas gibt ...
    gasGlattRunter: 1.0,       // ... und so langsam, wenn man vom Gas geht (kein Hochschalten beim kurzen Lupfen)
    schaltSperre: 0.6,         // nach einem Schaltvorgang so lange (Sekunden) nicht wieder schalten
    leerlaufNach: 0.5,         // so lange (Sekunden) im Stand ohne Gas und Bremse, dann "N"
    motorbremseBezugGang: 3,   // in diesem Gang ...
    motorbremseBezugDrehzahl: 4000, // ... und bei dieser Drehzahl gilt auto.motorbremse genau
    drehzahlFolgen: 14,        // wie schnell die Drehzahl-Anzeige folgt (höher = direkter)
    drehzahlFolgenSchalten: 9, // ... während der Schaltpause (Nadel fällt sichtbar ab)
    // --- Seit M8a (Fahrprofile): neue Werte, hier neutral (= wie vor M8a, Profil "prototyp") ---
    zugkraftFaktor: 1,         // Schub aller Gänge mal diesem Wert (1 = wie "zugkraft")
    // Allrad: so viel mehr Schub geht je Belag auf den Boden (mal traktion; 1 = wie bisher). Eigentlich ein
    // Traktions-Faktor: über 1 = Allrad zieht besser, unter 1 = Hinterradantrieb (M8c, Fard Escorta) zieht schlechter
    allrad: { asphalt: 1, bankett: 1, gras: 1, schotter: 1, wiesenweg: 1, schnee: 1, eis: 1 },
    // Turbo: Ladedruck (0..1) baut sich mit Gas oberhalb "ab" in "aufbau" Sekunden auf und fällt ohne Gas in "abbau".
    // Schub mal (1 - verlust) + (verlust + mehr) x Ladedruck. Anti-Lag: in der Schaltpause und beim Gaswegnehmen über
    // antiLagAb fällt er höchstens auf antiLagMin. Der Motorton liest den Ladedruck (noch) nicht.
    turbo: { an: false, ab: 3000, aufbau: 0.35, abbau: 0.25, verlust: 0.12, mehr: 0.04, antiLagAb: 4000, antiLagMin: 0.7 },
  },

  // --- Fahrprofile (Meilenstein 8a, js/fahrprofil.js) ----------------------------------------------------
  // Die Werte in "auto" und "getriebe" oben sind die Referenz = Profil "prototyp" (Fahrverhalten bis 0.7b). Daran hängen
  // Pace-Notes-Stufen, Abkürzungs-Sperren und Testfahrer-Zeiten. Ein Profil überschreibt nur, was hier steht.
  // Auswahl: index.html?auto=prototyp oder ?auto=rt4 (Standard: rt4). Zum Ausprobieren: index.html?fahrlabor=1
  // M8c: Block "ton" je Profil: turboMal = Turbo-Pfeifen und Blow-off mal diesem Wert (0 = kein Turbo-Geräusch),
  // knallMal = Knall-Chance (Pops beim Gaswegnehmen) mal diesem Wert. Fehlt er, gilt 1 (= Ton wie 0.8b).
  // M8d: ton.motor = Motorklang des Autos: nur die Werte aus audio.motor (weiter unten), die vom Audan abweichen (der Audan
  // ist die Referenz, sein Block bleibt leer). Auch einzelne Werte in pop/klack ({ pop: { mitte: 3000 } }) und Listen
  // (knisternAnzahl: [2, 4]). Im Ton-Labor (ton-labor.html) live verstellen: FAHRPROFIL (TON) wählen, Feinschliff.
  // Die Garage (Menü AUTO) wählt das Auto und damit sein Profil; ?auto=<id> in der Adresse geht weiter (Tests).
  fahrprofile: {
    prototyp: { ton: { turboMal: 1, knallMal: 1, motor: {} } }, // keine Änderung (Referenz)
    // Audan Quarto (Id rt4): Traktions-Monster mit Allrad und Turbo. Viel Grip beim Beschleunigen (vor allem auf Schotter),
    // schiebt in schnellen Kurven eher über die Vorderräder, das Heck kommt mit der Handbremse oder beim Bremsen in der Kurve.
    rt4: {
      auto: {
        lastVorneAnteil: 0.555,  // frontlastig: vorne mehr Haftung, hinten weniger
        schwerpunktVorne: 0.46,  // Schwerpunkt weiter vorne (Prototyp 0.48): schiebt in schnellen Kurven eher über die Front
        traegheit: 2.5,          // schwerer, ruhiger Wagen (Prototyp 2.3)
        gewichtstransfer: 0.45,  // Bremsen in der Kurve = Heck kommt; Gas = Heck stabil, Front schiebt etwas (M8a: 0.35)
        gasImDrift: 0.07,        // Gas lockert das Heck im Drift weniger (Prototyp 0.12): Allrad zieht gerade
        heckJeBelag: { schotter: 1.15, wiesenweg: 1.25, schnee: 1.15, eis: 1.12 }, // Allrad hält das Heck auf Schotter und Wiesenweg besser (M8a: 1.1 / 1.15; M11a: auch Schnee/Eis)
        vorneJeBelag: { schotter: 1.06, wiesenweg: 1.06, schnee: 1.06, eis: 1.05 }, // M8b: Allrad zieht die Front auf losem Boden in die Kurve
        schneeGrip: 1.0, eisGrip: 1.0, // M11a: Schnee/Eis-Griff (Audan: Massstab, Allrad-Vorteil steckt in allrad/heckJeBelag)
                                 // (Asphalt, Bankett, Gras: kein Vorteil, sonst lohnen sich Abkürzungen)
      },
      getriebe: {
        allrad: { schotter: 1.2, wiesenweg: 1.15, schnee: 1.4, eis: 1.35 }, // mehr Traktion auf losem Untergrund (Gras und Bankett: kein Vorteil; M8a: 1.15 / 1.1; M11a: Schnee/Eis)
        zugkraftFaktor: 0.99,    // Schub 1 % weniger: Anfahren auf Asphalt bleibt wie beim Prototyp (der Turbo gibt voll 4 % mehr)
        turbo: { an: true },     // dezenter Turbo (Werte siehe getriebe.turbo oben)
      },
      // M8g: Tacho je Auto (Stil aus hud.tachoStile). Skala nach Messung: Begrenzer 6850/min -> bis 8000 (mind. 8 % darüber),
      // rot ab 6500 (500 unter dem Begrenzer, auf 500 gerundet); Tempo bis 200 km/h, 130 mph. TACHO = KLASSISCH: hud.tacho (8, rot ab 7)
      // Schaltlicht (nur Anzeige): an ab 95 % der Vollgas-Schaltdrehzahl (6900 -> 6550), blinkt ab 250 unter dem Begrenzer
      tacho: { stil: 'audan', drehzahlMax: 8, drehzahlRotAb: 6.5, tempoMax: 200, tempoMaxMph: 130, schaltlicht: { an: 6550, blinken: 6600 }, lader: 'turbo' },
      ton: { turboMal: 1, knallMal: 1, motor: {} }, // M8c: Ton wie 0.8b; M8d: Motorklang = Referenz (audio.motor)
    },
    // Lanza Delto (Id delto, M8c): wendig, griffig, kurzer Radstand. Leichter und kürzer als der Audan, direkter in der
    // Lenkung, neutral (schiebt nicht über die Front), Allrad-Traktion auf Schotter und Wiesenweg, dezenter Turbo,
    // etwas weniger Höchsttempo. Messwerte und Kompromisse: STAND.md, Meilenstein 8c.
    delto: {
      auto: {
        radstand: 2.48,          // kurzer Radstand (Audan 2.52): dreht williger ein
        traegheit: 2.25,         // leichter als der Audan (2.5); 2.0 machte den Handbremsen-Drift zu wild (+37 %)
        schwerpunktVorne: 0.49,  // etwas weiter hinten als beim Prototyp (0.48): neutral (Audan 0.46 = schiebt)
        lastVorneAnteil: 0.53,   // kaum frontlastig (Audan 0.555): Lenkwinkel +7 % statt +17 %
        gewichtstransfer: 0.4,   // Heck kommt beim Bremsen in der Kurve (+3.2°) ...
        stabilitaet: 7.5,        // ... und wird schnell wieder gefangen (Prototyp 5; sonst kam der flotte Testfahrer bei
                                 // 694 m beim harten Bremsen mit 130 km/h quer)
        vorneJeBelag: { schotter: 1.06, wiesenweg: 1.08, schnee: 1.06, eis: 1.05 }, // Allrad zieht die Front auf losem Boden in die Kurve
        heckJeBelag: { schotter: 1.12, wiesenweg: 1.22, schnee: 1.12, eis: 1.1 },  // ... und das Heck hält mit (sonst rutscht hinten zuerst)
        schneeGrip: 1.0, eisGrip: 1.0, // M11a: Schnee/Eis-Griff wie der Audan (Allrad-Vorteil steckt in allrad/heckJeBelag)
      },
      getriebe: {
        allrad: { schotter: 1.15, wiesenweg: 1.1, bankett: 0.9, schnee: 1.35, eis: 1.3 }, // Traktion auf losem Boden (M11a: Schnee/Eis); Bankett weniger, damit
                                 // es dort trotz mehr Schub keinen Vorteil gibt (Abkürzungen)
        zugkraftFaktor: 1.02,    // leichter = zieht kräftiger (0-100 km/h Asphalt 4 % schneller)
        gaenge: [48, 80, 112, 140, 166], // 4. und 5. Gang kürzer: Höchsttempo 5 % tiefer, oben herum zieht er weniger
                                 // (sonst wäre der Testfahrer schneller als mit dem Audan)
        turbo: { an: true, aufbau: 0.4 }, // dezenter Turbo, baut etwas langsamer auf als beim Audan (0.35 s)
      },
      // M8g: Tacho je Auto (Stil aus hud.tachoStile). Skala nach Messung: Begrenzer 6850/min -> bis 8000 (mind. 8 % darüber),
      // rot ab 6500 (500 unter dem Begrenzer, auf 500 gerundet); Tempo bis 200 km/h, 130 mph. TACHO = KLASSISCH: hud.tacho (8, rot ab 7)
      // Schaltlicht: drei Punkte füllen sich ab 5950 (blau, blau), rot ab 6550 (95 % von 6900), alle blinken ab 6600
      tacho: { stil: 'delto', drehzahlMax: 8, drehzahlRotAb: 6.5, tempoMax: 200, tempoMaxMph: 130, schaltlicht: { fuellenAb: 5950, an: 6550, blinken: 6600 }, lader: 'turbo' },
      ton: {
        turboMal: 1, knallMal: 1,
        // M8d: Motorklang 4-Zylinder-Turbo, höher und giftiger als der Audan (nur die Abweichungen von audio.motor)
        motor: {
          zuendFaktor: 2.0,      // 4 Zylinder: Grundton im Leerlauf ca. -20 % (Audan 2.5 = 5 Zylinder)
          hoechstTon: 540,       // dreht höher (Audan 480)
          tonKurve: 1.4,         // ruhigere Mitte, oben steiler (Audan 1.3)
          amTiefe: 0.28,         // weniger Brabbeln als der Fünfzylinder (Audan 0.4)
          unter: 0.12,           // weniger tiefes Brummen (Audan 0.16)
          rauh: 0.27,            // Rauheit höher angesetzt (schärfer), dafür etwas weniger davon (Audan 0.3) ...
          rauhOberwelle: 7,      // ... um die 7. statt 6. Oberwelle
          bissHz: 2800,          // Biss höher ...
          bissDb: 5,             // ... gleich stark: giftiger, weil höher (Audan 2200 Hz / 5 dB; 7 dB machte ihn zu schrill)
          filterGas: 5000,       // unter Gas heller (Audan 4500)
          turboTonMin: 2530,     // Turbo-Pfeifen ca. 15 % höher ...
          turboTonMax: 5980,
          turboPegel: 0.04,      // ... und ca. 15 % lauter (bleibt unter dem Motor)
          pop: { mitte: 3000 },  // Pops härter und heller (Audan 2400 Hz)
        },
      },
    },
    // Fard Escorta (Id escorta, M8c): leichter Hinterrad-Drifter ohne Turbo. Das Heck kommt leicht (mit Gas, beim Lupfen,
    // beim Bremsen in der Kurve), lässt sich aber in rund einer Sekunde wieder einfangen; weniger Traktion auf losem
    // Boden, etwas weniger Leistung, kürzere Höchstgeschwindigkeit. Messwerte und Kompromisse: STAND.md, Meilenstein 8c.
    escorta: {
      auto: {
        radstand: 2.4,           // kurz (Audan 2.52)
        traegheit: 2.2,          // leicht (Prototyp 2.3); 2.0 machte den Handbremsen-Drift zu wild (+44 %)
        schwerpunktVorne: 0.5,   // Schwerpunkt in der Mitte: dreht leicht ein (Lenkwinkel -12 %)
        lastVorneAnteil: 0.5,    // Gewicht gleich verteilt
        gewichtstransfer: 0.6,   // Bremsen in der Kurve: das Heck kommt deutlich (+6.3°)
        gripHinten: 1.04,        // Heck hält weniger als beim Prototyp (1.12)
        gasImDrift: 0.22,        // Gas im Drift lockert das Heck mehr (Prototyp 0.12)
        stabilitaet: 4.5,        // Drift hält etwas länger (Prototyp 5), eingefangen in ca. 1 s
        antriebHinten: 1.12,     // Hinterradantrieb: Schub braucht hinten Haftung auf, das Heck schiebt unter Gas
                                 // (Vollgas in der Kurve +2.4° mehr Schwimmwinkel). Achtung: ab ca. 1.13 kippt es in einen
                                 // langen Drift (+5.9°), darunter ruhig – kleine Schritte! (0 = aus)
        heckJeBelag: { schotter: 1.15, wiesenweg: 1.25 }, // gleicht antriebHinten im Kreis auf losem Boden aus (sonst
                                 // Grenztempo Schotter -5 %, Wiesenweg -3 %); im Drift unter Gas bleibt das Heck locker
        schotterGrip: 1.08,        // M10b.1: Schotter-Spezialist: mehr Griff nur auf Schotter (nicht Asphalt/Wiese, nicht mehr Leistung);
                                 // M10b.2: 1.065 -> 1.08 (mit den drei Werten unten fährt er stabil genug, um ihn zu nutzen)
        schotterHeck: 0.5,         // M10b.2: auf Schotter lockern Gas im Drift und Schub hinten das Heck nur halb so stark
                                 // (bricht später und sanfter aus; bei digitalem Vollausschlag 3° statt 37° Schwimmwinkel)
        schotterStabil: 4,         // M10b.2: auf Schotter fängt er sich im Drift 4x so stark von selbst (ohne Gegenlenken)
        schotterTraktion: 1.05,    // M10b.2: auf Schotter 5 % mehr Traktion beim Beschleunigen (Räder drehen weniger durch)
        // M11a: Schnee/Eis – KEIN Schotter-Bonus (die vier schotter*-Werte gelten nur auf Schotter). Hinterrad: das Heck
        // hält auf Schnee/Eis nur normal (kein Ausgleich wie auf Schotter), Vortrieb bricht früher weg (allrad unten)
        heckJeBelag: { schotter: 1.15, wiesenweg: 1.25, schnee: 1.0, eis: 1.0 },
        schneeGrip: 1.0, eisGrip: 1.0,
      },
      getriebe: {
        allrad: { schotter: 0.95, wiesenweg: 0.9, schnee: 0.9, eis: 0.85 }, // unter 1 = Hinterrad: weniger Traktion auf losem Boden (M11a: Schnee/Eis)
        zugkraftFaktor: 0.92,    // etwas weniger Leistung (kein Turbo)
        gaenge: [48, 82, 118, 150, 168], // 4. und 5. Gang kürzer: Höchsttempo ca. 8 % tiefer
        turbo: { an: false },    // kein Turbo (auch kein Pfeifen und kein Blow-off im Ton, siehe ton)
      },
      // M8g: Tacho je Auto (Stil aus hud.tachoStile). Skala nach Messung: Begrenzer 6850/min -> bis 8000 (mind. 8 % darüber),
      // rot ab 6500 (500 unter dem Begrenzer, auf 500 gerundet); Tempo bis 200 km/h, 130 mph. TACHO = KLASSISCH: hud.tacho (8, rot ab 7)
      // Schaltlicht: an ab 6550 (95 % von 6900), blinkt ab 6600; Sauger: keine Ladedruck-Anzeige
      tacho: { stil: 'escorta', drehzahlMax: 8, drehzahlRotAb: 6.5, tempoMax: 200, tempoMaxMph: 130, schaltlicht: { an: 6550, blinken: 6600 } },
      ton: {
        turboMal: 0, knallMal: 0.5, // kein Turbo-Geräusch, halb so oft Pops (M8c)
        // M8d: Motorklang 4-Zylinder-Sauger, heiser und warm, ohne Pfeifen (nur die Abweichungen von audio.motor)
        motor: {
          zuendFaktor: 2.0,      // 4 Zylinder: Grundton im Leerlauf ca. -20 %
          pegel: 0.44,           // weniger hart = leiser: so viel lauter gestellt, dass er so laut ist wie der Audan (0.36)
          hoechstTon: 440,       // dreht tiefer als der Audan (480)
          tonKurve: 1.2,
          rauh: 0.54,            // heiser: mehr Ansaug-Röcheln (Audan 0.3) ...
          rauhOberwelle: 4,      // ... tiefer angesetzt ...
          rauhGuete: 2.2,        // ... und breiter (Audan 3)
          verzerrung: 3.5,       // weniger hart (Audan 6)
          puls: 0.32,            // weniger Kanten (Audan 0.45) ...
          saege: 0.52,           // ... etwas mehr runder Körper (Audan 0.5)
          filterGas: 2400,       // dunkler (Audan 4500) ...
          bissDb: 1,             // ... kaum Biss (Audan 5): der Biss macht am meisten aus, wie hell er klingt
          knisternChance: 0.8,   // Sauger: mehr Knistern statt Salven (Audan 0.5) ...
          knisternAnzahl: [2, 4], // ... und mehr davon (Audan [1, 3])
          schaltKnallChance: 0.2, // seltener Schaltknall (Audan 0.7)
          zwischengasKnallChance: 0.2, // seltener Knall beim Zwischengas (Audan 0.35)
          klackPegel: 0.375,     // Getriebe-Klack etwas lauter (+25 %, altes Getriebe; Audan 0.3)
        },
      },
    },
    // Lanza 073 (Id l073, M8e): Mittelmotor mit Hinterradantrieb und Kompressor, das schnellste und zickigste Auto. Der
    // Motor sitzt über den Antriebsrädern (bessere Traktion als der Escorta), das Auto dreht sehr willig ein, das Heck
    // kommt schnell (beim Bremsen in der Kurve, mit Gas, beim Lupfen) und will mit feinem Gas geführt werden. Der Lader
    // schiebt sofort, ohne Turbo-Verzögerung. Messwerte und Kompromisse: STAND.md, Meilenstein 8e.
    // M8f (Lino: „wie Seife auf Glatteis“): fangbarer – das Heck kommt weiter zuerst, ist aber schneller wieder
    // gefangen, kein Dreher im Tastatur-Slalom mehr. Bericht: docs/meilensteine/m8f.md.
    l073: {
      auto: {
        radstand: 2.42,          // kurz (Audan 2.52)
        traegheit: 2.45,         // Drehträgheit etwas über dem Prototyp (2.3): leichter ging nicht, sonst wird der
                                 // Handbremsen-Drift zu wild (2.25 = +56 %); die Leichtigkeit steckt im Schub
        schwerpunktVorne: 0.525, // Schwerpunkt weit hinten (Mittelmotor): dreht sehr willig ein (Lenkwinkel -20 %).
                                 // Achtung, scharf: 0.53 lässt das Heck unter Vollgas in der Kurve deutlich mehr kommen
        lastVorneAnteil: 0.49,   // leicht hecklastig (Prototyp 0.5)
        gripVorne: 1.113,        // breite Reifen, leichte Front: vorne mehr Haftung (Prototyp 1.0) ...
        gripHinten: 1.0,         // ... hinten weniger als der Prototyp (1.12): das Heck kommt schnell. M8f: 1.05 wäre
                                 // ruhiger, aber dann schiebt der flotte Testfahrer an der Wiesenweg-Einfahrt (2794 m) in
                                 // die Absperrung (das Auto lenkt weniger ein); darum bleibt 1.0, stabilitaet fängt
        gewichtstransfer: 0.75,  // Gewichtsverlagerung: Bremsen in der Kurve = Heck kommt (+6.1°, M8e 0.8 = +10°).
                                 // Weniger (0.5) lässt das Heck unter Vollgas in der Kurve mehr kommen (+9°)
        stabilitaet: 6.8,        // M8f: das Heck ist schnell wieder gefangen (0.78 s; M8e 4.5 = 1.28 s und Dreher im
                                 // Tastatur-Slalom). Mehr (7) macht die Lenkung träger (Lenkwinkel nur noch -9 %)
        gasImDrift: 0.1,         // Gas im Drift lockert das Heck etwas weniger als beim Prototyp (0.12; M8e 0.15)
        antriebHinten: 1.2,      // Hinterradantrieb: Schub braucht hinten Haftung auf (Vollgas in der Kurve +1.6°).
                                 // Gemessen: unter 1.05 deutlich weniger, von 1.05 bis 2.4 fast gleich (kein Kippen).
                                 // M8e sprang das Heck beim Bremsen in der Kurve (1.15 = +7.3°, 1.25 = +13°); seit M8f
                                 // (stabilitaet 6.8) glatt: 1.05 bis 1.35 = +6.2° bis +6.0°
        heckJeBelag: { schotter: 1.34, wiesenweg: 1.4, schnee: 1.2, eis: 1.15 }, // gleicht antriebHinten und den kleinen Heck-Grip im Kreis auf
                                 // losem Boden aus (sonst Kreis Schotter -5 %); unter Gas bleibt das Heck locker
                                 // (M11a: auf Schnee/Eis weniger Ausgleich: das zickigste Auto, aber fahrbar)
        schneeGrip: 0.97, eisGrip: 0.97, // M11a: Schnee/Eis-Griff etwas kleiner (bleibt das zickigste Auto)
      },
      getriebe: {
        allrad: { schotter: 1.0, wiesenweg: 0.95, bankett: 0.85, gras: 0.995, schnee: 0.88, eis: 0.82 }, // Hinterrad, aber der Motor drückt auf
                                 // die Antriebsräder (besser als der Escorta 0.95 / 0.9); Bankett und Gras weniger, damit
                                 // es dort trotz viel Schub keinen Vorteil gibt (Abkürzungen)
        zugkraftFaktor: 1.15,    // leicht und kräftig: das schnellste Auto aus dem Stand (0-100 km/h -10 %)
        // M8f (Lino: „dreht zu hoch“): Gänge länger (M8e [46, 78, 108, 136, 164] lief bei Höchsttempo mit 7700/min am
        // Begrenzer). Bei gleichem Tempo jetzt höchstens 4.7 % mehr Drehzahl als der Audan (4. und 5. Gang müssen dafür
        // +10 % und +15 % länger sein: bei 140 km/h Konstantfahrt zählt nur die Übersetzung). Achtung: der flotte
        // Testfahrer prallt mit 4. Gang 150 oder 3. Gang 116/118 bei 2760 m (spätes Bremsen vor der Rechtskurve) an
        gaenge: [48, 82, 117, 149, 188],
        hochVollgas: 6600,       // früher hochschalten (Audan 6900): oben lässt der Kompressor-Motor nach (siehe unten)
        // Kompressor-Motor: kräftig unten und in der Mitte, ab 5800/min weniger Zug (Prototyp: voll bis 6000, 7000 = 0.85).
        // Begrenzt das Höchsttempo (2.9 % unter dem Prototyp bei 6800/min, nicht mehr am Begrenzer) trotz der langen Gänge
        drehmoment: [[0, 0.45], [1000, 0.5], [2000, 0.55], [3000, 0.78], [4000, 1.0], [5800, 1.0], [6400, 0.9], [7000, 0.64], [8000, 0.3]],
        turbo: { an: false },    // Lader (Kompressor) statt Turbo: Schub sofort, kein Aufbau
      },
      // M8g: Tacho je Auto (Stil aus hud.tachoStile). Skala nach Messung: Begrenzer 6850/min -> bis 8000 (mind. 8 % darüber),
      // rot ab 6500 (500 unter dem Begrenzer, auf 500 gerundet); Tempo bis 200 km/h, 130 mph. TACHO = KLASSISCH: hud.tacho (8, rot ab 7)
      // Schaltlicht: fünf LEDs füllen sich ab 5250, die rote ab 6250 (95 % von 6600), alle blinken ab 6600; Lader-Anzeige
      tacho: { stil: 'l073', drehzahlMax: 8, drehzahlRotAb: 6.5, tempoMax: 200, tempoMaxMph: 130, schaltlicht: { fuellenAb: 5250, an: 6250, blinken: 6600 }, lader: 'kompressor' },
      ton: {
        turboMal: 0, knallMal: 1, // kein Turbo: kein Pfeifen, kein Blow-off; Pops wie der Audan
        // M8e: Motorklang 4-Zylinder mit Lader (Kompressor): mechanisch, rauh (nur die Abweichungen vom Audan).
        // M8f (Lino: „tönt viel zu hoch“): tiefer, mehr Körper, weniger hell; der Lader deutlich lauter
        motor: {
          zuendFaktor: 2.0,      // 4 Zylinder: Grundton im Leerlauf -20 % (Audan 2.5)
          hoechstTon: 440,       // M8f: tiefer als der Audan (480; M8e 580 = das höchste Auto)
          tonKurve: 1.5,         // ruhige Mitte, oben steil
          pegel: 0.37,           // so laut wie der Audan (0.36)
          saege: 0.5,            // M8f: runder Körper wie der Audan (M8e 0.42) ...
          puls: 0.45,            // ... und Kanten wie der Audan (M8e 0.5)
          unter: 0.25,           // M8f: mehr Tiefes (Audan 0.16, M8e 0.06)
          amTiefe: 0.5,          // unruhiger Leerlauf (Delto 0.28, Audan 0.4) ...
          amTiefeLeerlauf: 0.55, // ... auch ganz ohne Gas
          rauh: 0.4,             // mechanisch, der Motor sitzt hinter dem Fahrer (Audan 0.3)
          bissHz: 2300,          // M8f: Biss fast wie der Audan (2200; M8e 3000) ...
          filterGas: 3800,       // ... und unter Gas dunkler (Audan 4500; M8e 5200 = der hellste der fünf)
          klackPegel: 0.42,      // Getriebe-Klack lauter (+40 %, das Getriebe sitzt hinter dem Fahrer)
          pop: { mitte: 2000 },  // Pops trockener (Audan 2400)
          schaltKnallPegel: 1.1, // M8f: Schaltknall etwas leiser (Audan 1.25): mit den neuen Schaltpunkten trifft er auf
                                 // Vollgas mit dem lauten Lader, sonst Spitze 1.36 statt höchstens wie der Audan (1.32)
          // M8f: Lader deutlich lauter (+7 dB; M8e 0.075), tiefer (faktor 9.5: bei 7000/min ca. 2.2 kHz statt 3.3 kHz,
          // hörbar, aber nicht schrill) und noch stärker am Gas (ohne Gas nur 15 %: im Leerlauf und Schub so leise wie M8e)
          lader: { an: true, pegel: 0.17, faktor: 9.5, gasAnteil: 0.85 },
        },
      },
    },
    // Subora Imprexa (Id imprexa, M8e): ausgewogener Allrad-Allrounder mit Boxermotor (tiefer Schwerpunkt). Ruhig,
    // neutral, vorhersagbar: kaum Schieben über die Front, das Heck kommt nur leicht und ist sofort wieder gefangen.
    // Schwerer und ruhiger als der Delto, neutraler als der Audan. Messwerte und Kompromisse: STAND.md, Meilenstein 8e.
    imprexa: {
      auto: {
        radstand: 2.52,          // Limousine, Radstand wie der Audan
        traegheit: 2.4,          // ruhig (Audan 2.5, Delto 2.25)
        schwerpunktVorne: 0.495, // Schwerpunkt fast in der Mitte: neutral (Lenkwinkel +4 %; Audan 0.46 = schiebt)
        lastVorneAnteil: 0.52,   // kaum frontlastig (Boxer sitzt tief und weit hinten in der Front); 0.5 liess den flotten
                                 // Testfahrer bei 694 m (lange Linkskurve, 140 km/h) an die Leitplanke schieben
        gripVorne: 1.05,         // tiefer Schwerpunkt: die Front hält etwas mehr (Prototyp 1.0)
        gewichtstransfer: 0.4,   // Heck kommt beim Bremsen in der Kurve nur leicht (+3.0°) ...
        stabilitaet: 6.8,        // ... und ist sofort wieder gefangen (0.33 s; Prototyp 5)
        vorneJeBelag: { schotter: 1.05, wiesenweg: 1.05, schnee: 1.05, eis: 1.05 }, // Allrad zieht die Front auf losem Boden in die Kurve ...
        heckJeBelag: { schotter: 1.12, wiesenweg: 1.22, schnee: 1.12, eis: 1.1 },  // ... und das Heck hält mit
        schneeGrip: 1.0, eisGrip: 1.0, // M11a: Schnee/Eis-Griff
      },
      getriebe: {
        // Traktion auf losem Boden; Bankett und Gras weniger (Abkürzungen; M8f Gras 0.99: mit mehr Schub wäre der Subora
        // auf der Wiese sonst 0.08 % schneller als der Prototyp)
        allrad: { schotter: 1.17, wiesenweg: 1.12, bankett: 0.9, gras: 0.99, schnee: 1.37, eis: 1.32 }, // (M11a: Schnee/Eis)
        zugkraftFaktor: 1.03,    // Schub 3 % mehr als der Prototyp (M8e 1.0; gleicht die längeren Gänge aus, der Turbo gibt
                                 // voll noch 4 % dazu)
        // M8f (Lino: „soll höher drehen“, der Boxer dreht hoch): Schaltpunkte höher, Gänge auf 8000/min bezogen,
        // im 5. Gang bei Höchsttempo ca. 7800/min (M8e: 6900er Schaltpunkte, 7160/min bei Höchsttempo)
        nennDrehzahl: 8000,      // "gaenge" gilt bei 8000/min (Prototyp 7000)
        gaenge: [48, 82, 118, 150, 190],
        hochVollgas: 7800,       // hochschalten mit Vollgas (Prototyp 6900) ...
        hochWenigGas: 5200,      // ... mit wenig Gas (Prototyp 4500)
        runterVollgas: 3000,     // runterschalten mit Vollgas unter (Prototyp 2600)
        kickdownUnter: 4800,     // Kickdown passend zur höheren Drehzahl (Prototyp 4200) ...
        kickdownMax: 7400,       // ... wenn die Drehzahl im tieferen Gang unter 7400 bleibt (Prototyp 6500)
        // Drehmoment: bis 8000/min noch Zug (sonst klebt er am Begrenzer), darüber fällt es ab
        drehmoment: [[0, 0.45], [1000, 0.5], [2000, 0.55], [3000, 0.78], [4000, 1.0], [6000, 1.0], [7000, 0.93], [8000, 0.78], [8800, 0.5]],
        turbo: { an: true, aufbau: 0.3 }, // dezenter Turbo, spricht schnell an (Audan 0.35 s)
      },
      // M8f: Tacho-Skala; M8g: Tacho je Auto (Stil aus hud.tachoStile, Skala im Auto-Stil; "klassisch" = Skala bei TACHO = KLASSISCH)
      // (Begrenzer 8200/min -> bis 9000; rot bleibt ab 8000 wie in M8f; Tempo bis 200 km/h, 130 mph)
      // Schaltlicht: gelb ab 7400 (95 % von 7800), rot blinkend ab 7950 (250 unter dem Begrenzer 8200)
      tacho: { stil: 'imprexa', drehzahlMax: 9, drehzahlRotAb: 8, tempoMax: 200, tempoMaxMph: 130, schaltlicht: { an: 7400, blinken: 7950 }, lader: 'turbo', klassisch: { drehzahlMax: 9, drehzahlRotAb: 8 } },
      ton: {
        turboMal: 1, knallMal: 1,
        // M8e: Motorklang Boxer: tief, blubbernd, dezenter Turbo (nur die Abweichungen vom Audan)
        motor: {
          zuendFaktor: 2.0,      // 4 Zylinder: Grundton im Leerlauf -20 %
          // M8f: dreht höher – Ton bis 8300/min (Audan 7200), der Grundton steigt weiter: bei 7000/min wie M8e (-6 % zum
          // Audan), bei 8000/min ca. 515 Hz. Der Boxer bleibt dumpf (Filter wie M8e)
          hoechstDrehzahl: 8300,
          begrenzerAb: 8200,     // Begrenzer erst ab 8200/min (Audan 6850; geschaltet wird bei 7800)
          hoechstTon: 540,       // Grundton bei 8300/min (M8e 450 bei 7200/min)
          tonKurve: 1.2,
          pegel: 0.4,            // so laut wie der Audan (0.36; dumpfer = leiser, darum etwas lauter gestellt)
          schubPegel: 0.6,       // bei Teillast lauter (Audan 0.42): der Boxer blubbert mit halbem Gas kräftig
          unter: 0.3,            // viel Tiefe (Audan 0.16)
          amTiefe: 0.45,         // Blubbern unter Last ...
          amTiefeLeerlauf: 0.7,  // ... und stark im Leerlauf (Audan 0.42)
          unrund: 0.35,          // ungleicher Zündabstand (neu in M8e; 0 = aus): das Blubbern wird unregelmässig
          puls: 0.45,
          rauh: 0.38,            // mittel (Escorta 0.54, Audan 0.3)
          filterGas: 3800,       // dumpfer (Audan 4500) ...
          bissDb: 4,             // ... und weniger Biss (Audan 5)
          turboTonMin: 1760,     // Turbo-Pfeifen tiefer (-20 %) ...
          turboTonMax: 4160,
          turboPegel: 0.023,     // ... und leiser (-35 %)
          blowOffPegel: 0.08,    // dezentes Zischen (Audan 0.16)
          schaltKnallPegel: 1.1, // M8f: Schaltknall etwas leiser (Audan 1.25): bei 7800/min geschaltet wäre die Spitze
                                 // sonst 1.35 statt höchstens wie der Audan (1.32)
          pop: { mitte: 1800 },  // viele kleine, tiefe Pops ...
          knallChance: 0.4,
          popAnzahl: [2, 5],
          knisternChance: 0.9,   // ... und Knistern beim Gaswegnehmen
          knisternAnzahl: [3, 6],
        },
      },
    },
  },

  // --- Untergrund -------------------------------------------------------
  // rueckwaerts: so stark schiebt der Rückwärtsgang hier (mal auto.rueckwaertsBeschl).
  // 1.0 = wie auf der Strasse. Auf Gras höher, damit man auch bergauf (bis grenze.steilsterHang)
  // rückwärts aus der Wiese kommt. Wirkt nur im Rückwärtsgang.
  // rueckwaertsMax (M5a.1): Rückwärts-Höchsttempo hier = auto.rueckwaertsTempo mal diesem Wert (fehlt er, gilt 1).
  // Nur Asphalt ist schneller (1.5 = 9 m/s = ca. 32 km/h); Bankett, Gras, Schotter, Wiesenweg bleiben bei 6 m/s
  // (sonst ändert sich das "Raus aus dem Gras"). Wechselt man schnell rückwärts vom Asphalt aufs Gras, läuft das
  // Tempo über die Reibung des Untergrunds aus (kein Ruck).
  untergrund: {
    asphalt: { grip: 1.0, rollen: 0.05, rollenTempo: 0.0, rueckwaerts: 1.0, rueckwaertsMax: 1.5 },
    bankett: { grip: 0.85, rollen: 0.6, rollenTempo: 0.02, rueckwaerts: 1.5 },
    gras:    { grip: 0.62, rollen: 2.2, rollenTempo: 0.11, rueckwaerts: 2.2 },
    // Schotter (M3a): rutscht früher als Asphalt (mit Handbremse schön quer), bremst etwas mehr,
    // hält aber deutlich besser als Gras. Startwerte, durch Fahren feinjustieren.
    //   heck: Grip hinten zusätzlich mal diesem Wert (unter 1 = Heck kommt früher, Drift)
    //   stabilitaet: Stabilitätshilfe (auto.stabilitaet) mal diesem Wert (unter 1 = Drift hält länger)
    //   geradeaus (M3a.2): Geradeauslauf-Hilfe (auto.geradeauslauf) mal diesem Wert (unter 1 = schiebt nach
    //   dem Loslassen der Lenkung länger seitlich, 0 = wie vor M3a.2)
    // (fehlen sie, gilt 1 = wie bisher; Asphalt, Bankett und Gras sind darum unverändert)
    schotter: { grip: 0.8, rollen: 0.35, rollenTempo: 0.01, rueckwaerts: 1.2, heck: 0.8, stabilitaet: 0.5, geradeaus: 0.4, ...(S.untergrund && S.untergrund.schotter) }, // (M16a: einzelne Werte je Strecke, wie beim Schnee)
    // Wiesenweg (M3b): Erde und Gras – stumpfer und schwammiger als Schotter, wenig Haftung, kaum Bremswirkung
    // (rollen klein), aber nicht wie Eis: Heck und Stabilität so, dass er kontrollierbar driftet.
    // Gemessen mit tools/belag-test.mjs: weniger Grip allein machte das Auto nur träger (Drift 3° statt 8° auf
    // Schotter, wie in M3a). Mit heck 0.7 und stabilitaet 0.5 kommt das Heck unter Gas deutlich (ca. 11-16°),
    // lässt sich nach der Handbremse aber in unter 1 s wieder einfangen.
    wiesenweg: { grip: 0.64, rollen: 0.9, rollenTempo: 0.03, rueckwaerts: 1.4, heck: 0.7, stabilitaet: 0.5, geradeaus: 0.4 },
    // --- M11a: Schnee und Eis (Etappe Gletscher). EIN Block zum Drehen. Gemessen mit tools/schnee-messung.mjs ---
    // Bremsweg aus 100 km/h (Schotter = 1.0): Schnee ca. 1.5, Eis ca. 2.8. Die Bremse wirkt mit min(1, grip + 0.2),
    // darum steuert "grip" hier Bremsweg UND seitlichen Halt; "rollen" bremst zusätzlich (Schnee schiebt, Eis kaum).
    // Schnee: gut kontrollierbare Drifts (heck, stabilitaet wie Schotter, etwas weniger Halt).
    // Eis: lange Rutscher (wenig Halt, kaum Stabilitätshilfe, schiebt nach dem Loslassen lange seitlich).
    //   traktion (nur Schnee/Eis): Schub beim Anfahren mal diesem Wert (Spikes: auf Eis mehr, als der Grip hergibt)
    // M11b.1: eine Strecke kann einzelne Werte überschreiben (Streckenfeld untergrund.schnee / untergrund.tiefschnee, z. B.
    // das Skigebiet: griffigere Piste, Tiefschnee mit Widerstand, der mit dem Tempo wächst); ohne Feld gilt das hier
    schnee: { grip: 0.42, rollen: 0.45, rollenTempo: 0.012, rueckwaerts: 1.3, heck: 0.82, stabilitaet: 0.5, geradeaus: 0.4, traktion: 1.0, ...(S.untergrund && S.untergrund.schnee) },
    eis:    { grip: 0.11, rollen: 0.1, rollenTempo: 0.002, rueckwaerts: 1.0, heck: 0.9, stabilitaet: 0.25, geradeaus: 0.15, traktion: 2.0 },
    // M11a.1: Tiefschnee neben der Gletscherstrasse (Streckendatei strassenrand.tiefschnee): bremst sehr stark, je
    // schneller desto mehr (rollenTempo: aus 80 km/h ohne Gas in 2 s über 60 % weg, viel stärker als Gras), keine Wand-
    // Strafe; im Schritttempo bremst er wenig (rollen klein), rückwärts kräftig (rueckwaerts): man kommt immer heraus.
    //   rollenQuadrat (M11b.1, freiwillig): Widerstand zusätzlich mal Tempo² (m/s² je (m/s)²): langsam kaum, schnell sehr stark
    tiefschnee: { grip: 0.38, rollen: 1.2, rollenTempo: 0.7, rueckwaerts: 2.6, heck: 0.85, stabilitaet: 0.6, geradeaus: 0.4, traktion: 1.0, ...(S.untergrund && S.untergrund.tiefschnee) },
    // M16a: Tiefsand neben der Strasse (Streckendatei strassenrand.tiefsand, Sierra Seca): im Schritttempo kommt man gut voran (mit
    // Vollgas ca. 30 km/h), schnell bremst er stark (rollenTempo), ohne Wand-Strafe; rückwärts kräftig, niemand bleibt stecken.
    // Alle Autos haben hier gleich viel Vortrieb (kein Eintrag in getriebe.allrad), Hinterradantrieb ist nicht im Nachteil.
    tiefsand: { grip: 0.62, rollen: 1.0, rollenTempo: 0.5, rollenQuadrat: 0.002, rueckwaerts: 2.6, heck: 0.9, stabilitaet: 0.7, geradeaus: 0.5, ...(S.untergrund && S.untergrund.tiefsand) },
  },

  // --- Wetter (M13c, js/wetter.js) ------------------------------------------
  wetter: {
    zufallAnteil: 0.5,         // ZUFALL: so oft regnet es (0.5 = halb/halb)
    // Boden bei Nässe, je Belag, alles mal die trockenen Werte aus "untergrund" (1 = wie trocken):
    //   grip = Halt in Kurven (kleiner = rutschiger), schub = Halt beim Gasgeben (fehlt = wie grip; zu klein: man kommt nicht mehr aus der Wiese), heck = Halt hinten zusätzlich (kleiner = Heck kommt früher),
    //   bremsen = so gut greift die Bremse (kleiner = längerer Bremsweg), rollen = Widerstand (grösser = Wasser und Matsch bremsen)
    boden: {
      regen: {
        asphalt:    { grip: 0.87, heck: 0.86, bremsen: 0.77, rollen: 1.4 },
        bankett:    { grip: 0.82, heck: 0.95, bremsen: 0.85, rollen: 1.15 },
        schotter:   { grip: 0.88, heck: 0.93, bremsen: 0.88, rollen: 1.25 },
        wiesenweg:  { grip: 0.78, schub: 0.88, heck: 0.92, bremsen: 0.95, rollen: 1.2 },   // Matsch: besonders rutschig
        gras:       { grip: 0.76, schub: 0.95, heck: 0.92, bremsen: 0.95 },   // nasses Gras: besonders rutschig
      },
      schneesturm: {
        schnee:     { grip: 0.92, heck: 0.94, bremsen: 0.93, rollen: 1.15 },
        eis:        { grip: 0.9, heck: 0.97, bremsen: 0.95 },
        tiefschnee: { grip: 0.95, rollen: 1.05 },
        bankett:    { grip: 0.9, bremsen: 0.95 },
        asphalt:    { grip: 0.85, heck: 0.95, bremsen: 0.85, rollen: 1.2 },
        schotter:   { grip: 0.9, heck: 0.97, bremsen: 0.95 },
      },
      // M16a: Sandsturm (Sierra Seca): eine dünne Sandschicht auf allem, etwas weniger Griff
      sandsturm: {
        asphalt:    { grip: 0.92, heck: 0.95, bremsen: 0.9, rollen: 1.1 },
        bankett:    { grip: 0.93, bremsen: 0.95 },
        schotter:   { grip: 0.93, heck: 0.97, bremsen: 0.94, rollen: 1.1 },
        tiefsand:   { grip: 0.96 },
        gras:       { grip: 0.95, bremsen: 0.97 },
        wiesenweg:  { grip: 0.93, heck: 0.97, bremsen: 0.95 },
      },
    },
    // Aussehen je Tageszeit (js/tageszeit.js legt es über den Look der Strecke): oben = Himmel, dunst = Horizont und Nebel, hell/dunkel =
    // Wolkendecke, licht = Umgebungslicht (Farbe, Stärke) und Rest-Sonne (Stärke), sicht = [Dunst ab Meter, dichtester Dunst bei Meter, wie dicht 0..1],
    // berge = so viel Dunst auf den Bergen [Gipfel, dazu am Fuss], cockpit = Helligkeit des Innenraums
    aussehen: {
      regen: {
        morgen: { oben: '#6c7884', dunst: '#929da6', hell: '#8b96a0', dunkel: '#5d6873', licht: ['#aebac8', 1.75, 0.3], sicht: [15, 620, 0.86], berge: [0.72, 0.2], cockpit: 0.72 },
        tag: { oben: '#6b757f', dunst: '#959fa7', hell: '#8d979f', dunkel: '#59636d', licht: ['#b8c2cc', 1.9, 0.35], sicht: [20, 700, 0.84], berge: [0.68, 0.22], cockpit: 0.78 },
        abend: { oben: '#40404f', dunst: '#64606c', hell: '#5e5866', dunkel: '#34333f', licht: ['#9a94a8', 1.1, 0.18], sicht: [15, 620, 0.86], berge: [0.7, 0.2], cockpit: 0.42 },
        nacht: { oben: '#080b13', dunst: '#0e131d', hell: '#141a26', dunkel: '#080b12', licht: ['#6078b0', 0.12, 0.03], sicht: [20, 520, 0.85], berge: [0.6, 0.3], cockpit: 0.02 },
      },
      schneesturm: {
        morgen: { oben: '#8b98a8', dunst: '#b4bfca', hell: '#aab6c2', dunkel: '#808d9c', licht: ['#b4c4d8', 1.75, 0.3], sicht: [5, 300, 0.94], berge: [0.965, 0.03], cockpit: 0.76 },
        tag: { oben: '#929eab', dunst: '#bcc6d0', hell: '#b2bdc8', dunkel: '#8894a2', licht: ['#c0ccda', 1.8, 0.35], sicht: [6, 320, 0.94], berge: [0.965, 0.03], cockpit: 0.8 },
        abend: { oben: '#4f4f66', dunst: '#77738a', hell: '#706b82', dunkel: '#474660', licht: ['#a09cb8', 1.05, 0.18], sicht: [5, 300, 0.94], berge: [0.965, 0.03], cockpit: 0.44 },
        nacht: { oben: '#0b0f1a', dunst: '#131927', hell: '#1a2131', dunkel: '#0c101a', licht: ['#6a84c0', 0.1, 0.03], sicht: [10, 300, 0.92], berge: [0.94, 0.05], cockpit: 0.02 },
      },
      sandsturm: { // M16a: die Luft ist gelb und dick, die Sonne nur noch ein heller Fleck
        morgen: { oben: '#b48a5c', dunst: '#d8b184', hell: '#cfa676', dunkel: '#a67d50', licht: ['#ecc8a0', 1.7, 0.4], sicht: [5, 250, 0.95], berge: [0.95, 0.04], cockpit: 0.72 },
        tag: { oben: '#bd8c4e', dunst: '#dcb072', hell: '#d2a262', dunkel: '#a97c42', licht: ['#f0cd98', 1.75, 0.45], sicht: [6, 265, 0.95], berge: [0.95, 0.04], cockpit: 0.78 },
        abend: { oben: '#7a3f2a', dunst: '#b0623a', hell: '#a05a36', dunkel: '#6c3626', licht: ['#e09468', 1.15, 0.25], sicht: [5, 250, 0.95], berge: [0.95, 0.04], cockpit: 0.46 },
        nacht: { oben: '#120d0c', dunst: '#1f1713', hell: '#2a1f18', dunkel: '#140e0c', licht: ['#8a7c88', 0.12, 0.03], sicht: [8, 270, 0.92], berge: [0.92, 0.06], cockpit: 0.02 },
      },
    },
    decke: { gross: 0.9, tempo: [0.012, 0.005], stufen: 5 }, // Wolkendecke: Grösse der Wolken (kleiner = grösser), Zug, Helligkeitsstufen
    schatten: 0.16,            // so dunkel sind Schatten unter der Wolkendecke (statt 0.5 bis 0.75)
    lichtStaerke: { nacht: 1, morgen: 0.6, tag: 0.5, abend: 0.8 }, // so stark sieht man bei Regen den Scheinwerfer je Tageszeit
    // Nasser Boden (nur Regen): dunkler = so viel dunkler wird die Strasse, wiese = der Rest; glanz = so stark spiegelt [Asphalt, Schotter/Erde, Pfütze]
    // grau = so viel verlieren alle Farben unter den Wolken
    nasserBoden: { dunkler: 0.42, wiese: 0.16, grau: 0.28, glanz: [0.85, 0.5, 1.0], muster: 0.55 }, // muster = Grösse der Glanzstellen (grösser = kleinere Stellen)
    // Tropfen (js/regen.js): anzahl, halbe Kantenlängen des Würfels um die Kamera (m), fall = Tempo (m/s: Wind x, nach unten, Wind z),
    // dauer = so lange belichtet (s, grösser = längere Striche), breit = Breite (m), hell = Sichtbarkeit am Tag, im Licht = im Scheinwerfer
    // vor = Mitte des Würfels so weit vor der Kamera (m) [HAUBE und COCKPIT, HECK und VOGEL]
    tropfen: { anzahl: 2400, box: [12, 7, 12], vor: [7, 11], fall: [1.6, -13, 0.9], dauer: 0.028, breit: 0.014, farbe: '#d4dde6', hell: 0.62, imLicht: 1.1 },
    // Schneesturm (Skigebiet): dieselbe Technik wie die Tropfen; boe = Böen: Wind mal [schwach, stark], alle so viele Sekunden (nur Aussehen und Ton)
    flocken: { anzahl: 5200, box: [13, 7, 13], vor: [6, 10], fall: [7, -2.6, 4], dauer: 0.0055, breit: 0.034, farbe: '#ffffff', hell: 0.95, imLicht: 1.5, boe: { wind: [0.55, 1.9], alle: [3.5, 8] } },
    // Sandsturm (M16a): Sandkörner als waagrechte Striche (wie die Tropfen, aber quer), dazu Schwaden: flache Sandwolken, die über Boden und
    // Strasse treiben (zahl, halbe Kantenlänge des Felds um die Kamera, Grösse [breit, hoch] in m, Höhe über dem Boden, dicht 0..1)
    sandkoerner: { anzahl: 4200, box: [13, 5, 13], vor: [6, 10], fall: [19, -1.1, 8], dauer: 0.011, breit: 0.016, farbe: '#f0cf98', hell: 0.8, imLicht: 1.2, boe: { wind: [0.6, 1.7], alle: [3, 7] } },
    schwaden: { zahl: 46, feld: 42, groesse: [[7, 15], [1.0, 2.4]], hoch: [0.2, 1.5], dicht: 0.62, tempo: 0.62, farbe: '#e6bd80' },
    // Gischt hinter den Hinterrädern (gleiche Technik und Bedeutung wie der Block "staub"): ruhig = Stärke bei 108 km/h, mehr Tempo = mehr
    gischt: {
      an: true, max: 160, seed: 911, farbe: '#eef4f8', schwallErde: '#93714b', fall: 4.5, // (fall = fällt so schnell wieder herunter, schwallErde = Pfütze auf Schotter)
      proSekunde: 150, ruhig: 1.0, drift: 0.35, handbremse: 0.3, anfahren: 0.25,
      leben: [0.35, 0.75], groesse: [0.45, 1.7], deckkraft: 1.0, mitnehmen: 0.62, streuung: 1.5, driftSeitlich: 1.2, aufsteigen: 2.6, bremsen: 2.0,
      belaege: { asphalt: { farbe: '#ccd6dd', staerke: 0.7 }, bankett: { farbe: '#8c6e4a', staerke: 0.85 }, schotter: { farbe: '#927453', staerke: 0.9 }, wiesenweg: { farbe: '#76563a', staerke: 1 }, gras: { farbe: '#6f7048', staerke: 0.55 } },
    },
    // Pfützen an festen Stellen auf der Strasse (nur Aussehen und Ton): im Schnitt alle "abstand" Meter eine, halbe Länge und Breite (m),
    // frei = so weit weg von Sprüngen, Start und Ziel; spritzer = Tropfenwolken bei voller Fahrt
    pfuetzen: { seed: 4242, abstand: [16, 60], laenge: [0.9, 3.0], breite: [0.35, 0.95], frei: 30, farbe: '#3c4248', farbeErde: '#5b4a36', spritzer: 22 },
    // Frontscheibe im Cockpit (js/scheibe.js): dauer = ein Hin und Her der Wischer (s), fuell = so lange dauert es, bis wieder alles voll Tropfen ist
    // (grösser = freiere Sicht), deckung = so gut sieht man die Tropfen, winkel = Schwenk (Grad): normal, am Rand der Scheibe, ein einzelner Wischer
    scheibe: { dauer: 1.35, fuell: 2.6, fuellSchnee: 2.0, deckung: 0.62, nachts: 1.6, winkel: 122, winkelAussen: 92, winkelAllein: 165, laenge: 0.98, fuss: 0.02, gummi: '#141519' },
    // Gewitter (nur Regen): alle so viele Sekunden ein Blitz (von, bis), nie in den ersten ruhe Sekunden nach dem Start; dauer = Aufleuchten [an, aus] (s),
    // land = so stark hellt er die Landschaft auf (Anteil vom Tag, nachts / sonst), himmel = ... die Wolken, donner = so viele Sekunden später
    gewitter: { an: true, alle: [20, 40], ruhe: 12, dauer: [0.07, 0.55], land: { nacht: 0.24, sonst: 0.2 }, himmel: { nacht: 0.7, sonst: 0.6 }, donner: [0.9, 2.8] },
    // Dreck am Auto bei Regen (autoOptik.dreck): mal so schnell, so viel höchstens, bis so hoch (m); dazu Spritzwasser auf Asphalt
    // dunkler = nasser Dreck ist so dunkel (mal die trockene Farbe)
    dreck: { mal: 2.2, max: 1.0, hoehe: 0.98, dunkler: 0.42, asphalt: { aufbau: 0.0015, farbe: '#5b574e' } },
    // Ton (js/wetterton.js), alles mal LAUTSTÄRKE; aussen/innen = Kamera draussen / im Cockpit
    ton: {
      rauschen: { aussen: 0.09, innen: 0.04, hell: [5200, 1500], tief: 500 },   // Regenrauschen: Pegel, obere Grenze (Hz), untere Grenze
      prasseln: { innen: 0.2, mitte: 1700, tempo: 1.7 },                       // Tropfen auf dem Dach (nur im Cockpit)
      rollen: { pegel: 0.2, mitte: 2300, bezug: 38, belaege: { asphalt: 1, bankett: 0.7, schotter: 0.65, wiesenweg: 0.6, gras: 0.5 } }, // nasses Zischen der Reifen
      trockenAnteil: 0.75,     // das trockene Rollgeräusch ist bei Nässe so laut
      sturm: { aussen: 0.3, innen: 0.18, ruhig: 0.35, hz: [330, 620], q: 2.2, zischen: 0.035 }, // Wind im Schneesturm: Pegel, in ruhigen Momenten so leise, Heulen (Hz), feines Zischen
      sandsturm: { aussen: 0.32, innen: 0.17, ruhig: 0.4, hz: [230, 460], q: 1.6, zischen: 0.075 }, // M16a: tiefer und breiter, dazu rieselt Sand ans Blech
      wischer: { pegel: 0.035, hz: [520, 900], dauer: 0.42 },                    // Wischer: leises Schaben bei jedem Hin und Her
      donner: { pegel: 0.55, dauer: 3.2, hell: [260, 60] },                     // Donner
      platsch: { pegel: 0.42, dauer: 0.5, hell: [3800, 500] },                  // durch eine Pfütze
    },
    zeichen: { regen: '#6fb4ff', schneesturm: '#e8f2ff', sandsturm: '#f2b65a' }, // Farbe von Tropfen, Flocke und Sandwelle bei den Bestzeiten
  },

  // --- Staub auf Schotter (Meilenstein 3a, js/staub.js) -------------------
  staub: {
    an: true,                  // false = kein Staub
    max: S.strassenrand && S.strassenrand.tiefsand ? 110 : 60, // höchstens so viele Wölkchen gleichzeitig (M16a: im Tiefsand mehr)
    seed: 909,                 // Zufallszahl
    farbe: '#d6ccb4',          // helles Staub-Beige
    proSekunde: 55,            // so viele Wölkchen pro Sekunde bei voller Stärke
    ruhig: 0.15,               // Stärke bei ruhiger Fahrt (bei 30 m/s = 108 km/h; langsamer weniger)
    drift: 0.9,                // ... dazu beim Driften (voll ab 25° Driftwinkel)
    handbremse: 0.6,           // ... dazu mit Handbremse
    anfahren: 0.7,             // ... dazu beim Anfahren mit viel Gas (unter 40 km/h)
    leben: [0.8, 1.5],         // so lange (Sekunden) lebt ein Wölkchen
    groesse: [0.4, 2.0],       // Grösse am Anfang und am Ende (Meter)
    deckkraft: 0.5,            // höchstens so dicht (0..1): gerastert, man sieht immer durch
    mitnehmen: 0.25,           // so viel vom Autotempo nimmt der Staub mit
    streuung: 1.6,             // seitliche Streuung (m/s)
    driftSeitlich: 1.5,        // beim Driften (ab 25°) wirft jedes Hinterrad den Staub so schnell (m/s) zusätzlich nach aussen (M3a.1)
    aufsteigen: 0.8,           // steigt so schnell auf (m/s)
    bremsen: 1.8,              // so schnell wird der Staub in der Luft langsamer
    // je Belag (M3b): Farbe und Stärke (mal die Werte oben). Asphalt staubt nie.
    belaege: {
      schotter: { farbe: '#d6ccb4', staerke: 1 },      // helles Staub-Beige
      wiesenweg: { farbe: '#8c7356', staerke: 0.55 },  // dunkler, erdig, schwächer
      schnee: { farbe: '#f4f8ff', staerke: 0.85 },     // M11a: weisser Schneestaub
      eis: { farbe: '#dceaf6', staerke: 0.12 },        // M11a: auf Eis kaum Staub (nur ein Hauch Eiskristalle)
      tiefschnee: { farbe: '#ffffff', staerke: 1.3 },  // M11a.1: Tiefschnee: viel weisser Pulverschnee
      // M16a: Tiefsand: dicke Wolke schon bei langsamer Fahrt (ruhig statt staub.ruhig), grössere Wölkchen (gross = mal die Grösse)
      tiefsand: { farbe: '#dcae70', staerke: 1.3, ruhig: 1.7, gross: 1.5 },
    },
  },

  // --- Checkpoints -------------------------------------------------------
  checkpoints: {
    beiMeter: S.checkpoints,   // wo die Tore stehen (Meter ab Strassenanfang; Streckendatei)
    abkuerzungenVerhindern: true, // true = wer einen Checkpoint auslässt, wird zurückgesetzt
    anzeigeDauer: 3,           // so lange steht die Zwischenzeit oben im Bild (Sekunden)
    torBreite: 12.4,           // Abstand der Pfosten (Strasse 7 m + Bankett)
    torBreiteSchotter: 11.6,   // ... auf einem Schotter-Nebenweg (schmaler, 6.2 m): Tor passt sich an (M3a)
    torBreiteWiesenweg: 10.6,  // ... auf dem Wiesenweg (5.2 m) (M3b)
    torHoehe: 5.2,             // Höhe des Banners über der Strasse
    durchfahrtBreite: 9,       // so weit von der Strassenmitte zählt die Durchfahrt noch
  },

  // --- Begrenzung ---------------------------------------------------------
  grenze: {
    maxAbstand: 45,            // weiter weg von der Strasse geht es nicht (unsichtbare Wand)
    abhangGrenze: 6.6,         // am Abhang: unsichtbare Grenze (Abstand Strassenmitte)
    wandGrenze: 4.3,           // an der Felswand: hier stoppt die Automitte (seit M3a.3 nur noch für die Abkürzungs-Analyse)
    // Felswand (seit M3a.3): Das Auto stoppt an der sichtbaren Wandfläche, geprüft mit seinem Umriss.
    // M8c: laenge und breite setzt main.js beim Autowechsel aus js/autos.js (masse); hier die Werte des Audan Quarto
    wandHuelle: {
      laenge: 4.48,            // so lang ist das Auto für die Felswand (sichtbare Karosserie, Meter)
      breite: 1.86,            // so breit (mit Kotflügeln)
      ueberBoden: 0.1,         // geprüft knapp über dem Boden (unten steht die Wand am weitesten vor)
    },
    // M5a.1: Felswand von der Wiese her (Anfang/Ende der Wand): kein Wurf mehr auf die Strasse
    wandSprungMax: 0.03,       // so viel (Meter) darf die Wand das Auto pro Schritt mehr verschieben, als es gefahren ist
    wandVorneToleranz: 0.1,    // stand ein Punkt des Autos vorher höchstens so tief (m) in der Wand, kam er von der Strasse her
    abprallen: 0.2,            // wie stark das Auto von Grenzen abprallt
    steilsterHang: 0.55,       // steiler als das (0.55 = ca. 29°) kommt das Auto nicht hoch
  },

  // --- Kollision mit Bäumen, Steinen und Baumstämmen ---------------------
  kollision: {
    // Das Auto als Rechteck mit runden Ecken (flache Front = frontaler Aufprall)
    // M8c: autoLaenge und autoBreite setzt main.js beim Autowechsel aus js/autos.js (kollision); hier der Audan Quarto
    autoLaenge: 4.4,           // Länge (Meter)
    autoBreite: 1.8,           // Breite (Meter)
    eckRadius: 0.3,            // Rundung der Ecken (Meter)
    stammRadius: 0.45,         // Bäume: nur der Stamm zählt (Meter)
    steinFaktor: 0.42,         // Steine: Radius = Breite des Steins mal diesem Wert
    rueckprall: 0.02,          // wie stark das Auto zurückprallt (0 = gar nicht, 1 = Gummi)
    reibung: 0.62,             // Reibung am Hindernis: höher = schräge Aufpralle bremsen mehr
                               // (0.62: bis ca. 30° Stopp, 45° -> 27 % Tempo, 75° -> 80 %)
    ausrichten: 0.02,          // Streifschuss: wie stark das Hindernis das Auto parallel drückt
    glaetten: 0.4,             // Hindernisse so nah beisammen (Meter) wirken wie eine glatte Fläche (Stämme)
    drehBremse: 0.5,           // ein Drehen des Autos wird beim Aufprall so stark gebremst (1 = gar nicht)
    zelle: 8,                  // Rastergrösse für die schnelle Suche (Meter)
    pruefSchritt: 0.25,        // Weg wird in so kurzen Stücken geprüft (gegen Durchrutschen)
    // M10c.1: Wand-Strafe (js/wand.js) – Leitplanken, Zäune, Brückengeländer, Absperr-Wände und Felswand. Vorher behielt das
    // Auto an der Wand fast sein Tempo und drehte sich in die Wandrichtung (Lino: „Cheat“). Bäume, Steine, Stämme: wie oben.
    wand: {
      arten: ['planke', 'zaun', 'absperrung'], // diese Hindernis-Arten sind Wände (Brückengeländer zählen als 'zaun')
      felsAuch: true,          // Felswand ebenso (false = wie bis 0.10c)
      streifen: [15, 0.25],    // bis 15° Einschlagwinkel (0° = parallel zur Wand) kostet ein Einschlag 25 % Tempo ...
      steil: [60, 0.60],       // ... ab 60° 60 % (dazwischen gleichmässig) ...
      frontal: [80, 0.75],     // ... ab 80° (frontal) 75 %, mehr nie
      einschlagAb: 2.0,        // ein Einschlag zählt erst ab so viel Tempo Richtung Wand (m/s); darunter nur Schleifen
      pause: 0.25,             // zwischen zwei Einschlag-Strafen mindestens so lange (s), ein Schlag zählt nur einmal
      schleifen: 0.35,         // an der Wand schleifen kostet zusätzlich so viel Tempo pro Sekunde (0.35 = 35 %)
      abprall: 0.15,           // so stark prallt das Auto von der Wand ab (Anteil des Tempos Richtung Wand)
      reibung: 0.6,            // ohne Einschlag (leichtes Anlehnen): Tempo entlang der Wand sinkt um so viel mal das Tempo
                               // Richtung Wand (an einer gebogenen Wand entlang rutschen bremst, keine Gratis-Kurve)
      staubJe: 1.5,            // Pixelstaub beim Einschlag: so viele Wölkchen je m/s verlorenes Tempo ...
      staubMax: 24,            // ... höchstens so viele
    },
    // M10c.2: Motor-Strafe nach einem Wand-Treffer („Motor sammelt sich“): gilt für alle Wände oben (Leitplanke, Zaun,
    // Geländer, Absperr-Wand, Felswand), nicht für Bäume, Steine, Sprung-Landungen oder Wasser.
    wandStrafe: {
      an: true,                // false = keine Motor-Strafe (wie 0.10c.1)
      WAND_STRAFE_MIN: 10,     // ab so viel Tempoverlust (km/h) im Kontakt gibt es eine Strafe; ein kleiner Streifer nicht
      hartAb: 50,              // ab so viel Verlust (km/h) ist es ein harter Treffer (volle Dauer)
      dauerMin: 3.0,           // Dauer (s) beim leichten Treffer (WAND_STRAFE_MIN) ... (M10d: 3 statt 2)
      dauerMax: 6.0,           // ... beim harten (hartAb oder frontal), dazwischen gleichmässig (M10d: 6 statt 4)
      frontalAb: 80,           // Einschlag ab so viel Grad (90 = frontal) = immer volle Dauer
      gesamtMax: 9.0,          // mehrere Treffer: Restzeit + neue Dauer, aber höchstens so viel (s) (M10d: 9 statt 6)
      trennung: 0.3,           // so lange (s) ohne Kontakt, dann ist der nächste Kontakt ein neuer Treffer
      // M10d (Lino: „lohnt sich immer noch“): zwei Phasen. Phase 1 „Motor fast aus“, dann glatt zurück
      WAND_STRAFE_STALL_ZEIT: 1.0,   // Phase 1: so lange (s) nach dem Treffer ist der Motor fast aus ...
      WAND_STRAFE_STALL_FAKTOR: 0.03, // ... mit so viel Leistung (Anteil)
      stallUebergang: 0.15,    // danach in so vielen Sekunden glatt (ohne Sprung) auf ...
      WAND_STRAFE_START_FAKTOR: 0.10, // ... diesen Anteil; Phase 2: glatt (smoothstep) auf 1 bis zum Ende der Strafe
      schaltFaktor: 2,         // Gangwechsel dauern während der Strafe so viel mal länger
      drehzahlTief: 0.3,       // Drehzahl (Tacho, Ton) sackt beim Treffer auf diesen Anteil (M10d: 0.3 statt 0.4) ...
      drehzahlZeit: 1.0,       // ... für so lange (s, M10d: die ganze Phase 1) ...
      drehzahlZurueck: 0.4,    // ... und kommt in so vielen Sekunden glatt zurück
      // Motor-Ton: Aussetzer (Zünd-Unterbrechungen mit Knall) direkt nach dem Treffer
      aussetzer: [0.05, 0.27, 0.5, 0.72, 0.92], // Zeitpunkte (s nach dem Treffer; M10d: 5 Aussetzer über die ganze Phase 1)
      aussetzerDauer: 0.07,    // so lange (s) setzt der Motor jeweils aus
      aussetzerTief: 0.12,     // Motor-Pegel während eines Aussetzers (Anteil)
      aussetzerKnall: 0.5,     // Pegel des Knalls bei jedem Aussetzer (Anteil eines normalen Popps)
      blinken: 1.2,            // MOTOR-Leuchte im HUD: so viele Sekunden je An/Aus-Runde (langsam)
      blinkenAn: 0.65,         // davon so ein Anteil an
    },
  },

  // --- Abkürzungen (Analyse) -------------------------------------------
  abkuerzung: {
    minGewinn: 3,              // so viele Meter muss eine gerade Linie sparen, damit sie als Abkürzung zählt
                               // (10 m fand mit den Bäumen von M1 nichts, Linos Abkürzungen sparen 3-8 m)
    maxLaenge: 200,            // Linien über höchstens so viele Strassenmeter prüfen
    autoBreite: 2.2,           // so breit muss eine Durchfahrt sein (Auto 1.8 m plus Reserve)
    wieseAb: 5.5,              // erst wenn die Automitte so weit neben der Strassenmitte ist (Bankett-Ende),
                               // zählt eine Linie als Abkürzung – vorher ist es die Ideallinie
    linienAbstand: 2,          // alle so viele Meter beginnt und endet eine geprüfte Linie
    pruefSchritt: 0.25,        // entlang der Linie alle so viele Meter prüfen

    // Welche Kurven werden gesperrt? (Meilenstein 1.2) Schneiden gehört zum Spiel:
    // nur ein Teil der Kurven bekommt Sperren ("nicht schneiden"), die anderen bleiben
    // frei ("schneiden"). Nach einer Änderung muss tools/abkuerzungen.mjs neu laufen.
    sperrQuote: 0.4,           // so ein Anteil der Kurvenzonen wird gesperrt (0.4 = 40 %)
    sperrQuoteMin: 0.3,        // ... aber mindestens so viel
    sperrQuoteMax: 0.5,        // ... und höchstens so viel (ausser Pflicht-Sperren)
    pflichtGewinn: 12,         // spart eine Abkürzung so viele Meter, wird immer gesperrt
    pflichtZeit: 0.5,          // spart Schneiden mit echter Fahrphysik so viele Sekunden, wird immer gesperrt
    immerSperren: S.abkuerzung.immerSperren,  // Streckenmeter irgendwo in einer Kurve, die immer gesperrt sein soll, z. B. [1520] (Streckendatei)
    immerFrei: S.abkuerzung.immerFrei,  // Streckenmeter irgendwo in einer Kurve, die immer frei sein soll, z. B. [612] (Streckendatei)
    wieseReihe: 16,            // eine Sperre, die länger als das quer in die Wiese ragt, ...
    wieseDichte: 1.2,          // ... und dort weniger Bäume/Steine pro 100 m² hat, gilt als "offene Wiese"
    wieseFaktor: 0.35,         // offene Wiese: Kurve wird so viel seltener gesperrt (sieht künstlich aus)
    waldDichte: 1.5,           // ab so vielen Bäumen/Steinen pro 100 m² wirkt eine Sperre ganz natürlich
    nachbarFaktor: 0.6,        // ist die Kurve davor/danach schon gesperrt, wird diese seltener gesperrt (Abwechslung)
  },

  // --- Abkürzungs-Sperren (Felsbrocken, Tannengruppen, Baumstämme) -------
  // Wo Sperren stehen, rechnet tools/abkuerzungen.mjs aus (-> js/abkuerzungen.js).
  // Wie sie aussehen, steht hier. WICHTIG: Jede Änderung hier stellt die Teile anders auf. Danach
  // nachprüfen, ob die Sperren noch halten:  node tools/abkuerzungen.mjs --pruefen
  // Halten sie nicht mehr, nur die Reihen neu planen (die Wahl der Kurven bleibt gleich):
  //   node tools/abkuerzungen.mjs --nur-reihen --offen tools/abkuerzungen-offen-m2a.json
  sperren: {
    seed: Z.sperren,  // Zufallszahl (gleich = gleiche Sperren und gleiche Themen) (Streckendatei)
    // Thema pro Kurve (seit M2a.1): 'fels' = nur Felsbrocken mit ein paar kleinen Steinen,
    // 'staemme' = nur umgefallene Baumstämme, 'baeume' = nur Tannengruppen.
    // Leer = per Zufall (seed), Nachbarkurven nie gleich. Von Hand: Schlüssel = ein
    // Streckenmeter in der Kurve, z. B. { 1350: 'fels', 1496: 'staemme', 1789: 'baeume' }
    themen: S.abkuerzung.sperrThemen,  // (Streckendatei)
    // Beimischung: in der ersten Kurve mit Thema "in" wird so ein Anteil der Teile durch
    // "thema" ersetzt (Felsbrocken zwischen den Tannen). anteil: 0 = alle Kurven rein.
    beimischung: { in: 'baeume', thema: 'fels', anteil: 0.2 },
    gruppenAbstand: 40,        // Reihen auf derselben Seite, die weniger weit auseinander sind, gehören zur selben Kurve
    abstandMitte: 6,           // Hindernisse halten so viel Abstand zur Strassenmitte (Asphalt endet bei 3.5, Bankett bei 5.5)
    kroneAbstand: 4.8,         // Tannenkronen bleiben so weit von der Strassenmitte weg (nahe der Strasse nur junge, kleine Tannen)
    reserve: 2,                // Werkzeug: Sperre reicht so viel weiter ins Kurveninnere als die tiefste gefundene Abkürzung
                               // (bis M2a.1: 4; weniger = kürzere Reihen, weniger Teile)
    maxTiefe: 40,              // ... aber höchstens so weit weg von der Strassenmitte
    mindestAbstand: 5,         // zwei Sperren auf derselben Seite stehen mindestens so weit auseinander (Meter)
    luecke: [0.3, 1.2],        // Lücke zwischen zwei Teilen einer Kette (Meter, Kante zu Kante)
    maxLuecke: 1.4,            // nie grösser (das Auto ist 1.8 m breit)
    abstandTeile: 0.2,         // so viel Luft bleibt mindestens zwischen zwei Teilen (nichts steckt ineinander)
    korridor: 1.5,             // was so nah neben der Linie einer Reihe schon steht, zählt für deren Kette mit
    seitlich: 1.4,             // so weit pendeln die Teile seitlich (unregelmässig, keine Mauer)
    schraeg: 18,               // die Kette verläuft bis so viel Grad schräg statt genau quer
    felsHoehe: [2, 3.5],       // Felsbrocken: Höhe (Meter)
    felsFaktor: 0.4,           // Felsbrocken: Kollisionsradius = Breite mal diesem Wert
    felsSicht: 0.45,           // Felsbrocken/Steine: so breit (mal Breite) sieht man sie (für "nichts ineinander")
    felsBegleit: 0.5,          // so oft liegt neben einem Brocken der Kette ein kleinerer (lockere Gruppe statt Reihe)
    begleitSteine: [2, 4],     // Felsen-Kurve: so viele kleine Steine rund um die Brocken
    steinHoehe: [0.5, 1.1],    // ... so hoch
    baumHoehe: [7, 12],        // Höhe der Tannen in den Gruppen (nahe der Strasse kleiner, siehe kroneAbstand)
    jungHoehe: 3.5,            // kleinste Tanne (junge Tannen vorne an der Strasse; kleiner geht nicht, dann steht dort keine)
    baumBegleit: 0.6,          // so oft bekommt eine Tanne der Kette 1–2 Nachbarn (Gruppe statt Reihe)
    baumAbstand: [1.6, 2.6],   // Abstand der Nachbarn in der Gruppe
    stammLaenge: [4, 8],       // umgefallene Stämme: Länge (Meter)
    stammKurz: 2.5,            // ... kürzer nie (wenn Platz fehlt, wird gekürzt)
    stammDicke: [0.7, 1.0],    // ... Durchmesser
    stammStapel: [1, 3],       // ... so viele übereinander/nebeneinander
    stammDrehung: 22,          // ... so viel Grad schräg (zufällig)
    stammSeiten: 7,            // ... Ecken des Zylinders (Low-Poly)
    stammKreisAbstand: 0.6,    // ... Kollision: alle so viele Meter ein Kreis
    stammAufliegen: 0.8,       // ... Achse so viele Radien über dem höchsten Geländepunkt darunter
    aeste: [2, 4],             // ... abgebrochene Äste pro Stamm
  },

  // --- Strassenrand: Leitplanken, Holzzäune, Schilder (Meilenstein 2a) ---
  // Wo was steht, wird beim Laden aus der Strecke abgeleitet (js/strassenrand.js).
  // Gleicher seed = gleiche Zäune und Lücken bei jeder Fahrt.
  // --- Schneewall (M11a, js/schneewall.js): weicher Rand der Gletscher-Etappe statt Leitplanken ----------------
  // Wo: Streckendatei strassenrand.schneewall { an, ohne: [[von, bis, seite]] }; sonst (Alpen, Finnland) keiner.
  // Fährt man hinein, taucht das Auto ein, wird gebremst und rutscht wieder heraus. Keine Wand-Strafe, keine MOTOR-Leuchte.
  schneewall: {
    abstand: 0.3,              // so viele Meter hinter dem Bankett beginnt der Wall (innere Kante)
    breite: 2.2,               // Breite des Walls (Meter, quer)
    hoehe: 1.0,                // Höhe über der Strasse (Meter) ...
    welle: 0.15,               // ... mal 1 ± diesem Anteil (unregelmässig, sieht geschaufelt aus)
    autoHalb: 0.9,             // halbe Autobreite: ab hier berührt die Karosserie den Wall
    tiefeVoll: 0.5,            // ab so viel Eintauchen (m) bremst er voll ...
    verlustJeSek: 0.5,         // ... so viel vom Tempo je Sekunde Kontakt (Richtwert Lino: 40 bis 50 %)
    schlucken: 6,              // das Tempo IN den Wall wird so schnell geschluckt (1/s, taucht ein statt abzuprallen) ...
    reibung: 0,                // ... und kostet mal diesem Wert Tempo entlang des Walls (M11a gemessen: bremst wie eine
                               // Bremse und macht den Wall in Kehren eher besser, darum 0)
    feder: 9,                  // schiebt mit so viel m/s² je Meter Eintauchen zur Strasse zurück
    herausJeSek: 1.2,          // ... und direkt an der Position mit so viel m/s je Meter Eintauchen (auch im Stand)
    ausrichten: 0.7,           // schaut die Nase in den Wall, dreht er sie so schnell (rad/s) parallel zum Wall ...
    wegWinkel: 0.1,            // ... und noch so viel (ca. 6°) zur Strasse hin;
    ausrichtenBis: 12,         // ... voll nur bis so viel m/s (ca. 43 km/h), schneller weniger (keine Lenkhilfe in Kehren)
    ausrichtenEis: 0.2,        // ... auf Eis nur so ein Anteil davon
    tiefeMax: 1.0,             // tiefer kommt das Auto nicht (kein Abkürzen durch den Wall)
    drehBremse: 1.5,           // bremst ein Drehen des Autos im Schnee (Anteil je Sekunde)
    kreuzungLuecke: 45,        // an Abzweig/Einmündung so viele Meter um die Kreuzung: Lücke für den Stummel
    mindestLaenge: 8,          // kürzere Wall-Stücke weglassen
    schritt: 4,                // Form: alle so viele Meter ein Querschnitt
    farbeOben: '#f6f9ff',      // oben: Schneeweiss
    farbeInnen: '#dfe8f4',     // zur Strasse: hell, leicht bläulich
    farbeSchatten: '#9fb4d6',  // aussen: blauer Schatten
    stangenAbstand: 30,        // rot-weisse Schneestangen auf dem Wall: alle so viele Meter (je Seite versetzt)
    stangeHoehe: 1.8,          // so hoch über dem Wall (Meter) ...
    stangeBreite: 0.12,        // ... so dick ...
    stangeTeile: 4,            // ... in so vielen rot-weissen Stücken
    stangeRot: '#d8262a', stangeWeiss: '#f6f6f6',
    stangeBlau: '#2456d8',     // M11b: Pistenstangen rechts blau (Streckendatei strassenrand.schneewall.pistenStangen)
    tonWucht: 0.45,            // Aufprall-Ton (Material "weich") mit so viel der Wucht: dumpf und gedämpft
    staubJe: 1.2,              // weisser Schneestaub beim Eintauchen: so viele Wölkchen je m/s ...
    staubMax: 18,              // ... höchstens so viele
    // M11a.1: Hohlweg (Streckendatei hohlwege): statt des niedrigen Walls eine breite, schräge Schneebank (Physik gleich)
    bankHoehe: 2.0,            // so hoch über der (abgesenkten) Strasse ist die Kante oben (Meter, ± welle)
    bankInnen: 2.6,            // so breit ist die schräge Innenseite (Meter quer: Neigung ca. 37°, keine senkrechte Mauer)
    bankOben: 1.6,             // so breit ist die Krone oben (mit Schneehaube)
    bankAussen: 3.0,           // so breit fällt sie aussen zum Gelände ab
    haube: 0.25,               // Schneehaube: so weit steht die Kante oben über (Meter)
    felsAlle: [14, 30],        // ab und zu Fels in der Bank: alle so viele Meter (von … bis, je Seite)
    farbeBankUnten: '#e2eaf5', // Innenseite unten (hell: die graue Fahrbahn muss sich klar abheben, Kontrast ≥ 40)
    farbeBankInnen: '#eef3fa', // Innenseite oben
    eigenLicht: 0.18,          // Schnee der Bank leuchtet so viel selbst (Streulicht): auch die Schattenseite bleibt hell (Kontrast)
    farbeFels: '#6c7079',      // Fels im Schnee (oben etwas heller: farbeFelsHell)
    farbeFelsHell: '#8f949c',
    stangenTiefschnee: true,   // ohne Wall stehen die Schneestangen am Rand des Tiefschnees (wie bisher alle 30 m)
  },

  // --- Hohlwege (M11a.1, js/hohlweg.js): eingesenkte Schneestrasse (Streckendatei hohlwege [{ von, bis }]) ----------
  hohlweg: {
    tiefe: 0.8,                // so viel liegt die Strasse tiefer (Meter, Richtwert 0.5 bis 1) ...
    rampe: 35,                 // ... ein- und ausgefahren über so viele Meter (sanft, kein harter Schnitt)
  },

  // --- Fangnetze (M11b, js/fangnetz.js): orange Netze und Fangzäune im Skigebiet (Streckendatei fangnetze) ----------
  fangnetz: {
    abstand: 2.0,              // so weit hinter dem Bankett steht das Netz (Meter; M11b.1: 2.0 statt 0.6, nicht mehr direkt am Fahrbahnrand)
    hoehe: 1.6,                // Höhe des Netzes (Meter)
    hoeheZaun: 1.1,            // Höhe des Fangzauns (Meter)
    schritt: 2,                // alle so viele Meter ein Punkt der Netzlinie (Pfosten jeden zweiten)
    kreisAbstand: 0.8,         // Kollision: alle so viele Meter ein Kreis ...
    kreisRadius: 0.35,         // ... mit diesem Radius (rand 'zaun': Wand mit Wand-Strafe)
    farbe: '#ff6a10',          // Netz orange
    farbeDunkel: '#c8460a',    // Kante, Maschen-Schatten
    pfosten: '#3a3d44',        // Pfosten dunkelgrau
    leuchten: '#3a1404',       // etwas Eigenlicht, damit das Orange auch im Schatten leuchtet
    // Trockenmauer (M16a, art 'mauer', Sierra Seca): Abstand hinter dem Bankett, Höhe und Dicke (m), bruch = so oft ist ein Stück eingefallen
    mauer: { seed: 1650, abstand: 1.3, hoehe: 0.95, dicke: 0.7, bruch: 0.1, farben: ['#d6b88a', '#c4a070', '#b78c5e', '#cfae80', '#a98058'], fuge: '#6e4a30' },
  },

  // --- Skigebiet-Deko (M11b, js/skigebiet.js): Tribüne in der Zielarena, Pistenkreuzungen (Schild und Spuren) -------
  // --- Schlucht mit Brücke (M16b, js/schlucht.js, Streckendatei schluchten, Sierra Seca) -------
  schlucht: {
    tiefe: 26,                 // so tief (m) ist sie, wenn die Streckendatei nichts sagt
    weit: 170,                 // so weit (m) reicht sie links und rechts der Strasse ...
    gerade: 15,                // ... bis so weit neben der Strasse sind die Kanten gerade (quer zur Strasse)
    schwung: 26, weiter: 9, zacken: 2.2, // weiter draussen: so weit schwingt sie hin und her, so viel breiter (je Seite), so zackig sind die Kanten (m)
    rand: 6.5,                 // die Felsplatte am Rand reicht so weit (m) ins Land (darunter liegt das Gelände tiefer)
    stufe: 24, stufeAb: 26,    // jenseits steigt das Land zu einer Felsstufe an: so hoch (m), ab so weit neben der Strasse. Man sieht sie von weitem
    schritt: 4,                // Felswand: alle so viele Meter ein Streifen
    wand: [[0, 0], [0.5, -0.1], [0.9, -0.28], [2.1, -0.31], [2.5, -0.55], [3.8, -0.58], [4.4, -0.82], [9, -0.93], [16, -1]], // Querschnitt: Meter hinter der Kante, Tiefe (Anteil)
    grundDunkel: 0.5, bach: 2.2, // der Grund ist so viel dunkler als der Sand oben; halbe Breite des Bachs (m)
    wandZacken: 1.1,           // so unregelmässig ist die Wand (m)
    tafelVor: 120,             // Warndreieck so viele Meter vor der Brücke
    ausloesen: 0.3,            // Auto-Mitte so weit (m) hinter der Kante: Absturz
    // Brücke: Fahrbahn 7 m, dazu die Randsteine: von innen bis halb (m neben der Mitte), so hoch, so lang je Stein; Platte dick, Bogen
    bruecke: { innen: 3.55, halb: 4.05, hoch: 0.14, stein: 2, dick: 1.1, bogen: 3, pfeiler: 4, stich: 9 },
    turm: { abstand: 6.6, breite: 1.1, hoch: 3.6 }, // Steinpfeiler an den vier Ecken (Hindernis)
    farben: { band: ['#c4714a', '#a9502c', '#d9935f', '#8c3f25', '#b8623a', '#7c3b24', '#a5623a', '#b98050'], kante: '#d29a63', stein: '#b99a72', steinHell: '#d8bd92', bach: '#3f8f88', ufer: '#6f7a3a', warnRot: '#d41a1a', warnWeiss: '#f4f0e4' },
  },

  // --- Felstunnel (M16b, js/tunnel.js, Streckendatei tunnel, Sierra Seca) -------
  tunnel: {
    dunkel: 0.016,             // DIE Schraube für die Dunkelheit im Tunnel ohne Licht: Anteil der Tages-Helligkeit (0.005 = schwarz, 0.03 = deutlich heller)
    dunkelNacht: 0.004,        // ... nachts (dunkler als draussen im Mondlicht)
    rampe: 13,                 // so weit (m) fällt das Tageslicht an beiden Enden hinein
    form: [[5.6, -1.2], [5.6, 1.6], [5.0, 4.0], [3.2, 5.9], [0, 6.7]], // halber Querschnitt der Röhre: Meter neben der Mitte, Höhe über der Strasse
    ring: 3, rauh: 0.9,        // alle so viele Meter ein Ring, so unregelmässig (m) ist der Fels innen
    rippe: 14, reflektor: 12,  // alle so viele Meter ein Steinbogen, ein Paar Reflektoren (m)
    breite: 78, hoehe: 19, schritt: 5, // Felsrippe: so weit nach links und rechts, so hoch (m), Streifen
    kreis: 0.35,               // Kollision: Radius der Kreise in der Wand
    kameraBreite: 4.3, kameraLuft: 0.75, // Kamera in der Röhre: höchstens so weit neben der Mitte, so viel Luft zur Decke (m)
    vogel: { hoch: 4.4, naeher: 1.5, ab: 42, bis: 4, raus: [5, 32] }, // Vogelperspektive: taucht ab 42 m davor auf 4.4 m über dem Auto, nach dem Ausgang wieder hoch
    sichtAb: 420,              // so weit (m) vor dem Tunnel beginnt die Dunkelheit zu rechnen (darüber kostet sie nichts)
    tafel: { vor: 190, hoch: 2.3, gross: 1.5, blau: '#1c56a8' }, // Schild vor dem Tunnel (Tunnelbogen mit Licht)
    hall: { pegel: 0.5, zeit: [0.043, 0.071], rueck: 0.46, grenze: 1900 }, // Motor-Hall: Stärke, zwei Echos (s), wie lange sie nachklingen, dumpfer ab (Hz)
    farben: { innen: ['#8a5a40', '#7a4c36', '#96654a', '#6e4432'], band: ['#a9502c', '#8c3f25', '#c4714a', '#d9935f', '#dcaa74'], bogen: '#d8bd92', rippe: '#a08462', reflektor: '#ffb040', rot: '#d41a1a', weiss: '#f4f0e4' },
  },

  // --- Dorf mit Torbogen und Fest (M16b, js/dorf.js, Streckendatei dorf, Sierra Seca) -------
  dorf: {
    // Tor: Breite der Öffnung steht in der Streckendatei. turm = Breite eines Turms, turmHoch, tief (längs), Bogen ab kaempfer, oben = Unterkante der Glocke (m)
    tor: { turm: 3.2, turmHoch: 7.4, tief: 2.4, kaempfer: 3.2, bogen: 0.9, oben: 6.2,
      vogel: { hoch: 2.9, naeher: 2.2, ab: 38, bis: 9, raus: [9, 30] } }, // Vogelperspektive: taucht vor dem Tor und fährt mit hindurch
    mauer: { hoch: 2.6, dick: 0.6 },
    kirche: { schiff: 6, first: 8.6, turm: 14 }, // Höhen (m)
    girlande: { hoch: 5.6, neben: 7.6, schritt: 0.75, wimpel: 0.5, schein: 0.28, lichter: ['#ffd27a', '#ff8a5a', '#fff0b8', '#7ad0ff', '#ff9ad0'] }, // Höhe, Mast neben der Mitte, Abstand der Wimpel (m)
    farben: { wand: '#f6efe0', sockel: '#c9a06a', ocker: '#dfa64a', ziegel: '#c25a36', fenster: '#2a2420', holz: '#6b4426', brett: '#a87848', glocke: '#b8893a', stange: '#4a4038', seil: '#5a4a38', uhr: '#fdf8ea', birne: '#ffe9a8', box: '#23211f', hose: '#2a2a34', hemd: ['#d8262a', '#f4f0e4', '#2f7ab0'], haut: '#c89468', hut: '#caa45a', gitarre: '#b86a2c',
      rot: '#d02428', gelb: '#f4c21c', warnRot: '#d41a1a', warnWeiss: '#f4f0e4', wimpel: ['#d8262a', '#f4c21c', '#2f8fd0', '#f07a1c', '#3aa655', '#e85aa0', '#f4f0e4'] },
  },

  // --- Tiere und Zuschauer auf der Strasse (M16b, js/hindernisse.js, Streckendatei hindernisse, Sierra Seca) -------
  hindernisse: {
    strafe: { stiere: 4, sonst: 2 }, // Strafsekunden je Treffer (Tempoverlust wie bei den Skifahrern: querung.wandWinkel)
    kriechTempo: 15,           // darunter (km/h) gibt es keinen Treffer, sie gehen zur Seite
    groesse: { stiere: 1.25, esel: 1.3, schafe: 1.4, ziegen: 1.5, leute: 1.15, hirte: 1.2 }, // mal so gross wie gebaut
    sprung: { dauer: 0.7, hoch: 0.9, weit: 4.5 }, // getroffen: springt in so viel Sekunden so hoch und so weit (m) zur Seite
    gehen: { dauer: 1.1, weit: 3, ab: 2.6 },      // Schritttempo: ab so vielen Metern vor dem Auto geht es zur Seite
    sichtweite: 480,           // so weit (m) sind sie zu sehen
    ton: { weit: 95, alle: [0.9, 2.6] }, // Laute, wenn man näher ist als so viele Meter, alle so viele Sekunden
  },

  // --- Kulisse der Sierra (M16b, js/sierrakulisse.js, Streckendatei kulisse): reine Optik -------
  sierraKulisse: {
    weit: 900,                 // so weit (m) sind Mühlen und Filmkulisse zu sehen (Burg und Viadukt weiter)
    muehle: { r: 3.4, hoch: 9.5, fluegel: 7.6, tempo: 0.75 }, // Radius, Höhe, Länge der Flügel (m), Drehung (Bogenmass/s)
    burg: { r: 62, huegel: 27, bau: 1.45 }, // Hügel: Radius, Höhe (m)
    geier: { gross: 2.4, tempo: 10, weit: 600 }, // Grösse, Flugtempo (m/s), so weit zu sehen
    laeufer: { zahl: 3, alle: [7, 17], vor: [30, 1.35], lat: 15, tempo: [5, 8.5], gross: [0.7, 1.15] }, // Steppenläufer: alle so viele Sekunden, so weit voraus (m + s mal Tempo), Start neben der Mitte
    zug: { gross: 1.45, breit: 4.4, bogen: 12, pfeiler: 2.6, stueck: 180, beschl: 1.6, rauch: { zahl: 44, takt: 0.14, leben: 6, steigt: 3.4, gross: 1.2, wind: [0.9, 0.5], farbe: '#d8d2c8' } },
    farben: { weiss: '#f6efe0', sockel: '#c9a06a', holz: '#6b4426', dach: '#8a4a2c', segel: '#e8dcc0', dunkel: '#2a2420', mauer: '#c0935e', mauerDunkel: '#9a7044', sand: '#c8955c', fels: '#a9552f', kaktus: '#4f7a3c', geier: '#2c2320', geierHell: '#4a3c34', laeufer: '#e0bc72', laeuferDunkel: '#8a6234',
      stein: '#b08a5e', steinHell: '#cfae80', schiene: '#5a4a42', lok: '#23211f', lokRot: '#a8262a', messing: '#d8a840', rad: '#8a2420', lampe: '#ffe9a8', wagen: ['#8c3a2a', '#c8a05c', '#4a6a5c'], wagenDach: '#5a4a3c', fenster: '#ffdf9a' },
  },

  // Querende Skifahrer an den Pistenkreuzungen (js/querung.js, Streckendatei pistenkreuzungen[].querung). Seit M12a.1 vom Auto
  // ausgelöst (vorher fester Takt): sie warten versteckt nahe an der Strasse und sind da, wenn das Auto ankommt
  querung: {
    arten: {
      // LÜCKE: wenige Skifahrer, ruhig und versetzt, dazwischen eine fahrbare Lücke (lenken statt bremsen).
      // tempo = quer über die Fahrbahn (m/s), abstand = zwischen zwei Skifahrern (m), breite = Lücke von Skifahrer zu Skifahrer (m,
      // davon frei für das Auto: breite − 2 × radius − Autobreite), spuren = Versatz längs der Strasse (m), streu = kleine Unordnung (m)
      luecke: { tempo: 3.8, abstand: 2.4, breite: 5.8, spuren: [-1.6, 1.2, -0.2], streu: 0.6 },
      // SCHWARM: viele, dicht, keine Lücke (bremsen). versatz = Mitte des Schwarms gegen die Strassenmitte bei der Ankunft (m bergwärts),
      // vorsprung = der Erste fährt so viele Meter voraus (man sieht früh, dass gleich alle kommen)
      schwarm: { tempo: 8, abstand: 1.5, versatz: 1, vorsprung: 4, spuren: [-2.8, 1.6, -1.6, 2.8], streu: 0.3 }, // (abwechselnd vorne und hinten: jede Linie trifft zwei)
    },
    schraeg: 0.14,             // auf der Strasse so viele Meter längs je Meter quer (leicht schräg)
    anfahrt: 8.5,              // vom Versteck bis zur Strasse höchstens so schnell (m/s) ...
    startTempo: 1.5, beschl: 8, // ... Tempo beim Losfahren (m/s) und Anfahren/Abbremsen (m/s²)
    reihe: 4,                  // im Versteck so viele nebeneinander ...
    platzAbstand: [1.0, 1.1],  // ... so weit auseinander (Meter längs und quer zur Strasse)
    setzVor: 330,              // die Gruppe steht da, sobald das Auto so nahe ist (Streckenmeter; dort noch nicht zu sehen)
    kriechTempo: 10,           // unter so vielen km/h gibt es keinen Treffer (die Skifahrer bleiben vor dem Auto stehen)
    halteLuft: 0.4,            // ... so viel Abstand (m) halten sie dann zum Auto
    weiterAb: 7,               // ... und fahren weiter, wenn das Auto so weit (m) weg ist
    nah: 40,                   // Treffer und Ausweichen nur rechnen, wenn das Auto so nah (m) an der Kreuzung ist
    stehTakt: 0.8,             // Warten: Haltung wechselt so oft je Sekunde
    randAbstand: 3,            // so weit (m) hinter dem Bankett beginnen Anfahrt- und Auslauf-Kurve
    endVersatz: 1.0,           // die Enden der Wege liegen so weit (m) auseinander (alle in der Verdeckung)
    endRampe: 8,               // auf den letzten so vielen Metern keine Schwünge mehr (Figur bleibt in der Verdeckung)
    tempo: 10,                 // Auslauf den Hang hinunter: so schnell (m/s)
    schwung: 2.2, welle: 9,    // Schwünge im Auslauf (nicht auf der Strasse): so breit (m), alle so viele Meter ein ganzer Bogen
    sichtweite: 400,           // weiter weg als so viele Meter (von der Kamera) wird kein Skifahrer gezeichnet (die Gruppe steht erst ab setzVor da)
    wegTakt: 0.05,             // Weg vorberechnet alle so viele Sekunden
    // (Bilder und Farben der Skifahrer: Block skifahrer; M11c: 3.4 m und Mitwachsen ab 50 m – entfernt)
    radius: 0.6,               // Treffer: Skifahrer-Kreis (m) gegen die Auto-Front
    strafe: 2,                 // Strafzeit je getroffenem Skifahrer (s, auf die Rennzeit)
    wandWinkel: 45,            // Tempoverlust wie ein mittlerer Wandtreffer: Einschlag mit so viel Grad (js/wand.js, 48 %)
    // Sturz: purzeln (so viele Bilder in so vielen s), liegen (s), aufstehen (s), dann fährt er weiter bis zum Ende seines Wegs
    fall: { purzeln: 0.5, bilder: 4, liegen: 1.5, aufstehen: 0.5 },
    // M11c.1 Ton: Treffer = kurzer hoher „Hoppla“-Doppelton (Dreieck, Tonhöhe von → bis, Dauer s) zum weichen Aufprall;
    // Skifahrer in der Nähe = leises Gleiten/Schaben (Bandpass-Rauschen, im Schwungtakt lauter/leiser), bis ca. 30 m
    ton: {
      hoppla: { form: 'triangle', toene: [[560, 840, 0.07], [820, 560, 0.1]], pause: 0.025, pegel: 0.16, abstand: 0.15 }, // (abstand: höchstens alle so viele s)
      gleiten: { pegel: 0.5, radius: 30, referenz: 4, rolloff: 1.2, filter: 2800, q: 0.9, schwungHz: 1.0, schwungTiefe: 0.45 },
    },
  },
  skigebietDeko: {
    stufeHoehe: 0.5, stufeTiefe: 0.9, // Tribüne: Stufen (Meter)
    segment: 2.4,              // je so viele Meter eine Gruppe von 4 gemalten Zuschauern
    beton: '#b8bcc4', betonDunkel: '#8a8f99',
    jacken: ['#d8262a', '#2456d8', '#f0c020', '#2a9a4a', '#ff6a10', '#e040a0', '#20242c'], // bunte Winterjacken
    spurBreite: 8,             // Pistenkreuzung: so breit ist das Spurenband (Meter entlang der Strasse) ...
    spurWeite: 30,             // ... und so weit reicht es links und rechts der Mitte
    spur: '#ffffff', spurDunkel: '#d6dfea',
    schildVor: 40,             // Schild "Pistenkreuzung" so viele Meter vor der Kreuzung (rechts)
    schildHoehe: 1.4, schildGroesse: 1.1, // Unterkante und Grösse der Tafel (Meter)
    kanteBreite: 1.2,          // Funpark: farbiger Streifen an der Kicker-Kante (Meter entlang der Strasse)
    kickerFarben: ['#d8262a', '#ff6a10'], // Streifen rot / orange (M11b.1, vorher blau/orange)
    // M11b.1: Kicker sichtbar machen (nur Optik, keine Kollision): Schneewände links und rechts der Rampe, dunkles Band
    // unter der Lippe, Tor mit Banner über dem Anlauf, oranger Fangzaun neben dem Landehang
    kickerWand: { anlauf: 22, hoehe: [0.25, 1.2], breite: 0.9, abstand: 0.15, fahnen: 6 }, // Länge vor der Kante, Höhe über der Piste (Anfang/Kante), Breite, Abstand zur Fahrbahnkante, Fahne alle so viele Meter
    kickerSchatten: 2.2,       // dunkles Band hinter der Lippe (Meter entlang der Strasse)
    kickerTor: { vor: 16, hoehe: 6.8, banner: 1.5, abstand: 2.6, dicke: 0.35 }, // Tor so viele Meter vor der Kante, Höhe, Banner-Höhe, Pfosten neben der Fahrbahnkante, Pfostendicke
    kickerZaun: { hoehe: 1.0, abstand: 1.0 }, // Fangzaun am Landehang: Höhe, Abstand hinter dem Bankett
    kickerWandFarbe: '#c4d1e3', kickerWandDunkel: '#97a8c2', kickerSchnee: '#f4f8fd', kickerSchattenFarbe: '#4f5b72',
    torFarben: ['#ff6a10', '#2456d8', '#f6f6f6'], zaunFarbe: '#ff6a10', pfostenFarbe: '#30343c',
    fahnenFarben: ['#d8262a', '#f0c020', '#2456d8', '#2a9a4a'], fahneHoehe: 3.2, fahnenAbstand: 25, // Fahnen am Funpark
  },

  // --- Seilbahn (M11b, js/seilbahn.js): Gondelbahn Talstation – Bergstation im Skigebiet (Streckendatei seilbahn) ----
  seilbahn: {
    // M11c.1: Umlaufbahn mit Kabinen als Pixel-Sprites (js/gondelbild.js), Masten auf den Kuppen, zwei Stationen
    spur: 6,                   // Abstand der zwei Seile (hinauf / hinunter) = Durchmesser der Seilscheibe (Meter)
    durchhang: 2,              // Seil hängt zwischen zwei Stützen so viele Prozent der Spannweite durch (Kettenlinie)
    bodenFrei: 8,              // so viel Platz bleibt mindestens unter dem Seil (auch über der Strasse)
    strasseAbstand: 6,         // Masten mindestens so weit neben dem Bankett
    mastMin: 10, mastMax: 30,  // Masten so hoch (Meter über dem Gelände, so niedrig wie möglich, höchstens mastMax)
    spannMin: 40, spannMax: 260, // Abstand zwischen zwei Stützen (Meter)
    mastUnten: 1.6, mastOben: 0.8, // Stütze unten / oben so dick (Meter)
    mastFarbe: '#7d848f', rollenFarbe: '#30343c', seilFarbe: '#30343c',
    tempo: 5.5,                // Kabinen auf der Linie so schnell (m/s) ...
    tempoStation: 1.0,         // ... in der Station so langsam ...
    bremsWeg: 20,              // ... dazwischen weich über so viele Meter
    pendelZeit: 3.2,           // die Kabinen pendeln leicht (±1 Pixel) mit dieser Dauer (s)
    kabineHoch: 2.4,           // Kabine so hoch (Meter; für die Grössenstufe des Bildes)
    bild: [2.9, 4.8],          // Kabinen-Bild so breit und hoch (Meter, mit Gehänge und Klemme)
    gondelFarben: ['#d8262a', '#f2c200', '#1f5fe0', '#eef1f6', '#1fa83a', '#ff7a00'], // Kabinen abwechselnd
    // Stationen (lokal: a entlang der Linie, + = zur Linie hin; Mitte = Seilscheibe): Perron, Maschinenhaus hinten, Dach
    station: { hinten: -10, vorn: 8, haus: -4, breit: 7, perron: 1.0, seilHoehe: 4.6, hoch: 6.5, dach: 1.6,
      beton: '#b8bcc4', wand: '#d9d2c3', glas: '#3a5a78', dachFarbe: '#b8352a', dachUnten: '#6b3a30',
      scheibe: '#9aa2ad', scheibeRand: '#30343c', holz: '#8a5a3a', holzDunkel: '#6b4630' },
  },

  // --- Eisseen (M11a.1, js/eissee.js): kleine gefrorene Seen auf der Strasse der Gletscher-Etappe ------------------
  // Wo und wie gross: Streckendatei eisseen [{ s, laenge, breite }]; Farben: umgebung.farben (see…). Sonst keine.
  // Auf dem See ist der Boden überall Eis (Griff wie die Eis-Strasse: untergrund.eis), nichts steht darauf.
  eissee: {
    uferWelle: [0.06, 0.035],  // Ufer nicht ganz rund: Radius mal 1 ± diese Anteile (3- und 5-fache Welle)
    gelaendeUnter: 0.12,       // Gelände unter der Eisfläche so viel tiefer als die Strasse (Meter, unsichtbar)
    randGelaende: 8,           // ums Ufer so viele Meter weicher Übergang ins normale Gelände (sanfter Schnee-Rand)
    freiRand: 3,               // so viele Meter ums Ufer stehen keine Steine, Bäume oder Tiere
    heben: 0,                  // Eisfläche so viel über der Strasse (Meter; 0 = gleich hoch, liegt per polygonOffset über der Schnee-Strasse, Schatten darüber)
    randTiefe: 0.2,            // dunkle Kante des dicken Eises: so tief nach unten (Meter)
    spalten: 16,               // Form: so viele Stücke quer über den See
    pixelJeMeter: 3,           // Pixel-Textur: so viele Pixel je Meter (eine Leinwand je See)
    randAb: [0.84, 0.94],      // ab diesem Anteil des Radius wird das Eis zum Ufer hin dunkler (zwei Stufen)
    staubSchwelle: 0.72,       // Schneestaub-Flecken: Rauschen über diesem Wert (kleiner = mehr Staub)
    staubEnde: 0.7,            // ab diesem Anteil der halben Länge liegt mehr Schnee auf dem Eis (Ein- und Ausfahrt)
    risse: [7, 10],            // so viele Risse je 80 m Seelänge (von … bis)
  },

  // --- Skifahrer-Bilder (M11c.1, js/skifahrerbild.js): echte Skifahrer im Pixel-Stil (Querungen und Pisten) ---------
  skifahrer: {
    bild: 2.0,                 // ein Bild ist so gross (Meter, quadratisch); die Person darin ist 1.7 m
    fuss: 0.035,               // Unterkante der Ski liegt so hoch im Bild (Anteil): dort steht das Sprite auf dem Boden
    grossAb: 20,               // Figur auf dem Bildschirm mindestens so viele Pixel hoch: Stufe gross (32-Pixel-Bilder) ...
    mittelAb: 10,              // ... mindestens so viele: mittel (16 Pixel), darunter klein (8 Pixel). Nie hochskaliert
    // Jacken: [Farbe, zweite Farbe für Brust- und Ärmelstreifen, 'muster' = ganze Jacke schräg gestreift] (fest je Nummer)
    // (kräftig und eher dunkel: die präparierte Piste ist bläulich-grau, Helligkeit ca. 133, der Tiefschnee ca. 190)
    jacken: [['#e8231e', '#20242c'], ['#ffd000', '#1d2a6b'], ['#ff6a00', '#1d2a6b'], ['#1546c8', '#ffd21a'],
      ['#0f8a2c', '#f2f4f8'], ['#e0126e', '#20242c'], ['#f4f6fa', '#c8102e', 'muster'], ['#00807c', '#ffd21a'], ['#6a1fc0', '#ffd21a']],
    hosen: ['#20242c', '#2b3a5c', '#4a4f58', '#3a2a4a'], // dunkle Hosen
    helme: ['#f4f6fa', '#20242c', '#d8262a', '#1f6fff', '#ffd21a'], // Helme
  },

  // --- Felsgruppen (M11c.1, js/felsgruppen.js, Streckendatei felsgruppen): grosse eingeschneite Brocken, hinter denen
  // Skifahrer auftauchen und verschwinden (nie sichtbar aus dem Nichts). Kollision wie ein Findling
  felsgruppen: {
    hoehe: 4.4,                // Hauptbrocken so hoch (Meter; eine Figur in seiner Mitte ist ganz verdeckt)
    breite: 0.8,               // Radius = Höhe mal so viel
    neben: 3,                  // so viele kleinere Brocken rundherum
    schneeAb: 0.55,            // Flächen, die flacher sind als das (Normale nach oben), tragen Schnee
    fels: ['#5d636e', '#4b505a', '#6c727d'], schnee: '#f2f6fc', schneeSchatten: '#d4deec',
    schneeTief: '#b9c8de',     // Schneehaufen (M12a.1): steile Seite im Schatten (hebt sich vom Hang ab)
    rot: ['#a4522e', '#8a4226', '#b9653c'], rotOben: '#dba673', // M16a: rote Felsblöcke (art 'rot')
  },

  // --- Tafelberge (M16a, js/tafelberge.js, Streckendatei tafelberge): Farben der vier Felsbänder und des flachen Dachs ------
  tafelberge: { farben: ['#a9502c', '#8c3f25', '#c4714a', '#d9935f'], dach: '#dcaa74' },

  // --- Skipiste (M11a.1, js/skipiste.js): reine Deko am Hang (Streckendatei skipiste), keine Kollision, kein Ton -------
  skipiste: {
    farbe: '#fbfdff',          // präparierte Piste: fast weiss ...
    farbeSpur: '#b6c7e0',      // ... mit bläulichen Rillen längs (Pistenspuren)
    heben: 0.25,               // so viel über dem Gelände (Meter, gegen Flimmern)
    schritt: 6,                // Form: alle so viele Meter eine Reihe (dem Hang nach) ...
    spalten: 4,                // ... und so viele Stücke quer
    stangenAbstand: 14,        // Pistenstangen alle so viele Meter, links rot, rechts blau
    stangeLinks: '#d8262a', stangeRechts: '#1f5fc8',
    stangeHoehe: 1.8,
    // (Skifahrer: Bilder, Grösse und Farben im Block skifahrer; M11c.1: echte Grösse statt 3.2 m)
    // M11c.1: Start in einer Felsgruppe (skipiste.start), Ende hinter der Geländekante (skipiste.bis = Anteil der Piste)
    tempo: [6, 8],             // so schnell (m/s) fahren die Skifahrer (von … bis)
    welle: [8, 11],            // alle so viele Meter ein ganzer Schwung (von … bis; Schwungtakt ca. 0.3 s je Pose)
    schwungMax: 4,             // Schwünge höchstens so breit (m)
    einfahren: 14,             // so viele Meter vom Start (Felsgruppe) bis in die eigene Spur
    sichtweite: 250,           // weiter weg als so viele Meter (von der Kamera) wird kein Skifahrer gezeichnet (M11d: 250 statt 180)
    wegTakt: 0.05,             // Weg vorberechnet alle so viele Sekunden
    // M11d: Lift-Pisten (skipiste.lift): unten Schlange mit so vielen Plätzen je Reihe; stehende Figuren wechseln die Pose
    // so oft je Sekunde (stehen → wippen → auf die Stöcke gestützt)
    schlangeBreite: 4,
    stehTakt: 0.6,
  },

  strassenrand: {
    seed: Z.strassenrand,  // Zufallszahl für Zaun-Felder, Lücken, Tore, kaputte Latten (Streckendatei)
    schneewall: (S.strassenrand && S.strassenrand.schneewall) || null, // M11a: Schneewall (Streckendatei, nur Gletscher)
    tiefschnee: !!(S.strassenrand && S.strassenrand.tiefschnee), // M11a.1: neben der Strasse Tiefschnee statt Gras (Gletscher)
    tiefsand: !!(S.strassenrand && S.strassenrand.tiefsand), // M16a: neben der Strasse Tiefsand statt Gras (Sierra Seca)
    abstand: 6.0,              // Abstand Strassenmitte -> Vorderkante Leitplanke (Bankett endet bei 5.5).
                               // Zaun und Schilder stehen etwas dahinter (siehe versatz)
    puffer: 20,                // so viele Meter vor/nach einer gesperrten Kurve ("nicht schneiden") bleibt die Innenseite frei
    pufferSchneiden: 50,       // ... und so viele bei freien Kurven ("schneiden"): lange Abkürzungen kommen erst
                               // bis ca. 50 m nach der Kurve auf die Strasse zurück
    cpFrei: 8,                 // so viele Meter vor/nach einem Checkpoint-Tor steht nichts (Torpfosten)
    sichtweite: 550,           // Stücke weiter weg von der Kamera werden nicht gezeichnet (sind eh unter 1 Pixel)
    stueckLaenge: 130,         // Leitplanken/Zäune/Schilder werden in Stücken dieser Länge gezeichnet

    planke: {
      an: true,                // false = keine Leitplanken
      // M10c.1: hier keine Leitplanke (Streckendatei strassenrand.ohnePlanke: [[von, bis, seite], ...], Finnland: Seekehre)
      ohne: (S.strassenrand && S.strassenrand.ohnePlanke) || [],
      // M11a: mit Schneewall (Gletscher) gar keine Leitplanken
      hoehe: 0.75,             // Oberkante der Planke über dem Boden
      profil: 0.32,            // Höhe des Wellprofils (Blech)
      pfostenAbstand: 4,       // Abstand der Pfosten (Meter)
      reflektorAlle: 3,        // an jedem 3. Pfosten ein Reflektor (also alle ca. 12 m)
      abhangHoehe: 3,          // Planke auf der Talseite, wenn das Gelände um mindestens so viele Meter ...
      abhangWeite: 8,          // ... auf so vielen Metern hinter der Planke abfällt
      kehrenRadius: 18,        // Kurven enger als dieser Radius gelten als Kehre: aussen immer Planke
      kehreVorNach: 15,        // ... und so viele Meter vor und nach der Kehre auch
      mindestLaenge: 15,       // kürzere Stücke werden weggelassen (keine Schnipsel)
      lueckeFuellen: 12,       // kürzere Lücken zwischen zwei Stücken werden geschlossen
      zufahrtAlle: [180, 320], // ab und zu eine Unterbrechung (Zufahrt): alle so viele Meter Planke ...
      zufahrt: [6, 10],        // ... so lang (Meter)
      endeLaenge: 4,           // Abschluss: auf so vielen Metern ins Gelände abgesenkt ...
      endeAbwinkeln: 0.7,      // ... und so weit nach aussen abgewinkelt
      kreisAbstand: 0.7,       // Kollision: alle so viele Meter ein Kreis
      kreisRadius: 0.28,       // ... mit diesem Radius
    },

    zaun: {
      an: !(S.strassenrand && S.strassenrand.ohneZaun), // false = keine Holzzäune (M11a: Streckendatei strassenrand.ohneZaun, Gletscher)
      versatz: 0.35,           // steht so viel weiter weg als die Leitplanken (randAbstand + versatz)
      hoehe: 1.1,              // Höhe der Pfosten
      latten: [0.4, 0.75, 1.0], // Höhe der Querlatten (2 oder 3 Stück)
      pfostenAbstand: 2.5,     // Abstand der Pfosten
      waldMax: 0.15,           // nur wo der Waldanteil der Strecke kleiner ist (Wiese)
      steilMax: 2.5,           // nicht wo das Gelände 4 m hinter dem Zaun mehr als so viel steigt/fällt
      feldLaenge: [70, 160],   // die Wiese wird in Felder dieser Länge aufgeteilt ...
      quote: 0.55,             // ... so ein Anteil der Wiese bekommt einen Zaun (Ziel 40–70 %)
      beideSeiten: 0.15,       // so oft hat ein Feld auf beiden Seiten einen Zaun (sonst abwechselnd)
      torAlle: [45, 90],       // ein Weidetor (Lücke) alle so viele Meter Zaun
      tor: [4, 6],             // Breite der Lücke (Meter, befahrbar)
      torOffen: 0.5,           // so oft steht das Tor offen (ins Feld gedreht), sonst nur Lücke mit Torpfosten
      latteFehlt: 0.05,        // so oft fehlt eine Latte (kaputte Stelle)
      latteHaengt: 0.03,       // so oft hängt eine Latte auf einer Seite runter
      pfostenSchief: 0.06,     // so oft steht ein Pfosten schief
      schief: 0.06,            // Latten liegen bis so viele Meter schief (leicht unregelmässig)
      kreisAbstand: 0.6,       // Kollision: alle so viele Meter ein Kreis
      kreisRadius: 0.25,       // ... mit diesem Radius (enger als 0.6/0.25: die Autoecke rutscht sonst in die Lücken)
    },

    schilder: {
      an: true,                // false = keine Schilder
      versatz: 1.0,            // stehen so viel hinter der Leitplanken-Linie (randAbstand + versatz)
      warnRadius: 80,          // Kurvenwarnung vor Kurven, die enger sind als dieser Radius (Meter)
      warnVor: [80, 120],      // ... so viele Meter vor der Kurve (bevorzugt 100)
      gruppenLuecke: 120,      // enge Kurven mit weniger Abstand gelten als eine Folge -> Schild "Doppelkurve"
      chevrons: true,          // false = keine Richtungstafeln (KONZEPT.md: Lino mochte früher keine Kurvenpfeil-Schilder)
      chevronRadius: 25,       // Richtungstafeln (Chevrons) aussen in Kurven enger als das
      chevronAnzahl: [2, 4],   // so viele pro Kurve (mehr bei engeren/längeren Kurven)
      kmAlle: 500,             // Kilometertafel alle so viele Meter (0.5, 1.0, ...)
      gefaelleAb: 0.05,        // Schild "Gefälle", wo es über gefaelleStrecke Meter mehr als 5 % bergab geht
      gefaelleStrecke: 150,
      gefahrVor: 60,           // Gefahr-Schilder (Steinschlag, Gefälle) so viele Meter vor der Stelle
      mindestAbstand: 12,      // zwei Schilder auf derselben Seite mindestens so weit auseinander
      blickVor: 20,            // Schilder schauen zur Strasse so viele Meter vor ihnen (zum Fahrer hin)
      warnGroesse: 1.3,        // Kantenlänge der Warn-Dreiecke (Meter, grösser als echt: das Bild ist nur 320x180)
      warnHoehe: 1.4,          // Unterkante der Warnschilder über dem Boden
      chevronGroesse: [0.7, 0.875], // Breite, Höhe der Chevrons
      chevronHoehe: 0.8,       // Unterkante der Chevrons
      kehreGroesse: [0.7, 0.6], // Kehren-Nummern-Tafel (Breite, Höhe)
      kmGroesse: [0.65, 0.38], // Kilometertafel (Breite, Höhe)
      kmHoehe: 1.0,
      kreisRadius: 0.15,       // Kollision: Kreis um den Pfosten
      // --- seit M2a.1 ---
      groesse: 1.2,            // alle Schilder so viel grösser als oben angegeben (1.2 = +20 %, höchstens 1.25),
                               // damit man sie im kleinen Bild (320x180) besser erkennt
      abstandNeu: 60,          // neue Schilder (Tempo, Kühe, Kreuzung) stehen so weit von jedem anderen Schild weg
      sichtWeite: 30,          // neue Schilder: von so weit davor muss man sie sehen ...
      sichtFrei: 0.3,          // ... und so viel Luft bleibt zwischen Sichtlinie und Baumkrone
      talSchilder: true,       // Schilder "Kühe" (vor der grössten Weide im Tal) und "Kreuzung" (vor dem ersten offenen Tor)
      tempo: {                 // Tempo-Tafeln: reine Optik, KEIN Tempolimit im Spiel
        an: true,              // false = keine Tempo-Tafeln
        tal: 80,               // Talabschnitt (kurz nach dem Start)
        kehren: 60,            // vor einer Kurvenfolge mit Kehre
        eng: 50,               // vor einer engen Passage (Kurve enger als engRadius, keine Kehre)
        engRadius: 30,         // ... Meter
        aufheben: 80,          // nach der Folge wieder, wenn danach mindestens aufhebenNach Meter keine enge Kurve kommt
        aufhebenNach: 250,
        startNach: 60,         // Talabschnitt: so viele Meter nach der Startlinie
        vor: [60, 160],        // vor einer Folge: so viele Meter davor (Wunsch, weitester Abstand)
        nach: [60, 200],       // aufheben: so viele Meter nach dem Ende der Folge (Wunsch, weitester Abstand)
        max: 6,                // höchstens so viele Tempo-Tafeln
        groesse: 0.9,          // Durchmesser (Meter, wird noch mit "groesse" oben malgenommen)
        hoehe: 1.4,            // Unterkante über dem Boden
        zurWarnung: true,      // rechts kein Platz (z. B. Felswand)? Dann unter die Kurvenwarnung (gleicher Pfosten)
        hoehePaar: 1.0,        // ... Unterkante der Tafel dort, die Warnung kommt darüber
      },
    },
  },

  // --- Sprünge mit Flugphase (M10c, js/sprung.js) ------------------------
  // Abheben geht nur in einer Sprungzone der Strecke (Streckenfeld "sprung"), sonst fährt das Auto wie bisher.
  sprung: {
    schwerkraft: 9.81,         // Erdbeschleunigung (m/s²)
    SCHWERKRAFT_FAKTOR: 1.0,   // mal die Schwerkraft: kleiner = schwebender und weiter, grösser = schwerer und kürzer
    abhebeSchwelle: 0.04,      // so hoch (m) über dem Boden zählt das Auto als "in der Luft" (kleiner = schon bei Hüpfern)
    abhebeBreite: 4,           // abheben nur so weit (m) neben der Strassenmitte (Fahrbahn; nicht vom Bankett oder der Böschung)
    teilschritt: 0.25,         // Boden-Prüfung in der Luft alle so viele Meter (nie durch den Boden, auch bei Rucklern)
    nickMax: 15,               // Nase hebt/senkt sich in der Luft höchstens so viele Grad
    nickGlaetten: 0.22,        // so schnell (s) folgt die Nase der Flugbahn
    wankenMax: 6,              // Wanken in der Luft höchstens so viele Grad
    maxFlugZeit: 6,            // Notbremse: länger als so viele Sekunden in der Luft = sofort aufsetzen
    // Tempoverlust bei der Landung (Anteil des Tempos). "Senkrecht" = Aufprall senkrecht zum Boden (m/s):
    // bis senkFrei federt das Auto alles weg (sauber, 0 %), bis senkHart steigt der Verlust auf hartMax, darüber bis max.
    verlust: {
      senkFrei: 6.5, senkHart: 11, senkSehrHart: 15, hartMax: 0.25, max: 0.35,
      naseFrei: 4, naseVoll: 16, naseMax: 0.12,  // Nase voran (Grad tiefer als der Boden): ab naseFrei Verlust bis naseMax
      gierFrei: 10, gierVoll: 40, gierMax: 0.10, // schräg gelandet (Grad zwischen Auto und Strasse): bis gierMax
    },
    // M10c.2: Sprungkamera in Stufen (Einstellung SPRUNGKAMERA = AUS / RUHIG / NORMAL, Standard NORMAL). AUS = Kamera wie immer.
    // RUHIG = genau die Kamera von 0.10c.1 (Lino: „zu steif“), NORMAL = die Mitte zwischen 0.10c (zu beweglich) und 0.10c.1.
    // Zum Nachstellen: zurueck (Zoom-Out), heben (Meter), folgenHoehe (kleiner = Kamera hängt der Höhe mehr nach, mehr
    // Blick von oben bei der Landung), ruckAnteil (Ruck in Anteil der Bildhöhe), landenZeit (zurück in den Normalzustand)
    SPRUNGKAMERA_STUFEN: {
      ruhig: {
        zurueck: 0.05,           // beim Abheben so viel weiter zurück (0.05 = +5 %) ...
        heben: 0.24,             // ... und so viele Meter höher
        abhebenZeit: 0.3,        // so schnell (s) zieht sie zurück
        landenZeit: 0.25,        // nach der Landung in so vielen Sekunden wieder normal (Abstand und Höhe, ohne Überschwingen)
        folgenHoehe: 25,         // rund um den Sprung folgt die Kamera der Autohöhe so fest (1/s; normal 12, höher = direkter)
        ruckAnteil: [0.004, 0.006], // Federungs-Ruck bei der Landung: Anteil der Bildhöhe nach unten (sauber .. sehr hart, ganze Bildpunkte, mind. 1) ...
        ruckZeit: 0.1,           // ... und so schnell (s) wieder zurück (kein weiches Zoomen)
      },
      normal: {
        zurueck: 0.10,           // Zoom-Out ca. 7 % (0.10c: 0.2 = 14 %, RUHIG: 0.05 = 3 %)
        heben: 0.39,             // 65 % von 0.10c (0.6 m)
        abhebenZeit: 0.3,
        landenZeit: 0.32,        // zurück in ca. 0.3 s, ohne Überschwingen
        folgenHoehe: 5,          // hängt der Höhe etwas nach (Nachlaufen ca. 0.15 s, Blick bei der Landung höchstens ca. 8–9° von oben)
        ruckAnteil: [0.0095, 0.011], // ca. 1 % der Bildhöhe (180: 2, 270: 3, 360: 4 Bildpunkte)
        ruckZeit: 0.12,
      },
    },
    // Ton (vorhandene Klänge: Schlag, Stein-Aufprall, Jubel; nichts Neues geladen)
    ton: {
      drehzahlHoch: 7,         // in der Luft dreht der Motor mit Gas so schnell frei hoch (1/s, Richtung Begrenzer)
      drehzahlRunter: 3,       // ... ohne Gas so schnell zurück zum Leerlauf
      fangen: 0.35,            // nach der Landung fängt sich der Motor in so vielen Sekunden (wieder Getriebe-Drehzahl)
      windMehr: 0.35,          // Fahrtwind in der Luft so viel lauter (0.35 = +35 %)
      schlagPegel: 0.55,       // (bis 0.10c.1: dumpfer Federungsschlag; seit M10c.2 ersetzt durch wumms.bass)
      kiesPegel: 0.35,         // Schotterknirschen bei jeder Landung
      schnee: { pegel: 0.7, kiesMal: 0.6, tiefpass: 800 }, // M11a: Landung auf Schnee/Eis: Wums leiser (mal pegel), Knirschen leiser und dumpfer (Tiefpass Hz)
      hartPegel: 0.7,          // hart: lauter Schlag mit Knirschen
      auaPegel: 0.6,           // sehr hart: kurzer tiefer "Aua"-Ton dazu
      // M10c.2: Landungs-Wums (Lino: „viel zu leise“). Mit dieser einen Zahl lässt sich der ganze Wums lauter/leiser stellen
      LANDUNG_WUMMS_LAUTSTAERKE: 1.0,
      wumms: {
        stufen: { sauber: 0.4, hart: 0.7, sehrHart: 0.85 }, // Stärke je Landehärte (sehr hart: mehr ginge über −1 dBFS)
        bass: { pegel: 1.6, von: 90, bis: 40, zeit: 0.1, dauer: 0.4, anstieg: 0.012 }, // tiefer Bass-Schlag: Sinus 90 → 40 Hz in 0.1 s
        rauschen: { pegel: 1.2, grenze: 600, dauer: 0.12 },                // gedämpfter Rausch-Stoss (Tiefpass 600 Hz)
        klackPegel: 0.5, klackTempo: 1.3,                                  // Federungs-Klack (helle Transiente)
        aua: { pegel: 1.0, von: 60, bis: 32, zeit: 0.18, dauer: 0.6, wann: 0.05, anstieg: 0.02 }, // sehr hart: tiefes „Aua“
        duckDb: -6, duckDauer: 0.25, duckZurueck: 0.05,                    // Motor kurz leiser (dB, s, Zeitkonstante zurück)
        // M10d (Lino: „etwas lauter“, nur hart und sehr hart): mehr Lautheit bei gleicher Spitze – der Bass klingt länger aus
        // (Faktor auf bass.dauer), der Motor tritt tiefer zurück. rauschen/rauschPegel: Faktoren auf den Rausch-Stoss (gemessen:
        // mehr Rauschen hebt die Spitze über −1 dBFS, darum 1.0). sauber = wie 0.10c.2
        laenger: { hart: { bass: 2.2, rauschen: 1.0, rauschPegel: 1.0, duckDb: -9, duckDauer: 0.3 },
                   sehrHart: { bass: 2.6, rauschen: 1.0, rauschPegel: 1.0, duckDb: -9, duckDauer: 0.3 } },
      },
      jubelAbstand: 40,        // Zuschauer so nah (Meter vor/nach dem Fan-Spot) jubeln beim Abheben
    },
    // Staub/Kies beim Abheben und Landen (vorhandene Staub-Wölkchen, Farbe des Untergrunds)
    staub: { abheben: 8, landungMin: 8, landungMax: 34 },
    // Schatten-Fleck in der Luft: ab so vielen Metern Höhe eine bzw. zwei Dunkelstufen heller, je Meter so viel kleiner
    schatten: { stufe1: 1, stufe2: 2.5, kleiner: 0.06, kleinerMax: 0.3 },
  },

  // --- Kamera -----------------------------------------------------------
  kamera: {
    sichtfeld: 62,             // Blickwinkel (Grad)
    abstand: 6.9,              // Abstand hinter dem Auto
    hoehe: 2.5,                // Höhe über dem Auto
    blickHoehe: 1.2,           // wohin geschaut wird (Höhe über dem Auto)
    blickVoraus: 4,            // wie weit vor das Auto geschaut wird
    nachfuehren: 3.2,          // wie schnell die Kamera der Drehung folgt (höher = direkter)
    fahrtrichtungAnteil: 0.3,  // 0 = nur Blickrichtung des Autos, 1 = nur Fahrtrichtung
    positionGlaetten: 12,      // Glättung der Kameraposition
    wandAbstand: 0.5,          // so viel Luft (Meter) hält die Kamera mindestens zur Felswand (M3a.3)
    sichtweite: 9000,          // weiter weg wird nichts gezeichnet
    // M11b.1: Kamera folgt dem Gefälle (Streckenfeld kameraGefaelle, fehlt = 0: Kamera genau wie bisher, Alpen/Finnland).
    // Bergab geht die Kamera höher und schaut weiter voraus, damit man die Strecke sieht statt nur das Heck. Bergauf und
    // in der Ebene bleibt sie wie bisher. In der Luft hält sie den Wert vom Absprung (Sprungkamera hat Vorrang).
    gefaelle: {
      staerke: S.kameraGefaelle ?? 0, // 0 = aus, 1 = volle Wirkung (Skigebiet)
      schwelle: 0.03,          // erst ab so viel Gefälle (3 %) beginnt die Wirkung
      bis: 0.3,                // ab so viel Gefälle (30 %) wächst sie nicht mehr
      hoehe: 8,                // so viele Meter höher je 100 % Gefälle über der Schwelle (bei 23 %: 1.6 m)
      abstand: 4,              // so viele Meter weiter zurück je 100 % (bei 23 %: 0.8 m)
      voraus: 45,              // Blickpunkt so viele Meter weiter vorn je 100 % (bei 23 %: 9 m) ...
      senken: 0.8,             // ... und so tief wie die Strasse dort (Anteil des Gefälles mal Blick-Abstand)
      hinten: 5, vorne: 35,    // Gefälle der Strasse von 5 m hinter bis 35 m vor dem Auto (schaut voraus: hebt sich vor der Kante)
      glaetten: 1.5,           // Tiefpass (je Sekunde): kleiner = weicher; kein Wackeln auf Kuppen und Mulden
    },
    // M11d: mehrere Kameras (js/kameras.js). HECK = alles oben (unverändert). Umschalten im Rennen mit Taste C (Gamepad und
    // Touch siehe menue.standard.kameraKnopf / KAM-Knopf), Standard-Kamera in EINSTELLUNGEN → STANDARD-KAMERA.
    modi: {
      uebergang: 0.4,          // weicher Übergang beim Umschalten (Sekunden; 0 = direkter Wechsel)
      hinweisDauer: 1.0,       // Name der Kamera so lange einblenden (Sekunden; bei HUD aus keine Einblendung)
      // Vogelperspektive: schräg von oben hinter dem Auto, Auto im unteren Drittel, Horizont oben sichtbar.
      // Winkel von der Kamera hinunter zum Auto = atan((hoehe − autoHoehe) / abstand); die Blickachse ist flacher (Horizont im Bild).
      // M12a: flacher (ca. 39° statt 46°) und das Auto höher im Bild; Abstand zum Auto gleich (ca. 11.6 m, Auto gleich gross).
      vogel: {
        hoehe: 7.9,            // Meter über dem Auto (M11d: 9)
        abstand: 9,            // Meter hinter dem Auto (M11d: 8)
        sichtfeld: 66,         // Blickwinkel senkrecht (Grad), etwas weiter als HECK (62)
        autoImBild: -0.35,     // Lage des Autos im Bild senkrecht (−1 = unterer Rand, 0 = Mitte): ca. ein Drittel von unten (M11d: −0.55)
        autoHoehe: 0.6,        // auf diesen Punkt des Autos (Meter über dem Boden) wird gezielt
        nachfuehren: 2.2,      // wie schnell sie der Drehung folgt (kleiner = weicher als HECK mit 3.2)
        drehMax: 80,           // höchstens so viele Grad je Sekunde (Dreher: Kamera schwenkt nicht ruckartig mit)
        kroneLuft: 0.5,        // so viel Abstand (Meter) zu Baumkronen; sonst rückt die Kamera zum Auto hin ...
        hebenHoch: 8, hebenRunter: 1, // ... oder hebt sich (Auto unter dem Baum) weich darüber (Tiefpass je Sekunde)
        fahrtrichtungAnteil: 0.3, // wie HECK: Anteil der Fahrtrichtung (Drift)
        hoeheGlaetten: 3,      // Tiefpass der Höhe am Boden (je Sekunde)
        hoeheLuft: 5,          // ... in der Luft (Sprung): etwas schneller (kein Zoom, kein Zurückziehen; bergab sonst zu weit weg)
        neigungGlaetten: 1.2,  // Tiefpass der Strassen-Steigung
        neigungAnteil: 0.25,   // Steigung/Gefälle nur schwach: so viel der Strassenneigung kippt den Blick mit
        neigungMin: 10,        // Blick nie flacher als so viele Grad nach unten
        // Horizont-Sicherung: Gelände voraus in diesen Abständen (Meter) prüfen; oben bleiben so viele Grad über dem höchsten
        // Punkt frei (Himmel/Berge). Das Auto rutscht dafür im Bild höchstens bis autoMin nach unten. blickGlaetten = Tiefpass.
        // M12a: nur noch das nahe Gelände bis 300 m (ferne hohe Gipfel dürfen oben abgeschnitten werden; vorher bis 950 m)
        horizontProben: [40, 80, 150, 300],
        horizontLuft: 5,
        autoMin: -0.55,        // (M11d: −0.8 – das Auto stand dann fast dauernd am unteren Rand)
        // M12a: ferne Hänge (600/950 m) nur schwach: oben bleibt ein schmaler Streifen (fernLuft Grad) frei, das Auto rutscht
        // dafür höchstens bis fernAutoMin nach unten (ferne hohe Gipfel dürfen sonst oben abgeschnitten werden)
        fernProben: [600, 950],
        fernLuft: 1,
        fernAutoMin: -0.45,
        blickGlaetten: 2.5,
        // (Billboards von oben: gemessen, nicht verzerrt – Seitenverhältnis wie in HECK; keine Korrektur nötig, Bericht M11d)
        ueberBoden: 2.5,       // mindestens so hoch über dem Gelände unter der Kamera (Meter)
        sichtLuft: 0.6,        // Sichtlinie zum Auto: so viel Luft über dem Gelände dazwischen, sonst hebt sie sich
      },
      // Motorhaube: vorne auf der Haube, Blick geradeaus, Haube leicht unten im Bild (kein Dach, keine Säulen, kein Innenraum).
      // Kamerapunkt je Auto (vor = Meter vor der Wagenmitte, hoch = Meter über dem Boden, blickNeigung = Grad nach unten).
      haube: {
        sichtfeld: 62,         // wie HECK
        nickGrad: 0.8,         // Nicken bei Gas/Bremse höchstens so viele Grad (Federung, sonst bis 4°): sehr schwach
        rollGrad: 0.8,         // Rollen in Kurven höchstens so viele Grad (Federung, sonst bis 5°)
        hubAnteil: 0.3,        // Einfedern (Kuppe/Senke) nur so viel wie sonst
        vorausAnteil: 0.6,     // Blick neigt sich so viel zur Strasse voraus (Kuppe: runter, Senke/Anstieg: hoch)
        vorausMeter: 30,       // ... Steigung der Strasse bis so weit voraus gegen die Neigung des Autos
        vorausGlaetten: 2,     // ... Tiefpass (je Sekunde), kein Wackeln
        vorausLuft: 0.5,       // ... in der Luft (Sprung) fast eingefroren: die Kamera bleibt ruhig
        ruckStoss: 0.35,       // Aufprall/Landung: Stoss (rad/s bei Stärke 1, Nase kurz runter)
        ruckFeder: 90,         // ... gedämpfte Feder: Steifigkeit
        ruckDaempfung: 16,     // ... und Dämpfung (gross = klingt schnell aus, kein Nachwippen)
        ruckWucht: 15,         // Aufprall mit so viel m/s = voller Stoss (weniger: anteilig)
        ruckLandung: 0.6,      // Landung: Stoss mal Härte der Landung (0..1)
        // Kamerapunkt je Auto: vor = Meter vor der Wagenmitte, hoch = Meter über dem Boden (Haube darunter), blickNeigung =
        // Grad nach unten (Haube leicht unten im Bild). Lanza 073: Mittelmotor, kurze, steil abfallende Haube.
        autos: {
          // (gemessen: Haube 14–16 % der Bildhöhe, Kamera 0.2–0.35 m über dem Blech, darüber nichts vom Auto)
          rt4: { vor: 1.2, hoch: 1.15, blickNeigung: 3 },
          delto: { vor: 1.2, hoch: 1.15, blickNeigung: 3 },
          escorta: { vor: 1.45, hoch: 1.1, blickNeigung: 3 },    // (M15b: neue Form, Kamera etwas höher)
          imprexa: { vor: 1.2, hoch: 1.15, blickNeigung: 0 },   // (Haubenhutze vorne im Bild)
          l073: { vor: 0.95, hoch: 1.05, blickNeigung: 0 },     // (M15b etwas höher) Mittelmotor: kurze, steil abfallende Nase
        },
      },
      // M12a: Cockpit (Sicht des Fahrers), Kamera auf Augenhöhe. M12a.2: Haube, Innenraum, Spiegel und Uhren sind ein starres Stück;
      // die Kamera ist der Kopf des Fahrers und folgt dem Auto etwas weicher: man sieht das ganze Auto arbeiten. Nur Autos mit einem Eintrag hier (und in innenraum.autos) haben ein Cockpit;
      // die anderen überspringen es beim Umschalten (gespeicherte Standard-Kamera COCKPIT: Start mit HAUBE).
      cockpit: {
        sichtfeld: 66,         // Blickwinkel senkrecht (Grad)
        nah: 0.15,             // nächste gezeichnete Entfernung (Meter; sonst 0.3: Lenkrad und Säulen sind näher; kleiner = Flimmern in der Ferne)
        sichtAb: 0.6,          // Umschalten auf COCKPIT: ab so vielen Metern vor dem Auge wird aus dem ganzen Auto der Innenraum
        staubAb: 2,            // Staub und Schneestaub im Cockpit erst ab so vielen Metern zeigen (nicht im Innenraum)
        // M12a.2: Wie stark sich das Auto im Bild bewegt. Bildpunkte gelten bei 320x180 (640x360: doppelt so viele).
        // Zu viel (Übelkeit) oder zu wenig? Zuerst nur "faktor" ändern: 1 = wie gebaut, 0.5 = halb so stark, 0 = Auto steht im Bild still
        bewegung: {
          faktor: 1,             // gemeinsamer Regler für alles hier unten (ausser dem Blick zur Strasse voraus)
          kurve: 3.4,            // Kurven: Auto neigt sich im Bild bis so viele Grad ...
          kurveVoll: 3.2,        // ... (weich begrenzt; fast voll, wenn die Federung sich so viele Grad neigt; kleiner = früher)
          bremsen: 2, gas: 2,    // Bremsen / Gas: Nase taucht bzw. hebt sich im Bild bis so viele Grad ...
          nickenVoll: 1.5,       // ... (weich begrenzt; fast voll bei so viel Grad Nicken der Federung)
          kopfMit: 0.2,          // so viel davon macht der Kopf mit (dann neigt sich auch der Horizont; 1 = wie M12a: nur der Horizont)
          nachlauf: 0.5,         // Bodenwellen: der Kopf folgt der Neigung des Autos verzögert, so viel davon sieht man (0 = nichts)
          nachlaufRate: 6,       // ... wie schnell er nachkommt (je Sekunde; kleiner = weicher)
          gelaende: 3,           // Kuppe/Senke: die Karosserie federt im Bild bis so viele Bildpunkte aus und ein
          // M12b: Sprung: eigener Ablauf (Bildpunkte bei 320x180; volle Stärke bei langen Sprüngen): Haube hoch, das Auto sackt unter dem
          // Fahrer weg und kippt nach vorne, harte Landung mit Nachwippen. Nur fürs Springen nachregeln: zuerst dieses "faktor"
          sprung: {
            faktor: 1,             // Regler nur für den Sprung (1 = wie gebaut, 0.5 = halb so stark, 0 = kein Sprung im Bild)
            abheben: 18,           // Abheben: die Haube steigt im Bild so viele Bildpunkte ...
            himmel: 0.7,           // ... und der Blick geht um diesen Anteil davon mit in den Himmel
            scheitel: 0.2,         // ab diesem Anteil der Flugzeit sackt das Auto weg ...
            fallen: 12,            // ... und kippt bis zur Landung so viele Bildpunkte nach unten (der Kopf schaut eher zum Horizont)
            schweben: 0.016,       // schwerelos: der Kopf hebt sich so viele Meter aus dem Sitz (nahe Teile sacken mehr als ferne)
            flugHz: 1.1,           // wie schnell das Auto diesem Ablauf folgt (Schwingungen je Sekunde bei 1 s Flugzeit)
            landung: 13,           // Landung: es taucht so viele Bildpunkte weiter ein ...
            landungNeigen: 1.6,    // ... und wackelt so viele Grad zur Seite
            federHz: 2.1, federDaempfung: 0.3, // ... und wippt so nach (Schwingungen je Sekunde; kleinere Dämpfung = mehr Nachwippen)
            schuetteln: 2.5, schuettelnNeigen: 0.8, schuettelnHz: 11, schuettelnZeit: 0.16, // kurzes Schütteln: Bildpunkte, Grad, Hz, klingt in so viel Sekunden ab
            kurz: 0.2, lang: 1.1,  // Flugzeit (Sekunden): bis kurz nur staerkeMin, ab lang volle Stärke
            staerkeMin: 0.65, landungMin: 0.5,
            bodenWeg: 5, bodenZurueck: 4, // so schnell tritt die Bewegung vom Boden im Flug zurück und kommt danach wieder (je Sekunde)
            grenzeHoch: 18, grenzeTief: 21, // höchstens so viele Bildpunkte nach oben / unten (weich) ...
            grenzeNeigen: 4.2,     // ... und so viele Grad
            hebel: 9,              // Schalthebel und lose Teile werden bei der Landung bis so viele Grad mitgerissen
          },
          aufprall: 6,           // Aufprall an Wand oder Baum: Stoss in Bildpunkten (Stärke 1)
          federHz: 1.7, federDaempfung: 0.45, // ... und schwingt so aus (Schwingungen je Sekunde; Dämpfung 1 = ohne Nachschwingen)
          ruetteln: 1,           // Rütteln: so viele Bildpunkte auf und ab (volles Tempo, lauter Belag) ...
          ruettelnNeigen: 0.15,  // ... und so viele Grad hin und her
          ruettelnAb: 3, ruettelnVoll: 25, // ... ab so viel m/s, voll ab so viel m/s
          ruettelnHz: 9, ruettelnJeMeter: 0.45, // ... Stösse je Meter, höchstens so viele je Sekunde
          belag: { schotter: 1, schnee: 0.8, eis: 0.3, wiesenweg: 1.2, gras: 1.3, bankett: 1, piste: 0.9, tiefschnee: 1, tiefsand: 1.2 }, // je Belag (fehlt = 0, Asphalt: ruhig)
          kopfSeite: 0.01,       // der Kopf wird dabei bis so viele Meter zur Seite ...
          kopfHoch: 0.006,       // ... und auf und ab geschoben (nahe Teile bewegen sich mehr als ferne: wirkt räumlich)
          grenze: 7,             // am Boden alles zusammen höchstens so viele Bildpunkte auf oder ab (weich): die Uhren bleiben im Bild
          grenzeNeigen: 3.5,     // ... und so viele Grad Neigung
        },
        lenkradUebersetzung: 5, // Lenkrad dreht so viel mal den sichtbaren Lenkeinschlag der Räder ...
        lenkradMax: 150,       // ... aber höchstens so viele Grad
        // M12a.2: Schalthebel (js/main.js): Gassen wie im echten H-Schema (1/2 links, 3/4 Mitte, 5/R rechts; ungerade vorne, gerade und R hinten)
        schalthebel: {
          vor: 5, seite: 3.5,     // ganz im Gang so viele Grad nach vorne/hinten und zur Seite
          ruhe: 0.35,            // danach federt er auf diesen Anteil zurück (R bleibt ganz drin)
          halten: 0.12,          // nach dem Schalten noch so viele Sekunden ganz im Gang
          rate: 22,              // wie schnell er sich bewegt (je Sekunde)
        },
        lenkradGlaetten: 25,   // ... gedämpft (Tiefpass je Sekunde; gross = folgt fast sofort, ohne Zittern)
        tachoTakt: 1 / 30,     // Tacho-Textur höchstens so oft neu malen (Sekunden), und nur bei sichtbarer Änderung
        // Kamerapunkt je Auto: vor = Meter vor der Wagenmitte, hoch = Augenhöhe über dem Boden, seite = Meter links der Mitte
        // (Fahrersitz links; 0 = mittig), blickNeigung = Grad nach unten
        autos: {
          rt4: { vor: -0.12, hoch: 1.11, seite: 0.36, blickNeigung: 5.5 },
          l073: { vor: -0.22, hoch: 1.03, seite: 0.34, blickNeigung: 5.5 },  // tief, niedriges Dach
          delto: { vor: -0.14, hoch: 1.16, seite: 0.36, blickNeigung: 5.5 }, // M12b
          imprexa: { vor: -0.08, hoch: 1.16, seite: 0.36, blickNeigung: 5.5 },
          escorta: { vor: -0.18, hoch: 1.12, seite: 0.34, blickNeigung: 5.5 },
        },
      },
    },
  },

  // --- Innenraum (M12a, neu gebaut in M12a.1, js/innenraum.js): Cockpit je Auto, Auto-Koordinaten (Meter): z vorne, x links, y Höhe ---
  // scheibe: Frontscheibe unten/oben je [y, z, halbe Breite] (die Säulen laufen an den Kanten); dach: Höhe, hinteres Ende,
  // halbe Breite; dachkante: Anteil der Scheibe, den die Kante oben verdeckt; bruestung: Oberkante der Tür (y), Innenseite bis tief
  // darunter; armaturen: Hinterkante (y, hinten = z), Kante an der Scheibe (yVorne), unterHaube [Meter nach vorne, nach unten],
  // Front bis tief nach unten.
  // Uhren und Lenkrad stehen fest im Bild (Pixel im 320x180-Bild, x ab der Bildmitte, y ab dem unteren Rand, abstand = Meter vor dem
  // Auge): kombi: mitte (x), unten (y), rand, hutze (Meter zum Fahrer), dicke/ecke/lippe (Form der Hutze, Pixel);
  // lenkrad (M12a.2, alles in Pixeln, immer kreisrund): mitte [x, y], abstand (Meter), radius aussen, dicke des Kranzes, speichen (Grad,
  // 0 = rechts, 90 = oben), speicheBreite [an der Nabe, am Kranz], schlitz (Loch in der Speiche, 0 = keins), nabe und scheibe (Radien),
  // kranzSchrauben (heller Ring mit Schrauben), schrift (gelbe Pixel unter der Scheibe); Farben: kranz, speiche, nabe, scheibe, schrift
  // details (js/cockpitbild.js): art und bild [x, y, Breite, Höhe] (Pixel, x ab der Bildmitte, y ab dem unteren Rand) oder flaeche 'tuer'
  // mit lage [z von, z bis, y oben, y unten] und pixel [Breite, Höhe]; spiegel: bild (Mitte), groesse, rund (0 … 0.5), gehaeuse (Rand),
  // tiefe (Versatz der Rückseite), abstand, fuss (Punkt an der Tür, Auto-Koordinaten), arm (Ansatz am Gehäuse); wischer: Strecken an der Scheibe
  // M12a.2: rohre (Überrollkäfig): punkte (Auto-Koordinaten), radius (Meter), farbe (sonst kaefig), beide (auch rechts); hebel: fuss und knauf
  // [x, y, abstand] (Pixel, Meter), stange (halbe Dicke), form des Knaufs [[Anteil der Länge, Radius, Farbe?], …]; innenspiegel: bild (Mitte),
  // groesse, gehaeuse (Rand), halter (Punkt am Dach); trip: bild [x, y, Breite, Höhe], anzeige (Lage der Leinwand darin); loescher: von, bis, radius
  // M12b: uhren = Aufteilung und Farben der Uhren dieses Autos (sonst gilt kombi unten): breite, hoehe (Leinwand), dreh, tempo (Mitten),
  // drehRadius, tempoRadius, lader [x, y, Radius], laderArt ('oel' = Öldruck), schild, lampe, gang (Versatz der Gangzahl), digital [rechte Kante,
  // oben], kleine (Zusatzuhren [x, y, Radius, Zeiger 0..1]), lampen [x, y, Farbe], striche [x, y, Breite, Höhe, Farbe], pruef (Prüftafel), stil
  // (Farben wie hud.tachoStile; stilDreh, stilTempo, stilLader je Uhr), felder (sichtbare Stücke der Leinwand), aufsatz (Uhr an anderer Stelle).
  // Im Eintrag dazu: kombi.tafel [links, rechts, unten] (Gehäuse), kombi.bogen (gewölbte Hutze), armaturen.rundung, flaechen, formen, kabel
  // (js/innenraum.js, in Bildpunkten), lenkrad: baender, loecher, pralltopf, schrauben: false
  innenraum: {
    farben: {
      dach: '#3a3a3e', saeule: '#2a2a2e', saeuleInnen: '#232326', bruestung: '#34343a', bruestungInnen: '#28282c',
      armaturen: '#1e1e22', armaturenOben: '#2b2b30', kranz: '#1b1b1f', speiche: '#26262b', schlitz: '#050506',
      nabe: '#141417', nabenRing: '#a8abb2', schraube: '#8d9098', scheibe: '#2a78c8', schrift: '#f0c020', kombi: '#17171a', hutze: '#34343a', hutzeSeite: '#2a2a2f',
      naht: '#6a6c74', wischer: '#0e0e10', spiegel: '#1b1c20', spiegelHell: '#4a4c54', spiegelArm: '#26272b',
      kaefig: '#a4a8b0', hebelStange: '#a8abb2', knauf: '#1c1c20', trip: '#2c2d32', loescher: '#c81e18', etikett: '#dcdcd4', spannband: '#1c1c1f', ventil: '#1a1a1c', balg: '#17181b',
    },
    uhrenNacht: 0.6,           // M13c: Helligkeit der Uhren nachts (1 = wie am Tag, wie in 0.13b)
    tachoGrundNacht: '#08080a', // M13b: ... nachts (nur die Uhren leuchten)
    tachoGrund: '#0e0e10',     // Hintergrund des Kombi-Instruments (um die Zifferblätter)
    // Kombi-Instrument (M12a.1): Leinwand in Pixeln (bei 320x180 = Bildpunkte), Mitte der grossen Uhren (Radien wie im HUD: 22 und 25),
    // Ladedruck-/Lader-Uhr [x, y, Radius] mit Schild (rechte Kante x, oben y), Motorlampe (links oben, 13 x 10)
    kombi: {
      breite: 144, hoehe: 60, dreh: [32, 34], tempo: [86, 34], lader: [128, 12, 10], schild: [140, 25], lampe: [53, 6],
      nadelBreite: 2,          // Zeiger mindestens so breit (1 Pixel würde beim Neigen in 320x180 stellenweise verschwinden)
      id: 'kombi', tempoBlatt: { versatz: { 80: -2, 120: 1 } }, // (M12b: 80 und 120 so viele Pixel zur Seite, damit sie nicht zusammenkleben; nur im Cockpit)
      schildFarbe: '#c8c4b4', lampeTafel: '#16171a', lampeAus: '#34302c',
    },
    // M12b: lose Teile (js/lose.js), für alle Autos gemeinsam; welches Teil wo hängt: Eintrag "lose" je Auto { art, ort [x, y, Abstand] }
    lose: {
      hz: 1.3, daempfung: 0.14, max: 75, // Pendel: Schwingungen je Sekunde, Dämpfung (kleiner = pendelt länger), höchstens so viele Grad
      ruetteln: 0.16,          // Rütteln auf Schotter und Schnee (Anteil der Erdbeschleunigung)
      abheben: 1.6, schlag: 9, schlagHoch: 14, // Schwung beim Abheben, Zurückschlagen bei der Landung (zur Seite, nach unten)
      schwebenHz: 1.1, fallHz: 3.2, // so schnell steigt es im Sprung auf, so schnell fällt es zurück
      schwebenHoch: 6, schwebenSeite: 5, schwebenDrehen: 38, // schwebt so viele Bildpunkte über bzw. neben der Aufhängung und dreht sich um so viele Grad
      buchFlattern: 46, buchVoll: 38, buchRutsch: 3, // Roadbook: Seiten heben sich bis so viele Grad (bei buchVoll m/s), rutscht in Kurven so viele Bildpunkte je rad
    },
    // Tripmaster-Anzeige (gefahrene Kilometer der Etappe): Leinwand in Pixeln (bei 320x180 = Bildpunkte)
    trip: { breite: 28, hoehe: 9, grund: '#0f1710', farbe: '#a4e87c' },
    autos: {
      // Audan Quarto: helles Gruppe-B-Cockpit (Allrad-Turbo): Käfig, Säulen und Türen cremeweiss, schwarze Instrumententafel unter einem
      // weissen Querrohr, schwarze Drehknöpfe, orange Warnlampe, Alublech mit Löchern; Lenkrad mit blauer Nabe
      rt4: {
        scheibe: { unten: [0.86, 0.70, 0.78], oben: [1.34, 0.30, 0.60] },
        dach: { y: 1.33, hinten: -0.9, halbBreite: 0.62 },
        dachkante: 0.05, saeule: 0.05, saeuleTiefe: 0.03,
        bruestung: { y: 0.9, halbBreite: 0.8, breite: 0.09, tief: 0.6, von: 0.8, bis: -0.9 },
        armaturen: { y: 0.895, hinten: 0.52, yVorne: 0.86, halbBreite: 0.78, tief: 0.6, neigung: 0.02, unterHaube: [0.3, 0.08] },
        kombi: { abstand: 0.6, mitte: 12, unten: 15, rand: 2, hutze: 0.03, dicke: 4, ecke: 3, lippe: 3 },
        lenkrad: { mitte: [0, 16], abstand: 0.36, radius: 69, dicke: 12.5, speichen: [-10, 190, 270], speicheBreite: [13, 8.5], schlitz: 0, nabe: 13, scheibe: 8,
          schrift: { y: -9.5, zeilen: ['#.##.#.##.#.##', '#.#..#.#..#..#', '##.#.##.#.##.#'] } },
        farben: {
          dach: '#c4bdab', saeule: '#cbc4b2', saeuleInnen: '#aea795', bruestung: '#d6cfbd', bruestungInnen: '#c2bba9', kaefig: '#e6e0d0',
          armaturen: '#17171a', armaturenOben: '#2b2b2f', kombi: '#161619', hutze: '#303035', hutzeSeite: '#232327', naht: '#2a2a2e', trip: '#3a3c42', knauf: '#4b4d56',
        },
        teile: [],
        rohre: [
          { punkte: [[0.705, 0.8, 0.62], [0.695, 0.9, 0.59], [0.57, 1.295, 0.245], [0.57, 1.28, -0.4]], radius: 0.019, beide: true }, // A-Säule, dann am Dach nach hinten
          { punkte: [[0.57, 1.295, 0.245], [-0.57, 1.295, 0.245]], radius: 0.017 },                             // Querrohr oben
          { punkte: [[0.70, 0.81, 0.6], [0.72, 0.75, -0.5]], radius: 0.017, beide: true },                      // Tür: längs ...
          { punkte: [[0.70, 0.8, 0.57], [0.71, 0.42, -0.1]], radius: 0.017, beide: true },                      // ... und schräge Strebe
          { punkte: [[0.74, 0.882, 0.5], [-0.74, 0.882, 0.5]], radius: 0.015 },                                 // Querrohr vor dem Armaturenbrett
        ],
        hebel: { fuss: [103, -62, 0.6], knauf: [97, 37, 0.5], stange: 1.8, form: [[0.76, 2.4, 'nabenRing'], [0.8, 2.4], [0.82, 4.6], [0.9, 5.6], [0.97, 5.2], [1, 3], [1.001, 0]] },
        innenspiegel: { bild: [60.5, 163], groesse: [32, 12], gehaeuse: 2, abstand: 0.42, halter: [0.15, 1.3, 0.26] },
        trip: { bild: [122, 55, 34, 17], abstand: 0.58, anzeige: [3, 5] },
        loescher: { von: [118, 3], bis: [184, 5], radius: 10, abstand: 0.55 },
        lose: { art: 'schluessel', ort: [81, 47, 0.48] },
        details: [
          { art: 'lochblech', bild: [87, -42, 110, 57] },
          { art: 'platte', bild: [88, 14, 106, 41], farbe: '#1b1b1e', hell: '#45474e', schrauben: true },
          { art: 'warnlampe', bild: [91, 45, 13, 7] },
          { art: 'drehknoepfe', bild: [107, 46, 52, 7], anzahl: 7 },
          { art: 'schalter', bild: [107, 37, 52, 7], anzahl: 6, farben: ['#c8ccd4', '#e05038', '#c8ccd4', '#58b060', '#d8b828'] },
          { art: 'luefter', bild: [107, 21, 24, 14] },
          { art: 'zusatz', bild: [133, 21, 28, 14], anzahl: 2 },
          { art: 'tuerBlech', flaeche: 'tuer', lage: [-0.1, 0.62, 0.895, 0.45], pixel: [84, 60] },
        ],
        spiegel: [{ bild: [-120, 62], groesse: [34, 20], rund: 0.25, gehaeuse: 2.5, tiefe: [-3, -1], abstand: 0.7, fuss: [0.75, 0.9, 0.4], arm: [8, -6], armDicke: 0.022 }],
        wischer: [{ von: [0.02, 0.885, 0.73], bis: [-0.62, 0.9, 0.73], arm: [-0.1, 0.875, 0.76], dicke: 0.012 }, { von: [0.68, 0.885, 0.73], bis: [0.1, 0.9, 0.73], arm: [0.5, 0.875, 0.76], dicke: 0.012 }],
      },
      // Lanza 073: dunkles Mittelmotor-Cockpit: tiefe Sitzposition, flache Frontscheibe, fast alles schwarz genarbt, silbergrauer Käfig,
      // rote Knöpfe und roter Trennschalter, orange Schildchen, Riffelblech am Boden; Lenkrad mit roter Nabe und Schraubenkranz
      l073: {
        scheibe: { unten: [0.81, 0.86, 0.78], oben: [1.25, 0.18, 0.62] },
        dach: { y: 1.24, hinten: -0.6, halbBreite: 0.62 },
        dachkante: 0.05, saeule: 0.05, saeuleTiefe: 0.03,
        bruestung: { y: 0.86, halbBreite: 0.78, breite: 0.08, tief: 0.6, von: 0.98, bis: -0.8 },
        armaturen: { y: 0.85, hinten: 0.42, yVorne: 0.81, halbBreite: 0.76, tief: 0.6, neigung: 0.02, unterHaube: [0.3, 0.12] },
        kombi: { abstand: 0.6, mitte: 12, unten: 15, rand: 2, hutze: 0.04, dicke: 5, ecke: 4, lippe: 3 },
        lenkrad: { mitte: [0, 16], abstand: 0.36, radius: 69, dicke: 12.5, speichen: [-10, 190, 270], speicheBreite: [13.5, 9.5], schlitz: 0.34, nabe: 14, scheibe: 8,
          kranzSchrauben: true },
        farben: {
          dach: '#1c1c1f', saeule: '#242428', saeuleInnen: '#1a1a1d', bruestung: '#2b2b30', bruestungInnen: '#1e1e21', kaefig: '#a4a8b0',
          armaturen: '#19191c', armaturenOben: '#28282c', kombi: '#151518', hutze: '#313136', hutzeSeite: '#242428', naht: '#34343a',
          scheibe: '#d01c1c', trip: '#e8a81c', knauf: '#b8bcc4', hebelStange: '#7d8189',
        },
        teile: [],
        rohre: [
          { punkte: [[0.70, 0.74, 0.76], [0.695, 0.83, 0.72], [0.585, 1.205, 0.15], [0.585, 1.19, -0.4]], radius: 0.018, beide: true },
          { punkte: [[0.585, 1.205, 0.15], [-0.585, 1.205, 0.15]], radius: 0.016 },
          { punkte: [[0.68, 0.77, 0.7], [0.70, 0.70, -0.5]], radius: 0.016, beide: true },
          { punkte: [[0.68, 0.76, 0.66], [0.69, 0.38, -0.1]], radius: 0.016, beide: true },
        ],
        hebel: { fuss: [103, -62, 0.6], knauf: [97, 41, 0.5], stange: 1.9, form: [[0.62, 2.2], [0.66, 3.4, 'kombi'], [0.7, 3.6], [0.88, 4.6], [0.97, 4.4], [1, 2.6], [1.001, 0]] },
        innenspiegel: { bild: [60.5, 161], groesse: [32, 12], gehaeuse: 2, abstand: 0.42, halter: [0.14, 1.21, 0.17] },
        trip: { bild: [113, 61, 38, 20], abstand: 0.58, anzeige: [5, 7] },
        loescher: { von: [116, 8], bis: [182, 6], radius: 10, abstand: 0.55 },
        lose: { art: 'roadbook', ort: [138, 22, 0.44], breite: 34, hoehe: 24 },
        details: [
          { art: 'riffelblech', bild: [87, -36, 110, 57] },
          { art: 'narbung', bild: [88, 20, 106, 41], schrauben: true },
          { art: 'trennschalter', bild: [90, 46, 14, 13] },
          { art: 'luefter', bild: [107, 46, 22, 12] },
          { art: 'zusatz', bild: [131, 45, 28, 14], anzahl: 2 },
          { art: 'kippschilder', bild: [106, 30, 54, 13], anzahl: 5 },
          { art: 'druckknoepfe', bild: [107, 21, 52, 7], anzahl: 7 },
          { art: 'tuerBlech', flaeche: 'tuer', lage: [-0.1, 0.72, 0.855, 0.42], pixel: [90, 58], farbe: '#222226', hell: '#3a3a40', dunkel: '#121214', korn: '#2b2b30', schlaufe: '#d8281c', schlaufeHell: '#ff7a68' },
        ],
        spiegel: [{ bild: [-122, 60], groesse: [24, 18], rund: 0.5, gehaeuse: 2.5, tiefe: [-3, -1], abstand: 0.72, fuss: [0.73, 0.86, 0.4], arm: [4, -6], armDicke: 0.018 }],
        wischer: [{ von: [0.3, 0.84, 0.9], bis: [-0.5, 0.86, 0.9], arm: [-0.05, 0.83, 0.93], dicke: 0.012 }],
      },
      // Lanza Delto: edler Italiener (M12b): grau-blaues Wildleder, breites Kombi voller kleiner Uhren mit gelben Zeigern, orange Prüftafel,
      // Lamellengitter, Kassettenradio, Taster und drei grosse Drehknöpfe; Lenkrad mit drei geschlitzten Speichen und silberner Scheibe
      delto: {
        scheibe: { unten: [0.91, 0.78, 0.78], oben: [1.41, 0.14, 0.64] },
        dach: { y: 1.40, hinten: -0.9, halbBreite: 0.66 },
        dachkante: 0.05, saeule: 0.05, saeuleTiefe: 0.03,
        bruestung: { y: 0.95, halbBreite: 0.8, breite: 0.09, tief: 0.6, von: 0.88, bis: -0.9 },
        armaturen: { y: 0.945, hinten: 0.5, yVorne: 0.905, halbBreite: 0.78, tief: 0.6, neigung: 0.02, unterHaube: [0.3, 0.08], rundung: 0.04 },
        kombi: { abstand: 0.6, mitte: 31, unten: 18, rand: 2, hutze: 0.035, dicke: 6, ecke: 9, lippe: 5, tafel: [-64, 172, 18] },
        uhren: {
          id: 'delto', breite: 190, hoehe: 56, grund: '#0a0b0e', felder: [[0, 0, 128, 56], [135, 0, 55, 34]],
          tempo: [34, 30], tempoRadius: 20, dreh: [94, 30], drehRadius: 20, lader: [64, 11, 8], schild: [74, 21], lampe: [0, 3],
          tempoBlatt: { zahlen: 50, zahlAbstand: 9, wort: false }, drehWort: false,
          kleine: [[58, 38, 5, 0.6], [70, 38, 5, 0.45], [174, 9, 7, 0.55], [174, 25, 7, 0.4]],
          lampen: [[55, 28, '#ff3a28'], [60, 28, '#48d060'], [65, 28, '#ff9a20'], [70, 28, '#ff3a28'], [117, 13, '#ff9a20'], [122, 13, '#48d060'],
            [117, 3, '#ff3a28'], [122, 3, '#ff9a20'], [117, 8, '#48d060'], [122, 8, '#ff3a28'], [184, 1, '#48d060'], [184, 6, '#ff3a28'], [184, 11, '#ff9a20']],
          pruef: [143, 2],
          stil: { farbeBlatt: '#08090b', farbeRand: '#565a64', farbeRandAussen: '#08090b', muster: 'glatt', farbeMuster: null, farbeStriche: '#ffc81e', farbeZahlen: '#ffc81e', farbeNadel: '#ffc81e', farbeNadelSpitze: null, farbeNabe: '#3a3d44', farbeDigital: '#ffc81e', farbeBeschriftung: '#ffc81e',
            gang: { form: 'rahmen', farbeRahmen: '#7a5e10', farbeZiffer: '#ffc81e' } },
        },
        lenkrad: { mitte: [0, 16], abstand: 0.36, radius: 69, dicke: 12.5, speichen: [-9, 189, 270], speicheBreite: [15, 9], schlitz: 0.3, nabe: 14, scheibe: 9.5, schrauben: false },
        farben: {
          dach: '#5b6474', saeule: '#4c5462', saeuleInnen: '#3c4350', bruestung: '#75839a', bruestungInnen: '#66738a', kaefig: '#3a3d45',
          armaturen: '#56637a', armaturenOben: '#6a7890', kombi: '#15171c', hutze: '#76859d', hutzeSeite: '#5f6d85', naht: '#a9b4c6',
          speiche: '#54575f', scheibe: '#c2c6cd', nabe: '#1c1e23', trip: '#2c3038', knauf: '#5a4436', balg: '#4c586e', hebelStange: '#9a9ea8',
        },
        teile: [],
        rohre: [
          { punkte: [[0.705, 0.86, 0.70], [0.695, 0.955, 0.665], [0.61, 1.36, 0.09], [0.61, 1.345, -0.5]], radius: 0.019, beide: true },
          { punkte: [[0.61, 1.36, 0.09], [-0.61, 1.36, 0.09]], radius: 0.017 },
          { punkte: [[0.70, 0.87, 0.66], [0.72, 0.80, -0.5]], radius: 0.017, beide: true },
          { punkte: [[0.70, 0.86, 0.63], [0.71, 0.46, -0.1]], radius: 0.017, beide: true },
        ],
        flaechen: [{ punkte: [[60, 6], [174, 6], [174, 75], [60, 75]], abstand: 0.601, farbe: 'kombi' }],
        hebel: { fuss: [85, -62, 0.6], knauf: [82, 27, 0.5], stange: 1.6, form: [[0.6, 11, 'balg'], [0.7, 9, 'balg'], [0.76, 6, 'balg'], [0.8, 2.6, 'nabenRing'], [0.83, 2.6], [0.85, 4.6], [0.92, 6.2], [0.97, 5.6], [0.985, 3.4, 'nabenRing'], [1.001, 0]] },
        innenspiegel: { bild: [60.5, 163], groesse: [32, 12], gehaeuse: 2, abstand: 0.42, halter: [0.15, 1.37, 0.12] },
        trip: { bild: [118, 75, 34, 15], abstand: 0.58, anzeige: [3, 3] },
        lose: { art: 'horn', ort: [60.5, 156, 0.415], hz: 1.5 },
        details: [
          { art: 'leder', bild: [89, -44, 110, 84], farbe: '#5f6d85', hell: '#8391aa', dunkel: '#4c586e', naht: '#c2ccdc' },
          { art: 'luefter', bild: [123, 57, 37, 16] }, { art: 'luefter', bild: [123, 41, 37, 15] },
          { art: 'kassette', bild: [94, 21, 64, 12] },
          { art: 'taster', bild: [94, 11, 64, 8], anzahl: 7, licht: '#48d060' },
          { art: 'grossknoepfe', bild: [94, -8, 64, 17], anzahl: 3, grund: '#1b1d23' },
          { art: 'tuerStoff', flaeche: 'tuer', lage: [-0.1, 0.62, 0.945, 0.48], pixel: [84, 60] },
        ],
        spiegel: [{ bild: [-121, 62], groesse: [34, 20], rund: 0.35, gehaeuse: 2.5, tiefe: [-3, -1], abstand: 0.7, fuss: [0.75, 0.95, 0.42], arm: [8, -6], armDicke: 0.022 }],
        wischer: [{ von: [0.02, 0.935, 0.81], bis: [-0.62, 0.95, 0.81], arm: [-0.1, 0.925, 0.84], dicke: 0.012 }, { von: [0.68, 0.935, 0.81], bis: [0.1, 0.95, 0.81], arm: [0.5, 0.925, 0.84], dicke: 0.012 }],
      },
      // Subora Imprexa: 90er-Rallycockpit (M12b): rundliches dunkelgraues Armaturenbrett mit gewölbter Hutze, weisse Zifferblätter, grosser
      // Drehzahlmesser in der Mitte, Ladedruck als Aufsatz-Uhr oben, blauer Käfig, goldene Akzente; Lenkrad mit vier Speichen und Pralltopf
      imprexa: {
        scheibe: { unten: [0.91, 0.98, 0.78], oben: [1.42, 0.24, 0.64] },
        dach: { y: 1.41, hinten: -0.9, halbBreite: 0.66 },
        dachkante: 0.05, saeule: 0.05, saeuleTiefe: 0.03,
        bruestung: { y: 0.95, halbBreite: 0.8, breite: 0.09, tief: 0.6, von: 1.08, bis: -0.9 },
        armaturen: { y: 0.945, hinten: 0.58, yVorne: 0.905, halbBreite: 0.78, tief: 0.6, neigung: 0.02, unterHaube: [0.3, 0.08], rundung: 0.06 },
        kombi: { abstand: 0.6, mitte: 0, unten: -6, rand: 2, hutze: 0.05, dicke: 5, ecke: 3, lippe: 4, bogen: 5, tafel: [-68, 68, 20] },
        uhren: {
          id: 'imprexa', breite: 132, hoehe: 78, grund: '#23262d', felder: [[14, 0, 104, 52]], aufsatz: { von: [2, 55, 21, 21], bild: [85, 69], abstand: 0.543 },
          dreh: [66, 23], drehRadius: 22, gang: [0, 1], tempo: [99, 25], tempoRadius: 11, digital: [109, 38], lader: [12, 65, 10], schild: null, lampe: [23, 33],
          tempoBlatt: { zahlen: 0, wort: false }, drehWort: false,
          kleine: [[28, 23, 7, 0.7], [39, 11, 5, 0.45]],
          lampen: [[40, 44, '#48d060'], [45, 47, '#ff3a28'], [92, 8, '#ff9a20'], [92, 13, '#4a90f0']],
          striche: [[88, 36, 23, 11, '#0a1210'], [88, 36, 23, 1, '#d8a838'], [88, 46, 23, 1, '#d8a838']],
          stil: { farbeBlatt: '#eceae2', farbeRand: '#d8a838', farbeRandAussen: '#14161b', muster: 'glatt', farbeMuster: null, farbeStriche: '#1c1e24', farbeZahlen: '#1c1e24', zahlenSchatten: false, farbeRot: '#d8281c', farbeNadel: '#e03018', nadelSchatten: false, farbeNabe: '#2a2d34',
            farbeDigital: '#ffb428', digitalSchatten: false, gang: { form: 'kasten', farbeZiffer: '#ffb428' }, farbeKasten: '#14161b' },
        },
        lenkrad: { mitte: [0, 14], abstand: 0.36, radius: 70, dicke: 13, speichen: [3, 177, 220, 320], speicheBreite: [16, 13], schlitz: 0, nabe: 9, scheibe: 6, schrauben: false, kranzSchrauben: true,
          pralltopf: { breite: 50, hoehe: 28, unten: 34, y: -2 }, baender: [[31, 33, '#d8a838'], [147, 149, '#d8a838'], [204, 206, '#d8a838'], [334, 336, '#d8a838']] },
        farben: {
          dach: '#3c3f46', saeule: '#33363d', saeuleInnen: '#26282e', bruestung: '#4a4e57', bruestungInnen: '#33363d', kaefig: '#1f5ad0',
          armaturen: '#343840', armaturenOben: '#454a54', kombi: '#23262d', hutze: '#565c68', hutzeSeite: '#454a55', naht: '#d8a838',
          speiche: '#22252b', scheibe: '#1a3f9c', nabe: '#1c1e23', nabenRing: '#d8a838', trip: '#23262d', knauf: '#2a2d34', balg: '#1c1e24', gold: '#d8a838', sitz: '#1c52cc', sitzHell: '#3a74e8', sitzDunkel: '#143a94', griff: '#c4c8d0',
        },
        teile: [],
        // Sockel der Aufsatz-Uhr, blaue Sitzwange des Beifahrers (unten rechts)
        flaechen: [{ punkte: [[78, 80.5], [113, 80.5], [116, 56], [75, 56]], abstand: 0.57, farbe: 'hutzeSeite' }, { punkte: [[134, -50], [138, -4], [143, 9], [151, 16], [162, 18], [200, 18], [200, -50]], abstand: 0.44, farbe: 'sitz' }, { punkte: [[138, -4], [143, 9], [151, 16], [162, 18], [162, 13], [152, 11], [146, 5], [142, -6]], abstand: 0.438, farbe: 'sitzHell' }, { punkte: [[156, -50], [158, 8], [200, 8], [200, -50]], abstand: 0.438, farbe: 'sitzDunkel' }],
        rohre: [
          { punkte: [[0.705, 0.86, 0.90], [0.695, 0.955, 0.865], [0.61, 1.37, 0.19], [0.61, 1.355, -0.5]], radius: 0.02, beide: true },
          { punkte: [[0.61, 1.37, 0.19], [-0.61, 1.37, 0.19]], radius: 0.018 },
          { punkte: [[0.70, 0.87, 0.86], [0.72, 0.80, -0.5]], radius: 0.018, beide: true },
          { punkte: [[0.70, 0.86, 0.80], [0.71, 0.46, 0]], radius: 0.018, beide: true },
        ],
        formen: [
{ von: [85.63, 80.58, 0.6], bis: [95.5, 79.5, 0.538], seiten: 18, form: [[0, 11, 'kombi'], [0.3, 15, 'kombi'], [0.92, 15, 'kombi'], [0.92, 15.4, 'gold'], [1, 15.2, 'gold'], [1, 13.8, 'kombi'], [1, 10.9, 'kombi']] }, // Gehäuse der Aufsatz-Uhr (Achse in Blickrichtung) ...
          { von: [91.75, 79.91, 0.56], bis: [94.27, 79.63, 0.545], seiten: 18, form: [[0, 13.5, 'kombi'], [1, 13.5, 'kombi'], [1, 0, 'kombi']] },                      // ... und der Boden dahinter
          { von: [126, -34, 0.46], bis: [107, 12, 0.52], seiten: 9, form: [[0, 5, 'griff'], [0.86, 5, 'griff'], [0.86, 5.6, 'gold'], [0.92, 5.4, 'gold'], [0.92, 3, 'griff'], [1, 2.4, 'griff'], [1.001, 0, 'griff']] }, // Handbremse mit Silbergriff
        ],
        hebel: { fuss: [85, -62, 0.6], knauf: [82, 29, 0.5], stange: 1.6, form: [[0.6, 11, 'balg'], [0.7, 9, 'balg'], [0.76, 6, 'balg'], [0.8, 2.8, 'gold'], [0.83, 2.8], [0.85, 4], [0.92, 6], [0.97, 5.6], [1, 3], [1.001, 0]] },
        innenspiegel: { bild: [60.5, 163], groesse: [32, 12], gehaeuse: 2, abstand: 0.42, halter: [0.15, 1.38, 0.2] },
        trip: { bild: [124, 63, 34, 16], abstand: 0.58, anzeige: [3, 4] },
        lose: { art: 'mikrofon', ort: [108, 62, 0.48], hz: 1.1 },
        details: [
          { art: 'platte', bild: [89, -44, 110, 106], farbe: '#2f333b', hell: '#5a606c', dunkel: '#17191e' },
          { art: 'luefter', bild: [93, 44, 32, 15] }, { art: 'luefter', bild: [127, 44, 32, 15] },
          { art: 'display', bild: [93, 33, 28, 9] }, { art: 'spruehschalter', bild: [123, 31, 36, 11] },
          { art: 'regler90', bild: [93, 13, 66, 17] },
          { art: 'tuer90', flaeche: 'tuer', lage: [-0.05, 0.76, 0.945, 0.48], pixel: [84, 60] },
        ],
        spiegel: [{ bild: [-121, 62], groesse: [34, 20], rund: 0.45, gehaeuse: 2.5, tiefe: [-3, -1], abstand: 0.75, fuss: [0.75, 0.95, 0.5], arm: [8, -6], armDicke: 0.022 }],
        wischer: [{ von: [0.02, 0.935, 1.01], bis: [-0.62, 0.95, 1.01], arm: [-0.1, 0.925, 1.04], dicke: 0.012 }, { von: [0.68, 0.935, 1.01], bis: [0.1, 0.95, 1.01], arm: [0.5, 0.925, 1.04], dicke: 0.012 }],
      },
      // Fard Escorta: Bastler-Rallyauto der 70er (M12b): flaches, gerades Armaturenbrett mit schwarzem Flausch, einzelne Rundinstrumente, die nicht
      // zusammenpassen, selbstgebauter Schalterkasten, Klebeband, lose Kabel, grau gepolsterter Käfig, langer Schalthebel mit Alu-Kugel. Kein Turbo: Öldruck
      escorta: {
        hautSchnitt: true, // (Oberseite der Karosserie ist eine lange Fläche: im Cockpit an der Frontscheibe abgeschnitten)
        scheibe: { unten: [0.85, 0.86, 0.74], oben: [1.34, 0.22, 0.62] },
        dach: { y: 1.33, hinten: -0.6, halbBreite: 0.64 },
        dachkante: 0.01, saeule: 0.05, saeuleTiefe: 0.03,
        bruestung: { y: 0.89, halbBreite: 0.76, breite: 0.08, tief: 0.6, von: 0.98, bis: -0.8 },
        armaturen: { y: 0.975, hinten: 0.47, yVorne: 0.855, halbBreite: 0.74, tief: 0.7, neigung: 0.01, unterHaube: [0.3, 0.1], rundung: 0.02 },
        kombi: { abstand: 0.6, mitte: 4, unten: 16, rand: 1, hutze: 0.015, dicke: 1, ecke: 0, lippe: 1 },
        uhren: {
          id: 'escorta', breite: 136, hoehe: 60, grund: '#1d1d20',
          tempo: [36, 33], tempoRadius: 24, dreh: [91, 33], drehRadius: 20, lader: [125, 11, 9], laderArt: 'oel', schild: [135, 23], lampe: [54, 4],
          tempoBlatt: { zahlen: 40, zahlAbstand: 9, wortBei: 18 },
          striche: [[70, 6, 10, 9, '#b4b8be'], [70, 6, 10, 1, '#dfe2e6'], [73, 6, 1, 9, '#9a9ea6'], [72, 10, 6, 1, '#4a4d54'], [8, 5, 3, 3, '#48d060'], [8, 10, 3, 3, '#e0302a'], [14, 5, 2, 2, '#8d9098'], [105, 52, 2, 2, '#8d9098'], [64, 52, 2, 2, '#8d9098']],
          stilTempo: { farbeRand: '#dcdfe3', farbeRandAussen: '#6a6e76' },
          stilDreh: { farbeBlatt: '#101114', farbeRand: '#c8642c', farbeRandAussen: '#5a2a10', muster: 'glatt', farbeMuster: null, farbeStriche: '#f4f4ee', farbeZahlen: '#f4f4ee', farbeRot: '#e8352a', farbeNadel: '#ff7a28', farbeNabe: '#c8ccd2', gang: { form: 'rahmen', farbeRahmen: '#c8642c', farbeZiffer: '#f4f4ee' }, farbeKasten: '#08080a',
            schaltlicht: { form: 'lampe', groesse: 5, y: -10, farbeAn: '#ff3b2e', farbeAus: '#4a1712', hz: 7 } },
          stilLader: { farbeBlatt: '#e8e4d4', farbeRand: '#dcdfe3', farbeStriche: '#16181c', farbeRot: '#d8281c', farbeNadel: '#16181c', nadelSchatten: false, farbeSchild: '#f4f4ee' },
        },
        lenkrad: { mitte: [0, 15], abstand: 0.36, radius: 69, dicke: 11.5, speichen: [1, 179, 270], speicheBreite: [15, 12], schlitz: 0, loecher: 3, nabe: 12, scheibe: 7, baender: [[112, 134, '#a41e18'], [62, 70, '#b4b8be']] },
        farben: {
          dach: '#b9b4a4', saeule: '#8a8d92', saeuleInnen: '#6a6d72', bruestung: '#9a9da3', bruestungInnen: '#83868c', kaefig: '#2a2b2f', polster: '#a2a5aa', polsterBand: '#1c1d20',
          armaturen: '#1d1d20', armaturenOben: '#2a2a2e', kombi: '#1d1d20', hutze: '#333338', hutzeSeite: '#29292d', naht: '#3a3a3f',
          speiche: '#8b8f96', scheibe: '#c9ccd1', nabe: '#25262a', schraube: '#33353a', trip: '#c8642c', knauf: '#d4d7db', hebelStange: '#7d8088', kabelRot: '#d8281c', kabelSchwarz: '#0c0c0e', kabelGelb: '#e0b020',
        },
        teile: [],
        rohre: [
          { punkte: [[0.665, 0.81, 0.78], [0.655, 0.9, 0.745], [0.59, 1.31, 0.17], [0.59, 1.295, -0.4]], radius: 0.018, beide: true },
          { punkte: [[0.59, 1.31, 0.17], [-0.59, 1.31, 0.17]], radius: 0.016 },
          { punkte: [[0.647, 0.945, 0.68], [0.597, 1.25, 0.236]], beide: true, profil: [[0, 0.031, 'polster'], [0.2, 0.031, 'polster'], [0.2, 0.0325, 'polsterBand'], [0.25, 0.0325, 'polsterBand'], [0.25, 0.031, 'polster'], [0.62, 0.031, 'polster'], [0.62, 0.0325, 'polsterBand'], [0.67, 0.0325, 'polsterBand'], [0.67, 0.031, 'polster'], [1, 0.031, 'polster']] },
          { punkte: [[0.66, 0.82, 0.7], [0.68, 0.75, -0.5]], radius: 0.016, beide: true },
          { punkte: [[0.665, 0.8, 0.52], [0.68, 0.757, -0.38]], beide: true, profil: [[0, 0.028, 'polster'], [0.3, 0.028, 'polster'], [0.3, 0.0295, 'polsterBand'], [0.35, 0.0295, 'polsterBand'], [0.35, 0.028, 'polster'], [1, 0.028, 'polster']] },
        ],
        kabel: [
          { punkte: [[92, 52, 0.596], [84, 44, 0.57], [83, 30, 0.56], [90, 18, 0.57], [96, 8, 0.59]], radius: 1.1, farbe: 'kabelRot' },
          { punkte: [[90, 58, 0.596], [79, 50, 0.57], [77, 28, 0.56], [84, 8, 0.56], [80, -20, 0.55]], radius: 1.3, farbe: 'kabelSchwarz' },
          { punkte: [[126, 58, 0.59], [131, 64, 0.575], [138, 66, 0.575], [144, 62, 0.59]], radius: 0.9, farbe: 'kabelGelb' },
        ],
        hebel: { fuss: [84, -62, 0.6], knauf: [82, 30, 0.5], stange: 1.7, form: [[0.5, 13, 'polsterBand'], [0.6, 11, 'polsterBand'], [0.61, 8, 'polsterBand'], [0.66, 7, 'polsterBand'], [0.67, 4, 'polsterBand'], [0.84, 1.8], [0.845, 4.4], [0.88, 6.8], [0.93, 7.6], [0.97, 6], [0.99, 3.4], [1.001, 0]] },
        innenspiegel: { bild: [60.5, 161], groesse: [30, 10], gehaeuse: 1.5, abstand: 0.42, halter: [0.14, 1.3, 0.19] },
        trip: { bild: [122, 69, 34, 15], abstand: 0.57, anzeige: [3, 3] },
        lose: { art: 'uhr', ort: [79, 62, 0.48], hz: 1.4 },
        details: [
          { art: 'lochblech', bild: [87, -46, 110, 58] },
          { art: 'schalterkasten', bild: [88, 9, 72, 50] }, { art: 'duese', bild: [143, 60, 15, 15] },
          { art: 'klebeband', bild: [115, 64, 24, 7] }, { art: 'klebeband', bild: [88, 62, 21, 7], farbe: '#d8b030', hell: '#f0d060', dunkel: '#a07a18', falte: '#c49a24' },
          { art: 'tuerFlick', flaeche: 'tuer', lage: [-0.1, 0.72, 0.885, 0.45], pixel: [90, 58] },
        ],
        spiegel: [{ bild: [-122, 60], groesse: [26, 19], rund: 0.5, gehaeuse: 2, tiefe: [-3, -1], abstand: 0.72, fuss: [0.72, 0.89, 0.4], arm: [4, -6], armDicke: 0.018 }],
        wischer: [{ von: [0.02, 0.875, 0.89], bis: [-0.6, 0.89, 0.89], arm: [-0.1, 0.865, 0.92], dicke: 0.012 }, { von: [0.64, 0.875, 0.89], bis: [0.1, 0.89, 0.89], arm: [0.46, 0.865, 0.92], dicke: 0.012 }],
      },
    },
  },

  // --- Steuerung -------------------------------------------------------
  steuerung: {
    totzone: 0.12,             // Gamepad-Stick: so viel Bewegung wird ignoriert
    tastaturLenkTempo: 3.2,    // Tastatur: wie schnell der Lenkeinschlag aufbaut
    tastaturRueckTempo: 6,     // Tastatur: wie schnell die Lenkung zurück in die Mitte geht
  },

  // --- Anzeigen (HUD) ----------------------------------------------------
  // Masse in Pixeln des 320x180-Bildes.
  hud: {
    // M10c.2: MOTOR-Warnleuchte (Motor-Strafe nach Wand-Treffer) links neben dem Drehzahlmesser; blinken: kollision.wandStrafe
    // M14: Schadens-Anzeige (kleines Auto von oben, unten links, js/schadenhud.js) und Warnlampen im Cockpit. farben = heil, gelb, rot
    schaden: {
      breite: 27, hoehe: 41, links: 4, unten: 4, blinkt: 1.6, // Grösse und Lage (Pixel); so lange (s) blinkt der Rand nach neuem Schaden
      farben: ['#5c6874', '#ffd23c', '#ff3a2a'], blech: '#8a949e', innen: '#232b34', glas: '#46586a', randNeu: '#ffffff',
      warn: { breite: 37, hoehe: 9, grund: '#0c0d10', farben: ['#1e2126', '#ffc21e', '#ff3018'], schrift: '#3c424a' },
    },
    motorLeuchte: { abstand: 3, rand: '#101418', tafel: '#2a1a14', farbeAn: '#ff8a1e', farbeAus: '#6a2a18' },
    // M9a.2: Einstellung HUD-GRÖSSE: Faktor je HUD-Teil (zeit = Zeit-Tafel, Live-Vergleich und Meldung; notes = Pace-Notes
    // mit R-Countdown; karte = Minimap; tacho = Tachos). MITTEL = 1 = wie bisher. Ein Teil mit Faktor f malt auf eine
    // Leinwand von 320/f x 180/f Pixeln (ganze Pixel); sauber sind nur Faktoren, bei denen beides ganz aufgeht oder fast:
    // 0.8 (400x225), 1.25 (256x144), 1.43 (224x126, statt 1.5 = 213.3x120). Nicht skaliert: Menüs, Countdown, "ZIEL!",
    // Hilfezeilen vor dem Start, Hinweis HUD AUS/AN, Debug.
    groesse: {
      klein: { zeit: 0.8, notes: 0.8, karte: 0.8, tacho: 0.8 },
      mittel: { zeit: 1, notes: 1, karte: 1, tacho: 1 },
      gross: { zeit: 1.43, notes: 1.43, karte: 1.43, tacho: 1.25 }, // (Tacho kleiner: sonst über der Strasse und dem Auto)
    },
    // Zeit oben links auf einer kleinen Tafel, darunter die Checkpoint-Punkte (seit M4.1 links, vorher Mitte)
    zeit: {
      links: 3,                // Abstand der Tafel vom linken Bildrand
      oben: 3,                 // Abstand der Tafel vom oberen Bildrand
      hoehe: 13,               // Höhe der Tafel
      innen: 3,                // Rand innen links und rechts
      luecke: 4,               // Abstand zwischen "ZEIT" und der Zeit
      ecke: 2,                 // so viele Pixel sind die Ecken abgeschrägt
      farbeTafel: 'rgba(18, 24, 32, 0.74)', // dunkel, halbtransparent (wie die Tachos)
      farbeRand: '#e6e2d3',    // heller Rand, 1 Pixel
      farbeBeschriftung: '#e6e2d3', // das winzige "ZEIT"
      cpGroesse: 4,            // Checkpoint-Punkte: Kantenlänge
      cpAbstand: 4,            // ... Abstand dazwischen
      cpUnter: 2,              // ... Abstand unter der Tafel
      farbeCpLeer: '#e6e2d3',  // Rahmen eines noch nicht erreichten Checkpoints
      farbeCpErreicht: '#ffd23c', // erreichter Checkpoint (gefüllt)
      meldungUnter: 4,         // Meldung (Zwischenzeit, seit M6.1 auf eigener Tafel) so weit unter den Punkten bzw. dem Live-Vergleich
    },
    // Minimap oben rechts (M6, seit M6.1 ein Ausschnitt): Umgebung des Autos, Norden oben, die Karte fährt mit
    minimap: {
      groesse: 49,             // Tafel so breit und so hoch (Pixel, mit Rand; ungerade, damit das Auto genau in der Mitte steht; M7a: 49 statt 61)
      sichtMeter: 95.6,        // Zoom: so viele Meter reichen vom Auto bis zum Rand der Tafel (kleiner = näher dran);
                               // M7a: 95.6 statt 120, damit es gleich viele Pixel pro Meter bleiben wie vorher (23.5 / 95.6 = 29.5 / 120)
      rechts: 3,               // Abstand der Tafel vom rechten Bildrand
      oben: 3,                 // Abstand der Tafel vom oberen Bildrand
      ecke: 2,                 // abgeschrägte Ecken der Tafel (wie die Zeit-Tafel)
      punktAbstand: 4,         // die Karte nimmt alle ... Streckenmeter einen Punkt (kleiner = rundere Kurven)
      neuFaerbenAb: 15,        // die gefahrene Strecke wird erst weitergemalt, wenn das Auto ... Meter weiter ist
      farbeTafel: 'rgba(18, 24, 32, 0.74)', // dunkelblaue Tafel (wie die Zeit-Tafel)
      farbeRand: '#e6e2d3',    // heller Rand
      farbeOffen: '#8796a6',   // noch nicht gefahrene Strecke (helles Blaugrau), 2 Pixel breit
      farbeGefahren: '#ffa62e', // schon gefahrene Strecke (Gelb/Orange)
      farbeStrassenRand: '#101418', // dünner dunkler Rand um die Strasse (lesbar auf jedem Untergrund)
      farbeStart: '#5fe35a',   // Start (Quadrat, grün)
      startGroesse: 4,         // ... so viele Pixel gross
      farbeZielHell: '#f4f4ee', // Ziel: Karo, helle Felder ...
      farbeZielDunkel: '#101418', // ... und dunkle Felder
      zielGroesse: 4,          // ... so viele Pixel gross
      farbeCpOffen: '#f4f4ee', // Checkpoint-Strich: noch nicht durchfahren (weiss)
      farbeCpDurch: '#5fe35a', // ... durchfahren (grün)
      farbeCpVerpasst: '#ff4a3a', // ... verpasst (rot)
      cpLaenge: 6,             // Checkpoint-Strich quer zur Strecke, so viele Pixel lang (2 Pixel dick)
      farbeGeist: '#7fd4ff',   // M15: Geisterauto: Punkt 3x3 mit dunklem Rand
      farbeAuto: '#ffffff',    // Auto: Pfeil 5x5 Pixel in Blickrichtung (8 Richtungen), hell ...
      farbeAutoRand: '#101418', // ... mit dunklem Rand
    },
    // Live-Vergleich unter der Zeit-Tafel (Meilenstein 6): "-0.8" grün = schneller, "+1.2" rot = langsamer
    vergleich: {
      // Tafel, Schrift und Beschriftung wie die Zeit-Tafel (hud.zeit: Höhe, Ecken, Rand, gleich breit), seit M6.1
      unter: 2,                // Tafel so viele Pixel unter den Checkpoint-Punkten
      aktualisieren: 0.2,      // die Zahl wird höchstens alle ... Sekunden neu angezeigt (5 Mal pro Sekunde)
      nullBis: 0.05,           // Unterschied unter so vielen Sekunden: weiss "0.0"
      hysterese: 0.02,         // gegen Flackern: Farbe/Vorzeichen wechselt erst ... Sekunden über/unter der Grenze
      farbeSchneller: '#5fe35a', // schneller als die Referenz (grün, "-0.8")
      farbeLangsamer: '#ff5a46', // langsamer (rot, "+1.2")
      farbeGleich: '#f4f4ee',  // gleich schnell (weiss, "0.0")
      // (seit M6.1 färben farbeSchneller / farbeLangsamer auch die Zwischenzeit-Meldung am Checkpoint)
    },
    // Taste H (Meilenstein 6): ganzes HUD aus/an, kurzer Hinweis unten in der Mitte
    hudSchalter: {
      hinweisDauer: 1.5,       // so lange steht "HUD AUS" / "HUD AN" (Sekunden)
      hinweisUnten: 12,        // Hinweis so viele Pixel über dem unteren Bildrand
    },
    // Analoge Tachos unten rechts (Meilenstein 1.2)
    tacho: {
      randRechts: 3,           // Abstand des Tempo-Tachos vom rechten Bildrand
      randUnten: 3,            // Abstand der Tachos vom unteren Bildrand
      abstand: 3,              // Abstand zwischen den beiden Tachos
      tempoRadius: 25,         // Grösse des Tempo-Tachos (Radius, Durchmesser = 2 x Radius + 1)
      drehzahlRadius: 22,      // Grösse des Drehzahlmessers
      bogen: 240,              // Nadelbogen in Grad (links unten bis rechts unten)
      tempoMax: 200,           // Skala Tempo bis (km/h)
      tempoStrichLang: 20,     // lange Striche alle ... km/h
      tempoStrichKurz: 10,     // kurze Striche alle ... km/h
      tempoZahlen: 40,         // Zahlen alle ... km/h
      tempoMaxMph: 120,        // Skala in mph (Einstellung "Einheiten", M5a): bis ... mph
      tempoStrichLangMph: 20,  // ... lange Striche alle ... mph
      tempoStrichKurzMph: 10,  // ... kurze Striche alle ... mph
      tempoZahlenMph: 40,      // ... Zahlen alle ... mph
      drehzahlMax: 8,          // Skala Drehzahl bis (x 1000 U/min)
      drehzahlRotAb: 7,        // roter Bereich ab (x 1000 U/min)
      nadelBreite: 1,          // Nadel 1 oder 2 Pixel breit
      tempoNadelFolgen: 7,     // wie schnell die Tempo-Nadel folgt (höher = direkter, gedämpft)
      drehzahlNadelFolgen: 22, // Drehzahl-Nadel folgt schneller
      farbeBlatt: 'rgba(18, 24, 32, 0.74)', // Zifferblatt (halbtransparent dunkel)
      farbeRand: '#e6e2d3',    // heller Rand
      farbeRandAussen: 'rgba(8, 10, 14, 0.8)', // dunkler Ring aussen herum
      farbeStriche: '#e6e2d3', // Skalenstriche
      farbeZahlen: '#ffd23c',  // Skalenzahlen (gelb)
      farbeRot: '#d8352a',     // roter Bereich auf dem Drehzahlmesser
      farbeNadel: '#ff3b2e',   // Nadel
      farbeSchatten: '#101418', // Schatten von Nadel und Schrift
      farbeNabe: '#9aa0a6',    // Knopf in der Mitte
      farbeKasten: 'rgba(0, 0, 0, 0.55)', // Kästchen hinter der Gangzahl
    },
    // M8g: Tacho je Auto. Ein Stil legt nur fest, was vom Stil "klassisch" abweicht. "klassisch" selbst nimmt alle
    // Farben und Masse aus hud.tacho (oben, unverändert seit 0.8f) und nennt hier nur die Form. Welches Auto welchen
    // Stil hat und welche Skala, steht im Fahrprofil (Block "tacho"). Einstellung TACHO = KLASSISCH: alle Autos klassisch.
    tachoStile: {
      klassisch: {
        strichForm: 'linie',     // Skalenstriche: 'linie' (Strich nach innen) oder 'punkt' (LED-Punkte)
        muster: 'glatt',         // Zifferblatt: 'glatt', 'innenring' (Ring in farbeMuster unter den Strichen) oder 'segmentband'
        farbeMuster: null,       // Farbe von Innenring oder Segmentband (null = keins)
        musterBreite: 0,         // so viele Pixel breit ist Innenring (ab dem Rand nach innen) bzw. Segmentband (unter den Strichen)
        rotBreite: 2,            // rotes Band (Drehzahl) so viele Pixel breit, innen am Rand
        nadelLaenge: 4,          // Nadelspitze so viele Pixel vor dem Rand (4 = kurz wie bisher, 2 = lang)
        nadelSchatten: true,     // Nadel mit dunklem Schatten
        farbeNadelSpitze: null,  // die letzten Pixel der Nadel in dieser Farbe (null = ganze Nadel in farbeNadel)
        zahlenSchatten: true,    // Skalenzahlen mit dunklem Schatten (auf hellem Blatt: false)
        farbeBeschriftung: null, // X1000 und KM/H (null = farbeStriche)
        farbeDigital: '#ffd23c', // digitales Tempo unten im Tempo-Blatt
        digitalFenster: null,    // Farbe eines Fensters hinter dem digitalen Tempo (null = keins)
        // Gang-Anzeige unter der Nabe: form 'kasten' (gefüllt), 'rahmen' (gefüllt mit Rahmen), 'ohne' (nur die Ziffer)
        // oder 'led' (7-Segment-Ziffer aus Pixeln); R ist immer rot
        gang: { form: 'kasten', farbeRahmen: null, farbeZiffer: '#ffd23c', zifferSchatten: true, farbeAus: null },
        // M8g, nur im Auto-Stil: Schaltlicht oben im Drehzahlmesser (Schwellen je Auto im Fahrprofil, Block tacho.schaltlicht).
        // form: 'lampe' (runde Lampe, groesse 5 oder 3), 'reihe' (Punkte/LEDs nebeneinander, füllen sich mit der Drehzahl);
        // y = oberste Pixelreihe relativ zur Nabe; farbeAn (Lampe) oder farben (Reihe, je Punkt); farbeAus = Lampe/Punkt aus
        // (dunkel, damit man sie auch aus sieht); farbeBlinken = Farbe beim Blinken (null = farbeAn); hz = Blinken pro
        // Sekunde. null = kein Schaltlicht.
        schaltlicht: null,
        // Ladedruck (Turbo) bzw. Lader (Kompressor) als Leiste auf einer kleinen Tafel über dem Drehzahlmesser:
        // farbe = Füllung, farbeLeer = leerer Teil, segmente = Anzahl Segmente (0 = durchgehender Balken)
        ladeAnzeige: null,
        ladeFolgen: 10,          // so schnell folgt die Ladedruck-Leiste dem Wert (wie die Nadeln: höher = direkter)
      },
      // Audan Quarto: der "Original"-Look, Blatt wie klassisch (anders ist nur die Skala im Profil: rot ab 6500)
      audan: {
        schaltlicht: { form: 'lampe', groesse: 5, y: -9, farbeAn: '#ff3b2e', farbeAus: '#4a1712', hz: 7 },
        ladeAnzeige: { farbe: '#ffd23c', farbeLeer: '#2a3038', segmente: 0 },
      },
      // Lanza Delto (Werk weiss/blau/rot): tiefschwarzes Blatt mit blauem Randring, weisse Ziffern, breites rotes Band,
      // weisse Nadel mit roter Spitze
      delto: {
        farbeBlatt: 'rgba(4, 6, 10, 0.88)', farbeRand: '#4a86f0', muster: 'innenring', farbeMuster: '#1f4fb4', musterBreite: 1,
        farbeStriche: '#f4f4ee', farbeZahlen: '#f4f4ee', farbeRot: '#e8352a', rotBreite: 3,
        farbeNadel: '#f4f4ee', farbeNadelSpitze: '#ff3b2e', farbeNabe: '#c8ccd2', farbeDigital: '#f4f4ee',
        gang: { form: 'rahmen', farbeRahmen: '#4a86f0', farbeZiffer: '#f4f4ee' },
        schaltlicht: { form: 'reihe', y: -8, farben: ['#4a86f0', '#4a86f0', '#ff3b2e'], farbeAus: '#1a2433', hz: 7 },
        ladeAnzeige: { farbe: '#4a86f0', farbeLeer: '#1a2433', segmente: 0 },
      },
      // Fard Escorta (Werk weiss/blau, Vintage): cremeweisses Blatt, schwarze Striche und Ziffern, dunkelblauer Rand,
      // schwarze Nadel ohne Schatten, mattes Rot; das digitale Tempo in einem dunklen Fenster (wie ein Kilometerzähler)
      escorta: {
        farbeBlatt: 'rgba(236, 228, 202, 0.95)', farbeRand: '#1e3474', muster: 'innenring', farbeMuster: '#1e3474', musterBreite: 1,
        farbeStriche: '#16181c', farbeZahlen: '#16181c', zahlenSchatten: false, farbeRot: '#b4503f',
        farbeNadel: '#16181c', nadelSchatten: false, farbeNabe: '#6a7078', farbeDigital: '#f4f4ee', digitalFenster: '#23262c',
        gang: { form: 'ohne', farbeZiffer: '#16181c', zifferSchatten: false },
        schaltlicht: { form: 'lampe', groesse: 3, y: -8, farbeAn: '#e0302a', farbeAus: '#c9b9a4', hz: 7 },
      },
      // Lanza 073 (Werk weiss mit grün/gelb, LED-Look): dunkles Blatt, Segmentband mit Lücken am Rand, Striche als Punkte,
      // grüne Ziffern, lange gelbe Nadel
      l073: {
        farbeBlatt: 'rgba(8, 14, 12, 0.88)', farbeRand: '#56685c', strichForm: 'punkt', muster: 'segmentband', farbeMuster: '#173d22', musterBreite: 3,
        farbeStriche: '#6cf05a', farbeZahlen: '#6cf05a', farbeRot: '#d8352a', rotBreite: 3,
        farbeNadel: '#ffd23c', nadelLaenge: 2, farbeNabe: '#ffd23c', farbeDigital: '#6cf05a', farbeBeschriftung: '#4cc050',
        gang: { form: 'led', farbeZiffer: '#6cf05a', farbeAus: '#0b1a10' }, // farbeAus = dunkle, nicht leuchtende Segmente
        schaltlicht: { form: 'reihe', y: -7, farben: ['#6cf05a', '#6cf05a', '#ffd23c', '#ffd23c', '#ff3b2e'], farbeAus: '#173d22', hz: 7 },
        ladeAnzeige: { farbe: '#6cf05a', farbeLeer: '#173d22', segmente: 5 },
      },
      // Subora Imprexa (Werk blau mit gelb): blaues Blatt, heller blauer Ring unter den Strichen, gelber Randring,
      // gelbe Ziffern und gelbe Nadel
      imprexa: {
        farbeBlatt: 'rgba(15, 33, 80, 0.92)', farbeRand: '#f5d020', muster: 'innenring', farbeMuster: '#1d46a8', musterBreite: 6,
        farbeStriche: '#f4f4ee', farbeZahlen: '#f5d020', farbeRot: '#ff5a3c',
        farbeNadel: '#f5d020', farbeNabe: '#f5d020', farbeDigital: '#f5d020', farbeKasten: '#1d46a8',
        gang: { farbeZiffer: '#f5d020' },
        schaltlicht: { form: 'lampe', groesse: 5, y: -9, farbeAn: '#f5d020', farbeBlinken: '#ff3b2e', farbeAus: '#2a3a6a', hz: 7 },
        ladeAnzeige: { farbe: '#f5d020', farbeLeer: '#1d46a8', segmente: 0 },
      },
    },
  },

  // --- Pace-Notes: Ansagen des Beifahrers oben im Bild (Meilenstein 4) ----------
  // Alles wird beim Laden aus der Strecke berechnet (js/pacenotes.js), nichts von Hand pro Kurve.
  // Prüfen und Liste ansehen: node tools/pacenotes-test.mjs
  pacenotes: {
    an: true,                  // Standard beim ersten Start (danach merkt sich der Browser die Taste)
    taste: 'KeyN',             // Taste zum Ein-/Ausschalten (N)
    speicherName: 'alpineRally.paceNotes', // unter diesem Namen merkt sich der Browser "an/aus"

    // --- Kurven finden ---
    glaetten: 4,               // Krümmung über so viele Meter vor und nach jedem Punkt mitteln
    minKruemmung: 1 / 350,     // flacher als Radius 350 m zählt nicht als Kurve
    lueckeFuellen: 12,         // zwei Stücke in die gleiche Richtung mit kürzerer Lücke (Meter) = eine Kurve
    minWinkel: 15,             // Kurven mit weniger Richtungsänderung (Grad) bekommen keine Ansage
    kehreRadius: 18,           // enger als das (Meter) und ...
    kehreWinkel: 120,          // ... mindestens so viel Richtungsänderung (Grad) = Kehre (wie die Kehren-Schilder)
    kehrenGruppe: 300,         // Kehren mit weniger Abstand (Meter) gehören zur selben Gruppe (1/4, 2/4 ...)

    // --- Kurventempo -> Stufe (kalibriert mit tools/pacenotes-test.mjs an der echten Fahrphysik) ---
    // Kurventempo = Grenztempo: so schnell kommt der Testfahrer gerade noch durch die Kurve (Automitte höchstens
    // 1 m auf dem Bankett, kein Aufprall). Gemessen auf dem Belag der Kurve (auf Schotter langsamer) und
    // gespeichert in js/pacenotes-tempo.js (neu messen: node tools/pacenotes-test.mjs --schreiben).
    // Stufen-Grenzen (km/h): unter dem 1. Wert Stufe 1, ab dem letzten Wert Stufe 6 (= Vollgas)
    stufenGrenzen: [50, 70, 85, 100, 125],
    // Nur Reserve, falls eine Kurve nicht gemessen ist: geschätztes Tempo = Wurzel(querBeschl x Grip des
    // Belags x wirksamer Radius); wirksamer Radius = kleinster Radius + etwas Strassenbreite zum Begradigen
    querBeschl: 8.5,           // so viel Querbeschleunigung (m/s²) hält das Auto auf Asphalt (aus den Messungen)
    breiteNutzen: 1.5,         // so viel Strassenbreite (Meter) nutzt man zum Begradigen der Kurve
    engWeitAnteil: 0.2,        // im untersten 20 % des Tempobereichs der Stufe "ENG", im obersten "WEIT"
    langWinkel: 100,           // Kurve mit mehr Richtungsänderung (Grad, keine Kehre) = "LANG"
    langLaenge: 130,           // ... oder länger als so viele Meter = "LANG"
    oeffnetFaktor: 1.7,        // Radius am Ende so viel grösser als der kleinste = "ÖFFNET" (am Anfang: "ZIEHT ZU")

    // --- Schikane ---
    schikaneLuecke: 15,        // zwei Gegenkurven mit höchstens so viel Gerade dazwischen (Meter) ...
    schikaneWinkel: 75,        // ... je höchstens so viel Richtungsänderung (Grad) ...
    schikaneLaenge: 100,       // ... und zusammen höchstens so lang (Meter) = eine Schikane

    // --- Gerade, Kuppe, Senke ---
    geradeMin: 180,            // so lange (Meter) ohne angesagte Kurve = "GERADE" mit Länge
    geradeRunden: 50,          // Länge der Geraden auf so viele Meter abrunden
    kuppeAugHoehe: 1.3,        // Kuppe: Augenhöhe des Fahrers über der Strasse (Meter) ...
    kuppeSicht: [25, 70],      // ... die Strasse so weit voraus (Meter) muss hinter der Kuppe verschwinden
    kuppeMinKnick: 0.05,       // ... und die Steigung muss um mindestens so viel kippen (0.05 = 5 %)
    senkeMinKnick: 0.06,       // Senke: Gefälle kippt um mindestens so viel in Steigung (0.06 = 6 %) ...
    senkeVorGefaelle: 0.01,    // ... und vorher geht es bergab (Steigung höchstens 1 %): echte Mulde
    knickStrecke: 25,          // Steigung vor und nach dem Knick über so viele Meter gemessen

    // --- Felswand ---
    // "FELSWAND" nur, wenn in einem Felswand-Stück eine Kurve liegt, die die Wand AUSSEN hat
    // (wer zu weit rausträgt, landet an der Wand), und ihre Ansage höchstens diese Stufe hat
    wandMaxStufe: 4,

    // --- Ziel ---
    zielVor: null,             // "ZIEL" so viele Meter vorher (null = wie alle anderen Ansagen, nach Vorlaufzeit)
    // --- Sprung (M10c) ---
    sprungVor: 175,            // "SPRUNG" so viele Meter vor der Absprungkante (Kuppen/Senken in der Sprungzone ersetzt er)
    eisVor: 150,               // M11a: "EIS" (Schneeflocke) so viele Meter vor dem Anfang einer Eisstelle
    abgrundVor: 175,           // M11c: "ABGRUND" so viele Meter vor dem Anfang einer Absturzkante (Streckendatei absturzkanten)
    schluchtVor: 230,          // M16b: "ABGRUND" so viele Meter vor der Schluchtbrücke (dort ist man schnell)
    hindernisVor: 210,         // M16b: Tiere und Zuschauer auf der Strasse so viele Meter vorher
    torVor: 170,               // M16b: "TOR" (enger Torbogen) so viele Meter vorher
    tunnelVor: 230,            // M16b: "TUNNEL" so viele Meter vor dem Eingang (Zeit, das Licht einzuschalten)
    skifahrerVor: 175,         // M11c: "SKIFAHRER" so viele Meter vor einer Pistenkreuzung mit querenden Skifahrern

    // --- Zusammenfassen ---
    zusammen: 28,              // Ansagen näher beisammen (Meter) werden intern eine Ansage (Text mit "UND")
    abzweigFang: 30,           // Abzweig/Einmündung: Kurve so nah an der Kreuzung (Meter) gehört dazu
    maxZeichen: 24,            // längster Text einer Ansage (nur intern und für F3)

    // --- Was wird angezeigt (M4.1: knapper) ---
    // Diese Ansagen werden weiter berechnet, aber nur gezeigt, wenn hier true steht
    anzeigen: {
      felswand: false,         // Warndreieck "Felswand"
      senke: false,            // Mulde
      gerade: false,           // Pfeil "Gerade"
      belag: false,            // Belagwechsel als eigene Ansage (beim Abzweig steht er immer als kleines Zeichen)
    },

    // --- Wann erscheint eine Kachel (M4.1: später, höchstens 2) ---
    vorlaufZeit: 4,            // so viele Sekunden vorher (bei der aktuellen Geschwindigkeit) ...
    vorlaufMin: 50,            // ... aber mindestens so viele Meter vorher ...
    vorlaufMax: 160,           // ... und höchstens so viele
    vorlaufBremsen: 1.25,      // bei Kehren, Abzweigen und Einmündungen so viel mal früher (dort muss man vorher bremsen)
    maxKacheln: 2,             // höchstens so viele Kacheln gleichzeitig
    gruppeAbstand: 40,         // Ansagen näher beisammen (Meter) erscheinen zusammen (z. B. links 3, rechts 4)
    einblenden: 0.2,           // Sekunden zum Einblenden
    ausblenden: 0.3,           // Sekunden zum Ausblenden (beim Passieren der Kurvenmitte)
    nachruecken: 10,           // wie schnell die nächste Kachel nach links rutscht (höher = schneller)

    // --- Aussehen (Pixel im 320x180-Bild) ---
    oben: 1,                   // Abstand der Tafel vom oberen Bildrand (Tafel ist mittig)
    innen: 1,                  // Rand innen (zwischen Tafel-Rand und Kachel), Tafel ist dann 17 Pixel hoch
    luecke: 3,                 // Platz zwischen zwei Kacheln
    farbeTafel: 'rgba(18, 24, 32, 0.62)', // dunkel, halbtransparent
    farbeRand: 'rgba(230, 226, 211, 0.35)', // sehr dezenter heller Rand
    farbeSchatten: '#101418',  // Schatten unter den Symbolen
    farbeZeichen: '#f4f4ee',   // kleine Zeichen (eng, weit, lang, öffnet, zieht zu, Kehren-Nummer)
    farbeGesperrt: '#8a9096',  // abgesperrter Ast beim Abzweig/bei der Einmündung (grau)
    farbeSchotter: '#d8c08a',  // Zeichen "Schotter" beim Abzweig
    farbeWiese: '#9be07a',     // Zeichen "Wiesenweg" beim Abzweig
    farben: {                  // Farben der Symbole und der Stufen-Zahl
      rot: '#ff4a3a',          // Stufe 1-2, Kehre, "NICHT SCHNEIDEN", Absperrung
      gelb: '#ffd23c',         // Stufe 3-4
      gruen: '#7ee05a',        // Stufe 5-6, "SCHNEIDEN"
      weiss: '#f4f4ee',        // Kuppe, Ziel (und die abschaltbaren: Gerade, Senke, Belag)
    },
    // Texte (Grossbuchstaben)
    texte: {
      links: 'LINKS', rechts: 'RECHTS', und: 'UND', kehre: 'KEHRE', schikane: 'SCHIKANE',
      gerade: 'GERADE', kuppe: 'KUPPE', senke: 'SENKE', abzweig: 'ABZWEIG', einmuendung: 'EINMÜNDUNG',
      schotter: 'SCHOTTER', wiesenweg: 'WIESENWEG', felswand: 'FELSWAND', ziel: 'ZIEL',
      schneiden: 'SCHNEIDEN', nichtSchneiden: 'NICHT SCHNEIDEN', sprung: 'SPRUNG',
      eng: 'ENG', weit: 'WEIT', lang: 'LANG', oeffnet: 'ÖFFNET', ziehtZu: 'ZIEHT ZU',
      schnee: 'SCHNEE', eis: 'EIS', // M11a
      abgrund: 'ABGRUND', skifahrer: 'SKIFAHRER', // M11c
      tunnel: 'TUNNEL', tor: 'ENGES TOR', ziegen: 'ZIEGEN', schafe: 'SCHAFE', esel: 'ESEL', stiere: 'STIERE', leute: 'ZUSCHAUER', // M16b
    },
  },

  // --- Taste R: zurück auf die Strasse (M4.1: mit Wartezeit) -------------------------
  // Während der Wartezeit ist das Auto gesperrt (bremst bis zum Stand, kein Gas, keine Lenkung),
  // die Rennzeit läuft weiter. Danach steht das Auto auf der Strassenmitte, Tempo 0.
  // Vor dem Start (sofort zurück) und nach dem Ziel (Neustart) gilt die Wartezeit nicht.
  zurueck: {
    wartezeit: 4,              // Sekunden (3-5 sinnvoll; 0 = sofort wie früher)
    bremse: 0.7,               // so stark bremst das gesperrte Auto (0..1, wie das Bremspedal)
    oben: 3,                   // Anzeige "Zeichen + Zahl" so viele Pixel unter der Pace-Notes-Tafel (mittig)
    farbe: '#ffd23c',          // Farbe von Zeichen und Zahl
  },

  // --- Schäden am Auto (M14, js/schaden.js) ------------------------------
  // In der Rally immer, in der Einzeletappe wählbar. Jedes Teil geht von 0 (heil) bis 100 (ganz kaputt)
  // Wiederholung nach dem Ziel (M15, js/wiederholung.js): Fernsehkameras am Streckenrand
  wiederholung: {
    laenge: [4.2, 6.8],        // so lang (s) ist eine Einstellung
    muster: ['tv', 'tv', 'tv', 'vogel', 'tv', 'tv', 'heck', 'tv', 'tv', 'tv', 'heck', 'tv', 'tv', 'vogel'], // Reihenfolge: Fernsehkamera, von hinten, von oben
    quer: [6.5, 9, 12, 16, 23], laengs: [-20, -8, 4, 16, 28], hoch: [1.4, 2.6, 5.2, 8.5], // hier wird ein Platz gesucht (m): neben der Fahrlinie, entlang, über dem Boden
    luft: 1.3, strasseLuft: 1.6, // so viel Platz (m) braucht die Kamera ringsum und bis zum Strassenrand
    sicht: 0.8,                // das Auto muss in so viel Anteil der Zeit frei zu sehen sein
    nah: 5, schoen: 9, weit: 150, // so nah darf es höchstens kommen, so nah ist schön, weiter weg zählt es nicht als zu sehen (m)
    hausHoch: 8,               // so hoch gelten Häuser und Zelte bei der Suche (m)
    voraus: 0.1, schwenk: 9,   // Schwenk: schaut so viele Sekunden voraus, so schnell folgt er
    bildHoch: 3.6, zoom: [11, 56], zoomRate: 3.2, // Zoom: so viele Meter über und unter dem Auto sind im Bild, kleinstes und grösstes Sichtfeld (Grad), Tempo
    jeBild: 6,                 // so viele Plätze werden je Bild geprüft
    ausrollen: 2.6,            // so lange (s) nach der Ziellinie geht es weiter
    sprung: { ab: 0.55, vor: 1.3, nach: 1.5, zeitlupe: 0.42, weich: 9, quer: [6.5, 8, 11, 15, 21], laengs: [-10, -3, 4, 12, 20], hoch: [1.0, 1.7, 3.2, 6], tief: 0.7, bildHoch: 4.4 }, // Sprung: tief = so gern steht die Kamera unten (man soll die Luft unter den Rädern sehen); ab so viel Flugzeit (s) eine eigene Einstellung; Vorlauf, Nachlauf, Tempo der Zeitlupe
    ton: { nah: 14, fern: 110, leise: 0.16 }, // Motor: bis 14 m voll, ab 110 m nur noch so laut
    hinweis: 5,                // so lange (s) stehen die Tasten im Bild
    nachtHell: 5,              // nachts sieht die Fernsehkamera mehr als das Auge: so viel Mal helleres Umgebungslicht
  },
  // Geisterauto (M15, js/geist.js, js/aufnahme.js, js/geistspeicher.js)
  geist: {
    proSekunde: 20,            // so viele Stellen je Sekunde werden aufgezeichnet (Teiler von 120), dazwischen wird weich gerechnet
    dauerMax: 600,             // Platz für so viele Sekunden; wer länger braucht, wird gröber aufgezeichnet (10, 5 Stellen ...)
    ausrollen: 6,              // nach der Ziellinie höchstens so lange (s) weiter aufzeichnen
    zeichenMax: 38000,         // so lang darf der gepackte Text eines Geists werden, sonst wird er gröber (rund 40 KB je Geist)
    // So sieht er aus (M15b): Karosserie halb durchsichtig, rundum eine eisblaue Linie. Abstand zu deinem Auto oder zur Kamera, was näher ist
    deckFern: 0.55, deckNah: 0.06, // so deckend ist die Karosserie weit weg / ganz nah (0 bis 1)
    nah: 5, fern: 14,          // bis 5 m fast unsichtbar, ab 14 m kräftig
    wegAb: 2.8,                // so nah vor der Kamera (Cockpit, Haube) ganz weg
    sichtweite: 700,           // weiter weg wird er nicht gezeichnet (m)
    farbe: '#bfe6ff', farbeStark: 0.22, // ein Hauch Eisblau über dem Lack, damit man ihn nie für ein echtes Auto hält
    umriss: { farbe: '#7fe4ff', breite: 1, fern: 1, nah: 0.28, rand: '#0a2036', randStark: 0.6, mindest: 3 }, // Linie: Farbe, Breite (Rasterpunkte von 320x180), Stärke fern / nah; so breit (Rasterpunkte) bleibt er auch ganz weit weg; dunkler Rand aussen und wie stark er ist
    datei: { hoechstens: 4000000, geistHoechstens: 120000, weitWeg: 150 }, // Dateien: grösste Sicherung und grösster Geist (Zeichen), so weit (m) darf eine fremde Fahrt neben Start, Ziel und Strecke liegen
    bleibt: 4,                 // so lange (s) steht er nach seiner Fahrt noch da
    schild: { ab: 8, bis: 320, hoch: 0.25, deckt: 1, farbe: '#f0faff', schatten: '#101418' }, // kleine Fahne mit Name: sichtbar von / bis Abstand (m), Höhe über dem Dach (m)
  },
  schaden: {
    gelb: 15, rot: 60,         // ab so viel wird ein Teil gelb bzw. rot angezeigt (und muss in den Service)
    abTempo: 20,               // erst ab so viel km/h Richtung Hindernis gibt es Schaden (Wände: wenn die Motor-Strafe auslöst) ...
    vollTempo: 80,             // ... und ab so viel km/h ist es ein voller Treffer
    vollHinten: 35,            // rückwärts ist das Auto nie schnell: hinten ist es schon ab so viel km/h ein voller Treffer
    mindest: 0.15,             // Anteil eines vollen Treffers, den der kleinste Treffer mit Schaden macht
    sperre: 1,                 // so lange (s) nach einem Treffer zählt der nächste nicht (ein Crash = ein Treffer)
    maxJeTreffer: 70,          // höchstens so viele Punkte je Teil und Treffer
    radHart: 0.6,              // ab diesem Anteil eines vollen Treffers von der Seite ist es ein harter: Das getroffene Rad wird dann schneller rot als sein Nachbar
    // Punkte bei einem vollen Treffer. Schräg getroffen: von beidem ein Teil
    treffer: {
      vorne: { motor: 70, licht: 70, lenkung: 40 },
      seite: { lenkung: 65, reifen: 60 },
      hinten: { bremsen: 70 },
      landung: { federung: 60, reifen: 15, bremsen: 15 },
      wasser: { motor: 45 },
      absturz: { motor: 25, lenkung: 25, bremsen: 20, federung: 30, reifen: 20, licht: 25 },
    },
    landung: { ab: 8.5, voll: 14 }, // harte Landung nach einem Sprung: ab so viel m/s senkrecht zum Boden kostet sie Schaden, voll ab ...
    // Fahrwirkung: Werte bei 100, dazwischen gleichmässig. Wirkt nur über Eingaben und Faktoren, die ins Fahrmodell hineingehen (js/physics.js bleibt)
    wirkung: {
      motor: 0.17,             // so viel weniger Antrieb
      motorLangsam: [6, 22],   // unter 6 m/s nur halb so viel, ab 22 m/s ganz (damit das Auto am steilen Schneehang immer hochkommt)
      zug: 0.07,               // Lenkung: zieht zur Seite, Anteil vom vollen Einschlag ...
      zugAb: [3, 14],          // ... beginnt bei 3 m/s, voll ab 14 m/s (nie im Stand)
      spur: 0.6,               // ... und die schiefen Räder schleifen: so viel bremst es (m/s²) ...
      bergauf: 9,              // ... bergauf weniger, ab 1 / 9 = 11 % Steigung gar nicht (sonst bliebe ein schwaches Auto fast stehen)
      motorBergauf: [4, 0.35], // der Motorschaden zählt bergauf auch weniger: 1 - 4 mal Steigung, aber mindestens so ein Anteil
      bremsen: 0.25,           // so viel weniger Bremskraft
      federHalt: 0.03,         // Federung: auf losem und unebenem Boden etwas weniger Halt ...
      landungVerlust: 0.08,    // ... eine harte Landung kostet so viel Tempo dazu ...
      landungHalt: 0.18, landungZeit: 1.3, // ... und danach so lange (s) so viel weniger Halt (klingt ab)
      federWeich: 1.1,         // Karosserie wankt und nickt so viel stärker (1.1 = gut doppelt) und schwingt länger nach
      reifenGelb: 0.05,        // Reifen: so viel weniger Halt bis kurz vor dem Platten
      platt: { halt: 0.09, zug: 0.03, bremst: 0.1, tempo: [140, 162] }, // Platten (ab rot): weniger Halt, leichtes Ziehen, bremst (m/s²), ab / bis km/h kein Antrieb mehr
    },
    // So sieht es aus (js/schadenbild.js), Masse in Metern
    bild: {
      beule: {
        kante: 0.55,            // so lang dürfen die Kanten der Karosserie nach dem Unterteilen höchstens sein (kleiner = feinere Beulen, mehr Dreiecke)
        vorneTief: 1.15, vorne: 0.2, vorneMehr: 0.26, // vorne: so weit hinten beginnt es; so weit geht die Nase zurück; auf der getroffenen Seite dazu
        hintenTief: 0.85, hinten: 0.14, hintenMehr: 0.16, seite: 0.17, falte: 0.17, // Heck, Türen, Falten in Haube und Kofferraum
        fluegelSchief: 0.22,   // so schief hängt der Flügel, bevor er abfällt
      },
      glasAb: 35,              // ab so vielen Beulen springen die Scheiben dieser Seite
      kratzer: { je: { seiteL: 46, seiteR: 46, vorne: 40, oben: 34, hinten: 34, fluegel: 0 }, farben: ['#b4b8bc', '#3a3c40', '#8a8e92', '#5a4a3c'], glas: '#dfe8ee', glasDunkel: '#8ea2b4' },
      lampeAus: '#1c1e22',     // Glas eines kaputten Scheinwerfers
      // Rauch (js/staub.js, wie der Staub): gelb hell und dünn, rot dunkel und dick. ab = Höhe über dem Boden (m)
      rauch: {
        an: true, max: 90, seed: 414, farbe: '#c8ccd0', ab: 0.78, proSekunde: 46, ruhig: 1, drift: 0, handbremse: 0, anfahren: 0, leben: [0.8, 1.7], groesse: [0.35, 2.1], deckkraft: 1.25,
        mitnehmen: 0.8, streuung: 0.5, driftSeitlich: 0, aufsteigen: 2.3, bremsen: 0.55, belaege: { hell: { farbe: '#e4e7e8', staerke: 0.35 }, dunkel: { farbe: '#2c2d30', staerke: 1.15 }, innenHell: { farbe: '#e4e7e8', staerke: 0.05 }, innenDunkel: { farbe: '#4a4b4e', staerke: 0.12 } }, // (innen: Cockpit und Haube, nur ein paar Fetzen, man muss die Strasse sehen)
      },
      funken: { max: 40, ab: 6, proSekunde: 70, leben: 0.45, gross: 0.05, farben: ['#fff2b0', '#ffc83c', '#ff8a1e'] }, // am platten Rad, ab so viel m/s
      teile: { mit: 0.55, hoch: 3.6, springt: 0.38 }, // abgefallene Teile: Anteil vom Autotempo, Wurf nach oben (m/s), Sprungkraft am Boden
      licht: { einer: 0.55, schwach: 0.42 }, // Scheinwerfer: Helligkeit mit einem und mit keinem heilen (nie ganz dunkel)
      riss: { ort: [-0.34, 0.24], lang: 0.36, breit: 0.0045, farbe: '#e4ecf2' }, // Sprung in der Frontscheibe im Cockpit: Beifahrerseite, unten (m)
      stand: { platt: 0.8, neigung: 1.5, federNeigung: 2.2, tiefer: 0.05 }, // platter Reifen (Höhe), Neigung (Grad), kaputte Federung: Neigung (Grad), tiefer (m)
    },
    // Aussehen: Beulen und Kratzer je Seite (0 bis 100)
    beule: {
      je: 85, kratzer: 70,     // Zuwachs bei einem vollen Treffer
      streifen: 14, streifenMax: 45, // leichtes Streifen: nur Kratzer, höchstens so viele
      absturz: 0.35,           // Beulen ringsum nach einem Absturz (Anteil eines vollen Treffers)
      spiegel: 28, stossstange: 45, spoiler: 70, // ab so vielen Beulen auf dieser Seite fällt das Teil ab
    },
  },

  // --- Rally (M13d): mehrere Etappen gegen erfundene Gegner (js/rally.js Plan und Speicher, js/gegner.js Zeiten) ---
  rally: {
    laengen: [4, 8],           // Etappen je Rally (8 = jede Strecke zweimal; M16a: vier Strecken)
    laengenAlt: [3, 6],        // nicht ändern: Rallys und Bestenlisten bis 0.15b (drei Strecken) bleiben gültig
    strafe: 30,                // Sekunden Strafe, wenn eine Etappe abgebrochen wird und der Neustart schon weg ist
    serviceNach: 2,            // Service-Park nach jeder so vielten Etappe (nie nach der letzten)
    // DIE Schraube für die Stärke der Gegner: mal alle Gegnerzeiten (1.08 = 8 % langsamer, 0.94 = 6 % schneller)
    // (M13e: LEICHT und MITTEL 3 % schneller, SCHWER 5 %. Gilt für neue Rallys: Eine angefangene behält den Wert vom Start)
    stufen: { leicht: 1.048, mittel: 0.97, schwer: 0.893 },
    stufenAlt: { leicht: 1.08, mittel: 1, schwer: 0.94 }, // nicht ändern: Werte aus 0.13d, für Rallys, die damals begonnen haben
    // Linos Zeit je Strecke (Sekunden, trocken, mit diesem Auto): Der schnellste Gegner auf MITTEL fährt etwa so schnell.
    // Neue Bestzeit von Lino? Hier eintragen, der Rest rechnet sich von selbst.
    anker: {
      alpen: { zeit: 143.58, auto: 'delto' },      // 2:23.58
      finnland: { zeit: 175.98, auto: 'delto' },   // 2:55.98
      skigebiet: { zeit: 204.41, auto: 'rt4' },    // 3:24.41
      // VORLÄUFIG (M16b, neuer Verlauf): Lino ist hier noch nicht gefahren. Geschätzt aus dem Testfahrer (268.9 s) mal dem Mittel der drei anderen
      // Strecken (Lino / Testfahrer = 0.88, 1.10, 1.03). Nach deiner ersten guten Fahrt hier deine Zeit in Sekunden und dein Auto eintragen
      sierra: { zeit: 269.4, auto: 'rt4' },        // 4:29.40
    },
    // So schnell ist der Testfahrer mit jedem Auto (Sekunden, tools/m13d-eichung.mjs): Es zählt nur das Verhältnis der Autos zueinander,
    // damit eine Stufe mit jedem Auto etwa gleich schwer ist. (Lanza 073 in Finnland: aus dem vorsichtigen Stil, schneller rutscht er hinaus)
    autoZeiten: {
      alpen: { rt4: 162.7, delto: 162.6, escorta: 164.0, l073: 162.1, imprexa: 162.6 },
      finnland: { rt4: 160.5, delto: 160.6, escorta: 161.3, l073: 162.0, imprexa: 160.2 },
      skigebiet: { rt4: 199.1, delto: 200.0, escorta: 212.0, l073: 213.7, imprexa: 199.5 },
      sierra: { rt4: 268.9, delto: 269.6, escorta: 270.7, l073: 271.6, imprexa: 268.7 }, // (Escorta und Lanza 073: Abstand zum Audan wie in M16a, mit digitaler Lenkung rutschen sie dem Testfahrer weg)
    },
    nass: { alpen: 1.062, finnland: 1.048, skigebiet: 1.042, sierra: 1.024 }, // so viel langsamer sind alle bei Regen, Schneesturm, Sandsturm (Testfahrer)
    nacht: 1.015,              // ... und in der Nacht
    // Nicht ändern (M16b): Werte der Sierra aus 0.16a, für schon gefahrene Etappen in Rallys, die damals begonnen haben
    alt016: { sierra: { anker: { zeit: 262.5, auto: 'rt4' }, autoZeiten: { rt4: 262.0, delto: 263.3, escorta: 263.8, l073: 264.6, imprexa: 262.2 }, nass: 1.025, anteile: [0.216, 0.307, 0.492, 0.633, 0.838] } },
    // Anteil der Etappenzeit bis zu jedem Checkpoint (Testfahrer): daraus kommen die Zwischenzeiten der Gegner
    anteile: { alpen: [0.193, 0.555, 0.814], finnland: [0.242, 0.421, 0.645, 0.841], skigebiet: [0.285, 0.535, 0.774], sierra: [0.224, 0.315, 0.498, 0.638, 0.841] },
    feld: {
      vorne: 0.01,             // der schnellste Gegner einer Etappe liegt höchstens so weit neben dem Anker (0.01 = 1 %)
      hinten: [0.09, 0.11],    // der langsamste liegt so weit hinter dem Anker
      form: 0.015,             // Tagesform: jede Etappe bis zu so viel schneller oder langsamer
      lieblings: -0.012, schwach: 0.016, // auf der Lieblingsstrecke schneller, auf der schwächeren langsamer
      dreher: 0.05,            // so oft passiert einem Gegner ein Dreher (0.05 = jede zwanzigste Fahrt) ...
      dreherZeit: [5, 12],     // ... und so viele Sekunden kostet er
    },
    // Pech der Gegner (M14, nur in Rallys ab 0.14): je 3 Etappen im ganzen Feld 0, 1, 2 oder 3 Pannen mit diesen Wahrscheinlichkeiten; zeit = Sekunden, die sie kosten
    pannen: { wieViele: [0.1, 0.45, 0.35, 0.1], arten: { platten: [10, 25], motor: [8, 20], lenkung: [5, 15] } },
    // (heim / auchSchwach: zweite Lieblings- und schwache Strecke, M16a)
    // Die sieben Gegner (alle erfunden). staerke: 0 = der Schnellste, 0.09 = 9 % langsamer. Die Autos sind nur Anzeige
    fahrer: [
      { name: 'KORPELO', land: 'FIN', auto: 'delto', staerke: 0, lieblings: 'finnland', schwach: 'alpen', figur: { haar: '#e8d08a', haut: '#f0cba8', hautDunkel: '#d0a07c', bart: '#d8b86a' } },
      { name: 'DELCOMBE', land: 'FRA', auto: 'l073', staerke: 0.001, lieblings: 'alpen', schwach: 'skigebiet', figur: { frau: true, haar: '#2a1c18', haut: '#e8ba94', hautDunkel: '#c8966f' } },
      { name: 'STEINMOOS', land: 'SUI', auto: 'rt4', staerke: 0.004, lieblings: 'skigebiet', schwach: 'finnland', figur: { haar: '#4a3020', kappe: '#c8281e', haut: '#e8ba94', hautDunkel: '#c8966f' } },
      { name: 'NYKVALL', land: 'SWE', auto: 'imprexa', staerke: 0.026, lieblings: 'skigebiet', schwach: 'alpen', auchSchwach: 'sierra', figur: { frau: true, zopf: true, haar: '#f0d878', haut: '#f4d0b0', hautDunkel: '#d8a684' } },
      { name: 'BELLUCIO', land: 'ITA', auto: 'delto', staerke: 0.046, lieblings: 'alpen', schwach: 'finnland', figur: { haar: '#1c1816', schnauz: '#1c1816', haut: '#d8a47a', hautDunkel: '#b48058' } },
      { name: 'PENMOOR', land: 'GBR', auto: 'escorta', staerke: 0.066, lieblings: 'finnland', schwach: 'skigebiet', figur: { frau: true, zopf: true, haar: '#b84a20', haut: '#f4d0b0', hautDunkel: '#d8a684' } },
      { name: 'ROCAVERA', land: 'ESP', auto: 'escorta', staerke: 0.086, lieblings: 'alpen', schwach: 'skigebiet', heim: 'sierra', figur: { haar: '#241a16', bart: '#3a2a22', haut: '#c89468', hautDunkel: '#a4744c' } },
    ],
    // 3D-Figuren aus Klötzchen (M13e, js/figur3d.js): Farben der 5 Looks des Spielers, der Gegner (je Auto), Mechaniker und Zuschauer
    figuren: {
      fahrer: { anzug: '#ff8a1e', dunkel: '#b8560c', streifen: '#f8f4e8', haut: '#e8ba94', hautDunkel: '#c8966f', haar: '#5a3a22', schuh: '#1c1c20', handschuh: '#2a2c32', gurt: '#2a2c32' },
      fahrerin: { anzug: '#14948c', dunkel: '#0c5c5c', streifen: '#ff5a96', haut: '#f0c8a4', hautDunkel: '#d09c78', haar: '#8a3a1c', schuh: '#f0f0ea', handschuh: '#f0f0ea', gurt: '#f0f0ea' },
      helm: { anzug: '#2c50c0', dunkel: '#f0f0ea', streifen: '#e8281e', haut: '#e8ba94', schuh: '#1c1c20', handschuh: '#1c1c20', gurt: '#1c1c20', schale: '#f4f4f0', visier: '#1a2434', visierRand: '#3a4454', glanz: '#8cc8f0' },
      retro: { anzug: '#6a3a20', dunkel: '#4a2814', hose: '#3c5a8c', haut: '#e0a87c', hautDunkel: '#bc8458', haar: '#2c1a10', schuh: '#f4f4ee', streifen: ['#f0c040', '#e87a20', '#c83c1c', '#6a3a20'], brille: ['#2c1c14', '#e8b428', '#d8904c'] },
      kuh: { anzug: '#f4f2ea', fleck: '#24201e', rosa: '#f4a8b0', horn: '#e8d8a8', hornSpitze: '#a89468', haut: '#e8ba94', hautDunkel: '#c8966f', riemen: '#b82820', glocke: '#e0a828' },
      anzug: { rt4: ['#f0f0ea', '#a0a4ae'], delto: ['#d8d4c8', '#7484ac'], l073: ['#3a8a4a', '#1c5428'], escorta: ['#5a90c8', '#2c5488'], imprexa: ['#2c4cb0', '#f0c030'] }, // Gegner je Auto: hell, dunkel
      mechaniker: { anzug: '#c83424', dunkel: '#8a2018', streifen: '#f0f2c8', kappe: '#24406e', schirm: '#182c50', schuh: '#1d1e22', handschuh: '#3a3d44', gurt: '#2a2c32', kragen: '#24406e',
        koepfe: [{ haut: '#e8ba94', hautDunkel: '#c8966f', haar: '#4a3020' }, { haut: '#e8ba94', hautDunkel: '#c8966f', haar: '#8a8a90', schnauz: '#8a8a90' }, { haut: '#f0c8a4', hautDunkel: '#d09c78', haar: '#c89040', zopf: true }, { haut: '#a06a44', hautDunkel: '#7c4e30', haar: '#1c1614' }, { haut: '#e0a87c', hautDunkel: '#bc8458', haar: '#6a2c14', bart: '#8a3c1c' }, { haut: '#e8ba94', hautDunkel: '#c8966f', haar: '#1c1614' }] },
      zuschauer: { jacken: ['#c83a2e', '#2f6ea8', '#d8b030', '#4a8a4a', '#8a4a9a', '#d8dade', '#c8642c', '#2a9a94', '#e0709c', '#34405c'], hosen: ['#3c5a8c', '#2c3440', '#5a4a38', '#6a6e74', '#24406e'], haut: ['#e8ba94', '#f0cba8', '#c89468', '#8a5a3a', '#e0a87c'], haare: ['#3a2618', '#6a4424', '#1c1a1c', '#d8b060', '#8a8a90', '#a04c24'] },
    },
    farben: { fuehrt: '#5fe35a', hinten: '#ff5a46', dreher: '#ff9a2e', strafe: '#ff5a46', gesperrt: '#5c6670' },
    // Siegerehrung auf der Zielrampe (M13e, js/zielrampe.js), alle Zeiten in Sekunden
    ehrung: {
      start: 0.6, takt: 2.7,   // so lange nach dem Öffnen kommt das erste Auto, so viel später je das nächste
      fahrt: 2.5,              // so lange fährt ein Auto auf die Bühne
      aufsDach: 1.35,          // so lange braucht der Fahrer bis aufs Dach
      pokalZeit: 4.5, sprudelZeit: 5, // Pokal hochhalten und Sprudeldusche wechseln sich ab
      konfettiMenge: 160, konfettiSieg: 420, // so viele Schnipsel, wenn du dabei bist / wenn du gewinnst
      sprudel: 150, feuerwerk: 6, // Tropfen der Sprudeldusche, Raketen (nur bei deinem Sieg)
      konfetti: ['#ff5a46', '#ffd23c', '#5fe35a', '#6fb4ff', '#ff8ad0', '#f4f4ee'],
      front: ['#1c4a90', '#c8281e'], // Bühne und Zielbogen
      // Kamerafahrt: [Zeit, x, y, z, Blick auf x, y, z, Sichtfeld]; Zeit 0 bis 3 = ein Schritt je Auto, ab 10 = Sekunden nach dem Pokal (plus 10)
      kamera: [
        [0, -5.5, 3.0, 13.5, 0.6, 2.5, -4, 39], [1, 2.4, 2.9, 12.4, 2.2, 2.45, -1, 38], [2, -2.6, 2.9, 12.2, -2.0, 2.45, -1, 38], [3, 0.6, 3.0, 11.8, 0, 2.5, 0, 38],
        [10.4, 1.9, 3.6, 8.8, 0.1, 3.2, 0.6, 38], [12.4, 0.8, 3.6, 9.2, 0, 3.25, 0.6, 38], [16, 0, 4.6, 14.4, 0, 2.55, 0, 38], // (M13f: höher, damit das Publikum die Podestzahlen nicht verdeckt)
      ],
      bildHoch: 10,            // M13f: so viele Pixel rückt das Bild nach oben (Platz für Namen und Leiste unten)
      kameraDaneben: [16, 3.4, 4.8, 15.2, 2.9, 2.35, 0, 39], // letzter Stützpunkt, wenn du neben der Rampe stehst
    },
    // Reparatur im Service-Park (M14): So viele Minuten hat das Team (Spielzeit, nur Anzeige); aufwand = Minuten für ein Teil mit 100 % Schaden, sonst anteilig.
    reparatur: {
      minuten: 45, aufwand: { motor: 25, lenkung: 15, federung: 15, bremsen: 10, reifen: 5, licht: 5 },
    },
    // Service-Park (js/service.js, neu in M13e): Zelt-Garage auf dem ganzen Bildschirm
    service: {
      einfahrt: 3.4,           // Sekunden, bis das Auto im Zelt steht
      arbeit: 12,              // ... und so lange arbeiten die Mechaniker danach (M13f: WEITER geht erst, wenn sie fertig sind)
      sperre: 0.6,             // M13f: ... und so viele Sekunden danach (eine noch gedrückte Taste klickt nicht gleich weiter)
      hub: 0.24,               // so hoch wird das Auto aufgebockt (Meter)
      tropfen: 150, schaum: 60, // so viele Wassertropfen und Schaumflocken
      bildHoch: 15,            // so viele Pixel rückt das Bild nach oben (Platz für die Leiste)
      // Kamerafahrt: [Zeit, x, y, z, Blick auf x, y, z, Sichtfeld]. Zeit 0 bis 1 = Anteil der Einfahrt, danach Sekunden nach der Einfahrt (plus 1)
      kamera: [
        [0, 4.6, 2.9, 14.5, -5.5, 1.5, 0, 40], [0.55, 2.2, 2.3, 12.2, -2.6, 1.35, 0, 39], [1, 0.4, 2.0, 9.2, 0, 1.2, 0, 38],
        [3.2, 2.6, 1.8, 8.0, 0.7, 1.0, 0.2, 37], [5.4, 4.7, 1.7, 6.3, 1.2, 0.85, 0.4, 36], [7.6, 3.9, 2.55, 4.9, 1.35, 0.85, 0.2, 35], [10, 0.2, 1.8, 7.2, 0.1, 0.9, 0, 37], [13, 1.2, 1.95, 8.2, 0.1, 1.12, 0, 38],
      ],
      kameraHeck: [7.6, -3.4, 2.0, 5.3, -1.0, 0.95, 0.1, 38], // ersetzt den Stützpunkt mit derselben Zeit, wenn der Motor hinten sitzt (Lanza 073)
      dach: ['#2458a8', '#f0f0ea'], wand: ['#d8dce2', '#c0c6d0'], matte: ['#3e5f84', '#466a92', '#24384e'], laster: ['#f0f0ea', '#c8281e'],
      nachbarn: [['#c8281e', '#f0f0ea'], ['#3a8a4a', '#f0f0ea']], // Dächer der Nachbarzelte
    },
    // Licht und Hintergrund der 3D-Bühnen (Service-Park, Zielrampe) je Tageszeit. himmel: von oben nach unten; gestirn: Sonne oder Mond
    // (Ort im Himmelsbild, Radius, Farbe, Hof); berg/huegel: hell, Schatten, Schnee, Schnee im Schatten; wald: hell, dunkel, Oberkante, Stamm;
    // licht: von oben, vom Boden, Stärke rundum, Sonnenfarbe, Stärke, Stärke der warmen Lampen im Zelt
    buehne: {
      lampe: '#ffd9a0', lampe2: '#ffc070',
      // M13f: Wetter im Service-Park (nach der letzten Etappe). grau = so stark wird der Himmel grau (0..1), sonne = so viel Sonne bleibt, nass = so viel dunkler ist nasser Boden,
      // hell = Helligkeit von Schnee und Wolken je Tageszeit, tropfen/flocken = Anzahl, wind = so schräg fällt es (Meter je Meter), tempo = Meter je Sekunde
      wetter: {
        himmel: ['#5c6874', '#6c7884', '#808c98', '#949ea8', '#a4acb4'], himmelSchnee: ['#8a94a4', '#9aa4b2', '#aab4c0', '#bac4ce', '#c8d0d8'], grau: 0.85, sonne: 0.35, nass: 0.62,
        schnee: ['#dde5ee', '#c4d1e0', '#edf2f8', '#b4c4d8'], hell: { morgen: [1, 0.95, 0.92], tag: [1, 1, 1], abend: [0.74, 0.74, 0.9], nacht: [0.22, 0.27, 0.4] },
        tropfen: 1100, traufe: 34, /* davon tropfen so viele von der Zeltkante */ flocken: 900, pfuetzen: 26, pfuetze: '#a8b8c8', regenFarbe: ['#c4d4e4', '#9cb0c4', '#dce8f2'], regenTempo: 11, schneeTempo: 2.6, regenWind: 0.12, schneeWind: 0.9,
      },
      zeiten: {
        morgen: { himmel: ['#5a90c8', '#8ab4d8', '#b8d0dc', '#f0dcc0', '#f8e4c4'], wolke: ['#fff4e4', '#e0d0cc'], gestirn: [330, 92, 7, '#fff4d0', '#ffe0a0'], berg: ['#8494ac', '#6c7c98', '#f4eee8', '#c8ccd8'], huegel: ['#5c7a78', '#4c6868'], wald: ['#386444', '#2c5038', '#4a7a50', '#4a3624'], boden: ['#8c8a76', '#7e7c68', '#9a987f', '#73805a'], licht: { oben: '#dce8f4', unten: '#8a7c66', rund: 1.9, sonne: '#ffe4bc', stark: 2.0, lampen: 0.5, von: [-7, 6, 7] } },
        tag: { himmel: ['#2f78c8', '#4a94dc', '#74b0e8', '#a4d0f0', '#d0e8f4'], wolke: ['#ffffff', '#d4e4f0'], gestirn: [120, 24, 7, '#fffce8', '#fff0c0'], berg: ['#7e8ea4', '#66768e', '#fafcff', '#ccd8e8'], huegel: ['#4e7a58', '#406a4c'], wald: ['#2f6a38', '#24562e', '#44844a', '#4a3624'], boden: ['#908a74', '#827c66', '#a09a82', '#6f8450'], licht: { oben: '#eaf2ff', unten: '#8a8068', rund: 2.0, sonne: '#fff6e0', stark: 2.4, lampen: 0.3 } },
        abend: { himmel: ['#34386c', '#66508a', '#b06a88', '#ec9470', '#fcc880'], wolke: ['#f8a890', '#a86a88'], gestirn: [196, 100, 9, '#fff0b0', '#ffb060'], berg: ['#6a5a80', '#54486e', '#f8c0b0', '#a88098'], huegel: ['#4c4a58', '#403e4c'], wald: ['#38482c', '#2a3826', '#5a5c34', '#3a281c'], boden: ['#7a6a58', '#6c5c4c', '#8c7a62', '#665c40'], licht: { oben: '#e8b8b0', unten: '#6a5450', rund: 1.35, sonne: '#ffb070', stark: 1.7, lampen: 1.1, von: [-9, 5, 5] } },
        nacht: { himmel: ['#050914', '#0a1226', '#101c38', '#1a2a4a', '#243654'], sterne: true, gestirn: [150, 30, 6, '#f0f2e0', '#8098c0'], berg: ['#1c2842', '#141e34', '#5a6c90', '#34425e'], huegel: ['#101a2a', '#0c1422'], wald: ['#10201c', '#0b1614', '#1a2e28', '#120e0a'], boden: ['#34363a', '#2c2e32', '#3c3e42', '#2a322a'], licht: { oben: '#5a78b0', unten: '#28241f', rund: 1.15, sonne: '#8aa8e0', stark: 0.6, lampen: 1.9 } },
      },
    },
    karteHoehe: 74,            // Karte im Vorschau-Bild vor der Etappe (Pixel)
  },

  // --- Profil des Fahrers (M13e, js/profil.js): drehende Vorschau des Looks ---
  profil: { hintergrund: '#24303c', sichtfeld: 26, abstand: 4.9, drehDauer: 7 }, // Farbe, Sichtfeld (Grad), Abstand (Meter), Sekunden je Umdrehung

  // --- Menüs, Pause, Einstellungen (Meilenstein 5a) ---------------------------------
  // Masse in Pixeln des 320x180-Bildes (Menüs bleiben immer in diesem Raster).
  menue: {
    an: true,                  // false = Spiel startet direkt ohne Titel und Menü (wie ?menue=aus in der Adresse)
    speicherName: 'alpineRally.einstellungen', // unter diesem Namen merkt sich der Browser die Einstellungen
    bestzeitenName: 'alpineRally.bestzeiten',  // Bestzeiten bis 0.8g (eine Liste je Etappe; seit M8h nur gelesen, für die Übernahme)
    bestzeitenNameV2: 'alpineRally.bestzeiten2', // Bestzeiten seit M8h: Top 10 je Etappe und Auto (mit Fahrspur)
    letzterLaufName: 'alpineRally.letzterLauf', // der letzte fertige Lauf je Etappe (M6, für den Live-Vergleich)
    // M13f: Seite EINZELETAPPE: links Strecken, Zeit, Wetter, Auto, Lack, LOS!, rechts die Karte und darunter das drehende Auto (Pixel)
    etappenSeite: { breite: 316, spalte: 213, kartenHoehe: 62, autoHoehe: 58, zeile: 10, strecke: 10, info: 9 }, // (M16a: vier Strecken: je eine Zeile, darunter eine Zeile info zur markierten; Sprungrekord unter der Karte)
    rallySeite: { breite: 312, spalte: 190, autoHoehe: 78 }, // M13f: Rally-Menü: links die Zeilen, rechts das drehende Auto
    kachelSeite: { breite: 316, hoehe: 122 }, // M13f: FAHREN: zwei grosse Kacheln (Breite der Tafel, Höhe der Kacheln)
    etappenKarte: { grund: '#141a20', rand: 6, strasse: '#e8d8a8', schatten: '#05080a', start: '#4cd060', ziel: '#f2f0e8' },
    // Standardwerte der Einstellungen (gelten beim ersten Start und mit "STANDARD")
    standard: {
      geist: 'best',           // M15: Geist in der Einzeletappe: 'aus', 'best' (Bestzeit), 'letzter' (letzter Lauf) oder der Speicher-Name eines Freund-Geists
      vollbild: false,         // Vollbild an/aus (wird beim ersten Tastendruck auf dem Titel wieder eingeschaltet)
      aufloesung: 0,           // Pixelgrösse fest: Nummer in "aufloesungen" (0 = 320x180, Original-Look); gilt nur ohne AUTO
      aufloesungAuto: true,    // M10c.1: Pixelgrösse AUTO (Standard): 640x360, bei Ruckeln eine Stufe tiefer (autoAufloesung)
      autoStufe: 2,            // M10c.1: von AUTO zuletzt gewählte Stufe (2 = 640x360), gemerkt
      einheit: 'kmh',          // 'kmh' oder 'mph'
      fps: false,              // FPS-/Debug-Anzeige (wie Taste F3)
      schatten: true,          // M10b.2: Kunst-Schatten (nur auf Strecken mit Schatten, z. B. Finnland)
      wetter: 'trocken',       // M13c: 'trocken', 'regen' (Skigebiet: Schneesturm) oder 'zufall' (Etappenwahl)
      zeit: null,              // M13a: null = heutiger Look der Strecke, sonst 'morgen', 'tag', 'abend' oder 'zufall' (Etappenwahl)
      sprungkamera: 'normal',  // M10c: filmische Kamera bei Sprüngen; M10c.2: 'aus' / 'ruhig' / 'normal' (sprung.SPRUNGKAMERA_STUFEN)
      lenkStufe: 2,            // Lenkempfindlichkeit: Nummer in "lenkStufen" (2 = Mitte = wie bisher)
      totzoneStufe: 2,         // Gamepad-Totzone: Nummer in "totzonen" (2 = Mitte = wie bisher)
      lautstaerke: 70,         // Lautstärke in Prozent (seit M7a für den ganzen Ton; wirkt quadratisch, siehe audio.lautKurve)
      musik: 60,               // Regler MUSIK in Prozent (M7b): Menü-, Pause- und Ziel-Musik; wirkt zusätzlich, quadratisch
      signale: 100,            // Regler SIGNALTÖNE in Prozent (M7a.1): Menü, Countdown, Checkpoint, Ziel; wirkt zusätzlich, quadratisch
      sprache: 'de',           // 'de' (Deutsch) oder 'en' (Englisch)
      // Tastenbelegung: je Aktion Taste 1 und Taste 2 (null = keine). Namen = Tasten-Codes des Browsers
      tasten: {
        gas: ['ArrowUp', 'KeyW'],
        bremse: ['ArrowDown', 'KeyS'],
        links: ['ArrowLeft', 'KeyA'],
        rechts: ['ArrowRight', 'KeyD'],
        handbremse: ['Space', null],
        zurueck: ['KeyR', null],    // zurück auf die Strasse (R)
        notes: ['KeyN', null],      // Pace-Notes an/aus (N)
        hud: ['KeyH', null],        // ganzes HUD aus/an (H, M6; wird nicht gespeichert, jeder Start mit HUD)
        kamera: ['KeyC', null],     // M11d: Kamera wechseln im Rennen (HECK → VOGEL → HAUBE → HECK)
        licht: ['KeyL', null],      // M13b: Licht (ABBLENDLICHT → FERNLICHT → AUS)
      },
      // Anzeige (M6)
      schadenAnzeige: true,    // M14: kleines Auto mit den Schäden unten links (nur zu sehen, wenn etwas kaputt ist)
      minimap: true,           // Minimap oben rechts an/aus
      vergleich: true,         // Live-Vergleich unter der Zeit an/aus
      vergleichMit: 'best',    // 'best' = Platz 1 der Bestzeiten, 'letzter' = der letzte fertige Lauf
      schaeden: false,         // M14: Schäden am Auto in der EINZELETAPPE an/aus (in der Rally immer an)
      modus: 'einzel',         // M13f: zuletzt benutzte Kachel unter FAHREN: 'einzel' oder 'rally'
      // Garage (M8c)
      tacho: 'auto',           // M8g: Tacho 'auto' (jedes Auto sein eigener) oder 'klassisch' (der Tacho bis 0.8f für alle)
      auto: 'rt4',             // gewähltes Auto (Id aus js/autos.js; unbekannt = Audan Quarto)
      lacke: {},               // gewählte Lackierung je Auto, z. B. { rt4: 'gletscher' } (fehlt = die erste des Autos)
      touch: 'auto',           // M9a: Touch-Knöpfe 'auto' (nur auf Touch-Geräten), 'an' (immer, auch am Computer mit der Maus), 'aus'
      touchAutoGas: false,     // M9a.1: AUTO-GAS (nur Touch, nur im laufenden Rennen): Gas von allein, solange B nicht gedrückt ist
      haptik: 'voll',          // M9a.1: HAPTIK (nur Touch) 'aus', 'knoepfe' (Tick bei Knopfdruck) oder 'voll' (dazu Spielereignisse)
      knopfGroesse: 'normal',  // M9a.2: KNOPFGRÖSSE (nur Touch) 'klein', 'normal', 'gross' (Faktoren: touch.knopfGroessen)
      touchLayout: 'normal',   // M9a.2: LAYOUT (nur Touch) 'normal' oder 'gespiegelt' (D-Pad rechts, A/B links: Linkshänder)
      hudAn: true,             // M16a: ganzes HUD an/aus (Taste H und Einstellung HUD)
      hudGroesse: 'mittel',    // M9a.2: HUD-GRÖSSE (alle Geräte) 'klein', 'mittel' (wie bisher), 'gross' (Faktoren: hud.groesse)
      kamera: 'heck',          // M11d: STANDARD-KAMERA 'heck' (wie bisher), 'vogel' (Vogelperspektive) oder 'haube' (Motorhaube)
      batterie: 'auto',        // M13b: LAMPENBATTERIE (Garage, für alle Autos) 'auto' = nur nachts montiert, 'an', 'aus'
      lichtKnopf: 2,           // M13b: Gamepad-Knopf für LICHT (2 = X / QUADRAT; Auswahl: gamepad.kameraKnoepfe)
      kameraKnopf: 8,          // M11d: Gamepad-Knopf für KAMERA WECHSELN (8 = BACK / SHARE; Auswahl: gamepad.kameraKnoepfe)
    },
    aufloesungen: [[320, 180], [480, 270], [640, 360]], // 3D-Bild; HUD und Menü bleiben 320x180
    // M10c.1: AUTO schaltet eine Stufe herunter, wenn im Rennen der Median der Bildrate in "fenster" Sekunden unter "grenze"
    // liegt, und das in "fensterNacheinander" Fenstern nacheinander. Nie automatisch hoch (in derselben Sitzung).
    autoAufloesung: {
      fenster: 4,              // Messfenster (s)
      grenze: 50,              // Bilder pro Sekunde (Anzeige mit 60 Hz)
      grenze120: 85,           // ... bei einer Anzeige mit 120 Hz (erkannt, wenn die Bildrate einmal über hz120Ab lag)
      hz120Ab: 100,
      fensterNacheinander: 2,  // so viele schlechte Fenster nacheinander
      ruheNachStart: 3,        // die ersten so vielen Sekunden Rennen nach dem Laden oder einem Wechsel zählen nicht
      meldungDauer: 2,         // Meldung „AUFLÖSUNG AUTOMATISCH GESENKT“ so lange (s)
    },
    lenkStufen: [0.6, 0.8, 1, 1.25, 1.5], // Lenkempfindlichkeit: Faktor fürs Einlenken (Tastatur) und den Stick
    totzonen: [0.04, 0.08, 0.12, 0.18, 0.25], // Gamepad-Totzone je Stufe (Mitte = steuerung.totzone von früher)
    lautSchritt: 5,            // Regler LAUTSTÄRKE, SIGNALTÖNE und MUSIK in Schritten von ... Prozent
    reserviert: ['Escape', 'Enter', 'NumpadEnter', 'F3'], // diese Tasten kann man nicht belegen
    // Gamepad (fest, Standard-Belegung): Knopf-Nummern
    gamepad: {
      gas: 7,                  // RT / R2 (analog)
      bremse: 6,               // LT / L2 (analog)
      handbremse: 0,           // A / Kreuz
      zurueck: 3,              // Y / Dreieck: zurück auf die Strasse (Start ist seit M5a die Pause)
      pause: 9,                // Start / Options
      bestaetigen: 0,          // Menü: A / Kreuz
      abbrechen: 1,            // Menü: B / Kreis
      hoch: 12, runter: 13, links: 14, rechts: 15, // Menü: Steuerkreuz
      // M11d: KAMERA WECHSELN, M13b: LICHT – belegbar (EINSTELLUNGEN → TASTEN BELEGEN), nur mit Knöpfen, die sonst nichts tun:
      // 8 = BACK / SHARE (Standard), 2 = X / QUADRAT, 4 = LB / L1, 5 = RB / R1, 10 = L3, 11 = R3
      kameraKnoepfe: [8, 2, 4, 5, 10, 11],
    },
    stickSchwelle: 0.5,        // Menü: so weit muss der Stick ausschlagen
    wiederholenNach: 0.4,      // Menü: gehaltene Richtung wiederholt nach ... Sekunden ...
    wiederholenAlle: 0.12,     // ... und dann alle ... Sekunden

    // Aussehen (wie die Zeit-Tafel des HUDs)
    farbeTafel: 'rgba(18, 24, 32, 0.86)', // dunkelblaue Tafel (etwas dichter als im HUD, für die Lesbarkeit)
    farbeRand: '#e6e2d3',      // heller Rand
    farbeText: '#f4f4ee',      // normaler Text
    farbeTitel: '#ffd23c',     // Titelzeile (gelb)
    farbeAuswahl: '#ff9a2e',   // gewählter Eintrag (orange) mit Pfeil davor
    farbeAuswahlGrund: 'rgba(255, 154, 46, 0.16)', // ... und leicht orange hinterlegt
    farbeGruppe: '#8fb4d8',    // Gruppen-Überschrift (hellblau)
    farbeWert: '#ffd23c',      // Werte (AN/AUS, 320X180 ...)
    farbeHinweis: '#aab4be',   // kleine Hinweise unten
    farbeWarnung: '#ff6a4a',   // Warnung (Taste reserviert, schon belegt)
    farbeRegler: '#56606a',    // Regler: leerer Teil
    ecke: 2,                   // abgeschrägte Ecken der Tafeln (Pixel)
    zeile: 11,                 // Höhe einer Zeile (auch Trefferfläche für Maus/Touch)
    knopfZeile: 17,            // M13f: Höhe eines grossen Knopfs (LOS!, RALLY STARTEN) ...
    farbeFortschritt: '#2f7a4a', // ... Fortschrittsbalken in einem gesperrten Knopf (WEITER im Service-Park)
    farbeKnopf: '#4a5664',     // ... und seine Farbe, wenn er nicht gewählt ist
    innen: 6,                  // Rand innen links/rechts
    abdunkeln: 0.32,           // Szene hinter Titel/Hauptmenü so stark abdunkeln (0..1)
    abdunkelnPause: 0.45,      // ... hinter der Pause (eingefrorenes Bild)
    blende: 0.2,               // Titel und 3D-Bühnen: aus- und einblenden zusammen (Sekunden)
    gleiten: 0.18,             // M13f: Übergang zwischen Menüseiten: so lange gleiten sie (Sekunden), vorwärts von rechts, zurück von links
    // M13f: Zielflaggen-Wischer beim Losfahren (LOS! und START der Rally-Etappe): zudecken, kurz ganz zu, aufdecken (Sekunden, zusammen höchstens 0.6)
    flagge: { zu: 0.24, halten: 0.05, auf: 0.29, feld: 20, welle: 7 }, // feld = Grösse der Karos, welle = Ausschlag der Kante (Pixel)
    blinken: 0.55,             // "TASTE DRÜCKEN" blinkt so schnell (Sekunden an / aus)
    meldungDauer: 2.2,         // Warnung in der Tastenbelegung bleibt so lange stehen (Sekunden)
    rollenSchritt: 10,         // Textseiten (Credits): so viele Pixel rollt die Seite pro Tastendruck (M5a.1)

    // Credits (M5a.1): Namen unter "Gebaut mit Claude", ein Name pro Zeile, werden nicht übersetzt.
    // Hier weitere Namen eintragen, Grossbuchstaben, ohne Sonderzeichen. Leere Liste [] = Gruppe erscheint nicht.
    credits: {
      mitwirkende: ['LOUIS'],      // Überschrift MITWIRKENDE / CONTRIBUTORS
      unterstuetzer: ['SHAI-RON, BENJAMIN'], // Überschrift UNTERSTÜTZER / SUPPORTERS
    },

    // Demo-Fahrt hinter Titel und Hauptmenü: der Testfahrer fährt die Etappe, die Kamera wechselt
    demo: {
      profil: 'mittel',        // Fahrstil des Testfahrers: Querbeschleunigung (m/s²) und Bremsen (m/s²)
      quer: 6, bremsen: 6.5,
      endeNachZiel: 30,        // so viele Meter nach dem Ziel beginnt die Fahrt von vorn
      schwarzblende: 0.6,      // Abblenden beim Neubeginn (Sekunden)
      wechsel: 1.6,            // so lange dauert der weiche Wechsel zwischen zwei Kameras (Sekunden)
      drehGlaetten: 1.5,       // so weich folgen die Kameras der Drehung des Autos
      // Kameras: Lage relativ zum Auto (rechts, hoch, vor = Meter; negativ = links/hinten),
      // Blickziel relativ zum Auto, Dauer in Sekunden
      kameras: [
        { name: 'verfolger seitlich', pos: [3.6, 2.4, -7.5], blick: [0, 1.0, 3], dauer: 9 },
        { name: 'front tief', pos: [1.4, 0.55, 8], blick: [0, 0.8, 0], dauer: 7 },
        { name: 'vorn oben', pos: [-3, 8, 12], blick: [0, 0.5, -1], dauer: 7 },
        { name: 'berge, Auto klein', pos: [18, 10, -26], blick: [-6, 7, 30], dauer: 9 },
      ],
    },
  },

  // --- Touch-Steuerung fürs Handy (Meilenstein 9a, js/touch.js und js/touchbild.js) ------------
  // Masse in CSS-Pixeln (wie im Browser gemessen, nicht Pixel des Spielbilds). Alles Richtwerte zum Nachstellen.
  touch: {
    rand: 24,                  // so weit bleiben alle Knöpfe mindestens vom linken/rechten Fensterrand weg (Safari: Zurück-Wischen)
    randOben: 8,               // Abstand der Knöpfe oben/unten zum Rand (dazu kommt der Safe-Area-Rand des Handys)
    minTreffer: 44,            // jede Trefferfläche ist mindestens so gross (44 x 44, Empfehlung von Apple)
    dpad: 146,                 // D-Pad: Durchmesser
    ab: 72,                    // A und B: Durchmesser
    abVersatz: [76, 40],       // B liegt so weit links und tiefer als A (diagonal versetzt)
    schulter: [80, 40],        // L (oben links, zurück auf die Strasse): Breite, Höhe
    schulterR: [80, 44],       // R (Handbremse, M9a.2 wieder oben in der rechten Ecke wie in M9a): Breite, Höhe
    klein: 26,                 // START, SELECT, KAM: Höhe der flachen Pille mit Beschriftung innen (M9a.1: 26 statt runde 36)
    kleinTreffer: 36,          // ... ihre Trefferfläche im Querformat mindestens so gross (nur diese dürfen unter minTreffer)
    luecke: 12,                // Abstand zwischen den Reihen (Schulterknöpfe, D-Pad, kleine Knöpfe)
    // M9a.2: Einstellung KNOPFGRÖSSE: alle Knöpfe zusammen mal diesen Faktor (D-Pad, A/B, L/R, kleine Knöpfe, D-Pad-Zone;
    // im Querformat wachsen auch die Seitenzonen mit). Passt es im Fenster nicht, wird der Faktor dort kleiner.
    // Trefferflächen bleiben mindestens minTreffer (kleine Knöpfe quer kleinTreffer), auch bei KLEIN.
    knopfGroessen: { klein: 0.85, normal: 1, gross: 1.2 },
    hoch: {
      steuerAnteil: 0.46,      // Hochformat: Steuerfläche unten ist mindestens so hoch (Anteil der Fensterhöhe) ...
      kleinLuecke: 20,         // ... so viel Lücke rechnet das Layout für die Reihe der kleinen Knöpfe (bestimmt die Grösse aller Knöpfe) ...
      zweiLuecke: 36,          // ... M16a: Lücke zwischen SELECT und START ...
      kleinTreffer: 44,        // ... und ihre Trefferfläche ist hier (genug Platz) so gross wie bei allen Knöpfen
    },
    quer: {
      seitenZone: 130,         // Querformat: Zone links und rechts vom Bild mindestens so breit
      zoneMaxAnteil: 0.22,     // ... und höchstens dieser Anteil der Fensterbreite (sonst werden die Knöpfe kleiner)
      faktor: 0.9,             // Knöpfe im Querformat so viel kleiner als im Hochformat (mehr Platz fürs Bild)
      kleinAb: 330,            // Fenster niedriger als das: Knöpfe verhältnismässig kleiner
      bildLuecke: 8,           // Abstand der Knöpfe zum Bild
      // M9a.1: D-Pad im Querformat eigene Grösse (nicht mal faktor): so gross wie möglich, aber höchstens ...
      dpad: 176,               // ... so viele Pixel Durchmesser ...
      dpadHoehe: 0.44,         // ... dieser Anteil der Fensterhöhe (bei 874x330 also kleiner) ...
      dpadZoneMax: 0.27,       // ... und die Zone links (Rand + D-Pad + Lücke) höchstens dieser Anteil der Breite
      bildMittig: false,       // false = Bild mittig zwischen den Zonen (links wegen des D-Pads breiter), true = genau in der Mitte
    },
    dpadTotzone: 0.2,          // D-Pad: in der Mitte (Anteil des Radius) zählt keine Richtung
    dpadDiagonal: 40,          // D-Pad im Menü (und bis M9a beim Fahren): so viel Grad breit ist eine Schräge (↖ ↗ ↘ ↙)
    // M9a.1: Trefferzonen des D-Pads beim Fahren (Countdown, Rennen; im Menü bleibt es klassisch mit vier gleichen Richtungen).
    // Unsichtbar: die Zone reicht über das sichtbare Kreuz hinaus, damit der Daumen beim Lenken nicht danebenliegt.
    fahrZone: {
      seiteWinkel: 50,         // ← / →: so viele Grad über und unter der Waagerechten (breit) ...
      hochWinkel: 15,          // ↑ / ↓: so viele Grad links und rechts der Senkrechten (schmal); dazwischen die Schrägen
      hochReichweite: 1.15,    // ↑ / ↓ und Schrägen nur bis zu diesem Vielfachen des Radius; weiter weg zählt nur ← / →
      hoehe: 0.35,             // die Zone reicht so viel der D-Pad-Grösse über und unter das Kreuz ...
      bildAbstand: 4,          // ... und waagrecht vom Rand (24) bis so nah ans Bild (Querformat) bzw. im Hochformat bis
                               //     zur Mitte zwischen D-Pad und B
    },
    dpadMinDurchmesser: 96,    // kleiner wird das D-Pad nie
    wiederholenNach: 0.4,      // Menü: gehaltene D-Pad-Richtung wiederholt nach ... Sekunden ...
    wiederholenAlle: 0.12,     // ... und dann alle ... Sekunden (wie das Gamepad)
    mausSperre: 1000,          // nach einer Berührung so viele Millisekunden keine (vom Browser nachgemachten) Mausklicks
    // Aussehen (Pixel-Look wie das HUD): halbtransparent dunkelblau, heller Rand, orange wenn gedrückt
    farbeGrund: 'rgba(18, 24, 32, 0.70)',
    farbeRand: 'rgba(230, 226, 211, 0.85)',
    farbeZeichen: '#e6e2d3',   // Buchstaben, Pfeile
    farbeGedrueckt: '#ff9a2e', // gedrückt: orange
    farbeZeichenGedrueckt: '#101418',
    farbeSchrift: '#aab4be',   // Beschriftung von START/SELECT/KAM
    farbeAutoGas: '#7bd88f',   // M9a.1: "AUTO" klein im Knopf A, wenn AUTO-GAS an ist (grün)
    farbeFlaeche: '#0d1219',   // Hochformat: dunkle Steuerfläche unter dem Bild
    farbeFlaecheRand: 'rgba(230, 226, 211, 0.18)', // ... mit feiner heller Linie oben
    deckkraft: 0.9,            // alle Knöpfe zusammen (1 = deckend)
  },

  // --- Haptik (Meilenstein 9a.1, js/haptik.js): Vibration nur mit navigator.vibrate (Android, M9a.2: nicht iPhone), nur Touch ----
  // Zahlen = Millisekunden vibrieren, Listen = an, aus, an, ...
  haptik: {
    knopf: 10,                 // Knopfdruck (auch im Menü)
    gang: 12,                  // Gangwechsel
    checkpoint: [15, 30, 15],  // Checkpoint: zwei kurze
    ziel: [20, 40, 20, 40, 40],// Ziellinie: drei kurze
    aufprallLeicht: 20,        // Aufprall: leicht (Wucht audio.aufprall.ab) ...
    aufprallHart: 60,          // ... bis hart (Wucht audio.aufprall.voll), dazwischen nach der Stärke wie im Ton
    landungLeicht: 15,         // M10c: Landung nach einem Sprung: sauber ...
    landungHart: 70,           // ... bis sehr hart (ms), nach der Landehärte
    knopfAbstand: 40,          // Knopf-Ticks höchstens alle ... ms
    spielAbstand: 120,         // Spielereignisse höchstens alle ... ms (kein Dauerbrummen an der Leitplanke)
  },

  // --- Garage (Meilenstein 8c): Menüseite AUTO mit drehendem 3D-Modell (js/garage.js) ----------
  // Masse in Pixeln des 320x180-Bildes (das 3D-Bild der Vorschau hat dieselbe Pixelgrösse wie das Spiel)
  garage: {
    tafelBreite: 312,          // Breite der Tafel
    tafelHoehe: 172,           // Höhe der Tafel (mindestens; höchstens 172 = Bildhöhe minus Rand; M8e: Platz für die Hinweiszeile kommt von vorschauHoehe)
    spalte: 120,               // links: Liste der Autos und LACK (so breit), rechts: Vorschau und Werte
    vorschauHoehe: 76,         // Höhe der Vorschau (Breite: der Rest der Tafel rechts; M8e: 80 -> 76 für die Hinweiszeile)
    // M8g: Tacho-Vorschau: der Drehzahlmesser des markierten Autos (mit Gang, Schaltlicht und Ladedruck), so wie man ihn im
    // Rennen sieht (Einstellung TACHO); folgt dem Aufheulen
    tacho: {
      an: true,                // false = keine Tacho-Vorschau (Garage wie bis 0.8f)
      lage: 'rechts',          // 'rechts' = rechts neben dem 3D-Auto (das wird schmaler) oder 'ecke' = unten rechts über dem 3D-Auto
      breite: 52,              // so viele Pixel bekommt der Tacho rechts (nur bei 'rechts')
      lichtAb: 0.9,            // Schaltlicht beim Aufheulen: ganz an ab diesem Anteil der Aufheul-Spitze (blitzt kurz mit)
    },
    hintergrund: '#121a24',    // ruhige dunkle Tafel hinter dem Auto
    drehDauer: 8,              // Sekunden für eine Umdrehung der Drehscheibe
    startWinkel: 215,          // so steht das Auto beim ersten Öffnen (Grad; 180 = Front zur Kamera)
    sichtfeld: 26,             // Kamera: Sichtfeld (Grad) ...
    abstand: 8.6,              // ... Abstand zum Auto (Meter, für 4.48 m Länge; längere Autos etwas weiter) ...
    neigung: 16,               // ... so steil von oben (Grad) ...
    blickHoehe: 0.55,          // ... und so hoch schaut sie aufs Auto (Meter)
    platteRadius: 2.75,        // Drehscheibe: Radius (Meter) ...
    platteHoehe: 0.06,         // ... Dicke ...
    platte: '#2a313a',         // ... Farbe der Platte ...
    platteRand: '#56606a',     // ... und des Rands
    // Motor kurz aufheulen beim Bestätigen eines Autos (M8e): Leerlauf -> hochdrehen -> halten -> fallen lassen, mit dem
    // Klang dieses Autos (Turbo/Lader, Pop beim Gaswegnehmen wie im Spiel). Lautstärke wie der Motor im Spiel.
    // Statt des Bestätigungstons; ist der Ton aus oder noch gesperrt, bleibt der Bestätigungston.
    aufheulen: {
      an: true,                // false = kein Aufheulen (nur der Bestätigungston wie bis M8d)
      dauer: 1.4,              // so lange dauert es ganz (Sekunden)
      spitze: 0.6,             // so hoch dreht der Motor (Anteil vom Leerlauf bis zur Höchstdrehzahl, 0.6 = ca. 4700/min)
      rauf: 0.35,              // in so vielen Sekunden ist er oben ...
      halten: 0.25,            // ... hält so lange und fällt dann zurück in den Leerlauf
    },
  },

  // --- Rennablauf: Countdown, Zielbildschirm, Statistik (Meilenstein 5b) -------------
  // Masse in Pixeln des 320x180-Bildes.
  rennablauf: {
    // Countdown 3 - 2 - 1 - GO (vor jedem Start aus dem Menü, der Pause und dem Zielbildschirm)
    schnauzeVorLinie: 0.1,     // so viele Meter steht die Schnauze des Autos vor der Startlinie (Auto steht in der Mitte
                               // dann bei Startlinie - halbe Autolänge - dieser Wert). Testweg ohne Countdown: strasse.spawnBeiMeter
    zahlDauer: 1,              // jede Zahl (3, 2, 1) steht so viele Sekunden (Countdown dauert 3 x so lang)
    goDauer: 0.8,              // "GO!" steht so lange (Sekunden); das Auto ist dann schon frei, die Zeit läuft
    popDauer: 0.08,            // so lange ist jede Zahl am Anfang eine Stufe grösser ("Pop", Sekunden)
    ausblenden: 0.25,          // in den letzten ... Sekunden blendet jede Zahl aus
    groesse: 6,                // Pixelgrösse der Zahlen (6 = jeder Schriftpunkt 6x6 Pixel, Zahl 30x42 Pixel)
    hoehe: 48,                 // Zahl so viele Pixel von oben (zwischen Start-Banner und Autodach)
    farbeZahl: '#ffd23c',      // Farbe von 3, 2, 1 (gelb wie die Zeit)
    farbeGo: '#5fe35a',        // Farbe von GO! (grün)
    farbeSchatten: '#101418',  // Schatten unter den Zahlen

    // Ziel und Zielbildschirm
    zielSchirmNach: 3,         // so viele Sekunden nach der Ziellinie erscheint der Zielbildschirm (vorher: grosses "ZIEL!")
    abdunkeln: 0.45,           // Szene hinter dem Zielbildschirm so stark abdunkeln (0..1, wie die Pause)
    farbeSchneller: '#5fe35a', // schneller als die Bestzeit (grün, z. B. "-0.80")
    farbeLangsamer: '#ff5a46', // langsamer (rot, z. B. "+1.23")
    farbeGleich: '#f4f4ee',    // genau gleich schnell ("0.00")
    farbeNeu: '#ff9a2e',       // Bestzeiten-Seite: der gerade eingetragene Lauf (orange wie die Auswahl)

    // Statistik (nur im Rennen, zwischen GO und Ziel; die Demo-Fahrt zählt nichts)
    aufprallSchwelle: 3,       // Aufprall zählt ab diesem Tempo Richtung Hindernis (m/s; 3 m/s = 11 km/h)
    aufprallSperre: 0.6,       // nach einem gezählten Aufprall zählt so lange (Sekunden) kein weiterer (Entlangschleifen)

    // Fahrspur (M6): alle ... Streckenmeter wird die Rennzeit notiert (für den Live-Vergleich, mit der Bestzeit gespeichert)
    spurAbstand: 10,
  },

  // --- Ton (Meilenstein 7a, js/audio.js) ---------------------------------------------
  // Alles im Code erzeugt (Web Audio: Oszillatoren, Rauschen, Filter, Verstärker), keine Dateien, keine Samples.
  // Pegel = Verstärkung (0..1, 1 = voll), Tonhöhen in Hz, Zeiten in Sekunden, Tempo in m/s (1 m/s = 3.6 km/h).
  // Probehören ohne zu fahren: ton-labor.html (benutzt genau diesen Code und diese Werte).
  audio: {
    an: true,                  // false = gar kein Ton (wie ?ton=aus in der Adresse)
    lautKurve: 2,              // Regler LAUTSTÄRKE wirkt so: (Prozent / 100) hoch diesem Wert (2 = quadratisch, fühlt sich gleichmässig an)
    maxStimmen: 16,            // höchstens so viele einmalige Klänge gleichzeitig (Aufprall, Signale); ältere werden ausgeblendet
    glaetten: 0.03,            // Lautstärken und Tonhöhen folgen dem Spiel so weich (Zeitkonstante; nie ein Sprung, kein Knacken)
    seed: 707,                 // feste Zufallsfolge (Knallen, Aufprall-Varianten): gleiches Fahren = gleiche Töne
    pufferSchritt: 8,          // Klänge berechnen nach dem Entsperren: höchstens so viele ms am Stück, dann ist das Spiel wieder dran
    // Schienen (Busse) unter dem Lautstärke-Regler
    busse: {
      fahrzeug: 1.0,           // Motor, Reifen, Aufprall, Schleifen
      umgebung: 1.0,           // Wind, seit M7b auch Kuhglocken, Publikum, Vögel, Brunnen, Böen (kein eigener Regler, hängt an LAUTSTÄRKE)
      signale: 1.0,            // Menü, Pause, Countdown, Checkpoint, Ziel, Pace-Notes (M7a.1: 0.8 -> 1.0; dazu Regler SIGNALTÖNE)
      musik: 1.0,              // Menü-Musik (M7b; dazu Regler MUSIK, quadratisch; vorher 0.0 = leer)
    },
    // Begrenzer am Ausgang: nichts übersteuert, auch bei Vollgas, Drift und Aufprall zugleich
    limiter: { schwelle: -6, knie: 0, verhaeltnis: 20, angriff: 0.002, loslassen: 0.12 }, // dB, -, -, s, s
    // Decke hinter dem Limiter (M7a.1): bis "weich" unverändert, darüber weich gerundet, nie über "max" (Sicherheit bei
    // sehr harten Aufprallen, die jetzt lauter sind; im normalen Spiel kommt kaum etwas dort hin)
    decke: { weich: 0.85, max: 0.965 },
    // Pause: Motor stumm, Reifen und Umgebung dumpf und leiser
    pause: {
      motorAus: 0.15,          // Motor blendet in so vielen Sekunden aus
      filter: 800,             // Tiefpass auf Reifen und Umgebung (Hz)
      pegel: 0.45,             // ... und so viel leiser (Anteil)
      blende: 0.2,             // Ein-/Ausblenden der Dämpfung (Sekunden)
    },
    zielStand: { ab: 0.4, blende: 1.2 }, // Zielbildschirm: steht das Auto (unter ... m/s), blendet der Motor in ... s aus

    // Motor: 5-Zylinder-Turbo wie die Gruppe-B-Autos der 80er. Grundlage ist die Drehzahl aus dem Getriebe (getriebe.drehzahl).
    // M7a.1: härter, rauher und höher (Lino: "zu weich"); Werte mit (M7a: ...) zeigen, was vorher galt.
    motor: {
      zuendFaktor: 2.5,        // Leerlauf: Grundton = Drehzahl / 60 x diesem Wert (5 Zylinder, Viertakt), ca. 42 Hz
      hoechstDrehzahl: 7200,   // obere Drehzahl für den Ton (U/min). Leerlauf: getriebe.leerlauf
      hoechstTon: 480,         // Tonlage bei Höchstdrehzahl: Grundton (Hz) bei hoechstDrehzahl (M7a: 300; Spiel-Klang, kein Naturgesetz)
      tonKurve: 1.3,           // Kurve vom Leerlauf bis dorthin: 1 = gerade, mehr = Mitte tiefer und oben steiler (ruhig kreischend)
      pegel: 0.36,             // Gesamtlautstärke des Motors (M7a: 0.5; härter = mehr Energie, darum leiser gestellt)
      saege: 0.5,              // Körper: Sägezahn auf dem Grundton ...
      puls: 0.45,              // ... plus Impulswelle (schmale Zacken, viele Obertöne: Kanten statt rund; M7a: Rechteck 0.28) ...
      pulsBreite: 0.16,        // ... so breit ist jeder Zacken (Anteil der Periode; kleiner = schärfer, 0.5 = Rechteck)
      unter: 0.16,             // ... plus Dreieck auf dem halben Grundton: Anteil tiefes Brummen (M7a: 0.35, das "weiche Brummen")
      oberwelle: 0.12,         // Brabbeln: dazu die 2. Oberwelle ...
      schwebung: 3.5,          // ... um so viele Hz verstimmt (langsames Schweben)
      hoch: 0.4,               // Oktav-Schicht (2. und 4. Oberwelle betont): bringt die Höhe beim Hochdrehen ...
      hochAb: 0.2,             // ... blendet ab diesem Drehzahl-Anteil ein (0 = Leerlauf, 1 = Höchstdrehzahl) ...
      hochSchub: 0.55,         // ... und ist ohne Gas (Schub) nur so stark (Anteil)
      amTiefe: 0.4,            // Brabbeln: Lautstärke schwankt im Takt des halben Grundtons unter Last (M7a: 0.22)
      amTiefeLeerlauf: 0.42,   // ... im Leerlauf (unregelmässig)
      leerlaufZittern: 0.01,   // Leerlauf: Drehzahl zittert um so viel (0.01 = 1 %)
      rauh: 0.3,               // Rauheit: rauhes Rauschen um die rauhOberwelle-te Oberwelle (M7a: 0.10; mehr = kratziger)
      rauhOberwelle: 6,
      rauhGuete: 3,            // ... so eng gebündelt (Güte des Bandpasses; M7a: 2)
      rauhPuls: 0.85,          // ... pulsiert so stark im Takt der Zündungen (Auspuff-Impulse; 0 = gleichmässig, 1 = nur Stösse)
      verzerrung: 6,           // Härte: Sättigung (1 = sauber, mehr = härter; M7a: 1.8) ...
      clip: 0.8,               // ... und darüber hart abgeschnitten (Anteil; 1 = nie, kleiner = kantiger)
      filterGrund: 450,        // Helligkeit: Tiefpass (Hz) ohne Gas im Leerlauf (M7a: 240; Leerlauf kerniger) ...
      filterDrehzahl: 0.6,     // ... plus so viele Hz pro U/min (M7a: 0.30) ...
      filterGas: 4500,         // ... plus so viele Hz mit Vollgas (unter Last heller; M7a: 1800)
      filterQ: 1.6,            // Resonanz des Tiefpasses (M7a: 1.3)
      bissHz: 2200,            // Biss: Anhebung um diese Frequenz (Hz) ...
      bissDb: 5,               // ... um so viele dB (0 = keine) ...
      bissGuete: 1.1,          // ... so breit (kleiner = breiter)
      lastPegel: 1.0,          // Lautstärke mit Vollgas ...
      schubPegel: 0.42,        // ... ohne Gas (Schubbetrieb, Motorbremse: leiser, brummig)
      leerlaufPegel: 0.55,     // ... im Leerlauf
      drehzahlPegel: 0.35,     // bei Höchstdrehzahl so viel lauter als unten (Anteil)
      // Turbo: leises Pfeifen, folgt dem Ladedruck (läuft Gas und Drehzahl hinterher) – M7a.1 unverändert
      turboAb: 3000,           // Ladedruck baut sich erst ab dieser Drehzahl auf ...
      turboVoll: 5500,         // ... und ist hier voll (mit Vollgas)
      turboRauf: 0.4,          // Ladedruck steigt so träge (Sekunden) ...
      turboRunter: 0.6,        // ... und fällt so träge
      turboTonMin: 2200,       // Pfeifen: Tonhöhe bei wenig Ladedruck (Hz) ...
      turboTonMax: 5200,       // ... und bei vollem
      turboPegel: 0.035,       // Lautstärke des Pfeifens bei vollem Ladedruck (leise, nie dominant)
      // M8b: Auto mit Turbo im Fahrprofil (getriebe.turbo.an, z. B. Audan Quarto): Pfeifen, Blow-off und Pops folgen dem
      // echten Ladedruck (getriebe.ladedruck); turboAb/-Voll/-Rauf/-Runter gelten dann nicht. Ohne Turbo: wie bisher.
      turboEchtGlaetten: 0.03, // so weich folgt das Pfeifen dem echten Ladedruck (Sekunden; kein Knacken)
      turboPegelMal: 1.35,     // Pfeifen so viel lauter als turboPegel (nur mit Turbo; etwas präsenter, nie dominant)
      // Blow-off: Zischen, wenn man bei Ladedruck schnell vom Gas geht (und beim Schalten unter Last)
      blowOffAb: 0.5,          // nur bei Ladedruck über diesem Wert (0..1)
      blowOffGasFall: 0.5,     // ... und wenn das Gas in ca. blowOffZeit Sekunden um so viel gefallen ist
      blowOffZeit: 0.12,
      blowOffDauer: 0.3,       // Zischen dauert so lange
      blowOffTon: 2600,        // Mitte des Zischens (Hz), fällt auf die Hälfte
      blowOffPegel: 0.16,
      // Poppen vom Auspuff beim Gaswegnehmen (M7a.1: Salven aus kurzen, hellen Pops statt 1-2 tiefe Knalle).
      // Feste Zufallsfolge (audio.seed): gleiches Fahren = gleiches Poppen
      knallAb: 3500,           // nur über dieser Drehzahl (M7a: 4000)
      knallChance: 0.7,        // so wahrscheinlich kommt beim Gaswegnehmen aus hoher Last eine Salve (0..1; M7a: 0.45)
      popAnzahl: [1, 4],       // so viele Pops pro Salve (zufällig dazwischen)
      popAbstand: [0.04, 0.14], // Abstand zwischen zwei Pops (Sekunden)
      knallFenster: [0.04, 0.22], // der erste Pop kommt so viele Sekunden nach dem Gaswegnehmen
      popPegel: 1.2,           // Pop-Lautstärke (Spitze ca. 75-80 % eines mittleren Aufpralls, vor dem Limiter)
      popStaerke: [0.7, 1.0],  // jeder Pop so laut (Anteil, zufällig) ...
      popTempo: [0.8, 1.25],   // ... und so hoch/kurz (Abspieltempo; 1 = Puffer wie berechnet)
      knallSperre: 1.0,        // danach so lange kein neues Poppen (M7a: 1.5)
      turboKnallPlus: 0.15,    // M8b: mit Turbo und Anti-Lag (Gas weg über getriebe.turbo.antiLagAb, Ladedruck über
                               // blowOffAb) so viel mehr Knall-Chance (ohne Turbo im Fahrprofil: nichts dazu)
      knisternChance: 0.5,     // dazu leises Knistern/Blubbern (0..1) ...
      knisternAnzahl: [1, 3],  // ... so viele Mini-Pops ...
      knisternFenster: 0.8,    // ... in den ersten ... Sekunden nach dem Gaswegnehmen ...
      knisternPegel: 0.16,     // ... so leise (Anteil von popPegel)
      // Klang eines Pops: hell und knackig (Bandpass-Rauschen um mitte Hz), darunter ein kurzer tiefer Anteil
      pop: { laenge: 0.03, mitte: 2400, guete: 1.3, abklingen: 0.0055, tief: [170, 85, 0.006, 0.35] }, // tief: [Hz Anfang, Hz Ende, Abklingen s, Pegel]
      // Schalten (M7a.1, Gruppe-B-Stil): Zünd-Unterbrechung, Schaltknall, Getriebe-Klack, Zwischengas.
      // Schaltpause und Drehzahl kommen unverändert aus dem Getriebe (getriebe.schaltDauerHoch/-Runter).
      schaltLastAb: 0.5,       // Gas über diesem Wert = Schalten unter Last
      schaltOhneLast: 0.2,     // Gas unter diesem Wert = Schalten ohne Last (nur leises Klack)
      schaltDip: 0.2,          // Zünd-Unterbrechung: Motor-Pegel in der Schaltpause beim Hochschalten unter Last (Anteil von vorher)
      schaltDipZeit: 0.007,    // ... so schnell fällt er (Zeitkonstante; nach ca. 20 ms unten)
      schaltKnallChance: 0.7,  // Schaltknall beim Wiedereinsetzen der Zündung (0..1) ...
      schaltKnallPegel: 1.25,  // ... so viel lauter als ein normaler Pop
      schaltBlowOff: 1.3,      // Blow-off beim Schalten unter Last so viel lauter als beim normalen Gaswegnehmen
      klackPegel: 0.3,         // Getriebe-Klack beim Einlegen des Gangs (am Ende der Schaltpause), mittellaut ...
      klackLeise: 0.45,        // ... ohne Last so viel leiser (Anteil)
      klack: { laenge: 0.045, mitte: 1300, guete: 0.9, abklingen: 0.007, tief: [90, 80, 0.012, 0.45] }, // Klang des Klacks
      zwischengasDauer: 0.15,  // Runterschalten: Gasstoss beim Einlegen (Last und Helligkeit hoch) so lange (s) ...
      zwischengasStaerke: 0.9, // ... so stark (wie so viel Gas, 0..1) ...
      zwischengasOhneLast: true, // ... auch beim Runterschalten ohne Gas (beim Bremsen; false = nur unter Last)
      zwischengasKnallChance: 0.35, // ... und mit dieser Chance ein kleiner Pop (nicht ohne Last)
      schaltTonSperre: 0.15,   // Schaltknall und Klack höchstens alle ... Sekunden (eigene Sperre, nicht knallSperre)
      // Drehzahlbegrenzer: nahe der Höchstdrehzahl mit Vollgas stottert der Motor
      begrenzerAb: 6850,       // ab dieser Drehzahl (U/min) mit Vollgas ...
      begrenzerNach: 0.12,     // ... und nach so vielen Sekunden dort (kurz vor dem Hochschalten nicht)
      begrenzerHz: 13,         // Stottern so schnell (Hz)
      begrenzerTiefe: 0.85,    // so stark (1 = ganz aus)
      // Rückwärts: Getriebeheulen (M7a.1: folgt der Motordrehzahl wie ein Zahnrad, tiefer und weicher)
      heulenFaktor: 5.5,       // Tonhöhe = Drehzahl / 60 x diesem Wert (bei 4700/min ca. 430 Hz; M7a: 280 Hz + 120 Hz pro m/s)
      heulenOberwelle: 0.3,    // dazu ein bisschen 2. Oberwelle (klingt nach Getriebe, nicht nach Pfeifen) ...
      heulenFilter: 1200,      // ... und ein Tiefpass (Hz)
      heulenPegel: 0.06,       // Lautstärke (M7a: 0.05; nie lauter als der Motor)
      // M8e: unrund = Boxer-Blubbern (ungleicher Zündabstand): zweite Lautstärke-Schwankung auf einem Viertel des
      // Grundtons, so tief (0 = aus, Standard: dann keine Audio-Knoten dafür, Ton wie 0.8d; Subora Imprexa: siehe Fahrprofil)
      unrund: 0,
      // M8e: Lader-Heulen (Kompressor, Lanza 073): heller Ton, fest an die Drehzahl gekoppelt (steigt und fällt sofort,
      // kein Aufbau, kein Blow-off). Standard aus (dann gibt es dafür keine Audio-Knoten, Ton wie 0.8d)
      lader: {
        an: false,             // true = Lader-Heulen (nur im Fahrprofil setzen)
        faktor: 14,            // Tonhöhe = Zündfrequenz (Drehzahl / 60 x zuendFaktor) mal diesem Wert (7000/min, 4 Zyl.: 3.3 kHz)
        pegel: 0.03,           // Lautstärke mit Vollgas (Sinus-Spitze; soll 8 bis 14 dB unter dem Motor bleiben)
        gasAnteil: 0.7,        // so viel davon hängt am Gas: ohne Gas bleibt 1 - gasAnteil (leiser, aber hörbar)
        ansprechen: 0.015,     // so schnell (Zeitkonstante s) folgt der Pegel dem Gas (Turbo: Aufbau 0.35 s)
      },
    },

    // Reifen und Untergrund
    reifen: {
      bezugTempo: 30,          // bei diesem Tempo (m/s, 108 km/h) gilt der Pegel unten; schneller etwas lauter
      // Rollgeräusch je Untergrund: art = Schicht (surren = Asphalt, kies = körnig, weich = dumpf), pegel,
      // grenze = Helligkeit (Hz) im Schritttempo, grenzeTempo = so viele Hz heller pro m/s
      belaege: {
        asphalt: { art: 'surren', pegel: 0.10, grenze: 160, grenzeTempo: 22 },
        bankett: { art: 'weich', pegel: 0.12, grenze: 420, grenzeTempo: 10 },
        gras: { art: 'weich', pegel: 0.08, grenze: 240, grenzeTempo: 5 },
        schotter: { art: 'kies', pegel: 0.16, grenze: 2600, grenzeTempo: 40 },
        wiesenweg: { art: 'weich', pegel: 0.11, grenze: 340, grenzeTempo: 8 },
        // M11a: Schnee = dumpfes Knirschen (dieselbe Kies-Schicht, tiefer, leiser und langsamer: rate = Abspieltempo mal),
        // beim Rutschen weicher (rutschMal); Eis = leises Surren, beim Rutschen helles, leises Zischen/Quietschen statt
        // Knirschen (quietschMal = Anteil des Asphalt-Quietschens)
        schnee: { art: 'kies', pegel: 0.11, grenze: 900, grenzeTempo: 18, rate: 0.6, rutschMal: 0.7 },
        eis: { art: 'surren', pegel: 0.035, grenze: 2400, grenzeTempo: 30, quietschMal: 0.35 },
        tiefschnee: { art: 'weich', pegel: 0.13, grenze: 200, grenzeTempo: 4 }, // M11a.1: Tiefschnee: dumpfes Rauschen
        tiefsand: { art: 'weich', pegel: 0.2, grenze: 150, grenzeTempo: 5 }, // M16a: Tiefsand: noch dumpfer und lauter, die Räder mahlen
      },
      wechsel: 0.05,           // Überblendung beim Untergrundwechsel (Zeitkonstante; nach ca. 0.15 s fertig)
      kiesRate: 0.7,           // Kies: Abspieltempo im Schritttempo ...
      kiesRateTempo: 0.012,    // ... plus so viel pro m/s (Tonhöhe steigt leicht mit dem Tempo)
      kiesKlicks: 900,         // Kies: so viele Knackser pro Sekunde
      // Quietschen (nur auf Asphalt)
      quietschAb: 8,           // ab diesem Driftwinkel (Grad) ...
      quietschVoll: 25,        // ... voll bei diesem
      quietschTempo: [4, 14],  // unter dem ersten Tempo (m/s) nichts, ab dem zweiten voll
      quietschTon: [900, 1400], // Tonhöhe (Hz): leicht ... stark
      quietschWackeln: 60,     // der Ton schwankt um so viele Hz ...
      quietschWackelnHz: 6,    // ... so schnell
      quietschPegel: 0.09,
      handbremseQuietschen: 0.6, // Handbremse gezogen und Tempo: mindestens so viel Quietschen bzw. Rutschen (0..1)
      // Rutschen auf losem Untergrund (Schotter, Bankett, Gras, Wiesenweg): lauteres Knirschen statt Quietschen
      rutschPegel: 0.22,
      rutschGrenze: 1800,      // Mitte des Knirschens (Hz)
      // Handbremse ziehen: kurzes Ratschen
      ratschKlacks: 5,
      ratschDauer: 0.15,
      ratschPegel: 0.12,
    },

    // Fahrtwind (Schiene "umgebung": in der Pause mit gedämpft)
    wind: {
      pegel: 0.05,             // Lautstärke bei bezugTempo (wächst mit dem Quadrat des Tempos; ganz leise)
      bezugTempo: 45,          // m/s (162 km/h)
      grenze: 450,             // Helligkeit (Hz) ...
      hellAb: 33,              // ... ab diesem Tempo (m/s, ca. 120 km/h) heller ...
      hellProMs: 70,           // ... um so viele Hz pro m/s darüber
    },

    // Aufprall und Schleifen. Die Statistik "Aufpralle" zählt unabhängig davon (rennablauf.aufprallSchwelle, aufprallSperre)
    aufprall: {
      ab: 1.5,                 // Kontakt macht ab diesem Tempo Richtung Hindernis (m/s) ein Geräusch
      voll: 14,                // bei dieser Wucht (m/s, ca. 50 km/h) voller Pegel und volle Härte
      pegel: 1.6,              // Lautstärke bei voller Wucht (der lauteste Klang des Spiels; M7a: 0.9, M7a.1 ca. +5 dB)
      kurve: 0.55,             // Lautstärke = (Wucht / voll) hoch diesem Wert (unter 1: leichte Kontakte lauter; M7a: 0.7)
      sperre: 0.1,             // nach einem Aufprallton so lange (s) keiner (mehrere Kontakte rattern nicht)
      grenzeLeicht: 900,       // Helligkeit (Hz) beim leichten Streifschuss ...
      grenzeHart: 9000,        // ... beim harten Aufprall
      schlagAb: 6,             // ab dieser Wucht (m/s) dazu ein tiefer Schlag
      schlagPegel: 1.25,       // (M7a: 0.7)
      schlag: { laenge: 0.5, knall: [0.2, 0.01, 300], schlag: [78, 42, 0.16, 1.0] },
      // Ducking: bei hartem Aufprall werden Motor und Umgebung kurz leiser, damit der Knall durchkommt
      duckAb: 6,               // ab dieser Wucht (m/s)
      duckDb: -7,              // so viel leiser (dB; M7a: -5)
      duckDauer: 0.3,          // so lange
      duckZurueck: 0.12,       // ... dann weich zurück (Zeitkonstante)
      // Schleifen: Auto rutscht an Wand, Leitplanke, Zaun entlang
      schleifenAb: 2,          // ab diesem Tempo (m/s)
      schleifenVoll: 15,       // voll bei diesem
      schleifenPegel: 0.25,    // (M7a: 0.18, M7a.1 ca. +3 dB)
      // Materialien (Reihenfolge = Nummer in der Kollisionsliste) und welche Hindernis-Art welches Material ist
      materialien: ['baum', 'stein', 'holz', 'weich', 'metall', 'fels'],
      artVon: {
        baum: 'baum', tanne: 'baum', stein: 'stein', fels: 'stein', stamm: 'holz', // Bäume, Steine, Sperren
        planke: 'metall', zaun: 'holz', tor: 'holz', schild: 'metall',              // Strassenrand, Absperrungen
        band: 'weich', reifen: 'weich', heu: 'weich', stroh: 'weich', heurolle: 'weich', kuh: 'weich',
        zuschauer: 'weich', posten: 'weich', wegweiser: 'holz', steinmann: 'stein', findling: 'stein', bande: 'holz',
        banner: 'metall', fahne: 'metall', flagge: 'metall', stuhl: 'metall', markise: 'metall', wrack: 'metall',
        bogen: 'metall', uhr: 'metall',
      },
      // Klang je Material (einmal berechnet). laenge = Ausklingzeit (s). knall: [Pegel, Abklingen s, Helligkeit Hz],
      // moden: Eigentöne [Hz, Abklingen s, Pegel], schlag: tiefer Schlag [Hz Anfang, Hz Ende, Abklingen s, Pegel],
      // rascheln: Knistern/Splittern/Schleifen [Pegel, Dauer s, Knackser pro s, Mitte Hz (optional, sonst dumpf)],
      // schlagMit: so viel vom tiefen Schlag oben (aufprall.schlag) kommt dazu (fehlt = 1), pegel: Anteil (fehlt = 1),
      // kurve: eigene Lautstärke-Kurve (fehlt = aufprall.kurve)
      klang: {
        baum: { laenge: 0.7, knall: [0.5, 0.02, 2200], moden: [[180, 0.08, 0.2], [330, 0.06, 0.12]], schlag: [95, 55, 0.12, 0.8], rascheln: [0.4, 0.6, 450] },
        // Stein M7a.1: dumpfes "Tock/Wumm" statt Klirren (M7a: Eigentöne 820/1270/2140/3300 Hz, Helligkeit 7000 Hz = Metallklang)
        stein: { laenge: 0.24, knall: [0.35, 0.006, 1700], moden: [[140, 0.04, 0.55], [250, 0.03, 0.35], [400, 0.02, 0.16]], schlag: [110, 55, 0.04, 0.95], rascheln: [0.22, 0.12, 700, 650], schlagMit: 0, pegel: 1.65, kurve: 0.7 },
        holz: { laenge: 0.55, knall: [0.7, 0.015, 4000], moden: [[230, 0.09, 0.3], [410, 0.07, 0.22], [690, 0.05, 0.15]], schlag: [110, 70, 0.08, 0.5], rascheln: [0.55, 0.35, 1500] },
        weich: { laenge: 0.4, knall: [0.4, 0.04, 600], moden: [], schlag: [80, 50, 0.15, 0.9], rascheln: [0.15, 0.2, 200] },
        metall: { laenge: 1.1, knall: [0.8, 0.01, 8000], moden: [[340, 0.5, 0.25], [523, 0.45, 0.22], [817, 0.4, 0.2], [1180, 0.35, 0.16], [1690, 0.3, 0.12], [2410, 0.25, 0.08]], schlag: [120, 80, 0.06, 0.4], rascheln: [0.2, 0.3, 600] },
        fels: { laenge: 0.8, knall: [0.5, 0.03, 1500], moden: [[95, 0.15, 0.3]], schlag: [60, 38, 0.2, 1.0], rascheln: [0.45, 0.6, 300] },
      },
      // Schleifen je Material: [Mitte Hz, Güte] (Bandpass auf Rauschen)
      schleifen: { baum: [1200, 2], stein: [1500, 2], holz: [900, 2.5], weich: [300, 1], metall: [2600, 4], fels: [500, 1.2] },
    },

    // Signale: kurze Töne im Retro-Stil (form: 'square' = Rechteck, 'triangle' = Dreieck, 'sine' = Sinus).
    // ton: Tonhöhe (Hz) oder [Anfang, Ende], dauer (s), pegel (mal signale.pegel und busse.signale; M7a.1: pegel = Spitze
    // bei LAUTSTÄRKE und SIGNALTÖNE 100 %, ca. 3-4 Mal lauter als in M7a, damit sie neben dem Motor durchkommen)
    signale: {
      pegel: 1.0,              // alle Signale (M7a: 0.5)
      // Ducking: bei Countdown, GO, Checkpoint, Verpasst und Fanfare wird der Motor (und die Reifen) kurz leiser
      duckDb: -3.5,            // so viel (dB)
      duckDauer: 0.25,         // so lange (s) ...
      duckZurueck: 0.1,        // ... dann weich zurück (Zeitkonstante)
      menue: {
        tick: { form: 'square', ton: 1800, dauer: 0.018, pegel: 0.22 },         // Auswahl bewegen (leise; M7a: 0.10 x 0.4)
        bestaetigen: { form: 'square', ton: [660, 990], dauer: 0.07, pegel: 0.37 }, // höherer Blip
        zurueck: { form: 'square', ton: [520, 350], dauer: 0.07, pegel: 0.37 },  // tieferer Blip
        regler: { form: 'triangle', ton: [300, 1200], dauer: 0.035, pegel: 0.22 }, // Tick, Tonhöhe je nach Wert (min..max)
        fehler: { form: 'square', ton: [140, 118], dauer: 0.18, pegel: 0.37 },  // "SCHON BELEGT", "RESERVIERT"
        sperre: 0.045,         // derselbe Menü-Ton höchstens alle ... s (kein Doppelton, wenn Maus und Tastatur dasselbe tun)
      },
      pause: { form: 'square', ton: [440, 262], dauer: 0.12, pegel: 0.53 },     // beim Pausieren (tief)
      weiter: { form: 'square', ton: [262, 523], dauer: 0.12, pegel: 0.53 },    // beim Weiterfahren (hoch)
      countdown: { form: 'square', ton: 440, dauer: 0.15, pegel: 0.53 },       // 3, 2, 1
      go: { form: 'square', ton: 880, dauer: 0.4, pegel: 0.54 },              // GO!
      checkpoint: {
        form: 'triangle', dauer: 0.09, luecke: 0.035, pegel: 0.56,            // zwei Töne ("Ding-Ding")
        schneller: [880, 1319],  // aufsteigend
        langsamer: [740, 622],   // leicht absteigend und tiefer
        neutral: [880, 880],     // gleich schnell oder keine Referenz
      },
      verpasst: { form: 'square', ton: [130, 92], dauer: 0.38, pegel: 0.53 },  // CHECKPOINT VERPASST: tiefer Buzz
      paceNote: { form: 'sine', ton: 1200, dauer: 0.05, pegel: 0.22, abstand: 0.09 }, // pro neuer Kachel (abstand: zweite Kachel im selben Bild)
      // Ziel-Fanfaren (eigene Melodien): [Note, Schläge]; 'R' = Pause. tempo in Schlägen pro Minute
      fanfare: {
        pegel: 0.66, tempo: 165,  // (M7a: 0.3; Spitze = pegel x 0.9)
        kurz: {   // beim Überfahren der Ziellinie (ca. 2 s)
          melodie: [['G4', 0.5], ['C5', 0.5], ['E5', 0.5], ['G5', 1], ['E5', 0.5], ['G5', 0.5], ['C6', 2.5]],
          zweite: [['R', 3.5], ['E5', 2.5]],
          bass: [['C3', 1.5], ['G2', 1.5], ['C3', 3]],
        },
        lang: {   // NEUE BESTZEIT, zum Zielbildschirm (ca. 3.5 s)
          melodie: [['C5', 0.5], ['E5', 0.5], ['G5', 0.5], ['C6', 0.5], ['B5', 0.5], ['G5', 0.5], ['A5', 1],
            ['F5', 0.5], ['A5', 0.5], ['C6', 0.5], ['D6', 0.5], ['E6', 3]],
          zweite: [['R', 2], ['D5', 0.5], ['E5', 0.5], ['F5', 1], ['R', 2], ['G5', 3]],
          bass: [['C3', 2], ['G2', 2], ['F2', 2], ['C3', 3]],
        },
      },
    },

    // --- Raum (M7b): Stereo und Abstand für alle Umgebungsklänge. Hörer = die Kamera (Ort und Blickrichtung) ---
    // Lautstärke nach Abstand d: bis "referenz" voll, dann referenz / (referenz + rolloff x (d - referenz)), ab "radius" 0
    // (auf den letzten "auslauf"-Anteil des Radius weich auf 0). Dazu ein Tiefpass, der mit dem Abstand dumpfer wird.
    raum: {
      pan: 0.8,                // so stark links/rechts (0 = mono, 1 = ganz auf eine Seite bei 90°)
      referenz: 6,             // Standard: bis so viele Meter voller Pegel (jede Klangart kann eigene Werte haben)
      rolloff: 1,              // so schnell wird es leiser (1 = wie in der Natur: halber Pegel bei doppeltem Abstand)
      auslauf: 0.15,           // auf den letzten 15 % des Radius weich auf 0
      hinten: 0.7,             // Quelle genau hinter dem Hörer: Pegel mal so viel ...
      hintenTiefpass: 2500,    // ... und höchstens so hell (Hz); weich über den Winkel
      tiefpassNah: 9000,       // Helligkeit (Hz) nah ...
      tiefpassAb: 6,           // ... bis so viele Meter ...
      tiefpassFern: 1500,      // ... und so dumpf in ...
      tiefpassBis: 150,        // ... so vielen Metern (dazwischen gleichmässig, logarithmisch)
      glaetten: 0.05,          // Pan, Pegel, Tiefpass folgen so weich (Zeitkonstante s; nie ein Sprung)
    },

    // --- Umgebung (M7b, js/umgebung.js): Kuhglocken, Publikum, Vögel, Brunnen, Böen. Läuft nur im Countdown, Rennen,
    // Zielbildschirm und in der Pause (gedämpft wie der Wind); Titel, Menü und Demo-Fahrt sind still.
    // Pegel bei LAUTSTÄRKE 100 % (Ziele: immer unter dem Motor bei Vollgas). Kein eigener Regler.
    umgebung: {
      an: true,                // false = keine Umgebungsklänge
      seed: Z.umgebung,  // feste Zufallsfolge (gleiches Fahren = gleiche Glocken, Vögel, Jubel) (Streckendatei)
      maxStimmen: 8,           // höchstens so viele einmalige Umgebungsklänge zugleich (eigener Topf, verdrängt nie Aufprall/Signale)
      // Kuhglocken (Treicheln): jede Herde ist eine Quelle; nur die nächsten läuten
      kuhglocken: {
        pegel: 0.142,          // Spitze einer Glocke bei "referenz" Metern (ca. -20 dBFS)
        referenz: 6, radius: 70, rolloff: 1,
        maxHerden: 2,          // so viele Herden läuten höchstens gleichzeitig (die nächsten)
        grundton: [240, 400],  // Grundton der Glocken (Hz); jede Herde hat 3 Varianten (feste Zufallsfolge)
        abstand: [0.5, 1.8],   // Abstand zwischen zwei Schlägen einer Herde (s) ...
        dichteKuehe: 0.12,     // ... je Kuh mehr in der Herde so viel dichter (Verteilung rückt zum kurzen Ende)
        doppel: 0.22,          // so oft ein kurzes Doppel "bim-bom" ...
        doppelAbstand: [0.12, 0.24], // ... mit so viel Abstand (s)
        pose: [0.6, 1.0, 0.08], // so oft läutet eine Kuh, wenn sie dran ist: stehend, grasend, liegend (0..1)
        aufgeschreckt: 25,     // Hörer näher als so viele Meter: Herde läutet dichter ...
        aufgeschrecktFaktor: 1.5, // ... um so viel (nur Klang)
        // Klang (einmal berechnet, Grundton 300 Hz, im Spiel per Tempo auf die Tonhöhe gebracht): Teiltöne [Verhältnis, Pegel, Abklingen s]
        klang: [
          { teile: [[1, 1, 0.16], [2.3, 0.55, 0.09], [3.9, 0.32, 0.055]], rasseln: 0.12 },
          { teile: [[1, 1, 0.15], [2.08, 0.5, 0.1], [3.62, 0.3, 0.05]], rasseln: 0.16 },
          { teile: [[1, 1, 0.17], [2.55, 0.45, 0.085], [4.2, 0.25, 0.05]], rasseln: 0.1 },
        ],
      },
      // Publikum an Start, Ziel und den drei Fan-Spots. Orte: Meter ab der Linie (Start/Ziel) bzw. aus leben.fans.spots
      publikum: {
        punktAbstand: 25,      // Klangpunkte alle so viele Meter entlang der Strasse (der nächste gilt)
        orte: S.klang.publikumOrte, // Start/Ziel (Meter ab der Linie) und je Fan-Spot (leben.fans.spots): Streckendatei
        gemurmel: {
          pegel: 0.0222,       // RMS des Gemurmels bei "referenz" Metern (ca. -36 dBFS bei Stärke 1)
          referenz: 10, radius: 80, rolloff: 1,
          maxOrte: 2,          // höchstens so viele Orte murmeln gleichzeitig (die nächsten)
          baender: [300, 800, 2200], // Stimmen-Bänder (Hz)
          lfo: [0.2, 1.3],     // Pegel schwankt mit so langsamen Wellen (Hz)
          schleife: 4,         // Länge der Schleife (s), nahtlos überblendet
        },
        jubel: {
          pegel: 0.178,        // Spitze bei "referenz" Metern (ca. -18 dBFS)
          referenz: 10, radius: 160, rolloff: 1,
          kurz: 2.4, lang: 5.2, // Dauer (s): beim Vorbeifahren, bei GO, an der Ziellinie / bei neuer Bestzeit
          vorlauf: 25,         // Vorbeifahren: Jubel, wenn das Auto so viele Meter vor dem Fan-Spot ist ...
          sperre: 20,          // ... höchstens alle so viele Sekunden pro Ort
          go: 1.15, ziel: 1.3, best: 1.2, // so viel kräftiger bei GO, an der Ziellinie, bei neuer Bestzeit
          gleiter: 14,         // so viele "Ooh/Yeah"-Rufe (Sägezahn durch Formantfilter) in der langen Welle
        },
        klatschen: {
          pegel: 0.44,         // eigener Ausbruch an der Ziellinie (Spitze bei referenz; RMS ca. -28 dBFS)
          rate: [25, 40],      // Klatscher pro Sekunde
          band: [1500, 3000],  // Bandpass (Hz)
          dauer: 2.2,          // Länge des Ausbruchs (s)
        },
      },
      // Vögel: kurze Zwitscher-Laute (8 Arten) seitlich vom Hörer; Dichte je Abschnitt (track.js), weich überblendet
      voegel: {
        pegel: 0.062,          // Spitze bei "referenz" Metern (ca. -26 dBFS)
        referenz: 15, radius: 70, rolloff: 1,
        abstand: [3, 7],       // Abstand zwischen zwei Rufen bei Dichte 1 (s)
        seitlich: [10, 40],    // so weit links/rechts vom Hörer (m) ...
        laengs: [5, 25],       // ... und so weit vor/hinter ihm
        dichteFaktor: 1,       // alle Abschnitte mal so viel (Ton-Labor: Vögel-Dichte)
        tempoDaempfung: 0.7,   // je schneller, desto weniger Rufe: Dichte x (1 - Tempo / hoechstTempo x diesem Wert)
        hoechstTempo: 50,      // m/s (180 km/h)
        ueberblendung: 40,     // an den Abschnittsgrenzen so weich (m)
        dichte: S.klang.voegelDichte, // je Abschnitt (Streckendatei: abschnitte[].voegel; fehlt einer, gilt 0.5)
      },
      // Brunnen auf der Alpweide (leben.wiesenweg.brunnen): Plätschern aus der Röhre
      brunnen: {
        pegel: 0.0176,         // RMS bei "referenz" Metern (ca. -38 dBFS)
        referenz: 4, radius: 60, rolloff: 0.6, // (leiser Abfall: der Brunnen liegt 31 m neben der Strasse)
        schleife: 3,           // Länge der Schleife (s)
        tropfen: [14, 26],     // Tropfen ("Blubb") pro Sekunde
      },
      // Windböen auf der Passhöhe (unabhängig vom Tempo, zusätzlich zum Fahrtwind)
      boeen: {
        pegel: 0.032,          // RMS bei voller Stärke (ca. -30 dBFS)
        abschnitt: S.klang.boeenAbschnitt, // Abschnitt (Streckendatei): dort voll ...
        blende: 80,            // ... davor und danach so viele Meter weich ein und aus
        rauf: [1.5, 3], runter: [2, 4], pause: [2, 6], // Böe: Anschwellen, Abschwellen, Pause (s)
        spitze: [0.65, 1],     // so stark wird eine Böe (Anteil) ...
        grund: 0.3,            // ... und so viel bleibt dazwischen
        tiefpass: [420, 900],  // Helligkeit zwischen den Böen ... in der Böe (Hz)
        heulen: 0.28,          // leiser Heulton (Anteil) ...
        heulenTon: [300, 700], // ... wandert langsam zwischen diesen Tonhöhen (Hz) ...
        heulenGuete: 22,       // ... schmal (Güte des Bandpasses)
      },
    },

    // --- Schäden (M14, js/schadenton.js) ---
    // Sierra Seca (M16b, js/sierraton.js): pegel = Lautstärke ganz nah, bis nah (m) voll, weiter weg als weit (m) nicht zu hören; zeit = so viele ms je Bild wird gerechnet
    sierra: { zeit: 2.5, musik: { pegel: 0.5, nah: 16, weit: 165 }, tier: { pegel: 0.85, nah: 9, weit: 105 }, leute: { pegel: 0.6, nah: 9, weit: 90 }, pfiff: { pegel: 0.5, nah: 60, weit: 520 }, zug: { pegel: 0.34, nah: 25, weit: 260 } },
    schaden: {
      pegel: { scheibe: 0.3, teil: 0.42, platten: 0.5, bremsen: 0.2 },
      stottern: { takt: [0.37, 0.53], dauer: 0.075, tief: 0.2 }, // Motor rot: zwei schiefe Takte (s), so lange (s) setzt er aus, so viel bleibt vom Pegel
    },

    // Service-Park und Zielrampe (M13f, js/buehnenton.js): Stärke je Klang (1 = voll). Wann was klingt: js/buehnenklang.js. Anhören: ton-labor.html, RALLY-BÜHNEN
    buehne: {
      aus: 0.012,              // beim Verlassen der Seite in so kurzer Zeit still (Zeitkonstante, Sekunden)
      pegel: {
        schrauber: 0.2, heber: 0.16, ablassen: 0.1, klappern: 0.11, rad: 0.3, haube: 0.3, wasser: 0.05, murmeln: 0.07, // Service-Park
        jubel: 0.24, jubelLang: 0.3, klatschen: 0.34, korken: 0.4, sprudel: 0.06, rakete: 0.05, knall: 0.42,           // Zielrampe
      },
    },

    // --- Musik (M7b, js/musik.js und js/musikstueck.js): eigenes Stück im Stil 80er-Arcade-Rally (a-Moll, 76 Takte) ---
    // Läuft auf Titel und Menü, leise in der Pause und auf dem Zielbildschirm; nie im Countdown und im Rennen.
    musik: {
      an: true,                // false = keine Musik
      bpm: 138,                // Tempo (Schläge pro Minute; ein Takt = 4 Schläge)
      pegel: 0.9,              // ganze Musik (nach dem Kompressor)
      lead: 0.26,              // Melodie (Pulswelle) ...
      arp: 0.06,               // Arpeggio / Gegenstimme (leiser als die Melodie) ...
      bass: 0.075,             // Bass ...
      schlagzeug: 0.25,        // Schlagzeug (Kick, Snare, Hi-Hat)
      tiefpass: 3800,          // sanfter Tiefpass auf der ganzen Musik (Hz): runde Flanken wie bei einem 80er-Computer, keine Klicks
      lead25: 0.7,             // Melodie mit 25 %-Puls (Strophe) so laut (Anteil von "lead") ...
      lead125: 0.85,           // ... mit 12.5 %-Puls (Refrain) so laut (schmaler Puls = spitzere Flanken)
      kompressor: { eingang: 0.42, schwelle: -26, knie: 6, verhaeltnis: 5 }, // sanft auf der ganzen Musik (Pegel davor, dB, dB, -; der Browser gleicht den Pegel selbst aus)
      decke: { weich: 0.3, max: 0.385 }, // dahinter: bis 0.3 unverändert, nie über 0.385 (-8.3 dBFS) – Spitze bleibt unter -8 dBFS
      echo: { zeit: 3 / 16, rueck: 0.3, pegel: 0.28, tiefpass: 2600 }, // Echo nur auf der Melodie: Zeit (Takte), Rückkopplung, Pegel, Hz
      ausblenden: 1.0,         // STARTEN: so schnell ausblenden (s)
      einblenden: 0.8,         // Menü: so schnell einblenden (s)
      pauseBlende: 0.4,        // Pause: ein- und ausblenden (s)
      pauseFilter: 1200,       // Pause: Tiefpass (Hz) ...
      pausePegel: 0.5,         // ... und so leise (Anteil)
      zielPegel: 0.7,          // Zielbildschirm: so leise (Anteil) ...
      zielNach: 1.0,           // ... beginnt so viele Sekunden nach dem Erscheinen ...
      zielNachBestzeit: 5.0,   // ... bei neuer Bestzeit erst nach der langen Fanfare
      duckSignal: -4,          // Menü-Bestätigen/Zurück/Fehler, Checkpoint- und Ziel-Signale: Musik kurz so viel leiser (dB) ...
      duckDauer: 0.15,         // ... so lange (s)
      vorlauf: 0.4,            // Noten so weit im Voraus planen (s) ...
      planenAlle: 80,          // ... alle so viele ms
      maxOszillatoren: 14,     // höchstens so viele Töne gleichzeitig
    },

    // Nur für tools/ton-test.mjs: erwartete Lautstärke (RMS) der Klänge, offline gerechnet (Bereich [min, max])
    pruefung: {
      rmsMotor: [0.03, 0.45], rmsKlang: [0.01, 0.5], spitzeMax: 0.98,
    },
  },

  // --- Flamme aus dem Auspuff beim Poppen (M8e, nur Optik: ändert weder Ton noch Fahrphysik) ---
  // Bei jedem Pop (Knall, Schaltknall; Knistern nur in ca. 40 % der Fälle und kleiner) blitzt hinter jedem Auspuffrohr
  // (js/autos.js, auspuff) eine kleine Flamme auf, gleichzeitig mit dem Ton. Wie oft, kommt vom Ton (ton.knallMal).
  auspuffFlamme: {
    an: true,                  // false = keine Flamme
    laengeMin: 0.25,           // Länge (Meter) beim leisesten Pop (Knistern) ...
    laengeMax: 0.7,            // ... und beim stärksten (Schaltknall)
    dauer: [0.08, 0.14],       // so lange (Sekunden) leuchtet sie, kleiner Pop ... grosser Pop
    farben: ['#fff2b0', '#ff9a2e', '#d8401c'], // drei Stufen nacheinander: gelb-weiss, orange, rot
    knisternAnteil: 0.4,       // beim Knistern bekommt nur dieser Anteil eine Flamme (immer die kleinste, laengeMin)
  },

  // --- Optik am Auto (seit M8a: 3D-Modell aus js/autos.js, gebaut von js/car.js; ansehen ohne Fahren: auto-labor.html) ---
  autoOptik: {
    modell: 'rt4',             // welches Modell aus js/autos.js
    lackierung: 'werk',        // Lackierung (Namen unten bei "lackierungen"): 'werk', 'gletscher' oder 'dunkel'
    blobSchatten: true,        // dunkler Fleck unter dem Auto
    radEinschlagMax: 35,       // so weit (Grad) drehen die Vorderräder sichtbar höchstens ein (nur Optik)
    radUnschaerfeAb: 22,       // ab diesem Tempo (m/s, 22 = 79 km/h) wird die Felge weich zur gleichmässigen Scheibe ...
    radUnschaerfeBreite: 6,    // ... über so viele m/s (Speichenräder sehen bei 60 Bildern/s sonst rückwärts drehend aus)

    // Federung (M8a): die Karosserie nickt, rollt und federt mit Nachschwingen (Feder und Dämpfer). Nur Optik:
    // die Physik und die Kamera merken davon nichts. Drehpunkt auf Schwerpunkthöhe (js/autos.js, schwerpunktHoehe).
    feder: {
      an: true,                // false = Karosserie steht starr (nur das Gelände neigt das Auto)
      frequenz: 2.2,           // Eigenfrequenz (Hz): höher = straffer und schneller
      daempfung: 0.55,         // Dämpfung (0..1): 0.5-0.6 = ein kleiner Überschwinger, dann ruhig; 1 = kein Nachschwingen
      nicken: 0.0045,          // Nicken (rad) pro m/s² Längsbeschleunigung: Bremsen = Nase taucht, Gas = Heck setzt sich
      rollen: 0.009,           // Rollen (rad) pro m/s² Querbeschleunigung: in der Kurve lehnt die Karosserie nach aussen
      hub: 0.012,              // Einfedern (m) pro m/s² Senkrechtbeschleunigung aus dem Gelände: Senke = tiefer, Kuppe = höher
      nickenMax: 4,            // Grenzen: Nicken (Grad) ...
      rollenMax: 5,            // ... Rollen (Grad) ...
      hubMax: 0.12,            // ... Hub (Meter)
      stossNicken: 0.05,       // Aufprall: so viel Nick-Schwung (rad/s) pro m/s Tempoverlust längs (frontal: Nase taucht)
      stossRollen: 0.04,       // ... so viel Roll-Schwung (rad/s) pro m/s Tempoverlust quer
      stossHub: 0.02,          // ... so viel Hub-Schwung (m/s) pro m/s Tempoverlust (die Karosserie hüpft kurz)
      stossAb: 1,              // ein Aufprall zählt für die Federung ab so viel Tempoverlust (m/s) in einem Schritt
      gelaendeAbstand: 1.3,    // Bodenhöhe so weit (m) vor und hinter dem Auto messen (Krümmung = Kuppe/Senke)
    },

    // Dreck (M8a): je mehr das Auto auf Schotter, Wiesenweg, Gras und Bankett fährt, desto schmutziger wird es unten
    // (Karosserie, Radkästen, Schlammlappen, Reifen). Asphalt wäscht nichts ab. Sauber bei jedem Start und Neustart.
    dreck: {
      an: true,                // false = Auto bleibt sauber
      max: 0.85,               // höchstens so viel Deckung (0..1) ganz unten
      // Aufbau je Belag: so viel Dreck pro gefahrenem Meter (= je Sekunde mal Tempo in m/s). Farbe: wie der Staub
      // (staub.belaege), Gras und Bankett eigene Farben. Fehlt ein Belag (Asphalt), gibt es dort keinen Dreck.
      belaege: {
        wiesenweg: { aufbau: 0.02, farbe: '#8c7356' },
        schotter: { aufbau: 0.012, farbe: '#d6ccb4' },
        gras: { aufbau: 0.03, farbe: '#5e5a34' },
        bankett: { aufbau: 0.004, farbe: '#8b6e4a' },
      },
      hoeheVoll: 0.22,         // bis zu dieser Höhe (m) voller Dreck ...
      hoeheAus: 0.75,          // ... nach oben ausdünnend, ab hier keiner mehr (etwa das untere Drittel)
      raster: 16,              // Flecken-Raster: so viele Pixel-Felder pro Meter (Pixel-Look)
      reifen: 1.0,             // Reifen bekommen so viel vom Dreck (mal Menge) ...
      felge: 0.5,              // ... die Felgen so viel
    },

    // Lackierungen: Farben für die Bemalung in js/autos.js (null = diesen Teil nicht malen).
    // M8c: jede Lackierung gehört zu einem Auto (Liste "lackierungen" des Autos in js/autos.js; Namen eindeutig)
    lackierungen: {
      // --- Audan Quarto --- (Muster dazu: js/auto-rt4.js. streifen0 / streifen1 = Farben des Musters, akzent = Leiste, Schürzenkante, Spiegel,
      // endplatte = Feld auf den Endplatten des Flügels, heckband = Band zwischen den Rückleuchten)
      // Werk: Weiss mit rotem Keil
      werk: {
        lack: '#f1f1ec', unten: '#3b3e44', streifen0: '#cc2430', streifen1: '#5b616b', akzent: '#cc2430', fluegel: '#f1f1ec', endplatte: '#3b3e44', heckband: '#c41e2a',
        lappen: '#a81a24', nummerFeld: '#f8f8f4', nummerRand: '#1c1c1e', nummerSchrift: '#1c1c1e',
        sponsor0: '#cc2430', sponsor1: '#3b3e44', sponsorHell: '#f4f4ee', banner: '#cc2430', bannerSchrift: '#f8f8f4',
      },
      // Gletscher: Eisblau mit weissem Bergkamm und nachtblauem Sockel
      gletscher: {
        lack: '#8fc4e4', unten: '#142a52', streifen0: '#f4f8fa', streifen1: '#1f4684', akzent: '#f2c22e', fluegel: '#f4f8fa', endplatte: '#1f4684', heckband: '#b81c26',
        lappen: '#142a52', nummerFeld: '#f2c22e', nummerRand: '#142a52', nummerSchrift: '#142a52',
        sponsor0: '#1f4684', sponsor1: '#1f4684', sponsorHell: '#f4f8fa', banner: '#1f4684', bannerSchrift: '#f2c22e',
      },
      // Dunkel: Anthrazit mit orangen Streifen, die immer dünner werden
      dunkel: {
        lack: '#3d4149', unten: '#202227', streifen0: '#ff8a1e', streifen1: '#ff8a1e', akzent: '#ff8a1e', fluegel: '#3d4149', endplatte: '#ff8a1e', heckband: '#b81c26',
        lappen: '#202227', nummerFeld: '#f4f4ee', nummerRand: '#ff8a1e', nummerSchrift: '#1c1c1e',
        sponsor0: '#ff8a1e', sponsor1: '#f4f4ee', sponsorHell: '#ff8a1e', banner: '#ff8a1e', bannerSchrift: '#202227',
      },
      // --- Lanza Delto --- (Muster: js/auto-delto.js; grillrahmen = Rahmen innen im Kühlergrill)
      // Werk: Cremeweiss mit grosser Welle in Petrol und gelben Linien
      deltoWerk: {
        lack: '#f3f0e4', unten: '#0c5c5e', streifen0: '#0f7f7e', streifen1: '#f5c11e', akzent: '#0f7f7e', fluegel: '#f3f0e4', grillrahmen: '#c8202c',
        lappen: '#0c5c5e', nummerFeld: '#f8f8f4', nummerRand: '#0c5c5e', nummerSchrift: '#1c1c1e',
        sponsor0: '#0f7f7e', sponsor1: '#1c1c1e', sponsorHell: '#f5c11e', banner: '#0f7f7e', bannerSchrift: '#f5c11e',
      },
      // Rosso: Rot, unten schwarz, weisse Schrägbalken
      rosso: {
        lack: '#c0181f', unten: '#1b1c1f', streifen0: '#1b1c1f', streifen1: '#f1f1ec', akzent: '#c0181f', fluegel: '#1b1c1f', grillrahmen: '#e8e8e4',
        lappen: '#1b1c1f', nummerFeld: '#f4f4ee', nummerRand: '#1b1c1f', nummerSchrift: '#1b1c1f',
        sponsor0: '#f4f4ee', sponsor1: '#1b1c1f', sponsorHell: '#f4f4ee', banner: '#1b1c1f', bannerSchrift: '#f4f4ee',
      },
      // Waldgrün: Dunkelgrün mit cremefarbenem Dach und goldener Doppellinie
      waldgruen: {
        lack: '#1d5236', unten: '#123322', streifen0: '#e0b03a', streifen1: '#efe6cc', akzent: '#e0b03a', fluegel: '#1d5236', grillrahmen: '#e0b03a',
        lappen: '#123322', nummerFeld: '#efe6cc', nummerRand: '#123322', nummerSchrift: '#123322',
        sponsor0: '#e0b03a', sponsor1: '#efe6cc', sponsorHell: '#e0b03a', banner: '#1d5236', bannerSchrift: '#e0b03a',
      },
      // --- Fard Escorta --- (Muster: js/auto-escorta.js)
      // Werk: Königsblau mit weissem Dach und weissem Knickstreifen
      escortaWerk: {
        lack: '#1f4fae', unten: '#132c62', streifen0: '#f3f3ee', streifen1: '#8cc4ec', akzent: '#f3f3ee', fluegel: '#1c1c1e',
        lappen: '#1c1c1e', nummerFeld: '#f8f8f4', nummerRand: '#132c62', nummerSchrift: '#132c62',
        sponsor0: '#1f4fae', sponsor1: '#1f4fae', sponsorHell: '#f4f4ee', banner: '#132c62', bannerSchrift: '#f4f4ee',
      },
      // Kanarie: Gelb mit schwarzer Haube und schwarzem Streifen
      kanarie: {
        lack: '#f4c81c', unten: '#1b1c1f', streifen0: '#1b1c1f', streifen1: null, akzent: '#1b1c1f', fluegel: '#1c1c1e',
        lappen: '#1c1c1e', nummerFeld: '#f8f8f4', nummerRand: '#1b1c1f', nummerSchrift: '#1b1c1f',
        sponsor0: '#1b1c1f', sponsor1: '#1b1c1f', sponsorHell: '#f4c81c', banner: '#1b1c1f', bannerSchrift: '#f4c81c',
      },
      // Tannengrün: Grün mit weissem Dach und Schachbrett-Band
      tannengruen: {
        lack: '#3f8f4a', unten: '#1f4a28', streifen0: '#f3f3ee', streifen1: '#1c1c1e', akzent: '#f3f3ee', fluegel: '#1c1c1e',
        lappen: '#1c1c1e', nummerFeld: '#f8f8f4', nummerRand: '#1f4a28', nummerSchrift: '#1f4a28',
        sponsor0: '#1f4a28', sponsor1: '#f4f4ee', sponsorHell: '#f4f4ee', banner: '#1f4a28', bannerSchrift: '#f4f4ee',
      },
      // --- Lanza 073 --- (Muster: js/auto-l073.js; lappen = grosse helle Schmutzlappen hinten)
      // Werk: Weiss mit schwarzem Heck und Feuerschweif in Rot, Orange und Gelb
      l073Werk: {
        lack: '#f3f2ec', unten: '#202126', streifen0: '#cf2a1e', streifen1: '#f2801c', streifen2: '#f7c51e', akzent: '#cf2a1e', fluegel: '#f3f2ec',
        lappen: '#cfd4cf', nummerFeld: '#f8f8f4', nummerRand: '#202126', nummerSchrift: '#202126',
        sponsor0: '#cf2a1e', sponsor1: '#202126', sponsorHell: '#f4f4ee', banner: '#202126', bannerSchrift: '#f7c51e',
      },
      // Nacht: dunkles Violett mit Neonlinien in Pink und Türkis
      l073Nacht: {
        lack: '#34305a', unten: '#1a1830', streifen0: '#ff4f9e', streifen1: '#3fd6e6', streifen2: '#3fd6e6', akzent: '#ff4f9e', fluegel: '#34305a',
        lappen: '#b9bcd0', nummerFeld: '#f4f4ee', nummerRand: '#ff4f9e', nummerSchrift: '#1a1830',
        sponsor0: '#3fd6e6', sponsor1: '#f4f4ee', sponsorHell: '#ff4f9e', banner: '#1a1830', bannerSchrift: '#ff4f9e',
      },
      // Eis: Weiss mit Eisschollen in drei Blautönen
      l073Eis: {
        lack: '#f2f7f9', unten: '#1f4a6e', streifen0: '#a9dcf2', streifen1: '#5cabd8', streifen2: '#2a6ea6', akzent: '#5cabd8', fluegel: '#f2f7f9',
        lappen: '#cfdbe0', nummerFeld: '#f8fbfc', nummerRand: '#1f4a6e', nummerSchrift: '#1f4a6e',
        sponsor0: '#2a6ea6', sponsor1: '#1f4a6e', sponsorHell: '#a9dcf2', banner: '#1f4a6e', bannerSchrift: '#a9dcf2',
      },
      // --- Subora Imprexa --- (Muster: js/auto-imprexa.js; lampendeckel = runde Abdeckungen in der Schürze)
      // Werk: sattes Blau mit gelbem Blitz
      imprexaWerk: {
        lack: '#1d4cb4', unten: '#10225a', streifen0: '#f5cf1e', streifen1: '#10225a', akzent: '#f5cf1e', fluegel: '#1d4cb4', lampendeckel: '#f5cf1e',
        lappen: '#10225a', nummerFeld: '#f8f8f4', nummerRand: '#10225a', nummerSchrift: '#10225a',
        sponsor0: '#f5cf1e', sponsor1: '#f5cf1e', sponsorHell: '#f5cf1e', banner: '#10225a', bannerSchrift: '#f5cf1e',
      },
      // Rot: Dunkelrot, vorne schräg in Silber geschnitten
      imprexaRot: {
        lack: '#9a1722', unten: '#26282c', streifen0: '#c3c8ce', streifen1: '#1c1c1e', akzent: '#9a1722', fluegel: '#9a1722', lampendeckel: '#9a1722',
        lappen: '#1c1c1e', nummerFeld: '#f8f8f4', nummerRand: '#1c1c1e', nummerSchrift: '#9a1722',
        sponsor0: '#c3c8ce', sponsor1: '#f4f4ee', sponsorHell: '#c3c8ce', banner: '#26282c', bannerSchrift: '#c3c8ce',
      },
      // Polar: Weiss mit Gestöber aus orangen und grauen Quadraten
      imprexaPolar: {
        lack: '#f3f3ee', unten: '#3a3d42', streifen0: '#ff7a1a', streifen1: '#8d949c', akzent: '#ff7a1a', fluegel: '#f3f3ee', lampendeckel: '#ff7a1a',
        lappen: '#3a3d42', nummerFeld: '#f8f8f4', nummerRand: '#3a3d42', nummerSchrift: '#1c1c1e',
        sponsor0: '#ff7a1a', sponsor1: '#1c1c1e', sponsorHell: '#f4f4ee', banner: '#ff7a1a', bannerSchrift: '#f8f8f4',
      },
      // Dunkel: Anthrazit mit grünen Höhenlinien wie auf einer Wanderkarte
      imprexaDunkel: {
        lack: '#3b3f45', unten: '#1f2124', streifen0: '#5fd06a', streifen1: '#3f8a4c', akzent: '#5fd06a', fluegel: '#3b3f45', lampendeckel: '#5fd06a',
        lappen: '#1f2124', nummerFeld: '#f4f4ee', nummerRand: '#5fd06a', nummerSchrift: '#1c1c1e',
        sponsor0: '#5fd06a', sponsor1: '#f4f4ee', sponsorHell: '#5fd06a', banner: '#1f2124', bannerSchrift: '#5fd06a',
      },
    },
    // Feste Autofarben (für alle Lackierungen gleich)
    farben: {
      schwarz: '#1c1c1e', gitter: '#0d0e10', fuge: '#2a2c30', kante: '#26282c', radhaus: '#121214', unterboden: '#1a1a1c',
      glas: '#1c2834', glasHell: '#3a5266', chrom: '#a4a7aa', rot: '#c8202c', heckblende: '#3a0c0c',
      wischer: '#5a5f66',      // M8c: Heckwischer (Lanza Delto), etwas heller als die Scheibe
      // Helme im Fenster (M8b: gedeckt statt weiss/gelb, damit nichts leuchtet; zwei leicht andere Töne = zwei Personen)
      helmFahrer: '#5c6b7a', helmBeifahrer: '#55585e', visier: '#0c0f13', schulter: '#23272d',
      kennzeichen: '#f4f4ee', kennzeichenSchrift: '#1c1c1e',
      scheinwerfer: '#fff6d8', zusatzscheinwerfer: '#fffbe6',
      ruecklichtAus: '#9a1612', ruecklichtAn: '#ff4a30', // Rücklicht (dunkelrot, von hinten gut sichtbar) und Bremslicht (hellrot)
      rueckfahrAus: '#4a4c50', rueckfahrAn: '#ffffff',   // Rückfahrlicht aus / an (nur im Rückwärtsgang)
      reifen: '#1e1e20', reifenProfil: '#38393c', reifenFlanke: '#4a4b50', reifenSeite: '#2b2b2e',
      blinker: '#e8861e', gitterHell: '#8d929a', spiegelGlas: '#8fa4b4', // M15b
      felge: '#c9ccd0', felgeDunkel: '#4a4d52', felgeVerwischt: '#8c9095', felgeMitte: '#2a2c30',
    },
  },
};
