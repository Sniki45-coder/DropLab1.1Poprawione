> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.42 (2026-12-08):** Eugene ma 11/11 zapisanych etapów, końcowy PDF nadal niepotwierdzony live (503). Kompaktowy audyt, oznaczenia etapów na podstawie rzeczywistych stron PDF, maks. 22 000 bajtów pakietu, części bez pomijania treści; 42/42 lokalnych skryptów PASS, brak zmian SQL. Szczegóły: `32_COMPACT_FINAL_AUDIT.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.41 (2026-12-08):** Eugene osiągnął 9/11. Etap 10: wspólna warunkowa korekta wykrytych nieprzeliczonych kwot w tekście PL/EN, ponowna walidacja i niezależny sędzia. 41/41 skryptów lokalnych PASS, 20 nowych kontroli. Bez zmian bazy i konfiguracji; live niepotwierdzone. Szczegóły: `31_OPTIMIZATION_CONDITIONAL.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.40 (2026-12-08):** priorytet to stabilne generowanie, potem jakość. Wspólna normalizacja liczb i scenariuszy finansowych PL/EN, bez zmian bazy, dostawców i końcowego sędziego. 40/40 skryptów lokalnych PASS, 25 kontroli nowego testu; live niepotwierdzone. Szczegóły: `30_FINANCE_INPUT_NORMALIZATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.39 (2026-12-08):** usunięto pozostały ścieżkowy mechanizm korekt producenta finansów; jedna ograniczona korekta pełnego draftu, zachowana normalizacja i niezależna ocena. Poprawiono jedną zatwierdzoną usługę i odtworzenie danych do ponownej oceny. 39/39 skryptów lokalnych PASS, live niepotwierdzone. Bez migracji i zmian konfiguracji. Szczegóły: `29_FINANCE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.38 (2026-12-08):** wspólne ponawianie Autopilota 06–11 respektuje `retryAfterSeconds` i `Retry-After`, bez zmiany sędziego, SQL, kredytów ani finalnego PDF. 38/38 skryptów lokalnych PASS (mock AI/DB); nie potwierdzono poprawki live ani pierwotnej przyczyny 502 Eugene. Szczegóły: `28_AUTOPILOT_RETRY.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

# Wdrożenie v5.26.31 — obowiązkowo przed kodem

1. Na istniejącym Supabase, po migracji 003, wykonaj pełny `supabase/004_final_pdf_judge.sql`. Nie kasuj tabel ani danych.
2. Potwierdź dostępność `pdftotext` (Poppler) na Render i zachowaj dotychczasowe klucze/model. Build ma jawny preflight `command -v pdftotext`. Jeśli nie przejdzie, nie omijaj kontroli; środowisko wymaga instalacji Poppler.
3. Wgraj pełną v31 lub patch na dokładną v30. Build wykona regresje i nowy test PDF.
4. Przeprowadź prywatne testy live: kompletny raport, akceptacja, blokada, ponowienie identycznego audytu, awaria Mistral i zachowanie kredytu. Nie publikuj klientom przed potwierdzeniem.

---

> **Aktualny stan v5.26.31 (2026-12-07):** dodano końcowy audyt płatnego eksportu PDF na podstawie zapisanego snapshotu i tekstu rzeczywiście wyrenderowanych stron, deterministyczną bramkę, Mistral Judge i trwały cache werdyktu. Wymaga SQL 004 oraz Poppler (`pdftotext`). Testy lokalne przeszły; Render/Supabase/Mistral live niepotwierdzone. Automatyczne naprawy i niezmienny PDF nadal są planem. Szczegóły: `20_FINAL_PDF_JUDGE.md`. Poniższe starsze wpisy są historyczne.

# Wdrożenie i rollback — DROP LAB v5.26.29

> **Stan aktualizacji v5.26.30 (2026-12-07):** Dodano odtwarzaną z zapisanego projektu mapę pochodzenia `projectProvenance`, graf zależności, identyfikatory źródeł etapów dla rozdziałów PDF i test regresyjny. To metadane do przyszłego Final Judge, **nie** wdrożony końcowy sędzia, nie automatyczna naprawa i nie gwarancja bezbłędnych nowych wyników. v5.26.29 nadal wymaga uprzednio uruchomionej migracji 003. W v5.26.30 nie ma nowej migracji SQL. Testy lokalne ≠ weryfikacja Render/Mistral/Supabase.


## OBOWIĄZKOWA kolejność (SQL PRZED kodem)
1. Utwórz kopię ustawień Environment istniejącej usługi Render (bez udostępniania sekretów) i sprawdź, czy wdrożono v5.26.28. **Nie usuwaj istniejących projektów, Supabase, render service ani kredytów.**
2. W istniejącym projekcie Supabase otwórz SQL Editor i wykonaj **z całością** `supabase/003_ai_job_lease.sql` z tej paczki. To nowy kod SQL, nie wykonuje się sam z GitHub ZIP. Zweryfikuj, że tabela `public.dl_ai_jobs` i cztery funkcje RPC istnieją. SQL zabezpiecza role anon/authenticated przez RLS i REVOKE.
3. W Render Environment pozostaw `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `MISTRAL_API_KEY`, `TAVILY_API_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` bez zmian. Wymaga to własnego działającego dostępu Mistral zgodnie z v28.
4. Opcjonalnie ustaw `DROP_LAB_ADMIN_USER_ID` na UUID Twojego konta administracyjnego, jeśli chcesz widzieć / resetować zablokowane zadania przez API. Zabezpiecz dostęp administracyjny; reset nie powinien następować bez zbadania przyczyny.
5. Wgraj **całą paczkę GitHub v5.26.29 do ROOT istniejącego repo** lub użyj PATCH wyłącznie na dokładnej pełnej bazie v5.26.28. Użyj tego samego Render Blueprint, nie twórz drugiej usługi.
6. Render wykona buildCommand z wcześniejszymi testami i nowymi `TESTY_AI_LOOP_GUARD_29.mjs` oraz `TESTY_AI_LOOP_HTTP_29.mjs`. Zwróć uwagę, że Puppeteer/Chrome headless shell instalowany jest w buildzie i wymaga sprawnej łączności sieciowej.
7. Sprawdź prywatnie `GET /api/status`, a następnie **jedno małe** generowanie opłaconego wcześniej projektu z włączoną bazą testową. Zweryfikuj wpis `dl_ai_jobs`, jego `complete` oraz zgodność zapisanego stage. Wykonaj drugie identyczne żądanie i sprawdź, że zwraca cache bez nowego wywołania AI.
8. Wywołaj test 2 równoległych żądań tego samego etapu i potwierdź jedno `busy` oraz jedno `acquired`. Weryfikuj również `diagnostics` i reset na nieprodukcyjnym projekcie.

