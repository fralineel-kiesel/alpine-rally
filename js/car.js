// Das Auto als 3D-Modell (seit M8a): baueAuto(modell, lackierung) baut es aus den Modelldaten in js/autos.js.
// Seit M8c für mehrere Autos (Garage); dispose() gibt ein Modell beim Wechsel wieder frei.
// Hier steht kein Wissen über ein bestimmtes Auto, nur der Baukasten:
//  - Karosserie: alle Teile mit Lack oder fester Farbe in EINER Geometrie (eine Lack-Textur, Pixel-Look),
//    die Farbe kommt aus einem kleinen Bildatlas, der im Code gemalt wird (Lackierung, Streifen, Nummern, Sponsoren,
//    Scheiben, Helme). Jede Fläche holt sich die Farbe aus der Ansicht, in die sie schaut (Seite, oben, vorne, hinten).
//  - Lichter: Scheinwerfer, Rücklichter (Bremslicht), Rückfahrlicht als eigene, unbeleuchtete Teile (Farbe umschalten).
//  - Räder: je ein Teil, Felge mit Speichen; bei hohem Tempo weich zur Scheibe (sonst "Wagenrad-Effekt").
//  - Dreck: im Shader der Karosserie und der Räder (kein eigenes Teil): unten mehr, nach oben weniger, als Pixel-Flecken.
// Die Fahrphysik steckt in physics.js; hier nur Aussehen.

import * as THREE from 'three';
import { baueBatterie, baueGlut } from './lampen3d.js'; // M13b
import { leuchtetSelbst } from './reflektoren.js'; // M13c
import { CONFIG } from './config.js';
import { baueInnenraum } from './innenraum.js'; // M12a: Cockpit
import { autoModell } from './autos.js';
import { pixelText, textBreite } from './pixel.js';
import { maleRad, radGeometrie } from './autorad.js'; // M15b: Reifen und Felgen je Auto

// ---------------------------------------------------------------------------------------------
// Bildatlas: Ansichten (Seite links/rechts, oben, vorne, hinten, Flügel) und einfarbige Felder
// ---------------------------------------------------------------------------------------------
// Bereich einer Ansicht in Autokoordinaten (Meter) und wie er auf die Textur kommt.
// Jede Ansicht ist so angelegt, dass ein Betrachter, der auf diese Fläche schaut, Texte richtig herum liest.
function ansichtenAnlegen(m) {
  const t = m.textur;
  // Grösse der Ansichten: Auto plus etwas Rand (Meter); Flügel: eigener Streifen von fluegelZ[0] bis fluegelZ[1]
  const Z = m.masse.laenge / 2 + 0.02, X = m.masse.breite / 2 + 0.03, Y = t.hoeheBis, [F0, F1] = t.fluegelZ;
  // px(u, v): Lage eines Punktes (Autokoordinaten der Ansicht) im Bereich, in Metern ab der linken oberen Ecke
  const def = {
    seiteL: { k: t.seite, b: 2 * Z, h: Y, achsen: ['z', 'y'], px: (z, y) => [(Z - z), (Y - y)] },   // von links: vorne links im Bild
    seiteR: { k: t.seite, b: 2 * Z, h: Y, achsen: ['z', 'y'], px: (z, y) => [(z + Z), (Y - y)] },   // von rechts: vorne rechts
    oben: { k: t.oben, b: 2 * Z, h: 2 * X, achsen: ['x', 'z'], px: (x, z) => [(Z - z), (X - x)] },
    vorne: { k: t.vorne, b: 2 * X, h: Y, achsen: ['x', 'y'], px: (x, y) => [(x + X), (Y - y)] },
    hinten: { k: t.hinten, b: 2 * X, h: Y, achsen: ['x', 'y'], px: (x, y) => [(X - x), (Y - y)] },
    fluegel: { k: t.fluegel, b: 2 * X, h: F0 - F1, achsen: ['x', 'z'], px: (x, z) => [(X - x), (F0 - z)] },
  };
  // M15b: weitere Ansichten eines Autos (textur.zusatz: { name: { wie: 'vorne' / 'hinten' / 'seite', y: [von, bis], k, z / x: halbe Breite } }), für Flächen, die in
  // derselben Blickrichtung hinter einer anderen liegen (Gitter im Heckflügel hinter der Heckscheibe). Gelesen wird wie in der Ansicht "wie"
  for (const [name, q] of Object.entries(t.zusatz || {})) { const b = q.halb || X; def[name] = { k: q.k, b: 2 * b, h: q.y[1] - q.y[0], achsen: ['x', 'y'], wie: q.wie, px: q.wie === 'hinten' ? (x, y) => [b - x, q.y[1] - y] : (x, y) => [x + b, q.y[1] - y] }; }
  // einfache Regal-Packung in den Atlas
  const namen = Object.keys(def).sort((a, b) => def[b].h * def[b].k - def[a].h * def[a].k);
  let x = 0, y = 0, zeile = 0;
  for (const n of namen) {
    const d = def[n];
    d.w = Math.ceil(d.b * d.k); d.hp = Math.ceil(d.h * d.k);
    if (x + d.w > t.breite) { x = 0; y += zeile; zeile = 0; }
    d.x0 = x; d.y0 = y;
    x += d.w; zeile = Math.max(zeile, d.hp);
  }
  // einfarbige Felder (4x4 Pixel) im Rest: in einer Reihe unter dem tiefsten Bereich
  const felder = { x0: 0, y0: y + zeile, n: 0 };
  if (felder.y0 + 4 > t.hoehe) throw new Error('Lack-Textur zu klein');
  return { def, felder };
}

// Farbe eines Namens: zuerst die Lackierung, dann die festen Autofarben (null = nicht malen)
function farbeVon(name, lack) {
  if (name in lack) return lack[name];
  const f = CONFIG.autoOptik.farben;
  if (name in f) return f[name];
  if (name[0] === '#') return name; // M15b: Farbe direkt in den Autodaten
  throw new Error(`Autofarbe unbekannt: ${name}`);
}

// Die Lack-Textur malen (auch beim Wechsel der Lackierung, gleiche Leinwand)
function maleLack(ctx, m, A, lack, feldListe, detailBreite, lackName) {
  const t = m.textur;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, t.breite, t.hoehe);
  // Grund: alles in Wagenfarbe
  ctx.fillStyle = farbeVon('lack', lack);
  for (const d of Object.values(A.def)) ctx.fillRect(d.x0, d.y0, d.w, d.hp);
  ctx.fillStyle = farbeVon('fluegel', lack);
  ctx.fillRect(A.def.fluegel.x0, A.def.fluegel.y0, A.def.fluegel.w, A.def.fluegel.hp);
  // einfarbige Felder
  feldListe.forEach((name, i) => {
    ctx.fillStyle = farbeVon(name, lack);
    ctx.fillRect(A.felder.x0 + i * 4, A.felder.y0, 4, 4);
  });
  // Bemalung, für jede passende Ansicht
  // M15b: zuerst das Muster dieser Lackierung (Streifen, Keile, Schrift), darüber das Auto selbst (Scheiben, Fugen, Grill)
  for (const b of [...((m.muster && m.muster[lackName]) || []), ...m.bemalung]) {
    if (b.abBreite && detailBreite < b.abBreite) continue; // kleine Schrift erst bei feinerem Bild (sonst Pixelrauschen)
    if (b.nichtBei && b.nichtBei.includes(lackName)) continue;
    const ziele = b.ansicht === 'seite' ? (b.nur === 'links' ? ['seiteL'] : b.nur === 'rechts' ? ['seiteR'] : ['seiteL', 'seiteR']) : [b.ansicht];
    for (const n of ziele) {
      male(ctx, A.def[n], n, b, lack, m);
      if (b.spiegeln) male(ctx, A.def[n], n, { ...b, gespiegelt: true }, lack, m);
    }
  }
}

