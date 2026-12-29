// Start des Spiels und Spielschleife.
// Seit M5a mit Ablauf: Titel -> Hauptmenü (Demo-Fahrt dahinter) -> Rennen <-> Pause (js/ablauf.js).
// Seit M5b: STARTEN -> Countdown 3-2-1-GO -> Rennen -> Ziel ("ZIEL!", 3 s) -> Zielbildschirm (Bestzeiten, Statistik).
// Seit M6: Minimap und Live-Vergleich im HUD (Fahrspur alle 10 m, js/vergleich.js), Taste H = HUD aus/an.
// Seit M6.1: Zwischenzeit-Meldung grün/rot je nach Vergleich mit der Referenz an diesem Checkpoint.
// Seit M7a: Ton (js/audio.js) – erst nach dem ersten Tastendruck auf dem Titel; ohne Ton mit ?menue=aus oder ?ton=aus.
//           Der Ton liest nur (ton.aktualisiere einmal pro Bild, Ereignisse an den bestehenden Stellen).
// Seit M7b: Umgebungsklänge (Hörer = Kamera, Quellen einmal nach dem Aufbau der Welt) und Menü-Musik (musikModus).
// Seit M8a: Auto als 3D-Modell (js/car.js, Daten in js/autos.js) mit Federung (js/federung.js), Bremslicht,
//           Rückfahrlicht und Dreck; alles nur Optik (liest die Physik, ändert sie nie).
//           Fahrprofile (js/fahrprofil.js): ?auto=prototyp (Fahrverhalten bis 0.7b, Referenz) oder ?auto=rt4 (Standard);
//           mit ?fahrlabor=1 ein Seitenpanel zum Nachstellen (js/fahrlabor.js, sonst nicht geladen).
// Seit M8c: mehrere Autos. Das Menü (Garage, Seite AUTO) wählt Auto und Lackierung (autoWechseln): Modell neu bauen,
//           Fahrprofil umschalten, Masse (Felswand, Kollision, Staub) vom Modell; gemerkt in den Einstellungen.
//           ?auto=<id> (prototyp, rt4, delto, escorta) setzt Modell und Profil für Tests (prototyp = Audan mit Referenzprofil).
// Am Menü vorbei (für Tests): index.html?menue=aus oder window.__alpineRally.start({ countdown: false })
// (ohne Countdown wie vor M5b: Auto bei strasse.spawnBeiMeter, Zeit beginnt beim Überfahren der Startlinie).

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { baueNachtwelt } from './nachtwelt.js'; // M13b
import { baueReflektoren } from './reflektoren.js'; // M13b
import { baueLampen, LICHTKARTE } from './scheinwerfer.js'; // M13b (vor allem anderen: ergänzt die Shader-Bausteine)
import { t, setzeSprache, beiSprachwechsel } from './texte.js';
import { einstellungen, ladeEinstellungen, setze, beiAenderung, belegeTaste } from './einstellungen.js';
import { baueAblauf } from './ablauf.js';
import { baueMenue } from './menue.js';
import { baueSeiten } from './menueseiten.js';
import { baueDemo } from './demofahrt.js';
import { AUTOS, ETAPPEN, auswahl } from './inhalte.js';
import { speichereBestzeit, hundertstel, ladeBestzeiten, speichereLetztenLauf, ladeLetztenLauf, speichereSprungRekord } from './bestzeiten.js';
import { baueVergleich } from './vergleich.js';
import { zeichneCountdown, countdownNummer } from './rennablauf.js';
import { baueStrecke } from './track.js';
import { baueWelt } from './world.js';
import { baueNetz } from './netz.js';
import { bauePflanzen, baueDeko } from './sprites.js';
import { baueAuto } from './car.js';
import { baueKameras } from './kameras.js'; // M11d: Vogelperspektive und Motorhaube
import { baueGarage } from './garage.js';
import { baueFlagge } from './flagge.js'; // M13f
import { baueKlangRegie, profilVon } from './buehnenklang.js'; // M13f
import { autoZuordnung, gibtAuto, STANDARD_AUTO, AUTO_MODELLE } from './autos.js';
import { baueFederung } from './federung.js';
import { Fahrphysik } from './physics.js';
import { Flugphase } from './sprung.js'; // M10c: Sprünge mit Flugphase
import { Getriebe } from './getriebe.js';
import { baueAufheulen } from './tonfahrt.js';
import { waehleFahrprofil, waehleMotorTon, profilAusAdresse, aktivesProfil, REFERENZ_PROFIL, tonWerte } from './fahrprofil.js';
import { leseEingabe, aktualisierePad, pad, setzeAbfangen, eingabeLeeren, tastenName, knopfName } from './input.js';
import { baueTouch, beiTouchWechsel } from './touch.js'; // M9a: Touch-Knöpfe fürs Handy
import { spielTick } from './haptik.js'; // M9a.1: Haptik bei Spielereignissen (nur Touch, Einstellung VOLL)
import { baueHud, formatZeit } from './hud.js';
import { baueTachos } from './tacho.js';
import { pixelText, textBreite } from './pixel.js';
import { baueKollision } from './kollision.js';
import { baueWand } from './wand.js'; // M10c.1
import { baueAutoAufloesung } from './aufloesung.js'; // M10c.1
import { baueCheckpointTore } from './checkpoints.js';
import { baueStrassenrand } from './strassenrand.js';
import { baueKuehe } from './kuehe.js';
import { baueAbsperrungen } from './absperrungen.js';
import { baueStaub } from './staub.js';
import { baueStartZiel } from './startziel.js';
import { baueLeben, lebenPlaetze } from './leben.js';
import { bauePaceNotes } from './pacenotes.js';
import { winkelNorm, begrenze } from './util.js';
import { baueSchneewall } from './schneewall.js';
import { baueEisseen } from './eissee.js';
import { baueSkipiste, baueSkigruppen } from './skipiste.js';
import { baueFangnetze } from './fangnetz.js'; // M11b: Fangnetze (Skigebiet)
import { baueTafelberge } from './tafelberge.js'; // M16a: Tafelberge (Sierra Seca)
import { baueSierraKulisse } from './sierrakulisse.js'; // M16b: Windmühlen, Burg, Western, Geier, Dampfzug (Sierra)
import { baueHindernisse } from './hindernisse.js'; // M16b: Tiere und Zuschauer auf der Strasse (Sierra)
import { baueDorf } from './dorf.js'; // M16b: Torbogen, Kirche, Dorffest (Sierra)
import { tunnelAn, baueTunnelOptik } from './tunnel.js'; // M16b: Felstunnel (Sierra)
import { baueSchluchtOptik } from './schlucht.js'; // M16b: Schlucht mit Brücke (Sierra)
import { baueAbsturzOptik } from './absturz.js'; // M11c: Absturzkanten (Skigebiet)
import { baueAusweichen } from './ausweichen.js'; // M16b: Fahrlinie für Demofahrt und Testfahrer (nur Sierra)
import { baueQuerungen } from './querung.js'; // M11c: querende Skifahrer (Skigebiet)
import { baueSkigebietDeko } from './skigebiet.js'; // M11b: Tribüne, Pistenkreuzungen (Skigebiet)
import { baueSeilbahn } from './seilbahn.js'; // M11b: Gondelbahn (Skigebiet)
import { baueFelsgruppen } from './felsgruppen.js'; // M11c.1: Felsgruppen (Verdeckung für Skifahrer, Skigebiet)
import { baueTon, materialVon, materialNr, SIERRA_ORTE } from './audio.js';
import { nachEtappenwahl } from './etappenwahl.js';
import { baueWasser, wasserTiefe, nahSee } from './wasser.js';
import { baueSchatten } from './schatten.js';
import { baueBaeume3d, nadelArt } from './baeume3d.js'; // M13a: 3D-Bäume, M13a.1: aus Klötzchen
import { baueNebelbaenke } from './nebelbaenke.js';
import { baueHimmel } from './himmel.js';
import { baueFenster } from './fenster.js';
import { baueRegen } from './regen.js'; // M13c
import { wetter, wuerfleWetter, NASS_ART } from './wetter.js'; // M13c: TROCKEN, REGEN, SCHNEESTURM
import { baueTageszeit, nebelShader, zeitenHier, HEUTE } from './tageszeit.js'; // M13a: MORGEN, TAG, ABEND
import { STRECKE } from './streckenlader.js';
import { baueSchaden, leseProbe, stufe as schadenStufe } from './schaden.js'; // M14: Schäden am Auto
import { baueSchadenHud } from './schadenhud.js';
import { heckmotor } from './autoteile.js';
import { baueSchadenbild } from './schadenbild.js';
import { baueSchadenFlug } from './schadenflug.js';
import { baueAufnahme, baueLeser } from './aufnahme.js'; // M15: Fahrt aufzeichnen (Geist, Wiederholung)
import { BIT as FBIT } from './geistcode.js';
import * as GS from './geistspeicher.js';
import { baueGeist } from './geist.js';
import { baueWiederholung } from './wiederholung.js';
import { KAMERA_MODI } from './kameras.js';
import { profil } from './profil.js';
import { verlust as geistVerlust } from './speicher.js';
import { baueRallyFahrt } from './rallyfahrt.js'; // M13d: Rally-Modus
import { baueLookVorschau, erststartNoetig } from './profil.js'; // M13e: Name, Land, Look
import { umgebungsQuellen, raumWerte } from './umgebung.js'; // (M11c.1: raumWerte für den Skifahrer-Ton)

// Einstellungen laden (fehlt der Browser-Speicher: Standardwerte) und Sprache setzen
ladeEinstellungen();
setzeSprache(einstellungen.sprache);
function dokumentSprache() {
  document.documentElement.lang = einstellungen.sprache;
  document.title = t('dokument.titel');
}
dokumentSprache();
beiSprachwechsel(dokumentSprache);
const menueAn = CONFIG.menue.an && new URLSearchParams(window.location.search).get('menue') !== 'aus';
// M8a: Fahrprofil über die Referenzwerte legen, bevor Physik und Getriebe gebaut werden.
// M8c: Auto aus der Adresse (?auto=..., nur für diesen Besuch, wird nicht gemerkt), sonst das gemerkte, sonst Audan Quarto
const adressAuto = profilAusAdresse();
let autoWahl = autoZuordnung(gibtAuto(adressAuto) ? adressAuto : gibtAuto(einstellungen.auto) ? einstellungen.auto : STANDARD_AUTO);
waehleFahrprofil(autoWahl.profil);
const fahrlaborAn = new URLSearchParams(window.location.search).get('fahrlabor') === '1';
// Ton (M7a): nur mit Menü (Tests mit ?menue=aus bleiben stumm), nicht mit ?ton=aus oder audio.an = false.
// Der AudioContext entsteht erst beim ersten Tastendruck / Klick auf dem Titel (zumMenue).
const ton = baueTon({ an: CONFIG.audio.an && menueAn && new URLSearchParams(window.location.search).get('ton') !== 'aus' });
ton.lautstaerke(einstellungen.lautstaerke);
ton.signalLautstaerke(einstellungen.signale); // M7a.1: Regler SIGNALTÖNE
ton.musikLautstaerke(einstellungen.musik); // M7b: Regler MUSIK

const lade = document.getElementById('lade');
lade.innerHTML = `${t('lade.titel')}<br><small>${t('lade.bauen')}</small>`;
function zeigeFehler(text) {
  lade.style.display = 'flex';
  lade.innerHTML = `${t('lade.fehler')}<br><small>${text}</small>`;
}
window.addEventListener('error', (e) => zeigeFehler(e.message));

// Kurz warten, damit "Lade..." sichtbar wird, bevor die Welt gebaut wird
await new Promise((r) => setTimeout(r, 30));

const B = CONFIG.bild.breite, H = CONFIG.bild.hoehe;
const buehne = document.getElementById('buehne');

// --- Renderer: feste kleine Auflösung, scharf hochskaliert ---
const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById('spiel'), antialias: false, powerPreference: 'high-performance',
});
renderer.setPixelRatio(1);
// Pixelgrösse (M5a): nur das 3D-Bild wird feiner, HUD und Menü bleiben im 320x180-Raster
// M10c.1: AUTO (js/aufloesung.js). ?aufloesung=320x180 (nur Werkzeuge/Tests): feste Stufe für diese Sitzung, nicht gespeichert
const autoAuf = baueAutoAufloesung(einstellungen, setze);
{
  const w = new URLSearchParams(window.location.search).get('aufloesung');
  const i = w ? CONFIG.menue.aufloesungen.findIndex(([b, h]) => `${b}x${h}` === w) : -1;
  if (i >= 0 && einstellungen.aufloesungAuto !== false) autoAuf.test = i;
}
function aufloesungSetzen() {
  const [rb, rh] = CONFIG.menue.aufloesungen[autoAuf.stufe()] || [B, H];
  if (renderer.domElement.width === rb && renderer.domElement.height === rh) return;
  const t0 = performance.now();
  renderer.setSize(rb, rh, false);
  autoAuf.wechselMs = performance.now() - t0; // (Tests: so lange dauert das Neuaufbauen der Zeichenfläche)
}
aufloesungSetzen();

let touch = null; // M9a: Touch-Steuerung (js/touch.js), gebaut nach dem Menü
function anpassen() {
  if (touch && touch.an) { touch.layout(); return; } // M9a: im Touch-Modus legt js/touchlayout.js Bild und Knöpfe fest
  // (M8a: mit Fahr-Labor rückt das Bild um die Breite des Panels nach links)
  const breite = window.innerWidth - (fahrlabor ? fahrlabor.breite : 0);
  let s = Math.min(breite / B, window.innerHeight / H);
  if (CONFIG.bild.ganzzahligSkalieren && s >= 1) s = Math.floor(s);
  buehne.style.width = `${Math.floor(B * s)}px`;
  buehne.style.height = `${Math.floor(H * s)}px`;
}
let fahrlabor = null; // M8a: Seitenpanel (nur mit ?fahrlabor=1)
window.addEventListener('resize', anpassen);
anpassen();

// --- Szene, Licht, Nebel ---
const szene = new THREE.Scene();
szene.background = new THREE.Color(CONFIG.farben.dunst);
szene.fog = new THREE.Fog(CONFIG.farben.dunst, CONFIG.nebel.start, CONFIG.nebel.ende);
// Dunst nie ganz dicht (nebel.maxDichte): sonst wird alles ferne Gelände eine
// flache hellblaue Fläche unter den Bergen. Gilt für alle Materialien mit Nebel.
// M13a: je Tageszeit eine eigene Dichte (js/tageszeit.js)
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor )', nebelShader());
if (tunnelAn) THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('fogFactor * (', 'fogFactor * (1.0 - tunnelTief(kegelOrt()) * uKegel[24].y) * ('); // M16b: im Tunnel kein Dunst und kein Sandstaub
const l = CONFIG.licht;
const umgebungslicht = new THREE.AmbientLight(l.umgebungFarbe, l.umgebungStaerke);
szene.add(umgebungslicht);
const sonne = new THREE.DirectionalLight(l.sonneFarbe, l.sonneStaerke);
sonne.position.set(...l.sonneRichtung);
szene.add(sonne);

const kamera = new THREE.PerspectiveCamera(CONFIG.kamera.sichtfeld, B / H, 0.3, CONFIG.kamera.sichtweite);

// --- Welt aufbauen ---
const strecke = baueStrecke();
// Strassennetz (M3a): Etappe + Stummel an den Nebenwegen (nur für Gelände, Boden, Bäume, Rand)
const netz = baueNetz(strecke);
const welt = baueWelt(szene, strecke, netz);
const pflanzen = bauePflanzen(szene, strecke, welt);
// Leitplanken, Holzzäune, Schilder (Meilenstein 2a) – sind auch Hindernisse
const strassenrand = baueStrassenrand(szene, strecke, welt, pflanzen);
// M11a: Schneewall (nur Strecken mit strassenrand.schneewall, Gletscher): weicher Rand statt Leitplanken
const schneewall = baueSchneewall(strecke, netz, welt);
if (schneewall.mesh) szene.add(schneewall.mesh);
// Absperrungen auf den Stummeln der Nebenwege (M3a) – Hindernisse wie der Strassenrand
const absperrungen = baueAbsperrungen(szene, welt, [...pflanzen.hindernisse, ...strassenrand.hindernisse]);
strassenrand.hindernisse.push(...absperrungen.hindernisse);
// Kühe auf den Weiden (Meilenstein 2b) – sind auch Hindernisse
// (M3d: die neuen Herden am Wiesenweg lassen die Plätze von Hütte und Details frei)
const kuehe = baueKuehe(szene, strecke, welt, pflanzen, strassenrand, lebenPlaetze(netz));
// Start- und Zielbereich (M3c): Bögen, Band, Stroh, Zuschauer, Zelte, Autos – sind auch Hindernisse.
// Nach den Kühen (weicht ihnen aus); die Bäume kommen zu den anderen Bäumen (gleiche Zeichenaufrufe)
const startZiel = baueStartZiel(szene, strecke, welt, { pflanzen, rand: strassenrand, kuehe });
strassenrand.hindernisse.push(...startZiel.hindernisse);
if (startZiel.tannen.length || startZiel.laub.length) {
  pflanzen.tannen.push(...startZiel.tannen);
  pflanzen.laubbaeume.push(...startZiel.laub);
  pflanzen.hindernisse.push(...startZiel.hindernisseBaeume);
}
startZiel.fern.push(...(absperrungen.meshes || []).filter((m) => m !== absperrungen.mesh && !m.name.startsWith('absperrungen-nebenweg-')));
// M3b: Absperrungen der weiteren Nebenwege (je eine Geometrie) gehen weiter weg als absperrung.sichtweite aus
const nebenwegSperren = (absperrungen.meshes || []).filter((m) => m.name.startsWith('absperrungen-nebenweg-'));
function nebenwegSperrenZeigen(kamPos) {
  for (const m of nebenwegSperren) {
    const k = m.geometry.boundingSphere;
    m.visible = k.center.distanceTo(kamPos) - k.radius < CONFIG.absperrung.sichtweite;
  }
}
// Leben an der Strecke (M3d): Alphütte und Details am Wiesenweg, Fan-Spots, Unfallautos – sind auch Hindernisse
const leben = baueLeben(szene, strecke, welt, { pflanzen, rand: strassenrand, kuehe });
// M10b.2: Kunst-Schatten (nur Strecken mit dem Feld "schatten", seit M10d auch die Alpen): Bäume, Rentiere/Kühe,
// Zuschauer, Häuser, dazu das Auto
const schattenQuellen = []; // (M16b: Tiere und Tor kommen später dazu, zugeschnitten wird erst in bodenFertig)
const schatten = (() => {
  if (!STRECKE.schatten) return baueSchatten(szene, strecke, welt, [], null);
  const Q = schattenQuellen, bb = CONFIG.schatten.baumBreite;
  for (const t of pflanzen.tannen.concat(pflanzen.laubbaeume)) Q.push({ x: t.x, z: t.z, h: t.h, b: t.b * bb });
  for (const k of kuehe.kuehe) Q.push({ x: k.x, z: k.z, h: 1.3 * (k.groesse || 1), b: 1.1 * (k.groesse || 1) });
  // M10d: Steine und Felsbrocken (nur wenn die Strecke es will: Alpen; Finnland unverändert)
  if (STRECKE.schatten.steine) for (const t of pflanzen.steine.concat(pflanzen.felsbrocken || [])) Q.push({ x: t.x, z: t.z, h: t.h, b: t.b * CONFIG.schatten.steinBreite });
  for (const f of leben.figuren || []) Q.push({ x: f.x, z: f.z, h: 1.7 * (f.groesse || 1), b: 0.7 });
  const W = CONFIG.leben && CONFIG.leben.wiesenweg;
  for (const hs of (W && W.haeuser) || []) {
    const p = netz.etappePunkt(hs.s), lat = hs.seite * hs.lat;
    Q.push({ x: p.x - p.tz * lat, z: p.z + p.tx * lat, h: (hs.hoehe || 2.5) + 1.2, b: Math.max(hs.laenge || 6, hs.tiefe || 5) });
  }
  return baueSchatten(szene, strecke, welt, Q, STRECKE.schatten);
})();
schatten.setzeAn(einstellungen.schatten !== false);
strassenrand.hindernisse.push(...leben.hindernisse);
// M10b: Seen, Flüsse und Brücken (nur wenn die Strecke Wasser hat) – Brückengeländer sind Hindernisse
const wasser = baueWasser(szene, strecke, netz, welt.wasser);
const eisseen = baueEisseen(szene, strecke, welt.eisseen); // M11a.1: Eisseen (nur Gletscher)
const felsgruppen = baueFelsgruppen(szene, strecke, welt); // M11c.1: Felsgruppen (ohne Daten: nichts)
strassenrand.hindernisse.push(...felsgruppen.hindernisse);
const skipiste = baueSkipiste(szene, strecke, welt); // M11a.1: Skipiste mit Skifahrern (nur Gletscher, reine Deko)
const skigruppen = baueSkigruppen(szene, strecke, welt); // M11d: stehende Skifahrer-Gruppen (Talstation, Bergstation, Pisten)
strassenrand.hindernisse.push(...wasser.hindernisse);
// Büsche, Jungtannen, Grasbüschel, Wald in der Ferne (M2b) – reine Deko, keine Hindernisse
const deko = baueDeko(szene, strecke, welt, pflanzen, strassenrand, kuehe, [...startZiel.buesche, ...leben.buesche]);
// M13a: 3D-Bäume (js/baeume3d.js, seit M13a.1 aus Klötzchen) genau dort, wo js/sprites.js sie hinstellt
const baeume3d = baueBaeume3d(szene, [{ liste: deko.nadelbaeume, art: nadelArt(CONFIG.deko.nadelbaum) }, { liste: pflanzen.laubbaeume, art: () => CONFIG.deko.laubbaum }]);
pflanzen.baeume3d = baeume3d;
if (!renderer.capabilities.isWebGL2) baeume3d.setzeAn(false); // (sehr alte Geräte ohne WebGL 2: ohne Bäume statt mit Fehler)
// M11b: Fangnetze und Fangzäune (nur Strecken mit "fangnetze", Skigebiet): Wand mit Wand-Strafe wie der Zaun
const fangnetze = baueFangnetze(szene, strecke, netz, welt);
strassenrand.hindernisse.push(...fangnetze.hindernisse);
const tafelberge = baueTafelberge(szene, strecke, welt); // M16a: grosse Wegmarken, reine Deko (ohne Feld in der Streckendatei: nichts)
const skigebietDeko = baueSkigebietDeko(szene, strecke, netz, welt); // M11b: reine Deko, keine Kollision
const absturzOptik = baueAbsturzOptik(szene, strecke, welt.absturz, welt, netz.halbBei); // M11c.1: Hangband, niedrige Stangen, Warndreieck (ohne Kanten: nichts)
const schluchtOptik = baueSchluchtOptik(szene, strecke, welt.schlucht, welt); // M16b (ohne Daten: nichts)
strassenrand.hindernisse.push(...schluchtOptik.hindernisse);
const tunnelOptik = baueTunnelOptik(szene, strecke, welt.tunnel, welt); // M16b (ohne Daten: nichts)
strassenrand.hindernisse.push(...tunnelOptik.hindernisse);
const dorf = baueDorf(szene, strecke, welt); // M16b (ohne Daten: nichts)
strassenrand.hindernisse.push(...dorf.hindernisse); SIERRA_ORTE.musik = dorf.musik || null;
let tiereUhr = 0; const tiere = baueHindernisse(szene, strecke, welt); // M16b (ohne Daten: nichts)
for (const a of tiere.alle) schattenQuellen.push({ x: a.x, z: a.z, h: a.art === 'stiere' || a.art === 'leute' || a.art === 'hirte' ? 1.8 : 1.1, b: a.art === 'stiere' ? 1.6 : 0.8 });
const sierraKulisse = baueSierraKulisse(szene, strecke, welt); if (sierraKulisse.zug) SIERRA_ORTE.zug = sierraKulisse.zug; // M16b (ohne Daten: nichts)
const querungen = baueQuerungen(szene, strecke, netz, welt); // M11c: querende Skifahrer an den Pistenkreuzungen (ohne Daten: nichts)
const seilbahn = baueSeilbahn(szene, strecke, netz, welt); // M11b: Masten, Seil, fahrende Gondeln (M11c.1: Stationen mit Kollision)
strassenrand.hindernisse.push(...seilbahn.hindernisse);
// (materialVon, M7a: Material je Hindernis nur für den Aufprallton; die Kollisionsrechnung bleibt gleich)
// M10c.1: Wand-Strafe (js/wand.js) für Leitplanken, Zäune, Geländer, Absperr-Wände und die Felswand
const wand = baueWand();
const kollision = baueKollision([...pflanzen.hindernisse, ...strassenrand.hindernisse, ...kuehe.hindernisse], materialVon, wand);
// M14: Schäden am Auto (js/schaden.js). Probeschalter ?schaden=motor:80,reifen:100: so beginnt jeder Start, gespeichert wird dann nichts
const schaden = baueSchaden(), PROBE_SCHADEN = leseProbe(window.location.search), schadenHud = baueSchadenHud(schaden);
const checkpoints = baueCheckpointTore(szene, strecke, netz);
const staub = baueStaub(szene); // Staub auf Schotter (M3a) und Wiesenweg (M3b)
const gischt = baueStaub(szene, CONFIG.wetter.gischt, 'gischt'); // M13c: Gischt bei Regen
// M16a: Sandsturm: Gefälle der Strasse beim Auto und ihre Höhe unter der Kamera (die Sandschwaden treiben knapp über dem Boden)
const sandHang = [0, 0, 0], qSand = {};
// M16b: Tunnel je Bild: Dunkelheit im Shader an (nur in der Nähe), Innenraum dunkler, kein Sand in der Röhre, Hall
function tunnelBild() {
  const T = welt.tunnel, C = CONFIG.tunnel, a = T.tiefe(physik.x, physik.z), k = T.tiefe(kamera.position.x, kamera.position.z), nah = (kamera.position.x - T.x) ** 2 + (kamera.position.z - T.z) ** 2 < C.sichtAb * C.sichtAb;
  lampen.tunnel(T, nah, a, k); tageszeit.innen(kams.imCockpit ? a : 0); ton.hall(a);
  if (regen.an) { regen.tropfen.visible = k < 0.5; if (regen.schwaden) regen.schwaden.visible = k < 0.5; }
}
function sandBoden() {
  const S = strecke, i = S.abfrage(physik.x, physik.z, qSand).i, a = Math.max(0, i - 10), b = Math.min(S.anzahl - 1, i + 30), g = (S.py[b] - S.py[a]) / Math.max(1, S.s[b] - S.s[a]);
  sandHang[0] = S.tx[i] * g; sandHang[1] = S.tz[i] * g; sandHang[2] = S.py[i] + (kamera.position.x - S.px[i]) * sandHang[0] + (kamera.position.z - S.pz[i]) * sandHang[1];
  return sandHang;
}
const wolken = () => (wetter.regen ? gischt : staub); // (Stösse beim Landen und an Wänden: nass spritzt es statt zu stauben)
const staubAuto = { x: 0, y: 0, z: 0, richtung: 0, vx: 0, vz: 0, tempo: 0, drift: 0, gas: 0, handbremse: false, schotter: false, belag: null, hinten: 1.3, seite: 0.75 };
// M8c: gemerkte Lackierung dieses Autos (unbekannt: car.js nimmt die erste des Autos)
const lackFuer = (modell) => einstellungen.lacke[modell] || null;
let auto = baueAuto(autoWahl.modell, lackFuer(autoWahl.modell), renderer.domElement.width); // (M8a: Detail nach Pixelgrösse)
szene.add(auto.objekt);
// M8c: alles, was an den Massen hängt, kommt vom gewählten Modell (Audan Quarto: genau die Werte von 0.8b)
function masseSetzen(m) {
  CONFIG.grenze.wandHuelle.laenge = m.masse.laenge; CONFIG.grenze.wandHuelle.breite = m.masse.breite;
  CONFIG.kollision.autoLaenge = m.kollision.laenge; CONFIG.kollision.autoBreite = m.kollision.breite;
  staubAuto.hinten = m.staub.hinten; staubAuto.seite = m.staub.seite;
}
masseSetzen(auto.modell);
// M14: Beulen, Kratzer, lose Teile am Auto; Rauch, Funken und herumfliegende Teile
let autoSchaden = baueSchadenbild(auto), autoSchadenNr = -1;
const schadenFlug = baueSchadenFlug(szene, (x, z) => bodenHoehe(x, z)), flugAuto = { x: 0, z: 0, richtung: 0, vx: 0, vz: 0, tempo: 0, inLuft: false };
// Jedes Bild: das Auto so zeigen, wie es ist (umgebaut nur, wenn sich etwas geändert hat)
function schadenZeigen(dt, imRennen) {
  if (autoSchadenNr !== schaden.nr) {
    autoSchadenNr = schaden.nr; autoSchaden.zeige(schaden.beruehrt ? schaden.z : null); lampen.defekt = schadenStufe(schaden.z.licht); lampen.seite = schaden.z.lampe;
    if (auto.innenraum) auto.innenraum.riss(schaden.z.vorne >= CONFIG.schaden.bild.glasAb);
  }
  const a = flugAuto; a.x = physik.x; a.z = physik.z; a.richtung = physik.richtung; a.vx = physik.vx; a.vz = physik.vz; a.tempo = physik.tempo; a.inLuft = flug.inLuft;
  schadenFlug.bild(dt, auto, schaden.z, a, heckmotor(auto.modell.id), imRennen && !(wasserBad.aktiv && !wasserBad.versetzt));
}
let rallyF = null; // M13d: Rally (js/rallyfahrt.js, gebaut nach dem Menü); rallyF.aktiv = man ist gerade in einer Rally
const qDemo = {}; // (Streckenmeter in der Demofahrt)
// M13a: Tageszeit (js/tageszeit.js), live umgeschaltet. ?zeit=abend (nur Werkzeuge/Tests): gilt für diese Sitzung, nicht gespeichert.
const nebelbaenke = baueNebelbaenke(szene, strecke, welt, netz);
// ?himmel=alt (nur Tests): Sonne, Wolken und Fensterlicht aus – so muss der heutige Look pixelgleich zu 0.12b sein
const himmelAlt = new URLSearchParams(window.location.search).get('himmel') === 'alt';
const himmel = baueHimmel(welt, CONFIG.berge.seed);
himmel.zeige(!himmelAlt);
const fenster = himmelAlt ? { setze() {} } : baueFenster(szene, [
  { material: leben.material, atlas: leben.atlas, kacheln: ['hfenster', 'hfensterWeiss'] }, { material: startZiel.material, atlas: startZiel.atlas, kacheln: ['fenster'] },
], seilbahn.an ? { mesh: seilbahn.bau, farbe: CONFIG.seilbahn.station.glas } : null);
schatten.bodenFertig(); // M13a.1: jetzt steht alles, was Boden ist: Schatten genau darauf zuschneiden
// M13b: Schilder, Bänder, Banner und Stangen blitzen im Scheinwerfer auf (js/reflektoren.js)
const reflektoren = baueReflektoren({
  atlanten: [
    { meshes: strassenrand.meshes, atlas: strassenrand.atlas, wahl: 'strassenrand' }, { meshes: absperrungen.meshes || [], atlas: absperrungen.atlas, wahl: 'absperrungen' },
    { meshes: startZiel.meshes, atlas: startZiel.atlas, wahl: 'startZiel' }, { meshes: leben.meshes, atlas: leben.atlas, wahl: 'leben' },
  ].map((t) => ({ ...t, namen: t.atlas ? t.atlas.namen : [] })),
  ganz: [...checkpoints.meshes, absturzOptik.stangenMesh, absturzOptik.tafelMesh, schluchtOptik.tafel, tunnelOptik.tafel, ...skipiste.meshes.filter((m) => m.name === 'pistenstangen')],
  schwach: fangnetze.meshes.map((m) => m.material), schneewall, felder: skigebietDeko.an ? { meshes: skigebietDeko.meshes, anzahl: 11 } : null,
});
const lampen = baueLampen({ kamera, auto: () => auto, zeit: () => (tageszeit ? tageszeit.zeit : HEUTE), nass: () => wetter.nass, batterie: () => (rallyF && rallyF.batterie) || einstellungen.batterie }); // (M13d: in der Rally gilt deren Wahl)
// M13b: Pfosten, Lampen, Fackeln, Flutlicht (stehen nur nachts da)
const nachtwelt = baueNachtwelt(szene, { strecke, netz, welt, sperren: pflanzen.sperren || [], reflexe: reflektoren.orte, leben, startZiel, seilbahn, skipiste, kuehe, dorf, lampenAn: () => { lampen.karte = true; } }); // M13b: Scheinwerfer
let tageszeit = null; // (gleich darunter gebaut)
const regen = baueRegen(szene, { strecke, netz, welt, himmel: () => himmel, lampen, art: NASS_ART }); // M13c, M16a: Sandsturm
tageszeit = baueTageszeit({ rauch: schadenFlug.rauch, regen, gischt, szene, sonne, umgebung: umgebungslicht, welt, schatten, staub, nebelbaenke, himmel, fenster, lampen, nachtwelt, auto: () => auto });
let zeitWahl = new URLSearchParams(window.location.search).get('zeit') || einstellungen.zeit; // null = nie gewählt: heutiger Look
const wuerfleZeit = () => { const l = zeitenHier(); return l[Math.floor(Math.random() * l.length)]; };
let wetterWahl = new URLSearchParams(window.location.search).get('wetter') || einstellungen.wetter; // M13c (?wetter=regen: nur Werkzeuge/Tests)
wetter.jetzt = (wetterWahl === 'zufall' ? wuerfleWetter() : wetterWahl) === 'regen' ? 'regen' : 'trocken';
tageszeit.setze(zeitWahl === 'zufall' ? wuerfleZeit() : zeitWahl || HEUTE);
// M13c: Zeit und Wetter zusammen umschalten (w fehlt = bleibt)
function wetterSetzen(w) { wetter.jetzt = w === 'regen' ? 'regen' : 'trocken'; tageszeit.setze(tageszeit.zeit); lampen.standard(); }
// M13b: alle Shader (auch die der Nacht) und die Lichtkarte jetzt vorbereiten: später ruckelt kein Zeitwechsel und keine Licht-Taste
{
  const b = welt.berge.mesh, m = b && b.material;
  if (b) b.material = welt.bergMaterialien;
  renderer.compile(szene, kamera);
  if (b) b.material = m;
  if (nachtwelt.karte) renderer.initTexture(LICHTKARTE);
}
const federung = baueFederung(); // M8a: Nicken, Rollen, Hub der Karosserie (nur Optik)
// M8a: Dreck am Auto (Menge 0..autoOptik.dreck.max, Farbe linear r, g, b); sauber bei jedem Start und Neustart
const dreck = { menge: 0, r: 0, g: 0, b: 0 };
const dreckFarben = {};
for (const [art, d] of [...Object.entries(CONFIG.autoOptik.dreck.belaege), ['asphalt', CONFIG.wetter.dreck.asphalt]]) { // (M13c: nasser Asphalt)
  const c = new THREE.Color(d.farbe || (CONFIG.staub.belaege[art] || {}).farbe || CONFIG.staub.farbe);
  dreckFarben[art] = { r: c.r, g: c.g, b: c.b };
}
// M8a: Eingabe des letzten Physik-Schritts (auch in der Demo-Fahrt) für Bremslicht und Rückfahrlicht
const lichtEin = { gas: 0, bremse: 0, handbremse: false };
const radZustand = { lenkwinkel: 0, strecke: 0, tempo: 0 }; // M8a: Räder (Einschlag, Strecke seit dem letzten Bild, Tempo)
const physik = new Fahrphysik();
// M10c: Flugphase (nur in Sprungzonen der Strecke; ohne Zonen rechnet sie nichts)
const flug = new Flugphase(CONFIG.sprung, strecke.sprungZonen);
const getriebe = new Getriebe();
// HUD mit Minimap (M6: die Karte wird hier einmal aus der Strecke gemalt)
const minimapT0 = performance.now();
const hud = baueHud(document.getElementById('hud'), strecke, checkpoints);
const minimapMs = performance.now() - minimapT0;
// Live-Vergleich (M6): Fahrspur dieses Laufs und Referenz (Bestzeit oder letzter Lauf)
const vergleich = baueVergleich(strecke, checkpoints);
// Pace-Notes (M4): Ansagen oben im Bild, beim Laden aus der Strecke berechnet
const paceNotes = bauePaceNotes(strecke, netz);
// Umgebungsklänge (M7b): Herden, Publikum, Brunnen, Vögel je Abschnitt, Passhöhe – nur gelesen, erst bei Bedarf
// berechnet (beim Entsperren des Tons), damit das Laden der Seite gleich lang bleibt
let tonQuellenWert = null;
const tonQuellen = () => tonQuellenWert || (tonQuellenWert = umgebungsQuellen({ strecke, netz, kuehe, startZiel, leben }));
ton.quellen(tonQuellen);

