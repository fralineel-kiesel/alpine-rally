# M13e Arbeitsstand (Service-Park, Zielrampe, Profil)
Vergleichsstand 0.13d = c80b623. Teile A bis G, je ein Commit. Bericht am Ende: `docs/meilensteine/m13e.md`.
- **A fertig:** `rally.stufen` 1.048 / 0.97 / 0.893, Faktor steht im Spielstand (`faktor`), alte Stände rechnen mit `rally.stufenAlt`. Richtwerte erreicht (±0.1 s).
  Meldung nach der Rally: „DEIN ERSTES ERGEBNIS“, „NEUE EIGENE BESTZEIT“, „DEINE n.-BESTE RALLY“, je mit Länge und Stufe.
- **B fertig:** `js/figur3d.js`: Figuren aus Würfeln mit Gelenken, alle Figuren einer Szene in einem Zeichenaufruf, Haltungen als reine Funktion der Zeit, Drehbuch `spiele()`.
  5 Looks (`LOOKS`), 7 Gegner (`rally.fahrer[].figur`), Mechaniker, Zuschauer. Farben: `rally.figuren`. Arbeitsbilder: `tools/m13e-schnappschuss.mjs`.
- **C fertig:** `js/kulisse.js` (Bausatz für Bühnen: Himmel, Berge, Wald, Zuschauer, Fahnen, Kamerafahrt), `js/service.js` neu (Zelt-Garage, Einfahrt, Kamera). Bühnen sind reine Funktionen der Uhr.
  main.js zeichnet eine Seite mit `baueBuehne()` statt der Welt. Das Auto auf der Bühne ist ein eigenes Modell, das Spiel-Auto bleibt unberührt. Farben je Tageszeit: `rally.buehne`.
- **D fertig:** `js/autoteile.js` schneidet aus dem Bühnen-Auto eine Haube (`HAUBEN` je Auto), Motorraum, lose Räder, Bremsen. Zeitplan in `js/service.js` (`q(Sekunde)`), Wagenheber, Böcke, Räderwechsel, Waschen, Daumen hoch.
- **E fertig:** `js/zielrampe.js` (Bühne, Zielbogen, Autos, `dachPlatz()` misst die Dachhöhe, Pokal, Sprudel, Konfetti, Feuerwerk), `js/siegerehrung.js` malt nur noch Titel und Namensschilder.
- **F fertig:** `js/profil.js` (Name, Land, Look, 14 Fahnen, Seiten PROFIL und NAME, Vorschau), PROFIL im Hauptmenü, FAHRER im Rally-Menü, eigener Name in Tabellen und auf der Rampe. `js/menue.js`: Seiten mit `eingabe()`.
- **G fertig:** `tools/m13e-test.mjs` alles grün, Regression 39 von 43 grün, Rest geklärt. Bilder in `screenshots/m13e/`, Bericht `docs/meilensteine/m13e.md`, Version 0.13e.
- Offen für Lino: Stärke auf SCHWER, Länge der Siegerehrung, Handy, Ton.
