# M11c.1 – Arbeitsstand (Skigebiet-Feinschliff)

- Vergleichsstand 0.11c = 89e3424 (Worktree), Test: `node tools/m11c1-test.mjs --alt <0.11c> [--nur a,b]`.
- **Teil A fertig:** Ursache der Riesen-Skifahrer: Mitwachsen ab 50 m (Faktor d/50, z. B. aus 1.5 km 30× = 100 m hoch) und keine
  Sichtweite; 0.11c am Start: 395 Skifahrer-Pixel vor Himmel/Bergen. Jetzt: Sprite 1.85 m (Person 1.7 m), fest; Sichtweite 180 m.
- Höhe × Entfernung konstant (Abweichung −1.9 … +0.1 %); Figur 640x360: 16.9 / 8.4 / 4.1 / 2.9 px bei 30/60/100/150 m.
- Neue Felsgruppen (`felsgruppen`, js/felsgruppen.js): 2918 m rechts 56 (Start 2940), 2960 m links 98 (Ende 2940 = Start 3200,
  Fuss der Geländestufe), 2186 m links 36 und 3224 m rechts 36 (Start der Pisten). Ende 3200 m: natürliche Kante (rechts 100 m).
- Pisten: Ende hinter der Geländekante (Anteil 0.7 / 0.5). Auslauf ab Bankett: 100 m (2940) / 93 m (3200).
- Sturz: purzeln 0.5 s, liegen 1.5 s, aufstehen 0.5 s, fährt weiter bis ans verdeckte Ende.
- Tests A: a, b, d, e, f, g grün (Alpen/Finnland 25/25 bit-gleich, 18 Bilder pixelgleich, Takt bis 0.01 s gleich wie 0.11c).
- **Teil B fertig:** js/skifahrerbild.js: Atlas 16 Bilder (Seite 3, vorn 3, hinten 3, Fall 4, liegt, aufstehen 2) × 3 Stufen
  (32/16/8 px, gross ab 20 px Figur, mittel ab 10), 9 Jacken (eine weiss gemustert), 4 Hosen, 5 Helme, Farben im Shader.
  Kontrast Jacke/Schnee: Farbe ≥ 100 Stufen (Helligkeit allein 3–96; Piste ist grau-blau ~133). Kosten +0.6 %.
  Vorschau: `node tools/skifahrer-vorschau.mjs` → screenshots/m11c1/01-skifahrer-blatt.png. Tests h–m grün.
- Offen: Teile C–F.
