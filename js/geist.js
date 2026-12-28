// Geisterauto auf der Strasse (M15): fährt eine aufgezeichnete Fahrt (js/geistspeicher.js) genau nach. Nur Anzeige: keine Kollision, kein Ton, kein Staub,
// kein Einfluss aufs Fahren. Seine Uhr ist die der Aufzeichnung (Physik-Schritte seit GO): Pause hält ihn an, Neustart setzt ihn zurück.
//  - Durchsichtig im Pixel-Look: Der Shader lässt nach einem festen Muster (4 x 4 Bildpunkte) Punkte weg. Je näher, desto mehr, damit er nie die Strasse verdeckt.
//  - Darüber ein Schildchen mit Fahne und Name (auf dem HUD gemalt, versteckt sich hinter Hügeln). Schrauben: CONFIG.geist.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { baueAuto } from './car.js';
import { autoModell } from './autos.js';
import { baueFederung } from './federung.js';
import { pixelText, textBreite } from './pixel.js';
import { zeichneFahne } from './profil.js';
import { t } from './texte.js';
import { BIT } from './geistcode.js';
import { oeffne } from './geistspeicher.js';

const G = CONFIG.geist, klemme = (x, a, b) => (x < a ? a : x > b ? b : x), weich = (a, b, x) => { const k = klemme((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// Muster: Schwelle je Bildpunkt in einem Feld von 4 x 4 (geordnetes Raster, 0 bis 15 Sechzehntel)
const MUSTER = 'uniform float uGeist; uniform vec3 uGeistFarbe;\nfloat geist2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }\nfloat geist4(vec2 a) { return geist2(0.5 * a) * 0.25 + geist2(a); }';
// Alle Materialien eines Autos durchsichtig machen (deck = { value: 0 bis 1 })
function machGeisterhaft(auto, deck) {
  const farbe = { value: new THREE.Color(G.farbe) }, schon = new Set();
  auto.objekt.traverse((o) => {
    const m = o.material; if (!m || schon.has(m)) return; schon.add(m); const vorher = m.onBeforeCompile, schluessel = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (s, r) => {
      if (vorher) vorher.call(m, s, r); s.uniforms.uGeist = deck; s.uniforms.uGeistFarbe = farbe;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${MUSTER}`)
        .replace('void main() {', 'void main() {\n  if (uGeist <= geist4(gl_FragCoord.xy)) discard;')
        .replace('#include <fog_fragment>', `gl_FragColor.rgb = mix(gl_FragColor.rgb, uGeistFarbe, ${G.farbeStark.toFixed(3)});\n#include <fog_fragment>`);
    };
    m.customProgramCacheKey = () => `geist-${schluessel}-${m.type}`; m.needsUpdate = true;
  });
}

// hoehe(x, z) = Geländehöhe (für das Schildchen hinter Hügeln)
export function baueGeist({ szene, kamera, renderer, hoehe }) {
  const deck = { value: 0 }, o = {}, federung = baueFederung(), rad = { lenkwinkel: 0, strecke: 0, tempo: 0 }, V = new THREE.Vector3(), schild = document.createElement('canvas');
  let auto = null, gebaut = '', leser = null, nx = 0, nz = 0, vxAlt = 0, vzAlt = 0, zeitAlt = -1, schildText = '', pruefUhr = 0, frei = true;
  const S = {
    geist: null, art: 'aus',
    ort: { an: false, x: 0, z: 0 }, // für die Minimap
    deck, get auto() { return auto; }, get leser() { return leser; }, lage: o, schild,
    get aktiv() { return !!leser; },
    // Geist für diese Fahrt (null = keiner). Das Modell bleibt für den nächsten Start stehen, wenn Auto und Lack gleich sind. Ergebnis: fährt einer mit?
    waehle(geist, art = 'aus') {
      S.geist = null; S.art = art; leser = null; S.ort.an = false; deck.value = 0; if (auto) auto.objekt.visible = false; if (!geist) return false;
      const l = oeffne(geist); if (!l) return false; const neu = `${geist.auto}/${geist.lack}`;
      if (neu !== gebaut) {
        S.freigeben(); const m = autoModell(geist.auto); auto = baueAuto({ ...m, id: `${m.id}-geist` }, geist.lack, 320); gebaut = neu; // (eigene Id: ohne Cockpit)
        auto.objekt.name = 'geist'; if (auto.blob) auto.blob.visible = false; auto.batterie(false); auto.glut.mesh.visible = false; machGeisterhaft(auto, deck); szene.add(auto.objekt); renderer.compile(auto.objekt, kamera, szene); auto.objekt.visible = false;
      }
      leser = l; S.geist = geist; zeitAlt = -1; federung.reset(); male(); return true;
    },
    freigeben() { if (auto) auto.dispose(); auto = null; gebaut = ''; },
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
      deck.value = dk < G.wegAb ? 0 : (G.deckNah + (G.deckFern - G.deckNah) * weich(G.nah, G.fern, d)) * klemme((leser.dauer + G.bleibt - zeit) / 0.6, 0, 1);
      auto.objekt.visible = deck.value > 0.03 && dk < G.sichtweite; S.abstand = d; S.kameraWeg = dk;
      // Schildchen: steht ein Hügel dazwischen? (fünf Mal je Sekunde nachsehen)
      pruefUhr -= dt; if (pruefUhr <= 0) { pruefUhr = 0.2; frei = true; for (let i = 1; i < 12 && frei; i++) { const f = i / 12; if (hoehe(K.x + (o.x - K.x) * f, K.z + (o.z - K.z) * f) > K.y + (o.y + 1.8 - K.y) * f + 0.2) frei = false; } }
    },
    // Name mit Fahne über dem Geist, hinter das HUD gemalt (c = Leinwand 320 x 180)
    maleSchild(c) {
      S.schildOrt = null; if (!leser || !S.ort.an || !auto.objekt.visible || !frei || S.abstand < G.schild.ab || S.kameraWeg > G.schild.bis) return;
      V.set(o.x, o.y + G.schild.hoch, o.z).project(kamera); if (V.z > 1 || Math.abs(V.x) > 1 || Math.abs(V.y) > 1) return; if (schildText !== text()) male();
      const x = Math.round((V.x + 1) * 160 - schild.width / 2), y = Math.round((1 - V.y) * 90 - schild.height); S.schildOrt = LAGE; LAGE.x = x; LAGE.y = y;
      c.globalAlpha = G.schild.deckt * weich(G.schild.ab, G.schild.ab + 6, S.abstand); c.globalCompositeOperation = 'destination-over'; c.drawImage(schild, x, y); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    },
    abstand: 0, kameraWeg: 0, schildOrt: null,
  };
  const LAGE = { x: 0, y: 0 }, text = () => S.geist.name || t(S.art === 'letzter' ? 'geist.letzter' : S.art === 'freund' ? 'geist.freund' : 'geist.best');
  function male() {
    schildText = text(); schild.width = textBreite(schildText) + 20; schild.height = 11; const c = schild.getContext('2d'); c.fillStyle = 'rgba(14, 20, 28, 0.62)'; c.fillRect(0, 0, schild.width, 11);
    zeichneFahne(c, S.geist.land, 2, 2); pixelText(c, schildText, 17, 2, 1, G.schild.farbe);
  }
  return S;
}
