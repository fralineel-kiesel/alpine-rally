// Bilder von Meilenstein 15b (screenshots/m15b/):  node tools/m15b-bilder.mjs [--nur geist-fern,...] [--ort <ordner>] [--klein]
import fs from 'node:fs';
import path from 'node:path';
import { WURZEL } from './spiel-browser.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, NUR = arg('--nur') ? arg('--nur').split(',') : null, ORT = arg('--ort') || path.join(WURZEL, 'screenshots/m15b');
fs.mkdirSync(ORT, { recursive: true }); if (NUR) process.argv[process.argv.indexOf('--nur') + 1] = 'nichts';
const M = await import('./m15-bilder.mjs'), k = process.argv.includes('--klein') ? 1 : 2, NORMAL = { geraet: { deviceScaleFactor: k } };
const HOCH = { breite: 402, hoehe: 874, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: k } }, QUER = { breite: 874, hoehe: 402, geraet: { hasTouch: true, isMobile: true, deviceScaleFactor: k } };
const knips = async (s, n) => { await s.page.screenshot({ path: path.join(ORT, `${n}.png`) }); console.log(n, s.fehler.slice(0, 2).join(' ')); };
const geist = (n, o) => async () => { const s = await M.mitGeist({ ort: 760, geistAuto: 'imprexa', name: 'MIA', land: 'SWE', opt: NORMAL, ...o }); await knips(s, n); await s.schliessen(); };
const BILDER = {
  'geist-fern': geist('geist-fern', { vor: 24 }), 'geist-sehr-fern': geist('geist-sehr-fern', { vor: 90 }), 'geist-mittel': geist('geist-mittel', { vor: 14 }), 'geist-nah': geist('geist-nah', { vor: 6 }),
  'geist-schnee': geist('geist-schnee', { vor: 16, strecke: 'skigebiet', ort: 1200 }), 'geist-schneesturm': geist('geist-schneesturm', { vor: 22, strecke: 'skigebiet', ort: 1200, wetter: 'regen' }),
  'geist-nacht': geist('geist-nacht', { vor: 20, zeit: 'nacht' }), 'geist-cockpit': geist('geist-cockpit', { vor: 14, kam: 'cockpit' }), 'geist-haube': geist('geist-haube', { vor: 9, kam: 'haube' }), 'geist-handy': geist('geist-handy', { vor: 12, opt: QUER }),
};
// Ein Auto im Spiel: alle Kameras, dann verbeult von schräg vorne (blick = Kamera neben dem Auto [links, hoch, vor])
const E = await import('./m13e-stand.mjs'), SCH = await import('../js/schaden.js'), AUTOS = ['rt4', 'delto', 'escorta', 'l073', 'imprexa'];
const BLICK = (b) => { const A = window.__alpineRally, p = A.physik; if (!A.__echt) A.__echt = A.renderer.render.bind(A.renderer); A.renderer.render = (x, y) => { if (x === A.szene && b) { const o = A.autoModell.objekt.position, w = p.richtung, sx = Math.sin(w), sz = Math.cos(w); A.kamera.position.set(o.x + sz * b[0] + sx * b[2], o.y + b[1], o.z - sx * b[0] + sz * b[2]); A.kamera.lookAt(o.x, o.y + 0.6, o.z); A.kamera.fov = 40; A.kamera.updateProjectionMatrix(); A.kamera.updateMatrixWorld(); } A.__echt(x, y); }; };
const spiel = (auto) => async () => {
  const s = await M.fahrt({ auto, ort: 900, kmh: 60, opt: NORMAL }); await s.page.waitForTimeout(700); await knips(s, `${auto}-heck`);
  for (const kam of ['cockpit', 'haube', 'vogel']) { await s.A((x) => window.__alpineRally.kams.setze(x, false), kam); await s.page.waitForTimeout(700); await knips(s, `${auto}-${kam}`); }
  await s.A(() => { const A = window.__alpineRally; A.kams.setze('heck', false); A.testEingabe = { gas: 0, bremse: 0, lenkung: 0 }; }); await s.A(BLICK, [3.0, 1.5, 4.6]); await s.page.waitForTimeout(500); await knips(s, `${auto}-nah`);
  await s.A(() => { const S = window.__alpineRally.schaden; S.setze(null, true); S.aufprall(85, 1, 0.5, 1, 1); for (let i = 0; i < 260; i++) S.schritt(1 / 120); S.aufprall(80, -1, -0.4, -1, 1); for (let i = 0; i < 260; i++) S.schritt(1 / 120); S.aufprall(80, 0.1, 1, 1, 1); }); await s.page.waitForTimeout(900); await knips(s, `${auto}-schaden`);
  await s.A(BLICK, [3.4, 1.7, -4.6]); await s.page.waitForTimeout(400); await knips(s, `${auto}-schaden-hinten`); await s.schliessen();
};
// Service-Park (vor und während der Arbeit) und Zielrampe mit diesem Auto
const buehnen = (auto) => async () => {
  const r = E.stand({ n: 2, laenge: 6, auto, zeit: 'tag', wetter: 'trocken' }); r.schadenZiel = SCH.leseProbe('?schaden=motor:88,lenkung:65,reifen:100,licht:85'); r.reparatur = ['motor', 'reifen', 'licht']; const s = await E.hinein(r, { opt: NORMAL });
  await s.warte('rallyService'); const F = await s.A(() => { const b = window.__alpineRally.buehne; return [b.T0, b.FERTIG]; }); await E.knipsBuehne(s, F[0] + 6, path.join(ORT, `${auto}-service.png`), 800); await E.knipsBuehne(s, F[1] + 0.3, path.join(ORT, `${auto}-service-fertig.png`), 800); console.log(`${auto}-service`, s.fehler.slice(0, 2).join(' ')); await s.schliessen();
};
const rampe = (auto) => async () => { const r = E.stand({ n: 6, phase: 'ende', laenge: 6, auto, faktor: 0.9 }), s = await E.hinein(r, { opt: NORMAL }); await s.A(() => { window.__mal = 1; }); await E.knipsBuehne(s, 14, path.join(ORT, `${auto}-rampe.png`), 900); console.log(`${auto}-rampe`, s.fehler.slice(0, 2).join(' ')); await s.schliessen(); };
for (const a of AUTOS) { BILDER[`spiel-${a}`] = spiel(a); BILDER[`service-${a}`] = buehnen(a); BILDER[`rampe-${a}`] = rampe(a); }
BILDER.garage = async () => { const s = await E.oeffne('aufloesung=640x360', NORMAL); await s.laden(); await s.warte('titel'); await s.A(async () => { const A = window.__alpineRally, w = (n) => new Promise((r) => setTimeout(r, n)); window.__mal = 1; A.zumMenue(); await w(500); A.menue.oeffne(A.seiten.auto); }); await s.page.waitForTimeout(1600); await knips(s, 'garage'); await s.schliessen(); };
// Nacht mit Licht und Lampenbatterie von schräg vorne; Garage je Auto; Blätter ohne Spiel (tools/m15b-schau.html): Ansichten, alle nebeneinander, alle Lacke
for (const a of AUTOS) BILDER[`nacht-${a}`] = async () => { const s = await M.fahrt({ auto: a, ort: 900, kmh: 50, zeit: 'nacht', opt: NORMAL }); await s.A(BLICK, [2.6, 1.3, 5.2]); await s.page.waitForTimeout(900); await knips(s, `${a}-nacht`); await s.schliessen(); };
const garage = (n, wahl, opt) => async () => { const s = await E.oeffne('aufloesung=640x360', opt); await s.laden(); await s.warte('titel'); await s.A(async (id) => { const A = window.__alpineRally, w = (q) => new Promise((r) => setTimeout(r, q)); window.__mal = 1; A.zumMenue(); await w(500); A.autoWechseln(id); A.menue.oeffne(A.seiten.auto); }, wahl); await s.page.waitForTimeout(1700); await knips(s, n); await s.schliessen(); };
BILDER['garage-audan'] = garage('garage-audan', 'rt4', NORMAL); BILDER['garage-073'] = garage('garage-073', 'l073', NORMAL); BILDER['handy-hoch-garage'] = garage('handy-hoch-garage', 'delto', HOCH); delete BILDER.garage;
BILDER['handy-quer-fahrt'] = async () => { const s = await M.fahrt({ auto: 'escorta', ort: 900, kmh: 70, opt: QUER }); await s.page.waitForTimeout(600); await knips(s, 'handy-quer-fahrt'); await s.schliessen(); };
const { starteSpiel } = await import('./spiel-browser.mjs');
const blatt = (n, liste, spalten, b, h) => async () => { const s = await starteSpiel({ breite: 640, hoehe: 360 }); await s.page.goto(`${s.url}/tools/m15b-schau.html`); await s.page.waitForFunction(() => window.__fertig, null, { timeout: 30000 }); const u = await s.page.evaluate(async ([l, sp, B, H]) => { const alle = l.flatMap((e) => (e.lack === 'alle' ? window.__AM[e.id].lackierungen.map((x) => ({ ...e, lack: x })) : [e])), c = document.createElement('canvas'); c.width = B * sp; c.height = H * Math.ceil(alle.length / sp); const x = c.getContext('2d'); x.fillStyle = '#8b9198'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < alle.length; i++) { const im = new Image(); im.src = window.__bild({ ...alle[i], b: B, h: H }); await im.decode(); x.drawImage(im, (i % sp) * B, Math.floor(i / sp) * H); } return c.toDataURL(); }, [liste, spalten, b, h]); fs.writeFileSync(path.join(ORT, `${n}.png`), Buffer.from(u.split(',')[1], 'base64')); console.log(n); await s.schliessen(); };
for (const id of AUTOS) BILDER[`blatt-${id}`] = blatt(`auto-${id}`, ['vorn', 'seite', 'hinten', 'vorn34', 'hinten34'].map((ansicht) => ({ id, ansicht })).concat([{ id, ansicht: 'vorn', batterie: true }]), 2, 640, 360);
BILDER['blatt-alle'] = blatt('alle-fuenf', ['vorn34', 'seite', 'hinten34'].flatMap((ansicht) => AUTOS.map((id) => ({ id, ansicht }))), 5, 480, 270); BILDER['blatt-lacke'] = blatt('alle-lackierungen', AUTOS.flatMap((id) => [{ id, lack: 'alle', ansicht: 'vorn34' }]), 4, 480, 270);
BILDER['blatt-klein'] = blatt('alle-fuenf-320x180', ['vorn34', 'seite', 'hinten34'].flatMap((ansicht) => AUTOS.map((id) => ({ id, ansicht }))), 5, 320, 180);
const BERICHT = ['blatt-*', 'geist-fern', 'geist-nah', 'geist-schnee', 'geist-nacht', 'geist-cockpit', 'geist-handy', 'garage-*', 'handy-*', 'spiel-rt4', 'spiel-l073', 'service-imprexa', 'rampe-escorta']; // (ohne --nur)
const l = Object.entries(BILDER).filter(([n]) => (NUR || BERICHT).some((x) => (x.endsWith('*') ? n.startsWith(x.slice(0, -1)) : n === x)));
await Promise.all([0, 1, 2].map(async () => { while (l.length) { const [n, f] = l.shift(); try { await f(); } catch (e) { console.log('FEHLER', n, String(e).slice(0, 300)); process.exitCode = 1; } } })); process.exit();
