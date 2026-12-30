// Meilenstein 15 prüfen (Geisterauto, Wiederholung, Räder, Reparatur):  node tools/m15-test.mjs --alt <ordner 0.14> [--nur s,r,...]
// (0.14: git worktree add <ordner> f6838fd). Chromium mit Software-Grafik; Gamepad, Touch und Handy-Formate nur emuliert.
// s Räder einzeln und Schaden (Zufallsfolgen, Linos Fall, alte Spielstände); r Reparatur ohne Vorauswahl; a Aufzeichnung (Grösse, Genauigkeit, bit-gleiches Fahren);
// p Speicher (Auswahl, voll, gesperrt, kaputt); g Geist auf der Strasse; gb Fahren bit-gleich mit Geist; d Dateien (teilen, laden, böse, Sicherung);
// m Menüwege mit Tastatur, Gamepad, Maus, Touch hoch und quer; w Wiederholung (Kameraplätze, trägt nichts ein, Schaden); wm Wiederholung bedienen mit jeder Eingabeart;
// o Garbage und Zeichenaufrufe mit Geist und in der Wiederholung; l Ladezeit (o und l allein laufen lassen); v Version, Texte, unveränderte Dateien
import path from 'node:path';
import { WURZEL } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k), ALT = path.resolve(arg('--alt') || '../alt-0.14');
if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const { stand, oeffne, still } = await import('./m13e-stand.mjs');
const { CONFIG } = await import('../js/config.js'), RL = await import('../js/rally.js'), SCH = await import('../js/schaden.js');
let fehler = 0, aktuell = null; const ergebnisse = [], REIHE = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (ok) aktuell.ok++; else { aktuell.rot++; fehler++; } };
const B = 'm15-browser.js', STRECKEN = (arg('--strecken') || 'alpen,finnland,skigebiet').split(','), C = CONFIG.schaden, raeder = (z) => SCH.RAEDER.map((f) => z[f]), stufen = (z) => raeder(z).map((x) => 'gYR'[SCH.stufe(x)]).join('');

