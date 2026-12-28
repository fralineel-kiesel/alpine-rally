// Menü-Baustein (seit M5a): Seiten mit einer Liste von Einträgen, gezeichnet im 320x180-Raster.
// Unabhängig von der Eingabeart: Tastatur, Gamepad und Maus (später Touch) rufen nur
// hoch(), runter(), links(), rechts(), bestaetigen(), zurueck(), maus(x, y, art) auf.
//
// Eintrag-Typen:
//   { typ: 'aktion', text, aktion(), wert?() }            Knopf (wert = Text rechts, optional)
//   { typ: 'umschalter', text, lesen(), setzen(b) }        AN / AUS
//   { typ: 'auswahl', text, optionen() -> [{ wert, text }], lesen(), setzen(w), ok?() }   (ok = statt weiterzuschalten, M13f)
//   { typ: 'regler', text, min, max, schritt, lesen(), setzen(w), anzeige(w) }
//   { typ: 'taste', aktion }                               Tastenbelegung (Taste 1 und Taste 2)
//   { typ: 'gruppe', text }                                Überschrift (nicht wählbar)
//   { typ: 'info', hoehe, breite, zeichne(ctx, x, y, b, gewaehlt), waehlbar? }  freie Zeile
//   { typ: 'zurueck' }                                     "ZURÜCK" (immer der letzte Punkt)
//   { typ: 'kacheln', hoehe, kacheln: [{ text, zeile, bild(c, x, y, b, h), aktion }] }  grosse Kacheln nebeneinander (M13f): links/rechts
//                                                          wechselt, Zeigen und Antippen gehen; seite.startPlatz = Nummer der vorgewählten; flach: true (M15) = kleine Textknöpfe in einer Zeile
//   aktion mit knopf: true (M13f) = grosser Knopf (LOS!, RALLY STARTEN); fortschritt() = 0..1 füllt ihn als Balken, solange er gesperrt ist
// text: Schlüssel aus js/texte.js oder eine Funktion, die den Text liefert. hinweis: ebenso (unten in der Tafel).
// Eine Seite: { id, titel, eintraege (Liste oder Funktion), start?, oben?, logo?, zurueck?(), hinweis?, startKnopf?(), rollen?,
//               zeichne?(ctx, uhr, blinkAn) + taste?() + blinkt für ganz eigene Seiten (Titelbildschirm),
//               eingabe?(art) + maus?(x, y) dazu (M13e) = eigene Seite, die jede Richtung selbst auswertet (Name im Profil) }
// rollen (M5a.1): Textseite (z. B. Credits) mit kaum wählbaren Einträgen: hoch/runter (und Mausrad) rollen die Seite,
//               statt die Auswahl zu wechseln (die Auswahl bleibt auf ZURÜCK). Passt sie ganz, ist alles wie sonst.
// rollenWahl (M9a): lange Seite mit Tabellen und wenigen Knöpfen (Steuerung): hoch/runter wählen den nächsten Knopf,
//               wenn er ganz zu sehen ist, sonst rollen sie die Seite dorthin (so ist jede Zeile erreichbar).
// M5b: titelFarbe?(blinkAn) = eigene Farbe der Titelzeile (z. B. blinkend, mit blinkt: true),
//      kurztaste?(code) = Taste, die sonst nichts tut, auf dieser Seite auswerten (z. B. R = Neu starten); true = erledigt
// M8c (Garage): breite = feste Tafelbreite, spalte = Einträge nur in einer linken Spalte dieser Breite, minHoehe = Tafel
//      mindestens so hoch, zeichneRechts(ctx, x, y, b, h) = eigener Inhalt rechts neben der Spalte;
//      Eintrag beimWaehlen() = wird gerufen, sobald der Zeiger auf den Eintrag kommt (Tastatur, Gamepad, Maus);
//      (seit M8d benutzt keine Seite mehr beimWaehlen: die Garage wählt erst beim Bestätigen)
//      gesperrt?() (M13d) = Eintrag steht grau da und ist gerade nicht wählbar; seite.takt (M13d) = Sekunden, nach denen sich die Seite
//      von selbst neu zeichnet (bewegte Seiten: Service-Park, Siegerehrung);
//      M13e: davor malt ein eigenes Bild hinter und neben die Tafel, baueBuehne baut eine 3D-Bühne auf dem ganzen Bild (main.js)
//      auswahl mit neben() -> { text, farbe } = Zusatz links vom Wert (M15);
//      auswahl mit probe(wert) -> [Farbe, ...] = kleine Farbprobe vor dem Wert; farbeText() = Textfarbe, wenn nicht gewählt.
// Seiten werden nur bei Änderung neu gezeichnet (auf ein eigenes Bild), sonst nur kopiert.
// M7a: klang(art, wert) = Menü-Ton (tick, bestaetigen, zurueck, regler mit Wert 0..1, fehler); hängt an denselben
//      Aufrufen für alle Eingabearten. Ein seite.zurueck(), das false liefert, tut nichts (dann auch kein Ton).

import { CONFIG } from './config.js';
import { pixelText, textBreite, zeichneTafel } from './pixel.js';
import { t, beiSprachwechsel } from './texte.js';

const B = 320, H = 180;
const ZEIGER = '▶';

