# M16b – Arbeitsstand

Ziel: Sierra mit Slalom, Schlucht, Tunnel, Dorf, Tieren, Kulisse. Version danach 0.16b. Vergleich: 0.16a (`255c0e3`). Alle Streckenmeter ab 700 liegen 80 m weiter als in `m16a.md`.

- **Teil A fertig:** Slalom (zwei Kurven, Radius 440 m, 12°, bei 425–630 m) und LANDSPRUNG (Kante 806, 27–32 m). `revision: 2`, Länge 7481.8 m. Alle fünf Autos mit Vollgas durch den Slalom,
  0 von 95498 Linien durch den Sand schneller. Testfahrer-Linie: `js/ausweichen.js` (nur Sierra, Feld `fahrlinie`).
- Neue Plätze: Dorf 4070–4310, Brücke 4560–4840, Tunnel 5940–6050, Tiere 600–930 (Sprung!), 2380–2630, 4330–4530, 6380–6470, 7080–7280.
- **Teil B fertig:** `js/schlucht.js`, Feld `schluchten` (Mitte 4700, Brücke 84 m = 4658–4742, 26 m tief), Absturz beidseitig über `absturzSchritt`, Werte `CONFIG.schlucht`, Pace-Note ABGRUND 230 m vorher.
  Baukasten für neue Bauten: `js/bauklotz.js`. Test: `tools/m16b-test.mjs --alt <0.16a> --nur j,s`.
- **Teil C fertig:** `js/tunnel.js`, Feld `tunnel` (5951–6047), Dunkelheit im Shader (`js/scheinwerfer.js`, nur mit Tunnel), Schraube `CONFIG.tunnel.dunkel`; Kameras `welt.tunnel.kamera`/`tauchen`, Hall `ton.hall`, Pace-Note TUNNEL 230 m vorher. Tests t, w.
- **Teil D fertig:** `js/dorf.js`, Feld `dorf` (Tor 4216, Öffnung 3.8 m, Kirche 4138, Fest 4152–4204), Häuser Typ `casa`, `freiraeume.nurNatur`, Klänge `js/sierraton.js` (Musik, Tierlaute und Zug schon drin: `ton.laut(art, x, z)`), Pace-Note ENGES TOR. Vogelkamera taucht (`enge` in `js/main.js`). Test d.
- **Teil E fertig:** `js/hindernisse.js` (Treffer, Schritttempo), `js/tierbild.js` (Figuren), Feld `hindernisse`: Esel 1128, Schafe 2360, Zuschauer 4400 und 7190, Stiere 4925, Ziegen 6425. Lücke 3.4–4.3 m, Strafen 4/2 s, eigene Pace-Notes mit Pfeil zur Lücke. Testfahrer-Linie: `fahrlinie.orte`. Test e.
- **Teil F fertig:** `js/sierrakulisse.js`, Feld `kulisse` (Mühlen 580, 2420–2585, 7270–7340; Burg 5060; Western geradeaus nach 1030; Zug links neben 2090–3370, Abfahrt wenn Auto bei 1980; Geier; Steppenläufer). Test u.
- **Teil G fertig, Meilenstein abgeschlossen:** Eichung der Gegnerzeiten, laufende Rally behält alte Zeiten (`altBis`), Burg umgezogen (5060), alle Tests auf dem Endstand, volle Regression, Bilder. Zahlen und Bekanntes: `docs/meilensteine/m16b.md`.
