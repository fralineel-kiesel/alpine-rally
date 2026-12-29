// Nachtwelt (M13b): alles, was nur nachts in der Welt steht. Am Morgen, Tag und Abend ist es unsichtbar (kein Zeichenaufruf). Nichts
// davon ist ein Hindernis, nichts ändert die Fahrphysik. Gebaut beim Laden, eigene feste Zufallsfolgen (die Welt bleibt gleich).
// Teile: Reflektor-Pfosten; Dorflampen, Lampen an Start/Ziel und Stationen, Fackeln, Flutlicht an den Pisten, Lichter der Gondeln;
// Tieraugen, Staub und Schneeflocken im Lichtkegel.
// Das Licht dieser Lampen steht in der Lichtkarte (eine Textur von oben), die der gemeinsame Scheinwerfer-Baustein liest: So liegen die
// Flecken auf Boden, Wänden, Leuten und Skifahrern, ganz ohne echte Lichtquellen. Schrauben: CONFIG.nachtwelt.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall } from './util.js';
import { MARKE, leuchtetSelbst } from './reflektoren.js';
import { KEGEL, LICHTKARTE } from './scheinwerfer.js';

// Sammler für farbige Vierecke und Quader (Punktfarben mit Rückstrahl-Marke, siehe js/reflektoren.js)
export function formen() {
  const pos = [], col = [];
  const S = {
    viereck(a, b, c, d, f, k = 0) { for (const p of [a, b, c, a, c, d]) { pos.push(p[0], p[1], p[2]); col.push(f.r, f.g, f.b, 1 + MARKE * k); } },
    // Quader: Mitte unten (x, y, z), Richtung (rx, rz) = quer, halbe Breite, halbe Tiefe, Höhe
    quader(x, y, z, rx, rz, hb, ht, h, f, k = 0) {
      const P = (q, t, o) => [x + rx * q * hb - rz * t * ht, y + o * h, z + rz * q * hb + rx * t * ht];
      for (const [a, b] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) S.viereck(P(...a, 0), P(...b, 0), P(...b, 1), P(...a, 1), f, k);
      S.viereck(P(-1, 1, 1), P(1, 1, 1), P(1, -1, 1), P(-1, -1, 1), f, k);
    },
    get dreiecke() { return pos.length / 9; },
    mesh(name, material) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, material || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.name = name; return m;
    },
  };
  return S;
}

