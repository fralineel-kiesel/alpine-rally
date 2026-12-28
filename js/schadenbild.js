// So sieht das kaputte Auto aus (M14): Beulen, Kratzer, gesprungene Scheiben, dunkle Scheinwerfer, abgefallene Teile, platter Reifen, schiefer Stand.
// Nur Optik, für jedes Automodell aus js/car.js (Spiel, Service-Park, Zielrampe). Was kaputt ist, sagt ein Zustand aus js/schaden.js.
//  - Beulen: Die Karosserie wird beim ersten Schaden einmal feiner unterteilt, danach verschiebt jeder Treffer nur ihre Ecken (kein Garbage pro Bild).
//    Jede Ecke hat eine heile Lage und einen Weg dorthin, darum kann der Service-Park das Auto sichtbar wieder ausbeulen (heile()).
//  - Abgefallene Teile (in js/autos.js mit "los" markiert) schrumpfen auf einen Punkt; teilNetz() gibt sie als loses Stück für js/schadenflug.js.
//  - Kratzer und Risse werden auf die Lack-Textur gemalt. Alles folgt aus dem Zustand, ohne Zufall. Schrauben: CONFIG.schaden.bild.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { AB, RAEDER, heil, kopiere, istUnberuehrt } from './schaden.js';

const klemme = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), weich = (x) => { const k = klemme(x); return k * k * (3 - 2 * k); };
const BIT = [0, AB.stossVorne, AB.stossHinten, AB.spiegelLinks, AB.spiegelRechts, AB.spoiler, 0]; // Nummer in los -> Bit in z.ab
// feste "Zufallszahl" (-1..1) je Stelle im Auto (Raster 12 cm: Punkte an derselben Stelle bekommen denselben Wert, das Blech reisst nicht auf)
const rau = (x, y, z, n) => { const s = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(y * 50) * 78.233 + Math.round(z * 50) * 37.719 + n * 17.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };

// Weg eines Punktes durch die Beulen: z = Zustand, L = halbe Länge des Autos. Ergebnis in weg[0..2]
const weg = [0, 0, 0];
function delle(z, L, x, y, l, los) {
  if (los === 6) { const k = l > 0 ? z.vorne : z.hinten; weg[0] = 0; weg[1] = y > 0.4 ? -0.14 * k / 100 : 0; weg[2] = 0; return; } // (Radhaus: duckt sich unter das eingedrückte Blech)
  const V = z.vorne / 100, H = z.hinten / 100, seite = x > 0 ? z.links / 100 : z.rechts / 100, D = CONFIG.schaden.bild.beule; let dx = 0, dy = 0, dz = 0;
  const v0 = L - D.vorneTief, h0 = L - D.hintenTief;
  if (V > 0 && l > v0) { // vorne: Nase eingedrückt, am meisten auf der getroffenen Seite (jede Seite für sich, M15); die Haube wirft Falten
    const t = Math.min(1.1, (l - v0) / D.vorneTief), nl = z.naseL / 100, nr = z.naseR / 100, m = nl * Math.exp(-((x - 0.38) ** 2) / 0.22) + nr * Math.exp(-((x + 0.38) ** 2) / 0.22); dz -= t * t * (V * D.vorne + D.vorneMehr * m);
    if (y > 0.5) dy += D.falte * (1 - Math.abs(2 * Math.min(1, t) - 1)) * (0.6 * V + 0.4 * m) - 0.1 * t * t * m; else dy -= 0.05 * t * m;
    dx += t * (0.05 * (nl - nr) + 0.045 * V * rau(x, y, l, 1)); dz += V * t * 0.05 * rau(x, y, l, 2); dy += V * t * 0.035 * rau(x, y, l, 3);
  }
  if (H > 0 && l < -h0) {
    const t = Math.min(1.1, (-l - h0) / D.hintenTief), b = Math.exp(-((x + 0.3) ** 2) / 0.3); dz += H * t * t * (D.hinten + D.hintenMehr * b);
    if (y > 0.55) dy += H * D.falte * 0.8 * (1 - Math.abs(2 * Math.min(1, t) - 1)); dx += H * t * 0.05 * rau(x, y, l, 4); dy += H * t * 0.04 * rau(x, y, l, 5);
  }
  const ax = Math.abs(x);
  if (seite > 0 && ax > 0.4) { // Seite: Türen eingedrückt, die Kotflügel nur zerknittert (sonst stäche das Rad durch)
    const t = klemme((ax - 0.4) / 0.45), g = Math.exp(-((l / 0.8) ** 2)), s = Math.sign(x), oben = y > 1 ? 0.45 : 1; dx -= s * seite * t * (D.seite * g * oben + 0.025 + 0.03 * rau(0, y, l, 6)); dy += seite * t * 0.03 * rau(0, y, l, 7) * oben; dz += seite * t * 0.03 * rau(0, y, l, 8);
  }
  if (los === 5) dy += x * D.fluegelSchief * klemme((H - 0.25) / 0.45); // Flügel schief, bevor er abfällt
  weg[0] = dx; weg[1] = dy; weg[2] = dz;
}

