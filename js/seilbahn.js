// Seilbahn (Meilenstein 11b, Streckendatei "seilbahn"): Umlauf-Gondelbahn von der Talstation zur Bergstation im Skigebiet.
// M11c.1 neu: Kabinen als Pixel-Sprites (js/gondelbild.js, 3 Grössenstufen, Farben abwechselnd, leichtes Pendeln), zwei
// Seile mit Durchhang (Kettenlinie, beim Laden gerechnet), Masten als Stütze mit Querträger und Rollenbatterien (höchstens
// ca. 30 m: sie stehen auf den Geländekuppen, so viele wie nötig), zwei Stationen (Talstation und Bergstation: Perron, Halle
// mit Maschinenhaus, Dach, Seilscheibe, Schild; oben mit Terrasse). Die Kabinen fahren in die Station, langsam um die
// Seilscheibe und auf der anderen Seite wieder hinaus (Umlauf, nie verschwinden). Reine Deko ausser den Stationen (Kollision
// wie ein Haus). Wege und Lagen sind beim Laden vorberechnet; je Bild werden nur die Kabinen nachgeschlagen (kein Garbage).
// Eintrag: { von: [s, lat], bis: [s, lat], gondeln } (Mitte der Seilscheibe an Tal- und Bergstation, lat + = rechts).
// Werte: config.js, Block seilbahn. Ohne "seilbahn" (Alpen, Finnland) passiert hier nichts.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { gondelSprite, setzeGondelBild } from './gondelbild.js';
import { baueFreiraum } from './freiraum.js';
import { leinwand, setze, hexZuRgb, zuTextur } from './pixel.js';
import { glatt } from './util.js';

