# Streckenformat (seit M10a, `format: 1`)

Eine Strecke ist **eine Datei** unter `strecken/` (z. B. `strecken/alpen.js`), ein ES-Modul mit **reinen Daten**:
`export default { ... }` – keine Funktionen, keine Imports, keine Rechnung. Kommentare sind erlaubt und erwünscht.

**Warum ein ES-Modul und keine `.json`:** Es lädt wie alle anderen Spieldateien (GitHub Pages, Entwicklungsserver, Node-
Werkzeuge) ohne `fetch`-Sonderfälle und darf Kommentare tragen – die Stützpunkte und Orte sind ohne Kommentare kaum lesbar.

Das Spiel lädt die Strecke so: `index.html` → `js/start.js` → `js/main.js` → … → `js/config.js` → `js/streckenlader.js`.
Der Lader holt die Datei aus dem Register (`js/strecken.js`), prüft sie schnell (`js/streckenpruefung.js`: Version und
Pflichtfelder) und stellt sie als `STRECKE` bereit. `config.js` bindet die Streckenwerte unter den alten Namen ein
(z. B. `CONFIG.nebenwege`), darum bleibt der übrige Spielcode gleich. Geht etwas schief, zeigt das Spiel eine Fehlerseite
(„STRECKE KONNTE NICHT GELADEN WERDEN“ mit Grund) statt eines leeren Bildschirms.
Eine Strecke wechselt man (seit M10b) durch Neuladen: alle Bauteile entstehen beim Laden aus genau einer Strecke. Welche,
sagt `?strecke=<id>` in der Adresse (Werkzeuge, Tests) oder sonst die Wahl im Menü ETAPPE (Browser-Speicher
`alpineRally.etappe`); Standard ist die erste Strecke im Register (Alpen). Andere Strecken lädt das Spiel nicht beim Start.

## Felder

