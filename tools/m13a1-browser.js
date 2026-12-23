// Messwerkzeug für M13a.1 (läuft im Browser, gestartet von tools/m13a1-test.mjs; das Spiel lädt diese Datei nicht)
import { hin } from '/tools/m13a-browser.js';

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
export { hin };
