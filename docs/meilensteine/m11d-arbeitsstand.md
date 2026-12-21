# M11d Arbeitsstand (Kameras, mehr Skifahrer)

Ziel: Kameras HECK / VOGEL / HAUBE (C, Gamepad, Touch KAM, STANDARD-KAMERA), mehr Deko-Skifahrer. Version 0.11d.
Test: `node tools/m11d-test.mjs --alt <0.11c.1 = 6eacf88> [--nur a,b]`, Log `/tmp/m11d`.

- **A fertig:** `js/kameras.js`, Taste C, Gamepad 8 BACK/SHARE (wählbar 8/2/4/5/10/11), Touch KAM neben L, Einblendung 1 s,
  STANDARD-KAMERA, Legende. HECK bit-/pixelgleich in allen 3 Etappen (auch Sprünge, alle Sprungkamera-Stufen).
- **B fertig:** Vogel 9 m hoch, 8 m hinter, Winkel zum Auto 46.4°, Blickachse 23–27°, Auto bei y −0.55, Horizont-Sicherung,
  Drehung ≤ 80°/s, Kronen-Ausweichen. Sicht voraus Alpen 1.31× (Ziel 1.5 verfehlt), Finnland 1.87×, Skigebiet 2.77×.
  80'932 Bilder: Auto verdeckt 0, Gelände/Fels/Haus 0, Baumkrone 12 (Finnland/Lanza 073 im Wald), Sprung ≤ 0.34 m/1.37°.
  Billboards: nicht platt (Verhältnis wie Heck), Kipp-Korrektur probiert, nutzlos, entfernt. Bildzeit +10/+9/−3 %.
  Kante in Vogel sichtbar ab 100 m (Kehre 3) / 80 m (Kehre 5). Sprung ohne Zoom (Abstand ±12 %).
- Offen: C Haube, D Skifahrer, E Bericht.