| Feld | Inhalt |
|---|---|
| `format` | Version des Formats, heute `1` |
| `id` | Kennung der Strecke (Dateiname ohne `.js`), z. B. `'alpen'` |
| `etappe` | Kennung für Bestzeiten und letzten Lauf (`alpineRally.bestzeiten2[etappe]`), Alpen: `'passstrasse'` – **nie ändern**, sonst sind die Bestzeiten weg |
| `revision` | *(seit M10b.1, freiwillig)* Ganzzahl ab 1, fehlt = 1: Stand des Verlaufs. Bekommt eine Strecke einen neuen Verlauf, zählt man sie hoch; dann speichern Bestzeiten und letzter Lauf unter `<etappe>-r<revision>` (Finnland ab M10b.1: `finnland-r2`). Alte Zeiten bleiben im Speicher liegen, werden aber nicht mehr gezeigt. Ohne `revision` (Alpen) bleibt der Schlüssel genau `etappe` |
| `name`, `beschreibung` | `{ de, en }`, Grossbuchstaben (Pixelschrift) – Menü ETAPPE und Bestzeiten |
| `laenge` | Länge in Metern zur Kontrolle (das Spiel rechnet nach: mehr als 0.5 m daneben = Fehlerseite) |
| `seeds` | alle Zufallszahlen der Welt (Liste `SEEDS` in `js/streckenpruefung.js`): gleiche Zahl = gleiche Welt |
| `abschnitte` | `{ Name: { baeume, wald, nah, wand, voegel } }` – Bäume (1 = normal), Wald 0..1, `nah` = Bäume dürfen näher, `wand` = `'links'`/`'rechts'` Felswand, `voegel` = Vogel-Dichte für den Ton |
| `punkte` | Stützpunkte `[x, z, h]` in Metern (x Osten, z Süden, h Höhe), dazwischen Abschnitts-Namen als Text: ein Name gilt für alle Punkte danach. Weiche Kurve (Spline) durch alle Punkte |
| `strasse` | `startBeiMeter`, `zielVorEnde`, `spawnBeiMeter` |
| `checkpoints` | Streckenmeter der Tore, aufsteigend, zwischen Start und Ziel |
| `nebenwege` | Untergrund-Abschnitte: `{ name, abzweig, einmuendung, belag, … }`, Belag `asphalt`/`schotter`/`wiesenweg`, sonst Asphalt |
| `umgebung` | `farben` (Palette, Himmel, Dunst), `licht`, `nebel`, `berge`, `fernwald` (Farben), `gelaende` (Landschafts-Charakter), `landschaft` (Hügel/Senken von Hand) |
| `umgebung.boeschung` | *(seit M10b.2, freiwillig)* `{ schulter, steigung, weich, reichweite }`: Gelände neben der Strasse und am Ufer. Nach dem Bankett eine flache **Schulter** (Meter, Finnland 2.5), dann fällt das Gelände höchstens mit **steigung** ab (0.3 = ca. 17°), über **weich** Meter weich angesetzt (kein Grat); gilt bis **reichweite** Meter neben der Strasse. Liegt das Gelände tiefer (Seeufer, Senke), wird es bis zu dieser Linie aufgefüllt – das Ufer rückt dann von selbst weiter weg. Am Wasser steigt das Gelände hinter dem flachen Ufer mit derselben Steigung an (vorher sprang es am Rand der Uferzone senkrecht hoch: „Faltenwurf“). In Flüssen (unter Brücken) wird nicht aufgefüllt. Fehlt das Feld (Alpen): Gelände wie bis 0.10b.1. Prüfer: alle vier Zahlen Pflicht (schulter 0–10, steigung 0.05–0.6, weich 0–20, reichweite 10–80). Kontrolle: `node tools/hang-pruefen.mjs --strecke <id>` |
| `schatten` | *(seit M10b.2, freiwillig)* `{ sonne, laenge, dunkelheit }`: Kunst-Schatten (`js/schatten.js`). `sonne` = Himmelsrichtung der Sonne in Grad (0 Nord, 90 Ost, 180 Süd, 270 West; der Schatten fällt in die Gegenrichtung), `laenge` = Schattenlänge mal Objekthöhe (tiefe Sonne = gross, 0.2–6), `dunkelheit` = Deckkraft (0.1–1). Flecken unter dem Auto, Bäumen, Häusern, Tieren und Zuschauern; Einstellung SCHATTEN AN/AUS. Fehlt das Feld (Alpen): keine Schatten. Finnland: `{ sonne: 240, laenge: 2.2, dunkelheit: 0.75 }` |
| `natur` | Baumdichte (`sprites`), Büsche (`buesche`), Kühe (`kuehe`), Waldrand-Gruppen an den Nebenwegen. *Seit M10b.1 freiwillig:* `sprites.mindestAbstand` / `sprites.waldAbstand` (so nah dürfen Bäume an die Strassenmitte, fehlt = 9 / 7.5 m wie in den Alpen; Finnland 10.5 m: auf Schotter rutscht man weiter) |
| `startZiel` | Verlängerungen hinter Start und Ziel, Bäume um Start und Ziel |
| `leben` | Leben an der Strecke (Weide, Fan-Spots, Wracks, Zäune, Herden), `an: false` = nichts |
| `beschriftung` | Fan-Banner, Wegweiser, Sponsoren (erfundene Namen, Grossbuchstaben) |
| `klang` | `publikumOrte` (Start, Ziel, je Fan-Spot), `boeenAbschnitt` (Windböen) |
| `abkuerzung` | von Hand: `immerSperren`, `immerFrei`, `sperrThemen` |
| `untergrundInfo` | *(seit M10b, freiwillig)* `{ de, en }`, Grossbuchstaben, höchstens 22 Zeichen – Kurzinfo in der Etappenwahl, z. B. `'SCHOTTER'` |
| `deko` | *(seit M10b, freiwillig)* welche Motive/Typen der Code malt: `fahne` (`schweiz`, `finnland`), `tier` (`kuh`, `rentier`), `tierKlang` (`'glocke'` oder `null`), `haus` / `stadel` (`alphuette`, `heustadel`, `holzhaus`, `holzschuppen`), `nadelbaum` (`tanne`, `kiefer`), `laubbaum` (`laub`, `birke`). Fehlt ein Wert: Standard aus `config.js` (= Alpen) |
| `deko` (M10b.1) | neue Werte: `nadelbaum` auch `fichte` und `nordwald` (Fichten und Kiefern gemischt, ca. 2 : 1), `unterholz` (`null` oder `'nordisch'`: Farn, Heidekraut, Stümpfe, Totholz, kleine Findlinge am Strassenrand und im Wald, Schilf um die Seen; ohne Kollision), `tierschild` (`'allgemein'` oder `'elch'`: Motiv des Tier-Warnschilds). Werte für das Unterholz: `natur.unterholz` (sonst `config.js`, Block `unterholz`) |
| `sprung` | *(seit M10b, freiwillig)* markierte Kuppen `[{ s, name }]`, aufsteigend. Ohne Zone nur eine Markierung (ohne Wirkung). **Seit M10c** mit Sprungzone ein echter Sprung (siehe „Sprünge“ unten): `{ s, name, von, bis, kante, landeVon, landeBis, staerke, form }` |
| `belagAbschnitte` | *(seit M10b, freiwillig)* Untergrund ohne Abzweig/Stummel `[{ von, bis, belag }]`. Seit M10b.1 nutzt keine Strecke das mehr (Wechsel „aus dem Nichts“); Finnland wechselt wie die Alpen über `nebenwege` |
| `wasser` | *(seit M10b, freiwillig)* `seen: [{ s, seite, lat, rx, rz, drehung, tiefe }]` (Ellipse neben der Strasse, Spiegel `tiefe` unter der Strasse), `fluesse: [{ s, breite, laenge, winkel, tiefe }]` (kreuzt die Strasse bei `s`, dort steht eine Holzbrücke) |
| `klang.wasser` | *(seit M10b, freiwillig)* Wasser-Klang an mehreren Orten `[[s, seitlich], ...]` (der nächste klingt) |
| `leben.wiesenweg.haeuser`, `.stege` | *(seit M10b, freiwillig)* weitere Häuser (`{ s, seite, lat, drehung, laenge, tiefe, hoehe, schuppen }`) und Stege am Wasser (`{ s, seite, lat, drehung, laenge, hoehe }`) |
| `leben.wiesenweg` (M10b.1) | Häuser mit `typ` (`holzhaus`, `holzschuppen`, `scheune` = grosses Tor, `saunahuette` = klein und dunkel; fehlt = `deko.haus`/`deko.stadel`) und `dach` (`'rot'`, `'braun'`, sonst grau); neue Listen `holzstapelOrte` (`{ s, seite, lat, drehung, laenge, hoehe }`), `briefkaesten` (`{ s, seite, lat, farbe }`), `holzzaeune` (`{ s, seite, lat, laenge, drehung }`), `parkwagen` (`{ s, seite, lat, drehung, farbe }`, einfacher Kombi aus Quadern), `boote` (`{ s, seite, lat, drehung, farbe }`, liegt auf dem Wasser des nächsten Sees) |
| `erzeugt` | von Werkzeugen geschrieben, **nicht von Hand ändern**: `abkuerzungen` (`tools/abkuerzungen.mjs`), `kurvenTempo` (`tools/pacenotes-test.mjs --schreiben`), `baumfolge`, `kuhfolge` (`tools/kuhfolge-schreiben.mjs`; beide seit M10b freiwillig, nur für „eingefrorene“ Welten wie die Alpen). Passen sie nicht zur Strecke (Länge, Seed), lässt das Spiel sie weg |

