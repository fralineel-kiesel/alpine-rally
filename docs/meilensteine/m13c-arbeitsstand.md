# M13c – Arbeitsstand (Vergleich 0.13b = fddf5e6)

- **A Dunklere Nacht, gelbes Licht – fertig:** Deckel im Shader (`kegelAuf` in `js/scheinwerfer.js`): im Licht nie heller als dieselbe Fläche am Tag.
  Hellste Stelle gegen Tag: Abblend 42–65 %, Fern 58–76 %, Batterie + Fern 69–86 % (0.13b: bis 150 %). Strasse ohne Licht 5–10 von 255 (vorher 7–22).
  Schrauben: `tageszeit.nachtHell` (Nacht), `scheinwerfer.helligkeit` (Licht), `innenraum.uhrenNacht`. Morgen, Tag, Abend pixelgleich (168 Bilder).
- Test: `node tools/m13c-test.mjs --alt <0.13b> --nur p,d`; Bilder: `node tools/m13c-bilder.mjs --alt <0.13b>`.
- Aufgefallen (nicht geändert, sonst wäre der Tag nicht pixelgleich): `js/main.js` `cockpitTacho.malen`: seit 0.13b steckt das `fillRect` des
  Uhren-Hintergrunds im Kommentar, der Grund um die Uhren ist darum immer schwarz.
- Nächster Schritt: B Wetterwahl und nasses Fahren.