// --- Rennzustand ---
// bereit = vor der Startlinie (auch im Countdown), laeuft = Zeit läuft, ziel = durchs Ziel
const rennen = {
  zustand: 'bereit', zeit: 0, endZeit: 0, letztesS: 0, hilfe: true,
  naechsterCp: 0,        // welcher Checkpoint als nächster kommt (0 = der erste)
  zwischenzeiten: [],    // Zeit bei jedem Checkpoint (null = verpasst)
  cpVergleich: [],       // M7a: je erreichtem Checkpoint -1 schneller / 1 langsamer / 0 gleich oder keine Referenz (Punkte, Ton)
  meldung: null,         // Text oben im Bild: { text, farbe, bis, verpasstCp } (verpasstCp: M6, Minimap färbt ihn rot)
  uhr: 0,                // läuft immer (für die Anzeigedauer der Meldungen)
};
let debugAn = einstellungen.fps; // F3 (seit M5a auch in den Einstellungen, wird gespeichert)

// --- Rennablauf (M5b): Countdown, Ziel, Zielbildschirm ---
const RA = CONFIG.rennablauf;
const lauf = {
  mitCountdown: false, // wurde der laufende Lauf mit Countdown gestartet? (Neustart macht es wieder so)
  countdown: 0,        // Sekunden seit Beginn des Countdowns (3 Zahlen à rennablauf.zahlDauer)
  go: 0,               // so lange steht "GO!" noch (Sekunden)
  zielWarte: 0,        // Sekunden seit der Ziellinie (Zielbildschirm nach rennablauf.zielSchirmNach)
  zielErledigt: false, // Zeit schon eingetragen?
  ergebnis: null,      // was der Zielbildschirm zeigt (siehe zielErreicht)
  markiert: null,      // { etappe, datum } der gerade eingetragene Lauf (Bestzeiten-Seite, bis zum nächsten Start)
  pauseVon: 'rennen',  // aus welchem Zustand kam die Pause (rennen oder countdown)?
};
// --- Statistik (M5b): nur im Rennen zwischen GO und Ziel (rennen.zustand 'laeuft'), nicht in der Demo-Fahrt ---
const stat = {
  aufpralle: 0,          // harte Kontakte über rennablauf.aufprallSchwelle (einmal je Aufprall)
  hoechstTempo: 0,       // m/s
  resetsBasis: 0,        // rueck.anzahl beim Start (Resets = rueck.anzahl - resetsBasis)
  letzterAufprall: -1e9, // rennen.uhr beim letzten gezählten Aufprall (Sperrzeit)
  // M10c: Sprünge (nur gültige: gelandet auf Strasse, Bankett oder Schulter, nicht im Wald oder Wasser)
  spruenge: 0, weitester: 0, hoechster: 0, laengste: 0,
  // M11c: Skigebiet-Gefahren: Abstürze über die Kante, getroffene Skifahrer, Strafzeit (Sekunden, nur Skifahrer)
  abstuerze: 0, skifahrer: 0, strafzeit: 0,
};
// M10c: so weit neben der Strassenmitte zählt eine Landung als gültig (Fahrbahn, Bankett, Schulter der Böschung)
const SPRUNG_GUELTIG = CONFIG.strasse.breite / 2 + CONFIG.strasse.bankett + ((STRECKE.umgebung && STRECKE.umgebung.boeschung && STRECKE.umgebung.boeschung.schulter) || 0);
function sprungZaehlen() {
  const L = flug.letzteLandung;
  if (rennen.zustand !== 'laeuft' || Math.abs(L.seite) > SPRUNG_GUELTIG || wasserBad.aktiv) return;
  stat.spruenge++;
  stat.weitester = Math.max(stat.weitester, L.weite); stat.hoechster = Math.max(stat.hoechster, L.hoehe); stat.laengste = Math.max(stat.laengste, L.zeit);
}
// M14: harte Landung nach einem Sprung: Schaden an der Federung
function landungSchaden() {
  const L = CONFIG.schaden.landung, v = flug.letzteLandung.vSenk;
  if (schaden.an && rennen.zustand === 'laeuft' && v >= L.ab) schaden.landung((v - L.ab) / (L.voll - L.ab));
}
const statResets = () => rueck.anzahl - stat.resetsBasis;
// Aufprall melden: wucht = Tempo Richtung Hindernis (m/s). Zählt einmal, dann rennablauf.aufprallSperre Ruhe
function aufprallZaehlen(wucht) {
  if (rennen.zustand !== 'laeuft' || !(wucht > RA.aufprallSchwelle)) return;
  if (rennen.uhr - stat.letzterAufprall < RA.aufprallSperre) return;
  stat.aufpralle++;
  stat.letzterAufprall = rennen.uhr;
  kams.stoss(Math.min(1, wucht / CONFIG.kamera.modi.haube.ruckWucht)); // M11d: Haube: kleiner Kamera-Ruck (sonst nichts)
}
// Tempo in die Grenze hinein (Richtung nx/nz zeigt in die Wand, wie bei physik.anGrenze)
const grenzWucht = (nx, nz) => Math.max(0, physik.vx * nx + physik.vz * nz);
// Für den Ton (M7a, nur gelesen): stärkster Kontakt im Bild (Wucht, Material), Kontakt zum Schleifen, Pedale aus der Physik
const FELS = materialNr('fels');
const WEICH = materialNr('weich'); // M11a: Schneewall
const tonInfo = { wucht: 0, art: 0, kontaktArt: -1, kontaktTempo: 0 };
const tonEingabe = { gas: 0, bremse: 0, handbremse: false };
let pnStand = 0; // so viele Pace-Notes-Kacheln sind schon erschienen (für das Signal)

const kam = { yaw: 0, pos: new THREE.Vector3(), ziel: new THREE.Vector3() };
// M10c: Sprungkamera und Sprung-Ereignisse. e = wie weit zurückgezogen (0..1), yAb = Autohöhe beim Abheben (die Kamera
// bleibt im Flug auf ihrer Höhe), land = Zeit seit der Landung, ruck = Federungs-Ruck (ganze Bildpunkte), frei = Gewicht
// der frei drehenden Motordrehzahl (1 in der Luft, nach der Landung zurück auf 0), dz = diese Drehzahl
const sk = { e: 0, yAb: 0, land: 99, ruckT: 99, ruckAmp: 0, ruckPx: 0, ruckAktiv: 0, ab: 0, landung: 0, frei: 0, dz: 0 };
const sprungTonInfo = { haerte: 0, klasse: 'sauber', s: 0, untergrund: 'asphalt' };
const optik = { neigX: 0, neigZ: 0 }; // Neigung zum Gelände (seit M8a: Nicken und Rollen in js/federung.js)
// M11d: Kameras HECK (unten, kameraFuehren), VOGEL und HAUBE (js/kameras.js); STANDARD-KAMERA gilt ab neustart()
const haubeHoch = { vor: 0, hoch: 0, blickNeigung: 0 };
const kams = baueKameras({
  // M16b: Vogelperspektive an engen Stellen (Tunnel, Torbogen): u = so weit unten (0..1), Höhe und Abstand dort
  enge: welt.tunnel || dorf.tor ? (() => { const E = { u: 0, hoch: 0, naeher: 0 }; return (x, z) => { const a = welt.tunnel ? welt.tunnel.tauchen(x, z) : 0, b = dorf.tor ? dorf.tor.tauchen(x, z) : 0, V = b > a ? CONFIG.dorf.tor.vogel : CONFIG.tunnel.vogel; E.u = Math.max(a, b); E.hoch = V.hoch; E.naeher = V.naeher; return E; }; })() : null,
  kamera, physik, flug, auto: () => auto, bodenHoehe: (x, z) => bodenHoehe(x, z), korrektur: (p, u) => kameraKorrektur(p, u),
  steigung: () => Math.tan(optik.neigX),
  // Baumkronen für die Vogelperspektive (Kreis halbe Bildbreite × 0.4, Fuss im Gelände)
  baeume: () => [...pflanzen.tannen, ...(pflanzen.laubbaeume || [])].map((b) => ({ x: b.x, z: b.z, r: (b.b || 4) * 0.4, h: b.h || 10, y: b.y ?? welt.gelaendeHoehe(b.x, b.z) })),
  hauben: () => { const H = CONFIG.kamera.modi.haube, P = H.autos[auto.modell.id] || H.autos.rt4; if (!(schaden.z.vorne > 0)) return P; haubeHoch.vor = P.vor - (P.vor > 1.1 ? 0.35 * schaden.z.vorne / 100 : 0); haubeHoch.hoch = P.hoch + schaden.z.vorne / 100 * CONFIG.schaden.bild.beule.falte * 1.1; haubeHoch.blickNeigung = P.blickNeigung; return haubeHoch; }, // (M14: über den Falten der verbeulten Haube)
  // M12a: Kamerapunkt im Cockpit (nur Autos mit Innenraum, sonst null: COCKPIT wird übersprungen)
  cockpit: () => (auto.innenraum ? CONFIG.kamera.modi.cockpit.autos[auto.modell.id] : null),
  federung, neigung: optik, belag: () => untergrund, // M12a.2: fürs Cockpit (Kopf und Auto bewegen sich getrennt)
  // Steigung der Strasse voraus gegen die Neigung des Autos (Winkel, + = Strasse steigt stärker als das Auto)
  steigungVoraus: () => {
    const q = strecke.abfrage(physik.x, physik.z, qHaube), n = strecke.anzahl, i = Math.max(0, Math.min(n - 1, Math.round(q.s)));
    const r = Math.sin(physik.richtung) * strecke.tx[i] + Math.cos(physik.richtung) * strecke.tz[i] >= 0 ? 1 : -1;
    const j = Math.max(0, Math.min(n - 1, i + r * CONFIG.kamera.modi.haube.vorausMeter));
    return j === i ? 0 : Math.atan((strecke.py[j] - strecke.py[i]) / Math.abs(j - i)) - optik.neigX;
  },
});
const qHaube = {};
const lenkrad = { w: 0 }; // M12a: Lenkrad-Winkel im Cockpit (Bogenmass, + = links)
// M12a.2: Schalthebel im Cockpit: Lage (Bogenmass; vor + = vorne, seite + = rechts), halten = Sekunden bis zum Zurückfedern
const hebel = { vor: 0, seite: 0, halten: 0, gang: 0 };
function hebelBewegen(dt) {
  const H = CONFIG.kamera.modi.cockpit.schalthebel, G = Math.PI / 180, g = getriebe.schaltet ? getriebe.zielGang : getriebe.gang;
  if (getriebe.schaltet || g !== hebel.gang) { hebel.gang = g; hebel.halten = H.halten; } else hebel.halten = Math.max(0, hebel.halten - dt);
  // Gasse: 1/2 links, 3/4 Mitte, 5/R rechts; ungerade nach vorne, gerade und R nach hinten, N in der Mitte
  const quer = g < 0 ? 1 : g === 0 ? 0 : Math.floor((g - 1) / 2) - 1, laengs = g === 0 ? 0 : g > 0 && g % 2 ? 1 : -1;
  const k = hebel.halten > 0 || g < 0 ? 1 : H.ruhe, u = dt > 0 ? 1 - Math.exp(-H.rate * dt) : 1;
  // M12b: Landung reisst ihn mit (Tempo des Eintauchens)
  const J = kams.cp.sprung, SP = CONFIG.kamera.modi.cockpit.bewegung.sprung, mit = kams.modus === 'cockpit' && J.tL < 4 ? begrenze(-J.sv / 200, -1, 1) * SP.hebel * SP.faktor * G : 0;
  hebel.vor += (laengs * H.vor * G * k + mit - hebel.vor) * u; hebel.seite += (quer * H.seite * G * k - hebel.seite) * u;
  auto.innenraum.schalten(hebel.vor, hebel.seite);
}
// M12b: loses Teil im Cockpit (js/lose.js): nur im Cockpit gerechnet; neu hingesetzt (dt 0) = in Ruhe
function loseBewegen(dt) {
  const L = auto.innenraum.lose, c = kams.cp;
  if (!L || kams.modus !== 'cockpit') return;
  if (dt > 0) L.schritt(Math.min(dt, 0.1), physik.beschlSeit, physik.beschlVor, c.rau, c.phase, flug.inLuft, Math.max(0.4, c.sprung.st), physik.tempo); else L.ruhe();
}
// M11d: im Haube-Modus federt die Karosserie (und damit die Kamera) nur schwach: Nicken/Rollen bis nickGrad/rollGrad
// M12a.2: im Cockpit deutlich (CONFIG.kamera.modi.cockpit.bewegung: kurve, bremsen, gas): die Karosserie mit allem darin nickt und rollt,
// der Kopf macht nur kopfMit davon mit. tanh = weiche Grenze
const federHaube = { nicken: 0, rollen: 0, hub: 0 };
function federungFuer() {
  if (kams.modus !== 'haube' && kams.modus !== 'cockpit' || ablauf.def && ablauf.def.welt === 'demo') return federung; // (M12a.2: Demofahrt von aussen: voll)
  const H = CONFIG.kamera.modi.haube, F = CONFIG.autoOptik.feder;
  if (kams.modus === 'cockpit') {
    const C = CONFIG.kamera.modi.cockpit.bewegung, G = Math.PI / 180, k = C.faktor / (1 - C.kopfMit) * G;
    federHaube.nicken = k * (federung.nicken > 0 ? C.bremsen : C.gas) * Math.tanh(federung.nicken / (C.nickenVoll * G)) - kams.cp.sprung.nick; // (M12b: beim Abheben hebt sich die Nase)
    federHaube.rollen = k * C.kurve * Math.tanh(federung.rollen / (C.kurveVoll * G) * 1.2);
    federHaube.hub = federung.hub * H.hubAnteil;
    return federHaube;
  }
  federHaube.nicken = federung.nicken * H.nickGrad / F.nickenMax;
  federHaube.rollen = federung.rollen * H.rollGrad / F.rollenMax;
  federHaube.hub = federung.hub * H.hubAnteil;
  return federHaube;
}

// M15: Zustand des Autos für die Aufzeichnung (js/aufnahme.js), gerechnet wie in autoZeichnen, aber ohne die Glättung (die macht der Geist selbst)
function fahrtMessen(m) {
  const x = physik.x, z = physik.z, w = physik.richtung, fx = Math.sin(w), fz = Math.cos(w), hv = bodenHoehe(x + fx * 1.3, z + fz * 1.3), hh = bodenHoehe(x - fx * 1.3, z - fz * 1.3), rueck = getriebe.gang < 0, L = lichtEin;
  m.x = x; m.z = z; m.w = w; m.nz = Math.atan2(bodenHoehe(x + fz * 0.8, z - fx * 0.8) - bodenHoehe(x - fz * 0.8, z + fx * 0.8), 1.6);
  if (flug.inLuft) { m.y = flug.y; m.nx = flug.nick; m.nz = optik.neigZ; } else { m.y = Math.max(bodenHoehe(x, z), (hv + hh) / 2); m.nx = Math.atan2(hv - hh, 2.6); }
  if (wasserBad.aktiv && wasserBad.art === 'absturz' && !wasserBad.versetzt) {
    const A = CONFIG.absturz, tf = wasserBad.t, a = absturz.letzter; m.y = (a ? Math.max(Math.min(m.y, a.y0), a.y0 - 0.3) : m.y) - 0.5 * A.fallG * tf * tf;
    if (a && a.kante) m.y = Math.max(m.y, welt.absturz.bandHoehe(a.kante, x, z) - 0.2); m.nx = -Math.min(A.kippenMax, A.kippen * tf);
  }
  const r = CONFIG.autoOptik.radEinschlagMax * Math.PI / 180; m.lenk = begrenze(physik.lenkwinkel, -r, r); m.dz = anzeigeDrehzahl(); m.gas = begrenze(tonEingabe.gas, 0, 1); m.lade = anzeigeLadedruck(); m.gang = getriebe.gang;
  m.bits = (L.handbremse || (L.bremse > 0.05 && !rueck) || (L.gas > 0.05 && physik.vVor < -0.5) ? FBIT.bremse : 0) | (L.handbremse ? FBIT.hand : 0) | (rueck ? FBIT.rueck : 0) | (flug.inLuft ? FBIT.luft : 0) | (getriebe.schaltet ? FBIT.schaltet : 0);
}
const aufnahme = baueAufnahme(fahrtMessen);
const geist = baueGeist({ szene, kamera, renderer, hoehe: (x, z) => welt.gelaendeHoehe(x, z) }); // M15: Geisterauto
// M10b.2: Wasserbad (zu tief ins Wasser): aktiv = Schwarzbild läuft, t = Zeit seitdem, sicherS = letzte sichere Stelle
// auf der Strasse (dorthin geht es zurück, nicht zum nächsten Strassenpunkt über den See hinweg), anzahl (Tests)
const wasserBad = { aktiv: false, t: 0, versetzt: false, sicherS: 0, plaetscher: 0, anzahl: 0, nass: false, spritzer: 0, art: 'wasser' };
// M11c: Absturz über eine Kante: läuft über das Wasserbad (art 'absturz', Zeiten aus CONFIG.absturz). Für Tests: Anzahl und
// je Absturz { s (Strecke beim Auslösen), weg (letzte Stelle auf der Strasse), zurueck (Rücksetzpunkt), zeit (Rennzeit) }
const absturz = { anzahl: 0, liste: [], letzter: null };
// M11c: Uhr der querenden Skifahrer = Rennzeit ohne Strafzeit (Pause hält sie an; vor dem Start steht sie auf 0)
const querZeit = () => rennen.zeit - stat.strafzeit;
const skiPx = new THREE.Vector2(); // M11c.1: (wiederverwendet, kein Garbage)
function setzeAuf(s, seite = 0) {
  aufnahme.schnitt(); // M15
  rueck.rest = 0; // ein laufender R-Countdown ist damit erledigt
  wand.reset(); // M10c.1 (M10c.2: beendet auch die Motor-Strafe)
  wasserBad.aktiv = false; wasserBad.sicherS = s; // M10b.2: Neustart/Setzen beendet ein Schwarzbild
  const p = strecke.punktBei(s);
  physik.reset(p.x + -p.tz * seite, p.z + p.tx * seite, Math.atan2(p.tx, p.tz));
  getriebe.reset();
  rennen.letztesS = s;
  kameraSofort();
}

