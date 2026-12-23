// Messwerkzeug für M13a (läuft im Browser, gestartet von tools/m13a-test.mjs; das Spiel lädt diese Datei nicht)
export const hin = (A, s, modus = 'heck', dreh = 0) => {
  if (A.ablauf.zustand !== 'rennen') A.start({ countdown: false });
  A.kams.setze(modus, false); A.setzeAuf(s); A.physik.richtung += dreh; A.kameraSofort(); A.autoZeichnen(1 / 60, 0); A.kameraFuehren(1 / 60); A.kamera.updateMatrixWorld();
  if (A.welt.himmel) A.welt.himmel.position.copy(A.kamera.position);
  A.welt.aktualisiere(A.kamera.position);
};
// Abstand der Kamera zur Krone eines Baums, gleiche Rechnung wie im Shader (js/baeume3d.js)
export const zurKrone = (p, q, j, krone) => {
  const h = q[j + 3], b = q[j + 4], y = p.y - q[j + 1], weit = Math.hypot(p.x - q[j], p.z - q[j + 2]);
  const hk = Math.min(1, Math.max(0, (y / h - krone[0]) / (1 - krone[0]))), rk = 0.56 * b * Math.pow(1 - hk * 0.95, krone[1]);
  const ueber = Math.max(0, y - h) + Math.max(0, krone[0] * h * 0.8 - y);
  return Math.hypot(Math.max(0, weit - rk), ueber) - (ueber <= 0 ? Math.max(0, rk - weit) : 0);
};
// Dreiecke und Zeichenaufrufe der Bäume alle "schritt" Meter, vier Kameras
export const DREIECKE = ({ schritt = 20, kameras = ['heck', 'vogel', 'haube', 'cockpit'] }) => {
  const A = window.__alpineRally, B = A.pflanzen.baeume3d, out = {};
  for (const k of kameras) {
    let max = 0, bei = 0, summe = 0, n = 0, aufrufe = 0;
    for (let s = 30; s < A.strecke.laenge - 40; s += schritt) { hin(A, s, k); for (let i = 0; i < 25; i++) { B.neu(); B.aktualisiere(A.kamera); } summe += B.info.dreiecke; n++; aufrufe = Math.max(aufrufe, B.info.aufrufe); if (B.info.dreiecke > max) { max = B.info.dreiecke; bei = s; } }
    out[k] = { max, bei, mittel: Math.round(summe / n), aufrufe };
  }
  return { ...out, ueberlauf: B.info.ueberlauf };
};
// Bildzeit (ms je Bild) an festen Stellen; runden mal bloecke Bilder
export const BILDZEIT = ({ stellen, bloecke = 3 }) => {
  const A = window.__alpineRally, gl = A.renderer.getContext(), p = new Uint8Array(4), B = A.pflanzen.baeume3d; A.anhalten = true;
  return stellen.map(([s, k]) => {
    hin(A, s, k);
    const bild = () => { if (B) { B.neu && B.neu(); B.aktualisiere(A.kamera); } A.renderer.render(A.szene, A.kamera); };
    bild(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
    const t = performance.now(); for (let i = 0; i < bloecke; i++) { bild(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); }
    return (performance.now() - t) / bloecke;
  });
};
// Kamera in Kronen: Testfahrer fährt die ganze Etappe; die nächsten Bäume (Abstand < 0.6 m zur Krone) allein zeichnen und Bildpunkte zählen
export const KRONEN = async ({ modus, stil = 'mittel' }) => {
  const f = await import('/tools/testfahrer-browser.js'), A = window.__alpineRally, B = A.pflanzen.baeume3d, K = A.CONFIG.baeume3d, C = A.kamera; A.anhalten = true;
  A.einstellungen.kamera = modus; A.start({ countdown: false }); A.anhalten = true;
  let n = 0, bilder = 0, naechste = 1e9; const treffer = [], zellen = new Map();
  for (const a of B.arten) for (let i = 0; i < a.N; i++) { const k = `${Math.floor(a.quelle[i * 8] / 16)},${Math.floor(a.quelle[i * 8 + 2] / 16)}`; if (!zellen.has(k)) zellen.set(k, []); zellen.get(k).push([a, i]); }
  const schritt = () => {
    if (!n) { A.kams.setze(modus, false); A.kameraSofort(); }
    if (++n % 4) return; A.autoZeichnen(4 * A.SCHRITT, 0); A.kameraFuehren(4 * A.SCHRITT); bilder++;
    const p = C.position, zx = Math.floor(p.x / 16), zz = Math.floor(p.z / 16);
    for (let x = zx - 1; x <= zx + 1; x++) for (let z = zz - 1; z <= zz + 1; z++) for (const [a, i] of zellen.get(`${x},${z}`) || []) {
      const d = zurKrone(p, a.quelle, i * 8, K.arten[a.name].krone); naechste = Math.min(naechste, d);
      if (d < K.kameraFrei[0]) treffer.push({ a, i, d, pos: p.clone(), q: C.quaternion.clone(), fov: C.fov });
    }
  };
  const alt = A.physikSchritt; A.physikSchritt = (dt, e, nf) => { alt(dt, e, nf); schritt(); };
  let zeit = null; try { zeit = f.fahreEtappe(A, stil); } finally { A.physikSchritt = alt; }
  // dazu von Hand: Kamera mitten in 60 Kronen neben der Strecke (dort muss das Auflösen greifen)
  const echte = treffer.length, B0 = B.arten.flatMap((a) => Array.from({ length: Math.min(a.N, 30) }, (_, k) => [a, Math.floor(k * a.N / Math.min(a.N, 30))]));
  for (const [a, i] of B0) { const q = a.quelle, j = i * 8; treffer.push({ a, i, pos: C.position.clone().set(q[j] + 0.3, q[j + 1] + q[j + 3] * 0.5, q[j + 2] + 0.2), q: C.quaternion.clone(), fov: C.fov }); }
  // die Treffer einzeln zeichnen (nur dieser Baum, schwarzer Grund)
  const T = A.THREE, r = A.renderer, W = r.domElement.width, H = r.domElement.height, gl = r.getContext(), px = new Uint8Array(W * H * 4), sz = new T.Scene(); sz.background = new T.Color(0); sz.add(new T.AmbientLight(0xffffff, 3)); sz.fog = A.szene.fog;
  // Gegenprobe: dieselben Bäume aus 9 m Abstand müssen zu sehen sein
  const nurProbe = treffer.length; for (const [a, i] of B0) { const q = a.quelle, j = i * 8, pos = new T.Vector3(q[j], q[j + 1] + q[j + 3] * 0.5, q[j + 2] + 9 + q[j + 4] / 2); treffer.push({ a, i, pos, q: new T.Quaternion(), fov: 62, gegen: true }); }
  let sichtbar = 0, geprueft = 0, gegen = 0; const eltern = B.gruppe.parent; sz.add(B.gruppe);
  for (let k = 0; k < treffer.length; k += k >= echte ? 1 : Math.max(1, Math.floor(echte / 150))) {
    const t = treffer[k]; C.position.copy(t.pos); C.quaternion.copy(t.q); C.fov = t.fov; C.updateProjectionMatrix(); C.updateMatrixWorld(); B.uniforms.kamera.value.copy(t.pos);
    for (const a of B.arten) for (const m of a.meshes) m.mesh.visible = false;
    const m = t.a.meshes[0]; m.puffer.array.set(t.a.quelle.subarray(t.i * 8, t.i * 8 + 8), 0); m.puffer.updateRange.offset = 0; m.puffer.updateRange.count = 8; m.puffer.needsUpdate = true; m.mesh.geometry.instanceCount = 1; m.mesh.visible = true;
    r.render(sz, C); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let z = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 0) z++;
    if (t.gegen) { if (z > 100) gegen++; continue; }
    geprueft++; if (z) sichtbar++;
  }
  eltern.add(B.gruppe);
  return { bilder, inKrone: echte, geprueft, modus: A.kams.modus, gegen: gegen === treffer.length - nurProbe, sichtbar, naechste, arten: B.arten.length };
};

