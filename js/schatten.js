// Kunst-Schatten (M10b.2): Die Engine rechnet keine echten Schatten, darum liegen flache Schatten-Flecken auf dem Boden.
// Nur auf Strecken mit dem Feld "schatten" (Streckendatei; seit M10d auch die Alpen, kurze Mittagsschatten). Pixel-Look: drei Dunkelstufen
// mit Raster-Kanten statt weicher Verläufe, Farbe = kühle Abdunklung des Untergrunds (CONFIG.schatten.farbe, multipliziert,
// nie schwarz übermalt), knapp über dem Boden.
//  - M13a.1: Jeder Fleck ist aus den gezeichneten Boden-Dreiecken ausgeschnitten (js/bodennetz.js): Er folgt jeder Kuppe,
//    Böschung und Strassenkante und kann nicht schweben (vorher: ein starres Viereck, am Hang bis über 1 m in der Luft).
//  - Auto: ein Fleck unter dem Auto, in Sonnenrichtung verlängert, dreht mit dem Auto. Er liegt immer auf dem BODEN
//    unter dem Auto (nicht auf der Autohöhe): fliegt das Auto (M10c), bleibt er am Boden.
//  - Bäume, Häuser, Rentiere, Zuschauer: je ein Rechteck vom Fuss weg in Sonnenrichtung (Länge = Höhe mal laenge).
//    Nur nahe der Strecke, nur die nächsten (Obergrenze CONFIG.schatten.max) im Abschnitt vor dem Auto; über Wasser
//    keine Schatten. Alle Flecken liegen fertig im Speicher, gezeichnet wird nur der Abschnitt: ein Zeichenaufruf.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { leinwand, setze, zuTextur, hexZuRgb } from './pixel.js';
import { imWasser } from './wasser.js';
import { baueBodennetz } from './bodennetz.js';

// Fleck-Textur: Ellipse in drei Stufen (innen dunkel), die Ränder der Stufen gerastert (4x4-Bayer)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Farbe = wie viel jeder Farbkanal abgedunkelt wird (Abdunklung mal Stufe), Mischung: Untergrund mal (1 - Farbe) –
// so wird jeder Untergrund dunkler und kühler (blau bleibt mehr), nie heller und nie schwarz übermalt
function fleckTextur(dunkel, farbe) {
  const C = CONFIG.schatten, n = 32, l = leinwand(n, n), f = hexZuRgb(farbe || C.farbe); // M11a: Farbe je Strecke (Gletscher bläulich), M13a: je Tageszeit
  const ab = f.map((k) => 1 - k / 255); // je Kanal: so viel geht weg (Farbe dunkelblau = Rot/Grün mehr als Blau)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x + 0.5) / n * 2 - 1, dy = (y + 0.5) / n * 2 - 1, r = Math.sqrt(dx * dx + dy * dy);
    const b = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 * 0.16; // Raster: Grenzen um bis 0.16 verschoben
    const stufe = r + b < 0.6 ? 0 : r + b < 0.85 ? 1 : r + b < 1.06 ? 2 : 3;
    const st = stufe < 3 ? C.stufen[stufe] * dunkel : 0;
    // (das Bild wird beim Ausgeben in sRGB umgerechnet: Wert so wählen, dass danach genau k * st abgedunkelt wird)
    setze(l, x, y, ab.map((k) => Math.round(sRGBzuLinear(k * st) * 255)), stufe < 3 ? 255 : 0); // aussen: weggelassen (alphaTest)
  }
  const t = zuTextur(l, { mipmaps: false });
  t.colorSpace = THREE.NoColorSpace; // Werte direkt (keine Farbumrechnung)
  return t;
}

const sRGBzuLinear = (t) => (t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4);

// Wachsender Speicher für Schatten-Stücke (Ecken und Dreiecke hintereinander)
function vorrat(ecken, indizes, waechst) {
  const V = {
    pos: new Float32Array(ecken * 3), uv: new Float32Array(ecken * 2), idx: new Uint32Array(indizes), ecken: 0, indizes: 0, voll: 0,
    platz(e, i) { // Platz für so viele weitere Ecken und Indizes? (fester Vorrat: false, das Stück fällt weg)
      if ((V.ecken + e) * 3 <= V.pos.length && V.indizes + i <= V.idx.length) return true;
      if (!waechst) { V.voll++; return false; }
      const mehr = (alt, n) => { const neu = new alt.constructor(n); neu.set(alt); return neu; }, ne = Math.ceil(V.pos.length / 3 * 1.35) + e, ni = Math.ceil(V.idx.length * 1.35) + i;
      V.pos = mehr(V.pos, ne * 3); V.uv = mehr(V.uv, ne * 2); V.idx = mehr(V.idx, ni);
      return V.platz(e, i);
    },
  };
  return V;
}
function geometrie(V, art) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(V.pos, 3).setUsage(art));
  g.setAttribute('uv', new THREE.BufferAttribute(V.uv, 2).setUsage(art));
  g.setIndex(new THREE.BufferAttribute(V.idx, 1).setUsage(art));
  g.setDrawRange(0, 0);
  return g;
}

