// Menüseiten rund um Geister und Dateien (M15), erreichbar von BESTZEITEN: teilen, Datei laden, sichern, Freunde verwalten. Die Arbeit macht js/geistdatei.js.
import { CONFIG } from './config.js';
import { pixelText, textBreite } from './pixel.js';
import { t } from './texte.js';
import { einstellungen, setze } from './einstellungen.js';
import { ETAPPEN_INFO, aktuelleInfo, ladeAlleInfos } from './etappenwahl.js';
import { nassArtVon } from './strecken.js'; // M16a
import { AUTO_MODELLE } from './autos.js';
import { formatZeit } from './hud.js';
import { zeichneFahne } from './profil.js';
import { GEIST } from './speicher.js';
import * as GS from './geistspeicher.js';
import { teile, sichere, waehleDatei, liesDatei, beiAblegen } from './geistdatei.js';

// api: { menue, teile: Bausteine aus js/menueseiten.js, autoId() (gewähltes Auto), darf() = darf jetzt eine Datei kommen? }
export function baueGeistSeiten({ menue, bausteine, autoId, darf }) {
  const { textZeile, leer, frageSeite, zeichneWetter, ZURUECK } = bausteine, M = CONFIG.menue, gut = (text) => menue.zeigeMeldung(text, M.farbeTitel, 5), schlecht = (text) => menue.zeigeMeldung(text, M.farbeWarnung, 5), BREITE = 300;
  const infoVon = (g) => ETAPPEN_INFO.find((i) => i.etappe === g.etappe), kurz = (z) => formatZeit(z).replace(/^0/, ''), laden = () => ladeAlleInfos().then(() => menue.neuZeichnen()), name = (g) => g.name || t('geist.freund');
  // Alle eigenen Geister, die noch zur Strecke passen: zuerst die der geladenen Strecke, je Strecke die Bestzeiten nach Zeit, dann der letzte Lauf
  const eigene = () => GS.namen(GEIST).map((n) => ({ name: n, geist: GS.lade(n), letzter: n.endsWith(':letzter') })).filter((e) => e.geist && infoVon(e.geist))
    .sort((a, b) => (infoVon(b.geist) === aktuelleInfo()) - (infoVon(a.geist) === aktuelleInfo()) || a.geist.etappe.localeCompare(b.geist.etappe) || a.letzter - b.letzter || a.geist.zeit - b.geist.zeit);
  // Zeile eines Geists: Strecke, Auto (klein: letzter Lauf oder Name mit Fahne), Wetter, Zeit
  const zeile = (e, freund, hinweis, aktion) => ({
    typ: 'info', waehlbar: true, hoehe: 17, breite: 0, geistName: e.name, hinweis, aktion,
    inhalt: () => `${t(infoVon(e.geist).name)} ${t(`auto.${e.geist.auto}.name`)} ${kurz(e.geist.zeit)}${freund ? ` ${name(e.geist)}` : e.letzter ? ` ${t('geist.letzter')}` : ''}`,
    zeichne(c, x, y, b, w) {
      const g = e.geist, f = w ? M.farbeAuswahl : M.farbeText; if (w) pixelText(c, '▶', x, y + 5, 1, M.farbeAuswahl);
      pixelText(c, t(infoVon(g).name), x + 10, y + 1, 1, f); pixelText(c, t(`auto.${g.auto}.name`), x + 10, y + 9, 1, M.farbeHinweis); pixelText(c, kurz(g.zeit), x + b, y + 1, 1, w ? f : M.farbeWert, 'rechts');
      if (g.nass) zeichneWetter(c, nassArtVon(infoVon(g).id), x + b - textBreite(kurz(g.zeit)) - 10, y + 1);
      if (freund) { const s = name(g); pixelText(c, s, x + b, y + 9, 1, M.farbeGruppe, 'rechts'); zeichneFahne(c, g.land, x + b - textBreite(s) - 16, y + 9); } else if (e.letzter) pixelText(c, t('geist.letzter'), x + b, y + 9, 1, M.farbeGruppe, 'rechts');
    },
  });
  const teilenSeite = {
    id: 'geistTeilen', titel: 'datei.teilen', breite: BREITE,
    get start() { laden(); const l = teilenSeite.eintraege(), i = l.findIndex((e) => e.geistName && !e.geistName.endsWith(':letzter') && GS.lade(e.geistName).auto === autoId()); return i < 0 ? 0 : i; },
    eintraege: () => { const l = eigene(); return [...(l.length ? l.map((e) => zeile(e, false, 'datei.teilenOk', () => { teile(e.geist); gut(t('datei.gespeichert')); })) : [textZeile('datei.keinerDa', M.farbeText, true), textZeile('datei.keinerDa2', M.farbeHinweis, true)]), leer(4), ZURUECK]; },
  };
  const loesche = (e) => frageSeite(() => t('datei.loeschFrage', { name: name(e.geist) }), () => { GS.entferne(e.name); if (einstellungen.geist === e.name) setze('geist', 'best'); menue.schliesse(); gut(t('datei.geloescht')); });
  const freundeSeite = {
    id: 'geistFreunde', titel: 'datei.freunde', breite: BREITE, get start() { laden(); return 0; },
    eintraege: () => { const l = GS.freunde().filter((e) => infoVon(e.geist)); return [...(l.length ? l.map((e) => zeile(e, true, 'datei.freundOk', () => menue.oeffne(loesche(e)))) : [textZeile('datei.keinFreund', M.farbeText, true), textZeile('datei.keinFreund2', M.farbeHinweis, true)]), leer(4), ZURUECK]; },
  };
  // Eine Datei ist da: prüfen, übernehmen, sagen was war
  let laeuft = false;
  async function nimm(datei) {
    if (laeuft) return; laeuft = true; if (menue.seite !== seite) { while (menue.schliesse()) if (menue.seite === seite) break; if (menue.seite !== seite) menue.oeffne(seite); }
    const e = await liesDatei(datei); laeuft = false; S.letztes = e; menue.neuZeichnen();
    if (!e.ok) schlecht(t(`datei.${e.grund}`));
    else if (e.art === 'geist') gut(t('datei.geistDa', { name: name(e.geist), strecke: t(infoVon(e.geist).name), zeit: kurz(e.geist.zeit) }));
    else if (e.voll || !e.gespeichert) schlecht(t('datei.sicherungVoll', { n: e.voll }));
    else gut(t(e.zeiten || e.geister ? 'datei.sicherungDa' : 'datei.sicherungNichts', { zeiten: e.zeiten, geister: e.geister }));
  }
  const seite = {
    id: 'dateien', titel: 'datei.titel', breite: BREITE, get start() { laden(); return 0; },
    eintraege: () => [
      { typ: 'aktion', text: 'datei.teilen', hinweis: 'datei.teilenHinweis', aktion: () => menue.oeffne(teilenSeite) }, leer(3),
      { typ: 'aktion', text: 'datei.laden', hinweis: () => t(menue.letzteEingabe === 'gamepad' ? 'datei.pad' : menue.letzteEingabe === 'touch' ? 'datei.ladenHinweisTouch' : 'datei.ladenHinweis'), aktion: () => { if (menue.letzteEingabe === 'gamepad') { schlecht(t('datei.pad')); return 'ohneTon'; } waehleDatei(nimm); return undefined; } }, leer(3),
      { typ: 'aktion', text: 'datei.sichern', hinweis: 'datei.sichernHinweis', aktion: () => { sichere(); gut(t('datei.gesichert')); } }, leer(3),
      { typ: 'aktion', text: 'datei.freunde', hinweis: 'datei.freundeHinweis', wert: () => String(GS.freunde().length), aktion: () => menue.oeffne(freundeSeite) }, leer(6),
      textZeile('datei.tipp1', M.farbeHinweis), textZeile('datei.tipp2', M.farbeHinweis), leer(4), ZURUECK,
    ],
  };
  beiAblegen(darf, nimm);
  const S = { seite, teilen: teilenSeite, freunde: freundeSeite, nimm, letztes: null };
  return S;
}