// Pfosten: aussen in jeder Kurve, wo noch nichts blitzt; rote vor den Sperren im Kurveninnern; ein Paar vor jeder Sprungkante
function planePfosten({ strecke: S, netz, welt, sperren, reflexe }) {
  const K = CONFIG.nachtwelt.pfosten, L = [], bank = CONFIG.strasse.bankett, n = S.anzahl;
  const nah = (x, z, d, liste) => liste.some((p) => (p[0] - x) ** 2 + (p[1] - z) ** 2 < d * d);
  const dreh = (i) => { let w = 0; for (let k = Math.max(0, i - K.fenster / 2); k < i + K.fenster / 2 && k < n - 1; k++) { const a = Math.atan2(S.tx[k + 1], S.tz[k + 1]) - Math.atan2(S.tx[k], S.tz[k]); w += Math.atan2(Math.sin(a), Math.cos(a)); } return w * 180 / Math.PI; };
  const setze = (s, seite, art, abstand) => {
    const i = Math.max(0, Math.min(n - 1, Math.round(s))), lat = seite * (netz.halbBei(i) + bank + K.neben), x = S.px[i] - S.tz[i] * lat, z = S.pz[i] + S.tx[i] * lat;
    const b = welt.bodenBei(x, z);
    if (b.art !== 'gras' && b.art !== 'tiefschnee' && b.art !== 'tiefsand') return; // nie auf einer Fahrbahn, einem Bankett oder Nebenweg
    if (nah(x, z, abstand, reflexe) || nah(x, z, abstand, L.map((p) => [p.x, p.z]))) return; // dort blitzt schon etwas
    L.push({ x, y: b.h, z, tx: S.tx[i], tz: S.tz[i], s: i, seite, art });
  };
  const jeGruppe = new Map(); for (const r of sperren) { const k = `${r.seite}|${Math.floor(r.s / 60)}`; if (!jeGruppe.has(k)) jeGruppe.set(k, []); jeGruppe.get(k).push(r); }
  for (const g of jeGruppe.values()) for (const r of g) setze(r.s - 3, r.seite, 'rot', K.abstandRot);
  for (const zone of S.sprungZonen || []) for (const sd of [-1, 1]) setze((zone.kante ?? zone.s) - 4, sd, 'weiss', 5);
  // (+ Winkel = Rechts- oder Linkskurve: aussen ist die Seite, von der die Kurve wegdreht)
  for (let s = S.startS + 10; s < Math.min(n - 1, S.zielS); s += K.schritt) { const w = dreh(s); if (Math.abs(w) >= K.abGrad) { const aussen = w > 0 ? 1 : -1; setze(s, aussen, 'orange', K.abstand); } }
  return L;
}
function bauePfosten(liste) {
  const K = CONFIG.nachtwelt.pfosten, F = formen(), f = (h) => new THREE.Color(h), weiss = f(K.farbe), schwarz = f(K.band), refl = { orange: f('#ffb040'), weiss: f('#ffffff'), rot: f('#ff3a24') };
  for (const p of liste) {
    const rx = -p.tz, rz = p.tx, y = p.y - 0.1, h = K.hoehe + 0.1;
    F.quader(p.x, y, p.z, rx, rz, 0.06, 0.035, h * 0.62, weiss); F.quader(p.x, y + h * 0.62, p.z, rx, rz, 0.062, 0.037, h * 0.28, schwarz); F.quader(p.x, y + h * 0.9, p.z, rx, rz, 0.06, 0.035, h * 0.1, weiss);
    for (const t of [-1, 1]) { // Reflektor vorne und hinten
      const P = (q, o) => [p.x + rx * q * 0.05 + p.tx * t * 0.045, y + h * o, p.z + rz * q * 0.05 + p.tz * t * 0.045];
      F.viereck(P(-1, 0.64), P(1, 0.64), P(1, 0.88), P(-1, 0.88), refl[p.art], 1);
    }
  }
  return F.mesh('nacht-pfosten');
}