// tasteBelegen(aktion, platz, code) -> Ergebnis wie einstellungen.belegeTaste, tasteLesen(aktion, platz) -> Code,
// tasteName(code) und aktionName(aktion) -> Text für die Anzeige
export function baueMenue({ tasteBelegen, tasteLesen, tasteName, aktionName, klang = () => {} }) {
  const M = CONFIG.menue;
  const leinwand = () => {
    const c = document.createElement('canvas');
    c.width = B; c.height = H;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return { c, x };
  };
  let bild = leinwand(), bildAlt = leinwand();
  const stapel = [];          // offene Seiten: { seite, wahl, scroll, platz }
  let schmutzig = true;       // neu zeichnen?
  let blende = 1;             // Übergang zwischen Seiten: 0 = gerade gewechselt, 1 = fertig (M13f: gleiten statt blenden, siehe wechselBild)
  let uhr = 0, blinkAn = true, gemalt = 0;
  let warten = null;          // Tastenbelegung: wartet auf eine Taste { aktion, platz }
  let meldung = null;         // Warnung unten { text, farbe, bis }
  let ziehen = null;          // Maus zieht gerade einen Regler { nr }
  let druckNr = -1;           // Maus gedrückt auf Eintrag Nr.
  let treffer = [];           // Trefferflächen der sichtbaren Einträge (für Maus und später Touch)
  let eingabeZu = false; // M13f: Zielflagge wischt gerade: keine Eingaben mehr
  const padZustand = { richtung: 0, zeit: 0 };
  let letzteEingabe = 'tastatur'; // M8e: zuletzt benutzt ('tastatur', 'gamepad', seit M9a 'touch'), für die Hinweiszeile der Garage
  const eingabe = (art) => { if (art !== letzteEingabe) { letzteEingabe = art; schmutzig = true; } };
  beiSprachwechsel(() => { schmutzig = true; });

  const txt = (x) => (typeof x === 'function' ? x() : t(x));
  const oben = () => stapel[stapel.length - 1];
  const liste = (s) => (typeof s.eintraege === 'function' ? s.eintraege() : s.eintraege || []);
  const gesperrt = (e) => !!(e.gesperrt && e.gesperrt()); // M13d
  const waehlbar = (e) => e && !gesperrt(e) && e.typ !== 'gruppe' && !(e.typ === 'info' && !e.waehlbar);

  function erster(s, ab = 0) {
    const l = liste(s);
    for (let i = ab; i < l.length; i++) if (waehlbar(l[i])) return i;
    return -1;
  }

  // --- Seiten öffnen / schliessen (M13f: die Seiten gleiten, vorwärts von rechts, zurück von links) ---
  // Eingaben gehen sofort an die neue Seite, auch wenn sie noch gleitet. Beim Titel und bei den 3D-Bühnen wird wie bisher geblendet
  let gleitet = 0, seiteAlt = null; // 1 = vorwärts, -1 = zurück, 0 = blenden; die Seite, die hinausgleitet
  let frisch = false;               // zeigt "bild" schon die oberste Seite?
  const blendet = (s) => !s || !!s.baueBuehne || (!!s.zeichne && !s.eingabe);
  function wechselBild(richtung, neu) {
    // das bisherige Bild bleibt für den Übergang stehen (ist die Seite dazwischen noch gar nicht gemalt, bleibt das davor)
    const alt = oben() ? oben().seite : null;
    if (frisch) { const a = bildAlt; bildAlt = bild; bild = a; seiteAlt = alt; }
    frisch = false;
    gleitet = blendet(alt) || blendet(neu) ? 0 : richtung;
    blende = 0;
    schmutzig = true;
    warten = null; meldung = null; ziehen = null; druckNr = -1;
    treffer = []; // alte Trefferflächen gelten nicht mehr (neue nach dem nächsten Zeichnen)
  }
  function oeffne(seite, ohneBlende = false) {
    const l = liste(seite);
    const start = seite.start != null && waehlbar(l[seite.start]) ? seite.start : erster(seite);
    if (!ohneBlende) wechselBild(1, seite); else { schmutzig = true; frisch = false; treffer = []; }
    stapel.push({ seite, wahl: start, scroll: 0, platz: seite.startPlatz || 0, maxScroll: 0 });
  }
  function schliesse() {
    if (stapel.length <= 1) return false;
    wechselBild(-1, stapel[stapel.length - 2].seite);
    stapel.pop();
    return true;
  }
  // ganzer Stapel neu (z. B. Pause, Hauptmenü); richtung: 1 = vorwärts, -1 = zurück
  function zeige(seite, ohneBlende = false, richtung = 1) {
    if (!ohneBlende && stapel.length) wechselBild(richtung, seite);
    stapel.length = 0;
    oeffne(seite, true);
    if (ohneBlende) { blende = 1; meldung = null; warten = null; }
  }
  // Übergang einen Schritt weiter (main.js ruft das am Anfang jedes Bilds: 3D-Vorschau und Tafel stehen so immer am selben Ort)
  let vorgerueckt = false;
  function uebergang(dt) { vorgerueckt = true; if (blende < 1) blende = Math.min(1, blende + dt / (gleitet ? M.gleiten : M.blende)); if (blende >= 1) seiteAlt = null; }
  // Lage der neuen (0) und der alten Seite (1) in ganzen Pixeln, weich gebremst
  function versatz(alt) { if (!gleitet || blende >= 1) return 0; const e = 1 - (1 - blende) ** 3; return Math.round(gleitet * B * (alt ? -e : 1 - e)); }

  // --- Bedienung (für alle Eingabearten gleich) ---
  // M13e: Seite mit eigener Eingabe (z. B. Name): eingabe('hoch' | 'runter' | 'links' | 'rechts' | 'ok' | 'zurueck') gibt den Ton zurück (null = keiner)
  function eigene(art) { const ton = oben().seite.eingabe(art); schmutzig = true; if (ton) klang(ton); }
  function waehle(nr) {
    const o = oben();
    if (!o || nr === o.wahl) return;
    o.wahl = nr;
    o.zeigeWahl = true; // (M9a, rollenWahl: die neue Auswahl beim Zeichnen sichtbar machen)
    schmutzig = true;
    klang('tick');
    const e = liste(o.seite)[nr];
    if (e && e.beimWaehlen) e.beimWaehlen(); // M8c: z. B. Garage: Auto sofort wechseln
  }
  function schritt(r) {
    const o = oben();
    if (o && o.seite.eingabe) { eigene(r < 0 ? 'hoch' : 'runter'); return; }
    if (!o || o.seite.zeichne) return;
    // Textseite, die nicht ganz passt: rollen statt wählen (maxScroll merkt sich render)
    if (o.seite.rollen && o.maxScroll > 0) {
      const neu = Math.max(0, Math.min(o.maxScroll, o.scroll + r * M.rollenSchritt));
      if (neu !== o.scroll) { o.scroll = neu; schmutzig = true; }
      return;
    }
    const l = liste(o.seite);
    if (!l.length) return;
    // M9a: rollen und wählen gemischt (der nächste Knopf in Richtung r wird gewählt, sobald er ganz zu sehen ist)
    if (o.seite.rollenWahl && o.maxScroll > 0 && o.masse) {
      let j = -1, y = 0, von = 0, bis = 0;
      for (let i = o.wahl + r; i >= 0 && i < l.length; i += r) if (waehlbar(l[i])) { j = i; break; }
      for (let i = 0; i < l.length && j >= 0; i++) { if (i === j) { von = y; bis = y + zeilenHoehe(l[i]); } y += zeilenHoehe(l[i]); }
      const ganz = j >= 0 && von >= o.scroll && bis <= o.scroll + o.masse.sichtH;
      const kann = r > 0 ? o.scroll < o.maxScroll : o.scroll > 0;
      if (kann && !ganz) { o.scroll = Math.max(0, Math.min(o.maxScroll, o.scroll + r * M.rollenSchritt)); schmutzig = true; return; }
      if (j >= 0) { waehle(j); return; }
    }
    let i = o.wahl;
    for (let n = 0; n < l.length; n++) {
      i = (i + r + l.length) % l.length;
      if (waehlbar(l[i])) { waehle(i); return; }
    }
  }
  const eintrag = () => { const o = oben(); return o && o.wahl >= 0 ? liste(o.seite)[o.wahl] : null; };

  function aendern(e, r) {
    if (oben() && oben().seite.eingabe) { eigene(r > 0 ? 'rechts' : 'links'); return; }
    if (!e) return;
    if (e.typ === 'umschalter') { e.setzen(!e.lesen()); klang('bestaetigen'); }
    else if (e.typ === 'auswahl') {
      const opt = e.optionen();
      const i = Math.max(0, opt.findIndex((o) => o.wert === e.lesen()));
      e.setzen(opt[(i + r + opt.length) % opt.length].wert);
      klang('bestaetigen');
    } else if (e.typ === 'regler') {
      const w = Math.min(e.max, Math.max(e.min, e.lesen() + r * e.schritt));
      if (w !== e.lesen()) { e.setzen(w); klang('regler', (w - e.min) / (e.max - e.min)); }
    } else if (e.typ === 'taste') {
      const p = r > 0 ? 1 : 0;
      if (oben().platz !== p) klang('tick');
      oben().platz = p;
    } else if (e.typ === 'kacheln') { // M13f: kein Umlauf (links ist links)
      const p = Math.max(0, Math.min(e.kacheln.length - 1, oben().platz + r));
      if (oben().platz !== p) klang('tick');
      oben().platz = p;
    } else return;
    schmutzig = true;
  }

  function bestaetigen() {
    const o = oben();
    if (!o) return;
    if (o.seite.eingabe) { eigene('ok'); return; }
    if (o.seite.zeichne) { if (o.seite.taste) { o.seite.taste(); klang('bestaetigen'); } return; }
    const e = eintrag();
    if (!e) return;
    if (gesperrt(e)) return; // (M13f: der Zeiger kann schon auf einem noch gesperrten Knopf warten)
    // (der Ton kommt nach der Aktion: wird dabei weitergefahren, hat der Pausenton Vorrang)
    // (M8e: gibt die Aktion 'ohneTon' zurück, macht sie selbst einen Klang, z. B. Aufheulen in der Garage)
    if (e.typ === 'aktion' || (e.typ === 'info' && e.aktion)) { if (e.aktion() !== 'ohneTon') klang('bestaetigen'); } // (M10b: wählbare Info-Zeile mit Aktion, z. B. Etappe)
    else if (e.typ === 'kacheln') { e.kacheln[o.platz].aktion(); klang('bestaetigen'); }
    else if (e.typ === 'zurueck') zurueck();
    else if (e.typ === 'auswahl' && e.ok) { e.ok(); klang('bestaetigen'); } // M13f: OK wählt nicht das Nächste, sondern geht weiter
    else if (e.typ === 'umschalter' || e.typ === 'auswahl') aendern(e, 1);
    else if (e.typ === 'taste') { warten = { aktion: e.aktion, platz: o.platz }; meldung = null; klang('bestaetigen'); }
    schmutzig = true;
  }

  function zurueck() {
    if (warten) { warten = null; schmutzig = true; klang('zurueck'); return; }
    const o = oben();
    if (!o) return;
    if (o.seite.eingabe) { eigene('zurueck'); return; }
    if (o.seite.zurueck) { if (o.seite.zurueck() !== false) klang('zurueck'); }
    else if (schliesse()) klang('zurueck');
  }

  function zeigeMeldung(text, farbe = M.farbeWarnung, dauer = M.meldungDauer) {
    meldung = { text, farbe, bis: uhr + dauer };
    schmutzig = true;
    if (farbe === M.farbeWarnung) klang('fehler'); // "SCHON BELEGT", "RESERVIERT" ...
  }

  // Tastatur. Ergebnis true = Taste erledigt (M9a: die Touch-Knöpfe rufen das auch, mit art 'touch')
  function taste(code, wiederholt, art = 'tastatur') {
    eingabe(art);
    const o = oben();
    if (!o) return false;
    if (eingabeZu) return true;
    if (warten) {
      if (wiederholt) return true;
      if (code === 'Escape') { warten = null; schmutzig = true; klang('zurueck'); return true; }
      const w = warten;
      warten = null;
      const erg = tasteBelegen(w.aktion, w.platz, code === 'Delete' ? null : code);
      if (erg.art === 'reserviert') zeigeMeldung(t('tasten.reserviert', { taste: tasteName(code) }));
      else if (erg.art === 'belegt') zeigeMeldung(t('tasten.belegt', { aktion: aktionName(erg.mit) }));
      else if (erg.art === 'nichtLeer') zeigeMeldung(t('tasten.nichtLeer'));
      else if (erg.art === 'getauscht') { zeigeMeldung(t('tasten.getauscht', { aktion: aktionName(erg.mit) }), M.farbeTitel); klang('bestaetigen'); }
      else klang('bestaetigen');
      schmutzig = true;
      return true;
    }
    if (o.seite.zeichne && !o.seite.eingabe) { if (!wiederholt && o.seite.taste) { o.seite.taste(); klang('bestaetigen'); } return true; }
    switch (code) {
      case 'ArrowUp': case 'KeyW': schritt(-1); return true;
      case 'ArrowDown': case 'KeyS': schritt(1); return true;
      case 'ArrowLeft': case 'KeyA': aendern(eintrag(), -1); return true;
      case 'ArrowRight': case 'KeyD': aendern(eintrag(), 1); return true;
      case 'Enter': case 'NumpadEnter': case 'Space': if (!wiederholt) bestaetigen(); return true;
      case 'Escape': case 'Backspace': if (!wiederholt) zurueck(); return true;
      default:
        if (!wiederholt && o.seite.kurztaste) o.seite.kurztaste(code);
        return true; // im Menü sonst nichts
    }
  }

  // Gamepad (einmal pro Bild): Steuerkreuz/linker Stick mit Wiederholung, A = bestätigen, B = zurück
  function gamepad(dt, pad) {
    const o = oben();
    if (!o || !pad.da || eingabeZu) return;
    if (pad.irgendeinNeu || Math.abs(pad.achseX) > M.stickSchwelle || Math.abs(pad.achseY) > M.stickSchwelle) eingabe('gamepad');
    const G = M.gamepad;
    if (warten) { if (pad.neu[G.abbrechen]) { warten = null; schmutzig = true; klang('zurueck'); } return; }
    if (o.seite.zeichne && !o.seite.eingabe) { if (pad.irgendeinNeu && o.seite.taste) { o.seite.taste(); klang('bestaetigen'); } return; }
    if (pad.neu[G.bestaetigen]) { bestaetigen(); return; }
    if (pad.neu[G.abbrechen]) { zurueck(); return; }
    if (pad.neu[G.pause] && o.seite.startKnopf) { o.seite.startKnopf(); return; }
    const s = M.stickSchwelle;
    let r = 0;
    if (pad.gedrueckt[G.hoch] || pad.achseY < -s) r = 1;
    else if (pad.gedrueckt[G.runter] || pad.achseY > s) r = 2;
    else if (pad.gedrueckt[G.links] || pad.achseX < -s) r = 3;
    else if (pad.gedrueckt[G.rechts] || pad.achseX > s) r = 4;
    const p = padZustand;
    let los = false;
    if (r !== p.richtung) { p.richtung = r; p.zeit = M.wiederholenNach; los = r !== 0; }
    else if (r) { p.zeit -= dt; if (p.zeit <= 0) { p.zeit = M.wiederholenAlle; los = true; } }
    if (!los) return;
    if (r === 1) schritt(-1); else if (r === 2) schritt(1); else aendern(eintrag(), r === 3 ? -1 : 1);
  }

  // Maus (später auch Touch): x, y im 320x180-Raster; art = 'bewegen', 'druecken', 'loslassen', 'rad' (dy)
  function trefferBei(x, y) {
    for (const h of treffer) if (x >= h.x && x < h.x + h.b && y >= h.y && y < h.y + h.h) return h;
    return null;
  }
  function reglerAuf(h, x) {
    const e = liste(oben().seite)[h.nr];
    const f = Math.min(1, Math.max(0, (x - h.reglerX) / h.reglerB));
    const w = Math.round((e.min + f * (e.max - e.min)) / e.schritt) * e.schritt;
    if (w !== e.lesen()) { e.setzen(w); schmutzig = true; klang('regler', (w - e.min) / (e.max - e.min)); }
  }
  function maus(x, y, art, dy = 0) {
    const o = oben();
    if (!o || eingabeZu) return;
    if (o.seite.eingabe) { if (art === 'rad') eigene(dy > 0 ? 'runter' : 'hoch'); else if (art === 'druecken') { const ton = o.seite.maus(x, y); schmutzig = true; if (ton) klang(ton); } return; }
    if (o.seite.zeichne) { if (art === 'druecken' && o.seite.taste) { o.seite.taste(); klang('bestaetigen'); } return; }
    if (art === 'rad') { if (!warten) schritt(dy > 0 ? 1 : -1); return; }
    const h = trefferBei(x, y);
    if (art === 'bewegen') {
      if (ziehen) { reglerAuf(ziehen, x); return; }
      if (h && !warten) {
        waehle(h.nr);
        if (h.platz != null && h.platz !== o.platz) { o.platz = h.platz; schmutzig = true; if (h.kachel) klang('tick'); }
      }
      return;
    }
    if (art === 'druecken') {
      if (warten) { warten = null; schmutzig = true; klang('zurueck'); return; }
      druckNr = h ? h.nr : -1;
      if (h) {
        waehle(h.nr);
        if (h.reglerB && x >= h.reglerX - 3) { ziehen = h; reglerAuf(h, x); }
      }
      return;
    }
    if (art === 'loslassen') {
      if (ziehen) { ziehen = null; druckNr = -1; return; }
      if (h && h.nr === druckNr) {
        const e = liste(o.seite)[h.nr];
        if (e.typ === 'auswahl') aendern(e, x < h.mitte ? -1 : 1);
        else if (e.typ === 'taste' || e.typ === 'kacheln') { if (h.platz != null) { o.platz = h.platz; bestaetigen(); } }
        else if (e.typ !== 'regler') bestaetigen();
      }
      druckNr = -1;
    }
  }

  // --- Zeichnen ----------------------------------------------------------------------------------
  const zeilenHoehe = (e) => e.hoehe ?? (e.typ === 'gruppe' ? 10 : e.knopf ? M.knopfZeile : M.zeile); // (M11a: ?? statt ||, damit Daten-Einträge ohne eigene Zeile die Höhe 0 haben dürfen)
  const SLOT = 56; // Breite eines Tasten-Felds in der Tastenbelegung

  function optionText(e, w) { const o = e.optionen().find((x) => x.wert === w); return o ? txt(o.text) : ''; }
  // Werte stehen rechtsbündig an einer gemeinsamen Kante (Platz für den Pfeil ">" daneben).
  // Regler: Balken und Zahl bei allen Reglern einer Seite gleich breit (reglerZahl = breiteste Zahl)
  const PFEIL = 8, BALKEN = 42, PROBE = 7; // PROBE (M8c): Farbprobe vor dem Wert einer Auswahl
  let reglerZahl = 0;
  const reglerZahlBreite = (e) => Math.max(textBreite(e.anzeige(e.min)), textBreite(e.anzeige(e.max)));
  // Breite des Wert-Teils rechts (für die Tafelbreite: immer das Breiteste, damit nichts springt)
  function wertBreite(e) {
    if (e.typ === 'umschalter') return Math.max(textBreite(t('wert.an')), textBreite(t('wert.aus'))) + 2 * PFEIL;
    if (e.typ === 'auswahl') return Math.max(...e.optionen().map((o) => textBreite(txt(o.text)))) + 2 * PFEIL + (e.probe ? PROBE + 3 : 0);
    if (e.typ === 'regler') return BALKEN + 4 + reglerZahl + PFEIL;
    if (e.typ === 'aktion' && e.wert) return textBreite(e.wert()) + PFEIL;
    return 0;
  }

  function render() {
    const { x: c } = bild;
    c.clearRect(0, 0, B, H);
    treffer = [];
    const o = oben();
    if (!o) return;
    const s = o.seite;
    if (s.zeichne) { s.zeichne(c, uhr, blinkAn); return; }
    const l = liste(s);
    const innen = M.innen;
    const tasten = l.filter((e) => e.typ === 'taste');
    const tasteLabel = tasten.length ? Math.max(...tasten.map((e) => textBreite(aktionName(e.aktion)))) : 0;
    reglerZahl = 0;
    for (const e of l) if (e.typ === 'regler') reglerZahl = Math.max(reglerZahl, reglerZahlBreite(e));

    // Breite: so schmal wie möglich
    let inhalt = s.titel ? textBreite(txt(s.titel)) : 0;
    for (const e of l) {
      let b;
      if (e.typ === 'gruppe') b = textBreite(txt(e.text));
      else if (e.typ === 'info') b = typeof e.breite === 'function' ? e.breite() : e.breite || 0;
      else if (e.typ === 'taste') b = 10 + tasteLabel + 8 + SLOT * 2 + 4;
      else if (e.typ === 'kacheln') b = e.flach ? e.kacheln.reduce((a, k) => a + textBreite(txt(k.text)) + 14, 0) : 0;
      else { const w = wertBreite(e); b = 10 + textBreite(e.typ === 'zurueck' ? t('menue.zurueck') : txt(e.text)) + (w ? 10 + w : 0); }
      if (b > inhalt) inhalt = b;
      if (e.hinweis) inhalt = Math.max(inhalt, textBreite(txt(e.hinweis)));
    }
    if (s.hinweis) inhalt = Math.max(inhalt, textBreite(txt(s.hinweis)));
    if (tasten.length) inhalt = Math.max(inhalt, textBreite(t('tasten.abbrechen')), textBreite(t('tasten.druecken')));
    if (meldung) inhalt = Math.max(inhalt, textBreite(meldung.text));
    const breite = s.breite ? Math.min(B - 4, s.breite) : Math.min(B - 4, inhalt + 2 * innen + 2);
    const spalte = s.spalte ? Math.min(breite, s.spalte) : breite; // M8c: Einträge nur links (Garage)

    // Höhe, ggf. mit Rollen
    const sel = l[o.wahl];
    const hinweis = meldung ? meldung.text
      : warten ? t('tasten.druecken')
      : sel && sel.hinweis ? txt(sel.hinweis) : s.hinweis ? txt(s.hinweis) : '';
    const mitHinweis = !!(s.hinweis || l.some((e) => e.hinweis) || tasten.length);
    const kopf = s.titel ? 5 + 7 + 6 : 5;
    const fuss = (mitHinweis ? 4 + 7 + 1 : 0) + 4;
    const yOben = s.oben ?? null;
    const maxH = H - (yOben ?? 4) - 4;
    let gesamt = 0;
    for (const e of l) gesamt += zeilenHoehe(e);
    const sichtH = Math.min(gesamt, maxH - kopf - fuss);
    const hoehe = Math.max(kopf + sichtH + fuss, Math.min(maxH, s.minHoehe || 0));
    const x0 = Math.round((B - breite) / 2);
    const y0 = yOben ?? Math.round((H - hoehe) / 2);

    o.maxScroll = Math.max(0, gesamt - sichtH);
    o.masse = { gesamt, sichtH, breite, inhalt, y0, hoehe }; // für Tests (Seite passt? rollt?)
    // Rollen: der gewählte Eintrag (mit seiner Überschrift) bleibt sichtbar
    // (Textseiten rollen selbst, siehe schritt(); sie beginnen oben)
    if (s.rollen || (s.rollenWahl && !o.zeigeWahl)) o.scroll = Math.max(0, Math.min(o.maxScroll, o.scroll));
    else if (gesamt > sichtH && o.wahl >= 0) {
      let y = 0, yWahl = 0;
      for (let i = 0; i < l.length; i++) { if (i === o.wahl) yWahl = y; y += zeilenHoehe(l[i]); }
      let von = yWahl;
      if (o.wahl > 0 && l[o.wahl - 1].typ === 'gruppe') von -= zeilenHoehe(l[o.wahl - 1]);
      const bis = yWahl + zeilenHoehe(sel);
      if (von < o.scroll) o.scroll = von;
      if (bis > o.scroll + sichtH) o.scroll = bis - sichtH;
      o.scroll = Math.max(0, Math.min(gesamt - sichtH, o.scroll));
    } else o.scroll = 0;
    o.zeigeWahl = false;

    if (s.davor) s.davor(c); // M13e: frei neben oder über der Tafel (z. B. Titelband im Service-Park)
    // Schriftzug über der Tafel (Hauptmenü)
    if (s.logo) pixelText(c, t('titel.name'), B / 2, 8, 2, M.farbeTitel, 'mitte');
    zeichneTafel(c, x0, y0, breite, hoehe, M.ecke, M.farbeTafel, M.farbeRand);
    const xi = x0 + 1 + innen, xr = x0 + spalte - 1 - innen;
    if (s.titel) {
      pixelText(c, txt(s.titel), x0 + breite / 2, y0 + 5, 1, s.titelFarbe ? s.titelFarbe(blinkAn) : M.farbeTitel, 'mitte');
      c.fillStyle = M.farbeRand;
      c.globalAlpha = 0.35;
      c.fillRect(x0 + 4, y0 + 15, breite - 8, 1);
      c.globalAlpha = 1;
    }
    // Einträge
    const yL = y0 + kopf;
    c.save();
    c.beginPath(); c.rect(x0 + 1, yL, breite - 2, sichtH); c.clip();
    let y = yL - o.scroll;
    for (let i = 0; i < l.length; i++) {
      const e = l[i], h = zeilenHoehe(e);
      const sichtbar = y + h > yL && y < yL + sichtH;
      if (sichtbar) zeile(c, e, i, i === o.wahl, x0, xi, xr, y, h, spalte, tasteLabel, o);
      y += h;
    }
    c.restore();
    // M8c: eigener Inhalt rechts neben der Spalte (Garage: Vorschau-Rahmen, Werte, Texte)
    if (s.zeichneRechts) s.zeichneRechts(c, x0 + spalte, yL, breite - spalte, hoehe - kopf - fuss, { x0, y0, breite, hoehe });
    // Rollen-Pfeile
    if (gesamt > sichtH) {
      // rechts im Rand, neben den Werten
      if (o.scroll > 0) pixelText(c, '▲', x0 + breite - 7, yL, 1, M.farbeTitel);
      if (o.scroll < gesamt - sichtH) pixelText(c, '▼', x0 + breite - 7, yL + sichtH - 6, 1, M.farbeTitel);
    }
    // Hinweis / Warnung unten
    if (mitHinweis && hinweis) {
      const farbe = meldung ? meldung.farbe : warten ? M.farbeAuswahl : M.farbeHinweis;
      pixelText(c, hinweis, x0 + breite / 2, y0 + hoehe - 4 - 7 - 1, 1, farbe, 'mitte');
    }
    if (warten) pixelText(c, t('tasten.abbrechen'), x0 + breite / 2, y0 + hoehe + 3, 1, M.farbeHinweis, 'mitte');
  }

  // Eine Zeile zeichnen und ihre Trefferfläche merken
  function zeile(c, e, i, gewaehlt, x0, xi, xr, y, h, breite, tasteLabel, o) {
    const ty = y + Math.floor((h - 7) / 2);
    if (e.typ === 'gruppe') {
      pixelText(c, txt(e.text), xi, y + 2, 1, M.farbeGruppe);
      return;
    }
    if (e.typ === 'info') {
      if (gewaehlt) { c.fillStyle = M.farbeAuswahlGrund; c.fillRect(x0 + 2, y, breite - 4, h); }
      e.zeichne(c, xi, y, xr - xi, gewaehlt);
      if (e.waehlbar) treffer.push({ nr: i, x: x0, y, b: breite, h });
      return;
    }
    if (e.typ === 'kacheln') { // M13f
      const n = e.kacheln.length, luecke = 4, kb = Math.floor((xr - xi - luecke * (n - 1)) / n);
      if (e.flach) { // M15: kleine Knöpfe nebeneinander in einer Zeile, so breit wie ihr Text
        const w = e.kacheln.map((k) => textBreite(txt(k.text)) + 14), frei = Math.max(0, xr - xi - w.reduce((a, b) => a + b, 0)); let kx = xi;
        e.kacheln.forEach((k, nr) => { const an = gewaehlt && o.platz === nr; if (an) { c.fillStyle = M.farbeAuswahlGrund; c.fillRect(kx - 3, y, w[nr], h); pixelText(c, ZEIGER, kx, ty, 1, M.farbeAuswahl); } pixelText(c, txt(k.text), kx + 10, ty, 1, an ? M.farbeAuswahl : M.farbeText); treffer.push({ nr: i, x: kx - 3, y, b: w[nr], h, platz: nr, kachel: true }); kx += w[nr] + Math.floor(frei / Math.max(1, n - 1)); });
        return;
      }
      e.kacheln.forEach((k, nr) => {
        const kx = xi + nr * (kb + luecke), an = gewaehlt && o.platz === nr;
        c.fillStyle = an ? M.farbeAuswahl : M.farbeRegler; c.fillRect(kx, y, kb, h); // Rahmen
        c.fillStyle = an ? '#3a2a18' : '#1a222c'; c.fillRect(kx + 2, y + 2, kb - 4, h - 4);
        k.bild(c, kx + 2, y + 2, kb - 4, h - 4 - 31);
        if (!an) { c.fillStyle = 'rgba(14, 20, 28, 0.45)'; c.fillRect(kx + 2, y + 2, kb - 4, h - 4 - 31); }
        const text = txt(k.text), gross = textBreite(text, 2) <= kb - 4 ? 2 : 1;
        pixelText(c, text, kx + kb / 2, y + h - 28 + (gross === 1 ? 4 : 0), gross, an ? M.farbeAuswahl : M.farbeText, 'mitte');
        pixelText(c, txt(k.zeile), kx + kb / 2, y + h - 11, 1, an ? M.farbeText : M.farbeHinweis, 'mitte');
        treffer.push({ nr: i, x: kx, y, b: kb, h, platz: nr, kachel: true });
      });
      return;
    }
    if (e.knopf) { // M13f: grosser Knopf
      const text = e.beschriftung ? e.beschriftung() : txt(e.text), bx = x0 + 5, bb = breite - 10, gross = textBreite(text, 2) <= bb - 26 ? 2 : 1, zu = gesperrt(e);
      c.fillStyle = zu ? M.farbeRegler : gewaehlt ? M.farbeAuswahl : M.farbeKnopf; c.fillRect(bx + 1, y, bb - 2, h - 1); c.fillRect(bx, y + 1, bb, h - 3);
      if (zu && e.fortschritt) { c.fillStyle = M.farbeFortschritt; c.fillRect(bx + 1, y + 1, Math.round((bb - 2) * Math.max(0, Math.min(1, e.fortschritt()))), h - 3); }
      const f = zu ? e.fortschritt ? M.farbeText : M.farbeHinweis : gewaehlt ? '#1c140a' : M.farbeText, bt = textBreite(text, gross), tx = Math.round(bx + bb / 2 - bt / 2);
      pixelText(c, text, tx, y + Math.floor((h - 7 * gross) / 2), gross, f, 'links', gewaehlt && !zu ? null : '#101418');
      if (gewaehlt && !zu) pixelText(c, ZEIGER, tx - 11, y + Math.floor((h - 7) / 2), 1, f, 'links', null);
      if (!zu) treffer.push({ nr: i, x: x0, y, b: breite, h });
      return;
    }
    const farbe = gesperrt(e) ? M.farbeRegler : gewaehlt ? M.farbeAuswahl : e.farbeText ? e.farbeText() : M.farbeText; // (M8c: farbeText = eigene Farbe, z. B. gewähltes Auto)
    if (gewaehlt) {
      c.fillStyle = M.farbeAuswahlGrund;
      c.fillRect(x0 + 2, y, breite - 4, h);
      pixelText(c, ZEIGER, xi, ty, 1, M.farbeAuswahl);
    }
    const h0 = { nr: i, x: x0, y, b: breite, h };
    if (!gesperrt(e)) treffer.push(h0);
    const label = e.typ === 'zurueck' ? t('menue.zurueck') : e.typ === 'taste' ? aktionName(e.aktion) : txt(e.text);
    pixelText(c, label, xi + 10, ty, 1, farbe);
    const wf = gewaehlt ? M.farbeAuswahl : M.farbeWert;
    const xw = xr - PFEIL; // rechte Kante der Werte
    if (e.typ === 'umschalter' || e.typ === 'auswahl') {
      const wert = e.typ === 'umschalter' ? t(e.lesen() ? 'wert.an' : 'wert.aus') : optionText(e, e.lesen());
      const tb = pixelText(c, wert, xw, ty, 1, wf, 'rechts');
      // Pfeile zeigen: mit links/rechts umstellen
      if (gewaehlt) { pixelText(c, '<', xw - tb - PFEIL + 1, ty, 1, wf); pixelText(c, '>', xr - 5, ty, 1, wf); }
      h0.mitte = xw - tb / 2;
      if (e.neben) { const n = e.neben(); if (n) pixelText(c, n.text, xw - tb - PFEIL - 4, ty, 1, n.farbe, 'rechts'); } // M15: kleiner Zusatz links vom Wert (Zeit des Geists)
      // M8c: Farbprobe (z. B. Lackierung): kleine Kästchen links vom Wert (und vom Pfeil)
      if (e.probe) {
        const farben = e.probe(e.lesen()) || [];
        const px = xw - tb - PFEIL - PROBE - 1, py = ty;
        c.fillStyle = '#101418'; c.fillRect(px - 1, py - 1, PROBE + 2, 9);
        farben.forEach((f, k) => { c.fillStyle = f; c.fillRect(px, py + Math.round(k * 7 / farben.length), PROBE, Math.round((k + 1) * 7 / farben.length) - Math.round(k * 7 / farben.length)); });
      }
    } else if (e.typ === 'aktion' && e.wert) pixelText(c, e.wert(), xw, ty, 1, wf, 'rechts');
    else if (e.typ === 'regler') {
      const bx = xw - reglerZahl - 4 - BALKEN, by = y + Math.floor(h / 2) - 2;
      const f = (e.lesen() - e.min) / (e.max - e.min);
      c.fillStyle = '#101418'; c.fillRect(bx + 1, by + 1, BALKEN, 5);
      c.fillStyle = M.farbeRegler; c.fillRect(bx, by, BALKEN, 5);
      c.fillStyle = wf; c.fillRect(bx, by, Math.round(BALKEN * f), 5);
      // Knopf
      const kx = bx + Math.round((BALKEN - 2) * f);
      c.fillStyle = '#101418'; c.fillRect(kx + 1, by - 1, 3, 8);
      c.fillStyle = gewaehlt ? '#ffffff' : M.farbeRand; c.fillRect(kx, by - 2, 2, 9);
      pixelText(c, e.anzeige(e.lesen()), xw, ty, 1, wf, 'rechts');
      h0.reglerX = bx; h0.reglerB = BALKEN;
    } else if (e.typ === 'taste') {
      const sx = xr - SLOT * 2 - 4; // Felder rechtsbündig
      for (let k = 0; k < 2; k++) {
        const fx = sx + k * (SLOT + 4);
        const aktiv = gewaehlt && o.platz === k;
        const wartetHier = warten && warten.aktion === e.aktion && warten.platz === k;
        c.fillStyle = aktiv ? 'rgba(255, 154, 46, 0.28)' : 'rgba(255, 255, 255, 0.06)';
        c.fillRect(fx, y + 1, SLOT, h - 2);
        if (aktiv) {
          c.fillStyle = M.farbeAuswahl;
          c.fillRect(fx, y + 1, SLOT, 1); c.fillRect(fx, y + h - 2, SLOT, 1);
          c.fillRect(fx, y + 1, 1, h - 2); c.fillRect(fx + SLOT - 1, y + 1, 1, h - 2);
        }
        const name = wartetHier ? (blinkAn ? '…' : '') : tasteName(tasteLesen(e.aktion, k));
        pixelText(c, name, fx + SLOT / 2, ty, 1, aktiv ? M.farbeAuswahl : M.farbeWert, 'mitte');
        treffer.push({ nr: i, x: fx, y, b: SLOT, h, platz: k });
      }
    }
  }

  return {
    oeffne, schliesse, zeige, zurueck, bestaetigen, schritt, aendern, taste, gamepad, maus, zeigeMeldung,
    hoch: () => schritt(-1), runter: () => schritt(1), links: () => aendern(eintrag(), -1), rechts: () => aendern(eintrag(), 1),
    neuZeichnen() { schmutzig = true; },
    // M13f: Zeiger auf die Zeile mit diesem Text-Schlüssel (ohne Ton)
    // (auchGesperrt: der Zeiger wartet dort, bis die Zeile frei wird)
    waehleZeile(text, auchGesperrt = false) { const o = oben(), i = o ? liste(o.seite).findIndex((e) => e.text === text) : -1; if (i >= 0 && (auchGesperrt || waehlbar(liste(o.seite)[i]))) { o.wahl = i; o.zeigeWahl = true; schmutzig = true; } },
    get seite() { const o = oben(); return o ? o.seite : null; },
    get wahl() { const o = oben(); return o ? o.wahl : -1; },
    get wartet() { return !!warten; },
    get letzteEingabe() { return letzteEingabe; }, // M8e: 'tastatur' oder 'gamepad' (M9a: oder 'touch')
    merkeEingabe: eingabe, // M9a: Touch meldet sich auch beim blossen Antippen
    // für Tests (M5a.1): wie weit ist die Seite gerollt, wie weit kann sie rollen, Masse der Tafel (Pixel)
    get rollen() { const o = oben(); return o ? { scroll: o.scroll, max: o.maxScroll, ...o.masse } : null; },
    get stapel() { return stapel; },
    get treffer() { return treffer; },
    // M8c: wie weit ist die oberste Seite gerade eingeblendet (0..1; beim Seitenwechsel erst aus-, dann einblenden)
    get blende() { return blende; }, // M13e: Seitenwechsel 0 (gerade gewechselt) bis 1 (fertig)
    get einblendung() { return gleitet ? blende : blende < 0.5 ? 0 : blende * 2 - 1; },
    // M13f: Deckkraft der neuen Seite (beim Gleiten immer 1), ihre Lage und die der alten, die gerade hinausgleitet (Pixel nach rechts)
    get deckung() { return gleitet ? 1 : blende < 0.5 ? 0 : blende * 2 - 1; },
    get versatz() { return versatz(false); }, get versatzAlt() { return versatz(true); }, get seiteAlt() { return gleitet && blende < 1 ? seiteAlt : null; },
    uebergang, get gesperrt() { return eingabeZu; }, set gesperrt(w) { eingabeZu = w; ziehen = null; druckNr = -1; },
    // Jedes Bild: Zeit weiter, bei Bedarf neu zeichnen, auf ctx kopieren (alpha = Sichtbarkeit 0..1)
    zeichne(ctx, dt, alpha = 1) {
      uhr += dt;
      const blink = Math.floor(uhr / M.blinken) % 2 === 0;
      const s = oben() && oben().seite;
      if (blink !== blinkAn) { blinkAn = blink; if (warten || (s && s.blinkt)) schmutzig = true; }
      if (meldung && uhr > meldung.bis) { meldung = null; schmutzig = true; }
      if (s && s.takt && uhr - gemalt >= s.takt) schmutzig = true; // M13d
      if (schmutzig) { render(); schmutzig = false; frisch = true; gemalt = uhr; }
      if (!vorgerueckt) uebergang(dt); vorgerueckt = false;
      if (alpha <= 0) return;
      if (gleitet && blende < 1) {
        ctx.globalAlpha = alpha;
        ctx.drawImage(bildAlt.c, versatz(true), 0); ctx.drawImage(bild.c, versatz(false), 0);
      } else if (blende < 0.5) {
        ctx.globalAlpha = alpha * (1 - blende * 2);
        ctx.drawImage(bildAlt.c, 0, 0);
      } else {
        ctx.globalAlpha = alpha * (blende * 2 - 1);
        ctx.drawImage(bild.c, 0, 0);
      }
      ctx.globalAlpha = 1;
    },
  };
}
