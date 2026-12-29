// Eigenes Profil (M13e): Name, Land und Look des Fahrers. Nur im Browser gespeichert (localStorage "alpineRally.profil").
// Gebraucht von den Rally-Seiten (js/rallyseiten.js), im Service-Park und auf der Zielrampe. Leerer Name = "DU" wie bisher.
// Hier auch: die 14 Fahnen als Pixelbild, die Seiten PROFIL und NAME (Eingabe wie am Spielautomaten), die drehende Vorschau.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { pixelText, textBreite, zeichneTafel } from './pixel.js';
import { t } from './texte.js';
import { LOOKS, baueFigurenFeld } from './figur3d.js';
import { schreibe } from './speicher.js'; // M15

const P = CONFIG.profil, M = CONFIG.menue;
export const NAME_PROFIL = 'alpineRally.profil', LAENGE = 9;
export const ZEICHEN = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789- '];
export { LOOKS };

// --- Fahnen: 11 x 7 Pixel, je Zeichen eine Farbe -----------------------------------------------------
const F = { r: '#d8281e', w: '#f4f4ee', b: '#2a4a9c', s: '#1c1c20', g: '#ffd23c', n: '#2f9a4a', h: '#4a9ad8', d: '#8a1c18' };
const reihen = (...z) => z.flatMap(([n, zeile]) => Array(n).fill(zeile));
const FAHNEN = {
  SUI: reihen([1, 'rrrrrrrrrrr'], [1, 'rrrrrwrrrrr'], [1, 'rrrrrwrrrrr'], [1, 'rrrwwwwwrrr'], [2, 'rrrrrwrrrrr'], [1, 'rrrrrrrrrrr']),
  LIE: reihen([1, 'bbbbbbbbbbb'], [1, 'bgbgbbbbbbb'], [1, 'bgggbbbbbbb'], [1, 'bbbbbbbbbbb'], [3, 'rrrrrrrrrrr']),
  GER: reihen([2, 'sssssssssss'], [3, 'rrrrrrrrrrr'], [2, 'ggggggggggg']),
  AUT: reihen([2, 'rrrrrrrrrrr'], [3, 'wwwwwwwwwww'], [2, 'rrrrrrrrrrr']),
  FRA: reihen([7, 'bbbbwwwrrrr']),
  ITA: reihen([7, 'nnnnwwwrrrr']),
  ESP: reihen([2, 'rrrrrrrrrrr'], [1, 'ggggggggggg'], [1, 'ggddggggggg'], [1, 'ggggggggggg'], [2, 'rrrrrrrrrrr']),
  POR: reihen([2, 'nnnnrrrrrrr'], [1, 'nnngggrrrrr'], [1, 'nnngwgrrrrr'], [1, 'nnngggrrrrr'], [2, 'nnnnrrrrrrr']),
  GBR: ['wbbbwrwbbbw', 'bwbbwrwbbwb', 'wwwwwrwwwww', 'rrrrrrrrrrr', 'wwwwwrwwwww', 'bwbbwrwbbwb', 'wbbbwrwbbbw'],
  SWE: reihen([3, 'hhhghhhhhhh'], [1, 'ggggggggggg'], [3, 'hhhghhhhhhh']),
  FIN: reihen([3, 'wwwbwwwwwww'], [1, 'bbbbbbbbbbb'], [3, 'wwwbwwwwwww']),
  NOR: ['rrwbwrrrrrr', 'rrwbwrrrrrr', 'wwwbwwwwwww', 'bbbbbbbbbbb', 'wwwbwwwwwww', 'rrwbwrrrrrr', 'rrwbwrrrrrr'],
  USA: ['bwbwbrrrrrr', 'bbbbbwwwwww', 'bwbwbrrrrrr', 'bbbbbwwwwww', 'rrrrrrrrrrr', 'wwwwwwwwwww', 'rrrrrrrrrrr'],
  JPN: ['wwwwwwwwwww', 'wwwwrrrwwww', 'wwwrrrrrwww', 'wwwrrrrrwww', 'wwwrrrrrwww', 'wwwwrrrwwww', 'wwwwwwwwwww'],
};
export const LAENDER = Object.keys(FAHNEN);
export function zeichneFahne(c, land, x, y, g = 1) {
  const z = FAHNEN[land]; if (!z) return; c.fillStyle = '#101418'; c.fillRect(x - 1, y - 1, 11 * g + 2, 7 * g + 2);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 11;) { let k = i + 1; while (k < 11 && z[j][k] === z[j][i]) k++; c.fillStyle = F[z[j][i]]; c.fillRect(x + i * g, y + j * g, (k - i) * g, g); i = k; }
}

