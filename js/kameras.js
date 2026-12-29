// Kameras (M11d): HECK (Standard, die Verfolgerkamera in js/main.js, unverändert), VOGEL (Vogelperspektive schräg von oben),
// HAUBE (Motorhaube) und seit M12a COCKPIT (Sicht des Fahrers, seit M12a.2 mit eigener Bewegung; nur Autos mit Innenraum). Die Heckkamera rechnet immer weiter wie bisher; die anderen
// Modi setzen danach Lage, Blick und Sichtfeld der Kamera neu. Beim Umschalten blendet die Kamera kurz weich über
// (Lage und Drehung, CONFIG.kamera.modi.uebergang). Werte: CONFIG.kamera.modi.
// Kein Garbage pro Bild: alle Vektoren werden wiederverwendet.

import * as THREE from 'three';
import { CONFIG } from './config.js';

export const KAMERA_MODI = ['heck', 'vogel', 'haube', 'cockpit'];

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion();
const eu = new THREE.Euler(0, 0, 0, 'YXZ'), OBEN = new THREE.Vector3(0, 1, 0);
const wnorm = (w) => Math.atan2(Math.sin(w), Math.cos(w));
const glatt = (rate, dt) => 1 - Math.exp(-rate * dt);

// api: { kamera, physik, auto() (das aktuelle Auto-Modell), flug, bodenHoehe(x, z), korrektur(pos, ueberBoden), steigung() (Steigung der Strasse
//        am Auto in Fahrtrichtung, + = bergauf), hauben() (Kamerapunkt des gewählten Autos), baeume() (Liste
//        { x, z, r, h, y } der Baumkronen), cockpit() (M12a: Kamerapunkt im Cockpit des gewählten Autos oder null), dazu fürs Cockpit
//        (M12a.2) federung (js/federung.js), neigung ({ neigX, neigZ } des Autos im Gelände), belag() (Untergrund-Id) }
export function baueKameras(api) {
  const { kamera, physik, flug } = api;
  const K = CONFIG.kamera;
  const M = K.modi;
  let modus = 'heck';
  const nahNormal = kamera.near; // (M12a: im Cockpit zeichnet die Kamera näher, sonst wie bisher)
  const hatCockpit = () => !!(api.cockpit && api.cockpit());
  // Übergang: Lage/Drehung/Sichtfeld der vorherigen Kamera, t läuft von 0 bis 1
  const ueb = { t: 1, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: K.sichtfeld };
  // zuletzt gezeigte Kamera (für den Übergang beim nächsten Wechsel)
  const ende = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: K.sichtfeld };
  // Vogel: gedämpfte Richtung, Höhe und Neigung
  const vg = { yaw: 0, y: 0, neig: 0, pitch: 0, heben: 0, pos: new THREE.Vector3(), blick: new THREE.Vector3() };
  // Haube: gedämpfter Blick zur Strasse voraus (korr), Ruck (Aufprall/Landung)
  const hb = { ruck: 0, ruckV: 0, korr: 0 };
  let weg = 0; // M12a.2: so weit (Meter) ist die gezeigte Kamera im Übergang noch von ihrem Ziel entfernt
  const info = { wechsel: 0, ueberBoden: 0, korrigiert: 0 }; // (für Tests)

  // Baumkronen (Tannen, Laubbäume) in einem Raster (16 m): Kreis r = halbe Bildbreite mal kroneAnteil, bis zur Baumhöhe
  const R = 16, kronen = new Map();
  for (const b of (api.baeume ? api.baeume() : [])) {
    const k = `${Math.floor(b.x / R)},${Math.floor(b.z / R)}`;
    if (!kronen.has(k)) kronen.set(k, []);
    kronen.get(k).push(b);
  }
  let hebenZiel = 0;
  function kronenAusweichen(pos) {
    const V = M.vogel;
    hebenZiel = 0;
    for (let runde = 0; runde < 4; runde++) {
      let drin = null;
      const cx = Math.floor(pos.x / R), cz = Math.floor(pos.z / R);
      for (let i = -1; i <= 1 && !drin; i++) for (let j = -1; j <= 1 && !drin; j++) {
        for (const b of kronen.get(`${cx + i},${cz + j}`) || []) {
          const r = b.r + V.kroneLuft, dx = pos.x - b.x, dz = pos.z - b.z;
          if (dx * dx + dz * dz < r * r && pos.y < b.y + b.h + V.kroneLuft) { drin = b; break; }
        }
      }
      if (!drin) return;
      // radial aus der Krone hinaus (stetig: die Kamera gleitet am Rand entlang); liegt das Auto selbst darin, heben
      const ex = pos.x - drin.x, ez = pos.z - drin.z, l = Math.hypot(ex, ez) || 1e-3, r = drin.r + V.kroneLuft;
      const ax = physik.x - drin.x, az = physik.z - drin.z;
      const frei = ax * ax + az * az > r * r;
      if (frei) { pos.x = drin.x + (ex / l) * r; pos.z = drin.z + (ez / l) * r; }
      if (!frei) { hebenZiel = Math.max(hebenZiel, drin.y + drin.h + V.kroneLuft - pos.y); return; }
    }
  }

  function fovSetzen(f) {
    if (kamera.fov !== f) { kamera.fov = f; kamera.updateProjectionMatrix(); }
  }

  // Vogel: Kamera hinter und über dem Auto. Höhe und Abstand aus CONFIG; der Blick ist so geneigt, dass das Auto im
  // unteren Drittel des Bildes steht (autoImBild = senkrechte Lage im Bild, −1 unten … +1 oben) – der Horizont bleibt
  // dadurch oben sichtbar.
  function vogelZiel(dt, sofort) {
    const V = M.vogel;
    let ziel = physik.richtung;
    if (physik.tempo > 3 && physik.vVor > 0) ziel = physik.richtung + wnorm(Math.atan2(physik.vx, physik.vz) - physik.richtung) * V.fahrtrichtungAnteil;
    const yAuto = api.auto().objekt.position.y;
    const st = api.steigung();
    if (sofort) { vg.yaw = ziel; vg.y = yAuto; vg.neig = st; } else {
      // (höchstens drehMax Grad je Sekunde: dreht sich das Auto, schwenkt die Kamera nicht ruckartig mit)
      const dMax = V.drehMax * Math.PI / 180 * dt;
      vg.yaw += Math.max(-dMax, Math.min(dMax, wnorm(ziel - vg.yaw) * glatt(V.nachfuehren, dt)));
      // in der Luft folgt sie der Höhe nur langsam (kein Mitspringen), am Boden gedämpft
      vg.y += (yAuto - vg.y) * glatt(flug.inLuft ? V.hoeheLuft : V.hoeheGlaetten, dt);
      if (!flug.inLuft) vg.neig += (st - vg.neig) * glatt(V.neigungGlaetten, dt);
    }
    const s = Math.sin(vg.yaw), c = Math.cos(vg.yaw);
    const tu = api.tunnel ? api.tunnel.tauchen(physik.x, physik.z) : 0, TV = CONFIG.tunnel.vogel, ab = tu ? V.abstand - TV.naeher * tu : V.abstand; // (M16b: im Tunnel taucht sie unter die Decke)
    vg.pos.set(physik.x - s * ab, vg.y + (tu ? V.hoehe + (TV.hoch - V.hoehe) * tu : V.hoehe), physik.z - c * ab);
    // nicht in eine Baumkrone: Kamera rückt waagrecht zum Auto hin, bis sie draussen ist
    kronenAusweichen(vg.pos);
    // Heben über eine Krone: schnell hoch, langsam wieder runter (kein Sprung)
    if (sofort) vg.heben = hebenZiel; else vg.heben += (hebenZiel - vg.heben) * glatt(hebenZiel > vg.heben ? V.hebenHoch : V.hebenRunter, dt);
    vg.pos.y += vg.heben;
    // nicht ins Gelände / in die Felswand: Kamera hebt sich, statt durchzufahren
    const yVor = vg.pos.y;
    api.korrektur(vg.pos, V.ueberBoden);
    // Sichtlinie zum Auto frei: liegt Gelände dazwischen, Kamera höher (gedämpft über vg.y nicht nötig: direkt)
    for (let k = 1; k < 8; k++) {
      const u = k / 8, x = vg.pos.x + (physik.x - vg.pos.x) * u, z = vg.pos.z + (physik.z - vg.pos.z) * u;
      const ySicht = vg.pos.y + (yAuto + 0.8 - vg.pos.y) * u, boden = api.bodenHoehe(x, z) + V.sichtLuft;
      if (boden > ySicht) vg.pos.y += (boden - ySicht) / (1 - u);
    }
    if (vg.pos.y > yVor + 0.01) info.korrigiert++;
    // Blick: Neigung so, dass das Auto bei autoImBild steht; Steigung nur schwach (neigungAnteil)
    const dist = Math.hypot(physik.x - vg.pos.x, physik.z - vg.pos.z);
    const hoch = vg.pos.y - (yAuto + V.autoHoehe);
    const elev = Math.atan2(hoch, dist);
    const tanHalb = Math.tan(V.sichtfeld * Math.PI / 360);
    let pitch = elev - Math.atan(-V.autoImBild * tanHalb) - Math.atan(vg.neig) * V.neigungAnteil;
    // Horizont-Sicherung: steigt das Gelände voraus (Hang, Talwand), hebt sich der Blick so weit, dass oben noch
    // horizontLuft Grad Himmel/Berge über dem höchsten Geländepunkt voraus bleiben – aber das Auto bleibt im Bild (autoMin)
    let hoechst = -1;
    for (const d of V.horizontProben) {
      const w = Math.atan2(api.bodenHoehe(vg.pos.x + s * d, vg.pos.z + c * d) - vg.pos.y, d);
      if (w > hoechst) hoechst = w;
    }
    const halb = V.sichtfeld * Math.PI / 360, GRAD = Math.PI / 180;
    // (M12a) ferne Hänge: nur ein schmaler Streifen, und das Auto rutscht dafür höchstens bis fernAutoMin
    if (V.fernProben) {
      let fern = -1;
      for (const d of V.fernProben) {
        const w = Math.atan2(api.bodenHoehe(vg.pos.x + s * d, vg.pos.z + c * d) - vg.pos.y, d);
        if (w > fern) fern = w;
      }
      pitch = Math.min(pitch, Math.max(halb - fern - V.fernLuft * GRAD, elev - Math.atan(-V.fernAutoMin * tanHalb)));
    }
    pitch = Math.min(pitch, halb - hoechst - V.horizontLuft * GRAD);
    pitch = Math.max(pitch, elev - Math.atan(-V.autoMin * tanHalb), V.neigungMin * GRAD);
    if (sofort) vg.pitch = pitch; else vg.pitch += (pitch - vg.pitch) * glatt(V.blickGlaetten, dt);
    pitch = vg.pitch;
    vg.blick.set(vg.pos.x + s * Math.cos(pitch), vg.pos.y - Math.sin(pitch), vg.pos.z + c * Math.cos(pitch));
    kamera.position.copy(vg.pos);
    kamera.up.copy(OBEN);
    kamera.lookAt(vg.blick);
    fovSetzen(V.sichtfeld);
  }

  // Haube: Kamera vorne auf der Motorhaube des gewählten Autos, fest an der Karosserie (die Haube steht im Bild still),
  // Blick geradeaus und blickNeigung nach unten. Nicken und Rollen kommen aus der Federung, im Haube-Modus aber nur sehr
  // schwach (main.js schwächt die Federung dann ab, nickGrad/rollGrad). Dazu gedämpft ein Blick zur Strasse voraus
  // (Kuppe/Senke: die Strasse bleibt im Bild) und ein kleiner Ruck bei Aufprall und Landung.
  function haubeZiel(dt, sofort) {
    const P = api.hauben(), H = M.haube, a = api.auto();
    const korr = api.steigungVoraus ? api.steigungVoraus() * H.vorausAnteil : 0;
    if (sofort) { hb.ruck = 0; hb.ruckV = 0; hb.korr = korr; } else {
      hb.korr += (korr - hb.korr) * glatt(flug.inLuft ? H.vorausLuft : H.vorausGlaetten, dt);
      // Ruck: gedämpfte Feder (Stoss von aussen über stoss())
      hb.ruckV += (-H.ruckFeder * hb.ruck - H.ruckDaempfung * hb.ruckV) * dt;
      hb.ruck += hb.ruckV * dt;
    }
    const k = a.karosse;
    k.updateWorldMatrix(true, false);
    v1.set(0, P.hoch - a.modell.schwerpunktHoehe, P.vor).applyMatrix4(k.matrixWorld);
    kamera.position.copy(v1);
    k.getWorldQuaternion(kamera.quaternion);
    // (Three: die Kamera schaut entlang −z; halbe Drehung um die Hochachse = Blick nach vorne (+z); dann neigen, + = hoch)
    eu.set(hb.korr - hb.ruck - P.blickNeigung * Math.PI / 180, Math.PI, 0, 'YXZ');
    q1.setFromEuler(eu);
    kamera.quaternion.multiply(q1);
    fovSetzen(P.sichtfeld || H.sichtfeld);
  }

  // Cockpit (M12a.2): Das Auto (Karosserie mit Haube, Innenraum, Spiegeln, Uhren) ist starr, die Kamera ist der Kopf des Fahrers. Er
  // sitzt am Augenpunkt und dreht sich gegen das Auto: Was die Karosserie nickt, rollt und federt, macht er nur zum kleinen Teil mit
  // (kopfMit), Bodenwellen folgt er verzögert (nachlauf). Darum sieht man im Bild das ganze Auto arbeiten, der Horizont bleibt ruhig.
  // Dazu der Blick zur Strasse voraus wie bei HAUBE. Alles in einer weichen Grenze, damit die Uhren im Bild bleiben.
  // cp.hoch: Lage des Autos im Bild (Bildpunkte bei 320x180, + = höher), cp.neigen: Neigung im Bild (rad), beide nur zum Lesen (Tests)
  // M12b: Sprung: eigene Bewegung ausserhalb von "grenze" (sonst klebt das Auto im Flug am Deckel). s/sv = Auto im Bild (Bildpunkte, Tempo),
  // r/rv = Neigen (Grad), k/kv = Kopf über dem Sitz (Meter), w = Gewicht der Bewegung am Boden (im Flug 0), nick = so viel hebt sich die Nase
  // zusätzlich (rad, setzt js/main.js in federungFuer), T = vorausgesagte Flugzeit, st = Stärke (0..1), tL/stL = Zeit seit der Landung, Stärke
  const cp = { korr: 0, y: 0, v: 0, nickLang: 0, rollLang: 0, rau: 0, phase: 0, hoch: 0, neigen: 0, kopf: 0, probe: null, // (probe, nur Tests: [Bildpunkte, Grad, Kopf in Metern, Nase in Bildpunkten] festhalten)
    sprung: { s: 0, sv: 0, r: 0, rv: 0, k: 0, kv: 0, w: 1, nick: 0, T: 1, st: 0, fliegt: false, tL: 99, stL: 0, seite: 1 } };
  const sprungNull = () => { const J = cp.sprung; J.s = J.sv = J.r = J.rv = J.k = J.kv = J.nick = J.st = J.stL = 0; J.w = 1; J.T = 1; J.tL = 99; J.fliegt = false; };
  // Flugzeit beim Abheben voraussagen (Wurfparabel gegen den Boden): danach richten sich Ablauf und Stärke
  function flugzeit() {
    const g = flug.g, h = 1 / 30; let t = h;
    for (; t < 3; t += h) if (flug.y + flug.vy * t - 0.5 * g * t * t <= api.bodenHoehe(physik.x + physik.vx * t, physik.z + physik.vz * t)) break;
    return t;
  }
  const stufe = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  // weiche Grenze des ganzen Bildes: bis "ab" unverändert, darüber höchstens "max"
  const deckel = (x, ab, max) => { const a = Math.abs(x); return a <= ab ? x : Math.sign(x) * (ab + (max - ab) * Math.tanh((a - ab) / Math.max(1e-6, max - ab))); };
  // Schwung, der aus der Ruhe genau so weit ausschlägt (Feder hz, Dämpfung d)
  const schwungFuer = (weite, hz, d) => weite * 2 * Math.PI * hz * Math.exp((d / Math.sqrt(1 - d * d)) * Math.acos(d));
  function sprungSchritt(dt, S) {
    const J = cp.sprung;
    if (flug.inLuft && !J.fliegt) { J.T = Math.max(0.1, flugzeit()); J.st = S.staerkeMin + (1 - S.staerkeMin) * stufe(S.kurz, S.lang, J.T); J.fliegt = true; J.seite = N0(api.neigung.neigZ); }
    if (!flug.inLuft) J.fliegt = false;
    J.tL += dt;
    // Ablauf im Flug (p = Anteil der Flugzeit): zuerst hoch, dann sackt das Auto unter dem Fahrer weg und kippt nach vorne
    const p = J.fliegt ? flug.flugZeit / J.T : 0, fall = stufe(S.scheitel, 0.95, p);
    const zS = J.fliegt ? J.st * (S.abheben * (1 - fall) - S.fallen * fall) : 0, zK = J.fliegt ? J.st * S.schweben * stufe(0.1, 0.6, p) : 0;
    const hz = J.fliegt ? S.flugHz / Math.max(0.55, Math.min(1.1, J.T)) : S.federHz, d = J.fliegt ? 0.75 : S.federDaempfung, w = 2 * Math.PI * hz, wr = 2 * Math.PI * S.federHz;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      J.sv += (w * w * (zS - J.s) - 2 * d * w * J.sv) * h; J.s += J.sv * h;
      J.kv += (wr * wr * (zK - J.k) - 1.1 * wr * J.kv) * h; J.k += J.kv * h;
      J.rv += (wr * wr * -J.r - 2 * S.federDaempfung * wr * J.rv) * h; J.r += J.rv * h;
    }
    J.w += ((J.fliegt ? 0 : 1) - J.w) * glatt(J.fliegt ? S.bodenWeg : S.bodenZurueck, dt); if (!J.fliegt && J.w > 0.999) J.w = 1;
    if (!J.fliegt && J.tL > 4) { J.s = J.sv = J.r = J.rv = J.k = J.kv = 0; } // (ausgeschwungen: am Boden wieder genau wie vor dem Sprung)
  }
  const N0 = (x) => (x < 0 ? -1 : 1);
  const weich = (x, g) => (g > 0 ? x / Math.pow(1 + Math.pow(Math.abs(x / g), 4), 0.25) : 0); // (klein: unverändert, gross: höchstens g)
  function cockpitZiel(dt, sofort) {
    const P = api.cockpit(), C = M.cockpit, B = C.bewegung, H = M.haube, GRAD = Math.PI / 180;
    const jePixel = Math.tan(C.sichtfeld * GRAD / 2) / (CONFIG.bild.hoehe / 2); // rad je Bildpunkt (Bildmitte)
    const a = api.auto(), k = a.karosse, F = api.federung, N = api.neigung, f = B.faktor, S = B.sprung, J = cp.sprung, fs = f * S.faktor, nickAlt = J.nick;
    const korr = api.steigungVoraus() * H.vorausAnteil;
    if (sofort) { cp.korr = korr; cp.y = 0; cp.v = 0; cp.nickLang = N.neigX; cp.rollLang = N.neigZ; cp.rau = 0; cp.phase = 0; sprungNull(); } else {
      cp.korr += (korr - cp.korr) * glatt(flug.inLuft ? H.vorausLuft : H.vorausGlaetten, dt);
      cp.nickLang += (N.neigX - cp.nickLang) * glatt(B.nachlaufRate, dt); cp.rollLang += (N.neigZ - cp.rollLang) * glatt(B.nachlaufRate, dt);
      sprungSchritt(dt, S);
      // Feder (Aufprall): Stösse kommen über stoss(); in kleinen Schritten gerechnet
      const w = 2 * Math.PI * B.federHz, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      for (let i = 0; i < n; i++) { cp.v += (-w * w * cp.y - 2 * B.federDaempfung * w * cp.v) * h; cp.y += cp.v * h; }
      // Rütteln: Stärke je Belag und Tempo (weich ein und aus), in der Luft und im Stand keines
      const t = physik.tempo, voll = Math.max(0, Math.min(1, (t - B.ruettelnAb) / (B.ruettelnVoll - B.ruettelnAb)));
      cp.rau += ((flug.inLuft ? 0 : (B.belag[api.belag()] || 0) * voll) - cp.rau) * glatt(flug.inLuft ? 30 : 8, dt);
      cp.phase += 2 * Math.PI * Math.min(B.ruettelnHz, t * B.ruettelnJeMeter) * dt;
    }
    const r1 = Math.sin(cp.phase), r2 = Math.sin(cp.phase * 1.7 + 1), r3 = Math.sin(cp.phase * 0.63 + 2);
    // alles in Bildpunkten, + = das Auto rückt im Bild nach oben (der Kopf neigt sich gegenüber dem Auto nach unten)
    const nick = (k.rotation._x + nickAlt) * (1 - B.kopfMit) / jePixel; // (die Karosserie nickt schon mit faktor, js/main.js federungFuer)
    let hoch = -nick - cp.korr / jePixel + f * ((N.neigX - cp.nickLang) * B.nachlauf / jePixel + B.gelaende * F.hub / CONFIG.autoOptik.feder.hubMax + cp.y);
    let neigen = k.rotation._z * (1 - B.kopfMit) + f * (N.neigZ - cp.rollLang) * B.nachlauf;
    hoch = weich(hoch, B.grenze); neigen = weich(neigen, B.grenzeNeigen * GRAD);
    if (cp.probe) { hoch = cp.probe[0]; neigen = cp.probe[1] * GRAD; } // (nur Tests: feste Auslenkung)
    const hs = Math.max(-1, Math.min(1, B.grenze > 0 ? hoch / B.grenze : 0)), ns = B.grenzeNeigen > 0 ? neigen / (B.grenzeNeigen * GRAD) : 0;
    // M12b: Sprung dazu: im Flug tritt die Bewegung am Boden zurück (w), nach der Landung schüttelt es kurz. Nase: beim Abheben hebt sie
    // sich mehr als das Bild zeigt, der Blick geht mit in den Himmel (himmel)
    let kopf = cp.probe ? cp.probe[2] || 0 : fs * J.k; J.nick = cp.probe ? (cp.probe[3] || 0) * jePixel : 0;
    if (!cp.probe && (J.w < 1 || J.tL <= 4)) {
      const z = Math.exp(-J.tL / S.schuettelnZeit) * J.stL, ph = 2 * Math.PI * S.schuettelnHz * J.tL;
      hoch = J.w * hoch + fs * (J.s - S.schuetteln * z * Math.sin(ph)); hoch = deckel(hoch, B.grenze, hoch > 0 ? S.grenzeHoch : S.grenzeTief);
      neigen = J.w * neigen + fs * GRAD * (J.r + S.schuettelnNeigen * z * Math.sin(ph * 0.83)); neigen = deckel(neigen, B.grenzeNeigen * GRAD, S.grenzeNeigen * GRAD);
      const auf = fs * Math.max(0, J.s); J.nick = (1 + S.himmel) * auf * auf / (auf + 4) * jePixel;
    }
    hoch += f * B.ruetteln * cp.rau * (0.6 * r1 + 0.4 * r2); neigen += f * B.ruettelnNeigen * GRAD * cp.rau * r3;
    cp.hoch = hoch; cp.neigen = neigen; cp.kopf = kopf;
    k.updateWorldMatrix(true, false);
    // (rückt das Auto nach unten, sitzt der Kopf etwas höher; in der Kurve wird er nach aussen gedrückt)
    v1.set((P.seite || 0) - B.kopfSeite * f * ns, P.hoch - a.modell.schwerpunktHoehe - B.kopfHoch * f * hs + kopf, P.vor).applyMatrix4(k.matrixWorld);
    kamera.position.copy(v1);
    k.getWorldQuaternion(kamera.quaternion);
    eu.set(-hoch * jePixel - P.blickNeigung * GRAD, Math.PI, neigen, 'YXZ');
    q1.setFromEuler(eu);
    kamera.quaternion.multiply(q1);
    fovSetzen(C.sichtfeld);
  }

  // Nahe Grenze der Kamera: nur im Cockpit näher (Lenkrad, Säulen), sonst genau wie vorher
  function nahSetzen(n) {
    if (kamera.near !== n) { kamera.near = n; kamera.updateProjectionMatrix(); }
  }
  function zeige(dt, sofort) {
    nahSetzen(modus === 'cockpit' ? M.cockpit.nah : nahNormal);
    if (modus === 'vogel') vogelZiel(dt, sofort);
    else if (modus === 'haube') haubeZiel(dt, sofort);
    else if (modus === 'cockpit') cockpitZiel(dt, sofort);
    else fovSetzen(K.sichtfeld);
  }
  // Auto ohne Innenraum: COCKPIT gibt es nicht, dafür HAUBE (die gespeicherte Einstellung bleibt, wie sie ist)
  const moeglich = (m) => (m === 'cockpit' && !hatCockpit() ? 'haube' : m);

  return {
    get modus() { return modus; },
    info, hb, vg, cp,
    // M12a.2: schaut man gerade wirklich aus dem Cockpit (im Übergang erst kurz vor dem Auge des Fahrers)?
    get imCockpit() { return modus === 'cockpit' && weg < M.cockpit.sichtAb; },
    // M12a.2: die Kamera gehört gerade nicht zum Rennen (Demofahrt hinter Titel und Menü): Sichtfeld und nahe Grenze wie HECK
    aussen() { nahSetzen(nahNormal); fovSetzen(K.sichtfeld); },
    // läuft gerade etwas anderes als die reine Heckkamera? (sonst bleibt alles genau wie bisher)
    aktiv: () => modus !== 'heck' || ueb.t < 1,
    // Modus setzen: weich = mit Übergang von der zuletzt gezeigten Kamera
    setze(neu, weich = true) {
      if (!KAMERA_MODI.includes(neu)) neu = 'heck';
      neu = moeglich(neu);
      if (neu === modus) return;
      modus = neu; cp.sprung.nick = 0;
      info.wechsel++;
      if (weich && M.uebergang > 0) { ueb.t = 0; ueb.pos.copy(ende.pos); ueb.quat.copy(ende.quat); ueb.fov = ende.fov; weg = 1e3; } else { ueb.t = 1; weg = 0; }
      zeige(0, true);
      if (!weich) { ende.pos.copy(kamera.position); ende.quat.copy(kamera.quaternion); ende.fov = kamera.fov; }
    },
    // nächste Kamera; COCKPIT wird bei Autos ohne Innenraum übersprungen
    naechste() {
      let n = KAMERA_MODI[(KAMERA_MODI.indexOf(modus) + 1) % KAMERA_MODI.length];
      if (n === 'cockpit' && !hatCockpit()) n = KAMERA_MODI[(KAMERA_MODI.indexOf(n) + 1) % KAMERA_MODI.length];
      this.setze(n); return modus;
    },
    hatCockpit,
    // neu hingesetzt (Start, R, Absturz zurück): ohne Dämpfung und ohne Übergang
    sofort() { ueb.t = 1; weg = 0; hb.ruck = 0; hb.ruckV = 0; if (modus !== 'heck') zeige(0, true); },
    // Aufprall / Landung: kleiner Ruck der Haubenkamera (staerke 0..1). M12a.2: im Cockpit ein Stoss auf die Feder des Autos
    // (landung = Härte 0..1 der Landung, sonst Aufprall): das Auto taucht um so viele Bildpunkte ein
    stoss(staerke, landung = -1) {
      if (modus === 'cockpit') {
        const B = M.cockpit.bewegung, d = B.federDaempfung, w = 2 * Math.PI * B.federHz, s = Math.sqrt(Math.max(1e-6, 1 - d * d));
        if (landung >= 0) { // M12b: Landung: Schlag nach unten, Neigen und Schütteln, je nach Flugzeit und Härte
          const S = B.sprung, J = cp.sprung, u = S.landungMin + (1 - S.landungMin) * Math.max(J.st, Math.min(1, landung));
          J.sv = Math.min(J.sv, 0) * 0.5 - schwungFuer(S.landung * u, S.federHz, S.federDaempfung); J.rv += J.seite * schwungFuer(S.landungNeigen * u, S.federHz, S.federDaempfung);
          J.tL = 0; J.stL = u;
        } else cp.v = Math.min(cp.v, 0) - B.aufprall * Math.max(0, Math.min(1, staerke)) * w * Math.exp((d / s) * Math.acos(Math.min(1, d))); // (Schwung, der aus der Ruhe genau so tief eintaucht)
        return;
      }
      if (modus === 'haube') hb.ruckV += M.haube.ruckStoss * Math.max(0, Math.min(1, staerke)); // (+ = Nase kurz runter)
    },
    // je Bild nach der Heckkamera (kamera steht dann auf der Heck-Lage)
    bild(dt) {
      if (modus !== 'heck') zeige(dt, false);
      else nahSetzen(nahNormal);
      weg = 0;
      if (ueb.t < 1) {
        ueb.t = Math.min(1, ueb.t + dt / M.uebergang);
        const u = ueb.t * ueb.t * (3 - 2 * ueb.t);
        weg = ueb.pos.distanceTo(kamera.position) * (1 - u);
        kamera.position.lerpVectors(ueb.pos, kamera.position, u);
        kamera.quaternion.slerpQuaternions(ueb.quat, kamera.quaternion, u);
        const f = ueb.fov + ((modus === 'heck' ? K.sichtfeld : kamera.fov) - ueb.fov) * u;
        if (kamera.fov !== f) { kamera.fov = f; kamera.updateProjectionMatrix(); }
      }
      ende.pos.copy(kamera.position); ende.quat.copy(kamera.quaternion); ende.fov = kamera.fov;
    },
    // Heck ohne Übergang: nur merken, wo die Kamera steht (für einen späteren Wechsel)
    merke() { ende.pos.copy(kamera.position); ende.quat.copy(kamera.quaternion); ende.fov = kamera.fov; },
  };
}

