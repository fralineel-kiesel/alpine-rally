// Tageszeiten (M13a): MORGEN, TAG, ABEND, seit M13b NACHT – nur Aussehen, nie Fahrphysik.
// Jede Strecke hat einen heutigen Look (umgebung, schatten in der Streckendatei) und das Feld "tageszeiten":
//   { heute: 'tag', morgen: {…}, abend: {…} } – je Zeit nur, was anders ist; alles andere erbt vom heutigen Look.
// Gewechselt wird live (kein Neuladen, der Ton läuft weiter): Licht, Nebel, Himmel, Berge und Schatten werden umgefärbt.
// Was kein Licht kennt (Skifahrer, Gondeln, Zuschauer, Kühe, Seile, Stangen), wird mit dem Verhältnis des neuen zum
// heutigen Licht eingefärbt. Im heutigen Look ist dieses Verhältnis genau 1: alles wie gebaut.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';
import { wetter, NASS_ART } from './wetter.js'; // M13c

export const ZEITEN = CONFIG.tageszeit.zeiten;
const T = STRECKE.tageszeiten || { heute: 'tag' };
export const HEUTE = T.heute;
export const gibtZeit = (z) => ZEITEN.includes(z); // (ein fehlender Satz erbt ganz vom heutigen Look)
export const zeitenHier = () => ZEITEN.filter(gibtZeit);

// Ganzer Satz einer Zeit: heutiger Look, darüber die Werte der Zeit
const saetze = new Map();
export function satz(zeit, nass = false) {
  if (nass) return nasserSatz(zeit);
  if (saetze.has(zeit)) return saetze.get(zeit);
  const U = STRECKE.umgebung, Z = zeit === HEUTE ? T[HEUTE] || {} : T[zeit] || {};
  const s = {
    zeit,
    farben: { ...U.farben, ...Z.farben }, licht: { ...U.licht, ...Z.licht }, nebel: { ...U.nebel, ...Z.nebel }, berge: { ...U.berge, ...Z.berge },
    schatten: STRECKE.schatten ? { ...STRECKE.schatten, ...Z.schatten } : null,
    ton: { gelaende: [1, 1, 1], ohneLicht: [1, 1, 1], cockpit: [1, 1, 1], uhren: [1, 1, 1], ...Z.ton },
    himmel: { ...CONFIG.tageszeit.himmel[zeit], ...Z.himmel }, nebelbaenke: Z.nebelbaenke || null,
  };
  saetze.set(zeit, s);
  return s;
}

// M13c: dieselbe Zeit bei Regen oder Schneesturm: Wolkendecke statt Sonne, Mond, Sterne und Nordlicht, graues Licht, mehr Dunst, kaum Schatten
function nasserSatz(zeit) {
  const n = `${zeit} nass`; if (saetze.has(n)) return saetze.get(n);
  const s = satz(zeit), W = CONFIG.wetter.aussehen[NASS_ART][zeit], c = W.cockpit;
  const r = { ...s, nass: true,
    farben: { ...s.farben, himmelOben: W.oben, himmelMitte: null, himmelGlut: null, dunst: W.dunst },
    licht: { ...s.licht, umgebungFarbe: W.licht[0], umgebungStaerke: W.licht[1], sonneFarbe: W.licht[0], sonneStaerke: W.licht[2] },
    nebel: { start: W.sicht[0], ende: W.sicht[1], maxDichte: W.sicht[2], bergDunst: W.berge[0], bergDunstUnten: W.berge[1], bergSchnee: 0.92 },
    berge: { ...s.berge, glut: null, licht: [1, 1] },
    schatten: s.schatten ? { ...s.schatten, dunkelheit: CONFIG.wetter.schatten } : null,
    ton: { gelaende: [1, 1, 1], ohneLicht: [1, 1, 1], cockpit: zeit === 'nacht' ? s.ton.cockpit : [c, c, c * 1.04], uhren: zeit === 'nacht' ? s.ton.uhren : [0.95, 0.95, 0.95], trip: s.ton.trip },
    himmel: { ...s.himmel, bedeckt: true, hell: W.hell, dunkel: W.dunkel, sterne: 0, nordlicht: 0 }, nebelbaenke: null,
  };
  saetze.set(n, r); return r;
}

// Dunst-Dichte je Zeit im Shader: Three.js kennt nur Farbe, Anfang und Ende. Das Ende ist je Zeit verschieden und dient als
// Erkennungszeichen (gleiche Enden werden um 1 m auseinandergerückt). Vor dem ersten Zeichnen aufrufen.
export function nebelShader() {
  const enden = new Set();
  let wahl = '';
  for (const [z, nass] of [[HEUTE, false], ...zeitenHier().filter((x) => x !== HEUTE).map((x) => [x, false]), ...zeitenHier().map((x) => [x, true])]) { // (M13c: auch die nassen)
    const n = satz(z, nass).nebel;
    while (enden.has(n.ende)) n.ende += 1;
    enden.add(n.ende);
    if (z !== HEUTE || nass) wahl += `fogFar == ${n.ende.toFixed(1)} ? ${n.maxDichte.toFixed(3)} : `;
  }
  return `fogColor, fogFactor * ( ${wahl}${satz(HEUTE).nebel.maxDichte.toFixed(3)} ) )`;
}

