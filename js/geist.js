// Geisterauto auf der Strasse (M15, neues Aussehen M15b): fährt eine aufgezeichnete Fahrt (js/geistspeicher.js) genau nach. Nur Anzeige: keine
// Kollision, kein Ton, kein Staub, kein Einfluss aufs Fahren. Seine Uhr ist die der Aufzeichnung (Physik-Schritte seit GO): Pause hält ihn an.
//  - So wird er gemalt: 1. Schablone (nur Tiefe und Stencil: was von ihm ist hier zu sehen?), 2. Karosserie halb durchsichtig darüber,
//    3. Umriss: die ganze Form wird rundum um einen Rasterpunkt versetzt gemalt, aber nur dort, wo die Schablone leer ist. Darum hat die
//    Linie nie Löcher und bleibt auch weit weg gleich breit. Aussen herum kommt noch ein dunkler Rand (Schnee, Nebel).
//  - Ganz nah wird die Karosserie fast unsichtbar und die Linie schwach, damit er nie die Strasse verdeckt.
//  - Darüber eine kleine Fahne und, wenn sie nicht breiter als er ist, der Name (auf dem HUD gemalt). Schrauben: CONFIG.geist.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { baueAuto } from './car.js';
import { autoModell } from './autos.js';
import { baueFederung } from './federung.js';
import { miniText, miniBreite } from './tacho.js';
import { zeichneMiniFahne } from './profil.js';
import { t } from './texte.js';
import { BIT } from './geistcode.js';
import { oeffne } from './geistspeicher.js';

