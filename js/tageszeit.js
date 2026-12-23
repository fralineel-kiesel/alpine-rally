// Tageszeiten (M13a): MORGEN, TAG, ABEND, seit M13b NACHT – nur Aussehen, nie Fahrphysik.
// Jede Strecke hat einen heutigen Look (umgebung, schatten in der Streckendatei) und das Feld "tageszeiten":
//   { heute: 'tag', morgen: {…}, abend: {…} } – je Zeit nur, was anders ist; alles andere erbt vom heutigen Look.
// Gewechselt wird live (kein Neuladen, der Ton läuft weiter): Licht, Nebel, Himmel, Berge und Schatten werden umgefärbt.
// Was kein Licht kennt (Skifahrer, Gondeln, Zuschauer, Kühe, Seile, Stangen), wird mit dem Verhältnis des neuen zum
// heutigen Licht eingefärbt. Im heutigen Look ist dieses Verhältnis genau 1: alles wie gebaut.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';

export const ZEITEN = CONFIG.tageszeit.zeiten;
const T = STRECKE.tageszeiten || { heute: 'tag' };
export const HEUTE = T.heute;
export const gibtZeit = (z) => ZEITEN.includes(z); // (ein fehlender Satz erbt ganz vom heutigen Look)
export const zeitenHier = () => ZEITEN.filter(gibtZeit);

// Ganzer Satz einer Zeit: heutiger Look, darüber die Werte der Zeit
const saetze = new Map();
export function satz(zeit) {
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

// Dunst-Dichte je Zeit im Shader: Three.js kennt nur Farbe, Anfang und Ende. Das Ende ist je Zeit verschieden und dient als
// Erkennungszeichen (gleiche Enden werden um 1 m auseinandergerückt). Vor dem ersten Zeichnen aufrufen.
export function nebelShader() {
  const enden = new Set();
  let wahl = '';
  for (const z of [HEUTE, ...zeitenHier().filter((x) => x !== HEUTE)]) {
    const n = satz(z).nebel;
    while (enden.has(n.ende)) n.ende += 1;
    enden.add(n.ende);
    if (z !== HEUTE) wahl += `fogFar == ${n.ende.toFixed(1)} ? ${n.maxDichte.toFixed(3)} : `;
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
  const S = {
    zeit: HEUTE, satz: satz(HEUTE), wechselMs: 0,
    setze(zeit) {
      if (!gibtZeit(zeit)) zeit = HEUTE;
      if (zeit === S.zeit) return false;
      const t0 = performance.now(), s = satz(zeit), l = s.licht;
      S.zeit = zeit; S.satz = s;
      umgebung.color.set(l.umgebungFarbe); umgebung.intensity = l.umgebungStaerke;
      sonne.color.set(l.sonneFarbe); sonne.intensity = l.sonneStaerke; sonne.position.set(...l.sonneRichtung);
      szene.background.set(s.farben.dunst);
      szene.fog.color.set(s.farben.dunst); szene.fog.near = s.nebel.start; szene.fog.far = s.nebel.ende;
      welt.himmelFaerben(s); welt.bergeFaerben(s);
      for (const m of welt.gelaendeMaterialien) m.color.setRGB(...s.ton.gelaende, THREE.LinearSRGBColorSpace);
      const neu = lichtFarbe(l), o = s.ton.ohneLicht;
      if (zeit === HEUTE) f.set(1, 1, 1); else f.set(neu.r / heute.r * o[0], neu.g / heute.g * o[1], neu.b / heute.b * o[2]);
      gehe(szene, teile.auto().objekt);
      teile.staub.licht(f.x, f.y, f.z);
      teile.lampen.ton(f.x, f.y, f.z); teile.lampen.standard(); teile.nachtwelt.setze(zeit); // M13b
      teile.schatten.setzeDaten(s.schatten);
      teile.nebelbaenke.setze(s);
      teile.himmel.setze(s); teile.fenster.setze(zeit);
      S.auto();
      S.wechselMs = performance.now() - t0;
      return true;
    },
    // Innenraum des gefahrenen Autos im Ton der Zeit (auch nach einem Autowechsel aufrufen); die Uhren bleiben heller
    auto() {
      const I = teile.auto().innenraum;
      if (!I) return;
      const c = S.satz.ton.cockpit, h = S.zeit === 'nacht' ? Math.pow(CONFIG.innenraum.uhrenNacht, 2.2) : 1, u = S.satz.ton.uhren.map((x) => x * h); // (M13c: Uhren nachts dunkler)
      I.gruppe.traverse((o) => {
        if (!o.material) return;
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
