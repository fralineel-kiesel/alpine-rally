# M13a – Arbeitsstand

Vergleichsstand 0.12b = `df9b30c` (`git worktree add <ordner> df9b30c`). Bilder: `node tools/m13a-schnappschuss.mjs --strecke alpen --bei 850 --kamera heck`.

- **Teil A fertig:** `js/baeume3d.js`, Werte `CONFIG.baeume3d`. Nadelbäume (Tanne, Fichte, Kiefer, Schneetanne) als 3D-Modelle, 5–6 Formen je Art,
  fünf Stufen (Wechsel 48/130/300/560 m, gerastert überblendet), Zellen 32 m, 1 Zeichenaufruf je Art und Stufe. Standorte kommen unverändert aus `sprites.js`.
  Kamera in der Krone: Baum löst sich auf (`kameraFrei`).
- **Teil B fertig:** Laubbaum und Birke; EINSTELLUNGEN → BÄUME (3D/EINFACH, `einstellungen.baeume`). Max. Dreiecke Alpen 116k, Finnland 132k, Skigebiet 59k
  (`dreieckeZiel` rückt im dichten Wald die Grenzen näher), höchstens 15 Aufrufe. Bildzeit gegen 0.12b: Alpen −4 %, Finnland −6 %, Skigebiet −10 %.
- **Tests:** `node tools/m13a-test.mjs --alt <0.12b> --nur b,d,k,p` grün (t = Bildzeit allein laufen lassen). `tools/m13a-baumschau.mjs` = alle Arten alt/neu.
- **Teil C fertig:** `js/tageszeit.js`, Feld `tageszeiten` je Strecke (Format in `docs/strecken-format.md`), live umgeschaltet (20 ms, kein Neuladen).
  Etappenwahl Zeile ZEIT, ZUFALL, Bestzeiten mit Kürzel M/T/A. Tests m, z, o grün; p (pixelgleich) grün. Testschalter `?zeit=abend`, `?himmel=alt`.
- **Teil D fertig:** Sätze `abend` (Alpen: Alpenglühen, Sonne 312°/18°; Skigebiet: rosa Schnee, 322°/20°) und Finnland `tag`; Cockpit und Leute gedämpft (`ton`).
- **Teil E fertig:** Sätze `morgen` (kühl, Dunst ab 25–40 m, Sonne auf der anderen Seite), `js/nebelbaenke.js` (Bänke + Bodennebel; beim Bauen fallen alle Sichtlinien
  zur Strasse bis 320 m weg). Test n: 0 verdeckte Punkte in 12 Läufen. Erster Wechsel auf Morgen 160–330 ms, danach 10–35 ms.
- **Offen:** F, G.
