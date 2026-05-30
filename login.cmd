@echo off
set "PATH=C:\Program Files\nodejs\;%PATH%"
cd /d "%~dp0"
echo.
echo Firebase login (no localhost) — use this if the browser shows "Unable to connect".
echo.
npx firebase login --no-localhost
