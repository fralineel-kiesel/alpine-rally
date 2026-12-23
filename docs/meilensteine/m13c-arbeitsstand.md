# M13c – Arbeitsstand (Vergleich 0.13b = fddf5e6)

- **A Dunklere Nacht, gelbes Licht – fertig:** Deckel im Shader (`kegelAuf` in `js/scheinwerfer.js`): im Licht nie heller als dieselbe Fläche am Tag.
  Hellste Stelle gegen Tag: Abblend 42–65 %, Fern 58–76 %, Batterie + Fern 69–86 % (0.13b: bis 150 %). Strasse ohne Licht 5–10 von 255 (vorher 7–22).
  Schrauben: `tageszeit.nachtHell` (Nacht), `scheinwerfer.helligkeit` (Licht), `innenraum.uhrenNacht`. Morgen, Tag, Abend pixelgleich (168 Bilder).
- **B Wetterwahl und nasses Fahren – fertig:** `js/wetter.js`, Zeile WETTER, Tropfen/Flocke bei den Bestzeiten, `wetter.boden` in der Config.
  Bremsweg Asphalt +26 %, Schotter +20 %, Schnee +10 %; Etappen nass 4 bis 7 % langsamer. Trocken bit-gleich (15 Läufe). Testfahrer VORSICHTIG
  nass überall sauber mit allen fünf Autos (Lanza 073 rutscht in Finnland mit mittel/digital auch trocken hinaus).
- **C Regen sehen – fertig:** `js/regen.js` (Tropfen), Wolkendecke in `js/himmel.js`, nasse Sätze in `js/tageszeit.js` (`wetter.aussehen`), nasser Boden im Shader
  (`nasserBoden`, Marke `nasseArt` in der Deckkraft). Wechsel durch alle 8 Kombinationen: danach pixelgleich, keine neuen Shader.
- **D Gischt, Pfützen, Schmutz, Ton – fertig:** `gischt` (zweite `baueStaub`), 85/88 Pfützen, `js/wetterton.js`. Regen −27 dB, Motor im Leerlauf −17 dB.
- **E Scheibenwischer und Gewitter – fertig:** `js/scheibe.js` (Tropfen + Wischer, ein Aufruf, alle fünf Autos), Blitz im Shader (`uKegel[16].w`), Donner. Cockpit 13 Aufrufe.
- **F Schneesturm – fertig:** Flocken mit Böen (`wetter.flocken`), Schnee auf der Scheibe, Wind. Sicht auf 80 m: Strasse klar vom Rand zu unterscheiden.
- **G Tests und Bericht – fertig:** alle Prüfungen grün, Regression 41 Läufe (37 grün, 4 rot, alle geklärt), Bericht `m13c.md`, Bilder, Version 0.13c.
- Nächster Schritt: Linos Test (Dunkelheit, Bildrate bei Regen, Lautstärken), dann 13d Rally-Modus.
