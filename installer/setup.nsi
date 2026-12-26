; Pemasang per pengguna (tanpa hak administrator) untuk hasil cross-build mingw. CI memakai pemasang NSIS bawaan Tauri.
; makensis -DBIN=<folder exe+dll> -DOUT=<file> installer/setup.nsi
Target amd64-unicode
!include MUI2.nsh
!include LogicLib.nsh
!define ID "ClawdCompanion"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${ID}"
!define WV "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
Name "Clawd Companion"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Clawd Companion"
InstallDirRegKey HKCU "Software\${ID}" "Dir"
SetCompressor /SOLID lzma
!define MUI_ICON "..\src-tauri\icons\icon.ico"
!define MUI_UNICON "..\src-tauri\icons\icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\clawd-companion.exe"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Indonesian"
!insertmacro MUI_LANGUAGE "English"
Section
  SetOutPath "$INSTDIR"
  ClearErrors
  File "${BIN}\clawd-companion.exe"
  File "${BIN}\WebView2Loader.dll"
  ${If} ${Errors}
    MessageBox MB_ICONSTOP "Clawd Companion masih berjalan. Keluar dulu lewat ikon di system tray, lalu ulangi." /SD IDOK
    Abort
  ${EndIf}
  WriteUninstaller "$INSTDIR\uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Clawd Companion.lnk" "$INSTDIR\clawd-companion.exe"
  WriteRegStr HKCU "Software\${ID}" "Dir" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "Clawd Companion"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "1.3.0"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\clawd-companion.exe"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  ReadRegStr $0 HKLM "SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ReadRegStr $1 HKCU "${WV}" "pv"
  ${If} "$0$1" == ""
    MessageBox MB_ICONINFORMATION "Microsoft Edge WebView2 Runtime belum terpasang. Windows 11 sudah memilikinya; di Windows 10 unduh 'Evergreen Bootstrapper' dari situs resmi Microsoft." /SD IDOK
  ${EndIf}
SectionEnd
Section "Uninstall"
  Delete "$INSTDIR\clawd-companion.exe"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\Clawd Companion.lnk"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\${ID}"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Hapus juga karakter dan pengaturan yang tersimpan?" /SD IDNO IDNO keep
    RMDir /r "$APPDATA\app.clawdcompanion.desktop"
    RMDir /r "$LOCALAPPDATA\app.clawdcompanion.desktop"
  keep:
SectionEnd
