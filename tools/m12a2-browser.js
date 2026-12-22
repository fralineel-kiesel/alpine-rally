// Messwerkzeug M12a.2 (läuft im Browser, gestartet von tools/m12a2-test.mjs; auch auf den alten Ständen 0.12a und 0.12a.1).
// Das Spiel selbst lädt diese Datei nicht.

// Fester Punkt am Armaturenbrett (Hinterkante, vor dem Fahrer) und zwei Punkte links/rechts davon, in Auto-Koordinaten
const punkte = (A) => { const D = A.CONFIG.innenraum.autos[A.autoModell.modell.id].armaturen, x = A.CONFIG.kamera.modi.cockpit.autos[A.autoModell.modell.id].seite || 0; return [[x, D.y, D.hinten], [x + 0.2, D.y, D.hinten], [x - 0.2, D.y, D.hinten]]; };
export function lage(A, P = punkte(A)) {
  const g = A.autoModell.innenraum.gruppe, k = A.kamera; g.updateWorldMatrix(true, false); k.updateMatrixWorld();
  const p = P.map((q) => new A.THREE.Vector3(...q).applyMatrix4(g.matrixWorld).project(k)), X = (v) => v.x * 160, Y = (v) => v.y * 90, e = k.matrixWorld.elements;
  // y/x: Bildpunkte bei 320x180 ab der Bildmitte; neig: Neigung der Kante im Bild (Grad, + = im Uhrzeigersinn); hor: Neigung des Horizonts im Bild
  return { x: X(p[0]), y: Y(p[0]), neig: Math.atan2(Y(p[1]) - Y(p[2]), X(p[2]) - X(p[1])) * 180 / Math.PI, hor: Math.atan2(e[1], Math.hypot(e[0], e[2])) * 180 / Math.PI };
}
// Eine Etappe im Cockpit fahren (60 Bilder je Sekunde, wie im Spiel) und je Bild die Lage des Armaturenbretts im Bild messen.
// von/bis: nur dieses Stück aufzeichnen (Streckenmeter)
export const BEWEGUNG = async ({ stil = 'flott', modus = 'cockpit', bis = Infinity }) => {
  const F = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, P = A.physik, dt = 1 / 60, zeilen = []; let n = 0, weg = 0;
  if (A.querungen && A.querungen.an) { A.querungen.schritt = () => 0; A.querungen.pruefe = () => 0; }
  A.einstellungen.kamera = modus; const pk = punkte(A); let ruhe = null, x0 = P.x, z0 = P.z;
  try {
    F.fahreEtappe(A, stil, () => {
      if (!n) { A.kams.setze(modus, false); A.kameraSofort(); A.kameraFuehren(0); ruhe = lage(A, pk); x0 = P.x; z0 = P.z; }
      if (++n % 2) return;
      weg = Math.hypot(P.x - x0, P.z - z0) * Math.sign(P.vVor || 1); x0 = P.x; z0 = P.z;
      A.autoZeichnen(dt, weg); if (A.flug.zonen.length) A.sprungBild(dt, false); A.kameraFuehren(dt);
      const l = lage(A, pk);
      zeilen.push([+A.rennen.letztesS.toFixed(1), l.x, l.y, l.neig, l.hor, P.tempo, P.beschlVor, P.beschlSeit, A.flug.inLuft ? 1 : 0, A.untergrund, A.federung.rollen, A.federung.nicken, A.flug.ereignis.landung, (A.kams.cp || A.kams.hb).korr].map((v) => (typeof v === 'number' ? +v.toFixed(4) : v)));
      if (A.rennen.letztesS > bis) throw new Error('halt');
    });
  } catch (e) { if (e.message !== 'halt') throw e; }
  return { ruhe, zeilen };
};

