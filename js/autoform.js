// Formen für die Autos (M15b): Karosserie-Haut, Kabine, Kotflügel, Lampen. Jede Funktion gibt ein Teil (oder mehrere) für die Liste "teile" eines
// Autos zurück (js/autos/<id>.js), js/car.js macht daraus das Netz. Nur Rechnen, kein Bild: läuft auch ohne Browser.
// Koordinaten wie überall am Auto: z nach vorn, x nach links (Fahrerseite), y Höhe über dem Boden, in Metern.
//
// Ein Netz-Teil: { art: 'netz', slot, flaechen: [{ punkte: [[x, y, z], ...], ansicht, slot, aussen }] }
//   ansicht = aus welcher Ansicht der Lack-Textur die Farbe kommt (fehlt = nach der Neigung der Fläche), slot = eigene feste Farbe,
//   aussen = ungefähre Richtung nach aussen [x, y, z] (fehlt = die Reihenfolge der Punkte stimmt schon)

// Tabelle [[z, Wert], ...] (z beliebig sortiert) oder feste Zahl -> Wert an der Stelle z, dazwischen gerade
export function wert(t, z) {
  if (typeof t === 'number') return t;
  const p = t.sortiert || (Object.defineProperty(t, 'sortiert', { value: t.slice().sort((a, b) => a[0] - b[0]) }), t.sortiert);
  if (z <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (z <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (z - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
  return p[p.length - 1][1];
}
const spiegle = (f) => ({ ...f, punkte: f.punkte.map(([x, y, z]) => [-x, y, z]).reverse(), aussen: f.aussen ? [-f.aussen[0], f.aussen[1], f.aussen[2]] : undefined });

// Karosserie-Haut aus Längslinien, von der Mitte oben bis zur Unterkante aussen. Jede Linie: { x, y (Tabellen über z), von, bis (vorderes und
// hinteres Ende, fehlt = ganze Länge) }. Zwischen zwei Linien liegt ein Streifen; ansichten[i] / slots[i] gelten für den Streifen unter Linie i.
// raeder: [[z, Radius des Radlaufs, Höhe der Radmitte], ...]: dort steigt die unterste Linie im Bogen. boden = halbe Breite des Unterbodens innen
export function haut({ linien, vorn, hinten, ansichten = [], slots = [], raeder = [], stufen = 8, boden = 0.44, kappen = ['vorne', 'hinten'], radhaus = 'radhaus', extra = [] }) {
  const zs = [vorn, hinten, ...extra], n = linien.length;
  for (const l of linien) for (const t of [l.x, l.y]) if (Array.isArray(t)) for (const [z] of t) zs.push(z);
  for (const l of linien) { if (l.von !== undefined) zs.push(l.von); if (l.bis !== undefined) zs.push(l.bis); }
  const st = [...new Set(zs.filter((z) => z <= vorn + 1e-9 && z >= hinten - 1e-9 && !raeder.some(([m, r]) => Math.abs(z - m) < r + 0.004)).map((z) => +z.toFixed(4)))].map((z) => ({ z, bogen: -1 }));
  raeder.forEach(([m, r, h], k) => { for (let i = 0; i <= stufen; i++) { const w = Math.PI * i / stufen; st.push({ z: m + r * Math.cos(w), y: h + r * Math.sin(w), bogen: k }); } st.push({ z: m + r, bogen: -1, rand: 1 }, { z: m - r, bogen: -1, rand: -1 }); });
  st.sort((a, b) => b.z - a.z || (b.rand || 0) - (a.rand || 0)); // (von vorne nach hinten; am Bogen-Anfang zuerst die Stelle davor)
  const zeile = st.map((s) => {
    const p = linien.map((l, j) => { const z = Math.min(l.von ?? vorn, Math.max(l.bis ?? hinten, s.z)); let y = wert(l.y, z); if (j === n - 1 && s.bogen >= 0) y = Math.max(y, s.y); return [wert(l.x, z), y, z]; });
    for (let j = n - 2; j > 0; j--) if (p[j][1] < p[j + 1][1]) p[j][1] = p[j + 1][1]; // (eine Linie liegt nie unter der nächsten)
    return p;
  });
  const F = [], zwei = (f) => { F.push(f, spiegle(f)); };
  for (let i = 0; i + 1 < zeile.length; i++) {
    const a = zeile[i], b = zeile[i + 1];
    for (let j = 0; j + 1 < n; j++) zwei({ punkte: [a[j], a[j + 1], b[j + 1], b[j]], ansicht: ansichten[j], slot: slots[j], frei: true });
    const u = a[n - 1], w = b[n - 1], drin = st[i].bogen >= 0 && st[i + 1].bogen >= 0, wand = st[i].rand || st[i + 1].rand;
    zwei({ punkte: [u, [boden, u[1], u[2]], [boden, w[1], w[2]], w], slot: drin || (wand && Math.abs(st[i].z - st[i + 1].z) < 1e-6) ? radhaus : 'unterboden' });
  }
  // Unterboden in der Mitte: folgt der Unterkante (ohne die Radläufe)
  const u = linien[n - 1], zb = [...new Set([zeile[0][n - 1][2], ...(Array.isArray(u.y) ? u.y.map((q) => q[0]) : []), zeile[zeile.length - 1][n - 1][2]])].filter((z) => z <= vorn && z >= hinten).sort((x, y) => y - x);
  for (let i = 0; i + 1 < zb.length; i++) F.push({ punkte: [[boden, wert(u.y, zb[i]), zb[i]], [-boden, wert(u.y, zb[i]), zb[i]], [-boden, wert(u.y, zb[i + 1]), zb[i + 1]], [boden, wert(u.y, zb[i + 1]), zb[i + 1]]], aussen: [0, -1, 0], slot: 'unterboden' });
  for (const [p, name, v] of [[zeile[0], kappen[0], 1], [zeile[zeile.length - 1], kappen[1], -1]]) if (name) for (let j = 0; j + 1 < n; j++) {
    const q = [p[j], [-p[j][0], p[j][1], p[j][2]], [-p[j + 1][0], p[j + 1][1], p[j + 1][2]], p[j + 1]]; F.push({ punkte: q, ansicht: name, aussen: [0, 0.01, v] });
  }
  return { art: 'netz', slot: 'lack', flaechen: F };
}

// Kabine: linie = Umriss von der Seite von der Scheibenwurzel vorne übers Dach nach hinten [[z, y, ansicht, vor, hoch], ...] (ansicht gilt bis zum
// nächsten Punkt; vor / hoch = so weit steht die Mitte vor bzw. über dem Rand: gewölbte Scheibe, gewölbtes Dach).
// breit = [[y, halbe Breite], ...]; fase = [einwärts, aufwärts] der Dachkante
export function kabine({ linie, breit, fase = [0.05, 0.02], slot = 'lack', kante = 'seite', tief = 0.1 }) {
  const F = [], zwei = (f) => { F.push(f, spiegle(f)); }, P = linie.map(([z, y]) => [wert(breit, y), y, z]);
  const I = linie.map(([z, y, , vor = 0], i) => { const rand = i === 0 || i === linie.length - 1 ? 0 : 1; return [P[i][0] - fase[0], y + fase[1] * rand, z + vor * 0.35]; }), M = linie.map(([z, y, , vor = 0, hoch = 0], i) => [0, I[i][1] + hoch, z + vor]);
  for (let i = 0; i + 1 < linie.length; i++) {
    const v = linie[i][2]; zwei({ punkte: [M[i], I[i], I[i + 1], M[i + 1]], ansicht: v, frei: false }); zwei({ punkte: [I[i], P[i], P[i + 1], I[i + 1]], ansicht: kante });
  }
  // Seite: fällt eben von der Gürtellinie zum Dach ein; unten ein Stück in die Karosserie hinein
  const a = P[0], b = P[P.length - 1], unten = [[b[0] + tief * 0.2, b[1] - tief, b[2]], [a[0] + tief * 0.2, a[1] - tief, a[2]]], alle = [...P, ...unten];
  zwei({ punkte: alle, ansicht: 'seite', aussen: [1, 0, 0], vieleck: true });
  return { art: 'netz', slot, flaechen: F };
}

// Hülle zwischen zwei gleich langen Seitenansicht-Umrissen: innen bei x[0], aussen bei x[1] (schräge Flanken). Auf beiden Seiten des Autos.
// rand(i) = { ansicht, slot } der Flanke von Punkt i nach i + 1 (null = weglassen)
export function huelle({ innen, aussen, x, slot = 'lack', ansicht = 'seite', rand = () => ({}), los, deckel = true }) {
  const F = [], n = innen.length, f0 = aussen.reduce((s, [z, y], i) => { const [z2, y2] = aussen[(i + 1) % n]; return s + z * y2 - z2 * y; }, 0);
  if (deckel) F.push({ punkte: aussen.map(([z, y]) => [x[1], y, z]), ansicht, aussen: [1, 0, 0], vieleck: true });
  for (let i = 0; i < n; i++) {
    const r = rand(i); if (!r) continue; const k = (i + 1) % n, [za, ya] = aussen[i], [zb, yb] = aussen[k], s = f0 < 0 ? -1 : 1;
    F.push({ punkte: [[x[1], ya, za], [x[1], yb, zb], [x[0], innen[k][1], innen[k][0]], [x[0], innen[i][1], innen[i][0]]], aussen: [0.15, -(zb - za) * s, (yb - ya) * s], ansicht: r.ansicht, slot: r.slot });
  }
  F.push(...F.map(spiegle)); return { art: 'netz', slot, flaechen: F, los };
}

// Runder, aufgesetzter Kotflügelbogen um ein Rad: mitte [z, y], r = [innen, aussen], x = [an der Karosserie, aussen], von / bis in Grad
// (0 = nach vorn, 90 = oben, 180 = nach hinten; negativ / über 180 = unter die Radmitte). dick = so breit ist die flache Kante aussen
export function radbogen({ mitte, r, x, von = -10, bis = 190, stufen = 12, dick = 0.05, slot = 'lack', ansicht = 'seite', kante }) {
  const F = [], P = (rad, xx, w) => [xx, mitte[1] + rad * Math.sin(w), mitte[0] + rad * Math.cos(w)], G = Math.PI / 180;
  for (let i = 0; i < stufen; i++) {
    const a = (von + (bis - von) * i / stufen) * G, b = (von + (bis - von) * (i + 1) / stufen) * G, m = (a + b) / 2, c = Math.cos(m), s = Math.sin(m);
    F.push({ punkte: [P(r[1], x[0], a), P(r[0] + dick, x[1], a), P(r[0] + dick, x[1], b), P(r[1], x[0], b)], aussen: [0.7, s, c], ansicht, slot: undefined });
    F.push({ punkte: [P(r[0] + dick, x[1], a), P(r[0], x[1], a), P(r[0], x[1], b), P(r[0] + dick, x[1], b)], aussen: [1, 0, 0], ansicht, slot: kante });
    F.push({ punkte: [P(r[0], x[1], a), P(r[0], x[0] - 0.1, a), P(r[0], x[0] - 0.1, b), P(r[0], x[1], b)], aussen: [0, -s, -c], slot: 'radhaus' });
  }
  for (const [w, v] of [[von * G, -1], [bis * G, 1]]) F.push({ punkte: [P(r[1], x[0], w), P(r[0] + dick, x[1], w), P(r[0], x[1], w), P(r[0], x[0] - 0.1, w)], aussen: [0, Math.cos(w) * v, -Math.sin(w) * v], ansicht, slot: kante });
  F.push(...F.map(spiegle)); return { art: 'netz', slot, flaechen: F };
}

// Ein Blech quer übers Auto (Flügel): profil = Umriss von der Seite [[z, y], ...], x = halbe Breite (Zahl oder je Punkt eine). ansichten je Kante
export function brett({ profil, x, slot = 'fluegel', ansichten = [], slots = [], los, spiegeln = false, xVon = null, enden = true }) {
  const F = [], n = profil.length, X = (i) => (Array.isArray(x) ? x[i] : x), L = (i) => (xVon === null ? -X(i) : xVon), f0 = profil.reduce((s, [z, y], i) => { const [z2, y2] = profil[(i + 1) % n]; return s + z * y2 - z2 * y; }, 0), s = f0 < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) { const k = (i + 1) % n, [za, ya] = profil[i], [zb, yb] = profil[k]; if (ansichten[i] === null) continue; F.push({ punkte: [[X(i), ya, za], [L(i), ya, za], [L(k), yb, zb], [X(k), yb, zb]], aussen: [0, -(zb - za) * s, (yb - ya) * s], ansicht: ansichten[i], slot: slots[i] }); }
  if (enden) { F.push({ punkte: profil.map(([z, y], i) => [X(i), y, z]), aussen: [1, 0, 0], vieleck: true }); F.push({ punkte: profil.map(([z, y], i) => [L(i), y, z]), aussen: [-1, 0, 0], vieleck: true }); }
  if (spiegeln) F.push(...F.map(spiegle)); return { art: 'netz', slot, flaechen: F, los };
}

// Runde Lampe auf beiden Seiten, schaut nach vorn (v = 1) oder hinten (v = -1): Topf, Ring und Glas. licht = 'vorne' / 'hinten' (leuchtet) oder null (nur Farbe)
export function rundlampe({ x, y, z, r, licht = 'vorne', farbe = 'scheinwerfer', kern = null, ring = 'chrom', topf = 0.03, segmente = 12, v = 1, ringBreit = 0.18, los, sockel = 'schwarz' }) {
  const T = [], scheibe = (rad, dz, extra) => ({ art: 'scheibe', mitte: [x, y, z + dz * v], radius: rad, segmente, v, spiegeln: true, los, ...extra });
  if (topf > 0) T.push({ art: 'rohr', slot: sockel, mitte: [x, y, z - topf / 2 * v], radius: r, laenge: topf, segmente, spiegeln: true, los });
  if (ring) T.push(scheibe(r, 0, { slot: ring }));
  T.push(scheibe(r * (ring ? 1 - ringBreit : 1), 0.004, licht ? { licht, farbe } : { slot: farbe }));
  if (kern) T.push(scheibe(r * 0.42, 0.007, licht ? { licht, farbe: kern, ohneGlut: true } : { slot: kern }));
  return T;
}

// --- Bemalung, die jedes Auto braucht ---------------------------------------------------------------
// Front- oder Heckscheibe: unten / oben = [y, halbe Breite] der Kabine; schwarzer Rahmen, Glas, zwei schräge Lichter
export function malScheibe(ansicht, unten, oben, { rand = 0.035, licht = true } = {}) {
  const [yu, xu] = unten, [yo, xo] = oben, p = (y0, x0, y1, x1) => [[-x0, y0], [x0, y0], [x1, y1], [-x1, y1]], h = yo - yu;
  return [{ art: 'polygon', ansicht, farbe: 'schwarz', punkte: p(yu, xu, yo, xo) }, { art: 'polygon', ansicht, farbe: 'glas', punkte: p(yu + rand, xu - rand - 0.01, yo - rand * 0.7, xo - rand * 0.5) },
    ...(licht ? [{ art: 'linie', ansicht, farbe: 'glasHell', dick: 3, punkte: [[-xo * 0.95, yu + h * 0.14], [-xo * 0.5, yu + h * 0.68]] }, { art: 'linie', ansicht, farbe: 'glasHell', dick: 2, punkte: [[xo * 0.12, yu + h * 0.14], [xo * 0.55, yu + h * 0.68]] }] : [])];
}
// Zwei Wischer unten an der Frontscheibe
export const malWischer = (y, x) => [{ art: 'linie', ansicht: 'vorne', farbe: 'schwarz', punkte: [[-x, y], [-x * 0.12, y + 0.05]] }, { art: 'linie', ansicht: 'vorne', farbe: 'schwarz', punkte: [[x * 0.03, y], [x * 0.9, y + 0.05]] }];
// Köpfe von Fahrer und Beifahrer, dezent hinter dem Glas
export const malHelme = (z, y, yVorn = y, x = 0.33) => [
  { art: 'helm', ansicht: 'seite', nur: 'links', mitte: [z, y], r: 0.085, farbe: 'helmFahrer', visier: 'vorne', schulter: [1.3, 1.6] }, { art: 'helm', ansicht: 'seite', nur: 'rechts', mitte: [z, y], r: 0.085, farbe: 'helmBeifahrer', visier: 'vorne', schulter: [1.3, 1.6] },
  { art: 'helm', ansicht: 'vorne', mitte: [x, yVorn], r: 0.08, farbe: 'helmFahrer', visier: 'mitte', schulter: [1.3, 1.6] }, { art: 'helm', ansicht: 'vorne', mitte: [-x, yVorn], r: 0.08, farbe: 'helmBeifahrer', visier: 'mitte', schulter: [1.3, 1.6] }];
// Seitenfenster: rahmen = Umriss der ganzen Fensterfläche (schwarz), scheiben = Liste von Umrissen (Glas)
export const malFenster = (rahmen, scheiben) => [{ art: 'polygon', ansicht: 'seite', farbe: 'schwarz', punkte: rahmen }, ...scheiben.map((punkte) => ({ art: 'polygon', ansicht: 'seite', farbe: 'glas', punkte })),
  ...scheiben.map((p) => { const z = p.map((q) => q[0]), y = p.map((q) => q[1]), m = (Math.min(...z) + Math.max(...z)) / 2, y0 = Math.min(...y), h = Math.max(...y) - y0; return { art: 'linie', ansicht: 'seite', farbe: 'glasHell', dick: 2, punkte: [[m + h * 0.3, y0 + h * 0.12], [m - h * 0.25, y0 + h * 0.8]] }; })];
// Feine Linie in Weiss (Lichtkante) oder Schwarz (Schattenfuge), durchscheinend
export const malKante = (ansicht, punkte, hell = false, deckt = hell ? 0.35 : 0.35) => ({ art: 'linie', ansicht, punkte, farbe: hell ? '#ffffff' : '#000000', deckt });
// Aussenspiegel auf beiden Seiten: ort = [x innen, x aussen, y unten, z hinten], fuss = x am Auto
export const spiegelTeile = ([x0, x1, y, z], fuss, slot = 'akzent', h = 0.09, t = 0.1) => [
  { art: 'quader', los: 'spiegel', slot, spiegeln: true, min: [x0, y, z], max: [x1, y + h, z + t] },
  { art: 'quader', los: 'spiegel', slot: 'spiegelGlas', spiegeln: true, min: [x0 + 0.012, y + 0.012, z - 0.004], max: [x1 - 0.012, y + h - 0.012, z] },
  { art: 'quader', los: 'spiegel', slot: 'schwarz', spiegeln: true, min: [fuss, y + 0.02, z + 0.02], max: [x0, y + 0.05, z + t - 0.03] }];
// Schattenlinie um die Radläufe
export const malRadlauf = (raeder, r) => raeder.map(([z, y]) => ({ art: 'ring', ansicht: 'seite', mitte: [z, y], r: [r - 0.02, r + 0.022], farbe: '#000000', deckt: 0.4 }));
