// Fangnetze und Fangzäune (Meilenstein 11b, Streckendatei "fangnetze"): orange Netze an der Hangseite und an den
// Aussenseiten der Kehren im Skigebiet. Sie wirken wie Zaun und Leitplanke (Wand mit Wand-Strafe, js/wand.js): jedes
// Netz ist eine Reihe kleiner Kreise mit rand 'zaun' für die Kollision. Gezeichnet in einem Zeichenaufruf (Pfosten und
// Netz in einer Fläche, Pixel-Textur mit Löchern). Ohne "fangnetze" (Alpen, Finnland) passiert hier nichts.
// Eintrag: { von, bis, seite: -1 links / +1 rechts, art: 'netz' (hoch, Maschen) oder 'zaun' (niedriger, dicht) }.
// art 'mauer' (M16a, Sierra Seca): Trockenmauer aus Feldsteinen (eigenes Netz, js/config.js fangnetz.mauer), Kollision genauso.
// Werte: config.js, Block fangnetz.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { leinwand, setze, zuTextur, hexZuRgb } from './pixel.js';
import { zufall } from './util.js';

// Textur 16 x 16: links Netz (Maschen mit Löchern), rechts Zaun (dichte Latten mit schmalen Schlitzen); dunkle Pfosten
// am linken Rand jeder Hälfte, oben eine dunklere Kante (Seil)
function netzTextur(C) {
  const l = leinwand(32, 16), o = hexZuRgb(C.farbe), d = hexZuRgb(C.farbeDunkel), p = hexZuRgb(C.pfosten);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (x === 0) setze(l, x, y, p);
    else if (y === 0) setze(l, x, y, d);
    else if ((x + y) % 4 === 0 || (x - y + 16) % 4 === 0) setze(l, x, y, (x + y) % 8 === 0 ? d : o); // Maschen (Rauten)
  }
  for (let y = 0; y < 16; y++) for (let x = 16; x < 32; x++) {
    if (x === 16) setze(l, x, y, p);
    else if (y === 0 || y === 15) setze(l, x, y, d);
    else if (x % 4 !== 3) setze(l, x, y, y % 5 === 2 ? d : o); // dichte Latten
  }
  return zuTextur(l, { wiederholen: false, mipmaps: false });
}

