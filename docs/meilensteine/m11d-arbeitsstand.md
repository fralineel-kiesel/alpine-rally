# M11d Arbeitsstand (Kameras, mehr Skifahrer)
Test: `node tools/m11d-test.mjs --alt <0.11c.1 = 6eacf88> [--nur a,b] [--lang]`, Log `/tmp/m11d`.

- **A fertig:** `js/kameras.js`, C, Gamepad BACK/SHARE (wählbar), Touch KAM neben L, Einblendung 1 s, STANDARD-KAMERA, Legende.
- **B fertig:** Vogel 9 m hoch, 8 m hinter, Winkel zum Auto 46.4°, Blickachse 23–27°, Auto bei y −0.55, Horizont-Sicherung,
  Drehung ≤ 80°/s, Kronen-Ausweichen. Sicht voraus Alpen 1.31× (Ziel 1.5 verfehlt), Finnland 1.87×, Skigebiet 2.77×.
  80'932 Bilder: Auto verdeckt 0, Gelände/Fels/Haus 0, Baumkrone 12 (Finnland/Lanza 073 im Wald), Sprung ≤ 0.34 m/1.37°.
  Billboards: nicht platt (Verhältnis wie Heck), Kipp-Korrektur probiert, nutzlos, entfernt. Bildzeit +10/+9/−3 %.
  Kante in Vogel sichtbar ab 100 m (Kehre 3) / 80 m (Kehre 5). Sprung ohne Zoom (Abstand ±12 %).
- **C fertig:** Haube fest an der Karosserie, Punkt je Auto (Haube 14–19 % der Höhe), Nicken/Rollen ≤ 0.8° (gemessen 0.70/0.80),
  Blick zur Strasse voraus (≤ 7.4°), Wums-Ruck 0.66° (0.48 s), Landung 0.39°, Sprung ohne Zoom. Anstieg 44 m / Gefälle 206 m
  Strasse voraus. 80'932 Bilder: nie im Gelände, Drehung gegen Karosserie ≤ 0.37°/Bild. Lack = gewählte Lackierung (alle).
- **D fertig:** 20 Pisten à 12 (Lift-Schlange: Neustart nur unbeobachtet, 0 sichtbar in HECK/VOGEL/HAUBE), 3 Gruppen, Sichtweite
  250 m. Zähler HECK Mittel 3.4 (0.11c.1: 0.0), ≥ 5 an 31 % – Ziel verfehlt. Bildzeit +0.6 %. Nah an der Strasse: offen.
- **E:** Version 0.11d, Bilder `screenshots/m11d/`, Bericht `docs/meilensteine/m11d.md` (Arbeitsstand in D 16 Zeilen).
