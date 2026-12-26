# M13d Arbeitsstand (Rally-Modus)
Vergleichsstand 0.13c = 16fe4f7. Teile A bis G, je ein Commit.
- **A fertig:** Fernlicht `hell` 0.69 / 0.78 (im Bild im Mittel ca. 15 % dunkler), Abblend-Kegel als Untergrenze (`uKegel[21]`). Cockpit-Grund: `fillRect`
  aus dem Kommentar geholt. Wächter kannte hinter Kommentaren nur Zuweisungen, neu auch Aufrufe.
- **B fertig:** `js/rally.js` (Plan, Spielstand, Tabelle), `js/rallyfahrt.js` (Ablauf, Neuladen mit `?strecke=…&rally=1`, danach aus der Adresse),
  `js/rallyseiten.js` (Seiten), Grundlage `js/gegner.js`. `menue.js` neu: `gesperrt` (grau), `takt` (bewegte Seiten). Zustand `rally` in main.js.
- Eichfahrten: `node tools/m13d-eichung.mjs`; nass +6.2 / +4.8 / +4.2 %, Lanza 073 in Finnland aus dem vorsichtigen Stil.
- Test: `node tools/m13d-test.mjs --alt <0.13c> --nur r,e,f`.
- Offen: C Checkpoint-Rang prüfen, D Abbruch prüfen, E Service-Park, F Siegerehrung, G Tests und Bericht.
