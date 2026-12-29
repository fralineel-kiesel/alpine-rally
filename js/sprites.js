// Bäume und Steine als 2D-Sprites (Billboards) wie bei N64/PS1.
// Sie drehen sich nur um die Hochachse zur Kamera (kippen nicht mit).
// Alle Sprites einer Sorte werden in einem Rutsch gezeichnet (instanziert).

import { baueFreiraum } from './freiraum.js'; // M11c: freie Zonen (Korridore, Absturzkanten)
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { zufall, zufallAb, fbm, mische, glatt } from './util.js';
import { nadelbaumMass, laubbaumMass, steinTextur, felsbrockenTextur, buschTextur, BUSCH, unterholzTextur, UNTERHOLZ, wuestenTextur, STEIN_ROT } from './pixel.js';
import { baueKollision } from './kollision.js';
import { randAbstand, torPruefer } from './strassenrand.js';
import { planeAlleSperren, baueStaemme } from './sperren.js';
import { STRECKE } from './streckenlader.js';

const ABKUERZUNGEN = STRECKE.erzeugt.abkuerzungen, BAUMFOLGE = STRECKE.erzeugt.baumfolge; // (erzeugt, Streckendatei)

const VERTEX = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  attribute vec3 aFuss;      // Fusspunkt in der Welt
  attribute vec4 aDaten;     // Breite, Höhe, Variante, Helligkeit (negativ = gespiegelt)
  uniform float uVarianten;
  varying vec2 vUv;
  varying float vHell;
  void main() {
    // nur um die Hochachse zur Kamera drehen
    vec2 zurKamera = cameraPosition.xz - aFuss.xz;
    vec2 d = normalize(zurKamera + vec2(1e-4, 0.0));
    vec3 rechts = vec3(d.y, 0.0, -d.x);
    vec3 welt = aFuss + rechts * position.x * aDaten.x + vec3(0.0, position.y * aDaten.y, 0.0);
    float u = aDaten.w < 0.0 ? 1.0 - uv.x : uv.x;
    vUv = vec2((aDaten.z + u) / uVarianten, uv.y);
    vHell = abs(aDaten.w);
    vec4 mvPosition = viewMatrix * vec4(welt, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  uniform sampler2D map;
  uniform vec3 uLicht;
  varying vec2 vUv;
  varying float vHell;
  void main() {
    vec4 t = texture2D(map, vUv);
    if (t.a < 0.5) discard;   // harte Kanten (alphaTest)
    gl_FragColor = vec4(t.rgb * uLicht * vHell, 1.0);
    KEGEL_DAZU(t.rgb * vHell, t.rgb * vHell * uKegel[17].rgb, uKegel[19].y) // M13b: Scheinwerfer
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

// vertex: eigener Vertex-Shader (seit M2b für die Kühe, die je nach Winkel eine andere Ansicht zeigen)
export function spriteMaterial(textur, varianten, vertex = VERTEX, extraUniforms = {}) {
  const l = CONFIG.licht;
  // ungefähr so hell wie eine sonnenbeschienene Fläche im Gelände
  const licht = new THREE.Color(l.umgebungFarbe).multiplyScalar(l.umgebungStaerke)
    .add(new THREE.Color(l.sonneFarbe).multiplyScalar(l.sonneStaerke * 0.55))
    .multiplyScalar(CONFIG.sprites.helligkeit);
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { map: { value: null }, uVarianten: { value: varianten }, uLicht: { value: licht }, ...extraUniforms },
    ]),
    vertexShader: vertex,
    fragmentShader: FRAGMENT,
    fog: true,
  });
}

export function spriteGruppe(liste, tex) {
  const basis = new THREE.PlaneGeometry(1, 1);
  basis.translate(0, 0.5, 0);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = basis.index;
  geo.setAttribute('position', basis.attributes.position);
  geo.setAttribute('uv', basis.attributes.uv);
  const fuss = new Float32Array(liste.length * 3), daten = new Float32Array(liste.length * 4);
  liste.forEach((s, i) => {
    fuss.set([s.x, s.y, s.z], i * 3);
    daten.set([s.b, s.h, s.variante, s.hell * (s.spiegeln ? -1 : 1)], i * 4);
  });
  geo.setAttribute('aFuss', new THREE.InstancedBufferAttribute(fuss, 3));
  geo.setAttribute('aDaten', new THREE.InstancedBufferAttribute(daten, 4));
  geo.instanceCount = liste.length;
  const mat = spriteMaterial(tex.textur, tex.varianten);
  mat.uniforms.map.value = tex.textur;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return mesh;
}

// Feste Zufallsfolge der Baum-Versuche (M3a). In der Streckendatei (erzeugt.baumfolge) steht für jeden Versuch, ob er
// beim Einfrieren (Stand M2c) einen Baum gestellt hat (dann brauchte er 8 Zufallszahlen, sonst 4).
// Daraus ergibt sich, wo in der Zufallsfolge jeder Versuch beginnt. Passt die Datei nicht (seed oder
// Anzahl Versuche geändert), wird wie früher der Reihe nach gewürfelt (dann ein neuer Wald).
function folgePlan(baumfolge, seed, anzahl) {
  if (!baumfolge || baumfolge.seed !== seed || baumfolge.versuche.some((n, k) => n !== anzahl[k])) {
    if (baumfolge) console.info('erzeugt.baumfolge passt nicht (seed oder Anzahl Bäume geändert): neuer Wald.');
    return null;
  }
  const bits = Uint8Array.from(atob(baumfolge.bits), (z) => z.charCodeAt(0));
  const plan = [];
  let pos = 0, k = 0;
  for (const n of anzahl) {
    const start = new Int32Array(n);
    for (let j = 0; j < n; j++, k++) {
      start[j] = pos;
      pos += (bits[k >> 3] >> (k & 7)) & 1 ? 8 : 4;
    }
    plan.push(start);
  }
  return plan;
}

