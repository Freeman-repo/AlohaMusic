# AlohaMusic

A music player for Android and Windows with Yandex Music built in. The Android app is based on [Echo](https://github.com/brahmkshatriya/echo).

**Android:** [AlohaMusic-1.1.0.apk](https://github.com/Freeman-repo/AlohaMusic/raw/main/apk/AlohaMusic-1.1.0.apk) (Android 7 or newer)

**Windows:** [AlohaMusic-PC-Setup-1.0.0.exe](https://github.com/Freeman-repo/AlohaMusic/releases/download/pc-1.0.0/AlohaMusic-PC-Setup-1.0.0.exe) (64-bit Windows 10 or newer, code in [`pc`](pc))

SHA-256:

- APK: `304dc8ecf058b0a63c376f681f2006bd09c5bf8823670ea518b1a777b8ae1d4d`
- Windows installer: `68fa8da731050c3e6252e01c75f43c85da0f8678aaa28c3cc75954f7331fa4f3`

## What it does

- A Yandex tab, search and library, using your own Yandex Music account. What you can play depends on your Yandex plan.
- Other sources through Echo extensions.
- Streaming only for Yandex: there is no download button.

AlohaMusic is an unofficial app. It is not made or approved by Yandex or by the Echo developers, and it can stop working if Yandex changes its service.

## Changes from Echo

- App ID `app.alohamusic.player`, name, icon and colors.
- `yandex/`: the Yandex Music extension, built in. Its alternative song source (FckCensor) and lossless playback were removed.
- The Home tab became the Yandex tab.
- Echo's own GitHub workflows and issue templates were removed.

The full commit history of Echo is kept. AlohaMusic starts after commit `f210820`.

## Build

Needs JDK 17 and the Android SDK (platform 36).

    ./gradlew :yandex:test :app:assembleRelease

The result is unsigned. Sign it with your own key using `zipalign` and `apksigner`.

## Credits and license

- **Echo** by Shivam (brahmkshatriya) and contributors: Unabandon Public License, which is GPL-3.0 plus public source. See [LICENSE.md](LICENSE.md).
- **[Yandex Music extension for Echo](https://github.com/bronenosez1337/echo-yandex-music-extension)** by bronenosez1337, commit `3bcb4f0`: GPL-3.0. See [yandex/LICENSE](yandex/LICENSE).

AlohaMusic is shared under the same terms.
