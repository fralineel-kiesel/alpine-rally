// Klänge der Sierra Seca (M16b), Teil des Klangwerks (js/audio.js): Musik vom Dorffest (nur in der Nähe zu hören), Tierlaute, Rufe, Dampflok.
// Alles im Code gerechnet, keine Dateien. Die Puffer entstehen erst, wenn man in die Nähe kommt, in kleinen Häppchen je Bild (nie ein Ruckler).
// Gebaut wird das nur auf Strecken mit "dorf", "hindernisse" oder "zug" in der Streckendatei. Stärken: CONFIG.audio.sierra.
import { CONFIG } from './config.js';
import { zufall } from './util.js';

const PI2 = Math.PI * 2, hz = (n) => 440 * 2 ** ((n - 69) / 12);

// --- Rezepte: jedes ist { dauer, teile: [f(aus, rate)] } – jeder Teil rechnet ein Stück und zählt es dazu ---------------------------------
// Festmusik: acht Takte Rumba (Am G F E), Gitarre geschlagen, Bass, Händeklatschen, eine Trompete. Läuft in der Schleife
const SCHLAG = 60 / 116;
function musik() {
  const N = 32, dauer = N * SCHLAG, teile = [], rnd = zufall(77), AK = [[45, 52, 57, 60, 64], [45, 52, 57, 60, 64], [43, 50, 55, 59, 67], [43, 50, 55, 59, 67], [41, 53, 57, 60, 65], [41, 53, 57, 60, 65], [40, 52, 56, 59, 64], [40, 52, 56, 59, 68]];
  const dazu = (aus, i, v) => { aus[i % aus.length] += v; }; // (was über das Ende klingt, klingt am Anfang weiter)
  // gezupfte Saite: Rauschen in einer kurzen Schleife, die immer dumpfer wird
  const saite = (t, n, laut, lang) => (aus, r) => { const L = Math.max(2, Math.round(r / hz(n))), p = new Float32Array(L), ab = Math.round(t * r), M = Math.round(lang * r); let x = 0; for (let i = 0; i < L; i++) { x += ((rnd() * 2 - 1) - x) * 0.55; p[i] = x; } let v = 0; for (let i = 0; i < M; i++) { const k = i % L, w = p[k]; p[k] = (w + v) * 0.4975; v = w; dazu(aus, ab + i, w * laut * Math.min(1, (M - i) / (r * 0.04))); } };
  const klatsch = (t, laut) => (aus, r) => { const ab = Math.round(t * r); let a = 0, b = 0; for (let i = 0; i < r * 0.07; i++) { const n = rnd() * 2 - 1; a += (n - a) * 0.6; b += (a - b) * 0.18; dazu(aus, ab + i, (a - b) * laut * Math.exp(-i / (r * 0.011))); } };
  const trompete = (t, d, n) => (aus, r) => { const ab = Math.round(t * r), M = Math.round(d * r), f = hz(n); let ph = 0; for (let i = 0; i < M; i++) { const s = i / r, an = Math.min(1, s / 0.035), ab2 = Math.min(1, (d - s) / 0.05); ph += PI2 * f * (1 + 0.006 * Math.sin(PI2 * 5.6 * s) * Math.min(1, s / 0.25) - 0.03 * Math.exp(-s / 0.02)) / r; const h = 0.35 + 0.5 * an * Math.exp(-s * 0.8); dazu(aus, ab + i, an * ab2 * 0.13 * (Math.sin(ph) + h * Math.sin(2 * ph) + h * 0.8 * Math.sin(3 * ph) + h * h * 0.7 * Math.sin(4 * ph) + h * h * 0.4 * Math.sin(5 * ph))); } };
  for (let t = 0; t < 8; t++) { const A = AK[t]; for (const [k, laut, runter] of [[0, 1, 1], [1, 0.55, 0], [1.5, 0.7, 1], [2, 0.5, 0], [2.5, 0.95, 1], [3, 0.55, 0], [3.5, 0.75, 1]]) A.slice(1).forEach((n, i, l) => teile.push(saite((t * 4 + k) * SCHLAG + (runter ? i : l.length - 1 - i) * 0.011, n, 0.2 * laut, k === 0 ? 0.55 : 0.28)));
    for (const [k, n] of [[0, 0], [1.5, 0], [2.5, 7], [3, 0]]) teile.push(saite((t * 4 + k) * SCHLAG, A[0] + n, 0.5, 0.42)); for (const [k, l] of [[1, 0.8], [1.5, 0.4], [2.5, 0.5], [3, 0.85], [3.5, 0.4]]) teile.push(klatsch((t * 4 + k) * SCHLAG + rnd() * 0.012, l), klatsch((t * 4 + k) * SCHLAG + 0.014 + rnd() * 0.012, l * 0.6)); }
  for (const [b, d, n] of [[0, 1, 69], [1, 0.5, 71], [1.5, 0.5, 72], [2, 1.8, 76], [4, 0.5, 76], [4.5, 0.5, 77], [5, 0.5, 76], [5.5, 0.5, 74], [6, 1.8, 72], [8, 1, 74], [9, 0.5, 72], [9.5, 0.5, 71], [10, 1.8, 74], [12, 0.5, 74], [12.5, 0.5, 76], [13, 0.5, 74], [13.5, 0.5, 72], [14, 1.8, 71], [16, 1, 72], [17, 0.5, 74], [17.5, 0.5, 72], [18, 1.8, 69], [20, 0.5, 69], [20.5, 0.5, 72], [21, 1, 77], [22, 1.8, 76], [24, 0.5, 77], [24.5, 0.5, 76], [25, 0.5, 74], [25.5, 0.5, 72], [26, 1, 71], [27, 0.9, 68], [28, 1, 71], [29, 0.5, 72], [29.5, 0.5, 71], [30, 1.7, 76]]) teile.push(trompete(b * SCHLAG, d * SCHLAG, n));
  return { dauer, teile, schleife: true };
}
// Stimme aus einem rauen Ton und zwei, drei Formanten: ton(t) = Tonhöhe, laut(t) = Lautstärke, f = [[Hz, Güte, Stärke]], hauch = Anteil Luft
function stimme(dauer, ton, laut, f, hauch = 0.12, seed = 5) {
  return { dauer, teile: [(aus, r) => { const rnd = zufall(seed), F = f.map(([h, q]) => { const w = PI2 * h / r, a = Math.sin(w) / (2 * q); return { b: a / (1 + a), a1: -2 * Math.cos(w) / (1 + a), a2: (1 - a) / (1 + a), x1: 0, x2: 0, y1: 0, y2: 0 }; }); let ph = 0;
    for (let i = 0; i < aus.length; i++) { const t = i / r; ph += ton(t) / r; const s = 1 - 2 * (ph % 1), x = (s * (1 - hauch) + (rnd() * 2 - 1) * hauch) * laut(t); let y = x * 0.12; for (let k = 0; k < F.length; k++) { const g = F[k], o = g.b * (x - g.x2) - g.a1 * g.y1 - g.a2 * g.y2; g.x2 = g.x1; g.x1 = x; g.y2 = g.y1; g.y1 = o; y += o * f[k][2]; } aus[i] += y; } }] };
}
const huelle = (t, an, d, aus) => Math.max(0, Math.min(1, t / an, (d - t) / aus));
export const REZEPTE = {
  musik,
  // Ziege: hohes, schnell zitterndes Meckern
  ziegen: () => stimme(0.75, (t) => (430 - 60 * t) * (1 + 0.05 * Math.sin(PI2 * 13 * t)), (t) => huelle(t, 0.03, 0.75, 0.15) * (0.45 + 0.55 * Math.max(0, Math.sin(PI2 * 13 * t))), [[900, 5, 1.6], [1900, 6, 1.1], [3000, 6, 0.4]], 0.16, 11),
  // Schaf: tiefer und breiter
  schafe: () => stimme(1.0, (t) => (255 - 45 * t) * (1 + 0.04 * Math.sin(PI2 * 7.5 * t)), (t) => huelle(t, 0.06, 1, 0.25) * (0.55 + 0.45 * Math.sin(PI2 * 7.5 * t)), [[620, 5, 1.7], [1250, 6, 1.0], [2500, 5, 0.3]], 0.14, 12),
  // Esel: I (hoch, eingezogen) – A (tief, ausgestossen), dreimal, dann langsamer
  esel: () => stimme(2.5, (t) => { const k = t % 0.83; return k < 0.36 ? 560 + 260 * Math.sin(k / 0.36 * Math.PI) : 235 - 60 * (k - 0.36); }, (t) => { const k = t % 0.83, m = Math.exp(-Math.floor(t / 0.83) * 0.25); return m * (k < 0.36 ? 0.55 * huelle(k, 0.05, 0.36, 0.08) : huelle(k - 0.36, 0.04, 0.45, 0.16)) * (0.8 + 0.2 * Math.sin(PI2 * 27 * t)); }, [[700, 4, 1.6], [1400, 5, 1.0], [2800, 5, 0.5]], 0.2, 13),
  // Stier: zwei Luftstösse durch die Nase, darunter ein tiefes Brummen
  stiere: () => { const b = stimme(1.5, (t) => 92 + 26 * Math.sin(Math.min(1, t / 1.2) * Math.PI), (t) => (t < 0.5 ? 0 : huelle(t - 0.5, 0.12, 1, 0.3)), [[260, 4, 1.8], [560, 5, 0.9]], 0.08, 14); b.teile.push((aus, r) => { const rnd = zufall(15); let a = 0, c = 0; for (let i = 0; i < r * 0.62; i++) { const t = i / r, k = t % 0.31, n = rnd() * 2 - 1; a += (n - a) * 0.35; c += (a - c) * 0.08; aus[i] += (a - c) * 2.2 * huelle(k, 0.02, 0.27, 0.18); } }); return b; },
  // Rufe: „¡Eh!“ und „¡Olé!“ (zwei Vokale)
  leute: () => { const e = stimme(0.4, (t) => 250 + 60 * Math.sin(t / 0.4 * Math.PI), (t) => huelle(t, 0.02, 0.38, 0.12), [[520, 7, 1.5], [1850, 8, 1.1], [2600, 8, 0.4]], 0.1, 16), o = stimme(0.95, (t) => (t < 0.32 ? 205 : 265 - 60 * (t - 0.32)), (t) => (t < 0.32 ? 0.8 * huelle(t, 0.03, 0.34, 0.05) : huelle(t - 0.3, 0.04, 0.62, 0.25)), [[480, 6, 1.6], [1750, 7, 0.9]], 0.1, 17); return { dauer: 1.3, teile: [(aus, r) => { const a = new Float32Array(Math.round(0.4 * r)), b = new Float32Array(Math.round(0.95 * r)); e.teile[0](a, r); o.teile[0](b, r); a.forEach((v, i) => { aus[i] += v * 0.8; }); b.forEach((v, i) => { const j = i + Math.round(0.3 * r); if (j < aus.length) aus[j] += v; }); }] }; },
  // Dampfpfeife: drei Töne mit Luft
  pfiff: () => ({ dauer: 1.9, teile: [(aus, r) => { const rnd = zufall(18); let a = 0; for (let i = 0; i < aus.length; i++) { const t = i / r, g = huelle(t, 0.06, 1.9, 0.5) * (t > 0.42 && t < 0.52 ? 0.25 : 1), b = 1 - 0.05 * Math.exp(-t / 0.07); a += ((rnd() * 2 - 1) - a) * 0.5; aus[i] += g * (0.3 * Math.sin(PI2 * 466 * b * t) + 0.28 * Math.sin(PI2 * 554 * b * t) + 0.24 * Math.sin(PI2 * 698 * b * t) + a * 0.12); } }] }),
  // Dampfstösse: vier Schläge, läuft in der Schleife
  stampfen: () => ({ dauer: 1.4, schleife: true, teile: [(aus, r) => { const rnd = zufall(19); let a = 0, b = 0; for (let i = 0; i < aus.length; i++) { const k = (i / r) % 0.35, st = [1, 0.7, 0.85, 0.65][Math.floor(i / r / 0.35) % 4]; a += ((rnd() * 2 - 1) - a) * 0.3; b += (a - b) * 0.05; aus[i] += (a - b) * st * Math.exp(-k / 0.075) * Math.min(1, k / 0.008); } }] }),
};
// Ein Rezept auf einmal rechnen (Tests, Ton-Labor)
export function rechne(name, rate) { const R = REZEPTE[name](), aus = new Float32Array(Math.round(R.dauer * rate)); for (const t of R.teile) t(aus, rate); return aus; }

