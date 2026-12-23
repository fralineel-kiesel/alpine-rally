// Baumschau für M13a.1: je Art eine Reihe Bäume mit dem Licht der Strecke, links 0.13a (mit --alt), rechts neu.
//   node tools/m13a1-baumschau.mjs [--alt <0.13a>] [--nach datei.png] [--arten tanne,fichte] [--weit 34] [--hoch 3.2] [--fein 1] [--zeit abend]
import { starteSpiel, WURZEL } from './spiel-browser.mjs';
const arg = (n, s) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : s; };
const arten = arg('--arten', 'tanne,fichte,kiefer,schneetanne,laub,birke').split(','), fein = +arg('--fein', 1);
async function reihe(wurzel) {
  const s = await starteSpiel({ wurzel });
  await s.page.goto(`${s.url}/index.html?menue=aus&ton=aus&strecke=${arg('--strecke', 'alpen')}${arg('--zeit', '') ? `&zeit=${arg('--zeit')}` : ''}`);
  await s.page.waitForFunction(() => window.__alpineRally, null, { timeout: 120000, polling: 100 });
  const b = await s.page.evaluate(async ({ arten, weit, hoch, fein, duerr, nurDuerr }) => {
    const A = window.__alpineRally, T = A.THREE, { baueBaeume3d } = await import('/js/baeume3d.js'), P = await import('/js/pixel.js'); A.anhalten = true;
    const W = 640 * fein, H = 200 * fein, aus = [], r = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setSize(W, H, false);
    if (A.CONFIG.baeume3d.ausreisser != null) A.CONFIG.baeume3d.ausreisser = duerr;
    if (nurDuerr) { A.CONFIG.baeume3d.ausreisser = 1; A.CONFIG.baeume3d.ausreisserAbstand = 1; for (const a of Object.values(A.CONFIG.baeume3d.arten)) a.familien.gelblich = a.familien.golden = 0; for (const a of Object.values(A.CONFIG.baeume3d.arten)) for (const f of ['gelblich', 'golden']) delete a.familien[f]; }
    for (const art of arten) {
      if (!A.CONFIG.baeume3d.arten[art]) { aus.push([art, '']); continue; }
      const nadel = !['laub', 'birke'].includes(art), tex = nadel ? (P.nadelbaumMass || P.nadelbaumTextur)(art) : (P.laubbaumMass || P.laubbaumTextur)(art);
      const liste = [0, 1, 2, 3, 4, 5].map((i) => { const h = nadel ? 10 + (i % 3) * 1.6 : 8 + (i % 3); return { x: (i - 2.5) * 6.6, y: 0, z: 0, h, b: h * tex.seitenVerhaeltnis, variante: i % tex.varianten, hell: 0.84 + ((i * 0.377 + 0.05) % 1) * 0.22, spiegeln: i > 2 }; });
      const sz = new T.Scene(); sz.background = A.szene.background.clone(); sz.fog = new T.Fog('#8fb4d8', 500, 3000);
      A.szene.traverse((l) => { if (l.isAmbientLight || l.isHemisphereLight) sz.add(l.clone()); if (l.isDirectionalLight) { const c = l.clone(); c.position.set(0.7, 0.8, 0.6); sz.add(c); } });
      const b = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshLambertMaterial({ color: art === 'schneetanne' ? '#eef3f9' : '#4e9a2c' })); b.rotation.x = -Math.PI / 2; sz.add(b);
      const k = new T.PerspectiveCamera(33 * 34 / weit, W / H, 0.3, 4000); k.position.set(0, hoch, weit); k.lookAt(0, 6, 0); k.updateMatrixWorld();
      baueBaeume3d(sz, [{ liste, art: () => art }]).aktualisiere(k); r.render(sz, k); aus.push([art, r.domElement.toDataURL()]);
    }
    return aus;
  }, { arten, weit: +arg('--weit', 34), hoch: +arg('--hoch', 3.2), fein, duerr: +arg('--ausreisser', 0.045), nurDuerr: process.argv.includes('--duerr') });
  await s.schliessen(); return b;
}
const spalten = await Promise.all([...(arg('--alt') ? [[arg('--alt'), '0.13a']] : []), [WURZEL, 'neu']].map(async ([w, n]) => [n, await reihe(w)]));
const s = await starteSpiel({ breite: 640 * fein * spalten.length, hoehe: (200 * fein + 20) * arten.length });
await s.page.setContent(`<body style="margin:0;background:#15161a;font:bold 14px monospace;color:#eee">${arten.map((n, i) => `<div style="display:flex">${spalten.map(([name, b]) => `<div style="width:${640 * fein}px"><img width="${640 * fein}" height="${200 * fein}" style="display:block" src="${b[i][1]}"><div style="height:20px">${n} – ${name}</div></div>`).join('')}</div>`).join('')}</body>`);
await s.page.waitForTimeout(300);
const nach = arg('--nach', '/tmp/m13a1-baumschau.png'); await s.page.screenshot({ path: nach }); console.log(nach);
await s.schliessen();
