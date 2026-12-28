# M15 Arbeitsstand

- Vergleichsstand 0.14 = `f6838fd` (`git worktree add ../alt-0.14 f6838fd`). Test: `node tools/m15-test.mjs --alt ../alt-0.14 --nur <teile>`, Bilder: `node tools/m15-bilder.mjs --klein --ort <ordner>`.
- **A fertig:** vier Räder einzeln (`rad0..3`, `reifen` = schlechtestes), `ergaenze()` füllt Stände aus 0.14. Gleiches Muster gefunden: Beulen an der Nase und der Sprung in der Frontscheibe
  sprangen beim zweiten Treffer auf die andere Seite (jetzt `naseL`, `naseR`, `riss`). Reparatur ohne Vorauswahl, leerer Plan fragt nach. Tests s, r grün; m14 m, r, u, h, o grün.
- Offen: B Aufzeichnen, C Geist, D Dateien, E Wiederholung, F Tests, Bericht, Version 0.15.