// M14: Schaden vom Start: Rally = Stand vom Etappenstart (Neustart und Abbruch holen ihn zurück), Einzeletappe = heil, nur mit SCHÄDEN AN
function schadenStart() {
  if (rallyF && rallyF.aktiv) schaden.setze(rallyF.schaden, true);
  else schaden.setze(PROBE_SCHADEN, einstellungen.schaeden || !!PROBE_SCHADEN);
  if (schaden.an) autoSchaden.vorbereiten();
  wandTreffer.tempo = 0; wandTreffer.strafen = wand.strafen; schadenBild.treffer = 0; schadenBild.wartet = false; schadenHud.seit = 99; schadenFlug.leeren();
}
// Titel, Menü, Demofahrt: immer das heile Auto
function demoStarten() { schaden.setze(null, false); schadenFlug.leeren(); demo.start(); }
// Stärkster Stoss im laufenden Wandkontakt (Tempo km/h, Richtung im Auto): Er zählt, wenn die Wand ihre Motor-Strafe auslöst
const wandTreffer = { tempo: 0, vor: 0, links: 0, seite: 0, laengs: 0, strafen: 0, seit: 99 };
// Ein Schritt im Rennen: felsW, nx, nz = Stoss an der Felswand (m/s, Richtung vom Fels zum Auto)
function schadenSchritt(dt, felsW, felsX, felsZ) {
  schaden.schritt(dt);
  const k = kollision, W = wandTreffer; W.seit += dt;
  if (wasserBad.aktiv) { W.tempo = 0; W.strafen = wand.strafen; return; }
  const amFels = felsW > k.wucht, tempo = Math.max(k.wucht, felsW) * 3.6, neu = wand.strafen !== W.strafen || (wand.strafe && wand.epDauer > 0);
  if (W.seit > CONFIG.kollision.wandStrafe.trennung) W.tempo = 0;
  if (wand.kontakt) W.seit = 0;
  if (tempo > 0) {
    const nx = amFels ? felsX : k.wuchtNx, nz = amFels ? felsZ : k.wuchtNz, sx = Math.sin(physik.richtung), sz = Math.cos(physik.richtung);
    const vor = -(nx * sx + nz * sz), links = -(nx * sz - nz * sx), seite = amFels ? links : k.wuchtS, laengs = amFels ? vor : k.wuchtV;
    if (!amFels && !k.wuchtWand) { // Baum, Stein, Stamm
      if (tempo >= CONFIG.schaden.abTempo) schaden.aufprall(tempo, vor, links, seite, laengs); else if (physik.tempo * 3.6 > CONFIG.schaden.abTempo) schaden.streifen(vor, links);
    } else {
      if (tempo > W.tempo) { W.tempo = tempo; W.vor = vor; W.links = links; W.seite = seite; W.laengs = laengs; }
      if (!neu && physik.tempo * 3.6 > CONFIG.schaden.abTempo) schaden.streifen(vor, links);
    }
  }
  if (neu) { if (W.tempo > 0) schaden.aufprall(W.tempo, W.vor, W.links, W.seite, W.laengs); W.tempo = 0; W.strafen = wand.strafen; }
}

// Jedes Bild im Rennen: neuer Schaden? Dann Meldung und Klang (nach einem Absturz erst, wenn das Auto wieder auf der Strasse steht)
const schadenBild = { treffer: 0, wartet: false };
function schadenMelden(dt) {
  schadenHud.schritt(dt); const B = schadenBild, L = schaden.letzter;
  if (schaden.treffer < B.treffer) B.treffer = schaden.treffer; // (neu gestartet)
  if (schaden.treffer !== B.treffer) {
    B.treffer = schaden.treffer; B.wartet = !!L.schlimmer; schadenHud.neu(); const v = Math.max(L.vorne, L.links, L.rechts, L.hinten);
    if (L.art === 'aufprall' && v > 0.35) ton.schadenTon('scheibe', 0.4 + 0.6 * v);
    if (L.neuAb) { ton.schadenTon('teil', 0.6 + 0.4 * v, 0.12); schadenFlug.wirf(L.neuAb, autoSchaden, auto, physik.vx, physik.vz); }
  }
  if (B.wartet && !(wasserBad.aktiv && !wasserBad.versetzt)) { B.wartet = false; zeigeMeldung(t(`schaden.${L.schlimmer}.${L.stufe}`), L.stufe === 2 ? 'rot' : 'gelb'); }
}

function neustart() {
  geistFertig(); geist.waehle(null); FE.schaden = -1; aufnahme.start(!(rallyF && rallyF.aktiv)); // M15: aufgezeichnet wird nur die Einzeletappe
  kams.setze(einstellungen.kamera, false); // M11d: neues Rennen und Neustart beginnen mit der STANDARD-KAMERA
  setzeAuf(CONFIG.strasse.spawnBeiMeter);
  rennen.zustand = 'bereit';
  rennen.zeit = 0;
  rennen.endZeit = 0;
  rennen.naechsterCp = 0;
  rennen.zwischenzeiten = [];
  rennen.cpVergleich = [];
  rennen.meldung = null;
  paceNotes.zuruecksetzen();
  // M6: Fahrspur leeren, Referenz für den Live-Vergleich laden (nur hier, nicht jedes Bild)
  vergleich.zuruecksetzen();
  referenzLaden();
  // M5b: Statistik und Ziel zurück
  stat.aufpralle = 0; stat.hoechstTempo = 0; stat.resetsBasis = rueck.anzahl; stat.letzterAufprall = -1e9;
  stat.spruenge = 0; stat.weitester = 0; stat.hoechster = 0; stat.laengste = 0; // M10c
  stat.abstuerze = 0; stat.skifahrer = 0; stat.strafzeit = 0; // M11c
  querungen.zuruecksetzen(); tiere.zuruecksetzen(); sierraKulisse.zuruecksetzen(); // M11c: alle Skifahrer wieder auf den Beinen (M16b: Tiere und Leute an ihrem Platz)
  skipiste.zuruecksetzen(); // M11d: Deko-Skifahrer wieder am Anfang (jeder Lauf gleich)
  lauf.countdown = 0; lauf.go = 0; lauf.zielWarte = 0; lauf.zielErledigt = false; lauf.ergebnis = null;
  // M7a: Ton – alle Schichten weich aus, nichts bleibt hängen
  ton.allesAus();
  // M8a: Auto wieder sauber
  dreck.menge = 0; dreck.hoch = false;
  if (rallyF && rallyF.aktiv) Object.assign(dreck, rallyF.schmutz); // M13d: in der Rally bleibt der Schmutz bis zum Service
  auto.dreck(dreck);
  schadenStart(); // M14
  tonInfo.wucht = 0; tonInfo.kontaktArt = -1; tonEingabe.gas = 0; tonEingabe.bremse = 0; tonEingabe.handbremse = false;
  pnStand = paceNotes.anzeige.erschienen;
}

function zeigeMeldung(text, farbe, verpasstCp = -1) {
  rennen.meldung = { text, farbe, bis: rennen.uhr + CONFIG.checkpoints.anzeigeDauer, verpasstCp };
}

// Mit welcher Auto-Id wird ein Lauf eingetragen? (M8a: im Vergleichsprofil ?auto=prototyp "prototyp", sonst das Auto)
const laufAuto = () => (aktivesProfil() === REFERENZ_PROFIL ? REFERENZ_PROFIL : AUTOS[auswahl.auto].id);
// Referenz für den Live-Vergleich (M6): Platz 1 der Bestzeiten oder der letzte Lauf dieser Etappe (Einstellung)
// M8h: "Bestzeit" = die Bestzeit des gefahrenen Autos (hat es noch keine: keine Referenz, kein Rückfall auf andere Autos);
// der letzte Lauf gilt weiter egal mit welchem Auto
function referenzLaden() {
  const etappe = ETAPPEN[auswahl.etappe].id;
  if (geist.aktiv) { vergleich.setzeReferenz({ zeit: geist.geist.zeit, cps: geist.geist.cps, spur: GS.spurVon(geist.geist) }, 'geist'); return; } // M15: fährt ein Geist mit, zählt er
  const quelle = einstellungen.vergleichMit === 'letzter' ? 'letzter' : 'best';
  const eintrag = quelle === 'letzter' ? ladeLetztenLauf(etappe) : (ladeBestzeiten(etappe, laufAuto())[0] || null);
  vergleich.setzeReferenz(eintrag, quelle);
}

// Taste R (seit M4.1): Während des Rennens erst eine Wartezeit (config.js, zurueck.wartezeit), in der das
// Auto gesperrt ist und bis zum Stand bremst; die Rennzeit läuft weiter. Erst dann aufStrasse().
// Vor dem Start: sofort zurück auf die Strasse (wie bisher). Nach dem Ziel: Neustart (wie bisher).
// Nochmals R während der Wartezeit ändert nichts.
// M5b: Nach dem Ziel = NEU STARTEN (wie der Knopf im Zielbildschirm, mit Countdown, wenn der Lauf einen hatte).
// Im Countdown tut R nichts.
// Ergebnis (für Tests): 'neustart', 'sofort', 'countdown', 'laeuft schon' oder 'gesperrt'
const rueck = { rest: 0, anzahl: 0 }; // rest = verbleibende Wartezeit (s, 0 = kein Countdown), anzahl = ausgelöste Resets
function rTaste() {
  if (ablauf.zustand === 'countdown') return 'gesperrt';
  if (wasserBad.aktiv) return 'gesperrt'; // M10b.2: im Schwarzbild nach dem Wasser setzt das Spiel selbst zurück
  if (rennen.zustand === 'ziel' && rallyF && rallyF.aktiv) return 'gesperrt'; // M13d: Neustart nur über das Menü (es gibt nur einen)
  if (rennen.zustand === 'ziel') { neuStarten(); return 'neustart'; }
  if (rennen.zustand !== 'laeuft' || !(CONFIG.zurueck.wartezeit > 0)) { aufStrasse(); return 'sofort'; }
  if (rueck.rest > 0) return 'laeuft schon';
  rueck.rest = CONFIG.zurueck.wartezeit;
  return 'countdown';
}

// Zurück auf die Strassenmitte an der aktuellen Stelle (Blickrichtung der Strasse, Tempo 0)
function aufStrasse() {
  const q = strecke.abfrage(physik.x, physik.z);
  const s = begrenze(q.s, 2, strecke.laenge - 2);
  const p = strecke.punktBei(s);
  physik.reset(p.x, p.z, Math.atan2(p.tx, p.tz));
  aufnahme.schnitt(); // M15
  getriebe.reset();
  wand.strafeAus(); // M10c.2: zurück auf die Strasse = ohne Motor-Strafe
  rennen.letztesS = s;
  kameraSofort();
}

// --- Physik-Schritt mit Untergrund, Steigung und Begrenzungen ---
const qAuto = {}, qGrenze = {};
const SPERRE = { gas: 0, bremse: 0, lenkung: 0, handbremse: false, reset: false, debug: false, notes: false };
// leere Eingabe (nichts gedrückt); wird nie verändert
const SCHADEN_EINGABE = { gas: 0, bremse: 0, lenkung: 0, handbremse: false }; // M14
const LEER = Object.freeze({ gas: 0, bremse: 0, lenkung: 0, handbremse: false, reset: false, debug: false, notes: false, pause: false, hud: false, kamera: false });
const SCHRITT = 1 / 120;
let untergrund = 'asphalt';

function bodenHoehe(x, z) {
  return welt.bodenBei(x, z).h;
}

// nurFahren (M5a, Demo-Fahrt): nur Fahren und Kollisionen, keine Zeitmessung, nichts im Rennstand
// M10c.1: Felswand (nx/nz zeigt in die Wand, ueber = wie weit drin): aus der Wand schieben, Wand-Strafe wie bei Leitplanken,
// keine Drehung in die Wandrichtung mehr (vorher physik.anGrenze: drehte bis 0.7° je Schritt mit)
function felsWand(nx, nz, ueber) {
  if (!CONFIG.kollision.wand.felsAuch) { physik.anGrenze(nx, nz, ueber); return; }
  physik.x -= nx * ueber; physik.z -= nz * ueber;
  wand.stoss(physik, -nx, -nz);
}
// Gelände neben der Strasse: Gras, auf dem Gletscher Tiefschnee (M11a.1), in der Sierra Tiefsand (M16a)
const imGelaende = (art) => art === 'gras' || art === 'tiefschnee' || art === 'tiefsand';
function physikSchritt(dt, e, nurFahren = false) {
  wand.anfang(dt); // M10c.1
  const q = strecke.abfrage(physik.x, physik.z, qAuto);
  const boden = welt.bodenBei(physik.x, physik.z, q);
  untergrund = boden.art;
  const fx = Math.sin(physik.richtung), fz = Math.cos(physik.richtung);
  const hv = bodenHoehe(physik.x + fx * 1.3, physik.z + fz * 1.3);
  const hh = bodenHoehe(physik.x - fx * 1.3, physik.z - fz * 1.3);
  const u = nurFahren ? CONFIG.untergrund[boden.art] : wetter.boden(boden.art); // (M13c: nass rutscht es; die Demofahrt fährt immer trocken)

  let eingabe = e;
  // R-Countdown (M4.1): Auto gesperrt, bremst bis zum Stand (zurück auf die Strasse am Ende des Schritts)
  if (rueck.rest > 0 && !nurFahren) {
    if (rennen.zustand !== 'laeuft') rueck.rest = 0; // (z. B. im Ziel ausgerollt)
    else {
      const zb = CONFIG.zurueck.bremse;
      eingabe = SPERRE;
      SPERRE.bremse = physik.vVor > 0.5 ? zb : 0;
      SPERRE.gas = physik.vVor < -0.5 ? zb : 0; // rückwärts rollend: Gas bremst
    }
  }
  // M10b.2: im Wasserbad (Schwarzbild) ist die Steuerung gesperrt
  if (wasserBad.aktiv && !nurFahren) { eingabe = SPERRE; SPERRE.gas = 0; SPERRE.bremse = 0; }
  // Nach dem Ziel bremst das Auto von selbst bis zum Stand (aber nicht weiter in den Rückwärtsgang)
  // (M3c: Stärke in config.js, startZiel.zielBremse – das Auto steht vor der Absperrung der Ausrollstrecke)
  const zb = CONFIG.startZiel && CONFIG.startZiel.an !== false ? CONFIG.startZiel.zielBremse : 0.35;
  if (rennen.zustand === 'ziel' && !nurFahren) eingabe = { ...e, gas: 0, bremse: physik.vVor > 0.5 ? Math.max(e.bremse, zb) : 0 };
  // M14: Schäden wirken nur hier: Ziehen am Lenkrad, weniger Antrieb, Halt und Bremskraft (js/schaden.js). Im Ziel nicht mehr: Es bremst von selbst vor der Absperrung
  const kaputt = schaden.kaputt && !nurFahren && rennen.zustand !== 'ziel';
  if (kaputt) { schaden.ruhig(dt); const E = SCHADEN_EINGABE; E.gas = eingabe.gas; E.bremse = eingabe.bremse; E.handbremse = eingabe.handbremse; E.lenkung = begrenze(eingabe.lenkung + schaden.ziehen(physik.vVor), -1, 1); eingabe = E; }
  lichtEin.gas = eingabe.gas; lichtEin.bremse = eingabe.bremse; lichtEin.handbremse = eingabe.handbremse; // M8a: nur für die Lichter

  const xAlt = physik.x, zAlt = physik.z, hAlt = boden.h, wAlt = physik.richtung;
  // Getriebe: wie stark treibt der Motor gerade an (Schaltpause = gar nicht)?
  // (M8a: der Belag geht mit, für die Allrad-Traktion und den Heck-Grip je Belag des Fahrprofils)
  // M10c.2: Motor-Strafe nach Wand-Treffer: Schalten dauert länger, Motor zieht weniger (Bremse, Lenkung, Rückwärts voll)
  getriebe.schaltFaktor = wand.strafeRest > 0 ? CONFIG.kollision.wandStrafe.schaltFaktor : 1;
  const motor = getriebe.schritt(dt, eingabe, physik.vVor, physik.tempo, u.schub ?? u.grip, boden.art);
  if (wand.strafeRest > 0) motor.beschl *= wand.leistung();
  if (kaputt) motor.beschl *= schaden.antrieb(physik.tempo, (hv - hh) / 2.6);
  // M10c: in der Luft (Sprung) kein Reifenmodell: Tempo und Blickrichtung bleiben
  const fliegt = flug.inLuft;
  if (fliegt) physik.luftSchritt(dt, eingabe);
  else physik.schritt(dt, eingabe, {
    grip: kaputt ? u.grip * schaden.haltJetzt(boden.art !== 'asphalt') : u.grip, rollen: kaputt ? u.rollen + schaden.bremst(physik.vVor, (hv - hh) / 2.6) : u.rollen, rollenTempo: u.rollenTempo, steigung: begrenze((hv - hh) / 2.6, -0.5, 0.5),
    rueckwaerts: u.rueckwaerts ?? 1, heck: u.heck ?? 1, stabilitaet: u.stabilitaet ?? 1, geradeaus: u.geradeaus ?? 1,
    rueckwaertsMax: u.rueckwaertsMax ?? 1, belag: boden.art, bremsen: kaputt ? (u.bremsen ?? 1) * schaden.W.bremsen : u.bremsen ?? 1, rollenQuadrat: u.rollenQuadrat ?? 0, // (M11b.1: Tiefschnee im Skigebiet)
  }, motor);

  // Zu steiler Hang (neben der Strasse): da kommt das Auto nicht hoch
  const g = CONFIG.grenze;
  const bodenNeu = welt.bodenBei(physik.x, physik.z);
  const weg = Math.hypot(physik.x - xAlt, physik.z - zAlt);
  // Steigung im Gelände messen: Stand das Auto vorher auf Asphalt oder Bankett, zählt dort die
  // Geländehöhe. Sonst wirkte die kleine Stufe vom Bankett auf die Wiese (wenige cm auf wenigen mm
  // Weg) wie eine senkrechte Wand, und das Auto blieb an der Bankett-Kante hängen.
  const hVorher = imGelaende(boden.art) ? hAlt : welt.gelaendeHoehe(xAlt, zAlt);
  if (!fliegt && imGelaende(bodenNeu.art) && weg > 1e-4 && (bodenNeu.h - hVorher) / weg > g.steilsterHang) {
    // Richtung bergauf (Gefälle zwischen alter und neuer Position messen)
    const mx = (physik.x + xAlt) / 2, mz = (physik.z + zAlt) / 2;
    let nx = welt.gelaendeHoehe(mx + 1, mz) - welt.gelaendeHoehe(mx - 1, mz);
    let nz = welt.gelaendeHoehe(mx, mz + 1) - welt.gelaendeHoehe(mx, mz - 1);
    let l = Math.hypot(nx, nz);
    if (l < 1e-3) { nx = physik.x - xAlt; nz = physik.z - zAlt; l = weg; }
    nx /= l; nz /= l;
    // nur den Teil der Bewegung bergauf zurücknehmen, seitlich darf es weiter
    const bergauf = (physik.x - xAlt) * nx + (physik.z - zAlt) * nz;
    if (bergauf > 0) {
      physik.x -= nx * bergauf;
      physik.z -= nz * bergauf;
    }
    physik.anGrenze(nx, nz, 0);
    // am Hang verliert das Auto Schwung
    physik.vx *= 0.985;
    physik.vz *= 0.985;
  }

  // M8a (nur Optik): Tempo vor den Hindernissen merken; was Bäume, Steine und Wände wegnehmen, ist ein Stoss für die Federung
  const stossVx = physik.vx, stossVz = physik.vz;
  // Bäume und Steine
  kollision.loese(physik, xAlt, zAlt, wAlt);
  let wucht = kollision.wucht; // M5b, Statistik: stärkster Aufprall in diesem Schritt (m/s Richtung Hindernis)
  let tonW = kollision.wucht, tonArt = kollision.wuchtArt, tonKontakt = kollision.kontaktArt; // M7a: nur für den Ton

  // Begrenzungen: Felswand, Abhang, zu weit weg
  const q2 = strecke.abfrage(physik.x, physik.z, qAuto);
  const rx = -q2.tz, rz = q2.tx; // rechts
  // Felswand (seit M3a.3): die ganze Karosserie gegen die sichtbare Wandfläche.
  // M5a.1: Nur wer von der Strasse her an die Wand fährt, wird quer zur Strasse zurückgeschoben (wie bisher).
  // Wer von der Wiese her auf Anfang oder Ende der Wand zufährt (also schon "hinter" der Wandfläche ist),
  // wurde früher in einem Schritt Meter weit auf die Strasse geworfen; jetzt hält ihn der Fels wie ein Hang auf.
  const wk = wandKontakt(q2, xAlt, zAlt, wAlt);
  let felsW = 0, felsX = 0, felsZ = 0; // M14: für die Schäden
  // (M5b: vor der Felswand das Tempo hinein messen, für die Statistik; die Wand selbst ist unverändert.
  //  Die unsichtbaren Grenzen weiter unten zählen nicht als Aufprall, Linos Wunsch)
  if (wk.strasse > 0) {
    const gw = grenzWucht(rx * q2.wandSeite, rz * q2.wandSeite);
    wucht = Math.max(wucht, gw);
    if (gw > tonW) { tonW = gw; tonArt = FELS; } // M7a: Wand = Felswand-Ton
    tonKontakt = FELS;
    felsW = gw; felsX = -rx * q2.wandSeite; felsZ = -rz * q2.wandSeite;
    felsWand(rx * q2.wandSeite, rz * q2.wandSeite, wk.strasse);
  } else if (wk.fels > 0) {
    const gw = grenzWucht(wk.nx, wk.nz);
    wucht = Math.max(wucht, gw);
    if (gw > tonW) { tonW = gw; tonArt = FELS; }
    tonKontakt = FELS;
    felsW = gw; felsX = -wk.nx; felsZ = -wk.nz;
    felsWand(wk.nx, wk.nz, wk.fels);
  }
  // M10c.1: Schleifen an der Wand kostet Tempo; Ton, Haptik und Staub nach dem verlorenen Tempo
  wand.ende(physik, dt);
  if (wand.strafe) {
    tonW = Math.max(tonW, wand.verlust);
    if (!nurFahren) wolken().stoss(physik.x, bodenHoehe(physik.x, physik.z), physik.z, Math.round(Math.min(CONFIG.kollision.wand.staubMax, wand.verlust * CONFIG.kollision.wand.staubJe)), 0.3 + Math.min(0.7, wand.verlust / 20), untergrund);
  }
  // M11a: Schneewall (weicher Rand): bremst, schiebt zurück, keine Wand-Strafe; dumpfer Ton (weich), weisser Staub
  if (schneewall.an && !fliegt) {
    const sw = schneewall.wirke(physik, q2, dt);
    if (sw) {
      const SW = CONFIG.schneewall, wSw = sw.wucht * SW.tonWucht;
      if (wSw > tonW) { tonW = wSw; tonArt = WEICH; }
      if (sw.neu && sw.wucht > 1 && !nurFahren) wolken().stoss(physik.x, bodenHoehe(physik.x, physik.z), physik.z, Math.round(Math.min(SW.staubMax, sw.wucht * SW.staubJe)), 0.5, 'schnee');
    }
  }
  // M11c: querende Skifahrer: trifft die Auto-Front einen, purzelt er (js/querung.js), das Auto verliert Tempo wie bei einem
  // mittleren Wandtreffer (ohne Motor-Strafe und MOTOR-Leuchte), im Rennen dazu querung.strafe Sekunden. Kein Aufhalten
  // (M12a.1: dieselbe Stelle setzt die Gruppen, löst sie aus und lässt sie fahren, auch wenn das Auto fliegt)
  if (querungen.an && !nurFahren) {
    const n = querungen.schritt(querZeit(), q2.s, q2.abstand, physik.tempo, physik.x, physik.z, Math.sin(physik.richtung), Math.cos(physik.richtung), CONFIG.kollision.autoLaenge, CONFIG.kollision.autoBreite, fliegt);
    if (n) {
      const k = Math.pow(1 - querungen.verlust, n);
      physik.vx *= k; physik.vz *= k; physik.vVor *= k;
      if (rennen.zustand === 'laeuft') {
        const st = CONFIG.querung.strafe * n;
        rennen.zeit += st; stat.skifahrer += n; stat.strafzeit += st;
        zeigeMeldung(t('hud.skifahrer', { s: st }), 'rot'); aufnahme.ereignis({ art: 'strafe', s: st }); // (M15)
      }
      tonW = Math.max(tonW, 4); tonArt = WEICH; // (dumpfer, weicher Aufprall über den vorhandenen Aufprall-Ton)
      ton.skifahrerTreffer(); // M11c.1: dazu ein kurzer „Hoppla“-Ton
    }
  }
  // M16b: Tiere und Zuschauer auf der Strasse (js/hindernisse.js): Treffer wie bei den Skifahrern, je Art andere Strafsekunden
  if (tiere.an && !nurFahren) {
    const h = tiere.schritt(querZeit(), q2.s, physik.tempo, physik.x, physik.z, Math.sin(physik.richtung), Math.cos(physik.richtung), CONFIG.kollision.autoLaenge, CONFIG.kollision.autoBreite, fliegt);
    if (h) {
      const k = Math.pow(1 - tiere.verlust, h.zahl); physik.vx *= k; physik.vz *= k; physik.vVor *= k;
      if (rennen.zustand === 'laeuft') { rennen.zeit += h.strafe; stat.skifahrer += h.zahl; stat.strafzeit += h.strafe; zeigeMeldung(t(`hud.treffer.${h.art}`, { s: h.strafe }), 'rot'); aufnahme.ereignis({ art: 'strafe', s: h.strafe }); }
      tonW = Math.max(tonW, 4); tonArt = WEICH; ton.laut(h.art === 'hirte' ? 'leute' : h.art, h.x, h.z, 1, 1.15); ton.skifahrerTreffer();
    }
  }
  if (q2.wandSeite && Math.sign(q2.seite) !== q2.wandSeite && q2.wandStaerke > 0.3) {
    // Abhang auf der anderen Seite
    const ueber = Math.abs(q2.seite) - g.abhangGrenze;
    if (ueber > 0) physik.anGrenze(-rx * q2.wandSeite, -rz * q2.wandSeite, ueber);
  }
  if (q2.abstand > g.maxAbstand) {
    // nächster Punkt, der als Strasse zählt: Etappe, seit M3c auch die Ausrollstrecke nach dem Ziel
    const p = netz.grenzPunkt(physik.x, physik.z, qGrenze);
    if (p.abstand > g.maxAbstand) {
      const nx = (physik.x - p.x) / p.abstand, nz = (physik.z - p.z) / p.abstand;
      physik.anGrenze(nx, nz, p.abstand - g.maxAbstand);
    }
  }

  // M8a: Stoss an die Federung (nur gelesen: Tempoänderung durch den Aufprall im Auto längs und quer)
  {
    const dvx = physik.vx - stossVx, dvz = physik.vz - stossVz;
    if (dvx * dvx + dvz * dvz > 0.25) {
      const sx = Math.sin(physik.richtung), sz = Math.cos(physik.richtung);
      federung.stoss(dvx * sx + dvz * sz, dvx * sz - dvz * sx);
    }
  }

  // M10c: Höhe nachführen (abheben nur in einer Sprungzone, in der Luft Wurfparabel bis zum Aufsetzen)
  if (flug.zonen.length && flug.nachher(dt, physik, xAlt, zAlt, q2, bodenHoehe) && !nurFahren) {
    sprungZaehlen();
    if (kaputt) { const f = schaden.gelandet(flug.letzteLandung.haerte); physik.vx *= f; physik.vz *= f; } // M14: kaputte Federung: Landungen kosten mehr
    landungSchaden();
  }

  if (nurFahren) return; // Demo-Fahrt: kein Rennstand (und keine Statistik)
  aufprallZaehlen(wucht);
  if (schaden.an && rennen.zustand === 'laeuft') schadenSchritt(dt, felsW, felsX, felsZ); // M14
  // M7a: für den Ton merken (stärkster Kontakt im Bild; die unsichtbaren Grenzen machen keinen Ton)
  if (tonW > tonInfo.wucht) { tonInfo.wucht = tonW; tonInfo.art = tonArt; }
  if (tonW > 2.5) aufnahme.stoss(tonW, tonArt); // M15
  if (tonKontakt >= 0) { tonInfo.kontaktArt = tonKontakt; tonInfo.kontaktTempo = physik.tempo; }
  tonEingabe.gas = eingabe.gas; tonEingabe.bremse = eingabe.bremse; tonEingabe.handbremse = eingabe.handbremse;

  // Zeitmessung und Checkpoints
  rennen.uhr += dt;
  const s = q2.s;
  const nahe = q2.abstand < 12;
  // Fährt das Auto "am Stück" vorwärts? (Ein Sprung von einem Ast der
  // Strecke auf einen anderen, z. B. über den Hang zwischen zwei Kehren,
  // zählt nicht als Durchfahrt.)
  const amStueck = Math.abs(s - rennen.letztesS) < 5;
  if (rennen.zustand === 'bereit' && rennen.letztesS < strecke.startS && s >= strecke.startS && nahe && amStueck) {
    rennen.zustand = 'laeuft';
    rennen.zeit = 0;
  } else if (rennen.zustand === 'laeuft') {
    rennen.zeit += dt;
    if (physik.tempo > stat.hoechstTempo) stat.hoechstTempo = physik.tempo; // M5b: Höchsttempo zwischen GO und Ziel
    const cp = CONFIG.checkpoints;
    const n = rennen.naechsterCp;
    if (n < checkpoints.length) {
      const cpS = checkpoints[n].s;
      if (amStueck && rennen.letztesS < cpS && s >= cpS && q2.abstand < cp.durchfahrtBreite) {
        // sauber durchs Tor gefahren
        rennen.zwischenzeiten[n] = rennen.zeit;
        rennen.naechsterCp++;
        // M6.1: grün = schneller als die Referenz an diesem Checkpoint, rot = langsamer, gelb = gleich / keine Referenz
        const u = vergleich.zwischenVergleich(n, rennen.zeit);
        const V = CONFIG.hud.vergleich;
        const rm = rallyF && rallyF.aktiv ? rallyF.cpMeldung(n, rennen.zeit) : null; // M13d: in der Rally Rang der Etappe und Abstand zum Schnellsten
        if (rm) zeigeMeldung(rm.text, rm.vorn ? V.farbeSchneller : V.farbeLangsamer);
        else zeigeMeldung(t('hud.cp', { n: n + 1, zeit: formatZeit(rennen.zeit) }), u < 0 ? V.farbeSchneller : u > 0 ? V.farbeLangsamer : 'gelb');
        // M7a: dieselbe Entscheidung für den Punkt unter der Zeit (bleibt den ganzen Lauf) und den Checkpoint-Ton
        rennen.cpVergleich[n] = rm ? (rm.vorn ? -1 : 1) : u < 0 ? -1 : u > 0 ? 1 : 0;
        ton.checkpoint(rennen.cpVergleich[n]);
        if (ablauf.zustand === 'rennen') spielTick('checkpoint'); // M9a.1 (nicht in der Demo-Fahrt)
      } else if (s > cpS + 5) {
        // schon hinter dem Tor, ohne durchgefahren zu sein
        zeigeMeldung(t('hud.cpVerpasst'), 'rot', n);
        ton.verpasst(); // M7a: tiefer Buzz
        if (cp.abkuerzungenVerhindern) {
          // zurück auf die Strassenmitte beim letzten erreichten Checkpoint
          setzeAuf(n > 0 ? checkpoints[n - 1].s + 1 : strecke.startS + 1);
          return;
        }
        rennen.zwischenzeiten[n] = null;
        rennen.naechsterCp++;
      }
    }
    // Das Ziel zählt nur, wenn alle Checkpoints passiert wurden
    const alleCps = !cp.abkuerzungenVerhindern || rennen.naechsterCp >= checkpoints.length;
    if (rennen.letztesS < strecke.zielS && s >= strecke.zielS && nahe && amStueck && alleCps) {
      rennen.zustand = 'ziel';
      rennen.endZeit = rennen.zeit;
    }
  }
  // M6: Fahrspur (nur lesen: Stelle und Rennzeit, die Physik merkt nichts)
  vergleich.schritt(s, rennen.zeit, rennen.zustand);
  rennen.letztesS = s;

  // M10b.2: Wasser (nur Strecken mit Wasser)
  if (welt.wasser.an && !flug.inLuft) wasserSchritt(dt, q2); // (M10c: in der Luft über dem Wasser nichts)
  if ((welt.absturz || welt.schlucht) && !flug.inLuft) absturzSchritt(dt, q2); // M11c: Absturzkanten (nur Strecken mit absturzkanten)

  // R-Countdown abgelaufen: zurück auf die Strassenmitte, Tempo 0
  if (rueck.rest > 0) {
    rueck.rest -= dt;
    if (rueck.rest <= 1e-9) {
      rueck.rest = 0;
      aufStrasse();
      rueck.anzahl++;
    }
  }
}