// Lichtkarte (js/scheinwerfer.js, LICHTKARTE): von oben gesehen, wie hell es wo ist. flecken: [{ x, z, r, kanal (0 warm, 1 Fackel, 2 Flut), stark }]
function maleLichtkarte(flecken, { strecke, welt }) {
  const K = CONFIG.nachtwelt, rand = 3; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const f of flecken) { x0 = Math.min(x0, f.x - f.r); x1 = Math.max(x1, f.x + f.r); z0 = Math.min(z0, f.z - f.r); z1 = Math.max(z1, f.z + f.r); }
  const feld = Math.max(K.karte.feld, Math.max(x1 - x0, z1 - z0) / (K.karte.max - 2 * rand)); x0 -= rand * feld; z0 -= rand * feld;
  const B = Math.ceil((x1 - x0) / feld) + rand, H = Math.ceil((z1 - z0) / feld) + rand, d = new Uint8Array(B * H * 4), hoehen = new Float32Array(B * H).fill(NaN), q = {}, [f0, f1] = K.flut.strasseFrei;
  let yMin = 1e9, yMax = -1e9;
  for (const f of flecken) {
    const nah = f.kanal === 2 && strecke.abfrage(f.x, f.z, q).abstand < f1 + f.r + 2; // (nur nahe Masten müssen je Feld nach der Strasse fragen)
    const n = Math.ceil(f.r / feld) + 2, cx = Math.round((f.x - x0) / feld), cz = Math.round((f.z - z0) / feld);
    // Boden: neun Stellen, dazwischen gerade (genügt für "liegt am Boden")
    const G = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) G.push(welt.gelaendeHoehe(x0 + (cx + (i - 1) * n) * feld, z0 + (cz + (j - 1) * n) * feld));
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const a = cx + i, b = cz + j; if (a < 0 || b < 0 || a >= B || b >= H) continue; const o = b * B + a;
      const u = (i / n + 1), v = (j / n + 1), iu = Math.min(1, Math.floor(u)), iv = Math.min(1, Math.floor(v)), fu = u - iu, fv = v - iv, h = (G[iv * 3 + iu] * (1 - fu) + G[iv * 3 + iu + 1] * fu) * (1 - fv) + (G[iv * 3 + 3 + iu] * (1 - fu) + G[iv * 3 + 4 + iu] * fu) * fv;
      const x = x0 + (a + 0.5) * feld, z = z0 + (b + 0.5) * feld, r = Math.hypot(x - f.x, z - f.z) / f.r; let w = r < 1 ? (1 - r * r) * f.stark : 0;
      if (w > 0 && nah) { const ab = strecke.abfrage(x, z, q).abstand; w *= Math.max(0, Math.min(1, (ab - f0) / (f1 - f0))); }
      if (!(hoehen[o] === hoehen[o]) || w * 255 > Math.max(d[o * 4], d[o * 4 + 1], d[o * 4 + 2])) { hoehen[o] = h; yMin = Math.min(yMin, h); yMax = Math.max(yMax, h); }
      d[o * 4 + f.kanal] = Math.min(255, Math.max(d[o * 4 + f.kanal], w * 200) + w * 55);
    }
  }
  const hub = Math.max(1, yMax - yMin); for (let o = 0; o < B * H; o++) d[o * 4 + 3] = hoehen[o] === hoehen[o] ? Math.round((hoehen[o] - yMin) / hub * 255) : 0;
  LICHTKARTE.image = { data: d, width: B, height: H }; LICHTKARTE.needsUpdate = true;
  KEGEL[38] = yMin; KEGEL[39] = hub; KEGEL[52] = x0; KEGEL[53] = z0; KEGEL[54] = 1 / (B * feld); KEGEL[55] = 1 / (H * feld);
  return { breite: B, hoehe: H, feld, flecken: flecken.length };
}

// Leuchtpunkte: je Lampe ein Viereck zur Kamera, additiv: heller Kern, Hof in Stufen gerastert. Von weitem nie kleiner als ein Bildpunkt
const SCHEIN_V = /* glsl */ `
  attribute vec4 aLampe; attribute vec4 aFarbe; uniform float uPixel; uniform float uZeit; varying vec2 vP; varying vec3 vFarbe; varying float vKern;
  void main() {
    vec4 mv = viewMatrix * vec4(aLampe.xyz, 1.0); float d = max(0.1, -mv.z), r = max(aLampe.w, d * uPixel * 1.4);
    vKern = max(0.16, min(1.0, d * uPixel * 0.8 / r)); vP = position.xy * 2.0;
    vFarbe = aFarbe.rgb * (1.0 - aFarbe.a * 0.35 * (0.5 + 0.5 * sin(uZeit * 13.0 + aLampe.x * 3.0) * sin(uZeit * 8.0 + aLampe.z))) * (1.0 - smoothstep(350.0, 900.0, d));
    mv.xy += position.xy * 2.0 * r; mv.xyz += normalize(-mv.xyz) * min(0.35, d * 0.3);
    gl_Position = projectionMatrix * mv;
  }`;
