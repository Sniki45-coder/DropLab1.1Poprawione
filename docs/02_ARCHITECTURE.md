> Aktualizacja v5.26.49: zob. `39_S07_PROSE_REPAIR.md` — uwagi sędziego do S07, których nie rozwiązuje przeliczenie, trafiają do ograniczonej korekty tekstu S07 (tylko wartości z kalkulatora, tabele zablokowane); pole `evidence` sędziego w logach końcowych; 51/51 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.48: zob. `38_COST_LEDGER_AND_INCREMENTAL_FUNDING.md` — oddzielne tabele i sumy kosztów, deterministyczna weryfikacja błędnego odczytu, limit nowych wydatków i korekta S08–S11; 50/50 testów lokalnych PASS, brak migracji, eksport live niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.47: zob. `37_BOUNDED_FINAL_AUDIT.md` — eksport HTTP 202 + odczyt statusu, ponowne użycie identycznych werdyktów z invalidacją zależności, jawne saldo finansowe, krótka korekta założeń kosztowych, 49/49 testów lokalnych PASS. Brak migracji; produkcyjny PDF i trwały checkpoint częściowych korekt niepotwierdzone/niezaimplementowany. Starsze wpisy są historyczne.

> Aktualizacja v5.26.46: zob. `36_FUNDING_COMPARISON.md` — rozróżnienie rzeczywistych porównań kwot i pojedynczej wzmianki, naprawy kierowane do pozostałych błędnych fragmentów, 47/47 testów lokalnych PASS, brak zmian SQL. Eksport produkcyjny Eugene nadal niepotwierdzony. Starsze wpisy są historyczne.

> Aktualizacja v5.26.45: zob. `35_SPARSE_FINAL_REPAIR.md` — krótki schemat producenta, ograniczone ponowienie błędnego JSON, jawne podstawy porównania kapitału, testy PL/EN i ograniczenia. Brak zmian SQL.

> **Aktualizacja v5.26.43 (2026-12-08):** 11/11 Eugene, PDF nadal niepotwierdzony live po HTTP 409. Końcowa naprawa wg numeru etapu i uwag merytorycznych, bez dopasowania cytatu/ścieżki AI; ograniczona korekta tekstu, pełny re-audyt, mniej powielania danych, nowe logi. 44/44 lokalne skrypty PASS, brak zmian SQL. S01/S07 chronione, pełna regeneracja zależności i liczb nadal otwarte. Szczegóły: `33_FINAL_STAGE_REPAIR.md`. Starsze wpisy są historyczne.