// Gegenstück: Bits aus "gestellt" (für das Werkzeug, das die Folge einfriert)
export function folgeBits(gestellt) {
  const n = gestellt.reduce((a, g) => a + g.length, 0);
  const bytes = new Uint8Array(Math.ceil(n / 8));
  let k = 0;
  for (const g of gestellt) for (let j = 0; j < g.length; j++, k++) if (g[j]) bytes[k >> 3] |= 1 << (k & 7);
  let txt = '';
  for (const b of bytes) txt += String.fromCharCode(b);
  return btoa(txt);
}

export function bauePflanzen(szene, strecke, welt) {
  const c = CONFIG.sprites;
  const rndFolge = zufall(c.seed); // nur ohne feste Folge (seed oder Anzahl geändert)
  const q = {};
  const { px, pz, tx, tz } = strecke;

  // Darf hier etwas stehen? (nicht auf der Strasse, nicht in der Felswand)
  function frei(x, z, mindest) {
    strecke.abfrage(x, z, q);
    if (q.abstand < mindest) return false;
    if (welt.netz && welt.netz.stummelAbstand(x, z, mindest) < mindest) return false; // nicht auf die Stummel (M3a)
    if (q.wandSeite && Math.sign(q.seite) === q.wandSeite && q.wandStaerke > 0.05 && q.abstand < 26) return false;
    return true;
  }
  function steilheit(x, z) {
    const h = welt.gelaendeHoehe(x, z);
    return Math.hypot(welt.gelaendeHoehe(x + 2, z) - h, welt.gelaendeHoehe(x, z + 2) - h) / 2;
  }

  // Feste Zufallsfolge (seit M3a): Jeder Versuch hat seinen festen Platz in der Zufallsfolge
  // (erzeugt.baumfolge). Früher hing der Platz davon ab, wie viele Bäume vorher schon standen –
  // jede Änderung an der Strecke hätte so ALLE Bäume neu gewürfelt. Jetzt ändern sich nur die
  // Bäume dort, wo sich wirklich etwas geändert hat (z. B. am Nebenweg).
  const anzahlVersuche = [c.tannenProKm, c.laubProKm, c.steineProKm].map((k) => Math.round((k * strecke.laenge) / 1000));
  const folge = folgePlan(BAUMFOLGE, c.seed, anzahlVersuche);
  const gestellt = anzahlVersuche.map((n) => new Uint8Array(n)); // pro Versuch: Baum gestellt? (für Werkzeuge)

  // Sprites entlang der Strecke verteilen: zufällige Stelle der Strecke,
  // zufälliger Abstand links oder rechts (nahe der Strasse dichter, weiter weg
  // dünner – dort liegt eh Dunst). Ob dort wirklich etwas steht, entscheidet
  // "chance" zusammen mit der Baumdichte des Abschnitts.
  // art: 0 = Tannen, 1 = Laubbäume, 2 = Steine (Platz in der festen Zufallsfolge)
  function verteile(proKm, tex, hoehe, chance, art) {
    const liste = [];
    const versuche = anzahlVersuche[art];
    for (let n = 0; n < versuche; n++) {
      const rnd = folge ? zufallAb(c.seed, folge[art][n]) : rndFolge;
      const i = Math.floor(rnd() * strecke.anzahl);
      const seite = rnd() < 0.5 ? -1 : 1;
      const nah = strecke.nahWald[i] > 0.5;
      const ab = nah ? c.waldAbstand : c.mindestAbstand;
      const lat = seite * (ab + Math.pow(rnd(), c.verteilung) * (c.breite - ab));
      const x = px[i] - tz[i] * lat, z = pz[i] + tx[i] * lat;
      const wurf = rnd();
      if (!frei(x, z, ab)) continue;
      const k = q.i; // nächster Streckenpunkt (kann ein anderer Ast sein)
      // Waldstücke (Rauschen), dazu geschlossener Wald je nach Abschnitt
      let wald = fbm(x / 140, z / 140, c.seed);
      if (fbm(x / 70, z / 70, c.seed + 9) > 1 - strecke.waldAnteil[k] * 0.75) wald = 1;
      if (wurf > chance(wald, q.abstand, steilheit(x, z), x, z) * strecke.baumFaktor[k]) continue;
      const h = mische(hoehe[0], hoehe[1], rnd());
      const neu = {
        x, z, y: welt.gelaendeHoehe(x, z) - 0.25,
        h, b: h * tex.seitenVerhaeltnis,
        variante: Math.floor(rnd() * tex.varianten),
        hell: 0.82 + rnd() * 0.26,
        spiegeln: rnd() < 0.5,
      };
      // M5a.1: nicht im Fels (echte Felsfläche, nicht nur der nächste Strassenpunkt). Erst nach dem Würfeln
      // prüfen, damit die Zufallsfolge gleich bleibt (heute fällt hier nichts weg, es ist eine Sicherung)
      if (welt.imFels(x, z, art === 2 ? neu.b * CONFIG.kollision.steinFaktor : CONFIG.kollision.stammRadius)) continue;
      gestellt[art][n] = 1;
      liste.push(neu);
    }
    return liste;
  }

  const tanne = nadelbaumMass(CONFIG.deko.nadelbaum), laub = laubbaumMass(CONFIG.deko.laubbaum), stein = CONFIG.deko.stein === 'rot' ? steinTextur(3, 31, STEIN_ROT) : steinTextur(); // Baum-Typen der Strecke (deko)

  // Tannen: Waldstücke an den Hängen und einzelne nahe der Strasse
  // (M11b.1: einzelNah/einzelFern = Chance für einzelne Tannen ausserhalb der Waldstücke, je Strecke; fehlt = wie bisher.
  // Skigebiet: kaum einzelne Bäume, dafür Gruppen in den Waldstücken)
  const tannen = verteile(c.tannenProKm, tanne, c.tannenHoehe, (wald, d, steil) => {
    if (steil > 1.1) return 0.02;
    if (wald > 0.53) return 0.95;
    if (d < 16) return c.einzelNah ?? 0.32;
    return c.einzelFern ?? 0.06;
  }, 0);
  // M11b.1: Tannen-Gruppen (natur.sprites.gruppe = [von, bis] Bäume je Gruppe, nur Skigebiet): um jede gewürfelte Tanne
  // stehen weitere im Umkreis gruppeRadius. Eigener Zufall: Laubbäume und Steine bleiben, wie sie sind; ohne das Feld nichts
  if (c.gruppe) {
    const rndG = zufall(c.seed + 77), basis = tannen.slice();
    for (const b of basis) {
      const n = c.gruppe[0] - 1 + Math.floor(rndG() * (c.gruppe[1] - c.gruppe[0] + 1));
      for (let k = 0; k < n; k++) {
        const w = rndG() * Math.PI * 2, r = 2.5 + rndG() * c.gruppeRadius, h = mische(c.tannenHoehe[0], c.tannenHoehe[1], rndG());
        const x = b.x + Math.cos(w) * r, z = b.z + Math.sin(w) * r, variante = Math.floor(rndG() * tanne.varianten), hell = 0.82 + rndG() * 0.26, spiegeln = rndG() < 0.5;
        if (!frei(x, z, c.mindestAbstand) || steilheit(x, z) > 1.1 || welt.imFels(x, z, CONFIG.kollision.stammRadius)) continue;
        if (tannen.some((t) => Math.abs(t.x - x) < 2.4 && Math.abs(t.z - z) < 2.4)) continue; // nicht ineinander
        tannen.push({ x, z, y: welt.gelaendeHoehe(x, z) - 0.25, h, b: h * tanne.seitenVerhaeltnis, variante, hell, spiegeln });
      }
    }
  }
  // Laubbäume: eher am Waldrand und weiter unten
  const laubbaeume = verteile(c.laubProKm, laub, c.laubHoehe, (wald, d, steil, x, z) => {
    if (steil > 0.7) return 0;
    const unten = welt.gelaendeHoehe(x, z) < 60 ? 1 : 0.3;
    if (wald > 0.45 && wald < 0.55) return 0.5 * unten;
    return 0.08 * unten;
  }, 1);
  // Steine: am Strassenrand und an steilen Stellen
  const steine = verteile(c.steineProKm, stein, c.steinHoehe, (wald, d, steil) => {
    if (steil > 0.8) return 0.6;
    if (d < 14) return 0.35;
    return 0.06;
  }, 2);

  // Sichtschutz am Ende der Stummel (M3a): eine dichte Gruppe Tannen um das Ende (Waldkante).
  // Eigener Zufall: die übrigen Bäume bleiben gleich. Das Ende liegt schon hinter Kuppe und
  // Kurve (tools/stummel-sicht.mjs), die Tannen sind die Reserve dazu.
  for (const ast of welt.netz ? welt.netz.aeste : []) {
    const f = ast.form, rndS = zufall(f.sichtschutzSeed + ast.nr * 31);
    let anzahl = 0;
    for (let v = 0; v < f.sichtschutz * 8 && anzahl < f.sichtschutz; v++) {
      const u = ast.laenge - 20 + rndS() * 28;
      const lat = (rndS() < 0.5 ? -1 : 1) * (u > ast.laenge ? rndS() * 9 : 6.5 + rndS() * 7);
      const i = Math.min(ast.anzahl - 1, Math.round(u)), ueber = u - i;
      const x = ast.px[i] + ast.tx[i] * ueber - ast.tz[i] * lat, z = ast.pz[i] + ast.tz[i] * ueber + ast.tx[i] * lat;
      if (strecke.abfrage(x, z, q).abstand < 14) continue;
      if (tannen.some((t) => Math.hypot(t.x - x, t.z - z) < 1.6)) continue;
      const h = mische(9, 14, rndS());
      tannen.push({
        x, z, y: welt.gelaendeHoehe(x, z) - 0.25, h, b: h * tanne.seitenVerhaeltnis,
        variante: Math.floor(rndS() * tanne.varianten), hell: 0.8 + rndS() * 0.22, spiegeln: rndS() < 0.5, sichtschutz: true,
      });
      anzahl++;
    }
  }

  // Waldrand am Nebenweg (M3a, seit M3a.1 locker): Tannen in Gruppen mit Lücken, ab und zu ein
  // Felsbrocken, dazwischen Wiese. Abkürzen kann man nur auf der Innenseite einer Kurve – dort stehen
  // die Gruppen dicht (Lücken kleiner als das Auto, eine versetzte zweite Reihe). Auf der Aussenseite
  // und an den Geraden nur lockere Gruppen fürs Auge. Nachgemessen mit tools/nebenweg-wald.mjs
  // (Abkürzen darf nicht schneller sein als die Strasse). Nicht in den Einfahrten, nicht auf den
  // Stummeln, nicht bei den Checkpoint-Toren und nicht vor den Richtungstafeln (M3a.1).
  const nw = CONFIG.nebenwegWald;
  if (nw && nw.an && welt.netz) {
    const N = welt.netz, rndW = zufall(nw.seed);
    const cps = CONFIG.checkpoints.beiMeter;
    const darf = (x, z, s) => {
      strecke.abfrage(x, z, q);
      if (q.abstand < nw.innen.abstand[0] - 0.2 || Math.abs(q.s - s) > 15) return false; // anderes Stück der Etappe zu nah
      if (N.stummelAbstand(x, z, 20) < nw.stummelFrei || N.inEcke(x, z)) return false; // Stummel, Bankett, Seitenschutz
      if (cps.some((cp) => Math.abs(cp - s) < nw.checkpointFrei)) return false;
      return true;
    };
    // Innenseite einer Kurve? +1 = rechts, -1 = links, 0 = (fast) gerade. Auch ein Stück davor und danach.
    const kurvenSeite = (s, w = nw) => {
      let best = 0, staerke = 0;
      for (let d = -w.innenVorNach; d <= w.innenVorNach; d += 3) {
        const a = strecke.punktBei(s + d - 6), b = strecke.punktBei(s + d + 6);
        const dreh = Math.asin(Math.max(-1, Math.min(1, a.tx * b.tz - a.tz * b.tx))) / 12; // 1/Radius, + = rechts
        if (Math.abs(dreh) > staerke) { staerke = Math.abs(dreh); best = Math.sign(dreh); }
      }
      return staerke >= w.innenAbKruemmung ? best : 0;
    };
    // frei vor den Richtungstafeln (absperrungen.js stellt sie ca. "vorher" Meter vor die Kreuzung)
    const tafelFrei = N.aeste.filter((a) => a.sperre && !a.ende).map((a) => {
      const sK = Math.min(a.sperre.linie[0].s, a.sperre.linie[a.sperre.linie.length - 1].s) - CONFIG.absperrung.richtungstafel.vorher;
      // gleiche Seite wie in absperrungen.js (Aussenseite, ausser Innenseite einer freien Kurve)
      const schneidet = ABKUERZUNGEN.schneiden.some((k) => sK > k.sVon - 10 && sK < k.sBis + CONFIG.strassenrand.pufferSchneiden && (k.seite === 'rechts' ? 1 : -1) === a.sperre.sigma);
      return { von: sK - 14, bis: sK + 8, seite: schneidet ? -a.sperre.sigma : a.sperre.sigma };
    });
    const stelle = (s, sd, lat, h, rnd = rndW, steinAnteil = nw.steinAnteil) => {
      const p = strecke.punktBei(s), f = s - p.i;
      const x = p.x + p.tx * f - p.tz * sd * lat, z = p.z + p.tz * f + p.tx * sd * lat;
      if (!darf(x, z, s)) return;
      // M5a.1: Der Nebenweg-Wald prüfte die Felswand gar nicht – vor dem Almweg (ab ca. 1944 m), nach dem Almweg
      // (ca. 2430 m) und nach dem Wiesenweg (ca. 3165 m) standen Tannen und Steine im Fels. Jetzt fallen sie weg.
      // Geprüft wird erst nach dem Würfeln: so bleiben alle anderen Bäume genau an ihrem Platz.
      const kol = CONFIG.kollision;
      if (rnd() < steinAnteil) {
        const hs = mische(nw.steinHoehe[0], nw.steinHoehe[1], rnd());
        const st = { x, z, y: welt.gelaendeHoehe(x, z) - 0.15, h: hs, b: hs * stein.seitenVerhaeltnis, variante: Math.floor(rnd() * stein.varianten),
          hell: 0.85 + rnd() * 0.2, spiegeln: rnd() < 0.5, nebenwegWald: true };
        if (!welt.imFels(x, z, st.b * kol.steinFaktor)) steine.push(st);
        return;
      }
      const ta = { x, z, y: welt.gelaendeHoehe(x, z) - 0.25, h, b: h * tanne.seitenVerhaeltnis, variante: Math.floor(rnd() * tanne.varianten),
        hell: 0.8 + rnd() * 0.25, spiegeln: rnd() < 0.5, nebenwegWald: true };
      if (!welt.imFels(x, z, kol.stammRadius)) tannen.push(ta);
    };
    // einzelne, von Hand gesetzte Gruppen (Bäume und Felsen gemischt, eigener Zufall)
    const rndG = zufall(nw.seed + 77);
    for (const g of nw.gruppen || []) {
      for (let k = 0; k < g.anzahl; k++) {
        const s = g.s + (k / Math.max(1, g.anzahl - 1) - 0.5) * g.laenge + (rndG() - 0.5) * 1.2;
        stelle(s, g.seite, mische(g.abstand[0], g.abstand[1], rndG()), mische(nw.hoehe[0], nw.hoehe[1], rndG()), rndG, g.steine);
      }
    }
    for (const weg of N.nebenwege) {
      // Mündungen (Einfahrt in den Stummel) auf der Seite der Stummel auslassen
      const muendungen = N.aeste.filter((a) => a.nebenweg === weg && a.muendung)
        .map((a) => ({ von: Math.min(a.sJ, a.muendung.sC) - 6, bis: Math.max(a.sJ, a.muendung.sC) + 6, seite: a.muendung.seiteEtappe }));
      // M3b: je Nebenweg eigene Werte möglich (config.js, nebenwege[].wald), sonst die aus nebenwegWald
      const ww = { ...nw, ...(weg.wald || {}) };
      for (const sd of [-1, 1]) {
        let s = weg.abzweig - ww.vor + rndW() * 4;
        while (s < weg.einmuendung + ww.nach) {
          const innen = kurvenSeite(s, ww) === sd;
          const c = innen ? ww.innen : ww.aussen;
          // eine Gruppe: so viele Bäume, Abstand in der Gruppe, etwas vor und zurück versetzt
          const n = Math.round(mische(c.gruppe[0], c.gruppe[1], rndW()));
          for (let k = 0; k < n; k++) {
            const lat = mische(c.abstand[0], c.abstand[1], rndW());
            const h = mische(ww.hoehe[0], ww.hoehe[1], Math.pow(rndW(), 0.8));
            const gesperrt = muendungen.some((m) => m.seite === sd && s > m.von && s < m.bis) || tafelFrei.some((t) => t.seite === sd && s > t.von && s < t.bis);
            if (!gesperrt) {
              stelle(s, sd, lat, h, rndW, ww.steinAnteil);
              // zweite, versetzte Reihe dahinter (deckt die Lücken der ersten)
              if (rndW() < c.zweiteReihe) stelle(s + mische(c.schritt[0], c.schritt[1], rndW()) * 0.5, sd, mische(c.zweiteAbstand[0], c.zweiteAbstand[1], rndW()), h * 1.2);
            }
            s += mische(c.schritt[0], c.schritt[1], rndW());
          }
          s += mische(c.luecke[0], c.luecke[1], rndW()); // Lücke bis zur nächsten Gruppe
        }
      }
    }
  }

  // M11c: freie Zonen (Streckendatei freiraeume: Korridore der Pistenkreuzungen, Sicht auf die Absturzkanten): dort
  // nichts stehen lassen. Erst hier, nach allem Würfeln, damit die übrigen Bäume genau gleich bleiben (ohne Feld: nichts)
  const frZ = baueFreiraum(strecke);
  const entfernt = { tannen: 0, laub: 0, steine: 0, liste: [] };
  if (frZ.an) {
    const weg = (liste, name, r) => {
      for (let i = liste.length - 1; i >= 0; i--) {
        const b = liste[i];
        if (!frZ.drin(b.x, b.z, r(b))) continue;
        entfernt[name]++; entfernt.liste.push({ art: name, x: b.x, z: b.z });
        liste.splice(i, 1);
      }
    };
    weg(tannen, 'tannen', () => CONFIG.kollision.stammRadius);
    weg(laubbaeume, 'laub', () => CONFIG.kollision.stammRadius);
    weg(steine, 'steine', (b) => b.b * CONFIG.kollision.steinFaktor);
  }

  // Hindernisse für die Kollision: bei Bäumen nur der Stamm, Steine nach Breite
  const k = CONFIG.kollision;
  const hindernisse = [
    // (ton: Art für den Aufprallton, M7a; die Kollision liest nur x, z, r)
    ...tannen.map((t) => ({ x: t.x, z: t.z, r: k.stammRadius, ton: 'baum' })),
    ...laubbaeume.map((t) => ({ x: t.x, z: t.z, r: k.stammRadius, ton: 'baum' })),
    ...steine.map((t) => ({ x: t.x, z: t.z, r: t.b * k.steinFaktor, ton: 'stein' })),
  ];

  // Abkürzungs-Sperren (je Kurve Felsbrocken, Tannengruppen oder Stämme) – siehe sperren.js
  const fels = felsbrockenTextur(3, 41, CONFIG.deko.stein === 'rot');
  let sperrenListe = ABKUERZUNGEN.sperren;
  if (sperrenListe.length && Math.abs(ABKUERZUNGEN.streckenLaenge - strecke.laenge) > 0.5) {
    console.warn('Abkürzungs-Sperren passen nicht zur Strecke – bitte tools/abkuerzungen.mjs neu laufen lassen.');
    sperrenListe = [];
  }
  // (die Landschaft wird mitgegeben, damit kein Teil einer Sperre in einem Baum steht)
  const sperren = planeAlleSperren(sperrenListe, strecke, welt, { tanne, fels, stein }, hindernisse);
  tannen.push(...sperren.tannen);
  steine.push(...sperren.steine);
  hindernisse.push(...sperren.hindernisse);
  baueStaemme(szene, sperren.staemme, welt);

  const meshes = {};
  // (Bäume zeichnet seit M13a.1 nur noch js/baeume3d.js)
  for (const [name, liste, tex] of [['steine', steine, stein], ['felsen', sperren.felsen, fels]]) {
    if (liste.length) { szene.add(meshes[name] = spriteGruppe(liste, tex)); meshes[name].material.userData.stein = true; } // (stein: M13b, js/tageszeit.js)
  }
  return {
    tannen, laubbaeume, steine, felsbrocken: sperren.felsen, staemme: sperren.staemme, hindernisse, sperren: sperrenListe, meshes, tanne, laubTex: laub,
    folge: { fest: !!folge, gestellt, anzahlVersuche },
    freiraumEntfernt: entfernt, // M11c: für Tests (Anzahl und Orte der entfernten Bäume und Steine)
  };
}

