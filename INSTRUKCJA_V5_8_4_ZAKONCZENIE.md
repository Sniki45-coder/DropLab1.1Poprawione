# DROP LAB v5.8.4 — projekt końcowy i powrót do projektów

Poprawki bazują na pełnej wersji **v5.8.3** (z działającym `snapshot_recovery.mjs` w `server.mjs`).

## Zmiany

- Po ukończeniu 11 etapów **nie trzeba pobierać PDF**, aby przejść do następnego projektu.
- Przyciskiem **+ Nowy projekt · 1 kredyt** tworzysz nowy projekt bezpośrednio na swoim koncie. System pobiera 1 kredyt tylko za pomyślne utworzenie projektu; dotychczasowy biznesplan pozostaje zapisany.
- Przycisk **← Moje projekty** przenosi do zapisanych biznesplanów, bez zużywania kredytu.
- Przed opuszczeniem projektu aplikacja potwierdza w Supabase, że zakończony raport został zapisany i finalizowany. Przy braku potwierdzenia nie przenosi użytkownika ani nie tworzy nowego projektu.
- W trybie lokalnym bez konta nie ma listy projektów. Można rozpocząć nowy bez pobierania PDF, ale aplikacja wymaga ponownego kliknięcia i ostrzega, że lokalny zapis zostanie zastąpiony.
- `server.mjs` zawiera naprawę statycznego udostępniania `/snapshot_recovery.mjs` z v5.8.3.

## Instalacja (zalecana poprawka)

1. Zrób kopię obecnego folderu projektu. **Nie usuwaj `.env` ani danych przeglądarki.**
2. Zatrzymaj serwer `Ctrl+C`.
3. Z paczki poprawkowej podmień `index.html`, `cloud_bridge.mjs`, `server.mjs` i upewnij się, że masz `snapshot_recovery.mjs`.
4. Uruchom `node server.mjs`, otwórz swój projekt.
5. Ukończony projekt możesz opuścić przez `← Moje projekty` lub rozpocząć nowy przez `+ Nowy projekt · 1 kredyt`.

Nie trzeba modyfikować `.env`, kluczy API, tabel ani polityk Supabase. Aktualizacja nie zmienia silników AI ani układu PDF.

## Uwaga

Bez połączenia z Twoją prawdziwą bazą Supabase mogłem przetestować żądania i logikę, ale nie rzeczywisty zapis na Twoim koncie. Jeśli kredyt się skończy, aplikacja pokaże błąd i zachowa ukończony raport. 