const SCHEIN_F = /* glsl */ `
  varying vec2 vP; varying vec3 vFarbe; varying float vKern;
  float bayer(vec2 p) { vec2 a = floor(mod(p, 4.0)), b = floor(a * 0.5); a = mod(a, 2.0); return (fract(a.x * 0.5 + a.y * 0.75) * 16.0 + fract(b.x * 0.5 + b.y * 0.75) * 4.0 + 0.5) / 16.0; }
  void main() {
    float r = length(vP), h = clamp(1.0 - r, 0.0, 1.0), s = r < vKern ? 1.0 : floor(h * h * 4.0 + bayer(gl_FragCoord.xy)) / 4.0 * 0.45;
    if (s <= 0.0) discard;
    gl_FragColor = vec4(vFarbe * s, 1.0);
    #include <colorspace_fragment>
  }`;
function baueSchein(liste, uniforms, name, dynamisch = false) {
  const basis = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), L = new Float32Array(liste.length * 4), F = new Float32Array(liste.length * 4), c = new THREE.Color();
  g.index = basis.index; g.setAttribute('position', basis.attributes.position);
  liste.forEach((l, i) => { L.set([l.x, l.y, l.z, l.r], i * 4); c.set(l.farbe); F.set([c.r, c.g, c.b, l.flackert ? 1 : 0], i * 4); });
  const a = new THREE.InstancedBufferAttribute(L, 4); if (dynamisch) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aLampe', a); g.setAttribute('aFarbe', new THREE.InstancedBufferAttribute(F, 4)); g.instanceCount = liste.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: SCHEIN_V, fragmentShader: SCHEIN_F, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.name = name; m.frustumCulled = false; m.renderOrder = 3; return m;
}
// Fackel-Flammen: kleine Pixel-Flamme je Fackel (8 x 12 Felder), flackert in der Zeit
const FLAMME_V = 'attribute vec4 aFackel; uniform float uZeit; varying vec2 vUv; varying float vTakt; void main() { vUv = uv; vTakt = floor(uZeit * 9.0 + aFackel.w * 7.0) + aFackel.w * 31.0; vec4 mv = viewMatrix * vec4(aFackel.xyz + vec3(0.0, position.y * 0.62, 0.0), 1.0); mv.x += position.x * 0.36; mv.xyz += normalize(-mv.xyz) * 0.1; gl_Position = projectionMatrix * mv; }';
const FLAMME_F = `varying vec2 vUv; varying float vTakt; float z(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() { vec2 p = floor(vUv * vec2(8.0, 12.0)); float y = p.y / 11.0, x = abs(p.x - 3.5 - (z(vec2(vTakt, floor(p.y / 3.0))) - 0.5) * 2.4 * y) / 3.6;
  float h = 1.0 - y - x * (0.75 + y) - z(p + vTakt) * 0.22 * y; if (h < 0.06) discard;
  gl_FragColor = vec4(h > 0.62 ? vec3(1.0, 0.92, 0.55) : h > 0.32 ? vec3(1.0, 0.55, 0.12) : vec3(0.85, 0.16, 0.03), 1.0);
  #include <colorspace_fragment>
}`;
function baueFlammen(liste, zeit) {
  const basis = new THREE.PlaneGeometry(1, 1); basis.translate(0, 0.5, 0); const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(liste.length * 4);
  g.index = basis.index; g.setAttribute('position', basis.attributes.position); g.setAttribute('uv', basis.attributes.uv);
  liste.forEach((l, i) => a.set([l.x, l.y - 0.05, l.z, l.phase], i * 4)); g.setAttribute('aFackel', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = liste.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uZeit: zeit }, vertexShader: FLAMME_V, fragmentShader: FLAMME_F, side: THREE.DoubleSide })); m.name = 'nacht-flammen'; m.frustumCulled = false; return m;
}