// Kleine Fahne, 7 x 5 Punkte mit dunklem Rand (M15b, Schild über dem Geist): die wichtigen Spalten und Zeilen der grossen
const MX = [0, 2, 4, 5, 6, 8, 10], MY = [0, 2, 3, 4, 6];
export function zeichneMiniFahne(c, land, x, y) { const z = FAHNEN[land]; if (!z) return; c.fillStyle = '#101418'; c.fillRect(x - 1, y - 1, 9, 7); MY.forEach((q, j) => MX.forEach((p, i) => { c.fillStyle = F[z[q][p]]; c.fillRect(x + i, y + j, 1, 1); })); }

// --- Speicher ------------------------------------------------------------------------------------------
export const saubererName = (n) => [...String(n).toUpperCase()].filter((x) => ZEICHEN.includes(x)).slice(0, LAENGE).join('').trim();
const STANDARD = { name: '', land: 'SUI', look: LOOKS[0] };
let kaputt = false; // beim Laden war etwas Unlesbares da (dann gilt der Standard, die Seite PROFIL sagt es)
let vorhanden = false; // M13f: ein brauchbares Profil war oder ist gespeichert
function lade() {
  try {
    const text = window.localStorage.getItem(NAME_PROFIL); if (text == null) return { ...STANDARD };
    const d = JSON.parse(text); if (!d || typeof d !== 'object' || typeof d.name !== 'string' || !LAENDER.includes(d.land) || !LOOKS.includes(d.look)) throw new Error('passt nicht');
    vorhanden = true;
    return { name: saubererName(d.name), land: d.land, look: d.look };
  } catch { kaputt = true; try { window.localStorage.removeItem(NAME_PROFIL); } catch { /* gesperrt */ } return { ...STANDARD }; }
}
export const profil = typeof window === 'undefined' ? { ...STANDARD } : lade();
export function setzeProfil(neu) { Object.assign(profil, neu); kaputt = false; vorhanden = true; schreibe(NAME_PROFIL, JSON.stringify(profil)); /* (gesperrt: gilt bis zum Schliessen) */ }
export const profilName = () => profil.name || t('rally.du');

// --- Erster Start (M13f): Name, Land, Look nach dem Titelbild, genau einmal ----------------------------------
// Gemerkt in localStorage "alpineRally.erststart". Geht das nicht, merkt es sich der Tab (sessionStorage, sonst window.name): höchstens einmal je Tab.
// Mit einem Probe-Schalter in der Adresse (?menue=aus, ?ton=aus, ?rallyprobe=1 ...) kommt die Abfrage nie
export const NAME_ERST = 'alpineRally.erststart';
const SCHALTER = ['menue', 'ton', 'auto', 'strecke', 'aufloesung', 'fahrlabor', 'himmel', 'zeit', 'wetter', 'rally', 'rallyprobe', 'seilbahn', 'skipiste'];
let gefragt = false;
export function erststartNoetig() {
  if (gefragt || vorhanden) return false;
  const adresse = new URLSearchParams(window.location.search); if (SCHALTER.some((x) => adresse.has(x))) return false;
  try { const L = window.localStorage; if (L.getItem(NAME_ERST)) return false; L.setItem(`${NAME_ERST}Test`, '1'); L.removeItem(`${NAME_ERST}Test`); return true; } catch { /* gesperrt oder voll: dann merkt es sich der Tab */ }
  try { const da = window.sessionStorage.getItem(NAME_ERST); window.sessionStorage.setItem(NAME_ERST, '1'); return !da; } catch { /* auch gesperrt */ }
  if (String(window.name).startsWith('alpineRally')) return false; window.name = 'alpineRally'; return true; // (die Rally trägt ihren Stand notfalls auch hier, js/rally.js)
}
function erststartFertig() { gefragt = true; try { window.localStorage.setItem(NAME_ERST, '1'); } catch { /* siehe oben */ } }