// Netz feiner unterteilen, wo es Beulen geben kann: lange Kanten halbieren (an derselben Kante immer gleich, darum keine Risse)
function feiner(g, los, L) {
  const D = CONFIG.schaden.bild.beule, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, aus = { pos: [], nor: [], uv: [], col: [], los: [] };
  const zone = (l, x) => l > L - D.vorneTief || l < -(L - D.hintenTief) || Math.abs(x) > 0.55, k2 = D.kante * D.kante, kante = (a, b) => ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) * (zone((a[2] + b[2]) / 2, (a[0] + b[0]) / 2) ? 1 : 0);
  const lege = (a, b, c, nr, tiefe) => {
    const ab = kante(a, b), bc = kante(b, c), ca = kante(c, a), m = Math.max(ab, bc, ca);
    if (m > k2 && tiefe < 7) { const [p, q, r] = m === ab ? [a, b, c] : m === bc ? [b, c, a] : [c, a, b], h = p.map((w, i) => (w + q[i]) / 2); lege(p, h, r, nr, tiefe + 1); lege(h, q, r, nr, tiefe + 1); return; }
    for (const p of [a, b, c]) { aus.pos.push(p[0], p[1], p[2]); aus.nor.push(p[3], p[4], p[5]); if (U) aus.uv.push(p[6], p[7]); if (C) aus.col.push(p[8], p[9], p[10]); } aus.los.push(nr, nr, nr);
  };
  for (let i = 0; i < P.count; i += 3) lege(...[0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k), N.getX(i + k), N.getY(i + k), N.getZ(i + k), U ? U.getX(i + k) : 0, U ? U.getY(i + k) : 0, C ? C.getX(i + k) : 0, C ? C.getY(i + k) : 0, C ? C.getZ(i + k) : 0]), los ? los[i / 3] : 0, 0);
  return aus;
}
function baueNetz(g, los, L) {
  const a = feiner(g, los, L), n = new THREE.BufferGeometry(), basis = new Float32Array(a.pos); n.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3)); n.setAttribute('normal', new THREE.Float32BufferAttribute(a.nor, 3));
  if (a.uv.length) n.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2)); if (a.col.length) n.setAttribute('color', new THREE.Float32BufferAttribute(a.col, 3));
  g.computeBoundingSphere(); n.boundingSphere = g.boundingSphere.clone();
  // Mitte jedes abnehmbaren Teils: dorthin schrumpft es, wenn es weg ist
  const mitte = BIT.map(() => [0, 0, 0, 0]); a.los.forEach((nr, i) => { if (nr) { const m = mitte[nr]; m[0] += basis[i * 3]; m[1] += basis[i * 3 + 1]; m[2] += basis[i * 3 + 2]; m[3]++; } }); for (const m of mitte) if (m[3]) { m[0] /= m[3]; m[1] /= m[3]; m[2] *= 0.9 / m[3]; }
  return { geo: n, basis, los: new Uint8Array(a.los), mitte, farbe: a.col.length ? new Float32Array(a.col) : null, weg: new Float32Array(basis.length), danach: null, hart: null };
}
// Wege aller Ecken für einen Zustand
function rechne(n, z, L, ziel) {
  const B = n.basis; for (let i = 0; i < n.los.length; i++) {
    const j = i * 3, x = B[j], y = B[j + 1], l = B[j + 2], nr = n.los[i];
    if (nr && z.ab & BIT[nr]) { const m = n.mitte[nr]; ziel[j] = m[0] - x; ziel[j + 1] = m[1] - y; ziel[j + 2] = m[2] - l; continue; }
    delle(z, L, x, y, l, nr); ziel[j] = weg[0]; ziel[j + 1] = weg[1]; ziel[j + 2] = weg[2];
  }
}