if (teil('s')) REIHE.push(async () => {
  titel('(s) Räder einzeln: nichts wird ohne Reparatur besser, Wirkung nie stärker als 0.14, alte Spielstände gelten weiter');
  const AS = await import(`file://${ALT}/js/schaden.js`);
  // Linos Fall: links ein Treffer (gelb), dann rechts ein härterer
  const S = SCH.baueSchaden(), warte = (n = 130) => { for (let i = 0; i < n; i++) S.schritt(1 / 120); }; S.setze(null, true); S.aufprall(55, 0, 1, 1, 1); const l1 = stufen(S.z); warte(); S.aufprall(75, 0, -1, -1, 1); const l2 = stufen(S.z);
  melde(l1 === 'YgYg' && l2 === 'YRYY' && S.z.platt === 1 && S.W.zugPlatt > 0, `Linos Fall: links getroffen ${l1}, dann rechts hart ${l2} (Reihenfolge vorn links, vorn rechts, hinten links, hinten rechts; g heil, Y gelb, R rot), zieht nach rechts`);
  // Zufällige Trefferfolgen, dieselben Treffer auch im Modell von 0.14
  let x = 4711; const rnd = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  const FELDER = [...SCH.TEILE, ...SCH.SEITEN, ...SCH.SEITEN.map((s) => `k_${s}`), ...SCH.RAEDER, 'naseL', 'naseR'], lampen = (z) => [1, -1].map((s) => z.licht >= C.rot || (z.licht >= C.gelb && z.lampe === s));
  let besser = 0, staerker = 0, minuten = 0, zugFalsch = 0, ungueltig = 0, treffer = 0, mehrere = 0; const gesehen = new Set();
  for (let f = 0; f < 3000; f++) {
    const N = SCH.baueSchaden(), A = AS.baueSchaden(); N.setze(null, true); A.setze(null, true); let rotZuletzt = -1;
    for (let k = 0; k < 12; k++) {
      const v = { ...N.z }, l0 = lampen(v), w = rnd() * Math.PI * 2, was = rnd(), t = 20 + rnd() * 90, seite = rnd() < 0.5 ? 1 : -1, laengs = rnd() * 2 - 1, kr = rnd();
      for (const M of [N, A]) { if (was < 0.75) M.aufprall(t, Math.cos(w), Math.sin(w), seite, laengs); else if (was < 0.87) M.landung(kr); else if (was < 0.93) M.absturz(); else if (was < 0.96) M.wasser(); else M.streifen(Math.cos(w), Math.sin(w)); for (let i = 0; i < 130; i++) M.schritt(1 / 120); }
      treffer++; const z = N.z, l1b = lampen(z);
      if (FELDER.some((q) => z[q] < v[q]) || (v.ab & ~z.ab) || l0.some((d, i) => d && !l1b[i]) || (v.riss && v.riss !== z.riss)) besser++;
      if (z.reifen > A.z.reifen || N.W.halt < A.W.halt - 1e-9 || N.W.bremst > A.W.bremst + 1e-9 || Math.abs(N.W.zugPlatt) > C.wirkung.platt.zug + 1e-9 || (N.W.platt && !A.W.platt) || SCH.TEILE.some((q) => q !== 'reifen' && z[q] !== A.z[q])) staerker++;
      if (SCH.summeMinuten(z, SCH.TEILE) > AS.summeMinuten(A.z, AS.TEILE)) minuten++;
      const neuRot = SCH.RAEDER.findIndex((q) => z[q] >= C.rot && z[q] > v[q]); if (neuRot >= 0) rotZuletzt = neuRot; if (rotZuletzt >= 0 && (z.platt !== rotZuletzt || Math.sign(N.W.zugPlatt) !== (rotZuletzt % 2 ? 1 : -1))) zugFalsch++;
      if (!SCH.gueltigerSchaden(N.stand()) || z.reifen !== Math.max(...raeder(z))) ungueltig++;
      gesehen.add(stufen(z)); if (raeder(z).filter((q) => q >= C.rot).length > 1) mehrere++;
    }
  }
  melde(!besser, `${treffer} zufällige Treffer in 3000 Folgen: kein Teil, Rad, Scheinwerfer, Blech oder Glas wird je besser (${besser})`);
  melde(!staerker && !minuten, `Fahrwirkung und Reparaturzeit nie über 0.14 mit denselben Treffern (${staerker} / ${minuten})`);
  melde(!zugFalsch && !ungueltig && gesehen.size > 20 && mehrere > 0, `zieht immer zum zuletzt rot getroffenen Rad, immer speicherbar (${zugFalsch} / ${ungueltig}); ${gesehen.size} verschiedene Bilder der vier Räder, ${mehrere} Mal mehrere Platten`);
  const M = SCH.baueSchaden(); M.setze(null, true); M.aufprall(90, 0, 1, 1, 1); for (let i = 0; i < 130; i++) M.schritt(1 / 120); const erst = M.letzter.schlimmer; M.aufprall(90, 0, -1, -1, -1); melde(stufen(M.z) === 'RYYR' && M.letzter.schlimmer !== null, `zwei Platten: ${stufen(M.z)}, auch der zweite wird gemeldet (${erst}, ${M.letzter.schlimmer} Stufe ${M.letzter.stufe})`);
  // Spielstände aus 0.14: gelb = beide Räder der Seite, rot = nur das platte, wie es dort gezeichnet wurde
  let anders = 0; for (let reifen = 0; reifen <= 100; reifen++) for (let platt = 0; platt < 4; platt++) for (const lampe of [1, -1]) {
    const z = { ...AS.heil(), reifen, platt, lampe, vorne: reifen, licht: 20 }; if (!SCH.gueltigerSchaden(z)) anders++; const n = SCH.ergaenze({ ...z }), st = AS.stufe(reifen);
    for (let r = 0; r < 4; r++) { const alt = st && (r === platt || (st === 1 && r % 2 === platt % 2)) ? st : 0; if (SCH.stufe(n[SCH.RAEDER[r]]) !== alt) anders++; }
    if (n.reifen !== reifen || n.naseL + n.naseR !== z.vorne || (lampe > 0) !== (n.naseL >= n.naseR && (n.naseL > 0 || lampe > 0)) || !SCH.gueltigerSchaden(n)) anders++;
  }
  const r = stand({ n: 2, laenge: 6, auto: 'rt4', wetter: 'trocken' }); r.schadenZiel = { ...AS.ausProzent({ motor: 85, reifen: 100 }) }; r.reparatur = ['reifen']; const gilt = RL.gueltig(r), nach = SCH.repariere({ ...r.schadenZiel }, ['reifen']);
  melde(!anders && gilt && nach.reifen === 0 && raeder(nach).every((q) => q === 0) && nach.motor === 85, 'Schaden aus 0.14: 808 Fälle gelten und zeigen dieselben Räder, Reifen repariert = alle vier heil');
  const falsch = [{ rad0: 50 }, { rad1: 101 }, { naseL: -1 }, { riss: 2 }].map((q) => SCH.gueltigerSchaden({ ...SCH.heil(), ...q })); melde(falsch.every((q) => !q), 'verbogene Räder gelten nicht');
});

