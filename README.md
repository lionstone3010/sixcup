# SixCup

Das Partyspiel mit 6 Bechern und einem Würfel, direkt im Handy-Browser. Kein Download, keine Anmeldung: Link öffnen, eintragen, würfeln.

**Spielen:** https://lionstone3010.github.io/sixcup/

**Als App aufs Handy:** Link im Browser öffnen, dann *Teilen → Zum Home-Bildschirm* (iPhone) oder *⋮ → App installieren* (Android).

## So geht's
- Alle 6 Becher stehen am Anfang leer in der Mitte. Was reinkommt, entscheidet ihr: Wasser, Cola, Saft.
- Leerer Becher gewürfelt: auffüllen, dann geht das Handy weiter.
- Voller Becher gewürfelt: austrinken und sofort nochmal würfeln, bis ein leerer Becher kommt.
- Der goldene Becher zählt doppelt.
- Wer nicht mehr mag, steigt aus. Niemand muss.

## Tests
Automatische Tests für Regeln, Abläufe, Design auf iPhone und iPad, Sounds und Kamera liegen im Ordner [`tests/`](tests/README.md). Anleitung und Spielregeln im [Wiki](https://github.com/lionstone3010/sixcup/wiki).

## Neu in Version 4.2.4
- Karte ansehen im Spiel: „Karte spielen“ zeigt zuerst die eigene Karte (gedrückt halten), dann „Jetzt spielen“ oder „Zurück“. Bei „Konter?“ erst aufs eigene Bild, dann die Karte ansehen und „Kontern“. Im Menü neu: „Meine Karte ansehen“, auch für schon gespielte Karten
- Gastgeber-Karte: Die ausgesuchte Person trinkt jetzt einen ganzen Becher statt eines Extra-Schlucks. Zählt als Becher, kostet im K.O.-Modus ein Herz, Spiegel, Glückspilz und Schutzengel wirken weiter. Die 6 Becher auf dem Tisch bleiben, wie sie sind
- Beweisfoto mit der Frontkamera: Vorschau und gespeichertes Bild sind jetzt gespiegelt wie bei der Selfie-Kamera des iPhones. Die Rückkamera bleibt ungespiegelt

## Version 4.2.3
- Streifen hinter der Statusleiste aus 4.2.2 wieder entfernt: Die Unschärfe oben macht iOS 26 bei Web-Apps im Vollbild selbst und lässt sich von der Seite aus nicht abschalten. In der richtigen App wird sie über eine iOS-Einstellung abgeschaltet

## Version 4.2.2
- Eintragen: Der Block von „Spieler X“ bis zum letzten Eintrag steht jetzt bei jedem Spieler mittig, mit gleich viel Platz oben und unten. Bei Spieler 1 bleibt der Zurück-Knopf unten, ab Spieler 3 der Knopf „Alle sind drin“
- iPhone mit iOS 26: Fester Streifen in Hintergrundfarbe hinter der Statusleiste, damit das System dort keinen Unschärfe-Verlauf mehr über den Inhalt legt

## Version 4.2.1
- Eintragen: Nur beim ersten Spieler steht alles mittig, ab dem zweiten wieder oben wie gewohnt
- „Wer bist du?“ bleibt neben dem Rückgängig-Knopf einzeilig

## Version 4.2
- Startbildschirm: Logo im schwarzen Kreis statt im großen Rechteck, darunter „6 Becher. 1 Würfel.“
- iPhone: Abstand unter der Statusleiste richtet sich jetzt direkt nach ihrer Höhe. Auf iPhones mit Dynamic Island beginnt der Inhalt rund 28 Punkte tiefer, unterhalb des unscharfen Streifens (4.1 hatte den Abstand auf dem Handy nicht eingeschaltet)
- Eintragen: Überschrift, Selfie, Name und Knopf stehen senkrecht in der Mitte, „Zurück“ bzw. „Alle sind drin“ bleibt unten

## Version 4.1
- Becher anpassen: nur noch Becher und goldener Becher (Gold ×2), die Tasse ist raus. Schon eingestellte Tassen werden automatisch zu Bechern
- iPhone: Inhalt beginnt unterhalb der Statusleiste, nichts wirkt oben mehr verschwommen. Die Leiste oben hat immer die Farbe des Hintergrunds
- Startbildschirm: Lautsprecher jetzt unten rechts, unten links ein Sprach-Knopf (Deutsch aktiv, Englisch kommt bald)
- Eigenes Spiel und Bereit-Fenster: Regler flackern nicht mehr, die Seite springt nicht und „Becher anpassen“ bleibt offen
- Startbildschirm passt jetzt auf allen gängigen Handys samt Becherreihe, der Datenschutz-Hinweis steht in der Anleitung

## Version 4.0
**Komplett neutral, ohne Alkohol**
- Aus Gläsern werden Becher, aus dem Shot der goldene Becher (zählt doppelt), aus dem Kurzen der Extra-Schluck
- Karte „Barkeeper“ heißt jetzt „Gastgeber“, Add-on „Shot-Duell“ heißt „Gold-Duell“
- Beispiel-Inhalt „z. B. Cola“, Rangliste „Wer hat die meisten Becher geleert“
- Alle Texte in Spiel, Einführung, Regeln, Teilen-Karte und Rückblicken überarbeitet

**Neuer Startbildschirm, ohne Scrollen**
- Logo, Schnellstart (mit den Einstellungen vom letzten Mal), Spielmodi und Eigenes Spiel
- Spielmodi: Classic, Zufall (Normal oder Chaos) und K.O., danach ein kurzes „Bereit?“-Fenster für Karten und Add-ons
- Eigenes Spiel: alle Einstellungen, Becher anpassen und Hausregeln
- Unten Anleitung, Rückblicke und Teilen, oben rechts Ton an/aus
- Laufendes Spiel: im Menü „Zum Startbildschirm“, dort „Spiel fortsetzen“

**Rückblicke**
- Jedes beendete Spiel wird gespeichert: Datum, Modus, Mitspieler, Rangliste, Auszeichnungen, Rage-Moment, Knapp daneben
- Alle Beweisfotos, Boomerangs und Selfies jedes Spiels, groß ansehen, durchwischen, einzeln oder als ZIP speichern
- Spiele lassen sich samt Fotos löschen; ab 300 MB fragt die App, ob alte Fotos weg dürfen
- Fotos liegen jetzt in einem größeren Speicher des Browsers, alles bleibt nur auf dem Handy

**Bedienung**
- Spiel, Eintragen und Startbildschirm lassen sich nicht mehr verschieben oder zoomen, wie in einer App

## Ältere Versionen
[4.2.3](https://lionstone3010.github.io/sixcup/v4.2.3/) · [4.2.2](https://lionstone3010.github.io/sixcup/v4.2.2/) · [4.2.1](https://lionstone3010.github.io/sixcup/v4.2.1/) · [4.2](https://lionstone3010.github.io/sixcup/v4.2/) · [4.1](https://lionstone3010.github.io/sixcup/v4.1/) · [4.0](https://lionstone3010.github.io/sixcup/v4.0/) · [3.2.2](https://lionstone3010.github.io/sixcup/v3.2.2/) · [3.2.1](https://lionstone3010.github.io/sixcup/v3.2.1/) · [3.2](https://lionstone3010.github.io/sixcup/v3.2/) · [3.1](https://lionstone3010.github.io/sixcup/v3.1/) · [3.0](https://lionstone3010.github.io/sixcup/v3.0/) · noch unter altem Namen: [2.3](https://lionstone3010.github.io/trinkwuerfel/v2.3/) · [2.2](https://lionstone3010.github.io/trinkwuerfel/v2.2/) · [2.1](https://lionstone3010.github.io/trinkwuerfel/v2.1/) · [2.0](https://lionstone3010.github.io/trinkwuerfel/v2/) · [1.0](https://lionstone3010.github.io/trinkwuerfel/v1/)

- **3.2.2:** K.O.-Bildschirm groß und vollständig
- **3.2.1:** Besucherzähler nur auf der Hauptadresse, Archive zählen nicht mit
- **3.2:** Doppel nur bei derselben Person, Drilling für die nächste Person, klarere Anzeige
- **3.1:** Foto-Hinweis für jede Person, neue Ranglisten-Überschriften
- **3.0:** Neuer Name SixCup, neues Logo, alter Link leitet weiter
- **2.x:** Teilen-Karte, Sounds, Hausregeln, Einführung, App-Symbol, Offline-Modus, Fähigkeitskarten, K.O.-Modus, Add-ons, Boomerang-Fotos

---
created by Lion
