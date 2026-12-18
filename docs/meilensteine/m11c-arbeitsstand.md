# M11c Arbeitsstand (Skigebiet-Gefahren, Version 0.11c)

Referenz 0.11b.1 = b15aaa3 (`git worktree add /tmp/alt-0111b1 b15aaa3`). Tests: `node tools/m11c-test.mjs --alt <0.11b.1> --nur a,b`.

- **A fertig:** Streckenfeld `freiraeume` (js/freiraum.js): Korridore 2940/3200 m (±13 m längs, quer −27.5…+87.5 bzw. umgekehrt),
  Tannengruppe Abfahrt-Kehre 2790–2850 m. Entfernt: 67 Tannen, 13 Steine; im Korridor 0 Objekte.
- Start/Ziel: Streckenfeld `startZiel.breite` 10 m (Standard 7), Bogen 3.90 m hinter der Kante wie Alpen; Dorf 0–200 m und Ziel
  4205–4400 m je 10 m breit (Einmündung 4178 m bleibt 7 m).
- Pause→Weiter: wackliger Test (Erwartung alt): 0.11b.1 ohne Last grün (+0.075 s), mit Last rot (+0.150 > 0.11). Neu Bild für
  Bild gemessen (erster Schritt ≤ Bildzeit + 1 Physik-Schritt, höchstens 0.1 s), 3× grün und unter Last grün. Spiel: kein Fehler.
- A-Tests: a, b, c, d, e grün (Alpen/Finnland 25/25 bit-gleich, 18 Bilder pixelgleich).
- **B fertig:** js/absturz.js, Kanten 1031–1081 / 1511–1561 m links, 12 m tief; Absturz wie Wasser (3.6 s, keine eigene
  Strafzeit), zurück wo die Strasse verlassen wurde (≤ 20 m). Tests f–l grün: 20/20 Abstürze, Absturz +10.2…+11.1 s,
  Hang 0 + 2 Absicht, Sicht 100 m 4 px/Kontrast 64–69 (Gelände verdeckt alles unter 3 m), Testfahrer wie 0.11b.1.
- **C fertig:** js/querung.js, Takt 10 s/Phase 0 (2940 m), 9 s/4.5 s (3200 m), Gruppe 1–3, 7.5 m/s, Strasse je Skifahrer 2.0 s
  belegt, 81–84 % frei. Treffer −48 %, +2 s, purzelt. Fair: durch mit Treffer ≥ +1.48 s langsamer als warten; warten im Mittel
  +0.14 s, max 2.07 s (Ziel ca. 1.5 s verfehlt). Sicht 96/108 m: 9/7 px (Mindestgrösse ab 50 m). Bildzeit am 60-Hz-Anschlag.
- Offen: D (teilD.py im Scratch), E.
