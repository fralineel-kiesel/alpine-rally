# M12a.1 – Arbeitsstand

Ziel: Querungen vom Auto ausgelöst (LÜCKE/SCHWARM), Cockpit-Feinschliff Audan und Lanza 073. Referenz 0.12a (d39edf2).

- **A fertig:** `js/querung.js` neu (weg → wartet → läuft → fertig), Daten je Kreuzung in `strecken/skigebiet.js` (art, plan, versteck),
  revision 6. LÜCKE: 2940, 2140, 4090 m; SCHWARM: 350, 3200 m. Verstecke: Felsen bzw. Schneehaufen bei −9 m.
- Messwerte A: LÜCKE lenkend 149/150 trefferfrei (+0.0 s), SCHWARM bremsend 40/40 trefferfrei (+2.4 … +3.1 s), ohne Bremsen
  1–3 Treffer (+2.6 … +7.3 s), Trödeln bringt nichts, Stehen nie getroffen, 0 sichtbares Auftauchen, Bildzeit +0.4 %.
- Alpen/Finnland/Skigebiet Fahrphysik bit-gleich, HECK/VOGEL/HAUBE pixelgleich (Test u1).
- Pace-Note SKIFAHRER überall 175 m vorher; dafür erscheint KUPPE 2074 m nicht mehr (Kurve + SKIFAHRER belegen beide Plätze).
- **B fertig:** Kombi-Instrument (110 x 66 Pixel, drei Uhren 45/51/21 Pixel bei 320x180, Lampe), HUD-Tacho im Cockpit weg, Lenkrad halb im
  Bild (Oberkante 43 %), Aussenhaut hinter der Scheibe im Cockpit weg (js/car.js `cockpitHaut`), Innenraum kippt mit dem Blick.
- **C fertig:** `js/cockpitbild.js` (gemalte Details, eine Textur), Spiegel mit Halterung, Wischer; 9 Zeichenaufrufe, 366/358 Dreiecke.
- Offen aus A: im COCKPIT 2940 m nur 2.2 s Vorwarnzeit (Säule), nach Teil B/C nochmals messen.
- Tests: `node tools/m12a1-test.mjs --alt <0.12a> [--nur a,b]`.
