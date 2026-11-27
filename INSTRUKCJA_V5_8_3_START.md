# DROP LAB v5.8.3 — naprawa otwierania projektów

## Przyczyna

W `cloud_bridge.mjs` (v5.8.2) znajduje się import `./snapshot_recovery.mjs`. Plik był obecny w ZIP, ale `server.mjs` nie dopuszczał GET `/snapshot_recovery.mjs` (HTTP 404). Przeglądarka przerywała import `cloud_bridge.mjs` i wyświetlała `Failed to fetch dynamically imported module`.

## Instalacja — bez zmian danych

1. Nie usuwaj projektu i nie czyść danych przeglądarki.
2. Zatrzymaj lokalny serwer (`Ctrl+C`).
3. W folderze DROP LAB, gdzie znajduje się `server.mjs`, podmień **tylko plik `server.mjs`** z tego ZIP-a. Upewnij się, że obok niego znajdują się `cloud_bridge.mjs` i `snapshot_recovery.mjs` z poprawki v5.8.2.
4. Uruchom `node server.mjs` i odśwież stronę projektu (np. `Ctrl+F5`).
5. W razie kolejnego błędu sprawdź w przeglądarce adres `http://localhost:8765/snapshot_recovery.mjs`: powinien zwrócić kod JavaScript, a nie JSON `Nie znaleziono`.

## Co się zmieniło

Jedna pozycja w liście dozwolonych plików statycznych w `server.mjs`: `/snapshot_recovery.mjs`.

Nie zmienia się logika AI, dane kont, Supabase, ceny, kredyty ani zapisane projekty. Uruchomiono testy ładowania modułów na lokalnym serwerze (bez połączenia z kontem użytkownika).
