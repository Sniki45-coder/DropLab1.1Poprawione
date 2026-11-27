# DROP LAB v5.4 — aktualizacja silnika etapu 07

## Zakres zmian

Zmienia się wyłącznie logika analizy założeń finansowych w `finance_ai.mjs`.
Nie dodawano nowych pól, tabel, sekcji, opisów na stronie ani elementów PDF.
Zachowano schemat raportu finansowego `version: 2` i współpracę Gemini / OpenRouter / Groq.

### Poprawione kontrole

- Miesięczne scenariusze sprzedaży pozostają w tej samej kolejności w miesiącach 1, 6 i 12.
- Suma bazowego wzrostu i mnożnika scenariusza nie może dawać ponad 25% wzrostu miesięcznie.
- `initialUnits` musi być dodatnią liczbą całkowitą; `0` nie działało poprawnie w dotychczasowej formule 12-miesięcznej.
- Wyłapywane są identyczne pozycje kosztów oraz powtarzające się ostrzeżenia i czynności do sprawdzenia.
- Kwoty są zaokrąglane do groszy, a marża jednostkowa jest sprawdzana po zaokrągleniu.
- Systemowa instrukcja modeli mocniej pilnuje budżetu, rozróżnienia kosztów, przepustowości i niepewności założeń.

## Instalacja — bez wymiany całej aplikacji

1. Zatrzymaj lokalny serwer (`Ctrl+C`).
2. Z ZIP-a `DROP_LAB_V5_4_TYLKO_SILNIK_ETAP_07.zip` skopiuj `finance_ai.mjs` do głównego folderu aplikacji, zastępując dotychczasowy.
3. Opcjonalnie skopiuj `TESTY_FINANCE_ENGINE_V54.mjs`, aby samodzielnie uruchomić testy.
4. W terminalu uruchom `node TESTY_FINANCE.mjs` i `node TESTY_FINANCE_ENGINE_V54.mjs`.
5. Uruchom ponownie `node server.mjs`.

Nie zmieniaj `.env`, konfiguracji Supabase ani kluczy API.

**Uwaga:** istniejące ukończone analizy finansowe nie przeliczają się automatycznie. Sprawdź zmianę na nowym projekcie testowym lub w nieukończonym etapie 07.

**Limit testów:** testy automatyczne wykorzystują dane demonstracyjne i symulowane odpowiedzi AI, nie rzeczywiste API; jakość szacunków trzeba ocenić na kilku kompletnych projektach.