Werte, die für jede Strecke gleich wirken (Grössen von Bögen, Bändern, Schildern, Physik, Belag-Katalog), bleiben in
`js/config.js`. Was berechnet wird (Pace-Notes, Leitplanken, Schilder, Minimap, Stummel), kommt aus den Regeln im Code.

## Beispiel (gekürzt)

```js
export default {
  format: 1, id: 'alpen', etappe: 'passstrasse',
  name: { de: 'PASSSTRASSE', en: 'MOUNTAIN PASS' },
  beschreibung: { de: 'ASPHALT, SCHOTTER, WIESENWEG', en: 'TARMAC, GRAVEL, MEADOW TRACK' },
  laenge: 3667.587,
  seeds: { gelaende: 1987, sprites: 4242, /* … */ },
  abschnitte: { 'Start im Tal': { baeume: 0.35, wald: 0, voegel: 0.7 }, /* … */ },
  punkte: [
    'Start im Tal',
    [0, 0, 0],
    // gerade 250 m, Steigung 0 %
    [0.0, -25.0, 0.0], [0.0, -50.0, 0.0], /* … */
  ],
  strasse: { startBeiMeter: 25, zielVorEnde: 45, spawnBeiMeter: 10 },
  checkpoints: [900, 1870, 2880],
  nebenwege: [{ name: 'Talschleife', abzweig: 800, einmuendung: 1020.5, belag: 'schotter' }, /* … */],
  /* umgebung, natur, startZiel, leben, beschriftung, klang, abkuerzung, erzeugt */
};
```

## Schnee und Eis, Schneewall (seit M11a, Gletscher)

Alles freiwillig; Alpen und Finnland nutzen nichts davon und bleiben gleich.

| Feld | Inhalt |
|---|---|
| Beläge `schnee`, `eis` | wie `schotter` in `nebenwege[].belag` und `belagAbschnitte[].belag`. Werte (Griff, Bremsen, Traktion) in `js/config.js`, Block `untergrund`, je Auto `schneeGrip`/`eisGrip` und Einträge in `heckJeBelag`/`vorneJeBelag`/`getriebe.allrad`. Gletscher: Schnee als Nebenweg (Abzweig/Einmündung), Eisstellen als `belagAbschnitte` darin; jede Eisstelle bekommt die Pace-Note EIS (150 m vorher) |
| `umgebung.farben` | mit Schnee/Eis Pflicht: `schneeWeg`, `schneeSpur`, `schneeGlitzer`, `eisWeg`, `eisGlanz`, `eisRiss` (Pixel-Texturen in `js/pixel.js`) |
| `strassenrand.schneewall` | `{ an: true, ohne: [[von, bis, seite]] }`: weicher Rand links und rechts der ganzen Etappe (`js/schneewall.js`, Werte `CONFIG.schneewall`): bremst, schiebt heraus, keine Wand-Strafe, höchstens 1 m tief (kein Abkürzen). Lücken an Kreuzungen und Felswänden von selbst; Leitplanken dazu mit `ohnePlanke` abschalten |
| `strassenrand.ohneZaun` | `true` = keine automatischen Holzzäune |
| `natur.buesche.an` | `false` = keine Büsche, Jungtannen, Grasbüschel |
| `schatten.farbe` | Farbe der Kunst-Schatten (Gletscher bläulich), fehlt = `CONFIG.schatten.farbe` |
| `deko.tier` | neu `'steinbock'` (Bock mit grossen Hörnern, Geiss; ohne Ton: `tierKlang: null`) |

## Eisseen, Hohlwege, Tiefschnee, Talkessel, Skipiste (seit M11a.1, Gletscher)

Alles freiwillig; Alpen und Finnland nutzen nichts davon und bleiben gleich.

| Feld | Inhalt |
|---|---|
| `eisseen` | `[{ s, laenge, breite }]`: gefrorener See **auf** der Strasse (`js/eissee.js`): Ellipse um die Strasse (Mitte `s`, Länge entlang, Breite quer, Meter; Ufer leicht wellig). Dort ist der Boden überall Eis auf Strassenhöhe, das Gelände flach, nichts steht darauf (Platzierung über `welt.imFels`). Eis-Belag der Fahrbahn mit `belagAbschnitte` (ca. 6 m hinter dem Ufer, davor Schnee auf dem Eis). Farben `umgebung.farben.see…` (8 Stück) Pflicht. Prüfer: Länge 40–150, Breite 20–50, auf der Strecke, ohne Überlappen |
| `hohlwege` | `[{ von, bis, tiefe?, rampe? }]`: eingesenkte Schneestrasse (`js/hohlweg.js`): Strasse `tiefe` m tiefer (Standard `CONFIG.hohlweg`, 0.8 m, Rampe 35 m), links und rechts eine schräge Schneebank (Physik wie der Schneewall). Prüfer: 80–300 m, aufsteigend |
| `strassenrand.schneewall.nurHohlwege` | `true` = der weiche Wall steht nur noch in den Hohlwegen (als Bank); die Schneestangen stehen trotzdem am ganzen Rand |
| `strassenrand.tiefschnee` | `true` = neben der Strasse Tiefschnee statt Gras (`CONFIG.untergrund.tiefschnee`: bremst sehr stark, keine Strafe, rückwärts frei) |
| `umgebung.berge.reihen` | `[{ r, h, n }]`: Reihen der Hintergrundberge (Abstand mal `r`, Höhe mal `h`, Anzahl `n`); fehlt = zwei Reihen wie bisher |
| `umgebung.berge.extra` | `{ schneeStufen: [3 Farben], felsImSchnee, eis, zungeAlle, gipfelkreuz: { hoehe, dicke, farbe } }`: Schnee in Weisstönen, Fels-Flecken, blaue Gletscherzungen (jeder `zungeAlle`-te Berg der vorderen Reihen), Gipfelkreuz auf dem Berg der vordersten Reihe beim Ziel |
| `umgebung.fernwald.baeume`, `.faerben` | `false` = keine Fernbäume, kein Wald-Einfärben des fernen Geländes |
| `skipiste` | `{ s: [oben, unten], seite, lat: [oben, unten], breite, skifahrer }`: Skipiste am Hang (`js/skipiste.js`), reine Deko ohne Kollision und Ton |

