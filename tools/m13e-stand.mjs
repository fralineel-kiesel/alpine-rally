// Hilfe für Bilder und Tests von M13e: ein Rally-Stand mitten in der Rally, direkt auf eine Seite
import * as RL from '../js/rally.js';
import { CONFIG } from '../js/config.js';
import { ankerZeit } from '../js/gegner.js';
if (!process.argv.includes('--nur')) process.argv.push('--nur', 'nichts'); // (m13d-test.mjs rechnet sonst beim Laden seine Prüfungen)
export const { oeffne, still } = await import('./m13d-test.mjs');
// n = fertige Etappen, faktor = so schnell wie Linos Anker mal diesem Wert mal Stufe
export function stand({ n = 2, phase = 'service', faktor = 1.01, laenge = 6, seed = 77, auto = 'delto', stufe = 'mittel', zeit = null, wetter = null, mehr = {} } = {}) {
  const r = RL.neueRally({ laenge, stufe, auto, seed }); r.phase = phase; r.nr = phase === 'fahrt' ? n : n - 1; if (zeit) r.etappen[n - 1].zeit = zeit; if (wetter) r.etappen[n - 1].wetter = wetter;
  r.zeiten = r.etappen.slice(0, n).map((e) => ({ zeit: Math.round(ankerZeit(e, auto) * CONFIG.rally.stufen[stufe] * faktor * 100), strafe: 0 }));
  if (phase !== 'fahrt') r.schmutzZiel = { menge: 0.85, r: 0.18, g: 0.12, b: 0.07, hoch: !!wetter && wetter === 'regen' };
  return Object.assign(r, mehr);
}
export const SEITE = { service: 'rallyService', ende: 'rallyEhrung', stand: 'rallyStand', fahrt: 'rallyVorschau' };
export async function hinein(r, { opt = {}, adresse = 'aufloesung=640x360', profil = null } = {}) {
  const s = await oeffne(adresse, opt); await s.laden();
  await s.A(([x, p]) => { localStorage.setItem('alpineRally.rally', x); if (p) localStorage.setItem('alpineRally.profil', p); }, [JSON.stringify(r), profil && JSON.stringify(profil)]); await s.laden();
  await s.warte('titel'); await s.A(() => window.__alpineRally.rallyF.fortsetzen()); await s.warte(SEITE[r.phase]); return s;
}
// Uhr der Bühne festhalten und ein Bild machen
export async function knipsBuehne(s, uhr, pfad, warte = 700) {
  await s.A((u) => { const b = window.__alpineRally.buehne; if (!b.echt) b.echt = b.schritt; b.uhr = u; b.schritt = () => { b.uhr = u; b.echt(0); }; window.__mal = 1; }, uhr); await s.page.waitForTimeout(warte); await s.page.screenshot({ path: pfad });
}
