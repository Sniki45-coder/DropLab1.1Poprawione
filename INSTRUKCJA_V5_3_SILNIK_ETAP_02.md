# DROP LAB v5.3 — poprawa samego silnika Market Intelligence

Zakres poprawki: **wyłącznie etap 02 (Market Intelligence)**.

## Co się zmienia
- Instrukcje generowania odpowiedzi Gemini: bardziej konkretna analiza branżowa, zgodna z potwierdzonymi danymi klienta i zasięgiem rynku.
- Rozróżnienie ustaleń z wyszukiwarki od hipotez. Bez wymyślania statystyk, cen i nazw firm.
- Weryfikacja jakości odpowiedzi: kontrola powtórzonych punktów i twardych statystyk procentowych rynku bez źródeł.
- Wyszukiwanie Tavily nie zakłada Polski, kiedy użytkownik nie podał kraju. Nadal maksymalnie dwa zapytania na analizę.

## Co pozostaje bez zmian
- 11 etapów, wszystkie ich nazwy i kolejność.
- Zawartość strukturalna Market Intelligence: research, customer, opportunity, SWOT, limitations.
- Interfejs, wygląd raportu, tabele, PDF, konta, kredyty, Supabase, Stripe i logowanie.
- Zapisane wcześniej projekty i API.

## Instalacja (lokalna aplikacja)
1. Zatrzymaj serwer (`Ctrl+C`).
2. Zrób kopię obecnych plików `market_ai.mjs` i `tavily_search.mjs`.
3. Podmień je na pliki z paczki poprawkowej, w katalogu obok `server.mjs`.
4. Uruchom ponownie `node server.mjs`.
5. W nowym projekcie przetestuj etap 02 z włączonym Tavily i sprawdź, czy informacje są potwierdzone w źródłach.

Zmiany nie wymagają edycji `.env`, nowej bazy ani dodatkowych kredytów. Przeprowadzane testy korzystały z symulowanych odpowiedzi API; **prawdziwą jakość analizy trzeba sprawdzić na co najmniej kilku raportach z działającym API**.
