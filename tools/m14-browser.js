// Hilfen für tools/m14-test.mjs und m14-messung.mjs (laufen im Browser): fahren mit festem Schaden, gezielte Crashs
import * as T from '/tools/testfahrer-browser.js';
import { ausProzent, heil, TEILE } from '/js/schaden.js';
const A = window.__alpineRally;
// Schaden für jeden Start festlegen (z = Zustand oder null, an = es darf neuer dazukommen); null, null = wieder wie im Spiel
let echt = null;
export function fest(z, an = false) { const S = A.schaden; if (!echt) echt = S.setze; S.setze = z === undefined ? echt : () => echt(z, an); }
export const zustand = (p) => (p ? ausProzent(p) : null);
// Ganze Etappe: { zeit, haenger, ziel, crashs, landungen, schaden }
export function etappe({ stil = 'mittel', schaden = null, an = false, wetter = 'trocken', crashs = false }) {
  A.wetterSetzen(wetter); fest(zustand(schaden), an); A.neustart(); // (neustart: der Fahrer plant schon mit dem Schaden)
  const Q = A.querungen; if (Q && Q.an) { Q.schritt = () => 0; Q.pruefe = () => 0; }
  const l = [], c = []; let n = A.flug.ereignis.landung, tr = 0;
  const r = T.fahreEtappe(A, stil, () => {
    if (A.flug.ereignis.landung !== n) { n = A.flug.ereignis.landung; l.push([Math.round(A.rennen.letztesS), +A.flug.letzteLandung.vSenk.toFixed(1), +A.flug.letzteLandung.verlust.toFixed(2)]); }
    if (crashs && A.schaden.treffer !== tr) { tr = A.schaden.treffer; const L = A.schaden.letzter; c.push([Math.round(A.rennen.letztesS), L.art, +L.kraft.toFixed(2), +L.vorne.toFixed(2), +(L.links + L.rechts).toFixed(2)]); }
  });
  const z = { ...A.schaden.z }; fest();
  return { zeit: r.zeit, ziel: r.ziel, haenger: r.haenger, aufpralle: r.aufpralle.length, landungen: l, crashs: c, schaden: Object.fromEntries(TEILE.map((t) => [t, z[t]])) };
}
export const mehrere = (l) => l.map((x) => ({ ...x, erg: etappe(x) }));
// Gezielter Aufprall: Baum, der frei steht, aus einer Richtung ('vorne', 'links', 'rechts', 'hinten') mit kmh. Ergebnis: Schaden danach
let freierBaum = null;
export function gegenBaum({ seite = 'vorne', kmh = 80 }) {
  fest(null, true); A.neustart(); A.rennen.zustand = 'laeuft'; const p = A.physik;
  if (!freierBaum) { const H = A.pflanzen.hindernisse, q = {}; freierBaum = H.filter((h) => !h.sperre && h.r < 0.5).find((h) => { A.strecke.abfrage(h.x, h.z, q); return q.abstand > 9 && q.abstand < 40 && H.every((g) => g === h || Math.hypot(g.x - h.x, g.z - h.z) > 7) && A.kollision.frei(h.x + 6, h.z, 3); }); }
  const h = freierBaum, w = { vorne: Math.PI / 2, hinten: -Math.PI / 2, links: 0, rechts: Math.PI }[seite], halb = (seite === 'vorne' || seite === 'hinten' ? A.CONFIG.kollision.autoLaenge : A.CONFIG.kollision.autoBreite) / 2;
  // das Auto steht links vom Baum (kleineres x) und fährt nach +x; w dreht es so, dass die gewünschte Seite zum Baum zeigt
  p.reset(h.x - h.r - halb - 0.25, h.z, w); p.vx = kmh / 3.6; for (let i = 0; i < 12; i++) A.physikSchritt(A.SCHRITT, { gas: 0, bremse: 0, lenkung: 0, handbremse: false });
  const z = { ...A.schaden.z }, L = A.schaden.letzter, r = { ...z, treffer: A.schaden.treffer, art: L.art, kraft: +L.kraft.toFixed(3) }; fest(); return r;
}
// Fahrt an die nächste Leitplanke im Winkel grad (0 = parallel): Tempoverlust, Motor-Strafe und Schaden
export function gegenPlanke({ s = null, grad = 20, kmh = 90 }) {
  fest(null, true); const q = {}, H = A.strassenrand.hindernisse.filter((h) => h.rand === 'planke'), i = H.findIndex((h, k) => k > 60 && k < H.length - 60 && (s === null || Math.abs(A.strecke.abfrage(h.x, h.z, q).s - s) < 3)), h = H[i]; A.strecke.abfrage(h.x, h.z, q);
  const p0 = A.strecke.punktBei(q.s), sd = Math.sign(q.seite), rx = -p0.tz * sd, rz = p0.tx * sd; A.neustart(); A.rennen.zustand = 'laeuft'; A.rennen.letztesS = q.s; A.rennen.naechsterCp = A.checkpoints.length; // (kein verpasster Checkpoint)
  const w = grad * Math.PI / 180, dx = p0.tx * Math.cos(w) + rx * Math.sin(w), dz = p0.tz * Math.cos(w) + rz * Math.sin(w), ab = A.CONFIG.kollision.autoLaenge / 2 * Math.sin(w) + A.CONFIG.kollision.autoBreite / 2 * Math.cos(w) + 0.5;
  A.physik.reset(h.x - rx * ab, h.z - rz * ab, Math.atan2(dx, dz)); A.physik.vx = dx * kmh / 3.6; A.physik.vz = dz * kmh / 3.6; const strafen = A.wand.strafen;
  for (let k = 0; k < 40; k++) A.physikSchritt(A.SCHRITT, { gas: 0, bremse: 0, lenkung: 0, handbremse: false });
  const r = { ...A.schaden.z, seite: sd > 0 ? 'rechts' : 'links', strafen: A.wand.strafen - strafen, treffer: A.schaden.treffer, nach: Math.round(A.physik.tempo * 3.6) }; fest(); return r;
}