// --- Seiten: PROFIL und NAME ------------------------------------------------------------------------------
// teile = Bausteine aus js/menueseiten.js
// fertig = wohin nach dem letzten Schritt des ersten Starts
export function baueProfilSeiten({ menue, teile, fertig: nachher = () => {} }) {
  const { textZeile, leer, ZURUECK } = teile;
  const seite = {
    id: 'profil', titel: 'profil.titel', breite: 300, spalte: 176, minHoehe: 132, bild3d: { art: 'look', rahmen: null, look: () => profil.look },
    eintraege: () => [
      ...(kaputt ? [textZeile('profil.kaputt', CONFIG.rally.farben.dreher), leer(4)] : [leer(8)]),
      { typ: 'aktion', text: 'profil.name', wert: () => profilName(), aktion: () => { eingabeNeu(false); menue.oeffne(nameSeite); } }, leer(4),
      { typ: 'auswahl', text: 'profil.land', optionen: () => LAENDER.map((l) => ({ wert: l, text: `land.${l}` })), lesen: () => profil.land, setzen: (land) => setzeProfil({ land }) }, leer(4),
      { typ: 'auswahl', text: 'profil.look', optionen: () => LOOKS.map((l) => ({ wert: l, text: `look.${l}` })), lesen: () => profil.look, setzen: (look) => setzeProfil({ look }) }, leer(12), ZURUECK,
    ],
    // rechts: drehende Figur (main.js zeichnet sie in den Rahmen), darunter Fahne und Name
    zeichneRechts(c, x, y, b, h) {
      const bb = b - M.innen - 3, hh = h - 17; seite.bild3d.rahmen = { x: x + 1, y: y + 1, b: bb, h: hh };
      c.fillStyle = M.farbeRand; c.globalAlpha = 0.5; c.fillRect(x, y, bb + 2, hh + 2); c.globalAlpha = 1; c.fillStyle = P.hintergrund; c.fillRect(x + 1, y + 1, bb, hh);
      const n = profilName(), w = 11 + 6 + textBreite(n), x0 = Math.round(x + 1 + (bb - w) / 2); zeichneFahne(c, profil.land, x0, y + hh + 7); pixelText(c, n, x0 + 17, y + hh + 7, 1, M.farbeAuswahl);
    },
  };

  // NAME: hoch/runter wechselt den Buchstaben, rechts/OK die nächste Stelle, links/zurück löscht, FERTIG speichert. Antippen geht überall
  let name = [], entwurf = null, fertig = false, sprung = false, erst = false; // name = bestätigte Zeichen, entwurf = Zeichen an der laufenden Stelle, fertig = Zeiger auf FERTIG, sprung = daneben auf ÜBERSPRINGEN, erst = erster Start
  const eingabeNeu = (beimErstenStart) => { erst = beimErstenStart; name = [...profil.name]; entwurf = null; sprung = false; fertig = name.length >= LAENGE; }, zuLand = () => { entwurfLand = profil.land; menue.oeffne(landSeite); };
  const speichern = () => { setzeProfil({ name: saubererName([...name, ...(entwurf ? [entwurf] : [])].join('')) }); if (erst) zuLand(); else menue.schliesse(); };
  const weiter = () => { if (entwurf === null) { fertig = true; return; } name.push(entwurf); entwurf = null; if (name.length >= LAENGE) fertig = true; };
  const loeschen = () => { if (entwurf !== null) entwurf = null; else name.pop(); fertig = sprung = false; };
  const N = { y: 48, breit: 23, x0: Math.round((320 - LAENGE * 23) / 2), gitterY: 101, spalten: 14, zelle: 16, gx: 48 }, FELD = 14; // Lage der Stellen, der Buchstabentafel
  const ZWEI = [{ text: 'profil.loeschen', x: 62, b: 88, was: loeschen }, { text: 'profil.fertig', x: 170, b: 88, was: speichern }], KY = 156;
  const DREI = [{ text: 'profil.loeschen', x: 30, b: 80, was: loeschen }, { text: 'profil.fertig', x: 116, b: 80, was: speichern }, { text: 'profil.ueberspringen', x: 202, b: 88, was: zuLand }], knoepfe = () => (erst ? DREI : ZWEI);
  const nameSeite = {
    id: 'profilName', blinkt: true, startKnopf: () => speichern(), zustand: () => ({ name: name.join(''), entwurf, fertig, ...(erst ? { erst, sprung } : {}) }), // (zustand: für Tests)
    // art: 'hoch', 'runter', 'links', 'rechts', 'ok', 'zurueck'; gibt den Ton zurück
    eingabe(art) {
      if (art === 'hoch' || art === 'runter') {
        if (fertig) { if (name.length >= LAENGE) return null; fertig = sprung = false; if (entwurf === null) return 'tick'; }
        const i = ZEICHEN.indexOf(entwurf), n = ZEICHEN.length; entwurf = ZEICHEN[i < 0 ? (art === 'hoch' ? 0 : n - 3) : (i + (art === 'hoch' ? 1 : n - 1)) % n]; return 'tick';
      }
      if (art === 'ok' && fertig) { if (sprung) zuLand(); else speichern(); return 'bestaetigen'; }
      if (sprung && (art === 'links' || art === 'zurueck')) { sprung = false; return 'tick'; } // (von ÜBERSPRINGEN zurück auf FERTIG)
      if (fertig && erst && art === 'rechts') { if (sprung) return null; sprung = true; return 'tick'; }
      if (art === 'rechts' || art === 'ok') { if (fertig) return null; weiter(); return 'bestaetigen'; }
      if (art === 'zurueck' && !name.length && entwurf === null) {
        if (erst) return null; // (erster Start: hier geht es nur mit FERTIG oder ÜBERSPRINGEN weiter)
        menue.schliesse(); return 'zurueck'; } // (nichts mehr zu löschen: Seite zu, der alte Name bleibt)
      loeschen(); return 'zurueck';
    },
    maus(x, y) {
      for (const k of knoepfe()) if (x >= k.x && x < k.x + k.b && y >= KY - 2 && y < KY + 17) { k.was(); return 'bestaetigen'; }
      const s = Math.floor((x - N.gx) / N.zelle), z = Math.floor((y - N.gitterY) / FELD), i = z * N.spalten + s;
      if (s >= 0 && s < N.spalten && z >= 0 && ZEICHEN[i]) { if (name.length >= LAENGE) return null; name.push(ZEICHEN[i]); entwurf = null; sprung = false; fertig = name.length >= LAENGE; return 'tick'; }
      const st = Math.floor((x - N.x0) / N.breit); if (st === name.length && y >= N.y - 14 && y < N.y + 46) return nameSeite.eingabe(y < N.y + 14 ? 'hoch' : 'runter'); // Pfeile über und unter der Stelle
      if (st >= 0 && st < name.length && y >= N.y - 4 && y < N.y + 32) { name.length = st; entwurf = null; fertig = sprung = false; return 'tick'; } // frühere Stelle antippen: ab dort neu
      return null;
    },
    zeichne(c, uhr, blinkAn) {
      zeichneTafel(c, 22, 6, 276, 168, M.ecke, M.farbeTafel, M.farbeRand); pixelText(c, erst ? t(kaputt ? 'erst.kaputt' : 'erst.name') : t('profil.nameTitel'), 160, 12, 1, M.farbeTitel, 'mitte');
      c.fillStyle = M.farbeRand; c.globalAlpha = 0.35; c.fillRect(26, 22, 268, 1); c.globalAlpha = 1;
      for (let i = 0; i < LAENGE; i++) {
        const x = N.x0 + i * N.breit, hier = i === name.length && !fertig, z = i < name.length ? name[i] : hier ? entwurf : null; c.fillStyle = hier ? 'rgba(255, 154, 46, 0.22)' : 'rgba(255, 255, 255, 0.05)'; c.fillRect(x + 1, N.y - 4, N.breit - 3, 30);
        c.fillStyle = hier ? M.farbeAuswahl : M.farbeRegler; c.fillRect(x + 3, N.y + 23, N.breit - 7, 2); if (z && z !== ' ') pixelText(c, z, x + 4, N.y, 3, hier ? M.farbeAuswahl : M.farbeText); else if (z === ' ') { c.fillStyle = M.farbeRegler; c.fillRect(x + 6, N.y + 12, N.breit - 13, 2); }
        if (hier && (blinkAn || entwurf !== null)) { pixelText(c, '▲', x + 9, N.y - 13, 1, M.farbeTitel); pixelText(c, '▼', x + 9, N.y + 30, 1, M.farbeTitel); }
      }
      pixelText(c, t('profil.hilfe'), 160, N.y - 22, 1, M.farbeHinweis, 'mitte');
      ZEICHEN.forEach((z, i) => { const x = N.gx + (i % N.spalten) * N.zelle, y = N.gitterY + Math.floor(i / N.spalten) * FELD, an = !fertig && z === entwurf; if (an) { c.fillStyle = M.farbeAuswahl; c.fillRect(x, y - 2, N.zelle - 1, FELD - 1); } if (z === ' ') { c.fillStyle = an ? '#101418' : M.farbeWert; c.fillRect(x + 4, y + 6, 8, 1); c.fillRect(x + 4, y + 4, 1, 3); c.fillRect(x + 11, y + 4, 1, 3); } else pixelText(c, z, x + 5, y + 1, 1, an ? '#101418' : M.farbeWert, 'links', an ? null : '#101418'); });
      knoepfe().forEach((k, i) => { const an = fertig && i === (sprung ? 2 : 1); c.fillStyle = an ? M.farbeAuswahl : 'rgba(255, 255, 255, 0.1)'; c.fillRect(k.x, KY - 1, k.b, 13); pixelText(c, t(k.text), k.x + k.b / 2, KY + 2, 1, an ? '#101418' : i === 1 ? M.farbeText : M.farbeHinweis, 'mitte', an ? null : '#101418'); });
    },
  };
  // --- Erster Start (M13f): nach dem Namen LAND und LOOK, je mit WEITER und ÜBERSPRINGEN; ZURÜCK geht einen Schritt zurück ---
  let entwurfLand = profil.land, entwurfLook = profil.look; // (erst WEITER speichert)
  const schluss = () => { erststartFertig(); nachher(); };
  const schritt = (id, titel, zeile, weiterGehen, ueberspringen) => ({
    id, titel, breite: 300, spalte: 176, minHoehe: 132,
    eintraege: [leer(10), { ...zeile, typ: 'auswahl', ok: () => menue.waehleZeile('erst.weiter') }, leer(12),
      { typ: 'aktion', knopf: true, text: 'erst.weiter', aktion: weiterGehen }, leer(6), { typ: 'aktion', text: 'profil.ueberspringen', aktion: ueberspringen }, ZURUECK],
  });
  const rahmen = (c, x, y, b, h) => { c.fillStyle = M.farbeRand; c.globalAlpha = 0.5; c.fillRect(x, y, b + 2, h + 2); c.globalAlpha = 1; c.fillStyle = P.hintergrund; c.fillRect(x + 1, y + 1, b, h); };
  const zuLook = () => { entwurfLook = profil.look; menue.oeffne(lookSeite); };
  const landSeite = Object.assign(schritt('erstLand', 'erst.land', { text: 'profil.land', optionen: () => LAENDER.map((l) => ({ wert: l, text: `land.${l}` })), lesen: () => entwurfLand, setzen: (l) => { entwurfLand = l; } },
    () => { setzeProfil({ land: entwurfLand }); zuLook(); }, zuLook), {
    zeichneRechts(c, x, y, b, h) { const bb = b - M.innen - 3; rahmen(c, x, y, bb, h - 2); zeichneFahne(c, entwurfLand, Math.round(x + 1 + (bb - 88) / 2), Math.round(y + (h - 56) / 2), 8); },
  });
  const lookSeite = Object.assign(schritt('erstLook', 'erst.look', { text: 'profil.look', optionen: () => LOOKS.map((l) => ({ wert: l, text: `look.${l}` })), lesen: () => entwurfLook, setzen: (l) => { entwurfLook = l; } },
    () => { setzeProfil({ look: entwurfLook }); schluss(); }, schluss), {
    bild3d: { art: 'look', rahmen: null, look: () => entwurfLook },
    zeichneRechts(c, x, y, b, h) { const bb = b - M.innen - 3; rahmen(c, x, y, bb, h - 2); lookSeite.bild3d.rahmen = { x: x + 1, y: y + 1, b: bb, h: h - 2 }; },
  });
  // erststart() = erste Seite der drei Schritte (js/main.js, nach dem Titelbild)
  return { profil: seite, name: nameSeite, land: landSeite, look: lookSeite, erststart: () => { eingabeNeu(true); return nameSeite; } };
}

