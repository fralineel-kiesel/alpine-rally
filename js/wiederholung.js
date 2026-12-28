// Wiederholung (M15): die eben gefahrene Etappe wie im Fernsehen. Diese Datei ist die Bildregie: Sie teilt die Fahrt in Einstellungen, sucht für jede einen Platz am
// Streckenrand und führt die Kamera. Dass Auto, Staub, Ton und Schaden laufen wie in der Fahrt, macht js/main.js (es trägt die Aufzeichnung in die Fahrphysik ein).
//  - Ein Platz ist gut, wenn dort nichts steht (Baum, Haus, Fels, Zaun, Wasser, Strasse) und das Auto von dort fast immer frei zu sehen ist (Hügel, Kronen, Häuser).
//  - Dazwischen ab und zu von hinten oder von oben (die Kameras HECK und VOGEL). Findet sich kein Platz, auch. Ein Sprung bekommt immer eine eigene Einstellung, in Zeitlupe.
//  - Ohne Zufall: dieselbe Fahrt sieht jedes Mal gleich aus. Gesucht wird erst kurz vor dem Schnitt, je Bild ein Stück (sonst ruckelt es). Schrauben: CONFIG.wiederholung.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { BIT } from './geistcode.js';

const W = CONFIG.wiederholung, klemme = (x, a, b) => (x < a ? a : x > b ? b : x), fest = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

