// Was am kaputten Auto fliegt (M14): Rauch aus dem Motorraum, Funken am platten Rad, abgefallene Teile, die davonpurzeln und liegen bleiben.
// Nur Optik, keine Kollision. Fester Vorrat, kein Garbage pro Bild; ohne Schaden kein Zeichenaufruf. Schrauben: CONFIG.schaden.bild.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { baueStaub } from './staub.js';
import { zufall } from './util.js';
import { AB, RAEDER } from './schaden.js';

export function baueSchadenFlug(szene, boden) {
  const K = CONFIG.schaden.bild, rnd = zufall(4711), rauch = baueStaub(szene, K.rauch, 'schaden-rauch'), ort = new THREE.Vector3(), dreh = new THREE.Quaternion(), achse = new THREE.Vector3();
  const quelle = { x: 0, y: 0, z: 0, richtung: 0, vx: 0, vz: 0, tempo: 30, drift: 0, gas: 0, handbremse: false, schotter: false, belag: 'hell', hinten: 0, seite: 0.28 };
  // Funken: kleine leuchtende Würfel, fallen und verlöschen
  const F = K.funken, N = F.max, fx = new Float32Array(N * 6), leben = new Float32Array(N).fill(-1), netz = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), N), M = netz.instanceMatrix.array, farbe = new THREE.Color();
  for (let i = 0; i < N; i++) { netz.setColorAt(i, farbe.set(F.farben[i % F.farben.length])); M.fill(0, i * 16, i * 16 + 16); M[i * 16 + 15] = 1; } netz.name = 'schaden-funken'; netz.frustumCulled = false; netz.visible = false; szene.add(netz);
  let nr = 0, guthaben = 0, rad = 0;
  const teile = []; // { mesh, v, w, liegt, halb }
  const S = {
    rauch, netz, teile, innen: false, // innen: Blick aus Cockpit oder über die Haube
    // Abgefallene Teile (Bits) losfliegen lassen. bild = js/schadenbild.js, auto = Modell, vx / vz = Tempo des Autos
    wirf(bits, bild, auto, vx, vz) {
      for (const bit of Object.values(AB)) {
        if (!(bits & bit)) continue; const t = bild.teilNetz(bit); if (!t) continue; auto.karosse.updateWorldMatrix(true, false);
        const mesh = new THREE.Mesh(t.geo, auto.teilMeshes[0].material); ort.set(t.ort[0], t.ort[1] - auto.modell.schwerpunktHoehe, t.ort[2]).applyMatrix4(auto.karosse.matrixWorld); mesh.position.copy(ort); auto.karosse.getWorldQuaternion(mesh.quaternion); mesh.name = 'schaden-teil'; szene.add(mesh);
        const c = Math.cos(auto.objekt.rotation.y), s = Math.sin(auto.objekt.rotation.y), rx = t.ort[0] * 1.4 + (rnd() - 0.5), rz = Math.sign(t.ort[2]) * (Math.abs(t.ort[2]) > 1 ? 1.2 : 0.2) + (rnd() - 0.5); // (vom Auto weg)
        teile.push({ mesh, v: new THREE.Vector3(vx * K.teile.mit + (rx * c + rz * s) * 2, K.teile.hoch * (0.8 + rnd() * 0.5), vz * K.teile.mit + (-rx * s + rz * c) * 2), w: new THREE.Vector3(rnd() * 14 - 7, rnd() * 10 - 5, rnd() * 14 - 7), liegt: false });
      }
    },
    // Ein Bild. auto = Modell, z = Zustand, a = { x, z, richtung, vx, vz, tempo, inLuft }, heck = Motor hinten
    bild(dt, auto, z, a, heck, an) {
      const st = !an ? 0 : z.motor >= CONFIG.schaden.rot ? 2 : z.motor >= CONFIG.schaden.gelb ? 1 : 0;
      if (st || rauch.zustand.aktiv) {
        const L = auto.modell.masse.laenge / 2; quelle.schotter = st > 0; quelle.belag = S.innen ? (st === 2 ? 'innenDunkel' : 'innenHell') : st === 2 ? 'dunkel' : 'hell'; quelle.x = a.x; quelle.z = a.z; quelle.y = auto.objekt.position.y + K.rauch.ab; quelle.richtung = a.richtung; quelle.vx = a.vx; quelle.vz = a.vz; quelle.hinten = (heck ? 1 : -1) * (L - 0.85); rauch.aktualisiere(dt, quelle);
      }
      const p = an && z.reifen >= CONFIG.schaden.rot && a.tempo > F.ab && !a.inLuft;
      if (p) {
        guthaben += dt * F.proSekunde * Math.min(1, a.tempo / 30); const r = auto.modell.raeder, c = Math.cos(a.richtung), s = Math.sin(a.richtung);
        while (guthaben >= 1) { guthaben--; for (let k = 0; k < 4; k++) { rad = (rad + 1) % 4; if (z[RAEDER[rad]] >= CONFIG.schaden.rot) break; } const rx = (rad % 2 ? -1 : 1) * r.x, rz = rad < 2 ? r.z : -r.z; // (reihum an jedem platten Rad, M15)
          const i = nr++ % N, j = i * 6; fx[j] = a.x + rx * c + rz * s; fx[j + 1] = auto.objekt.position.y + 0.06; fx[j + 2] = a.z - rx * s + rz * c; fx[j + 3] = a.vx * 0.35 + (rnd() - 0.5) * 3; fx[j + 4] = 1.2 + rnd() * 2.6; fx[j + 5] = a.vz * 0.35 + (rnd() - 0.5) * 3; leben[i] = F.leben * (0.5 + rnd() * 0.5); }
        netz.visible = true;
      }
      if (netz.visible) {
        let aktiv = 0; for (let i = 0; i < N; i++) { const o = i * 16; if (leben[i] <= 0) { M[o] = M[o + 5] = M[o + 10] = 0; continue; } leben[i] -= dt; aktiv++; const j = i * 6; fx[j + 4] -= 9.8 * dt; fx[j] += fx[j + 3] * dt; fx[j + 1] += fx[j + 4] * dt; fx[j + 2] += fx[j + 5] * dt; const g = F.gross * Math.min(1, leben[i] * 6); M[o] = M[o + 10] = g; M[o + 5] = g; M[o + 12] = fx[j]; M[o + 13] = fx[j + 1]; M[o + 14] = fx[j + 2]; }
        netz.instanceMatrix.needsUpdate = true; if (!aktiv) netz.visible = false;
      }
      for (const t of teile) {
        if (t.liegt) continue; const P = t.mesh.position; t.v.y -= 9.8 * dt; P.addScaledVector(t.v, dt); const h = boden(P.x, P.z) + 0.07, w = t.w.length();
        if (w > 1e-3) { achse.copy(t.w).multiplyScalar(1 / w); t.mesh.quaternion.premultiply(dreh.setFromAxisAngle(achse, w * dt)); }
        if (P.y < h) { P.y = h; if (t.v.y < 0) { t.v.y *= -K.teile.springt; t.v.x *= 0.62; t.v.z *= 0.62; t.w.multiplyScalar(0.62); } if (t.v.lengthSq() < 0.6 && t.w.lengthSq() < 4) t.liegt = true; }
      }
    },
    // Neuer Start, Menü, anderes Auto: alles weg
    leeren() { rauch.leeren(); leben.fill(-1); netz.visible = false; guthaben = 0; for (const t of teile) { szene.remove(t.mesh); t.mesh.geometry.dispose(); } teile.length = 0; },
  };
  return S;
}
