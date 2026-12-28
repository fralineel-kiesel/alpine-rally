// Geister als Datei (M15): einen Geist verschicken, den eines Freundes laden, alles sichern und zurückholen. Reine Dateisachen, die Seiten stehen in js/geistseiten.js.
//  - Eine Datei ist JSON: { alpineRally: 'geist', v, geist } oder { alpineRally: 'sicherung', v, datum, zeiten, rally, geister, freunde }.
//  - Fremde Dateien werden zuerst ganz geprüft (Grösse, jede Zahl, Strecke, Streckenstand, Namen). Passt etwas nicht, wird nichts verändert.
import { CONFIG } from './config.js';
import { AUTO_MODELLE } from './autos.js';
import { ETAPPEN_INFO, ladeAlleInfos } from './etappenwahl.js';
import { alles, allesOk, nimmDazu, etappeOk } from './bestzeiten.js';
import { alleBesten, bestenOk, nimmBesteDazu } from './rally.js';
import { formatZeit } from './hud.js';
import { profil } from './profil.js';
import { GEIST } from './speicher.js';
import * as GS from './geistspeicher.js';

const D = CONFIG.geist.datei, FELDER = ['v', 'art', 'strecke', 'etappe', 'auto', 'lack', 'name', 'land', 'nass', 'tag', 'datum', 'zeit', 'fahrt', 'cps', 'spur', 'takt', 'n', 'daten'];
const nurBekanntes = (g) => Object.fromEntries(FELDER.map((f) => [f, g[f]])); // (unbekannte Felder kommen nie in den Speicher)
const infoVon = (g) => ETAPPEN_INFO.find((i) => i.id === g.strecke && i.status === 'da');

// --- Speichern -----------------------------------------------------------------------------------------
export function speichereDatei(name, text) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.href = url; a.download = name; a.style.display = 'none'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000);
}
const dateiZeit = (z) => formatZeit(z).replace(/^0/, '').replace(/[:.]/g, '-');
// Eigene Geister tragen den Namen, der jetzt im Profil steht
export const geistText = (g, eigen = true) => JSON.stringify({ alpineRally: 'geist', v: 1, geist: eigen ? { ...g, name: profil.name, land: profil.land } : g });
export function teile(g, eigen = true) { const name = `alpine-geist-${g.strecke}-${AUTO_MODELLE[g.auto].kurz.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${dateiZeit(g.zeit)}.json`; speichereDatei(name, geistText(g, eigen)); return name; }
export function sicherungText() {
  const eigene = GS.namen(GEIST).map((n) => ({ letzter: n.endsWith(':letzter'), geist: GS.lade(n) })).filter((e) => e.geist);
  return JSON.stringify({ alpineRally: 'sicherung', v: 1, datum: new Date().toISOString(), zeiten: alles(), rally: alleBesten(), geister: eigene, freunde: GS.freunde().map((f) => f.geist) });
}
export function sichere() { const name = `alpine-rally-sicherung-${new Date().toISOString().slice(0, 10)}.json`; speichereDatei(name, sicherungText()); return name; }

// --- Laden ---------------------------------------------------------------------------------------------
// Passt die Aufzeichnung auf die Strecke? Beginnt sie am Start, endet sie am Ziel, bleibt sie in der Gegend? Ergebnis: null oder der Grund
function aufDerStrecke(g, info) {
  const l = GS.oeffne(g); if (!l) return 'kaputt'; const P = info.punkte, o = {}, W = D.weitWeg;
  const bei = (s) => { let w = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (w + d >= s) { const f = (s - w) / d; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]; } w += d; } return P[P.length - 1]; };
  const nah = (t, s) => { l.bei(t, o); const q = bei(s); return Math.hypot(o.x - q[0], o.z - q[1]) < W; }; if (!nah(0, info.startS) || !nah(g.fahrt, info.zielS)) return 'kaputt';
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const { x, z } = l.fahrt.reihen; for (let i = 0; i < l.fahrt.n; i++) if (x[i] / 100 < x0 - W || x[i] / 100 > x1 + W || z[i] / 100 < z0 - W || z[i] / 100 > z1 + W) return 'kaputt';
  return null;
}
function pruefeGeist(g) { const f = GS.pruefe(g); if (f) return f; if (!etappeOk(g.etappe)) return 'strecke'; const i = infoVon(g); if (!i) return 'strecke'; if (i.etappe !== g.etappe) return 'streckenstand'; return aufDerStrecke(g, i); }