> **Aktualizacja v5.26.41 (2026-12-08):** Eugene osiągnął 9/11. Etap 10: wspólna warunkowa korekta wykrytych nieprzeliczonych kwot w tekście PL/EN, ponowna walidacja i niezależny sędzia. 41/41 skryptów lokalnych PASS, 20 nowych kontroli. Bez zmian bazy i konfiguracji; live niepotwierdzone. Szczegóły: `31_OPTIMIZATION_CONDITIONAL.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.40 (2026-12-08):** priorytet to stabilne generowanie, potem jakość. Wspólna normalizacja liczb i scenariuszy finansowych PL/EN, bez zmian bazy, dostawców i końcowego sędziego. 40/40 skryptów lokalnych PASS, 25 kontroli nowego testu; live niepotwierdzone. Szczegóły: `30_FINANCE_INPUT_NORMALIZATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.39 (2026-12-08):** usunięto pozostały ścieżkowy mechanizm korekt producenta finansów; jedna ograniczona korekta pełnego draftu, zachowana normalizacja i niezależna ocena. Poprawiono jedną zatwierdzoną usługę i odtworzenie danych do ponownej oceny. 39/39 skryptów lokalnych PASS, live niepotwierdzone. Bez migracji i zmian konfiguracji. Szczegóły: `29_FINANCE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.38 (2026-12-08):** wspólne ponawianie Autopilota 06–11 respektuje `retryAfterSeconds` i `Retry-After`, bez zmiany sędziego, SQL, kredytów ani finalnego PDF. 38/38 skryptów lokalnych PASS (mock AI/DB); nie potwierdzono poprawki live ani pierwotnej przyczyny 502 Eugene. Szczegóły: `28_AUTOPILOT_RETRY.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.37 (2026-12-08):** Sędzia etapów 01–11 opisuje błędy merytoryczne, a producent otrzymuje poprzedni wynik i uwagi, zwraca cały etap w istniejącym schemacie; walidacja i ponowna niezależna ocena pozostają obowiązkowe. Usunięto translację ścieżek AI z marketingu oraz ścieżkowe naprawy AI finansów i pozostałych etapów. Deterministyczny preflight, Anti-Loop, kredyty, Supabase, dostawcy i osobny końcowy audyt PDF pozostają bez zmian. 37/37 lokalnych skryptów PASS; live niepotwierdzone. Szczegóły: `27_STAGE_JUDGE_SIMPLIFICATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.35 (2026-12-07):** uproszczona odporność producenta na etapach 01–05, adaptacyjne zakończenie IDEA, odrzucanie pojedynczych wadliwych pytań zamiast całej poprawnej partii i jawne kody błędów. Bez zmian SQL, kredytów, dostawców i końcowego PDF. Regresje 34/34 oraz symulowany test HTTP Eugene (17 odpowiedzi, dwie błędne odpowiedzi JSON, późniejsza akceptacja) przeszły. Test live nadal wymagany; szczegóły `25_RESILIENT_GENERATION.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.34 (2026-12-07):** Cerebras GPT-OSS 120B jako domyślny sędzia, probe startowy, zachowane zabezpieczenia v33. Regresje lokalne i PDF z symulowanym Cerebras/Supabase przeszły; rzeczywisty dostęp API i pełna ścieżka live niepotwierdzone. SQL 006 wykonano i sprawdzono wcześniej w Supabase (9/9 kontroli struktury i uprawnień), v34 nie wymaga migracji. Szczegóły: `24_CEREBRAS_JUDGE.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.33 (2026-12-07):** kod niezmiennego PDF i idempotentnego tworzenia projektu przygotowany; SQL 006 zapisuje zatwierdzony PDF, snapshot i stan audytu atomowo. Testy lokalne i HTTP z symulowanym Supabase/Mistral przechodzą; brak potwierdzenia SQL i pełnej ścieżki live. Finansowe naprawy automatyczne, pełna kaskada, worker i retencja danych AI pozostają otwarte. Szczegóły: `22_IMMUTABLE_PDF_AND_FINAL_QA.md`. Starsze wpisy są historyczne.

> **Aktualny stan v5.26.32 (2026-12-07):** kod ograniczonej automatycznej naprawy istniejących pól tekstowych po negatywnym werdykcie, pełny ponowny audyt PDF, zapis z blokadą lease i wersji oraz osobny trwały budżet do 3 zapytań jakościowych. Wymaga SQL 005 po 004. Regresje lokalne przechodzą; Supabase, Render i dostawcy live niezweryfikowani. Automatyczna naprawa liczb, pełna kaskada regeneracji, błędy deterministyczne przed sędzią i immutable PDF pozostają otwarte. Szczegóły: `21_TARGETED_REPAIR_AND_QUALITY.md`. Wcześniejsze wpisy są historyczne.

> **Aktualny stan v5.26.31 (2026-12-07):** dodano końcowy audyt płatnego eksportu PDF na podstawie zapisanego snapshotu i tekstu rzeczywiście wyrenderowanych stron, deterministyczną bramkę, Mistral Judge i trwały cache werdyktu. Wymaga SQL 004 oraz Poppler (`pdftotext`). Testy lokalne przeszły; Render/Supabase/Mistral live niepotwierdzone. Automatyczne naprawy i niezmienny PDF nadal są planem. Szczegóły: `20_FINAL_PDF_JUDGE.md`. Poniższe starsze wpisy są historyczne.

# Architektura v5.26.29 — warstwa trwałej ochrony zadania

> **Stan aktualizacji v5.26.30 (2026-12-07):** Dodano odtwarzaną z zapisanego projektu mapę pochodzenia `projectProvenance`, graf zależności, identyfikatory źródeł etapów dla rozdziałów PDF i test regresyjny. To metadane do przyszłego Final Judge, **nie** wdrożony końcowy sędzia, nie automatyczna naprawa i nie gwarancja bezbłędnych nowych wyników. v5.26.29 nadal wymaga uprzednio uruchomionej migracji 003. W v5.26.30 nie ma nowej migracji SQL. Testy lokalne ≠ weryfikacja Render/Mistral/Supabase.


- `ai_loop_guard.mjs`: fingerprint pełnej zawartości POST + nazwy endpointu + rewizji projektu (SHA-256); żądanie lease przez Supabase RPC; heartbeat co 25 sekund; commit wyniku przed HTTP 200; wykrywanie powtórzeń identycznego raportu. SHA-256 nie oznacza szyfrowania odpowiedzi: na stronie serwera nie zapisujemy pełnych payloadów do logów, ale zatwierdzona odpowiedź jest tymczasowo przechowywana w Supabase (`response_payload`) dla idempotentnego retry.
- `server.mjs`: blokada aktywnych wywołań 11 tras generowania (1–11), pamięciowy licznik wywołań tylko dla lokalnego legacy, osobny próg 60 wywołań i 12 minut dla *jednego żądania*, a nie limit całego płatnego projektu.
- `platform_api.mjs`: uwierzytelniony, tylko dla admina, odczyt zadań w stanie `diagnostics` i jawny reset po analizie błędu.
- `supabase/003_ai_job_lease.sql`: transakcyjne blokady `SELECT ... FOR UPDATE`, lease z UUID-tokenem, stany, blokada konkurencyjnych workers oraz mechanizm fencing dla zdezaktualizowanego wykonawcy. Nie jest wykonywany automatycznie przy deployu.
- `supervision_engine.mjs` i `comparative_ai.mjs`: wcześnie zatrzymują zlecenie korekty, które nie zmieniło rzeczywistej zawartości. System nie przyznaje `judgeVerified` za brak postępu.

**Bieżąca granica:** klienci nadal uruchamiają etapy przez zapytania HTTP. Po restarcie nie ma jeszcze autonomicznego workera, który sam wznowi zadanie. Lease wygasa lub jest odnawiany, a następne żądanie może kontynuować; trwała kolejka, checkpointy wewnątrz jednego etapu, admin push i historia tokenów per dostawca są wciąż planowane.

---

# Architektura techniczna — stan v5.26.28

## Komponenty
- `server.mjs` — serwer HTTP Node >=22, endpointy etapów, routowanie żądań, PDF, konfiguracja modeli, weryfikacja dostępu.
- `index.html` — studio 11 etapów; samodzielny interfejs JS/CSS.
- `portal.html`, `portal.mjs`, `platform.css`, `landing.css` — konta, panel projektów, landing.
- `platform_api.mjs` — backend kont, kredytów, projektów i opcjonalnego Stripe; wywołania Supabase RPC.
- `cloud_bridge.mjs`, `snapshot_recovery.mjs` — zapis/wznawianie wersjonowanych snapshotów i klient lokalny.
- `project_memory.mjs` — obliczana pamięć projektu na podstawie snapshotu; stan faktyczny vs propozycje.
- `constraints_policy.mjs`, `stage_facts.mjs`, `integrity_engine.mjs` — deterministyczne fakty/ograniczenia/ogólny audyt.
- `capacity_engine.js`, `financial_contract.js`, `finance_semantics.mjs`, `financial_cost_audit.mjs`, `finance_service_estimates.mjs`, `finance_stream_lock.mjs` — finanse i przepustowość.
- `quality.mjs`, `prejudge_all_stages.mjs`, `supervision_engine.mjs`, `comparative_ai.mjs`, `independent_review.mjs`, `audit_trace.mjs` — jakość/AI/sędzia.
- `mistral_judge.mjs`, `judge_router.mjs` — NOWE v5.26.28, wspólna ścieżka dostawcy sędziego dla wszystkich etapów.
- `gemini_transport.mjs`, `groq_judge.mjs` — Gemini aktywny jako producent i ewentualny fallback; moduł Groq pozostawiony jako kod historyczny/testowy, ale jest odłączony od wywołań produkcyjnego sędziego.
- `report_print.mjs`, `report_pdf.mjs`, `report_i18n.mjs`, `pdf_toc.mjs`, `report_reliability.mjs` — HTML/PDF, strony i lokalizacja.
- `render.yaml` — Blueprint Render, Node 22.16.0, serwer Node, przedwdrożeniowe testy.
- `supabase/001_platform.sql`, `supabase/002_optional_delete_grant.sql` — SQL migracji projektów i kredytów, nie są wykonywane automatycznie przy rozpakowaniu ZIP.

## Droga danych — dziś
Klient wypełnia odpowiedzi → UI/serwer buduje kontekst bieżącego etapu → producent/model generuje wynik → walidatory Pre-Judge i normalizator → sędzia ocenia A/B lub jedną propozycję → ograniczone korekty i ponowna ocena → zapis snapshotu → kolejne etapy → generowanie HTML i PDF.

Praktyczna uwaga: etapy 1–5 opierają się na wczesnej ścieżce supervision, a 6–11 przechodzą przez `compareStage`; obie ścieżki używają od v5.26.28 `routeJudge`.

## Ograniczenia obecnej implementacji
Sędzia nadal jest uruchamiany PER ETAP. Globalny sędzia na końcu PDF nie jest jeszcze wdrożony. Bieżące konteksty są obcinane do limitów znaków (w `independent_review.mjs` i `comparative_ai.mjs`). Nie oznacza to dostępu do całej nieograniczonej historii projektu. Szczegóły dokumentuje `03_AI_ENGINE.md`.

## Technologia i hosting
- Node.js HTTP, ESM `.mjs`, bez wymuszenia instalacji SDK Mistral (HTTP `fetch`).
- Render Blueprint z aktualizacją GitHub.
- Supabase Auth/PostgreSQL i snapshoty w `dl_projects`; wymagają skonfigurowania kluczy w Render.
- Eksport PDF przez headless Chrome/Chromium (`report_pdf.mjs`), zależy od instalacji przeglądarki.
- OpenRouter to opcjonalny drugi producent; Gemini może być producentem podstawowym i zastępczym.

## Co NIE jest dowiedzione
Nie przeprowadzono w tym wydaniu pełnego testu wywołań Mistral na rzeczywistym koncie, ani integracyjnego testu cyklu od płatności do niezmiennego PDF na Render. Opisywane architektoniczne cele nie oznaczają wykonania.