export function baueSeilbahn(szene, strecke, netz, welt) {
  const D = STRECKE && STRECKE.seilbahn, C = CONFIG.seilbahn;
  const aus = typeof location !== 'undefined' && /[?&]seilbahn=aus/.test(location.search); // (nur Bildzeit-Messung)
  if (!D || !C || aus) return { an: false, aktualisiere: () => {}, masten: [], gondeln: 0, meshes: [], hindernisse: [], stationen: [] };
  const punkt = (s, lat) => { const p = strecke.punktBei(s); return { x: p.x - p.tz * lat, z: p.z + p.tx * lat }; };
  const A = punkt(D.von[0], D.von[1]), B = punkt(D.bis[0], D.bis[1]);
  const L = Math.hypot(B.x - A.x, B.z - A.z), ex = (B.x - A.x) / L, ez = (B.z - A.z) / L, qx = -ez, qz = ex;
  const h = C.spur / 2, ST = C.station, boden = (x, z) => welt.gelaendeHoehe(x, z);
  const linie = (a, q = 0) => [A.x + ex * a + qx * q, A.z + ez * a + qz * q];

  // --- Stationen: Mitte = Seilscheibe; "raus" zeigt zur Linie hin ---
  const stationen = [[A, 1, 'tal'], [B, -1, 'berg']].map(([P, r, art]) => {
    const rx = ex * r, rz = ez * r, sx = -rz, sz = rx; // raus und seitlich (lokal a, q)
    const lok = (a, q) => [P.x + rx * a + sx * q, P.z + rz * a + sz * q];
    const ecken = [[ST.hinten, -ST.breit], [ST.hinten, ST.breit], [ST.vorn, -ST.breit], [ST.vorn, ST.breit]].map(([a, q]) => boden(...lok(a, q)));
    const tief = Math.min(...ecken), yF = Math.max(...ecken) + ST.perron;
    return { art, x: P.x, z: P.z, rx, rz, sx, sz, lok, yF, tief, seilY: yF + ST.seilHoehe, a: r > 0 ? 0 : L };
  });
  const [SA, SB] = stationen;

  // --- Masten: von der Talstation aus jeweils so weit wie möglich (Spannweite), Mast so niedrig wie möglich (höchstens
  // mastMax), das Seil (Kettenlinie) überall mindestens bodenFrei über dem Gelände. Nicht auf Strasse, Korridor, Landezone,
  // Absturzkante, Felsgruppe oder in einer Station ---
  const frei = baueFreiraum(strecke), q = {};
  const gelaendeQuer = (a) => { let m = -Infinity; for (const o of [-h, 0, h]) m = Math.max(m, boden(...linie(a, o))); return m; };
  const mastOk = (a) => {
    const [x, z] = linie(a);
    if (netz) netz.abfrage(x, z, q); else strecke.abfrage(x, z, q);
    if (q.abstand < (netz ? netz.halbBei(q.s) : 4) + CONFIG.strasse.bankett + C.strasseAbstand) return false;
    if (frei.an && frei.drin(x, z, 3)) return false;
    if (welt.absturz && welt.absturz.graben(x, z, 1e9) < 1e9) return false;
    for (const zn of strecke.sprungZonen || []) if (q.s >= zn.von - 10 && q.s <= zn.bis + 10 && q.abstand < 40) return false; // (Anlauf und Landezone)
    for (const fg of STRECKE.felsgruppen || []) { const p = strecke.punktBei(fg.s), fx = p.x - p.tz * fg.seite * fg.lat, fz = p.z + p.tx * fg.seite * fg.lat; if (Math.hypot(x - fx, z - fz) < 10) return false; }
    return a > ST.vorn + 15 && a < L - ST.vorn - 15;
  };
  // Kettenlinie zwischen (0, y0) und (sp, y1) mit Durchhang ca. durchhang % der Spannweite: y(x)
  const kette = (sp, y0, y1) => {
    const sag = Math.max(0.5, sp * C.durchhang / 100), c = (sp * sp) / (8 * sag), dy = y1 - y0;
    // x0 (Tiefpunkt) so, dass c·(cosh((sp−x0)/c) − cosh(−x0/c)) = dy (Halbierung)
    let lo = -10 * sp, hi = 11 * sp;
    for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2, f = c * (Math.cosh((sp - m) / c) - Math.cosh(-m / c)) - dy; if (f > 0) lo = m; else hi = m; }
    const x0 = (lo + hi) / 2, k0 = y0 - c * Math.cosh(-x0 / c);
    return (x) => k0 + c * Math.cosh((x - x0) / c);
  };
  const spannFrei = (a0, y0, a1, y1) => { // reicht der Bodenabstand auf der ganzen Spannweite?
    const f = kette(a1 - a0, y0, y1);
    for (let a = a0 + 4; a < a1 - 2; a += 4) {
      // (an den Stationen hängt das Seil zum Einsteigen tief: dort reichen ca. 4.5 m, nach 30 m wieder bodenFrei)
      const nahe = Math.min(a - ST.vorn, zielB - a), noetig = 4.5 + (C.bodenFrei - 4.5) * glatt(0, 30, nahe);
      if (f(a - a0) - gelaendeQuer(a) < noetig) return false;
    }
    return true;
  };
  const stuetzen = [{ a: ST.vorn, y: SA.seilY, station: true }];
  const zielB = L - ST.vorn;
  let warnung = '';
  for (let n = 0; n < 40; n++) {
    const cur = stuetzen[stuetzen.length - 1];
    if (zielB - cur.a <= C.spannMax && spannFrei(cur.a, cur.y, zielB, SB.seilY)) { stuetzen.push({ a: zielB, y: SB.seilY, station: true }); break; }
    let best = null;
    for (let a = Math.min(zielB - C.spannMin, cur.a + C.spannMax); a >= cur.a + C.spannMin && !best; a -= 4) {
      if (!mastOk(a)) continue;
      const g = boden(...linie(a));
      for (let H = C.mastMin; H <= C.mastMax && !best; H += 1) if (spannFrei(cur.a, cur.y, a, g + H)) best = { a, y: g + H, boden: g, hoch: H };
    }
    if (!best) { // (keine Lösung bis mastMax: nächste mögliche Stelle, so hoch wie nötig; meldet der Test)
      for (let a = cur.a + C.spannMin; a < zielB && !best; a += 4) {
        if (!mastOk(a)) continue;
        const g = boden(...linie(a));
        for (let H = C.mastMax; H <= 60 && !best; H += 1) if (spannFrei(cur.a, cur.y, a, g + H)) best = { a, y: g + H, boden: g, hoch: H };
      }
      warnung = 'Mast höher als mastMax';
    }
    if (!best) { stuetzen.push({ a: zielB, y: SB.seilY, station: true }); warnung = 'keine Lösung'; break; }
    stuetzen.push(best);
  }
  const masten = stuetzen.filter((s) => !s.station).map((s) => { const [x, z] = linie(s.a); return { a: s.a, x, z, boden: s.boden, oben: s.y, hoch: s.hoch }; });
  const spannen = stuetzen.slice(1).map((s, i) => ({ a0: stuetzen[i].a, a1: s.a, f: kette(s.a - stuetzen[i].a, stuetzen[i].y, s.y) }));
  const seilY = (a) => {
    if (a <= ST.vorn) return SA.seilY;
    if (a >= zielB) return SB.seilY;
    let k = 0; while (k < spannen.length - 1 && spannen[k].a1 < a) k++;
    return spannen[k].f(a - spannen[k].a0);
  };

  // --- Umlauf: Station A (Scheibe) → Seil hinauf (+h) → Station B (langsam um die Scheibe) → Seil hinunter (−h) → A ---
  const weg = []; // [x, y, z, inStation]
  const schritt = 0.5;
  const gerade = (a0, a1, o, inSt) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / schritt)); for (let k = 0; k < n; k++) { const a = a0 + ((a1 - a0) * k) / n; const [x, z] = linie(a, o); weg.push([x, seilY(a), z, inSt]); } };
  const bogen = (S, von, bis) => { // Halbkreis um die Scheibe (Winkel in der Ebene raus/seitlich, 0 = seitlich +)
    const n = Math.ceil((Math.PI * h) / (schritt * 0.5));
    for (let k = 0; k < n; k++) { const w = von + ((bis - von) * k) / n, a = Math.sin(w) * h, o = Math.cos(w) * h; const [x, z] = S.lok(a, o); weg.push([x, S.seilY, z, 1]); }
  };
  gerade(0, ST.vorn, h, 1);
  gerade(ST.vorn, zielB, h, 0);
  gerade(zielB, L, h, 1);
  // (in B zeigt "raus" zur Linie zurück: von +h über die Rückseite der Scheibe nach −h; lokal seitlich ist gespiegelt)
  bogen(SB, Math.PI, 2 * Math.PI);
  gerade(L, zielB, -h, 1);
  gerade(zielB, ST.vorn, -h, 0);
  gerade(ST.vorn, 0, -h, 1);
  bogen(SA, Math.PI, 2 * Math.PI);
  // Tempo: auf der Linie C.tempo, in den Stationen C.tempoStation, dazwischen über C.bremsWeg weich
  const n = weg.length, dist = new Float32Array(n);
  let rest = Infinity;
  for (let k = 0; k < 2 * n; k++) { const i = k % n; if (weg[i][3]) rest = 0; else rest += schritt; if (k >= n) dist[i] = rest; }
  rest = Infinity;
  for (let k = 2 * n - 1; k >= 0; k--) { const i = k % n; if (weg[i][3]) rest = 0; else rest += schritt; if (k < n) dist[i] = Math.min(dist[i], rest); }
  const zeiten = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, l = Math.hypot(weg[j][0] - weg[i][0], weg[j][1] - weg[i][1], weg[j][2] - weg[i][2]);
    const v = C.tempoStation + (C.tempo - C.tempoStation) * glatt(0, C.bremsWeg, dist[i]);
    zeiten[i + 1] = zeiten[i] + l / v;
  }
  const P = zeiten[n], DT = 0.1, NT = Math.ceil(P / DT);
  const lageX = new Float32Array(NT), lageY = new Float32Array(NT), lageZ = new Float32Array(NT);
  for (let t = 0, i = 0; t < NT; t++) {
    const T = t * DT; while (i < n - 1 && zeiten[i + 1] < T) i++;
    const j = (i + 1) % n, r = (T - zeiten[i]) / Math.max(1e-6, zeiten[i + 1] - zeiten[i]);
    lageX[t] = weg[i][0] + (weg[j][0] - weg[i][0]) * r; lageY[t] = weg[i][1] + (weg[j][1] - weg[i][1]) * r; lageZ[t] = weg[i][2] + (weg[j][2] - weg[i][2]) * r;
  }

  // --- Masten, Stationen (ein Mesh, Vertexfarben, flach) ---
  const pos = [], col = [], c = new THREE.Color();
  const tri = (a, b, d, farbe) => { c.set(farbe); for (const p of [a, b, d]) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); } };
  const quad = (a, b, d, e, farbe) => { tri(a, b, d, farbe); tri(a, d, e, farbe); };
  // Kiste (Mitte x, z; Achsen u = (ux, uz) und v; halbe Längen lu, lv; y0..y1), oben optional schmaler (Faktor oben)
  const kiste = (x, z, ux, uz, lu, lv, y0, y1, farbe, oben = 1, deckel = true) => {
    const vx = -uz, vz = ux;
    const P0 = (su, sv, y, f) => [x + ux * su * lu * f + vx * sv * lv * f, y, z + uz * su * lu * f + vz * sv * lv * f];
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) {
      const [a1, b1] = ring[k], [a2, b2] = ring[(k + 1) % 4];
      quad(P0(a1, b1, y0, 1), P0(a2, b2, y0, 1), P0(a2, b2, y1, oben), P0(a1, b1, y1, oben), farbe);
    }
    if (deckel) quad(P0(-1, -1, y1, oben), P0(-1, 1, y1, oben), P0(1, 1, y1, oben), P0(1, -1, y1, oben), farbe);
  };
  for (const m of masten) {
    // Stütze (unten breiter), Kopf, Querträger quer zur Linie, je Seil eine Rollenbatterie
    kiste(m.x, m.z, ex, ez, C.mastUnten / 2, C.mastUnten / 2, m.boden - 0.5, m.oben - 0.9, C.mastFarbe, C.mastOben / C.mastUnten, false);
    kiste(m.x, m.z, ex, ez, 0.45, 0.45, m.oben - 0.9, m.oben - 0.3, C.mastFarbe);
    kiste(m.x, m.z, ex, ez, 0.3, h + 0.8, m.oben - 0.75, m.oben - 0.35, C.mastFarbe);
    for (const o of [-h, h]) {
      const x = m.x + qx * o, z = m.z + qz * o;
      kiste(x, z, ex, ez, 1.3, 0.16, m.oben - 0.45, m.oben - 0.05, C.rollenFarbe);
      kiste(x, z, ex, ez, 0.06, 0.06, m.oben - 0.35, m.oben + 0.2, C.mastFarbe); // (Aufhängung der Rollen)
    }
  }
  const hindernisse = [];
  for (const S of stationen) {
    const L2 = (a, q2) => S.lok(a, q2), yF = S.yF;
    const ka = (a0, a1, q0, q1, y0, y1, farbe, deckel = true) => { const [x, z] = L2((a0 + a1) / 2, (q0 + q1) / 2); kiste(x, z, S.rx, S.rz, (a1 - a0) / 2, (q1 - q0) / 2, y0, y1, farbe, 1, deckel); };
    ka(ST.hinten, ST.vorn, -ST.breit, ST.breit, S.tief - 1.5, yF, ST.beton);                          // Perron (Fundament)
    ka(ST.hinten, ST.haus, -ST.breit, ST.breit, yF, yF + ST.hoch, ST.wand);                          // Maschinenhaus
    ka(ST.hinten - 0.05, ST.hinten + 0.1, -ST.breit + 1.2, ST.breit - 1.2, yF + 3, yF + 4.6, ST.glas); // Fensterband hinten
    for (const sd of [-1, 1]) {
      ka(ST.hinten + 1, ST.haus - 0.8, sd * ST.breit - 0.1, sd * ST.breit + 0.1, yF + 3, yF + 4.6, ST.glas); // Fenster seitlich
      ka(ST.vorn - 0.9, ST.vorn - 0.3, sd * ST.breit - 0.6, sd * ST.breit, yF, yF + ST.hoch + 0.3, ST.wand); // Pfeiler vorn
      ka(ST.haus, ST.vorn - 0.3, sd * ST.breit - 0.25, sd * ST.breit, yF + ST.hoch, yF + ST.hoch + 0.3, ST.wand); // Träger
    }
    // Satteldach längs (First über der Mitte), Untersicht dunkler, Giebel
    const yt = yF + ST.hoch + 0.3, yo = yt + ST.dach, a0 = ST.hinten - 0.6, a1 = ST.vorn + 0.4, b = ST.breit + 0.6;
    const W = (a, q2, y) => { const [x, z] = L2(a, q2); return [x, y, z]; };
    quad(W(a0, -b, yt), W(a1, -b, yt), W(a1, 0, yo), W(a0, 0, yo), ST.dachFarbe);
    quad(W(a0, b, yt), W(a0, 0, yo), W(a1, 0, yo), W(a1, b, yt), ST.dachFarbe);
    quad(W(a0, -b, yt - 0.05), W(a0, b, yt - 0.05), W(a1, b, yt - 0.05), W(a1, -b, yt - 0.05), ST.dachUnten);
    tri(W(a1, -b, yt), W(a1, b, yt), W(a1, 0, yo), ST.wand); tri(W(a0, b, yt), W(a0, -b, yt), W(a0, 0, yo), ST.wand);
    // Seilscheibe (waagrecht, Radius = halbe Spur) mit Achse
    const sy = S.seilY, nS = 18, [cx, cz] = L2(0, 0);
    for (let k = 0; k < nS; k++) {
      const w0 = (k / nS) * Math.PI * 2, w1 = ((k + 1) / nS) * Math.PI * 2;
      const p0 = [cx + Math.cos(w0) * (h + 0.25), cz + Math.sin(w0) * (h + 0.25)], p1 = [cx + Math.cos(w1) * (h + 0.25), cz + Math.sin(w1) * (h + 0.25)];
      tri([cx, sy + 0.25, cz], [p1[0], sy + 0.25, p1[1]], [p0[0], sy + 0.25, p0[1]], ST.scheibe);
      quad([p0[0], sy - 0.2, p0[1]], [p1[0], sy - 0.2, p1[1]], [p1[0], sy + 0.25, p1[1]], [p0[0], sy + 0.25, p0[1]], ST.scheibeRand);
    }
    kiste(cx, cz, S.rx, S.rz, 0.2, 0.2, sy + 0.25, yt, ST.scheibeRand);
    // Rampe seitlich hinunter, oben (Bergstation) eine Terrasse mit Geländer und Bänken
    const [rx0, rz0] = L2(0, ST.breit + 3);
    { const W2 = (a, q2, y) => { const [x, z] = L2(a, q2); return [x, y, z]; };
      quad(W2(-2, ST.breit, yF), W2(2, ST.breit, yF), W2(2, ST.breit + 6, boden(rx0, rz0) + 0.1), W2(-2, ST.breit + 6, boden(rx0, rz0) + 0.1), ST.beton); }
    if (S.art === 'berg') {
      ka(ST.hinten + 1, ST.vorn - 3, -ST.breit - 7, -ST.breit, S.tief - 1, yF - 0.15, ST.holz);
      for (let a = ST.hinten + 1.2; a <= ST.vorn - 3; a += 2) ka(a - 0.08, a + 0.08, -ST.breit - 6.95, -ST.breit - 6.8, yF - 0.15, yF + 0.9, ST.holzDunkel);
      ka(ST.hinten + 1, ST.vorn - 3, -ST.breit - 6.95, -ST.breit - 6.8, yF + 0.85, yF + 1.0, ST.holzDunkel);
      for (const a of [ST.hinten + 4, ST.hinten + 9]) ka(a - 1, a + 1, -ST.breit - 4, -ST.breit - 3.5, yF - 0.15, yF + 0.45, ST.holzDunkel);
    }
    // Kollision: Rand des Perrons (und der Terrasse) als Kreise, wie ein Haus
    const umriss = [[ST.hinten, -ST.breit - (S.art === 'berg' ? 7 : 0)], [ST.vorn, -ST.breit - (S.art === 'berg' ? 7 : 0)], [ST.vorn, ST.breit], [ST.hinten, ST.breit]];
    for (let k = 0; k < 4; k++) {
      const [a0b, q0] = umriss[k], [a1b, q1] = umriss[(k + 1) % 4], l = Math.hypot(a1b - a0b, q1 - q0), m = Math.ceil(l / 1.2);
      for (let j = 0; j < m; j++) { const [x, z] = L2(a0b + ((a1b - a0b) * j) / m, q0 + ((q1 - q0) * j) / m); hindernisse.push({ x, z, r: 0.6, art: 'holz' }); }
    }
  }
  const meshes = [];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const bau = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  szene.add(bau); meshes.push(bau);
  // Schilder an der Giebelseite (Pixel-Bild: Gondel-Piktogramm), ein Zeichenaufruf für beide
  const spos = [], suv = [], sidx = [];
  for (const S of stationen) {
    const yt = S.yF + ST.hoch + 0.3, a = ST.vorn + 0.45, v = spos.length / 3;
    for (const [q2, y, u, w] of [[-1.6, yt + 0.05, 0, 0], [1.6, yt + 0.05, 1, 0], [1.6, yt + 1.25, 1, 1], [-1.6, yt + 1.25, 0, 1]]) { const [x, z] = S.lok(a, q2); spos.push(x, y, z); suv.push(u, w); }
    sidx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(spos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2));
  sg.setIndex(sidx);
  const schild = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: schildTextur(), side: THREE.DoubleSide }));
  szene.add(schild); meshes.push(schild);
  // Seile: Linienzug dem Umlauf nach (zwei Seile auf der Linie, in den Stationen um die Scheibe)
  const linien = [];
  for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; linien.push(weg[i][0], weg[i][1], weg[i][2], weg[j][0], weg[j][1], weg[j][2]); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(linien, 3));
  const seil = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: C.seilFarbe }));
  szene.add(seil); meshes.push(seil);

  // --- Kabinen: gleichmässig in der Zeit verteilt (in den Stationen rücken sie zusammen) ---
  const N = D.gondeln, kabinen = [];
  for (let g = 0; g < N; g++) { const sp = gondelSprite(g); szene.add(sp); kabinen.push(sp); }
  let zeit = 0;
  // je Bild (dt = Weltzeit; Pause steht still); kx/kz = Kamera, pf = Bildhöhe/2 / tan(Sichtfeld/2) (Grössenstufe)
  function aktualisiere(dt, kx = 0, kz = 0, pf = 150) {
    zeit += dt;
    for (let g = 0; g < N; g++) {
      const T = (((zeit + (g * P) / N) % P) + P) % P, f = T / DT, i = Math.min(NT - 1, Math.floor(f)), j = (i + 1) % NT, r = f - i;
      const x = lageX[i] + (lageX[j] - lageX[i]) * r, y = lageY[i] + (lageY[j] - lageY[i]) * r, z = lageZ[i] + (lageZ[j] - lageZ[i]) * r;
      const sp = kabinen[g];
      sp.position.set(x, y, z);
      const d = Math.hypot(x - kx, z - kz) || 1, pendel = Math.max(-1, Math.min(1, Math.round(Math.sin(zeit * 2 * Math.PI / C.pendelZeit + g * 1.7) * 1.3)));
      setzeGondelBild(sp, (C.kabineHoch * pf) / d, pendel);
    }
  }
  aktualisiere(0, 1e9, 1e9);
  return {
    bau, // (M13a: Stationen, js/fenster.js)
    an: true, aktualisiere, masten, gondeln: N, meshes, laenge: L, lage: () => zeit, kabinen, stationen, hindernisse, warnung,
    umlauf: { periode: P, laenge: zeiten.length, x: lageX, y: lageY, z: lageZ, dt: DT }, seilY, linieVon: D.von[0], linieBis: D.bis[0],
    spannen: spannen.map((s) => s.a1 - s.a0),
  };
}

// Schild der Station: rote Tafel mit weissem Gondel-Piktogramm (32 x 12 Pixel)
function schildTextur() {
  const B = 32, H = 12, l = leinwand(B, H), rot = hexZuRgb('#c8262a'), w = hexZuRgb('#f6f6f6');
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) setze(l, x, y, y === 0 || y === H - 1 || x === 0 || x === B - 1 ? w : rot);
  for (let x = 3; x <= 28; x++) setze(l, x, 2, w);                       // Seil
  for (const [x0, x1] of [[6, 11], [20, 25]]) {                         // zwei Kabinen
    setze(l, (x0 + x1) >> 1, 3, w);
    for (let y = 4; y <= 9; y++) for (let x = x0; x <= x1; x++) setze(l, x, y, y === 5 || y === 6 ? (x === x0 || x === x1 ? w : rot) : w);
  }
  return zuTextur(l, { mipmaps: false });
}
