// Die Menüseiten der Rally (M13d): Rally-Menü, Fahrplan, Vorschau vor der Etappe, Pause, Etappen-Ziel, Zwischenstand,
// Service-Park, Siegerehrung, Rally-Bestenliste. Gebaut mit dem Menü-Baustein (js/menue.js): Tastatur, Gamepad, Maus und Touch gehen von selbst.
import { CONFIG } from './config.js';
import { pixelText, textBreite } from './pixel.js';
import { t, aktuelleSprache } from './texte.js';
import { kurzName } from './autos.js';
import { ETAPPEN_INFO, ladeAlleInfos, vorschauKarte } from './etappenwahl.js';
import { nassArtVon } from './strecken.js'; // M16a
import { formatZeit } from './hud.js';
import { formatDatum } from './bestzeiten.js';
import * as RL from './rally.js';
import { profil, profilName, zeichneFahne } from './profil.js';
import { baueService } from './service.js';
import { baueZielrampe } from './zielrampe.js';
import { zeichneEhrung } from './siegerehrung.js';
import { TEILE, stufe, minuten, summeMinuten, repariere, heil, istKaputt } from './schaden.js'; // M14
import { baueSchadenHud } from './schadenhud.js';
import { heckmotor } from './autoteile.js';
import { miniText } from './tacho.js';
import { PROBE_STUFEN } from './rallyfahrt.js';