## Skigebiet: Hangabtrieb, Breite je Abschnitt, Fangnetze (seit M11b)

Alles freiwillig; Alpen und Finnland nutzen nichts davon und bleiben Bit für Bit gleich.

| Feld | Inhalt |
|---|---|
| `hangabtrieb` | Faktor auf die Wirkung der Steigung (`CONFIG.auto.steigungsFaktor` = 0.45 mal diesen Wert), fehlt = 1. Skigebiet 1.6: bergauf zieht es stärker, Allrad hat mehr Traktion übrig als Hinterrad (`getriebe.allrad` je Auto) |
| `strassenBreite` | `[{ von, bis, breite }]`: Fahrbahnbreite in Metern statt der Breite des Belags (`js/breite.js`), davor/danach über `CONFIG.strassenBreiteRampe` (25 m) weich übergehend. Bankett, Randobjekte, Schneestangen, Tiefschnee-Grenze und Fangnetze rücken mit. Skigebiet: 4.9 m (70 % der Alpen-Strasse) auf Zufahrt, Kehren und Grat |
| `fangnetze` | `[{ von, bis, seite, art }]`: orange Fangnetze (`art: 'netz'`) oder Fangzäune (`'zaun'`) neben dem Bankett (`js/fangnetz.js`, Werte `CONFIG.fangnetz`); wirken wie Zaun und Leitplanke (Wand mit Wand-Strafe) |
| `strassenrand.schneewall.pistenStangen` | `true` = die Schneestangen am Tiefschnee-Rand sind rechts blau statt rot (Pistenstangen) |
| `tribuenen` | `[{ s, seite, lat, laenge, reihen }]`: kleine Tribüne (Stufen mit gemalten Zuschauern), reine Deko ohne Kollision (`js/skigebiet.js`, Werte `CONFIG.skigebietDeko`) |
| `pistenkreuzungen` | `[{ s }]`: Pistenspuren quer über die Strasse und Schild „Pistenkreuzung“ 40 m davor; nur Optik (querende Skifahrer erst in M11c) |
| `seilbahn` | `{ von: [s, lat], bis: [s, lat], masten, gondeln }`: Gondelbahn in gerader Linie (`js/seilbahn.js`, Werte `CONFIG.seilbahn`), Masten neben der Strasse, Gondeln fahren im Kreis; reine Deko |
| `skipiste` (M11b) | darf jetzt auch eine **Liste** sein (mehrere Pisten, je eigener `seed`) |
| `funpark` | `{ von, bis, kicker: [Meter der Kanten], bande }`: Funpark-Optik (farbige Kante quer über jeden Kicker, Stangen mit Fahne, Fahnenreihe, Bande); die Schanzen selbst sind Sprungzonen (`sprung`) |

## Skigebiet-Feinschliff: Untergrund und Kamera je Strecke (seit M11b.1)

Alles freiwillig; Alpen und Finnland nutzen nichts davon und bleiben Bit für Bit gleich.

| Feld | Inhalt |
|---|---|
| `untergrund` | `{ schnee: {…}, tiefschnee: {…} }`: überschreibt einzelne Werte aus `CONFIG.untergrund` nur für diese Strecke (`grip`, `rollen`, `rollenTempo`, `heck`, `traktion`, …). Neu beim Tiefschnee: `rollenQuadrat` (Widerstand mal Tempo², `js/physics.js`): langsam kommt man voran, schnell bremst er sehr stark. Skigebiet: Piste `grip 0.6, traktion 0.8, heck 1.0` (Bremsweg 1.2× Schotter), Tiefschnee `grip 0.65, rollen 0.8, rollenTempo 0.1, rollenQuadrat 0.03` |
| `wetter` | (M13c, freiwillig) `'schneesturm'` = statt Regen kommt auf dieser Strecke ein Schneesturm; fehlt = Regen |
| `kameraGefaelle` | Stärke der Gefälle-Kamera (`CONFIG.kamera.gefaelle`), fehlt = 0 (Kamera wie bisher). Bergab hebt sich die Kamera und schaut weiter voraus (gedämpft, in der Luft eingefroren), bergauf und eben unverändert. Skigebiet 1 |
| `umgebung.farben.pisteWeg`, `.pisteRille` | präparierte Piste statt Schneestrasse (`js/pixel.js` `pisteTextur`: Cord-Rillen, zwei Raupen-Bahnen) |
| `strassenBreite` (M11b.1) | aneinanderliegende Einträge gehen über die Rampe weich ineinander über (gewichtetes Mittel) |

## Tiefsand und Sandsturm (seit M16a, Sierra Seca)

Alles freiwillig; Alpen, Finnland und Skigebiet nutzen nichts davon und bleiben Bit für Bit gleich.

