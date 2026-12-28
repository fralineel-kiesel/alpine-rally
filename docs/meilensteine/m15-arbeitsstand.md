# M15 Arbeitsstand

- Vergleichsstand 0.14 = `f6838fd` (`git worktree add ../alt-0.14 f6838fd`). Test: `node tools/m15-test.mjs --alt ../alt-0.14 --nur <teile>`, Bilder: `node tools/m15-bilder.mjs --klein --ort <ordner>`.
- **A fertig:** vier Räder einzeln (`rad0..3`, `reifen` = schlechtestes), `ergaenze()` füllt Stände aus 0.14. Gleiches Muster gefunden: Beulen an der Nase und der Sprung in der Frontscheibe
  sprangen beim zweiten Treffer auf die andere Seite (jetzt `naseL`, `naseR`, `riss`). Reparatur ohne Vorauswahl, leerer Plan fragt nach. Tests s, r grün; m14 m, r, u, h, o grün.
- Offen: B Aufzeichnen, C Geist, D Dateien, E Wiederholung, F Tests, Bericht, Version 0.15.
- **B fertig:** `js/aufnahme.js` (20 Stellen je s, Leser), `js/geistcode.js` (packen), `js/geistspeicher.js` (Auswahl, Prüfung), `js/speicher.js` (`schreibe()`: Bestzeiten haben Vorrang).
  Rund 10 KB je Geist, im Mittel 3.5 mm daneben, Fahren bit-gleich. `einstellungen.geist` ('best' Standard). Tests a, p grün.
- **C fertig:** `js/geist.js` (Muster-Durchsichtigkeit, Schildchen, Minimap-Punkt), Zeile GEIST auf EINZELETAPPE (Zeilen 10 statt 11 hoch), Vergleich gegen den Geist. Tests g, gb grün (bit-gleich mit Geist).
- **D fertig:** `js/geistdatei.js` (teilen, sichern, streng prüfen), `js/geistseiten.js` (Seite GEISTER UND SICHERUNG hinter BESTZEITEN → GEISTER, DATEIEN), Zusammenführen in `js/bestzeiten.js` und `js/rally.js`. Tests d, m grün.
- **E fertig:** `js/wiederholung.js` (Bildregie: Plätze suchen, freie Sicht, Zeitlupe beim Sprung), Zustände `wiederholung` und `wiederPause`, `wiederBild()` in `js/main.js` trägt die Aufzeichnung in die Fahrphysik ein. Tests w, wm grün.
- Offen: F (Garbage, Ladezeit, Zeichenaufrufe, Regression, Bilder, Bericht, STAND, KONZEPT, Version 0.15, PR).
