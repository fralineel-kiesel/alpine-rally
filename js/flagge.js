// Zielflaggen-Wischer (M13f): Beim Losfahren wischt eine karierte Flagge von links nach rechts über das Bild. Ist alles zugedeckt, beginnt dahinter
// der Countdown (dann() wird genau einmal gerufen). Eigene Leinwand über Bild und HUD, sonst unsichtbar. Nur im Speicher: Neuladen räumt sie immer weg.
import { CONFIG } from './config.js';

const B = 320, H = 180, REIHE = 4;
export function baueFlagge(buehne) {
  const F = CONFIG.menue.flagge, breite = B + 4 * F.welle + F.feld;
  let c = null, x = null, tuch = null, uhr = -1, dann = null;
  function baue() {
    c = document.createElement('canvas'); c.width = B; c.height = H; c.id = 'flagge'; c.style.pointerEvents = 'none'; c.style.zIndex = '1'; buehne.appendChild(c); x = c.getContext('2d');
    tuch = document.createElement('canvas'); tuch.width = breite; tuch.height = H; const t = tuch.getContext('2d');
    for (let j = 0; j * F.feld < H; j++) for (let i = 0; i * F.feld < breite; i++) { t.fillStyle = (i + j) % 2 ? '#16181c' : '#f2f0e8'; t.fillRect(i * F.feld, j * F.feld, F.feld, F.feld); }
    for (let i = 0; i < breite; i += 2) { const s = Math.sin(i * 0.055); t.fillStyle = s > 0 ? `rgba(255, 255, 255, ${(s * 0.16).toFixed(3)})` : `rgba(0, 0, 0, ${(-s * 0.3).toFixed(3)})`; t.fillRect(i, 0, 2, H); } // Falten im Tuch
    t.fillStyle = '#d8281e'; t.fillRect(0, 0, 3, H); t.fillRect(breite - 3, 0, 3, H); // roter Saum vorn und hinten
  }
  return {
    get aktiv() { return uhr >= 0; }, get deckt() { return uhr >= F.zu && uhr < F.zu + F.halten; }, get dauer() { return F.zu + F.halten + F.auf; }, get leinwand() { return c; },
    // f = was hinter der Flagge passiert (Rennen beginnen). false = es wischt schon eine
    los(f) { if (uhr >= 0) return false; if (!c) baue(); c.style.display = ''; x.clearRect(0, 0, B, H); uhr = 0; dann = f; return true; },
    // jedes Bild (Sekunden)
    schritt(dt) {
      if (uhr < 0) return;
      uhr += Math.min(dt, 0.05); // (ein langes Bild, z. B. beim Aufbau des Rennens, überspringt die Flagge nicht)
      if (dann && uhr >= F.zu) { const f = dann; dann = null; uhr = F.zu; f(); }
      if (uhr >= F.zu + F.halten + F.auf) { uhr = -1; c.style.display = 'none'; return; }
      // Lage: linke Kante des Tuchs; zudecken = von ganz links bis bündig, aufdecken = weiter nach rechts hinaus
      const a = Math.min(1, uhr / F.zu), b = Math.max(0, (uhr - F.zu - F.halten) / F.auf), mitte = -2 * F.welle - F.feld / 2, l = mitte - (1 - a * (2 - a)) * breite + b * b * breite;
      x.clearRect(0, 0, B, H);
      for (let y = 0; y < H; y += REIHE) x.drawImage(tuch, 0, y, breite, REIHE, Math.round(l + Math.sin(y * 0.045 + uhr * 14) * F.welle), y, breite, REIHE);
    },
  };
}