// Punkt der Ansicht (Meter) -> Pixel im Atlas
function zuPixel(d, u, v) {
  const [a, b] = d.px(u, v);
  return [d.x0 + a * d.k, d.y0 + b * d.k];
}

// Für Texte: "rechts" und "oben" des Lesers in der Ansicht (u, v)
function leseRichtung(n, b) {
  if (n === 'seiteL') return { r: [-1, 0], o: [0, 1] };
  if (n === 'seiteR') return { r: [1, 0], o: [0, 1] };
  if (n === 'vorne') return { r: [1, 0], o: [0, 1] };
  if (n === 'hinten') return { r: [-1, 0], o: [0, 1] };
  // oben / Flügel (u = x, v = z): von hinten gelesen: rechts = -x, oben = +z; von vorne: rechts = +x, oben = -z
  return b.lesbarVon === 'vorne' ? { r: [1, 0], o: [0, -1] } : { r: [-1, 0], o: [0, 1] };
}

// Text (Pixelschrift) zentriert auf (u, v) der Ansicht malen, richtig herum für den Leser
const textLeinwand = typeof document !== 'undefined' ? document.createElement('canvas') : null;
function maleText(ctx, d, n, b, text, mitte, farbe) {
  const w = textBreite(text), h = 7, g = b.gross || 1; // (gross: M15b, so viele Punkte je Schriftpunkt)
  textLeinwand.width = w; textLeinwand.height = h;
  const tc = textLeinwand.getContext('2d');
  tc.clearRect(0, 0, w, h);
  pixelText(tc, text, 0, 0, 1, farbe, 'links', null);
  const { r, o } = leseRichtung(d.wie || n, b);
  // Richtungen in Pixeln: wohin zeigt "rechts" und "unten" des Textes im Atlas?
  const [p0x, p0y] = zuPixel(d, mitte[0], mitte[1]);
  const [prx, pry] = zuPixel(d, mitte[0] + r[0], mitte[1] + r[1]);
  const [pox, poy] = zuPixel(d, mitte[0] + o[0], mitte[1] + o[1]);
  const rx = Math.sign(Math.round(prx - p0x)), ry = Math.sign(Math.round(pry - p0y));
  const ux = -Math.sign(Math.round(pox - p0x)), uy = -Math.sign(Math.round(poy - p0y)); // "unten" = gegen "oben"
  const cx = Math.round(p0x - (rx * w + ux * h) * g / 2), cy = Math.round(p0y - (ry * w + uy * h) * g / 2);
  ctx.setTransform(rx * g, ry * g, ux * g, uy * g, cx, cy);
  ctx.drawImage(textLeinwand, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// Pixelgenau füllen: jedes Pixel, dessen Mitte im Umriss liegt (kein Kantenglätten). Nur im Rahmen
// box = [x0, y0, x1, y1] (Pixel) suchen und zusammenhängende Pixel einer Zeile als ein Rechteck malen (schneller Start)
function fuellePixel(ctx, d, drin, farbe, box) {
  ctx.fillStyle = farbe;
  const xa = Math.max(d.x0, Math.floor(box[0]) - 1), xb = Math.min(d.x0 + d.w, Math.ceil(box[2]) + 1);
  const ya = Math.max(d.y0, Math.floor(box[1]) - 1), yb = Math.min(d.y0 + d.hp, Math.ceil(box[3]) + 1);
  for (let py = ya; py < yb; py++) {
    let start = -1;
    for (let px = xa; px <= xb; px++) {
      const an = px < xb && drin(px + 0.5, py + 0.5);
      if (an && start < 0) start = px;
      else if (!an && start >= 0) { ctx.fillRect(start, py, px - start, 1); start = -1; }
    }
  }
}
// Rahmen um Punkte (Pixel)
function rahmen(punkte) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of punkte) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
}
function imPolygon(x, y, p) {
  let drin = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) drin = !drin;
  }
  return drin;
}