// Alle festen Lampen: { lampen (Leuchtpunkte), flecken (für die Lichtkarte), fackeln }; Pfähle, Schirme und Masten kommen in F (formen)
function planeLampen(teile, F) {
  const K = CONFIG.nachtwelt, { welt, strecke, leben, startZiel, seilbahn, skipiste } = teile, lampen = [], flecken = [], fackeln = [], f = (h) => new THREE.Color(h);
  const dunkel = f('#23262b'), glas = f('#ffe2a8'), kalt = f('#f4f8ff'), holz = f('#4a3626'), grau = f('#5a626c'), WARM = '#ffc678', q = {}, boden = (x, z) => welt.gelaendeHoehe(x, z);
  const licht = (x, y, z, art, farbe, r, kanal, stark = 1, flackert = false) => { lampen.push({ x, y, z, r: K.schein[art], farbe, flackert }); if (r) flecken.push({ x, z, r, kanal, stark }); };
  // Dorflampen: Pfahl an der vorderen Hausecke, noch innerhalb der Hauswand-Kollision (man kann nicht hineinfahren), Arm nach vorn
  for (const h of leben.haeuser || []) {
    const b = -(h.lb + (h.stadel ? 0.12 : 0.3)), a = h.vorn * (h.ta - 0.15), P = (bb, aa) => [h.x + h.ux * bb - h.uz * aa, h.z + h.uz * bb + h.ux * aa], [x, z] = P(b, a), y = Math.min(h.y, boden(x, z)) - 0.1, [ax, az] = P(b, a + h.vorn * 0.7), hoch = K.dorf.hoch;
    F.quader(x, y, z, h.ux, h.uz, 0.06, 0.06, hoch + 0.1, dunkel); F.quader((x + ax) / 2, y + hoch, (z + az) / 2, h.ux, h.uz, 0.04, 0.4, 0.07, dunkel);
    F.quader(ax, y + hoch - 0.14, az, h.ux, h.uz, 0.19, 0.19, 0.12, dunkel); F.quader(ax, y + hoch - 0.24, az, h.ux, h.uz, 0.12, 0.12, 0.1, glas);
    licht(ax, y + hoch - 0.2, az, 'dorf', WARM, K.dorf.radius, 0);
    if (!h.stadel) { const [wx, wz] = P(0, h.vorn * (h.ta + 1.2)), [ux, uz] = P(0, -h.vorn * (h.ta + 0.8)); flecken.push({ x: wx, z: wz, r: K.fensterRadius, kanal: 0, stark: 0.75 }, { x: ux, z: uz, r: K.fensterRadius * 0.7, kanal: 0, stark: 0.5 }); }
  }
  // Start und Ziel: Bogen, Zeitnahme, Zelte
  for (const o of startZiel.lampenOrte || []) { if (o.art !== 'zelt') F.quader(o.x, o.y - 0.08, o.z, 1, 0, 0.16, 0.16, 0.12, glas); licht(o.x, o.y - 0.05, o.z, o.art, WARM, K[o.art].radius, 0, o.art === 'bogen' ? 1 : 0.85); }
  // Gondel-Stationen: zwei Lampen vorn unter dem Dach, eine an der Rampe
  if (seilbahn.an) for (const s of seilbahn.stationen) { const T = CONFIG.seilbahn.station; for (const [a, b] of [[T.vorn - 0.4, -T.breit + 1.6], [T.vorn - 0.4, T.breit - 1.6], [0, T.breit + 0.3]]) { const [x, z] = s.lok(a, b), y = s.yF + T.hoch - 0.5; F.quader(x, y, z, s.rx, s.rz, 0.3, 0.12, 0.12, glas); licht(x, y, z, 'station', WARM, K.station.radius, 0, 0.9); } }
  // M16b: Lichterketten und Lampen im Dorf der Sierra (Birnen sind gebaut, hier nur ihr Leuchten)
  for (const o of (teile.dorf && teile.dorf.lampenOrte) || []) { lampen.push({ x: o.x, y: o.y, z: o.z, r: o.r, farbe: o.farbe, flackert: false }); if (o.licht) flecken.push({ x: o.x, z: o.z, r: o.licht, kanal: 0, stark: 0.8 }); }
  // Fackeln: ein Teil der Zuschauer (keine Streckenposten, keine Kinder), in der Hand neben dem Körper
  const rnd = zufall(9091); let nr = 0;
  for (const p of [...(leben.figuren || []).filter((x) => !String(x.ort).startsWith('wrack')), ...(startZiel.zuschauer || [])]) {
    if (rnd() > K.fackeln.anteil || p.groesse < 0.85 || fackeln.some((g) => (g.x - p.x) ** 2 + (g.z - p.z) ** 2 < K.fackeln.abstand ** 2)) continue;
    const x = p.x + Math.cos(p.blick) * 0.36 + Math.sin(p.blick) * 0.12, z = p.z - Math.sin(p.blick) * 0.36 + Math.cos(p.blick) * 0.12, y = p.y + 1.0;
    F.quader(x, y, z, 1, 0, 0.03, 0.03, 0.75, holz); fackeln.push({ x, y: y + 0.72, z, phase: (nr++ * 0.37) % 1 }); licht(x, y + 0.95, z, 'fackel', '#ff9a40', K.fackeln.radius, 1, 0.95, true);
  }
  // Flutlicht: Masten nur entlang der Skipisten
  let masten = 0;
  const pisten = skipiste.an ? skipiste.pisten || [] : [];
  for (const p of pisten) {
    const [ox, oz] = p.oben, [ux, uz] = p.unten, L = Math.hypot(ux - ox, uz - oz), ex = (ux - ox) / L, ez = (uz - oz) / L, U = K.flut, b = p.breite / 2 + U.neben;
    for (let a = 10, k = 0; a < L; a += U.abstand, k++) {
      const sd = k % 2 ? 1 : -1, x = ox + ex * a - ez * b * sd, z = oz + ez * a + ex * b * sd; if (strecke.abfrage(x, z, q).abstand < U.frei) continue;
      const y = boden(x, z) - 0.3, ix = ez * sd, iz = -ex * sd; masten++; // (ix, iz) zeigt zur Piste
      F.quader(x, y, z, ex, ez, 0.11, 0.11, U.hoch + 0.3, grau); F.quader(x + ix * 0.4, y + U.hoch + 0.1, z + iz * 0.4, ex, ez, 0.75, 0.5, 0.12, grau); F.quader(x + ix * 0.75, y + U.hoch - 0.12, z + iz * 0.75, ex, ez, 0.65, 0.12, 0.26, kalt);
      licht(x + ix * 0.85, y + U.hoch, z + iz * 0.85, 'flut', '#dce8ff', 0, 2); flecken.push({ x: x + ix * p.breite * 0.45, z: z + iz * p.breite * 0.45, r: U.radius, kanal: 2, stark: 1 });
    }
  }
  return { lampen, flecken, fackeln, masten };
}

