# SixCup-Tests

Automatische Prüfungen für das ganze Spiel. Sie laufen vor jedem Upload und zeigen, ob noch alles funktioniert und gut aussieht.

## Was geprüft wird

| Datei | Was |
|---|---|
| `01-regeln.js` | Alle Spielregeln an der Spiel-Logik: Auffüllen, Trinken, nochmal würfeln, goldener Becher, Reihenfolge (Im Kreis, Zufall, Chaos), alle Add-ons, alle 7 Karten mit Kontern, K.O.-Modus mit Herzen, Aussteigen, Wieder-Einsteigen, Rückgängig, später Dazukommen |
| `02-zufallspartien.js` | 2000 Partien mit Zufallszügen und zufälligen Einstellungen: kein Absturz, kein Hängenbleiben, Zähler immer plausibel |
| `03-ablauf.js` | Ein ganzer Abend nur durch Antippen wie am Handy: Spielmodus wählen, mit Selfie eintragen, Karte ansehen, würfeln, Karte spielen, Joker, Konter, Rückgängig, Rangliste, Menü, Verlauf, Abend beenden, Revanche, Rückblicke |
| `04-design.js` | 18 Bildschirme auf iPhone SE, iPhone 13 mini, iPhone 16, iPhone 16 Pro Max, iPad und iPad quer: Start, Eintragen, Karte und Spiel passen ohne Scrollen, kein Text abgeschnitten, nichts überlappt, alle Knöpfe im Bild. Von jedem Bildschirm gibt es ein Bild im Bericht |
| `05-sound.js` | Jeder der 10 Klänge ist hörbar, nicht übersteuert und sinnvoll lang. Würfeln, Auffüllen, Trinken, Hausregel, Karte, K.O. und Sieg lösen den richtigen Klang aus. „Ton aus“ macht wirklich stumm |
| `06-kamera.js` | Beweisfoto mit Test-Kamera: Frontkamera gespiegelt wie beim iPhone-Selfie, Rückkamera nicht, Boomerang wird gespeichert |
| `07-veroeffentlichung.js` | Cache-Version passt zur README, Archive zählen keine Besucher und sind verlinkt, alte Versionen starten noch. Mit `--live` auch die Live-Seite auf GitHub Pages und die Weiterleitung vom alten Trinkwürfel-Link |

## Starten

Einmalig (Node.js 18 oder neuer):

```
cd tests
npm install
npx playwright install webkit chromium
```

Dann:

```
npm test                    # alles, mit WebKit (Safari-Technik wie auf iPhone und iPad) und Chromium
node lauf.js design         # nur eine Prüfung (Teil des Dateinamens reicht)
node lauf.js --nur-chromium # nur Chromium
node lauf.js --live         # zusätzlich die Live-Seite prüfen
```

## Ergebnis

- In der Konsole steht am Ende `Ergebnis: … OK, … Fehler, … Hinweise`.
- Der Bericht mit allen Prüfpunkten und Bildern liegt danach in `tests/bericht/index.html`.
- **Fehler** heißt: etwas ist kaputt, so wird nicht hochgeladen.
- **Hinweis** heißt: bitte ansehen, muss aber kein Fehler sein (zum Beispiel ein Bildschirm, der anders aussieht als beim letzten Lauf).
- Die Bilder vom vorigen Lauf werden aufgehoben und verglichen. Weicht ein Bildschirm um mehr als 2 % ab, steht das als Hinweis im Bericht.

Würfel und Karten sind in den Tests nicht zufällig, sondern bei jedem Lauf gleich. So bleiben die Bilder vergleichbar.

## Was die Tests nicht ersetzen

Ein kurzer Blick am echten iPhone bleibt nötig: die Unschärfe oben bei iOS 26, Vibration, wie die Klänge wirklich klingen und wie sich das Gedrückthalten der Karte mit dem Finger anfühlt.
