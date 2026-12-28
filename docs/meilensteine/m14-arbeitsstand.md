# M14 Arbeitsstand (Schäden am Auto)

- Vergleichsordner 0.13f: `git worktree add <ordner> 8036eb5`. Test: `node tools/m14-test.mjs --alt <ordner> [--nur m,b,...]`.
- **A fertig:** `js/schaden.js` (Modell, Speichern, Probeschalter `?schaden=motor:80`), Einbau in `main.js` (`schadenSchritt`), Rally-Stand (`schaden`, `schadenZiel`), Zeile SCHÄDEN in der Einzeletappe (Standard AUS).
- Gemessen: ohne Schaden bit-gleich zu 0.13f. Normale Fahrten des Testfahrers machen keinen Schaden, Landungen erst ab 8.5 m/s.
- Offen: B Fahrwirkung, C HUD und Ton, D Service-Plan, E Optik, F Gegner-Pech, G Tests, Bericht, Version 0.14, Pull Request.
