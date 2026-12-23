// Baumschau für M13a: alle Arten in einer Reihe, oben die Bildchen (0.12b), unten die 3D-Bäume, mit dem Licht der Strecke.
//   node tools/m13a-baumschau.mjs [--nach datei.png] [--arten tanne,fichte] [--weit 14] [--dreh 0]
import fs from 'node:fs';
import { starteSpiel } from './spiel-browser.mjs';
const arg = (n, s) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };
const arten = arg('--arten', 'tanne,fichte,kiefer,schneetanne,laub,birke').split(',');
const s = await starteSpiel({});
await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${arg('--strecke', 'alpen')}`);
await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
const bilder = await s.page.evaluate(async ({ arten, weit, sonneW }) => {
  const A = window.__alpineRally, T = A.THREE, { baueBaeume3d } = await import('/js/baeume3d.js'), { spriteGruppe } = await import('/js/sprites.js'), P = await import('/js/pixel.js');
  A.anhalten = true;
  const l = A.CONFIG.licht, W = 640, H = 200, aus = [];
  const r = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setSize(W, H, false);
  for (const art of arten) {
    const nadel = !['laub', 'birke'].includes(art), tex = nadel ? P.nadelbaumTextur(art) : P.laubbaumTextur(art), zeile = [];
    const liste = [0, 1, 2, 3, 4, 5].map((i) => { const h = nadel ? 10 + (i % 3) * 1.6 : 8 + (i % 3); return { x: (i - 2.5) * 6.6, y: 0, z: 0, h, b: h * tex.seitenVerhaeltnis, variante: i % tex.varianten, hell: 0.84 + ((i * 0.377) % 1) * 0.22, spiegeln: i > 2 }; });
    for (const neu of [false, true]) {
      const sz = new T.Scene(); sz.background = new T.Color('#8fb4d8'); sz.fog = new T.Fog('#8fb4d8', 500, 3000);
      sz.add(new T.AmbientLight(l.umgebungFarbe, l.umgebungStaerke)); const so = new T.DirectionalLight(l.sonneFarbe, l.sonneStaerke); so.position.set(...(sonneW ? [Math.sin(sonneW), 0.9, Math.cos(sonneW)] : [0.7, 0.8, 0.6])); sz.add(so);
      const b = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshLambertMaterial({ color: art === 'schneetanne' ? '#eef3f9' : '#4e9a2c' })); b.rotation.x = -Math.PI / 2; sz.add(b);
      const k = new T.PerspectiveCamera(33, W / H, 0.3, 4000); k.position.set(0, 3.2, weit); k.lookAt(0, 6, 0); k.updateMatrixWorld();
      if (neu) baueBaeume3d(sz, [{ liste, art: () => art }]).aktualisiere(k); else sz.add(spriteGruppe(liste, tex));
      r.render(sz, k); zeile.push(r.domElement.toDataURL());
    }
    aus.push([art, ...zeile]);
  }
  return aus;
}, { arten, weit: +arg('--weit', 34), sonneW: +arg('--sonne', 0) });
await s.page.setViewportSize({ width: 1280, height: 220 * bilder.length });
await s.page.setContent(`<body style="margin:0;background:#15161a;font:bold 14px monospace;color:#eee">${bilder.map(([n, a, b]) => `<div style="display:flex;height:200px">${[a, b].map((x) => `<img width="640" height="200" style="image-rendering:pixelated" src="${x}">`).join('')}</div><div style="height:20px;display:flex"><span style="width:640px">${n} – 0.12b</span><span>${n} – 0.13a</span></div>`).join('')}</body>`);
await s.page.waitForTimeout(300);
const nach = arg('--nach', '/tmp/m13a-baumschau.png'); await s.page.screenshot({ path: nach }); console.log(nach);
await s.schliessen();
