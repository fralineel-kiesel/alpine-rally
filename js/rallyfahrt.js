// Rally-Ablauf im Spiel (M13d): führt von Etappe zu Etappe, speichert bei jedem Wechsel, lädt die nächste Strecke (Seite neu).
// Die Regeln und der Spielstand stehen in js/rally.js, die Seiten in js/rallyseiten.js. main.js ruft nur wenige Stellen hier:
//   nachLaden(), imZiel(), cpMeldung(), zielSeite/pauseSeite, schmutz, batterie.
// Die gemerkte Wahl für die einzelne Etappe (Strecke, Zeit, Wetter, Auto, Batterie) bleibt unberührt: Die Rally stellt alles nur für sich ein.
import { CONFIG } from './config.js';
import { t } from './texte.js';
import { STRECKE } from './streckenlader.js';
import { gewaehlteId } from './strecken.js';
import { NACH_WAHL, adresseOhneStrecke } from './etappenwahl.js';
import * as RL from './rally.js';
import { baueRallySeiten } from './rallyseiten.js';
import { ausProzent } from './schaden.js'; // M14

const parameter = () => new URLSearchParams(window.location.search);
// Neu geladen mitten in der Rally (?strecke=<id>&rally=1)? Beides kommt danach aus der Adresse: Ein späteres F5 beginnt normal beim Titel
const VON_RALLY = parameter().get('rally') === '1';
export const PROBE = parameter().get('rallyprobe') === '1'; // Probeschalter: ETAPPE ÜBERSPRINGEN, nichts wird dauerhaft gespeichert

