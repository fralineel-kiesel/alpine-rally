// Messwerkzeug für M12a.1 (läuft im Browser, gestartet von tools/m12a1-test.mjs; das Spiel lädt diese Datei nicht):
//   FAHRT  ein Testfahrer durch eine Pistenkreuzung (200 m davor bis 90 m danach), art:
//          'ohne' (Skifahrer aus), 'gerade' (nicht bremsen, nicht lenken; linie = Meter neben der Mitte), 'lenkt' (Lücke suchen, ohne
//          bremsen), 'bremst' (voll ab Sichtbarwerden, bis die eigene Spur frei ist), 'troedelt' (vor dem Auslösepunkt auf vT km/h),
//          'kriecht' (mit ca. 9.5 km/h durch), 'steht' (hält stehBei Meter vor der Kreuzung, 12 s lang)
//          faktor: Tempo nach dem Auslösen gegen den Testfahrer (0.85 … 1.15; über 1 mit einem sanften Schub)
//   REF    Referenztempo je Streckenmeter (Testfahrer ohne Skifahrer), SICHT: Auftauchen/Verschwinden je Kamera zählen (Pixel)
export const FAHRT = async ({ k, art, stil = 'digital', faktor = 1, linie = 0, reaktion = 0.3, vT = 0, stehBei = 0, sichtVor = 2.5 }) => {
  const f = await import('./testfahrer-browser.js');
  const A = window.__alpineRally, S = A.strecke, Q = A.querungen, R = A.rennen, P = A.physik, q = {}; A.anhalten = true;
  const K = Q.kreuzungen[k], a = Math.round(K.s - 200), b = Math.round(K.s + 90);
  window.__voll ||= {}; const voll = window.__voll[stil] ||= f.bauePfad(A, Array.from(S.px), Array.from(S.pz), f.PROFILE[stil]);
  A.neustart();
  const xs = Array.from(S.px.slice(a, b)), zs = Array.from(S.pz.slice(a, b));
  const p = f.bauePfad(A, xs, zs, f.PROFILE[stil]);
  for (let i = 0; i < p.n; i++) p.vZiel[i] = voll.vZiel[a + i];
  const versetze = (von, ziel) => { for (let i = 0; i < p.n; i++) { const s = a + i; const r = Math.max(0, Math.min(1, (s - von) / 45)), z = Math.max(0, Math.min(1, (s - K.s - 30) / 40)); const o = ziel * r * r * (3 - 2 * r) * (1 - z * z * (3 - 2 * z)); p.xs[i] = S.px[s] - S.tz[s] * o; p.zs[i] = S.pz[s] + S.tx[s] * o; } };
  if (linie) versetze(K.s - K.vor - 45, linie);
  if (art === 'ohne') { A.__sch ||= Q.schritt; Q.schritt = () => 0; }
  const schritt = A.physikSchritt; let start = true, t60 = 0, zeit = 0, tAus = 0, vAus = 0, tAn = 0, vmin = 99, gebremst = false, los = 0, sichtT = 0, ziel = 0;
  const L = A.CONFIG.kollision.autoLaenge, W = A.CONFIG.kollision.autoBreite, log = [], treff = [];
  A.physikSchritt = (dt, e, nf) => {
    if (start) { start = false; R.zustand = 'laeuft'; R.zeit = 5; R.naechsterCp = A.checkpoints.filter((c) => c.s < a).length; R.letztesS = a; A.stat.strafzeit = 0; A.stat.skifahrer = 0; }
    S.abfrage(P.x, P.z, q); const d = K.s - q.s; let ein = e;
    if (!tAus && d <= K.vor && d > 0) { tAus = A.querZeit(); vAus = P.tempo * 3.6; }
    if (tAus && d > 0 && faktor !== 1 && art !== 'bremst') { // Tempo nach dem Auslösen × faktor (Zieltempo des Fahrers, dazu ein sanfter Schub)
      if (!p.__f) { p.__f = 1; for (let i = 0; i < p.n; i++) if (a + i > q.s && a + i < K.s + 5) p.vZiel[i] = Math.max(voll.vZiel[a + i] * Math.min(1, faktor), window.__ref[K.s](a + i) * faktor); }
      const vR = window.__ref[K.s](q.s) * faktor, dv = vR - P.tempo;
      if (dv < -0.2) ein = { ...e, gas: 0, bremse: Math.min(1, -dv * 0.5) };
      else if (faktor > 1 && dv > 0) { const f1 = 1 + Math.min(dv * 2, 4) * dt / Math.max(5, P.tempo); P.vx *= f1; P.vz *= f1; P.vVor *= f1; }
    }
    if (art === 'lenkt' && tAus && A.querZeit() - tAus > 0.3 && d > 5) {
      // Lücke suchen: wo ist sie, wenn ich dort bin? Dann weich hinüber (wie ein Mensch), auf der Fahrbahn bleiben
      const G = K.luecke; let rest = 0, vv = Math.max(8, P.tempo); for (let x = 0; x < d - L / 2; x += 1) { const z = window.__ref[K.s](q.s + x) * faktor; vv = Math.min(z, Math.sqrt(vv * vv + 2 * 5)); rest += 1 / Math.max(5, vv); }
      const T = A.querZeit() + rest, u = G.mitte - (T - K.ankunft + L / 2 / Math.max(8, vv)) * K.tempo;
      const o = window.__oZiel = Math.max(-K.halb + 0.5, Math.min(K.halb - 0.5, u * K.berg)), s1 = K.s - 22;
      (window.__o ||= []).push(+o.toFixed(1)); if (!ziel) { window.__o = []; ziel = 1; p.__s0 = q.s; p.__o0 = q.seite; }
      for (let i = 0; i < p.n; i++) { const s = a + i, r = Math.max(0, Math.min(1, (s - p.__s0) / Math.max(25, s1 - p.__s0))), z = Math.max(0, Math.min(1, (s - K.s - 30) / 40)); const oo = (p.__o0 + (o - p.__o0) * r * r * (3 - 2 * r)) * (1 - z * z * (3 - 2 * z)); p.xs[i] = S.px[s] - S.tz[s] * oo; p.zs[i] = S.pz[s] + S.tx[s] * oo; }
    }
    if (art === 'bremst' && tAus) {
      const T = A.querZeit(); if (!sichtT) sichtT = Math.max(K.ankunft - sichtVor, Math.min(...K.plaetze.map((x) => x.start)));
      if (T >= sichtT + reaktion && !los) {
        // frei? alle Skifahrer, die noch kommen, haben die eigene Spur geräumt, bis das Auto dort ist
        const dF = d - L / 2, v = P.tempo, rest = dF <= 0 ? 0 : (Math.sqrt(v * v + 2 * 5 * dF) - v) / 5;
        const o = {}; let frei = true;
        for (const x of K.plaetze) { if (x.getroffen) continue; const w = x.w + Math.max(0, rest - 0.25 - Math.max(0, x.start - T)); for (let u = 0; u <= 0.6; u += 0.1) { Q.ort(x, Math.max(0, w + u), o); if (Math.abs(o.quer - q.seite) < W / 2 + A.CONFIG.querung.radius + 0.35) { frei = false; break; } } if (!frei) break; 
          if (K.berg * o.quer > 0 && K.berg * (o.quer - q.seite) > 0) { frei = false; break; } }
        if (frei) los = T; else ein = { ...e, gas: 0, bremse: d - L / 2 < 5 || P.tempo > 0.3 ? 1 : 0 };
        if (!los && P.vVor < 0.4) ein = { ...e, gas: 0, bremse: 0, handbremse: true };
      }
    }
    if (art === 'troedelt' && !tAus && d < K.vor + 60) { const z = Math.max(vT / 3.6, 0); if (d < K.vor + 40 && P.tempo > z) ein = { ...e, gas: 0, bremse: 1 }; else if (d < K.vor + 40) ein = { ...e, gas: Math.min(e.gas, 0.3), bremse: 0 }; }
    if (art === 'kriecht' && tAus && d - L / 2 < 200) { const dF = d - L / 2 - 6, vz = d > -9 ? Math.max(2.6, dF > 0 ? Math.sqrt(2.6 * 2.6 + 2 * 6.5 * dF) : 2.6) : 99; if (P.tempo > vz) ein = { ...e, gas: 0, bremse: Math.min(1, (P.tempo - vz) * 1.5) }; else if (d - L / 2 < 6 && d > -9) ein = { ...e, gas: P.tempo < vz - 0.15 ? 0.35 : 0.05, bremse: 0 }; }
    if (art === 'steht' && tAus) { const dF = d - stehBei; if (!los) { const vz = dF > 0 ? Math.sqrt(2 * 6.5 * dF) : 0; if (P.tempo > vz) ein = { ...e, gas: 0, bremse: P.tempo > 0.3 ? 1 : 0 }; if (dF < 0.5) { P.vx = 0; P.vz = 0; P.vVor = 0; ein = { ...e, gas: 0, bremse: 0 }; if (!sichtT) sichtT = A.querZeit(); } if (sichtT && A.querZeit() - sichtT > 12) los = 1; } }
    if (tAus && d > -5) vmin = Math.min(vmin, P.tempo * 3.6);
    if (!tAn && d - L / 2 <= 0) { tAn = A.querZeit(); log.push(+q.seite.toFixed(2), +(P.tempo * 3.6).toFixed(0)); }
    const v0 = P.tempo * 3.6, n0 = A.stat.skifahrer; schritt(dt, ein, nf); if (A.stat.skifahrer > n0) treff.push(+v0.toFixed(0) + (los ? 1000 : 0));
  };
  let e; try { e = f.fahreStueck(A, p, p.n - 5); } finally { A.physikSchritt = schritt; if (art === 'ohne') Q.schritt = A.__sch; }
  const r = { s: K.s, art, stil, faktor, linie, zeit: e.zeit + A.stat.strafzeit, fertig: e.fertig, treffer: A.stat.skifahrer, vAus, an: tAn - tAus, plan: K.ankunft - tAus, vmin, log, treff, zielQuer: art === 'lenkt' ? +window.__oZiel.toFixed(1) : 0, erst: K.zustand === 'weg' ? 0 : K.ankunft - Math.min(...K.plaetze.map((x) => x.start)), negativ: K.plaetze.filter((x) => K.ankunft + x.versatz < K.tAusgeloest - 1e-9).length };
  R.zustand = 'bereit'; return r;
};
// Referenztempo je Meter (ohne Skifahrer) für faktor
export const REF = async (stil) => {
  const f = await import('./testfahrer-browser.js'); const A = window.__alpineRally, Q = A.querungen; A.anhalten = true; const alt = Q.schritt; Q.schritt = () => 0;
  const v = new Float64Array(4400); f.fahreEtappe(A, stil, () => { v[Math.round(A.rennen.letztesS)] = A.physik.tempo; }); for (let i = 1; i < 4400; i++) if (!v[i]) v[i] = v[i - 1];
  Q.schritt = alt; window.__ref = {}; for (const K of Q.kreuzungen) window.__ref[K.s] = (s) => v[Math.max(0, Math.min(4399, Math.round(s)))];
};
export const SICHT = async ({ modus, halt, stil = 'mittel', ks = null }) => {
  const f = await import('./testfahrer-browser.js');
  const A = window.__alpineRally, S = A.strecke, Q = A.querungen, R = A.rennen, P = A.physik; A.anhalten = true; A.kams.setze(modus, false);
  const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight;
  const p1 = new Uint8Array(w * h * 4), p2 = new Uint8Array(w * h * 4); const pf = h / 2 / Math.tan(A.kamera.fov * Math.PI / 360);
  const lese = (px) => { A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); };
  const zaehle = (sps) => { for (const s of sps) s.visible = true; lese(p1); for (const s of sps) s.visible = false; lese(p2); let n = 0; for (let i = 0; i < p1.length; i += 4) if (p1[i] !== p2[i] || p1[i + 1] !== p2[i + 1] || p1[i + 2] !== p2[i + 2]) n++; return n; };
  const voll = f.bauePfad(A, Array.from(S.px), Array.from(S.pz), f.PROFILE[stil]); const out = [];
  for (const K of Q.kreuzungen) {
    if (ks && !ks.includes(K.s)) continue;
    A.neustart(); A.kams.setze(modus, false); const a = Math.max(26, Math.round(K.s - K.setzVor - 40)), b = Math.min(S.anzahl - 2, Math.round(K.s + 260));
    const p = f.bauePfad(A, Array.from(S.px.slice(a, b)), Array.from(S.pz.slice(a, b)), f.PROFILE[stil]); for (let i = 0; i < p.n; i++) p.vZiel[i] = voll.vZiel[a + i];
    const o = { s: K.s, wechsel: 0, sichtbar: [], losSicht: null, wartSicht: 0, wartMax: 0 }; let start = true, n = 0, fertigBei = 0, stehT = 0; const q = {};
    const schritt = A.physikSchritt, vorher = K.plaetze.map(() => false); let gesehen = 0, zust = 'weg';
    A.physikSchritt = (dt, e, nf) => {
      if (start) { start = false; R.zustand = 'laeuft'; R.zeit = 5; R.naechsterCp = A.checkpoints.filter((c) => c.s < a).length; R.letztesS = a; A.stat.strafzeit = 0; }
      let ein = e; S.abfrage(P.x, P.z, q); const d = K.s - q.s;
      if (halt && d < 60 && stehT < 14) { const dF = d - 14, vz = dF > 0 ? Math.sqrt(2 * 6 * dF) : 0; if (P.tempo > vz) ein = { ...e, gas: 0, bremse: P.vVor > 0.3 ? 1 : 0 }; if (dF < 0.7 && P.tempo < 1) { stehT += dt; ein = { ...e, gas: 0, bremse: 0, handbremse: true }; P.vx = P.vz = P.vVor = 0; } }
      schritt(dt, ein, nf);
      if (++n % 4) return;
      A.autoZeichnen(4 * dt, 0); A.kameraFuehren(4 * dt); A.welt.aktualisiere(A.kamera.position); A.strassenrand.aktualisiere(A.kamera.position);
      Q.aktualisiere(A.querZeit(), A.kamera.position.x, A.kamera.position.z, pf);
      const neu = []; K.plaetze.forEach((x, i) => { const v = x.sprites[0].visible; if (v !== vorher[i]) neu.push(x); vorher[i] = v; });
      if (neu.length) { const sps = neu.map((x) => x.sprites[0]), stand = K.plaetze.map((x) => x.sprites[0].visible);
        // (Verschwundene für die Messung an ihrem letzten Ort zeigen)
        const px = zaehle(sps); K.plaetze.forEach((x, i) => { x.sprites[0].visible = stand[i]; }); o.wechsel += neu.length;
        if (px) o.sichtbar.push(`${neu.length} Fig. ${stand[neu[0].j] ? 'erscheinen' : 'verschwinden'} bei Auto ${q.s.toFixed(0)} m, ${Math.hypot(sps[0].position.x - A.kamera.position.x, sps[0].position.z - A.kamera.position.z).toFixed(0)} m weit, w ${neu[0].w.toFixed(1)}: ${px} px`); }
      if (n % 24 === 0 && K.zustand === 'wartet') { const sps = K.plaetze.map((x) => x.sprites[0]); if (sps[0].visible) { const px = zaehle(sps); sps.forEach((x) => { x.visible = true; }); o.wartMax = Math.max(o.wartMax, px); if (px > 0 && !o.wartAb) o.wartAb = +(K.s - q.s).toFixed(0); } }
      if (K.zustand === 'laeuft' && o.losSicht === null) { const los = K.plaetze.filter((x) => A.querZeit() >= x.start + 0.15).map((x) => x.sprites[0]).filter((x) => x.visible); if (los.length) { const px = zaehle(los); los.forEach((x) => { x.visible = true; }); const dd = Math.hypot(los[0].position.x - A.kamera.position.x, los[0].position.z - A.kamera.position.z); if (px >= 0.125 * (1.7 * pf / dd) ** 2) o.losSicht = +(K.ankunft - A.querZeit()).toFixed(2); } }
    };
    try { f.fahreStueck(A, p, p.n - 5); } finally { A.physikSchritt = schritt; }
    o.zustand = K.zustand; R.zustand = 'bereit'; out.push(o);
  }
  return out;
};