// --- Kratzer und Risse auf der Lack-Textur --------------------------------------------------------
const imPolygon = (x, y, p) => { let drin = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) drin = !drin; return drin; };
function maleSchaden(ctx, auto, z) {
  const m = auto.modell, F = CONFIG.schaden.bild.kratzer, D = auto.ansichten, zahl = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const strich = (d, x, y, dx, dy, n, f, drin = null) => { ctx.fillStyle = f; for (let i = 0; i < n; i++) { const px = Math.round(x + dx * i), py = Math.round(y + dy * i); if (px < d.x0 || py < d.y0 || px >= d.x0 + d.w || py >= d.y0 + d.hp || (drin && !drin(px + 0.5, py + 0.5))) continue; ctx.fillRect(px, py, 1, 1); } };
  // Kratzer: lange Striche an den Seiten, kurze an Nase, Haube und Heck; je mehr, desto dichter. von / bis = Ausschnitt der Ansicht (Anteile)
  const kratzen = (name, menge, von, bis, lang, steil, seed) => { const d = D[name], n = Math.round(menge / 100 * F.je[name]); for (let i = 0; i < n; i++) { const a = zahl(seed + i * 3), b = zahl(seed + i * 3 + 1), c = zahl(seed + i * 3 + 2), l = Math.round(lang * (0.3 + c)), x = d.x0 + d.w * (von[0] + (bis[0] - von[0]) * a), y = d.y0 + d.hp * (von[1] + (bis[1] - von[1]) * b); strich(d, x, y, 1, steil * (c - 0.5), l, F.farben[i % F.farben.length]); if (i % 3 === 0) strich(d, x + 1, y + 1, 1, steil * (c - 0.5), l - 2, F.farben[(i + 1) % F.farben.length]); } };
  const hoch = 1 - 0.9 / m.textur.hoeheBis; // (oberhalb der Türen sind Scheiben)
  if (z.k_links) kratzen('seiteL', z.k_links, [0.03, hoch], [0.85, 0.86], 22, 0.12, 5); if (z.k_rechts) kratzen('seiteR', z.k_rechts, [0.03, hoch], [0.85, 0.86], 22, 0.12, 71);
  if (z.k_vorne) { kratzen('vorne', z.k_vorne, [0.04, hoch], [0.85, 0.9], 9, 0.9, 131); kratzen('oben', z.k_vorne, [0.01, 0.12], [0.2, 0.85], 9, 0.7, 211); } if (z.k_hinten) kratzen('hinten', z.k_hinten, [0.04, hoch], [0.85, 0.9], 9, 0.9, 307);
  // Scheiben: Stern aus Rissen ab einem Punkt, auf allen gläsernen Flächen dieser Ansicht
  const glas = (name, menge, ort, seed) => { if (menge < CONFIG.schaden.bild.glasAb) return; const d = D[name], k = (menge - CONFIG.schaden.bild.glasAb) / (100 - CONFIG.schaden.bild.glasAb);
    m.bemalung.filter((b) => b.farbe === 'glas' && b.art === 'polygon' && b.ansicht === (name.startsWith('seite') ? 'seite' : name)).forEach((b, nr) => { const p = b.punkte.map(([u, v]) => { const [a, c] = d.px(u, v); return [d.x0 + a * d.k, d.y0 + c * d.k]; }), x0 = Math.min(...p.map((q) => q[0])), x1 = Math.max(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1])), y1 = Math.max(...p.map((q) => q[1])), mx = x0 + (x1 - x0) * ort[0], my = y0 + (y1 - y0) * ort[1], drin = (x, y) => imPolygon(x, y, p), strahlen = 6 + Math.round(6 * k);
      for (let i = 0; i < strahlen; i++) { let w = (i + 0.6 * zahl(seed + nr * 50 + i)) / strahlen * Math.PI * 2, x = mx, y = my; for (let t = 0; t < 3 + 2 * k; t++) { const l = 4 + zahl(seed + i * 7 + t) * 5; strich(d, x, y, Math.cos(w), Math.sin(w), l, i % 3 ? F.glas : F.glasDunkel, drin); x += Math.cos(w) * l; y += Math.sin(w) * l; w += (zahl(seed + i * 11 + t) - 0.5) * 1.1; } }
      ctx.fillStyle = F.glasDunkel; for (const [a, c] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) if (drin(mx + a, my + c)) ctx.fillRect(Math.round(mx + a), Math.round(my + c), 1, 1); }); };
  glas('vorne', z.vorne, [z.riss >= 0 ? 0.7 : 0.3, 0.72], 900); glas('seiteL', z.links, [0.45, 0.6], 940); glas('seiteR', z.rechts, [0.55, 0.6], 980); glas('hinten', z.hinten, [0.4, 0.6], 1020);
}

