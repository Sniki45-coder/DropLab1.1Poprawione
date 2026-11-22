DROP LAB — WERSJA TESTOWA ONLINE
================================

Ta paczka zawiera DZIAŁAJĄCĄ aplikację testową i konfigurację darmowego Render.
To nie jest automatyczne wdrożenie — musisz umieścić pliki na GitHubie i połączyć repozytorium z Render.

NAJPIERW OTWÓRZ: INSTRUKCJA_HOSTING_RENDER.txt

Zmiany: bez automatycznego uzupełniania, bez generatora obrazów,
branding obejmuje nazwę, logo, hasło, wartości i kolory,
na końcu przycisk Utwórz nowy projekt.

WERSJA ONLINE: ustaw sekrety GEMINI_API_KEY oraz DROP_LAB_ACCESS_CODE
w panelu Render. Login do strony to 'tester'.

WERSJA LOKALNA: skopiuj .env.example do .env, podaj klucz,
uruchom URUCHOM_DROP_LAB_WINDOWS.cmd. Wersja lokalna pozwala
nadal generować bezpośredni PDF, jeśli na Windowsie jest Edge/Chrome.

Projekty zapisują się w przeglądarce każdego użytkownika.
Nowy projekt usuwa stary lokalny zapis. Do zachowania użyj Eksport JSON.

AKTUALIZACJA TEST v1.1: W konfiguracji Render włączono Tavily i dodano
TAVILY_API_KEY jako wymagany sekret przy włączonej analizie rynku.
Aby wyłączyć Tavily, ustaw DROP_LAB_MARKET_SEARCH=0.