// M10b.2: Wasser. Zu tief (Boden mehr als wasser.bad.tiefe unter dem Spiegel): Platsch, grosser Spritzer, Motor aus,
// Bild schwarz (HUD bleibt), Steuerung gesperrt; nach abblenden + dauer steht das Auto auf der letzten sicheren Stelle
// der Strasse (Blick in Fahrtrichtung, Tempo 0, Checkpoints bleiben), dann wird es wieder hell. Die Zeit läuft weiter.
// Flaches Wasser: Spritzer und Plätschern, sonst nichts. Auf Strasse und Brücke zählt kein Wasser.
// Schwarzbild läuft (Wasser oder Absturz, W = Zeiten): bremsen, nach abblenden + dauer auf die sichere Stelle setzen,
// dann einblenden. (M11c: aus wasserSchritt herausgelöst, Rechnung unverändert)
function badSchritt(dt, W) {
  wasserBad.t += dt;
  const k = Math.exp(-W.bremsen * dt);
  physik.vx *= k; physik.vz *= k; physik.drehrate *= k;
  const umsetzen = W.abblenden + W.dauer;
  if (!wasserBad.versetzt && wasserBad.t >= umsetzen - 1e-9) {
    const t = wasserBad.t;
    setzeAuf(wasserBad.sicherS); // (beendet das Wasserbad: gleich wieder an, jetzt zum Einblenden)
    wasserBad.aktiv = true; wasserBad.t = t; wasserBad.versetzt = true;
  }
  if (wasserBad.t >= umsetzen + W.einblenden - 1e-9) wasserBad.aktiv = false;
}
function wasserSchritt(dt, q) {
  const W = CONFIG.wasser.bad;
  if (wasserBad.aktiv) {
    badSchritt(dt, W);
    return;
  }
  if (rennen.zustand !== 'laeuft') return;
  const b = welt.bodenBei(physik.x, physik.z);
  const tiefe = imGelaende(b.art) ? wasserTiefe(welt.wasser, physik.x, physik.z, b.h) : -Infinity;
  if (tiefe > W.tiefe) {
    wasserBad.aktiv = true; wasserBad.t = 0; wasserBad.versetzt = false; wasserBad.anzahl++; wasserBad.art = 'wasser';
    // M10c.1: See mit "zurueck" (Seekehre): zurück vor die Kehre, nicht mitten in die Kurve
    const ns = nahSee(welt.wasser, physik.x, physik.z);
    if (ns && ns.see.zurueck != null && ns.d < 2 && wasserBad.sicherS > ns.see.zurueck && wasserBad.sicherS < ns.see.zurueck + 250) wasserBad.sicherS = ns.see.zurueck;
    rueck.rest = 0; // ein laufender R-Countdown ist erledigt
    ton.platsch(1); aufnahme.ereignis({ art: 'platsch', y: b.h + tiefe }); // (M15)
    schaden.wasser(); // M14
    staub.spritzer(physik.x, b.h + tiefe, physik.z, W.spritzer, 1);
    return;
  }
  wasserBad.nass = tiefe > W.nassAb;
  if (wasserBad.nass) {
    // flaches Wasser: bei Fahrt ab und zu ein kleiner Spritzer und Plätschern
    wasserBad.plaetscher -= dt;
    if (physik.tempo > 1.5 && wasserBad.plaetscher <= 0) {
      wasserBad.plaetscher = W.plaetschernAlle; wasserBad.spritzer++;
      const st = Math.min(1, physik.tempo / 15);
      ton.platsch(0.3 + 0.6 * st);
      staub.spritzer(physik.x, b.h + tiefe, physik.z, 3 + Math.round(5 * st), 0.35 + 0.4 * st);
    }
  } else if (b.art !== 'bankett' && q.abstand <= netz.halbBei(q.s)) wasserBad.sicherS = q.s; // sichere Stelle: auf der Etappe
}
// M11c: Absturzkante. Liegt die Auto-Mitte (seitlicher Abstand zur Strasse, nicht die Höhe) mehr als absturz.ausloesen
// hinter der Kante: Auto kippt nach vorne hinunter (autoZeichnen), Bild schwarz (HUD bleibt), Steuerung gesperrt, Motor
// aus, dann steht es auf der Strasse an der Stelle, wo es sie verlassen hat (höchstens 20 m zurück, nie weiter vorne als
// beim Absturz), Blick in Fahrtrichtung, Tempo 0, Checkpoints bleiben. Die Zeit läuft weiter (wie im Wasser).
function absturzSchritt(dt, q) {
  const A = CONFIG.absturz;
  if (wasserBad.aktiv) {
    if (wasserBad.art === 'absturz') badSchritt(dt, A);
    return;
  }
  if (rennen.zustand !== 'laeuft') return;
  const d = welt.schlucht ? welt.schlucht.hinter(physik.x, physik.z) : welt.absturz.hinter(q.s, q.seite, q.abstand); // (M16b: Schlucht)
  if (d != null && d > A.ausloesen) {
    const zurueck = begrenze(wasserBad.sicherS - A.zurueckMehr, q.s - 20, q.s); // nie weiter vorne, höchstens 20 m zurück (M11c.1: zurueckMehr)
    absturz.letzter = { s: q.s, weg: wasserBad.sicherS, zurueck, zeit: rennen.zeit, y0: welt.schlucht ? welt.schlucht.hoeheAm(physik.x, physik.z) : bodenHoehe(physik.x, physik.z), kante: welt.schlucht ? null : welt.absturz.bei(q.s, q.seite) };
    absturz.liste.push(absturz.letzter); absturz.anzahl++;
    stat.abstuerze++;
    wasserBad.aktiv = true; wasserBad.art = 'absturz'; wasserBad.t = 0; wasserBad.versetzt = false;
    wasserBad.sicherS = zurueck;
    rueck.rest = 0; // ein laufender R-Countdown ist erledigt
    zeigeMeldung(t('hud.absturz'), 'rot');
    schaden.absturz(); // M14
    ton.absturzTon(); aufnahme.ereignis({ art: 'absturz' }); // M11c.1: fallendes Pfeifen, dumpfer Aufschlag (M15)
    return;
  }
  if (q.abstand <= netz.halbBei(q.s)) wasserBad.sicherS = q.s; // sichere Stelle: auf der Fahrbahn der Etappe
}
// Wie weit ist das Bild im Wasserbad schwarz (0..1)? Für das Zeichnen (auch in der Pause eingefroren)
function wasserSchwarz() {
  if (!wasserBad.aktiv) return 0;
  const W = wasserBad.art === 'absturz' ? CONFIG.absturz : CONFIG.wasser.bad, t = wasserBad.t, u = W.abblenden + W.dauer; // (M11c: Absturz)
  if (t < W.abblenden) return t / W.abblenden;
  if (t < u) return 1;
  return Math.max(0, 1 - (t - u) / W.einblenden);
}

// Wie tief steckt die Karosserie in der Felswand? Geprüft werden Punkte rundherum am Umriss (alle gut 0.5 m),
// jeder gegen die sichtbare Wandfläche an seiner Stelle, knapp über dem Boden (unten steht die Wand am weitesten vor).
// M5a.1: Jeder Punkt wird auch dort geprüft, wo er vor diesem Schritt war (xAlt, zAlt, wAlt):
//  - War er vor der Wandfläche und ist er selbst quer zur Strasse hineingefahren (von der Strasse her):
//    Ergebnis "strasse" = so weit (Meter quer zur Strasse) muss das Auto zurück, wie bisher (M3a.3).
//  - Kam er von hinten oder vom Wand-Ende (stand schon hinter der Fläche, die Wand war dort noch flach, oder die
//    Wandfläche kommt beim Längsfahren am weichen Wand-Ende auf ihn zu) und steckt jetzt im Fels: Ergebnis "fels"
//    mit Richtung nx/nz (in den Fels hinein). Der Teil der Bewegung in den Fels wird zurückgenommen, entlang darf
//    das Auto weiter (wie am zu steilen Hang). Nie zur Strasse geworfen.
//  Beides höchstens so weit, wie das Auto in diesem Schritt gefahren ist, plus grenze.wandSprungMax (vorher konnte
//  die Korrektur mehrere Meter auf einmal sein: das Auto wurde von der Wiese auf die Strasse "geworfen").
const qWand = {}, qWandAlt = {};
const wandErg = { strasse: 0, fels: 0, nx: 0, nz: 0 };
// Wo hat es nahe der Strecke überhaupt Felswand (±40 Punkte)? Sonst wird nichts gerechnet.
const wandNah = new Uint8Array(strecke.anzahl);
for (let i = 0; i < strecke.anzahl; i++) {
  if (strecke.wandSeite[i]) for (let k = Math.max(0, i - 40); k <= Math.min(strecke.anzahl - 1, i + 40); k++) wandNah[k] = 1;
}
// Wie weit steckt der Punkt (x, z) quer zur Strasse hinter der Wandfläche? (-Infinity = keine Wand dort)
function wandTiefe(x, z, qMitte, q) {
  strecke.abfrage(x, z, q);
  if (q.wandSeite !== qMitte.wandSeite || Math.sign(q.seite) !== q.wandSeite || Math.abs(q.i - qMitte.i) > 20) return -Infinity;
  const boden = welt.bodenBei(x, z, q).h;
  return Math.abs(q.seite) - welt.wandKante(q, boden - q.h + CONFIG.grenze.wandHuelle.ueberBoden);
}
// Wie weit ragt die Felsfläche bei (x, z) über die Prüfhöhe (Gelände + ueberBoden)? > 0 = Punkt steckt im Fels
// (unter dem Fels ist immer Gelände, die Strasse mit Bankett endet vor dem Wandfuss)
function felsUeber(x, z) {
  const f = welt.felsHoehe(x, z);
  if (f === -Infinity) return -5;
  return Math.max(-5, f - welt.gelaendeHoehe(x, z) - CONFIG.grenze.wandHuelle.ueberBoden);
}
function wandKontakt(qMitte, xAlt, zAlt, wAlt) {
  const g = CONFIG.grenze, h = g.wandHuelle;
  wandErg.strasse = 0; wandErg.fels = 0;
  if (!wandNah[qMitte.i]) return wandErg;
  const sx = Math.sin(physik.richtung), sz = Math.cos(physik.richtung);
  const ax = Math.sin(wAlt), az = Math.cos(wAlt);
  // von der Strasse her nur prüfen, wenn die Automitte auf der Wandseite ist (wie bisher)
  const wandSeite = qMitte.wandSeite && Math.sign(qMitte.seite) === qMitte.wandSeite
    && Math.abs(qMitte.seite) + Math.hypot(h.laenge, h.breite) / 2 >= CONFIG.felswand.abstand - 0.5;
  let strasse = 0, weg = 0, fels = 0, fx = 0, fz = 0;
  for (let k = 0; k < WAND_UMRISS.length; k += 2) {
    const a = WAND_UMRISS[k] * h.laenge / 2, b = WAND_UMRISS[k + 1] * h.breite / 2;
    const x = physik.x + sx * a + sz * b, z = physik.z + sz * a - sx * b;
    const xa = xAlt + ax * a + az * b, za = zAlt + az * a - ax * b; // derselbe Punkt vor diesem Schritt
    const dx = x - xa, dz = z - za;
    weg = Math.max(weg, Math.hypot(dx, dz));
    let vonStrasse = false;
    if (wandSeite) {
      const tief = wandTiefe(x, z, qMitte, qWand);
      if (tief > 0) {
        const tiefAlt = wandTiefe(xa, za, qMitte, qWandAlt);
        // vorher vor der Wandfläche (kleine Toleranz: die Wand dreht das Auto am Ende des Schritts noch etwas) und
        // die Tiefe kommt von der eigenen Bewegung nach aussen (nicht davon, dass die Wand beim Längsfahren näher kommt)
        const raus = Math.abs(qWand.seite) - Math.abs(qWandAlt.seite);
        if (tiefAlt > -Infinity && tiefAlt <= g.wandVorneToleranz && tief <= Math.max(0, raus) + g.wandSprungMax) {
          vonStrasse = true;
          if (tief > strasse) strasse = tief;
        }
      }
    }
    if (vonStrasse) continue;
    // von hinten / vom Wand-Ende: steckt der Punkt jetzt im Fels?
    const e = felsUeber(x, z);
    if (e <= 0) continue;
    // Richtung in den Fels (wo er höher über die Prüfhöhe ragt), wie ein Hang
    let nx = felsUeber(x + 0.4, z) - felsUeber(x - 0.4, z), nz = felsUeber(x, z + 0.4) - felsUeber(x, z - 0.4);
    let l = Math.hypot(nx, nz);
    if (l < 1e-4) { nx = dx; nz = dz; l = Math.hypot(nx, nz); }
    if (l < 1e-6) continue;
    nx /= l; nz /= l;
    const rein = dx * nx + dz * nz; // so weit ist der Punkt in diesem Schritt in den Fels gefahren
    if (rein > fels) { fels = rein; fx = nx; fz = nz; }
  }
  const max = weg + g.wandSprungMax; // nie ein Sprung: höchstens so weit, wie das Auto gefahren ist, plus wenig
  wandErg.strasse = Math.min(strasse, max);
  wandErg.fels = Math.min(fels, max);
  wandErg.nx = fx; wandErg.nz = fz;
  return wandErg;
}
// Punkte am Umriss (-1..1 längs, -1..1 quer): Seiten 9 Punkte, Front und Heck je 3 dazu
const WAND_UMRISS = [];
for (let k = 0; k <= 8; k++) WAND_UMRISS.push(-1 + k / 4, -1, -1 + k / 4, 1);
for (const b of [-0.5, 0, 0.5]) WAND_UMRISS.push(-1, b, 1, b);

// --- Auto-Optik: Position, Neigung zum Gelände, Federung (M8a), Räder, Lichter ---
function autoZeichnen(dt, wegStrecke) {
  const x = physik.x, z = physik.z, yaw = physik.richtung;
  const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw);
  const hv = bodenHoehe(x + fx * 1.3, z + fz * 1.3), hh = bodenHoehe(x - fx * 1.3, z - fz * 1.3);
  const hl = bodenHoehe(x + lx * 0.8, z + lz * 0.8), hr = bodenHoehe(x - lx * 0.8, z - lz * 0.8);
  const k = Math.min(1, dt * 14);
  const hm = bodenHoehe(x, z);
  let y;
  if (flug.inLuft) {
    // M10c: in der Luft Höhe aus der Flugbahn, Nase folgt der Flugbahn (sprung.js), Wanken klingt aus (begrenzt)
    const wMax = CONFIG.sprung.wankenMax * Math.PI / 180;
    optik.neigX += (flug.nick - optik.neigX) * k;
    optik.neigZ = begrenze(optik.neigZ * (1 - k * 0.3), -wMax, wMax);
    y = flug.y;
  } else {
    optik.neigX += (Math.atan2(hv - hh, 2.6) - optik.neigX) * k;
    optik.neigZ += (Math.atan2(hl - hr, 1.6) - optik.neigZ) * k;
    y = Math.max(hm, (hv + hh) / 2);
  }
  // M11c: Absturz: das Auto fällt und kippt mit der Nase nach unten (nur Optik, bis es auf die Strasse gesetzt wird)
  if (wasserBad.aktiv && wasserBad.art === 'absturz' && !wasserBad.versetzt) {
    const A = CONFIG.absturz, tf = wasserBad.t;
    // M11c.1: ab der Höhe, auf der es die Kante verlassen hat (nicht dem Gelände hinter der Lippe nach): fällt vor dem Hang
    y = (absturz.letzter ? Math.max(Math.min(y, absturz.letzter.y0), absturz.letzter.y0 - 0.3) : y) - 0.5 * A.fallG * tf * tf;
    // ... und liegt dabei nie unter der Hangfläche (rutscht und kippt den Steilhang hinunter statt durch ihn hindurch)
    if (absturz.letzter && absturz.letzter.kante) y = Math.max(y, welt.absturz.bandHoehe(absturz.letzter.kante, x, z) - 0.2);
    optik.neigX = -Math.min(A.kippenMax, A.kippen * tf);
  }
  auto.objekt.position.set(x, y, z);
  auto.objekt.rotation.set(-optik.neigX, yaw, optik.neigZ, 'YXZ');

  const o = CONFIG.autoOptik;
  // M8a: Federung (Feder und Dämpfer) statt einfacher Glättung. Gelände: Krümmung der Bodenhöhe längs (Kuppe < 0,
  // Senke > 0) mal Tempo² = Senkrechtbeschleunigung
  if (dt > 0) {
    const a = o.feder.gelaendeAbstand;
    const krumm = a === 1.3 ? (hv - 2 * hm + hh) / (a * a)
      : (bodenHoehe(x + fx * a, z + fz * a) - 2 * hm + bodenHoehe(x - fx * a, z - fz * a)) / (a * a);
    federung.weich = schaden.W.weich; // M14
    federung.schritt(dt, physik.beschlVor, physik.beschlSeit, flug.inLuft ? 0 : physik.vVor * physik.vVor * krumm);
  }
  const f = federungFuer(); auto.federung(f === federung ? autoSchaden.federung(f) : f); // (M14: mit Schaden steht es schief)
  // (M11d: im Haube-Modus abgeschwächt, nur Optik)
  const radMax = o.radEinschlagMax * Math.PI / 180; // sichtbarer Einschlag begrenzt (Physik unverändert)
  radZustand.lenkwinkel = begrenze(physik.lenkwinkel, -radMax, radMax);
  radZustand.strecke = wegStrecke; radZustand.tempo = physik.vVor;
  auto.raederBewegen(radZustand);
  // M12a: Lenkrad im Cockpit dreht mit dem sichtbaren Lenkeinschlag (mal Übersetzung, begrenzt, gedämpft)
  if (auto.innenraum) {
    const C = CONFIG.kamera.modi.cockpit, wMax = C.lenkradMax * Math.PI / 180;
    const ziel = begrenze(radZustand.lenkwinkel * C.lenkradUebersetzung, -wMax, wMax);
    lenkrad.w = dt > 0 ? lenkrad.w + (ziel - lenkrad.w) * (1 - Math.exp(-C.lenkradGlaetten * dt)) : ziel;
    auto.innenraum.lenken(lenkrad.w);
    hebelBewegen(dt); loseBewegen(dt);
  }
  // M8a: Bremslicht (Bremse vorwärts, Gas beim Rückwärtsrollen, Handbremse) und Rückfahrlicht (Gang R)
  const rueck = getriebe.gang < 0;
  auto.lichter(lichtEin.handbremse || (lichtEin.bremse > 0.05 && !rueck) || (lichtEin.gas > 0.05 && physik.vVor < -0.5), rueck);
}

// M13c: Vorderrad in einer Pfütze: Wasser spritzt nach beiden Seiten weg, es platscht (kein Einfluss auf die Fahrt)
function pfuetze(p, mitTon) {
  const k = Math.min(1, physik.tempo / 28), n = Math.round(CONFIG.wetter.pfuetzen.spritzer * (0.25 + 0.75 * k)), fx = Math.sin(physik.richtung), fz = Math.cos(physik.richtung);
  if (physik.tempo < 1.5) return;
  for (let r = -1; r <= 1; r += 2) gischt.schwall(physik.x + fx * 1.2 + fz * 0.95 * r, p.y, physik.z + fz * 1.2 - fx * 0.95 * r, n >> 1, 0.35 + 0.75 * k, fz * r, -fx * r, physik.vx, physik.vz, p.erde);
  if (mitTon) ton.pfuetze(0.3 + 0.7 * k);
  if (auto.innenraum && k > 0.3) auto.innenraum.scheibe.schwall();
}

// M8a: Dreck aufbauen (je Belag mal gefahrene Meter, höchstens dreck.max; Asphalt wäscht nichts ab).
// Neuer Dreck färbt nach und nach um (Wiesenweg nach Schotter: wird brauner), auch wenn die Menge schon voll ist.
function dreckSchritt(dt) {
  const D = CONFIG.autoOptik.dreck, N = CONFIG.wetter.dreck, nass = wetter.regen; // (M13c: nass wird das Auto schneller, stärker und höher hinauf schmutzig)
  const b = D.an ? D.belaege[untergrund] || (nass && untergrund === 'asphalt' ? N.asphalt : null) : null, voll = nass ? N.max : D.max;
  const inRally = !!rallyF && rallyF.aktiv, hoch = nass || (inRally && dreck.hoch) ? N.hoehe : D.hoeheAus; // (M13d: Dreck aus einer Regen-Etappe bleibt oben am Auto)
  if (nass && dreck.menge > 0) dreck.hoch = true;
  if (auto.uniforms.hoehe.value.y !== hoch) auto.uniforms.hoehe.value.y = hoch;
  if (b && dt > 0) {
    const zuwachs = b.aufbau * physik.tempo * dt * (nass ? N.mal : 1);
    if (zuwachs > 0) {
      const c = dreckFarben[untergrund], h = nass ? N.dunkler : 1;
      const anteil = Math.min(1, zuwachs / Math.max(1e-6, Math.min(voll, dreck.menge + zuwachs)));
      dreck.r += (c.r * h - dreck.r) * anteil; dreck.g += (c.g * h - dreck.g) * anteil; dreck.b += (c.b * h - dreck.b) * anteil;
      dreck.menge = Math.max(Math.min(voll, dreck.menge + zuwachs), inRally ? dreck.menge : Math.min(D.max, dreck.menge)); // (nie ruckartig sauberer)
    }
  }
  auto.dreck(dreck, D.an);
}

