# DROP LAB v5.8.5 — widoczne komunikaty błędów

- Usunięto rozmycie (`backdrop-filter: blur`) z podsumowania IDEA DISCOVERY, ekranu ukończenia raportu i warstwy oczekiwania.
- Powiadomienia zyskały `z-index: 10000`, przez co są nad ekranem zakończenia i innymi warstwami.
- Powiadomienia o błędach są wyraźniejsze, mieszczą dłuższy tekst i nie znikają przez 12 sekund (zamiast 3,4 sekundy).
- Błąd pobierania PDF jest również widoczny wewnątrz ekranu zakończenia, z kontrastowym tłem.

## Instalacja (poprawka)
1. Zatrzymaj serwer `Ctrl+C`.
2. Zrób kopię bieżącego `index.html`.
3. Podmień wyłącznie `index.html` z paczki poprawkowej.
4. Uruchom `node server.mjs` i odśwież stronę przez `Ctrl+F5`.

Nie trzeba modyfikować `.env`, Supabase, kredytów ani projektów. Poprawka bazuje na v5.8.4.
