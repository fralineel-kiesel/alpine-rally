# M11c.1 – Arbeitsstand (Skigebiet-Feinschliff)

- Vergleich 0.11c = 89e3424 (Worktree), Test: `node tools/m11c1-test.mjs --alt <0.11c> [--nur a,b]`.
- **A:** Riesen-Skifahrer = Mitwachsen ab 50 m ohne Sichtweite (0.11c am Start 395 Pixel vor Himmel/Bergen). Jetzt 2-m-Bild
  (Person 1.7 m) fest, Sichtweite 180 m; Felsgruppen als Verdeckung, Auslauf 100 / 93 m, Sturz liegen 1.5 s, weiterfahren.
- **B:** js/skifahrerbild.js, 16 Bilder × 3 Stufen, 9 Jacken; Farbkontrast ≥ 100 (Helligkeit 3–96); Kosten +0.6 %.
- **C:** Hangband (Rand 2 m, Lippe r 1.5, 65°, Fuss r 6, 12 m), Gelände ≥ 20 cm darunter; Sichtstreifen frei (Bäume, 9 Findlinge,
  Heustadel, Kehrenschild/Chevrons, Netze 905–1020 / 1388–1500 weg), 17 niedrige Stangen je Kante, Warndreieck 100 m vorher innen.
  Kante erst ab 70 m sichtbar: Strassenkuppe ~60 m vor der Kehre (Sichtlinie 2 m darunter), Verlauf darf nicht ändern.
  Rand schmaler → Abstürzen +9.96 s statt ≥ 10.2: Rücksetzpunkt 5 m weiter zurück (zurueckMehr, ≤ 20 m) → +10.33 s. Tests n–u grün.
- Panne: Commit B mit 16 Zeilen Arbeitsstand (Limit 15), gepusht; ab jetzt Zeilenzahl vor jedem Commit geprüft.
- **D:** js/gondelbild.js (Kabine 3 Stufen × 3 Pendel-Bilder, 6 Farben), js/seilbahn.js neu: 5 Masten 19–30 m (0.11c 6 bis 39 m)
  auf den Kuppen, Kettenlinie, Tal- und Bergstation (Perron, Halle, Dach, Seilscheibe, Schild, oben Terrasse), Umlauf 481 s,
  8 Kabinen, 5.5 m/s, in der Station 1 m/s. Linie 75 → 2020 m (46.7 %). Kosten +3.4 % (gegen 0.11c +0.4 %). Tests v–aa grün.
- Offen: E (Takt, Ton), F.