## Konfiguracja
- `DROP_LAB_AI_MAX_CALLS_PER_EXECUTION=60` — maksymalna liczba rezerwacji sieciowych w pojedynczej ścieżce; nie limit klienta.
- `DROP_LAB_AI_MAX_EXECUTION_MS=720000` — czas pojedynczej ścieżki w ms (12 minut), nie limit opłaconych poprawek.
- `DROP_LAB_MAX_CALLS=90` jest zachowany dla lokalnego trybu legacy i nie blokuje płatnych projektów na serwerze platformy.
- `DROP_LAB_REQUESTS_PER_HOUR=80` to istniejący limit ochronny, który nadal MOŻE czasowo wstrzymać opłacony projekt — nie został zastąpiony w v29.
- `DROP_LAB_JUDGE_PROVIDER=mistral`; `MISTRAL_JUDGE_MODEL=mistral-large-4`; fallback Gemini wyłączony domyślnie. Zaktualizuj dostępną nazwę modelu w panelu Render, jeśli dostawca zmieni ofertę — nie testowano live.

## Sytuacje awaryjne
- 503 `AI_GUARD_UNAVAILABLE` → nie uruchamiaj wielokrotnie żądań, sprawdź czy migracja i service role działają.
- 409 `AI_JOB_PENDING` → zadanie trwa lub jest w chłodzeniu; nie wysyłaj serii ponowień.
- 423 `AI_REQUIRES_DIAGNOSTICS` → logi admina oraz obecny wynik projektu pozostają; admin analizuje i wybiera naprawę.
- 503 `AI_GUARD_STALE_COMPLETION` → odpowiedź nie została potwierdzona w DB; pracownik utracił lease. Nie wolno uznać jej za ukończoną.

## Ręczny reset admina
`GET /api/platform/admin/ai-jobs` jest dostępne wyłącznie dla admina. Po naprawie przyczyny `POST /api/platform/admin/ai-jobs/reset` z JSON `{"projectId":"<UUID>","route":"/api/finance/generate","reason":"<konkretna diagnoza, minimum 10 znaków>"}`. Endpoint wymaga bearer użytkownika-admina i sam używa service role do kontrolowanej operacji. **Nie zamieszczaj w logach tokenów ani haseł.** Nie resetuj trwającej pracy.