// ===================================================================== Auto hinstellen, Bild lesen
// Cockpit bei Streckenmeter s0, Kamera eingeschwungen. probe = [Bildpunkte auf (+) oder ab, Grad Neigung] hält das Auto im Bild fest
export function stelleHin(A, { s0 = 600, modus = 'cockpit', lenk = 0, probe = null, bilder = 60 }) {
  const P = A.physik; A.anhalten = true; A.neustart(); A.kams.setze(modus, false); A.setzeAuf(s0); P.lenkwinkel = lenk * Math.PI / 180;
  if (A.kams.cp) A.kams.cp.probe = probe;
  A.kameraSofort(); for (let i = 0; i < bilder; i++) { A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); }
  A.welt.aktualisiere(A.kamera.position); A.strassenrand.aktualisiere(A.kamera.position);
}
const leser = (A) => { const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight; return { w, h, bild() { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; } }; };
// nur das Auto zeichnen, dahinter reines Magenta (fn(): in dieser Zeit). Die Kinder der Szene werden wirklich herausgenommen: visible = false
// reicht nicht, ein Teil der Landschaft schaltet sich beim Zeichnen selbst wieder ein (daran war auch die Spiegel-Prüfung von M12a.1 blind)
export function nurAuto(A, fn) {
  const z = A.szene, o = A.autoModell.objekt, alle = z.children, bg = z.background;
  z.children = alle.filter((c) => c === o || c.isLight); z.background = new A.THREE.Color(1, 0, 1);
  try { return fn(); } finally { z.background = bg; z.children = alle; }
}
const magenta = (p, i) => p[i * 4] > 250 && p[i * 4 + 1] < 5 && p[i * 4 + 2] > 250;
// Lochprobe: Wo man durchs Auto hindurchsieht, muss eine Scheibe sein. Je durchsichtigem Pixel ein Strahl vom Auge (Auto-Koordinaten): er
// muss durch die Frontscheibe oder ein Seitenfenster gehen. Dazu: unter der Haube darf kein Spalt zum Armaturenbrett offen sein
// gegenprobe: ein Stück Innenraum ausgeblendet, dann muss die Probe Löcher finden
export const LOCH = ({ s0, proben, lenk = 0, gegenprobe = false, bildAus = false }) => {
  const alsBild = (px, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'), d = k.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); k.putImageData(d, 0, 0); return c.toDataURL(); };
  const A = window.__alpineRally, T = A.THREE, D = A.CONFIG.innenraum.autos[A.autoModell.modell.id], g = A.autoModell.innenraum.gruppe, out = [];
  const [yu, zu, bu] = D.scheibe.unten, [yo, zo, bo] = D.scheibe.oben, B = D.bruestung, inv = new T.Matrix4(), au = new T.Vector3(), v = new T.Vector3();
  const fest = g.getObjectByName('innenraum-fest'); fest.visible = !gegenprobe;
  const beweglich = []; g.traverse((o) => { if (/lenkrad|hebel/.test(o.name)) { beweglich.push(o); o.visible = false; } }); // (davor: verdecken höchstens ein Loch)
  for (const probe of proben) {
    stelleHin(A, { s0, probe, lenk, bilder: 3 }); const { w, h, bild } = leser(A), px = nurAuto(A, bild), f = h / 180;
    g.updateWorldMatrix(true, false); inv.copy(g.matrixWorld).invert(); A.kamera.updateMatrixWorld(); au.setFromMatrixPosition(A.kamera.matrixWorld).applyMatrix4(inv);
    let loch = 0, spalt = 0, wo = null; const tol = 0.02;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!magenta(px, y * w + x)) continue;
      v.set((x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1, 0.5).unproject(A.kamera).applyMatrix4(inv).sub(au); // (Strahl au + t v)
      // Frontscheibe: Ebene durch die Punkte unten und oben (y, z), Breite dazwischen
      const nY = zo - zu, nZ = yu - yo, t = ((yu - au.y) * nY + (zu - au.z) * nZ) / (v.y * nY + v.z * nZ), Y = au.y + v.y * t, X = au.x + v.x * t, k = (Y - yu) / (yo - yu);
      const front = t > 0 && k > -tol && k < 1 + tol && Math.abs(X) < bu + (bo - bu) * k + tol;
      // Seitenfenster: neigt sich von der Türbrüstung aussen zur Dachkante innen
      const sg = Math.sign(v.x), ts = (sg * B.halbBreite - au.x) / v.x, td = (sg * D.dach.halbBreite - au.x) / v.x, seite = au.y + v.y * ts > B.y - tol && au.y + v.y * td < D.dach.y + tol && au.z + v.z * ts < zu + 0.25;
      if (!front && !seite) { loch++; wo ||= [Math.round(x / f - 160), Math.round(y / f)]; }
    }
    // Spalt: von unten her Auto, dann durchsichtig, dann wieder ein dickes Stück Auto (Haube), noch unter dem Horizont
    // (nur zwischen den Füssen der A-Säulen)
    const fuss = (sd) => { v.set(sd * bu, yu, zu).applyMatrix4(g.matrixWorld).project(A.kamera); return (v.x + 1) / 2 * w; }, vonX = Math.max(0, Math.ceil(fuss(1) + 14 * f)), bisX = Math.min(w, Math.floor(fuss(-1) - 14 * f));
    for (let x = vonX; x < bisX; x++) { let y = 0; while (y < h && !magenta(px, y * w + x)) y++; const y0 = y; while (y < h && magenta(px, y * w + x)) y++; const y1 = y; while (y < h && !magenta(px, y * w + x)) y++; if (y1 < 85 * f && y < 95 * f && y - y1 > 4 * f) { spalt++; wo ||= [Math.round(x / f - 160), Math.round(y0 / f)]; } }
    out.push({ probe, w, h, loch, spalt, wo, ...(bildAus ? { url: alsBild(px, w, h) } : {}) });
  }
  fest.visible = true; for (const o of beweglich) o.visible = true; A.kams.cp.probe = null; return out;
};
// Uhren: (1) liegen alle drei Uhren mit ihrem ganzen Kreis und die Lampe im Bild? Grösster Überstand in Bildpunkten (≤ 0 = im Bild)
// (2) Was ist verdeckt? Jeder Bereich bekommt auf der Leinwand eine reine Farbe; Anteil, der davon im Bild zu sehen ist
export const UHREN = ({ s0, proben, lenk = 0 }) => {
  const A = window.__alpineRally, T = A.THREE, I = A.autoModell.innenraum, K = A.CONFIG.innenraum.kombi, H = A.CONFIG.hud.tacho, out = [], v = new T.Vector3();
  const kreis = (c, r, bogen) => { const l = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const w = Math.atan2(-y, x) * 180 / Math.PI; if (x * x + y * y <= r * r && (!bogen || x * x + y * y < 9 || w > -31 || w < -149)) l.push([c[0] + x, c[1] + y]); } return l; };
  const feld = (x, y, b, h) => { const l = []; for (let i = 0; i < b * h; i++) l.push([x + (i % b), y + ((i / b) | 0)]); return l; };
  const [dx, dy] = K.dreh, [tx, ty] = K.tempo, [lx, ly, lr] = K.lader, teile = {
    'Zeiger Drehzahl': kreis([dx, dy], H.drehzahlRadius - 3, true), 'Zeiger Tempo': kreis([tx, ty], H.tempoRadius - 3, true), 'Zeiger Lader': kreis([lx, ly], lr - 1, true),
    Gang: feld(dx - 4, dy + 3, 9, 10), Digital: feld(tx - 9, ty + 10, 18, 7), Schaltlicht: feld(dx - 8, dy - 9, 17, 4), Lampe: feld(...K.lampe, 13, 10),
  };
  const kreise = [[dx, dy, H.drehzahlRadius], [tx, ty, H.tempoRadius], [lx, ly, lr]];
  for (const probe of proben) {
    stelleHin(A, { s0, probe, lenk, bilder: lenk ? 60 : 3 }); const o = { probe, sicht: {} }, { w, h, bild } = leser(A), f2 = (h / 180) ** 2;
    let ueber = -1e9; I.tacho.updateWorldMatrix(true, false); A.kamera.updateMatrixWorld(); const [mb, mh] = I.tachoGroesse;
    for (const [cx, cy, r] of kreise) for (let g = 0; g < 360; g += 10) { v.set(((cx + 0.5 + Math.cos(g * Math.PI / 180) * r) / K.breite - 0.5) * mb, (0.5 - (cy + 0.5 + Math.sin(g * Math.PI / 180) * r) / K.hoehe) * mh, 0); I.tacho.localToWorld(v).project(A.kamera); ueber = Math.max(ueber, Math.abs(v.x) * 160 - 160, Math.abs(v.y) * 90 - 90); }
    o.ueber = ueber;
    const alt = I.tachoMaterial.map;
    for (const [n, l] of Object.entries(teile)) {
      const c = document.createElement('canvas'); c.width = K.breite; c.height = K.hoehe; const k = c.getContext('2d'); k.fillStyle = '#000'; k.fillRect(0, 0, c.width, c.height); k.fillStyle = '#ff00ff'; for (const [x, y] of l) k.fillRect(x, y, 1, 1);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; I.tachoMaterial.map = t; I.tachoMaterial.needsUpdate = true;
      const px = bild(); let z = 0; for (let i = 0; i < w * h; i++) if (magenta(px, i)) z++; o.sicht[n] = z / (l.length * f2); t.dispose();
    }
    I.tachoMaterial.map = alt; I.tachoMaterial.needsUpdate = true; out.push(o);
  }
  if (A.kams.cp) A.kams.cp.probe = null; return out;
};
// Starrkörper: Lage aller Teile (Haube, Innenraum, Spiegel, Käfig, Uhren) in der Karosserie, während einer Fahrt; nur Lenkrad (und Schalthebel) drehen
export const STARR = async ({ bis }) => {
  const F = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, a = A.autoModell, T = A.THREE, inv = new T.Matrix4(), m = new T.Matrix4(), erst = new Map(), max = new Map(), dt = 1 / 60; let n = 0, bewegt = 0;
  const teile = []; a.karosse.traverse((o) => { if (o.isMesh && o.name !== 'auto-flamme') teile.push(o); }); A.einstellungen.kamera = 'cockpit';
  try { F.fahreEtappe(A, 'flott', () => {
    if (++n % 2) return; A.autoZeichnen(dt, 0.4); if (A.flug.zonen.length) A.sprungBild(dt, false); A.kameraFuehren(dt); if (n % 10) return;
    a.karosse.updateWorldMatrix(true, true); inv.copy(a.karosse.matrixWorld).invert(); bewegt = Math.max(bewegt, Math.abs(A.kams.cp.hoch));
    for (const o of teile) { m.multiplyMatrices(inv, o.matrixWorld); const e = m.elements; if (!erst.has(o)) { erst.set(o, e.slice()); max.set(o, 0); } else { const r = erst.get(o); let d = 0; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(e[i] - r[i])); max.set(o, Math.max(max.get(o), d)); } }
    if (A.rennen.letztesS > bis) throw new Error('halt');
  }); } catch (e) { if (e.message !== 'halt') throw e; }
  return { teile: teile.map((o) => [o.name, max.get(o)]), bewegt };
};
// Ruhe: im Stand kein Zittern, auf Asphalt ruhig, in der Luft kein Rütteln; Pause friert ein (die Kamera wird dann nicht gerechnet)
export const RUHE = ({ s0 }) => {
  const A = window.__alpineRally, P = A.physik; stelleHin(A, { s0, bilder: 180 }); const l = [], c = A.kams.cp; for (let i = 0; i < 120; i++) { A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); l.push(c.hoch, c.neigen); }
  return { stand: Math.max(...l.filter((_, i) => !(i % 2))) - Math.min(...l.filter((_, i) => !(i % 2))), rau: c.rau, tempo: P.tempo };
};

