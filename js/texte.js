// Alle sichtbaren Texte des Spiels (seit M5a), Deutsch (Schweizer Schreibweise, ss statt ß) und Englisch.
// Ändern: einfach den Text zwischen den Anführungszeichen anpassen. {name} sind Platzhalter
// (z. B. {taste} wird durch den Tastennamen ersetzt) und müssen stehen bleiben.
// Die Pixelschrift kennt nur Grossbuchstaben, Ziffern, Ä Ö Ü und ein paar Zeichen (js/pixel.js).

export const TEXTE = {
  // --- Laden ---
  'lade.titel': { de: 'ALPINE RALLY', en: 'ALPINE RALLY' },
  'lade.bauen': { de: 'Strecke wird gebaut …', en: 'Building the stage …' },
  'lade.fehler': { de: 'Fehler beim Starten:', en: 'Error while starting:' },
  'dokument.titel': { de: 'Alpine Rally', en: 'Alpine Rally' },

  // --- Titelbildschirm ---
  'titel.name': { de: 'ALPINE RALLY', en: 'ALPINE RALLY' },
  'titel.taste': { de: 'TASTE DRÜCKEN', en: 'PRESS ANY KEY' },
  'titel.tippen': { de: 'TIPPEN', en: 'TAP TO START' }, // M9a: im Touch-Modus

  // --- Hauptmenü ---
  'menue.haupt': { de: 'HAUPTMENÜ', en: 'MAIN MENU' },
  // M13f: FAHREN mit den Kacheln EINZELETAPPE und RALLY
  'menue.fahren': { de: 'FAHREN', en: 'DRIVE' },
  'menue.garage': { de: 'GARAGE', en: 'GARAGE' },
  'menue.lack': { de: 'LACK', en: 'PAINT' },
  'menue.los': { de: 'LOS!', en: 'GO!' },
  'fahren.einzel': { de: 'EINZELETAPPE', en: 'SINGLE STAGE' },
  'fahren.einzelZeile': { de: 'DU GEGEN DIE UHR', en: 'YOU AGAINST THE CLOCK' },
  'fahren.rally': { de: 'RALLY', en: 'RALLY' },
  'fahren.rallyZeile': { de: 'ETAPPEN GEGEN 7 GEGNER', en: 'STAGES VS. 7 RIVALS' },
  'menue.rally': { de: 'RALLY', en: 'RALLY' }, // M13d
  'menue.auto': { de: 'AUTO', en: 'CAR' },
  'menue.bestzeiten': { de: 'BESTZEITEN', en: 'BEST TIMES' },
  'menue.einstellungen': { de: 'EINSTELLUNGEN', en: 'SETTINGS' },
  'menue.credits': { de: 'CREDITS', en: 'CREDITS' },
  'menue.zurueck': { de: 'ZURÜCK', en: 'BACK' },

  // --- Auto und Etappe ---
  'auto.rt4.name': { de: 'AUDAN QUARTO', en: 'AUDAN QUARTO' }, // (Id rt4 bleibt: Bestzeiten)
  'auto.rt4.daten1': { de: 'ALLRAD · TURBO · 5 GÄNGE AUTOMATIK', en: 'AWD · TURBO · 5-SPEED AUTOMATIC' },
  'auto.rt4.daten2': { de: 'SCHWERES RALLYAUTO, VIEL TRAKTION', en: 'HEAVY RALLY CAR, LOTS OF TRACTION' },
  'auto.delto.name': { de: 'LANZA DELTO', en: 'LANZA DELTO' }, // M8c
  'auto.delto.daten1': { de: 'ALLRAD · TURBO · 5 GÄNGE AUTOMATIK', en: 'AWD · TURBO · 5-SPEED AUTOMATIC' },
  'auto.delto.daten2': { de: 'KOMPAKT, WENDIG, GRIFFIG', en: 'COMPACT, NIMBLE, GRIPPY' },
  'auto.escorta.name': { de: 'FARD ESCORTA', en: 'FARD ESCORTA' }, // M8c
  'auto.escorta.daten1': { de: 'HINTERRAD · OHNE TURBO · 5 GÄNGE AUTOMATIK', en: 'RWD · NO TURBO · 5-SPEED AUTOMATIC' },
  'auto.escorta.daten2': { de: 'LEICHT, DRIFTET GERN, SCHOTTER-SPEZIALIST', en: 'LIGHT, LOVES TO DRIFT, GRAVEL SPECIALIST' }, // M10b.1
  'auto.l073.name': { de: 'LANZA 073', en: 'LANZA 073' }, // M8e
  'auto.l073.daten1': { de: 'MITTELMOTOR · HINTERRAD · KOMPRESSOR', en: 'MID-ENGINE · RWD · SUPERCHARGER' },
  'auto.l073.daten2': { de: 'LEICHT, SCHNELL, ZICKIG', en: 'LIGHT, FAST, TWITCHY' },
  'auto.imprexa.name': { de: 'SUBORA IMPREXA', en: 'SUBORA IMPREXA' }, // M8e
  'auto.imprexa.daten1': { de: 'ALLRAD · TURBO · BOXERMOTOR', en: 'AWD · TURBO · BOXER ENGINE' },
  'auto.imprexa.daten2': { de: 'AUSGEWOGEN, RUHIG, GUTMÜTIG', en: 'BALANCED, CALM, FORGIVING' },
  'auswahl.gewaehlt': { de: 'GEWÄHLT', en: 'SELECTED' },
  // M8c: Garage (Seite AUTO)
  'garage.titel': { de: 'GARAGE', en: 'GARAGE' },
  'garage.lack': { de: 'LACK:', en: 'PAINT:' },
  // M13b: Lampenbatterie (AUTO = nur nachts am Auto)
  'garage.batterie': { de: 'LAMPENBATTERIE:', en: 'LAMP POD:' },
  'garage.batterieHinweis': { de: 'VIER ZUSATZLAMPEN: MEHR LICHT IN DER NACHT', en: 'FOUR EXTRA LAMPS: MORE LIGHT AT NIGHT' },
  'garage.batterieHinweisAuto': { de: 'MEHR LICHT. AUTO: NUR NACHTS MONTIERT', en: 'MORE LIGHT. AUTO: FITTED ONLY AT NIGHT' },
  'licht.abblend': { de: 'ABBLENDLICHT', en: 'LOW BEAM' },
  'licht.fern': { de: 'FERNLICHT', en: 'HIGH BEAM' },
  'licht.aus': { de: 'LICHT AUS', en: 'LIGHTS OFF' },
  'aktion.licht': { de: 'LICHT', en: 'LIGHTS' },
  'tasten.lichtKnopf': { de: 'LICHT (GAMEPAD)', en: 'LIGHTS (GAMEPAD)' },
  'garage.beschleunigung': { de: 'BESCHLEUNIGUNG', en: 'ACCELERATION' },
  'garage.tempo': { de: 'HÖCHSTTEMPO', en: 'TOP SPEED' },
  'garage.grip': { de: 'GRIP', en: 'GRIP' },
  'garage.drift': { de: 'DRIFT', en: 'DRIFT' },
  'garage.hinweis': { de: 'LEERTASTE ODER ENTER = WÄHLEN', en: 'SPACE OR ENTER = SELECT' }, // M8e: Hinweiszeile unten
  'garage.hinweisPad': { de: 'A = WÄHLEN', en: 'A = SELECT' },
  'garage.hinweisTouch': { de: 'A ODER ANTIPPEN = WÄHLEN', en: 'A OR TAP = SELECT' }, // M9a
  // Lackierungen (Namen wie in js/config.js, autoOptik.lackierungen)
  'lack.werk': { de: 'WERK', en: 'WORKS' },
  'lack.gletscher': { de: 'GLETSCHER', en: 'GLACIER' },
  'lack.dunkel': { de: 'DUNKEL', en: 'DARK' },
  'lack.deltoWerk': { de: 'WERK', en: 'WORKS' },
  'lack.rosso': { de: 'ROSSO', en: 'ROSSO' },
  'lack.waldgruen': { de: 'WALDGRÜN', en: 'FOREST' },
  'lack.escortaWerk': { de: 'WERK', en: 'WORKS' },
  'lack.kanarie': { de: 'KANARIE', en: 'CANARY' },
  'lack.tannengruen': { de: 'TANNENGRÜN', en: 'FIR GREEN' },
  'lack.l073Werk': { de: 'WERK', en: 'WORKS' },
  'lack.l073Nacht': { de: 'NACHT', en: 'NIGHT' },
  'lack.l073Eis': { de: 'EIS', en: 'ICE' },
  'lack.imprexaWerk': { de: 'WERK', en: 'WORKS' },
  'lack.imprexaPolar': { de: 'POLAR', en: 'POLAR' },
  'lack.imprexaDunkel': { de: 'DUNKEL', en: 'DARK' },
  'lack.imprexaRot': { de: 'ROT', en: 'RED' }, // M8f
  'etappe.titel': { de: 'EINZELETAPPE', en: 'SINGLE STAGE' },
  // (Name und Beschreibung der Etappe kommen seit M10a aus der Streckendatei: strecke.<id>.name / .beschreibung)
  // Fehlerseite, wenn die Strecke nicht geladen werden kann (M10a, js/fehlerseite.js)
  'fehler.strecke.titel': { de: 'STRECKE KONNTE NICHT GELADEN WERDEN', en: 'THE STAGE COULD NOT BE LOADED' },
  'fehler.strecke.datei': { de: 'STRECKENDATEI FEHLT ODER IST KAPUTT', en: 'STAGE FILE MISSING OR BROKEN' },
  'fehler.strecke.ungueltig': { de: 'STRECKENDATEI IST UNGÜLTIG', en: 'STAGE FILE IS INVALID' },
  'fehler.strecke.laenge': { de: 'LÄNGE DER STRECKE PASST NICHT', en: 'STAGE LENGTH DOES NOT MATCH' },
  'fehler.strecke.zurueck': { de: 'TASTE ODER ANTIPPEN: ZUR STANDARD-ETAPPE', en: 'KEY OR TAP: BACK TO THE DEFAULT STAGE' }, // M10b
  'fehler.strecke.hinweis': { de: 'NEU LADEN. HILFT DAS NICHT: BITTE MELDEN.', en: 'RELOAD. IF THAT DOES NOT HELP: PLEASE REPORT.' },
  // M10b: Etappenwahl (Liste mit Vorschau-Karte)
  'etappe.sprung': { de: 'SPRUNG {weite} M', en: 'JUMP {weite} M' }, // M10c.1: Sprungrekord in der Etappen-Liste
  'etappe.keineZeit': { de: '-:--.--', en: '-:--.--' },
  'etappe.laedt': { de: 'LÄDT ...', en: 'LOADING ...' },
  'etappe.kaputt': { de: 'DATEI KAPUTT', en: 'FILE BROKEN' },
  'etappe.zeit': { de: 'ZEIT', en: 'TIME OF DAY' }, // M13a: Tageszeit
  'etappe.zeitHinweis': { de: 'NUR DAS AUSSEHEN, BESTZEITEN GEMEINSAM', en: 'LOOKS ONLY, SHARED BEST TIMES' },
  'etappe.zufallHinweis': { de: 'WIRD BEI JEDEM STARTEN GEWÜRFELT', en: 'ROLLED AT EVERY START' },
  // M13c: Wetter (im Skigebiet heisst Regen SCHNEESTURM)
  // M14: Schäden in der Einzeletappe
  'etappe.schaeden': { de: 'SCHÄDEN', en: 'DAMAGE' },
  'etappe.schaedenHinweis': { de: 'CRASHS MACHEN DAS AUTO KAPUTT', en: 'CRASHES BREAK THE CAR' },
  'etappe.wetter': { de: 'WETTER', en: 'WEATHER' },
  'etappe.wetterHinweis': { de: 'NASS RUTSCHT ES MEHR, BESTZEITEN GEMEINSAM', en: 'LESS GRIP WHEN WET, SHARED BEST TIMES' },
  'etappe.sandHinweis': { de: 'IM SANDSTURM SIEHT MAN WENIG, BESTZEITEN GEMEINSAM', en: 'POOR VIEW IN A SANDSTORM, SHARED BEST TIMES' }, // M16a
  'wetter.trocken': { de: 'TROCKEN', en: 'DRY' },
  'wetter.regen': { de: 'REGEN', en: 'RAIN' },
  'wetter.schneesturm': { de: 'SCHNEESTURM', en: 'SNOWSTORM' },
  'wetter.sandsturm': { de: 'SANDSTURM', en: 'SANDSTORM' }, // M16a
  'wetter.zufall': { de: 'ZUFALL', en: 'RANDOM' },
  'zeit.morgen': { de: 'MORGEN', en: 'MORNING' },
  'zeit.tag': { de: 'TAG', en: 'DAY' },
  'zeit.abend': { de: 'ABEND', en: 'EVENING' },
  'zeit.nacht': { de: 'NACHT', en: 'NIGHT' }, // M13b
  'zeit.zufall': { de: 'ZUFALL', en: 'RANDOM' },
  'zeit.kurz.morgen': { de: 'M', en: 'M' }, // Kürzel bei den Bestzeiten
  'zeit.kurz.tag': { de: 'T', en: 'D' },
  'zeit.kurz.abend': { de: 'A', en: 'E' },
  'zeit.kurz.nacht': { de: 'N', en: 'N' },
  'etappe.hinweis': { de: 'BESTÄTIGEN = DIESE STRECKE LADEN', en: 'CONFIRM = LOAD THIS STAGE' },
  'etappe.gewaehlt': { de: 'DIESE STRECKE IST GEWÄHLT', en: 'THIS STAGE IS SELECTED' }, // M13f
  'etappe.wechsel': { de: 'ETAPPE WIRD GELADEN ...', en: 'LOADING STAGE ...' },

  // --- Bestzeiten ---
  'bestzeiten.titel': { de: 'BESTZEITEN', en: 'BEST TIMES' },
  'bestzeiten.leer': { de: 'NOCH KEINE ZEITEN', en: 'NO TIMES YET' },
  // M5b: Spaltenköpfe der Tabelle
  'bestzeiten.platz': { de: 'PLATZ', en: 'RANK' },
  'bestzeiten.zeit': { de: 'ZEIT', en: 'TIME' },
  'bestzeiten.datum': { de: 'DATUM', en: 'DATE' },
  'bestzeiten.auto': { de: 'AUTO', en: 'CAR' }, // M8c: Kurzname des Autos (gemeinsame Liste für alle Autos)
  'bestzeiten.gesamt': { de: 'GESAMT TOP 3', en: 'OVERALL TOP 3' }, // M8h: die schnellsten 3 aller Autos
  'bestzeiten.top10': { de: 'TOP 10', en: 'TOP 10' },                // M8h: die Liste des gewählten Autos
  'bestzeiten.leerAuto': { de: 'NOCH KEINE ZEITEN MIT DIESEM AUTO', en: 'NO TIMES WITH THIS CAR YET' },

  // --- Einstellungen ---
  'einst.titel': { de: 'EINSTELLUNGEN', en: 'SETTINGS' },
  'einst.grafik': { de: 'GRAFIK', en: 'GRAPHICS' },
  // M13f: Untermenüs und Zwischenüberschriften
  'einst.grafikHinweis': { de: 'BILD, HUD, KAMERA', en: 'PICTURE, HUD, CAMERA' },
  'einst.steuerungHinweis': { de: 'TASTEN, SYMBOLE, LENKUNG, TOUCH', en: 'KEYS, SYMBOLS, STEERING, TOUCH' },
  'einst.steuerungHinweisTouch': { de: 'TOUCH-KNÖPFE, SYMBOLE, LENKUNG', en: 'TOUCH BUTTONS, SYMBOLS, STEERING' },
  'einst.tonHinweis': { de: 'LAUTSTÄRKE, SIGNALE, MUSIK', en: 'VOLUME, SIGNALS, MUSIC' },
  'einst.profilHinweis': { de: 'DEIN NAME, LAND UND LOOK', en: 'YOUR NAME, COUNTRY AND LOOK' },
  'einst.sonstiges': { de: 'SONSTIGES', en: 'OTHER' },
  'einst.sonstigesHinweis': { de: 'SPRACHE (LANGUAGE), DATEN', en: 'LANGUAGE (SPRACHE), DATA' },
  'einst.bild': { de: 'BILD', en: 'PICTURE' },
  'einst.hud': { de: 'HUD', en: 'HUD' },
  'einst.kameraGruppe': { de: 'KAMERA', en: 'CAMERA' },
  'einst.belegung': { de: 'BELEGUNG UND SYMBOLE', en: 'CONTROLS AND SYMBOLS' },
  'einst.belegungHinweis': { de: 'WELCHE TASTE MACHT WAS? PACE-NOTES ERKLÄRT', en: 'WHICH KEY DOES WHAT? PACE NOTES EXPLAINED' },
  'einst.vollbild': { de: 'VOLLBILD', en: 'FULLSCREEN' },
  'einst.aufloesung': { de: 'PIXELGRÖSSE', en: 'PIXEL SIZE' },
  'meldung.aufloesung': { de: 'AUFLÖSUNG AUTOMATISCH GESENKT', en: 'RESOLUTION LOWERED AUTOMATICALLY' }, // M10c.1
  'einst.aufloesungHinweis': { de: 'SCHÄRFER = WENIGER RETRO UND MEHR LAST', en: 'SHARPER = LESS RETRO AND MORE LOAD' },
  'einst.paceNotes': { de: 'PACE-NOTES', en: 'PACE NOTES' },
  'einst.paceNotesHinweis': { de: 'GLEICH WIE TASTE {taste}', en: 'SAME AS KEY {taste}' },
  'einst.paceNotesHinweisTouch': { de: 'ZEIGT KURVEN UND GEFAHREN VORHER AN', en: 'SHOWS CORNERS AND HAZARDS IN ADVANCE' }, // M16a: kein Knopf mehr
  // M9a: Vollbild ohne Vollbild im Browser (iPhone), Touch-Knöpfe
  'einst.vollbildHome': { de: 'ZUM HOME-BILDSCHIRM HINZUFÜGEN FÜR VOLLBILD', en: 'ADD TO HOME SCREEN FOR FULLSCREEN' },
  'einst.vollbildWebApp': { de: 'VOM HOME-BILDSCHIRM: SCHON OHNE LEISTEN', en: 'FROM HOME SCREEN: ALREADY WITHOUT BARS' },
  'wert.homeBildschirm': { de: 'HOME-BILDSCHIRM', en: 'HOME SCREEN' },
  'wert.webApp': { de: 'WEB-APP', en: 'WEB APP' },
  'einst.touch': { de: 'TOUCH-STEUERUNG', en: 'TOUCH CONTROLS' },
  'einst.touchHinweis': { de: 'AUTO = KNÖPFE NUR AUF TOUCH-GERÄTEN', en: 'AUTO = BUTTONS ONLY ON TOUCH DEVICES' },
  // M9a.2: nur im Touch-Modus
  'einst.knopfGroesse': { de: 'KNOPFGRÖSSE', en: 'BUTTON SIZE' },
  'einst.knopfGroesseHinweis': { de: 'GROSS = BILD IM QUERFORMAT KLEINER', en: 'LARGE = SMALLER PICTURE IN LANDSCAPE' },
  'einst.touchLayout': { de: 'LAYOUT', en: 'LAYOUT' },
  'einst.touchLayoutHinweis': { de: 'GESPIEGELT = D-PAD RECHTS (LINKSHÄNDER)', en: 'MIRRORED = D-PAD ON THE RIGHT (LEFT-HANDED)' },
  'wert.klein': { de: 'KLEIN', en: 'SMALL' },
  'wert.normal': { de: 'NORMAL', en: 'NORMAL' },
  'wert.ruhig': { de: 'RUHIG', en: 'CALM' }, // M10c.2: Sprungkamera-Stufe
  'wert.gross': { de: 'GROSS', en: 'LARGE' },
  'wert.gespiegelt': { de: 'GESPIEGELT', en: 'MIRRORED' },
  // M11d: Kameras (Einblendung im Rennen, Einstellung STANDARD-KAMERA, Gamepad-Knopf)
  'kamera.heck': { de: 'HECK', en: 'CHASE' },
  'kamera.vogel': { de: 'VOGELPERSPEKTIVE', en: "BIRD'S EYE" },
  'kamera.haube': { de: 'MOTORHAUBE', en: 'HOOD' },
  'kamera.cockpit': { de: 'COCKPIT', en: 'COCKPIT' }, // M12a
  'einst.kamera': { de: 'STANDARD-KAMERA', en: 'DEFAULT CAMERA' },
  'einst.kameraHinweis': { de: 'IM RENNEN WECHSELN: {taste}', en: 'SWITCH IN RACE: {taste}' },
  'einst.kameraHinweisTouch': { de: 'IM RENNEN WECHSELN: KNOPF KAM', en: 'SWITCH IN RACE: CAM BUTTON' },
  'tasten.kameraKnopf': { de: 'KAMERA (GAMEPAD)', en: 'CAMERA (GAMEPAD)' },
  // M9a.1: nur im Touch-Modus
  'einst.autoGas': { de: 'AUTO-GAS', en: 'AUTO THROTTLE' },
  'einst.autoGasHinweis': { de: 'GAS LÄUFT VON ALLEIN, B BREMST', en: 'GAS IS AUTOMATIC, B BRAKES' },
  'einst.haptik': { de: 'HAPTIK', en: 'HAPTICS' },
  'einst.haptikHinweis': { de: 'VIBRATION BEI KNÖPFEN UND IM RENNEN', en: 'VIBRATION ON BUTTONS AND IN RACES' }, // M9a.2
  'wert.knoepfe': { de: 'NUR KNÖPFE', en: 'BUTTONS ONLY' },
  'wert.voll': { de: 'VOLL', en: 'FULL' },
  'einst.haptikTesten': { de: 'HAPTIK TESTEN', en: 'TEST HAPTICS' },
  'einst.haptikTestenHinweis': { de: 'AUSWÄHLEN = EIN TICK', en: 'SELECT = ONE TICK' },
  'haptik.vibrate': { de: 'VIBRATION GESENDET', en: 'VIBRATION SENT' },
  'haptik.aus': { de: 'HAPTIK IST AUS', en: 'HAPTICS ARE OFF' },
  'wert.auto': { de: 'AUTO', en: 'AUTO' },
  'einst.einheiten': { de: 'EINHEITEN', en: 'UNITS' },
  'einst.tacho': { de: 'TACHO', en: 'GAUGES' }, // M8g
  'einst.tachoHinweis': { de: 'AUTO-STIL = JEDES AUTO HAT SEINEN TACHO', en: 'CAR STYLE = EVERY CAR HAS ITS OWN GAUGES' },
  'einst.fps': { de: 'FPS-ANZEIGE (F3)', en: 'FPS DISPLAY (F3)' },
  'einst.schatten': { de: 'SCHATTEN', en: 'SHADOWS' }, // M10b.2
  'einst.schattenHinweis': { de: 'NUR AUF STRECKEN MIT SCHATTEN', en: 'ONLY ON STAGES WITH SHADOWS' },
  'einst.sprungkamera': { de: 'SPRUNGKAMERA', en: 'JUMP CAMERA' }, // M10c
  'einst.sprungkameraHinweis': { de: 'FILMISCHE KAMERA BEI SPRÜNGEN', en: 'CINEMATIC CAMERA ON JUMPS' },
  'einst.steuerung': { de: 'STEUERUNG', en: 'CONTROLS' },
  'einst.tasten': { de: 'TASTEN BELEGEN', en: 'KEY BINDINGS' },
  'einst.lenk': { de: 'LENKEMPFINDLICHKEIT', en: 'STEERING SENSITIVITY' },
  'einst.totzone': { de: 'GAMEPAD-TOTZONE', en: 'GAMEPAD DEADZONE' },
  'einst.mitteHinweis': { de: 'MITTE = WIE BISHER', en: 'MIDDLE = DEFAULT' },
  'einst.ton': { de: 'TON', en: 'SOUND' },
  'einst.lautstaerke': { de: 'LAUTSTÄRKE', en: 'VOLUME' },
  'einst.lautHinweis': { de: 'FÜR ALLES (MOTOR, UMGEBUNG, MUSIK, SIGNALE)', en: 'FOR ALL (ENGINE, AMBIENCE, MUSIC, SIGNALS)' }, // M7b (M7a: GILT FÜR DEN GANZEN TON)
  'einst.signale': { de: 'SIGNALTÖNE', en: 'SIGNALS' }, // M7a.1
  'einst.signaleHinweis': { de: 'MENÜ, COUNTDOWN, CHECKPOINT, ZIEL', en: 'MENU, COUNTDOWN, CHECKPOINT, FINISH' },
  'einst.musik': { de: 'MUSIK', en: 'MUSIC' }, // M7b
  'einst.musikHinweis': { de: 'MENÜ, PAUSE, ZIEL - ZUSÄTZLICH ZUR LAUTSTÄRKE', en: 'MENU, PAUSE, FINISH - ON TOP OF VOLUME' },
  'einst.sprache': { de: 'SPRACHE', en: 'LANGUAGE' },
  'wert.an': { de: 'AN', en: 'ON' },
  'wert.aus': { de: 'AUS', en: 'OFF' },
  'sprache.de': { de: 'DEUTSCH', en: 'DEUTSCH' },
  'sprache.en': { de: 'ENGLISH', en: 'ENGLISH' },
  'wert.tachoAuto': { de: 'AUTO-STIL', en: 'CAR STYLE' }, // M8g: Einstellung TACHO
  'wert.tachoKlassisch': { de: 'KLASSISCH', en: 'CLASSIC' },
  'einheit.kmh': { de: 'KM/H', en: 'KM/H' },
  'einheit.mph': { de: 'MPH', en: 'MPH' },
  // M6: Gruppe ANZEIGE
  'einst.schaden': { de: 'SCHADENS-ANZEIGE', en: 'DAMAGE DISPLAY' }, // M14
  'einst.schadenHinweis': { de: 'KLEINES AUTO, NUR WENN ETWAS KAPUTT IST', en: 'SMALL CAR, ONLY WHEN SOMETHING IS BROKEN' },
  'einst.minimap': { de: 'MINIMAP', en: 'MINIMAP' },
  'einst.hudAn': { de: 'HUD', en: 'HUD' }, // M16a
  'einst.hudAnHinweis': { de: 'ZEIT, KARTE, TACHO. GLEICH WIE TASTE {taste}', en: 'TIME, MAP, GAUGES. SAME AS KEY {taste}' },
  'einst.hudAnHinweisTouch': { de: 'AUS: NUR NOCH DIE STRECKE, KEINE ANZEIGEN', en: 'OFF: JUST THE STAGE, NO DISPLAYS' },
  'einst.hudGroesse': { de: 'HUD-GRÖSSE', en: 'HUD SIZE' }, // M9a.2
  'einst.hudGroesseHinweis': { de: 'ZEIT, ANSAGEN, KARTE UND TACHO IM RENNEN', en: 'TIME, NOTES, MAP AND GAUGES IN RACES' },
  'wert.mittel': { de: 'MITTEL', en: 'MEDIUM' },
  'einst.vergleich': { de: 'LIVE-VERGLEICH', en: 'LIVE DELTA' },
  'einst.vergleichHinweis': { de: 'GRÜN = SCHNELLER, ROT = LANGSAMER', en: 'GREEN = FASTER, RED = SLOWER' },
  'einst.vergleichMit': { de: 'VERGLEICH MIT', en: 'COMPARE WITH' },
  'wert.bestzeit': { de: 'BESTZEIT AUTO', en: 'CAR BEST' }, // M8h: Bestzeit des gefahrenen Autos
  'wert.letzterLauf': { de: 'LETZTER LAUF', en: 'LAST RUN' },
  // M5b: Gruppe DATEN
  'einst.bestzeitenLoeschen': { de: 'BESTZEITEN LÖSCHEN', en: 'DELETE BEST TIMES' },
  'einst.loeschenHinweis': { de: 'ALLE ETAPPEN, NUR AUF DIESEM GERÄT', en: 'ALL STAGES, ONLY ON THIS DEVICE' },
  'einst.geloescht': { de: 'BESTZEITEN GELÖSCHT', en: 'BEST TIMES DELETED' },

  // --- Tastenbelegung ---
  'tasten.titel': { de: 'TASTEN BELEGEN', en: 'KEY BINDINGS' },
  'tasten.kopf1': { de: 'TASTE 1', en: 'KEY 1' },
  'tasten.kopf2': { de: 'TASTE 2', en: 'KEY 2' },
  'tasten.standard': { de: 'STANDARD', en: 'DEFAULTS' },
  'tasten.druecken': { de: 'TASTE DRÜCKEN…', en: 'PRESS A KEY…' },
  'tasten.abbrechen': { de: 'ESC = ABBRECHEN  ENTF = LEEREN', en: 'ESC = CANCEL  DEL = CLEAR' },
  'tasten.hinweis': { de: 'ESC, ENTER UND F3 SIND RESERVIERT', en: 'ESC, ENTER AND F3 ARE RESERVED' },
  'tasten.reserviert': { de: '{taste} IST RESERVIERT', en: '{taste} IS RESERVED' },
  'tasten.getauscht': { de: 'GETAUSCHT MIT {aktion}', en: 'SWAPPED WITH {aktion}' },
  'tasten.belegt': { de: 'SCHON BELEGT: {aktion}', en: 'ALREADY USED: {aktion}' },
  'tasten.nichtLeer': { de: 'TASTE 1 DARF NICHT LEER SEIN', en: 'KEY 1 CANNOT BE EMPTY' },
  'tasten.zurueckgesetzt': { de: 'STANDARD WIEDERHERGESTELLT', en: 'DEFAULTS RESTORED' },
  'tasten.leer': { de: '-', en: '-' },

  // --- Aktionen (Tastenbelegung, Steuerung) ---
  'aktion.gas': { de: 'GAS', en: 'THROTTLE' },
  'aktion.bremse': { de: 'BREMSE/RÜCKWÄRTS', en: 'BRAKE/REVERSE' },
  'aktion.links': { de: 'LINKS', en: 'LEFT' },
  'aktion.rechts': { de: 'RECHTS', en: 'RIGHT' },
  'aktion.lenken': { de: 'LENKEN', en: 'STEER' },
  'aktion.handbremse': { de: 'HANDBREMSE', en: 'HANDBRAKE' },
  'aktion.zurueck': { de: 'ZURÜCK AUF STRASSE', en: 'BACK ON ROAD' },
  'aktion.notes': { de: 'PACE-NOTES AN/AUS', en: 'PACE NOTES ON/OFF' },
  'aktion.hud': { de: 'HUD AUS/AN', en: 'HUD OFF/ON' },
  'aktion.kamera': { de: 'KAMERA WECHSELN', en: 'SWITCH CAMERA' }, // M11d
  'aktion.pause': { de: 'PAUSE', en: 'PAUSE' },
  'aktion.debug': { de: 'FPS/DEBUG', en: 'FPS/DEBUG' },

  // --- Tastennamen (alle anderen Tasten: Buchstabe/Ziffer bzw. Name der Taste) ---
  'taste.Space': { de: 'LEERTASTE', en: 'SPACE' },
  'taste.Enter': { de: 'ENTER', en: 'ENTER' },
  'taste.Escape': { de: 'ESC', en: 'ESC' },
  'taste.Backspace': { de: 'RÜCKTASTE', en: 'BACKSPACE' },
  'taste.Tab': { de: 'TAB', en: 'TAB' },
  'taste.ShiftLeft': { de: 'SHIFT L', en: 'SHIFT L' },
  'taste.ShiftRight': { de: 'SHIFT R', en: 'SHIFT R' },
  'taste.ControlLeft': { de: 'CTRL L', en: 'CTRL L' },
  'taste.ControlRight': { de: 'CTRL R', en: 'CTRL R' },
  'taste.AltLeft': { de: 'ALT L', en: 'ALT L' },
  'taste.AltRight': { de: 'ALT GR', en: 'ALT R' },
  'taste.unbekannt': { de: '?', en: '?' },

  // --- Gamepad-Knöpfe (Standard-Belegung Xbox / PlayStation) ---
  'pad.0': { de: 'A / KREUZ', en: 'A / CROSS' },
  'pad.1': { de: 'B / KREIS', en: 'B / CIRCLE' },
  'pad.2': { de: 'X / QUADRAT', en: 'X / SQUARE' },
  'pad.3': { de: 'Y / DREIECK', en: 'Y / TRIANGLE' },
  'pad.6': { de: 'LT / L2', en: 'LT / L2' },
  'pad.7': { de: 'RT / R2', en: 'RT / R2' },
  'pad.4': { de: 'LB / L1', en: 'LB / L1' }, // M11d (Kamera-Knopf wählbar)
  'pad.5': { de: 'RB / R1', en: 'RB / R1' },
  'pad.8': { de: 'BACK / SHARE', en: 'BACK / SHARE' },
  'pad.10': { de: 'L3 (STICK DRÜCKEN)', en: 'L3 (STICK CLICK)' },
  'pad.11': { de: 'R3 (STICK DRÜCKEN)', en: 'R3 (STICK CLICK)' },
  'pad.9': { de: 'START', en: 'START' },
  'pad.stickLinks': { de: 'LINKER STICK', en: 'LEFT STICK' },
  'pad.keiner': { de: '-', en: '-' },

  // --- Steuerung (Hilfe-Seite) ---
  'steuerung.titel': { de: 'STEUERUNG', en: 'CONTROLS' },
  'steuerung.tastatur': { de: 'TASTATUR', en: 'KEYBOARD' },
  'steuerung.gamepad': { de: 'GAMEPAD', en: 'GAMEPAD' },
  'steuerung.symbole': { de: 'PACE-NOTES-SYMBOLE', en: 'PACE NOTE SYMBOLS' },
  // M9a: Abschnitt TOUCH (Knöpfe auf dem Handy)
  'steuerung.touch': { de: 'TOUCH', en: 'TOUCH' },
  'steuerung.touchMenue': { de: 'MENÜ: D-PAD WÄHLT, A = OK, B = ZURÜCK', en: 'MENU: D-PAD SELECTS, A = OK, B = BACK' },
  'steuerung.touchTippen': { de: 'MENÜPUNKTE KANN MAN AUCH ANTIPPEN', en: 'YOU CAN ALSO TAP MENU ITEMS' },
  'touch.dpadLenken': { de: 'D-PAD ← →', en: 'D-PAD ← →' },
  'touch.dpadGas': { de: 'D-PAD ↑ / A', en: 'D-PAD ↑ / A' },
  'touch.dpadBremse': { de: 'D-PAD ↓ / B', en: 'D-PAD ↓ / B' },
  'touch.l': { de: 'L', en: 'L' },
  'touch.r': { de: 'R', en: 'R' },
  'touch.start': { de: 'START', en: 'START' },
  'touch.select': { de: 'SELECT', en: 'SELECT' },
  'touch.kamera': { de: 'KAM', en: 'CAM' }, // M11d: Kamera wechseln (kleine Pille neben L)
  'touch.auto': { de: 'AUTO', en: 'AUTO' }, // M9a.1: klein im Knopf A bei AUTO-GAS (Mini-Schrift: nur A U T O)
  'symbole.titel': { de: 'PACE-NOTES-SYMBOLE', en: 'PACE NOTE SYMBOLS' },
  'symbole.farben': { de: 'ROT = STUFE 1-2, GELB = 3-4, GRÜN = 5-6', en: 'RED = GRADE 1-2, YELLOW = 3-4, GREEN = 5-6' },
  'legende.kurve56': { de: 'SANFTE KURVE, STUFE 5-6 (6 = VOLLGAS)', en: 'EASY CURVE, GRADE 5-6 (6 = FLAT OUT)' },
  'legende.kurve34': { de: 'KURVE, STUFE 3-4', en: 'CURVE, GRADE 3-4' },
  'legende.kurve12': { de: 'ENGE KURVE, STUFE 1-2', en: 'TIGHT CURVE, GRADE 1-2' },
  'legende.kehre': { de: 'KEHRE, NUMMER IN DER FOLGE (1/4)', en: 'HAIRPIN, NUMBER IN THE SERIES (1/4)' },
  'legende.schikane': { de: 'SCHIKANE (RICHTUNG = ERSTE KURVE)', en: 'CHICANE (DIRECTION = FIRST CURVE)' },
  'legende.kuppe': { de: 'KUPPE: DAHINTER SIEHT MAN NICHTS', en: 'CREST: YOU CANNOT SEE BEYOND' },
  'legende.sprung': { de: 'SPRUNG: HIER HEBT DAS AUTO AB', en: 'JUMP: THE CAR TAKES OFF HERE' }, // M10c
  'legende.eis': { de: 'SCHNEEFLOCKE: EIS VORAUS, SEHR RUTSCHIG', en: 'SNOWFLAKE: ICE AHEAD, VERY SLIPPERY' }, // M11a.1
  'legende.abgrund': { de: 'ABGRUND: AUSSEN FÄLLT DER HANG AB', en: 'DROP: THE SLOPE FALLS AWAY OUTSIDE' }, // M11c
  'legende.skifahrer': { de: 'SKIFAHRER QUEREN: BREMSEN, LENKEN', en: 'SKIERS CROSSING: BRAKE OR STEER' }, // M11c
  'legende.abzweig': { de: 'ABZWEIG: GERADEAUS IST GESPERRT', en: 'TURN-OFF: STRAIGHT ON IS CLOSED' },
  'legende.einmuendung': { de: 'EINMÜNDUNG: DIE ANDERE SEITE IST ZU', en: 'T-JUNCTION: THE OTHER WAY IS CLOSED' },
  'legende.ziel': { de: 'ZIEL', en: 'FINISH' },
  'legende.schneiden': { de: 'GRÜNER PFEIL: SCHNEIDEN LOHNT SICH', en: 'GREEN ARROW: CUTTING PAYS OFF' },
  'legende.nichtSchneiden': { de: 'ROTES X: NICHT SCHNEIDEN (HINDERNIS)', en: 'RED X: DO NOT CUT (OBSTACLES)' },
  'legende.eng': { de: 'MINUS: ENGER ALS DIE STUFE', en: 'MINUS: TIGHTER THAN THE GRADE' },
  'legende.weit': { de: 'PLUS: WEITER ALS DIE STUFE', en: 'PLUS: WIDER THAN THE GRADE' },
  'legende.lang': { de: 'MASS-STRICH: LANGE KURVE', en: 'BAR: LONG CURVE' },
  'legende.oeffnet': { de: '<: KURVE GEHT AUF', en: '<: CURVE OPENS UP' },
  'legende.ziehtZu': { de: '>: KURVE ZIEHT ZU', en: '>: CURVE TIGHTENS' },
  'legende.schotter': { de: 'KÖRNER: ABZWEIG AUF SCHOTTER', en: 'GRAINS: TURN-OFF ONTO GRAVEL' },
  'legende.wiesenweg': { de: 'GRAS: ABZWEIG AUF WIESENWEG', en: 'GRASS: TURN-OFF ONTO MEADOW TRACK' },
  'legende.schnee': { de: 'FLOCKE: ABZWEIG AUF SCHNEE', en: 'FLAKE: TURN-OFF ONTO SNOW' }, // M11c (fehlte seit M11a)

  // --- Credits ---
  'credits.titel': { de: 'CREDITS', en: 'CREDITS' },
  'credits.version': { de: 'VERSION {v}', en: 'VERSION {v}' },
  'credits.idee': { de: 'IDEE UND DESIGN: LINO', en: 'IDEA AND DESIGN: LINO' },
  'credits.gebaut': { de: 'GEBAUT MIT CLAUDE', en: 'BUILT WITH CLAUDE' },
  'credits.erfunden': { de: 'ALLE AUTOS, NAMEN UND ORTE SIND ERFUNDEN.', en: 'ALL CARS, NAMES AND PLACES ARE FICTIONAL.' },
  // M5a.1: Überschriften der Namenslisten (die Namen selbst stehen in config.js, menue.credits)
  'credits.mitwirkende': { de: 'MITWIRKENDE', en: 'CONTRIBUTORS' },
  'credits.unterstuetzer': { de: 'UNTERSTÜTZER', en: 'SUPPORTERS' },

  // --- Pause und Rückfrage ---
  'pause.titel': { de: 'PAUSE', en: 'PAUSE' },
  'pause.weiter': { de: 'WEITER', en: 'CONTINUE' },
  'pause.neustart': { de: 'NEUSTART DER ETAPPE', en: 'RESTART STAGE' },
  'pause.einstellungen': { de: 'EINSTELLUNGEN', en: 'SETTINGS' },
  'pause.hauptmenue': { de: 'ZUM HAUPTMENÜ', en: 'TO MAIN MENU' },
  'frage.titel': { de: 'SICHER?', en: 'ARE YOU SURE?' },
  'frage.text': { de: 'DIE FAHRT WIRD ABGEBROCHEN.', en: 'THE CURRENT RUN WILL BE LOST.' },
  'frage.ja': { de: 'JA', en: 'YES' },
  'frage.nein': { de: 'NEIN', en: 'NO' },
  'frage.loeschen': { de: 'ALLE BESTZEITEN (AUCH RALLY) WERDEN GELÖSCHT.', en: 'ALL BEST TIMES (ALSO RALLY) WILL BE DELETED.' }, // (M8h: aller Autos)

  // --- Zielbildschirm (M5b) ---
  'ziel.titel': { de: 'ZIEL!', en: 'FINISH!' },
  'ziel.neueBestzeit': { de: 'NEUE BESTZEIT!', en: 'NEW BEST TIME!' },
  'ziel.gesamtRekord': { de: 'GESAMTREKORD!', en: 'OVERALL RECORD!' }, // M8h: schnellste Zeit aller Autos
  'ziel.gesamtPlatz': { de: 'GESAMT PLATZ {p}', en: 'OVERALL RANK {p}' }, // M8h: Platz 2 oder 3 der Gesamtwertung
  'ziel.platz': { de: 'PLATZ {p} VON {n}', en: 'RANK {p} OF {n}' },
  'ziel.ersteZeit': { de: 'ERSTE ZEIT', en: 'FIRST TIME' },
  'ziel.cp': { de: 'CP {n}', en: 'CP {n}' },
  'ziel.aufpralle': { de: 'AUFPRÄLLE', en: 'IMPACTS' },
  'ziel.spruenge': { de: 'SPRÜNGE {n}', en: 'JUMPS {n}' }, // M10c
  'ziel.weitester': { de: 'WEITESTER {w} M', en: 'LONGEST {w} M' },
  'ziel.sprungRekord': { de: 'REKORD!', en: 'RECORD!' },
  'ziel.abstuerze': { de: 'ABSTÜRZE {n}', en: 'FALLS {n}' }, // M11c: über die Absturzkante (Skigebiet)
  'ziel.getroffen': { de: 'TIERE UND LEUTE GETROFFEN {n}', en: 'ANIMALS AND PEOPLE HIT {n}' }, // M16b (Sierra)
  'ziel.skifahrer': { de: 'SKIFAHRER GETROFFEN {n}', en: 'SKIERS HIT {n}' }, // M11c: querende Skifahrer getroffen
  'ziel.strafzeit': { de: 'STRAFZEIT +{s} S', en: 'PENALTY +{s} S' }, // M11c: nur wenn grösser 0
  'ziel.hoechster': { de: 'HÖCHSTER {h} M', en: 'HIGHEST {h} M' },
  'ziel.laengsterFlug': { de: 'LÄNGSTER FLUG {z} S', en: 'LONGEST AIRTIME {z} S' },
  'ziel.resets': { de: 'RESETS', en: 'RESETS' },
  'ziel.hoechstTempo': { de: 'HÖCHSTTEMPO', en: 'TOP SPEED' },
  'ziel.neuStarten': { de: 'NEU STARTEN', en: 'RESTART' },
  'ziel.hauptmenue': { de: 'HAUPTMENÜ', en: 'MAIN MENU' },
  'etappe.geist': { de: 'GEIST', en: 'GHOST' }, // M15: Geisterauto
  'geist.aus': { de: 'AUS', en: 'OFF' },
  'geist.best': { de: 'BESTZEIT', en: 'BEST TIME' },
  'geist.letzter': { de: 'LETZTER LAUF', en: 'LAST RUN' },
  'geist.freund': { de: 'FREUND', en: 'FRIEND' },
  'geist.keiner': { de: 'NOCH KEINER', en: 'NONE YET' },
  'geist.hinweisAus': { de: 'DU FÄHRST ALLEIN', en: 'YOU DRIVE ALONE' },
  'geist.hinweisKeiner': { de: 'ENTSTEHT BEI DEINER NÄCHSTEN FERTIGEN FAHRT', en: 'APPEARS WITH YOUR NEXT FINISHED RUN' },
  'geist.hinweisWetter': { de: 'PASSEND ZUM GEWÜRFELTEN WETTER', en: 'MATCHES THE RANDOM WEATHER' },
  // M15: Wiederholung
  'ziel.wiederholung': { de: 'WIEDERHOLUNG', en: 'REPLAY' },
  'wieder.titel': { de: 'WIEDERHOLUNG', en: 'REPLAY' },
  'wieder.kamera': { de: 'KAMERA', en: 'CAMERA' },
  'wieder.beenden': { de: 'BEENDEN', en: 'STOP' },
  'wieder.tv': { de: 'FERNSEHEN', en: 'TV' },
  'wieder.hinweis': { de: '{kamera} = KAMERA · {pause} = PAUSE', en: '{kamera} = CAMERA · {pause} = PAUSE' },
  'wieder.hinweisTouch': { de: 'KAM = KAMERA · TIPPEN = PAUSE', en: 'KAM = CAMERA · TAP = PAUSE' },
  // M15: Geister als Datei, Sicherung (Seite DATEIEN hinter BESTZEITEN)
  'datei.knopf': { de: 'GEISTER, DATEIEN', en: 'GHOSTS, FILES' },
  'datei.titel': { de: 'GEISTER UND SICHERUNG', en: 'GHOSTS AND BACKUP' },
  'datei.teilen': { de: 'GEIST TEILEN', en: 'SHARE A GHOST' },
  'datei.teilenHinweis': { de: 'KLEINE DATEI FÜR EINEN FREUND SPEICHERN', en: 'SAVE A SMALL FILE FOR A FRIEND' },
  'datei.teilenOk': { de: 'OK = ALS DATEI SPEICHERN', en: 'OK = SAVE AS A FILE' },
  'datei.keinerDa': { de: 'NOCH KEIN GEIST DA.', en: 'NO GHOST YET.' },
  'datei.keinerDa2': { de: 'ER ENTSTEHT, WENN DU EINE EINZELETAPPE BEENDEST.', en: 'IT APPEARS WHEN YOU FINISH A SINGLE STAGE.' },
  'datei.laden': { de: 'DATEI LADEN', en: 'LOAD A FILE' },
  'datei.ladenHinweis': { de: 'GEIST ODER SICHERUNG, AUCH INS FENSTER ZIEHEN', en: 'GHOST OR BACKUP, YOU CAN ALSO DROP IT HERE' },
  'datei.ladenHinweisTouch': { de: 'GEIST EINES FREUNDES ODER DEINE SICHERUNG', en: 'A GHOST OF A FRIEND OR YOUR BACKUP' },
  'datei.pad': { de: 'DAFÜR BRAUCHT ES MAUS, TASTATUR ODER TOUCH', en: 'THIS NEEDS MOUSE, KEYBOARD OR TOUCH' },
  'datei.sichern': { de: 'SICHERUNG SPEICHERN', en: 'SAVE A BACKUP' },
  'datei.sichernHinweis': { de: 'ALLE ZEITEN UND GEISTER IN EINER DATEI', en: 'ALL TIMES AND GHOSTS IN ONE FILE' },
  'datei.freunde': { de: 'GEISTER VON FREUNDEN', en: 'GHOSTS OF FRIENDS' },
  'datei.freundeHinweis': { de: 'ANSEHEN UND LÖSCHEN', en: 'VIEW AND DELETE' },
  'datei.freundOk': { de: 'OK = DIESEN GEIST LÖSCHEN', en: 'OK = DELETE THIS GHOST' },
  'datei.keinFreund': { de: 'NOCH KEIN GEIST VON FREUNDEN DA.', en: 'NO GHOSTS OF FRIENDS YET.' },
  'datei.keinFreund2': { de: 'DATEI LADEN HOLT EINEN HEREIN.', en: 'LOAD A FILE TO GET ONE.' },
  'datei.loeschFrage': { de: 'DER GEIST VON {name} WIRD GELÖSCHT.', en: 'THE GHOST OF {name} WILL BE DELETED.' },
  'datei.geloescht': { de: 'GEIST GELÖSCHT', en: 'GHOST DELETED' },
  'datei.tipp1': { de: 'VOR DEM LÖSCHEN DER BROWSERDATEN SICHERN,', en: 'SAVE A BACKUP BEFORE CLEARING BROWSER DATA,' },
  'datei.tipp2': { de: 'DANACH DIE SICHERUNG WIEDER LADEN.', en: 'THEN LOAD IT AGAIN.' },
  'datei.gespeichert': { de: 'DATEI GESPEICHERT (ORDNER DOWNLOADS)', en: 'FILE SAVED (DOWNLOADS FOLDER)' },
  'datei.gesichert': { de: 'SICHERUNG GESPEICHERT (ORDNER DOWNLOADS)', en: 'BACKUP SAVED (DOWNLOADS FOLDER)' },
  'datei.geistDa': { de: 'GEIST VON {name}: {strecke}, {zeit}', en: 'GHOST OF {name}: {strecke}, {zeit}' },
  'datei.sicherungDa': { de: 'ZURÜCKGEHOLT: {zeiten} ZEITEN, {geister} GEISTER', en: 'RESTORED: {zeiten} TIMES, {geister} GHOSTS' },
  'datei.sicherungNichts': { de: 'ALLES SCHON DA, NICHTS GEÄNDERT', en: 'EVERYTHING IS HERE ALREADY, NOTHING CHANGED' },
  'datei.sicherungVoll': { de: 'SPEICHER VOLL: {n} GEISTER PASSEN NICHT MEHR', en: 'STORAGE FULL: {n} GHOSTS DO NOT FIT' },
  'datei.zuGross': { de: 'DIE DATEI IST ZU GROSS, NICHTS GEÄNDERT', en: 'THE FILE IS TOO BIG, NOTHING CHANGED' },
  'datei.keinGeist': { de: 'DAS IST KEINE DATEI AUS ALPINE RALLY', en: 'THIS FILE IS NOT FROM ALPINE RALLY' },
  'datei.fassung': { de: 'DIE DATEI IST AUS EINER ANDEREN SPIELVERSION', en: 'THE FILE IS FROM ANOTHER GAME VERSION' },
  'datei.strecke': { de: 'DIESE STRECKE GIBT ES HIER NICHT', en: 'THIS STAGE DOES NOT EXIST HERE' },
  'datei.streckenstand': { de: 'DIE STRECKE HAT SICH SEITHER GEÄNDERT', en: 'THE STAGE HAS CHANGED SINCE THEN' },
  'datei.auto': { de: 'DIESES AUTO GIBT ES HIER NICHT', en: 'THIS CAR DOES NOT EXIST HERE' },
  'datei.name': { de: 'DER NAME IN DER DATEI IST UNGÜLTIG', en: 'THE NAME IN THE FILE IS NOT VALID' },
  'datei.kaputt': { de: 'DIE DATEI IST BESCHÄDIGT, NICHTS GEÄNDERT', en: 'THE FILE IS DAMAGED, NOTHING CHANGED' },
  'datei.voll': { de: 'SPEICHER VOLL, GEIST NICHT GELADEN', en: 'STORAGE FULL, GHOST NOT LOADED' },
  'geist.verdraengt': { de: 'SPEICHER VOLL: EIN GEIST WURDE GELÖSCHT', en: 'STORAGE FULL: ONE GHOST WAS DELETED' }, // M15
  'geist.voll': { de: 'SPEICHER VOLL: GEIST GILT NUR BIS ZUM NEULADEN', en: 'STORAGE FULL: GHOST LASTS UNTIL RELOAD' },
  'ziel.nichtGespeichert': { de: 'ZEIT WIRD NICHT GESPEICHERT', en: 'TIME IS NOT SAVED' },

  // --- HUD (im Rennen) ---
  'hud.zeit': { de: 'ZEIT', en: 'TIME' },
  'tacho.drehzahl': { de: 'X1000', en: 'X1000' },
  'tacho.boost': { de: 'BOOST', en: 'BOOST' }, // M8g: Ladedruck-Anzeige (Turbo), kleine Schrift (nur A B D E H I K L M N O P R S T U W X Z)
  'tacho.motor': { de: 'MOTOR', en: 'ENGINE' }, // M10c.2: Warnleuchte nach Wand-Treffer (kleine Schrift, G neu)
  'tacho.oel': { de: 'OEL', en: 'OIL' }, // M12b: Öldruck-Uhr im Cockpit (Fard Escorta)
  'tacho.lader': { de: 'LADER', en: 'BLOWER' }, // M8g: Lader-Anzeige (Kompressor, Lanza 073)
  'hud.cp': { de: 'CP {n}  {zeit}', en: 'CP {n}  {zeit}' },
  'hud.cpVerpasst': { de: 'CHECKPOINT VERPASST', en: 'CHECKPOINT MISSED' },
  'hud.ansagenAn': { de: 'ANSAGEN AN', en: 'PACE NOTES ON' },
  'hud.ansagenAus': { de: 'ANSAGEN AUS', en: 'PACE NOTES OFF' },
  'hud.ziel': { de: 'ZIEL!', en: 'FINISH!' },
  // M14: Schäden (Teile, Warnlampen im Cockpit: Motor, Lenkung, Bremsen, Federung, Reifen, Scheinwerfer; Meldung bei neuem Schaden: 1 = gelb, 2 = rot)
  'schaden.kuerzel': { de: 'MLBFRS', en: 'ESBDTL' },
  'schaden.motor': { de: 'MOTOR', en: 'ENGINE' },
  'schaden.lenkung': { de: 'LENKUNG', en: 'STEERING' },
  'schaden.bremsen': { de: 'BREMSEN', en: 'BRAKES' },
  'schaden.federung': { de: 'FEDERUNG', en: 'DAMPERS' },
  'schaden.reifen': { de: 'REIFEN', en: 'TYRES' },
  'schaden.licht': { de: 'SCHEINWERFER', en: 'LIGHTS' },
  'schaden.motor.1': { de: 'MOTOR ANGESCHLAGEN', en: 'ENGINE DAMAGED' },
  'schaden.motor.2': { de: 'MOTOR STOTTERT', en: 'ENGINE MISFIRING' },
  'schaden.lenkung.1': { de: 'LENKUNG VERZOGEN', en: 'STEERING BENT' },
  'schaden.lenkung.2': { de: 'LENKUNG STARK VERZOGEN', en: 'STEERING BADLY BENT' },
  'schaden.bremsen.1': { de: 'BREMSEN SCHWACH', en: 'BRAKES WEAK' },
  'schaden.bremsen.2': { de: 'BREMSEN SEHR SCHWACH', en: 'BRAKES VERY WEAK' },
  'schaden.federung.1': { de: 'FEDERUNG WEICH', en: 'DAMPERS SOFT' },
  'schaden.federung.2': { de: 'FEDERUNG GEBROCHEN', en: 'DAMPERS BROKEN' },
  'schaden.reifen.1': { de: 'REIFEN BESCHÄDIGT', en: 'TYRE DAMAGED' },
  'schaden.reifen.2': { de: 'REIFEN PLATT', en: 'FLAT TYRE' },
  'schaden.licht.1': { de: 'SCHEINWERFER KAPUTT', en: 'HEADLIGHT BROKEN' },
  'schaden.licht.2': { de: 'BEIDE SCHEINWERFER KAPUTT', en: 'BOTH HEADLIGHTS BROKEN' },
  'hud.absturz': { de: 'ABSTURZ!', en: 'OVER THE EDGE!' }, // M11c: über die Absturzkante (Zeit läuft weiter wie im Wasser)
  'hud.treffer.ziegen': { de: 'ZIEGE +{s} S', en: 'GOAT +{s} S' }, // M16b: Tiere und Zuschauer auf der Strasse (Strafzeit)
  'hud.treffer.schafe': { de: 'SCHAF +{s} S', en: 'SHEEP +{s} S' },
  'hud.treffer.hirte': { de: 'HIRTE +{s} S', en: 'SHEPHERD +{s} S' },
  'hud.treffer.esel': { de: 'ESEL +{s} S', en: 'DONKEY +{s} S' },
  'hud.treffer.stiere': { de: 'STIER +{s} S', en: 'BULL +{s} S' },
  'hud.treffer.leute': { de: 'ZUSCHAUER +{s} S', en: 'SPECTATOR +{s} S' },
  'hud.skifahrer': { de: 'SKIFAHRER +{s} S', en: 'SKIER +{s} S' }, // M11c: Skifahrer getroffen (Strafzeit)
  // M6: Live-Vergleich (kleines Etikett vor der Zahl) und Taste H
  'hud.vergleichBest': { de: 'BEST', en: 'BEST' },
  'hud.vergleichGeist': { de: 'GEIST', en: 'GHOST' }, // M15
  'hud.vergleichLetzter': { de: 'LETZT', en: 'LAST' },
  'hud.hudAus': { de: 'HUD AUS', en: 'HUD OFF' },
  'hud.hudAn': { de: 'HUD AN', en: 'HUD ON' },
  'hud.hilfeFahren': { de: '{tasten}: FAHREN', en: '{tasten}: DRIVE' },
  'hud.hilfeHandbremse': { de: '{taste}: HANDBREMSE', en: '{taste}: HANDBRAKE' },
  'hud.hilfeZurueck': { de: '{taste}: AUF STRASSE  F3: DEBUG', en: '{taste}: BACK ON ROAD  F3: DEBUG' },
  'hud.hilfeNotes': { de: '{taste}: ANSAGEN  ESC: PAUSE', en: '{taste}: PACE NOTES  ESC: PAUSE' },
  // M9a: dieselben Hilfezeilen im Touch-Modus (Knöpfe statt Tasten)
  'hud.touchFahren': { de: 'D-PAD: LENKEN  A: GAS  B: BREMSE', en: 'D-PAD: STEER  A: GAS  B: BRAKE' },
  'hud.touchHandbremse': { de: 'R: HANDBREMSE  L: AUF STRASSE', en: 'R: HANDBRAKE  L: BACK ON ROAD' }, // M9a.1: R/L getauscht
  'hud.touchPause': { de: 'START: PAUSE  SELECT: LICHT', en: 'START: PAUSE  SELECT: LIGHTS' },
  'hud.touchKamera': { de: 'KAM: KAMERA WECHSELN', en: 'CAM: SWITCH CAMERA' }, // M16a

  // --- Rally (M13d) ---
  // --- Profil (M13e) ---
  'menue.profil': { de: 'PROFIL', en: 'PROFILE' },
  'profil.titel': { de: 'DEIN PROFIL', en: 'YOUR PROFILE' },
  'profil.name': { de: 'NAME', en: 'NAME' },
  'profil.land': { de: 'LAND', en: 'COUNTRY' },
  'profil.look': { de: 'LOOK', en: 'LOOK' },
  'profil.kaputt': { de: 'ALTES PROFIL UNLESBAR: NEU', en: 'OLD PROFILE UNREADABLE: NEW' },
  'profil.nameTitel': { de: 'WIE HEISST DU?', en: 'ENTER YOUR NAME' },
  'profil.hilfe': { de: '↑↓ BUCHSTABE   → WEITER   ← LÖSCHEN', en: '↑↓ LETTER   → NEXT   ← DELETE' },
  'profil.loeschen': { de: 'LÖSCHEN', en: 'DELETE' },
  'profil.fertig': { de: 'FERTIG', en: 'DONE' },
  // M13f: erster Start in drei Schritten
  'profil.ueberspringen': { de: 'ÜBERSPRINGEN', en: 'SKIP' },
  'erst.name': { de: 'WILLKOMMEN! WIE HEISST DU? (1/3)', en: 'WELCOME! ENTER YOUR NAME (1/3)' },
  'erst.kaputt': { de: 'ALTES PROFIL UNLESBAR. WIE HEISST DU? (1/3)', en: 'OLD PROFILE UNREADABLE. YOUR NAME? (1/3)' },
  'erst.land': { de: 'WOHER KOMMST DU? (2/3)', en: 'WHERE ARE YOU FROM? (2/3)' },
  'erst.look': { de: 'WIE SIEHST DU AUS? (3/3)', en: 'WHAT DO YOU LOOK LIKE? (3/3)' },
  'erst.weiter': { de: 'WEITER', en: 'NEXT' },
  'look.fahrer': { de: 'RENNFAHRER', en: 'DRIVER (M)' },
  'look.fahrerin': { de: 'RENNFAHRERIN', en: 'DRIVER (F)' },
  'look.helm': { de: 'HELM', en: 'HELMET' },
  'look.retro': { de: 'RETRO 80ER', en: 'RETRO 80S' },
  'look.kuh': { de: 'KUH', en: 'COW' },
  'land.SUI': { de: 'SCHWEIZ', en: 'SWITZERLAND' },
  'land.LIE': { de: 'LIECHTENSTEIN', en: 'LIECHTENSTEIN' },
  'land.GER': { de: 'DEUTSCHLAND', en: 'GERMANY' },
  'land.AUT': { de: 'ÖSTERREICH', en: 'AUSTRIA' },
  'land.FRA': { de: 'FRANKREICH', en: 'FRANCE' },
  'land.ITA': { de: 'ITALIEN', en: 'ITALY' },
  'land.ESP': { de: 'SPANIEN', en: 'SPAIN' },
  'land.POR': { de: 'PORTUGAL', en: 'PORTUGAL' },
  'land.GBR': { de: 'GROSSBRITANNIEN', en: 'GREAT BRITAIN' },
  'land.SWE': { de: 'SCHWEDEN', en: 'SWEDEN' },
  'land.FIN': { de: 'FINNLAND', en: 'FINLAND' },
  'land.NOR': { de: 'NORWEGEN', en: 'NORWAY' },
  'land.USA': { de: 'USA', en: 'USA' },
  'land.JPN': { de: 'JAPAN', en: 'JAPAN' },
  'rally.titel': { de: 'RALLY', en: 'RALLY' },
  'rally.neu': { de: 'NEUE RALLY', en: 'NEW RALLY' },
  'rally.laenge': { de: 'LÄNGE', en: 'LENGTH' },
  'rally.etappen': { de: '{n} ETAPPEN', en: '{n} STAGES' },
  'rally.stufe': { de: 'STUFE', en: 'LEVEL' },
  'rally.stufe.leicht': { de: 'LEICHT', en: 'EASY' },
  'rally.stufe.mittel': { de: 'MITTEL', en: 'MEDIUM' },
  'rally.stufe.schwer': { de: 'SCHWER', en: 'HARD' },
  'rally.starten': { de: 'RALLY STARTEN', en: 'START RALLY' },
  'rally.fortsetzen': { de: 'RALLY FORTSETZEN', en: 'CONTINUE RALLY' },
  'rally.etappeVon': { de: 'ETAPPE {n} VON {von}', en: 'STAGE {n} OF {von}' },
  'rally.rang': { de: 'RANG {n}', en: 'RANK {n}' },
  'rally.neuFrage': { de: 'DIE ANGEFANGENE RALLY GEHT VERLOREN.', en: 'THE CURRENT RALLY WILL BE LOST.' },
  'rally.kaputt': { de: 'DER ALTE SPIELSTAND PASST NICHT MEHR.', en: 'THE OLD SAVE NO LONGER FITS.' },
  'rally.kaputt2': { de: 'NEUE RALLY, NEUES GLÜCK!', en: 'NEW RALLY, NEW LUCK!' },
  'rally.ohneSpeicher': { de: 'DER BROWSER SPEICHERT NICHTS: TAB OFFEN LASSEN!', en: 'BROWSER SAVES NOTHING: KEEP THIS TAB OPEN!' },
  'rally.probe': { de: 'PROBERALLY: NICHTS WIRD GESPEICHERT', en: 'TEST RALLY: NOTHING IS SAVED' },
  'rally.kostetNeustart': { de: 'ETAPPE ABGEBROCHEN: KOSTET DEN NEUSTART', en: 'STAGE ABANDONED: COSTS YOUR RESTART' },
  'rally.kostetStrafe': { de: 'ETAPPE ABGEBROCHEN: KOSTET +30 S', en: 'STAGE ABANDONED: COSTS +30 S' },
  'rally.plan': { de: 'FAHRPLAN', en: 'ITINERARY' },
  // M14: Reparatur im Service-Park
  'rally.reparatur': { de: 'REPARATUR PLANEN', en: 'PLAN THE REPAIRS' },
  'rally.teamZeit': { de: 'DAS TEAM HAT {n} MINUTEN', en: 'THE CREW HAS {n} MINUTES' },
  'rally.verplant': { de: 'VERPLANT {n} VON {von} MIN', en: '{n} OF {von} MIN PLANNED' },
  'rally.minuten': { de: '{n} MIN', en: '{n} MIN' },
  'rally.panne.platten': { de: 'PLATTEN', en: 'FLAT' }, // Pech der Gegner (Zwischenstand, kleine Schrift)
  'rally.panne.motor': { de: 'MOTOR', en: 'ENGINE' },
  'rally.panne.lenkung': { de: 'LENKUNG', en: 'STEER' },
  'rally.probeSchaden': { de: 'SCHADEN DAZU', en: 'ADD DAMAGE' }, // nur in der Proberally (?rallyprobe=1), Pause
  'rally.probe.keiner': { de: 'KEINER', en: 'NONE' },
  'rally.probe.leicht': { de: 'LEICHT', en: 'LIGHT' },
  'rally.probe.schwer': { de: 'SCHWER', en: 'HEAVY' },
  'rally.probe.alles': { de: 'ALLES KAPUTT', en: 'EVERYTHING' },
  'rally.serviceRest': { de: 'FERTIG, DER REST MUSS HALTEN!', en: 'DONE, THE REST HAS TO HOLD!' },
  'rally.heil': { de: 'HEIL', en: 'OK' },
  'rally.nachher': { de: 'NACHHER', en: 'AFTER' },
  'rally.teamStarten': { de: 'TEAM STARTEN', en: 'START THE CREW' },
  'rally.nichtsReparieren': { de: 'WIRKLICH NICHTS REPARIEREN?', en: 'REALLY REPAIR NOTHING?' }, // M15
  'rally.reparaturHinweis': { de: 'OK = REPARIEREN AN / AUS', en: 'OK = REPAIR ON / OFF' },
  'rally.reparaturVoll': { de: 'PASST NICHT MEHR IN DIE ZEIT', en: 'NOT ENOUGH TIME LEFT' },
  'rally.service': { de: 'SERVICE-PARK', en: 'SERVICE PARK' },
  'rally.serviceLaeuft': { de: 'DAS TEAM ARBEITET', en: 'THE CREW IS AT WORK' },
  'rally.serviceFertig': { de: 'FERTIG, ALLES BLITZBLANK!', en: 'READY AND SPOTLESS!' },
  'rally.nochSekunden': { de: 'NOCH {s} S', en: '{s} S LEFT' }, // M13f
  'rally.batterie': { de: 'LAMPENBATTERIE', en: 'LAMP POD' },
  'rally.weiter': { de: 'WEITER', en: 'CONTINUE' },
  'rally.start': { de: 'START', en: 'START' },
  'rally.neustart': { de: 'NEUSTART', en: 'RESTART' },
  'rally.neustartDa': { de: '1 ÜBRIG', en: '1 LEFT' },
  'rally.neustartWeg': { de: 'VERBRAUCHT', en: 'USED' },
  'rally.gesamt': { de: 'GESAMT', en: 'TOTAL' },
  'rally.fuehrt': { de: 'DU FÜHRST', en: 'YOU LEAD' },
  'rally.strafe': { de: 'STRAFE', en: 'PENALTY' },
  'rally.strafeWert': { de: '+{s} S', en: '+{s} S' },
  'rally.warNeustart': { de: 'ABGEBROCHEN: NEUSTART VERBRAUCHT', en: 'ABANDONED: RESTART USED' },
  'rally.warStrafe': { de: 'ABGEBROCHEN: +30 S STRAFE', en: 'ABANDONED: +30 S PENALTY' },
  'rally.pause': { de: 'PAUSE · ETAPPE {n} VON {von}', en: 'PAUSE · STAGE {n} OF {von}' },
  'rally.etappeNeu': { de: 'ETAPPE NEU STARTEN (1×)', en: 'RESTART STAGE (1×)' },
  'rally.nochmals': { de: 'NOCHMALS FAHREN (1×)', en: 'DRIVE AGAIN (1×)' },
  'rally.ueberspringen': { de: 'ETAPPE ÜBERSPRINGEN', en: 'SKIP STAGE' },
  'rally.abbruchNeustart': { de: 'ABBRECHEN KOSTET DEN EINZIGEN NEUSTART!', en: 'LEAVING NOW COSTS YOUR ONLY RESTART!' },
  'rally.abbruchStrafe': { de: 'ABBRECHEN KOSTET +30 S STRAFE!', en: 'LEAVING NOW COSTS A +30 S PENALTY!' },
  'rally.abbruchFertig': { de: 'DEINE ZEIT IST SCHON GESPEICHERT.', en: 'YOUR TIME IS ALREADY SAVED.' },
  'rally.abbruchSpaeter': { de: 'DIE RALLY BLEIBT GESPEICHERT.', en: 'THE RALLY STAYS SAVED.' },
  'rally.ziel': { de: 'ZIEL! ETAPPE {n} VON {von}', en: 'FINISH! STAGE {n} OF {von}' },
  'rally.mitStrafe': { de: 'GEFAHREN {zeit}, STRAFE +{s} S', en: 'DRIVEN {zeit}, PENALTY +{s} S' },
  'rally.etappenRang': { de: 'ETAPPENRANG', en: 'STAGE RANK' },
  'rally.gesamtRang': { de: 'GESAMTRANG', en: 'OVERALL RANK' },
  'rally.rueckstand': { de: 'RÜCKSTAND', en: 'GAP' },
  'rally.stand': { de: 'ZWISCHENSTAND NACH ETAPPE {n} VON {von}', en: 'STANDINGS AFTER STAGE {n} OF {von}' },
  'rally.fahrer': { de: 'FAHRER', en: 'DRIVER' },
  'rally.etappeKurz': { de: 'ETAPPE', en: 'STAGE' },
  'rally.abstand': { de: 'ABSTAND', en: 'GAP' },
  'rally.du': { de: 'DU', en: 'YOU' },
  'rally.etappensieg': { de: 'GRÜN: ETAPPENSIEG', en: 'GREEN: STAGE WIN' },
  'rally.dreher': { de: 'DREHER', en: 'SPIN' },
  'rally.duStrafe': { de: '{name}: +{s} S STRAFE', en: '{name}: +{s} S PENALTY' },
  'rally.cp': { de: 'RANG {rang}  {abstand}', en: 'RANK {rang}  {abstand}' },
  'rally.ehrung': { de: 'SIEGEREHRUNG', en: 'PODIUM CEREMONY' },
  'rally.gewonnen': { de: 'DU HAST GEWONNEN!', en: 'YOU WON THE RALLY!' },
  'rally.podest': { de: 'PLATZ {n}: PODEST!', en: 'PLACE {n}: PODIUM!' },
  'rally.platz': { de: 'DU WIRST {n}. VON 8. NÄCHSTES MAL!', en: 'YOU FINISH {n}. OF 8. NEXT TIME!' },
  'rally.bestenliste': { de: 'RALLY-BESTENLISTE', en: 'RALLY HALL OF FAME' },
  'rally.keineBesten': { de: 'NOCH KEINE RALLY BEENDET', en: 'NO RALLY FINISHED YET' },
  'rally.eintragErster': { de: 'DEIN ERSTES ERGEBNIS ({was})', en: 'YOUR FIRST RESULT ({was})' }, // M13e: vergleicht nur eigene Rallys
  'rally.eintragBest': { de: 'NEUE EIGENE BESTZEIT ({was})!', en: 'NEW PERSONAL BEST ({was})!' },
  'rally.eintragPlatz': { de: 'DEINE {n}.-BESTE RALLY ({was})', en: 'YOUR NO. {n} RALLY SO FAR ({was})' },
  'rally.rangKurz': { de: 'RANG', en: 'RANK' },
  'rally.schluss': { de: 'SCHLUSSSTAND', en: 'FINAL RESULTS' },
  'rally.fertig': { de: 'FERTIG', en: 'DONE' },

  // --- Debug-Anzeige (F3) ---
  'debug.fps': { de: 'FPS {n}', en: 'FPS {n}' },
  'debug.meter': { de: 'METER {a} / {b}', en: 'METRE {a} / {b}' },
  'debug.tempo': { de: 'TEMPO {v} {einheit}', en: 'SPEED {v} {einheit}' },
  'debug.gang': { de: 'GANG {g} U/MIN {d}', en: 'GEAR {g} RPM {d}' },
  'debug.drift': { de: 'DRIFT {d}°', en: 'DRIFT {d}°' },
  'debug.untergrund': { de: 'UNTERGRUND {u}', en: 'SURFACE {u}' },
  'debug.hindernisse': { de: 'HINDERNISSE {n}', en: 'OBSTACLES {n}' },
  'debug.naechsterCp': { de: 'NÄCHSTER CP {n} IN {m} M', en: 'NEXT CP {n} IN {m} M' },
  'debug.zielIn': { de: 'ZIEL IN {m} M', en: 'FINISH IN {m} M' },
  'debug.aufprall': { de: 'AUFPRALL {a} -> {b} {einheit}', en: 'IMPACT {a} -> {b} {einheit}' },
  'debug.aufprallKein': { de: 'AUFPRALL -', en: 'IMPACT -' },
  'debug.ansagen': { de: 'ANSAGEN {an} (TASTE {taste})', en: 'PACE NOTES {an} (KEY {taste})' },
  'untergrund.asphalt': { de: 'ASPHALT', en: 'TARMAC' },
  'untergrund.bankett': { de: 'BANKETT', en: 'VERGE' },
  'untergrund.gras': { de: 'GRAS', en: 'GRASS' },
  'untergrund.schotter': { de: 'SCHOTTER', en: 'GRAVEL' },
  'untergrund.wiesenweg': { de: 'WIESENWEG', en: 'MEADOW TRACK' },
  'untergrund.schnee': { de: 'SCHNEE', en: 'SNOW' }, // M11a
  'untergrund.eis': { de: 'EIS', en: 'ICE' },        // M11a
};

export const SPRACHEN = ['de', 'en'];
let sprache = 'de';
const beobachter = [];

export function aktuelleSprache() { return sprache; }

// Sprache wechseln ('de' oder 'en'); alle, die zuhören, zeichnen neu
export function setzeSprache(s) {
  if (!SPRACHEN.includes(s) || s === sprache) return;
  sprache = s;
  for (const f of beobachter) f(s);
}
export function beiSprachwechsel(f) { beobachter.push(f); }

// Text holen. p = Platzhalter, z. B. t('hud.cp', { n: 1, zeit: '00:12.34' })
export function t(schluessel, p) {
  const e = TEXTE[schluessel];
  const s = e ? (e[sprache] || e.de) : schluessel;
  if (!p) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m));
}
