# DROP LAB v5.11 — Integrity Engine

## Zakres zmian

Aktualizacja silników, bez zmian interfejsu, schematu Supabase, liczby etapów i struktury PDF.

1. `integrity_engine.mjs` (nowy) — odtwarza z ZAPISANYCH odpowiedzi klienta rejestr decyzji z oznaczeniem źródła. Nie uznaje sugestii modeli za potwierdzone fakty. Przechowuje też osobno oszacowaną cenę i jednostkę sprzedaży.
2. `comparative_ai.mjs` — przekazuje rejestr do Gemini/OpenRouter i waliduje kandydatów przed wyborem przez Groq / Gemini. Odróżnia propozycję od zatwierdzonej decyzji.
3. `server.mjs` — przekazuje rejestr także do etapów 02–08; wykonuje diagnostyczny audyt przed eksportem PDF; udostępnia `POST /api/integrity/audit` (nie modyfikuje zapisów i nie uruchamia AI).
4. `market_ai.mjs` — nie uznaje ceny konkretnej firmy za potwierdzoną tylko dlatego, że taka kwota widnieje w źródle INNEGO konkurenta.
5. `tavily_search.mjs` — nadal domyślnie 2 wyszukiwania na analizę. Opcjonalnie można świadomie zwiększyć ich liczbę do 3 lub 4, aby sprawdzać także dane o popycie i kosztach dostawców.

## Instalacja — bezpieczna podmiana

1. Zatrzymaj `node server.mjs` (`Ctrl+C`).
2. Zrób kopię istniejącego folderu projektu oraz NIE USUWAJ danych przeglądarki.
3. Z paczki poprawkowej podmień cztery pliki: `server.mjs`, `comparative_ai.mjs`, `market_ai.mjs`, `tavily_search.mjs`.
4. Dodaj nowy plik `integrity_engine.mjs` **do tego samego katalogu**. Bez niego serwer się nie uruchomi.
5. Uruchom `node server.mjs`.
6. Opcjonalny test: `node TESTY_V511_INTEGRITY.mjs`.

Zachowaj dotychczasowy `.env`, klucze API i Supabase. Aktualizacja nie wymaga migracji SQL. Testy nie wykonują płatnych zapytań.

## Opcjonalny, płatny research

Nowa zmienna `.env`:

`DROP_LAB_TAVILY_SEARCHES_PER_ANALYSIS=2`

Domyślnie `2`. Wartość `3` lub `4` zwiększa liczbę zapytań do Tavily, co może zwiększać koszty. Nie zwiększaj parametru bez sprawdzenia limitu konta Tavily i `DROP_LAB_TAVILY_MAX_SEARCHES`.

## Testy wewnętrzne

Rejestr wyłapuje m.in. naruszenie zatwierdzonego programu lojalnościowego, wymyślony adres lokalu, przedstawienie dodatkowego pracownika jako już istniejącego zasobu, fałszywą deklarację wyłącznie naturalnego barwienia oraz pomylenie kosztu/koszyka z ceną pojedynczego chleba. Nie uznaje warunkowych propozycji (np. „w przyszłości można zatrudnić...”) za sprzeczności.

W razie wykrycia jednoznacznego konfliktu dany kandydat AI jest odrzucany, a aplikacja może wykorzystać drugi model lub wykonać istniejącą próbę awaryjną. Może to oznaczać dodatkowe zużycie API w niektórych przypadkach.

Audyt istniejącego ukończonego raportu jest **diagnostyczny, nie blokuje pobierania PDF** i nie poprawia historycznych zapisów automatycznie.

## Ograniczenia i kolejne testy

- To pierwsza wersja kontroli pochodzenia faktów: nie ma gwarancji wykrycia wszystkich parafraz i wszystkich błędów merytorycznych.
- Rejestr jest wyliczany z zapisanych danych projektu, nie jest dodatkową tabelą Supabase.
- Bez rzeczywistych wywołań Gemini, OpenRouter, Groq i Tavily nie ma jeszcze potwierdzenia wzrostu jakości generowanych raportów.
- Pozostaje do dopracowania walidacja kosztów branżowych (np. wynagrodzenie właściciela, straty, leasing, ZUS/podatki), zależna od formy działalności i lokalizacji.
- Istniejące analizy nie zmieniają się automatycznie; poprawka działa podczas kolejnego generowania.
