// Klänge der Schäden (M14), Teil des Klangwerks (js/audio.js): Scheibe klirrt, Teil fällt ab, Platten flattert, Bremsen quietschen; dazu das Stottern
// des Motors (nur ein Faktor für seinen Pegel). Alles gerechnet. Knoten entstehen erst beim ersten Schaden, vorher läuft davon nichts.
// Stärken: CONFIG.audio.schaden. Anhören: ton-labor.html, Bereich SCHÄDEN.
import { CONFIG } from './config.js';

export function baueSchadenTon({ ctx, puffer, gain, filter, ziel, merke, rnd }) {
  const P = CONFIG.audio.schaden; let K = null, uhr = 0, offen = 0;
  function ende(q, g) { offen++; q.onended = () => { g.disconnect(); offen--; }; }
  function klang(t, hz, bis, v, ab, form = 'sine') { const o = ctx.createOscillator(), g = gain(0, ziel); o.type = form; o.frequency.setValueAtTime(hz, t); if (bis !== hz) o.frequency.exponentialRampToValueAtTime(bis, t + ab * 2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, ab); o.connect(g); o.start(t); o.stop(t + ab * 7); ende(o, g); }
  function rauschen(t, typ, hz, bis, v, ab, q = 0.7) { if (!puffer.rauschen) return; const s = ctx.createBufferSource(), g = gain(0, ziel), f = filter(typ, hz, q, g); s.buffer = puffer.rauschen; s.loop = true; f.frequency.setValueAtTime(hz, t); if (bis !== hz) f.frequency.exponentialRampToValueAtTime(bis, t + ab * 3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, ab); s.connect(f); s.start(t, rnd() * 1.5); s.stop(t + ab * 7); ende(s, g); }
  const ARTEN = {
    // Glas: ein heller Schlag, dann viele kleine Splitter, die immer dünner werden
    scheibe(t, v) { rauschen(t, 'highpass', 3200, 5200, v, 0.05); rauschen(t + 0.03, 'bandpass', 6200, 4200, v * 0.6, 0.12, 1.2); for (let i = 0; i < 16; i++) { const u = t + 0.01 + (i / 16) ** 1.6 * 0.55, f = 2300 + rnd() * 4200; klang(u, f, f * 0.985, v * (0.34 - i * 0.014), 0.02 + rnd() * 0.035); } },
    // Blech oder Kunststoff: dumpfer Schlag, dann hüpft es drei-, viermal klappernd davon
    teil(t, v) { let u = t; for (let i = 0; i < 5; i++) { const w = v * 0.68 ** i, f = 310 + rnd() * 160; klang(u, 130 - i * 8, 62, w * (i ? 0.45 : 1), 0.045); for (const [m, a] of [[1, 0.5], [2.27, 0.34], [3.61, 0.22], [5.2, 0.12]]) klang(u, f * m, f * m * 0.98, w * a, 0.05 - i * 0.005, i ? 'triangle' : 'sine'); rauschen(u, 'bandpass', 1500 + rnd() * 900, 700, w * 0.55, 0.03); u += 0.2 * 0.8 ** i + rnd() * 0.05; } },
  };
  // Dauerklänge: Platten (Gummi schlägt im Takt der Räder, dazu schabt die Felge), Bremsen (Metall auf Metall)
  function baue() {
    const schleife = (z, tempo) => { const q = ctx.createBufferSource(); q.buffer = puffer.rauschen; q.loop = true; q.playbackRate.value = tempo; q.connect(z); q.start(0, rnd()); }, osz = (form, hz, z) => { const o = ctx.createOscillator(); o.type = form; o.frequency.value = hz; o.connect(z); o.start(); return o; };
    const platt = gain(0, ziel), schlag = gain(0.5, platt), tiefe = gain(0.5, schlag.gain), takt = osz('sawtooth', 8, tiefe); schleife(filter('lowpass', 360, 0.9, schlag), 0.5); const felge = gain(0.16, platt); schleife(filter('bandpass', 1500, 1.6, felge), 0.9);
    const bremse = gain(0, ziel), bf = filter('bandpass', 2500, 2.2, bremse), rau = gain(0.35, bf); schleife(filter('bandpass', 2700, 5, rau), 1.1); const t1 = osz('sawtooth', 1240, gain(0.3, bf)), t2 = osz('triangle', 2510, gain(0.4, bf)), zittern = osz('sine', 21, gain(26, t1.frequency)); zittern.connect(gain(45, t2.frequency));
    K = { platt: { p: platt.gain, w: 0 }, takt: { p: takt.frequency, w: 8 }, bremse: { p: bremse.gain, w: 0 }, ton: { p: t2.frequency, w: 2510 } };
  }
  const setze = (z, w, tau) => { if (Math.abs(w - z.w) < 0.0006 + Math.abs(z.w) * 0.01) return; z.w = w; z.p.setTargetAtTime(w, ctx.currentTime, tau); };
  return {
    ARTEN: Object.keys(ARTEN), get knoten() { return K; }, get offen() { return offen; },
    einmal(art, staerke = 1, wann = 0) { if (!ARTEN[art] || !(staerke > 0)) return; merke(`schaden-${art}`, staerke); ARTEN[art](ctx.currentTime + 0.005 + wann, Math.min(1, staerke) * P.pegel[art]); },
    // z.schadenMotor, z.schadenPlatt, z.schadenBremse: 0 bis 1. Ergebnis: Faktor für den Motor-Pegel (1 = läuft rund)
    bild(z, dt) {
      uhr += dt; const faehrt = z.modus === 'rennen' || z.modus === 'ziel', pl = faehrt && !z.inLuft ? z.schadenPlatt || 0 : 0, br = faehrt && !z.inLuft && z.bremse > 0.1 && z.vVor > 1.5 ? (z.schadenBremse || 0) * Math.min(1, z.bremse * 1.3) : 0;
      if (!K && (pl > 0 || br > 0) && puffer.rauschen) baue();
      if (K) { const v = z.tempo; setze(K.platt, v > 0.8 ? P.pegel.platten * pl * Math.min(1, 0.25 + v / 14) : 0, 0.05); setze(K.takt, Math.max(1.5, Math.min(26, v / (2 * Math.PI * 0.33))), 0.06); setze(K.bremse, P.pegel.bremsen * br * Math.min(1, 0.35 + v / 25), 0.04); setze(K.ton, 2150 + 500 * Math.min(1, v / 35), 0.1); }
      if (!faehrt || !(z.schadenMotor > 0)) return 1;
      // Stottern: zwei schiefe Takte übereinander, darum klingt es unregelmässig (ohne Zufall). Unter Last deutlicher
      const s = P.stottern, a = (uhr % s.takt[0]) < s.dauer, b = (uhr % s.takt[1]) < s.dauer * 0.7; return a || b ? 1 - (1 - s.tief) * z.schadenMotor * (0.45 + 0.55 * z.gas) : 1;
    },
  };
}