// Tieraugen: zwei Pünktchen je Tier genau dort, wo die Augen im Bild sitzen (js/kuhbild.js). Sie blitzen, wenn der Kegel sie trifft und das
// Tier ungefähr herschaut, weiter weg als man den Körper sieht. Ab und zu blinzelt eins.
const AUGEN_V = /* glsl */ `
  #include <fog_pars_vertex>
  attribute vec4 aTier; attribute vec4 aKopf; uniform float uPixel; uniform float uZeit; varying float vAn;
  void main() {
    vec2 d = normalize(cameraPosition.xz - aTier.xz), f = vec2(sin(aTier.w), cos(aTier.w)), s = vec2(f.y, -f.x); float g = aKopf.w, sd = position.z;
    vec2 ort = f * aKopf.y * g + s * sd * 0.14 * g; float quer = dot(ort, vec2(d.y, -d.x));
    vAn = smoothstep(0.15, 0.45, dot(normalize(f + s * sd * 0.5), d)) * step(0.06, fract(uZeit * 0.21 + aKopf.z));
    vec4 mvPosition = viewMatrix * vec4(aTier.x + d.y * quer + d.x * 0.25, aTier.y + aKopf.x * g, aTier.z - d.x * quer + d.y * 0.25, 1.0);
    float r = max(0.035 * g, -mvPosition.z * uPixel * 0.75); mvPosition.xy += position.xy * 2.0 * r;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const AUGEN_F = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform vec3 uFarbe; varying float vAn;
  void main() {
    float a = kegelForm(kegelOrt(), ${CONFIG.nachtwelt.augen.weit.toFixed(2)}, ${CONFIG.nachtwelt.augen.breit.toFixed(2)}) * vAn * uKegel[6].w; if (a < 0.02) discard;
    gl_FragColor = vec4(uFarbe * min(1.0, 0.35 + a * 2.5), 1.0);
    #include <colorspace_fragment>
  }`;