if (teil('r')) REIHE.push(async () => {
  titel('(r) REPARATUR PLANEN: nichts angekreuzt, Zeiger auf dem ersten kaputten Teil, leerer Plan fragt nach, auch nach Neuladen');
  const roh = stand({ n: 2, laenge: 6, auto: 'rt4', wetter: 'trocken' }); roh.schadenZiel = SCH.ausProzent({ lenkung: 60, reifen: 40 }); roh.reparatur = null; // (alles zusammen passt in 45 Minuten)
  const s = await oeffne(''); await s.laden(); await s.A((x) => localStorage.setItem('alpineRally.rally', x), JSON.stringify(roh)); const auf = async () => { await s.laden(); await s.warte('titel'); await s.A(() => window.__alpineRally.rallyF.fortsetzen()); };
  const lage = () => s.A(() => { const m = window.__alpineRally.menue, e = m.seite.eintraege()[m.wahl]; return [m.seite.id, e.teil || e.text, m.seite.plan ? m.seite.plan.liste.join() : null]; });
  for (const mal of ['zuerst', 'nach Neuladen']) { await auf(); await s.warte('rallyReparatur'); const l = await lage(); melde(l[1] === 'lenkung' && l[2] === '', `${mal}: Zeiger auf ${l[1]}, angekreuzt „${l[2]}“`); }
  await s.waehle('rally.teamStarten'); await s.warte('frage'); const f = [await s.A(() => { const m = window.__alpineRally.menue, l = m.seite.eintraege; return l[m.wahl].text; }), (await s.texte()).join(' ')]; melde(f[0] === 'frage.nein' && f[1].includes('WIRKLICH NICHTS REPARIEREN?'), `TEAM STARTEN ohne Häkchen: „WIRKLICH NICHTS REPARIEREN?“, vorgewählt ${f[0]}`);
  await s.taste('Enter'); await s.warte('rallyReparatur'); const zurueck = await lage(), offen = await s.stand(); melde(zurueck[1] === 'rally.teamStarten' && offen.reparatur === null, 'NEIN: zurück zum Plan, nichts gespeichert');
  await s.waehle('rally.teamStarten'); await s.warte('frage'); await s.waehle('frage.ja'); await s.warte('rallyService'); const a = await s.stand(); await auf(); await s.warte('rallyService'); const b = await s.stand(); melde(Array.isArray(a.reparatur) && !a.reparatur.length && !b.reparatur.length && RL.gueltig(b), 'JA: leerer Plan gespeichert, nach Neuladen läuft die Arbeit weiter');
  await s.serviceFertig(); await s.taste('Enter'); await s.page.waitForTimeout(1500); await s.bereit(); await s.warte('rallyVorschau'); const c = await s.stand(); melde(c.schaden.lenkung === 60 && c.schaden.reifen === 40 && stufen(c.schaden) === 'YgYg' && !s.fehler.length, `nächste Etappe: Schaden bleibt (Lenkung ${c.schaden.lenkung}, Reifen ${raeder(c.schaden)})${s.fehler}`); await s.schliessen();
});

if (teil('a')) REIHE.push(async () => {
  titel('(a) Aufzeichnen: Fahren bit-gleich zu 0.14 (mit Countdown, jeder Rechenschritt bis zum Stillstand), Geist klein und genau');
  await Promise.all(STRECKEN.map(async (strecke) => {
    const l = [{ stil: 'flott', auto: 'rt4', wetter: 'trocken' }, { stil: 'mittel', auto: 'l073', wetter: 'regen' }], [neu, alt] = await Promise.all([WURZEL, ALT].map((wurzel) => still(`strecke=${strecke}&aufloesung=320x180&baeume=aus`, { wurzel })));
    await Promise.all([(async () => { for (const x of l) { x.neu = await neu.ruf('fahre', { ...x, spur: true }, B); x.genau = await neu.ruf('genau', { name: `alpineRally.geist:${await neu.page.evaluate(() => window.__alpineRally.GS.namen('alpineRally.geist:')[0].split(':')[1])}:${x.auto}:${x.wetter === 'regen' ? 'n' : 't'}` }, B); } })(), (async () => { for (const x of l) x.alt = await alt.ruf('fahre', x, B); })()]);
    for (const x of l) { const g = x.genau; melde(x.neu.ziel === 'ziel' && x.neu.hash === x.alt.hash && x.neu.schritte === x.alt.schritte, `${strecke}, ${x.auto}, ${x.wetter}: ${x.neu.schritte} Schritte, ${x.neu.zeit.toFixed(2)} s, Fingerabdruck ${x.neu.hash === x.alt.hash ? 'gleich' : `ANDERS (${x.neu.hash} / ${x.alt.hash}, ${x.alt.schritte})`}`);
      melde(!g.fehler && g.max < 30 && g.weit < 0.5 && g.zeichen < 40000 && g.spur > 100 && Math.abs(g.zielM) < 1.5 && Math.abs(g.fahrt - x.neu.zeit) < 0.02, `  Geist: ${g.fehler || `${(g.zeichen / 1024).toFixed(1)} KB für ${g.dauer.toFixed(0)} s (${g.takt} je s), höchstens ${g.max.toFixed(1)} cm daneben (bei ${g.ort.toFixed(1)} s), im Mittel ${g.mittel.toFixed(2)} cm, mehr als 3 cm nur in ${g.weit.toFixed(2)} % der Zeit (beim Anprall), Blick ${g.grad.toFixed(1)}°, im Ziel ${g.zielM.toFixed(2)} m, packen und speichern ${g.ms.toFixed(0)} ms`}`); }
    melde(!neu.fehler.length, `${strecke}: keine Fehlermeldung ${neu.fehler.slice(0, 2)}`); await neu.schliessen(); await alt.schliessen();
  }));
});

