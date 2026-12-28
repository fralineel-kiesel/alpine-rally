// Sicher schreiben (M15): Bestzeiten, Einstellungen und Rally haben im Browser-Speicher Vorrang vor den Geistern.
// Ist kein Platz mehr da, macht schreibe() Platz: Der entbehrlichste Geist geht (letzter Lauf, dann ein eigener, zuletzt der eines Freundes).
// Hilft das nicht (Speicher gesperrt), kommt er wieder zurück. So geht nie eine Zeit verloren, höchstens ein Geist.
export const GEIST = 'alpineRally.geist:', FREUND = 'alpineRally.freund:'; // Anfang der Namen im Speicher (js/geistspeicher.js)
export const verlust = { nr: 0 }; // zählt gelöschte Geister (für den Hinweis im Zielbildschirm und den Zwischenspeicher)

const istVoll = (e) => !!e && (/quota/i.test(e.name) || e.code === 22 || e.code === 1014); // (gesperrt ist etwas anderes: dann hilft Löschen nicht)
export function schreibe(name, text) {
  const L = () => window.localStorage;
  try { L().setItem(name, text); return true; } catch (e) { if (!istVoll(e)) return false; }
  const weg = [];
  try {
    const rang = (n) => (n.endsWith(':letzter') ? 0 : n.startsWith(GEIST) ? 1 : 2), l = [];
    for (let i = 0; i < L().length; i++) { const n = L().key(i); if (n !== name && (n.startsWith(GEIST) || n.startsWith(FREUND))) l.push(n); }
    l.sort((a, b) => rang(a) - rang(b));
    for (const n of l.slice(0, 2)) {
      weg.push([n, L().getItem(n)]); L().removeItem(n);
      try { L().setItem(name, text); verlust.nr += weg.length; return true; } catch { /* reicht noch nicht */ }
    }
  } catch { /* gesperrt */ }
  for (const [n, t] of weg) try { L().setItem(n, t); } catch { /* geht nicht mehr hinein */ }
  return false;
}