// M14: Proberally: so kaputt kommt das Auto beim Überspringen ins Ziel (Pause, Zeile SCHADEN DAZU)
export const PROBE_STUFEN = { keiner: null, leicht: { motor: 25, reifen: 30, licht: 20 }, schwer: { motor: 85, lenkung: 60, bremsen: 50, federung: 40, reifen: 100, licht: 80 }, alles: { motor: 100, lenkung: 100, bremsen: 100, federung: 100, reifen: 100, licht: 100 } };
// api: { ablauf, menue, seiten (Menüseiten), starten(), losfahren(f) (Zielflagge, dahinter f), autoWechseln(id, lack, merken), auto() -> { auto, lack }, setzeUmwelt(zeit, wetter),
//        normaleUmwelt(), weiter(), zumHauptmenue(), autoModell(), ergebnis(), batterie(), ueberspringen(sekunden, cps), dreck(), tonFrei(), vollbild(), fanfare(lang) }
export function baueRallyFahrt(api) {
  const speicher = RL.baueSpeicher(PROBE), { ablauf, menue } = api;
  let r = null;          // laufende Rally (nur solange man in ihr ist; im Hauptmenü null)
  let vorher = null;     // Auto und Lack der einzelnen Etappe (danach zurück)
  let laedt = false;     // die Seite wird gleich neu geladen
  let gespeichert = true, seit = 0; // seit = wann das Vorschau-Bild kam (ein doppelter Tastendruck auf WEITER soll die Etappe nicht starten)
  const sichern = () => { gespeichert = speicher.schreibe(r); };
  const zeige = (seite) => { if (ablauf.ist('ziel', 'rally')) menue.zeige(seite); else ablauf.wechsle('rally', seite); };

  // In die Rally hinein: Auto mit Lack aus dem Spielstand (nicht gemerkt)
  function hinein(rally) {
    r = rally;
    if (!vorher) vorher = api.auto();
    api.autoWechseln(r.auto, r.lack, false);
  }
  function neuLaden(adresse) { laedt = true; menue.zeigeMeldung(t('etappe.wechsel'), CONFIG.menue.farbeTitel); window.location.replace(adresse); }
  // M14: Ist etwas kaputt, wird zuerst geplant. Ab TEAM STARTEN steht der Plan fest (gespeichert, auch nach Neuladen)
  const zeigeService = () => zeige(RL.planNoetig(r) ? F.seiten.reparatur : F.seiten.service);
  // Zur passenden Seite: Fahrplan, Vorschau, Zwischenstand, Service oder Siegerehrung; für eine andere Strecke wird neu geladen
  function weiterBei() {
    if (r.phase === 'stand') { zeige(F.seiten.stand); return; }
    if (r.phase === 'service') { zeigeService(); return; }
    if (r.phase === 'ende') { siegerehrung(); return; }
    const e = r.etappen[r.nr];
    if (e.strecke !== STRECKE.id) { const u = new URL(adresseOhneStrecke()); u.searchParams.set('strecke', e.strecke); u.searchParams.set('rally', '1'); neuLaden(u.href); return; }
    api.setzeUmwelt(e.zeit, e.wetter); seit = performance.now();
    zeige(r.phase === 'plan' ? F.seiten.plan : F.seiten.vorschau);
  }
  function siegerehrung() {
    if (!r.eingetragen) { const datum = new Date().toISOString(), erste = !RL.ladeBeste(r.laenge, r.stufe).length; r.eingetragen = { datum, erste, platz: PROBE ? 0 : RL.trageEin(r, datum) }; sichern(); }
    zeige(F.seiten.ehrung);
  }

  const F = {
    probe: PROBE, probeSchaden: 'keiner', speicher, seiten: null,
    get rally() { return r; }, get aktiv() { return !!r; }, get laedt() { return laedt; }, get gespeichert() { return gespeichert; },
    get batterie() { return r ? r.batterie : null; },
    get etappensieg() { return !!r && r.zeiten.length > 0 && RL.meineZeile(r).etappeRang === 1; },
    get schmutz() { return r ? r.schmutz : null; },
    get schaden() { return r ? r.schaden || null : null; }, // M14: am Etappenstart
    // Menü: gibt es eine angefangene Rally? { rally, kaputt }
    lies: () => speicher.lies(),
    neu(laenge, stufe) {
      const a = api.auto(); RL.merkeWahl({ laenge, stufe });
      hinein(RL.neueRally({ laenge, stufe, auto: a.auto, lack: a.lack, batterie: api.batterie() })); if (PROBE && api.probeSchaden) r.schaden = { ...api.probeSchaden }; /* (M14: nur in der Proberally, nie in der echten) */ sichern(); weiterBei();
    },
    fortsetzen() {
      const { rally } = speicher.lies(); if (!rally || laedt) return false;
      RL.abbruchBuchen(rally); hinein(rally); sichern(); weiterBei(); return true;
    },
    // Nach dem Laden der Seite: true = es geht mitten in der Rally weiter
    nachLaden() {
      if (!VON_RALLY) return false;
      try { const u = new URL(window.location.href); u.searchParams.delete('strecke'); u.searchParams.delete('rally'); window.history.replaceState(null, '', u.href); } catch { /* egal */ }
      return F.fortsetzen();
    },
    // Fahrplan gesehen
    planGesehen() { if (r.phase === 'plan') { r.phase = 'fahrt'; sichern(); } seit = performance.now(); zeige(F.seiten.vorschau); },
    // START im Vorschau-Bild: ab jetzt gilt die Etappe als begonnen
    start() { if (laedt || performance.now() - seit < 400) return; api.tonFrei(); api.vollbild(); api.losfahren(() => { RL.beginne(r); sichern(); api.starten(); }); }, // (M13f: hinter der Zielflagge)
    // Der eine Neustart (Pause, Zielbildschirm)
    nochmals() { if (laedt || !RL.nochmals(r)) return false; sichern(); api.starten(); return true; },
    imZiel(sekunden) { RL.imZiel(r, sekunden, api.dreck(), api.schaden()); sichern(); },
    // Checkpoint: Rang dieser Etappe und Abstand zum Schnellsten
    cpMeldung(n, sekunden) {
      const s = RL.cpStand(r, n, sekunden), vorn = s.abstand <= 0;
      return { text: t('rally.cp', { rang: s.rang, abstand: RL.abstandText(s.abstand) }), vorn };
    },
    weiterNachZiel() { if (laedt) return; if (RL.letzte(r)) { r.phase = 'ende'; sichern(); siegerehrung(); } else zeige(F.seiten.stand); },
    weiterNachStand() {
      if (laedt) return;
      if (RL.serviceFaellig(r)) { r.phase = 'service'; r.reparatur = null; sichern(); zeigeService(); } else F.naechste();
    },
    naechste() { if (laedt) return; RL.naechsteEtappe(r); sichern(); weiterBei(); },
    teamStarten(liste) { if (laedt || !RL.planNoetig(r)) return; r.reparatur = [...liste]; sichern(); zeige(F.seiten.service); }, // M14
    setzeBatterie(w) { r.batterie = w; sichern(); },
    // Zurück ins Hauptmenü, der Stand bleibt gespeichert. Gehört die gebaute Strecke nicht zur gemerkten Etappe: neu laden
    hinaus() {
      if (laedt) return;
      if (gewaehlteId() !== STRECKE.id) { try { window.sessionStorage.setItem(NACH_WAHL, '1'); } catch { /* dann eben der Titel */ } neuLaden(adresseOhneStrecke()); return; }
      const v = vorher; r = null; vorher = null;
      api.zumHauptmenue(); api.normaleUmwelt(); if (v) api.autoWechseln(v.auto, v.lack, false);
    },
    // Rally zu Ende: Spielstand weg
    fertig() { if (laedt) return; speicher.loesche(); F.hinaus(); },
    verwerfen() { speicher.loesche(); },
    // Probeschalter: plausible Zeit, meistens vorne mit dabei
    ueberspringen() {
      const G = RL.gegner(r)[r.nr].map((g) => g.zeit).sort((a, b) => a - b), i = Math.floor(Math.random() * 3), zeit = Math.max(1, (G[i] + G[i + 1]) / 200 - r.strafe / 100);
      api.ueberspringen(zeit, CONFIG.rally.anteile[STRECKE.id].map((a) => a * zeit), PROBE_STUFEN[F.probeSchaden] && ausProzent(PROBE_STUFEN[F.probeSchaden])); // (M14)
    },
  };
  F.seiten = baueRallySeiten({ ...api, F });
  return F;
}
