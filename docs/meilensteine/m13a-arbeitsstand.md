# M13a – Arbeitsstand

Vergleichsstand 0.12b = `df9b30c` (`git worktree add <ordner> df9b30c`). Bilder: `node tools/m13a-schnappschuss.mjs --strecke alpen --bei 850 --kamera heck`.

- **Teil A fertig:** `js/baeume3d.js`, Werte `CONFIG.baeume3d`. Nadelbäume (Tanne, Fichte, Kiefer, Schneetanne) als 3D-Modelle, 5–6 Formen je Art,
  vier Stufen (Wechsel 48/135/320 m, gerastert überblendet), Zellen 32 m, 1 Zeichenaufruf je Art und Stufe. Standorte kommen unverändert aus `sprites.js`.
  Kamera in der Krone: Baum löst sich auf (`kameraFrei`). Dreiecke an den dichtesten Stellen rund 127'000 (Alpen 850 m).
- **Entscheid Tageszeit:** live umschalten, kein Neuladen (Ton bleibt an, ZUFALL ohne Wartezeit).
- **Offen:** B bis G.