// Licht auf einer aufrechten Fläche (gleiche Rechnung wie spriteMaterial)
const lichtFarbe = (l) => new THREE.Color(l.umgebungFarbe).multiplyScalar(l.umgebungStaerke).add(new THREE.Color(l.sonneFarbe).multiplyScalar(l.sonneStaerke * 0.55));

// teile: { szene, sonne, umgebung (Licht), welt, schatten, staub, nebelbaenke, fenster, auto() (gefahrenes Auto), himmel (js/himmel.js) }
export function baueTageszeit(teile) {
  const { szene, sonne, umgebung, welt } = teile;
  const heute = lichtFarbe(satz(HEUTE).licht), f = new THREE.Vector3(1, 1, 1);
  const basis = new WeakMap(); // Material -> Farbe, mit der es gebaut wurde
  const merke = (m, wert) => { let b = basis.get(m); if (!b) basis.set(m, b = wert.clone()); return b; };
  const mal = (ziel, b, x, y, z) => { if (ziel.isColor) ziel.setRGB(b.r * x, b.g * y, b.b * z, THREE.LinearSRGBColorSpace); else ziel.set(b.x * x, b.y * y, b.z * z); };
  // M13b: Steine nehmen das bunte Abendlicht nur gedämpft an (sonst wirken sie rosa)
  function entfaerbe(c) { const K = (CONFIG.tageszeit.steine || {})[S.zeit]; if (!K) return; const h = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; for (const k of ['r', 'g', 'b']) c[k] = (c[k] + (h - c[k]) * K.grau) * K.hell; }
  function faerbeMaterial(m) {
    if (m.userData.eigen) return; // (Himmel, Schatten, leuchtende Fenster …: färben sich selbst)
    if (m.isShaderMaterial) {
      const u = m.uniforms.uLicht || (m.uniforms.uRauch && m.uniforms.uFarbe);
      if (u) { mal(u.value, merke(m, u.value), f.x, f.y, f.z); if (m.userData.stein) entfaerbe(u.value); }
    } else if (m.isMeshBasicMaterial || m.isSpriteMaterial || m.isLineBasicMaterial) mal(m.color, merke(m, m.color), f.x, f.y, f.z);
    else if (m.emissive && !m.userData.fenster && (basis.has(m) || m.emissive.r + m.emissive.g + m.emissive.b > 0)) mal(m.emissive, merke(m, m.emissive), f.x, f.y, f.z);
  }
  // ganze Szene ohne das gefahrene Auto (seine Lampen leuchten selbst, der Rest kennt Licht)
  function gehe(o, auto) {
    if (o === auto) return;
    if (o.material) { if (Array.isArray(o.material)) o.material.forEach(faerbeMaterial); else faerbeMaterial(o.material); }
    for (const k of o.children) gehe(k, auto);
  }
  const scheibenFarbe = new THREE.Color();
  const S = {
    zeit: HEUTE, satz: satz(HEUTE), nass: false, wechselMs: 0,
    setze(zeit, nass = wetter.nass) {
      if (!gibtZeit(zeit)) zeit = HEUTE;
      if (zeit === S.zeit && nass === S.nass) return false;
      const t0 = performance.now(), s = satz(zeit, nass), l = s.licht;
      S.zeit = zeit; S.satz = s; S.nass = nass;
      umgebung.color.set(l.umgebungFarbe); umgebung.intensity = l.umgebungStaerke;
      sonne.color.set(l.sonneFarbe); sonne.intensity = l.sonneStaerke; sonne.position.set(...l.sonneRichtung);
      szene.background.set(s.farben.dunst);
      szene.fog.color.set(s.farben.dunst); szene.fog.near = s.nebel.start; szene.fog.far = s.nebel.ende;
      welt.himmelFaerben(s); welt.bergeFaerben(s);
      for (const m of welt.gelaendeMaterialien) m.color.setRGB(...s.ton.gelaende, THREE.LinearSRGBColorSpace);
      const neu = lichtFarbe(l), o = s.ton.ohneLicht;
      if (zeit === HEUTE && !nass) f.set(1, 1, 1); else f.set(neu.r / heute.r * o[0], neu.g / heute.g * o[1], neu.b / heute.b * o[2]);
      gehe(szene, teile.auto().objekt);
      teile.staub.licht(f.x, f.y, f.z); teile.gischt.licht(f.x, f.y, f.z); if (teile.rauch) teile.rauch.licht(f.x, f.y, f.z); /* (M14) */ if (nass) teile.staub.leeren(); else teile.gischt.leeren(); // (M13c)
      teile.lampen.ton(f.x, f.y, f.z); teile.lampen.standard(); teile.nachtwelt.setze(zeit); // M13b
      teile.schatten.setzeDaten(s.schatten);
      teile.nebelbaenke.setze(s);
      teile.himmel.setze(s); teile.fenster.setze(zeit); teile.regen.setze(s, zeit); // (M13c: Regen)
      S.auto();
      S.wechselMs = performance.now() - t0;
      return true;
    },
    // M16b: im Tunnel wird der Innenraum dunkel wie nachts (f = 0 draussen … 1 tief drin); nur gerechnet, wenn sich etwas ändert
    innen(f) {
      if (S.zeit === 'nacht' || Math.abs(f - S.innenF) < 0.02 && !(f === 0 && S.innenF)) return; const I = teile.auto().innenraum; S.innenF = f; if (!I) return;
      if (S.innenVon !== I) { S.innenVon = I; S.innenListe = []; I.gruppe.traverse((o) => { if (o.material && o.material.color && !S.innenListe.some((e) => e.m === o.material)) S.innenListe.push({ m: o.material, b: merke(o.material, o.material.color), art: o.material === I.tachoMaterial ? 1 : o.material === I.tripMaterial ? 2 : 0 }); }); }
      const N = satz('nacht').ton, T1 = S.satz.ton, h = Math.pow(CONFIG.innenraum.uhrenNacht, 2.2);
      for (let i = 0; i < S.innenListe.length; i++) { const e = S.innenListe[i], b = e.b, t = e.art === 1 ? T1.uhren : e.art === 2 ? T1.trip || T1.uhren : T1.cockpit, n = e.art === 1 ? N.uhren : e.art === 2 ? N.trip || N.uhren : N.cockpit, k = e.art === 1 ? h : 1; mal(e.m.color, b, t[0] + (n[0] * k - t[0]) * f, t[1] + (n[1] * k - t[1]) * f, t[2] + (n[2] * k - t[2]) * f); }
    },
    innenF: 0, innenVon: null, innenListe: [],
    // Innenraum des gefahrenen Autos im Ton der Zeit (auch nach einem Autowechsel aufrufen); die Uhren bleiben heller
    auto() {
      const I = teile.auto().innenraum; S.innenF = 0;
      if (!I) return;
      const H = S.satz.himmel; I.nass(S.nass && NASS_ART !== 'sandsturm', scheibenFarbe.set(H.hell || '#ffffff'), NASS_ART === 'schneesturm', S.zeit === 'nacht'); // M13c (M16a: im Sandsturm bleibt die Scheibe trocken, ohne Wischer)
      const c = S.satz.ton.cockpit, h = S.zeit === 'nacht' ? Math.pow(CONFIG.innenraum.uhrenNacht, 2.2) : 1, u = S.satz.ton.uhren.map((x) => x * h); // (M13c: Uhren nachts dunkler)
      I.gruppe.traverse((o) => {
        if (!o.material || !o.material.color) return; // (ohne Farbe: M13c, die Scheibe)
        const b = merke(o.material, o.material.color), t = o.material === I.tachoMaterial ? u : o.material === I.tripMaterial ? S.satz.ton.trip || u : c; // (M13b: nachts leuchtet nur der Tacho)
        mal(o.material.color, b, t[0], t[1], t[2]);
      });
    },
  };
  szene.traverse((o) => { if (o.material && o.material.userData && o.material.userData.stein) { merke(o.material, o.material.uniforms.uLicht.value); entfaerbe(o.material.uniforms.uLicht.value); } }); // (M13b: Finnland, dort ist der Abend der heutige Look)
  { // M13c: der Deckel des Scheinwerfers: so hell ist diese Strecke am Tag
    const l = satz('tag').licht, neu = lichtFarbe(l), ohneLicht = HEUTE === 'tag' ? new THREE.Color(1, 1, 1) : new THREE.Color(neu.r / heute.r, neu.g / heute.g, neu.b / heute.b);
    teile.lampen.tag({ umgebung: new THREE.Color(l.umgebungFarbe).multiplyScalar(l.umgebungStaerke), sonne: new THREE.Color(l.sonneFarbe).multiplyScalar(l.sonneStaerke), richtung: l.sonneRichtung, bildchen: neu.clone().multiplyScalar(CONFIG.sprites.helligkeit), ohneLicht });
  }
  teile.himmel.setze(S.satz); teile.fenster.setze(HEUTE); // (der heutige Look bekommt nur diese neuen Teile dazu)
  return S;
}
