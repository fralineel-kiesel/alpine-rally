// Meilenstein 15b prüfen (fünf neue Autos, Geist mit Umriss):  node tools/m15b-test.mjs --alt <ordner 0.15> [--nur s,f,...]
// (0.15: git worktree add <ordner> 5f14da9). Chromium mit Software-Grafik; ein echtes Handy prüft das nicht.
// s Daten der Autos (Kollision, Masse, Ids, Lacke, Felgen, Fahrmodell unverändert); f Fahren bit-gleich mit allen fünf Autos; a alte Geister, Bestzeiten, Einstellungen, Sicherung und
// laufende Rally mit Schaden aus 0.15 laden; d Schaden an jedem Auto; n Netze (keine Risse in den Zahlen, nichts ragt über Länge und Breite, Räder frei); g Umriss des Geists ohne Löcher;
// b Dreiecke, Zeichenaufrufe und Bildzeit gegen 0.15 (allein laufen lassen); v Version, Texte, Garage
import fs from 'node:fs';
import path from 'node:path';
import { WURZEL, starteSpiel } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, teil = (k) => !NUR || NUR.includes(k), ALT = path.resolve(arg('--alt') || '../alt-0.15');
if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const { stand, oeffne, still, hinein } = await import('./m13e-stand.mjs'), SCH = await import('../js/schaden.js');
let fehler = 0, aktuell = null; const ergebnisse = [], REIHE = [];
const titel = (t) => { console.log(t); aktuell = { titel: t, ok: 0, rot: 0 }; ergebnisse.push(aktuell); };
const melde = (ok, text) => { console.log(`${ok ? '  ok  ' : 'FEHLER'} ${text}`); if (ok) aktuell.ok++; else { aktuell.rot++; fehler++; } };
const AUTOS = ['rt4', 'delto', 'escorta', 'l073', 'imprexa'], B = 'm15-browser.js', lies = (w, d) => fs.readFileSync(path.join(w, d), 'utf8'), lade = (w, d) => import(`file://${w}/${d}`);
// höchstens k Aufgaben gleichzeitig
const zugleich = async (liste, k, f) => { const l = [...liste]; await Promise.all(Array.from({ length: k }, async () => { while (l.length) await f(l.shift()); })); };

if (teil('s')) REIHE.push(async () => {
  titel('(s) Daten: Fahrmodell, Kollision, Länge und Breite, Ids und Lacke wie 0.15; Felgen je Auto eigen');
  const [N, A] = await Promise.all([WURZEL, ALT].map((w) => lade(w, 'js/autos.js'))), [CN, CA] = await Promise.all([WURZEL, ALT].map((w) => lade(w, 'js/config.js')));
  for (const d of ['js/physics.js', 'js/kollision.js', 'js/getriebe.js', 'js/sprung.js', 'js/wand.js', 'js/schaden.js', 'js/fahrprofil.js', 'js/geistcode.js', 'js/geistspeicher.js', 'js/geistdatei.js', 'js/rally.js', 'js/bestzeiten.js', ...['alpen', 'finnland', 'skigebiet'].map((x) => `strecken/${x}.js`)]) if (lies(WURZEL, d) !== lies(ALT, d)) melde(false, `${d} geändert`);
  melde(true, 'Physik, Kollision, Getriebe, Schaden, Geist-Dateien, Rally, Bestzeiten und Strecken Zeichen für Zeichen wie 0.15');
  const ohne = (C) => { const c = { ...C.CONFIG }; delete c.autoOptik; delete c.geist; return JSON.stringify(c, (k, x) => (k === 'haube' && x && x.autos ? { ...x, autos: 0 } : x)); /* (Motorhauben-Kamera: für zwei Autos etwas höher) */ }, g = (C) => { const { proSekunde, dauerMax, ausrollen, zeichenMax, datei, bleibt } = C.CONFIG.geist; return JSON.stringify([proSekunde, dauerMax, ausrollen, zeichenMax, datei, bleibt]); };
  melde(ohne(CN) === ohne(CA) && g(CN) === g(CA), 'js/config.js: ausser Aussehen von Autos und Geist (und der Höhe der Motorhauben-Kamera) kein Wert anders');
  melde(Object.keys(N.AUTO_MODELLE).join() === Object.keys(A.AUTO_MODELLE).join(), `Autos: ${Object.keys(N.AUTO_MODELLE).join(', ')}`);
  for (const id of AUTOS) {
    const n = N.AUTO_MODELLE[id], a = A.AUTO_MODELLE[id], gl = (k) => JSON.stringify(n[k]) === JSON.stringify(a[k]);
    melde(['kollision', 'lackierungen', 'fahrprofil', 'kurz', 'name', 'nummer', 'werte', 'staub', 'schwerpunktHoehe'].every(gl) && n.masse.laenge === a.masse.laenge && n.masse.breite === a.masse.breite && n.raeder.radius === a.raeder.radius, `${n.name}: Kollision ${n.kollision.laenge} x ${n.kollision.breite}, Masse ${n.masse.laenge} x ${n.masse.breite} m, ${n.lackierungen.length} Lacke, Name, Fahrprofil und Werte wie 0.15`);
    melde(n.lackierungen.every((l) => CN.CONFIG.autoOptik.lackierungen[l] && n.muster[l]), `${n.name}: Farben und eigenes Muster für ${n.lackierungen.join(', ')}`);
  }
  const felgen = AUTOS.map((id) => { const f = N.AUTO_MODELLE[id].raeder.felge; return `${f.art} ${f.n} ${f.farbe}`; }); melde(new Set(felgen).size === 5, `Felgen: ${felgen.join('; ')}`);
});

