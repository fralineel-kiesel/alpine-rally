# M13b – Arbeitsstand (Vergleich 0.13a.1 = 67b68c2)

- **A Vierte Zeit NACHT – fertig.** Sätze `nacht` in allen drei Strecken, Menü, ZUFALL, Kürzel N. `js/nachthimmel.js`: Mond, 1500 Sterne,
  Sternschnuppe (alle 20 bis 60 s), Nordlicht (Finnland). Mond je Strecke dort, wo man ihn am öftesten sieht (Alpen 78/21 Grad, Finnland
  90/19, Skigebiet 82/20). Werkzeug: `tools/m13b-schnappschuss.mjs`.
- **B Scheinwerfer – fertig.** `js/scheinwerfer.js`: Kegel in den Bausteinen `fog_pars_fragment` und `opaque_fragment`, gemeinsames Zahlenfeld
  `uKegel`, gilt für jedes Material mit Nebel; eigene Shader rufen `KEGEL_DAZU(farbe)`. Schrauben: `CONFIG.scheinwerfer`. Pixelvergleich
  (`tools/m13b-test.mjs --alt <0.13a.1> --nur p`): 168 Bilder in MORGEN, TAG, ABEND gleich.
- Nächster Schritt: C Lampenbatterie, Licht-Taste, Rücklichter, Cockpit.