const G = CONFIG.geist, klemme = (x, a, b) => (x < a ? a : x > b ? b : x), weich = (a, b, x) => { const k = klemme((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const BIT_GEIST = 2; // eigenes Bit im Stencil (die Schatten benutzen das erste)
const stencil = (func, zPass) => ({ stencilWrite: true, stencilRef: BIT_GEIST, stencilFuncMask: BIT_GEIST, stencilWriteMask: BIT_GEIST, stencilFunc: func, stencilZPass: zPass });

// Karosserie, Räder und Lampen: alle Materialien halb durchsichtig (deck = { value: 0 bis 1 }), mit einem Hauch Eisblau
function machDurchsichtig(auto, deck) {
  const farbe = { value: new THREE.Color(G.farbe) }, schon = new Set();
  const netze = []; auto.objekt.traverse((o) => { if (o.isMesh && o !== auto.blob && o !== auto.glut.mesh) netze.push(o); });
  for (const o of netze) {
    const m = o.material; o.renderOrder = -0.59; // (nach Himmel und Wolken, vor Staub und Schatten)
    if (schon.has(m)) continue; schon.add(m); const vorher = m.onBeforeCompile, schluessel = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (s, r) => {
      if (vorher) vorher.call(m, s, r); s.uniforms.uGeist = deck; s.uniforms.uGeistFarbe = farbe;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGeist; uniform vec3 uGeistFarbe;')
        .replace('#include <fog_fragment>', `gl_FragColor.rgb = mix(gl_FragColor.rgb, uGeistFarbe, ${G.farbeStark.toFixed(3)});\n#include <fog_fragment>\ngl_FragColor.a = uGeist;`);
    };
    m.customProgramCacheKey = () => `geist-${schluessel}-${m.type}`; m.transparent = true; m.depthWrite = false; m.needsUpdate = true;
  }
}

// Schablone und Umriss: ein Netz aus allen Teilen (nur Ecken, keine Farben), beim Umriss je Richtung einmal versetzt; je ein einziger Zeichenaufruf.
// aRad: Lenkachse eines Rads (x, z) und Art (0 Karosserie, 1 Rad hinten, 2 Rad vorne)
const RICHTUNGEN = [ // [x, y, dunkel]: zuerst die blaue Linie (halbe und ganze Breite), dann der dunkle Rand
  ...[[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [1, 0], [-1, 0], [0, 1], [0, -1], [0.75, 0.75], [-0.75, 0.75], [0.75, -0.75], [-0.75, -0.75]].map((r) => [...r, 0]),
  ...[[0.85, 0.85], [-0.85, 0.85], [0.85, -0.85], [-0.85, -0.85]].map((r) => [...r, 1])];
const LAGE_GLSL = /* glsl */ `
  attribute vec3 aRad; uniform mat4 uKarosse; uniform float uLenk;
  vec3 lage(float gross) { // Ecke im Auto: Karosserie federt, Vorderräder lenken (gross: Räder etwas kleiner, sie stehen sonst je nach Drehung vor oder hinter dem echten)
    if (aRad.z < 0.5) return (uKarosse * vec4(position, 1.0)).xyz;
    vec3 p = position; vec2 q = p.xz - aRad.xy; if (aRad.z > 1.5) { float s = sin(uLenk), c = cos(uLenk); q = vec2(c * q.x + s * q.y, c * q.y - s * q.x); }
    return vec3(aRad.x, 0.33, aRad.y) + (vec3(aRad.x + q.x, p.y, aRad.y + q.y) - vec3(aRad.x, 0.33, aRad.y)) * gross;
  }`;
function baueUmriss(auto) {
  const pos = [], rad = [], index = [], ecken = new Map(), sp = auto.modell.schwerpunktHoehe, dazu = (g, x, y, z, sx, art, ohne = []) => {
    const P = g.attributes.position; for (let i = 0; i < P.count; i++) {
      if (ohne.some(([a, b]) => i >= a && i < b)) continue; // (Schmutzlappen: von der Seite dünner als ein Bildpunkt, das gäbe Stummel)
      const a = P.getX(i) * sx + x, b = P.getY(i) + y, c = P.getZ(i) + z, k = `${art}|${x}|${z}|${Math.round(a * 200)}|${Math.round(b * 200)}|${Math.round(c * 200)}`; let n = ecken.get(k);
      if (n === undefined) { n = pos.length / 3; ecken.set(k, n); pos.push(a, b, c); rad.push(x, z, art); } index.push(n);
      if (sx < 0 && i % 3 === 2) { const l = index.length; [index[l - 1], index[l - 2]] = [index[l - 2], index[l - 1]]; } // (gespiegeltes Rad: Reihenfolge der Ecken drehen, sonst wäre innen aussen)
    }
  };
  for (const m of auto.teilMeshes) if (m.name !== 'auto-batterie') dazu(m.geometry, 0, -sp, 0, 1, 0, m.name === 'auto-karosserie' ? auto.netze.lappen : []);
  for (const r of auto.raeder) { const p = r.lenk.position; dazu(r.dreh.geometry, p.x, p.y, p.z, r.dreh.scale.x, r.vorne ? 2 : 1); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRad', new THREE.Float32BufferAttribute(rad, 3));
  g.setAttribute('aRichtung', new THREE.InstancedBufferAttribute(new Float32Array(RICHTUNGEN.flat()), 3)); g.setIndex(index); g.instanceCount = RICHTUNGEN.length;
  const gemeinsam = { uKarosse: { value: auto.karosse.matrix }, uLenk: { value: 0 } }, mat = new THREE.ShaderMaterial({
    uniforms: { ...gemeinsam, uPixel: { value: new THREE.Vector4(1, 1, 1, 2) }, uBlau: { value: new THREE.Color(G.umriss.farbe) }, uDunkel: { value: new THREE.Color(G.umriss.rand) }, uStark: { value: new THREE.Vector2(1, 1) } },
    vertexShader: /* glsl */ `${LAGE_GLSL}
      attribute vec3 aRichtung; uniform vec4 uPixel; varying float vDunkel;
      void main() {
        vec3 p = lage(1.0); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        // Unter den Reifen liegt die Strasse näher an der Kamera als das Rad: dort die Tiefe etwas nach vorne ziehen, sonst fehlte die Linie
        float d = length(mv.xyz), vor = clamp(uPixel.w * d * d / (projectionMatrix[1][1] * uPixel.y), 0.04, 4.0) * (1.0 - smoothstep(0.05, 0.3, p.y));
        vec4 n = projectionMatrix * vec4(mv.xyz * (1.0 - min(0.5, vor / d)), 1.0); gl_Position.z = n.z / n.w * gl_Position.w;
        gl_Position.xy += aRichtung.xy * (aRichtung.z > 0.5 ? uPixel.w : uPixel.z) * 2.0 / uPixel.xy * gl_Position.w; vDunkel = aRichtung.z;
      }`,
    fragmentShader: 'uniform vec3 uBlau; uniform vec3 uDunkel; uniform vec2 uStark; varying float vDunkel;\nvoid main() { gl_FragColor = vDunkel > 0.5 ? vec4(uDunkel, uStark.y) : vec4(uBlau, uStark.x);\n#include <colorspace_fragment>\n}',
    transparent: true, ...stencil(THREE.NotEqualStencilFunc, THREE.ReplaceStencilOp),
  });
  const gs = new THREE.BufferGeometry(); for (const n of ['position', 'aRad']) gs.setAttribute(n, g.attributes[n]); gs.setIndex(g.index);
  const schablone = new THREE.Mesh(gs, new THREE.ShaderMaterial({ uniforms: gemeinsam, vertexShader: `${LAGE_GLSL}\nvoid main() { // (Räder ein wenig weiter weg: das echte dreht sich, seine Felge soll nie dahinter verschwinden)\n  vec4 p = modelViewMatrix * vec4(lage(0.96), 1.0); gl_Position = projectionMatrix * p; if (aRad.z > 0.5) { vec4 n = projectionMatrix * vec4(p.xyz * (1.0 + 0.07 / length(p.xyz)), 1.0); gl_Position.z = n.z / n.w * gl_Position.w; } }`, fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }',
    colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4, ...stencil(THREE.AlwaysStencilFunc, THREE.ReplaceStencilOp) }));
  schablone.name = 'geist-schablone'; schablone.frustumCulled = false; schablone.renderOrder = -0.6; schablone.matrixAutoUpdate = false; auto.objekt.add(schablone);
  const netz = new THREE.Mesh(g, mat); netz.name = 'geist-umriss'; netz.frustumCulled = false; netz.renderOrder = -0.58; netz.matrixAutoUpdate = false; auto.objekt.add(netz);
  const u = mat.uniforms;
  return { netz, stark: 0, bild(stark, lenk, b, h) { this.stark = stark; netz.visible = stark > 0.02; u.uStark.value.set(stark, stark * G.umriss.randStark); gemeinsam.uLenk.value = lenk; const w = Math.max(1, Math.round(h / 180 * G.umriss.breite)); u.uPixel.value.set(b, h, w, w + Math.max(1, Math.round(w / 2))); } };
}

// hoehe(x, z) = Geländehöhe (für das Schildchen hinter Hügeln)
export function baueGeist({ szene, kamera, renderer, hoehe }) {
  const deck = { value: 0 }, o = {}, federung = baueFederung(), rad = { lenkwinkel: 0, strecke: 0, tempo: 0 }, V = new THREE.Vector3(), schild = document.createElement('canvas');
  let auto = null, umriss = null, breitImBild = 0, gebaut = '', leser = null, nx = 0, nz = 0, vxAlt = 0, vzAlt = 0, zeitAlt = -1, schildText = '', pruefUhr = 0, frei = true;
  const S = {
    geist: null, art: 'aus',
    ort: { an: false, x: 0, z: 0 }, // für die Minimap
    deck, get auto() { return auto; }, get umriss() { return umriss; }, get breitImBild() { return breitImBild; }, get leser() { return leser; }, lage: o, schild,
    get aktiv() { return !!leser; },
    // Geist für diese Fahrt (null = keiner). Das Modell bleibt für den nächsten Start stehen, wenn Auto und Lack gleich sind. Ergebnis: fährt einer mit?
    waehle(geist, art = 'aus') {
      S.geist = null; S.art = art; leser = null; S.ort.an = false; deck.value = 0; breitImBild = 0; if (auto) auto.objekt.visible = false; if (!geist) return false;
      const l = oeffne(geist); if (!l) return false; const neu = `${geist.auto}/${geist.lack}`;
      if (neu !== gebaut) {
        S.freigeben(); const m = autoModell(geist.auto); auto = baueAuto({ ...m, id: `${m.id}-geist` }, geist.lack, 320); gebaut = neu; // (eigene Id: ohne Cockpit)
        auto.objekt.name = 'geist'; if (auto.blob) auto.blob.visible = false; auto.batterie(false); auto.glut.mesh.visible = false; machDurchsichtig(auto, deck); umriss = baueUmriss(auto); szene.add(auto.objekt); renderer.compile(auto.objekt, kamera, szene); auto.objekt.visible = false;
      }
      leser = l; S.geist = geist; zeitAlt = -1; federung.reset(); male(); return true;
    },
    freigeben() { if (auto) auto.dispose(); auto = null; umriss = null; gebaut = ''; },
    // Jedes Bild: dt (0 = Pause), zeit = Uhr der Aufzeichnung, an = Zeit läuft (ab GO), px / pz = dein Auto, lampen = Zustand der Lampen an deinem Auto
    bild(dt, zeit, an, px, pz, lampen) {
      if (!leser) return; const da = an && zeit < leser.dauer + G.bleibt; S.ort.an = da; if (!da) { auto.objekt.visible = false; return; }
      leser.bei(zeit, o); const k = zeitAlt < 0 ? 1 : Math.min(1, dt * 14), w = o.w, si = Math.sin(w), co = Math.cos(w); S.ort.x = o.x; S.ort.z = o.z;
      nx += (o.nx - nx) * k; nz += (o.nz - nz) * k; auto.objekt.position.set(o.x, o.y, o.z); auto.objekt.rotation.set(-nx, w, nz, 'YXZ');
      if (dt > 0) { // Karosserie: nickt und rollt nach der Beschleunigung seiner Bahn
        const ax = klemme((o.vx - vxAlt) / dt, -30, 30), az = klemme((o.vz - vzAlt) / dt, -30, 30); if (zeitAlt >= 0) federung.schritt(dt, ax * si + az * co, ax * co - az * si, 0); vxAlt = o.vx; vzAlt = o.vz;
        rad.tempo = o.vx * si + o.vz * co; rad.strecke = rad.tempo * dt; rad.lenkwinkel = o.lenk; auto.raederBewegen(rad); zeitAlt = zeit;
      }
      auto.federung(federung); auto.lichter((o.bits & BIT.bremse) !== 0, (o.bits & BIT.rueck) !== 0); auto.lampen(lampen);
      // Durchsichtig: fern kräftig, nah fast nichts (Abstand zu deinem Auto und zur Kamera), am Ende blendet er aus
      const K = kamera.position, dk = Math.hypot(o.x - K.x, o.y + 0.7 - K.y, o.z - K.z), d = Math.min(Math.hypot(o.x - px, o.z - pz), dk);
      const ende = klemme((leser.dauer + G.bleibt - zeit) / 0.6, 0, 1), w1 = weich(G.nah, G.fern, d);
      deck.value = dk < G.wegAb ? 0 : (G.deckNah + (G.deckFern - G.deckNah) * w1) * ende;
      renderer.getDrawingBufferSize(P); umriss.bild(dk < G.wegAb ? 0 : (G.umriss.nah + (G.umriss.fern - G.umriss.nah) * w1) * weich(G.wegAb, G.wegAb + 1, dk) * ende, o.lenk, P.x, P.y);
      auto.objekt.scale.setScalar(Math.max(1, G.umriss.mindest * dk / (kamera.projectionMatrix.elements[5] * 90 * auto.modell.masse.breite))); // (sehr weit weg etwas grösser, sonst bliebe kein ganzer Bildpunkt übrig)
      auto.objekt.visible = deck.value > 0.03 && dk < G.sichtweite; S.abstand = d; S.kameraWeg = dk; if (auto.objekt.visible) misst();
      // Schildchen: steht ein Hügel dazwischen? (fünf Mal je Sekunde nachsehen)
      pruefUhr -= dt; if (pruefUhr <= 0) { pruefUhr = 0.2; frei = true; for (let i = 1; i < 12 && frei; i++) { const f = i / 12; if (hoehe(K.x + (o.x - K.x) * f, K.z + (o.z - K.z) * f) > K.y + (o.y + 1.8 - K.y) * f + 0.2) frei = false; } }
    },
    // Kleine Fahne und Name über dem Geist, hinter das HUD gemalt (c = Leinwand 320 x 180). Der Name nur, wenn er nicht breiter ist als der Geist
    maleSchild(c) {
      S.schildOrt = null; if (!leser || !S.ort.an || !auto.objekt.visible || !frei || S.abstand < G.schild.ab || S.kameraWeg > G.schild.bis) return;
      V.set(o.x, o.y + (auto.modell.masse.hoehe || 1.4) + G.schild.hoch, o.z).project(kamera); if (V.z > 1 || Math.abs(V.x) > 1 || Math.abs(V.y) > 1) return; if (schildText !== text()) male();
      const b = schild.width <= breitImBild ? schild.width : FAHNE, x = Math.round((V.x + 1) * 160 - b / 2), y = Math.round((1 - V.y) * 90 - schild.height) - 1; S.schildOrt = LAGE; LAGE.x = x; LAGE.y = y; LAGE.b = b;
      c.globalAlpha = G.schild.deckt * weich(G.schild.ab, G.schild.ab + 4, S.abstand); c.globalCompositeOperation = 'destination-over'; c.drawImage(schild, 0, 0, b, schild.height, x, y, b, schild.height); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    },
    abstand: 0, kameraWeg: 0, schildOrt: null,
  };
  const LAGE = { x: 0, y: 0, b: 0 }, P = new THREE.Vector2(), FAHNE = 9, text = () => S.geist.name || t(S.art === 'letzter' ? 'geist.letzter' : S.art === 'freund' ? 'geist.freund' : 'geist.best');
  // Wie breit ist er im Bild (Rasterpunkte von 320)? Aus den vier Ecken seines Grundrisses
  function misst() {
    const M = auto.modell.masse, si = Math.sin(o.w), co = Math.cos(o.w); let x0 = 9, x1 = -9;
    for (let i = 0; i < 4; i++) { const a = (i & 1 ? 0.5 : -0.5) * M.breite, l = (i & 2 ? 0.5 : -0.5) * M.laenge; V.set(o.x + a * co + l * si, o.y + 0.6, o.z - a * si + l * co).project(kamera); if (V.z > 1) { breitImBild = 0; return; } if (V.x < x0) x0 = V.x; if (V.x > x1) x1 = V.x; }
    breitImBild = (x1 - x0) * 160;
  }
  function male() {
    schildText = text(); schild.width = FAHNE + 2 + miniBreite(schildText) + 1; schild.height = 7; const c = schild.getContext('2d');
    zeichneMiniFahne(c, S.geist.land, 1, 1); miniText(c, schildText, FAHNE + 2, 1, G.schild.farbe, G.schild.schatten);
  }
  return S;
}