if (teil('f')) REIHE.push(async () => {
  titel('(f) Fahren bit-gleich zu 0.15 mit allen fünf Autos (jeder Rechenschritt)');
  const F = [...AUTOS.map((auto) => ({ strecke: 'alpen', auto, wetter: 'trocken' })), { strecke: 'finnland', auto: 'l073', wetter: 'regen' }, { strecke: 'skigebiet', auto: 'rt4', wetter: 'regen' }];
  await zugleich(F, 2, async (f) => { const r = await Promise.all([WURZEL, ALT].map(async (wurzel) => { const s = await still(`strecke=${f.strecke}&aufloesung=320x180&baeume=aus`, { wurzel }), x = await s.ruf('fahre', { stil: 'flott', auto: f.auto, wetter: f.wetter, schaden: true }, B); x.f = s.fehler.slice(0, 2); await s.schliessen(); return x; }));
    melde(r[0].hash === r[1].hash && r[0].schritte === r[1].schritte && !r[0].f.length, `${f.strecke}, ${f.auto}, ${f.wetter}: ${r[0].schritte} Schritte, ${r[0].zeit.toFixed(2)} s, Fingerabdruck ${r[0].hash === r[1].hash ? 'gleich' : 'ANDERS'} ${r[0].f}`); });
});