// api: wie js/rallyfahrt.js, dazu F = der Rally-Ablauf
export function baueRallySeiten(api) {
  const { menue, F } = api, M = CONFIG.menue, RC = CONFIG.rally, C = RC.farben, { textZeile, leer, frageSeite, zeichneWetter, ZURUECK, autoWahlZeilen, autoBild, autoRahmen } = api.seiten.teile;
  const BREITE = 312, knopf = (text, aktion, mehr = {}) => ({ typ: 'aktion', text, aktion, ...mehr });
  const info = (id) => ETAPPEN_INFO.find((i) => i.id === id), streckenName = (id) => (info(id).status === 'da' ? t(info(id).name) : id.toUpperCase());
  const nass = (e) => nassArtVon(e.strecke), wetterText = (e) => t(`wetter.${e.wetter === 'regen' ? nass(e) : 'trocken'}`);
  const holeInfos = () => { ladeAlleInfos().then(() => menue.neuZeichnen()); }; // (Namen und Karten der anderen Strecken)
  const fahrerName = (z) => (z.du ? profilName() : z.name), land = (z) => (z.du ? profil.land : z.land); // (M13e: eigener Name, eigenes Land)
  // freie Zeile, die über die ganze Tafel zeichnet
  const zeile = (hoehe, zeichne, inhalt = () => '') => ({ typ: 'info', hoehe, breite: 0, zeichne, inhalt });

  // --- Rally-Menü ---------------------------------------------------------------------------------
  let wahl = null, stand = null; // Vorwahl für eine neue Rally; gespeicherter Stand beim Öffnen
  const optionen = (l, text) => l.map((w) => ({ wert: w, text: () => text(w) }));
  const neuEintraege = () => [
    { typ: 'auswahl', text: 'rally.laenge', optionen: () => optionen(RC.laengen, (n) => t('rally.etappen', { n })), lesen: () => wahl.laenge, setzen: (w) => { wahl.laenge = w; RL.merkeWahl(wahl); } },
    { typ: 'auswahl', text: 'rally.stufe', optionen: () => optionen(RL.STUFEN, (s) => t(`rally.stufe.${s}`)), lesen: () => wahl.stufe, setzen: (w) => { wahl.stufe = w; RL.merkeWahl(wahl); } },
    leer(2), ...autoWahlZeilen, leer(4), // (M13f: Auto und Lack direkt hier)
    knopf('rally.starten', () => F.neu(wahl.laenge, wahl.stufe), { knopf: true }),
  ];
  // M13f: links die Zeilen, rechts das drehende Auto. Meldungen stehen oben über die ganze Tafel, das Auto beginnt darunter
  const RS = M.rallySeite, meldung = (text, farbe = C.dreher) => ({ ...textZeile(text, farbe, true), breit: true, zeichne(c, x, y) { pixelText(c, typeof text === 'function' ? text() : t(text), 160, y + 1, 1, farbe, 'mitte'); } });
  const mitAuto = (seite) => Object.assign(seite, {
    breite: RS.breite, spalte: RS.spalte,
    zeichneRechts(c, x, y, b, h) {
      let oben = 0; for (const e of seite.eintraege()) if (e.breit) oben += e.hoehe; const frei = h - oben, hoch = Math.min(RS.autoHoehe, frei - 4);
      autoRahmen(c, seite.bild3d, x + 2, y + oben + 1 + Math.floor((frei - 2 - hoch) / 2), (b - M.innen - 4) & ~1, hoch);
    },
  });
  const ohneSpeicher = () => (F.probe ? [meldung('rally.probe')] : F.speicher.geht() ? [] : [meldung('rally.ohneSpeicher')]);
  const neuSeite = mitAuto({ id: 'rallyNeu', titel: 'rally.neu', bild3d: autoBild(), eintraege: () => [...ohneSpeicher(), leer(3), ...neuEintraege(), leer(2), ZURUECK] });
  const neuFrage = frageSeite('rally.neuFrage', () => { menue.schliesse(); menue.oeffne(neuSeite); });
  const rangText = (r) => (r.zeiten.length ? t('rally.rang', { n: RL.meineZeile(r).gesamtRang }) : null);
  const menueSeite = mitAuto({
    id: 'rally', titel: 'rally.titel', bild3d: autoBild(() => (stand ? stand.auto : api.auto().auto), () => (stand ? stand.lack : null)), // (laufende Rally: ihr Auto)
    // beim Öffnen: gespeicherte Rally lesen (kaputt: freundlich verwerfen)
    get start() { const s = F.lies(); wahl = RL.ladeWahl(); stand = s.rally; menueSeite.kaputt = s.kaputt; return undefined; },
    kaputt: false,
    eintraege: () => {
      if (!wahl) wahl = RL.ladeWahl();
      if (!stand) return [...(menueSeite.kaputt ? [meldung('rally.kaputt'), meldung('rally.kaputt2')] : []), ...ohneSpeicher(), leer(3), ...neuEintraege(), leer(2), ZURUECK];
      const r = stand, nr = r.phase === 'plan' || r.phase === 'fahrt' ? r.nr + 1 : Math.min(r.laenge, r.nr + 2);
      return [
        ...ohneSpeicher(), ...(r.begonnen ? [meldung(r.neustart ? 'rally.kostetNeustart' : 'rally.kostetStrafe')] : []), leer(3),
        textZeile(() => [t('rally.etappeVon', { n: nr, von: r.laenge }), rangText(r)].filter(Boolean).join(' · '), M.farbeText),
        textZeile(() => [t(`auto.${r.auto}.name`), t(`rally.stufe.${r.stufe}`)].join(' · '), M.farbeGruppe), leer(6),
        knopf('rally.fortsetzen', () => { if (!F.fortsetzen() && !F.laedt) { menue.schliesse(); menue.oeffne(menueSeite); } }, // (Stand inzwischen weg, z. B. in einem anderen Tab beendet: Seite neu)
          { knopf: true }), leer(6),
        knopf('rally.neu', () => menue.oeffne(neuFrage)), leer(8), ZURUECK,
      ];
    },
  });

  // --- Fahrplan: alle Etappen mit Zeit und Wetter -----------------------------------------------------
  const planZeile = (r, i, y0 = r.laenge > 6 ? -1 : 0) => zeile(r.laenge > 6 ? 11 : 13, (c, x, y, b) => { // (M16a: acht Etappen: Zeilen enger)
    const e = r.etappen[i], jetzt = i === r.nr && r.phase !== 'plan', fertig = i < r.nr || (i === r.nr && r.zeiten.length > i), farbe = fertig ? M.farbeHinweis : M.farbeText, xm = x + 126, ty = y + 3 + y0;
    if (jetzt) { c.fillStyle = M.farbeAuswahlGrund; c.fillRect(x - 4, y, b + 8, r.laenge > 6 ? 11 : 13); }
    pixelText(c, `${i + 1}`, x + 4, ty, 1, jetzt ? M.farbeAuswahl : M.farbeWert);
    pixelText(c, streckenName(e.strecke), x + 18, ty, 1, jetzt ? M.farbeAuswahl : farbe);
    pixelText(c, t(`zeit.${e.zeit}`), xm, ty, 1, CONFIG.tageszeit.zeichen[e.zeit]);
    if (e.wetter === 'regen') zeichneWetter(c, nass(e), xm + 56, ty);
    pixelText(c, wetterText(e), xm + 66, ty, 1, e.wetter === 'regen' ? CONFIG.wetter.zeichen[nass(e)] : farbe);
  }, () => { const e = r.etappen[i]; return `${i + 1} ${streckenName(e.strecke)} ${t(`zeit.${e.zeit}`)} ${wetterText(e)}`; });
  const serviceZeile = () => zeile(9, (c, x, y, b) => {
    const w = textBreite(t('rally.service')), xm = x + b / 2; c.fillStyle = M.farbeRegler; c.fillRect(x + 18, y + 4, b / 2 - 26 - w / 2, 1); c.fillRect(xm + w / 2 + 8, y + 4, b / 2 - 26 - w / 2, 1);
    pixelText(c, t('rally.service'), xm, y + 1, 1, M.farbeGruppe, 'mitte');
  }, () => t('rally.service'));
  const planListe = (r) => r.etappen.flatMap((_, i) => [planZeile(r, i), ...((i + 1) % RC.serviceNach === 0 && i < r.laenge - 1 ? [serviceZeile()] : [])]);
  const kopfText = (r) => `${t('rally.etappen', { n: r.laenge })} · ${t(`rally.stufe.${r.stufe}`)} · ${t(`auto.${r.auto}.name`)}`;
  const plan = {
    id: 'rallyPlan', titel: 'rally.plan', breite: 280, get start() { holeInfos(); return undefined; },
    zurueck: () => F.hinaus(),
    eintraege: () => { const r = F.rally; return r ? [textZeile(() => kopfText(r), M.farbeGruppe, true), leer(4), ...planListe(r), leer(5), knopf('rally.weiter', () => F.planGesehen())] : [ZURUECK]; },
  };
  const planBlick = { id: 'rallyPlanBlick', titel: 'rally.plan', breite: 280, get start() { holeInfos(); return undefined; }, eintraege: () => { const r = F.rally; return r ? [textZeile(() => kopfText(r), M.farbeGruppe, true), leer(4), ...planListe(r), leer(5), ZURUECK] : [ZURUECK]; } };

  // --- Vorschau vor der Etappe ------------------------------------------------------------------------
  const wert = (titel, text, farbe = () => M.farbeText, bild = null) => zeile(11, (c, x, y) => {
    pixelText(c, t(titel), x, y + 2, 1, M.farbeGruppe); if (bild && bild()) zeichneWetter(c, bild(), x + 62, y + 2);
    pixelText(c, text(), x + 62 + (bild && bild() ? 9 : 0), y + 2, 1, farbe());
  }, () => `${t(titel)} ${text()}`);
  const vorschau = {
    id: 'rallyVorschau', titel: () => t('rally.etappeVon', { n: F.rally ? F.rally.nr + 1 : 1, von: F.rally ? F.rally.laenge : 3 }), breite: BREITE, spalte: 214,
    zurueck: () => F.hinaus(),
    get start() { holeInfos(); return vorschau.eintraege().findIndex((e) => e.text === 'rally.start'); },
    eintraege: () => {
      const r = F.rally; if (!r) return [ZURUECK];
      const e = r.etappen[r.nr], i = info(e.strecke), ich = r.zeiten.length ? RL.meineZeile(r) : null;
      return [
        zeile(20, (c, x, y) => pixelText(c, streckenName(e.strecke), x, y + 1, 2, M.farbeTitel), () => streckenName(e.strecke)),
        ...(i.status === 'da' ? [textZeile(() => `${t(i.untergrund)} · ${i.laengeKm.toFixed(1)} KM`, M.farbeHinweis), leer(3)] : [leer(13)]),
        wert('etappe.zeit', () => t(`zeit.${e.zeit}`), () => CONFIG.tageszeit.zeichen[e.zeit]),
        wert('etappe.wetter', () => wetterText(e), () => (e.wetter === 'regen' ? CONFIG.wetter.zeichen[nass(e)] : M.farbeText), () => (e.wetter === 'regen' ? nass(e) : null)),
        wert('rally.neustart', () => t(r.neustart ? 'rally.neustartDa' : 'rally.neustartWeg'), () => (r.neustart ? M.farbeText : M.farbeHinweis)),
        ...(ich ? [wert('rally.gesamt', () => `${t('rally.rang', { n: ich.gesamtRang })} · ${ich.rueck ? RL.abstandText(ich.rueck) : t('rally.fuehrt')}`, () => (ich.rueck ? M.farbeText : C.fuehrt))] : []),
        ...(r.strafe ? [wert('rally.strafe', () => t('rally.strafeWert', { s: r.strafe / 100 }), () => C.strafe)] : []),
        ...(r.hinweis ? [leer(3), textZeile(r.hinweis === 'strafe' ? 'rally.warStrafe' : 'rally.warNeustart', C.dreher)] : []),
        leer(5),
        knopf('rally.start', () => { F.start(); }), knopf('rally.plan', () => menue.oeffne(planBlick)), knopf('ziel.hauptmenue', () => F.hinaus()),
      ];
    },
    zeichneRechts(c, x, y, b) {
      const r = F.rally; if (!r) return;
      const kb = (b - M.innen - 4) & ~1, kh = RC.karteHoehe, karte = vorschauKarte(info(r.etappen[r.nr].strecke), kb, kh);
      c.fillStyle = M.farbeRand; c.globalAlpha = 0.5; c.fillRect(x + 1, y - 1, kb + 2, kh + 2); c.globalAlpha = 1;
      if (karte) c.drawImage(karte, x + 2, y); else { c.fillStyle = M.etappenKarte.grund; c.fillRect(x + 2, y, kb, kh); }
    },
  };

  // --- Pause in der Rally -----------------------------------------------------------------------------
  const abbruchText = () => { const r = F.rally; return t(!r || !r.begonnen ? 'rally.abbruchFertig' : r.neustart ? 'rally.abbruchNeustart' : 'rally.abbruchStrafe'); };
  const abbruchFrage = frageSeite(abbruchText, () => F.hinaus(), 'rally.abbruchSpaeter', C.dreher);
  const neustartWeg = () => !F.rally || F.rally.neustart <= 0;
  const pause = {
    id: 'rallyPause', titel: () => (F.rally ? t('rally.pause', { n: F.rally.nr + 1, von: F.rally.laenge }) : t('pause.titel')),
    zurueck: () => api.weiter(), startKnopf: () => api.weiter(),
    eintraege: () => [
      knopf('pause.weiter', () => api.weiter()),
      knopf('rally.etappeNeu', () => { F.nochmals(); }, { gesperrt: neustartWeg }),
      knopf('pause.einstellungen', () => menue.oeffne(api.seiten.einstellungen)),
      ...(F.probe && F.rally && F.rally.begonnen ? [{ typ: 'auswahl', text: 'rally.probeSchaden', optionen: () => optionen(Object.keys(PROBE_STUFEN), (w) => t(`rally.probe.${w}`)), lesen: () => F.probeSchaden, setzen: (w) => { F.probeSchaden = w; } }, knopf('rally.ueberspringen', () => F.ueberspringen())] : []), // (M14: Schaden mitgeben)
      knopf('pause.hauptmenue', () => menue.oeffne(abbruchFrage)),
    ],
  };

  // --- Etappen-Ziel --------------------------------------------------------------------------------------
  const dreiWerte = (werte) => zeile(34, (c, x, y, b) => werte().forEach(([titel, text, farbe], i) => {
    const xm = x + Math.round(b * (i + 0.5) / 3); pixelText(c, t(titel), xm, y + 2, 1, M.farbeGruppe, 'mitte'); pixelText(c, text, xm, y + 13, 2, farbe, 'mitte');
  }), () => werte().map(([a, b]) => `${t(a)} ${b}`).join(' · '));
  const rangFarbe = (n) => (n === 1 ? C.fuehrt : n <= 3 ? M.farbeTitel : M.farbeText);
  const ziel = {
    id: 'rallyZiel', breite: 264, titel: () => (F.rally ? t('rally.ziel', { n: F.rally.nr + 1, von: F.rally.laenge }) : t('ziel.titel')),
    zurueck: () => false,
    get start() { return ziel.eintraege().findIndex((e) => e.text === 'rally.weiter'); },
    eintraege: () => {
      const r = F.rally; if (!r || !r.zeiten.length) return [ZURUECK];
      const ich = RL.meineZeile(r), z = r.zeiten[r.zeiten.length - 1], e = api.ergebnis();
      return [
        zeile(26, (c, x, y, b) => pixelText(c, formatZeit((z.zeit + z.strafe) / 100), x + b / 2, y + 2, 3, M.farbeText, 'mitte'), () => formatZeit((z.zeit + z.strafe) / 100)),
        ...(z.strafe ? [textZeile(() => t('rally.mitStrafe', { zeit: RL.kurzZeit(z.zeit), s: z.strafe / 100 }), C.strafe, true)] : []),
        ...(e && (e.neueBest || e.gesamtRekord) ? [textZeile(e.gesamtRekord ? 'ziel.gesamtRekord' : 'ziel.neueBestzeit', C.fuehrt, true)] : []),
        leer(4),
        dreiWerte(() => [['rally.etappenRang', String(ich.etappeRang), rangFarbe(ich.etappeRang)], ['rally.gesamtRang', String(ich.gesamtRang), rangFarbe(ich.gesamtRang)],
          ['rally.rueckstand', ich.rueck ? RL.abstandText(ich.rueck) : '-', ich.rueck ? M.farbeText : C.fuehrt]]),
        leer(3),
        knopf('rally.weiter', () => { F.weiterNachZiel(); }),
        knopf('rally.nochmals', () => { F.nochmals(); }, { gesperrt: neustartWeg }),
      ];
    },
  };

  // --- Zwischenstand und Schlusstabelle ---------------------------------------------------------------------
  // Spalten (Pixel ab links, rechtsbündig mit r): passt genau in die Tafel von 312 Pixeln
  const T_ZEILE = 11, SP = { rang: 12, name: 18, land: 76, auto: 99, etappe: 190, dreher: 194, gesamt: 247, rueck: 296 };
  const DREHER = ['.####..', '#....#.', '#.##..#', '#.#.#.#', '#.....#', '.#...#.', '..###..']; // kleiner Kringel
  const kringel = (c, x, y) => { c.fillStyle = C.dreher; DREHER.forEach((z, j) => { for (let i = 0; i < z.length; i++) if (z[i] === '#') c.fillRect(x + i, y + j, 1, 1); }); };
  const kopf = () => zeile(11, (c, x, y) => {
    for (const [k, text, art] of [['name', 'rally.fahrer', 'links'], ['auto', 'bestzeiten.auto', 'links'], ['etappe', 'rally.etappeKurz', 'rechts'], ['gesamt', 'rally.gesamt', 'rechts'], ['rueck', 'rally.abstand', 'rechts']]) pixelText(c, t(text), x + SP[k], y + 1, 1, M.farbeGruppe, art);
  });
  const panneText = (p) => `${t(`rally.panne.${p.art}`)} +${(p.zeit / 100).toFixed(1)}`; // M14: PLATTEN +18.2
  const tabellenZeile = (z) => zeile(T_ZEILE, (c, x, y, b) => {
    const f = z.du ? M.farbeAuswahl : M.farbeText, ty = y + 2;
    if (z.du) { c.fillStyle = 'rgba(255, 154, 46, 0.24)'; c.fillRect(x - 4, y, b + 8, T_ZEILE); }
    pixelText(c, `${z.gesamtRang}.`, x + SP.rang, ty, 1, z.du ? f : M.farbeWert, 'rechts');
    pixelText(c, fahrerName(z), x + SP.name, ty, 1, f);
    if (z.panne) miniText(c, panneText(z.panne), x + SP.land + 9, ty + 1, C.dreher); // M14: Panne statt Land und Auto (kleine Schrift, sonst passt es nicht)
    else pixelText(c, land(z), x + SP.land, ty, 1, M.farbeHinweis);
    if (!z.panne) pixelText(c, kurzName(z.auto), x + SP.auto, ty, 1, z.du ? f : M.farbeHinweis);
    pixelText(c, RL.kurzZeit(z.etappe), x + SP.etappe, ty, 1, z.dreher || z.strafe || z.panne ? C.dreher : z.etappeRang === 1 ? C.fuehrt : f, 'rechts');
    if (z.dreher) kringel(c, x + SP.dreher, ty);
    pixelText(c, RL.kurzZeit(z.gesamt), x + SP.gesamt, ty, 1, f, 'rechts');
    pixelText(c, z.rueck ? RL.abstandKurz(z.rueck) : '-', x + SP.rueck, ty, 1, z.rueck ? f : C.fuehrt, 'rechts');
  }, () => [`${z.gesamtRang}.`, fahrerName(z), land(z), z.panne ? panneText(z.panne) : kurzName(z.auto), RL.kurzZeit(z.etappe), z.dreher ? 'DREHER' : '', RL.kurzZeit(z.gesamt), z.rueck ? RL.abstandText(z.rueck) : '-'].filter(Boolean).join(' '));
  // Erklärung unter der Tabelle: grün = Etappensieg, Kringel = Dreher, bei Strafe die Sekunden
  const legende = (l) => zeile(11, (c, x, y, b) => {
    const teile = [{ text: t('rally.etappensieg'), farbe: C.fuehrt }], d = l.some((z) => z.dreher), ich = l.find((z) => z.du);
    if (d) teile.push({ text: t('rally.dreher'), farbe: C.dreher, kringel: true });
    if (ich.strafe) teile.push({ text: t('rally.duStrafe', { name: profilName(), s: ich.strafe / 100 }), farbe: C.dreher });
    const w = teile.reduce((a, q) => a + textBreite(q.text) + (q.kringel ? 10 : 0) + 14, -14); let xl = x + Math.round((b - w) / 2);
    for (const q of teile) { if (q.kringel) { kringel(c, xl, y + 3); xl += 10; } pixelText(c, q.text, xl, y + 3, 1, q.farbe); xl += textBreite(q.text) + 14; }
  });
  const tabellenEintraege = (r) => { const l = RL.tabelle(r); return [kopf(), ...l.map(tabellenZeile), legende(l)]; };
  const standSeite = {
    id: 'rallyStand', breite: BREITE, titel: () => (F.rally ? t('rally.stand', { n: F.rally.nr + 1, von: F.rally.laenge }) : ''),
    zurueck: () => false, get start() { return standSeite.eintraege().findIndex((e) => e.text === 'rally.weiter'); },
    eintraege: () => { const r = F.rally; return r && r.zeiten.length ? [...tabellenEintraege(r), leer(1), knopf('rally.weiter', () => { F.weiterNachStand(); }), knopf('ziel.hauptmenue', () => F.hinaus())] : [ZURUECK]; },
  };

  // --- Reparatur planen (M14): vor der Arbeit im Service-Park, nur wenn etwas kaputt ist. Je Teil Zustand, Minuten und Häkchen, rechts das Auto, wie es nachher ist ---
  const RP = RC.reparatur, plan2 = { fuer: null, liste: [] }, nachher = { z: heil(), nr: 0 }, bildNachher = baueSchadenHud(nachher), FS = CONFIG.hud.schaden.farben;
  const planZustand = () => (F.rally && F.rally.schadenZiel) || nachher.z, frei = () => RP.minuten - summeMinuten(planZustand(), plan2.liste);
  const passt = (n) => plan2.liste.includes(n) || minuten(planZustand(), n) <= frei();
  const planNeu = () => { nachher.z = repariere(planZustand(), plan2.liste) || heil(); nachher.nr++; menue.neuZeichnen(); };
  const teilZeile = (n) => {
    const z = planZustand(), st = stufe(z[n]), kaputt = st > 0;
    return {
      typ: 'info', waehlbar: kaputt, hoehe: 13, teil: n, breite: 0, hinweis: () => t(passt(n) ? 'rally.reparaturHinweis' : 'rally.reparaturVoll'),
      inhalt: () => `${t(`schaden.${n}`)} ${kaputt ? `${z[n]}% ${t('rally.minuten', { n: minuten(z, n) })} ${plan2.liste.includes(n) ? 'X' : '-'}` : t('rally.heil')}`,
      zeichne(c, x, y, b, w) {
        const an = plan2.liste.includes(n), geht = passt(n), f = !kaputt ? M.farbeHinweis : !geht ? C.gesperrt : w ? M.farbeAuswahl : M.farbeText, y0 = y + 3;
        if (w) { c.fillStyle = M.farbeAuswahlGrund; c.fillRect(x - 4, y, b + 8, 13); }
        if (kaputt) { c.fillStyle = f; c.fillRect(x + 2, y0 - 1, 9, 9); c.fillStyle = '#10161e'; c.fillRect(x + 3, y0, 7, 7); if (an) { c.fillStyle = C.fuehrt; for (const [i, j] of [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1]]) c.fillRect(x + 3 + i, y0 + j - 1, 1, 2); } }
        pixelText(c, t(`schaden.${n}`), x + 17, y0, 1, f);
        const bx = x + 98, bb = 40; c.fillStyle = '#10161e'; c.fillRect(bx, y0, bb + 2, 7); c.fillStyle = FS[st]; if (!geht) c.globalAlpha = 0.45; c.fillRect(bx + 1, y0 + 1, Math.round(bb * (kaputt ? z[n] / 100 : 0)), 5); c.globalAlpha = 1; // Zustand als Balken
        pixelText(c, kaputt ? t('rally.minuten', { n: minuten(z, n) }) : t('rally.heil'), x + b - 2, y0, 1, kaputt ? (geht ? (an ? C.fuehrt : f) : f) : M.farbeHinweis, 'rechts');
      },
      aktion: () => { if (!passt(n)) return 'ohneTon'; const i = plan2.liste.indexOf(n); if (i < 0) plan2.liste.push(n); else plan2.liste.splice(i, 1); planNeu(); return undefined; },
    };
  };
  const nichtsFrage = frageSeite('rally.nichtsReparieren', () => F.teamStarten([]), null, M.farbeText);
  const reparatur = {
    id: 'rallyReparatur', titel: 'rally.reparatur', breite: BREITE, spalte: 218, zurueck: () => false, plan: plan2,
    // beim Öffnen: nichts angekreuzt (M15, Lino wählt selber), Zeiger auf dem ersten kaputten Teil
    get start() { if (F.rally) { plan2.liste = []; planNeu(); } return reparatur.eintraege().findIndex((e) => e.teil && e.waehlbar); },
    eintraege: () => {
      const r = F.rally; if (!r || !r.schadenZiel) return [ZURUECK];
      return [
        textZeile(() => t('rally.teamZeit', { n: RP.minuten }), M.farbeGruppe), leer(2), ...TEILE.map(teilZeile), leer(3),
        zeile(12, (c, x, y, b) => { const m = summeMinuten(planZustand(), plan2.liste); c.fillStyle = M.farbeRegler; c.fillRect(x, y + 1, b, 9); c.fillStyle = m > RP.minuten - 1 ? M.farbeWert : C.fuehrt; c.globalAlpha = 0.55; c.fillRect(x, y + 1, Math.round(b * m / RP.minuten), 9); c.globalAlpha = 1; pixelText(c, t('rally.verplant', { n: m, von: RP.minuten }), x + b / 2, y + 2, 1, M.farbeText, 'mitte'); }, () => t('rally.verplant', { n: summeMinuten(planZustand(), plan2.liste), von: RP.minuten })),
        leer(3), knopf('rally.teamStarten', () => { if (plan2.liste.length) F.teamStarten(plan2.liste); else menue.oeffne(nichtsFrage); }, { knopf: true }),
      ];
    },
    zeichneRechts(c, x, y, b) {
      const r = F.rally; if (!r) return; const H = CONFIG.hud.schaden, bw = H.breite * 2, bh = H.hoehe * 2, xm = Math.round(x + (b - M.innen) / 2); pixelText(c, t('rally.nachher'), xm, y + 6, 1, M.farbeGruppe, 'mitte');
      bildNachher.zeichne({ drawImage: (l) => c.drawImage(l, xm - bw / 2, y + 18, bw, bh) }, 0, 0, heckmotor(r.auto));
    },
  };

  // --- Service-Park (nach jeder zweiten Etappe): 3D-Bühne auf dem ganzen Bild (js/service.js), unten eine kompakte Leiste -----------
  const naechste = (r) => r.etappen.slice(r.nr + 1, r.nr + 1 + RC.serviceNach);
  const band = (c, text, farbe, x = 4, y = 4) => { c.fillStyle = 'rgba(14, 20, 28, 0.82)'; c.fillRect(x, y, textBreite(text) + 10, 13); c.fillStyle = farbe; c.fillRect(x, y, 2, 13); pixelText(c, text, x + 6, y + 3, 1, farbe); };
  const service = {
    id: 'rallyService', breite: 316, spalte: 158, oben: 139, takt: 0.1, buehne: null, zurueck: () => false,
    fertig: () => !!service.buehne && service.buehne.fertig,
    // M13f: Warten ist Pflicht. WEITER bleibt grau, bis das Team fertig ist, und noch einen Moment länger (wer gerade drückt, klickt nicht gleich weiter)
    frei: () => service.fertig() && service.buehne.uhr >= service.buehne.FERTIG + RC.service.sperre, gesprungen: false,
    baueBuehne(breite) {
      service.gesprungen = false;
      const r = F.rally, l = r.etappen[r.nr], schnee = l.strecke === 'skigebiet', regen = l.wetter === 'regen', a = api.auto(), autos = [...new Set(RL.tabelle(r).filter((z) => !z.du && z.auto !== r.auto).map((z) => z.auto))]; // (in den Nachbarzelten stehen die Autos der Schnellsten)
      return baueService({ auto: a.auto, lack: a.lack, breite, schmutz: r.schmutzZiel, zeit: l.zeit, look: profil.look, batterie: service.lampen(), nachbarn: autos, nass: regen && nass(l) === 'regen', schnee, faellt: regen && schnee, schaden: r.schadenZiel || null, danach: RL.schadenNachher(r) }); // (Wetter der letzten Etappe)
    },
    get start() { holeInfos(); return 0; },
    // Lampen am Auto: AN, oder AUTO und eine der nächsten Etappen ist in der Nacht
    lampenAn: (r, etappen) => r.batterie === 'an' || (r.batterie === 'auto' && etappen.some((e) => e.zeit === 'nacht')),
    lampen: () => { const r = F.rally; return !!r && service.lampenAn(r, naechste(r)); },
    davor(c) {
      const fertig = service.fertig(); if (fertig && !service.gesprungen) { service.gesprungen = true; menue.waehleZeile('rally.weiter', true); } // (fertig: der Zeiger wartet schon auf WEITER)
      band(c, `${t('rally.service')} · ${t(!fertig ? 'rally.serviceLaeuft' : istKaputt(RL.schadenNachher(F.rally)) ? 'rally.serviceRest' : 'rally.serviceFertig')}`, fertig ? C.fuehrt : M.farbeTitel);
    },
    eintraege: () => {
      const r = F.rally; if (!r) return [ZURUECK];
      return [
        { typ: 'auswahl', text: 'rally.batterie', optionen: () => ['auto', 'an', 'aus'].map((w) => ({ wert: w, text: `wert.${w}` })), lesen: () => r.batterie, setzen: (w) => { F.setzeBatterie(w); if (service.buehne) service.buehne.batterie(service.lampen()); } },
        { ...knopf('rally.weiter', () => { if (service.frei()) F.naechste(); }, { knopf: true, gesperrt: () => !service.frei(), fortschritt: () => (service.buehne ? service.buehne.anteil : 0) }), beschriftung: () => { const B = service.buehne, s = B ? Math.ceil(B.FERTIG - B.uhr) : 0; return s > 0 ? `${t('rally.weiter')} · ${t('rally.nochSekunden', { s })}` : t('rally.weiter'); } },
      ];
    },
    // rechts die nächsten Etappen: Nummer, Strecke, Tageszeit, Wetterzeichen
    zeichneRechts(c, x, y, b) {
      const r = F.rally; if (!r) return; c.fillStyle = M.farbeRand; c.globalAlpha = 0.35; c.fillRect(x, y, 1, 28); c.globalAlpha = 1;
      naechste(r).forEach((e, i) => { const ty = y + 4 + i * 13; pixelText(c, `${r.nr + 2 + i}`, x + 7, ty, 1, M.farbeWert); pixelText(c, streckenName(e.strecke), x + 17, ty, 1, M.farbeText); if (e.wetter === 'regen') zeichneWetter(c, nass(e), x + b - 13, ty); pixelText(c, t(`zeit.${e.zeit}`), x + b - 18, ty, 1, CONFIG.tageszeit.zeichen[e.zeit], 'rechts'); });
    },
  };

  // --- Siegerehrung (3D-Bühne js/zielrampe.js, Schilder js/siegerehrung.js), dann die Schlusstabelle ---
  let gejubelt = 0;
  const ehrung = {
    id: 'rallyEhrung', blinkt: true, takt: 0.05, buehne: null, get start() { gejubelt = 0; return undefined; },
    baueBuehne(breite) { const r = F.rally, a = api.auto(), l = r.etappen[r.nr]; return baueZielrampe({ tabelle: RL.tabelle(r), lack: a.lack, breite, zeit: l.zeit, look: profil.look, schmutz: r.schmutzZiel, batterie: service.lampenAn(r, [l]), schaden: r.schadenZiel || null }); // (M14: schaden)
      },
    zeichne(c, uhr, blinkAn) {
      const R = ehrung.buehne; if (!R) return; ehrung.uhr = R.uhr; zeichneEhrung(c, R, { name: fahrerName, land, fahne: zeichneFahne }, blinkAn);
      // Fanfare, wenn der Sieger den Pokal hochhält; hast du gewonnen, jubeln später alle nochmals
      if (gejubelt === 0 && R.uhr >= R.JUBEL) { gejubelt = 1; api.fanfare(true, true); } else if (gejubelt === 1 && R.sieg && R.uhr >= R.SPRUDEL + 1) { gejubelt = 2; api.fanfare(false, true); }
    },
    // Erster Druck: direkt zum Pokal, der nächste zur Schlusstabelle (die ersten Sekunden kann man nicht aus Versehen wegdrücken)
    uhr: 0, taste: () => { const R = ehrung.buehne; if (!R || R.uhr < 1) return; if (R.uhr < R.JUBEL) R.springe(); else menue.zeige(schluss); },
  };
  // Die Bestenliste vergleicht nur die eigenen Rallys: so schreiben, dass es niemand mit dem Rang in dieser Rally verwechselt
  const eintragText = (r) => { const e = r.eingetragen, was = `${t('rally.etappen', { n: r.laenge })}, ${t(`rally.stufe.${r.stufe}`)}`; return t(e.platz > 1 ? 'rally.eintragPlatz' : (e.erste ?? RL.ladeBeste(r.laenge, r.stufe).length < 2) ? 'rally.eintragErster' : 'rally.eintragBest', { n: e.platz, was }); };
  const schluss = {
    id: 'rallySchluss', breite: BREITE, titel: 'rally.schluss', zurueck: () => false, get start() { return schluss.eintraege().findIndex((e) => e.text === 'rally.fertig'); },
    eintraege: () => { const r = F.rally; return r && r.zeiten.length ? [...tabellenEintraege(r), ...(r.eingetragen && r.eingetragen.platz ? [textZeile(() => eintragText(r), M.farbeTitel, true)] : []), leer(1), knopf('rally.fertig', () => { F.fertig(); })] : [ZURUECK]; },
  };

  // --- Rally-Bestenliste: Top 5 je Länge und Stufe (von der Bestzeiten-Seite) ---
  const bestWahl = { laenge: RC.laengen[0], stufe: 'mittel' };
  const besten = {
    id: 'rallyBesten', titel: 'rally.bestenliste', breite: 252, get start() { Object.assign(bestWahl, RL.ladeWahl()); return undefined; },
    eintraege: () => {
      const l = RL.ladeBeste(bestWahl.laenge, bestWahl.stufe), platz = (c, x, y, w, f) => { [[10, w[0], 'rechts', f[0]], [84, w[1], 'rechts', f[1]], [104, w[2], 'links', f[2]], [140, w[3], 'links', f[3]], [186, w[4], 'links', f[4]]].forEach(([dx, text, art, farbe]) => pixelText(c, text, x + dx, y + 2, 1, farbe, art)); };
      return [
        { typ: 'auswahl', text: 'rally.laenge', optionen: () => optionen(RL.bestenLaengen(), (n) => t('rally.etappen', { n })), lesen: () => bestWahl.laenge, setzen: (w) => { bestWahl.laenge = w; } },
        { typ: 'auswahl', text: 'rally.stufe', optionen: () => optionen(RL.STUFEN, (s) => t(`rally.stufe.${s}`)), lesen: () => bestWahl.stufe, setzen: (w) => { bestWahl.stufe = w; } }, leer(3),
        zeile(11, (c, x, y) => platz(c, x, y, ['', t('rally.gesamt'), t('rally.rangKurz'), t('bestzeiten.auto'), t('bestzeiten.datum')], Array(5).fill(M.farbeGruppe))),
        ...Array.from({ length: RL.BESTEN_ANZAHL }, (_, i) => { const e = l[i]; return zeile(11, (c, x, y, b) => { if (e) platz(c, x, y, [`${i + 1}.`, RL.kurzZeit(e.gesamt), `${e.rang}.`, kurzName(e.auto), formatDatum(e.datum, aktuelleSprache())], [M.farbeWert, M.farbeText, e.rang === 1 ? C.fuehrt : M.farbeText, M.farbeText, M.farbeHinweis]); else if (!l.length && i === 1) pixelText(c, t('rally.keineBesten'), x + b / 2, y + 2, 1, M.farbeHinweis, 'mitte'); },
          () => (e ? `${i + 1}. ${RL.kurzZeit(e.gesamt)} ${e.rang}. ${kurzName(e.auto)}` : '')); }),
        leer(3), ZURUECK,
      ];
    },
  };

  return { menue: menueSeite, neu: neuSeite, neuFrage, plan, planBlick, vorschau, pause, abbruchFrage, ziel, stand: standSeite, reparatur, service, ehrung, schluss, besten };
}
