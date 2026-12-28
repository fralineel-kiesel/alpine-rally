# M15b – Arbeitsstand

Ziel: fünf Autos neu nach Fotos, Geist besser sichtbar. Version 0.15b, ein Commit je Teil (A bis G), ein PR. Vorlagen: `m15b-vorlagen.md`.

- **Teil A (Geist): fertig.** `js/geist.js`: Schablone (Tiefe + Stencil-Bit 2), Karosserie 55 %, Umriss als ein Zeichenaufruf (m15-test g, gb, o grün) mit 20 Versätzen. Schild: Mini-Fahne 7x5, Name in Mini-Schrift nur, wenn schmaler als der Geist. Bilder: `node tools/m15b-bilder.mjs --nur geist-*`.
- **Teil B (Audan): fertig.** Neuer Baukasten `js/autoform.js` (haut, kabine, huelle, radbogen, brett, rundlampe), Räder `js/autorad.js` (felge je Auto), Auto in `js/autos/rt4.js` (Form, Bemalung, Muster je Lack), Farben in `js/config.js`. Hinterachse eigen: `raeder.zHinten`.
- Prüfen: `node tools/m15b-schau.mjs --auto rt4 --lack alle` (Blatt), `node tools/m15b-bilder.mjs --nur spiel-rt4,service-rt4,rampe-rt4 --klein --ort <ordner>`.
- **Teil C (Delto): fertig** (`js/autos/delto.js`, gemeinsame Bemalungs-Helfer am Ende von `js/autoform.js`).
- **Teil D (Escorta): fertig** (`js/autos/escorta.js`, runde Kotflügel mit `radbogen`).
- **Teil E (073): fertig** (`js/autos/l073.js`, Finnen mit `huelle`, Motor im offenen Heck, Deckel im Service bei z -1.6 bis -1.04).
- **Teil F (Imprexa): fertig** (`js/autos/imprexa.js`). `js/autos.js` ist jetzt nur noch Liste und Erklärung.
- Teil G: offen (Tests anpassen, `tools/m15b-test.mjs`, volle Regression, Bilder, Bericht, Version). Alte Tests, die das Aussehen festschreiben (auto-test a, m8c c, m8e c, m8f a), erst in Teil G anpassen.
