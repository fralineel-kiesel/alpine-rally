// Nachtwelt (M13b): alles, was nur nachts in der Welt steht. Am Morgen, Tag und Abend ist es unsichtbar (kein Zeichenaufruf). Nichts
// davon ist ein Hindernis, nichts ändert die Fahrphysik. Gebaut beim Laden, eigene feste Zufallsfolgen (die Welt bleibt gleich).
// Teile: Reflektor-Pfosten. Schrauben: CONFIG.nachtwelt.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { MARKE } from './reflektoren.js';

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
    if (b.art !== 'gras' && b.art !== 'tiefschnee') return; // nie auf einer Fahrbahn, einem Bankett oder Nebenweg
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

export function baueNachtwelt(szene, teile) {
  const gruppe = new THREE.Group(); gruppe.name = 'nachtwelt'; gruppe.visible = false; szene.add(gruppe);
  const S = {
    gruppe, an: false, pfosten: planePfosten(teile),
    setze(zeit) { S.an = zeit === 'nacht'; gruppe.visible = S.an; },
    aktualisiere() {},
  };
  if (S.pfosten.length) gruppe.add(bauePfosten(S.pfosten));
  gruppe.traverse((o) => { if (o.material) o.material.userData.eigen = true; }); // (js/tageszeit.js färbt hier nichts um)
  return S;
}
