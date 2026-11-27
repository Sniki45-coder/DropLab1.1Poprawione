# DROP LAB v5.13 — Financial Reliability

Baza: v5.12.1. Poprawki dotyczą wyłącznie logiki analiz i treści generatora PDF. Bez zmian kont, Supabase, kredytów i wyglądu raportu.

## Instalacja (zalecana poprawka)
1. Zatrzymaj lokalny serwer: Ctrl+C.
2. Zrób kopię folderu DROP LAB i nie usuwaj zapisanych projektów ani danych przeglądarki.
3. Z archiwum POPRAWKA podmień w katalogu aplikacji: `finance_ai.mjs`, `index.html`, `integrity_engine.mjs`, `comparative_ai.mjs`, `report_print.mjs`.
4. Pozostaw swój `.env` bez zmian. Uruchom `node server.mjs`, następnie Ctrl+F5 w przeglądarce.
5. Nowe obliczenia są wykonywane przy następnym generowaniu analizy. Już zapisane raporty nie zostaną zmienione i nie należy ich regenerować tylko dla testu aktualizacji.

## Zmiany
- Opcjonalna sezonowość odrębna dla każdego strumienia przychodów (12 współczynników miesięcy prognozy). Bez potwierdzonego miesiąca rozpoczęcia rozkład jest HIPOTEZĄ, a nie rzeczywistym kalendarzem sprzedaży.
- Dodatkowe kontrole kosztów zatrudnienia: nie traktuj pensji netto jako całkowitego kosztu pracodawcy. Umowa, obciążenia i kwota wymagają potwierdzenia.
- Opcjonalna rezerwa gwarancyjna na jednostkę, nie może występować jednocześnie jako część zwykłego unitCost.
- Opcjonalny magazyn początkowy: zakup zapasu wykazany w startup jest odejmowany z gotówki na początku; w kolejnych miesiącach cashflow uwzględnia płatności za uzupełnianie zapasów, a wynik operacyjny koszt zużytego towaru. Nazwy źródeł sprzedaży powiązanych z magazynem muszą odpowiadać tym w streams.
- Reality Check: sama prognozowana strata we wczesnym okresie to ryzyko, a nie sprzeczność. Zapisane faktycznie wykluczające się deklaracje pozostają do audytu.
- PDF: usunięto sztywne odniesienie do kawiarni w ogólnym opisie rentowności; wyświetlanie daty i trybów opracowania w formie przyjaznej użytkownikowi oraz ograniczone tłumaczenie nazw wewnętrznych na zwykły język. Zachowano układ rozdziałów.

## Co jest nadal uproszczeniem
Wszystkie kwoty i współczynniki sezonowe generowane przez AI są szacunkami. Model nie oblicza podatków i pełnych kosztów prawnych, nie śledzi terminów należności, rat, VAT ani kosztów finansowania. Symulacja magazynu zakłada płatność w miesiącu zakupu uzupełniającego. Nie uwzględnia historycznych danych sprzedaży, jeśli nie zostały dostarczone. To nie jest kompletna księgowość.

## Testy
Nowe testy: `node TESTY_V513_FINANCIAL_RELIABILITY.mjs` (14 przypadków). Regresja v5.12, v5.11, v5.9, finansów v5.4, platformy, modelu trzech AI, pobierania PDF i paginacji zaliczona. Testy API były symulowane / lokalne, bez płatnych zapytań do Gemini, OpenRouter, Groq i Tavily.
