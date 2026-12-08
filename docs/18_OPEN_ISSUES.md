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

# Otwarte problemy po v5.26.31

P0 — Wykonanie 004 SQL i weryfikacja rzeczywistej ścieżki zaakceptowanego/odrzuconego PDF na Render. Poppler w build/runtime niepotwierdzony.

P0 — Błędy blokujące oraz stare pendingImpacts nie mają jeszcze automatycznej procedury naprawy; projekt zachowany, wydanie PDF wstrzymane. Finalizacja snapshotu nadal następuje przed audytem. v32 musi obsłużyć naprawy wewnętrzne, również dla finalized snapshotów, bez oddawania zadania klientowi.

P0 — Niezmienny PDF w Storage, cleanup i idempotencja kredytów nadal v33.

P1 — Jedno duże zapytanie może przekroczyć context window dostawcy; brak dzielenia pakietów, pomiarów kosztów i audytu wszystkich twierdzeń ze źródeł live. Współbieżny render może powtórzyć koszt CPU, ale nie powinien powtórzyć wywołania Mistral dla identycznego pakietu.

P1 — Tekstowy audyt nie wykrywa wszystkich usterek wizualnych; szczegółowe ścieżki dowodowe i walidacja proponowanych wartości w v32.

---

# Otwarte problemy po v5.26.30

1. Brak potwierdzonego end-to-end live na Render i dostawcy Mistral. W panelu mogą obowiązywać inne limity/wersja modelu.
2. Metadane `projectProvenance.pendingImpacts` tylko sygnalizują konieczność przeglądu, nie naprawiają danych i same nie blokują eksportu.
3. Mapa PDF jest na poziomie rozdziałów, nie każdego akapitu/tabeli. Szczegółowa mapa `field → rendered node` wymaga osobnego powiązania przy generowaniu i audycie globalnym.
4. Snapshot nadal pozwala na świadomą zmianę odpowiedzi klienta, nie ma niezmiennego rejestru podpisanych faktów.
5. Anti-Loop v29 nie ma w pełni autonomicznego workera i checkpointów wewnątrz wszystkich etapów.
6. Końcowy sędzia roboczego PDF, 3 poprawki jakościowe, kaskadowe przeliczanie, cleanup i niezmienny finalny PDF pozostają zaplanowane.
7. Klucze API i koszty produkcyjne: brak pełnej atrybucji wszystkich wywołań 11 etapów; przed premierą wymagany pomiar.

---
# Otwarte problemy i ryzyka — po v5.26.29

P0 — Migracja SQL 003 nie była wykonywana na rzeczywistym Supabase. Bez niej nowe generowanie na płatnej platformie słusznie odmawia pracy (503) i nie wydaje kolejnych tokenów.

P0 — Brak autonomicznej kolejki, checkpointów podetapów i automatycznego przełączania strategii po `diagnostics`. To będzie konieczne dla bezobsługowego ukończenia opłaconego raportu.

P0 — Brak pełnego globalnego audytu PDF, mapy źródeł i automatycznej naprawy wszystkich zależności; etapy mogą nadal zawierać sprzeczne informacje między sobą.

P0 — Weryfikacja płatności i startu projektu po utracie odpowiedzi HTTP nie jest jeszcze w pełni idempotentna. Funkcja SQL `dl_create_project` pobiera jeden kredyt za każde faktyczne wywołanie; potrzebny niezależny klucz idempotencji dla samego zlecenia utworzenia.

P1 — Istniejący limit `DROP_LAB_REQUESTS_PER_HOUR`, a także serwerowy limit pojedynczej ścieżki, mogą zatrzymać jednorazową pracę; projekt nie traci kredytu, ale klient może nie otrzymać wyników natychmiast. Wymaga kolejki i czytelnego statusu UI.

P1 — `dl_ai_jobs.response_payload` przechowuje dane klienta; brak polityki retencji, automatycznego sprzątania po snapshot checkpoint i odpowiednich testów prywatności.

P1 — Circuit breaker Mistral jest lokalny dla procesu; brak globalnego rozproszonego breaker. Po restarcie resetuje się jego licznik, ale stage lease ogranicza duplikaty.

