# Lavagna Tattica

App desktop con codice pubblico per disegni tattici sui video delle partite.
**Primissima versione: c'è molto da lavorare.**

## Scarica
Vai in [Releases](https://github.com/Mettiuw87/Lavagna-tattica/releases).

- **Mac (Intel):** apri lo zip, tasto destro sull'app > Apri. Se è bloccata: Preferenze/Impostazioni di Sistema > Privacy e sicurezza > Apri comunque.
- **Windows:** estrai tutto lo zip, avvia "Lavagna Tattica.exe". Se compare SmartScreen: Ulteriori informazioni > Esegui comunque.

L'app non è firmata, per questo compaiono gli avvisi.

## Funzioni
- Cerchio, linea di uomini, freccia, zona, testo, con dimensione regolabile
- Tracking semiautomatico ("Segui l'uomo")
- Pausa sui disegni ed esportazione video con fermo immagine

## Limiti noti
- Il tracking perde il giocatore con incroci e zoom veloci
- I disegni non si salvano alla chiusura
- Windows e Mac con chip Apple non ancora testati

## Build
    npx @electron/packager@18 . "Lavagna Tattica" --platform=darwin --arch=x64 --electron-version=37.10.3 --icon=icon.icns --out=dist

Per Windows: `--platform=win32`.

## Licenza
MIT con Commons Clause: puoi usarla e modificarla, non venderla.
