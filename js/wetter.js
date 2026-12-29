// Wetter (M13c): TROCKEN oder REGEN (im Skigebiet SCHNEESTURM, in der Sierra SANDSTURM), mit jeder Tageszeit kombinierbar. Hier steht nur, was gerade gilt, und
// wie sich der Boden anfühlt: je Belag eine eigene Zeile Haftung und Rollwiderstand (CONFIG.wetter.boden, mal die trockenen Werte).
// Trocken gilt genau CONFIG.untergrund, Zahl für Zahl. Aussehen: js/tageszeit.js (Himmel, Licht), js/regen.js (Tropfen, Gischt, Pfützen).
import { CONFIG } from './config.js';
import { STRECKE } from './streckenlader.js';

export const WETTER_WAHL = ['trocken', 'regen', 'zufall'];
// Was "regen" auf dieser Strecke heisst: 'regen', 'schneesturm' oder 'sandsturm' (Streckenfeld wetter)
export const NASS_ARTEN = ['regen', 'schneesturm', 'sandsturm'];
export const NASS_ART = NASS_ARTEN.includes(STRECKE.wetter) ? STRECKE.wetter : 'regen';
export const wuerfleWetter = () => (Math.random() < CONFIG.wetter.zufallAnteil ? 'regen' : 'trocken');

// Bodenwerte bei Nässe: trockene Werte mal die Zeile des Belags. bremsen = so gut greift die Bremse, schub = Halt beim
// Gasgeben (trocken fehlen beide: dann gilt 1 und grip)
const nass = {};
for (const [art, u] of Object.entries(CONFIG.untergrund)) {
  const f = CONFIG.wetter.boden[NASS_ART][art] || {};
  nass[art] = { ...u, grip: u.grip * (f.grip ?? 1), heck: (u.heck ?? 1) * (f.heck ?? 1), rollen: u.rollen * (f.rollen ?? 1), rollenTempo: u.rollenTempo * (f.rollen ?? 1), bremsen: f.bremsen ?? 1, schub: u.grip * (f.schub ?? f.grip ?? 1) };
}

export const wetter = {
  jetzt: 'trocken',
  get nass() { return wetter.jetzt !== 'trocken'; },
  get regen() { return wetter.nass && NASS_ART === 'regen'; },
  get sturm() { return wetter.nass && NASS_ART !== 'regen'; }, // (Schnee oder Sand)
  // so steht es bei der Bestzeit: null = trocken
  get eintrag() { return wetter.nass ? NASS_ART : null; },
  boden: (art) => (wetter.jetzt === 'trocken' ? CONFIG.untergrund[art] : nass[art]),
};
