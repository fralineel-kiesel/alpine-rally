# M12b – Arbeitsstand

Ziel: Sprung im Cockpit richtig spüren, drei neue Cockpits (Delto, Imprexa, Escorta), bewegte Eigenheiten, Version 0.12b. Sechs Teile, je ein Commit.

- **A Fliegen: fertig.** Ursache: das Auto klebte im Flug am Deckel `grenze: 7` (schon vor dem Abheben). Neu `bewegung.sprung` (eigener Regler
  `faktor`), Ablauf nach vorausgesagter Flugzeit in `js/kameras.js` (`sprungSchritt`). Spanne im Bild lange Sprünge rund 9–17 → 32–33, kürzester (0.3 s) 7 → 22 Bildpunkte;
  am Boden höchstens 17 in 1.5 s und bit-gleich zu 0.12a.2.
- **B Delto: fertig.** Unterbau für alle drei: `uhren` je Auto (js/tacho.js, innenraum.js), Hutze mit Bogen, Kabel, Drehkörper. Audan und 073 im Cockpit pixelgleich.
- **C Imprexa: fertig.**
- **D Escorta: fertig** (Oberseite der Karosserie wird fürs Cockpit an der Scheibe abgeschnitten, `hautSchnitt`).
- **E Eigenheiten: fertig** (`js/lose.js`, `CONFIG.innenraum.lose`; je Auto Eintrag `lose`). „80“ und „120“ nur im Cockpit getrennt (`versatz`). 12 Zeichenaufrufe.
- **F Tests, Bericht, Version: fertig.** Regression 28 von 30 grün, die zwei roten Messwerte einzeln wiederholt grün. Offen: Linos Test auf echten Geräten.

Werkzeuge: `tools/m12b-test.mjs` (Gruppen a bis o, zz, `--autos delto`), `tools/m12b-bilder.mjs`. Vergleichsstand 0.12a.2 = 1b74cf9 (`--alt`).
