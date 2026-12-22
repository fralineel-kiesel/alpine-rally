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
