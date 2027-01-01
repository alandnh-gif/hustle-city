#!/bin/bash
# Baut die Windows-App: bash app/bauen.sh <Arbeitsordner>. Braucht node, curl, unzip, zip und die Pakete resedit, pe-library.
set -e; V=45.8.3; H=$(cd "$(dirname "$0")/.." && pwd); D=${1:-/tmp/rcapp}; mkdir -p "$D/dl"; cd "$D"
[ -f dl/e.zip ] || curl -sL -o dl/e.zip https://github.com/electron/electron/releases/download/v$V/electron-v$V-win32-x64.zip
echo "ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600  dl/e.zip" | sha256sum -c
O="Rustcrown City"; rm -rf "$O" && mkdir "$O" && unzip -q dl/e.zip -d "$O"; rm -f "$O/resources/default_app.asar"; A="$O/resources/app"; mkdir -p "$A"
cp "$H/app/main.js" "$H/app/package.json" "$H/app/icon.ico" "$H/rustcrown-city.html" "$A/"; find "$O/locales" -name '*.pak' ! -name 'de.pak' ! -name 'en-US.pak' -delete
[ -d node_modules/resedit ] || npm i --silent resedit pe-library; cp "$H/app/symbol.mjs" .; node symbol.mjs "$O/electron.exe" "$O/Rustcrown City.exe" "$H/app/icon.ico"; rm "$O/electron.exe"
printf 'Rustcrown City starten: Doppelklick auf "Rustcrown City.exe"\r\n\r\nMeldet sich Windows mit "Der Computer wurde geschuetzt", auf "Weitere Informationen" und dann "Trotzdem ausfuehren" klicken.\r\nDas kommt, weil das Programm nicht kostenpflichtig signiert ist.\r\n\r\nF11: Vollbild   Alt+F4: Beenden\r\n' > "$O/LIES MICH.txt"
rm -f Rustcrown-City-Windows.zip; zip -qr -9 Rustcrown-City-Windows.zip "$O"; ls -la Rustcrown-City-Windows.zip