function male(ctx, d, n, b, lack, m) {
  const spx = (u, v) => zuPixel(d, b.gespiegelt ? -u : u, v);
  const farbe = b.farbe ? farbeVon(b.farbe, lack) : null;
  if (b.farbe && farbe === null) return; // (z. B. kein zweiter Streifen in dieser Lackierung)
  if (b.deckt) { ctx.save(); ctx.globalAlpha = b.deckt; maleForm(ctx, d, n, b, lack, m, spx, farbe); ctx.restore(); } else maleForm(ctx, d, n, b, lack, m, spx, farbe); // (deckt, M15b: durchscheinend, für Schatten und Glanz)
}
function maleForm(ctx, d, n, b, lack, m, spx, farbe) {
  if (b.art === 'linie') { // M15b: Linie durch Punkte, dick in Bildpunkten
    const g = b.dick || 1; ctx.fillStyle = farbe; ctx.save(); ctx.beginPath(); ctx.rect(d.x0, d.y0, d.w, d.hp); ctx.clip(); const p = b.punkte.map(([u, v]) => spx(u, v)), schon = new Set();
    for (let i = 0; i + 1 < p.length; i++) { const l = Math.max(1, Math.ceil(Math.max(Math.abs(p[i + 1][0] - p[i][0]), Math.abs(p[i + 1][1] - p[i][1])))); for (let q = 0; q <= l; q++) { const x = Math.floor(p[i][0] + (p[i + 1][0] - p[i][0]) * q / l - (g - 1) / 2), y = Math.floor(p[i][1] + (p[i + 1][1] - p[i][1]) * q / l - (g - 1) / 2), k = x * 4096 + y; if (!schon.has(k)) { schon.add(k); ctx.fillRect(x, y, g, g); } } }
    ctx.restore();
  } else if (b.art === 'kreis') {
    const [mx, my] = spx(b.mitte[0], b.mitte[1]), r1 = b.r * d.k; fuellePixel(ctx, d, (x, y) => Math.hypot(x - mx, y - my) <= r1, farbe, [mx - r1, my - r1, mx + r1, my + r1]);
  } else if (b.art === 'gitter') { // M15b: Feld mit Stäben (linie = Farbe, schritt in Bildpunkten, richtung 'h' waagrecht, 'v' senkrecht, 'x' beides)
    const p = [spx(b.von[0], b.von[1]), spx(b.bis[0], b.bis[1])], x0 = Math.round(Math.min(p[0][0], p[1][0])), x1 = Math.round(Math.max(p[0][0], p[1][0])), y0 = Math.round(Math.min(p[0][1], p[1][1])), y1 = Math.round(Math.max(p[0][1], p[1][1]));
    ctx.fillStyle = farbe; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.fillStyle = farbeVon(b.linie, lack); const k = b.schritt || 3, r = b.richtung || 'h';
    if (r !== 'v') for (let y = y0 + 1; y < y1; y += k) ctx.fillRect(x0, y, x1 - x0, 1); if (r !== 'h') for (let x = x0 + 1; x < x1; x += k) ctx.fillRect(x, y0, 1, y1 - y0);
  } else if (b.art === 'rechteck' || b.art === 'polygon') {
    const punkte = (b.art === 'rechteck'
      ? [[b.von[0], b.von[1]], [b.bis[0], b.von[1]], [b.bis[0], b.bis[1]], [b.von[0], b.bis[1]]] : b.punkte).map(([u, v]) => spx(u, v));
    fuellePixel(ctx, d, (x, y) => imPolygon(x, y, punkte), farbe, rahmen(punkte));
  } else if (b.art === 'ring') {
    const [mx, my] = spx(b.mitte[0], b.mitte[1]);
    const r0 = b.r[0] * d.k, r1 = b.r[1] * d.k;
    fuellePixel(ctx, d, (x, y) => { const r = Math.hypot(x - mx, y - my); return r >= r0 && r <= r1 && y <= my + 0.5; }, farbe,
      [mx - r1, my - r1, mx + r1, my + r1]);
  } else if (b.art === 'helm') {
    // Helm: runder Fleck mit dunklem Visier (grob, Farbfleck). visier: 'vorne' (Seitenansicht: nur zur Front hin),
    // 'mitte' (von vorne), 'keins' (von hinten sieht man den Hinterkopf)
    const [mx, my] = spx(b.mitte[0], b.mitte[1]);
    const r = b.r * d.k;
    fuellePixel(ctx, d, (x, y) => Math.hypot((x - mx) * 1.1, y - my) <= r, farbe, [mx - r, my - r, mx + r, my + r]);
    const vorneLinks = zuPixel(d, b.mitte[0] + 1, b.mitte[1])[0] < zuPixel(d, b.mitte[0], b.mitte[1])[0]; // wo ist im Atlas vorne?
    const imVisier = (x) => (b.visier === 'vorne' ? (vorneLinks ? x <= mx + 0.5 : x >= mx - 0.5) && Math.abs(x - mx) <= r * 1.0 : Math.abs(x - mx) <= r * 0.75);
    if (b.visier !== 'keins') {
      fuellePixel(ctx, d, (x, y) => y >= my - Math.max(1, r * 0.3) && y <= my + 0.2 && imVisier(x), farbeVon('visier', lack),
        [mx - r, my - Math.max(1, r * 0.3), mx + r, my + 0.2]);
    }
    // Schultern darunter (dunkel); b.schulter = [Breite, Höhe] mal r (fehlt: 1.5 / 1.9 wie in M8a)
    const [sb, sh] = b.schulter || [1.5, 1.9];
    fuellePixel(ctx, d, (x, y) => y > my + r && y <= my + r * sh && Math.abs(x - mx) <= r * sb, farbeVon('schulter', lack),
      [mx - r * sb, my + r, mx + r * sb, my + r * sh]);
  } else if (b.art === 'text') {
    maleText(ctx, d, n, b, b.text, [b.gespiegelt ? -b.mitte[0] : b.mitte[0], b.mitte[1]], farbe);
  } else if (b.art === 'nummer' || b.art === 'kennzeichen') {
    // Feld mit Rand, darin die Startnummer bzw. das Kennzeichen (Feld folgt der Leserichtung im Atlas)
    const nummer = b.art === 'nummer';
    const text = nummer ? m.nummer : m.kennzeichen;
    const grund = farbeVon(nummer ? 'nummerFeld' : 'kennzeichen', lack);
    const rand = farbeVon(nummer ? 'nummerRand' : 'kennzeichenSchrift', lack);
    const schrift = farbeVon(nummer ? 'nummerSchrift' : 'kennzeichenSchrift', lack);
    const { r } = leseRichtung(d.wie || n, b);
    const [p0x, p0y] = spx(b.mitte[0], b.mitte[1]);
    const [prx, pry] = spx(b.mitte[0] + r[0], b.mitte[1] + r[1]);
    const waagrecht = Math.abs(prx - p0x) > Math.abs(pry - p0y);
    const g = b.gross || 1, bw = textBreite(text) * g + (nummer ? 6 : 4) + (b.luft || 0) * 2, bh = 7 * g + 4 + (b.luft || 0) * 2;
    const w = waagrecht ? bw : bh, h = waagrecht ? bh : bw;
    const xa = Math.round(p0x - w / 2), ya = Math.round(p0y - h / 2);
    ctx.fillStyle = rand; ctx.fillRect(xa, ya, w, h);
    ctx.fillStyle = grund; ctx.fillRect(xa + 1, ya + 1, w - 2, h - 2);
    maleText(ctx, d, n, b, text, b.mitte, schrift);
  }
}