// Text einer Datei prüfen und übernehmen. Ergebnis: { ok, art, grund (Text-Schlüssel hinter 'datei.'), ... }
export async function verarbeite(text) {
  const nein = (grund) => ({ ok: false, grund }); if (typeof text !== 'string' || text.length > D.hoechstens) return nein('zuGross');
  let d; try { d = JSON.parse(text); } catch { return nein('keinGeist'); } if (!d || typeof d !== 'object' || (d.alpineRally !== 'geist' && d.alpineRally !== 'sicherung')) return nein('keinGeist'); if (d.v !== 1) return nein('fassung');
  await ladeAlleInfos();
  if (d.alpineRally === 'geist') {
    if (text.length > D.geistHoechstens) return nein('zuGross'); const f = pruefeGeist(d.geist); if (f) return nein(f); const g = nurBekanntes(d.geist), name = GS.legeFreundAb(g); return name ? { ok: true, art: 'geist', geist: g, name } : nein('voll');
  }
  // Sicherung: zuerst alles prüfen, dann erst schreiben. Geister eines alten Streckenstands kommen nicht mit, das ist kein Fehler
  if (typeof d.datum !== 'string' || !allesOk(d.zeiten) || !bestenOk(d.rally) || !Array.isArray(d.geister) || !Array.isArray(d.freunde) || d.geister.length > 200 || d.freunde.length > 200) return nein('kaputt');
  const l = []; let alt = 0; for (const e of [...d.geister, ...d.freunde.map((geist) => ({ geist, freund: true }))]) {
    if (!e || typeof e !== 'object') return nein('kaputt'); const f = pruefeGeist(e.geist); if (f === 'streckenstand' || f === 'fassung') { alt++; continue; } if (f) return nein(f); l.push({ freund: e.freund === true, letzter: e.letzter === true, g: nurBekanntes(e.geist) });
  }
  const z = nimmDazu(d.zeiten); nimmBesteDazu(d.rally); let geister = 0, voll = 0;
  for (const e of l) { if (e.freund) { if (GS.freunde(e.g.etappe).some((f) => f.geist.daten === e.g.daten)) continue; if (GS.legeFreundAb(e.g)) geister++; else voll++; } else { const r = GS.holeZurueck(e.g, e.letzter); if (r === 'neu') geister++; else if (r === 'voll') voll++; } }
  return { ok: true, art: 'sicherung', zeiten: z.neu, gespeichert: z.gespeichert, geister, voll, alt };
}
export async function liesDatei(datei) { if (!datei || datei.size > D.hoechstens) return { ok: false, grund: 'zuGross' }; let text; try { text = await datei.text(); } catch { return { ok: false, grund: 'keinGeist' }; } return verarbeite(text); }

// Dateiauswahl öffnen (nur direkt nach einem Tastendruck, Klick oder Antippen erlaubt). fertig(datei) kommt, wenn eine gewählt ist
let feld = null;
export function waehleDatei(fertig) {
  if (!feld) { feld = document.createElement('input'); feld.type = 'file'; feld.accept = '.json,application/json'; feld.style.display = 'none'; document.body.append(feld); }
  feld.value = ''; feld.onchange = () => { if (feld.files && feld.files[0]) fertig(feld.files[0]); };
  if (!navigator.userActivation || navigator.userActivation.isActive) { feld.click(); return; }
  const los = () => { for (const n of ['touchend', 'pointerup', 'keyup']) window.removeEventListener(n, los, true); feld.click(); }; for (const n of ['touchend', 'pointerup', 'keyup']) window.addEventListener(n, los, true); // (Touch: erst das Loslassen zählt)
}
// Datei ins Fenster ziehen. darf() = jetzt möglich?
export function beiAblegen(darf, fertig) {
  window.addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = darf() ? 'copy' : 'none'; } });
  window.addEventListener('drop', (e) => { if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return; e.preventDefault(); if (darf() && e.dataTransfer.files[0]) fertig(e.dataTransfer.files[0]); });
}
