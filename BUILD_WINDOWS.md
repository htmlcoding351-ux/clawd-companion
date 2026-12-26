# Build Windows

## Di Windows (disarankan)

Perlu Node 22+, Rust stable (MSVC), dan Visual Studio Build Tools (Desktop C++).

```powershell
npm ci
npx tauri build
```

Hasil: `src-tauri\target\release\clawd-companion.exe` (satu file) dan pemasang NSIS per pengguna di `src-tauri\target\release\bundle\nsis\`.

## GitHub Actions

`.github/workflows/build.yml` menjalankan semua tes lalu mengunggah EXE dan pemasang sebagai artifact `clawd-companion-windows`. Unggah repo ke GitHub, buka tab Actions, jalankan **Build**.

## Dari Linux

```sh
sudo apt install mingw-w64 nsis zip
rustup target add x86_64-pc-windows-gnu
npm ci && scripts/package-windows.sh
```

Hasil di `release/windows/`. Bedanya: versi mingw membutuhkan `WebView2Loader.dll` di samping EXE, jadi keduanya selalu dikemas bersama.

## Data

`%APPDATA%\app.clawdcompanion.desktop\`: `config.json`, `runtime.json`, `ai.json` (hanya bila API key disimpan), `claude-status.json` (hanya bila hook dipakai).

## Tanda tangan

EXE tidak ditandatangani. Untuk distribusi publik, pakai sertifikat code signing dan isi `bundle.windows` di `src-tauri/tauri.conf.json`.