// ---------------------------------------------------------------------------------------------
// Geometrie: Dreiecke mit flacher Normale, Farbe über UV (Atlas) oder Vertex-Farbe (Lichter)
// ---------------------------------------------------------------------------------------------
const LOS = { vorne: 1, hinten: 2, spiegel: 3, spoiler: 5, innen: 6 }; // M14: Nummer der abnehmbaren Teile (3 = Spiegel links, 4 = rechts); 6 = Radhaus (muss unter der Haube bleiben)
function baueSammler() {
  return { pos: [], nor: [], uv: [], col: [], los: [] }; // (los, M14: je Dreieck die Nummer des abnehmbaren Teils, 0 = fest)
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();

// Dreieck a, b, c anhängen; aussen = ungefähre Richtung nach aussen (die Reihenfolge wird passend gedreht).
// uvVon(p, normale) gibt die UV eines Punktes, farbe (optional) die Vertex-Farbe
function dreieck(s, a, b, c, aussen, uvVon, farbe) {
  _a.set(...a); _b.set(...b); _c.set(...c);
  _n.subVectors(_b, _a).cross(_c.clone().sub(_a));
  if (_n.lengthSq() < 1e-12) return;
  if (aussen && _n.dot(aussen) < 0) { const t = b; b = c; c = t; _n.negate(); }
  _n.normalize();
  for (const p of [a, b, c]) {
    s.pos.push(p[0], p[1], p[2]);
    s.nor.push(_n.x, _n.y, _n.z);
    if (uvVon) { const [u, v] = uvVon(p, _n, a, b, c); s.uv.push(u, v); }
    if (farbe) s.col.push(farbe.r, farbe.g, farbe.b);
  }
}
function viereck(s, a, b, c, d, aussen, uvVon, farbe) {
  dreieck(s, a, b, c, aussen, uvVon, farbe);
  dreieck(s, a, c, d, aussen, uvVon, farbe);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Ein Teil als Liste von Flächen [{ punkte: [[x,y,z],...], aussen: Vector3 }] (Polygone, konvex oder triangulierbar)
function flaechenVon(t) {
  const F = [];
  if (t.art === 'netz') return t.flaechen.map((f) => ({ ...f, aussen: f.aussen ? V(...f.aussen) : null })); // M15b (js/autoform.js)
  if (t.art === 'scheibe' || t.art === 'rohr') { // M15b: runde Scheibe (schaut nach v = 1 vorn, -1 hinten) bzw. offenes Rohr nach vorn
    const n = t.segmente || 12, r = t.radius, [mx, my, mz] = t.mitte, P = (k, z, rad = r) => { const w = (k + 0.5) / n * Math.PI * 2; return [mx + rad * Math.cos(w), my + rad * Math.sin(w), z]; };
    if (t.art === 'scheibe') F.push({ punkte: Array.from({ length: n }, (_, k) => P(k, mz)), aussen: V(0, 0, t.v || 1) });
    else for (let k = 0; k < n; k++) { const w = (k + 1) / n * Math.PI * 2; F.push({ punkte: [P(k, mz + t.laenge / 2), P(k + 1, mz + t.laenge / 2), P(k + 1, mz - t.laenge / 2), P(k, mz - t.laenge / 2)], aussen: V(Math.cos(w), Math.sin(w), 0) }); }
  } else if (t.art === 'quader') {
    const [x0, y0, z0] = t.min, [x1, y1, z1] = t.max;
    const p = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
    F.push({ punkte: [p(1), p(3), p(7), p(5)], aussen: V(1, 0, 0) }, { punkte: [p(0), p(4), p(6), p(2)], aussen: V(-1, 0, 0) });
    F.push({ punkte: [p(2), p(6), p(7), p(3)], aussen: V(0, 1, 0) }, { punkte: [p(0), p(1), p(5), p(4)], aussen: V(0, -1, 0) });
    F.push({ punkte: [p(4), p(5), p(7), p(6)], aussen: V(0, 0, 1) }, { punkte: [p(0), p(2), p(3), p(1)], aussen: V(0, 0, -1) });
  } else if (t.art === 'trapez') {
    const [yu, xu, zuv, zuh] = t.unten, [yo, xo, zov, zoh] = t.oben;
    const u = [[xu, yu, zuv], [-xu, yu, zuv], [-xu, yu, zuh], [xu, yu, zuh]];
    const o = [[xo, yo, zov], [-xo, yo, zov], [-xo, yo, zoh], [xo, yo, zoh]];
    const ohne = t.ohne || [];
    const mitte = V(0, (yu + yo) / 2, (zuv + zuh + zov + zoh) / 4);
    // M8d: scheiben: ['vorne', 'hinten'] = diese Flächen (Front-/Heckscheibe der Kabine) holen ihre Farbe aus der
    // Ansicht vorne bzw. hinten, auch wenn sie so flach liegen, dass ihre Normale eher nach oben zeigt (sonst Dach-Farbe)
    const scheiben = t.scheiben || [];
    const add = (name, punkte) => {
      if (ohne.includes(name)) return;
      const c = punkte.reduce((s, p) => s.add(V(...p)), V(0, 0, 0)).multiplyScalar(1 / punkte.length);
      F.push(scheiben.includes(name) ? { punkte, aussen: c.sub(mitte), ansicht: name } : { punkte, aussen: c.sub(mitte) });
    };
    add('unten', u); add('oben', o);
    add('vorne', [u[0], u[1], o[1], o[0]]); add('hinten', [u[3], u[2], o[2], o[3]]);
    add('links', [u[0], u[3], o[3], o[0]]); add('rechts', [u[1], u[2], o[2], o[1]]);
  } else if (t.art === 'prisma') {
    const [x0, x1] = t.x;
    const P = t.profil;
    // Umlaufsinn (in z, y): positiv = gegen den Uhrzeiger
    let flaeche = 0;
    for (let i = 0; i < P.length; i++) { const [z1, y1] = P[i], [z2, y2] = P[(i + 1) % P.length]; flaeche += z1 * y2 - z2 * y1; }
    const dreiecke = THREE.ShapeUtils.triangulateShape(P.map(([z, y]) => new THREE.Vector2(z, y)), []);
    for (const [x, aussen] of [[x1, V(1, 0, 0)], [x0, V(-1, 0, 0)]]) {
      for (const tri of dreiecke) F.push({ punkte: tri.map((i) => [x, P[i][1], P[i][0]]), aussen });
    }
    for (let i = 0; i < P.length; i++) {
      const [za, ya] = P[i], [zb, yb] = P[(i + 1) % P.length];
      // Normale der Kante in (z, y), nach aussen (je nach Umlaufsinn)
      let nz = yb - ya, ny = -(zb - za);
      if (flaeche < 0) { nz = -nz; ny = -ny; }
      F.push({ punkte: [[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]], aussen: V(0, ny, nz) });
    }
  } else if (t.art === 'zylinder') {
    const n = t.segmente || 8, r = t.radius, h = t.laenge / 2, [mx, my, mz] = t.mitte;
    const punkt = (w, s) => (t.achse === 'x'
      ? [mx + s * h, my + r * Math.sin(w), mz + r * Math.cos(w)]
      : [mx + r * Math.cos(w), my + r * Math.sin(w), mz + s * h]);
    const ax = t.achse === 'x' ? V(1, 0, 0) : V(0, 0, 1);
    const kappe = (s) => Array.from({ length: n }, (_, k) => punkt((2 * Math.PI * k) / n, s));
    F.push({ punkte: kappe(1), aussen: ax.clone() }, { punkte: kappe(-1), aussen: ax.clone().negate() });
    for (let k = 0; k < n; k++) {
      const w0 = (2 * Math.PI * k) / n, w1 = (2 * Math.PI * (k + 1)) / n, wm = (w0 + w1) / 2;
      const aussen = t.achse === 'x' ? V(0, Math.sin(wm), Math.cos(wm)) : V(Math.cos(wm), Math.sin(wm), 0);
      F.push({ punkte: [punkt(w0, -1), punkt(w1, -1), punkt(w1, 1), punkt(w0, 1)], aussen });
    }
  }
  if (t.spiegeln) {
    const gesp = F.map((f) => ({ ...f, punkte: f.punkte.map(([x, y, z]) => [-x, y, z]), aussen: V(-f.aussen.x, f.aussen.y, f.aussen.z) }));
    F.push(...gesp);
  }
  return F;
}

// Fläche (Polygon) in Dreiecke (Fächer; die Polygone sind konvex oder schon Dreiecke)
function flaecheAnhaengen(s, f, uvVon, farbe, los = null) {
  const p = f.punkte, vorher = s.pos.length;
  if (f.vieleck && p.length > 3) for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(p.map((q) => new THREE.Vector2(q[2], q[1])), [])) dreieck(s, p[i], p[j], p[k], f.aussen, uvVon, farbe); // (M15b: ebenes Vieleck von der Seite, auch mit Ausschnitten)
  else for (let i = 1; i + 1 < p.length; i++) dreieck(s, p[0], p[i], p[i + 1], f.aussen, uvVon, farbe);
  const nr = los ? LOS[los] + (los === 'spiegel' && p.length && p[0][0] < 0 ? 1 : 0) : 0; for (let i = vorher; i < s.pos.length; i += 9) s.los.push(nr); // M14
}

// M12b: Fläche nur vor z = ab (in Fahrtrichtung): was dahinter liegt, wird abgeschnitten
function schneideAb(f, ab) {
  const out = [];
  f.punkte.forEach((p, i) => { const q = f.punkte[(i + 1) % f.punkte.length], d = p[2] > ab, e = q[2] > ab; if (d) out.push(p); if (d !== e) { const u = (ab - p[2]) / (q[2] - p[2]); out.push([0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * u)); } });
  return { ...f, punkte: out };
}

function zuGeometrie(s) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
  if (s.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
  if (s.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

// ---------------------------------------------------------------------------------------------
// Shader-Zusätze: Dreck (Karosserie und Räder) und Felgen-Unschärfe (Räder)
// ---------------------------------------------------------------------------------------------
const DRECK_GLSL = /* glsl */ `
  float dreckRausch(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
`;
function karosserieShader(mat, U) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDreck = U.dreck; sh.uniforms.uDreckFarbe = U.farbe; sh.uniforms.uDreckHoehe = U.hoehe;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAutoPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAutoPos = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAutoPos;\nuniform float uDreck;\nuniform vec3 uDreckFarbe;\nuniform vec3 uDreckHoehe;\n${DRECK_GLSL}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (uDreck > 0.0) {
          // unten voll, nach oben bis uDreckHoehe.y ausdünnend; Flecken im Raster uDreckHoehe.z (Pixel-Look)
          float hoch = clamp((uDreckHoehe.y - vAutoPos.y) / (uDreckHoehe.y - uDreckHoehe.x), 0.0, 1.0);
          float n = dreckRausch(floor(vAutoPos * uDreckHoehe.z));
          if (n < uDreck * pow(hoch, 0.8)) diffuseColor.rgb = mix(diffuseColor.rgb, uDreckFarbe, 0.8 + 0.2 * n);
        }`);
  };
  mat.customProgramCacheKey = () => 'auto-karosserie-m8a';
}
function radShader(mat, U) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDreck = U.dreck; sh.uniforms.uDreckFarbe = U.farbe; sh.uniforms.uUnschaerfe = U.unschaerfe;
    sh.uniforms.uReifen = U.reifen; sh.uniforms.uFelge = U.felge; sh.uniforms.uFelgeAnteil = U.felgeAnteil;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uDreck;\nuniform vec3 uDreckFarbe;\nuniform float uUnschaerfe;\nuniform float uReifen;\nuniform float uFelge;\nuniform float uFelgeAnteil;\n${DRECK_GLSL}`)
      .replace('#include <map_fragment>', `
        vec4 sampledDiffuseColor = texture2D( map, vMapUv );
        bool scheibe = vMapUv.y > 0.5 && vMapUv.x < 0.5;
        // Felge: weich von den Speichen zur gleichmässigen Scheibe (gleiche Stelle im rechten Teil der Textur)
        if (scheibe && uUnschaerfe > 0.0) sampledDiffuseColor = mix(sampledDiffuseColor, texture2D( map, vMapUv + vec2(0.5, 0.0) ), uUnschaerfe);
        diffuseColor *= sampledDiffuseColor;
        if (uDreck > 0.0) {
          float aufReifen = scheibe ? step(uFelgeAnteil, length(vMapUv - vec2(0.25, 0.75)) * 4.0) : 1.0;
          float menge = uDreck * mix(uFelge, uReifen, aufReifen);
          float n = dreckRausch(vec3(floor(vMapUv * 64.0), 1.0));
          if (n < menge) diffuseColor.rgb = mix(diffuseColor.rgb, uDreckFarbe, 0.85);
        }`);
  };
  mat.customProgramCacheKey = () => 'auto-rad-m8a';
}

