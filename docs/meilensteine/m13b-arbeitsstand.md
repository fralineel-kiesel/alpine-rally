# M13b – Arbeitsstand (Vergleich 0.13a.1 = 67b68c2)

- **A Vierte Zeit NACHT – fertig.** Sätze `nacht` in allen drei Strecken, Menü, ZUFALL, Kürzel N. `js/nachthimmel.js`: Mond, 1500 Sterne,
  Sternschnuppe (alle 20 bis 60 s), Nordlicht (Finnland). Mond je Strecke dort, wo man ihn am öftesten sieht (Alpen 78/21 Grad, Finnland
  90/19, Skigebiet 82/20). Werkzeug: `tools/m13b-schnappschuss.mjs`.
- **B Scheinwerfer – fertig.** `js/scheinwerfer.js`: Kegel in den Bausteinen `fog_pars_fragment` und `opaque_fragment`, gemeinsames Zahlenfeld
  `uKegel`, gilt für jedes Material mit Nebel; eigene Shader rufen `KEGEL_DAZU(farbe)`. Schrauben: `CONFIG.scheinwerfer`. Pixelvergleich
  (`tools/m13b-test.mjs --alt <0.13a.1> --nur p`): 168 Bilder in MORGEN, TAG, ABEND gleich.
- **C Batterie, Licht-Taste, Rücklichter, Cockpit – fertig.** `js/lampen3d.js` (Batterie und Leuchten, höchstens 12 Zeichenaufrufe je Auto),
  Lage je Auto in `js/autos.js` (`batterie`), Garage LAMPENBATTERIE, Taste L / Gamepad X / Touch LICHT (`lichtBei` in `js/touchlayout.js`,
  freier Platz in 432 Lagen gerechnet), nachts nur die Uhren hell. Pixelvergleich weiter gleich.
- **D Reflektoren und Fern-Sicht – fertig.** `js/reflektoren.js`: Marke im vierten Farbwert, kein zusätzlicher Zeichenaufruf. `js/nachtwelt.js`: Pfosten
  nur nachts, nur wo nichts blitzt (Alpen 48, Finnland 38, Skigebiet 14). Prüfung `ORIENTIERUNG`: vor allen 39 Kurven blitzt etwas (vorher fehlten 6).
- Nächster Schritt: E Lichter an der Strecke (in `js/nachtwelt.js`), dann F Details, G Tests und Bericht.
