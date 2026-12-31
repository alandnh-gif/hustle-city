# Hustle City – Version 2

Ein 3D-Open-World-Spiel für PC und iPad. Das ganze Spiel steckt in **einer Datei: `hustle-city.html`** (etwa 2,5 MB, läuft ohne Installation und ohne Internet).

Du startest obdachlos mit 5 Euro. Joe zeigt dir, wie man überlebt, Mia hilft dir mit der Rostlaube, Rico war mal dein Freund, und Bruno ist dein Hund.

## So testest du es

**PC:** `hustle-city.html` herunterladen (Datei anklicken, dann „Download raw file“) und doppelklicken. Chrome, Edge, Firefox oder Safari.

**iPad:** Eine heruntergeladene HTML-Datei öffnet das iPad meist nur als Vorschau. Besser ist ein Link über GitHub Pages: *Settings → Pages → Branch `main` → Save*. Danach liegt das Spiel unter `https://alandnh-gif.github.io/hustle-city/`. Mit einem kostenlosen GitHub-Konto geht das nur, wenn das Repo öffentlich ist.

Ruckelt es: *Pause → Grafik* auf „Mittel“ oder „Niedrig“ stellen. Gespeichert wird automatisch im Browser. Geld, Kleidung, Auto und Garage aus Version 1 werden übernommen, die Story beginnt neu.

## Steuerung

| PC | iPad | Aktion |
|---|---|---|
| W A S D | Joystick links | Laufen, Lenken |
| W / S im Auto | Gas / Bremse | Fahren |
| Maus | rechts wischen | Kamera |
| Shift | Sprinten | Sprinten (kostet Ausdauer) |
| Leertaste | Springen / Handbremse | Springen, Klettern; im Auto Handbremse |
| C | Ducken | Ducken, im Sprint rutschen |
| E | Aktion | Einsteigen, Reden, Aufheben, Verstecken |
| Linke / rechte Maustaste | Schlagen / Blocken | Kämpfen |
| Q | – | Ausweichen |
| Tab halten | Rad | Auswahlrad: Maske, Riegel, Bruno, Tanzen … |
| T | Handy-Knopf | Handy: Nachrichten, Jobs, Karte, Ruf, Auto |
| M | Minimap antippen | Große Karte (tippen setzt ein Ziel) |
| V | Rad → Maske | Maske auf oder ab |
| H | Hupe | Hupe |
| Esc oder P | Pause-Knopf | Pause, Grafik, Ton |

Zwischensequenzen: Leertaste oder Tippen für den nächsten Satz, „Überspringen“ für alles.

## Was in Version 2 steckt

- **Story:** Kapitel 1 „Ganz unten“ und Kapitel 2 „Die Garage“ komplett, mit 14 Zwischensequenzen und Entscheidungen, die sich das Spiel merkt
- **Karte:** Rostviertel, Innenstadt, Hafen und Strand ohne Ladepause
- **Sechs Jobs:** Autos waschen, Essen ausliefern, Taxi, Straßenmusik mit Rhythmus-Spiel, Straßenrennen, Autoklau
- **Läden und Zuhause:** Werkstatt, Kleidung, Masken, Friseur, Garage zum Ausbauen, Wohnwagen am Strand
- **Polizei:** Suchkreis, Zeugen, Fahndungsfoto; Verstecke in Gassen, Mülltonnen und Parkhäusern
- **Welt:** Tag und Nacht, Regen mit nassen Straßen und Pfützen, Ampeln, Passanten mit Alltag, Schwimmen
- **Oberfläche:** drehende Minimap mit Route, Auswahlrad, Handy, große Karte, Tacho
- **Grafik:** Niedrig, Mittel, Hoch

## Noch nicht dabei

- Kapitel 3 bis 6 und die drei Enden
- Villa zum Betreten (sie ist nur in der Ferne zu sehen), Tauchen, Flughafen, weitere Stadtteile
- Die Dialoge haben Untertitel. Eine Stimme gibt es nur, wenn das Gerät selbst eine deutsche Computerstimme mitbringt.
- Auf einem echten iPad wurde das Spiel noch nicht getestet

## Selbst bauen

```
npm install
node build.mjs
```

Der Quellcode liegt in `src/`, Bilder und Musik in `assets/`. Heraus kommt wieder `hustle-city.html`.
