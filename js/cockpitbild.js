// Pixel-Bilder für die Details im Cockpit (Meilenstein 12a.1): Lüftungsgitter, Schalter, Radio, Drehregler, Handschuhfach, Alublech
// mit Nieten, Kippschalter, Sicherungen, Zusatzuhren, Türverkleidung, Spiegelglas. Alles im Code gezeichnet, einmal beim Bauen des Autos
// auf eine gemeinsame Leinwand (ein Zeichenaufruf für alle Details eines Autos). Welche Details ein Auto hat, steht nur in den Daten
// (CONFIG.innenraum.autos[id].details: { art, bild: [x, y, Breite, Höhe], … }); ein neues Auto braucht keinen neuen Code.
// Jede Zeichnung bekommt M = { b, h, r(x, y, b, h, farbe) } mit dem Ursprung links oben und den Eintrag d (eigene Farben, Anzahl).

const kasten = (M, x, y, b, h, f, hell, dunkel) => { M.r(x, y, b, h, f); M.r(x, y, b, 1, hell); M.r(x, y, 1, h, hell); M.r(x, y + h - 1, b, 1, dunkel); M.r(x + b - 1, y, 1, h, dunkel); };
// gefüllter Kreis (Mitte in halben Pixeln erlaubt)
const kreis = (M, cx, cy, r, f) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) M.r(x, y, 1, 1, f); };

