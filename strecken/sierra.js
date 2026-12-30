// Strecke "Sierra Seca" (seit M16a) – reine Daten, Format: docs/strecken-format.md
// Spanische Halbwüste, schnell und weit: Landstrasse (Asphalt) ins Hügelland, Olivenhain, Hochebene mit der längsten Geraden und dem
// Riesensprung, enge Kehren hinunter in den Barranco, Dorfstrasse und Rambla (Asphalt), Tafelberg mit zwei Sprüngen, schnelle Abfahrt, Ziel.
// Neben der Strasse liegt Tiefsand. Der Verlauf kommt aus tools/sierra-entwurf.mjs: dort ändern, nicht hier.

export default {
  format: 1,
  id: 'sierra',
  etappe: 'sierra',            // Kennung für Bestzeiten und letzten Lauf – nie ändern (sonst sind die Bestzeiten weg)
  revision: 2,                 // M16b: Slalom und Sprung auf der Landstrasse (neuer Verlauf = neue Bestzeiten und Geister)
  name: { de: 'SIERRA SECA', en: 'SIERRA SECA' },
  beschreibung: { de: 'SCHOTTER, ASPHALT, TIEFSAND', en: 'GRAVEL, TARMAC, DEEP SAND' },
  untergrundInfo: { de: 'SCHOTTER UND ASPHALT', en: 'GRAVEL AND TARMAC' },
  wetter: 'sandsturm',         // statt Regen kommt hier ein Sandsturm (js/wetter.js)
  laenge: 7481.817,               // Meter (Kontrolle: das Spiel rechnet nach, mehr als 0.5 m daneben = Fehlerseite)

  // Deko-Sets: was der Spielcode malt (Pixelbilder im Code)
  deko: {
    fahne: 'spanien',          // rot-gelb-rote Fahnen bei den Zuschauern (ohne Wappen)
    tier: 'steinbock', tierKlang: null, // (Tiere kommen in M16b; hier stehen keine)
    haus: 'finca', stadel: 'finca', // weiss verputzte Fincas mit Ziegeldach, dazu Ruinen (typ 'ruine')
    nadelbaum: 'kakteen',      // Säulenkakteen und Feigenkakteen (js/kloetzchen.js)
    laubbaum: 'olive',         // Olivenbäume
    unterholz: 'wueste',       // dürre Sträucher, Grasbüschel, Agaven, Thymian, kleine Steine (ohne Kollision)
    stein: 'rot',              // Steine und Felsbrocken rötlich
    tierschild: 'allgemein',
  },

  untergrund: { schotter: { stabilitaet: 0.8, geradeaus: 0.8 } }, // nur hier: Schotter bei hohem Tempo ruhiger (auf den langen Geraden brach sonst das Heck der Hinterrad-Autos aus)

  // --- Sprünge (docs/strecken-format.md "Sprünge"): fünf mittlere und der Riesensprung nach der langen Geraden ---
  sprung: [
    { s: 806, name: 'LANDSPRUNG', von: 690, bis: 930, kante: 806, landeVon: 811, landeBis: 860, staerke: 1.0, // (M16b: nach dem Slalom, gut 40 m vor dem Bremspunkt zum Abzweig gelandet)
      form: { anlauf: 40, rampe: 0.036, kante: 3, gefaelle: 0.034, auslauf: 35, weich: 15 } },
    { s: 1480, name: 'OLIVENKUPPE', von: 1392, bis: 1590, kante: 1480, landeVon: 1485, landeBis: 1530, staerke: 1.0,
      form: { anlauf: 35, rampe: 0.07, kante: 3, gefaelle: 0.06, auslauf: 30, weich: 15 } },
    { s: 2980, name: 'RIESENSPRUNG', von: 2710, bis: 3170, kante: 2980, landeVon: 2986, landeBis: 3085, staerke: 1.0,
      form: { anlauf: 60, rampe: 0.11, kante: 4, gefaelle: 0.07, auslauf: 35, weich: 20 } },
    { s: 5265, name: 'MINENKUPPE', von: 5152, bis: 5374, kante: 5265, landeVon: 5270, landeBis: 5315, staerke: 1.0,
      form: { anlauf: 35, rampe: 0.08, kante: 3, gefaelle: 0.07, auslauf: 25, weich: 15 } },
    { s: 5705, name: 'TAFELKUPPE', von: 5614, bis: 5800, kante: 5705, landeVon: 5710, landeBis: 5750, staerke: 1.0,
      form: { anlauf: 35, rampe: 0.06, kante: 3, gefaelle: 0.05, auslauf: 25, weich: 15 } },
    { s: 6590, name: 'TALSPRUNG', von: 6480, bis: 6715, kante: 6590, landeVon: 6595, landeBis: 6650, staerke: 1.0,
      form: { anlauf: 40, rampe: 0.05, kante: 3, gefaelle: 0.045, auslauf: 35, weich: 15 } },
  ],

  // Fahrlinie von Testfahrer und Demofahrt (js/ausweichen.js): orte = [Meter, Abstand zur Mitte (+ rechts), Meter davor, Meter danach]
  fahrlinie: { rampe: 70, schnellAb: 33, schnellBis: 38, orte: [[1128, -2.0, 9, 9], [2360, 2.1, 9, 9], [4400, -2.4, 9, 9], [4925, 2.4, 9, 9], [6425, -2.0, 9, 9], [7190, 2.3, 9, 9]] },

  // --- Zufallszahlen (gleiche Zahl = gleiche Welt) ---
  seeds: {
    gelaende: 1610, sprites: 1611, buesche: 1612, fernwald: 1613, berge: 1614, kuehe: 1615, nebenwegWald: 1616,
    stummelSichtschutz: 1617, absperrung: 1618, sperren: 1619, strassenrand: 1620, startZiel: 1621, leben: 1622,
    lebenZaun: 1623, lebenKuehe: 1624, umgebung: 1625,
  },

  // --- Abschnitte (baeume = Dichte, wald = geschlossene Stücke, voegel = Dichte der Vogelstimmen) ---
  abschnitte: {
    'Landstrasse': { baeume: 0.7, wald: 0, voegel: 0.3 },
    'Olivenhain': { baeume: 1.6, wald: 0, voegel: 0.5 },
    'Hochebene': { baeume: 0.55, wald: 0, voegel: 0.1 },
    'Barranco': { baeume: 0.8, wald: 0, voegel: 0.2 },
    'Dorf': { baeume: 0.8, wald: 0, voegel: 0.6 },
    'Rambla': { baeume: 0.6, wald: 0, voegel: 0.2 },
    'Tafelberg': { baeume: 0.8, wald: 0, voegel: 0.2 },
    'Abfahrt': { baeume: 0.7, wald: 0, voegel: 0.2 },
    'Ziel': { baeume: 0.8, wald: 0, voegel: 0.4 },
  },

  punkte: [
    // <punkte> (geschrieben von tools/sierra-entwurf.mjs – Entwurf dort ändern)
    'Landstrasse',
    [0.0, 0.0, 0.00],
    // gerade 170 m
    [0.0, -24.3, 0.00],
    [0.0, -48.6, 0.00],
    [0.0, -72.9, 0.00],
    [0.0, -97.1, 0.00],
    [0.0, -121.4, 0.00],
    [0.0, -145.7, 0.01],
    [0.0, -170.0, 0.09],
    // Kurve rechts 35°, Radius 360 m
    [0.8, -194.4, 0.26],
    [3.3, -218.7, 0.50],
    [7.4, -242.8, 0.74],
    [13.2, -266.5, 0.99],
    [20.5, -289.8, 1.23],
    [29.4, -312.6, 1.48],
    [39.9, -334.7, 1.72],
    [51.8, -356.0, 1.97],
    [65.1, -376.5, 2.24],
    // gerade 35 m
    [85.2, -405.2, 2.67],
    // Kurve links 12°, Radius 440 m
    [97.9, -424.4, 2.97],
    [109.6, -444.2, 3.27],
    [120.2, -464.6, 3.57],
    [129.8, -485.6, 3.86],
    // gerade 20 m
    [137.6, -504.0, 4.12],
    // Kurve rechts 12°, Radius 440 m
    [147.1, -525.0, 4.42],
    [157.8, -545.4, 4.72],
    [169.5, -565.3, 5.02],
    [182.2, -584.5, 5.32],
    // gerade 410.7 m
    [196.9, -605.5, 5.66],
    [211.6, -626.5, 5.99],
    [226.4, -647.6, 6.32],
    [241.1, -668.6, 6.66],
    [255.8, -689.6, 6.99],
    [270.5, -710.6, 7.32],
    [285.2, -731.7, 7.66],
    [300.0, -752.7, 7.99],
    [314.7, -773.7, 8.33],
    [329.4, -794.7, 8.66],
    [344.1, -815.8, 8.99],
    [358.9, -836.8, 9.33],
    [373.6, -857.8, 9.66],
    [388.3, -878.8, 9.99],
    [403.0, -899.9, 10.33],
    [417.8, -920.9, 10.64],

    'Olivenhain',
    // Kurve links 60°, Radius 45 m
    [425.7, -942.8, 10.91],
    [421.7, -965.7, 11.30],
    // gerade 80 m
    [410.4, -989.9, 11.94],
    [399.1, -1014.1, 12.74],
    [387.9, -1038.2, 13.70],
    // Kurve rechts 50°, Radius 90 m
    [380.4, -1063.2, 14.85],
    [380.4, -1089.3, 16.14],
    [387.9, -1114.3, 17.37],
    // Kurve links 70°, Radius 110 m
    [396.2, -1139.8, 18.52],
    [398.0, -1166.5, 19.60],
    [393.4, -1193.0, 20.68],
    [382.5, -1217.4, 21.73],
    [366.0, -1238.6, 22.57],
    // gerade 220 m
    [348.7, -1255.9, 23.02],
    [331.4, -1273.1, 23.29],
    [314.1, -1290.4, 23.53],
    [296.8, -1307.7, 23.78],
    [279.5, -1325.0, 24.02],
    [262.2, -1342.3, 24.27],
    [245.0, -1359.6, 24.51],
    [227.7, -1376.9, 24.81],
    [210.4, -1394.1, 25.44],
    // Kurve rechts 80°, Radius 130 m
    [194.0, -1414.2, 26.63],
    [181.9, -1437.1, 28.16],
    [174.6, -1461.9, 29.72],
    [172.3, -1487.7, 31.27],
    [175.2, -1513.4, 32.83],
    [183.2, -1538.0, 34.40],
    [195.8, -1560.6, 36.11],
    // gerade 50 m
    [210.2, -1581.1, 37.96],
    [224.5, -1601.6, 39.95],
    // Kurve links 40°, Radius 160 m
    [238.4, -1625.7, 42.18],
    [248.0, -1651.9, 44.42],
    [252.8, -1679.4, 46.65],
    [252.8, -1707.3, 48.80],

    'Hochebene',
    // gerade 90 m
    [250.9, -1729.7, 50.45],
    [248.9, -1752.1, 52.03],
    [246.9, -1774.5, 53.56],
    [245.0, -1797.0, 54.85],
    // Kurve rechts 60°, Radius 220 m
    [244.2, -1822.5, 55.91],
    [246.5, -1848.0, 56.71],
    [251.6, -1873.1, 57.48],
    [259.7, -1897.4, 58.25],
    [270.5, -1920.5, 59.02],
    [283.9, -1942.3, 59.78],
    [299.8, -1962.4, 60.55],
    [317.9, -1980.5, 61.29],
    [338.0, -1996.3, 61.83],
    // gerade 540 m
    [358.1, -2010.4, 62.05],
    [378.2, -2024.5, 62.07],
    [398.3, -2038.6, 62.07],
    [418.4, -2052.7, 62.07],
    [438.5, -2066.7, 62.07],
    [458.6, -2080.8, 62.07],
    [478.7, -2094.9, 62.07],
    [498.8, -2109.0, 62.07],
    [518.9, -2123.1, 62.07],
    [539.0, -2137.1, 62.07],
    [559.1, -2151.2, 62.07],
    [579.2, -2165.3, 62.07],
    [599.3, -2179.4, 62.07],
    [619.5, -2193.4, 62.07],
    [639.6, -2207.5, 62.07],
    [659.7, -2221.6, 62.07],
    [679.8, -2235.7, 62.07],
    [699.9, -2249.8, 62.07],
    [720.0, -2263.8, 62.07],
    [740.1, -2277.9, 62.07],
    [760.2, -2292.0, 62.05],
    [780.3, -2306.1, 61.86],
    // gerade 540 m
    [800.4, -2320.2, 61.42],
    [820.5, -2334.2, 60.83],
    [840.6, -2348.3, 60.21],
    [860.7, -2362.4, 59.60],
    [880.8, -2376.5, 58.99],
    [900.9, -2390.5, 58.37],
    [921.0, -2404.6, 57.76],
    [941.2, -2418.7, 57.15],
    [961.3, -2432.8, 56.53],
    [981.4, -2446.9, 55.92],
    [1001.5, -2460.9, 55.31],
    [1021.6, -2475.0, 54.69],
    [1041.7, -2489.1, 54.08],
    [1061.8, -2503.2, 53.46],
    [1081.9, -2517.3, 52.85],
    [1102.0, -2531.3, 52.24],
    [1122.1, -2545.4, 51.62],
    [1142.2, -2559.5, 51.01],
    [1162.3, -2573.6, 50.40],
    [1182.4, -2587.6, 49.78],
    [1202.5, -2601.7, 49.17],
    [1222.6, -2615.8, 48.60],

    'Barranco',
    // Kurve rechts 150°, Radius 20 m
    [1239.3, -2618.7, 48.21],
    [1252.2, -2607.9, 47.73],
    [1252.2, -2591.0, 46.99],
    // gerade 80 m
    [1241.0, -2566.8, 45.29],
    [1229.7, -2542.6, 43.22],
    [1218.4, -2518.5, 41.41],
    // Kurve links 100°, Radius 25 m
    [1218.4, -2497.3, 40.20],
    [1234.6, -2483.8, 38.92],
    // gerade 60 m
    [1263.6, -2476.0, 36.62],
    [1292.6, -2468.2, 34.26],
    // Kurve rechts 70°, Radius 30 m
    [1307.8, -2458.5, 33.07],
    [1314.7, -2441.9, 31.99],
    // gerade 50 m
    [1316.9, -2417.0, 30.51],
    [1319.1, -2392.1, 29.23],
    // Kurve links 155°, Radius 18 m
    [1324.0, -2381.2, 28.77],
    [1334.6, -2375.8, 28.38],
    [1346.3, -2378.2, 28.01],
    [1353.9, -2387.5, 27.59],
    // gerade 90 m
    [1361.6, -2408.6, 26.59],
    [1369.3, -2429.7, 25.38],
    [1377.0, -2450.9, 24.14],
    [1384.7, -2472.0, 22.87],
    // Kurve rechts 80°, Radius 35 m
    [1400.1, -2490.4, 21.41],
    [1423.7, -2494.5, 19.71],
    // gerade 60 m
    [1453.2, -2489.3, 17.25],
    [1482.7, -2484.1, 14.81],
    // Kurve rechts 40°, Radius 90 m
    [1502.8, -2478.1, 13.35],
    [1520.9, -2467.7, 12.12],
    [1536.1, -2453.3, 11.15],
    // gerade 42 m
    [1549.6, -2437.2, 10.47],
    [1563.1, -2421.2, 10.09],
    // gerade 8 m
    [1568.2, -2415.0, 10.00],

    'Dorf',
    // Kurve rechts 50°, Radius 38 m
    [1575.8, -2400.4, 9.88],
    [1576.5, -2384.0, 9.84],
    // gerade 250 m
    [1572.2, -2359.4, 9.84],
    [1567.8, -2334.8, 9.84],
    [1563.5, -2310.1, 9.84],
    [1559.1, -2285.5, 9.84],
    [1554.8, -2260.9, 9.84],
    [1550.5, -2236.3, 9.84],
    [1546.1, -2211.7, 9.84],
    [1541.8, -2187.0, 9.84],
    [1537.4, -2162.4, 9.84],
    [1533.1, -2137.8, 9.84],
    // Kurve rechts 35°, Radius 360 m
    [1528.0, -2113.9, 9.84],
    [1521.4, -2090.4, 9.84],
    [1513.1, -2067.4, 9.84],
    [1503.3, -2045.0, 9.84],
    [1492.1, -2023.3, 9.84],
    [1479.3, -2002.5, 9.84],
    [1465.2, -1982.6, 9.84],
    [1449.8, -1963.6, 9.84],
    [1433.1, -1945.8, 9.84],

    'Rambla',
    // gerade 550 m
    [1415.4, -1928.1, 9.84],
    [1397.8, -1910.4, 9.84],
    [1380.1, -1892.7, 9.84],
    [1362.4, -1875.0, 9.84],
    [1344.7, -1857.4, 9.84],
    [1327.1, -1839.7, 9.84],
    [1309.4, -1822.0, 9.84],
    [1291.7, -1804.3, 9.84],
    [1274.0, -1786.7, 9.84],
    [1256.3, -1769.0, 9.84],
    [1238.7, -1751.3, 9.84],
    [1221.0, -1733.6, 9.84],
    [1203.3, -1715.9, 9.84],
    [1185.6, -1698.3, 9.84],
    [1168.0, -1680.6, 9.84],
    [1150.3, -1662.9, 9.84],
    [1132.6, -1645.2, 9.84],
    [1114.9, -1627.6, 9.84],
    [1097.2, -1609.9, 9.84],
    [1079.6, -1592.2, 9.84],
    [1061.9, -1574.5, 9.85],
    [1044.2, -1556.9, 9.93],

    'Tafelberg',
    // Kurve links 70°, Radius 50 m
    [1030.3, -1530.2, 10.16],
    [1034.3, -1500.4, 10.54],
    // gerade 240 m
    [1044.4, -1478.6, 10.95],
    [1054.5, -1456.9, 11.43],
    [1064.7, -1435.1, 11.91],
    [1074.8, -1413.4, 12.39],
    [1085.0, -1391.6, 12.87],
    [1095.1, -1369.9, 13.35],
    [1105.3, -1348.1, 13.83],
    [1115.4, -1326.4, 14.31],
    [1125.5, -1304.6, 14.83],
    [1135.7, -1282.9, 15.61],
    // Kurve rechts 60°, Radius 140 m
    [1144.0, -1259.9, 16.79],
    [1148.3, -1235.9, 18.23],
    [1148.3, -1211.5, 19.69],
    [1144.0, -1187.4, 21.16],
    [1135.7, -1164.5, 22.64],
    [1123.5, -1143.4, 24.18],
    // Kurve links 45°, Radius 100 m
    [1111.4, -1120.2, 25.94],
    [1105.8, -1094.7, 27.73],
    [1106.9, -1068.7, 29.24],
    // gerade 230 m
    [1111.4, -1043.5, 30.30],
    [1115.8, -1018.3, 31.09],
    [1120.2, -993.2, 31.86],
    [1124.7, -968.0, 32.62],
    [1129.1, -942.8, 33.39],
    [1133.5, -917.7, 34.16],
    [1138.0, -892.5, 34.92],
    [1142.4, -867.3, 35.71],
    [1146.9, -842.2, 36.63],
    // Kurve rechts 90°, Radius 60 m
    [1146.3, -818.7, 37.67],
    [1136.9, -797.3, 38.83],
    [1120.0, -781.1, 39.98],
    [1098.2, -772.6, 40.94],
    // gerade 130 m
    [1072.6, -768.1, 41.68],
    [1047.0, -763.6, 42.22],
    [1021.4, -759.1, 42.74],
    [995.8, -754.6, 43.25],
    [970.2, -750.1, 43.62],
    // Kurve links 110°, Radius 40 m
    [948.0, -738.1, 43.77],
    [937.4, -715.3, 43.76],
    [942.5, -690.7, 43.60],
    // gerade 70 m
    [954.1, -670.5, 43.28],
    [965.8, -650.3, 42.79],
    [977.5, -630.1, 42.10],
    // Kurve rechts 50°, Radius 180 m
    [988.9, -606.5, 41.01],
    [996.7, -581.6, 39.71],
    [1000.9, -555.7, 38.40],
    [1001.3, -529.6, 37.10],
    [997.9, -503.7, 35.79],
    [990.7, -478.5, 34.52],

    'Abfahrt',
    // gerade 460 m
    [982.0, -454.5, 33.33],
    [973.2, -430.5, 32.18],
    [964.5, -406.5, 31.03],
    [955.8, -382.4, 29.88],
    [947.0, -358.4, 28.73],
    [938.3, -334.4, 27.58],
    [929.5, -310.4, 26.43],
    [920.8, -286.4, 25.28],
    [912.1, -262.4, 24.13],
    [903.3, -238.4, 22.98],
    [894.6, -214.3, 21.83],
    [885.8, -190.3, 20.68],
    [877.1, -166.3, 19.53],
    [868.4, -142.3, 18.38],
    [859.6, -118.3, 17.23],
    [850.9, -94.3, 16.08],
    [842.1, -70.3, 14.93],
    [833.4, -46.2, 13.82],
    // Kurve rechts 60°, Radius 80 m
    [819.5, -22.2, 12.66],
    [798.2, -4.3, 11.56],
    [772.1, 5.2, 10.60],
    // gerade 52 m
    [746.5, 9.7, 9.94],
    [720.9, 14.2, 9.51],
    // gerade 8 m
    [713.0, 15.6, 9.42],

    'Ziel',
    // Kurve links 50°, Radius 38 m
    [697.8, 21.9, 9.30],
    [686.7, 34.0, 9.26],
    // gerade 480 m
    [674.1, 55.9, 9.26],
    [661.5, 77.8, 9.26],
    [648.8, 99.7, 9.26],
    [636.2, 121.5, 9.26],
    [623.6, 143.4, 9.26],
    [610.9, 165.3, 9.26],
    [598.3, 187.2, 9.26],
    [585.7, 209.1, 9.26],
    [573.0, 230.9, 9.26],
    [560.4, 252.8, 9.26],
    [547.8, 274.7, 9.26],
    [535.1, 296.6, 9.26],
    [522.5, 318.4, 9.26],
    [509.9, 340.3, 9.26],
    [497.2, 362.2, 9.26],
    [484.6, 384.1, 9.26],
    [472.0, 406.0, 9.26],
    [459.3, 427.8, 9.26],
    [446.7, 449.7, 9.26],
    // </punkte>
  ],

  strasse: { startBeiMeter: 25, zielVorEnde: 45, spawnBeiMeter: 10 },
  strassenrand: { ohneZaun: true, ohnePlanke: [[0, 7600, -1], [0, 7600, 1]], tiefsand: true }, // keine Leitplanken und Holzzäune: Trockenmauern und Sand
  checkpoints: [1805, 2600, 3760, 4870, 6172],

  // Trockenmauern (js/fangnetz.js, art 'mauer'): an den Innenseiten der engen Kurven und Kreuzungen und auf beiden Seiten im Barranco,
  // sonst lohnte es sich, quer durch den Sand abzukürzen (Kontrolle: tools/sand-abkuerzungen.mjs). Aussen an der
  // ersten Spitzkehre ist offen, an der zweiten steht die Mauer 5 m weiter weg: dort rutscht man zuerst in den Sand
  fangnetze: [
    { von: 970, bis: 1092, seite: -1, art: 'mauer', abstand: 2.4 },                                       // Abzweig Olivenweg
    { von: 3170, bis: 3478, seite: 1, art: 'mauer' }, { von: 3280, bis: 3342, seite: -1, art: 'mauer' }, // Ende der Hochebene, erste Spitzkehre
    { von: 3402, bis: 3664, seite: -1, art: 'mauer' }, { von: 3478, bis: 3664, seite: 1, art: 'mauer' }, // Barranco
    { von: 3664, bis: 3930, seite: -1, art: 'mauer' }, { von: 3722, bis: 4025, seite: 1, art: 'mauer' }, // zweite Spitzkehre bis zum Dorf
    { von: 3648, bis: 3738, seite: 1, art: 'mauer', abstand: 5 },                           // aussen an der zweiten Spitzkehre: 5 m Sand, dann die Mauer
    { von: 4025, bis: 4086, seite: 1, art: 'mauer', abstand: 2.4 },                                       // Einmündung ins Dorf
    { von: 5005, bis: 5136, seite: -1, art: 'mauer', abstand: 2.4 },                                      // Abzweig Minenweg
    { von: 5802, bis: 5942, seite: 1, art: 'mauer', abstand: 2.4 }, { von: 6052, bis: 6152, seite: -1, art: 'mauer', abstand: 2.4 }, // enge Kurven auf dem Tafelberg
    { von: 6925, bis: 7030, seite: -1, art: 'mauer', abstand: 2.4 },                        // Einmündung vor dem Ziel
    // Feldmauern weiter weg, nur fürs Auge
    { von: 150, bis: 330, seite: -1, art: 'mauer', abstand: 10 }, { von: 500, bis: 660, seite: 1, art: 'mauer', abstand: 12 },
    { von: 1260, bis: 1380, seite: 1, art: 'mauer', abstand: 9 }, { von: 1410, bis: 1550, seite: -1, art: 'mauer', abstand: 10 }, { von: 1840, bis: 1940, seite: 1, art: 'mauer', abstand: 9 },
    { von: 4340, bis: 4500, seite: 1, art: 'mauer', abstand: 10 },
    { von: 7070, bis: 7230, seite: 1, art: 'mauer', abstand: 11 },
  ],

  // Tiefe Schlucht quer unter der Strasse, Brücke ohne Geländer (js/schlucht.js): s = Mitte, breite = Länge der Brücke
  schluchten: [{ s: 4700, breite: 84, tiefe: 26 }],

  // Felstunnel (js/tunnel.js): innen dunkel, das Licht schaltet der Fahrer selbst
  tunnel: { von: 5951, bis: 6047 },

  // Dorf (js/dorf.js): enges Tor über der Strasse, Kirche, Girlanden, Bühne, Marktstände. Häuser: leben.wiesenweg.haeuser, Leute: leben.fans.spots
  dorf: {
    tor: { s: 4216, breite: 3.8 }, mauer: 22,
    kirche: { s: 4138, seite: -1, lat: 14.5 },
    girlanden: [4152, 4166, 4262, 4276],
    buehne: { s: 4186, seite: -1, lat: 17.5 }, staende: [[4163, -1, 17, '#d8262a'], [4171, -1, 17, '#2f8fd0'], [4166, 1, 19, '#3aa655'], [4176, 1, 19, '#f07a1c']],
    musik: [4186, -17],
  },
  // Hier steht kein Kaktus, kein Stein: das Dorf (js/freiraum.js)
  freiraeume: [{ s: 4187, laengs: 118, quer: [-36, 36], nurNatur: true }, { s: 1030, vor: 120, laengs: 45, quer: [-24, 78], nurNatur: true }],

  // Tiere und Zuschauer auf der Strasse (js/hindernisse.js): luecke = dort (m neben der Mitte, + rechts) passt jedes Auto durch. orte = [Meter längs, quer, Blick in Grad, eigene Art]
  hindernisse: [
    { art: 'esel', s: 1128, luecke: -2.0, orte: [[0, 0.75, 80], [1.8, 3.0, 60], [-1.2, 5.2, 110], [0.6, -5.2, -40]] },
    { art: 'schafe', s: 2360, luecke: 2.1, orte: [[0, -0.35, -70], [2.2, -1.5, 20], [-1.6, -2.6, -100], [1.0, -3.8, -40], [-0.6, -5.1, 60], [-3.2, -0.7, -20], [4.4, -2.3, 170], [0.2, 4.75, 20], [2.4, 5.9, 110], [-3.4, -4.4, -90, 'hirte']] },
    { art: 'leute', s: 4400, luecke: -2.4, orte: [[0, 0.2, 180], [1.6, 1.1, 170], [-1.2, 1.9, 190], [0.9, 2.9, 200], [-0.4, 3.9, 160], [1.2, 5.0, 210], [0.6, -5.0, 170], [-1.0, -5.9, 150]] },
    { art: 'stiere', s: 4925, luecke: 2.4, orte: [[0, -0.7, -85], [3.4, -2.6, -60], [-2.4, -4.6, -150], [1.6, 5.6, 15]] },
    { art: 'ziegen', s: 6425, luecke: -2.0, orte: [[0, 0.2, 95], [2.1, 1.2, 30], [-1.6, 1.9, 150], [1.0, 2.9, 80], [-0.6, 3.9, -60], [2.2, 4.8, 10], [0, 5.7, 120], [1.0, -4.5, -100], [-1.1, -5.6, -20]] },
    { art: 'leute', s: 7190, luecke: 2.3, orte: [[0, 0.05, 180], [1.4, -0.95, 190], [-1.1, -1.9, 170], [0.8, -2.9, 160], [-0.5, -3.9, 200], [1.3, -5.0, 150], [0.5, 4.6, 190], [-0.9, 5.5, 210]] },
  ],

  // Kulisse (js/sierrakulisse.js), reine Optik. Zug: Gleis links neben der Hochebene; er wartet bei "halt" und fährt ab, wenn das Auto bei "los" ist
  kulisse: {
    windmuehlen: [{ s: 2420, seite: 1, lat: 78, tempo: 1.1 }, { s: 2500, seite: 1, lat: 104, gross: 1.15 }, { s: 2585, seite: 1, lat: 80, tempo: 0.8 }, { s: 580, seite: -1, lat: 84, tempo: 0.9 }, { s: 7270, seite: 1, lat: 88 }, { s: 7340, seite: 1, lat: 112, gross: 1.2, tempo: 0.8 }],
    burg: { s: 5060, seite: -1, lat: 12, vor: 195 },
    western: { s: 1030, seite: 1, lat: 26, vor: 135, gross: 1.5 },
    geier: [{ s: 700, seite: 1, lat: 40, anzahl: 2 }, { s: 3330, seite: 1, lat: 10, hoch: 24, anzahl: 3 }, { s: 4720, seite: -1, lat: 14, hoch: 20, anzahl: 3 }, { s: 6290, seite: 1, lat: 10, hoch: 24, anzahl: 2 }],
    ohneLaeufer: [[0, 90], [4060, 4330], [4600, 4800], [5890, 6080]],
    zug: { s0: 2300, von: 2090, bis: 3370, seite: -1, lat: 62, halt: 2440, los: 1980, tempo: 96, hoch: 9, ab: 760, faellt: 0.012, wagen: 4 },
  },

  // Rote Felsblöcke (js/felsgruppen.js, art 'rot'), mit Kollision
  felsgruppen: [
    { s: 330, seite: 1, lat: 24, hoehe: 4, art: 'rot' }, { s: 610, seite: -1, lat: 28, hoehe: 5, art: 'rot' }, { s: 900, seite: 1, lat: 20, hoehe: 3.4, art: 'rot' }, { s: 1170, seite: -1, lat: 22, hoehe: 4, art: 'rot' },
    { s: 1640, seite: 1, lat: 18, hoehe: 3.2, art: 'rot' }, { s: 1770, seite: -1, lat: 24, hoehe: 5, art: 'rot' }, { s: 1980, seite: 1, lat: 20, hoehe: 4.2, art: 'rot' }, { s: 2090, seite: -1, lat: 26, hoehe: 6, art: 'rot' },
    { s: 2260, seite: 1, lat: 22, hoehe: 4.5, art: 'rot' }, { s: 2410, seite: -1, lat: 20, hoehe: 3.6, art: 'rot' }, { s: 2550, seite: 1, lat: 28, hoehe: 6.5, art: 'rot' }, { s: 2700, seite: -1, lat: 22, hoehe: 4, art: 'rot' },
    { s: 2870, seite: 1, lat: 26, hoehe: 5.5, art: 'rot' }, { s: 3120, seite: -1, lat: 24, hoehe: 5, art: 'rot' }, { s: 3230, seite: 1, lat: 30, hoehe: 6, art: 'rot' }, { s: 3380, seite: -1, lat: 30, hoehe: 6.5, art: 'rot' },
    { s: 3560, seite: 1, lat: 18, hoehe: 4, art: 'rot' }, { s: 3640, seite: -1, lat: 22, hoehe: 5, art: 'rot' }, { s: 3780, seite: 1, lat: 24, hoehe: 5.5, art: 'rot' }, { s: 3880, seite: -1, lat: 18, hoehe: 4, art: 'rot' },
    { s: 3980, seite: -1, lat: 22, hoehe: 4.6, art: 'rot' }, { s: 4430, seite: -1, lat: 24, hoehe: 5, art: 'rot' }, { s: 4640, seite: 1, lat: 26, hoehe: 5, art: 'rot' }, { s: 4800, seite: -1, lat: 22, hoehe: 4, art: 'rot' },
    { s: 4960, seite: 1, lat: 24, hoehe: 5.6, art: 'rot' }, { s: 5110, seite: 1, lat: 26, hoehe: 6, art: 'rot' }, { s: 5230, seite: -1, lat: 20, hoehe: 4, art: 'rot' }, { s: 5460, seite: 1, lat: 18, hoehe: 4.4, art: 'rot' },
    { s: 5560, seite: -1, lat: 24, hoehe: 6, art: 'rot' }, { s: 5680, seite: 1, lat: 20, hoehe: 4.2, art: 'rot' }, { s: 5880, seite: -1, lat: 20, hoehe: 5, art: 'rot' }, 
    { s: 6130, seite: 1, lat: 22, hoehe: 5, art: 'rot' }, { s: 6250, seite: -1, lat: 22, hoehe: 5.4, art: 'rot' }, { s: 6410, seite: 1, lat: 24, hoehe: 4.6, art: 'rot' },
    { s: 6550, seite: -1, lat: 20, hoehe: 4, art: 'rot' }, { s: 6680, seite: 1, lat: 22, hoehe: 5, art: 'rot' }, { s: 6840, seite: -1, lat: 24, hoehe: 5.4, art: 'rot' }, { s: 6960, seite: 1, lat: 20, hoehe: 4, art: 'rot' },
    { s: 7140, seite: -1, lat: 24, hoehe: 4.4, art: 'rot' },
  ],
  // Tafelberge, Felsrippen und Felsnadeln (js/tafelberge.js): an jeder Stelle steht vorne oder seitlich eine Wegmarke, am Ende der
  // langen Geraden je ein Tafelberg genau in Blickrichtung. Weiter weg als 45 m neben der Strasse (dort ist die unsichtbare Grenze)
  tafelberge: [
    { s: 330, seite: -1, lat: 330, r: 95, hoehe: 78 }, { s: 520, seite: 1, lat: 420, r: 120, hoehe: 92 }, { s: 780, seite: -1, lat: 170, r: 26, hoehe: 40, art: 'rippe', drehung: 40 },
    { s: 1090, seite: 1, lat: 330, r: 100, hoehe: 84 }, { s: 1260, seite: 1, lat: 130, r: 11, hoehe: 40, art: 'nadel' }, { s: 1480, seite: -1, lat: 300, r: 105, hoehe: 80 },
    { s: 1700, seite: -1, lat: 260, r: 80, hoehe: 74 }, { s: 1880, seite: 1, lat: 190, r: 28, hoehe: 46, art: 'rippe', drehung: 70 }, { s: 2140, seite: -1, lat: 280, r: 92, hoehe: 82 },
    { s: 2380, seite: 1, lat: 210, r: 14, hoehe: 52, art: 'nadel' }, { s: 2500, seite: -1, lat: 330, r: 30, hoehe: 44, art: 'rippe', drehung: 20 }, { s: 2780, seite: 1, lat: 330, r: 110, hoehe: 76 },
    { s: 2900, seite: -1, lat: 260, r: 70, hoehe: 70 }, { s: 3370, seite: -1, lat: 300, r: 115, hoehe: 104 }, { s: 3510, seite: 1, lat: 230, r: 60, hoehe: 66 },
    { s: 3690, seite: 1, lat: 170, r: 13, hoehe: 46, art: 'nadel' }, { s: 3940, seite: -1, lat: 260, r: 85, hoehe: 88 }, { s: 4210, seite: -1, lat: 330, r: 110, hoehe: 90 },
    { s: 4480, seite: -1, lat: 240, r: 30, hoehe: 50, art: 'rippe', drehung: 120 }, { s: 4720, seite: 1, lat: 300, r: 90, hoehe: 80 }, { s: 5130, seite: 1, lat: 420, r: 110, hoehe: 98 },
    { s: 5330, seite: -1, lat: 230, r: 70, hoehe: 70 }, { s: 5600, seite: -1, lat: 260, r: 80, hoehe: 76 }, { s: 5780, seite: -1, lat: 190, r: 12, hoehe: 48, art: 'nadel' },
    { s: 5960, seite: 1, lat: 105, r: 11, hoehe: 44, art: 'nadel' }, { s: 6120, seite: -1, lat: 400, r: 85, hoehe: 92 }, { s: 6330, seite: -1, lat: 190, r: 28, hoehe: 46, art: 'rippe', drehung: 10 },
    { s: 6560, seite: -1, lat: 300, r: 90, hoehe: 78 }, { s: 6910, seite: -1, lat: 260, r: 80, hoehe: 80 }, { s: 7080, seite: 1, lat: 230, r: 60, hoehe: 64 }, { s: 7330, seite: -1, lat: 280, r: 85, hoehe: 78 },
    { s: 7475, vor: 640, seite: -1, lat: 70, r: 105, hoehe: 100 }, { s: 7475, vor: 420, seite: 1, lat: 300, r: 60, hoehe: 62 }, // hinter dem Ziel (vor = Meter geradeaus weiter)
  ],

  // --- Nebenwege: die Etappe biegt zweimal von der Asphaltstrasse auf Schotter ab und mündet zweimal wieder ein (die
  //     Asphaltstrasse läuft dort als abgesperrter Stummel weiter). Streckenmeter laut tools/sierra-entwurf.mjs
  nebenwege: [
    {
      name: 'Olivenweg',       // von der Landstrasse links ab in den Olivenhain, hinter dem Barranco rechts ins Dorf hinein
      abzweig: 1039.9,
      einmuendung: 4059.8,
      belag: 'schotter',
      sperreAbzweig: 'band', sperreEinmuendung: 'band',
      wald: { vor: 0, nach: 0, innenVorNach: 0, steinAnteil: 1,
        innen: { abstand: [12, 14], gruppe: [1, 2], schritt: [4, 6], luecke: [40, 80], zweiteReihe: 0, zweiteAbstand: [14, 16] },
        aussen: { abstand: [13, 18], gruppe: [1, 2], schritt: [4, 6], luecke: [50, 90], zweiteReihe: 0, zweiteAbstand: [16, 20] } },
      stummelAbzweig: { kurve: 70, radius: 50, seitenschutz: 'zaun', hoeheAngleichen: [26, 46], sichtschutz: 0 },
      stummelEinmuendung: { kurve: 70, radius: 55, seitenschutz: 'zaun', hoeheAngleichen: [26, 46], sichtschutz: 0 },
    },
    {
      name: 'Minenweg',        // am Ende der Rambla links ab auf den Tafelberg, nach der Abfahrt links auf die Zielstrasse
      abzweig: 5079.7,
      einmuendung: 7001,
      belag: 'schotter',
      sperreAbzweig: 'reifen', sperreEinmuendung: 'band',
      wald: { vor: 0, nach: 0, innenVorNach: 0, steinAnteil: 1,
        innen: { abstand: [12, 14], gruppe: [1, 2], schritt: [4, 6], luecke: [40, 80], zweiteReihe: 0, zweiteAbstand: [14, 16] },
        aussen: { abstand: [13, 18], gruppe: [1, 2], schritt: [4, 6], luecke: [50, 90], zweiteReihe: 0, zweiteAbstand: [16, 20] } },
      stummelAbzweig: { kurve: 70, radius: 50, seitenschutz: 'zaun', hoeheAngleichen: [26, 46], sichtschutz: 0 },
      stummelEinmuendung: { kurve: -70, radius: 55, seitenschutz: 'zaun', hoeheAngleichen: [26, 46], sichtschutz: 0 },
    },
  ],

  // --- Umgebung: trockener, heisser Tag ---
  umgebung: {
    farben: {
      himmelOben: '#1450b8',     // tiefblauer Himmel ...
      himmelMitte: '#7fb2de',    // ... darunter helles Blau, erst am Horizont staubig
      dunst: '#ecd9b4',          // heller, staubiger Horizont (= Nebelfarbe)
      gras: '#c9955a',           // Sand
      grasDunkel: '#b47c46',
      fels: '#a9552f',           // roter Fels
      felsDunkel: '#7c3b24',
      erde: '#a5623a',
      bankett: '#a8794a',
      asphalt: '#5d5a58',        // ausgebleichter Asphalt
      mittellinie: '#d8cfb4',
      schotter: '#dcc49a',       // heller Kalkschotter (hebt sich vom Sand ab)
      schotterSpur: '#b99c70',
      wiesenweg: '#b08a5c',
      wiesenwegSpur: '#94704a',
      wiesenwegGras: '#c9955a',
      bergFels: '#a8603c',       // Tafelberge am Horizont
      bergFuss: '#c08a56',
      schnee: '#e8d2a4',
    },
    licht: {
      sonneStaerke: 2.7, sonneFarbe: '#fff0d2', sonneRichtung: [0.35, 0.82, 0.45], // hoch im Süden
      umgebungStaerke: 1.15, umgebungFarbe: '#d2cdd0',
    },
    nebel: { start: 180, ende: 3600, maxDichte: 0.42, bergDunst: 0.24, bergDunstUnten: 0.2 },
    berge: { form: 'tafel', anzahl: 17, abstand: [1500, 2300], hoehe: [170, 340], bezugsAbstand: 3300, schneeAb: 2, fussBis: 0.5 }, // Tafelberge am Horizont
    fernwald: { baeume: false, faerben: false, waldFarbe: '#a9793f', waldDunkel: '#8f6434', wiesenFarbe: '#c9955a', geroellFarbe: '#a5623a' },
    gelaende: { huegelHoehe: 4, grundWeite: 240, wandBerg: 0, talTiefe: 0, randAnstiegAb: 350, randAnstiegBis: 1000, randHoehe: 50 },
    landschaft: [],
    boeschung: { schulter: 2.5, steigung: 0.3, weich: 4, reichweite: 40 },
  },
  schatten: { sonne: 142, laenge: 0.7, dunkelheit: 0.6, farbe: '#3a1c14' },

  // --- Tageszeiten (js/tageszeit.js): nur Aussehen. heute = Zeit des Looks oben
  tageszeiten: {
    heute: 'tag',
    // MORGEN: kühle Schatten, die Sonne steigt rosa und golden über die Tafelberge
    morgen: {
      farben: { himmelOben: '#5a86c8', himmelMitte: '#e6c6b8', himmelGlut: '#ffe2ac', dunst: '#eccfb8', bergFels: '#a06a58', bergFuss: '#b48a70', schnee: '#ecc8a4' },
      licht: { sonneStaerke: 2.0, sonneFarbe: '#ffdcb0', sonneRichtung: [0.937, 0.242, 0.251], umgebungStaerke: 1.35, umgebungFarbe: '#b0b8e4' },
      nebel: { start: 90, ende: 2600, maxDichte: 0.52, bergDunst: 0.36, bergDunstUnten: 0.24 },
      schatten: { sonne: 105, laenge: 2.4, dunkelheit: 0.5, farbe: '#2e2238' },
      ton: { gelaende: [0.96, 0.9, 0.98], cockpit: [0.8, 0.78, 0.84] },
    },
    // ABEND: alles glüht, der Fels ist fast rot, lange violette Schatten
    abend: {
      farben: { himmelOben: '#38347e', himmelMitte: '#d8604e', himmelGlut: '#ffc04a', dunst: '#ee8a52', bergFels: '#b84a2a', bergFuss: '#8c3c34', schnee: '#ff9a54' },
      licht: { sonneStaerke: 3.0, sonneFarbe: '#ff8636', sonneRichtung: [-0.966, 0.2, 0.136], umgebungStaerke: 1.0, umgebungFarbe: '#a884c4' },
      nebel: { start: 110, ende: 2800, maxDichte: 0.5, bergDunst: 0.22, bergDunstUnten: 0.24 },
      berge: { glut: { farbe: '#ff5a24', ab: [0.2, 0.9], staerke: 0.55, hell: 1.35 }, licht: [1.15, 0.9] },
      schatten: { sonne: 262, laenge: 2.8, dunkelheit: 0.62, farbe: '#2c1430' },
      ton: { gelaende: [1.08, 0.88, 0.86], cockpit: [0.7, 0.52, 0.5], uhren: [1, 0.92, 0.85] },
    },
    // NACHT: klare Wüstennacht, der Mond im Süden, unendlich viele Sterne
    nacht: {
      farben: { himmelOben: '#070d26', himmelMitte: '#141c42', himmelGlut: '#3a4a80', dunst: '#262c50', bergFels: '#2c2a44', bergFuss: '#1e2036', schnee: '#3c3a54' },
      licht: { sonneStaerke: 0.24, sonneFarbe: '#9cb4ff', sonneRichtung: [-0.308, 0.436, 0.846], umgebungStaerke: 0.2, umgebungFarbe: '#6a80dc' },
      nebel: { start: 80, ende: 2200, maxDichte: 0.46, bergDunst: 0.1, bergDunstUnten: 0.22 },
      schatten: { sonne: 200, laenge: 1.4, dunkelheit: 0.3, farbe: '#02040c' },
      ton: { ohneLicht: [0.9, 0.95, 1.05], cockpit: [0.017, 0.02, 0.032], uhren: [1, 1, 1], trip: [0.02, 0.02, 0.02] },
      himmel: { sterne: 1.25 },
    },
  },

  // --- Natur ---
  natur: {
    sprites: { tannenProKm: 1000, laubProKm: 1100, steineProKm: 900, tannenHoehe: [2.4, 5.4], laubHoehe: [3.8, 6.2], // Kakteen, Olivenbäume, Steine
      mindestAbstand: 11.5, waldAbstand: 11.5, einzelNah: 0.4, einzelFern: 0.12 },
    buesche: { an: false, blueten: 0, beeren: 0 },
    unterholz: { randSchritt: [3, 7], randLat: [6.6, 14], waldProKm: 1300, waldLat: [12, 80] }, // Sträucher, Gras, Agaven: dicht am Rand, locker weiter weg
    kuehe: { anzahl: 0, einzeln: 0, anteilTal: 1, alpAb: 999, alpBreite: [20, 40], passBei: 2000, zusatzHerden: [] }, // (keine Kühe)
    nebenwegWaldGruppen: [],
  },

  // --- Start und Ziel ---
  startZiel: {
    start: {
      form: { gerade: 80, kurve: -40, radius: 60, rest: 50, kuppe: 0.5, abfall: 0.04, seitenschutz: 'zaun', sichtschutz: 0, sichtschutzSeed: 1631 },
      sperreBei: 34, sperreBogen: 1.6, sperreUeber: 0.3, sperreArt: 'band',
    },
    ziel: {
      form: { gerade: 170, kurve: 40, radius: 60, rest: 55, kuppe: 0.5, abfall: 0.04, seitenschutz: 'zaun', sichtschutz: 0, sichtschutzSeed: 1632 },
      sperreBei: 150, sperreBogen: 2.0, sperreUeber: 0.3, sperreArt: 'reifen',
    },
    landschaft: { gruppen: [], proGruppe: [1, 3], gruppeRadius: 6, laubAnteil: 0.5, strasse: 12, buesche: 0, buschLat: [8, 30] },
  },

  // --- Leben an der Strecke (M16b: Dorf, Tiere, Windmühlen) ---
  leben: {
    an: true,
    sichtweite: 600, abstandStrasse: 7, pufferNichtSchneiden: 20, pufferSchneiden: 50, innenRadius: 130, innenVorNach: 20, innenBreite: 60,
    zaeune: [], torAlle: [24, 40], tor: [4, 5.5],
    kuehe: { herdenAbstand: 30, herden: [] },
    wiesenweg: {
      holzstapel: false, stege: [], boote: [], briefkaesten: [], heurollen: [], holzstapelOrte: [], holzzaeune: [],
      haeuser: [ // Fincas und Ruinen (js/leben.js)
        { s: 430, seite: 1, lat: 36, drehung: 12, laenge: 11, tiefe: 7, hoehe: 3.2, typ: 'finca' }, { s: 815, seite: -1, lat: 30, drehung: -18, laenge: 9, tiefe: 6, hoehe: 3, typ: 'ruine' },
        { s: 1335, seite: 1, lat: 32, drehung: 8, laenge: 10, tiefe: 7, hoehe: 3.2, typ: 'finca' }, { s: 2040, seite: 1, lat: 30, drehung: 20, laenge: 8, tiefe: 6, hoehe: 3, typ: 'ruine' },
        { s: 2640, seite: -1, lat: 34, drehung: -10, laenge: 11, tiefe: 7, hoehe: 3.2, typ: 'ruine' },
        // das weisse Dorf (M16b): beide Seiten der Strasse, dazu eine zweite Reihe
        { s: 4091, seite: -1, lat: 12.6, drehung: 0, laenge: 10, tiefe: 7, hoehe: 3.4, typ: 'casa' }, { s: 4105, seite: -1, lat: 12.6, drehung: 0, laenge: 11, tiefe: 7, hoehe: 5.6, typ: 'casa' },
        { s: 4120, seite: -1, lat: 12.6, drehung: 0, laenge: 11, tiefe: 7, hoehe: 4.6, typ: 'casa' }, { s: 4099, seite: 1, lat: 12.8, drehung: 0, laenge: 11, tiefe: 7, hoehe: 5.6, typ: 'casa' },
        { s: 4114, seite: 1, lat: 12.8, drehung: 0, laenge: 11, tiefe: 7, hoehe: 3.4, typ: 'casa' }, { s: 4129, seite: 1, lat: 12.8, drehung: 0, laenge: 12, tiefe: 7, hoehe: 5.8, typ: 'casa' },
        { s: 4143, seite: 1, lat: 12.8, drehung: 0, laenge: 9, tiefe: 7, hoehe: 3.4, typ: 'casa' }, { s: 4229, seite: -1, lat: 12.8, drehung: 0, laenge: 11, tiefe: 7, hoehe: 5.6, typ: 'casa' },
        { s: 4243, seite: -1, lat: 12.8, drehung: 0, laenge: 10, tiefe: 7, hoehe: 3.4, typ: 'casa' }, { s: 4257, seite: -1, lat: 12.8, drehung: 0, laenge: 11, tiefe: 7, hoehe: 5.4, typ: 'casa' },
        { s: 4272, seite: -1, lat: 12.8, drehung: 0, laenge: 11, tiefe: 7, hoehe: 3.4, typ: 'casa' }, { s: 4231, seite: 1, lat: 12.8, drehung: 0, laenge: 12, tiefe: 7, hoehe: 3.4, typ: 'casa' },
        { s: 4246, seite: 1, lat: 12.8, drehung: 0, laenge: 11, tiefe: 7, hoehe: 5.8, typ: 'casa' }, { s: 4261, seite: 1, lat: 12.8, drehung: 0, laenge: 11, tiefe: 7, hoehe: 4.6, typ: 'casa' },
        { s: 4276, seite: 1, lat: 12.8, drehung: 0, laenge: 10, tiefe: 7, hoehe: 3.4, typ: 'casa' }, { s: 4100, seite: -1, lat: 25, drehung: 8, laenge: 10, tiefe: 7, hoehe: 5.6, typ: 'casa' },
        { s: 4112, seite: 1, lat: 26, drehung: -6, laenge: 11, tiefe: 7, hoehe: 5.6, typ: 'casa' }, { s: 4236, seite: -1, lat: 26, drehung: 5, laenge: 12, tiefe: 7, hoehe: 5.8, typ: 'casa' },
        { s: 4252, seite: 1, lat: 27, drehung: -9, laenge: 11, tiefe: 7, hoehe: 5.6, typ: 'casa' }, { s: 4136, seite: 1, lat: 27, drehung: 12, laenge: 10, tiefe: 7, hoehe: 3.4, typ: 'casa' },
        { s: 4312, seite: -1, lat: 30, drehung: 10, laenge: 9, tiefe: 6, hoehe: 3, typ: 'ruine' },
        { s: 5670, seite: -1, lat: 32, drehung: -14, laenge: 9, tiefe: 6, hoehe: 3, typ: 'ruine' }, { s: 6480, seite: -1, lat: 30, drehung: 10, laenge: 10, tiefe: 6.5, hoehe: 3, typ: 'ruine' },
        { s: 7090, seite: -1, lat: 34, drehung: -8, laenge: 11, tiefe: 7, hoehe: 3.2, typ: 'finca' },
      ],
      parkwagen: [{ s: 452, seite: 1, lat: 26, drehung: 70, farbe: '#c8c0a8' }, { s: 4078, seite: -1, lat: 10, drehung: 5, farbe: '#4a6a8c' }, { s: 4290, seite: 1, lat: 10.5, drehung: -4, farbe: '#b8452e' }],
      findlinge: [
        [101, 1, 14.1, 1.4], [160, 1, 14.1, 1.1], [279, 1, 23.2, 0.9], [349, 1, 19.4, 0.9], [440, -1, 23.7, 1.4], [504, -1, 20.7, 1.1], [601, -1, 18.3, 0.9],
        [674, 1, 16.0, 1.2], [827, -1, 13.0, 0.8], [934, -1, 21.4, 1.7], [1005, -1, 18.7, 0.7], [1111, 1, 22.7, 1.4], [1199, -1, 15.0, 1.2], 
        [1465, 1, 17.0, 1.1], [1554, -1, 14.2, 1.1], [1765, -1, 13.8, 1.0], [1850, -1, 20.3, 0.7],
        [1952, 1, 16.4, 1.9], [2047, 1, 20.8, 1.4], [2135, 1, 13.4, 1.0], [2215, -1, 16.3, 0.8], [2313, -1, 14.4, 0.9], [2364, -1, 21.6, 1.7], [2487, 1, 22.1, 1.7],
        [2532, -1, 20.2, 1.6], [2619, -1, 16.4, 1.4], [2708, -1, 18.8, 0.8], [2830, -1, 17.9, 1.1], [2901, 1, 16.8, 1.2], [2987, 1, 15.4, 1.5], [3062, -1, 20.4, 1.2],
        [3151, 1, 17.4, 1.6], [3238, -1, 23.6, 1.3], [3292, -1, 19.2, 1.7], [3415, -1, 12.7, 1.0], [3481, 1, 19.7, 1.9], [3675, 1, 13.8, 1.0],
        [3812, -1, 19.7, 1.5], [3886, -1, 12.8, 0.8], [4009, 1, 23.5, 1.2], 
        [4332, -1, 14.0, 0.8], [4432, 1, 16.6, 1.4], [4510, 1, 15.1, 1.1], [4585, -1, 21.1, 0.8], [4773, -1, 16.0, 1.0], [4864, -1, 17.9, 0.9],
        [4948, 1, 21.5, 1.2], [5039, -1, 21.0, 1.1], [5088, 1, 18.6, 1.0], [5183, 1, 15.4, 0.9], [5281, 1, 15.6, 1.5], [5334, -1, 16.4, 1.6], [5423, -1, 12.6, 1.8],
        [5510, -1, 17.7, 1.8], [5686, 1, 19.0, 1.4], [5795, 1, 21.0, 0.9],
        [6230, 1, 22.7, 1.2], [6285, 1, 15.5, 1.4], [6357, 1, 17.2, 1.1], [6462, 1, 15.0, 0.9], [6520, -1, 20.9, 1.5], [6630, -1, 18.5, 0.9],
        [6690, -1, 12.8, 1.2], [6797, -1, 19.8, 0.8], [7058, -1, 16.4, 0.9], [7129, 1, 14.0, 1.4], [7226, 1, 21.1, 1.9],
        [7309, -1, 23.0, 0.8],
      ],
    },
    fans: {
      abstand: 7.2, gruppe: [3, 7], gruppeLaenge: 6, radius: 0.35, dicht: 0.75, blickStreuung: 0.6,
      posen: [0.2, 0.16, 0.14, 0.22, 0.08, 0.1, 0.1], kinder: 0.1,
      spots: [
        { name: 'dorf', s: [4158, 4200], seite: 1, lat: [8.6, 15], anzahl: 34, blickS: 4175, band: [[4155, 4204, 7.9]], banner: [[4187, 9.8, 'vamos']], fahnen: [[4157, 13, 'motiv'], [4203, 12, 'motiv']], stuehle: 3 },
        { name: 'plaza', s: [4156, 4202], seite: -1, lat: [8.6, 13], anzahl: 30, blickS: 4175, band: [[4153, 4204, 7.9]], banner: [[4166, 9.8, 'fiesta']], fahnen: [[4203, 12, 'motiv']], stuehle: 0 },
        { name: 'riese', s: [2930, 2964], seite: 1, lat: [9, 15], anzahl: 22, blickS: 3020, band: [[2926, 2968, 8]], banner: [[2947, 10, 'salto']], fahnen: [[2932, 13, 'motiv'], [2960, 14, 'motiv']], stuehle: 2 },
        { name: 'abzweig', s: [5090, 5120], seite: 1, lat: [11, 16], anzahl: 14, blickS: 5080, band: [[5086, 5124, 10]], banner: [], fahnen: [[5106, 13.5, 'motiv']], stuehle: 1 },
      ],
    },
    wracks: [],
    kreisRadius: 0.92, postenJacken: ['#ff6a10', '#e2f02a'], postenFahne: '#f4d21a',
    rauch: { anzahl: 6, leben: 5, steigen: 0.5, groesse: [0.5, 1.9], dichte: 0.38, farbe: '#a9a7a2', wind: [0.35, 0.15] },
  },

  // --- Beschriftungen (erfundene Namen) ---
  beschriftung: {
    banner: { vamos: ['VAMOS!', '#c8202a', '#f4c21c'], fiesta: ['FIESTA!', '#f4c21c', '#1c56a8'], salto: ['GRAN SALTO', '#f4c21c', '#8a1a1a'] },
    wegweiser: ['LA SECA 2 KM', 'MINA 4 KM', 'SIERRA 7 KM'],
    sponsoren: [['OLIVARO', '#4f6a24', '#f4e8c4'], ['SOLBRISA', '#e08a1c', '#2a1810'], ['AUDAN', '#c8202a', '#f2f0e8'], ['CACTUMAR', '#1f7a6a', '#f4e8c4']],
  },

  // --- Umgebungsklang ---
  klang: {
    publikumOrte: { start: { staerke: 1.0, von: -70, bis: 70 }, ziel: { staerke: 1.0, von: -70, bis: 350 }, dorf: { staerke: 0.9 }, plaza: { staerke: 0.9 }, riese: { staerke: 0.8 }, abzweig: { staerke: 0.6 } },
    boeenAbschnitt: null,
  },

  abkuerzung: { immerSperren: [], immerFrei: [], sperrThemen: {} },

  // --- Von Werkzeugen erzeugt – bitte nicht von Hand ändern ---
  erzeugt: {
    // <erzeugt abkuerzungen>
    // Automatisch erzeugt von tools/abkuerzungen.mjs – bitte nicht von Hand ändern.
    // Neu erzeugen (z. B. nach Änderungen an Strecke, Gelände, Bäumen oder an
    // "abkuerzung" in config.js):
    //   node tools/abkuerzungen.mjs
    //
    // sperren: wo Abkürzungs-Sperren stehen. s = Streckenmeter, seite = +1 rechts / -1 links
    //   (Kurveninnenseite), von/bis = Abstand zur Strassenmitte (Meter). Wie die Sperren
    //   aussehen, steht in config.js unter "sperren".
    // Seit Meilenstein 1.2 wird nur ein Teil der Kurven gesperrt (config.js: abkuerzung.sperrQuote,
    // immerSperren, immerFrei, pflichtGewinn, pflichtZeit). Für die Pace-Notes (Meilenstein 4):
    // nichtSchneiden: gesperrte Kurven (Sperren stehen) -> Pace-Note "nicht schneiden".
    // schneiden: freie Kurven ohne Sperren, in denen Schneiden etwas bringt (Gewinn mindestens
    //   minGewinn Meter Weg gegenüber der Strassenmitte) -> Pace-Note "schneiden".
    //   sVon/sBis = Streckenmeter, seite = Kurveninnenseite, gewinn = gesparte Meter.
    abkuerzungen: {
      streckenLaenge: 7481.82,
      minGewinn: 3,
      sperren: [
      ],
      nichtSchneiden: [
      ],
      schneiden: [
      ],
    },
    // </erzeugt>
    // <erzeugt kurvenTempo>
    // Automatisch erzeugt von tools/pacenotes-test.mjs --schreiben – bitte nicht von Hand ändern.
    // Neu erzeugen nach Änderungen an Strecke, Belägen oder Fahrphysik: node tools/pacenotes-test.mjs --schreiben
    //
    // Grenztempo jeder Kurve (km/h), gemessen mit der echten Fahrphysik: Der Testfahrer hält ein festes Tempo
    // und folgt der Strassenmitte; das grösste Tempo, bei dem er ohne Aufprall und höchstens 1 m auf dem
    // Bankett durchkommt. Gilt für den Belag der Kurve (Schotter, Wiesenweg). kmh: null = Vollgas (die Kurve
    // bremst nicht). von/bis = Streckenmeter (so findet js/pacenotes.js die Kurve wieder).
    // Daraus macht js/pacenotes.js die Stufe 1-6 (Grenzen: config.js, pacenotes.stufenGrenzen).
    kurvenTempo: {
      kurven: [
        { von: 1026, bis: 1101, kmh: 76.8 }, // links 64°, Radius 33 m, schotter
        { von: 1154, bis: 1234, kmh: 95.1 }, // rechts 45°, Radius 63 m, schotter
        { von: 1258, bis: 1391, kmh: 96.9 }, // links 65°, Radius 72 m, schotter
        { von: 1590, bis: 1792, kmh: 110.1 }, // rechts 81°, Radius 108 m, schotter
        { von: 1822, bis: 1953, kmh: 120.9 }, // links 40°, Radius 130 m, schotter
        { von: 2046, bis: 2253, kmh: 136.7 }, // rechts 55°, Radius 167 m, schotter
        { von: 3331, bis: 3412, kmh: 46 }, // rechts 155°, Radius 16 m, schotter, Kehre
        { von: 3462, bis: 3537, kmh: 53.5 }, // links 106°, Radius 17 m, schotter
        { von: 3565, bis: 3630, kmh: 62.1 }, // rechts 74°, Radius 23 m, schotter
        { von: 3654, bis: 3728, kmh: 44.2 }, // links 158°, Radius 16 m, schotter, Kehre
        { von: 3792, bis: 3871, kmh: 63.5 }, // rechts 85°, Radius 24 m, schotter
        { von: 3903, bis: 3987, kmh: 96.9 }, // rechts 41°, Radius 74 m, schotter
        { von: 4020, bis: 4073, kmh: 75.7 }, // rechts 51°, Radius 29 m, schotter
        { von: 5066, bis: 5155, kmh: 76.1 }, // links 75°, Radius 33 m, schotter
        { von: 5371, bis: 5515, kmh: 113.4 }, // rechts 57°, Radius 91 m, schotter
        { von: 5521, bis: 5618, kmh: 96.2 }, // links 42°, Radius 72 m, schotter
        { von: 5823, bis: 5944, kmh: 77.5 }, // rechts 93°, Radius 49 m, schotter
        { von: 6046, bis: 6151, kmh: 63.5 }, // links 115°, Radius 30 m, schotter
        { von: 6199, bis: 6372, kmh: 126.3 }, // rechts 50°, Radius 143 m, schotter
        { von: 6812, bis: 6922, kmh: 89.7 }, // rechts 63°, Radius 63 m, schotter
        { von: 6962, bis: 7015, kmh: 75.7 }, // links 52°, Radius 29 m, schotter
      ],
    },
    // </erzeugt>
  },
};
