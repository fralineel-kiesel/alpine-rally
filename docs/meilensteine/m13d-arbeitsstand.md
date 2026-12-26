# M13d Arbeitsstand (Rally-Modus) – fertig, Version 0.13d
Vergleichsstand 0.13c = 16fe4f7. Teile A bis G, je ein Commit. Bericht: `docs/meilensteine/m13d.md`.
- **A:** Fernlicht `hell` 0.69 / 0.78 (im Bild −16 %), Abblend-Kegel als Untergrenze (`uKegel[21]`). Cockpit-Grund repariert, Wächter kennt jetzt auch Aufrufe.
- **B:** `js/rally.js` (Plan, Spielstand, Tabelle), `js/rallyfahrt.js` (Ablauf, Neuladen mit `?strecke=…&rally=1`), `js/rallyseiten.js` (Seiten).
- **C:** `js/gegner.js`, geeicht mit `tools/m13d-eichung.mjs`: Linos Bestzeiten auf MITTEL = Rang 1 bis 3.
- **D:** ein Neustart, Abbruch kostet ihn, danach +30 s je Abbruch. Ohne Browser-Speicher trägt `window.name` den Stand.
- **E:** `js/service.js` (3D-Zelt, gezeichnet mit `js/garage.js`), Schmutz und Batterie im Spielstand.
- **F:** `js/siegerehrung.js`, Schlusstabelle, Rally-Bestenliste.
- **G:** `tools/m13d-test.mjs` alles grün; Regression 35 von 43 grün, der Rest geklärt (Menü-Nummern, Messwerte unter Last).
- Offen für Lino: Stärke der Gegner, Helligkeit Fernlicht, Handy, Ton.