## Rollback
Przed rollbackiem upewnij się, że nie ma aktywnych jobów. Ponownie wdrożenie v5.26.28 nie usuwa tabeli `dl_ai_jobs` i nie usuwa projektów; zostaw tabelę migracji jako pasywną, a nie `DROP TABLE`. Wróć do konkretnego sprawdzonego commita, nie miksuj ZIP-ów. Ponownie sprawdź Render envVars, bo Blueprint synchronizuje statyczne wartości.

## Czego NIE sprawdzono
Nie wprowadzono migracji na rzeczywiste konto Supabase ani nie testowano klucza Mistral, współbieżności wielu prawdziwych workerów Render czy realnego 11-etapowego raportu po deployu. Przed premierą potrzebny jest integracyjny test żywy i monitorowanie kosztów.


## Wdrożenie v5.26.32
1. Zabezpiecz bazę i potwierdź 003/004.
2. W SQL Editor uruchom w całości `supabase/005_targeted_repair.sql` jako właściciel bazy.
3. Sprawdź `select column_name from information_schema.columns where table_schema='public' and table_name='dl_ai_jobs' and column_name='quality_requests';` oraz obie funkcje `dl_commit_final_repair`, `dl_reserve_final_quality` w `pg_proc`. Sprawdź uprawnienia service_role.
4. Wgraj pełny ZIP do repozytorium i uruchom Render. Bez nowych wymaganych zmiennych; `DROP_LAB_FINAL_QUALITY=0` wyłącza opcjonalne zapytania jakościowe.
5. Test prywatny z realnym projektem, poprawkami, odrzuceniem, retry, równoczesnymi eksportami, awarią i uprawnieniami. Nie uruchamiać publicznej sprzedaży bez tego.

## Wdrożenie v5.26.33
1. Backup bazy, zastosować 001–005 jeśli nie zostały wykonane. Następnie wykonać w SQL Editor cały `supabase/006_immutable_pdf.sql` (transakcja). Nie uruchamiać go częściami.
2. Sprawdzić tabelę `dl_final_pdfs` i `dl_project_creation_requests` oraz funkcje `dl_get_final_pdf`, `dl_commit_final_pdf`, `dl_create_project_once`.
3. Wgrać pełny czysty ZIP lub patch na dokładnie v5.26.32. Deploy Render. Nowe obowiązkowe zmienne środowiskowe: brak. Stary frontend nie wysyła requestId, więc po wdrożeniu odświeżyć karty.
4. Na prywatnym koncie testowym: utworzyć jeden projekt, porównać saldo przed i po, ukończyć 11 etapów i pobrać PDF, powtórzyć pobranie po restarcie Render. Porównać SHA-256 pobranych plików. Sprawdzić czy w bazie istnieje jeden rekord PDF i jeden wpis ledger `report_start`. Nie używać produkcyjnych danych klienta do prób awaryjnych.
5. Stare projekty z finalized bez rekordu PDF przejdą audyt na pierwszym pobraniu w nowej wersji. Nie deklarować ich wcześniejszych PDF jako zachowanych.


# Migration 006 — incident and rebuilt script (2026-12-07)

Production migration not confirmed. Dashboard attempts returned unterminated dollar-quoted string, unterminated string literal, an error at anon, and rejection of CREATE FUNCTION. The actual original SQL was inspected from the release ZIP; the first error message showed a truncated function, but the cause of the later parser errors is not proven. Supabase supports CREATE FUNCTION; do not remove functions or privilege checks to satisfy a secondary parser.

Replacement: 006_immutable_pdf_REBUILT.sql. Apply after 001–005 in a single transaction using the standard PostgreSQL client psql if the Dashboard parser rejects it. It recreates the five RPC/trigger functions with the same signatures, two RLS-protected tables, explicit privileges, named dollar quoting, explicit PL/pgSQL END semicolons, null-input guards and local lock/statement timeouts. No user/project rows are deleted. The existing immutability trigger is replaced atomically. Do not execute older split/parser-safe versions in addition.

Verification: 006_VERIFY.sql is read-only and checks existence, grants, RLS, trigger and final-audit budget marker. It does not test functional concurrency, PDF integrity or billing. Static checks: compared original migration to shipped ZIP, verified five signatures and balanced function body delimiters; no local PostgreSQL executable or package download access was available, so SQL execution remains UNVERIFIED. Do not deploy v5.26.33 until the migration and verification succeed. Then run live end-to-end report and credit tests. Use backup before applying. Do not share database password.