// quellen: Liste { x, z, h (Objekthöhe), b (Breite des Flecks) }. Ergebnis: { an, setzeAn, bodenFertig, aktualisiere, statisch, auto }
export function baueSchatten(szene, strecke, welt, quellen, daten) {
  const aus = { an: false, aktiv: false, anzahl: 0, gezeigt: 0, setzeAn() {}, setzeDaten() {}, bodenFertig() {}, aktualisiere() {}, statisch: null, auto: null };
  if (!daten) return aus;
  const C = CONFIG.schatten;
  let dx = 0, dz = 0, L = 1, autoLang = 1; // Weltrichtung (x Osten, z Süden), Länge je Meter Höhe
  const st = C.stufen, texturen = new Map(); // (M13a: je Tageszeit drei Texturen, einmal gemalt)
  const texturFuer = (d, k) => { const s = `${d.dunkelheit}|${d.farbe || ''}|${k}`; if (!texturen.has(s)) texturen.set(s, fleckTextur(k ? d.dunkelheit * st[k] / st[0] : d.dunkelheit, d.farbe)); return texturen.get(s); };
  const mat = new THREE.MeshBasicMaterial({
    map: texturFuer(daten, 0), transparent: true, depthWrite: false, fog: false, alphaTest: 0.5,
    // Schatten addieren sich nicht: jedes Pixel wird höchstens einmal abgedunkelt (Stencil: der erste Fleck merkt sich
    // das Pixel, weitere Flecken dort fallen weg; der Stencil wird jedes Bild gelöscht)
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // (Alpha des Bildes bleibt: sonst wird es dort durchsichtig = schwarz)
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, // (wie der Asphalt, der selbst etwas nach vorn gerückt ist)
  });
  // --- feste Schatten: nahe der Strecke, nach Streckenmeter sortiert, alle Stücke hintereinander in einem Speicher ---
  let netz = null; // Bodennetz (erst wenn die ganze Welt steht)
  const q = {}, fest = vorrat(16384, 49152, true);
  let N = 0, sListe = null, ab0 = null, flecken = []; // ab0[i] = erstes Dreieck (Index) von Fleck i
  function rechne() {
    const w = ((daten.sonne + 180) % 360) * Math.PI / 180; // Schatten fällt von der Sonne weg (Himmelsrichtung, 0 = Nord)
    dx = Math.sin(w); dz = -Math.cos(w); L = daten.laenge; autoLang = daten.auto ?? L;
    const liste = [], maxLaenge = daten.maxLaenge ?? C.maxLaenge;
    for (const o of quellen) {
      strecke.abfrage(o.x, o.z, q);
      if (q.abstand > C.nahStrecke || !(o.h > 0.2)) continue;
      const lang = Math.min(o.h * L, maxLaenge), cx = o.x + dx * lang * 0.5, cz = o.z + dz * lang * 0.5;
      if (welt.wasser && welt.wasser.an && imWasser(welt.wasser, cx, cz, 0)) continue; // über Wasser keine Schatten
      liste.push({ s: q.s, cx, cz, lang: lang + o.b * 0.6, breit: o.b, bis: o.h, o });
    }
    liste.sort((a, b) => a.s - b.s);
    N = liste.length; sListe = Float32Array.from(liste, (f) => f.s); ab0 = new Uint32Array(N + 1); flecken = liste;
    fest.ecken = fest.indizes = 0;
    if (netz) liste.forEach((f, i) => { // (viel höher als das Ding selbst kann sein Schatten an einer Wand nicht hinauf)
      netz.schneide(f.cx, f.cz, dx, dz, f.lang, f.breit, C.heben, fest, welt.bodenBei(f.o.x, f.o.z).h + f.bis + 2); ab0[i + 1] = fest.indizes;
    });
  }
  rechne();
  const leer = new THREE.BufferGeometry(), statisch = new THREE.Mesh(leer, mat);
  statisch.name = 'schatten';
  statisch.frustumCulled = false;
  statisch.matrixAutoUpdate = false;
  szene.add(statisch);
  function hochladen() { // Stücke zur Grafikkarte (einmal je Tageszeit)
    const g = statisch.geometry;
    if (g === leer || g.attributes.position.array !== fest.pos) {
      if (g !== leer) g.dispose();
      statisch.geometry = geometrie(fest, THREE.StaticDrawUsage);
    } else { g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.index.needsUpdate = true; }
  }
  // --- Auto: ein Fleck, jedes Bild neu auf den Boden gelegt (fester Speicher, kein Garbage) ---
  const wagen = vorrat(C.autoEcken, C.autoEcken * 3, false), autoGeo = geometrie(wagen, THREE.DynamicDrawUsage);
  const autoMesh = new THREE.Mesh(autoGeo, mat);
  // M10c: in der Luft (Sprung) ein bzw. zwei Dunkelstufen heller (eigene Materialien, einmal beim Bau)
  const hell = [mat, mat.clone(), mat.clone()];
  hell[1].map = texturFuer(daten, 1); hell[2].map = texturFuer(daten, 2);
  for (const m of hell) m.userData.eigen = true; // (js/tageszeit.js färbt Schatten nicht um)
  autoMesh.name = 'schatten-auto';
  autoMesh.matrixAutoUpdate = false;
  autoMesh.frustumCulled = false;
  szene.add(autoMesh);
  const qa = { s: -1e9 };
  let ab = -1;
  // Feste Flecken im Abschnitt um das Auto (Streckenmeter qa.s) zum Zeichnen auswählen
  function abschnitt() {
    const s0 = qa.s - C.hinter;
    let lo = 0, hi = N;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sListe[m] < s0) lo = m + 1; else hi = m; }
    if (lo === ab) return;
    ab = lo;
    const sBis = qa.s + C.vor;
    let n = lo;
    while (n < N && n - lo < C.max && sListe[n] <= sBis) n++;
    statisch.geometry.setDrawRange(ab0[lo], ab0[n] - ab0[lo]); S.gezeigt = n - lo;
  }
  const S = {
    an: true, aktiv: true, anzahl: N, gezeigt: 0, statisch, auto: autoMesh, richtung: [dx, dz], material: mat,
    autoFleck: { x: 0, z: 0, ux: 0, uz: 1, lang: 0, breit: 0 }, // (Tests) Rechteck des Auto-Schattens
    get flecken() { return flecken; }, get vorrat() { return fest; }, get anfang() { return ab0; }, wagen, // (Tests)
    // M13a.1: einmal, wenn alles steht, was Boden ist (Strasse, Piste, Hangband, Schneewall): Flecken zuschneiden
    bodenFertig() { netz = baueBodennetz(szene, welt); rechne(); hochladen(); ab = -1; S.netz = netz; },
    // M13a: Schatten einer anderen Tageszeit (Richtung, Länge, Dunkelheit, Farbe): alle Flecken neu gerechnet
    setzeDaten(neu) {
      const gleich = neu.sonne === daten.sonne && neu.laenge === daten.laenge && neu.maxLaenge === daten.maxLaenge && neu.auto === daten.auto;
      daten = neu;
      if (!gleich) { rechne(); if (netz) { hochladen(); ab = -1; abschnitt(); } } // (gleich wieder richtig, auch vor dem nächsten Bild)
      S.anzahl = N; S.richtung[0] = dx; S.richtung[1] = dz;
      hell.forEach((m, k) => { m.map = texturFuer(daten, k); });
    },
    setzeAn(an) { S.aktiv = !!an; statisch.visible = S.aktiv; autoMesh.visible = S.aktiv; },
    // jedes Bild: Auto (x, z, Blickrichtung) – Schatten des Autos und die festen Flecken im Abschnitt um das Auto.
    // M10c: hoehe = Flughöhe über dem Boden (Sprung): Fleck bleibt am Boden, wird heller und kleiner
    stufe: 0,
    aktualisiere(x, z, richtung, hoehe = 0) {
      if (!S.aktiv || !netz) return;
      // feste Flecken: Abschnitt [s - hinter, s + vor], höchstens C.max (nur neu wählen, wenn sich der Anfang ändert)
      strecke.abfrage(x, z, qa);
      abschnitt();
      // Auto: Rechteck des Autos, in Sonnenrichtung um Höhe x laenge verlängert, auf dem Boden unter dem Auto
      const A = C.auto, fx = Math.sin(richtung), fz = Math.cos(richtung), sx = fz, sz = -fx;
      const wurf = A.hoehe * autoLang, df = dx * fx + dz * fz, ds = dx * sx + dz * sz;
      let lang = A.laenge + Math.abs(df) * wurf, breit = A.breite + Math.abs(ds) * wurf;
      const SP = CONFIG.sprung.schatten, stufe = hoehe >= SP.stufe2 ? 2 : hoehe >= SP.stufe1 ? 1 : 0;
      if (stufe !== S.stufe) { S.stufe = stufe; autoMesh.material = hell[stufe]; }
      if (hoehe > 0) { const k = 1 - Math.min(SP.kleinerMax, hoehe * SP.kleiner); lang *= k; breit *= k; }
      const f = S.autoFleck;
      f.x = x + dx * wurf * 0.5; f.z = z + dz * wurf * 0.5; f.ux = fx; f.uz = fz; f.lang = lang; f.breit = breit;
      wagen.ecken = wagen.indizes = 0;
      netz.schneide(f.x, f.z, fx, fz, lang, breit, C.heben, wagen, Infinity);
      autoGeo.setDrawRange(0, wagen.indizes);
      autoGeo.attributes.position.needsUpdate = true; autoGeo.attributes.uv.needsUpdate = true; autoGeo.index.needsUpdate = true;
    },
  };
  return S;
}
