// Messwerkzeug für M13a.1 (läuft im Browser, gestartet von tools/m13a1-test.mjs; das Spiel lädt diese Datei nicht)
import { hin, zurKrone } from '/tools/m13a-browser.js';

// Der gezeichnete Boden, unabhängig vom Spiel nachgerechnet: alle Dreiecke aus der Szene, die Boden sind (Gelände fein, Bänder der
// Strasse, Piste, Hangband, Schneewall ...), erkannt an der Lage, nicht an einer Markierung. hoehe(x, z) = oberste Fläche, null = keine
function gezeichneterBoden(A) {
  const T = A.THREE, Z = 4, zellen = new Map(), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()]; let n = 0;
  A.szene.updateMatrixWorld(true);
  A.szene.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.geometry.isInstancedBufferGeometry || !m.geometry.attributes.position || /^(schatten|auto|innenraum|baum|wolken|sonne|himmel|staub|nebel|fenster|wasser|kuehe|zuschauer|strassenrand|absperr|startziel|leben|bruecken)/.test(m.name)) return;
    for (let p = m; p; p = p.parent) if (/^(auto|rad)/.test(p.name)) return;
    if (m.material && (m.material.fog === false || m.material.isShaderMaterial)) return;
    const p = m.geometry.attributes.position, idx = m.geometry.index, k = idx ? idx.count : p.count;
    if (m.parent && m.parent.isGroup && m.parent.children.length > 100 && !m.visible && m.parent.children.includes(m) && k / 3 < 3000 && m.geometry.boundingSphere && m.geometry.boundingSphere.radius > 250 && grob(m)) return;
    for (let i = 0; i < k; i += 3) {
      for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(p, idx ? idx.getX(i + j) : i + j).applyMatrix4(m.matrixWorld);
      const [a, b, c] = v, ar = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x); if (Math.abs(ar) < 1e-5) continue;
      const mx = (a.x + b.x + c.x) / 3, mz = (a.z + b.z + c.z) / 3, my = (a.y + b.y + c.y) / 3, gr = Math.max(Math.hypot(a.x - b.x, a.z - b.z), Math.hypot(a.x - c.x, a.z - c.z));
      if (gr > 40 || A.welt.streckeAbstand(mx, mz) > 90) continue;
      const nah = my - A.welt.bodenBei(mx, mz).h, fels = m === A.welt.felswandMesh, eben = Math.abs(ar) / 2 / flaeche(a, b, c);
      if (!fels && !m.userData.boden && (Math.abs(nah) > 1.2 || eben < 0.5)) continue; // (Tafeln, Masten, Dächer sind kein Boden)
      if (m.userData.boden === 2 && (nah > 0.3 || eben < 0.6)) continue;
      const t = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]; n++;
      for (let x = Math.floor(Math.min(a.x, b.x, c.x) / Z); x <= Math.floor(Math.max(a.x, b.x, c.x) / Z); x++) for (let z = Math.floor(Math.min(a.z, b.z, c.z) / Z); z <= Math.floor(Math.max(a.z, b.z, c.z) / Z); z++) { const s = `${x},${z}`; if (!zellen.has(s)) zellen.set(s, []); zellen.get(s).push(t); }
    }
  });
  function flaeche(a, b, c) { const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = c.x - a.x, wy = c.y - a.y, wz = c.z - a.z; return Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2; }
  function grob(m) { return m.geometry.index.count < m.parent.children[0].geometry.index.count / 4; }
  return { dreiecke: n, hoehen(x, z, aus) {
    aus.length = 0; const l = zellen.get(`${Math.floor(x / Z)},${Math.floor(z / Z)}`); if (!l) return aus;
    for (const t of l) { const y = in3(t, x, z); if (y !== null) aus.push(y); }
    return aus;
  } };
}
function in3(t, x, z) {
  const d = (t[5] - t[8]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[2] - t[8]), u = ((t[5] - t[8]) * (x - t[6]) + (t[6] - t[3]) * (z - t[8])) / d, w = ((t[8] - t[2]) * (x - t[6]) + (t[0] - t[6]) * (z - t[8])) / d;
  if (u < -1e-5 || w < -1e-5 || u + w > 1 + 1e-5) return null; return u * t[1] + w * t[4] + (1 - u - w) * t[7];
}
// Abstand Schatten – gezeichneter Boden für alle festen Flecken und den Auto-Schatten. Je Fleck ein Raster von Punkten in der sichtbaren
// Ellipse. ueber = Schatten so hoch über dem Boden; weg = Anteil der Punkte, an denen der oberste Boden keinen Schatten zeigt (im Boden versunken).
export const SCHATTEN = ({ schritt = 25 }) => {
  const A = window.__alpineRally, S = A.schatten, C = A.CONFIG.schatten, B = gezeichneterBoden(A), neu = !!S.vorrat, h = [], y = [];
  const messe = (fl, hoehe) => { // fl: { cx, cz, ux, uz, lang, breit }; hoehe(x, z, u, v, out) = Höhen des Schattens dort
    let max = 0, weg = 0, n = 0, wo = null;
    for (let i = 0; i < 15; i++) for (let j = 0; j < 7; j++) {
      const l = (i + 0.5) / 15 - 0.5, q = (j + 0.5) / 7 - 0.5; if (Math.hypot(l, q) > 0.46) continue;
      const x = fl.cx + fl.ux * l * fl.lang + fl.uz * q * fl.breit, z = fl.cz + fl.uz * l * fl.lang - fl.ux * q * fl.breit;
      B.hoehen(x, z, h); if (!h.length) continue; const oben = Math.max(...h); hoehe(x, z, y); n++;
      let da = false; for (const s of y) { // jede Schattenfläche: Abstand zur nächsten Bodenfläche darunter
        let u = 1e9; for (const b of h) if (b <= s + 0.02) u = Math.min(u, s - b); if (u === 1e9) continue; // (im Boden: nicht zu sehen)
        if (s < oben - 0.02) continue; // (unter der obersten Fläche: verdeckt)
        da = true; if (u > max) { max = u; wo = [Math.round(x), Math.round(z)]; }
      }
      if (!da) weg++;
    }
    return { max, weg: n ? weg / n : 0, wo };
  };
  const out = { fest: [], auto: [], boden: B.dreiecke };
  const ausStuecken = (V, von, bis) => (x, z, aus) => { aus.length = 0; const t = []; for (let i = von; i < bis; i += 3) { for (let k = 0; k < 3; k++) { const e = V.idx[i + k] * 3; t[k * 3] = V.pos[e]; t[k * 3 + 1] = V.pos[e + 1]; t[k * 3 + 2] = V.pos[e + 2]; } if (Math.abs((t[3] - t[0]) * (t[8] - t[2]) - (t[5] - t[2]) * (t[6] - t[0])) < 1e-9) continue; const s = in3(t, x, z); if (s !== null) aus.push(s); } };
  const ausMatrix = (m) => (x, z, aus) => { aus.length = 0; const qx = m[0], qz = m[2], lx = m[8], lz = m[10], d = qx * lz - qz * lx, a = x - m[12], b = z - m[14], q = (a * lz - b * lx) / d, l = (qx * b - qz * a) / d; aus.push(m[13] + q * m[1] + l * m[9]); };
  const ausM = (m) => { const lang = Math.hypot(m[8], m[10]), breit = Math.hypot(m[0], m[2]); return { cx: m[12], cz: m[14], ux: m[8] / lang, uz: m[10] / lang, lang, breit }; };
  // feste Flecken: in 0.13a über den Abschnitt um das Auto einsammeln (die Matrizen liegen nur dort), neu direkt aus dem Speicher
  if (neu) S.flecken.forEach((f, i) => out.fest.push({ s: f.s, ...messe({ cx: f.cx, cz: f.cz, ux: S.richtung[0], uz: S.richtung[1], lang: f.lang, breit: f.breit }, ausStuecken(S.vorrat, S.anfang[i], S.anfang[i + 1])) }));
  else { const da = new Set(); for (let s = 0; s < A.strecke.laenge; s += 6) { const p = A.strecke.punktBei(s); S.aktualisiere(p.x, p.z, 0); const a = S.statisch.instanceMatrix.array; for (let k = 0; k < S.statisch.count; k++) { const m = a.slice(k * 16, k * 16 + 16), key = `${m[12]},${m[14]}`; if (da.has(key)) continue; da.add(key); const f = ausM(m); out.fest.push({ s: A.strecke.abfrage(f.cx, f.cz).s, ...messe(f, ausMatrix(m)) }); } } }
  // Auto: alle "schritt" Meter auf der Mitte, am Rand und schräg auf der Wiese
  for (let s = 10; s < A.strecke.laenge - 10; s += schritt) for (const [lat, dr] of [[0, 0], [4, 0.6], [-4, -0.9], [8, 1.5], [-8, 0]]) {
    const p = A.strecke.punktBei(s), r = Math.atan2(p.tx, p.tz) + dr, x = p.x - p.tz * lat, z = p.z + p.tx * lat; S.aktualisiere(x, z, r, 0);
    if (neu) { const f = S.autoFleck; out.auto.push({ s, lat, ...messe({ cx: f.x, cz: f.z, ux: f.ux, uz: f.uz, lang: f.lang, breit: f.breit }, ausStuecken(S.wagen, 0, S.wagen.indizes)) }); } else { const m = S.auto.matrix.elements; out.auto.push({ s, lat, ...messe(ausM(m), ausMatrix(m)) }); }
  }
  const zahl = (l) => { const g = [...l].sort((a, b) => b.max - a.max); return { n: l.length, max: g[0] ? g[0].max : 0, ueber20: l.filter((x) => x.max > 0.2).length, versunken: l.filter((x) => x.weg > 0.1).length, weg: l.reduce((a, x) => a + x.weg, 0) / l.length, schlimmste: g.slice(0, 4).map((x) => [Math.round(x.s), x.lat ?? '', +x.max.toFixed(2)]), loch: [...l].sort((a, b) => b.weg - a.weg).slice(0, 3).map((x) => [Math.round(x.s), x.lat ?? '', +x.weg.toFixed(2)]) }; };
  return { fest: zahl(out.fest), auto: zahl(out.auto), boden: out.boden, stuecke: neu ? S.vorrat.indizes / 3 : 0, wagenVoll: neu ? S.wagen.voll : 0 };
};