| Feld | Inhalt |
|---|---|
| `strassenrand.tiefsand` | `true` = neben der Strasse Tiefsand statt Gras (`CONFIG.untergrund.tiefsand`): langsam kommt man voran (Vollgas ca. 30 km/h), schnell bremst er stark, keine Wand-Strafe, rückwärts frei, alle Autos gleich |
| `untergrund.tiefsand`, `untergrund.schotter` | überschreibt einzelne Werte nur für diese Strecke (wie `untergrund.tiefschnee`) |
| `tafelberge` | `[{ s, seite, lat, r, hoehe, art?, lang?, drehung?, vor?, seed? }]`: Tafelberge, Felsrippen (`'rippe'`), Felsnadeln (`'nadel'`) als Wegmarken (`js/tafelberge.js`, Farben `CONFIG.tafelberge`), reine Deko, mindestens 45 m neben der Strasse |
| `umgebung.berge.form: 'tafel'` | Berge am Horizont als Tafelberge statt Spitzen (`farben.bergFels`, Dach `farben.schnee`) |
| `felsgruppen[].art: 'rot'` | rote Felsblöcke statt eingeschneiter |
| `deko` | neue Werte: `fahne: 'spanien'`, `haus: 'finca'` (Haus-Typen `finca`, `ruine`), `nadelbaum: 'kakteen'`, `laubbaum: 'olive'`, `unterholz: 'wueste'`, `stein: 'rot'` |
| `natur.sprites.tannenHoehe`, `.laubHoehe` | Höhe von/bis der Bäume (Kakteen, Oliven), fehlt = 8–15 / 7–11 m |
| `fangnetze[].art: 'mauer'` | Trockenmauer (`CONFIG.fangnetz.mauer`), wirkt wie ein Zaun; `abstand` = Meter hinter dem Bankett (freiwillig). Sperrt Abkürzungen durch offenes Gelände, Kontrolle `node tools/sand-abkuerzungen.mjs --strecke <id>` |
| `wetter: 'sandsturm'` | statt Regen kommt ein Sandsturm: Griff `CONFIG.wetter.boden.sandsturm`, Aussehen je Tageszeit `CONFIG.wetter.aussehen.sandsturm`, Körner und Schwaden `CONFIG.wetter.sandkoerner` / `.schwaden`, Ton `CONFIG.wetter.ton.sandsturm`. Keine Wischer, Pfützen, Gischt, kein Gewitter. Im Register `js/strecken.js` dasselbe Wort bei `nass` eintragen (Zeichen in Rally und Geister-Liste) |

## Schlucht, Tunnel, Dorf, Tiere, Kulisse (seit M16b, Sierra Seca)

Alles freiwillig; Alpen, Finnland und Skigebiet nutzen nichts davon und bleiben Bit für Bit gleich.

| Feld | Inhalt |
|---|---|
| `schluchten` | `[{ s, breite, tiefe?, seed? }]`: Schlucht quer unter der Strasse mit Brücke ohne Geländer (`js/schlucht.js`, Werte `CONFIG.schlucht`). `s` = Mitte, `breite` = Länge der Brücke (30–150 m). Die Strasse muss dort gerade und eben sein, kein Checkpoint, kein Sprung. Neben der Brücke und aus dem Sand über die Kante: Absturz wie bei `absturzkanten`. Pace-Note ABGRUND |
| `tunnel` | `{ von, bis, breite?, hoehe?, seed? }`: Felsrippe mit Röhre (`js/tunnel.js`, Werte `CONFIG.tunnel`), 40–200 m, fast gerade. Innen zu jeder Tageszeit dunkel (gerechnet in `js/scheinwerfer.js`), Licht schaltet der Fahrer. Pace-Note TUNNEL |
| `dorf` | `{ tor: { s, breite }, mauer, kirche: { s, seite, lat }, girlanden: [Meter], buehne, staende: [[s, seite, lat, Farbe]], musik: [s, seitlich] }` (`js/dorf.js`, Werte `CONFIG.dorf`): enges Tor (`breite` = Öffnung, 3.4–6 m) mit Dorfmauer (Wand), Kirche, Fest. Häuser weiter in `leben.wiesenweg.haeuser` (neuer Typ `casa` = weiss, zwei Stockwerke ab `hoehe` 4.4), Leute in `leben.fans.spots`. Pace-Note ENGES TOR |
| `hindernisse` | `[{ art, s, luecke, orte: [[längs, quer, Blick in Grad, Art?]] }]`: Tiere und Zuschauer auf der Strasse (`js/hindernisse.js`, Werte `CONFIG.hindernisse`), `art`: `ziegen`, `schafe`, `esel`, `stiere`, `leute` (einzeln auch `hirte`). `luecke` = Mitte der Lücke (m neben der Strassenmitte, + rechts), darin steht mindestens 1.4 m links und rechts niemand. Nicht in Sprungzonen. Eigene Pace-Note mit Pfeil zur Lücke. Kontrolle: `node tools/m16b-test.mjs --nur e` |
| `fahrlinie` | `{ rampe, schnellAb, schnellBis, orte: [[s, lat, vor, nach]] }`: Linie von Testfahrer und Demofahrt neben der Mitte (`js/ausweichen.js`), für jedes Hindernis ein Eintrag. Ab `schnellAb` m/s lenken sie genauer. Kein Einfluss auf den Spieler |
| `kulisse` | `{ windmuehlen, burg, western, geier, ohneLaeufer, zug }` (`js/sierrakulisse.js`, Werte `CONFIG.sierraKulisse`), reine Optik, weiter als 45 m neben der Strasse. `zug`: Gleis parallel zur Strasse (`s0` = Punkt, dessen Richtung gilt, `von`/`bis`, `lat`), wartet bei `halt`, fährt ab, wenn das Auto bei `los` ist |
| `freiraeume[].nurNatur`, `.vor` | `nurNatur: true` = nur Bäume, Steine und Sträucher weg, Häuser und Leute bleiben; `vor` = Mitte des Rechtecks so viele Meter geradeaus weiter |

## Skigebiet-Gefahren: freie Zonen, Start/Ziel-Breite (seit M11c)

Alles freiwillig; Alpen und Finnland nutzen nichts davon und bleiben Bit für Bit gleich.

