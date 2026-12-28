// Fahrten klein packen (M15): Aus den Zahlenreihen einer Aufzeichnung (js/aufnahme.js) wird ein kurzer Text und zurück. Reine Rechnung.
//  - Jede Reihe besteht aus ganzen Zahlen (Wert geteilt durch die Stufe aus REIHEN). Gespeichert wird nur, wie weit der Wert neben der Vorhersage liegt
//    (gleichmässig weiter wie zuletzt), das sind meistens winzige Zahlen. Ein arithmetischer Kodierer lernt mit, welche Zahlen häufig sind.
//  - Der Text besteht aus Zeichen, die überall gehen (Base64). Stufen und Reihenfolge nie ändern: Alte Geister wären sonst unlesbar (neue Fassung = FASSUNG hochzählen).
export const FASSUNG = 1;
// Name, Stufe, Vorhersage (1 = wie eben, 2 = gleichmässig weiter), grösster erlaubter Betrag des Werts
export const REIHEN = [
  ['x', 0.01, 2, 20000], ['z', 0.01, 2, 20000], ['y', 0.01, 2, 5000],   // Ort und Höhe (m)
  ['w', 0.002, 2, 4000],                                               // Blickrichtung (rad, läuft weiter statt bei einer Umdrehung zu springen)
  ['nx', 0.004, 1, 3.2], ['nz', 0.004, 1, 3.2],                        // Neigung längs und quer (rad)
  ['lenk', 0.02, 1, 2], ['dz', 40, 1, 20000],                          // Lenkeinschlag (rad), Drehzahl
  ['gas', 1 / 7, 1, 1], ['lade', 1 / 15, 1, 4], ['gang', 1, 1, 9], ['bits', 1, 1, 63], // Gas, Ladedruck, Gang, Schalter (BIT)
];
export const BIT = { bremse: 1, hand: 2, rueck: 4, luft: 8, schnitt: 16, schaltet: 32 }; // schnitt = das Auto wurde hierher gesetzt (nicht gefahren)

const KLASSEN = 25; // so viele Bits hat die grösste Abweichung
// Lernende Wahrscheinlichkeiten je Reihe: Grösse (nach der letzten Grösse), Vorzeichen, oberste Bits
const neueLage = () => ({ klasse: new Uint16Array(4 * 32).fill(2048), zeichen: new Uint16Array(3).fill(2048), oben: new Uint16Array(KLASSEN * 4).fill(2048), vorK: 0, vorZ: 0 });

function Schreiber() {
  let a = 0, b = 0xffffffff; const aus = [];
  return {
    bit(p, i, w) {
      const m = (a + Math.floor((b - a) / 4096) * p[i]) >>> 0;
      if (w) { b = m; p[i] += (4096 - p[i]) >> 5; } else { a = (m + 1) >>> 0; p[i] -= p[i] >> 5; }
      while (((a ^ b) & 0xff000000) === 0) { aus.push(b >>> 24); a = (a << 8) >>> 0; b = ((b << 8) | 255) >>> 0; }
    },
    fertig() { for (let k = 0; k < 4; k++) { aus.push(a >>> 24); a = (a << 8) >>> 0; } return aus; },
  };
}
function Leser(daten) {
  let a = 0, b = 0xffffffff, x = 0, n = 0; const byte = () => (n < daten.length ? daten[n++] : (n++, 0)); for (let k = 0; k < 4; k++) x = ((x << 8) | byte()) >>> 0;
  return {
    bit(p, i) {
      const m = (a + Math.floor((b - a) / 4096) * p[i]) >>> 0, w = x <= m ? 1 : 0;
      if (w) { b = m; p[i] += (4096 - p[i]) >> 5; } else { a = (m + 1) >>> 0; p[i] -= p[i] >> 5; }
      while (((a ^ b) & 0xff000000) === 0) { a = (a << 8) >>> 0; b = ((b << 8) | 255) >>> 0; x = ((x << 8) | byte()) >>> 0; }
      return w;
    },
    get zuviel() { return n > daten.length + 8; }, // über das Ende hinaus gelesen = kaputt
  };
}
const HALB = new Uint16Array(1);
// Eine Zahl (Abweichung r); C.bit schreibt oder liest
function schreibeZahl(C, L, r) {
  const g = Math.abs(r), k = g ? 32 - Math.clz32(g) : 0, z0 = Math.min(3, L.vorK) * 32; let kn = 1;
  for (let i = 4; i >= 0; i--) { const w = k >> i & 1; C.bit(L.klasse, z0 + kn, w); kn = kn * 2 + w; }
  L.vorK = k; if (!k) return;
  C.bit(L.zeichen, L.vorZ, r < 0 ? 1 : 0); L.vorZ = r < 0 ? 1 : 2;
  for (let i = k - 2, o = 0, kt = 1; i >= 0; i--, o++) { const w = g >> i & 1; if (o < 2) { C.bit(L.oben, (k - 1) * 4 + (o ? 2 + kt % 2 : 1), w); kt = kt * 2 + w; } else { HALB[0] = 2048; C.bit(HALB, 0, w); } }
}
function leseZahl(C, L) {
  const z0 = Math.min(3, L.vorK) * 32; let kn = 1; for (let i = 0; i < 5; i++) kn = kn * 2 + C.bit(L.klasse, z0 + kn);
  const k = kn - 32; if (k > KLASSEN) return NaN; L.vorK = k; if (!k) return 0;
  const minus = C.bit(L.zeichen, L.vorZ); L.vorZ = minus ? 1 : 2; let g = 1;
  for (let i = k - 2, o = 0, kt = 1; i >= 0; i--, o++) { let w; if (o < 2) { w = C.bit(L.oben, (k - 1) * 4 + (o ? 2 + kt % 2 : 1)); kt = kt * 2 + w; } else { HALB[0] = 2048; w = C.bit(HALB, 0); } g = g * 2 + w; }
  return minus ? -g : g;
}
const vorhersage = (R, i, art) => (i === 0 ? 0 : art === 2 && i > 1 ? 2 * R[i - 1] - R[i - 2] : R[i - 1]);

// reihen = { x: Int32Array, ... }, n = Anzahl Stellen -> Text
export function packe(reihen, n) {
  const C = Schreiber(), L = REIHEN.map(neueLage);
  for (let i = 0; i < n; i++) REIHEN.forEach(([name, , art], k) => schreibeZahl(C, L[k], reihen[name][i] - vorhersage(reihen[name], i, art)));
  const b = C.fertig(); let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.slice(i, i + 4096)); return btoa(s);
}
// Text -> Reihen oder null (kaputt, zu lang, ein Wert ausserhalb des Erlaubten)
export function entpacke(text, n) {
  let roh; try { roh = atob(text); } catch { return null; }
  const d = new Uint8Array(roh.length); for (let i = 0; i < d.length; i++) d[i] = roh.charCodeAt(i);
  const C = Leser(d), L = REIHEN.map(neueLage), aus = {}; for (const [name] of REIHEN) aus[name] = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < REIHEN.length; k++) { const [name, stufe, art, max] = REIHEN[k], R = aus[name], w = vorhersage(R, i, art) + leseZahl(C, L[k]); if (!(Math.abs(w) * stufe <= max + stufe)) return null; R[i] = w; }
    if (C.zuviel) return null;
  }
  return aus;
}
