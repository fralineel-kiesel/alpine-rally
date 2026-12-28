// Klänge für Service-Park und Zielrampe (M13f), Teil des Klangwerks (js/audio.js): Schlagschrauber, Wagenheber, Werkzeug, Wasserstrahl, Stimmen,
// Jubel, Klatschen, Korken, Sprudel, Feuerwerk. Alles aus Rauschen und einfachen Tönen gerechnet, über die Schiene umgebung (Regler LAUTSTÄRKE).
// Wann was klingt, steht in js/buehnenklang.js. Knoten gibt es nur, solange eine Bühne offen ist. Stärken: CONFIG.audio.buehne.
import { CONFIG } from './config.js';

export function baueBuehnenTon({ ctx, puffer, gain, filter, ziel, merke, rnd }) {
  const P = CONFIG.audio.buehne; let bus = null, schichten = null, offen = 0; const quellen = new Set();
  // Eine Stimme: alle Quellen -> eigener Regler -> links/rechts -> Bus. Ist die letzte Quelle zu Ende, wird alles getrennt
  function stimme(pan) {
    const g = gain(1), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (p) { p.pan.value = pan; g.connect(p); p.connect(bus); } else g.connect(bus);
    let n = 0; offen++;
    return { g, spiel(q, von, bis, versatz) { n++; quellen.add(q); if (versatz === undefined) q.start(von); else q.start(von, versatz); q.stop(bis); q.onended = () => { q.onended = null; quellen.delete(q); if (--n === 0) { g.disconnect(); if (p) p.disconnect(); offen--; } }; } };
  }
  // Hüllkurve: in "an" Sekunden auf v, dann abklingen (Zeitkonstante ab)
  const huelle = (param, t, v, an, ab, halten = 0) => { param.setValueAtTime(0, t); param.linearRampToValueAtTime(v, t + an); param.setTargetAtTime(0, t + an + halten, ab); };
  function rauschen(S, t, v, { typ = 'bandpass', hz, bis = hz, q = 0.8, an = 0.003, halten = 0, ab = 0.05, buf = puffer.rauschen, tempo = 1, durch = null }) {
    if (!buf) return; const s = ctx.createBufferSource(), h = gain(0, durch || S.g), f = filter(typ, hz, q, h), ende = t + an + halten + ab * 6; s.buffer = buf; s.loop = true; s.playbackRate.value = tempo; s.connect(f);
    if (bis !== hz) { f.frequency.setValueAtTime(hz, t); f.frequency.exponentialRampToValueAtTime(bis, t + an + halten + ab * 3); } huelle(h.gain, t, v, an, ab, halten); S.spiel(s, t, ende, rnd() * buf.duration * 0.9);
  }
  function klang(S, t, v, { form = 'sine', hz, bis = hz, in: dauer = 0.1, an = 0.002, halten = 0, ab = 0.05, durch = null }) {
    const o = ctx.createOscillator(), h = gain(0, durch || S.g); o.type = form; o.frequency.setValueAtTime(hz, t); if (bis !== hz) o.frequency.exponentialRampToValueAtTime(bis, t + dauer); o.connect(h); huelle(h.gain, t, v, an, ab, halten); S.spiel(o, t, t + an + halten + ab * 6);
  }
  function datei(S, t, v, name, tempo = 1) { const b = puffer[name]; if (!b) return; const s = ctx.createBufferSource(), h = gain(v, S.g); s.buffer = b; s.playbackRate.value = tempo; s.connect(h); S.spiel(s, t, t + b.duration / tempo); }
  const ARTEN = {
    // Schlagschrauber: kurz frei hochdrehen, dann hämmern (26 Schläge je Sekunde)
    schrauber(S, t, v) {
      const D = 0.6, am = gain(0.12, S.g), lfo = ctx.createOscillator(), tiefe = gain(0, am.gain); lfo.type = 'square'; lfo.frequency.setValueAtTime(29, t); lfo.frequency.linearRampToValueAtTime(23, t + D); tiefe.gain.setValueAtTime(0, t); tiefe.gain.setValueAtTime(0.5, t + 0.13); am.gain.setValueAtTime(0.8, t); am.gain.setValueAtTime(0.5, t + 0.13); lfo.connect(tiefe); S.spiel(lfo, t, t + D + 0.2);
      rauschen(S, t, v, { hz: 2300, q: 1.1, an: 0.02, halten: D - 0.06, ab: 0.03, durch: am }); rauschen(S, t, v * 0.5, { typ: 'highpass', hz: 5200, q: 0.5, an: 0.02, halten: D, ab: 0.05 }); klang(S, t, v * 0.5, { form: 'sawtooth', hz: 420, bis: 150, in: 0.16, an: 0.02, halten: D - 0.06, ab: 0.03, durch: am }); klang(S, t + 0.13, v * 0.28, { form: 'square', hz: 1180, bis: 1090, in: D, an: 0.01, halten: D - 0.2, ab: 0.02, durch: am });
    },
    heber(S, t, v) { klang(S, t, v * 0.5, { form: 'triangle', hz: 250, bis: 410, in: 0.24, an: 0.03, halten: 0.16, ab: 0.03 }); rauschen(S, t + 0.02, v * 0.35, { hz: 1500, bis: 900, q: 3, an: 0.05, halten: 0.12, ab: 0.03 }); rauschen(S, t + 0.27, v, { hz: 1900, q: 5, ab: 0.018 }); klang(S, t + 0.27, v * 0.6, { hz: 190, bis: 120, in: 0.05, ab: 0.025 }); },
    ablassen(S, t, v) { rauschen(S, t, v, { typ: 'highpass', hz: 2600, bis: 1100, q: 0.5, an: 0.03, halten: 0.35, ab: 0.12 }); klang(S, t + 0.58, v * 1.2, { hz: 130, bis: 60, in: 0.1, ab: 0.05 }); },
    // Werkzeug: zwei bis drei metallische Schläge, jeder aus vier schiefen Teiltönen
    klappern(S, t, v) { const n = 2 + (rnd() < 0.4 ? 1 : 0); for (let i = 0, u = t; i < n; i++) { const f = 1500 + rnd() * 1500, w = v * (1 - i * 0.28); for (const [m, a, ab] of [[1, 0.5, 0.06], [1.51, 0.35, 0.045], [2.37, 0.3, 0.03], [3.13, 0.2, 0.02]]) klang(S, u, w * a, { hz: f * m, ab }); rauschen(S, u, w * 0.4, { hz: 4200, q: 1, an: 0.001, ab: 0.008 }); u += 0.06 + rnd() * 0.09; } },
    rad(S, t, v) { klang(S, t, v, { hz: 125, bis: 58, in: 0.09, ab: 0.05 }); rauschen(S, t, v * 0.8, { typ: 'lowpass', hz: 700, bis: 200, ab: 0.05 }); klang(S, t + 0.15, v * 0.45, { hz: 110, bis: 60, in: 0.07, ab: 0.035 }); },
    haube(S, t, v) { klang(S, t, v, { hz: 175, bis: 78, in: 0.07, ab: 0.05 }); rauschen(S, t, v, { hz: 850, bis: 380, q: 0.7, ab: 0.045 }); for (const m of [1, 1.62, 2.4]) klang(S, t, v * 0.18, { hz: 640 * m, ab: 0.06 }); },
    korken(S, t, v) { klang(S, t, v, { hz: 680, bis: 170, in: 0.045, ab: 0.022 }); rauschen(S, t, v * 0.7, { hz: 1500, q: 0.8, ab: 0.02 }); },
    rakete(S, t, v) { klang(S, t, v * 0.5, { hz: 800, bis: 2300, in: 0.56, an: 0.08, halten: 0.32, ab: 0.05 }); rauschen(S, t, v * 0.7, { typ: 'highpass', hz: 3000, q: 0.5, an: 0.05, halten: 0.35, ab: 0.06 }); },
    knall(S, t, v) { klang(S, t, v, { hz: 82, bis: 36, in: 0.3, an: 0.004, ab: 0.16 }); rauschen(S, t, v, { typ: 'lowpass', hz: 1300, bis: 140, q: 0.5, an: 0.004, ab: 0.2 }); rauschen(S, t + 0.16, v * 0.5, { typ: 'highpass', hz: 3400, q: 0.5, an: 0.06, halten: 0.2, ab: 0.22, buf: puffer.kies, tempo: 1.5 }); },
    jubel(S, t, v) { datei(S, t, v, 'u-jubel', 0.95 + rnd() * 0.1); }, jubelLang(S, t, v) { datei(S, t, v, 'u-jubel-lang', 1); }, klatschen(S, t, v) { datei(S, t, v, 'u-klatschen', 0.95 + rnd() * 0.1); },
  };
  // Dauerklänge: Stimmengewirr (die Schleife aus js/umgebung.js), Hochdruckreiniger, Sprudel
  function schichtBauen() {
    if (!puffer['u-gemurmel'] || !puffer.rauschen) return; const L = [], schleife = (b, z, tempo = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = tempo; if (b.schleifeEnde) s.loopEnd = b.schleifeEnde / b.sampleRate; s.connect(z); s.start(); quellen.add(s); return s; };
    const schicht = (n) => { const g = gain(0, bus); L.push({ n, g: g.gain, wert: 0 }); return g; };
    const m = schicht('murmeln'), l = filter('lowpass', 1500, 0.5, m); schleife(puffer['u-gemurmel'], l); schleife(puffer['u-gemurmel'], l, 0.83);
    const w = schicht('wasser'); schleife(puffer.rauschen, filter('highpass', 1700, 0.6, filter('lowpass', 7500, 0.5, w))); schleife(puffer.rauschen, filter('bandpass', 900, 1.5, w), 0.6);
    const s = schicht('sprudel'); schleife(puffer.rauschen, filter('highpass', 3800, 0.7, s), 0.9); if (puffer.kies) schleife(puffer.kies, filter('highpass', 5000, 0.6, s), 1.8);
    schichten = L;
  }
  return {
    ARTEN: Object.keys(ARTEN), get an() { return !!bus; }, get quellen() { return quellen.size; }, get offen() { return offen; },
    start() { this.aus(); bus = gain(1, ziel); },
    // ein Klang: Stärke 0..1 (mal CONFIG.audio.buehne.pegel[art]), pan -1..1, wann = Sekunden ab jetzt
    einmal(art, staerke = 1, pan = 0, wann = 0) { if (!bus || !ARTEN[art] || !(staerke > 0)) return; merke(`buehne-${art}`, staerke); ARTEN[art](stimme(pan), ctx.currentTime + 0.005 + wann, staerke * (P.pegel[art] ?? 0.2)); },
    schicht(w) { if (!bus) return; if (!schichten) { schichtBauen(); if (!schichten) return; } for (const L of schichten) { const v = w[L.n] * P.pegel[L.n]; if (Math.abs(v - L.wert) > 0.002 || (v === 0 && L.wert !== 0)) { L.wert = v; L.g.setTargetAtTime(v, ctx.currentTime, 0.04); } } },
    // alles sofort still (ganz kurz geblendet, sonst knackt es)
    aus() { if (!bus) return; const b = bus, t = ctx.currentTime; bus = null; schichten = null; b.gain.setTargetAtTime(0, t, P.aus); for (const q of quellen) { try { q.stop(t + P.aus * 6); } catch { /* schon vorbei */ } } setTimeout(() => b.disconnect(), 300); for (const q of quellen) if (!q.onended) quellen.delete(q); },
  };
}