export const COCKPIT_BILDER = {
  // Platte (Mittelkonsole): Fläche mit heller Ober- und dunkler Unterkante, Schrauben in den Ecken
  platte(M, d) {
    kasten(M, 0, 0, M.b, M.h, d.farbe || '#26272c', d.hell || '#44464d', d.dunkel || '#121316');
    if (d.schrauben) for (const [x, y] of [[2, 2], [M.b - 4, 2]]) { M.r(x, y, 2, 2, '#6e7078'); M.r(x, y, 1, 1, '#9a9ca4'); }
  },
  // Lüftungsgitter: Rahmen, waagrechte Lamellen (hell oben, dunkel unten), senkrechter Steg mit Schieber
  luefter(M) {
    kasten(M, 0, 0, M.b, M.h, '#0c0d0f', '#55575f', '#17181b');
    for (let y = 2; y < M.h - 2; y += 3) { M.r(2, y, M.b - 4, 1, '#5b5e67'); M.r(2, y + 1, M.b - 4, 1, '#2a2c31'); }
    const m = M.b >> 1; M.r(m, 2, 1, M.h - 4, '#33353b'); M.r(m - 1, (M.h >> 1) - 1, 3, 3, '#8a8d96');
  },
  // Reihe von Wippschaltern (80er): dunkle Tasten mit farbigem Zeichen
  schalter(M, d) {
    const n = d.anzahl || 4, b = Math.floor((M.b + 1) / n) - 1, F = d.farben || ['#d8b828', '#e05038', '#58b060', '#c8ccd4'];
    for (let i = 0; i < n; i++) { const x = i * (b + 1); kasten(M, x, 0, b, M.h, '#16171a', '#4a4c54', '#08090a'); M.r(x + (b >> 1) - 1, 2, 3, 2, F[i % F.length]); }
  },
  // Radio: Blende, zwei Drehknöpfe, grüne Anzeige mit Strichen, Kassettenschlitz
  radio(M) {
    kasten(M, 0, 0, M.b, M.h, '#1a1b1e', '#5a5c64', '#0a0b0c');
    const m = M.h / 2 - 0.5; for (const x of [4, M.b - 5]) { kreis(M, x, m, 3, '#8a8d96'); kreis(M, x, m, 1.6, '#3a3c42'); M.r(x, 2, 1, 2, '#e8e8e0'); }
    M.r(9, 2, M.b - 18, 4, '#16361e'); for (let x = 11; x < M.b - 11; x += 3) M.r(x, 3, 1, 2, '#62d878'); M.r((M.b >> 1) + 1, 2, 1, 4, '#ff6a40');
    M.r(9, 8, M.b - 18, 2, '#050506'); M.r(9, 10, M.b - 18, 1, '#44464d');
  },
  // Drehregler der Heizung mit Strich und blau-rotem Bogen
  regler(M, d) {
    const n = d.anzahl || 3, s = M.b / n, r = Math.min(s, M.h) / 2 - 1.2;
    for (let i = 0; i < n; i++) {
      const cx = Math.round(s * (i + 0.5)) - 0.5, cy = M.h / 2 - 0.5; kreis(M, cx, cy, r + 1, i === 0 ? '#3a62c8' : i === n - 1 ? '#c84030' : '#55575f');
      kreis(M, cx, cy, r, '#101113'); kreis(M, cx, cy, r - 1.4, '#3a3c42'); M.r(Math.round(cx), Math.round(cy - r + 1), 1, Math.round(r) - 1, '#f0f0e8');
    }
  },
  // Handschuhfach: Klappe mit Fuge, Griffmulde und Schloss
  fach(M) {
    kasten(M, 0, 0, M.b, M.h, '#2f3035', '#4c4e56', '#131416'); M.r(2, 2, M.b - 3, 1, '#17181b'); M.r(2, 2, 1, M.h - 4, '#17181b'); M.r(2, M.h - 3, M.b - 3, 1, '#17181b');
    kasten(M, 6, 7, 16, 5, '#0d0e10', '#08090a', '#6a6c74'); M.r(8, 8, 12, 2, '#5a5c64'); kreis(M, 13.5, 16, 1.2, '#9a9ca4');
  },
  // Alublech mit Nieten am Rand und feinen Schleifspuren
  blech(M, d) {
    kasten(M, 0, 0, M.b, M.h, d.farbe || '#8b9098', '#c4c8ce', '#5a5e66');
    for (let y = 3; y < M.h - 2; y += 4) for (let x = (y * 7) % 11; x < M.b - 8; x += 13) M.r(x + 1, y, 6, 1, '#959aa2');
    const niete = (x, y) => { M.r(x, y, 2, 2, '#5d6169'); M.r(x, y, 1, 1, '#dfe2e6'); };
    for (let x = 3; x < M.b - 3; x += 11) { niete(x, 2); niete(x, M.h - 4); } for (let y = 12; y < M.h - 8; y += 10) niete(3, y);
  },
  // Kippschalter mit roten Schutzkappen (jede dritte Kappe offen: Hebel sichtbar)
  kipp(M, d) {
    const n = d.anzahl || 5, s = Math.floor(M.b / n);
    M.r(0, 0, M.b, M.h, '#26282c'); M.r(0, 0, M.b, 1, '#4a4c52');
    for (let i = 0; i < n; i++) {
      const x = i * s + 1, offen = i % 3 === 2;
      if (offen) { M.r(x + 1, 1, s - 4, 3, '#8a1c14'); M.r(x + (s >> 1) - 2, 5, 3, 3, '#6a6c74'); M.r(x + (s >> 1) - 1, 3, 1, 4, '#f0f0f0'); } else { M.r(x, 2, s - 2, M.h - 6, '#d8281c'); M.r(x, 2, s - 2, 1, '#ff7a68'); M.r(x + s - 3, 3, 1, M.h - 7, '#8a1c14'); }
      M.r(x + (s >> 1) - 2, M.h - 3, 3, 1, i % 2 ? '#f0c030' : '#e8e8e0'); // Beschriftung als Strich
    }
  },
  // Sicherungsreihe: bunte Flachsicherungen in einem schwarzen Halter
  sicherungen(M) {
    const F = ['#d8382c', '#3a6ad0', '#e0b830', '#d8382c', '#48a858', '#e8e8e0', '#3a6ad0', '#e08a30'];
    kasten(M, 0, 0, M.b, M.h, '#141518', '#3a3c42', '#050506');
    for (let i = 0, x = 2; x + 3 < M.b; i++, x += 5) { M.r(x, 2, 3, M.h - 5, F[i % F.length]); M.r(x, 2, 3, 1, '#ffffff'); M.r(x + 1, M.h - 3, 1, 1, '#9a9ca4'); }
  },
  // kleine Zusatzuhren (Öldruck, Wasser, Benzin): heller Ring, dunkles Blatt, fester Zeiger
  zusatz(M, d) {
    const n = d.anzahl || 3, s = M.b / n, r = Math.min(s, M.h) / 2 - 0.6, W = [2.3, 1.9, 1.1, 2.6];
    for (let i = 0; i < n; i++) {
      const cx = Math.round(s * (i + 0.5)) - 0.5, cy = M.h / 2 - 0.5; kreis(M, cx, cy, r, '#d0d4da'); kreis(M, cx, cy, r - 1.1, '#0c1210');
      for (const w of [0.4, 1.0, 1.57, 2.14, 2.74]) M.r(Math.round(cx + Math.cos(w) * (r - 2.3)), Math.round(cy - Math.sin(w) * (r - 2.3)), 1, 1, w < 0.5 ? '#ff4a3a' : '#e8e8e0');
      for (let t = 0; t < r - 2.4; t += 0.5) M.r(Math.round(cx + Math.cos(W[i % 4]) * t), Math.round(cy - Math.sin(W[i % 4]) * t), 1, 1, '#ffb030'); M.r(Math.round(cx) - 1, Math.round(cy) + 2, 3, 1, '#7a7e86');
    }
  },
  // grosser Knopf (Starter rot bzw. Hauptschalter) mit hellem Ring
  knopf(M, d) { const c = M.b / 2 - 0.5, r = M.b / 2 - 0.5; kreis(M, c, c, r, '#c8ccd2'); kreis(M, c, c, r - 1.2, d.farbe || '#c82418'); M.r(Math.round(c) - 1, Math.round(c) - 2, 2, 1, '#ffb0a0'); },
  // Türverkleidung 80er: Stoff mit Naht, Armlehne, Türgriff, Fensterkurbel, Ablagefach
  tuer(M) {
    M.r(0, 0, M.b, M.h, '#33343a'); M.r(0, 4, M.b, M.h * 0.42 | 0, '#4a4038'); for (let x = 1; x < M.b; x += 4) { M.r(x, 5, 2, 1, '#8a7a68'); M.r(x, 3 + (M.h * 0.42 | 0), 2, 1, '#8a7a68'); }
    kasten(M, M.b * 0.62 | 0, 8, 14, 6, '#101113', '#5a5c64', '#08090a'); M.r((M.b * 0.62 | 0) + 2, 10, 10, 2, '#c8ccd2'); // Türgriff
    const y = M.h * 0.55 | 0; kasten(M, 4, y, M.b - 14, 6, '#24252a', '#55575f', '#0c0d0f');
    kreis(M, M.b * 0.36, y - 6, 3, '#7a7d86'); M.r((M.b * 0.36 | 0) + 1, y - 12, 2, 6, '#9a9ca4'); M.r((M.b * 0.36 | 0), y - 14, 4, 3, '#16171a'); // Kurbel
    kasten(M, 2, y + 11, M.b - 6, M.h - y - 13, '#1c1d21', '#0c0d0f', '#4a4c54');
  },
  // Tür des Rallyautos: Alublech mit Nieten, rote Zugschlaufe statt Griff
  tuerAlu(M, d) {
    COCKPIT_BILDER.blech(M, d); const x = M.b * 0.55 | 0; for (let i = 0; i < 18; i++) M.r(x + i, 10 + Math.round(Math.sin(i / 17 * Math.PI) * 4), 1, 3, '#d8281c'); M.r(x - 2, 9, 3, 4, '#33353b'); M.r(x + 17, 9, 3, 4, '#33353b');
  },
  // Spiegelglas: dunkler Rand, blaugrauer Verlauf, heller schräger Reflex; Ecken frei (rund: Anteil der Höhe)
  glas(M, d) {
    const R = (d.rund ?? 0.3) * M.h, innen = (x, y, e) => { const dx = Math.max(R - x - 0.5 + e, x + 0.5 - (M.b - R) + e, 0), dy = Math.max(R - y - 0.5 + e, y + 0.5 - (M.h - R) + e, 0); return Math.hypot(dx, dy) <= R; };
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.b; x++) {
      if (!innen(x, y, 0)) continue;
      if (!innen(x, y, 1.2)) { M.r(x, y, 1, 1, '#0a0c10'); continue; }
      const t = y / M.h, s = x + y * 0.9 - M.b * 0.55, hell = (s > 0 && s < 4) || (s > 6 && s < 8);
      M.r(x, y, 1, 1, `rgb(${Math.round(150 - 80 * t + (hell ? 70 : 0))}, ${Math.round(170 - 78 * t + (hell ? 60 : 0))}, ${Math.round(192 - 74 * t + (hell ? 48 : 0))})`);
    }
  },
  // ===== M12a.2: Rallye-Innenräume =====
  // genarbte Platte (schwarzer Kunststoff mit feinem Punktmuster), Rand hell/dunkel, Schrauben in den Ecken
  narbung(M, d) {
    kasten(M, 0, 0, M.b, M.h, d.farbe || '#1b1b1e', d.hell || '#3b3b40', d.dunkel || '#0b0b0d');
    for (let y = 2; y < M.h - 1; y += 2) for (let x = 2 + (y >> 1) % 2 * 2; x < M.b - 1; x += 4) M.r(x, y, 1, 1, d.korn || '#27272b');
    if (d.schrauben) for (const x of [2, M.b - 4, M.b >> 1]) for (const y of [2, M.h - 4]) { M.r(x, y, 2, 2, '#6e7078'); M.r(x, y, 1, 1, '#b0b3ba'); }
  },
  // Reihe schwarzer Drehknöpfe mit weissem Strich, darunter Schildchen (Striche statt Text)
  drehknoepfe(M, d) {
    const n = d.anzahl || 6, s = M.b / n;
    for (let i = 0; i < n; i++) { const cx = Math.round(s * (i + 0.5)) - 0.5, r = 2.4; kreis(M, cx, 2.5, r + 0.6, '#4a4c53'); kreis(M, cx, 2.5, r - 0.6, '#08080a'); M.r(Math.round(cx) + (i % 3 === 0 ? 1 : 0), 1, 1, 2, '#f0f0e8'); M.r(Math.round(cx) - 1, 6, 3 - (i % 2), 1, d.schild || '#8d9098'); }
  },
  // steckbare Relais: schwarze Würfel, einer mit heller Nummer (Striche)
  relais(M, d) { const n = d.anzahl || 3, b = Math.floor(M.b / n); for (let i = 0; i < n; i++) { kasten(M, i * b, 0, b - 1, M.h, '#2b2c30', '#55575e', '#0c0c0e'); M.r(i * b + 2, 3, b - 5, 1, i === n - 1 ? '#e8e8e0' : '#3f4147'); } },
  // grosse Warnlampe (orange oder rot) mit Rippen und Glanz
  warnlampe(M, d) { kasten(M, 0, 0, M.b, M.h, d.farbe || '#ee8216', d.hell || '#ffc070', '#7a3a06'); for (let x = 2; x < M.b - 1; x += 3) M.r(x, 1, 1, M.h - 2, d.rippe || '#c4640c'); },
  // kleine Kontrolllämpchen nebeneinander
  laempchen(M, d) { const F = d.farben || ['#48d060', '#ff4030', '#f0a020', '#4a90f0']; F.forEach((f, i) => { const x = i * 6 + 2; kreis(M, x + 0.5, 2.5, 2.4, '#5a5c63'); M.r(x, 2, 2, 2, f); M.r(x, 2, 1, 1, '#ffffff'); }); },
  // Alublech mit runden Löchern (zwei Reihen, versetzt) und Nieten
  lochblech(M, d) {
    kasten(M, 0, 0, M.b, M.h, d.farbe || '#9a9ea5', '#d6d9dd', '#5f636a');
    for (let x = 3; x < M.b - 3; x += 9) { M.r(x, 2, 2, 2, '#62666d'); M.r(x, 2, 1, 1, '#eceef0'); }
    for (let j = 0, y = 10; y < M.h - 3; y += 9, j++) for (let x = 7 + (j % 2) * 6; x < M.b - 4; x += 12) { kreis(M, x, y, 3.4, '#6b6f76'); kreis(M, x + 0.3, y + 0.3, 2.7, '#17181b'); }
  },
  // Riffelblech (Boden): kurze schräge Stege, abwechselnd
  riffelblech(M) { M.r(0, 0, M.b, M.h, '#6d7076'); for (let y = 1; y < M.h; y += 4) for (let x = (y >> 2) % 2 * 4; x < M.b; x += 8) { const s = (y >> 2) % 2 ? 1 : -1; for (let i = 0; i < 3; i++) { M.r(x + i, y + 1 + s * (i - 1), 1, 1, '#b9bcc2'); M.r(x + i, y + 2 + s * (i - 1), 1, 1, '#45484d'); } } },
  // Kippschalter aus Metall mit orange gerahmten Schildchen darunter
  kippschilder(M, d) {
    const n = d.anzahl || 4, s = Math.floor(M.b / n);
    for (let i = 0; i < n; i++) { const m = i * s + (s >> 1); kreis(M, m - 0.5, 3.5, 2.4, '#8d9098'); M.r(m - 1, i % 2 ? 3 : 0, 1, 4, '#ffffff'); M.r(m, i % 2 ? 3 : 0, 1, 4, '#b0b3ba'); M.r(i * s + 1, 8, s - 2, 5, '#f07a18'); M.r(i * s + 2, 9, s - 4, 3, '#0c0c0e'); M.r(i * s + 3, 10, s - 6, 1, '#f07a18'); }
  },
  // rote Druckknöpfe in hellen Fassungen, paarweise
  druckknoepfe(M, d) { const n = d.anzahl || 6, s = M.b / n; for (let i = 0; i < n; i++) { const cx = Math.round(s * (i + 0.5)) - 0.5, cy = M.h / 2 - 0.5; kreis(M, cx, cy, 2.9, '#c4c7cc'); kreis(M, cx, cy, 1.9, '#d8241a'); M.r(Math.round(cx) - 1, Math.round(cy) - 1, 1, 1, '#ff9a88'); } },
  // roter Trennschalter (Batterie-Hauptschalter): Drehgriff quer auf dunkler Fassung, Schildchen darunter
  trennschalter(M) { const c = M.b / 2 - 0.5; kreis(M, c, 4, 4, '#3a3c42'); M.r(0, 3, M.b, 3, '#d8241a'); M.r(0, 3, M.b, 1, '#ff7a68'); M.r(0, 5, M.b, 1, '#8a1410'); kreis(M, c, 4, 1.6, '#c4c7cc'); if (M.h > 11) { M.r(2, M.h - 3, M.b - 4, 3, '#f07a18'); M.r(3, M.h - 2, M.b - 6, 1, '#0c0c0e'); } },
  // Türinnenseite: glattes Blech in Wagenfarbe mit Kante, Nieten und dunkler Schlaufe zum Zuziehen
  tuerBlech(M, d) {
    M.r(0, 0, M.b, M.h, d.farbe || '#ddd6c4'); M.r(0, 0, M.b, 2, d.hell || '#f2ecdd'); M.r(0, 14, M.b, 1, d.dunkel || '#a8a190'); M.r(0, 15, M.b, 1, d.hell || '#f2ecdd');
    for (let x = 4; x < M.b; x += 9) { M.r(x, 5, 2, 2, d.dunkel || '#a8a190'); M.r(x, 5, 1, 1, '#ffffff'); }
    // (Schlaufe als gerades Band: die Tür wird sehr schräg gesehen, feine Bögen würden dort ausfransen)
    const x0 = M.b * 0.46 | 0, sf = d.schlaufe || '#2a2a2d'; M.r(x0, 20, 24, 5, sf); M.r(x0, 20, 24, 1, d.schlaufeHell || '#55565c'); for (const x of [x0 - 2, x0 + 22]) M.r(x, 19, 4, 7, d.dunkel || '#a8a190');
    if (d.korn) for (let y = 17; y < M.h; y += 2) for (let x = (y >> 1) % 2 * 2; x < M.b; x += 4) M.r(x, y, 1, 1, d.korn);
  },
  // Innenspiegel: Blick durch die Heckscheibe (heller Streifen mit Horizont), rundherum dunkler Innenraum, schräger Glanz; Ecken frei
  rueckspiegel(M, d) {
    const R = (d.rund ?? 0.3) * M.h, innen = (x, y) => { const dx = Math.max(R - x - 0.5, x + 0.5 - (M.b - R), 0), dy = Math.max(R - y - 0.5, y + 0.5 - (M.h - R), 0); return Math.hypot(dx, dy) <= R; };
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.b; x++) {
      if (!innen(x, y)) continue; const heck = x > M.b * 0.08 + (M.h - y) * 0.25 && x < M.b * 0.92 - (M.h - y) * 0.25 && y > 1 && y < M.h * 0.8, s = x - y * 0.8 - M.b * 0.62, glanz = s > 0 && s < 3;
      const c = heck ? (y < M.h * 0.42 ? [168, 192, 214] : [112, 122, 118]) : [52, 56, 64], g = glanz ? 40 : 0; M.r(x, y, 1, 1, `rgb(${c.map((v) => Math.min(255, v + g)).join(',')})`);
    }
  },
};