export function baueSierraTon({ ctx, ziel, gain, filter, merke, orte }) {
  const P = CONFIG.audio.sierra, rate = Math.max(8000, Math.round(ctx.sampleRate / 3)), fertig = {}, warte = [], z = { hx: 0, hz: 0, yaw: 0, an: false };
  let arbeit = null; const bestelle = (n) => { if (!fertig[n] && !(arbeit && arbeit.n === n) && !warte.includes(n)) warte.push(n); };
  // Puffer in Häppchen rechnen (höchstens P.zeit Millisekunden je Bild)
  function rechneWeiter() {
    if (!arbeit) { if (!warte.length) return; const n = warte.shift(), R = REZEPTE[n](); arbeit = { n, R, i: 0, aus: new Float32Array(Math.round(R.dauer * rate)) }; }
    const t0 = performance.now(), A = arbeit; while (A.i < A.R.teile.length && performance.now() - t0 < P.zeit) A.R.teile[A.i++](A.aus, rate);
    if (A.i < A.R.teile.length) return; let m = 1e-6; for (let i = 0; i < A.aus.length; i++) m = Math.max(m, Math.abs(A.aus[i])); const b = ctx.createBuffer(1, A.aus.length, rate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = A.aus[i] / m * 0.9; fertig[A.n] = b; arbeit = null;
  }
  // Dauerklang an einem Ort (Musik, Dampflok): Pegel und Seite folgen dem Hörer; weit weg ganz aus
  const raum = { g: 0, pan: 0, lp: 0 };
  function hoere(x, y, R) { const dx = x - z.hx, dz = y - z.hz, d = Math.sqrt(dx * dx + dz * dz), u = Math.max(0, 1 - d / R.weit), w = Math.atan2(dx, dz) - z.yaw; raum.g = R.pegel * u * u * (R.nah / (R.nah + Math.max(0, d - R.nah) * 0.35)); raum.pan = -Math.sin(w) * Math.min(1, d / 12) * 0.75; raum.lp = 900 + 7000 * u * u; return d; }
  const dauer = {}; function dauerKlang(name, x, y, R, mal = 1) {
    const d = hoere(x, y, R), an = z.an && d < R.weit; if (d < R.weit * 2.2) bestelle(name); let D = dauer[name]; if (!D && (!an || !fertig[name])) return;
    if (!D) { const p = ctx.createStereoPanner(); p.connect(ziel); const f = filter('lowpass', 4000, 0.7, p), g = gain(0, f), q = ctx.createBufferSource(); q.buffer = fertig[name]; q.loop = true; q.connect(g); q.start(); D = dauer[name] = { q, g: g.gain, p: p.pan, f: f.frequency, wert: 0, pan: 9 }; merke(`sierra-${name}`, 1); }
    const w = an ? raum.g * mal : 0; if (Math.abs(w - D.wert) > 0.002 + D.wert * 0.01 || (w === 0 && D.wert)) { D.wert = w; D.g.setTargetAtTime(w, ctx.currentTime, 0.08); D.f.setTargetAtTime(raum.lp, ctx.currentTime, 0.1); } if (Math.abs(raum.pan - D.pan) > 0.03) { D.pan = raum.pan; D.p.setTargetAtTime(raum.pan, ctx.currentTime, 0.06); }
  }
  return {
    fertig, dauer, zustand: z, bestelle,
    // Jedes Bild: h = Zustand des Klangwerks (Hörer hx, hz, hyaw, modus)
    bild(h) {
      z.an = h.modus === 'rennen' || h.modus === 'countdown' || h.modus === 'ziel' || h.modus === 'pause'; if (Number.isFinite(h.hx)) { z.hx = h.hx; z.hz = h.hz; z.yaw = h.hyaw || 0; }
      if (!z.an && !dauer.musik && !dauer.stampfen) return; rechneWeiter(); const M = orte.musik; if (M) dauerKlang('musik', M.x, M.z, P.musik);
      const Z = orte.zug; if (Z && Z.da) dauerKlang('stampfen', Z.x, Z.z, P.zug); else if (dauer.stampfen && dauer.stampfen.wert) { dauer.stampfen.wert = 0; dauer.stampfen.g.setTargetAtTime(0, ctx.currentTime, 0.1); }
    },
    // einmaliger Laut an einem Ort (Tier, Ruf, Pfiff); staerke 0..1, tempo = Tonhöhe
    laut(art, x, y, staerke = 1, tempo = 1) {
      const R = P[art] || P.tier; if (!fertig[art]) { bestelle(art); return false; } hoere(x, y, R); const g0 = raum.g * staerke; if (!z.an || g0 < 0.002) return false;
      const q = ctx.createBufferSource(), p = ctx.createStereoPanner(), g = gain(g0, p); q.buffer = fertig[art]; q.playbackRate.value = tempo; p.pan.value = raum.pan; p.connect(ziel); const f = filter('lowpass', raum.lp, 0.7, g); q.connect(f); q.start(); q.onended = () => { q.disconnect(); f.disconnect(); g.disconnect(); p.disconnect(); }; merke(`sierra-${art}`, g0); return true;
    },
  };
}
