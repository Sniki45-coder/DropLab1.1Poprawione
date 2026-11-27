# DROP LAB v5.8 — wyłącznie silniki etapów 03 i 04

## Instalacja na działającej aplikacji v5.7

1. Zrób kopię istniejącego folderu projektu.
2. Zatrzymaj lokalny serwer kombinacją `Ctrl+C`.
3. Wypakuj `DROP_LAB_V5_8_TYLKO_SILNIKI_03_04.zip`. Skopiuj dwa pliki `model_ai.mjs` i `product_ai.mjs` do głównego folderu aplikacji, zastępując istniejące.
4. Opcjonalnie skopiuj `TESTY_MODEL.mjs`, `TESTY_MODEL_API.mjs`, `TESTY_PRODUCT.mjs` i `TESTY_MODEL_PRODUCT_ENGINE_V58.mjs`, aby uruchamiać testy zgodne z nowymi kryteriami jakości.
5. Uruchom serwer `node server.mjs`.

Nie podmieniaj ani nie usuwaj `.env`. Nie zmieniaj Supabase ani API keys. Aktualizacja nie przenosi i nie nadpisuje danych użytkowników.

## Etap 03 — Business Model

- Zachowane trzy warianty `minimal`, `standard`, `ambitious` oraz sześć istniejących pól (`revenue`, `pricing`, `costs`, `channels`, `operations`, `resources`).
- Instrukcje dla AI silniej wymagają spójności finansowania, kanałów, dostępnych zasobów, codziennego procesu i wyboru rekomendowanego modelu.
- Walidacja wykrywa warianty kopiujące zbyt wiele elementów operacyjnych, nawet gdy mają inne oznaczenia.
- Bezpieczniejsze odczytywanie opcjonalnych list w danych rynku.

## Etap 04 — Product Development

- Zachowane trzy poziomy `focused`, `balanced`, `extended`, bez zmiany nazw i liczby pól raportu.
- Instrukcje dla AI lepiej rozróżniają rzeczywisty zakres asortymentu, sposób realizacji i warunki rozszerzenia oferty.
- Silnik odrzuca zbyt podobne zakresy produktów, powtórzone korzyści lub zadania, powtórzenia w niewiadomych i zbyt krótkie listy.
- Wykorzystuje zatwierdzony model biznesowy jako ograniczenie zamiast projektować inną firmę.

## Testy

`node TESTY_MODEL_PRODUCT_ENGINE_V58.mjs`

`node TESTY_MODEL.mjs`

`node TESTY_MODEL_API.mjs`

`node TESTY_PRODUCT.mjs`

Pełna regresja: 32/32 zestawy testów `TESTY*.mjs` zaliczone na lokalnych symulacjach API, w tym testy PDF. Nie wykonano płatnych zapytań do zewnętrznych modeli.

**Uwaga:** gdy AI wygeneruje zbyt podobne warianty, walidator zwróci komunikat błędu zamiast zapisać niskiej jakości odpowiedź. Aplikacja zachowa wcześniejszy wynik. Przy testowaniu na prawdziwym modelu warto ocenić częstotliwość odrzucania odpowiedzi; zbyt rygorystyczne kryteria mogą wymagać dostrojenia. Istniejące projekty i wcześniejsze raporty nie zostaną automatycznie przeliczone.
