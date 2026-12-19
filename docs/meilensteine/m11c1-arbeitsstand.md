# M11c.1 – Arbeitsstand (Skigebiet-Feinschliff)

- Vergleich 0.11c = 89e3424, 0.11b.1 = b15aaa3 (Worktrees). Test: `node tools/m11c1-test.mjs --alt <0.11c> [--nur a,b] [--lang]`.
- **A:** Riesen-Skifahrer = Mitwachsen ab 50 m ohne Sichtweite (0.11c am Start 395 Pixel vor Himmel/Bergen). Jetzt 2-m-Bild
  fest, Sichtweite 180 m, Felsgruppen als Verdeckung (32 Endpunkte unsichtbar), Auslauf 100 / 93 m, Sturz liegen 1.5 s.
- **B:** js/skifahrerbild.js, 16 Bilder × 3 Stufen, 9 Jacken; Farbkontrast ≥ 100 (Helligkeit 3–96); Kosten +0.6 %.
- **C:** Hangband (Rand 2 m, 65°, 12 m), Sichtstreifen frei, 17 niedrige Stangen je Kante, Warndreieck 100 m vorher innen.
  Kante ab 70 m sichtbar (Strassenkuppe ~60 m vor der Kehre). Rücksetzpunkt +5 m → Abstürzen ≥ +10.33 s.
- **D:** Kabinen-Sprites, 5 Masten 19–30 m, Tal- und Bergstation mit Seilscheibe, Umlauf 8 Kabinen; Kosten +3.4 %.
- **E:** Gruppen ≤ 2, Skifahrer 10 m/s, folge 0.1 s: Belegung mit Bankett 1.50–1.65 s, 87–89 % frei; Warten im Mittel 0.10 s,
  höchstens 1.80 s (0.11c 2.07; Ziel 1.5 VERFEHLT, 8 von 400 Fahrten); Durchbrettern ≥ +1.61 s. Ton: Absturz −4.8, Treffer
  −4.1 dBFS Spitze (Wums −2.8), Gleiten nah, Pause −22 dB, LAUTSTÄRKE −6 dB bei 50 %. Tests ab–af grün.
- Panne: Commit B mit 16 Zeilen Arbeitsstand (Limit 15), gepusht; seitdem Zeilenzahl vor jedem Commit geprüft.
- Offen: F (m11c-Test angepasst, overlay-test, Bilder, Bericht, Version, revision 4, --lang).
