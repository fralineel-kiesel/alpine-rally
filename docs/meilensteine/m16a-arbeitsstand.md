# M16a – Arbeitsstand

Ziel: Etappe SIERRA SECA, Tiefsand, Sandsturm, weniger Touch-Knöpfe. Version danach 0.16a. Vergleich: 0.15b (`77ce049`).

- **Teil A fertig:** NOTES und LICHT weg, SELECT = Licht, SELECT/START spiegelbildlich und gleich breit; Einstellung `hudAn` (Taste H = derselbe Wert).
  270 Layouts (Fenster, Safe-Area, Grösse, gespiegelt): alle anderen Knöpfe und das Bild auf den Punkt wie 0.15b, nichts überdeckt sich.
  Bilder: `node tools/m16a-touchbilder.mjs --aus <ordner>`.
- **Teil B fertig:** `strassenrand.tiefsand`, `wetter: 'sandsturm'`. Tiefsand: Vollgas 29 km/h, bergauf (30 %) 20, rückwärts bergauf -21, alle Autos gleich;
  160 km/h ohne Gas nach 1/2/3 s: 84/45/23 km/h. Sicht im Sandsturm 250–270 m (trocken 3600).
- Offen: C Strecke, D Look, E Einbinden/Tests/Bericht. Alte Tests (m9a, m9a1, m9a2, m13b y, overlay) erwarten noch NOTES/LICHT: Teil E.
