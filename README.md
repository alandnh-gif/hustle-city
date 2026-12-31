# Hustle City – Version 1

Ein 3D-Open-World-Spiel für PC und iPad. Das ganze Spiel steckt in **einer Datei: `hustle-city.html`** (etwa 2 MB, läuft ohne Installation und ohne Internet).

Du startest obdachlos mit 5 Euro, einem Schlafsack und einer Rostlaube im **Rostviertel**.

## So testest du es

**PC:** `hustle-city.html` herunterladen (Datei anklicken, dann „Download raw file“) und doppelklicken. Chrome, Edge, Firefox oder Safari.

**iPad:** Eine heruntergeladene HTML-Datei öffnet das iPad meist nur als Vorschau. Besser ist ein Link, zum Beispiel über GitHub Pages: *Settings → Pages → Branch `main` → Save*. Danach liegt das Spiel unter `https://alandnh-gif.github.io/hustle-city/`. Mit einem kostenlosen GitHub-Konto geht das nur, wenn das Repo öffentlich ist.

## Steuerung

| PC | iPad | Aktion |
|---|---|---|
| W A S D | Joystick links | Laufen, Fahren |
| Maus | rechts wischen | Kamera |
| Shift | Sprinten | Sprinten (kostet Ausdauer) |
| Leertaste | Springen | Springen, Klettern; im Auto Handbremse |
| C | Ducken | Ducken, im Sprint rutschen |
| E | Aktion | Einsteigen, Reingehen, Aufheben, Reden |
| Linke Maustaste | Schlagen | Schlagen |
| Rechte Maustaste | Blocken | Blocken |
| Q | Ausweichen (statt Ducken, wenn ein Gegner nah ist) | Ausweichen |
| V | Maske | Maske auf oder ab |
| M | Pause → Karte | Karte |
| H | Hupe | Hupe |
| Esc oder P | Pause-Knopf | Pause, Grafik, Ton |

Ruckelt es: *Pause → Grafik* auf „Niedrig“ stellen. Der Spielstand wird automatisch im Browser gespeichert.

## Was in Version 1 steckt

- Ladebildschirm: „Tippen zum Starten“, 10 Sekunden Bilder aus dem Spiel mit Musik
- Ein Viertel mit 25 Blöcken, Hochbahn, Tag und Nacht, Verkehr und Passanten
- Laufen, Sprinten, Springen, Klettern, Ducken, Rutschen
- Rostlaube, die nicht immer anspringt: reparieren, tunen, umlackieren, Kennzeichen tauschen
- Geld: Pfand sammeln, geklaute Autos verkaufen
- Kämpfen mit Schlagen, Blocken und Ausweichen
- Polizei mit 6 Sternen, Suchkreis, Zeugen, Kameras, Masken und Kleidung
- Garage zum Kaufen und Betreten, Späti, Schrottplatz und 10 Aufträge

Noch nicht dabei: weitere Stadtteile, weitere Jobs, Schwimmen, Wetter, Hund, Rivale und Villen zum Kaufen.

## Selbst bauen

```
npm install
node build.mjs
```

Der Quellcode liegt in `src/`, Bilder und Musik in `assets/`. Heraus kommt wieder `hustle-city.html`.
