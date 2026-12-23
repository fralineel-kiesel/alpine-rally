# M13a.1 – Arbeitsstand (Vergleich 0.13a = 4ecd1ac)

- **A Schatten – fertig.** `js/bodennetz.js` schneidet jeden Fleck aus den gezeichneten Boden-Dreiecken. Grösster Abstand / Flecken über
  20 cm (`tools/m13a1-browser.js`, `SCHATTEN`): Alpen 13.8 m / 1866 von 1985 → 5 cm / 0; Finnland 2.0 m / 2519 von 2612 → 5 cm / 0;
  Skigebiet 2.6 m / 224 von 251 → 5 cm / 0. Auto 6.6 m → 5 cm. Kleiner Fleck am Auto im Sprung aus.
- **B Nadelbäume – fertig.** `js/kloetzchen.js` (Formen aus Würfeln → "Läufe", je Lauf nur die Seite zur Kamera = halb so viele Dreiecke),
  `js/baeume3d.js` (neu: alle Arten in einem Zeichenaufruf je Stufe/Grössenklasse, Palette je Baum). 6 Formen je Art × 3 Grössen + dürre.
  Naher Baum 400 bis 2000 Dreiecke. Ausreisser ca. 1 von 30, mindestens 26 m auseinander.
- **C Laubbäume und Birken – fertig** (`laub` in `js/kloetzchen.js`): runde Haufen, weisser Birkenstamm mit dunklen Ringen, einzelne goldgelbe
  und dürre. Alter Baum-Code (`baeume3d-alt.js`, `baeume3dAlt`) ist weg.
- **D – offen:** Finnland 2610 m hat 510'000 Dreiecke (Ziel ca. 400'000): Horizont und weit billiger, Zeichenaufrufe nach
  Dreieckszahl statt Grösse gruppieren, dürre Bäume in der Ferne (nur noch Stange), Farben der mittleren Stufe runden.
- **E Aufräumen/Tests/Bericht – offen.** `tools/m13a-browser.js` (DREIECKE, KRONEN) kennt die neue Struktur (`zuege`, `quelle`) noch nicht.
