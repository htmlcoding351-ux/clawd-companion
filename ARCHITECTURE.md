# Arsitektur

Satu engine TypeScript tanpa DOM, tiga kulit tipis.

```
src/core/     character  animation  expression  behavior  physics  cursor
              social  conversation  audio  coding  persistence      (murni, diuji di Node)
src/stage/    kanvas per karakter, balon, pointer, WebAudio, ruang virtual
src/app/      Host (merangkai semuanya), protokol panel <-> engine, obrolan AI opsional
src/ui/       panel 13 menu, Animation Preview Panel, menu klik kanan
src/platform/ antarmuka Windows / Android / web + bus pesan
src-tauri/    kulit Windows (Rust, Tauri 2)      android/  kulit Android (Kotlin)
```

## Kenapa pilihan ini

| Pilihan | Alasan |
|---|---|
| Engine bersama di TypeScript | 163 animasi dan aturan perilaku cukup ditulis dan diuji sekali. |
| Tauri 2, bukan Electron | EXE sekitar 4 MB, memakai WebView2 yang sudah ada di Windows. |
| Kotlin + WebView, bukan Compose | Compose berarti menulis ulang engine dan renderer. APK sekitar 0,3 MB. |
| JSON, bukan SQLite | Datanya beberapa KB: konfigurasi, hubungan, API key. Ditulis atomik dan selalu divalidasi. |
| Pose prosedural + sprite kecil | Animasi adalah data (kanal badan, tangan, kaki, properti), jadi ekspresi apa pun bisa digabung tanpa ratusan PNG. `assets/` hanyalah hasil ekspor. |

## Alur satu frame

1. `Stage` menentukan FPS (60/30/15, turun saat tidur, berhenti saat dijeda) dan memanggil `Engine.tick(dt)`.
2. Engine menjalankan fisika, langkah tugas aktif tiap aktor, lalu sosial, kursor, ngambek, coding, dan perilaku spontan.
3. Tugas baru masuk lewat prioritas: spontan 10 < ngambek 30 < kursor 40 < adegan 50 < coding 60 < pengguna 80 < jatuh 90 < seret 100.
4. `renderCompanion` menggambar bayangan, properti belakang, kaki, badan, mata, mulut, aksesori, tangan, properti, efek ke buffer 136x124. Sprite digambar 30x/detik, posisi mengikuti FPS penuh.
5. SFX dipicu saat animasi melewati titik waktu tertentu, lalu disaring `SfxGate` (cooldown, jatah per menit, Quiet Mode).

## Windows

Satu jendela transparan menutupi seluruh desktop virtual, sehingga karakter bisa menyeberang monitor. Rust membaca posisi kursor (60 Hz, 20 Hz saat diam) dan mengirimnya ke overlay; overlay menentukan apakah kursor di atas karakter dan mengubah mode tembus klik. Jendela tidak pernah mengambil fokus. Panel adalah jendela biasa yang dibuat saat dibutuhkan; keduanya bicara lewat event Tauri. Panel menulis `config`, engine menulis `runtime`, jadi tidak saling menimpa.

`clawd-companion.exe --hook <status>` menulis satu file status lalu keluar, tanpa membuka jendela. Aplikasi membaca file itu hanya jika integrasi dinyalakan.

## Android

`MainActivity` memuat `index.html` dari dalam APK lewat `WebViewAssetLoader`; navigasi keluar ditolak. `OverlayService` membuat satu jendela kecil per karakter (paling banyak 3) yang memuat `pet.html?i=N` dan digeser `WindowManager`. Jendela 0 menjalankan engine dan mengirim pose lewat `BroadcastChannel`; jendela lain hanya menggambar dan meneruskan sentuhan. Satu jendela layar penuh tidak dipakai karena Android memblokir sentuhan yang menembusnya. Overlay hanya membaca data, dan berhenti saat layar mati atau aplikasi dibuka.

## Menambah isi

- Ekspresi: satu baris di `src/core/expression/expressions.ts`.
- Animasi: satu panggilan `A(...)` di `src/core/animation/animations.ts`.
- Kegiatan: `src/core/social/scenes.ts`. Dialog: `src/core/conversation/dialogues.ts`.

Tes menolak id ganda, rujukan yang tidak ada, animasi yang tidak pernah dipakai, dan gambar yang identik.

## Kabar ponsel (Android)

`Phone` (Kotlin) menampung baterai dan jumlah chat di memori. Halaman yang sedang tampil (ruang, karakter melayang, atau layar kunci) dipanggil lewat `__clawdPhone` lalu mengambil data dengan `Native.phone()`; kejadian dihapus setelah diambil supaya tidak diulang oleh jendela lain. `WaListener` membuang semua notifikasi selain WhatsApp sebelum menyentuh isinya. `LockActivity` dibuka `OverlayService` saat layar mati, memakai `setShowWhenLocked`, dan membuka kunci hanya lewat `requestDismissKeyguard`. Overlay biasa tidak bisa tampil di atas layar kunci, jadi activity dipakai.
