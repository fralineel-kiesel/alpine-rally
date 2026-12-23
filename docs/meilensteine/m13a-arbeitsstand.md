# M13a – Arbeitsstand

Vergleichsstand 0.12b = `df9b30c` (`git worktree add <ordner> df9b30c`). Bilder: `node tools/m13a-schnappschuss.mjs --strecke alpen --bei 850 --kamera heck`.

- **A, B fertig:** `js/baeume3d.js` (`CONFIG.baeume3d`), fünf Stufen, max. 132k Dreiecke, 15 Aufrufe, Bildzeit −4 bis −10 % gegen 0.12b; BÄUME 3D/EINFACH.
- **Tests:** `node tools/m13a-test.mjs --alt <0.12b> --nur b,d,k,p` grün (t = Bildzeit allein laufen lassen). `tools/m13a-baumschau.mjs` = alle Arten alt/neu.
- **Teil C fertig:** `js/tageszeit.js`, Feld `tageszeiten` je Strecke (Format in `docs/strecken-format.md`), live umgeschaltet (20 ms, kein Neuladen).
  Etappenwahl Zeile ZEIT, ZUFALL, Bestzeiten mit Kürzel M/T/A. Tests m, z, o grün; p (pixelgleich) grün. Testschalter `?zeit=abend`, `?himmel=alt`.
- **Teil D fertig:** Sätze `abend` (Alpen: Alpenglühen, Sonne 312°/18°; Skigebiet: rosa Schnee, 322°/20°) und Finnland `tag`; Cockpit und Leute gedämpft (`ton`).
- **Teil E fertig:** Sätze `morgen` (kühl, Dunst ab 25–40 m, Sonne auf der anderen Seite), `js/nebelbaenke.js` (Bänke + Bodennebel; beim Bauen fallen alle Sichtlinien
  zur Strasse bis 320 m weg). Test n: 0 verdeckte Punkte in 12 Läufen. Erster Wechsel auf Morgen 160–330 ms, danach 10–35 ms.
- **Teil F fertig:** `js/himmel.js` (Sonne in Lichtrichtung, 13 Wolken), `js/fenster.js` (Fensterlicht abends). Alpen-Abendsonne jetzt 322°/18°. Test s, a (Physik in
  18 Kombinationen bit-gleich), p grün. Finnland-Abend: Sonne nur in einem Abschnitt (Lichtrichtung ist der heutige Look, fest).
- **Teil G fertig:** Regression (24 grün, 9 rot, alle erklärt und wiederholt grün), Bilder, Bericht `m13a.md`, Version 0.13a, PR.
- **Offen:** nichts; Lino testet (Handy: Bildrate 3D gegen EINFACH).
