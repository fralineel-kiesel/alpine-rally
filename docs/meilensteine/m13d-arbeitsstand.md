# M13d Arbeitsstand (Rally-Modus)
Vergleichsstand 0.13c = 16fe4f7. Teile A bis G, je ein Commit.
- **A fertig:** Fernlicht `hell` 0.69 / 0.78 (gemessen im Bild im Mittel ca. 15 % dunkler, vorher 0.86 / 1.0). Fernlicht ist schmaler als das
  Abblendlicht, darum leuchtet der Abblend-Kegel jetzt als Untergrenze mit (`uKegel[21]` in `js/scheinwerfer.js`): nie dunkler als Abblendlicht.
  Cockpit-Grund: `fillRect` aus dem Kommentar geholt. Wächter kannte hinter Kommentaren nur Zuweisungen, neu auch Aufrufe (`a.b(…);`).
- Offen: B Rally-Ablauf, C Gegner, D Neustart/Abbruch, E Service-Park, F Siegerehrung, G Tests und Bericht.