// Einzelwerte bei diesem Schaden: Höchsttempo auf ebener Asphaltstrasse, Bremsweg, Ziehen (Meter Abweichung nach 2 s ohne Lenken), Stand ohne Lenken
export function einzeln({ schaden = null, wetter = 'trocken' }) {
  A.wetterSetzen(wetter); fest(zustand(schaden)); A.neustart(); const p = A.physik, g = A.getriebe, S = A.schaden, W = S.W, u = A.wetter.boden('asphalt'), k = S.kaputt, e = { gas: 1, bremse: 0, lenkung: 0, handbremse: false };
  // (dieselben Eingaben und Faktoren wie main.js, aber endlos geradeaus auf ebenem Boden)
  const schritt = (x) => { const m = g.schritt(A.SCHRITT, x, p.vVor, p.tempo, u.schub ?? u.grip, 'asphalt'); if (k) m.beschl *= S.antrieb(p.tempo, 0); p.schritt(A.SCHRITT, { ...x, lenkung: x.lenkung + (k ? S.ziehen(p.vVor) : 0) }, { grip: u.grip * (k ? S.haltJetzt(false) : 1), rollen: u.rollen + (k ? S.bremst(p.vVor, 0) : 0), rollenTempo: u.rollenTempo, steigung: 0, rueckwaerts: 1, heck: 1, stabilitaet: 1, geradeaus: 1, rueckwaertsMax: 1, belag: 'asphalt', bremsen: (u.bremsen ?? 1) * (k ? W.bremsen : 1), rollenQuadrat: 0 }, m); };
  p.reset(0, 0, 0); g.reset(); let l = 0; for (let i = 0; i < 120 * 90; i++) { e.lenkung = Math.max(-1, Math.min(1, (p.x * 0.02 + p.richtung) * 2)); schritt(e); l = Math.max(l, p.tempo); } const vmax = p.tempo * 3.6;
  p.reset(0, 0, 0); g.reset(); p.vz = 100 / 3.6; p.vVor = p.vz; e.gas = 0; e.bremse = 1; e.lenkung = 0; for (let i = 0; i < 120 * 15 && p.vVor > 0.6; i++) schritt(e); const weg = Math.hypot(p.x, p.z);
  p.reset(0, 0, 0); g.reset(); p.vz = 100 / 3.6; p.vVor = p.vz; e.gas = 0.4; e.bremse = 0; for (let i = 0; i < 240; i++) schritt(e); const zieht = -p.x;
  p.reset(0, 0, 0); g.reset(); e.gas = 0; for (let i = 0; i < 240; i++) schritt(e); const steht = p.lenkwinkel === 0 && p.tempo === 0; fest(); return { vmax: +vmax.toFixed(1), bremsweg: +weg.toFixed(1), zieht: +zieht.toFixed(2), steht };
}
// Anfahren aus dem Stand an der steilsten Stelle der Strecke (und an den nächsten fünf): Meter nach 8 s
export function anfahren({ schaden, wetter }) {
  A.wetterSetzen(wetter); const s = A.strecke, st = []; for (let i = Math.ceil(s.startS) + 30; i < s.zielS - 90; i += 5) st.push([(s.py[i + 12] - s.py[i]) / 12, i]); st.sort((a, b) => b[0] - a[0]); const orte = []; for (const x of st) if (orte.length < 6 && orte.every((o) => Math.abs(o[1] - x[1]) > 60)) orte.push(x);
  fest(zustand(schaden)); const Q = A.querungen; if (Q && Q.an) Q.schritt = () => 0; const r = orte.map(([q, i]) => { A.neustart(); A.setzeAuf(i); A.rennen.zustand = 'laeuft'; A.rennen.letztesS = i; A.rennen.naechsterCp = A.checkpoints.length; let idx = i; for (let n = 0; n < 960; n++) { const v = Math.round(A.rennen.letztesS) + 8, d = Math.atan2(s.px[v] - A.physik.x, s.pz[v] - A.physik.z) - A.physik.richtung; A.physikSchritt(A.SCHRITT, { gas: 1, bremse: 0, lenkung: Math.max(-1, Math.min(1, -2.5 * Math.atan2(Math.sin(d), Math.cos(d)))), handbremse: false }); } idx = A.rennen.letztesS; return [Math.round(q * 1000) / 10, Math.round(idx - i)]; }); fest(); return r;
}