// =====================================================================
// Meilenstein 2b: Büsche, Jungtannen, Grasbüschel und Wald in der Ferne.
// Läuft nach Strassenrand und Kühen (Büsche stehen an Zäunen, nicht in Toren, nicht in Kühen).
// Alles ohne Kollision (reine Deko), darum ändern sie nichts an den Abkürzungen.
// Jungtannen und Fernbäume sind Tannen: Sie kommen in denselben Zeichenaufruf wie die Tannen.
// Büsche und Grasbüschel sind ein Bild zusammen: ein Zeichenaufruf.
// =====================================================================
// extra (M3c): Büsche an Start und Ziel { x, z, gras } – kommen mit eigenem Zufall dazu (die übrigen bleiben gleich)
export function baueDeko(szene, strecke, welt, pflanzen, rand, kuehe, extra = []) {
  const t0 = performance.now();
  const c = CONFIG.buesche;
  const rnd = zufall(c.seed); // eigener Zufall: die Bäume und Steine bleiben genau gleich
  const rndDeko = rnd;
  const q = {};
  const { px, pz, tx, tz } = strecke;
  const busch = buschTextur();
  const buesche = [], jungTannen = [];

  // Hier steht schon etwas Festes (Stamm, Stein, Pfosten, Kuh)?
  const kolFest = baueKollision([
    ...pflanzen.hindernisse, ...rand.hindernisse,
    ...kuehe.hindernisse.map((k) => ({ x: k.x, z: k.z, r: k.r + c.abstandKuh })),
  ]);
  const torFrei = torPruefer(rand.plan);
  const torFreiZusatz = torPruefer({ ...rand.plan, tore: rand.plan.zusatzTore || [] }); // M3d: Tore am Wiesenweg
  const frD = baueFreiraum(strecke); // M11c: freie Zonen (ohne Feld: nichts)
  function frei(x, z, mindest, r) {
    if (frD.an && frD.drin(x, z, r)) return false;
    strecke.abfrage(x, z, q);
    if (q.abstand < mindest) return false;
    if (welt.netz && welt.netz.stummelAbstand(x, z, mindest) < mindest) return false; // nicht auf die Stummel (M3a)
    if (q.wandSeite && Math.sign(q.seite) === q.wandSeite && q.wandStaerke > 0.05 && q.abstand < 26) return false;
    if (welt.imFels(x, z, r)) return false; // M5a.1: echte Felsfläche (Sicherung, heute fällt hier nichts weg)
    return kolFest.frei(x, z, r) && torFrei(x, z, r, 1.5, 12) && torFreiZusatz(x, z, r, 1.5, 12);
  }
  function steilheit(x, z) {
    const h = welt.gelaendeHoehe(x, z);
    return Math.hypot(welt.gelaendeHoehe(x + 2, z) - h, welt.gelaendeHoehe(x, z + 2) - h) / 2;
  }
  // Ein Busch (art: 'gruen', 'gras' oder zufällig blühend/Beeren)
  function setzeBusch(x, z, art, rnd = rndDeko) {
    const gras = art === 'gras';
    let variante;
    if (gras) variante = BUSCH.gras[Math.floor(rnd() * BUSCH.gras.length)];
    else {
      const w = rnd();
      variante = w < c.blueten ? BUSCH.bluete : w < c.blueten + c.beeren ? BUSCH.beere : BUSCH.gruen[Math.floor(rnd() * BUSCH.gruen.length)];
    }
    const h = mische(...(gras ? c.grasHoehe : c.hoehe), rnd()) * (variante === BUSCH.beere ? 0.75 : 1);
    const b = h * busch.seitenVerhaeltnis * (0.9 + rnd() * 0.35);
    const hell = 0.85 + rnd() * 0.22, spiegeln = rnd() < 0.5;
    if (steilheit(x, z) > c.maxSteil || !frei(x, z, c.mindestAbstand, 0.35)) return false;
    buesche.push({ x, z, y: welt.gelaendeHoehe(x, z) - 0.08, h, b, variante, hell, spiegeln, gras });
    return true;
  }
  function setzeJungtanne(x, z) {
    const h = mische(c.jungHoehe[0], c.jungHoehe[1], rnd());
    const variante = Math.floor(rnd() * pflanzen.tanne.varianten), hell = 0.85 + rnd() * 0.2, spiegeln = rnd() < 0.5;
    if (steilheit(x, z) > c.maxSteil || !frei(x, z, c.jungAbstand, 0.6)) return false;
    jungTannen.push({ x, z, y: welt.gelaendeHoehe(x, z) - 0.1, h, b: h * pflanzen.tanne.seitenVerhaeltnis, variante, hell, spiegeln });
    return true;
  }
  const punktNeben = (i, lat) => [px[i] - tz[i] * lat, pz[i] + tx[i] * lat];
  const versuche = (proKm, laenge = strecke.laenge) => Math.round((proKm * laenge) / 1000);

  if (c.an) {
    // 1. Gruppen am Strassenrand
    for (let n = versuche(c.randGruppenProKm); n > 0; n--) {
      const i = Math.floor(rnd() * strecke.anzahl), seite = rnd() < 0.5 ? -1 : 1;
      const [mx, mz] = punktNeben(i, seite * mische(c.randBreite[0], c.randBreite[1], rnd()));
      const anzahl = c.gruppe[0] + Math.floor(rnd() * (c.gruppe[1] - c.gruppe[0] + 1));
      if (rnd() > 0.65 || steilheit(mx, mz) > 0.6) continue;
      for (let k = 0; k < anzahl; k++) {
        const w = rnd() * Math.PI * 2, d = rnd() * c.gruppeRadius;
        setzeBusch(mx + Math.cos(w) * d, mz + Math.sin(w) * d, rnd() < 0.2 ? 'gras' : 'gruen');
      }
    }
    // 2. hinter Zäunen und Leitplanken
    const P = rand.plan;
    for (const [liste, versatz] of [[P.zaunLaeufe, CONFIG.strassenrand.zaun.versatz], [P.plankenLaeufe, 0]]) {
      for (const l of liste) {
        for (let n = versuche(c.zaunProKm, l.bis - l.von); n > 0; n--) {
          const s = mische(l.von, l.bis, rnd());
          const p = P.punkt(s, l.seite * (randAbstand(s, l.seite) + versatz + 0.8 + rnd() * 1.6));
          setzeBusch(p.x, p.z, rnd() < 0.25 ? 'gras' : 'gruen');
        }
      }
    }
    // 3. am Waldrand (wo das Wald-Rauschen gerade an der Grenze ist): Büsche und Jungtannen
    const sp = CONFIG.sprites;
    for (let n = versuche(c.waldrandProKm); n > 0; n--) {
      const i = Math.floor(rnd() * strecke.anzahl), seite = rnd() < 0.5 ? -1 : 1;
      const lat = c.mindestAbstand + Math.pow(rnd(), c.verteilung) * (c.breite - c.mindestAbstand);
      const [x, z] = punktNeben(i, seite * lat);
      const wurf = rnd(), jung = rnd() < 0.3;
      const roh = fbm(x / 140, z / 140, sp.seed); // dasselbe Rauschen wie die Waldstücke der Tannen
      const rand0 = 1 - Math.min(1, Math.abs(roh - 0.53) / 0.07);
      if (wurf > 0.75 * rand0 * Math.min(1, strecke.baumFaktor[i] + 0.3) || steilheit(x, z) > 0.8) continue;
      if (jung && lat >= c.jungAbstand) setzeJungtanne(x, z);
      else setzeBusch(x, z, rnd() < 0.15 ? 'gras' : 'gruen');
    }
    // 4. vereinzelt auf den Wiesen (eher Grasbüschel)
    for (let n = versuche(c.wieseProKm); n > 0; n--) {
      const i = Math.floor(rnd() * strecke.anzahl), seite = rnd() < 0.5 ? -1 : 1;
      const lat = c.mindestAbstand + Math.pow(rnd(), c.verteilung) * (c.breite - c.mindestAbstand);
      const [x, z] = punktNeben(i, seite * lat);
      const gras = rnd() < 0.55;
      if (welt.waldBei(x, z, i) > 0.3 || steilheit(x, z) > 0.6) continue;
      setzeBusch(x, z, gras ? 'gras' : 'gruen');
    }
  }

  // 5. Start und Ziel (M3c): eigener Zufall, damit alle anderen Büsche gleich bleiben
  const rndExtra = zufall(c.seed + 303);
  for (const e of extra) setzeBusch(e.x, e.z, e.gras ? 'gras' : 'gruen', rndExtra);

  // 6. M10b.1: Unterholz im nordischen Wald (deko.unterholz = 'nordisch'): Farn, Heidekraut, Stümpfe, Totholz, kleine
  //    Findlinge als Band am Strassenrand (vor dem Wald), dazu auf dem Waldboden und Schilf am Seeufer. Eigener Zufall
  //    und eigenes Bild: Büsche und Bäume bleiben genau gleich; die Alpen (ohne Unterholz) sind unverändert.
  const U = CONFIG.unterholz, unterholz = [];
  const wueste = CONFIG.deko.unterholz === 'wueste', uhTex = CONFIG.deko.unterholz === 'nordisch' ? unterholzTextur() : wueste ? wuestenTextur() : null; // (M16a: wueste)
  if (uhTex) {
    const rndU = zufall(c.seed + 707), UH = UNTERHOLZ;
    const art = () => {
      const w = rndU();
      if (wueste) return w < 0.26 ? (rndU() < 0.5 ? 0 : 1) : w < 0.62 ? (rndU() < 0.5 ? 2 : 3) : w < 0.73 ? 4 : w < 0.77 ? 5 : w < 0.88 ? 6 : 7;
      return w < 0.42 ? UH.farn[rndU() < 0.5 ? 0 : 1] : w < 0.72 ? UH.heide[rndU() < 0.5 ? 0 : 1] : w < 0.8 ? UH.stumpf : w < 0.91 ? UH.totholz : UH.findling;
    };
    const HOEHE = wueste ? { 0: [0.8, 1.5], 1: [0.9, 1.7], 2: [0.45, 0.85], 3: [0.6, 1.1], 4: [0.9, 1.6], 5: [2.4, 3.6], 6: [0.4, 0.8], 7: [0.4, 0.7] } : { 0: [0.55, 0.95], 1: [0.5, 0.85], 2: [0.3, 0.5], 3: [0.35, 0.6], 4: [0.45, 0.75], 5: [0.35, 0.5], 6: [0.5, 0.9], 7: [1.2, 1.8] };
    const setzeUH = (x, z, v) => {
      const h = mische(...HOEHE[v], rndU()), b = h * (wueste ? (v === 4 ? 1.5 : v === 7 ? 1.6 : v === 6 ? 1.3 : 1) : v === UH.totholz ? 2.4 : v === UH.findling ? 1.2 : 1) * (0.9 + rndU() * 0.25);
      const hell = 0.85 + rndU() * 0.2, spiegeln = rndU() < 0.5;
      if (steilheit(x, z) > c.maxSteil || !frei(x, z, U.mindestAbstand, 0.3)) return;
      unterholz.push({ x, z, y: welt.gelaendeHoehe(x, z) - 0.06, h, b, variante: v, hell, spiegeln });
    };
    // Band am Strassenrand: je Seite alle paar Meter eine kleine Gruppe zwischen Bankett und Waldrand
    for (const seite of [-1, 1]) {
      for (let s = 2; s < strecke.laenge - 2; s += mische(U.randSchritt[0], U.randSchritt[1], rndU())) {
        const i = Math.round(s), lat = mische(U.randLat[0], U.randLat[1], rndU());
        const [mx, mz] = punktNeben(i, seite * lat);
        const n = 1 + Math.floor(rndU() * 3);
        for (let k = 0; k < n; k++) setzeUH(mx + (rndU() - 0.5) * 3, mz + (rndU() - 0.5) * 3, art());
      }
    }
    // Waldboden: nur wo Wald steht (Rauschen der Waldstücke wie bei den Bäumen)
    for (let n = versuche(U.waldProKm); n > 0; n--) {
      const i = Math.floor(rndU() * strecke.anzahl), seite = rndU() < 0.5 ? -1 : 1;
      const lat = mische(U.waldLat[0], U.waldLat[1], Math.pow(rndU(), 1.5));
      const [x, z] = punktNeben(i, seite * lat);
      if (rndU() > (wueste ? 0.75 : welt.waldBei(x, z, i) + 0.15)) continue; // (M16a: Halbwüste: überall locker)
      setzeUH(x, z, art());
    }
    // Schilf am Seeufer: ein Kranz knapp ausserhalb des Wasserrands (nicht vor der Strasse)
    for (const f of (welt.wasser && welt.wasser.seen) || []) {
      const umfang = Math.PI * (f.rx + f.rz), n = Math.round(umfang / U.schilfAbstand);
      for (let k = 0; k < n; k++) {
        const w = (k / n) * Math.PI * 2 + rndU() * 0.05, r = 1.01 + rndU() * 0.06;
        const q0 = Math.cos(w) * f.rx * r, l0 = Math.sin(w) * f.rz * r;
        const x = f.x + f.uz * q0 + f.ux * l0, z = f.z - f.ux * q0 + f.uz * l0;
        if (rndU() < 0.25) continue; // Lücken im Schilf
        // M10b.2: wo die Böschung den Rand des Sees aufgefüllt hat (Hang zur Strasse), steht kein Schilf im Trockenen
        if (CONFIG.gelaende.boeschung && welt.gelaendeHoehe(x, z) > f.h + 0.9) continue;
        setzeUH(x, z, UH.schilf);
      }
    }
  }

  // --- Wald in der Ferne: grosse Tannen zwischen fw.von und fw.bis neben der Strasse ---
  const fw = CONFIG.fernwald;
  const fern = [];
  if (fw.baeume) {
    const rndF = zufall(fw.seed);
    for (let n = versuche(fw.baeumeProKm); n > 0; n--) {
      const i = Math.floor(rndF() * strecke.anzahl), seite = rndF() < 0.5 ? -1 : 1;
      const [x, z] = punktNeben(i, seite * mische(fw.von, fw.bis, rndF()));
      const wurf = rndF(), h = mische(fw.hoehe[0], fw.hoehe[1], rndF());
      const variante = Math.floor(rndF() * pflanzen.tanne.varianten), hell = mische(fw.helligkeit[0], fw.helligkeit[1], rndF()), spiegeln = rndF() < 0.5;
      const d = welt.streckeAbstand(x, z); // grob genug: hier ist weit und breit keine Strasse
      if (d < fw.von - 10) continue;
      const rampe = glatt(fw.von, fw.voll, d) * (1 - glatt(fw.aus, fw.bis, d));
      if (rampe <= 0) continue;
      const steil = steilheit(x, z);
      if (steil > 1.1) continue; // Felswand
      const chance = rampe * welt.waldBei(x, z, undefined, d) * mische(1, fw.hang, glatt(0.15, 0.6, steil)) * 0.75;
      if (wurf > chance) continue;
      // Im Boden verankern: weit weg wird nur das grobe Gelände gezeichnet
      const y = Math.min(welt.gelaendeHoehe(x, z), welt.gelaendeHoeheGrob(x, z)) - fw.einsinken;
      fern.push({ x, z, y, h, b: h * pflanzen.tanne.seitenVerhaeltnis, variante, hell, spiegeln });
    }
  }

  // Alle Nadelbäume (nahe Tannen, Jungtannen, Fernbäume) für js/baeume3d.js; Büsche zeichnen
  const m = pflanzen.meshes;
  const nadelbaeume = [...pflanzen.tannen, ...jungTannen, ...fern];
  if (buesche.length) szene.add(m.buesche = spriteGruppe(buesche, busch));
  if (unterholz.length) szene.add(m.unterholz = spriteGruppe(unterholz, uhTex)); // M10b.1 (nur mit deko.unterholz)

  const statistik = {
    buesche: buesche.filter((b) => !b.gras).length, gras: buesche.filter((b) => b.gras).length,
    jungTannen: jungTannen.length, fernbaeume: fern.length, unterholz: unterholz.length, ms: Math.round(performance.now() - t0),
  };
  return { buesche, jungTannen, fernbaeume: fern, unterholz, nadelbaeume, statistik };
}
