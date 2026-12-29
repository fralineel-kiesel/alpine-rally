// Strecke "Sierra Seca" (seit M16a) – reine Daten, Format: docs/strecken-format.md
// Spanische Halbwüste, schnell und weit: Landstrasse (Asphalt) ins Hügelland, Olivenhain, Hochebene mit der längsten Geraden und dem
// Riesensprung, enge Kehren hinunter in den Barranco, Dorfstrasse und Rambla (Asphalt), Tafelberg mit zwei Sprüngen, schnelle Abfahrt, Ziel.
// Neben der Strasse liegt Tiefsand. Der Verlauf kommt aus tools/sierra-entwurf.mjs: dort ändern, nicht hier.

export default {
  format: 1,
  id: 'sierra',
  etappe: 'sierra',            // Kennung für Bestzeiten und letzten Lauf – nie ändern (sonst sind die Bestzeiten weg)
  name: { de: 'SIERRA SECA', en: 'SIERRA SECA' },
  beschreibung: { de: 'SCHOTTER, ASPHALT, TIEFSAND', en: 'GRAVEL, TARMAC, DEEP SAND' },
  untergrundInfo: { de: 'SCHOTTER UND ASPHALT', en: 'GRAVEL AND TARMAC' },
  wetter: 'sandsturm',         // statt Regen kommt hier ein Sandsturm (js/wetter.js)
  laenge: 7401.764790265196,               // Meter (Kontrolle: das Spiel rechnet nach, mehr als 0.5 m daneben = Fehlerseite)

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

  // --- Sprünge (docs/strecken-format.md "Sprünge"): drei bis vier mittlere und der Riesensprung nach der langen Geraden ---
  sprung: [
    { s: 1400, name: 'OLIVENKUPPE', von: 1312, bis: 1510, kante: 1400, landeVon: 1405, landeBis: 1450, staerke: 1.0,
      form: { anlauf: 35, rampe: 0.07, kante: 3, gefaelle: 0.06, auslauf: 30, weich: 15 } },
    { s: 2900, name: 'RIESENSPRUNG', von: 2630, bis: 3090, kante: 2900, landeVon: 2906, landeBis: 3005, staerke: 1.0,
      form: { anlauf: 60, rampe: 0.11, kante: 4, gefaelle: 0.07, auslauf: 35, weich: 20 } },
    { s: 5185, name: 'MINENKUPPE', von: 5072, bis: 5294, kante: 5185, landeVon: 5190, landeBis: 5235, staerke: 1.0,
      form: { anlauf: 35, rampe: 0.08, kante: 3, gefaelle: 0.07, auslauf: 25, weich: 15 } },
    { s: 5625, name: 'TAFELKUPPE', von: 5534, bis: 5720, kante: 5625, landeVon: 5630, landeBis: 5670, staerke: 1.0,
      form: { anlauf: 35, rampe: 0.06, kante: 3, gefaelle: 0.05, auslauf: 25, weich: 15 } },
    { s: 6510, name: 'TALSPRUNG', von: 6400, bis: 6635, kante: 6510, landeVon: 6515, landeBis: 6570, staerke: 1.0,
      form: { anlauf: 40, rampe: 0.05, kante: 3, gefaelle: 0.045, auslauf: 35, weich: 15 } },
  ],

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
    [65.1, -376.5, 2.25],
    // gerade 570 m
    [79.3, -396.8, 2.59],
    [93.5, -417.1, 2.96],
    [107.7, -437.4, 3.33],
    [122.0, -457.7, 3.70],
    [136.2, -478.0, 4.07],
    [150.4, -498.3, 4.44],
    [164.6, -518.6, 4.82],
    [178.8, -538.9, 5.19],
    [193.0, -559.2, 5.56],
    [207.3, -579.5, 5.93],
    [221.5, -599.8, 6.30],
    [235.7, -620.1, 6.67],
    [249.9, -640.4, 7.05],
    [264.1, -660.7, 7.42],
    [278.3, -681.0, 7.79],
    [292.5, -701.3, 8.16],
    [306.8, -721.6, 8.53],
    [321.0, -741.9, 8.90],
    [335.2, -762.2, 9.28],
    [349.4, -782.5, 9.65],
    [363.6, -802.8, 10.02],
    [377.8, -823.1, 10.39],
    [392.0, -843.4, 10.72],

    'Olivenhain',
    // Kurve links 60°, Radius 45 m
    [400.0, -865.3, 11.01],
    [396.0, -888.2, 11.40],
    // gerade 80 m
    [384.7, -912.4, 12.04],
    [373.4, -936.6, 12.84],
    [362.2, -960.7, 13.80],
    // Kurve rechts 50°, Radius 90 m
    [354.7, -985.7, 14.95],
    [354.7, -1011.8, 16.24],
    [362.2, -1036.8, 17.47],
    // Kurve links 70°, Radius 110 m
    [370.4, -1062.3, 18.62],
    [372.3, -1089.1, 19.70],
    [367.7, -1115.5, 20.78],
    [356.8, -1140.0, 21.83],
    [340.2, -1161.1, 22.67],
    // gerade 220 m
    [323.0, -1178.4, 23.12],
    [305.7, -1195.6, 23.39],
    [288.4, -1212.9, 23.63],
    [271.1, -1230.2, 23.88],
    [253.8, -1247.5, 24.12],
    [236.5, -1264.8, 24.37],
    [219.3, -1282.1, 24.61],
    [202.0, -1299.4, 24.91],
    [184.7, -1316.6, 25.54],
    // Kurve rechts 80°, Radius 130 m
    [168.3, -1336.7, 26.73],
    [156.2, -1359.6, 28.26],
    [148.9, -1384.4, 29.82],
    [146.6, -1410.2, 31.37],
    [149.5, -1435.9, 32.93],
    [157.5, -1460.6, 34.50],
    [170.1, -1483.1, 36.21],
    // gerade 50 m
    [184.5, -1503.6, 38.06],
    [198.8, -1524.1, 40.05],
    // Kurve links 40°, Radius 160 m
    [212.7, -1548.2, 42.28],
    [222.3, -1574.4, 44.52],
    [227.1, -1601.9, 46.75],
    [227.1, -1629.8, 48.90],

    'Hochebene',
    // gerade 90 m
    [225.2, -1652.2, 50.55],
    [223.2, -1674.6, 52.13],
    [221.2, -1697.0, 53.66],
    [219.3, -1719.5, 54.95],
    // Kurve rechts 60°, Radius 220 m
    [218.5, -1745.0, 56.01],
    [220.8, -1770.5, 56.81],
    [225.9, -1795.6, 57.58],
    [234.0, -1819.9, 58.35],
    [244.8, -1843.0, 59.12],
    [258.2, -1864.8, 59.88],
    [274.1, -1884.9, 60.65],
    [292.2, -1903.0, 61.39],
    [312.3, -1918.9, 61.93],
    // gerade 540 m
    [332.4, -1932.9, 62.15],
    [352.5, -1947.0, 62.17],
    [372.6, -1961.1, 62.17],
    [392.7, -1975.2, 62.17],
    [412.8, -1989.2, 62.17],
    [432.9, -2003.3, 62.17],
    [453.0, -2017.4, 62.17],
    [473.1, -2031.5, 62.17],
    [493.2, -2045.6, 62.17],
    [513.3, -2059.6, 62.17],
    [533.4, -2073.7, 62.17],
    [553.5, -2087.8, 62.17],
    [573.6, -2101.9, 62.17],
    [593.7, -2116.0, 62.17],
    [613.8, -2130.0, 62.17],
    [634.0, -2144.1, 62.17],
    [654.1, -2158.2, 62.17],
    [674.2, -2172.3, 62.17],
    [694.3, -2186.3, 62.17],
    [714.4, -2200.4, 62.17],
    [734.5, -2214.5, 62.15],
    [754.6, -2228.6, 61.96],
    // gerade 540 m
    [774.7, -2242.7, 61.52],
    [794.8, -2256.7, 60.93],
    [814.9, -2270.8, 60.31],
    [835.0, -2284.9, 59.70],
    [855.1, -2299.0, 59.09],
    [875.2, -2313.1, 58.47],
    [895.3, -2327.1, 57.86],
    [915.4, -2341.2, 57.25],
    [935.6, -2355.3, 56.63],
    [955.7, -2369.4, 56.02],
    [975.8, -2383.4, 55.41],
    [995.9, -2397.5, 54.79],
    [1016.0, -2411.6, 54.18],
    [1036.1, -2425.7, 53.56],
    [1056.2, -2439.8, 52.95],
    [1076.3, -2453.8, 52.34],
    [1096.4, -2467.9, 51.72],
    [1116.5, -2482.0, 51.11],
    [1136.6, -2496.1, 50.50],
    [1156.7, -2510.2, 49.88],
    [1176.8, -2524.2, 49.27],
    [1196.9, -2538.3, 48.70],

    'Barranco',
    // Kurve rechts 150°, Radius 20 m
    [1213.6, -2541.2, 48.31],
    [1226.5, -2530.4, 47.83],
    [1226.5, -2513.5, 47.09],
    // gerade 80 m
    [1215.3, -2489.3, 45.39],
    [1204.0, -2465.1, 43.32],
    [1192.7, -2441.0, 41.51],
    // Kurve links 100°, Radius 25 m
    [1192.7, -2419.8, 40.30],
    [1208.9, -2406.3, 39.02],
    // gerade 60 m
    [1237.9, -2398.5, 36.72],
    [1266.9, -2390.7, 34.36],
    // Kurve rechts 70°, Radius 30 m
    [1282.1, -2381.0, 33.17],
    [1289.0, -2364.4, 32.09],
    // gerade 50 m
    [1291.2, -2339.5, 30.61],
    [1293.3, -2314.6, 29.33],
    // Kurve links 155°, Radius 18 m
    [1298.3, -2303.7, 28.87],
    [1308.9, -2298.3, 28.48],
    [1320.6, -2300.7, 28.11],
    [1328.2, -2310.0, 27.69],
    // gerade 90 m
    [1335.9, -2331.1, 26.69],
    [1343.6, -2352.3, 25.49],
    [1351.3, -2373.4, 24.24],
    [1359.0, -2394.5, 22.97],
    // Kurve rechts 80°, Radius 35 m
    [1374.4, -2412.9, 21.51],
    [1397.9, -2417.0, 19.81],
    // gerade 60 m
    [1427.5, -2411.8, 17.35],
    [1457.0, -2406.6, 14.91],
    // Kurve rechts 40°, Radius 90 m
    [1477.0, -2400.6, 13.46],
    [1495.1, -2390.2, 12.22],
    [1510.3, -2375.8, 11.25],
    // gerade 42 m
    [1523.8, -2359.8, 10.57],
    [1537.3, -2343.7, 10.19],
    // gerade 8 m
    [1542.5, -2337.5, 10.10],

    'Dorf',
    // Kurve rechts 50°, Radius 38 m
    [1550.1, -2322.9, 9.98],
    [1550.8, -2306.5, 9.94],
    // gerade 250 m
    [1546.5, -2281.9, 9.94],
    [1542.1, -2257.3, 9.94],
    [1537.8, -2232.7, 9.94],
    [1533.4, -2208.0, 9.94],
    [1529.1, -2183.4, 9.94],
    [1524.8, -2158.8, 9.94],
    [1520.4, -2134.2, 9.94],
    [1516.1, -2109.6, 9.94],
    [1511.7, -2084.9, 9.94],
    [1507.4, -2060.3, 9.94],
    // Kurve rechts 35°, Radius 360 m
    [1502.3, -2036.4, 9.94],
    [1495.7, -2012.9, 9.94],
    [1487.4, -1989.9, 9.94],
    [1477.6, -1967.5, 9.94],
    [1466.4, -1945.9, 9.94],
    [1453.6, -1925.0, 9.94],
    [1439.5, -1905.1, 9.94],
    [1424.1, -1886.1, 9.94],
    [1407.4, -1868.3, 9.94],

    'Rambla',
    // gerade 550 m
    [1389.7, -1850.6, 9.94],
    [1372.1, -1832.9, 9.94],
    [1354.4, -1815.2, 9.94],
    [1336.7, -1797.6, 9.94],
    [1319.0, -1779.9, 9.94],
    [1301.3, -1762.2, 9.94],
    [1283.7, -1744.5, 9.94],
    [1266.0, -1726.8, 9.94],
    [1248.3, -1709.2, 9.94],
    [1230.6, -1691.5, 9.94],
    [1213.0, -1673.8, 9.94],
    [1195.3, -1656.1, 9.94],
    [1177.6, -1638.5, 9.94],
    [1159.9, -1620.8, 9.94],
    [1142.2, -1603.1, 9.94],
    [1124.6, -1585.4, 9.94],
    [1106.9, -1567.7, 9.94],
    [1089.2, -1550.1, 9.94],
    [1071.5, -1532.4, 9.94],
    [1053.9, -1514.7, 9.94],
    [1036.2, -1497.0, 9.95],
    [1018.5, -1479.4, 10.03],

    'Tafelberg',
    // Kurve links 70°, Radius 50 m
    [1004.6, -1452.7, 10.26],
    [1008.5, -1422.9, 10.64],
    // gerade 240 m
    [1018.7, -1401.1, 11.05],
    [1028.8, -1379.4, 11.53],
    [1039.0, -1357.6, 12.01],
    [1049.1, -1335.9, 12.49],
    [1059.3, -1314.1, 12.97],
    [1069.4, -1292.4, 13.45],
    [1079.5, -1270.6, 13.93],
    [1089.7, -1248.9, 14.41],
    [1099.8, -1227.1, 14.93],
    [1110.0, -1205.4, 15.71],
    // Kurve rechts 60°, Radius 140 m
    [1118.3, -1182.4, 16.89],
    [1122.6, -1158.4, 18.33],
    [1122.6, -1134.0, 19.79],
    [1118.3, -1110.0, 21.26],
    [1110.0, -1087.0, 22.74],
    [1097.8, -1065.9, 24.28],
    // Kurve links 45°, Radius 100 m
    [1085.7, -1042.7, 26.04],
    [1080.1, -1017.2, 27.83],
    [1081.2, -991.2, 29.34],
    // gerade 230 m
    [1085.6, -966.0, 30.40],
    [1090.1, -940.8, 31.19],
    [1094.5, -915.7, 31.96],
    [1099.0, -890.5, 32.72],
    [1103.4, -865.3, 33.49],
    [1107.8, -840.2, 34.26],
    [1112.3, -815.0, 35.02],
    [1116.7, -789.8, 35.81],
    [1121.1, -764.7, 36.73],
    // Kurve rechts 90°, Radius 60 m
    [1120.6, -741.3, 37.77],
    [1111.2, -719.8, 38.93],
    [1094.3, -703.6, 40.08],
    [1072.5, -695.2, 41.04],
    // gerade 130 m
    [1046.9, -690.6, 41.78],
    [1021.3, -686.1, 42.32],
    [995.7, -681.6, 42.84],
    [970.1, -677.1, 43.35],
    [944.5, -672.6, 43.72],
    // Kurve links 110°, Radius 40 m
    [922.3, -660.6, 43.87],
    [911.7, -637.8, 43.86],
    [916.8, -613.2, 43.70],
    // gerade 70 m
    [928.4, -593.0, 43.38],
    [940.1, -572.8, 42.89],
    [951.8, -552.6, 42.20],
    // Kurve rechts 50°, Radius 180 m
    [963.2, -529.0, 41.11],
    [971.0, -504.1, 39.81],
    [975.2, -478.3, 38.51],
    [975.6, -452.1, 37.20],
    [972.2, -426.2, 35.89],
    [965.0, -401.0, 34.62],

    'Abfahrt',
    // gerade 460 m
    [956.3, -377.0, 33.43],
    [947.5, -353.0, 32.28],
    [938.8, -329.0, 31.13],
    [930.1, -304.9, 29.98],
    [921.3, -280.9, 28.83],
    [912.6, -256.9, 27.68],
    [903.8, -232.9, 26.53],
    [895.1, -208.9, 25.38],
    [886.4, -184.9, 24.23],
    [877.6, -160.9, 23.08],
    [868.9, -136.8, 21.93],
    [860.1, -112.8, 20.78],
    [851.4, -88.8, 19.63],
    [842.6, -64.8, 18.48],
    [833.9, -40.8, 17.33],
    [825.2, -16.8, 16.18],
    [816.4, 7.2, 15.03],
    [807.7, 31.3, 13.92],
    // Kurve rechts 60°, Radius 80 m
    [793.8, 55.3, 12.76],
    [772.5, 73.2, 11.66],
    [746.4, 82.7, 10.70],
    // gerade 52 m
    [720.8, 87.2, 10.04],
    [695.2, 91.7, 9.61],
    // gerade 8 m
    [687.3, 93.1, 9.52],

    'Ziel',
    // Kurve links 50°, Radius 38 m
    [672.1, 99.4, 9.40],
    [661.0, 111.5, 9.36],
    // gerade 480 m
    [648.4, 133.4, 9.36],
    [635.7, 155.3, 9.36],
    [623.1, 177.2, 9.36],
    [610.5, 199.0, 9.36],
    [597.8, 220.9, 9.36],
    [585.2, 242.8, 9.36],
    [572.6, 264.7, 9.36],
    [560.0, 286.5, 9.36],
    [547.3, 308.4, 9.36],
    [534.7, 330.3, 9.36],
    [522.1, 352.2, 9.36],
    [509.4, 374.1, 9.36],
    [496.8, 395.9, 9.36],
    [484.2, 417.8, 9.36],
    [471.5, 439.7, 9.36],
    [458.9, 461.6, 9.36],
    [446.3, 483.5, 9.36],
    [433.6, 505.3, 9.36],
    [421.0, 527.2, 9.36],
    // </punkte>
  ],

  strasse: { startBeiMeter: 25, zielVorEnde: 45, spawnBeiMeter: 10 },
  strassenrand: { ohneZaun: true, ohnePlanke: [[0, 7500, -1], [0, 7500, 1]], tiefsand: true }, // keine Leitplanken und Holzzäune: Trockenmauern und Sand
  checkpoints: [1725, 2520, 3680, 4790, 6092],

  // Trockenmauern (js/fangnetz.js, art 'mauer'): an den Innenseiten der engen Kurven und Kreuzungen und auf beiden Seiten im Barranco,
  // sonst lohnte es sich, quer durch den Sand abzukürzen (Kontrolle: tools/sand-abkuerzungen.mjs). Aussen an der
  // ersten Spitzkehre ist offen, an der zweiten steht die Mauer 5 m weiter weg: dort rutscht man zuerst in den Sand
  fangnetze: [
    { von: 890, bis: 1012, seite: -1, art: 'mauer', abstand: 2.4 },                                       // Abzweig Olivenweg
    { von: 3090, bis: 3398, seite: 1, art: 'mauer' }, { von: 3200, bis: 3262, seite: -1, art: 'mauer' }, // Ende der Hochebene, erste Spitzkehre
    { von: 3322, bis: 3584, seite: -1, art: 'mauer' }, { von: 3398, bis: 3584, seite: 1, art: 'mauer' }, // Barranco
    { von: 3584, bis: 3850, seite: -1, art: 'mauer' }, { von: 3642, bis: 3945, seite: 1, art: 'mauer' }, // zweite Spitzkehre bis zum Dorf
    { von: 3568, bis: 3658, seite: 1, art: 'mauer', abstand: 5 },                           // aussen an der zweiten Spitzkehre: 5 m Sand, dann die Mauer
    { von: 3945, bis: 4006, seite: 1, art: 'mauer', abstand: 2.4 },                                       // Einmündung ins Dorf
    { von: 4925, bis: 5056, seite: -1, art: 'mauer', abstand: 2.4 },                                      // Abzweig Minenweg
    { von: 5722, bis: 5862, seite: 1, art: 'mauer', abstand: 2.4 }, { von: 5935, bis: 6072, seite: -1, art: 'mauer', abstand: 2.4 }, // enge Kurven auf dem Tafelberg
    { von: 6845, bis: 6950, seite: -1, art: 'mauer', abstand: 2.4 },                        // Einmündung vor dem Ziel
    // Feldmauern weiter weg, nur fürs Auge
    { von: 150, bis: 330, seite: -1, art: 'mauer', abstand: 10 }, { von: 500, bis: 660, seite: 1, art: 'mauer', abstand: 12 },
    { von: 1180, bis: 1300, seite: 1, art: 'mauer', abstand: 9 }, { von: 1330, bis: 1470, seite: -1, art: 'mauer', abstand: 10 }, { von: 1760, bis: 1860, seite: 1, art: 'mauer', abstand: 9 },
    { von: 4015, bis: 4150, seite: -1, art: 'mauer', abstand: 6 }, { von: 4260, bis: 4420, seite: 1, art: 'mauer', abstand: 10 },
    { von: 6990, bis: 7150, seite: 1, art: 'mauer', abstand: 11 },
  ],

  // Rote Felsblöcke (js/felsgruppen.js, art 'rot'), mit Kollision
  felsgruppen: [
    { s: 330, seite: 1, lat: 24, hoehe: 4, art: 'rot' }, { s: 610, seite: -1, lat: 28, hoehe: 5, art: 'rot' }, { s: 820, seite: 1, lat: 20, hoehe: 3.4, art: 'rot' }, { s: 1090, seite: -1, lat: 22, hoehe: 4, art: 'rot' },
    { s: 1560, seite: 1, lat: 18, hoehe: 3.2, art: 'rot' }, { s: 1690, seite: -1, lat: 24, hoehe: 5, art: 'rot' }, { s: 1900, seite: 1, lat: 20, hoehe: 4.2, art: 'rot' }, { s: 2010, seite: -1, lat: 26, hoehe: 6, art: 'rot' },
    { s: 2180, seite: 1, lat: 22, hoehe: 4.5, art: 'rot' }, { s: 2330, seite: -1, lat: 20, hoehe: 3.6, art: 'rot' }, { s: 2470, seite: 1, lat: 28, hoehe: 6.5, art: 'rot' }, { s: 2620, seite: -1, lat: 22, hoehe: 4, art: 'rot' },
    { s: 2790, seite: 1, lat: 26, hoehe: 5.5, art: 'rot' }, { s: 3040, seite: -1, lat: 24, hoehe: 5, art: 'rot' }, { s: 3150, seite: 1, lat: 30, hoehe: 6, art: 'rot' }, { s: 3300, seite: -1, lat: 30, hoehe: 6.5, art: 'rot' },
    { s: 3480, seite: 1, lat: 18, hoehe: 4, art: 'rot' }, { s: 3560, seite: -1, lat: 22, hoehe: 5, art: 'rot' }, { s: 3700, seite: 1, lat: 24, hoehe: 5.5, art: 'rot' }, { s: 3800, seite: -1, lat: 18, hoehe: 4, art: 'rot' },
    { s: 3900, seite: -1, lat: 22, hoehe: 4.6, art: 'rot' }, { s: 4350, seite: -1, lat: 24, hoehe: 5, art: 'rot' }, { s: 4560, seite: 1, lat: 26, hoehe: 5, art: 'rot' }, { s: 4720, seite: -1, lat: 22, hoehe: 4, art: 'rot' },
    { s: 4880, seite: 1, lat: 24, hoehe: 5.6, art: 'rot' }, { s: 5030, seite: 1, lat: 26, hoehe: 6, art: 'rot' }, { s: 5150, seite: -1, lat: 20, hoehe: 4, art: 'rot' }, { s: 5380, seite: 1, lat: 18, hoehe: 4.4, art: 'rot' },
    { s: 5480, seite: -1, lat: 24, hoehe: 6, art: 'rot' }, { s: 5600, seite: 1, lat: 20, hoehe: 4.2, art: 'rot' }, { s: 5800, seite: -1, lat: 20, hoehe: 5, art: 'rot' }, { s: 5900, seite: 1, lat: 17, hoehe: 5.5, art: 'rot' },
    { s: 5930, seite: 1, lat: 24, hoehe: 7, art: 'rot' }, { s: 6050, seite: 1, lat: 22, hoehe: 5, art: 'rot' }, { s: 6170, seite: -1, lat: 22, hoehe: 5.4, art: 'rot' }, { s: 6330, seite: 1, lat: 24, hoehe: 4.6, art: 'rot' },
    { s: 6470, seite: -1, lat: 20, hoehe: 4, art: 'rot' }, { s: 6600, seite: 1, lat: 22, hoehe: 5, art: 'rot' }, { s: 6760, seite: -1, lat: 24, hoehe: 5.4, art: 'rot' }, { s: 6880, seite: 1, lat: 20, hoehe: 4, art: 'rot' },
    { s: 7060, seite: -1, lat: 24, hoehe: 4.4, art: 'rot' },
  ],
  // Tafelberge, Felsrippen und Felsnadeln (js/tafelberge.js): an jeder Stelle steht vorne oder seitlich eine Wegmarke, am Ende der
  // langen Geraden je ein Tafelberg genau in Blickrichtung. Weiter weg als 45 m neben der Strasse (dort ist die unsichtbare Grenze)
  tafelberge: [
    { s: 330, seite: -1, lat: 330, r: 95, hoehe: 78 }, { s: 520, seite: 1, lat: 420, r: 120, hoehe: 92 }, { s: 700, seite: -1, lat: 170, r: 26, hoehe: 40, art: 'rippe', drehung: 40 },
    { s: 1010, seite: 1, lat: 330, r: 100, hoehe: 84 }, { s: 1180, seite: 1, lat: 130, r: 11, hoehe: 40, art: 'nadel' }, { s: 1400, seite: -1, lat: 300, r: 105, hoehe: 80 },
    { s: 1620, seite: -1, lat: 260, r: 80, hoehe: 74 }, { s: 1800, seite: 1, lat: 190, r: 28, hoehe: 46, art: 'rippe', drehung: 70 }, { s: 2060, seite: -1, lat: 280, r: 92, hoehe: 82 },
    { s: 2300, seite: 1, lat: 210, r: 14, hoehe: 52, art: 'nadel' }, { s: 2420, seite: -1, lat: 200, r: 30, hoehe: 44, art: 'rippe', drehung: 20 }, { s: 2700, seite: 1, lat: 330, r: 110, hoehe: 76 },
    { s: 2820, seite: -1, lat: 260, r: 70, hoehe: 70 }, { s: 3290, seite: -1, lat: 300, r: 115, hoehe: 104 }, { s: 3430, seite: 1, lat: 230, r: 60, hoehe: 66 },
    { s: 3610, seite: 1, lat: 170, r: 13, hoehe: 46, art: 'nadel' }, { s: 3860, seite: -1, lat: 260, r: 85, hoehe: 88 }, { s: 4130, seite: -1, lat: 330, r: 110, hoehe: 90 },
    { s: 4400, seite: -1, lat: 240, r: 30, hoehe: 50, art: 'rippe', drehung: 120 }, { s: 4640, seite: 1, lat: 300, r: 90, hoehe: 80 }, { s: 5050, seite: 1, lat: 330, r: 110, hoehe: 98 },
    { s: 5250, seite: -1, lat: 230, r: 70, hoehe: 70 }, { s: 5520, seite: -1, lat: 260, r: 80, hoehe: 76 }, { s: 5700, seite: -1, lat: 190, r: 12, hoehe: 48, art: 'nadel' },
    { s: 5880, seite: 1, lat: 105, r: 11, hoehe: 44, art: 'nadel' }, { s: 6040, seite: -1, lat: 400, r: 85, hoehe: 92 }, { s: 6250, seite: -1, lat: 190, r: 28, hoehe: 46, art: 'rippe', drehung: 10 },
    { s: 6480, seite: -1, lat: 300, r: 90, hoehe: 78 }, { s: 6830, seite: -1, lat: 260, r: 80, hoehe: 80 }, { s: 7000, seite: 1, lat: 230, r: 60, hoehe: 64 }, { s: 7250, seite: -1, lat: 280, r: 85, hoehe: 78 },
    { s: 7395, vor: 640, seite: -1, lat: 70, r: 105, hoehe: 100 }, { s: 7395, vor: 420, seite: 1, lat: 300, r: 60, hoehe: 62 }, // hinter dem Ziel (vor = Meter geradeaus weiter)
  ],

  // --- Nebenwege: die Etappe biegt zweimal von der Asphaltstrasse auf Schotter ab und mündet zweimal wieder ein (die
  //     Asphaltstrasse läuft dort als abgesperrter Stummel weiter). Streckenmeter laut tools/sierra-entwurf.mjs
  nebenwege: [
    {
      name: 'Olivenweg',       // von der Landstrasse links ab in den Olivenhain, hinter dem Barranco rechts ins Dorf hinein
      abzweig: 959.9,
      einmuendung: 3979.8,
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
      abzweig: 4999.7,
      einmuendung: 6921.0,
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
      haeuser: [ // Fincas und Ruinen (das richtige Dorf mit Torbogen kommt in M16b)
        { s: 430, seite: 1, lat: 36, drehung: 12, laenge: 11, tiefe: 7, hoehe: 3.2, typ: 'finca' }, { s: 735, seite: -1, lat: 30, drehung: -18, laenge: 9, tiefe: 6, hoehe: 3, typ: 'ruine' },
        { s: 1255, seite: 1, lat: 32, drehung: 8, laenge: 10, tiefe: 7, hoehe: 3.2, typ: 'finca' }, { s: 1960, seite: 1, lat: 30, drehung: 20, laenge: 8, tiefe: 6, hoehe: 3, typ: 'ruine' },
        { s: 2560, seite: -1, lat: 34, drehung: -10, laenge: 11, tiefe: 7, hoehe: 3.2, typ: 'ruine' },
        { s: 4035, seite: 1, lat: 22, drehung: 4, laenge: 10, tiefe: 7, hoehe: 3.2, typ: 'finca' }, { s: 4085, seite: -1, lat: 24, drehung: -6, laenge: 12, tiefe: 7, hoehe: 3.4, typ: 'finca' },
        { s: 4140, seite: 1, lat: 26, drehung: 14, laenge: 8, tiefe: 6, hoehe: 3, typ: 'finca' }, { s: 4215, seite: -1, lat: 30, drehung: 10, laenge: 9, tiefe: 6, hoehe: 3, typ: 'ruine' },
        { s: 5590, seite: -1, lat: 32, drehung: -14, laenge: 9, tiefe: 6, hoehe: 3, typ: 'ruine' }, { s: 6400, seite: -1, lat: 30, drehung: 10, laenge: 10, tiefe: 6.5, hoehe: 3, typ: 'ruine' },
        { s: 7010, seite: -1, lat: 34, drehung: -8, laenge: 11, tiefe: 7, hoehe: 3.2, typ: 'finca' },
      ],
      parkwagen: [{ s: 452, seite: 1, lat: 26, drehung: 70, farbe: '#c8c0a8' }, { s: 4056, seite: 1, lat: 15, drehung: 5, farbe: '#4a6a8c' }, { s: 4108, seite: -1, lat: 15, drehung: -4, farbe: '#b8452e' }],
      findlinge: [
        [101, 1, 14.1, 1.4], [160, 1, 14.1, 1.1], [279, 1, 23.2, 0.9], [349, 1, 19.4, 0.9], [440, -1, 23.7, 1.4], [504, -1, 20.7, 1.1], [601, -1, 18.3, 0.9],
        [674, 1, 16.0, 1.2], [747, -1, 13.0, 0.8], [854, -1, 21.4, 1.7], [925, -1, 18.7, 0.7], [1031, 1, 22.7, 1.4], [1119, -1, 15.0, 1.2], 
        [1385, 1, 17.0, 1.1], [1474, -1, 14.2, 1.1], [1685, -1, 13.8, 1.0], [1770, -1, 20.3, 0.7],
        [1872, 1, 16.4, 1.9], [1967, 1, 20.8, 1.4], [2055, 1, 13.4, 1.0], [2135, -1, 16.3, 0.8], [2233, -1, 14.4, 0.9], [2284, -1, 21.6, 1.7], [2407, 1, 22.1, 1.7],
        [2452, -1, 20.2, 1.6], [2539, -1, 16.4, 1.4], [2628, -1, 18.8, 0.8], [2750, -1, 17.9, 1.1], [2821, 1, 16.8, 1.2], [2907, 1, 15.4, 1.5], [2982, -1, 20.4, 1.2],
        [3071, 1, 17.4, 1.6], [3158, -1, 23.6, 1.3], [3212, -1, 19.2, 1.7], [3335, -1, 12.7, 1.0], [3401, 1, 19.7, 1.9], [3595, 1, 13.8, 1.0],
        [3732, -1, 19.7, 1.5], [3806, -1, 12.8, 0.8], [3929, 1, 23.5, 1.2], [4021, -1, 14.1, 1.6], [4062, 1, 17.0, 1.0], [4185, 1, 21.8, 0.8],
        [4252, -1, 14.0, 0.8], [4352, 1, 16.6, 1.4], [4430, 1, 15.1, 1.1], [4505, -1, 21.1, 0.8], [4578, 1, 23.2, 0.9], [4693, -1, 16.0, 1.0], [4784, -1, 17.9, 0.9],
        [4868, 1, 21.5, 1.2], [4959, -1, 21.0, 1.1], [5008, 1, 18.6, 1.0], [5103, 1, 15.4, 0.9], [5201, 1, 15.6, 1.5], [5254, -1, 16.4, 1.6], [5343, -1, 12.6, 1.8],
        [5430, -1, 17.7, 1.8], [5606, 1, 19.0, 1.4], [5715, 1, 21.0, 0.9], [5947, 1, 22.7, 1.8],
        [6150, 1, 22.7, 1.2], [6205, 1, 15.5, 1.4], [6277, 1, 17.2, 1.1], [6382, 1, 15.0, 0.9], [6440, -1, 20.9, 1.5], [6550, -1, 18.5, 0.9],
        [6610, -1, 12.8, 1.2], [6717, -1, 19.8, 0.8], [6978, -1, 16.4, 0.9], [7049, 1, 14.0, 1.4], [7146, 1, 21.1, 1.9],
        [7229, -1, 23.0, 0.8],
      ],
    },
    fans: {
      abstand: 7.2, gruppe: [3, 7], gruppeLaenge: 6, radius: 0.35, dicht: 0.75, blickStreuung: 0.6,
      posen: [0.2, 0.16, 0.14, 0.22, 0.08, 0.1, 0.1], kinder: 0.1,
      spots: [
        { name: 'dorf', s: [4165, 4195], seite: 1, lat: [8.5, 14], anzahl: 18, blickS: null, band: [[4162, 4198, 7.9]], banner: [[4180, 9.6, 'vamos']], fahnen: [[4168, 12, 'motiv'], [4192, 13, 'motiv']], stuehle: 3 },
        { name: 'riese', s: [2850, 2884], seite: 1, lat: [9, 15], anzahl: 22, blickS: 2940, band: [[2846, 2888, 8]], banner: [[2867, 10, 'salto']], fahnen: [[2852, 13, 'motiv'], [2880, 14, 'motiv']], stuehle: 2 },
        { name: 'abzweig', s: [5010, 5040], seite: 1, lat: [11, 16], anzahl: 14, blickS: 5000, band: [[5006, 5044, 10]], banner: [], fahnen: [[5026, 13.5, 'motiv']], stuehle: 1 },
      ],
    },
    wracks: [],
    kreisRadius: 0.92, postenJacken: ['#ff6a10', '#e2f02a'], postenFahne: '#f4d21a',
    rauch: { anzahl: 6, leben: 5, steigen: 0.5, groesse: [0.5, 1.9], dichte: 0.38, farbe: '#a9a7a2', wind: [0.35, 0.15] },
  },

  // --- Beschriftungen (erfundene Namen) ---
  beschriftung: {
    banner: { vamos: ['VAMOS!', '#c8202a', '#f4c21c'], salto: ['GRAN SALTO', '#f4c21c', '#8a1a1a'] },
    wegweiser: ['LA SECA 2 KM', 'MINA 4 KM', 'SIERRA 7 KM'],
    sponsoren: [['OLIVARO', '#4f6a24', '#f4e8c4'], ['SOLBRISA', '#e08a1c', '#2a1810'], ['AUDAN', '#c8202a', '#f2f0e8'], ['CACTUMAR', '#1f7a6a', '#f4e8c4']],
  },

  // --- Umgebungsklang ---
  klang: {
    publikumOrte: { start: { staerke: 1.0, von: -70, bis: 70 }, ziel: { staerke: 1.0, von: -70, bis: 350 }, dorf: { staerke: 0.7 }, riese: { staerke: 0.8 }, abzweig: { staerke: 0.6 } },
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
      streckenLaenge: 7401.81,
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
        { von: 946, bis: 1021, kmh: 76.8 }, // links 64°, Radius 33 m, schotter
        { von: 1074, bis: 1154, kmh: 95.1 }, // rechts 45°, Radius 63 m, schotter
        { von: 1178, bis: 1311, kmh: 97.6 }, // links 65°, Radius 75 m, schotter
        { von: 1510, bis: 1712, kmh: 110.1 }, // rechts 81°, Radius 108 m, schotter
        { von: 1742, bis: 1873, kmh: 120.9 }, // links 40°, Radius 130 m, schotter
        { von: 1966, bis: 2191, kmh: 136.7 }, // rechts 57°, Radius 167 m, schotter
        { von: 3251, bis: 3332, kmh: 46 }, // rechts 155°, Radius 16 m, schotter, Kehre
        { von: 3382, bis: 3457, kmh: 53.5 }, // links 106°, Radius 17 m, schotter
        { von: 3485, bis: 3550, kmh: 62.1 }, // rechts 74°, Radius 23 m, schotter
        { von: 3574, bis: 3648, kmh: 44.2 }, // links 158°, Radius 16 m, schotter, Kehre
        { von: 3712, bis: 3790, kmh: 63.5 }, // rechts 85°, Radius 24 m, schotter
        { von: 3823, bis: 3907, kmh: 96.9 }, // rechts 41°, Radius 74 m, schotter
        { von: 3941, bis: 3993, kmh: 75.4 }, // rechts 52°, Radius 29 m, schotter
        { von: 4986, bis: 5075, kmh: 76.4 }, // links 75°, Radius 33 m, schotter
        { von: 5291, bis: 5435, kmh: 113.4 }, // rechts 57°, Radius 90 m, schotter
        { von: 5441, bis: 5538, kmh: 96.2 }, // links 42°, Radius 72 m, schotter
        { von: 5743, bis: 5864, kmh: 77.2 }, // rechts 92°, Radius 48 m, schotter
        { von: 5966, bis: 6071, kmh: 63.5 }, // links 115°, Radius 30 m, schotter
        { von: 6119, bis: 6292, kmh: 126.3 }, // rechts 50°, Radius 143 m, schotter
        { von: 6732, bis: 6842, kmh: 89.7 }, // rechts 63°, Radius 63 m, schotter
        { von: 6882, bis: 6934, kmh: 75.7 }, // links 52°, Radius 29 m, schotter
      ],
    },
    // </erzeugt>
  },
};