// Trockenmauer (M16a): Feldsteine ohne Mörtel, 32 x 16 Pixel, versetzte Reihen mit dunklen Fugen
function mauerTextur(M) {
  const l = leinwand(32, 16), rnd = zufall(M.seed), toene = M.farben.map(hexZuRgb), fuge = hexZuRgb(M.fuge);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) setze(l, x, y, fuge);
  for (let y = 0; y < 16;) {
    const h = y > 11 ? 16 - y : 3 + Math.floor(rnd() * 2); let x = -Math.floor(rnd() * 4);
    while (x < 32) { const b = 4 + Math.floor(rnd() * 5), t = toene[Math.floor(rnd() * toene.length)], hell = 0.9 + rnd() * 0.2;
      for (let j = 0; j < h - 1; j++) for (let i = 0; i < b - 1; i++) if (x + i >= 0 && x + i < 32) { const k = hell * (j === 0 ? 1.12 : j === h - 2 ? 0.86 : 1); setze(l, x + i, y + j, t.map((c) => Math.min(255, Math.round(c * k)))); }
      x += b; }
    y += h;
  }
  return zuTextur(l, { wiederholen: true, mipmaps: true });
}
// pkt = Punkte der Mauer { x, z, y }: Vorderseite, Krone, Rückseite, Enden; die Höhe schwankt, hie und da ist ein Stück eingefallen
function baueMauer(ziel, pkt, M, rnd) {
  const { pos, uv, idx, col } = ziel, n = pkt.length, vier = (a, b, c, d, u0, u1, v0, v1, hell) => { const k = pos.length / 3; pos.push(...a, ...b, ...c, ...d); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); for (let i = 0; i < 4; i++) col.push(hell, hell, hell); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const Q = pkt.map((p, k) => {
    const a = pkt[Math.max(0, k - 1)], b = pkt[Math.min(n - 1, k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l * M.dicke / 2, nz = (b.x - a.x) / l * M.dicke / 2;
    const h = M.hoehe * (rnd() < M.bruch ? 0.45 + rnd() * 0.25 : 0.88 + rnd() * 0.24) * (k === 0 || k === n - 1 ? 0.6 : 1);
    return { u: [p.x - nx, p.y - 0.4, p.z - nz], v: [p.x + nx, p.y - 0.4, p.z + nz], uo: [p.x - nx * 0.8, p.y + h, p.z - nz * 0.8], vo: [p.x + nx * 0.8, p.y + h, p.z + nz * 0.8], h };
  });
  for (let k = 0; k + 1 < n; k++) {
    const a = Q[k], b = Q[k + 1], v = (a.h + b.h) / 2 + 0.4;
    vier(b.u, a.u, a.uo, b.uo, k + 1, k, 0, v, 0.92); vier(a.v, b.v, b.vo, a.vo, k, k + 1, 0, v, 0.92); vier(a.uo, a.vo, b.vo, b.uo, 0, 0.3, 0, 1, 1.12);
  }
  for (const [q, um] of [[Q[0], 0], [Q[n - 1], 1]]) vier(um ? q.v : q.u, um ? q.u : q.v, um ? q.uo : q.vo, um ? q.vo : q.uo, 0, 0.3, 0, q.h + 0.4, 0.85);
}

export function baueFangnetze(szene, strecke, netz, welt) {
  const L = (STRECKE && STRECKE.fangnetze) || [], C = CONFIG.fangnetz;
  if (!L.length || !C) return { an: false, hindernisse: [], meshes: [], liste: [] };
  const pos = [], uv = [], idx = [], hindernisse = [], liste = [];
  const bank = CONFIG.strasse.bankett, mauer = { pos: [], uv: [], idx: [], col: [] }, rndM = zufall(C.mauer.seed + 1);
  for (const e of L) {
    const istMauer = e.art === 'mauer';
    const art = e.art === 'zaun' ? 'zaun' : 'netz', H = art === 'zaun' ? C.hoeheZaun : C.hoehe;
    const u0 = art === 'zaun' ? 0.5 : 0, sd = e.seite >= 0 ? 1 : -1;
    // Linie: alle schritt Meter ein Punkt neben dem Bankett (folgt der Breite der Strasse)
    const pkt = [];
    for (let s = e.von; s <= e.bis + 1e-6; s += C.schritt) {
      const p = strecke.punktBei(s), lat = sd * (netz.halbBei(s) + bank + (istMauer ? e.abstand ?? C.mauer.abstand : C.abstand));
      const x = p.x - p.tz * lat, z = p.z + p.tx * lat;
      pkt.push({ x, z, y: Math.min(welt.gelaendeHoehe(x, z), p.h - 0.2) });
    }
    if (istMauer) baueMauer(mauer, pkt, C.mauer, rndM);
    // Fläche: ein senkrechtes Band (beidseitig sichtbar über das Material), Textur je Feld einmal
    else for (let k = 0; k < pkt.length; k++) {
      const q = pkt[k], b = pos.length / 3;
      pos.push(q.x, q.y, q.z, q.x, q.y + H, q.z);
      uv.push(u0 + (k % 2 ? 0.499 : 0), 0, u0 + (k % 2 ? 0.499 : 0), 1);
      if (k > 0) idx.push(b - 2, b, b - 1, b - 1, b, b + 1);
    }
    // Kollision: kleine Kreise entlang der Linie (rand 'zaun' = Wand mit Wand-Strafe)
    for (let k = 0; k + 1 < pkt.length; k++) {
      const a = pkt[k], c = pkt[k + 1], n = Math.max(1, Math.ceil(Math.hypot(c.x - a.x, c.z - a.z) / C.kreisAbstand));
      for (let j = 0; j < n; j++) hindernisse.push({ x: a.x + (c.x - a.x) * (j / n), z: a.z + (c.z - a.z) * (j / n), r: C.kreisRadius, rand: 'zaun', netz: true, ...(istMauer ? { ton: 'mauer' } : null) });
    }
    liste.push({ von: e.von, bis: e.bis, seite: sd, art: istMauer ? 'mauer' : art });
  }
  const meshes = [];
  if (mauer.idx.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(mauer.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(mauer.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(mauer.col, 3)); g.setIndex(mauer.idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: mauerTextur(C.mauer), vertexColors: true })); m.name = 'trockenmauer'; szene.add(m); meshes.push(m);
  }
  if (!idx.length) return { an: true, hindernisse, meshes, liste };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: netzTextur(C), alphaTest: 0.5, side: THREE.DoubleSide, emissive: new THREE.Color(C.leuchten), emissiveIntensity: 1 }));
  szene.add(mesh);
  return { an: true, hindernisse, meshes: [mesh, ...meshes], liste };
}