// --- Verfolgerkamera ---
// M11b.1: Kamera folgt dem Gefälle (CONFIG.kamera.gefaelle, nur mit Streckenfeld kameraGefaelle). kg.f = gedämpftes
// Gefälle über der Schwelle (0 = keine Wirkung: dann rechnet die Kamera Zahl für Zahl wie bisher)
const kg = { f: 0, q: {} };
function gefaelleZiel() {
  const G = CONFIG.kamera.gefaelle, q = strecke.abfrage(physik.x, physik.z, kg.q);
  const n = strecke.anzahl, i = Math.max(0, Math.min(n - 1, Math.round(q.s)));
  // Fahrtrichtung entlang der Strecke (rückwärts gedreht: Gefälle andersherum)
  const r = Math.sin(physik.richtung) * strecke.tx[i] + Math.cos(physik.richtung) * strecke.tz[i] >= 0 ? 1 : -1;
  const a = Math.max(0, Math.min(n - 1, i - r * G.hinten)), b = Math.max(0, Math.min(n - 1, i + r * G.vorne));
  if (a === b) return 0;
  const g = (strecke.py[a] - strecke.py[b]) / Math.abs(b - a); // + = bergab
  return Math.max(0, Math.min(G.bis, g) - G.schwelle) * G.staerke;
}
function kameraZiel() {
  const c = CONFIG.kamera;
  let y = auto.objekt.position.y;
  if (kg.f > 0) y += CONFIG.kamera.gefaelle.hoehe * kg.f; // M11b.1 (bergab höher)
  const ab = kg.f > 0 ? c.abstand + CONFIG.kamera.gefaelle.abstand * kg.f : c.abstand;
  if (sk.e > 0 || (flug.inLuft && einstellungen.sprungkamera !== 'aus')) {
    // M10c: Sprungkamera. M10c.1: steifer – sie folgt dem Auto auch in der Luft in der Höhe (kein Halten auf der
    // Abhebe-Höhe mehr, sonst schaut sie bei der Landung steil von oben), zieht nur wenig zurück und hebt sich wenig
    const K = skWerte(); // M10c.2: Stufe RUHIG oder NORMAL
    const abstand = ab * (1 + K.zurueck * sk.e);
    kam.ziel.set(physik.x - Math.sin(kam.yaw) * abstand, y + c.hoehe + K.heben * sk.e, physik.z - Math.cos(kam.yaw) * abstand);
    return;
  }
  kam.ziel.set(physik.x - Math.sin(kam.yaw) * ab, y + c.hoehe, physik.z - Math.cos(kam.yaw) * ab);
}
function kameraSofort() {
  flug.reset(); // M10c: neu hingesetzt = am Boden
  sk.e = 0; sk.land = 99; sk.ruckT = 99; sk.frei = 0; sk.ab = flug.ereignis.abheben; sk.landung = flug.ereignis.landung; ruckSetzen(0);
  kam.yaw = physik.richtung;
  kg.f = CONFIG.kamera.gefaelle.staerke > 0 ? gefaelleZiel() : 0; // M11b.1: sofort, ohne Dämpfung
  federung.reset(); // M8a: neu hingesetzt = Karosserie in Ruhe
  autoZeichnen(0, 0);
  kameraZiel();
  kam.pos.copy(kam.ziel);
  kams.sofort(); // M11d: andere Kameras ohne Dämpfung und ohne Übergang
}
const qKam = {}, qKamS = {}, qKamAuto = {};
// Absperrungen an Start und Ziel mit ihrer Höhe (für die Kamera)
const endSperren = netz.enden.map((ast) => ({ ast, hoehe: (absperrungen.liste.find((e) => e.ast === ast.nr) || { hoehe: 1.5 }).hoehe }));
function kameraFuehren(dt) {
  const c = CONFIG.kamera;
  let ziel = physik.richtung;
  if (physik.tempo > 3 && physik.vVor > 0) {
    const fahrt = Math.atan2(physik.vx, physik.vz);
    ziel = physik.richtung + winkelNorm(fahrt - physik.richtung) * c.fahrtrichtungAnteil;
  }
  kam.yaw += winkelNorm(ziel - kam.yaw) * (1 - Math.exp(-c.nachfuehren * dt));
  // M11b.1: Gefälle gedämpft nachführen (in der Luft eingefroren: die Sprungkamera hat Vorrang)
  const G = c.gefaelle;
  if (G.staerke > 0 && !flug.inLuft) kg.f += (gefaelleZiel() - kg.f) * (1 - Math.exp(-G.glaetten * dt));
  kameraZiel();
  const yAlt = kam.pos.y;
  kam.pos.lerp(kam.ziel, 1 - Math.exp(-c.positionGlaetten * dt));
  // M10c.1: rund um einen Sprung folgt die Kamera der Höhe des Autos fester (weniger Nachlaufen beim Fallen)
  if (sk.e > 0) kam.pos.y = yAlt + (kam.ziel.y - yAlt) * (1 - Math.exp(-skWerte().folgenHoehe * dt));
  kameraKorrektur(kam.pos);
  kamera.position.copy(kam.pos);
  const y = auto.objekt.position.y;
  ruckSetzen(sk.ruckPx); // M10c: Federungs-Ruck bei der Landung (ganze Bildpunkte der Zeichenfläche, sonst 0 = nichts)
  if (kg.f > 0) {
    // M11b.1: bergab weiter voraus und tiefer schauen (dorthin, wo die Strasse ist), Kamera selbst sitzt höher
    const bv = c.blickVoraus + G.voraus * kg.f, yb = y + c.blickHoehe - G.senken * (kg.f / G.staerke + G.schwelle) * bv;
    kamera.lookAt(physik.x + Math.sin(kam.yaw) * bv, yb, physik.z + Math.cos(kam.yaw) * bv);
  } else kamera.lookAt(
    physik.x + Math.sin(kam.yaw) * c.blickVoraus, y + c.blickHoehe, physik.z + Math.cos(kam.yaw) * c.blickVoraus,
  );
  // M11d: VOGEL / HAUBE (und der Übergang) setzen die Kamera neu; ohne Sprungkamera-Ruck. HECK bleibt genau wie oben.
  if (kams.aktiv()) { if (kams.modus !== 'heck') ruckSetzen(0); kams.bild(dt); } else kams.merke();
  // M12a: Innenraum nur im Cockpit (sonst unsichtbar: keine Zeichenaufrufe)
  // (M12a.1: dazu die Aussenhaut ohne Kabine, Boden und Aussenspiegel, js/car.js)
  // (M12a.2: im Übergang von einer anderen Kamera erst, wenn die Kamera beim Auge des Fahrers ist: sonst sieht man ein halbes Auto)
  auto.cockpitSicht(kams.imCockpit); staub.abstand(kams.imCockpit ? CONFIG.kamera.modi.cockpit.staubAb : 0); gischt.abstand(kams.imCockpit ? CONFIG.kamera.modi.cockpit.staubAb : 0); schadenFlug.innen = kams.imCockpit || kams.modus === 'haube'; schadenFlug.rauch.abstand(kams.imCockpit ? 1.6 : schadenFlug.innen ? 0.9 : 0); // (M14)
  // nur für automatische Screenshots: Kamera frei setzen
  const t = window.__alpineRally && window.__alpineRally.testKamera;
  if (t) {
    kamera.position.set(...t.pos);
    kamera.lookAt(...t.ziel);
  }
  welt.himmel.position.copy(kamera.position);
}

// M10c: Ruck = das Bild rückt um ganze Bildpunkte nach unten (Bildausschnitt verschoben, kein Zoomen auf Zwischenpixel)
// M10c.1: px sind Bildpunkte der Zeichenfläche (aus einem Anteil der Bildhöhe gerechnet, in sprungBild)
function ruckSetzen(px) {
  if (px === sk.ruckAktiv) return;
  sk.ruckAktiv = px;
  const rb = renderer.domElement.width, rh = renderer.domElement.height;
  if (px) kamera.setViewOffset(rb, rh, 0, -px, rb, rh); else kamera.clearViewOffset();
}
// M10c: Sprung-Ereignisse je Bild (aus den Zählern der Flugphase): Kamera, Ton, Staub, Haptik, Motor
// M10c.2: Werte der eingestellten Stufe (AUS: die von RUHIG, nur fürs Ausklingen eines laufenden Sprungs)
function skWerte() { const S = CONFIG.sprung.SPRUNGKAMERA_STUFEN; return S[einstellungen.sprungkamera] || S.ruhig; }
function sprungBild(dt, imRennen) {
  const K = skWerte(), T = CONFIG.sprung.ton, ST = CONFIG.sprung.staub;
  const an = einstellungen.sprungkamera !== 'aus';
  if (flug.ereignis.abheben !== sk.ab) {
    sk.ab = flug.ereignis.abheben;
    sk.yAb = auto.objekt.position.y; sk.dz = getriebe.drehzahl;
    sprungTonInfo.s = rennen.letztesS;
    if (imRennen) ton.sprung('ab', sprungTonInfo);
    wolken().stoss(physik.x, flug.y - 0.2, physik.z, ST.abheben, 0.5, untergrund);
  }
  if (flug.ereignis.landung !== sk.landung) {
    sk.landung = flug.ereignis.landung;
    const L = flug.letzteLandung;
    sk.land = 0;
    // M10c.1: Ruck als Anteil der Bildhöhe (bleibt gleich gross, egal welche Auflösung), mindestens 1 Bildpunkt
    sk.ruckT = 0; sk.ruckAmp = an ? Math.max(1, (K.ruckAnteil[0] + (K.ruckAnteil[1] - K.ruckAnteil[0]) * L.haerte) * renderer.domElement.height) : 0;
    sprungTonInfo.haerte = L.haerte; sprungTonInfo.klasse = L.klasse; sprungTonInfo.s = rennen.letztesS; sprungTonInfo.untergrund = untergrund; // (M11a: Schnee-Landung)
    if (imRennen) { ton.sprung('landung', sprungTonInfo); spielTick('landung', L.haerte); }
    kams.stoss(L.haerte * CONFIG.kamera.modi.haube.ruckLandung, L.haerte); // M11d: Haube: kleiner Stoss bei der Landung (M12a.2: Cockpit taucht ein)
    wolken().stoss(physik.x, bodenHoehe(physik.x, physik.z), physik.z, Math.round(ST.landungMin + (ST.landungMax - ST.landungMin) * L.haerte), 0.4 + 0.6 * L.haerte, untergrund);
  }
  // Kamera: zurückziehen beim Abheben, nach der Landung wieder normal; Ruck als ganze Bildpunkte
  if (flug.inLuft && an) sk.e = Math.min(1, sk.e + dt / K.abhebenZeit);
  else if (sk.e > 0) { sk.land += dt; const u = Math.min(1, sk.land / K.landenZeit); sk.e = Math.min(sk.e, 1 - u * u * (3 - 2 * u)); if (u >= 1) sk.e = 0; }
  else sk.land += dt;
  if (sk.ruckT < K.ruckZeit) { sk.ruckT += dt; sk.ruckPx = sk.ruckT < K.ruckZeit ? Math.round(sk.ruckAmp * Math.sin(Math.PI * sk.ruckT / K.ruckZeit)) : 0; }
  else sk.ruckPx = 0;
  // Motor: in der Luft dreht er frei (Gas = Richtung Begrenzer), nach der Landung fängt er sich
  if (flug.inLuft) {
    const ziel = tonEingabe.gas > 0.1 ? CONFIG.audio.motor.begrenzerAb * (0.94 + 0.06 * tonEingabe.gas) : CONFIG.getriebe.leerlauf * 1.5;
    sk.dz += (ziel - sk.dz) * (1 - Math.exp(-(ziel > sk.dz ? T.drehzahlHoch : T.drehzahlRunter) * dt));
    sk.frei = 1;
  } else if (sk.frei > 0) sk.frei = Math.max(0, sk.frei - dt / T.fangen);
}
// Drehzahl für Ton und Tacho (M10c: in der Luft und kurz nach der Landung die frei drehende, sonst die des Getriebes)
function anzeigeDrehzahl() {
  const d = sk.frei > 0 ? getriebe.drehzahl + (sk.dz - getriebe.drehzahl) * sk.frei : getriebe.drehzahl;
  // M10c.2: nach einem Wand-Treffer sackt die Drehzahl kurz ein (nur Tacho und Ton)
  return wand.strafeRest > 0 ? Math.max(CONFIG.getriebe.leerlauf, d * wand.drehzahlFaktor()) : d;
}
// M10c.2: Ladedruck für Anzeige und Ton: bricht mit der Motor-Strafe ein und baut sich mit der Leistung wieder auf
function anzeigeLadedruck() {
  if (wand.strafeRest <= 0) return getriebe.ladedruck;
  const a = CONFIG.kollision.wandStrafe.WAND_STRAFE_STALL_FAKTOR; // M10d: in Phase 1 (Motor fast aus) kein Ladedruck
  return getriebe.ladedruck * Math.max(0, (wand.leistung() - a) / (1 - a));
}

// Kamera nicht in die Felswand, nicht ins Stroh an Start/Ziel, nicht unter das Gelände
// (seit M5a eigene Funktion: auch für die Kameras der Demo-Fahrt)
function kameraKorrektur(pos, ueberBoden = 1.0) {
  const c = CONFIG.kamera;
  // nicht in die Felswand: höchstens bis 0.8 m vor den Wandfuss und (seit M3a.3) mit
  // kamera.wandAbstand Luft zur sichtbaren Wandfläche in Kamerahöhe
  const q = strecke.abfrage(pos.x, pos.z, qKam);
  // M5a.1: Steht das Auto selbst hinter der Wandfläche (von der Wiese her an Anfang/Ende der Wand oder am Hang
  // dahinter), sprang die Kamera sonst quer vor die Wand auf die Strasse. Dann nur: nicht im Fels (zum Auto hin).
  const qa = strecke.abfrage(physik.x, physik.z, qKamAuto);
  const autoHinten = q.wandSeite && Math.sign(qa.seite) === q.wandSeite && Math.abs(qa.seite) > CONFIG.felswand.abstand;
  if (autoHinten) {
    const dx = physik.x - pos.x, dz = physik.z - pos.z, l = Math.hypot(dx, dz);
    for (let k = 0; k < 40 && l > 0.5 && welt.felsHoehe(pos.x, pos.z) > pos.y - c.wandAbstand; k++) {
      pos.x += (dx / l) * 0.25; pos.z += (dz / l) * 0.25; // Schritt für Schritt zum Auto hin, bis die Kamera frei ist
    }
  } else if (q.wandSeite && Math.sign(q.seite) === q.wandSeite) {
    let max = welt.wandKante(q, pos.y - q.h - c.wandAbstand) - c.wandAbstand;
    if (q.wandStaerke > 0.2) max = Math.min(max, CONFIG.felswand.abstand - 0.8);
    const ueber = Math.abs(q.seite) - max;
    if (ueber > 0) {
      pos.x -= -q.tz * q.wandSeite * ueber;
      pos.z -= q.tx * q.wandSeite * ueber;
    }
  }
  // M3c: Steht die Kamera in oder hinter der Absperrung an Start oder Ziel (Auto fährt rückwärts hinein),
  // wird sie über die Absperrung gehoben (sonst sieht man ins Stroh)
  for (const { ast, hoehe } of endSperren) {
    const w = netz.stummelAbfrage(ast, pos.x, pos.z, 15, qKamS);
    const sp = ast.sperre;
    if (!w || Math.abs(w.seite) > sp.breite + 1.5) continue;
    if (w.s > sp.bogenU(begrenze(w.seite, -sp.breite, sp.breite)) - 1.5) pos.y = Math.max(pos.y, w.h + hoehe + 0.7);
  }
  // nicht unter das Gelände
  const boden = bodenHoehe(pos.x, pos.z) + ueberBoden;
  if (pos.y < boden) pos.y = boden;
  if (welt.tunnel) welt.tunnel.kamera(pos); // M16b: in der Röhre bleiben
  if (dorf.tor) dorf.tor.kamera(pos);
}

// --- Spielschleife ---
let letzte = performance.now();
let akku = 0;
let fps = 60, fpsZaehler = 0, fpsZeit = 0;

// --- Ablauf: Titel, Hauptmenü, Rennen, Pause (seit M5a, js/ablauf.js) ---
const M = CONFIG.menue;
const hudLeinwand = document.getElementById('hud');
const hudCtx = hudLeinwand.getContext('2d');
const ablauf = baueAblauf();
const menue = baueMenue({
  tasteBelegen: belegeTaste, tasteLesen: (a, k) => einstellungen.tasten[a][k], tasteName: tastenName, aktionName: (a) => t(`aktion.${a}`),
  klang: (art, wert) => ton.menue(art, wert), // M7a: Menü-Töne
});
// Demo-Fahrt: fährt mit physikSchritt(..., nurFahren = true), schreibt also nichts in den Rennstand
const ausweichen = baueAusweichen(strecke); // M16b
const demo = baueDemo({
  strecke, welt, physik, getriebe, kamera, ausweichen,
  fahrSchritt: (dt, e) => physikSchritt(dt, e, true), kameraKorrektur: (p) => kameraKorrektur(p, 0.4),
});
ETAPPEN[0].laenge = (strecke.zielS - strecke.startS) / 1000;
ETAPPEN[0].checkpoints = checkpoints.length;

// Rennen frisch beginnen (Zeit 0, Checkpoints, Statistik zurück).
// M5b: Standard = mit Countdown: Auto steht mit der Schnauze an der Startlinie (rennablauf.schnauzeVorLinie),
// gesperrt bis GO, die Zeit beginnt bei GO. countdown: false = Testweg wie vor M5b (Auto bei strasse.spawnBeiMeter,
// Zeit beginnt beim Überfahren der Startlinie).
function starten({ countdown = true } = {}) {
  lauf.mitCountdown = countdown;
  lauf.markiert = null; // der hervorgehobene Lauf auf der Bestzeiten-Seite gilt nur bis zum nächsten Start
  neustart();
  if (!(rallyF && rallyF.aktiv)) { const g = GS.gewaehlt(einstellungen.geist, ETAPPEN[auswahl.etappe].id, AUTOS[auswahl.auto].id, wetter.nass); if (geist.waehle(g.geist, g.art)) referenzLaden(); } // M15
  lampen.standard(); // M13b: nachts Abblendlicht, sonst Licht aus
  regen.start(); // M13c: Gewitter beginnt von vorn
  kollision.letzterAufprall = null;
  if (!countdown) { ablauf.wechsle('rennen'); return; }
  setzeAuf(strecke.startS - CONFIG.grenze.wandHuelle.laenge / 2 - RA.schnauzeVorLinie);
  ablauf.wechsle('countdown');
}
// Neu starten (Pause, Zielbildschirm, R nach dem Ziel): gleich wie der laufende Lauf (im Spiel immer mit Countdown)
function neuStarten() { starten({ countdown: lauf.mitCountdown }); }
// Countdown: ein fester Schritt (Auto steht, keine Physik). Nach 3 Zahlen: GO, Auto frei, Zeit ab 0
// M7a: Pieps genau zu den Zahlen (beim ersten Schritt die 3, dann bei jeder neuen Zahl), GO-Ton mit GO.
// In der Pause laufen keine Schritte: nichts wird nachgeholt, nichts doppelt.
function countdownSchritt(dt) {
  const vorher = lauf.countdown;
  lauf.countdown += dt;
  if (lauf.countdown >= 3 * RA.zahlDauer - 1e-9) {
    rennen.zustand = 'laeuft';
    rennen.zeit = 0;
    lauf.go = RA.goDauer;
    ton.go();
    ablauf.wechsle('rennen');
  } else if (vorher === 0 || countdownNummer(lauf.countdown, 0) !== countdownNummer(vorher, 0)) {
    ton.countdown(); // (dieselbe Rechnung wie die Anzeige: Pieps im selben Schritt, in dem die Zahl erscheint)
  }
}
// Ein fester Schritt im Rennen (1/120 s): im Countdown zählt nur die Uhr, sonst Physik und Zeitmessung.
// Auch GO! und die Wartezeit bis zum Zielbildschirm laufen hier (genau auf 1/120 s, in der Pause eingefroren).
function rennSchritt(dt, e) {
  if (ablauf.zustand === 'countdown') { countdownSchritt(dt); aufnahme.schritt(rennen.zustand); return; }
  physikSchritt(dt, e); aufnahme.schritt(rennen.zustand); fahrtEreignisse(); // M15
  if (lauf.go > 0) lauf.go = Math.max(0, lauf.go - dt);
  // Ziel erreicht -> Zeit eintragen; nach rennablauf.zielSchirmNach Sekunden kommt der Zielbildschirm
  if (rennen.zustand === 'ziel') {
    if (!lauf.zielErledigt) zielErreicht();
    if (lauf.geist && aufnahme.ausgerollt(physik.tempo)) geistFertig(); // M15
    if (ablauf.zustand === 'rennen') {
      lauf.zielWarte += dt;
      if (lauf.zielWarte >= RA.zielSchirmNach - 1e-9) ablauf.wechsle('ziel');
    }
  }
}
// Ziel erreicht (einmal pro Lauf): Zeit eintragen (Top 10), Vergleich zur Bestzeit vor diesem Lauf merken
function zielErreicht() {
  lauf.zielErledigt = true;
  const etappe = ETAPPEN[auswahl.etappe];
  const cps = checkpoints.map((_, n) => (rennen.zwischenzeiten[n] == null ? null : rennen.zwischenzeiten[n]));
  // M6: Fahrspur (Rennzeit alle 10 m) mit der Bestzeit speichern; jeder fertige Lauf ist auch der "letzte Lauf"
  const spur = vergleich.fertigeSpur(rennen.endZeit);
  // (M8a: Läufe im Vergleichsprofil ?auto=prototyp tragen die Id "prototyp", sonst die Id des Autos wie bisher)
  const eintrag = {
    zeit: rennen.endZeit, cps, auto: laufAuto(),
    aufpralle: stat.aufpralle, resets: statResets(), hoechstTempo: stat.hoechstTempo, spur, tageszeit: tageszeit.zeit, wetter: wetter.eintrag, // (M13a, M13c)
  };
  const geistVorher = geistVerlust.nr, probe = rallyF && rallyF.aktiv ? rallyF.probe : !!PROBE_SCHADEN; /* (M14: auch ?schaden=...) */ // M13d: Proberally (?rallyprobe=1) schreibt nichts
  const erg = probe ? { platz: 0, bisher: null, anzahl: 0, gespeichert: true, datum: null, gesamtPlatz: 0, gesamtBisher: null } : speichereBestzeit(etappe.id, eintrag);
  if (!probe) speichereLetztenLauf(etappe.id, { zeit: rennen.endZeit, cps, spur });
  // M15: der Geist dazu entsteht, sobald das Auto ausgerollt ist (geistFertig); Bestzeit und letzter Lauf sind da schon gespeichert
  if (!probe && aufnahme.an && aufnahme.laeuft && AUTOS.some((a) => a.id === eintrag.auto)) lauf.geist = { spur, kopf: { strecke: STRECKE.id, etappe: etappe.id, auto: eintrag.auto, lack: auto.lackName, name: profil.name, land: profil.land, nass: wetter.nass ? 1 : 0, tag: tageszeit.zeit, datum: new Date().toISOString(), zeit: rennen.endZeit, fahrt: Math.round(aufnahme.zielZeit * 1000) / 1000, cps } };
  lauf.ergebnis = {
    ...eintrag, platz: erg.platz, anzahl: erg.anzahl, bisher: erg.bisher, gespeichert: erg.gespeichert,
    neueBest: !!erg.bisher && hundertstel(eintrag.zeit) < hundertstel(erg.bisher.zeit), // nur echte Verbesserung (dieses Autos)
    // M8h: Gesamtwertung (alle Autos): Platz 1-3 (0 = nicht drin), gesamtbeste Zeit vor dem Lauf, Rekord = echt schneller
    gesamtPlatz: erg.gesamtPlatz, gesamtBisher: erg.gesamtBisher,
    gesamtRekord: !!erg.gesamtBisher && hundertstel(eintrag.zeit) < hundertstel(erg.gesamtBisher.zeit),
    geistHinweis: geistVerlust.nr !== geistVorher ? 'geist.verdraengt' : null, // M15
  };
  lauf.markiert = erg.platz > 0 ? { etappe: etappe.id, datum: erg.datum, auto: eintrag.auto } : null; // (M8h: mit Auto)
  // M10c: Sprünge (nur Strecken mit Sprungzonen; Alpen: kein Eintrag, Zielbildschirm wie bisher) und Sprungrekord der Etappe
  if (strecke.sprungZonen.length && !probe) {
    const r = speichereSprungRekord(STRECKE.etappe, stat.weitester, eintrag.auto);
    lauf.ergebnis.spruenge = { anzahl: stat.spruenge, weitester: stat.weitester, hoechster: stat.hoechster, laengste: stat.laengste,
      rekord: r.neu && !!r.bisher, ersterRekord: r.neu && !r.bisher, rekordBisher: r.bisher ? r.bisher.weite : null };
  }
  // M11c: Gefahren im Skigebiet (nur Strecken mit Absturzkanten oder querenden Skifahrern; sonst kein Eintrag, Zielbildschirm wie bisher)
  if (welt.absturz || welt.schlucht || querungen.an || tiere.an) lauf.ergebnis.gefahren = { abstuerze: stat.abstuerze, skifahrer: stat.skifahrer, strafzeit: stat.strafzeit, tiere: tiere.an };
  if (rallyF && rallyF.aktiv) rallyF.imZiel(rennen.endZeit); // M13d: sofort speichern
  ton.fanfare(false); // M7a: kurze Fanfare beim Überfahren der Ziellinie (neue Bestzeit: die lange zum Zielbildschirm)
  if (ablauf.zustand === 'rennen') spielTick('ziel'); // M9a.1
}
// M15: die fertige Fahrt als Geist ablegen (einmal je Lauf): wenn das Auto ausgerollt ist, spätestens beim Neustart, im Hauptmenü oder wenn die Seite zugeht
const geistMessung = { ms: 0, zeichen: 0 }; // (Tests)
function geistFertig() {
  const L = lauf.geist; if (!L) return; lauf.geist = null; const t0 = performance.now(), g = GS.machGeist(L.kopf, aufnahme, L.spur), r = GS.trageEin(g);
  geistMessung.ms = performance.now() - t0; geistMessung.zeichen = JSON.stringify(g).length;
  if (!r.gespeichert && lauf.ergebnis) { lauf.ergebnis.geistHinweis = 'geist.voll'; menue.neuZeichnen(); }
}
window.addEventListener('pagehide', () => geistFertig());
// Ereignisse der Fahrt für die Wiederholung merken: Landung und jeder neue Schaden (nach jedem Rechenschritt, meistens nichts zu tun)
const FE = { schaden: -1, landung: 0, treffer: 0 };
function fahrtEreignisse() {
  if (!aufnahme.laeuft || !aufnahme.an) { FE.schaden = -1; return; }
  if (FE.schaden < 0) { FE.schaden = schaden.nr; FE.landung = flug.ereignis.landung; FE.treffer = schaden.treffer; FE.anfang = schaden.stand(); return; }
  if (FE.schaden !== schaden.nr) { const L = schaden.letzter, neu = schaden.treffer !== FE.treffer; FE.schaden = schaden.nr; FE.treffer = schaden.treffer; aufnahme.ereignis({ art: 'schaden', z: schaden.stand(), neuAb: neu ? L.neuAb : 0, scheibe: neu && L.art === 'aufprall' ? Math.max(L.vorne, L.links, L.rechts, L.hinten) : 0 }); }
  if (FE.landung !== flug.ereignis.landung) { const L = flug.letzteLandung; FE.landung = flug.ereignis.landung; aufnahme.ereignis({ art: 'landung', haerte: L.haerte, klasse: L.klasse }); }
}

