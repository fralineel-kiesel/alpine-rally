// Freie Zonen (Meilenstein 11c, Streckendatei "freiraeume"): hier steht keine Tanne, kein Fels, keine Deko.
// Gebraucht für die Korridore der Pistenkreuzungen (dort fahren Skifahrer über die Strasse) und die Sicht auf die
// Absturzkanten. Ohne das Feld (Alpen, Finnland) ist die Liste leer: nichts wird geprüft, alles bleibt Bit für Bit gleich.
// Zwei Formen:
//   { s, laengs, quer: [von, bis] }       Rechteck an der Strasse bei Meter s: längs ±laengs Meter, quer von..bis Meter
//                                          (− links, + rechts in Fahrtrichtung), gemessen in der Richtung der Strasse bei s
//   { von, bis, seite, lat: [von, bis] }  Streifen: nächster Strassenpunkt zwischen von und bis, auf Seite seite (−1/+1),
//                                          seitlich lat[0]..lat[1] Meter neben der Strassenmitte
// Entfernt wird erst nach dem Würfeln (die Zufallsfolgen aller anderen Objekte bleiben gleich).
import { STRECKE } from './streckenlader.js';

const LISTE = (STRECKE && STRECKE.freiraeume) || [];
export const freiraumAn = LISTE.length > 0;

// Zonen für eine Strecke vorbereiten (Rechtecke: Mitte und Richtung einmal ausrechnen)
// nurNatur = true im Eintrag (M16b): nur Bäume, Steine und Sträucher weg; Häuser, Leute und Schilder (bauten = true) dürfen dort stehen
export function baueFreiraum(strecke, bauten = false) {
  const zonen = LISTE.filter((f) => !(bauten && f.nurNatur)).map((f) => {
    if (f.s == null) return { ...f, art: 'streifen' };
    const i = Math.max(0, Math.min(strecke.anzahl - 1, Math.round(f.s)));
    const v = f.vor || 0; // (M16b: vor = Mitte so viele Meter geradeaus weiter)
    return { ...f, art: 'rechteck', x: strecke.px[i] + strecke.tx[i] * v, z: strecke.pz[i] + strecke.tz[i] * v, tx: strecke.tx[i], tz: strecke.tz[i] };
  });
  const q = {};
  // Liegt (x, z) in einer freien Zone? r = Radius des Objekts (ragt es hinein, zählt es auch)
  function drin(x, z, r = 0) {
    for (const f of zonen) {
      if (f.art === 'rechteck') {
        const dx = x - f.x, dz = z - f.z;
        const laengs = dx * f.tx + dz * f.tz, quer = -dx * f.tz + dz * f.tx; // (quer + = rechts)
        if (Math.abs(laengs) <= f.laengs + r && quer >= f.quer[0] - r && quer <= f.quer[1] + r) return true;
      } else {
        strecke.abfrage(x, z, q);
        if (q.s < f.von || q.s > f.bis || Math.sign(q.seite) !== f.seite) continue;
        if (q.abstand >= f.lat[0] - r && q.abstand <= f.lat[1] + r) return true;
      }
    }
    return false;
  }
  return { an: zonen.length > 0, zonen, drin };
}
