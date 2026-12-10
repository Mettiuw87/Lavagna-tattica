# Lavagna Tattica

App desktop per disegni tattici sui video delle partite.

## Funzioni
- Cerchio, linea di uomini, freccia, zona, testo
- Tracking semiautomatico ("Segui l'uomo")
- Pausa sui disegni ed esportazione con fermo immagine

## Build (macOS Intel)
    npx @electron/packager@18 . "Lavagna Tattica" --platform=darwin --arch=x64 --electron-version=37.10.3 --icon=icon.icns --out=dist

Electron 37.10.3 è la versione usata per macOS Monterey.
