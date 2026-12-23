// Bremsweg, Kreis und Drift je Auto und Belag, trocken und nass (M13c), ohne Browser:  node tools/m13c-bremsweg.mjs [alpen|skigebiet]
// Ausgabe: JSON { auto: { belag: { trocken: {…}, nass: {…} } } }
import { baueMessung } from './fahrmessung.js';
import { kEinlenken } from './m8f-ziele.js';
const strecke = process.argv[2] || 'alpen'; globalThis.location = { search: `?strecke=${strecke}` };
const [{ CONFIG }, { Fahrphysik }, { Getriebe }, fp, { wetter }] = await Promise.all(['config', 'physics', 'getriebe', 'fahrprofil', 'wetter'].map((d) => import(`../js/${d}.js`)));
const m = baueMessung({ CONFIG, Fahrphysik, Getriebe }), trocken = { ...CONFIG.untergrund }, erg = {};
for (const id of ['rt4', 'delto', 'escorta', 'l073', 'imprexa']) {
  fp.waehleFahrprofil(id); erg[id] = {};
  for (const art of strecke === 'skigebiet' ? ['schnee', 'eis', 'tiefschnee'] : ['asphalt', 'bankett', 'schotter', 'wiesenweg', 'gras']) {
    const o = erg[id][art] = {};
    for (const w of ['trocken', 'regen']) { // (die Messung liest CONFIG.untergrund: dort kurz die nassen Werte einsetzen)
      wetter.jetzt = w; const u = w === 'regen' ? wetter.boden(art) : trocken[art]; CONFIG.untergrund[art] = u;
      const k = kEinlenken(m, CONFIG, { art, kmh: art === 'asphalt' || art === 'schotter' ? 70 : 60, gas: 1 });
      o[w === 'regen' ? 'nass' : 'trocken'] = { bremsweg: m.bremsweg(art, 100), kreis: m.kreisGrenze(50, art), drift: k.max, faengt: k.gerade, dreher: k.dreher }; CONFIG.untergrund[art] = trocken[art];
    }
  }
}
console.log(JSON.stringify(erg));