// welt-Teile: strecke, kamera, boden(x, z) = Höhe, fels(x, z) (-Infinity = keiner), wasser(x, z) = Tiefe, frei(x, z, r) = kein Hindernis, halb(s) = halbe Strassenbreite,
//             netze [Mesh] (alles Gebaute), dinge [{ x, z, r, h }] (Steine, Stämme, Kühe), baeume [{ x, z, y, h, b }], bauten [{ x, z, ux, uz, l, b }] (Häuser, Zelte ...: halbe Länge und Breite)
export function baueWiederholung({ strecke, kamera, boden, fels, wasser, frei, halb, baeume, bauten, dinge, netze }) {
  const R = 16, gitter = new Map(), schl = (x, z) => Math.floor(x / R) * 4096 + Math.floor(z / R), dazu = (x, z, e) => { const k = schl(x, z); let l = gitter.get(k); if (!l) gitter.set(k, l = []); l.push(e); };
  let gebaut = false; function baueGitter() {
    gebaut = true; netzeEintragen(); for (const d of dinge()) dazu(d.x, d.z, { ding: true, x: d.x, z: d.z, y: d.y ?? boden(d.x, d.z), h: d.h || 1.6, r: d.r });
    for (const b of baeume()) dazu(b.x, b.z, { baum: true, x: b.x, z: b.z, y: b.y ?? boden(b.x, b.z), h: b.h || 10, r: (b.b || 4) * 0.5 }); for (const b of bauten()) { const y = boden(b.x, b.z), r = Math.hypot(b.l, b.b); for (let i = -Math.ceil(r / R); i <= Math.ceil(r / R); i++) for (let j = -Math.ceil(r / R); j <= Math.ceil(r / R); j++) dazu(b.x + i * R, b.z + j * R, { ...b, baum: false, y, h: W.hausHoch }); }
  }
  // Alles Gebaute (Schilder, Netze, Zelte, Zuschauer, Tribüne ...): Jedes Dreieck trägt die Würfel von 0.5 m ein, durch die es geht. Zwei Fingerabdrücke in einem
  // Bitfeld statt einer Liste: 4 MB, erst bei der ersten Wiederholung angelegt. So steht nie etwas vor der Linse, auch wenn später Neues dazukommt
  const ZE = 2, BITS = 1 << 25; let feld = null;
  const spur1 = (i, j, k) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & (BITS - 1), spur2 = (i, j, k) => (Math.imul(i, 39916801) ^ Math.imul(j, 479001599) ^ Math.imul(k, 27644437)) >>> 3 & (BITS - 1);
  const setze = (x, y, z) => { const i = Math.floor(x * ZE), j = Math.floor(y * ZE), k = Math.floor(z * ZE), a = spur1(i, j, k), b = spur2(i, j, k); feld[a >> 3] |= 1 << (a & 7); feld[b >> 3] |= 1 << (b & 7); };
  const belegt = (x, y, z) => { const i = Math.floor(x * ZE), j = Math.floor(y * ZE), k = Math.floor(z * ZE), a = spur1(i, j, k); if (!(feld[a >> 3] & 1 << (a & 7))) return false; const b = spur2(i, j, k); return (feld[b >> 3] & 1 << (b & 7)) !== 0; };
  function netzeEintragen() {
    feld = new Uint8Array(BITS >> 3); const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (const m of netze()) {
      const P = m && m.geometry && m.geometry.attributes.position; if (!P || m.isInstancedMesh) continue; m.updateWorldMatrix(true, false); const I = m.geometry.index, n = I ? I.count : P.count;
      for (let t = 0; t + 2 < n; t += 3) {
        A.fromBufferAttribute(P, I ? I.getX(t) : t).applyMatrix4(m.matrixWorld); B.fromBufferAttribute(P, I ? I.getX(t + 1) : t + 1).applyMatrix4(m.matrixWorld); C.fromBufferAttribute(P, I ? I.getX(t + 2) : t + 2).applyMatrix4(m.matrixWorld);
        const l = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)), g = Math.min(80, Math.ceil(l * 2.2)); if (!Number.isFinite(l) || l > 60) continue;
        for (let i = 0; i <= g; i++) for (let j = 0; j <= g - i; j++) { const u = g ? i / g : 0, v = g ? j / g : 0, w = 1 - u - v; setze(A.x * w + B.x * u + C.x * v, A.y * w + B.y * u + C.y * v, A.z * w + B.z * u + C.z * v); }
      }
    }
  }
  // Steckt der Punkt in einer Krone oder einem Haus? luft = so viel Abstand dazu
  function drin(x, y, z, luft) {
    const cx = Math.floor(x / R), cz = Math.floor(z / R);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const l = gitter.get((cx + i) * 4096 + cz + j); if (!l) continue;
      for (const o of l) {
        const dx = x - o.x, dz = z - o.z; if (y > o.y + o.h + luft) continue;
        if (o.ding) { const r = o.r + luft * 0.6; if (dx * dx + dz * dz < r * r) return true; } else if (o.baum) { const r = o.r * klemme(1.45 - (y - o.y) / o.h, 0.3, 1) + luft; if (dx * dx + dz * dz < r * r) return true; } else if (Math.abs(dx * o.ux + dz * o.uz) < o.l + luft && Math.abs(dx * o.uz - dz * o.ux) < o.b + luft) return true;
      }
    }
    return false;
  }
  const q = {};
  // Darf hier eine Kamera stehen? (y = Höhe der Linse)
  function platzOk(x, y, z) {
    if (y < boden(x, z) + 0.9 || wasser(x, z) > 0) return false; strecke.abfrage(x, z, q); if (q.abstand < halb(q.s) + W.strasseLuft || !frei(x, z, W.luft)) return false;
    for (let i = 0; i < 5; i++) if (fels(x + (i === 1 ? 1.6 : i === 2 ? -1.6 : 0), z + (i === 3 ? 1.6 : i === 4 ? -1.6 : 0)) > y - 1.2) return false;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) if (belegt(x + i * 0.5, y + j * 0.5, z + k * 0.5)) return false; // (1 m ringsum nichts Gebautes)
    return !drin(x, y, z, W.luft);
  }
  // Freie Sicht von der Kamera zum Auto?
  function sichtFrei(kx, ky, kz, x, y, z) {
    const d = Math.hypot(x - kx, z - kz), n = Math.max(3, Math.ceil(d / 0.9)); if (d > W.weit) return false;
    for (let i = 1; i < n; i++) { const f = i / n; if (d * (1 - f) < 1.8) break; const px = kx + (x - kx) * f, py = ky + (y - ky) * f, pz = kz + (z - kz) * f; if (belegt(px, py + 0.35 * f, pz)) return false; /* (Gebautes: knapp über das Dach geschaut, eine Leitplanke darf vor den Rädern sein) */ if (i % 2 === 0 && (py < boden(px, pz) + 0.12 || fels(px, pz) > py || drin(px, py, pz, 0))) return false; }
    return true;
  }

  const o = {}; let leser = null, ende = 0, stellen = [], fluege = [];
  // Die Fahrt in Viertelsekunden (Ort, Tempo, in der Luft, gesetzt)
  function vorbereiten(l, bis) {
    if (!gebaut) baueGitter(); leser = l; ende = bis; stellen = []; fluege = []; const B = l.fahrt.reihen.bits, T = l.fahrt.takt; let ab = -1;
    for (let t = 0; t <= bis + 0.01; t += 0.25) { l.bei(t, o); const s = strecke.abfrage(o.x, o.z, q).s; stellen.push({ t, x: o.x, y: o.y + 0.7, z: o.z, s, tempo: o.tempo }); }
    for (let i = 0; i < l.fahrt.n && i / T <= bis; i++) { const luft = (B[i] & BIT.luft) !== 0; if (luft && ab < 0) ab = i / T; if (!luft && ab >= 0) { if (i / T - ab >= W.sprung.ab) fluege.push({ von: ab, bis: i / T }); ab = -1; } }
    schnitte = []; for (let i = 1; i < l.fahrt.n; i++) if (B[i] & BIT.schnitt) schnitte.push(i / T);
  }
  let schnitte = [];
  const stelle = (t) => stellen[klemme(Math.round(t * 4), 0, stellen.length - 1)];

  // --- Regie: nächste Einstellung ab der Zeit t (nr = laufende Nummer). Ergebnis: { art: 'tv' | 'heck' | 'vogel', von, bis, sprung }
  function plane(t, nr) {
    let lang = W.laenge[0] + (W.laenge[1] - W.laenge[0]) * fest(nr), sprung = null, art = nr % W.muster.length; art = W.muster[art];
    const f = fluege.find((x) => x.von > t - 0.3 && x.von < t + lang + W.sprung.vor);
    if (f) { if (f.von - W.sprung.vor > t + 2) { lang = f.von - W.sprung.vor - t; } else { sprung = f; art = 'tv'; lang = Math.max(3, f.bis + W.sprung.nach - t); } }
    let bis = Math.min(ende, t + lang); if (ende - bis < 1.8) bis = ende; const s = schnitte.find((x) => x > t + 0.2 && x < bis + 0.8); if (s !== undefined) bis = s; // (wurde das Auto zurückgesetzt: genau dort schneiden)
    if (bis === ende && ende - t < 9) art = 'tv';
    return { art, von: t, bis, sprung, nr };
  }
  // Suche nach einem Platz: Kandidaten beidseits der Strasse, dort wo das Auto in der Mitte der Einstellung ist. Als Liste, damit sie auf mehrere Bilder verteilt werden kann
  function suche(e) {
    const mitte = e.sprung ? e.sprung.von + (e.sprung.bis - e.sprung.von) * 0.6 : e.von + (e.bis - e.von) * (0.5 + 0.2 * fest(e.nr + 50)), m = stelle(mitte), a = stelle(mitte - 0.5), b = stelle(mitte + 0.5), l = Math.hypot(b.x - a.x, b.z - a.z), p = strecke.punktBei(klemme(m.s, 1, strecke.laenge - 1));
    const tx = l > 1 ? (b.x - a.x) / l : p.tx, tz = l > 1 ? (b.z - a.z) / l : p.tz, liste = [];
    for (const seite of [1, -1]) for (const [j, quer] of (e.sprung ? W.sprung.quer : W.quer).entries()) for (const [k, laengs] of (e.sprung ? W.sprung.laengs : W.laengs).entries()) for (const [h, hoch] of (e.sprung ? W.sprung.hoch : W.hoch).entries()) liste.push({ x: m.x + tx * laengs - tz * quer * seite, z: m.z + tz * laengs + tx * quer * seite, hoch, seite, wert: 0.35 * fest(e.nr * 7 + j * 3 + k + h * 5) + (seite === letzteSeite ? 0 : 0.5) - h * (e.sprung ? W.sprung.tief : 0.12) });
    const S = { e, liste, i: 0, best: null, fertig: false, geprueft: 0 }; return S;
  }
  let letzteSeite = 1;
  // einen Kandidaten prüfen
  function schritt(S) {
    if (S.fertig) return; const c = S.liste[S.i++]; if (S.i >= S.liste.length) S.fertig = true; if (!c || (S.best && S.best.wert > c.wert + 3.001)) return; c.y = boden(c.x, c.z) + c.hoch; if (!platzOk(c.x, c.y, c.z)) return; S.geprueft++;
    const { von, bis, sprung } = S.e; let n = 0, sicht = 0, nah = Infinity, fern = 0; const N = Math.min(14, Math.max(6, Math.round((bis - von) * 2.5)));
    for (let i = 0; i <= N; i++) { const t = von + (bis - von) * i / N, p = stelle(t), d = Math.hypot(p.x - c.x, p.z - c.z); n++; const p2 = stelle(t + 0.5), vor = i % 3 === 1 ? 1.7 : i % 3 === 2 ? -1.7 : 0, lang = Math.hypot(p2.x - p.x, p2.z - p.z) || 1; if (sichtFrei(c.x, c.y, c.z, p.x + (p2.x - p.x) / lang * vor, p.y, p.z + (p2.z - p.z) / lang * vor)) sicht++; /* (abwechselnd Mitte, Bug, Heck) */ else if (sprung && t > sprung.von - 0.3 && t < sprung.bis + 0.3) sicht -= 1; if (d < nah) nah = d; if (d > fern) fern = d; if (n - sicht > (N + 1) * (1 - W.sicht) + 0.5) return; }
    if (nah < W.nah || sicht / n < W.sicht) return; c.wert += 3 * sicht / n - Math.abs(nah - W.schoen) * 0.03 - Math.max(0, fern - 70) * 0.012; if (!S.best || c.wert > S.best.wert) S.best = c;
  }

  const blick = new THREE.Vector3(), ziel = new THREE.Vector3(), V = new THREE.Vector3(); let fov = 40;
  const S = {
    an: false, zeit: 0, faktor: 1, jetzt: null, naechste: null, sucht: null, platz: null, wahl: 'tv', ende: 0, schnitt: 0, plaetze: [], // plaetze: alle benutzten Kameraorte (Tests)
    platzOk, sichtFrei, drin, fluege: () => fluege, blick,
    start(l, bis) { vorbereiten(l, bis); S.an = true; S.zeit = 0; S.ende = bis; S.faktor = 1; S.plaetze.length = 0; S.schnitt = 0; S.ersatz = 'heck'; letzteSeite = 1; S.jetzt = null; S.naechste = null; bereite(0, 0); while (!S.sucht.fertig) schritt(S.sucht); schneide(); },
    stopp() { S.an = false; leser = null; stellen = []; S.sucht = null; },
    // Zeit weiter (Zeitlupe in der Luft, nur in der Fernsehregie). Ergebnis: vergangene Zeit in der Fahrt
    weiter(dt) {
      const Z = W.sprung, f = S.wahl === 'tv' && fluege.find((x) => S.zeit > x.von - 0.12 && S.zeit < x.bis + 0.15), soll = f ? Z.zeitlupe : 1; S.faktor += (soll - S.faktor) * (1 - Math.exp(-Z.weich * dt)); if (!f && S.faktor > 0.985) S.faktor = 1;
      const d = dt * S.faktor; S.zeit = Math.min(S.ende, S.zeit + d);
      if (S.zeit >= S.jetzt.bis && S.jetzt.bis < S.ende) { while (!S.sucht.fertig) schritt(S.sucht); schneide(); }
      const L = S.sucht; if (L) for (let i = 0; i < W.jeBild && !L.fertig; i++) schritt(L); // (die nächste Einstellung wird nebenbei gesucht)
      return d;
    },
    get fertig() { return S.zeit >= S.ende; },
    // Art der Einstellung, die gerade zu sehen ist: 'tv' oder ein Name aus js/kameras.js
    get art() { return S.wahl !== 'tv' ? S.wahl : S.platz ? 'tv' : S.ersatz; }, ersatz: 'heck',
    // Fernsehkamera führen: schwenkt dem Auto nach und zoomt (x, y, z, vx, vz = Auto). hart = gerade geschnitten
    kamera(dt, x, y, z, vx, vz, hart) {
      const P = S.platz, d0 = Math.hypot(x - P.x, y - P.y, z - P.z); ziel.set(x + vx * W.voraus, y + 0.65, z + vz * W.voraus); if (hart) blick.copy(ziel); else blick.lerp(ziel, 1 - Math.exp(-W.schwenk * dt));
      const soll = klemme(2 * Math.atan((S.jetzt.sprung ? W.sprung.bildHoch : W.bildHoch) / Math.max(3, d0)) * 180 / Math.PI, W.zoom[0], W.zoom[1]); fov = hart ? soll : fov + (soll - fov) * (1 - Math.exp(-W.zoomRate * dt));
      kamera.position.set(P.x, P.y, P.z); if (kamera.fov !== fov) { kamera.fov = fov; kamera.updateProjectionMatrix(); } kamera.up.set(0, 1, 0); kamera.lookAt(blick); S.abstand = d0;
    },
    abstand: 0,
    // Ist das Auto gerade im Bild? (Tests)
    imBild(x, y, z) { V.set(x, y, z).project(kamera); return V.z < 1 && Math.abs(V.x) < 1 && Math.abs(V.y) < 1; },
  };
  function bereite(t, nr) { S.naechste = plane(t, nr); S.sucht = suche(S.naechste); if (S.naechste.art !== 'tv') { S.sucht.fertig = true; } }
  function schneide() {
    const e = S.naechste, L = S.sucht; S.jetzt = e; S.platz = e.art === 'tv' && L.best ? L.best : null; if (S.platz) { letzteSeite = S.platz.seite; S.plaetze.push({ ...S.platz, von: e.von, bis: e.bis, sprung: !!e.sprung }); } else { S.ersatz = e.art === 'tv' ? (S.ersatz === 'heck' ? 'vogel' : 'heck') : e.art; S.plaetze.push({ art: S.ersatz, gewollt: e.art !== 'tv', von: e.von, bis: e.bis, sprung: !!e.sprung }); }
    S.schnitt++; if (e.bis < ende) bereite(e.bis, e.nr + 1); else S.sucht = null;
  }
  return S;
}
