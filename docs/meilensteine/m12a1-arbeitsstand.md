# M12a.1 – Arbeitsstand

Ziel: Querungen vom Auto ausgelöst (LÜCKE/SCHWARM), Cockpit-Feinschliff Audan und Lanza 073. Referenz 0.12a (d39edf2).

- **A bis D fertig** (4 Commits), Version 0.12a.1, revision 6. Bericht: `docs/meilensteine/m12a1.md`.
- A: `js/querung.js` (weg → wartet → läuft → fertig), Daten in `strecken/skigebiet.js`. LÜCKE 149/150, SCHWARM 40/40 trefferfrei.
- B/C: `js/innenraum.js` (Lage in Bildpixeln), `js/cockpitbild.js` (gemalte Details), Kombi-Leinwand in `js/main.js`.
- D: in 2940 und 3200 m fährt der Vorderste früher los (Vorwarnzeit aus tiefen Kameras), Legende „BREMSEN, LENKEN“, alte Tests angepasst.
- Regression: 21 von 27 grün, 5 „Erwartung alt“ angepasst, 1 zeitabhängig (allein grün).
- Offen: KUPPE 2074 m ohne Ansage, Vorwarnzeit 3200 m im COCKPIT 2.4 s, alle Lücken rechts der Mitte, Handy ungetestet.
