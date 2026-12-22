// Pixel-Bilder für die Details im Cockpit (Meilenstein 12a.1): Lüftungsgitter, Schalter, Radio, Drehregler, Handschuhfach, Alublech
// mit Nieten, Kippschalter, Sicherungen, Zusatzuhren, Türverkleidung, Spiegelglas. Alles im Code gezeichnet, einmal beim Bauen des Autos
// auf eine gemeinsame Leinwand (ein Zeichenaufruf für alle Details eines Autos). Welche Details ein Auto hat, steht nur in den Daten
// (CONFIG.innenraum.autos[id].details: { art, bild: [x, y, Breite, Höhe], … }); ein neues Auto braucht keinen neuen Code.
// Jede Zeichnung bekommt M = { b, h, r(x, y, b, h, farbe) } mit dem Ursprung links oben und den Eintrag d (eigene Farben, Anzahl).

import { miniText, miniBreite } from './tacho.js'; // M12b: Schildchen in Mini-Schrift (3x5)

const kasten = (M, x, y, b, h, f, hell, dunkel) => { M.r(x, y, b, h, f); M.r(x, y, b, 1, hell); M.r(x, y, 1, h, hell); M.r(x, y + h - 1, b, 1, dunkel); M.r(x + b - 1, y, 1, h, dunkel); };
// Mini-Text auf ein Detail schreiben (x, y = links oben)
const wort = (M, t, x, y, f) => miniText({ fillStyle: f, fillRect(a, b, c, d) { M.r(a, b, c, d, this.fillStyle); } }, t, x, y, f);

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
  // ===== M12b: Lanza Delto, Subora Imprexa, Fard Escorta =====
  // Autoradio mit Kassette (80er): zwei geriffelte Drehknöpfe, Skala mit gelben Strichen, Kassettenklappe, kleine Tasten
  kassette(M) {
    kasten(M, 0, 0, M.b, M.h, '#15161a', '#5a5d66', '#08090a'); const m = M.h / 2 - 0.5;
    for (const x of [5.5, M.b - 6.5]) { kreis(M, x, m, 4.2, '#7a7e88'); kreis(M, x, m, 3.2, '#23252b'); kreis(M, x, m, 1.4, '#a8acb6'); }
    kasten(M, 12, 2, M.b - 24, 4, '#07080a', '#33363e', '#6a6e78'); M.r(14, 3, M.b - 28, 1, '#3a2c22'); for (let x = 13; x < M.b - 13; x += 4) M.r(x, 7, 1, 2, '#e8c028'); M.r(12, 9, M.b - 24, 1, '#c8ccd2'); M.r((M.b * 0.6) | 0, 6, 1, 4, '#ff5a30');
  },
  // Reihe eckiger Taster mit hellen Zeichen (jedes anders), einer leuchtet
  taster(M, d) {
    const Z = [['###', '#.#', '###'], ['#..', '###', '#..'], ['.#.', '#.#', '###'], ['#.#', '.#.', '#.#'], ['###', '..#', '###'], ['##.', '#.#', '##.'], ['..#', '###', '..#']], n = d.anzahl || 6, b = Math.floor((M.b + 1) / n) - 1;
    for (let i = 0; i < n; i++) { const x = i * (b + 1); kasten(M, x, 0, b, M.h, '#1b1d22', '#5a5e68', '#08090a'); Z[i % Z.length].forEach((z, yy) => [...z].forEach((q, xx) => { if (q === '#') M.r(x + (b >> 1) - 1 + xx, 2 + yy, 1, 1, i === (d.an ?? 3) ? '#ff5a30' : '#d8dce4'); })); if (d.licht) M.r(x + (b >> 1) - 1, M.h - 2, 2, 1, d.licht); }
  },
  // drei grosse Drehknöpfe (Heizung) mit gerändertem Rand und weisser Marke
  grossknoepfe(M, d) {
    const n = d.anzahl || 3, s = M.b / n; if (d.grund) kasten(M, 0, 0, M.b, M.h, d.grund, d.hell || '#44464d', '#121316');
    for (let i = 0; i < n; i++) { const cx = Math.round(s * (i + 0.5)) - 0.5, cy = M.h / 2 - 0.5, r = Math.min(s, M.h) / 2 - 1.5; kreis(M, cx, cy, r + 0.6, d.ring || '#5a5e68'); kreis(M, cx, cy, r - 0.4, '#141519'); kreis(M, cx - 0.6, cy - 0.6, r - 2, '#33363e'); const w = [2.2, 1.57, 0.8][i % 3]; for (let t = 1; t < r - 0.6; t += 0.5) M.r(Math.round(cx + Math.cos(w) * t), Math.round(cy - Math.sin(w) * t), 1, 1, '#f4f4ee'); }
  },
  // Tür mit Wildleder und gestreiftem Stoffeinsatz (Streifen je Auto), Griffmulde, Armlehne
  tuerStoff(M, d) {
    const L = d.farbe || '#66738a', H = d.hell || '#8390a6', D = d.dunkel || '#485468', y0 = 9, y1 = M.h * 0.6 | 0, F = d.streifen || ['#23344f', '#d8763a', '#23344f', '#e8dcc0', '#7a3038', '#23344f', '#4c8078', '#e8dcc0'];
    M.r(0, 0, M.b, M.h, L); M.r(0, 0, M.b, 2, H); for (let y = 2; y < M.h; y += 3) for (let x = (y * 5) % 7; x < M.b; x += 7) M.r(x, y, 1, 1, d.korn || '#5e6b81');
    for (let x = 0, i = 0; x < M.b; i++) { const b = [4, 2, 3, 1, 3, 4, 2, 1][i % 8]; M.r(x, y0, b, y1 - y0, F[i % F.length]); x += b; } M.r(0, y0 - 1, M.b, 1, D); M.r(0, y1, M.b, 1, D); M.r(0, y1 + 1, M.b, 1, H);
    kasten(M, M.b * 0.6 | 0, y1 + 4, 18, 6, '#1a1c22', D, H); M.r((M.b * 0.6 | 0) + 3, y1 + 6, 12, 2, '#c8ccd4');
  },
  // Tür der 90er: dunkler Kunststoff mit breitem Stoffeinsatz, Zierlinie, Griffschale und Lautsprecher
  tuer90(M, d) {
    M.r(0, 0, M.b, M.h, '#33363d'); M.r(0, 0, M.b, 2, '#565a64'); const y1 = M.h * 0.55 | 0; M.r(0, 8, M.b, y1 - 8, d.stoff || '#1c4fc0'); for (let y = 9; y < y1; y += 2) for (let x = (y >> 1) % 2 * 2; x < M.b; x += 4) M.r(x, y, 1, 1, d.korn || '#1840a0');
    M.r(0, 7, M.b, 1, d.zier || '#d8a838'); M.r(0, y1, M.b, 1, d.zier || '#d8a838'); kasten(M, M.b * 0.56 | 0, 13, 20, 9, '#16181c', '#08090a', '#6a6e78'); M.r((M.b * 0.56 | 0) + 4, 16, 11, 3, d.zier || '#d8a838');
    for (let y = y1 + 5; y < M.h - 3; y += 2) for (let x = 6 + (y % 4 ? 1 : 0); x < M.b * 0.4; x += 2) M.r(x, y, 1, 1, '#17181c');
  },
  // Tür des Bastlers: blankes Blech in einer Farbe, ein aufgenietetes Stück in fremder Farbe, Klebeband, Zugschlaufe
  tuerFlick(M, d) {
    const L = d.farbe || '#8d9098'; M.r(0, 0, M.b, M.h, L); M.r(0, 0, M.b, 2, '#b8bcc2'); for (let y = 5; y < M.h; y += 6) for (let x = (y * 3) % 13; x < M.b; x += 17) M.r(x, y, 7, 1, '#80838b');
    const x0 = M.b * 0.38 | 0, b = M.b * 0.44 | 0, h = M.h * 0.5 | 0; M.r(x0, 8, b, h, d.fleck || '#c8642c'); M.r(x0, 8, b, 1, '#e88850'); M.r(x0, 7 + h, b, 1, '#7a3812'); for (let x = x0 + 2; x < x0 + b - 2; x += 8) for (const y of [10, h + 4]) { M.r(x, y, 2, 2, '#4a4d54'); M.r(x, y, 1, 1, '#f0f2f4'); }
    M.r(x0 - 7, 14, 14, 6, '#c8ccd0'); M.r(x0 - 7, 14, 14, 1, '#eceef0'); M.r(x0 - 7, 16, 14, 1, '#b0b4ba'); M.r(4, M.h - 18, 22, 5, '#1c1d20'); // Klebeband silber und schwarz
    M.r(x0 + 12, 18, 22, 5, '#1a1b1e'); M.r(x0 + 12, 18, 22, 1, '#55585f');
  },
  // selbstgebauter Schalterkasten: schwarzes Blech mit weisser Linie, Startknopf, rote Schutzkappe, gelbe Öldrucklampe, zwei kleine Uhren,
  // zwei Reihen Kippschalter mit bunten Kappen und Schildchen, roter Hauptschalter
  schalterkasten(M) {
    const W = '#e8e8e0', b = M.b; kasten(M, 0, 0, b, M.h, '#131417', '#5a5d64', '#050506'); M.r(2, 2, b - 4, 1, W); M.r(2, M.h - 3, b - 4, 1, W); M.r(2, 2, 1, M.h - 4, W); M.r(b - 3, 2, 1, M.h - 4, W);
    const kipp = (x, y, f, oben) => { kreis(M, x + 0.5, y + 2.5, 2.3, '#8d9098'); M.r(x, oben ? y - 1 : y + 2, 2, 4, f); M.r(x, oben ? y - 1 : y + 5, 2, 1, '#ffffff'); };
    wort(M, 'START', 5, 5, W); kreis(M, 13.5, 16.5, 5, '#c4c7cc'); kreis(M, 13.5, 16.5, 3.8, '#6a6d74'); kreis(M, 12.8, 15.8, 1.6, '#e4e6ea');
    M.r(26, 5, 9, 13, '#d8241a'); M.r(26, 5, 9, 2, '#ff7a68'); M.r(33, 7, 2, 11, '#8a1410'); M.r(28, 18, 5, 3, '#8d9098'); // Schutzkappe
    kreis(M, 42.5, 9.5, 4, '#8a6a10'); kreis(M, 42.5, 9.5, 3, '#ffc020'); M.r(41, 8, 2, 1, '#fff4c0'); // Öldrucklampe
    for (const [cx, z] of [[54.5, 2.2], [66.5, 0.9]]) { kreis(M, cx, 11.5, 5.4, '#c8ccd2'); kreis(M, cx, 11.5, 4.3, '#0c0d10'); for (const w of [0.3, 1, 1.57, 2.14, 2.84]) M.r(Math.round(cx + Math.cos(w) * 3.2), Math.round(11.5 - Math.sin(w) * 3.2), 1, 1, w < 0.5 ? '#ff4a3a' : '#48d060'); for (let t = 0; t < 3.4; t += 0.5) M.r(Math.round(cx + Math.cos(z) * t), Math.round(11.5 - Math.sin(z) * t), 1, 1, W); }
    M.r(39, 17, 7, 1, W); M.r(51, 19, 8, 1, W); M.r(63, 19, 8, 1, W);
    const F = ['#e8e8e0', '#e0b020', '#3a7ad8', '#e8e8e0', '#48b058', '#d8281c']; F.forEach((f, i) => { kipp(6 + i * 9, 27, f, i % 3 !== 1); M.r(5 + i * 9, 24, 4 - (i % 2), 1, W); });
    kreis(M, 65.5, 31.5, 7.4, '#d8241a'); kreis(M, 65.5, 31.5, 5.8, '#b01810'); M.r(63, 25, 5, 13, '#18191c'); M.r(63, 25, 1, 13, '#5a5d64'); // Hauptschalter
    wort(M, 'STOP', 58, 41, '#ff5a48'); F.slice(0, 5).forEach((f, i) => kipp(8 + i * 10, 40, F[(i * 2 + 1) % 6], i % 2 === 0));
  },
  // runde Lüftungsdüse mit Chromring und Kreuz
  duese(M, d) { const c = M.b / 2 - 0.5, r = M.b / 2 - 0.5; kreis(M, c, c, r, '#e4e6ea'); kreis(M, c + 0.4, c + 0.4, r - 0.8, '#9a9ea6'); kreis(M, c, c, r - 1.8, '#0a0b0d'); for (let i = -Math.floor(r - 2); i <= r - 2; i++) { M.r(c + 0.5 + i, c, 1, 1, '#5a5d64'); M.r(c, c + 0.5 + i, 1, 1, '#5a5d64'); } kreis(M, c, c, 1.9, d.farbe || '#b8bcc4'); },
  // Klebeband (Gewebeband, leicht gewellte Enden) mit Falten
  klebeband(M, d) { M.r(0, 0, M.b, M.h, d.farbe || '#b4b8be'); M.r(0, 0, M.b, 1, d.hell || '#dfe2e6'); M.r(0, M.h - 1, M.b, 1, d.dunkel || '#7c8088'); for (let x = 3; x < M.b; x += 7) M.r(x, 1, 1, M.h - 2, d.falte || '#a4a8ae'); if (d.text) wort(M, d.text, (M.b - miniBreite(d.text)) >> 1, (M.h - 5) >> 1, d.schrift || '#22242a'); },
  // Schalter der 90er mit Schild (Wassersprühung für den Ladeluftkühler): Tropfen und Strich, dazu leere Blenden
  spruehschalter(M) {
    const b = Math.floor(M.b / 4); for (let i = 0; i < 4; i++) { const x = i * b, an = i === 1 || i === 3; kasten(M, x, 0, b - 1, M.h, an ? '#23262c' : '#17191d', '#555962', '#07080a'); if (!an) continue; const m = x + (b >> 1) - 1; for (const [xx, yy, h] of [[-2, 3, 2], [0, 2, 3], [2, 3, 2]]) M.r(m + xx, yy, 1, h, '#7ac0ff'); M.r(m - 2, M.h - 4, 5, 1, i === 3 ? '#ffb020' : '#e8e8e0'); }
  },
  // Klimaregler der 90er: drei Drehregler in goldenen Ringen auf grauem Kunststoff
  regler90(M, d) { kasten(M, 0, 0, M.b, M.h, '#2c2f36', '#555a64', '#121418'); const n = 3, s = M.b / n; for (let i = 0; i < n; i++) { const cx = Math.round(s * (i + 0.5)) - 0.5, cy = M.h / 2 - 0.5, r = Math.min(s, M.h) / 2 - 1.5; kreis(M, cx, cy, r, d.ring || '#d8a838'); kreis(M, cx, cy, r - 1.2, '#0e0f12'); kreis(M, cx, cy, r - 2.6, '#3a3e47'); M.r(Math.round(cx), Math.round(cy - r + 2), 1, 4, '#ffffff'); } },
  // Digital-Uhr / Display (90er): grüne Segmente auf dunklem Grund
  display(M, d) { kasten(M, 0, 0, M.b, M.h, '#0a1210', '#4a4e58', '#050706'); wort(M, d.text || '12/45', (M.b - miniBreite(d.text || '12/45')) >> 1, (M.h - 5) >> 1, d.farbe || '#50e0a0'); },
  // genopptes Wildleder: gleichmässige Fläche mit hellen und dunklen Punkten, auf Wunsch Naht oben
  leder(M, d) { M.r(0, 0, M.b, M.h, d.farbe); for (let y = 1; y < M.h; y += 2) for (let x = (y * 3) % 5; x < M.b; x += 5) M.r(x, y, 1, 1, (x + y) % 4 ? d.dunkel : d.hell); M.r(0, 0, M.b, 1, d.hell); M.r(0, M.h - 1, M.b, 1, d.dunkel); if (d.naht) for (let x = 1; x < M.b; x += 4) M.r(x, 2, 2, 1, d.naht); },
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