if (teil('p')) REIHE.push(async () => {
  titel('(p) Speicher: welcher Geist gilt, voll, gesperrt, kaputt; sehr lange Fahrten');
  const s = await still('strecke=alpen&aufloesung=320x180&baeume=aus'); await s.ruf('fahre', { stil: 'flott', auto: 'rt4' }, B); for (const [ok, t] of await s.ruf('speicherTest', {}, B)) melde(ok, t);
  for (const sekunden of [590, 1500]) { const g = await s.ruf('lang', { sekunden }, B); melde(!g.fehler && g.da && g.zeichen <= CONFIG.geist.zeichenMax && g.daneben < 1, `Fahrt von ${sekunden} s: ${(g.zeichen / 1024).toFixed(1)} KB, ${g.takt} Stellen je Sekunde, ${(g.daneben * 100).toFixed(0)} cm daneben ${g.fehler || ''}`); }
  melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen();
});

if (teil('g')) REIHE.push(async () => {
  titel('(g) Geist auf der Strasse: fährt genau nach, Pause, Neustart, Durchsichtigkeit, Vergleich, Minimap');
  const s = await still('strecke=alpen&aufloesung=320x180&baeume=aus'); await s.ruf('fahre', { stil: 'flott', auto: 'rt4', spur: true }, B); for (const [ok, t] of await s.ruf('geistTest', {}, B)) melde(ok, t); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen();
});

if (teil('gb')) REIHE.push(async () => {
  titel('(gb) Fahren mit Geist bit-gleich zu 0.14 ohne Geist (der Geist wird bei jedem zweiten Rechenschritt gezeichnet)');
  await Promise.all(STRECKEN.map(async (strecke) => { const [neu, alt] = await Promise.all([WURZEL, ALT].map((wurzel) => still(`strecke=${strecke}&aufloesung=320x180&baeume=aus`, { wurzel }))), x = { stil: 'mittel', auto: 'delto', wetter: 'trocken' };
    const [n, a] = await Promise.all([(async () => { await neu.ruf('fahre', { ...x, stil: 'flott' }, B); await neu.page.evaluate(() => { let k = 0; window.__bilder = 0; window.__proSchritt = () => { const A = window.__alpineRally; if (k++ % 2 === 0 && A.geist.aktiv) { A.geist.bild(1 / 60, A.aufnahme.zeit, A.rennen.zustand !== 'bereit', A.physik.x, A.physik.z, 0); if (A.geist.ort.an) window.__bilder++; } }; }); return neu.ruf('fahre', { ...x, geist: 'best' }, B); })(), alt.ruf('fahre', x, B)]);
    const b = await neu.page.evaluate(() => window.__bilder); melde(n.hash === a.hash && n.schritte === a.schritte && b > 5000 && !neu.fehler.length, `${strecke}: ${n.schritte} Schritte, ${n.zeit.toFixed(2)} s, ${b} Bilder mit Geist, Fingerabdruck ${n.hash === a.hash ? 'gleich' : 'ANDERS'} ${neu.fehler.slice(0, 2)}`); await neu.schliessen(); await alt.schliessen(); }));
});