// ===================================================================== Lenkrad (Teil C)
// Nur das Lenkrad zeichnen: Umriss kreisrund? Kranzdicke, Oberkante, sichtbare Farben (Nabe, Schriftzug) im fertigen Bild
export const LENKRAD = ({ s0 = 600, lenk = 0 }) => {
  const A = window.__alpineRally, I = A.autoModell.innenraum, D = A.CONFIG.innenraum.autos[A.autoModell.modell.id].lenkrad, g = I.gruppe; stelleHin(A, { s0, lenk, probe: [0, 0] });
  const { w, h, bild } = leser(A), f = h / 180, voll = bild(), alle = []; g.traverse((o) => { if (o.isMesh && o !== I.lenkrad) alle.push([o, o.visible]); });
  const haut = A.autoModell.karosse.children.filter((c) => c !== g).map((c) => [c, c.visible]), rad = A.autoModell.objekt.children.filter((c) => c !== A.autoModell.karosse).map((c) => [c, c.visible]);
  for (const [o] of [...alle, ...haut, ...rad]) o.visible = false; const px = nurAuto(A, bild); for (const [o, v] of [...alle, ...haut, ...rad]) o.visible = v;
  // Mitte und Radius je Winkel (nur was im Bild liegt): vom Rand der Mitte nach aussen bis zum letzten Pixel des Kranzes
  const mx = w / 2 + D.mitte[0] * f, my = D.mitte[1] * f, aussen = [], dick = [];
  for (let q = 5; q <= 175; q += 2) { const c = Math.cos(q * Math.PI / 180), s = Math.sin(q * Math.PI / 180); let ra = 0, ri = 0; for (let r = 95 * f; r > 30 * f; r -= 0.25) { const x = Math.floor(mx + c * r), y = Math.floor(my + s * r); if (x < 0 || x >= w || y < 0 || y >= h) continue; const da = !magenta(px, y * w + x); if (da && !ra) ra = r; if (ra && !da) { ri = r; break; } } aussen.push(ra / f); if (ri) dick.push((ra - ri) / f); }
  // Querschnitt oben (12 Uhr, ohne Speiche): Helligkeiten von aussen nach innen
  const schnitt = []; for (let r = D.radius - 0.5; r > D.radius - D.dicke; r -= 1) { const i = (Math.floor(my + r * f) * w + Math.floor(mx)) * 4; schnitt.push(Math.round((px[i] + px[i + 1] + px[i + 2]) / 3)); }
  let nabe = 0, schrift = 0; for (let i = 0; i < w * h; i++) { if (magenta(px, i)) continue; const [r, gr, b] = [voll[i * 4], voll[i * 4 + 1], voll[i * 4 + 2]], gl = px[i * 4] === r && px[i * 4 + 1] === gr && px[i * 4 + 2] === b; if (!gl) continue; if (b > 120 && b > r * 1.6 || r > 110 && r > gr * 2.5 && r > b * 2.5) nabe++; if (r > 150 && gr > 120 && b < 80) schrift++; }
  let speiche = 0; for (const sd of [-1, 1]) { const x = Math.floor(mx + sd * 38 * f), y = Math.floor(my - 38 * f * Math.tan(5 * Math.PI / 180)); if (y >= 0 && !magenta(px, y * w + x)) speiche++; }
  const q = [...dick].sort((a, b) => a - b); A.kams.cp.probe = null;
  return { rund: [Math.min(...aussen), Math.max(...aussen)], dicke: q[q.length >> 1], oben: (my / f + Math.max(...aussen.slice(35, 50))) / 180, nabe: nabe / f / f, schrift: schrift / f / f, speiche, schnitt, winkel: A.lenkrad.w * 180 / Math.PI };
};
// Was unten verdeckt ist: je Spalte die Höhe, bis zu der von unten her das Auto steht (Anteil der Bildhöhe)
export const VERDECKT = ({ s0 }) => {
  const A = window.__alpineRally; stelleHin(A, { s0, probe: [0, 0] }); const { w, h, bild } = leser(A), px = nurAuto(A, bild), sp = []; A.kams.cp.probe = null;
  for (let x = 0; x < w; x++) { let u = 0; for (let y = 0; y < h * 0.8; y++) { if (!magenta(px, y * w + x)) u = y + 1; else if (y - u > 3 * h / 180) break; } sp.push(u / h); }
  const o = [...sp].sort((a, b) => a - b); return { median: o[w >> 1], mitte: Math.max(...sp.slice((w >> 1) - 3, (w >> 1) + 4)), spalten: sp.filter((_, i) => i % 20 === 10).map((x) => +x.toFixed(2)) };
};
// Strasse voraus: ab wie vielen Metern sichtbar (Pixel nicht vom Auto verdeckt, kein Gelände davor), wie weit zusammenhängend
export const STRASSE = async ({ s0 }) => {
  const A = window.__alpineRally, M = await import('./kamera-messung.js'); stelleHin(A, { s0 }); const k = A.kamera; k.updateMatrixWorld();
  const { w, h, bild } = leser(A), px = nurAuto(A, bild), S = A.strecke; let zus = 0, erst = null, offen = true, luecke = 0;
  for (let d = 2; d <= 300; d += 2) { const s = s0 + d; if (s > S.laenge - 1) break; const i = Math.round(s), y = S.py[i] + 0.3, p = M.imBild(A, S.px[i], y, S.pz[i]);
    const sicht = p && magenta(px, Math.min(h - 1, ((p.y + 1) / 2 * h) | 0) * w + Math.min(w - 1, ((p.x + 1) / 2 * w) | 0)) && M.sichtFrei(A, k.position.x, k.position.y, k.position.z, S.px[i], y, S.pz[i]);
    if (sicht) { if (erst === null) erst = d; luecke = 0; if (offen) zus = d - erst + 2; } else if (erst !== null) { luecke += 2; if (luecke > 6) offen = false; } }
  return { erst, zus };
};