if (teil('a')) REIHE.push(async () => {
  titel('(a) Gespeichertes aus 0.15: Geister, Bestzeiten, Lack, Sicherung, Geist-Datei, Rally mit Schaden');
  const ALTLACK = { rt4: 'gletscher', delto: 'rosso', escorta: 'kanarie', l073: 'l073Eis', imprexa: 'imprexaRot' }, lager = {}, dateien = [];
  await zugleich(AUTOS, 3, async (auto) => { // jedes Auto fährt in 0.15 mit eigenem Lack ins Ziel und speichert
    const s = await still('strecke=alpen&aufloesung=320x180&baeume=aus', { wurzel: ALT }); await s.page.evaluate(([a, l]) => { const E = window.__alpineRally.einstellungen; E.lacke = { ...E.lacke, [a]: l }; }, [auto, ALTLACK[auto]]); await s.ruf('fahre', { stil: 'flott', auto }, B);
    const x = await s.page.evaluate(async () => { const A = window.__alpineRally; A.geistFertig(); const D = await import('/js/geistdatei.js'), G = A.GS, g = G.lade(G.namen('alpineRally.geist:').find((n) => !n.endsWith('letzter'))); return { lager: { ...localStorage }, datei: D.geistText(g), sicherung: D.sicherungText() }; }); for (const k in x.lager) if (!/letzter$/.test(k) || auto === 'imprexa') { if (k.includes('bestzeit') && lager[k]) { const o = JSON.parse(lager[k]), n = JSON.parse(x.lager[k]); const mische = (p, q) => { for (const j in q) if (p[j] && typeof p[j] === 'object' && !Array.isArray(p[j])) mische(p[j], q[j]); else p[j] = q[j]; return p; }; lager[k] = JSON.stringify(mische(o, n)); } else lager[k] = x.lager[k]; } dateien.push([auto, x.datei, x.sicherung]); await s.schliessen(); });
  const s = await still('strecke=alpen&aufloesung=320x180&baeume=aus'); const r = await s.page.evaluate(async ([l, d, lack]) => {
    const A = window.__alpineRally, D = await import('/js/geistdatei.js'), G = A.GS, BZ = await import('/js/bestzeiten.js'), aus = { geister: [], dateien: [], sich: [] }; localStorage.clear(); for (const k in l) localStorage.setItem(k, l[k]); G.vergiss();
    for (const [auto] of d) { A.ablauf.wechsle('menue'); A.wetterSetzen('trocken'); A.autoWechseln(auto); A.einstellungen.geist = 'best'; A.start({ countdown: false }); for (let i = 0; i < 600; i++) A.rennSchritt(A.SCHRITT, { gas: 0, bremse: 0, lenkung: 0 }); A.rennen.zustand = 'laeuft'; A.aufnahme.schritte = 2400; A.kamera.position.set(A.geist.lage.x || 0, 3, 0); A.geist.bild(1 / 60, 20, true, 1e4, 1e4, 0); aus.geister.push([auto, A.geist.aktiv, A.geist.auto && A.geist.auto.modell.id === `${auto}-geist` && A.geist.auto.lackName === lack[auto], BZ.ladeBestzeiten(A.etappe ? A.etappe.id : G.namen('alpineRally.geist:')[0].split(':')[1], auto).length]); }
    for (const [auto, text, sich] of d) { const e = await D.verarbeite(text); aus.dateien.push([auto, e.ok, e.grund]); const f = await D.verarbeite(sich); aus.sich.push([auto, f.ok, f.grund]); } return aus;
  }, [lager, dateien, ALTLACK]);
  melde(r.geister.every((g) => g[1] && g[2] && g[3] >= 1), `Geist und Bestzeit je Auto aus 0.15, mit altem Lack: ${r.geister.map((g) => g.join('/')).join(', ')}`); melde(r.dateien.every((x) => x[1]) && r.sich.every((x) => x[1]), `Geist-Dateien und Sicherungen aus 0.15 geladen ${[...r.dateien, ...r.sich].filter((x) => !x[1]).join('; ')}`); melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen();
  await zugleich(AUTOS, 3, async (auto) => { const q = stand({ n: 2, laenge: 6, auto }); q.lack = ALTLACK[auto]; q.schadenZiel = SCH.leseProbe('?schaden=motor:88,lenkung:65,reifen:100,licht:85,bremsen:55,federung:60'); q.reparatur = ['motor']; const h = await hinein(q, { adresse: 'aufloesung=320x180' }); await h.A(() => { window.__mal = 1; }); await h.page.waitForTimeout(500); const w = await h.A(() => [window.__alpineRally.rallyF.rally.auto, window.__alpineRally.rallyF.rally.lack, !!window.__alpineRally.buehne]); melde(w[0] === auto && w[1] === ALTLACK[auto] && w[2] && !h.fehler.length, `Rally mit Schaden geht weiter, Service-Park steht: ${w.join(', ')} ${h.fehler.slice(0, 2)}`); await h.schliessen(); });
});

