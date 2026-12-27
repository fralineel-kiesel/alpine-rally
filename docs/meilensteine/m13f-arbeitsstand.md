# M13f Arbeitsstand (Neues Menü und Feinschliff an der Rally)
Vergleichsstand 0.13e = 343f1fa. Teile A bis G, je ein Commit. Bericht am Ende: `docs/meilensteine/m13f.md`.
- **A fertig:** Hauptmenü mit 5 Zeilen, FAHREN mit zwei Kacheln (`js/kachelbild.js`, Eintrag-Typ `kacheln` in `js/menue.js`), Seite EINZELETAPPE (`seiten.einzel`, ersetzt STARTEN und ETAPPE),
  AUTO und LACK direkt in der Zeile (`autoWahlZeilen`), 3D-Vorschau je Seite über `seite.bild3d` (main.js). Neue Einstellung `modus` (zuletzt benutzte Kachel).
  Andere Strecke: `sessionStorage` `nachEtappenwahl` = `einzel` führt nach dem Neuladen genau dorthin zurück. Arbeitsbilder: `tools/m13f-schnappschuss.mjs`.
- **B fertig:** EINSTELLUNGEN mit GRAFIK (rollt), STEUERUNG, TON, PROFIL, SONSTIGES (`seiten.einstGrafik` usw.). `seiten.alleEinstellungen` = flache Liste für Tests. Die alte Seite STEUERUNG heisst dort BELEGUNG UND SYMBOLE.
- **C fertig:** Erster Start: Name → Land → Look (`js/profil.js`, `erststartNoetig()`, `seiten.erststart()`), gemerkt in `alpineRally.erststart`, notfalls je Tab. Nie mit einem Probe-Schalter in der Adresse (darum merken die Tests nichts davon).
- **D fertig:** Seiten gleiten (`menue.gleiten`, `versatz` in `js/menue.js`, 3D-Vorschauen gleiten mit), Titel und 3D-Bühnen blenden wie bisher. Zielflagge `js/flagge.js` (0.58 s), `losfahren()` in main.js, eigene Leinwand über allem.
- **E fertig:** Service-Park: WEITER gesperrt bis fertig + 0.6 s (`rally.service.sperre`), Balken im Knopf, danach steht der Zeiger auf WEITER. Wetter der letzten Etappe (`wetterFarben`, `niederschlag`, `pfuetzen` in `js/kulisse.js`, Schrauben `rally.buehne.wetter`). Rampe: Namen unter den Podestzahlen, Ergebnis in der Leiste unten, Kamera am Ende höher.
- **F fertig:** Drehbücher `js/buehnenklang.js` (wann was klingt, auch von service.js/zielrampe.js für die Zeiten benutzt), Klänge `js/buehnenton.js`, Stärken `audio.buehne.pegel`. Motoren spielt der Spiel-Motor, je Auto umgeschaltet. Ton-Labor: Bereich RALLY-BÜHNEN. Gemessen, nicht gehört.
- **G fertig:** `tools/m13f-test.mjs` alles grün, Regression 33 von 43 grün, Rest geklärt und einzeln grün. Bilder in `screenshots/m13f/`, Bericht `docs/meilensteine/m13f.md`, Version 0.13f.
- Offen für Lino: Wartezeit im Service-Park, Lautstärken, Zielflagge, Handy.
