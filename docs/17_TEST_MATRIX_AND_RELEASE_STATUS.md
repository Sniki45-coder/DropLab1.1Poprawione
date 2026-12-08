> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.42 (2026-12-08):** Eugene ma 11/11 zapisanych etapów, końcowy PDF nadal niepotwierdzony live (503). Kompaktowy audyt, oznaczenia etapów na podstawie rzeczywistych stron PDF, maks. 22 000 bajtów pakietu, części bez pomijania treści; 42/42 lokalnych skryptów PASS, brak zmian SQL. Szczegóły: `32_COMPACT_FINAL_AUDIT.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.41 (2026-12-08):** Eugene osiągnął 9/11. Etap 10: wspólna warunkowa korekta wykrytych nieprzeliczonych kwot w tekście PL/EN, ponowna walidacja i niezależny sędzia. 41/41 skryptów lokalnych PASS, 20 nowych kontroli. Bez zmian bazy i konfiguracji; live niepotwierdzone. Szczegóły: `31_OPTIMIZATION_CONDITIONAL.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.40 (2026-12-08):** priorytet to stabilne generowanie, potem jakość. Wspólna normalizacja liczb i scenariuszy finansowych PL/EN, bez zmian bazy, dostawców i końcowego sędziego. 40/40 skryptów lokalnych PASS, 25 kontroli nowego testu; live niepotwierdzone. Szczegóły: `30_FINANCE_INPUT_NORMALIZATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.39 (2026-12-08):** usunięto pozostały ścieżkowy mechanizm korekt producenta finansów; jedna ograniczona korekta pełnego draftu, zachowana normalizacja i niezależna ocena. Poprawiono jedną zatwierdzoną usługę i odtworzenie danych do ponownej oceny. 39/39 skryptów lokalnych PASS, live niepotwierdzone. Bez migracji i zmian konfiguracji. Szczegóły: `29_FINANCE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.38 (2026-12-08):** wspólne ponawianie Autopilota 06–11 respektuje `retryAfterSeconds` i `Retry-After`, bez zmiany sędziego, SQL, kredytów ani finalnego PDF. 38/38 skryptów lokalnych PASS (mock AI/DB); nie potwierdzono poprawki live ani pierwotnej przyczyny 502 Eugene. Szczegóły: `28_AUTOPILOT_RETRY.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **v5.26.36 (2026-12-08):** naprawiono translację ścieżek pakietu marketingowego, testy celowane PASS; live niepotwierdzone. Szczegóły: `26_MARKETING_PACKET_PATHS.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

# v5.26.31 — wyniki testów

- `npm run test:current`: pełna regresja lokalna zakończona, ostatni test v31 przeszedł.
- `node TESTY_FINAL_PDF_JUDGE_31.mjs --pdf`: 11 etapów, 15 rzeczywistych stron Chromium, ekstrakcja tekstu Poppler, mapowanie rozdziałów, niekompletny etap, błędna waluta, pending dependency, niespójny werdykt i mapowanie downstream — PASS. Fixture zawiera celowo blokujące niespójności; nie jest dowodem, że pełny poprawny raport przeszedł ścieżkę paid export.
- Mistral offline i dotychczasowe mock Supabase/lease — PASS z regresji. Nie ma nowego pełnego testu HTTP płatnego eksportu z rzeczywistą migracją 004.
- Test produkcyjny Render, Supabase 004, Mistral, obciążenie i koszty — NIE WYKONANO.

---

# v5.26.30 — testy i stan wydania

- `node TESTY_PROVENANCE_30.mjs`: przechodzi; mapa 11 etapów, source path, ochrona przed fałszowaną mapą, zmiany Stage 04 → Stage 07/11 i ich usunięcie po odświeżeniu, PDF chapter markers, mały kontekst dla AI.
- `npm run test:current`: pełna dotychczasowa regresja przechodzi, razem z Burlington/Spokane/Madison/Providence, Mistral offline i Anti-Loop mock Supabase.
- `node TESTY_IMPORT_CLOSURE.mjs`: importy + hash każdej wymaganej pozycji manifestu.
- `node TESTY_BROWSER_MODULES.mjs`: przeglądarkowe moduły importują się przez HTTP; `provenance_map.mjs` jest w allowliście serwera.
- `node TESTY_MADISON_PDF_11.mjs --pdf`: syntetyczny PDF z Chromium wygenerowany (nie prawdziwy PDF Spokane/Burlington).

**NIEPOTWIERDZONE:** prawdziwe zapytania Mistral, produkcyjny zapis pełnego projektu na Supabase, wykonanie w Render; finalny Judge nie jest wdrożony.


## v5.26.32 — testy
- `npm run test:current`: 31 skryptów regresyjnych, zakończone PASS.
- `node TESTY_TARGETED_REPAIR_32.mjs`: izolacja zmian, ochrona odpowiedzi/finansów/nazwy, odrzucenie niedozwolonych ścieżek i wartości, zależności, ponowna akceptacja, stop powtórki, limit 3, rollback nieudanej jakości — PASS (mock AI).
- `npm run test:final-pdf-judge`: rzeczywisty render Chromium i ekstrakcja 15 stron — PASS (stary test v31).
- Preflight 240 importów, 106 wymaganych plików, 105 hashy — PASS.
- SQL 005 i nowe połączenie płatnego endpointu z Mistral/Gemini/Supabase live — NIE TESTOWANO.

## Testy v5.26.33
- PASS `npm run test:current` (32 skrypty).
- PASS `node TESTY_IMPORT_CLOSURE.mjs` (248 importów, 110 wymaganych plików, 109 hashy, 41 poleceń).
- PASS `npm run test:final-pdf-judge`: rzeczywisty Chromium PDF 541754 bajtów, 15 stron z odczytem Poppler.
- PASS `TESTY_IMMUTABLE_PDF_33.mjs`: integralność, negatywne przypadki, dwukrotne pobranie, obcy użytkownik, ponowienie identyfikatora tworzenia — lokalny mock RPC.
- PASS `TESTY_FINAL_ISSUE_HTTP_33.mjs`: rzeczywisty render, symulowany Mistral i Supabase, utrata ACK po symulowanym commicie, ponowne pobranie identycznych bajtów bez drugiego wywołania AI.
- NOT RUN: rzeczywisty PostgreSQL/Supabase (SQL 006, role, blokady, transakcja, równoległość, księgowanie), realne API i koszty, deploy Render.
