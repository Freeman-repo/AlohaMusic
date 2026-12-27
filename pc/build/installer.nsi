; Installs AlohaMusic for the current user only. No administrator rights needed.
Unicode true
!include MUI2.nsh
Name "AlohaMusic"
OutFile "..\dist\AlohaMusic-PC-Setup-${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\AlohaMusic PC"
RequestExecutionLevel user
SetCompressor /SOLID lzma
; A larger dictionary keeps the installer under the 100 MB file limit on GitHub.
SetCompressorDictSize 128
BrandingText "AlohaMusic ${VERSION}"
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\AlohaMusic.exe"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AlohaMusicPC"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "AlohaMusic"
VIAddVersionKey "FileDescription" "AlohaMusic installer"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "GPL-3.0"
Section
  ExpandEnvStrings $0 "%USERNAME%"
  nsExec::Exec 'taskkill /F /IM AlohaMusic.exe /FI "USERNAME eq $0"'
  Pop $1
  Sleep 800
  RMDir /r "$LOCALAPPDATA\Programs\AlohaMusic PC"
  SetOutPath "$INSTDIR"
  File /r "..\dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Uninstall AlohaMusic.exe"
  CreateShortCut "$DESKTOP\AlohaMusic.lnk" "$INSTDIR\AlohaMusic.exe"
  CreateShortCut "$SMPROGRAMS\AlohaMusic.lnk" "$INSTDIR\AlohaMusic.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "AlohaMusic"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\AlohaMusic.exe"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall AlohaMusic.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  ExpandEnvStrings $0 "%USERNAME%"
  nsExec::Exec 'taskkill /F /IM AlohaMusic.exe /FI "USERNAME eq $0"'
  Pop $1
  Sleep 800
  Delete "$DESKTOP\AlohaMusic.lnk"
  Delete "$SMPROGRAMS\AlohaMusic.lnk"
  ; Fixed path on purpose: only this folder is ever removed.
  RMDir /r "$LOCALAPPDATA\Programs\AlohaMusic PC"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
