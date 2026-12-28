// Hilfen für tools/m15-test.mjs und m15-bilder.mjs (laufen im Browser, auch gegen 0.14): ganze Etappen wie im Spiel, mit Fingerabdruck jedes Rechenschritts
import * as T from '/tools/testfahrer-browser.js';
const A = window.__alpineRally;
// Eine Fahrt mit Countdown bis zum Stillstand nach dem Ziel. spur = den wahren Weg mitschreiben (window.__wahr: x, y, z, Richtung je Schritt seit GO)
export function fahre({ stil = 'flott', auto = null, wetter = 'trocken', gas = 1, geist = null, spur = false, skifahrer = false, schaden = false }) {
  const P = A.physik, f64 = new Float64Array(5), u32 = new Uint32Array(f64.buffer), Q = A.querungen; let h = 2166136261, n = 0;
  if (Q && Q.an && !skifahrer) { Q.schritt = () => 0; Q.pruefe = () => 0; }
  A.ablauf.wechsle('menue'); if (auto) A.autoWechseln(auto); A.wetterSetzen(wetter); A.einstellungen.schaeden = schaden; if (geist) A.einstellungen.geist = geist;
  A.start(); const w = window.__wahr = [], proSchritt = () => {
    f64[0] = P.x; f64[1] = P.z; f64[2] = P.richtung; f64[3] = P.vVor; f64[4] = A.getriebe.drehzahl || 0; for (let i = 0; i < 10; i++) h = Math.imul(h ^ u32[i], 16777619); n++;
    if (spur && A.rennen.zustand !== 'bereit') w.push(P.x, P.z, P.richtung, A.flug.inLuft ? A.flug.y : NaN);
    if (window.__proSchritt) window.__proSchritt();
  };
  T.fahreBis(A, stil, { gas, proSchritt }); const leer = { gas: 0, bremse: 0, lenkung: 0, handbremse: false };
  for (let i = 0; i < 1200 && (i < 700 || P.tempo > 0.01); i++) { A.rennSchritt(A.SCHRITT, leer); proSchritt(); }
  return { zeit: A.rennen.endZeit, ziel: A.rennen.zustand, hash: h >>> 0, schritte: n };
}
const lager = (p) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(p)).map((k) => [k, localStorage[k]]));
export const speicher = ({ anfang = 'alpineRally.' } = {}) => lager(anfang);
// Aufzeichnung gegen den wahren Weg (nach fahre({ spur: true })): grösster und mittlerer Fehler in cm, Blickrichtung in Grad
export function genau({ name }) {
  const g = A.GS.lade(name); if (!g) return { fehler: A.GS.pruefe(JSON.parse(localStorage[name] || 'null')) }; const l = A.GS.oeffne(g), o = {}, w = window.__wahr; let max = 0, sum = 0, n = 0, wm = 0, ort = 0, weit = 0;
  for (let i = 0; i < w.length / 4; i++) { const t = i / 120; if (t > l.dauer) break; l.bei(t, o); const j = i * 4, d = Math.hypot(o.x - w[j], o.z - w[j + 1]) * 100, k = Math.abs(Math.atan2(Math.sin(o.w - w[j + 2]), Math.cos(o.w - w[j + 2]))) * 57.3; if (d > max) { max = d; ort = t; } if (d > 3) weit++; sum += d; n++; wm = Math.max(wm, k); }
  l.bei(g.fahrt, o); const q = A.strecke.abfrage(o.x, o.z, {});
  return { max, ort, weit: weit / n * 100, mittel: sum / n, grad: wm, zeit: g.zeit, fahrt: g.fahrt, zielM: q.s - A.strecke.zielS, zeichen: localStorage[name].length, n: g.n, takt: g.takt, daten: g.daten.length, spur: g.spur && g.spur.length, dauer: l.dauer, ms: A.geistMessung.ms };
}
// Speicher: Auswahl, voll, gesperrt, kaputt (Grundlage: eine echte Fahrt von fahre()). Ergebnis: Liste [ok, Text]
export async function speicherTest() {
  const G = A.GS, BZ = await import('/js/bestzeiten.js'), SP = await import('/js/speicher.js'), l = [], ja = (ok, t) => l.push([!!ok, t]), L = localStorage;
  const name = G.namen('alpineRally.geist:').find((n) => !n.endsWith(':letzter')), g = G.lade(name), et = g.etappe, von = (x) => ({ ...g, ...x, spur: null }), zeit = (z) => von({ zeit: z, fahrt: z, n: g.n }); ja(!G.pruefe(g) && G.letzter(et) && G.bester(et, g.auto, 0) && !G.bester(et, g.auto, 1), 'nach der ersten Fahrt: Geist der Bestzeit und letzter Lauf da, für Regen noch keiner');
  const lang = von({ zeit: g.zeit + 1, fahrt: g.fahrt + 1 }), r1 = G.trageEin(lang); ja(!r1.best && G.bester(et, g.auto, 0).zeit === g.zeit && G.letzter(et).zeit === lang.zeit, 'langsamere Fahrt: Bestzeit-Geist bleibt, letzter Lauf ist neu');
  const kurz = von({ zeit: g.zeit - 1, fahrt: g.fahrt - 1 }), r2 = G.trageEin(kurz); ja(r2.best && r2.gespeichert && G.bester(et, g.auto, 0).zeit === kurz.zeit, 'schnellere Fahrt: ersetzt ihn');
  G.trageEin(von({ nass: 1 })); G.trageEin(von({ auto: 'delto', lack: 'rosso', zeit: g.zeit + 3, fahrt: g.fahrt + 1 })); ja(G.bester(et, g.auto, 1).nass === 1 && G.bester(et, g.auto, 0).zeit === kurz.zeit && G.bester(et, 'delto', 0) && !G.bester(et, 'delto', 1), 'nass und trocken, jedes Auto getrennt');
  const w = (x, a = g.auto, n = 0) => { const r = G.gewaehlt(x, et, a, n); return `${r.art}${r.geist ? `/${r.geist.auto}` : ''}`; }; const fr = G.legeFreundAb(von({ name: 'MIA', land: 'GER' })), fr2 = G.legeFreundAb(von({ name: 'MIA', land: 'GER' }));
  ja(w('aus') === 'aus' && w('best') === `best/${g.auto}` && w('best', 'imprexa') === 'best' && w('letzter') === 'letzter/delto' && w(fr) === `freund/${g.auto}` && w('alpineRally.freund:weg:1') === `best/${g.auto}` && fr === fr2 && G.freunde(et).length === 1 && !G.freunde('andere').length, `Auswahl: aus, Bestzeit, letzter Lauf, Freund; unbekannter Freund zählt wie Bestzeit; derselbe Freund-Geist nur einmal`);
  // Voll: den Rest füllen, dann eine Zeit eintragen
  const fuelle = () => { let k = 0; for (let n = 1 << 21; n >= 1; n >>= 1) { try { for (;;) { L.setItem(`fuell${k}`, 'x'.repeat(n)); k++; } } catch { L.removeItem(`fuell${k}`); } } }, eintrag = (z) => ({ zeit: z, cps: [1, 2, 3], auto: g.auto, spur: Array.from({ length: 400 }, (_, i) => i + 0.25) });
  fuelle(); const vor = G.namen('alpineRally.').length, nr = SP.verlust.nr, e = BZ.speichereBestzeit(et, eintrag(99)); ja(e.gespeichert && JSON.parse(L['alpineRally.bestzeiten2'])[et][g.auto].some((x) => x.zeit === 99) && SP.verlust.nr === nr + 1 && G.namen('alpineRally.').length === vor - 1 && !G.letzter(et) && G.bester(et, g.auto, 0) && G.freunde(et).length === 1, 'Speicher voll: die Zeit wird gespeichert, genau ein Geist geht (der letzte Lauf)');
  fuelle(); const zahl = G.namen('alpineRally.').length, r3 = G.trageEin(von({ auto: 'escorta', lack: A.CONFIG && 'escortaWerk', zeit: g.zeit, land: 'SUI' })), n3 = G.namen('alpineRally.').length; ja(r3.best === false || !r3.gespeichert, 'voll: ein neuer Geist verdrängt nichts, er gilt bis zum Neuladen'); ja(n3 >= zahl, `voll: kein Eintrag verschwindet (${zahl}, danach ${n3})`);
  for (const k of Object.keys(L)) if (k.startsWith('fuell')) L.removeItem(k);
  // Gesperrt: nichts geht verloren, nichts wirft
  const echt = Storage.prototype.setItem, vorher = Object.keys(L).filter((k) => k.startsWith('alpineRally.')).sort().map((k) => k + L[k].length).join(); Storage.prototype.setItem = () => { throw new Error('gesperrt'); };
  const e2 = BZ.speichereBestzeit(et, eintrag(98)), r4 = G.trageEin(von({ zeit: g.zeit - 2, fahrt: g.fahrt - 1.99 })); ja(!e2.gespeichert && BZ.ladeBestzeiten(et, g.auto)[0].zeit === 98 && !r4.gespeichert && G.bester(et, g.auto, 0).zeit === g.zeit - 2, 'gesperrt: Zeit und Geist gelten bis zum Neuladen'); Storage.prototype.setItem = echt;
  ja(vorher === Object.keys(L).filter((k) => k.startsWith('alpineRally.')).sort().map((k) => k + L[k].length).join(), 'gesperrt: im Speicher ist nichts verändert');
  // Kaputt: verbogene Texte und Daten
  let wirft = 0, durch = 0; let x = 7; const rnd = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; }, text = JSON.stringify(g), ZE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  for (const t of ['', '{', 'null', '[]', '7', text.slice(0, 500), text.replace('"geist"', '"x"')]) { try { L.setItem(name, t); G.vergiss(); if (G.bester(et, g.auto, 0) && !(G.bester(et, g.auto, 0).zeit === g.zeit - 2)) durch++; } catch { wirft++; } }
  for (let i = 0; i < 60; i++) { const d = [...g.daten]; for (let k = 0; k < 1 + i % 5; k++) d[Math.floor(rnd() * d.length)] = ZE[Math.floor(rnd() * 64)]; try { const o = G.oeffne({ ...g, daten: d.join('') }), q = {}; if (o) { o.bei(50, q); if (!Number.isFinite(q.x)) wirft++; } } catch { wirft++; } }
  ja(!wirft && !durch, 'kaputte Texte und Daten: zählen wie kein Geist, nichts wirft');
  G.vergiss(); G.loescheEigene(); ja(!G.namen('alpineRally.geist:').length && G.freunde(et).length === 1 && w('best') === 'best', 'BESTZEITEN LÖSCHEN: eigene Geister weg, die der Freunde bleiben');
  return l;
}
// Grenze der Dauer: eine sehr lange Fahrt wird gröber, bleibt aber unter 40 KB (künstliche Aufzeichnung mit viel Bewegung)
export async function lang({ sekunden }) {
  const { baueAufnahme } = await import('/js/aufnahme.js'), P = { t: 0 }, a = baueAufnahme((m) => { const t = P.t; m.x = 900 * Math.sin(t / 40) + 3 * Math.sin(t * 2.1); m.z = 900 * Math.cos(t / 33) + 3 * Math.cos(t * 1.7); m.y = 20 * Math.sin(t / 9); m.w = t / 20 % 6; m.nx = 0.2 * Math.sin(t * 3); m.nz = 0.1 * Math.sin(t * 5); m.lenk = 0.4 * Math.sin(t * 4); m.dz = 4000 + 3000 * Math.sin(t * 2); m.gas = Math.abs(Math.sin(t)); m.lade = 0.5; m.gang = 3; m.bits = Math.floor(t) % 2; });
  a.start(true); for (let i = 0; i < sekunden * 120; i++) { P.t = i / 120; a.schritt('laeuft'); } a.schritt('ziel'); const g = A.GS.machGeist({ strecke: 'alpen', etappe: 'alpen', auto: 'rt4', lack: 'werk', name: '', land: 'SUI', nass: 0, tag: 'tag', datum: new Date().toISOString(), zeit: sekunden, fahrt: a.zielZeit, cps: [] }, a, null);
  const l = A.GS.oeffne(g), o = l && l.bei(100, {}); return { takt: g.takt, zeichen: g.daten.length, fehler: A.GS.pruefe(g), da: !!l, daneben: l ? Math.hypot(o.x - (900 * Math.sin(2.5) + 3 * Math.sin(210)), o.z - (900 * Math.cos(100 / 33) + 3 * Math.cos(170))) : -1 };
}
// Geist auf der Strasse (nach einer Fahrt mit rt4): Ergebnis Liste [ok, Text]
export async function geistTest() {
  const l = [], ja = (ok, t) => l.push([!!ok, t]), g = A.geist, G = A.CONFIG.geist, leer = { gas: 0, bremse: 0, lenkung: 0, handbremse: false }, bild = (dt = 1 / 60) => g.bild(dt, A.aufnahme.zeit, A.rennen.zustand !== 'bereit', A.physik.x, A.physik.z, 0), schritte = (n) => { for (let i = 0; i < n; i++) A.rennSchritt(A.SCHRITT, leer); };
  const wahr = window.__wahr.slice(), P = g; A.ablauf.wechsle('menue'); A.einstellungen.geist = 'best'; A.start(); bild(); ja(g.aktiv && g.art === 'best' && g.geist.auto === 'rt4' && !g.auto.objekt.visible, 'im Countdown: Geist bereit, noch nicht zu sehen'); ja(A.vergleich.ref.quelle === 'geist' && A.vergleich.ref.art === 'spur', 'Live-Vergleich bezieht sich auf den Geist');
  while (A.ablauf.zustand === 'countdown') schritte(1); schritte(12); let max = 0; for (let k = 0; k < 160 * 6; k++) { schritte(20); bild(20 / 120); if (A.rennen.zustand !== 'laeuft') break; const i = A.aufnahme.schritte * 4; if (i + 3 >= wahr.length) break; const O = g.auto.objekt.position, d = Math.hypot(O.x - wahr[i], O.z - wahr[i + 1]); if (d > max) max = d; }
  ja(max < 0.3, `das Modell fährt die wahre Fahrt nach, höchstens ${(max * 100).toFixed(1)} cm daneben (du stehst am Start)`);
  // Pause friert ein, Neustart setzt zurück
  A.starten; A.ablauf.wechsle('menue'); A.start(); while (A.ablauf.zustand === 'countdown') schritte(1); schritte(1200); bild(); const x0 = g.auto.objekt.position.x; A.pausieren(); const z0 = A.aufnahme.zeit; for (let i = 0; i < 60; i++) bild(0); ja(g.auto.objekt.position.x === x0 && A.aufnahme.zeit === z0 && A.ablauf.zustand === 'pause', 'Pause friert ihn ein'); A.weiter(); schritte(60); bild(); ja(g.auto.objekt.position.x !== x0, 'danach fährt er weiter');
  A.neuStarten(); bild(); ja(A.aufnahme.zeit === 0 && !g.auto.objekt.visible && g.aktiv, 'Neustart: Geist wieder am Anfang');
  // Durchsichtigkeit nach Abstand, in jeder Kamera
  while (A.ablauf.zustand === 'countdown') schritte(1); schritte(1800); const K = A.kamera.position, alt = K.clone(), o = g.lage, reihe = []; bild(); for (const d of [1, 3, 5, 8, 12, 16, 40, 200, 800]) { K.set(o.x + d, o.y + 0.7, o.z); g.bild(0, A.aufnahme.zeit, true, o.x + 900, o.z, 0); reihe.push([d, g.auto.objekt.visible ? +g.deck.value.toFixed(2) : 0]); } K.copy(alt);
  ja(reihe[0][1] === 0 && reihe[1][1] <= 0.08 && reihe[2][1] <= 0.08 && reihe[3][1] < 0.25 && reihe[5][1] === G.deckFern && reihe[7][1] === G.deckFern && reihe[8][1] === 0, `Sichtbarkeit nach Abstand (m): ${reihe.map((r) => r.join(': ')).join(', ')}`);
  g.bild(0, A.aufnahme.zeit, true, o.x + 1, o.z, 0); ja(g.deck.value <= 0.08, 'gleich neben deinem Auto: fast unsichtbar');
  // Ende: steht noch kurz da, dann weg
  const D = g.leser.dauer; K.set(o.x + 30, o.y, o.z); const da = [0, G.bleibt - 1, G.bleibt + 0.1].map((t) => { g.bild(0, D + t, true, 0, 0, 0); K.set(o.x + 30, o.y, o.z); g.bild(0, D + t, true, 0, 0, 0); return [g.ort.an, g.auto.objekt.visible, +o.tempo.toFixed(2)].join('/'); }); K.copy(alt); ja(da[0] === 'true/true/0' && da[1] === 'true/true/0' && da[2].startsWith('false/false'), `nach seinem Ziel: ${da.join(', ')}`);
  // Minimap: Punkt im Ausschnitt, sonst nichts
  const c = document.createElement('canvas').getContext('2d'), M = A.hud.minimap; M.zeichne(c, o.x, o.z, 0, -Infinity, [], 0, -1); ja(M.punkt(c, o.x + 20, o.z) && !M.punkt(c, o.x + 5000, o.z), 'Minimap: Punkt nur im Ausschnitt');
  // Wetter und Auto: passender Geist oder keiner; Rally: nie
  const an = (w, a, wahl) => { A.ablauf.wechsle('menue'); A.wetterSetzen(w); A.autoWechseln(a); A.einstellungen.geist = wahl; A.start({ countdown: false }); return g.aktiv ? g.geist.auto : '-'; }; const r = [an('regen', 'rt4', 'best'), an('trocken', 'delto', 'best'), an('trocken', 'delto', 'letzter'), an('trocken', 'rt4', 'aus'), an('trocken', 'rt4', 'best')]; ja(r.join() === '-,-,rt4,-,rt4', `Regen ${r[0]}, anderes Auto ${r[1]}, letzter Lauf ${r[2]}, aus ${r[3]}, wieder Bestzeit ${r[4]}`); ja(A.vergleich.ref.quelle === 'geist', 'Vergleich wieder mit dem Geist'); an('trocken', 'rt4', 'aus'); ja(A.vergleich.ref.quelle === 'best', 'ohne Geist: Vergleich wie bisher');
  return l;
}
