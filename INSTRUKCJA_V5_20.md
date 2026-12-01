# Aktualizacja DROP LAB v5.20

## GitHub — wariant małej poprawki
Gdy na GitHubie masz wersję v5.19, wgraj zawartość paczki POPRAWKA bezpośrednio do głównego katalogu repozytorium i nadpisz `portal.html` oraz `portal.mjs`. Zatwierdź zmiany jako commit. Render wdroży najnowszy commit automatycznie, jeżeli automatyczne wdrożenia są włączone.

## GitHub — pełna paczka
Gdy nie masz pewności co do wersji repozytorium, użyj paczki PELNA. Obejmuje kompletny stan projektu, łącznie z poprawką językową. Nie umieszczaj `.env`, sekretów ani kluczy API w publicznym repozytorium.

## Weryfikacja
Po wdrożeniu otwórz stronę DROP LAB. Włącz flagę PL i sprawdź nową sekcję tożsamości marki. Włącz flagę US i sprawdź, czy wracają angielskie hasła. Jeżeli przeglądarka pamięta stare pliki, użyj Ctrl + Shift + R.