P1 — Brak pełnych kosztów per faza/model i powiadomień admina. Lista administracyjna `GET /api/platform/admin/ai-jobs` jest dostępna, brak telefonu/push.

P2 — Stary kod `groq_judge.mjs` nadal jest w repo jako historyczny/testowy. Nie jest aktywnym sędzią. Przed porządkiem finalnym można go usunąć po sprawdzeniu zależności.

P2 — EN lokalizacja błędów w dawnych endpointach i PDF może nadal zawierać polskie komunikaty.


## Aktualne blokery v5.26.32
- P0: pełna automatyczna naprawa liczb, odtworzenie i ponowne przeliczenie finansów na podstawie potwierdzonych danych, regeneracja zależnych etapów; brak zmian w istniejących finansach przez nowy repair.
- P0: wstępna bramka deterministyczna nadal blokuje przed AI; wcześniejsze pendingImpacts bez naprawy, ścieżki PDF/page-only bez źródłowego pola wymagają diagnostyki.
- P0: SQL 005 oraz test HTTP/live całego procesu, restart między commitem i finish, limit jakościowy po ponowieniu.
- P0: niezmienny PDF, automatyczny worker, idempotencja kredytów, cleanup (v33); bez publicznego launchu.
- P1: weryfikacja prawdziwości dowodów i pełna telemetryka; AI akceptacja nie jest dowodem faktu.

## Otwarte P0 po v5.26.33 (aktualne)
- Pełna automatyczna naprawa wartości liczbowych i regeneracja zależnych etapów z kalkulatorem; nadal nie wolno modyfikować finansów przez patch prose.
- Wstępna bramka deterministyczna blokuje przed AI; brak uniwersalnej wewnętrznej naprawy pendingImpacts/page-only.
- Automatyczny trwały worker po restarcie (obecnie inicjacja audytu z HTTP przy pierwszym eksporcie; lease i trwałe dane chronią przed duplikatami, ale nie gwarantują samoczynnego wznowienia).
- Produkcyjne sprawdzenie SQL 006, idempotencji kredytów, limitów PostgREST dla PDF do 8 MiB, dostawców AI, Render, kosztów i wielokrotnego pobrania.
- Retencja i sprzątanie starych zapisów odpowiedzi AI, kopii lokalnych i ewentualnych osieroconych katalogów po zabiciu procesu (brak globalnego purge; diagnostyka zachowana).
- P1: weryfikacja faktów/źródeł i pełna telemetryka; graficzna kontrola układu PDF nadal nie jest częścią audytu AI.


# Migration 006 — incident and rebuilt script (2026-12-07)

Production migration not confirmed. Dashboard attempts returned unterminated dollar-quoted string, unterminated string literal, an error at anon, and rejection of CREATE FUNCTION. The actual original SQL was inspected from the release ZIP; the first error message showed a truncated function, but the cause of the later parser errors is not proven. Supabase supports CREATE FUNCTION; do not remove functions or privilege checks to satisfy a secondary parser.

Replacement: 006_immutable_pdf_REBUILT.sql. Apply after 001–005 in a single transaction using the standard PostgreSQL client psql if the Dashboard parser rejects it. It recreates the five RPC/trigger functions with the same signatures, two RLS-protected tables, explicit privileges, named dollar quoting, explicit PL/pgSQL END semicolons, null-input guards and local lock/statement timeouts. No user/project rows are deleted. The existing immutability trigger is replaced atomically. Do not execute older split/parser-safe versions in addition.

Verification: 006_VERIFY.sql is read-only and checks existence, grants, RLS, trigger and final-audit budget marker. It does not test functional concurrency, PDF integrity or billing. Static checks: compared original migration to shipped ZIP, verified five signatures and balanced function body delimiters; no local PostgreSQL executable or package download access was available, so SQL execution remains UNVERIFIED. Do not deploy v5.26.33 until the migration and verification succeed. Then run live end-to-end report and credit tests. Use backup before applying. Do not share database password.