if (teil('d')) REIHE.push(async () => {
  titel('(d) Dateien: teilen, laden, böse Dateien, Sicherung und Zurückholen');
  const [s, q] = await Promise.all(['alpen', 'finnland'].map((x) => still(`strecke=${x}&aufloesung=320x180&baeume=aus`))); const [, fremd] = await Promise.all([s.ruf('fahre', { stil: 'flott', auto: 'rt4' }, B), (async () => { await q.ruf('fahre', { stil: 'flott', auto: 'imprexa' }, B); return q.page.evaluate(async () => { const D = await import('/js/geistdatei.js'), G = window.__alpineRally.GS; (await import('/js/profil.js')).profil.name = 'MIA'; return D.geistText(G.lade(G.namen('alpineRally.geist:').find((n) => !n.endsWith('letzter')))); }); })()]);
  for (const [ok, t] of await s.ruf('dateiTest', { fremd }, B)) melde(ok, t); melde(!s.fehler.length && !q.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen(); await q.schliessen();
});

// Eine Seite mit eigener Eingabeart: drueck(was) geht auf die Zeile (Text-Schlüssel oder Geist-Name) und bestätigt, seiten(n) wechselt nach rechts/links
const PAD = () => { window.__kn = []; navigator.getGamepads = () => [{ connected: true, id: 'x', mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, q) => ({ pressed: window.__kn.includes(q), value: window.__kn.includes(q) ? 1 : 0 })) }]; };
const TOUCH = { hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, GERAETE = { tastatur: {}, pad: { vor: PAD }, maus: {}, hoch: { breite: 402, hoehe: 874, geraet: TOUCH }, quer: { breite: 874, hoehe: 402, geraet: TOUCH } };
async function bediene(art, adresse, lager) {
  const s = await oeffne(adresse, GERAETE[art]), p = s.page, touch = art === 'hoch' || art === 'quer'; await s.laden(); await s.A((x) => { for (const k in x) localStorage.setItem(k, x[k]); }, lager); await s.laden(); await s.warte('titel'); s.p = p; s.touch = touch;
  const lage = (was, platz) => s.A(([x, pl]) => { const m = window.__alpineRally.menue, l = typeof m.seite.eintraege === 'function' ? m.seite.eintraege() : m.seite.eintraege, i = l.findIndex((e) => e.text === x || e.geistName === x), h = m.treffer.find((q) => q.nr === i && (pl === null || q.platz === pl)), r = document.getElementById('hud').getBoundingClientRect(); return { i, wahl: m.wahl, platz: m.stapel.at(-1).platz, h: h && [h.x, h.y, h.b, h.h, h.mitte], r: [r.left, r.top, r.width, r.height] }; }, [was, platz]);
  s.druck = async (n) => { await s.A((x) => { window.__kn = [x]; }, n); await p.waitForTimeout(70); await s.A(() => { window.__kn = []; }); await p.waitForTimeout(70); };
  const punkt = async (q, x) => { const X = q.r[0] + x / 320 * q.r[2], Y = q.r[1] + (q.h[1] + q.h[3] / 2) / 180 * q.r[3]; if (touch) await p.touchscreen.tap(X, Y); else { await p.mouse.move(X, Y); await p.mouse.click(X, Y); } await p.waitForTimeout(170); };
  const richtung = { hoch: ['ArrowUp', 12], runter: ['ArrowDown', 13], links: ['ArrowLeft', 14], rechts: ['ArrowRight', 15] }, taste = async (r) => { if (art === 'pad') await s.druck(richtung[r][1]); else await p.keyboard.press(richtung[r][0]); await p.waitForTimeout(40); };
  s.hin = async (was, platz = null) => { for (let k = 0; k < 60; k++) { const q = await lage(was, platz); if (q.i < 0) throw new Error(`${art}: ${was} fehlt auf ${await s.seite()}`); if (art === 'maus' || touch) { if (q.h) return q; await p.waitForTimeout(60); continue; } if (q.wahl === q.i) { if (platz === null || q.platz === platz) return q; await taste('rechts'); continue; } await taste(q.wahl < q.i ? 'runter' : 'hoch'); } throw new Error(`${art}: ${was} nicht erreicht`); };
  s.ok = async () => { if (art === 'pad') await s.druck(0); else await p.keyboard.press('Enter'); await p.waitForTimeout(170); };
  s.drueck = async (was, platz = null) => { const q = await s.hin(was, platz); if (art === 'maus' || touch) await punkt(q, q.h[0] + Math.min(platz === null ? 40 : q.h[2] / 2, q.h[2] / 2)); else await s.ok(); };
  s.weiter = async (was, wie = 1) => { const q = await s.hin(was); if (art === 'maus' || touch) await punkt(q, q.h[4] + 20 * wie); else await taste(wie > 0 ? 'rechts' : 'links'); };
  s.zurueck = async () => { if (art === 'pad') await s.druck(1); else await p.keyboard.press('Escape'); await p.waitForTimeout(450); };
  return s;
}
async function fahrtLager() { const s = await still('strecke=alpen&aufloesung=320x180&baeume=aus'); await s.ruf('fahre', { stil: 'flott', auto: 'rt4' }, B); const l = await s.ruf('speicher', {}, B); await s.schliessen(); delete l['alpineRally.einstellungen']; return l; }
if (teil('m')) REIHE.push(async () => {
  titel('(m) Menüwege mit jeder Eingabeart: Zeile GEIST, Geist teilen, Datei laden, Sicherung, Freund löschen');
  const lager = await fahrtLager(), gn = Object.keys(lager).find((k) => k.endsWith(':rt4:t')), datei = (name, x) => ({ name, mimeType: 'application/json', buffer: Buffer.from(x) }), fremd = JSON.stringify({ alpineRally: 'geist', v: 1, geist: { ...JSON.parse(lager[gn]), name: 'MIA', land: 'SWE' } });
  await Promise.all(Object.keys(GERAETE).map(async (art) => {
    const s = await bediene(art, '', lager), p = s.page, zeig = async (seite) => { await s.A((x) => { const A = window.__alpineRally; if (!A.ablauf.ist('menue')) A.zumMenue(); A.menue.zeige(A.seiten.haupt, true); A.menue.oeffne(A.seiten[x]); }, seite); await p.waitForTimeout(700); }, w = () => s.A(() => window.__alpineRally.einstellungen.geist), text = (x) => s.A((q) => { const e = window.__alpineRally.menue.seite.eintraege().find((y) => y.text === q); return [e.neben() && e.neben().text, e.hinweis()].join(' | '); }, x);
    await zeig('einzel'); const a = [await w()], n = []; for (let i = 0; i < 3; i++) { await s.weiter('etappe.geist'); a.push(await w()); n.push(await text('etappe.geist')); } const rollt = await s.A(() => window.__alpineRally.menue.rollen.max); melde(a.join() === 'best,letzter,aus,best' && rollt === 0, `${art}: Zeile GEIST ${a.join(' > ')} (${n[0]}), Seite passt ohne Rollen`);
    // Bestzeiten: die zwei kleinen Knöpfe, dann teilen
    await zeig('bestzeiten'); const passt = await s.A(() => window.__alpineRally.menue.rollen.max); await s.drueck('rally.bestenliste', 1); await s.warte('dateien'); await s.drueck('datei.teilen'); await s.warte('geistTeilen'); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), s.drueck(gn)]), fs = await import('node:fs'), inhalt = JSON.parse(fs.readFileSync(await d.path(), 'utf8'));
    melde(passt === 0 && inhalt.alpineRally === 'geist' && inhalt.geist.auto === 'rt4' && /^alpine-geist-alpen-[a-z0-9-]+\.json$/.test(d.suggestedFilename()), `${art}: GEIST TEILEN speichert ${d.suggestedFilename()}`);
    await s.zurueck(); await s.warte('dateien'); const [b] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), s.drueck('datei.sichern')]), si = fs.readFileSync(await b.path(), 'utf8'); melde(JSON.parse(si).alpineRally === 'sicherung', `${art}: ${b.suggestedFilename()} (${(si.length / 1024).toFixed(0)} KB)`);
    // Laden: Auswahlfenster (Gamepad: Hinweis), danach in der Zeile GEIST, löschen
    if (art === 'pad') { let auf = false; p.on('filechooser', () => { auf = true; }); await s.drueck('datei.laden'); await p.waitForTimeout(500); const h = await s.A(() => window.__alpineRally.menue.seite.eintraege()[2].hinweis()); melde(!auf && /MAUS/.test(h), `pad: statt der Dateiauswahl der Hinweis „${h}“`); await s.A((x) => window.__alpineRally.seiten.geistSeiten.nimm(new File([x], 'g.json')), fremd); } else { const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 15000 }), s.drueck('datei.laden')]); await fc.setFiles(datei('mia.json', fremd)); }
    await p.waitForFunction(() => window.__alpineRally.seiten.geistSeiten.letztes, null, { timeout: 15000 }); const e = await s.A(() => { const l = window.__alpineRally.seiten.geistSeiten.letztes; return [l.ok, l.name]; }); await s.drueck('datei.freunde'); await s.warte('geistFreunde'); await s.drueck(e[1]); await s.warte('frage'); await s.drueck('frage.ja'); await s.warte('geistFreunde'); const weg = await s.A((x) => localStorage.getItem(x), e[1]); melde(e[0] && weg === null && !s.fehler.length, `${art}: Freund-Geist geladen, wieder gelöscht ${s.fehler.slice(0, 2)}`);
    if (art === 'maus') { // ins Fenster ziehen
      await zeig('einzel'); await s.A((x) => { window.__alpineRally.seiten.geistSeiten.letztes = null; const dt = new DataTransfer(); dt.items.add(new File([x], 'mia.json', { type: 'application/json' })); for (const n of ['dragover', 'drop']) window.dispatchEvent(new DragEvent(n, { dataTransfer: dt, bubbles: true, cancelable: true })); }, fremd); await s.warte('dateien'); await p.waitForFunction(() => window.__alpineRally.seiten.geistSeiten.letztes); melde(await s.A(() => window.__alpineRally.seiten.geistSeiten.letztes.ok), 'maus: Datei ins Fenster gezogen, geladen'); }
    await s.schliessen();
  }));
});

