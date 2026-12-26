# Build Android

Perlu Node 22+, JDK 17 atau 21, dan Android SDK (platform 35, build-tools 35).

```sh
npm ci && npm run build && npm run android:sync
cd android
echo "sdk.dir=/lokasi/android-sdk" > local.properties   # atau set ANDROID_HOME
./gradlew testReleaseUnitTest lintRelease assembleRelease
```

Hasil: `android/app/build/outputs/apk/release/app-release.apk`. minSdk 26, targetSdk 35. Setelah mengubah kode web, ulangi `npm run build && npm run android:sync`.

## Kunci rilis

Tanpa pengaturan tambahan, APK ditandatangani dengan **kunci debug** komputer yang membangunnya: cukup untuk dipakai sendiri, tidak untuk Play Store, dan APK dari komputer lain tidak bisa menimpanya. Untuk rilis:

```sh
keytool -genkeypair -v -keystore clawd.jks -alias clawd -keyalg RSA -keysize 4096 -validity 10000
export CLAWD_KEYSTORE=$PWD/clawd.jks CLAWD_KEYSTORE_PASSWORD=... CLAWD_KEY_ALIAS=clawd CLAWD_KEY_PASSWORD=...
```

Di GitHub Actions, isi secrets `CLAWD_KEYSTORE_BASE64`, `CLAWD_KEYSTORE_PASSWORD`, `CLAWD_KEY_ALIAS`, `CLAWD_KEY_PASSWORD`. Simpan kuncinya baik-baik dan jangan di-commit. Setelah keempatnya terisi, versi baru di `main` (nomor di `package.json`) otomatis terbit di halaman Releases.

## Izin

| Izin | Dipakai untuk |
|---|---|
| SYSTEM_ALERT_WINDOW | Karakter melayang, diberikan manual oleh pengguna |
| FOREGROUND_SERVICE, FOREGROUND_SERVICE_SPECIAL_USE, POST_NOTIFICATIONS | Notifikasi karakter melayang dengan tombol Matikan |
| PACKAGE_USAGE_STATS | Opsional, mengenali aplikasi Claude; diberikan manual oleh pengguna |
| INTERNET | Hanya obrolan AI opsional |

## Build dengan kabar WhatsApp

`gradle -Pwa assembleRelease` menambahkan `WaListener` dan izin Akses notifikasi. Play Protect memblokir APK seperti ini bila dipasang dari browser, chat, atau pengelola file, jadi build ini hanya untuk pengembangan lewat `adb install`.