// --- Wiederholung (M15): Die Aufzeichnung wird in Fahrphysik, Getriebe und Flug eingetragen, alles andere (Auto, Staub, Ton, Kameras) läuft wie beim Fahren.
// Die Zeitmessung läuft nicht, danach steht alles wieder genau wie im Zielbildschirm. Die Bildregie steht in js/wiederholung.js
const wieder = baueWiederholung({
  strecke, kamera, boden: bodenHoehe, fels: (x, z) => welt.felsHoehe(x, z), halb: (s) => netz.halbBei(s), frei: (x, z, r) => kollision.frei(x, z, r),
  wasser: (x, z) => (welt.wasser.an ? wasserTiefe(welt.wasser, x, z, bodenHoehe(x, z)) : -1), baeume: () => [...deko.nadelbaeume, ...(pflanzen.laubbaeume || [])], bauten: () => [...leben.belegt, ...(startZiel.belegt || [])],
  dinge: () => [...(pflanzen.steine || []), ...(pflanzen.felsen || []), ...(pflanzen.staemme || [])].map((h) => ({ x: h.x, z: h.z, y: h.y, h: h.h || 1.4, r: (h.b || 1.6) / 2 })).concat(kuehe.hindernisse.map((h) => ({ x: h.x, z: h.z, r: h.r, h: 1.7 }))),
  netze: () => [...strassenrand.meshes, ...(absperrungen.meshes || []), ...startZiel.meshes, ...leben.meshes, ...fangnetze.meshes, ...(skigebietDeko.meshes || []), ...seilbahn.meshes, absturzOptik.stangenMesh, absturzOptik.tafelMesh, ...schluchtOptik.meshes, ...tunnelOptik.meshes, ...dorf.meshes, ...sierraKulisse.meshes, ...checkpoints.meshes, ...skipiste.meshes, felsgruppen.mesh, ...(eisseen.meshes || [])],
});
const WE = { gas: 0, bremse: 0, lenkung: 0, handbremse: false }, WO = {}, wq = {}; let wiederVorher = null, wiederNr = 0, wiederLeser = null, wiederLaut = 1, wiederStrafe = 0, wiederUhr = 0, wiederSchnitt = -1, wiederVV = 0, wiederAlt = -1;
const wiederKameras = () => ['tv', ...KAMERA_MODI.filter((k) => k !== 'cockpit' || auto.innenraum)];
const zahlenVon = (o) => Object.fromEntries(Object.entries(o).filter(([, w]) => typeof w !== 'object' && typeof w !== 'function'));
function wiederStart() {
  if (ablauf.zustand !== 'ziel' || !aufnahme.brauchbar) return; geistFertig(); aufnahme.ende(); geist.waehle(null); const L = flug.letzteLandung;
  wiederVorher = { physik: zahlenVon(physik), getriebe: zahlenVon(getriebe), flug: zahlenVon(flug), landung: { ...L }, licht: { ...lichtEin }, ton: { ...tonEingabe }, untergrund, s: rennen.letztesS, dreck: { ...dreck }, schaden: schaden.stand(), schadenAn: schaden.an, kamera: kams.modus, hell: umgebungslicht.intensity };
  schaden.setze(FE.anfang || null, false); schadenFlug.leeren(); dreck.menge = 0; dreck.hoch = false; wand.strafeAus(); querungen.zuruecksetzen(); tiere.zuruecksetzen(); sierraKulisse.zuruecksetzen(); staub.leeren(); gischt.leeren(); federung.reset();
  if (tageszeit.zeit === 'nacht') umgebungslicht.intensity *= CONFIG.wiederholung.nachtHell;
  wiederNr = 0; wiederStrafe = 0; wiederUhr = 0; wiederSchnitt = -1; wiederAlt = -1; wiederLeser = baueLeser({ reihen: aufnahme.reihen, n: aufnahme.n, takt: aufnahme.takt }); wieder.wahl = 'tv'; wieder.start(wiederLeser, Math.min(wiederLeser.dauer, aufnahme.zielZeit + CONFIG.wiederholung.ausrollen)); ablauf.wechsle('wiederholung');
}
function wiederEnde() {
  if (!wieder.an) return; const V = wiederVorher; wieder.stopp(); wiederLeser = null; Object.assign(physik, V.physik); Object.assign(getriebe, V.getriebe); Object.assign(lichtEin, V.licht); Object.assign(tonEingabe, V.ton); Object.assign(dreck, V.dreck); Object.assign(flug.letzteLandung, V.landung); untergrund = V.untergrund; rennen.letztesS = V.s;
  umgebungslicht.intensity = V.hell; schaden.setze(V.schaden, V.schadenAn); schadenFlug.leeren(); staub.leeren(); gischt.leeren(); schadenBild.treffer = 0; schadenBild.wartet = false; schadenHud.seit = 99; wiederVorher = null; kams.setze(V.kamera, false); kamera.fov = CONFIG.kamera.sichtfeld; kamera.updateProjectionMatrix(); kameraSofort(); ablauf.wechsle('ziel');
}
function wiederPausieren() { if (ablauf.zustand === 'wiederholung') { ablauf.wechsle('wiederPause'); ton.pauseTon(true); } }
// Nächste Kamera (oder eine bestimmte): Fernsehen, HECK, VOGEL, HAUBE, COCKPIT
function wiederKamera(k) { const l = wiederKameras(); wieder.wahl = k || l[(l.indexOf(wieder.wahl) + 1) % l.length]; wiederSchnitt = -1; menue.neuZeichnen(); }
// Ein Bild: Zeit weiter, Zustand eintragen, Ereignisse auslösen. Ergebnis: vergangene Zeit in der Welt
function wiederBild(dt) {
  const d = wieder.weiter(dt), zeit = wieder.zeit, o = wiederLeser.bei(zeit, WO), si = Math.sin(o.w), co = Math.cos(o.w), p = physik; wiederUhr += dt; if (wieder.fertig) { wiederEnde(); return 0; }
  p.x = o.x; p.z = o.z; p.richtung = Math.atan2(si, co); p.vx = o.vx; p.vz = o.vz; p.vVor = o.vx * si + o.vz * co; p.vSeit = o.vx * co - o.vz * si; p.lenkwinkel = o.lenk; p.driftWinkel = o.tempo > 2 ? Math.atan2(p.vSeit, Math.abs(p.vVor)) * 180 / Math.PI : 0;
  if (d > 0) { const k = 1 - Math.exp(-14 * d), ein = wiederAlt < 0; p.beschlVor += ((ein ? 0 : begrenze((p.vVor - wiederVV) / d, -20, 20)) - p.beschlVor) * k; p.beschlSeit += ((ein ? 0 : begrenze(((o.vx - wiederVxAlt.x) * co - (o.vz - wiederVxAlt.z) * si) / d, -20, 20)) - p.beschlSeit) * k; }
  wiederVV = p.vVor; wiederVxAlt.x = o.vx; wiederVxAlt.z = o.vz; const g = getriebe, luft = (o.bits & FBIT.luft) !== 0; g.gang = o.gang; g.schaltet = (o.bits & FBIT.schaltet) !== 0; g.zielGang = o.gang; g.drehzahl = o.dz; g.ladedruck = o.lade;
  if (g.schaltet) { const G = wiederLeser.fahrt.reihen.gang; for (let i = o.stelle; i < Math.min(wiederLeser.fahrt.n, o.stelle + 14); i++) if (G[i] !== o.gang) { g.zielGang = G[i]; break; } }
  if (luft && !flug.inLuft) flug.ereignis.abheben++; if (!luft && flug.inLuft) flug.ereignis.landung++; flug.inLuft = luft; flug.y = o.y; flug.nick = o.nx; flug.ueberBoden = luft ? Math.max(0, o.y - bodenHoehe(o.x, o.z)) : 0;
  const hand = (o.bits & FBIT.hand) !== 0; WE.gas = lichtEin.gas = tonEingabe.gas = o.gang < 0 ? 0 : o.gas; WE.handbremse = lichtEin.handbremse = tonEingabe.handbremse = hand; WE.bremse = lichtEin.bremse = tonEingabe.bremse = !hand && o.bits & FBIT.bremse ? 1 : 0;
  untergrund = welt.bodenBei(o.x, o.z).art; strecke.abfrage(o.x, o.z, wq); rennen.letztesS = wq.s;
  if (querungen.an) { const n = querungen.schritt(zeit, wq.s, wq.abstand, o.tempo, o.x, o.z, si, co, CONFIG.kollision.autoLaenge, CONFIG.kollision.autoBreite, luft); if (n) ton.skifahrerTreffer(); }
  if (tiere.an) { const h = tiere.schritt(zeit, wq.s, o.tempo, o.x, o.z, si, co, CONFIG.kollision.autoLaenge, CONFIG.kollision.autoBreite, luft); if (h) { ton.laut(h.art === 'hirte' ? 'leute' : h.art, h.x, h.z, 1, 1.15); ton.skifahrerTreffer(); } } // M16b
  for (const E = aufnahme.ereignisse; wiederNr < E.length && E[wiederNr].t <= zeit; wiederNr++) {
    const x = E[wiederNr];
    if (x.art === 'stoss') { if (x.wucht > tonInfo.wucht) { tonInfo.wucht = x.wucht; tonInfo.art = x.stoff; } if (x.wucht > 4) wolken().stoss(o.x, bodenHoehe(o.x, o.z), o.z, Math.round(Math.min(10, x.wucht)), 0.3 + Math.min(0.7, x.wucht / 20), untergrund); kams.stoss(Math.min(1, x.wucht / CONFIG.kamera.modi.haube.ruckWucht)); }
    else if (x.art === 'schaden') { schaden.setze(x.z, false); if (x.scheibe > 0.35) ton.schadenTon('scheibe', 0.4 + 0.6 * x.scheibe); if (x.neuAb) { schadenZeigen(0, true); ton.schadenTon('teil', 0.8, 0.12); schadenFlug.wirf(x.neuAb, autoSchaden, auto, p.vx, p.vz); } }
    else if (x.art === 'landung') { flug.letzteLandung.haerte = x.haerte; flug.letzteLandung.klasse = x.klasse; } else if (x.art === 'strafe') wiederStrafe += x.s;
    else if (x.art === 'platsch') { ton.platsch(1); staub.spritzer(o.x, x.y, o.z, CONFIG.wasser.bad.spritzer, 1); } else if (x.art === 'absturz') ton.absturzTon();
  }
  wiederAlt = zeit; return d;
}
const wiederVxAlt = { x: 0, z: 0 };
// Nach dem Zeichnen des Autos: Drehzahl kommt fertig aus der Aufzeichnung; beim Absturz fällt es wie aufgezeichnet
function wiederNachher() { sk.frei = 0; const P = auto.objekt.position; if (P.y - WO.y > 0.35) { P.y = WO.y; auto.objekt.rotation.x = -WO.nx; } }
function wiederKameraBild(dt) {
  const art = wieder.art, hart = wiederSchnitt !== wieder.schnitt || wiederAlt === 0, P = auto.objekt.position;
  if (hart) { wiederSchnitt = wieder.schnitt; if (art !== 'tv') { kams.setze(art, false); kam.yaw = physik.richtung; kameraZiel(); kam.pos.copy(kam.ziel); kams.sofort(); } else kams.setze('heck', false); }
  if (art !== 'tv') { if (hart) { kamera.fov = CONFIG.kamera.sichtfeld; kamera.updateProjectionMatrix(); } kameraFuehren(dt); wiederLaut = 1; return; }
  ruckSetzen(0); auto.cockpitSicht(false); staub.abstand(0); gischt.abstand(0); schadenFlug.innen = false; schadenFlug.rauch.abstand(0); wieder.kamera(dt, P.x, P.y, P.z, physik.vx, physik.vz, hart); const T = CONFIG.wiederholung.ton;
  kam.pos.copy(kamera.position); kam.yaw = Math.atan2(P.x - kam.pos.x, P.z - kam.pos.z); welt.himmel.position.copy(kamera.position); const f = begrenze((wieder.abstand - T.nah) / (T.fern - T.nah), 0, 1); wiederLaut = 1 + (T.leise - 1) * Math.sqrt(f);
}
// Einblendung: Zeit und kleiner Schriftzug, am Anfang kurz die Tasten
function wiederZeit(c) {
  const zeit = wieder.zeit >= aufnahme.zielZeit ? rennen.endZeit : wieder.zeit + wiederStrafe, s = t('wieder.titel'), b = textBreite(s) + 18; c.fillStyle = 'rgba(14, 20, 28, 0.72)'; c.fillRect(6, 6, b, 12); if (Math.floor(wiederUhr * 1.4) % 2 === 0) { c.fillStyle = '#ff3c30'; c.fillRect(11, 9, 5, 5); c.fillRect(10, 10, 7, 3); c.fillRect(12, 8, 3, 7); } pixelText(c, s, 20, 8, 1, '#ffffff');
  const z = formatZeit(zeit); c.fillStyle = 'rgba(14, 20, 28, 0.72)'; c.fillRect(6, 19, textBreite(z) + 10, 12); pixelText(c, z, 11, 21, 1, CONFIG.menue.farbeTitel);
  const H0 = CONFIG.wiederholung.hinweis; if (ablauf.zustand === 'wiederholung' && wiederUhr < H0) { const x = touch.an ? t('wieder.hinweisTouch') : t('wieder.hinweis', { kamera: pad.da && menue.letzteEingabe === 'gamepad' ? knopfName(einstellungen.kameraKnopf) : tastenName(einstellungen.tasten.kamera[0]), pause: pad.da && menue.letzteEingabe === 'gamepad' ? knopfName(CONFIG.menue.gamepad.bestaetigen) : tastenName('Escape') }), w = textBreite(x) + 12; c.globalAlpha = Math.min(1, (H0 - wiederUhr) * 2); c.fillStyle = 'rgba(14, 20, 28, 0.72)'; c.fillRect(160 - w / 2, 164, w, 12); pixelText(c, x, 160, 166, 1, CONFIG.menue.farbeText, 'mitte'); c.globalAlpha = 1; }
}

// Pause aus dem Rennen oder dem Countdown (nicht im Zielbildschirm); Weiter geht dorthin zurück
function pausieren() {
  if (!ablauf.ist('rennen', 'countdown')) return;
  lauf.pauseVon = ablauf.zustand;
  ablauf.wechsle('pause');
  ton.pauseTon(true); // M7a: kurzer tiefer Ton (ein laufender Countdown-Pieps hört auf)
}
function weiter() {
  if (ablauf.zustand !== 'pause') return;
  ablauf.wechsle(lauf.pauseVon);
  ton.pauseTon(false); // M7a: kurzer hoher Ton
}
function zumMenue() {
  ton.entsperren(); // M7a: erster Tastendruck / Klick auf dem Titel: jetzt darf es Ton geben
  if (einstellungen.vollbild) vollbild(true); // gespeichertes Vollbild (geht nur nach einem Tastendruck)
  ablauf.wechsle('menue', erststartNoetig() ? seiten.erststart() : null); // M13f: beim allerersten Mal zuerst Name, Land, Look
}
function zumHauptmenue() {
  neustart(); lampen.standard();
  demoStarten();
  ablauf.wechsle('menue');
}
function zumTitel() { ablauf.wechsle('titel'); }
// Vollbild an/aus. ausMenue: aus den Einstellungen (klappt es nicht, steht dort wieder AUS)
function vollbild(an, ausMenue = false) {
  const nein = () => { if (ausMenue && !document.fullscreenElement) setze('vollbild', false); };
  try {
    if (an && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        // Chrome/Edge: Esc geht im Vollbild ans Spiel (Pause); lange halten verlässt das Vollbild
        if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {});
      }).catch(nein);
    } else if (!an && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch { nein(); /* Browser kann kein Vollbild */ }
}
const seiten = baueSeiten({
  menue, zumMenue, tageszeit,
  // M13a: ZUFALL würfelt bei jedem STARTEN aus dem Menü; Neustart (Pause, Zielbildschirm) behält die Zeit
  // (M13c: das Wetter genauso)
  starten: () => losfahren(() => { if (zeitWahl === 'zufall') tageszeit.setze(wuerfleZeit()); if (wetterWahl === 'zufall') wetterSetzen(wuerfleWetter()); cockpitTacho.neu(); starten(); }), weiter, neustartEtappe: neuStarten, zumHauptmenue, zumTitel, paceNotes, vollbild,
  neuStarten, ergebnis: () => lauf.ergebnis, markiert: () => lauf.markiert,
  autoWechseln: (id, lack) => autoWechseln(id, lack), autoWahl: () => autoWahl, autoModell: () => auto, // M8c: Garage
  aufheulen: () => aufheulenStarten(), // M8e: Motor kurz aufheulen (true = läuft, statt des Bestätigungstons)
  vollbildGeht: () => !!(document.fullscreenEnabled && document.documentElement.requestFullscreen), // M9a (iPhone: nein)
  rallySeiten: () => rallyF.seiten, // M13d
  wiederholung: { geht: () => aufnahme.brauchbar, los: () => wiederStart(), weiter: () => { ablauf.wechsle('wiederholung'); ton.pauseTon(false); }, beenden: () => wiederEnde(), kameras: () => wiederKameras(), wahl: () => wieder.wahl, kamera: (k) => wiederKamera(k) }, // M15
  dateiErlaubt: () => ablauf.ist('titel', 'menue') && !menue.gesperrt, // M15: Geister laden nur im Menü
});
// M13d: Rally. Zeit, Wetter, Auto und Batterie stellt sie nur für sich ein, die gemerkte Wahl der einzelnen Etappe bleibt
rallyF = baueRallyFahrt({
  ablauf, menue, seiten, starten: () => { cockpitTacho.neu(); starten(); }, losfahren: (f) => losfahren(f), weiter, zumHauptmenue, autoWechseln: (...a) => autoWechseln(...a),
  auto: () => ({ auto: autoWahl.modell, lack: auto.lackName }), autoModell: () => auto, batterie: () => einstellungen.batterie, ergebnis: () => lauf.ergebnis,
  setzeUmwelt: (zeit, w) => { tageszeit.setze(zeit); wetterSetzen(w); },
  normaleUmwelt: () => { tageszeit.setze(zeitWahl === 'zufall' ? wuerfleZeit() : zeitWahl || HEUTE); wetterSetzen(wetterWahl === 'zufall' ? wuerfleWetter() : wetterWahl); },
  schaden: () => schaden.stand(), probeSchaden: PROBE_SCHADEN, // M14
  dreck: () => ({ menge: dreck.menge, r: dreck.r, g: dreck.g, b: dreck.b, hoch: !!dreck.hoch }),
  tonFrei: () => ton.entsperren(), vollbild: () => { if (einstellungen.vollbild) vollbild(true); }, fanfare: (lang, ohnePublikum) => ton.fanfare(lang, ohnePublikum),
  // Probeschalter: Auto hinter die Ziellinie stellen, Zeit eintragen; der Zielbildschirm kommt danach wie nach einer echten Fahrt
  ueberspringen: (zeit, cps, kaputt = null) => {
    if (ablauf.zustand !== 'pause') return;
    if (kaputt) schaden.setze(kaputt, true); // M14
    setzeAuf(Math.min(strecke.laenge - 5, strecke.zielS + 6)); rennen.zustand = 'ziel'; rennen.zeit = rennen.endZeit = zeit; rennen.zwischenzeiten = cps; rennen.naechsterCp = checkpoints.length;
    const f = dreckFarben[CONFIG.wetter.boden[NASS_ART].schotter && STRECKE.id !== 'alpen' ? 'schotter' : 'wiesenweg'], n = wetter.regen ? CONFIG.wetter.dreck.dunkler : 1;
    dreck.r = f.r * n; dreck.g = f.g * n; dreck.b = f.b * n; dreck.menge = CONFIG.autoOptik.dreck.max; dreck.hoch = dreck.hoch || wetter.regen; auto.dreck(dreck);
    lauf.zielWarte = RA.zielSchirmNach - 1; ablauf.wechsle('rennen');
  },
});
// M9a: Touch-Knöpfe (nur auf Touch-Geräten oder mit TOUCH = AN). Ton: auf dem iPhone zählt erst das Loslassen
// eines Fingers als Geste, darum dort noch einmal fortsetzen (js/audio.js weckt beim Aufsetzen)
touch = baueTouch({ buehne, hudLeinwand, ablauf, menue, zumMenue, anpassen, rennenLaeuft: () => rennen.zustand === 'laeuft' });
anpassen(); // (jetzt mit Touch-Layout, falls an)
beiTouchWechsel(() => menue.neuZeichnen()); // (Titel: TIPPEN / TASTE DRÜCKEN)
window.addEventListener('touchend', () => ton.fortsetzen(), true);

// --- Aufheulen in der Garage (M8e): nach dem Bestätigen eines Autos dreht sein Motor kurz hoch (js/tonfahrt.js) ---
// Nur im Menü auf der Seite AUTO; Verlassen der Garage beendet es (der Ton blendet den Motor weich aus). Ein neues
// Bestätigen, während es noch läuft, beginnt neu bei der Drehzahl von gerade (kein Sprung). Ohne Ton (aus, noch gesperrt,
// Klänge noch nicht berechnet): false, dann kommt wie bisher der Bestätigungston.
let aufheulen = null;
function aufheulenStarten() {
  const A = CONFIG.garage.aufheulen;
  if (!A || !A.an || !ton.an || !ton.werk || ton.zustand !== 'running' || !ton.werk.aufbau.fertig) return false;
  if (!ablauf.ist('menue') || menue.seite !== seiten.auto) return false;
  const von = aufheulen ? aufheulen.zustand.drehzahl : CONFIG.getriebe.leerlauf;
  aufheulen = baueAufheulen(Getriebe, A, CONFIG.getriebe.leerlauf, CONFIG.audio.motor.hoechstDrehzahl, !!CONFIG.getriebe.turbo.an, von);
  return true;
}

// --- Autowechsel (M8c, Garage): nur im Menü, nie im Rennen, Countdown, in der Pause oder im Zielbildschirm ---
// id: Auto (rt4, delto, escorta, prototyp), lack: Lackierung (null = die gemerkte bzw. erste des Autos).
// Ein anderes Modell wird neu gebaut (das alte freigegeben), das Fahrprofil umgeschaltet, Getriebe, Federung und Dreck
// zurück, die Demo-Fahrt beginnt mit dem neuen Auto von vorn. Gemerkt in den Einstellungen. Ergebnis: true = gewechselt.
// merken = false (M13d, Rally): nur für diese Fahrt, die Wahl der Garage bleibt
function autoWechseln(id, lack = null, merken = true) {
  if (ablauf.ist('rennen', 'countdown', 'pause', 'ziel')) return false;
  const w = autoZuordnung(id);
  const lackName = lack ?? lackFuer(w.modell);
  const modellNeu = w.modell !== auto.modell.id;
  if (modellNeu) {
    const v = vorschauModelle.get(w.modell); // (M8d: die Vorschau dieses Autos wird nicht mehr gebraucht)
    if (v) { v.dispose(); vorschauModelle.delete(w.modell); }
    autoSchaden.dispose(); schadenFlug.leeren(); auto.dispose();
    auto = baueAuto(w.modell, lackName, renderer.domElement.width);
    tageszeit.auto(); // M13a: Innenraum im Ton der Tageszeit
    szene.add(auto.objekt);
    masseSetzen(auto.modell); autoSchaden = baueSchadenbild(auto); autoSchadenNr = -1; // (M14)
  } else if (lackName && lackName !== auto.lackName) auto.lackierung(lackName);
  const neu = modellNeu || w.profil !== aktivesProfil() || w.auto !== autoWahl.auto;
  autoWahl = w;
  auswahl.auto = Math.max(0, AUTOS.findIndex((a) => a.id === w.modell));
  if (neu) {
    waehleFahrprofil(w.profil);
    ton.motorNeu(); // M8d: Motorklang des neuen Autos (feste Teile und Motor-Puffer; der Motor ist im Menü aus)
    getriebe.reset();
    dreck.menge = 0;
    auto.dreck(dreck);
    federung.reset();
    if (ablauf.ist('titel', 'menue')) demoStarten(); else neustart(); // (Fahrphysik sauber auf den Start)
    referenzLaden(); // M8h: Live-Vergleich gegen die Bestzeit des neuen Autos (beim Start wird sie ohnehin neu geladen)
    if (fahrlabor && fahrlabor.alleZeigen) fahrlabor.alleZeigen();
  }
  // merken (das Auto der Adresse ?auto= nur, wenn im Menü gewählt; prototyp gibt es in der Garage nicht)
  if (merken && w.auto !== 'prototyp') setze('auto', w.auto);
  if (merken && einstellungen.lacke[w.modell] !== auto.lackName) { einstellungen.lacke[w.modell] = auto.lackName; setze('lacke', einstellungen.lacke); }
  menue.neuZeichnen();
  return true;
}
auswahl.auto = Math.max(0, AUTOS.findIndex((a) => a.id === autoWahl.modell));

ablauf.registriere('titel', { welt: 'demo', menue: true, abdunkeln: M.abdunkeln, betreten: () => menue.zeige(seiten.titel) });
ablauf.registriere('menue', { welt: 'demo', menue: true, abdunkeln: M.abdunkeln, betreten: (alt, seite) => menue.zeige(seite || seiten.haupt, false, seite ? 1 : -1) });
// (nach GO kommt 'rennen' mitten in der Spielschleife: dann nichts leeren, die Schritte laufen nahtlos weiter)
ablauf.registriere('rennen', { welt: 'rennen', hud: true, betreten: (alt) => { if (alt !== 'countdown') { eingabeLeeren(); akku = 0; } } });
ablauf.registriere('pause', { welt: null, hud: true, menue: true, abdunkeln: M.abdunkelnPause, betreten: () => menue.zeige(rallyF.aktiv ? rallyF.seiten.pause : seiten.pause, true) }); // (M13f: vorher war kein Menü zu sehen: nur einblenden)
// M13d: Rally-Seiten ausserhalb der Fahrt (Fahrplan, Vorschau ...), dahinter die Demo-Fahrt auf der nächsten Etappe
ablauf.registriere('rally', { welt: 'demo', menue: true, abdunkeln: M.abdunkeln, betreten: (alt, seite) => { if (alt !== 'menue') { neustart(); demoStarten(); } menue.zeige(seite); } });
// M5b: Countdown (Welt läuft, Auto gesperrt, HUD ohne Menü) und Zielbildschirm (Welt läuft weiter, abgedunkelt)
ablauf.registriere('countdown', { welt: 'rennen', hud: true, betreten: () => { eingabeLeeren(); akku = 0; } });
// M15: Wiederholung: die Welt läuft nach der Aufzeichnung, kein HUD ausser Zeit und Schriftzug; in ihrer Pause steht alles still
ablauf.registriere('wiederholung', { welt: 'wiederholung', betreten: () => { eingabeLeeren(); } });
ablauf.registriere('wiederPause', { welt: null, menue: true, betreten: () => menue.zeige(seiten.wiederPause, true) });
ablauf.registriere('ziel', {
  welt: 'rennen', hud: true, menue: true, abdunkeln: RA.abdunkeln,
  // M7a: lange Fanfare bei neuer Bestzeit (M8h: dieselbe beim Gesamtrekord)
  betreten: (alt) => {
    if (alt === 'wiederholung' || alt === 'wiederPause') { menue.zeige(seiten.ziel, true); return; } // (M15: zurück aus der Wiederholung, ohne Fanfare)
    if (rallyF.aktiv) { menue.zeige(rallyF.seiten.ziel, true); if (rallyF.etappensieg || (lauf.ergebnis && lauf.ergebnis.neueBest)) ton.fanfare(true); return; } // M13d
    menue.zeige(seiten.ziel, true); if (lauf.ergebnis && (lauf.ergebnis.neueBest || lauf.ergebnis.gesamtRekord)) ton.fanfare(true); },
});