// Bild des Schadens für ein Auto: zeige(z) verbeult es, zeige(null) = wieder ganz heil (die alten Netze, Punkt für Punkt)
export function baueSchadenbild(auto) {
  const L = auto.modell.masse.laenge / 2, jetzt = heil(), lampen = auto.teilMeshes.find((m) => m.name === 'auto-scheinwerfer'), G = auto.glut.mesh.geometry, glutEcken = G.attributes.position, glutHeil = new Float32Array(glutEcken.array), glutArt = G.attributes.aArt, radHeil = auto.raeder.map((r) => r.lenk.position.y);
  let N = null, gemalt = '', an = false;
  const starr = ['auto-scheinwerfer', 'auto-ruecklicht', 'auto-rueckfahrlicht', 'auto-batterie'].map((n) => auto.teilMeshes.find((m) => m.name === n)).filter(Boolean), alt = new Map(starr.map((m) => [m, m.geometry]));
  function baue() {
    const l = auto.netze.los, grob = (g, los) => { const D = CONFIG.schaden.bild.beule, k = D.kante; D.kante = 99; const n = baueNetz(g, los, L); D.kante = k; return n; }; // (Lampen: nicht unterteilt)
    N = { haut: baueNetz(auto.netze.haut, l.haut, L), cockpit: auto.netze.cockpit ? baueNetz(auto.netze.cockpit, l.cockpit, L) : null, rest: starr.map((m) => [m, grob(alt.get(m), { 'auto-scheinwerfer': l.vorne, 'auto-ruecklicht': l.hinten, 'auto-rueckfahrlicht': l.rueck }[m.name] || null)]) };
  }
  const netze = () => [N.haut, ...(N.cockpit ? [N.cockpit] : []), ...N.rest.map((r) => r[1])];
  // Scheinwerfer: gelb = auf einer Seite dunkel, rot = alle. Ergebnis je Punkt: kaputt?
  const lampeAus = (z, x) => z.licht >= CONFIG.schaden.rot || (z.licht >= CONFIG.schaden.gelb && x * z.lampe > 0.02);
  function lampenFarben(z) {
    const n = N.rest.find(([m]) => m === lampen)[1], c = n.geo.attributes.color, K = CONFIG.schaden.bild.lampeAus, f = new THREE.Color(K); // (je Dreieck nach seiner Mitte: eine Lampe ist nie halb kaputt)
    for (let i = 0; i < c.count; i += 3) { const x = (n.basis[i * 3] + n.basis[i * 3 + 3] + n.basis[i * 3 + 6]) / 3, aus = lampeAus(z, x); for (let k = i; k < i + 3; k++) { const h = 0.75 + 0.5 * ((k * 7) % 3) / 2; if (aus) c.setXYZ(k, f.r * h, f.g * h, f.b * h); else c.setXYZ(k, n.farbe[k * 3], n.farbe[k * 3 + 1], n.farbe[k * 3 + 2]); } } c.needsUpdate = true;
    for (let i = 0; i < glutEcken.count; i++) { const x = glutHeil[i * 3], vorn = glutArt.getX(i) < 1.5; glutEcken.setY(i, vorn && lampeAus(z, x) ? -90 : glutHeil[i * 3 + 1]); } glutEcken.needsUpdate = true; // (Leuchten kaputter Lampen: weit weg unter der Erde)
  }
  const malen = (z) => { const s = z ? ['vorne', 'links', 'rechts', 'hinten', 'k_vorne', 'k_links', 'k_rechts', 'k_hinten', 'riss'].map((f) => z[f]).join() : ''; if (s === gemalt) return; gemalt = s; const c = z ? kopiere(z) : null; auto.bemaleNach(c ? (ctx) => maleSchaden(ctx, auto, c) : null); auto.lackierung(auto.lackName); };
  // Reifen: platt = zusammengedrückt, das Auto hängt auf dieser Ecke; kaputte Federung = es liegt tiefer und schief
  const lage = { nicken: 0, rollen: 0, hub: 0 }, schief = { nicken: 0, rollen: 0, hub: 0 };
  function stand(z) {
    const S = CONFIG.schaden.bild.stand, f = z.federung / 100, g = Math.PI / 180; let n = 0, vorn = 0, links = 0; auto.raeder.forEach((r, i) => { const flach = z[RAEDER[i]] >= CONFIG.schaden.rot; if (flach) { n++; vorn += i < 2 ? 1 : -1; links += i % 2 ? -1 : 1; } r.lenk.scale.set(flach ? 1.12 : 1, flach ? S.platt : 1, 1); r.lenk.position.y = radHeil[i] * (flach ? S.platt : 1); });
    if (n) { vorn /= n; links /= n; } // (mehrere Platten: das Auto hängt dorthin, wo die meisten sind)
    schief.nicken = vorn * S.neigung * g + f * S.federNeigung * 0.5 * g; schief.rollen = -links * S.neigung * 1.6 * g + f * S.federNeigung * g * (z.zug > 0 ? 1 : -1); schief.hub = -f * S.tiefer - 0.02 * Math.min(n, 2);
  }
  const S = {
    vorbereiten() { if (!N) baue(); }, // (beim Start einer Fahrt mit Schäden: sonst ruckelt der erste Crash)
    get an() { return an; }, z: jetzt, get netze() { return N; }, malen,
    zeige(z) {
      if (istUnberuehrt(z)) { if (!an) return; an = false; kopiere(heil(), jetzt); auto.setzeHaut(null, null); for (const m of starr) m.geometry = alt.get(m); glutEcken.array.set(glutHeil); glutEcken.needsUpdate = true; malen(null); stand(jetzt); return; }
      if (!N) baue(); kopiere(z, jetzt);
      for (const n of netze()) { rechne(n, z, L, n.weg); setzeLage(n, 1); }
      if (!an) { an = true; auto.setzeHaut(N.haut.geo, N.cockpit && N.cockpit.geo); for (const [m, n] of N.rest) m.geometry = n.geo; }
      lampenFarben(z); malen(z); stand(z);
    },
    // Federung mit schiefem Stand (f = Objekt aus js/federung.js; ohne Schaden dasselbe Objekt)
    federung(f) { if (!an) return f; lage.nicken = f.nicken + schief.nicken; lage.rollen = f.rollen + schief.rollen; lage.hub = f.hub + schief.hub; return lage; }, schief,
    // Service-Park: Wege als Attribut ans Netz hängen (vor und nach der Reparatur). schneideHaube() trägt sie in die ausgeschnittene Haube weiter
    fuerService(danach) {
      const nach = danach || heil(); for (const n of [N.haut, ...N.rest.map((r) => r[1])]) {
      n.danach = new Float32Array(n.basis.length); rechne(n, nach, L, n.danach); const a = new Float32Array(n.los.length * 4), b = new Float32Array(n.los.length * 3);
      for (let i = 0; i < n.los.length; i++) { const nr = n.los[i], hart = nr && (jetzt.ab & BIT[nr]) !== (nach.ab & BIT[nr]) ? 1 : 0; for (let k = 0; k < 3; k++) { a[i * 4 + k] = n.weg[i * 3 + k]; b[i * 3 + k] = n.danach[i * 3 + k]; } a[i * 4 + 3] = hart; }
      n.geo.attributes.position.array.set(n.basis); n.geo.setAttribute('aVor', new THREE.BufferAttribute(a, 4)); n.geo.setAttribute('aNach', new THREE.BufferAttribute(b, 3)); }
    },
    // ... Lampen, Kratzer, Reifen und Stand auf den Zustand nach der Arbeit (die Beulen macht sammleWege)
    fertig(danach) { const z = danach || heil(); kopiere(z, jetzt); lampenFarben(z); malen(danach); stand(z); },
    // Loses Stück für ein abgefallenes Teil (Bit aus AB): heiles Netz des Teils um seine Mitte, mit Ort im Auto
    teilNetz(bit) {
      const nr = BIT.indexOf(bit), n = N.haut, p = [], no = [], u = [], m = n.mitte[nr]; if (!m[3]) return null; const mz = m[2] / 0.9, A = n.geo.attributes; for (let i = 0; i < n.los.length; i++) if (n.los[i] === nr) { p.push(n.basis[i * 3] - m[0], n.basis[i * 3 + 1] - m[1], n.basis[i * 3 + 2] - mz); no.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); u.push(A.uv.getX(i), A.uv.getY(i)); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return { geo: g, ort: [m[0], m[1], mz] };
    },
    dispose() { if (N) for (const n of netze()) n.geo.dispose(); for (const g of alt.values()) g.dispose(); N = null; },
  };
  function setzeLage(n, k) { const a = n.geo.attributes.position, p = a.array, B = n.basis, W = n.weg; for (let i = 0; i < p.length; i++) p[i] = B[i] + W[i] * k; a.needsUpdate = true; }
  return S;
}

// Ausbeulen (Service-Park): alle Netze einer Gruppe, die Wege tragen (aVor, aNach), auf den Stand k setzen (0 = kaputt, 1 = nach der Reparatur)
export function sammleWege(gruppe) {
  const l = []; gruppe.traverse((o) => { if (o.isMesh && o.geometry.attributes.aVor) l.push({ g: o.geometry, basis: new Float32Array(o.geometry.attributes.position.array) }); }); let zuletzt = -1;
  return (k) => {
    if (k === zuletzt) return; zuletzt = k; const s = weich(k), h = k >= 0.5 ? 1 : 0;
    for (const { g, basis } of l) { const P = g.attributes.position, V = g.attributes.aVor.array, W = g.attributes.aNach.array; for (let i = 0; i < P.count; i++) { const t = V[i * 4 + 3] > 0.5 ? h : s; for (let q = 0; q < 3; q++) P.array[i * 3 + q] = basis[i * 3 + q] + V[i * 4 + q] * (1 - t) + W[i * 3 + q] * t; } P.needsUpdate = true; }
  };
}
