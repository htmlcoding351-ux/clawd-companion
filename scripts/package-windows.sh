#!/usr/bin/env bash
# Cross-build Windows x64 dari Linux: EXE + ZIP portabel + pemasang per pengguna. Butuh mingw-w64, nsis, zip, dan target rust x86_64-pc-windows-gnu.
set -euo pipefail
cd "$(dirname "$0")/.."
npx tauri build --no-bundle --target x86_64-pc-windows-gnu
R=src-tauri/target/x86_64-pc-windows-gnu/release; O=release/windows; rm -rf "$O"; mkdir -p "$O/Clawd Companion"
cp "$R/clawd-companion.exe" "$R/WebView2Loader.dll" LICENSE "$O/Clawd Companion/"
makensis -V2 -DBIN="$PWD/$O/Clawd Companion" -DOUT="$PWD/$O/Clawd-Companion-1.3.1-Setup.exe" installer/setup.nsi
(cd "$O" && zip -qr Clawd-Companion-1.3.1-portable.zip "Clawd Companion")
(cd "$O" && sha256sum ./*.exe ./*.zip | tee SHA256SUMS.txt)