// Leinwand mit allen Details eines Autos: Liste → { leinwand, felder: [[u0, v0, u1, v1], …] } (v von unten, wie Three.js)
export function maleDetails(liste, groesse = 512) {
  const c = document.createElement('canvas'); c.width = groesse; c.height = groesse;
  const k = c.getContext('2d'), felder = []; let x = 0, y = 0, reihe = 0;
  for (const d of liste) {
    const [b, h] = d.pixel || [d.bild[2], d.bild[3]];
    if (x + b > groesse) { x = 0; y += reihe + 1; reihe = 0; }
    const ox = x, oy = y;
    COCKPIT_BILDER[d.art]({ b, h, r(px, py, w, hh, f) { // (nichts malt über das eigene Feld hinaus)
      const x0 = Math.max(0, Math.round(px)), y0 = Math.max(0, Math.round(py)), x1 = Math.min(b, Math.round(px + w)), y1 = Math.min(h, Math.round(py + hh));
      if (x1 > x0 && y1 > y0) { k.fillStyle = f; k.fillRect(ox + x0, oy + y0, x1 - x0, y1 - y0); }
    } }, d);
    felder.push([ox / groesse, 1 - (oy + h) / groesse, (ox + b) / groesse, 1 - oy / groesse]);
    x += b + 1; reihe = Math.max(reihe, h);
  }
  return { leinwand: c, felder, voll: y + reihe <= groesse };
}