function baueTieraugen(tiere, schein) {
  // Kopf je Haltung (stehend, grasend, liegend): Höhe der Augen, so weit vor der Mitte
  const KOPF = [[1.28, 1.2], [0.41, 1.18], [0.87, 1.14]], n = tiere.length, T = new Float32Array(n * 8), K = new Float32Array(n * 8), rnd = zufall(4411);
  const pos = [], idx = []; for (const s of [-1, 1]) { const o = pos.length / 3; for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) pos.push(x, y, s); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  tiere.forEach((k, i) => { const [h, v] = KOPF[k.pose] || KOPF[0]; T.set([k.x, k.y, k.z, k.blick], i * 4); K.set([h, v, rnd(), k.groesse || 1], i * 4); });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.setAttribute('aTier', new THREE.InstancedBufferAttribute(T, 4)); g.setAttribute('aKopf', new THREE.InstancedBufferAttribute(K, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uFarbe: { value: new THREE.Color(CONFIG.nachtwelt.augen.farbe) } }]), uPixel: schein.uPixel, uZeit: schein.uZeit }, vertexShader: AUGEN_V, fragmentShader: AUGEN_F, fog: true }));
  m.name = 'nacht-augen'; m.frustumCulled = false; return m;
}
// Flusen: feiner Staub (Skigebiet: Schneeflocken), der im Lichtkegel schwebt. Ein Würfel voller Punkte wandert mit dem Auto mit (die Punkte
// bleiben in der Welt stehen und treiben langsam), zu sehen nur im Licht
const FLUSEN_V = /* glsl */ `
  #include <fog_pars_vertex>
  uniform vec3 uMitte; uniform vec3 uBox; uniform vec3 uWind; uniform float uZeit; uniform float uPixel; uniform float uGross; attribute float aNr;
  void main() {
    vec3 w = position * uBox * 2.0 + uWind * uZeit + vec3(sin(uZeit * 0.7 + aNr * 9.0), 0.0, cos(uZeit * 0.6 + aNr * 5.0)) * 0.35;
    w = uMitte + mod(w - uMitte + uBox, uBox * 2.0) - uBox;
    vec4 mvPosition = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(uGross / (max(0.5, -mvPosition.z) * uPixel), 1.0, 3.0);
    #include <fog_vertex>
  }`;
