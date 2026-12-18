# M11c Arbeitsstand (Skigebiet-Gefahren, Version 0.11c)

Referenz 0.11b.1 = b15aaa3 (`git worktree add /tmp/alt-0111b1 b15aaa3`). Tests: `node tools/m11c-test.mjs --alt <0.11b.1> --nur a,b`.

- **A:** `freiraeume` (Korridore 2940/3200 m, Abfahrt-Kehre): 67 Tannen, 13 Steine weg, 0 Objekte im Korridor. `startZiel.breite`
  10 m (Bogen 3.90 m hinter der Kante wie Alpen). Pause→Weiter: Last-Wackler (0.11b.1 unter Last rot), Test jetzt Bild für Bild.
- **B:** Kanten 1031–1081 / 1511–1561 m links, 12 m tief, Absturz wie Wasser (3.6 s, keine eigene Strafzeit), zurück wo die
  Strasse verlassen wurde (≤ 20 m). Absturz +10.2…+11.1 s langsamer; Hang 0 + 2 Absicht; Sicht 100 m 4 px, Kontrast 67–69.
- **C:** js/querung.js, Takt 10 s (2940 m) / 9 s, Phase 0 / 4.5 s, Gruppe 1–3, Strasse je Skifahrer 2.0 s belegt, 81–84 % frei.
  Treffer −48 %, +2 s. Durch mit Treffer ≥ +1.48 s langsamer als warten; warten Mittel +0.14 s, max 2.07 s (Ziel 1.5 verfehlt).
- Bildzeit am 60-Hz-Anschlag; Zeichenzeit (Minimum) 83.2 → 82.7 ms: Kosten nicht messbar.
- C-Commit hatte diese Datei mit 18 Zeilen (Fehler, ohne Force-Push nicht änderbar): in D gekürzt.
- **D:** ABGRUND (rot) / SKIFAHRER (gelb), 175 m Vorlauf, je 2; Legende 23 Symbole vollständig (Lücke „schnee“ ergänzt); Ton nicht gebaut.
- **E:** 80/80 + t/t2 grün; Regression: pacenotes/m11a1 nachgeführt (Erwartung alt), overlay-Wackler auch in 0.11b.1. PR.
