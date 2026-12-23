# M13a.1 – Arbeitsstand (Vergleich 0.13a = 4ecd1ac)

- **A Schatten – fertig.** Ursache bestätigt (`fleckMatrix`: starres Viereck, auf den höchsten Randpunkt gehoben). Neu: `js/bodennetz.js`
  schneidet jeden Fleck aus den gezeichneten Boden-Dreiecken (Gelände-Kacheln + Meshes mit `userData.boden`). Alle Flecken fertig im
  Speicher, je Bild nur ein Abschnitt (`drawRange`); Auto-Schatten jedes Bild neu, fester Speicher. Kleiner Fleck am Auto im Sprung aus.
  Messung (`tools/m13a1-browser.js`, `SCHATTEN`), grösster Abstand / Flecken über 20 cm: Alpen 13.8 m / 1866 von 1985 → 5 cm / 0;
  Finnland 2.0 m / 2519 von 2612 → 5 cm / 0; Skigebiet 2.6 m / 224 von 251 → 5 cm / 0. Auto 6.6 m → 5 cm.
- **B Nadelbäume – offen.** Plan: Würfel-Läufe (Box je Lauf, je Achse nur die der Kamera zugewandte Seite), Palette je Baum.
- **C Laubbäume, D Fern-Stufen, E Aufräumen/Tests/Bericht – offen.**
