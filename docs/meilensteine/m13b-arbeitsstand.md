# M13b – Arbeitsstand (Vergleich 0.13a.1 = 67b68c2)

- **A Zeit NACHT – fertig:** Sätze `nacht` je Strecke, `js/nachthimmel.js` (Mond, Sterne, Sternschnuppe, Nordlicht), Menü, Kürzel N.
- **B Scheinwerfer – fertig:** `js/scheinwerfer.js`, Kegel in `fog_pars_fragment`/`opaque_fragment`, eigene Shader: `KEGEL_DAZU(farbe)`.
- **C Batterie, Licht-Taste, Rücklichter, Cockpit – fertig:** `js/lampen3d.js`, `batterie` je Auto in `js/autos.js`, höchstens 12 Aufrufe je Auto,
  Taste L / Gamepad X / Touch LICHT (`lichtBei`, in 432 Lagen frei).
- **D Reflektoren – fertig:** `js/reflektoren.js` (Marke im vierten Farbwert), Pfosten in `js/nachtwelt.js`; vor allen 39 Kurven blitzt etwas (vorher fehlten 6).
- **E Lichter – fertig:** Lichtkarte (`LICHTKARTE`), Dorflampen, Bogen, Zeitnahme, Stationen, Fackeln, 80 Flutlicht-Masten, Gondeln.
- **F Details – fertig:** Staub nachts nur im Licht, Flusen/Schnee im Kegel, Tieraugen (Alpen 80 m: 8 von 14 sichtbar, Licht aus: 0), Steine am Abend grau
  statt rosa (Alpen Lichtfarbe 1.02/0.60/0.96 → 0.62/0.56/0.61). Pixelvergleich: MORGEN, TAG, ABEND gleich, am Abend ohne Steine verglichen.
- **G Tests und Bericht – fertig:** `tools/m13b-test.mjs` grün, Regression 38 Läufe (33 grün, 5 rot, alle geklärt und wiederholt grün), Bilder, `m13b.md`,
  STAND.md, KONZEPT.md, Version 0.13b. Nacht +10 bis +13 % Bildzeit in Software-Grafik, Laden +0.7 bis +1.1 s.
- Nächster Schritt: Linos Test (Helligkeit, Bildrate nachts, Handy), dann 13c Regen.