// --- Vorschau: der Look auf einer Drehscheibe, gezeichnet in einen Ausschnitt des Bildes (wie js/garage.js) -----
export function baueLookVorschau(renderer) {
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(P.sichtfeld, 1, 0.1, 30), feld = baueFigurenFeld(LOOKS.length * 90), groesse = new THREE.Vector2(); szene.background = new THREE.Color(P.hintergrund);
  const sonne = new THREE.DirectionalLight('#fff4e0', 2.2); sonne.position.set(3, 5, 5); szene.add(new THREE.HemisphereLight('#e8f0ff', '#6a7078', 1.9), sonne, feld.mesh);
  const teller = new THREE.Group(); teller.add(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.12, 20), new THREE.MeshLambertMaterial({ color: CONFIG.garage.platteRand, flatShading: true })), new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.13, 20), new THREE.MeshLambertMaterial({ color: CONFIG.garage.platte, flatShading: true }))); teller.position.y = -0.065; szene.add(teller);
  const figuren = LOOKS.map((look) => { const f = feld.neu({ look }, { versatz: 0 }); f.sichtbar = false; return f; }); let uhr = 0, seit = 0, zuletzt = null;
  return {
    szene, kamera, feld,
    zeichne(dt, look, x, y, b, h) {
      uhr += dt; if (look !== zuletzt) { zuletzt = look; seit = uhr; for (let i = 0; i < figuren.length; i++) figuren[i].sichtbar = LOOKS[i] === look; }
      const f = figuren[LOOKS.indexOf(look)], neu = uhr - seit; f.dreh = 0.35 + (uhr * 2 * Math.PI) / P.drehDauer; teller.rotation.y = f.dreh;
      if (neu < 1.3) f.haltung('jubelt', uhr); else f.haltung(Math.floor((uhr - seit) / 5) % 2 ? 'winkt' : 'hueften', uhr, neu < 1.6 ? 'jubelt' : null, (neu - 1.3) / 0.3); feld.aktualisiere(); // (neuer Look: kurz jubeln)
      kamera.aspect = b / h; kamera.position.set(0, 1.35, P.abstand); kamera.lookAt(0, 1.02, 0); kamera.updateProjectionMatrix();
      renderer.getSize(groesse); renderer.setViewport(x, y, b, h); renderer.setScissor(x, y, b, h); renderer.setScissorTest(true); renderer.render(szene, kamera); renderer.setScissorTest(false); renderer.setViewport(0, 0, groesse.x, groesse.y);
    },
  };
}