// Wechsel der Fern-Stufen: dieselben Bäume einmal in der einen, einmal in der nächsten Stufe zeichnen, genau im Abstand des Wechsels.
// Verglichen werden Umriss (Fläche, Höhe, Breite in Pixeln) und mittlere Farbe
export const STUFEN = ({ je = 40 }) => {
  const A = window.__alpineRally, B = A.pflanzen.baeume3d, T = A.THREE, K = A.CONFIG.baeume3d, r = A.renderer, gl = r.getContext(), W = r.domElement.width, H = r.domElement.height, px = new Uint8Array(W * H * 4), out = [];
  A.anhalten = true; const sz = new T.Scene(), eltern = B.gruppe.parent, C = new T.PerspectiveCamera(8, W / H, 0.3, 5000); sz.background = new T.Color(1, 0, 1); for (const l of A.szene.children) if (l.isLight) sz.add(l.clone()); sz.add(B.gruppe);
  const alt = B.uniforms.stufen.map((u) => u.value.clone()); for (const u of B.uniforms.stufen) u.value.set(-1, -1, 1e6, 1e6 + 1);
  const bild = (st, i) => { for (const z of B.zuege) z.mesh.visible = false; const z = B.zuege[B.ziel[st * B.formen.length + B.formNr[i]]]; z.puffer.array.set(B.quelle.subarray(i * 8, i * 8 + 8), 0); z.puffer.updateRanges.length = 0; z.puffer.needsUpdate = true; z.mesh.geometry.instanceCount = 1; z.mesh.visible = true;
    r.render(sz, C); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); const o = { n: 0, r: 0, g: 0, b: 0, y: 0, x0: W, x1: 0 }; for (let k = 0; k < px.length; k += 4) if (!(px[k] > 200 && px[k + 1] < 40 && px[k + 2] > 200)) { o.n++; o.r += px[k]; o.g += px[k + 1]; o.b += px[k + 2]; const x = (k / 4) % W; o.y = Math.max(o.y, Math.floor(k / 4 / W)); o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); } return o; };
  for (let st = 0; st < 4; st++) for (let a = 0; a < B.artNamen.length; a++) {
    const wahl = []; for (let i = 0; i < B.artNr.length; i++) if (B.artNr[i] === a && B.quelle[i * 8 + 3] > 4) wahl.push(i); const m = { fl: [], hell: [], farbe: [], hoch: [], breit: [] };
    for (let k = 0; k < je; k++) { const i = wahl[Math.floor(k * wahl.length / je)], q = B.quelle, j = i * 8, w = k * 2.4, d = K.wechsel[st], h = q[j + 3]; C.fov = Math.min(60, h * 1.4 / d * 57.3); C.updateProjectionMatrix(); C.position.set(q[j] + Math.sin(w) * d, q[j + 1] + 3, q[j + 2] + Math.cos(w) * d); C.lookAt(q[j], q[j + 1] + h * 0.5, q[j + 2]); C.updateMatrixWorld(); B.uniforms.kamera.value.copy(C.position);
      const x = bild(st, i), y = bild(st + 1, i); if (!x.n || !y.n) { m.fl.push(9); continue; } const l = (o) => (o.r * 0.3 + o.g * 0.59 + o.b * 0.11) / o.n; m.fl.push(y.n / x.n - 1); m.hell.push(l(y) / l(x) - 1); m.farbe.push(Math.max(Math.abs(x.r / x.n - y.r / y.n), Math.abs(x.g / x.n - y.g / y.n), Math.abs(x.b / x.n - y.b / y.n))); m.hoch.push((y.y - x.y) / H); m.breit.push((y.x1 - y.x0 + 1) / (x.x1 - x.x0 + 1) - 1); }
    const mi = (l) => l.reduce((p, q) => p + q, 0) / l.length, sp = (l) => Math.max(...l.map(Math.abs)); out.push({ st, art: B.artNamen[a], flaeche: mi(m.fl), flaecheMax: sp(m.fl), hell: mi(m.hell), hellMax: sp(m.hell), farbe: mi(m.farbe), hoehe: mi(m.hoch), breite: mi(m.breit) });
  }
  eltern.add(B.gruppe); B.uniforms.stufen.forEach((u, k) => u.value.copy(alt[k])); B.neu(); return out;
};
// Kamera in Kronen: Testfahrer fährt die ganze Etappe; Bäume, an deren Krone die Kamera näher als 0.6 m ist, einzeln zeichnen und Pixel zählen.
// Dazu 90 gestellte Lagen mitten in Kronen (müssen unsichtbar sein) und dieselben aus 9 m Abstand (müssen sichtbar sein)
export const KRONEN = async ({ modus, stil = 'mittel' }) => {
  const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, B = A.pflanzen.baeume3d, K = A.CONFIG.baeume3d, C = A.kamera, q = B.quelle; A.anhalten = true;
  A.einstellungen.kamera = modus; A.start({ countdown: false }); A.anhalten = true;
  const krone = (i) => K.arten[B.artNamen[B.artNr[i]]].krone, zellen = new Map(), treffer = []; let n = 0, bilder = 0, naechste = 1e9;
  for (let i = 0; i < B.artNr.length; i++) { const k = `${Math.floor(q[i * 8] / 16)},${Math.floor(q[i * 8 + 2] / 16)}`; if (!zellen.has(k)) zellen.set(k, []); zellen.get(k).push(i); }
  const schritt = () => {
    if (!n) { A.kams.setze(modus, false); A.kameraSofort(); }
    if (++n % 4) return; A.autoZeichnen(4 * A.SCHRITT, 0); A.kameraFuehren(4 * A.SCHRITT); bilder++; const p = C.position, zx = Math.floor(p.x / 16), zz = Math.floor(p.z / 16);
    for (let x = zx - 1; x <= zx + 1; x++) for (let z = zz - 1; z <= zz + 1; z++) for (const i of zellen.get(`${x},${z}`) || []) { const d = zurKrone(p, q, i * 8, krone(i)) - B.uniforms.krone.value[B.artNr[i]].z * q[i * 8 + 4]; naechste = Math.min(naechste, d); if (d < K.kameraFrei[0]) treffer.push({ i, pos: p.clone(), q: C.quaternion.clone(), fov: C.fov }); }
  };
  const alt = A.physikSchritt; A.physikSchritt = (dt, e, nf) => { alt(dt, e, nf); schritt(); }; try { f.fahreEtappe(A, stil); } finally { A.physikSchritt = alt; }
  const T = A.THREE, echte = treffer.length, wahl = B.artNamen.flatMap((_, a) => { const l = []; for (let i = 0; i < B.artNr.length; i++) if (B.artNr[i] === a && q[i * 8 + 3] > 3) l.push(i); return Array.from({ length: 30 }, (_, k) => l[Math.floor(k * l.length / 30)]); });
  for (const i of wahl) treffer.push({ i, pos: new T.Vector3(q[i * 8] + 0.3, q[i * 8 + 1] + q[i * 8 + 3] * 0.5, q[i * 8 + 2] + 0.2), q: C.quaternion.clone(), fov: C.fov });
  for (const i of wahl) treffer.push({ i, gegen: true, pos: new T.Vector3(q[i * 8], q[i * 8 + 1] + q[i * 8 + 3] * 0.5, q[i * 8 + 2] + 9 + q[i * 8 + 4] / 2), q: new T.Quaternion(), fov: 62 });
  const r = A.renderer, W = r.domElement.width, H = r.domElement.height, gl = r.getContext(), px = new Uint8Array(W * H * 4), sz = new T.Scene(); sz.background = new T.Color(0); sz.add(new T.AmbientLight(0xffffff, 3)); sz.fog = A.szene.fog;
  let sichtbar = 0, geprueft = 0, gegen = 0; const eltern = B.gruppe.parent; sz.add(B.gruppe);
  for (let k = 0; k < treffer.length; k += k >= echte ? 1 : Math.max(1, Math.floor(echte / 150))) {
    const t = treffer[k], z = B.zuege[B.ziel[B.formNr[t.i]]]; C.position.copy(t.pos); C.quaternion.copy(t.q); C.fov = t.fov; C.updateProjectionMatrix(); C.updateMatrixWorld(); B.uniforms.kamera.value.copy(t.pos);
    for (const m of B.zuege) m.mesh.visible = false; z.puffer.array.set(q.subarray(t.i * 8, t.i * 8 + 8), 0); z.puffer.updateRanges.length = 0; z.puffer.needsUpdate = true; z.mesh.geometry.instanceCount = 1; z.mesh.visible = true;
    r.render(sz, C); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let m = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 0) m++;
    if (t.gegen) { if (m > 100) gegen++; continue; } geprueft++; if (m) sichtbar++;
  }
  eltern.add(B.gruppe);
  // Ragt ein Würfel weiter hinaus als der Umriss, mit dem der Shader rechnet? (Meter, grösster Wert)
  let ragt = 0; const KL = K.groessen; B.formen.forEach(({ art, F }, nr) => { const kr = K.arten[B.artNamen[art]].krone, e = KL[Math.floor(nr / (B.formen.length / KL.length))] / F.ny; for (let y = 0; y < F.ny; y++) for (let z = 0; z < F.n; z++) for (let x = 0; x < F.n; x++) { const c = F.hol(x, y, z); if (!c || y / F.ny < kr[0]) continue; const rk = 0.56 * F.B * Math.pow(1 - Math.min(1, ((y + 0.5) / F.ny - kr[0]) / (1 - kr[0])) * 0.95, kr[1]) + B.uniforms.krone.value[art].z * F.B; ragt = Math.max(ragt, (Math.hypot(x + 0.5 - F.mitte, z + 0.5 - F.mitte) - rk) * e); } });
  return { bilder, inKrone: echte, geprueft, sichtbar, gegen: gegen === wahl.length, naechste, ragt, modus: A.kams.modus };
};
// Grafikspeicher der Bäume (kB): Puffer, Ecken, Texturen. alt = Aufbau von 0.13a
export const SPEICHER = () => {
  const A = window.__alpineRally, B = A.pflanzen.baeume3d, m = B.zuege || B.arten.flatMap((a) => a.meshes), tex = new Set(); let b = 0;
  for (const z of m) { const g = z.mesh.geometry; b += z.puffer.array.byteLength + g.index.array.byteLength + g.attributes.position.array.byteLength; if (g.attributes.color) b += g.attributes.color.array.byteLength; if (z.textur) tex.add(z.textur); }
  for (const t of tex) b += t.image.data.byteLength; const S = A.schatten; return { baeume: Math.round(b / 1000), schatten: Math.round((S.vorrat ? S.vorrat.pos.byteLength + S.vorrat.uv.byteLength + S.vorrat.idx.byteLength : 60 * 64) / 1000), bauMs: B.info.bauMs };
};
// Bildzeit (ms) an festen Stellen; vorher so oft neu gewählt, bis sich die Fern-Grenzen eingependelt haben (wie beim Fahren)
export const BILDZEIT = ({ stellen, bloecke = 2 }) => {
  const A = window.__alpineRally, gl = A.renderer.getContext(), p = new Uint8Array(4), B = A.pflanzen.baeume3d; A.anhalten = true;
  return stellen.map(([s, k]) => {
    hin(A, s, k); for (let i = 0; i < 30 && B; i++) { B.neu(); B.aktualisiere(A.kamera); }
    const bild = () => { if (B) { B.neu(); B.aktualisiere(A.kamera); } A.renderer.render(A.szene, A.kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); };
    bild(); const t = performance.now(); for (let i = 0; i < bloecke; i++) bild(); return (performance.now() - t) / bloecke;
  });
};
export { hin };