// Nebel vor Strasse, Schildern und Hindernissen? Bild mit und ohne Nebelbänke vergleichen, dazu ein Tiefenbild (ohne Bäume = strenger)
export const NEBELSICHT = async ({ modus, schritt = 24, bis = 300 }) => {
  const A = window.__alpineRally, T = A.THREE, r = A.renderer, C = A.kamera, S = A.strecke, N = A.nebelbaenke, gl = r.getContext(), W = r.domElement.width, H = r.domElement.height;
  const ohne = new Uint8Array(W * H * 4), mit = new Uint8Array(W * H * 4), tief = new Uint8Array(W * H * 4), ziel = new T.WebGLRenderTarget(W, H), dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), v = new T.Vector3(), q = {};
  const fest = []; for (const h of A.strassenrand.hindernisse) { S.abfrage(h.x, h.z, q); if (q.abstand < 11) fest.push({ x: h.x, z: h.z, s: q.s }); }
  // Liegt wirklich Nebel zwischen Kamera und Punkt (nicht nur dahinter, z. B. durch die Löcher eines Netzes)?
  const strahl = new T.Raycaster(), ri = new T.Vector3(), davor = (x, y, z) => {
    ri.set(x, y, z).sub(C.position); const weit = ri.length(); strahl.set(C.position, ri.normalize()); strahl.far = weit - 0.5; strahl.near = 0;
    const st = N.mesh.geometry.attributes.aStaerke; return strahl.intersectObject(N.mesh, false).some((h) => Math.max(st.getX(h.face.a), st.getX(h.face.b), st.getX(h.face.c)) > 0.05);
  };
  const out = { bilder: 0, punkte: 0, verdeckt: 0, nebel: 0, wo: [] }, B = A.pflanzen.baeume3d;
  const lies = (z, p) => { r.setRenderTarget(z); r.render(A.szene, C); if (z) r.readRenderTargetPixels(z, 0, 0, W, H, p); else gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); r.setRenderTarget(null); };
  for (let s = 30; s < S.laenge - 60; s += schritt) {
    hin(A, s, modus); A.strassenrand.aktualisiere(C.position); B.neu(); B.aktualisiere(C); N.aktualisiere(0, s);
    const an = A.autoModell.objekt.visible; A.autoModell.objekt.visible = false;
    N.mesh.visible = false; lies(null, ohne); N.mesh.visible = true; lies(null, mit); N.mesh.visible = false;
    B.gruppe.visible = false; A.welt.himmel.visible = false; const bg = A.szene.background; A.szene.background = null; A.szene.overrideMaterial = dm; r.setClearColor(0xffffff, 1); lies(ziel, tief); A.szene.overrideMaterial = null; A.szene.background = bg; B.gruppe.visible = true; A.welt.himmel.visible = true; N.mesh.visible = true; A.autoModell.objekt.visible = an;
    out.bilder++; const anders = (i) => Math.max(Math.abs(ohne[i] - mit[i]), Math.abs(ohne[i + 1] - mit[i + 1]), Math.abs(ohne[i + 2] - mit[i + 2])) > 5;
    for (let i = 0; i < ohne.length; i += 4) if (anders(i)) out.nebel++;
    const punkt = (x, y, z, was, sp) => {
      v.set(x, y, z).project(C); if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 0.99 || Math.abs(v.y) > 0.99) return;
      const px = Math.floor((v.x + 1) / 2 * W), py = Math.floor((v.y + 1) / 2 * H), i = (py * W + px) * 4;
      const d = tief[i + 3] / 256 + tief[i + 2] / 65536 + tief[i + 1] / 16777216, lin = (e) => { const nn = C.near, f = C.far; return nn * f / (f - e * (f - nn)); };
      const weit = lin((v.z + 1) / 2), da = lin(d); if (da < weit - Math.max(0.35, weit * 0.012) || da > weit + Math.max(1.5, weit * 0.04)) return; // (das Bild zeigt hier wirklich diesen Punkt) // (etwas steht davor)
      out.punkte++; if (anders(i) && davor(x, y, z)) { out.verdeckt++; if (out.wo.length < 20) out.wo.push(`${s} m → ${was} bei ${Math.round(sp)} m [${px},${H - py}]`); }
    };
    for (let d = 12; d <= bis; d += 6) { const sp = Math.min(S.laenge - 2, s + d), p = S.punktBei(sp); for (const l of [-4.5, 0, 4.5]) punkt(p.x - p.tz * l, p.h + 0.05, p.z + p.tx * l, 'Strasse', sp); }
    for (const f of fest) if (f.s > s + 8 && f.s < s + bis) { const y = A.welt.bodenBei(f.x, f.z).h; punkt(f.x, y + 0.9, f.z, 'Rand', f.s); }
  }
  return out;
};
// Sonne: alle "schritt" Meter ein Bild mit und ohne Sonne; Anteil der Bilder, in denen die Scheibe zu sehen ist, und wie oft geradeaus.
// Dazu Fenster: leuchtende Scheiben-Pixel an den Häusern (Bild mit und ohne Fensterlicht)
export const SONNE = ({ schritt = 30, modus = 'heck' }) => {
  const A = window.__alpineRally, r = A.renderer, C = A.kamera, S = A.strecke, gl = r.getContext(), W = r.domElement.width, H = r.domElement.height, a = new Uint8Array(W * H * 4), b = new Uint8Array(W * H * 4), v = new A.THREE.Vector3(), B = A.pflanzen.baeume3d;
  const l = A.tageszeit.satz.licht.sonneRichtung, lies = (p) => { r.render(A.szene, C); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); }; let n = 0, da = 0, gerade = 0, folge = 0, laengste = 0, stellen = 0, vorher = false, fenster = 0;
  A.himmel.wolken.visible = false; A.himmel.sonne.material.uniforms.uStaerke.value = 0; // nur die Scheibe
  for (let s = 40; s < S.laenge - 60; s += schritt) {
    hin(A, s, modus); B.neu(); B.aktualisiere(C); A.leben.aktualisiere(0, C.position); A.startZiel.aktualisiere(0, C.position);
    A.himmel.sonne.visible = true; lies(a); A.himmel.sonne.visible = false; lies(b); let z = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) z++;
    const an = z >= 8; n++; if (an) { da++; folge++; if (!vorher) stellen++; laengste = Math.max(laengste, folge * schritt); v.set(l[0], l[1], l[2]).multiplyScalar(1000).add(C.position).project(C); if (Math.abs(v.x) < 0.25) gerade++; } else folge = 0; vorher = an;
    A.himmel.sonne.visible = true;
    if (A.fenster.an) { lies(a); A.fenster.setze('aus'); lies(b); A.fenster.setze('abend'); for (let i = 0; i < a.length; i += 4) if (a[i] > b[i] + 40) { fenster++; } }
  }
  return { n, da, gerade, laengste, stellen, fenster };
};
