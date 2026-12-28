// Meilenstein 15 prüfen (Geisterauto, Wiederholung, Räder, Reparatur):  node tools/m15-test.mjs --alt <ordner 0.14> [--nur s,r,...]
// (0.14: git worktree add <ordner> f6838fd). Chromium mit Software-Grafik; Gamepad, Touch und Handy-Formate nur emuliert.
// s Räder einzeln und Schaden (Zufallsfolgen, Linos Fall, alte Spielstände); r Reparatur ohne Vorauswahl
import path from 'node:path';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k), ALT = path.resolve(arg('--alt') || '../alt-0.14');
if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const { stand, oeffne } = await import('./m13e-stand.mjs');
const { CONFIG } = await import('../js/config.js'), RL = await import('../js/rally.js'), SCH = await import('../js/schaden.js');
let fehler = 0, aktuell = null; const ergebnisse = [], REIHE = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (ok) aktuell.ok++; else { aktuell.rot++; fehler++; } };
const C = CONFIG.schaden, raeder = (z) => SCH.RAEDER.map((f) => z[f]), stufen = (z) => raeder(z).map((x) => 'gYR'[SCH.stufe(x)]).join('');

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

for (const f of REIHE) try { await f(); } catch (e) { fehler++; if (aktuell) aktuell.rot++; console.log('FEHLER', e); }
console.log('\nÜbersicht:'); for (const e of ergebnisse) console.log(`${e.rot ? 'ROT  ' : 'grün '} ${e.titel} (${e.ok} ok, ${e.rot} rot)`);
process.exit(fehler ? 1 : 0);