// ---------------------------------------------------------------------------------------------
// baueAuto
// ---------------------------------------------------------------------------------------------
// detailBreite: Breite des 3D-Bildes in Pixeln (320, 480, 640): kleine Schrift wird erst ab bemalung.abBreite gemalt
export function baueAuto(modell = autoModell(CONFIG.autoOptik.modell), lackierungName = CONFIG.autoOptik.lackierung, detailBreite = 320) {
  const m = typeof modell === 'string' ? autoModell(modell) : modell;
  const O = CONFIG.autoOptik;
  const A = ansichtenAnlegen(m);

  // --- Farbfelder: alle Namen, die als "slot" vorkommen (Lack-Ansichten haben keinen) ---
  const feldListe = ['unterboden', 'fluegel', ...(m.innenFlaechen ? [m.innenFlaechen.farbe] : [])];
  for (const t of m.teile) if (!t.licht) for (const n of [t.slot, ...(t.flaechen || []).map((f) => f.slot)]) if (n && n !== 'lack' && n !== 'fluegel' && !feldListe.includes(n)) feldListe.push(n);
  const feldUV = (name) => {
    const i = feldListe.indexOf(name);
    return [(A.felder.x0 + i * 4 + 2) / m.textur.breite, 1 - (A.felder.y0 + 2) / m.textur.hoehe];
  };

  // --- Lack-Textur ---
  const leinwand = document.createElement('canvas');
  leinwand.width = m.textur.breite; leinwand.height = m.textur.hoehe;
  const ctx = leinwand.getContext('2d');
  const lackTex = new THREE.CanvasTexture(leinwand);
  lackTex.colorSpace = THREE.SRGBColorSpace;
  lackTex.magFilter = THREE.NearestFilter;
  lackTex.minFilter = THREE.NearestFilter;
  lackTex.generateMipmaps = false;
  let lackName = null, nachLack = null;
  // (M8c: jede Lackierung gehört zu einem Auto: unbekannt oder von einem anderen Auto = die erste dieses Autos)
  function lackierung(name) {
    const lack = m.lackierungen.includes(name) && O.lackierungen[name] ? name : m.lackierungen[0];
    maleLack(ctx, m, A, O.lackierungen[lack], feldListe, detailBreite, lack);
    if (nachLack) nachLack(ctx); // M14: Kratzer und gesprungene Scheiben darüber
    lackTex.needsUpdate = true;
    lackName = lack;
    return lack;
  }
  lackierung(lackierungName);

  // UV einer Fläche: Ansicht je Blickrichtung der Normale (Lack), sonst ein einfarbiges Feld
  const T = m.textur;
  const ansichtUV = (n, p) => {
    const d = A.def[n];
    const u = d.achsen[0] === 'x' ? p[0] : p[2], v = d.achsen[1] === 'y' ? p[1] : p[2];
    const [x, y] = zuPixel(d, u, v);
    return [x / T.breite, 1 - y / T.hoehe];
  };
  const richtung = (nrm) => {
    const ax = Math.abs(nrm.x), ay = Math.abs(nrm.y), az = Math.abs(nrm.z);
    if (ay >= ax && ay >= az) return nrm.y > 0 ? 'oben' : 'unten';
    if (ax >= az) return nrm.x > 0 ? 'seiteL' : 'seiteR';
    return nrm.z > 0 ? 'vorne' : 'hinten';
  };
  // Flächen nach vorne/hinten, die mitten im Auto liegen (Radlauf-Wände, Enden von Kotflügeln und Schwellern),
  // bekommen eine feste Farbe statt der Front-/Heck-Bemalung (sonst erscheinen dort Streifen von Scheinwerfern & Co.)
  const I = m.innenFlaechen;
  const innen = (a, b, c) => I && [a, b, c].every((q) => Math.abs(q[2]) < I.zBis && q[1] < I.yBis + 1e-9);
  // fest (M8d): Ansicht, die eine Fläche vorgibt (Scheiben der Kabine), statt der Richtung ihrer Normale
  // (M15b: 'seite' = die Seite, auf der die Fläche liegt; frei = schaut die Fläche ganz woandershin, gilt doch ihre Richtung)
  const uvFuer = (slot, fest, frei) => (p, nrm, a, b, c) => {
    if (frei && ((Math.abs(nrm.z) > 0.8 && !innen(a, b, c)) || (fest === 'seite' && Math.abs(nrm.x) < 0.35 && Math.abs(nrm.y) > Math.abs(nrm.z)) || (fest === 'oben' && nrm.y < 0.35))) fest = null;
    const r = fest ? (fest === 'seite' ? (a[0] + b[0] + c[0] > 0 ? 'seiteL' : 'seiteR') : fest) : richtung(nrm);
    if (slot === 'lack' && !fest && (r === 'vorne' || r === 'hinten') && innen(a, b, c)) return feldUV(I.farbe);
    if (slot === 'lack') return r === 'unten' ? feldUV('unterboden') : ansichtUV(r, p);
    if (slot === 'fluegel' && fest) return ansichtUV(fest, p);
    if (slot === 'fluegel') return r === 'oben' ? ansichtUV('fluegel', p) : feldUV('fluegel');
    return feldUV(slot);
  };

  // --- Teile sammeln: Karosserie (eine Geometrie), Lichter (je Art eine) ---
  const karosserie = baueSammler();
  // M12a.1: dieselbe Aussenhaut fürs Cockpit, ohne alles hinter der Frontscheibe (Kabine, Oberseite unter der Kabine, die im
  // Innenraum als hoher Boden zu sehen war, Aussenspiegel): dort steht der Innenraum
  const mitCockpit = CONFIG.innenraum && CONFIG.innenraum.autos[m.id], hautAb = mitCockpit ? mitCockpit.scheibe.unten[1] + 0.005 : 0;
  const haut = mitCockpit ? baueSammler() : null;
  const lichter = { vorne: baueSammler(), hinten: baueSammler(), rueck: baueSammler() };
  const lappen = []; // M15b: Ecken der dünnen Schmutzlappen [von, bis] (der Umriss des Geists lässt sie weg)
  for (const t of m.teile) {
    const flaechen = flaechenVon(t), ab = karosserie.pos.length / 3;
    if (t.licht) {
      const farbe = t.farbe ? new THREE.Color(farbeVon(t.farbe, O.lackierungen[lackName])) : null;
      for (const f of flaechen) flaecheAnhaengen(lichter[t.licht], f, null, farbe, t.los);
    } else {
      for (const f of flaechen) {
        const slot = f.slot || t.slot, uv = uvFuer(slot, f.ansicht, f.frei), los = t.los || (t.slot === 'radhaus' ? 'innen' : null);
        if (!t.nurCockpit) flaecheAnhaengen(karosserie, f, uv, null, los); // (nurCockpit, M15b: Blech am Fuss der Frontscheibe, nur von innen zu sehen; nurAussen: im Cockpit weglassen)
        if (haut && !t.nurAussen && f.punkte.some((q) => q[2] > hautAb)) flaecheAnhaengen(haut, mitCockpit.hautSchnitt ? schneideAb(f, hautAb) : f, uv, null, los);
      }
      if (t.slot === 'lappen') lappen.push([ab, karosserie.pos.length / 3]);
    }
  }

  // --- gemeinsame Werte für die Shader (ein Objekt, nur die Zahlen ändern sich) ---
  // (Zahlen-Werte mit eigener Form { zahl, value }: so legt das Setzen einer Kommazahl kein neues Objekt an)
  const D = O.dreck;
  const zahl = (w) => ({ zahl: true, value: w });
  const U = {
    dreck: zahl(0), farbe: { value: new THREE.Color(0, 0, 0) }, hoehe: { value: new THREE.Vector3(D.hoeheVoll, D.hoeheAus, D.raster) },
    unschaerfe: zahl(0), reifen: zahl(D.reifen), felge: zahl(D.felge), felgeAnteil: zahl(m.raeder.felgeRadius / m.raeder.radius),
  };

  const auto = new THREE.Group();      // folgt Position, Richtung und Gelände
  auto.name = 'auto';
  const karosse = new THREE.Group();   // Federung: neigt sich um den Schwerpunkt (Nicken, Rollen) und federt (Hub)
  karosse.position.y = m.schwerpunktHoehe;
  auto.add(karosse);
  const teilMeshes = [];
  const anKarosse = (geo, mat, name) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = -m.schwerpunktHoehe;
    mesh.name = name;
    karosse.add(mesh);
    teilMeshes.push(mesh);
    return mesh;
  };
  const lackMat = new THREE.MeshLambertMaterial({ map: lackTex, flatShading: true });
  karosserieShader(lackMat, U);
  const hautMesh = anKarosse(zuGeometrie(karosserie), lackMat, 'auto-karosserie'), hautGanz = hautMesh.geometry, hautCockpit = haut ? zuGeometrie(haut) : null;
  let hautJetzt = [hautGanz, hautCockpit]; // M14: verbeulte Haut statt der heilen (js/schadenbild.js)
  const F = O.farben;
  const farbe = (h) => new THREE.Color(h);
  const L = {
    hintenAus: farbe(F.ruecklichtAus), hintenAn: farbe(F.ruecklichtAn), rueckAus: farbe(F.rueckfahrAus), rueckAn: farbe(F.rueckfahrAn),
  };
  const matVorne = leuchtetSelbst(new THREE.MeshBasicMaterial({ vertexColors: true }));
  anKarosse(zuGeometrie(lichter.vorne), matVorne, 'auto-scheinwerfer');
  const matHinten = leuchtetSelbst(new THREE.MeshBasicMaterial({ color: L.hintenAus }));
  const matRueck = leuchtetSelbst(new THREE.MeshBasicMaterial({ color: L.rueckAus }));
  anKarosse(zuGeometrie(lichter.hinten), matHinten, 'auto-ruecklicht');
  anKarosse(zuGeometrie(lichter.rueck), matRueck, 'auto-rueckfahrlicht');
  // M13b: Lampenbatterie (nur sichtbar, wenn montiert) und Leuchten aller Lampen (nur sichtbar, wenn etwas leuchtet)
  const batterie = m.batterie ? anKarosse(...baueBatterie(m.batterie), 'auto-batterie') : null;
  if (batterie) batterie.visible = false;
  const glut = baueGlut(m);
  glut.mesh.position.y = -m.schwerpunktHoehe; glut.mesh.visible = false; karosse.add(glut.mesh);

  // --- Räder: vorne lenkbar, alle drehen sich; bleiben am Boden (neigen sich nicht mit der Karosserie) ---
  const r = m.raeder;
  const radLeinwand = document.createElement('canvas');
  maleRad(radLeinwand, r);
  const radTex = new THREE.CanvasTexture(radLeinwand);
  radTex.colorSpace = THREE.SRGBColorSpace;
  radTex.magFilter = THREE.NearestFilter;
  radTex.minFilter = THREE.NearestFilter;
  radTex.generateMipmaps = false;
  const radMat = new THREE.MeshLambertMaterial({ map: radTex, flatShading: true });
  radShader(radMat, U);
  const BAU = { dreieck, viereck, sammler: baueSammler, fertig: zuGeometrie }, radGeo = radGeometrie(r, BAU);
  // M8e: breitere Hinterräder (raeder.breiteHinten, xHinten; fehlen = wie vorne): eigene Geometrie, gleiches Material
  const radGeoHinten = r.breiteHinten && r.breiteHinten !== r.breite ? radGeometrie({ ...r, breite: r.breiteHinten }, BAU) : radGeo;
  const raeder = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const lenk = new THREE.Group();
    lenk.position.set(sx * (sz < 0 ? r.xHinten ?? r.x : r.x), r.radius, sz < 0 ? -(r.zHinten ?? r.z) : r.z); // (zHinten, M15b: Hinterachse näher oder weiter weg als die Vorderachse)
    const dreh = new THREE.Mesh(sz < 0 ? radGeoHinten : radGeo, radMat);
    dreh.name = 'auto-rad';
    if (sx < 0) dreh.scale.x = -1; // rechte Räder: gespiegelt (Aussenseite nach rechts)
    lenk.add(dreh);
    auto.add(lenk);
    raeder.push({ lenk, dreh, vorne: sz > 0 });
  }

  // --- einfacher dunkler Fleck als Schatten (so gross wie das Auto) ---
  let blob = null;
  if (O.blobSchatten) {
    const g = new THREE.PlaneGeometry(m.schatten.breite, m.schatten.laenge);
    g.rotateX(-Math.PI / 2);
    const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3, depthWrite: false }));
    s.position.y = 0.05;
    s.renderOrder = 1;
    s.name = 'auto-schatten';
    auto.add(s);
    blob = s;
  }

  // --- M8e: Flamme aus dem Auspuff beim Poppen: ein gemeinsames Teil für alle Rohre (modell.auspuff), unbeleuchtet,
  // additiv (leuchtet, unabhängig von Licht und Nebel), unsichtbar ohne Flamme (dann kein Draw Call). Je Rohr zwei
  // gekreuzte Dreiecke nach hinten, am Rohr hell, an der Spitze dunkel (Farbstufe über die Materialfarbe).
  const FL = CONFIG.auspuffFlamme, rohre = m.auspuff || [];
  let flamme = null;
  const flammen = []; // geplante Flammen { start, dauer, laenge } (feste Anzahl, kein neues Objekt pro Pop)
  if (rohre.length) {
    const n = rohre.length * 2 * 3, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const spitze = i % 3 === 2 ? 0.25 : 1; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = spitze; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    flamme = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide,
      forceSinglePass: true, // (durchsichtig und zweiseitig: sonst zeichnet three.js es in zwei Durchgängen)
    }));
    flamme.name = 'auto-flamme';
    flamme.visible = false;
    flamme.frustumCulled = false; // (die Form ändert sich; klein und nur kurz sichtbar)
    flamme.position.y = -m.schwerpunktHoehe;
    flamme.renderOrder = 2;
    karosse.add(flamme);
    for (let k = 0; k < 8; k++) flammen.push({ start: -1, dauer: 0, laenge: 0 });
  }
  let flammeLaenge = -1, flammeStufe = -1;
  const flammeFarben = (FL ? FL.farben : []).map((f) => new THREE.Color(f));
  // Form für eine Länge setzen (nur wenn sie sich ändert): je Rohr ein senkrechtes und ein waagrechtes Dreieck
  function flammeForm(L) {
    if (L === flammeLaenge) return;
    flammeLaenge = L;
    const a = flamme.geometry.attributes.position, p = a.array, b = Math.min(0.09, 0.05 + L * 0.07);
    let i = 0;
    const punkt = (x, y, z) => { p[i++] = x; p[i++] = y; p[i++] = z; };
    for (const r of rohre) {
      punkt(r.x, r.y - b, r.z); punkt(r.x, r.y + b, r.z); punkt(r.x, r.y, r.z - L);
      punkt(r.x - b, r.y, r.z); punkt(r.x + b, r.y, r.z); punkt(r.x, r.y, r.z - L);
    }
    a.needsUpdate = true;
  }

  // M12a: Innenraum fürs Cockpit (nur Autos mit Eintrag in CONFIG.innenraum.autos und einem Kamerapunkt im Cockpit):
  // eigene Gruppe an der Karosserie (federt mit), unsichtbar ausser im Cockpit; nicht in teilMeshes (Aussenmodell bleibt gleich)
  let innenraum = null;
  const ID = CONFIG.innenraum && CONFIG.innenraum.autos[m.id], KP = CONFIG.kamera.modi.cockpit && CONFIG.kamera.modi.cockpit.autos[m.id];
  if (ID && KP) {
    innenraum = baueInnenraum(ID, [KP.seite || 0, KP.hoch, KP.vor], KP.blickNeigung);
    innenraum.hoehe(-m.schwerpunktHoehe);
    karosse.add(innenraum.gruppe);
  }

  let bremsAn = null, rueckAn = null, lampenStand = 0; // (lampenStand M13b: 0 = wie bisher, 1 = Licht an, 2 = Nacht mit Licht aus, 3 = Nacht mit Licht an)
  const LN = CONFIG.scheinwerfer.lampen, schein = new THREE.Color(LN.hinten), glasAn = new THREE.Color(LN.glasAn);
  function lampenFarben() {
    const aus = lampenStand >= 2 ? LN.nachtAus : 1;
    if (bremsAn) matHinten.color.copy(L.hintenAn); else if (lampenStand % 2) matHinten.color.copy(schein); else matHinten.color.copy(L.hintenAus).multiplyScalar(aus);
    if (rueckAn) matRueck.color.copy(L.rueckAn); else matRueck.color.copy(L.rueckAus).multiplyScalar(aus);
    if (lampenStand % 2) matVorne.color.copy(glasAn); else matVorne.color.setScalar(lampenStand === 2 ? LN.nachtAus : 1); // (M13c: angezündet gelblich)
  }
  const radWinkel = new Float64Array(1); // Drehwinkel der Räder (Zahlenfeld: kein neues Objekt pro Bild)
  return {
    objekt: auto,
    karosse,
    blob, // M13a.1: dunkler Fleck unter dem Auto (im Sprung aus, sonst flöge er mit)
    // M12a.1: im Cockpit die Aussenhaut ohne Kabine zeigen (sonst immer die ganze)
    cockpitHaut(an) { const g = an && hautJetzt[1] ? hautJetzt[1] : hautJetzt[0]; if (hautMesh.geometry !== g) hautMesh.geometry = g; },
    // M12a.2: Sicht aus dem Cockpit (Innenraum sichtbar, Aussenhaut ohne Kabine) oder von aussen (ganzes Auto, kein Innenraum).
    // Der einzige Schalter dafür: Spiel, Demofahrt und Garage benutzen ihn; get liest den Zustand (Garage: merken und zurück)
    cockpitSicht(an) { if (!innenraum) return; innenraum.gruppe.visible = an; if (flamme) flamme.layers.set(an ? 1 : 0); /* (M13c: die Auspuffflamme sieht man von innen nie, das spart den Zeichenaufruf für die Scheibe) */ this.cockpitHaut(an); },
    get inCockpitSicht() { return !!(innenraum && innenraum.gruppe.visible); },
    innenraum, // M12a: { gruppe, lenkrad, tachoMaterial, lenken(w), dreiecke } oder null (Auto ohne Cockpit)
    modell: m,
    get lackName() { return lackName; },
    uniforms: U,
    leinwand, radLeinwand,
    zuAtlas: (ansicht, u, v) => zuPixel(A.def[ansicht], u, v), // M8b (für Tests): Punkt einer Ansicht -> Pixel der Lack-Textur
    // Räder: z = { lenkwinkel (rad, sichtbarer Einschlag vorne), strecke (gefahrene Meter seit dem letzten Bild,
    // rückwärts negativ), tempo (m/s, für die Unschärfe der Felge) } – ein Objekt statt drei Zahlen (nichts Neues pro Bild)
    raederBewegen(z) {
      radWinkel[0] += z.strecke / r.radius;
      // Drehung direkt als Quaternion setzen (wie rotation.x = ..., aber ohne Funktionsaufruf mit Kommazahl: so legt
      // der Browser pro Bild kein kleines Zahl-Objekt an). Die Euler-Winkel werden mitgeführt (nur zum Lesen).
      const sd = Math.sin(radWinkel[0] / 2), cd = Math.cos(radWinkel[0] / 2);
      const sl = Math.sin(z.lenkwinkel / 2), cl = Math.cos(z.lenkwinkel / 2);
      for (let i = 0; i < raeder.length; i++) {
        const rad = raeder[i], qd = rad.dreh.quaternion, ed = rad.dreh.rotation;
        qd._x = sd; qd._y = 0; qd._z = 0; qd._w = cd; ed._x = radWinkel[0];
        if (rad.vorne) {
          const ql = rad.lenk.quaternion, el = rad.lenk.rotation;
          ql._x = 0; ql._y = sl; ql._z = 0; ql._w = cl; el._y = z.lenkwinkel;
        }
      }
      const ab = O.radUnschaerfeAb, breite = Math.max(1e-6, O.radUnschaerfeBreite);
      const x = Math.min(1, Math.max(0, (Math.abs(z.tempo) - ab) / breite));
      U.unschaerfe.value = x * x * (3 - 2 * x);
    },
    // Federung: f = { nicken (rad, + = Nase runter), rollen (rad, + = lehnt nach rechts), hub (m, + = höher) },
    // z. B. das Objekt aus js/federung.js (ein Objekt statt drei Zahlen: so entsteht pro Bild nichts Neues).
    // Anschlag (Federweg): die vier Radläufe kommen den Reifen nie näher als raeder.radlaufLuft; sonst wird die
    // Karosserie so weit angehoben (sonst stäche das Rad bei starkem Nicken und Einfedern durch den Kotflügel)
    federung(f) {
      const nicken = f.nicken, rollen = f.rollen;
      let hub = f.hub;
      // tiefster der vier Radläufe (vorne/hinten mal links/rechts), ohne neue Objekte
      const tiefst = hub - Math.abs(Math.max(r.z, r.zHinten || 0) * Math.sin(nicken)) - Math.abs(r.x * Math.sin(rollen));
      if (tiefst < -r.radlaufLuft) hub += -r.radlaufLuft - tiefst;
      // (wie karosse.rotation.set(nicken, 0, rollen), Reihenfolge XYZ, aber direkt: kein Zahl-Objekt pro Bild)
      const sx = Math.sin(nicken / 2), cx = Math.cos(nicken / 2), sz = Math.sin(rollen / 2), cz = Math.cos(rollen / 2);
      const q = karosse.quaternion, e = karosse.rotation;
      q._x = sx * cz; q._y = -sx * sz; q._z = cx * sz; q._w = cx * cz;
      e._x = nicken; e._y = 0; e._z = rollen;
      karosse.position.y = m.schwerpunktHoehe + hub;
    },
    // M8e: Flamme planen: start (Sekunden in der Zeit von flammeBild), staerke 0..1 (Länge und Dauer dazwischen)
    flammePlanen(start, staerke) {
      if (!flamme || !FL || !FL.an) return false;
      let f = flammen[0];
      for (const x of flammen) if (x.start + x.dauer < f.start + f.dauer) f = x; // die älteste ersetzen
      const k = Math.max(0, Math.min(1, staerke));
      f.start = start; f.dauer = FL.dauer[0] + (FL.dauer[1] - FL.dauer[0]) * k; f.laenge = FL.laengeMin + (FL.laengeMax - FL.laengeMin) * k;
      return true;
    },
    // ... und jedes Bild zeigen (jetzt: gleiche Zeit wie bei flammePlanen). Ohne Flamme: unsichtbar, sonst nichts zu tun.
    // Stufe 0, 1, 2 (gelb-weiss, orange, rot) nach der verstrichenen Zeit, in der letzten Stufe etwas kürzer
    flammeBild(jetzt) {
      if (!flamme) return;
      let f = null;
      for (const x of flammen) if (x.start <= jetzt && jetzt < x.start + x.dauer && (!f || x.laenge > f.laenge)) f = x;
      if (!f) { if (flamme.visible) flamme.visible = false; return; }
      const stufe = Math.min(2, Math.floor(((jetzt - f.start) / f.dauer) * 3));
      flammeForm(stufe === 2 ? f.laenge * 0.75 : f.laenge);
      if (stufe !== flammeStufe) { flammeStufe = stufe; flamme.material.color.copy(flammeFarben[stufe]); }
      flamme.visible = true;
    },
    get flammeSichtbar() { return !!(flamme && flamme.visible); },
    get flammeStufeJetzt() { return flamme && flamme.visible ? flammeStufe : -1; },
    flamme,
    // M8c (Garage): wie stehen Bremslicht und Rückfahrlicht gerade? [bremse, rueckwaerts]
    get lichtZustand() { return [bremsAn, rueckAn]; },
    get bremst() { return !!bremsAn; }, get rueckwaerts() { return !!rueckAn; }, // (M13b: dasselbe ohne neue Liste je Bild)
    // Bremslicht und Rückfahrlicht (nur bei Änderung: Farbe des vorhandenen Materials setzen)
    lichter(bremse, rueckwaerts) {
      if (bremse !== bremsAn) { bremsAn = bremse; lampenFarben(); }
      if (rueckwaerts !== rueckAn) { rueckAn = rueckwaerts; lampenFarben(); }
    },
    // M13b: Lampenbatterie montiert? / Zustand der Lampen (0 bis 3, siehe lampenStand; js/scheinwerfer.js, js/garage.js)
    batterie(an) { if (batterie && batterie.visible !== an) batterie.visible = an; },
    lampen(stand) { if (stand !== lampenStand) { lampenStand = stand; lampenFarben(); } },
    glut, get lampenStand() { return lampenStand; }, get batterieDran() { return !!(batterie && batterie.visible); },
    // Dreck: d = { menge (0..autoOptik.dreck.max), r, g, b (Farbe linear, 0..1) }; an = false: kein Dreck zeigen
    dreck(d, an = true) {
      U.dreck.value = an ? d.menge : 0;
      const c = U.farbe.value;
      c.r = d.r; c.g = d.g; c.b = d.b;
    },
    lackierung,
    // Bildbreite (320, 480, 640) ändern: Lack neu malen, wenn dadurch Schrift dazukommt oder wegfällt
    detail(breite) {
      if (breite === detailBreite) return;
      detailBreite = breite;
      lackierung(lackName);
    },
    get detailBreite() { return detailBreite; },
    // Für Tests: Drehwinkel der Räder, Teile
    get radWinkel() { return radWinkel[0]; },
    raeder, teilMeshes,
    // M14: für js/schadenbild.js: Netze mit der Nummer des abnehmbaren Teils je Dreieck, Tausch der Haut, Bemalung nach dem Lack
    netze: { lappen, haut: hautGanz, cockpit: hautCockpit, los: { haut: karosserie.los, cockpit: haut ? haut.los : null, vorne: lichter.vorne.los, hinten: lichter.hinten.los, rueck: lichter.rueck.los } },
    setzeHaut(g, c) { const innen = hautMesh.geometry === hautJetzt[1]; hautJetzt = [g || hautGanz, hautCockpit ? c || hautCockpit : null]; this.cockpitHaut(innen); },
    bemaleNach(f) { nachLack = f; }, ansichten: A.def,
    // M8c: alles freigeben (Geometrien, Materialien, Texturen), z. B. beim Autowechsel in der Garage
    dispose() {
      if (auto.parent) auto.parent.remove(auto);
      const geos = new Set(), mats = new Set();
      auto.traverse((o) => { if (o.geometry) geos.add(o.geometry); if (o.material) mats.add(o.material); });
      for (const g of geos) g.dispose();
      hautGanz.dispose(); if (hautCockpit) hautCockpit.dispose();
      for (const x of mats) x.dispose();
      lackTex.dispose(); radTex.dispose();
      if (innenraum) innenraum.dispose();
      leinwand.width = 0; radLeinwand.width = 0; // (Leinwände klein machen: gibt ihren Speicher sofort frei)
    },
  };
}
