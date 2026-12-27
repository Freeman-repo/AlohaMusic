# AlohaMusic for PC

A Windows desktop player for your own Yandex Music account. Unofficial, not connected with Yandex.

**Install:** download and run [AlohaMusic-PC-Setup-1.0.0.exe](https://github.com/Freeman-repo/AlohaMusic/releases/download/pc-1.0.0/AlohaMusic-PC-Setup-1.0.0.exe). It installs for your Windows user only, with a desktop and a Start menu shortcut.

Windows may show "Windows protected your PC", because the app has no paid code-signing certificate. Choose *More info*, then *Run anyway*.

Your sign-in is stored only on this computer, encrypted by Windows. Remove the app in Windows Settings > Apps.

Shortcuts: Space play/pause, Ctrl+Left/Right previous/next, Ctrl+F search, Alt+Left back. Media keys work too.

## Build

    npm install
    npm test
    npm run e2e          # drives the app against a stand-in server
    npm run dist         # makes dist/win-unpacked
    cd build && makensis -DVERSION=1.0.0 installer.nsi

## Credits and license

GPL-3.0. The Yandex part is a JavaScript port of
[bronenosez1337/echo-yandex-music-extension](https://github.com/bronenosez1337/echo-yandex-music-extension) (GPL-3.0).
AlohaMusic for Android is built from [Echo](https://github.com/brahmkshatriya/echo). Built with Electron.