// ===================================================================== Cockpit (Teil B und C)
// Auto hinstellen (Cockpit, Lenkrad auf lenk Grad Radeinschlag), Kamera eingeschwungen
export function stelleHin(A, { s0, modus = 'cockpit', lenk = 0, kmh = 0 }) {
  const P = A.physik; A.anhalten = true; A.neustart(); A.kams.setze(modus, false); A.setzeAuf(s0);
  P.vx = Math.sin(P.richtung) * kmh / 3.6; P.vz = Math.cos(P.richtung) * kmh / 3.6; P.vVor = kmh / 3.6; P.lenkwinkel = lenk * Math.PI / 180;
  A.kameraSofort(); for (let i = 0; i < 60; i++) { A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); }
  A.welt.aktualisiere(A.kamera.position); A.strassenrand.aktualisiere(A.kamera.position);
}
const leser = (A) => { const c = document.getElementById('spiel'), g = c.getContext('webgl2') || c.getContext('webgl'), w = g.drawingBufferWidth, h = g.drawingBufferHeight; return { w, h, bild() { const px = new Uint8Array(w * h * 4); A.renderer.render(A.szene, A.kamera); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); return px; } }; };
const gleich = (a, b, i) => a[i * 4] === b[i * 4] && a[i * 4 + 1] === b[i * 4 + 1] && a[i * 4 + 2] === b[i * 4 + 2];
// Uhren im Bild: die Instrumenten-Fläche bekommt je Uhr eine reine Farbe (Kreis mit ihrem Radius), gezählt wird, wie viel davon zu
// sehen ist (ganz = von nichts verdeckt und nicht abgeschnitten). nadel: nur der Bereich der Zeiger
export const UHREN = ({ s0, lenk = 0 }) => {
  const A = window.__alpineRally, I = A.autoModell.innenraum, K = A.CONFIG.innenraum.kombi, T = A.CONFIG.hud.tacho; stelleHin(A, { s0, lenk });
  const { w, h, bild } = leser(A), alt = I.tachoMaterial.map, out = { w, h, lenkrad: +(A.lenkrad.w * 180 / Math.PI).toFixed(0) };
  const uhren = { dreh: [...K.dreh, T.drehzahlRadius + 1], tempo: [...K.tempo, T.tempoRadius + 1], lader: [...K.lader], lampe: null };
  for (const [name, rad] of [['ganz', (r) => r], ['zeiger', (r) => r - 3]]) {
    const c = document.createElement('canvas'); c.width = K.breite; c.height = K.hoehe; const k = c.getContext('2d'), F = { dreh: '#ff0000', tempo: '#00ff00', lader: '#0000ff', lampe: '#ff00ff' }, soll = {};
    k.fillStyle = '#000'; k.fillRect(0, 0, c.width, c.height);
    for (const [n, u] of Object.entries(uhren)) { k.fillStyle = F[n]; soll[n] = 0; if (!u) { k.fillRect(K.lampe[0], K.lampe[1], 13, 10); soll[n] = 130; continue; } const r = rad(u[2]); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) { k.fillRect(u[0] + x, u[1] + y, 1, 1); soll[n]++; } }
    // (überlappende Kreise: Soll = tatsächlich gemalte Pixel)
    const d = k.getImageData(0, 0, c.width, c.height).data; for (const n in soll) soll[n] = 0; for (let i = 0; i < d.length; i += 4) for (const [n, f] of Object.entries(F)) if (d[i] === parseInt(f.slice(1, 3), 16) && d[i + 1] === parseInt(f.slice(3, 5), 16) && d[i + 2] === parseInt(f.slice(5, 7), 16)) soll[n]++;
    const t = new A.THREE.CanvasTexture(c); t.colorSpace = A.THREE.SRGBColorSpace; t.magFilter = t.minFilter = A.THREE.NearestFilter; t.generateMipmaps = false;
    I.tachoMaterial.map = t; I.tachoMaterial.needsUpdate = true; const px = bild(), f2 = (h / 180) ** 2; out[name] = {}; out.lage = {};
    for (const [n, f] of Object.entries(F)) { const [r, g, b] = [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16)); let z = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let i = 0; i < w * h; i++) if (Math.abs(px[i * 4] - r) < 6 && Math.abs(px[i * 4 + 1] - g) < 6 && Math.abs(px[i * 4 + 2] - b) < 6) { z++; const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } out[name][n] = z / (soll[n] * f2); out.lage[n] = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]; }
    t.dispose();
  }
  I.tachoMaterial.map = alt; I.tachoMaterial.needsUpdate = true;
  return out;
};
// Anteile: was unten verdeckt ist, Lenkrad (obere Hälfte im Bild), Aussenhaut im Innenraum, Zeichenaufrufe
export const ANTEILE = ({ s0, lenk = 0 }) => {
  const A = window.__alpineRally, I = A.autoModell.innenraum; stelleHin(A, { s0, lenk });
  const { w, h, bild } = leser(A), o = A.autoModell.objekt, mit = bild(); o.visible = false; const ohne = bild(); o.visible = true;
  const spalten = []; for (let x = 0; x < w; x++) { let u = 0; for (let y = 0; y < h; y++) { if (!gleich(mit, ohne, y * w + x)) u = y + 1; else if (y - u > 3) break; } spalten.push(u / h); }
  const L = I.lenkrad; L.visible = false; const ohneRad = bild(); L.visible = true; let rad = 0, oben = 0; for (let i = 0; i < w * h; i++) if (!gleich(mit, ohneRad, i)) { rad++; oben = Math.max(oben, ((i / w) | 0) + 1); }
  // obere Hälfte des Kranzes: Punkte auf dem Kranz (Winkel 10 … 170 Grad) im Bild?
  const D = A.CONFIG.innenraum.autos[A.autoModell.modell.id].lenkrad, v = new A.THREE.Vector3(), mr = D.radius > 1 ? D.radius * 2 * Math.tan(A.CONFIG.kamera.modi.cockpit.sichtfeld * Math.PI / 360) * D.abstand / 180 : D.radius; /* (M12a.2: Radius in Bildpunkten) */ let drin = 0, n = 0; o.updateMatrixWorld(true);
  for (let g = 10; g <= 170; g += 5) { v.set(-Math.cos(g * Math.PI / 180) * mr * (D.breiter || 1) * 0.95, Math.sin(g * Math.PI / 180) * mr * 0.95, 0); L.parent.localToWorld(v).project(A.kamera); n++; if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1) drin++; }
  const kinder = A.szene.children.map((c) => [c, c.visible]); for (const [c] of kinder) c.visible = c === o || c.isLight;
  const zaehle = () => { const R = A.renderer; R.info.autoReset = false; R.info.reset(); R.render(A.szene, A.kamera); const r = [R.info.render.calls, R.info.render.triangles]; R.info.autoReset = true; return r; };
  const a = zaehle(); o.visible = false; const b = zaehle(); o.visible = true; for (const [c, s] of kinder) c.visible = s;
  const sp = [...spalten].sort((x, y) => x - y);
  return { median: sp[w >> 1], mitte: Math.max(...spalten.slice((w >> 1) - 3, (w >> 1) + 4)), max: sp[w - 1], radOben: oben / h, radAnteil: rad / (w * h), kranz: drin / n, aufrufe: a[0] - b[0], dreiecke: a[1] - b[1], innen: I.dreiecke };
};
// Strasse voraus: ab wie vielen Metern sichtbar (Pixel nicht vom Auto verdeckt, kein Gelände davor), wie weit zusammenhängend
export const STRASSE = async ({ s0 }) => {
  const A = window.__alpineRally, M = await import('./kamera-messung.js'); stelleHin(A, { s0 }); const k = A.kamera; k.updateMatrixWorld();
  const { w, h, bild } = leser(A), mit = bild(); A.autoModell.objekt.visible = false; const ohne = bild(); A.autoModell.objekt.visible = true;
  const S = A.strecke; let zus = 0, erst = null, offen = true, luecke = 0;
  for (let d = 2; d <= 300; d += 2) { const s = s0 + d; if (s > S.laenge - 1) break; const i = Math.round(s), y = S.py[i] + 0.3, p = M.imBild(A, S.px[i], y, S.pz[i]);
    const sicht = p && gleich(mit, ohne, Math.min(h - 1, ((p.y + 1) / 2 * h) | 0) * w + Math.min(w - 1, ((p.x + 1) / 2 * w) | 0)) && M.sichtFrei(A, k.position.x, k.position.y, k.position.z, S.px[i], y, S.pz[i]);
    if (sicht) { if (erst === null) erst = d; luecke = 0; if (offen) zus = d - erst + 2; } else if (erst !== null) { luecke += 2; if (luecke > 6) offen = false; } }
  return { erst, zus };
};
// Kombi-Leinwand im Spiel: Zeiger, Gang, Zahl, Lampe bei gesetzten Werten (Bildschleife läuft, Physik angehalten)
export const KOMBI = async ({ kmh, rpm, gang, strafe, hudAus }) => {
  const A = window.__alpineRally, C = A.cockpitTacho, P = A.physik, warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
  A.kams.setze('cockpit', false); A.hudSchalter.an = !hudAus; P.vx = Math.sin(P.richtung) * kmh / 3.6; P.vz = Math.cos(P.richtung) * kmh / 3.6; P.vVor = kmh / 3.6;
  A.getriebe.drehzahl = rpm; A.getriebe.gang = gang; A.tonEingabe.gas = 1; if (A.getriebe.ladedruck !== undefined) A.getriebe.ladedruck = 0.8; A.wand.strafeRest = strafe ? 1.5 : 0; A.wand.strafeSeit = 0.01;
  await warte(1100); const c = C.leinwand, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, K = A.CONFIG.innenraum.kombi;
  let lampe = 0; const f = A.CONFIG.hud.motorLeuchte.farbeAn, rgb = [1, 3, 5].map((i) => parseInt(f.slice(i, i + 2), 16));
  for (let y = 0; y < 10; y++) for (let x = 0; x < 13; x++) { const i = ((K.lampe[1] + y) * c.width + K.lampe[0] + x) * 4; if (d[i] === rgb[0] && d[i + 1] === rgb[1] && d[i + 2] === rgb[2]) lampe++; }
  let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) % 1000000007;
  const hud = document.getElementById('hud'), hd = hud.getContext('2d').getImageData(200, 90, 120, 90).data; let hp = 0; for (let i = 3; i < hd.length; i += 4) if (hd[i]) hp++;
  A.wand.strafeRest = 0; A.hudSchalter.an = true;
  return { anzeige: { ...C.tachos.anzeige }, gang: A.getriebe.anzeige, lampe, summe: h, hudPixel: hp, sichtbar: A.autoModell.innenraum.gruppe.visible };
};
// Aussenspiegel im Cockpit: hängt das Glas (gemaltes Detail) über Gehäuse und Halterung mit dem übrigen Innenraum zusammen? Nur der
// Innenraum wird gezeichnet (Hintergrund magenta), vom Spiegelglas aus geflutet: erreicht die Flut die Tür und das Armaturenbrett?
export const SPIEGEL = ({ s0 }) => {
  const A = window.__alpineRally, I = A.autoModell.innenraum, o = A.autoModell.objekt, D = A.CONFIG.innenraum.autos[A.autoModell.modell.id]; stelleHin(A, { s0 });
  const { w, h, bild } = leser(A), kinder = [], alle = A.szene.children, bg = A.szene.background; // (M12a.2: die Landschaft wirklich herausnehmen; visible = false reichte nicht, die Prüfung war dadurch blind)
  const haut = A.autoModell.karosse.children.filter((c) => c !== I.gruppe).map((c) => [c, c.visible]); for (const [c] of haut) c.visible = false; const rad = I.lenkrad.visible; I.lenkrad.visible = false;
  const sonst = o.children.filter((c) => c !== A.autoModell.karosse).map((c) => [c, c.visible]); for (const [c] of sonst) c.visible = false;
  A.szene.children = alle.filter((c) => c === o); A.szene.background = new A.THREE.Color(1, 0, 1); const px = bild(); A.szene.background = bg; A.szene.children = alle; I.lenkrad.visible = rad; for (const [c, v] of [...kinder, ...haut, ...sonst]) c.visible = v;
  const leer = (i) => px[i * 4] > 250 && px[i * 4 + 1] < 5 && px[i * 4 + 2] > 250, f = h / 180, M = D.spiegel[0], x0 = Math.round((160 + M.bild[0]) * f), y0 = Math.round(M.bild[1] * f), v = new Uint8Array(w * h), st = [y0 * w + x0]; let n = 0, rechts = 0, unten = h;
  while (st.length) { const i = st.pop(); if (v[i] || leer(i)) continue; v[i] = 1; n++; const x = i % w, y = (i / w) | 0; rechts = Math.max(rechts, x); unten = Math.min(unten, y); if (x > 0) st.push(i - 1); if (x < w - 1) st.push(i + 1); if (y > 0) st.push(i - w); if (y < h - 1) st.push(i + w); }
  const P = new A.THREE.Vector3(-D.bruestung.halbBreite - 0.08, D.spiegel[0].fuss[1] + 0.08, D.spiegel[0].fuss[2] + 0.1); I.gruppe.localToWorld(P).project(A.kamera);
  return { w, h, n, rechts, unten, rechterSpiegel: +(P.x * 160).toFixed(0), glas: [...px.slice((y0 * w + x0) * 4, (y0 * w + x0) * 4 + 3)] };
};
