// Die Menüseiten (seit M5a): Titel, Hauptmenü, Fahren (Kacheln), Einzeletappe, Garage, Bestzeiten, Einstellungen,
// Tastenbelegung, Steuerung, Symbol-Legende, Credits, Pause und Rückfrage; seit M5b der Zielbildschirm.
// Was die Einträge tun, kommt von main.js (api). Texte: js/texte.js.

import { CONFIG, VERSION } from './config.js';
import { pixelText, textBreite } from './pixel.js';
import { t, setzeSprache, aktuelleSprache } from './texte.js';
import { einstellungen, setze, AKTIONEN, tastenStandard } from './einstellungen.js';
import { tastenVon, tastenName, knopfName } from './input.js';
import { zeichneKachel, kachelBreite } from './pacenotesbild.js';
import { ladeBestzeiten, ladeGesamtTop, loescheBestzeiten, formatDatum, hundertstel, BESTZEITEN_ANZAHL, GESAMT_ANZAHL, ladeSprungRekord } from './bestzeiten.js';
import { AUTOS, auswahl } from './inhalte.js';
import { loescheBeste } from './rally.js'; // M13d
import { baueProfilSeiten } from './profil.js'; // M13e
import { baueGeistSeiten } from './geistseiten.js';
import { loescheEigene, gewaehlt, freunde } from './geistspeicher.js'; // M15
import { ETAPPEN_INFO, aktuelleInfo, ladeAlleInfos, vorschauKarte, waehleEtappe } from './etappenwahl.js';
import { ZEITEN, HEUTE } from './tageszeit.js'; // M13a
import { WETTER_WAHL, NASS_ART } from './wetter.js'; // M13c
import { AUTO_MODELLE, kurzName } from './autos.js';
import { formatZeit } from './hud.js';
import { zeichneKachelBild } from './kachelbild.js'; // M13f
import { touchAn, webAppModus } from './touch.js'; // M9a
import { testTick, haptikMoeglich } from './haptik.js'; // M9a.1