const FLUSEN_F = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform vec3 uFarbe;
  void main() {
    vec3 p = kegelOrt(); if (-p.z < 1.6) discard; float a = kegelForm(p, 0.7, 0.8); a = floor(a * 4.0 + kegelRaster()) / 4.0; if (a <= 0.0 || uKegel[0].w <= 0.0) discard;
    gl_FragColor = vec4(uFarbe * uKegel[4].rgb * a, 1.0);
    #include <colorspace_fragment>
  }`;
function baueFlusen(schein, schnee) {
  const K = CONFIG.nachtwelt.flusen[schnee ? 'schnee' : 'staub'], rnd = zufall(6161), p = new Float32Array(K.anzahl * 3), nr = new Float32Array(K.anzahl); for (let i = 0; i < K.anzahl; i++) { p.set([rnd(), rnd(), rnd()], i * 3); nr[i] = rnd(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aNr', new THREE.BufferAttribute(nr, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uFarbe: { value: new THREE.Color(K.farbe).multiplyScalar(K.hell) }, uMitte: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(...K.box) }, uWind: { value: new THREE.Vector3(...K.wind) }, uGross: { value: K.gross } }]), uZeit: schein.uZeit, uPixel: schein.uPixel }, vertexShader: FLUSEN_V, fragmentShader: FLUSEN_F, fog: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.name = 'nacht-flusen'; m.frustumCulled = false; m.renderOrder = 3; return m;
}

export function baueNachtwelt(szene, teile) {
  const t0 = performance.now(), gruppe = new THREE.Group(); gruppe.name = 'nachtwelt'; gruppe.visible = false; szene.add(gruppe);
  const zahl = (value) => ({ zahl: true, value }), zeit = zahl(0.001), schein = { uZeit: zeit, uPixel: zahl(0.003) } /* (eigene Form: Kommazahlen setzen legt kein Objekt an) */, F = formen(), P = planeLampen(teile, F), kabinen = teile.seilbahn.an ? teile.seilbahn.kabinen : [];
  const S = {
    gruppe, an: false, pfosten: planePfosten(teile), plan: P, karte: null, dreiecke: 0,
    setze(z) { S.an = z === 'nacht'; gruppe.visible = S.an; },
    // jedes Bild: Flackern, Lichter der Gondeln (dt = 0 in der Pause)
    aktualisiere(dt, kamera, hoehe = 360, auto = null) {
      if (!S.an) return;
      zeit.value += dt; KEGEL[37] = zeit.value % 1000; schein.uPixel.value = 2 * Math.tan(kamera.fov * Math.PI / 360) / hoehe;
      if (flusen && auto) { const e = auto.matrixWorld.elements, b = flusen.material.uniforms.uMitte.value, v = CONFIG.nachtwelt.flusen.vor; b.set(e[12] + e[8] * v, e[13] + 2.2, e[14] + e[10] * v); }
      if (gondeln) { const a = gondeln.geometry.attributes.aLampe, l = a.array; for (let i = 0; i < kabinen.length; i++) { const p = kabinen[i].position; l[i * 4] = p.x; l[i * 4 + 1] = p.y - 1.9; l[i * 4 + 2] = p.z; } a.needsUpdate = true; }
    },
  };
  if (S.pfosten.length) gruppe.add(bauePfosten(S.pfosten));
  // Lampen-Körper: leuchtende Farben, ohne Licht gezeichnet; die dunklen Teile sind dunkel gemalt
  if (P.lampen.length) { const m = F.mesh('nacht-lampen', leuchtetSelbst(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); gruppe.add(m, baueSchein(P.lampen, schein, 'nacht-schein')); S.dreiecke = F.dreiecke; }
  if (P.fackeln.length) gruppe.add(baueFlammen(P.fackeln, zeit));
  const gondeln = kabinen.length ? baueSchein(kabinen.map(() => ({ x: 0, y: 0, z: 0, r: CONFIG.nachtwelt.schein.gondel, farbe: '#ffd890' })), schein, 'nacht-gondeln', true) : null;
  if (gondeln) gruppe.add(gondeln);
  const tiere = (teile.kuehe && teile.kuehe.kuehe) || []; if (tiere.length) gruppe.add(baueTieraugen(tiere, schein));
  const flusen = CONFIG.nachtwelt.flusen.an ? baueFlusen(schein, !!CONFIG.strassenrand.tiefschnee) : null; if (flusen) gruppe.add(flusen);
  if (P.flecken.length) { S.karte = maleLichtkarte(P.flecken, teile); teile.lampenAn(); }
  gruppe.traverse((o) => { if (o.material) o.material.userData.eigen = true; }); // (js/tageszeit.js färbt hier nichts um)
  S.ms = Math.round(performance.now() - t0);
  return S;
}
