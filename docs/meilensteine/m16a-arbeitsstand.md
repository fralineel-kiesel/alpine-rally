# M16a – Arbeitsstand

Ziel: Etappe SIERRA SECA, Tiefsand, Sandsturm, weniger Touch-Knöpfe. Version danach 0.16a. Vergleich: 0.15b (`77ce049`).

- **Teil A fertig:** NOTES und LICHT weg, SELECT = Licht, SELECT/START spiegelbildlich und gleich breit; Einstellung `hudAn` (Taste H = derselbe Wert).
  270 Layouts (Fenster, Safe-Area, Grösse, gespiegelt): alle anderen Knöpfe und das Bild auf den Punkt wie 0.15b, nichts überdeckt sich.
- **Teil B fertig:** `strassenrand.tiefsand`, `wetter: 'sandsturm'`. Tiefsand: Vollgas 29 km/h, bergauf (30 %) 20, rückwärts bergauf -21, alle Autos gleich;
  160 km/h ohne Gas nach 1/2/3 s: 84/45/23 km/h. Sicht im Sandsturm 250–270 m (trocken 3600).
- **Teil C fertig:** `strecken/sierra.js` (7401.8 m, Asphalt 33 %, Entwurf `tools/sierra-entwurf.mjs`). Riesensprung Kante 2900 (74 m mit rt4, 62 m Escorta), 4 mittlere 22–30 m.
  Kein Sprung bringt Zeit (`tools/m16a-spruenge.mjs`), keine Linie durch den Sand ist schneller (`tools/sand-abkuerzungen.mjs`), dafür Trockenmauern (`fangnetze`, art `mauer`).
  Testfahrer flott: rt4 4:05, delto 4:06, escorta 4:08, imprexa 4:05, l073 4:10–4:19 (rutscht wie in Finnland leichter weg).
  Plätze M16b: Tabelle in `m16a.md` (Brücke 4480–4760, Tunnel 5860–5970, Dorf 3990–4230).
- **Teil D fertig:** Kakteen, Oliven, Agaven, rote Blöcke, Tafelberge nah (`js/tafelberge.js`) und fern (`berge.form`), Fincas, Ruinen, vier Tageszeiten. Daten in `strecken/sierra.js`.
- **Teil E fertig:** Etappenwahl, Rally 4/8 (Anker `sierra` 262.5 s VORLÄUFIG), `tools/m16a-test.mjs`, alte Tests angepasst, Regression, Bilder, Bericht `m16a.md`, Version 0.16a.
- Offen: Linos Review, seine Zeit als Anker eintragen, dann M16b (Plätze siehe oben).
