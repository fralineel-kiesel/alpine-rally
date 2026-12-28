# M14 Arbeitsstand (Schäden am Auto)

- Vergleichsordner 0.13f: `git worktree add <ordner> 8036eb5`. Test: `node tools/m14-test.mjs --alt <ordner> [--nur m,b,...]`.
- **A fertig:** `js/schaden.js` (Modell, Speichern, Probeschalter `?schaden=motor:80`), Einbau in `main.js` (`schadenSchritt`), Rally-Stand (`schaden`, `schadenZiel`), Zeile SCHÄDEN in der Einzeletappe (Standard AUS).
- Gemessen: ohne Schaden bit-gleich zu 0.13f. Normale Fahrten des Testfahrers machen keinen Schaden, Landungen erst ab 8.5 m/s.
- **B fertig:** Wirkung in `js/schaden.js` (`W`, `antrieb`, `ziehen`, `haltJetzt`, `bremst`), Schrauben `CONFIG.schaden.wirkung`. 720 Fahrten: nie schneller, alles auf 100 % kostet höchstens 10.9 %,
  Crash vorne 3.4 s (Alpen nur 2.3), seitlich 6.1 s, schräg 3.4 s im Mittel. Messen: `node tools/m14-messung.mjs`.
- **C fertig:** `js/schadenhud.js` (kleines Auto unten links, Warnlampen über dem Tripmaster), `js/schadenton.js`, Meldungen, Einstellung SCHADENS-ANZEIGE, Ton-Labor Bereich SCHÄDEN. Ton nur gemessen.
- **D fertig:** Seite REPARATUR PLANEN (`rallyseiten.js`, id `rallyReparatur`), Regeln in `js/schaden.js` (`vorauswahl`, `repariere`), Stand `r.reparatur`; Szene beult das Auto aus (`js/schadenbild.js`, `fuerService`, `sammleWege`).
  Vorschau aller Autos: `tools/m14-vorschau.html?schaden=motor:85,...`.
- **E fertig:** `js/schadenbild.js` (Beulen, Kratzer, Risse, Lampen, Stand) und `js/schadenflug.js` (Rauch, Funken, Teile), Scheinwerfer-Kegel (`lampen.defekt`), Riss im Cockpit, Zielrampe. Ohne Schaden 360 Bilder pixelgleich zu 0.13f.
- **F fertig:** `pannen()` in `js/gegner.js` (eigene Zufallsfolge, nur mit `r.pech`), im Zwischenstand PLATTEN +18.2. Im Mittel 1.4 Pannen je 3 Etappen.
- **G fertig:** `tools/m14-test.mjs` alles grün, Regression 31 von 43 grün, Rest geklärt. Bilder in `screenshots/m14/`, Bericht `docs/meilensteine/m14.md`, Version 0.14.
- Offen für Lino: Stärke des Ziehens, Rauch, Nacht mit kaputten Lampen, Ton, Handy.
