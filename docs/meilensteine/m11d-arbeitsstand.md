# M11d Arbeitsstand (Kameras, mehr Skifahrer)

Ziel: Kameras HECK / VOGEL / HAUBE (C, Gamepad, Touch KAM, STANDARD-KAMERA), mehr Deko-Skifahrer. Version 0.11d.
Test: `node tools/m11d-test.mjs --alt <0.11c.1 = 6eacf88> [--nur a,b]`, Log `/tmp/m11d`.

- **A fertig:** `js/kameras.js` (VOGEL/HAUBE als Zusatz nach der unveränderten Heckkamera, Übergang 0.4 s), Taste C (Aktion
  `kamera`, belegbar), Gamepad-Knopf 8 BACK/SHARE (wählbar: 8, 2, 4, 5, 10, 11 = im Rennen freie Knöpfe), Touch KAM rechts neben L
  (andere Knöpfe/Bild wie 0.11c.1, 78 Layouts geprüft), Einblendung 1 s (de/en, nicht bei HUD aus), STANDARD-KAMERA (gilt ab
  Start/Neustart, in der Pause gewählt sofort), Legende 11 + 9 Zeilen. Sprungkamera nur HECK (VOGEL/HAUBE ohne Zoom/Ruck).
- Tests a–e grün; f/f2: HECK bit-/pixelgleich (Skigebiet Testfahrer, 10 Stellen, 6 Bildfolgen inkl. Sprünge), Alpen/Finnland.
- Offen: B Vogel (Winkel, Sprites, Durchdringung, Sicht voraus, Bildzeit), C Haube, D Skifahrer, E Bericht.