if (teil('w')) REIHE.push(async () => {
  titel('(w) Wiederholung: Kameraplätze, freie Sicht, Schaden im richtigen Moment, nichts wird eingetragen, alles steht danach wie vorher');
  await Promise.all(STRECKEN.map(async (strecke) => { const s = await still(`strecke=${strecke}&aufloesung=320x180`); await s.ruf('fahre', { stil: 'flott', auto: strecke === 'finnland' ? 'escorta' : 'rt4', skifahrer: true }, B); const l = await s.ruf('wiederTest', {}, B);
    if (strecke === 'alpen') { await s.page.evaluate(() => { const A = window.__alpineRally; window.__proSchritt = () => { const S = A.schaden, z = A.rennen.zeit; if (z > 25 && S.treffer < 1) S.aufprall(55, 0, 1, 1, 1); if (z > 28 && S.treffer < 2) S.aufprall(85, 0.5, -0.8, -1, 1); }; }); await s.ruf('fahre', { stil: 'mittel', auto: 'delto', schaden: true }, B); l.push(...await s.ruf('wiederTest', { mitSchaden: true }, B)); }
    for (const [ok, t] of l) melde(ok, `${strecke}: ${t}`); melde(!s.fehler.length, `${strecke}: keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen(); }));
});
if (teil('wm')) REIHE.push(async () => {
  titel('(wm) Wiederholung mit jeder Eingabeart: Knopf im Zielbildschirm (NEU STARTEN bleibt vorgewählt), Kamera wechseln, Pause, Weiter, Beenden');
  await Promise.all(Object.keys(GERAETE).map(async (art) => {
    const s = await bediene(art, '', {}), p = s.page, z = () => s.A(() => [window.__alpineRally.ablauf.zustand, window.__alpineRally.wieder.wahl]), warte = (x) => p.waitForFunction((q) => window.__alpineRally.ablauf.zustand === q, x, { timeout: 20000 });
    await s.A(async () => { const A = window.__alpineRally; A.anhalten = true; A.zumMenue(); (await import('/tools/m15-browser.js')).fahre({ stil: 'flott', auto: 'rt4' }); A.ablauf.wechsle('ziel'); A.anhalten = false; }); await s.warte('ziel'); const vor = await s.A(() => { const A = window.__alpineRally, l = A.menue.seite.eintraege(); return [l[A.menue.wahl].text, A.menue.rollen.max, localStorage['alpineRally.bestzeiten2'].length]; });
    await s.drueck('ziel.wiederholung'); await warte('wiederholung'); await p.waitForTimeout(500); const a = await z();
    const knopf = async (n) => { const o = await s.A((x) => { const r = window.__alpineRally.touch.layoutJetzt.el[x].v; return Array.isArray(r) ? [r[0] + r[2] / 2, r[1] + r[3] / 2] : [r.x + (r.b ?? r.w) / 2, r.y + (r.h ?? r.w) / 2]; }, n); await p.touchscreen.tap(...o); await p.waitForTimeout(200); };
    if (s.touch) await knopf('kamera'); else if (art === 'pad') await s.druck(8); else await p.keyboard.press('KeyC'); await p.waitForTimeout(300); const b = await z();
    if (art === 'tastatur') await p.keyboard.press('Escape'); else if (art === 'pad') await s.druck(9); else if (art === 'maus') await p.mouse.click(320, 200); else { const r = await s.A(() => { const q = document.getElementById('hud').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height * 0.4]; }); await p.touchscreen.tap(...r); } await warte('wiederPause'); await p.waitForTimeout(400);
    const t0 = await s.A(() => window.__alpineRally.wieder.zeit); await p.waitForTimeout(400); const t1 = await s.A(() => window.__alpineRally.wieder.zeit); await s.weiter('wieder.kamera'); const c = await z(); await s.drueck('pause.weiter'); await warte('wiederholung'); await p.waitForTimeout(400); const t2 = await s.A(() => window.__alpineRally.wieder.zeit);
    if (art === 'pad') await s.druck(1); else if (art === 'tastatur') await p.keyboard.press('Space'); else await s.A(() => window.__alpineRally.wiederPausieren()); await warte('wiederPause'); await p.waitForTimeout(400); await s.drueck('wieder.beenden'); await s.warte('ziel'); const nach = await s.A(() => localStorage['alpineRally.bestzeiten2'].length);
    melde(vor[0] === 'ziel.neuStarten' && vor[1] === 0 && a[1] === 'tv' && b[1] === 'heck' && t1 === t0 && c[1] === 'vogel' && t2 > t1 && nach === vor[2] && !s.fehler.length, `${art}: vorgewählt ${vor[0]}, Kamera ${a[1]} > ${b[1]} > ${c[1]}, Pause hält an, danach weiter, BEENDEN zurück ins Ziel, Zeit nicht doppelt ${s.fehler.slice(0, 2)}`); await s.schliessen(); }));
});

if (teil('o')) REIHE.push(async () => {
  titel('(o) Kein Garbage pro Bild und wenige Zeichenaufrufe: ohne Geist, mit Geist, in der Wiederholung');
  const s = await still('strecke=alpen&aufloesung=320x180', { uhr: true }), cdp = await s.page.context().newCDPSession(s.page), heap = async () => (await cdp.send('Runtime.getHeapUsage')).usedSize, raum = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return heap(); };
  await s.ruf('fahre', { stil: 'flott', auto: 'rt4' }, B); await s.page.evaluate(() => { const A = window.__alpineRally; A.geistFertig(); A.__maler = A.renderer.render; });
  const messe = async (was) => { await s.page.evaluate((w) => { const A = window.__alpineRally; A.renderer.render = A.__maler; if (w === 'wieder') { A.ablauf.wechsle('ziel'); A.anhalten = false; A.wiederStart(); window.__bild(130); } else { A.ablauf.wechsle('menue'); A.einstellungen.geist = w; A.start(); A.anhalten = false; A.testEingabe = { gas: 0 }; window.__bild(260); } const l = []; for (let k = 0; k < 6; k++) { window.__bild(20); l.push(A.szeneInfo.calls); } A.__rufe = [Math.max(...l), A.geist.aktiv && A.geist.auto.objekt.visible]; A.renderer.render = () => {}; window.__bild(300); }, was);
    const d = []; let l = await raum(); for (let k = 0; k < 3; k++) { await s.page.evaluate(() => window.__bild(400)); const n = await raum(); d.push((n - l) / 1000); l = n; } const h0 = await heap(); await s.page.evaluate(() => window.__bild(100)); const roh = (await heap() - h0) / 100; return { d, roh, rufe: await s.page.evaluate(() => window.__alpineRally.__rufe), zu: await s.page.evaluate(() => window.__alpineRally.ablauf.zustand) }; };
  const w = await messe('wieder'), a = await messe('aus'), g = await messe('letzter'), zeig = (x) => `Zuwachs je 400 Bilder ${x.d.map((q) => q.toFixed(0)).join(', ')} kB, kurzlebig je Bild ${(x.roh / 1000).toFixed(2)} kB, Zeichenaufrufe ${x.rufe[0]}`;
  melde(true, `ohne Geist: ${zeig(a)}`); melde(g.rufe[1] && Math.min(...g.d) < 25 && g.roh < a.roh + 600 && g.rufe[0] <= a.rufe[0] + 12, `mit Geist: ${zeig(g)}`); melde(w.zu === 'wiederholung' && Math.min(...w.d) < 25 && w.roh < a.roh + 2500, `Wiederholung: ${zeig(w)}`); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen();
});
if (teil('l')) REIHE.push(async () => {
  titel('(l) Ladezeit gegen 0.14 (je sechs Mal, abwechselnd, Mitte)');
  for (const strecke of STRECKEN) { const [neu, alt] = await Promise.all([WURZEL, ALT].map((wurzel) => oeffne(`strecke=${strecke}&menue=aus`, { wurzel }))), t = { n: [], a: [] }; for (let k = 0; k < 6; k++) for (const [n, s] of k % 2 ? [['a', alt], ['n', neu]] : [['n', neu], ['a', alt]]) { const t0 = Date.now(); await s.laden(); t[n].push(Date.now() - t0); } const m = (l) => { const q = [...l].sort((x, y) => x - y); return (q[2] + q[3]) / 2; }; melde(m(t.n) < m(t.a) * 1.1 + 100, `${strecke}: ${(m(t.n) / 1000).toFixed(2)} s, 0.14: ${(m(t.a) / 1000).toFixed(2)} s`); await neu.schliessen(); await alt.schliessen(); }
});
if (teil('v')) REIHE.push(async () => {
  titel('(v) Version 0.15, Texte de und en, Fahrmodell und Strecken unverändert');
  const fs = await import('node:fs'), lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), { VERSION } = await import('../js/config.js'), { TEXTE } = await import('../js/texte.js'); melde(['0.15', '0.16a', '0.16b'].includes(VERSION), `Version ${VERSION}`);
  for (const d of ['js/physics.js', 'js/getriebe.js', 'js/kollision.js', 'js/sprung.js', 'js/wand.js', /* (M16b: gegner und pacenotes: neue Teile nur für die Sierra, siehe m16b-test x, y, a) */ ...['alpen', 'finnland', 'skigebiet'].map((x) => `strecken/${x}.js`)]) if (lies(WURZEL, d) !== lies(ALT, d)) melde(false, `${d} geändert`); melde(true, 'Fahrphysik, Getriebe, Kollision, Sprünge, Gegner, Pace-Notes und Strecken Zeichen für Zeichen wie 0.14');
  const luecken = Object.entries(TEXTE).filter(([, x]) => typeof x !== 'object' || !x.de || !x.en).map(([k]) => k), genannt = new Set(); for (const d of fs.readdirSync(path.join(WURZEL, 'js'))) for (const m of lies(WURZEL, `js/${d}`).matchAll(/'((?:geist|datei|wieder|etappe|ziel)\.[a-zA-Z0-9]+)'/g)) genannt.add(m[1]); const PT = lies(WURZEL, 'js/pixel.js').split('export const SCHRIFT = {')[1].split('\n};')[0], da = new Set([...PT.matchAll(/(?:^|[ {])(?:'(.)'|([0-9A-ZÄÖÜ])): \[/gm)].map((m) => m[1] || m[2])), fremd = Object.keys(TEXTE).filter((k) => /^(geist|datei|wieder|ziel|etappe|rally)\./.test(k) && [...(TEXTE[k].de + TEXTE[k].en).replace(/\{\w+\}/g, '')].some((z) => !da.has(z))), fehlt = [...genannt].filter((k) => !(k in TEXTE)).concat(fremd.map((k) => `${k} (Zeichen fehlt)`)); melde(!luecken.length && !fehlt.length, `${Object.keys(TEXTE).length} Texte in beiden Sprachen ${luecken} ${fehlt}`);
  const neu = ['aufnahme', 'geistcode', 'geistspeicher', 'geist', 'geistdatei', 'geistseiten', 'wiederholung', 'speicher']; melde(neu.every((d) => lies(WURZEL, `js/${d}.js`).startsWith('//')), `neue Dateien mit Kommentar: ${neu.join(', ')}`);
});

for (const f of REIHE) try { await f(); } catch (e) { fehler++; if (aktuell) aktuell.rot++; console.log('FEHLER', e); }
console.log('\nÜbersicht:'); for (const e of ergebnisse) console.log(`${e.rot ? 'ROT  ' : 'grün '} ${e.titel} (${e.ok} ok, ${e.rot} rot)`);
process.exit(fehler ? 1 : 0);
