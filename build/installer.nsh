# Versions up to 0.6.0 ran as Grim.exe. If launch at login is on, point it at the current exe now,
# since the app only refreshes it when it next opens.
!macro customInstall
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_ID}"
  ${if} $0 != ""
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_ID}" '"$appExe"'
  ${endIf}
!macroend