// Einstellungen wirken sofort
beiAenderung((name, wert) => {
  // M8a: Schrift am Auto je Pixelgrösse. M10c.1: auch AUTO und die automatisch gewählte Stufe; Messung neu beginnen
  if (name === 'aufloesung' || name === 'aufloesungAuto' || name === 'autoStufe') {
    if (name !== 'autoStufe') autoAuf.test = null;
    aufloesungSetzen(); auto.detail(renderer.domElement.width); autoAuf.ruhig();
  }
  if (name === 'fps') debugAn = wert;
  if (name === 'schatten') schatten.setzeAn(wert); // M10b.2
  if (name === 'zeit') { zeitWahl = wert; if (wert !== 'zufall') tageszeit.setze(wert || HEUTE); cockpitTacho.neu(); } // M13a: sofort sichtbar
  if (name === 'wetter') { wetterWahl = wert; if (wert !== 'zufall') wetterSetzen(wert); } // M13c: sofort sichtbar
  if (name === 'vergleichMit') referenzLaden(); // M6: neue Referenz sofort (sonst beim nächsten Start)
  if (name === 'lautstaerke') ton.lautstaerke(wert); // M7a: sofort, weich
  if (name === 'signale') ton.signalLautstaerke(wert); // M7a.1: Regler SIGNALTÖNE, sofort
  if (name === 'musik') ton.musikLautstaerke(wert); // M7b: Regler MUSIK, sofort
  if (name === 'touch') touch.aktualisiere(); // M9a: Knöpfe sofort ein/aus
  // M11d: STANDARD-KAMERA in der Pause (oder im Rennen) gewählt: gilt sofort, ohne Übergang; im Menü ab dem nächsten Start
  if (name === 'kamera' && (ablauf.def.welt === 'rennen' || ablauf.zustand === 'pause')) { kams.setze(wert, false); auto.cockpitSicht(kams.imCockpit); } // (M12a.2: Innenraum in der Pause gleich mit)
  menue.neuZeichnen();
});
document.addEventListener('fullscreenchange', () => {
  if (rallyF.laedt) return; // M13d: das Neuladen zwischen zwei Etappen beendet das Vollbild, die Einstellung bleibt
  const an = !!document.fullscreenElement;
  if (an !== einstellungen.vollbild) setze('vollbild', an);
  if (!an) pausieren();
});
// Tastatur im Menü (im Rennen geht alles wie bisher an die Fahr-Eingabe)
setzeAbfangen((code, wiederholt) => {
  if (ablauf.zustand === 'wiederholung' && ['Space', 'Enter', 'NumpadEnter', 'Backspace'].includes(code)) { if (!wiederholt) wiederPausieren(); return true; } // M15
  return ablauf.def && ablauf.def.menue ? menue.taste(code, wiederholt) : false;
});
// Maus im Menü: Punkt im 320x180-Raster
function mausAnMenue(ev, art) {
  if (ablauf.zustand === 'wiederholung' && art === 'druecken' && ev.button === 0 && !touch.mausIgnorieren(ev) && !(ev.target && ev.target.closest && ev.target.closest('button, .touch'))) { wiederPausieren(); return; } // M15: Klick ins Bild = Pause
  if (!ablauf.def || !ablauf.def.menue) return;
  if (fahrlabor && ev.target && fahrlabor.panel.contains(ev.target)) return; // M8a: Klicks im Fahr-Labor gehören dem Panel
  if (touch.mausIgnorieren(ev)) return; // M9a: vom Browser nachgemachte Klicks nach einer Berührung, Maus auf einem Touch-Knopf
  if (art !== 'bewegen' && ev.button !== 0) return;
  const r = hudLeinwand.getBoundingClientRect();
  menue.maus((ev.clientX - r.left) / r.width * B, (ev.clientY - r.top) / r.height * H, art);
}
window.addEventListener('touchstart', (ev) => { if (ablauf.zustand === 'wiederholung' && [...ev.changedTouches].some((f) => !touch.probe(f.clientX, f.clientY, true).el)) wiederPausieren(); }, { passive: true }); // M15: neben die Knöpfe tippen = Pause
window.addEventListener('mousemove', (ev) => mausAnMenue(ev, 'bewegen'));
window.addEventListener('mousedown', (ev) => mausAnMenue(ev, 'druecken'));
window.addEventListener('mouseup', (ev) => mausAnMenue(ev, 'loslassen'));
window.addEventListener('wheel', (ev) => { if (ablauf.def && ablauf.def.menue && ev.deltaY) menue.maus(0, 0, 'rad', ev.deltaY); }, { passive: true });
// Fenster verlässt den Fokus oder Tab wird gewechselt: automatisch Pause
window.addEventListener('blur', () => { pausieren(); wiederPausieren(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausieren(); wiederPausieren(); } });

// M13f: Losfahren (LOS! und START der Rally-Etappe): die Zielflagge wischt übers Bild, dahinter beginnt der Countdown. Bis dahin nimmt das Menü nichts mehr an
const flagge = baueFlagge(buehne);
function losfahren(f) { if (flagge.los(() => { menue.gesperrt = false; f(); })) menue.gesperrt = true; }

let sicht = 0, dunkel = 0; // Menü sichtbar (0..1), Abdunkeln der Szene (0..1)
// M8c: Garage (Menüseite AUTO): zweite kleine Szene im selben Renderer, gezeichnet nur, solange die Seite zu sehen ist
const garage = baueGarage(renderer);
const szeneInfo = { calls: 0, dreiecke: 0 }; // Zeichenaufrufe der Spielszene im letzten Bild (ohne Garage)
// M13e: 3D-Bühnen der Rally (Service-Park, Zielrampe): eine Menüseite mit baueBuehne() zeigt sie auf dem ganzen Bild anstelle der Welt.
// Bühne = { szene, kamera, schritt(dt), dispose() }: gebaut, wenn die Seite aufgeht, freigegeben, wenn sie weg ist. Dazwischen Schwarzblende
let buehneSeite = null, buehneSchwarz = false;
function buehneWaehlen(def) {
  const soll = def.menue && menue.seite && menue.seite.baueBuehne ? menue.seite : null, k = def.menue ? menue.blende : 1;
  if (soll || buehneSeite) buehneSchwarz = true; else if (k >= 1) buehneSchwarz = false;
  if (soll !== buehneSeite && k >= 0.5) {
    if (buehneSeite) { buehneSeite.buehne.dispose(); buehneSeite.buehne = null; }
    if (soll) { soll.buehne = soll.baueBuehne(renderer.domElement.width); menue.neuZeichnen(); }
    buehneSeite = soll;
  }
  return !!buehneSeite;
}
function buehnenBild(dt) {
  const b = buehneSeite.buehne; b.schritt(dt); renderer.render(b.szene, b.kamera);
  szeneInfo.calls = renderer.info.render.calls; szeneInfo.dreiecke = renderer.info.render.triangles;
}
// M13e: Seite PROFIL: der gewählte Look auf der Drehscheibe (gebaut beim ersten Öffnen)
// M13f: jede Menüseite mit bild3d = { art: 'auto' | 'look', rahmen } bekommt ihr 3D-Bild in den Rahmen (Garage, Einzeletappe, Rally, Profil)
let lookVorschau = null;
const bild3d = (seite) => { const b = seite && ablauf.def && ablauf.def.menue && sicht > 0 && menue.deckung > 0 ? seite.bild3d : null; return b && b.rahmen ? b : null; };
function look3d(dt, look, x, y, b, h) {
  if (!lookVorschau) lookVorschau = baueLookVorschau(renderer);
  lookVorschau.zeichne(dt, look, x, y, b, h);
}
function auto3d(dt, id, lack, x, y, b, h) { const a = vorschauAuto(id, lack); a.batterie(lampen.montiert()); garage.zeichne(dt, a, x, y, b, h); } // (M13b: mit Lampenbatterie)
// 3D-Bild v einer Seite zeichnen, um vx Pixel verschoben (die Seite gleitet). neu = die offene Seite, sonst die, die gerade hinausgleitet (zeigt weiter, was sie zeigte)
function zeichne3d(dt, v, vx, neu) {
  const r = v.rahmen, f = renderer.domElement.width / B;
  if (neu) { if (v.art === 'look') v.zuletztId = v.look(); else { v.zuletztId = v.vorschauId(); v.zuletztLack = v.lack(); } }
  if (r.x + vx >= B || r.x + r.b + vx <= 0 || v.zuletztId === undefined) return;
  const x = Math.round((r.x + vx) * f), y = Math.round((H - r.y - r.h) * f), b = Math.round(r.b * f), h = Math.round(r.h * f);
  if (v.art === 'look') look3d(neu ? dt : 0, v.zuletztId, x, y, b, h); else auto3d(neu ? dt : 0, v.zuletztId, v.zuletztLack, x, y, b, h);
}
// im HUD ein Loch über einem 3D-Bild im Menü, so weit wie die Seite zu sehen ist
function loch(r, vx) {
  hudCtx.globalCompositeOperation = 'destination-out'; hudCtx.globalAlpha = Math.min(1, sicht * menue.deckung);
  hudCtx.fillRect(r.x + vx, r.y, r.b, r.h); hudCtx.globalAlpha = 1; hudCtx.globalCompositeOperation = 'source-over';
}
// M8d: Vorschau-Modelle für Autos, die in der Garage nur markiert (noch nicht bestätigt) sind: erst beim Markieren
// gebaut (mit der gemerkten Lackierung), nicht in der Spielszene, freigegeben, sobald die Garage zu ist
const vorschauModelle = new Map();
// (M13f: lack = feste Lackierung, z. B. das Auto der laufenden Rally; null = die gemerkte)
function vorschauAuto(id, lack = null) {
  if (id === auto.modell.id && (!lack || lack === auto.lackName)) return auto;
  const k = lack ? `${id}|${lack}` : id;
  let v = vorschauModelle.get(k);
  if (!v) { v = baueAuto(id, lack || lackFuer(id), renderer.domElement.width); vorschauModelle.set(k, v); }
  return v;
}
function vorschauFreigeben() {
  for (const v of vorschauModelle.values()) v.dispose();
  vorschauModelle.clear();
}
// M8g: Tacho-Vorschau in der Garage: eigener Tacho-Satz (nur der Drehzahlmesser) auf der HUD-Leinwand, über dem Menü.
// Zeigt das markierte Auto im Stil der Einstellung TACHO; Nadel auf Leerlauf, Gang N, beim Aufheulen (nur das gewählte
// Auto heult auf) folgt sie dessen Drehzahl, das Schaltlicht blitzt kurz mit (garage.tacho.lichtAb der Spitze = an).
const TEXT_FARBEN = { weiss: '#f4f4ee', gelb: '#ffd23c', rot: '#ff4a3a' };
const garageTacho = baueTachos(hudCtx, (tx, x, y, g = 1, f = 'weiss', a = 'links', sch) => pixelText(hudCtx, tx, x, y, g, TEXT_FARBEN[f] || f, a, sch));
const garageWerte = { ladedruck: 0, gas: 0, schaltet: false, lichtDrehzahl: 0 };
// Kombi-Instrument im Armaturenbrett (Cockpit; M12a, seit M12a.1 mit drei Zeiger-Uhren und Motorlampe): dieselbe Zeichnung wie der
// HUD-Tacho (js/tacho.js), auf eine eigene kleine Leinwand (CONFIG.innenraum.kombi), als Textur auf die Instrumenten-Fläche des
// Innenraums. Bei 320x180 ist ein Leinwand-Pixel genau ein Bildpunkt. Neu gemalt nur im Cockpit, nur bei sichtbarer Änderung (Zahl,
// Gang, Nadel um etwa ein Pixel, Lampe) und höchstens alle tachoTakt Sekunden.
const cockpitTacho = (() => {
  const t = CONFIG.hud.tacho, W = CONFIG.kollision.wandStrafe;
  let KI = CONFIG.innenraum.kombi; // (M12b: je Auto, setze())
  const leinwand = document.createElement('canvas');
  leinwand.width = KI.breite; leinwand.height = KI.hoehe;
  const ctx = leinwand.getContext('2d');
  const textur = new THREE.CanvasTexture(leinwand);
  textur.colorSpace = THREE.SRGBColorSpace; textur.magFilter = THREE.NearestFilter; textur.minFilter = THREE.NearestFilter; textur.generateMipmaps = false;
  const tachos = baueTachos(ctx, (tx, x, y, g = 1, f = 'weiss', a = 'links', sch) => pixelText(ctx, tx, x, y, g, TEXT_FARBEN[f] || f, a, sch));
  tachos.setzeKombi(KI);
  const werte = { ladedruck: 0, gas: 0, schaltet: false, motorWarnung: false, motorStrafeSeit: 0, turboAn: false };
  const z = { seit: 1, zahl: -1, nt: -1, nd: -1, gang: '', schaltet: null, warn: null, lade: -1, gemalt: 0, aufrufe: 0 };
  return {
    leinwand, textur, tachos, z,
    malen(dt) {
      z.aufrufe++;
      z.seit += dt;
      const C = CONFIG.kamera.modi.cockpit;
      if (z.seit < C.tachoTakt) return false;
      const a = tachos.anzeige, kmh = physik.tempo * 3.6, dz = anzeigeDrehzahl();
      const kt = 1 - Math.exp(-t.tempoNadelFolgen * z.seit), kd = 1 - Math.exp(-t.drehzahlNadelFolgen * z.seit);
      // (Nadelspitze: etwa 1 Pixel je 1.7 km/h bzw. 80 U/min; die Zahl unten im Tempo-Tachos je 1 km/h)
      const zahl = Math.round(kmh), nt = Math.round((a.kmh + (kmh - a.kmh) * kt) / 1.7), nd = Math.round((a.drehzahl + (dz - a.drehzahl) * kd) / 80);
      werte.ladedruck = anzeigeLadedruck(); werte.gas = tonEingabe.gas; werte.schaltet = getriebe.schaltet; werte.turboAn = !!CONFIG.getriebe.turbo.an;
      werte.motorWarnung = wand.strafeRest > 0; werte.motorStrafeSeit = wand.strafeSeit;
      const warn = !werte.motorWarnung ? 0 : (wand.strafeSeit % W.blinken) < W.blinken * W.blinkenAn ? 2 : 1; // (Lampe: aus, dunkle oder helle Phase)
      const lade = Math.round((a.lade + (tachos.ladeZiel(werte) - a.lade) * (1 - Math.exp(-10 * z.seit))) * 30), gang = getriebe.anzeige;
      // (Schaltlicht blinkt: im Bereich ab dem Schaltpunkt jedes Mal malen)
      const S = tachos.licht, licht = S && a.drehzahl >= S.blinken;
      if (zahl === z.zahl && nt === z.nt && nd === z.nd && gang === z.gang && werte.schaltet === z.schaltet && warn === z.warn && lade === z.lade && !licht) return false;
      z.zahl = zahl; z.nt = nt; z.nd = nd; z.gang = gang; z.schaltet = werte.schaltet; z.warn = warn; z.lade = lade;
      tachos.setzeEinheit(einstellungen.einheit); tachos.setzeModus(einstellungen.tacho); tachos.setzeSkala(aktivesProfil());
      ctx.fillStyle = tageszeit.zeit === 'nacht' ? CONFIG.innenraum.tachoGrundNacht : KI.grund || CONFIG.innenraum.tachoGrund; // (M13b: nachts leuchten nur die Uhren)
      ctx.fillRect(0, 0, leinwand.width, leinwand.height); // (M13d: dieser Aufruf steckte seit 0.13b im Kommentar darüber)
      tachos.zeichne(z.seit, kmh, dz, gang, werte);
      z.seit = 0; z.gemalt++;
      textur.needsUpdate = true;
      return true;
    },
    // M12b: Uhren dieses Autos (andere Grösse der Leinwand: die Grafik braucht dann eine neue Textur)
    get kombi() { return KI; },
    setze(k) { KI = k; if (leinwand.width !== k.breite || leinwand.height !== k.hoehe) { leinwand.width = k.breite; leinwand.height = k.hoehe; textur.dispose(); } tachos.setzeKombi(k); this.neu(); },
    // neu hinsetzen (Rennstart, anderes Auto): beim nächsten Bild sicher malen
    neu() { z.seit = 1; z.zahl = -1; },
  };
})();
// M12a.2: Tripmaster: gefahrene Kilometer der Etappe (ab der Startlinie) auf eigener kleiner Leinwand, neu gemalt nur alle 10 m
const tripAnzeige = (() => {
  const T = CONFIG.innenraum.trip, leinwand = document.createElement('canvas'); leinwand.width = T.breite; leinwand.height = T.hoehe;
  const ctx = leinwand.getContext('2d'), textur = new THREE.CanvasTexture(leinwand);
  textur.colorSpace = THREE.SRGBColorSpace; textur.magFilter = THREE.NearestFilter; textur.minFilter = THREE.NearestFilter; textur.generateMipmaps = false;
  const z = { wert: -1, gemalt: 0 };
  return {
    leinwand, textur, z,
    malen() {
      const w = Math.max(0, Math.floor((Math.min(rennen.letztesS, strecke.zielS) - strecke.startS) / 10)); // (Hundertstel-Kilometer)
      if (w === z.wert) return false;
      z.wert = w; z.gemalt++;
      ctx.fillStyle = T.grund; ctx.fillRect(0, 0, T.breite, T.hoehe);
      pixelText(ctx, (w / 100).toFixed(2), T.breite - 2, 1, 1, T.farbe, 'rechts', null);
      textur.needsUpdate = true;
      return true;
    },
  };
})();
function cockpitBild(dt) {
  const I = auto.innenraum;
  if (!I || kams.modus !== 'cockpit') return;
  if (cockpitTacho.kombi !== I.kombi) cockpitTacho.setze(I.kombi); // M12b
  if (I.tachoMaterial.map !== cockpitTacho.textur) { I.tachoMaterial.map = cockpitTacho.textur; I.tachoMaterial.needsUpdate = true; cockpitTacho.neu(); }
  cockpitTacho.malen(dt);
  if (I.warn) { I.warn.visible = schadenHud.sichtbar; if (schadenHud.sichtbar) { schadenHud.warnlampen(); if (I.warn.material.map !== schadenHud.textur) { I.warn.material.map = schadenHud.textur; I.warn.material.needsUpdate = true; } } } // M14
  if (I.tripMaterial.map !== tripAnzeige.textur) { I.tripMaterial.map = tripAnzeige.textur; I.tripMaterial.needsUpdate = true; }
  tripAnzeige.malen();
}
function garageTachoZeichnen(dt, vId, lage, alpha) {
  const m = AUTO_MODELLE[vId], profil = m ? m.fahrprofil : aktivesProfil();
  const T = CONFIG.garage.tacho, A = CONFIG.garage.aufheulen, leer = CONFIG.getriebe.leerlauf;
  const heult = !!aufheulen && vId === autoWahl.modell;
  const rpm = heult ? aufheulen.zustand.drehzahl : leer;
  const p = CONFIG.fahrprofile[profil], S = p && p.tacho && p.tacho.schaltlicht;
  const spitze = leer + A.spitze * (CONFIG.audio.motor.hoechstDrehzahl - leer);
  garageWerte.lichtDrehzahl = S ? leer + (rpm - leer) / (T.lichtAb * (spitze - leer)) * (S.an - leer) : 0;
  garageWerte.ladedruck = heult ? aufheulen.zustand.ladedruck : 0;
  garageWerte.gas = heult ? aufheulen.zustand.gas : 0;
  garageTacho.setzeModus(einstellungen.tacho);
  garageTacho.setzeSkala(profil);
  garageTacho.setzeLage(lage.cx, lage.cy);
  hudCtx.globalAlpha = alpha;
  garageTacho.zeichneVorschau(dt, rpm, 'N', garageWerte);
  hudCtx.globalAlpha = 1;
}
// Taste H (M6): ganzes HUD aus/an; seit M16a dieselbe Einstellung wie HUD unter GRAFIK (gespeichert); hinweis = Sekunden "HUD AUS/AN"
const hudSchalter = { get an() { return einstellungen.hudAn; }, set an(b) { setze('hudAn', !!b); }, hinweis: 0 };
// M11d: nächste Kamera (HECK → VOGEL → HAUBE → HECK), Name kurz einblenden (nicht bei HUD aus)
function kameraWechseln() {
  const m = kams.naechste();
  if (hudSchalter.an) rennen.meldung = { text: t(`kamera.${m}`), farbe: 'gelb', bis: rennen.uhr + CONFIG.kamera.modi.hinweisDauer, verpasstCp: -1 };
}
// M13b: Licht (ABBLENDLICHT → FERNLICHT → AUS), Name kurz einblenden wie bei der Kamera
function lichtWechseln() {
  const l = lampen.naechste();
  if (hudSchalter.an) rennen.meldung = { text: t(`licht.${l}`), farbe: l === 'fern' ? 'weiss' : 'gelb', bis: rennen.uhr + CONFIG.kamera.modi.hinweisDauer, verpasstCp: -1 };
}
function hudUmschalten() {
  hudSchalter.an = !hudSchalter.an;
  hudSchalter.hinweis = CONFIG.hud.hudSchalter.hinweisDauer;
}
let geistSchild = false; // M15
const nach = (w, ziel, schritt) => (w < ziel ? Math.min(ziel, w + schritt) : Math.max(ziel, w - schritt));

