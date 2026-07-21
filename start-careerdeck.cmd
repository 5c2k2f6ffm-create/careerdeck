@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-careerdeck.ps1"
if errorlevel 1 (
  echo.
  echo CareerDeck failed to start. Please copy the error above.
  pause
  exit /b %errorlevel%
)
echo.
echo CareerDeck server stopped.
pause