// api: { menue, zumMenue, starten, weiter, neustartEtappe, zumHauptmenue, zumTitel, paceNotes, vollbild(b),
//        M5b: neuStarten, ergebnis() (Zielbildschirm), markiert() (gerade eingetragener Lauf),
//        M8c: autoWechseln(id, lack), autoWahl() ({ auto, modell, profil }), autoModell() (das gebaute Modell, js/car.js),
//        M13d: rallySeiten() (Seiten der Rally, js/rallyseiten.js),
//        M9a: vollbildGeht() (kann der Browser Vollbild? iPhone-Safari nicht) }
export function baueSeiten(api) {
  const M = CONFIG.menue;
  const RA = CONFIG.rennablauf;
  const menue = api.menue;
  const ZURUECK = { typ: 'zurueck' };

  // Textzeile ohne Auswahl (Daten, Hinweise)
  const textZeile = (text, farbe = M.farbeText, mitte = false) => ({
    typ: 'info', hoehe: 10, breite: () => textBreite(typeof text === 'function' ? text() : t(text)),
    farbe, inhalt: () => (typeof text === 'function' ? text() : t(text)), // (inhalt: für Tests)
    zeichne(c, x, y, b) {
      const s = typeof text === 'function' ? text() : t(text);
      pixelText(c, s, mitte ? x + b / 2 : x, y + 1, 1, farbe, mitte ? 'mitte' : 'links');
    },
  });
  const leer = (h = 5) => ({ typ: 'info', hoehe: h, breite: 0, zeichne() {} });

  // --- Titelbildschirm ---
  const titel = {
    id: 'titel', blinkt: true,
    zeichne(c, uhr, blinkAn) {
      pixelText(c, t('titel.name'), 160, 58, 3, M.farbeTitel, 'mitte', '#101418');
      if (blinkAn) pixelText(c, t(touchAn() ? 'titel.tippen' : 'titel.taste'), 160, 112, 1, M.farbeText, 'mitte'); // M9a: TIPPEN
      pixelText(c, t('credits.version', { v: VERSION }), 316, 170, 1, M.farbeHinweis, 'rechts');
    },
    taste: () => api.zumMenue(),
  };

  // --- Auto / Etappe: Liste, je Eintrag Name und kurze Daten ---
  const karte = (name, zeilen, gewaehlt) => ({
    typ: 'info', waehlbar: true, hoehe: 12 + zeilen().length * 9 + 3,
    breite: () => Math.max(textBreite(t(name)) + 10 + textBreite(t('auswahl.gewaehlt')), ...zeilen().map((z) => textBreite(z) + 10)),
    zeichne(c, x, y, b, w) {
      pixelText(c, t(name), x + 10, y + 3, 1, w ? M.farbeAuswahl : M.farbeTitel);
      if (w) pixelText(c, '▶', x, y + 3, 1, M.farbeAuswahl);
      if (gewaehlt()) pixelText(c, t('auswahl.gewaehlt'), x + b, y + 3, 1, M.farbeHinweis, 'rechts');
      zeilen().forEach((z, i) => pixelText(c, z, x + 10, y + 13 + i * 9, 1, M.farbeText));
    },
  });
  // --- Garage (M8c, Seite AUTO): links die Autos und LACK, rechts oben das drehende 3D-Modell (main.js zeichnet es mit
  // js/garage.js in den Rahmen garageRahmen), rechts unten vier Werte-Balken, unten zwei Zeilen Daten.
  // M8d: Zeiger bewegen wählt nichts (die Vorschau zeigt nur das markierte Auto); erst Bestätigen (Enter, Leertaste,
  // Gamepad A, Klick) wählt das Auto (Modell, Fahrprofil, Ton), die Garage bleibt offen. LACK gehört immer zum
  // bestätigten Auto. (Bis M8c wechselte schon das blosse Zeigen das Auto – mit der Tastatur kam man so nur über
  // ESCORTA zu LACK.)
  const GA = CONFIG.garage;
  const lackVon = (name) => CONFIG.autoOptik.lackierungen[name] || {};
  const garage = { rahmen: null, tacho: null }; // Vorschau-Rahmen und Tacho-Mitte (M8g; Pixel im 320x180-Raster), gesetzt beim Zeichnen
  const WERTE = [['beschleunigung', 'garage.beschleunigung'], ['tempo', 'garage.tempo'], ['grip', 'garage.grip'], ['drift', 'garage.drift']];
  const modellJetzt = () => (api.autoModell ? api.autoModell().modell : AUTO_MODELLE[AUTOS[auswahl.auto].id]); // bestätigt
  // M8d: Auto der Vorschau = das markierte (Zeiger auf einer Auto-Zeile), sonst das bestätigte
  const markiertesAuto = () => {
    if (menue.seite !== autoSeite) return null;
    const e = autoSeite.eintraege()[menue.wahl];
    return e && e.autoId ? e.autoId : null;
  };
  const vorschauModell = () => AUTO_MODELLE[markiertesAuto()] || modellJetzt();
  garage.vorschauId = () => vorschauModell().id; // (main.js: welches Modell dreht sich in der Vorschau)
  garage.art = 'auto'; garage.lack = () => null; // (M13f: Seite.bild3d, siehe autoBild)
  function garageRechts(c, x, y, b, h, tafel) {
    // Vorschau: dunkle Tafel mit hellem Rand (die 3D-Szene kommt darüber, nur während die Seite offen ist)
    // M8g: rechts daneben der Tacho des markierten Autos (main.js zeichnet ihn jedes Bild an garage.tacho = Mitte)
    const T = GA.tacho, rechts = !!(T && T.an && T.lage === 'rechts');
    const px = x + 2, py = y, pb = (b - M.innen - 4 - (rechts ? T.breite : 0)) & ~1, ph = GA.vorschauHoehe;
    garage.rahmen = { x: px, y: py, b: pb, h: ph };
    garage.tacho = !(T && T.an) ? null : rechts
      ? { cx: px + pb + 2 + Math.floor(T.breite / 2), cy: py + Math.round(ph / 2) + 4 }
      : { cx: px + pb - 25, cy: py + ph - 25 };
    c.fillStyle = M.farbeRand; c.globalAlpha = 0.5; c.fillRect(px - 1, py - 1, pb + 2, ph + 2); c.globalAlpha = 1;
    c.fillStyle = GA.hintergrund; c.fillRect(px, py, pb, ph);
    // Werte-Balken: 1 bis 10 Kästchen (des markierten Autos)
    const m = vorschauModell();
    const lb = Math.max(...WERTE.map(([, k]) => textBreite(t(k))));
    WERTE.forEach(([feld, k], i) => {
      const ly = py + ph + 5 + i * 9;
      pixelText(c, t(k), px, ly + 1, 1, M.farbeGruppe);
      const w = Math.max(0, Math.min(10, Math.round(m.werte ? m.werte[feld] : 0)));
      for (let n = 0; n < 10; n++) {
        const bx = px + lb + 6 + n * 6;
        c.fillStyle = '#101418'; c.fillRect(bx + 1, ly + 2, 5, 5);
        c.fillStyle = n < w ? M.farbeWert : M.farbeRegler; c.fillRect(bx, ly + 1, 5, 5);
      }
    });
    // zwei Zeilen Daten (Antrieb, Bauart), über die ganze Tafel
    const mitte = tafel.x0 + Math.round(tafel.breite / 2);
    // (M8e: mit Hinweiszeile darunter 3 Pixel tiefer, damit zwischen Werte-Balken und Daten Luft bleibt)
    const dy = autoSeite.hinweis ? 16 : 19;
    [`auto.${m.id}.daten1`, `auto.${m.id}.daten2`].forEach((k, i) => pixelText(c, t(k), mitte, y + h - dy + i * 9, 1, M.farbeText, 'mitte'));
  }
  const autoZeile = (a) => ({
    typ: 'aktion', text: a.name, autoId: a.id, // (autoId: für Tests)
    // das gewählte Auto steht gelb, auch wenn der Zeiger woanders ist (z. B. auf LACK)
    farbeText: () => ((api.autoWahl ? api.autoWahl().modell : AUTOS[auswahl.auto].id) === a.id ? M.farbeWert : M.farbeText),
    // M8d: bestätigen = dieses Auto wählen, die Garage bleibt offen (schon gewählt: nichts zu tun, nur der Ton)
    // M8e: dazu heult der Motor kurz auf, statt des Bestätigungstons (ohne Ton: der Bestätigungston wie bisher)
    aktion: () => { if (api.autoWechseln) api.autoWechseln(a.id); return api.aufheulen && api.aufheulen() ? 'ohneTon' : undefined; },
  });
  const lackZeile = {
    typ: 'auswahl', text: () => '', lack: true,
    optionen: () => modellJetzt().lackierungen.map((n) => ({ wert: n, text: `lack.${n}` })),
    lesen: () => (api.autoModell ? api.autoModell().lackName : modellJetzt().lackierungen[0]),
    setzen: (w) => { if (api.autoWechseln) api.autoWechseln(api.autoWahl().auto, w); },
    probe: (w) => { const l = lackVon(w); return [l.lack, l.streifen0 || l.akzent || l.unten].filter(Boolean); },
  };
  // M13b: Lampenbatterie, gilt für alle Autos; die Vorschau zeigt sie sofort am Auto
  const batterieZeile = {
    typ: 'auswahl', text: () => '', batterie: true,
    optionen: () => ['auto', 'an', 'aus'].map((w) => ({ wert: w, text: `wert.${w}` })),
    lesen: () => einstellungen.batterie, setzen: (w) => setze('batterie', w),
  };
  const autoSeite = {
    id: 'auto', bild3d: garage, titel: 'garage.titel', breite: GA.tafelBreite, spalte: GA.spalte, minHoehe: GA.tafelHoehe,
    // der Zeiger beginnt beim gewählten Auto
    get start() { return Math.max(0, AUTOS.findIndex((a) => a.id === (api.autoWahl ? api.autoWahl().modell : AUTOS[auswahl.auto].id))); },
    eintraege: () => [
      ...AUTOS.map(autoZeile),
      leer(4), { typ: 'gruppe', text: 'garage.lack' }, lackZeile, leer(2), { typ: 'gruppe', text: 'garage.batterie' }, batterieZeile, leer(2), ZURUECK,
    ],
    zeichneRechts: garageRechts,
    // M8e: Hinweiszeile unten (wie wählt man?), mit der Taste der zuletzt benutzten Eingabe (Gamepad: A)
    // (M9a: nach Touch "A ODER ANTIPPEN")
    hinweis: () => t(menue.seite === autoSeite && (autoSeite.eintraege()[menue.wahl] || {}).batterie ? (einstellungen.batterie === 'auto' ? 'garage.batterieHinweisAuto' : 'garage.batterieHinweis') : menue.letzteEingabe === 'gamepad' ? 'garage.hinweisPad' : menue.letzteEingabe === 'touch' ? 'garage.hinweisTouch' : 'garage.hinweis'),
  };
  // --- AUTO und LACK direkt in der Zeile (M13f, Seiten EINZELETAPPE und RALLY): links/rechts wechselt sofort, ohne Umweg über die Garage.
  // Dazu eine kleine drehende Vorschau: seite.bild3d = { art: 'auto', rahmen (Pixel im 320x180-Raster), vorschauId(), lack() (null = der gemerkte) },
  // main.js zeichnet das 3D-Bild in den Rahmen (wie in der Garage)
  const autoWahlZeilen = [
    {
      typ: 'auswahl', text: 'menue.auto', hinweis: () => t(`auto.${modellJetzt().id}.daten2`),
      optionen: () => AUTOS.map((a) => ({ wert: a.id, text: a.name })),
      lesen: () => modellJetzt().id, setzen: (id) => { if (api.autoWechseln) api.autoWechseln(id); },
    },
    { ...lackZeile, text: 'menue.lack' },
  ];
  const autoBild = (id = () => modellJetzt().id, lack = () => null) => ({ art: 'auto', rahmen: null, vorschauId: id, lack });
  // Rahmen für die Vorschau malen und merken
  function autoRahmen(c, bild, x, y, b, h) {
    bild.rahmen = { x, y, b, h };
    c.fillStyle = M.farbeRand; c.globalAlpha = 0.5; c.fillRect(x - 1, y - 1, b + 2, h + 2); c.globalAlpha = 1;
    c.fillStyle = GA.hintergrund; c.fillRect(x, y, b, h);
  }

  // --- EINZELETAPPE (M13f, ersetzt STARTEN und ETAPPE; Liste seit M10b): Strecke, Zeit, Wetter, Auto, Lack und LOS!, rechts die Karte
  // der markierten Strecke und das Auto. Eine andere Strecke bestätigen lädt kurz neu und kommt genau hierher zurück.
  const ES = M.etappenSeite;
  const besteZeit = (info) => { const z = info.etappe ? ladeGesamtTop(info.etappe, 1)[0] : null; return z ? formatZeit(z.zeit) : t('etappe.keineZeit'); };
  const sprungText = (info) => { const r = info.etappeName ? ladeSprungRekord(info.etappeName) : null; return r ? t('etappe.sprung', { weite: Math.round(r.weite) }) : ''; }; // M10c.1
  const etappenZeile = (info) => ({
    typ: 'info', waehlbar: true, hoehe: ES.strecke, etappeId: info.id, // (etappeId: für Tests)
    breite: () => ES.spalte - 16, hinweis: () => t(info.id === aktuelleInfo().id ? 'etappe.gewaehlt' : 'etappe.hinweis'),
    inhalt: () => (info.status === 'da' ? `${t(info.name)} ${t(info.untergrund)} ${info.laengeKm.toFixed(1)} KM ${besteZeit(info)} ${sprungText(info)}`.trim() : info.id),
    zeichne(c, x, y, b, w) {
      const gewaehlt = info.id === aktuelleInfo().id, farbe = w ? M.farbeAuswahl : gewaehlt ? M.farbeWert : M.farbeText;
      if (gewaehlt) { c.fillStyle = M.farbeWert; c.fillRect(x + 5 - 9, y, 2, ES.strecke - 1); } // gelber Balken = diese Strecke ist geladen
      if (w) pixelText(c, '▶', x, y + 1, 1, M.farbeAuswahl);
      if (info.status !== 'da') {
        pixelText(c, info.id.toUpperCase(), x + 10, y + 1, 1, farbe);
        pixelText(c, t(info.status === 'fehler' ? 'etappe.kaputt' : 'etappe.laedt'), x + b, y + 1, 1, M.farbeHinweis, 'rechts');
        return;
      }
      pixelText(c, t(info.name), x + 10, y + 1, 1, farbe);
      pixelText(c, besteZeit(info), x + b, y + 1, 1, farbe, 'rechts');
    },
    aktion: () => {
      if (info.status !== 'da') return 'ohneTon';
      if (info.id === aktuelleInfo().id) { menue.waehleZeile('menue.los'); return undefined; } // schon gewählt: weiter zu LOS!
      menue.zeigeMeldung(t('etappe.wechsel'), M.farbeTitel);
      waehleEtappe(info.id);
      return undefined;
    },
  });
  // M16a: Belag und Länge der markierten Strecke (steht der Zeiger woanders: der geladenen) in einer Zeile unter der Liste
  const markierteInfo = () => { const e = einzelSeite.eintraege()[menue.wahl]; return (e && e.etappeId && ETAPPEN_INFO.find((i) => i.id === e.etappeId)) || aktuelleInfo(); };
  const etappenInfoZeile = {
    typ: 'info', hoehe: ES.info, breite: () => ES.spalte - 16,
    inhalt: () => { const i = markierteInfo(); return i.status === 'da' ? `${t(i.untergrund)} · ${i.laengeKm.toFixed(1)} KM` : ''; },
    zeichne(c, x, y) { pixelText(c, etappenInfoZeile.inhalt(), x + 10, y, 1, M.farbeHinweis); },
  };
  // rechts: Karte der markierten Strecke (einmal gemalt, hier nur hineinkopiert), darunter der Sprungrekord und das Auto
  function einzelRechts(c, x, y, b, h) {
    const info = markierteInfo();
    const kb = (b - M.innen - 4) & ~1, kh = ES.kartenHoehe, kx = x + 2, ky = y + 1;
    c.fillStyle = M.farbeRand; c.globalAlpha = 0.5; c.fillRect(kx - 1, ky - 1, kb + 2, kh + 2); c.globalAlpha = 1;
    const karte = vorschauKarte(info, kb, kh);
    if (karte) c.drawImage(karte, kx, ky);
    else { c.fillStyle = CONFIG.menue.etappenKarte.grund; c.fillRect(kx, ky, kb, kh); pixelText(c, t(info.status === 'fehler' ? 'etappe.kaputt' : 'etappe.laedt'), kx + kb / 2, ky + kh / 2 - 3, 1, M.farbeHinweis, 'mitte'); }
    pixelText(c, sprungText(info), kx + kb / 2, ky + kh + 4, 1, M.farbeHinweis, 'mitte');
    autoRahmen(c, einzelSeite.bild3d, kx, ky + kh + 15, kb, ES.autoHoehe);
  }
  // M13a: Tageszeit für alle Etappen; die Welt dahinter färbt sich sofort um. Nie gewählt = heutiger Look der Strecke
  const zeitWahlZeile = {
    typ: 'auswahl', text: 'etappe.zeit', hinweis: () => t(einstellungen.zeit === 'zufall' ? 'etappe.zufallHinweis' : 'etappe.zeitHinweis'),
    optionen: () => [...ZEITEN, 'zufall'].map((z) => ({ wert: z, text: `zeit.${z}` })),
    lesen: () => einstellungen.zeit || HEUTE, setzen: (w) => setze('zeit', w),
  };
  // M13c: Wetter für alle Etappen, mit jeder Zeit kombinierbar; wie bei der Zeit sofort zu sehen und gemerkt
  const wetterWahlZeile = {
    typ: 'auswahl', text: 'etappe.wetter', hinweis: () => t(einstellungen.wetter === 'zufall' ? 'etappe.zufallHinweis' : NASS_ART === 'sandsturm' ? 'etappe.sandHinweis' : 'etappe.wetterHinweis'),
    optionen: () => WETTER_WAHL.map((w) => ({ wert: w, text: `wetter.${w === 'regen' ? NASS_ART : w}` })),
    lesen: () => einstellungen.wetter, setzen: (w) => setze('wetter', w),
  };
  // M14: Schäden am Auto, nur für die Einzeletappe (in der Rally immer)
  const schadenZeile = { typ: 'umschalter', text: 'etappe.schaeden', hinweis: 'etappe.schaedenHinweis', lesen: () => einstellungen.schaeden, setzen: (b) => setze('schaeden', b) };
  // M15: Geisterauto: wer fährt mit? Links vom Wert seine Zeit, in der Hinweiszeile sein Auto. Freunde stehen nur bei ihrer Strecke
  const geistEtappe = () => aktuelleInfo().etappe, geistNass = () => einstellungen.wetter === 'regen', geistJetzt = () => gewaehlt(einstellungen.geist, geistEtappe(), modellJetzt().id, geistNass());
  const zeitKurz = (z) => formatZeit(z).replace(/^0/, ''), freundName = (g) => g.name || t('geist.freund');
  const geistZeile = {
    typ: 'auswahl', text: 'etappe.geist',
    hinweis: () => { const { art, geist } = geistJetzt(); return art === 'aus' ? t('geist.hinweisAus') : art === 'best' && einstellungen.wetter === 'zufall' ? t('geist.hinweisWetter') : geist ? `${t(`auto.${geist.auto}.name`)} · ${t(`wetter.${geist.nass ? NASS_ART : 'trocken'}`)}` : t('geist.hinweisKeiner'); },
    optionen: () => [...['aus', 'best', 'letzter'].map((w) => ({ wert: w, text: `geist.${w}` })), ...freunde(geistEtappe()).map((f) => ({ wert: f.name, text: () => freundName(f.geist) }))],
    lesen: () => { const a = geistJetzt().art; return a === 'freund' ? einstellungen.geist : a; }, setzen: (w) => setze('geist', w),
    neben: () => { const { art, geist } = geistJetzt(); return art === 'aus' || (art === 'best' && einstellungen.wetter === 'zufall') ? null : geist ? { text: zeitKurz(geist.zeit), farbe: M.farbeText } : { text: t('geist.keiner'), farbe: M.farbeHinweis }; },
  };
  const flach = (e) => ({ ...e, hoehe: ES.zeile });
  const einzelSeite = {
    id: 'einzel', titel: 'etappe.titel', breite: ES.breite, spalte: ES.spalte, bild3d: autoBild(),
    // beim Öffnen: die anderen Strecken laden (nur Daten), Zeiger auf LOS!
    get start() {
      ladeAlleInfos().then(() => menue.neuZeichnen());
      return einzelSeite.eintraege().findIndex((e) => e.text === 'menue.los');
    },
    eintraege: () => [
      ...ETAPPEN_INFO.map(etappenZeile), etappenInfoZeile, ...[zeitWahlZeile, wetterWahlZeile, schadenZeile, ...autoWahlZeilen, geistZeile].map(flach), leer(1),
      { typ: 'aktion', knopf: true, text: 'menue.los', aktion: () => api.starten() }, ZURUECK,
    ],
    zeichneRechts: einzelRechts,
  };

  // --- FAHREN (M13f): zwei grosse Kacheln, die zuletzt benutzte ist vorgewählt ---
  const kachel = (modus, seite) => ({
    text: `fahren.${modus}`, zeile: `fahren.${modus}Zeile`, bild: (c, x, y, b, h) => zeichneKachelBild(c, modus, x, y, b, h),
    aktion: () => { setze('modus', modus); menue.oeffne(seite()); },
  });
  const fahrenSeite = {
    id: 'fahren', titel: 'menue.fahren', breite: M.kachelSeite.breite, get startPlatz() { return einstellungen.modus === 'rally' ? 1 : 0; },
    eintraege: [{ typ: 'kacheln', hoehe: M.kachelSeite.hoehe, kacheln: [kachel('einzel', () => einzelSeite), kachel('rally', () => api.rallySeiten().menue)] }, leer(4), ZURUECK],
  };

  // --- Bestzeiten (seit M5b gefüllt). M8h: eine Seite mit oben der GESAMT TOP 3 (alle Autos, je Zeile der Kurzname)
  // und darunter den TOP 10 eines Autos; Links/Rechts (Tastatur, Gamepad, Klick auf die Pfeile) wechselt das Auto.
  // Der gerade eingetragene Lauf ist orange hervorgehoben (nur bis zum nächsten Start, api.markiert(), Schlüssel Auto + Datum).
  // Platz: Das Menü ist in jeder Pixelgrösse 320x180, die Tafel höchstens 172 hoch. Damit 3 + 10 Zeilen ohne Rollen passen,
  // sind die Zeit-Zeilen 8 Pixel hoch (bis 0.8g 9) und die Etappe steht rechts in der Kopfzeile der Gesamtwertung.
  // Wie die Etappenliste: je Etappe eine eigene Liste (weitere Etappen brauchen keinen Umbau).
  const LUECKE = 12;
  const ZEIT_LUECKE = 6; // M13a: Abstand Zeit – Kürzel der Tageszeit
  // M13c: kleines Zeichen für Regen (Tropfen), Schneesturm (Flocke) und Sandsturm (Wellen, M16a) neben dem Kürzel, 5 x 7 Pixel; trocken: nichts
  const WETTER_BILD = { regen: ['..#..', '..#..', '.###.', '.###.', '#####', '#####', '.###.'], schneesturm: ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'], sandsturm: ['.##.#', '#..#.', '.....', '.##.#', '#..#.', '.....', '.##.#'] }, WETTER_B = 5, WETTER_LUECKE = 3;
  const zeichneWetter = (c, w, x, y) => { const b = WETTER_BILD[w]; if (!b) return; c.fillStyle = CONFIG.wetter.zeichen[w]; b.forEach((z, j) => { for (let i = 0; i < z.length; i++) if (z[i] === '#') c.fillRect(x + i, y + j, 1, 1); }); };
  const ZEIT_ZEILE = 8; // Höhe einer Zeit-Zeile (Pixelschrift 7 hoch, 1 Pixel Abstand)
  const spaltenZeiten = () => ({
    a: Math.max(textBreite(t('bestzeiten.platz')), textBreite('10.')),
    b: Math.max(textBreite(t('bestzeiten.zeit')), textBreite('00:00.00')),
    c: Math.max(textBreite(t('bestzeiten.datum')), textBreite(formatDatum('2026-12-31T12:00:00Z', aktuelleSprache()))),
    e: Math.max(...ZEITEN.map((z) => textBreite(t(`zeit.kurz.${z}`)))), // M13a: Kürzel der Tageszeit
    d: Math.max(textBreite(t('bestzeiten.auto')), textBreite('PROTO'), ...Object.values(AUTO_MODELLE).map((m) => textBreite(m.kurz))),
  });
  const breiteZeiten = () => { const s = spaltenZeiten(); return s.a + s.b + s.d + s.c + 3 * LUECKE + s.e + ZEIT_LUECKE + WETTER_B + WETTER_LUECKE; };
  // Kopfzeile einer Liste: links die Überschrift (hellblau), rechts optional ein Zusatz (grau, z. B. die Etappe)
  const kopfZeiten = (links, rechts = null) => ({
    typ: 'info', hoehe: 10, breite: () => Math.max(breiteZeiten(), textBreite(t(links)) + (rechts ? LUECKE + textBreite(rechts()) : 0)),
    inhalt: () => (rechts ? `${t(links)} ${rechts()}` : t(links)), kopf: true, // (für Tests)
    zeichne(c, x, y, b) {
      const bz = Math.max(breiteZeiten(), textBreite(t(links)) + (rechts ? LUECKE + textBreite(rechts()) : 0));
      const x0 = x + Math.round((b - bz) / 2);
      pixelText(c, t(links), x0, y + 1, 1, M.farbeGruppe);
      if (rechts) pixelText(c, rechts(), x0 + bz, y + 1, 1, M.farbeHinweis, 'rechts');
    },
  });
  // Kurzname des Autos in der Gesamtwertung (PROTO = Vergleichsprofil; ohne gültige Id, z. B. Zeiten von vor M8a: --)
  const autoName = (id) => (id != null && kurzName(id)) || '--';
  // Eine Zeit: Platz | Zeit | Auto (nur in der Gesamtwertung) | Datum
  // M13a: dahinter das Kürzel der Tageszeit (M, T, A) in ihrer Farbe; alte Zeiten zählen zum heutigen Look der Strecke
  const zeitVon = (z) => (ZEITEN.includes(z.tageszeit) ? z.tageszeit : (ETAPPEN_INFO[bestEtappe] || aktuelleInfo()).zeitHeute || HEUTE);
  const zeitZeile = (z, platz, neu, mitAuto) => ({
    typ: 'info', hoehe: ZEIT_ZEILE, breite: breiteZeiten, neu, // (neu: für Tests)
    inhalt: () => `${platz}. ${formatZeit(z.zeit)} ${formatDatum(z.datum, aktuelleSprache())}`,
    tageszeit: () => zeitVon(z), wetter: () => z.wetter, // (für Tests)
    autoKurz: mitAuto ? () => autoName(z.auto) : null, // M8c (für Tests): Kurzname des Autos in dieser Zeile
    zeichne(c, x, y, b) {
      const s = spaltenZeiten(), x0 = x + Math.round((b - breiteZeiten()) / 2);
      const farbe = neu ? RA.farbeNeu : M.farbeText;
      if (neu) { c.fillStyle = M.farbeAuswahlGrund; c.fillRect(x - 4, y, b + 8, ZEIT_ZEILE); }
      pixelText(c, `${platz}.`, x0 + s.a, y + 1, 1, neu ? farbe : M.farbeWert, 'rechts');
      pixelText(c, formatZeit(z.zeit), x0 + s.a + LUECKE, y + 1, 1, farbe);
      const zt = zeitVon(z), xz = x0 + s.a + LUECKE + s.b + ZEIT_LUECKE, xa = xz + s.e + WETTER_LUECKE + WETTER_B + LUECKE;
      pixelText(c, t(`zeit.kurz.${zt}`), xz, y + 1, 1, CONFIG.tageszeit.zeichen[zt]);
      zeichneWetter(c, z.wetter, xz + s.e + WETTER_LUECKE, y + 1); // M13c
      if (mitAuto) pixelText(c, autoName(z.auto), xa, y + 1, 1, neu ? farbe : M.farbeGruppe);
      pixelText(c, formatDatum(z.datum, aktuelleSprache()), xa + s.d + LUECKE, y + 1, 1, neu ? farbe : M.farbeHinweis);
    },
  });
  let bestAuto = 0; // Nummer in AUTOS: wessen Top 10 die Seite zeigt
  // M10b: welche Etappe die Seite zeigt (Nummer in ETAPPEN_INFO); Links/Rechts in der Zeile ETAPPE wechselt
  let bestEtappe = 0;
  const etappeWahlZeile = {
    typ: 'auswahl', text: 'bestzeiten.gesamt', etappeWahl: true, kopf: true,
    inhalt: () => { const i = ETAPPEN_INFO[bestEtappe]; return `${t('bestzeiten.gesamt')} ${i && i.status === 'da' ? t(i.name) : ''}`.trim(); }, // (für Tests, wie die alte Kopfzeile)
    optionen: () => ETAPPEN_INFO.map((info, i) => ({ wert: i, text: () => (info.status === 'da' ? t(info.name) : info.id.toUpperCase()) })),
    lesen: () => bestEtappe, setzen: (w) => { bestEtappe = w; },
  };
  const autoWahlZeile = {
    typ: 'auswahl', text: 'bestzeiten.auto',
    optionen: () => AUTOS.map((a, i) => ({ wert: i, text: a.name })),
    lesen: () => bestAuto, setzen: (w) => { bestAuto = w; },
  };
  const top10Kopf = { typ: 'info', hoehe: 0, breite: 0, kopf: true, inhalt: () => t('bestzeiten.top10'), zeichne(c, x, y) { pixelText(c, t('bestzeiten.top10'), x + 10 + textBreite(t('bestzeiten.auto')) + LUECKE, y - 9, 1, M.farbeGruppe); } };
  const bestzeitenSeite = {
    id: 'bestzeiten', titel: 'bestzeiten.titel',
    // beim Öffnen (menue.oeffne liest start einmal): Auto = das eben gefahrene (markierter Lauf), sonst das der Garage.
    // M10b: Zeiger auf AUTO (Nummer in der Liste; davor steht die Zeile ETAPPE)
    get start() {
      const mark = api.markiert ? api.markiert() : null;
      const i = mark ? AUTOS.findIndex((a) => a.id === mark.auto) : -1;
      bestAuto = i >= 0 ? i : auswahl.auto;
      bestEtappe = Math.max(0, ETAPPEN_INFO.findIndex((x) => x.id === aktuelleInfo().id)); // M10b: die gefahrene Etappe
      ladeAlleInfos().then(() => menue.neuZeichnen());
      // Zeiger wie bisher auf AUTO (die Zeile ETAPPE darüber erreicht man mit Pfeil hoch)
      return Math.max(0, bestzeitenSeite.eintraege().indexOf(autoWahlZeile));
    },
    eintraege: () => {
      const info = ETAPPEN_INFO[bestEtappe] || aktuelleInfo();
      const etappe = { id: info.etappe || '', name: info.name || 'etappe.laedt' }; // (M10b: gewählte Etappe der Seite)
      const auto = AUTOS[bestAuto] || AUTOS[0];
      const mark = api.markiert ? api.markiert() : null;
      const neu = (z) => !!mark && mark.etappe === etappe.id && mark.datum === z.datum && mark.auto === z.auto;
      const gesamt = ladeGesamtTop(etappe.id);
      const liste = ladeBestzeiten(etappe.id, auto.id);
      // Kürzere Listen werden mit Leerraum auf 3 bzw. 10 Zeilen aufgefüllt: die Tafel bleibt gleich hoch, AUTO und
      // ZURÜCK springen beim Umschalten nicht (sonst trifft ein zweiter Mausklick daneben)
      const block = (zeilen, leerText, n) => {
        const l = zeilen.length ? zeilen : [textZeile(leerText, M.farbeHinweis, true)];
        const rest = n * ZEIT_ZEILE - l.reduce((h, e) => h + e.hoehe, 0);
        return rest > 0 ? [...l, leer(rest)] : l;
      };
      return [
        etappeWahlZeile, // (M10b: Kopf der Gesamtwertung und Etappen-Umschalter in einer Zeile, sonst rollt die Seite)
        ...block(gesamt.map((z, i) => zeitZeile(z, i + 1, neu(z), true)), 'bestzeiten.leer', GESAMT_ANZAHL),
        leer(2),
        autoWahlZeile,
        top10Kopf, // (M13d: steht in der Zeile AUTO, so hat unten der Weg zur Rally-Bestenliste Platz)
        ...block(liste.map((z, i) => zeitZeile(z, i + 1, neu(z), false)), 'bestzeiten.leerAuto', BESTZEITEN_ANZAHL),
        { typ: 'kacheln', flach: true, text: 'rally.bestenliste', hoehe: 11, kacheln: [{ text: 'rally.bestenliste', aktion: () => menue.oeffne(api.rallySeiten().besten) }, { text: 'datei.knopf', aktion: () => menue.oeffne(geistSeiten.seite) }] }, // M13d, M15: zwei Knöpfe nebeneinander
        ZURUECK,
      ];
    },
  };

  // --- Rückfrage "SICHER?" (M5a, seit M5b für mehrere Fragen): text = Erklärung, ja = was JA tut. NEIN ist vorgewählt
  // (zusatz, M13d: zweite Zeile, z. B. „der Spielstand bleibt“; farbe = Farbe der ersten Zeile)
  const frageSeite = (text, ja, zusatz = null, farbe = M.farbeHinweis) => ({
    id: 'frage', titel: 'frage.titel', start: zusatz ? 4 : 3,
    eintraege: [
      textZeile(text, farbe, true), ...(zusatz ? [textZeile(zusatz, M.farbeHinweis, true)] : []), leer(3),
      { typ: 'aktion', text: 'frage.ja', aktion: ja },
      { typ: 'aktion', text: 'frage.nein', aktion: () => menue.schliesse() },
    ],
  });
  // Bestzeiten löschen (Einstellungen, Gruppe DATEN): alle Etappen, danach kurze Meldung
  const loeschFrage = frageSeite('frage.loeschen', () => {
    loescheBestzeiten(); loescheEigene(); /* (M15: die eigenen Geister, nicht die der Freunde) */ loescheBeste(); // (M13d: auch die Rally-Bestenliste)
    menue.schliesse();
    menue.zeigeMeldung(t('einst.geloescht'), M.farbeTitel);
  });

  // --- Einstellungen ---
  const R = M.aufloesungen;
  const prozent = (w) => `${Math.round(w * 100)}%`;
  const tastenSeite = {
    id: 'tasten', titel: 'tasten.titel', hinweis: 'tasten.hinweis',
    eintraege: [
      {
        typ: 'info', hoehe: 9, breite: 0,
        zeichne(c, x, y, b) {
          // Spaltenköpfe über den Tasten-Feldern (rechtsbündig wie die Felder)
          pixelText(c, t('tasten.kopf1'), x + b - 56 - 4 - 28, y, 1, M.farbeGruppe, 'mitte');
          pixelText(c, t('tasten.kopf2'), x + b - 28, y, 1, M.farbeGruppe, 'mitte');
        },
      },
      ...AKTIONEN.map((a) => ({ typ: 'taste', aktion: a })),
      // M11d: Gamepad-Knopf für KAMERA WECHSELN (nur Knöpfe, die im Rennen sonst nichts tun: kein Konflikt möglich)
      {
        typ: 'auswahl', text: 'tasten.kameraKnopf',
        optionen: () => M.gamepad.kameraKnoepfe.map((k) => ({ wert: k, text: () => knopfName(k) })),
        lesen: () => einstellungen.kameraKnopf, setzen: (w) => { if (w === einstellungen.lichtKnopf) setze('lichtKnopf', einstellungen.kameraKnopf); setze('kameraKnopf', w); }, // (M13b: schon beim Licht? tauschen)
      },
      { // M13b: Gamepad-Knopf für LICHT (gleiche Auswahl, nie derselbe wie die Kamera: dann wird getauscht)
        typ: 'auswahl', text: 'tasten.lichtKnopf',
        optionen: () => M.gamepad.kameraKnoepfe.map((k) => ({ wert: k, text: () => knopfName(k) })),
        lesen: () => einstellungen.lichtKnopf, setzen: (w) => { if (w === einstellungen.kameraKnopf) setze('kameraKnopf', einstellungen.lichtKnopf); setze('lichtKnopf', w); },
      },
      leer(3),
      { typ: 'aktion', text: 'tasten.standard', aktion: () => { tastenStandard(); menue.zeigeMeldung(t('tasten.zurueckgesetzt'), M.farbeTitel); } },
      ZURUECK,
    ],
  };
  // VOLLBILD (M9a): ohne Vollbild im Browser (iPhone-Safari) kein wirkungsloser Schalter, sondern ein Hinweis
  const vollbildGeht = () => (api.vollbildGeht ? api.vollbildGeht() : true);
  const vollbildHinweis = () => (webAppModus() ? 'einst.vollbildWebApp' : 'einst.vollbildHome');
  const vollbildEintrag = {
    get typ() { return vollbildGeht() ? 'umschalter' : 'aktion'; },
    text: 'einst.vollbild',
    get hinweis() { return vollbildGeht() ? undefined : vollbildHinweis(); },
    lesen: () => einstellungen.vollbild, setzen: (b) => { setze('vollbild', b); api.vollbild(b, true); },
    wert: () => t(webAppModus() ? 'wert.webApp' : 'wert.homeBildschirm'),
    aktion: () => { menue.zeigeMeldung(t(vollbildHinweis()), M.farbeTitel); return 'ohneTon'; }, // schaltet nichts
  };
  // M9a.1: AUTO-GAS (und HAPTIK) nur im Touch-Modus, direkt nach TOUCH-STEUERUNG (am Desktop alles wie bisher)
  // M9a.2: HAPTIK und HAPTIK TESTEN nur, wo das Gerät vibrieren kann (navigator.vibrate, Android; nicht auf dem iPhone)
  const haptikEintraege = [
    {
      typ: 'auswahl', text: 'einst.haptik', hinweis: 'einst.haptikHinweis',
      optionen: () => [{ wert: 'aus', text: 'wert.aus' }, { wert: 'knoepfe', text: 'wert.knoepfe' }, { wert: 'voll', text: 'wert.voll' }],
      lesen: () => einstellungen.haptik, setzen: (w) => setze('haptik', w),
    },
    // ein Tick zum Ausprobieren (läuft im Touch-Ereignis: A oder Antippen); die Meldung sagt, welcher Weg es war
    { typ: 'aktion', text: 'einst.haptikTesten', hinweis: 'einst.haptikTestenHinweis', aktion: () => { menue.zeigeMeldung(t(`haptik.${testTick()}`), M.farbeTitel); } },
  ];
  const nurTouch = [
    // M9a.2: Knopfgrösse und Layout (wirken sofort, die Knöpfe sind hier zu sehen)
    {
      typ: 'auswahl', text: 'einst.knopfGroesse', hinweis: 'einst.knopfGroesseHinweis',
      optionen: () => [{ wert: 'klein', text: 'wert.klein' }, { wert: 'normal', text: 'wert.normal' }, { wert: 'gross', text: 'wert.gross' }],
      lesen: () => einstellungen.knopfGroesse, setzen: (w) => setze('knopfGroesse', w),
    },
    {
      typ: 'auswahl', text: 'einst.touchLayout', hinweis: 'einst.touchLayoutHinweis',
      optionen: () => [{ wert: 'normal', text: 'wert.normal' }, { wert: 'gespiegelt', text: 'wert.gespiegelt' }],
      lesen: () => einstellungen.touchLayout, setzen: (w) => setze('touchLayout', w),
    },
    { typ: 'umschalter', text: 'einst.autoGas', hinweis: 'einst.autoGasHinweis', lesen: () => einstellungen.touchAutoGas, setzen: (b) => setze('touchAutoGas', b) },
    ...(haptikMoeglich() ? haptikEintraege : []),
  ];
  // M13f: EINSTELLUNGEN in fünf Untermenüs (auch aus der Pause genau gleich). Nur GRAFIK ist zu lang für eine Tafel und rollt
  const grafikListe = [
      { typ: 'gruppe', text: 'einst.bild' },
      vollbildEintrag,
      {
        typ: 'auswahl', text: 'einst.aufloesung', hinweis: 'einst.aufloesungHinweis',
        // M10c.1: AUTO (Standard), dann fest von gross nach klein; AUTO wählen beginnt wieder bei 640x360
        optionen: () => [{ wert: 'auto', text: () => t('wert.auto') }, ...R.map((r, i) => ({ wert: i, text: () => `${r[0]}X${r[1]}` })).reverse()],
        lesen: () => (einstellungen.aufloesungAuto !== false ? 'auto' : einstellungen.aufloesung),
        setzen: (w) => { if (w === 'auto') { setze('autoStufe', R.length - 1); setze('aufloesungAuto', true); } else setze('aufloesung', w); },
      },
      // M10b.2: Kunst-Schatten an/aus (wirkt nur auf Strecken mit Schatten; schwächere Handys schalten ihn ab)
      { typ: 'umschalter', text: 'einst.schatten', hinweis: 'einst.schattenHinweis', lesen: () => einstellungen.schatten, setzen: (b) => setze('schatten', b) },
      { typ: 'umschalter', text: 'einst.fps', lesen: () => einstellungen.fps, setzen: (b) => setze('fps', b) },
      { typ: 'gruppe', text: 'einst.hud' },
      // M16a: HUD AN/AUS (alle Geräte, derselbe Wert wie Taste H, bleibt gespeichert)
      {
        typ: 'umschalter', text: 'einst.hudAn',
        hinweis: () => (touchAn() ? t('einst.hudAnHinweisTouch') : t('einst.hudAnHinweis', { taste: tastenName(einstellungen.tasten.hud[0]) })),
        lesen: () => einstellungen.hudAn, setzen: (b) => setze('hudAn', b),
      },
      // M9a.2: HUD-GRÖSSE (alle Geräte, sofort, auch in der Pause)
      {
        typ: 'auswahl', text: 'einst.hudGroesse', hinweis: 'einst.hudGroesseHinweis',
        optionen: () => [{ wert: 'klein', text: 'wert.klein' }, { wert: 'mittel', text: 'wert.mittel' }, { wert: 'gross', text: 'wert.gross' }],
        lesen: () => einstellungen.hudGroesse, setzen: (w) => setze('hudGroesse', w),
      },
      // M8g: TACHO = AUTO-STIL (jedes Auto sein eigener Tacho) oder KLASSISCH (der Tacho bis 0.8f für alle), sofort
      {
        typ: 'auswahl', text: 'einst.tacho', hinweis: 'einst.tachoHinweis',
        optionen: () => [{ wert: 'auto', text: 'wert.tachoAuto' }, { wert: 'klassisch', text: 'wert.tachoKlassisch' }],
        lesen: () => einstellungen.tacho, setzen: (w) => setze('tacho', w),
      },
      {
        typ: 'auswahl', text: 'einst.einheiten',
        optionen: () => [{ wert: 'kmh', text: 'einheit.kmh' }, { wert: 'mph', text: 'einheit.mph' }],
        lesen: () => einstellungen.einheit, setzen: (w) => setze('einheit', w),
      },
      { typ: 'umschalter', text: 'einst.minimap', lesen: () => einstellungen.minimap, setzen: (b) => setze('minimap', b) },
      { typ: 'umschalter', text: 'einst.schaden', hinweis: 'einst.schadenHinweis', lesen: () => einstellungen.schadenAnzeige, setzen: (b) => setze('schadenAnzeige', b) }, // M14
      { typ: 'umschalter', text: 'einst.vergleich', hinweis: 'einst.vergleichHinweis', lesen: () => einstellungen.vergleich, setzen: (b) => setze('vergleich', b) },
      {
        typ: 'auswahl', text: 'einst.vergleichMit',
        optionen: () => [{ wert: 'best', text: 'wert.bestzeit' }, { wert: 'letzter', text: 'wert.letzterLauf' }],
        lesen: () => einstellungen.vergleichMit, setzen: (w) => setze('vergleichMit', w),
      },
      {
        typ: 'umschalter', text: 'einst.paceNotes',
        hinweis: () => (touchAn() ? t('einst.paceNotesHinweisTouch') : t('einst.paceNotesHinweis', { taste: tastenName(einstellungen.tasten.notes[0]) })),
        lesen: () => api.paceNotes.anzeige.an, setzen: (b) => { if (b !== api.paceNotes.anzeige.an) api.paceNotes.umschalten(); },
      },
      { typ: 'gruppe', text: 'einst.kameraGruppe' },
      // M11d: STANDARD-KAMERA (neues Rennen und Neustart beginnen damit; im Rennen wechselt Taste C / KAM / Gamepad)
      {
        typ: 'auswahl', text: 'einst.kamera',
        hinweis: () => (touchAn() ? t('einst.kameraHinweisTouch') : t('einst.kameraHinweis', { taste: tastenName(einstellungen.tasten.kamera[0]) })),
        optionen: () => [{ wert: 'heck', text: 'kamera.heck' }, { wert: 'vogel', text: 'kamera.vogel' }, { wert: 'haube', text: 'kamera.haube' }, { wert: 'cockpit', text: 'kamera.cockpit' }], // (M12a: COCKPIT; Autos ohne Innenraum starten mit HAUBE)
        lesen: () => einstellungen.kamera, setzen: (w) => setze('kamera', w),
      },
      // M10c: filmische Kamera bei Sprüngen an/aus
      { typ: 'auswahl', text: 'einst.sprungkamera', hinweis: 'einst.sprungkameraHinweis', // M10c.2: drei Stufen
        optionen: () => [{ wert: 'aus', text: 'wert.aus' }, { wert: 'ruhig', text: 'wert.ruhig' }, { wert: 'normal', text: 'wert.normal' }],
        lesen: () => einstellungen.sprungkamera, setzen: (w) => setze('sprungkamera', w) },
      ZURUECK,
  ];
  const steuerungTouchListe = [
      { typ: 'aktion', text: 'einst.belegung', hinweis: 'einst.belegungHinweis', aktion: () => menue.oeffne(steuerungSeite) },
      { typ: 'aktion', text: 'einst.tasten', aktion: () => menue.oeffne(tastenSeite) },
      {
        typ: 'regler', text: 'einst.lenk', hinweis: 'einst.mitteHinweis', min: 0, max: M.lenkStufen.length - 1, schritt: 1,
        lesen: () => einstellungen.lenkStufe, setzen: (w) => setze('lenkStufe', w), anzeige: (w) => prozent(M.lenkStufen[w]),
      },
      {
        typ: 'regler', text: 'einst.totzone', hinweis: 'einst.mitteHinweis', min: 0, max: M.totzonen.length - 1, schritt: 1,
        lesen: () => einstellungen.totzoneStufe, setzen: (w) => setze('totzoneStufe', w), anzeige: (w) => prozent(M.totzonen[w]),
      },
      // M9a: Touch-Knöpfe AUTO (nur auf Touch-Geräten) / AN (immer, auch am Computer) / AUS
      {
        typ: 'auswahl', text: 'einst.touch', hinweis: 'einst.touchHinweis',
        optionen: () => [{ wert: 'auto', text: 'wert.auto' }, { wert: 'an', text: 'wert.an' }, { wert: 'aus', text: 'wert.aus' }],
        lesen: () => einstellungen.touch, setzen: (w) => setze('touch', w),
      },
      ...nurTouch,
      ZURUECK,
  ];
  const steuerungOhneTouch = steuerungTouchListe.filter((e) => !nurTouch.includes(e));
  const tonListe = [
      {
        typ: 'regler', text: 'einst.lautstaerke', hinweis: 'einst.lautHinweis', min: 0, max: 100, schritt: M.lautSchritt,
        lesen: () => einstellungen.lautstaerke, setzen: (w) => setze('lautstaerke', w), anzeige: (w) => `${w}%`,
      },
      // M7a.1: Signaltöne (Menü, Countdown, Checkpoint, Ziel) zusätzlich leiser/lauter
      {
        typ: 'regler', text: 'einst.signale', hinweis: 'einst.signaleHinweis', min: 0, max: 100, schritt: M.lautSchritt,
        lesen: () => einstellungen.signale, setzen: (w) => setze('signale', w), anzeige: (w) => `${w}%`,
      },
      // M7b: Musik (Menü, Pause, Zielbildschirm) zusätzlich leiser/lauter
      {
        typ: 'regler', text: 'einst.musik', hinweis: 'einst.musikHinweis', min: 0, max: 100, schritt: M.lautSchritt,
        lesen: () => einstellungen.musik, setzen: (w) => setze('musik', w), anzeige: (w) => `${w}%`,
      },
      ZURUECK,
  ];
  const sonstigesListe = [
      {
        typ: 'auswahl', text: 'einst.sprache',
        optionen: () => [{ wert: 'de', text: 'sprache.de' }, { wert: 'en', text: 'sprache.en' }],
        lesen: () => einstellungen.sprache, setzen: (w) => { setze('sprache', w); setzeSprache(w); },
      },
      // M5b: alle Bestzeiten löschen, mit Rückfrage
      { typ: 'aktion', text: 'einst.bestzeitenLoeschen', hinweis: 'einst.loeschenHinweis', aktion: () => menue.oeffne(loeschFrage) },
      ZURUECK,
  ];
  const einstGrafik = { id: 'einstGrafik', titel: 'einst.grafik', eintraege: grafikListe };
  const einstSteuerung = { id: 'einstSteuerung', titel: 'einst.steuerung', get eintraege() { return touchAn() ? steuerungTouchListe : steuerungOhneTouch; } }; // (Touch-Optionen nur im Touch-Modus)
  const einstTon = { id: 'einstTon', titel: 'einst.ton', eintraege: tonListe };
  const einstSonstiges = { id: 'einstSonstiges', titel: 'einst.sonstiges', eintraege: sonstigesListe };
  const profilSeiten = baueProfilSeiten({ menue, teile: { textZeile, leer, ZURUECK }, fertig: () => menue.zeige(haupt) }); // Profil (M13e, js/profil.js)
  const einstellungenSeite = {
    id: 'einstellungen', titel: 'einst.titel',
    eintraege: [
      { typ: 'aktion', text: 'einst.grafik', hinweis: 'einst.grafikHinweis', aktion: () => menue.oeffne(einstGrafik) },
      { typ: 'aktion', text: 'einst.steuerung', hinweis: () => t(touchAn() ? 'einst.steuerungHinweisTouch' : 'einst.steuerungHinweis'), aktion: () => menue.oeffne(einstSteuerung) },
      { typ: 'aktion', text: 'einst.ton', hinweis: 'einst.tonHinweis', aktion: () => menue.oeffne(einstTon) },
      { typ: 'aktion', text: 'menue.profil', hinweis: 'einst.profilHinweis', aktion: () => menue.oeffne(profilSeiten.profil) },
      { typ: 'aktion', text: 'einst.sonstiges', hinweis: 'einst.sonstigesHinweis', aktion: () => menue.oeffne(einstSonstiges) },
      ZURUECK,
    ],
  };
  // (für Tests: jede einzelne Einstellung, egal auf welcher Unterseite)
  const alleEinstellungen = () => [einstGrafik, einstSteuerung, einstTon, einstSonstiges].flatMap((x) => x.eintraege).filter((e) => e !== ZURUECK);

  // --- Steuerung: aktuelle Belegung (aus den Einstellungen) und Symbol-Legende ---
  const G = M.gamepad;
  const steuerZeilen = () => [
    ['aktion.gas', tastenVon('gas'), knopfName(G.gas)],
    ['aktion.bremse', tastenVon('bremse'), knopfName(G.bremse)],
    ['aktion.links', tastenVon('links'), t('pad.stickLinks')],
    ['aktion.rechts', tastenVon('rechts'), t('pad.stickLinks')],
    ['aktion.handbremse', tastenVon('handbremse'), knopfName(G.handbremse)],
    ['aktion.zurueck', tastenVon('zurueck'), knopfName(G.zurueck)],
    ['aktion.notes', tastenVon('notes'), t('pad.keiner')],
    ['aktion.hud', tastenVon('hud'), t('pad.keiner')],
    ['aktion.kamera', tastenVon('kamera'), knopfName(einstellungen.kameraKnopf)], // M11d
    ['aktion.licht', tastenVon('licht'), knopfName(einstellungen.lichtKnopf)], // M13b
    ['aktion.pause', tastenName('Escape'), knopfName(G.pause)],
    ['aktion.debug', 'F3', t('pad.keiner')],
  ];
  // Spalten: Aktion | Tastatur | Gamepad
  const spalten = () => {
    const z = steuerZeilen();
    const a = Math.max(...z.map((r) => textBreite(t(r[0])))), b = Math.max(textBreite(t('steuerung.tastatur')), ...z.map((r) => textBreite(r[1])));
    const g = Math.max(textBreite(t('steuerung.gamepad')), ...z.map((r) => textBreite(r[2])));
    return { a, b, g, breite: a + 8 + b + 8 + g };
  };
  const steuerZeile = (n) => ({
    typ: 'info', hoehe: n < 0 ? 10 : 9, breite: () => spalten().breite,
    inhalt: () => (n < 0 ? '' : steuerZeilen()[n].map((w, i) => (i ? w : t(w))).join(' | ')), // (für Tests)
    zeichne(c, x, y) {
      const s = spalten();
      if (n < 0) {
        pixelText(c, t('steuerung.tastatur'), x + s.a + 8, y + 1, 1, M.farbeGruppe);
        pixelText(c, t('steuerung.gamepad'), x + s.a + 8 + s.b + 8, y + 1, 1, M.farbeGruppe);
        return;
      }
      const r = steuerZeilen()[n];
      pixelText(c, t(r[0]), x, y + 1, 1, M.farbeText);
      pixelText(c, r[1], x + s.a + 8, y + 1, 1, M.farbeWert);
      pixelText(c, r[2], x + s.a + 8 + s.b + 8, y + 1, 1, M.farbeHinweis);
    },
  });

  // Legende: die Kacheln werden mit denselben Zeichenfunktionen gemalt wie im Rennen
  const LEGENDE = [
    [{ symbol: 'kurve56', richtung: 1, farbe: 'gruen', stufe: 6 }, 'legende.kurve56'],
    [{ symbol: 'kurve34', richtung: 1, farbe: 'gelb', stufe: 4 }, 'legende.kurve34'],
    [{ symbol: 'kurve12', richtung: 1, farbe: 'rot', stufe: 2 }, 'legende.kurve12'],
    [{ symbol: 'kehre', richtung: -1, farbe: 'rot', kehrenNr: 1, kehrenAnzahl: 4 }, 'legende.kehre'],
    [{ symbol: 'schikane', richtung: 1, farbe: 'gelb', stufe: 3 }, 'legende.schikane'],
    [{ symbol: 'kuppe', richtung: 1, farbe: 'weiss' }, 'legende.kuppe'],
    [{ symbol: 'sprung', richtung: 1, farbe: 'weiss' }, 'legende.sprung'], // M10c
    [{ symbol: 'eis', richtung: 1, farbe: 'weiss' }, 'legende.eis'], // M11a.1: Schneeflocke = Eis voraus
    [{ symbol: 'abgrund', richtung: 1, farbe: 'rot' }, 'legende.abgrund'], // M11c: Absturzkante
    [{ symbol: 'skifahrer', richtung: 1, farbe: 'gelb' }, 'legende.skifahrer'], // M11c: querende Skifahrer
    [{ symbol: 'abzweig', richtung: 1, farbe: 'gelb', stufe: 3 }, 'legende.abzweig'],
    [{ symbol: 'einmuendung', richtung: 1, farbe: 'gelb', stufe: 4 }, 'legende.einmuendung'],
    [{ symbol: 'ziel', richtung: 1, farbe: 'weiss' }, 'legende.ziel'],
    [{ symbol: 'kurve34', richtung: 1, farbe: 'gelb', stufe: 4, schneiden: 'schneiden' }, 'legende.schneiden'],
    [{ symbol: 'kurve34', richtung: -1, farbe: 'gelb', stufe: 3, schneiden: 'nichtSchneiden' }, 'legende.nichtSchneiden'],
    [{ symbol: 'kurve34', richtung: 1, farbe: 'gelb', stufe: 4, form: 'eng' }, 'legende.eng'],
    [{ symbol: 'kurve34', richtung: 1, farbe: 'gelb', stufe: 4, form: 'weit' }, 'legende.weit'],
    [{ symbol: 'kurve56', richtung: 1, farbe: 'gruen', stufe: 5, form: 'lang' }, 'legende.lang'],
    [{ symbol: 'kurve34', richtung: -1, farbe: 'gelb', stufe: 3, form: 'oeffnet' }, 'legende.oeffnet'],
    [{ symbol: 'kurve12', richtung: 1, farbe: 'rot', stufe: 2, form: 'ziehtZu' }, 'legende.ziehtZu'],
    [{ symbol: 'abzweig', richtung: 1, farbe: 'rot', stufe: 2, belag: 'schotter' }, 'legende.schotter'],
    [{ symbol: 'abzweig', richtung: -1, farbe: 'gelb', stufe: 3, belag: 'wiesenweg' }, 'legende.wiesenweg'],
    [{ symbol: 'abzweig', richtung: -1, farbe: 'gelb', stufe: 3, belag: 'schnee' }, 'legende.schnee'], // M11c: fehlte (Skigebiet)
  ];
  const KB = 40; // Zeiger + Spalte für die Kachel
  const legendeSeite = {
    id: 'symbole', titel: 'symbole.titel', hinweis: 'symbole.farben',
    eintraege: [
      ...LEGENDE.map(([k, text]) => ({
        typ: 'info', waehlbar: true, hoehe: 16, breite: () => KB + textBreite(t(text)),
        zeichne(c, x, y, b, w) {
          // dunkles Feld wie die Pace-Notes-Tafel im Rennen
          if (w) pixelText(c, '▶', x, y + 5, 1, M.farbeAuswahl);
          c.fillStyle = CONFIG.pacenotes.farbeTafel;
          c.fillRect(x + 9, y, kachelBreite(k) + 2, 16);
          zeichneKachel(c, k, x + 10, y + 1);
          pixelText(c, t(text), x + KB, y + 5, 1, w ? M.farbeAuswahl : M.farbeText);
        },
      })),
      leer(3), ZURUECK,
    ],
  };
  // M9a: Abschnitt TOUCH (Knopf | Aktion, dazu zwei Zeilen fürs Menü); im Touch-Modus oben, sonst nach SYMBOLE
  const TOUCH_ZEILEN = [
    ['touch.dpadLenken', 'aktion.lenken'], ['touch.dpadGas', 'aktion.gas'], ['touch.dpadBremse', 'aktion.bremse'],
    ['touch.r', 'aktion.handbremse'], ['touch.l', 'aktion.zurueck'], ['touch.start', 'aktion.pause'], // M9a.1: R/L getauscht
    ['touch.select', 'aktion.licht'], ['touch.kamera', 'aktion.kamera'], // M11d: KAM, M16a: SELECT = Licht
  ];
  const touchSpalte = () => Math.max(...TOUCH_ZEILEN.map((z) => textBreite(t(z[0]))));
  const touchZeile = ([knopf, aktion]) => ({
    typ: 'info', hoehe: 9, breite: () => touchSpalte() + 8 + textBreite(t(aktion)), inhalt: () => `${t(knopf)} | ${t(aktion)}`,
    zeichne(c, x, y) {
      pixelText(c, t(knopf), x, y + 1, 1, M.farbeWert);
      pixelText(c, t(aktion), x + touchSpalte() + 8, y + 1, 1, M.farbeText);
    },
  });
  const touchAbschnitt = [
    { typ: 'gruppe', text: 'steuerung.touch' }, ...TOUCH_ZEILEN.map(touchZeile), leer(2),
    textZeile('steuerung.touchMenue', M.farbeHinweis), textZeile('steuerung.touchTippen', M.farbeHinweis),
  ];
  const tastaturAbschnitt = [steuerZeile(-1), ...steuerZeilen().map((_, n) => steuerZeile(n))];
  const symboleKnopf = { typ: 'aktion', text: 'steuerung.symbole', aktion: () => menue.oeffne(legendeSeite) };
  const steuerungDesktop = [...tastaturAbschnitt, leer(4), symboleKnopf, leer(6), ...touchAbschnitt, leer(4), ZURUECK];
  const steuerungTouch = [...touchAbschnitt, leer(4), symboleKnopf, leer(6), ...tastaturAbschnitt, leer(4), ZURUECK];
  const steuerungSeite = {
    id: 'steuerung', titel: 'steuerung.titel', rollenWahl: true,
    get eintraege() { return touchAn() ? steuerungTouch : steuerungDesktop; }, // (eine Liste, wie bis 0.8h)
  };

  // --- Credits ---
  // M5a.1: dazu die Namenslisten aus config.js (menue.credits), je mit Überschrift; leere Liste = keine Gruppe.
  // Die Seite rollt mit hoch/runter, wenn sie nicht ganz auf den Bildschirm passt (rollen: true).
  const namensGruppe = (titel, namen) => (namen && namen.length
    ? [leer(6), textZeile(titel, M.farbeGruppe, true), ...namen.map((n) => textZeile(() => n, M.farbeText, true))]
    : []);
  const creditsSeite = {
    id: 'credits', titel: 'credits.titel', rollen: true,
    eintraege: () => [
      leer(2),
      textZeile('titel.name', M.farbeTitel, true),
      textZeile(() => t('credits.version', { v: VERSION }), M.farbeHinweis, true),
      leer(6),
      textZeile('credits.idee', M.farbeText, true),
      textZeile('credits.gebaut', M.farbeText, true),
      ...namensGruppe('credits.mitwirkende', M.credits && M.credits.mitwirkende),
      ...namensGruppe('credits.unterstuetzer', M.credits && M.credits.unterstuetzer),
      leer(6),
      textZeile('credits.erfunden', M.farbeHinweis, true),
      ZURUECK,
    ],
  };

  // --- Hauptmenü ---
  const haupt = {
    id: 'haupt', titel: 'menue.haupt', logo: true, oben: 30,
    zurueck: () => api.zumTitel(),
    eintraege: [
      { typ: 'aktion', text: 'menue.fahren', aktion: () => menue.oeffne(fahrenSeite) }, // M13f
      { typ: 'aktion', text: 'menue.garage', aktion: () => menue.oeffne(autoSeite) },
      { typ: 'aktion', text: 'menue.bestzeiten', aktion: () => menue.oeffne(bestzeitenSeite) },
      { typ: 'aktion', text: 'menue.einstellungen', aktion: () => menue.oeffne(einstellungenSeite) },
      { typ: 'aktion', text: 'menue.credits', aktion: () => menue.oeffne(creditsSeite) },
    ],
  };

  // --- Pause und Rückfrage ---
  const frage = frageSeite('frage.text', () => api.zumHauptmenue());
  const pause = {
    id: 'pause', titel: 'pause.titel',
    zurueck: () => api.weiter(), startKnopf: () => api.weiter(),
    eintraege: [
      { typ: 'aktion', text: 'pause.weiter', aktion: () => api.weiter() },
      { typ: 'aktion', text: 'pause.neustart', aktion: () => api.neustartEtappe() },
      { typ: 'aktion', text: 'pause.einstellungen', aktion: () => menue.oeffne(einstellungenSeite) },
      { typ: 'aktion', text: 'pause.hauptmenue', aktion: () => menue.oeffne(frage) },
    ],
  };

  // --- Zielbildschirm (M5b) ---------------------------------------------------------------------
  // Titel ZIEL! (bei neuer Bestzeit blinkend NEUE BESTZEIT!), Platz, Endzeit gross, Vergleich zur Bestzeit vor
  // diesem Lauf, Zwischenzeiten, Statistik, NEU STARTEN (vorgewählt) / HAUPTMENÜ. Esc tut nichts, R = Neu starten.
  const erg = () => (api.ergebnis ? api.ergebnis() : null);
  // Unterschied zweier Zeiten in Hundertstel (wie die Anzeige): Text und Farbe
  const unterschied = (neu, alt) => {
    const d = hundertstel(neu) - hundertstel(alt), a = Math.abs(d);
    const sek = Math.floor(a / 100), hs = String(a % 100).padStart(2, '0');
    const zahl = sek >= 60 ? `${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, '0')}.${hs}` : `${sek}.${hs}`;
    if (d < 0) return { text: `-${zahl}`, farbe: RA.farbeSchneller };
    if (d > 0) return { text: `+${zahl}`, farbe: RA.farbeLangsamer };
    return { text: zahl, farbe: RA.farbeGleich };
  };
  // M11a: Zeit und Vergleich in einer Zeile (die Tafel rollt sonst mit den Sprung-Zeilen): links die grosse Zeit, rechts
  // daneben der Unterschied zur Bestzeit (gross, farbig) oder klein "ERSTE ZEIT". Die Vergleichszeile bleibt ein eigener
  // Eintrag (Daten für Tests), hat aber keine Höhe: diese Zeile zeichnet sie mit.
  const LUECKE_Z = 10;
  const zielZeitZeile = (e) => {
    const neben = () => vergleichDaten(e);
    const nebenB = () => { const v = neben(); return v ? textBreite(v.text, v.gross) : 0; };
    const gesamtB = () => textBreite(formatZeit(e.zeit), 3) + LUECKE_Z + nebenB();
    return {
      typ: 'info', hoehe: 25, breite: gesamtB, inhalt: () => formatZeit(e.zeit),
      zeichne(c, x, y, b) {
        const xl = x + Math.round((b - gesamtB()) / 2), v = neben();
        pixelText(c, formatZeit(e.zeit), xl, y + 2, 3, M.farbeText);
        // unten bündig mit der grossen Zeit (7 Pixel hohe Schrift mal Massstab)
        if (v) pixelText(c, v.text, xl + textBreite(formatZeit(e.zeit), 3) + LUECKE_Z, y + 2 + 21 - 7 * v.gross, v.gross, v.farbe);
      },
    };
  };
  const vergleichDaten = (e) => {
    const u = e.bisher ? unterschied(e.zeit, e.bisher.zeit) : null;
    return u ? { text: u.text, farbe: u.farbe, gross: 2 } : { text: t('ziel.ersteZeit'), farbe: M.farbeHinweis, gross: 1 };
  };
  const vergleichZeile = (e) => ({
    typ: 'info', hoehe: 0, breite: 0, inhalt: () => vergleichDaten(e).text, farbe: vergleichDaten(e).farbe, zeichne() {},
  });
  // Zwischenzeiten (M11a: zwei nebeneinander, die Zeile mit der geraden Nummer zeichnet ihre Nachbarin mit; die zweite
  // ist ein Eintrag ohne Höhe, Daten für Tests)
  const CP_B = 30, CP_ZEIT = 48, CP_LUECKE = 12, CP_DIFF = 36, CP_SPALTE = 16; // Spalten: "CP 1" | Zeit | Unterschied (z. B. +12.34)
  const CP_EINE = CP_B + CP_ZEIT + CP_LUECKE + CP_DIFF;
  const cpDaten = (e, n) => {
    const zz = e.cps[n], alt = e.bisher && e.bisher.cps ? e.bisher.cps[n] : null;
    return { u: zz != null && alt != null ? unterschied(zz, alt) : null, zeit: zz == null ? '--:--.--' : formatZeit(zz) };
  };
  const cpZeile = (e, n) => {
    const { u, zeit } = cpDaten(e, n), links = n % 2 === 0, paar = links && n + 1 < e.cps.length;
    const zeichneEine = (c, x0, y, k) => {
      const d = cpDaten(e, k);
      pixelText(c, t('ziel.cp', { n: k + 1 }), x0, y + 1, 1, M.farbeGruppe);
      pixelText(c, d.zeit, x0 + CP_B, y + 1, 1, M.farbeText);
      if (d.u) pixelText(c, d.u.text, x0 + CP_B + CP_ZEIT + CP_LUECKE, y + 1, 1, d.u.farbe);
    };
    const bAlle = e.cps.length > 1 ? 2 * CP_EINE + CP_SPALTE : CP_EINE;
    return {
      typ: 'info', hoehe: links ? 9 : 0, breite: links ? bAlle : 0,
      inhalt: () => `${t('ziel.cp', { n: n + 1 })} ${zeit}${u ? ` ${u.text}` : ''}`, farbe: u ? u.farbe : null,
      zeichne(c, x, y, b) {
        if (!links) return;
        const x0 = x + Math.round((b - bAlle) / 2);
        zeichneEine(c, x0, y, n);
        if (paar) zeichneEine(c, x0 + CP_EINE + CP_SPALTE, y, n + 1);
      },
    };
  };
  // Statistik in Spalten (seit M8c vier: dazu das Auto): Überschrift (hellblau), darunter der Wert
  const statWerte = (e) => {
    const mph = einstellungen.einheit === 'mph';
    const v = Math.round(e.hoechstTempo * 3.6 / (mph ? 1.609344 : 1));
    return [
      [t('ziel.aufpralle'), String(e.aufpralle)],
      [t('ziel.resets'), String(e.resets)],
      [t('ziel.hoechstTempo'), `${v} ${t(mph ? 'einheit.mph' : 'einheit.kmh')}`],
      [t('bestzeiten.auto'), kurzName(e.auto)], // M8c: mit welchem Auto (gemeinsame Bestzeiten)
    ];
  };
  const statZeile = (e) => ({
    typ: 'info', hoehe: 19,
    breite: () => statWerte(e).length * Math.max(...statWerte(e).flat().map((w) => textBreite(w))) + (statWerte(e).length - 1) * 10,
    inhalt: () => statWerte(e).map((w) => w.join(' ')).join(' · '),
    zeichne(c, x, y, b) {
      statWerte(e).forEach(([titel, wert], i) => {
        const xm = x + Math.round(b * (i + 0.5) / statWerte(e).length);
        pixelText(c, titel, xm, y + 1, 1, M.farbeGruppe, 'mitte');
        pixelText(c, wert, xm, y + 11, 1, M.farbeText, 'mitte');
      });
    },
  });
  // M10c: Sprünge im Zielbildschirm (nur Strecken mit Sprüngen): "SPRÜNGE 4 · WEITESTER 38 M" und "HÖCHSTER 3.2 M · LÄNGSTER
  // FLUG 1.8 S"; neuer Sprungrekord der Etappe: weitester Sprung grün (wie eine neue Bestzeit) mit "REKORD!"
  const sprungTeile = (e) => {
    const S = e.spruenge, w = Math.round(S.weitester);
    const t1 = [{ text: t('ziel.spruenge', { n: S.anzahl }), farbe: M.farbeGruppe }, { text: t('ziel.weitester', { w }), farbe: S.rekord ? RA.farbeSchneller : M.farbeText }];
    if (S.rekord) t1.push({ text: t('ziel.sprungRekord'), farbe: RA.farbeSchneller });
    const t2 = [{ text: t('ziel.hoechster', { h: S.hoechster.toFixed(1) }), farbe: M.farbeText }, { text: t('ziel.laengsterFlug', { z: S.laengste.toFixed(1) }), farbe: M.farbeText }];
    return [t1, t2];
  };
  const sprungZeilen = (e) => {
    if (!e.spruenge) return [];
    const LUECKE_S = 4, punkt = '·';
    const breite = (teile) => teile.reduce((b, x) => b + textBreite(x.text), 0) + (teile.length - 1) * (textBreite(punkt) + 2 * LUECKE_S);
    return sprungTeile(e).map((teile, nr) => ({
      typ: 'info', hoehe: 9, breite: () => breite(sprungTeile(e)[nr]), inhalt: () => sprungTeile(e)[nr].map((x) => x.text).join(' · '),
      farbe: sprungTeile(e)[nr][1].farbe, farben: sprungTeile(e)[nr].map((x) => x.farbe), // (für Tests)
      zeichne(c, x, y, b) {
        const tl = sprungTeile(e)[nr];
        let xl = x + Math.round((b - breite(tl)) / 2);
        tl.forEach((s, i) => {
          if (i) { pixelText(c, punkt, xl + LUECKE_S, y + 1, 1, M.farbeHinweis); xl += textBreite(punkt) + 2 * LUECKE_S; }
          pixelText(c, s.text, xl, y + 1, 1, s.farbe); xl += textBreite(s.text);
        });
      },
    }));
  };
  // M11c: Gefahren im Skigebiet: "ABSTÜRZE 1 · SKIFAHRER GETROFFEN 2 · STRAFZEIT +4 S" (Strafzeit nur, wenn grösser 0)
  const gefahrTeile = (e) => {
    const G = e.gefahren, l = [{ text: t('ziel.abstuerze', { n: G.abstuerze }), farbe: G.abstuerze ? M.farbeText : M.farbeGruppe }, { text: t(G.tiere ? 'ziel.getroffen' : 'ziel.skifahrer', { n: G.skifahrer }), farbe: G.skifahrer ? M.farbeText : M.farbeGruppe }];
    if (G.strafzeit > 0) l.push({ text: t('ziel.strafzeit', { s: Math.round(G.strafzeit) }), farbe: RA.farbeLangsamer });
    return l;
  };
  const gefahrZeile = (e) => {
    const LUECKE_S = 4, punkt = '·';
    const breite = (teile) => teile.reduce((b, x) => b + textBreite(x.text), 0) + (teile.length - 1) * (textBreite(punkt) + 2 * LUECKE_S);
    return {
      typ: 'info', hoehe: 9, breite: () => breite(gefahrTeile(e)), inhalt: () => gefahrTeile(e).map((x) => x.text).join(' · '), farben: gefahrTeile(e).map((x) => x.farbe),
      zeichne(c, x, y, b) {
        const tl = gefahrTeile(e);
        let xl = x + Math.round((b - breite(tl)) / 2);
        tl.forEach((s, i) => {
          if (i) { pixelText(c, punkt, xl + LUECKE_S, y + 1, 1, M.farbeHinweis); xl += textBreite(punkt) + 2 * LUECKE_S; }
          pixelText(c, s.text, xl, y + 1, 1, s.farbe); xl += textBreite(s.text);
        });
      },
    };
  };
  // Zeile über der grossen Zeit (M8h): "PLATZ p VON n" (Liste des Autos) und/oder "GESAMT PLATZ 2" (nur 2 und 3, der
  // Rekord steht im Titel); beide in einer Zeile, damit die Seite nicht höher wird als bis 0.8g
  const platzZeile = (e) => {
    const teile = [];
    if (!e.neueBest && e.platz > 0 && e.bisher) teile.push({ text: () => t('ziel.platz', { p: e.platz, n: e.anzahl }), farbe: M.farbeGruppe });
    if (!e.gesamtRekord && (e.gesamtPlatz === 2 || e.gesamtPlatz === 3)) teile.push({ text: () => t('ziel.gesamtPlatz', { p: e.gesamtPlatz }), farbe: M.farbeTitel });
    if (!teile.length) return [];
    const LUECKE_P = 14;
    const breite = () => teile.reduce((b, x) => b + textBreite(x.text()), 0) + (teile.length - 1) * LUECKE_P;
    return [{
      typ: 'info', hoehe: 10, breite, inhalt: () => teile.map((x) => x.text()).join(' · '), farbe: teile[teile.length - 1].farbe,
      farben: teile.map((x) => x.farbe), // (für Tests)
      zeichne(c, x, y, b) {
        let xl = x + Math.round((b - breite()) / 2);
        for (const tl of teile) { pixelText(c, tl.text(), xl, y + 1, 1, tl.farbe); xl += textBreite(tl.text()) + LUECKE_P; }
      },
    }];
  };
  // Titel: Gesamtrekord (M8h) vor neuer Bestzeit des Autos vor ZIEL!; beide blinken (gelb / grün)
  const feiern = () => { const e = erg(); return !!(e && (e.gesamtRekord || e.neueBest)); };
  const zielSeite = {
    id: 'ziel',
    titel: () => { const e = erg(); return t(e && e.gesamtRekord ? 'ziel.gesamtRekord' : e && e.neueBest ? 'ziel.neueBestzeit' : 'ziel.titel'); },
    // neue Bestzeit oder Gesamtrekord: Titel blinkt (gelb / grün); sonst wird die Seite nicht neu gezeichnet
    get blinkt() { return feiern(); },
    titelFarbe: (blinkAn) => (feiern() && !blinkAn ? RA.farbeSchneller : M.farbeTitel),
    zurueck: () => false, // Esc / B tun hier nichts (keine Pause im Zielbildschirm, auch kein Ton)
    kurztaste: (code) => { const T = einstellungen.tasten.zurueck; if (code === T[0] || code === T[1]) api.neuStarten(); },
    eintraege: () => {
      const e = erg();
      const knoepfe = [
        { typ: 'aktion', text: 'ziel.neuStarten', aktion: () => api.neuStarten() },
        ...(api.wiederholung && api.wiederholung.geht() ? [{ typ: 'aktion', text: 'ziel.wiederholung', aktion: () => api.wiederholung.los() }] : []), // M15
        { typ: 'aktion', text: 'ziel.hauptmenue', aktion: () => api.zumHauptmenue() },
      ];
      if (!e) return knoepfe;
      // (vergleichZeile und Zwischenzeiten vergleichen mit e.bisher = Bestzeit dieses Autos vor dem Lauf, M8h)
      return [
        ...platzZeile(e),
        zielZeitZeile(e),
        vergleichZeile(e),
        leer(3),
        ...e.cps.map((_, n) => cpZeile(e, n)),
        leer(e.gefahren ? 2 : e.spruenge ? 3 : 5),
        statZeile(e),
        ...(e.spruenge ? [leer(e.gefahren ? 1 : 2), ...sprungZeilen(e)] : []), // M10c (Alpen ohne Sprünge: wie bisher)
        ...(e.gefahren ? [leer(1), gefahrZeile(e)] : []), // M11c (nur Skigebiet)
        ...(e.gespeichert ? [leer(e.gefahren ? 1 : e.spruenge ? 3 : 4)] : [leer(e.gefahren ? 1 : 2), textZeile('ziel.nichtGespeichert', M.farbeHinweis, true)]),
        ...(e.geistHinweis && e.gespeichert ? [textZeile(e.geistHinweis, M.farbeHinweis, true)] : []), // M15
        ...knoepfe,
      ];
    },
  };

  // Pause in der Wiederholung (M15): schmale Tafel unten, das Bild bleibt gut zu sehen
  const wiederPause = {
    id: 'wiederPause', titel: 'wieder.titel', oben: 112, breite: 190, zurueck: () => api.wiederholung.weiter(), startKnopf: () => api.wiederholung.weiter(), kurztaste: (code) => { const T = einstellungen.tasten.kamera; if (code === T[0] || code === T[1]) api.wiederholung.kamera(); },
    eintraege: () => [
      { typ: 'aktion', text: 'pause.weiter', aktion: () => api.wiederholung.weiter() },
      { typ: 'auswahl', text: 'wieder.kamera', optionen: () => api.wiederholung.kameras().map((k) => ({ wert: k, text: k === 'tv' ? 'wieder.tv' : `kamera.${k}` })), lesen: () => api.wiederholung.wahl(), setzen: (k) => api.wiederholung.kamera(k) },
      { typ: 'aktion', text: 'wieder.beenden', aktion: () => api.wiederholung.beenden() },
    ],
  };
  const geistSeiten = baueGeistSeiten({ menue, bausteine: { textZeile, leer, frageSeite, zeichneWetter, ZURUECK }, autoId: () => modellJetzt().id, darf: () => (api.dateiErlaubt ? api.dateiErlaubt() : false) }); // M15

  return {
    geistSeiten, dateien: geistSeiten.seite, wiederPause,
    teile: { textZeile, leer, frageSeite, zeichneWetter, ZURUECK, autoWahlZeilen, autoBild, autoRahmen }, // M13d: Bausteine für js/rallyseiten.js
    ziel: zielSeite,
    garage, // M8c: Vorschau-Rahmen der Garage (main.js)
    titel, haupt, profil: profilSeiten.profil, profilName: profilSeiten.name, erstLand: profilSeiten.land, erstLook: profilSeiten.look, erststart: profilSeiten.erststart, fahren: fahrenSeite, einzel: einzelSeite, auto: autoSeite, bestzeiten: bestzeitenSeite, einstellungen: einstellungenSeite, einstGrafik, einstSteuerung, einstTon, einstSonstiges, get alleEinstellungen() { return alleEinstellungen(); },
    tasten: tastenSeite, steuerung: steuerungSeite, symbole: legendeSeite, credits: creditsSeite, pause, frage,
  };
}
