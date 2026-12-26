# Clawd Companion

Karakter pixel art yang hidup di desktop Windows dan di ponsel Android: berjalan, tidur, ngoding, mengobrol dengan temannya, bermain dengan kursor, dan ngambek kalau didiamkan. Semuanya berjalan offline.

| | |
|---|---|
| Karakter bawaan | Clawd, Byte, Pixel, Buggy, Nova, Terminal (bisa ditambah, diubah, dihapus) |
| Ekspresi / animasi | 136 / 163, bisa digabung bebas |
| Kegiatan bersama | 20 sosial + 9 coding kolaboratif |
| Suara | 77 SFX yang disintesis sendiri |
| Kepribadian | 15 |

## Memakai

Unduh dari halaman [Releases](https://github.com/htmlcoding351-ux/clawd-companion/releases).

**Windows 10/11 x64.** Jalankan pemasang (tanpa hak admin) atau ekstrak ZIP portabel dan buka `clawd-companion.exe`; `WebView2Loader.dll` harus tetap di folder yang sama. Perlu Microsoft Edge WebView2 Runtime, yang sudah ada di Windows 11. EXE belum ditandatangani, jadi SmartScreen bisa menampilkan peringatan.

- Klik: menyapa. Seret: mengangkat. Klik kanan: menu. Klik dua kali atau klik ikon tray: pengaturan.
- Di luar badan karakter, klik selalu diteruskan ke aplikasi di belakangnya.

**Android 8.0+.** Pasang APK, izinkan pemasangan dari sumber ini. Ketuk, geser, dan tekan lama karakter. Tombol **Keluarkan** membuat sampai 3 karakter berjalan di atas aplikasi lain; Android akan meminta izin khusus untuk itu. Perlu Android System WebView versi 105 atau lebih baru.

## Claude Code dan AI (opsional, mati secara bawaan)

- **Claude Code (Windows):** Coding Mode menyediakan konfigurasi [hook resmi](https://code.claude.com/docs/en/hooks) untuk kamu salin sendiri ke `settings.json`. Hook hanya menulis nama status, misalnya `testing`; isi percakapan dan kode diabaikan.
- **Claude Chat:** tidak ada cara resmi untuk membaca statusnya, jadi status dipilih manual.
- **Kenali saat Claude dibuka:** di Windows, nama program di depan diperiksa, dan untuk browser juga judul jendelanya (bisa memuat nama obrolan; hanya dicocokkan, tidak disimpan atau dikirim). Di Android, aplikasi Claude dikenali lewat izin Akses penggunaan saat karakter melayang menyala. Claude di browser HP tidak bisa dikenali.
- **Obrolan AI:** dengan API key milikmu, nama, kepribadian, peran, dan keakraban dua karakter dikirim ke Claude API. Kunci disimpan lokal tanpa enkripsi.

## Kabar ponsel (Android)

Ada di Menu > Settings, bekerja selama aplikasi terbuka atau karakter dikeluarkan.

- **Baterai:** persentase dan pengingat mengecas. Tidak perlu izin tambahan.
- **WhatsApp (hanya build khusus, lihat BUILD_ANDROID.md; bawaan mati):** perlu izin Akses notifikasi. Hanya jumlah chat WhatsApp dan WhatsApp Business yang dipakai. Isi pesan tidak dibaca. Nama pengirim hanya dibaca bila "Sebut nama pengirim" dinyalakan, dan tidak pernah muncul di layar kunci. Tidak ada yang disimpan atau dikirim.
- **Layar kunci (bawaan mati):** halaman karakter tampil di atas layar kunci bawaan. Membuka HP tetap lewat PIN, pola, atau sidik jari sistem. Tombol kembali menampilkan layar kunci biasa.

## Privasi

Tidak membaca keyboard, tidak merekam layar, tidak menggerakkan kursor, tidak membuka file pribadi, tanpa telemetri, tanpa iklan. Posisi kursor hanya dibaca. Untuk mengenali aplikasi layar penuh, yang diperiksa hanya ukuran dan jenis jendela depan. Judul jendela browser hanya dibaca bila kamu menyalakan "Kenali saat Claude dibuka".

## Mengembangkan

```sh
npm ci
npm run dev          # http://localhost:1420, juga /overlay.html dan /panel.html
npm test             # unit + simulasi engine
npm run build && npm run test:e2e   # integrasi di Chromium (perlu Playwright)
cargo test --manifest-path src-tauri/Cargo.toml --lib
npm run assets       # ekspor ulang aset PNG/WAV dari definisi sumber
```

Lihat [ARCHITECTURE.md](ARCHITECTURE.md), [BUILD_WINDOWS.md](BUILD_WINDOWS.md), [BUILD_ANDROID.md](BUILD_ANDROID.md), [CHANGELOG.md](CHANGELOG.md).

## Status pengujian 1.3.1

| Bagian | Hasil |
|---|---|
| Engine, data, simulasi perilaku | 89 tes lulus |
| Antarmuka lengkap di Chromium | 23 tes lulus, 60 FPS aktif dan 15 FPS saat tidur |
| Shell Rust | 10 tes lulus; overlay, seret, panel, dan hook dicoba di Linux |
| Pemasang dan hook Windows | Dicoba di Wine (pasang, hook, copot) |
| Deteksi Claude di Windows | Dicoba di Wine dengan jendela tiruan; belum dengan Claude asli |
| Deteksi aplikasi Claude di Android | Tes unit saja; **belum dicoba di perangkat** |
| Tampilan overlay di Windows | **Belum diuji.** WebView2 crash di Wine, begitu juga aplikasi Tauri kosong |
| APK | 8 tes unit lulus, lint tanpa error; versi 1.0.0 terpasang dan terbuka di emulator Android 14 dan 15 |
| Kabar ponsel di Android | Pengingat baterai, penghitung chat (dengan aplikasi tiruan), dan tampil di atas layar kunci dicoba di emulator Android 14; belum di HP asli dan belum dengan WhatsApp asli |
| Tampilan di Android | **Belum diuji.** WebView crash di emulator tanpa akselerasi, begitu juga halaman HTML sederhana |
| GitHub Actions | Semua tes dan build EXE serta APK berhasil (Windows, Ubuntu) |

Proyek independen, tidak berafiliasi dengan Anthropic. Nama dan bentuk karakter utamanya mirip dengan maskot Claude Code; ganti dulu atau minta izin sebelum menyebarkannya ke publik.