function schleife(jetzt) {
  requestAnimationFrame(schleife);
  // nie negativ (M5a): beim ersten Bild liegt der Zeitstempel des Browsers manchmal vor dem Ende des Ladens
  const dt = Math.max(0, Math.min(0.1, (jetzt - letzte) / 1000));
  letzte = jetzt;

  fpsZaehler++;
  fpsZeit += dt;
  if (fpsZeit >= 0.5) { fps = fpsZaehler / fpsZeit; fpsZaehler = 0; fpsZeit = 0; }

  aktualisierePad();
  touch.schritt(); // M9a: D-Pad-Wiederholung im Menü, Seitenwechsel lösen die Finger
  const zustandVorher = ablauf.zustand;
  if (ablauf.def.menue) menue.gamepad(dt, pad);
  menue.uebergang(dt); // M13f: Seiten gleiten

  // Eingabe nur, wenn gefahren wird (Rennen, Countdown, Zielbildschirm; im Menü gehen Tasten an das Menü).
  // Hat sich der Zustand in diesem Bild erst geändert (Gamepad im Menü), gilt eine leere Eingabe.
  let e = LEER;
  if (zustandVorher === ablauf.zustand && ablauf.zustand === 'wiederholung') { // M15: Pause, Kamera wechseln
    e = leseEingabe(dt); if (e.kamera) wiederKamera(); if (e.pause || pad.neu[M.gamepad.bestaetigen] || pad.neu[M.gamepad.abbrechen]) wiederPausieren();
  }
  if (zustandVorher === ablauf.zustand && ablauf.def.welt === 'rennen') {
    e = leseEingabe(dt);
    // nur für automatische Tests: Eingabe von aussen
    const te = window.__alpineRally && window.__alpineRally.testEingabe;
    if (te) e = { ...e, ...te };
    if (e.pause) pausieren(); // (nicht im Zielbildschirm)
  }
  // Sicherung: wurde von aussen neu gestartet (z. B. Test ruft neustart()), gehört der Zielbildschirm weg
  if (ablauf.zustand === 'ziel' && rennen.zustand !== 'ziel') ablauf.wechsle('rennen');
  const def = ablauf.def;
  const anhalten = window.__alpineRally && window.__alpineRally.anhalten; // nur für Tests: Physik von aussen gesteuert
  // M10c.1: AUTO-Auflösung misst nur im laufenden Rennen (nicht Menü, Pause, Countdown, Zielbildschirm, Schwarzbild)
  if (autoAuf.bild(dt, def.welt === 'rennen' && ablauf.zustand === 'rennen' && rennen.zustand === 'laeuft' && !wasserBad.aktiv && !anhalten)) {
    rennen.meldung = { text: t('meldung.aufloesung'), farbe: CONFIG.menue.farbeHinweis, bis: rennen.uhr + CONFIG.menue.autoAufloesung.meldungDauer, verpasstCp: -1 };
  }
  const xVor = physik.x, zVor = physik.z;
  let dtWelt = dt; // 0 = eingefroren (Pause)
  const buehneAn = buehneWaehlen(def); // M13e: 3D-Bühne der Rally auf dem ganzen Bild, die Welt steht so lange still
  if (def.welt === 'rennen' && !buehneAn) {
    const imCountdown = ablauf.zustand === 'countdown'; // R und Pace-Notes-Taste tun im Countdown nichts
    if (e.debug) { debugAn = !debugAn; setze('fps', debugAn); }
    if (e.notes && !imCountdown) {
      paceNotes.umschalten();
      zeigeMeldung(t(paceNotes.anzeige.an ? 'hud.ansagenAn' : 'hud.ansagenAus'), 'gelb');
    }
    if (e.reset && !imCountdown) rTaste();
    if (e.hud) hudUmschalten(); // (geht auch im Countdown)
    if (e.licht) lichtWechseln(); // M13b: L / Gamepad / SELECT
    if (e.kamera) kameraWechseln(); // M11d: C / Gamepad / KAM (auch im Countdown, in der Luft und im Zielbildschirm)
    akku += dt;
    if (anhalten) akku = 0;
    while (akku >= SCHRITT) {
      rennSchritt(SCHRITT, e);
      akku -= SCHRITT;
    }
    if (physik.tempo > 3) rennen.hilfe = false;
    // (fährt ein Test direkt mit physikSchritt ins Ziel, wird die Zeit hier eingetragen)
    if (rennen.zustand === 'ziel' && !lauf.zielErledigt) zielErreicht();
  } else if (def.welt === 'demo' && !buehneAn) {
    akku += dt;
    if (anhalten) akku = 0;
    while (akku >= SCHRITT) {
      demo.schritt(SCHRITT);
      akku -= SCHRITT;
    }
  } else if (def.welt === 'wiederholung') { // M15
    dtWelt = anhalten ? 0 : wiederBild(dt); e = WE; akku = 0;
  } else {
    dtWelt = 0; // Pause: Physik, Zeit, R-Countdown, Staub, Zuschauer, Rauch stehen still
    akku = 0;
  }

  if (dtWelt > 0) {
    const weg = Math.hypot(physik.x - xVor, physik.z - zVor) * Math.sign(physik.vVor || 1);
    autoZeichnen(dtWelt, weg);
    if (flug.zonen.length) sprungBild(dtWelt, (def.welt === 'rennen' && ablauf.zustand === 'rennen') || def.welt === 'wiederholung'); // M10c
    dreckSchritt(dtWelt); // M8a
    schadenZeigen(dtWelt, def.welt !== 'demo'); if (def.welt === 'wiederholung') wiederNachher(); if (def.welt === 'rennen') schadenMelden(dt); // M14
    // Staub (nur auf Schotter und Wiesenweg): Werte ohne neue Objekte übergeben
    const ea = def.welt === 'demo' ? demo.eingabe : e;
    staubAuto.x = physik.x; staubAuto.z = physik.z; staubAuto.y = auto.objekt.position.y;
    staubAuto.richtung = physik.richtung; staubAuto.vx = physik.vx; staubAuto.vz = physik.vz;
    staubAuto.tempo = physik.tempo; staubAuto.drift = physik.driftWinkel;
    staubAuto.gas = ea.gas; staubAuto.handbremse = ea.handbremse; staubAuto.belag = untergrund;
    staubAuto.schotter = !wetter.regen && !!(CONFIG.staub.belaege && CONFIG.staub.belaege[untergrund]) && !flug.inLuft; // (M10c: in der Luft kein Reifenstaub)
    staub.aktualisiere(dtWelt, staubAuto);
    if (wetter.regen || gischt.zustand.aktiv) { // M13c: Gischt hinter den Rädern, Pfützen spritzen
      staubAuto.schotter = wetter.regen && !flug.inLuft && physik.tempo > 4; gischt.aktualisiere(dtWelt, staubAuto);
      if (wetter.regen && !flug.inLuft) { const p = regen.inPfuetze(physik.x, physik.z, physik.richtung, def.welt === 'demo' ? strecke.abfrage(physik.x, physik.z, qDemo).s : rennen.letztesS); if (p) pfuetze(p, def.welt !== 'demo'); }
    }
  }
  let schwarz = 0;
  if (buehneAn) buehnenBild(dt); // M13e: Service-Park oder Zielrampe statt der Welt
  else {
    if (def.welt === 'rennen') kameraFuehren(dt);
    else if (def.welt === 'wiederholung') wiederKameraBild(dt); // M15
    else if (wieder.an && wiederSchnitt === -1) wiederKameraBild(0); // (in ihrer Pause eine andere Kamera gewählt: sofort zeigen)
    else if (def.welt === 'demo') {
      auto.cockpitSicht(false); staub.abstand(0); gischt.abstand(0); schadenFlug.rauch.abstand(0); schadenFlug.innen = false; kams.aussen(); // M12a.2: Titel, Menü, Demofahrt: immer das ganze Auto, normales Sichtfeld
      schwarz = demo.bild(dt, auto.objekt.position.y);
      welt.himmel.position.copy(kamera.position);
    }
    welt.aktualisiere(kamera.position);
    strassenrand.aktualisiere(kamera.position);
    startZiel.aktualisiere(dtWelt, kamera.position);
    leben.aktualisiere(dtWelt, kamera.position);
    // M11c.1: Pixel-Faktor für die Grössenstufe der Skifahrer-Bilder (Bildhöhe/2 / tan(Sichtfeld/2))
    if (skipiste.an || querungen.an || seilbahn.an || skigruppen.an) { renderer.getDrawingBufferSize(skiPx); skiPx.x = skiPx.y / 2 / Math.tan(kamera.fov * Math.PI / 360); }
    skipiste.aktualisiere(dtWelt, kamera.position.x, kamera.position.z, skiPx.x, kamera); // M11a.1: Skifahrer (Pause: steht still; M11c.1: Sichtweite ab Kamera; M11d: Lift-Schlange)
    skigruppen.aktualisiere(dtWelt, kamera.position.x, kamera.position.z, skiPx.x); // M11d: stehende Gruppen
    if (sierraKulisse.an) sierraKulisse.aktualisiere(dtWelt, tiereUhr, def.welt === 'demo' ? strecke.abfrage(physik.x, physik.z, qDemo).s : rennen.letztesS, kamera.position.x, kamera.position.z, physik.x, physik.z, physik.tempo, ton.laut); // M16b
    if (tiere.an) { tiereUhr += dtWelt; tiere.aktualisiere(querZeit(), tiereUhr, kamera.position.x, kamera.position.z, physik.x, physik.z); if (dtWelt > 0 && def.welt === 'rennen') tiere.toene(dtWelt, kamera.position.x, kamera.position.z, ton.laut); } // M16b
    if (querungen.an) querungen.aktualisiere(querZeit(), kamera.position.x, kamera.position.z, skiPx.x); // M11c: querende Skifahrer (Rennzeit: Pause steht still)
    seilbahn.aktualisiere(dtWelt, kamera.position.x, kamera.position.z, skiPx.x); // M11b: Gondeln (Pause: stehen still; M11c.1: Grössenstufe)
    nebenwegSperrenZeigen(kamera.position);
    schatten.aktualisiere(physik.x, physik.z, physik.richtung, flug.inLuft ? flug.ueberBoden : 0); // M10b.2 (M10c: Flughöhe)
    if (auto.blob) auto.blob.visible = !(schatten.an && flug.inLuft && flug.ueberBoden > 0.15); // M13a.1: der kleine Fleck am Auto fliegt nicht mit
    baeume3d.aktualisiere(kamera); // M13a
    himmel.aktualisiere(dtWelt, renderer.domElement.height, kamera);
    nebelbaenke.aktualisiere(dtWelt, def.welt === 'demo' ? strecke.abfrage(physik.x, physik.z, qDemo).s : rennen.letztesS);
    nachtwelt.aktualisiere(dtWelt, kamera, renderer.domElement.height, auto.objekt); // M13b
    if (regen.gewitter(dtWelt) && (def.welt === 'rennen' || def.welt === 'wiederholung')) ton.donner(1);
    if (wetter.nass && NASS_ART !== 'sandsturm' && auto.innenraum && kams.imCockpit && auto.innenraum.scheibe.bild(dtWelt) && def.welt === 'rennen') ton.wischer();
    regen.aktualisiere(dtWelt, kamera, renderer.domElement.width, renderer.domElement.height, kams.imCockpit && def.welt !== 'demo', def.welt === 'demo' || kams.modus === 'heck' || kams.modus === 'vogel', wetter.nass && NASS_ART === 'sandsturm' ? sandBoden() : null); // M13c
    if (welt.tunnel) tunnelBild(); // M16b
    lampen.bild(renderer.domElement.width, renderer.domElement.height, kams.imCockpit && def.welt !== 'demo'); // M13b
    if (geist.aktiv) geist.bild(dtWelt, aufnahme.zeit, rennen.zustand !== 'bereit', physik.x, physik.z, auto.lampenStand); // M15
    renderer.render(szene, kamera);
    szeneInfo.calls = renderer.info.render.calls; szeneInfo.dreiecke = renderer.info.render.triangles; // M8c: nur die Szene
  }
  // M8c: 3D-Bild im Rahmen der Menüseite (Garage; M13e: Profil; M13f: auch Einzeletappe, Rally und beim Gleiten die Seite, die hinausgeht)
  const v3d = bild3d(menue.seite), v3dAlt = bild3d(menue.seiteAlt), vx = menue.versatz, vxAlt = menue.versatzAlt;
  if (v3dAlt && v3dAlt !== v3d) zeichne3d(dt, v3dAlt, vxAlt, false);
  if (v3d) zeichne3d(dt, v3d, vx, true);
  if (!v3d && !v3dAlt && vorschauModelle.size) vorschauFreigeben();

  // HUD (im Rennen und eingefroren in der Pause), darüber Abdunkeln und Menü
  if (hudSchalter.hinweis > 0) hudSchalter.hinweis = Math.max(0, hudSchalter.hinweis - dt);
  if (def.hud) {
    const notes = def.welt === 'rennen' ? paceNotes.aktualisiere(dt, rennen.letztesS, physik.tempo, rennen.zustand) : paceNotes.anzeige;
    paceSignal(notes, def.welt === 'rennen');
    // M6: Live-Vergleich (rechnet höchstens 5 Mal pro Sekunde neu, in der Pause eingefroren)
    const vgl = vergleich.aktualisiere(dtWelt, rennen.letztesS, rennen.zeit, rennen.zustand === 'laeuft');
    hud.zeichne({
      notes,
      zustand: rennen.zustand, zeit: rennen.zeit, endZeit: rennen.endZeit, hilfe: rennen.hilfe,
      dt: dtWelt, kmh: physik.tempo * 3.6, debug: debugAn, fps, countdown: rueck.rest,
      gang: getriebe.anzeige, drehzahl: anzeigeDrehzahl(), schaltet: getriebe.schaltet, // (M10c: Drehzahl frei in der Luft)
      motorWarnung: wand.strafeRest > 0 && def.welt === 'rennen', motorStrafeSeit: wand.strafeSeit, // M10c.2: MOTOR-Leuchte
      ladedruck: anzeigeLadedruck(), gas: tonEingabe.gas, turboAn: !!CONFIG.getriebe.turbo.an, // M8g: Ladedruck-/Lader-Anzeige
      meter: rennen.letztesS, laenge: strecke.laenge, drift: Math.abs(physik.driftWinkel),
      untergrund, zielSchirm: ablauf.zustand === 'ziel',
      hindernisse: kollision.anzahl, aufprall: kollision.letzterAufprall,
      meldung: rennen.meldung && rennen.uhr < rennen.meldung.bis ? rennen.meldung : null,
      zwischenzeiten: rennen.zwischenzeiten, cpVergleich: rennen.cpVergleich, anzahlCps: checkpoints.length,
      // M6: Minimap, Live-Vergleich, Taste H
      maxS: vergleich.spur.maxS, cpNaechster: rennen.naechsterCp, vergleich: vgl, vergleichQuelle: vergleich.ref.quelle,
      geist: geist.ort, // M15
      autoX: physik.x, autoZ: physik.z, richtung: physik.richtung, // M6.1: Minimap fährt mit dem Auto mit
      ohneTacho: kams.modus === 'cockpit', // M12a.1
      schaden: schadenHud, heckmotor: heckmotor(auto.modell.id), // M14
      // (M13d: hinter Zwischenstand, Service-Park und Siegerehrung kein HUD)
      hudAus: !hudSchalter.an || (rallyF.aktiv && ablauf.zustand === 'ziel' && menue.seite !== rallyF.seiten.ziel), hudHinweis: hudSchalter.hinweis,
      naechsterCp: rennen.naechsterCp < checkpoints.length
        ? { nummer: rennen.naechsterCp + 1, abstand: checkpoints[rennen.naechsterCp].s - rennen.letztesS }
        : { nummer: 0, abstand: strecke.zielS - rennen.letztesS },
    });
    if (geist.aktiv && hudSchalter.an && ablauf.zustand !== 'ziel') geistSchild = true; // M15 (gemalt weiter unten, hinter allem)
    cockpitBild(dtWelt); // M12a: Tacho im Armaturenbrett (nur im Cockpit)
    // M5b: Countdown 3 - 2 - 1 und danach kurz GO! in der Bildmitte (in der Pause eingefroren)
    if (ablauf.zustand === 'countdown' || lauf.pauseVon === 'countdown' && ablauf.zustand === 'pause' || lauf.go > 0) {
      zeichneCountdown(hudCtx, lauf.countdown, lauf.go);
    }
    // M10b.2: Schwarzbild nach dem Wasser: hinter das HUD gemalt (Zeit, Tacho, Karte, Ansagen bleiben sichtbar)
    const ws = def.welt === 'rennen' || ablauf.zustand === 'pause' ? wasserSchwarz() : 0;
    if (ws > 0) {
      hudCtx.globalCompositeOperation = 'destination-over';
      hudCtx.globalAlpha = ws;
      hudCtx.fillStyle = '#000';
      hudCtx.fillRect(0, 0, B, H);
      hudCtx.globalAlpha = 1;
      hudCtx.globalCompositeOperation = 'source-over';
    }
    if (geistSchild) { geistSchild = false; geist.maleSchild(hudCtx); }
  } else { hudCtx.clearRect(0, 0, B, H); hud.leeren(); if (wieder.an) { wiederZeit(hudCtx); cockpitBild(dtWelt); } /* M15 */ } // (M9a.2: auch die Ebenen von HUD-GRÖSSE KLEIN / GROSS)
  const k = dt / M.blende;
  dunkel = nach(dunkel, def.abdunkeln, k * 0.5);
  sicht = nach(sicht, def.menue ? 1 : 0, k);
  const abgedunkelt = buehneSchwarz ? Math.max(buehneAn ? 0 : dunkel, 1 - Math.abs(menue.blende * 2 - 1)) : dunkel; // (M13e: auf der Bühne nicht abdunkeln, beim Wechsel kurz schwarz)
  if (schwarz > 0 || abgedunkelt > 0) {
    hudCtx.fillStyle = '#060a12';
    hudCtx.globalAlpha = Math.min(1, abgedunkelt + schwarz);
    hudCtx.fillRect(0, 0, B, H);
    hudCtx.globalAlpha = 1;
  }
  if (sicht > 0) menue.zeichne(hudCtx, dt, sicht);
  // M8c: im HUD ein Loch über dem 3D-Bild (es liegt darunter), genau dort, wo es gezeichnet ist
  if (v3dAlt && v3dAlt !== v3d) loch(v3dAlt.rahmen, vxAlt);
  if (v3d) loch(v3d.rahmen, vx);
  // M8g: Tacho-Vorschau (nur Garage), sobald die Seite steht
  if (v3d && v3d.tacho && vx === 0) garageTachoZeichnen(dt, v3d.zuletztId, v3d.tacho, Math.min(1, sicht * menue.deckung));
  flagge.schritt(dt); // M13f
  tonBild(dt);
  if (fahrlabor) fahrlabor.aktualisiere(dt); // M8a
}

// M7a: kurzes Signal für jede neu erscheinende Pace-Notes-Kachel (nur im Rennen und Countdown, nicht bei ausgeblendetem HUD)
function paceSignal(notes, imRennen) {
  if (notes.erschienen === pnStand) return;
  if (notes.erschienen > pnStand && imRennen && hudSchalter.an) ton.paceNote(notes.erschienen - pnStand);
  pnStand = notes.erschienen;
}

// --- Ton (M7a): einmal pro Bild die Zahlen aus dem Spiel an js/audio.js (keine neuen Objekte) ---
const TON_MODUS = { wiederholung: 'rennen', wiederPause: 'pause', rennen: 'rennen', countdown: 'countdown', pause: 'pause', ziel: 'ziel' };
// M7b: Musik auf Titel und Menü (auch mit der Demo-Fahrt dahinter), leise in der Pause und auf dem Zielbildschirm
const MUSIK_MODUS = { titel: 'menue', menue: 'menue', rally: 'menue', pause: 'pause', ziel: 'ziel' };
const tonZ = {
  musikModus: 'aus', hx: 0, hz: 0, hyaw: 0, s: 0, // M7b: Hörer = Kamera (Ort, Blickrichtung), Streckenmeter
  modus: 'aus', drehzahl: 0, gang: 0, zielGang: 0, schaltet: false, gas: 0, bremse: 0, tempo: 0, vVor: 0, untergrund: 'asphalt', drift: 0,
  handbremse: false, aufprall: 0, aufprallArt: 0, kontaktArt: -1, kontaktTempo: 0,
  ladedruck: 0, turboAn: false, // M8b: echter Ladedruck des Getriebes und ob das Fahrprofil einen Turbo hat
  turboMal: 1, knallMal: 1,     // M8c: Turbo-Pfeifen/Blow-off und Knall-Chance mal diesen Werten (Fahrprofil)
  motorAus: false,              // M10b.2: Motor abgewürgt (tiefes Wasser)
};
// M13f: Geräusche im Service-Park und auf der Zielrampe, genau zur Uhr der Bühne. Die Motoren spielt der Motor des Spiels, je Auto umgeschaltet
const klangRegie = baueKlangRegie({ ton, motorKlang: (id) => { if (id === null) waehleMotorTon(aktivesProfil()); else waehleMotorTon(profilVon(id)); ton.motorNeu(); } });
let hapSchaltet = false; // M9a.1: Gangwechsel für die Haptik (Beginn der Schaltpause)
// M11c.1: lautester Skifahrer in der Nähe (Abstand, Stereo wie die Umgebung, js/umgebung.js raumWerte) für den Ton
const skiRaum = { d: 0, winkel: 0, pan: 0, gain: 0, tiefpass: 0 };
function skiTon() {
  const G = CONFIG.querung.ton.gleiten;
  let best = 0, pan = 0;
  const pruefe = (sp) => {
    if (!sp.visible) return;
    raumWerte(kam.pos.x, kam.pos.z, kam.yaw, sp.position.x, sp.position.z, G, skiRaum);
    if (skiRaum.gain > best) { best = skiRaum.gain; pan = skiRaum.pan; }
  };
  for (const K of querungen.kreuzungen) for (const p of K.plaetze) if (!p.still) pruefe(p.sprites[0]); // (M12a.1: wer wartet, macht kein Geräusch)
  for (const f of skipiste.fahrer) pruefe(f.sprites[0]);
  tonZ.ski = best; tonZ.skiPan = pan;
}
function tonBild(dt) {
  // M9a.1: Haptik im Rennen (nur Touch, VOLL): Aufprall mit der Stärke wie im Ton, Gangwechsel; nichts am Ton geändert
  if (ablauf.zustand === 'rennen') {
    const AU = CONFIG.audio.aufprall;
    if (tonInfo.wucht >= AU.ab) spielTick('aufprall', tonInfo.wucht / AU.voll);
    if (getriebe.schaltet && !hapSchaltet) spielTick('gang');
  }
  hapSchaltet = getriebe.schaltet;
  tonZ.modus = TON_MODUS[ablauf.zustand] || 'aus'; // Titel, Menü, Demo-Fahrt: stumm (nur Musik)
  tonZ.musikModus = MUSIK_MODUS[ablauf.zustand] || 'aus';
  tonZ.motorMal = wieder.an ? wiederLaut : 1; // M15: Fernsehkamera: weiter weg ist der Motor leiser
  tonZ.hx = kam.pos.x; tonZ.hz = kam.pos.z; tonZ.hyaw = kam.yaw; tonZ.s = rennen.letztesS;
  tonZ.drehzahl = anzeigeDrehzahl(); tonZ.inLuft = flug.inLuft; tonZ.gang = getriebe.gang; // inLuft: Motor dreht in der Luft frei (M10c)
  tonZ.zielGang = getriebe.zielGang; tonZ.schaltet = getriebe.schaltet; // Schaltton (M10d: war seit M10c versehentlich auskommentiert)
  tonZ.gas = tonEingabe.gas; tonZ.bremse = tonEingabe.bremse; tonZ.handbremse = tonEingabe.handbremse;
  tonZ.tempo = physik.tempo; tonZ.vVor = physik.vVor; tonZ.untergrund = untergrund; tonZ.drift = physik.driftWinkel;
  tonZ.regen = wetter.regen; tonZ.sturm = wetter.sturm; tonZ.sand = NASS_ART === 'sandsturm'; tonZ.boe = regen.boe; tonZ.innen = kams.imCockpit; // M13c
  tonZ.motorStrafen = wand.strafen; // M10c.2: neuer Wand-Treffer mit Motor-Strafe = Aussetzer im Motor-Ton
  // M14: Motor stottert bei Rot, Platten flattert, kaputte Bremsen quietschen
  tonZ.schadenMotor = schadenStufe(schaden.z.motor) === 2 ? 1 : 0; tonZ.schadenPlatt = schaden.W.platt ? 1 : 0; tonZ.schadenBremse = schadenStufe(schaden.z.bremsen) ? 0.5 + schaden.z.bremsen / 200 : 0;
  tonZ.ladedruck = anzeigeLadedruck(); tonZ.turboAn = !!CONFIG.getriebe.turbo.an; // M8b
  tonZ.turboMal = tonWerte.turboMal; tonZ.knallMal = tonWerte.knallMal; // M8c: Ton je Auto (Fahrprofil, Block "ton")
  tonZ.motorAus = wasserBad.aktiv && !wasserBad.versetzt; // M10b.2: im tiefen Wasser abgewürgt
  tonZ.aufprall = tonInfo.wucht; tonZ.aufprallArt = tonInfo.art; tonZ.kontaktArt = tonInfo.kontaktArt; tonZ.kontaktTempo = tonInfo.kontaktTempo;
  if (querungen.an || skipiste.an) skiTon(); // M11c.1: nächster Skifahrer (Gleiten/Schaben im Ton)
  tonInfo.wucht = 0; tonInfo.kontaktArt = -1;
  // M8e: Aufheulen in der Garage (Ton-Modus 'garage': Motor an, keine Reifen, kein Wind, keine Umgebung)
  if (aufheulen && !(ablauf.ist('menue') && menue.seite === seiten.auto)) aufheulen = null;
  if (aufheulen) {
    const f = aufheulen.schritt(dt);
    tonZ.modus = 'garage';
    tonZ.drehzahl = f.drehzahl; tonZ.gang = 0; tonZ.zielGang = 0; tonZ.schaltet = false; tonZ.gas = f.gas; tonZ.bremse = 0;
    tonZ.handbremse = false; tonZ.tempo = 0; tonZ.vVor = 0; tonZ.drift = 0; tonZ.ladedruck = f.ladedruck;
    tonZ.aufprall = 0; tonZ.kontaktArt = -1;
    if (f.fertig) aufheulen = null;
  }
  // M13f: 3D-Bühne offen: ihr Drehbuch, Musik leiser; beim Verlassen der Seite sofort still
  const klang = buehneSeite && buehneSeite.buehne && ablauf.def.menue && menue.seite === buehneSeite ? buehneSeite.buehne.klang : null;
  if (klang) { klangRegie.schritt(klang, buehneSeite.buehne.uhr, tonZ); tonZ.musikModus = 'pause'; } else klangRegie.aus(tonZ);
  ton.aktualisiere(dt, tonZ);
  // M8e: Flamme aus dem Auspuff, zur Zeit des Tons, die man gerade hört (gleichzeitig mit dem Pop)
  const hz = ton.hoerZeit ? ton.hoerZeit() : null;
  if (hz !== null) auto.flammeBild(hz);
}
// M8e: jeder Pop des Tons plant eine Flamme (Knistern nur jedes zweite bis dritte Mal und klein). Stärke 0..1 aus der
// Lautstärke des Pops (Knall 0.7-1.0, Schaltknall 1.25). Nur Optik: liest den Ton, ändert nichts daran
let knisterNr = 0;
ton.beiKnall((art, zeit, staerke) => {
  const F = CONFIG.auspuffFlamme;
  if (!F || !F.an || klangRegie.laeuft) return;
  if (art === 'knistern') {
    knisterNr++;
    if ((knisterNr * 0.6180339887) % 1 >= F.knisternAnteil) return; // (gleichmässig verteilt, ohne Zufallszahl)
    auto.flammePlanen(zeit, 0);
  } else auto.flammePlanen(zeit, Math.max(0, Math.min(1, (staerke - 0.1) / 1.15)));
});

neustart();
lade.style.display = 'none';
if (menueAn) {
  demoStarten();
  // Ton nach einem Neuladen erst nach der nächsten Eingabe (der Browser erlaubt ihn nur nach einem Tastendruck/Klick auf dieser Seite)
  const tonNachEingabe = () => {
    const entsperren = () => { ton.entsperren(); for (const n of ['keydown', 'pointerdown', 'touchstart']) window.removeEventListener(n, entsperren, true); };
    for (const n of ['keydown', 'pointerdown', 'touchstart']) window.addEventListener(n, entsperren, true);
  };
  if (rallyF.nachLaden()) tonNachEingabe(); // M13d: mitten in der Rally: direkt ins Vorschau-Bild der nächsten Etappe
  else {
    // M10b, M13f: nach einer anderen Strecke (Seite neu geladen) genau zurück auf EINZELETAPPE, aus der Rally ins Hauptmenü
    const wohin = nachEtappenwahl();
    if (wohin) {
      tonNachEingabe(); ablauf.wechsle('menue');
      if (wohin === 'einzel') { menue.oeffne(seiten.fahren, true); menue.oeffne(seiten.einzel, true); }
    } else ablauf.wechsle('titel');
  }
} else ablauf.wechsle('rennen');
requestAnimationFrame(schleife);
// M8a: Fahr-Labor nur mit ?fahrlabor=1 nachladen (sonst weder Datei noch Aufwand)
if (fahrlaborAn) {
  import('./fahrlabor.js').then((m) => {
    const f = m.baueFahrlabor({ physik, getriebe });
    fahrlabor = { panel: f.panel, breite: m.BREITE, aktualisiere: f.aktualisiere, text: f.text, alleZeigen: f.alleZeigen };
    window.__alpineRally.fahrlabor = fahrlabor;
    anpassen();
  });
}

// Für Tests (Screenshots) von aussen erreichbar
// start(): am Menü vorbei ins Rennen wie "STARTEN" (mit Countdown); start({ countdown: false }): ohne Countdown wie vor M5b
// rennSchritt(dt, e): ein fester Schritt wie in der Spielschleife (Countdown oder Physik), lauf/stat: Rennablauf, Statistik
window.__alpineRally = {
  THREE, physik, getriebe, strecke, netz, welt, rennen, kamera, renderer, szene, setzeAuf, aufStrasse, pflanzen, kameraSofort, kameraFuehren, kameraGefaelle: kg, kollision, wand, schneewall, // (M11a: schneewall)
  physikSchritt, SCHRITT, neustart, rTaste, rueck, checkpoints, CONFIG, strassenrand, kuehe, deko, absperrungen, staub, startZiel, leben, paceNotes,
  hudMeldung: () => (rennen.meldung && rennen.uhr < rennen.meldung.bis ? rennen.meldung.text : ''),
  ablauf, menue, seiten, demo, einstellungen, start: (o) => starten(o), pausieren, weiter, zumHauptmenue, menueAn,
  rennSchritt, lauf, stat, statResets, neuStarten,
  hud, vergleich, referenzLaden, hudSchalter, hudUmschalten, minimapMs, // M6
  ton, tonZ, tonInfo, tonEingabe, zumMenue, tonBild, paceSignal, // M7a
  flagge, klangRegie, // M13f (Tests)
  aufheulenStarten, get aufheulen() { return aufheulen; }, // M8e: Aufheulen in der Garage
  get tonQuellen() { return tonQuellen(); }, kam, // M7b
  get blenden() { return { sicht, dunkel }; },
  get autoModell() { return auto; }, federung, dreck, dreckSchritt, lichtEin, autoZeichnen, // M8a (M8c: Modell wechselt)
  autoWechseln, get autoWahl() { return autoWahl; }, masseSetzen, garage, szeneInfo, staubAuto, // M8c
  garageTacho, garageWerte, // M8g (Tests): Tacho-Vorschau der Garage
  vorschauModelle, // M8d (Tests): gerade gebaute Vorschau-Modelle der Garage
  get auto() { return aktivesProfil(); }, waehleFahrprofil, fahrlabor: null, // M8a: Id des Fahrprofils
  get untergrund() { return untergrund; },
  touch, // M9a (Tests): Touch-Steuerung
  lampen, reflektoren, nachtwelt, // M13b (Tests): Scheinwerfer, Reflektoren
  tageszeit, HEUTE, nebelbaenke, himmel, fenster, // M13a (Tests)
  wetter, wetterSetzen, regen, gischt, // M13c (Tests)
  get rallyF() { return rallyF; }, get buehne() { return buehneSeite ? buehneSeite.buehne : null; }, // M13d, M13e (Tests): Rally, 3D-Bühne
  aufnahme, GS, geistFertig, geistMessung, geist, wieder, wiederStart, wiederEnde, wiederBild, wiederNachher, wiederKamera, wiederKameraBild, wiederPausieren, // M15 (Tests)
  schaden, wandTreffer, schadenHud, schadenFlug, schadenZeigen, get autoSchaden() { return autoSchaden; }, // M14 (Tests)
  wasserBad, wasserSchwarz, schatten, // M10b.2 (Tests): Wasserbad, Schatten
  absturz, absturzOptik, querungen, querZeit, // M11c (Tests): Abstürze (Liste je Absturz), Optik der Kanten, Skifahrer
  eisseen, skipiste, skigruppen, // M11a.1 (M11d: skigruppen) (Tests): Eisseen (Plan: welt.eisseen), Skipiste
  tafelberge, // M16a (Tests)
  schluchtOptik, tunnelOptik, dorf, tiere, sierraKulisse, // M16b (Tests)
  ausweichen, // M16b (Testfahrer): Linie um die Hindernisse
  fangnetze, skigebietDeko, seilbahn, felsgruppen, // M11b (Tests): Fangnetze, Tribüne und Pistenkreuzungen, Seilbahn
  autoAuf, // M10c.1 (Tests): AUTO-Auflösung
  kams, kameraWechseln, // M11d (Tests): Kameras (modus, setze, naechste, info)
  cockpitTacho, lenkrad, hebel, tripAnzeige, // M12a (Tests): Tacho-Leinwand im Cockpit, Lenkrad-Winkel (M12a.2: Schalthebel, Tripmaster)
  flug, sk, sprungBild, ruckSetzen, // M10c (Tests, Testfahrer): Flugphase (inLuft, y, letzteLandung, ereignis), Sprungkamera
};