| Feld | Inhalt |
|---|---|
| `freiraeume` | Zonen ohne Tanne, Fels und Deko (`js/freiraum.js`): Rechteck `{ s, laengs, quer: [von, bis] }` (an der Strasse bei Meter s, längs ±laengs, quer von..bis, − links / + rechts) oder Streifen `{ von, bis, seite, lat: [von, bis] }` (nächster Strassenpunkt zwischen von und bis, seitlich lat Meter). Entfernt wird nach dem Würfeln (alle anderen Bäume bleiben gleich). Skigebiet: Korridore der Pistenkreuzungen, Abfahrt-Kehre |
| `absturzkanten` | `[{ von, bis, seite, rand?, tiefe? }]`: Absturzkante aussen an einer Kehre (`js/absturz.js`, Werte `CONFIG.absturz`): nach `rand` m Tiefschnee hinter dem Bankett fällt das Gelände `tiefe` m tief ab (Wächte, Felsband, rote Warnstangen, Warntafel). Auto-Mitte seitlich hinter der Kante: Absturz wie im Wasser (Schwarzbild ausser HUD, 3.6 s, Zeit läuft, zurück auf die Strasse dort, wo sie verlassen wurde: höchstens 20 m zurück, nie weiter vorne). `hang-pruefen` zählt die Kante als Absicht (`Absturz`). Pistenstangen dort mit `strassenrand.schneewall.ohne` aussparen |
| `pistenkreuzungen[].querung` | Querende Skifahrer (`js/querung.js`, Werte `CONFIG.querung`), seit M12a.1 **vom Auto ausgelöst**, je Rennen einmal: `art` (`'luecke'` = Slalom mit fahrbarer Lücke, `'schwarm'` = dicht, bremsen), `anzahl`, bei Lücke `vorne` (Skifahrer vor der Lücke) und `luecke` (Mitte der Lücke bei der Ankunft, Meter bergwärts der Strassenmitte), bei Schwarm `versatz`; `bergseite` (+1 rechts / −1 links), `seed` (kleine Unordnung), `versteck` `[längs, Abstand]` (Warteplatz), `plan` `{ vor, langsam: [km/h, s], schnell: [km/h, s], durchTempo }` (Auslösepunkt und Fahrzeit bis zur Kreuzung nach den Testfahrern), optional `setzVor`. Auto-Front trifft einen (0.6 m): er purzelt, Tempo −48 %, +2 s; unter 10 km/h kein Treffer. Fehlt `querung`: nur Optik |
| `startZiel.breite` | Fahrbahnbreite an Start und Ziel (Meter, fehlt = 7 wie bisher): Verlängerungen, Absperrung, Bogen, Band, Stroh, Banden und Zuschauer rücken um die halbe Mehrbreite nach aussen. Dazu `strassenBreite` für die Etappe dort |

## Skigebiet-Feinschliff: Skifahrer verdeckt (seit M11c.1)

| Feld | Bedeutung |
|---|---|
| `felsgruppen` | `[{ s, seite, lat, hoehe?, breite?, neben?, art?, seed? }]`: grosse eingeschneite Felsbrocken (`js/felsgruppen.js`, Werte `CONFIG.felsgruppen`), Kollision wie ein Findling, eigene Zufallsfolge. Darin/dahinter tauchen Skifahrer auf und verschwinden (Figur in der Mitte ganz verdeckt); `art: 'schnee'` = Schneehaufen (M12a.1) |
| `pistenkreuzungen[].querung.bis` | `[s, lat]` (lat + rechts / − links): Ende des Skifahrer-Wegs, verdeckt (Felsgruppe oder Geländekante; `tools/m12a1-test.mjs` g). `bisSeitlich`: seitlich in die Felsgruppe hinein |
| `absturzkanten[].sicht` (M11c.1) | `[von, bis]`: Sichtfeld-Streifen der Kante (Streckenmeter, Seite der Kante). Dort stehen nur niedrige Pistenstangen (1.2 m, alle 13 m); Bäume, Felsen, Hütten und Schilder in `freiraeume` entfernen (seit M11c.1 gelten freie Zonen auch für Hütten, Findlinge und Schilder: nach dem Bauen entfernt, die anderen Objekte bleiben, wo sie waren). Die Kante selbst: schmaler Schneerand (`CONFIG.absturz.rand` 2 m), gerundete Lippe, Steilhang 65°, Talgrund 12 m tief (eigenes Hangband), Warndreieck 100 m vorher am Innenrand |
| `seilbahn` (M11c.1) | `{ von: [s, lat], bis: [s, lat], gondeln }`: von/bis = Mitte der Seilscheibe in Tal- und Bergstation (die Stationen baut `js/seilbahn.js` selbst: Perron, Maschinenhaus, Dach, Scheibe, Schild, oben Terrasse; Kollision wie ein Haus). Masten setzt das Spiel selbst auf die Kuppen (höchstens `CONFIG.seilbahn.mastMax`, nie an Strasse, Korridor, Landezone, Absturzkante); `masten` wird nicht mehr gelesen. Alte Hütten am Stationsplatz mit `freiraeume` wegnehmen |
| `skipiste[].start` / `.bis` | `start: [s, lat]` Felsgruppe oben, dort tauchen die Pisten-Skifahrer auf; `bis`: Anteil der Piste (0…1), dort verschwinden sie hinter der Geländekante |

## Sprünge (seit M10c, `js/sprung.js`)

Ein Eintrag in `sprung` mit **`von`/`bis`** ist eine Sprungzone. Nur dort kann das Auto abheben (ausserhalb fährt es Bit für
Bit wie vorher; Strecken ohne Zonen, z. B. die Alpen, sind unverändert).

