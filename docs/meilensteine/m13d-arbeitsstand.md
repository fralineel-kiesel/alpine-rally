# M13d Arbeitsstand (Rally-Modus)
Vergleichsstand 0.13c = 16fe4f7. Teile A bis G, je ein Commit.
- **A fertig:** Fernlicht `hell` 0.69 / 0.78 (im Bild im Mittel ca. 15 % dunkler), Abblend-Kegel als Untergrenze (`uKegel[21]`). Cockpit-Grund: `fillRect`
  aus dem Kommentar geholt. Wächter kannte hinter Kommentaren nur Zuweisungen, neu auch Aufrufe.
- **B fertig:** `js/rally.js` (Plan, Spielstand, Tabelle), `js/rallyfahrt.js` (Ablauf, Neuladen mit `?strecke=…&rally=1`, danach aus der Adresse),
  `js/rallyseiten.js` (Seiten), Grundlage `js/gegner.js`. `menue.js` neu: `gesperrt` (grau), `takt` (bewegte Seiten). Zustand `rally` in main.js.
- Eichfahrten: `node tools/m13d-eichung.mjs`; nass +6.2 / +4.8 / +4.2 %, Lanza 073 in Finnland aus dem vorsichtigen Stil.
- Test: `node tools/m13d-test.mjs --alt <0.13c> --nur r,e,f`.
- **C fertig:** Checkpoint-Meldung Rang und Abstand, Zwischenstand; geeicht: mit Linos Bestzeiten auf MITTEL in 98 % der Etappen Rang 1 bis 3,
  2 % langsamer gefahren meist Rang 2 bis 4. Test `--nur r,e,c`.
- **D fertig:** Neustart, Abbruch, Strafe (+30 s je Abbruch, wenn der Neustart weg ist), kaputter Speicher, ohne Speicher (`window.name`). Test `--nur n`.
- **E fertig:** Service-Park (`js/service.js`, gezeichnet mit `js/garage.js`, Bühne als Zusatz), Schmutz bleibt bis zum Service, Batterie nur für die Rally. Test `--nur s`.
- **F fertig:** Siegerehrung (`js/siegerehrung.js`), Schlusstabelle, Rally-Bestenliste (von BESTZEITEN aus). Test `--nur b,i,x`.
- Offen: G Restprüfungen, Regression, Bilder, Bericht, Version, PR.
