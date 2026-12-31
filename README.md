# Hustle City – Version 3

Ein 3D-Open-World-Spiel für PC und iPad. Das ganze Spiel steckt in **einer Datei: `hustle-city.html`** (etwa 15 MB, läuft ohne Installation und ohne Internet).

Du startest obdachlos mit 5 Euro. Joe zeigt dir, wie man überlebt, Mia hilft dir mit der Rostlaube, Rico war mal dein Freund, und Bruno ist dein Hund.

## So testest du es

**PC:** `hustle-city.html` herunterladen (Datei anklicken, dann „Download raw file“) und doppelklicken. Chrome, Edge, Firefox oder Safari.

**iPad:** Eine heruntergeladene HTML-Datei öffnet das iPad meist nur als Vorschau. Besser ist ein Link über GitHub Pages: *Settings → Pages → Branch `main` → Save*. Danach liegt das Spiel unter `https://alandnh-gif.github.io/hustle-city/`. Mit einem kostenlosen GitHub-Konto geht das nur, wenn das Repo öffentlich ist.

Ruckelt es: *Pause → Grafik* auf „Mittel“ oder „Niedrig“ stellen. Gespeichert wird automatisch im Browser. Spielstände aus Version 2 laufen weiter.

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

## Was in Version 3 steckt

- **Story:** 10 Kapitel mit Zwischensequenzen, Entscheidungen, drei Enden und 7 Nebenmissionen (Handy → Missionen)
- **Stimmen:** jede Figur hat eine eigene deutsche Stimme mit Untertiteln. Es sind Computerstimmen, keine Schauspieler.
- **Karte:** Rostviertel, Innenstadt, Hafen, Strand und das neue Westufer mit Hügeln, Kurven, Kreisverkehren, Autobahn, Tunnel, Altstadt, Talheim und Villenhügel
- **Kämpfen ohne Blut:** Schläger, Pistole, Schrotflinte, Gewehr; Waffenladen, Überfälle mit Alarm, Krankenhaus
- **Boote** fahren, schwimmen, Brandung und Fußspuren im Sand
- **Alles aus Version 2:** sechs Jobs, Garage, Tuning, Hund Bruno, Police mit sechs Sternen, Tag, Nacht und Regen

## Bekannte Grenzen

- Auf einem echten iPad wurde das Spiel noch nicht getestet, nur in iPad-Größe mit Touch im Browser
- Spiegelungen der Häuser im Meer gibt es nur auf „Hoch“
- Tauchen, Flughafen und Mehrspieler gibt es nicht

## Verwendete Quellen

- Körper und Gesichter: MakeHuman (CC0), bearbeitet in Blender
- Bewegungen: CMU Graphics Lab Motion Capture Database
- Stimmen: Piper mit den Modellen Thorsten, Kerstin, Eva K, Ramona und Karlsson
- 3D-Technik: three.js

## Selbst bauen

```
npm install
node build.mjs
```

Der Quellcode liegt in `src/`, Bilder und Musik in `assets/`. Heraus kommt wieder `hustle-city.html`.