| Feld | Inhalt |
|---|---|
| `von`, `bis` | Streckenmeter der Zone (Anfang des Anlaufs bis Ende des Auslaufs) |
| `kante` | Meter der Absprungkante (fehlt = `s`); `s` bleibt die Markierung (Pace-Note, Statistik), sinnvoll `s = kante` |
| `landeVon`, `landeBis` | Landezone (Meter), hinter der Kante: dort ist der Landehang |
| `staerke` | *(freiwillig, Standard 1.0, 0.2–3)* mal die Steigung der Rampe: grösser = weiter und höher |
| `form` | *(freiwillig)* `{ anlauf, rampe, kante, gefaelle, auslauf, weich }`, Standard in `FORM_STANDARD` (`js/sprung.js`): Rampe über `anlauf` Meter bis zur Steigung `rampe` (mal `staerke`), Kante `kante` Meter lang, Landehang mit `gefaelle` bis `landeBis`, danach über `auslauf` Meter flach |

**Höhenprofil:** Die Zone legt einen Höhen-Zusatz auf die Strasse (nach dem Spline, im 1-m-Raster): Draufsicht, Länge und alle
Streckenmeter bleiben gleich, Gelände, Bäume und Deko folgen der neuen Strassenhöhe von selbst. Damit die Strasse nach der
Zone wieder auf ihrer alten Höhe ist, steigt sie vor der Rampe und nach dem Auslauf gleichmässig an (Ausgleich, aus der Form
gerechnet). **Abheben:** echte Ballistik. Das Auto hebt ab, wenn der Boden unter ihm schneller fällt als die Flugbahn (Tempo und
Steigung an der Kante); zu langsam = es rollt über die Kuppe. **Landung:** Tempoverlust aus dem Aufprall senkrecht zum Boden,
Nase voran und schräger Landung (Werte `CONFIG.sprung` in `js/config.js`).

**Prüfer-Regeln** (`pruefeSprung`): alle vier Meter Pflicht, `von < kante < landeVon < landeBis`, `landeBis + auslauf <= bis`,
Anlauf lang genug (`von + weich < kante - anlauf`), Zone auf der Strecke, Zonen überlappen nicht, **kein Checkpoint in der Zone
oder 60 m davor/danach**, Landezone nicht im See oder am Fluss (Strasse ±8 m), Wertebereiche von `staerke` und `form`.

## Tageszeiten (seit M13a, `js/tageszeit.js`)

`tageszeiten: { heute: 'tag', morgen: {…}, abend: {…}, nacht: {…} }` (freiwillig, nur Aussehen, nie Fahrphysik). `heute` = welche Zeit der Look aus
`umgebung` und `schatten` ist. Je weitere Zeit steht nur, was anders ist, alles andere erbt vom heutigen Look:

- `farben`: `himmelOben`, `himmelMitte` (Band dazwischen), `himmelGlut` (Schein um die Sonne), `dunst`, `bergFels`, `bergFuss`, `schnee`
- `licht`, `nebel`: wie in `umgebung`. `schatten`: wie oben, dazu `maxLaenge` (längster Fleck, m) und `auto` (Länge beim Auto). `sonne` muss zu
  `licht.sonneRichtung` passen (Prüfer: höchstens 12 Grad)
- `berge`: nur `glut: { farbe, ab: [von, bis], staerke, hell }` (Alpenglühen) und `licht: [Sonne, Umgebung]`
- `ton`: Faktoren [r, g, b] für `gelaende`, `ohneLicht` (Skifahrer, Gondeln, Leute …), `cockpit`, `uhren`, `trip` (Tripmaster, fehlt = wie `uhren`)
- `himmel`: Sonne und Wolken (`js/himmel.js`), nachts dazu `nordlicht` (Stärke, nur Finnland) und `sterne`; `nebelbaenke: { farbe, dichte, orte: [{ s, lat, laenge, breite, hoehe }] }`

Eine weitere Zeit: Name in `CONFIG.tageszeit.zeiten`, Texte `zeit.<name>` und `zeit.kurz.<name>`, ein Satz je Strecke.

## Untergrundwechsel an Einmündungen (seit M10b.1 auch Finnland)

Ein Wechsel zwischen Asphalt und Schotter liegt immer an einer Kreuzung: Die Etappe **biegt ab** (`abzweig` = Anfang der
Abbiege-Kurve) oder **mündet ein** (`einmuendung` = Ende der Einmündungs-Kurve), die Asphaltstrasse läuft dort als
abgesperrter Stummel weiter (Absperrung, Verbots-Symbol, Richtungstafel, Pace-Note ABZWEIG/EINMÜNDUNG). Das ist der
Mechanismus der Alpen (`nebenwege`), unverändert und ohne Erweiterung: Finnland beginnt auf einer Asphaltstrasse, biegt
nach 100 m auf den Schotter ab, mündet ins Dorf ein (Asphalt mit Brücke), biegt hinter der Brücke wieder ab und mündet
kurz vor dem Ziel in die Seestrasse (Asphalt) ein. Also zwei Nebenwege mit Schotter, vier Kreuzungen.
Hinweise aus dem Bau: Die Einmündungs-Kurve darf (gemessen) höchstens ca. 40 m lang sein, sonst kommt die Pace-Note zu
früh (`pacenotes-test.mjs` (e)); ein Stützpunkt 8 m vor der Kurve hält die Spline-Kurve kurz. Bei flachen Kreuzungen (50°)
`hoeheAngleichen: [26, 46]` wie Almweg/Wiesenweg. Mit `wald` am Nebenweg (Waldrand) lässt sich der Abstand der Bäume
einstellen (`innenVorNach` = wie weit vor/nach engen Kurven die dichte Innenseite gilt; Finnland 60 m, damit zwischen
den Schenkeln einer Spitzkehre keine Abkürzung bleibt).