if (teil('d')) REIHE.push(async () => {
  titel('(d) Schaden an jedem Auto: Dellen, alle abfallenden Teile, dunkle Lampen, platte Räder, heilen');
  await zugleich(AUTOS, 3, async (auto) => {
    const s = await still(`strecke=alpen&aufloesung=320x180&baeume=aus&auto=${auto}`), r = await s.page.evaluate(async () => {
      const A = window.__alpineRally, { baueSchadenbild } = await import('/js/schadenbild.js'), { AB, heil } = await import('/js/schaden.js'), a = A.autoModell, P = a.teilMeshes[0].geometry.attributes.position, heilAnzahl = P.count, bild = baueSchadenbild(a), z = heil(), nan = () => a.teilMeshes.some((m) => m.geometry.attributes.position.array.some((x) => !Number.isFinite(x)));
      for (const k of ['vorne', 'hinten', 'links', 'rechts', 'naseL', 'naseR', 'k_vorne', 'k_hinten', 'k_links', 'k_rechts', 'motor', 'licht', 'lenkung', 'reifen', 'federung', 'bremsen', 'rad0', 'rad1', 'rad2', 'rad3']) if (k in z) z[k] = 100; z.riss = 1; z.lampe = 1; z.ab = 0; bild.zeige(z); const kaputt = nan(), max = [0, 0]; for (const n of [bild.netze.haut]) for (let i = 0; i < n.weg.length; i++) max[0] = Math.max(max[0], Math.abs(n.weg[i]));
      const teile = Object.entries(AB).map(([n, bit]) => { const t = bild.teilNetz(bit); return [n, t ? t.geo.attributes.position.count / 3 : 0, t ? t.ort.map((x) => +x.toFixed(2)) : null]; }); z.ab = Object.values(AB).reduce((x, y) => x | y, 0); bild.zeige(z); const ab = nan(), n = bild.netze.haut; let weg = 0, da = 0; for (let i = 0; i < n.los.length; i++) if (n.los[i] && n.los[i] !== 6) { const p = n.geo.attributes.position; da++; if (Math.hypot(n.basis[i * 3] + n.weg[i * 3] - p.getX(i), n.basis[i * 3 + 1] + n.weg[i * 3 + 1] - p.getY(i)) < 1e-4) weg++; }
      const c = a.teilMeshes.find((m) => m.name === 'auto-scheinwerfer').geometry.attributes.color; let hell = 0; for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.35) hell++; const glut = a.glut.mesh.geometry.attributes, vorn = []; for (let i = 0; i < glut.position.count; i++) if (glut.aArt.getX(i) < 1.5) vorn.push(glut.position.getY(i)); A.renderer.render(A.szene, A.kamera);
      bild.zeige(heil()); const wieder = a.teilMeshes[0].geometry.attributes.position.count === heilAnzahl, rad = a.raeder.every((x) => x.lenk.scale.y === 1); bild.dispose(); return { kaputt, ab, max: max[0], teile, weg: weg === da && da > 0, hell, vorn: vorn.every((y) => y < -50), wieder, rad };
    });
    melde(!r.kaputt && !r.ab && r.max > 0.15 && r.max < 1.2 && r.weg && r.wieder && r.rad, `${auto}: grösste Delle ${(r.max * 100).toFixed(0)} cm, alle Teile fallen ab, danach wieder ganz heil`); melde(r.teile.every((t) => t[1] >= 8), `${auto}: abfallende Teile (Dreiecke, Ort) ${r.teile.map((t) => `${t[0]} ${t[1]} [${t[2]}]`).join(', ')}`); melde(r.hell === 0 && r.vorn && !s.fehler.length, `${auto}: alle Scheinwerfer dunkel (${r.hell} helle Ecken), keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen();
  });
});

if (teil('n')) REIHE.push(async () => {
  titel('(n) Netze: nichts ragt über Länge und Breite, Räder frei im Radlauf, alle Lacke malen');
  const s = await starteSpiel({ breite: 640, hoehe: 360 }); await s.page.goto(`${s.url}/tools/m15b-schau.html`); await s.page.waitForFunction(() => window.__fertig, null, { timeout: 30000 });
  for (const id of AUTOS) {
    const r = await s.page.evaluate(async (q) => { const T = await import('three'); window.__bild({ id: q, ansicht: 'vorn' }); const a = window.__auto(), m = a.modell, box = new T.Box3(); let nan = 0; for (const x of [...a.teilMeshes.filter((o) => o.name !== 'auto-batterie'), ...a.raeder.map((w) => w.dreh)]) { box.expandByObject(x); if ([...x.geometry.attributes.position.array].some((w) => !Number.isFinite(w))) nan++; }
      // Räder: kein Eck der Karosserie (ohne Radhaus innen) steckt im Reifen; Vorderräder auch voll eingeschlagen und eingefedert nicht aussen durch den Kotflügel
      const P = a.teilMeshes[0].geometry.attributes.position; let drin = 0; for (const w of a.raeder) { const p = w.lenk.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (Math.sign(x) === Math.sign(p.x) && Math.abs(x) > Math.abs(p.x) - 0.1 && Math.hypot(y - p.y, z - p.z) < m.raeder.radius - 0.005 && y > p.y - 0.2) drin++; } }
      const farben = m.lackierungen.map((l) => { a.lackierung(l); const c = a.leinwand.getContext('2d').getImageData(0, 0, a.leinwand.width, a.leinwand.height).data; let h = 0; for (let i = 0; i < c.length; i += 4) h = (h * 31 + c[i] * 65536 + c[i + 1] * 256 + c[i + 2]) | 0; return a.lackName === l ? h : NaN; }); return { l: box.max.z - box.min.z, vorn: box.max.z, hinten: box.min.z, b: box.max.x - box.min.x, h: box.max.y, u: box.min.y, M: m.masse, nan, drin, farben: new Set(farben).size === m.lackierungen.length && farben.every(Number.isFinite), n: farben.length }; }, id);
    melde(r.vorn <= r.M.laenge / 2 + 0.006 && -r.hinten <= r.M.laenge / 2 + 0.006 && r.b <= r.M.breite + 0.002 && Math.abs(r.u) < 0.002 && !r.nan, `${id}: ${r.l.toFixed(2)} x ${r.b.toFixed(2)} x ${r.h.toFixed(2)} m in der Hülle ${r.M.laenge} x ${r.M.breite}`); melde(r.drin === 0 && r.farben, `${id}: Räder frei (${r.drin} Ecken im Reifen), ${r.n} Lacke malen verschieden`);
  }
  melde(!s.fehler.length, `keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen();
});

if (teil('g')) REIHE.push(async () => {
  titel('(g) Geist: Umriss ohne Löcher, gleich breit nah und fern, Karosserie halb sichtbar, Schild nie breiter als er');
  await zugleich([['320x180', 1], ['640x360', 2]], 2, async ([auf, w]) => {
    const s = await still(`strecke=alpen&aufloesung=${auf}&baeume=aus`); await s.page.evaluate(() => { const A = window.__alpineRally; A.__maler = A.renderer.render; }); await s.ruf('fahre', { stil: 'flott', auto: 'rt4' }, B); const l = await s.page.evaluate(async ([AUT]) => {
      const A = window.__alpineRally, G = A.GS, g0 = G.lade(G.namen('alpineRally.geist:').find((n) => !n.endsWith('letzter'))), T = A.THREE, r = A.renderer, aus = [], K = A.kamera, gl = r.getContext(), b = r.domElement.width, h = r.domElement.height; A.ablauf.wechsle('menue'); A.start({ countdown: false }); r.render = A.__maler;
      const lacke = { rt4: 'werk', delto: 'deltoWerk', escorta: 'escortaWerk', l073: 'l073Werk', imprexa: 'imprexaWerk' }, bg = A.szene.background, F = A.szene.fog, fog = [F.near, F.far], sicht = A.szene.children.map((c) => c.visible); F.near = 1e6; F.far = 2e6; const farbe = r.getClearColor(new T.Color()).clone(); r.setClearColor('#ff00ff', 1); A.szene.background = null;
      for (const auto of AUT) for (const d of [16, 45, 140, 400]) for (const w of [0, 0.7, 1.57, 2.6]) {
        A.geist.waehle({ ...g0, auto, lack: lacke[auto] }, 'best'); if (d === 16 && !w) { const x = A.geist.auto, q = x.teilMeshes[0].geometry.attributes.position; for (const [i, j] of x.netze.lappen) q.array.fill(0, i * 3, j * 3); q.needsUpdate = true; } /* (Schmutzlappen haben mit Absicht keine Linie) */ const o = A.geist.lage; A.geist.bild(0, 30, true, 1e5, 1e5, 0); const a = o.w + w; K.position.set(o.x + Math.sin(a) * d, o.y + 1 + d * 0.12, o.z + Math.cos(a) * d); K.lookAt(o.x, o.y + 0.6, o.z); K.fov = 50; K.updateProjectionMatrix(); K.updateMatrixWorld(); A.geist.bild(1 / 60, 30, true, 1e5, 1e5, 0);
        A.szene.children.forEach((c) => { c.visible = c === A.geist.auto.objekt || !!c.isLight; }); // (undefined hiesse sichtbar)
         r.render(A.szene, K); if (d === 45 && w === 2.6 && !window.__b) window.__b = r.domElement.toDataURL(); const px = new Uint8Array(b * h * 4); gl.readPixels(0, 0, b, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        // Farben zählen: Hintergrund (Magenta), Linie (Eisblau rein), sonst Karosserie. Von aussen darf man nie direkt auf Karosserie treffen, nur auf Rand und Linie
        const art = (i) => { const R = px[i * 4], Gr = px[i * 4 + 1], Bl = px[i * 4 + 2]; if (R > 250 && Gr < 5 && Bl > 250) return 0; if (Math.abs(R - 127) < 6 && Math.abs(Gr - 228) < 6 && Bl > 248) return 1; if (Math.abs(R - (255 * 0.4 + 10 * 0.6)) < 8 && Math.abs(Gr - 32 * 0.6) < 8) return 2; return 3; }; let linie = 0, innen = 0, loch = 0;
        for (let y = 1; y < h - 1; y++) for (let x = 1; x < b - 1; x++) { const i = y * b + x, t = art(i); if (t === 1) linie++; if (t !== 3) continue; innen++; if ([i - 1, i + 1, i - b, i + b].some((j) => art(j) === 0 || art(j) === 2)) loch++; } aus.push([auto, d, +w.toFixed(1), linie, innen, loch, A.geist.deck.value, A.geist.breitImBild]);
      }
      A.szene.background = bg; [F.near, F.far] = fog; r.setClearColor(farbe, 1); A.szene.children.forEach((c, i) => { c.visible = sicht[i]; });
      // Schild: Name nur, wenn er nicht breiter ist
      const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d'), sch = []; for (const d of [9, 11, 14, 20, 40, 120]) { const o = A.geist.lage; K.position.set(o.x - Math.sin(o.w) * d, o.y + 2.5, o.z - Math.cos(o.w) * d); K.lookAt(o.x, o.y + 1, o.z); K.fov = 60; K.updateProjectionMatrix(); K.updateMatrixWorld(); A.geist.geist.name = 'MIA'; A.geist.bild(1, 30, true, 1e5, 1e5, 0); x.clearRect(0, 0, 320, 180); A.geist.maleSchild(x); const S = A.geist.schildOrt; sch.push([d, S ? S.b : 0, +A.geist.breitImBild.toFixed(1)]); }
      return { aus, sch, hoch: A.geist.schild.height };
    }, [AUTOS]);
    const loch = l.aus.filter((q) => q[5] > 0), ohne = l.aus.filter((q) => q[3] < 6); melde(!loch.length && !ohne.length, `${auf}: ${l.aus.length} Bilder (fünf Autos, vier Richtungen, 16 bis 400 m): Linie überall geschlossen ${loch.slice(0, 4).map((q) => q.join('/')).join(' ')} ${ohne.slice(0, 4).map((q) => q.join('/')).join(' ')}`);
    const f = l.aus.filter((q) => q[1] === 400); melde(Math.min(...f.map((q) => q[3])) >= 6 * w, `${auf}: in 400 m noch ${Math.min(...f.map((q) => q[3]))} bis ${Math.max(...f.map((q) => q[3]))} Bildpunkte Linie`); melde(l.aus.every((q) => Math.abs(q[6] - 0.55) < 0.01), `${auf}: Karosserie ab 16 m zu 55 % deckend`);
    melde(l.sch.every((q) => q[1] === 9 || q[1] === 0 || q[1] <= q[2]) && l.sch.some((q) => q[1] > 9) && l.hoch <= 7, `${auf}: Schild ${l.hoch} hoch, Abstand/Breite/Geist: ${l.sch.map((q) => q.join('/')).join(', ')} (9 = nur Fahne)`); melde(!s.fehler.length, `${auf}: keine Fehlermeldung ${s.fehler.slice(0, 2)}`); await s.schliessen();
  });
});

if (teil('b')) REIHE.push(async () => {
  titel('(b) Dreiecke, Zeichenaufrufe und Bildzeit je Auto gegen 0.15, ohne und mit Geist (640x360, Verfolgerkamera)');
  const miss = async (wurzel) => { const s = await still('strecke=alpen&aufloesung=640x360', { wurzel, uhr: true }); await s.page.evaluate(() => { const A = window.__alpineRally; A.__maler = A.renderer.render; }); await s.ruf('fahre', { stil: 'flott', auto: 'rt4' }, B); return s; }, [neu, alt] = [await miss(WURZEL), await miss(ALT)], E = {};
  const eins = (s, auto, geist) => s.page.evaluate(([a, mit]) => { const A = window.__alpineRally, G = A.GS, r = A.renderer, gl = r.getContext(), px = new Uint8Array(4); r.render = A.__maler; if (!A.autoModell || A.autoModell.modell.id !== a) { A.ablauf.wechsle('menue'); A.autoWechseln(a); } A.ablauf.wechsle('menue'); A.einstellungen.geist = 'aus'; A.start({ countdown: false }); A.setzeAuf(900); A.kams.setze('heck', false); A.anhalten = false; A.testEingabe = { gas: 0 }; window.__bild(8);
    const g0 = G.lade(G.namen('alpineRally.geist:').find((n) => !n.endsWith('letzter'))); if (mit) A.geist.waehle({ ...g0, auto: a, lack: A.autoModell.modell.lackierungen[0] }, 'best'); let calls = 0, dreiecke = 0; const zeichne = () => { if (mit) { const p = A.physik, o = A.geist.lage; A.geist.bild(0.016, 30, true, 1e5, 1e5, 0); A.geist.auto.objekt.position.set(p.x + Math.sin(p.richtung) * 12, A.autoModell.objekt.position.y, p.z + Math.cos(p.richtung) * 12); A.geist.auto.objekt.visible = true; } r.render(A.szene, A.kamera); calls = r.info.render.calls; dreiecke = r.info.render.triangles; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    for (let i = 0; i < 3; i++) zeichne(); const uhr = () => Performance.prototype.now.call(performance), t = []; for (let i = 0; i < 9; i++) { const t0 = uhr(); zeichne(); t.push(uhr() - t0); } t.sort((x, y) => x - y); const sicht = A.szene.children.map((c) => c.visible); A.szene.children.forEach((c) => { c.visible = c === A.autoModell.objekt; }); r.render(A.szene, A.kamera); const nur = [r.info.render.calls, r.info.render.triangles]; A.szene.children.forEach((c, i) => { c.visible = sicht[i]; }); if (mit) A.geist.waehle(null); r.render = () => {}; return { calls, dreiecke, ms: t[3], nur }; }, [auto, geist]);
  for (const auto of (arg('--autos') || AUTOS.join()).split(',')) for (const geist of [false, true]) { const n = [], a = []; for (let k = 0; k < 3; k++) { n.push(await eins(neu, auto, geist)); a.push(await eins(alt, auto, geist)); } const m = (l) => l.map((x) => x.ms).sort((x, y) => x - y)[1]; E[`${auto}${geist ? '+Geist' : ''}`] = [n[0], a[0], m(n), m(a)];
    melde(n[0].nur[0] <= 12 && n[0].nur[1] <= 2600 && n[0].calls <= a[0].calls + 3 && m(n) <= m(a) * 1.12 + 0.5, `${auto}${geist ? ' mit Geist' : ''}: Auto ${n[0].nur[1]} Dreiecke in ${n[0].nur[0]} Aufrufen (0.15: ${a[0].nur[1]} in ${a[0].nur[0]}), ganzes Bild ${n[0].dreiecke} in ${n[0].calls} (${a[0].dreiecke} in ${a[0].calls}), Bildzeit ${m(n).toFixed(2)} ms (${m(a).toFixed(2)} ms)`); }
  await neu.schliessen(); await alt.schliessen();
});

if (teil('v')) REIHE.push(async () => {
  titel('(v) Version, Dateien, Garage mit jedem Auto und Lack');
  const { VERSION } = await import('../js/config.js'); melde(['0.16a', '0.16b'].includes(VERSION), `Version ${VERSION}`);
  const neu = ['autoform', 'autorad', ...AUTOS.map((a) => `auto-${a}`)]; melde(neu.every((d) => lies(WURZEL, `js/${d}.js`).startsWith('//')), `neue Dateien mit Kommentar: ${neu.join(', ')}`);
  const marken = /audi|quattro|lancia|ford|escort\b|subaru|impreza|wrx|martini|rothmans|michelin|pirelli/i, treffer = neu.flatMap((d) => lies(WURZEL, `js/${d}.js`).split('\n').filter((z) => marken.test(z)).map((z) => `${d}: ${z.trim().slice(0, 60)}`)); melde(!treffer.length, `keine echten Marken in den Autodateien ${treffer.join(' | ')}`);
  const bilder = fs.existsSync(path.join(WURZEL, 'screenshots/m15b')) ? fs.readdirSync(path.join(WURZEL, 'screenshots/m15b')) : []; melde(true, `${bilder.length} Bilder in screenshots/m15b`);
  const s = await oeffne('aufloesung=640x360', {}); await s.laden(); await s.warte('titel'); const r = await s.A(async () => { const A = window.__alpineRally, w = (n) => new Promise((q) => setTimeout(q, n)), l = []; window.__mal = 1; A.zumMenue(); await w(400); A.menue.oeffne(A.seiten.auto); await w(500); for (const [id, m] of Object.entries((await import('/js/autos.js')).AUTO_MODELLE)) for (const lack of m.lackierungen) { A.autoWechseln(id, lack); await w(60); l.push(A.autoModell.modell.id === id && A.autoModell.lackName === lack); } return l; }); melde(r.length === 16 && r.every(Boolean) && !s.fehler.length, `Garage: ${r.length} Lacke an fünf Autos gewechselt ${s.fehler.slice(0, 2)}`); await s.schliessen();
});

for (const f of REIHE) try { await f(); } catch (e) { fehler++; if (aktuell) aktuell.rot++; console.log('FEHLER', e); }
console.log('\nÜbersicht:'); for (const e of ergebnisse) console.log(`${e.rot ? 'ROT  ' : 'grün '} ${e.titel} (${e.ok} ok, ${e.rot} rot)`);
process.exit(fehler ? 1 : 0);
