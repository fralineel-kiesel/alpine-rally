# M12a.2 – Arbeitsstand

Ziel: das Cockpit lebt (Audan Quarto, Lanza 073). Referenz 0.12a.1 (213e548), 0.12a (d39edf2). Tests: `tools/m12a2-test.mjs`.

- **A fertig:** `cockpitSicht(an)` (`js/car.js`) ist der einzige Schalter Innenraum/ganzes Auto. Test a/a2 grün, alter Stand rot.
- **B fertig:** `kippen()` weg, Auto starr. `cockpitZiel` (`js/kameras.js`) = Kopf, Werte `kamera.modi.cockpit.bewegung`. Messung
  `tools/m12a2-bewegung.mjs`. M12a: Kurve 0°, Luft +6…12, Landung −3 px; M12a.1: 0; neu: Kurve 2.8–3.5°, Bremsen −5, Gas +4,
  Luft +8…9, Landung −2…−9, Rütteln ±1 px, alles zusammen höchstens ±9.6 px. Tests b, c, e, f grün.
- **C fertig:** `lenkradForm` neu (Masse in Pixeln, parallel zum Bild = kreisrund, Radius 69, Kranz 12.5 statt 7.7 Pixel). Uhren höher,
  Ladedruck-Uhr rechts neben dem Kranz, Zeiger 2 Pixel breit, Blick 5.5° nach unten. Unten verdeckt 42–47 %. Tests g, h grün.
  Nebenbei: Staub/Schneestaub erschien im Innenraum (`staubAb`, `js/staub.js`), behoben.
- **D fertig:** Käfig (`rohre`), Schalthebel (`hebelBewegen`, js/main.js), Konsole, Innenspiegel, Tripmaster, Feuerlöscher, nur Daten je
  Auto. 11 Zeichenaufrufe, 1650 Dreiecke, Bildzeit −0.3 / +3.1 % gegen HAUBE (Innenraum wird zuerst gezeichnet). Tests d, i–m grün.
- **E fertig:** Version 0.12a.2, Regression 29/29 grün, alte Cockpit-Erwartungen in m12a/m12a1 begründet angepasst (Liste im Bericht).
  Audan: Armaturenbrett rechts tiefer, damit man wieder mehr Haube sieht (306 Pixel, 0.12a.1: 517). Bericht: `docs/meilensteine/m12a2.md`.
