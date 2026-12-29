// Ton des Wetters (M13c): Regenrauschen, Prasseln auf dem Dach (nur im Cockpit), nasses Zischen der Reifen, Platschen, Donner,
// Scheibenwischer, Sturm. Teil des Klangwerks (js/audio.js), benutzt dessen Rausch-Puffer. Knoten entstehen erst beim ersten Regen;
// trocken läuft davon nichts. Alles geht durch die vorhandenen Schienen, LAUTSTÄRKE wirkt wie überall. Schrauben: CONFIG.wetter.ton.
import { CONFIG } from './config.js';

export function baueWetterTon({ ctx, puffer, gain, filter, fahrzeug, umgebung, rnd }) {
  const T = CONFIG.wetter.ton; let K = null;
  const schleife = (buf, ziel, versatz, tempo = 1) => { const q = ctx.createBufferSource(); q.buffer = buf; q.loop = true; q.playbackRate.value = tempo; q.connect(ziel); q.start(0, versatz % buf.duration); return q; };
  // Schicht: Rauschen -> untere Grenze -> obere Grenze -> Pegel; setzen nur, wenn sich etwas ändert (kein Garbage)
  const zahl = (param, wert) => ({ param, wert });
  const setze = (z, w, zeit = 0.15) => { if (Math.abs(w - z.wert) < 0.0005 + Math.abs(z.wert) * 0.01) return; z.wert = w; z.param.setTargetAtTime(w, ctx.currentTime, zeit); };
  function baue() {
    const r = gain(0, umgebung), rl = filter('lowpass', T.rauschen.hell[0], 0.4, r), rh = filter('highpass', T.rauschen.tief, 0.4, rl); schleife(puffer.rauschen, rh, 0.6);
    const p = gain(0, umgebung), pb = filter('bandpass', T.prasseln.mitte, 0.8, p); schleife(puffer.kies, pb, 0.4, T.prasseln.tempo); schleife(puffer.kies, pb, 1.1, T.prasseln.tempo * 0.73);
    const n = gain(0, fahrzeug), nb = filter('bandpass', T.rollen.mitte, 0.5, n); schleife(puffer.rauschen, nb, 1.3);
    const w = gain(0, umgebung), wb = filter('bandpass', T.sturm.hz[0], T.sturm.q, w); schleife(puffer.rauschen, wb, 0.9, 0.8);
    const h = gain(0, umgebung), hb = filter('highpass', 2600, 0.5, h); schleife(puffer.rauschen, hb, 0.2, 0.9);
    K = { sturm: zahl(w.gain, 0), heul: zahl(wb.frequency, T.sturm.hz[0]), zisch: zahl(h.gain, 0), rausch: zahl(r.gain, 0), hell: zahl(rl.frequency, T.rauschen.hell[0]), prassel: zahl(p.gain, 0), roll: zahl(n.gain, 0) };
  }
  // einmaliger Rausch-Stoss: Filter fällt von..bis, Pegel klingt ab
  function stoss(ziel, art, hz, dauer, pegel, wann = 0, anstieg = 0.004, q = 0.6) {
    if (!puffer.rauschen || !(pegel > 0)) return;
    const t = ctx.currentTime + wann, s = ctx.createBufferSource(), g = gain(0, ziel), f = filter(art, hz[0], q, g); s.buffer = puffer.rauschen; s.loop = true;
    f.frequency.setValueAtTime(hz[0], t); f.frequency.exponentialRampToValueAtTime(hz[1], t + dauer);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pegel, t + anstieg); g.gain.setTargetAtTime(0, t + anstieg, dauer / 3.5);
    s.connect(f); s.start(t, rnd() * 1.5); s.stop(t + dauer * 1.6 + anstieg); s.onended = () => { g.disconnect(); f.disconnect(); };
  }
  return {
    get knoten() { return K; }, // (Tests)
    bild(z) {
      const an = z.modus === 'rennen' || z.modus === 'countdown' || z.modus === 'ziel' || z.modus === 'pause';
      if (!K) { if (!(z.regen || z.sturm) || !an || !puffer.rauschen || !puffer.kies) return; baue(); }
      const nass = an && z.regen, faehrt = nass && (z.modus === 'rennen' || z.modus === 'ziel') && !z.inLuft;
      setze(K.rausch, nass ? (z.innen ? T.rauschen.innen : T.rauschen.aussen) : 0); setze(K.hell, T.rauschen.hell[z.innen ? 1 : 0]);
      const st = an && z.sturm ? 1 : 0, b = z.boe || 0, X = z.sand ? T.sandsturm : T.sturm; setze(K.sturm, st * (z.innen ? X.innen : X.aussen) * (X.ruhig + (1 - X.ruhig) * b), 0.4); setze(K.heul, X.hz[0] + (X.hz[1] - X.hz[0]) * b, 0.5); setze(K.zisch, st * X.zischen * (z.innen ? 0.4 : 1) * (0.5 + 0.5 * b), 0.3);
      setze(K.prassel, nass && z.innen ? T.prasseln.innen : 0);
      setze(K.roll, faehrt ? T.rollen.pegel * (T.rollen.belaege[z.untergrund] || 0) * Math.min(1.2, z.tempo / T.rollen.bezug) ** 1.5 * (z.innen ? 0.7 : 1) : 0, 0.08);
    },
    wischer() { const W = T.wischer; stoss(fahrzeug, 'bandpass', W.hz, W.dauer, W.pegel, 0, W.dauer * 0.35, 2.5); },
    donner(st = 1) { // erst ein dumpfer Schlag, dann langes Rollen in Wellen
      const D = T.donner; stoss(umgebung, 'lowpass', D.hell, D.dauer * 0.4, D.pegel * st, 0, 0.05, 0.5);
      for (let i = 0; i < 4; i++) stoss(umgebung, 'lowpass', [D.hell[0] * (0.7 - i * 0.1), D.hell[1]], D.dauer * (0.5 + i * 0.12), D.pegel * st * (0.75 - i * 0.14), 0.25 + i * (0.35 + rnd() * 0.3), 0.18, 0.5);
    },
    pfuetze(st) { const P = T.platsch; stoss(fahrzeug, 'lowpass', P.hell, P.dauer * (0.7 + 0.5 * st), P.pegel * st, 0, 0.006); stoss(fahrzeug, 'bandpass', [900, 250], 0.16, P.pegel * 0.7 * st); },
  };
}
