# M13a.1 – Arbeitsstand (Vergleich 0.13a = 4ecd1ac)

- **A Schatten – fertig.** `js/bodennetz.js` schneidet jeden Fleck aus den gezeichneten Boden-Dreiecken. Grösster Abstand / Flecken über
  20 cm (`tools/m13a1-browser.js`, `SCHATTEN`): Alpen 13.8 m / 1866 von 1985 → 5 cm / 0; Finnland 2.0 m / 2519 von 2612 → 5 cm / 0;
  Skigebiet 2.6 m / 224 von 251 → 5 cm / 0. Auto 6.6 m → 5 cm. Kleiner Fleck am Auto im Sprung aus.
- **B Nadelbäume – fertig.** `js/kloetzchen.js` (Formen aus Würfeln → "Läufe", je Lauf nur die Seite zur Kamera = halb so viele Dreiecke),
  `js/baeume3d.js` (neu: alle Arten in einem Zeichenaufruf je Stufe/Grössenklasse, Palette je Baum). 6 Formen je Art × 3 Grössen + dürre.
  Naher Baum 400 bis 2000 Dreiecke. Ausreisser ca. 1 von 30, mindestens 26 m auseinander.
- **C Laubbäume und Birken – fertig** (`laub` in `js/kloetzchen.js`): runde Haufen, weisser Birkenstamm mit dunklen Ringen, einzelne goldgelbe
  und dürre. Alter Baum-Code (`baeume3d-alt.js`, `baeume3dAlt`) ist weg.
- **D Fern-Stufen – fertig.** Würfel 35 cm / 70 cm / 1.4 m / 3 Blöcke / 2 Blöcke, Formen nach Dreieckszahl auf 12 Aufrufe verteilt. Dreiecke
  höchstens (0.13a): Alpen 370k (116k), Finnland 438k (136k), Skigebiet 176k (55k). Wechsel: Fläche ±10 %, Helligkeit ±7 %. Laden +0.2 bis
  0.5 s. Bildzeit Software-Grafik +45 bis +85 % (fast nur Eckpunkte auf der CPU). Kamera in Kronen: 0 sichtbar (Umriss-Zuschlag gemessen).
- **E offen:** EINFACH entfernen, alte Tests mit `baeume=einfach` → Bäume/Schatten beidseitig ausblenden (`baeume=aus` in `tools/spiel-browser.mjs`),
  Regression, Bilder (`tools/m13a1-bilder.mjs`), Bericht, STAND.md, Version 0.13a.1, PR.