## Prüfen

```
node tools/strecke-pruefen.mjs strecken/alpen.js
```

Prüft alles (Pflichtfelder, Wertebereiche, Start vor Checkpoints vor Ziel, Reihenfolge, Punkte lückenlos und ohne
Sprung/Knick, bekannte Beläge und Absperrungen, Seeds, Fan-Spots mit Banner und Klang, erzeugte Daten passend).
Meldet Fehler mit Pfad (`checkpoints[2]: 3700 liegt hinter dem Ziel …`), Rückgabe 0 = in Ordnung, 1 = Fehler.
Pace-Notes stehen nicht in der Datei: Das Spiel berechnet sie aus der Geometrie (Symbole sind darum immer bekannt).

## Ansehen und abfahren (Werkzeuge, seit M10a)

Beide laden das Spiel im Headless-Chromium mit der angegebenen Datei (statt `strecken/alpen.js`), bauen die Strecke mit
den echten Regeln des Spiels und ändern nichts am Spiel.

```
node tools/strecke-karte.mjs strecken/alpen.js [--aus <ordner>]
```

Schreibt nach `/tmp/strecke-karte/` (oder `--aus`): `<id>-karte.png` (Draufsicht: Strasse mit Breite und Belag, Stummel,
Felswände, Start/Ziel, Checkpoints mit Nummer, Pace-Notes mit Kürzel wie `3R` = Stufe 3 rechts, `KEL` = Kehre links,
Abkürzungen rot/grün, enge Kurven unter 30 m rot), `<id>-profil.png` (Höhenprofil, gefärbt nach Steigung, Kuppen,
Senken, Checkpoints, Belag) und `<id>-bericht.txt` (Länge, Höhenmeter, Steigung/Gefälle, engster Radius, Anteile je
Belag, Anzahl Pace-Notes und Checkpoints). Der Bericht steht auch im Terminal.

```
node tools/strecke-abfahren.mjs strecken/alpen.js [--auto <id>] [--aus <datei.txt>]
```

Lässt den vorhandenen Testfahrer (`tools/testfahrer-browser.js`) die Etappe in drei Stilen (vorsichtig, mittel, flott)
in der echten Physik fahren. Terminal: je Stil Zeit, Zwischenzeiten, Anzahl Aufpralle/Abkommen/Wandnähe/Stillstand und
die Zeile `Gesamtzeiten: …`. Datei (Standard `/tmp/strecke-abfahren-<id>-<auto>.txt`): alle Stellen in Streckenmetern
und das höchste Tempo je Abschnitt. Rückgabe 1, wenn ein Stil nicht ins Ziel kommt. Für die Alpen trifft es die Zeiten
von `tools/testfahrer.mjs` genau (Prototyp 2:59.33 / 2:42.35 / 2:31.92).

## Hang-Check (seit M10b.2)

```
node tools/hang-pruefen.mjs --strecke <id> [--aus <datei.txt>] [--pruefen]
```

Misst im gezeichneten Gelände (dieselben Dreiecke, auf denen das Auto fährt) alle 2 m beide Seiten der Etappe, die ersten
15 m ab der äusseren Bankett-Kante (die Kante Bankett → Gras zählt mit): die **Steigung quer zur Strasse** und **Knicke**
(Grate: Steigung zweier benachbarter 1-m-Stücke sehr verschieden). Grenzen: Warnung **0.45** (ca. 24°: so steil fährt man
mit Schwung noch hinauf, das Auto bleibt erst ab 0.55 hängen), Ziel **0.35** (ca. 19°), Knick **0.35**. Ausgabe: Stellen
(Meter von–bis, Seite, grösste Steigung, Ursache) und die Zahl der Stellen über der Grenze. Ursachen: `Ufer`, `Böschung`
(fällt weg), `Kuppe` (steigt an), `Kehre` (Hang zum anderen Ast), mit Absicht und ohne Fehler: `Wand`, `Abhang`
(Gegenseite der Felswand), `Brücke` (±6 m um die Brücke), `Kreuzung` (Grasstreifen zwischen zwei Banketten am Abzweig).
`--pruefen`: Rückgabe 1, wenn es Stellen über 0.45 ohne Absicht gibt.

## Streckenwahl in den Werkzeugen (seit M10b)

Alle Werkzeuge nehmen `--strecke <id oder Datei>` (Standard `alpen`): `strecke-karte.mjs`, `strecke-abfahren.mjs`,
`abkuerzungen.mjs` (Zahlen für jede Strecke, Erwartung 127 / 2 / 342 / 84 nur für die Alpen), `pacenotes-test.mjs
--schreiben`, `kuhfolge-schreiben.mjs`, `testfahrer.mjs` (über `tools/spiel-browser.mjs`). Erzeugte Daten gehen in die
gewählte Datei.

## Neue Strecke anlegen

1. Vorlage: `strecken/finnland.js` (kleiner als die Alpen) kopieren, `id`, `etappe`, Namen, `deko` ändern, Punkte und Orte
   ersetzen. Punkte bequem aus „Gerade / Kurve mit Radius“: Vorbild `tools/finnland-entwurf.mjs`.
2. Eintrag in `js/strecken.js` ergänzen (`nass`: `'schnee'` oder `'sandsturm'`, wenn es dort nicht regnet).
   In der Rally erscheint die Strecke erst mit Werten in `CONFIG.rally` (`anker`, `autoZeiten`, `nass`, `anteile`; Vorbild `sierra`).
3. `node tools/strecke-pruefen.mjs strecken/<id>.js`, Karte ansehen (`strecke-karte.mjs --strecke <id>`), abfahren, dann
   `node tools/abkuerzungen.mjs --strecke <id>` und `node tools/pacenotes-test.mjs --strecke <id> --schreiben`.
