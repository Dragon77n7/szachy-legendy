@echo off
chcp 65001 >nul
title Szachy: Legendy Planszy - serwer
cd /d "%~dp0"
set PORT=8850
echo.
echo   SZACHY: LEGENDY PLANSZY - uruchamianie...
echo   Gra otworzy sie w przegladarce. Nie zamykaj tego okna podczas gry.
echo.
where node >nul 2>nul
if not errorlevel 1 (
  start "" "http://localhost:%PORT%/"
  node "%~dp0tools\serve.mjs" %PORT%
  goto koniec
)
where python >nul 2>nul
if not errorlevel 1 (
  start "" "http://localhost:%PORT%/"
  python -m http.server %PORT%
  goto koniec
)
where py >nul 2>nul
if not errorlevel 1 (
  start "" "http://localhost:%PORT%/"
  py -m http.server %PORT%
  goto koniec
)
echo   Nie znaleziono Node.js ani Pythona.
echo   Zainstaluj Node.js ze strony https://nodejs.org i uruchom ten plik ponownie.
:koniec
pause
