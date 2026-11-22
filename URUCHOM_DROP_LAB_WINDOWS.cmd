@echo off
chcp 65001 > nul
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Brak Node.js. Zainstaluj Node.js w wersji 22 lub nowszej.
  pause
  exit /b 1
)
echo.
echo ==============================
echo DROP LAB - WERSJA TESTOWA (lokalnie)
 echo ==============================
echo.
echo Otworz w przegladarce: http://127.0.0.1:8765
echo Jesli chcesz podlaczyc model AI, skonfiguruj plik .env.
echo Lokalny start. Wersja publiczna dziala po wdrozeniu na Render.
echo Do bezposredniego pobierania PDF zalecamy Node.js 22+ i Microsoft Edge.
echo Zamkniecie okna zatrzyma serwer.
echo.
node server.mjs
pause
